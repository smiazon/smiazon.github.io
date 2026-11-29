#!/usr/bin/env python3
"""Enrich oldport.json with City of Montréal open data (2015 LiDAR-derived rasters):
  - MNS (terrain + buildings, 1 m): real building heights & ground under each building,
    and a terrain heightmap (buildings masked out and filled).
  - MNC (canopy height, 75 cm): tree crowns detected in parks.
Also adds OSM geometry for Silo n°5 and La Grande Roue.
Sources: Ville de Montréal, donnees.montreal.ca (CC BY 4.0) · © OpenStreetMap contributors (ODbL)."""
import json, math, base64
import numpy as np, tifffile
from pyproj import CRS, Transformer

LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
def to_ll(x, z): return LAT0 - np.asarray(z) / KZ, LON0 + np.asarray(x) / KX

wkt = open('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.prj').read()
tr = Transformer.from_crs(CRS.from_epsg(4326), CRS.from_wkt(wkt), always_xy=True)

class Raster:
    def __init__(self, tif, x0, y0, px):
        self.a = tifffile.imread(tif); self.x0, self.y0, self.px = x0, y0, px
        self.a = self.a.astype(np.float32); self.a[self.a <= -32000] = np.nan
    def sample(self, gx, gz):
        lat, lon = to_ll(gx, gz); E, N = tr.transform(lon, lat)
        c = ((E - self.x0) / self.px).astype(int); r = ((self.y0 - N) / self.px).astype(int)
        ok = (c >= 0) & (r >= 0) & (c < self.a.shape[1]) & (r < self.a.shape[0])
        out = np.full(np.shape(gx), np.nan, np.float32); out[ok] = self.a[r[ok], c[ok]]; return out

mns = Raster('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.tif', 296449.683, 5044444.35997, 1.0)
mnc = Raster('raw/MNC_2015_75cm_Ville-Marie.tif', 296449.79519, 5044443.90481, 0.75)
print('MNS', np.nanmin(mns.a), np.nanmax(mns.a), 'MNC', np.nanmin(mnc.a), np.nanmax(mnc.a))

D = json.load(open('oldport.json'))
X0, X1, Z0, Z1 = D['bounds']

def pip(poly, x, z):
    """vectorised point-in-polygon"""
    P = np.asarray(poly); ins = np.zeros(x.shape, bool); j = len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[j]
        cond = ((zi > z) != (zj > z)) & (x < (xj - xi) * (z - zi) / ((zj - zi) + 1e-12) + xi)
        ins ^= cond; j = i
    return ins

# ------------------------------------------------ terrain heightmap (2 m)
STEP = 2.0
gxs = np.arange(X0, X1 + STEP, STEP); gzs = np.arange(Z0, Z1 + STEP, STEP)
GX, GZ = np.meshgrid(gxs, gzs)
T = mns.sample(GX, GZ)
bm = np.zeros(T.shape, bool)
for b in D['buildings']:
    P = np.asarray(b['p']); x0, z0 = P.min(0) - 3; x1, z1 = P.max(0) + 3
    i0, i1 = int((x0 - X0) / STEP), int((x1 - X0) / STEP) + 1; j0, j1 = int((z0 - Z0) / STEP), int((z1 - Z0) / STEP) + 1
    i0, j0 = max(i0, 0), max(j0, 0); i1, j1 = min(i1, T.shape[1]), min(j1, T.shape[0])
    if i1 <= i0 or j1 <= j0: continue
    sx, sz = GX[j0:j1, i0:i1], GZ[j0:j1, i0:i1]
    m = pip(P, sx, sz)
    # dilate by one cell (roof overhangs)
    m2 = m.copy(); m2[1:] |= m[:-1]; m2[:-1] |= m[1:]; m2[:, 1:] |= m[:, :-1]; m2[:, :-1] |= m[:, 1:]
    bm[j0:j1, i0:i1] |= m2
T[bm] = np.nan
wm0 = np.zeros(T.shape, bool)
for a in D['areas']:
    if a['k'] == 'water': wm0 |= pip(np.asarray(a['p']), GX, GZ)
