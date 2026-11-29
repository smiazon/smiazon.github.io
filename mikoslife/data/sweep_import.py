# Phase 1 of the Old Port sweep: clip the city's open data (and the OSM extract already on disk) to Old Montréal + the Old Port
# and write data/realdata.json in game coordinates (same frame as vmtl.py: x east, z south, metres from LAT0/LON0).
# Run with: python3 -I data/sweep_import.py   (the downloads under data/raw/dl_sweep are untrusted input)
import csv, json, math, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.abspath(__file__)); DL = os.path.join(ROOT, 'raw', 'dl_sweep')
LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
S, W, N, E = 45.4985, -73.5640, 45.5115, -73.5440
csv.field_size_limit(10**8)

def g(lon, lat): return [round((lon - LON0) * KX, 2), round((LAT0 - lat) * KZ, 2)]
def inb(lon, lat): return S < lat < N and W < lon < E
def fnum(v):
    try: return float(v)
    except Exception: return None
def norm(t): t = unicodedata.normalize('NFD', t or '').encode('ascii', 'ignore').decode().lower(); return re.sub(r'[^a-z0-9]', '', re.sub(r'\b(le|la|les|the|restaurant|cafe|bar)\b', '', t))
def rows(p, enc='utf-8-sig'):
    with open(os.path.join(DL, p), encoding=enc, newline='') as f: yield from csv.DictReader(f)

out = {'bbox': [S, W, N, E]}

# MTM8 -> lon/lat: an affine fit on the tree inventory's own paired coordinates near the area (no pyproj under -I)
def _fit():
    A = []
    for r in rows('trees/arbres-publics.csv'):
        lon, lat, x, y = fnum(r['Longitude']), fnum(r['Latitude']), fnum(r['Coord_X']), fnum(r['Coord_Y'])
        if None not in (lon, lat, x, y) and inb(lon, lat): A.append((x, y, lon, lat))
    n = len(A); mx = sum(a[0] for a in A) / n; my = sum(a[1] for a in A) / n
    def solve(i):
        sxx = sum((a[0]-mx)**2 for a in A); syy = sum((a[1]-my)**2 for a in A); sxy = sum((a[0]-mx)*(a[1]-my) for a in A)
        m = sum(a[i] for a in A) / n; sxv = sum((a[0]-mx)*(a[i]-m) for a in A); syv = sum((a[1]-my)*(a[i]-m) for a in A)
        det = sxx*syy - sxy*sxy; bx = (sxv*syy - syv*sxy)/det; by = (syv*sxx - sxv*sxy)/det
        return lambda x, y: m + bx*(x-mx) + by*(y-my)
    fl, fa = solve(2), solve(3); return lambda x, y: (fl(x, y), fa(x, y))
class _M: pass
mtm = _M(); mtm.transform = _fit()

# trees: species, DBH (cm) -> height/crown by a simple allometry (urban street trees)
T = []
for r in rows('trees/arbres-publics.csv'):
    lon, lat = fnum(r['Longitude']), fnum(r['Latitude'])
    if lon is None or not inb(lon, lat): continue
    d = fnum(r['DHP']) or 10
    h = round(min(22, 2.5 + 0.42 * d ** 0.95), 1); cr = round(min(7, 0.8 + 0.09 * d), 1)
    T.append(g(lon, lat) + [int(d), h, cr, (r['Essence_fr'] or '')[:28], r['Sigle'] or ''])
out['trees'] = T

H = []
for r in rows('hydrants/aqu_borneincendie_p.csv'):
    lon, lat = fnum(r['LONGITUDE']), fnum(r['LATITUDE'])
    if lon is None or not inb(lon, lat) or (r['STATUT_ACTIF'] or '').upper() not in ('EXISTANT', ''): continue
    H.append(g(lon, lat))
out['hydrants'] = H

FK = {'BNC': 'bench', 'POU': 'bin', 'TPN': 'picnic', 'SUV': 'bikerack', 'BOL': 'bollard', 'FAB': 'fountain'}
F = []
for f in json.load(open(os.path.join(DL, 'furniture/mobilierurbaingp.geojson')))['features']:
    p = f['properties']; k = FK.get(p.get('Element')); lon, lat = p.get('Long'), p.get('Lat')
    if k and lon and inb(lon, lat) and p.get('Actif', 'O') == 'O': F.append(g(lon, lat) + [k])
