#!/usr/bin/env python3
"""Street photos of the Old Port and Old Montréal shopfronts (Mapillary, CC BY-SA 4.0), private references for data/storefronts.json.
Kept in data/raw/storefront_ref/ only (git-ignored with data/raw/, never in data/media.json, never on the site).
For each business sign in the area (data/raw/storefront_ref/signs_now.json, world.js BIZSIGNS as the game builds them) pick the photo in
data/mly/images.json that looks at its front from the street (closest, square on, daylight, recent), fetch it once through mapillary.py's get()
(token from ../.env, never printed), cut a perspective view of the whole ground floor and keep only that: <sign index>.jpg (+ <i>_2.jpg for a big
one, from a second photo) and index.json (what was found per business, or why not). Full images are not kept.
Usage: data/.venv/bin/python -I data/mly_fronts.py [--max 300] [--first]   (numpy + Pillow)
"""
import json, math, sys, time, io, urllib.request, pathlib
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from mapillary import get, OUT as MLY
OUT = HERE / 'raw' / 'storefront_ref'; OUT.mkdir(parents=True, exist_ok=True)
MAXF = int(sys.argv[sys.argv.index('--max') + 1]) if '--max' in sys.argv else 300
OLDTOWN = [[-393,319],[-293,368],[-231,400],[-102,463],[-3,510],[132,576],[291,648],[440,560],[800,-100],[1000,-600],[900,-980],[800,-915],[700,-870],[600,-790],[511,-717],[482,-727],[436,-741],[386,-758],[318,-787],[259,-816],[217,-833],[193,-771],[168,-711],[134,-622],[120,-586],[87,-522],[58,-468],[22,-398],[-18,-319],[-52,-253],[-111,-155],[-159,-70],[-233,52],[-294,155],[-360,263]]
def pip(P, x, z):
    c, j = False, len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: c = not c
        j = i
    return c
