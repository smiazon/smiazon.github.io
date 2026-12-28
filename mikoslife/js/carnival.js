// ============================================================================
//  MIKO - the carnival on the circus quay, the ground of it (2026-12-24, the owner: "in the circus area, make it more dense and add alot more
//  life. like circus activities you can actually do. with many lights and make it like a carnival").
//  Quai Jacques-Cartier, round the big top that was there already: the arch, a midway of twelve stalls, six rides, the stage and the raised deck
//  at the tip of the quay. Everything here is invented, so all of it belongs to the Alive layer: S.noAlive takes it away while the game runs
//  (nothing drawn, nothing solid, no light), and ?carnival=0 in the address never builds it. With it off the quay is as it was before.
//
//  This file: the plan, the solids, the models on the graphics card, the rides' motion, the stalls' moving parts, day, night, closing time and
//  winter, and the people who belong to the ground (keepers, riders, the queue, the strollers). The bulbs are in carnlights.js.
//  Others build on it: carnplay.js (getting on, the games), carnshow.js (the band, the deck's people), carnsound.js. They read and write CARNI:
//    CARNI.on            the fair exists and is switched on            CARNI.ready   its models are in
//    CARNI.k             0..1, how far inside the fair the camera is, smooth over the ground
//    CARNI.open          0..1, open for business (0 from one in the morning until half past nine)
//    CARNI.beat          {t, bpm, phase 0..1, energy, bass}: written by carnsound.js (set beat.src=true to take it over), read by the bulbs. Until then it ticks at 120
//    CARNI.rides[]       {id, name, x, y, z, r, door:[x,z], state 'idle'|'load'|'run'|'stop', t, dur, w (how hard it is going, 0..1), seats, seatMatrix(i,out), call(i), leave()}
//                        seatMatrix gives a CAMERA matrix: the eyes of whoever sits in seat i, looking down its own -z along the seat, +y up
//                        call(i): Miko takes seat i, the ride starts within 4 s (its drawn rider makes room). leave(): the seat is free again
//    CARNI.stalls[]      {id, name, kind, x, y, z, yaw, stand:[x,z], aim:[{x,y,z,r,part,i}] in the stall's own frame (+z looks out over the counter), parts:{name:[P,...]}}
//                        P = {m: Matrix4 where it is now, in the stall's frame; rest: Matrix4 where it belongs; show: bool}. Write P.m, nothing else: it is on screen the same frame
//    CARNI.toWorld(o,x,y,z,out)   from an object's frame to the world (any ride, stall, CARNI.stage, CARNI.vip)
//    CARNI.stage, CARNI.vip       where the players, screens, the DJ, the bar, the sofas and the rail stand (in their own frames)
//    CARNI.crowd[]       places for people: {x, z, yaw, act, zone}
//  True sizes: the swings 11 m high and 14 m across the seats, the tower 26 m, the merry-go-round 12 m across.
// ============================================================================
import {THREE,PI,TAU,S,clamp,scene,camera,renderer,uTime,addObb,solidAt,addLight,TERR,VIBE,SKY_REFL} from './core.js';
import {Q} from './quality.js';
import {PADS,YARD,WAY,TENT} from './fairplan.js';
import {heightAt,GROUND_SNOW} from './world.js';
import {TOD} from './daytime.js';
import {twin,pbrMesh} from './pbr.js';
import {sheetUniforms,SHEET_GLSL} from './pjcsheet.js';
import {fairLight} from './fairkit.js';
import {buildCoaster,coasterTick} from './coaster.js';
import {buildMore,moreTick,RIDES4} from './fairmore.js';
import {PEN,penD,lineAt,slotS} from './ridepens.js';
import {buildBigtop} from './bigtop.js';
import {buildBulbs,lightsTick,FAIRLIT,LON,LBEAT,GBOX,GLOWT,GY,LIGHTS3,PART_GLSL,LIGHTU,PAT} from './carnlights.js';

const OFF=typeof location!=='undefined'&&/[?&]carnival=0\b/.test(location.search);
const FILE='assets/props/carnival',VER='?v=1',NEAR_LOAD=450;
const M4=THREE.Matrix4,V3=THREE.Vector3;

/* ---------------------------------------------------------------- the plan (metres, x east, z south; yaw: the way an object's front looks, 0 = south).
   Read by data/blender/carnival_*.py too, and copied to the site plan: keep it plain numbers. */
/*PLAN>*/
const PLAN={
  arch:{x:503.6,z:-297.5,yaw:-1.5708,w:12,h:7.6},
  rides:{
    swings:{name:'Chair swings',x:517,z:-323.5,yaw:0,r:10.8,h:11,door:[524.3,-313.1],seats:24,dur:46,load:13},
    carousel:{name:'Merry-go-round',x:538,z:-297.5,yaw:-1.5708,r:7.2,h:8.4,door:[540.55,-289.9],seats:18,dur:52,load:14},
    octopus:{name:'Octopus',x:560,z:-321.5,yaw:-1.5708,r:10,h:7.5,door:[548.8,-318.1],seats:16,dur:46,load:14},
    ship:{name:'Swinging ship',x:552,z:-272.4,yaw:0,r:11.6,h:10.6,door:[564.6,-275],seats:24,dur:48,load:13},
    tower:{name:'Drop tower',x:697.5,z:-331.2,yaw:3.702,r:4.6,h:26,door:[700.6,-336.57],seats:12,dur:52,load:12},
    roundup:{name:'Round-up',x:512,z:-271.4,yaw:-1.5708,r:8,h:12.5,door:[502.6,-274.3],seats:16,dur:44,load:14}},
  stalls:{
    cans:{name:'Can knock-down',kind:'game',x:509.2,z:-305.3,yaw:0,w:7,d:5.2},
    water:{name:'Water race',kind:'game',x:521,z:-305.1,yaw:0,w:9,d:4.8},
    darts:{name:'Balloon darts',kind:'game',x:530,z:-265.6,yaw:0,w:5.4,d:4.4},
    popcorn:{name:'Popcorn',kind:'food',x:508.6,z:-290.1,yaw:3.14159,w:4.2,d:3.6},
    basket:{name:'Basket shot',kind:'game',x:519.4,z:-289.7,yaw:3.14159,w:6.4,d:5},
    mole:{name:'Whack-a-mole',kind:'game',x:580.6,z:-271.8,yaw:-1.5708,w:5,d:3.6},
    churros:{name:'Churros',kind:'food',x:531.3,z:-314.2,yaw:1.5708,w:6.2,d:2.7},
    lemonade:{name:'Lemonade',kind:'food',x:545.4,z:-313.6,yaw:-1.5708,w:3.6,d:3.6},
    striker:{name:'High striker',kind:'game',x:554.4,z:-305,yaw:-0.95,w:2.6,d:3.4},
    duck:{name:'Duck pond',kind:'game',x:531.4,z:-280.6,yaw:2.9,w:5.4,d:5.4},
    floss:{name:'Candy floss',kind:'food',x:588,z:-265.4,yaw:0,w:3.8,d:3.8},
    rings:{name:'Ring toss',kind:'game',x:583,z:-283.6,yaw:3.14159,w:5.6,d:5.6}},
  stage:{x:760.3,z:-305.3,yaw:-1.765,w:14,d:9,floor:1.4,h:9.6},
  vip:{x:735,z:-333,yaw:0,w:16,d:8,floor:4.5}
};
/*<PLAN*/
Object.assign(PLAN.rides,RIDES4);/* (the four rides round the concert and the deck: fairmore.js) */

export const CARNI={on:!OFF,ready:false,k:0,open:0,beat:{t:0,bpm:120,phase:0,energy:0.35,bass:0,src:false},rides:[],stalls:[],stage:{},vip:{},crowd:[],err:null,plan:PLAN,ms:0,hide:false,force:null};
if(typeof window!=='undefined')window.__carni=CARNI;

// ---------------------------------------------------------------- frames and parts
/* every object is part 0 of itself (its place on the quay), its moving pieces follow. Part 0 of all is the quay itself: world metres round GO */
const GO=[650,0,-300];/* the models' numbers fit 32 m either way: what lies on the ground at large is kept round the object it belongs to */
const PARTS=[],OBJ={},LISTO=[];let PT=null,PD=null;
const MAXP=256;
function part(){const m=new M4();PARTS.push(m);m.i=PARTS.length-1;return m;}
part();
const frame=(x,y,z,yaw)=>new M4().makeRotationY(yaw).setPosition(x,y,z);
CARNI.toWorld=(o,x,y,z,out=new V3())=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return out.set(o.x+x*c+z*s,o.y+y,o.z-x*s+z*c);};
const W2=(o,x,z)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return [o.x+x*c+z*s,o.z-x*s+z*c];};
/* an object: id, plan entry, how many moving parts it has, how high and wide it is, how far off it is still drawn */
function object(id,p,names,r,h,o={}){const y=o.y!==undefined?o.y:heightAt(p.x,p.z);const e={id,x:p.x,y,z:p.z,yaw:p.yaw||0,r,h,near:o.near||[24,30],far:o.far||[95,115],max:o.max||900,on:true,p:[],R:[null,null,null]};
  e.base=part().copy(frame(e.x,y,e.z,e.yaw));e.p.push(e.base);for(const n of names){const m=part();m.copy(e.base);e.p.push(m);}
  e.c=new V3(e.x,y+h*0.45,e.z);OBJ[id]=e;LISTO.push(e);return e;}

// ---------------------------------------------------------------- solids: all of them are noted, so S.noAlive can lift them
const SOL=[];
function solid(o,x,z,hx,hz,top,bottom=-0.6,ry=0){const [a,b]=W2(o,x,z),A0=TERR.anchor;TERR.anchor=o.y;const c=addObb(a,b,hx,hz,(o.yaw||0)+ry,top,bottom);TERR.anchor=A0;SOL.push([c,c.top,c.bottom]);return c;}
let solOn=true;function solids(on){if(on===solOn)return;solOn=on;for(const [c,t,b] of SOL){c.top=on?t:-1e9;c.bottom=on?b:-1e9;}}
const ring=(o,r,hz,top,n=12,skip=null)=>{for(let i=0;i<n;i++){const a=i/n*TAU;if(skip&&skip(a))continue;solid(o,Math.sin(a)*r,Math.cos(a)*r,Math.tan(PI/n)*r+0.05,hz,top,-0.6,a);}};

// ---------------------------------------------------------------- the rides
const _a=new M4(),_b=new M4(),_c=new M4(),_v=new V3(),_w=new V3();
const RYPI=new M4().makeRotationY(PI);
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const G=9.81;
/* how hard a ride goes at second t of its run of d: up over a, down over b */
const env=(t,d,a,b)=>ss(0,a,t)*(1-ss(d-b,d,t));
function ride(id,moving,r,h,fn){const p=PLAN.rides[id],o=object(id,p,moving,r,h,{near:[26,34],far:[110,135],max:1100});
  const R=Object.assign(o,{name:p.name,door:p.door,seats:p.seats,dur:p.dur,loadT:p.load,state:'load',t:0,w:0,ph:0,miko:-1,calm:0,cyc:0,ride:true});
  R.t=(CARNI.rides.length*3.7)%p.load;
  R.seatMatrix=(i,out=new M4())=>fn.seat(R,i,out);
  R.call=i=>{R.miko=i;R.calling=true;if(R.state==='run'&&R.w>0.03){R.state='stop';R.t=0;}else{R.state='load';R.t=0;}return true;};
  R.leave=()=>{R.miko=-1;R.calling=false;};
  R.fn=fn;CARNI.rides.push(R);return R;}
function rideTick(R,dt){R.t+=dt;const open=CARNI.open>0.5,called=R.calling;
  if(R.state==='idle'){if(open||called){R.state='load';R.t=0;}}
  else if(R.state==='load'){const L=called?2.6:R.loadT*(1+R.calm*0.6);if(!open&&!called)R.state='idle';else if(R.t>L){R.state='run';R.t=0;R.calling=false;R.cyc++;}}
  else if(R.state==='run'){if(R.t>R.dur){R.state='stop';R.t=0;}}
  else if(R.state==='stop'){if(R.w<0.02&&R.t>(called?0.2:3)){R.state='load';R.t=0;}}
  const want=R.state==='run'?R.fn.run(R,R.t,R.dur):0;/* by day the rides turn at an easy pace, unless Miko is on one */
  const cap=R.miko>=0?1:1-0.45*R.calm;const tau=called&&R.state==='stop'?0.35:R.state==='run'?0.9:0.8;R.w+=(want*cap-R.w)*(1-Math.exp(-dt/tau));if(want===0&&R.w<0.004)R.w=0;R.fn.move(R,dt);}

