// ============================================================================
//  MIKO — society: every street a society (2026-12-05, the owner: "i want the npc's to be unique like gta 6, i want thousands of npc
//  schedules. and hundreds of job groups ... to save memory i want only a couple of npc's loaded. waking with in 60 meters of miko in the
//  center, stopping past 90 meters and +0.9 priority when in FOV view. i want every street to feel like a society").
//  1. THE TOWN: thousands of residents and workers, seeded once from the map (each street's stretches, its shops, terraces, stations,
//     a few construction sites) and the job roles (js/society/jobs.js: groups → roles, where they work, their hours, how many per 100 m).
//     Each is a few numbers in typed arrays (role, day template, seed, their street, their spot, their hours, quirks): no body, no mesh.
//     Their day (js/society/schedules.js ARCHETYPES) says where they are at any hour: at work on their spot, walking their street, out on
//     an errand nearby, or off the map (home, the metro).
//  2. STREAMING: only those within 60 m of Miko get a body (people.js Body on the shared flat set, chars2d.js), back to sleep past 90 m.
//     Who comes first is a score: the distance, divided by 1.9 for anyone in the camera's view (the owner's "+0.9 priority": a person
//     in view counts as 1.9 times nearer); a hard cap on bodies (40, phones 16), best scores first. Nobody pops in or out in front of the
//     camera: someone due on a spot in plain sight walks in from round a corner out of view, and is only put to sleep out of view.
//  3. WORK: what a role does (its activities: a clip, how long, staying, wandering, patrolling, on a route), crews together, small set
//     pieces (cones and a barrier, a cart, a stall, a ladder) while the crew is awake.
//  4. TALK: X or a bump: their role's lines by what's going on (greeting, work, the dog, the hour, the weather, the place, their quirks;
//     js/society/lines.js), never the same line twice in a row from one person, nor again in town for a good while. Crews talk among
//     themselves when Miko is near.
//  5. UNIQUE: the same seed every time: the same face and clothes, name, height, gait, quirks, the same day tomorrow.
//  The old anonymous street walkers (actors.js) are these residents now; npclife.js's acts and events.js/festival.js are left as they are.
// ============================================================================
import {ROOMDOOR} from './roomclip.js';
import {THREE,S,scene,camera,clamp,angDiff,PI,TAU,VIBE,solidAt} from './core.js';
import {dog,people,sayP,talk,pedW,caleches} from './actors.js';
import {Body,PEOPLE,seeded,FLAT,LIFE,PropSet,bake,M4,SHOWN,SPECS,STROLLER,STROLLC} from './people.js';
import {flatLook,flatHas,FKITS,HK,flatDoor} from './chars2d.js';import {boardDesign,drawBoard} from './chalk.js';
import {heightAt,maskAt,M,PED_ROADS,roadAt,roadRoom,zoneAt,inPlay,npcBody,npcWall,AUDIT,BIZSIGNS,STATIONS,CHURCHES} from './world.js';
import {CLK,dow} from './daytime.js';import {heard,note} from './talk/memory.js';import {paintHall} from './shopwindow.js';
import {Q} from './quality.js';
import {emit as sigEmit} from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") the crowd round Miko, street by street, and the buskers at work */

const V3=THREE.Vector3,hyp=Math.hypot;
export const SOC={on:!/[?&]nosociety/.test(location.search),ready:false,src:'',pop:0,awake:0,onMap:0,cap:Q.low?16:40,wakeR:60,sleepR:90,inViewK:1.9,
  groups:0,roles:0,arch:0,quirks:0,lines:0,ms:0,seedMs:0,rings:false,labels:false,byRole:{},said:0,
  legacy:/[?&]npcold/.test(location.search)};/* (2026-12-21: ?npcold, the walkers' old ways (paths, spots, no idle beats), to compare) */
window.__mikoSoc=SOC;
const TARGET=Q.low?8000:16000;/* the town's population (residents and workers together) */

// ---------------------------------------------------------------- hashing (deterministic: the same person every session)
const hu=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
const hf=(a,b=0)=>hu((a*2654435761)^hu(b+0x9e37))/4294967296;
const pickW=(L,u)=>{let t=0;for(const x of L)t+=x.w;let v=u*t;for(const x of L){v-=x.w;if(v<=0)return x;}return L[L.length-1];};
const inH=(h,a,b)=>{a=((a%24)+24)%24;b=((b%24)+24)%24;return a<=b?h>=a&&h<b:h>=a||h<b;};

// ---------------------------------------------------------------- the data (the real files, else the small stand-in)
const D={roles:[],arch:[],quirks:[],lines:{},roleIx:new Map(),archBy:new Map(),qw:[]};
const ONMAP=new Set(['street','square','park','quay','alley','shopfront','terrace','market','construction','metro','church','port']);
/* the data's place words → the kinds the map knows */
const PLACE_ALIAS={sidewalk:'street',road:'street',avenue:'street',boulevard:'street',city:'street',anywhere:'street',downtown:'street',corner:'street',crosswalk:'street',busstop:'street',bus:'street',
  plaza:'square',esplanade:'square',festival:'square',fairground:'square',stage:'square',
  pier:'quay',marina:'quay',dock:'quay',docks:'quay',river:'quay',waterfront:'quay',canal:'quay',harbour:'port',harbor:'port',boardwalk:'quay',beach:'quay',
  garden:'park',green:'park',playground:'park',lawn:'park',
  lane:'alley',backstreet:'alley',courtyard:'alley',
  shop:'shopfront',store:'shopfront',storefront:'shopfront',office:'shopfront',bank:'shopfront',hotel:'shopfront',school:'shopfront',hospital:'shopfront',clinic:'shopfront',gallery:'shopfront',museum:'shopfront',
  studio:'shopfront',gym:'shopfront',salon:'shopfront',pharmacy:'shopfront',library:'shopfront',bakery:'shopfront',boutique:'shopfront',doorway:'shopfront',lobby:'shopfront',
  cafe:'terrace',café:'terrace',restaurant:'terrace',bar:'terrace',pub:'terrace',club:'terrace',nightlife:'terrace',bistro:'terrace',patio:'terrace',
  station:'metro',subway:'metro',transit:'metro',worksite:'construction',site:'construction',roadwork:'construction',roadworks:'construction',
  chapel:'church',basilica:'church',cathedral:'church',temple:'church',synagogue:'church',mosque:'church',market:'market',stall:'market',kiosk:'market'};
Object.assign(PLACE_ALIAS,{stage:'square',school:'shopfront',hospital:'shopfront',office:'shopfront',bar:'terrace',busstop:'street',bikepath:'street',parking:'street',rooftop:'shopfront',river:'quay'});
const placeKind=p=>{p=String(p||'').toLowerCase().trim();if(ONMAP.has(p))return p;return PLACE_ALIAS[p]||null;};
const OFFMAP=/^(home|metro_ride|away|off|elsewhere|bed|sleep|office_in|inside|indoors|work_in|school_in|commute_out|out)$/;
function norm(groups,arch,quirks,lines,src){
  D.roles.length=0;D.roleIx.clear();
  for(const g of groups||[])for(const r of g.roles||[]){
    const places=[...new Set((r.places||['street']).map(placeKind).filter(Boolean))];if(!places.length)places.push('street');
    let hours=Array.isArray(r.hours)&&r.hours.length?r.hours:[[8,18]];if(typeof hours[0]==='number')hours=[hours];
    let cnt=r.count;if(typeof cnt==='number')cnt=[cnt,cnt];if(!Array.isArray(cnt))cnt=[0.2,0.5];
    let crew=r.crew??r.size??(r.solo?1:1);if(!Array.isArray(crew))crew=[+crew||1,+crew||1];crew=[clamp(+crew[0]||1,1,8),clamp(+(crew[1]??crew[0])||1,1,8)];
    const acts=(r.activities&&r.activities.length?r.activities:[{clip:'idle',sec:[6,12],move:'stay',weight:1}]).map(a=>({clip:String(a.clip||'idle'),sec:Array.isArray(a.sec)?a.sec:[8,20],move:a.move||'stay',w:+(a.weight??a.w??1)||1}));
    let L=0;for(const a of acts)L+=(a.sec[0]+a.sec[1])/2;L=clamp(L/acts.length,10,70);
    const role={id:r.id,name:r.name||r.id,group:g.id,gname:g.name||g.id,places,hours,days:r.days||'all',cnt,crew,cavg:(crew[0]+crew[1])/2,wx:r.wx||'any',season:r.season||'all',age:r.age||'any',outfit:r.outfit||{},props:(r.props||[]).map(p=>String(p).toLowerCase()),acts,
      inter:r.interacts||[],lk:r.lines||r.id,slot:L,ix:D.roles.length};
    role.inst=instOf(role);role.sets=setsOf(role);role.carry=carryOf(role);role.moving=acts.some(a=>a.move==='route'||a.move==='patrol');
    D.roleIx.set(role.id,role.ix);D.roles.push(role);}
  D.arch=(arch||[]).map((a,i)=>{const kn=a.knobs||{};return {id:a.id||'a'+i,blocks:(a.blocks||[]).map(b=>({from:+b.from,to:+b.to,at:String(b.at||'home'),act:String(b.act||'walk'),opt:!!b.opt})),
    jit:+(kn.shift??a.jitter??a.var??a.vary??0.5)||0.5,skip:+(kn.skip??0.25),days:a.days||'all',
    for:[].concat(a.fits||a.for||a.roles||a.role||a.groups||a.group||[]).map(f=>String(f).replace(/^g:/,'')),raw:a};});/* (schedules.js: fits names role ids, 'g:group', '*' or 'off') */
  D.quirks=(quirks||[]).map((q,i)=>({...q,id:q.id||'q'+i}));D.lines=lines||{};
  SOC.src=src;SOC.groups=(groups||[]).length;SOC.roles=D.roles.length;SOC.arch=D.arch.length;SOC.quirks=D.quirks.length;
  let n=0;const cnt=o=>{if(typeof o==='string'){n++;return;}if(Array.isArray(o)){for(const x of o)cnt(x);return;}if(o&&typeof o==='object')for(const k in o)cnt(o[k]);};cnt(D.lines);SOC.lines=n;
  /* each role's day templates: those made for it (by role or group id), else the ones that work, else any */
  for(const r of D.roles){let A=D.arch.filter(a=>a.for.includes(r.id)||a.for.includes(r.group));if(!A.length)A=D.arch.filter(a=>a.for.includes('*'));if(!A.length)A=D.arch.filter(a=>a.blocks.some(b=>/work|job|shift/.test(b.at)));if(!A.length)A=D.arch;r.archs=A.map(a=>D.arch.indexOf(a));}
  /* quirks by slot (one per slot), weighted, with their age, season and not filters (schedules.js) */
  D.qw=D.quirks.map(q=>+(q.w??1)||0);D.archBy=new Map(D.arch.map(a=>[a.id,a]));}
/* a person's quirks: 1 to 3 (0 for some), weighted, never two in one slot, never one the role or day rules out */
function pickQuirks(ps,r,A){const out=[-1,-1];if(!D.quirks.length)return out;const n=hf(ps,40)<0.3?0:hf(ps,41)<0.7?1:2,slots=new Set(),ag=r.age||'any',sea=WXN.sea;
  for(let k=0,t=0;k<n&&t<12;t++){let tot=0;const u=hf(ps,43+t);for(const w of D.qw)tot+=w;let x=u*tot,qi=0;for(;qi<D.quirks.length-1;qi++){x-=D.qw[qi];if(x<=0)break;}
    const Q=D.quirks[qi],sl=Q.slot||Q.id;if(slots.has(sl))continue;
    if(Q.age&&Q.age!=='any'&&ag!=='any'&&!String(ag).includes(Q.age)&&!(Q.age==='young'&&/adult|any/.test(ag)))continue;if(Q.age==='kid'&&ag!=='kid')continue;if(ag==='kid'&&Q.age&&Q.age!=='kid'&&Q.age!=='any')continue;
    if(Q.season&&Q.season!=='all'&&Q.season!==sea)continue;
    if(Q.not&&Q.not.length&&(Q.not.includes(r.id)||Q.not.includes('g:'+r.group)||(A&&Q.not.includes(A.id))))continue;
    if(Q.slot==='dog'&&(r.inst||r.sets.length&&!r.moving))continue;/* (not a dog at a busker's feet or a stall) */
    slots.add(sl);out[k++]=qi;}
  return out;}
async function loadData(){const St=await import('./society/_stub.js'),got=[];
  const tryI=async f=>{try{const m=await import('./society/'+f+'.js');got.push(f);return m;}catch(e){console.info('[society] '+f+'.js not in yet, the stand-in for it:',e&&e.message);return null;}};
  const [J,Sc,L]=await Promise.all([tryI('jobs'),tryI('schedules'),tryI('lines')]);
  if(J&&J.NEW_CLIPS)Object.assign(NEWC,J.NEW_CLIPS);if(J&&J.NEW_PROPS)Object.assign(NEWP,J.NEW_PROPS);
  norm(J?J.GROUPS:St.GROUPS,Sc&&Sc.ARCHETYPES?Sc.ARCHETYPES:St.ARCHETYPES,Sc&&Sc.QUIRKS?Sc.QUIRKS:St.QUIRKS,L&&L.LINES?L.LINES:St.LINES,got.length===3?'data':got.length?'data ('+got.join(', ')+') + stand-in':'stand-in');}
const NEWC={},NEWP={};
const DATA_P=loadData();

// ---------------------------------------------------------------- clips, props, outfits (the data's words → what the figures can do)
const OURS_C={};/* (the data's own names that mean something else than a clip of ours: none now) */
const CLIP_ALIAS={kneelSet:'hammer',trowel:'hammer',chisel:'hammer',saw:'hammer',weld:'hammer',mailbox:'tieShoe',pushMower:'cartPush',pushStroller:'cartPush',walkCart:'cartPush',jackhammer:'shovel',
  hose:'sweep',water:'sweep',flag:'wave',signal:'wave',stopHand:'point',holdSign:'idle',talkRadio:'call',broom:'sweep',sweeping:'sweep',mop:'sweep',rake:'sweep',leafblow:'sweep',blow:'sweep',dig:'shovel',digging:'shovel',shoveling:'shovel',snow:'shovel',
  cart:'cartPush',pushCart:'cartPush',pushcart:'cartPush',wheelbarrow:'cartPush',stroller:'cartPush',trolley:'cartPush',dolly:'cartPush',idleCart:'cartIdle',
  drill:'hammer',nail:'hammer',build:'hammer',fix:'hammer',repair:'hammer',kneel:'hammer',tile:'hammer',weld:'hammer',plant:'scoop',garden:'scoop',weed:'scoop',pick:'scoop',crouch:'scoop',
  measure:'point',direct:'point',signal:'point',flag:'wave',traffic:'point',whistle:'callOut',shout:'callOut',call:'callOut',callout:'callOut',announce:'callOut',hawk:'callOut',sell:'vendor',offer:'vendor',hand:'vendor',give:'vendor',flyer:'vendor',
  clipboard:'sketch',write:'sketch',note:'sketch',notes:'sketch',draw:'sketch',ticket:'sketch',inspect:'look',watch:'look',scan:'look',wait:'idle',stand:'idle',guard:'armsX',
  carry:'idleBox',carryBox:'walkBox',box:'idleBox',boxes:'idleBox',unload:'idleBox',load:'idleBox',deliver:'idleBox',delivery:'idleBox',
  water:'idleCup',drink:'sip',coffee:'sip',cup:'sip',eat:'sip',prune:'wipe',clean:'wipe',polish:'wipe',window:'wipe',wash:'wipe',scrub:'wipe',paintWall:'wipe',
  paint:'easel',painting:'easel',canvas:'easel',serve:'tray',waiter:'tray',carryTray:'walkTray',cook:'vendor',grill:'vendor',flip:'vendor',
  guide:'present',tour:'present',explain:'present',lecture:'present',preach:'present',speak:'talk2',talk:'talk2',chat:'talk2',argue:'talk2',laugh:'laugh',listen:'nod',
  phone:'idlePhone',text:'idlePhone',scroll:'idlePhone',selfie:'lift',camera:'photo',picture:'photo',shoot:'photo',record:'film',video:'film',
  guitar:'gtr',play:'gtr',strum:'gtr',fiddle:'violin',saxophone:'sax',horn:'trumpet',bass:'ubass',drums:'drum',juggling:'juggle',balloons:'balloon',mime:'pose',statue:'pose',dance:'dance2',breakdance:'dance3',
  patrol:'walk',stroll:'walk',walking:'walk',commute:'walk',run:'run',jog:'jog',exercise:'jacks',stretching:'stretch',yoga:'yogaT',taichi:'taichi',
  smoke:'smoke',lean:'leanW',sit:'leanW',bench:'leanW',rest:'leanW',map:'mapH',read:'mapH',newspaper:'mapH',binoculars:'binoc',birds:'binoc',fish:'fish',fishing:'fish',
  feed:'scoop',pigeons:'scoop',pet:'pat',dog:'pullDog',skate:'skate',skateboard:'skate',bike:'fixBike',chalk:'chalk',tie:'tieShoe',
  wave:'wave',greet:'wave',bow:'bow',clap:'clap',nod:'nod',shrug:'shrug',hips:'hips',armsX:'armsX',idle:'idle',look:'look'};
