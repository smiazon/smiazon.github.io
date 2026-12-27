// ============================================================================
//  MIKO — signals: the town's shared ears (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one
//  event ripples through the whole district.")
//  Nothing is wired to anything else. A thing that happens says so once, with where and how loud: emit('ship_horn', {x, z, loud}).
//  Whatever cares listens for the name: on('ship_horn', fn, {x, z, range}). The bus works out the rest: how far each listener is from
//  the source, when it hears it (sound goes 343 m a second, so a horn reaches the quay first and Notre-Dame Street last) and how strong
//  it still is when it gets there (quieter with distance). The listener is handed {d, delay, k (0..1), x, z, sig, item} and does its own
//  thing, after its own moment to react.
//
//  The signals (the plan's table): time, weather, gust, bell, ship_horn, train, music, crowd, lights_on, spill, event. Any other name works too.
//  Kinds of listener:
//    on(name, fn)                                  global: everything with that name, at once, full strength
//    on(name, fn, {x, z, range})                   a fixed spot: only within range of the source, delayed and attenuated
//    on(name, fn, {p: vec3, range})                a moving thing (p.x, p.z read when the signal goes out)
//    on(name, fn, {list, pos(item, out), filter, range})   a whole herd at once (the gulls, the dogs, the buskers): one delivery each
//    options: alive (an invented [New] reaction: off with the Alive layer), min (ignore anything weaker), tag (its name in the log)
//  emit(name, {x, z, loud, range, speed, delay, alive, src, quiet, ...anything}) → how many will hear it.
//    range: how far it carries (the defaults below); speed: metres a second (343 for sound, a gust's own for wind, Infinity for news);
//    alive: an invented [New] sender (silent with the layer off); quiet: not written in the log (the clock's every minute).
//  Cheap: emit is a loop over that name's listeners only (nothing at all when nobody listens); deliveries wait in a small pooled queue
//  drained once a frame (tick, main.js); no allocation per frame.
//  Debug: window.__mikoSig: log() the last 50 deliveries (when, which, from where, to whom, distance, delay, strength), stats() how often
//  each was sent and from where last, emit/on/off by hand, alive(), and hornchain.js adds horn() and test3().
//
//  THE ALIVE LAYER (the owner: "Put invented additions on a separate "Alive" layer I can switch off."): S.noAlive (core.js; ?alive=0 in the
//  URL, the Settings row "Alive layer", kept in miko.alive) turns every invented reaction off at once, live. alive() is the test every
//  [New] thing reads; listeners and senders marked alive:true are skipped by the bus itself.
// ============================================================================
import {S} from './core.js';
import {CLK,TOD} from './daytime.js';

export const SOUND=343;
/* how far each signal carries and how fast, unless the sender says otherwise. A signal with no x, z is global (everyone, at once) */
const DEF={
  time:{}, weather:{}, lights_on:{},
  gust:{speed:9,range:220},/* (the wind's own pace: a gust off the river reaches the second street a few seconds later) */
  bell:{range:1100}, ship_horn:{range:1500}, train:{range:600}, music:{range:60},
  crowd:{speed:Infinity,range:200}, spill:{speed:Infinity,range:25}, event:{range:800}};
const NONE={};
const L=Object.create(null);/* name → listeners */
const STAT=Object.create(null);/* name → {n, t, x, z, src}: who sent what, last */
const Q=[],POOL=[],DUE=[];let now=0,seq=0;

export const alive=()=>!S.noAlive;
export const time=()=>now;

export function on(name,fn,o){const l={name,fn,range:Infinity,x:undefined,z:undefined,p:null,list:null,pos:null,filter:null,alive:false,min:0,tag:name+'#'+(++seq),dead:false};
  if(o)for(const k in o)if(o[k]!==undefined)l[k]=o[k];(L[name]||(L[name]=[])).push(l);return l;}
export function off(l){if(!l||l.dead)return;l.dead=true;const a=L[l.name];if(a){const i=a.indexOf(l);if(i>=0)a.splice(i,1);}}

const _p={x:0,z:0};
export function emit(name,o){o=o||NONE;const st=STAT[name]||(STAT[name]={n:0,t:0,x:null,z:null,src:'',heard:0});st.n++;st.t=now;st.x=o.x??null;st.z=o.z??null;st.src=o.src||'';
  if(o.alive&&S.noAlive)return 0;const a=L[name];if(!a||!a.length)return 0;
  const d0=DEF[name]||NONE,has=o.x!==undefined&&o.z!==undefined,R=o.range??d0.range??Infinity,sp=o.speed??d0.speed??SOUND,loud=o.loud??1;let n=0;
  for(let i=0;i<a.length;i++){const l=a[i];if(l.dead||(l.alive&&S.noAlive))continue;
    if(l.list){const li=l.list;for(let j=0;j<li.length;j++){const it=li[j];if(l.filter&&!l.filter(it))continue;l.pos(it,_p);n+=put(name,o,l,it,_p.x,_p.z,has,R,sp,loud);}}
    else if(l.p)n+=put(name,o,l,null,l.p.x,l.p.z,has,R,sp,loud);
    else if(l.x!==undefined)n+=put(name,o,l,null,l.x,l.z,has,R,sp,loud);
    else n+=put(name,o,l,null,NaN,NaN,false,R,sp,loud);}
  st.heard+=n;return n;}
