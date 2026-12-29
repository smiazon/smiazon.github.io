// ============================================================================
//  MIKO — npclife: the town's small acts (owner, 2026-12-01: "hundreds of different ways we stumble upon an npc", "talk to any and
//  every npc", "some get up and walk away after a while", "very small but subtle movements"). Three parts, all data on the shared
//  flat set (chars2d.js: one instanced draw for every figure; the poses are clips on its skeleton):
//    1. ACTS: a library of situations (someone on the kerb with a sandwich, two old men at chess, a couple taking each other's photo,
//       a kid on shoulders, tai chi at dawn, a snowball fight...), each a few people with clips, things in hand and a place rule.
//       A small pool is kept round Miko: they walk in from out of sight, sit down or start, and after a while stand up and walk off.
//    2. LIFE: every seated or standing-still person in town (benches, terraces, the lot parks, the squares, picnics, crowds) never
//       freezes: small clips laid over their pose by people.js's Body.play (talking in turn, nodding, a laugh, a sip, a stretch...).
//    3. TALK: X by anyone (or a bump): a line that fits what they're doing, the place and the hour, or a gesture instead.
// ============================================================================
import {THREE,S,camera,R,clamp,angDiff,PI,TAU,solidAt,VIBE} from './core.js';
import {dog,people,sayP,talk} from './actors.js';
import {Body,PEOPLE,SHOWN,seeded,LIFE,FLAT,STROLLER,STROLLC} from './people.js';
import {flatLook,flatHas} from './chars2d.js';
import {heightAt,maskAt,M,npcBody,zoneAt,waterYAt,onTrack} from './world.js';
import {camRay,camColReady} from './camcol.js';
import {MODEL_LIST} from './models.js';
import {CLK} from './daytime.js';
import {lineAt} from './lines.js';import {poem} from './poems.js';import {factLine} from './wildfacts.js';import {human} from './talk/memory.js';/* (2026-12-28) */
import {Q} from './quality.js';
import {seatAt} from './performers.js';
import {behindFace} from './society.js';

const V3=THREE.Vector3,_v=new V3(),_w=new V3(),hyp=Math.hypot,pick=a=>a[Math.floor(Math.random()*a.length)];
export const NL={n:0,ms:0,acts:0,sits:0,bodies:0,said:0};window.__mikoLife=NL;
const NQ=Q.low?6:14;/* situations kept round Miko (phones: fewer) */
let T=0;

// ---------------------------------------------------------------- 2. LIFE: the small movements over a still pose
/* the clips a person is seen in, by posture: what the base pose is (the clip their own code asks for) */
const POST={};const post=(p,l)=>l.split(' ').forEach(c=>POST[c]=p);
post('seat','sit sitTalk sitNod sitLaugh sitShrug sitPoint sitWave sitPhone sitSip sitLean sitCross sitStretch sitHair sitCall sitEat sitFeed sitKnit sitSketch doze dozeNod chess chessB cards sitLook sitTilt book gtrS accordion piano drum djembe paint reins');
post('grass','sitG grassTalk grassLaugh grassEat grassHug grassLie grassPhone grassRead grassWave grassLook lotus');
post('curb','curb curbTalk curbPhone curbHug curbSip curbEat curbWave curbLook fishS');
post('stand','idle idle2 look idleCup idlePhone idlePockets idleUmb talk talk2 nod laugh shrug point thumb sip hair armsX hips stretch bow pat call tilt wave clap leanW smoke pose film photo mapH mapPt binoc vendor tray idleBox carryKid');
post('stand','watch yawn scratch lookUp browse greet eat lick feedBirds bop barista wipeT setBoard idleBags idlePizza cartIdle');/* (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") */
/* the base poses that get a life of their own, and what that life is made of (weights) */
const FAM={sit:'seat',sitG:'grass',idle:'stand',idle2:'stand',curb:'curb',look:'stand'};
const W8=s=>s.split(' ').map(t=>{const [c,w]=t.split(':');return [c,+(w||1)];});
const LIFE_SET={
  seat:{solo:W8('sit:4 sitLook:3 sitTilt sitPhone:2 sitSip sitLean:2 sitCross:2 sitStretch:0.6 sitHair:0.6 sitNod:0.5 dozeNod:0.3'),speak:W8('sitTalk:5 sitShrug sitPoint:0.7'),listen:W8('sit:2 sitNod:3 sitTilt:2 sitLean sitCross sitSip:0.7 sitLook'),laugh:W8('sitLaugh')},
  grass:{solo:W8('sitG:3 grassLook:2 grassHug:2 grassLie:2 grassPhone:1.5 grassRead:0.8'),speak:W8('grassTalk:4'),listen:W8('sitG:3 grassHug:1.5 grassLie grassLook'),laugh:W8('grassLaugh')},
  curb:{solo:W8('curb:3 curbLook:3 curbHug:2 curbPhone:2 curbSip'),speak:W8('curbTalk'),listen:W8('curb:2 curbLook curbHug'),laugh:W8('curbTalk')},
  stand:{solo:W8('idle:4 look:3 tilt:2 armsX hips hair:0.6 stretch:0.5 sip:0.5 watch:0.8 scratch:0.5 yawn:0.3 lookUp:0.4 idlePhone:0.8'),speak:W8('talk:3 talk2:3 shrug point:0.6'),listen:W8('idle:2 nod:3 tilt:2 armsX hips:0.6 sip:0.4 scratch:0.3'),laugh:W8('laugh')},/* (2026-12-21: the time, an itch, a yawn, the fronts above, the phone) */
};
/* reactions to Miko by posture (non-verbal: a wave, a shrug, pointing somewhere, a pat offered, a thumbs up, a laugh, a little bow) */
const REACT={stand:{wave:'wave',shrug:'shrug',point:'point',pat:'pat',thumb:'thumb',laugh:'laugh',bow:'bow',nod:'nod',talk:'talk2'},
  seat:{wave:'sitWave',shrug:'sitShrug',point:'sitPoint',pat:'sitWave',thumb:'sitWave',laugh:'sitLaugh',bow:'sitNod',nod:'sitNod',talk:'sitTalk'},
  grass:{wave:'grassWave',shrug:'grassLaugh',point:'grassWave',pat:'grassWave',thumb:'grassWave',laugh:'grassLaugh',bow:'grassLook',nod:'grassLook',talk:'grassTalk'},
  curb:{wave:'curbWave',shrug:'curbTalk',point:'curbWave',pat:'curbWave',thumb:'curbWave',laugh:'curbTalk',bow:'curbLook',nod:'curbLook',talk:'curbTalk'}};
const wpick=L=>{let s=0;for(const x of L)s+=x[1];let u=Math.random()*s;for(const x of L){u-=x[1];if(u<=0)return x[0];}return L[0][0];};
const hsh=n=>{n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>12),0x297a2d39);return (n^(n>>>15))>>>0;};
let SID=0;
function lifePick(b,fam){const L=LIFE_SET[fam],gn=b._gn||1;let c,d;
  if(gn>1){/* a group talks in turn: one speaks a few seconds, the others listen (nod, tilt, a sip); now and then they all laugh */
    const W=3.4,ph=(b._gs%9)*0.41,w=Math.floor((T+ph)/W),left=(w+1)*W-(T+ph);
    if(hsh(w*7919+b._gs)%7===0){c=wpick(L.laugh);d=Math.min(left,R(1.2,2.2));}
    else if(w%gn===b._gi){c=wpick(L.speak);d=left;}else{c=wpick(L.listen);d=Math.min(left,R(1.3,3.4));}}
  else{c=wpick(L.solo);d=R(2.5,7.5);}
  if(!flatHas(b,c))c=fam==='seat'?(Math.random()<0.5?'sitLook':'sitTilt'):fam==='stand'?(Math.random()<0.5?'look':'tilt'):fam==='grass'?'sitG':'curb';
  b._lc=c;b._lT=d;b._lf=fam;}
LIFE.fn=(b,c,dt)=>{if(!FLAT||!b.h||!b.h.kit.human)return c;
  headTurn(b,dt);
  if(b.rT>0){b.rT-=dt;const p=POST[c]||(c.startsWith('walk')?'stand':null),r=p&&REACT[p]&&REACT[p][b.rk];
    if(p==='stand'&&b.px!==undefined){const ta=angDiff(b.yaw-(b.yo||0),Math.atan2(dog.pos.x-b.px,dog.pos.z-b.pz));b.yo=(b.yo||0)+(clamp(ta,-1.4,1.4)-(b.yo||0))*Math.min(1,dt*4);}/* (turned to her, standing) */
    if(r&&flatHas(b,r)&&!c.startsWith('walk'))return r;}
  else if(b.yo){b.yo*=Math.max(0,1-dt*2.5);if(Math.abs(b.yo)<0.01)b.yo=0;}
  const fam=b.noLife?null:FAM[c];if(!fam)return c;
  if(b._lf!==fam||(b._lT-=dt)<=0)lifePick(b,fam);return b._lc;};
/* (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") the head turned a moment (chars2d.js flatPut reads b.hyo): to a bark within 20 m (2 s or so), to Miko
   passing within 5 m in front of them (three in five do), easing back after; none past 45 m, none while they turn their whole body to her */
function headTurn(b,dt){if(b.px===undefined||!(b.cd<45)){b.hyo=0;return;}if(b.lk===undefined)b.lk=Math.random()<0.6;
  const dx=dog.pos.x-b.px,dz=dog.pos.z-b.pz,d2=dx*dx+dz*dz;if(dog.barkT>0&&d2<400)b.hb=1.8+Math.random();if(b.hb>0)b.hb-=dt;let want=0;
  if((b.hb>0||(b.lk&&d2<25))&&!(b.rT>0)){const a=angDiff(b.yaw,Math.atan2(dx,dz));if(Math.abs(a)<(b.hb>0?2.3:1.5))want=clamp(a,-1.1,1.1);}
  const h=b.hyo||0;b.hyo=h+(want-h)*Math.min(1,dt*(want?4:2.2));if(!want&&Math.abs(b.hyo)<0.005)b.hyo=0;}
/* who's with whom (twice a second): people within 1.9 m of each other at one height make a group; each knows its size, its place in
   it and the group's seed (so they take turns) */
const GR=new Map(),gk=(x,z)=>(Math.floor(x/2)+4096)*8192+Math.floor(z/2)+4096;
function groups(){GR.clear();const L=[];for(const b of SHOWN){if(!b.h||!b.h.kit.human||b.px===undefined)continue;if(b.sid===undefined)b.sid=++SID;b._gn=1;b._gi=0;b._gs=b.sid;L.push(b);const k=gk(b.px,b.pz);let a=GR.get(k);if(!a)GR.set(k,a=[]);a.push(b);}
  for(const b of L){if(!FAM[b.c]&&!POST[b.c])continue;const gx=Math.floor(b.px/2),gz=Math.floor(b.pz/2);let n=1,ix=0,mn=b.sid;
    for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const a=GR.get((i+4096)*8192+j+4096);if(!a)continue;for(const o of a){if(o===b)continue;const d=hyp(o.px-b.px,o.pz-b.pz);if(d<1.9&&Math.abs(o.py-b.py)<0.9){n++;if(o.sid<b.sid)ix++;mn=Math.min(mn,o.sid);}}}
    b._gn=Math.min(n,6);b._gi=ix%b._gn;b._gs=mn;}}

// ---------------------------------------------------------------- 1. ACTS: the library
/* at: where it happens (bench: on a real bench; park, square, quay (by the water), wall (a building's front: steps, a doorway, an
   awning), curb (a sidewalk's edge), lane (between walls), walk (any sidewalk)); h: the hours [from, to); n: how many; wx: 'dry' (not in
   the rain), 'rain', 'snow', 'any'; lay: 'circle', 'pair', 'line', 'bench', 'solo', 'face' (two facing, a metre apart); r: roles, one per
   person (the last repeats): c a clip or a list played in turn, b the base pose (sit, curb, grass, stand), lay the thing in hand's
   colour, kid, inst (an instrument drawn by people.js/chars2d.js), ph (headphones: they don't hear her), mv (moving: pace, wander,
   skate, ball), dog ('pull' on a lead, 'ball' fetching); L: their lines (LINES); nv: how often they answer with a gesture instead */
