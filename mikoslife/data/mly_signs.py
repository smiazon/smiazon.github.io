#!/usr/bin/env python3
"""Street photos of every business sign (Mapillary, CC BY-SA 4.0), for the neon sign pass (data/signs.json, js/bizsigns.js).
For each sign the game exported (data/review/bizsigns_export.json: position, facing, width), pick the best photo in
data/mly/images.json that looks at the front (a close, recent flat photo aimed at it, else a panorama in front of it),
fetch it once through mapillary.py's get() (token from ../.env, never printed), cut a perspective view aimed at the front,
and keep only that view: data/mly/signs/<sign index>.jpg + data/mly/signs/index.json. Full images are not kept.
Usage: python -I data/mly_signs.py [--retry]   (needs numpy + Pillow)
  --retry: for the businesses data/signs_vision.json marks skipped (no sign to be seen), try the next best daylight photo -> <i>_b.jpg
"""
import json, math, os, sys, time, io, urllib.request, pathlib
import numpy as np
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from mapillary import get, OUT as MLY
OUT = MLY / 'signs'; OUT.mkdir(parents=True, exist_ok=True)
signs = json.load(open(HERE / 'review' / 'bizsigns_export.json'))
imgs = json.load(open(MLY / 'images.json'))
G = {}
for i in imgs: G.setdefault((int(i[1] // 30), int(i[2] // 30)), []).append(i)

RETRY = '--retry' in sys.argv
def local_hour(ts): return (time.gmtime(ts / 1000).tm_hour - 4) % 24  # Montréal (EDT; near enough for daylight)
def cands(s, exclude=()):
    nx, nz = s['nx'], s['nz']; tx, tz = nz, -nx; out = []
    for gx in range(int(s['x'] // 30) - 1, int(s['x'] // 30) + 2):
        for gz in range(int(s['z'] // 30) - 1, int(s['z'] // 30) + 2):
            for i in G.get((gx, gz), []):
                dx, dz = i[1] - s['x'], i[2] - s['z']; v = dx * nx + dz * nz; u = dx * tx + dz * tz; d = math.hypot(dx, dz)
                if v < 2.2 or d > 22 or d < 3.5 or i[0] in exclude: continue
                if RETRY and not (8 <= local_hour(i[4]) <= 18): continue
                obl = math.degrees(math.atan2(abs(u), v))
                if obl > 60: continue
                yr = time.gmtime(i[4] / 1000).tm_year
                if i[5]: sc = abs(d - 9) + obl * 0.08 + max(0, 2025 - yr) * 1.2 + 4
                else:
                    brg = math.degrees(math.atan2(-dx, dz)) % 360; dh = abs((brg - i[3] + 540) % 360 - 180)
                    if dh > 22: continue
                    sc = abs(d - 8) + obl * 0.08 + dh * 0.15 + max(0, 2025 - yr) * 1.2
                out.append((sc, i))
    out.sort(key=lambda q: q[0]); return [q[1] for q in out[:3]]

def rodrigues(r):
    r = np.asarray(r, float); th = np.linalg.norm(r)
    if th < 1e-12: return np.eye(3)
    k = r / th; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + math.sin(th) * K + (1 - math.cos(th)) * K @ K

W, H = 560, 340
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
        if ok.mean() < 0.5: return None
    o = A[np.clip(v.astype(int), 0, ph - 1), np.clip(u.astype(int), 0, pw - 1)].copy(); o[~ok] = 40
    return Image.fromarray(o)

LAT0, LON0 = 45.5046, -73.5566; KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
idxp = OUT / 'index.json'; index = json.load(open(idxp)) if idxp.exists() else {}
plan = {}
skipped = set()
if RETRY:
    vp = HERE / 'signs_vision.json'
    skipped = {n for n, v in json.load(open(vp)).items() if 'skip' in v} if vp.exists() else set()
for s in signs:
    key = str(s['i']) + ('_b' if RETRY else '')
    if key in index: continue
    if RETRY and (s['name'] not in skipped or str(s['i']) not in index): continue
    c = cands(s, {index[str(s['i'])]['img']} if RETRY else ())
    if c: plan.setdefault(c[0][0], (c[0], []))[1].append(s)
print(len(plan), 'photos for', sum(len(v[1]) for v in plan.values()), 'signs')
n = 0
for iid, (im, ss) in plan.items():
    try:
        meta = get(f'https://graph.mapillary.com/{iid}', {'fields': 'camera_type,computed_rotation,camera_parameters,computed_geometry,geometry,thumb_2048_url,thumb_original_url,width,height'})
        if not meta.get('computed_rotation'): continue
        pano = meta.get('camera_type') in ('spherical', 'equirectangular')
        url = meta.get('thumb_original_url') if pano else meta.get('thumb_2048_url')
        url = url or meta.get('thumb_2048_url')
        with urllib.request.urlopen(url, timeout=90) as r: A = np.asarray(Image.open(io.BytesIO(r.read())).convert('RGB'))
    except SystemExit as e: print('skip', iid, str(e)[:80]); continue
    except Exception as e: print('skip', iid, type(e).__name__); continue
    lon, lat = (meta.get('computed_geometry') or meta['geometry'])['coordinates']; cx, cz = (lon - LON0) * KX, (LAT0 - lat) * KZ
    for s in ss:
        e, nn = s['x'] - cx, -(s['z'] - cz); dd = math.hypot(e, nn)
        fw = np.array([e, nn, 3.0 - 2.2]); fw /= np.linalg.norm(fw)
        hfov = max(26, min(80, math.degrees(2 * math.atan((s['sw'] / 2 + 1.6) / max(dd, 1)))))
        v = view(A, meta, fw, hfov)
        if v is None: continue
        key = str(s['i']) + ('_b' if RETRY else '')
        v.save(OUT / f"{key}.jpg", quality=88); index[key] = {'img': iid, 'd': round(dd, 1), 'pano': pano, 'name': s['name']}
    n += 1
    if n % 20 == 0: json.dump(index, open(idxp, 'w')); print(n, 'photos', len(index), 'views', flush=True)
json.dump(index, open(idxp, 'w'))
print('done', len(index), 'views')
