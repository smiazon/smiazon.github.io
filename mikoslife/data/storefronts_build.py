#!/usr/bin/env python3
"""data/storefronts.json: a front of its own for every business in the Old Port and Old Montréal (js/storefronts.js, world.js streetBay).
From the street photos (data/raw/storefront_ref, Mapillary, private: never published) read by eye into data/storefronts_notes.txt, one line a
photo: key kind frame piers door awning [dp= ex= mu= tr= rs=]; the colours the photo's own (swatches.json, k-means of each photo, for the room's
accent). A business with no usable photo gets a front designed from its trade and its name. Neighbours never wear the same front.
Usage: python3 data/storefronts_build.py"""
import json, math, pathlib, hashlib
HERE = pathlib.Path(__file__).resolve().parent; REF = HERE / 'raw' / 'storefront_ref'
idx = json.load(open(REF / 'index.json')); sw = json.load(open(REF / 'swatches.json'))
signs = {str(s['i']): s for s in json.load(open(REF / 'signs_now.json'))}
NAMED = {'blk': '#16181c', 'oak': '#8a5a30', 'brn': '#5a3a22'}
col = lambda c: NAMED.get(c, c)
def h(s, k=''): return int(hashlib.md5((s + '|' + k).encode()).hexdigest()[:8], 16) / 2**32
def pickh(s, k, a): return a[int(h(s, k) * len(a))]
def rgb(c): c = c.lstrip('#'); return [int(c[i:i + 2], 16) for i in (0, 2, 4)]
def sat(c): r, g, b = rgb(c); mx, mn = max(r, g, b), min(r, g, b); return (mx - mn) / mx if mx else 0
DISP = {'resto': 'tables', 'cafe': 'cafe', 'bar': 'bar', 'hotel': 'lobby', 'gallery': 'gallery', 'office': 'desk', 'care': 'salon'}
def disp_of(name, cat):
    n = name.lower()
    if cat in DISP: return DISP[cat]
    for k, d in (('souvenir', 'crafts'), ('artisan', 'crafts'), ('boutique', 'racks'), ('mode', 'racks'), ('vêtement', 'racks'), ('bijou', 'jewel'), ('joaill', 'jewel'), ('or ', 'jewel'),
                 ('livre', 'books'), ('librair', 'books'), ('book', 'books'), ('vin', 'wine'), ('saq', 'wine'), ('fleur', 'plants'), ('dépanneur', 'shelves'), ('galerie', 'gallery'), ('design', 'gallery')):
        if k in n: return d
    return pickh(name, 'dp', ['shelves', 'crafts', 'racks', 'shelves'])
WALL = {'tables': ['#e8d8b8', '#c8a880', '#7a3a2a', '#e0c8a0'], 'bistro': ['#5a2a1e', '#e8d8b8'], 'cafe': ['#f0e4cc', '#d8c0a0', '#c8d8c8'], 'bakery': ['#f0e0c0', '#e8d0a8'], 'bar': ['#2a1a14', '#1a1a22', '#3a1a1a'],
        'lobby': ['#e0d0b0', '#c8b890'], 'desk': ['#e8e8e4', '#d8d4cc'], 'gallery': ['#f4f2ee', '#eeeae4'], 'salon': ['#f0ece8', '#e8dcd8'], 'racks': ['#f0ece4', '#e8e0d8', '#d8d0c8'],
        'shelves': ['#e8e0d0', '#d8ccb8'], 'crafts': ['#e8d8c0', '#d8c8a8'], 'books': ['#5a3a22', '#e8dcc4'], 'jewel': ['#1a1a20', '#2a2228'], 'wine': ['#4a2a1e', '#e8dcc8'], 'plants': ['#e8f0e0', '#d8e8d0']}
out, src = {}, {'photo': 0, 'design': 0}
seen_keys = {}
for line in open(HERE / 'storefronts_notes.txt'):
    line = line.split('#', 1)[0] if line.startswith('#') else line
    t = line.split()
    if not t: continue
    key = t[0]
    if key not in idx: continue
    if len(t) < 2 or t[1] == 'x': continue
    kind, fr, pi, dc, aw = t[1:6]; extra = dict(x.split('=', 1) for x in t[6:] if '=' in x)
    name = idx[key]['name']; s = signs.get(key.split('_')[0], {}); cat = s.get('cat', 'shop')
    if name in out: continue
    fr = col(fr); pi = col(pi) if pi != '-' else fr; dc = col(dc)
    A = None if aw == '-' else [aw.split(':')[0]] + [col(c) for c in aw.split(':')[1].split('/')]
    dp = extra.get('dp') or disp_of(name, cat)
    acc = next((c for c in sw.get(key, []) if sat(c) > 0.3), None) or (A[1] if A and sat(A[1]) > 0.2 else pickh(name, 'ac', ['#c84a3a', '#3a7a5a', '#c8a040', '#4a6aa8', '#a84a7a', '#e09040']))
    sp = {'k': kind, 'fr': fr, 'pi': pi, 'pl': pi if kind in ('stone', 'seg', 'arcade') else fr, 'rs': {'stone': 'stone', 'seg': 'stone', 'modern': 'glass'}.get(kind, 'panel'),
          'mu': int(extra.get('mu', {'stone': 1, 'seg': 1, 'modern': 1}.get(kind, 2))), 'tr': int(extra.get('tr', 0 if kind == 'modern' else 1)), 'dc': dc, 'aw': A, 'dp': dp,
          'wc': pickh(name, 'wc', WALL.get(dp, ['#e8dcc4'])), 'ac': acc, 'ex': [e for e in extra.get('ex', '').split('+') if e], 'src': 'photo:' + idx[key]['file']}
    out[name] = sp; src['photo'] += 1; seen_keys[key] = 1