function put(name,o,l,it,x,z,has,R,sp,loud){let d=0,k=loud,dl=0;
  if(has&&x===x){d=Math.hypot(x-o.x,z-o.z);if(d>R||d>l.range)return 0;if(R<Infinity)k=loud*Math.pow(1-d/R,1.5);dl=sp===Infinity?0:d/sp;}
  if(k<l.min)return 0;const q=POOL.pop()||{};q.t=now+dl+(o.delay||0);q.name=name;q.o=o;q.l=l;q.it=it;q.d=d;q.dl=dl;q.k=k;Q.push(q);return 1;}

/* the log: the last 50 deliveries, in a ring (no allocation once full) */
const LOGN=50,LOG=[];let li=0,ln=0;for(let i=0;i<LOGN;i++)LOG.push({t:0,ms:0,sig:'',src:'',to:'',d:0,delay:0,k:0,x:0,z:0});
const EV={name:'',x:0,z:0,d:0,delay:0,k:0,sig:null,item:null,t:0};
function deliver(q){const l=q.l;if(l.dead||(l.alive&&S.noAlive))return;const o=q.o;
  EV.name=q.name;EV.x=o.x;EV.z=o.z;EV.d=q.d;EV.delay=q.dl;EV.k=q.k;EV.sig=o;EV.item=q.it;EV.t=now;
  if(!o.quiet){const e=LOG[li];e.t=+now.toFixed(2);e.ms=Math.round(performance.now());e.sig=q.name;e.src=o.src||'';e.to=l.tag;e.d=+q.d.toFixed(1);e.delay=+q.dl.toFixed(2);e.k=+q.k.toFixed(2);e.x=o.x===undefined?null:+o.x.toFixed(1);e.z=o.z===undefined?null:+o.z.toFixed(1);li=(li+1)%LOGN;if(ln<LOGN)ln++;}
  try{l.fn(EV);}catch(er){console.warn('[signals]',q.name,l.tag,er);}}
const byT=(a,b)=>a.t-b.t;
/* once a frame (main.js): the clock moves on and whatever has arrived is handed over, in the order it arrived */
export function tick(dt){now+=dt;if(!Q.length)return;DUE.length=0;
  for(let i=0;i<Q.length;){const q=Q[i];if(q.t>now){i++;continue;}Q[i]=Q[Q.length-1];Q.pop();DUE.push(q);}
  if(DUE.length>1)DUE.sort(byT);for(let i=0;i<DUE.length;i++){const q=DUE[i];deliver(q);q.o=q.l=q.it=null;POOL.push(q);}DUE.length=0;}

// ---------------------------------------------------------------- the clock as a sender (daytime.js calls CLK.sig after every step)
/* time: each game minute (one a real second, kept out of the log but on the hour); lights_on: when the street lamps come on at dusk
   ({on:true}) and go off after dawn ({on:false}) */
const CS={m:-1,h:-1,lamp:-1},TIME={h:0,hour:0,min:0,day:0,onHour:false,quiet:true,src:'clock'},LAMP={on:false,h:0,src:'clock'};
CLK.sig=()=>{const h=TOD.h,m=Math.floor(h*60);if(m!==CS.m){const first=CS.m<0;CS.m=m;const hh=Math.floor(h),top=hh!==CS.h;CS.h=hh;
    if(!first){TIME.h=h;TIME.hour=hh;TIME.min=m%60;TIME.day=CLK.day;TIME.onHour=top;TIME.quiet=!top;emit('time',TIME);}}
  const lit=TOD.lampK>0.5?1:0;if(lit!==CS.lamp){const first=CS.lamp<0;CS.lamp=lit;if(!first){LAMP.on=!!lit;LAMP.h=h;emit('lights_on',LAMP);}}};

// ---------------------------------------------------------------- the Settings row (menu.js) and the debug handle
export const ALIVE_SETTING={id:'alive',name:'Alive layer',key:'',vals:[true,false],lab:v=>v?'On':'Off',get:()=>!S.noAlive,
  set:v=>{S.noAlive=!v;try{localStorage.setItem('miko.alive',v?'1':'0');}catch(_){}}};
export const SIG={emit,on,off,tick,alive,time,SOUND,DEF,
  log:(n=LOGN)=>{const out=[];for(let i=0;i<Math.min(n,ln);i++){const e=LOG[(li-1-i+LOGN*2)%LOGN];out.push({...e});}return out.reverse();},
  clear:()=>{li=ln=0;},
  stats:()=>{const o={};for(const k in STAT)o[k]={...STAT[k],t:+STAT[k].t.toFixed(1)};return o;},
  listeners:()=>{const o={};for(const k in L)o[k]=L[k].map(l=>l.tag+(l.list?'×'+l.list.length:'')+(l.alive?' [New]':''));return o;},
  pending:()=>Q.length};
if(typeof window!=='undefined')window.__mikoSig=SIG;