/* (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") the data's words for the new clips (chars2d.js: the
   shop work and the street's small doings) */
Object.assign(CLIP_ALIAS,{eat:'eat',sandwich:'eat',lunch:'eat',icecream:'lick',iceCream:'lick',cone:'lick',feed:'feedBirds',pigeons:'feedBirds',crumbs:'feedBirds',
  wipeTable:'wipeT',table:'wipeT',bus:'wipeT',barista:'barista',espresso:'barista',pour:'barista',latte:'barista',tamp:'barista',
  sandwichBoard:'setBoard',aframe:'setBoard',boardOut:'setBoard',carryBoard:'walkBoard',checkWatch:'watch',wristwatch:'watch',yawn:'yawn',scratch:'scratch',
  lookUp:'lookUp',sightsee:'lookUp',gawk:'lookUp',browse:'browse',windowShop:'browse',handshake:'greet',shake:'greet',bop:'bop',groove:'bop',skip:'skip',
  bags:'idleBags',shopping:'idleBags',pizza:'idlePizza'});
/* seated or on the grass in the data: they stand here (no seat with them), the nearest standing clip */
const SEAT2STAND={sit:'leanW',sitTalk:'talk2',sitPhone:'idlePhone',sitSip:'sip',sitEat:'sip',sitLook:'look',sitG:'leanW',curb:'leanW',book:'mapH',sitSketch:'sketch',sitKnit:'idle',doze:'leanW',accordion:'gtr',piano:'gtr',drum:'clap',djembe:'clap',paint:'easel',reins:'idle',chess:'look',chessB:'look',cards:'look'};
Object.assign(SEAT2STAND,{sitEat:'eat',sitFeed:'feedBirds'});/* (2026-12-21) */
const clipMemo=new Map();
function clipFor(c){let m=clipMemo.get(c);if(m)return m;const K=HK.clips;
  let k=c;if(SEAT2STAND[k])k=SEAT2STAND[k];if(!K[k]||OURS_C[k]){const a=CLIP_ALIAS[k]||CLIP_ALIAS[String(k).toLowerCase()];if(a)k=a;else if(NEWC[k])k=NEWC[k];}
  if(!K[k]){const lc=String(c).toLowerCase();for(const w in CLIP_ALIAS)if(lc.includes(w.toLowerCase())){k=CLIP_ALIAS[w];break;}}
  if(SEAT2STAND[k])k=SEAT2STAND[k];if(!K[k])k='idle';if(Object.keys(K).length)clipMemo.set(c,k);return k;}
const INSTC={gtr:'gtr',violin:'violin',sax:'sax',trumpet:'trumpet',ubass:'ubass',bass:'bass',juggle:'juggle',balloon:'balloon',easel:'paint',paintS:'paint'};
function instOf(r){for(const a of r.acts){const c=CLIP_ALIAS[a.clip]||a.clip;if(INSTC[c])return INSTC[c];}for(const p of r.props){const c=CLIP_ALIAS[p]||p;if(INSTC[c])return INSTC[c];}return null;}
function carryOf(r){for(const p0 of r.props){const p=NEWP[p0]||p0;if(/coffee|cup|thermos/.test(p))return 'cup';if(/phone|radio|walkie/.test(p))return 'phone';if(/bag|tote|satchel|backpack|purse/.test(p))return 'bag';if(/umbrella/.test(p))return 'umb';}return null;}
/* set pieces: cones and a barrier (works), a cart (pushed, or parked by its owner), a stall (a vendor's cart with a parasol), a ladder at
   the wall, an A-frame board, a toolbox, a bin on wheels; from the role's props */
function setsOf(r){const o={};for(const p of r.props){if(/cone/.test(p))o.cone=1;else if(/barrier|fence|barricade|sawhorse|tape/.test(p))o.barrier=1;else if(/ladder|scaffold/.test(p))o.ladder=1;
  else if(/stall|stand|kiosk|grill|bbq|food ?cart|hot ?dog|chip|ice ?cream|popcorn|churro|crepe|coffee ?cart|flower ?cart/.test(p))o.stall=1;else if(/cart|trolley|barrow|bin|dolly|wagon|stroller/.test(p))o.cart=1;
  else if(p==='menu'||(p==='sign'&&!r.acts.some(a=>/sign/i.test(a.clip))))o.board=p==='menu'?'resto':'sale';/* (their own chalk board. It used to match any word with sign or board in it: everyone with a clipboard or a skateboard, and the painters, stood by a blank grey one) */else if(/toolbox|tools|bucket|crate|cooler/.test(p))o.box=1;}
  if(r.places.includes('construction')){o.cone=1;o.barrier=1;}return o;}
/* outfits: the role's style tags and colours over the person's own look (their face, hair, build and the rest stay their own) */
const HIVIS=[0xe8f040,0xf08a20,0xf0d020];
const CNAME={orange:0xf08a20,navy:0x283048,lime:0xc8f040,green:0x3a8a4a,blue:0x2a4ab0,brown:0x6a4a30,grey:0x8a8a8a,gray:0x8a8a8a,white:0xf2f0ea,black:0x1e1e22,red:0xc82a2a,yellow:0xf0c830,
  pink:0xf07ab0,purple:0x7a3ab8,teal:0x2a8a8a,beige:0xd8c8a8,khaki:0xa89468,cream:0xe8dcc4,maroon:0x6a2a34,gold:0xc8a040,silver:0xc8ccd4,denim:0x4a6a98,olive:0x5e5c42,tan:0xa47c54,
  burgundy:0x7a2e36,charcoal:0x3a3a40,sky:0x8ab0d8,mint:0xb8e8d0,coral:0xf08a70,lavender:0xc8b4e8,rust:0xae5a36,mustard:0xc79a40,forest:0x2a4a3a,turquoise:0x40c0d0,camel:0xb88a5e,
  ivory:0xf6f1e6,plum:0x6a4262,magenta:0xd83a8a,cyan:0x40c8e0,indigo:0x3a3a8a,violet:0x8a5ae0,peach:0xf0bc94,sand:0xd8c49a,steel:0x6a7a8a,wine:0x6a1a2a,mauve:0xa88aa0,emerald:0x2a8a5a};
