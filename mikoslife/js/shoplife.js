// ============================================================================
//  MIKO — shoplife: the Old Port's storefronts alive, loud and exciting (2026-12-21, the owner: "make each storefront alive, loud and exciting")
//  Every business in the old town (world.js BIZSIGNS, vin) is a front with a trade (data/signs_unique.json kind, else its name and
//  category): its door (its own bay, the drawn door in DOORREG), the walk in front of it (a lane clear of walls, poles and tables, measured
//  once), its spots by the wall (staff, the queue, the windows, the regulars), its terrace chairs, its hours. Round Miko the nearest fronts
//  are staged by trade and hour: staff at the door, the queue along the wall, customers in and out by the door (society.js moving doors) and
//  away with a cup or a bag, diners and a waiter on the terrace, a doorman at night, the morning sweep and the board set out, a busker by
//  some. People are the town's flat figures (one draw, chars2d.js); the hang signs, hours plates, boards, flags and treats one lit instanced
//  draw, the window neon, the light at the door and the pools on the pavement one additive draw. Sound: shopsound.js. Talk: npclife.js reads
//  b.act → LINES, filled here from society/lines.js. X at a front: sniff (a treat thrown), sit (a scrap at the terrace), look (a window).
//  Nobody stands in a wall: every spot and every walk is checked once with society.js spotKind (walls, facades, the road, props).
// ============================================================================
import {THREE,S,scene,camera,hyp,clamp,angDiff,PI,uTime,VIBE,V3,solidAt} from './core.js';
import {BIZSIGNS,DOORREG,heightAt,maskAt,M,AUDIT} from './world.js';
import {Body,seeded,FLAT} from './people.js';
import {flatLook,flatHas,FKITS,LIFE_FALL,HK} from './chars2d.js';
import {dog,spawn,people,sayP,talk,audioQ} from './actors.js';
import {CLK,TOD} from './daytime.js';
import {Q} from './quality.js';
import {MODEL_LIST} from './models.js';
import {LINES as NLINES} from './npclife.js';
import {SOC,spotKind} from './society.js';
import {SND} from './shopsound.js';

const TAU=PI*2,RND=Math.random,R=(a,b)=>a+(b-a)*RND(),pick=a=>a[Math.floor(RND()*a.length)];
const hu=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;};
const hf=(a,b=0)=>hu((a*2654435761)^hu(b+0x9e37))/4294967296;
const hs=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
export const SH={on:!/[?&]noshops\b/.test(location.search),ready:false,FR:[],A:[],cap:Q.low?10:26,actR:Q.low?28:40,nF:Q.low?3:6,near:[],
  st:{fronts:0,withDoor:0,withLane:0,seats:0,spawned:0,ins:0,outs:0,treats:0,scraps:0,looks:0,pats:0,shy:0,boards:0,ms:0,tickMs:0},err:null};
window.__mikoShops=SH;

// ---------------------------------------------------------------- the trades
/* each: who works its door (jobs.js 'storefronts' roles), its usual hours (oh opens, ch shuts: the sweep and the board), its busy hours
   [from, to, how busy], the longest queue (qh: only then), customers in and out at once and what they leave with, who browses its windows
   (nb how many), its regulars and night crowd, its terrace (how full at its busiest), its music, its neon (text, icon, colour), its board,
   Miko's X there, its steam, a busker by it (chance), its flag (chance), its sounds (shopsound.js kinds, weighted) */
const TRD={
  cafe:{staff:'shopBarista',oh:7,ch:18,pk:[[7,10,1],[12,14,0.7],[15,17,0.55]],q:3,c:2,exit:'cup',reg:'shopRegular',terr:0.6,mus:'cafe',neon:'OUVERT',icon:'cup',col:0xffb060,board:'cafe',x:'treat',steam:1,busk:0.35,snd:{espresso:3,tink:2,clink:2,murmur:2,coins:1}},
  bakery:{staff:'shopBaker',oh:6.5,ch:18,pk:[[6.5,10,1],[11.5,13,0.6],[16,18,0.7]],q:4,c:2,exit:'bag',terr:0.3,neon:'OUVERT',icon:'bread',col:0xffc070,board:'bakery',x:'treat',steam:2,snd:{coins:2,pot:2,murmur:1,wood:1}},
  icecream:{staff:'shopScooper',oh:11,ch:23,pk:[[13,17,0.8],[18,22,1]],q:5,c:1,exit:'cone',neon:'OUVERT',icon:'cone',col:0xff80c0,board:'ice',x:'treat',busk:0.3,snd:{chatter:2,tink:1,coins:1}},
  resto:{staff:'shopWaiter',host:'shopHost',hostH:[[11.5,13.5],[17.5,21.5]],oh:11,ch:23,pk:[[11.5,14,0.8],[18,22,1]],q:0,c:1,terr:0.85,waiter:1,smoke:'shopSmoker',neon:'OUVERT',icon:'fork',col:0xffa050,board:'resto',x:'scrap',steam:1,flag:0.5,busk:0.15,snd:{plate:2,cutlery:2,glass:2,murmur:3}},
  fast:{staff:'shopCook',oh:10,ch:27,pk:[[11.5,14,1],[17,20,0.6],[22,27,0.9]],q:3,c:2,exit:'pizza',neon:'OPEN',icon:'fork',col:0xff5040,board:'fast',x:'treat',steam:1,snd:{sizzle:3,beep:2,chatter:1,pot:1}},
  bar:{staff:'shopDoorman',door:[20,28],day:'shopBartender',oh:16,ch:27,pk:[[17,19,0.6],[21,27,1]],q:0,c:1,crowd:'shopBargoer',ch3:[17,27],smoke:'shopSmoker',terr:0.7,mus:'bar',neon:'OPEN',icon:'glass',col:0xff60a0,board:'bar',flag:0.3,snd:{glassM:3,chatter:2,cheer:1,murmur:2}},
  club:{staff:'shopDoorman',door:[21,28],oh:21,ch:27,pk:[[22,27,1]],q:6,qh:[21.5,27],c:1,crowd:'shopBargoer',ch3:[21,27],smoke:'shopSmoker',mus:'club',neon:'OPEN',icon:'star',col:0xc060ff,snd:{cheer:1,chatter:2,glassM:1}},
  souvenir:{staff:'shopKeeper',oh:9,ch:21,pk:[[10,18,0.9]],q:0,c:2,exit:'bags',brw:'shopTourist',nb:2,neon:'OUVERT',icon:'leaf',col:0xff4040,board:'souvenir',x:'look',flag:0.8,busk:0.35,snd:{coins:1,cloth:2,chatter:1}},
  boutique:{staff:'shopKeeper',oh:10,ch:18,pk:[[11,18,0.8]],q:0,c:2,exit:'bags',brw:'shopShopper',nb:2,neon:'OUVERT',icon:'bag',col:0xffd080,board:'sale',x:'look',flag:0.25,snd:{coins:1,cloth:2}},
  gallery:{staff:'shopGallerist',oh:10,ch:17,pk:[[11,17,0.7]],q:0,c:1,brw:'shopTourist',nb:2,neon:'OUVERT',icon:'frame',col:0xfff0d0,x:'look',snd:{murmur:1}},
  hotel:{staff:'shopConcierge',oh:0,ch:24,all:1,pk:[[8,11,0.6],[15,19,0.7]],q:0,c:1,exit:'bags',enter:'bags',flag:0.9,snd:{cloth:1,murmur:1}},
  dep:{staff:'shopDepClerk',staffP:0.75,oh:7,ch:24,pk:[[7,9,0.6],[16,23,0.8]],q:0,c:2,exit:'bag',quick:1,neon:'OPEN',col:0x60c0ff,x:'treat',snd:{beep:3,coins:1}},
  florist:{staff:'shopFlorist',oh:8,ch:18,pk:[[9,18,0.6]],q:0,c:1,exit:'bag',brw:'shopShopper',nb:1,neon:'OUVERT',icon:'leaf',col:0x80ff90,x:'look',snd:{rustle:2,cloth:1}},
  care:{staff:'shopStylist',staffP:0.8,oh:9,ch:19,pk:[[10,18,0.4]],q:0,c:1,brw:'shopShopper',nb:1,neon:'OUVERT',col:0xff80d0,snd:{murmur:1}},
  office:{staff:'shopOffice',staffH:[[12,14],[15,15.6],[8.3,9]],oh:9,ch:17,pk:[[8,9.5,0.5],[12,13.5,0.7]],q:0,c:1,exit:'cup',snd:{doorOpen:1,doorClose:1,beep:0.5,murmur:0.5}},
  bank:{staff:'shopGuard',oh:9,ch:17,pk:[[10,15,0.4]],q:0,c:1,snd:{beep:0.5,coins:1,doorOpen:1,doorClose:0.6}},
  theatre:{staff:'shopHost',oh:12,ch:23,pk:[[18.5,20.5,1]],q:6,qh:[18.3,20.3],c:1,neon:'OUVERT',icon:'star',col:0xffd060,flag:0.6,snd:{murmur:2,chatter:1}}};
const KT={cafe:'cafe',tea:'cafe',bakery:'bakery',sweet:'bakery',crepe:'bakery',icecream:'icecream',resto:'resto',italian:'resto',steak:'resto',mideast:'resto',chinese:'resto',sushi:'resto',
  indian:'resto',burger:'fast',pizza:'fast',fries:'fast',taco:'fast',hotdog:'fast',bar:'bar',pub:'bar',wine:'bar',souvenir:'souvenir',fashion:'boutique',shoe:'boutique',jewel:'boutique',
  furniture:'boutique',shop:'boutique',music:'boutique',games:'boutique',camera:'boutique',vape:'boutique',bike:'boutique',gallery:'gallery',museum:'gallery',hotel:'hotel',dep:'dep',
  flower:'florist',hair:'care',spa:'care',tattoo:'care',clinic:'care',gym:'care',cleaner:'care',office:'office',tech:'office',realestate:'office',travel:'office',bank:'bank',theatre:'theatre'};
const CT={resto:'resto',cafe:'cafe',bar:'bar',hotel:'hotel',gallery:'gallery',care:'care',office:'office',shop:'boutique',bank:'bank',grocery:'dep',fast:'fast',boutique:'boutique'};
function tradeOf(r,kind){const n=(r.name||'').toLowerCase();
  if(/glace|gelato|ice cream|ben & jerry|crème glacée|creme glacee|kem coba|bilboquet|dairy queen|\bdq\b/.test(n))return 'icecream';
  if(/discot|nightclub|night club|nightlife|\bclub\b/.test(n)&&(kind==='bar'||kind==='pub'||r.cat==='bar'))return 'club';
  if(/mcdonald|orange julius|thai express|valentine|queues de castor|beavertails|poutine|frites|burger|pizza|subway|five guys|shawarma/.test(n))return 'fast';
  if(/boulangerie|bakery|patisserie|pâtisserie|viennoiserie|croissant|bagel/.test(n))return 'bakery';
  if(/d[ée]panneur|épicerie|epicerie/.test(n))return 'dep';
  if(/fleur|flower|florist/.test(n))return 'florist';
  if(kind&&KT[kind])return KT[kind];
  if(/caf[ée]|coffee|espresso/.test(n))return 'cafe';
  if(/\bbar\b|\bpub\b|brasserie|taverne/.test(n))return 'bar';
  if(/h[ôo]tel|auberge|hostel/.test(n))return 'hotel';
  if(/galerie|gallery|mus[ée]e|museum/.test(n))return 'gallery';
  if(/souvenir/.test(n))return 'souvenir';
  if(/resto|restaurant|bistro|grill|trattoria|sushi|steak/.test(n))return 'resto';
  return CT[r.cat]||'boutique';}
const inH=(h,a,b)=>{h=((h%24)+24)%24;a=((a%24)+24)%24;b=((b%24)+24)%24;return a<=b?h>=a&&h<b:h>=a||h<b;};
const busyAt=(F,h)=>{let k=0.25;for(const [a,b,v] of F.tr.pk)if(inH(h,a,b))k=Math.max(k,v);return k;};
const WX={wet:false,sea:'fall'};
function wxNow(){const w=S.weather||'clear';WX.wet=w==='rain'||w==='shower'||w==='storm'||w==='snow';WX.sea=S.weather==='snow'||VIBE.wx==='snow'||VIBE.wx==='winter'?'winter':VIBE.wx==='summer'?'summer':'fall';}

