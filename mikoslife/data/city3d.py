#!/usr/bin/env python3
"""City of Montréal 3D buildings (LOD2, textured, 2020, CC BY 4.0) → game geometry.
Reads raw/city3d/VM??/VM??_2020.gml + *_Appearance/*.jpg, keeps buildings inside the playable area,
triangulates every roof/wall polygon with its aerial-photo texture coordinates, packs all textures into
4096² pages and writes ../data/city3d/{city.bin,city.json,page*.jpg}.
Walls of buildings that match an OpenStreetMap footprint are clipped above the ground floor (the game
builds its own detailed ground floors: storefronts, doors, stoops, signs).
"""
import json, math, pathlib, re, struct, sys
import numpy as np
from lxml import etree
import mapbox_earcut as earcut
from pyproj import CRS, Transformer
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'city3d'; OUT.mkdir(exist_ok=True)
D = json.load(open(HERE / 'oldport.json'))
E0 = D['elev']['E0']
LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
wkt = open(HERE / 'raw/MNS(terrain+batiment)_2015_1m_Ville-Marie.prj').read()
inv = Transformer.from_crs(CRS.from_wkt(wkt), CRS.from_epsg(4326), always_xy=True)
def to_game(E, N):
    lon, lat = inv.transform(E, N); return (lon - LON0) * KX, (LAT0 - lat) * KZ

PLAY = [[1360,1887],[1340,1853],[1270,1809],[1181,1778],[1072,1749],[886,1699],[791,1673],[605,1623],[535,1602],[405,1533],[322,1456],[257,1356],[216,1248],[202,1188],[186,1125],[176,1087],[163,1042],[158,1028],[139,990],[128,975],[111,958],[94,945],[70,930],[-18,883],[-52,864],[-119,829],[-166,803],[-240,755],[-283,725],[-321,698],[-364,671],[-398,652],[-431,631],[-462,608],[-516,557],[-530,544],[-505,509],[-490,482],[-449,412],[-427,376],[-393,319],[-360,263],[-317,191],[-294,155],[-233,52],[-159,-70],[-111,-155],[-52,-253],[-18,-319],[22,-398],[58,-468],[87,-522],[120,-586],[134,-622],[157,-685],[168,-711],[193,-771],[217,-833],[259,-816],[318,-787],[370,-765],[386,-758],[436,-741],[482,-727],[511,-717],[600,-790],[700,-870],[800,-915],[900,-980],[1800,-980],[1800,1960],[1400,1960]]
def pip(P, x, z):
    ins = False; j = len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: ins = not ins
        j = i
    return ins
MARGIN = 60  # also keep what you can see just across the boundary streets
def near_play(x, z):
    if pip(PLAY, x, z): return True
    for a in range(0, 360, 45):
        if pip(PLAY, x + MARGIN * math.cos(math.radians(a)), z + MARGIN * math.sin(math.radians(a))): return True
    return False

# OSM footprints for matching (so the game keeps its detailed ground floors)
import cv2
b0 = D['bounds']; X0, Z0 = math.floor(b0[0]), math.floor(b0[2]); GW, GH = int(b0[1] - X0) + 1, int(b0[3] - Z0) + 1
osm_lab = np.zeros((GH, GW), np.int32)
def game_builds(b):  # mirrors world.js buildBuilding skips: only these get a detailed ground floor in the game
    n = b.get('n') or ''
    sp = D.get('extra', {}).get('silo')
    if sp:
        cx = sum(q[0] for q in b['p']) / len(b['p']); cz = sum(q[1] for q in b['p']) / len(b['p'])
        if pip(sp, cx, cz): return False
    return not (b.get('wet') or b.get('mm') == 'tower' or 'Horloge' in n or 'Habitat' in n or n == 'Basilique Notre-Dame' or len(b['p']) < 3)
for k, b in enumerate(D['buildings']):
    if not game_builds(b): continue
    cv2.fillPoly(osm_lab, [np.round(np.asarray(b['p']) - [X0, Z0]).astype(np.int32)], k + 1)

NS = {'gml': 'http://www.opengis.net/gml', 'bldg': 'http://www.opengis.net/citygml/building/2.0', 'app': 'http://www.opengis.net/citygml/appearance/2.0'}
G = '{http://www.opengis.net/gml}'; BL = '{http://www.opengis.net/citygml/building/2.0}'; AP = '{http://www.opengis.net/citygml/appearance/2.0}'
GROUND_H = 4.4  # clip matched walls below this height above the building's ground

def newell(P):
    n = np.zeros(3)
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        n += [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]
    l = np.linalg.norm(n); return n / l if l > 1e-9 else n

def clip_poly(P, UV, y0):
    """keep the part of polygon (x,y,z game) above y0, interpolating uvs"""
    out, ou = [], []
    n = len(P)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; ua, ub = UV[i], UV[(i + 1) % n]
        ia, ib = a[1] >= y0, b[1] >= y0
        if ia: out.append(a); ou.append(ua)
        if ia != ib:
            t = (y0 - a[1]) / (b[1] - a[1]); out.append(a + (b - a) * t); ou.append(ua + (ub - ua) * t)
    return out, ou

