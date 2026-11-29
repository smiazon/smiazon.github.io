#!/usr/bin/env python3
"""Convert raw OpenStreetMap (Overpass JSON) of Old Montréal / Old Port into compact game data.
1 game unit = 1 metre. Origin = Place d'Armes. x = east, z = south (true north up on the map).
Data © OpenStreetMap contributors (ODbL)."""
import json, math

LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0
KZ = 111132.0
BBOX = (45.4880, -73.5640, 45.5150, -73.5340)  # s, w, n, e (extended south: Peel basin, Pointe-du-Moulin, Cité du Havre)

def P(lat, lon):
    return [round((lon - LON0) * KX, 1), round(-(lat - LAT0) * KZ, 1)]

X0, Z1 = P(BBOX[0], BBOX[1]); X1, Z0 = P(BBOX[2], BBOX[3])

raw = json.load(open('oldport_osm.json'))['elements']
nodes = {}
for e in raw:
    if e['type'] == 'node' and (e['id'] not in nodes or e.get('tags')):
        nodes[e['id']] = e  # keep the tagged copy (recursion returns tagless duplicates)
ways = {}
for e in raw:
    if e['type'] == 'way' and (e['id'] not in ways or e.get('tags')): ways[e['id']] = e  # keep the tagged copy (recursion repeats ways without tags)
rels = [e for e in raw if e['type'] == 'relation']

def way_pts(w):
    out = []
    for nid in w.get('nodes', []):
        n = nodes.get(nid)
        if n and 'lat' in n: out.append(P(n['lat'], n['lon']))
    return out

def clip_rect(poly, x0, z0, x1, z1):
    """Sutherland–Hodgman clip of a closed polygon to a rectangle."""
    def clip(pts, inside, inter):
        out = []
        for i in range(len(pts)):
            a, b = pts[i - 1], pts[i]
            ia, ib = inside(a), inside(b)
            if ib:
                if not ia: out.append(inter(a, b))
                out.append(b)
            elif ia: out.append(inter(a, b))
        return out
    def ix(x):
        return lambda a, b: [x, a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) or 1e-9)]
    def iz(z):
        return lambda a, b: [a[0] + (b[0] - a[0]) * (z - a[1]) / ((b[1] - a[1]) or 1e-9), z]
    pts = poly
    for inside, inter in [(lambda p: p[0] >= x0, ix(x0)), (lambda p: p[0] <= x1, ix(x1)), (lambda p: p[1] >= z0, iz(z0)), (lambda p: p[1] <= z1, iz(z1))]:
        if not pts: break
        pts = clip(pts, inside, inter)
    return [[round(p[0], 1), round(p[1], 1)] for p in pts]

def assemble(member_ways):
    """Join way segments into closed rings."""
    segs = [way_pts(w) for w in member_ways if w]
    segs = [s for s in segs if len(s) >= 2]
    rings = []
    while segs:
        ring = segs.pop(0)
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == ring[-1]: ring += s[1:]
                elif s[-1] == ring[-1]: ring += s[::-1][1:]
                elif s[-1] == ring[0]: ring = s[:-1] + ring
                elif s[0] == ring[0]: ring = s[::-1][:-1] + ring
                else: continue
                segs.pop(i); changed = True; break
        if len(ring) >= 4: rings.append(ring)
    return rings

def centroid(pts):
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))

def inb(pt, m=0):
    return X0 - m <= pt[0] <= X1 + m and Z0 - m <= pt[1] <= Z1 + m

def num(v):
    try: return float(str(v).replace('m', '').replace(',', '.').split(';')[0].strip())
    except Exception: return None

# ---------------------------------------------------------------- roads
WIDTH = {'motorway': 18, 'trunk': 15, 'trunk_link': 7, 'primary': 13, 'secondary': 10.5, 'secondary_link': 6.5, 'tertiary': 8.5, 'tertiary_link': 6,
         'residential': 6.5, 'unclassified': 6, 'living_street': 5.5, 'service': 3.5, 'pedestrian': 7, 'footway': 2.6, 'cycleway': 2.6,
         'path': 2.2, 'steps': 2.4, 'track': 3}
