// ============================================================================
//  MIKO — the horn chain (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples
//  through the whole district.") The plan's first chain reaction, built only out of the bus (signals.js), nothing wired to anything:
//  "The horn. A cruise ship sounds its horn. Gulls lift off the pier, a dog barks, ... then a busker in Place Jacques-Cartier answers
//  with the same note."
//    the horn   the cruise ship's own horn (ambience.js, the real town's, unchanged) says ship_horn on the bus; and, [New], now and then
//               another from the nearest cruise ship while Miko is by the water (every 2 to 4 minutes, never within a minute of the last).
//    gulls      [New] each gull hears it when the sound gets to it (its distance / 343 m/s), startles after its own moment, lifts off its
//               perch, circles over it and settles again (actors.js Bird.lift).
//    a dog      [New] each of the neighbourhood's dogs in earshot (fauna.js) hears it in its turn; the one nearest Miko always, two more
//               maybe: it stops, turns to the river (the ship) and barks.
//    a busker   [New] a musician playing in Place Jacques-Cartier hears it last (a few hundred metres off: about a second), takes a
//               breath and answers with the horn's note, an octave up (audio.js 'answer': 265 Hz, the recorded horn's ~132.5 Hz C; a real
//               held accordion note, from the recording the square's busker already plays),
//               plays harder for a moment (performers.js), a note over their head; the answer goes on the bus itself as music.
//  All of it is the Alive layer: S.noAlive (or ?alive=0, or Settings: Alive layer off) and none of it happens, the real horn still sounds.
//  Debug: __mikoSig.horn() sounds it now from the nearest ship (or horn(x, z)); __mikoSig.test3() the plan's small test: one signal,
//  three listeners at 60, 260 and 620 m, each lighting a column of light when it hears it, in delay order (always on: a test).
// ============================================================================
import {S,camera,solidAt} from './core.js';
import {on,off,emit,SIG} from './signals.js';
import {birds,dog,say,audioQ,softFx,people} from './actors.js';
import {FAUNA,hear} from './fauna.js';
import {PERF} from './performers.js';
import {WATER,heightAt,maskAt,M} from './world.js';
import {recBuf} from './audio.js';

const R=(a,b)=>a+Math.random()*(b-a);
const NOTE=265;/* the busker's answer: the horn's note an octave up */
const PJC=[190,370,-405,-320];/* Place Jacques-Cartier, roughly (x0, x1, z0, z1, game metres) */
const inPJC=(x,z)=>x>PJC[0]&&x<PJC[1]&&z>PJC[2]&&z<PJC[3];
const MELODY=/^(violin|accordion|gtr|sax|trumpet|ubass|electric|bass|flute)/;

// ---------------------------------------------------------------- reactions after their own moment (a small list, the bus's clock)
const LATER=[];function later(s,fn,a){LATER.push({t:SIG.time()+s,fn,a});}

// ---------------------------------------------------------------- the listeners
const xz=(o,out)=>{out.x=o.pos.x;out.z=o.pos.z;};
on('ship_horn',e=>{const g=e.item;later(R(0.05,0.45),b=>{if(!S.noAlive)b.lift();},g);},
  {list:birds,filter:b=>b.kind==='gull'&&b.pos.x<1e4,pos:xz,range:1000,min:0.25,alive:true,tag:'gull'});
/* (three dogs at most: a whole street barking at once is too much. The one nearest Miko always, within 70 m of her, so there is one to see; then the first
   two others to hear it, the nearest the ship, since the bus hands it over in the order it arrives) */
let dogSig=null,dogN=0,dogM=null;
on('ship_horn',e=>{const d=e.item;if(e.sig!==dogSig){dogSig=e.sig;dogN=0;dogM=null;let bd=70;for(const q of FAUNA.dogs){if(q.held||q.pos.x>1e4)continue;const m=Math.hypot(q.pos.x-dog.pos.x,q.pos.z-dog.pos.z);if(m<bd){bd=m;dogM=q;}}}
    if(d!==dogM&&(dogN>=2||!(e.k>0.45||Math.random()<e.k*1.3)))return;if(hear(d,e.x,e.z,R(0.35,0.9))&&d!==dogM)dogN++;},
  {list:FAUNA.dogs,filter:d=>d.pos.x<1e4&&!d.held,pos:xz,range:900,min:0.2,alive:true,tag:'dog'});
on('ship_horn',e=>{const p=e.item;if(p.ans>0||p.ansW)return;p.ansW=true;recBuf('accordion');/* (the note's recording, fetched and decoded while they draw breath) */later(R(1.4,2.1),answer,p);},
  {list:PERF,filter:p=>inPJC(p.x,p.z)&&MELODY.test(p.o.inst||p.clip||''),pos:(p,o)=>{o.x=p.x;o.z=p.z;},range:1500,min:0.08,alive:true,tag:'busker'});
function answer(p){p.ansW=false;if(S.noAlive)return;p.ans=2.6;const y=(p.o.gy??p.y??heightAt(p.x,p.z))+2.15;say(p.x,y,p.z,'\u266a \u266b \u266a');
  audioQ.push(['answer',p.x,p.z,{range:70,f:NOTE}]);emit('music',{x:p.x,z:p.z,loud:0.7,range:60,kind:'answer',note:'C',f:NOTE,alive:true,src:'busker answers the horn'});}

