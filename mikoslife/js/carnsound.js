// ============================================================================
//  MIKO - the carnival's sound (2026-12-24, the owner: "i want a stage concert in an area, with music and same sound principals", "crowd music
//  sounds everywhere, sounds dynamic").
//  The rules are the ones of the other concerts (events.js stageAudio): a live recording on the wall clock, so everybody hears the same moment of
//  the set; one place each, louder and brighter close by, dull behind things, a little slap and a short dark tail. Here there are many places at
//  once, so each is a layer of one table:
//    the stage, the DJ on the deck, the merry-go-round's organ, each ride's own noise, the stalls, and the crowd (thick before the stage and on
//    the deck, thin on the midway).
//  - The stage and the DJ never both sing at full level where you stand: they share by nearness (SHARE below).
//  - A layer opens its nodes when you come within reach and lets go of them when you leave. Loops are ten seconds at most, one voice, cut from the
//    recording with their ends folded into each other, so nothing clicks and little memory is used.
//  - What stands between you and a sound (the big top, the small tents, the stalls, the deck over your head) takes its level and its top end.
//  - Every sound is a recording. The riders' screams are real ones: audio/free/ambience/riders.m4a (flying chairs and coasters at Asterix Park, CC0), and fair.m4a (a ride at the
//    Wurstelprater, CC BY-SA 4.0), cut out of it, with the roar between two songs of the concert behind them on the big drops.
//  The beat: assets/props/carnival_beat.json holds the beats, the bass and the energy of the exact parts played here, worked out offline. It runs on
//  the same clock, so the lights and the crowd keep time with no sound on, and without the music on this copy. CARNI.beat is written from it.
//  The whole mix is worked out whether or not the sound is on (SHOW.read() says what would be heard where, in the test tab too, where it is muted).
//  Personal use, never public: festival/concert.mp3, dj/monaco.mp3, circus/circus.mp3, oneshots/cheer_*, creak_1, hiss_1. The rest is free (audio/free, audio/tv).
// ============================================================================
import {TENT} from './fairplan.js';
import {S,clamp,lerp,smooth,camera} from './core.js';
import {AU} from './audio.js';
import {Q} from './quality.js';
import {TOD} from './daytime.js';
import {has as hasMedia} from './media.js';
import {CARNI} from './carnival.js';

const BEATS='assets/props/carnival_beat.json?v=1';
const LV=(file,want)=>Math.pow(10,(want-file)/20);/* a gain from how loud the file is and how loud it should be at its own near distance (LUFS) */
const FEST=3998,ROOF=4750;/* the festival and the rooftop DJ play the same two recordings, also on the wall clock (festival.js, events.js) */

/* what the show plays now. b: beats since the start of the part, phase 0..1, bass, e (energy now), E (energy, slow), song (index, -1 between songs), slow (a ballad) */
const track=()=>({b:0,phase:0,bpm:120,bass:0,e:0.35,E:0.4,song:0,gap:false,slow:false,bar:0,t:0,since:99,left:99});
export const SHOW={stage:track(),dj:track(),band:0,djOn:0,dom:'stage',share:0,night:0,log:[],L:null,ready:false,dipK:0,muteAll:false};
if(typeof window!=='undefined')window.__carnsnd=SHOW;

// ---------------------------------------------------------------- the beat file
const TRK={stage:null,dj:null};
function unpack(j){const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),d=new Uint16Array(bin(j.beats).buffer),bt=new Float32Array(d.length);let t=(j.lag||0);for(let i=0;i<d.length;i++){t+=d[i]/1000;bt[i]=t;}/* (seconds from t0: a float is enough) */
  return {src:j.src,t0:j.t0,len:j.t1-j.t0,rate:j.rate,bt,bass:bin(j.bass),en:bin(j.energy),songs:j.songs.map(s=>[s[0]-j.t0,s[1]-j.t0,s[2]]),i:0,shift:0,est:-1};}
let beatT=0;export function loadBeats(){if(beatT)return;beatT=1;fetch(BEATS).then(r=>r.json()).then(j=>{TRK.stage=unpack(j.stage);TRK.dj=unpack(j.dj);apart(TRK.stage,FEST);apart(TRK.dj,ROOF);SHOW.ready=true;}).catch(e=>{beatT=2;console.warn('[carnsound] beats',e);});}
/* the wall clock's place in the part; never the minute that plays at the festival or on the roof at the same time */
const wall=()=>Date.now()/1000;
const place=(T,t=wall())=>{const L=T.len;return (((t+T.shift)%L)+L)%L;};
function apart(T,full){for(let k=0;k<6;k++){const a=T.t0+place(T),b=wall()%full;if(Math.abs(a-b)>240)return;T.shift+=370;}}
/* where the music is at second t of the part */
function readTrack(T,t,o,dt){const n=T.bt.length;let i=T.i;if(i>=n||T.bt[i]>t||(i+1<n&&T.bt[i+1]<t-3)){let a=0,b=n-1;while(a<b){const m=(a+b+1)>>1;if(T.bt[m]<=t)a=m;else b=m-1;}i=a;}while(i+1<n&&T.bt[i+1]<=t)i++;T.i=i;
  const a=T.bt[i],b=i+1<n?T.bt[i+1]:a+0.5,L=Math.max(0.2,b-a);o.phase=clamp((t-a)/L,0,0.9999);o.b=i+o.phase;o.bpm=60/L;o.bar=i>>2;o.t=t;
  const q=clamp(t*T.rate,0,T.en.length-1.001),k=Math.floor(q),f=q-k;o.e=lerp(T.en[k],T.en[k+1],f)/255;o.bass=lerp(T.bass[k],T.bass[k+1],f)/255;o.E+=(o.e-o.E)*(1-Math.exp(-dt/1.6));
  let s=-1;for(let j=0;j<T.songs.length;j++)if(t>=T.songs[j][0]&&t<T.songs[j][1]){s=j;break;}o.song=s;o.gap=s<0;o.slow=s>=0&&T.songs[s][2]<100;o.since=s<0?0:t-T.songs[s][0];o.left=s<0?0:T.songs[s][1]-t;}

