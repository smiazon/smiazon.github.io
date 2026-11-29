#!/usr/bin/env python3
"""Builds data/signs.json: one neon sign design per business (js/bizsigns.js draws them).
Sources, in order of trust:
  1. data/signs_vision.json  - read off the street photos (data/mly/signs/<i>.jpg and <i>_b.jpg, Mapillary, cut by data/mly_signs.py):
                               the real sign's words, lettering, colours, mark and layout, redrawn as neon. {name: spec, or {"skip": why}
                               when no sign of its own could be seen}
  2. BRANDS below            - chains and well-known places, after their own storefront sign (stylised, drawn in code)
  3. the trade and the name  - a believable design of its own; never the same lettering, backing or colour as the sign next
                               door, so no two neighbours on a street look alike.
Spec: t words ('\n' for two lines), t2 small line under, f lettering (bizsigns.js FT), st 'tube' for hollow outline letters,
c tube colour, c2 icon/frame colour, bk backing (box wood brass raceway none frame window awning), bc backing colour,
i icon (neonicons.js), ip 'r' icon on the right, pj what sticks out (blade disc none), fx (flicker blink chase buzz), sz size,
src (photo:<mapillary id> | brand | cat).
Input: data/review/bizsigns_export.json, the game's sign fronts (world.js BIZSIGNS: name, cat, position, facing, width), saved from
the page with: fetch('/__save_review?name=bizsigns_export',{method:'POST',body:JSON.stringify(BIZSIGNS.map((r,i)=>({i,name:r.name,cat:r.cat,
x:r.x,z:r.z,nx:r.nx,nz:r.nz,y0:r.y0,bot:r.bot,h:r.h,sw:r.sw,blade:r.blade})))}).
Usage: python3 data/signs_build.py
"""
import json, math, re, hashlib, os, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))
signs = json.load(open(os.path.join(HERE, 'review', 'bizsigns_export.json')))
vis_p = os.path.join(HERE, 'signs_vision.json')
VISION = {k: v for k, v in (json.load(open(vis_p)) if os.path.exists(vis_p) else {}).items() if 'skip' not in v}  # (a skip: no sign to be seen in the photos)
idx_p = os.path.join(HERE, 'mly', 'signs', 'index.json')
PHOTO = json.load(open(idx_p)) if os.path.exists(idx_p) else {}

def H(s, k=''):
    return int(hashlib.md5((s + '|' + k).encode()).hexdigest()[:8], 16) / 0xffffffff

def B(t, f, c, **kw):
    d = {'t': t, 'f': f, 'c': c}; d.update(kw); return d
