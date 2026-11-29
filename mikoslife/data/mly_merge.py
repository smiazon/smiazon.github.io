#!/usr/bin/env python3
"""Merge Mapillary detections (mly/features.json, mly/images.json) into oldport.json as D.mly.
Run after build.py and elev.py. Detections are clustered per class (the same object is seen
from many photos), and a 20 m coverage grid records where street-level imagery exists, so the
game only replaces its procedural street furniture where Mapillary actually looked.
Imagery/detections © Mapillary contributors, CC BY-SA 4.0.
"""
import json, math, pathlib
HERE = pathlib.Path(__file__).resolve().parent
D = json.loads((HERE / 'oldport.json').read_text())
feats = json.loads((HERE / 'mly' / 'features.json').read_text())
imgs = json.loads((HERE / 'mly' / 'images.json').read_text())

CLASSES = {  # class: (matcher, cluster radius m)
    'light':   (lambda v: v == 'object--street-light', 5),
    'bench':   (lambda v: v == 'object--bench', 2.5),
    'bin':     (lambda v: v == 'object--trash-can', 2.5),
    'hydrant': (lambda v: v == 'object--fire-hydrant', 4),
    'bike':    (lambda v: v == 'object--bike-rack', 3),
    'zebra':   (lambda v: v == 'marking--discrete--crosswalk-zebra', 5),
    'plain':   (lambda v: v == 'construction--flat--crosswalk-plain', 5),
    'manhole': (lambda v: v == 'object--manhole', 2),
    'grate':   (lambda v: v == 'object--catch-basin', 2),
    'tl':      (lambda v: v.startswith('object--traffic-light--general'), 4),
    'pedl':    (lambda v: v.startswith('object--traffic-light--pedestrians'), 3),
    'meter':   (lambda v: v == 'object--parking-meter', 3),
    'pole':    (lambda v: v == 'object--support--utility-pole', 3),
    'banner':  (lambda v: v == 'object--banner', 4),
    'store':   (lambda v: v == 'object--sign--store', 3),
    'jbox':    (lambda v: v == 'object--junction-box', 3),
    'stop':    (lambda v: v.startswith('regulatory--stop--'), 4),
    'cctv':    (lambda v: v == 'object--cctv-camera', 4),
}
b = D['bounds']
def inb(x, z): return b[0] <= x <= b[1] and b[2] <= z <= b[3]

def cluster(pts, r):
    cell = {}
    out = []
    for x, z in pts:
        gx, gz = int(x // r), int(z // r)
        hit = None
        for i in (gx - 1, gx, gx + 1):
            for j in (gz - 1, gz, gz + 1):
                for c in cell.get((i, j), []):
                    if math.hypot(c[0] / c[2] - x, c[1] / c[2] - z) < r: hit = c; break
                if hit: break
            if hit: break
        if hit: hit[0] += x; hit[1] += z; hit[2] += 1
        else:
            c = [x, z, 1]; cell.setdefault((gx, gz), []).append(c); out.append(c)
    return [[round(c[0] / c[2], 1), round(c[1] / c[2], 1)] for c in out]

mly = {}
for name, (m, r) in CLASSES.items():
    pts = [(f[0], f[1]) for f in feats if m(f[2]) and inb(f[0], f[1])]
    mly[name] = cluster(pts, r)
cov = sorted({int(x // 20) * 65536 + int(z // 20) + 0 for _, x, z, *_ in imgs if inb(x, z)})
mly['cov'] = cov
D['mly'] = mly
(HERE / 'oldport.json').write_text(json.dumps(D, separators=(',', ':')))
print('coverage cells', len(cov), {k: len(v) for k, v in mly.items() if k != 'cov'})