COBBLE = {'sett', 'cobblestone', 'unhewn_cobblestone', 'paving_stones', 'bricks'}
roads = []
for w in ways.values():
    t = w.get('tags', {})
    hw = t.get('highway')
    if not hw or hw in ('corridor', 'construction', 'proposed', 'elevator', 'platform', 'bus_stop'): continue
    if t.get('tunnel') in ('yes', 'building_passage', 'culvert') or t.get('indoor') == 'yes' or t.get('covered') == 'yes': continue
    if hw == 'service' and t.get('service') in ('parking_aisle', 'driveway', 'drive-through', 'emergency_access'): continue
    if t.get('access') in ('private', 'no') and hw == 'service': continue
    if num(t.get('layer')) is not None and num(t.get('layer')) < 0: continue
    if t.get('area') == 'yes': continue
    pts = way_pts(w)
    if len(pts) < 2 or not any(inb(p) for p in pts): continue
    wdt = num(t.get('width')) or ((num(t.get('lanes')) or 0) * 3.3) or WIDTH.get(hw, 5)
    if hw in ('footway', 'path') and t.get('footway') == 'sidewalk': hw = 'sidewalk'; wdt = num(t.get('width')) or 2.2
    if hw == 'footway' and t.get('footway') == 'crossing': hw = 'crossing'
    if t.get('highway') == 'service' and t.get('service') == 'alley': wdt = min(wdt, 3.2)
    surf = t.get('surface', '')
    s = 1 if surf in COBBLE else 3 if surf == 'wood' else 2 if surf in ('concrete', 'paved', 'compacted', 'gravel', 'fine_gravel') and hw in ('footway', 'path', 'pedestrian', 'cycleway') else 0
    roads.append({'n': t.get('name', ''), 'k': hw, 'w': round(wdt, 1), 's': s, 'b': 1 if t.get('bridge') else 0, 'o': 1 if t.get('oneway') == 'yes' else 0, 'sf': surf, 'p': pts})

# ---------------------------------------------------------------- areas (water, piers, parks, plazas)
areas = []
def add_area(kind, ring, name='', sf=''):
    if len(ring) < 4: return
    c = clip_rect(ring[:-1] if ring[0] == ring[-1] else ring, X0 - 60, Z0 - 60, X1 + 60, Z1 + 60)
    if len(c) >= 3: areas.append({'k': kind, 'n': name, 'sf': sf, 'p': c})

def area_kind(t):
    if t.get('natural') == 'water' or t.get('waterway') in ('riverbank', 'dock', 'canal') and t.get('area') != 'no' and t.get('natural'): return 'water'
    if t.get('man_made') in ('pier', 'quay', 'breakwater'): return 'pier'
    if t.get('leisure') == 'playground': return 'playground'
    if t.get('leisure') in ('park', 'garden', 'dog_park'): return 'park'
    if t.get('landuse') in ('grass', 'recreation_ground', 'village_green', 'meadow'): return 'grass'
    if t.get('landuse') == 'flowerbed': return 'flower'
    if t.get('highway') == 'pedestrian' or t.get('place') == 'square' or 'area:highway' in t: return 'plaza'
    if t.get('amenity') == 'parking' and 'building' not in t: return 'parking'
    if t.get('landuse') in ('railway',): return 'rail'
    return None

PARTS = []
for w in ways.values():
    t = w.get('tags', {})
    if 'building' in t: continue
    k = area_kind(t)
    if not k: continue
    pts = way_pts(w)
    closed = len(pts) >= 4 and pts[0] == pts[-1]
    if k == 'pier' and not closed:
        roads.append({'n': t.get('name', ''), 'k': 'pier', 'w': num(t.get('width')) or 6, 's': 3, 'b': 0, 'o': 0, 'p': pts})
        continue
    if k == 'plaza' and not closed: continue
    if closed: add_area(k, pts, t.get('name', ''), t.get('surface', ''))

for r in rels:
    t = r.get('tags', {})
    if 'building' in t: continue
    k = area_kind(t)
    if not k: continue
    outers = [ways.get(m['ref']) for m in r.get('members', []) if m['type'] == 'way' and m.get('role') in ('outer', '')]
    for ring in assemble(outers):
        add_area(k, ring, t.get('name', ''), t.get('surface', ''))
    inners = [ways.get(m['ref']) for m in r.get('members', []) if m['type'] == 'way' and m.get('role') == 'inner']
    for ring in assemble(inners):
        add_area('island' if k == 'water' else 'hole', ring, t.get('name', ''))
# building parts that have no outline of their own (some buildings are mapped only as parts)
def _pip(P, x, z):
    ins = False; k = len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[k]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: ins = not ins
        k = i
    return ins
