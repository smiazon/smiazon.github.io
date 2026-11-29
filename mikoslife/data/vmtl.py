#!/usr/bin/env python3
"""City of Montréal open data → game layers (Ville de Montréal, CC BY 4.0).

Reads the raw downloads in raw/ and raw/vmtl/ and writes, in game metres (origin Place d'Armes, x east, z south):
  vmtl.json      — water outlines, quays, quay/retaining walls, locks, landings (Hydrographie 2020),
                   sidewalks, traffic islands, roadway surfaces (Base de données des actifs de voirie),
                   street centrelines (Géobase), rail tracks + rail bridges (Voies ferrées 2020)
  vmtl_dem.bin   — bare-earth terrain (MNT 2015 TIN, Ville-Marie), resampled to a 1 m grid, int16 decimetres
                   relative to the game's E0; -32768 where the survey has no ground (water, other boroughs)
Run with the data venv:  .venv/bin/python vmtl.py
"""
import json, math, re, struct, sqlite3, sys, time
import numpy as np
from pyproj import Transformer

LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
OP = json.load(open('oldport.json'))
X0, X1, Z0, Z1 = OP['bounds']; E0 = OP['elev']['E0']
M = 70  # margin around the map
BX0, BX1, BZ0, BZ1 = X0 - M, X1 + M, Z0 - M, Z1 + M
LON_A, LON_B = LON0 + BX0 / KX, LON0 + BX1 / KX
LAT_A, LAT_B = LAT0 - BZ1 / KZ, LAT0 - BZ0 / KZ
mtm = Transformer.from_crs('EPSG:2950', 'EPSG:4326', always_xy=True)
def ll2g(lon, lat): return [round((lon - LON0) * KX, 2), round((LAT0 - lat) * KZ, 2)]
def mtm2g(E, N):
    lon, lat = mtm.transform(E, N); return ll2g(lon, lat)
def inb(p): return BX0 <= p[0] <= BX1 and BZ0 <= p[1] <= BZ1

# ---------------------------------------------------------------- GeoPackage geometry (GP header + WKB, with optional Z/M)
def wkb(buf, o=0):
    bo = '<' if buf[o] == 1 else '>'; t = struct.unpack_from(bo + 'I', buf, o + 1)[0]; o += 5
    hasz = bool(t & 0x80000000) or (1000 <= (t & 0xFFFF) % 4000 < 2000) or ((t & 0xFFFF) >= 3000)
    hasm = bool(t & 0x40000000) or (2000 <= (t & 0xFFFF) % 4000 < 3000) or ((t & 0xFFFF) >= 3000)
    base = (t & 0xFFFF) % 1000; dim = 2 + hasz + hasm
    def pts(o):
        n = struct.unpack_from(bo + 'I', buf, o)[0]; o += 4
        a = struct.unpack_from(bo + 'd' * (n * dim), buf, o); o += 8 * n * dim
        return [a[i * dim:(i * dim) + (3 if hasz else 2)] for i in range(n)], o
    if base == 1: a = struct.unpack_from(bo + 'd' * dim, buf, o); return ('Point', a[:3 if hasz else 2]), o + 8 * dim
    if base == 2: p, o = pts(o); return ('LineString', p), o
    if base == 3:
        n = struct.unpack_from(bo + 'I', buf, o)[0]; o += 4; rings = []
        for _ in range(n): r, o = pts(o); rings.append(r)
        return ('Polygon', rings), o
    if base in (4, 5, 6, 7):
        n = struct.unpack_from(bo + 'I', buf, o)[0]; o += 4; parts = []
        for _ in range(n): g, o = wkb(buf, o); parts.append(g)
        return ('Multi', parts), o
    raise ValueError('wkb type %d' % t)
def gpkg_geom(b):
    if b is None: return None
    flags = b[3]; env = (flags >> 1) & 7; o = 8 + [0, 32, 48, 48, 64][env]
    return wkb(b, o)[0]
def flat(g):
    """→ list of ('line'|'poly', [[x,z],...] or rings) in game coords"""
    k, v = g
    if k == 'Multi': return [q for part in v for q in flat(part)]
    if k == 'LineString': return [('line', [mtm2g(p[0], p[1]) for p in v], [p[2] for p in v] if len(v[0]) > 2 else None)]
    if k == 'Polygon': return [('poly', [[mtm2g(p[0], p[1]) for p in r] for r in v], None)]
    return []