out['furniture'] = F

B = []
for s in json.load(open(os.path.join(DL, 'bixi/station_information.json')))['data']['stations']:
    if inb(s['lon'], s['lat']): B.append(g(s['lon'], s['lat']) + [s['name'][:48], s.get('capacity', 0)])
out['bixi'] = B

P = {}
for r in rows('parksign/signalisation_stationnement.csv'):
    lon, lat = fnum(r['Longitude']), fnum(r['Latitude'])
    if lon is None or not inb(lon, lat): continue
    q = P.setdefault(r['POTEAU_ID_POT'], g(lon, lat) + [[]])
    if len(q[2]) < 4: q[2].append((r['DESCRIPTION_RPA'] or '')[:60])
out['signs'] = list(P.values())

M = []
for f in json.load(open(os.path.join(DL, 'murals/murales.geojson')))['features']:
    p = f['properties']; lon, lat = p['longitude'], p['latitude']
    if inb(lon, lat): M.append(g(lon, lat) + [p.get('artiste') or '', p.get('annee') or '', p.get('adresse') or ''])
out['murals'] = M

HE = []
for r in rows('heritage/edifices_patrimoine.csv'):
    r = {k.strip(): v for k, v in r.items()}
    x, y = fnum(r.get('CENTRO_X')), fnum(r.get('CENTRO_Y'))
    if x is None: continue
    lon, lat = (x, y) if abs(x) < 200 else mtm.transform(x, y)  # the file gives lon/lat in CENTRO_X/Y
    if not inb(lon, lat): continue
    HE.append(g(lon, lat) + [(r['NOM_HISTORIQUE'] or '').strip(), r['TYPOLOGIE_SPECIFIQUE'] or '', r['DEBUT_DES_TRAVAUX'] or '', r['FIN_DES_TRAVAUX'] or '', (r['CIVIQUE'] or '') + ' ' + (r['TYPE_DE_VOIE'] or '') + ' ' + (r['VOIE'] or '')])
out['heritage'] = HE

# businesses: city's 2025 commercial-occupancy survey (ground floor, named) merged with OSM (hours, website, category)
def cat_city(u):
    u = (u or '').lower()
    for k, c in (('restaur', 'restaurant'), ('café', 'cafe'), ('cafe', 'cafe'), ('bar', 'bar'), ('hôtel', 'hotel'), ('hebergement', 'hotel'), ('hébergement', 'hotel'),
                 ('galerie', 'gallery'), ('art', 'gallery'), ('vêtement', 'clothes'), ('mode', 'clothes'), ('bijou', 'jewelry'), ('souvenir', 'gift'), ('cadeau', 'gift'),
                 ('aliment', 'food'), ('boulang', 'bakery'), ('pâtiss', 'bakery'), ('banque', 'bank'), ('pharmac', 'pharmacy'), ('beauté', 'beauty'), ('coiff', 'beauty'), ('musée', 'museum')):
        if k in u: return c
    return 'shop'
def cat_osm(t):
    a = t.get('amenity') or ''; s = t.get('shop') or ''; tr = t.get('tourism') or ''
    if a in ('restaurant', 'fast_food'): return 'restaurant'
    if a in ('cafe', 'ice_cream'): return 'cafe'
    if a in ('bar', 'pub'): return 'bar'
    if tr in ('hotel', 'hostel', 'guest_house'): return 'hotel'
    if tr in ('gallery', 'museum') or s == 'art': return 'gallery' if tr != 'museum' else 'museum'
    if s in ('clothes', 'shoes', 'boutique', 'fashion'): return 'clothes'
    if s in ('jewelry',): return 'jewelry'
    if s in ('gift', 'souvenir'): return 'gift'
    if s in ('bakery', 'pastry', 'confectionery', 'chocolate'): return 'bakery'
    if a == 'bank': return 'bank'
    if a == 'pharmacy' or s == 'chemist': return 'pharmacy'
    if s in ('hairdresser', 'beauty', 'cosmetics'): return 'beauty'
    if a or s or tr: return 'shop'
    return None