const PAPER=0xefe6cf,KRAFT=0xb08a5a,WOOD=0x9a6a3e,SNOW=0xf4f6fa;
const A=(k,o)=>({k,h:[0,24],n:[1,1],wx:'dry',lay:'solo',w:1,nv:0.35,...o});
const ACTS=[
  // ---- on a bench
  A('benchRead',{at:'bench',h:[7,22],r:[{c:['book','book','sitLook'],b:'sit'}],L:'read',nv:0.5}),
  A('benchPhone',{at:'bench',r:[{c:['sitPhone','sitPhone','sit'],b:'sit'}],L:'phone'}),
  A('benchLunch',{at:'bench',h:[11,15],r:[{c:['sitEat','sitEat','sitLook'],b:'sit',lay:0xd8b070}],L:'eat'}),
  A('benchPigeons',{at:'bench',h:[7,19],r:[{c:['sitFeed','sitFeed','sitLook'],b:'sit',lay:0xd8c49a}],L:'pigeons',w:1.3}),
  A('benchDoze',{at:'bench',h:[12,17],r:[{c:['doze','dozeNod'],b:'sit'}],L:'doze',nv:0.8}),
  A('benchSketch',{at:'bench',h:[8,20],r:[{c:['sitSketch','sitSketch','sitLook'],b:'sit',lay:PAPER}],L:'sketch'}),
  A('benchCoffee',{at:'bench',h:[6,13],r:[{c:['sitSip','sit','sitSip','sitLook'],b:'sit',lay:0xf2ede4}],L:'coffee'}),
  A('benchCouple',{at:'bench',n:[2,2],lay:'bench',r:[{c:'sit',b:'sit'}],L:'couple',w:1.6}),
  A('benchFriends',{at:'bench',n:[3,3],lay:'bench',r:[{c:'sit',b:'sit'}],L:'friends',w:1.2}),
  A('benchKnit',{at:'bench',h:[9,18],r:[{c:['sitKnit','sitKnit','sitLook'],b:'sit',lay:0xb84a4a}],L:'knit'}),
  A('benchCall',{at:'bench',r:[{c:['sitCall','sitCall','sit'],b:'sit'}],L:'call'}),
  A('benchGuitar',{at:'bench',h:[11,23],r:[{c:'gtrS',b:'sit',inst:'gtr'},{c:'sit',b:'sit'}],n:[1,2],lay:'bench',L:'busker',nv:0.4}),
  A('benchWatch',{at:'bench',r:[{c:['sitLook','sit','sitCross'],b:'sit',old:1}],L:'watch'}),
  A('benchNight',{at:'bench',h:[20,3],wx:'dry',n:[2,2],lay:'bench',r:[{c:['sitLean','sit','sitLook'],b:'sit'}],L:'night',w:1.4}),
  A('benchCards',{at:'bench',h:[10,20],n:[2,2],lay:'bench',r:[{c:['cards','cards','sitLaugh'],b:'sit',lay:0xf6f2ea}],L:'cards'}),
  A('pushups',{at:'bench',h:[6,20],front:1,r:[{c:['pushup','pushup','puff'],b:'stand',ph:1}],L:'workout',nv:0.7}),
  // ---- on a kerb or a step
  A('curbAlone',{at:'curb wall',r:[{c:['curb','curbPhone','curbLook'],b:'curb'}],L:'curb'}),
  A('curbFriends',{at:'curb wall',n:[2,3],lay:'line',r:[{c:'curb',b:'curb'}],L:'friends',w:1.5}),
  A('curbLunch',{at:'curb wall',h:[11,15],r:[{c:['curbEat','curbEat','curb'],b:'curb',lay:0xd8b070}],L:'eat'}),
  A('stepsCoffee',{at:'wall',h:[6,13],r:[{c:['curbSip','curb','curbSip'],b:'curb',lay:0xf2ede4}],L:'coffee'}),
  A('stepsHug',{at:'wall',r:[{c:['curbHug','curbLook'],b:'curb'}],L:'curb'}),
  A('curbNight',{at:'curb wall',h:[21,4],r:[{c:['curbPhone','curbLook'],b:'curb'}],L:'night'}),
  A('quayLegs',{at:'quay',n:[1,3],lay:'line',r:[{c:['curb','curbLook'],b:'curb'}],L:'quay',w:1.3}),
  // ---- on the grass
  A('picnic',{at:'park',h:[10,20],n:[3,4],lay:'circle',r:[{c:['grassEat','sitG','grassEat'],b:'grass',lay:0xd8b070},{c:'sitG',b:'grass'}],L:'picnic',w:1.8}),
  A('grassRead',{at:'park',h:[8,20],r:[{c:['grassRead','grassRead','grassLook'],b:'grass',lay:PAPER}],L:'read'}),
  A('sunbathe',{at:'park',h:[10,17],sun:1,r:[{c:['grassLie','grassLie','grassHug'],b:'grass'}],L:'sun',nv:0.6}),
  A('meditate',{at:'park quay',h:[6,10],r:[{c:'lotus',b:'grass'}],L:'calm',nv:0.85}),
  A('grassFriends',{at:'park',n:[2,4],lay:'circle',r:[{c:'sitG',b:'grass'}],L:'friends',w:1.5}),
  A('grassPhone',{at:'park',r:[{c:['grassPhone','sitG','grassLook'],b:'grass'}],L:'phone'}),
  // ---- exercise
  A('stretchSolo',{at:'park quay square',h:[6,20],r:[{c:['stretch','quad','calf','stretch'],b:'stand',ph:1}],L:'workout',nv:0.6}),
  A('jogPause',{at:'park quay walk',h:[6,21],r:[{c:['jog','jog','puff'],b:'stand',ph:1}],L:'jog',nv:0.75}),
  A('jacks',{at:'park quay',h:[6,19],r:[{c:['jacks','jacks','puff'],b:'stand',ph:1}],L:'workout',nv:0.6}),
  A('squats',{at:'park quay square',h:[6,19],r:[{c:['squat','squat','puff'],b:'stand'}],L:'workout',nv:0.6}),
  A('skipRope',{at:'park quay square',h:[7,20],r:[{c:'rope',b:'stand',lay:0x2a2a2a}],L:'workout',nv:0.6}),
  A('yogaTree',{at:'park quay',h:[6,11],r:[{c:['yogaT','yogaW','yogaT'],b:'stand'}],L:'calm',nv:0.8}),
  A('yogaGroup',{at:'park',h:[7,10],n:[3,5],lay:'line',r:[{c:['yogaW','yogaT','yogaW'],b:'stand',sync:1}],L:'calm',nv:0.7}),
  A('taichi',{at:'park square quay',h:[6,10],n:[3,5],lay:'line',r:[{c:'taichi',b:'stand',old:1,sync:1}],L:'taichi',nv:0.6,w:1.3}),
  A('bootcamp',{at:'park quay',h:[6,9],n:[4,5],lay:'face',r:[{c:['jacks','squat','jacks'],b:'stand',sync:1},{c:['jacks','squat','jacks'],b:'stand',ph:1,sync:1}],L:'workout',nv:0.6}),
  A('runnersRest',{at:'quay park walk',h:[6,20],n:[2,2],lay:'pair',r:[{c:['puff','hips','talk'],b:'stand'}],L:'jog'}),
  // ---- dancing, music, shows
  A('danceSolo',{at:'square quay park',h:[14,24],r:[{c:['dance2','dance3','dance'],b:'stand',ph:1}],L:'dance',nv:0.6}),
  A('dancePair',{at:'square quay',h:[17,24],n:[2,2],lay:'face',r:[{c:'danceP',b:'stand'}],L:'dance',w:1.3}),
  A('danceGroup',{at:'square quay park',h:[18,2],n:[3,4],lay:'circle',r:[{c:['dance2','dance','dance3'],b:'stand'}],L:'dance',w:1.2}),
  A('buskerGtr',{at:'square walk wall',h:[10,24],n:[2,5],lay:'show',r:[{c:'gtr',b:'stand',inst:'gtr'},{c:['clap','idle','clap'],b:'stand'}],L:'busker',aud:'audience',w:1.5}),
  A('buskerViolin',{at:'square walk',h:[10,22],n:[2,4],lay:'show',r:[{c:'violin',b:'stand',inst:'violin'},{c:['idle','clap'],b:'stand'}],L:'busker',aud:'audience'}),
  A('buskerSax',{at:'square quay',h:[16,24],n:[2,4],lay:'show',r:[{c:'sax',b:'stand',inst:'sax'},{c:['idle','clap'],b:'stand'}],L:'busker',aud:'audience'}),
  A('juggler',{at:'square quay park',h:[11,22],n:[2,5],lay:'show',r:[{c:'juggle',b:'stand',inst:'juggle'},{c:['clap','idle','clap'],b:'stand'},{c:['idle','clap'],b:'stand',kid:1}],L:'juggler',aud:'audience',w:1.3}),
  // ---- photos, tourists
  A('photoOne',{at:'square quay walk',h:[8,21],r:[{c:['photo','look','photo'],b:'stand'}],L:'photo'}),
  A('couplePhoto',{at:'square quay',h:[9,21],n:[2,2],lay:'shoot',r:[{c:'photo',b:'stand'},{c:['pose','pose','idle'],b:'stand'}],L:'photo',w:1.4}),
  A('selfie',{at:'square quay walk',h:[9,23],n:[1,3],lay:'line',r:[{c:['lift','lift','laugh'],b:'stand'},{c:['pose','laugh'],b:'stand'}],L:'selfie'}),
  A('filming',{at:'square quay',h:[9,22],r:[{c:'film',b:'stand'}],L:'film'}),
  A('mapArgue',{at:'square walk curb',h:[9,20],n:[2,2],lay:'pair',r:[{c:['mapH','mapPt','shrug'],b:'stand',lay:PAPER},{c:['point','shrug','armsX'],b:'stand'}],L:'map',w:1.4}),
  A('askWay',{at:'walk square',h:[8,21],n:[2,2],lay:'pair',r:[{c:['point','talk'],b:'stand'},{c:['nod','talk2'],b:'stand'}],L:'map'}),
  A('kidShoulders',{at:'square quay park walk',h:[10,20],n:[1,1],r:[{c:'carryKid',b:'stand',carry:1}],L:'kid'}),
  A('guidedTour',{at:'square walk',h:[10,18],n:[4,6],lay:'show',r:[{c:['present','talk2','point'],b:'stand'},{c:['look','idle','nod'],b:'stand'}],L:'tour',aud:'tour'}),
  A('birdWatch',{at:'quay park',h:[7,18],r:[{c:['binoc','look','binoc'],b:'stand'}],L:'birds'}),
  A('stargaze',{at:'quay park square',h:[21,4],wx:'clear',n:[1,2],lay:'line',r:[{c:['point','look','armsX'],b:'stand'}],L:'stars'}),
  // ---- street life
  A('shoeTie',{at:'walk curb',r:[{c:'tieShoe',b:'kneel'}],L:'shoe',dur:[8,14]}),
  A('crossWait',{at:'curb',n:[1,3],lay:'line',r:[{c:['look','idlePhone','look'],b:'stand'}],L:'cross',dur:[10,25]}),
  A('phonePace',{at:'walk wall lane square',r:[{c:'call',b:'stand',mv:'pace',mc:'walkCall'}],L:'call',nv:0.7}),
  A('smokeDoor',{at:'wall lane',h:[8,2],r:[{c:['smoke','leanW','smoke'],b:'stand'}],L:'smoke'}),
  A('leanWall',{at:'wall lane',r:[{c:['leanW','idlePhone','leanW'],b:'stand'}],L:'wall'}),
  A('movers',{at:'wall walk',h:[8,18],n:[2,2],r:[{c:'idleBox',b:'stand',mv:'pace',mc:'walkBox',lay:KRAFT}],L:'boxes'}),
  A('windowClean',{at:'wall',h:[7,17],fw:1,r:[{c:'wipe',b:'stand',lay:0x6a9ac8}],L:'clean',nv:0.5}),
  A('sweeper',{at:'walk square lane',h:[5,14],wx:'any',r:[{c:'sweep',b:'stand',mv:'creep',lay:0xc8a860}],L:'sweep'}),
  A('flowerSeller',{at:'square walk',h:[9,20],r:[{c:['vendor','idle','vendor'],b:'stand',lay:0xd84a6a}],L:'vendor'}),
  A('waiterBreak',{at:'wall',h:[10,23],r:[{c:['tray','leanW','smoke'],b:'stand',lay:0xc8c8c0,waiter:1}],L:'waiter'}),
  A('deliveryWait',{at:'wall curb',h:[10,24],r:[{c:['idlePhone','look','idlePhone'],b:'stand'}],L:'delivery'}),
  A('chatCircle',{at:'square walk quay park',n:[3,5],lay:'circle',r:[{c:'idle',b:'stand'}],L:'friends',w:2}),
  A('chatPair',{at:'walk square curb',n:[2,2],lay:'pair',r:[{c:'idle',b:'stand'}],L:'chat',w:2}),
  A('business',{at:'walk square',h:[8,19],n:[2,3],lay:'circle',r:[{c:'idle',b:'stand',suit:1}],L:'work'}),
  A('greeting',{at:'walk square',n:[2,2],lay:'pair',r:[{c:['wave','bow','talk'],b:'stand'},{c:['wave','talk2','laugh'],b:'stand'}],L:'chat',dur:[15,30]}),
  A('waitFriend',{at:'walk square wall',r:[{c:['look','idlePhone','look','wave'],b:'stand'}],L:'wait'}),
  A('rainAwning',{at:'wall',wx:'rain',n:[1,3],lay:'line',r:[{c:['idlePockets','look','armsX'],b:'stand'}],L:'rain',w:3}),
  A('rainCurb',{at:'wall',wx:'rain',r:[{c:['leanW','look'],b:'stand'}],L:'rain',w:2}),
  A('snowballs',{at:'park square',wx:'snow',n:[3,4],lay:'circle',r:[{c:['throw','scoop','throw'],b:'stand',lay:SNOW}],L:'snow',w:3}),
  A('shovelSnow',{at:'walk wall',wx:'snow',r:[{c:'shovel',b:'stand',mv:'creep',lay:0xc83a2a}],L:'snow',w:2}),
  A('kidsTag',{at:'park square',h:[9,20],n:[3,4],r:[{c:'idle',b:'stand',kid:1,mv:'tag'}],L:'kids',nv:0.6,w:1.3}),
  A('kidsHop',{at:'square park walk',h:[9,19],n:[2,3],lay:'line',r:[{c:['hop','hop','laugh'],b:'stand',kid:1}],L:'kids',nv:0.5}),
  A('dogBall',{at:'park',h:[7,21],r:[{c:'idle',b:'stand',dog:'ball',lay:0xd83a2a}],L:'dog',w:1.4}),
  A('dogPulls',{at:'walk park quay',h:[6,23],r:[{c:'pullDog',b:'stand',dog:'pull'}],L:'dog',w:1.3}),
  A('dogChat',{at:'park walk',h:[7,21],n:[2,2],lay:'pair',r:[{c:'idle',b:'stand',dog:'sit'}],L:'dog'}),
  A('chess',{at:'park square',h:[9,20],n:[2,4],lay:'chess',r:[{c:'chessB',b:'sit',old:1,lay:0xe8dcc0},{c:'chess',b:'sit',old:1},{c:['armsX','look','nod'],b:'stand',old:1}],L:'chess',w:1.5}),
  A('fishStand',{at:'quay',h:[5,21],r:[{c:'fish',b:'stand',old:1}],L:'fish',w:1.5}),
  A('fishSit',{at:'quay',h:[5,21],r:[{c:'fishS',b:'curb'}],L:'fish',w:1.5}),
  A('skater',{at:'square quay',h:[10,23],r:[{c:'skate',b:'stand',mv:'skate',ph:1,lay:0x3a3a40}],L:'skate',nv:0.6}),
  A('skaters',{at:'square quay',h:[12,22],n:[2,3],lay:'line',r:[{c:['skate','ollie','skate'],b:'stand',lay:0xc84a2a},{c:['idle','laugh','film'],b:'stand'}],L:'skate'}),
  A('bikeFix',{at:'walk park wall',h:[8,20],r:[{c:'fixBike',b:'kneel',lay:0x2a6a8a}],L:'bike'}),
  A('painter',{at:'park quay square',h:[8,19],r:[{c:'easel',b:'stand',lay:0xf2ede2}],L:'painter',w:1.3}),
  A('chalkArt',{at:'square walk',h:[9,19],n:[1,2],lay:'show',r:[{c:'chalk',b:'kneel'},{c:['look','nod','armsX'],b:'stand'}],L:'chalk'}),
  A('sketchStand',{at:'square quay',h:[9,19],r:[{c:['sketch','look','sketch'],b:'stand',lay:PAPER}],L:'sketch'}),
  A('dogWalkersNight',{at:'walk',h:[21,1],r:[{c:'pullDog',b:'stand',dog:'pull'}],L:'night'}),
  // ---- (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations")
  A('iceCream',{at:'square quay walk park',h:[11,22],sun:1,n:[1,2],lay:'pair',r:[{c:['lick','lick','look'],b:'stand'},{c:['lick','talk2','lick'],b:'stand'}],L:'icecream',w:1.3}),
  A('feedPigeons',{at:'square quay park',h:[7,19],r:[{c:['feedBirds','feedBirds','look'],b:'stand',old:1,lay:0xd8c49a}],L:'pigeons',w:1.1}),
  A('streetLunch',{at:'walk wall curb square',h:[11,15],r:[{c:['eat','eat','look','eat'],b:'stand',lay:0xd8b070}],L:'eat'}),
  A('waitWatch',{at:'walk wall square',r:[{c:['watch','look','idlePhone','watch','yawn'],b:'stand'}],L:'wait'}),
  A('sightseers',{at:'square walk quay',h:[9,20],n:[1,3],lay:'line',r:[{c:['lookUp','point','lookUp','photo'],b:'stand'},{c:['lookUp','nod','lookUp'],b:'stand'}],L:'photo',w:1.2}),
  A('windowShop',{at:'wall',h:[9,21],fw:1,n:[1,2],lay:'line',r:[{c:['browse','browse','point'],b:'stand'},{c:['browse','talk2','browse'],b:'stand'}],L:'shop',w:1.4}),
  A('shopBags',{at:'walk wall square',h:[10,20],r:[{c:'idleBags',b:'stand',mv:'pace',mc:'walkBags'}],L:'shop'}),
  A('pizzaRun',{at:'walk wall',h:[17,23],r:[{c:['idlePizza','look'],b:'stand',mv:'pace',mc:'walkPizza'}],L:'delivery'}),
  A('handInHand',{at:'walk square quay park',h:[9,24],n:[2,2],lay:'hand',r:[{c:['idle','talk2'],b:'stand',mv:'hand'}],L:'couple',w:1.8}),
  A('stroller',{at:'walk square quay park',h:[9,18],r:[{c:'cartIdle',b:'stand',mv:'pace',mc:'cartPush',stroller:1}],L:'stroller',w:1.4}),
  A('kidsSkip',{at:'square park walk',h:[9,19],n:[1,2],lay:'line',r:[{c:'laugh',b:'stand',kid:1,mv:'pace',mc:'skip'}],L:'kids',nv:0.6}),
  A('buskerBop',{at:'square walk wall',h:[12,24],n:[3,5],lay:'show',r:[{c:'gtr',b:'stand',inst:'gtr'},{c:['bop','clap','bop'],b:'stand'},{c:['bop','idle','clap'],b:'stand'}],L:'busker',aud:'audience',w:1.3}),
];
NL.acts=ACTS.length;