const colOf=c=>typeof c==='number'?c:typeof c==='string'?(CNAME[c.toLowerCase()]??(/^#?[0-9a-f]{6}$/i.test(c)?parseInt(c.replace('#',''),16):undefined)):undefined;
function dress(b,r,seed){const fl=b.fl;if(!fl)return;const o=r.outfit||{},tags=[].concat(o.style||o.styles||o.tags||[]).concat(o.tag||[]).map(t=>String(t).toLowerCase()),col=[].concat(o.colors||o.colours||o.color||o.colour||[]).map(colOf).filter(c=>c!==undefined);
  const P=fl.pal,set=(top,bot)=>{if(top!==undefined){P[1]=P[2]=P[3]=P[4]=top;}if(bot!==undefined){P[6]=P[7]=bot;}};const has=t=>tags.some(x=>x.includes(t));
  if(has('chef')||has('baker')){set(0xf4f2ec);P[5]=0xe8e4da;fl.pat=0;}
  if(has('scrub')){const c=hf(seed,5)<0.5?0x6ab0b8:0x7a9ad8;set(c,c);fl.pat=0;fl.top='tee';}
  if(has('uniform')||has('police')||has('security')){const c=has('blue')||has('police')?0x1e2a48:has('green')?0x3a4a34:0x26262c;set(c,0x1a1e2e);P[5]=0xd8c070;fl.pat=0;fl.hp[1]=c;}
  if(has('overall')||has('denim')){set(undefined,0x3a5a8a);P[1]=0x3a5a8a;}
  if(has('suit')||has('formal')){set(hf(seed,6)<0.5?0x2a2e3a:0x3a3a40,0x26262c);P[5]=0xf0eee8;fl.pat=0;}
  if(has('apron')){P[2]=0xf0ece2;P[5]=0xf0ece2;}
  if(has('waiter')||has('server')){set(0xf2f0ea,0x141416);fl.pat=0;fl.top='tee';fl.bot='slim';}
  if(col.length){P[1]=P[3]=col[0];if(fl.top!=='tee')P[4]=col[0];if(col[1]!==undefined)P[6]=P[7]=col[1];}
  if(has('hi-vis')||has('hivis')||has('safety')){const bright=col.find(c=>[0xf08a20,0xc8f040,0xf0c830,0xc8f040].includes(c));const c=bright??HIVIS[Math.floor(hf(seed,7)*HIVIS.length)];P[1]=c;P[2]=0xd8dcd8;P[5]=0xd8dcd8;fl.pat=0;}
  else if(has('vest'))P[5]=col[0]??P[5];
  if(has('parka')&&fl.top!=='puff')fl.top='puff';if(has('raincoat')){fl.top='coat';P[1]=P[3]=P[4]=col[0]??0xf0c830;}
  if(has('chef')||has('baker')){fl.hp[1]=0xf4f2ec;}
  if(has('hardhat')||has('hard hat')||has('helmet'))fl.hp[1]=has('white')?0xf0eee8:0xf0c020;
  b._pd=0;}
const hatOf=r=>{const o=r.outfit||{},t=JSON.stringify(o.tags||o.style||o).toLowerCase();if(/hardhat|hard hat|helmet/.test(t))return 'cap';if(/police|uniform|"cap"/.test(t))return 'cap';if(/beret/.test(t))return 'beret';if(/tuque|toque|beanie/.test(t))return 'tuque';if(/bucket/.test(t))return 'bucket';if(/cowboy/.test(t))return 'cowboy';if(/top ?hat/.test(t))return 'top';if(/headset|headphones/.test(t))return 'phones';return null;};
const kitOf=(r,u)=>{const t=JSON.stringify(r.outfit||{}).toLowerCase();if(/suit|formal|business/.test(t))return u<0.5?'suit':'dress';if(/hi-vis|hivis|hardhat|overall/.test(t))return u<0.55?'worker':u<0.78?'man':u<0.9?'woman':'casual';if(r.age==='kid')return u<0.5?'casual':'man';return null;};

// ---------------------------------------------------------------- names (invented pairs: first names and family names common in town)
const FN=['Amélie','Benoît','Chloé','Denis','Élodie','Félix','Gabrielle','Hugo','Isabelle','Jacques','Karine','Louis','Mathilde','Nicolas','Océane','Philippe','Rosalie','Sébastien','Thérèse','Vincent',
  'Yasmine','Zacharie','Aïcha','Bruno','Camille','Diane','Étienne','Fatima','Guillaume','Hélène','Ivan','Josée','Kevin','Léa','Marc','Nadia','Olivier','Pascale','Raphaël','Sophie','Tristan','Valérie',
  'William','Xavier','Jade','Malik','Simone','Théo','Lucie','Émile','Noémie','Samuel','Inès','Antoine','Mireille','Jean-Guy','Marie-Ève','Pierre-Luc','Ginette','Réjean','Lin','Priya','Omar','Mei','Diego','Ana'];
const LN=['Tremblay','Gagnon','Roy','Côté','Bouchard','Gauthier','Morin','Lavoie','Fortin','Gagné','Ouellet','Pelletier','Bélanger','Lévesque','Bergeron','Leblanc','Paquette','Girard','Simard','Boucher',
  'Caron','Beaulieu','Cloutier','Dubé','Poirier','Fournier','Lapointe','Leclerc','Lefebvre','Poulin','Thibault','St-Pierre','Nadeau','Martin','Landry','Martel','Bédard','Grenier','Lessard','Bernier',
  'Nguyen','Haddad','Rossi','Kowalski','Chen','Joseph','Pierre','Diallo','Santos','Papadopoulos'];
const nameOf=seed=>FN[hu(seed*7+1)%FN.length]+' '+LN[hu(seed*13+5)%LN.length];

// ---------------------------------------------------------------- the town: stretches of street and their places
/* a stretch: ≤100 m of a walkable street; its kinds (street, square, quay, park, alley, construction...) and its spots */
const ST={n:0,road:[],s0:null,s1:null,x:null,z:null,w:null,kinds:[],spots:[],name:[]};
const K_SITE=new Set(['shopfront','terrace','market','metro','church','construction']);
/* the people: one slot each in typed arrays */
let N=0,P_ROLE,P_ARCH,P_SEED,P_ST,P_X,P_Z,P_YAW,P_S,P_LAT,P_WS,P_WE,P_CREW,P_MEM,P_CN,P_Q0,P_Q1,P_KIND,P_SPD,P_COK=null;
const KINDS=[...ONMAP];const KIX=Object.fromEntries(KINDS.map((k,i)=>[k,i]));
/* (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") a point beside a street at offset lat, kept in the
   street's room (world.js roadRoom: the open band, off the footprints) trimmed to the drawn fronts (faceRoom: a dressed front can stand out
   past its footprint, and a walker at the room's edge walked inside it). A metre with no room (walled in) borrows the nearest one's, within
   6 m; none: the centreline */
const RM_=[0,0];
function sidePt(r,s,lat,out){const p=roadAt(r,s);let o=lat;
  if(SOC.legacy){if(roadRoom(r,s,RM_))o=clamp(o,RM_[0]+0.35,RM_[1]-0.35);out[0]=p.x-p.tz*o;out[1]=p.z+p.tx*o;out[2]=p.tx;out[3]=p.tz;out[4]=o;return out;}/* (?npcold: the way it was, to compare) */
  let ok=roomTrim(r,s,RM_);for(let d=1;d<=6&&!ok;d++)ok=roomTrim(r,Math.min(r.L,s+d),RM_)||roomTrim(r,Math.max(0,s-d),RM_);
  if(r.veh){const F=faceArr(r),i=clamp(Math.floor(s),0,F.lo.length-1);if(F.cl[i]!==F.cl[i])kerbs(r,i,F);/* (off the carriageway: the asphalt's own edge on their side, from the map's road cells; none found within reach, a side street's mouth, crossed on the line) */
    if(o>=0&&F.cr[i]<90)o=Math.max(o,F.cr[i]+0.45);else if(o<0&&F.cl[i]>-90)o=Math.min(o,F.cl[i]-0.45);
    /* the first open footing past that edge (a planter, a bike rack, a terrace on the sidewalk cuts the street's room down to the asphalt;
       the walk goes past them, on the sidewalk, and the wall-slide takes them round) */
    const w0=o>=0?F.wr[i]:F.wl[i];if(Math.abs(w0)<90){let q=o;if(o>=0){const b=ok?Math.max(w0,RM_[1]-0.35):w0;q=clamp(o,w0,b);}else{const a=ok?Math.min(w0,RM_[0]+0.35):w0;q=clamp(o,a,w0);}
      const x=p.x-p.tz*q,z=p.z+p.tx*q;if(okAt(x,z)){out[0]=x;out[1]=z;out[2]=p.tx;out[3]=p.tz;out[4]=q;return out;}}}/* (checked where they stand: the footing was found at the whole metre, and a front can angle in between) */
  if(ok){const a=RM_[0]+0.35,b=RM_[1]-0.35;o=a<=b?clamp(o,a,b):(RM_[0]+RM_[1])/2;}else o=0;
  out[0]=p.x-p.tz*o;out[1]=p.z+p.tx*o;out[2]=p.tx;out[3]=p.tz;out[4]=o;return out;}
const faceArr=r=>{let F=r._face;if(!F){const n=Math.floor(r.L)+2;F=r._face={lo:new Float32Array(n).fill(NaN),hi:new Float32Array(n).fill(NaN),cl:new Float32Array(n).fill(NaN),cr:new Float32Array(n).fill(NaN),wl:new Float32Array(n),wr:new Float32Array(n)};}return F;};
function roomTrim(r,s,out){if(!roadRoom(r,s,out))return false;const F=faceArr(r),i=clamp(Math.floor(s),0,F.lo.length-1);if(F.lo[i]!==F.lo[i])faceRoom(r,i,F);
  out[0]=Math.max(out[0],F.lo[i]);out[1]=Math.min(out[1],F.hi[i]);return out[0]<=out[1];}
/* each side's nearest drawn face at metre i (world.js COVER, through AUDIT.coverAt: every dressed wall quad, facing the street), looked for
   every 3 m out from the centreline; none: no limit */
function faceRoom(r,i,F){const p=roadAt(r,i),nx=-p.tz,nz=p.tx,W=Math.min(30,r.w/2+(r.sw||3)+2.5),y=heightAt(p.x,p.z)+1;let lo=-1e9,hi=1e9;
  if(AUDIT.coverAt)for(const sd of [1,-1]){let best=1e9;for(let k=0;k<=W+1e-6;k+=3){for(const e of AUDIT.coverAt(p.x+nx*sd*k,p.z+nz*sd*k,y,-nx*sd,-nz*sd,3.5)){const d=k-e.o;if(d>0.3&&d<best)best=d;}}
    if(best<1e9){if(sd>0)hi=best;else lo=-best;}}
  F.lo[i]=lo;F.hi[i]=hi;}
/* the carriageway's edges at metre i: out from the centreline each way, the first half metre clear of road cells (world.js mask: the City's
   own roadway polygons, often wider than the street's mapped width); still road at the street's half width + 4 m: a crossing street, no edge */
function kerbs(r,i,F){const p=roadAt(r,i),nx=-p.tz,nz=p.tx,W=r.w/2+4;for(const sd of [1,-1]){let e=99;for(let o=0,run=0;o<=W;o+=0.25){if(maskAt(p.x+nx*sd*o,p.z+nz*sd*o)!==M.ROAD){if(++run>=2){e=o-0.25;break;}}else run=0;}
    if(sd>0)F.cr[i]=e;else F.cl[i]=-e;
    let w=99;if(e<90)for(let o=e+0.45;o<=e+3.5;o+=0.25){if(okStand(p.x+nx*sd*o,p.z+nz*sd*o)){w=o;break;}}if(sd>0)F.wr[i]=w;else F.wl[i]=-w;}}
/* where (x, z) falls along road r: its s and its offset across (+ the left, as sidePt's) */
function projRoad(r,x,z,out){let bd=1e9;out[0]=0;out[1]=0;for(const g of r.seg){const u=clamp((x-g.ax)*g.tx+(z-g.az)*g.tz,0,g.l),px=g.ax+g.tx*u,pz=g.az+g.tz*u,d=hyp(x-px,z-pz);
    if(d<bd){bd=d;out[0]=g.s0+u;out[1]=(x-px)*-g.tz+(z-pz)*g.tx;}}return out;}
const latFor=(r,side,u)=>r.kind==='ped'||r.kind==='alley'?side*(r.w/2-0.8)*u*1.2:side*(r.w/2+(r.sw||3)*(0.2+u*0.6)+0.3);
const okAt=(x,z)=>{const m=maskAt(x,z);return m!==M.BLD&&m!==M.WATER&&m!==M.ROAD&&!npcBody(x,z)&&(SOC.legacy||!behindFace(x,z));};
/* (2026-12-21) a place to stand a while: open ground (okAt) and in no small solid either (a bench, a bin, a post) */
const okStand=(x,z)=>okAt(x,z)&&!solidAt(x,z,heightAt(x,z)+0.6,0.12);const _pr=[0,0];
async function buildStretches(){const _o=[0,0,0,0,0];const xs=[],zs=[],s0=[],s1=[],ws=[];
  for(const r of PED_ROADS){if(!r||r.L<20)continue;const nm=r.name||'';if(/^Autoroute|^Boulevard (Robert-Bourassa|Ville-Marie|Bonaventure)/.test(nm))continue;
    await yieldIf();const n=Math.max(1,Math.round(r.L/100));for(let k=0;k<n;k++){const a=r.L*k/n,b=r.L*(k+1)/n,m=roadAt(r,(a+b)/2);if(!inPlay(m.x,m.z))continue;
      const i=ST.road.length;ST.road.push(r);ST.name.push(nm);s0.push(a);s1.push(b);xs.push(m.x);zs.push(m.z);
      const kinds=new Set(),zn=zoneAt(m.x,m.z);
      if(/^(Place|Square|Esplanade|Parvis)\b/i.test(nm))kinds.add('square');if(r.kind==='alley')kinds.add('alley');else kinds.add('street');
      if(zn==='port'){kinds.add('quay');kinds.add('port');}
      for(const sd of [-1,1]){const p=sidePt(r,(a+b)/2,sd*(r.w/2+5),_o);if(maskAt(p[0],p[1])===M.PARK)kinds.add('park');if(maskAt(p[0],p[1])===M.WATER){kinds.add('quay');}}
      let w=1;try{w=pedW(r,m.x,m.z)||1;}catch(e){}ws.push(w);
      if(r.veh&&r.w>=6&&hf(i,77)<0.06)kinds.add('construction');
      ST.kinds.push(kinds);ST.spots.push({});}}
  ST.n=ST.road.length;ST.s0=Float32Array.from(s0);ST.s1=Float32Array.from(s1);ST.x=Float32Array.from(xs);ST.z=Float32Array.from(zs);ST.w=Float32Array.from(ws);
  /* the grid of stretches (64 m cells), to find what's round a point */
  ST.g=new Map();for(let i=0;i<ST.n;i++){const k=gk(ST.x[i],ST.z[i]);let a=ST.g.get(k);if(!a)ST.g.set(k,a=[]);a.push(i);}
  /* site spots: shop fronts, terraces, markets, stations, churches → the nearest stretch within 30 m */
  const addSpot=(kind,x,z,yaw,o)=>{const i=nearSt(x,z,30);if(i<0)return;ST.kinds[i].add(kind);(ST.spots[i][kind]||(ST.spots[i][kind]=[])).push({x,z,yaw,...o});};
  for(const b of BIZSIGNS){await yieldIf();if(!b||!Number.isFinite(b.x))continue;const nx=b.nx||0,nz=b.nz||0,cat=String(b.cat||'');
    const fx=b.x+nx*1.1,fz=b.z+nz*1.1;if(!okAt(fx,fz))continue;addSpot('shopfront',fx,fz,Math.atan2(nx,nz),{wall:Math.atan2(-nx,-nz)});
    if(/resto|cafe|bar|pub|restaurant|bistro|food|bakery|ice|deli/.test(cat)){const tx=b.x+nx*2.6,tz=b.z+nz*2.6;if(okAt(tx,tz))addSpot('terrace',tx,tz,Math.atan2(nx,nz),{wall:Math.atan2(-nx,-nz)});}
    if(/market|grocer|green|florist|marche/i.test(cat+' '+(b.name||'')))addSpot('market',fx,fz,Math.atan2(nx,nz),{});}
  for(const s of STATIONS||[])if(s&&Number.isFinite(s.x))addSpot('metro',s.x,s.z,0,{});
  for(const c of CHURCHES||[])if(c&&Number.isFinite(c.x)){for(let k=0;k<8;k++){const a=k/8*TAU,x=c.x+Math.sin(a)*14,z=c.z+Math.cos(a)*14;if(okAt(x,z)){addSpot('church',x,z,a,{});break;}}}
  /* a construction site: a patch of sidewalk by the kerb */
  for(let i=0;i<ST.n;i++)if(ST.kinds[i].has('construction')){const r=ST.road[i],sd=hf(i,3)<0.5?-1:1,s=(ST.s0[i]+ST.s1[i])/2;const p=sidePt(r,s,sd*(r.w/2+Math.min(2.2,(r.sw||3)*0.45)),_o);
    if(!okAt(p[0],p[1])){ST.kinds[i].delete('construction');continue;}ST.spots[i].construction=[{x:p[0],z:p[1],yaw:Math.atan2(p[2],p[3]),tx:p[2],tz:p[3],sd}];}}
const gk=(x,z)=>(Math.floor(x/64)+2048)*4096+Math.floor(z/64)+2048;
let SG=null;/* (the stretches' points every 8 m, in 16 m cells) */
function nearSt(x,z,R){if(!SG){SG=new Map();for(let k=0;k<ST.n;k++){const r=ST.road[k];for(let s=ST.s0[k];s<=ST.s1[k]+0.01;s+=8){const p=roadAt(r,s),c=(Math.floor(p.x/16)+4096)*8192+Math.floor(p.z/16)+4096;let a=SG.get(c);if(!a)SG.set(c,a=[]);a.push(k,p.x,p.z,r.w/2);}}}
  let best=-1,bd=R;const gx=Math.floor(x/16),gz=Math.floor(z/16),n=Math.ceil((R+10)/16);for(let i=gx-n;i<=gx+n;i++)for(let j=gz-n;j<=gz+n;j++){const a=SG.get((i+4096)*8192+j+4096);if(!a)continue;
    for(let q=0;q<a.length;q+=4){const d=hyp(a[q+1]-x,a[q+2]-z)-a[q+3];if(d<bd){bd=d;best=a[q];}}}return best;}

// ---------------------------------------------------------------- seeding the people
/* (in slices of a few ms a frame: the first look at each street's room, world.js roadRoom, is slow) */
let tS=0,BUSY=0;const yieldIf=async()=>{const n=performance.now();if(n-tS>5){BUSY+=n-tS;await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});/* (a task, not a timer: a hidden tab throttles timers) */tS=performance.now();}};
async function seedTown(){const t0=performance.now();tS=t0;await buildStretches();try{await buildDoors();}catch(e){console.warn('[society] doors failed',e);}const t1=performance.now();
  /* how many of each role on each stretch: the role's count per 100 m of the kinds it works in, more on the busy streets; the street
     roles scaled so the whole town comes to TARGET; the site roles (a terrace, a shop front, a works) by their sites */
  const plan=[];let tot=0;
  for(let i=0;i<ST.n;i++){const K=ST.kinds[i],Ls=ST.s1[i]-ST.s0[i],w=Math.pow(ST.w[i],0.85);
    for(const r of D.roles){const ks=r.places.filter(k=>K.has(k));if(!ks.length)continue;const site=ks.every(k=>K_SITE.has(k)),avg=(r.cnt[0]+r.cnt[1])/2;
      if(site){if(ks.includes('construction'))continue;let ns=0;for(const k of ks)ns+=(ST.spots[i][k]||[]).length;if(!ns)continue;const e=avg*Math.min(ns,4)*0.3*w;plan.push({i,r,ks,site:1,e});tot+=e*r.cavg;}
      else{const e=avg*Ls/100*w;plan.push({i,r,ks,site:0,e});tot+=e*r.cavg;}}}
  const conR=D.roles.filter(r=>r.places.includes('construction'));let nCon=0;for(let i=0;i<ST.n;i++)if(ST.kinds[i].has('construction'))nCon++;
  const Kst=tot>0?Math.max(0,TARGET-nCon*3)/tot:0;/* (units: the count is crews, each its crew's size) */
  /* each unit (a person alone, or a crew of its role's size) dithered from the expected count by its own hash; the works: one crew per site */
  const rows=[];const csz=(r,h)=>r.crew[0]+Math.floor(h*(r.crew[1]-r.crew[0]+1));
  for(const p of plan){const e=p.e*Kst,n=Math.floor(e+hf(p.i*977+p.r.ix,11));for(let u=0;u<n;u++)rows.push([p.i,p.r,p.ks,u,csz(p.r,hf(p.i*31+p.r.ix*7+u,12))]);}
  for(let i=0;i<ST.n;i++)if(ST.kinds[i].has('construction')&&conR.length){for(let c=0;c<2;c++){const r=conR[hu(i*31+7+c*101)%conR.length];rows.push([i,r,['construction'],c,Math.max(2,csz(r,hf(i,13+c)))]);}}
  /* sizes, then fill */
  let n=0;for(const row of rows)n+=row[4];N=n;
  P_ROLE=new Uint16Array(N);P_ARCH=new Uint16Array(N);P_SEED=new Uint32Array(N);P_ST=new Uint32Array(N);P_X=new Float32Array(N);P_Z=new Float32Array(N);P_YAW=new Float32Array(N);P_S=new Float32Array(N);P_LAT=new Float32Array(N);
  P_WS=new Uint8Array(N);P_WE=new Uint8Array(N);P_CREW=new Int32Array(N);P_MEM=new Uint8Array(N);P_CN=new Uint8Array(N);P_Q0=new Int16Array(N).fill(-1);P_Q1=new Int16Array(N).fill(-1);P_KIND=new Uint8Array(N);P_SPD=new Float32Array(N);
  rows.sort((a,b)=>a[0]-b[0]);/* (grouped by stretch: each stretch's people are one run of slots) */
  ST.p0=new Uint32Array(ST.n);ST.p1=new Uint32Array(ST.n);let q=0,last=-1;const _o=[0,0,0,0,0];const by={};
  for(const [si,r,ks,u,cn] of rows){await yieldIf();if(si!==last){if(last>=0)ST.p1[last]=q;ST.p0[si]=q;last=si;}
    const seed=hu(si*7919+r.ix*104729+u*1299709+17),kind=ks[hu(seed)%ks.length],sp=ST.spots[si][kind],road=ST.road[si];
    let x,z,yaw,s,lat;const side=hf(seed,1)<0.5?-1:1;
    s=ST.s0[si]+hf(seed,2)*(ST.s1[si]-ST.s0[si]);lat=latFor(road,side,hf(seed,3));
    if(sp&&sp.length){const o=sp[hu(seed*3+1)%sp.length];x=o.x;z=o.z;yaw=o.wall!==undefined&&r.acts.some(a=>/wipe|clean|window|wash|polish/.test(a.clip))?o.wall:o.yaw;
      if(kind==='construction')yaw=Math.atan2(o.tz*o.sd,-o.tx*o.sd);/* (the works face the street: the crew spread along the kerb) */
      if(!SOC.legacy){projRoad(road,x,z,_pr);s=_pr[0];lat=latFor(road,_pr[1]>=0?1:-1,hf(seed,3));
        if(kind!=='construction'&&maskAt(x,z)===M.ROAD){const p=roadAt(road,s),sg=_pr[1]>=0?1:-1,nx=-p.tz*sg,nz=p.tx*sg;for(let d=0.5;d<=6;d+=0.5){const qx=x+nx*d,qz=z+nz*d;if(okAt(qx,qz)){x=qx;z=qz;break;}}}/* (a spot out on the asphalt: stepped back onto the sidewalk) */
        else if(behindFace(x,z)||maskAt(x,z)===M.BLD){const p=roadAt(road,s),sg=_pr[1]>=0?-1:1,nx=-p.tz*sg,nz=p.tx*sg;for(let d=0.25;d<=4;d+=0.25){const qx=x+nx*d,qz=z+nz*d;if(okAt(qx,qz)){x=qx;z=qz;break;}}}/* (one inside a front: out toward the street) */}/* (2026-12-21: on their way in and out, the side of the street their spot is on, from its place along it: they crossed the road to it before, anywhere) */}
    else{let ok=false;for(let t=0;t<6&&!ok;t++){const ss=ST.s0[si]+hf(seed,20+t)*(ST.s1[si]-ST.s0[si]);sidePt(road,ss,latFor(road,side,hf(seed,30+t)),_o);if(okAt(_o[0],_o[1])){ok=true;s=ss;}}
      x=_o[0];z=_o[1];lat=_o[4];yaw=Math.atan2(_o[3]*(_o[4]>0?1:-1),-_o[2]*(_o[4]>0?1:-1));/* (facing the street) */}
    /* work hours: one of the role's windows; a long one is cut to a shift of 6 to 9 hours; a little early or late */
    const H=r.hours[hu(seed*5+3)%r.hours.length];let a=+H[0],b=+H[1];let len=((b-a)%24+24)%24||24;
    if(len>9.5){const sh=6+hf(seed,8)*3;a=a+hf(seed,9)*(len-sh);len=sh;}a+=(hf(seed,10)-0.5)*0.8;len+= (hf(seed,12)-0.5)*0.6;
    const ws=Math.round((((a%24)+24)%24)*10)%240,we=Math.round((((a+len)%24)+24)%24*10)%240;
    const lead=q,arch=r.archs.length?r.archs[hu(seed*11+5)%r.archs.length]:0;
    for(let m=0;m<cn;m++){const ps=m?hu(seed+m*7907):seed;P_ROLE[q]=r.ix;P_ARCH[q]=arch;P_SEED[q]=ps;P_ST[q]=si;P_X[q]=x;P_Z[q]=z;P_YAW[q]=yaw;P_S[q]=s;P_LAT[q]=m?lat+(m%2?0.7:-0.7)*Math.ceil(m/2)*(Math.abs(lat)>2?0.5:1):lat;
      P_WS[q]=ws;P_WE[q]=we;P_CREW[q]=cn>1?lead:-1;P_MEM[q]=m;P_CN[q]=cn;P_KIND[q]=KIX[kind]??0;
      {const qq=pickQuirks(ps,r,D.arch[arch]);P_Q0[q]=qq[0];P_Q1[q]=qq[1];}
      let sp2=0.82+hf(ps,42)*0.6;for(const qi of [P_Q0[q],P_Q1[q]])if(qi>=0){const Qk=D.quirks[qi];if(Qk.speed)sp2*=+Qk.speed||1;if(/late|hurr|rush|fast|power|busRunner|marches/i.test(Qk.id))sp2*=1.25;if(/slow|limp|old|cane|shuffl|stroll|walker|crutch/i.test(Qk.id))sp2*=0.8;}
      P_SPD[q]=clamp(sp2,0.55,1.9);by[r.id]=(by[r.id]||0)+1;q++;}}
  if(last>=0)ST.p1[last]=q;
  SOC.pop=N;SOC.byRole=by;SOC.seedMs=Math.round(performance.now()-t0);SOC.seedBusy=Math.round(BUSY);SOC.seedParts={stretches:Math.round(t1-t0),SG:SOC._sg||0};SOC.stretches=ST.n;SOC.sites={construction:0};for(let i=0;i<ST.n;i++)if(ST.kinds[i].has('construction'))SOC.sites.construction++;
  SOC.rolesUsed=Object.keys(by).length;SOC.heapB=N*(2+2+4+4+4+4+4+4+4+1+1+4+1+1+2+2+1+4)+ST.n*40;
  console.info(`[society] ${N} people (${SOC.rolesUsed} roles of ${D.roles.length}, ${D.arch.length} day templates, ${SOC.lines} lines, data: ${SOC.src}) on ${ST.n} stretches, seeded in ${SOC.seedMs} ms`);}