# ---------------------------------------------------------------- chains and well-known places (regex on the name)
BRANDS = [
    (r"^tim hortons", B('Tim Hortons', 'yellowtail', '#ff2a2a', bk='raceway', bc='#3a0a0a', pj='blade')),
    (r"^subway", B('SUBWAY', 'sansb', '#ffe14a', c2='#ffffff', bk='box', bc='#0b3a1a', i='arrow', ip='r', pj='blade')),
    (r"^starbucks", B('STARBUCKS', 'sans', '#ffffff', c2='#00d27a', i='siren', pj='disc', bk='none')),
    (r"^mcdonald", B("McDonald's", 'helv', '#ffffff', c2='#ffc72c', i='arches', bk='box', bc='#5a0a0e', pj='disc')),
    (r"^mccaf", B('McCafé', 'serifi', '#ffc72c', c2='#ffe6a0', i='cup', bk='box', bc='#2a1a10')),
    (r"^burger king", B('BURGER KING', 'shrik', '#ff4a1a', c2='#ffa43a', i='bun', pj='disc', bk='none')),
    (r"^a&w", B('A&W', 'black', '#ff7a1a', c2='#ffb040', bk='frame', pj='blade')),
    (r"^dq$", B('DQ', 'black', '#ffffff', c2='#ff2a3a', bk='frame', i='oval', ip='r')),
    (r"^domino", B("Domino's", 'sansb', '#3a8cff', c2='#ff3a4a', i='domino', pj='disc', bk='none')),
    (r"^pizza pizza", B('Pizza Pizza', 'black', '#ff7a1a', c2='#ff2a2a', i='pizza')),
    (r"^couche-tard", B('Couche-Tard', 'sansb', '#ff3a1a', c2='#ff3a1a', i='owl', bk='box', bc='#140a08', pj='disc')),
    (r"^circle k", B('Circle K', 'sansb', '#ff3a2a', c2='#ff9a2a', i='circlek', bk='box', pj='disc')),
    (r"^second cup", B('Second Cup', 'serif', '#ff2a3a', c2='#f4f0e8', i='cup', bk='box')),
    (r"^(café )?van houtte|^café bistro van houtte", B('Van Houtte', 'serifi', '#ff3a30', c2='#ffd27a', i='bean', bk='box', bc='#1a0c08')),
    (r"^café dépôt", B('Café Dépôt', 'sansb', '#ffd23f', c2='#ff3a2a', i='cup', bk='box', bc='#1a1210')),
    (r"^presse café", B('PRESSE CAFÉ', 'cond', '#ff6a1a', c2='#f4f0e8', i='cup', ip='r', bk='box')),
    (r"^java u", B('JAVA U', 'black', '#ff2a3a', bk='none')),
    (r"^thai express", B('Thaï Express', 'brush', '#ff3a2a', c2='#ffd23f', i='noodle', bk='box')),
    (r"^sushi shop", B('SUSHI SHOP', 'sansb', '#ff3a3a', c2='#f4f4ff', i='sushi', bk='box')),
    (r"^kung fu tea", B('KUNG FU TEA', 'sansb', '#ff2a2a', c2='#ffd23f', i='boba', bk='box')),
    (r"^gong cha", B('GONG CHA', 'serif', '#ff2a3a', c2='#ffffff', i='boba', bk='box', bc='#3a0a0e')),
    (r"^coco fresh", B('CoCo', 'round', '#ff8a1a', t2='FRESH TEA & JUICE', i='boba', bk='raceway')),
    (r"^yi fang", B('Yi Fang', 'serif', '#3ad06a', t2='Taiwan Fruit Tea', i='leaf2', bk='box')),
    (r"^chicha san chen", B('ChiCha San Chen', 'dserif', '#f4f0e0', c2='#3ad06a', i='teapot', bk='box', bc='#0a1a10')),
    (r"^pr[ea]s?[ot]o?tea|^presotea|^prestotea", B('PRESOTEA', 'sansb', '#ff3a6a', i='boba', bk='box')),
    (r"^ben & jerry", B("Ben & Jerry's", 'hand', '#ffffff', c2='#5ab8ff', i='cone', bk='frame')),
    (r"^orange julius", B('Orange Julius', 'script', '#ff8a1a', bk='none')),
    (r"^la belle province", B('La Belle Province', 'script', '#ff2a2a', c2='#ffd23f', i='fleur', bk='box', bc='#2a0a08')),
    (r"^eggspectation", B('Eggspectation', 'script', '#ffd23f', c2='#ffffff', i='egg', bk='none')),
    (r"^(the )?keg", B('THE KEG', 'roman', '#ffb050', t2='STEAKHOUSE + BAR', bk='wood', bc='#2a1a10')),
    (r"^moishes", B("Moishes", 'script', '#ffd27a', t2='STEAKHOUSE', bk='box', bc='#2a0a0a')),
    (r"^queues? de castor|^qeueus de castor", B('Queues de Castor', 'brush', '#ff3a3a', c2='#ffd27a', i='leaf', bk='wood', bc='#4a2a14')),
    (r"^la diperie", B('la diperie', 'round', '#ff7ab0', i='cone', bk='none')),
    (r"^muffin plus", B('Muffin Plus', 'round', '#ff9a2a', i='cake', bk='box')),
    (r"^cacao 70", B('CACAO 70', 'sansb', '#ff8a3a', c2='#f4e2b0', bk='box', bc='#2a140a')),
    (r"^saq", B('SAQ', 'black', '#ff2a50', c2='#ff2a50', i='wine', bk='box', bc='#2a0610', pj='blade')),
    (r"^sqdc", B('SQDC', 'sansb', '#c8f0d8', bk='box', bc='#101814')),
    (r"^iga", B('IGA', 'black', '#ff1a2a', c2='#ff1a2a', bk='box', bc='#e8e4dc', pj='blade')),
    (r"^maxi$", B('maxi', 'black', '#ffd23f', bk='box', bc='#6a0a10')),
    (r"^loblaws", B('LOBLAWS', 'sansb', '#ff6a1a', bk='box')),
    (r"^jean coutu", B('Jean Coutu', 'dserif', '#3a8cff', c2='#ff2a3a', i='cross', ip='r', bk='box', bc='#0a1430', pj='blade')),
    (r"^pharmaprix", B('PHARMAPRIX', 'sansb', '#ff2a2a', c2='#ff2a2a', i='pill', bk='box', pj='blade')),
    (r"^proxim", B('Proxim', 'sansb', '#3ad06a', c2='#3ad06a', i='cross', bk='box')),
    (r"^familiprix", B('Familiprix', 'sansb', '#3ad06a', c2='#ff2a3a', i='cross', bk='box')),
    (r"^uniprix", B('Uniprix', 'sansb', '#2ab0ff', c2='#3ad06a', i='cross', bk='box', pj='blade')),
    (r"^(banque scotia|scotiabank)", B('Scotiabank', 'helv', '#ff1e2d', c2='#ff1e2d', i='sglobe', bk='box', bc='#160608')),
    (r"^(banque nationale|national bank)", B('Banque Nationale', 'helv', '#ff2a3a', c2='#ff2a3a', i='bird', bk='box', bc='#16060a')),
    (r"^(banque td|td$)", B('TD', 'black', '#5aff8a', bk='box', bc='#0a3a1a', pj='blade')),
    (r"^(bmo|banque de montréal)", B('BMO', 'black', '#3aa0ff', c2='#ff2a3a', i='bmo', bk='box', bc='#0a1430')),
    (r"^bank of montreal museum", B('Bank of Montreal Museum', 'roman', '#ffd27a', bk='brass')),
    (r"^cibc", B('CIBC', 'helv', '#ff1e3a', c2='#ff1e3a', i='keystone', bk='box', bc='#160608')),
    (r"^(caisse )?desjardins|^centre de service desjardins", B('Desjardins', 'helv', '#3ad26a', c2='#3ad26a', i='hexflower', bk='box', bc='#06180c')),
    (r"^rbc|^royal bank", B('RBC', 'black', '#ffd23f', c2='#3a7cff', i='shield', t2='Banque Royale', bk='box', bc='#0a1a3a')),
    (r"^hsbc", B('HSBC', 'helv', '#ffffff', c2='#ff2a2a', i='hsbc', bk='box')),
    (r"^banque laurentienne", B('Banque Laurentienne', 'helv', '#3ad0b0', c2='#3ad0b0', i='leaf2', bk='box')),
    (r"^bdc", B('BDC', 'black', '#3a8cff', t2='Banque de développement du Canada', bk='box')),
    (r"^impark", B('Impark', 'sansb', '#ffffff', c2='#3a8cff', bk='frame', t2='PARKING')),
    (r"^re/?max", B('RE/MAX', 'black', '#ff2a3a', c2='#3a8cff', i='balloon', bk='box')),
    (r"^century 21", B('CENTURY 21', 'sansb', '#d8b060', bk='box', bc='#141210')),
    (r"^bureau en gros", B('BUREAU EN GROS', 'sansb', '#ff1a1a', bk='box')),
    (r"^structube", B('structube', 'futura', '#ffffff', bk='none')),
    (r"^west elm", B('west elm', 'thin', '#f4f4ff', bk='none')),
    (r"^ligne roset", B('ligne roset', 'thin', '#f4f4ff', bk='none')),
    (r"^le creuset", B('LE CREUSET', 'serif', '#ff7a1a', bk='none')),
    (r"^leonidas", B('LEONIDAS', 'roman', '#ffd27a', c2='#ffd27a', i='crown', bk='box', bc='#0a1430')),
    (r"^hallmark", B('Hallmark', 'vibes', '#c87aff', c2='#ffd23f', i='crown', bk='box')),
    (r"^bouclair", B('bouclair', 'serifi', '#f4f0e0', bk='none')),
    (r"^orvis", B('ORVIS', 'serif', '#f4e2b0', bk='wood', bc='#1a2a1a')),
    (r"^g-star", B('G-STAR RAW', 'stencil', '#ffffff', bk='box')),
    (r"^rogers", B('ROGERS', 'sansb', '#ff1a1a', bk='box')),
    (r"^dollarama", B('DOLLARAMA', 'sansb', '#ffe14a', bk='box', bc='#0a4a1a')),
    (r"^holiday inn", B('Holiday Inn', 'script', '#4ae06a', bk='none', pj='blade')),
    (r"^best western", B('Best Western', 'dserif', '#3a8cff', c2='#ffd23f', i='crown', t2='PLUS', bk='box', bc='#0a1430')),
    (r"^days inn", B('Days Inn', 'sansb', '#3a8cff', c2='#ffb020', i='sun', bk='box')),
    (r"^travelodge", B('Travelodge', 'round', '#3a8cff', c2='#ffd27a', i='moon', bk='box')),
    (r"^westin", B('WESTIN', 'deco', '#f4f0e0', bk='none')),
    (r"^w (hotels|montreal)", B('W', 'black', '#ffffff', bk='none', sz=1.4, fx='buzz')),
    (r"^hyatt", B('HYATT centric', 'thin', '#ffffff', bk='none')),
    (r"^embassy suites", B('Embassy Suites', 'serif', '#ffd27a', bk='none')),
    (r"^homewood", B('Homewood Suites', 'serif', '#3a8cff', bk='none')),
    (r"^fairfield inn", B('Fairfield', 'serif', '#3a8cff', c2='#7ad06a', i='leaf2', t2='by Marriott', bk='none')),
    (r"^autograph collection", B('AUTOGRAPH', 'roman', '#f4e2b0', t2='COLLECTION', bk='brass')),
    (r"^mtelus", B('MTELUS', 'cond', '#b07aff', c2='#3ad06a', bk='box', fx='chase', pj='blade')),
    (r"^club soda", B('Club Soda', 'script', '#ff3a6a', c2='#3ab0ff', bk='frame', fx='flicker', pj='blade')),
    (r"^les foufounes", B('Foufounes Électriques', 'hand', '#7aff4a', c2='#ff3a3a', i='bolt', bk='none', fx='flicker')),
    (r"^monument-national", B('MONUMENT-NATIONAL', 'roman', '#ffd27a', bk='box', fx='chase')),
    (r"^th[ée][aâ]tre? st-denis|^théatre st-denis", B('ST-DENIS', 'cond', '#ffd27a', c2='#ff3a3a', bk='box', fx='chase', pj='blade')),
    (r"^théâtre telus", B('THÉÂTRE TELUS', 'cond', '#b07aff', bk='box', fx='chase')),
    (r"^théatre sainte-catherine", B('Théâtre Ste-Catherine', 'deco', '#ff7ab0', bk='frame', fx='chase')),
    (r"^le theatre st-james", B('ST-JAMES', 'roman', '#ffd27a', bk='box', fx='chase')),
    (r"^yul comedy", B('YUL COMEDY CLUB', 'bungee', '#ffd23f', c2='#ff3a6a', i='masks', fx='chase')),
    (r"^montréal pool room", B('Montréal Pool Room', 'script', '#ff3a2a', c2='#ffd23f', i='hotdog', bk='box', bc='#0a1a10', fx='buzz', pj='blade')),
    (r"^sharx", B('SHARX', 'bungee', '#3ab0ff', c2='#ff3a6a', i='fish', t2='POOL BAR & QUILLES', fx='chase')),
    (r"^steve's music", B("Steve's", 'script', '#ff2a2a', c2='#ffd23f', i='guitar', t2='MUSIC STORE', bk='box', pj='blade')),
    (r"^leica", B('Leica', 'script', '#ffffff', c2='#ff1a1a', bk='frame', pj='disc', i='camera')),
    (r"^darling foundry", B('FONDERIE DARLING', 'stencil', '#f4f4ff', bk='none')),
    (r"^dhc/art", B('DHC/ART', 'thin', '#f4f4ff', bk='none')),
    (r"^pointe-à-callière", B('Pointe-à-Callière', 'thin', '#f4f4ff', t2="CITÉ D'ARCHÉOLOGIE", bk='none')),
    (r"^toqué", B('Toqué!', 'thin', '#ff3a3a', bk='none')),
    (r"^château ramezay", B('Château Ramezay', 'roman', '#ffd27a', bk='brass')),
    (r"^centre des sciences", B('Centre des sciences', 'sansb', '#3ab0ff', c2='#ffd23f', i='star', bk='none')),
    (r"^musée", B(None, 'roman', '#f4e2b0', bk='brass')),
    (r"^3 brasseurs|^les trois brasseurs", B('3 Brasseurs', 'slab', '#ffb040', c2='#ffd27a', i='beer', bk='wood', bc='#2a1a0e', pj='blade')),
    (r"^49th parallel", B('49th Parallel', 'sans', '#f4f4ff', t2='COFFEE ROASTERS', bk='none')),
    (r"^le walk-in", B('le walk-in', 'type', '#ffd27a', bk='none')),
]
EXTRA_ICONS = {'circlek', 'hsbc', 'balloon', 'bmo'}  # drawn in neonicons.js too