/* seats in rings: the angle a seat stands at, and the way it is going */
/* (2026-12-27: rider() is given _c to write in, and the ship, the tower and the round-up built the seat in _c first: their people were sent half a kilometre off and the rides looked empty from near by. The seat is built in out now) */
const RIDES={
  swings:{N:24,PIV:5.85,L:5.25,
    at(i){return i<16?[7.0,i/16*TAU]:[5.45,(i-16+0.5)/8*TAU];},
    run:(R,t,d)=>env(t,d,9,9),
    move(R,dt){const w=R.w;R.ph+=dt*w*1.02;const up=ss(0.02,0.7,w)*2.0,ti=0.13*ss(0.45,1,w);R.tph=(R.tph||0)+dt*0.62*w;
      const rot=R.p[1];rot.copy(R.base).multiply(_a.makeTranslation(0,up,0)).multiply(_a.makeRotationY(R.tph)).multiply(_a.makeRotationX(ti)).multiply(_a.makeRotationY(-R.tph+R.ph));
      for(let i=0;i<24;i++){const [r,f]=this.at(i),om=w*1.02;let th=0;for(let k=0;k<4;k++)th=Math.atan(om*om*(r+this.L*Math.sin(th))/G);
        const sway=0.035*Math.sin(uTime.value*1.9+i*2.1)*(0.3+w);R.p[2+i].copy(rot).multiply(_a.makeTranslation(r*Math.sin(f),this.PIV,r*Math.cos(f))).multiply(_a.makeRotationY(f+PI/2)).multiply(_a.makeRotationZ(-th*1.02+sway*0.5)).multiply(_a.makeRotationX(-0.10*w+sway));}},
    seat(R,i,out){return out.copy(R.p[2+i]).multiply(_b.makeTranslation(0,-this.L+0.66,0.02)).multiply(RYPI);},
    rider(R,i,out){return out.copy(R.p[2+i]).multiply(_b.makeTranslation(0,-this.L+0.06,0.02));},clip:'sit'},
  carousel:{at(i){return i<10?[4.95,i/10*TAU]:[3.45,(i-10+0.5)/8*TAU];},
    run:(R,t,d)=>env(t,d,6,7),
    move(R,dt){R.ph+=dt*R.w*0.62;const rot=R.p[1].copy(R.base).multiply(_a.makeRotationY(R.ph));
      for(let i=0;i<18;i++){const [r,f]=this.at(i),b=0.17*Math.sin(R.ph*3.0*(i<10?1:1)+i*2.4);R.p[2+i].copy(rot).multiply(_a.makeTranslation(r*Math.sin(f),0.55+b*0.99+0.17,r*Math.cos(f))).multiply(_a.makeRotationY(f+PI/2));}},
    seat(R,i,out){return out.copy(R.p[2+i]).multiply(_b.makeTranslation(0.32,1.56,0.05)).multiply(RYPI);},
    rider(R,i,out){return out.copy(R.p[2+i]).multiply(_b.makeTranslation(0,0.93,-0.10));},clip:'sit'},
  tower:{run:(R,t,d)=>env(t,d,1,3),TOP:20.4,
    /* up slowly, a wait, the drop; three times. The height is a function of the run's clock, the speed follows */
    h(t,d){const c=(d-6)/3,k=Math.floor(t/c),q=t-k*c;if(k>2)return 0;const T=this.TOP*[1,0.82,0.94][k],up=c*0.56,wait=up+1.7;
      if(q<up)return T*ss(0,up,q);if(q<wait)return T+0.05*Math.sin(q*3);const f=q-wait,y=T-0.5*11.5*f*f,yb=2.2;const tb=Math.sqrt((T-yb)/5.75);if(f<tb)return y;const g=f-tb;return yb*Math.exp(-g*2.6)*Math.cos(g*2.2)+0.25*(1-Math.exp(-g*2.6))*Math.max(0,1-g*0.5);},
    move(R,dt){const want=R.state==='run'?Math.max(0,this.h(R.t,R.dur)):0;R.hh=R.hh||0;if(R.state==='run')R.hh=Math.abs(want-R.hh)>3?R.hh+Math.sign(want-R.hh)*9*dt:want;else R.hh=Math.max(0,R.hh-4.5*dt);R.vy=(R.hh-(R.h0||0))/Math.max(dt,1e-3);R.h0=R.hh;
      R.p[1].copy(R.base).multiply(_a.makeTranslation(0,R.hh,0));},
    q(i,y,out){const s=i/3|0,u=(i%3-1)*0.62;return out.makeRotationY(s*PI/2).multiply(_b.makeTranslation(u,y,1.36));},
    seat(R,i,out){return this.q(i,1.42,out).premultiply(R.p[1]).multiply(RYPI);},
    rider(R,i,out){return this.q(i,0.82,out).premultiply(R.p[1]);},clip:'sit'},
  roundup:{run:(R,t,d)=>env(t,d,7,8),
    move(R,dt){R.ph+=dt*R.w*2.1;R.tau=1.02*ss(0.55,1,R.w)*(R.state==='run'?1:ss(0.2,1,R.w));R.ti=(R.ti||0)+(R.tau-(R.ti||0))*(1-Math.exp(-dt/1.4));const t=R.ti;
      const e=0.0385+t*1.10;R.p[1].copy(R.base).multiply(_a.makeTranslation(0,1.05,-5.2)).multiply(_a.makeRotationX(-e));/* the lifting arm, 5.2 m, hinged at the back; the wheel sits on its end */
      R.p[2].copy(R.base).multiply(_a.makeTranslation(0,1.05+5.204*Math.sin(e),-5.2+5.204*Math.cos(e))).multiply(_a.makeRotationX(t)).multiply(_a.makeRotationY(R.ph));},
    q(i,y,out){return out.makeRotationY(i/16*TAU).multiply(_b.makeTranslation(0,y,4.72)).multiply(RYPI);},
    seat(R,i,out){return this.q(i,1.30,out).premultiply(R.p[2]).multiply(RYPI);},
    rider(R,i,out){return this.q(i,0.22,out).premultiply(R.p[2]);},clip:'up'},
  octopus:{run:(R,t,d)=>env(t,d,8,8),LEN:6.5,
    move(R,dt){R.ph+=dt*R.w*0.95;R.ph2=(R.ph2||0)+dt*R.w*1.9;const hub=R.p[1].copy(R.base).multiply(_a.makeRotationY(R.ph));
      for(let i=0;i<8;i++){const f=i/8*TAU,k=ss(0.05,0.6,R.w),e=0.03+k*(0.36+0.36*Math.sin(R.ph2+f*2.0)),z=0.95+this.LEN*Math.cos(e),y=2.55+this.LEN*Math.sin(e);
        R.p[2+i].copy(hub).multiply(_a.makeRotationY(f)).multiply(_a.makeTranslation(0,2.55,0.95)).multiply(_a.makeRotationX(-e));
        const sp=R.ph*2.3*(i%2?1:-1)+0.7*Math.sin(R.ph2*1.3+i)*k;R.p[10+i].copy(hub).multiply(_a.makeRotationY(f)).multiply(_a.makeTranslation(0,y-1.55,z)).multiply(_a.makeRotationY(sp*k));}},
    seat(R,i,out){return out.copy(R.p[10+(i>>1)]).multiply(_b.makeTranslation(i%2?0.27:-0.27,1.18,-0.12)).multiply(RYPI);},
    rider(R,i,out){return out.copy(R.p[10+(i>>1)]).multiply(_b.makeTranslation(i%2?0.27:-0.27,0.56,-0.16));},clip:'sit'}/* (2026-12-27: they stood on the bench, the bar at their shins: seated now, here and in the ship) */,
  ship:{run:(R,t,d)=>env(t,d,14,13),PIV:9.4,ARM:7.6,
    move(R,dt){R.ph+=dt*Math.sqrt(G/this.ARM)*(1-0.10*R.w*R.w);R.an=1.12*R.w*Math.sin(R.ph);R.p[1].copy(R.base).multiply(_a.makeTranslation(0,this.PIV,0)).multiply(_a.makeRotationZ(R.an));},
    q(i,y,out){const s=i<12?1:-1,row=(i%12)>>2,j=i%4,x=s*(1.25+row*1.15);return out.makeTranslation(x,-this.ARM+0.10+row*row*0.09+y,(j-1.5)*0.52).multiply(_b.makeRotationY(-s*PI/2));},
    seat(R,i,out){return this.q(i,1.10,out).premultiply(R.p[1]).multiply(RYPI);},
    rider(R,i,out){return this.q(i,0.50,out).premultiply(R.p[1]);},clip:'sit'}
};

// ---------------------------------------------------------------- the stalls and their moving parts
const mt=(x,y,z,ry=0,rx=0,rz=0)=>new M4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
const PARTDEF={
  /* three pyramids of six on their shelf, three balls on the counter */
  cans:{can:(()=>{const L=[];for(let p=0;p<3;p++)for(const [r,n] of [[0,3],[1,2],[2,1]])for(let i=0;i<n;i++)L.push(mt((p-1)*1.75+(i-(n-1)/2)*0.17,1.12+r*0.212,-1.55,p*1.3+i));return L;})(),ball:[0,1,2].map(i=>mt(-0.28+i*0.28,1.09,2.36))},
  water:{runner:Array.from({length:8},(_,i)=>mt(-3.5+i,1.55,-1.62)),gun:Array.from({length:8},(_,i)=>mt(-3.5+i,1.16,2.02))},
  darts:{balloon:(()=>{const L=[];for(let r=0;r<4;r++)for(let i=0;i<7;i++)L.push(mt((i-3)*0.56+(r%2?0.14:-0.14),1.35+r*0.47,-1.62,(i*7+r*3)%6));return L;})(),dart:[0,1,2].map(i=>mt(-0.2+i*0.2,1.08,1.95))},
  basket:{ball:[0,1,2].map(i=>mt(-0.45+i*0.45,1.02,2.2)),net:[mt(0,2.72,-1.55)]},
  mole:{mole:Array.from({length:9},(_,i)=>mt((i%3-1)*0.62,0.78,0.72-(i/3|0)*0.52)),mallet:[mt(1.35,1.12,1.32,0.4)]},
  striker:{puck:[mt(0,0.62,-0.55)],bell:[mt(0,5.32,-0.52)],mallet:[mt(1.05,0.9,0.75,0.3)]},
  duck:{duck:Array.from({length:12},(_,i)=>{const a=i/12*TAU;return mt(Math.sin(a)*1.62,0.74,Math.cos(a)*1.62,a+PI/2);}),rod:[mt(1.0,1.02,2.3,0.3)]},
  rings:{ring:[0,1,2].map(i=>mt(-0.25+i*0.25,1.06,2.5))}};
const AIM={
  cans:P=>[0,1,2].map(i=>({x:(i-1)*1.75,y:1.3,z:-1.55,r:0.32,part:'can',i:i*6,n:6})),
  water:P=>Array.from({length:8},(_,i)=>({x:-3.5+i,y:1.42,z:-1.45,r:0.12,part:'runner',i,n:1})),
  darts:P=>P.balloon.map((p,i)=>({x:p.rest.elements[12],y:p.rest.elements[13],z:-1.62,r:0.16,part:'balloon',i,n:1})),
  basket:P=>[{x:0,y:3.05,z:-1.32,r:0.23,part:'net',i:0,n:1}],
  mole:P=>P.mole.map((p,i)=>({x:p.rest.elements[12],y:1.12,z:p.rest.elements[14],r:0.2,part:'mole',i,n:1,up:0.34})),
  striker:P=>[{x:0,y:0.42,z:0.62,r:0.22,part:'puck',i:0,n:1,top:5.1}],
  duck:P=>P.duck.map((p,i)=>({x:p.rest.elements[12],y:0.86,z:p.rest.elements[14],r:0.16,part:'duck',i,n:1})),
  rings:P=>{const L=[];for(let j=0;j<5;j++)for(let i=0;i<5;i++)L.push({x:(i-2)*0.34,y:0.98,z:(j-2)*0.34,r:0.045,part:null,i:j*5+i,n:1});return L;}};
const STANDZ={cans:3.35,water:3.55,darts:3.0,basket:3.2,mole:2.35,striker:1.75,duck:3.35,rings:3.4,popcorn:2.7,churros:2.25,lemonade:2.7,floss:2.75};
function stall(id){const p=PLAN.stalls[id],D=PARTDEF[id]||{},names=[];for(const k in D)for(let i=0;i<D[k].length;i++)names.push(k+i);names.push('shutter');
  const o=object('s_'+id,p,names,Math.hypot(p.w,p.d)/2+0.6,id==='striker'?6:4.4,{near:[20,26],far:[70,85],max:520});
  const s=Object.assign(o,{sid:id,name:p.name,kind:p.kind,w:p.w,d:p.d,stall:true,parts:{},shut:0,used:0});let q=1;for(const k in D){s.parts[k]=D[k].map(r=>({m:r.clone(),rest:r,show:true,part:o.p[q++]}));}
  s.shutter=o.p[q];s.stand=W2(o,0,STANDZ[id]||p.d/2+0.9);s.aim=AIM[id]?AIM[id](s.parts):[];CARNI.stalls.push(Object.defineProperty(s,'id',{value:id,writable:true,enumerable:true}));return s;}
/* put a stall's pieces back where they belong (a game calls it when it starts, the ground when nobody has played for a while) */
CARNI.reset=s=>{for(const k in s.parts)for(const P of s.parts[k]){P.m.copy(P.rest);P.show=true;}};
const ZERO=new M4().makeScale(0,0,0);ZERO.elements[15]=0;/* (a part whose last number is 0 is not drawn, nor are its bulbs) */
function stallTick(s,dt){for(const k in s.parts)for(const P of s.parts[k]){if(P.show)P.part.multiplyMatrices(s.base,P.m);else P.part.copy(ZERO);}
  if(s.shut<0.02)s.shutter.copy(ZERO);else s.shutter.copy(s.base).multiply(_a.makeTranslation(0,2.62,0)).multiply(_b.makeScale(1,s.shut,1)).multiply(_a.makeTranslation(0,-2.62,0));}/* (it rolls down from under the eaves) */

// ---------------------------------------------------------------- the stage and the deck: where people and things stand, in their own frames (+z to the crowd; the deck's +z looks south)
function stageSpec(){const p=PLAN.stage,o=object('stage',p,[],13,p.h,{near:[30,40],far:[120,150],max:1100});Object.assign(CARNI.stage,{x:o.x,y:o.y,z:o.z,yaw:o.yaw,w:p.w,d:p.d,floor:p.floor,top:p.h,
    spots:{singer:[0,2.4],guitar:[-3.2,1.6],bass:[3.2,1.6],keys:[4.7,-0.9],drums:[0,-1.8]},drumRiser:{x:0,z:-1.9,w:3.4,d:2.6,h:0.35},
    screens:[{id:'back',x:0,y:5.1,z:-4.05,w:8.8,h:4.6,yaw:0},{id:'left',x:-9.4,y:4.6,z:0.9,w:3.0,h:4.6,yaw:0.10},{id:'right',x:9.4,y:4.6,z:0.9,w:3.0,h:4.6,yaw:-0.10}],
    truss:{front:[-6.7,6.7,8.55,4.0],mid:[-6.7,6.7,8.55,0],back:[-6.7,6.7,8.55,-3.9]},speakers:[[-8.0,3.6],[8.0,3.6]],
    crowd:{x0:-9.5,x1:9.5,z0:7.4,z1:24,n:140},pit:{z:6.7},desk:{x:0,z:26.5}});return o;}
