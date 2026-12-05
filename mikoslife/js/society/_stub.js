// ============================================================================
//  Society data, a small stand-in (2026-12-05). The real data is js/society/jobs.js, schedules.js and lines.js (written alongside);
//  the engine (js/society.js) reads those, and only falls back on this when they're missing. Same shape, a handful of each.
// ============================================================================
export const GROUPS=[
  {id:'city',name:'City services',roles:[
    {id:'sweeper',name:'Street sweeper',places:['street','square'],hours:[[5,13]],days:'all',count:[0.2,0.5],crew:1,outfit:{style:['hi-vis'],colors:[0xe8f040]},props:['broom','cart'],
      activities:[{clip:'sweep',sec:[20,60],move:'patrol',weight:3},{clip:'idle',sec:[5,12],move:'stay',weight:1}],interacts:['vendor'],lines:'sweeper'},
    {id:'roadcrew',name:'Road crew',places:['construction'],hours:[[7,16]],days:'week',count:[2,3],crew:3,outfit:{style:['hi-vis','hardhat']},props:['cone','barrier','shovel'],
      activities:[{clip:'shovel',sec:[15,40],move:'stay',weight:3},{clip:'point',sec:[4,8],move:'stay',weight:1},{clip:'armsX',sec:[6,14],move:'stay',weight:1}],interacts:[],lines:'roadcrew'},
    {id:'police',name:'Police officer',places:['street','square'],hours:[[8,20],[20,4]],days:'all',count:[0.05,0.12],crew:2,outfit:{style:['uniform-blue']},props:[],
      activities:[{clip:'walk',sec:[30,60],move:'patrol',weight:3},{clip:'armsX',sec:[8,20],move:'stay',weight:1},{clip:'talk2',sec:[6,12],move:'stay',weight:1}],interacts:[],lines:'police'}]},
  {id:'food',name:'Food and drink',roles:[
    {id:'vendor',name:'Street vendor',places:['square','street'],hours:[[10,21]],days:'all',count:[0.1,0.3],crew:1,outfit:{style:['apron']},props:['cart'],
      activities:[{clip:'vendor',sec:[8,20],move:'stay',weight:3},{clip:'wave',sec:[2,4],move:'stay',weight:1},{clip:'idle',sec:[6,12],move:'stay',weight:1}],interacts:['sweeper'],lines:'vendor'},
    {id:'waiter',name:'Terrace waiter',places:['terrace'],hours:[[11,23]],days:'all',count:[1,2],crew:1,outfit:{style:['waiter']},props:['tray'],
      activities:[{clip:'tray',sec:[6,14],move:'wander',weight:3},{clip:'walkTray',sec:[6,10],move:'wander',weight:2}],interacts:[],lines:'waiter'}]},
  {id:'arts',name:'Performing arts',roles:[
    {id:'busker',name:'Busker',places:['square','quay'],hours:[[11,23]],days:'all',count:[0.05,0.2],crew:1,outfit:{style:['indie']},props:['guitar'],
      activities:[{clip:'gtr',sec:[40,90],move:'stay',weight:4},{clip:'bow',sec:[2,3],move:'stay',weight:1}],interacts:[],lines:'busker'}]},
  {id:'trades',name:'Trades',roles:[
    {id:'windowcleaner',name:'Window cleaner',places:['shopfront'],hours:[[7,16]],days:'week',count:[0.2,0.5],crew:1,outfit:{style:['overalls']},props:['ladder'],
      activities:[{clip:'wipe',sec:[15,40],move:'wander',weight:3}],interacts:[],lines:'windowcleaner'},
    {id:'courier',name:'Bike courier',places:['street'],hours:[[9,19]],days:'week',count:[0.05,0.15],crew:1,outfit:{style:['sporty']},props:['bag','phone'],
      activities:[{clip:'walk',sec:[30,60],move:'route',weight:3},{clip:'idlePhone',sec:[6,14],move:'stay',weight:1}],interacts:[],lines:'courier'}]},
  {id:'locals',name:'Residents',roles:[
    {id:'resident',name:'Resident',places:['street','square','park','quay'],hours:[[8,11],[16,21]],days:'all',count:[3,6],crew:1,outfit:{},props:[],
      activities:[{clip:'walk',sec:[40,90],move:'route',weight:3},{clip:'look',sec:[5,10],move:'stay',weight:1},{clip:'idlePhone',sec:[6,14],move:'stay',weight:1}],interacts:[],lines:'resident'},
    {id:'tourist',name:'Tourist',places:['square','quay','street'],hours:[[9,20]],days:'all',count:[1,3],crew:2,outfit:{style:['y2k']},props:['camera'],
      activities:[{clip:'walk',sec:[30,60],move:'route',weight:2},{clip:'photo',sec:[4,8],move:'stay',weight:2},{clip:'mapH',sec:[6,12],move:'stay',weight:1}],interacts:[],lines:'tourist'}]}];
export const ARCHETYPES=[
  {id:'worker',for:['sweeper','roadcrew','vendor','waiter','windowcleaner','courier','police','busker'],blocks:[{from:0,to:24,at:'work',act:'work'}],jitter:0.5},
  {id:'stroller',for:['resident','tourist'],blocks:[{from:8,to:11,at:'street',act:'walk'},{from:16,to:21,at:'square',act:'walk'}],jitter:0.75}];
export const QUIRKS=[
  {id:'phone',name:'always on the phone',prop:'phone',clip:'idlePhone'},{id:'coffee',name:'coffee in hand',prop:'cup',clip:'sip'},
  {id:'dog',name:'walks a dog',dog:1},{id:'tall',name:'very tall',scale:1.08},{id:'hurry',name:'always late',speed:1.35},{id:'slow',name:'takes their time',speed:0.75},
  {id:'hum',name:'hums',line:'hum'},{id:'pigeons',name:'feeds pigeons',clip:'scoop'}];
export const LINES={
  any:{greet:["Hi there.","Bonjour, little one.","Well hello.","Look who's out."],bump:["Oops, sorry!","Whoa, little one.","Easy there."],dog:["Who's a good dog?","Such a nice dog."],
    weather:{rain:["Wet one today."],snow:["Snow again. Of course."],sun:["What a day."],cold:["Cold enough for you?"],hot:["Too hot to work."]},
    hour:{dawn:["Early, eh?"],morning:["Morning."],noon:["Lunch soon."],afternoon:["Long afternoon."],evening:["Nice evening."],night:["Late for a walk."]},quirk:{hum:["Hm hm hmm. Oh, hi."]}},
  sweeper:{greet:["Mind the pile."],work:["Leaves, leaves, more leaves.","Clean street, happy street."],between:[["You take the corner?","Always the corner."]]},
  roadcrew:{work:["Careful, cones are there for a reason.","We dig, they fill, we dig again."],between:[["Pass me the shovel.","Which one?"],["Coffee at ten?","Coffee now."]]},
  police:{work:["All quiet. Keep it that way."],between:[["Anything on the radio?","Just a lost tourist."]]},
  vendor:{work:["Fresh today! Come see!","Two for five."]},waiter:{work:["Table four, coming.","Terrace is full tonight."]},
  busker:{work:["Any requests?","Coins are nice. Smiles are nicer."]},windowcleaner:{work:["See your face in that? My work."]},
  courier:{work:["Can't stop, I'm late."]},resident:{greet:["I live just up there."]},tourist:{greet:["Is this the Old Port?"],between:[["Take my picture?","Smile!"]]}};
