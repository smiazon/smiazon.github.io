#!/usr/bin/env python3
"""Find buildings missing from OpenStreetMap using the City of Montréal 2015 LiDAR.
Run after elev.py (needs D.elev, D.water1m). Anything solid >3.5 m above the ground that is not a
mapped building, not a tree crown (MNC canopy) and not on a road/bridge becomes a footprint.
LiDAR © Ville de Montréal (CC BY 4.0).
"""
import json, math, base64, numpy as np, cv2
from pyproj import CRS, Transformer
import tifffile

LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
wkt = open('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.prj').read()
tr = Transformer.from_crs(CRS.from_epsg(4326), CRS.from_wkt(wkt), always_xy=True)
class Raster:
    def __init__(self, tif, x0, y0, px, scale=1.0):
        self.a = tifffile.imread(tif).astype(np.float32); self.a[self.a <= -32000] = np.nan; self.a *= scale
        self.x0, self.y0, self.px = x0, y0, px
    def sample(self, gx, gz):
        lat = LAT0 - gz / KZ; lon = LON0 + gx / KX; E, N = tr.transform(lon, lat)
        c = ((E - self.x0) / self.px).astype(int); r = ((self.y0 - N) / self.px).astype(int)
        ok = (c >= 0) & (r >= 0) & (c < self.a.shape[1]) & (r < self.a.shape[0])
        out = np.full(np.shape(gx), np.nan, np.float32); out[ok] = self.a[r[ok], c[ok]]; return out

mns = Raster('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.tif', 296449.683, 5044444.35997, 1.0)
mnc = Raster('raw/MNC_2015_75cm_Ville-Marie.tif', 296449.79519, 5044443.90481, 0.75, 0.1)  # decimetres → m

D = json.load(open('oldport.json'))
D['buildings'] = [b for b in D['buildings'] if not b.get('lidar')]  # re-runnable
X0, X1, Z0, Z1 = D['bounds']; X0, Z0 = math.floor(X0), math.floor(Z0)
W, H = int(math.ceil(X1 - X0)), int(math.ceil(Z1 - Z0))
xs = X0 + 0.5 + np.arange(W); zs = Z0 + 0.5 + np.arange(H)
GX, GZ = np.meshgrid(xs, zs)
print('sampling LiDAR', W, 'x', H)
S = mns.sample(GX, GZ); C = mnc.sample(GX, GZ); C = np.where(np.isfinite(C), C, 0)
E = D['elev']; ed = np.frombuffer(base64.b64decode(E['data']), np.int16).reshape(E['h'], E['w']) / 10.0 + E['E0']
gi = np.clip(((GX - E['x0']) / E['step']).astype(int), 0, E['w'] - 1); gj = np.clip(((GZ - E['z0']) / E['step']).astype(int), 0, E['h'] - 1)
G = ed[gj, gi]
N = S - G

def P(poly): return np.round(np.asarray([[p[0] - X0, p[1] - Z0] for p in poly])).astype(np.int32)
osm = np.zeros((H, W), np.uint8)
for b in D['buildings']: cv2.fillPoly(osm, [P(b['p'])], 1)
osm = cv2.dilate(osm, np.ones((5, 5), np.uint8))
road = np.zeros((H, W), np.uint8)
VEH = {'motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'service', 'living_street', 'pedestrian', 'cycleway', 'footway', 'sidewalk', 'crossing'}
for r in D['roads']:
    if r['k'] in VEH or r.get('b'): cv2.polylines(road, [P(r['p'])], False, 1, max(1, int(r['w'])))
rails = np.zeros((H, W), np.uint8)
for r in D.get('rails', []):
    pts = r['p'] if isinstance(r, dict) else r
    try: cv2.polylines(rails, [P(pts)], False, 1, 5)
    except Exception: pass
Wm = D['water1m']; wb = np.unpackbits(np.frombuffer(base64.b64decode(Wm['bits']), np.uint8))[:Wm['w'] * Wm['h']].reshape(Wm['h'], Wm['w'])
water = np.zeros((H, W), np.uint8)
oi, oj = int(Wm['x0'] - X0), int(Wm['z0'] - Z0)
sub = wb[max(0, -oj):, max(0, -oi):]; water[max(0, oj):max(0, oj) + sub.shape[0], max(0, oi):max(0, oi) + sub.shape[1]] = sub[:H - max(0, oj), :W - max(0, oi)]
for a in D['areas']:
    if a['k'] == 'water': cv2.fillPoly(water, [P(a['p'])], 1)

# structures the game already models by hand (Silo No. 5 complex, the ferris wheel)
skip = np.zeros((H, W), np.uint8)
for key in ('silo', 'wheel'):
    o = D.get('extra', {}).get(key)
    if o: cv2.fillPoly(skip, [P(o)], 1)
cv2.rectangle(skip, (int(465 - X0), int(560 - Z0)), (int(560 - X0), int(Z1 - Z0)), 1, -1)
skip = cv2.dilate(skip, np.ones((15, 15), np.uint8))
cand = (skip == 0) & (np.nan_to_num(N) > 3.5) & (C < 2.5) & (osm == 0) & (water == 0)
cand = cv2.morphologyEx(cand.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8), iterations=2)
n, lab, stats, _ = cv2.connectedComponentsWithStats(cand, 8)
out = []; rej = {'small': 0, 'thin': 0, 'road': 0, 'rail': 0}
for k in range(1, n):
    x, y, w, h, area = stats[k]
    if area < 60: rej['small'] += 1; continue
    m = (lab[y:y + h, x:x + w] == k)
    cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    (cx, cy), (rw, rh), ang = cv2.minAreaRect(c)
    if min(rw, rh) < 5 or max(rw, rh) / max(1, min(rw, rh)) > 7: rej['thin'] += 1; continue
    if road[y:y + h, x:x + w][m].mean() > 0.25: rej['road'] += 1; continue
    if rails[y:y + h, x:x + w][m].mean() > 0.3: rej['rail'] += 1; continue
    ap = cv2.approxPolyDP(c, 1.2, True).reshape(-1, 2)
    if len(ap) > 14 or cv2.contourArea(ap) < 0.75 * area:  # messy outline → its rotated rectangle
        ap = cv2.boxPoints(((cx, cy), (rw, rh), ang))
    poly = [[round(float(px + x + X0), 1), round(float(py + y + Z0), 1)] for px, py in ap]
    hs = N[y:y + h, x:x + w][m]; hs = hs[np.isfinite(hs)]
    g = float(np.nanmin(G[y:y + h, x:x + w][m]))
    hh = float(np.percentile(hs, 88))
    top = S[y:y + h, x:x + w][m]; top = top[np.isfinite(top)]
    pitch = 1 if (np.percentile(top, 95) - np.percentile(top, 40)) > 2.2 and hh < 30 else 0
    out.append({'p': poly, 'h': round(hh, 1), 'lv': 0, 't': 'lidar', 'n': '', 'mh': 0, 'roof': '', 'hist': 0, 'tour': '', 'mm': '',
                'h3': round(hh, 1), 'g': round(g - E['E0'], 2), 'wet': 0, 'pitch': pitch, 'lidar': 1})
D['buildings'] = [b for b in D['buildings'] if not b.get('lidar')] + out
json.dump(D, open('oldport.json', 'w'), separators=(',', ':'))
print('added', len(out), 'LiDAR buildings; rejected', rej)
