// ============================================================================
//  MIKO - playing at the carnival (2026-12-24, the owner: "interact with everything, all rides and games. make it feel alive. simple, no real
//  objective in games, in and out, (try to hit or do smth 3 times) ride POV of rides, you can move your head around but thats it").
//  Walk up to a ride's gate, a game's counter or a food stall and press X.
//    RIDES  the six of carnival.js: a dip to black, then Miko's eyes in the seat. The head turns freely (mouse, stick, finger, arrows) as far as
//           a neck goes, nothing else to do. C or X gets off at any time, back at the gate. The ride's own trip is carnfx.js
//    GAMES  eight, three tries each, out again by itself. Aim by looking, X or a click to throw, swing or squirt (held, or tapped once to begin
//           and once to let go). Things fly and fall for real. No score: three small marks and a kind word. One hit, and Miko has
//           a small thing to carry in her mouth for a few minutes
//    FOOD   four stalls: the keeper hands it over, up on her hind legs she eats it, three seconds
//  This file reads the fair from CARNI (carnival.js) and moves only the stalls' loose pieces (stall.parts[..].m). Whatever is not there yet is
//  simply not offered. It all goes with the fair: S.noAlive, ?carnival=0.  window.__carnPlay is for tests.
// ============================================================================
import {CR} from './cranetower.js';
import {THREE,PI,TAU,S,clamp,damp,lerp,scene,camera,uTime} from './core.js';
import {CTL,padMove} from './controls.js';
import {Q} from './quality.js';
import {CARNI} from './carnival.js';
import {heightAt} from './world.js';
import {dog,D,spawn,audioQ} from './actors.js';
import {recPlay} from './audio.js';
import {kit,MAT,onFrame as onPose,heldNow,mouthWorld} from './tools/held.js';
import {inHand} from './inventory.js';
import {FX,fxTick,warm} from './carnfx.js';
import {updateBigtop,BT} from './bigtop.js';
import {ROOMS,FORTUNE} from './fairrooms.js';
import * as AG from './arcadegames.js';
import * as DG from './dancegame.js';
import {TRUCKSTOPS} from './foodtruck.js';
import {reach} from './miko.js';

const V3=THREE.Vector3,M4=THREE.Matrix4,QT=THREE.Quaternion,G=9.81,$=id=>document.getElementById(id);
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const rnd=(a=0,b=1)=>a+(b-a)*Math.random(),pick=L=>L[Math.floor(Math.random()*L.length)];
const snd=(n,vol=0.12,rate=1,at=0)=>{try{recPlay(n,{vol,rate,at,vary:0.05});}catch(e){}};
const P={mode:null,t:0,cand:null,scan:0,bip:0,prize:null,err:null,cool:0};

// ---------------------------------------------------------------- the one line at the foot of the screen (hud.js: #rideprompt comes first there)
/* shared with rides.js: whoever has something to say says it each frame, nobody else is wiped */
export const promptEl=(()=>{const p=document.createElement('div');p.id='rideprompt';p.className='mk-prompt';document.body.appendChild(p);return p;})();
let said=false;
export function prompt(html,op=0.92){said=true;if(promptEl.dataset.t!==html){promptEl.dataset.t=html;promptEl.innerHTML=html;}promptEl.style.opacity=op;}
export function promptRest(){if(!said)promptEl.style.opacity=0;said=false;}
const X='<b>X</b>';

{const st=document.createElement('style');st.textContent=
  'body.carnon :is(#hudstack,#minimap,#street,#hint,#scent,#area,#prompt,#toast,#qtrack){opacity:0!important;transition:opacity .6s!important}body.carnon #rideprompt{z-index:8}'+
  '#carnfade{position:fixed;inset:0;z-index:7;pointer-events:none;background:#04050a;opacity:0;transition:opacity .42s}#carnfade.on{opacity:1}'+
  '#carnaim{position:fixed;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;z-index:6;pointer-events:none;opacity:0;transition:opacity .3s}#carnaim.on{opacity:1}#carnaim svg{width:100%;height:100%;overflow:visible}'+
  '#rideprompt .m3{display:inline-flex;gap:6px;margin:0 4px 0 14px;vertical-align:-1px}#rideprompt .m3 i{width:9px;height:9px;border-radius:50%;border:1.4px solid currentColor;box-sizing:border-box;opacity:.55}#rideprompt .m3 i.h{background:currentColor;opacity:1}#rideprompt .m3 i.o{opacity:.28}#rideprompt b+b{margin-left:4px}#rideprompt .lv{margin-left:14px}';
  document.head.appendChild(st);}
const fader=document.createElement('div');fader.id='carnfade';document.body.appendChild(fader);
const aimEl=document.createElement('div');aimEl.id='carnaim';aimEl.innerHTML='<svg viewBox="-32 -32 64 64" fill="none"><circle r="3.4" fill="#1f1d1a" opacity=".55"/><circle r="2.2" fill="#fffaf0"/><circle class="b" r="17" stroke="#1f1d1a" stroke-width="5" opacity="0"/><path class="s" stroke="#fffaf0" stroke-width="7" opacity="0"/><circle class="c" r="17" stroke="#ffc46a" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90)"/></svg>';document.body.appendChild(aimEl);
const aB=aimEl.querySelector('.b'),aS=aimEl.querySelector('.s'),aC=aimEl.querySelector('.c');
/* the ring round the dot: how much; the pale notch: where it wants to be let go (only where that matters) */
function gauge(v,sweet){if(v===null){aB.setAttribute('opacity',0);aC.setAttribute('stroke-dasharray','0 100');aS.setAttribute('opacity',0);return;}aB.setAttribute('opacity',.35);aC.setAttribute('stroke-dasharray',(v*100).toFixed(1)+' 100');
  if(sweet){const [a,b]=sweet.map(q=>q*TAU-PI/2);aS.setAttribute('opacity',.8);aS.setAttribute('d',`M${Math.cos(a)*17} ${Math.sin(a)*17}A17 17 0 0 1 ${Math.cos(b)*17} ${Math.sin(b)*17}`);}else aS.setAttribute('opacity',0);}
const toast=t=>{const m=$('mode');if(!m)return;m.textContent=t;m.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>{m.style.opacity=0;},2200);};

// ---------------------------------------------------------------- the head: free to turn, as far as a neck goes (rides.js uses it on the wheel too)
export const HEAD={on:false,ty:0,tp:0,y:0,p:0,ly:2,lu:1,ld:1,k:1,moved:false};
export function headOn(ly,lu,ld,k=1){Object.assign(HEAD,{on:true,ty:0,tp:0,y:0,p:0,ly,lu,ld,k,moved:false});}
export function headOff(){HEAD.on=false;}
/* it gives less and less near its end, so it never hits a wall */
const give=(v,d,lo,hi)=>{const l=d>0?hi:-lo,x=d>0?v:-v,k=x<l*0.72?1:clamp((l-x)/(l*0.28),0,1);return clamp(v+d*k,lo,hi);};
function turn(dy,dp){if(!dy&&!dp)return;HEAD.moved=true;HEAD.ty=give(HEAD.ty,dy,-HEAD.ly,HEAD.ly);HEAD.tp=give(HEAD.tp,dp,-HEAD.ld,HEAD.lu);}
S.lookTap=(mx,my)=>{if(!HEAD.on)return false;turn(-mx*0.0028*HEAD.k,-my*0.0022*HEAD.k);return true;};/* (main.js lookBy: the mouse and the finger) */
export function headTick(dt){if(!HEAD.on)return;const m=padMove();if(m)turn(-m.cx*dt*2.4*HEAD.k,-m.cy*dt*1.6*HEAD.k);
  const k=window.__miko&&window.__miko.keys;if(k&&!S.menuOpen){const x=(k.ArrowRight||k.KeyD?1:0)-(k.ArrowLeft||k.KeyA?1:0),y=(k.ArrowUp||k.KeyW?1:0)-(k.ArrowDown||k.KeyS?1:0);if(x||y)turn(-x*dt*1.25*HEAD.k,y*dt*0.95*HEAD.k);}
  HEAD.y=damp(HEAD.y,HEAD.ty,16,dt);HEAD.p=damp(HEAD.p,HEAD.tp,16,dt);}
const _hq=new QT(),_he=new THREE.Euler();
const headQ=()=>_hq.setFromEuler(_he.set(HEAD.p,HEAD.y,0,'YXZ'));

// ================================================================ the rides
/* the seats worth having: the outer ones, the end of the ship that flies highest, the tower's side that looks over the fair and the town */
const SEATS={swings:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],carousel:[0,1,2,3,4,5,6,7,8,9],octopus:[0,2,4,6,8,10,12,14],tower:[3],ship:[9,10,21,22],coaster:[0,1,12,13],balancier:[0,2,4,6,8,10],tasses:[0,1,2,3,4,5],toboggan:[0],fronde:[0,1]};
const NECK={swings:[2.1,1.15,1.1],carousel:[2.2,0.9,0.8],octopus:[2.0,1.0,0.9],tower:[1.9,1.1,1.25],ship:[1.9,1.0,0.8],roundup:[1.5,1.0,0.9],coaster:[1.9,1.0,0.9],balancier:[1.9,1.0,0.9],tasses:[2.2,0.9,0.8],toboggan:[1.7,0.9,0.8],fronde:[1.9,1.1,1.1],bungee:[2.6,1.2,1.0]};
const LINE={swings:'the chair swings',carousel:'the merry-go-round',octopus:'the octopus',tower:'the drop tower',ship:'the ship',roundup:'the round-up',coaster:'the roller coaster',balancier:'the pendulum',tasses:'the tea cups',toboggan:'the big slide',fronde:'the slingshot',bungee:'bungee jump'};
/* the new rides borrow the trip that is made of the same motion */const TRIPOF={balancier:'ship',tasses:'carousel',toboggan:'coaster',fronde:'tower',bungee:'tower'};
const _m=new M4(),_p=new V3(),_q=new QT(),_q2=new QT(),_s=new V3(),_f=new V3(),_v=new V3(),_w=new V3(),_u=new V3();
function seatPose(cam){const R=P.R;if(!R)return false;R.seatMatrix(P.i,_m);_m.decompose(_p,_q,_s);if(!Number.isFinite(_p.x+_p.y+_p.z+_q.x+_q.w))return false;
  if(CTL.calm){/* (reduce motion: the horizon stays nearly level, whatever the seat does) */_f.set(0,0,-1).applyQuaternion(_q);_q2.setFromEuler(_he.set(0,Math.atan2(-_f.x,-_f.z),0,'YXZ'));_q.slerp(_q2,0.8);}
  _q.multiply(headQ());cam.position.copy(_p);cam.quaternion.copy(_q);return true;}
function rideCam(cam,dt){if(P.mode!=='ride'||!P.in)return;seatPose(cam);cam.fov=damp(cam.fov,CTL.calm?62:76+6*(P.R.w||0)+13*FX.sp*FX.w*FX.pw,P.first?400:2,dt);P.first=false;cam.updateProjectionMatrix();cam.updateMatrixWorld();S.camOutTgt=_v.set(0,0,-6).applyQuaternion(cam.quaternion).add(cam.position);}
/* the fair moves its rides as the town is drawn (carnival.js, in the scene's own before-render), a moment after the camera was set: so the eyes are set
   once more on the seat where it is now, or the seat would run a hand's breadth ahead of her, shaking with every frame's length */
let chained=false;function chain(){if(chained)return;chained=true;const prev=scene.onBeforeRender;scene.onBeforeRender=function(r,s,cam,...a){if(prev)prev.call(this,r,s,cam,...a);if(P.mode==='ride'&&P.in&&cam===camera&&S.camOut===rideCam&&seatPose(camera))camera.updateMatrixWorld();};}