T[wm0] = np.nan
# remove remaining spikes (bridges, cranes, vehicles): local median-ish clamp
def fill(A, it=400):
    A = A.copy()
    for k in range(it):
        nanm = np.isnan(A)
        if not nanm.any(): break
        P = np.pad(A, 1, constant_values=np.nan)
        nb = np.stack([P[:-2, 1:-1], P[2:, 1:-1], P[1:-1, :-2], P[1:-1, 2:], P[:-2, :-2], P[2:, 2:], P[:-2, 2:], P[2:, :-2]])
        with np.errstate(all='ignore'): mean = np.nanmean(nb, 0)
        A[nanm] = mean[nanm]
    return A
T = fill(T)
# grey opening (min then max filter, ~40 m window) removes unmapped buildings / bridges from the ground
def shift_filter(A, r, fn):
    out = A.copy()
    for ax in (0, 1):
        P = np.pad(out, [(r, r) if a == ax else (0, 0) for a in (0, 1)], mode='edge'); acc = None
        for k in range(2 * r + 1):
            sl = P[k:k + out.shape[0], :] if ax == 0 else P[:, k:k + out.shape[1]]
            acc = sl.copy() if acc is None else fn(acc, sl)
        out = acc
    return out
T = shift_filter(shift_filter(T, 10, np.minimum), 10, np.maximum)
# light smoothing (2 passes of 3x3 box)
for _ in range(2):
    P = np.pad(T, 1, mode='edge'); T = sum(P[1 + dj:P.shape[0] - 1 + dj, 1 + di:P.shape[1] - 1 + di] for dj in (-1, 0, 1) for di in (-1, 0, 1)) / 9.0

# reference level = quays / piers (the Old Port promenade)
qs = []
for a in D['areas']:
    if a['k'] == 'pier':
        P = np.asarray(a['p']); m = pip(P, GX, GZ); qs.append(T[m])
E0 = float(np.median(np.concatenate(qs))) if qs else float(np.nanpercentile(T, 10))
# water surface: sample river cells
wm = np.zeros(T.shape, bool)
for a in D['areas']:
    if a['k'] == 'water': wm |= pip(np.asarray(a['p']), GX, GZ)
raw_water = mns.sample(GX, GZ)[wm]
WATER = float(np.nanmedian(raw_water)) if np.isfinite(raw_water).any() else E0 - 4
print(f'E0 (quay level) {E0:.2f} m  water surface {WATER:.2f} m  terrain {np.nanmin(T):.1f}..{np.nanmax(T):.1f}')
rel = np.round((T - E0) * 10).astype(np.int16)
D['elev'] = {'x0': X0, 'z0': Z0, 'step': STEP, 'w': int(rel.shape[1]), 'h': int(rel.shape[0]), 'E0': round(E0, 2), 'water': round(WATER - E0, 2),
             'data': base64.b64encode(rel.tobytes()).decode()}

# ------------------------------------------------ LiDAR water mask (1 m): true shoreline, canal, basins
W1 = int(math.floor(X1) - math.floor(X0)) + 1; H1 = int(math.floor(Z1) - math.floor(Z0)) + 1
def raster(poly, w, h, x0, z0, st=1.0):
    P = np.asarray(poly, float); out = np.zeros((h, w), bool)
    ax, az = P[:, 0], P[:, 1]; bx, bz = np.roll(ax, -1), np.roll(az, -1)
    zmin, zmax = max(0, int((az.min() - z0) / st)), min(h - 1, int((az.max() - z0) / st) + 1)
    for j in range(zmin, zmax + 1):
        zc = z0 + (j + 0.5) * st
        m = (az > zc) != (bz > zc)
        if not m.any(): continue
        xs = np.sort(ax[m] + (zc - az[m]) * (bx[m] - ax[m]) / (bz[m] - az[m]))
        for a, b in zip(xs[0::2], xs[1::2]):
            i0 = max(0, int(np.ceil((a - x0) / st - 0.5))); i1 = min(w - 1, int(np.floor((b - x0) / st - 0.5)))
            if i1 >= i0: out[j, i0:i1 + 1] = True
    return out