def read_layer(path, table, keep=lambda row: True, attrs=()):
    c = sqlite3.connect(path).cursor(); cols = [r[1] for r in c.execute(f'pragma table_info("{table}")')]
    gcol = 'geom' if 'geom' in cols else 'geometry'
    out = []
    for row in c.execute(f'select * from "{table}"'):
        rec = dict(zip(cols, row));
        if not keep(rec): continue
        g = gpkg_geom(rec[gcol])
        if not g: continue
        for kind, coords, zs in flat(g):
            ring0 = coords[0] if kind == 'poly' else coords
            if not any(inb(p) for p in ring0): continue
            item = {'k': kind, 'p': coords}
            if zs: item['zs'] = [round(z - E0, 2) for z in zs]
            for a in attrs:
                if rec.get(a) not in (None, ''): item[a.lower()] = rec[a]
            out.append(item)
    return out

# ---------------------------------------------------------------- big GeoJSON files (WGS84): stream, keep features inside the map
def geojson_in_bbox(path, props=()):
    t0 = time.time(); text = open(path, encoding='utf-8').read(); dec = json.JSONDecoder(); out = []
    chunks = re.split(r'\n\t\t\{\s*\n', text)
    num = re.compile(r'\[\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)')
    for ch in chunks[1:]:
        m = num.search(ch)
        if not m: continue
        lon, lat = float(m.group(1)), float(m.group(2))
        if not (LON_A - 0.003 < lon < LON_B + 0.003 and LAT_A - 0.003 < lat < LAT_B + 0.003): continue
        f, _ = dec.raw_decode('{' + ch)
        g = f['geometry']
        if not g: continue
        polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else None
        lines = [g['coordinates']] if g['type'] == 'LineString' else g['coordinates'] if g['type'] == 'MultiLineString' else None
        pr = f.get('properties') or {}; extra = {p.lower(): pr[p] for p in props if pr.get(p) not in (None, '')}
        for poly in polys or []:
            rings = [[ll2g(x, y) for x, y, *_ in r] for r in poly]
            if any(inb(p) for p in rings[0]): out.append({'k': 'poly', 'p': rings, **extra})
        for ln in lines or []:
            pts = [ll2g(x, y) for x, y, *_ in ln]
            if any(inb(p) for p in pts): out.append({'k': 'line', 'p': pts, **extra})
    print(f'  {path}: {len(out)} features in the map ({time.time() - t0:.0f}s)')
    return out