// ---------------------------------------------------------------- 3. TALK: what they say, by what they're doing and the hour
/* m: morning (5-11), d: day (11-17), e: evening (17-22), n: night (22-5); a: any time */
const LINES={
  read:{a:["Two more chapters. Then I'll go home. I said that an hour ago.","This book is better than my week.","Shh. Someone's about to fall in love on page ninety.","I read the last page first. Don't tell anyone."],e:["The light's going. One more page."]},
  phone:{a:["Sorry, my sister is sending me forty photos of her cat.","I'm looking at apartments I can't afford. Want to see?","My mom just learned emojis. It's a lot.","One sec, I'm losing an argument with my brother."],n:["I should sleep. I'm watching videos of bakers instead."]},
  eat:{a:["Best sandwich on the island. Don't tell the bakery I said that.","Lunch outside beats lunch at my desk. Every time.","No, this is mine. Nice try though."],e:["Dinner on a step. Living the dream."]},
  pigeons:{a:["They know me. I come every day at the same time.","That one's Gérald. He's the boss.","Don't chase them, they're my friends.","My doctor says I need to get out more. So here I am, with the birds."]},
  doze:{a:["Mm. Five more minutes.","I wasn't sleeping. I was resting my eyes.","Zz. Oh, hello there."]},
  sketch:{a:["I'm drawing the roof line. It keeps moving on me.","You'd be a good model. Hold still.","It's not finished. It never is.","I draw one building a day. This is number two hundred."]},
  coffee:{m:["First coffee. Ask me again after the second one.","Morning. Even the pigeons look tired.","I wake up for this cup and this view."],a:["My third coffee. Don't judge."]},
  couple:{a:["We met on this bench. Twelve years ago.","We come here when the apartment gets too small.","She thinks you're cute. So do I.","We're fighting about where to eat. Any ideas?"],n:["We said we'd go home an hour ago."]},
  friends:{a:["We've been friends since grade school. Still the same jokes.","Don't listen to him, he's never been right about anything.","We meet here every week. Same spot, same arguments.","Come sit with us. Oh right, you're a dog."],e:["One more round of stories, then home."],n:["It's late. Nobody wants to be the first to leave."]},
  knit:{a:["A scarf for my grandson. He'll pretend to like it.","Knit two, purl two. Don't make me lose count.","Winter's coming. I'm ready."]},
  call:{a:["No, I'm outside. There's a dog here. A really nice one.","Can I call you back? Something cute is happening.","Yes, Mom. Yes. I'm eating. Yes."]},
  watch:{a:["I've watched this street for forty years. Still surprises me.","They changed the lamps in seventy-six. I liked the old ones.","Sit a while. The world goes by on its own."]},
  night:{a:["The city's quiet now. Best time of day.","Look at those lights on the water.","Can't sleep. Didn't want to.","Shh. Listen. You can hear the river."]},
  cards:{a:["He cheats. Every time.","Don't look at my cards. Dogs talk.","Fifty years of the same card game. Never boring."]},
  workout:{a:["Ten more. Okay, eight.","Don't laugh. This is hard.","My knees disagree with my plan.","You're doing great too."]},
  curb:{a:["Just sitting. Watching people. Best show in town.","My feet needed a break.","I'm waiting for nobody in particular."],n:["Late night. Good night."]},
  quay:{a:["I come to watch the boats. They don't care about my problems.","The river smells like summer here.","Look at the ships. Where do you think they go?"],n:["The water's black at night. Pretty, though."]},
  picnic:{a:["We brought too much bread. Want some? Kidding.","Best seat in the city and it's free.","Cheese, grapes, and a dog walking by. Perfect afternoon."]},
  sun:{a:["Ten more minutes and I'll be a different color.","Don't block the sun. Thanks.","This is my vacation. I live three streets away."]},
  calm:{a:["Breathe in. Breathe out. Hello, dog.","I was very calm until you showed up. Still calm. Mostly.","Sit with me. Just breathe."]},
  jog:{a:["Can't talk. Running. Okay, I'm talking.","Five more kilometres. Or two.","I run so I can eat croissants. It's a system."],m:["Up before the sun. Don't ask me why."]},
  taichi:{m:["Slow is good. Slow is strong.","Every morning, rain or shine. Forty years.","Move like water. Like you, little one."]},
  dance:{a:["Can't stop now, it's my song.","Dance with me! No? Okay.","The music's in my head. I swear it's good."],n:["Nobody's watching. That's the best time to dance."]},
  busker:{a:["Any requests? I only know four songs.","Coins in the case are nice. Sandwiches are nicer.","I play here every week. The acoustics are perfect."],n:["Last song, then I'm going home. Probably."]},
  audience:{a:["He's good, right? I come every week.","I wasn't going to stop. Then I stopped.","My feet are tapping on their own."]},
  juggler:{a:["Don't distract me. Okay, too late.","Three balls is easy. Four is a career.","Want to see me drop one? Wait for it."]},
  photo:{a:["Stand still, the light's perfect.","Just one more. Okay, ten more.","You want to be in the picture? You're a natural."],e:["Golden hour. Everything looks good right now."]},
  selfie:{a:["Get in the picture! Say cheese!","My followers are going to love you.","One more, my eyes were closed."]},
  film:{a:["I'm filming the street for my grandmother in Lyon.","You're in my video now. Thank you.","Shh. Recording."]},
  map:{a:["We're lost. Not lost lost, but lost.","He says left. The map says right. I say coffee.","Is this the Old Port? It's all old to me.","Do you know the way to Notre-Dame? No? Me neither."]},
  kid:{a:["She wanted to see everything from up high.","Hold on tight! There's a dog!","My shoulders are tired. Don't tell her."]},
  tour:{a:["And this building is older than the country. Keep up!","Our guide talks a lot. I like the dog part best.","Is the dog part of the tour?"]},
  birds:{a:["A heron! No, a bag. A heron bag.","I've counted twelve kinds today. You're number thirteen.","The gulls here are bold. Watch your snacks."]},
  stars:{a:["See that bright one? That's Jupiter. I think.","You can't see many stars in the city. But a few is enough.","Make a wish. Quick."]},
  shoe:{a:["Hold on, my lace. Every five minutes.","Double knot. Every time. Still."]},
  cross:{a:["This light takes forever.","Don't cross yet. Wait for the little man.","I'm late, but the light doesn't care."]},
  smoke:{a:["Five minutes of break. Five minutes of quiet.","Don't start, little dog. It's a bad habit.","My boss thinks I'm on the phone."]},
  wall:{a:["I'm holding up this wall. Somebody has to.","Waiting for my friend. She's always late.","Good spot. Out of the wind."]},
  boxes:{a:["Third floor, no elevator. Never again.","Careful, this one's the dishes.","Moving day. My back already hates me."]},
  clean:{a:["Clean windows, clear mind.","They get dirty again by Thursday.","See yourself in there? That's my work."]},
  sweep:{m:["First one on the street every morning.","The city's still asleep. I like it like this."],a:["Leaves, leaves, more leaves.","I sweep, the wind laughs. Every day."]},
  vendor:{a:["Flowers for your human? Just kidding.","Peonies today. They smell like June.","Three bunches left. Then I'm going home."]},
  waiter:{a:["Two minutes of break. Don't tell table six.","The terrace is full tonight. Good tips.","I've walked twelve kilometres today and never left this block."]},
  delivery:{a:["Where's apartment 4B? Every building is a puzzle.","My food's getting cold. Not my food, their food.","Twelve deliveries left. I'm fast."]},
  chat:{a:["And then she said... oh, hi there.","We were just talking about dogs. Funny.","Don't tell anyone what you heard."]},
  work:{a:["The meeting could have been an email.","Let's take this outside, the office is too warm.","Quarterly numbers. You don't want to know."]},
  wait:{a:["Have you seen a tall guy with a red scarf? No?","She said five minutes. That was twenty minutes ago.","I'm early. That never happens."]},
  rain:{a:["Wait it out with me. It always stops.","I love the rain. From under here.","My umbrella's at home. Of course."]},
  snow:{a:["Watch out, I've got perfect aim!","First snow of the year. Everybody's a kid again.","Cold paws? I've got cold hands."]},
  kids:{a:["Tag! You're it! Wait, can dogs play?","Look! A doggy!","Can I pet him? Is it a him?","I'm the fastest in my class."]},
  dog:{a:["He pulls like a sled dog. He's a corgi.","They're friends! Look at them sniffing.","Want to play? She'll share the ball. Maybe."]},
  chess:{a:["Shh. He's thinking. He's been thinking since lunch.","Check. Finally.","Thirty years of chess on this table. He still loses."]},
  fish:{a:["Catch anything? Not yet. Twenty years of not yet.","Fishing's mostly sitting. I'm very good at sitting.","The river gives when it wants."],m:["They bite in the morning. Supposedly."]},
  skate:{a:["Watch this. Okay, don't watch this.","I've fallen a hundred times today. Worth it.","Want to ride? You'd be good."]},
  bike:{a:["My chain fell off again. Third time this week.","Bixi would be easier. But I love this old bike.","Hold this? No, you can't hold this."]},
  painter:{a:["The light changes every minute. I chase it.","Want to see? It's the street, but happier.","Every painting is a little bit wrong. That's the good part."]},
  chalk:{a:["Careful, it's still wet. Chalk doesn't get wet. Still careful.","Tomorrow the rain will wash it away. That's fine.","It's a whale. Can you tell? It's a whale."]},
  diner:{a:["The fries here are worth the wait.","We ordered an hour ago. I don't even mind.","Want a bite? Don't tell the waiter."],e:["Best terrace in town at this hour."]},
  crowd:{a:["Did you see that? Amazing.","I came for one song. It's been two hours.","Stay close, it's crowded."]},
  festival:{a:["This band is so good!","I lost my friends an hour ago. Having a great time.","Woo! Sorry, did I scare you?"]},
  rider:{a:["Next stop, the clock tower!","Best seat on the whole train.","Wave at the people! They always wave back."]},
  icecream:{a:["Maple walnut. Every time.","It's melting faster than I can eat it.","No, you can't have a lick. Okay, maybe the cone."]},
  shop:{a:["I came in for socks. Look at me now.","Just looking. That's what I always say.","Do you think this comes in blue?","My card needs a nap."]},
  stroller:{a:["Shh, she finally fell asleep.","He only naps if we keep moving.","Want to say hi? Gently."]},
};
/* THE CONCERT CROWD's own lines (2026-12-01, the owner: "please add more dialogue in the concert since there are many people in the crowd,
   its easy to repeat"): each fan is one kind of fan for good (their seed), and says that kind's lines or the crowd's common ones; the whole
   crowd remembers what was said (SAID), so the least lately heard comes next, and no one says their last line again */