// ---------------------------------------------------------------- the layers
/* near: the distance (m) inside which it is at its full level; roll: how fast it falls; reach: gone by here; g: gain */
const L=[],BY={};SHOW.L=L;
function layer(id,o){const l=Object.assign({id,x:0,y:0,z:0,near:6,roll:0.85,reach:70,g:1,file:-20,lvl:0,rate:1,top:16000,send:0.10,hrtf:false,occ:0,occT:0,out:0,f:16000,att:0,net:0,d:999,n:null,quiet:0,front:null},o);L.push(l);BY[id]=l;return l;}
const V=(o,x,y,z)=>{const c=Math.cos(o.yaw||0),s=Math.sin(o.yaw||0);return [o.x+x*c+z*s,o.y+y,o.z-x*s+z*c];};
function put(l,p){l.x=p[0];l.y=p[1];l.z=p[2];return l;}
function build(){const St=CARNI.stage,Vi=CARNI.vip,ride=id=>CARNI.rides.find(r=>r.id===id);if(!St.spots||!Vi.dj)return false;
  /* the two stages */
  put(layer('stage',{el:'audio/festival/concert.mp3',trk:'stage',file:-9,g:LV(-9,-12.5),near:14,reach:300,hrtf:true,slap:true,send:0.24,front:[Math.sin(St.yaw),Math.cos(St.yaw)],self:'stage'}),V(St,0,4.6,3));
  put(layer('dj',{el:'audio/dj/monaco.mp3',trk:'dj',file:-13.8,g:LV(-13.8,-15),near:6,reach:150,hrtf:true,send:0.14,deck:true}),V(Vi,Vi.dj.table.x,Vi.floor+1.6,Vi.dj.table.z));
  /* the merry-go-round: a real old one, its organ and the children round it (Cauterets, CC0) */
  const C=ride('carousel');if(C)put(layer('organ',{el:'audio/free/ambience/carousel.m4a',file:-17.5,g:LV(-17.5,-22),near:7,roll:1.1,reach:62,send:0.10,ride:C}),[C.x,C.y+4.2,C.z]);
  /* the rides' own noise: real motors, a chain, wheels, the wind */
  const R=(id,rid,key,file,want,o)=>{const r=ride(rid);if(r)put(layer(id,Object.assign({key,file,g:LV(file,want),near:r.r*0.8,roll:1.3,reach:48,ride:r},o)),[r.x,r.y+(o&&o.up||3),r.z]);};
  R('swings','swings','wind',-17,-27,{up:5});R('octopus','octopus','motor',-14,-28,{up:1.5});R('ship','ship','wind',-17,-25,{up:4});R('roundup','roundup','wheels',-22,-27,{up:2});R('tower','tower','chain',-28,-29,{up:3,near:5});
  /* the crowd: thick at the stage and on the deck, thin on the midway */
  const c=St.crowd;put(layer('crowd',{key:'crowdA',file:-20,g:LV(-20,-25),near:9,roll:1.0,reach:75,self:'stage'}),V(St,0,1.6,(c.z0+c.z1)/2));
  put(layer('deck',{key:'cafe',file:-25,g:LV(-25,-28),near:5,roll:1.2,reach:34,deck:true}),V(Vi,-2,Vi.floor+1.3,1));
  put(layer('midway',{key:'crowdB',file:-21,g:LV(-21,-30),near:12,roll:1.0,reach:60}),[522,(CARNI.stalls[0]||{y:2}).y+1.6,-297.5]);
  put(layer('midway2',{key:'crowdA',file:-20,g:LV(-20,-33),near:12,roll:1.0,reach:55}),[690,(ride('roundup')||{y:2}).y+1.6,-300]);
  const ch=CARNI.stalls.find(s=>s.sid==='churros');if(ch)put(layer('churros',{key:'sizzle',file:-26,g:LV(-26,-34),near:2,roll:1.4,reach:14}),[ch.x,ch.y+1.2,ch.z]);
  return true;}