buildings = []  # dicts: img path, tris (list of verts x,y,z,u,v), kind per tri
def process_tile(gml):
    tile_dir = gml.parent
    ctx = etree.iterparse(str(gml), events=('end',), tag=BL + 'Building', huge_tree=True)
    nb = 0
    for _, el in ctx:
        nb += 1
        bid = el.get(G + 'id')
        # textures: ring id → (image, coords)
        tex = {}
        img = None
        for pt in el.iter(AP + 'ParameterizedTexture'):
            uri = pt.findtext(AP + 'imageURI'); img = uri
            for tc in pt.iter(AP + 'textureCoordinates'):
                ring = tc.get('ring', '').lstrip('#')
                v = np.array(tc.text.split(), float).reshape(-1, 2); tex[ring] = v
        polys = []
        for kind, tag in ((0, 'RoofSurface'), (1, 'WallSurface')):
            for surf in el.iter(BL + tag):
                for poly in surf.iter(G + 'Polygon'):
                    rings = []
                    ext = poly.find(f'{G}exterior/{G}LinearRing')
                    if ext is None: continue
                    rings.append(ext)
                    rings += poly.findall(f'{G}interior/{G}LinearRing')
                    rr = []
                    for r in rings:
                        pl = r.find(G + 'posList')
                        if pl is None: continue
                        c = np.array(pl.text.split(), float).reshape(-1, 3)
                        uv = tex.get(r.get(G + 'id'))
                        if uv is None or len(uv) != len(c): uv = np.zeros((len(c), 2)) + 0.5
                        if len(c) > 3 and np.allclose(c[0], c[-1]): c = c[:-1]; uv = uv[:-1]
                        rr.append((c, uv))
                    if rr: polys.append((kind, rr))
        el.clear()
        while el.getprevious() is not None: del el.getparent()[0]
        if not polys: continue
        allp = np.vstack([r[0] for _, rr in polys for r in rr])
        cx, cz = to_game(allp[:, 0].mean(), allp[:, 1].mean())
        if not near_play(cx, cz): continue
        # convert all rings to game coords
        out = []
        for kind, rr in polys:
            conv = []
            for c, uv in rr:
                xs, zs = to_game(c[:, 0], c[:, 1])
                conv.append((np.stack([xs, c[:, 2] - E0, zs], 1), uv))
            out.append((kind, conv))
        zmin = min(r[0][:, 1].min() for _, rr in out for r in rr)
        # match to an OSM footprint (majority of the model's roof area over one OSM building)
        ids = []
        for kind, rr in out:
            if kind != 0: continue
            for p, _ in rr:
                for q in p[::2]:
                    i, j = int(q[0] - X0), int(q[2] - Z0)
                    if 0 <= i < GW and 0 <= j < GH and osm_lab[j, i]: ids.append(osm_lab[j, i] - 1)
        match = max(set(ids), key=ids.count) if ids else -1
        buildings.append({'id': bid, 'tile': tile_dir.name, 'img': str(tile_dir / img) if img else None, 'polys': out, 'zmin': float(zmin),
                          'c': [float(cx), float(cz)], 'osm': int(match), 'match': len(ids) >= 3})
    print(gml.name, 'buildings read', nb, 'kept so far', len(buildings), flush=True)

for g in sorted((HERE / 'raw/city3d').glob('VM??/VM??_2020.gml')): process_tile(g)

# ---- which OSM buildings are covered by the city model (roof area)
roofm = np.zeros((GH, GW), np.int32)
for bi, b in enumerate(buildings):
    for kind, rr in b['polys']:
        if kind == 0:
            p = rr[0][0]; cv2.fillPoly(roofm, [np.round(p[:, [0, 2]] - [X0, Z0]).astype(np.int32)], bi + 1)
covered = np.zeros(len(D['buildings']), bool); cov_z = {}
ys, xs = np.nonzero(osm_lab)
from collections import defaultdict
acc = defaultdict(list)
for y, x in zip(ys[::1], xs[::1]): acc[osm_lab[y, x] - 1].append(roofm[y, x])
for k, v in acc.items():
    v = np.array(v); hit = v[v > 0]
    if len(hit) > 0.55 * len(v):
        covered[k] = True; bi = np.bincount(hit).argmax() - 1; cov_z[k] = buildings[bi]['zmin']
print('OSM buildings covered by the city model:', int(covered.sum()), '/', len(D['buildings']))
def wall_on_osm(P, n):
    mx, mz = P[:, 0].mean() - n[0] * 1.2, P[:, 2].mean() - n[2] * 1.2
    i, j = int(mx - X0), int(mz - Z0)
    if 0 <= i < GW and 0 <= j < GH and osm_lab[j, i]: return covered[osm_lab[j, i] - 1]
    return False

# ---- texture packing (shelf packer, 4096² pages, ~12 cm/px cap, 2 px bleed)
PAGE = 4096
pages = [Image.new('RGB', (PAGE, PAGE), (90, 88, 84))]; px = py = rowh = 0
def place(w, h):
    global px, py, rowh
    if px + w > PAGE: px = 0; py += rowh; rowh = 0
    if py + h > PAGE: pages.append(Image.new('RGB', (PAGE, PAGE), (90, 88, 84))); px = py = rowh = 0
    x, y = px, py; px += w; rowh = max(rowh, h); return len(pages) - 1, x, y