function board(R){if(S.camOut)return;const L=SEATS[R.id]||Array.from({length:R.seats||1},(_,i)=>i);let b=L[0],bd=1e9;for(const i of L){R.seatMatrix(i,_m);const e=_m.elements,d=Math.hypot(e[12]-R.door[0],e[14]-R.door[1]);if(d<bd){bd=d;b=i;}}
  chain();warm(TRIPOF[R.id]||R.id);Object.assign(P,{mode:'ride',R,i:b,t:0,st:'on',in:false,first:true,out:0,ran:false,dy:heightAt(R.door[0],R.door[1]),fall:0,sp:0,sv:0,fx:0});R.call(b);
  window.__rideFrom=[R.door[0],P.dy,R.door[1]];/* (a save made aloft puts her down at the gate) */dog.speed=0;dog.mv=null;S.auto=null;dog.ride=()=>{const e=_m.elements;P.R&&P.R.seatMatrix(P.i,_m);return {x:e[12],y:e[13]-0.55,z:e[14],yaw:Math.atan2(-e[8],-e[10])};};
  if(P.in===false){/* (she waits at the gate until it is dark) */const at={x:dog.pos.x,y:dog.pos.y,z:dog.pos.z,yaw:dog.yaw},go=dog.ride;dog.ride=()=>P.in?go():at;}
  document.body.classList.add('carnon');fader.classList.add('on');}
function seatIn(){P.in=true;P.first=true;const n=NECK[P.R.id]||[1.9,1,1];headOn(n[0],n[1],n[2]);S.camOut=rideCam;S.camEase=0;fader.classList.remove('on');}
function getOff(){if(P.mode!=='ride'||P.out)return;P.out=0.001;fader.classList.add('on');}
function gate(quick){const R=P.R,[x,z]=R.door;try{R.leave();}catch(e){}const a=Math.atan2(x-R.x,z-R.z);dog.ride=null;window.__rideFrom=null;dog.pos.set(x,heightAt(x,z)+0.05,z);dog.yaw=a;dog.vy=0;dog.speed=0;dog.sitReq=false;dog.idleT=0;if(D&&D.root)D.root.visible=true;
  if(S.camOut===rideCam){S.camOut=null;S.camOutTgt=null;S.camSnap=true;if(S.camYP)S.camYP(a+PI+0.5,0.16);}headOff();FX.trip=null;document.body.classList.remove('carnon');fader.classList.remove('on');P.mode=null;P.R=null;P.in=false;P.cool=0.6;if(!quick&&P.ran)dog.happyT=Math.max(dog.happyT||0,3);}
function rideTick(dt){const R=P.R;P.t+=dt;if(!(CARNI.on||R.free)||S.indoor||S.fly||S.mikoFly){gate(true);return;}
  if(!P.in&&P.t>0.5)seatIn();if(P.in&&D&&D.root)D.root.visible=false;/* (the eyes are hers: nothing of her in front of them) */
  if(P.out){P.out+=dt;if(P.out>0.46){gate();return;}}
  if(R.state==='run')P.ran=true;else if(P.ran&&!P.out&&(R.w||0)<0.05)getOff();if(!P.ran&&P.t>14&&!P.out)getOff();/* (a ride that never starts lets her go) */
  if(P.in)trip(R,dt);
  {const q=R.say?R.say(X):'<b>C</b> get off',go=R.say&&/jump/.test(q);prompt(q||'<b>C</b> get off',P.out||!P.in||!q?0:go?0.95:P.t>7?0.45:0.92);}}
/* how much of the warp, the glow and the trails each ride gets (the owner: "especially in the roller coaster"), and how fast it is going right now, 0..1 */
const POW_={coaster:1.0,fronde:0.95,tower:0.9,balancier:0.92,roundup:0.9,octopus:0.85,swings:0.8,ship:0.8,toboggan:0.85,tasses:0.75,carousel:0.7,bungee:1.0};let lastE=null;
function speedOf(R){R.seatMatrix(P.i,_m);const e=_m.elements,n=performance.now();let v=0;if(lastE&&lastE.R===R){const d=(n-lastE.n)/1000;if(d>0.004){v=Math.hypot(e[12]-lastE.x,e[13]-lastE.y,e[14]-lastE.z)/d;lastE.v=v;}else return lastE.v||0;}lastE={R,x:e[12],y:e[13],z:e[14],n,v:clamp(v/14,0,1)};return lastE.v;}
/* the ride's own numbers for its trip (carnfx.js). It grows with the ride, and is gone a moment before it stops */
function trip(R,dt){const run=R.state==='run',d=R.dur||46,t=R.t||0,w=R.w||0,id=TRIPOF[R.id]||R.id;let g=run?(id==='tower'?ss(0.5,5,t):ss(0.12,0.75,w))*(1-ss(d-7,d-2.2,t)):0;if(run&&R.id==='bungee')g=ss(0.35,0.95,w);if(run&&R.id==='coaster')g=(0.62+0.38*ss(0.12,0.75,w))*ss(0,3.5,t)*(1-ss(d-3,d-1,t));/* (all the way round: up the hill too) */FX.trip=FX.last=id;FX.w=damp(FX.w,g,g>FX.w?1.0:1.9,dt);FX.pw=POW_[R.id]||0.8;FX.sp=damp(FX.sp,run?speedOf(R):0,2.5,dt);
  R.seatMatrix(P.i,_m);const e=_m.elements;FX.o.set(e[12]-R.x,e[13]-R.y,e[14]-R.z);const r=FX.r;
  if(id==='swings')r.set((R.ph||0)+(R.yaw||0),w,FX.o.y-0.35,Math.hypot(FX.o.x,FX.o.z));
  else if(id==='carousel')r.set(R.ph||0,w,0,0);
  else if(id==='roundup')r.set(R.ph||0,w,0,0);
  else if(id==='octopus')r.set((R.ph||0)+(R.yaw||0),R.ph2||0,w,0);
  else if(id==='ship')r.set(R.an||0,w,0,0);
  else if(id==='coaster'){r.set(w,R.run||0,0,0);FX.r2.set(-e[8],-e[9],-e[10],0);}
  else if(id==='tower'){/* a spring pulled out by the fall: let go when she is caught, it swings past its rest and settles */const vy=run?clamp(R.vy||0,-20,6):0,f=clamp(-vy/12,0,1);P.fall+=Math.max(0,-vy)*dt+dt*0.25;P.fx=damp(P.fx,f,f>P.fx?7:12,dt);
    for(let i=0;i<2;i++){const h=dt/2;P.sv+=(70*(f*1.0-P.sp)-5.5*P.sv)*h;P.sp+=P.sv*h;}r.set(P.fx,clamp(P.sp,-0.8,1.3),clamp((R.hh||0)/20,0,1),P.fall);}}

// ================================================================ the loose bits: drops, latex, crumbs, splashes (one draw, only while there are any)
const BN=Q.low?70:150,BITS={m:null,L:[]};const _bc=new THREE.Color();
function bit(x,y,z,vx,vy,vz,s,col,life,o={}){if(BITS.L.length>=BN)BITS.L.shift();BITS.L.push({x,y,z,vx,vy,vz,s,c:col,life,t:0,floor:o.floor??-1e9,hit:o.hit||null,st:o.st||0});}
function bitsTick(dt){const L=BITS.L;if(!L.length){if(BITS.m)BITS.m.visible=false;return;}
  if(!BITS.m){const m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x3a3f48}),BN);m.name='carn_bits';m.frustumCulled=false;m.userData={noTiny:true,noOcc:true,noFig:true,noSun:true};m.raycast=()=>{};m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,_bc);scene.add(m);BITS.m=m;}
  const M=BITS.m;let n=0;for(let i=L.length-1;i>=0;i--){const b=L[i];b.t+=dt;b.vy-=G*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;let dead=b.t>b.life;if(b.y<b.floor){if(b.hit)b.hit(b);dead=true;}else if(b.hit&&b.hit(b,dt))dead=true;if(dead)L.splice(i,1);}
  for(const b of L){const v=Math.hypot(b.vx,b.vy,b.vz),k=b.s*(1-0.5*b.t/b.life),st=1+b.st*Math.min(2.5,v*0.25);_f.set(b.vx,b.vy,b.vz).normalize();_q.setFromUnitVectors(_u.set(0,0,1),_f);M.setMatrixAt(n,_m.compose(_v.set(b.x,b.y,b.z),_q,_s.set(k,k,k*st)));M.setColorAt(n++,_bc.setHex(b.c));}
  M.count=n;M.visible=n>0;M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true;}
const burst=(s,x,y,z,n,cols,sp=1.8,size=0.018)=>{_w.set(x,y,z).applyMatrix4(s.base);for(let i=0;i<n;i++)bit(_w.x,_w.y,_w.z,rnd(-sp,sp),rnd(0,sp*1.3),rnd(-sp,sp),size*rnd(0.6,1.3),pick(cols),rnd(0.5,0.9),{floor:s.y+0.03});};
function hearts(n){for(let i=0;i<n;i++)spawn({type:'heart',x:dog.pos.x+rnd(-.15,.15),y:dog.pos.y+0.75+rnd(0,.2),z:dog.pos.z+rnd(-.15,.15),vx:rnd(-.1,.1),vy:rnd(.3,.5),vz:rnd(-.1,.1),life:rnd(1.2,1.8),t:0,s:rnd(.1,.16),ph:rnd(0,6)});}

// ================================================================ the games
/* Each is a small object: where the eye stands and looks (the stall's own frame: +z toward the players, metres), then what X does.
   hold: true means X is held and let go. g is the game being played: g.s the stall, g.pw how long it has been held */
const g={s:null,d:null,n:0,marks:[],ph:'',t:0,wait:0,held:false,latch:false,ht:0,pw:0,word:'',inv:new M4(),from:null};
const loc=(v,s=g.s)=>v.applyMatrix4(g.inv);
/* the line of sight, in the stall's frame, and where it meets a wall (z) or a table (y) */
const _o=new V3(),_d=new V3();
function sight(){_o.copy(camera.position).applyMatrix4(g.inv);_d.set(0,0,-1).applyQuaternion(camera.quaternion).transformDirection(g.inv);}
const atZ=(z,out)=>{sight();const t=(z-_o.z)/(Math.abs(_d.z)<1e-3?-1e-3:_d.z);return out.copy(_o).addScaledVector(_d,clamp(t,0,14));};
const atY=(y,out)=>{sight();const t=(y-_o.y)/(Math.abs(_d.y)<1e-3?-1e-3:_d.y);return out.copy(_o).addScaledVector(_d,t>0?Math.min(t,9):9);};
const E=new THREE.Euler(),place=(Pt,x,y,z,ry=0,rx=0,rz=0,sc=1)=>{if(!Pt)return;Pt.m.makeRotationFromEuler(E.set(rx,ry,rz,'YXZ'));if(sc!==1)Pt.m.scale(_s.set(sc,sc,sc));Pt.m.setPosition(x,y,z);};
const rest=(Pt)=>_u.setFromMatrixPosition(Pt.rest);
const parts=(n)=>g.s.parts[n]||[];
/* one try done: a mark, and a breath before the next */
function mark(hit,pause=0.7){g.marks.push(hit?1:0);g.wait=pause;if(hit){dog.happyT=Math.max(dog.happyT||0,2);}}
/* speed for a lob at angle a from height 0 to dy, l metres away */
const lob=(l,dy,a)=>{const c=Math.cos(a),k=l*Math.tan(a)-dy;return Math.sqrt(G*l*l/(2*c*c*Math.max(k,0.05)));};
/* a swing up and down while X is held: 0 to 1 and back, the ring round the dot shows it */
const wave=(t,per)=>{const q=(t/per)%2;return q<1?q:2-q;};
const SWEET=0.5,ease=e=>Math.abs(e)<0.09?e*0.22:e-Math.sign(e)*0.07;/* (the good stretch is wider than it looks) */
const tin=n=>['clack','tock'][n%2];