// ---------------------------------------------------------------- where someone is now (their day, then their work's moment)
const OFF=0,WORK=1,WALK=2,ERR=3;
let gT=0,TT=0;/* game seconds (an hour a minute) and our own running time */
function dayOK(r){const d=dow();return r.days==='week'||r.days==='weekdays'?d<5:r.days==='weekend'?d>=5:true;}
const INACT=/^(sleep|chores|nap|bed)$/;/* (schedules.js acts that are indoors whatever the place) */
const WALKACT=/walk|stroll|commute|errand|shop|jog|run|wander|tour|explore|patrol|deliver|route|go|visit|sightsee|dog/;
/* the weather and the season a role works in (jobs.js wx, season): 'dry' roles mostly stay in out of the rain and snow (three in ten
   come out anyway, under an umbrella); 'snow' and 'winter' ones only in the snow; 'summer' ones in summer, and a third of them on into
   the fall (the town's usual season) */
let WXN={k:'',wet:false,snow:false,sea:'fall'};
function wxNow(){const w=S.weather||'clear',sea=season();WXN.wet=w==='rain'||w==='shower'||w==='storm';WXN.snow=w==='snow'||sea==='winter';WXN.sea=sea;}
function wxOK(r,seed){if(r.wx==='dry'&&(WXN.wet||(S.weather==='snow'))&&hf(seed,200)>0.3)return false;if((r.wx==='snow'||r.season==='winter')&&!WXN.snow)return false;if(r.wx==='rain'&&!WXN.wet)return false;
  if(r.season==='summer'&&WXN.sea!=='summer'&&!(WXN.sea==='fall'&&hf(seed,201)<0.34))return false;return true;}
function blockOf(i,h){const r=D.roles[P_ROLE[i]],ws=P_WS[i]/10,we=P_WE[i]/10,ok=dayOK(r)&&wxOK(r,P_CREW[i]>=0?P_SEED[P_CREW[i]]:P_SEED[i]);
  if(ok&&inH(h,ws,we))return WORK;
  if(ok&&(inH(h,ws-0.3,ws)||inH(h,we,we+0.3)))return WALK;/* (on their way in, on their way home: down their street) */
  let A=D.arch[P_ARCH[i]];if(!A)return OFF;if(A.days!=='all'){const wkd=dow()>=5;if(A.days==='week'?wkd:!wkd)A=D.archBy.get(A.id+'W')||D.archBy.get('restDay')||A;}/* (a weekday's day on a Saturday: its weekend twin) */const j=(hf(P_SEED[i],50)-0.5)*2*Math.min(1.5,A.jit);
  for(let bi=0;bi<A.blocks.length;bi++){let b=A.blocks[bi];if(!inH(h,b.from+j,b.to+j))continue;if(b.opt&&hf(P_SEED[i]^(dow()*977),90+bi)<A.skip){if(!bi)return OFF;b=A.blocks[bi-1];}/* (a skipped block: the one before it runs on) */
    const at=b.at.toLowerCase(),act=b.act.toLowerCase();if(/work|job|shift/.test(at))return OFF;/* (their work is their role's hours) */
    if(at==='town')return WALK;if(INACT.test(act))return OFF;
    const k=placeKind(at);if(!k||OFFMAP.test(at))return OFF;return WALKACT.test(act)||k==='street'?WALK:ERR;}
  return OFF;}
const _sp=[0,0,0,0,0];
/* pingpong down their street: s at time t, with the way they face */
function walkPos(i,t,out,k=1){const si=P_ST[i],r=ST.road[si],a=Math.max(0,ST.s0[si]-60),b=Math.min(r.L,ST.s1[si]+60),L=Math.max(5,b-a),u=((t*P_SPD[i]*k+hf(P_SEED[i],60)*2*L)%(2*L)+2*L)%(2*L),fw=u<L,s=fw?a+u:a+2*L-u;
  sidePt(r,s,P_LAT[i],_sp);out.x=_sp[0];out.z=_sp[1];out.yaw=Math.atan2(_sp[2]*(fw?1:-1),_sp[3]*(fw?1:-1));out.mv=1;out.clip='walk';
  const sg=_sp[4]>=0?1:-1,F=r._face,fi=clamp(Math.floor(s),0,F?F.lo.length-1:0);out.fy=Math.atan2(-_sp[3]*sg,_sp[2]*sg);out.fe=F?(sg>0?F.hi[fi]-_sp[4]:_sp[4]-F.lo[fi]):99;/* (2026-12-21: the fronts on their side, which way and how far: a shop window to stop at) */return out;}
/* a work slot's target (where they go for activity k) */
const _t={x:0,z:0,yaw:0,a:null};
function slotT(i,k,out){const r=D.roles[P_ROLE[i]],seed=P_SEED[i],u=hf(seed^(k*2654435761),71),a=pickW(r.acts,u),m=P_MEM[i],n=P_CN[i];
  let x=P_X[i],z=P_Z[i],yaw=P_YAW[i];
  if(n>1){/* a crew round their spot: spread along it, alternate sides; facing in */const t=(m-(n-1)/2)*1.5,fx=Math.sin(P_YAW[i]),fz=Math.cos(P_YAW[i]);x+=fz*t+fx*(m%2?0.9:-0.3);z+=-fx*t+fz*(m%2?0.9:-0.3);
    if(Math.abs(t)>0.3||m%2)yaw=Math.atan2(P_X[i]-x,P_Z[i]-z);
    if(!SOC.legacy){/* (2026-12-21) a member's place in a wall, a front or a bench: mirrored across the spot, else on it (the crowding steps them apart) */
      if(!P_COK)P_COK=new Uint8Array(N);let c=P_COK[i];if(!c){c=okStand(x,z)?1:okStand(2*P_X[i]-x,2*P_Z[i]-z)?2:3;P_COK[i]=c;}
      if(c===2){x=2*P_X[i]-x;z=2*P_Z[i]-z;}else if(c===3){x=P_X[i];z=P_Z[i];}if(c>1)yaw=P_YAW[i];}}
  if(a.move==='wander'){const ang=hf(seed,k*3+1)*TAU,rr=0.6+hf(seed,k*3+2)*2.6;const nx=x+Math.sin(ang)*rr,nz=z+Math.cos(ang)*rr;if(okAt(nx,nz)){x=nx;z=nz;}}
  else if(a.move==='patrol'){const si=P_ST[i],rd=ST.road[si],s=clamp(P_S[i]+(hf(seed,k*5+3)-0.5)*36,0,rd.L);sidePt(rd,s,P_LAT[i],_sp);if(okAt(_sp[0],_sp[1])){x=_sp[0];z=_sp[1];}}
  out.x=x;out.z=z;out.yaw=yaw;out.a=a;return out;}
const _p={x:0,z:0,yaw:0,a:null};
/* the moment: {st, x, z, yaw, clip, mv (walking between)} */
const RUNC=/^(run|jog|runBall)$/;
const ERRC=['look','idlePhone','sip','idle','leanW','armsX','watch','browse','lookUp','idlePhone','feedBirds','eat'];
function where(i,o){const h=CLK.hold!==null?CLK.hold:CLK.h,st=blockOf(i,h);o.st=st;o.mv=0;o.a=null;o.runK=1;
  if(st===OFF)return o;
  if(st===WALK)return walkPos(i,gT,o);
  if(st===ERR){/* out nearby: a spot on their street, standing about (a look, the phone, a coffee) */const seed=P_SEED[i],si=P_ST[i],rd=ST.road[si],k=Math.floor((gT+hf(seed,80)*600)/600);
    const s=ST.s0[si]+hf(seed,k*7+81)*(ST.s1[si]-ST.s0[si]);sidePt(rd,s,P_LAT[i]*1.15,_sp);o.x=_sp[0];o.z=_sp[1];o.yaw=Math.atan2(_sp[3]*Math.sign(_sp[4]||1),-_sp[2]*Math.sign(_sp[4]||1));
    const T=(gT+hf(seed,80)*600)%600;if(T<40){/* (walking to it) */return walkPos(i,gT,o);}if(SOC.legacy){o.clip=['look','idlePhone','sip','idle','leanW','armsX'][hu(seed+k)%6];return o;}
    o.clip=ERRC[hu(seed+k)%ERRC.length];if(o.clip==='browse')o.yaw+=PI;/* (2026-12-21: the time, a shop window (their back to the street), the fronts above, a bite, the pigeons) */return o;}
  /* at work */const r=D.roles[P_ROLE[i]],L=r.slot,lead=P_CREW[i]>=0?P_CREW[i]:i,ph=hf(P_SEED[lead],90)*L,k=Math.floor((gT+ph)/L),tin=(gT+ph)-k*L;
  slotT(i,k,_t);const a=_t.a;
  if(a.move==='route'||(clipFor(a.clip)==='walk'&&a.move!=='stay')){/* on their route: down the street and back (a crew behind its leader) */if(lead!==i){walkPos(lead,gT,o);const fx=Math.sin(o.yaw),fz=Math.cos(o.yaw),m=P_MEM[i];o.x-=fx*(0.9*Math.ceil(m/2))-fz*(m%2?0.55:-0.55);o.z-=fz*(0.9*Math.ceil(m/2))+fx*(m%2?0.55:-0.55);
      if(!SOC.legacy&&!okAt(o.x,o.z))walkPos(lead,gT-0.9*Math.ceil(m/2)/Math.max(0.5,P_SPD[lead]),o);/* (2026-12-21: beside the leader a wall or the road: in the leader's own footsteps instead) */return o;}
    if(RUNC.test(clipFor(a.clip))){walkPos(i,gT,o,2.4);o.clip='run';o.runK=2.4;return o;}/* (joggers jog) */
    walkPos(i,gT,o);if(r.sets.cart)o.clip='cartPush';return o;}
  slotT(i,k-1,_p);const d=hyp(_t.x-_p.x,_t.z-_p.z),sp=P_SPD[i]*1.05,arr=d/sp;
  if(tin<arr&&d>0.3){const f=tin/arr;o.x=_p.x+(_t.x-_p.x)*f;o.z=_p.z+(_t.z-_p.z)*f;o.yaw=Math.atan2(_t.x-_p.x,_t.z-_p.z);o.mv=1;o.clip=r.sets.cart&&!r.sets.stall?'cartPush':'walk';return o;}
  o.x=_t.x;o.z=_t.z;o.yaw=_t.yaw;o.clip=clipFor(a.clip);if(o.clip==='walk')o.clip=r.sets.cart&&!r.sets.stall?'cartIdle':'idle';o.a=a;return o;}

// ---------------------------------------------------------------- streaming: bodies for the few near Miko
const AW=new Map();/* awake: index → {i, b, x, z, yaw, ...} */
const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4(),_v=new V3();
const _sv=new THREE.Sphere(_v,1.15);const inView=(x,y,z)=>{_v.set(x,y+0.9,z);return _fr.intersectsSphere(_sv);};/* (any part of them on screen: the centre alone let one half in view at the edge count as out of sight, and running, the cap put her to sleep there: 2026-12-06, "when i run, the human NPCs disappear") */
const _w={st:0,x:0,z:0,yaw:0,clip:'idle',mv:0,a:null};
function mkBody(i){const seed=P_SEED[i],r=D.roles[P_ROLE[i]],R=seeded(seed),u=hf(seed,100);const kit=kitOf(r,u)||undefined;
  let prop=r.carry;for(const qi of [P_Q0[i],P_Q1[i]])if(qi>=0){const Qk=D.quirks[qi],p=String(Qk.prop||'').toLowerCase();if(/phone/.test(p))prop='phone';else if(/coffee|cup|tea/.test(p))prop='cup';else if(/bag|tote|groceries/.test(p))prop='bag';else if(/umbrella/.test(p))prop='umb';}
  let sc=1;for(const qi of [P_Q0[i],P_Q1[i]])if(qi>=0){const Qk=D.quirks[qi];if(Qk.scale)sc*=+Qk.scale||1;if(/tall/.test(Qk.id))sc*=1.07;if(/short|small|tiny/.test(Qk.id))sc*=0.93;}
  /* the age the role asks for: kids small, the old with grey hair (people.js lookFor's age), the young a little smaller on average */
  const ag=r.age==='any'?['young','adult','adult','old'][hu(seed*19+3)%4]:r.age;if(ag==='kid')sc*=0.6+hf(seed,102)*0.08;else if(ag==='young')sc*=0.97;
  const b=new Body(R,{kit,prop:r.inst?null:prop,scarf:hf(seed,101)<0.3,inst:r.inst||null,s:sc,age:ag==='old'?0.95:ag==='kid'||ag==='young'?0.1:undefined});
  b.hatK=hatOf(r)||undefined;if(b.hatK)b.cap=0;const sty=r.outfit&&(typeof r.outfit.style==='string'?r.outfit.style:null);if(sty)b.styK=sty;if(ag==='old')b.old=true;
  b.soc={i};b.act='soc';b.noLife=false;return b;}
function wake(i,x,z,yaw,w){const b=mkBody(i);const o={i,b,x,z,yaw,tx:w.x,tz:w.z,clip:'idle',v:0,dressed:false,dogB:null,leaving:false,born:TT,vis:w.vis,d:w.d,sc:w.sc,carry:SOC.legacy||b.prop?null:carryFor(i)};/* (vis, d, sc: the candidate's till the next stream: counted out of sight, a new one was the first made room for by the next) */AW.set(i,o);return o;}
function sleep(o){if(o.dr)freeDoor(o);o.b.hide();if(o.dogB)o.dogB.hide();o.b.leash=null;AW.delete(o.i);}
/* (2026-12-21) what some carry on the street (not at work): two shopping bags (10 to 20 h), a stroller (9 to 18 h, dry), lunch (11 to 14 h),
   an ice cream (summer, or a clear afternoon), a pizza (17 to 22 h); their walking and standing clips (chars2d.js), the stroller a set piece
   (people.js STROLLER) pushed ahead */
const CARRY={bags2:['walkBags','idleBags'],cone:['walkCone','lick'],bite:['walkEat','eat'],pizza:['walkPizza','idlePizza'],stroller:['cartPush','cartIdle']};
function carryFor(i){const r=D.roles[P_ROLE[i]];if(r.inst||r.sets.cart||r.sets.stall||r.age==='kid')return null;const h=CLK.hold!==null?CLK.hold:CLK.h,u=hf(P_SEED[i],620+CLK.day);
  if(h>=10&&h<20&&u<0.07)return 'bags2';if(h>=9&&h<18&&u<0.1&&!WXN.wet&&!WXN.snow)return u>=0.07?'stroller':null;if(h>=11&&h<14&&u<0.13)return u>=0.1?'bite':null;
  if(u>=0.13&&u<0.16&&!WXN.snow&&(WXN.sea==='summer'||(h>=12&&h<19&&(S.weather||'clear')==='clear')))return 'cone';if(h>=17&&h<22&&u>=0.16&&u<0.175)return 'pizza';return null;}
/* a way in for someone due on a spot in plain sight: a point 10-30 m off along their street (or round the corner), out of view */
function wayIn(i,w){const si=P_ST[i],r=ST.road[si];for(const ds of [14,-14,22,-22,30,-30,40,-40]){const s=clamp(P_S[i]+ds,0,r.L);sidePt(r,s,P_LAT[i],_sp);const x=_sp[0],z=_sp[1];
    if(!okAt(x,z))continue;if(inView(x,heightAt(x,z),z)&&hyp(x-camera.position.x,z-camera.position.z)<70)continue;return [x,z];}return null;}
let lastX=1e9,lastZ=1e9,stT=0,fill=true;const CAND=[],CRW=[];let crT=2;/* (CRW: the last stream's stretches and who is out on each, pairs: Step 4 signals' crowd) */
function stream(){const mx=dog.pos.x,mz=dog.pos.z,jump=hyp(mx-lastX,mz-lastZ)>40;lastX=mx;lastZ=mz;if(jump)fill=true;
  CAND.length=0;CRW.length=0;let onMap=0;const gx=Math.floor(mx/64),gz=Math.floor(mz/64),seen=new Set();
  for(let a=gx-3;a<=gx+3;a++)for(let c=gz-3;c<=gz+3;c++){const L=ST.g.get((a+2048)*4096+c+2048);if(!L)continue;
    for(const si of L){if(hyp(ST.x[si]-mx,ST.z[si]-mz)>200)continue;const c0=onMap;CRW.push(si,0);for(let i=ST.p0[si];i<ST.p1[si];i++){if(AW.has(i))continue;where(i,_w);if(_w.st===OFF)continue;onMap++;
      const d=hyp(_w.x-mx,_w.z-mz);if(d>SOC.wakeR)continue;const vis=inView(_w.x,heightAt(_w.x,_w.z),_w.z);CAND.push({i,d,vis,sc:vis?d/SOC.inViewK:d,x:_w.x,z:_w.z,yaw:_w.yaw,mv:_w.mv});}CRW[CRW.length-1]=onMap-c0;}}
  SOC.onMap=onMap+AW.size;
  /* the awake: past 90 m, off home, or squeezed out by the cap: to sleep, but only out of sight */
  for(const o of AW.values()){const d=hyp(o.x-mx,o.z-mz),vis=inView(o.x,heightAt(o.x,o.z),o.z);o.d=d;o.vis=vis;o.sc=vis?d/SOC.inViewK:d;
    if(d>SOC.sleepR&&(!vis||d>130||fill))sleep(o);else if(o.leaving&&(!vis||d>130))sleep(o);/* (one heading off goes once out of sight, or as far as anyone is drawn: never popped at 70 m on screen) */else if(o.dr&&!o.dr.out&&!o.dr.test&&o.dr.ph==='go'&&!vis)sleep(o);}
  CAND.sort((p,q)=>p.sc-q.sc);let evicted=false;SOC.last={mx,mz,fill,n:CAND.length,top:CAND.slice(0,6).map(c=>c.i+':'+c.d.toFixed(1)+(c.vis?'v':''))};
  for(const c of CAND){if(AW.size>=SOC.cap){/* full: the worst one out of sight makes room if this one is clearly better */let worst=null;for(const o of AW.values())if((!o.vis||fill)&&(!worst||o.sc>worst.sc))worst=o;/* (after a jump the whole view is new: anyone may make room) */
      if(!worst||worst.sc<c.sc+8){/* all in sight: the farthest one in view, if much farther than this one, heads off out of sight first (never popped) */
        if(!evicted){let far=null,nl=0;for(const o of AW.values()){if(o.evict)nl++;else if(o.vis&&(!far||o.sc>far.sc))far=o;}if(nl>=3)far=null;/* (a few heading off at a time: they're no longer popped at 70 m, so more would leave half the street walking away) */if(far&&far.sc>c.sc+15&&far.d>20){far.evict=true;evicted=true;}}break;}sleep(worst);}
    if(c.vis&&!fill&&c.d<48){/* due in plain sight: out of a door near their spot (doors), else they walk in from out of view */
      {const dd=DON()?pickDoor(c.i,c.x,c.z,30,true):null,U=dd&&unitFor(dd);if(U){const o=wake(c.i,dd.x-dd.nx*0.7,dd.z-dd.nz*0.7,Math.atan2(dd.nx,dd.nz),c);dd.user=o;U.want=1;o.dr={d:dd,ph:'out0',t:0,out:true};DRS.uses++;continue;}}
      const p=wayIn(c.i,c);if(!p){if(dog.speed>4&&c.d>24)wake(c.i,c.x,c.z,c.yaw,c);continue;}/* (running there's no time to walk in: the street ahead filled where they are, past the near ground, not left empty) */const o=wake(c.i,p[0],p[1],c.yaw,c);o.x=p[0];o.z=p[1];o.yaw=Math.atan2(c.x-p[0],c.z-p[1]);continue;}
    wake(c.i,c.x,c.z,c.yaw,c);}
  fill=false;SOC.awake=AW.size;}

