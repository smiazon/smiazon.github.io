#!/usr/bin/env python3
"""Rue Saint-Amable, Rue Saint-Gabriel, Rue Saint-Pierre (and des Récollets) and Rue Saint-Jacques in data/storefronts.json: read by eye off the 2024 and 2025
street photos (data/raw/mly_amable, mly_gabriel, mly_pierre, mly_jacques: private, never in the game). Same columns as storefronts_stpaul.py:
name | kind | frame | piers | door | awning or - | display | room wall | accent | things by the door | panes | transom.
Usage: python3 data/storefronts_build.py, then storefronts_stpaul.py, then this."""
import json, pathlib
FN = pathlib.Path(__file__).resolve().parent / 'storefronts.json'
R = '#a39c8c'; B = '#8a4638'; L = '#cfccc4'; G = '#a49e92'; D = '#8a857b'; W = '#c4bdae'; T = '#b9a684'; P = '#a8644e'
READ = f"""
Le Verre de l'Ange|stone|#23211d|{R}|#23211d|-|bar|#4a3428|#d8a24a||3|1
Dairy Queen|stone|#e6e2d8|{B}|#8a4a24|-|cafe|#f2e6d4|#c8362c|planters|2|1
Maggie Oakes|stone|#ddd8cc|{B}|#e6e2d8|-|tables|#5a3a26|#c8862c|vine:#d62058|2|1
Poutine Bergeron|stone|#e9e5da|{B}|#e9e5da|-|tables|#f0dcb4|#c23a2a|vine:#d62058+menu|2|1
La Diperie|stone|#38b8b0|{B}|#38b8b0|flat:#2aa8a8|cafe|#eef6f2|#f0a23a|vine:#d62058|2|1
Perché|modern|#3c3e3c|{L}|#3c3e3c|-|lobby|#dcd6c6|#2aa89a|hedge|1|0
Arts Court|arcade|#17150f|{R}|#17150f|-|gallery|#5a4a38|#d8a24a|lanterns+vine:#d62058|3|1
Iris Galerie|stone|#15130f|{R}|#15130f|-|gallery|#1c1c22|#4a9ad8|lanterns|1|0
Le Cartel|modern|#4a4c4a|{L}|#4a4c4a|-|racks|#eae6de|#e88a9a||1|0
Hôtel William Gray|modern|#3c3e3c|{L}|#3c3e3c|-|lobby|#c8bca4|#8a6a3a|planters|1|0
Mimi & August|stone|#1b1a15|{R}|#1b1a15|-|crafts|#e8dcc4|#c8785a|planters|2|1
The Coldroom|stone|#16181a|{R}|#16181a|-|bar|#1c2a30|#c89a4a|lanterns|2|0
El Pequeño|stone|#2c4a5c|{D}|#2c4a5c|-|bar|#4a2a1e|#d8b84a||2|1
Café Olimpico|stone|#3a4446|{T}|#2a3a34|flat:#0f5a48|cafe|#e8dcc4|#0f5a48|vine:#d62058|3|1
Bevo Bar-Pizzeria|stone|#17191b|{G}|#17191b|flat:#a81c34|bar|#2a2422|#e8e4dc|lanterns|2|1
Resto bar saint amable|stone|#2c2622|{R}|#6a4224|-|bistro|#5a2a1e|#c8a040|lanterns|2|1
Al Pizzetta|arcade|#1c1a18|{D}|#1c1a18|-|tables|#d8b88a|#2a7a4a|menu|1|1
Les Délices de l'Erable|seg|#1c1e1f|#8f877a|#1c1e1f|-|bakery|#f0dcb4|#b8242a|menu|1|1
Vieux-Port Steakhouse|stone|#221516|{D}|#221516|flat:#6a1a24|tables|#5a2420|#c83a4a|lanterns+vine:#b8246a|1|1
Wachiya|seg|#6a5a48|#b8875c|#3a3a38|classic:#7a5a4e|crafts|#d8c8a4|#2a5a9a|planters|1|0
Velvet Speakeasy|stone|#1a1614|{T}|#2a0f14|-|bar|#3a1018|#c8324a|lanterns|2|1
Centre de céramique Bonsecours|arcade|#2a3a44|{D}|#2a3a44|-|crafts|#e8e0d0|#4a7a9a|planters|2|1
A&W|modern|#1c1a18|#c9c0ae|#1c1a18|-|tables|#e8d0b0|#e0662a|menu|1|0
Bella|arcade|#e8e4dc|{P}|#e8e4dc|flat:#232a3a|tables|#e8d8c0|#d85a3a|ferns+menu|1|1
nüspace|stone|#6e1f22|{W}|#6e1f22|-|desk|#eae6da|#d89a3a||2|1
Tzatzi-qui|stone|#e2ded2|{G}|#e2ded2|-|tables|#eef0ec|#2a7ab8|lanterns|1|0
Auberge Alternative du Vieux-M|stone|#26221e|{G}|#1a2438|-|lobby|#b86a3a|#e8b84a|lanterns|2|1
Buvette Nicole|seg|#16191c|{W}|#16191c|-|bistro|#d8ccb8|#e8826a|lanterns|2|0
Les Pyrénées|shop|#4a2420|{W}|#6a1f1c|-|tables|#b8926a|#8a2a22|menu|3|1
Pub Saint-Pierre|shop|#26302e|{W}|#26201a|-|bar|#4a1a1c|#c8303a|hedge+flags|2|1
Micro Espresso Cafe|shop|#25343c|{L}|#25343c|-|cafe|#e0d4c0|#c87a3a|menu|1|0
Flyjin|stone|#1a1a1c|{L}|#1a1a1c|-|bar|#141a2a|#e84a8a|menu|1|0
Librairie Bertrand|arcade|#e6e0cc|{G}|#e6e0cc|-|books|#d8c4a0|#8a2a22|garland+planters|1|1
Titanic|shop|#3a3c38|#9a927e|#2a2c2a|-|cafe|#e0d8c4|#b8442a||3|1
Couche-Tard|modern|#1a1a1c|{T}|#1a1a1c|-|racks|#e8e4dc|#d8242a||1|0
Java U|modern|#2a2826|{P}|#2a2826|-|cafe|#7a3a28|#e0a040|menu|2|0
Inevitable|modern|#3a2c26|#b8958a|#1a1a1a|flat:#8a1c30|cafe|#d8d4cc|#c8862c||3|0
Mediterranean Shipping Company|arcade|#17191a|#b8614c|#17191a|-|desk|#d8d4cc|#c8a040|lanterns|2|1
Rosewood|arcade|#17191a|#b8a48e|#17191a|-|lobby|#e8e4d8|#a88a5a||1|1
Hôtel Place d'Armes|modern|#141516|#b8958a|#141516|flat:#1a1a1c|lobby|#3a322a|#e8d8b0||1|1
Suite 701|arcade|#1a1c1e|#c0a274|#1a1c1e|dome:#23262a|bar|#c8b088|#e08a3a|menu+lanterns|1|1
Benny & Co.|modern|#4a4a46|#b8ac96|#4a4a46|-|tables|#2a2624|#f0a030||3|1
Dandy|arcade|#232e34|#c8ac84|#1c1a18|-|bistro|#e8dcc8|#e0622a|lanterns|1|1
LHOTEL|arcade|#26282a|{G}|#26282a|dome:#d8604c|lobby|#e8e4dc|#f0c030|hedge+flags|1|1
Cookie Stéfanie|shop|#1f2a30|{W}|#1f2a30|-|bakery|#f0e8dc|#e85a8a|planters+menu|3|1
Vault par Europa|stone|#e8e4da|#c0a67c|#e8e4da|-|shelves|#f0ece4|#1a1a1a||1|0
Sesame * Bistro asiatique|shop|#1a1c1c|{W}|#1a1c1c|flat:#26282a|tables|#4a3428|#e0622a|planters|1|1
SFITA|stone|#4a4c4c|{G}|#4a4c4c|-|desk|#d8d8d4|#2a5a4a||1|1
Bord'elle Boutique Bar and Eat|stone|#3a3e40|{G}|#5a5e60|-|bar|#1c1418|#d8a24a||2|1
Clinique Dentaire du Vieux-Mon|arcade|#2a2a2a|{L}|#2a2a2a|-|desk|#f0f2f0|#2a9ac8||1|0
Clafouti|modern|#1e1e1e|{L}|#1e1e1e|-|bakery|#e8d8bc|#c8303a|menu|3|0
Monarque|shop|#232a2e|{G}|#1a1e20|-|bistro|#8a5a34|#e8c890|menu|2|1
Sonder Penny Lane|shop|#6e2a30|{G}|#17191a|-|lobby|#c8bca8|#e0b060||2|1
Stellina|shop|#232a2e|{G}|#17191a|-|tables|#c86a34|#f0b060|planters+menu|3|1
Pomerleau|modern|#2a2c2e|#8a857b|#2a2c2e|-|desk|#dcdcd8|#d85a2a||2|0
"""
TWIN = {'Mimi & August': None, 'Auberge Alternative du Vieux-Montréal': 'Auberge Alternative du Vieux-M', "Bord'elle Boutique Bar and Eatery": "Bord'elle Boutique Bar and Eat", 'Clinique Dentaire du Vieux-Montreal': 'Clinique Dentaire du Vieux-Mon', 'Perché': None}
RS = {'stone': 'stone', 'seg': 'stone', 'modern': 'glass'}
J = json.load(open(FN)); F = J['fronts']; F = {k: v for k, v in F.items() if v.get('src') != 'photo:four'}; n = 0
for l in READ.strip().splitlines():
    t = l.rsplit('|', 11); assert len(t) == 12, l
    name, k, fr, pi, dc, aw, dp, wc, ac, ex, mu, tr = t
    F[name] = {'k': k, 'fr': fr, 'pi': pi, 'pl': pi if k in ('stone', 'seg', 'arcade') else fr, 'rs': RS.get(k, 'panel'), 'mu': int(mu), 'tr': int(tr), 'dc': dc, 'aw': None if aw == '-' else [aw.split(':')[0]] + aw.split(':')[1].split('/'), 'dp': dp, 'wc': wc, 'ac': ac, 'ex': [e for e in ex.split('+') if e], 'src': 'photo:four'}; n += 1
for a, b in TWIN.items():
    if b: F[a] = dict(F[b])
J['fronts'] = F; json.dump(J, open(FN, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(F), 'fronts in all;', n, 'read off the four streets')