const GAMES={
  // ---- three balls at three pyramids of tins: each tin falls, rolls and knocks the next by itself
  cans:{line:'throw',cam:[0.40,1.70,4.15],look:[0,1.36,-1.55],fov:50,lim:[0.52,0.3,0.3],hold:true,sway:1,prize:'star',
    begin(){g.C=parts('can').map(Pt=>{const p=new V3().setFromMatrixPosition(Pt.rest),q=new QT().setFromRotationMatrix(Pt.rest);p.y+=0.1025;return {Pt,p,y0:p.y,x0:p.x,z0:p.z,v:new V3(),q,w:new V3(),on:false,s:0};});g.b=null;},
    loose(pw){const i=g.marks.length,b=parts('ball')[i];if(!b)return;atZ(-1.55,_w);const o=new V3(0.12,1.30,2.9),sp=9+5*clamp(pw/0.7,0,1),v=_w.clone().sub(o),T=v.length()/sp;v.divideScalar(T);v.y+=G*T/2;g.b={P:b,p:o,v,t:0,n:0,a:0};snd('swish',0.10);},
    tick(dt){const b=g.b;if(b)b.t+=dt;for(let k=0;k<4;k++)this.step(dt/4,b);for(const c of g.C)if(c.on||c.s){_v.set(0,-0.1025,0).applyQuaternion(c.q).add(c.p);c.Pt.m.compose(_v,c.q,_s.set(1,1,1));}
      if(b){b.a+=dt*9;b.P.m.makeRotationX(-b.a).setPosition(b.p.x,b.p.y-0.045,b.p.z);if(b.t>1.5&&!b.d){b.d=true;mark(b.n>0,0.35);g.b=null;}}},
    step(h,b){const C=g.C,ax=_u;if(b){b.v.y-=G*h;b.p.addScaledVector(b.v,h);if(b.p.z<-2.3){b.p.z=-2.3;b.v.z*=-0.35;}if(b.p.y<0.05){b.p.y=0.05;b.v.y=Math.abs(b.v.y)*0.5;b.v.x*=0.8;b.v.z*=0.8;}
        for(const c of C){ax.set(0,1,0).applyQuaternion(c.q);_v.copy(b.p).sub(c.p);const s=clamp(_v.dot(ax),-0.1,0.1);_v.addScaledVector(ax,-s);const d=_v.length();if(d>0.112||d<1e-5)continue;_v.divideScalar(d);b.p.addScaledVector(_v,0.112-d);
          _w.copy(b.v).sub(c.v);const rv=_w.dot(_v);if(rv>=0)continue;const J=-1.35*rv/(1/0.22+1/0.07);b.v.addScaledVector(_v,J/0.22);c.v.addScaledVector(_v,-J/0.07);if(c.v.length()>6)c.v.setLength(6);_w.copy(ax).multiplyScalar(s).cross(_v.multiplyScalar(-J/(0.07*0.006)));c.w.add(_w);if(c.w.length()>16)c.w.setLength(16);if(!c.on){c.on=true;c.s=1;b.n++;snd(tin(b.n),0.13,rnd(1.1,1.4));}}}
      const ext=c=>{const y=Math.abs(1-2*(c.q.x*c.q.x+c.q.z*c.q.z));return y*0.1025+Math.sqrt(Math.max(0,1-y*y))*0.066;};
      for(const c of C){if(!c.on){/* asleep: it stands while two still stand under it */if(c.y0>1.3){let n=0,sx=0;for(const o of C)if(!o.on&&Math.abs(o.z0-c.z0)<0.05&&Math.abs(o.x0-c.x0)<0.10&&Math.abs(c.y0-o.y0-0.212)<0.03){n++;sx+=o.x0-c.x0;}if(n<2){c.on=true;c.s=1;c.w.set(rnd(-1,1),0,sx>0?2.2:sx<0?-2.2:rnd(-2,2));}}continue;}
        c.v.y-=G*h;c.p.addScaledVector(c.v,h);const wl=c.w.length();if(wl>1e-3){_q2.setFromAxisAngle(_v.copy(c.w).divideScalar(wl),wl*h);c.q.premultiply(_q2).normalize();}
        const e=ext(c),shelf=Math.abs(c.p.x)<2.8&&Math.abs(c.p.z+1.55)<0.26&&c.p.y>1.02,fl=shelf?1.12:0.03;if(c.p.z<-2.25){c.p.z=-2.25;c.v.z*=-0.3;}
        if(c.p.y-e<fl){c.p.y=fl+e;if(c.v.y<0)c.v.y*=c.v.y<-1?-0.28:0;const f=Math.exp(-h*4.5);c.v.x*=f;c.v.z*=f;c.w.multiplyScalar(Math.exp(-h*6));ax.set(0,1,0).applyQuaternion(c.q);const y=Math.abs(ax.y);if(y<0.985&&y>0.06){/* past its edge it goes over, and lies down */_v.set(ax.x,0,ax.z).normalize().multiplyScalar(Math.sign(ax.y)||1);_v.set(ax.x*Math.sign(ax.y||1),0,ax.z*Math.sign(ax.y||1)).normalize();_w.copy(ax).multiplyScalar(Math.sign(ax.y)||1).cross(_v);c.w.addScaledVector(_w,h*38);}
          if(c.v.length()<0.06&&c.w.length()<0.2&&(y>0.985||y<0.07)){c.v.set(0,0,0);c.w.set(0,0,0);}}}
      for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],c=C[j];if(!a.on&&!c.on)continue;const dx=c.p.x-a.p.x,dz=c.p.z-a.p.z,dy=c.p.y-a.p.y,dh=Math.hypot(dx,dz);if(dh>0.134)continue;const pv=ext(a)+ext(c)-Math.abs(dy);if(pv<=0)continue;const ph=0.134-dh;
        if(pv<ph){const up=dy>0?c:a,lo=dy>0?a:c;if(up.on){up.p.y+=pv;if(up.v.y<lo.v.y)up.v.y=lo.v.y;up.v.x*=0.99;up.v.z*=0.99;}else if(lo.on)lo.p.y-=pv;}
        else{const nx=dh>1e-4?dx/dh:1,nz=dh>1e-4?dz/dh:0,rv=(c.v.x-a.v.x)*nx+(c.v.z-a.v.z)*nz;if(rv<0){const J=-0.62*rv;if(a.on||J>0.18){if(!a.on){a.on=true;a.s=1;if(b)b.n++;}a.v.x-=nx*J;a.v.z-=nz*J;a.w.x-=nz*J*7;a.w.z+=nx*J*7;}if(c.on||J>0.18){if(!c.on){c.on=true;c.s=1;if(b)b.n++;}c.v.x+=nx*J;c.v.z+=nz*J;c.w.x+=nz*J*7;c.w.z-=nx*J*7;}if(J>0.5)snd(tin(i),0.05,rnd(1.2,1.6));}
          const k=ph*0.5;if(a.on){a.p.x-=nx*k;a.p.z-=nz*k;}if(c.on){c.p.x+=nx*k;c.p.z+=nz*k;}}}}},

  // ---- hold the jet on the little target, the duck climbs its pole; seven others race it, three short heats
  water:{line:'squirt',dogX:0.5,cam:[0.86,1.66,4.05],look:[0.5,1.52,-1.45],fov:46,lim:[0.34,0.22,0.22],hold:true,stream:true,sway:0.8,prize:'boat',
    begin(){g.r=Array.from({length:8},(_,i)=>({h:0,sp:i===4?0:1/rnd(4.0,6.2),ph:rnd(0,9)}));g.run=0;g.on=0;g.em=0;g.idle=0;},
    tick(dt){const S_=g.s,aim=S_.aim[4],gun=parts('gun')[4],jk=parts('runner');atZ(aim.z,_w);const ox=0.5,oy=1.36,oz=1.70,T=0.34,vx=(_w.x-ox)/T,vy=(_w.y-oy)/T+G*T/2,vz=(aim.z-oz)/T;
      if(gun){const p=rest(gun);place(gun,p.x,p.y,p.z,Math.atan2(-vx,-vz),Math.atan2(vy,Math.hypot(vx,vz))-0.05);}
      const live=g.wait<=0&&g.marks.length<3;if(live&&g.held){if(!g.run){g.run=0.001;snd('xbell',0.10);}g.em+=dt*(Q.low?45:95);while(g.em>1){g.em--;const a=rnd(0,dt);_v.set(ox+vx*a,oy+vy*a,oz+vz*a).applyMatrix4(S_.base);_f.set(vx+rnd(-.07,.07),vy+rnd(-.07,.07),vz).transformDirection(S_.base).multiplyScalar(Math.hypot(vx,vy,vz));
          bit(_v.x,_v.y,_v.z,_f.x,_f.y,_f.z,0.016,pick([0xbfe6ff,0xe8f8ff,0x8fd0ff]),0.8,{st:1,floor:S_.y+0.03,hit:b=>{const l=_u.set(b.x,b.y,b.z).applyMatrix4(g.inv);if(l.z>aim.z)return false;if(b.z9)return true;b.z9=1;if(Math.hypot(l.x-aim.x,l.y-aim.y)<aim.r+0.05)g.on=0.14;if(Math.random()<0.25)burst(S_,l.x,l.y,aim.z+0.03,2,[0xd8f2ff],0.9,0.010);return true;}});}
        if((g.sn=(g.sn||0)-dt)<0){g.sn=0.42;snd('pour',0.05,1.5);}}
      if(g.run>0){g.run+=dt;g.on-=dt;g.r.forEach((r,i)=>{if(i===4)r.h+=g.on>0?dt/3.0:-dt*0.02;else r.h+=dt*r.sp*(0.75+0.5*Math.sin(g.run*2.1+r.ph));r.h=clamp(r.h,0,1);if(i!==4&&i%2===1&&!Q.low&&Math.random()<dt*28){const a=S_.aim[i];_v.set(a.x,1.36,1.70).applyMatrix4(S_.base);_f.set(rnd(-.1,.1),(a.y-1.36)/T+G*T/2,(a.z-1.70)/T);const l=_f.length();_f.transformDirection(S_.base).multiplyScalar(l);bit(_v.x,_v.y,_v.z,_f.x,_f.y,_f.z,0.014,0xbfe6ff,0.33,{st:1});}});
        const top=g.r.findIndex(r=>r.h>=1);if(top>=0||g.run>8.5){const won=g.r.every((r,i)=>i===4||r.h<=g.r[4].h);g.run=0;g.on=0;mark(won,1.5);snd(won?'xbell':'tock',0.14);if(won)burst(S_,0.5,2.7,-1.4,14,[0xffd050,0xff70b0,0x70c0ff],1.6);g.back=true;}}
      if(g.back&&g.wait<0.9){let any=false;g.r.forEach((r,i)=>{r.h=Math.max(0,r.h-dt*1.6);if(r.h>0)any=true;if(i!==4)r.sp=1/rnd(4.0,6.2);});if(!any)g.back=false;}
      jk.forEach((Pt,i)=>{const p=rest(Pt),h=g.r[i].h;place(Pt,p.x,p.y+h*1.05,p.z,Math.sin(g.t*9+i)*0.10*(g.run>0?1:0));});}},

  // ---- three darts, a wall of balloons
  darts:{line:'throw',cam:[0.36,1.66,3.75],look:[0,1.95,-1.62],fov:48,lim:[0.5,0.34,0.34],sway:1.5,prize:'balloon',
    begin(){g.dt=null;},
    press(){const i=g.marks.length,Pt=parts('dart')[i];if(!Pt||g.dt)return;atZ(-1.62,_w);const o=new V3(0.10,1.42,2.55),v=_w.clone().sub(o),T=v.length()/12.5;v.divideScalar(T);v.y+=G*T/2;g.dt={P:Pt,p:o,v,t:0};snd('flick',0.14);},
    tick(dt){const b=g.dt;if(!b)return;b.t+=dt;const n=4;for(let k=0;k<n&&!b.d;k++){b.v.y-=G*dt/n;b.p.addScaledVector(b.v,dt/n);_f.copy(b.v).normalize();const tx=b.p.x+_f.x*0.11,ty=b.p.y+_f.y*0.11,tz=b.p.z+_f.z*0.11;
        if(tz<-1.52){const B=parts('balloon');let h=null,bd=0.150;for(const q of B){if(!q.show)continue;const c=rest(q),d=Math.hypot((tx-c.x),(ty-c.y)*0.88);if(d<bd){bd=d;h=q;}}
          if(h&&!b.h){b.h=true;h.show=false;const c=rest(h);snd('pop',0.22);burst(g.s,c.x,c.y,-1.5,16,[0xff4a6a,0xffc83a,0x4ab8ff,0xb06aff,0x5ad88a],2.2,0.02);}}
        if(tz<-1.70||b.t>1.2){b.d=true;b.p.z=-1.70-_f.z*0.11;if(!b.h)snd('tock',0.12,1.3);mark(!!b.h,0.55);}}
      _q.setFromUnitVectors(_u.set(0,0,1),_f);b.P.m.compose(b.p,_q,_s.set(1,1,1));if(b.d)g.dt=null;}},

  // ---- three balls at a hoop: held, the arm winds up and lets down again, let go at the notch
  basket:{line:'shoot',cam:[0.36,1.78,4.25],look:[0,2.42,-1.4],fov:56,lim:[0.42,0.28,0.3],hold:true,power:0.95,sway:0.8,prize:'whale',
    begin(){g.b=null;g.net=0;},
    loose(pw){const Pt=parts('ball')[g.marks.length];if(!Pt||g.b)return;const a=g.s.aim[0];atZ(a.z,_w);let x=_w.x-a.x;x=a.x+(Math.abs(x)<0.32?x*0.3:x);const o=new V3(0.05,1.45,2.55),dx=x-o.x,dz=a.z-o.z,l=Math.hypot(dx,dz),an=0.98,sp=lob(l,a.y-o.y,an)*(1+ease(pw-SWEET)*0.42),c=Math.cos(an)*sp;g.b={P:Pt,p:o,v:new V3(dx/l*c,Math.sin(an)*sp,dz/l*c),t:0,a:0,in:false};snd('swoosh',0.07);},
    tick(dt){const b=g.b,a=g.s.aim[0];if(b){b.t+=dt;b.a+=dt*7;for(let k=0;k<6;k++){const h=dt/6,y0=b.p.y;b.v.y-=G*h;b.p.addScaledVector(b.v,h);const dx=b.p.x-a.x,dz=b.p.z-a.z,q=Math.hypot(dx,dz)||1e-4;
          /* the ring, then the board behind it */
          _v.set(b.p.x-(a.x+dx/q*a.r),b.p.y-a.y,b.p.z-(a.z+dz/q*a.r));const d=_v.length();if(d<0.128&&d>1e-4&&!b.in){_v.divideScalar(d);const rv=b.v.dot(_v);if(rv<0){b.v.addScaledVector(_v,-1.45*rv);if(rv<-0.8)snd('bounce',0.10,1.3);}b.p.addScaledVector(_v,0.128-d);}
          if(b.p.z<a.z-a.r-0.06+0.12&&b.v.z<0&&Math.abs(dx)<0.62&&b.p.y>a.y-0.10&&b.p.y<a.y+0.95){b.v.z*=-0.55;b.p.z=a.z-a.r+0.06;snd('bounce',0.13);}
          if(!b.in&&y0>=a.y&&b.p.y<a.y&&q<a.r-0.03){b.in=true;b.v.x*=0.25;b.v.z*=0.25;b.v.y*=0.6;g.net=1;snd('swish',0.20,1.2);burst(g.s,a.x,a.y-0.2,a.z,8,[0xffd050,0xff8a3a],1.2,0.014);}
          if(b.p.y<0.12){b.p.y=0.12;if(b.v.y<-0.6)snd('bounce',0.08);b.v.y=Math.abs(b.v.y)*0.62;b.v.x*=0.9;b.v.z*=0.9;}if(b.p.z<-2.3){b.p.z=-2.3;b.v.z*=-0.4;}}
        b.P.m.makeRotationX(-b.a);_v.set(0,-0.12,0).applyMatrix4(b.P.m);b.P.m.setPosition(b.p.x+_v.x,b.p.y+_v.y,b.p.z+_v.z);if((b.in&&b.t>1.6)||b.t>2.3){mark(b.in,0.3);g.b=null;}}
      const N=parts('net')[0];if(N&&g.net>0){g.net=Math.max(0,g.net-dt*1.7);const p=rest(N),k=Math.sin(g.net*13)*g.net;N.m.copy(N.rest);N.m.elements[5]*=1+0.28*k;N.m.elements[0]*=1-0.10*k;N.m.elements[10]*=1-0.10*k;N.m.setPosition(p.x,p.y,p.z+0.02*k);}}},

  // ---- nine holes, one soft mallet, three swings
  mole:{line:'swing',cam:[0,1.98,2.55],look:[0,0.92,0.12],fov:54,lim:[0.42,0.3,0.28],sway:0,prize:'mole',
    begin(){g.up=new Float32Array(9);g.tg=new Float32Array(9);g.sq=new Float32Array(9);g.nx=0.4;g.sw=0;g.hx=0;g.hz=0.2;g.hole=4;},
    press(){if(g.sw>0)return;g.sw=0.34;g.done=false;snd('swish',0.07,1.3);},
    tick(dt){const M=parts('mole');atY(1.0,_w);let bd=1e9;M.forEach((Pt,i)=>{const p=rest(Pt),d=Math.hypot(p.x-_w.x,p.z-_w.z);if(d<bd){bd=d;g.hole=i;}});const h=rest(M[g.hole]);if(g.sw<=0){g.hx=damp(g.hx,h.x,16,dt);g.hz=damp(g.hz,h.z,16,dt);}const hx=h.x,hz=h.z;
      g.nx-=dt;if(g.nx<=0&&g.wait<=0.3){let i=Math.floor(rnd(0,9));for(let k=0;k<9&&g.tg[i]>0;k++)i=(i+1)%9;g.tg[i]=rnd(1.0,1.5);g.nx=rnd(0.35,0.75);}
      for(let i=0;i<9;i++){if(g.tg[i]>0)g.tg[i]-=dt;g.up[i]=damp(g.up[i],g.tg[i]>0&&!g.sq[i]?1:0,g.sq[i]?9:13,dt);if(g.sq[i]>0)g.sq[i]=Math.max(0,g.sq[i]-dt*1.7);const p=rest(M[i]),k=g.up[i],sy=1-0.55*Math.min(1,g.sq[i]*1.6);place(M[i],p.x+(k>0.9?Math.sin(g.t*17+i)*0.006:0),p.y+0.34*k,p.z,Math.sin(g.t*2.2+i)*0.25);M[i].m.elements[5]*=sy;M[i].m.elements[0]*=2-sy;M[i].m.elements[10]*=2-sy;}
      /* the mallet hangs over the hole she looks at, comes down, and lifts again */
      let y=1.52,rx=0.75;if(g.sw>0){g.sw-=dt;const u=1-g.sw/0.34;const k=u<0.32?ss(0,0.32,u):1-ss(0.45,1,u);y=lerp(1.52,1.08,k);rx=lerp(0.75,-0.10,k);if(u>=0.30&&!g.done){g.done=true;const i=g.hole,hit=g.up[i]>0.3;if(hit){g.sq[i]=1;g.tg[i]=0;snd('squeak',0.14,1.2);snd('kick',0.10,1.2);burst(g.s,hx,1.22,hz,9,[0xffe060,0xffffff],1.5,0.013);}else snd('tock',0.12,0.8);mark(hit,0.5);}}
      const c=Math.cos(rx),q=Math.sin(rx);place(parts('mallet')[0],g.hx,y-0.44*q,g.hz+0.44*c,0,rx);}},

  // ---- hammer and bell: held, the hammer goes up and her strength swells and sinks, let go at the top
  striker:{line:'strike',cam:[1.75,1.35,5.1],look:[-0.05,2.55,-0.3],fov:62,lim:[0.4,0.35,0.35],hold:true,power:0.85,top:true,sway:0,prize:'bell',nodot:true,dogX:0.45,
    begin(){g.hm=0;g.st=0;g.py=0;g.pv=0;g.fly=false;g.bl=0;},
    loose(pw){if(g.st>0||g.fly)return;g.st=0.13;g.w0=pw;},
    tick(dt){const pk=parts('puck')[0],bl=parts('bell')[0],hm=parts('mallet')[0],top=bl&&pk?rest(bl).y-new V3().setFromMatrixPosition(pk.rest).y-0.10:4.6;
      g.hm=damp(g.hm,g.held&&!g.st?1:0,g.st?40:9,dt);if(g.st>0){g.st-=dt;if(g.st<=0){const p=clamp(g.w0+0.10,0,1),h=top*(p>0.95?1.10:0.16+0.80*Math.pow(p,1.3));g.pv=Math.sqrt(2*7.5*h);g.fly=true;g.rang=false;g.idle=0;snd('kick',0.22,0.8);snd('tock',0.15,0.7);}}
      if(g.fly){g.pv-=7.5*dt;g.py+=g.pv*dt;if(g.py>=top&&!g.rang){g.py=top;g.pv=-0.6;g.rang=true;g.bl=1;snd('xbell',0.30);snd('xbell',0.18,1.5,0.09);const p=rest(bl);burst(g.s,p.x,p.y,p.z+0.2,22,[0xffd050,0xfff0c0,0xff6a5a],2.4,0.02);}if(g.py<=0){g.py=0;if(g.pv<-1.6){g.pv*=-0.22;}else{g.fly=false;g.pv=0;mark(g.rang,0.35);}}}
      if(pk){const p=rest(pk);place(pk,p.x,p.y+g.py,p.z);}if(bl){g.bl=Math.max(0,g.bl-dt*0.7);const p=rest(bl);place(bl,p.x,p.y,p.z,0,0,Math.sin(g.bl*48)*0.16*g.bl);}
      if(hm){const k=g.hm,sh=k>0.95?Math.sin(g.t*31)*0.02:0;/* down, its head lies on the plate; up, it stands over her shoulder */const rx=lerp(0.04,2.05,k)+sh;if(g.held||g.st>0||g.fly||k>0.02)place(hm,0.0,lerp(0.56,1.18,k),lerp(1.42,1.62,k),0,rx);else hm.m.copy(hm.rest);}}},

  // ---- a hook on a line, a ring of ducks going round: let it down on one
  duck:{line:'dip',cam:[0.22,2.0,3.75],look:[0,0.78,1.05],fov:50,lim:[0.55,0.3,0.3],sway:0.5,prize:'duck',
    begin(){g.dp=0;g.hy=1.35;g.got=null;g.hx=0;g.hz=1.6;g.back=0;},
    press(){if(g.dp||g.got)return;g.dp=0.001;snd('tock',0.05,1.4);},
    tick(dt){const K=parts('duck');atY(0.96,_w);const l=Math.hypot(_w.x,_w.z);if(l>2.1)_w.multiplyScalar(2.1/l);if(!g.dp){g.hx=damp(g.hx,_w.x,9,dt);g.hz=damp(g.hz,_w.z,9,dt);}
      if(!g.dp)g.hy=damp(g.hy,g.got?1.42:1.34,5,dt);else{g.dp+=dt;const y0=0.98;if(!g.up2){g.hy=Math.max(y0,g.hy-dt*1.35);if(g.hy<=y0){g.up2=true;let b=null,bd=0.235;K.forEach((Pt,i)=>{const e=Pt.m.elements,d=Math.hypot(e[12]-g.hx,e[14]-g.hz);if(d<bd){bd=d;b=i;}});snd(b===null?'drip':'splash',0.12);burst(g.s,g.hx,0.76,g.hz,b===null?5:12,[0xbfe6ff,0xffffff],1.1,0.012);g.got=b===null?null:{i:b,t:0};if(b!==null)snd('squeak',0.10,1.5);}}
        else if(g.dp>1.0){g.dp=0;g.up2=false;mark(!!g.got,g.got?1.4:0.4);}else g.hy=damp(g.hy,1.30,6,dt);}
      if(g.got){g.got.t+=dt;if(g.got.t>2.3){const e=DUCKS.off;e[g.got.i]=1;burst(g.s,g.hx,0.76,g.hz,8,[0xbfe6ff],1,0.012);snd('splash',0.07);g.got=null;}}
      ducks(g.s,dt,g.got?g.got.i:-1);if(g.got){const Pt=K[g.got.i],t=g.got.t;place(Pt,g.hx+Math.sin(t*3)*0.02,g.hy-0.235,g.hz,g.s.duckY=(g.s.duckY||0)+dt*2.4,Math.sin(t*5)*0.12*Math.exp(-t));}
      hook(true);const rd=parts('rod')[0];if(rd){const gx=0.42,gy=1.22,gz=2.75,tx=g.hx,ty=1.86,tz=g.hz+0.10,L=Math.hypot(tx-gx,tz-gz);place(rd,gx,gy,gz,Math.atan2(-(tx-gx),-(tz-gz)),Math.atan2(ty-gy,L));}}},

  // ---- three rings, twenty-five bottles
  rings:{line:'toss',cam:[0.34,1.92,4.15],look:[0,0.98,0.05],fov:46,lim:[0.4,0.26,0.26],hold:true,power:0.95,sway:0.6,prize:'ring',
    begin(){g.b=null;},
    loose(pw){const Pt=parts('ring')[g.marks.length];if(!Pt||g.b)return;const A=g.s.aim;atY(1.0,_w);let n=null,bd=0.16;for(const a of A){const d=Math.hypot(a.x-_w.x,a.z-_w.z);if(d<bd){bd=d;n=a;}}if(n){_w.x=lerp(_w.x,n.x,0.75);_w.z=lerp(_w.z,n.z,0.75);}
      const o=new V3(0.10,1.40,3.0),dx=_w.x-o.x,dz=_w.z-o.z,l=Math.hypot(dx,dz)||1,an=0.72,sp=lob(l,1.02-o.y,an)*(1+ease(pw-SWEET)*0.38),c=Math.cos(an)*sp;g.b={P:Pt,p:o,v:new V3(dx/l*c,Math.sin(an)*sp,dz/l*c),t:0,a:0,tx:0.25,tz:0,on:null,k:0};snd('swish',0.08,1.2);},
    tick(dt){const b=g.b;if(!b)return;b.t+=dt;b.a+=dt*(b.on||b.r?2:11)*Math.exp(-b.t*0.5);const top=1.02,low=0.765;
      if(b.on){/* round the neck: it drops, rattling, and lies down */b.v.y-=G*dt;b.p.y+=b.v.y*dt;b.p.x=damp(b.p.x,b.on.x+b.ox,10,dt);b.p.z=damp(b.p.z,b.on.z+b.oz,10,dt);if(b.p.y<low){b.p.y=low;b.v.y=0;}const k=Math.exp(-(b.k+=dt)*4);b.tx=0.45*k*Math.cos(b.k*22);b.tz=0.45*k*Math.sin(b.k*22);if(b.k>0.9){mark(true,0.3);g.b=null;}}
      else if(b.r){b.k+=dt;b.v.y-=G*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<b.r){b.p.y=b.r;b.v.multiplyScalar(0);}b.tx=damp(b.tx,b.rt,9,dt);if(b.k>0.7){mark(false,0.3);g.b=null;}}
      else{for(let k=0;k<4;k++){const h=dt/4,y0=b.p.y;b.v.y-=G*h;b.p.addScaledVector(b.v,h);if(y0>=top&&b.p.y<top){let n=null,bd=1e9;for(const a of g.s.aim){const d=Math.hypot(a.x-b.p.x,a.z-b.p.z);if(d<bd){bd=d;n=a;}}
            if(bd<0.078){b.on=n;b.ox=(b.p.x-n.x)*0.5;b.oz=(b.p.z-n.z)*0.5;b.v.set(0,-0.6,0);b.k=0;snd('clink',0.20);burst(g.s,n.x,1.05,n.z,10,[0xffe08a,0xffffff],1.2,0.012);}
            else if(bd<0.125&&!b.bn){b.bn=1;b.p.y=top;b.v.set(b.v.x*0.25+rnd(-.35,.35),rnd(1.0,1.4),b.v.z*0.25+rnd(-.2,.2));b.tx+=rnd(-.5,.5);snd('clink',0.14,1.2);}
            else{const out=Math.abs(b.p.x)>1.0||Math.abs(b.p.z)>1.0;b.r=out?0.03:0.84;b.rt=out?0:rnd(0.25,0.5);b.k=0;b.v.multiplyScalar(out?0.7:0.1);snd(out?'tock':'clink',0.09,0.9);}break;}}
        b.tx=damp(b.tx,0.10,3,dt);if(b.t>2.6){mark(false,0.3);g.b=null;}}
      if(b&&b.P){b.P.m.makeRotationFromEuler(E.set(b.tx,b.a,b.tz,'XZY'));b.P.m.setPosition(b.p.x,b.p.y,b.p.z);}}}
};