# ---------------------------------------------------------------- the trade, from the name and the category
KIND = [  # (regex, kind) - first match wins
    (r'pizz', 'pizza'), (r'burger|smash', 'burger'), (r'sushi|omakase|japonais|izakaya|onigiri', 'sushi'), (r'ramen|nouille|noodle|pho\b|phở|phố|lan ?zhou|拉麵|dumpling|bao|dim sum|soupe', 'noodle'),
    (r'taco|burrito|mexic|cantina|catrina|quesada|cachitos|arriba', 'taco'), (r'poutine|frites|chips|belle province', 'fries'), (r'hot ?dog|sausage', 'hotdog'), (r'steak|boucherie|grill|bbq|kalbi|wagyu|boeuf', 'steak'),
    (r'crêpe|crepe|gaufre|churro', 'crepe'), (r'boulang|pain|bakery|miche|fourquet|pâtisserie|patisserie|croissant', 'bakery'), (r'gelat|glace|crémerie|cremerie|crème|creme|yogurt|cone\b|ice', 'icecream'),
    (r'thé|tea|boba|bubble', 'tea'), (r'café|cafe|coffee|espresso|barist|torréf|java|bean|anticafé|cafécito', 'cafe'), (r'vin\b|vino|wine|cave|champagn|salumi|enoteca', 'wine'),
    (r'pub|taverne|brasserie|brewskey|brasseur|taproom|beer|bière', 'pub'), (r'cocktail|bar\b|lounge|speakeasy|absinthe|mixolog|sazerac|club|disco|karaoke|rhum', 'bar'),
    (r'shawarma|kebab|souvlaki|pita|falafel|boustan|libanais|cèdre|cedre|marrakech|couscous|bab-kech|méditerran|mediterran|grec|arahova', 'mideast'),
    (r'thali|india|indienne|tandoor|curry|basha', 'indian'), (r'chin|cantonais|beijing|sichuan|hunan|chuan|kim fung|keung kee|niu kee|tong por|mon nan|fung shing|sei yuan|wong kong|hoshi|唐人|lantern|dragon|jade', 'chinese'),
    (r'viet|saigon|banh mi|mỹ|hà\b|nhâu', 'noodle'), (r'trattoria|pasta|spaghetti|italien|osteria|ristorante|giovan|giorgio|cibo|il |mano |fiorellino|stellina|graziella|modena|cavliere|quattro|pranzetto|benedetta|popessa|capisco', 'italian'),
    (r'dépanneur|depanneur|dep\b|marché|marche|épicerie|epicerie|supermarch|alimentation|grab & go', 'dep'),
    (r'pharmac|clinique|clinic|dentaire|dental|médical|medical|clsc|polyclinique|podiatr|orl|santé|sante|skn|dermat', 'clinic'),
    (r'coiff|barber|barbier|salon|hair|blunt|upcuts|chop mtl|cuts', 'hair'), (r'ongle|nail|spa|esthét|esthet|massage|beauté|beaute|épilation|browsbae|eudermia|matis', 'spa'),
    (r'tattoo|ink\b|tatou', 'tattoo'), (r'optique|opticien|vision|lunette', 'optic'), (r'bijou|jewel|joaill|diamant|murano', 'jewel'),
    (r'souvenir|cadeau|gift|artisan|maple|érable|canad', 'souvenir'), (r'galerie|gallery|art\b|d\.d\.art|artexte|studio d|atelier|espace|verre|design', 'gallery'),
    (r'musée|musee|museum|centre d.histoire|mémoires|memoires|historique|nhs|national historic', 'museum'),
    (r'hôtel|hotel|auberge|hostel|inn\b|suites|stays|sonder|lhotel|particulier|place royal|monville|rasco|humaniti|uville|epik|celebrities|hygie|maison saint|maison privée|rozenhaus|chateau vieux', 'hotel'),
    (r'théâtre|theatre|théatre|scena|cabaret|danse|cirque|mutek|comedy|salle', 'theatre'), (r'musique|music|son\b|sonolux|guitar', 'music'),
    (r'photo|camera|caméra|leica|camtec', 'camera'), (r'libr|book|bouquin|biblio', 'book'), (r'vélo|velo|bike|roule', 'bike'), (r'voyage|tour|travel|vacance|holiday', 'travel'),
    (r'fleur|flower|fleuriste', 'flower'), (r'chaussure|shoe|taygra', 'shoe'), (r'mode|vêtement|vetement|boutique|friperie|lingerie|pantalon|prêt à|pret a|surmesur|chapeau|coton|jusst|style|wear', 'fashion'),
    (r'meuble|mobilier|furniture|matelas|décor|decor|bonaldo|cosentino|lambert|loft\b', 'furniture'), (r'avocat|notaire|cpa|légal|legal|law|ingénieur|ingenieur|architect|conseil|groupe|inc\.?$|ltée|s\.e\.n|sencrl|management|consult', 'office'),
    (r'immobilier|immo|hypoth|realty', 'realestate'), (r'phone|cellul|electron|digital|tech|web|systems|microsys|research|logiciel|software|autodesk|mirego|pixcom|rodeo|cinesite|massivart|sid lee', 'tech'),
    (r'vape|vapot|sqdc|cbd', 'vape'), (r'chocolat|chat-colate|candy|bonbon|nougat|sucre|sugar|délices|delices|dulce', 'sweet'), (r'animal|pet\b|chien|chat\b', 'pet'),
    (r'gym|fitness|yoga|pole|danse|course', 'gym'), (r'nettoyeur|cleaner|laundry', 'cleaner'), (r'change\b|bureau de change', 'exchange'), (r'jeu|game|arcade|escape|labyrinthe|accro|ludo|pool\b|quilles', 'games'),
]
CAT_KIND = {'resto': 'resto', 'cafe': 'cafe', 'bar': 'bar', 'hotel': 'hotel', 'gallery': 'gallery', 'care': 'clinic', 'office': 'office', 'shop': 'shop'}
# kind: (icons, palette (tube colours), fonts, backings, projector, fx)
STY = {
    'pizza': (['pizza', 'chef', 'sprig'], ['#ff3a2a', '#ff7a1a', '#3ad06a', '#ffd23f'], ['script', 'lobster', 'slab', 'brush', 'sansb', 'serifi'], ['box', 'none', 'wood', 'awning', 'frame'], 'disc', None),
    'burger': (['burger', 'fries', 'star'], ['#ff3a2a', '#ffd23f', '#ff7a1a', '#3ab0ff'], ['black', 'bungee', 'shrik', 'cond', 'slab', 'arialb'], ['box', 'none', 'frame', 'raceway'], 'blade', 'buzz'),
    'sushi': (['sushi', 'fish', 'wave', 'sun'], ['#ff3a4a', '#f4f4ff', '#3ab0ff', '#ffb0c8'], ['thin', 'brush', 'serif', 'sans', 'cond'], ['box', 'wood', 'none', 'window'], 'disc', None),
    'noodle': (['noodle', 'lantern', 'teapot'], ['#ff3a2a', '#ffd23f', '#3ad06a', '#ff8a3a'], ['sansb', 'brush', 'round', 'cond', 'serif'], ['box', 'raceway', 'awning', 'none'], 'blade', None),
    'taco': (['taco', 'chili', 'sun', 'star'], ['#ff3a6a', '#3ad06a', '#ffd23f', '#ff7a1a', '#3ab0ff'], ['rye', 'brush', 'bungee', 'script', 'hand'], ['frame', 'none', 'box', 'awning'], 'disc', 'buzz'),
    'fries': (['fries', 'hotdog', 'burger'], ['#ffd23f', '#ff3a2a', '#3ab0ff'], ['script', 'black', 'slab', 'shrik'], ['box', 'frame', 'raceway'], 'blade', 'buzz'),
    'hotdog': (['hotdog', 'fries'], ['#ff3a2a', '#ffd23f', '#ff7ab0'], ['script', 'bungee', 'hand'], ['frame', 'none', 'box'], 'disc', 'flicker'),
    'steak': (['fork', 'chef', 'star', 'crown'], ['#ff3a2a', '#ffb050', '#f4e2b0'], ['roman', 'slab', 'serif', 'didone', 'dserif'], ['wood', 'box', 'brass', 'none'], 'blade', None),
    'crepe': (['egg', 'heart', 'fleur', 'croissant'], ['#ffd27a', '#ff7ab0', '#3ab0ff'], ['script', 'courgette', 'satisfy', 'serifi'], ['wood', 'awning', 'none', 'frame'], 'disc', None),
    'bakery': (['croissant', 'bread', 'cake', 'fleur'], ['#ffd27a', '#ffb050', '#f4f0e0', '#ff9ab0'], ['serifi', 'script', 'courgette', 'roman', 'didone', 'satisfy'], ['wood', 'awning', 'none', 'brass', 'window'], 'disc', None),
    'icecream': (['cone', 'heart', 'star'], ['#ff7ab0', '#7ae8ff', '#ffd23f', '#b07aff'], ['script', 'round', 'cookie', 'lobster', 'tilt'], ['none', 'frame', 'awning', 'box'], 'disc', 'buzz'),
    'tea': (['boba', 'teapot', 'leaf2'], ['#3ad06a', '#ff7ab0', '#ffd23f', '#7ae8ff'], ['round', 'sans', 'quick', 'serif', 'tilt'], ['box', 'none', 'frame', 'window'], 'disc', None),
    'cafe': (['cup', 'bean', 'croissant', 'moon', 'heart'], ['#ffb050', '#ffd27a', '#f4f0e0', '#ff8a5a', '#7ae8ff', '#ff7ab0'], ['script', 'tube', 'yellowtail', 'serifi', 'type', 'futura', 'thin', 'satisfy', 'damion', 'courgette'], ['none', 'wood', 'window', 'box', 'awning', 'raceway'], 'disc', None),
    'wine': (['wine', 'grapes', 'bottle', 'sprig'], ['#ff3a6a', '#d07aff', '#ffd27a', '#f4f0e0'], ['vibes', 'serifi', 'roman', 'didone', 'tube'], ['wood', 'brass', 'none', 'box'], 'disc', None),
    'pub': (['beer', 'crown', 'anchor', 'star'], ['#ffb040', '#ff3a2a', '#3ad06a', '#ffd27a'], ['frak', 'slab', 'rye', 'roman', 'serif'], ['wood', 'box', 'none'], 'blade', 'flicker'),
    'bar': (['cocktail', 'moon', 'star', 'heart', 'bottle', 'music'], ['#ff4ad8', '#b967ff', '#4ae8ff', '#ff3a6a', '#3aff9a', '#ffd23f'], ['tube', 'neon', 'yellowtail', 'deco', 'vibes', 'neonder', 'tilt', 'lime', 'script', 'shrik'], ['none', 'frame', 'box', 'window'], 'blade', 'blink'),
    'mideast': (['sun', 'star', 'moon', 'sprig'], ['#ffd23f', '#ff7a1a', '#3ad06a', '#ff3a2a'], ['slab', 'sansb', 'serif', 'brush', 'cond'], ['box', 'awning', 'raceway', 'none'], 'blade', None),
    'indian': (['lotus', 'sun', 'star'], ['#ff8a1a', '#ffd23f', '#ff3a8a'], ['serif', 'brush', 'dserif', 'sansb'], ['box', 'awning', 'none'], 'disc', None),
    'chinese': (['lantern', 'noodle', 'teapot', 'star'], ['#ff2a2a', '#ffd23f', '#3ad06a'], ['serif', 'sansb', 'brush', 'roman', 'cond'], ['box', 'raceway', 'none'], 'blade', None),
    'italian': (['sprig', 'wine', 'pizza', 'fork', 'star'], ['#3ad06a', '#ff3a2a', '#f4f0e0', '#ffd27a'], ['serifi', 'script', 'didone', 'roman', 'lobster', 'vibes'], ['wood', 'awning', 'none', 'box', 'brass'], 'disc', None),
    'resto': (['fork', 'chef', 'star', 'sprig', 'heart', 'sun'], ['#ff4030', '#ffd27a', '#3ad06a', '#ff7ab0', '#7ae8ff', '#ffb050'], ['serif', 'script', 'slab', 'sansb', 'brush', 'roman', 'lobster', 'deco', 'cond', 'courgette'], ['box', 'none', 'wood', 'awning', 'frame', 'raceway'], 'disc', None),
    'dep': (['cart', 'bottle', 'star'], ['#3ab0ff', '#ff3a2a', '#ffd23f', '#3ad06a'], ['sansb', 'cond', 'impact', 'helv'], ['box', 'raceway'], 'blade', 'buzz'),
    'clinic': (['cross', 'heartbeat', 'tooth', 'pill'], ['#3ad06a', '#3ab0ff', '#5af0c0', '#f4f4ff'], ['helv', 'avenir', 'sans', 'gill', 'quick'], ['box', 'brass', 'raceway', 'none'], 'blade', None),
    'hair': (['scissors', 'star', 'heart'], ['#ff7ab0', '#f4f4ff', '#3ab0ff', '#ffd27a', '#b07aff'], ['script', 'didone', 'frak', 'thin', 'slab', 'vibes', 'rye'], ['none', 'window', 'frame', 'box'], 'disc', None),
    'spa': (['lotus', 'flower', 'heart', 'diamond'], ['#ff9ad0', '#b07aff', '#7ae8ff', '#f4f0e0'], ['vibes', 'thin', 'deco', 'satisfy', 'tube'], ['none', 'window', 'brass', 'frame'], 'disc', None),
    'tattoo': (['heart', 'star', 'anchor', 'diamond'], ['#ff3a3a', '#3aff9a', '#ffd23f', '#4ae8ff'], ['frak', 'rye', 'script', 'brush'], ['none', 'window', 'frame'], 'blade', 'flicker'),
    'optic': (['glasses', 'eye'], ['#3ab0ff', '#f4f4ff', '#ffd27a'], ['thin', 'avenir', 'serif', 'futura'], ['none', 'box', 'window'], 'disc', None),
    'jewel': (['diamond', 'ring', 'crown', 'star'], ['#ffd27a', '#f4f4ff', '#7ae8ff', '#ff9ad0'], ['roman', 'didone', 'vibes', 'deco', 'copper'], ['brass', 'none', 'box'], 'disc', None),
    'souvenir': (['leaf', 'fleur', 'star', 'heart'], ['#ff2a2a', '#3a8cff', '#ffd23f', '#f4f4ff'], ['sansb', 'cond', 'brush', 'serif', 'bungee', 'script'], ['box', 'awning', 'raceway', 'none'], 'blade', 'chase'),
    'gallery': (['frame', 'palette', 'brush', 'star'], ['#f4f4ff', '#ffd27a', '#7ae8ff', '#ff9ad0'], ['thin', 'deco', 'didone', 'futura', 'roman', 'josefin'], ['none', 'brass', 'window', 'frame'], 'disc', None),
    'museum': (['bank', 'star', 'fleur'], ['#f4e2b0', '#f4f4ff', '#ffd27a'], ['roman', 'copper', 'thin', 'serif'], ['brass', 'none'], None, None),
    'hotel': (['bed', 'bell', 'crown', 'key2', 'star', 'moon'], ['#ffd890', '#f4e2b0', '#f4f4ff', '#7ae8ff', '#ff7ab0'], ['roman', 'didone', 'deco', 'vibes', 'copper', 'thin', 'serif', 'lime'], ['brass', 'none', 'box', 'awning'], 'blade', None),
    'theatre': (['masks', 'star', 'ticket', 'film'], ['#ffd27a', '#ff3a6a', '#b07aff', '#4ae8ff'], ['cond', 'lime', 'deco', 'bungee', 'neon', 'roman'], ['box', 'frame'], 'blade', 'chase'),
    'music': (['music', 'guitar', 'star'], ['#ff3a6a', '#4ae8ff', '#ffd23f'], ['script', 'rye', 'bungee', 'tube'], ['box', 'frame', 'none'], 'blade', 'buzz'),
    'camera': (['camera', 'film'], ['#f4f4ff', '#ff3a3a', '#ffd23f'], ['futura', 'sansb', 'helv'], ['box', 'none'], 'disc', None),
    'book': (['book', 'star'], ['#ffd27a', '#f4f0e0', '#7ae8ff'], ['serif', 'type', 'roman', 'serifi'], ['wood', 'none', 'window'], 'disc', None),
    'bike': (['bike', 'star'], ['#3ad06a', '#ffd23f', '#3ab0ff'], ['sansb', 'round', 'hand'], ['box', 'none'], 'disc', None),
    'travel': (['plane', 'globe', 'sun'], ['#3ab0ff', '#ffd23f', '#ff7a1a'], ['sans', 'script', 'futura'], ['box', 'window', 'none'], 'disc', None),
    'flower': (['flower', 'heart', 'leaf2'], ['#ff7ab0', '#3ad06a', '#ffd27a'], ['script', 'vibes', 'satisfy'], ['wood', 'none', 'awning'], 'disc', None),
    'shoe': (['heel', 'star'], ['#ff7ab0', '#f4f4ff'], ['didone', 'thin', 'script'], ['none', 'box'], 'disc', None),
    'fashion': (['hanger', 'dress', 'bag', 'star', 'heart'], ['#f4f4ff', '#ff7ab0', '#ffd27a', '#7ae8ff', '#b07aff'], ['didone', 'thin', 'futura', 'deco', 'vibes', 'josefin', 'dserif'], ['none', 'window', 'box', 'brass', 'awning'], 'disc', None),
    'furniture': (['house', 'bed', 'star'], ['#f4f4ff', '#ffd27a', '#7ae8ff'], ['thin', 'futura', 'didone', 'josefin'], ['none', 'box'], None, None),
    'office': (['office', 'briefcase', 'key', 'globe'], ['#f4f0e0', '#ffd27a', '#9ad0ff'], ['roman', 'copper', 'serif', 'helv', 'thin'], ['brass', 'none'], None, None),
    'realestate': (['house', 'key2'], ['#3ab0ff', '#ff3a3a', '#ffd27a'], ['sansb', 'serif'], ['box', 'brass'], None, None),
    'tech': (['laptop', 'phone', 'bolt'], ['#4ae8ff', '#9ad0ff', '#3aff9a', '#f4f4ff'], ['mono', 'futura', 'thin', 'pixel', 'avenir'], ['none', 'box', 'window'], None, None),
    'vape': (['leaf2', 'bolt', 'moon'], ['#3aff9a', '#b07aff', '#4ae8ff'], ['tilt', 'cond', 'sansb'], ['box', 'none'], 'blade', 'buzz'),
    'sweet': (['heart', 'cake', 'star', 'gift'], ['#ff7ab0', '#ffd27a', '#b07aff', '#ff8a3a'], ['script', 'cookie', 'lobster', 'round', 'shrik'], ['frame', 'none', 'awning', 'box'], 'disc', None),
    'pet': (['paw', 'heart'], ['#ffd23f', '#3ab0ff', '#ff7ab0'], ['round', 'hand', 'sansb'], ['box', 'none'], 'disc', None),
    'gym': (['dumbbell', 'star', 'bolt'], ['#ff3a6a', '#4ae8ff', '#ffd23f'], ['cond', 'stencil', 'sansb'], ['box', 'none'], None, None),
    'cleaner': (['hanger', 'star'], ['#3ab0ff', '#f4f4ff'], ['helv', 'script', 'sansb'], ['box', 'window'], 'blade', None),
    'exchange': (['globe', 'star'], ['#ffd23f', '#3ad06a'], ['sansb', 'mono'], ['box'], None, 'buzz'),
    'games': (['controller', 'star', 'bolt'], ['#4ae8ff', '#ff4ad8', '#3aff9a', '#ffd23f'], ['bungee', 'pixel', 'tilt', 'neon'], ['frame', 'box', 'none'], 'blade', 'chase'),
    'shop': (['bag', 'star', 'heart', 'tag', 'gift', 'diamond'], ['#4ae0ff', '#ffd23f', '#ff7ab0', '#9aff6a', '#f4f4ff', '#ffb060', '#b07aff'], ['sans', 'futura', 'didone', 'script', 'cond', 'thin', 'serif', 'josefin', 'geo', 'tilt'], ['none', 'box', 'window', 'awning', 'raceway', 'frame'], 'disc', None),
}
BACK_COL = {'box': ['#121318', '#0e1a14', '#1a0e10', '#10141e', '#1c1612'], 'wood': ['#3a2616', '#1e3022', '#4a1e1a', '#1c2638', '#2e2a20'], 'brass': ['#8a6a30', '#7a5a28'],
            'raceway': ['#26272c', '#2a1c14'], 'awning': ['#6a1a22', '#1e4a2e', '#1a2a4a', '#5a4a1f', '#3a2a55', '#7a3a1a', '#141414']}

