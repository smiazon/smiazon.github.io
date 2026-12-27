#!/usr/bin/env python3
"""Rue McGill in data/storefronts.json: read by eye off the 2024 and 2025 street photos (data/raw/mly_mcgill: private, never in the game). Same columns as storefronts_stpaul.py:
name | kind | frame | piers | door | awning or - | display | room wall | accent | things by the door | panes | transom. The photos of the west side are in shadow: their room and accent colours are picks.
Usage: python3 data/storefronts_build.py, then storefronts_stpaul.py, storefronts_four.py, then this."""
import json, pathlib
FN = pathlib.Path(__file__).resolve().parent / 'storefronts.json'
C = '#a8a499'; I = '#d0ccc0'; S = '#8f887a'; B = '#8a4634'; W = '#c9c1ae'; Y = '#cdb98e'; R = '#7a2f26'; G = '#8a857b'
READ = f"""
CIBC|modern|#3a3834|{G}|#3a3834|-|desk|#dedad2|#a82a3a||4|1
Pomerleau|modern|#2a2c2e|{C}|#2a2c2e|-|desk|#dcdcd8|#2f6ae0||2|1
Allo Mon Coco|modern|#23272a|{C}|#23272a|-|tables|#f2e4c8|#f0a424||4|1
Kinton Ramen|stone|#2e3032|{C}|#1c1e20|-|tables|#4a3222|#f0b428|planters|1|0
Camtec Photo|arcade|#33403f|{I}|#1e2426|-|shelves|#dfe2e2|#3a8a96||2|1
49th Parallel|stone|#8a7a56|{S}|#1a2422|-|cafe|#2c4a48|#d8b46a|lanterns|2|1
Columbus Café & Co|arcade|#2f4a44|{I}|#1a1c1c|-|cafe|#ecdcc0|#c86a3a|planters|2|1
Five Guys|shop|#1c1e22|{S}|#1c1e22|-|tables|#f0ece6|#d8342c|menu|2|0
LOV|arcade|#1a1816|{S}|#1a1816|-|bistro|#e6e4d4|#4a8a5a|vine:#5a8a4a+lanterns|1|1
Structure torréfacteur|seg|#1c1e1e|{S}|#1c1e1e|-|cafe|#e4d8c4|#b8743a|menu|1|1
Brit & Chips|shop|#1e3a30|{B}|#1e3a30|-|tables|#c8a878|#c8324a|planters+menu|2|1
Confessionnal|shop|#1e3a30|{B}|#1e3a30|-|bar|#3a1a1c|#d8a24a||2|1
Clusier|seg|#1a1a1c|{S}|#1a1a1c|-|racks|#4a3a2e|#c8a868||1|0
Vallier|shop|#1c1a1a|{B}|#6a1c1c|-|bistro|#7a4428|#e0b060|ferns+lanterns|3|1
Le 409|modern|#17181a|#2a2624|#17181a|-|bar|#3a2a1c|#e8b83a|planters|3|1
La Nouvelle Reserve McGill|stone|#1e1c1a|{S}|#3a1a16|-|crafts|#e0d8c8|#4a6a9a|planters|1|1
Oligo|stone|#1e1c1a|{S}|#1e1c1a|-|salon|#eae8e2|#5ab89a|menu|1|0
Holder|arcade|#1a1a1a|{Y}|#17181a|-|bistro|#8a6a3a|#d8b04a|planters|1|1
Marie-Sophie Dion|arcade|#1c1e1e|{Y}|#1c1e1e|-|shelves|#f0ece4|#d8603a||1|1
YUBARI|stone|#1c1c1a|{Y}|#141414|-|tables|#5a4632|#c83a2a|ferns|1|0
Dépanneur du Vieux-Port|shop|#cfc8b8|{W}|#6a4a2a|flat:#8a1c26|racks|#eceae4|#c82a34|lanterns|2|0
Ongles McGill|shop|#3a4448|{S}|#23282a|-|salon|#f4e8ec|#e0488a|flags|2|1
Dermatalogica|shop|#23282a|{S}|#1a1c1e|-|salon|#eef0ee|#7a9a8a|planters|2|1
Reset|stone|#1e1e1e|{S}|#141414|-|salon|#dcdad4|#4a8ab8||1|1
Restaurant Speakeasy|stone|#1a1a1c|{S}|#141416|-|bar|#2a1418|#e0343c|lanterns|2|1
Graziella|stone|#1e1c1a|{S}|#141210|-|tables|#d8c4a0|#8a3a2a|planters|2|1
Ikanos|stone|#1a1c1e|{S}|#141618|-|tables|#e4e6e4|#3a7ab0|menu|2|1
Orvis|stone|#23221e|{S}|#23221e|-|racks|#5a4a34|#8a2a2a|flags|2|1
Le Cartet Resto Boutique|stone|#1e2220|{S}|#1a1a18|-|bakery|#e8d8b8|#c8883a|planters|2|1
Café Van Houtte|stone|#1e2022|{S}|#1e2022|-|cafe|#6a4228|#e0a050|menu|2|1
Pub Jelly|arcade|#26201e|{R}|#1c1816|-|bar|#4a2030|#d85aa0|planters|1|1
Parfums de Perse|modern|#b8b8b4|#8a8a88|#2a2c2e|-|tables|#d8a868|#2a8a8a|menu|4|1
Blome|modern|#b8b8b4|#8a8a88|#b8b8b4|-|salon|#f0e4e4|#d87a9a|bench+menu|4|1
La Méditerranée|modern|#b8b8b4|#8a8a88|#2a2c2e|-|tables|#e8e4d4|#2a6ab0|planters|4|1
Bistro-Brasserie Les Soeurs Grises|modern|#b8b8b4|#8a8a88|#2a2c2e|-|bar|#c89a4a|#e8b83a|planters|4|1
"""
TWIN = {'Bistro-Brasserie Les Soeurs Gr': 'Bistro-Brasserie Les Soeurs Grises'}
RS = {'stone': 'stone', 'seg': 'stone', 'modern': 'glass'}
J = json.load(open(FN)); F = J['fronts']; F = {k: v for k, v in F.items() if v.get('src') != 'photo:mcgill'}; n = 0
for l in READ.strip().splitlines():
    t = l.rsplit('|', 11); assert len(t) == 12, l
    name, k, fr, pi, dc, aw, dp, wc, ac, ex, mu, tr = t
    F[name] = {'k': k, 'fr': fr, 'pi': pi, 'pl': pi if k in ('stone', 'seg', 'arcade') else fr, 'rs': RS.get(k, 'panel'), 'mu': int(mu), 'tr': int(tr), 'dc': dc, 'aw': None if aw == '-' else [aw.split(':')[0]] + aw.split(':')[1].split('/'), 'dp': dp, 'wc': wc, 'ac': ac, 'ex': [e for e in ex.split('+') if e], 'src': 'photo:mcgill'}; n += 1
for a, b in TWIN.items():
    if b: F[a] = dict(F[b])
J['fronts'] = F; json.dump(J, open(FN, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(F), 'fronts in all;', n, 'read off rue McGill')
