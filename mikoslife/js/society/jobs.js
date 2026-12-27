// Who works the streets: job groups, and inside each group the roles people play out there (2026-12-05).
// Plain data for js/society.js. No imports. Every role is one kind of person the engine can seed along a street.
//
// A role, as the engine reads it (every field is filled in by R below, so the engine never needs a default):
//   id        unique across all groups; also the key into js/society/lines.js LINES (lines: id)
//   name      plain words
//   places    where they work: PLACES keys (street, curb, square, quay, park, alley, shopfront, terrace, construction, market, metro,
//             church, port, river, stage, school, hospital, office, bar, busstop, bikepath, parking, rooftop)
//   hours     [[start,end],...] 24 h, end may be smaller than start (wraps midnight: [22,4])
//   days      'all' | 'week' | 'weekend'
//   wx        'any' (works in all weather) | 'dry' (not in rain or snow) | 'snow' (only when it snows or lies) | 'rain'
//   season    'all' | 'winter' | 'summer' (summer = May to September, winter = December to March)
//   count     [min,max] people per 100 m of a matching place, before the crew is added (0.05 = one every two kilometres)
//   crew      [min,max] how many stand together when one is placed (solo = [1,1]); the first is the lead
//   age       'adult' | 'young' | 'old' | 'kid' | 'any'
//   outfit    { style: a chars2d.js STY key (y2k street indie alt smart sporty work classic kids), tags: [...], colors: [...] }
//             tags the figure generator maps or skips: hi-vis hardhat apron chef suit formal uniform-blue uniform-navy uniform-black
//             scrubs overalls cap beret tuque toque vest lanyard backpack helmet raincoat parka gloves costume makeup sporty
//             y2k indie streetwear tool-belt headset name-tag sash
//   props     hand-held or nearby things (people.js / chars2d.js names where they exist; the rest are in NEW_PROPS)
//   activities [{ clip, sec:[min,max], move: 'stay'|'wander'|'patrol'|'route', weight }]: what they do, picked by weight;
//             stay = on the spot, wander = drift a few metres, patrol = walk a short beat and back, route = go somewhere along the street
//   interacts role ids they talk to or work beside (the engine pairs them when both are near)
//   lines     key into LINES (the role's id)
//
// Clips: the names in chars2d.js humanClips() and its act table. The few clips a job wants that don't exist yet are in
// NEW_CLIPS with the nearest existing clip to play until they're drawn (the same idea as chars2d.js LIFE_FALL).

const acts=s=>s.split(',').map(t=>{const [clip,sec,move,w]=t.trim().split(/\s+/);const [a,b]=sec.split('-').map(Number);return {clip,sec:[a,b],move,weight:+w};});
const R=(id,name,places,hours,o={})=>{const f=(o.fit||'street||').split('|');return {id,name,places:places.split(' '),hours,
  days:o.days||'all',wx:o.wx||'dry',season:o.season||'all',count:o.count||[0.1,0.4],crew:o.crew||[1,1],age:o.age||'adult',
  outfit:{style:f[0],tags:f[1]?f[1].split(' '):[],colors:f[2]?f[2].split(' '):[]},
  props:o.props?o.props.split(' '):[],activities:acts(o.acts||'idle 5-15 stay 1, look 5-12 stay 1'),
  interacts:o.with?o.with.split(' '):[],lines:id};};
const G=(id,name,roles)=>({id,name,roles});

// ---------------------------------------------------------------- the place kinds, and npclife.js spots they map onto
/* at: the npclife.js ACTS spot words (bench park square quay wall curb lane walk); the engine finds a street's matching stretch by these */
export const PLACES={
  street:{at:'walk curb'},curb:{at:'curb wall',note:'a kerb or a front step to sit on'},square:{at:'square'},quay:{at:'quay'},park:{at:'park bench'},alley:{at:'lane'},shopfront:{at:'wall'},
  terrace:{at:'wall curb'},construction:{at:'walk curb',note:'a fenced stretch: the engine marks a few blocks as works'},
  market:{at:'square wall',note:'Bonsecours, the Old Port stalls, any square with stalls'},metro:{at:'wall walk',note:'by a métro entrance'},
  church:{at:'wall square',note:'steps and parvis of a church'},port:{at:'quay',note:'the working quays, the terminal, the grain silo side'},
  river:{at:'quay',note:'the water edge itself: boats, ramps, the basins'},stage:{at:'square park',note:'festival grounds, a show circle'},
  school:{at:'walk wall',note:'a school, college or university door'},hospital:{at:'wall walk'},office:{at:'wall walk',note:'office lobbies, towers'},
  bar:{at:'wall lane',note:'bar and club doors'},busstop:{at:'curb'},bikepath:{at:'walk quay'},parking:{at:'curb lane'},rooftop:{at:'wall',note:'seen from the street'}};