// ---------------------------------------------------------------- the roles (jobs.js 'storefronts') and their outfits
const ROLES={};const COL={black:0x1a1a1e,white:0xf2f0ea,brown:0x6a4a32,navy:0x1e2a48,grey:0x6a6a70,red:0xb82a2a,pink:0xe890b0,green:0x3a6a3a,gold:0xd8b050,olive:0x5a6a3a,blue:0x3a5a9a};
function mkBody(role,seed){const r=ROLES[role]||{outfit:{style:'street',tags:[],colors:[]},activities:[],props:[],age:'adult'};const t=(r.outfit.tags||[]).join(' '),u=hf(seed,3);
  const kit=/suit|formal/.test(t)||(r.outfit.style==='smart'&&u<0.35)?(u<0.5?'suit':'dress'):undefined;const ag=r.age==='any'?['young','adult','adult','old'][hu(seed*19+3)%4]:r.age;
  let prop=null;for(const p of r.props||[]){if(p==='cup'||p==='glass'){prop='cup';break;}if(p==='phone'||p==='bag'){prop=p;break;}}
  const inst=(r.props||[]).find(p=>p==='gtr'||p==='violin'||p==='accordion')||null;
  const b=new Body(seeded(seed),{kit,prop:inst?null:prop,scarf:hf(seed,5)<0.25,inst,s:ag==='young'?0.97:1,age:ag==='old'?0.95:ag==='young'?0.1:undefined});
  const hat=/\bcap\b|uniform/.test(t)?'cap':/beret/.test(t)?'beret':null;if(hat){b.hatK=hat;b.cap=0;}if(r.outfit.style)b.styK=r.outfit.style;if(ag==='old')b.old=true;b.noLife=false;b.act='shop_'+role;return b;}
function dress(b,role,seed){const fl=b.fl,r=ROLES[role];if(!fl||!r)return;const tags=(r.outfit.tags||[]).map(s=>s.toLowerCase()),col=(r.outfit.colors||[]).map(c=>COL[c]).filter(c=>c!==undefined),P=fl.pal,has=x=>tags.some(y=>y.includes(x));
  const set=(top,bot)=>{if(top!==undefined){P[1]=P[2]=P[3]=P[4]=top;}if(bot!==undefined){P[6]=P[7]=bot;}};
  if(has('chef')){set(0xf4f2ec);P[5]=0xe8e4da;fl.pat=0;if(fl.hp)fl.hp[1]=0xf4f2ec;}
  if(has('uniform')){const c=has('navy')?0x1e2a48:0x26262c;set(c,0x1a1e2e);P[5]=0xd8c070;fl.pat=0;if(fl.hp)fl.hp[1]=c;}
  if(has('suit')||has('formal')){set(hf(seed,6)<0.5?0x2a2e3a:0x3a3a40,0x26262c);P[5]=0xf0eee8;fl.pat=0;}
  if(has('waiter')){set(0xf2f0ea,0x141416);fl.pat=0;fl.top='tee';fl.bot='slim';}
  else if(col.length&&!has('chef')&&!has('uniform')){P[1]=P[3]=col[0];if(fl.top!=='tee')P[4]=col[0];if(col[1]!==undefined)P[6]=P[7]=col[1];}
  if(has('apron')){P[2]=0xf0ece2;P[5]=has('waiter')?0x141416:0xf0ece2;}if(has('vest'))P[5]=col[0]??P[5];b._pd=0;}
/* a clip this body can show: its own, else its nearest drawn one, else standing */
const clipOK=(b,c)=>!c?'idle':!FLAT||flatHas(b,c)?c:LIFE_FALL[c]&&flatHas(b,LIFE_FALL[c])?LIFE_FALL[c]:'idle';
const SITC=['sitEat','sitTalk','sitSip','sitLaugh','sitPhone','sitNod','sitLean'];

// ---------------------------------------------------------------- the fronts
const _p=[0,0],_q=[0,0];
const P=(F,u,v,o=[0,0])=>{o[0]=F.ox+F.tx*u+F.nx*v;o[1]=F.oz+F.tz*u+F.nz*v;return o;};
const UV=(F,x,z,o=_q)=>{const dx=x-F.ox,dz=z-F.oz;o[0]=dx*F.tx+dz*F.tz;o[1]=dx*F.nx+dz*F.nz;return o;};
const okPt=(x,z)=>spotKind(x,z)==='';
let DG=null;function doorGrid(){DG=new Map();for(const d of DOORREG){const k=Math.floor(d.x/4)*65536+Math.floor(d.z/4);let a=DG.get(k);if(!a)DG.set(k,a=[]);a.push(d);}}
function doorNear(F,u0,uR){let best=null,bd=1e9;const [cx,cz]=P(F,u0,0,_p),gx=Math.floor(cx/4),gz=Math.floor(cz/4),G=Math.ceil(uR/4)+1;
  for(let i=gx-G;i<=gx+G;i++)for(let j=gz-G;j<=gz+G;j++)for(const d of DG.get(i*65536+j)||[]){if(d.nx*F.nx+d.nz*F.nz<0.9||d.k==='stoop'||d.k==='house')continue;
    const q=UV(F,d.x,d.z,_q);if(Math.abs(q[1])>0.9||Math.abs(q[0]-u0)>uR)continue;const s=Math.abs(q[0]-u0)+Math.abs(q[1])*2;if(s<bd){bd=s;best=d;}}return best;}
/* the first v of vs at which (u, v) is clear, else null */
function spotAt(F,u,vs){for(const v of vs){const [x,z]=P(F,u,v,_p);if(okPt(x,z))return v;}return null;}
function mkFront(r,i,K){const kind=K&&K[r.name]&&K[r.name].kind,T=tradeOf(r,kind),tr=TRD[T];
  const F={i,r,name:r.name,T,tr,kind,seed:hs(r.name+'|'+i),nx:r.nx,nz:r.nz,tx:r.tx,tz:r.tz,ox:0,oz:0,dU:0,dW:1,vd:0,d:null,sd:2,lv:1.2,ua:0,ub:0,lane:false,
    sp:{staff:[],q:[],brw:[],wall:[],crowd:[],busk:null,board:null,seats:[],tables:[]},pet:/chat-colate|animalerie|\bpet\b|toutou/i.test(r.name),bays:[],
    open:false,queue:[],qT:4,xCool:0,doorN:0,doorK:0,doorT:0,U:null,boardOn:false,boardSet:-1,flag:null,d2:1e9,nT:R(1,4),mk:tr.mus||null,musOn:false,mx:0,mz:0,terrK:0,used:[],busy:0.3};
  let vw=-0.45,dbay=null;if(r.bays&&r.bays.length){dbay=r.bays.find(b=>b[6]>0)||null;const b0=dbay||r.bays.reduce((a,b)=>Math.abs(b[0])<Math.abs(a[0])?b:a);vw=b0[1];F.dU=dbay?dbay[7]:b0[0];F.dW=dbay?dbay[6]:1.0;
    F.bays=r.bays.map(b=>({u:b[0],v:b[1]-vw,w:b[2],gw:b[3],g0:b[4],g1:b[5],door:b===dbay}));}
  F.ox=r.x+r.nx*vw;F.oz=r.z+r.nz*vw;
  const d=doorNear(F,F.dU,Math.max(1.6,(r.sw||2)/2+0.6));if(d){const q=UV(F,d.x,d.z);F.d=d;F.dU=q[0];F.vd=Math.max(-0.6,Math.min(0.4,q[1]));F.dW=Math.max(0.8,Math.min(2.4,d.w||F.dW));}
  /* the sidewalk's depth in front of the door (to the kerb), and the lane customers walk along it */
  let sd=8;for(const du of [-0.8,0,0.8]){let v=0.5;for(;v<8;v+=0.2){const [x,z]=P(F,F.dU+du,v,_p),m=maskAt(x,z);if(m===M.ROAD||m===M.WATER||(m===M.BLD&&v>1.2))break;}sd=Math.min(sd,v);}F.sd=sd;
  const lvs=sd>=3.4?[1.7,1.4,2.0]:sd>=2.4?[1.3,1.1,1.5]:[Math.max(0.8,sd*0.5),Math.max(0.8,sd*0.5)+0.25];let best=null;
  for(const lv of lvs){if(lv>sd-0.45)continue;let a=0,b=0;const ok=u=>{const [x,z]=P(F,u,lv,_p);return okPt(x,z);};if(!ok(F.dU))continue;for(a=0.5;a<=20&&ok(F.dU-a);a+=0.5);for(b=0.5;b<=20&&ok(F.dU+b);b+=0.5);
    const L=Math.min(a,b)*2+Math.max(a,b)*0.5;if(!best||L>best[0])best=[L,lv,F.dU-a+0.5,F.dU+b-0.5];}
  if(best){F.lv=best[1];F.ua=best[2];F.ub=best[3];F.lane=F.ub-F.ua>=5;}else{F.lv=Math.min(1.2,sd*0.5);F.ua=F.ub=F.dU;}
  /* the step: out of the door, onto the walk */const stv=Math.max(F.vd,0)+0.75;{const [x,z]=P(F,F.dU,stv,_p);F.stepOK=okPt(x,z);}F.stv=stv;
  return F;}
/* the spots by the wall, once the chairs are known (no one stands on a chair or in a doorway) */
function spots(F){const sp=F.sp,used=F.used,hw=F.dW/2;const free=(u,w=0.55)=>!used.some(x=>Math.abs(x-u)<w)&&!sp.seats.some(s=>{const q=UV(F,s.x,s.z,_p);return Math.abs(q[0]-u)<0.7&&q[1]<1.4;});
  const otherDoor=u=>{const [x,z]=P(F,u,0.2,_p);for(const d of DG.get(Math.floor(x/4)*65536+Math.floor(z/4))||[]){if(d===F.d||d.nx*F.nx+d.nz*F.nz<0.9)continue;if(hyp(d.x-x,d.z-z)<(d.w||1)/2+0.5)return true;}return false;};
  const run=s=>{const L=[];for(let k=0;k<7;k++){const u=F.dU+s*(hw+0.5+0.72*k),v=spotAt(F,u,[0.6,0.8]);if(v===null||otherDoor(u)||!free(u,0.3))break;L.push([u,v]);}return L;};
  const A=run(-1),B=run(1),qs=A.length>=B.length?-1:1,QL=qs<0?A:B,OL=qs<0?B:A;F.qs=qs;
  const face=(u,v)=>Math.atan2(F.ox+F.tx*F.dU+F.nx*v-(F.ox+F.tx*u+F.nx*v),F.oz+F.tz*F.dU+F.nz*v-(F.oz+F.tz*u+F.nz*v));
  const out=Math.atan2(F.nx,F.nz),wall=Math.atan2(-F.nx,-F.nz);
  if(OL.length){sp.staff.push({u:OL[0][0],v:OL[0][1],yaw:out+qs*0.35});used.push(OL[0][0]);}
  if(F.tr.q&&QL.length>1){const n=Math.min(F.tr.q,QL.length-(OL.length?0:1));for(let k=OL.length?0:1;k<QL.length&&sp.q.length<n;k++){sp.q.push({u:QL[k][0],v:QL[k][1],yaw:face(QL[k][0],QL[k][1])});used.push(QL[k][0]);}}
  if(!OL.length&&QL.length){sp.staff.push({u:QL[0][0],v:QL[0][1],yaw:out});used.push(QL[0][0]);}
  if(OL.length>1&&(F.tr.host||F.tr.day)){sp.staff.push({u:OL[1][0],v:OL[1][1],yaw:out-qs*0.3});used.push(OL[1][0]);}
  /* the board: against the wall a step past the staff, on a walk wide enough to pass it, where no board stands already */
  if(F.tr.board&&F.lv>=1.25&&OL.length){const s=-qs;for(const k of [1.0,1.6,2.2]){const u=sp.staff[0].u+s*k;if(!free(u,0.6)||otherDoor(u))continue;const [x,z]=P(F,u,0.55,_p);if(!okPt(x,z))continue;const [x2,z2]=P(F,u-0.3,0.55,[0,0]),[x3,z3]=P(F,u+0.3,0.55,[0,0]);if(!okPt(x2,z2)||!okPt(x3,z3))continue;
    const y=heightAt(x,z);let hit=false;for(const du of [-1.6,-0.8,0,0.8,1.6])for(const dv of [0.55,1.1]){const [bx,bz]=P(F,u+du,dv,[0,0]);if(solidAt(bx,bz,heightAt(bx,bz)+0.5,0.35)){hit=true;break;}}if(hit)continue;/* (nothing standing within a board's length: the street's own menus stay alone) */sp.board={u,v:0.55,x,z,y};used.push(u);break;}}
  /* the windows: a bay of glass that isn't the door's, someone looking in */
  for(const b of F.bays){if(b.door||Math.abs(b.u-F.dU)<hw+0.6||!free(b.u,0.6))continue;const v=spotAt(F,b.u,[0.6,0.8]);if(v===null)continue;sp.brw.push({u:b.u,v,yaw:wall,bay:b});used.push(b.u);}
  if(!sp.brw.length&&F.bays.length===0)for(const s of [1,-1]){const u=F.dU+s*(hw+1.6);if(!free(u,0.6)||otherDoor(u))continue;const v=spotAt(F,u,[0.6,0.8]);if(v!==null){sp.brw.push({u,v,yaw:wall,bay:null});used.push(u);break;}}
  /* against the wall: the regulars, the smokers */
  for(const s of [-qs,qs])for(let k=0;k<4&&sp.wall.length<3;k++){const u=F.dU+s*(hw+1.4+0.85*k);if(!free(u,0.6)||otherDoor(u))continue;const v=spotAt(F,u,[0.45,0.65]);if(v===null)continue;sp.wall.push({u,v,yaw:out+s*0.5});used.push(u);}
  /* a little crowd on the walk (bars at night), a busker a few steps off */
  if(F.tr.crowd&&F.lane){for(const s of [-qs,qs]){const cu=F.dU+s*2.6,cv=Math.min(F.lv+0.3,F.sd-0.5),pts=[];for(let k=0;k<3;k++){const a=k*TAU/3+0.4,u=cu+Math.cos(a)*0.55,v=cv+Math.sin(a)*0.5;const [x,z]=P(F,u,v,_p);if(!okPt(x,z))break;pts.push({u,v,yaw:Math.atan2(F.tx*(cu-u)+F.nx*(cv-v),F.tz*(cu-u)+F.nz*(cv-v))});}if(pts.length===3){sp.crowd=pts;break;}}}
  if(F.tr.busk&&hf(F.seed,11)<F.tr.busk&&F.lane&&!F.r.pj){for(const s of [-qs,qs]){const u=F.dU+s*4.6,v=Math.min(F.lv+0.2,F.sd-0.5);if(u<F.ua||u>F.ub)continue;const [x,z]=P(F,u,v,_p);if(!okPt(x,z))continue;sp.busk={u,v,yaw:Math.atan2(F.nx-F.tx*s*0.5,F.nz-F.tz*s*0.5)};break;}}
  /* the flag: on the pier at the end of the front away from its blade, over the door's height, under the sign */
  if(F.tr.flag&&hf(F.seed,13)<F.tr.flag){const hwF=Math.max(1.6,(F.r.sw||2)/2+0.4),s=F.r.bu!==undefined&&F.r.bu!==null?(F.r.bu>0?-1:1):qs,u=s*hwF;
    if(Math.abs(u-F.dU)>hw+0.6){const [x,z]=P(F,u,0.3,_p);F.flag={u,x,z,y:heightAt(x,z),k:F.T==='hotel'?'qc':F.T==='souvenir'?'ca':['qc','p0','p1','p2','p3'][hu(F.seed)%5],two:F.T==='hotel'};}}}