function vipSpec(){const p=PLAN.vip,o=object('vip',p,[],14,8.2,{near:[28,36],far:[115,140],max:1000});Object.assign(CARNI.vip,{x:o.x,y:o.y,z:o.z,yaw:o.yaw,w:p.w,d:p.d,floor:p.floor,
    dj:{x:6.55,z:-0.2,yaw:-PI/2,table:{x:5.7,z:-0.2,w:3.0,h:1.02}},bar:{x:-0.8,z:-2.05,w:6.2,h:1.08,yaw:0,bottles:{z:-3.55,y:1.0},stools:[-3.2,-1.9,-0.6,0.7,1.8].map(x=>[x,-1.25])},bartender:{x:-0.8,z:-2.8,yaw:0},
    sofas:[{x:-6.7,z:2.1,yaw:PI/2,w:2.6,seat:0.42},{x:-4.2,z:3.25,yaw:PI,w:2.6,seat:0.42},{x:3.3,z:3.25,yaw:PI,w:2.4,seat:0.42}],tables:[[-4.7,1.5,0.38],[3.3,1.9,0.38],[0,3.1,1.06]],rail:{z:3.75,y:1.05,x0:-2.4,x1:1.8},
    bowl:[-2.3,2.5],floorAt:[2.4,0.6,2.2],door:W2(o,-9,6.0),ramp:W2(o,-9.4,-7.2),top:W2(o,-7.2,-1.9)});return o;}

// ---------------------------------------------------------------- everything solid, while the town is being built (world.js, buildPierDetail)
const posts=(o,L,r,top)=>{for(const [x,z] of L)solid(o,x,z,r,r,top);};
export function buildCarnival(){if(OFF||CARNI.built)return;CARNI.built=true;PARTS[0].makeTranslation(GO[0],GO[1],GO[2]);
  const arch=object('arch',PLAN.arch,[],7,7.6,{far:[95,115],max:900});for(const s of [-1,1])solid(arch,s*5.35,0,0.75,0.75,6.2);
  const Sw=ride('swings',Array.from({length:25},(_,i)=>'s'+i),11,11,RIDES.swings);ring(Sw,2.0,0.5,3.4,8);solid(Sw,0,0,1.8,1.8,8);ring(Sw,10.7,0.06,1.05,28,a=>Math.abs(Math.atan2(Math.sin(a-0.61),Math.cos(a-0.61)))<0.14);
  const Ca=ride('carousel',Array.from({length:19},(_,i)=>'h'+i),7.4,8.4,RIDES.carousel);Ca.discs=[solid(Ca,0,0,6.1,2.5,0.42),solid(Ca,0,0,2.5,6.1,0.42),solid(Ca,0,0,4.6,4.6,0.42)];solid(Ca,0,0,1.5,1.5,6);ring(Ca,6.75,0.4,0.2,16);
  const Oc=ride('octopus',Array.from({length:17},(_,i)=>'a'+i),10.4,7.5,RIDES.octopus);solid(Oc,0,0,1.7,1.7,4);ring(Oc,10.1,0.06,1.05,26,a=>Math.abs(Math.atan2(Math.sin(a-0.30),Math.cos(a-0.30)))<0.15);
  const Sh=ride('ship',['ship'],12,10.6,RIDES.ship);for(const x of [-3.6,3.6])for(const z of [-2.3,2.3])solid(Sh,x,z,0.35,0.35,8);solid(Sh,0,0,4.7,1.5,1.9);for(const s of [-1,1])solid(Sh,0,s*3.5,s>0?11.4:11.4,0.06,1.05);solid(Sh,-11.5,0,0.06,3.5,1.05);solid(Sh,11.5,1.2,0.06,2.3,1.05);/* (open at its north corner: the way in) */
  const To=ride('tower',['car'],5,27,RIDES.tower);solid(To,0,0,1.0,1.0,26);ring(To,4.5,0.06,1.05,16,a=>Math.abs(Math.atan2(Math.sin(a+1.08),Math.cos(a+1.08)))<0.25);
  const Ro=ride('roundup',['arm','wheel'],8.6,12.5,RIDES.roundup);solid(Ro,0,-0.2,4.3,4.3,0.85);solid(Ro,0,-5.6,2.2,1.2,2.2);ring(Ro,7.9,0.06,1.05,22,a=>Math.abs(Math.atan2(Math.sin(a+0.30),Math.cos(a+0.30)))<0.18);
  for(const id in PLAN.stalls){const s=stall(id),p=PLAN.stalls[id];const w=p.w/2,d=p.d/2;
    if(id==='striker'){solid(s,0,-0.55,0.55,0.4,5.6);solid(s,0,0.62,0.42,0.42,0.42);}
    else if(id==='duck'){ring(s,2.45,0.32,0.95,12);solid(s,0,0,0.5,0.5,3.4);}
    else if(id==='rings'){for(const q of [0,1,2,3])solid(s,Math.sin(q*PI/2)*2.5,Math.cos(q*PI/2)*2.5,2.7,0.28,1.04,-0.6,q*PI/2);solid(s,0,0,1.2,1.2,1.1);}
    else if(id==='mole'){solid(s,0,0.2,1.25,1.0,1.0);solid(s,0,-1.5,2.4,0.25,3);}
    else{solid(s,0,0,w-0.25,d-0.25,id==='churros'?2.7:3.2);}}
  const St=stageSpec();{const w=7,d=4.5,f=PLAN.stage.floor;solid(St,0,0,w,d,f);for(const x of [-6.8,6.8])for(const z of [-4.1,4.1])solid(St,x,z,0.24,0.24,9.4);for(const s of [-1,1]){solid(St,s*8.0,3.4,0.8,0.8,7.2);solid(St,s*9.4,0.7,1.7,0.4,7);}
    for(let i=0;i<6;i++)solid(St,-7.0-0.15-i*0.3,-3.4,0.15,0.7,f-(i+1)*0.2);solid(St,0,6.75,8.4,0.08,1.15);solid(St,0,26.5,1.7,1.1,1.1);}
  const Vi=vipSpec();{const F=4.5;solid(Vi,0,0,8,4,F,F-0.25);solid(Vi,-9,-3.1,1,3.1,F,F-0.25);posts(Vi,[[-7.7,3.7],[-2.6,3.7],[2.6,3.7],[7.7,3.7],[-7.7,-3.7],[-2.6,-3.7],[2.6,-3.7],[7.7,-3.7],[-9.8,-6.0],[-9.8,-0.2]],0.14,F-0.3);
    for(let i=0;i<19;i++)solid(Vi,-9,5.22-0.145-i*0.29+0.29,1.0,0.147,(i+1)*F/19,-0.6);/* the stairs, up toward the north */
    for(let i=0;i<30;i++){const x=-8+0.25+i*0.5,h=(i+0.5)/30*2.25;solid(Vi,x,-7.2,0.26,1.0,h,-0.6);solid(Vi,x,-5.05,0.26,1.02,F-(i+0.5)/30*2.25,F-(i+0.5)/30*2.25-0.3);}/* the ramp: east along the river side to the turn, back west to the landing */
    solid(Vi,8,-6.1,1.0,2.1,2.25,-0.6);
    const R=(x,z,hx,hz,y)=>solid(Vi,x,z,hx,hz,y+1.05,y-0.1);R(0,4.02,8,0.05,F);R(8.02,0,0.05,4,F);R(0,-4.02,8,0.05,F);R(-8.02,2.05,0.05,1.95,F);R(-10.02,-3.1,0.05,3.1,F);R(-9,-6.22,1,0.05,F);R(9.02,-6.1,0.05,2.1,2.25);R(8,-3.98,1,0.05,2.25);
    for(let i=0;i<15;i++){const x=-7.5+i,h=(i+0.5)/15*2.25;R(x,-8.24,0.5,0.05,h);R(x,-6.12,0.5,0.05,F-h);}R(8,-8.24,1,0.05,2.25);
    const Q_=(x,z,hx,hz,h)=>solid(Vi,x,z,hx,hz,F+h,F-0.1);Q_(5.7,-0.2,0.45,1.5,1.02);Q_(-0.8,-2.05,3.1,0.32,1.08);Q_(-0.8,-3.7,3.1,0.22,1.1);for(const s of CARNI.vip.sofas)solid(Vi,s.x,s.z,s.w/2,0.42,F+0.45,F-0.1,s.yaw);}
  /* six real lights: the arch, two over the midway, the big top's side, the stage, the deck. Everything else that glows is bulbs and paint */
  const L=(x,y,z,c,i,r)=>{const A0=TERR.anchor;TERR.anchor=0.5;const l=addLight(x,y,z,c,i,r);TERR.anchor=A0;l.i0=i;l.i=0;CARNI.lamps.push(l);return l;};CARNI.lamps=[];
  L(534,6.2,-297.5,0xffb060,10,20);L(549,6.4,-297.5,0xffa04a,13,26);L(570,7.2,-289,0xff9a5a,13,28);L(588,7,-305,0xff6a8a,11,28);L(749,8,-303,0xb070ff,13,30);L(735,8.2,-333,0xff70b0,10,18);
  try{buildCoaster({CARNI,heightAt,solidAt,sol:(x,z,hx,hz,top,ry=0)=>solid({x,y:heightAt(x,z),z,yaw:ry},0,0,hx,hz,top)});}catch(e){CARNI.err=String(e&&e.stack||e);console.warn('[coaster]',e);}
  try{buildMore({CARNI,PLAN,WAY,sdWay,lawnAt,TENTS,heightAt,solidAt,sol:(x,z,hx,hz,top,ry=0)=>solid({x,y:heightAt(x,z),z,yaw:ry},0,0,hx,hz,top)});}catch(e){CARNI.err=String(e&&e.stack||e);console.warn('[fairmore]',e);}
  try{buildBigtop({heightAt,sol:(x,z,hx,hz,top,ry=0)=>solid({x,y:heightAt(x,z),z,yaw:ry},0,0,hx,hz,top),light:(x,y,z,c,i,r)=>{const A0=TERR.anchor;TERR.anchor=0;const l=addLight(x,y,z,c,i,r);TERR.anchor=A0;return l;}});}catch(e){CARNI.err=String(e&&e.stack||e);console.warn('[bigtop]',e);}
  GY.value=0.5;places();for(const [id,x,z,r] of [['dress1',516,-297.5,15]]/* (the other five were posts and strings along the old ways: the coaster ran through them. fairmore.js lights the new ways) */)object(id,{x,z,yaw:0},[],r,6,{near:[24,30],far:[80,95],max:420});
  if(PARTS.length>MAXP)console.warn('[carnival] too many parts',PARTS.length);
  PD=new Float32Array(5*4*MAXP);PT=new THREE.DataTexture(PD,5,MAXP,THREE.RGBAFormat,THREE.FloatType);PT.minFilter=PT.magFilter=THREE.NearestFilter;PT.needsUpdate=true;
  hook();}

// ---------------------------------------------------------------- the material: one for every model of the fair
const U={uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z,tPic:{value:null},uShow:{value:new THREE.Vector4(1,0,0,0)},uSnow:{value:0},uAlb:{value:new THREE.Vector2(1.60,0.80)},uLitK:{value:new THREE.Vector4(1.15,1.0,1.0,0)},tGlow:GLOWT,uGb:GBOX,uGy:GY,uTime,uLon:LON,uLbeat:LBEAT,tPart:LIGHTU.tPart};
CARNI.U=U;
/* what a corner carries: place (mm) and which version of its object it is; facing; colour and how far it is lit by itself; the light its bulbs throw on it (baked);
   what it is made of, rough and metal, flags, part; place on the detail sheet (mm) or in the picture (1/16384) */