// ---------------------------------------------------------------- the groups
export const GROUPS=[
G('streetclean','Street cleaning',[
  R('sweeper','Street sweeper','street square alley',[[5,13]],{wx:'any',count:[0.2,0.6],fit:'work|hi-vis cap|orange navy',props:'broom cart',acts:'sweep 20-60 wander 5, idle 4-10 stay 1, sip 5-10 stay 1, talk 6-12 stay 1',with:'litterPicker binCrew shopkeeper'}),
  R('litterPicker','Litter picker','street square park quay',[[6,15]],{wx:'any',count:[0.1,0.4],fit:'work|hi-vis gloves|green navy',props:'grabber bag',acts:'pick 6-14 wander 5, walkBag 10-20 route 2, idle 4-8 stay 1',with:'sweeper parkGardener'}),
  R('pressureWasher','Pressure washer','square street alley',[[5,10]],{days:'week',count:[0.03,0.1],crew:[1,2],fit:'work|hi-vis gloves overalls|orange',props:'hose',acts:'hose 20-50 wander 5, idle 5-10 stay 1',with:'sweeper'}),
  R('graffitiRemover','Graffiti remover','alley street shopfront',[[7,15]],{days:'week',count:[0.03,0.1],crew:[1,2],fit:'work|overalls gloves|navy white',props:'rag bucket',acts:'wipe 20-40 stay 5, idle 4-8 stay 1, talk 6-10 stay 1',with:'shopkeeper sprayArtist'}),
  R('streetSweeperDriver','Sweeper truck driver on foot','street',[[4,9]],{wx:'any',count:[0.02,0.06],fit:'work|hi-vis|orange',props:'coffee',acts:'sip 6-12 stay 2, idle 5-10 stay 1, stretch 4-6 stay 1',with:'sweeper'})]),
G('waste','Waste and recycling',[
  R('binCrew','Garbage collector','street alley',[[6,12]],{days:'week',wx:'any',count:[0.05,0.15],crew:[2,3],fit:'work|hi-vis gloves|lime navy',props:'bin',acts:'walkBox 6-12 route 4, idleBox 3-6 stay 2, talk 5-8 stay 1',with:'recycleCrew sweeper'}),
  R('recycleCrew','Recycling collector','street alley',[[7,13]],{days:'week',wx:'any',count:[0.04,0.12],crew:[2,2],fit:'work|hi-vis gloves|blue',props:'bin',acts:'walkBox 6-12 route 4, idleBox 3-6 stay 2, laugh 2-4 stay 1',with:'binCrew'}),
  R('compostCrew','Compost collector','street',[[7,12]],{days:'week',wx:'any',count:[0.02,0.08],crew:[1,2],fit:'work|hi-vis gloves|brown',props:'bin',acts:'walkBox 6-12 route 4, idle 3-6 stay 1',with:'binCrew'}),
  R('bottleCollector','Bottle collector','street park alley',[[9,23]],{wx:'any',count:[0.03,0.1],age:'any',fit:'classic||grey brown',props:'bag cart',acts:'pick 6-12 wander 4, walkBag 10-20 route 3, idle 4-8 stay 1',with:'depanneurClerk'})]),
G('snow','Snow removal',[
  R('snowShoveler','Sidewalk shoveler','street shopfront',[[5,12]],{wx:'snow',season:'winter',count:[0.3,1],fit:'work|tuque gloves parka|red black',props:'shovel',acts:'shovel 15-40 wander 5, puff 3-6 stay 1, idle 3-8 stay 1',with:'saltSpreader shopkeeper'}),
  R('saltSpreader','Salt spreader','street square metro',[[5,11]],{wx:'snow',season:'winter',count:[0.1,0.3],fit:'work|hi-vis tuque|orange',props:'bucket',acts:'throw 6-14 wander 4, walk 8-14 route 2, idle 3-6 stay 1',with:'snowShoveler'}),
  R('snowLoaderSpotter','Snow loader spotter','street',[[22,6]],{wx:'snow',season:'winter',count:[0.03,0.1],crew:[1,2],fit:'work|hi-vis hardhat parka|orange',props:'flag',acts:'flag 10-30 stay 4, wave 3-6 stay 1, sip 5-10 stay 1',with:'snowPlowDriver'}),
  R('snowPlowDriver','Plow driver on a break','street',[[0,24]],{wx:'snow',season:'winter',count:[0.02,0.05],fit:'work|hi-vis tuque|orange',props:'coffee',acts:'sip 6-12 stay 3, stretch 3-6 stay 1, idlePhone 5-10 stay 1',with:'snowLoaderSpotter'}),
  R('roofSnowClearer','Roof snow clearer','street rooftop',[[8,16]],{wx:'snow',season:'winter',count:[0.02,0.06],crew:[2,2],fit:'work|hi-vis hardhat|yellow',props:'shovel cone',acts:'flag 10-20 stay 3, look 5-10 stay 2, shovel 10-20 stay 2',with:'snowShoveler'})]),
G('roadworks','Road works',[
  R('flagger','Flagger','street construction',[[6,17]],{days:'week',wx:'any',count:[0.05,0.2],fit:'work|hi-vis hardhat|orange',props:'stopSign',acts:'flag 15-40 stay 5, wave 2-4 stay 1, idle 4-8 stay 1, sip 4-8 stay 1',with:'conePlacer jackhammerOp siteForeman'}),
  R('conePlacer','Cone setter','street construction',[[5,9],[15,19]],{days:'week',wx:'any',count:[0.05,0.2],crew:[1,2],fit:'work|hi-vis hardhat|orange',props:'cone',acts:'carryCone 6-12 route 4, kneelSet 3-6 stay 2, look 3-6 stay 1',with:'flagger'}),
  R('jackhammerOp','Jackhammer operator','construction street',[[7,16]],{days:'week',wx:'any',count:[0.03,0.1],fit:'work|hi-vis hardhat gloves|orange',props:'jackhammer',acts:'jackhammer 15-40 stay 5, puff 3-6 stay 1, sip 5-10 stay 1',with:'flagger asphaltCrew'}),
  R('asphaltCrew','Asphalt crew','construction street',[[7,17]],{days:'week',wx:'dry',count:[0.03,0.1],crew:[2,4],fit:'work|hi-vis hardhat|orange navy',props:'rake shovel',acts:'rake 10-30 wander 4, shovel 10-20 wander 2, idle 4-8 stay 1, talk 5-10 stay 1',with:'jackhammerOp flagger'}),
  R('lineMarker','Line painter','street',[[22,5]],{days:'week',wx:'dry',season:'summer',count:[0.02,0.06],crew:[2,2],fit:'work|hi-vis|orange white',props:'cone',acts:'pushCart 10-30 route 4, kneelSet 4-8 stay 1, idle 3-6 stay 1',with:'flagger'}),
  R('potholeCrew','Pothole patcher','street',[[7,16]],{days:'week',wx:'any',count:[0.03,0.1],crew:[2,3],fit:'work|hi-vis hardhat|orange',props:'shovel',acts:'shovel 10-25 stay 4, stamp 4-8 stay 2, talk 5-10 stay 1',with:'flagger'})]),
G('building','Building sites',[
  R('bricklayer','Bricklayer','construction',[[7,16]],{days:'week',count:[0.05,0.2],crew:[1,3],fit:'work|hardhat hi-vis gloves|grey',props:'trowel',acts:'trowel 15-40 stay 5, idleBox 4-8 stay 1, talk 4-8 stay 1',with:'siteForeman scaffolder'}),
  R('scaffolder','Scaffolder','construction street',[[7,16]],{days:'week',count:[0.04,0.15],crew:[2,3],fit:'work|hardhat hi-vis harness|orange',props:'pole',acts:'carryPole 8-14 route 3, hammer 6-12 stay 2, look 3-6 stay 1',with:'bricklayer siteForeman'}),
  R('craneSignaler','Crane signaller','construction',[[7,17]],{days:'week',count:[0.02,0.06],fit:'work|hardhat hi-vis headset|orange',props:'radio',acts:'signal 10-30 stay 5, point 3-6 stay 2, talkRadio 4-8 stay 2',with:'siteForeman'}),
  R('siteForeman','Site foreman','construction',[[6,17]],{days:'week',count:[0.02,0.08],fit:'work|hardhat hi-vis|white',props:'clipboard phone',acts:'clipboard 10-20 patrol 4, point 3-6 stay 2, call 6-12 patrol 2, armsX 4-8 stay 1',with:'bricklayer craneSignaler concretePourer buildingInspector'}),
  R('concretePourer','Concrete finisher','construction',[[6,15]],{days:'week',count:[0.03,0.1],crew:[2,3],fit:'work|hardhat hi-vis boots|grey',props:'trowel',acts:'kneelSet 10-25 stay 4, rake 8-14 wander 2, puff 3-6 stay 1',with:'siteForeman'}),
  R('siteLabourer','Labourer','construction street',[[7,16]],{days:'week',count:[0.05,0.2],crew:[1,2],fit:'work|hardhat hi-vis|orange',props:'box',acts:'walkBox 8-14 route 4, idleBox 4-8 stay 1, sip 5-10 stay 1, talk 4-8 stay 1',with:'siteForeman bricklayer'}),
  R('siteLunch','Workers on lunch','construction street curb',[[11,13]],{days:'week',count:[0.05,0.15],crew:[2,4],fit:'work|hardhat hi-vis|orange',props:'bite coffee',acts:'curbEat 20-40 stay 4, curbTalk 10-20 stay 2, curbLaugh 3-6 stay 1',with:'siteLabourer'})]),
G('facade','Facade restoration',[
  R('stonemason','Stonemason','construction street church',[[7,16]],{days:'week',count:[0.02,0.08],fit:'work|apron gloves|grey cream',props:'chisel',acts:'chisel 15-30 stay 5, look 4-8 stay 1, wipe 4-8 stay 1',with:'facadeCleaner siteForeman'}),
  R('facadeCleaner','Facade cleaner','street construction',[[7,15]],{days:'week',count:[0.02,0.08],crew:[1,2],fit:'work|hi-vis harness|orange',props:'hose',acts:'hose 15-30 wander 4, look 3-6 stay 1',with:'stonemason'}),
  R('heritageArchitect','Heritage architect','street square church',[[9,17]],{days:'week',count:[0.01,0.04],fit:'smart|scarf|black camel',props:'clipboard',acts:'clipboard 10-20 patrol 3, point 3-6 stay 2, photo 4-8 stay 1',with:'stonemason siteForeman'})]),
G('utilities','Utilities',[
  R('hydroLineman','Power line worker','street',[[7,17]],{days:'week',wx:'any',count:[0.02,0.06],crew:[2,3],fit:'work|hardhat hi-vis gloves|orange',props:'radio',acts:'look 6-12 stay 3, signal 6-10 stay 2, talkRadio 4-8 stay 1',with:'flagger'}),
  R('waterMainCrew','Water main crew','street construction',[[7,17]],{days:'week',wx:'any',count:[0.02,0.08],crew:[2,4],fit:'work|hardhat hi-vis boots|orange blue',props:'shovel wrench',acts:'shovel 10-20 stay 3, kneelSet 6-12 stay 2, look 4-8 stay 1, talk 4-8 stay 1',with:'flagger siteForeman'}),
  R('gasTech','Gas technician','street shopfront',[[8,17]],{days:'week',wx:'any',count:[0.02,0.06],fit:'work|uniform-blue cap|blue',props:'detector clipboard',acts:'scan 10-20 patrol 4, kneelSet 4-8 stay 1, clipboard 4-8 stay 1',with:'shopkeeper'}),
  R('telecomTech','Cable technician','street alley',[[8,17]],{days:'week',count:[0.03,0.08],fit:'work|tool-belt cap|navy',props:'ladder toolbox',acts:'ladder 15-30 stay 4, idlePhone 4-8 stay 1, kneelSet 4-8 stay 1',with:'buildingSuper'}),
  R('meterReader','Meter reader','street alley',[[8,16]],{days:'week',count:[0.02,0.06],fit:'work|lanyard|navy',props:'scanner',acts:'scan 6-12 route 4, walk 10-20 route 2',with:'buildingSuper'})]),
G('plumbing','Plumbers',[
  R('plumber','Plumber','street shopfront',[[7,18]],{days:'week',count:[0.03,0.1],fit:'work|overalls cap|blue',props:'toolbox wrench',acts:'walkBox 6-12 route 3, kneelSet 6-12 stay 2, call 5-10 stay 2, idle 4-8 stay 1',with:'plumberApprentice buildingSuper'}),
  R('plumberApprentice','Plumber\'s apprentice','street shopfront',[[7,17]],{days:'week',count:[0.02,0.06],age:'young',fit:'work|overalls cap|blue',props:'box pipe',acts:'walkBox 6-12 route 4, idleBox 4-8 stay 2, idlePhone 4-8 stay 1',with:'plumber'})]),
G('electric','Electricians',[
  R('electrician','Electrician','street shopfront construction',[[7,17]],{days:'week',count:[0.03,0.1],fit:'work|tool-belt cap|navy yellow',props:'toolbox ladder',acts:'ladder 10-20 stay 3, walkBox 6-12 route 2, scan 4-8 stay 1, call 4-8 stay 1',with:'siteForeman signTech'}),
  R('signTech','Neon sign repairer','shopfront street',[[9,18]],{days:'week',count:[0.01,0.05],fit:'work|tool-belt|black',props:'ladder toolbox',acts:'ladder 15-30 stay 4, look 4-8 stay 1, talk 4-8 stay 1',with:'shopkeeper electrician'}),
  R('lampTech','Street lamp technician','street square',[[9,16]],{days:'week',count:[0.01,0.04],crew:[1,2],fit:'work|hardhat hi-vis|orange',props:'ladder',acts:'ladder 15-25 stay 3, look 4-8 stay 2',with:'flagger'})]),
G('glazing','Glaziers',[
  R('glazier','Glazier','shopfront street',[[8,17]],{days:'week',count:[0.02,0.06],crew:[2,2],fit:'work|gloves|grey',props:'glassPane suction',acts:'carryPane 8-14 route 3, holdPane 10-20 stay 3, wipe 4-8 stay 1',with:'shopkeeper windowDresser'}),
  R('windowRepair','Window repairer','shopfront street',[[8,17]],{days:'week',count:[0.02,0.06],fit:'work|tool-belt|navy',props:'toolbox',acts:'wipe 10-20 stay 3, kneelSet 4-8 stay 1, talk 4-8 stay 1',with:'glazier'})]),
G('roofing','Roofers',[
  R('roofer','Roofer','street rooftop',[[7,16]],{days:'week',season:'summer',count:[0.02,0.06],crew:[2,3],fit:'work|harness cap|black',props:'ladder hammer',acts:'ladder 10-20 stay 3, hammer 8-14 stay 2, sip 4-8 stay 1, look 4-8 stay 1',with:'roofHelper'}),
  R('roofHelper','Roofer\'s helper','street',[[7,16]],{days:'week',season:'summer',count:[0.02,0.06],age:'young',fit:'work|cap|grey',props:'box',acts:'walkBox 6-12 route 4, look 4-8 stay 2, sip 4-8 stay 1',with:'roofer'})]),
G('locks','Locksmiths',[
  R('locksmith','Locksmith','shopfront street',[[8,22]],{count:[0.01,0.05],fit:'work|tool-belt|navy',props:'toolbox',acts:'kneelSet 10-20 stay 4, talk 4-8 stay 1, call 4-8 stay 1',with:'lockedOut'}),
  R('lockedOut','Locked-out neighbour','street shopfront',[[7,24]],{count:[0.01,0.04],age:'any',fit:'street||',props:'phone',acts:'call 6-12 patrol 3, armsX 4-8 stay 2, look 4-8 stay 1',with:'locksmith'})]),
G('painting','House and sign painters',[
  R('housePainter','House painter','street shopfront',[[7,17]],{days:'week',season:'summer',count:[0.02,0.08],crew:[1,2],fit:'work|overalls cap|white',props:'roller ladder',acts:'roll 15-30 stay 5, ladder 8-14 stay 2, sip 4-8 stay 1',with:'buildingSuper'}),
  R('signPainter','Sign painter','shopfront',[[9,17]],{days:'week',count:[0.01,0.03],fit:'indie|apron|black',props:'brush',acts:'paintS 15-40 stay 5, look 4-8 stay 1',with:'shopkeeper'})]),
G('carpentry','Carpenters',[
  R('carpenter','Carpenter','street construction shopfront',[[7,16]],{days:'week',count:[0.02,0.08],fit:'work|tool-belt|tan',props:'saw plank',acts:'saw 10-20 stay 3, hammer 6-12 stay 2, carryPole 6-12 route 1',with:'siteForeman'}),
  R('terraceBuilder','Terrace builder','terrace street',[[7,16]],{days:'week',season:'summer',count:[0.01,0.05],crew:[2,3],fit:'work|tool-belt cap|tan',props:'plank',acts:'carryPole 6-12 route 3, hammer 8-14 stay 3, kneelSet 4-8 stay 1',with:'restaurantOwner'})]),
G('moving','Moving',[
  R('moverPro','Mover','street',[[7,19]],{wx:'any',count:[0.03,0.12],crew:[2,3],fit:'work|gloves|navy',props:'box dolly',acts:'walkBox 6-12 route 5, idleBox 3-6 stay 2, puff 3-6 stay 1, talk 3-6 stay 1',with:'movingFamily'}),
  R('movingFamily','Family moving house','street',[[8,21]],{count:[0.02,0.08],crew:[2,4],age:'any',fit:'street||',props:'box lamp',acts:'walkBox 6-12 route 4, idleBox 4-8 stay 2, puff 3-6 stay 1, laugh 2-4 stay 1',with:'moverPro'}),
  R('movingDayFriend','Friend helping move','street',[[9,20]],{count:[0.02,0.06],crew:[1,3],age:'young',fit:'street||',props:'box couch',acts:'walkBox 6-12 route 4, puff 3-6 stay 2, sip 4-8 stay 1',with:'movingFamily'})]),
G('cafes','Cafés',[
  R('barista','Barista on the step','shopfront terrace',[[6,18]],{count:[0.05,0.2],age:'young',fit:'indie|apron|black brown',props:'cup rag',acts:'wipe 6-12 stay 3, sip 5-10 stay 1, smoke 4-8 stay 1, talk 4-8 stay 1',with:'cafeRegular cafeOwner'}),
  R('cafeOwner','Café owner','shopfront terrace',[[6,17]],{count:[0.02,0.08],age:'any',fit:'classic|apron|cream',props:'cup',acts:'armsX 6-12 stay 2, wipe 4-8 stay 1, talk 5-10 stay 2',with:'barista cafeRegular deliveryTrucker'}),
  R('cafeRegular','Café regular','terrace shopfront',[[7,13]],{count:[0.1,0.3],age:'any',fit:'indie||',props:'cup book',acts:'sitSip 10-30 stay 4, book 10-30 stay 2, sitLook 6-12 stay 1',with:'barista'}),
  R('laptopNomad','Laptop at the window','terrace',[[8,17]],{count:[0.05,0.2],age:'young',fit:'indie|headset|',props:'laptop cup',acts:'type 20-60 stay 5, sitSip 5-10 stay 1, sitStretch 3-6 stay 1',with:'barista'})]),
G('bakery','Bakeries',[
  R('baker','Baker','shopfront alley',[[3,11]],{count:[0.02,0.08],fit:'work|chef apron|white',props:'tray bread',acts:'tray 6-12 stay 2, smoke 4-8 stay 1, stretch 3-6 stay 1, sip 4-8 stay 1',with:'bakeryClerk deliveryTrucker'}),
  R('bakeryClerk','Bakery clerk','shopfront',[[6,18]],{count:[0.02,0.08],age:'young',fit:'classic|apron|cream',props:'bag',acts:'wipe 6-12 stay 2, idle 4-8 stay 1, talk 4-8 stay 1',with:'baker cafeRegular'}),
  R('bagelRoller','Bagel roller','shopfront',[[0,24]],{count:[0.01,0.04],fit:'work|apron|white',props:'tray',acts:'tray 6-12 stay 2, sip 4-8 stay 1, idle 4-8 stay 1',with:'baker'})]),
G('restaurants','Restaurants',[
  R('waiter','Waiter on a break','shopfront alley terrace',[[11,24]],{count:[0.05,0.2],fit:'smart|apron|black white',props:'tray',acts:'tray 6-12 stay 2, leanW 6-12 stay 2, smoke 4-8 stay 1, idlePhone 4-8 stay 1',with:'chefBreak restaurantHost'}),
  R('chefBreak','Cook on a break','alley shopfront',[[10,24]],{count:[0.03,0.12],fit:'work|chef toque|white',props:'',acts:'smoke 5-10 stay 3, leanW 6-12 stay 2, idlePhone 4-8 stay 1, stretch 3-6 stay 1',with:'waiter dishwasher'}),
  R('dishwasher','Dishwasher on a break','alley',[[12,2]],{count:[0.02,0.08],age:'young',fit:'work|apron|white',props:'',acts:'curb 8-16 stay 3, curbPhone 6-12 stay 2, smoke 4-8 stay 1',with:'chefBreak'}),
  R('restaurantHost','Host at the door','shopfront terrace',[[11,23]],{count:[0.02,0.08],fit:'smart|formal|black',props:'menu',acts:'present 6-12 stay 3, wave 2-4 stay 1, idle 4-8 stay 2',with:'waiter tourist'}),
  R('restaurantOwner','Restaurant owner','shopfront terrace',[[9,24]],{count:[0.01,0.05],age:'any',fit:'smart||',props:'phone',acts:'armsX 6-12 stay 2, call 6-12 patrol 2, talk 5-10 stay 2',with:'waiter restaurantHost terraceBuilder'})]),
G('terraces','Terraces',[
  R('terraceServer','Terrace server','terrace',[[11,24]],{season:'summer',count:[0.1,0.3],age:'young',fit:'smart|apron|black',props:'tray',acts:'walkTray 6-12 patrol 4, tray 4-8 stay 2, talk 3-6 stay 1',with:'terraceDiner'}),
  R('terraceDiner','Terrace diner','terrace',[[11,24]],{season:'summer',count:[0.3,1],crew:[2,4],age:'any',fit:'indie||',props:'cup bite',acts:'sitEat 10-30 stay 3, sitTalk 10-30 stay 3, sitLaugh 3-6 stay 1, sitSip 6-12 stay 2',with:'terraceServer'}),
  R('terraceSetup','Terrace setup crew','terrace',[[8,11]],{season:'summer',count:[0.03,0.1],crew:[1,2],fit:'work|apron|black',props:'chair',acts:'carryChair 6-12 route 4, wipe 4-8 stay 2',with:'terraceServer'}),
  R('aperoCrowd','After-work drinks','terrace bar',[[16,20]],{days:'week',season:'summer',count:[0.2,0.6],crew:[2,5],fit:'smart||',props:'glass',acts:'sitSip 8-16 stay 3, sitTalk 10-20 stay 3, sitLaugh 3-6 stay 2',with:'terraceServer'})]),
G('bars','Bars and pubs',[
  R('bartender','Bartender out back','alley bar',[[16,3]],{count:[0.02,0.08],fit:'alt|apron|black',props:'rag',acts:'smoke 5-10 stay 3, leanW 6-12 stay 2, idlePhone 4-8 stay 1',with:'doorman barBack'}),
  R('doorman','Doorman','bar',[[20,3]],{wx:'any',count:[0.03,0.1],fit:'smart|uniform-black|black',props:'',acts:'armsX 15-40 stay 5, nod 2-4 stay 1, idle 6-12 stay 2',with:'clubber bartender'}),
  R('barBack','Bar back hauling kegs','alley bar',[[15,23]],{count:[0.01,0.05],age:'young',fit:'work||black',props:'keg',acts:'walkBox 6-12 route 4, idleBox 4-8 stay 2',with:'bartender beerDelivery'}),
  R('pubCrowd','Pub regulars','bar terrace',[[17,1]],{count:[0.1,0.4],crew:[2,4],fit:'classic||',props:'glass',acts:'sip 8-16 stay 3, talk 10-20 stay 3, laugh 3-6 stay 1',with:'bartender'}),
  R('triviaTeam','Trivia team out for air','bar',[[20,23]],{days:'week',count:[0.02,0.06],crew:[3,4],fit:'indie||',props:'pen',acts:'talk 8-16 stay 4, laugh 3-6 stay 2, shrug 2-4 stay 1',with:'bartender'})]),
G('latefood','Late night food',[
  R('poutineCook','Poutine cook','shopfront alley',[[11,4]],{count:[0.02,0.06],fit:'work|apron cap|white',props:'',acts:'smoke 5-10 stay 2, leanW 6-12 stay 2, wipe 4-8 stay 1',with:'lateEater'}),
  R('smokedMeatSlicer','Smoked meat slicer','shopfront',[[8,2]],{count:[0.01,0.04],age:'old',fit:'work|apron|white',props:'',acts:'armsX 6-12 stay 2, wipe 4-8 stay 2, talk 4-8 stay 1',with:'lateEater tourist'}),
  R('pizzaSlicer','Slice counter guy','shopfront',[[11,4]],{count:[0.02,0.06],age:'young',fit:'work|apron|white red',props:'',acts:'leanW 6-12 stay 3, idlePhone 4-8 stay 1, wave 2-4 stay 1',with:'lateEater'}),
  R('lateEater','Late night eater','street curb shopfront',[[22,4]],{count:[0.1,0.4],crew:[1,3],age:'young',fit:'y2k||',props:'bite',acts:'curbEat 10-20 stay 4, eat 6-12 wander 2, laugh 2-4 stay 1',with:'poutineCook pizzaSlicer'})]),
G('foodtrucks','Food trucks',[
  R('foodTruckCook','Food truck cook','square quay park',[[11,22]],{season:'summer',count:[0.02,0.08],fit:'work|apron cap|',props:'',acts:'tray 6-12 stay 3, wipe 4-8 stay 1, talk 4-8 stay 1',with:'foodTruckCashier foodTruckLine'}),
  R('foodTruckCashier','Food truck cashier','square quay park',[[11,22]],{season:'summer',count:[0.02,0.08],age:'young',fit:'y2k|apron|',props:'phone',acts:'present 6-12 stay 3, wave 2-4 stay 1, idle 4-8 stay 1',with:'foodTruckCook foodTruckLine'}),
  R('foodTruckLine','People in line','square quay park',[[11,22]],{season:'summer',count:[0.1,0.4],crew:[2,5],age:'any',fit:'street||',props:'phone',acts:'idlePhone 8-16 stay 4, look 4-8 stay 2, talk2 4-8 stay 1',with:'foodTruckCashier'})]),
G('streetfood','Street food carts',[
  R('hotdogVendor','Steamed hot dog cart','street square',[[10,22]],{season:'summer',count:[0.02,0.06],age:'any',fit:'classic|apron cap|white red',props:'cart',acts:'vendor 8-16 stay 4, wave 2-4 stay 1, sip 4-8 stay 1',with:'tourist officeWorker'}),
  R('cornVendor','Grilled corn seller','square park',[[11,21]],{season:'summer',count:[0.01,0.04],fit:'classic|apron|',props:'cart',acts:'vendor 8-16 stay 4, idle 4-8 stay 1',with:'tourist'}),
  R('chestnutVendor','Roast chestnut seller','square street',[[12,21]],{season:'winter',wx:'any',count:[0.01,0.04],age:'old',fit:'classic|tuque gloves|brown',props:'cart',acts:'vendor 8-16 stay 4, rub 4-8 stay 2',with:'tourist'}),
  R('taffyVendor','Maple taffy on snow','square',[[10,20]],{season:'winter',wx:'any',count:[0.02,0.05],fit:'work|tuque apron|red plaid',props:'tray',acts:'vendor 8-16 stay 4, present 4-8 stay 2',with:'tourist touristFamily'}),
  R('crepeStand','Crêpe stand','square quay',[[10,22]],{season:'summer',count:[0.01,0.04],fit:'indie|apron|',props:'',acts:'vendor 8-16 stay 4, wipe 4-8 stay 1',with:'tourist'}),
  R('lemonadeKid','Kid with a lemonade stand','street park',[[11,17]],{days:'weekend',season:'summer',count:[0.01,0.03],crew:[1,2],age:'kid',fit:'kids||',props:'cup',acts:'vendor 8-16 stay 4, wave 2-4 stay 2, hop 2-4 stay 1',with:'parentStroller'})]),
G('flowers','Flowers',[
  R('flowerSeller','Flower seller','square street',[[9,20]],{count:[0.02,0.06],age:'any',fit:'classic|apron|',props:'flowers',acts:'vendor 8-16 stay 4, idle 4-8 stay 1, wave 2-4 stay 1',with:'tourist touristCouple'}),
  R('florist','Florist setting out buckets','shopfront',[[7,19]],{days:'week',count:[0.01,0.04],fit:'indie|apron|green',props:'flowers bucket',acts:'idleBox 6-12 stay 3, vendor 6-12 stay 2, wipe 4-8 stay 1',with:'deliveryTrucker'})]),
G('souvenirs','Souvenirs',[
  R('souvenirStall','Souvenir stall keeper','square quay market',[[9,22]],{count:[0.02,0.06],age:'any',fit:'classic|apron|',props:'',acts:'armsX 8-16 stay 3, present 4-8 stay 2, idlePhone 4-8 stay 1',with:'tourist'}),
  R('tshirtSeller','T-shirt seller','square market',[[10,21]],{season:'summer',count:[0.01,0.04],age:'young',fit:'street||',props:'shirt',acts:'present 6-12 stay 3, idle 4-8 stay 1',with:'tourist'}),
  R('postcardSeller','Postcard and print seller','square quay',[[10,19]],{count:[0.01,0.03],age:'old',fit:'classic|beret|',props:'pad',acts:'present 6-12 stay 3, sit 8-16 stay 2',with:'tourist'})]),
G('icecream','Sweets',[
  R('iceCreamCart','Ice cream cart','quay park square',[[11,22]],{season:'summer',count:[0.02,0.06],age:'any',fit:'classic|apron cap|white',props:'cart',acts:'vendor 8-16 stay 4, wave 2-4 stay 1',with:'touristFamily kidsPlaying'}),
  R('candyFloss','Candy floss seller','stage quay',[[12,22]],{season:'summer',count:[0.01,0.03],fit:'classic|apron|pink',props:'',acts:'vendor 8-16 stay 4, idle 4-8 stay 1',with:'touristFamily'}),
  R('chocolatier','Chocolatier at the door','shopfront',[[10,19]],{count:[0.01,0.03],fit:'smart|apron|brown',props:'tray',acts:'tray 6-12 stay 3, present 4-8 stay 2',with:'tourist'})]),
G('markets','Public markets',[
  R('marketFarmer','Market farmer','market square',[[6,18]],{wx:'any',count:[0.1,0.3],crew:[1,2],age:'any',fit:'work|apron cap|green plaid',props:'box',acts:'idleBox 6-12 stay 3, vendor 6-12 stay 3, talk 4-8 stay 1',with:'marketShopper deliveryTrucker'}),
  R('fishmonger','Fishmonger','market',[[7,17]],{count:[0.02,0.06],fit:'work|apron boots|white blue',props:'',acts:'present 6-12 stay 3, wipe 4-8 stay 1, laugh 2-4 stay 1',with:'marketShopper'}),
  R('cheesemonger','Cheese seller','market',[[8,18]],{count:[0.02,0.06],fit:'classic|apron|cream',props:'tray',acts:'tray 6-12 stay 3, present 4-8 stay 2',with:'marketShopper'}),
  R('butcher','Butcher at the door','market shopfront',[[7,18]],{days:'week',count:[0.01,0.04],fit:'work|apron|white red',props:'',acts:'armsX 6-12 stay 3, wipe 4-8 stay 1, talk 4-8 stay 1',with:'marketShopper'}),
  R('marketShopper','Market shopper','market square',[[7,18]],{count:[0.2,0.6],age:'any',fit:'classic||',props:'bag basket',acts:'walkBag 6-12 wander 4, look 4-8 stay 2, talk2 4-8 stay 1',with:'marketFarmer fishmonger cheesemonger'})]),
G('flea','Flea markets and stalls',[
  R('fleaSeller','Flea market seller','market square park',[[8,17]],{days:'weekend',count:[0.05,0.2],age:'any',fit:'indie||',props:'',acts:'sit 8-16 stay 3, present 4-8 stay 2, sip 4-8 stay 1',with:'fleaBrowser'}),
  R('fleaBrowser','Flea market browser','market square',[[9,17]],{days:'weekend',count:[0.1,0.4],age:'any',fit:'indie||',props:'bag',acts:'look 4-8 wander 4, scoop 3-6 stay 1, talk2 4-8 stay 1',with:'fleaSeller recordDigger'}),
  R('recordDigger','Record digger','market shopfront',[[10,18]],{count:[0.02,0.06],age:'any',fit:'alt|headset|',props:'record',acts:'look 6-12 stay 3, nod 2-4 stay 1',with:'fleaSeller'}),
  R('bookStall','Used book stall','square quay',[[10,18]],{count:[0.01,0.04],age:'old',fit:'classic|beret|',props:'book',acts:'book 10-20 stay 4, present 4-8 stay 1',with:'fleaBrowser'})]),
G('buskers','Street music',[
  R('buskerGuitar','Guitar busker','square street metro quay',[[10,24]],{count:[0.02,0.08],age:'any',fit:'indie||',props:'gtr case',acts:'gtr 30-90 stay 6, sip 4-8 stay 1, nod 2-4 stay 1',with:'audience'}),
  R('buskerViolin','Violinist','square street church',[[10,22]],{count:[0.01,0.05],fit:'smart||black',props:'violin case',acts:'violin 30-90 stay 6, bow 2-4 stay 1',with:'audience'}),
  R('buskerSax','Saxophonist','square quay',[[16,24]],{count:[0.01,0.04],fit:'smart|beret|',props:'sax case',acts:'sax 30-90 stay 6, nod 2-4 stay 1',with:'audience'}),
  R('buskerAccordion','Accordionist','square terrace',[[11,22]],{count:[0.01,0.03],age:'old',fit:'classic|beret|',props:'accordion',acts:'accordion 30-90 stay 6, nod 2-4 stay 1',with:'audience'}),
  R('bucketDrummer','Bucket drummer','square metro',[[12,23]],{count:[0.01,0.04],age:'young',fit:'street|cap|',props:'drum',acts:'drum 30-90 stay 6, laugh 2-4 stay 1',with:'audience'}),
  R('buskerTrumpet','Trumpet player','square quay',[[14,23]],{count:[0.01,0.03],fit:'smart|hat|',props:'trumpet',acts:'trumpet 30-90 stay 6, bow 2-4 stay 1',with:'audience'}),
  R('buskerBand','Busking trio','square quay',[[15,24]],{season:'summer',count:[0.01,0.03],crew:[3,3],age:'young',fit:'indie||',props:'gtr ubass djembe',acts:'gtr 30-90 stay 3, ubass 30-90 stay 3, djembe 30-90 stay 3',with:'audience'}),
  R('metroPianist','Piano player at a street piano','square park',[[10,22]],{season:'summer',count:[0.01,0.03],age:'any',fit:'indie||',props:'piano',acts:'piano 30-90 stay 6, nod 2-4 stay 1',with:'audience'}),
  R('audience','Crowd around a show','square quay street metro',[[10,24]],{count:[0,0],crew:[2,6],age:'any',fit:'street||',props:'phone',acts:'clap 4-8 stay 3, idle 6-12 stay 3, film 4-8 stay 1, laugh 2-4 stay 1',with:'buskerGuitar juggler mime'})]),
G('streetshow','Street shows',[
  R('juggler','Juggler','square quay park',[[11,22]],{season:'summer',count:[0.01,0.04],fit:'alt|costume|red',props:'juggle',acts:'juggle 30-90 stay 6, bow 2-4 stay 1, present 4-8 stay 1',with:'audience'}),
  R('mime','Mime','square street',[[11,20]],{season:'summer',count:[0.01,0.03],fit:'classic|costume makeup|black white',props:'',acts:'mimeBox 15-40 stay 5, bow 2-4 stay 1, point 3-6 stay 1',with:'audience'}),
  R('livingStatue','Living statue','square quay',[[11,19]],{season:'summer',count:[0.01,0.03],fit:'classic|costume makeup|bronze silver',props:'',acts:'statue 40-120 stay 8, bow 2-4 stay 1',with:'audience'}),
  R('magician','Street magician','square terrace',[[13,23]],{count:[0.01,0.03],fit:'smart|hat|black',props:'cards',acts:'cardTrick 10-20 stay 4, present 4-8 stay 2, bow 2-4 stay 1',with:'audience'}),
  R('acrobat','Acrobat troupe','square quay',[[13,21]],{season:'summer',count:[0.01,0.02],crew:[2,3],age:'young',fit:'sporty|costume|',props:'',acts:'flip 4-8 stay 4, stretch 6-12 stay 2, present 4-8 stay 1',with:'audience'}),
  R('fireSpinner','Fire spinner','quay square',[[20,1]],{season:'summer',count:[0.01,0.02],age:'young',fit:'alt||black',props:'poi',acts:'poi 30-90 stay 6, bow 2-4 stay 1',with:'audience'}),
  R('balloonArtist','Balloon twister','square park quay',[[10,19]],{count:[0.01,0.04],fit:'alt|costume|',props:'balloon',acts:'balloon 20-40 stay 5, present 4-8 stay 2',with:'touristFamily kidsPlaying'}),
  R('bubbleMaker','Giant bubble maker','park square quay',[[11,19]],{season:'summer',wx:'dry',count:[0.01,0.04],fit:'indie||',props:'wand',acts:'bubbles 20-40 stay 5, laugh 2-4 stay 1',with:'kidsPlaying touristFamily'}),
  R('streetPoet','Typewriter poet','square street',[[12,20]],{count:[0.01,0.02],fit:'indie|beret|',props:'typewriter',acts:'type 20-40 stay 5, sitLook 4-8 stay 1, present 3-6 stay 1',with:'tourist'}),
  R('puppeteer','Puppeteer','square park',[[11,18]],{days:'weekend',count:[0.01,0.02],fit:'indie||',props:'puppet',acts:'puppet 20-60 stay 5, bow 2-4 stay 1',with:'kidsPlaying audience'})]),
G('circus','Circus arts',[
  R('circusStudent','Circus student training','park quay',[[9,19]],{count:[0.01,0.05],age:'young',fit:'sporty||',props:'',acts:'stretch 6-12 stay 3, flip 3-6 stay 2, juggle 10-20 stay 2',with:'acrobat'}),
  R('unicyclist','Unicyclist','square quay',[[12,20]],{season:'summer',count:[0.01,0.02],age:'young',fit:'alt||',props:'unicycle',acts:'unicycle 10-30 wander 5, wave 2-4 stay 1',with:'audience'}),
  R('stiltWalker','Stilt walker','square stage',[[13,21]],{season:'summer',count:[0.005,0.02],fit:'alt|costume|',props:'stilts',acts:'stilts 10-30 wander 5, wave 2-4 stay 2',with:'festivalGoer'}),
  R('slackliner','Slackliner','park',[[12,20]],{season:'summer',count:[0.01,0.03],crew:[1,2],age:'young',fit:'sporty||',props:'',acts:'balance 10-20 stay 4, laugh 2-4 stay 1, sitG 6-12 stay 1',with:'circusStudent'})]),
G('dance','Street dance',[
  R('breakdancer','Breakdancer','square metro quay',[[14,23]],{count:[0.01,0.04],crew:[2,4],age:'young',fit:'street|cap|',props:'speaker',acts:'breakdance 6-12 stay 4, dance2 8-16 stay 2, clap 3-6 stay 1',with:'audience'}),
  R('salsaPair','Salsa dancers','square quay',[[18,24]],{season:'summer',count:[0.01,0.04],crew:[2,2],fit:'smart||',props:'',acts:'danceP 30-90 stay 6, laugh 2-4 stay 1',with:'audience'}),
  R('tangoPair','Tango night dancers','square',[[19,24]],{season:'summer',days:'weekend',count:[0.01,0.03],crew:[2,2],age:'any',fit:'smart|formal|black red',props:'',acts:'danceP 30-90 stay 6, bow 2-4 stay 1',with:'audience'}),
  R('danceClass','Outdoor dance class','park square',[[17,20]],{season:'summer',count:[0.01,0.02],crew:[4,6],age:'any',fit:'sporty||',props:'speaker',acts:'dance 20-40 stay 5, clap 3-6 stay 1',with:'audience'}),
  R('tiktokDancers','Friends filming a dance','square quay street',[[12,22]],{count:[0.02,0.06],crew:[2,3],age:'young',fit:'y2k||',props:'phone',acts:'dance2 8-16 stay 3, film 6-12 stay 2, laugh 2-4 stay 1',with:'influencer'})]),
G('theatre','Theatre',[
  R('actorFlyering','Actor handing out flyers','square street metro',[[11,20]],{count:[0.01,0.05],age:'young',fit:'indie||',props:'flyers',acts:'present 6-12 wander 4, wave 2-4 stay 1, bow 2-4 stay 1',with:'tourist'}),
  R('stagehand','Stagehand','alley stage',[[14,24]],{count:[0.01,0.04],fit:'work|headset|black',props:'box',acts:'walkBox 6-12 route 3, smoke 4-8 stay 2, idlePhone 4-8 stay 1',with:'ticketTaker'}),
  R('ticketTaker','Ticket taker','shopfront stage',[[18,23]],{count:[0.01,0.03],fit:'smart|lanyard|black',props:'scanner',acts:'scan 6-12 stay 4, nod 2-4 stay 1',with:'stagehand festivalGoer'}),
  R('streetTheatre','Street theatre troupe','square',[[14,21]],{season:'summer',count:[0.005,0.02],crew:[3,4],fit:'alt|costume|',props:'',acts:'present 10-20 stay 4, point 3-6 stay 2, bow 2-4 stay 1, laugh 2-4 stay 1',with:'audience'})]),
G('painters','Painters and portraits',[
  R('pleinAir','Plein air painter','square quay park',[[8,19]],{count:[0.01,0.04],age:'any',fit:'indie|beret|',props:'easel',acts:'easel 30-90 stay 6, look 4-8 stay 1',with:'tourist artStudent'}),
  R('caricaturist','Caricature artist','square',[[10,22]],{count:[0.01,0.04],fit:'indie|beret|',props:'pad easel',acts:'sitSketch 20-60 stay 5, sitLaugh 2-4 stay 1, present 4-8 stay 1',with:'tourist touristCouple'}),
  R('portraitArtist','Portrait painter','square',[[10,20]],{count:[0.01,0.03],age:'old',fit:'classic|beret|',props:'pad',acts:'sitSketch 20-60 stay 5, sitLook 4-8 stay 1',with:'tourist'}),
  R('silhouetteCutter','Silhouette cutter','square quay',[[11,19]],{count:[0.005,0.02],age:'old',fit:'smart|hat|',props:'scissors pad',acts:'sitSketch 15-30 stay 5, present 4-8 stay 1',with:'tourist'})]),
G('murals','Murals',[
  R('muralist','Muralist','alley street',[[9,19]],{season:'summer',count:[0.01,0.04],fit:'alt|overalls|',props:'spray ladder',acts:'spray 15-40 stay 5, ladder 8-16 stay 2, look 4-8 stay 1',with:'muralAssistant'}),
  R('muralAssistant','Mural assistant','alley street',[[9,19]],{season:'summer',count:[0.01,0.04],age:'young',fit:'alt|overalls|',props:'roller',acts:'roll 15-30 stay 4, sip 4-8 stay 1, idlePhone 4-8 stay 1',with:'muralist'}),
  R('sprayArtist','Spray artist with a permit','alley',[[10,22]],{count:[0.01,0.04],age:'young',fit:'street|cap|',props:'spray',acts:'spray 15-40 stay 5, look 4-8 stay 1, film 3-6 stay 1',with:'graffitiRemover muralist'}),
  R('muralTourist','Mural walker','alley street',[[10,19]],{count:[0.02,0.08],crew:[1,2],age:'any',fit:'indie||',props:'phone',acts:'photo 4-8 wander 4, look 4-8 stay 2, point 2-4 stay 1',with:'muralist'})]),
G('crafts','Crafts',[
  R('potter','Potter at a fair stall','market square',[[10,18]],{days:'weekend',count:[0.01,0.03],fit:'indie|apron|clay',props:'',acts:'sit 10-20 stay 4, present 4-8 stay 2',with:'fleaBrowser'}),
  R('jewelryMaker','Jewellery maker','market square',[[10,19]],{count:[0.01,0.03],fit:'indie||',props:'pad',acts:'sitSketch 10-20 stay 4, present 4-8 stay 2',with:'fleaBrowser tourist'}),
  R('leatherWorker','Leather worker','market shopfront',[[10,18]],{count:[0.005,0.02],age:'old',fit:'work|apron|brown',props:'',acts:'sitKnit 15-30 stay 4, present 4-8 stay 1',with:'tourist'}),
  R('knitterStall','Wool and mitts stall','market square',[[9,17]],{season:'winter',wx:'any',count:[0.01,0.03],age:'old',fit:'classic|tuque|',props:'knit',acts:'sitKnit 15-40 stay 5, present 4-8 stay 1',with:'tourist'}),
  R('woodCarver','Wood carver','market square',[[10,18]],{count:[0.005,0.02],age:'old',fit:'work|apron|tan',props:'knife',acts:'sitKnit 15-30 stay 4, present 4-8 stay 1',with:'tourist'})]),
G('galleries','Galleries',[
  R('galleryAttendant','Gallery attendant','shopfront',[[10,18]],{count:[0.01,0.04],age:'young',fit:'smart||black',props:'',acts:'armsX 8-16 stay 3, leanW 6-12 stay 2, idlePhone 4-8 stay 1',with:'artCollector'}),
  R('artCollector','Art collector','shopfront street',[[11,18]],{count:[0.005,0.02],age:'old',fit:'smart|scarf|black camel',props:'',acts:'look 6-12 wander 4, armsX 4-8 stay 1',with:'galleryAttendant'}),
  R('vernissageCrowd','Vernissage crowd','shopfront',[[18,22]],{days:'week',count:[0.01,0.03],crew:[3,5],fit:'smart||black',props:'glass',acts:'sip 8-16 stay 4, talk 8-16 stay 3, laugh 2-4 stay 1',with:'galleryAttendant'})]),
G('photo','Photography',[
  R('streetPhotographer','Street photographer','street square alley',[[7,20]],{count:[0.02,0.06],age:'any',fit:'indie||',props:'cam',acts:'photo 4-8 wander 5, look 4-8 stay 2, crouchShot 3-6 stay 1',with:'model'}),
  R('weddingPhotographer','Wedding photographer','square church street',[[11,19]],{days:'weekend',season:'summer',count:[0.005,0.02],fit:'smart||black',props:'cam',acts:'photo 4-8 wander 4, point 3-6 stay 2, crouchShot 3-6 stay 1',with:'weddingCouple weddingGuest'}),
  R('influencer','Influencer shooting','square quay street',[[9,20]],{count:[0.02,0.06],crew:[1,2],age:'young',fit:'y2k||',props:'phone',acts:'pose 4-8 stay 3, lift 4-8 stay 2, film 4-8 stay 1, hair 2-4 stay 1',with:'model tiktokDancers'}),
  R('drone','Drone hobbyist','quay park',[[8,19]],{wx:'dry',count:[0.005,0.02],fit:'sporty|cap|',props:'controller',acts:'controller 20-40 stay 5, look 4-8 stay 1',with:'parkRanger'})]),
G('film','Film crews',[
  R('grip','Grip','street alley square',[[6,22]],{days:'week',count:[0.01,0.04],crew:[2,3],fit:'work|gloves|black',props:'stand',acts:'carryPole 6-12 route 3, idle 6-12 stay 2, sip 4-8 stay 1',with:'director productionAssistant'}),
  R('boomOperator','Boom operator','street square',[[7,21]],{days:'week',count:[0.005,0.02],fit:'work|headset|black',props:'boom',acts:'boom 15-30 stay 5, stretch 3-6 stay 1',with:'director'}),
  R('director','Director','street square',[[7,21]],{days:'week',count:[0.003,0.01],fit:'indie|cap|black',props:'monitor',acts:'point 4-8 stay 3, armsX 6-12 stay 2, talk 6-12 stay 2',with:'grip boomOperator productionAssistant extra'}),
  R('productionAssistant','Production assistant holding the street','street square',[[6,22]],{days:'week',wx:'any',count:[0.01,0.05],age:'young',fit:'street|headset|black',props:'radio',acts:'talkRadio 6-12 stay 3, stopHand 4-8 stay 3, idle 4-8 stay 1',with:'director tourist'}),
  R('extra','Film extra','street square',[[7,20]],{days:'week',count:[0.01,0.05],crew:[2,5],age:'any',fit:'classic|costume|',props:'',acts:'walk 8-16 patrol 4, idle 8-16 stay 3, idlePhone 4-8 stay 1',with:'director productionAssistant'}),
  R('craftService','Craft services table','street',[[6,20]],{days:'week',count:[0.003,0.01],fit:'work|apron|',props:'tray',acts:'tray 6-12 stay 4, wipe 4-8 stay 1',with:'grip extra'})]),
G('media','News and radio',[
  R('tvReporter','TV reporter','square street',[[7,19]],{days:'week',count:[0.005,0.02],fit:'smart|formal|',props:'mic',acts:'present 10-20 stay 4, mapH 4-8 stay 1, talk 4-8 stay 1',with:'cameraOp'}),
  R('cameraOp','News camera operator','square street',[[7,19]],{days:'week',count:[0.005,0.02],fit:'work||black',props:'camcorder',acts:'filmBig 10-20 stay 4, idle 4-8 stay 1',with:'tvReporter'}),
  R('streetJournalist','Journalist with a notebook','street square',[[8,21]],{count:[0.01,0.03],fit:'indie||',props:'pad',acts:'sketch 6-12 wander 3, talk 4-8 stay 2',with:'marketShopper retireeWalker'}),
  R('podcaster','Podcaster interviewing strangers','square street',[[11,19]],{count:[0.005,0.02],age:'young',fit:'indie|headset|',props:'mic',acts:'present 8-16 stay 4, nod 2-4 stay 1, laugh 2-4 stay 1',with:'tourist universityStudent'})]),
G('tourism','Tourists',[
  R('tourist','Tourist','square quay street church',[[8,23]],{count:[0.3,1.2],age:'any',fit:'sporty|backpack cap|',props:'cam map',acts:'photo 4-8 wander 4, mapH 6-12 stay 2, look 4-8 stay 2, point 2-4 stay 1',with:'tourGuide souvenirStall'}),
  R('touristCouple','Tourist couple','square quay street',[[9,23]],{count:[0.2,0.6],crew:[2,2],age:'any',fit:'sporty||',props:'cam',acts:'photo 4-8 wander 3, pose 3-6 stay 2, mapPt 4-8 stay 1, laugh 2-4 stay 1',with:'caricaturist calecheDriver'}),
  R('touristFamily','Tourist family','square quay park',[[9,20]],{count:[0.1,0.4],crew:[3,4],age:'any',fit:'sporty|cap|',props:'map',acts:'mapPt 6-12 stay 2, carryKid 6-12 wander 2, point 3-6 stay 1, look 4-8 wander 2',with:'iceCreamCart balloonArtist'}),
  R('backpacker','Backpacker','street square metro',[[8,22]],{count:[0.05,0.2],age:'young',fit:'sporty|backpack|',props:'phone',acts:'idlePhone 6-12 wander 3, look 4-8 stay 2, mapH 4-8 stay 1',with:'hostelStaff'}),
  R('cruisePassenger','Cruise passenger','port quay square',[[9,18]],{season:'summer',count:[0.1,0.5],crew:[2,3],age:'old',fit:'classic|lanyard hat|',props:'cam',acts:'photo 4-8 wander 4, look 4-8 stay 2, talk 4-8 stay 1',with:'cruiseGreeter tourGuide'}),
  R('schoolTrip','School trip','square church quay',[[9,15]],{days:'week',count:[0.01,0.04],crew:[6,10],age:'kid',fit:'kids|backpack|',props:'',acts:'idle 4-8 wander 4, point 2-4 stay 1, hop 2-4 stay 1, laugh 2-4 stay 1',with:'teacher museumGuide'})]),
G('tours','Guided tours',[
  R('tourGuide','Walking tour guide','square street church',[[9,20]],{count:[0.02,0.06],fit:'smart|lanyard|',props:'umbFlag',acts:'present 10-20 stay 4, point 4-8 stay 2, walk 8-16 route 2',with:'tourist cruisePassenger'}),
  R('ghostTourGuide','Ghost walk guide','street alley church',[[20,24]],{count:[0.005,0.02],fit:'classic|costume|black',props:'lantern',acts:'present 10-20 stay 4, point 4-8 stay 2, walk 8-16 route 2',with:'tourist'}),
  R('foodTourGuide','Food tour guide','street market shopfront',[[11,17]],{count:[0.005,0.02],fit:'indie|lanyard|',props:'',acts:'present 8-16 stay 4, point 3-6 stay 2, eat 4-8 stay 1',with:'tourist cheesemonger'}),
  R('busTourGreeter','Tour bus greeter','square street port',[[9,18]],{season:'summer',count:[0.005,0.02],fit:'smart|uniform-navy cap|red',props:'flyers',acts:'present 6-12 stay 4, wave 2-4 stay 1',with:'tourist cruisePassenger'}),
  R('bikeTourLeader','Bike tour leader','quay bikepath square',[[9,18]],{season:'summer',count:[0.005,0.02],fit:'sporty|helmet|yellow',props:'bike',acts:'present 8-16 stay 3, point 3-6 stay 2, cycle 10-20 route 2',with:'bikeRentalClerk tourist'})]),
G('caleche','Horse carriages',[
  R('calecheDriver','Carriage driver','square street quay',[[10,23]],{wx:'any',count:[0.01,0.04],age:'any',fit:'classic|hat|black',props:'reins',acts:'reins 20-60 stay 5, wave 2-4 stay 1, present 4-8 stay 1',with:'touristCouple stableHand'}),
  R('stableHand','Stable hand with water bucket','square street',[[9,22]],{count:[0.005,0.02],age:'young',fit:'work|boots|brown',props:'bucket',acts:'groomHorse 10-20 stay 4, walkBox 6-12 route 1',with:'calecheDriver'})]),
G('hotels','Hotels',[
  R('hotelDoorman','Hotel doorman','shopfront street',[[6,24]],{wx:'any',count:[0.01,0.04],fit:'smart|uniform-navy cap|navy gold',props:'',acts:'idle 10-20 stay 4, bow 2-4 stay 1, wave 2-4 stay 1, present 3-6 stay 1',with:'bellhop valet tourist'}),
  R('bellhop','Bellhop','shopfront street',[[7,23]],{count:[0.01,0.04],age:'young',fit:'smart|uniform-navy|navy',props:'suitcase',acts:'walkBag 6-12 route 4, idle 4-8 stay 2',with:'hotelDoorman tourist'}),
  R('valet','Valet','street parking',[[11,2]],{wx:'any',count:[0.01,0.04],age:'young',fit:'smart|vest|black',props:'keys',acts:'run 4-8 route 3, idle 6-12 stay 3, idlePhone 4-8 stay 1',with:'hotelDoorman'}),
  R('hostelStaff','Hostel desk kid on a break','shopfront',[[8,24]],{count:[0.005,0.02],age:'young',fit:'alt||',props:'',acts:'curb 8-16 stay 3, smoke 4-8 stay 1, curbPhone 4-8 stay 1',with:'backpacker'}),
  R('housekeeping','Housekeeping on a break','alley',[[9,16]],{count:[0.005,0.02],fit:'work|uniform-black apron|black',props:'',acts:'leanW 6-12 stay 3, idlePhone 4-8 stay 2, talk 4-8 stay 1',with:'bellhop'})]),
G('metro','The métro',[
  R('metroAgent','Station agent','metro',[[5,1]],{wx:'any',count:[0.02,0.08],fit:'smart|uniform-blue|blue',props:'',acts:'armsX 10-20 stay 4, point 3-6 stay 2, idle 6-12 stay 1',with:'metroCommuter fareInspector'}),
  R('fareInspector','Fare inspector','metro busstop',[[7,20]],{count:[0.01,0.03],crew:[2,2],fit:'smart|uniform-blue cap|blue',props:'scanner',acts:'scan 6-12 patrol 4, idle 4-8 stay 2',with:'metroAgent'}),
  R('metroCommuter','Commuter rushing','metro street',[[6,10],[16,19]],{days:'week',wx:'any',count:[0.5,1.5],age:'adult',fit:'smart|backpack|',props:'cup phone',acts:'walkCup 10-20 route 5, walkPhone 10-20 route 3, idlePhone 4-8 stay 1',with:'metroAgent'}),
  R('metroLateNight','Last train rider','metro street',[[23,2]],{count:[0.1,0.3],age:'young',fit:'street||',props:'phone',acts:'walkPhone 10-20 route 4, idlePhone 4-8 stay 2, yawn 2-4 stay 1',with:'metroAgent'}),
  R('stationMaintainer','Station maintenance worker','metro',[[0,5],[9,16]],{count:[0.01,0.03],fit:'work|hi-vis|orange',props:'toolbox',acts:'walkBox 6-12 route 3, kneelSet 6-12 stay 2',with:'metroAgent'})]),
G('buses','Buses',[
  R('busDriverBreak','Bus driver at the terminus','busstop',[[5,1]],{wx:'any',count:[0.01,0.04],fit:'smart|uniform-blue|blue',props:'coffee',acts:'sip 6-12 stay 3, stretch 3-6 stay 1, idlePhone 4-8 stay 1',with:'busCommuter'}),
  R('busCommuter','Person waiting for the bus','busstop',[[5,1]],{wx:'any',count:[0.5,2],crew:[1,4],age:'any',fit:'classic||',props:'phone bag',acts:'idlePhone 8-16 stay 4, look 4-8 stay 3, armsX 4-8 stay 1, stamp 2-4 stay 1',with:'busDriverBreak'}),
  R('schoolBusMonitor','School bus monitor','school busstop',[[7,9],[15,17]],{days:'week',count:[0.01,0.03],fit:'classic|hi-vis|',props:'clipboard',acts:'clipboard 6-12 stay 3, wave 2-4 stay 2',with:'crossingGuard schoolKids'})]),
G('taxis','Taxis and rides',[
  R('taxiDriver','Taxi driver at the stand','street square',[[0,24]],{wx:'any',count:[0.02,0.08],crew:[1,3],age:'any',fit:'classic|cap|',props:'coffee',acts:'leanW 8-16 stay 3, sip 4-8 stay 2, talk 6-12 stay 2, idlePhone 4-8 stay 1',with:'tourist hotelDoorman'}),
  R('rideshareDriver','Rideshare driver waiting','street',[[0,24]],{count:[0.02,0.08],fit:'street||',props:'phone',acts:'idlePhone 10-20 stay 4, look 4-8 stay 1',with:'lateEater'})]),
G('cycling','Cycling',[
  R('bikeCommuter','Bike commuter at a light','street bikepath',[[6,10],[16,19]],{days:'week',count:[0.3,1],fit:'sporty|helmet backpack|',props:'bike',acts:'cycleWait 6-12 stay 3, cycle 10-20 route 4',with:'bikeShareTech'}),
  R('bikeShareTech','Bike share rebalancer','street square',[[6,20]],{wx:'any',count:[0.01,0.04],fit:'work|hi-vis cap|teal',props:'bike',acts:'pushBike 6-12 route 4, kneelSet 4-8 stay 2, idlePhone 3-6 stay 1',with:'bikeCommuter'}),
  R('bikeMechanic','Bike mechanic','shopfront street',[[9,19]],{season:'summer',count:[0.01,0.04],fit:'work|apron|black',props:'bike',acts:'fixBike 15-30 stay 5, wipe 4-8 stay 1, talk 4-8 stay 1',with:'bikeCommuter'}),
  R('bikeRentalClerk','Bike rental clerk','quay square',[[9,20]],{season:'summer',count:[0.005,0.02],age:'young',fit:'sporty|cap|',props:'bike',acts:'pushBike 6-12 route 2, present 4-8 stay 3, idlePhone 4-8 stay 1',with:'bikeTourLeader tourist'}),
  R('cyclistRoad','Road cyclist taking a break','quay bikepath park',[[6,20]],{season:'summer',count:[0.05,0.2],crew:[1,3],fit:'sporty|helmet|',props:'bike bottle',acts:'puff 4-8 stay 2, sip 4-8 stay 2, stretch 3-6 stay 1',with:'jogger'}),
  R('winterCyclist','Winter cyclist','street bikepath',[[7,19]],{season:'winter',wx:'any',count:[0.02,0.08],fit:'sporty|helmet parka|',props:'bike',acts:'cycleWait 6-12 stay 3, cycle 10-20 route 4',with:'bikeCommuter'})]),
G('delivery','Couriers',[
  R('foodCourier','Food delivery rider','street shopfront',[[11,14],[17,24]],{wx:'any',count:[0.1,0.4],age:'young',fit:'street|helmet backpack|',props:'bike phone',acts:'idlePhone 6-12 stay 4, walkBag 4-8 route 2, cycle 6-12 route 2',with:'restaurantHost pizzaSlicer'}),
  R('parcelCourier','Parcel courier','street shopfront',[[8,19]],{days:'week',wx:'any',count:[0.05,0.2],fit:'work|uniform-black cap|brown',props:'box scanner',acts:'walkBox 6-12 route 5, scan 3-6 stay 2, idle 3-6 stay 1',with:'shopkeeper buildingSuper'}),
  R('cargoBikeCourier','Cargo bike courier','street bikepath',[[8,18]],{days:'week',wx:'any',count:[0.02,0.08],fit:'sporty|helmet|',props:'bike box',acts:'walkBox 6-12 route 3, idleBox 4-8 stay 2, cycle 8-16 route 3',with:'shopkeeper'}),
  R('mailCarrier','Mail carrier','street',[[8,16]],{days:'week',wx:'any',count:[0.05,0.15],fit:'work|uniform-blue cap|blue',props:'bag letters',acts:'walkBag 10-20 route 5, mailbox 3-6 stay 2, wave 2-4 stay 1',with:'retireeWalker dogWalkerPro'}),
  R('bikeMessenger','Bike messenger','street office',[[8,18]],{days:'week',wx:'any',count:[0.02,0.06],age:'young',fit:'alt|helmet backpack|',props:'bike',acts:'cycleWait 4-8 stay 2, idlePhone 4-8 stay 2, cycle 8-16 route 4',with:'officeWorker'})]),
G('trucking','Delivery trucks',[
  R('deliveryTrucker','Delivery driver with a dolly','street alley shopfront',[[5,14]],{days:'week',wx:'any',count:[0.05,0.2],fit:'work|cap|',props:'dolly box',acts:'walkBox 6-12 route 5, idleBox 4-8 stay 2, clipboard 3-6 stay 1',with:'shopkeeper baker cafeOwner'}),
  R('beerDelivery','Beer delivery','alley bar',[[7,14]],{days:'week',count:[0.01,0.04],crew:[1,2],fit:'work|gloves|green',props:'keg dolly',acts:'walkBox 6-12 route 5, puff 3-6 stay 1',with:'barBack bartender'}),
  R('produceDelivery','Produce delivery','market alley',[[4,10]],{count:[0.02,0.06],fit:'work|gloves|',props:'box',acts:'walkBox 6-12 route 5, idleBox 4-8 stay 2',with:'marketFarmer depanneurClerk'})]),
G('retail','Shops',[
  R('shopkeeper','Shopkeeper on the step','shopfront',[[8,21]],{count:[0.2,0.6],age:'any',fit:'classic||',props:'cup',acts:'leanW 8-16 stay 3, sweep 6-12 wander 2, armsX 6-12 stay 2, talk 4-8 stay 1',with:'sweeper deliveryTrucker shopClerk'}),
  R('shopClerk','Shop clerk','shopfront',[[9,21]],{count:[0.1,0.4],age:'young',fit:'y2k|name-tag|',props:'',acts:'leanW 6-12 stay 3, idlePhone 4-8 stay 2, smoke 4-8 stay 1',with:'shopkeeper'}),
  R('windowDresser','Window dresser','shopfront',[[7,11]],{days:'week',count:[0.01,0.04],fit:'smart||black',props:'box',acts:'look 6-12 stay 3, armsX 4-8 stay 1, idleBox 4-8 stay 1, point 3-6 stay 1',with:'glazier shopkeeper'}),
  R('salesPromoter','Sidewalk sale promoter','shopfront street',[[10,19]],{count:[0.01,0.04],age:'young',fit:'y2k|name-tag|',props:'sign',acts:'present 6-12 stay 4, wave 2-4 stay 2',with:'shopper'}),
  R('shopper','Shopper with bags','street shopfront',[[10,21]],{count:[0.3,1],crew:[1,2],age:'any',fit:'smart||',props:'bag',acts:'walkBag 10-20 route 5, look 4-8 stay 2, idlePhone 4-8 stay 1',with:'shopClerk'}),
  R('windowShopper','Window shopper','shopfront',[[10,22]],{count:[0.2,0.6],age:'any',fit:'indie||',props:'',acts:'look 6-12 stay 4, point 2-4 stay 1, walkLook 6-12 route 2',with:'shopper'})]),
G('fashion','Fashion',[
  R('boutiqueOwner','Boutique owner','shopfront',[[10,19]],{count:[0.01,0.04],fit:'smart||black',props:'cup',acts:'leanW 6-12 stay 3, sip 4-8 stay 2, talk 4-8 stay 1',with:'fashionStudent shopper'}),
  R('fashionStudent','Fashion student','street shopfront school',[[9,22]],{count:[0.02,0.08],age:'young',fit:'y2k||',props:'pad bag',acts:'sketch 6-12 stay 3, look 4-8 stay 2, idlePhone 4-8 stay 1',with:'boutiqueOwner model'}),
  R('model','Model on a shoot','street square alley',[[9,19]],{count:[0.005,0.02],age:'young',fit:'smart|formal|',props:'',acts:'pose 6-12 stay 5, hair 2-4 stay 1',with:'streetPhotographer stylist'}),
  R('stylist','Stylist','street square',[[9,19]],{count:[0.005,0.02],fit:'indie||black',props:'bag',acts:'fixHair 4-8 stay 3, armsX 4-8 stay 2, point 2-4 stay 1',with:'model'}),
  R('tailor','Tailor out front','shopfront',[[9,18]],{days:'week',count:[0.005,0.02],age:'old',fit:'smart|tape|grey',props:'',acts:'armsX 6-12 stay 3, sit 8-16 stay 2',with:'shopper'}),
  R('cobbler','Shoe repairer','shopfront',[[9,18]],{days:'week',count:[0.005,0.02],age:'old',fit:'work|apron|brown',props:'shoe',acts:'sitKnit 10-20 stay 4, sit 6-12 stay 1',with:'shopper'})]),
G('books','Bookshops',[
  R('bookseller','Bookseller','shopfront',[[10,21]],{count:[0.01,0.04],age:'any',fit:'indie|cardigan|',props:'book',acts:'book 10-20 stay 4, leanW 6-12 stay 1',with:'bookBrowser'}),
  R('bookBrowser','Browser at the outside rack','shopfront',[[10,21]],{count:[0.02,0.08],age:'any',fit:'indie||',props:'book',acts:'book 8-16 stay 4, look 4-8 stay 1',with:'bookseller'}),
  R('comicFan','Comic shop regular','shopfront',[[12,21]],{count:[0.01,0.04],age:'young',fit:'alt|backpack|',props:'bag',acts:'talk 6-12 stay 3, laugh 2-4 stay 1, idlePhone 4-8 stay 1',with:'bookseller'})]),
G('grocery','Groceries and dépanneurs',[
  R('depanneurClerk','Dépanneur clerk','shopfront',[[7,23]],{count:[0.05,0.2],age:'any',fit:'classic||',props:'',acts:'leanW 8-16 stay 3, smoke 4-8 stay 1, talk 4-8 stay 2',with:'lateEater bottleCollector deliveryTrucker'}),
  R('grocer','Fruit stand grocer','shopfront market',[[7,20]],{count:[0.02,0.08],age:'any',fit:'work|apron|green',props:'box',acts:'idleBox 6-12 stay 3, vendor 6-12 stay 2, wipe 4-8 stay 1',with:'marketShopper produceDelivery'}),
  R('produceStacker','Produce stacker','shopfront',[[6,11]],{count:[0.01,0.04],age:'young',fit:'work|apron|green',props:'box',acts:'walkBox 6-12 route 3, idleBox 4-8 stay 3',with:'grocer'}),
  R('groceryShopper','Grocery shopper','street shopfront',[[8,21]],{count:[0.2,0.6],age:'any',fit:'classic||',props:'bag',acts:'walkBag 10-20 route 5, look 4-8 stay 1',with:'grocer depanneurClerk'})]),
G('pharmacy','Pharmacies and opticians',[
  R('pharmacyClerk','Pharmacy clerk on a break','shopfront',[[9,21]],{count:[0.01,0.04],fit:'smart|uniform-blue name-tag|white',props:'cup',acts:'sip 6-12 stay 3, idlePhone 4-8 stay 2',with:'shopClerk'}),
  R('optician','Optician','shopfront',[[10,18]],{days:'week',count:[0.005,0.02],fit:'smart|name-tag|',props:'glasses',acts:'wipe 6-12 stay 3, present 4-8 stay 2',with:'retireeWalker'})]),
G('hair','Hair and beauty',[
  R('barber','Barber in the doorway','shopfront',[[9,19]],{count:[0.02,0.06],age:'any',fit:'street|apron|black',props:'',acts:'leanW 8-16 stay 3, armsX 6-12 stay 2, talk 4-8 stay 2, laugh 2-4 stay 1',with:'barberRegular'}),
  R('barberRegular','Barber shop regular','shopfront',[[10,18]],{count:[0.01,0.04],age:'old',fit:'classic|cap|',props:'',acts:'sit 10-20 stay 3, talk 6-12 stay 3, laugh 2-4 stay 1',with:'barber'}),
  R('hairdresser','Hairdresser on a break','shopfront',[[9,20]],{count:[0.01,0.04],fit:'alt|apron|black',props:'cup',acts:'smoke 4-8 stay 2, idlePhone 4-8 stay 2, sip 4-8 stay 2',with:'shopClerk'}),
  R('tattooArtist','Tattoo artist','shopfront alley',[[12,23]],{count:[0.005,0.02],fit:'alt||black',props:'',acts:'smoke 4-8 stay 2, leanW 6-12 stay 3, idlePhone 4-8 stay 1',with:'barber'})]),
G('offices','Offices',[
  R('officeWorker','Office worker','office street',[[8,10],[12,13],[17,19]],{days:'week',wx:'any',count:[0.3,1],age:'adult',fit:'smart|lanyard|',props:'cup phone bag',acts:'walkCup 10-20 route 5, call 6-12 patrol 2, idlePhone 4-8 stay 1',with:'officeSmoker'}),
  R('officeSmoker','Office smoker','office alley',[[9,18]],{days:'week',wx:'any',count:[0.05,0.2],crew:[1,3],fit:'smart|lanyard|',props:'',acts:'smoke 5-10 stay 4, talk 6-12 stay 2, idlePhone 4-8 stay 1',with:'officeWorker'}),
  R('lunchWalker','Lunch walker','office street park square',[[11,14]],{days:'week',count:[0.2,0.6],crew:[1,3],fit:'smart|lanyard|',props:'bite cup',acts:'walk 10-20 route 4, eat 4-8 wander 2, talk 6-12 stay 2',with:'hotdogVendor foodTruckLine'}),
  R('executive','Executive on the phone','office street',[[7,19]],{days:'week',count:[0.03,0.1],fit:'smart|suit|navy charcoal',props:'phone',acts:'walkCall 10-20 patrol 5, call 6-12 stay 2, armsX 4-8 stay 1',with:'officeWorker'}),
  R('receptionist','Receptionist on a break','office',[[9,17]],{days:'week',count:[0.01,0.04],fit:'smart|lanyard|',props:'cup',acts:'sip 6-12 stay 3, idlePhone 4-8 stay 2',with:'officeWorker'}),
  R('lunchBench','Office lunch on a bench','park square',[[11,14]],{days:'week',count:[0.1,0.4],crew:[1,2],fit:'smart|lanyard|',props:'bite',acts:'sitEat 10-20 stay 4, sitPhone 6-12 stay 2, sitTalk 6-12 stay 1',with:'lunchWalker'})]),
G('tech','Tech and games',[
  R('developer','Developer getting air','office street',[[10,20]],{days:'week',count:[0.05,0.2],age:'young',fit:'indie|headset backpack|',props:'cup',acts:'walkCup 8-16 route 3, sip 4-8 stay 2, idlePhone 4-8 stay 1, stretch 3-6 stay 1',with:'gameDev startupFounder'}),
  R('gameDev','Game developer','office street terrace',[[10,22]],{days:'week',count:[0.05,0.2],crew:[1,3],age:'young',fit:'alt|lanyard|',props:'cup',acts:'talk 8-16 stay 3, laugh 2-4 stay 1, sip 4-8 stay 2',with:'developer'}),
  R('startupFounder','Startup founder pacing','office street',[[8,22]],{count:[0.01,0.04],age:'young',fit:'smart|backpack|',props:'phone',acts:'walkCall 10-20 patrol 5, call 6-12 stay 2',with:'developer'}),
  R('aiResearcher','Researcher with a whiteboard marker still in hand','office terrace',[[10,21]],{days:'week',count:[0.01,0.03],fit:'indie|lanyard|',props:'pen cup',acts:'talk 8-16 stay 3, point 3-6 stay 2, sip 4-8 stay 1',with:'developer'}),
  R('remoteWorker','Remote worker on a call outside','park terrace street',[[9,17]],{days:'week',count:[0.05,0.2],fit:'indie|headset|',props:'laptop',acts:'type 15-30 stay 4, walkCall 8-16 patrol 2',with:'laptopNomad'})]),
G('finance','Banks and offices downtown',[
  R('bankTeller','Bank teller on a break','office shopfront',[[9,17]],{days:'week',count:[0.01,0.04],fit:'smart|name-tag|navy',props:'cup',acts:'sip 6-12 stay 3, idlePhone 4-8 stay 2',with:'officeWorker'}),
  R('financeAnalyst','Analyst between meetings','office street',[[7,20]],{days:'week',count:[0.05,0.15],fit:'smart|suit|navy',props:'phone cup',acts:'walkCall 8-16 patrol 4, walkCup 8-16 route 3',with:'executive'}),
  R('insuranceAgent','Insurance adjuster with a clipboard','street',[[9,17]],{days:'week',count:[0.005,0.02],fit:'smart||',props:'clipboard cam',acts:'clipboard 6-12 stay 3, photo 4-8 stay 2',with:'lockedOut'})]),
G('law','Courts and law',[
  R('lawyer','Lawyer in robes','street square',[[8,18]],{days:'week',count:[0.01,0.05],fit:'smart|formal|black',props:'folder',acts:'walkCall 8-16 patrol 4, talk 6-12 stay 2, armsX 4-8 stay 1',with:'courtClerk'}),
  R('courtClerk','Court clerk with files','street',[[8,17]],{days:'week',count:[0.01,0.03],fit:'smart|lanyard|',props:'box',acts:'walkBox 6-12 route 4, sip 4-8 stay 1',with:'lawyer'}),
  R('notary','Notary','street office',[[9,17]],{days:'week',count:[0.005,0.02],age:'old',fit:'smart|suit|grey',props:'folder',acts:'walk 8-16 route 3, nod 2-4 stay 1',with:'lawyer'})]),
G('cityhall','City hall',[
  R('cityClerk','City clerk','square street',[[8,17]],{days:'week',count:[0.01,0.04],fit:'smart|lanyard|',props:'folder cup',acts:'walkCup 8-16 route 4, sip 4-8 stay 1',with:'councillorAide'}),
  R('councillorAide','Councillor\'s aide','square street',[[8,19]],{days:'week',count:[0.005,0.02],age:'young',fit:'smart|lanyard|',props:'phone',acts:'walkCall 8-16 patrol 4, call 6-12 stay 2',with:'cityClerk'}),
  R('weddingCouple','Couple just married at city hall','square church',[[10,18]],{days:'weekend',count:[0.005,0.02],crew:[2,2],fit:'smart|formal|white black',props:'flowers',acts:'pose 6-12 stay 4, laugh 2-4 stay 2, hug 3-6 stay 1',with:'weddingPhotographer weddingGuest'}),
  R('weddingGuest','Wedding guest','square church',[[10,20]],{days:'weekend',count:[0.01,0.05],crew:[2,6],age:'any',fit:'smart|formal|',props:'glass',acts:'clap 3-6 stay 2, talk 6-12 stay 3, laugh 2-4 stay 2, photo 3-6 stay 1',with:'weddingCouple'})]),
G('health','Health care',[
  R('nurse','Nurse after a shift','hospital street metro',[[6,8],[18,20]],{wx:'any',count:[0.05,0.2],fit:'work|scrubs|blue teal',props:'bag cup',acts:'walkCup 8-16 route 4, stretch 3-6 stay 1, yawn 2-4 stay 1',with:'doctor careAide'}),
  R('nightNurse','Night nurse on a break','hospital',[[22,6]],{wx:'any',count:[0.02,0.08],fit:'work|scrubs|blue',props:'cup',acts:'sip 6-12 stay 3, stretch 3-6 stay 1, idlePhone 4-8 stay 2',with:'paramedic'}),
  R('doctor','Doctor on a call','hospital street',[[7,20]],{count:[0.01,0.05],fit:'smart|lanyard|white',props:'phone cup',acts:'walkCall 8-16 patrol 4, sip 4-8 stay 2',with:'nurse'}),
  R('careAide','Home care aide','street',[[7,20]],{wx:'any',count:[0.02,0.06],fit:'work|scrubs lanyard|lilac',props:'bag',acts:'walkBag 8-16 route 4, call 4-8 stay 1',with:'retireeWalker'}),
  R('physioWalk','Physio walking a patient','park street',[[9,16]],{days:'week',count:[0.005,0.02],crew:[2,2],age:'any',fit:'sporty|lanyard|',props:'cane',acts:'walk 8-16 route 4, idle 4-8 stay 2, nod 2-4 stay 1',with:'retireeWalker'}),
  R('bloodDriveVolunteer','Blood drive volunteer','square street',[[10,18]],{count:[0.005,0.02],age:'young',fit:'sporty|vest|red',props:'flyers',acts:'present 6-12 stay 4, wave 2-4 stay 1',with:'officeWorker'})]),
G('emergency','Emergency services',[
  R('firefighter','Firefighter outside the station','street',[[0,24]],{wx:'any',count:[0.01,0.04],crew:[1,3],fit:'work|uniform-navy|navy yellow',props:'hose',acts:'armsX 8-16 stay 3, wipe 6-12 stay 2, talk 6-12 stay 2, laugh 2-4 stay 1',with:'paramedic policeOfficer'}),
  R('paramedic','Paramedic','street hospital',[[0,24]],{wx:'any',count:[0.01,0.04],crew:[2,2],fit:'work|uniform-navy hi-vis|navy',props:'bag',acts:'idle 8-16 stay 3, sip 4-8 stay 2, talkRadio 4-8 stay 1',with:'firefighter nightNurse'}),
  R('policeOfficer','Police officer on foot','street square metro',[[0,24]],{wx:'any',count:[0.02,0.08],crew:[1,2],fit:'smart|uniform-navy cap|navy',props:'radio',acts:'patrolWalk 10-20 patrol 5, armsX 6-12 stay 2, talkRadio 4-8 stay 1, point 2-4 stay 1',with:'tourist cyclePolice'}),
  R('cyclePolice','Bike patrol officer','quay park bikepath',[[9,21]],{season:'summer',count:[0.01,0.03],crew:[2,2],fit:'sporty|uniform-navy helmet|navy',props:'bike',acts:'cycle 10-20 route 3, idle 6-12 stay 3, point 2-4 stay 1',with:'policeOfficer'}),
  R('mountedPolice','Mounted police','square quay',[[11,19]],{count:[0.003,0.01],crew:[1,2],fit:'smart|uniform-navy helmet|navy',props:'reins',acts:'reins 20-40 stay 5, wave 2-4 stay 1',with:'tourist touristFamily'}),
  R('lifeguard','Beach lifeguard','quay river',[[10,19]],{season:'summer',wx:'dry',count:[0.005,0.02],age:'young',fit:'sporty|cap|red',props:'whistle',acts:'binoc 6-12 stay 4, armsX 6-12 stay 2',with:'touristFamily'})]),
G('security','Security',[
  R('securityGuard','Security guard','office shopfront',[[0,24]],{wx:'any',count:[0.02,0.08],fit:'smart|uniform-black|black',props:'radio',acts:'armsX 10-20 stay 4, patrolWalk 8-16 patrol 2, talkRadio 3-6 stay 1',with:'officeWorker'}),
  R('nightWatch','Night watchman','construction office port',[[20,6]],{wx:'any',count:[0.01,0.04],age:'old',fit:'work|uniform-black|',props:'torch',acts:'patrolWalk 10-20 patrol 5, sip 4-8 stay 2',with:'policeOfficer'}),
  R('bouncer','Bouncer','bar',[[21,3]],{wx:'any',count:[0.02,0.06],fit:'smart|uniform-black|black',props:'',acts:'armsX 15-40 stay 6, nod 2-4 stay 1',with:'clubber doorman'}),
  R('mallGuard','Shopping arcade guard','shopfront metro',[[9,21]],{count:[0.01,0.03],fit:'smart|uniform-black|',props:'radio',acts:'patrolWalk 10-20 patrol 4, idle 6-12 stay 2',with:'shopClerk'})]),
G('parking','Parking',[
  R('parkingAgent','Parking agent','street parking',[[8,21]],{days:'week',wx:'any',count:[0.02,0.08],fit:'smart|uniform-black cap|',props:'scanner',acts:'scan 4-8 route 5, writeTicket 4-8 stay 2',with:'towDriver'}),
  R('towDriver','Tow truck driver','street parking',[[0,24]],{wx:'any',count:[0.005,0.02],fit:'work|hi-vis cap|yellow',props:'',acts:'kneelSet 6-12 stay 3, armsX 4-8 stay 2, call 4-8 stay 1',with:'parkingAgent'}),
  R('parkingAttendant','Parking lot attendant','parking',[[7,23]],{count:[0.01,0.04],age:'old',fit:'work|cap|',props:'',acts:'sit 10-20 stay 4, wave 2-4 stay 1',with:'valet'})]),
G('education','Schools',[
  R('teacher','Teacher on a field trip','square park quay church',[[9,15]],{days:'week',count:[0.01,0.04],fit:'classic|lanyard|',props:'clipboard',acts:'clipboard 6-12 stay 3, point 3-6 stay 2, present 4-8 stay 2',with:'schoolTrip museumGuide'}),
  R('crossingGuard','Crossing guard','street school',[[7,9],[11,13],[15,16]],{days:'week',wx:'any',count:[0.02,0.06],age:'old',fit:'work|hi-vis cap|orange',props:'stopSign',acts:'stopHand 6-12 stay 4, wave 2-4 stay 2',with:'schoolKids parentStroller'}),
  R('daycareWorker','Daycare worker with a rope line','park street',[[9,11],[14,16]],{days:'week',count:[0.01,0.04],fit:'sporty|vest|yellow',props:'rope',acts:'walkKid 8-16 route 4, point 3-6 stay 1',with:'daycareKids'}),
  R('daycareKids','Toddlers on a rope','park street',[[9,11],[14,16]],{days:'week',count:[0,0],crew:[4,8],age:'kid',fit:'kids|vest|yellow',props:'',acts:'walk 8-16 route 4, hop 2-4 stay 1',with:'daycareWorker'}),
  R('professor','Professor walking to class','school street',[[8,18]],{days:'week',count:[0.01,0.04],age:'old',fit:'smart|scarf|tweed',props:'bag book',acts:'walkBag 8-16 route 4, talk 4-8 stay 1',with:'universityStudent'}),
  R('schoolKids','Kids walking to school','street school',[[7,9],[15,17]],{days:'week',count:[0.1,0.4],crew:[2,4],age:'kid',fit:'kids|backpack|',props:'',acts:'walk 8-16 route 5, hop 2-4 stay 1, laugh 2-4 stay 1',with:'crossingGuard'})]),
G('students','Students',[
  R('universityStudent','University student','school street metro park',[[8,23]],{count:[0.2,0.8],crew:[1,3],age:'young',fit:'indie|backpack|',props:'book cup phone',acts:'walkPhone 8-16 route 4, talk 6-12 stay 2, laugh 2-4 stay 1, idlePhone 4-8 stay 1',with:'professor studyGroup'}),
  R('studyGroup','Study group on the grass','park terrace',[[10,20]],{season:'summer',count:[0.02,0.08],crew:[3,4],age:'young',fit:'indie||',props:'book laptop',acts:'grassRead 10-20 stay 4, grassTalk 6-12 stay 2, grassLaugh 2-4 stay 1',with:'universityStudent'}),
  R('highSchoolers','High schoolers after class','street park metro',[[15,19]],{days:'week',count:[0.1,0.4],crew:[2,5],age:'young',fit:'y2k|backpack|',props:'phone',acts:'talk 6-12 stay 3, laugh 2-4 stay 2, idlePhone 4-8 stay 2, push 2-4 stay 1',with:'skateboarder'}),
  R('artStudent','Art student sketching','square park church',[[9,19]],{count:[0.02,0.08],age:'young',fit:'alt|backpack|',props:'pad',acts:'sketch 10-20 stay 4, sitSketch 10-20 stay 2, look 4-8 stay 1',with:'pleinAir'}),
  R('exchangeStudent','Exchange student','street square metro',[[9,23]],{count:[0.05,0.2],crew:[1,3],age:'young',fit:'y2k|backpack|',props:'phone map',acts:'mapH 6-12 stay 2, photo 4-8 wander 3, laugh 2-4 stay 1',with:'universityStudent'}),
  R('musicStudent','Music student with a cello case','street metro',[[8,22]],{count:[0.01,0.04],age:'young',fit:'smart||black',props:'case',acts:'walkBag 8-16 route 4, idle 4-8 stay 1',with:'buskerViolin'})]),
G('families','Families',[
  R('parentStroller','Parent with a stroller','street park',[[8,19]],{count:[0.1,0.4],fit:'sporty||',props:'stroller cup',acts:'pushStroller 10-20 route 5, sip 4-8 stay 1, look 4-8 stay 1',with:'parentStroller dogOwner'}),
  R('dadKid','Parent carrying a kid','street square park',[[8,20]],{count:[0.05,0.2],fit:'street||',props:'',acts:'carryKid 8-16 wander 4, walkKid 8-16 route 3, point 2-4 stay 1',with:'touristFamily'}),
  R('grandparentKid','Grandparent with a grandkid','park street',[[9,18]],{count:[0.05,0.2],crew:[2,2],age:'old',fit:'classic||',props:'',acts:'walk 8-16 route 4, point 3-6 stay 2, sit 6-12 stay 1',with:'kidsPlaying iceCreamCart'}),
  R('kidsPlaying','Kids playing','park square',[[9,20]],{count:[0.1,0.4],crew:[2,4],age:'kid',fit:'kids||',props:'ball',acts:'runBall 6-12 wander 4, hop 3-6 stay 2, laugh 2-4 stay 1',with:'parentStroller grandparentKid'}),
  R('birthdayParty','Kid\'s birthday picnic','park',[[11,17]],{days:'weekend',season:'summer',count:[0.01,0.03],crew:[5,8],age:'any',fit:'kids||',props:'balloon',acts:'grassEat 8-16 stay 3, hop 3-6 stay 2, clap 2-4 stay 1',with:'balloonArtist'})]),
G('retirees','Retirees',[
  R('retireeWalker','Retiree on a morning walk','street park quay',[[6,11],[15,18]],{wx:'any',count:[0.1,0.4],crew:[1,2],age:'old',fit:'classic|cap|',props:'cane',acts:'walk 10-20 route 5, look 4-8 stay 2, talk 4-8 stay 1',with:'mailCarrier pigeonFeeder'}),
  R('chessPlayer','Chess player','park square',[[9,20]],{season:'summer',count:[0.02,0.08],crew:[2,3],age:'old',fit:'classic|cap|',props:'chess',acts:'chess 20-60 stay 6, armsX 4-8 stay 1',with:'chessPlayer'}),
  R('pigeonFeeder','Pigeon feeder','park square',[[7,18]],{count:[0.02,0.08],age:'old',fit:'classic|hat|',props:'bite',acts:'sitFeed 15-30 stay 5, sitLook 4-8 stay 1',with:'retireeWalker'}),
  R('benchPhilosopher','Bench regular with opinions','park square quay',[[9,19]],{count:[0.02,0.08],age:'old',fit:'classic|cap|',props:'paper',acts:'sitLook 10-20 stay 4, sitTalk 6-12 stay 2, book 6-12 stay 1',with:'retireeWalker pigeonFeeder'}),
  R('bocceTeam','Bocce players','park',[[10,20]],{season:'summer',count:[0.01,0.04],crew:[3,4],age:'old',fit:'classic|cap|',props:'ball',acts:'bocce 6-12 stay 4, armsX 4-8 stay 2, laugh 2-4 stay 1',with:'bocceTeam'}),
  R('mallWalker','Retiree power walker','street quay',[[7,10]],{wx:'any',count:[0.05,0.2],crew:[1,3],age:'old',fit:'sporty|cap|',props:'',acts:'powerWalk 10-20 route 6, puff 2-4 stay 1',with:'retireeWalker'}),
  R('volunteerGreeter','Retired volunteer greeter','square church',[[10,16]],{count:[0.005,0.02],age:'old',fit:'classic|vest lanyard|red',props:'map',acts:'present 6-12 stay 4, point 3-6 stay 2',with:'tourist'})]),
G('religion','Churches',[
  R('priest','Priest on the steps','church',[[8,19]],{count:[0.01,0.04],age:'old',fit:'smart|formal|black',props:'book',acts:'idle 8-16 stay 3, nod 2-4 stay 1, talk 4-8 stay 2',with:'churchVolunteer worshipper'}),
  R('churchVolunteer','Church volunteer','church',[[9,17]],{count:[0.01,0.04],age:'old',fit:'classic|cardigan|',props:'flowers',acts:'sweep 8-16 wander 3, vendor 4-8 stay 1, talk 4-8 stay 1',with:'priest'}),
  R('choirSinger','Choir singer arriving','church',[[9,12],[17,20]],{days:'weekend',count:[0.01,0.05],crew:[1,3],age:'any',fit:'smart||black',props:'folder',acts:'talk 6-12 stay 3, hum 4-8 stay 1',with:'priest'}),
  R('worshipper','Churchgoer','church square',[[8,12],[17,19]],{days:'weekend',count:[0.05,0.2],crew:[1,3],age:'old',fit:'smart|formal|',props:'',acts:'walk 8-16 route 4, talk 4-8 stay 2',with:'priest'}),
  R('organistBreak','Organist getting air','church',[[10,18]],{count:[0.005,0.01],age:'old',fit:'smart||',props:'',acts:'stretch 3-6 stay 2, look 6-12 stay 3',with:'priest'}),
  R('candleLighter','Visitor who came to light a candle','church',[[8,20]],{count:[0.01,0.04],age:'any',fit:'classic||',props:'',acts:'look 6-12 stay 3, walk 6-12 route 2',with:'priest'})]),
G('faiths','Other faiths and community',[
  R('mosqueGoer','Friday prayer crowd','street',[[12,14]],{count:[0.01,0.05],crew:[2,5],age:'any',fit:'classic||',props:'',acts:'talk 6-12 stay 3, walk 6-12 route 2',with:'mosqueGoer'}),
  R('synagogueGoer','Saturday morning walkers','street',[[9,12]],{days:'weekend',count:[0.01,0.05],crew:[2,4],age:'any',fit:'smart|formal|black',props:'',acts:'walk 8-16 route 4, talk 6-12 stay 2',with:'synagogueGoer'}),
  R('templeVolunteer','Temple volunteer with a tray of sweets','street shopfront',[[10,19]],{count:[0.005,0.02],age:'any',fit:'classic||saffron',props:'tray',acts:'tray 6-12 stay 3, present 4-8 stay 2',with:'tourist'}),
  R('communityElder','Neighbourhood elder','street shopfront',[[9,19]],{count:[0.02,0.06],age:'old',fit:'classic|cap|',props:'',acts:'sit 10-20 stay 4, talk 6-12 stay 3, wave 2-4 stay 1',with:'shopkeeper retireeWalker'})]),
G('port','The working port',[
  R('longshoreman','Longshoreman','port',[[6,18],[18,2]],{wx:'any',count:[0.05,0.2],crew:[2,3],fit:'work|hi-vis hardhat|orange',props:'radio',acts:'signal 10-20 stay 3, walk 8-16 route 3, sip 4-8 stay 1, talk 4-8 stay 1',with:'portSecurity craneOp'}),
  R('craneOp','Crane operator on a break','port',[[6,22]],{wx:'any',count:[0.01,0.04],fit:'work|hi-vis hardhat|orange',props:'coffee',acts:'sip 6-12 stay 3, look 6-12 stay 2, stretch 3-6 stay 1',with:'longshoreman'}),
  R('portSecurity','Port security','port quay',[[0,24]],{wx:'any',count:[0.01,0.04],fit:'smart|uniform-black hi-vis|',props:'radio',acts:'patrolWalk 10-20 patrol 5, talkRadio 3-6 stay 1',with:'longshoreman'}),
  R('sailor','Sailor on shore leave','port quay street',[[10,23]],{count:[0.02,0.08],crew:[1,3],fit:'work|cap|navy',props:'phone',acts:'walk 8-16 route 4, call 6-12 stay 2, look 4-8 stay 1',with:'tourist depanneurClerk'}),
  R('shipChandler','Ship supplier with a cart','port',[[7,17]],{days:'week',count:[0.005,0.02],fit:'work|cap|',props:'box dolly',acts:'walkBox 6-12 route 4, clipboard 4-8 stay 2',with:'sailor'}),
  R('railWorker','Port railway worker','port',[[0,24]],{wx:'any',count:[0.01,0.04],fit:'work|hi-vis hardhat|orange',props:'radio lantern',acts:'signal 8-16 stay 3, walk 8-16 route 3, talkRadio 4-8 stay 1',with:'longshoreman'}),
  R('cruiseGreeter','Cruise terminal greeter','port square',[[7,18]],{season:'summer',count:[0.01,0.04],fit:'smart|uniform-navy lanyard|',props:'sign',acts:'present 8-16 stay 4, wave 2-4 stay 2, point 2-4 stay 1',with:'cruisePassenger'})]),
G('river','On the river',[
  R('boatCaptain','Tour boat captain','quay river',[[9,22]],{season:'summer',count:[0.005,0.02],age:'any',fit:'smart|cap|navy white',props:'rope',acts:'idle 8-16 stay 3, coil 6-12 stay 2, wave 2-4 stay 1',with:'deckhand tourist'}),
  R('deckhand','Deckhand','quay river',[[9,22]],{season:'summer',count:[0.01,0.04],age:'young',fit:'work|cap|navy',props:'rope',acts:'coil 8-16 stay 4, walk 6-12 route 2, wave 2-4 stay 1',with:'boatCaptain'}),
  R('jetboatGuide','Rapids boat guide','quay river',[[10,19]],{season:'summer',count:[0.005,0.02],age:'young',fit:'sporty|raincoat|yellow',props:'',acts:'present 6-12 stay 3, laugh 2-4 stay 1, point 3-6 stay 1',with:'tourist'}),
  R('kayakRenter','Kayak and paddleboat renter','quay river',[[10,20]],{season:'summer',count:[0.005,0.02],age:'young',fit:'sporty|cap|',props:'paddle',acts:'carryPole 6-12 route 2, present 4-8 stay 3',with:'touristFamily'}),
  R('angler','Angler','quay river',[[5,21]],{wx:'any',count:[0.05,0.2],crew:[1,2],age:'old',fit:'classic|cap|olive',props:'rod',acts:'fish 30-90 stay 6, sip 4-8 stay 1',with:'angler'}),
  R('surferRiver','River surfer','river quay',[[8,20]],{season:'summer',count:[0.005,0.02],crew:[1,3],age:'young',fit:'sporty|wetsuit|black',props:'board',acts:'walkBoard 6-12 route 3, stretch 3-6 stay 2',with:'surferRiver'}),
  R('marinaAttendant','Marina attendant','quay river',[[8,21]],{season:'summer',count:[0.005,0.02],fit:'work|cap|navy',props:'rope',acts:'coil 6-12 stay 3, wave 2-4 stay 1, walk 6-12 route 2',with:'yachtOwner'}),
  R('yachtOwner','Weekend sailor','quay river',[[10,20]],{days:'weekend',season:'summer',count:[0.005,0.02],crew:[1,2],age:'old',fit:'classic|cap|white navy',props:'cup',acts:'sip 6-12 stay 3, coil 4-8 stay 2',with:'marinaAttendant'})]),
G('parks','Parks',[
  R('parkGardener','Gardener','park square',[[6,15]],{days:'week',count:[0.05,0.2],crew:[1,2],fit:'work|hi-vis gloves|green',props:'rake',acts:'rake 10-25 wander 4, kneelSet 6-12 stay 2, walkBag 6-12 route 1',with:'treeTrimmer litterPicker'}),
  R('treeTrimmer','Tree trimmer','park street',[[7,15]],{days:'week',count:[0.01,0.04],crew:[2,3],fit:'work|hardhat hi-vis harness|orange',props:'saw',acts:'saw 10-20 stay 3, look 4-8 stay 2, signal 3-6 stay 1',with:'parkGardener'}),
  R('parkRanger','Park warden','park quay',[[8,20]],{count:[0.01,0.03],fit:'work|uniform-navy hat|green',props:'radio',acts:'patrolWalk 10-20 patrol 5, point 3-6 stay 1, talkRadio 3-6 stay 1',with:'drone dogOwner'}),
  R('lawnMower','Mower on foot','park',[[7,14]],{days:'week',season:'summer',count:[0.01,0.04],fit:'work|hi-vis earmuffs|green',props:'mower',acts:'pushMower 15-40 route 5, wipe 3-6 stay 1',with:'parkGardener'}),
  R('rinkFlooder','Rink flooder','park',[[20,6]],{season:'winter',wx:'any',count:[0.005,0.02],fit:'work|tuque parka|',props:'hose',acts:'hose 20-40 wander 5, stamp 3-6 stay 1',with:'iceSkater'}),
  R('communityGardener','Community gardener','park',[[7,20]],{season:'summer',count:[0.02,0.08],age:'any',fit:'work|hat gloves|',props:'watering',acts:'kneelSet 10-20 stay 4, water 6-12 stay 2, talk 4-8 stay 1',with:'communityGardener'}),
  R('urbanBeekeeper','Urban beekeeper','park rooftop',[[9,17]],{season:'summer',count:[0.003,0.01],fit:'work|veil overalls|white',props:'frame',acts:'look 8-16 stay 4, kneelSet 6-12 stay 2',with:'communityGardener'})]),
G('animals','Animal care',[
  R('dogWalkerPro','Professional dog walker','street park',[[8,17]],{wx:'any',count:[0.05,0.2],fit:'sporty|backpack|',props:'leash',acts:'walkLeash 10-20 route 5, pullDog 4-8 stay 2, scoop 2-4 stay 1',with:'dogOwner mailCarrier'}),
  R('dogOwner','Dog owner','street park quay',[[6,23]],{wx:'any',count:[0.2,0.6],age:'any',fit:'street||',props:'leash',acts:'walkLeash 10-20 route 5, pullDog 4-8 stay 2, idlePhone 4-8 stay 1',with:'dogOwner dogWalkerPro'}),
  R('dogParkRegular','Dog park regular','park',[[6,21]],{wx:'any',count:[0.05,0.2],crew:[1,3],age:'any',fit:'sporty||',props:'ball',acts:'throw 4-8 stay 3, idle 6-12 stay 2, talk 6-12 stay 2',with:'dogParkRegular'}),
  R('dogGroomer','Dog groomer at the door','shopfront',[[9,18]],{days:'week',count:[0.005,0.02],fit:'work|apron|teal',props:'leash',acts:'walkLeash 6-12 route 2, wipe 4-8 stay 2',with:'dogOwner'}),
  R('petShopClerk','Pet shop clerk','shopfront',[[10,20]],{count:[0.005,0.02],age:'young',fit:'indie|apron|green',props:'box',acts:'idleBox 6-12 stay 3, leanW 6-12 stay 2',with:'dogOwner'}),
  R('catLady','Neighbour who feeds the alley cats','alley',[[6,9],[18,21]],{count:[0.01,0.03],age:'old',fit:'classic|cardigan|',props:'bowl',acts:'scoop 6-12 stay 3, look 4-8 stay 2',with:'communityElder'}),
  R('vetTech','Vet tech walking a patient','street',[[9,18]],{days:'week',count:[0.003,0.01],fit:'work|scrubs|teal',props:'leash',acts:'walkLeash 8-16 route 4, pat 3-6 stay 1',with:'dogOwner'})]),
G('nature','Nature watchers',[
  R('birdwatcher','Birdwatcher','park quay',[[6,18]],{count:[0.02,0.06],age:'old',fit:'classic|hat|olive',props:'binoc',acts:'binoc 10-20 stay 5, look 4-8 stay 2',with:'birdwatcher'}),
  R('squirrelFeeder','Squirrel feeder','park',[[8,18]],{count:[0.01,0.04],age:'any',fit:'classic||',props:'bite',acts:'scoop 6-12 stay 3, sitFeed 10-20 stay 3',with:'parkRanger'}),
  R('stargazer','Amateur astronomer','quay park',[[21,3]],{wx:'dry',count:[0.005,0.02],age:'any',fit:'indie|tuque|',props:'telescope',acts:'look 10-20 stay 5, point 3-6 stay 2',with:'stargazer'})]),
G('sport','Running and fitness',[
  R('jogger','Jogger','quay park street bikepath',[[6,10],[17,21]],{wx:'any',count:[0.2,0.6],age:'any',fit:'sporty|headset|',props:'',acts:'jog 10-20 route 6, puff 3-6 stay 1, stretch 3-6 stay 1',with:'runningClub'}),
  R('runningClub','Running club','quay park',[[6,8],[18,20]],{count:[0.01,0.04],crew:[4,8],fit:'sporty||',props:'',acts:'jog 10-20 route 6, stretch 6-12 stay 2, laugh 2-4 stay 1',with:'jogger'}),
  R('personalTrainer','Personal trainer','park quay',[[6,10],[16,20]],{count:[0.01,0.04],crew:[2,2],fit:'sporty||black',props:'',acts:'clap 3-6 stay 2, point 3-6 stay 2, squat 6-12 stay 2, jacks 6-12 stay 2',with:'bootcampCoach'}),
  R('bootcampCoach','Bootcamp coach','park',[[6,9]],{count:[0.005,0.02],crew:[5,8],fit:'sporty|cap|',props:'whistle',acts:'jacks 8-16 stay 4, squat 8-16 stay 3, clap 3-6 stay 1',with:'personalTrainer'}),
  R('yogaTeacher','Yoga teacher','park quay',[[7,10],[17,19]],{season:'summer',count:[0.005,0.02],crew:[4,8],fit:'sporty||',props:'mat',acts:'yogaT 10-20 stay 4, yogaW 10-20 stay 3, lotus 10-20 stay 2',with:'yogaTeacher'}),
  R('calisthenics','Calisthenics crew at the bars','park',[[8,20]],{season:'summer',count:[0.01,0.04],crew:[2,4],age:'young',fit:'sporty||',props:'',acts:'pullup 4-8 stay 3, pushup 6-12 stay 2, puff 3-6 stay 1',with:'personalTrainer'}),
  R('rollerblader','Rollerblader','quay bikepath',[[10,21]],{season:'summer',count:[0.02,0.08],age:'young',fit:'y2k|helmet|',props:'',acts:'skateIn 10-20 route 6, idle 4-8 stay 1',with:'skateboarder'})]),
G('ballgames','Ball games',[
  R('soccerPickup','Pickup soccer','park',[[16,21]],{season:'summer',count:[0.01,0.04],crew:[4,8],age:'young',fit:'sporty||',props:'ball',acts:'runBall 8-16 wander 5, puff 3-6 stay 1, clap 2-4 stay 1',with:'soccerPickup'}),
  R('basketballPickup','Pickup basketball','park',[[14,22]],{season:'summer',count:[0.01,0.04],crew:[3,6],age:'young',fit:'street||',props:'ball',acts:'dribble 8-16 wander 5, shoot 3-6 stay 2, laugh 2-4 stay 1',with:'basketballPickup'}),
  R('frisbee','Frisbee throwers','park',[[11,21]],{season:'summer',count:[0.02,0.06],crew:[2,3],age:'young',fit:'sporty||',props:'disc',acts:'throw 4-8 stay 4, run 3-6 wander 2',with:'frisbee'}),
  R('volleyball','Beach volleyball','quay park',[[12,21]],{season:'summer',count:[0.005,0.02],crew:[4,4],age:'young',fit:'sporty||',props:'ball',acts:'bump 6-12 stay 4, laugh 2-4 stay 1',with:'volleyball'}),
  R('tennisPair','Tennis players walking to the courts','park street',[[8,20]],{season:'summer',count:[0.01,0.03],crew:[2,2],fit:'sporty|cap|white',props:'racket',acts:'walk 8-16 route 4, talk 4-8 stay 2',with:'tennisPair'})]),
G('winter','Winter sport',[
  R('iceSkater','Skater on the outdoor rink','park river quay',[[10,22]],{season:'winter',wx:'any',count:[0.1,0.4],crew:[1,3],age:'any',fit:'classic|tuque gloves|red',props:'skates',acts:'iceSkate 15-30 wander 5, laugh 2-4 stay 1, puff 3-6 stay 1',with:'iceSkater rinkFlooder'}),
  R('hockeyKids','Kids playing shinny','park',[[14,21]],{season:'winter',wx:'any',count:[0.02,0.06],crew:[4,6],age:'kid',fit:'kids|tuque helmet|',props:'stick',acts:'iceSkate 10-20 wander 5, shoot 3-6 stay 2, laugh 2-4 stay 1',with:'hockeyKids'}),
  R('skier','Cross-country skier','park',[[8,17]],{season:'winter',wx:'snow',count:[0.01,0.04],age:'any',fit:'sporty|tuque|',props:'poles',acts:'ski 15-30 route 5, puff 3-6 stay 1',with:'snowshoer'}),
  R('snowshoer','Snowshoer','park',[[8,17]],{season:'winter',wx:'snow',count:[0.01,0.04],crew:[1,2],age:'old',fit:'classic|tuque|',props:'poles',acts:'walk 10-20 route 5, puff 3-6 stay 1',with:'skier'}),
  R('sledFamily','Family with a sled','park street',[[10,17]],{season:'winter',wx:'snow',count:[0.02,0.08],crew:[2,3],age:'any',fit:'kids|tuque|',props:'sled',acts:'pullSled 10-20 route 4, laugh 2-4 stay 1, throw 3-6 stay 1',with:'kidsPlaying'}),
  R('snowmanBuilders','Snowman builders','park square',[[10,17]],{season:'winter',wx:'snow',count:[0.01,0.04],crew:[2,4],age:'any',fit:'kids|tuque|',props:'',acts:'scoop 6-12 stay 4, pat 4-8 stay 2, laugh 2-4 stay 1',with:'sledFamily'})]),
G('skate','Boards and wheels',[
  R('skateboarder','Skateboarder','square quay street',[[10,23]],{wx:'dry',count:[0.05,0.2],crew:[1,3],age:'young',fit:'street|cap|',props:'board',acts:'skate 8-16 wander 4, ollie 2-4 stay 2, idle 4-8 stay 1, film 3-6 stay 1',with:'skateboarder highSchoolers'}),
  R('scooterKid','Kid on a scooter','park street',[[9,19]],{wx:'dry',count:[0.05,0.2],age:'kid',fit:'kids|helmet|',props:'scooter',acts:'scooter 8-16 route 5, hop 2-4 stay 1',with:'parentStroller'}),
  R('eScooterRider','Electric scooter rider','street bikepath',[[8,23]],{wx:'dry',season:'summer',count:[0.05,0.2],age:'young',fit:'street||',props:'scooter',acts:'scooter 8-16 route 5, idlePhone 4-8 stay 1',with:'bikeCommuter'})]),
G('nightlife','Nightlife',[
  R('clubber','Clubber in the line','bar street',[[22,3]],{wx:'any',count:[0.2,0.8],crew:[2,5],age:'young',fit:'y2k||black',props:'phone',acts:'dance2 4-8 stay 2, idlePhone 6-12 stay 3, talk 6-12 stay 3, laugh 2-4 stay 1',with:'bouncer doorman'}),
  R('djPromoter','Party promoter','bar street',[[20,2]],{count:[0.01,0.04],age:'young',fit:'alt||black',props:'flyers phone',acts:'present 6-12 wander 4, call 4-8 stay 2',with:'clubber'}),
  R('partyGroup','Friends heading out','street metro',[[20,1]],{days:'weekend',count:[0.1,0.4],crew:[3,6],age:'young',fit:'y2k||',props:'phone',acts:'walk 8-16 route 5, laugh 2-4 stay 2, lift 3-6 stay 1',with:'clubber'}),
  R('afterhours','Afterhours crowd at dawn','street curb',[[3,7]],{days:'weekend',count:[0.02,0.08],crew:[2,4],age:'young',fit:'y2k||black',props:'cup',acts:'curb 8-16 stay 4, curbTalk 6-12 stay 2, yawn 2-4 stay 1',with:'lateEater'}),
  R('bachelorette','Bachelorette party','street square bar',[[19,2]],{days:'weekend',count:[0.01,0.04],crew:[4,6],age:'young',fit:'y2k|sash|pink',props:'glass',acts:'laugh 3-6 stay 3, lift 3-6 stay 2, walk 8-16 route 2, dance2 4-8 stay 1',with:'clubber'}),
  R('jazzCrowd','Jazz club smokers','bar',[[21,2]],{count:[0.01,0.04],crew:[2,3],age:'any',fit:'smart|hat|black',props:'',acts:'smoke 6-12 stay 3, talk 6-12 stay 3, nod 2-4 stay 1',with:'buskerSax'})]),
G('festivals','Festivals',[
  R('festivalVolunteer','Festival volunteer','stage square quay',[[10,24]],{season:'summer',count:[0.05,0.2],age:'young',fit:'sporty|vest lanyard|green',props:'radio',acts:'point 4-8 stay 3, present 4-8 stay 2, walk 8-16 route 2, wave 2-4 stay 1',with:'festivalGoer stageTech'}),
  R('festivalSecurity','Festival security','stage',[[12,24]],{season:'summer',count:[0.02,0.08],fit:'smart|uniform-black|black',props:'',acts:'armsX 10-20 stay 5, scan 4-8 stay 2',with:'festivalGoer'}),
  R('stageTech','Stage technician','stage',[[8,24]],{season:'summer',count:[0.01,0.04],crew:[2,3],fit:'work|headset gloves|black',props:'cable',acts:'coil 6-12 stay 3, walkBox 6-12 route 2, ladder 6-12 stay 1',with:'festivalVolunteer'}),
  R('festivalGoer','Festival goer','stage square quay',[[14,24]],{season:'summer',count:[0.5,2],crew:[2,5],age:'young',fit:'y2k||',props:'cup',acts:'dance 8-16 stay 4, sip 4-8 stay 2, lift 3-6 stay 1, laugh 2-4 stay 1',with:'festivalVolunteer'}),
  R('fireworksWatcher','Fireworks watcher','quay park',[[21,23]],{season:'summer',days:'weekend',count:[0.5,2],crew:[2,4],age:'any',fit:'street||',props:'',acts:'look 10-20 stay 6, point 3-6 stay 2, clap 2-4 stay 1',with:'fireworksWatcher'}),
  R('comedyFan','Comedy festival crowd','street shopfront',[[19,24]],{season:'summer',count:[0.02,0.08],crew:[2,4],age:'any',fit:'indie||',props:'',acts:'laugh 3-6 stay 3, talk 6-12 stay 3',with:'ticketTaker'})]),
G('winterfest','Winter festivals',[
  R('hotChocolateVendor','Hot chocolate stand','square park',[[11,22]],{season:'winter',wx:'any',count:[0.01,0.04],fit:'classic|tuque apron|red',props:'cup',acts:'vendor 8-16 stay 4, rub 3-6 stay 1',with:'iceSkater tourist'}),
  R('iceSculptor','Ice sculptor','square park',[[10,18]],{season:'winter',wx:'any',count:[0.005,0.02],fit:'work|parka gloves|',props:'chisel',acts:'chisel 15-30 stay 5, look 4-8 stay 1',with:'tourist'}),
  R('nightFestGoer','Winter night festival goer','square park',[[18,24]],{season:'winter',wx:'any',count:[0.2,0.8],crew:[2,4],age:'young',fit:'classic|tuque parka|',props:'cup',acts:'dance 6-12 stay 3, sip 4-8 stay 2, stamp 2-4 stay 1',with:'hotChocolateVendor'}),
  R('christmasMarket','Christmas market stallholder','square market',[[11,21]],{season:'winter',wx:'any',count:[0.02,0.08],fit:'classic|tuque|red green',props:'',acts:'vendor 8-16 stay 4, rub 3-6 stay 1',with:'tourist'})]),
G('outreach','Outreach and charity',[
  R('streetOutreach','Street outreach worker','street metro park',[[9,22]],{wx:'any',count:[0.01,0.04],crew:[1,2],fit:'street|vest|',props:'bag',acts:'talk 8-16 stay 4, walkBag 8-16 route 3',with:'communityElder'}),
  R('foodBankVolunteer','Food bank volunteer','shopfront street',[[9,17]],{days:'week',count:[0.01,0.03],crew:[1,3],age:'any',fit:'sporty|apron|',props:'box',acts:'walkBox 6-12 route 4, idleBox 4-8 stay 2',with:'deliveryTrucker'}),
  R('canvasser','Charity canvasser','street square metro',[[10,19]],{days:'week',count:[0.02,0.08],age:'young',fit:'sporty|vest lanyard|',props:'tablet',acts:'present 4-8 stay 3, wave 2-4 stay 2, walk 4-8 patrol 1',with:'officeWorker'}),
  R('petitioner','Person with a petition','square street',[[10,18]],{count:[0.01,0.04],age:'any',fit:'indie||',props:'clipboard',acts:'clipboard 6-12 stay 3, present 4-8 stay 2',with:'shopper'}),
  R('demonstrator','Small peaceful protest','square',[[12,17]],{count:[0.003,0.01],crew:[4,8],age:'any',fit:'street||',props:'sign',acts:'holdSign 10-20 stay 5, clap 3-6 stay 1, talk 4-8 stay 1',with:'policeOfficer'})]),
G('ads','Street advertising',[
  R('flyerHander','Flyer hander','street metro',[[7,10],[16,19]],{days:'week',wx:'any',count:[0.02,0.08],age:'young',fit:'street|cap|',props:'flyers',acts:'present 4-8 stay 4, wave 2-4 stay 1',with:'metroCommuter'}),
  R('freePaperHander','Free paper hander','metro',[[6,10]],{days:'week',wx:'any',count:[0.02,0.06],age:'old',fit:'classic|vest cap|',props:'papers',acts:'present 4-8 stay 5, stamp 2-4 stay 1',with:'metroCommuter'}),
  R('sandwichBoard','Sandwich board walker','street square',[[11,19]],{count:[0.01,0.03],fit:'classic|costume|',props:'board',acts:'walk 8-16 patrol 5, wave 2-4 stay 1',with:'salesPromoter'}),
  R('signSpinner','Sign spinner','street',[[11,18]],{count:[0.005,0.02],age:'young',fit:'sporty|cap|',props:'arrowSign',acts:'spinSign 10-20 stay 5, dance2 3-6 stay 1',with:'salesPromoter'}),
  R('posterHanger','Poster hanger','street alley',[[6,11]],{count:[0.01,0.03],fit:'work||',props:'bucket roll',acts:'roll 6-12 stay 3, walkBag 6-12 route 3',with:'muralTourist'}),
  R('sampleCrew','Free sample crew','square metro street',[[11,18]],{days:'week',count:[0.005,0.02],crew:[2,3],age:'young',fit:'sporty|cap|',props:'tray',acts:'tray 6-12 stay 3, present 4-8 stay 2, laugh 2-4 stay 1',with:'officeWorker'}),
  R('surveyTaker','Survey taker','street square',[[10,18]],{days:'week',count:[0.005,0.02],fit:'smart|lanyard|',props:'tablet',acts:'clipboard 6-12 stay 4, present 4-8 stay 2',with:'shopper'})]),
G('realestate','Housing',[
  R('realtor','Real estate agent','street',[[9,20]],{count:[0.01,0.04],fit:'smart|suit|',props:'phone keys',acts:'call 6-12 patrol 3, present 4-8 stay 2, point 3-6 stay 1',with:'apartmentHunter'}),
  R('apartmentHunter','Apartment hunter','street',[[9,20]],{count:[0.02,0.08],crew:[1,2],age:'young',fit:'indie||',props:'phone',acts:'look 6-12 stay 3, photo 3-6 stay 1, idlePhone 4-8 stay 2',with:'realtor buildingSuper'}),
  R('buildingSuper','Building super','street alley',[[7,19]],{wx:'any',count:[0.05,0.15],age:'any',fit:'work|cap|',props:'keys toolbox',acts:'sweep 6-12 wander 3, walkBox 6-12 route 2, talk 6-12 stay 2, armsX 4-8 stay 1',with:'plumber parcelCourier apartmentHunter'}),
  R('balconyNeighbour','Neighbour on the outside stairs','street',[[8,22]],{season:'summer',count:[0.1,0.4],age:'any',fit:'classic||',props:'cup',acts:'curbSip 10-20 stay 4, curbLook 6-12 stay 2, curbWave 2-4 stay 1',with:'balconyNeighbour communityElder'}),
  R('stoopSitters','Friends on a stoop','street',[[17,23]],{season:'summer',count:[0.05,0.2],crew:[2,3],age:'young',fit:'indie||',props:'glass',acts:'curbTalk 10-20 stay 4, curbLaugh 3-6 stay 1, curbSip 6-12 stay 2',with:'balconyNeighbour'})]),
G('museums','Museums',[
  R('museumGuard','Museum guard on a break','shopfront square',[[10,18]],{count:[0.005,0.02],fit:'smart|uniform-black|',props:'',acts:'stretch 3-6 stay 2, sip 4-8 stay 2, armsX 6-12 stay 2',with:'museumGuide'}),
  R('museumGuide','Museum guide with a group','square street',[[10,17]],{count:[0.005,0.02],fit:'smart|lanyard|',props:'umbFlag',acts:'present 8-16 stay 4, point 3-6 stay 2',with:'schoolTrip tourist'}),
  R('scienceAnimator','Science centre animator','quay square',[[10,17]],{count:[0.005,0.02],age:'young',fit:'sporty|vest|blue',props:'',acts:'present 6-12 stay 3, clap 2-4 stay 1, point 3-6 stay 1',with:'schoolTrip touristFamily'}),
  R('archaeologist','Archaeology dig volunteer','square construction',[[9,16]],{days:'week',season:'summer',count:[0.003,0.01],crew:[2,3],fit:'work|hat|khaki',props:'brush',acts:'kneelSet 15-30 stay 5, look 4-8 stay 1',with:'tourist heritageArchitect'})]),
G('libraries','Libraries',[
  R('librarian','Librarian','shopfront street',[[9,20]],{count:[0.005,0.02],age:'any',fit:'classic|cardigan|',props:'book',acts:'book 8-16 stay 3, walkBag 6-12 route 2',with:'universityStudent'}),
  R('libraryReader','Reader on the library steps','shopfront park',[[10,20]],{count:[0.02,0.06],age:'any',fit:'indie||',props:'book',acts:'book 15-30 stay 5, sitLook 4-8 stay 1',with:'librarian'})]),
G('music','Musicians off stage',[
  R('roadie','Roadie loading in','alley stage',[[14,2]],{count:[0.01,0.04],crew:[2,3],fit:'work|gloves|black',props:'case',acts:'walkBox 6-12 route 5, puff 3-6 stay 1',with:'bandMember'}),
  R('bandMember','Band member before the show','alley bar',[[18,24]],{count:[0.01,0.04],crew:[2,4],age:'young',fit:'alt||black',props:'case',acts:'smoke 4-8 stay 3, talk 6-12 stay 3, laugh 2-4 stay 1',with:'roadie'}),
  R('orchestraMusician','Orchestra musician heading in','street metro',[[17,20]],{count:[0.01,0.03],fit:'smart|formal|black',props:'case',acts:'walkBag 8-16 route 5, idle 4-8 stay 1',with:'musicStudent'}),
  R('streetDJ','Street party DJ','square stage',[[16,24]],{season:'summer',count:[0.003,0.01],age:'young',fit:'alt|headset|',props:'dj',acts:'dj 30-90 stay 6, nod 2-4 stay 1',with:'festivalGoer'})]),
G('cinema','Cinemas',[
  R('cinemaUsher','Cinema usher','shopfront',[[13,23]],{count:[0.005,0.02],age:'young',fit:'smart|vest|red',props:'',acts:'leanW 6-12 stay 3, sweep 4-8 wander 2',with:'moviegoer'}),
  R('moviegoer','Moviegoers after the film','shopfront street',[[19,24]],{count:[0.02,0.08],crew:[2,3],age:'any',fit:'indie||',props:'',acts:'talk 8-16 stay 4, shrug 2-4 stay 1, laugh 2-4 stay 1',with:'cinemaUsher'})]),
G('surveying','Surveyors and inspectors',[
  R('surveyor','Land surveyor','street construction',[[7,16]],{days:'week',count:[0.005,0.02],crew:[2,2],fit:'work|hi-vis cap|orange',props:'tripod',acts:'tripod 10-20 stay 4, signal 4-8 stay 2',with:'siteForeman'}),
  R('buildingInspector','Building inspector','construction street',[[8,16]],{days:'week',count:[0.005,0.02],fit:'smart|hardhat|white',props:'clipboard',acts:'clipboard 8-16 patrol 4, look 4-8 stay 2',with:'siteForeman'}),
  R('healthInspector','Food inspector','shopfront',[[9,16]],{days:'week',count:[0.003,0.01],fit:'smart|lanyard|',props:'clipboard',acts:'clipboard 8-16 stay 4, nod 2-4 stay 1',with:'restaurantOwner'}),
  R('treeCensus','Tree census volunteer','street park',[[9,16]],{season:'summer',count:[0.005,0.02],age:'any',fit:'sporty|vest|green',props:'tablet',acts:'look 6-12 stay 3, clipboard 4-8 stay 2, walk 6-12 route 2',with:'parkGardener'})]),
G('cars','Cars',[
  R('mechanic','Mechanic in the garage door','shopfront alley',[[8,18]],{days:'week',count:[0.01,0.04],fit:'work|overalls|navy',props:'rag',acts:'wipe 6-12 stay 3, armsX 4-8 stay 2, kneelSet 6-12 stay 1',with:'towDriver'}),
  R('carWasher','Hand car wash crew','parking',[[9,18]],{season:'summer',count:[0.005,0.02],crew:[2,3],age:'young',fit:'work|apron|',props:'rag hose',acts:'wipe 8-16 stay 4, hose 6-12 stay 2',with:'mechanic'}),
  R('drivingInstructor','Driving instructor between lessons','street parking',[[9,18]],{days:'week',count:[0.003,0.01],fit:'smart||',props:'clipboard',acts:'clipboard 6-12 stay 3, sip 4-8 stay 2',with:'mechanic'}),
  R('carShareUser','Car share user hunting for the car','street parking',[[8,22]],{count:[0.01,0.04],fit:'indie||',props:'phone',acts:'walkPhone 8-16 route 4, look 4-8 stay 2',with:'parkingAgent'})]),
G('repair','Repairs',[
  R('phoneRepair','Phone repair clerk','shopfront',[[10,20]],{count:[0.005,0.02],age:'young',fit:'street||',props:'phone',acts:'idlePhone 8-16 stay 4, leanW 6-12 stay 2',with:'shopClerk'}),
  R('watchmaker','Watchmaker','shopfront',[[10,17]],{days:'week',count:[0.003,0.01],age:'old',fit:'smart|cardigan|',props:'loupe',acts:'look 8-16 stay 3, sit 8-16 stay 2',with:'antiqueDealer'}),
  R('antiqueDealer','Antique dealer','shopfront market',[[10,18]],{count:[0.005,0.02],age:'old',fit:'smart|scarf|',props:'',acts:'sit 10-20 stay 3, wipe 4-8 stay 2, talk 6-12 stay 2',with:'artCollector fleaBrowser'}),
  R('umbrellaFixer','Umbrella seller in the rain','metro street',[[7,20]],{wx:'rain',count:[0.01,0.04],fit:'classic|raincoat|',props:'umb',acts:'idleUmb 8-16 stay 4, present 4-8 stay 2',with:'metroCommuter'})]),
G('drinks','Drinks makers',[
  R('brewer','Brewpub brewer','alley shopfront',[[8,18]],{count:[0.005,0.02],fit:'work|apron boots|',props:'hose',acts:'hose 6-12 stay 3, walkBox 6-12 route 2, sip 4-8 stay 1',with:'beerDelivery bartender'}),
  R('sommelier','Wine bar sommelier','terrace shopfront',[[16,24]],{count:[0.003,0.01],fit:'smart|apron|black',props:'glass',acts:'present 6-12 stay 3, sip 4-8 stay 1',with:'terraceDiner'}),
  R('juiceBar','Juice bar kid','shopfront',[[8,18]],{count:[0.005,0.02],age:'young',fit:'sporty|apron|lime',props:'cup',acts:'wipe 6-12 stay 3, idlePhone 4-8 stay 2',with:'jogger'})]),
G('occult','Fortunes',[
  R('tarotReader','Tarot reader','square street',[[13,23]],{count:[0.003,0.01],age:'any',fit:'alt|scarf|purple',props:'cards',acts:'cards 10-20 stay 5, sitLook 4-8 stay 1',with:'tourist'}),
  R('palmReader','Palm reader in a doorway','street alley',[[14,23]],{count:[0.002,0.008],age:'old',fit:'alt|scarf|',props:'',acts:'sit 10-20 stay 4, wave 2-4 stay 1',with:'tourist'})]),
G('kidsfun','Kids entertainment',[
  R('clown','Clown at a birthday','park square',[[11,17]],{days:'weekend',count:[0.003,0.01],fit:'alt|costume makeup|',props:'balloon',acts:'balloon 10-20 stay 3, juggle 8-16 stay 2, bow 2-4 stay 1',with:'birthdayParty'}),
  R('facePainter','Face painter','square stage park',[[11,18]],{season:'summer',count:[0.005,0.02],fit:'indie|apron|',props:'brush',acts:'sitSketch 10-20 stay 4, present 4-8 stay 1',with:'touristFamily kidsPlaying'}),
  R('storyteller','Storyteller under a tree','park',[[10,16]],{days:'weekend',season:'summer',count:[0.003,0.01],age:'old',fit:'classic||',props:'book',acts:'book 10-20 stay 4, present 4-8 stay 2',with:'kidsPlaying'})]),
G('fans','Sports fans',[
  R('hockeyFan','Hockey fan in the jersey','street metro bar',[[17,24]],{season:'winter',count:[0.1,0.5],crew:[1,4],age:'any',fit:'sporty|jersey tuque|red blue white',props:'glass',acts:'clap 3-6 stay 2, talk 6-12 stay 3, lift 3-6 stay 1, walk 8-16 route 2',with:'hockeyFan bartender'}),
  R('soccerFan','Soccer fan heading to the match','street metro',[[15,22]],{season:'summer',days:'weekend',count:[0.05,0.2],crew:[2,5],age:'any',fit:'sporty|scarf|blue black',props:'',acts:'walk 8-16 route 4, clap 3-6 stay 2, laugh 2-4 stay 1',with:'soccerFan'}),
  R('baseballNostalgic','Old fan in a vintage ball cap','park bar',[[12,20]],{count:[0.01,0.04],age:'old',fit:'classic|cap|blue red',props:'',acts:'sitLook 10-20 stay 4, talk 6-12 stay 2',with:'benchPhilosopher'})]),
G('trades','Other trades',[
  R('welder','Welder','construction alley',[[7,16]],{days:'week',count:[0.005,0.02],fit:'work|mask gloves|',props:'torch',acts:'weld 10-20 stay 5, wipe 3-6 stay 1',with:'siteForeman'}),
  R('hvacTech','Heating technician','street rooftop',[[8,17]],{days:'week',wx:'any',count:[0.01,0.03],fit:'work|cap|navy',props:'toolbox',acts:'walkBox 6-12 route 3, kneelSet 6-12 stay 2, call 4-8 stay 1',with:'buildingSuper'}),
  R('elevatorTech','Elevator technician','office',[[8,17]],{days:'week',count:[0.005,0.02],fit:'work|uniform-navy|',props:'toolbox',acts:'walkBox 6-12 route 3, sip 4-8 stay 2',with:'securityGuard'}),
  R('chimneySweep','Chimney sweep','street rooftop',[[8,16]],{days:'week',season:'winter',count:[0.002,0.008],fit:'work|cap|black',props:'brush ladder',acts:'ladder 10-20 stay 4, wipe 3-6 stay 1',with:'buildingSuper'}),
  R('windowWasher','Window washer','shopfront office',[[6,14]],{wx:'dry',count:[0.03,0.1],fit:'work|cap|',props:'rag pole',acts:'wipe 15-30 stay 5, walkBag 6-12 route 2',with:'shopkeeper'}),
  R('ropeAccessCleaner','Rope access cleaner','office',[[8,15]],{days:'week',wx:'dry',count:[0.003,0.01],crew:[2,2],fit:'work|harness helmet|orange',props:'rope',acts:'look 8-16 stay 4, signal 4-8 stay 2',with:'securityGuard'}),
  R('officeCleaner','Night office cleaner','office alley metro',[[20,6]],{wx:'any',count:[0.02,0.06],fit:'work|uniform-blue|',props:'cart',acts:'pushCart 8-16 route 4, sip 4-8 stay 2, idlePhone 4-8 stay 1',with:'securityGuard nightWatch'})]),
G('laundry','Laundromats',[
  R('laundromatAttendant','Laundromat attendant','shopfront',[[8,22]],{count:[0.005,0.02],age:'old',fit:'classic|cardigan|',props:'',acts:'sit 10-20 stay 4, sweep 4-8 wander 1, talk 4-8 stay 1',with:'laundryWaiter'}),
  R('laundryWaiter','Someone waiting on a dryer','shopfront',[[8,23]],{count:[0.02,0.06],age:'young',fit:'street|slippers|',props:'bag',acts:'leanW 8-16 stay 4, idlePhone 6-12 stay 3',with:'laundromatAttendant'})]),
G('postal','Post office',[
  R('postalClerk','Postal clerk','shopfront',[[9,17]],{days:'week',count:[0.003,0.01],fit:'smart|uniform-blue|',props:'box',acts:'idleBox 6-12 stay 3, sip 4-8 stay 2',with:'mailCarrier'}),
  R('parcelPicker','Person picking up a parcel','street shopfront',[[10,20]],{count:[0.02,0.06],age:'any',fit:'street||',props:'box',acts:'walkBox 8-16 route 5, idleBox 4-8 stay 1',with:'postalClerk'})]),
G('news','Newsstands',[
  R('newsVendor','Newsstand keeper','street metro',[[6,18]],{wx:'any',count:[0.005,0.02],age:'old',fit:'classic|cap|',props:'papers',acts:'sit 10-20 stay 4, present 4-8 stay 2, book 6-12 stay 1',with:'retireeWalker metroCommuter'}),
  R('lotteryRegular','Lottery ticket regular','shopfront',[[9,21]],{count:[0.01,0.03],age:'old',fit:'classic|cap|',props:'ticket',acts:'look 6-12 stay 3, scratch 4-8 stay 2, shrug 2-4 stay 1',with:'depanneurClerk'})]),
G('weddings','Weddings and parties',[
  R('weddingPlanner','Wedding planner','church square',[[10,19]],{days:'weekend',count:[0.003,0.01],fit:'smart|headset|black',props:'clipboard phone',acts:'clipboard 6-12 patrol 3, call 4-8 stay 2, point 3-6 stay 1',with:'weddingCouple weddingPhotographer'}),
  R('promPhotos','Graduates taking photos','square quay church',[[14,20]],{season:'summer',count:[0.005,0.02],crew:[3,6],age:'young',fit:'smart|formal|',props:'flowers',acts:'pose 6-12 stay 4, laugh 2-4 stay 2, lift 3-6 stay 1',with:'streetPhotographer'}),
  R('quinceanera','Family celebration photos','square park',[[13,19]],{days:'weekend',season:'summer',count:[0.002,0.008],crew:[4,6],age:'any',fit:'smart|formal|',props:'flowers',acts:'pose 6-12 stay 4, clap 2-4 stay 1, laugh 2-4 stay 1',with:'weddingPhotographer'})]),
G('science','Science and research',[
  R('fieldRecorder','Sound recordist','street park quay',[[6,22]],{count:[0.002,0.008],fit:'indie|headset|',props:'mic',acts:'boom 10-20 stay 5, look 4-8 stay 1',with:'boomOperator'}),
  R('airQualityTech','Air quality technician','street square',[[9,16]],{days:'week',count:[0.002,0.008],fit:'work|vest|',props:'scanner',acts:'scan 8-16 stay 4, clipboard 4-8 stay 1',with:'parkRanger'}),
  R('urbanEcologist','Ecologist counting birds','park quay',[[6,12]],{count:[0.003,0.01],fit:'work|hat|olive',props:'binoc pad',acts:'binoc 8-16 stay 4, sketch 4-8 stay 2',with:'birdwatcher'})]),
G('politics','Local politics',[
  R('electionCanvasser','Election canvasser','street metro',[[10,20]],{count:[0.005,0.03],crew:[1,2],fit:'smart|lanyard|',props:'flyers',acts:'present 6-12 patrol 4, wave 2-4 stay 1',with:'communityElder'}),
  R('boroughMayor','Borough mayor shaking hands','square street market',[[10,17]],{count:[0.001,0.004],crew:[2,2],fit:'smart|suit|',props:'',acts:'shake 4-8 stay 3, wave 2-4 stay 2, talk 6-12 stay 2',with:'marketShopper electionCanvasser'})]),
G('games','Games in the street',[
  R('pingPong','Outdoor ping pong players','park square',[[11,21]],{season:'summer',count:[0.01,0.04],crew:[2,4],age:'any',fit:'sporty||',props:'paddle',acts:'pingpong 8-16 stay 5, laugh 2-4 stay 1',with:'pingPong'}),
  R('pokerTable','Card players at a folding table','alley park',[[14,22]],{season:'summer',count:[0.005,0.02],crew:[3,4],age:'old',fit:'classic|cap|',props:'cards',acts:'cards 15-30 stay 5, sitLaugh 2-4 stay 1',with:'chessPlayer'}),
  R('geocacher','Treasure hunter with a phone','park street',[[10,19]],{count:[0.005,0.02],crew:[1,2],age:'any',fit:'sporty|backpack|',props:'phone',acts:'idlePhone 6-12 wander 4, scoop 3-6 stay 1, look 4-8 stay 1',with:'parkRanger'}),
  R('arGamers','Phone game players','square park',[[12,22]],{count:[0.02,0.08],crew:[1,3],age:'young',fit:'street||',props:'phone',acts:'idlePhone 8-16 wander 4, laugh 2-4 stay 1',with:'arGamers'})])
];