/* the ducks go round whether anyone plays or not (carnival.js only knows where they start) */
/* the arcade's twelve (arcadegames.js): the eye goes to the glass, X is the one button */
AG.VERB.forEach((v,i)=>{GAMES['arc'+i]={line:v,cam:[0,1.42,0.92],look:[0,1.27,-0.08],fov:46,lim:[0.10,0.06,0.06],tap:true,nodot:true,
  begin(){AG.take(i);},press(){AG.ARC.press=true;snd(i===5?'xbell':i===3?'pop':'flick',0.05,i===5?rnd(1.2,1.9):1.4);},end(){AG.leave();},tick(dt){const r=AG.step(dt,g.marks.length);if(r!==undefined){mark(r,g.marks.length>=2?1.1:0.2);snd(r?'xbell':'tock',r?0.09:0.07,r?1.0+0.25*g.marks.length:0.7);}}};});
/* the dance machine (2026-12-26, dancegame.js): up on the left half, the arrows or W A S D, one step each; X, a click or a tap takes whichever arrow is due */
let stick=-1;GAMES.danse={line:'dance',cam:[0.42,1.22,2.50],look:[-0.12,0.93,-0.25],fov:49,lim:[0.02,0.02,0.02],tap:true,nodot:true,sway:0.5,dogX:-0.48,dogZ:0.30,max:70,dir:true,
  begin(){DG.begin();stick=-1;},press(){g.idle=0;DG.key(-1);},step(i){g.idle=0;DG.key(i);},end(){DG.end();const s=g.s;if(s){dog.pos.x=s.stand[0];dog.pos.z=s.stand[1];}},
  tick(dt){g.idle=0;const m=padMove();if(m){const x=m.x||0,y=m.y||0,d=Math.hypot(x,y)<0.55?-1:Math.abs(x)>Math.abs(y)?(x>0?3:0):(y>0?1:2);if(d!==stick&&d>=0)DG.key(d);stick=d;}else stick=-1;const r=DG.tick(dt);if(r!==undefined){mark(r,g.marks.length>=2?1.6:0.1);if(r)hearts(2);}}};