# the rest of the area: designed from the trade and the name
TRADE = {'resto': (['shop', 'shop', 'stone', 'curtain', 'recess'], ['#5a1e1e', '#1e3a2a', '#16181c', '#6a2430', '#1e2a3a', '#3a2a1c', '#2c4a3a', '#7a2a1a'], 0.55, ['planters', 'menu']),
         'cafe': (['shop', 'curtain', 'shop', 'stone'], ['#1e3a2a', '#d8ccb0', '#2a4a5a', '#e8e4dc', '#6a2430', '#3a2a40', '#c8bfa8'], 0.6, ['menu', 'planters']),
         'bar': (['shop', 'stone', 'recess', 'modern'], ['#16181c', '#2a1a14', '#3a1a1a', '#1e2430', '#2a2a2a'], 0.25, ['lanterns']),
         'hotel': (['stone', 'seg', 'arcade'], ['#16181c', '#2a2a2a', '#3a2a1c'], 0.3, ['lanterns', 'planters']),
         'gallery': (['modern', 'stone', 'shop', 'seg'], ['#16181c', '#e8e4dc', '#2a2c30', '#f0ece4'], 0.1, ['planters']),
         'office': (['stone', 'modern', 'seg'], ['#16181c', '#2a2c30', '#3a3e44'], 0.0, []),
         'care': (['modern', 'shop', 'stone'], ['#e8e4dc', '#2a2c30', '#d8c8c8', '#3a4a4a'], 0.2, ['planters']),
         'shop': (['shop', 'stone', 'arcade', 'recess', 'shutters', 'modern'], ['#1e3a2a', '#5a1e1e', '#16181c', '#1e2a3a', '#4a3a2a', '#2a3a3a', '#6a2430', '#3c2a40', '#7a5a2a', '#22303e'], 0.35, ['planters', 'menu'])}
AWN = ['#6a1a22', '#1e4a2e', '#1a2a4a', '#8a6a2a', '#7a2a1a', '#2a4a5a', '#4a2a3a', '#b01e2a', '#1e5a3a', '#c8a040']
STONE = ['#b4ae9e', '#a8a49a', '#c8c0b0', '#9a9690', '#c0b8a8', '#8a8478']
for k, s in signs.items():
    if s['name'] in out or not any(v['name'] == s['name'] for v in idx.values()): continue
    name, cat = s['name'], s['cat']; kinds, pal, pa, exs = TRADE.get(cat, TRADE['shop'])
    kind = pickh(name, 'k', kinds); fr = pickh(name, 'fr', pal); stone = kind in ('stone', 'seg', 'arcade')
    A = [pickh(name, 'as', ['flat', 'classic', 'dome', 'classic'])] + ([pickh(name, 'a1', AWN), '#e8e0cc'] if h(name, 'st') < 0.4 else [pickh(name, 'a1', AWN)]) if h(name, 'aw') < pa else None
    dp = disp_of(name, cat)
    out[name] = {'k': kind, 'fr': fr, 'pi': pickh(name, 'pi', STONE) if stone else fr, 'pl': pickh(name, 'pi', STONE) if stone else fr, 'rs': 'stone' if stone else pickh(name, 'rs', ['panel', 'panel', 'tile']),
                 'mu': 1 if stone else 1 + int(h(name, 'mu') * 3), 'tr': 0 if kind == 'modern' else 1, 'dc': pickh(name, 'dc', [fr, fr, '#8a5a30', '#16181c']), 'aw': A, 'dp': dp,
                 'wc': pickh(name, 'wc', WALL.get(dp, ['#e8dcc4'])), 'ac': pickh(name, 'ac', ['#c84a3a', '#3a7a5a', '#c8a040', '#4a6aa8', '#a84a7a', '#e09040']), 'ex': [e for e in exs if h(name, 'ex' + e) < 0.45], 'src': 'design'}
    src['design'] += 1
# neighbours: never the same front twice in a row (same building fronts keep the building, their doors, panes and things by the door differ)
pos = {s['name']: (s['x'], s['z']) for s in signs.values()}
names = sorted(out, key=lambda n: pos.get(n, (0, 0)))
DOORS = ['#16181c', '#8a5a30', '#5a1e1e', '#1e3a2a', '#1e2a3a', '#e8e4dc', '#6a2430']
nfix = 0
for i, a in enumerate(names):
    for b in names[:i]:
        if a not in pos or b not in pos or math.dist(pos[a], pos[b]) > 14: continue
        A_, B_ = out[a], out[b]
        if (A_['k'], A_['fr'], str(A_['aw']), A_['dc'], A_['mu'], tuple(A_['ex'])) == (B_['k'], B_['fr'], str(B_['aw']), B_['dc'], B_['mu'], tuple(B_['ex'])):
            A_['dc'] = next(d for d in DOORS[int(h(a, 'dd') * 7):] + DOORS if d != B_['dc']); A_['mu'] = 1 + A_['mu'] % 3
            A_['ex'] = A_['ex'] or [pickh(a, 'ee', ['planters', 'menu', 'lanterns'])]; nfix += 1
json.dump({'fronts': out}, open(HERE / 'storefronts.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'fronts:', src, '| neighbours told apart:', nfix)