const FESTL={
  fan:["This band is so good!","I know every word. Every single one.","They played this one in Toronto too. I was there.","Best night of my whole year.","I waited eight months for this.",
    "My voice is gone. Worth it.","Third show this tour. Don't tell my boss.","When the drums come in, I swear I float.","I've had this song on repeat since March.",
    "I cried at the first chord. I'm fine. I'm totally fine."],
  pair:["Our first date was a show like this. Now look at us.","She dragged me here. Okay, she was right.","He bought the tickets as a surprise. I almost fainted.",
    "We met in a crowd like this. He stepped on my foot.","Ten years together, and we still dance like idiots.","Hold my hand, I don't want to lose you in here."],
  lost:["Have you seen a guy in a yellow hat? He has our tickets home.","I lost my friends an hour ago. Having a great time.","My friends said meet by the sound tent. Which one is the sound tent?",
    "If you see someone named Jules, tell her I'm by the fence.","My phone's dead. I'm just going to live here now.","I came with five people. Now I'm with these five people. Same thing."],
  merch:["Got the last shirt in my size. Look at it.","Forty dollars for a tote bag. I'd do it again.","The poster line was longer than the bathroom line.",
    "I bought a hoodie. It's summer. No regrets.","Look, the wristband lights up. Mine's pink right now."],
  tired:["My feet left two songs ago. The rest of me is staying.","I've been standing since four. My knees have opinions.","Just resting my eyes. I can still hear it.",
    "One more song, then I sit. That's what I said an hour ago.","I'm too old for this. I'm also not leaving."],
  critic:["The bass is a little loud. I love it anyway.","Did you see the lasers on that last chorus? Wow.","The lights are timed to the drums. Somebody worked hard on that.",
    "That guitar solo went on forever. In a good way.","They changed the ending of this one. Bold.","The sound is better back here, trust me.","The big screen makes the drummer look ten feet tall."],
  dog:["Is that a dog? At a concert? Best fan here.","Look, the puppy's dancing!","Somebody give this dog a wristband.","She's got better taste in music than my brother.",
    "Careful, little one, big feet everywhere.","Even the dog came. This band has range.","Hi, sweetie! You like the drums too?"],
  foodie:["The poutine truck is the real headliner.","I came for the band. I stayed for the grilled cheese.","Saving my spot. Also saving my fries.",
    "Hold on, I've got sauce on my shirt. Again.","The lemonade line moves faster during the slow songs. Pro tip."],
  first:["My first concert ever. Is it always this loud?","My mom said be home by eleven. It's ten fifty.","I didn't know a crowd could sing this loud.",
    "Everybody's so nice here. A stranger gave me earplugs.","I'm going to remember this forever."],
  old:["I saw them in a bar for fifty people. Now look.","My daughter got me the ticket. Cool dad points.","Back in my day we held up lighters. Now it's phones.",
    "Still the same band. A bit more grey. Same here."],
  all:["Woo! Sorry, did I scare you?","Isn't this the best?","What song is this? Oh, I love this one.","The confetti is still in my hair from the last show.",
    "Stay close, it's crowded.","I came for one song. It's been two hours.","Did you see that? Amazing.","Can you see the stage? I can see a lot of heads.",
    "Somebody's elbow has been in my ribs all night. Love them.","Wait for it. Wait for it. There!","The night air is perfect for this.",
    "Excuse me, coming through. Just kidding, I'm not going anywhere.","I'm saving this moment. In my head. My phone's full.","They should play all night.",
    "Everyone's singing. Even the security guys.","My ears are ringing in the best way.","Look at the wristbands, the whole crowd is one colour!",
    "The encore is my favourite part, and it hasn't even happened yet.","I can feel the bass in my teeth.","Who brought the giant inflatable banana? Legend.",
    "We're all strangers and we all know the words.","Somebody start a wave. No? Okay.","The singer pointed at me. At me! Or near me."]};
const FESTK=Object.keys(FESTL).filter(k=>k!=='all');
/* bumped into (the crowd and the town alike): first the bump, then whatever they'd say */
const BUMPL=["Oh! Hello there, little one.","Whoa, sorry, didn't see you down there!","Oops! You okay?","Careful, small stuff!","Oh, hi! You almost got me.",
  "Excuse you! Kidding. Hi.","Easy there, speedy.","Woah, a dog! Where did you come from?","Sorry, sorry, my fault.","You bumped me! I forgive you."];
/* a body's act: the situation's key, else what their clip says they're doing */
function actOf(b){if(b.act)return b.act;const c=b.c||'';if(b.inst)return b.inst==='juggle'?'juggler':b.inst==='paint'?'painter':'busker';if(b.set==='fest')return 'festival';
  if(b.evk){if(/pjc|terr|cafe|bistro/.test(b.evk)&&POST[c]==='seat')return 'diner';if(/^(clap|up|pump|dance)$/.test(c))return 'crowd';}
  if(/^walk/.test(c))return 'walker';const p=POST[c];return p==='seat'?'bench':p==='grass'?'picnic':p==='curb'?'curb':'chat';}
const hourKey=()=>{const h=CLK.h;return h>=5&&h<11?'m':h<17&&h>=11?'d':h>=17&&h<22?'e':'n';};
const SAID=new Map();let SN=0;
const leastSaid=(pool,b)=>{let best=null,bt=1e9;for(const t of pool){if(t===b._said&&pool.length>1)continue;const w=SAID.get(t)??-99;if(w<bt){bt=w;best=[t];}else if(w===bt)best.push(t);}const t=pick(best);SAID.set(t,++SN);b._said=t;return t;};
function festLine(b,bump){if(b._fk===undefined)b._fk=FESTK[hsh((b.sid||++SID)*31+7)%FESTK.length];
  const pool=bump?BUMPL.concat(FESTL[b._fk]):dog.speed<0.3&&Math.random()<0.15?FESTL.dog:FESTL[b._fk].concat(FESTL.all);return leastSaid(pool,b);}/* (a fan never repeats their own last line; the crowd's least lately heard comes next) */
/* (2026-12-25, the owner: "the most beautiful postive poetic inspiring thing", by their trade, what they do and the street: poems.js. S.plainTalk = true gives the plain talk back) */
/* (2026-12-28, the owner: "i want it to basically never repeat what someone is saying ... each street being a unique data set": js/talk. The older talk, the poems, the guide's facts and the job lines, is mixed in) */
function oldLine(b){const r=Math.random();if(r<0.3)return factLine(b.px,b.pz,Math.random()<0.25);if(r<0.55&&b.soc&&LIFE.line)return LIFE.line(b);const w=b.soc&&LIFE.who?LIFE.who(b):null;return poem(b,{act:actOf(b),group:w&&w.group,x:b.px,z:b.pz,h:CLK.h,sea:LIFE.sea?LIFE.sea():''});}
function lineFor(b,bump){if(b.line){const q=b.line(bump);if(q){b._said=q;return q;}}/* (2026-12-28: somebody of a street's scene, scenes.js) */const nt=human({x:b.px,z:b.pz,bump,kid:b.s<0.72,sea:LIFE.sea?LIFE.sea():'',old:()=>oldLine(b)});if(nt){b._said=nt;return nt;}if(!bump&&Math.random()<0.38){const f=factLine(b.px,b.pz,Math.random()<0.25);if(f&&f!==b._said){b._said=f;return f;}}/* (2026-12-27, the owner: "make animals and humans talk about fun facts ... of that specific place") */if(!S.plainTalk){const r=b.soc&&LIFE.who?LIFE.who(b):null,t=poem(b,{bump,act:actOf(b),group:r&&r.group,x:b.px,z:b.pz,h:CLK.h,sea:LIFE.sea?LIFE.sea():''});if(t)return t;}if(b.soc&&LIFE.line){const t=LIFE.line(b,bump);if(t)return t;}/* (a resident of the town's society, society.js: their own role's lines, by what they're doing, the hour, the weather, the place) */const k=actOf(b);if(k==='festival')return festLine(b,bump);if(k==='crowd')return leastSaid(bump?BUMPL:LINES.crowd.a.concat(FESTL.all,FESTL.critic),b);/* (any show's audience: the concert's common lines too) */if(bump&&Math.random()<0.6)return leastSaid(BUMPL,b);const L=LINES[k];if(!L||k==='walker'||Math.random()<0.22)return lineAt(b.px,b.pz);
  const pool=[...(L[hourKey()]||[]),...(L[hourKey()]||[]),...(L.a||[])];if(!pool.length)return lineAt(b.px,b.pz);
  let best=null,bt=1e9;for(const t of pool){const w=SAID.get(t)??-99;if(w<bt){bt=w;best=[t];}else if(w===bt)best.push(t);}const t=pick(best);SAID.set(t,++SN);return t;}