signs = [s for s in json.load(open(OUT / 'signs_now.json')) if pip(OLDTOWN, s['x'], s['z'])]
imgs = json.load(open(MLY / 'images.json'))
G = {}
for i in imgs: G.setdefault((int(i[1] // 30), int(i[2] // 30)), []).append(i)
STREET = ['Rue Saint-Paul', 'Place Jacques-Cartier', 'Rue de la Commune', 'Rue Notre-Dame', 'Rue McGill', 'Rue Saint-Vincent', 'Rue Saint-Amable', 'Rue Bonsecours', 'Rue Saint-Jacques', "Place d'Youville"]
def local_hour(ts): return (time.gmtime(ts / 1000).tm_hour - 4) % 24
def cands(s, exclude=()):
    nx, nz = s['nx'], s['nz']; tx, tz = nz, -nx; out = []
    for gx in range(int(s['x'] // 30) - 1, int(s['x'] // 30) + 2):
        for gz in range(int(s['z'] // 30) - 1, int(s['z'] // 30) + 2):
            for i in G.get((gx, gz), []):
                dx, dz = i[1] - s['x'], i[2] - s['z']; v = dx * nx + dz * nz; u = dx * tx + dz * tz; d = math.hypot(dx, dz)
                if v < 3 or d > 26 or i[0] in exclude: continue
                obl = math.degrees(math.atan2(abs(u), v))
                if obl > 50: continue
                yr = time.gmtime(i[4] / 1000).tm_year; h = local_hour(i[4]); night = 0 if 8 <= h <= 18 else 6
                if i[5]: sc = abs(d - 10) * 0.8 + obl * 0.1 + max(0, 2025 - yr) * 1.0 + night + 3
                else:
                    brg = math.degrees(math.atan2(-dx, dz)) % 360; dh = abs((brg - i[3] + 540) % 360 - 180)
                    if dh > 28: continue
                    sc = abs(d - 10) * 0.8 + obl * 0.1 + dh * 0.12 + max(0, 2025 - yr) * 1.0 + night
                out.append((sc, i))
    out.sort(key=lambda q: q[0]); return out

def rodrigues(r):
    r = np.asarray(r, float); th = np.linalg.norm(r)
    if th < 1e-12: return np.eye(3)
    k = r / th; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + math.sin(th) * K + (1 - math.cos(th)) * K @ K
W, H = 720, 450
def view(A, meta, fw, hfov):
    ph, pw = A.shape[:2]; Rm = rodrigues(meta['computed_rotation'])
    pano = meta.get('camera_type') in ('spherical', 'equirectangular')
    up = np.array([0, 0, 1.0]); rt = np.cross(fw, up); rt /= np.linalg.norm(rt); u2 = np.cross(rt, fw)
    f = (W / 2) / math.tan(math.radians(hfov) / 2)
    xs, ys = np.meshgrid(np.arange(W) - W / 2 + 0.5, np.arange(H) - H / 2 + 0.5)
    d = xs[..., None] * rt + (-ys)[..., None] * u2 + f * fw; d /= np.linalg.norm(d, axis=-1, keepdims=True)
    cc = d @ Rm.T
    if pano:
        lon = np.arctan2(cc[..., 0], cc[..., 2]); lat = -np.arctan2(cc[..., 1], np.hypot(cc[..., 0], cc[..., 2]))
        u = ((lon / (2 * math.pi) + 0.5) % 1.0) * pw; v = (0.5 - lat / math.pi) * ph; ok = np.ones(u.shape, bool)
    else:
        z = cc[..., 2]; F = ((meta.get('camera_parameters') or [0.8])[0] or 0.8) * max(pw, ph)
        u = F * cc[..., 0] / np.maximum(z, 1e-6) + pw / 2; v = F * cc[..., 1] / np.maximum(z, 1e-6) + ph / 2
        ok = (z > 0) & (u >= 0) & (u < pw) & (v >= 0) & (v < ph)
        if ok.mean() < 0.55: return None
    o = A[np.clip(v.astype(int), 0, ph - 1), np.clip(u.astype(int), 0, pw - 1)].copy(); o[~ok] = 40
    return Image.fromarray(o)

LAT0, LON0 = 45.5046, -73.5566; KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
idxp = OUT / 'index.json'; index = json.load(open(idxp)) if idxp.exists() else {}
# the order: the main streets first, then the rest; a second view for a big business only once every business had its turn
pri = lambda s: (STREET.index(s['rn']) if s['rn'] in STREET else len(STREET), s['i'])
signs.sort(key=pri)
nfiles = sum(1 for k, v in index.items() if v.get('file'))
plan = []
for s in signs:
    k = str(s['i'])
    if k in index and 'cap' not in index[k].get('why', ''): continue
    c = cands(s)
    if not c: index[k] = {'name': s['name'], 'rn': s['rn'], 'found': False, 'why': 'no photo facing the front within 26 m'}; continue
    plan.append((s, c, ''))
for s in signs:
    if s['sz'] >= 2 and str(s['i']) + '_2' not in index and '--first' not in sys.argv:  # (--first: one view a business, no second ones)
        c = cands(s)
        if len(c) > 1: plan.append((s, c[1:], '_2'))
print(len(plan), 'views wanted,', nfiles, 'already kept; cap', MAXF, flush=True)
cache = {}
def fetch(iid):
    if iid in cache: return cache[iid]
    meta = get(f'https://graph.mapillary.com/{iid}', {'fields': 'camera_type,computed_rotation,camera_parameters,computed_geometry,geometry,thumb_2048_url,thumb_original_url,captured_at'})
    if not meta.get('computed_rotation'): cache[iid] = None; return None
    pano = meta.get('camera_type') in ('spherical', 'equirectangular')
    url = (meta.get('thumb_original_url') if pano else meta.get('thumb_2048_url')) or meta.get('thumb_2048_url')
    with urllib.request.urlopen(url, timeout=90) as r: A = np.asarray(Image.open(io.BytesIO(r.read())).convert('RGB'))
    if len(cache) > 6: cache.pop(next(iter(cache)))
    cache[iid] = (A, meta); return cache[iid]
for s, c, suf in plan:
    if nfiles >= MAXF: break
    key = str(s['i']) + suf; done = False
    for sc, im in c[:3]:
        try: got = fetch(im[0])
        except SystemExit as e: print('skip', im[0], str(e)[:60]); continue
        except Exception as e: print('skip', im[0], type(e).__name__); continue
        if not got: continue
        A, meta = got
        lon, lat = (meta.get('computed_geometry') or meta['geometry'])['coordinates']; cx, cz = (lon - LON0) * KX, (LAT0 - lat) * KZ
        e, nn = s['x'] - cx, -(s['z'] - cz); dd = math.hypot(e, nn)
        fw = np.array([e, nn, 1.9 - 2.3]); fw /= np.linalg.norm(fw)
        wid = max(s.get('bw') or 0, s.get('w') or 0, s['sw'], 3.0)
        hfov = max(38, min(100, math.degrees(2 * math.atan((wid / 2 + 2.2) / max(dd, 1)))))
        v = view(A, meta, fw, hfov)
        if v is None: continue
        v.save(OUT / f'{key}.jpg', quality=86)
        ts = meta.get('captured_at') or im[4]
        index[key] = {'name': s['name'], 'rn': s['rn'], 'found': True, 'file': f'{key}.jpg', 'img': im[0], 'd': round(dd, 1), 'pano': bool(im[5]), 'date': time.strftime('%Y-%m', time.gmtime(ts / 1000)), 'hour': local_hour(ts)}
        nfiles += 1; done = True; break
    if not done and not suf: index[key] = {'name': s['name'], 'rn': s['rn'], 'found': False, 'why': 'photos near it could not show the front'}
    if nfiles % 20 == 0: json.dump(index, open(idxp, 'w'), indent=0); print(nfiles, 'views', flush=True)
for s in signs:
    k = str(s['i'])
    if k not in index: index[k] = {'name': s['name'], 'rn': s['rn'], 'found': False, 'why': 'over the cap of %d photos' % MAXF}
json.dump(index, open(idxp, 'w'), indent=0)
print('done', nfiles, 'views kept,', sum(1 for k, v in index.items() if not v.get('found')), 'without')
