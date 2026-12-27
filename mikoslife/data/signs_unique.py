#!/usr/bin/env python3
"""One sign of its own for every business in the Old Port, the piers and the Cité Multimédia (the owner, 2026-10-26: "the actual
logo of each place ... NO DUPLICATE ICONS OR FONT STYLES"). Writes data/signs_unique.json, merged by data/signs_build.py.

For each business (or each group of fronts that are one business, GROUPS below):
  lo  its real logo, assets/logos/<slug>.svg|png (downloaded from its own website or Wikimedia Commons, see assets/logos/SOURCES.json),
      lm 'full' (a wordmark: the logo is the sign) or 'mark' (a symbol: the logo beside the words), lk how it is lit
      (cut, mono, tube: data/logo_analyze.py, which also gives the brand colours used for c / c2)
  mk  when no logo could be found: a mark designed from its name and trade, drawn by js/neonicons.js markPath():
      s frame shape, g trade glyph (or none), m monogram (drawn in the sign's own font), o ornament. No two the same.
  gf  its own Google Font: [family, weight, italic, case ('u' upper, '' as written), letter-spacing (em)]. No family is used twice,
      and none of the ~50 families the rest of the town shares (js/bizsigns.js FT) is used.
Usage: python3 data/signs_unique.py   (then python3 data/signs_build.py)
       python3 data/signs_unique.py add   keeps every design there is, and designs only the names that have none (2026-12-25)"""
import json, math, os, re, sys, hashlib, unicodedata, colorsys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')