// ---------------------------------------------------------------- recordings, cut and kept small
/* key: [file, from (s), length (s), {loop, hp: a high-pass in Hz, folded in once}]; all takes of one file are cut from one decoding */
const FAIR='audio/free/takes/fair.m4a'/* (2026-12-28: the first recording, only for its screams and calls. The bed is a new one) */,RID='audio/free/ambience/riders.m4a',KN='audio/library/kenney/impact-sounds/';
const CUT={
  wind:['audio/tv/shared/wind.m4a',0,5.5,{loop:0.4}],motor:['audio/free/sfx/washer_1.m4a',0,9.2,{loop:0.4}],wheels:['audio/free/sfx/skateroll_1.m4a',0,7.4,{loop:0.4}],chain:['audio/tv/bigo/chain.m4a',0,2.1,{loop:0.25}],sizzle:['audio/tv/makko/sizzle.m4a',0,8,{loop:0.4}],
  crowdA:['audio/free/ambience/plaza.m4a',9,10,{loop:0.8}],crowdB:['audio/free/ambience/plaza.m4a',24,10,{loop:0.8}],cafe:['audio/free/ambience/cafe.m4a',12,10,{loop:0.8}],
  scream1:[FAIR,4.25,2.1,{hp:1200}],scream2:[FAIR,9.65,2.0,{hp:1200}],scream3:[FAIR,20.3,1.6,{hp:1200}],scream4:[FAIR,15.7,1.6,{hp:1200}],scream5:[RID,0,2.4,{hp:600}],scream6:[RID,2.6,2.4,{hp:600}],scream7:[RID,5.2,2.4,{hp:600}],scream8:[RID,7.8,2.4,{hp:600}],big1:[RID,10.4,2.4,{hp:400}],big2:[RID,13,2.4,{hp:400}],big3:[RID,15.6,2.4,{hp:400}],big4:[RID,18.2,2.4,{hp:400}],call1:[FAIR,2.75,1.2,{hp:350}],call2:[FAIR,12.5,1.8,{hp:350}],
  roar:['audio/festival/concert.mp3',2833,9,{hp:300,bps:16000.25}],cheer1:['audio/oneshots/cheer_1.m4a',0,4.4,{}],cheer2:['audio/oneshots/cheer_2.m4a',0,4.4,{}],cheer3:['audio/oneshots/cheer_3.m4a',0,4.4,{}],claps:['audio/free/sfx/claps_1.m4a',0,5,{}],
  creak:['audio/oneshots/creak_1.m4a',0,1.6,{}],whoosh:['audio/tv/silo/whoosh.m4a',0,0.9,{}],ratchet:['audio/tv/habitat/ratchet.m4a',0,0.99,{}],hiss:['audio/oneshots/hiss_1.m4a',0,1.6,{}],bell:['audio/tv/makko/ding_1.m4a',0,2.1,{}],
  gong:[KN+'impactBell_heavy_000.ogg',0,1.4,{}],gong2:[KN+'impactBell_heavy_002.ogg',0,1.4,{}],tin1:[KN+'impactTin_medium_000.ogg',0,0.6,{}],tin2:[KN+'impactTin_medium_002.ogg',0,0.6,{}],tin3:[KN+'impactTin_medium_004.ogg',0,0.6,{}],thud:[KN+'impactPlank_medium_000.ogg',0,0.7,{}],
  pop:['audio/free/sfx/pop_1.m4a',0,0.11,{}],bounce:['audio/free/sfx/bounce_1.m4a',0,0.38,{}],splash:['audio/free/sfx/splash_1.m4a',0,0.85,{}],clink:['audio/free/sfx/clink_1.m4a',0,0.5,{}],pour:['audio/free/sfx/pour_1.m4a',0,2,{}],pourwine:['audio/free/sfx/pourwine_1.m4a',0,2,{}],ice:['audio/tv/shared/ice_1.m4a',0,0.44,{}],stir:['audio/free/sfx/stir_1.m4a',0,1.2,{}],drip:['audio/free/sfx/drip_1.m4a',0,1,{}]};
/* how loud each cut is as recorded (mean level, dB, measured offline): shots are asked for in dB at their near distance */
const DB={scream1:-29,scream2:-31,scream3:-31.5,scream4:-31,scream5:-23,scream6:-24,scream7:-21,scream8:-20,big1:-17,big2:-17.5,big3:-16.5,big4:-17.5,call1:-19,call2:-23,roar:-17,cheer1:-23.5,cheer2:-23,cheer3:-26,claps:-28,creak:-17.5,whoosh:-19,ratchet:-25.7,hiss:-19,bell:-28.6,gong:-26.3,gong2:-26.3,tin1:-21,tin2:-21,tin3:-21,thud:-24,pop:-14,bounce:-26,splash:-22.6,clink:-22.5,pour:-29.4,pourwine:-34,ice:-20,stir:-26.7,drip:-18};
const BUF={},ASK=[];let busy=false;
/* a cut asked for: null until it is there (it is fetched and cut meanwhile, one file at a time) */
function need(key){const b=BUF[key];if(b)return b===1||b===2?null:b;const c=CUT[key];if(!c||!AU.ctx)return null;if(!hasMedia(c[0])){BUF[key]=2;return null;}BUF[key]=1;ASK.push(c[3].bps?key:c[0]);pump();return null;}
async function pump(){if(busy||!ASK.length||!AU.ctx)return;busy=true;const a=ASK.shift(),keys=CUT[a]?[a]:Object.keys(CUT).filter(k=>CUT[k][0]===a&&!CUT[k][3].bps&&(BUF[k]===1||BUF[k]===undefined));
  try{const one=CUT[a],url=one?one[0]:a;let from=0,r;
    if(one){const a0=Math.floor((one[1]-0.4)*one[3].bps),a1=Math.floor((one[1]+one[2]+0.6)*one[3].bps);r=await fetch(url,{headers:{Range:`bytes=${a0}-${a1}`}});if(r.status!==206)throw new Error('no byte ranges here');from=one[1]-0.4;}/* (a few seconds of a long recording: only those bytes are fetched) */
    else r=await fetch(url);
    if(!r.ok)throw new Error(url+' '+r.status);const b=await AU.ctx.decodeAudioData(await r.arrayBuffer());for(const k of keys){BUF[k]=cut(b,CUT[k][1]-from,CUT[k][2],CUT[k][3]);if(CUT[k][3].loop)await new Promise(q=>setTimeout(q,30));}}
  catch(e){for(const k of keys)BUF[k]=2;console.info('[carnsound] not here:',a);}
  busy=false;if(ASK.length)setTimeout(pump,60);}