_added = 0
for ring, t, oid in PARTS:
    if len(ring) < 4: continue
    c = centroid(ring[:-1] if ring[0] == ring[-1] else ring)
    if any(_pip(b['p'], c[0], c[1]) for b in blds if abs(b['p'][0][0] - c[0]) < 400 and abs(b['p'][0][1] - c[1]) < 400): continue
    t2 = dict(t); t2['building'] = t.get('building:part', 'yes'); add_bld(ring, t2, oid); _added += 1
print('building parts added (no outline):', _added)

# ---------------------------------------------------------------- buildings
NAMED_H = {'Basilique Notre-Dame': 69, 'Tour Banque Nationale': 128, 'Place Victoria': 190, 'Édifice Aldred': 96, 'Banque Royale du Canada': 121,
           'Hôtel de Ville de Montréal': 32, 'Palais de Justice': 72, 'Marché Bonsecours': 18, 'Chapelle Notre-Dame-de-Bon-Secours': 20,
           'Palais des congrès de Montréal': 30, 'Place Bonaventure': 28, 'Complexe Desjardins': 152, 'Édifice Jacques-Parizeau (Caisse de Dépot et Placement)': 62,
           "500 Place d'Armes": 118, 'Quebecor': 60, 'Hydro-Québec': 105, 'CHUM - Pavillon S': 70, "La Maison de l'OACI": 70, 'Tour de l\'Horloge': 45,
           'Vieux palais de justice de Montréal': 20, 'Château Ramezay': 12, 'Édifice Greenshields': 30, 'Centre des sciences de Montréal': 14, 'Hangar 16': 10}
blds = []
def add_bld(ring, t, oid=0):
    if len(ring) < 4: return
    ring = ring[:-1] if ring[0] == ring[-1] else ring
    c = centroid(ring)
    if not inb(c, 40): return
    name = t.get('name', '')
    h = num(t.get('height'))
    lv = num(t.get('building:levels'))
    typ = t.get('building', 'yes')
    if name in NAMED_H: h = NAMED_H[name]
    if h is None and lv: h = lv * 3.5 + 1.5
    blds.append({'p': ring, 'h': round(h, 1) if h else 0, 'lv': lv or 0, 't': typ, 'n': name,
                 'mh': num(t.get('min_height')) or 0, 'roof': t.get('roof:shape', ''), 'hist': 1 if t.get('historic') or t.get('heritage') else 0,
                 'tour': t.get('tourism', ''), 'mm': t.get('man_made', ''), 'id': oid,
                 'mat': t.get('building:material', ''), 'col': t.get('building:colour', ''), 'rc': t.get('roof:colour', ''),
                 'addr': (t.get('addr:housenumber', '') + ' ' + t.get('addr:street', '')).strip(), 'yr': t.get('start_date', '')})
for w in ways.values():
    t = w.get('tags', {})
    if 'building' in t and t.get('building') != 'roof' and not t.get('layer', '0').startswith('-'):
        add_bld(way_pts(w), t, w['id'])
    elif 'building:part' in t and t.get('building:part') not in ('roof', 'no'):
        PARTS.append((way_pts(w), t, w['id']))
for r in rels:
    t = r.get('tags', {})
    if 'building' in t:
        outers = [ways.get(m['ref']) for m in r.get('members', []) if m['type'] == 'way' and m.get('role') in ('outer', '')]
        for ring in assemble(outers): add_bld(ring, t, -r["id"])

# ---------------------------------------------------------------- rails
rails = []
for w in ways.values():
    t = w.get('tags', {})
    if t.get('railway') in ('rail', 'light_rail', 'disused') and t.get('tunnel') != 'yes':
        pts = way_pts(w)
        if len(pts) >= 2 and any(inb(p) for p in pts): rails.append(pts)