// ---------------------------------------------------------------- set pieces (instanced, a few draws for the whole town)
const LMat=()=>new THREE.MeshLambertMaterial({vertexColors:true});
const CYL=new THREE.CylinderGeometry(1,1,1,10),BOX=new THREE.BoxGeometry(1,1,1),CONE=new THREE.ConeGeometry(1,1,10);
const SETP={
  cone:new PropSet(bake([[BOX,M4(0,0.015,0,0,0,0,0.34,0.03,0.34),0x1a1a1a],[CONE,M4(0,0.29,0,0,0,0,0.15,0.54,0.15),0xf06a1a],[CYL,M4(0,0.3,0,0,0,0,0.105,0.09,0.105),0xf4f2ec]]),LMat(),220),
  barrier:new PropSet(bake([[BOX,M4(0,0.82,0,0,0,0,1.8,0.2,0.04),0xf0eee8],[BOX,M4(-0.45,0.82,0.001,0,0,0,0.3,0.2,0.04),0xd8302a],[BOX,M4(0.45,0.82,0.001,0,0,0,0.3,0.2,0.04),0xd8302a],
    [BOX,M4(-0.8,0.45,0,0,0,0,0.05,0.9,0.05),0x3a3a3a],[BOX,M4(0.8,0.45,0,0,0,0,0.05,0.9,0.05),0x3a3a3a],[BOX,M4(-0.8,0.02,0,0,0,0,0.08,0.04,0.5),0x2a2a2a],[BOX,M4(0.8,0.02,0,0,0,0,0.08,0.04,0.5),0x2a2a2a]]),LMat(),80),
  cart:new PropSet(bake([[BOX,M4(0,0.62,0,0,0,0,0.62,0.6,0.5),0x3a6a4a],[BOX,M4(0,0.93,0,0,0,0,0.66,0.03,0.54),0x2a4a34],[CYL,M4(0.25,0.14,-0.2,0,0,PI/2,0.14,0.05,0.14),0x1a1a1a],[CYL,M4(-0.25,0.14,-0.2,0,0,PI/2,0.14,0.05,0.14),0x1a1a1a],
    [BOX,M4(0,1.0,0.32,0.5,0,0,0.5,0.03,0.3),0x2a2a2a]]),LMat(),60),
  stall:new PropSet(bake([[BOX,M4(0,0.5,0,0,0,0,1.3,0.9,0.7),0xe8dcc4],[BOX,M4(0,0.97,0,0,0,0,1.36,0.05,0.76),0x8a5a34],[BOX,M4(0,0.62,0.355,0,0,0,1.2,0.4,0.01),0xc83a2a],
    [CYL,M4(0.55,0.12,0.3,0,0,PI/2,0.12,0.06,0.12),0x1a1a1a],[CYL,M4(-0.55,0.12,0.3,0,0,PI/2,0.12,0.06,0.12),0x1a1a1a],[CYL,M4(0,1.6,-0.1,0,0,0,0.02,1.3,0.02),0x2a2a2a],
    [new THREE.ConeGeometry(1.05,0.4,10,1,true),M4(0,2.25,-0.1),0xf0eee8],[new THREE.ConeGeometry(1.06,0.4,10,1,true),M4(0,2.25,-0.1,0,PI/10,0),0xd8302a]]),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),50),
  ladder:new PropSet(bake([[BOX,M4(-0.22,1.35,0,0,0,0,0.05,2.7,0.05),0xb8bcc0],[BOX,M4(0.22,1.35,0,0,0,0,0.05,2.7,0.05),0xb8bcc0],
    ...[0,1,2,3,4,5,6,7].map(k=>[BOX,M4(0,0.25+k*0.32,0,0,0,0,0.44,0.035,0.035),0x9a9ea2])]),LMat(),40),
  board:new PropSet(bake([[BOX,M4(0,0.5,0.12,-0.24,0,0,0.6,0.9,0.03),0x1e1e22],[BOX,M4(0,0.5,-0.12,0.24,0,0,0.6,0.9,0.03),0x1e1e22]]),LMat(),60),
  box:new PropSet(bake([[BOX,M4(0,0.15,0,0,0,0,0.5,0.3,0.28),0xc83a2a],[BOX,M4(0,0.33,0,0,0,0,0.3,0.04,0.04),0x2a2a2a]]),LMat(),60)};
/* what is chalked on a host's or a promoter's board (chalk.js): four of each kind, drawn the first time one stands near, on both its faces */
const FACEG=(()=>{const g=new THREE.BufferGeometry(),P=[],N=[],U=[];for(const m of [M4(0,0.504,0.1365,-0.24,0,0),M4(0,0.504,-0.1365,0.24,PI,0)]){const q=new THREE.PlaneGeometry(0.6,0.9).applyMatrix4(m).toNonIndexed();P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);U.push(...q.attributes.uv.array);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g;})();
function boardFace(kind,h){const k='face '+kind+h%4;if(SETP[k])return SETP[k];const c=document.createElement('canvas');c.width=128;c.height=192;const d=boardDesign('crew '+k,kind,1e5+(h%4)*500,1e5);drawBoard(c.getContext('2d'),{...d,ly:d.ly%3});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return SETP[k]=new PropSet(FACEG,new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.2}),12);}
function drawSets(){const done=new Set();
  for(const o of AW.values()){const i=o.i,r=D.roles[P_ROLE[i]],st=r.sets;if(!st||!Object.keys(st).length)continue;const lead=P_CREW[i]>=0?P_CREW[i]:i;
    const working=o.st===WORK;if(st.cart&&!st.stall&&working&&(o.clip==='cartPush'||o.clip==='cartIdle'||o.moving)){/* pushed: in front of them */const fx=Math.sin(o.yaw),fz=Math.cos(o.yaw),x=o.x+fx*0.75,z=o.z+fz*0.75;SETP.cart.add(x,heightAt(x,z),z,o.yaw);}
    if(done.has(lead))continue;done.add(lead);if(!working)continue;
    const x=P_X[lead],z=P_Z[lead],yaw=P_YAW[lead],fx=Math.sin(yaw),fz=Math.cos(yaw),gy=heightAt(x,z);
    /* (2026-12-21, the owner: "every street in old port sweeped") a set piece stands round its own crew: never in a wall or a building, never on the
       water, and never out in the roadway when the crew itself works on the pavement */
    const onRd=maskAt(x,z)===M.ROAD,fits=(px,pz)=>!npcWall(px,pz)&&(onRd||maskAt(px,pz)!==M.ROAD);
    if(st.cone){const tx=fz,tz=-fx;for(const [a,c] of [[-2.9,-1],[2.9,-1],[-2.9,1.4],[2.9,1.4],[0,-1.1]]){const px=x+tx*a+fx*c,pz=z+tz*a+fz*c;if(fits(px,pz))SETP.cone.add(px,heightAt(px,pz),pz,yaw);}}
    if(st.barrier){const px=x+fx*1.5,pz=z+fz*1.5;if(fits(px,pz))SETP.barrier.add(px,heightAt(px,pz),pz,yaw);if(P_CN[lead]>2){const qx=px+fz*1.9,qz=pz-fx*1.9;if(fits(qx,qz))SETP.barrier.add(qx,heightAt(qx,qz),qz,yaw);}}
    if(st.stall){const px=x+fx*0.95,pz=z+fz*0.95;if(fits(px,pz))SETP.stall.add(px,heightAt(px,pz),pz,yaw);}
    else if(st.cart&&!r.moving){const px=x+fx*0.9+fz*0.5,pz=z+fz*0.9-fx*0.5;if(fits(px,pz))SETP.cart.add(px,heightAt(px,pz),pz,yaw+PI/2);}
    if(st.ladder){const px=x+fx*0.3+fz*0.9,pz=z+fz*0.3-fx*0.9;if(fits(px,pz))SETP.ladder.add(px,gy,pz,yaw,0.2);}
    if(st.board){const px=x+fx*1.2-fz*1.1,pz=z+fz*1.2+fx*1.1;if(fits(px,pz)){const y=heightAt(px,pz);SETP.board.add(px,y,pz,yaw);boardFace(st.board,hu(P_SEED[lead]+77)).add(px,y,pz,yaw);}}
    if(st.box){const px=x-fz*0.7,pz=z+fx*0.7;if(fits(px,pz))SETP.box.add(px,heightAt(px,pz),pz,yaw+0.4);}}
  for(const k in SETP)SETP[k].end();}

// ---------------------------------------------------------------- doors: in and out of the buildings by a real door (2026-12-05, the owner: "also if humans are
//  leaving or entering buildings, we should make doors that they enter/exit"). The doors are world.js's own (DOORREG: every shop door, house door and
//  entrance it draws); a stretch of sidewalk with none within 22 m and a wall beside it gets a plain one on its facade (frame, leaf, handle: two instanced draws, the ones
//  near Miko). Someone whose day takes them inside walks to a door near them, it swings in, they step through into the dark and are put to sleep, it
//  shuts behind them; someone due in plain sight comes out of one (it opens, out they step, it shuts) instead of round a corner. One person a door at a
//  time (the next waits a beat beside it); a pool of 6 moving doors near the camera, laid over the drawn one while in use (2-3 draws each).
const DRS={list:[],g:new Map(),added:[],ready:false,uses:0,outs:0,ins:0,reg:0,fx:1e9,fz:1e9,fT:0};
const DON=()=>DRS.ready&&!S.noDoors;/* (S.noDoors: the old way, for comparing) */
const dKey=(x,z)=>(Math.floor(x/16)+4096)*8192+Math.floor(z/16)+4096;
function addDoor(d){d.user=null;d.U=null;d.free=0;DRS.list.push(d);const k=dKey(d.x,d.z);let a=DRS.g.get(k);if(!a)DRS.g.set(k,a=[]);a.push(d);}
function doorsNear(x,z,R,out){out.length=0;const gx=Math.floor(x/16),gz=Math.floor(z/16),n=Math.ceil(R/16);for(let a=gx-n;a<=gx+n;a++)for(let c=gz-n;c<=gz+n;c++){const L=DRS.g.get((a+4096)*8192+c+4096);if(L)for(const d of L)if(hyp(d.x-x,d.z-z)<R)out.push(d);}return out;}
const GLZ=/^(shop|boutique|resto|cafe|fast|bank|hotel|grocery)$/;
/* the doors: world.js's, then a plain one on the facade of any stretch of sidewalk without one near (never over a shop's glass; on a dressed front, on its face) */
async function buildDoors(){const W=await import('./world.js');const REG=W.DOORREG||[],A=W.AUDIT||{};
  for(const r of REG){if(!r||!Number.isFinite(r.x)||r.k==='stoop'||!inPlay(r.x,r.z))continue;if(doorsNear(r.x,r.z,0.6,_dn).some(q=>q.nx*r.nx+q.nz*r.nz>0.8))continue;addDoor({...r,h:clamp(r.h||2.3,1.9,3.2),w:clamp(r.w||1.1,0.8,2.4)});}DRS.reg=DRS.list.length;
  const FAC=A.FACADES||[],BAYS=A.SIGNS&&A.SIGNS.BAYS;if(!FAC.length)return;
  const FG=new Map();for(const F of FAC){if(!F||!(F.len>=3))continue;for(let u=0;u<=F.len;u+=8){const k=dKey(F.ax+F.tx*u,F.az+F.tz*u);let a=FG.get(k);if(!a)FG.set(k,a=[]);if(a[a.length-1]!==F)a.push(F);}}
  const glassAt=(x,z)=>{if(!BAYS)return false;const gx=Math.floor(x/8),gz=Math.floor(z/8);for(let a=gx-1;a<=gx+1;a++)for(let c=gz-1;c<=gz+1;c++)for(const b of BAYS.get(a*65536+c)||[]){if(hyp((b.x0+b.x1)/2-x,(b.z0+b.z1)/2-z)<hyp(b.x1-b.x0,b.z1-b.z0)/2+0.9)return true;}return false;};
  const _o=[0,0,0,0,0],PAL=[0x2a1a12,0x1f2a22,0x3a1a1a,0x1a1a22,0x4a1a1a,0x1a2a3a,0x2a2a2a];
  for(let i=0;i<ST.n;i++){await yieldIf();const r=ST.road[i];if(r.kind==='alley')continue;
    for(const sd of [-1,1])for(let s=ST.s0[i]+8;s<ST.s1[i]-4;s+=26){sidePt(r,s,sd*(r.w/2+(r.sw||3)*0.6),_o);const px=_o[0],pz=_o[1];if(!okAt(px,pz)||doorsNear(px,pz,22,_dn).length)continue;
      let best=null,bv=14;const gx=Math.floor(px/16),gz=Math.floor(pz/16);for(let a=gx-1;a<=gx+1;a++)for(let c=gz-1;c<=gz+1;c++)for(const F of FG.get((a+4096)*8192+c+4096)||[]){const dx=px-F.ax,dz=pz-F.az,v=dx*F.nx+dz*F.nz;if(v<0.8||v>=bv)continue;const u=dx*F.tx+dz*F.tz;if(u<1.4||u>F.len-1.4)continue;bv=v;best={F,u};}
      if(!best)continue;const F=best.F;let x=F.ax+F.tx*best.u,z=F.az+F.tz*best.u;{const HH=F.b&&F.b.city?(F.Hr>0?F.Hr:12):F.H;if(HH&&HH<3.2)continue;}/* (a city-model wall: its real eave) */if(maskAt(x-F.nx*0.7,z-F.nz*0.7)!==M.BLD||maskAt(x+F.nx*0.7,z+F.nz*0.7)===M.BLD)continue;/* (a real wall there: building behind, open ground before) */
      if(F._skin&&A.coverOff){const co=A.coverOff(x,z,(F.gy||heightAt(x,z))+1.2,F.nx,F.nz,1.2);if(co!==null){x+=F.nx*co;z+=F.nz*co;}}/* (a dressed front: on its face) */if(glassAt(x,z)||doorsNear(x,z,6,_dn).length)continue;
      const fx=x+F.nx*0.8,fz=z+F.nz*0.8;if(!okAt(fx,fz))continue;const d={x,z,nx:F.nx,nz:F.nz,w:1.1,h:2.3,y:heightAt(fx,fz),k:'house',col:PAL[hu(Math.round(x*7)^Math.round(z*13))%PAL.length],add:1};addDoor(d);DRS.added.push(d);}}
  DRS.ready=true;console.info(`[society] doors: ${DRS.reg} drawn, ${DRS.added.length} added`);}
