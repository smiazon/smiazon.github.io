#!/usr/bin/env python3
"""Phase 4 of the sweep, the piers: add one segment per Old Port pier (its long axis) to data/raw/sweep/segments.json and fetch
2 Mapillary panoramas standing on each (CC BY-SA 4.0) into data/raw/facades/ with their pose, like facade_refs.py does.
The Mapillary token is read by mapillary.py from ../.env and never printed.
Usage: python3 -I data/sweep_piers.py   (then run sweep_views.py)"""
import json, math, os, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import mapillary as M
SW = os.path.join(HERE, 'raw', 'sweep'); RAW = os.path.join(HERE, 'raw', 'facades')
PIERS = ['Quai King-Edward', 'Grand Quai', 'Quai des Convoyeurs', 'Quai Jacques-Cartier']
D = json.load(open(os.path.join(HERE, 'oldport.json'))); IM = json.load(open(os.path.join(HERE, 'mly', 'images.json')))
def pip(P, x, z):
    c = False
    for i in range(len(P)):
        (xi, zi), (xj, zj) = P[i], P[i - 1]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: c = not c
    return c
segs = json.load(open(os.path.join(SW, 'segments.json'))); segs = [s for s in segs if not s['id'].startswith('p')]
n = 0
for k, name in enumerate(PIERS):
    a = next((a for a in D['areas'] if a.get('k') == 'pier' and a.get('n') == name), None)
    if not a: continue
    P = a['p']; cx = sum(p[0] for p in P) / len(P); cz = sum(p[1] for p in P) / len(P)
    sxx = sum((p[0] - cx) ** 2 for p in P); szz = sum((p[1] - cz) ** 2 for p in P); sxz = sum((p[0] - cx) * (p[1] - cz) for p in P)
    th = 0.5 * math.atan2(2 * sxz, sxx - szz); tx, tz = math.cos(th), math.sin(th)
    us = [(p[0] - cx) * tx + (p[1] - cz) * tz for p in P]; u0, u1 = min(us), max(us)
    # landward end first (the end nearer the old town, x smaller)
    A = (cx + tx * u0, cz + tz * u0); B = (cx + tx * u1, cz + tz * u1)
    if A[0] > B[0]: A, B = B, A
    segs.append({'id': f'p{k:02d}', 'name': name, 'a': [round(A[0], 1), round(A[1], 1)], 'b': [round(B[0], 1), round(B[1], 1)], 'own': 0, 'k': 'pier', 'r': 40})
    on = sorted([im for im in IM if im[5] and pip(P, im[1], im[2])], key=lambda im: -im[4])
    if len(on) < 2:  # the local index has none: ask the API for this pier's box (panoramas first, then flat photos)
        LAT0, LON0 = 45.5046, -73.5566; KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
        lon = [LON0 + p[0] / KX for p in P]; lat = [LAT0 - p[1] / KZ for p in P]
        r = M.get('https://graph.mapillary.com/images', {'bbox': f'{min(lon)},{min(lat)},{max(lon)},{max(lat)}', 'fields': 'id,is_pano,computed_geometry,captured_at', 'limit': 500}) or {}
        for d in r.get('data', []):
            g = d.get('computed_geometry') or {}; c = g.get('coordinates')
            if not c: continue
            x, z = (c[0] - LON0) * KX, (LAT0 - c[1]) * KZ
            if pip(P, x, z): on.append([d['id'], x, z, 0, d.get('captured_at', 0), 1 if d.get('is_pano') else 0])
        on.sort(key=lambda im: (-im[5], -im[4]))
    got = 0
    for im in on:
        if got >= 2: break
        fn = os.path.join(RAW, f'{im[0]}.jpg'); meta = os.path.join(RAW, f'{im[0]}.json')
        if os.path.exists(fn) and os.path.exists(meta): got += 1; continue
        d = M.get(f'https://graph.mapillary.com/{im[0]}', {'fields': 'thumb_2048_url,computed_geometry,geometry,computed_compass_angle,compass_angle,computed_rotation,camera_parameters,camera_type,width,height'})
        url = d.pop('thumb_2048_url', None) if d else None
        if not url: continue
        with urllib.request.urlopen(url, timeout=60) as r: open(fn, 'wb').write(r.read())
        json.dump(d, open(meta, 'w')); got += 1; n += 1
    print(name, 'panoramas on it:', len(on), 'kept', got)
json.dump(segs, open(os.path.join(SW, 'segments.json'), 'w'))
print('downloaded', n)