def kind_of(name, cat):
    n = name.lower()
    for rx, k in KIND:
        if re.search(rx, n): return k
    return CAT_KIND.get(cat, 'shop')

def short(n):
    if len(n) == 30 and ' ' in n.strip():  # cut at 30 by the survey: the last word is a stub
        n = n.rsplit(' ', 1)[0] if not n.endswith(' ') else n
    s = re.sub(r'\s*\(.*?\)\s*', ' ', n)
    s = re.sub(r'\s+(inc|ltée|ltd|enr|s\.?e\.?n\.?c\.?r?\.?l?)\.?$', '', s, flags=re.I).strip(' -–—|,(@')
    s = re.sub(r'\s+(du|de|des|la|le|et|&|à)$', '', s, flags=re.I)
    if len(s) > 24:
        s = re.split(r'\s+[-–—|:]\s+|,\s|\s@', s)[0]
    if len(s) > 40:  # still long (two lines of ~20 at most): keep the first words
        w = s.split(); out = ''
        for x in w:
            if len(out) + len(x) + 1 > 38: break
            out = (out + ' ' + x).strip()
        s = out or s[:24]
    return s.strip()

def two_lines(t):
    """a long name on two lines, broken near the middle"""
    if len(t) < 17 or '\n' in t: return t
    w = t.split()
    if len(w) < 2: return t
    best = None
    for i in range(1, len(w)):
        a, b = ' '.join(w[:i]), ' '.join(w[i:]); d = abs(len(a) - len(b))
        if best is None or d < best[0]: best = (d, a + '\n' + b)
    return best[1]