const F_SUM=1,F_WIN=2,F_WAVE=4,F_CLOTH=8,F_NOSNOW=16,F_RIDER=32;
const CELL_NONE=200,CELL_PIC=201,CELL_LAMP=203,CELL_GLASS=204;
function material(){const m=new THREE.MeshLambertMaterial({vertexColors:false,side:THREE.DoubleSide});m.name='carnival';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sheetUniforms(sh);
    sh.vertexShader=`attribute vec4 cc,cl,cd;attribute vec2 cu;attribute float cv;uniform float uTime,uSnow;uniform vec4 uShow;varying vec4 vCc,vCd;varying vec3 vCl,vCw,vCx;varying vec2 vCu;`+PART_GLSL+sh.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      int pI=int(cd.w+0.5),pF=int(cd.z+0.5);mat4 pM=partM(pI);vec4 pX=texelFetch(tPart,ivec2(4,pI),0);vec3 pP=position*0.001;float pHide=pM[3].w<0.5?1.0:0.0;pM[3].w=1.0;
      if(((pF&1)!=0&&uShow.x<0.5)||((pF&2)!=0&&uShow.y<0.5)||((pF&32)!=0&&pX.w<0.5))pHide=1.0;
      if((pF&4)!=0){float w=uTime*2.1+pP.x*2.3+pP.z*3.1;pP+=objectNormal*(sin(w)*0.6+sin(w*2.3+1.0)*0.4)*0.022;}
      objectNormal=mat3(pM)*objectNormal;
      /* two versions share the change between them: more than 0, this one is leaving; less, it is coming in */
      float pV=pX.x-cv;vCx.x=pV>0.0?pV:(pV<0.0?-1.0-pV-0.0001:0.0);if(abs(pV)>=1.0)pHide=1.0;vCx.y=pX.y;vCx.z=(pF&16)!=0?0.0:smoothstep(0.35,0.85,normalize(objectNormal).y)*uSnow;
      vCc=cc;vCl=cl.rgb*cl.rgb;vCd=cd;vCu=cd.x>200.5&&cd.x<201.5?cu*(1.0/16384.0):cu*0.001;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n      transformed=pHide>0.5?vec3(0.0,-900.0,0.0):(pM*vec4(pP,1.0)).xyz;vCw=transformed;');
    let f=SHEET_GLSL+`uniform sampler2D tPic,tGlow;uniform vec3 uSkyH,uSkyZ;uniform vec2 uAlb;uniform vec4 uLon,uGb,uLitK,uLbeat;uniform float uGy,uTime;varying vec4 vCc,vCd;varying vec3 vCl,vCw,vCx;varying vec2 vCu;\n`+sh.fragmentShader;
    f=f.replace('#include <color_fragment>',`float pDi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));if(vCx.x>0.0?pDi<vCx.x:(vCx.x<0.0&&pDi>=-vCx.x))discard;
      int pC=int(vCd.x+0.5),pFl=int(vCd.z+0.5);vec3 pA=vCc.rgb,pE=vec3(0.0);vec2 pK=vec2(0.0);float pRo=floor(vCd.y/16.0+0.01)/15.0,pMe=mod(vCd.y+0.01,16.0)/15.0,pG=0.0;
      if(pC<200){vec4 d=pjcD(pC,vCu);float lum=clamp(max(pA.r,max(pA.g,pA.b))*1.8,0.25,1.0);pA=mix(pA,pjcC2(pC)*lum,d.a*0.6)*mix(1.0,d.b*2.0,0.8);pK=(d.rg-0.5)*0.5;}
      else if(pC==201)pA*=texture2D(tPic,vCu).rgb;
      else if(pC==204){pG=1.0;pA*=0.35;}
      vec3 pR=pA;pA=mix(pow(max(pA,vec3(0.0)),vec3(uAlb.x))*uAlb.y,vec3(0.86,0.89,0.94),vCx.z*0.94);diffuseColor.rgb=pA;`);
    f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      {vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vCu),s1=dFdy(vCu);float dt=s0.x*s1.y-s1.x*s0.y;if(abs(dt)>1e-14){vec3 T=normalize((q0*s1.y-q1*s0.y)/dt),Bt=normalize((q1*s0.x-q0*s1.x)/dt);normal=normalize(normal+(T*pK.x+Bt*pK.y)*(1.0-smoothstep(25.0,60.0,length(vViewPosition))));}}`);
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=max(pRo,0.05);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=pMe*0.8;');
    f=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(pC==201)gl_FragColor.a=4096.0;');/* (a painted sign keeps its colours in every look: core.js SGA) */
    f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float on=uLon.x*(1.0-uLon.y),night=1.0-uLon.z*0.75;vec3 v=normalize(vViewPosition);
      if(pG>0.0){float c=clamp(abs(dot(normal,v)),0.0,1.0),fr=0.05+0.95*pow(1.0-c,5.0);float up=(vec4(reflect(-v,normal),0.0)*viewMatrix).y;pE+=(up>0.0?mix(uSkyH,uSkyZ,smoothstep(0.0,0.7,up)):uSkyH*0.4)*(fr*0.9+0.08);}
      vec3 pB=mix(pA,pR,0.35);
      /* what the bulbs near it throw on it (baked), and what comes up from the lit floor, which moves as the strings do */
      pE+=pB*vCl*(uLitK.x*2.7*on*night*(1.0+0.10*uLbeat.z));
      vec2 gu=(vCw.xz+(vec4(normal,0.0)*viewMatrix).xz*0.7-uGb.xy)/uGb.zw;float gh=max(vCw.y-uGy,0.0);pE+=pB*texture2D(tGlow,gu).rgb*(uLitK.y*1.5*exp(-gh*0.42)*(0.55+0.45*clamp(1.0-(vec4(normal,0.0)*viewMatrix).y,0.0,1.0)))*night;
      /* (a white board with thirty bulbs round it is bright, not blinding: what is lit from outside bends over before it burns out) */pE/=1.0+0.75*max(pE.r,max(pE.g,pE.b));
      /* lit by itself: panels, tubes, the sheets of a tent with lamps under them */
      pE+=pow(pR,vec3(1.35))*(vCc.a*uLitK.z*1.7*on*vCx.y*(0.12+0.88*night));
      totalEmissiveRadiance+=pE;}`);
    sh.fragmentShader=f;};
  m.customProgramCacheKey=()=>'carnival1';return m;}

// ---------------------------------------------------------------- one draw for a list of ranges (as core.js's pools do)
let CUR=null;const EXT=renderer.getContext().getExtension('WEBGL_multi_draw');let wrapped=false;
function wrapGL(){if(wrapped)return;wrapped=true;const gl=renderer.getContext(),de=gl.drawElements.bind(gl);
  gl.drawElements=function(m,c,t,o){const P=CUR;if(P){CUR=null;if(!P.n)return;if(EXT&&P.n>1)EXT.multiDrawElementsWEBGL(m,P.cnt,0,t,P.off,0,P.n);else for(let i=0;i<P.n;i++)de(m,P.cnt[i],t,P.off[i]);return;}return de(m,c,t,o);};}
const L_={off:new Int32Array(160),cnt:new Int32Array(160),n:0,tri:0};
const _f=new THREE.Frustum(),_pm=new M4(),_s=new THREE.Sphere();let MESH=null;
function pick(r,s,cam){const L=L_;L.n=0;_pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_f.setFromProjectionMatrix(_pm);const e=cam.matrixWorld.elements,cx=e[12],cy=e[13],cz=e[14],fk=cam.isPerspectiveCamera?1.732/cam.projectionMatrix.elements[5]:9;let tri=0,ch=false;
  for(const o of LISTO){if(!o.on||!o.R[0]&&!o.R[1])continue;_s.center.copy(o.c);_s.radius=o.r+o.h*0.5;const d=Math.max(0,Math.hypot(o.c.x-cx,(o.c.y-cy)*0.8,o.c.z-cz)-o.r*0.6);if(d>o.max||!_f.intersectsSphere(_s))continue;
    const q=d*fk;let l=clamp((q-o.near[0])/(o.near[1]-o.near[0]),0,1)+clamp((q-o.far[0])/(o.far[1]-o.far[0]),0,1);if(!o.R[2])l=Math.min(l,1);if(!o.R[1])l=0;if(!o.R[0])l=Math.max(l,1);if(CARNI.lod!==undefined)l=CARNI.lod;
    if(l!==o.l){o.l=l;for(const p of o.p)PD[p.i*20+16]=l;ch=true;}
    const a=Math.floor(l),b=l>a?a+1:a;for(let k=a;k<=b;k++){const R=o.R[k];if(!R)continue;L.off[L.n]=R[0]*4;L.cnt[L.n++]=R[1];tri+=R[1];}}
  if(ch)PT.needsUpdate=true;MESH.geometry.setDrawRange(0,tri||3);L.tri=tri/3;CUR=L;}
/* (the texture that carries the parts is sent before the draw: three only looks at it when the material binds, so a change made here arrives with this very draw) */

// ---------------------------------------------------------------- a growing heap of corners, filled a little at a time
class Heap_{constructor(){this.P=[];this.N=[];this.C=[];this.L=[];this.D=[];this.U=[];this.V=[];this.I=[];this.nv=0;this.ni=0;}
  put(q){for(const [a,b] of [['P',q.p],['N',q.n],['C',q.c],['L',q.l],['D',q.d],['U',q.u],['V',q.v],['I',q.i]])this[a].push(b);this.nv+=q.n.length/4;this.ni+=q.i.length;}
  *geometry(){const cat=function*(L,T){let n=0;for(const a of L)n+=a.length;const o=new T(n);n=0;for(const a of L){o.set(a,n);n+=a.length;yield;}L.length=0;return o;};const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(yield* cat(this.P,Int16Array),4));g.setAttribute('normal',new THREE.BufferAttribute(yield* cat(this.N,Int8Array),4,true));g.setAttribute('cc',new THREE.BufferAttribute(yield* cat(this.C,Uint8Array),4,true));
    g.setAttribute('cl',new THREE.BufferAttribute(yield* cat(this.L,Uint8Array),4,true));g.setAttribute('cd',new THREE.BufferAttribute(yield* cat(this.D,Uint8Array),4));g.setAttribute('cu',new THREE.BufferAttribute(yield* cat(this.U,Int16Array),2));g.setAttribute('cv',new THREE.BufferAttribute(yield* cat(this.V,Uint8Array),1));
    g.setIndex(new THREE.BufferAttribute(yield* cat(this.I,Uint32Array),1));return g;}}

/* plain stand-in shapes, drawn from the plan: they are there until the models are in, and if the file can't be had */
class Kit{constructor(o,lod=0){this.o=o;this.lod=lod;this.p=[];this.n=[];this.c=[];this.l=[];this.d=[];this.u=[];this.v=[];this.i=[];}
  quad(P,a,b,c,d,n,col,self=0,cell=200){const s=this.n.length/4;for(const q of [a,b,c,d]){this.p.push(q[0]*1000,q[1]*1000,q[2]*1000,0);this.n.push(n[0]*127,n[1]*127,n[2]*127,0);this.c.push(col>>16&255,col>>8&255,col&255,self*255);this.l.push(110,80,50,0);this.d.push(cell,0xa0,0,this.o.p[P].i);this.u.push((q[0]+q[2])*1000%32000,q[1]*1000);this.v.push(this.lod);}this.i.push(s,s+1,s+2,s,s+2,s+3);}
  box(P,x,y,z,sx,sy,sz,col,self=0){const a=sx/2,b=sy/2,c=sz/2;const q=(X,Y,Z)=>[x+X*a,y+Y*b,z+Z*c];this.quad(P,q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1),[0,0,1],col,self);this.quad(P,q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1),[0,0,-1],col,self);
    this.quad(P,q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1),[1,0,0],col,self);this.quad(P,q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1),[-1,0,0],col,self);this.quad(P,q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1),[0,1,0],col,self);}
  cone(P,x,y,z,r0,r1,h,n,cols,self=0){for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,m=(a+b)/2,k=(r0-r1)/Math.hypot(h,r0-r1);this.quad(P,[x+Math.sin(a)*r0,y,z+Math.cos(a)*r0],[x+Math.sin(b)*r0,y,z+Math.cos(b)*r0],[x+Math.sin(b)*r1,y+h,z+Math.cos(b)*r1],[x+Math.sin(a)*r1,y+h,z+Math.cos(a)*r1],[Math.sin(m)*Math.sqrt(1-k*k),k,Math.cos(m)*Math.sqrt(1-k*k)],cols[i%cols.length],self);}}
  done(){return {p:new Int16Array(this.p),n:new Int8Array(this.n),c:new Uint8Array(this.c),l:new Uint8Array(this.l),d:new Uint8Array(this.d),u:new Int16Array(this.u),v:new Uint8Array(this.v),i:new Uint32Array(this.i)};}}
const STANDIN={
  arch(k){for(const s of [-1,1])k.box(0,s*5.35,3,0,1.3,6,1.3,0xc8283c);k.box(0,0,6.6,0,12,1.6,0.7,0xf4c040,0.3);},
  swings(k){k.cone(0,0,0,0,2.4,2.0,1.0,12,[0xc8283c,0xf4e6c8]);k.cone(0,0,1,0,0.9,0.8,4.8,12,[0xf4e6c8,0x2a6ac0]);k.cone(1,0,5.8,0,7.4,6.9,0.9,16,[0xe03a4a,0xf4d070],0.4);k.cone(1,0,6.7,0,6.9,0.3,2.0,16,[0xe03a4a,0xf4f0e0]);for(let i=0;i<24;i++){for(const s of [-0.24,0.24])k.box(2+i,s,-2.6,0,0.02,5.2,0.02,0xc0c4c8);k.box(2+i,0,-5.25,0,0.5,0.06,0.42,[0x2a7ae0,0xe03a8a,0xf0b020][i%3]);k.box(2+i,0,-4.98,-0.2,0.5,0.5,0.05,0xe8e8ea);}},
  carousel(k){k.cone(1,0,0.4,0,6.1,6.1,0.12,24,[0x9a5a30]);k.cone(1,0,0.52,0,6.1,0.5,0.01,24,[0xb87a48]);k.cone(1,0,0.5,0,1.3,1.3,4.3,16,[0xf0e0c0,0xd8a040],0.3);k.cone(0,0,0,0,7.0,6.4,0.4,24,[0x7a3040]);k.cone(1,0,4.7,0,6.5,6.3,0.8,24,[0xe85a7a,0xf8ecd0],0.35);k.cone(1,0,5.5,0,6.3,0.2,2.6,24,[0xe85a7a,0xf8ecd0]);for(let i=0;i<18;i++){k.box(2+i,0,0.75,0,0.3,0.42,1.1,[0xf4f0ea,0x8a5a3a,0x3a3030,0xe8b0c0][i%4]);k.box(2+i,0,1.2,0.55,0.2,0.6,0.3,[0xf4f0ea,0x8a5a3a,0x3a3030,0xe8b0c0][i%4]);k.box(2+i,0,2,0,0.05,4.2,0.05,0xf0c040);}},
  octopus(k){k.cone(0,0,0,0,2.2,1.4,1.4,12,[0x3a2a6a,0x6a3ab0]);k.cone(1,0,1.4,0,1.2,1.0,1.8,12,[0x8a4ae0,0x30c0b0],0.4);for(let i=0;i<8;i++){k.box(2+i,0,0,3.25,0.22,0.3,6.5,0x30c0b0,0.3);k.box(10+i,0,0.35,0,1.15,0.7,1.0,[0xe0407a,0xf0a020][i%2]);k.box(10+i,0,0.9,-0.45,1.15,0.7,0.12,0xf4f0ea);}},
  ship(k){for(const s of [-1,1])for(const t of [-1,1])for(let i=0;i<6;i++)k.box(0,t*(3.9-i*0.68),0.8+i*1.6,s*2.3,0.36,1.7,0.3,0x2a4a9a);k.box(0,0,9.4,0,0.5,0.5,5,0xf0c040);k.box(1,0,-7.6,0,6.4,0.5,2.3,0x8a3a20);for(const s of [-1,1]){k.box(1,s*4.1,-6.9,0,2.2,0.6,1.9,0xa04a28);k.box(1,s*5.4,-6.0,0,0.8,1.8,0.8,0xf0c040);k.box(1,s*1.8,-3.6,0,0.14,7.6,0.14,0xd8d8da);}},
  tower(k){k.box(0,0,13,0,1.1,26,1.1,0x18a8c8,0.25);k.cone(0,0,0,0,3.2,2.6,0.4,12,[0x1a3a5a]);k.cone(0,0,26,0,1.4,0.2,1.2,8,[0xf0f4f8,0x18a8c8],0.4);for(let s=0;s<4;s++){const c=Math.cos(s*PI/2),q=Math.sin(s*PI/2);k.box(1,q*1.3,1.2,c*1.3,c?2.2:0.4,1.6,c?0.4:2.2,0xf4f4f6);}},
  roundup(k){k.box(0,0,0.45,0,8,0.8,8,0x3a2a4a);k.box(1,0,0.2,3,0.8,0.5,6.5,0x5a5a62);k.cone(2,0,0,0,5.4,5.4,0.15,16,[0xf0a020,0xe03a5a]);k.cone(2,0,0.15,0,5.4,5.5,2.1,16,[0xf0a020,0x8a3ab0],0.3);k.cone(2,0,0.1,0,5.3,0.4,0.01,16,[0x4a3a5a]);},
  stage(k){k.box(0,0,0.7,0,14,1.4,9,0x17181c);for(const x of [-6.8,6.8])for(const z of [-4.1,4.1])k.box(0,x,5,z,0.4,9.4,0.4,0xb8bcc2);k.box(0,0,9.3,0,14.6,0.5,9.6,0x202228);k.box(0,0,5.1,-4.2,9,4.8,0.15,0x0c0d10);for(const s of [-1,1]){k.box(0,s*8,4,3.4,1.2,6,1.0,0x101114);k.box(0,s*9.4,4.6,0.7,3.2,4.8,0.2,0x0c0d10);}k.box(0,0,0.55,6.75,16.8,1.1,0.1,0x8a8e94);k.box(0,0,0.55,26.5,3.4,1.1,2.2,0x202228);},
  vip(k){k.box(0,0,4.37,0,16,0.25,8,0x6a4a34);k.box(0,-9,4.37,-3.1,2,0.25,6.2,0x6a4a34);for(const [x,z] of [[-7.7,3.7],[-2.6,3.7],[2.6,3.7],[7.7,3.7],[-7.7,-3.7],[-2.6,-3.7],[2.6,-3.7],[7.7,-3.7],[-9.8,-6],[-9.8,-0.2]])k.box(0,x,2.1,z,0.24,4.2,0.24,0x2a2a30);for(let i=0;i<19;i++)k.box(0,-9,(i+0.5)*4.5/19,5.36-i*0.29,2,4.5/19,0.3,0x3a3a42);
    for(let i=0;i<15;i++){k.box(0,-7.5+i,(i+0.5)/15*2.25-0.1,-7.2,1,0.2,2,0x4a4a52);k.box(0,-7.5+i,4.4-(i+0.5)/15*2.25,-5.05,1,0.2,2,0x4a4a52);}k.box(0,8,2.15,-6.1,2,0.2,4.2,0x4a4a52);k.box(0,0,5.05,4,16,1.05,0.06,0xa0c8d8);k.box(0,8,5.05,0,0.06,1.05,8,0xa0c8d8);k.box(0,0,5.05,-4,16,1.05,0.06,0xa0c8d8);k.box(0,5.7,5.0,-0.2,0.8,1.0,3,0x18181c,0.2);k.box(0,-0.8,5.04,-2.05,6.2,1.08,0.6,0xe05a9a,0.3);k.box(0,-0.8,5.05,-3.7,6.2,1.1,0.4,0x2a1a2a);for(const s of CARNI.vip.sofas)k.box(0,s.x,4.75,s.z,s.yaw%PI?0.85:s.w,0.5,s.yaw%PI?s.w:0.85,0xf0e6ea);},
  dress(){}};
