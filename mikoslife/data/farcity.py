#!/usr/bin/env python3
"""The rest of Montréal as a backdrop (low detail): downtown skyline, Mount Royal, Île Sainte-Hélène.
From the City of Montréal 2015 LiDAR surface model (MNS, 1 m) and canopy model (MNC), Ville-Marie borough:
  * ground  — grey opening of the surface (removes buildings, keeps the mountain), 8 m grid
  * buildings — surface minus ground > 3.5 m (not tree canopy), 4 m cells merged into boxes
Cells inside the detailed play map are skipped (the game builds those itself).
Output: city3d/farcity.bin + farcity.json.   LiDAR © Ville de Montréal (CC BY 4.0).
"""
import json, math, struct, numpy as np, tifffile
from pyproj import CRS, Transformer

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
mnc = Raster('raw/MNC_2015_75cm_Ville-Marie.tif', 296449.79519, 5044443.90481, 0.75, 0.1)
D = json.load(open('oldport.json')); E0 = D['elev']['E0']; WATER = D['elev']['water'] + E0
B = D['bounds']

X0, X1, Z0, Z1 = -3900, 2900, -3900, 2000
C = 4.0
xs = np.arange(X0 + C / 2, X1, C); zs = np.arange(Z0 + C / 2, Z1, C)
GX, GZ = np.meshgrid(xs, zs)
print('sampling', GX.shape)
# max of a 2x2 sub-sample per 4 m cell keeps thin towers
S = np.nanmax(np.stack([mns.sample(GX + dx, GZ + dz) for dx in (-1, 1) for dz in (-1, 1)]), 0)
CAN = mnc.sample(GX, GZ); CAN = np.where(np.isfinite(CAN), CAN, 0)
H, W = S.shape

def mfilt(A, r, fn):
    out = A.copy()
    for ax in (0, 1):
        acc = out.copy()
        for k in range(1, r + 1):
            acc = fn(acc, np.roll(out, k, ax)); acc = fn(acc, np.roll(out, -k, ax))
        out = acc
    return out
valid = np.isfinite(S)
# outside the borough the scan has no data: fill the gaps from the nearest measured ground (not water)
def fill(A, it=300):
    A = A.copy()
    for _ in range(it):
        nan = np.isnan(A)
        if not nan.any(): break
        nb = np.stack([np.roll(A, 1, 0), np.roll(A, -1, 0), np.roll(A, 1, 1), np.roll(A, -1, 1)])
        with np.errstate(all='ignore'): m = np.nanmean(nb, 0)
        A[nan] = m[nan]
    return np.where(np.isnan(A), E0, A)
lowS = mfilt(np.where(valid, S, np.inf), 6, np.fmin); lowS[~np.isfinite(lowS)] = np.nan
Sf = np.where(valid, S, fill(lowS))
G = mfilt(mfilt(Sf, 12, np.fmin), 12, np.fmax)          # opening ≈ 100 m: buildings gone, mountain kept
G = mfilt(G, 3, np.fmax); G = mfilt(G, 3, np.fmin)
for _ in range(3): G = (G + np.roll(G, 1, 0) + np.roll(G, -1, 0) + np.roll(G, 1, 1) + np.roll(G, -1, 1)) / 5
Hb = np.where(valid, S - G, 0)
water = (valid & (S <= WATER + 0.8)) | (~valid & (G <= WATER + 1.0))
inner = (GX > B[0] + 8) & (GX < B[1] - 8) & (GZ > B[2] + 8) & (GZ < B[3] - 8)
bld = (Hb > 3.5) & (CAN < 2.5) & ~water & ~inner
tree = (CAN > 3.0) & ~bld & ~water

# ---- building boxes: quantise heights to 2 m, greedy-merge equal cells into rectangles
q = np.where(bld, np.round(Hb / 2.0).astype(np.int32), 0)
base = G
used = np.zeros_like(bld)
boxes = []
for j in range(H):
    i = 0
    while i < W:
        if not bld[j, i] or used[j, i]: i += 1; continue
        v = q[j, i]; i1 = i
        while i1 + 1 < W and bld[j, i1 + 1] and not used[j, i1 + 1] and q[j, i1 + 1] == v and i1 - i < 30: i1 += 1
        j1 = j
        while j1 + 1 < H and j1 - j < 30 and all(bld[j1 + 1, k] and not used[j1 + 1, k] and q[j1 + 1, k] == v for k in range(i, i1 + 1)): j1 += 1
        used[j:j1 + 1, i:i1 + 1] = True
        b0 = float(np.min(base[j:j1 + 1, i:i1 + 1]))
        boxes.append((X0 + i * C, Z0 + j * C, (i1 - i + 1) * C, (j1 - j + 1) * C, b0 - E0 - 1.0, v * 2.0 + 1.0))
        i = i1 + 1
boxes = [b for b in boxes if b[2] * b[3] >= 48 or b[5] >= 12]
print('building boxes', len(boxes))

# ---- ground 8 m: heights + class (0 city, 1 trees/park, 2 water)
g8 = G[::2, ::2]; cls = np.zeros(g8.shape, np.uint8)
cls[tree[::2, ::2]] = 1; cls[water[::2, ::2]] = 2
hdm = np.round((g8 - E0) * 10).astype(np.int16)
# a few trees for the mountain's silhouette (one per 16 m cell with canopy)
tr_ = []
rng = np.random.default_rng(7)
for j in range(0, H, 2):
    for i in range(0, W, 2):
        if water[j, i] or inner[j, i] or bld[j, i]: continue
        blk = CAN[j:j + 2, i:i + 2]; hg = G[j, i] - E0
        # canopy trees, plus forest on Mount Royal's slopes (anywhere high and unbuilt)
        if blk.max() > 3 or (hg > 35 and rng.random() < 0.55):
            jx, jz = rng.uniform(-3, 3, 2)
            tr_.append((round(float(GX[j, i] + jx), 1), round(float(GZ[j, i] + jz), 1), round(float(hg), 1), round(float(max(blk.max(), rng.uniform(9, 17))), 1)))
print('trees', len(tr_))

bx = np.array(boxes, np.float32).ravel()
buf = hdm.tobytes() + cls.tobytes()
off_b = len(buf); buf += bx.tobytes()
json.dump({'x0': X0, 'z0': Z0, 'cell': C * 2, 'w': int(g8.shape[1]), 'h': int(g8.shape[0]), 'hOff': 0, 'cOff': hdm.nbytes, 'bOff': off_b, 'nBox': len(boxes), 'trees': tr_,
           'attribution': 'LiDAR 2015 © Ville de Montréal (CC BY 4.0)'}, open('city3d/farcity.json', 'w'))
open('city3d/farcity.bin', 'wb').write(buf)
print('written', round(len(buf) / 1e6, 1), 'MB')