def main():
    R = 'raw/vmtl/'; out = {'attribution': 'Ville de Montréal — Hydrographie 2020, Voies ferrées 2020, Actifs de voirie, Géobase, MNT 2015 (CC BY 4.0)', 'E0': E0}
    print('hydrography…')
    H = R + 'hydrographie-2020.gpkg'; pre = 'CARTO_HYDROGRAPHIE_2020 — '
    out['water'] = read_layer(H, pre + 'carto_dra_eau_jour', attrs=('TOPONYME',))
    out['basin'] = read_layer(H, pre + 'carto_dra_bassin', attrs=('TOPONYME',))
    out['quai'] = read_layer(H, pre + 'carto_str_quai')
    out['mur'] = read_layer(H, pre + 'carto_str_mur_soutenement')
    out['ecluse'] = read_layer(H, pre + 'carto_str_ecluse')
    out['debarc'] = read_layer(H, pre + 'carto_str_debarcadere')
    out['barrage'] = read_layer(H, pre + 'carto_str_barrage')
    for k in ('water', 'basin', 'quai', 'mur', 'ecluse', 'debarc', 'barrage'): print(' ', k, len(out[k]))
    print('rail…')
    F = R + 'voies-ferrees-2020.gpkg'
    out['rail'] = read_layer(F, 'carto_fer_voie', attrs=('TYPE', 'ETAT'))
    out['railpont'] = read_layer(F, 'carto_fer_pont', attrs=('ETAT',))
    print('  rail', len(out['rail']), 'bridges', len(out['railpont']))
    # rail heights from the LiDAR surface model (MNS): on bridges this is the deck itself, so tracks climb onto them smoothly
    import tifffile
    wkt = open('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.prj').read(); fw = Transformer.from_crs('EPSG:4326', wkt, always_xy=True)
    mns = tifffile.imread('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.tif').astype(np.float32); mns[mns <= -32000] = np.nan
    x0m, y0m = 296449.683, 5044444.35997
    def mns_at(gx, gz):
        lon = LON0 + gx / KX; lat = LAT0 - gz / KZ; E, N = fw.transform(lon, lat); c = int((E - x0m)); r = int((y0m - N))
        if r < 1 or c < 1 or r >= mns.shape[0] - 1 or c >= mns.shape[1] - 1: return None
        w = mns[r - 1:r + 2, c - 1:c + 2]; v = np.nanmin(w) if np.isfinite(w).any() else np.nan
        return None if not np.isfinite(v) else round(float(v) - E0, 2)
    for it in out['rail']:
        P = it['p']; dense = [P[0]]
        for a, b in zip(P, P[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L // 2))
            for k in range(1, n + 1): dense.append([round(a[0] + (b[0] - a[0]) * k / n, 2), round(a[1] + (b[1] - a[1]) * k / n, 2)])
        it['p'] = dense; it['ys'] = [mns_at(x, z) for x, z in dense]
    print('streets…')
    out['trottoir'] = geojson_in_bbox(R + 'VOI_TROTTOIR_S_T12_GeoJSON.json')
    out['ilot'] = geojson_in_bbox(R + 'VOI_ILOT_S_M12_GeoJSON.json')
    out['chaussee'] = geojson_in_bbox(R + 'VOI_CHAUSSEE_S_C22_GeoJSON.json')
    out['geobase'] = geojson_in_bbox(R + 'geobase.json', props=('NOM_VOIE', 'TYP_VOIE', 'CLASSE', 'SENS_CIR'))
    # ---------------------------------------------------------------- terrain: MNT TIN → 1 m grid
    print('terrain (MNT TIN)…'); t0 = time.time()
    from scipy.spatial import Delaunay
    wkt = open('raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.prj').read()
    tr = Transformer.from_crs(wkt, 'EPSG:4326', always_xy=True)
    pts = []
    rx = re.compile(r'<P id="\d+">([\d.\-]+) ([\d.\-]+) ([\d.\-]+)</P>')
    with open('raw/MNT2015_arrondissement_Ville-Marie.xml', encoding='utf-8') as f:
        for line in f:
            m = rx.search(line)
            if m: pts.append((float(m.group(2)), float(m.group(1)), float(m.group(3))))
            elif '<Faces>' in line: break
    P = np.array(pts); lon, lat = tr.transform(P[:, 0], P[:, 1]); gx = (lon - LON0) * KX; gz = (LAT0 - lat) * KZ
    keep = (gx > BX0 - 30) & (gx < BX1 + 30) & (gz > BZ0 - 30) & (gz < BZ1 + 30)
    gx, gz, gy = gx[keep], gz[keep], P[keep, 2] - E0
    print(f'  {len(P)} survey points, {keep.sum()} in the map ({time.time() - t0:.0f}s)')
    tri = Delaunay(np.c_[gx, gz]); S = tri.simplices
    # drop long-edged triangles (water, gaps, other boroughs): the TIN never spans more than ~25 m of real ground
    a, b, c = np.c_[gx, gz][S[:, 0]], np.c_[gx, gz][S[:, 1]], np.c_[gx, gz][S[:, 2]]
    emax = np.maximum(np.maximum(np.hypot(*(a - b).T), np.hypot(*(b - c).T)), np.hypot(*(c - a).T))
    W, Hh = int(math.ceil(X1 - X0)) + 1, int(math.ceil(Z1 - Z0)) + 1
    xs = X0 + np.arange(W); zs = Z0 + np.arange(Hh); dem = np.full((Hh, W), -32768, np.int16)
    for j0 in range(0, Hh, 400):
        GX, GZ = np.meshgrid(xs, zs[j0:j0 + 400]); q = np.c_[GX.ravel(), GZ.ravel()]
        s = tri.find_simplex(q); ok = s >= 0; ok[ok] = emax[s[ok]] < 28
        T = tri.transform[s[ok]]; bc = np.einsum('ijk,ik->ij', T[:, :2], q[ok] - T[:, 2]); w = np.c_[bc, 1 - bc.sum(1)]
        y = (w * gy[S[s[ok]]]).sum(1); row = np.full(len(q), -32768, np.int32); row[ok] = np.round(y * 10)
        dem[j0:j0 + 400] = row.reshape(GX.shape)
    open('vmtl_dem.bin', 'wb').write(dem.tobytes())
    out['dem'] = {'x0': X0, 'z0': Z0, 'w': W, 'h': Hh, 'step': 1.0, 'file': 'vmtl_dem.bin', 'valid': round(float((dem > -32768).mean()), 3)}
    print(f'  dem {W}x{Hh}, {out["dem"]["valid"] * 100:.0f}% surveyed ({time.time() - t0:.0f}s)')
    json.dump(out, open('vmtl.json', 'w'), separators=(',', ':'))
    print('written vmtl.json', round(len(json.dumps(out, separators=(",", ":"))) / 1e6, 1), 'MB')

if __name__ == '__main__': main()
