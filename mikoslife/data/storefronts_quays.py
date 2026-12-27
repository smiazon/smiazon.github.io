#!/usr/bin/env python3
"""Rue de la Commune (west and east) and Place d'Youville in data/storefronts.json: read by eye off the street photos of 2015 to 2026
(data/raw/mly_youville, mly_commune, mly_commune_e: private, never in the game). Same columns as storefronts_stpaul.py:
name | kind | frame | piers | door | awning or - | display | room wall | accent | things by the door | panes | transom.
Only the businesses that had no photo front yet: the two of Rue des Fortifications and the rest of these streets were read before.
Picks, where the photos do not show the business itself (the building is read, the trade inside is the likely one): Épicerie Marinelli,
Nobles, Ayuda Media Systems, Aloha Espresso Bar, Le Caffe, Moozoo.
Usage: python3 data/storefronts_build.py, then storefronts_stpaul.py, then storefronts_four.py, then this."""
import json, pathlib
FN = pathlib.Path(__file__).resolve().parent / 'storefronts.json'
G = '#a49e92'; T = '#b8ab96'; S = '#8c745c'
READ = f"""
Gibbys|stone|#3a2a20|#98907f|#5e4028|-|tables|#6a4630|#d89a3c|lanterns+menu|3|0
Épicerie Marinelli|stone|#1a1a1c|{S}|#151517|-|shelves|#e8dcc4|#2f7a4a||2|0
Groupe Yvon Michel|stone|#1c1c1e|{S}|#17171a|slope:#1f3f7c|desk|#d8d8d4|#1f3f7c||3|0
Ricalsso - barbiers|stone|#7898a4|#b0a48c|#1a1a1c|-|salon|#e0d8c8|#b8343a||2|0
Nobles|modern|#1c1e1e|#a8a29c|#1c1e1e|-|shelves|#e4e8e4|#5aa0a0||4|1
Ugo Pizzeria|shop|#17191a|#9a5a40|#17191a|slope:#1c3226|tables|#e4d4b8|#d0282c|menu|1|0
Ayuda Media Systems|stone|#1e2022|{T}|#1e2022|-|desk|#dcd8d0|#3a7ab0||3|0
Hayat|seg|#1f2022|#bdb2a2|#1a1a1b|-|tables|#e0c8a0|#c8a040|planters|1|0
Boqueria|seg|#5c6066|#b4aa98|#6e7276|-|tables|#5a2c22|#a83228|ferns+planters|2|0
La Catrina|stone|#201e1e|{T}|#201e1e|flat:#17181a|tables|#c8784a|#d8604a|ferns|2|0
Les Dentistes de Vieux-Port de|stone|#8d8a84|#a69e90|#1c1c1e|-|desk|#eef0ee|#6a2030|planters|2|1
Lattuca Barbecue|stone|#2c2a28|{T}|#151515|-|tables|#5a3a28|#d8662a|planters+menu|3|0
Aloha Espresso Bar|stone|#3a3a38|{T}|#1a1a1a|-|cafe|#e8dcc4|#2a9a90||3|0
Le Caffe|stone|#3a3c3e|#ada392|#17181a|-|cafe|#d8c0a0|#a84a2a|menu|3|0
Moozoo|stone|#dc90a6|{G}|#1c1a1c|-|cafe|#f4dfe4|#e0609a||2|1
"""
TWIN = {'Les Dentistes de Vieux-Port de Montreal': 'Les Dentistes de Vieux-Port de'}
RS = {'stone': 'stone', 'seg': 'stone', 'modern': 'glass'}
J = json.load(open(FN)); F = J['fronts']; F = {k: v for k, v in F.items() if v.get('src') != 'photo:quays'}; n = 0
for l in READ.strip().splitlines():
    t = l.rsplit('|', 11); assert len(t) == 12, l
    name, k, fr, pi, dc, aw, dp, wc, ac, ex, mu, tr = t
    F[name] = {'k': k, 'fr': fr, 'pi': pi, 'pl': pi if k in ('stone', 'seg', 'arcade') else fr, 'rs': RS.get(k, 'panel'), 'mu': int(mu), 'tr': int(tr), 'dc': dc, 'aw': None if aw == '-' else [aw.split(':')[0]] + aw.split(':')[1].split('/'), 'dp': dp, 'wc': wc, 'ac': ac, 'ex': [e for e in ex.split('+') if e], 'src': 'photo:quays'}; n += 1
for a, b in TWIN.items(): F[a] = dict(F[b])
# older fronts put right by these photos
for name, d in {'Kyo Bar Japonais': {'pi': '#a49e92', 'pl': '#a49e92', 'k': 'stone', 'rs': 'stone', 'aw': ['flat', '#17181a']}, 'QDC Burger': {'fr': '#1c1c1e', 'pi': '#1c1c1e', 'pl': '#1c1c1e', 'dc': '#1c1c1e', 'aw': ['slope', '#d86a24']},
  'Comptoir 400': {'aw': ['flat', '#a8242c']}, 'Le Grande Terrasse': {'aw': ['flat', '#a8242c']}, 'Chat-colate': {'aw': ['flat', '#2a5a3c']}, 'Triede': {'fr': '#2a7a7a', 'pi': '#2a7a7a', 'pl': '#2a7a7a', 'dc': '#2a7a7a'}}.items():
    if name in F: F[name].update(d)
J['fronts'] = F; json.dump(J, open(FN, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(F), 'fronts in all;', n, 'read off the quays and Place d\'Youville')