const _dn=[];
/* the added doors' look: a stone casing, a step, a transom, a brass handle (one draw), the leaf in its own colour (one draw); refilled near Miko */
const DOORG=new THREE.Group();DOORG.name='societyDoors';scene.add(DOORG);
const DLM=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x0c0a08}),DLM2=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x0c0a08,side:THREE.DoubleSide});
const SDOOR=[bake([[BOX,M4(-0.6,1.19,0.07,0,0,0,0.14,2.38,0.14),0xb4ae9e],[BOX,M4(0.6,1.19,0.07,0,0,0,0.14,2.38,0.14),0xb4ae9e],[BOX,M4(0,2.75,0.08,0,0,0,1.38,0.14,0.16),0xb4ae9e],
    [BOX,M4(0,2.49,0.03,0,0,0,1.06,0.36,0.03),0x2a3038],[BOX,M4(0,2.32,0.05,0,0,0,1.1,0.05,0.06),0x3a3632],[BOX,M4(0,0.06,0.2,0,0,0,1.4,0.12,0.4),0x8a867e],
    [BOX,M4(0.38,1.0,0.1,0,0,0,0.04,0.16,0.05),0xc8a050],[BOX,M4(0,1.5,0.1,0,0,0,0.26,0.05,0.03),0xc8a050]]),
  bake([[BOX,M4(0,1.15,0.05,0,0,0,1.08,2.3,0.06),0xffffff],[BOX,M4(0,0.6,0.085,0,0,0,0.8,0.8,0.02),0xb0aaa4],[BOX,M4(0,1.6,0.085,0,0,0,0.8,0.8,0.02),0xb0aaa4]])];
const SDI=SDOOR.map((g,k)=>{const m=new THREE.InstancedMesh(g,DLM,400);m.count=0;m.frustumCulled=false;m.visible=false;m.userData.noFig=true;m.name='societyDoor'+k;m.setColorAt(0,new THREE.Color(1,1,1));DOORG.add(m);return m;});
const _dm=new THREE.Matrix4(),_dq=new THREE.Quaternion(),_dc=new THREE.Color(),_dy=new V3(0,1,0),_ds=new V3(1,1,1),_dp=new V3();
function fillDoors(mx,mz){let n=0;for(const d of DRS.added){if(n>=400)break;if(Math.abs(d.x-mx)>130||Math.abs(d.z-mz)>130)continue;_dq.setFromAxisAngle(_dy,Math.atan2(d.nx,d.nz));_dm.compose(_dp.set(d.x,d.y,d.z),_dq,_ds);
    for(const m of SDI)m.setMatrixAt(n,_dm);SDI[0].setColorAt(n,_dc.setHex(0xffffff));SDI[1].setColorAt(n,_dc.setHex(d.col));n++;}
  for(const m of SDI){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}DRS.fx=mx;DRS.fz=mz;}
/* the moving doors: a pool laid over a drawn door while someone goes through it: its casing, the dark beyond, the leaf (two for a wide one)
   swinging in (squeezed to 12 cm in front of the dark: the wall behind can't be opened, so the swing is drawn in its own shallow frame) */
const DU=[];const D_OPEN=1.4;
function mkUnit(){const g=new THREE.Group();g.visible=false;const fr=new THREE.Mesh(new THREE.BufferGeometry(),DLM);g.add(fr);const rc=document.createElement('canvas');rc.width=192;rc.height=320;const rt=new THREE.CanvasTexture(rc);rt.colorSpace=THREE.SRGBColorSpace;/* (2026-12-22: its own room, not a black hole: shopwindow.js paintHall) */const op=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x141210,map:rt}));op.userData.room=null;op.position.z=0.165;g.add(op);const sq=new THREE.Group();sq.position.z=0.31;sq.scale.z=0.12;g.add(sq);
  const L=[0,1].map(()=>{const h=new THREE.Group(),m=new THREE.Mesh(new THREE.BufferGeometry(),DLM2);h.add(m);sq.add(h);return {h,m};});g.traverse(o=>{o.userData.noFig=true;});DOORG.add(g);return {g,fr,op,L,d:null,a:0,v:0,want:0,idle:0};}
const dark=c=>{_dc.setHex(c).multiplyScalar(0.6);return _dc.getHex();};
function fitUnit(U,d){const w=d.w,h=d.h,two=w>1.4,col=d.col??0x3a2414,glz=GLZ.test(d.k),TR=glz?col:0xb4ae9e,lw=two?w/2:w;
  U.fr.geometry.dispose();U.fr.geometry=bake([[BOX,M4(-(w/2+0.05),(h+0.1)/2,0.16,0,0,0,0.1,h+0.1,0.32),TR],[BOX,M4(w/2+0.05,(h+0.1)/2,0.16,0,0,0,0.1,h+0.1,0.32),TR],
    [BOX,M4(0,h+0.05,0.16,0,0,0,w+0.2,0.1,0.32),TR],[BOX,M4(0,0.008,0.24,0,0,0,w,0.016,0.14),0x6a665e]]);
  /* the beyond, in front of the drawn door's pulls (0.17 m out): dark by day, the hall's light on at night */const hh=CLK.hold!==null?CLK.hold:CLK.h;U.op.scale.set(w+0.02,h+0.02,1);U.op.position.y=h/2;const rk=d.room?d.room[0]:'hall '+Math.round(d.x)+','+Math.round(d.z);if(U.op.userData.room!==rk){U.op.userData.room=rk;const t=(U.op.userData.m0||U.op.material).map;try{paintHall(t.image.getContext('2d'),192,320,rk,d.room&&d.room[1]);}catch(e){console.warn('[society] door room',e);}t.needsUpdate=true;}(U.op.userData.m0||U.op.material).color.setHex(hh<6.5||hh>18.5?(glz?0xe0b880:0xb89060):0x787470);
  U.L.forEach((L,k)=>{const on=k===0||two;L.h.visible=on;if(!on)return;const s=k?-1:1;L.h.position.set(s*-w/2,0,0);
    /* (a shop's leaf is a frame round its glass, the room seen through it: stiles, rails, a kick panel) */const Q=(x,y,w,t,c=col,z=-0.0225,dp=0.045)=>[BOX,M4(s*x,y,z,0,0,0,w,t,dp),c],P=glz?[Q(0.05,h/2,0.09,h-0.01),Q(lw-0.055,h/2,0.1,h-0.01),Q(lw/2,h-0.075,lw-0.18,0.14),Q(lw/2,h*0.12,lw-0.18,h*0.24),Q(lw/2,h*0.12,lw-0.3,h*0.15,dark(col),0.008,0.012),Q(lw/2,1.02,lw-0.18,0.07),Q(lw/2,h*0.75,0.03,h*0.46)]:[[BOX,M4(s*lw/2,h/2,-0.0225,0,0,0,lw-0.01,h-0.01,0.045),col]];
    if(glz)P.push([BOX,M4(s*(lw-0.1),1.0,0.01,0,0,0,0.035,0.3,0.03),0xb8bcc0],[BOX,M4(s*(lw-0.1),1.0,-0.055,0,0,0,0.035,0.3,0.03),0xb8bcc0]);
    else P.push([BOX,M4(s*lw/2,h*0.26,0.018,0,0,0,lw-0.26,h*0.3,0.012),dark(col)],[BOX,M4(s*lw/2,h*0.7,0.018,0,0,0,lw-0.26,h*0.4,0.012),dark(col)],[BOX,M4(s*(lw-0.09),1.0,0.015,0,0,0,0.11,0.025,0.03),0xc8a050],[BOX,M4(s*(lw-0.09),1.0,-0.06,0,0,0,0.11,0.025,0.03),0xc8a050]);
    L.m.geometry.dispose();L.m.geometry=bake(P);});
  U.op.visible=!d.thru;U.g.position.set(d.x,d.y,d.z);U.g.rotation.y=Math.atan2(d.nx,d.nz);U.g.updateMatrixWorld(true);U.g.visible=true;}
/* a moving door for this one: the one already on it, else a free one (none farther than 80 m from the camera: nobody would see it move) */
function unitFor(d){if(d.U)return d.U;if(hyp(d.x-camera.position.x,d.z-camera.position.z)>80)return null;let U=DU.find(u=>!u.d);if(!U){if(DU.length>=6)return null;U=mkUnit();DU.push(U);}
  U.d=d;d.U=U;U.a=0;U.v=0;U.want=0;U.idle=0;fitUnit(U,d);return U;}
function doorsTick(dt){for(const U of DU){if(!U.d)continue;const k=U.want?30:26;U.v+=(k*(U.want*D_OPEN-U.a)-2*Math.sqrt(k)*0.95*U.v)*Math.min(dt,0.05);U.a+=U.v*Math.min(dt,0.05);if(U.a<0){U.a=0;U.v=Math.max(0,U.v)*-0.2;}
    U.L[0].h.rotation.y=U.a;U.L[1].h.rotation.y=-U.a;if(ROOMDOOR.fn)ROOMDOOR.fn(U);
    if(!U.want&&U.a<0.01&&Math.abs(U.v)<0.05){if((U.idle+=dt)>0.3){if(ROOMDOOR.off)ROOMDOOR.off(U);U.g.visible=false;U.d.U=null;U.d=null;}}else U.idle=0;}
  if(S.noDoors){for(const m of SDI)m.visible=false;DRS.fx=1e9;return;}
  const mx=dog.pos.x,mz=dog.pos.z;if(DRS.added.length&&((DRS.fT-=dt)<=0)){DRS.fT=0.5;if(hyp(mx-DRS.fx,mz-DRS.fz)>12)fillDoors(mx,mz);}}
/* a door for i at (x,z): on its street side, within R, a clear walk to its step; the nearest few, one picked by their own hash (people spread over them) */
function pickDoor(i,x,z,R,out){doorsNear(x,z,R,_dn);const C=[];for(const d of _dn){if(d.k==='stoop')continue;const v=(x-d.x)*d.nx+(z-d.z)*d.nz;if(v<0.3)continue;if(out&&(d.user||d.free>TT))continue;
    const sx=d.x+d.nx*0.75,sz=d.z+d.nz*0.75;if(npcBody(sx,sz))continue;const L=hyp(sx-x,sz-z);let ok=true;for(let t=1.2;t<L-0.4&&ok;t+=1.2){const f=t/L;if(npcBody(x+(sx-x)*f,z+(sz-z)*f))ok=false;}if(!ok)continue;
    C.push([L+(d.user?6:0)+(d.free>TT?3:0),d]);}
  if(!C.length)return null;C.sort((a,b)=>a[0]-b[0]);return C[hu(P_SEED[i]+(out?7:0))%Math.min(3,C.length)][1];}
function doorIn(o){const d=pickDoor(o.i,o.x,o.z,30,false);if(!d){o.noDoor=true;return false;}o.dr={d,ph:'go',t:0};o.leaving=false;return true;}
function freeDoor(o){const D=o.dr;if(!D)return;const d=D.d;if(d.user===o){d.user=null;d.free=TT+0.8;if(d.U)d.U.want=0;}o.dr=null;}
/* the walk in, the wait, the step through; the walk out: the frame for someone at a door (true: handled) */
function doorStep(o,dt,st){const D=o.dr,d=D.d,b=o.b,i=o.i;D.t+=dt;
  if(!D.out&&st!==OFF&&!D.test){freeDoor(o);return false;}/* (their day changed its mind) */
  const sx=d.x+d.nx*0.75,sz=d.z+d.nz*0.75;let tx=o.x,tz=o.z,yaw=null,show=true,slow=1;
  if(D.ph==='go'){tx=sx;tz=sz;if(D.t>30){freeDoor(o);o.noDoor=true;return false;}
    if(hyp(sx-o.x,sz-o.z)<0.3){if(d.user&&d.user!==o){tx=sx+d.nz*0.9+d.nx*0.3;tz=sz-d.nx*0.9+d.nz*0.3;yaw=Math.atan2(-d.nx,-d.nz);}/* (taken: a beat beside it) */
      else if(!o.vis&&!D.test){sleep(o);DRS.ins++;return true;}/* (nobody sees: in) */
      else{d.user=o;const U=unitFor(d);if(U){U.want=1;D.ph='open';D.t=0;DRS.uses++;}else{yaw=Math.atan2(-d.nx,-d.nz);}}}}
  if(D.ph==='open'){tx=sx;tz=sz;yaw=Math.atan2(-d.nx,-d.nz);if(D.t>0.55){D.ph='in';D.t=0;}}
  else if(D.ph==='in'){tx=d.x-d.nx*1.2;tz=d.z-d.nz*1.2;slow=0.8;if((o.x-d.x)*d.nx+(o.z-d.z)*d.nz<-0.45||D.t>4){sleep(o);DRS.ins++;return true;}}
  else if(D.ph==='out0'){o.x=d.x-d.nx*0.7;o.z=d.z-d.nz*0.7;o.yaw=Math.atan2(d.nx,d.nz);show=false;if(D.t>0.5){D.ph='out';D.t=0;}}
  else if(D.ph==='out'){tx=d.x+d.nx*1.3;tz=d.z+d.nz*1.3;slow=0.85;if((o.x-d.x)*d.nx+(o.z-d.z)*d.nz>1.0||D.t>5){freeDoor(o);DRS.outs++;}}
  const dx=tx-o.x,dz=tz-o.z,dd=hyp(dx,dz);let mv=0;
  if(show&&dd>0.04){const sp=Math.min(dd/dt,P_SPD[i]*1.08*slow),s=sp*dt;o.x+=dx/dd*s;o.z+=dz/dd*s;mv=sp;}
  o.moving=mv>0.2;const wy=o.moving?Math.atan2(dx,dz):yaw!==null?yaw:o.yaw;o.yaw+=angDiff(o.yaw,wy)*Math.min(1,dt*(o.moving?6:4));
  const clip=o.moving?b.v('walk'):b.v('idle');b.play(flatHas(b,clip)||!FLAT?clip:o.moving?'walk':'idle',dt,o.moving?mv/stride(b):1);o.clip=clip;
  const y=heightAt(o.x,o.z),cd=hyp(o.x-camera.position.x,y-camera.position.y,o.z-camera.position.z);
  if(!show||cd<0.45||!flatDoor(b,o.dr?d:null,o.x,o.z,!!d.U))b.hide();else b.show(o.x,y,o.z,o.yaw,cd);
  if(hasDog(i)){if(show)dogWalk(o,dt);else if(o.dogB)o.dogB.hide();}
  return true;}
SOC.doors=()=>({drawn:DRS.reg,added:DRS.added.length,moving:DU.filter(u=>u.d).length,pool:DU.length,uses:DRS.uses,ins:DRS.ins,outs:DRS.outs,at:[...AW.values()].filter(o=>o.dr).map(o=>[o.i,o.dr.ph,+o.dr.d.x.toFixed(1),+o.dr.d.z.toFixed(1)])});
SOC.DRS=DRS;SOC.DU=DU;SOC.unitFor=unitFor;/* (2026-12-21, the owner: "make each storefront alive, loud and exciting": shoplife.js's customers open the same doors) */
/* (tests) send someone awake in by door d; bring someone out of it */
SOC.goIn=(i,d)=>{const o=AW.get(i);if(!o)return false;if(o.dr)freeDoor(o);o.dr={d,ph:'go',t:0,test:1};return true;};
SOC.comeOut=(i,d)=>{if(AW.has(i))sleep(AW.get(i));where(i,_w);const U=unitFor(d);if(!U)return false;const o=wake(i,d.x-d.nx*0.7,d.z-d.nz*0.7,Math.atan2(d.nx,d.nz),{..._w,vis:true,d:0,sc:0});d.user=o;U.want=1;o.dr={d,ph:'out0',t:0,out:true};return true;};

// ---------------------------------------------------------------- each awake person, each frame
const stride=b=>{const K=PEOPLE.kits[b.kit];return (K&&K.stride)||1.3;};
const _x={st:0,x:0,z:0,yaw:0,clip:'idle',mv:0,a:null};
/* (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") a walker's small stops: now and then (half as often on
   the low tier) a few seconds at a shop window (their side's fronts within 3 m), the phone, the time, the fronts above, a yawn; a carried
   thing eaten or set down a moment; and someone they know coming the other way: both stop, a wave or a hand out, then a few words (npclife's
   pairs take the talk on from there). Beats in the clips every garment has (chars2d.js FASH) */
const BEATS=['browse','idlePhone','watch','lookUp','browse','idlePhone','watch','yawn'];
function beat(o,i,dt){if(o.bt>0){o.bt-=dt;return;}const sd=P_SEED[i];if(o.bw===undefined)o.bw=4+hf(sd,(o.born|0)+811)*30;o.bw-=dt;if(o.bw>0)return;
  const k=o.bk=(o.bk||0)+1;o.bw=(Q.low?80:38)+hf(sd,k*7+800)*(Q.low?120:60);o.hiT=0;
  if(o.vis===false&&o.d>60)return;
  for(const q of AW.values()){if(q===o||q.st!==WALK||!q.moving||q.bt>0||q.chat>0||!q.dressed)continue;const dx=q.x-o.x,dz=q.z-o.z,d=hyp(dx,dz);if(d>3.2||d<0.6)continue;
    const lo=Math.min(i,q.i),hi=Math.max(i,q.i);if(hf(lo*7919+hi,830)>0.22)continue;/* (they know each other) */
    const t=3.5+hf(lo+hi,831)*4,yo=Math.atan2(dx,dz);for(const [a,y,c] of [[o,yo,'wave'],[q,yo+PI,hf(hi,832)<0.5&&flatHas(q.b,'greet')?'greet':'wave']]){a.bt=t;a.by=y;a.bc='talk2';a.hiT=1.6;a.hiC=c;a.bw=Math.max(a.bw||0,40);}
    SOC.greets=(SOC.greets||0)+1;return;}
  if(hf(sd,k*7+801)<0.4)return;
  let c=o.carry&&o.carry!=='stroller'?CARRY[o.carry][1]:BEATS[hu(sd*7+k)%BEATS.length];
  if(c==='browse'&&!(_x.fe<3))c='look';if(c==='look')c=hf(sd,k*7+803)<0.5?'watch':'idlePhone';if(o.carry==='stroller')c='cartIdle';
  o.bc=c;o.bt=c==='browse'?4+hf(sd,k*7+802)*6:2.6+hf(sd,k*7+802)*3;o.by=c==='browse'?_x.fy:o.yaw;SOC.beats=(SOC.beats||0)+1;}