/* the gesture instead of a line: by what they're doing */
function gestureFor(b){const k=actOf(b);if(b.phones)return Math.random()<0.25?'wave':null;if(k==='doze')return null;/* (headphones on, asleep: she isn't heard) */
  if(k==='kids'||k==='dog'||k==='picnic')return pick(['wave','laugh','pat','wave']);if(k==='workout'||k==='jog')return pick(['thumb','wave',null]);
  if(k==='map')return pick(['shrug','point','shrug']);return pick(['wave','wave','shrug','point','pat','thumb','laugh','bow','nod']);}

// ---------------------------------------------------------------- the situations: placing, arriving, leaving
const SITS=[];const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4();
const inView=(x,y,z)=>{_v.set(x,y+1,z);return _fr.containsPoint(_v)&&_v.distanceTo(camera.position)<95;};
const open=(x,z)=>{const m=maskAt(x,z);return (m===M.WALK||m===M.PARK||m===M.FREE||m===M.RES||m===M.BRIDGE)&&!npcBody(x,z)&&!solidAt(x,z,heightAt(x,z)+0.6,0.22);};
/* (2026-12-21, the owner: "dont make NPCS walk through the buildings") how much of a straight walk is out on the roadway: the ways in and out
   that keep to the sidewalks and squares are taken first */
const roadOn=(x0,z0,x1,z1)=>{const d=hyp(x1-x0,z1-z0),n=Math.ceil(d/0.9);let k=0;for(let i=1;i<n;i++)if(maskAt(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n)===M.ROAD)k++;return k;};
const pathOk=(x0,z0,x1,z1)=>{const d=hyp(x1-x0,z1-z0),n=Math.ceil(d/0.9);for(let i=1;i<n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n,m=maskAt(x,z);if(m===M.BLD||m===M.WATER||npcBody(x,z))return false;}return true;};
/* what kind of place a point is, and which way someone there would face */
const DIRS=[...Array(12)].map((_,i)=>[Math.sin(i*TAU/12),Math.cos(i*TAU/12)]);
function classify(x,z){if(!open(x,z)||onTrack(x,z))return null;/* (2026-12-26: nobody settles on the railway) */const m=maskAt(x,z);let wat=-1,bld=-1,road=-1,bOpp=false;
  for(let i=0;i<12;i++){const [dx,dz]=DIRS[i];for(const r of [1.2,2.4,3.6]){const c=maskAt(x+dx*r,z+dz*r);if(c===M.WATER&&wat<0&&r<=2.4)wat=i;if(c===M.BLD&&bld<0&&r<=1.2)bld=i;if(c===M.ROAD&&road<0&&r<=2.4)road=i;}}
  if(bld>=0){const [dx,dz]=DIRS[bld];for(let r=2;r<6;r+=1)if(maskAt(x-dx*r,z-dz*r)===M.BLD)bOpp=true;}
  const face=i=>Math.atan2(DIRS[i][0],DIRS[i][1]);
  /* (to the very edge: the kerb, the quay's edge, a back to the wall) */const edge=(i,want,keep)=>{const [dx,dz]=DIRS[i];let r=0;while(r<3&&maskAt(x+dx*(r+0.1),z+dz*(r+0.1))!==want)r+=0.1;r=Math.max(0,r-keep);const ex=x+dx*r,ez=z+dz*r;return open(ex,ez)?[ex,ez]:[x,z];};
  if(wat>=0){const [ex,ez]=edge(wat,M.WATER,0.45);return {p:'quay',yaw:face(wat),x:ex,z:ez};}
  if(bld>=0){const [ex,ez]=edge(bld,M.BLD,0.42);return {p:bOpp?'lane':'wall',yaw:face(bld)+PI,x:ex,z:ez};}
  if(road>=0&&m===M.WALK){const [ex,ez]=edge(road,M.ROAD,0.3);return {p:'curb',yaw:face(road),x:ex,z:ez};}
  if(m===M.PARK)return {p:'park',yaw:Math.random()*TAU};
  let ok=0;for(const [dx,dz] of DIRS){if(open(x+dx*3.5,z+dz*3.5))ok++;}if(ok>=11)return {p:'square',yaw:Math.random()*TAU};
  return {p:'walk',yaw:Math.random()*TAU};}
/* (2026-12-01) dry ground: not in the water, nor on a bank that drops below the water beside it (a pond's sloping edge): people were
   placed there, sunk to the waist, their legs showing pale through the water */
function dryAt(x,z){if(maskAt(x,z)===M.WATER)return false;const y=heightAt(x,z);for(const [dx,dz] of DIRS)for(const r of [0.6,1.3]){const qx=x+dx*r,qz=z+dz*r;if(maskAt(qx,qz)===M.WATER&&y<waterYAt(qx,qz)+0.15)return false;}return true;}
/* where someone at a wall or on a quay really is (camcol, the drawn town): the façades stand a little proud of the map's outlines, so a
   back to the wall was inside the shop front, and steps, stoops, plinths and a quay's raised kerb aren't in the ground's height. At a wall:
   rays toward it at rising heights from the street (the middle of five side by side, so a post or a bin doesn't count) give its profile;
   a sitter takes a step with room above it (a tread 0.3 m deep or more, its top near a seat's height), anyone else stands out in front
   of whatever stands furthest out (a bulkhead, a plinth, the steps). On a quay, up on whatever is under them (rays from the land behind:
   the highest one still stopped short of the spot is its top). yaw: the act's (back to the wall, or facing the water) */
function placeOn(x,z,yaw,pl,keep,sit,scan){let gy=heightAt(x,z);if(!camColReady()||(pl!=='wall'&&pl!=='lane'&&pl!=='quay'))return [x,gy,z];
  const fx=Math.sin(yaw),fz=Math.cos(yaw),lx=Math.cos(yaw),lz=-Math.sin(yaw);
  if(pl==='quay'){if(sit){/* (sitting with their legs over: on the very edge, the quay's face found by a ray back at it from over the water,
      under the deck; a bank with no face: where the ground drops away) */let e=-1;{const t=camRay(x+fx*2.2,gy-0.35,z+fz*2.2,-fx,0,-fz,3.2);if(t<3.2)e=2.2-t;}
      if(e<0||e>1.6){e=-1;for(let r=0;r<=1.6;r+=0.05)if(heightAt(x+fx*r,z+fz*r)<gy-0.3){e=r;break;}}
      if(e>0.12){const r=e-0.12;x+=fx*r;z+=fz*r;gy=Math.max(heightAt(x,z),gy);}}
    let top=1e9;const L=1.6;for(const a of [0,0.5,-0.5]){const ca=Math.cos(a),sa=Math.sin(a),rx=fx*ca-fz*sa,rz=fx*sa+fz*ca,px=x-rx*L,pz=z-rz*L;let h=0;
      for(let k=1;k<=20;k++){const hh=k*0.05;if(camRay(px,gy+hh,pz,rx,0,rz,L+0.1)<L+0.04)h=hh;else break;}top=Math.min(top,h);}
    return [x,gy+(top>=0.99?0:top),z];}/* (a full metre and more: a wall, not a kerb) */
  const D=2.6,O5=[-0.6,-0.3,0,0.3,0.6];
  const prof=(x,z)=>{const gy=heightAt(x,z),ox=x+fx*D,oz=z+fz*D,T=[],T5=[];for(let k=1;k<=30;k++){const ts=O5.map(o=>camRay(ox+lx*o,gy+k*0.05,oz+lz*o,-fx,0,-fz,5));T5.push(ts);T.push(ts.slice().sort((p,q)=>p-q)[2]);}return {gy,ox,oz,T,T5};};
  if(sit)for(const u of scan?[0,0.8,-0.8,1.6,-1.6,2.4,-2.4,3.2,-3.2]:[0]){/* (alone: a doorstep within a few metres along the wall will do) */
    const {gy,ox,oz,T,T5}=prof(x+lx*u,z+lz*u);let best=null;
    for(let i=1;i<12;i++){const t0=T[i];if(t0>=5||!(T[i+1]>t0+0.28&&T[i+1]<t0+0.9))continue;let ok=true;for(let j=i+1;j<Math.min(30,i+19);j++)if(T[j]<t0+0.28){ok=false;break;}
      for(let o=0;o<5&&ok;o++)if(Math.abs(T5[i][o]-t0)>0.1||T5[i+1][o]<t0+0.28)ok=false;/* (a step as wide as a seat: 1.2 m of it, not a sign board or a bin) */
      const h=(i+1)*0.05+0.025;if(ok&&(!best||Math.abs(h-0.45)<Math.abs(best.h-0.45)))best={h,t:t0};}
    if(best){const sd=best.t+0.17;return [ox-fx*sd,gy+best.h,oz-fz*sd];}}/* (on the step, a little back from its edge) */
  const {ox,oz,T}=prof(x,z);let tm=5;for(const t of T)tm=Math.min(tm,t);const sd=clamp(tm-keep,0.2,D),nx=ox-fx*sd,nz=oz-fz*sd;return [nx,heightAt(nx,nz),nz];}
/* the benches (models.js): a coarse grid, built on first use */
let BG=null;function benches(x,z,r0,r1){if(!BG){BG=new Map();for(const m of MODEL_LIST){if(m.k!=='street_bench')continue;const k=Math.floor(m.x/40)*4096+Math.floor(m.z/40);let a=BG.get(k);if(!a)BG.set(k,a=[]);a.push(m);}}
  const out=[],gx=Math.floor(x/40),gz=Math.floor(z/40),n=Math.ceil(r1/40);for(let i=gx-n;i<=gx+n;i++)for(let j=gz-n;j<=gz+n;j++){const a=BG.get(i*4096+j);if(a)for(const m of a){const d=hyp(m.x-x,m.z-z);if(d>r0&&d<r1&&!m.used)out.push(m);}}return out;}
const season=()=>S.weather==='snow'||VIBE.wx==='snow'?'winter':VIBE.wx||'fall';
const hourIn=(h,[a,b])=>a<=b?h>=a&&h<b:h>=a||h<b;
function fits(a,pl){if(!a.at.split(' ').includes(pl))return false;if(!hourIn(CLK.h,a.h))return false;const w=S.weather||'clear';
  if(a.wx==='rain'&&w!=='rain')return false;if(a.wx==='snow'&&season()!=='winter')return false;if(a.wx==='clear'&&w!=='clear')return false;
  if(a.wx==='dry'&&(w==='rain'||(season()==='winter'&&a.at.includes('park')&&a.r.some(r=>r.b==='grass'))))return false;
  if(a.sun&&(CLK.h<9||CLK.h>17||w!=='clear'))return false;if(SITS.filter(s=>s.a===a).length>=(a.n[1]>2?1:2))return false;return true;}
/* a person for a role: kit and look by the act (an old man, a kid, a suit), headphones, an instrument, the thing in hand's colour */
let PS=9100;
function mkBody(a,ro){const r=seeded(++PS*131+7),fem=r()<0.5;const kit=ro.suit?(fem?'dress':'suit'):ro.kid?(fem?'casual':'man'):pick(fem?['woman','casual','dress','woman']:['man','man','casual2','hoodie']);
  const b=new Body(r,{kit,prop:null,scarf:r()<0.35,s:ro.kid?0.6+r()*0.06:1,inst:ro.inst||null,age:ro.old?0.95:undefined,ult:0});b.cap=ro.kid?0:b.cap;b.phones=!!ro.ph&&!ro.kid;if(ro.waiter){b.look.a[2]=0xf2f0ea;b.look.b[1]=0x141416;}b.noLife=false;
  return b;}