function cut(b,from,len,o){const sr=b.sampleRate,i0=Math.max(0,Math.floor(from*sr)),xf=Math.floor((o.loop||0)*sr),n=Math.min(Math.floor(len*sr),b.length-i0-xf),m=AU.ctx.createBuffer(1,Math.max(1,n),sr),d=m.getChannelData(0),C=b.numberOfChannels,ch=[];for(let c=0;c<C;c++)ch.push(b.getChannelData(c));
  for(let i=0;i<n;i++){let v=0;for(let c=0;c<C;c++)v+=ch[c][i0+i];d[i]=v/C;}
  for(let i=0;i<xf;i++){const k=i/xf;let v=0;for(let c=0;c<C;c++)v+=ch[c][i0+n+i];d[i]=d[i]*Math.sqrt(k)+v/C*Math.sqrt(1-k);}/* the loop's end folded into its start */
  if(o.hp){const a=Math.exp(-2*Math.PI*o.hp/sr);for(let p=0;p<2;p++){let x1=0,y=0;for(let i=0;i<n;i++){const x=d[i];y=a*(y+x-x1);x1=x;d[i]=y;}}}
  if(!o.loop){const f=Math.floor(sr*(o.hp?0.12:0.002)),e=Math.floor(sr*(o.hp?0.45:0.02));for(let i=0;i<f&&i<n;i++)d[i]*=i/f;for(let i=0;i<e&&i<n;i++)d[n-1-i]*=i/e;}
  return m;}

// ---------------------------------------------------------------- the graph
let REV=null;
/* one tail for the whole fair: short and dark, what the big top's canvas and the sheds give back (the same kind as the other stages') */
function rev(ctx){if(REV&&REV.ctx===ctx)return REV.in;const n=Math.floor(ctx.sampleRate*1.4),ir=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)*(i<ctx.sampleRate*0.012?0:1);}
  const cv=ctx.createConvolver(),lp=ctx.createBiquadFilter(),inn=ctx.createGain();cv.buffer=ir;lp.type='lowpass';lp.frequency.value=3400;inn.connect(cv);cv.connect(lp);lp.connect(AU.outside);REV={ctx,in:inn};return inn;}
function open(l,ctx){const n={lp:ctx.createBiquadFilter(),p:ctx.createPanner(),g:ctx.createGain(),s:ctx.createGain(),last:{}};n.lp.type='lowpass';n.lp.Q.value=0.5;n.lp.frequency.value=l.f;
  n.p.panningModel=l.hrtf&&!Q.low?'HRTF':'equalpower';n.p.distanceModel='inverse';n.p.refDistance=l.near;n.p.rolloffFactor=l.roll;n.p.maxDistance=1000;n.p.positionX.value=l.x;n.p.positionY.value=l.y;n.p.positionZ.value=l.z;n.g.gain.value=0;n.s.gain.value=0;
  if(l.el){if(!l.audio){const a=new Audio(l.el);a.preload='auto';if(!l.trk)a.loop=true;a.preservesPitch=false;l.audio=a;l.src=ctx.createMediaElementSource(a);l.hp=ctx.createBiquadFilter();l.hp.type='highpass';l.hp.frequency.value=45;l.src.connect(l.hp);l.seekT=0;}l.hp.connect(n.lp);}
  else{const b=need(l.key);if(!b)return null;n.src=ctx.createBufferSource();n.src.buffer=b;n.src.loop=true;n.src.playbackRate.value=l.rate;n.src.connect(n.lp);n.src.start(0,Math.random()*b.duration);}
  n.lp.connect(n.p);n.p.connect(n.g);n.g.connect(AU.outside);if(l.slap){const dl=ctx.createDelay(0.2),dg=ctx.createGain();dl.delayTime.value=0.045;dg.gain.value=0.22;n.lp.connect(dl);dl.connect(dg);dg.connect(n.p);n.dl=dl;}
  n.lp.connect(n.s);n.s.connect(rev(ctx));l.n=n;return n;}
function shut(l){const n=l.n;if(!n)return;l.n=null;try{if(n.src)n.src.stop();}catch(e){}if(l.hp)try{l.hp.disconnect(n.lp);}catch(e){}for(const k of [n.src,n.lp,n.p,n.g,n.s,n.dl])try{k&&k.disconnect();}catch(e){}if(l.audio&&!l.audio.paused)l.audio.pause();}
const setP=(n,k,p,v,t,tau)=>{const o=n.last[k];if(o!==undefined&&Math.abs(v-o)<=Math.abs(o)*0.015+1e-5)return;n.last[k]=v;p.setTargetAtTime(v,t,tau);};/* (only what really changed is written) */

// ---------------------------------------------------------------- what stands in the way
const BLOCK=[];
function blocks(){const g=(CARNI.stage.y||2);for(const [x,z,r,h,k] of [[...TENT.top,15,1],[...TENT.geant.slice(0,3),8,0.8],[...TENT.chose.slice(0,3),8,0.8],[...TENT.lune.slice(0,3),6,0.7],[...TENT.salle.slice(0,3),9,0.85]])BLOCK.push({x,z,r,y:g+h,k});
  BLOCK.push({x:CARNI.stage.x+Math.sin(CARNI.stage.yaw)*-2.5,z:CARNI.stage.z+Math.cos(CARNI.stage.yaw)*-2.5,r:5.5,y:g+9,k:0.9,id:'stage'});
  for(const s of CARNI.stalls)BLOCK.push({x:s.x,z:s.z,r:Math.min(s.w,s.d)*0.55,y:s.y+3.1,k:0.4});}