// ---------------------------------------------------------------- clips and props a job asks for that aren't drawn yet
/* each with the existing clip to play until it is: chars2d.js names */
export const NEW_CLIPS={
  pick:'scoop',hose:'sweep',flag:'wave',carryCone:'walkBox',kneelSet:'tieShoe',jackhammer:'shovel',rake:'sweep',pushCart:'walkBox',stamp:'idle',
  trowel:'wipe',carryPole:'walkBox',hammer:'wipe',signal:'wave',talkRadio:'call',clipboard:'sketch',scan:'idlePhone',ladder:'wipe',roll:'wipe',
  saw:'wipe',boom:'stretch',curbLaugh:'curbTalk',type:'sitSketch',rub:'idle',mimeBox:'present',statue:'pose',cardTrick:'present',flip:'jacks',bubbles:'lift',
  puppet:'present',unicycle:'skate',stilts:'walk',balance:'yogaT',breakdance:'dance3',crouchShot:'photo',spray:'wipe',controller:'idlePhone',
  stopHand:'point',filmBig:'film',groomHorse:'wipe',yawn:'stretch',cycleWait:'idle',pushBike:'walk',mailbox:'tieShoe',writeTicket:'sketch',
  patrolWalk:'walk',hum:'idle',coil:'tieShoe',walkBoard:'walkBox',pushMower:'walkBox',water:'sweep',powerWalk:'walk',pullup:'stretch',
  skateIn:'skate',dribble:'runBall',shoot:'throw',bump:'clap',iceSkate:'skate',ski:'walk',pullSled:'pullDog',scooter:'skate',holdSign:'idle',
  spinSign:'dance3',tripod:'binoc',weld:'wipe',scratch:'sketch',shake:'wave',pingpong:'throw',bocce:'throw',chisel:'wipe',fixHair:'hair',
  hug:'pose',pushStroller:'walk',push:'laugh',carryChair:'walkBox',holdPane:'idleBox',carryPane:'walkBox'};