onPose((dt,t,add)=>{if((DG.DG.on||DG.DG.k>0.01)&&D&&D.legs)DG.pose(dt,add,D,dog,Math.min(1,dog.biped||0));});
/* the ball on Madame Lune's table: ask it, it lights, it says one short thing */
let said_=-1;function ask(L){let i;do i=Math.floor(Math.random()*FORTUNE.length);while(i===said_);said_=i;L.t=3.2;P.cool=3.0;dog.happyT=Math.max(dog.happyT||0,2);snd('sparkle',0.10,0.8);setTimeout(()=>{toast(FORTUNE[i]);snd('xbell',0.06,0.7);},900);}
const DUCKS={a:0,off:new Float32Array(12)};
function ducks(s,dt,skip=-1){DUCKS.a=(DUCKS.a+dt*0.20)%TAU;const L=s.parts.duck;if(!L)return;const t=uTime.value||0;L.forEach((Pt,i)=>{if(i===skip)return;const o=DUCKS.off[i]>0?(DUCKS.off[i]=Math.max(0,DUCKS.off[i]-dt*2)):0,p=rest(Pt),r=Math.hypot(p.x,p.z)+0.10*Math.sin(t*0.6+i*2.3),a=Math.atan2(p.x,p.z)+DUCKS.a;place(Pt,Math.sin(a)*r,p.y+0.012*Math.sin(t*2.3+i*1.7)+o*o*0.35,Math.cos(a)*r,a+PI/2+0.18*Math.sin(t*0.9+i),0.05*Math.sin(t*1.9+i),0.05*Math.sin(t*2.6+i*2));});}
/* the line and the hook of the duck pond: carnival.js has the rod, the thread is here */
let HK=null;function hook(on){if(!on){if(HK)HK.visible=false;return;}if(!HK){HK=new THREE.Group();const m=new THREE.MeshLambertMaterial({color:0xf4f0e6,emissive:0x3a3630});const l=new THREE.Mesh(new THREE.CylinderGeometry(0.0035,0.0035,1,5).translate(0,0.5,0),m),h=new THREE.Mesh(new THREE.TorusGeometry(0.028,0.006,6,14,PI*1.5).rotateZ(PI*0.75),new THREE.MeshLambertMaterial({color:0xd8dce4,emissive:0x33363c}));h.position.y=-0.02;HK.add(l,h);HK.traverse(o=>{o.userData.noFig=true;o.userData.noTiny=true;o.frustumCulled=false;});scene.add(HK);}
  HK.visible=true;_w.set(g.hx,g.hy,g.hz).applyMatrix4(g.s.base);HK.position.copy(_w);HK.rotation.y=g.s.yaw;HK.children[0].scale.y=Math.max(0.05,1.88-g.hy);}