function occluded(l,cx,cy,cz){let o=0;const dx=l.x-cx,dz=l.z-cz,dd=dx*dx+dz*dz;if(dd<1)return 0;
  for(const b of BLOCK){if(b.id&&b.id===l.self)continue;const q=clamp(((b.x-cx)*dx+(b.z-cz)*dz)/dd,0,1),px=cx+dx*q-b.x,pz=cz+dz*q-b.z,p2=px*px+pz*pz;if(p2>=b.r*b.r||cy+(l.y-cy)*q>b.y)continue;
    const inn=Math.hypot(l.x-b.x,l.z-b.z)<b.r;if(inn)continue;o+=b.k*clamp(2*Math.sqrt(b.r*b.r-p2)/(b.r*1.1),0,1);}
  /* under the deck its music comes through the floor */
  if(l.deck){const v=CARNI.vip,f=v.y+v.floor;if(cy<f-0.2&&Math.abs(cx-v.x)<10&&Math.abs(cz-v.z)<6)o+=0.85;}
  return Math.min(1,o);}

// ---------------------------------------------------------------- single sounds, each from where it happens
let nShot=0;
/* key, where, how loud at `near` metres (dB as LUFS more or less), {rate, near, reach, at (s from now), len, send} */
export function shot(key,x,y,z,want=-24,o={}){const c=AU.dreamEar||camera.position,d=Math.hypot(x-c.x,y-c.y,z-c.z),near=o.near||4,reach=o.reach||45;if(!(d<reach))return false;
  const fade=Math.pow(clamp((reach-d)/(reach*0.7),0,1),1.6),att=near/(near+1.1*Math.max(0,d-near)),occ=occluded({x,y,z,self:o.self,deck:o.deck},c.x,c.y,c.z),g=LV(DB[key]??-24,want)*fade*(1-0.5*occ);
  const net=want+20*Math.log10(Math.max(1e-5,fade*att*(1-0.5*occ)));SHOW.log.push([+(performance.now()/1000).toFixed(1),key,+d.toFixed(1),+net.toFixed(1)]);if(SHOW.log.length>80)SHOW.log.shift();
  const ctx=AU.ctx;if(!ctx||!AU.on||ctx.state!=='running'||S.indoor||nShot>=(Q.low?5:12)||net<-62)return true;const b=need(key);if(!b)return false;
  const t=ctx.currentTime+(o.at||0),s=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),p=ctx.createPanner(),gg=ctx.createGain();s.buffer=b;s.playbackRate.value=(o.rate||1)*(1+(Math.random()-0.5)*(o.vary??0.08));lp.type='lowpass';lp.frequency.value=Math.min(lerp(15000,3000,clamp(d/(reach*0.8),0,1)),lerp(15000,800,Math.pow(occ,0.7)));
  p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=near;p.rolloffFactor=1.1;p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z;gg.gain.value=g;s.connect(lp);lp.connect(p);p.connect(gg);gg.connect(AU.outside);
  if(o.send!==0){const w=ctx.createGain();w.gain.value=(o.send||0.12)*g*lerp(0.4,1,clamp(d/reach,0,1));lp.connect(w);w.connect(rev(ctx));}
  if(o.len){gg.gain.setValueAtTime(g,t+o.len*0.7);gg.gain.linearRampToValueAtTime(0,t+o.len);}
  s.start(t);if(o.len)s.stop(t+o.len+0.02);nShot++;s.onended=()=>{nShot--;try{gg.disconnect();p.disconnect();lp.disconnect();}catch(e){}};return true;}
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
/* people on a ride cry out: a real take, now and then two at once, and on the big drops the concert crowd's roar behind them, short */
/* (2026-12-28, the owner: "near the circus i hear the same sounds over and over ... i need to space it out") the whole fair on one clock: a kind of sound at least `gap` seconds after its
   last, wherever it came from, and a list of takes gone through once before any comes back */
const LASTK={},HAND={};SHOW.few=LASTK;
function few(k,gap){const t=AU.simT??performance.now()/1000;if(t-(LASTK[k]??-1e9)<gap)return false;LASTK[k]=t;return true;}
function deal(L){const id=L.join();let h=HAND[id];if(!h||!h.length){h=HAND[id]=L.slice().sort(()=>Math.random()-0.5);if(h.length>2&&h[h.length-1]===HAND[id+'!'])h.unshift(h.pop());}return HAND[id+'!']=h.pop();}
function scream(r,y,k,big){if(!few('scream',big?9:15))return;const x=r.x+rnd(-3,3),z=r.z+rnd(-3,3),w=-25+6*Math.log2(0.35+k);shot(deal(big?['big1','big2','big3','big4']:['scream1','scream2','scream3','scream4','scream5','scream6','scream7','scream8']),x,y,z,w,{rate:rnd(0.94,1.12),near:7,reach:85,send:0.2});if((big||Math.random()<0.3)&&few('cheer',40))shot(deal(['cheer1','cheer2','cheer3']),r.x,y,r.z,w-3,{rate:rnd(1.0,1.12),near:7,reach:70,len:2.6,at:rnd(0,0.2)});
  if(big&&few('roar',45))shot('roar',r.x,y,r.z,w-2,{rate:rnd(1.05,1.2),near:7,reach:90,len:2.2});}