BZ = []
for r in rows('commerce/occupation-commerciale-2025.csv'):
    lon, lat = fnum(r['LONG']), fnum(r['LAT'])
    if lon is None or not inb(lon, lat): continue
    nm = (r['NOM_ETAB'] or '').strip()
    if not nm or re.match(r'(?i)(vacant|local vacant|a louer|à louer)', nm) or (r['VACANT_A_LOUER'] or '').lower().startswith('oui') or (r['ETAGE'] or 'RC') not in ('RC', ''): continue
    BZ.append({'x': g(lon, lat)[0], 'z': g(lon, lat)[1], 'n': nm, 'c': cat_city((r['USAGE1'] or '') + ' ' + (r['USAGE2'] or '')), 'a': r['ADRESSE'] or '', 'src': 'vdm'})
nosm = 0
for e in json.load(open(os.path.join(ROOT, 'biz_osm.json')))['elements']:
    t = e.get('tags', {}); c = cat_osm(t); lat = e.get('lat') or (e.get('center') or {}).get('lat'); lon = e.get('lon') or (e.get('center') or {}).get('lon')
    if not c or not t.get('name') or lat is None or not inb(lon, lat): continue
    x, z = g(lon, lat); k = norm(t['name']); hit = None
    for b in BZ:
        if abs(b['x'] - x) < 45 and abs(b['z'] - z) < 45 and (norm(b['n']) == k or (len(k) > 4 and (k in norm(b['n']) or norm(b['n']) in k))): hit = b; break
    if hit:  # OSM spells the name the way the business writes it (the survey is in capitals)
        hit['n'] = t['name']; hit['c'] = c; hit['src'] = 'vdm+osm'
    else:
        hit = {'x': x, 'z': z, 'n': t['name'], 'c': c, 'a': (t.get('addr:housenumber', '') + ' ' + t.get('addr:street', '')).strip(), 'src': 'osm'}; BZ.append(hit); nosm += 1
    if t.get('opening_hours'): hit['h'] = t['opening_hours'][:80]
    if t.get('website'): hit['w'] = t['website'][:80]
# Overture Maps Places (CDLA-Permissive-2.0; its records merge Meta, Microsoft and Foursquare OS Places, Apache-2.0):
# street-level trades only (no law firms or upstairs offices), confident, not shut; confirms or adds to the list above
def cat_ov(a):
    b = a.get('basic_category') or ''; h = a.get('hier') or []; top = h[0] if h else ''
    if b in ('restaurant', 'casual_eatery', 'fast_food_restaurant', 'food_truck_stand', 'food_service'): return 'restaurant'
    if b in ('cafe', 'coffee_shop', 'non_alcoholic_beverage_venue', 'smoothie_juice_bar'): return 'cafe'
    if b in ('bar', 'lounge', 'dance_club', 'brewery', 'winery', 'alcoholic_beverage_venue', 'music_venue', 'comedy_club'): return 'bar'
    if top == 'lodging' or b == 'hotel': return 'hotel'
    if b == 'art_gallery': return 'gallery'
    if b == 'museum': return 'museum'
    if b == 'fashion_and_apparel_store': return 'jewelry' if 'jewelry' in (a.get('cat') or '') else 'clothes'
    if b == 'flowers_and_gifts_store': return 'gift'
    if 'bakery' in (a.get('cat') or '') or 'patisserie' in (a.get('cat') or '') or 'chocolat' in (a.get('cat') or ''): return 'bakery'
    if b == 'pharmacy_and_drug_store': return 'pharmacy'
    if b in ('personal_or_beauty_service', 'personal_care_and_beauty_store'): return 'beauty'
    if b == 'bank_or_credit_union': return 'bank'
    if top == 'shopping': return 'shop'
    return None
nov = nm_ov = 0
OV = os.path.join(DL, 'overture', 'places.json')
for a in (json.load(open(OV)) if os.path.exists(OV) else []):
    c = cat_ov(a); nm = (a.get('name') or '').strip()
    if not c or not nm or (a.get('operating_status') or 'open') != 'open' or (a.get('confidence') or 0) < 0.5 or not inb(a['lon'], a['lat']): continue
    x, z = g(a['lon'], a['lat']); k = norm(nm); hit = None
    for b in BZ:
        if abs(b['x'] - x) < 45 and abs(b['z'] - z) < 45 and (norm(b['n']) == k or (len(k) > 4 and (k in norm(b['n']) or norm(b['n']) in k))): hit = b; break
    if hit:
        nm_ov += 1; hit['src'] += '+ov'
        if hit['src'].startswith('vdm') and 'osm' not in hit['src'] and not nm.isupper(): hit['n'] = nm  # the business's own spelling
        if hit['c'] in ('shop',) and c != 'shop': hit['c'] = c
        if a.get('web') and 'w' not in hit: hit['w'] = a['web'][:80]
        continue
    if (a.get('confidence') or 0) < 0.6: continue
    BZ.append({'x': x, 'z': z, 'n': nm, 'c': c, 'a': (a.get('addr') or '').strip(' ,'), 'src': 'ov', **({'w': a['web'][:80]} if a.get('web') else {})}); nov += 1