/* props not in people.js / chars2d.js yet: draw them, map them to a near one, or leave them off (the person still reads without) */
export const NEW_PROPS={
  grabber:'broom',cart:'',bin:'box',bucket:'box',hose:'',stopSign:'',cone:'',jackhammer:'shovel',rake:'broom',clipboard:'pad',radio:'phone',
  trowel:'',pole:'',chisel:'',wrench:'',detector:'phone',ladder:'',toolbox:'box',scanner:'phone',pipe:'',roller:'broom',brush:'',saw:'',
  plank:'',dolly:'',lamp:'',couch:'',coffee:'cup',laptop:'pad',bread:'bag',menu:'pad',chair:'',glass:'cup',keg:'box',pen:'',basket:'bag',
  record:'pad',case:'bag',flyers:'pad',shirt:'',wand:'',typewriter:'',puppet:'',unicycle:'',stilts:'',speaker:'box',scissors:'',knife:'',
  spray:'',controller:'phone',stand:'',boom:'',monitor:'',mic:'phone',camcorder:'cam',umbFlag:'umb',lantern:'',suitcase:'bag',keys:'',
  letters:'pad',bottle:'cup',sign:'pad',folder:'pad',cane:'',torch:'',whistle:'',papers:'pad',paper:'pad',bowl:'cup',watering:'',frame:'',
  mower:'',telescope:'',mat:'',disc:'ball',racket:'',skates:'',stick:'',poles:'',sled:'',scooter:'board',stroller:'',tablet:'pad',arrowSign:'',
  roll:'',tripod:'',mask:'',glassPane:'',suction:'',loupe:'',ticket:'pad',paddle:'',book:'pad',cable:'',flag:'',glasses:'',hammer:'',kite:'',mirror:'',plant:'',shoe:''};
