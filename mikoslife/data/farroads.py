#!/usr/bin/env python3
"""Streets of the rest of Montréal around the detailed map (OpenStreetMap, ODbL) -> city3d/farroads.json
Each road: [kind, width, name, x0,z0,x1,z1,...] in game metres (origin Place d'Armes)."""
import json, math, urllib.request, urllib.parse, sys
LAT0, LON0 = 45.5046, -73.5566
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 111132.0
S, W, N, E = 45.4866, -73.6070, 45.5400, -73.5190
Q = f'[out:json][timeout:180];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link|residential|unclassified|living_street|pedestrian|service)$"]({S},{W},{N},{E});out geom tags;'
KIND = {'motorway': 0, 'trunk': 0, 'motorway_link': 1, 'trunk_link': 1, 'primary': 2, 'primary_link': 3, 'secondary': 2, 'secondary_link': 3, 'tertiary': 3, 'tertiary_link': 4, 'residential': 4, 'unclassified': 4, 'living_street': 5, 'pedestrian': 5, 'service': 6}
WID = {0: 11, 1: 6, 2: 13, 3: 10, 4: 8, 5: 6, 6: 4.5}
for url in ['https://overpass.kumi.systems/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']:
    try:
        req = urllib.request.Request(url, data=urllib.parse.urlencode({'data': Q}).encode(), headers={'User-Agent': 'miko-game/1.0'})
        d = json.load(urllib.request.urlopen(req, timeout=240)); break
    except Exception as e:
        print('mirror failed', url, e, file=sys.stderr)
else:
    sys.exit('overpass unavailable')
out = []
for w in d['elements']:
    t = w.get('tags', {}); k = KIND.get(t.get('highway'))
    if k is None or 'geometry' not in w: continue
    if k == 6 and t.get('service') in ('parking_aisle', 'driveway'): continue
    lanes = t.get('lanes'); wd = WID[k]
    try:
        if lanes: wd = max(wd * 0.6, float(lanes.split(';')[0]) * 3.3)
    except ValueError: pass
    if t.get('oneway') == 'yes' and k in (2, 3): wd *= 0.6
    pts = []
    for g in w['geometry']:
        pts += [round((g['lon'] - LON0) * KX, 1), round((LAT0 - g['lat']) * KZ, 1)]
    out.append([k, round(wd, 1), t.get('name', ''), 1 if t.get('bridge') == 'yes' else 0] + pts)
json.dump({'roads': out, 'attribution': '© OpenStreetMap contributors (ODbL)'}, open('city3d/farroads.json', 'w'), separators=(',', ':'))
print(len(out), 'roads')