buildings.sort(key=lambda b: -(Image.open(b['img']).size[1] if b['img'] and pathlib.Path(b['img']).exists() else 0))
for b in buildings:
    b['page'] = -1
    if not b['img'] or not pathlib.Path(b['img']).exists(): continue
    im = Image.open(b['img']).convert('RGB'); w, h = im.size
    s = min(1.0, 512 / max(w, h)); w2, h2 = max(4, int(w * s)), max(4, int(h * s))
    im = im.resize((w2, h2), Image.LANCZOS)
    pg, x, y = place(w2 + 4, h2 + 4)
    big = Image.new('RGB', (w2 + 4, h2 + 4)); big.paste(im.resize((w2 + 4, h2 + 4)), (0, 0)); big.paste(im, (2, 2))
    pages[pg].paste(big, (x, y))
    b['page'] = pg; b['rect'] = (x + 2, y + 2, w2, h2)
for i, p in enumerate(pages): p.save(OUT / f'page{i}.jpg', quality=86)

# ---- triangulate, clip matched walls, group per page, write binary
groups = {}
meta = []
for b in buildings:
    pg = b['page']
    rx, ry_, rw, rh = b.get('rect', (0, 0, 1, 1))
    clip = True; y0 = b['zmin'] + GROUND_H
    tri_count = 0
    for kind, rings in b['polys']:
        P, UV = rings[0]
        holes = rings[1:]
        if kind == 1 and clip and wall_on_osm(P, newell(P)):
            if P[:, 1].max() <= y0 + 0.05: continue
            if P[:, 1].min() < y0:
                pp, uu = clip_poly(list(P), list(UV), y0)
                if len(pp) < 3: continue
                P, UV = np.array(pp), np.array(uu); holes = []
        n = newell(P)
        ax = int(np.argmax(np.abs(n)))
        dims = [d for d in range(3) if d != ax]
        verts2 = [P[:, dims]]; uvs = [UV]; pos3 = [P]; ring_ends = [len(P)]
        for hp, huv in holes:
            verts2.append(hp[:, dims]); uvs.append(huv); pos3.append(hp); ring_ends.append(ring_ends[-1] + len(hp))
        V2 = np.vstack(verts2).astype(np.float64)
        try: idx = earcut.triangulate_float64(V2, np.array(ring_ends, np.uint32))
        except Exception: continue
        if len(idx) == 0: continue
        P3 = np.vstack(pos3); U = np.vstack(uvs)
        g = groups.setdefault(pg, {'pos': [], 'uv': [], 'k': []})
        for t in range(0, len(idx), 3):
            tri = idx[t:t + 3]
            a, bb, c = P3[tri[0]], P3[tri[1]], P3[tri[2]]
            nn = np.cross(bb - a, c - a)
            if np.linalg.norm(nn) < 1e-6: continue
            # keep the outward winding (same as the polygon's Newell normal)
            if np.dot(nn, n) < 0: tri = tri[::-1]
            for vi in tri:
                p = P3[vi]; u, v = U[vi]
                g['pos'] += [p[0], p[1], p[2]]
                if pg >= 0: g['uv'] += [(rx + u * rw) / PAGE, 1 - (ry_ + (1 - v) * rh) / PAGE]
                else: g['uv'] += [0, 0]
            g['k'].append(kind); tri_count += 1
    meta.append({'id': b['id'], 'osm': D['buildings'][b['osm']].get('id') if b['match'] else None, 'clip': bool(clip), 'zmin': round(b['zmin'], 2), 'c': [round(v, 1) for v in b['c']], 'tris': tri_count})

buf = bytearray(); index = []
for pg, g in sorted(groups.items()):
    pos = np.array(g['pos'], np.float32); uv = np.array(g['uv'], np.float32); k = np.repeat(np.array(g['k'], np.uint8), 3)
    index.append({'page': pg, 'n': len(pos) // 3, 'pos': len(buf)}); buf += pos.tobytes()
    index[-1]['uv'] = len(buf); buf += uv.tobytes()
    index[-1]['kind'] = len(buf); buf += k.tobytes()
    while len(buf) % 4: buf += b'\0'
(OUT / 'city.bin').write_bytes(bytes(buf))
json.dump({'attribution': 'Bâtiments 3D 2020 © Ville de Montréal (CC BY 4.0)', 'pages': len(pages), 'groundH': GROUND_H, 'groups': index, 'buildings': meta, 'covered': {str(D['buildings'][k].get('id') or ('k%d' % k)): round(cov_z[k], 2) for k in range(len(D['buildings'])) if covered[k]}}, open(OUT / 'city.json', 'w'))
print('buildings', len(buildings), 'matched', sum(1 for m in meta if m['clip']), 'pages', len(pages), 'tris', sum(g['n'] for g in index) // 3, 'bin MB', round(len(buf) / 1e6, 1))