function ready(){return FLAT&&['man','woman','casual','suit','dress'].every(k=>PEOPLE.kits[k]);}
/* where each member stands (or sits), round the spot: x, z, yaw; seat: the seat top for a bench */
function layout(a,n,x,z,yaw,bench){const L=[],fx=Math.sin(yaw),fz=Math.cos(yaw),lx=Math.cos(yaw),lz=-Math.sin(yaw);
  if(bench){const s=bench.s||0.8,y=bench.y+0.45*s,off=n===1?[(Math.random()-0.5)*0.8]:n===2?[-0.42,0.42]:[-0.62,0,0.62];
    if(a.front){for(let i=0;i<n;i++)L.push({x:bench.x+fx*1.12,z:bench.z+fz*1.12,yaw:yaw+PI});return L;}/* (push-ups against it: facing the bench, a step off) */
    for(let i=0;i<n;i++){const o=off[i]*s/0.8;L.push({x:bench.x+lx*o+fx*0.03,z:bench.z+lz*o+fz*0.03,yaw,seat:[bench.x+lx*o+fx*0.03,y,bench.z+lz*o+fz*0.03]});}return L;}
  const lay=a.lay;
  if(lay==='circle'||(lay==='show'&&false)){const rr=n<=2?0.55:0.6+n*0.08;for(let i=0;i<n;i++){const t=i/n*TAU+Math.random()*0.3,px=x+Math.sin(t)*rr,pz=z+Math.cos(t)*rr;L.push({x:px,z:pz,yaw:Math.atan2(x-px,z-pz)});}}
  else if(lay==='pair'||lay==='face'){const d=lay==='face'?0.62:0.5;L.push({x:x-fx*d,z:z-fz*d,yaw});L.push({x:x+fx*d,z:z+fz*d,yaw:yaw+PI+(Math.random()-0.5)*0.4});for(let i=2;i<n;i++){const s=i%2?1:-1;L.push({x:x+lx*s*1.1-fx*0.2*i,z:z+lz*s*1.1-fz*0.2*i,yaw:yaw+(i%2?PI:0)});}}
  else if(lay==='shoot'){L.push({x:x-fx*1.6,z:z-fz*1.6,yaw});L.push({x:x+fx*0.6,z:z+fz*0.6,yaw:yaw+PI});}
  else if(lay==='chess'){L.push({x:x-fx*0.45,z:z-fz*0.45,yaw,ch:1});L.push({x:x+fx*0.45,z:z+fz*0.45,yaw:yaw+PI,ch:1});for(let i=2;i<n;i++){const s=i%2?1:-1,px=x+lx*s*0.85,pz=z+lz*s*0.85;L.push({x:px,z:pz,yaw:Math.atan2(x-px,z-pz)});}}
  else if(lay==='show'){L.push({x,z,yaw});for(let i=1;i<n;i++){const t=(i-1)/Math.max(1,n-2)*1.6-0.8+(Math.random()-0.5)*0.25,rr=2.1+Math.random()*0.7,px=x+Math.sin(yaw+t)*rr,pz=z+Math.cos(yaw+t)*rr;L.push({x:px,z:pz,yaw:Math.atan2(x-px,z-pz)});}}
  else if(lay==='hand'){/* (2026-12-21) two side by side for a walk along the spot's sideways (moveOn 'hand') */for(let i=0;i<n;i++){const sd=i?1:-1;L.push({x:x+fx*0.28*sd,z:z+fz*0.28*sd,yaw:yaw+PI/2});}}
  else if(lay==='line'){for(let i=0;i<n;i++){const o=(i-(n-1)/2)*(a.r[0].b==='stand'?0.95:0.75);L.push({x:x+lx*o,z:z+lz*o,yaw:yaw+(a.r[0].b==='stand'?(Math.random()-0.5)*0.3:0)});}}
  else for(let i=0;i<n;i++)L.push({x:x+(i?(Math.random()-0.5)*2:0),z:z+(i?(Math.random()-0.5)*2:0),yaw:yaw+(Math.random()-0.5)*0.6});
  return L;}
/* a way in (or out) from out of sight: a point 12-24 m off with a clear straight walk to the spot */
function wayOff(x,z,away){let best=null,bs=-1e9;for(let k=0;k<14;k++){const t=Math.random()*TAU,d=R(12,24),ex=x+Math.sin(t)*d,ez=z+Math.cos(t)*d;if(!open(ex,ez)||!pathOk(ex,ez,x,z)||behindFace(ex,ez))continue;
    const vis=inView(ex,heightAt(ex,ez),ez),dm=hyp(ex-dog.pos.x,ez-dog.pos.z),sc=(vis?-50:0)+dm*0.3+(away?0:Math.random()*4)-roadOn(x,z,ex,ez)*1.5;if(sc>bs){bs=sc;best=[ex,ez,vis];}}return best;}
function spawn(direct){const a0=performance.now();let x,z,cl,bench=null;
  const rr=direct?R(6,70):R(18,72),t=Math.random()*TAU;
  if(Math.random()<0.35){const B=benches(dog.pos.x,dog.pos.z,direct?5:16,72);if(B.length){bench=pick(B);x=bench.x;z=bench.z;cl={p:'bench',yaw:bench.ry};
      if(SITS.some(s=>hyp(s.x-x,s.z-z)<5))return false;for(const b of SHOWN)if(Math.abs(b.px-x)<1.4&&Math.abs(b.pz-z)<1.4)return false;}}
  if(!cl){x=dog.pos.x+Math.sin(t)*rr;z=dog.pos.z+Math.cos(t)*rr;cl=classify(x,z);if(!cl)return false;if(cl.x!==undefined){x=cl.x;z=cl.z;}if(SITS.some(s=>hyp(s.x-x,s.z-z)<7))return false;}
  const C=ACTS.filter(a=>fits(a,cl.p));if(!C.length)return false;let tw=0;for(const a of C)tw+=a.w;let u=Math.random()*tw,a=C[0];for(const c of C){u-=c.w;if(u<=0){a=c;break;}}
  const n=bench?Math.min(a.n[1],a.front?1:3):a.n[0]+Math.floor(Math.random()*(a.n[1]-a.n[0]+1));const L=layout(a,n,x,z,cl.yaw+(a.fw?PI:0),bench);/* (fw: facing the wall, a window cleaner) */
  for(const p of L){if(!p.seat&&(!open(p.x,p.z)||onTrack(p.x,p.z)||!dryAt(p.x,p.z)||behindFace(p.x,p.z)))return false;/* (2026-12-21: and not behind a dressed front, which stands out past its footprint) */for(const b of SHOWN)if(hyp(b.px-p.x,b.pz-p.z)<0.55)return false;}
  const way=direct?null:wayOff(x,z,false);if(!direct&&(!way||way[2]))return false;/* (nowhere to come from unseen: not here, not now) */
  const s={a,x,z,yaw:cl.yaw,pl:cl.p,y:heightAt(x,z),t:0,dur:a.dur?R(a.dur[0],a.dur[1]):R(70,260),mem:[],bench,st:'on'};if(bench)bench.used=s;
  L.forEach((p,i)=>{const ro=a.r[Math.min(i,a.r.length-1)],b=mkBody(a,ro);const m={b,ro,i,p,own:1,y:p.seat?p.seat[1]:heightAt(p.x,p.z),cs:Array.isArray(ro.c)?ro.c:[ro.c],ci:Math.floor(Math.random()*9),cT:R(5,14),st:'on',x:p.x,z:p.z,yaw:p.yaw,wait:i*R(0.4,0.9)};
    b.act=i>0&&a.aud?a.aud:a.L;m.b.t=Math.random()*5;
    if(!direct){m.st='in';m.x=way[0]+(Math.random()-0.5)*1.2;m.z=way[1]+(Math.random()-0.5)*1.2;m.yaw=Math.atan2(p.x-m.x,p.z-m.z);}
    if(ro.dog){m.dog=new Body(seeded(++PS*17+3),{kit:'shiba',scarf:false,s:0.85+Math.random()*0.25,look:{a:[0,0,pick([0xc0743a,0x2a2420,0xe0d2b8,0x8a5a34])],b:[0xf0e6d8,0,0]}});m.dx=m.x;m.dz=m.z;m.dyaw=m.yaw;m.dst='walk';m.dT=0;}
    if(ro.carry){m.kid=new Body(seeded(++PS*29+1),{kit:Math.random()<0.5?'casual':'man',prop:null,scarf:false,s:0.56});m.kid.cap=0;m.kid.act='kid';m.kid.noPull=1;}
    s.mem.push(m);});
  SITS.push(s);NL.spawnMs=(NL.spawnMs||0)*0.9+(performance.now()-a0)*0.1;return true;}
/* each member's clip now: its list in turn, or the moving clip */
const BASE_STAND={stand:'idle',sit:'sit',curb:'curb',grass:'sitG',kneel:'tieShoe'};
const SEATR={sit:['rise',0.36],curb:['riseC',0.4],grass:['riseG',0.15]};
function stride(b){const K=PEOPLE.kits[b.kit];return (K&&K.stride)||1.3;}
function showB(b,x,y,z,yaw,pitch=0,roll=0){const cd=hyp(x-camera.position.x,y-camera.position.y,z-camera.position.z);if(cd>130){b.hide();return false;}return b.show(x,y,z,yaw,cd,pitch,roll);}
function walkTo(m,tx,tz,dt,sp=1.15){const dx=tx-m.x,dz=tz-m.z,d=hyp(dx,dz);if(d<0.12)return true;const ta=Math.atan2(dx,dz);m.yaw+=angDiff(m.yaw,ta)*Math.min(1,dt*5);const k=Math.max(0,Math.cos(angDiff(m.yaw,ta))),st=Math.min(d,sp*k*dt);
  const nx=m.x+Math.sin(m.yaw)*st,nz=m.z+Math.cos(m.yaw)*st;if(!npcBody(nx,nz)){m.x=nx;m.z=nz;}else m.stuck=(m.stuck||0)+dt;m.mv=st/Math.max(dt,1e-3);return false;}
const turnTo=(m,yaw,dt)=>{m.yaw+=angDiff(m.yaw,yaw)*Math.min(1,dt*4);return Math.abs(angDiff(m.yaw,yaw))<0.08;};
function seatPos(m,s){const b=m.b,p=m.p;if(m.ro.b==='sit'&&p.seat){const o=seatAt(b,'sit',p.seat[0],p.seat[1],p.seat[2],p.yaw,[]);return o||[p.x,m.y,p.z];}if(m.ro.b==='grass'){const o=seatAt(b,'sitG',p.x,heightAt(p.x,p.z)+0.03,p.z,p.yaw,[]);return o||[p.x,m.y,p.z];}
  if(p.ch){/* chess: a seat brought along (a folding stool, seen as sitting on air no more than a café chair) */const y=heightAt(p.x,p.z);return [p.x,y,p.z];}return s&&s.pl?placeOn(p.x,p.z,s.yaw,s.pl,m.ro.b==='stand'?0.36:0.3,m.ro.b==='curb',s.mem.length===1):[p.x,heightAt(p.x,p.z),p.z];}