// ---------------------------------------------------------------- the rides
const RS={};
function rides(dt,full){for(const r of CARNI.rides){const d=Math.hypot(r.x-camera.position.x,r.z-camera.position.z);if(d>95)continue;const q=RS[r.id]||(RS[r.id]={st:'',an:0,va:0,cool:3,hh:0,cr:0,dr:0}),y=r.y+3,w=r.w;q.cool-=dt;q.cr-=dt;
    if(r.state!==q.st){if(r.state==='stop'&&q.st)few('hiss',28)&&shot('hiss',r.x,r.y+1,r.z,-31,{near:5,reach:40,rate:0.85});q.st=r.state;}
    if(r.id==='ship'){const an=r.an||0,v=(an-q.an)/Math.max(dt,1e-3),amp=Math.abs(an);
      if(v*q.va<0&&amp>0.3&&q.cr<0){q.cr=1;if(amp>0.75&&q.cool<0&&Math.random()<0.75*full){q.cool=rnd(14,30);scream(r,r.y+6,w*full,amp>0.95&&Math.random()<0.4);}}/* at the top of a swing the back row cries out, now and then (2026-12-28: the pivots' groan is gone: it was a door's hinge, every two seconds) */
      if(an*q.an<0&&Math.abs(v)>0.6&&few('whoosh',7))shot('whoosh',r.x,r.y+1.6,r.z,-31+7*w,{near:5,reach:40,rate:rnd(0.6,0.75)});q.an=an;q.va=v;}
    else if(r.id==='tower'){const hh=r.hh||0,vy=(hh-q.hh)/Math.max(dt,1e-3);
      if(vy>0.15){q.dr+=vy*dt;if(q.dr>3.4){q.dr=0;shot('ratchet',r.x,r.y+hh,r.z,-33,{near:5,reach:50,rate:rnd(0.95,1.05),len:0.7});}}
      if(vy<-4&&q.vy>=-4&&hh>6&&q.cool<0){q.cool=2.5;shot('whoosh',r.x,r.y+hh*0.6,r.z,-24,{near:6,reach:60,rate:0.55});if(full>0.05)scream(r,r.y+hh*0.7,full,true);}/* the fall */
      if(vy>-0.5&&q.vy<-3)shot('hiss',r.x,r.y+2,r.z,-27,{near:5,reach:50,rate:0.7});q.hh=hh;q.vy=vy;}
    else if(r.id==='carousel'){/* the organ says enough */}
    else if(w>0.62&&q.cool<0){q.cool=rnd(18,42)/Math.max(0.35,full);if(full>0.05)scream(r,y+2,w*full*(r.id==='swings'?0.6:0.85),false);}}}

// ---------------------------------------------------------------- the stalls
/* what each one sounds like when somebody plays or buys; Miko's own game makes its own sounds (carnplay.js), so a stall she plays at is left alone (s.act) */
const STALL={cans:s=>{const n=2+Math.floor(Math.random()*3);shot('thud',s.x,s.y+1.2,s.z,-33,{near:3,reach:24});for(let i=0;i<n;i++)shot(pick(['tin1','tin2','tin3']),s.x+rnd(-1,1),s.y+1,s.z,-31,{at:0.05+i*rnd(0.05,0.11),near:3,reach:26});},
  water:s=>{shot('splash',s.x+rnd(-3,3),s.y+1,s.z,-35,{near:3,reach:20,rate:1.2});},
  darts:s=>shot('pop',s.x+rnd(-1.5,1.5),s.y+1.6,s.z,-28,{near:3,reach:26,rate:rnd(0.55,0.8)}),popcorn:s=>{const n=4+Math.floor(Math.random()*6);for(let i=0;i<n;i++)shot('pop',s.x,s.y+1.6,s.z,-37,{at:rnd(0,1.1),near:2,reach:14,rate:rnd(1.1,1.7)});},
  basket:s=>{shot('bounce',s.x+rnd(-1.5,1.5),s.y+0.6,s.z,-29,{near:3,reach:26,rate:0.8});shot('bounce',s.x,s.y+0.6,s.z,-34,{at:0.42,near:3,reach:22,rate:0.85});},mole:s=>{const n=1+Math.floor(Math.random()*3);for(let i=0;i<n;i++)shot('thud',s.x+rnd(-1,1),s.y+1,s.z,-31,{at:i*rnd(0.3,0.5),near:3,reach:22,rate:rnd(1.2,1.5)});},
  churros:s=>shot('stir',s.x,s.y+1.1,s.z,-36,{near:2,reach:14}),lemonade:s=>{shot('ice',s.x,s.y+1.1,s.z,-32,{near:2,reach:16});shot('pour',s.x,s.y+1.1,s.z,-34,{at:0.6,near:2,reach:14});},
  striker:s=>{shot('thud',s.x,s.y+0.4,s.z,-26,{near:4,reach:34,rate:0.7});if(Math.random()<0.45&&few('gong',60))shot(deal(['gong','gong2']),s.x,s.y+5.4,s.z,-25,{at:0.55,near:4,reach:50,rate:1.1});},/* the hammer, and sometimes the bell at the top */
  duck:s=>shot('splash',s.x+rnd(-1.5,1.5),s.y+0.7,s.z+rnd(-1.5,1.5),-34,{near:2.5,reach:18,rate:rnd(1.1,1.4)}),rings:s=>shot('clink',s.x+rnd(-1.2,1.2),s.y+0.9,s.z,-32,{near:2.5,reach:20,rate:rnd(0.9,1.15)})};
let stT=0;
function stalls(dt,full){stT-=dt;if(stT>0||full<=0.05)return;stT=rnd(5,12)/(0.45+0.55*full);/* one stall at a time, the near ones mostly (2026-12-28: every five to twelve seconds, it was every one) */let best=null,w=0;for(const s of CARNI.stalls){if(s.act||s.busy)continue;const d=Math.hypot(s.x-camera.position.x,s.z-camera.position.z);if(d>45)continue;const k=1/(4+d);w+=k;if(Math.random()*w<k)best=s;}
  if(!best)return;const f=STALL[best.sid];if(f&&few('st-'+best.sid,26))f(best);else if(few('call',50))shot(deal(['call1','call2']),best.x,best.y+1.6,best.z,-31,{near:3,reach:26,rate:rnd(0.95,1.05)});}/* (a voice calling over the noise, from the fair's own recording) */