/* the map puts the violinist in the gap between two kiosks, out of sight: whoever plays on the square boxed in like that steps out, once, to the nearest open
   paving, their back to what hid them (a clear 5 m in front, 3 m from the other performers, nobody on the spot, 1.5 m clear all round: not on a kiosk's doorstep); the rest stay where they are */
const shut=(x,z,r)=>{const m=maskAt(x,z);return m===M.BLD||m===M.WATER||m===M.ROAD||solidAt(x,z,heightAt(x,z)+1,r);};
function stepOut(p){const x0=p.x,z0=p.z;if(!solidAt(x0,z0,heightAt(x0,z0)+1.2,0.1))return;
  for(let r=1.5;r<16;r+=0.75){const n=Math.round(r*4);let best=null,bf=4.9;
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=x0+Math.sin(a)*r,z=z0+Math.cos(a)*r;let ok=!PERF.some(q=>q!==p&&Math.hypot(q.x-x,q.z-z)<3)&&!people.some(q=>q.pos&&Math.hypot(q.pos.x-x,q.pos.z-z)<1.3);
      for(let k=0;k<8&&ok;k++)ok=!shut(x+Math.sin(k*Math.PI/4)*1.5,z+Math.cos(k*Math.PI/4)*1.5,0.2);if(!ok)continue;
      let f=0;for(let d=1;d<=8;d+=0.5){if([-0.35,0,0.35].some(o=>shut(x+Math.sin(a+o)*d,z+Math.cos(a+o)*d,0.2)))break;f=d;}if(f>bf){bf=f;best=[x,z,a];}}
    if(best){[p.x,p.z,p.yaw]=best;p.y=p.bd.gy=heightAt(p.x,p.z);p.sp=null;return;}}}
let room=0;

// ---------------------------------------------------------------- the horn now and then by the water ([New])
let lastHorn=-1e9,nextHorn=R(40,90),chk=0,nearW=false;
on('ship_horn',()=>{lastHorn=SIG.time();},{tag:'horn timer'});/* (any horn, the real one too, puts the next one off) */
export const WATERSHIPS=()=>WATER.ships;/* (the ticker of Rue Saint-Jacques counts them: money.js) */
function nearestShip(x,z){let sh=null,sd=1e9;for(const q of WATER.ships||[]){const d=Math.hypot(q[0]-x,q[1]-z);if(d<sd){sd=d;sh=q;}}return sh?[sh,sd]:null;}
function byWater(x,z){let n=0;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(maskAt(x+Math.cos(a)*45,z+Math.sin(a)*45)===M.WATER)n++;}return n;}
export function horn(x,z,src='alive'){if(x===undefined){const s=nearestShip(dog.pos.x,dog.pos.z);if(!s)return 0;x=s[0][0];z=s[0][1];}
  audioQ.push(['shiphorn',x,z,{range:600}]);return emit('ship_horn',{x,z,loud:1,alive:src==='alive',src:src==='alive'?'cruise ship (Alive timer)':src});}

// ---------------------------------------------------------------- the plan's small test: one signal, three listeners at different distances
let T3=[];const PULSE=[];
export function test3(x,z,dx=1,dz=0){if(x===undefined){x=dog.pos.x;z=dog.pos.z;}const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;for(const h of T3)off(h);T3=[];
  [60,260,620].forEach((d,i)=>{const px=x+dx*d,pz=z+dz*d;T3.push(on('test',e=>{PULSE.push({x:px,z:pz,y:heightAt(px,pz),t:SIG.time(),i});},{x:px,z:pz,tag:'test object '+(i+1)+' at '+d+' m'}));});
  PULSE.length=0;return emit('test',{x,z,loud:1,range:2000,src:'test3'});}
const COL=[[1,0.32,0.05],[0,0.5,1],[0.5,1,0.1]];

// ---------------------------------------------------------------- once a frame (with the town's people: actors.js people list)
people.push({update(dt){const t=SIG.time();
  for(let i=LATER.length-1;i>=0;i--){const q=LATER[i];if(q.t<=t){LATER.splice(i,1);q.fn(q.a);}}
  if(t>=room){room=t+5;for(const p of PERF)if(!p.roomy&&!p.ext&&inPJC(p.x,p.z)&&MELODY.test(p.o.inst||p.clip||'')){p.roomy=true;stepOut(p);}}
  for(let i=PULSE.length-1;i>=0;i--){const p=PULSE[i],a=t-p.t;if(a>3){PULSE.splice(i,1);continue;}const k=a<0.2?a/0.2:1-Math.max(0,a-2.2)/0.8,c=COL[p.i];
    const w=Math.max(4,Math.hypot(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z)*0.05);/* (as wide in the picture from far as from near, and solid: a glow was lost by day) */
    for(let j=0;j<26;j++)softFx.push(p.x,p.y+w*(0.3+j*0.14),p.z,w,c[0],c[1],c[2],k);}
  if(S.noAlive||S.indoor)return;
  if((chk-=dt)<=0){chk=2;const s=nearestShip(dog.pos.x,dog.pos.z);nearW=!!s&&s[1]<900&&(s[1]<350||byWater(dog.pos.x,dog.pos.z)>0);}
  if(!nearW)return;nextHorn-=dt;if(nextHorn<=0){nextHorn=R(120,240);if(t-lastHorn>60)horn();}}});

SIG.horn=horn;SIG.test3=test3;SIG.chain={later:LATER,next:()=>+nextHorn.toFixed(1),near:()=>nearW};