# ---------------------------------------------------------------- point features
pts = {k: [] for k in ['biz','tree', 'lamp', 'bench', 'bixi', 'bikepark', 'waste', 'post', 'art', 'info', 'food', 'hotel', 'fountain', 'clock', 'signal', 'crossing', 'vending', 'recycling', 'taxi', 'phone', 'ent']}
for n in nodes.values():
    t = n.get('tags')
    if not t or 'lat' not in n: continue
    p = P(n['lat'], n['lon'])
    if not inb(p): continue
    a, tr, hw = t.get('amenity'), t.get('tourism'), t.get('highway')
    if t.get('natural') == 'tree': pts['tree'].append(p)
    elif hw == 'street_lamp': pts['lamp'].append(p)
    elif hw == 'traffic_signals': pts['signal'].append(p)
    elif hw == 'crossing': pts['crossing'].append(p)
    elif a == 'bench': pts['bench'].append(p)
    elif a == 'bicycle_rental': pts['bixi'].append(p)
    elif a == 'bicycle_parking': pts['bikepark'].append(p)
    elif a == 'waste_basket': pts['waste'].append(p)
    elif a == 'recycling': pts['recycling'].append(p)
    elif a == 'post_box': pts['post'].append(p)
    elif a in ('fountain', 'drinking_water'): pts['fountain'].append(p)
    elif a == 'clock': pts['clock'].append(p)
    elif a == 'vending_machine': pts['vending'].append(p)
    elif a == 'taxi': pts['taxi'].append(p)
    elif a == 'telephone': pts['phone'].append(p)
    elif a in ('restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'ice_cream', 'nightclub') and t.get('name'): pts['food'].append(p + [t['name'][:28], a])
    elif tr == 'hotel' and t.get('name'): pts['hotel'].append(p + [t['name'][:28]])
    elif tr == 'artwork': pts['art'].append(p + [t.get('name', '')[:40]])
    elif tr in ('information',) and t.get('name'): pts['info'].append(p + [t['name'][:40]])

# businesses (shops, restaurants, cafés, galleries, hotels, offices…) from OSM
def biz_cat(t):
    a, sh, tr = t.get('amenity'), t.get('shop'), t.get('tourism')
    if a in ('restaurant', 'fast_food', 'biergarten'): return 'resto'
    if a in ('cafe', 'ice_cream') or sh in ('bakery', 'pastry', 'tea', 'coffee', 'chocolate', 'confectionery'): return 'cafe'
    if a in ('bar', 'pub', 'nightclub'): return 'bar'
    if tr in ('hotel', 'hostel', 'guest_house'): return 'hotel'
    if tr in ('gallery', 'museum') or a in ('arts_centre', 'theatre', 'cinema') or sh == 'art': return 'gallery'
    if a in ('bank', 'bureau_de_change') or 'office' in t: return 'office'
    if a == 'pharmacy' or sh in ('chemist', 'optician', 'beauty', 'hairdresser', 'cosmetics', 'massage', 'herbalist'): return 'care'
    if sh in ('vacant',): return 'vacant'
    if sh: return 'shop'
    return 'shop'
try:
    for e in json.load(open('biz_osm.json'))['elements']:
        t = e.get('tags', {}); c = e.get('center') or {'lat': e.get('lat'), 'lon': e.get('lon')}
        if c.get('lat') is None: continue
        p = P(c['lat'], c['lon'])
        if inb(p): pts['biz'].append(p + [t.get('name', '')[:30], biz_cat(t)])
except FileNotFoundError: pass
# real doors (OSM entrance=*)
try:
    for e in json.load(open('entrances_osm.json'))['elements']:
        p = P(e['lat'], e['lon'])
        if inb(p): pts['ent'].append(p + [e['tags'].get('entrance', 'yes')])
except FileNotFoundError: pass

# fences, walls, gates, bollards (OSM barrier=*)
barriers = []
try:
    B = json.load(open('barriers_osm.json'))
    bn = {e['id']: e for e in B['elements'] if e['type'] == 'node'}
    for e in B['elements']:
        t = e.get('tags', {})
        if e['type'] == 'way' and t.get('barrier') and t['barrier'] != 'kerb':
            ps = [P(bn[n]['lat'], bn[n]['lon']) for n in e.get('nodes', []) if n in bn]
            if len(ps) >= 2 and any(inb(q) for q in ps):
                barriers.append({'k': t['barrier'], 'p': ps, 'h': num(t.get('height')) or 0, 'm': t.get('material', ''), 'ft': t.get('fence_type', '')})
        elif e['type'] == 'node' and t.get('barrier') in ('gate', 'bollard', 'lift_gate', 'block'):
            q = P(e['lat'], e['lon'])
            if inb(q): pts.setdefault('barrier', []).append(q + [t['barrier']])
except FileNotFoundError: pass

out = {'attribution': '© OpenStreetMap contributors (ODbL)', 'origin': [LAT0, LON0], 'bounds': [X0, X1, Z0, Z1],
       'roads': roads, 'areas': areas, 'buildings': blds, 'rails': rails, 'points': pts, 'barriers': barriers}
json.dump(out, open('oldport.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('bounds', X0, X1, Z0, Z1)
print('roads', len(roads), 'areas', len(areas), 'buildings', len(blds), 'rails', len(rails), {k: len(v) for k, v in pts.items()})
from collections import Counter
print(Counter(a['k'] for a in areas))
