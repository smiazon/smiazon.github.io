#!/usr/bin/env python3
"""streets_real.py: what the street looks like underfoot at each corner, out of the raw OpenStreetMap files already on disk.
Reads  data/oldport_osm.json (crossings and how each is marked) and data/barriers_osm.json (kerbs: lowered, flush, tactile plates).
Writes data/streets_real.json:
  x: [x, z, mark, tactile]   every mapped crossing, mark 0 no paint, 1 two white lines, 2 zebra bars, 3 a band of other paving
  t: [x, z]                  kerbs with a tactile plate
  k: [x, z]                  lowered or flush kerbs
  sq: {n, sf, p}             named squares mapped as a paved area and nothing else (no highway or place tag, so data/build.py leaves
                             them out): their name, surface and outline. Place Jacques-Cartier is one
Run again after fetching new map data:  python3 data/streets_real.py   (no network, standard library only)
Game coordinates: metres from Place d'Armes, x east, z south, as in data/build.py."""
import json, math, os
H = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(H, 'oldport.json')))
LAT0, LON0 = 45.5046, -73.5566
MX, MZ = 111320.0 * math.cos(math.radians(LAT0)), 111132.0   # as in data/build.py
x0, x1, z0, z1 = D['bounds'] if isinstance(D['bounds'], list) else (-600, 1800, -1200, 1900)
def geo(lat, lon): return (round((lon - LON0) * MX, 2), round(-(lat - LAT0) * MZ, 2))
E = json.load(open(os.path.join(H, 'oldport_osm.json')))['elements']
B = json.load(open(os.path.join(H, 'barriers_osm.json')))['elements']
def ok(p): return x0 <= p[0] <= x1 and z0 <= p[1] <= z1
def mark(t):
    m = t.get('crossing:markings'); c = t.get('crossing')
    if m in ('zebra', 'zebra:bicolour', 'ladder'): return 2
    if m == 'surface': return 3
    if m in ('lines', 'dashes', 'yes', 'dots'): return 1
    if m == 'no' or c in ('unmarked', 'no', None): return 0
    return 1 if c in ('uncontrolled', 'traffic_signals', 'marked') else 0
ND = {e['id']: (e['lat'], e['lon']) for e in E if e['type'] == 'node'}
nodes, ways = [], []
for e in E:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('highway') == 'crossing':
        p = geo(e['lat'], e['lon'])
        if ok(p): nodes.append([p[0], p[1], mark(t), 1 if t.get('tactile_paving') == 'yes' else 0])
    elif e['type'] == 'way' and t.get('footway') == 'crossing':
        g = [geo(*ND[n]) for n in e.get('nodes', []) if n in ND]
        if len(g) < 2: continue
        L = [math.dist(g[i], g[i + 1]) for i in range(len(g) - 1)]; s = sum(L) / 2
        for i, l in enumerate(L):
            if s <= l:
                f = s / (l or 1); p = (round(g[i][0] + (g[i + 1][0] - g[i][0]) * f, 2), round(g[i][1] + (g[i + 1][1] - g[i][1]) * f, 2)); break
            s -= l
        if ok(p): ways.append([p[0], p[1], mark(t), 0])
X = list(nodes)
for w in ways:
    n = min(nodes, key=lambda q: math.dist(q[:2], w[:2]), default=None)
    if n and math.dist(n[:2], w[:2]) < 7:
        if not n[2] and w[2]: n[2] = w[2]   # the way says how it is painted, its node only that it is there
    else: X.append(w)
T, K = [], []
for e in B:
    t = e.get('tags', {})
    if e['type'] != 'node' or not (t.get('barrier') == 'kerb' or 'kerb' in t): continue
    p = geo(e['lat'], e['lon'])
    if not ok(p): continue
    if t.get('tactile_paving') == 'yes': T.append([p[0], p[1]])
    if t.get('kerb') in ('lowered', 'flush'): K.append([p[0], p[1]])
PAVED = {'paving_stones', 'sett', 'cobblestone', 'flagstone', 'bricks', 'granite'}
SQ = []
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'way' or t.get('area') != 'yes' or not t.get('name') or t.get('surface') not in PAVED: continue
    if any(q in t for q in ('highway', 'place', 'man_made', 'leisure', 'building', 'landuse')): continue
    g = [geo(*ND[n]) for n in e.get('nodes', []) if n in ND]
    if len(g) > 3 and any(ok(p) for p in g): SQ.append({'n': t['name'], 'sf': t['surface'], 'p': [list(p) for p in (g[:-1] if g[0] == g[-1] else g)]})
json.dump({'src': 'OpenStreetMap contributors (ODbL), from data/oldport_osm.json and data/barriers_osm.json by data/streets_real.py', 'x': X, 't': T, 'k': K, 'sq': SQ}, open(os.path.join(H, 'streets_real.json'), 'w'), separators=(',', ':'))
from collections import Counter
print(len(X), 'crossings', dict(Counter(q[2] for q in X)), len(T), 'tactile plates', len(K), 'lowered kerbs', len(SQ), 'paved squares:', ', '.join(q['n'] for q in SQ))
