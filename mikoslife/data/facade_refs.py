#!/usr/bin/env python3
"""Facade references from Mapillary street photos (CC BY-SA 4.0), for every building in the closed play area.

  1. pick each building's best photo (camera in front of the wall, close, looking at it head-on, recent)
  2. download it with its computed camera pose (position, rotation, focal)
  3. project the wall's real corners into the photo and rectify that region to a flat, square-on facade image
  4. build contact sheets: the photo with the wall outlined, next to the rectified facade

Input : review/facades.json (exported by the game), mly/images.json (photo index)
Output: raw/facades/<image>.jpg, review/refs/<bid>.jpg, review/sheets/sheet_NNN.jpg, review/refs.json
The token is read from ../.env and never printed.
"""
import json, math, sys, time, pathlib, urllib.request, urllib.parse, concurrent.futures as cf
import numpy as np, cv2

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / 'raw' / 'facades'; RAW.mkdir(parents=True, exist_ok=True)
REV = HERE / 'review'; (REV / 'refs').mkdir(parents=True, exist_ok=True); (REV / 'sheets').mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(HERE))
import mapillary as M   # token loader + get() with retries (token never printed)

LAT0, LON0 = M.LAT0, M.LON0
KX, KZ = M.KX, M.KZ
def xz(lon, lat): return (lon - LON0) * KX, (LAT0 - lat) * KZ