function updMem(s,m,dt){const b=m.b,ro=m.ro,sb=SEATR[ro.b]||(m.p.ch?SEATR.sit:null);let clip=null,x=m.x,y,z=m.z,yaw=m.yaw,rate=1;
  if(!b.ready){b.hide();return;}if(m.own&&!b.fl){if(!flatLook(b,{noB:true,lay:ro.lay,waiter:ro.waiter,clips:[].concat(ro.c,ro.mc||'walk',sb?sb[0]:'idle',BASE_STAND[ro.b]||'idle',ro.carry?['walkKid','carryKid']:[],ro.mv==='hand'?['walkHandR','walkHandL']:[])}))return;}
  if(m.st==='in'){if((m.wait-=dt)>0){b.hide();if(m.dog)m.dog.hide();return;}const sp=ro.kid?1.4:1.15;m.mv=0;
    /* walking in to the spot (a seated one: to just in front of the seat, then sits down) */const so=sb;const ps=m.ps||(m.ps=seatPos(m,s));const fo=so?so[1]*b.s:0,tx=ps[0]+Math.sin(m.p.yaw)*fo,tz=ps[2]+Math.cos(m.p.yaw)*fo;
    if(walkTo(m,tx,tz,dt,sp)||m.stuck>4){m.x=tx;m.z=tz;m.st=so?'down':'turn';m.sT=0;}clip=ro.carry?'walkKid':ro.mc&&ro.mv!=='pace'&&ro.mv!=='creep'?ro.mc:'walk';rate=m.mv/stride(b);y=heightAt(m.x,m.z);}
  if(m.st==='turn'){if(turnTo(m,m.p.yaw,dt)){m.st='on';}clip=ro.carry?'carryKid':BASE_STAND[ro.b]||'idle';x=m.x;z=m.z;y=m.ps&&!SEATR[ro.b]?m.ps[1]:heightAt(x,z);yaw=m.yaw;}
  if(m.st==='down'){/* sitting down: the stand-up clip played backwards, the hips over the seat */if(!turnTo(m,m.p.yaw,dt)&&m.sT===0){clip='idle';y=heightAt(m.x,m.z);}
    else{const r=sb[0],K=PEOPLE.kits[b.kit],dur=K.clips[r]?K.clips[r].dur:1.1;if(m.sT===0){b.play(r,0,1,true);b.t=dur*0.999;}m.sT+=dt;clip=r;rate=-1;const ps=m.ps;x=ps[0];y=ps[1];z=ps[2];yaw=m.p.yaw;if(m.sT>=dur*0.98){m.st='on';m.cT=R(4,12);}}}
  if(m.st==='on'){const ps=m.ps||(m.ps=seatPos(m,s));x=ps[0];y=ps[1];z=ps[2];yaw=m.p.yaw;m.x=x;m.z=z;m.yaw=yaw;
    if((m.cT-=dt)<=0){m.ci++;m.cT=R(5,14);}clip=m.cs[ro.sync?Math.floor(s.t/9)%m.cs.length:m.ci%m.cs.length];
    if(ro.mv){({x,z,yaw,clip,rate}=moveOn(s,m,dt,clip));y=heightAt(x,z);}
    if(ro.sync)b.t=s.t;}
  if(m.st==='up'){/* standing up, then away */const r=sb?sb[0]:null;if(!r){m.st='out';}else{const K=PEOPLE.kits[b.kit],dur=K.clips[r]?K.clips[r].dur:1.1;if(m.sT===0)b.play(r,0,1,true);m.sT+=dt;clip=r;const ps=m.ps;x=ps[0];y=ps[1];z=ps[2];yaw=m.p.yaw;
      if(m.sT>=dur*0.97){const fo=sb[1]*b.s;m.x=ps[0]+Math.sin(yaw)*fo;m.z=ps[2]+Math.cos(yaw)*fo;m.yaw=yaw;m.st='out';}}}
  if(m.st==='out'){if(!m.ex){const w=wayOff(m.x,m.z,true);m.ex=w?[w[0],w[1]]:[m.x+Math.sin(m.yaw+PI)*20,m.z+Math.cos(m.yaw+PI)*20];m.leg=0;}
    const done=walkTo(m,m.ex[0],m.ex[1],dt,ro.kid?1.4:1.2)||(m.stuck||0)>3;x=m.x;z=m.z;y=heightAt(x,z);yaw=m.yaw;clip=ro.carry?'walkKid':ro.mc&&ro.mv!=='pace'&&ro.mv!=='creep'?ro.mc:'walk';rate=m.mv/stride(b);
    if(done){const seen=inView(x,y,z);if(!seen||m.leg>40){/* (2026-12-01, the owner: "fix the bug where the people just disappear": they were let go in plain sight after four legs, or once 55 m off; now only out of view (or past 95 m), and on and on until then) */m.st='gone';b.hide();if(m.dog)m.dog.hide();if(m.kid)m.kid.hide();return;}
      m.leg++;m.stuck=0;const t=m.yaw+(Math.random()-0.5)*0.8;let ok=false,br=1e9;for(let k=0;k<8&&br>0;k++){const a=t+(k?(Math.random()-0.5)*2.4:0),ex=m.x+Math.sin(a)*12,ez=m.z+Math.cos(a)*12;if(open(ex,ez)&&pathOk(m.x,m.z,ex,ez)){const rc=roadOn(m.x,m.z,ex,ez);if(rc<br){br=rc;m.ex=[ex,ez];ok=true;}}}if(!ok)m.ex=[m.x+Math.sin(t)*12,m.z+Math.cos(t)*12];}}/* (2026-12-21: of the ways on, the one with the least roadway) *//* (still in sight: on a little further) */
  if(m.st==='gone')return;
  if(y===undefined)y=heightAt(x,z);
  b.play(clip,dt,rate);if(!showB(b,x,y,z,yaw)){if(m.dog)m.dog.hide();if(m.kid)m.kid.hide();return;}
  if(ro.stroller&&(clip==='cartPush'||clip==='cartIdle')){const px=x+Math.sin(yaw)*0.98,pz=z+Math.cos(yaw)*0.98;STROLLER.add(px,heightAt(px,pz),pz,yaw,0,0,1,STROLLC[(m.b.sid||PS)%STROLLC.length]);}/* (2026-12-21: the pram ahead of them) */
  if(m.kid&&m.kid.ready){m.kid.play('onShoulders',dt);b.hand(5,_w);const KK=PEOPLE.kits[m.kid.kit],ks=m.kid.s*((KK&&KK.ks)||1);m.kid.show(_w.x-Math.sin(yaw)*0.35,_w.y+0.4-0.56*ks,_w.z-Math.cos(yaw)*0.35,/* (2026-12-27: behind the big round head and over it, not before the face) */yaw,hyp(_w.x-camera.position.x,_w.z-camera.position.z));}
  if(m.dog)dogUpd(s,m,dt,x,y,z,yaw);}
/* moving acts: pacing on the phone, carrying boxes to and fro, creeping along with a broom, skating, kids playing tag */
function moveOn(s,m,dt,clip){const ro=m.ro,p=m.p,b=m.b;if(!m.mo){m.mo={t:0,dir:1,u:0,tg:null};}const o=m.mo;o.t+=dt;let x=m.x,z=m.z,yaw=m.yaw,rate=1;
  if(ro.mv==='pace'||ro.mv==='creep'||ro.mv==='skate'){const len=ro.mv==='creep'?7:ro.mv==='skate'?9:4.5,sp=ro.mv==='creep'?0.22:ro.mv==='skate'?2.1:1.0,lx=Math.cos(p.yaw),lz=-Math.sin(p.yaw);
    if(ro.mv==='pace'&&o.hold>0){o.hold-=dt;return {x,z,yaw,clip,rate};}
    const stp=ro.mv==='creep'?((o.t%4.5)>3.6?1:0):1;if(!stp)return {x,z,yaw,clip,rate};
    o.u+=o.dir*(ro.mv==='creep'?0.55:sp)*dt;if(Math.abs(o.u)>len/2||!open(p.x+lx*o.u,p.z+lz*o.u)||behindFace(p.x+lx*o.u,p.z+lz*o.u)){o.dir*=-1;o.u=clamp(o.u,-len/2,len/2);if(ro.mv==='pace')o.hold=R(1.5,5);if(ro.mv==='skate')o.ol=0.8;}
    const tx=p.x+lx*o.u,tz=p.z+lz*o.u,ty=Math.atan2(lx*o.dir,lz*o.dir);x=tx;z=tz;yaw=m.yaw+angDiff(m.yaw,ro.mv==='creep'?p.yaw:ty)*Math.min(1,dt*5);m.x=x;m.z=z;m.yaw=yaw;
    if(ro.mv==='pace')clip=ro.mc,rate=sp/stride(b);if(ro.mv==='creep')clip='walk',rate=0.55/stride(b);if(ro.mv==='skate'){clip=o.ol>0?'ollie':'skate';o.ol=(o.ol||0)-dt;}}
  else if(ro.mv==='hand'){/* (2026-12-21, the owner: "...more animations") hand in hand: the first sets the pace along the spot's sideways
      (along the street or the quay), the other a shoulder beside; a stop now and then to talk; back the other way at a wall or after 6 m */
    const L0=s.mem[0],lx=Math.cos(s.yaw),lz=-Math.sin(s.yaw),fx=Math.sin(s.yaw),fz=Math.cos(s.yaw);let H=s.hand;if(!H)H=s.hand={u:0,dir:1,hold:R(1,3)};
    const at=(u,sd)=>[s.x+lx*u+fx*0.28*sd,s.z+lz*u+fz*0.28*sd];
    if(m===L0){if(H.hold>0)H.hold-=dt;else{const nu=H.u+H.dir*0.95*dt,a=at(nu,-1),c=at(nu,1);if(Math.abs(nu)>6||!open(a[0],a[1])||!open(c[0],c[1])||behindFace(a[0],a[1])||behindFace(c[0],c[1])){H.dir*=-1;H.hold=R(2,7);}else H.u=nu;}}
    const sd=m===L0?-1:1,P=at(H.u,sd),k=Math.min(1,dt*4);x=m.x+(P[0]-m.x)*k;z=m.z+(P[1]-m.z)*k;m.x=x;m.z=z;
    const hx=lx*H.dir,hz=lz*H.dir,hd=Math.atan2(hx,hz),walking=H.hold<=0;yaw=m.yaw+angDiff(m.yaw,walking?hd:hd+sd*0.9)*Math.min(1,dt*4);m.yaw=yaw;/* (stopped: half turned to each other) */
    if(walking){const px=-fx*sd,pz=-fz*sd,rx=-Math.cos(hd),rz=Math.sin(hd);clip=px*rx+pz*rz>0?'walkHandR':'walkHandL';rate=0.95/stride(b);}}
  else if(ro.mv==='tag'){/* kids: run to a spot near the middle, stop, run again (it's somebody's turn) */if(!o.tg||hyp(o.tg[0]-m.x,o.tg[1]-m.z)<0.4){if((o.w=(o.w??R(0,2))-dt)>0)return {x,z,yaw,clip:'laugh',rate};o.w=R(0.4,2.4);for(let k=0;k<6;k++){const a=Math.random()*TAU,r=Math.random()*4.5,tx=s.x+Math.sin(a)*r,tz=s.z+Math.cos(a)*r;if(open(tx,tz)&&pathOk(m.x,m.z,tx,tz)){o.tg=[tx,tz];break;}}if(!o.tg)o.tg=[s.x,s.z];}
    walkTo(m,o.tg[0],o.tg[1],dt,2.6);if(m.stuck>0.4){m.stuck=0;o.tg=null;m.mv=0;}/* (2026-12-12: a wall in the way: another spot, not running on the spot into it) */x=m.x;z=m.z;yaw=m.yaw;clip='run';const K=PEOPLE.kits[b.kit];rate=m.mv/((K&&K.runStride)||2.6);}
  return {x,z,yaw,clip,rate};}
/* the dogs: on a lead a metre ahead (pulling, sniffing), or out after the ball and back */
function dogUpd(s,m,dt,x,y,z,yaw){const D=m.dog;if(!D.ready){D.hide();return;}const K=PEOPLE.kits.shiba,fx=Math.sin(yaw),fz=Math.cos(yaw),b=m.b;let tx,tz,clip='idle',rate=1;
  if(m.ro.dog==='ball'&&m.st==='on'){if(!/^(wait|throw|out|back)$/.test(m.dst)){m.dst='wait';m.dT=R(0.5,2);}m.dT-=dt;if(m.dst==='wait'&&m.dT<=0){m.dst='throw';m.dT=0.9;}
    if(m.dst==='throw'){m.cs=['throw'];if(m.dT<=0){m.dst='out';const a=yaw+(Math.random()-0.5)*0.9;m.bx=x+Math.sin(a)*R(6,9);m.bz=z+Math.cos(a)*R(6,9);if(!open(m.bx,m.bz)){m.bx=x+fx*4;m.bz=z+fz*4;}m.cs=['idle'];}}
    if(m.dst==='out'){tx=m.bx;tz=m.bz;if(hyp(tx-m.dx,tz-m.dz)<0.3){m.dst='back';}}
    else if(m.dst==='back'){tx=x+fx*0.7;tz=z+fz*0.7;if(hyp(tx-m.dx,tz-m.dz)<0.3){m.dst='wait';m.dT=R(1.5,3.5);}}
    else{tx=x+fx*0.7;tz=z+fz*0.7;}}
  else{const ah=m.ro.dog==='sit'?0.6:1.3;tx=x+fx*ah+fz*0.35;tz=z+fz*ah-fx*0.35;}
  const dx=tx-m.dx,dz=tz-m.dz,d=hyp(dx,dz),sp=m.dst==='out'||m.dst==='back'?4.5:Math.min(3,d*3);
  if(d>0.05){const st=Math.min(d,sp*dt);m.dx+=dx/d*st;m.dz+=dz/d*st;m.dyaw+=angDiff(m.dyaw,Math.atan2(dx,dz))*Math.min(1,dt*6);}
  const mv=d>0.05?sp:0;if(mv>2.5)clip='gallop',rate=mv/((K&&K.stride)||1.3)/2.2;else if(mv>0.2)clip='walk',rate=mv/((K&&K.stride)||1.3);else{clip=m.ro.dog==='pull'?'sniff':'idle';m.dyaw+=angDiff(m.dyaw,yaw)*Math.min(1,dt*2);}
  D.play(clip,dt,rate);const dy=heightAt(m.dx,m.dz);if(D.show(m.dx,dy,m.dz,m.dyaw,hyp(m.dx-camera.position.x,m.dz-camera.position.z))&&m.ro.dog==='pull'){b.prop='leash';b.leash=D;}else{b.leash=null;}}