const SC={cans:[0xe03a3a,0xf8f0e0],water:[0x1a8ae0,0xf0e040],darts:[0x7a3ac0,0xf0a0d0],popcorn:[0xe02a2a,0xffffff],basket:[0xf07a1a,0x2a3a8a],mole:[0x3aa04a,0xf0d040],churros:[0xc8702a,0xf4dca0],lemonade:[0xf8e040,0x4ab04a],striker:[0xe03a3a,0xf0c040],duck:[0x30b8c8,0xf8f0e0],floss:[0xf8a0c8,0xa0d8f8],rings:[0x1a9a8a,0xf4e8c0]};
function standStall(k,s){const [a,b]=SC[s.sid],w=s.w/2,d=s.d/2;
  if(s.sid==='striker'){k.box(0,0,2.8,-0.6,0.7,5.4,0.25,a);k.box(0,0,0.2,0.62,0.8,0.4,0.8,b);}
  else if(s.sid==='duck'){k.cone(0,0,0,0,2.6,2.4,0.7,16,[a,b]);k.cone(0,0,0.68,0,2.0,0.3,0.01,16,[0x2a90c0]);k.box(0,0,1.8,0,0.2,3.4,0.2,b);k.cone(0,0,3.2,0,2.9,0.1,1.2,16,[a,b],0.2);}
  else{k.box(0,0,0.5,d-0.45,s.w-0.2,1.0,0.5,a);if(s.sid!=='rings')k.box(0,0,1.5,-d+0.15,s.w-0.2,3,0.14,b);for(const x of [-1,1])for(const z of [-1,1])k.box(0,x*(w-0.12),1.5,z*(d-0.12),0.12,3,0.12,b);
    const n=8;for(let i=0;i<n;i++)k.box(0,-w+(i+0.5)*s.w/n,3.1,0,s.w/n,0.12,s.d+0.5,i%2?a:b,0.15);}
  let q=1;for(const n in s.parts)for(const P of s.parts[n]){const c=[a,b,0xf4f4f4][q%3];if(n==='can')k.box(q,0,0.1,0,0.14,0.2,0.14,c);else if(n==='mole')k.box(q,0,0.16,0,0.3,0.34,0.3,0x8a5a3a);else if(n==='puck'||n==='bell')k.box(q,0,0,0,0.3,0.12,0.3,0xf0c040);else k.box(q,0,0.06,0,0.14,0.14,0.14,c);q++;}
  k.box(q,0,1.8,d-0.2,s.w-0.3,1.6,0.04,a);}
const STB=[];/* the stand-in's bulbs: a string round every eave */
function* standin(F){const H=new Heap_(),real=F?yield* putReal(H,F):null;for(const o of LISTO){if(real&&real.has(o))continue;const k=new Kit(o);if(o.stall)standStall(k,o);else if(STANDIN[o.id])STANDIN[o.id](k);if(!k.i.length)continue;const q=k.done();for(let i=0;i<q.i.length;i++)q.i[i]+=H.nv;o.R[0]=[H.ni,q.i.length];o.R[1]=o.R[2]=null;H.put(q);yield;}
  let str=0;const L=STB,line=(o,P,a,b,c,pat,size=0.07,step=0.28)=>{const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/step));for(let i=0;i<=n;i++){const t=i/n;L.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,Array.isArray(c)?c[i%c.length]:c,o.p[P].i,pat,str%250,i,size]);}str++;};
  const circ=(o,P,y,r,n,c,pat,size=0.07)=>{for(let i=0;i<n;i++){const a=i/n*TAU;L.push([Math.sin(a)*r,y,Math.cos(a)*r,Array.isArray(c)?c[i%c.length]:c,o.p[P].i,pat,str%250,i,size]);}str++;};
  for(const s of CARNI.stalls){const w=s.w/2,d=s.d/2+0.25,c=[0xffb04a,SC[s.sid][0]];if(s.sid==='duck')circ(s,0,3.2,2.9,60,c,PAT.chase);else if(s.sid==='striker')line(s,0,[0.36,0.6,-0.4],[0.36,5.4,-0.4],0xffb04a,PAT.chase);else for(const [a,b] of [[[-w,3.05,d],[w,3.05,d]],[[-w,3.05,-d],[w,3.05,-d]],[[-w,3.05,-d],[-w,3.05,d]],[[w,3.05,-d],[w,3.05,d]]])line(s,0,a,b,c,[PAT.chase,PAT.sparkle,PAT.wave,PAT.alt][str%4]);}
  const A=OBJ.arch;for(const y of [5.85,7.35])line(A,0,[-6,y,0.4],[6,y,0.4],0xffb04a,PAT.chase,0.09);for(const s of [-1,1])line(A,0,[s*4.6,0.4,0.7],[s*4.6,5.8,0.7],0xffb04a,PAT.chase,0.09);
  circ(OBJ.swings,1,5.9,7.45,120,[0xff3040,0xff40a0,0xffb040],PAT.wave,0.08);circ(OBJ.swings,1,6.7,6.95,110,0xffc060,PAT.chase,0.08);circ(OBJ.carousel,1,4.8,6.55,120,0xffc870,PAT.sparkle,0.08);circ(OBJ.carousel,1,5.5,6.4,110,[0xffa0c0,0xffe0a0],PAT.breathe,0.08);
  for(let i=0;i<8;i++)line(OBJ.octopus,2+i,[0,0.2,0.3],[0,0.2,6.4],[0xff4030,0xffffff],PAT.wave,0.09);for(const s of [-1,1])for(const t of [-1,1])line(OBJ.tower,0,[s*0.6,0.5,t*0.6],[s*0.6,26,t*0.6],0x30e0ff,PAT.wave,0.10,0.35);
  circ(OBJ.roundup,2,2.3,5.55,100,[0xffa020,0xff40a0,0x60a0ff],PAT.chase,0.09);for(const s of [-1,1])for(const t of [-1,1])line(OBJ.ship,0,[t*4,0.3,s*2.5],[0,9.4,s*2.5],0x4080ff,PAT.chase,0.08);line(OBJ.ship,1,[-5.4,-6.4,1.1],[5.4,-6.4,1.1],0xffb040,PAT.chase,0.08);
  line(OBJ.stage,0,[-7.2,9.1,4.9],[7.2,9.1,4.9],0xff50c0,PAT.beat,0.1);line(OBJ.vip,0,[-8,5.6,4],[8,5.6,4],0xff80c0,PAT.breathe,0.08);yield;if(real){const own=new Set();for(const o of real)for(const q of o.p)own.add(q.i);const keep=L.filter(b=>!own.has(b[4]));L.length=0;L.push(...keep,...realBulbs(F));}
  return H;}

// ---------------------------------------------------------------- the floor: dark tarmac laid over the quay's paving, worn paint, the light of the bulbs on it, their shine in it
/* where the tarmac lies: a soft-edged patch that leaves the quay's walks, its edges and the big top's own ground alone */
/* (YARD, the way's points and the tents: fairplan.js) */
/* (2026-12-24, the owner: "make the terrain of the circus dinamic and makes sense with the layout"): the ground follows the fair. A brick walk along every way people
   take, round plazas under the rides and tents, and what is left between them is lawn that swells into low banks, highest where it is widest.
   sdWay: metres to the walk's edge (less than 0 on it); sdPad: to the nearest plaza, stall, tent or deck; lawnAt: metres inside a lawn (more than 0 on it) */
const TENTS=PADS;
const segD=(x,z,a,b)=>{const ux=b[0]-a[0],uz=b[1]-a[1],t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(ux*ux+uz*uz||1),0,1);return Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t);};
const boxD=(x,z,o,w,d)=>{const c=Math.cos(o.yaw||0),s=Math.sin(o.yaw||0),dx=x-o.x,dz=z-o.z,u=Math.abs(dx*c-dz*s)-w/2,v=Math.abs(dx*s+dz*c)-d/2;return Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0);};
function sdWay(x,z){let d=1e9;for(const e of WAY.e){const [a,b]=e.split(' '),A=WAY.p[a],B=WAY.p[b];if(A&&B)d=Math.min(d,segD(x,z,A,B)-(/^[abcd]$/.test(a)&&/^[abcd]$/.test(b)?4.6:2.7));}return d;}
function sdPad(x,z){let d=penD(x,z)-0.35;const P=PLAN;for(const id in P.rides){const r=P.rides[id];d=Math.min(d,id==='ship'?boxD(x,z,r,25,9.4):Math.hypot(x-r.x,z-r.z)-r.r-(id==='carousel'?4.4:1.7));const q=r.door;d=Math.min(d,Math.hypot(x-q[0],z-q[1])-2.4);}
  for(const id in P.stalls){const s=P.stalls[id];d=Math.min(d,boxD(x,z,s,s.w+1.2,s.d+1.2),boxD(x,z,{x:s.x+Math.sin(s.yaw)*(s.d/2+1.6),z:s.z+Math.cos(s.yaw)*(s.d/2+1.6),yaw:s.yaw},s.w+1,3.2));}
  for(const [a,b,r] of TENTS)d=Math.min(d,Math.hypot(x-a,z-b)-r);const S_=P.stage,at=k=>({x:S_.x+Math.sin(S_.yaw)*k,z:S_.z+Math.cos(S_.yaw)*k,yaw:S_.yaw});
  return Math.min(d,boxD(x,z,S_,23,12),boxD(x,z,at(16),22,24),boxD(x,z,at(26.5),6,5),boxD(x,z,P.vip,19,11),boxD(x,z,{x:734,z:-339.8},22,5.4),boxD(x,z,{x:562,z:-339.5},46,8),boxD(x,z,{x:526,z:-297.5},14,14),boxD(x,z,{x:714.8,z:-325},7,8),boxD(x,z,{x:715.5,z:-288.5},4,4),boxD(x,z,{x:585,z:-296.6},7,12),boxD(x,z,{x:606.6,z:-303},9.5,29),boxD(x,z,{x:740,z:-322.4},30,11));}