function upd(o,dt){const i=o.i,b=o.b,r=D.roles[P_ROLE[i]];if(!b.ready){b.hide();return;}
  if(!o.dressed&&FLAT){if(!FKITS[b.kit])return;const clips=[...new Set(r.acts.map(a=>clipFor(a.clip)).concat(['walk','idle','talk2','look','cartPush','cartIdle'],o.carry?CARRY[o.carry]:[]))];if(!flatLook(b,{noB:true,clips}))return;dress(b,r,P_SEED[i]);o.dressed=true;}
  where(i,_x);o.st=_x.st;
  /* going in (their day says inside): by a door near them; coming out: through the one they woke behind (doors) */
  if(_x.st!==OFF)o.noDoor=false;
  if(o.dr||(_x.st===OFF&&!o.evict&&!o.noDoor&&DON()&&doorIn(o))){if(doorStep(o,dt,_x.st))return;}
  let tx=_x.x,tz=_x.z,tyaw=_x.yaw,clip=_x.clip;
  if(_x.st===OFF||o.evict){/* their day says they're gone (or the cap needs them elsewhere): off down the street, out of sight, then to sleep */if(!o.leaving){o.leaving=true;o.lyaw=o.yaw;if(o.vis){const a=Math.atan2(o.x-camera.position.x,o.z-camera.position.z);camera.getWorldDirection(_v);o.lyaw=a+(angDiff(Math.atan2(_v.x,_v.z),a)<0?-0.7:0.7);}}/* (seen: away from the camera and out by the nearer side of the picture, not back past it) */const fx=Math.sin(o.lyaw),fz=Math.cos(o.lyaw);tx=o.x+fx*3;tz=o.z+fz*3;if(npcBody(tx,tz)){o.lyaw+=PI*0.6;}clip='walk';tyaw=o.lyaw;
    if(!SOC.legacy){/* (2026-12-21) along their street, the way nearer the camera's away, on its sidewalk: they struck off across the road and through the fronts before */
      const rd=ST.road[P_ST[i]];projRoad(rd,o.x,o.z,_pr);if(o.ldir===undefined){const p=roadAt(rd,_pr[0]);o.ldir=(fx*p.tx+fz*p.tz)>=0?1:-1;}
      let s2=_pr[0]+o.ldir*3;if(s2<0.5||s2>rd.L-0.5){o.ldir=-o.ldir;s2=_pr[0]+o.ldir*3;}sidePt(rd,clamp(s2,0,rd.L),_pr[1],_sp);tx=_sp[0];tz=_sp[1];tyaw=Math.atan2(tx-o.x,tz-o.z);}}
  else{o.leaving=false;o.ldir=undefined;}
  /* performers' audience: a stroller near a player stops to watch a while */
  if(_x.st===WALK&&AUD.length){const k=Math.floor(gT/150),sd=P_SEED[i];if(hf(sd,k+300)<0.45)for(const p of AUD){const d=hyp(p.x-o.x,p.z-o.z);if(d<22&&d>1){const ang=p.yaw+(hf(sd,k+301)-0.5)*1.9,rr=2.3+hf(sd,k+302)*1.4;const ax=p.x+Math.sin(ang)*rr,az=p.z+Math.cos(ang)*rr;
      if(okAt(ax,az)){tx=ax;tz=az;tyaw=Math.atan2(p.x-ax,p.z-az);clip=hf(sd,k+303)<0.4?'clap':'idle';_x.mv=0;}break;}}}
  /* talking with Miko (npclife.js set b.rT): they stop where they are and turn to her (LIFE.fn does the turning and the gesture) */
  if(b.rT>0){tx=o.x;tz=o.z;clip=clip==='walk'||clip==='cartPush'?'idle':clip;if(!/^(idle|idle2|look|talk|talk2|nod|tilt|armsX|hips|leanW|sip|idlePhone)$/.test(clip))clip='idle';tyaw=o.yaw;}
  if(o.chat>0){o.chat-=dt;tx=o.x;tz=o.z;clip='talk2';if(o.chatYaw!==undefined)tyaw=o.chatYaw;}
  if(!SOC.legacy&&o.dressed){if(_x.st===WALK&&!o.leaving&&!(o.chat>0)&&!(b.rT>0)&&clip==='walk'&&!hasDog(i))beat(o,i,dt);else o.bt=0;
    if(o.bt>0){tx=o.x;tz=o.z;tyaw=o.by;clip=o.hiT>0?(o.hiT-=dt,o.hiC):o.bc;}}
  /* (2026-12-12) round whoever is in the way: a walker steps aside a shoulder's width (an offset on their point that eases back once
     past), never through them; two standing on one spot step apart; the seated stay put */
  {const ek=Math.exp(-dt*0.9);o.ax=(o.ax||0)*ek;o.az=(o.az||0)*ek;if(!(o.chat>0)&&!(b.rT>0)&&b.slot>=0&&!/^sit/.test(o.clip||'')){const hx=Math.sin(o.yaw),hz=Math.cos(o.yaw),mv=o.moving;
    const lx=o.x+(mv?hx*0.7:0),lz=o.z+(mv?hz*0.7:0),push=(qx,qz,R,K)=>{let ax=lx-qx,az=lz-qz,qd=hyp(ax,az);if(qd>R)return;if(qd<1e-3){const a=i*2.399;ax=Math.sin(a)*1e-3;az=Math.cos(a)*1e-3;qd=1e-3;}const k=(R-qd)*K*dt,sd=mv?(ax*hz-az*hx>0?1:-1):0;o.ax+=(ax/qd*(mv?0.4:1)+hz*sd)*k;o.az+=(az/qd*(mv?0.4:1)-hx*sd)*k;};
    const gx=Math.floor(o.x/2),gz=Math.floor(o.z/2);for(let ga=-1;ga<=1;ga++)for(let gc=-1;gc<=1;gc++){const GL=NEARG.get((gx+ga)*65536+gz+gc);if(GL)for(let gi=0;gi<GL.length;gi++){const q=GL[gi];if(q===b||Math.abs(q.px-o.x)>1.8||Math.abs(q.pz-o.z)>1.8)continue;if(mv)push(q.px,q.pz,1.0,/^(walk|run)/.test(q.c)?4:7);else push(q.px,q.pz,0.55,4);}}/* (anyone drawn: the town's own, the square's crowds, the seated) */
    if(mv)for(const c of caleches)if(c.vis){push(c.hp.x,c.hp.z,1.6,4);push(c.cp.x,c.cp.z,1.7,4);}/* (and round a calèche) */
    const al=hyp(o.ax,o.az),am=1.6;if(al>am){o.ax*=am/al;o.az*=am/al;}}
    if(o.ax||o.az){tx+=o.ax;tz+=o.az;if(npcBody(tx,tz)){tx-=o.ax;tz-=o.az;o.ax*=0.5;o.az*=0.5;}}}
  /* follow the schedule's point: walk there (no teleports), a long way off and out of view: put there */
  const dx=tx-o.x,dz=tz-o.z,d=hyp(dx,dz);let mv=0;
  if(d>25&&!o.vis&&!inView(o.x,heightAt(o.x,o.z),o.z)&&!inView(tx,heightAt(tx,tz),tz)&&(SOC.legacy||!npcBody(tx,tz))){o.x=tx;o.z=tz;}/* (put there only unseen at both ends, now: vis is the last stream's, and the camera turns between) */
  else if(d>0.04){const sp=Math.min(d/dt,(P_SPD[i]*(_x.runK||1)*(d>3?1.5:1.08))),st=sp*dt;let nx=o.x+dx/d*st,nz=o.z+dz/d*st;
    if(npcBody(nx,nz)&&!npcBody(o.x,o.z)){/* (a wall: slide along it, or wait) */if(!npcBody(nx,o.z))nz=o.z;else if(!npcBody(o.x,nz))nx=o.x;else{nx=o.x;nz=o.z;o.stuck=(o.stuck||0)+dt;if(o.stuck>3&&!o.vis&&(SOC.legacy||!npcBody(tx,tz))){nx=tx;nz=tz;o.stuck=0;}}}
    mv=hyp(nx-o.x,nz-o.z)/Math.max(dt,1e-3);o.x=nx;o.z=nz;}
  o.moving=mv>0.2;
  const wantYaw=o.moving?Math.atan2(dx,dz):tyaw;o.yaw+=angDiff(o.yaw,wantYaw)*Math.min(1,dt*(o.moving?5:3));
  if(o.moving){clip=clip==='cartPush'||clip==='cartIdle'?'cartPush':clip==='run'?'run':(clip==='walkTray'?'walkTray':b.v('walk'));if(o.glT>0&&clip==='walk')clip='walkLook';}
  else if(clip==='walk')clip=b.v('idle');else if(clip==='cartPush')clip='cartIdle';
  if(o.carry&&o.st!==WORK){const C=CARRY[o.carry];if(o.moving&&/^walk/.test(clip))clip=C[0];else if(!o.moving&&/^idle/.test(clip))clip=C[1];}/* (2026-12-21) */
  if(!flatHas(b,clip)&&FLAT&&o.dressed)clip=o.moving?'walk':'idle';
  o.glT=(o.glT||0)-dt;if(o.glT<-R2(i,TT))o.glT=1.6;
  const rate=o.moving?mv/stride(b):1;b.play(clip,dt,rate);o.clip=clip;
  const y=heightAt(o.x,o.z),cd=hyp(o.x-camera.position.x,y-camera.position.y,o.z-camera.position.z);
  if(cd<0.45){b.hide();return;}/* (never the camera inside someone) */
  b.show(o.x,y,o.z,o.yaw,cd);
  if(o.carry==='stroller'&&(clip==='cartPush'||clip==='cartIdle')){const fx=Math.sin(o.yaw),fz=Math.cos(o.yaw),px=o.x+fx*0.98,pz=o.z+fz*0.98;STROLLER.add(px,heightAt(px,pz),pz,o.yaw,0,0,1,STROLLC[P_SEED[i]%STROLLC.length]);}
  if(hasDog(i)&&o.st!==WORK)dogWalk(o,dt);else if(o.dogB){o.dogB.hide();b.leash=null;if(b.prop==='leash')b.prop=o.prop0??null;}}/* (no dog on the job) */
const R2=(i,t)=>6+hf(i,Math.floor(t/9))*20;
/* the quirk "walks a dog": a shiba on a lead, a little ahead */
const hasDog=i=>{for(const qi of [P_Q0[i],P_Q1[i]])if(qi>=0){const Qk=D.quirks[qi];if(Qk.dog||(Qk.slot==='dog'?/walkLeash|pullDog/.test(Qk.clip||'')||Qk.prop==='leash':/dog/i.test(Qk.id)&&!Qk.slot))return true;}return false;};
function dogWalk(o,dt){const b=o.b;if(!o.dogB){const R=seeded(P_SEED[o.i]*41+9),c=[[0xc0743a,0xf0e6d8],[0x2a2420,0xc89a6a],[0xe0d2b8,0xf4eee4],[0x8a5a34,0xe8dccb]][Math.floor(R()*4)];
    o.dogB=new Body(R,{kit:'shiba',scarf:false,s:0.85+R()*0.25,look:{a:[0,0,c[0]],b:[c[1],0,0]}});o.dx=o.x;o.dz=o.z;o.dy=o.yaw;}
  if(b.prop!=='leash'){o.prop0=b.prop;b.prop='leash';}
  const D2=o.dogB;if(!D2.ready){D2.hide();return;}const fx=Math.sin(o.yaw),fz=Math.cos(o.yaw),tx=o.x+fx*1.2+fz*0.4,tz=o.z+fz*1.2-fx*0.4,ddx=tx-o.dx,ddz=tz-o.dz,d=hyp(ddx,ddz);
  if(d>6){o.dx=tx;o.dz=tz;}else if(d>0.05){const st=Math.min(d,Math.max(0.6,d*3)*dt);o.dx+=ddx/d*st;o.dz+=ddz/d*st;o.dy+=angDiff(o.dy,Math.atan2(ddx,ddz))*Math.min(1,dt*6);}
  const mv=d>0.05?Math.max(0.6,d*3):0,K=PEOPLE.kits.shiba;D2.play(mv>0.2?'walk':'sniff',dt,mv>0.2?mv/((K&&K.stride)||1.3):1);
  if(D2.show(o.dx,heightAt(o.dx,o.dz),o.dz,o.dy,hyp(o.dx-camera.position.x,o.dz-camera.position.z)))b.leash=D2;else b.leash=null;}

// ---------------------------------------------------------------- talk: their lines (no repeats), crews among themselves
const HEARD=new Map();/* line → when it was last said in town (TT) */const MINE=new Map();/* person → their last few lines */const MET=new Set();
const hourKey=h=>h>=5&&h<7?'dawn':h>=7&&h<11?'morning':h>=11&&h<14?'noon':h>=14&&h<17?'afternoon':h>=17&&h<21?'evening':'night';
const season=()=>S.weather==='snow'||VIBE.wx==='snow'||VIBE.wx==='winter'?'winter':VIBE.wx==='summer'?'summer':'fall';
function wxKeys(){const w=S.weather||'clear',h=CLK.hold!==null?CLK.hold:CLK.h,K=[];if(w==='rain'||w==='shower'||w==='storm')K.push('rain');if(w==='snow')K.push('snow');if(w==='fog'||w==='mist'||S.fogN>0.5)K.push('fog');if(w==='wind'||w==='storm')K.push('wind');if(season()==='winter')K.push('cold');
  if(w==='clear'&&h>9&&h<18){K.push('sun');if(season()==='summer'&&h>11&&h<17)K.push('hot');}return K;}
const arr=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):[];
function flatLines(o,out=[]){if(typeof o==='string')out.push(o);else if(Array.isArray(o))for(const x of o){if(typeof x==='string')out.push(x);}else if(o&&typeof o==='object')for(const k in o)if(k!=='between')flatLines(o[k],out);return out;}
function pickLine(i,pool){const mine=MINE.get(i)||[];let best=null,bt=Infinity;for(const t of pool){if(mine.includes(t)&&pool.length>mine.length)continue;const w=HEARD.get(t);const age=w===undefined?-1e9:w;
    if(age<bt-1e-6){bt=age;best=[t];}else if(Math.abs(age-bt)<1e-6)best.push(t);}
  if(!best)return null;const t=best[Math.floor(Math.random()*best.length)];HEARD.set(t,TT);mine.push(t);if(mine.length>8)mine.shift();MINE.set(i,mine);if(HEARD.size>6000){const old=[...HEARD.entries()].sort((a,b)=>a[1]-b[1]).slice(0,1500);for(const [k] of old)HEARD.delete(k);}return t;}
const fill2=(t,i)=>t.replace(/\{name\}/g,nameOf(P_SEED[i]).split(' ')[0]).replace(/\{street\}/g,ST.name[P_ST[i]]||'the street').replace(/\{dog\}/g,'little one');
LIFE.who=b=>b.soc&&N?D.roles[P_ROLE[b.soc.i]]:null;LIFE.sea=()=>WXN.sea;/* (poems.js: their trade, and the season) */
LIFE.line=(b,bump)=>{if(!b.soc||!N)return null;const i=b.soc.i,r=D.roles[P_ROLE[i]],L=D.lines,RL=L[r.lk]||L[r.id]||L[r.group]||{},AN=L.any||L.all||L.common||{};
  const ctx=[];const add=(w,...ps)=>{const p=[];for(const x of ps)p.push(...arr(x));if(p.length)ctx.push({w,p});};
  if(bump){add(5,RL.bump,AN.bump);}
  else{const o=AW.get(i),working=o&&o.st===WORK,h=CLK.hold!==null?CLK.hold:CLK.h,hk=hourKey(h),kind=KINDS[P_KIND[i]];
    if(!MET.has(i)){add(3,RL.greet);add(1,AN.greet);}
    if(working)add(3.5,RL.work);
    add(1.2,RL.hour&&RL.hour[hk]);add(0.5,AN.hour&&AN.hour[hk]);
    for(const k of wxKeys()){add(1.3,RL.weather&&RL.weather[k]);add(0.6,AN.weather&&AN.weather[k]);}
    add(1,RL.place&&RL.place[kind]);add(0.5,AN.place&&AN.place[kind]);add(0.7,RL.place&&RL.place[zoneAt(b.px||0,b.pz||0)]);
    add(1,RL.dog);add(0.6,AN.dog);
    {const se=WXN.sea==='fall'&&CLK.day%4===1?'spring':WXN.sea,d=dow();add(0.8,RL.season&&RL.season[se]);add(0.4,AN.season&&AN.season[se]);/* (lines.js season and day keys) */
      const dk=[d<5?'weekday':'weekend'];if(d===0)dk.push('monday');if(d===4)dk.push('friday');for(const k of dk){add(0.6,RL.day&&RL.day[k]);add(0.3,AN.day&&AN.day[k]);}}
    for(const qi of [P_Q0[i],P_Q1[i]])if(qi>=0){const id=D.quirks[qi].id;add(1.6,RL.quirk&&RL.quirk[id],AN.quirk&&AN.quirk[id]);add(1,D.quirks[qi].lines,D.quirks[qi].line&&L[D.quirks[qi].line]);}
    if(!ctx.length){const all=flatLines(RL);if(all.length)ctx.push({w:1,p:all});else{const an=flatLines(AN);if(an.length)ctx.push({w:1,p:an});}}}
  MET.add(i);if(!ctx.length)return null;const c=pickW(ctx,Math.random());const t=pickLine(i,c.p);SOC.said++;return t?fill2(t,i):null;};
