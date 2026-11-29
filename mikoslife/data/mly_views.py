#!/usr/bin/env python3
"""Best street-level view of every building in an area (Mapillary).
For each building: among all photos, pick the closest recent one (panoramas preferred) with a clear
line of sight to the facade, crop the panorama toward it, and save <osm id>.jpg + an index.
Usage: python3 mly_views.py <area.json with polygon "CM"> <outdir>
"""
import json, math, sys, pathlib, time, urllib.request, io
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from mapillary import get, OUT as MLY

HERE = pathlib.Path(__file__).resolve().parent
area = json.load(open(sys.argv[1]))['CM']; out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
D = json.load(open(HERE / 'oldport.json')); imgs = json.load(open(MLY / 'images.json'))

def pip(P, x, z):
    ins = False; j = len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: ins = not ins
        j = i
    return ins
X0, X1, Z0, Z1 = D['bounds']; X0, Z0 = math.floor(X0), math.floor(Z0); W, H = int(X1 - X0) + 1, int(Z1 - Z0) + 1
lab = np.zeros((H, W), np.int32)
B = D['buildings']
for k, b in enumerate(B): cv2.fillPoly(lab, [np.round(np.asarray(b['p']) - [X0, Z0]).astype(np.int32)], k + 1)

def clear(cx, cz, tx, tz, k):
    L = math.hypot(tx - cx, tz - cz); n = int(L / 0.7)
    for s in range(2, n):
        x = cx + (tx - cx) * s / n; z = cz + (tz - cz) * s / n
        v = lab[int(z - Z0), int(x - X0)] if 0 <= int(z - Z0) < H and 0 <= int(x - X0) < W else 0
        if v and v != k + 1: return False
    return True

cand = [i for i in imgs if pip(area, i[1], i[2]) or True]
grid = {}
for i in imgs: grid.setdefault((int(i[1] // 40), int(i[2] // 40)), []).append(i)
index = []
SKIP = set(json.load(open(HERE / 'overrides.json'))['b'].keys()) if (HERE / 'overrides.json').exists() else set()
targets = [(k, b) for k, b in enumerate(B) if str(b.get('id')) not in SKIP and b['t'] not in ('shed', 'service', 'garage', 'roof') and pip(area, sum(p[0] for p in b['p']) / len(b['p']), sum(p[1] for p in b['p']) / len(b['p']))]
print(len(targets), 'buildings')
for k, b in targets:
    P = np.asarray(b['p']); cx, cz = P.mean(0)
    best = None
    for gx in range(int(cx // 40) - 1, int(cx // 40) + 2):
        for gz in range(int(cz // 40) - 1, int(cz // 40) + 2):
            for im in grid.get((gx, gz), []):
                # nearest facade point to this camera
                bestp, bd = None, 1e9
                for a in range(len(P)):
                    ax, az = P[a]; bx, bz = P[(a + 1) % len(P)]; L = math.hypot(bx - ax, bz - az) or 1
                    u = max(0, min(L, ((im[1] - ax) * (bx - ax) + (im[2] - az) * (bz - az)) / L))
                    px, pz = ax + (bx - ax) * u / L, az + (bz - az) * u / L; d = math.hypot(im[1] - px, im[2] - pz)
                    if d < bd: bd, bestp = d, (px, pz)
                if not (8 < bd < 40): continue
                # look at the facade point but shift toward the building centre so the crop frames it
                tx, tz = bestp[0] * 0.7 + cx * 0.3, bestp[1] * 0.7 + cz * 0.3
                if not clear(im[1], im[2], bestp[0], bestp[1], k): continue
                brg = math.degrees(math.atan2(tx - im[1], -(tz - im[2]))) % 360
                if not im[5]:
                    dh = (brg - im[3] + 540) % 360 - 180
                    if abs(dh) > 28: continue
                yr = time.gmtime(im[4] / 1000).tm_year
                score = abs(bd - 18) + (0 if im[5] else 6) + max(0, 2025 - yr) * 2.5
                if best is None or score < best[0]: best = (score, im, brg, bd)
    if not best: continue
    _, im, brg, bd = best
    fn = out / f"{b.get('id') or k}.jpg"
    if not fn.exists():
        d = get(f'https://graph.mapillary.com/{im[0]}', {'fields': 'thumb_2048_url'})
        with urllib.request.urlopen(d['thumb_2048_url'], timeout=60) as r: pic = Image.open(io.BytesIO(r.read())).convert('RGB')
        if im[5]:  # equirectangular: crop a 100° window toward the building
            w, h = pic.size; u = ((brg - im[3]) / 360 + 0.5) % 1
            half = int(w * 100 / 360 / 2); cxp = int(u * w)
            strip = Image.new('RGB', (2 * half, int(h * 0.5)))
            wide = Image.new('RGB', (w * 2, h)); wide.paste(pic, (0, 0)); wide.paste(pic, (w, 0))
            c0 = cxp - half + (w if cxp - half < 0 else 0)
            strip = wide.crop((c0, int(h * 0.12), c0 + 2 * half, int(h * 0.62)))
            pic = strip
        pic.thumbnail((720, 480)); pic.save(fn, quality=85)
    index.append({'k': k, 'id': b.get('id'), 'file': fn.name, 'img': im[0], 'dist': round(bd, 1), 'pano': im[5],
                  'year': time.gmtime(im[4] / 1000).tm_year, 'h': b.get('h3') or b.get('h'), 'addr': b.get('addr', ''), 'name': b.get('n', ''), 't': b['t'],
                  'c': [round(float(cx), 1), round(float(cz), 1)]})
    print(f"  {len(index):3d} {fn.name}", end='\r', flush=True)
json.dump(index, open(out / 'index.json', 'w'), indent=0)
print('\nviews', len(index), 'of', len(targets))