function endSit(s){for(const m of s.mem){m.b.hide();if(m.dog)m.dog.hide();if(m.kid)m.kid.hide();}if(s.bench&&s.bench.used===s)s.bench.used=null;SITS.splice(SITS.indexOf(s),1);}
let spT=0,lastX=1e9,lastZ=1e9,fill=true;
function tickSits(dt){spT-=dt;
  if(hyp(dog.pos.x-lastX,dog.pos.z-lastZ)>40){for(const s of SITS.slice())if(hyp(s.x-dog.pos.x,s.z-dog.pos.z)>80)endSit(s);fill=true;}lastX=dog.pos.x;lastZ=dog.pos.z;/* (a jump: the far ones go, the spot fills at once) */
  if(fill&&!NL.held){let k=0;while(SITS.length<NQ&&k++<60)spawn(true);fill=false;}
  else if(spT<=0&&SITS.length<NQ&&!NL.held){spT=0.4;for(let k=0;k<6&&!spawn(false);k++);NL.tries=(NL.tries||0)+1;}
  for(const s of SITS.slice()){s.t+=dt;const dm=hyp(s.x-dog.pos.x,s.z-dog.pos.z);
    if(dm>110&&!inView(s.x,s.y,s.z)){endSit(s);continue;}
    if(s.st==='on'&&s.t>s.dur&&!s.mem.some(m=>m.b.rT>0)){s.st='leave';for(const m of s.mem){m.lw=R(0,2.5)+(s.a.lay==='solo'?0:0);}}
    if(s.st==='leave')for(const m of s.mem){if(m.st==='on'||m.st==='turn'){if((m.lw-=dt)<=0){m.st=(SEATR[m.ro.b]||m.p.ch)&&m.ps?'up':'out';m.sT=0;if(m.ro.b==='kneel'||m.ro.b==='stand')m.st='out';}}}
    for(const m of s.mem)if(m.st!=='gone')updMem(s,m,dt);
    if(s.mem.every(m=>m.st==='gone'))endSit(s);}}
/* event people (events.js) handed over to leave: their own seat, then away like anyone (and the next one walks in) */
const HAND=[];
LIFE.leave=(b,x,y,z,yaw,base)=>{if(!ready()||!b.ready)return false;const ro={b:base==='sit'?'sit':base==='sitG'?'grass':'stand',c:'idle'};
  const m={b,ro,p:{x,z,yaw},ps:[x,y,z],x,z,yaw,st:SEATR[ro.b]?'up':'out',sT:0,cs:[base],ci:0,cT:9,i:0};HAND.push({s:{x,z,t:0,a:{lay:'solo'}},m});return true;};
LIFE.arrive=(b,x,y,z,yaw,base,done)=>{if(!ready())return false;const ro={b:base==='sit'?'sit':base==='sitG'?'grass':'stand',c:'idle'},w=wayOff(x,z,false);if(!w||w[2])return false;
  const m={b,ro,p:{x,z,yaw},ps:[x,y,z],x:w[0],z:w[1],yaw:0,st:'in',wait:0,cs:[base],ci:0,cT:9,i:0,done};HAND.push({s:{x,z,t:0,a:{lay:'solo'}},m});return true;};
function tickHand(dt){for(let i=HAND.length-1;i>=0;i--){const h=HAND[i],m=h.m;updMem(h.s,m,dt);if(m.st==='on'||m.st==='gone'){HAND.splice(i,1);if(m.st==='on'&&m.done)m.done();}}}

// ---------------------------------------------------------------- talking: X by anyone (and the bump)
const pr=document.createElement('div');pr.className='mk-prompt';pr.style.opacity=0;pr.innerHTML='<b>X</b> talk';document.body.appendChild(pr);
let cand=null,scanT=0,coolT=0;
/* the concert's fans who are talking or were bumped (festival.js poses them, not Body.play, so LIFE.fn never runs for them): turned to Miko
   while they speak (b.yo: the 2D figure faces her), then back to the stage; their reaction clip (b.rc); the shove's step easing back (b.ox, b.oz) */
const FT=new Set();
function tickFans(dt){for(const b of FT){if(b.rT>0){b.rT-=dt;if(b.px!==undefined){const ta=angDiff(b.yaw-(b.yo||0),Math.atan2(dog.pos.x-b.px,dog.pos.z-b.pz));b.yo=(b.yo||0)+(clamp(ta,-2.8,2.8)-(b.yo||0))*Math.min(1,dt*4);}
    const r=REACT.stand[b.rk];b.rc=r&&flatHas(b,r)?r:null;}
  else{b.rc=null;b.yo=(b.yo||0)*Math.max(0,1-dt*2.2);if(Math.abs(b.yo)<0.01)b.yo=0;}
  if(b.ox||b.oz){const k=Math.max(0,1-dt*0.7);b.ox*=k;b.oz*=k;if(Math.abs(b.ox)+Math.abs(b.oz)<0.004)b.ox=b.oz=0;}
  if(b.rT<=0&&!b.yo&&!b.ox&&!b.oz)FT.delete(b);}}const PMAP=new WeakMap();let pmT=0;
function personOf(b){return PMAP.get(b)||null;}
function scanTalk(dt){coolT-=dt;scanT-=dt;if(scanT>0)return;scanT=0.1;cand=null;
  const ok=document.body.classList.contains('playing')&&!S.indoor&&!S.fly&&!dog.ride&&!S.camOut&&!S.menuOpen&&!S.cine;if(!ok)return;
  if((pmT-=0.1)<=0){pmT=2;for(const p of people)if(p&&p.bd)PMAP.set(p.bd,p);}
  const fx=Math.sin(dog.yaw),fz=Math.cos(dog.yaw);let bs=1e9;
  for(const b of SHOWN){if(!b.h||!b.h.kit.human||b.px===undefined)continue;const dx=b.px-dog.pos.x,dz=b.pz-dog.pos.z;if(Math.abs(dx)>2.6||Math.abs(dz)>2.6)continue;const d=hyp(dx,dz);if(d>2.4||d>(S.wildNear||9)||Math.abs(b.py-dog.pos.y)>1.6)continue;/* (a wild animal nearer than they are answers X first: wildtalk.js) */
    const f=(dx*fx+dz*fz)/Math.max(d,1e-3),sc=d-f*0.8;if(f<-0.3&&d>1.1)continue;if(sc<bs){bs=sc;cand=b;}
    /* a bump: a little startle, then a smile or a word (the walkers have theirs in actors.js) */
    if(d<0.75&&(dog.speed>0.35||dog.mv)&&!(b._bT>T)&&!personOf(b)){b._bT=T+5;b.rk=pick(['laugh','wave','shrug']);b.rT=2.4;
      if(b.set==='fest'){b.ox=(b.ox||0)+dx/Math.max(d,0.1)*0.16;b.oz=(b.oz||0)+dz/Math.max(d,0.1)*0.16;FT.add(b);}/* (a fan gives a little: a step aside, back in a moment) */
      if(Math.random()<0.8){say(b,lineFor(b,true));b.rT=4;}}}}/* (2026-12-01, the owner: "make people bump into you and talk to you again": most say something) */
const _tp=b=>{if(!b._tp)b._tp={pos:new V3(),h:b.s||1,lookT:0,body:b};b.isBody2=true;b._tp.pos.set(b.px,b.py,b.pz);return b._tp;};
function say(b,txt){const P=personOf(b);talk.length=0;if(P){sayP(P,txt);}else sayP(_tp(b),txt);NL.said++;}
function respond(b){coolT=0.6;const P=personOf(b),busy=b.inst&&b.inst!=='juggle';dog.happyT=Math.max(dog.happyT||0,1.2);
  const g=gestureFor(b),nv=b.phones||!b.line&&Math.random()<(ACTS.find(a=>a.L===b.act)||{nv:0.35}).nv;
  if(P&&!P.opts.idle){P.lookT=Math.max(P.lookT||0,3.5);}
  if(nv&&g!==undefined){if(g){b.rk=g;b.rT=g==='pat'?2.4:1.9;if(g==='pat')dog.happyT=2.2;}else{b.rk=null;}/* (headphones, asleep: nothing) */if(busy)b.rT=0;return;}
  say(b,lineFor(b));if(!busy){b.rk='talk';b.rT=b.set==='fest'?4:2.2;}if(b.set==='fest')FT.add(b);}
addEventListener('keydown',e=>{if(e.code!=='KeyX'||e.repeat||!cand||coolT>0||S.menuOpen||S.indoor||!document.body.classList.contains('playing'))return;
  if(window.__hudPrompt&&window.__hudPrompt!==pr)return;/* (another X is on offer: a ride, a painting) */
  respond(cand);e.preventDefault();e.stopImmediatePropagation();},true);
function tickPrompt(){const want=!!cand&&(!window.__hudPrompt||window.__hudPrompt===pr||parseFloat(window.__hudPrompt.style.opacity||0)<0.05);pr.style.opacity=want?0.92:0;}
/* the talkers' bubbles follow them (a seated person's own spot) */
function tickTalk(){for(const it of talk){const b=it.p.body;if(b&&b.isBody2&&Number.isFinite(b.px+b.py+b.pz))it.p.pos.set(b.px,b.py,b.pz);}}/* (only our stand-ins (_tp): a walker (actors.js Person) has a .body of its own, the 3D torso group, no px: its place was set NaN every frame it spoke, and the NaN guard sent it off; 2026-12-01, the owner: "if i hit x or simply walk to people they disapear") */

// ---------------------------------------------------------------- per frame (driven from actors.js's people list, as the performers are)
let gT=0;
function tick(dt,t){const t0=performance.now();T+=dt;if(!FLAT)return;
  _pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);
  if((gT-=dt)<=0){gT=0.5;groups();}
  if(ready()){tickSits(dt);tickHand(dt);}
  scanTalk(dt);tickFans(dt);tickPrompt();tickTalk();
  NL.sits=SITS.length;NL.bodies=SITS.reduce((a,s)=>a+s.mem.length,0);NL.ms=NL.ms*0.95+(performance.now()-t0)*0.05;NL.n++;}
people.push({update:tick});
/* (tests: one act, placed now at x, z facing yaw; bench: on the nearest bench) */
NL.force=(k,x,z,yaw=0,n)=>{const a=ACTS.find(q=>q.k===k);if(!a)return null;const keep=[CLK.h,S.weather];let bench=null;
  if(a.at==='bench'){const B=benches(x,z,0,140).sort((p,q)=>hyp(p.x-x,p.z-z)-hyp(q.x-x,q.z-z));bench=B[0]||null;}
  const nn=n||(bench?Math.min(a.n[1],a.front?1:3):a.n[1]);const yw=bench?bench.ry:yaw,L=layout(a,nn,bench?bench.x:x,bench?bench.z:z,yw+(a.fw&&!bench?PI:0),bench);
  for(const p of L)if(!p.seat&&!dryAt(p.x,p.z)){let ok=false;for(let r=0.25;r<=3&&!ok;r+=0.25)for(const [dx,dz] of DIRS){const qx=p.x+dx*r,qz=p.z+dz*r;if(dryAt(qx,qz)){p.x=qx;p.z=qz;ok=true;break;}}}/* (never in the water: the nearest dry ground) */
  const s={a,x:bench?bench.x:x,z:bench?bench.z:z,yaw:yw,pl:bench?null:(classify(x,z)||{}).p,y:heightAt(x,z),t:0,dur:1e9,mem:[],bench,st:'on'};if(bench)bench.used=s;
  L.forEach((p,i)=>{const ro=a.r[Math.min(i,a.r.length-1)],b=mkBody(a,ro);const m={b,ro,i,p,own:1,y:p.seat?p.seat[1]:heightAt(p.x,p.z),cs:Array.isArray(ro.c)?ro.c:[ro.c],ci:0,cT:R(5,14),st:'on',x:p.x,z:p.z,yaw:p.yaw,wait:0};b.act=i>0&&a.aud?a.aud:a.L;
    if(ro.dog){m.dog=new Body(seeded(++PS*17+3),{kit:'shiba',scarf:false,s:1,look:{a:[0,0,0xc0743a],b:[0xf0e6d8,0,0]}});m.dx=m.x;m.dz=m.z;m.dyaw=m.yaw;m.dst='walk';m.dT=0;}
    if(ro.carry){m.kid=new Body(seeded(++PS*29+1),{kit:'casual',prop:null,scarf:false,s:0.56});m.kid.cap=0;m.kid.act='kid';m.kid.noPull=1;}s.mem.push(m);});
  SITS.push(s);return s;};
NL.find=(pl,x,z,r=60)=>{for(let k=0;k<400;k++){const t=Math.random()*TAU,d=Math.random()*r,px=x+Math.sin(t)*d,pz=z+Math.cos(t)*d,c=classify(px,pz);if(c&&c.p===pl&&!SITS.some(s=>hyp(s.x-(c.x??px),s.z-(c.z??pz))<8))return [c.x??px,c.z??pz,c.yaw];}return null;};
NL.clear=()=>{for(const s of SITS.slice())endSit(s);};NL.hold=v=>{NL.held=v;};
export {SITS,ACTS,LINES};
import('./talk/overheard.js').catch(e=>console.warn('[talk]',e.message));/* (2026-12-28, the owner: "make hundreads of more convo styles": two who stand together talk to each other when she's near) */