// ---------------------------------------------------------------- the levels, ten times a second
const db=v=>v>1e-5?+(20*Math.log10(v)).toFixed(1):-99;
let mixT=0,wasBand=null;
/* near the stage its music, near the deck the DJ's; between them each gives way as the other comes closer */
function share(){const a=BY.stage,b=BY.dj;if(!a||!b)return;const ka=SHOW.band*a.att*(1-0.5*a.occ),kb=SHOW.djOn*b.att*(1-0.5*b.occ)*1.15,s=kb*kb/(ka*ka+kb*kb+1e-9),q=smooth(0.22,0.74,s);SHOW.share+=(q-SHOW.share)*0.25;
  if(SHOW.dom==='stage'?SHOW.share>0.62:SHOW.share<0.38)SHOW.dom=SHOW.dom==='stage'?'dj':'stage';}
function levels(step){const c=AU.dreamEar||camera.position;if(!Number.isFinite(c.x+c.y+c.z))return;const o=CARNI.open,full=(0.5+0.5*SHOW.night)*o,k=1-Math.exp(-step/0.5);
  const sh=SHOW.share;for(const l of L){const r=l.ride;let v=0;
    switch(l.id){
      case 'stage':v=SHOW.band*(0.62+0.38*SHOW.night)*lerp(1,0.16,sh);break;
      case 'dj':v=SHOW.djOn*(0.7+0.3*SHOW.night)*lerp(0.12,1,sh);break;
      case 'organ':v=o*(0.45+0.55*smooth(0.02,0.4,r.w));l.rate=lerp(0.95,1,smooth(0,0.5,r.w));break;/* (the organ sags a little as the horses stop) */
      case 'crowd':v=SHOW.band*full*(SHOW.stage.gap?1.5:0.75);break;case 'deck':v=SHOW.djOn*full;break;case 'midway':case 'midway2':v=full;break;case 'churros':v=o;break;
      case 'tower':v=o*((r.vy||0)>0.1?1:0);if(r.hh!==undefined)l.y=r.y+r.hh+1;l.rate=1.15;break;
      case 'ship':v=o*Math.pow(r.w,1.5)*(0.35+0.65*Math.abs(Math.cos(r.ph||0)));l.rate=0.7+0.5*r.w;break;
      case 'swings':v=o*Math.pow(r.w,1.4);l.rate=0.75+0.45*r.w;break;case 'octopus':v=o*(r.w>0.02?0.35+0.65*r.w:0);l.rate=0.55+0.4*r.w;break;case 'roundup':v=o*(r.w>0.02?0.3+0.7*r.w:0);l.rate=0.6+0.6*r.w;break;}
    l.lvl=SHOW.muteAll||!CARNI.on?0:v;
    const dx=l.x-c.x,dy=l.y-c.y,dz=l.z-c.z,d=l.d=Math.hypot(dx,dy,dz),kk=Math.pow(clamp((l.reach-d)/(l.reach*0.7),0,1),1.6);l.att=l.near/(l.near+l.roll*Math.max(0,d-l.near));
    l.occT-=step;if(l.occT<=0){l.occT=0.3+Math.random()*0.1;l.occW=d<l.reach?occluded(l,c.x,c.y,c.z):0;}l.occ+=((l.occW||0)-l.occ)*k;
    /* a stage throws its sound forward: behind it, less and duller */
    let back=0;if(l.front){const u=-(dx*l.front[0]+dz*l.front[1])/Math.max(1,Math.hypot(dx,dz));back=smooth(0.15,-0.75,u);}
    l.out=l.g*l.lvl*kk*(1-0.55*l.occ)*(1-0.55*back);const air=lerp(16000,2500,clamp(d/(l.reach*0.75),0,1));l.f=Math.min(air,lerp(16000,700,Math.pow(l.occ,0.7)),lerp(16000,1500,back));
    if(l.id==='dj'&&SHOW.dipK>0)l.f=Math.min(l.f,lerp(16000,380,SHOW.dipK));/* (the DJ turns the filter down, then lets the beat back in) */
    l.wet=l.send*(0.35+0.65*clamp(d/60,0,1)+0.4*l.occ)*l.out*Math.sqrt(l.att);l.net=l.out*l.att;l.back=back;}}
function apply(step){const ctx=AU.ctx;if(!ctx)return;if(ctx.state!=='running')return;/* (a held clock stands still: writes would pile up) */const t=ctx.currentTime;
  for(const l of L){const want=AU.on&&!S.indoor?l.out:0,near=l.d<l.reach+8;
    if(!l.n){if(want*l.att>0.0009&&near){if(l.el&&!hasMedia(l.el))continue;if(!open(l,ctx))continue;}else continue;}
    l.quiet=want*l.att>0.0006?0:l.quiet+step;if(l.quiet>5||!near){shut(l);l.quiet=0;continue;}
    const n=l.n;setP(n,'g',n.g.gain,want,t,0.3);setP(n,'f',n.lp.frequency,l.f,t,l.id==='dj'&&SHOW.dipK>0?0.06:0.25);setP(n,'s',n.s.gain,l.wet,t,0.5);if(l.id==='tower')setP(n,'y',n.p.positionY,l.y,t,0.1);
    if(n.src)setP(n,'r',n.src.playbackRate,l.rate,t,0.4);if(l.el)playEl(l,step);}}