/* the terrace chairs: each to the front it stands before (not the square's: events.js seats those), its table and where a waiter stands */
let ML0=-1;function chairs(){ML0=MODEL_LIST.length;SH.st.seats=0;const why=SH.st.chairWhy={far:0,mask:0,ok:0};for(const F of SH.FR){F.sp.seats.length=0;F.sp.tables.length=0;}/* (again when more models land: the terraces come in late) */const G=new Map(),key=(x,z)=>Math.floor(x/16)*65536+Math.floor(z/16);for(const F of SH.FR){const [x,z]=P(F,F.dU,1,_p);const k=key(x,z);let a=G.get(k);if(!a)G.set(k,a=[]);a.push(F);}
  for(const m of MODEL_LIST){if(m.k!=='cafe_chair'&&m.k!=='terrace_chair')continue;let best=null,bs=1e9;const gx=Math.floor(m.x/16),gz=Math.floor(m.z/16);
    for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++)for(const F of G.get(i*65536+j)||[]){if(F.r.pj)continue;const q=UV(F,m.x,m.z,_p);if(q[1]<F.lv+0.5||q[1]>F.sd+2.6||Math.abs(q[0]-F.dU)>Math.max(6,(F.r.sw||3)/2+3))continue;const s=Math.abs(q[0]-F.dU)+q[1]*0.4;if(s<bs){bs=s;best=F;}}
    if(!best){why.far++;continue;}const fx=Math.sin(m.ry),fz=Math.cos(m.ry),off=m.k==='cafe_chair'?0.7:0.62;const bx=m.x+fx*0.22,bz=m.z+fz*0.22;if(maskAt(bx,bz)===M.BLD){why.mask++;continue;}why.ok++;
    best.sp.seats.push({x:bx,z:bz,y:m.y,yaw:m.ry,cx:m.x,cz:m.z,tx:m.x+fx*off,tz:m.z+fz*off});}
  for(const F of SH.FR){const T=F.sp.tables;for(const s of F.sp.seats){let t=T.find(t=>hyp(t.x-s.tx,t.z-s.tz)<0.45);if(!t){t={x:s.tx,z:s.tz,seats:[],stand:null};T.push(t);}t.seats.push(s);s.t=t;}
    for(const t of T){const s=t.seats[0],px=Math.cos(s.yaw),pz=-Math.sin(s.yaw);for(const k of [0.85,-0.85]){const x=t.x+px*k,z=t.z+pz*k;if(okPt(x,z)&&maskAt(x,z)!==M.ROAD){t.stand=[x,z,Math.atan2(t.x-x,t.z-z)];break;}}}
    SH.st.seats+=F.sp.seats.length;}}
async function build(){const t0=performance.now();let K=null;try{const r=await fetch('data/signs_unique.json');if(r.ok)K=(await r.json()).signs;}catch(e){}
  try{const J=await import('./society/jobs.js');const g=J.GROUPS.find(g=>g.id==='storefronts');if(g)for(const r of g.roles)ROLES[r.id]=r;}catch(e){console.info('[shops] no jobs',e&&e.message);}
  try{const L=await import('./society/lines.js');bridgeLines(L.LINES);}catch(e){console.info('[shops] no lines',e&&e.message);}
  doorGrid();const yld=()=>new Promise(r=>setTimeout(r,0));let n=0;/* (in slices: the walls are asked a few hundred times a front) */
  for(let i=0;i<BIZSIGNS.length;i++){const r=BIZSIGNS[i];if(!r.vin)continue;try{SH.FR.push(mkFront(r,i,K));}catch(e){console.warn('[shops] front',r.name,e);}if(++n%40===0)await yld();}
  chairs();n=0;for(const F of SH.FR){try{spots(F);}catch(e){console.warn('[shops] spots',F.name,e);}if(++n%40===0)await yld();}
  const st=SH.st;st.fronts=SH.FR.length;st.withDoor=SH.FR.filter(F=>F.d).length;st.withLane=SH.FR.filter(F=>F.lane).length;st.boards=SH.FR.filter(F=>F.sp.board).length;st.ms=Math.round(performance.now()-t0);
  const tc={};for(const F of SH.FR)tc[F.T]=(tc[F.T]||0)+1;st.trades=tc;FG=new Map();for(const F of SH.FR){const k=Math.floor(F.ox/32)*65536+Math.floor(F.oz/32);let a=FG.get(k);if(!a)FG.set(k,a=[]);a.push(F);}
  makeProps();SH.ready=true;console.info('[shops]',st.fronts,'fronts in the old town,',st.withDoor,'with a door,',st.withLane,'with a walk,',st.seats,'terrace seats,',st.boards,'boards; trades',JSON.stringify(tc),st.ms,'ms');}
let FG=null;

// ---------------------------------------------------------------- the lines (society/lines.js → npclife.js LINES by b.act)
const XL={};/* each role's own for Miko at the door: treat, pat, scrap, window, shy */
function bridgeLines(L){for(const id in L){if(!/^shop/.test(id))continue;const s=L[id],h=s.hour||{},A=[...(s.greet||[]),...(s.work||[]),...(s.work||[]),...(s.dog||[])];
  NLINES['shop_'+id]={a:A.concat(s.pat||[]),m:[...(h.dawn||[]),...(h.morning||[])],d:[...(h.noon||[]),...(h.afternoon||[])],e:[...(h.evening||[])],n:[...(h.night||[])]};
  NLINES['shop_'+id+'_shy']={a:(s.shy||[]).concat(s.shy||[],s.work||[]),m:[],d:[],e:[],n:[]};XL[id]={treat:s.treat,pat:s.pat,scrap:s.scrap,window:s.window,shy:s.shy,bump:s.bump};}}
const tp=b=>{if(!b._tp)b._tp={pos:new V3(),h:b.s||1,lookT:0,body:b};b.isBody2=true;b._tp.pos.set(b.px,b.py,b.pz);return b._tp;};
function sayB(b,role,k){const L=XL[role]&&XL[role][k];if(!L||!L.length||b.px===undefined)return false;talk.length=0;return sayP(tp(b),pick(L));}

// ---------------------------------------------------------------- doors
function openDoor(F){F.doorN++;F.doorT=1.4;if(F.d&&SOC.unitFor&&!F.U){const U=SOC.unitFor(F.d);if(U){U.want=1;F.U=U;}}else if(F.U)F.U.want=1;
  const [x,z]=P(F,F.dU,F.stv,_p),bell=/^(cafe|bakery|boutique|souvenir|florist|dep|icecream|gallery)$/.test(F.T);SND.at(bell?'bell':'doorOpen',x,z,F.act?1:0.6);
  if(F.tr.steam&&F.open&&F.near){const k=(WX.sea==='winter'?2:1)*F.tr.steam,[sx,sz]=P(F,F.dU,F.vd+0.25,_p),y=heightAt(sx,sz);for(let i=0;i<3*k;i++)spawn({type:'steam',x:sx+F.tx*R(-0.4,0.4),y:y+R(1.5,2.0),z:sz+F.tz*R(-0.4,0.4),vx:F.nx*R(0.3,0.7),vy:R(0.15,0.35),vz:F.nz*R(0.3,0.7),life:R(1.2,2.0),t:0,s:R(0.22,0.4)});}}
function closeDoor(F){F.doorN=Math.max(0,F.doorN-1);if(!F.doorN){if(F.U&&F.d&&F.d.U===F.U&&!F.d.user)F.U.want=0;F.U=null;if(RND()<0.4){const [x,z]=P(F,F.dU,F.stv,_p);SND.at('doorClose',x,z,0.7);}}}

// ---------------------------------------------------------------- the cast
const _cf=new V3();
function inView(x,z){const dx=x-camera.position.x,dz=z-camera.position.z,dy=heightAt(x,z)+1-camera.position.y,d=Math.hypot(dx,dy,dz);if(d>72)return false;camera.getWorldDirection(_cf);return (dx*_cf.x+dy*_cf.y+dz*_cf.z)/d>0.55;}
const hidden=(x,z)=>!inView(x,z)||hyp(x-camera.position.x,z-camera.position.z)>34;
const stride=b=>1.3;
let SER=0;
function newActor(F,e){const role=e.role,seed=hu(F.seed+(++SER)*7919),b=mkBody(role,seed),r=ROLES[role];
  const A={F,key:e.key,kind:e.kind,role,b,seed,x:0,z:0,yaw:0,y:null,path:[],spd:R(1.15,1.4),show:false,clip:'idle',want:'idle',cT:0,ds:null,st:'',t:0,ret:false,o:e.o||null,
    acts:(r&&r.activities)||[{clip:'idle',sec:[4,8],move:'stay',weight:1}],shy:hf(seed,9)<0.28&&e.kind==='stand',lrT:0,dressed:false,spot:null,fx:null,walk:'walk'};
  if(A.shy){b.act='shop_'+role+'_shy';}
  A.clips=[...new Set(A.acts.map(a=>a.clip).concat(['walk','idle','talk2','look','sweep','walkBoard','setBoard','walkTray','tray','wipeT','walkBags','walkCone','walkPizza','walkCup','walkBag','throw','sitFeed'],SITC))].filter(c=>HK.clips[c]);
  SH.A.push(A);SH.st.spawned++;return A;}