function sdYard(x,z){let s=false,d=1e9;for(let i=0,j=YARD.length-1;i<YARD.length;j=i++){const a=YARD[i],b=YARD[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])s=!s;d=Math.min(d,segD(x,z,a,b));}return s?d:-d;}
let LAWN=null;/* the lawns on a half metre grid, the small scraps paved over */
function lawns(){if(LAWN)return LAWN;const B=GBOX.value,w=Math.round(B.z*2),h=Math.round(B.w*2),L=new Float32Array(w*h),Wy=new Float32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=B.x+(i+0.5)/2,z=B.y+(j+0.5)/2,y=sdYard(x,z);if(y<-6){L[j*w+i]=-4;Wy[j*w+i]=4;continue;}const a=sdWay(x,z);Wy[j*w+i]=a;L[j*w+i]=Math.min(y-2.6,a,sdPad(x,z));}
  const id=new Int32Array(w*h),st=[];let n=0,kept=0;for(let k=0;k<w*h;k++){if(L[k]<=0||id[k])continue;n++;const C=[k];id[k]=n;for(let q=0;q<C.length;q++){const c=C[q],i=c%w;for(const e of [i>0?c-1:-1,i<w-1?c+1:-1,c-w,c+w])if(e>=0&&e<w*h&&L[e]>0&&!id[e]){id[e]=n;C.push(e);}}
    let m=0;for(const c of C)m=Math.max(m,L[c]);if(C.length/4<22||m<1.3){for(const c of C)L[c]=-0.6-L[c];}else kept++;}
  CARNI.lawns=kept;return LAWN={w,h,L,Wy};}
function lawnAt(x,z){const G=lawns(),B=GBOX.value,u=clamp((x-B.x)*2-0.5,0,G.w-1.001),v=clamp((z-B.y)*2-0.5,0,G.h-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*G.w+i;return (G.L[k]*(1-f)+G.L[k+1]*f)*(1-g)+(G.L[k+G.w]*(1-f)+G.L[k+G.w+1]*f)*g;}
/* the town's own ground, before anything is set on it (world.js, after the quays are planned) */
export function carnGround({MASK,M,KIND,COB,SF,mi,ELEV,EX0,EZ0,EW,EH}){if(OFF)return;try{const B=GBOX.value;let n=0;for(let z=Math.floor(B.y);z<B.y+B.w;z++)for(let x=Math.floor(B.x);x<B.x+B.z;x++){
    const k=mi(x+0.5,z+0.5);if(k>=0&&lawnAt(x+0.5,z+0.5)>-0.55&&(MASK[k]===M.WALK||MASK[k]===M.FREE||MASK[k]===M.RES)){MASK[k]=M.PARK;KIND[k]=7;COB[k]=SF.GRASS;n++;}
    const d=lawnAt(x,z);if(d>0.5&&ELEV){const a=Math.round(x-EX0),b=Math.round(z-EZ0);if(a>=0&&b>=0&&a<EW&&b<EH)ELEV[b*EW+a]+=Math.round(16*(1-Math.exp(-(d-0.5)/3.0)));}}
  CARNI.lawn=n;}catch(e){console.warn('[carnival] ground',e);}}
function groundMap(){const G=lawns(),d=new Uint8Array(G.w*G.h*4);for(let k=0;k<G.w*G.h;k++){d[k*4]=clamp(127.5+G.L[k]*31.8,0,255);d[k*4+1]=clamp(127.5+G.Wy[k]*31.8,0,255);d[k*4+3]=255;}const t=new THREE.DataTexture(d,G.w,G.h);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
function floorMask(){const W=Q.low?1024:2048,H=Math.round(W*GBOX.value.w/GBOX.value.z),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),B=GBOX.value,k=W/B.z,X=a=>(a-B.x)*k,Y=a=>(a-B.y)*k;
  /* red: how much tarmac; green: the shade under things (1 = none); blue: worn paint */
  x.fillStyle='rgb(0,255,0)';x.fillRect(0,0,W,H);
  x.globalCompositeOperation='source-over';x.filter=`blur(${0.7*k}px)`;x.fillStyle='rgb(255,255,0)';x.beginPath();YARD.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.fill();
  x.filter='none';x.globalCompositeOperation='lighter';x.strokeStyle='rgb(0,0,150)';x.fillStyle='rgb(0,0,120)';x.lineWidth=0.12*k;
  const circ=(a,b,r,f)=>{x.beginPath();x.arc(X(a),Y(b),r*k,0,TAU);f?x.fill():x.stroke();};
  for(const id in PLAN.rides){const p=PLAN.rides[id];if(id!=='ship'&&id!=='tower')circ(p.x,p.z,p.r+0.5);/* yellow keep-out rings (the way to each gate is its waiting line now: ridelines.js) */}
  /* a big star on the plaza's west side and stripes at the arch */
  x.save();x.translate(X(556.4),Y(-297.5));x.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU,r=(i%2?0.7:1.7)*k;i?x.lineTo(Math.sin(a)*r,-Math.cos(a)*r):x.moveTo(Math.sin(a)*r,-Math.cos(a)*r);}x.fill();x.restore();for(let i=0;i<9;i++)x.fillRect(X(533+i*0),Y(-301.4+i*0.92),1.6*k,0.4*k);
  x.globalCompositeOperation='multiply';
  const blob=(fn,r,a)=>{x.filter=`blur(${r*k}px)`;const v=Math.round(255*(1-a));x.fillStyle=`rgb(255,${v},255)`;fn();};
  const rect=(o,w,d,g)=>()=>{x.save();x.translate(X(o.x),Y(o.z));x.rotate(-(o.yaw||0));x.fillRect(-(w/2+g)*k,-(d/2+g)*k,(w+2*g)*k,(d+2*g)*k);x.restore();};
  const disc=(o,r)=>()=>{x.beginPath();x.arc(X(o.x),Y(o.z),r*k,0,TAU);x.fill();};
  for(const id in PLAN.stalls){const s=PLAN.stalls[id];if(id==='duck'){blob(disc(s,2.8),0.9,0.35);blob(disc(s,2.5),0.25,0.55);}else{blob(rect(s,s.w,s.d,0.5),0.9,0.35);blob(rect(s,s.w,s.d,0),0.25,0.6);}}
  for(const [id,r] of [['swings',2.4],['carousel',7.1],['octopus',2.3],['tower',3.2],['roundup',5.4]]){blob(disc(PLAN.rides[id],r+0.8),1.1,0.4);blob(disc(PLAN.rides[id],r),0.3,0.5);}blob(rect(PLAN.rides.ship,11,5.4,0),0.8,0.45);
  blob(rect(PLAN.stage,14.4,9.4,0.6),1.2,0.5);blob(rect(PLAN.stage,14,9,0),0.3,0.7);const V=PLAN.vip;blob(rect(V,16,8,0),1.6,0.55);blob(rect({x:V.x,z:V.z-7.2,yaw:0},16,2,0),0.4,0.6);blob(rect({x:V.x-9,z:V.z+2.6,yaw:0},2,5.4,0),0.4,0.6);
  for(const s of [-1,1])blob(rect({x:PLAN.arch.x,z:PLAN.arch.z+s*5.35},1.5,1.5,0.1),0.3,0.6);
  for(const [a,b,r] of Object.values(TENT))blob(disc({x:a,z:b},r+0.3),0.8,0.5);
  x.filter='none';const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.flipY=false;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;}