/* props that are really instruments or held by a clip of their own (chars2d.js draws them with the clip): known, not new */
export const CLIP_PROPS=['gtr','violin','sax','accordion','trumpet','ubass','djembe','drum','piano','dj','poi','juggle','balloon','reins','leash','umb','easel'];

// ---------------------------------------------------------------- the Old Port's storefronts (2026-12-21, the owner: "make each storefront alive, loud and exciting")
/* the people of each trade's front: js/shoplife.js puts them at their own business (by its trade, its door, its hours), so the street
   seeding leaves them out (count 0). Their outfits, activities and lines (js/society/lines.js, key = id) are read from here */
const SHOP0={count:[0,0],wx:'any'};
GROUPS.push(G('storefronts','Old Port storefronts',[
  R('shopBarista','Barista at the door','shopfront terrace',[[6,19]],{...SHOP0,age:'young',fit:'indie|apron|black brown',props:'cup rag',acts:'barista 6-12 stay 4, callOut 3-6 stay 2, greet 2-3 stay 1, sip 3-6 stay 1, armsX 4-8 stay 1, watch 2-4 stay 1',with:'shopWaiter shopRegular'}),
  R('shopBaker','Baker with a tray','shopfront',[[5,18]],{...SHOP0,fit:'work|chef apron|white',props:'tray bread',acts:'tray 6-12 stay 3, callOut 3-6 stay 3, greet 2-3 stay 1, armsX 4-8 stay 1, wipe 4-8 stay 1, yawn 3-4 stay 1',with:'shopBarista'}),
  R('shopWaiter','Waiter on the terrace','terrace shopfront',[[10,24]],{...SHOP0,fit:'smart|apron waiter|black white',props:'tray',acts:'walkTray 6-12 patrol 4, tray 4-8 stay 2, wipeT 4-8 stay 2, nod 2-3 stay 1, talk2 3-6 stay 1',with:'shopHost shopDiner'}),
  R('shopHost','Host at the door','shopfront terrace',[[11,24]],{...SHOP0,fit:'smart|formal|black',props:'menu',acts:'present 5-10 stay 3, wave 2-4 stay 1, idle 4-8 stay 2, nod 2-3 stay 1',with:'shopWaiter'}),
  R('shopDoorman','Doorman','bar shopfront',[[19,4]],{...SHOP0,fit:'smart|uniform-black|black',props:'',acts:'armsX 15-40 stay 5, nod 2-4 stay 1, look 4-8 stay 2, watch 2-4 stay 1, idle 6-12 stay 2',with:'shopBargoer shopSmoker'}),
  R('shopBartender','Bartender out for air','bar alley',[[16,4]],{...SHOP0,fit:'alt|apron|black',props:'rag',acts:'leanW 6-12 stay 3, smoke 5-10 stay 2, idlePhone 4-8 stay 1, laugh 2-4 stay 1',with:'shopDoorman shopBargoer'}),
  R('shopKeeper','Shopkeeper on the step','shopfront',[[8,19]],{...SHOP0,age:'any',fit:'classic||',props:'',acts:'armsX 6-12 stay 3, greet 2-3 stay 1, watch 3-5 stay 1, look 4-8 stay 2, wipe 5-10 stay 1, hips 3-6 stay 1',with:'shopShopper shopTourist'}),
  R('shopScooper','Ice cream scooper','shopfront',[[11,23]],{...SHOP0,age:'young',fit:'indie|apron cap|pink white',props:'cup',acts:'vendor 5-10 stay 3, callOut 3-6 stay 2, greet 2-3 stay 1, lick 3-5 stay 1, wipe 4-8 stay 1',with:'shopShopper'}),
  R('shopCook','Counter cook','shopfront',[[10,3]],{...SHOP0,age:'young',fit:'work|cap apron|red white',props:'',acts:'vendor 5-10 stay 3, callOut 3-6 stay 2, idlePizza 4-8 stay 1, smoke 4-8 stay 1, eat 3-5 stay 1',with:'shopShopper'}),
  R('shopDepClerk','Dépanneur clerk','shopfront',[[7,24]],{...SHOP0,age:'any',fit:'street|vest|navy',props:'phone',acts:'idlePhone 6-12 stay 3, armsX 4-8 stay 2, idleBox 4-8 stay 1, smoke 4-8 stay 1',with:'shopShopper'}),
  R('shopFlorist','Florist with her buckets','shopfront',[[8,18]],{...SHOP0,fit:'classic|apron|green',props:'',acts:'scoop 6-12 stay 3, wipe 4-8 stay 2, look 3-6 stay 1, wave 2-3 stay 1',with:'shopShopper'}),
  R('shopConcierge','Hotel doorman','shopfront',[[0,24]],{...SHOP0,fit:'smart|uniform-navy cap|navy gold',props:'',acts:'idle 6-12 stay 3, nod 2-3 stay 1, wave 2-3 stay 1, point 2-4 stay 1, armsX 6-12 stay 2',with:'shopTourist'}),
  R('shopGuard','Bank guard','shopfront',[[8,18]],{...SHOP0,fit:'work|uniform-black|black',props:'',acts:'armsX 10-20 stay 4, look 4-8 stay 2, nod 2-3 stay 1',with:'shopOffice'}),
  R('shopGallerist','Gallerist at the door','shopfront',[[10,18]],{...SHOP0,age:'any',fit:'smart||black',props:'',acts:'armsX 6-12 stay 3, look 4-8 stay 2, talk2 4-8 stay 1, hips 3-6 stay 1',with:'shopTourist'}),
  R('shopStylist','Stylist on a break','shopfront alley',[[9,20]],{...SHOP0,age:'young',fit:'indie|apron|black',props:'phone',acts:'idlePhone 6-12 stay 3, leanW 6-12 stay 2, smoke 4-8 stay 1, laugh 2-3 stay 1',with:'shopShopper'}),
  R('shopBusker','Busker by a shop','shopfront terrace',[[10,22]],{...SHOP0,wx:'dry',fit:'indie||',props:'gtr',acts:'gtr 30-90 stay 5',with:'shopTourist'}),
  R('shopRegular','Regular at the wall','shopfront terrace',[[7,24]],{...SHOP0,age:'any',fit:'classic||',props:'cup',acts:'sip 6-12 stay 3, leanW 8-16 stay 3, watch 3-5 stay 1, look 4-8 stay 1, laugh 2-3 stay 1',with:'shopBarista shopKeeper'}),
  R('shopShopper','Shopper','shopfront street',[[8,22]],{...SHOP0,age:'any',fit:'street||',props:'bag',acts:'browse 5-10 stay 4, point 2-4 stay 1, tilt 3-6 stay 1, idlePhone 3-6 stay 1, idleBags 3-5 stay 1',with:'shopKeeper'}),
  R('shopDiner','Terrace diner','terrace',[[11,24]],{...SHOP0,age:'any',fit:'indie||',props:'cup',acts:'sitEat 10-30 stay 3, sitTalk 10-30 stay 3, sitSip 6-12 stay 2, sitLaugh 2-4 stay 1',with:'shopWaiter'}),
  R('shopBargoer','Out front of the bar','bar terrace',[[17,3]],{...SHOP0,fit:'y2k||',props:'glass',acts:'sip 8-16 stay 3, talk2 10-20 stay 3, laugh 3-6 stay 2, bop 3-6 stay 1, point 2-3 stay 1',with:'shopDoorman shopBartender'}),
  R('shopTourist','Tourist at the window','shopfront square',[[9,21]],{...SHOP0,age:'any',fit:'sporty|backpack|',props:'phone',acts:'browse 4-8 stay 3, photo 3-6 stay 2, lookUp 4-6 stay 1, point 2-4 stay 1, mapH 4-8 stay 1',with:'shopKeeper shopConcierge'}),
  R('shopCook','Cook on a break','shopfront',[[10,1]],{...SHOP0,fit:'work|chef toque|white',props:'',acts:'smoke 8-16 stay 3, leanW 6-12 stay 2, idlePhone 4-8 stay 1, stretch 3-5 stay 1',with:'shopWaiter'}),
  R('shopSmoker','Smoker by the door','bar shopfront',[[12,4]],{...SHOP0,fit:'alt||',props:'',acts:'smoke 8-16 stay 3, idlePhone 4-8 stay 2, look 3-6 stay 1',with:'shopDoorman'}),
  R('shopQueuer','In line','shopfront',[[6,24]],{...SHOP0,age:'any',fit:'street||',props:'phone',acts:'idlePhone 6-12 stay 3, watch 2-4 stay 1, yawn 3-4 stay 1, look 3-6 stay 2, talk2 4-8 stay 1, tilt 3-6 stay 1',with:'shopQueuer'}),
  R('shopOffice','Office worker out front','shopfront',[[7,19]],{...SHOP0,days:'week',fit:'smart|suit lanyard|navy grey',props:'cup',acts:'sip 6-12 stay 3, call 6-12 patrol 2, idlePhone 4-8 stay 1, smoke 4-8 stay 1',with:'shopGuard'})]));