/* the eye at a stall: behind her shoulder, over the counter. It glides there from wherever the view was */
const _cp=new V3(),_cq=new QT(),_lm=new M4(),_up=new V3(0,1,0);
function gameCam(cam,dt){if(P.mode!=='game')return;const s=g.s,d=g.d;_cp.set(...d.cam).applyMatrix4(s.base);_w.set(...d.look).applyMatrix4(s.base);_lm.lookAt(_cp,_w,_up);_cq.setFromRotationMatrix(_lm);
  const sw=CTL.calm?0:(d.sway||0)*0.0052,t=g.t;_he.set(HEAD.p+sw*(Math.sin(t*1.31)+0.6*Math.sin(t*2.17+1)),HEAD.y+sw*(Math.sin(t*0.97+2)+0.6*Math.sin(t*1.83)),0,'YXZ');_cq.multiply(_hq.setFromEuler(_he));
  const k=ss(0,CTL.calm?0.01:0.75,g.t);if(k<1&&g.from){cam.position.lerpVectors(g.from.p,_cp,k);cam.quaternion.copy(g.from.q).slerp(_cq,k);cam.fov=lerp(g.from.f,d.fov,k);}else{cam.position.copy(_cp);cam.quaternion.copy(_cq);cam.fov=d.fov;}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();S.camOutTgt=_w;}

function play(s){const d=GAMES[s.id];if(!d||S.camOut)return;if(CARNI.reset&&s.sid!=='arc')CARNI.reset(s);Object.assign(g,{s,d,t:0,wait:0.5,marks:[],ph:'play',held:false,latch:false,ht:0,pw:0,word:'',idle:0,from:{p:camera.position.clone(),q:camera.quaternion.clone(),f:camera.fov},b:null,up2:false});g.inv.copy(s.base).invert();
  d.begin();P.mode='game';P.t=0;headOn(d.lim[0],d.lim[1],d.lim[2],0.55);S.camOut=gameCam;S.camHold=true;dog.mv=null;S.auto=null;s.act='clap';s.used=1;document.body.classList.add('carnon');if(!d.nodot)aimEl.classList.add('on');else aimEl.classList.remove('on');snd('clink',0.08,1.5);}
function press(){if(P.mode!=='game'||g.ph!=='play')return;g.idle=0;if(g.latch){g.latch=false;release(true);return;}if(g.d.tap){if(g.marks.length<3)g.d.press();return;}if(g.wait>0&&!g.d.stream)return;if(g.d.hold){if(!g.held){g.held=true;g.ht=0;g.pd=performance.now();}}else if(g.marks.length<3)g.d.press();}
/* a quick tap where holding is meant: it stays held until the next tap (a finger, or a player who would rather not hold) */
function release(sure){if(P.mode!=='game'||!g.held||g.ph!=='play')return;if(!sure&&performance.now()-g.pd<190&&(g.d.power||g.d.stream)){g.latch=true;return;}g.held=false;if(g.d.loose&&g.marks.length<3&&g.wait<=0)g.d.loose(g.pw);}
const WORDS=[['Next time','So close','Good try'],['Nice one','Got one'],['Lovely','Two good ones'],['All three','What an eye']];
function endGame(quick){if(P.mode!=='game')return;const s=g.s,n=g.marks.filter(Boolean).length;if(g.d.end)g.d.end();hook(false);aimEl.classList.remove('on');gauge(null);headOff();S.camHold=false;s.act=null;s.freeT=6;if(S.camOut===gameCam){S.camOut=null;S.camOutTgt=null;if(quick)S.camSnap=true;else{S.camEase=0.8;if(S.camYP)S.camYP(s.yaw,0.2);}}document.body.classList.remove('carnon');P.mode=null;P.cool=0.8;dog.idleT=0;dog.speed=0;if(!quick&&n>0)give_(g.d.prize);g.s=null;}
function marks(){return '<span class="m3">'+[0,1,2].map(i=>`<i class="${g.marks[i]===undefined?'':g.marks[i]?'h':'o'}"></i>`).join('')+'</span>';}
function gameTick(dt){const s=g.s,d=g.d;P.t+=dt;g.t+=dt;if(!CARNI.on||CARNI.open<0.3||S.indoor||S.fly||S.mikoFly||Math.hypot(dog.pos.x-s.stand[0],dog.pos.z-s.stand[1])>4){endGame(true);return;}
  /* she steps up to the counter and stands on her hind legs to see */
  const x=d.dogX||0,sz=d.dogZ!==undefined?d.dogZ:Math.hypot(s.stand[0]-s.x,s.stand[1]-s.z),k=1-Math.exp(-dt*7);_v.set(x,0,sz).applyMatrix4(s.base);dog.pos.x+=(_v.x-dog.pos.x)*k;dog.pos.z+=(_v.z-dog.pos.z)*k;let a=s.yaw+PI-dog.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));dog.yaw+=a*k;dog.speed=0;dog.idleT=0;dog.sitReq=false;P.up=1;
  if(g.wait>0)g.wait-=dt;if(g.held){g.ht+=dt;g.pw=d.power?wave(g.ht,d.power):Math.min(1,g.ht/0.7);}
  gauge(g.held&&!d.stream?g.pw:null,d.power?(d.top?[0.86,1]:[SWEET-0.09,SWEET+0.09]):null);
  d.tick(dt);if(P.mode!=='game')return;
  if(g.ph==='play'){g.idle+=dt;if(g.held)g.idle=0;if(g.marks.length>=3&&g.wait<=0){g.ph='end';g.et=0;g.held=false;const n=g.marks.filter(Boolean).length;g.word=pick(WORDS[n]);if(n){hearts(n+1);snd('claps',0.05+0.02*n);}if(Q.touch)toast(g.word);}
    else if(g.idle>25||g.t>70){endGame();return;}
    const verb=d.dir?(Q.touch?'tap on the arrows':'<b>←</b><b>↓</b><b>↑</b><b>→</b>dance'):d.hold&&d.power?'hold, let go':d.stream?'hold to squirt':d.line;prompt(`${d.dir?'':X}${verb}${marks()}<span class="lv"><b>C</b>leave</span>`);}
  else{g.et+=dt;prompt(g.word+marks());if(g.et>1.7)endGame();}}

