#!/usr/bin/env python3
"""Rue Saint-Paul in data/storefronts.json: read by eye off the July 2024 street photos (data/raw/mly_stpaul and mly_stpaul_e, private, never in the game).
One line a shop: name | kind | frame | piers | door | awning or - | display | room wall | accent | things by the door | panes | transom.
Shops the photos do not show get a sober front of the same street (black, bottle green, slate, oak on grey stone), never a random bright one.
Usage: python3 data/storefronts_build.py, then python3 data/storefronts_stpaul.py"""
import json, pathlib, hashlib
HERE = pathlib.Path(__file__).resolve().parent; FN = HERE / 'storefronts.json'
G = '#a49e92'; D = '#8a857b'; W = '#c4bdae'; T = '#b9a684'
READ = f"""
Maison Pepin|stone|#17191a|{D}|#17191a|-|crafts|#5a4230|#d8a24a||1|0
S16|stone|#16181a|{G}|#16181a|-|gallery|#ece4d6|#1a1a1a|planters|1|0
Bloom Sushi|modern|#141516|{G}|#141516|-|tables|#4a3a2a|#c9b03a||1|0
Mael Gallery|stone|#cfcdc6|{D}|#cfcdc6|-|gallery|#d8c4a0|#8a5a2c||1|1
Boutique Edition|seg|#1f3328|{G}|#1f3328|-|racks|#e4e0d6|#2a4a8a|planters|2|1
Impact Galerie|stone|#c9c8c2|{D}|#e0ddd2|-|gallery|#3a3a3a|#4a7a4a|planters|1|1
Olive et Gourmando|stone|#15181c|{W}|#15181c|flat:#15181c|bakery|#e8d6b4|#b87a3a|bench|3|0
Buvette Nicole|seg|#16191c|{T}|#16191c|-|bistro|#d8ccb8|#e8e0d0|lanterns|2|0
Centre PHI|seg|#2c3a34|{G}|#2c3a34|-|gallery|#ecebe6|#c8452e||2|1
Les Pyrénées|shop|#d8d2c4|{W}|#6a1f1c|-|tables|#b8926a|#8a2a22|menu|1|0
Barroco|stone|#7a3c1c|{D}|#7a3c1c|-|tables|#5a3a24|#c87a2a|lanterns|3|0
Sia Partners|stone|#1f2c44|{D}|#1f2c44|-|desk|#d8dade|#b89a4a||1|1
Aesop|shop|#16171a|{G}|#16171a|-|salon|#d6cbb4|#b08a4a||1|1
Restaurant Gandhi|stone|#e4e2dc|{W}|#e4e2dc|-|tables|#f0e8dc|#c0392b|planters|2|1
U&I Woman|shop|#1a1b1d|{G}|#1a1b1d|-|racks|#f0ece4|#c8323a||1|0
Option Céramique|shop|#141517|{G}|#141517|-|cafe|#e8e0d0|#c87a4a|menu|2|1
Bloom Galerie D'Art|stone|#dedcd4|{W}|#dedcd4|-|gallery|#eeeae2|#1f6fae|planters|1|1
Espace Langlois|stone|#1b1c1e|{G}|#1b1c1e|-|gallery|#e6ded0|#d8623a||1|1
Naif|stone|#17181a|{G}|#17181a|flat:#16171a|racks|#cfd6da|#c8543a||1|1
Galerie Lenoire|stone|#16262a|{G}|#16262a|-|gallery|#cdd2d0|#b83a6a||1|1
Van Winkle Sandwiches|stone|#17191b|{G}|#8a5a30|-|bakery|#e8dcc4|#e0b030|menu+bench|3|1
Galerie Blanche|stone|#1c1e20|{G}|#1c1e20|-|gallery|#1f2a38|#e0c030|planters|1|1
Boutique U&I|stone|#1a1b1d|{G}|#1a1b1d|-|racks|#e8e4dc|#e0662a||1|1
Fourrures Dubarry|seg|#5c6a7a|{W}|#5c6a7a|-|racks|#6a4a34|#c8323a|planters|2|1
Buvette Pastek|shop|#8a5c30|{G}|#8a5c30|classic:#a5642f|bistro|#e8dcc4|#d86a8a|planters|2|1
Yves Laroche|seg|#1a2128|{W}|#1a2128|-|gallery|#dcdcd8|#d8a02a||1|0
Felix Boutique|shop|#14181a|{G}|#c8b48a|-|racks|#dcd0b8|#b84a2a|planters|2|1
Stash Café|stone|#3a2818|{W}|#4a3018|-|tables|#7a4a2a|#c8902a|lanterns+planters|2|0
Slice + Soda|shop|#1a1c20|{D}|#1a1c20|-|cafe|#d8c0a0|#c8402a|menu|3|1
Marcella|stone|#46543f|{W}|#46543f|-|bistro|#e0d0b0|#d8b060|planters|1|0
Santos|seg|#1e3a2c|{G}|#1e3a2c|-|tables|#e6d8b8|#d8a040|planters+menu|1|1
Le Marquis|stone|#d8d6ce|{W}|#d8d6ce|-|cafe|#2f8a44|#2f8a44||1|1
Máti|arcade|#1a1c1e|{G}|#1a1c1e|-|tables|#c8a478|#d8c49a||1|1
John Fleuvog Chaussures|stone|#4a5258|{G}|#4a5258|-|racks|#8a4a5a|#3aa0b0||1|1
Dépanneur|shop|#1f8a55|{D}|#1f8a55|-|plants|#d8c8a0|#e0b040|planters+menu+lanterns|2|1
Denis Gagnon|stone|#1b2b26|{W}|#1b2b26|-|racks|#26282c|#b8242a||1|1
Le Polisson|stone|#c8641e|{G}|#16181a|-|tables|#3a2a20|#e07a24|planters+menu+lanterns|1|1
EPIK Hotel Montreal|stone|#16181a|{G}|#16181a|-|lobby|#e0c8a0|#c8641e|lanterns+planters|2|1
Petit Hôtel|arcade|#2c3f34|{W}|#2c3f34|-|lobby|#e8e4da|#e0482a|planters|1|1
Les Fourrures Pôle Nord|arcade|#7a4420|{W}|#7a4420|-|racks|#c8a478|#b8242a|menu|2|1
Cortena|seg|#22252a|{G}|#22252a|-|crafts|#c8b698|#c87a3a||1|0
Maison Margan|stone|#2f5a66|{D}|#2f5a66|-|salon|#a86a5a|#d8b85a||1|0
L'Original|seg|#1c1e20|{D}|#1c1e20|-|gallery|#e6e2da|#8a3a2a||1|1
Tommy 2.0|stone|#1c4a34|{W}|#1c4a34|-|cafe|#d8c0a0|#d8902a|planters+menu|1|1
Franklin's|stone|#d8a81e|{G}|#d8a81e|-|bistro|#3a3a34|#d8a81e|planters+menu|2|1
Wolf & Workman|stone|#16181a|{T}|#16181a|-|bar|#4a3020|#d89a3a|planters+lanterns|2|1
Hôtel Nelligan|stone|#141414|{W}|#141414|-|lobby|#4a2c1c|#c8a050|lanterns|2|1
Philémon Bar|seg|#dcd9d0|{T}|#dcd9d0|-|bar|#e4dcc8|#b89a5a|menu|3|1
White Montreal|stone|#17191b|{D}|#17191b|-|jewel|#e8e6e0|#d8b84a||1|1
Mama C|stone|#101214|{G}|#101214|-|tables|#6a2a22|#d8a050|lanterns|1|0
Mignon|stone|#1a1d1c|{D}|#1a1d1c|-|bistro|#6a5a3a|#d8b04a|planters|1|1
Sarah Pacini | Phillipe Dubuc|modern|#17181a|{T}|#17181a|-|racks|#c6d2be|#c8402a||1|0
Delano Design|stone|#1c2024|{D}|#1c2024|-|racks|#e6e6e2|#d05a90||1|0
Feline|stone|#16181c|{D}|#16181c|-|racks|#cfd6dc|#c83a3a||1|1
Galerie Beauchamp|modern|#4a5a60|{G}|#4a5a60|-|gallery|#d8a81c|#c8261e||1|1
Galerie LeRoyer|seg|#5a6a62|{G}|#5a6a62|-|gallery|#e8e4da|#a01a3a||1|1
Le Walk-in|seg|#3a1518|{W}|#3a1518|-|crafts|#e8c890|#3a9a8a|menu|1|1
Corvo x Beauchamp|arcade|#141618|{D}|#141618|-|gallery|#d8dcde|#c81e1e||1|1
GLR45 Underground|arcade|#1a1c1e|{D}|#1a1c1e|-|gallery|#2a2c30|#e0701e||1|1
Le Magasin Général du Vieux-Mo|stone|#343c3a|{G}|#343c3a|-|crafts|#5a3a22|#c8a040|menu|1|1
Le Petit Duck Shoppe|modern|#17191a|{W}|#17191a|-|shelves|#f0c828|#e8d020||1|0
Carre d'artistes|modern|#151618|{W}|#151618|-|gallery|#4a3024|#3a7aa8||1|0
Escondite|stone|#17201e|{W}|#17201e|-|tables|#7a3a2a|#d88a2a|lanterns|3|1
Modavie|stone|#1a1c1c|{G}|#1a1c1c|flat:#16301f|bistro|#6a3a24|#c8902a|menu+planters|1|1
Galerie D'Art Inuit Images Bor|arcade|#6c7690|{W}|#6c7690|-|gallery|#d8dce4|#3a5a8a|menu|1|1
Aviron|arcade|#6c7690|{W}|#6c7690|-|racks|#c8b090|#3a6a5a|menu|1|1
"""
# centre and east (Saint-Laurent to Bonsecours), off the July 2024 photos the owner said yes to on 2026-12-26 (data/raw/mly_stpaul_e, private).
# after the things by the door: what the photos show on the wall (js/shopkit.js dress): garland, vine:<flower colour>, hedge, hung (clothes at the door), flags, globes, clock, ferns
READ_E = f"""
Chez Suzzette Crepes|shop|#1e3a2e|#7a4a3a|#1e3a2e|classic:#dfe0d2/#2f6a58|tables|#e8d8b8|#2f7a5a|menu+lanterns|2|1
L'infâme Tittle Tattle|shop|#d99c96|#dca39c|#e6b6ae|classic:#e0b030/#f0ead0|bar|#5a1f2c|#e0486a|menu|1|0
Souvenirs Neil|shop|#1b1d20|{G}|#1b1d20|-|crafts|#e4d4b0|#c8202a|hung|1|1
The Keg|stone|#16181a|{D}|#16181a|dome:#14151a|tables|#4a2a1c|#c8902a|lanterns+ferns|3|1
Fanabox|shop|#23252a|{G}|#4a1a18|-|racks|#26282c|#d8202a|hung|1|1
Heritage|shop|#2a221c|{G}|#2a1a14|dome:#1e5a3a/#b01e2a|crafts|#8a5a34|#c8902a|planters+ferns|2|1
Vieux-Port Steakhouse|stone|#221516|{D}|#221516|flat:#6a1a24|tables|#5a2420|#c83a4a|lanterns+vine:#b8246a|2|1
Wachiya|stone|#4a4a46|#c2ab84|#3a3a38|flat:#8a7a72|crafts|#d8c8a4|#2a5a9a|planters|1|1
Les Délices de l'Erable|seg|#1c1e1f|#8f877a|#1c1e1f|-|bakery|#f0dcb4|#b8242a|menu|1|1
LÉmpreinte Coopérative|seg|#202426|#978f82|#202426|-|crafts|#c89858|#3a86b0||1|1
Pincette|stone|#2c3436|{D}|#17191a|flat:#cbb68e|bistro|#c8a880|#3a7ac0|planters+menu|1|1
Capisco|stone|#2a463a|#b0683e|#6a4020|slope:#1f3f9a|tables|#e8c88a|#d89a20||2|1
Indiport|seg|#2a2c30|#9a9284|#2a2c30|dome:#c0504a|racks|#dcd0b8|#a8602a||1|1
3 Brasseurs|stone|#20342c|#b09a8e|#20342c|flat:#1f4a3c|bar|#3a2418|#d8a030|planters+menu|1|1
Pangea|shop|#dfe3e8|#d4d9de|#dfe3e8|-|tables|#e8d8c0|#8aa0b8|garland:#e8b8c0|4|1
Solmar|stone|#191c1d|{G}|#191c1d|classic:#16181a|tables|#e0c890|#c8242c|lanterns+flags|2|1
La Sauvagine|stone|#e8e4d8|{G}|#5a3a22|classic:#b8243a|bistro|#6a2420|#c89a4a|lanterns+menu|3|1
Boutique Aladdin|shop|#16181b|{D}|#16181b|-|shelves|#d8c090|#d0243a|hung|1|0
Artisans Canada|shop|#3a3e42|{G}|#d8d6ce|-|racks|#e8dcc8|#d83a8a|hung|1|1
Pub Saint-Paul|stone|#1d1a17|{G}|#4a2c1a|-|bar|#2a1a14|#5a9a5a|vine:#8a5ac0|1|1
Crémerie Saint Paul|shop|#24422a|#2c4a30|#24422a|-|cafe|#f4e4d0|#e88aa8|menu+hedge|2|1
Amber Tresor|stone|#2a2e30|#a39d92|#2a2e30|-|jewel|#2a2014|#d8921c||1|1
Souvenirs Montréal|stone|#1f4654|{G}|#1f4654|-|crafts|#e8d8b4|#c8242c|hung|1|1
Chez Psycho|stone|#234a58|{G}|#1f4654|-|cafe|#d8b890|#c83a2a|menu|1|1
Crêperie Saint-Paul|shop|#1b1b1a|#8c867a|#1b1b1a|-|cafe|#c8a070|#d8c040|menu+vine:#d8c84a|2|1
Qeueus de Castor|stone|#26201c|#b8b2a2|#26201c|-|bakery|#8a2a1c|#d8202a|garland:#f2f0e6|1|1
Artisans Quebecoise|stone|#e9e5da|#8a7a66|#e9e5da|-|crafts|#e8d8b8|#b8242a|hung|3|1
Montreal Kebab|seg|#4a3024|#c0b8a8|#4a3024|-|tables|#e0b878|#c84a2a|menu+flags|1|1
La Maison du Patriote|stone|#e4e0d4|#a08a70|#e4e0d4|-|shelves|#c8d4e4|#1f4fa8|flags|3|1
Boutique Ali Baba|shop|#2c3a3a|#33423f|#2c3a3a|-|crafts|#d8b080|#d87a2a|flags+planters|3|1
Crêperie St-Paul|shop|#1f3a8a|#8e4a34|#a8242a|-|cafe|#e8c890|#e0b030|menu+lanterns|1|1
Montreal Poutine|shop|#22322e|#2a3a36|#1a2422|-|tables|#d8a868|#38b070|flags+garland:#f0efe8|3|1
Boutique Nanak|stone|#18191c|#b3a58f|#6a3a20|classic:#17181b|racks|#d8dce0|#3a78c0|menu|1|1
Sabrosa|stone|#dcd8cc|#8a8474|#5a3a22|flat:#1e3f7a|tables|#e8c078|#d84a2a||4|1
Paradiso|stone|#3f5558|{W}|#3f5558|flat:#b81e26|tables|#e8c890|#b81e26|menu+lanterns|2|1
Dulce|shop|#d79aa8|{G}|#e0a8b4|flat:#e0bc3c|cafe|#f4dcd8|#e88a9a|planters|2|1
Souvenirs Place Jacques Cartie|stone|#1f1d1d|#8c867a|#1f1d1d|slope:#2c2626|crafts|#e0c8a0|#c8202a|hung|2|1
Le Sénateur|shop|#3a2622|{G}|#3a2622|flat:#c21f2c|tables|#e8d0a8|#c21f2c|planters+menu|3|1
Yumi Burger|stone|#1c1d20|{W}|#1c1d20|flat:#1a1b1e|tables|#d8a868|#e02a2a|menu|2|0
Hamada|stone|#242428|{G}|#1a1a1c|dome:#1c1c1f|salon|#d8ccc0|#c84a6a|lanterns|1|1
L'Usine de Spaghetti du Vieux-|stone|#1c3a3e|{D}|#1c3a3e|-|tables|#7a3a2a|#d8902a|clock+globes+menu|3|0
Imperial Tattoo|stone|#e4ddcc|{G}|#e4ddcc|-|salon|#2a2a30|#c8283a||1|1
Hotel Rasco|shop|#7c7468|#8a8276|#7c7468|-|lobby|#d8c8a8|#6a4a8a||2|1
Galerie du Souvenirs|modern|#20242c|#d8d5cc|#20242c|-|crafts|#e8d8b0|#2a6ac8|hung|2|1
Kwizinn|seg|#3a4446|{G}|#3a4446|-|tables|#d8a878|#2aa088|menu|1|1
Maison Saint Paul|stone|#2c3a36|{D}|#ded9cc|-|tables|#c8b088|#4a8a5a|planters+ferns|1|1
Auberge Alt Hostel|stone|#e6e1d6|{D}|#b3282a|-|lobby|#e0c898|#b3282a|menu|2|1
Design Zola|seg|#ece8de|#98928a|#ece8de|-|shelves|#e8dcd0|#c83a5a|planters+menu|2|1
Galerie Peter W. Hart|seg|#e2ded4|#98928a|#e2ded4|-|gallery|#dce4ec|#e8c01c|planters|1|1
Café Des Arts|stone|#e8e2d0|#c0bcb0|#e8e2d0|-|cafe|#e0d0b0|#3a6ab0|lanterns|3|1
Durga Souvenirs|stone|#2a2a2c|{D}|#2a2a2c|-|shelves|#d89a5a|#8a2aa0|hung+planters|1|1
Galerie Kezia|stone|#6a1f26|{G}|#6a1f26|-|gallery|#e8e0d4|#8a2a34||4|1
Biblio-libre@Maison Joseph Vin|stone|#e6e1d6|#8c8272|#6a1f26|-|books|#d8c8a8|#4a6a8a||4|1
"""
TWIN = {'Le Magasin Général du Vieux-Montréal': 'Le Magasin Général du Vieux-Mo', 'Galerie Le Royer': 'Galerie LeRoyer', 'PHI': 'Centre PHI', 'Espace Pepin': 'Maison Pepin', "Galerie D'Art Inuit Images Boréales": "Galerie D'Art Inuit Images Bor"}
# on the map or in the city's list, not readable in the photos: name|trade|display
QUIET = """La Récréation|resto|tables;NUYU Laser|care|salon;HSM|shop|shelves;Michel Brisson|shop|racks;Nelli Cafe + Vin Nature|resto|wine;Design Studios|shop|desk;Osteria Venti|resto|tables;New Flesh Labs|care|salon
Le Butterfly|resto|bistro;Marché de la Villette|shop|bakery;Restaurant Bocata|resto|wine;OPC Galerie et café|resto|cafe;Vallée art contemporain|gallery|gallery;Chrome Design|shop|jewel;Suspension Point|shop|crafts;Le Bourlingueur|resto|bistro
Hinda A boutique|shop|racks;Café Van Houtte|cafe|cafe;Roland Dubuc Joallier|shop|jewel;Maktaba|shop|books;Miracle - Bar de Noël|bar|bar;Restaurant Méchant Boeuf|resto|bar;Balboa Pizzeria|resto|bakery;Negroni Room|bar|bar
Maison Local|shop|shelves;Cri Communication Inc.|gallery|desk;Bateau-Mouche Souper Croisière|resto|desk;Iris galerie|shop|gallery;Galerie Saint-Paul|gallery|gallery;Galerie Pangée|gallery|gallery;Knoll North American Corp|shop|lobby
Za communication d'influence|shop|desk;Métiers d'art du Québec|shop|crafts;Corner Appartements|hotel|lobby;L'Atelier|care|salon""".replace('\n', ';')
def h(s, k): return int(hashlib.md5((s + '|' + k).encode()).hexdigest()[:8], 16) / 2 ** 32
def pick(s, k, a): return a[int(h(s, k) * len(a))]
RS = {'stone': 'stone', 'seg': 'stone', 'modern': 'glass'}
J = json.load(open(FN)); F = J['fronts']; F = {k: v for k, v in F.items() if v.get('src') not in ('photo:stpaul', 'design:stpaul')}; n = [0, 0]
def put(name, k, fr, pi, dc, aw, dp, wc, ac, ex, mu, tr, src):
    A = None if aw == '-' else [aw.split(':')[0]] + aw.split(':')[1].split('/')
    F[name] = {'k': k, 'fr': fr, 'pi': pi, 'pl': pi if k in ('stone', 'seg', 'arcade') else fr, 'rs': RS.get(k, 'panel'), 'mu': int(mu), 'tr': int(tr), 'dc': dc, 'aw': A, 'dp': dp, 'wc': wc, 'ac': ac, 'ex': [e for e in ex.split('+') if e and e != 'bench'], 'src': src}