print('overture: matched', nm_ov, 'added', nov)
# OSM outdoor_seating=yes/no (data/raw/dl_sweep/osm_tags/bldtags.json, a fresh Overpass pull): decides which cafés get a terrace
OT = os.path.join(DL, 'osm_tags', 'bldtags.json'); nos = 0
for e in (json.load(open(OT))['elements'] if os.path.exists(OT) else []):
    t = e.get('tags', {}); v = t.get('outdoor_seating'); lat = e.get('lat') or (e.get('center') or {}).get('lat'); lon = e.get('lon') or (e.get('center') or {}).get('lon')
    if v not in ('yes', 'no') or not t.get('name') or lat is None: continue
    x, z = g(lon, lat); k = norm(t['name'])
    for b in BZ:
        if abs(b['x'] - x) < 45 and abs(b['z'] - z) < 45 and norm(b['n']) == k: b['os'] = 1 if v == 'yes' else 0; nos += 1; break
print('outdoor seating tags', nos)
# the survey writes names in capitals: soften to title case where OSM did not give the real spelling
for b in BZ:
    if b['src'] == 'vdm' and b['n'].isupper() and len(b['n']) > 3: b['n'] = ' '.join(w if len(w) <= 3 and w.isalpha() and w in ('SAQ', 'BMO', 'TD', 'RBC', 'CIBC', 'MTL') else w.capitalize() for w in b['n'].split())
for b in BZ:  # the survey drops apostrophes ("LEMPREINTE" -> L'Empreinte) and files some professionals as "Surname,first"
    b['n'] = re.sub(r"\b([LD])É(?=[a-zéè])", r"\1'E", b['n'])
BZ = [b for b in BZ if not re.match(r'^[^,\s]+,[^\s]', b['n'])]
# one business under several spellings close together ("Chez Suzzette Crepes", "Creperie Chez Suzette", "Suzette"): keep one,
# with the spelling the business uses (OSM first, then Overture, then the survey)
import difflib
GEN = {'restaurant', 'resto', 'creperie', 'cafe', 'bar', 'bistro', 'brasserie', 'chez', 'le', 'la', 'les', 'du', 'de', 'des', 'the', 'inc', 'ltee', 'enr', 'et', 'and', 'montreal', 'vieux', 'old', 'boutique', 'galerie', 'gallery', 'hotel', 'pub', 'crepes', 'mtl'}
def toks(n): return [t for t in re.split(r'[^a-z0-9]+', unicodedata.normalize('NFD', n).encode('ascii', 'ignore').decode().lower()) if len(t) >= 4 and t not in GEN]
def same(a, b):
    ta, tb = toks(a['n']), toks(b['n'])
    if not ta or not tb: return norm(a['n']) == norm(b['n'])
    return any(x == y or (len(x) >= 5 and difflib.SequenceMatcher(None, x, y).ratio() >= 0.85) for x in ta for y in tb)
rank = lambda b: (2 if 'osm' in b['src'] else 1 if 'ov' in b['src'] else 0)
keep, ndup = [], 0
for b in sorted(BZ, key=lambda b: -rank(b)):
    d = next((k for k in keep if abs(k['x'] - b['x']) < 25 and abs(k['z'] - b['z']) < 25 and same(k, b)), None)
    if d is None: keep.append(b); continue
    ndup += 1
    for f in ('h', 'w', 'os'):
        if f in b and f not in d: d[f] = b[f]
    if d['c'] == 'shop' and b['c'] != 'shop': d['c'] = b['c']
BZ = keep; print('duplicate spellings merged', ndup)
out['biz'] = BZ
json.dump(out, open(os.path.join(ROOT, 'realdata.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in out.items() if isinstance(v, list)}, 'osm-only biz', nosm, 'bytes', os.path.getsize(os.path.join(ROOT, 'realdata.json')))