fx0, fz0 = math.floor(X0), math.floor(Z0)
osmW = np.zeros((H1, W1), bool); canalW = np.zeros((H1, W1), bool)
for a in D['areas']:
    if a['k'] == 'water':
        r = raster(a['p'], W1, H1, fx0, fz0); osmW |= r
        if any(k in (a.get('n') or '') for k in ('Canal', 'Peel', 'clusiers')): canalW |= r
for a in D['areas']:
    if a['k'] in ('island', 'pier'): osmW &= ~raster(a['p'], W1, H1, fx0, fz0)
X1g, Z1g = np.meshgrid(np.arange(W1) + fx0 + 0.5, np.arange(H1) + fz0 + 0.5)
M1 = mns.sample(X1g, Z1g)
def dilate(B, r):
    A = B.astype(np.uint8); return shift_filter(A, r, np.maximum).astype(bool)
nearW = dilate(osmW, 30); nearC = dilate(canalW, 25)
canal_lvl = float(np.nanmedian(M1[canalW])) if canalW.any() else WATER
print(f'canal surface {canal_lvl:.2f} m')
lvl = np.where(nearC, canal_lvl, WATER)
nan = np.isnan(M1)
# river-level surface anywhere is river (the St. Lawrence outline in OSM is clipped); canal level only next to the canal
riverW = osmW & ~dilate(canalW, 3)
wat0 = (nearW & (M1 <= lvl + 0.9)) | (M1 <= WATER + 0.5) | (riverW & ((M1 <= WATER + 2.5) | np.isnan(M1)))
# LiDAR has no return on much of the open water: a gap counts as water only when the valid cells around it are mostly water
# (outside the scan's borough there's no data at all — those gaps stay land, the game adds mapped canal basins itself)
def box(A, r):
    c = np.cumsum(np.cumsum(np.pad(A.astype(np.int32), ((r + 1, r), (r + 1, r))), 0), 1)
    return c[2 * r + 1:, 2 * r + 1:] - c[:-2 * r - 1, 2 * r + 1:] - c[2 * r + 1:, :-2 * r - 1] + c[:-2 * r - 1, :-2 * r - 1]
cw, cv = box(wat0, 8), box(~nan, 8)
wat = wat0 | (nan & (cv > 20) & (cw > 0.55 * cv))
# clean speckles: drop isolated water cells, fill tiny land holes
k = sum(np.roll(np.roll(wat, dj, 0), di, 1).astype(np.int8) for dj in (-1, 0, 1) for di in (-1, 0, 1))
wat = (wat & (k >= 4)) | (~wat & (k >= 8))
print('water cells', int(wat.sum()), 'osm water cells', int(osmW.sum()))
D['water1m'] = {'x0': fx0, 'z0': fz0, 'w': W1, 'h': H1, 'canal': round(canal_lvl - E0, 2), 'bits': base64.b64encode(np.packbits(wat.ravel())).decode(), 'cbits': base64.b64encode(np.packbits((wat & nearC).ravel())).decode()}

# ------------------------------------------------ building heights
def ground_at(x, z):
    i = np.clip(((np.asarray(x) - X0) / STEP).astype(int), 0, T.shape[1] - 1); j = np.clip(((np.asarray(z) - Z0) / STEP).astype(int), 0, T.shape[0] - 1)
    return T[j, i]
nb = 0
for b in D['buildings']:
    P = np.asarray(b['p']); x0, z0 = P.min(0); x1, z1 = P.max(0)
    xs = np.arange(x0 + 0.5, x1, 1.0); zs = np.arange(z0 + 0.5, z1, 1.0)
    if len(xs) == 0 or len(zs) == 0: continue
    SX, SZ = np.meshgrid(xs, zs); m = pip(P, SX, SZ)
    if m.sum() < 4: continue
    roof = mns.sample(SX[m], SZ[m]); roof = roof[np.isfinite(roof)]
    if len(roof) < 4: continue
    g = float(np.nanmin(ground_at(SX[m], SZ[m])))
    h = float(np.percentile(roof, 88)) - g
    if not math.isfinite(h) or h < 2 or h > 260: continue
    b['h3'] = round(h, 1); b['g'] = round(g - E0, 2)
    ii = np.clip((SX[m] - fx0).astype(int), 0, W1 - 1); jj = np.clip((SZ[m] - fz0).astype(int), 0, H1 - 1)
    b['wet'] = 1 if wat[jj, ii].mean() > 0.45 else 0
    b['pitch'] = 1 if (np.percentile(roof, 95) - np.percentile(roof, 40)) > 2.2 and h < 30 else 0
    nb += 1