function free(A){A.b.hide();if(A.ds&&A.ds.open)closeDoor(A.F);const i=SH.A.indexOf(A);if(i>=0)SH.A.splice(i,1);if(A.kind==='q'){const j=A.F.queue.indexOf(A);if(j>=0)A.F.queue.splice(j,1);}}
function pickAct(A){let W=0;for(const a of A.acts)W+=a.weight||1;let r=RND()*W;for(const a of A.acts){r-=a.weight||1;if(r<=0)return a;}return A.acts[0];}
const SW=(A,c)=>{if(c==='barista'||c==='vendor')SND.at(A.F.T==='fast'?'sizzle':A.F.T==='cafe'?'espresso':'coins',A.x,A.z,0.8);else if(c==='sip'&&A.F.T==='bar')SND.at('glassM',A.x,A.z,0.6);else if(c==='sitEat')SND.at('cutlery',A.x,A.z,0.6);else if(c==='sitLaugh'||c==='laugh')SND.at('chatter',A.x,A.z,0.5);else if(c==='callOut'&&RND()<0.5)SND.at('murmur',A.x,A.z,0.4);};
/* the door: in (to its step, the door opens, through it and gone behind the wall) and out (the door opens, out onto the step) */
function goIn(A){const F=A.F,[x,z]=P(F,F.dU,F.stv);A.path=A.path.length?A.path:[];A.path.push([x,z]);A.ds={io:'in',ph:'go',t:0,open:false};}
function goOut(A){A.ds={io:'out',ph:'out0',t:0,open:false};}
function doorStep(A,dt){const F=A.F,D=A.ds;D.t+=dt;const U=()=>!!F.U;
  if(D.io==='in'){if(D.ph==='go'){A.want=A.walk;if(!A.path.length||D.t>14){D.ph='open';D.t=0;openDoor(F);D.open=true;}}
    else if(D.ph==='open'){A.want='idle';A.tyaw=Math.atan2(-F.nx,-F.nz);if(D.t>(U()?0.5:0.2)){D.ph='in';D.t=0;A.path=[P(F,F.dU,F.vd-1.2)];}}
    else if(D.ph==='in'){A.want=A.walk;const q=UV(F,A.x,A.z);if(q[1]<F.vd-(U()?0.45:-0.2)||D.t>3){A.show=false;A.path.length=0;if(D.open){closeDoor(F);D.open=false;}D.ph='done';SH.st.ins++;}}}
  else{if(D.ph==='out0'){A.show=false;if(!D.open){openDoor(F);D.open=true;}const [x,z]=P(F,F.dU,U()?F.vd-0.7:F.vd+0.2);A.x=x;A.z=z;A.yaw=Math.atan2(F.nx,F.nz);if(D.t>(U()?0.5:0.15)){D.ph='out';D.t=0;A.show=true;A.path=[P(F,F.dU,F.stv+0.25)];}}
    else if(D.ph==='out'){A.want=A.walk;if(!A.path.length||D.t>4){if(D.open){closeDoor(F);D.open=false;}D.ph='done';SH.st.outs++;}}}
  return D.ph==='done';}
/* a lane end for coming or going: the far side of the walk, out of the picture if it can be */
function laneEnd(F,pref,hide){const c=[];for(const s of [pref,-pref]){const u=s<0?Math.max(F.ua,F.dU-16):Math.min(F.ub,F.dU+16);if(Math.abs(u-F.dU)<4)continue;const p=P(F,u,F.lv);c.push(p);}
  if(!c.length)return null;if(!hide)return c[0];return c.find(p=>hidden(p[0],p[1]))||null;}
const walkFor=(A,p)=>{const b=A.b;const m={cup:'walkCup',bag:'walkBag',bags:'walkBags',cone:'walkCone',pizza:'walkPizza'}[p];if(p==='cup'||p==='bag'){b.prop=p;return clipOK(b,b.v('walk'));}return m&&flatHas(b,m)?m:'walk';};
/* each kind's day */
const BEH={
  /* staff, regulars, browsers, the crowd, the busker: to their spot (out of the door if seen), then their own acts there */
  stand(A,dt){const F=A.F,o=A.o||{};
    if(A.st===''){const sp=A.spot;const [x,z]=P(F,sp.u,sp.v);A.sx=x;A.sz=z;
      if(A.ret){A.st='gone';return;}
      if(o.fromDoor&&F.d&&!hidden(x,z)){goOut(A);A.st='out';}else if(hidden(x,z)){A.x=x;A.z=z;A.yaw=sp.yaw;A.show=true;A.st='work';}else{A.st='wait';A.t=0;}return;}
    if(A.st==='wait'){if(hidden(A.sx,A.sz)){A.x=A.sx;A.z=A.sz;A.yaw=A.spot.yaw;A.show=true;A.st='work';}return;}
    if(A.st==='out'){if(doorStep(A,dt)){A.ds=null;A.path=[[A.sx,A.sz]];A.st='go';}return;}
    if(A.st==='go'){A.want=A.walk;if(!A.path.length){A.st='work';A.cT=0;}return;}
    if(A.st==='in'){if(doorStep(A,dt))A.st='gone';return;}
    if(A.st==='board'){/* out with the board, set it down, back */const B=F.sp.board;if(A.bs===0){A.want='walkBoard';if(!A.path.length){A.bs=1;A.t=0;A.tyaw=Math.atan2(F.nx,F.nz);}}
      else if(A.bs===1){A.want='setBoard';if(A.t>1.6){F.boardOn=true;F.boardSet=1;SND.at('wood',B.x,B.z,0.9);A.bs=2;A.path=[[A.sx,A.sz]];}}else{A.want=A.walk;if(!A.path.length){A.st='work';A.cT=0;}}A.t+=dt;return;}
    if(A.ret){if(F.d&&!hidden(A.x,A.z)&&F.stepOK){A.path=[];goIn(A);A.st='in';}else A.st='gone';return;}
    /* work: the morning sweep, else their acts (a patrol a few steps along the wall and back) */
    A.t+=dt;if(o.sweep&&F.sp.board&&F.boardSet<0&&F.open&&A.t>6){F.boardSet=0;A.st='board';A.bs=0;const B=F.sp.board;A.path=[P(F,B.u,Math.max(B.v+0.5,0.9))];return;}
    if((A.cT-=dt)<=0){const a=o.sweep?{clip:'sweep',sec:[6,12],move:'patrol'}:o.clip?{clip:o.clip,sec:[20,60],move:'stay'}:pickAct(A);A.act=a;A.want=clipOK(A.b,a.clip);if(A.want==='idle'&&a.clip!=='idle'&&A.b.prop)A.want=clipOK(A.b,A.b.v('idle'));A.cT=R(a.sec[0],a.sec[1]);SW(A,a.clip);
      if(a.move==='patrol'||a.move==='wander'){const s=RND()<0.5?-1:1,u=A.spot.u+s*R(0.6,1.1),[x,z]=P(F,u,A.spot.v);if(okPt(x,z)&&!F.used.some(q=>q!==A.spot.u&&Math.abs(q-u)<0.5))A.path=[[x,z],[A.sx,A.sz]];}
      else if(hyp(A.x-A.sx,A.z-A.sz)>0.1)A.path=[[A.sx,A.sz]];}
    if(A.path.length)A.want=o.sweep?'sweep':A.walk;else{A.want=A.act?clipOK(A.b,A.act.clip):'idle';A.tyaw=A.spot.yaw;}
    if(o.sweep&&A.path.length)A.spd=0.35;else A.spd=1.2;},
  /* seated at a terrace table: only put there out of sight */
  seat(A,dt){const s=A.o.seat;if(A.st===''){if(A.ret){A.st='gone';return;}if(!hidden(s.x,s.z))return;A.x=s.x;A.z=s.z;A.y=s.y;A.yaw=s.yaw;A.show=true;A.st='sit';A.cT=0;s.who=A;return;}
    if(A.ret&&hidden(A.x,A.z)){A.st='gone';s.who=null;return;}A.tyaw=s.yaw;
    if((A.cT-=dt)<=0){const a=pickAct(A);let c=a.clip;if(!/^sit/.test(c))c=pick(SITC);A.want=clipOK(A.b,c);if(A.want==='idle')A.want=clipOK(A.b,'sit');A.cT=R(a.sec[0],a.sec[1]);SW(A,c);}},
  /* the queue: in at its tail, up a place as the head goes in */
  q(A,dt){const F=A.F;if(A.st===''){const k=F.queue.indexOf(A);const sp=F.sp.q[k];if(!sp){A.st='gone';return;}const [x,z]=P(F,sp.u,sp.v);
      if(hidden(x,z)){A.x=x;A.z=z;A.yaw=sp.yaw;A.show=true;A.st='wait';A.qk=k;}else{const e=F.lane&&laneEnd(F,F.qs,true);if(!e)return;A.x=e[0];A.z=e[1];A.show=true;A.path=[P(F,sp.u,F.lv),[x,z]];A.st='wait';A.qk=k;}return;}
    if(A.st==='wait'){const k=F.queue.indexOf(A);if(k<0||A.ret&&k>0){A.st='leave';A.path=[];const e=F.lane?laneEnd(F,F.qs,false):null;if(e){A.path=[P(F,F.sp.q[Math.max(0,A.qk)].u,F.lv),e];}return;}
      const sp=F.sp.q[k];if(k!==A.qk){A.qk=k;A.path=[P(F,sp.u,sp.v)];}if(A.path.length){A.want=A.walk;return;}A.tyaw=sp.yaw;
      if((A.cT-=dt)<=0){const a=pickAct(A);A.want=clipOK(A.b,a.clip);A.cT=R(a.sec[0],a.sec[1])*0.6;}return;}
    if(A.st==='leave'){A.want=A.walk;if(!A.path.length)A.st='gone';return;}
    /* the head: in, a while inside, out with what they came for, away */
    custStep(A,dt);},
  /* customers: in from the walk (or already inside), out with a cup or a bag, away along the walk; again later as someone new */
  cust(A,dt){custStep(A,dt);},
  /* the waiter: from the door to a table, the plates down, a wipe, back */
  waiter(A,dt){const F=A.F,T=F.sp.tables;if(A.st===''){if(A.ret){A.st='gone';return;}if(F.d&&!hidden(...P(F,F.dU,F.stv))){goOut(A);A.st='out';}else{const [x,z]=P(F,F.dU,F.stv);if(!hidden(x,z))return;A.x=x;A.z=z;A.show=true;A.st='door';A.t=0;}A.walk=flatHas(A.b,'walkTray')?'walkTray':'walk';return;}
    if(A.st==='out'){if(doorStep(A,dt)){A.ds=null;A.st='door';A.t=0;}return;}
    if(A.st==='in'){if(doorStep(A,dt)){A.st=A.ret?'gone':'reout';A.t=0;}return;}
    if(A.st==='reout'){if((A.t+=dt)>R(2,6)){goOut(A);A.st='out';}return;}
    A.t+=dt;
    if(A.st==='door'){A.want=clipOK(A.b,'tray');A.tyaw=Math.atan2(F.nx,F.nz);if(A.ret){if(F.stepOK&&F.d){goIn(A);A.st='in';}else A.st='gone';return;}
      if(A.t>R(2,5)&&T.length){const t=pick(T);A.tbl=t;const [lx,lz]=P(F,F.dU,F.lv);const q=UV(F,t.x,t.z,[0,0]);const [ax,az]=P(F,q[0],F.lv);A.path=[[lx,lz],[ax,az]];if(t.stand)A.path.push([t.stand[0],t.stand[1]]);A.st='to';}
      else if(A.t>8&&F.d&&RND()<0.02){goIn(A);A.st='in';}return;}
    if(A.st==='to'){A.want=A.walk;if(!A.path.length){A.st='serve';A.t=0;const t=A.tbl;SND.at(F.T==='bar'?'glassM':pick(['plate','glass','cutlery']),t.x,t.z,0.9);}return;}
    if(A.st==='serve'){const t=A.tbl;A.tyaw=Math.atan2(t.x-A.x,t.z-A.z);const busy=t.seats.some(s=>s.who);A.want=clipOK(A.b,A.t<2.6&&busy?'tray':'wipeT');if(A.t>(busy?4.5:3.5)){const [lx,lz]=P(F,UV(F,A.x,A.z,[0,0])[0],F.lv);A.path=[[lx,lz],P(F,F.dU,F.lv),P(F,F.dU,F.stv)];A.st='back';}return;}
    if(A.st==='back'){A.want=A.walk;if(!A.path.length){A.st='door';A.t=0;}return;}}};