// ================================================================ a small thing to carry (one hit is enough), and what the food stalls hand over
const cyl=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,n),sph=(r,a=12,b=9)=>new THREE.SphereGeometry(r,a,b),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),tor=(r,t,a=7,b=18,c=TAU)=>new THREE.TorusGeometry(r,t,a,b,c),el=(x,y,z)=>sph(1,12,9).scale(x,y,z);
const star=(r,q,h)=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*TAU,k=i%2?q:r;i?s.lineTo(Math.sin(a)*k,Math.cos(a)*k):s.moveTo(0,r);}return new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:r*0.12,bevelThickness:r*0.12,bevelSegments:2}).translate(0,0,-h/2);};
const eye=(put,x,y,z,r=0.006)=>{for(const s of [-1,1])put(sph(r,7,5),0x1a1614,s*x,y,z);};
/* all of them ours, made for this fair. In the bite's own frame: the bite at 0,0,0, y up, z ahead */
const MAKE={
  star:put=>{put(star(0.055,0.026,0.018),0xffd24a,0,-0.055,0.012);eye(put,0.014,-0.048,0.026,0.005);},
  boat:put=>{put(el(0.07,0.028,0.034),0xe04a3a,0,-0.045,0.012);put(box(0.118,0.010,0.052),0xf4ead6,0,-0.030,0.012);put(cyl(0.003,0.003,0.075,6),0x8a5a36,0,0.008,0.012);put(new THREE.ConeGeometry(0.036,0.058,3).rotateY(0.5),0xf8f4ea,0.012,0.010,0.012);},
  whale:put=>{put(el(0.062,0.042,0.045),0x4a8ad0,0,-0.045,0.012);put(el(0.046,0.024,0.040),0xe8f2fa,0.006,-0.062,0.014);put(el(0.012,0.008,0.024),0x4a8ad0,-0.070,-0.026,0.022);put(el(0.012,0.008,0.024),0x4a8ad0,-0.070,-0.026,0.002);put(sph(0.005,7,5),0x1a1614,0.040,-0.038,0.050);},
  mole:put=>{put(el(0.034,0.046,0.032),0x7a5030,0,-0.050,0.012);put(el(0.024,0.030,0.020),0xb08058,0,-0.058,0.028);put(sph(0.009,8,6),0xf0507a,0,-0.036,0.046);eye(put,0.014,-0.026,0.040,0.004);put(cyl(0.020,0.036,0.022,14),0xffc81e,0,-0.004,0.012);},
  bell:put=>{put(new THREE.LatheGeometry([[0.0,0.0],[0.014,-0.004],[0.022,-0.020],[0.028,-0.050],[0.042,-0.066],[0.038,-0.066],[0.024,-0.050]].map(p=>new THREE.Vector2(p[0],p[1])),18),0xe8b63a,0,-0.012,0.010);put(sph(0.010,8,6),0xb8862a,0,-0.078,0.010);put(tor(0.012,0.003,6,14),0xc83a4a,0,-0.004,0.010);},
  duck:put=>{put(el(0.040,0.030,0.052),0xffd02a,0,-0.052,0.008);put(sph(0.027,12,9),0xffd02a,0,-0.018,0.036);put(el(0.014,0.006,0.016),0xf07a1a,0,-0.020,0.064);put(el(0.010,0.018,0.030),0xf6bc1c,0.038,-0.048,0.002);put(el(0.010,0.018,0.030),0xf6bc1c,-0.038,-0.048,0.002);eye(put,0.014,-0.008,0.058,0.004);},
  ring:put=>{put(tor(0.058,0.010,8,26),0x2ac8b0,0,-0.058,0.010);for(let i=0;i<8;i++){const a=i/8*TAU;put(sph(0.0085,7,5),i%2?0xffe08a:0xff7ab0,Math.sin(a)*0.058,-0.058+Math.cos(a)*0.058,0.020);}},
  balloon:put=>{put(el(0.13,0.16,0.13),0xff5a7a,0,0,0);put(new THREE.ConeGeometry(0.018,0.03,8),0xe04464,0,-0.168,0);put(el(0.022,0.034,0.012),0xffd8e0,-0.05,0.07,0.095);},
  popcorn:put=>{for(let i=0;i<8;i++){const a=(i+0.5)/8*TAU;put(new THREE.CylinderGeometry(0.052,0.038,0.10,8,1,true,i/8*TAU,TAU/8),i%2?0xe03038:0xfaf4ea,0,0,0);}put(cyl(0.038,0.038,0.004,8),0xfaf4ea,0,-0.05,0);for(let i=0;i<16;i++){const a=i*2.4,r=0.010*Math.sqrt(i)*1.05;put(sph(0.0135,6,5),i%3?0xfff2c8:0xffdf8a,Math.sin(a)*r,0.052+0.006*Math.cos(i*3)+0.012*(1-r/0.05),Math.cos(a)*r);}},
  churros:put=>{for(const [x,r] of [[-0.012,0.10],[0.013,-0.08]]){put(new THREE.CylinderGeometry(0.011,0.011,0.17,6),0xb8702a,x,0.03,0,0,0,r);for(let i=0;i<9;i++)put(sph(0.0028,4,3),0xfff0d8,x+0.010*Math.sin(i*2.1)-r*(i*0.018-0.05),-0.045+i*0.018,0.010*Math.cos(i*2.1));}put(cyl(0.030,0.022,0.075,10),0xf4ead6,0,-0.035,0);},
  lemonade:put=>{put(cyl(0.036,0.028,0.10,14),0xfff2a0,0,0,0);put(cyl(0.0375,0.0365,0.012,14),0xffffff,0,0.05,0);put(cyl(0.0035,0.0035,0.10,6),0xe8303a,0.010,0.085,0,0,0,-0.22);put(tor(0.018,0.007,6,14),0xffd830,-0.030,0.062,0.004);},
  chocolate:put=>{put(cyl(0.036,0.030,0.085,14),0xc8433a,0,0,0);put(cyl(0.032,0.032,0.004,14),0x4a2a18,0,0.041,0);put(tor(0.020,0.006,6,12),0xc8433a,0.045,0,0);for(let i=0;i<4;i++)put(sph(0.009,6,5),0xfff6ee,Math.sin(i*1.7)*0.014,0.046,Math.cos(i*1.7)*0.014);},
  /* from the trucks: a paper boat of poutine, a taco, a folded crêpe, a smoked meat bun, a bao */
  poutine:put=>{put(box(0.13,0.012,0.09),0xf4ead6,0,-0.045,0);for(const s of [-1,1]){put(box(0.13,0.045,0.006),0xc8302a,0,-0.028,s*0.047,s*0.25);put(box(0.006,0.045,0.09),0xf4ead6,s*0.066,-0.028,0,0,0,-s*0.25);}for(let i=0;i<22;i++)put(box(0.010,0.010,0.062),i%3?0xf0c04a:0xe0a83a,Math.sin(i*2.4)*0.042,-0.026+0.0022*i,Math.cos(i*3.1)*0.022,Math.sin(i)*0.4,i*1.3,0);for(let i=0;i<9;i++)put(sph(0.011,6,5),0xfdf6e4,Math.sin(i*2.1)*0.038,0.022+0.004*(i%3),Math.cos(i*2.7)*0.024);put(el(0.046,0.010,0.030),0x6a3a1c,0.004,0.017,0);put(el(0.018,0.022,0.010),0x6a3a1c,-0.036,0.006,0.026);},
  tacos:put=>{for(const s of [-1,1])put(new THREE.CylinderGeometry(0.062,0.062,0.006,18,1,false,0,PI).rotateX(PI/2).rotateZ(PI),0xf0c860,0,-0.02,s*0.014,s*0.28);for(let i=0;i<12;i++){const x=-0.05+i*0.0091;put(sph(0.011,6,5),[0x9a4a24,0x6ac04a,0xe04030,0xfff2d0][i%4],x,-0.012+0.030*Math.sin((i+0.5)/12*PI)-0.008,0.004*Math.sin(i*2));}put(cyl(0.010,0.013,0.018,8),0x7ac84a,0.074,-0.03,0.02,0.6);},
  crepes:put=>{put(new THREE.ConeGeometry(0.062,0.15,3).rotateX(PI),0xe8b868,0,-0.01,0);put(new THREE.ConeGeometry(0.050,0.10,3).rotateX(PI).rotateY(0.5),0xf4d090,0.004,0.018,0.004);put(el(0.034,0.014,0.026),0x4a2412,0,0.066,0);for(let i=0;i<4;i++)put(sph(0.013,7,5),0xe8303a,Math.sin(i*1.8)*0.022,0.076,Math.cos(i*1.8)*0.018);put(sph(0.016,8,6),0xffffff,0.004,0.084,-0.004);},
  bbq:put=>{put(el(0.058,0.022,0.050),0xd89a4a,0,-0.034,0);put(el(0.060,0.030,0.052),0xe0a452,0,0.026,0);put(el(0.064,0.010,0.056),0x6ab84a,0,-0.012,0);for(let i=0;i<7;i++)put(box(0.088,0.007,0.074),i%2?0x7a3220:0x5a2014,0.003*Math.sin(i*2),-0.006+0.0042*i,0.003*Math.cos(i*3),0,i*0.5,0);for(let i=0;i<9;i++)put(sph(0.003,4,3),0xfff2d8,Math.sin(i*2.4)*0.036,0.054-0.0012*i,Math.cos(i*2.4)*0.030);},
  bao:put=>{put(el(0.054,0.026,0.044),0xfbf6ee,0,-0.024,0);put(el(0.054,0.024,0.040),0xfbf6ee,0,0.018,-0.012,-0.35);put(box(0.074,0.014,0.058),0x9a4420,0,-0.004,0.008);for(let i=0;i<5;i++)put(box(0.006,0.007,0.05),0x7ac04a,-0.028+i*0.014,0.006,0.014,0,0.3*Math.sin(i*2),0);put(cyl(0.030,0.026,0.012,14),0xc89a5a,0,-0.054,0);},
  floss:put=>{put(cyl(0.004,0.005,0.17,6),0xf4ece0,0,-0.05,0);put(sph(0.062,12,9),0xffa6d0,0,0.080,0);put(sph(0.042,10,8),0xffbadb,0.036,0.050,0.014);put(sph(0.044,10,8),0xff9ac8,-0.034,0.104,-0.008);put(sph(0.036,10,8),0xffc6e2,0.014,0.128,0.016);}
};
const GEO={};const model=id=>{if(!GEO[id]){const m=new THREE.Mesh(kit(MAKE[id]),MAT);m.name='carn_'+id;m.frustumCulled=false;m.userData.noFig=true;m.userData.noTiny=true;m.raycast=()=>{};GEO[id]=m;}return GEO[id];};
let bite=null;
function mouth(){if(!bite&&D&&D.jaw){bite=new THREE.Group();bite.name='carn_bite';bite.position.set(0,-0.004,0.058);D.jaw.add(bite);}return bite;}
const CARRY=240;/* seconds she keeps it */
function give_(id){if(!id||!MAKE[id])return;dropPrize();const m=model(id);m.scale.setScalar(1);m.rotation.set(0,0,0);if(id==='balloon'){scene.add(m);if(!P.str){P.str=new THREE.Mesh(new THREE.CylinderGeometry(0.0022,0.0022,1,4).translate(0,0.5,0),new THREE.MeshLambertMaterial({color:0xf4ead6}));P.str.frustumCulled=false;P.str.userData.noFig=true;P.str.userData.noTiny=true;scene.add(P.str);}m.position.set(dog.pos.x,dog.pos.y+1.3,dog.pos.z);P.bv=new V3();}else{const b=mouth();if(!b)return;b.add(m);m.position.set(0,0,0);}P.prize={id,m,t:CARRY,in:0};snd('sparkle',0.06);}
function dropPrize(){const z=P.prize;if(!z)return;if(z.m.parent)z.m.parent.remove(z.m);if(P.str)P.str.visible=false;P.prize=null;}
function prizeTick(dt){const z=P.prize;if(!z)return;z.t-=dt;z.in=Math.min(1,z.in+dt*3);if(z.t<=0||S.dreamOn){dropPrize();return;}const ok=!S.indoor&&!dog.ride&&!S.fly&&!S.cine&&P.mode!=='food'&&D.root.visible!==false;
  if(z.id!=='balloon'){z.m.visible=ok&&!inHand()&&!heldNow();z.m.scale.setScalar(ss(0,1,z.in)*(z.t<0.4?z.t/0.4:1)||0.001);return;}
  /* the balloon: on a string from her mouth, pulled up by itself and held back by the wind of her running */
  mouthWorld(_w);z.m.visible=P.str.visible=ok;const p=z.m.position;if(p.distanceTo(_w)>4){p.copy(_w);p.y+=0.9;P.bv.set(0,0,0);}const t=uTime.value||0;P.bv.y+=5.5*dt;P.bv.x+=Math.sin(t*0.7)*0.35*dt;P.bv.z+=Math.cos(t*0.9)*0.35*dt;P.bv.multiplyScalar(Math.exp(-dt*2.2));p.addScaledVector(P.bv,dt);_v.copy(p).sub(_w);const l=_v.length();if(l>0.95){_v.multiplyScalar(0.95/l);const q=p.clone();p.copy(_w).add(_v);P.bv.addScaledVector(q.sub(p),-0.5/Math.max(dt,1e-3)*0.2);}
  z.m.rotation.set(-_v.z*0.35,0,_v.x*-0.35);z.m.scale.setScalar(ss(0,1,z.in)*(z.t<0.4?z.t/0.4:1)||0.001);_v.copy(p);_v.y-=0.17;_f.copy(_v).sub(_w);const s=_f.length();P.str.position.copy(_w);P.str.quaternion.setFromUnitVectors(_up,_f.divideScalar(Math.max(s,1e-3)));P.str.scale.y=s;}

// ================================================================ the food: handed over, eaten, three seconds
const FOOD={popcorn:{say:'popcorn',col:[0xfff2c8,0xffdf8a],snd:'kibble'},churros:{say:'a churro',col:[0xc8803a,0xfff0d8],snd:'kibble'},lemonade:{say:'lemonade',col:[0xfff2a0,0xffffff],snd:'lap'},floss:{say:'candy floss',col:[0xffa6d0,0xffd0e6],snd:'cloth'},
  poutine:{say:'poutine',col:[0xf0c04a,0xfdf6e4],snd:'kibble'},tacos:{say:'a taco',col:[0xf0c860,0x9a4a24],snd:'kibble'},crepes:{say:'a crêpe',col:[0xe8b868,0xe8303a],snd:'kibble'},bbq:{say:'a brisket bun',col:[0x7a3220,0xe0a452],snd:'kibble'},bao:{say:'a bao',col:[0xfbf6ee,0x9a4420],snd:'kibble'}};
const foodId=s=>s.id==='lemonade'&&CARNI.winter?'chocolate':s.id;
const foodSay=s=>s.id==='lemonade'&&CARNI.winter?'hot chocolate':(FOOD[s.id]||{say:s.name}).say;
function eat(s){if(!FOOD[s.id])return;dropPrize();const m=model(foodId(s));m.scale.setScalar(1);m.rotation.set(0,0,0);scene.add(m);Object.assign(P,{mode:'food',s,t:0,m,n:0});m.visible=false;S.camHold=true;S.auto=null;dog.mv=null;s.act='vendor';snd('clink',0.08,1.5);if(s.truck)snd('clink',0.06,2.1,0.16);}
function foodEnd(){if(P.mode!=='food')return;scene.remove(P.m);S.camHold=false;P.s.act=null;P.s=null;P.mode=null;P.cool=2.2;dog.idleT=0;}
const BITE=[1.15,1.75,2.35];
function foodTick(dt){const s=P.s,f=FOOD[s.id],m=P.m;P.t+=dt;const t=P.t;if(!(CARNI.on||s.truck)||S.indoor||S.fly||S.mikoFly){foodEnd();return;}
  let a=Math.atan2(s.x-dog.pos.x,s.z-dog.pos.z)-dog.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));dog.yaw+=a*(1-Math.exp(-dt*7));dog.speed=0;dog.idleT=0;dog.sitReq=false;P.up=t<3.0?1:0;
  m.visible=t>0.12;/* (where it is: foodPose, once she stands as she is drawn) */m.rotation.set(0.12,dog.yaw+PI,0,'YXZ');
  if(P.n<3&&t>BITE[P.n]){P.n++;if(f.snd==='lap')audioQ.push(['splash',dog.pos.x,dog.pos.z]);else if(f.snd==='kibble')audioQ.push(['kibble',dog.pos.x,dog.pos.z]);else snd(f.snd,0.10,1.3);if(!(s.id==='lemonade'))for(let i=0;i<5;i++)bit(m.position.x,m.position.y+0.08,m.position.z,rnd(-.5,.5),rnd(.3,1),rnd(-.5,.5),rnd(.005,.010),pick(f.col),0.7,{floor:dog.pos.y+0.02});}
  if(s.id==='lemonade'&&CARNI.winter&&Math.random()<dt*7)spawn({type:'steam',x:m.position.x,y:m.position.y+0.08,z:m.position.z,vx:0,vy:0.3,vz:0,life:1.2,t:0,s:0.07});
  const e=P.n===0?1:1-0.22*P.n;P.sc=damp(P.sc??1,e,9,dt);if(t<0.2)P.sc=1;m.scale.setScalar((t>2.7?Math.max(0.001,1-(t-2.7)/0.25):1)*P.sc);
  if(t>2.6&&!P.h){P.h=true;dog.happyT=Math.max(dog.happyT||0,4);hearts(4);}if(t>3.05){P.h=false;foodEnd();}}