def H(s, k=''): return int(hashlib.md5((s + '|' + k).encode()).hexdigest()[:8], 16) / 0xffffffff
def deacc(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')
def slug(s): return re.sub(r'[^a-z0-9]+', '-', deacc(s.lower())).strip('-')[:48]

# ---------------------------------------------------------------- the area: Old Montréal + Old Port (world.js OLDTOWN) and the Cité Multimédia
OLDTOWN = [[-393,319],[-293,368],[-231,400],[-102,463],[-3,510],[132,576],[291,648],[440,560],[800,-100],[1000,-600],[900,-980],[800,-915],[700,-870],[600,-790],[511,-717],[482,-727],[436,-741],[386,-758],[318,-787],[259,-816],[217,-833],[193,-771],[168,-711],[134,-622],[120,-586],[87,-522],[58,-468],[22,-398],[-18,-319],[-52,-253],[-111,-155],[-159,-70],[-233,52],[-294,155],[-360,263]]
CITE_MM = [[-393,319],[-293,368],[-231,400],[-102,463],[-3,510],[132,576],[291,648],[330,700],[250,790],[-60,790],[-420,640],[-420,330]]  # south-west of rue McGill to rue Ottawa
def pip(P, x, z):
    ins = False; j = len(P) - 1
    for i in range(len(P)):
        xi, zi = P[i]; xj, zj = P[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: ins = not ins
        j = i
    return ins
def in_scope(x, z): return pip(OLDTOWN, x, z) or pip(CITE_MM, x, z)

# ---------------------------------------------------------------- fronts that are one business (one design between them)
GROUPS = [
    ['Accueil Bonneau', 'Accueil Bonneau Inc', 'Biblio-libre@accueil Bonneau'],
    ['Souvenir du Québec', 'Souvenir du Quebec'], ['Souvenirs Place Jacques Cartier', 'Souvenirs Place Jacques Cartie'],
    ["L'Usine de Spaghetti du Vieux-Montréal", "L'Usine de Spaghetti du Vieux-"],
    ['Pointe-à-Callière', 'Montreal Museum of Archaeology and History', 'Pointe-à-Callière: Pavillon de', "Pointe-à-Callière: Pavillon de l'Ancienne-Douane",
     'Boutique du Musée Pointe-à-Callière', 'Station de pompage Youville', 'Musée du marché Sainte-Anne et du parlement de la province du Canada', 'Musée du marché Sainte-Anne et'],
    ['Dépanneur du Fiacre', 'Dépanneur du fiacre'], ['Queues de Castor Vieux Montréal', 'Qeueus de Castor'], ["L'Empreinte Coopérative", 'LÉmpreinte Coopérative'],
    ['Maison Vieux-Montréal', 'Marche Vieux Montreal'], ["Galerie D'Art Inuit Images Boréales", "Galerie D'Art Inuit Images Bor"],
    ["Bord'elle Boutique Bar and Eatery", "Bord'elle Boutique Bar and Eat"], ['Clinique Dentaire du Vieux-Montreal', 'Clinique Dentaire du Vieux-Mon'],
    ['Prévost notaires inc.', 'Prévost notaires inc'], ['Le Passe Compose', 'Le Passé Composé'], ['Bistro-Brasserie Les Soeurs Grises', 'Bistro-Brasserie Les Soeurs Gr'],
    ['Belgard Barberclub', 'Belgard - Barbershop'], ['The Keg', 'Keg Restaurants Ltd'], ["Domino's Pizza", "Domino's"], ['U67', 'U67mtl'],
    ['PETERwHART Gallery', 'Galerie Peter W. Hart'], ['SUCCURSALE PRINCIPALE DE MONTRÉAL', 'Bank of Montreal Museum'], ['Wilson & Lafleur', 'Librarie Wilson & Lafleur'], ['419 Resto Bar', 'Terrasse 419'],
    ['Le Magasin Général du Vieux-Montréal', 'Le Magasin Général du Vieux-Mo'], ['Galerie LeRoyer', 'Galerie Le Royer'], ['Centre PHI', 'PHI'], ['Maison Pepin', 'Espace Pepin'], ['Boutique U&I', 'U&I Woman'],
    ['Boutique Nanuk', 'Boutique Nanak'], ['Crêperie Saint-Paul', 'Crêperie St-Paul'],
]

# ---------------------------------------------------------------- the trade (as in signs_build.py) and what goes with it
KIND = [
    (r'pizz', 'pizza'), (r'burger|smash', 'burger'), (r'sushi|omakase|japonais|izakaya', 'sushi'), (r'ramen|nouille|noodle|pho\b|phở|dumpling|bao|dim sum', 'noodle'),
    (r'taco|burrito|mexic|cantina|catrina|amigos', 'taco'), (r'poutine|frites|chips', 'fries'), (r'hot ?dog|sausage', 'hotdog'), (r'steak|boucherie|grill|wagyu|boeuf', 'steak'),
    (r'crêpe|crepe|gaufre|churro', 'crepe'), (r'boulang|pain|bakery|pâtisserie|patisserie|croissant|muffin|cookie', 'bakery'),
    (r'gelat|glace|crémerie|cremerie|crème|creme|yogurt|cone\b|laitier', 'icecream'),
    (r'thé|tea|boba|bubble', 'tea'), (r'café|cafe|coffee|espresso|torréf|java', 'cafe'), (r'vin\b|vino|wine|cave|champagn', 'wine'),
    (r'pub|taverne|brasserie|brewskey|brasseur|taproom|beer|bière', 'pub'), (r'cocktail|bar\b|lounge|speakeasy|absinthe|club|disco|rhum', 'bar'),
    (r'shawarma|kebab|souvlaki|pita|falafel|libanais|marrakech|couscous|méditerran|mediterran|grec|arahova', 'mideast'),
    (r'india|indienne|tandoor|curry|basha', 'indian'), (r'chin|cantonais|sichuan|dragon|asiatique|tao', 'chinese'),
    (r'trattoria|pasta|spaghetti|italien|osteria|ristorante|giorgio|cibo|capisco|graziella|modena|stellina|jacopo|pizzaiolle', 'italian'),
    (r'dépanneur|depanneur|marché|marche|épicerie|epicerie|grab & go|conteneur', 'dep'),
    (r'pharmac|clinique|clinic|dentaire|médical|medical|polyclinique|orl|santé|sante|skn|oligo|otoplus|locum', 'clinic'),
    (r'coiff|barber|barbier|salon|hair|tube\b', 'hair'), (r'ongle|nail|spa\b|esthét|esthet|massage|beauté|beaute|brows|dermat|blome|pure', 'spa'),
    (r'tattoo|tatou', 'tattoo'), (r'optique|lunette', 'optic'), (r'bijou|jewel|joaill|murano|amber|tresor', 'jewel'),
    (r'souvenir|cadeau|gift|artisan|maple|érable|canad|aladdin|ali baba|nanuk|nanak|indiport|kiosque', 'souvenir'),
    (r'musée|musee|museum|centre d.histoire|historique|nhs|pointe-à-call|château|chateau ramezay|patriote|sciences|illusion', 'museum'),
    (r'galerie|gallery|art\b|d\.d\.art|verre|design|guilde|massivart|foundry|fonderie|dhc', 'gallery'),
    (r'hôtel|hotel|auberge|hostel|inn\b|suites|sonder|lhotel|place royal|rasco|uville|epik|hygie|westin|st-james|pierre du calvet|calvet|rozenhaus', 'hotel'),
    (r'théâtre|theatre|théatre|scena|cabaret|danse|comedy|salle|balcon', 'theatre'), (r'musique|music|sonolux', 'music'),
    (r'photo|camera|leica|camtec', 'camera'), (r'libr|book|biblio', 'book'), (r'vélo|velo|bike|roule|ski\b', 'bike'),
    (r'voyage|tour|travel|vacance|navire|bateau|croisi|prometour', 'travel'),
    (r'fleur|flower', 'flower'), (r'chaussure|shoe|moc', 'shoe'),
    (r'mode|vêtement|vetement|boutique|friperie|lingerie|chapeau|coton|jusst|style|wear|g-star|orvis|jaf|nubra|earth', 'fashion'),
    (r'meuble|mobilier|furniture|décor|decor|bonaldo|cosentino|lambert|cime|artopex', 'furniture'),
    (r'avocat|notaire|cpa|légal|legal|law|ingénieur|ingenieur|architect|conseil|groupe|inc\.?$|ltée|s\.e\.n|sencrl|management|consult|associ|navigation|shipping|ministère|hydro', 'office'),
    (r'immobilier|immo|hypoth|realty|re/max|century', 'realestate'), (r'phone|cellul|electron|digital|tech|web|systems|microsys|cinesite|pixcom|media|ctrl|workjam|symplify|sogelco|tv5|archidata|reprocom|imprimerie', 'tech'),
    (r'sqdc|cbd', 'vape'), (r'chocolat|chat-colate|candy|bonbon|sucre|délices|delices|dulce|cacao|leonidas|puffs', 'sweet'),
    (r'gym|fitness|yoga|pole', 'gym'), (r'nettoyeur|cleaner', 'cleaner'), (r'jeu|game|arcade|escape|labyrinthe|ludo|pool\b|quilles', 'games'),
    (r'bank|banque|caisse|desjardins|cibc|scotia|bmo|rbc|abm|atm', 'bank'),
]
CAT_KIND = {'resto': 'resto', 'cafe': 'cafe', 'bar': 'bar', 'hotel': 'hotel', 'gallery': 'gallery', 'care': 'clinic', 'office': 'office', 'shop': 'shop'}
def kind_of(name, cat):
    n = name.lower()
    for rx, k in KIND:
        if re.search(rx, n): return k
    return CAT_KIND.get(cat, 'shop')

# kind: (lettering styles in order of preference, trade glyphs for a designed mark, tube colours)
S_SCRIPT, S_SERIF, S_SLAB, S_SANS, S_COND, S_DISP, S_MONO, S_THIN = 'script', 'serif', 'slab', 'sans', 'cond', 'display', 'mono', 'thin'
TRADE = {
    'pizza': ([S_SCRIPT, S_DISP, S_SLAB], ['pizza', 'chef', 'sprig', 'cheese', 'fork'], ['#ff3a2a', '#ff7a1a', '#3ad06a', '#ffd23f']),
    'burger': ([S_DISP, S_COND, S_SLAB], ['burger', 'fries', 'star', 'bolt', 'chili'], ['#ff3a2a', '#ffd23f', '#ff7a1a', '#3ab0ff']),
    'sushi': ([S_SANS, S_SERIF, S_THIN], ['sushi', 'fish', 'wave', 'sun', 'lantern'], ['#ff3a4a', '#f4f4ff', '#3ab0ff', '#ffb0c8']),
    'noodle': ([S_SANS, S_DISP, S_SERIF], ['noodle', 'lantern', 'teapot', 'chili'], ['#ff3a2a', '#ffd23f', '#3ad06a', '#ff8a3a']),
    'taco': ([S_DISP, S_SCRIPT, S_SLAB], ['taco', 'chili', 'sun', 'star', 'flower'], ['#ff3a6a', '#3ad06a', '#ffd23f', '#ff7a1a', '#3ab0ff']),
    'fries': ([S_DISP, S_SCRIPT, S_SLAB], ['fries', 'hotdog', 'burger', 'star'], ['#ffd23f', '#ff3a2a', '#3ab0ff']),
    'hotdog': ([S_DISP, S_SCRIPT], ['hotdog', 'fries', 'star'], ['#ff3a2a', '#ffd23f', '#ff7ab0']),
    'steak': ([S_SERIF, S_SLAB, S_DISP], ['fork', 'chef', 'star', 'crown', 'fleur', 'anchor'], ['#ff3a2a', '#ffb050', '#f4e2b0']),
    'crepe': ([S_SCRIPT, S_SERIF], ['egg', 'heart', 'fleur', 'croissant', 'sun'], ['#ffd27a', '#ff7ab0', '#3ab0ff']),
    'bakery': ([S_SCRIPT, S_SERIF, S_SLAB], ['croissant', 'bread', 'cake', 'fleur', 'bagel', 'donut'], ['#ffd27a', '#ffb050', '#f4f0e0', '#ff9ab0']),
    'icecream': ([S_SCRIPT, S_DISP], ['cone', 'heart', 'star', 'sun'], ['#ff7ab0', '#7ae8ff', '#ffd23f', '#b07aff']),
    'tea': ([S_SANS, S_SCRIPT, S_DISP], ['boba', 'teapot', 'leaf2', 'flower'], ['#3ad06a', '#ff7ab0', '#ffd23f', '#7ae8ff']),
    'cafe': ([S_SCRIPT, S_SERIF, S_SANS, S_DISP], ['cup', 'bean', 'croissant', 'moon', 'heart', 'teapot', 'sun', 'book'], ['#ffb050', '#ffd27a', '#f4f0e0', '#ff8a5a', '#7ae8ff', '#ff7ab0']),
    'wine': ([S_SCRIPT, S_SERIF], ['wine', 'grapes', 'bottle', 'sprig', 'cheese'], ['#ff3a6a', '#d07aff', '#ffd27a', '#f4f0e0']),
    'pub': ([S_DISP, S_SLAB, S_SERIF], ['beer', 'crown', 'anchor', 'star', 'lion', 'shield'], ['#ffb040', '#ff3a2a', '#3ad06a', '#ffd27a']),
    'bar': ([S_SCRIPT, S_DISP, S_THIN], ['cocktail', 'moon', 'star', 'heart', 'bottle', 'music', 'diamond', 'lips'], ['#ff4ad8', '#b967ff', '#4ae8ff', '#ff3a6a', '#3aff9a', '#ffd23f']),
    'mideast': ([S_SERIF, S_DISP, S_SANS], ['sun', 'star', 'moon', 'sprig', 'lantern'], ['#ffd23f', '#ff7a1a', '#3ad06a', '#ff3a2a']),
    'indian': ([S_SERIF, S_DISP], ['lotus', 'sun', 'star', 'candle'], ['#ff8a1a', '#ffd23f', '#ff3a8a']),
    'chinese': ([S_SERIF, S_SANS, S_DISP], ['lantern', 'noodle', 'teapot', 'star', 'wave'], ['#ff2a2a', '#ffd23f', '#3ad06a']),
    'italian': ([S_SCRIPT, S_SERIF], ['sprig', 'wine', 'pizza', 'fork', 'star', 'grapes', 'cheese'], ['#3ad06a', '#ff3a2a', '#f4f0e0', '#ffd27a']),
    'resto': ([S_SERIF, S_SCRIPT, S_SANS, S_DISP, S_SLAB], ['fork', 'chef', 'star', 'sprig', 'heart', 'sun', 'fish', 'wine', 'leaf', 'anchor', 'bell'], ['#ff4030', '#ffd27a', '#3ad06a', '#ff7ab0', '#7ae8ff', '#ffb050']),
    'dep': ([S_SANS, S_COND, S_DISP], ['cart', 'bottle', 'star', 'bag'], ['#3ab0ff', '#ff3a2a', '#ffd23f', '#3ad06a']),
    'clinic': ([S_SANS, S_THIN], ['cross', 'heartbeat', 'tooth', 'pill', 'eye', 'leaf2'], ['#3ad06a', '#3ab0ff', '#5af0c0', '#f4f4ff']),
    'hair': ([S_SCRIPT, S_SERIF, S_DISP, S_THIN], ['scissors', 'star', 'heart', 'lips', 'diamond'], ['#ff7ab0', '#f4f4ff', '#3ab0ff', '#ffd27a', '#b07aff']),
    'spa': ([S_THIN, S_SCRIPT, S_SERIF], ['lotus', 'flower', 'heart', 'diamond', 'leaf2', 'lips', 'eye'], ['#ff9ad0', '#b07aff', '#7ae8ff', '#f4f0e0']),
    'tattoo': ([S_DISP, S_SCRIPT], ['heart', 'star', 'anchor', 'diamond', 'eye'], ['#ff3a3a', '#3aff9a', '#ffd23f', '#4ae8ff']),
    'optic': ([S_THIN, S_SANS], ['glasses', 'eye'], ['#3ab0ff', '#f4f4ff', '#ffd27a']),
    'jewel': ([S_SERIF, S_SCRIPT, S_THIN], ['diamond', 'ring', 'crown', 'star', 'heart'], ['#ffd27a', '#f4f4ff', '#7ae8ff', '#ff9ad0']),
    'souvenir': ([S_DISP, S_SANS, S_SCRIPT, S_SERIF], ['leaf', 'fleur', 'star', 'heart', 'gift', 'globe', 'anchor', 'tag'], ['#ff2a2a', '#3a8cff', '#ffd23f', '#f4f4ff']),
    'gallery': ([S_THIN, S_SERIF, S_SANS, S_DISP], ['frame', 'palette', 'brush', 'star', 'eye', 'diamond'], ['#f4f4ff', '#ffd27a', '#7ae8ff', '#ff9ad0']),
    'museum': ([S_SERIF, S_THIN], ['bank', 'star', 'fleur', 'key', 'clock', 'anchor', 'crown'], ['#f4e2b0', '#f4f4ff', '#ffd27a']),
    'hotel': ([S_SERIF, S_THIN, S_SCRIPT, S_DISP], ['bed', 'bell', 'crown', 'key2', 'star', 'moon', 'key', 'fleur'], ['#ffd890', '#f4e2b0', '#f4f4ff', '#7ae8ff', '#ff7ab0']),
    'theatre': ([S_DISP, S_COND, S_SERIF], ['masks', 'star', 'ticket', 'film', 'music'], ['#ffd27a', '#ff3a6a', '#b07aff', '#4ae8ff']),
    'music': ([S_DISP, S_SCRIPT], ['music', 'guitar', 'star'], ['#ff3a6a', '#4ae8ff', '#ffd23f']),
    'camera': ([S_SANS, S_DISP], ['camera', 'film', 'eye'], ['#f4f4ff', '#ff3a3a', '#ffd23f']),
    'book': ([S_SERIF, S_SCRIPT], ['book', 'star', 'key'], ['#ffd27a', '#f4f0e0', '#7ae8ff']),
    'bike': ([S_SANS, S_DISP], ['bike', 'star', 'wave', 'sun'], ['#3ad06a', '#ffd23f', '#3ab0ff']),
    'travel': ([S_SANS, S_SCRIPT, S_DISP], ['plane', 'globe', 'sun', 'anchor', 'wave'], ['#3ab0ff', '#ffd23f', '#ff7a1a']),
    'flower': ([S_SCRIPT, S_SERIF], ['flower', 'heart', 'leaf2'], ['#ff7ab0', '#3ad06a', '#ffd27a']),
    'shoe': ([S_SERIF, S_THIN, S_SCRIPT], ['heel', 'star', 'leaf'], ['#ff7ab0', '#f4f4ff', '#ffd27a']),
    'fashion': ([S_SERIF, S_THIN, S_SANS, S_DISP, S_SCRIPT], ['hanger', 'dress', 'bag', 'star', 'heart', 'diamond', 'tag', 'lips'], ['#f4f4ff', '#ff7ab0', '#ffd27a', '#7ae8ff', '#b07aff']),
    'furniture': ([S_THIN, S_SANS, S_SERIF], ['house', 'bed', 'star', 'frame', 'clock'], ['#f4f4ff', '#ffd27a', '#7ae8ff']),
    'office': ([S_SERIF, S_SANS, S_THIN], ['office', 'briefcase', 'key', 'globe', 'bank', 'shield', 'anchor', 'clock'], ['#f4f0e0', '#ffd27a', '#9ad0ff']),
    'realestate': ([S_SANS, S_SERIF], ['house', 'key2', 'key'], ['#3ab0ff', '#ff3a3a', '#ffd27a']),
    'tech': ([S_MONO, S_SANS, S_THIN, S_DISP], ['laptop', 'phone', 'bolt', 'globe', 'film', 'camera'], ['#4ae8ff', '#9ad0ff', '#3aff9a', '#f4f4ff']),
    'vape': ([S_DISP, S_SANS], ['leaf2', 'bolt', 'moon'], ['#3aff9a', '#b07aff', '#4ae8ff']),
    'sweet': ([S_SCRIPT, S_DISP], ['heart', 'cake', 'star', 'gift', 'donut'], ['#ff7ab0', '#ffd27a', '#b07aff', '#ff8a3a']),
    'gym': ([S_COND, S_DISP], ['dumbbell', 'star', 'bolt', 'heartbeat'], ['#ff3a6a', '#4ae8ff', '#ffd23f']),
    'cleaner': ([S_SANS, S_SCRIPT], ['hanger', 'star', 'wave'], ['#3ab0ff', '#f4f4ff']),
    'games': ([S_DISP, S_MONO], ['controller', 'star', 'bolt', 'key'], ['#4ae8ff', '#ff4ad8', '#3aff9a', '#ffd23f']),
    'bank': ([S_SANS, S_SERIF], ['bank', 'shield', 'key'], ['#3ab0ff', '#3ad06a', '#ffd27a']),
    'shop': ([S_SANS, S_SERIF, S_DISP, S_SCRIPT, S_THIN], ['bag', 'star', 'heart', 'tag', 'gift', 'diamond', 'globe', 'leaf'], ['#4ae0ff', '#ffd23f', '#ff7ab0', '#9aff6a', '#f4f4ff', '#ffb060', '#b07aff']),
}
# the lettering read off the street photo (signs_vision.json f) points to a style
PHOTO_STYLE = {'script': S_SCRIPT, 'tube': S_SCRIPT, 'yellowtail': S_SCRIPT, 'vibes': S_SCRIPT, 'brush': S_SCRIPT, 'lobster': S_SCRIPT, 'satisfy': S_SCRIPT, 'cookie': S_SCRIPT,
               'damion': S_SCRIPT, 'courgette': S_SCRIPT, 'neonder': S_SCRIPT, 'caveat': S_SCRIPT, 'hand': S_SCRIPT,
               'serif': S_SERIF, 'serifi': S_SERIF, 'dserif': S_SERIF, 'didone': S_SERIF, 'roman': S_SERIF, 'copper': S_SERIF, 'type': S_SLAB, 'slab': S_SLAB, 'rye': S_SLAB,
               'frak': S_DISP, 'deco': S_DISP, 'lime': S_DISP, 'neon': S_DISP, 'tilt': S_DISP, 'bungee': S_DISP, 'stencil': S_DISP, 'shrik': S_DISP,
               'sans': S_SANS, 'sansb': S_SANS, 'black': S_SANS, 'arialb': S_SANS, 'helv': S_SANS, 'avenir': S_SANS, 'gill': S_SANS, 'futura': S_SANS, 'josefin': S_SANS,
               'quick': S_SANS, 'round': S_SANS, 'geo': S_SANS, 'thin': S_THIN, 'cond': S_COND, 'oswald': S_COND, 'impact': S_COND, 'mono': S_MONO, 'pixel': S_MONO}
# the families the rest of town already uses (bizsigns.js GF / FT and system faces): never given to one of these signs
TAKEN = {'Pacifico', 'Sacramento', 'Yellowtail', 'Great Vibes', 'Kaushan Script', 'Lobster', 'Monoton', 'Tilt Neon', 'Bebas Neue', 'Oswald', 'Abril Fatface', 'Playfair Display',
         'DM Serif Display', 'Cinzel', 'Alfa Slab One', 'Righteous', 'Bungee', 'UnifrakturMaguntia', 'Rye', 'Special Elite', 'Poiret One', 'Limelight', 'Permanent Marker', 'Caveat',
         'Satisfy', 'Montserrat', 'Archivo Black', 'Raleway', 'Shrikhand', 'Cookie', 'Neonderthaw', 'Damion', 'Comfortaa', 'Black Ops One', 'Courgette', 'Quicksand',
         'Josefin Sans', 'JetBrains Mono', 'VT323', 'Fraunces'}  # (Fraunces: the game's own UI face)

# ---------------------------------------------------------------- Google Fonts, sorted into pools
# hairline copperplate scripts and the like: lovely in print, unreadable as a lit sign across the street
ILLEGIBLE = {'Monsieur La Doulaise', 'Mrs Saint Delafield', 'Miss Fajardose', 'Herr Von Muellerhoff', 'Mrs Sheppards', 'Dr Sugiyama', 'Mr Bedfort', 'Ruthie', 'Qwigley',
             'Lovers Quarrel', 'Bilbo', 'Bilbo Swash Caps', 'Princess Sofia', 'Rouge Script', 'Meddon', 'Babylonica', 'Ephesis', 'Ingrid Darling', 'Inspiration', 'Puppies Play',
             'Waterfall', 'Corinthia', 'Moon Dance', 'Send Flowers', 'Splash', 'WindSong', 'Updock', 'Vujahday Script', 'Beau Rivage', 'Birthstone Bounce', 'Grey Qo', 'Island Moments',
             'Love Light', 'Lovers Quarrel', 'Ole', 'Licorice', 'Sassy Frass', 'Tapestry', 'Twinkle Star', 'Water Brush', 'Comforter', 'Comforter Brush', 'Hurricane', 'Imperial Script',
             'Mea Culpa', 'My Soul', 'Explora', 'Fuggles', 'Gwendolyn', 'Langar', 'Neonderthaw', 'Ballet', 'Kolker Brush', 'Estonia', 'Cherish', 'Allison', 'Romanesco', 'Whisper',
             'Mr Dafoe', 'Monte Carlo', 'Lavishly Yours', 'Passions Conflict', 'Kristi', 'Yesteryear', 'Zeyada', 'Over the Rainbow', 'Dawning of a New Day', 'La Belle Aurore',
             'Sedgwick Ave Display', 'Mrs Saint Delafield', 'Rock Salt', 'Nothing You Could Do', 'Homemade Apple', 'Cedarville Cursive', 'Meow Script', 'Ms Madi', 'Bonheur Royale',
             'Fleur De Leah', 'Mr De Haviland', 'Just Me Again Down Here', 'Meie Script', 'Luxurious Script', 'Alex Brush', 'Bad Script', 'League Script', 'Montez', 'Euphoria Script', 'Arizonia', 'Niconne', 'Monsieur La Doulaise', 'Stalemate', 'Italianno'}
ILLEGIBLE |= {'Butterfly Kids', 'Shadows Into Light'}
ODD_RX = re.compile(r'betania patmos|arrows|guides|\bdots\b|hand dots|outline|inline|shadow|3d|blackout|redacted|wavy|sketch|zebra|stripes|pixelify|bit\b|barcode', re.I)  # practice-sheet guides, striped or hollow faces
ILLEGIBLE |= {'Pinyon Script', 'Tangerine', 'Parisienne', 'Herr Von Muellerhoff', 'Rochester', 'Engagement'}
GF = [f for f in json.load(open(os.path.join(HERE, 'gfonts.json'))) if not any(f['f'].startswith(t) for t in TAKEN) and f['f'] not in ILLEGIBLE and not ODD_RX.search(f['f'])]  # (nor a cut of one of town's faces, as Playfair Display SC)
COND_RX = re.compile(r'condensed|narrow|compressed|oswald|bebas|antonio|anton\b|fjalla|pathway gothic|league gothic|big shoulders|sofia sans extra|teko|khand|saira extra|six caps|smokum|squada|economica|archivo narrow|roboto condensed|barlow condensed|encode sans condensed|yanone|asap condensed|stint|mohave|staatliches', re.I)
def pool_of(f):
    if f['cat'] == 'Handwriting': return S_SCRIPT
    if f['cat'] == 'Monospace': return S_MONO
    if f['cat'] == 'Display': return S_COND if COND_RX.search(f['f']) else S_DISP
    if f['stroke'] == 'Slab Serif': return S_SLAB
    if f['cat'] == 'Serif': return S_SERIF
    if COND_RX.search(f['f']): return S_COND
    return S_SANS
POOLS = {}
for f in GF: POOLS.setdefault(pool_of(f), []).append(f)
POOLS[S_THIN] = [f for f in POOLS[S_SANS] + POOLS[S_SERIF] if any(w in f['w'] for w in ('200', '300', '100'))]
USED = set()
def pick_font(key, styles, prefer_light=False):
    for st in styles + [S_SANS, S_SERIF, S_DISP, S_SCRIPT, S_SLAB, S_COND, S_MONO]:
        cand = [f for f in POOLS.get(st, []) if f['f'] not in USED]
        if not cand: continue
        top = cand[:28]  # the better known faces first (sorted by popularity), a different one for each business
        f = top[int(H(key, 'font' + st) * len(top))]
        USED.add(f['f'])
        W = [w for w in f['w'] if not w.endswith('i')]
        if st == S_THIN or prefer_light: order = ['300', '200', '400', '500', '100']
        elif st in (S_SCRIPT, S_DISP, S_COND): order = ['400', '700', '600', '500', '800', '900', '300']
        else: order = ['700', '600', '800', '500', '900', '400', '300']
        ws = [w for w in order if w in W] or W or ['400']
        w = ws[0] if len(ws) < 2 or H(key, 'w') < 0.6 else ws[1]
        ital = 1 if (w + 'i') in f['w'] and st in (S_SERIF, S_SANS, S_SLAB) and H(key, 'ital') < 0.22 else 0
        up = st in (S_SANS, S_COND, S_SLAB, S_SERIF, S_THIN, S_MONO) and H(key, 'case') < (0.75 if st in (S_COND, S_THIN) else 0.42)
        ls = round(0.03 + 0.12 * H(key, 'ls'), 2) if up else 0
        knd = {S_SCRIPT: 's', S_THIN: 't', S_DISP: 'b', S_COND: 'b', S_SLAB: 'f', S_SERIF: 'f'}.get(st, 'n')
        return [f['f'], int(w), ital, 'u' if up else '', ls, knd], st
    raise SystemExit('ran out of fonts')

# ---------------------------------------------------------------- designed marks
SHAPES = ['circle', 'ring', 'diamond', 'hex', 'oct', 'shield', 'arch', 'rsq', 'burst', 'oval', 'scallop', 'crest', 'tri', 'pill', 'tag', 'house', 'drop', 'star']
GLYPH_SHAPES = ['circle', 'ring', 'hex', 'oct', 'shield', 'arch', 'rsq', 'burst', 'scallop', 'crest', 'diamond', 'oval']
ORN = ['', 'dots', 'rays', 'laurel', 'stars', 'bar', 'chev', 'ticks']
STOP = {'le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'et', 'the', 'and', 'of', 'a', 'au', 'aux', 'en', 'par', 'sur', 'inc', 'ltd', 'ltee', 'restaurant', 'resto', 'cafe', 'boutique', 'galerie',
        'bar', 'pub', 'hotel', 'salon', 'clinique', 'centre', 'groupe', 'atelier', 'studio', 'maison', 'espace', 'chez', 'mtl', 'montreal', 'vieux', 'old', 'senc', 'sencrl', 'llp', 'co'}
MARKS = set()
def monogram(name):
    w = [x for x in re.split(r"[\s'’\-&/@.,!:()]+", deacc(name)) if x]
    sig = [x for x in w if x.lower() not in STOP and not x.isdigit()] or [x for x in w if x] or ['X']
    if len(sig) == 1:
        s = sig[0]; return (s[0] + s[1]).upper() if len(s) > 3 and H(name, 'm1') < 0.3 else s[0].upper()
    return (sig[0][0] + sig[1][0]).upper()
def design_mark(key, name, kind):
    glyphs = TRADE[kind][1]
    m = monogram(name)
    for t in range(400):
        use_g = H(key, 'mg%d' % t) < 0.55
        if use_g:
            g = glyphs[int(H(key, 'g%d' % t) * len(glyphs))]; s = GLYPH_SHAPES[int(H(key, 's%d' % t) * len(GLYPH_SHAPES))]; mm = ''
            k = ('g', s, g)
        else:
            g = ''; s = SHAPES[int(H(key, 's%d' % t) * len(SHAPES))]; mm = m
            k = ('m', s, m)
        o = ORN[int(H(key, 'o%d' % t) * len(ORN))]
        if k in MARKS: continue
        MARKS.add(k); return {'s': s, 'g': g, 'm': mm, 'o': o}
    raise SystemExit('no mark left for ' + name)

def mix(a, b, k):
    a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3))