function custStep(A,dt){const F=A.F,o=F.tr;
  if(A.st==='gap'||A.st===''&&A.kind==='cust'){if(A.st===''){A.st='gap';A.gT=R(0.3,3);}if(A.ret){A.st='gone';return;}A.show=false;if((A.gT-=dt)>0)return;
    /* a new person each visit */A.b.hide();A.seed=hu(A.seed+1);A.b=mkBody(A.role,A.seed);A.dressed=false;A.walk='walk';
    const e=F.lane&&F.stepOK?laneEnd(F,RND()<0.5?-1:1,true):null;
    if(e&&RND()<0.6){A.x=e[0];A.z=e[1];A.show=true;if(o.enter==='bags')A.walk='walkBags';
      /* a look in the window first (the boutiques) */const bw=F.sp.brw.find(s=>!s.who);if(o.brw&&bw&&RND()<0.4){bw.who=A;A.bw=bw;A.path=[P(F,bw.u,F.lv),P(F,bw.u,bw.v)];A.st='tobrw';}
      else{A.path=[P(F,F.dU,F.lv)];goIn(A);A.st='in';}}
    else if(F.d||F.stepOK&&hidden(...P(F,F.dU,F.stv))){A.st='inside';A.iT=R(0,3);}else{A.gT=10;}return;}
  if(A.st==='tobrw'){A.want=A.walk;if(!A.path.length){A.st='brw';A.t=0;A.tyaw=Math.atan2(-F.nx,-F.nz);}return;}
  if(A.st==='brw'){A.want=clipOK(A.b,RND()<0.003?'point':'browse');if(A.want==='idle')A.want=clipOK(A.b,'look');if((A.t+=dt)>R(5,12)){if(A.bw){A.bw.who=null;A.bw=null;}A.path=[P(F,UV(F,A.x,A.z,[0,0])[0],F.lv),P(F,F.dU,F.lv)];goIn(A);A.st='in';}return;}
  if(A.st==='in'){if(doorStep(A,dt)){A.ds=null;A.st='inside';A.iT=o.quick?R(4,12):R(8,35);if(F.T==='dep'||F.T==='fast'){const [x,z]=P(F,F.dU,F.vd);setTimeout(()=>{SND.at('beep',x,z,0.7);},1500);}else if(RND()<0.6){const [x,z]=P(F,F.dU,F.vd);setTimeout(()=>{SND.at('coins',x,z,0.6);},R(1500,4000));}}return;}
  if(A.st==='inside'){A.show=false;if(A.ret){A.st='gone';return;}if((A.iT-=dt)>0)return;if(!F.d&&!F.stepOK){A.st='gap';A.gT=R(4,12);return;}
    if(A.kind==='q'){A.kind='cust';}A.walk=walkFor(A,o.exit);goOut(A);A.st='out';return;}
  if(A.st==='out'){if(doorStep(A,dt)){A.ds=null;const e=F.lane?laneEnd(F,RND()<0.5?-1:1,false):null;if(!e){A.st='gap';A.gT=R(3,10);A.show=false;return;}A.path=[P(F,F.dU,F.lv),e];A.st='away';}return;}
  if(A.st==='away'){A.want=A.walk;if(!A.path.length){A.show=false;A.b.hide();A.b.prop=null;if(A.ret||A.once||A.kind!=='cust'){A.st='gone';return;}A.st='gap';A.gT=R(3,12)/(0.4+F.busy);}return;}
  if(A.st==='qhead'){A.path=[P(F,F.dU,F.stv)];goIn(A);A.st='in';}}
/* each frame: their act, their step, drawn */
function upd(A,dt){const b=A.b;if(!b.ready){b.hide();return;}
  if(!A.dressed){if(FLAT){if(!FKITS[b.kit])return;if(!flatLook(b,{noB:true,clips:A.clips}))return;dress(b,A.role,A.seed);}A.dressed=true;A.walk=A.walk==='walk'||!flatHas(b,A.walk)?(b.prop&&(b.prop==='cup'||b.prop==='bag')?clipOK(b,b.v('walk')):'walk'):A.walk;}
  if(A.ds&&A.st!=='out'&&A.st!=='in'&&A.st!=='board')A.ds=null;
  BEH[A.kind](A,dt);if(A.st==='gone')return;
  /* Miko talking to them (npclife.js): they stop; the shy step back, the friendly give her a pat */
  if(b.rT>A.lrT+0.3)onTalk(A);A.lrT=b.rT||0;
  let mv=false;if(A.path.length&&!(b.rT>0)&&!A.fx){const [px,pz]=A.path[0],dx=px-A.x,dz=pz-A.z,d=hyp(dx,dz);if(d<0.06){A.path.shift();}else{const s=Math.min(d,A.spd*dt);A.x+=dx/d*s;A.z+=dz/d*s;A.yaw+=angDiff(A.yaw,Math.atan2(dx,dz))*Math.min(1,dt*8);mv=true;}}
  if(!mv&&A.tyaw!==undefined&&A.tyaw!==null)A.yaw+=angDiff(A.yaw,A.tyaw)*Math.min(1,dt*4);
  let c=mv?(A.want==='sweep'||/^walk/.test(A.want||'')?A.want:A.walk):(A.want||'idle');if(!mv&&/^walk/.test(c))c=A.b.prop?clipOK(b,b.v('idle')):'idle';
  if(A.fx&&A.fx.t>0){A.fx.t-=dt;c=clipOK(b,A.fx.clip);if(A.fx.t<=0)A.fx=null;}
  if(b.rT>0&&!/^sit/.test(c)&&c!=='sweep')c=b.prop?clipOK(b,b.v('idle')):'idle';
  b.play(c,dt,mv?A.spd/stride(b):1);A.clip=c;
  if(!A.show){b.hide();return;}const y=A.y!==null&&A.kind==='seat'?A.y:heightAt(A.x,A.z),cd=hyp(A.x-camera.position.x,y-camera.position.y,A.z-camera.position.z);if(cd>62||cd<0.45){b.hide();return;}b.show(A.x,y,A.z,A.yaw,cd);}
function onTalk(A){const b=A.b;if(A.kind!=='stand'&&A.kind!=='seat'&&A.kind!=='waiter')return;
  if(A.shy){b.rk=flatHas(b,'shrug')?'shrug':'nod';b.rT=Math.max(b.rT,1.8);SH.st.shy++;if(A.kind==='stand'&&A.spot){const [x,z]=P(A.F,A.spot.u,Math.max(0.4,A.spot.v-0.3));if(okPt(x,z))A.path=[[x,z]];}return;}
  if(RND()<0.45&&A.kind!=='seat'){b.rk='pat';b.rT=Math.max(b.rT,2.4);dog.happyT=Math.max(dog.happyT||0,2.6);hearts(dog.pos.x,dog.pos.y+0.5,dog.pos.z,3);SH.st.pats++;if(!talk.length)sayB(b,A.role,'pat');}}
function hearts(x,y,z,n){for(let k=0;k<n;k++)spawn({type:'heart',x:x+R(-0.15,0.15),y:y+R(0,0.2),z:z+R(-0.15,0.15),vx:R(-0.1,0.1),vy:R(0.3,0.5),vz:R(-0.1,0.1),life:R(1.2,1.8),t:0,s:R(0.1,0.16)});}

// ---------------------------------------------------------------- who each front wants now
function wants(F,h,out){out.length=0;const tr=F.tr,sp=F.sp,open=F.open,b=F.busy,wet=WX.wet,cold=WX.sea==='winter';const add=(key,kind,role,pri,o)=>out.push({F,key,kind,role,pri,o:o||null});
  const sweep=!tr.all&&inH(h,tr.oh-0.6,tr.oh+0.45)&&h<12&&hf(F.seed,5)<0.6,stf=sp.staff[0];/* (the step swept before opening, at six fronts in ten) */
  const noSw=/^(shopDoorman|shopOffice|shopGuard|shopConcierge)$/.test(tr.staff);if(!open){if(sweep&&stf&&!noSw)add('staff','stand',tr.staff,0,{spot:stf,sweep:1,fromDoor:1});
    else if(sp.brw.length&&(h>=19||h<0.5)&&hf(F.seed,Math.floor(CLK.h))<0.3&&!wet)add('nbrw','stand',/souvenir|gallery/.test(F.T)?'shopTourist':'shopShopper',3,{spot:sp.brw[0],clip:'browse'});return out;}
  /* the door's own */let role=tr.staff;if(tr.door)role=inH(h,tr.door[0],tr.door[1])?tr.staff:tr.day||null;if(tr.staffP&&hf(F.seed,Math.floor(CLK.day*24+h))>tr.staffP)role=null;if(tr.staffH&&!tr.staffH.some(([a,c])=>inH(h,a,c)))role=null;
  if(tr.waiter&&sp.tables.length&&!wet)add('waiter','waiter',tr.staff,0);
  else if(role&&stf)add('staff','stand',role,0,{spot:stf,sweep:sweep&&!/^(shopDoorman|shopOffice|shopGuard|shopConcierge)$/.test(role)?1:0,fromDoor:1});
  if(tr.host&&sp.staff[1]&&tr.hostH.some(([a,c])=>inH(h,a,c)))add('host','stand',tr.host,1,{spot:sp.staff[1],fromDoor:1});
  /* the queue at its busy hours */if(tr.q&&sp.q.length&&(!tr.qh||inH(h,tr.qh[0],tr.qh[1]))){const n=Math.min(sp.q.length,Math.round(tr.q*b*(wet?0.6:1)));for(let k=0;k<n;k++)add('q'+k,'q','shopQueuer',1+k*0.4);}
  /* customers in and out */if(F.d||F.stepOK){const n=Math.max(1,Math.round(tr.c*(0.5+b)*(wet?0.7:1)));for(let k=0;k<Math.min(3,n);k++)add('c'+k,'cust',/hotel/.test(F.T)?'shopTourist':F.T==='office'||F.T==='bank'?'shopOffice':'shopShopper',2+k*0.7);}
  /* the terrace */const fill=(tr.terr||0)*b*(wet?0:cold?0.12:1)*(F.T==='bar'&&!inH(h,16,2)?0.3:1);if(fill>0)sp.seats.forEach((s,k)=>{if(hf(F.seed+k*31,Math.floor(CLK.h*2))<fill)add('s'+k,'seat','shopDiner',1.5+k*0.15,{seat:s});});
  /* the windows */if(tr.brw)for(let k=0;k<Math.min(tr.nb||1,sp.brw.length);k++)if(hf(F.seed+k,Math.floor(CLK.h*3))<0.35+b*0.5)add('b'+k,'stand',tr.brw,2.5+k*0.5,{spot:sp.brw[k]});
  /* the regulars, the smokers, the bar's night crowd, the busker */
  if(tr.reg&&sp.wall[0]&&hf(F.seed,21)<0.7)add('reg','stand',tr.reg,2.2,{spot:sp.wall[0]});
  if(tr.smoke&&sp.wall[1]&&(F.T!=='resto'||inH(h,14.5,17)||inH(h,22,24))&&hf(F.seed,Math.floor(CLK.h))<0.5)add('smoke','stand',tr.smoke,2.6,{spot:sp.wall[1]});
  if(tr.crowd&&sp.crowd.length&&inH(h,tr.ch3[0],tr.ch3[1])&&!wet){const n=b>0.8?3:2;for(let k=0;k<n;k++)add('cr'+k,'stand',tr.crowd,1.2+k*0.3,{spot:sp.crowd[k]});}
  if(sp.busk&&inH(h,11,21)&&!wet&&!cold)add('busk','stand','shopBusker',1.8,{spot:sp.busk});
  return out;}
/* the walk asked again the first time a front is staged (what stands on it streams in after the build): the lane ends where something does */
function relane(F){F.relaned=true;if(!F.lane)return;const bad=u=>{const [x,z]=P(F,u,F.lv,_p),k=spotKind(x,z);return k!==''&&k!=='touch';};let a=F.ua,b=F.ub;
  for(let u=F.dU;u>=F.ua;u-=0.5)if(bad(u)){a=u+0.5;break;}for(let u=F.dU;u<=F.ub;u+=0.5)if(bad(u)){b=u-0.5;break;}F.ua=Math.min(a,F.dU);F.ub=Math.max(b,F.dU);F.lane=F.ub-F.ua>=5;}
/* the director, twice a second: the nearest fronts, what each wants, the best of it within the cap; the rest let go */
const WANT=[],_w=[];let dirT=0;
function direct(){const mx=dog.pos.x,mz=dog.pos.z,h=CLK.hold!==null?CLK.hold:CLK.h;wxNow();const near=[];if(MODEL_LIST.length!==ML0&&!SH.A.some(A=>A.kind==='seat'))chairs();
  if(FG){const gx=Math.floor(mx/32),gz=Math.floor(mz/32);for(let i=gx-2;i<=gx+2;i++)for(let j=gz-2;j<=gz+2;j++)for(const F of FG.get(i*65536+j)||[]){const [x,z]=P(F,F.dU,1,_p);F.d2=hyp(x-mx,z-mz);if(F.d2<SH.actR+12)near.push(F);}}
  near.sort((a,b)=>a.d2-b.d2);for(const F of SH.near)F.near=false;SH.near=near;for(const F of near){F.near=true;F.open=F.r.open!==undefined?!!F.r.open:inH(h,F.tr.oh,F.tr.ch);F.busy=busyAt(F,h);
    F.musOn=F.open&&(F.mk==='cafe'?inH(h,7,19):F.mk==='bar'?inH(h,16,3):F.mk==='club'?inH(h,21,4):false);const [x,z]=P(F,F.dU,0.6,_p);F.mx=x;F.mz=z;}
  WANT.length=0;const act=near.filter(F=>F.d2<SH.actR).slice(0,SH.nF);for(const F of near)F.act=act.includes(F);for(const F of act)if(!F.relaned)relane(F);
  for(const F of act){wants(F,h,_w);for(const e of _w){e.s=F.d2+e.pri*6;WANT.push(e);}}
  WANT.sort((a,b)=>a.s-b.s);const keep=new Map(),cap=SH.cap;let n=0;for(const e of WANT){if(n>=cap)break;keep.set(e.F.i+'|'+e.key+'|'+e.role,e);n++;}
  const have=new Set();for(const A of SH.A){const k=A.F.i+'|'+A.key+'|'+A.role,e=keep.get(k);have.add(k);A.ret=!e&&!A.once;if(e){A.o=e.o||null;if(e.o&&e.o.spot)A.spot=e.o.spot;}}
  /* the let-go who can't be seen go at once (their room for the fronts Miko is at) */for(let i=SH.A.length-1;i>=0;i--){const A=SH.A[i];if((A.ret||A.once&&!A.F.act)&&(!A.show||hidden(A.x,A.z)))free(A);}
  for(const F of near)if(!F.open){F.boardSet=-1;F.boardOn=false;}
  for(const [k,e] of keep){if(have.has(k))continue;if(SH.A.length>=cap+8)break;const A=newActor(e.F,e);if(e.o&&e.o.spot)A.spot=e.o.spot;if(e.kind==='q')e.F.queue.push(A);}}