/* the bites themselves, laid over her pose (tools/held.js adds it and takes it off again each frame) */
onPose((dt,t,add)=>{if(P.mode!=='food'||!D||!D.head)return;let w=0;for(const b of BITE){const u=(P.t-b+0.22)/0.44;if(u>0&&u<1)w=Math.max(w,Math.sin(u*PI));}add(D.neck.rotation,'x',0.20*w);add(D.head.rotation,'x',0.14*w);const ch=P.t>1.3&&P.t<2.95?Math.max(0,Math.sin(P.t*21))*0.16:0;add(D.jaw.rotation,'x',w*0.30+ch);foodPose(add,w);});
/* (2026-12-26, the owner: "if im eating food or drinks, it should go to my mouth, not my belly") it hung before her chest, held by nothing. She holds it in both front paws now, just under her nose, and brings it to her mouth
   at each bite: worked out here, from her mouth as this very frame draws it */
function foodPose(add,w){const s=P.s,m=P.m,g=m.geometry;if(!s)return;if(!g.boundingBox)g.computeBoundingBox();D.root.updateMatrixWorld(true);mouthWorld(_f);const sx=Math.sin(dog.yaw),cz=Math.cos(dog.yaw),o=0.034-0.030*w,top=g.boundingBox.max.y*(P.sc??1)*(s.id==='floss'?0.6:0.85);
  _f.x+=sx*o;_f.z+=cz*o;_f.y-=top+0.045*(1-w);_v.set(0.2,1.28,(s.d||3)/2-0.25).applyMatrix4(s.base);const k=ss(0.15,0.95,P.t);m.position.lerpVectors(_v,_f,k);m.position.y+=Math.sin(k*PI)*0.16;
  const h=ss(0.35,0.95,P.t)*(1-ss(2.75,3.05,P.t))*Math.min(1,dog.biped||0);if(h<0.01||!D.legs)return;/* her paws, one each side of it */
  for(const L of D.legs)if(!L.hind){_w.copy(m.position);_w.x-=sx*0.012;_w.z-=cz*0.012;_w.y-=0.012;D.root.worldToLocal(_w);const q=reach(L,L.hip.position.x*0.8,_w.y+L.ph,_w.z,-0.75,-0.35);[L.hip,L.knee,L.ank,L.paw].forEach((j,i)=>{let e=q[i]-j.rotation.x;e=Math.atan2(Math.sin(e),Math.cos(e));add(j.rotation,'x',e*h);});add(L.hip.rotation,'z',-L.hip.rotation.z*h);}}

// ================================================================ what is near, the keys, once a frame
const free=()=>document.body.classList.contains('playing')&&!S.indoor&&!S.fly&&!S.mikoFly&&!S.cine&&!S.menuOpen&&!S.waking&&!S.dreamOn&&!S.camOut&&!S.camHold&&!S.scope&&!S.camPOV&&!dog.ride&&!dog.skate;
const can=()=>CARNI.on&&CARNI.ready&&CARNI.open>0.5&&free();
/* the food trucks of the town (foodtruck.js): the fair needn't be on */
function truckNear(){if(!free())return null;let b=null,bd=1.75;for(const s of TRUCKSTOPS){const d=Math.hypot(s.stand[0]-dog.pos.x,s.stand[1]-dog.pos.z);if(d<bd&&Math.abs(dog.pos.y-s.y)<1.6){bd=d;b={k:'food',o:s};}}return b;}
/* the bungee tower's door (cranetower.js): any hour, the fair needn't be on */
function bungeeNear(){const R=CR.ride;if(!R||S.noAlive||!free())return null;const d=Math.hypot(R.door[0]-dog.pos.x,R.door[1]-dog.pos.z);if(d<26)warm('tower');return d<2.6?{k:'ride',o:R}:null;}
function look(){const q=truckNear()||bungeeNear();if(q)return q;if(!can())return null;let b=null,bd=1e9;const x=dog.pos.x,z=dog.pos.z;for(const r of CARNI.rides){if(!r.door||!r.seatMatrix)continue;const d=Math.hypot(r.door[0]-x,r.door[1]-z);if(d<14)warm(TRIPOF[r.id]||r.id);if(d<2.5&&d<bd){bd=d;b={k:'ride',o:r};}}
  for(const s of CARNI.stalls){if(!s.stand||!s.base)continue;const d=Math.hypot(s.stand[0]-x,s.stand[1]-z);if(d<1.9&&d<bd&&(s.kind==='food'?FOOD[s.id]:GAMES[s.id])){bd=d;b={k:s.kind,o:s};}}
  for(const s of ROOMS.cabs){if(s.busy)continue;const d=Math.hypot(s.stand[0]-x,s.stand[1]-z);if(d<(s.r||0.95)&&d<bd){bd=d;b={k:'game',o:s};}}
  const L=ROOMS.luna;if(L&&L.t<=0&&Math.hypot(L.stand[0]-x,L.stand[1]-z)<1.5&&!b)b={k:'luna',o:L};return b;}
function start(c){if(!c)return;if(c.k==='ride')board(c.o);else if(c.k==='food')eat(c.o);else if(c.k==='luna')ask(c.o);else play(c.o);P.cand=null;}
const live=()=>document.body.classList.contains('playing')&&!S.menuOpen&&!document.body.classList.contains('pausemenu')&&!($('map')&&$('map').classList.contains('open'));
addEventListener('keydown',e=>{if(e.code!=='KeyX'&&e.code!=='KeyC'||!live())return;const x=e.code==='KeyX';let took=true;
  if(P.mode==='ride'){if(!e.repeat&&P.in&&!(x&&P.R.press&&P.R.press()))getOff();}else if(P.mode==='game'){if(!e.repeat){if(x)press();else endGame();}}else if(P.mode==='food'){}
  else if(x&&!e.repeat&&P.cand&&P.cool<=0&&(!window.__hudPrompt||window.__hudPrompt===promptEl||parseFloat(window.__hudPrompt.style.opacity||0)<0.05))start(P.cand);else took=false;
  if(took){e.preventDefault();e.stopImmediatePropagation();}},true);
const WAY={ArrowLeft:0,KeyA:0,ArrowDown:1,KeyS:1,ArrowUp:2,KeyW:2,ArrowRight:3,KeyD:3};addEventListener('keydown',e=>{if(P.mode!=='game'||!g.d.dir||WAY[e.code]===undefined||!live())return;if(!e.repeat&&g.ph==='play')g.d.step(WAY[e.code]);e.preventDefault();e.stopImmediatePropagation();},true);
addEventListener('keyup',e=>{if(e.code==='KeyX'&&P.mode==='game'){release();}},true);
/* a click is the same as X, once the mouse is ours (the first click of all only takes the mouse: main.js) */
addEventListener('mousedown',e=>{if(e.button===0&&P.mode==='game'&&document.pointerLockElement&&live())press();},true);
addEventListener('mouseup',e=>{if(e.button===0&&P.mode==='game'&&document.pointerLockElement)release(true);},true);

/* rides.js calls this every frame, before the camera */
export function updateCarnplay(dt){try{updateBigtop(dt,!!CARNI.on&&!S.indoor);}catch(e){if(!BT.err){BT.err=String(e&&e.stack||e);console.error('[bigtop]',BT.err);}}try{if(!CARNI.built&&!TRUCKSTOPS.length&&!CR.ride){if(P.mode)P.mode=null;return;}fxTick(dt);if(CARNI.k>0.02||FX.k>0)warm('fair');P.cool=Math.max(0,P.cool-dt);P.up=0;
    if(HEAD.on&&P.mode)headTick(dt);
    if(P.mode==='ride')rideTick(dt);else if(P.mode==='game')gameTick(dt);else if(P.mode==='food')foodTick(dt);
    else{if((P.scan-=dt)<=0){P.scan=0.12;P.cand=look();}const c=P.cand;if(c&&P.cool<=0&&(c.o.truck||c.o.free?free():can()))prompt(c.o.free?X+(LINE[c.o.id]||c.o.name):c.o.truck?X+'buy '+foodSay(c.o):X+(c.k==='ride'?'ride '+(LINE[c.o.id]||c.o.name):c.k==='food'?'eat '+foodSay(c.o):c.k==='luna'?'ask '+c.o.name:'play '+String(c.o.name).toLowerCase()).replace('eat lemonade','drink lemonade').replace('eat hot','drink hot'));}
    /* up on her hind legs at a counter (miko.js: dog.biped), down again after */
    if(!S.dreamOn&&(P.up||P.bip>0)){P.bip=damp(P.bip,P.up,P.up?6:8,dt);if(!P.up&&P.bip<0.01)P.bip=0;dog.biped=P.bip;}
    if(CARNI.on&&CARNI.ready){const q=CARNI.stalls;for(const s of q){if(s===g.s)continue;const d=Math.hypot(s.x-camera.position.x,s.z-camera.position.z);if(d>45)continue;if(s.id==='duck')ducks(s,dt);else if(s.id==='mole'&&CARNI.open>0.5)peek(s);if(s.freeT>0&&(s.freeT-=dt)<=0&&CARNI.reset)CARNI.reset(s);}}
    bitsTick(dt);prizeTick(dt);}catch(e){if(!P.err)console.warn('[carnplay]',e);P.err=String(e&&e.stack||e);if(P.mode==='ride')gate(true);else if(P.mode==='game')endGame(true);else if(P.mode==='food')foodEnd();}}
/* nobody playing: a mole looks out now and then */
function peek(s){const L=s.parts.mole;if(!L||s.freeT>0)return;const t=uTime.value||0;L.forEach((Pt,i)=>{const q=(t*0.21+i*0.37)%1,u=ss(0,0.06,q)*(1-ss(0.16,0.22,q)),p=rest(Pt);place(Pt,p.x,p.y+0.26*u,p.z,Math.sin(t*1.7+i)*0.6);});}

if(typeof window!=='undefined')window.__carnPlay={P,g,HEAD,GAMES,FX,look,press,release,board,play,eat,getOff,end:endGame,give:give_,model,BITS,
  go(id){const r=CARNI.rides.find(q=>q.id===id),s=CARNI.stalls.find(q=>q.id===id);if(r)board(r);else if(s&&s.kind==='food')eat(s);else if(s)play(s);return P.mode;},
  /* look straight at a point of the stall (its own frame) */
  aim(x,y,z){const s=g.s;if(!s)return;const c=new V3(...g.d.cam),l=new V3(...g.d.look).sub(c),v=new V3(x,y,z).sub(c),Y=q=>Math.atan2(-q.x,-q.z),Pp=q=>Math.atan2(q.y,Math.hypot(q.x,q.z));_lm.lookAt(c,new V3(...g.d.look),_up);v.applyQuaternion(new QT().setFromRotationMatrix(_lm).invert());HEAD.ty=HEAD.y=Y(v);HEAD.tp=HEAD.p=Pp(v);return [HEAD.y,HEAD.p];}};