let FLOOR=null;
function* floor(){const B=GBOX.value,nx=Math.round(B.z),nz=Math.round(B.w),p=new Float32Array((nx+1)*(nz+1)*3),n=new Float32Array((nx+1)*(nz+1)*3),ix=[];const ok=new Uint8Array((nx+1)*(nz+1));
  const inY=(x,z,g)=>{let s=false;for(let i=0,j=YARD.length-1;i<YARD.length;j=i++){const [a,b]=YARD[i],[c,d]=YARD[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)s=!s;const L=(c-a)**2+(d-b)**2,t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/L,0,1);if(Math.hypot(x-a-(c-a)*t,z-b-(d-b)*t)<g)return true;}return s;};
  for(let j=0;j<=nz;j++){for(let i=0;i<=nx;i++){const k=j*(nx+1)+i,x=B.x+i/nx*B.z,z=B.y+j/nz*B.w;const y=heightAt(x,z);ok[k]=y>-1.2&&inY(x,z,5)?1:0;p[k*3]=x;p[k*3+1]=ok[k]?y+0.024:0;p[k*3+2]=z;n[k*3+1]=1;}if(j%6===5)yield;}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;if(ok[a]&&ok[b]&&ok[c]&&ok[d])ix.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setIndex(ix);yield;const mask=floorMask();yield;
  const m=new THREE.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});m.name='carnival_floor';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tMask:{value:mask},tGr:{value:groundMap()},tGlow:GLOWT,uGb:GBOX,uLon:LON,uSnow:U.uSnow});sheetUniforms(sh);
    sh.vertexShader='varying vec3 vFw;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFw=position;');
    sh.fragmentShader=SHEET_GLSL+'uniform sampler2D tMask,tGlow,tGr;uniform vec4 uGb,uLon;uniform float uSnow;varying vec3 vFw;vec3 fM;float fA,fS;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`{vec2 u=(vFw.xz-uGb.xy)/uGb.zw;fM=texture2D(tMask,u).rgb;vec4 a=pjcD(10,vFw.xz*0.9),b=pjcD(0,vFw.xz*0.13+0.37),c=pjcD(2,vFw.zx*0.037);float d=length(vFw-cameraPosition);
        float grain=mix(1.0,a.b*2.0,0.55*(1.0-smoothstep(14.0,50.0,d)));float patch_=0.80+0.45*b.b+0.22*c.b;/* laid at different times, patched, trodden */
        vec2 gr=(texture2D(tGr,u).rg-0.5)*8.02;float aa=clamp(fwidth(gr.x),0.02,0.5),ab=clamp(fwidth(gr.y),0.02,0.5),fine=1.0-smoothstep(10.0,34.0,d);
        /* a walk of brick laid in running bond, plazas of pale setts, an edging stone where the lawn begins */
        vec2 q=vFw.xz/vec2(0.44,0.22);q.x+=0.5*mod(floor(q.y),2.0);vec2 qi=floor(q),qf=fract(q),w=fwidth(q)+0.03;float j1=smoothstep(0.0,w.x+0.03,min(qf.x,1.0-qf.x))*smoothstep(0.0,w.y+0.05,min(qf.y,1.0-qf.y)),r1=fract(sin(dot(qi,vec2(12.9898,78.233)))*43758.5453);
        vec2 e=vFw.xz/0.62;vec2 ei=floor(e),ef=fract(e),ew=fwidth(e)+0.02;float j2=smoothstep(0.0,ew.x+0.02,min(ef.x,1.0-ef.x))*smoothstep(0.0,ew.y+0.02,min(ef.y,1.0-ef.y)),r2=fract(sin(dot(ei,vec2(39.346,11.135)))*24634.6345);
        vec3 brk=mix(vec3(0.23,0.105,0.070),vec3(0.33,0.155,0.095),mix(0.5,r1,fine))*mix(1.0,0.55+0.45*j1,fine),set_=mix(vec3(0.30,0.255,0.205),vec3(0.40,0.345,0.275),mix(0.5,r2,fine))*mix(1.0,0.62+0.38*j2,fine);
        float way=1.0-smoothstep(-ab,ab,gr.y);vec3 tar=mix(set_,brk,way);tar=mix(tar,vec3(0.46,0.42,0.36),(smoothstep(-0.34-ab,-0.34+ab,gr.y)-smoothstep(-ab,ab,gr.y))*0.9);
        tar=mix(tar,vec3(0.42,0.40,0.37),smoothstep(-0.30-aa,-0.30+aa,gr.x));tar*=mix(1.0,grain,0.6)*(0.55+0.45*patch_);float lawn=smoothstep(-aa,aa,gr.x);float wear=smoothstep(0.42,0.62,b.b*0.6+a.b*0.4);vec3 paint=mix(vec3(0.62,0.46,0.12),vec3(0.55,0.52,0.48),step(558.0,vFw.x)*0.0);tar=mix(tar,paint*0.75,fM.b*wear*0.75);
        /* the concert's floor (2026-12-25): a sunburst painted out of the stage, pink to violet to blue, with two rings, worn like the rest and stopping at the lawns and the brick walk */
        {vec2 bd=vFw.xz-vec2(${PLAN.stage.x.toFixed(3)},${PLAN.stage.z.toFixed(3)});float bs=${Math.sin(PLAN.stage.yaw).toFixed(5)},bc=${Math.cos(PLAN.stage.yaw).toFixed(5)};vec2 bl=vec2(bd.x*bc-bd.y*bs,bd.x*bs+bd.y*bc+4.0);
        if(bl.y>8.0){float br=length(bl),ba=atan(bl.x,bl.y),px=max(length(fwidth(vFw.xz)),0.02),bf=abs(fract(ba/0.2778)-0.5)*0.2778*br,ray=smoothstep(-px,px,bf-0.0694*br),bk=clamp((br-9.0)/22.0,0.0,1.0);
        vec3 bcol=bk<0.5?mix(vec3(0.50,0.045,0.150),vec3(0.165,0.055,0.40),bk*2.0):mix(vec3(0.165,0.055,0.40),vec3(0.030,0.16,0.36),bk*2.0-1.0);
        float edge=smoothstep(9.2,9.5,br)*(1.0-smoothstep(31.0,31.4,br))*(1.0-way)*(1.0-smoothstep(-0.55-aa,-0.55+aa,gr.x)),r1_=1.0-smoothstep(0.17-px,0.17+px,abs(br-15.5)),r2_=1.0-smoothstep(0.17-px,0.17+px,abs(br-23.5)),r3_=1.0-smoothstep(0.17-px,0.17+px,abs(br-31.0)),wr=0.70+0.30*wear;
        bcol*=mix(1.0,0.70+0.30*j2,fine)*(0.75+0.25*patch_);tar=mix(tar,bcol,ray*edge*wr*0.92);tar=mix(tar,vec3(0.62,0.36,0.06),r1_*edge*wr);tar=mix(tar,vec3(0.58,0.50,0.38),max(r2_,r3_)*edge*wr);}}
        tar=mix(tar,vec3(0.80,0.83,0.88),uSnow*0.62*smoothstep(0.30,0.55,c.b+0.15));fS=fM.r*0.985*(1.0-lawn);fA=fM.g;diffuseColor.rgb=tar*mix(0.25,1.0,fA);diffuseColor.a=1.0;}`)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>\n{vec2 q=(pjcD(10,vFw.xz*0.9).rg-0.5)*0.35*(1.0-smoothstep(8.0,30.0,length(vViewPosition)));normal=normalize(normal+(viewMatrix*vec4(q.x,0.0,q.y,0.0)).xyz);}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(0.78,0.28,uLon.w);')
      .replace('#include <fog_fragment>',`#include <fog_fragment>
        {vec2 u=(vFw.xz-uGb.xy)/uGb.zw;vec3 gl=texture2D(tGlow,u).rgb;gl=gl/(1.0+0.16*dot(gl,vec3(0.4)));float cov=mix(0.55,1.0,fS);
        /* on the paving outside the yard the light is laid on top; inside it warms the tarmac, and a low sun of bulbs makes it shine a little */
        vec3 li=gl*(mix(vec3(0.24),diffuseColor.rgb*2.6+0.030,fS))*(1.0-0.80*uLon.z)*mix(0.35,1.0,fA);
        gl_FragColor=vec4((gl_FragColor.rgb+li)*fS+li*(1.0-fS),fS+(1.0-fS)*(1.0-fA)*0.8);}`);};
  m.customProgramCacheKey=()=>'carnfloor2';if(!Q.low)twin(m,{rough:0.75,metal:0,env:0.5});
  FLOOR=new THREE.Mesh(g,m);FLOOR.name='carnival_floor';FLOOR.renderOrder=1;FLOOR.matrixAutoUpdate=false;FLOOR.frustumCulled=false;FLOOR.userData={noTiny:true,noOcc:true,noSun:true};FLOOR.raycast=()=>{};FLOOR.receiveShadow=true;FLOOR.visible=false;scene.add(FLOOR);pbrMesh(FLOOR);}

// ---------------------------------------------------------------- places for people
/* the ways of the fair, as a net of points and the ways between them; strollers walk it, a little to the side of the line each */
CARNI.way=WAY;CARNI.wayAt=sdWay;
function places(){const C=CARNI.crowd,add=(x,z,yaw,act,zone)=>C.push({x,z,yaw,act,zone});const face=(x,z,a,b)=>Math.atan2(a-x,b-z);
  for(const s of CARNI.stalls){const n=s.sid==='water'?5:s.sid==='striker'?4:s.kind==='food'?3:3;for(let i=0;i<n;i++){const u=(i-(n-1)/2)*(s.sid==='water'?1.5:1.15)+(i%2?0.3:-0.2),v=(STANDZ[s.sid]||2.6)+0.35+(i%3)*0.75;/* (the middle is left to Miko) */if(Math.abs(u)<0.55&&v<3.9&&s.sid!=='water'){const [x,z]=W2(s,1.5,v+0.4);add(x,z,face(x,z,s.x,s.z),'look',s.sid);continue;}const [x,z]=W2(s,u,v);add(x,z,face(x,z,s.x,s.z),['look','talk','point','idle','clap'][(i+n)%5],s.sid);}}
  for(const R of CARNI.rides){const [dx,dz]=R.door,a=Math.atan2(dx-R.x,dz-R.z),pen=PEN[R.id];if(pen)for(let k=0;k<pen.count;k++){const s=slotS(pen,k),[x,z]=lineAt(pen,s),[u,v]=lineAt(pen,s-0.5);C.push({x,z,yaw:face(x,z,u,v),act:['idle','look','talk','idle','lookUp','look','idle'][(k*3+R.id.length)%7],zone:'queue_'+R.id,pen,R,k,s,yy:face(x,z,u,v)});}
    else for(let i=0;i<5;i++){const x=dx+Math.sin(a+0.5)*(0.6+i*0.85),z=dz+Math.cos(a+0.5)*(0.6+i*0.85);add(x,z,face(x,z,dx,dz)+(i%2)*0.3,i===0?'idle':['talk','look','lookUp','idle'][i%4],'queue_'+R.id);}
    for(let i=0;i<4;i++){const b=a+(i%2?1:-1)*(0.55+0.35*i),r=(R.id==='ship'?6.2:R.r)+1.3+(i%2)*0.5,x=R.x+Math.sin(b)*r,z=R.z+Math.cos(b)*r;if(R.id==='ship'||penD(x,z)<0.5)continue;add(x,z,face(x,z,R.x,R.z),['lookUp','wave','point','lookUp'][i],'watch_'+R.id);}}
  /* the standing crowd in front of the stage: rows, tighter toward the front */
  const st=CARNI.stage,c=st.crowd;let k=0;for(let r=0;r<13&&k<c.n;r++){const z=c.z0+r*1.02+r*r*0.03,m=11+(r>4?1:0);for(let i=0;i<m&&k<c.n;i++){const h=Math.sin(r*12.9+i*78.2)*43758.5,j=h-Math.floor(h);const x=c.x0+(i+0.5+(r%2)*0.4+(j-0.5)*0.5)*(c.x1-c.x0)/m;const [a,b]=W2(st,x,z+(j-0.5)*0.5);add(a,b,face(a,b,st.x,st.z)+(j-0.5)*0.3,'crowd','stage');k++;}}}

// ---------------------------------------------------------------- people: keepers, riders, the queues, the strollers (all of them in the town's one crowd draw, people.js)
let PP=null,CH=null,SEAT=null,pplT=0;const KEEP=[],RIDER=[],SPOT=[],WALK=[],LINE=[];
const rnd=(()=>{let s=20261224;return ()=>{s=(s+0x6D2B79F5)|0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};})();
const KITS=['man','woman','casual','man','woman','suit','dress'];
/* each keeper their own: the kit, the shirt, where they stand and what they do */
const KEEPER={cans:['man',0xc8283c,-2.6,1.45,'callOut'],water:['woman',0x1a6ad0,3.6,1.25,'callOut'],darts:['casual',0x7a3ac0,-1.9,1.1,'talk'],popcorn:['man',0xf4f0e8,0.5,0.5,'vendor'],basket:['casual',0xf07a1a,2.4,1.3,'clap'],mole:['woman',0x3a9a4a,-1.75,0.4,'laugh'],churros:['man',0x8a4a20,0.6,0.2,'vendor'],lemonade:['woman',0xf0d030,0.3,0.4,'vendor'],striker:['man',0xe03a3a,-1.35,-0.1,'present'],duck:['woman',0x2090a0,-3.1,1.4,'point'],floss:['woman',0xf08ab8,0.2,0.5,'vendor'],rings:['man',0x1a8a7a,1.55,1.5,'callOut']};
CARNI.keepers=KEEPER;
const _l0=[0,0],_l1=[0,0];
const near2=(x,z)=>Math.hypot(x-camera.position.x,z-camera.position.z);
function dressUp(b,top){try{const K=CH.flatLook(b,{});if(K&&b.fl&&b.fl.pal&&top!==undefined&&b.fl.pal.top!==undefined)b.fl.pal.top=top;}catch(e){}}
function people(){if(!PP||!PP.PEOPLE.ready)return false;const mk=(kit,seed)=>{const b=new PP.Body(PP.seeded(seed),{kit,ult:0,scarf:false,prop:null});return b;};let seed=9100;
  for(const s of CARNI.stalls){const K=KEEPER[s.sid];if(!K)continue;const b=mk(K[0],seed++);b.cTop=K[1];const [x,z]=W2(s,K[2],K[3]);KEEP.push({b,s,x,z,clip:K[4],t:rnd()*9,yaw:s.yaw+(K[3]<0?0:0)});}
  /* a keeper at every ride's gate */for(const R of CARNI.rides){const p=PEN[R.id];if(!p)continue;const [x,z,yaw]=p.keep,y=heightAt(x,z);KEEP.push({b:Object.assign(mk(KITS[seed%2],seed++),{cTop:p.col}),s:{yaw,y,floorY:0.05},x,z,clip:seed%2?'present':'callOut',t:rnd()*9,yaw});}
  const nR=Q.low?10:34;for(let i=0;i<nR;i++)RIDER.push({b:mk(KITS[i%5],seed++),r:null,i:-1});
  const L=CARNI.crowd.filter(c=>c.zone!=='stage');for(let i=0;i<L.length;i++){if(Q.low&&(L[i].pen?L[i].k>3:i%3))continue;(L[i].pen?LINE:SPOT).push({b:mk(KITS[(i*3+1)%7],seed++),c:L[i],ph:rnd()*9,h:rnd()});}
  const E=WAY.e.map(e=>e.split(' ')),nb={};for(const [a,b] of E){(nb[a]||(nb[a]=[])).push(b);(nb[b]||(nb[b]=[])).push(a);}WAY.nb=nb;const ks=Object.keys(WAY.p);
  const nW=Q.low?16:52;for(let i=0;i<nW;i++){const a=i<nW*0.55?['a','b','c','d','n1','n2','s1','s7','f1','f2','e1'][i%11]:ks[(i*7)%ks.length],b=nb[a][i%nb[a].length];WALK.push({b:mk(KITS[(i*5+2)%7],seed++),a,to:b,t:rnd(),sp:0.85+rnd()*0.5,off:(rnd()-0.5)*4.2,h:rnd(),x:0,z:0,yaw:0,stop:0,pal:i%3===1});}
  return true;}
let ran=null;
/* who sits where: the riders nearest the camera are drawn people; a ride further off shows the small painted ones of its far model */
function riderTick(dt,full){let k=0;for(const R of CARNI.rides)R.real=false;const L=CARNI.rides.map(r=>[r.camD?r.camD():near2(r.x,r.z)-r.r,r]).sort((a,b)=>a[0]-b[0]);
  for(const [d,R] of L){if(d>70||k>=RIDER.length||!(CARNI.open>0.5))break;R.real=true;const n=Math.min(R.seats,Math.round(R.seats*(0.35+0.6*full)));
    for(let q=0;q<n&&k<RIDER.length;q++){const i=(q*7+R.cyc*3)%R.seats;if(i===R.miko||R.miko>=0&&i===(R.miko^1)&&R.id==='octopus')continue;const e=RIDER[k++],b=e.b;if(!b.ready&&b.ready!==undefined){continue;}
      R.fn.rider(R,i,_c);const E=_c.elements;_v.set(E[12],E[13],E[14]);const yaw=Math.atan2(E[8],E[10]);const c=R.fn.clip==='up'?(R.w>0.35?(((i*37+R.cyc*11)%5)<3?'up':'idle'):'idle'):'sit';
      b.play(c,dt,1);let px=_v.x,py=_v.y,pz=_v.z;if(c==='sit'&&SEAT){const p=SEAT(b,'sit',0,0,0,0,[]);if(p){_w.set(p[0],p[1],p[2]).applyMatrix4(_c);px=_w.x;py=_w.y;pz=_w.z;}}
      const pitch=-Math.asin(clamp(E[9],-1,1)),roll=Math.atan2(E[1],E[5]);b.show(px,py,pz,yaw,near2(px,pz),pitch,roll);}}
  for(;k<RIDER.length;k++)RIDER[k].b.hide();}
function crowdTick(dt,full){const t=uTime.value,open=CARNI.open>0.5;
  for(const k of KEEP){const d=near2(k.x,k.z);if(d>75||!open){k.b.hide();continue;}const s=k.s;let yaw=s.yaw,c='idle';const q=(t*0.11+k.t)%1;c=q<0.35?k.clip:q<0.6?'idle':q<0.8?'talk':k.clip;const dx=camera.position.x-k.x,dz=camera.position.z-k.z;if(d<9){let a=Math.atan2(dx,dz)-s.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<1.9)yaw=s.yaw+clamp(a,-1.2,1.2);}
    if(!k.done&&k.b.fl){k.done=true;dressUp(k.b,k.b.cTop);}k.b.play(s.act||c,dt,1);k.b.show(k.x,s.y+(s.floorY||0.12),k.z,yaw,d);}
  for(const q of SPOT){const c=q.c,d=near2(c.x,c.z);if(d>85||!open||q.h>full||S.camOut&&d<4.5){q.b.hide();continue;}/* (nobody stands in front of a game or a ride's seat) */if(q.y===undefined)q.y=heightAt(c.x,c.z);const u=(t*0.07+q.ph)%1,cl=c.act==='lookUp'||c.act==='wave'||c.act==='point'?(u<0.5?c.act:'idle'):c.act==='clap'?(u<0.3?'clap':'look'):c.act;q.b.play(cl,dt,1);q.b.show(c.x,q.y+0.024,c.z,c.yaw+0.15*Math.sin(t*0.2+q.ph),d);}
  /* the waiting lines: one behind the other, facing the way the line goes; when a ride takes on its guests the first three walk in through the gate, the rest step
     up, and three more come in under the arch */
  for(const q of LINE){const c=q.c,p=c.pen,R=c.R,n=Q.low?Math.min(4,p.count):p.count;if(R.lineOn!==R.state){if(R.state==='load'&&R.lineOn==='stop')R.lineN=(R.lineN||0)+1;R.lineOn=R.state;}
    if(q.n===undefined){q.n=R.lineN||0;q.k=c.k;q.s=c.s;q.w=0;q.yaw=c.yy;}while(q.n<(R.lineN||0)){q.n++;q.k-=3;q.w=0.25+Math.max(0,q.k)*0.16;}
    const d=near2(c.x,c.z),far=d>85||!open,tg=q.k<0?0:slotS(p,q.k);let mv=false;if(q.w>0)q.w-=dt;else if(Math.abs(q.s-tg)>0.02){const st=far?99:0.95*dt,ds=clamp(tg-q.s,-st,st);q.s+=ds;mv=!far;}
    if(q.k<0&&q.s<0.12){q.k+=n;q.s=p.len;q.w=(q.k-(n-3))*0.9;}
    if(far||q.k>=Math.ceil(n*full)||q.s>p.len-0.02){q.b.hide();continue;}
    lineAt(p,q.s,_l0);lineAt(p,q.s-0.45,_l1);const a=q.s<0.3?q.yaw:Math.atan2(_l1[0]-_l0[0],_l1[1]-_l0[1]);let e=a+(mv?0:0.22*Math.sin(t*0.23+q.ph*3))-q.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));q.yaw+=e*(1-Math.exp(-dt*7));
    const dc=near2(_l0[0],_l0[1]);if(S.camOut&&dc<1.2){q.b.hide();continue;}const u=(t*0.07+q.ph)%1;q.b.play(mv?'walk':c.act==='idle'||u<0.55?c.act:'idle',dt,mv?0.8:1);q.b.show(_l0[0],heightAt(_l0[0],_l0[1])+0.05,_l0[1],q.yaw,dc);}
  for(const w of WALK){if(!open||w.h>full){w.b.hide();continue;}const A=WAY.p[w.a],B=WAY.p[w.to],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(w.stop>0)w.stop-=dt;else w.t+=dt*w.sp/L;
    if(w.t>=1){const n=WAY.nb[w.to].filter(q=>q!==w.a),nx=n.length?n[Math.floor(rnd()*n.length)]:w.a;w.a=w.to;w.to=nx;w.t=0;if(rnd()<0.22)w.stop=2+rnd()*5;continue;}
    const ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L;/* (their own side of the way; narrower where the way is) */const lane=clamp(w.off,-1.6,1.6),X=A[0]+(B[0]-A[0])*w.t-uz*lane,Z=A[1]+(B[1]-A[1])*w.t+ux*lane;if(!w.on){w.x=X;w.z=Z;w.on=true;}
    const k=1-Math.exp(-dt*1.6);const ox=w.x,oz=w.z;w.x+=(X-w.x)*k;w.z+=(Z-w.z)*k;const mv=Math.hypot(w.x-ox,w.z-oz)/Math.max(dt,1e-3);const yw=mv>0.15?Math.atan2(w.x-ox,w.z-oz):w.yaw;let a=yw-w.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));w.yaw+=a*(1-Math.exp(-dt*6));
    const d=near2(w.x,w.z);if(d>95||S.camOut&&d<3.5){w.b.hide();continue;}w.b.play(mv>0.2?'walk':'look',dt,mv>0.2?clamp(mv/1.25,0.7,1.4):1);w.b.show(w.x,heightAt(w.x,w.z)+0.024,w.z,w.yaw,d);}}
function hidePeople(){for(const L of [KEEP,RIDER,SPOT,WALK,LINE])for(const q of L)q.b.hide();}

// ---------------------------------------------------------------- the models' file, opened a little at a time
async function bytes(){const r=await fetch(FILE+'.bin.gz'+VER);if(!r.ok)throw new Error('no file '+r.status);const b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);
  return h[0]===0x1f&&h[1]===0x8b?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b;}/* (some servers unzip it on the way) */
function picture(){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>{const t=new THREE.Texture(i);t.colorSpace=THREE.NoColorSpace;t.flipY=false;t.anisotropy=8;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;ok(t);});i.onerror=()=>no(new Error('no picture'));i.src=FILE+'_pic.jpg'+VER;});}
/* runs a generator for at most `ms` a frame, so nothing ever stalls */
const JOBS=[];function jobs(ms){const t0=performance.now();while(JOBS.length&&performance.now()-t0<ms){const j=JOBS[0];try{const r=j.g.next();if(r.done){JOBS.shift();j.ok(r.value);}}catch(e){JOBS.shift();j.no(e);}}CARNI.jobMs=Math.max(CARNI.jobMs||0,performance.now()-t0);}
const slow=g=>new Promise((ok,no)=>JOBS.push({g,ok,no}));
function meshOf(g){wrapGL();const mm=CARNI.mat||(CARNI.mat=material());if(!Q.low)twin(mm,{rough:0.8,metal:0,env:0.7});g.boundingSphere=new THREE.Sphere(new V3(634,8,-303),185);
  const me=new THREE.Mesh(g,mm);me.name='carnival';me.matrixAutoUpdate=false;me.frustumCulled=false;me.userData={noTiny:true,noOcc:true,noSun:true,freeAll:false};me.raycast=()=>{};me.onBeforeRender=pick;me.onAfterRender=()=>{CUR=null;};pbrMesh(me);return me;}
let loading=0;
/* the models from Blender (data/blender/carnival_build.py): one packed file, three versions of each stall, ride and place, with their bulbs */
const objOf=id=>OBJ[id]||OBJ['s_'+id];
async function openFile(){const r=await fetch('assets/props/carnival.bin.gz?v=4');if(!r.ok)throw new Error('carnival.bin.gz '+r.status);const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new DataView(b).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;const N=J.nv,
    cut=(T,c)=>{const l=c*T.BYTES_PER_ELEMENT,a=new T(b.slice(o,o+l));o+=l;return a;};return {J,p:cut(Int16Array,N*4),n:cut(Int8Array,N*4),c:cut(Uint8Array,N*4),l:cut(Uint8Array,N*4),d:cut(Uint8Array,N*4),u:cut(Int16Array,N*2),i:cut(Uint32Array,J.ni),v:cut(Uint8Array,N)};}
function* putReal(H,F){const real=new Set();for(const h of F.J.objs){const o=objOf(h.id);if(!o){if(!/^dress/.test(h.id))console.warn('[carnival] no place for',h.id);continue;}if(h.parts>=o.p.length)console.warn('[carnival]',h.id,'has',h.parts,'moving parts, the plan',o.p.length-1);
    const m=o.p.map(q=>q.i);for(let k=h.v[0]*4+3,e=(h.v[0]+h.v[1])*4;k<e;k+=4)F.d[k]=m[F.d[k]]??m[0];h.r.forEach((r,l)=>{o.R[l]=r?[r[0]+H.ni,r[1]]:null;});real.add(o);yield;}
  H.put(F);return real;}
function realBulbs(F){const L=[];let s0=0;for(const h of F.J.objs){const o=objOf(h.id);if(!o)continue;let mx=0;for(const b of h.bulbs){mx=Math.max(mx,b[6]);L.push([b[0],b[1],b[2],b[3],(o.p[b[4]]||o.p[0]).i,b[5],b[5]===9?b[6]:(b[6]+s0)%240,b[7],b[8]]);}s0+=mx+1;}return L;}
/* the stage's floods and the soft light under the strings: light with no bulb to it (carnlights.js 'wash') */
function washes(){const S_=PLAN.stage,c=Math.cos(S_.yaw),n=Math.sin(S_.yaw),y=GY.value+5;let k=0;for(const [u,v,r,col] of [[-4,-1,6,0xffb0e0],[4,-1,6,0xb0c0ff],[-6,8,8,0xff60c0],[6,8,8,0x60a0ff],[0,12,9,0xffb060],[-7,18,8,0x9060ff],[7,18,8,0xff6090],[0,23,8,0x60d0ff]])STB.push([S_.x+c*u+n*v,y,S_.z-n*u+c*v,col,0,PAT.wash,254,k++,r]);for(const [x,z,r,col] of CARNI.moreWash||[])STB.push([x,GY.value+1.2,z,col,0,PAT.wash,254,k++,r]);}
/* the light versions as plain shapes in the town's own metres, on a layer no camera draws: what the sun's shadow map (sunmap.js) and the camera's walls (camcol.js) go by */
function* shades(F){if(Q.low)return;const mat=new THREE.MeshBasicMaterial(),J=F.J;for(const h of J.objs){const o=objOf(h.id);if(!o||/^dress/.test(h.id))continue;const [f,n]=h.r[2],map=new Map(),p=[],ix=[],c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    for(let k=f;k+2<f+n;k+=3){let mv=false;for(let q=0;q<3;q++)if(F.d[F.i[k+q]*4+3]!==o.p[0].i)mv=true;if(mv&&!/^(carousel|roundup)$/.test(h.id))continue;for(let q=0;q<3;q++){const v=F.i[k+q];let w=map.get(v);if(w===undefined){const x=F.p[v*4]/1000,z=F.p[v*4+2]/1000;w=p.length/3;map.set(v,w);p.push(o.x+x*c+z*s,o.y+F.p[v*4+1]/1000,o.z-x*s+z*c);}ix.push(w);}}
    if(ix.length<9)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.computeBoundingSphere();const me=new THREE.Mesh(g,mat);me.name='carn_shade_'+h.id;me.layers.set(27);me.frustumCulled=false;me.matrixAutoUpdate=false;me.userData={noTiny:true,noOcc:true};me.raycast=()=>{};scene.add(me);(CARNI.shade||(CARNI.shade=[])).push(me);yield;}}
async function load(){loading=1;try{const F=await openFile().catch(e=>{console.warn('[carnival] the models are not in, plain shapes instead',e);return null;}),H=await slow(standin(F));const g=await slow(H.geometry());U.tPic.value=F?await picture():blank();MESH=meshOf(g);scene.add(MESH);if(F)await slow(shades(F));await slow(floor());washes();buildBulbs(STB,PT);CARNI.standin=!F;CARNI.ready=true;import('./carnshow.js').catch(e=>console.warn('[carnshow]',e));/* (the band, the deck's people, the sound) */
    if(typeof realModels==='function')await realModels();}
  catch(e){CARNI.err=String(e&&e.stack||e);console.warn('[carnival]',e);}}
function blank(){const t=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);t.needsUpdate=true;return t;}

// ---------------------------------------------------------------- once a frame
let lastT=-1;const inside=(x,z)=>{/* how far in: the yard's own outline, soft by eight metres */let d=1e9,s=false;for(let i=0,j=YARD.length-1;i<YARD.length;j=i++){const [a,b]=YARD[i],[c,e]=YARD[j];if((b>z)!==(e>z)&&x<(c-a)*(z-b)/(e-b)+a)s=!s;const L=(c-a)**2+(e-b)**2,t=clamp(((x-a)*(c-a)+(z-b)*(e-b))/L,0,1);d=Math.min(d,Math.hypot(x-a-(c-a)*t,z-b-(e-b)*t));}return ss(-9,5,s?d:-d);};
CARNI.inside=inside;
function tick(){const t=uTime.value;if(t===lastT||!CARNI.built)return;const dt=lastT<0?0:clamp(t-lastT,0,0.1);lastT=t;const t0=performance.now();
  const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,d=Math.max(0,Math.hypot(cx-clamp(cx,528,770),cz-clamp(cz,-344,-268)));/* metres from the fair */
  const on=CARNI.on=!S.noAlive&&!CARNI.hide;solids(on);
  if(!loading&&on&&d<NEAR_LOAD)load();if(JOBS.length)jobs(d<60?4.5:6);
  const h=TOD.h,op=CARNI.force&&CARNI.force.open!==undefined?CARNI.force.open:1;/* (2026-12-25, the owner: "dont close the festival": the fair is open day and night) */CARNI.open=on?op:0;
  const lamp=TOD.lampK??(1-(TOD.dayK??1)),day=TOD.dayK??1;CARNI.k=on&&d<20&&!S.indoor?inside(cx,cz)*(0.25+0.75*op):0;
  LON.value.set((on?lamp:0)*(S.homeFair??1)/* (the walk home: dark a breath, then on together, walkhome.js) */,1-op,day,(S.weather==='rain'||S.rain)?1:0);
  const B=CARNI.beat;if(!B.src){B.t+=dt*B.bpm/60;B.phase=B.t%1;}LBEAT.value.set(B.t,B.energy,B.bass,Math.exp(-B.phase*3.2));
  const vis=on&&!!MESH&&d<900;if(MESH)MESH.visible=vis;for(const m of CARNI.shade||[])m.visible=vis;if(FLOOR)FLOOR.visible=vis&&d<170;lightsTick(vis&&CARNI.ready,d);
  fairLight();
  FAIRLIT.uFair.value=vis&&CARNI.ready?2.6:0;
  for(const l of CARNI.lamps||[])l.i=on&&d<120?l.i0*lamp*op:0;
  if(!on){coasterTick(false);moreTick(false);if(ran){hidePeople();ran=false;}return;}
  const wn=VIBE.key==='snow'||VIBE.key==='snownight'||VIBE.wx==='winter'||(GROUND_SNOW.value||0)>0.4;U.uShow.value.set(wn?0:1,wn?1:0,0,0);U.uSnow.value=wn?Math.max(GROUND_SNOW.value||0,0.85):0;CARNI.winter=wn;
  const calm=ss(0.35,0.8,day);if(d<700){for(const R of CARNI.rides){R.calm=calm;R.tick?R.tick(dt,calm):rideTick(R,dt);}for(const s of CARNI.stalls){s.shut+=((op>0.5?0:1)-s.shut)*(1-Math.exp(-dt*0.8));if(d<160)stallTick(s,dt);}
    const P=PARTS,n=P.length;for(let i=0;i<n;i++){const e=P[i].elements,q=i*20;for(let k=0;k<16;k++)PD[q+k]=e[k];PD[q+17]=1;PD[q+18]=0;PD[q+19]=0;}for(const R of CARNI.rides){const full=op>0.5&&R.miko<0&&!R.real?1:0;/* (the small painted riders of the far models, only while nobody better sits there) */for(const p of R.p)PD[p.i*20+19]=full;}PT.needsUpdate=true;}
  coasterTick(vis&&!!CARNI.coaster);moreTick(vis);/* (2026-12-27, the owner: "fix the choppiness of the rides": after the rides have moved, not before: the cars and the lap bars were drawn where they stood a frame ago, while the eyes and the riders were already where they are now, a hand's breadth that changed with every frame's length) */
  /* people: only from near by */
  if(d<95){if(!PP&&!pplT){pplT=1;Promise.all([import('./people.js'),import('./chars2d.js'),import('./performers.js')]).then(([a,c,p])=>{PP=a;CH=c;SEAT=p.seatAt;}).catch(e=>console.warn('[carnival] people',e));}
    if(PP&&!KEEP.length)people();if(KEEP.length){ran=true;const full=(1-0.5*calm)*(wn?0.75:1);crowdTick(dt,full);riderTick(dt,full);if(CH&&CH.flatFlush)CH.flatFlush();/* (the riders too go to the picture now, not with the next frame) */}}
  else if(ran){hidePeople();ran=false;}
  CARNI.ms=performance.now()-t0;}
function hook(){const prev=scene.onBeforeRender;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);try{tick();}catch(e){if(!CARNI.err)console.warn('[carnival] tick',e);CARNI.err=String(e&&e.stack||e);}};}