/* the queue's head goes in now and then */
function queues(dt){for(const F of SH.near){if(!F.act||!F.queue.length)continue;const h=F.queue[0];if(h.st!=='wait'||h.path.length)continue;if((F.qT-=dt)>0)continue;F.qT=R(5,12)/(0.5+F.busy);
  F.queue.shift();h.key='qx'+(++SER);h.once=true;h.st='qhead';for(const A of F.queue)if(A.st==='wait')A.qk=-1;}}

// ---------------------------------------------------------------- the things: hang signs, hours, boards, flags, treats (lit); neon, door light, pools (glow)
let QI=null,GI=null,QA=null,GA=null,QCELL={},GCELL={},QN=0,GN=0,QDYN=0;const QMAX=1400,GMAX=700;
function canv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function atlasQ(){const W=1024,c=canv(W,W),g=c.getContext('2d');const cell=(k,x,y,w,h)=>{QCELL[k]=[x/W,1-(y+h)/W,(x+w)/W,1-y/W];return [x,y,w,h];};
  const plate=(k,x,y,w,h,bg,fg,txt,font)=>{cell(k,x,y,w,h);g.fillStyle=bg;g.fillRect(x+4,y+4,w-8,h-8);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(x+10,y+10,w-20,h-20);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,x+w/2,y+h/2+2);};
  plate('ouvert',0,0,256,128,'#f4efe2','#b4161e','OUVERT','bold 60px Georgia,serif');plate('ferme',256,0,256,128,'#2a1a1a','#f0e6d0','FERMÉ','bold 60px Georgia,serif');
  cell('pole',512,0,32,128);g.fillStyle='#202024';g.fillRect(512,0,32,128);g.fillStyle='#c8a050';g.fillRect(512,0,32,10);
  cell('treat',560,0,64,64);g.fillStyle='#c8904a';g.beginPath();g.ellipse(592,32,26,16,0.3,0,TAU);g.fill();g.fillStyle='#8a5a2a';for(let i=0;i<5;i++){g.beginPath();g.arc(576+i*8,28+(i%2)*6,2.5,0,TAU);g.fill();}
  cell('scrap',560,64,64,64);g.fillStyle='#9a4a32';g.beginPath();g.ellipse(592,96,22,13,-0.4,0,TAU);g.fill();g.fillStyle='#e8c0a0';g.fillRect(578,92,20,4);
  cell('wood',640,0,128,128);g.fillStyle='#5a3a20';g.fillRect(640,0,128,128);
  /* the hours, as each trade keeps them */const fh=h=>{h=((h%24)+24)%24;return h===0?'minuit':(Math.floor(h)+' h'+(h%1?' 30':''));};let hx=0,hy=128;/* (a second row under the flags: no plate over another) */
  for(const T in TRD){const tr=TRD[T],txt=tr.all?'24 h sur 24':fh(tr.oh)+' à '+fh(tr.ch);if(QCELL['h:'+txt]){TRD[T].hk='h:'+txt;continue;}plate('h:'+txt,hx,hy,128,64,'#1c1c20','#e8dcc0',txt,'26px Georgia,serif');TRD[T].hk='h:'+txt;hx+=128;if(hx>=1024){hx=0;hy=hy===128?880:944;}}
  /* the boards: chalk on slate in a wooden frame */
  const BD={cafe:['CAFÉ','Latte 4,75','Cortado 4,25','Croissant 3,50'],bakery:['Sorti du four','Baguette 3,95','Chocolatine 2,95','Pain aux noix'],ice:['Crème glacée','Érable noix','Vanille','Chocolat noir'],
    resto:["Table d'hôte",'Soupe du jour','Tartare 24','Dessert maison'],fast:['POUTINE','Frites 6','Burger 12','Ouvert tard'],bar:['5 à 7','Bière 6','Cocktail 11','Musique ce soir'],
    souvenir:["Sirop d'érable",'Cartes postales','T-shirts','Bienvenue'],sale:['SOLDES','Jusqu à 30 %','Nouveautés','Entrez']};let i=0;
  for(const k in BD){const x=(i%5)*192,y=192+Math.floor(i/5)*288;cell('bd:'+k,x,y,192,288);g.fillStyle='#6a4426';g.fillRect(x,y,192,288);g.fillStyle='#1e2420';g.fillRect(x+12,y+12,168,264);
    for(let s=0;s<160;s++){g.fillStyle=`rgba(255,255,255,${Math.random()*0.05})`;g.fillRect(x+12+Math.random()*168,y+12+Math.random()*264,3,1);}
    g.textAlign='center';g.textBaseline='middle';BD[k].forEach((t,j)=>{g.fillStyle=j===0?'#f6e6a8':'#f2efe4';g.font=(j===0?'italic bold 30px':'22px')+' Georgia,serif';g.fillText(t,x+96,y+52+j*58);});g.fillStyle='#f2efe4';g.fillRect(x+40,y+78,112,2);i++;}
  /* the flags */const FL={qc:(x,y)=>{g.fillStyle='#0a46a0';g.fillRect(x,y,128,80);g.fillStyle='#fff';g.fillRect(x+54,y,20,80);g.fillRect(x,y+30,128,20);g.font='22px serif';g.textAlign='center';for(const [a,b] of [[27,15],[101,15],[27,65],[101,65]])g.fillText('⚜',x+a,y+b+7);},
    ca:(x,y)=>{g.fillStyle='#d6141c';g.fillRect(x,y,32,80);g.fillRect(x+96,y,32,80);g.fillStyle='#fff';g.fillRect(x+32,y,64,80);g.fillStyle='#d6141c';g.beginPath();const cx=x+64,cy=y+42;
      const pts=[[0,-26],[6,-12],[16,-16],[12,0],[22,-2],[18,8],[4,10],[4,22],[-4,22],[-4,10],[-18,8],[-22,-2],[-12,0],[-16,-16],[-6,-12]];pts.forEach(([a,b],k)=>k?g.lineTo(cx+a,cy+b):g.moveTo(cx+a,cy+b));g.fill();},
    p0:(x,y)=>{['#d83a3a','#f0c030','#3a8ad8','#3aa860'].forEach((c,k)=>{g.fillStyle=c;g.fillRect(x,y+k*20,128,20);});},p1:(x,y)=>{g.fillStyle='#1e2a48';g.fillRect(x,y,128,80);g.fillStyle='#f0c030';g.fillRect(x,y+34,128,12);},
    p2:(x,y)=>{g.fillStyle='#7a1f2b';g.fillRect(x,y,128,80);g.fillStyle='#e8dcc0';g.font='bold 30px Georgia,serif';g.textAlign='center';g.fillText('MTL',x+64,y+52);},p3:(x,y)=>{g.fillStyle='#2f5f3a';g.fillRect(x,y,128,80);g.fillStyle='#e8e2d8';g.beginPath();g.arc(x+64,y+40,18,0,TAU);g.fill();}};
  let fi=0;for(const k in FL){const x=fi*128,y=784;cell('fl:'+k,x,y,128,80);FL[k](x,y);fi++;}
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=4;return T;}
function atlasG(){const W=512,c=canv(W,W),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,W);const cell=(k,x,y,w,h)=>{GCELL[k]=[x/W,1-(y+h)/W,(x+w)/W,1-y/W];};
  const neon=(fn,x,y,w,h)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.strokeStyle='#fff';g.fillStyle='#fff';g.lineCap='round';g.lineJoin='round';g.shadowColor='#fff';for(const [lw,bl,a] of [[10,18,0.35],[5,8,0.7],[2.5,0,1]]){g.globalAlpha=a;g.lineWidth=lw;g.shadowBlur=bl;fn(g);}g.restore();};
  const txt=(k,s,x)=>{cell(k,x,0,256,96);neon(g=>{g.font='bold 54px "Arial Rounded MT Bold",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.strokeText(s,x+128,48);},x,0,256,96);};txt('OUVERT','OUVERT',0);txt('OPEN','OPEN',256);
  const IC={cup:g=>{g.beginPath();g.moveTo(34,50);g.lineTo(40,96);g.lineTo(80,96);g.lineTo(86,50);g.closePath();g.stroke();g.beginPath();g.arc(92,68,10,-1.4,1.4);g.stroke();for(const s of [48,62,76]){g.beginPath();g.moveTo(s,40);g.quadraticCurveTo(s-8,30,s,20);g.stroke();}},
    bread:g=>{g.beginPath();g.moveTo(18,80);g.quadraticCurveTo(64,10,110,80);g.quadraticCurveTo(64,98,18,80);g.stroke();for(const s of [44,64,84]){g.beginPath();g.moveTo(s-8,62);g.lineTo(s+4,48);g.stroke();}},
    cone:g=>{g.beginPath();g.moveTo(40,58);g.lineTo(64,112);g.lineTo(88,58);g.stroke();g.beginPath();g.arc(64,46,24,PI*0.9,PI*2.1);g.stroke();g.beginPath();g.arc(64,22,10,0,TAU);g.stroke();},
    glass:g=>{g.beginPath();g.moveTo(30,24);g.lineTo(98,24);g.lineTo(64,66);g.closePath();g.stroke();g.beginPath();g.moveTo(64,66);g.lineTo(64,104);g.moveTo(44,106);g.lineTo(84,106);g.stroke();g.beginPath();g.arc(88,20,8,0,TAU);g.stroke();},
    fork:g=>{g.beginPath();for(const s of [36,46,56]){g.moveTo(s,18);g.lineTo(s,46);}g.moveTo(34,46);g.quadraticCurveTo(46,62,58,46);g.moveTo(46,56);g.lineTo(46,108);g.moveTo(84,18);g.quadraticCurveTo(100,50,84,62);g.lineTo(84,108);g.stroke();},
    bag:g=>{g.beginPath();g.rect(28,44,72,64);g.stroke();g.beginPath();g.arc(64,44,18,PI,0);g.stroke();},
    star:g=>{g.beginPath();for(let k=0;k<10;k++){const r=k%2?18:44,a=k*PI/5-PI/2;const x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;k?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.stroke();},
    frame:g=>{g.beginPath();g.rect(22,26,84,76);g.stroke();g.beginPath();g.moveTo(30,92);g.lineTo(56,60);g.lineTo(72,78);g.lineTo(84,66);g.lineTo(100,92);g.stroke();g.beginPath();g.arc(84,44,8,0,TAU);g.stroke();},
    leaf:g=>{g.beginPath();const P0=[[64,14],[72,38],[92,30],[86,54],[108,56],[96,70],[72,70],[70,96],[58,96],[56,70],[32,70],[20,56],[42,54],[36,30],[56,38]];P0.forEach(([a,b],k)=>k?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.stroke();g.beginPath();g.moveTo(64,96);g.lineTo(64,114);g.stroke();},
    bed:g=>{g.beginPath();g.moveTo(18,96);g.lineTo(18,40);g.moveTo(18,76);g.lineTo(110,76);g.lineTo(110,96);g.stroke();g.beginPath();g.arc(38,62,10,0,TAU);g.stroke();}};
  let k=0;for(const n in IC){const x=(k%4)*128,y=96+Math.floor(k/4)*128;cell('i:'+n,x,y,128,128);g.save();g.translate(x,y);neon(IC[n],0,0,128,128);g.restore();k++;}
  {const x=256,y=352;cell('blob',x,y,128,128);const gr=g.createRadialGradient(x+64,y+64,0,x+64,y+64,62);gr.addColorStop(0,'rgba(255,255,255,0.9)');gr.addColorStop(0.5,'rgba(255,255,255,0.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y,128,128);}
  {const x=384,y=352;cell('door',x,y,128,128);const gr=g.createLinearGradient(x,y,x+128,y);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(0.2,'rgba(255,255,255,0.8)');gr.addColorStop(0.8,'rgba(255,255,255,0.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y,128,128);
    const g2=g.createLinearGradient(x,y,x,y+128);g2.addColorStop(0,'rgba(0,0,0,0.6)');g2.addColorStop(0.15,'rgba(0,0,0,0)');g.globalCompositeOperation='destination-out';g.fillStyle=g2;g.fillRect(x,y,128,128);g.globalCompositeOperation='source-over';}
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;return T;}
const ICON={cup:'i:cup',bread:'i:bread',cone:'i:cone',glass:'i:glass',fork:'i:fork',bag:'i:bag',star:'i:star',frame:'i:frame',leaf:'i:leaf'};
function instMat(base,lit){base.onBeforeCompile=sh=>{sh.uniforms.uTime=uTime;sh.vertexShader='attribute vec4 iuv;attribute vec4 iex;uniform float uTime;varying float vEm;\n'+sh.vertexShader
    .replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=mix(iuv.xy,iuv.zw,uv);\n#endif\nvEm=iex.y;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nif(iex.x>0.0){float w=position.x+0.5,hg=0.5-position.y;float a=iex.x*(0.25*w+0.75*hg*w+0.1*hg);transformed.z+=sin(uTime*6.0+w*5.5+hg*2.0+iex.z)*0.11*a;transformed.y+=sin(uTime*4.3+w*4.0+iex.z)*0.025*a;}');
  sh.fragmentShader='varying float vEm;\n'+sh.fragmentShader;if(lit)sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vEm;');};
  base.customProgramCacheKey=()=>lit?'shopq1':'shopg1';return base;}
function makeProps(){const geo=new THREE.PlaneGeometry(1,1,6,2);
  QI=new THREE.InstancedMesh(geo,instMat(new THREE.MeshLambertMaterial({map:atlasQ(),alphaTest:0.5,side:THREE.DoubleSide}),true),QMAX);
  QA=[new THREE.InstancedBufferAttribute(new Float32Array(QMAX*4),4),new THREE.InstancedBufferAttribute(new Float32Array(QMAX*4),4)];geo.setAttribute('iuv',QA[0]);geo.setAttribute('iex',QA[1]);
  const g2=new THREE.PlaneGeometry(1,1);GI=new THREE.InstancedMesh(g2,instMat(new THREE.MeshBasicMaterial({map:atlasG(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}),false),GMAX);
  GA=[new THREE.InstancedBufferAttribute(new Float32Array(GMAX*4),4),new THREE.InstancedBufferAttribute(new Float32Array(GMAX*4),4)];g2.setAttribute('iuv',GA[0]);g2.setAttribute('iex',GA[1]);
  for(const m of [QI,GI]){m.count=0;m.frustumCulled=false;m.userData.noFig=true;m.name=m===QI?'shopThings':'shopGlow';m.visible=false;scene.add(m);}GI.setColorAt(0,new THREE.Color(0,0,0));GI.renderOrder=3;}
const _m=new THREE.Matrix4(),_qt=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new V3(),_s=new V3(),_c=new THREE.Color();
function putQ(i,x,y,z,yaw,pitch,w,h,cellK,fl=0,em=0,ph=0){_e.set(pitch,yaw,0,'YXZ');_qt.setFromEuler(_e);_m.compose(_v.set(x,y,z),_qt,_s.set(w,h,1));QI.setMatrixAt(i,_m);const c=QCELL[cellK]||QCELL.wood;QA[0].setXYZW(i,c[0],c[1],c[2],c[3]);QA[1].setXYZW(i,fl,em,ph,0);}
function putG(i,x,y,z,yaw,pitch,w,h,cellK){_e.set(pitch,yaw,0,'YXZ');_qt.setFromEuler(_e);_m.compose(_v.set(x,y,z),_qt,_s.set(w,h,1));GI.setMatrixAt(i,_m);const c=GCELL[cellK]||GCELL.blob;GA[0].setXYZW(i,c[0],c[1],c[2],c[3]);GA[1].setXYZW(i,0,0,0,0);}
/* the fronts within 90 m laid out (when Miko has moved 15 m, the hour turned, a board went out); their glow's brightness each frame */
let PX=1e9,PZ=1e9,PH=-1,PB=0;const GL=[];
/* the drawn face at (u, v0) at height y: the street-most wall quad there (world.js COVER), so a thing hung on the glass sits on it, never behind it */
function faceV(F,u,v0,y){if(!AUDIT.coverAt)return v0;const [x,z]=P(F,u,v0,_p);const L=AUDIT.coverAt(x,z,y,F.nx,F.nz,1.2);return L.length&&L[0].o>-0.6?v0+Math.max(0,L[0].o)+0.04:v0;}
function layProps(){const mx=dog.pos.x,mz=dog.pos.z,h=CLK.hold!==null?CLK.hold:CLK.h;PX=mx;PZ=mz;PH=Math.floor(h*2);let nq=0,ng=0;GL.length=0;const out=Math.atan2;
  for(const F of SH.FR){const [cx,cz]=P(F,F.dU,0.5,_p);if(Math.abs(cx-mx)>90||Math.abs(cz-mz)>90)continue;if(nq>QMAX-60||ng>GMAX-12)break;
    const open=F.r.open!==undefined?!!F.r.open:inH(h,F.tr.oh,F.tr.ch),yo=out(F.nx,F.nz),gy=heightAt(...P(F,F.dU,0.6,[0,0])),[dx,dz]=P(F,F.dU,faceV(F,F.dU,F.vd,gy+1.55),[0,0]);
    /* the hang sign on the door, the hours by it */if(F.d||F.bays.length){putQ(nq++,dx,gy+1.55,dz,yo,0,0.36,0.18,open?'ouvert':'ferme',0,open?0.25:0.1);
      const s=-(F.qs||1),hu=F.dU+s*(F.dW/2+0.28),[hx,hz]=P(F,hu,faceV(F,hu,0,gy+1.45),[0,0]);putQ(nq++,hx,gy+1.45,hz,yo,0,0.26,0.13,F.tr.hk,0,0.12);}
    /* the board, out while it's open */const B=F.sp.board;if(B&&open&&(F.boardOn||F.boardSet!==0)){const a=0.2,L=0.9,Wd=0.56;for(const sd of [1,-1]){const yy=yo+(sd>0?0:PI),bx=B.x+Math.sin(yy)*L*Math.sin(a)/2,bz=B.z+Math.cos(yy)*L*Math.sin(a)/2;putQ(nq++,bx,B.y+L*Math.cos(a)/2,bz,yy,-a,Wd,L,'bd:'+F.tr.board);}}
    /* the flag(s) */const fg=F.flag;if(fg){const fy=Math.atan2(-F.nz,F.nx),fv=faceV(F,fg.u,0,fg.y+2.7)-0.04;for(const [k,du] of fg.two?[[fg.k,-0.45],['ca',0.45]]:[[fg.k,0]]){const [px,pz]=P(F,fg.u+du,fv+0.55,[0,0]),py=fg.y+2.78;putQ(nq++,px,py,pz,fy,0,1.0,0.045,'pole');const [qx,qz]=P(F,fg.u+du,fv+0.6,[0,0]);putQ(nq++,qx,py-0.33,qz,fy,0,0.85,0.56,'fl:'+k,1,0,F.seed%7+du*3);}}
    /* the glow: neon in the window, its icon, the door's light, the pools on the walk */
    if(F.tr.neon){const wb=F.bays.find(b=>!b.door)||F.bays[0];const u=wb?wb.u+(wb.door?F.dW/2+0.45:0):F.dU+F.dW/2+0.6,wv=faceV(F,u,Math.max(0,wb&&!wb.door?wb.v||0:0),gy+1.62),[nx,nz]=P(F,u,wv,[0,0]);/* (on its own bay's glass, in front of it) */GL.push({F,i:ng,k:'neon'});putG(ng++,nx,gy+1.62,nz,yo,0,0.62,0.23,F.tr.neon);
      const ib=F.bays.filter(b=>!b.door)[1];if(F.tr.icon&&ICON[F.tr.icon]){const u2=ib?ib.u:u+(u>F.dU?0.75:-0.75);if(!ib&&Math.abs(u2-F.dU)<F.dW/2+0.3){}else{const [ix,iz]=P(F,u2,faceV(F,u2,Math.max(0,ib?ib.v||0:0),gy+1.7),[0,0]);GL.push({F,i:ng,k:'icon'});putG(ng++,ix,gy+1.7,iz,yo,0,0.5,0.5,ICON[F.tr.icon]);}}}
    if(F.d||F.bays.length){GL.push({F,i:ng,k:'door'});putG(ng++,dx,gy+1.1,dz,yo,0,F.dW+0.3,2.2,'door');const pv=Math.min(1.5,F.sd*0.5),[px,pz]=P(F,F.dU,pv,[0,0]);GL.push({F,i:ng,k:'pool'});putG(ng++,px,heightAt(px,pz)+0.035,pz,Math.atan2(-F.tz,F.tx),-PI/2,F.dW+2.6,Math.min(2.6,F.sd*0.9),'blob');}}
  QN=nq;GN=ng;QI.count=QN;GI.count=GN;QI.instanceMatrix.needsUpdate=true;QA[0].needsUpdate=true;QA[1].needsUpdate=true;GI.instanceMatrix.needsUpdate=true;GA[0].needsUpdate=true;GA[1].needsUpdate=true;
  QI.visible=QN>0;GI.visible=GN>0;PB=boards();}
const boards=()=>{let n=0;for(const F of SH.near)if(F.boardOn)n++;return n;};
function glowTick(t){const nk=TOD.winK,dk=1-nk;for(const e of GL){const F=e.F,open=F.near?F.open:F.r.open!==false;let k=0,col=F.tr.col||0xffc080;
    if(e.k==='neon'){k=open?0.5*dk+1.0*nk:0;col=F.tr.neon==='OPEN'?0xff3050:0xff4038;if(open&&F.act&&(F.seed+Math.floor(t*7))%97===0)k*=0.2;}
    else if(e.k==='icon'){k=open?(0.4*dk+0.9*nk)*(F.T==='bar'||F.T==='club'?0.75+0.25*Math.sin(t*3+F.seed):1):0;}
    else if(e.k==='door'){k=(open?0.06+0.28*nk:0)+F.doorK*(0.15+0.55*nk);col=0xffc890;}
    else if(e.k==='pool'){k=open?0.32*nk+F.doorK*0.25*nk:0;col=F.tr.col||0xffc080;}
    _c.setHex(col).multiplyScalar(k);GI.setColorAt(e.i,_c);}if(GI.instanceColor)GI.instanceColor.needsUpdate=true;}
/* things in the air for a moment: a treat thrown, a scrap dropped */
const FLY=[];
function flyTick(dt){if(!QI)return;let n=QN;for(let i=FLY.length-1;i>=0;i--){const f=FLY[i];f.t+=dt;const u=Math.min(1,f.t/f.dur);const x=f.a[0]+(f.b[0]-f.a[0])*u,z=f.a[2]+(f.b[2]-f.a[2])*u,y=f.a[1]+(f.b[1]-f.a[1])*u+f.arc*4*u*(1-u);
    if(n<QMAX){const yaw=Math.atan2(camera.position.x-x,camera.position.z-z);putQ(n++,x,y,z,yaw,0,f.s,f.s*0.7,f.k);}if(u>=1&&f.t>f.dur+f.hold){FLY.splice(i,1);if(f.done)f.done();}}
  if(n!==QI.count||FLY.length){QI.count=n;QI.instanceMatrix.needsUpdate=true;QA[0].needsUpdate=true;QA[1].needsUpdate=true;QI.visible=n>0;}}

// ---------------------------------------------------------------- Miko at a front (X): a treat at the bakery's door, a scrap at the terrace, a look in the window
const pr=document.createElement('div');pr.className='mk-prompt';pr.style.opacity=0;pr.id='shopprompt';
function mountPrompt(){if(pr.parentNode)return;const first=document.querySelector('.mk-prompt');if(first&&first.parentNode===document.body)document.body.insertBefore(pr,first);else document.body.appendChild(pr);}
let XC=null,xT=0,XS=null;const XW={treat:'sniff',scrap:'sit',look:'look'};
function xScan(dt){xT-=dt;if(xT>0)return;xT=0.12;XC=null;const ok=document.body.classList.contains('playing')&&!S.indoor&&!S.fly&&!S.menuOpen&&!dog.ride&&!S.cine&&!XS;if(!ok){show(null);return;}
  const mx=dog.pos.x,mz=dog.pos.z;let best=null,bd=1e9;
  for(const F of SH.near){if(F.d2>9||F.xCool>0||!F.open)continue;const x=F.tr.x;
    if(x==='treat'){const st=SH.A.find(A=>A.F===F&&A.key==='staff'&&A.show&&A.st==='work'&&!A.shy);if(!st)continue;const [sx,sz]=P(F,F.dU,F.stv+0.3,_p),d=hyp(mx-sx,mz-sz);if(d<1.6&&d<bd){bd=d;best={k:'treat',F,A:st};}}
    if(F.sp.seats.length){for(const A of SH.A){if(A.F!==F||A.kind!=='seat'||!A.show)continue;const d=hyp(mx-A.x,mz-A.z);if(d<1.5&&d<bd){bd=d;best={k:'scrap',F,A};}}}
    if(x==='look'||F.pet){for(const s of F.sp.brw){const [wx,wz]=P(F,s.u,s.v+0.1,_p),d=hyp(mx-wx,mz-wz);if(d<1.4&&d<bd){bd=d;best={k:'look',F,s};}}}}
  XC=best;show(best);}
function show(c){mountPrompt();const want=!!c&&(!window.__hudPrompt||window.__hudPrompt===pr||parseFloat(window.__hudPrompt.style.opacity||0)<0.05);if(c){const t='<b>X</b> '+XW[c.k];if(pr._t!==t){pr._t=t;pr.innerHTML=t;}}pr.style.opacity=want?0.92:0;}
addEventListener('keydown',e=>{if(e.code==='KeyX')SH.st.xKeys=(SH.st.xKeys||0)+1;if(e.code!=='KeyX'||e.repeat||!XC||XS||S.menuOpen||S.indoor||!document.body.classList.contains('playing'))return;if(window.__hudPrompt&&window.__hudPrompt!==pr)return;
  startX(XC);e.preventDefault();e.stopImmediatePropagation();},true);
function startX(c){const F=c.F;XS={...c,t:0,step:0};pr.style.opacity=0;F.xCool=c.k==='treat'?75:c.k==='scrap'?60:25;dog.mv=null;}
function xTick(dt){if(!XS)return;const X=XS,F=X.F;X.t+=dt;const face=(x,z)=>{dog.yaw+=angDiff(dog.yaw,Math.atan2(x-dog.pos.x,z-dog.pos.z))*Math.min(1,dt*6);};const mouth=()=>[dog.pos.x+Math.sin(dog.yaw)*0.32,dog.pos.y+0.3,dog.pos.z+Math.cos(dog.yaw)*0.32];
  if(X.k==='treat'){const A=X.A,b=A.b;face(A.x,A.z);if(X.step===0){dog.sitReq=true;A.tyaw=Math.atan2(dog.pos.x-A.x,dog.pos.z-A.z);A.fx={clip:'throw',t:0.9};sayB(b,A.role,'treat');X.step=1;}
    if(X.step===1&&X.t>0.5){const m=mouth();FLY.push({k:'treat',a:[A.x+Math.sin(A.yaw)*0.25,heightAt(A.x,A.z)+1.35,A.z+Math.cos(A.yaw)*0.25],b:m,arc:0.6,dur:0.6,t:0,s:0.1,hold:0});X.step=2;}
    if(X.step===2&&X.t>1.1){dog.eatT=1.9;dog.eatKind='food';dog.happyT=Math.max(dog.happyT||0,4);audioQ.push(['kibble',dog.pos.x,dog.pos.z]);hearts(dog.pos.x,dog.pos.y+0.55,dog.pos.z,4);SH.st.treats++;X.step=3;}
    if(X.t>2.4)XS=null;return;}
  if(X.k==='scrap'){const A=X.A;face(A.x,A.z);if(X.step===0){dog.sitReq=true;X.step=1;}
    if(X.step===1&&X.t>1.0){A.fx={clip:'sitFeed',t:1.8};sayB(A.b,A.role,'scrap');X.step=2;}
    if(X.step===2&&X.t>1.9){const m=mouth();FLY.push({k:'scrap',a:[A.x+Math.sin(A.yaw)*0.3,A.y!==null?A.y+0.75:dog.pos.y+0.75,A.z+Math.cos(A.yaw)*0.3],b:[m[0],dog.pos.y+0.03,m[2]],arc:0.1,dur:0.45,t:0,s:0.09,hold:0.9});X.step=3;}
    if(X.step===3&&X.t>2.5){dog.sitReq=false;dog.eatT=1.7;dog.eatKind='food';dog.happyT=Math.max(dog.happyT||0,3.5);audioQ.push(['kibble',dog.pos.x,dog.pos.z]);SH.st.scraps++;X.step=4;}
    if(X.t>4.2)XS=null;return;}
  if(X.k==='look'){const s=X.s,[wx,wz]=P(F,s.u,0,_p);face(wx,wz);if(X.step===0){dog.sitReq=true;dog.happyT=Math.max(dog.happyT||0,2.5);SH.st.looks++;
      const k=SH.A.find(A=>A.F===F&&A.key==='staff'&&A.show);if(k&&hyp(k.x-dog.pos.x,k.z-dog.pos.z)<9){k.b.rk='wave';k.b.rT=2.5;sayB(k.b,k.role,'window');}
      const y=heightAt(wx,wz);for(let i=0;i<5;i++)spawn({type:'heart',x:wx+F.tx*R(-0.4,0.4)+F.nx*0.15,y:y+R(0.8,1.6),z:wz+F.tz*R(-0.4,0.4)+F.nz*0.15,vx:0,vy:R(0.1,0.25),vz:0,life:R(1,1.6),t:0,s:R(0.06,0.1)});
      if(F.pet)SND.at('meow',wx,wz,1);X.step=1;}
    if(X.t>3.2){dog.sitReq=false;XS=null;}}}

// ---------------------------------------------------------------- each frame
let T=0,started=false,tickN=0;const NEARS=[];
function tick(dt){if(!SH.on||!SH.ready){return;}const t0=performance.now();T+=dt;dt=Math.min(dt,0.1);
  const off=S.indoor||S.npcs===false;if(off){for(const A of SH.A)A.b.hide();if(QI){QI.visible=false;GI.visible=false;}show(null);return;}
  if((dirT-=dt)<=0){dirT=0.5;try{direct();}catch(e){SH.err=String(e&&e.stack||e);console.warn('[shops]',e);}}
  queues(dt);
  for(let i=SH.A.length-1;i>=0;i--){const A=SH.A[i];try{upd(A,dt);}catch(e){SH.err=String(e&&e.stack||e);A.st='gone';}if(A.st==='gone')free(A);}
  for(const F of SH.near){F.xCool-=dt;F.doorT=Math.max(0,F.doorT-dt);F.doorK+=((F.doorN>0||F.doorT>0.6?1:0)-F.doorK)*Math.min(1,dt*5);F.terrK=F.sp.seats.some(s=>s.who)?1:0;
    /* the street's sound at each staged front: its trade's, now and then */
    if(F.act&&F.open&&(F.nT-=dt)<=0){F.nT=R(2.5,7)/(0.45+F.busy);const W=F.tr.snd;let tot=0;for(const k in W)tot+=W[k];if(tot>0){let r=RND()*tot,k0=null;for(const k in W){r-=W[k];if(r<=0){k0=k;break;}}
      const terr=F.sp.tables.length&&/^(glass|glassM|plate|cutlery|clink)$/.test(k0)?pick(F.sp.tables):null,x=terr?terr.x:F.mx,z=terr?terr.z:F.mz;SND.at(k0,x,z,0.9);}}
    /* the bakery's warm breath in the morning cold */if(F.act&&F.open&&F.T==='bakery'&&(CLK.h<11||WX.sea==='winter')&&RND()<dt*0.6){const [sx,sz]=P(F,F.dU,F.vd+0.3,_p),y=heightAt(sx,sz);spawn({type:'steam',x:sx+F.tx*R(-0.3,0.3),y:y+R(1.6,2.0),z:sz+F.tz*R(-0.3,0.3),vx:F.nx*R(0.2,0.4),vy:R(0.12,0.3),vz:F.nz*R(0.2,0.4),life:R(1.2,2),t:0,s:R(0.2,0.32)});}
    /* the busker heard */}
  for(const A of SH.A)if(A.key==='busk'&&A.show&&A.st==='work'&&(A.bT=(A.bT||0)-dt)<=0){A.bT=R(5,8);SND.at('accordion',A.x,A.z,0.9);}
  NEARS.length=0;for(const F of SH.near)NEARS.push({F,d:F.d2});try{SND.tick(dt,NEARS);}catch(e){SH.err=String(e);}
  if(QI){const h=CLK.hold!==null?CLK.hold:CLK.h;const pb=boards();if(hyp(dog.pos.x-PX,dog.pos.z-PZ)>15||Math.floor(h*2)!==PH||pb!==PB)layProps();glowTick(T);flyTick(dt);}
  xScan(dt);xTick(dt);SH.st.tickMs=SH.st.tickMs*0.95+(performance.now()-t0)*0.05;}
people.push({update:tick,shops:true});
/* built once the signs are (bizsigns.js needs the town); a few seconds after the start */
function waitBuild(){if(BIZSIGNS.length&&DOORREG.length&&MODEL_LIST.length){build().catch(e=>{SH.err=String(e&&e.stack||e);console.warn('[shops] build',e);});return;}setTimeout(waitBuild,1500);}
setTimeout(waitBuild,2000);

// ---------------------------------------------------------------- (tests) each front's state: its people, its sign, its sound, walls, props
SH.audit=()=>{const out=[];for(const F of SH.near){const As=SH.A.filter(A=>A.F===F);const vis=As.filter(A=>A.show&&A.b.slot>=0);const bad=[];
    for(const A of vis){const k=spotKind(A.x,A.z);if(A.kind==='seat')continue;if(k==='bld'||k==='face'||k==='water'||k==='road'){const q=UV(F,A.x,A.z,[0,0]);if(!(A.ds&&q[1]<Math.max(F.vd+0.3,F.stv+0.6)&&Math.abs(q[0]-F.dU)<F.dW/2+0.45))bad.push(A.role+':'+k+':'+A.kind+':'+A.st+(A.ds?'/'+A.ds.ph:'')+':'+q[0].toFixed(1)+','+q[1].toFixed(1));}}
    const props=[];const B=F.sp.board;if(B&&Math.abs(B.u-F.dU)<F.dW/2+0.6)props.push('board on door');if(F.flag&&Math.abs(F.flag.u-F.dU)<F.dW/2+0.5)props.push('flag on door');
    for(const A of vis)if(A.kind==='stand'&&A.st==='work'&&A.spot&&Math.abs(A.spot.u-F.dU)<F.dW/2+0.2&&A.spot.v<1.4)props.push('person in doorway');
    out.push({i:F.i,name:F.name,T:F.T,d:+F.d2.toFixed(1),open:F.open,act:F.act,sign:F.r.slot>=0||F.r.painted>=0,door:!!F.d,lane:F.lane,sd:+F.sd.toFixed(1),
      people:vis.length,roles:vis.map(A=>A.role.replace(/^shop/,'')+':'+A.clip),seats:F.sp.seats.length,board:!!B,boardOn:F.boardOn,flag:!!F.flag,walls:bad,props,
      music:F.mk&&SND.mus[F.mk]&&SND.mus[F.mk].F===F?+SND.mus[F.mk].gv.toFixed(3):0,snd:Object.keys(F.tr.snd||{}).length+(F.mk?1:0)});}return out;};
/* (tests: before and after) everything staged put away, or back */
SH.xc=()=>XC&&{k:XC.k,F:XC.F.name};SH.pressX=()=>{if(XC&&!XS){startX(XC);return true;}return false;};SH.xs=()=>XS&&{k:XS.k,step:XS.step,t:+XS.t.toFixed(2)};
SH.props={get QI(){return QI;},get GI(){return GI;},get GL(){return GL;},lay:()=>layProps(),chairs:()=>chairs()};
SH.setOn=v=>{SH.on=!!v;if(!v){for(const A of SH.A)A.b.hide();if(QI){QI.visible=false;GI.visible=false;}show(null);}else PX=1e9;};
SH.find=s=>SH.FR.filter(F=>F.name.toLowerCase().includes(String(s).toLowerCase()));
SH.spot=F=>{const p=P(F,F.dU,F.stv+1.2);return {x:p[0],z:p[1],yaw:Math.atan2(-F.nx,-F.nz),fx:F.ox+F.tx*F.dU,fz:F.oz+F.tz*F.dU};};/* (where to stand to see it: on the walk facing its door) */
SH.P=P;SH.ROLES=ROLES;SH.SND=SND;SH.wants=F=>{const o=[];wants(F,CLK.hold!==null?CLK.hold:CLK.h,o);return o.map(e=>e.key+':'+e.role);};