F = json.loads((REV / 'facades.json').read_text())
IM = json.loads((HERE / 'mly' / 'images.json').read_text())   # [id, x, z, compass, captured_at, pano]
grid = {}
for im in IM:
    grid.setdefault((int(im[1] // 25), int(im[2] // 25)), []).append(im)

def candidates(f):
    mx, mz = f['ax'] + f['tx'] * f['len'] / 2, f['az'] + f['tz'] * f['len'] / 2
    out = []
    gx, gz = int(mx // 25), int(mz // 25)
    for i in range(gx - 2, gx + 3):
        for j in range(gz - 2, gz + 3):
            for im in grid.get((i, j), []):
                dx, dz = im[1] - mx, im[2] - mz
                dn = dx * f['nx'] + dz * f['nz']                       # in front of the wall
                lat = dx * f['tx'] + dz * f['tz']
                if not (3.0 < dn < 40) or abs(lat) > f['len'] / 2 + 12: continue
                c = math.radians(im[3]); hx, hz = math.sin(c), -math.cos(c)
                d = math.hypot(dx, dz) or 1; vx, vz = -dx / d, -dz / d
                look = 0.8 if im[5] else hx * vx + hz * vz              # panoramas see every way
                if look < 0.35: continue
                front = abs(vx * f['nx'] + vz * f['nz'])               # square-on view
                age = (time.time() * 1000 - (im[4] or 0)) / 3.15e10    # years
                score = look * 1.0 + front * 1.4 - d / 40 - min(age, 12) * 0.05 - (0.35 if im[5] else 0)
                out.append((score, im, d))
    out.sort(key=lambda t: -t[0])
    return out

def pick():
    by_b = {}
    for f in F: by_b.setdefault(f['bid'], []).append(f)
    plan = {}
    for bid, fs in by_b.items():
        best = None
        for f in sorted(fs, key=lambda f: -f['len'])[:4]:             # the building's longest street walls
            for sc, im, d in candidates(f)[:3]:
                s = sc + min(f['len'], 30) / 30 * 0.5                  # prefer its main façade
                if not best or s > best[0]: best = (s, im, f)
        if best: plan[bid] = {'img': best[1][0], 'facade': best[2]['id'], 'score': round(best[0], 3), 'bn': fs[0]['bn'], 'rn': best[2]['rn']}
    return by_b, plan

PANO = {im[0] for im in IM if im[5]}
def fetch(img_id):
    fn = RAW / f'{img_id}.jpg'; meta = RAW / f'{img_id}.json'
    if fn.exists() and meta.exists(): return json.loads(meta.read_text())
    size = 'thumb_2048_url' if img_id in PANO else 'thumb_1024_url'
    d = M.get(f'https://graph.mapillary.com/{img_id}', {'fields': size + ',computed_geometry,geometry,computed_compass_angle,compass_angle,computed_rotation,camera_parameters,camera_type,width,height'})
    url = d.pop(size, None)
    if not url: return None
    with urllib.request.urlopen(url, timeout=60) as r: fn.write_bytes(r.read())
    meta.write_text(json.dumps(d)); return d

def rot_from(meta):
    """world (east, north, up) → camera (right, down, forward)"""
    rv = meta.get('computed_rotation')
    if rv: return cv2.Rodrigues(np.array(rv, float))[0]
    c = math.radians(meta.get('computed_compass_angle') or meta.get('compass_angle') or 0)
    fwd = np.array([math.sin(c), math.cos(c), 0.0]); right = np.array([math.cos(c), -math.sin(c), 0.0]); down = np.array([0, 0, -1.0])
    return np.stack([right, down, fwd])

def rectify(f, meta, img):
    h, w = img.shape[:2]
    g = (meta.get('computed_geometry') or meta.get('geometry'))['coordinates']
    cx, cz = xz(g[0], g[1]); C = np.array([cx, -cz, 2.2])            # ENU, camera ~2.2 m up
    R = rot_from(meta)
    sph = (meta.get('camera_type') in ('spherical', 'equirectangular')) or abs(w - 2 * h) < 4
    cp = meta.get('camera_parameters') or [0.85, 0, 0]; foc = cp[0] if cp else 0.85; k1 = cp[1] if len(cp) > 1 else 0; k2 = cp[2] if len(cp) > 2 else 0
    S = max(w, h); H = min(f['H'], 26)
    ppm = min(36, 900 / max(f['len'], H)); W, Hh = max(32, int(f['len'] * ppm)), max(32, int(H * ppm))
    # world point of every output pixel on the wall plane
    us, vs = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(Hh) + 0.5) / Hh)
    X = f['ax'] + f['tx'] * f['len'] * us; Z = f['az'] + f['tz'] * f['len'] * us; Y = H * (1 - vs)
    Pw = np.stack([X - C[0], -Z - C[1], Y - C[2]], -1) @ R.T          # camera frame (right, down, forward)
    x, y, z = Pw[..., 0], Pw[..., 1], Pw[..., 2]
    if sph:
        lon = np.arctan2(x, z); lat = np.arctan2(-y, np.hypot(x, z))
        mx = (lon / (2 * np.pi) + 0.5) * w; my = (0.5 - lat / np.pi) * h; ok = np.ones_like(mx, bool)
    else:
        ok = z > 0.3; zz = np.where(ok, z, 1)
        u, v = x / zz, y / zz; r2 = u * u + v * v; dist = 1 + k1 * r2 + k2 * r2 * r2
        mx = u * dist * foc * S + w / 2; my = v * dist * foc * S + h / 2
    inside = ok & (mx >= 0) & (mx < w) & (my >= 0) & (my < h)
    cov = float(inside.mean())
    if cov < 0.15: return None, None, cov
    out = cv2.remap(img, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR, borderValue=(40, 40, 40))
    out[~inside] = (40, 40, 40)
    # the wall outline in the photo, for the contact sheet
    edge = np.concatenate([np.stack([mx[-1, :], my[-1, :]], -1), np.stack([mx[::-1, -1], my[::-1, -1]], -1), np.stack([mx[0, ::-1], my[0, ::-1]], -1), np.stack([mx[:, 0], my[:, 0]], -1)])
    q = edge[::max(1, len(edge) // 80)].astype(np.float32)
    return out, q, cov

def tile(bid, info, img, q, rect):
    T = np.full((300, 760, 3), 24, np.uint8)
    o = img.copy()
    if q is not None:
        qq = q[(q[:, 0] > -2000) & (q[:, 0] < 6000) & (q[:, 1] > -2000) & (q[:, 1] < 6000)]
        if len(qq) > 2: cv2.polylines(o, [qq.reshape(-1, 1, 2).astype(np.int32)], True, (0, 255, 255), 3)
    s = min(360 / o.shape[1], 270 / o.shape[0]); o = cv2.resize(o, (int(o.shape[1] * s), int(o.shape[0] * s)))
    T[26:26 + o.shape[0], 6:6 + o.shape[1]] = o
    if rect is not None:
        s2 = min(380 / rect.shape[1], 270 / rect.shape[0]); r2 = cv2.resize(rect, (max(1, int(rect.shape[1] * s2)), max(1, int(rect.shape[0] * s2))))
        T[26:26 + r2.shape[0], 374:374 + r2.shape[1]] = r2
    lab = f"B{bid}  {info['bn'][:28]}  {info['rn'][:26]}  H{info['H']:.0f}m"
    cv2.putText(T, lab, (8, 19), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (230, 230, 230), 1, cv2.LINE_AA)
    return T

def main():
    by_b, plan = pick()
    print(f'{len(by_b)} buildings, {len(plan)} with a usable photo', flush=True)
    ids = sorted({p['img'] for p in plan.values()})
    metas = {}
    with cf.ThreadPoolExecutor(6) as ex:
        for i, (im, m) in enumerate(zip(ids, ex.map(fetch, ids))):
            metas[im] = m
            if i % 50 == 0: print(f'  photos {i}/{len(ids)}', flush=True)
    fid = {f['id']: f for f in F}
    refs = {}
    tiles = []
    for bid in sorted(plan, key=lambda b: (plan[b]['rn'], b)):
        p = plan[bid]; m = metas.get(p['img'])
        if not m: continue
        img = cv2.imread(str(RAW / f"{p['img']}.jpg"))
        if img is None: continue
        f = fid[p['facade']]
        rect, q, cov = rectify(f, m, img)
        if rect is not None: cv2.imwrite(str(REV / 'refs' / f'{bid}.jpg'), rect, [cv2.IMWRITE_JPEG_QUALITY, 88])
        refs[bid] = {**p, 'H': f['H'], 'len': f['len'], 'coverage': round(cov, 2), 'facades': [x['id'] for x in by_b[bid]]}
        tiles.append(tile(bid, {**p, 'H': f['H']}, img, q, rect))
    for k in range(0, len(tiles), 12):
        sheet = np.full((6 * 300, 2 * 760, 3), 12, np.uint8)
        for i, t in enumerate(tiles[k:k + 12]):
            sheet[(i // 2) * 300:(i // 2 + 1) * 300, (i % 2) * 760:(i % 2 + 1) * 760] = t
        cv2.imwrite(str(REV / 'sheets' / f'sheet_{k // 12:03d}.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 82])
    (REV / 'refs.json').write_text(json.dumps(refs, indent=0))
    print(f'{len(refs)} references, {len(range(0, len(tiles), 12))} contact sheets', flush=True)

if __name__ == '__main__':
    main()