/* crews among themselves: two of a crew, near Miko, one line each in turn (their "between" pairs) */
const PROX=new WeakMap(),OURS=new WeakSet();const proxy=b=>{let p=PROX.get(b);if(!p){p={pos:new V3(),h:1,lookT:0,body:b};PROX.set(b,p);OURS.add(p);}b.isBody2=true;p.pos.set(b.px,b.py,b.pz);return p;};
let chatT=8;const CHAT=[];
function crewTalk(dt){chatT-=dt;
  if(CHAT.length){const c=CHAT[0];c.t-=dt;if(c.t<=0){if(talk.length&&!OURS.has(talk[0].p)){if(c.t<-20)CHAT.length=0;return;}/* (Miko's own talk comes first) */CHAT.shift();talk.length=0;if(c.o.b.slot>=0&&AW.has(c.o.i)){sayP(proxy(c.o.b),c.txt);c.o.chat=Math.min(6,2.5+c.txt.length*0.05);if(c.to)c.o.chatYaw=Math.atan2(c.to.x-c.o.x,c.to.z-c.o.z);if(CHAT[0])CHAT[0].t=Math.max(CHAT[0].t,Math.min(9,3+c.txt.length*0.06));}}return;}
  if(chatT>0||talk.length)return;chatT=18+Math.random()*20;
  const L=D.lines;const pairs=[];for(const o of AW.values()){if(o.d>16||o.st!==WORK)continue;const i=o.i,r=D.roles[P_ROLE[i]];const RL=L[r.lk]||L[r.id]||{};const bt=RL.between;if(!Array.isArray(bt)||!bt.length)continue;
    let mate=null;for(const q of AW.values())if(q!==o&&q.st===WORK&&P_ROLE[q.i]===P_ROLE[i]&&hyp(q.x-o.x,q.z-o.z)<6){mate=q;break;}
    if(!mate){for(const q of AW.values())if(q!==o&&q.st===WORK&&hyp(q.x-o.x,q.z-o.z)<5&&(r.inter.includes(D.roles[P_ROLE[q.i]].id))){mate=q;break;}}if(mate)pairs.push([o,mate,bt,bt.filter(e=>Array.isArray(e)&&!heard(e.join(' ')))]);}
  if(!pairs.length)return;const fr=pairs.filter(p=>p[3].length);if(!fr.length&&Math.random()<0.7)return;const [a,m,bt,nw]=(fr.length?fr:pairs)[Math.floor(Math.random()*(fr.length||pairs.length))];const L2=nw.length?nw:bt,ex=L2[Math.floor(Math.random()*L2.length)];if(!Array.isArray(ex))return;note(ex.join(' '));/* (2026-12-28, the owner: "i want it to basically never repeat what someone is saying": the exchanges she hasn't heard first, kept across visits by talk/memory.js) */
  ex.slice(0,5).forEach((txt,k)=>{if(typeof txt==='string')CHAT.push({o:k%2?m:a,to:k%2?a:m,txt,t:k?0:0.1});});}

// ---------------------------------------------------------------- the dev overlay (S.dev): counts, the rings, labels
let DEV=null,ringG=null;const LBL=[];
function devTick(){if(!S.dev){if(DEV)DEV.style.display='none';if(ringG)ringG.visible=false;for(const l of LBL)l.style.display='none';return;}
  if(!DEV){DEV=document.createElement('div');DEV.id='socdev';/* (2026-12-13, the owner: it sat over the dev panel; #dev is 300 px wide at left 16, so this sits just right of it) */DEV.style.cssText='position:fixed;left:332px;top:60px;z-index:60;background:rgba(239,235,226,0.92);color:#1f1d1a;font:11px Inter,system-ui,sans-serif;padding:8px 10px;max-width:250px;border:1px solid #1f1d1a;pointer-events:auto;line-height:1.45';
    DEV.innerHTML='<div id="socdevT"></div><label><input type="checkbox" id="socdevR"> rings</label> <label><input type="checkbox" id="socdevL"> labels</label>';document.body.appendChild(DEV);
    DEV.querySelector('#socdevR').onchange=e=>{SOC.rings=e.target.checked;};DEV.querySelector('#socdevL').onchange=e=>{SOC.labels=e.target.checked;};}
  DEV.style.display='block';DEV.querySelector('#socdevR').checked=SOC.rings;DEV.querySelector('#socdevL').checked=SOC.labels;
  const by={};for(const o of AW.values()){const r=D.roles[P_ROLE[o.i]];by[r.name]=(by[r.name]||0)+1;}const top=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,8);
  DEV.querySelector('#socdevT').innerHTML=`Society · ${SOC.src}<br>population ${SOC.pop} · out near ${SOC.onMap}<br>awake ${SOC.awake} / ${SOC.cap} · ${SOC.ms.toFixed(2)} ms<br>${SOC.roles} roles, ${SOC.rolesUsed||0} in town<br>`+top.map(([k,v])=>`${k} ${v}`).join('<br>');
  if(!ringG){ringG=new THREE.Group();for(const [r,c] of [[SOC.wakeR,0x2a9a4a],[SOC.sleepR,0xc83a2a]]){/* (a flat band 0.8 m wide: a 1 px line vanished under the looks) */
      const l=new THREE.Mesh(new THREE.RingGeometry(r-0.4,r+0.4,128),new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:0.85,side:THREE.DoubleSide}));l.rotation.x=-Math.PI/2;l.renderOrder=20;l.frustumCulled=false;ringG.add(l);}scene.add(ringG);ringG.traverse(q=>q.userData.noFig=true);}
  ringG.visible=SOC.rings;ringG.position.set(dog.pos.x,dog.pos.y+0.4,dog.pos.z);
  let n=0;if(SOC.labels){const w=innerWidth,h=innerHeight;for(const o of AW.values()){if(n>=40)break;_v.set(o.x,heightAt(o.x,o.z)+2.1,o.z).project(camera);if(_v.z>1||Math.abs(_v.x)>1||Math.abs(_v.y)>1)continue;
      let l=LBL[n];if(!l){l=document.createElement('div');l.style.cssText='position:fixed;z-index:59;font:10px Inter,system-ui,sans-serif;color:#1f1d1a;background:rgba(239,235,226,0.85);padding:1px 4px;pointer-events:none;transform:translate(-50%,-100%);white-space:nowrap';document.body.appendChild(l);LBL[n]=l;}
      const r=D.roles[P_ROLE[o.i]];l.textContent=`${nameOf(P_SEED[o.i])} · ${r.name} · ${['off','work','walk','out'][o.st]} ${o.d?o.d.toFixed(0):''}m${o.vis?' ·v':''}`;l.style.left=((_v.x+1)/2*w)+'px';l.style.top=((1-_v.y)/2*h)+'px';l.style.display='block';n++;}}
  for(let k=n;k<LBL.length;k++)LBL[k].style.display='none';}

// ---------------------------------------------------------------- the frame
const AUD=[];
let initState=0;
/* (2026-12-25, the owner: "minimum 60fps") everyone standing on screen, in squares of 2 m: a walker used to measure to every one of them, every frame (some 25 000 looks by the concert) */
const NEARG=new Map();
function nearGrid(){for(const L of NEARG.values())L.length=0;if(NEARG.size>3000)NEARG.clear();for(const q of SHOWN){const sp=SPECS[q.kit];if(!sp||!(sp.h>1.3)||sp.quad||!Number.isFinite(q.px+q.pz))continue;const k=Math.floor(q.px/2)*65536+Math.floor(q.pz/2);let L=NEARG.get(k);if(!L)NEARG.set(k,L=[]);L.push(q);}}
let LAGF=0;
function tick(dt,t){if(!SOC.on||!FLAT)return;const t0=performance.now();TT+=dt;
  if(initState===0){if(D.roles.length&&PED_ROADS.length&&BIZSIGNS.length&&PEOPLE.kits.man){initState=1;seedTown().then(()=>{SOC.ready=true;initState=2;}).catch(e=>{console.warn('[society] seeding failed',e);initState=-1;});}return;}
  if(initState!==2)return;wxNow();doorsTick(dt);
  gT=CLK.hold!==null?(CLK.day*24+CLK.hold)*60+TT:(CLK.day*24+CLK.h)*60;
  _pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);
  if(S.indoor){if(AW.size)for(const o of [...AW.values()])sleep(o);devTick();return;}/* (in the flat: the street sleeps) */
  if((stT-=dt)<=0){stT=0.25;stream();}
  if((crT-=dt)<=0){crT=4;crowdSig();}/* (Step 4 signals: every 4 s, how many are out round Miko and on which streets; the buskers at work say music) */
  AUD.length=0;for(const o of AW.values())if(o.st===WORK&&o.b.inst&&!o.moving)AUD.push({x:o.x,z:o.z,yaw:o.yaw});
  nearGrid();/* (2026-12-27, list 20) whoever nobody can see takes a step every 3rd frame, three times as long, and the far ones in view every 2nd: the same walk, a third of the work. S.noSocLag: off */
  {LAGF++;const L=!S.noSocLag,e=camera.matrixWorld.elements,fx=-e[8],fz=-e[10],cx=camera.position.x,cz=camera.position.z;
  for(const o of AW.values()){let k=1;if(L&&o.dressed&&!o.dr&&o.carry!=='stroller'&&!(o.b.rT>0)&&!(o.chat>0)){const dx=o.x-cx,dz=o.z-cz;if(dx*fx+dz*fz<-2)k=3;else if(dx*dx+dz*dz>3025)k=2;}
    o.lg=(o.lg||0)+dt;if(k>1&&(LAGF+o.i)%k)continue;upd(o,Math.min(o.lg,0.2));o.lg=0;}}
  drawSets();crewTalk(dt);devTick();
  SOC.ms=SOC.ms*0.95+(performance.now()-t0)*0.05;}
/* (2026-12-23, Step 4 signals) the crowd: everyone out (not home, not in the metro) within 200 m of Miko, by street, as a level 0..1 (120 out is a full
   street scene); and each busker playing at their spot (AUD) sends music */
function crowdSig(){const byS={};for(let k=0;k<CRW.length;k+=2){const n=CRW[k+1];if(!n)continue;const nm=ST.name[CRW[k]]||'?';byS[nm]=(byS[nm]||0)+n;}
  const mx=dog.pos.x,mz=dog.pos.z;sigEmit('crowd',{x:mx,z:mz,n:SOC.onMap,awake:SOC.awake,level:clamp(SOC.onMap/120,0,1),zone:zoneAt(mx,mz),streets:byS,range:200,src:'society'});
  for(const a of AUD)sigEmit('music',{x:a.x,z:a.z,loud:0.6,range:50,kind:'busker',src:'society busker'});}
people.push({update:tick});
/* (tests) the person behind a body; a person by index; where they are; everyone on a street */
SOC.who=i=>({i,name:nameOf(P_SEED[i]),role:D.roles[P_ROLE[i]].id,roleName:D.roles[P_ROLE[i]].name,group:D.roles[P_ROLE[i]].gname,street:ST.name[P_ST[i]],arch:(D.arch[P_ARCH[i]]||{}).id,
  hours:[P_WS[i]/10,P_WE[i]/10],quirks:[P_Q0[i],P_Q1[i]].filter(q=>q>=0).map(q=>D.quirks[q].id),seed:P_SEED[i],crew:P_CREW[i],now:{...where(i,{})}});
SOC.awakeList=()=>[...AW.values()].map(o=>({i:o.i,name:nameOf(P_SEED[o.i]),role:D.roles[P_ROLE[o.i]].id,st:o.st,d:+(o.d||0).toFixed(1),vis:o.vis,clip:o.clip,x:+o.x.toFixed(1),z:+o.z.toFixed(1),slot:o.b.slot}));
SOC.find=(roleId,x,z,R=400)=>{const out=[];for(let i=0;i<N;i++){if(D.roles[P_ROLE[i]].id!==roleId)continue;const d=hyp(P_X[i]-x,P_Z[i]-z);if(d<R)out.push([i,+d.toFixed(0),ST.name[P_ST[i]]]);}return out.sort((a,b)=>a[1]-b[1]).slice(0,20);};
SOC.spot=i=>[P_X[i],P_Z[i],P_YAW[i]];SOC.sleepAll=()=>{for(const o of [...AW.values()])sleep(o);fill=true;};SOC.D=D;SOC.ST=ST;SOC.AW=AW;SOC.where=i=>where(i,{});

// ---------------------------------------------------------------- the walls audit (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations")
/* what a point is: 'bld' in a building (the map's footprint cell, the city model's block, a big solid at body height), 'face' behind a dressed
   wall's face (a drawn front stands out past its footprint), 'water', 'road' on the carriageway off a crossing, 'touch' open ground with a wall
   within a shoulder (not inside), else '' (open ground) */
let XWG=null;
function onXw(x,z){if(!XWG){XWG=new Map();for(const q of AUDIT.xw?AUDIT.xw():[]){const k=(Math.floor(q[0]/16)+4096)*8192+Math.floor(q[1]/16)+4096;let a=XWG.get(k);if(!a)XWG.set(k,a=[]);a.push(q);}}
  const gx=Math.floor(x/16),gz=Math.floor(z/16);for(let a=gx-1;a<=gx+1;a++)for(let c=gz-1;c<=gz+1;c++)for(const q of XWG.get((a+4096)*8192+c+4096)||[]){const dx=x-q[0],dz=z-q[1],al=dx*q[4]+dz*q[5],ac=-dx*q[5]+dz*q[4];if(Math.abs(al)<2.3&&Math.abs(ac)<(q[3]||8)/2+0.6)return true;}return false;}
const FCACHE=new Map(),D8=[...Array(8)].map((_,k)=>[Math.sin(k*PI/4),Math.cos(k*PI/4)]);
export function behindFace(x,z){const k=Math.round(x*4)*1e6+Math.round(z*4);let v=FCACHE.get(k);if(v!==undefined)return v;v=0;
  if(AUDIT.coverAt){const y=heightAt(x,z)+1;for(const [nx,nz] of D8){for(const e of AUDIT.coverAt(x,z,y,nx,nz,1.2))if(e.o>0.03){v=1;break;}if(v)break;}}
  if(FCACHE.size>4e5)FCACHE.clear();FCACHE.set(k,v);return v;}
export function spotKind(x,z){const m=maskAt(x,z);if(m===M.BLD)return 'bld';if(m===M.WATER||m===M.TRENCH)return npcWall(x,z)?'water':'';if(npcWall(x,z))return 'bld';
  if(behindFace(x,z))return 'face';if(m===M.ROAD&&!onXw(x,z))return 'road';if(solidAt(x,z,heightAt(x,z)+0.6,0.05))return 'prop';return npcBody(x,z)?'touch':'';}
SOC.spotKind=spotKind;
/* (tests) the schedule audit: everyone whose street is within R of (x, z), where their day puts them every `step` s of the game clock from hour h
   for `hours` game hours (a game hour is a minute: a walker covers some 70 m of it), counted by what they stand in and their state (work,
   walk, out; ~ between two places); the works' crews on the kerb don't count as on the road. In slices; the result also in SOC.auditR */
SOC.audit=async(o={})=>{const cx=o.x??dog.pos.x,cz=o.z??dog.pos.z,R=o.R??300,h0=o.h??10,hours=o.hours??1,step=o.step??1,keepG=gT,keepH=CLK.hold;
  const out={people:0,n:0,bld:0,face:0,water:0,road:0,prop:0,touch:0,st:{},ex:[],ms:0};SOC.auditR=out;const t0=performance.now();tS=t0;
  const ids=[];for(let si=0;si<ST.n;si++){if(hyp(ST.x[si]-cx,ST.z[si]-cz)>R)continue;for(let i=ST.p0[si];i<ST.p1[si];i++)ids.push(i);}out.people=ids.length;
  const W={st:0,x:0,z:0,yaw:0,clip:'idle',mv:0,a:null},SN=['off','work','walk','out'];
  try{for(let s=0;s<=hours*60;s+=step){CLK.hold=(h0+s/60)%24;gT=(CLK.day*24+h0)*60+s;
      for(const i of ids){where(i,W);if(W.st===OFF)continue;out.n++;const k=spotKind(W.x,W.z);if(!k)continue;if(k==='road'&&KINDS[P_KIND[i]]==='construction')continue;
        const key=SN[W.st]+(W.mv?'~':'');out[k]++;const S2=out.st[key]||(out.st[key]={});S2[k]=(S2[k]||0)+1;
        if(k!=='touch'&&out.ex.length<60)out.ex.push([i,D.roles[P_ROLE[i]].id,key,k,+W.x.toFixed(1),+W.z.toFixed(1)]);}
      await yieldIf();}}
  finally{gT=keepG;CLK.hold=keepH;}
  out.ms=Math.round(performance.now()-t0);return out;};