# logos that spell the whole name out though they are not wide (2026-12-26, looked at one by one): the logo alone, or the board says the name twice
WORDMARK = ('belgard-barberclub', 'bord-elle-boutique-bar-and-eatery', 'cime-environnements-d-affaires', 'embassy-suites', 'graziella', 'kyo-bar-japonais', 'l-amour-du-pain', 'maison-saint-paul', 'marche-saint-laurent', 'montreal-kebab', 'ongles-lyly-studio-nails-spa-old-port-montreal', 'oraclepoll-recherche-ltee', 'pangea', 'pub-brewskey', 'pub-brewskey-taproom', 'restaurant-jacques-cartier', 'salumi-vino', 'sqdc')

if __name__ == '__main__':
    fronts = json.load(open(os.path.join(HERE, 'review', 'bizsigns_export.json')))
    vis = {k: v for k, v in json.load(open(os.path.join(HERE, 'signs_vision.json'))).items() if 'skip' not in v}
    LM = json.load(open(os.path.join(HERE, 'logos_meta.json')))
    SRC = json.load(open(os.path.join(ROOT, 'assets', 'logos', 'SOURCES.json')))['logos']
    by_name_logo = {v['name']: k for k, v in SRC.items()}
    first = {}
    for r in fronts:
        if r['name'] not in first: first[r['name']] = r
    names = [n for n, r in first.items() if in_scope(r['x'], r['z'])]
    gid = {}
    for g in GROUPS:
        for n in g: gid[n] = g[0]
    for n in names: gid.setdefault(n, n)
    missing = [n for g in GROUPS for n in g if n not in first]
    if missing: print('group names not in the export:', missing)
    keys = sorted({gid[n] for n in names}, key=lambda k: (first[k]['z'] // 60 if k in first else 0, first[k]['x'] if k in first else 0))
    out = {}; stats = {'logo': 0, 'mark': 0}
    if 'add' in sys.argv:
        out = json.load(open(os.path.join(HERE, 'signs_unique.json')))['signs']
        for d in out.values():
            USED.add(d['gf'][0])
            if d.get('mk'): MARKS.add(('g', d['mk']['s'], d['mk']['g']) if d['mk'].get('g') else ('m', d['mk']['s'], d['mk'].get('m')))
        for k in list(keys):
            had = next((n for n in names if gid[n] == k and n in out), None)
            if had:
                for n in names:
                    if gid[n] == k and n not in out: out[n] = dict(out[had])
                keys.remove(k)
    placed = []
    for key in keys:
        members = [n for n in names if gid[n] == key]
        r = first[key if key in first else members[0]]
        kind = kind_of(key, r['cat'])
        styles, glyphs, pal = TRADE[kind]
        v = next((vis[n] for n in [key] + members if n in vis), None)
        st = list(styles)
        if v and PHOTO_STYLE.get(v.get('f')): st = [PHOTO_STYLE[v['f']]] + [x for x in st if x != PHOTO_STYLE[v['f']]]
        gf, stname = pick_font(key, st, prefer_light=kind in ('gallery', 'spa', 'furniture'))
        d = {'gf': gf, 'kind': kind}
        lslug = next((by_name_logo[n] for n in [key] + members if n in by_name_logo), None)
        near = [p for p in placed if math.hypot(p[0] - r['x'], p[1] - r['z']) < 40]
        if lslug and lslug in LM:
            m = LM[lslug]; d['lo'] = m['file']; d['lk'] = m['look']
            d['lm'] = 'full' if m['asp'] >= 1.8 or m['file'].startswith(WORDMARK) else 'mark'
            hues = [h[3] for h in m['hues']]
            if hues: d['lc'] = hues[0]
            if len(hues) > 1: d['lc2'] = hues[1]
            if hues and m['light'] > 0.01: d['lw'] = 1
            stats['logo'] += 1
        else:
            d['mk'] = design_mark(key, key, kind); stats['mark'] += 1
            used = {p[2] for p in near}
            cs = sorted(pal, key=lambda c: H(key, 'c' + c)); c = next((x for x in cs if x not in used), cs[0])
            d['mc'] = c
            others = [x for x in pal if x != c]
            d['mc2'] = others[int(H(key, 'c2') * len(others))] if others and H(key, 'c2b') < 0.5 else c
        placed.append((r['x'], r['z'], d.get('lc') or d.get('mc')))
        for n in members: out[n] = dict(d, id=slug(key))
    json.dump({'note': 'Per business in the Old Port, the piers and the Cité Multimédia: its logo (lo, lm, lk) or a designed mark (mk), and a Google Font of its own (gf). '
               'Made by data/signs_unique.py, merged into data/signs.json by data/signs_build.py.', 'signs': out},
              open(os.path.join(HERE, 'signs_unique.json'), 'w'), ensure_ascii=False, indent=0)
    print(len(names), 'fronts in the area,', len(keys), 'businesses:', stats, 'fonts used', len(USED))