print('buildings with LiDAR height:', nb, '/', len(D['buildings']))

# ------------------------------------------------ canopy trees in parks
trees = []
for a in D['areas']:
    if a['k'] not in ('park', 'grass', 'island'): continue
    P = np.asarray(a['p']); x0, z0 = P.min(0); x1, z1 = P.max(0)
    xs = np.arange(x0, x1, 1.5); zs = np.arange(z0, z1, 1.5)
    if len(xs) < 3 or len(zs) < 3: continue
    SX, SZ = np.meshgrid(xs, zs); H = mnc.sample(SX, SZ); H = np.where(np.isfinite(H), H, 0)
    H = H / 10.0  # canopy stored in decimetres
    m = pip(P, SX, SZ)
    Pd = np.pad(H, 2, constant_values=0); isMax = np.ones(H.shape, bool)
    for dj in range(-2, 3):
        for di in range(-2, 3):
            if di == 0 and dj == 0: continue
            isMax &= H >= Pd[2 + dj:2 + dj + H.shape[0], 2 + di:2 + di + H.shape[1]]
    sel = isMax & m & (H > 3.5)
    for x, z, h in zip(SX[sel], SZ[sel], H[sel]):
        trees.append([round(float(x), 1), round(float(z), 1), round(float(min(h, 28)), 1)])
print('canopy trees in parks:', len(trees))
D['canopy'] = trees

# ------------------------------------------------ extra OSM geometry (silo, big wheel)
q3 = json.load(open('q3.json'))
ex = {}
for e in q3['elements']:
    g = [[round((p['lon'] - LON0) * KX, 1), round(-(p['lat'] - LAT0) * KZ, 1)] for p in e.get('geometry', [])]
    if e['id'] == 47175253: ex['silo'] = g
    if e['id'] == 1097403710: ex['wheel'] = g
D['extra'] = ex
# ------------------------------------------------ bridge & pier deck profiles, read from the LiDAR surface model
nbp = 0
for r in D['roads']:
    if not (r.get('b') or r['k'] == 'pier'): continue
    P = np.asarray(r['p'], float)
    if len(P) < 2: continue
    seg = np.hypot(*np.diff(P, axis=0).T); L = seg.sum()
    if L < 3: continue
    cum = np.concatenate([[0], np.cumsum(seg)]); ss = np.arange(0, L + 0.01, 2.0)
    xs = np.interp(ss, cum, P[:, 0]); zs = np.interp(ss, cum, P[:, 1])
    dx = np.gradient(xs); dz = np.gradient(zs); nl = np.hypot(dx, dz) + 1e-9; nx, nz = -dz / nl, dx / nl
    off = [-r['w'] * 0.25, 0, r['w'] * 0.25]
    H = np.stack([mns.sample(xs + nx * o, zs + nz * o) for o in off])
    prof = np.nanmedian(H, 0)
    ok = np.isfinite(prof)
    if ok.mean() < 0.6: continue
    prof = np.interp(ss, ss[ok], prof[ok])
    # remove spikes (vehicles, boats, lamp posts): running median over 5 samples
    pad = np.pad(prof, 2, mode='edge'); prof = np.array([np.median(pad[i:i + 5]) for i in range(len(prof))])
    r['bz'] = [round(float(v - E0), 2) for v in prof]; nbp += 1
print('bridge/pier deck profiles from LiDAR:', nbp)
json.dump(D, open('oldport.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('written')