for l in READ.strip().splitlines():
    t = l.rsplit('|', 11); assert len(t) == 12, l; put(*t, 'photo:stpaul'); n[0] += 1
for l in READ_E.strip().splitlines():
    t = l.rsplit('|', 11); assert len(t) == 12, l; put(*t, 'photo:stpaul'); n[0] += 1
for a, b in TWIN.items(): F[a] = dict(F[b]); n[0] += 1
WALLS = {'tables': ['#d8c4a0', '#7a3a2a', '#c8a880'], 'bistro': ['#e8d8b8', '#5a2a1e'], 'cafe': ['#f0e4cc', '#c8d8c8'], 'bakery': ['#f0e0c0', '#e8d0a8'], 'bar': ['#2a1a14', '#3a1a1a', '#1a1a22'], 'lobby': ['#e0d0b0', '#c8b890']}
last = None
for q in QUIET.split(';'):
    name, cat, dp = q.split('|'); fr = pick(name, 'fr', ['#16181a', '#1f3328', '#22303a', '#7a4a26', '#1a1c20', '#2c2622', '#3a4640', '#5a2420']); k = pick(name, 'k', ['stone', 'stone', 'seg', 'shop', 'arcade', 'modern'])
    if (fr, k) == last: k = 'seg' if k == 'stone' else 'stone'
    last = (fr, k); put(name, k, fr, pick(name, 'pi', [G, D, W, T]), pick(name, 'dc', [fr, fr, '#6a4224', '#16181a']), 'flat:' + pick(name, 'aw', ['#16301f', '#3a1a1c', '#1c2430', '#16171a']) if cat in ('resto', 'cafe') and h(name, 'a') < 0.35 else '-', dp,
        pick(name, 'wc', WALLS.get(dp, ['#ece6da', '#e0dcd4', '#d8ccb8'])), pick(name, 'ac', ['#c84a3a', '#3a7a5a', '#c8a040', '#4a6aa8', '#a84a7a', '#e09040']), pick(name, 'ex', ['', 'planters', 'menu', 'lanterns']), 1 + int(h(name, 'mu') * 3), int(h(name, 'tr') < 0.7), 'design:stpaul'); n[1] += 1
# the owner's yes of 2026-12-25: four offices nobody could look into are workshops with a story in one wide window each (invented names, js/stpstories.js)
for t in ["Le Pantin Rouge|shop|#8a1f1c|{D}|#6a1614|-|crafts|#e8dcc6|#c89a3c||1|1", "L'Heure Lente|shop|#1f3328|{G}|#16241c|-|shelves|#d8c8a4|#b8893a|lanterns|1|1",
          "Chapeau Vapeur|shop|#24405e|{D}|#1a2e46|flat:#24405e|shelves|#e6cfc0|#d8b04a|planters|1|1", "Le Pinceau Doré|shop|#17191a|{G}|#17191a|-|crafts|#e8dcc6|#e8b84a|menu|1|1"]:
    t = t.replace('{D}', D).replace('{G}', G).split('|'); put(*t, 'design:stpaul'); n[1] += 1
J['fronts'] = F; json.dump(J, open(FN, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(F), 'fronts in all; read off photos', n[0], '| designed', n[1])
