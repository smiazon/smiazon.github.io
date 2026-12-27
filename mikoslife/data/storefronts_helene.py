#!/usr/bin/env python3
"""Rue Sainte-Hélène in data/storefronts.json: read by eye off the 2024 and 2025 street photos (data/raw/mly_helene: private, never in the game). Same columns as storefronts_stpaul.py:
name | kind | frame | piers | door | awning or - | display | room wall | accent | things by the door | panes | transom. Room and accent colours are picks.
Usage: python3 data/storefronts_build.py, then storefronts_stpaul.py, storefronts_four.py, storefronts_mcgill.py, storefronts_quays.py, then this."""
import json, pathlib
FN = pathlib.Path(__file__).resolve().parent / 'storefronts.json'
C = '#a8a499'; I = '#d0ccc0'; S = '#8f887a'; B = '#8a4634'; W = '#c9c1ae'; Y = '#cdb98e'; R = '#7a2f26'; G = '#8a857b'
READ = f"""
Szechuan|stone|#17181a|{I}|#17181a|dome:#431622|tables|#5a2a24|#d8a04a|lanterns|2|0
All Seas Shipping Company|seg|#141618|{C}|#141618|-|desk|#cfe0d8|#2a6a7a|planters|1|1
Le Suppliher|seg|#17191b|{C}|#17191b|-|crafts|#e4ded0|#b8623a||1|1
Ritz|seg|#1c1c1c|{S}|#2c241e|-|desk|#d8d2c4|#8a6a3a||1|1
Leclerc Architectes Inc.|seg|#1c1e1e|{S}|#1c1e1e|-|desk|#f0ece2|#c8322e||1|1
Hotellerie Champetre|seg|#2e2620|{S}|#3a2c24|-|desk|#e6d8bc|#6a8a4a|planters|1|1
Laboratoire Dentaire M.perreault Ltee|seg|#4a4038|{C}|#5a4a3e|-|desk|#e8eef0|#4a9ab0||1|1
Centre Esthétique Montréal|seg|#4a4038|{C}|#5a4a3e|-|salon|#f2e6e0|#c87a8a||2|1
Bowie Speakeasy|arcade|#16181a|{W}|#16181a|-|bar|#2a1a2e|#e0703a|lanterns|2|1
Rooney|modern|#14181a|#1a1e20|#14181a|-|racks|#c8b89a|#c8a24a|planters+menu|2|1
Bruno Desjardins Espace Relooking|modern|#14181a|#1a1e20|#14181a|-|salon|#e8e4dc|#8a4a6a|planters|2|1
Blandin & Delloye|modern|#14181a|#1a1e20|#14181a|-|racks|#5a3e2c|#d8c8a0|planters|2|1
Somwhr|arcade|#1c1a1e|{I}|#1c1a1e|-|bar|#3a2434|#e0a84a|menu|2|1
"""
TWIN = {}
RS = {'stone': 'stone', 'seg': 'stone', 'modern': 'glass'}
J = json.load(open(FN)); F = J['fronts']; F = {k: v for k, v in F.items() if v.get('src') != 'photo:helene'}; n = 0
for l in READ.strip().splitlines():
    t = l.rsplit('|', 11); assert len(t) == 12, l
    name, k, fr, pi, dc, aw, dp, wc, ac, ex, mu, tr = t
    F[name] = {'k': k, 'fr': fr, 'pi': pi, 'pl': pi if k in ('stone', 'seg', 'arcade') else fr, 'rs': RS.get(k, 'panel'), 'mu': int(mu), 'tr': int(tr), 'dc': dc, 'aw': None if aw == '-' else [aw.split(':')[0]] + aw.split(':')[1].split('/'), 'dp': dp, 'wc': wc, 'ac': ac, 'ex': [e for e in ex.split('+') if e], 'src': 'photo:helene'}; n += 1
for a, b in TWIN.items():
    if b: F[a] = dict(F[b])
J['fronts'] = F; json.dump(J, open(FN, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(F), 'fronts in all;', n, 'read off rue Sainte-Hélène')