/* a long recording from its place on the wall clock */
function playEl(l,step){const a=l.audio;l.seekT-=step;
  const want=l.trk?(TRK[l.trk]?TRK[l.trk].t0+place(TRK[l.trk]):-1):(wall()+l.off)%(a.duration||3600);if(want<0)return;
  if(a.paused){if(l.tryT>0){l.tryT-=step;return;}l.tryT=1.5;if(a.readyState>=1||a.preload){try{a.currentTime=want;}catch(e){}}const p=a.play();if(p&&p.catch)p.catch(()=>{});return;}
  if(l.trk&&a.readyState>=2&&Math.abs(a.currentTime-want)>0.8&&l.seekT<=0){l.seekT=4;try{a.currentTime=want;}catch(e){}}/* (the end of the part: back to its start; or a slow start) */
  if(!l.trk&&Math.abs(a.playbackRate-l.rate)>0.004)a.playbackRate=l.rate;}

// ---------------------------------------------------------------- the clock of the music
/* the second of the part that is heard now: the recording's own time while it plays (less the way to the ear), the wall clock otherwise */
function now(id,dt){const T=TRK[id],l=BY[id];let t=place(T);const a=l&&l.audio;if(a&&l.n&&!a.paused&&a.readyState>=3&&AU.ctx&&AU.ctx.state==='running'){const c=a.currentTime-T.t0-(AU.ctx.outputLatency||0.02);if(Math.abs(c-t)<1.5)t=c;}
  if(T.est<0||Math.abs(t-T.est)>0.35)T.est=t;else{T.est+=dt;T.est+=(t-T.est)*(1-Math.exp(-dt*4));}return clamp(T.est,0,T.len-0.05);}
function writeBeat(dt){const s=SHOW[SHOW.dom],B=CARNI.beat,on=SHOW.dom==='stage'?SHOW.band:SHOW.djOn;
  if(on<0.05||!CARNI.on){/* nobody plays (the morning, after closing): the bulbs' own slow clock */B.src=false;B.bpm=96;B.energy+=(0.22-B.energy)*Math.min(1,dt);B.bass+=(0-B.bass)*Math.min(1,dt*3);return;}
  B.src=true;const bpm=clamp(s.bpm,60,180);B.bpm+=(bpm-B.bpm)*Math.min(1,dt*4);let e=s.phase-(((B.t%1)+1)%1);e-=Math.round(e);/* the lights' clock never jumps: it leans until it is on the beat */
  B.t+=Math.max(0,dt*bpm/60+(Math.abs(e)<0.04?e:clamp(e*dt*5,-0.4*dt*bpm/60,0.6*dt*bpm/60)));B.phase=((B.t%1)+1)%1;const q=s.gap?0.35:1;B.energy+=(s.e*q-B.energy)*(1-Math.exp(-dt*10));B.bass+=(s.bass*q-B.bass)*(1-Math.exp(-dt*22));}

/* the DJ turns the music down to a rumble and brings it back on the first beat of the next bar */
let dipEnd=0;export function dip(){dipEnd=(Math.floor(SHOW.dj.b/4)+2)*4;SHOW.dipK=0.01;}

// ---------------------------------------------------------------- once a frame (called by carnshow.js)
/* who plays when: the band from half past twelve until ten to one, the DJ from eleven until closing */
const hours=(h,a,b,f=0.12)=>{const x=h<9?h+24:h,B=b<9?b+24:b;return smooth(a,a+f,x)*(1-smooth(B-f,B,x));};
export function tickSound(dt){if(!L.length){if(!build())return;blocks();}
  const h=TOD.h??14,o=CARNI.open,force=CARNI.force&&CARNI.force.open!==undefined;SHOW.night=1-smooth(0.15,0.75,TOD.dayK??1);SHOW.band=o*(force&&CARNI.force.band!==undefined?CARNI.force.band:1);SHOW.djOn=o*(force&&CARNI.force.dj!==undefined?CARNI.force.dj:1);/* (2026-12-25, the owner: "dont close the festival") */
  if(SHOW.ready){readTrack(TRK.stage,now('stage',dt),SHOW.stage,dt);readTrack(TRK.dj,now('dj',dt),SHOW.dj,dt);}
  if(SHOW.dipK>0){const left=dipEnd-SHOW.dj.b;if(left<=0||left>12)SHOW.dipK=0;else SHOW.dipK=Math.min(1,SHOW.dipK+dt*1.6);}
  writeBeat(dt);
  const full=(0.5+0.5*SHOW.night)*o;if(o>0.3&&CARNI.on&&!S.indoor){rides(dt,full);stalls(dt,full);
    /* the end of a song: the crowd near you answers the one in the recording */if(wasBand!==null&&SHOW.stage.gap&&!wasBand&&SHOW.band>0.5&&SHOW.ready){const l=BY.crowd;shot('claps',l.x,l.y,l.z,-24,{near:9,reach:60,self:'stage'});shot('claps',l.x+3,l.y,l.z+4,-25,{near:9,reach:60,at:0.7,rate:0.92,self:'stage'});}wasBand=SHOW.stage.gap;}
  mixT+=dt;if(mixT<0.1)return;const step=Math.min(mixT,0.5);mixT=0;share();levels(step);apply(step);}
/* let everything go (the layer switched off, or far away) */
export function quietAll(){for(const l of L)if(l.n)shut(l);}
/* the mix where the camera is: [layer, metres, level at the ear (about LUFS), what it asks of the gain, the low-pass, how much is in the way] */
SHOW.read=(min=-70)=>{share();for(let i=0;i<8;i++){share();levels(0.4);}return L.map(l=>({id:l.id,d:+l.d.toFixed(1),ear:+(l.file+db(l.net)).toFixed(1),gain:+l.out.toFixed(3),pan:+l.att.toFixed(3),hz:Math.round(l.f),occ:+l.occ.toFixed(2),live:!!l.n})).filter(r=>r.ear>min).sort((a,b)=>b.ear-a.ear);};