def case_for(f, t, h):
    if f in ('cond', 'roman', 'copper', 'stencil', 'bungee', 'impact', 'lime', 'neon'): return t.upper()
    if f in ('sansb', 'black', 'arialb', 'slab', 'helv') and h < 0.45: return t.upper()
    return t

def slug_of(s): return re.sub(r'[^a-z0-9]+', '-', deacc(s.lower())).strip('-')[:48]
def deacc(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')

out, src = {}, {'photo': 0, 'brand': 0, 'cat': 0}
# neighbours first assigned nearest the middle of town outward is not needed: go street by street, west to east
order = sorted(signs, key=lambda s: (round(s['z'] / 60), s['x']))
placed = []  # (x, z, f, bk, c)
for s in order:
    name = s['name']
    if name in out: placed.append((s['x'], s['z'], out[name]['f'], out[name].get('bk'), out[name]['c'])); continue
    if name in VISION:
        d = dict(VISION[name]); d.setdefault('src', 'photo'); out[name] = d; src['photo'] += 1
        placed.append((s['x'], s['z'], d.get('f'), d.get('bk'), d.get('c'))); continue
    br = next((b for rx, b in BRANDS if re.search(rx, name.lower())), None)
    if br:
        d = dict(br)
        if not d.get('t'): d['t'] = two_lines(short(name))
        d['src'] = 'brand'; out[name] = d; src['brand'] += 1; placed.append((s['x'], s['z'], d['f'], d.get('bk'), d['c'])); continue
    k = kind_of(name, s['cat']); icons, pal, fonts, backs, pj, fx = STY[k]
    near = [p for p in placed if math.hypot(p[0] - s['x'], p[1] - s['z']) < 40]
    def pickv(lst, key, used):
        cand = sorted(lst, key=lambda v: H(name, key + v))
        for v in cand:
            if v not in used: return v
        return cand[0]
    f = pickv(fonts, 'f', {p[2] for p in near}); bk = pickv(backs, 'b', {p[3] for p in near}); c = pickv(pal, 'c', {p[4] for p in near})
    t = short(name)
    # a generic word ahead of the name drops to the small line ("Restaurant X" -> X / RESTAURANT)
    t2 = None
    m = re.match(r'^(restaurant|resto|café|cafe|boutique|galerie|pizzeria|boulangerie|bistro|brasserie|bar|pub|salon|clinique|pharmacie|hôtel|hotel|épicerie|dépanneur|depanneur|librairie|taverne|crêperie|atelier|studio|maison|centre|coiffure|espace)\s+(.{3,})$', t, re.I)
    if m and H(name, 'sub') < 0.75: t, t2 = m.group(2), m.group(1).upper()
    t = case_for(f, t, H(name, 'case'))
    if len(t) > 16 and not t2: t = two_lines(t)
    d = {'t': t, 'f': f, 'c': c, 'bk': bk}
    if t2: d['t2'] = t2
    if bk in BACK_COL: d['bc'] = BACK_COL[bk][int(H(name, 'bc') * len(BACK_COL[bk]))]
    if H(name, 'i') < 0.72: d['i'] = icons[int(H(name, 'ii') * len(icons))]; d['c2'] = pal[int(H(name, 'c2') * len(pal))] if H(name, 'c2b') < 0.45 else c
    if d.get('i') and H(name, 'ip') < 0.25: d['ip'] = 'r'
    if pj: d['pj'] = pj if (pj != 'disc' or d.get('i') or H(name, 'pm') < 0.5) else 'blade'
    else: d['pj'] = 'none'
    if fx and H(name, 'fx') < 0.6: d['fx'] = fx
    elif k in ('bar', 'pub', 'tattoo') and H(name, 'fx2') < 0.25: d['fx'] = 'flicker'
    if f in ('neon', 'deco', 'thin') and H(name, 'st') < 0.5: d['st'] = 'tube'
    elif H(name, 'st2') < 0.12 and f not in ('tube', 'vibes', 'neonder', 'script', 'yellowtail', 'cookie', 'satisfy', 'damion', 'frak', 'pixel'): d['st'] = 'tube'
    d['src'] = 'cat'; out[name] = d; src['cat'] += 1; placed.append((s['x'], s['z'], f, bk, c))
for nm, d in out.items():
    if d.get('src') == 'photo':
        hit = next((v for k, v in PHOTO.items() if v.get('name') == nm), None)
        if hit and 'img' in hit: d['src'] = 'photo:' + str(hit['img'])
# ---------------------------------------------------------------- the Old Port, the piers and the Cité Multimédia: a sign of its own (data/signs_unique.py)
# its real logo (assets/logos) or a mark designed for it, and a Google Font no other sign uses. Fronts of one business share one design.
u_p = os.path.join(HERE, 'signs_unique.json')
UNIQ = json.load(open(u_p))['signs'] if os.path.exists(u_p) else {}
LOGO_META = json.load(open(os.path.join(HERE, 'logos_meta.json'))) if os.path.exists(os.path.join(HERE, 'logos_meta.json')) else {}
for nm, u in UNIQ.items():
    if nm not in out: continue
    d = out[nm]; v = VISION.get(nm)
    for k in ('i', 'f'): d.pop(k, None)
    gf = list(u['gf'])
    if v and v.get('t'):  # the words as read off the photo keep their case
        letters = re.sub(r'[^A-Za-zÀ-ÿ]', '', v['t']); gf[3] = 'u' if letters and letters == letters.upper() else ''
        if not gf[3]: gf[4] = 0
    d['gf'] = gf; d['id'] = u['id']
    if u.get('lo'):
        d['lo'] = u['lo']; d['lm'] = u['lm']; d['lk'] = u['lk']
        for k in ('lc', 'lw'):
            if k in u: d[k] = u[k]
        if not v and d.get('src') != 'brand' and u.get('lc'): d['c'] = u['lc']
        d['c2'] = u.get('lc2') or d.get('c2') or d['c']
        asp = LOGO_META.get(u['lo'].rsplit('.', 1)[0], {}).get('asp', 1)
        if d.get('pj') == 'disc' and (u['lm'] == 'full' or asp > 1.15): d['pj'] = 'blade'  # (the disc shows the square beside the words)
    else:
        d['mk'] = u['mk']; d['mc'] = u['mc']; d['mc2'] = u['mc2']
    d['src'] = (d.get('src') or 'cat') + ('+logo' if u.get('lo') else '+mark')
# one business, one design: every front of a group takes its first front's
by_id = {}
for nm in sorted(UNIQ, key=lambda n: (slug_of(n) != UNIQ[n]['id'], n)):
    if nm in out: by_id.setdefault(UNIQ[nm]['id'], nm)
for nm, u in UNIQ.items():
    if nm in out and by_id[u['id']] != nm: out[nm] = dict(out[by_id[u['id']]])

# ---------------------------------------------------------------- the plate behind every sign, and the neon round its way in (bizsigns.js plate(), entrance())
# pl [shape, border, ornament, material], pc plate colour, rc rim colour; en [door outline, windows, accent, motif], ec [tube colour, second tube colour].
# The plate is a dark enamel, stained wood, iron or lacquer board whose hue keeps clear of the tube's, so the lettering stands out on it.
# In the Old Port, the piers and the Cité Multimédia no two businesses share the whole set (check_unique); elsewhere neighbours differ in shape and door.
import colorsys
PL_SHAPE = ['rect', 'round', 'pill', 'oval', 'arch', 'shield', 'banner', 'oct', 'tab', 'ticket']
PL_BORDER = ['rim', 'bevel', 'neon', 'double', 'studs', 'gilt', 'thin']
PL_ORN = ['none', 'finial', 'rosettes', 'brackets', 'stars', 'scrolls', 'bar', 'crest', 'dots']
EN_DOOR = ['frame', 'arch', 'double', 'marquee', 'step', 'rays', 'dots', 'chevron', 'swag']
EN_WIN = ['outline', 'corners', 'sill', 'motif', 'motif2', 'arch', 'none']
EN_ACC = ['none', 'underline', 'pilasters', 'wave', 'zigzag', 'stars', 'beads']
PLATES = {  # material: plate colours
    'enamel': ['#101c3c', '#0c1024', '#4a0c14', '#3c0a1e', '#0c2c1a', '#163a20', '#06302e', '#0a2836', '#2c1030', '#3a1440', '#0e2060', '#4a1c0c', '#1e2630'],
    'wood': ['#3a2414', '#2a1a10', '#1e2a1c', '#3a1612', '#24180e', '#2e2016'],
    'iron': ['#18191d', '#0b0b0f', '#1e2630', '#1a1612'],
    'lacquer': ['#5a0a14', '#0e2a6a', '#06403a', '#3a0a4a', '#1a3a10', '#4a2a06']}
RIMS = {'enamel': ['#eadfc4', '#f0f0ee', '#c8ccd4', '@c2'], 'wood': ['#c09040', '#1a120a', '#8a5a2a', '#e0b850'], 'iron': ['#c8ccd4', '#b86a3a', '#2a2a2e', '@c2'],
        'lacquer': ['#e0b850', '#c09040', '#eadfc4', '@c2']}
TRADE_MOTIF = {'cafe': ['cup', 'bean', 'croissant', 'teapot', 'cake', 'moon', 'heart'], 'bakery': ['croissant', 'bread', 'cake', 'cup', 'fleur'],
               'bar': ['cocktail', 'wine', 'beer', 'bottle', 'moon', 'star', 'music'], 'pub': ['beer', 'crown', 'anchor', 'star'], 'wine': ['wine', 'grapes', 'bottle'],
               'hotel': ['bell', 'key2', 'crown', 'star', 'moon', 'bed'], 'gallery': ['palette', 'brush', 'frame', 'eye', 'star'], 'museum': ['bank', 'fleur', 'star'],
               'office': ['briefcase', 'globe', 'key', 'office'], 'jewel': ['diamond', 'ring', 'crown'], 'fashion': ['hanger', 'dress', 'bag', 'heel'], 'shop': ['bag', 'tag', 'gift', 'star', 'heart', 'diamond'],
               'souvenir': ['leaf', 'fleur', 'gift'], 'theatre': ['masks', 'ticket', 'film', 'star'], 'music': ['music', 'guitar']}
GENERIC_MOTIF = ['star', 'heart', 'moon', 'sun', 'diamond', 'fleur', 'crown', 'flower', 'leaf2', 'bolt', 'wave', 'arrow']

def hsl_of(h):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hh, l, s = colorsys.rgb_to_hls(r, g, b); return hh * 360, s, l

def plate_colour(name, mat, tube):
    """a dark plate whose hue keeps clear of the tube's (a pale or white tube takes any colour)"""
    th, ts, tl = hsl_of(tube)
    def score(p):
        ph, ps, pl = hsl_of(p)
        if ts < 0.25 or ps < 0.25: return 0.65 + (0.2 if ps >= 0.25 else 0)
        dh = abs(th - ph) % 360; dh = min(dh, 360 - dh)
        return dh / 180
    cands = sorted(PLATES[mat], key=lambda p: -score(p) - H(name, 'pc' + p) * 0.35)
    return cands[0]

def motifs_for(name, cat, d):
    k = kind_of(name, cat)
    lst = list(TRADE_MOTIF.get(k) or [])
    if not lst:
        lst = [i for i in STY.get(k, STY['shop'])[0] if i not in ('arches', 'circlek', 'hsbc', 'bmo', 'siren', 'domino', 'owl', 'bun')]
    if d.get('mk') and d['mk'].get('g'): lst = [d['mk']['g']] + lst
    return lst + GENERIC_MOTIF

def dress(name, cat, d, near, used):
    """the plate and the entrance's neon: tries combinations in an order of its own (hash of the name) until it finds one no other business
    of the area has (used), avoiding the shapes and door outlines of the signs within 40 m (near)"""
    bk = d.get('bk') or 'box'
    mat = 'wood' if bk == 'wood' else 'iron' if bk in ('raceway', 'box') and H(name, 'mi') < 0.5 else 'lacquer' if H(name, 'ml') < 0.3 else 'enamel'
    pc = plate_colour(name, mat, d.get('c') or '#ffffff')
    rim = RIMS[mat][int(H(name, 'rim') * len(RIMS[mat]))]
    if bk == 'brass': rim = '#c09040'
    if rim == '@c2': rim = d.get('c2') or d.get('c') or '#eadfc4'
    mot = motifs_for(name, cat, d)
    order = lambda lst, key: sorted(lst, key=lambda v: H(name, key + v))
    nsh = {n[0] for n in near}; ndo = {n[1] for n in near}
    shapes = [s for s in order(PL_SHAPE, 'sh') if s not in nsh] + [s for s in order(PL_SHAPE, 'sh') if s in nsh]
    doors = [s for s in order(EN_DOOR, 'do') if s not in ndo] + [s for s in order(EN_DOOR, 'do') if s in ndo]
    borders, orns, wins, accs = order(PL_BORDER, 'bd'), order(PL_ORN, 'or'), order(EN_WIN, 'wi'), order(EN_ACC, 'ac')
    mots = mot[:3] + order(mot[3:], 'mo')
    for i in range(4000):  # (walks the combinations from the business's own first choice outward)
        a = [shapes[i % len(shapes)], borders[(i // 3) % len(borders)], orns[(i // 7) % len(orns)], doors[(i // 2) % len(doors)],
             wins[(i // 5) % len(wins)], accs[(i // 11) % len(accs)], mots[(i // 13) % len(mots)]]
        key = '|'.join(a)
        if used is None or key not in used: break
    if used is not None: used.add(key)
    c = d.get('c') or '#ffffff'; c2 = d.get('c2') or c
    if c2.lower() == c.lower(): c2 = d.get('mc2') or d.get('mc') or ('#ffd27a' if hsl_of(c)[2] > 0.8 else '#f4f0e0')
    d['pl'] = [a[0], a[1], a[2], mat]; d['pc'] = pc; d['rc'] = rim
    d['en'] = [a[3], a[4], a[5], a[6]]; d['ec'] = [c, c2]
    return key

POS = {}
for s in signs: POS.setdefault(s['name'], (s['x'], s['z'], s['cat']))
USED, KEY_OF, placed_d = set(), {}, []
for gid_first in sorted(out, key=lambda n: (POS.get(n, (0, 0))[1] // 60, POS.get(n, (0, 0))[0])):
    d = out[gid_first]
    if 'gf' in d and d['id'] in KEY_OF: continue  # (one business, one dress: its other fronts copy it below)
    x, z, cat = POS.get(gid_first, (0, 0, 'shop'))
    near = [(p[2], p[3]) for p in placed_d if math.hypot(p[0] - x, p[1] - z) < 40]
    k = dress(gid_first, cat, d, near, USED if 'gf' in d else None)
    if 'gf' in d: KEY_OF[d['id']] = (k, gid_first)
    placed_d.append((x, z, d['pl'][0], d['en'][0]))
for nm, d in out.items():
    if 'gf' in d and KEY_OF[d['id']][1] != nm:
        src_d = out[KEY_OF[d['id']][1]]
        for k in ('pl', 'pc', 'rc', 'en', 'ec'): d[k] = src_d[k]
# brands whose colours are known: McDonald's yellow on a red plate, IGA red on a white-rimmed charcoal plate
for nm, d in out.items():
    if re.match(r"^mcdonald", nm, re.I): d['pc'] = '#7a0a10'; d['rc'] = '#ffc72c'; d['ec'] = ['#ffc72c', '#ff3a2a']; d['en'] = d['en'][:3] + ['fries']
    if re.match(r"^iga$", nm, re.I): d['pc'] = '#14161c'; d['rc'] = '#f0f0ee'; d['ec'] = ['#ff1a2a', '#f0f0ee']; d['en'] = d['en'][:3] + ['cart']

def legacy_families():
    """the Google Font families the rest of the town shares (bizsigns.js GF)"""
    js = open(os.path.join(HERE, '..', 'js', 'bizsigns.js'), encoding='utf-8').read()
    m = re.search(r"const GF='([^']*)'", js)
    return {x.split(':')[0].replace('+', ' ') for x in m.group(1).split('|')} if m else set()

def check_unique(out):
    """fails (exit 1) if two businesses of the area share an icon (a logo file, a near-identical logo, or a designed mark) or a lettering
    (a font family, or a font-style key: family|weight|italic|case|spacing), or if one of them still wears a stock icon or a shared face"""
    legacy = legacy_families(); fam, sty, ico, drs, bad = {}, {}, {}, {}, []
    for nm, d in out.items():
        if 'gf' not in d: continue
        gid = d['id']; gf = d['gf']
        if any(gf[0] == l or gf[0].startswith(l + ' ') for l in legacy): bad.append('%s: font %s is (a cut of) one the rest of town uses' % (nm, gf[0]))
        if d.get('i'): bad.append('%s: still a stock icon (%s)' % (nm, d['i']))
        if not d.get('lo') and not d.get('mk'): bad.append('%s: neither a logo nor a mark' % nm)
        ik = 'logo:' + d['lo'] if d.get('lo') else 'mark:%s|%s|%s' % (d['mk']['s'], d['mk'].get('g') or '', d['mk'].get('m') or '')
        if not d.get('pl') or not d.get('en'): bad.append('%s: no plate or entrance neon' % nm); continue
        dk = '|'.join(d['pl'][:3] + d['en'])  # (plate shape, border, ornament; door outline, windows, accent, motif)
        for tab, k, what in ((fam, gf[0], 'font family'), (sty, '|'.join(str(x) for x in gf[:5]), 'font style'), (ico, ik, 'icon'), (drs, dk, 'plate and entrance')):
            if tab.setdefault(k, (gid, nm))[0] != gid: bad.append('%s %s shared by %s and %s' % (what, k, tab[k][1], nm))
    files = {}
    for nm, d in out.items():
        if d.get('lo') and d['lo'].rsplit('.', 1)[0] in LOGO_META: files.setdefault(d['lo'], d['id'])
    fl = [(f, gid, int(LOGO_META[f.rsplit('.', 1)[0]]['dh'], 16)) for f, gid in files.items() if 'dh' in LOGO_META.get(f.rsplit('.', 1)[0], {})]
    for i, (fa, ga, ha) in enumerate(fl):
        for fb, gb, hb in fl[i + 1:]:
            if ga != gb and bin(ha ^ hb).count('1') <= 5: bad.append('logos %s and %s look the same' % (fa, fb))
    if bad: raise SystemExit('UNIQUENESS CHECK FAILED (%d):\n  ' % len(bad) + '\n  '.join(bad))
    n = len({d['id'] for d in out.values() if 'gf' in d})
    print('uniqueness check passed: %d businesses in the area, %d fonts, %d icons (%d real logos, %d designed marks), %d plate and entrance sets, none shared' % (
        n, len(fam), len(ico), sum(1 for k in ico if k.startswith('logo:')), sum(1 for k in ico if k.startswith('mark:')), len(drs)))
check_unique(out)

json.dump({'note': 'Neon sign designs, one per business: see data/signs_build.py. src photo:<Mapillary image id> (read off the street photo), brand (the chain\'s own sign), cat (from the trade and the name).',
           'signs': out}, open(os.path.join(HERE, 'signs.json'), 'w'), ensure_ascii=False, indent=0)
print('designs', len(out), src)
