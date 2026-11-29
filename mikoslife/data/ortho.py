#!/usr/bin/env python3
"""Aerial photo ground textures for the game, from the Québec MRNF 2018 orthomosaic (20 cm RGB, CC BY 4.0).

Decodes only our map area from each JPEG 2000 sheet (opj_decompress, reduced resolution), then reprojects it pixel
by pixel from MTM-8 onto the game's grid (x east, z south, origin Place d'Armes) and writes:
  city3d/ortho_lo.jpg  — the whole map  (≈0.73 m / px)
  city3d/ortho_hi.jpg  — Old Montréal + the Old Port (≈0.32 m / px)
  city3d/ortho.json    — where each texture sits in game metres
Run with the data venv:  .venv/bin/python ortho.py
"""
import json, math, os, re, subprocess, sys
import numpy as np, cv2
from pyproj import Transformer

LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
OP = json.load(open('oldport.json')); X0, X1, Z0, Z1 = OP['bounds']
SHEETS = ['MOS_18_31H05_NE_20CM_F08', 'MOS_18_31H12_SE_20CM_F08']
RAW = 'raw/ortho/'; TMP = 'raw/ortho/tmp/'; os.makedirs(TMP, exist_ok=True)
g2mtm = Transformer.from_crs('EPSG:4326', 'EPSG:2950', always_xy=True)

def sheet_info(name):
    """sheet size + its exact MTM-8 envelope, from the GMLJP2 box embedded in the file"""
    dump = subprocess.run(['opj_dump', '-i', RAW + name + '.jp2'], capture_output=True, text=True).stdout
    W, H = map(int, re.search(r'x1=(\d+), y1=(\d+)', dump).groups())
    with open(RAW + name + '.jp2', 'rb') as f: head = f.read(400000).decode('latin1')
    lo = list(map(float, re.search(r'<gml:lowerCorner>([\d.]+) ([\d.]+)<', head).groups()))
    hi = list(map(float, re.search(r'<gml:upperCorner>([\d.]+) ([\d.]+)<', head).groups()))
    return {'W': W, 'H': H, 'E0': lo[0], 'N1': hi[1], 'px': (hi[0] - lo[0]) / W, 'py': (hi[1] - lo[1]) / H}

def decode(name, info, E0, E1, N0, N1, red):
    """decode the MTM-8 window [E0,E1]x[N0,N1] of a sheet at reduction 2^red → (image, its E0, N1, px)"""
    c0 = max(0, int((E0 - info['E0']) / info['px'])); c1 = min(info['W'], int(math.ceil((E1 - info['E0']) / info['px'])))
    r0 = max(0, int((info['N1'] - N1) / info['px'])); r1 = min(info['H'], int(math.ceil((info['N1'] - N0) / info['px'])))
    if c1 <= c0 or r1 <= r0: return None
    out = TMP + f'{name}_{red}_{c0}_{r0}.png'
    if not os.path.exists(out):
        print(f'  decoding {name} cols {c0}-{c1} rows {r0}-{r1} at 1/{2**red}…', flush=True)
        subprocess.run(['opj_decompress', '-i', RAW + name + '.jp2', '-o', out, '-d', f'{c0},{r0},{c1},{r1}', '-r', str(red), '-threads', 'ALL_CPUS'], check=True, capture_output=True)
    img = cv2.imread(out, cv2.IMREAD_COLOR)
    f = 2 ** red
    return img, info['E0'] + c0 * info['px'], info['N1'] - r0 * info['px'], info['px'] * f

def render(gx0, gx1, gz0, gz1, mpp, red, path):
    W = int(round((gx1 - gx0) / mpp)); H = int(round((gz1 - gz0) / mpp))
    xs = gx0 + (np.arange(W) + 0.5) * mpp; zs = gz0 + (np.arange(H) + 0.5) * mpp
    GX, GZ = np.meshgrid(xs, zs); lon = LON0 + GX / KX; lat = LAT0 - GZ / KZ
    E, N = g2mtm.transform(lon, lat); E = E.astype(np.float32); N = N.astype(np.float32)
    canvas = np.zeros((H, W, 3), np.uint8); have = np.zeros((H, W), bool)
    for name in SHEETS:
        if not os.path.exists(RAW + name + '.jp2'): print('  missing', name); continue
        info = sheet_info(name)
        d = decode(name, info, float(E.min()) - 5, float(E.max()) + 5, float(N.min()) - 5, float(N.max()) + 5, red)
        if not d: continue
        img, e0, n1, px = d
        mx = (E - e0) / px; my = (n1 - N) / px
        part = cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0))
        ok = (mx >= 0) & (my >= 0) & (mx < img.shape[1] - 1) & (my < img.shape[0] - 1) & (part.sum(2) > 0) & ~have
        canvas[ok] = part[ok]; have |= ok
    cv2.imwrite(path, canvas, [cv2.IMWRITE_JPEG_QUALITY, 86])
    print(f'  wrote {path} {W}x{H} ({have.mean() * 100:.0f}% covered)')
    return {'x0': gx0, 'x1': gx1, 'z0': gz0, 'z1': gz1, 'w': W, 'h': H}

if __name__ == '__main__':
    meta = {'attribution': 'Orthomosaïque 2018, Ministère des Ressources naturelles et des Forêts du Québec (CC BY 4.0)'}
    lo_mpp = max(X1 - X0, Z1 - Z0) / 4096
    meta['lo'] = render(X0, X1, Z0, Z1, lo_mpp, 1, 'city3d/ortho_lo.jpg'); meta['lo']['file'] = 'ortho_lo.jpg'
    hx0, hx1, hz0, hz1 = -200.0, 1000.0, -1000.0, 360.0          # Old Montréal + the Old Port
    meta['hi'] = render(hx0, hx1, hz0, hz1, max(hx1 - hx0, hz1 - hz0) / 4096, 0, 'city3d/ortho_hi.jpg'); meta['hi']['file'] = 'ortho_hi.jpg'
    json.dump(meta, open('city3d/ortho.json', 'w'))
    print('done')
