// SILO 5: what each of them wants. They share legs, eyes and ears; every one of them breaks a different rule.
import { THREE, S, V, rand, clamp, lerp, sstep, damp, wrap, cam } from './core.js';
import { N, CELL, g, cc, hit, los, clearWay, collide, ceilAt, cellOf, inside, route, walkFrom, walkDist, nearest } from './grid.js';
import { P, makeNoise } from './player.js';
import { use, animate, plant, calibrate, newBody, DK, sp1 } from './walk.js';
import { L } from './level.js';
import { headlamp, GLOWS, GIU, LV } from './light.js';
import { CITY } from './city.js';
import { HC } from './sculpt.js';
export const ACT=[]; // whoever is on this floor
/** What a mind may ask of the game: make a sound happen, take the player. */
export const DO={grab(){},event(){},spot(){},howl(){},say(){}};
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),toYaw=(M,p)=>Math.atan2(p.x-M.pos.x,p.z-M.pos.z);
/* ---------- moving ---------- */
function steer(a,ty,max,dt){const M=a.M;M.w=damp(M.w||0,clamp(wrap(ty-M.yaw)*3.4,-max,max),5.5,dt);M.yaw+=M.w*dt;a.steered=true}
/** Walks towards a place: straight if the way is clear, else along the corridors. Returns how far it still is. */
function goTo(a,dest,speed,dt){const M=a.M;
  a.ptT=(a.ptT||0)-dt;if(!a.wp||a.ptT<0||dist2(a.wp,M.pos)<.3){a.ptT=rand(.16,.22);if(clearWay(M.pos,dest,.27))a.wp=V(dest.x,0,dest.z);else{const p=route(M.pos,dest);let k=p.length-1;while(k>1&&!clearWay(M.pos,p[k],.27))k-=k>12?2:1;a.wp=p[Math.max(0,k)]||V(dest.x,0,dest.z);if(k<=1&&p.length>1)a.wp=p[1]}}const w=a.wp;
  M.way=w;const d=V(w.x-M.pos.x,0,w.z-M.pos.z),l=d.length(),end=dist2(dest,M.pos);if(l>.02)steer(a,Math.atan2(d.x,d.z),1.6+speed*.75,dt);
  const face=Math.max(0,Math.cos(wrap(Math.atan2(d.x,d.z)-M.yaw)));M.speed=damp(M.speed,end<.35?0:speed*face,3.2,dt);
  const st=Math.min(l,M.speed*dt*(1+.55*(M.feet[1].load-M.feet[0].load)*sstep(.3,1,M.speed)*(1-.6*sstep(2,3.1,M.speed))));if(l>.001)M.pos.addScaledVector(d.multiplyScalar(1/l),st);collide(M.pos,.24,true);
  // if furniture has him pinned, he goes back to the middle of the cell he is in
  a.stuck=M.speed>.4&&a.lx!==undefined&&Math.hypot(M.pos.x-a.lx,M.pos.z-a.lz)<M.speed*dt*.15?(a.stuck||0)+dt:Math.max(0,(a.stuck||0)-dt*2);a.lx=M.pos.x;a.lz=M.pos.z;if(a.stuck>1.1){const c=nearest(M.pos);if(c){M.pos.x=damp(M.pos.x,c.x,2.6,dt);M.pos.z=damp(M.pos.z,c.z,2.6,dt)}}
  return end}
const halt=(a,dt,k=4)=>{a.M.speed=damp(a.M.speed,0,k,dt)};
/** Reads the ceiling overhead and just ahead and folds the body to fit under it. */
function duck(a,dt){const M=a.M,s=a.K.sc;let c=99;const q=.5+M.speed*.75;for(const [f,o] of [[0,0],[.3,0],[q*.5,0],[q,0],[-.32,0],[.2,.22],[.2,-.22]]){const x=M.pos.x+Math.sin(M.yaw)*f+Math.cos(M.yaw)*o,z=M.pos.z+Math.cos(M.yaw)*f-Math.sin(M.yaw)*o;if(f<=.3||hit(M.pos.x,M.pos.z,x,z)>=1)c=Math.min(c,ceilAt(x,z))}
  if(M.way&&M.speed>.1){const x=M.way.x-M.pos.x,z=M.way.z-M.pos.z,l=Math.hypot(x,z),k=Math.min(1,(.6+M.speed*.5)/Math.max(l,.01));c=Math.min(c,ceilAt(M.pos.x+x*k,M.pos.z+z*k))}
  if(a.headP)c=Math.min(c,ceilAt(a.headP.x,a.headP.z));M.clear=c;const T_=a.man.tops,want=c-.09;let d=0;if(T_)for(let i=0;i<T_.length;i++){if(T_[i]<=want){d=i?(i-1+(T_[i-1]-want)/Math.max(1e-3,T_[i-1]-T_[i]))/8:0;break}d=DK}
  M.need=d;const here=ceilAt(M.pos.x+Math.sin(M.yaw)*.25,M.pos.z+Math.cos(M.yaw)*.25),over=(M.top||0)-(Math.min(here,c+.3)-.04);M.fix=clamp((M.fix||0)+(over>0&&c<4.6*s?over*5:-.12)*dt,0,.35);M.duck=damp(M.duck||0,clamp(d+M.fix,0,DK),d>(M.duck||0)?5.5:2.2,dt)}
/* ---------- sensing ---------- */
function sense(a,dt){const M=a.M;a.dist=dist2(M.pos,P.pos);a.toP=toYaw(M,P.pos);a.see=!P.hide&&los(M.pos,P.pos);a.front=Math.abs(wrap(a.toP-M.yaw))<1.35;
  const f=cam.getWorldDirection(V()),to=V(M.pos.x-cam.position.x,0,M.pos.z-cam.position.z).normalize();a.inView=f.x*to.x+f.z*to.z>.45*Math.hypot(f.x,f.z);a.watched=los(M.pos,P.pos)&&!P.hide&&a.dist<17&&a.inView;
  const lt=V(M.pos.x-S.tp.x,0,M.pos.z-S.tp.z).normalize();a.lit=S.torch&&!P.hide&&los(M.pos,P.pos)&&a.dist<14&&S.td.x*lt.x+S.td.z*lt.z>.9*Math.hypot(S.td.x,S.td.z);
  a.heard=null;if(S.noise&&S.noise.r>.1){const n=V(S.noise.x,0,S.noise.z),d=Math.min(dist2(M.pos,n)*1.3,walkDist(M.pos,n)+.1);if(d<S.noise.r*(a.ears||1)*(P.hide?.6:1))a.heard=n}}
const set=(a,s)=>{if(a.st!==s){a.st=s;a.t=0;a.goal=null}};
/** Somewhere to wander: near the player more often than not, so nobody ever feels alone. */
function wander(a,bias=.6,r=4){const c=cellOf(rand()<bias?P.pos:a.M.pos);let f=null;for(let k=0;k<30;k++){const i=clamp(c[0]+Math.round(rand(-r,r)),0,N-1),j=clamp(c[1]+Math.round(rand(-r,r)),0,N-1);if(inside(i,j)&&!g.blk[i][j]&&!(L.exit&&L.exit.i===i&&L.exit.j===j)&&(f||(f=walkFrom(a.M.pos)))(V(cc(i),0,cc(j)))<900)return nearest(V(cc(i),0,cc(j)))}return a.M.pos.clone()}
/* ---------- the pose that goes with a mood ---------- */
const base=a=>({lean:a.K.lean.idle,arms:0,jaw:a.K.jaw.idle,tilt:.12*a.K.tilt/.62,hip:1.52,raise:0,cover:0,look:null,k:1});
function settle(a,o,dt){const M=a.M;if(!a.steered)M.w=damp(M.w||0,0,6,dt);M.lean=damp(M.lean,o.lean,2.4*o.k,dt);M.arms=damp(M.arms,o.arms,3.5*o.k,dt);M.jaw=damp(M.jaw,o.jaw,3*o.k,dt);M.tilt=damp(M.tilt,o.tilt,1.6*o.k,dt);M.hip=damp(M.hip,o.hip,2.5,dt);M.raise=damp(M.raise||0,o.raise*(1-sstep(.2,.6,M.duck)),2.6,dt);M.cover=damp(M.cover||0,o.cover,3.4,dt);
  const ah=M.pos.clone().add(V(Math.sin(M.yaw)*3+.8*Math.sin(S.T*.4),1.3,Math.cos(M.yaw)*3));M.look.lerp(o.look||ah,1-Math.exp(-6*dt));M.see=a.see}
/** The plain hunter. Each floor changes what counts as being noticed and what he does about it. */
function hunt(a,dt,r={}){const K=a.K,M=a.M,o=base(a),slow=(1-.38*M.duck)*(1-.75*clamp((M.need-M.duck)*2.2-.12))*(r.pace||1),vis=S.since<11&&a.dist>4?false:r.vis?r.vis(a):a.see&&(a.front||a.dist<2.2)&&a.dist<(S.torch?16:4.5),catchR=r.reach||.98+.12*(K.sc-1);
  a.vis=vis;if(vis||a.see&&a.dist<2.4&&!r.blind)a.last=P.pos.clone();a.t+=dt;
  if(a.st==='roam'){if(!a.goal||goTo(a,a.goal,K.sp.idle*slow,dt)<.6||a.t>30){a.goal=wander(a,r.bias??.6);a.t=0}if(a.heard){a.last=a.heard;set(a,'search');a.goal=a.heard;DO.say(a,'gasp')}if(vis){set(a,'stare');DO.spot(a)}}
  else if(a.st==='stare'){halt(a,dt);steer(a,a.toP,1.3,dt);o.lean=K.lean.stare;o.hip=1.55;o.tilt=lerp(0,K.tilt,sstep(.8,2.6,a.t));o.jaw=lerp(K.jaw.idle,K.jaw.stare,sstep(.8,2.4,a.t));o.raise=K.raise?sstep(.5,.9,a.t):0;o.look=cam.position;r.stare&&r.stare(a,o,dt);
    if(a.t>(a.dist<3.4?.6:r.wait??1.9)||!a.see&&a.t>1){set(a,'chase');DO.howl(a)}}
  else if(a.st==='chase'){o.lean=K.lean.chase;o.arms=sstep(6.5,2.2,a.dist);o.jaw=K.jaw.chase*(1+.6*o.arms);o.tilt=.2;o.look=cam.position;r.chase&&r.chase(a,o,dt);const k=r.keep?r.keep(a):a.see;if(k)a.lost=0;else a.lost=(a.lost||0)+dt;
    const knew=P.hide&&a.sawHide,tgt=(a.lost<(r.memory??1.5)||knew)?(P.hide&&!knew?a.last||P.pos:P.hide?P.hide.out:P.pos):a.last||P.pos,e=goTo(a,tgt,lerp(K.sp.c0,K.sp.c1,sstep(0,4,a.t))*slow,dt);
    if(P.hide&&knew&&e<.75)DO.grab(a);if(a.lost>1.5&&e<.7&&!knew){set(a,'search');a.lost=0}if(a.t>(r.stamina||24)){set(a,'roam')}
    if(a.dist<catchR&&a.see&&!P.hide)DO.grab(a)}
  else if(a.st==='search'){o.lean=K.lean.search;o.tilt=.35*Math.sin(S.T*.7);if(!a.goal)a.goal=wander(a,0,2);if(goTo(a,a.goal,K.sp.search*slow,dt)<.6){a.goal=null;a.pause=rand(.4,1.4)}if((a.pause||0)>0){a.pause-=dt;halt(a,dt,8)}if(a.heard){a.goal=a.heard;a.last=a.heard;a.t=Math.min(a.t,6)}if(vis){set(a,'chase');DO.howl(a)}else if(a.t>(r.patience||15))set(a,'roam')}
  if(a.st!=='chase')a.lost=0;if(!r.noTouch&&a.dist<.8&&a.see&&!P.hide&&a.st!=='chase'){set(a,'chase');a.t=2}
  return o}
/* ---------- the ten rules ---------- */
const nearWindow=()=>{for(const w of LV.wins)if(Math.hypot(w.x-P.pos.x,w.z-P.pos.z)<3.1)return true;return false};
export const MIND={
  // he comes to light: yours, or the sign's when it falls on you
  jaw(a,dt){const flash=CITY.v>.55&&nearWindow();return hunt(a,dt,{bias:.45,vis:a=>a.see&&(S.torch?a.dist<14&&(a.front||a.dist<5||a.dist<9&&S.td.x*(a.M.pos.x-P.pos.x)+S.td.z*(a.M.pos.z-P.pos.z)>0):flash&&a.front?a.dist<12:a.dist<(P.cr?1.7:3.4)),keep:a=>a.see&&(S.torch||flash||a.dist<3.6),memory:S.torch?1.8:.7,patience:12})},
  // he strikes five; on the fifth he knows
  clock(a,dt){a.bell=(a.bell??15)-dt;if(a.st==='strike'){const o=base(a);halt(a,dt,7);a.t+=dt;o.lean=K_(a).lean.stare;o.raise=1;o.jaw=.1;o.look=V(a.M.pos.x+Math.sin(a.M.yaw)*4,3.2,a.M.pos.z+Math.cos(a.M.yaw)*4);const n=Math.floor((a.t-.9)/.56)+1;if(a.t>.9&&n>(a.rung||0)&&n<=5){a.rung=n;if(n===1)a.v.special('strike');a.PH.jr=5;if(n===5){a.mark=P.hide?P.hide.out.clone():P.pos.clone()}}
      if(a.t>.9+5*.56+.45){a.goalF=a.mark;set(a,'fetch');DO.howl(a)}return o}
    if(a.st==='fetch'){const o=base(a);a.t+=dt;o.lean=a.K.lean.chase;o.arms=sstep(5,1.6,dist2(a.M.pos,a.goalF));o.jaw=a.K.jaw.chase;o.look=V(a.goalF.x,1.3,a.goalF.z);const e=goTo(a,a.goalF,3.4*(1-.38*a.M.duck),dt);if(a.dist<1.02&&(a.see||P.hide&&a.dist<.9))DO.grab(a);if(a.see&&a.front&&a.dist<3.2)set(a,'chase');else if(e<.6||a.t>16){set(a,'search');a.bell=rand(8,13)}return o}
    if(a.bell<0&&a.st!=='chase'&&a.st!=='stare'){set(a,'strike');a.rung=0;return base(a)}
    return hunt(a,dt,{bias:.45,pace:.92,ears_:.6,vis:a=>a.see&&a.front&&a.dist<(P.cr?3:5),keep:a=>a.see&&a.dist<6.5,memory:.8,stamina:9,wait:1.2,patience:7})},
  // he does not run and he does not stop
  pilgrim(a,dt){const o=base(a);a.t+=dt;const k=P.hide?.7:1;a.st='chase';o.lean=lerp(a.K.lean.idle,a.K.lean.chase,sstep(9,2,a.dist));o.arms=sstep(3.2,1.4,a.dist);o.jaw=lerp(.05,a.K.jaw.chase,sstep(8,2,a.dist));o.look=a.dist<11&&a.see?cam.position:null;a.age=(a.age||0)+dt;
    const e=goTo(a,P.hide?P.hide.out:P.pos,lerp(1.42,1.72,sstep(20,200,a.age))*(1-.3*a.M.duck)*k,dt);if(a.dist<1.02&&los(a.M.pos,P.pos)&&!P.hide||P.hide&&e<.7&&(a.wait=(a.wait||0)+dt)>2.4)DO.grab(a);if(!P.hide)a.wait=0;return o},
  // blind under the cloth, and all ears
  veil(a,dt){a.ears=1.25;const off=a.man.veil&&a.man.veil.off;if(a.st==='chase'&&a.t>.2&&a.man.veil&&!off){a.man.veil.drop();a.v.special('unveil')}if(off&&a.st==='roam'&&a.t>3&&a.man.veil)a.man.veil.on();
    return hunt(a,dt,{bias:.5,blind:true,noTouch:false,vis:a=>off?a.see&&a.front&&a.dist<13:a.heard&&a.dist<5.5&&!P.hide&&(P.v>.2)||a.dist<1.05&&a.see,keep:a=>off?a.see:!!a.heard,memory:off?1.6:.6,stare:(a,o)=>{if(!off)o.jaw=.04},wait:1.5,patience:13,stamina:16})},
  // hold the light on him and he is only grain
  miller(a,dt){const M=a.M;if(a.st==='heap'){a.t+=dt;M.melt=damp(M.melt||0,1,3.4,dt);halt(a,dt,20);const o=base(a);o.lean=1.1;o.jaw=0;if(a.t>(a.rest||4.4)){const on=L.piles.filter(p=>p.on&&Math.hypot(p.x-P.pos.x,p.z-P.pos.z)>2.1).sort((p,q)=>Math.hypot(p.x-P.pos.x,p.z-P.pos.z)-Math.hypot(q.x-P.pos.x,q.z-P.pos.z));if(on.length){const p=on[Math.min(on.length-1,rand()<.7?0:1)];M.pos.set(p.x,0,p.z);p.h=.25;a.from=p;M.yaw=toYaw(M,P.pos);plant(a);set(a,'rise');a.v.special('rise')}else if(!L.piles.length){M.yaw=toYaw(M,P.pos);set(a,'rise');a.v.special('rise')}else a.t=2}return o}
    if(a.st==='rise'){a.t+=dt;M.melt=damp(M.melt||0,0,1.5,dt);halt(a,dt,9);const o=base(a);o.lean=lerp(1.2,.1,sstep(0,2.4,a.t));o.look=cam.position;steer(a,a.toP,1,dt);if(a.t>2.5){M.melt=0;set(a,'chase')}return o}
    a.burn=clamp((a.burn||0)+(a.lit&&a.dist<9.5?dt/1.7:-dt/2.6));M.melt=a.burn*.42;if(a.burn>=1){a.burn=0;set(a,'heap');a.rest=rand(3.6,6);a.v.special('collapse');const p=L.piles.find(p=>!p.on||Math.hypot(p.x-M.pos.x,p.z-M.pos.z)<1.2);DO.event('grain',M.pos);if(!p||p.on)a.newPile=M.pos.clone();return base(a)}
    return hunt(a,dt,{bias:.7,pace:1-.75*a.burn,vis:a=>a.see&&(a.front||a.dist<3)&&a.dist<9,memory:1.4,wait:1.3})},
  // she cries when she thinks she is alone; in the silence she is listening
  weeper(a,dt){const M=a.M,o=base(a);a.t+=dt;const moving=P.v>.35&&!P.hide;
    if(!a.phase){a.phase='cry';a.pt_=rand(7,11)}a.pt_-=dt;
    if(a.st==='chase'||a.st==='search'){a.phase='rage';const r=hunt(a,dt,{blind:true,vis:a=>a.see&&a.dist<(moving?14:3),keep:a=>a.see&&(moving||a.dist<3),memory:1,patience:5,stamina:13});if(a.st==='roam'){a.phase='cry';a.pt_=rand(8,12);a.v.silence(false)}r.cover=0;return r}
    if(a.phase==='rage')a.phase='cry';
    if(a.phase==='cry'){o.cover=1;o.lean=a.K.lean.idle;o.jaw=.25+.2*Math.max(0,Math.sin(S.T*2.3));if(!a.goal||goTo(a,a.goal,a.K.sp.idle,dt)<.6){a.goal=null;if((a.hold=(a.hold??3)-dt)<0){a.goal=wander(a,.62,4);a.hold=rand(1,5)}halt(a,dt)}
      if(a.dist<1.5&&a.see){a.st='chase';a.t=0;DO.howl(a)}if(a.pt_<0){a.phase='hush';a.pt_=rand(3.4,5.6);a.v.silence(true)}}
    else{halt(a,dt,8);o.cover=sstep(.5,.0,a.pt_)*.0;o.lean=.05;o.tilt=.6;o.jaw=.1;const late=a.quiet=(a.quiet||0)+dt;if(late>.55&&(a.heard||moving&&P.v>1.1&&a.dist<16||moving&&!P.cr&&a.dist<20||a.lit&&a.dist<3.5)){a.quiet=0;a.last=P.pos.clone();a.goal=null;a.st='chase';a.t=0;DO.howl(a);DO.spot(a)}
      if(a.see&&a.dist<9)o.look=cam.position;if(a.pt_<0){a.phase='cry';a.pt_=rand(7,12);a.quiet=0;a.v.silence(false)}}
    a.st=a.st==='chase'?'chase':'roam';return o},
  // only while nobody is looking
  still(a,dt){const o=base(a),seen=a.watched&&(S.torch&&a.dist<13||a.lampLit);a.t+=dt;a.frozen=seen;if(seen){a.held=Math.min(5,(a.held||0)+dt*1.7);if(a.moved){a.moved=false;a.v.special('moved');if(a.dist<4.5)DO.spot(a)}halt(a,dt,40);a.M.speed=0;return o}
    if(a.held>0){a.held-=dt*1.1;a.frozen=true;halt(a,dt,40);a.M.speed=0;return o}
    a.held=0;a.moved=true;o.lean=lerp(.02,a.K.lean.chase,sstep(8,2,a.dist));o.arms=sstep(4,1.4,a.dist);o.jaw=.9*sstep(3,1.2,a.dist);o.look=cam.position;const close=a.dist<9||a.see;const tgt=P.hide?P.hide.out:P.pos;a.st='chase';const e=goTo(a,tgt,(P.hide?.6:close?2.5:1.45)*(1-.3*a.M.duck),dt);if(!P.hide&&a.dist<1.02&&a.see&&(a.near=(a.near||0)+dt)>.18)DO.grab(a);if(a.dist>1.4)a.near=0;if(P.hide&&e<.8){a.pass=(a.pass||0)+dt;if(a.pass>5){a.goal=null;a.pass=0;a.M.pos.copy(wander(a,0,6));plant(a)}}return o},
  // two halves of one man
  laugher(a,dt){return brothers(a,dt,{vis:a=>a.see&&(a.front||a.dist<2.5)&&a.dist<(S.torch?12:5),memory:1.3,bias:.6,wait:1.6,stamina:12})},
  crier(a,dt){return brothers(a,dt,{vis:a=>a.see&&a.front&&a.dist<(S.torch?7:3.4),memory:1,bias:.35,wait:2.4,stamina:10})},
  // he is not chasing anybody; he would like some company
  source(a,dt){const o=base(a);a.t+=dt;a.st='roam';a.age=(a.age||0)+dt;o.lean=lerp(a.K.lean.idle,.12,sstep(6,2,a.dist));o.jaw=.3+.2*Math.sin(S.T*.8)+.5*sstep(4,1.5,a.dist);o.arms=.55*sstep(4.5,1.4,a.dist);o.look=a.dist<8&&a.see?cam.position:null;goTo(a,P.hide?a.goal||(a.goal=wander(a,.3,5)):P.pos,lerp(.55,.86,sstep(20,220,a.age)),dt);if(a.dist<1.0&&a.see)DO.grab(a);return o},
  // he counts them out: he walks where you walked
  foreman(a,dt){const o=base(a),T=P.trail;a.age=(a.age||0)+dt;a.t+=dt;const lag=a.lag=lerp(14,6,sstep(10,190,a.age))-(a.rush||0);a.rush=Math.max(0,(a.rush||0)-dt*.25);if(a.heard&&S.noise.r>12)a.rush=Math.min(3.5,(a.rush||0)+1.1*dt*30*.06);
    a.tire=Math.max(0,(a.tire||0)-dt);if(!a.tire&&a.see&&a.front&&a.dist<4.8&&!P.hide||a.st==='chase'&&a.see&&a.dist<8&&a.t<9){if(a.st!=='chase'){set(a,'chase');DO.howl(a);DO.spot(a)}}else if(a.st==='chase'&&(a.t>=9||(a.lost=(a.lost||0)+dt)>1.6)){set(a,'follow');a.lost=0;a.tire=6}if(a.see)a.lost=0;
    if(a.st==='chase'){o.lean=a.K.lean.chase;o.arms=sstep(5,2,a.dist);o.jaw=a.K.jaw.chase*(1+o.arms);o.look=cam.position;goTo(a,P.pos,lerp(a.K.sp.c0,a.K.sp.c1,sstep(0,5,a.t)),dt);if(a.dist<1.32&&a.see&&!P.hide)DO.grab(a);return o}
    a.st='follow';a.i=a.i??0;while(a.i<T.length-1&&T[a.i+1][2]<S.T-lag)a.i++;if(a.i>=T.length)a.i=Math.max(0,T.length-1);const q=T[a.i];if(q&&T.length>3){const d=V(q[0],0,q[1]),e=dist2(a.M.pos,d);goTo(a,d,clamp(e*.9,.7,3.2),dt);if(e<.6)halt(a,dt)}else if(!a.goal||goTo(a,a.goal,a.K.sp.idle,dt)<.6)a.goal=wander(a,.2,5);o.lean=.2;o.look=a.dist<12&&a.see?cam.position:null;if(P.hide&&dist2(a.M.pos,P.hide.out)<1){if((a.pass=(a.pass||0)+dt)>3.2&&rand()<dt*.35)DO.grab(a)}else a.pass=0;return o}};
const K_=a=>a.K;
function brothers(a,dt,r){const b=ACT.find(q=>q!==a&&(q.id==='laugher'||q.id==='crier'));a.calm=Math.max(0,(a.calm||0)-dt);
  if(b&&a.st!=='held'&&!a.calm&&dist2(a.M.pos,b.M.pos)<2.3&&los(a.M.pos,b.M.pos)){for(const q of [a,b]){set(q,'held');q.goal=null}DO.event('meet',a.M.pos)}
  if(a.st==='held'){a.t+=dt;const o=base(a);o.lean=.34;o.tilt=a.id==='crier'?.5:-.4;o.jaw=.1;o.look=V(b.M.pos.x,2.4,b.M.pos.z);const d=dist2(a.M.pos,b.M.pos);if(d>1.0)goTo(a,b.M.pos,.9,dt);else{halt(a,dt);steer(a,toYaw(a.M,b.M.pos),1.4,dt)}o.arms=sstep(2.4,1,d)*.8;if(a.t>12){a.calm=26;set(a,'roam');a.goal=wander(a,.4,6)}return o}
  return hunt(a,dt,r)}
/* you are not there (dev menu) */
function idle(a,dt){a.st='roam';a.frozen=false;a.M.melt=0;if(!a.goal||goTo(a,a.goal,a.K.sp.idle,dt)<.6)a.goal=wander(a,.15,6);return base(a)}
/* ---------- a frame of everybody ---------- */
export async function cast(ids,build,voices){ACT.length=0;for(const id of ids)await enlist(id,build,voices);return ACT}
/** One of them reports for work. */
export async function enlist(id,build,voices){const man=await build(id),a=man.body||(man.body=newBody(man,voices(id)));a.v=voices(id);Object.assign(a,{K:man.K,st:'roam',t:0,goal:null,last:null,lost:0,ears:1,bell:undefined,phase:null,age:0,i:0,burn:0,frozen:false,moved:false,rung:0,calm:0,quiet:0,near:0,pass:0,wp:null,rush:0,sawHide:false,headP:null,sayT:rand(2,5),wait:0,stuck:0,hold:undefined,newPile:null,lag:13,scare:0});
    Object.assign(a.M,{speed:0,w:0,lean:a.K.lean.idle,arms:0,jaw:a.K.jaw.idle,tilt:0,raise:0,cover:0,duck:0,fix:0,melt:0,way:null,state:'roam',caughtT:0});a.M.pos.set(cc(6),0,cc(6));calibrate(a);man.holder.visible=true;ACT.push(a);return a}
/** Puts a body in a cell about so many steps from the player, out of sight if possible. */
export function putAway(a,want){const f=walkFrom(P.pos);let best=null,bd=1e9;for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(!inside(i,j)||g.blk[i][j]||L.exit&&L.exit.i===i&&L.exit.j===j)continue;const p=nearest(V(cc(i),0,cc(j)));if(!p)continue;const l=f(p)/CELL;if(l>90||l<4)continue;let e=Math.abs(l-want)+(los(P.pos,p)?6:0)+rand(1.5);for(const b of ACT)if(b!==a&&b.placed)e+=4*Math.max(0,3-dist2(b.M.pos,p)/3);if(e<bd){bd=e;best=p}}
  a.M.pos.copy(best||V(cc(6),0,cc(6)));a.M.yaw=rand(6.28);a.placed=true;for(let i=0;i<40;i++){a.M.fix=0;duck(a,.05)}a.M.fix=0;a.M.look.copy(a.M.pos).setY(2);plant(a)}
export function thinkAll(dt){
  S.noise=P.noise>0?{r:P.noise,x:P.nx,z:P.nz}:null;P.noise=0;let near=0;S.bodies.length=0;
  for(const a of ACT){a.steered=false;sense(a,dt);duck(a,dt);if(P.hide&&!a.hidWas)a.sawHide=(a.st==='chase'||a.st==='stare')&&a.see0;a.hidWas=!!P.hide;if(!P.hide)a.sawHide=false;a.see0=a.see&&a.dist<7;
    const l=L.lamps.find(l=>l.on&&Math.hypot(l.x-a.M.pos.x,l.z-a.M.pos.z)<3.4);a.lampLit=!!l;const o=S.unseen?idle(a,dt):MIND[a.id](a,dt);settle(a,o,dt);a.M.state=a.st==='stare'||a.st==='strike'?'stare':a.st==='chase'||a.st==='fetch'?'chase':'roam';stand(a,dt)
    const q=a.st==='heap'?0:clamp(1-(a.dist-1.5)/11)*(a.see?1:.55)*(a.st==='held'?.3:1);near=Math.max(near,q)}
  S.near=damp(S.near,near,near>S.near?4:1.2,dt)}
/** Moves the body itself and lets the room know where it is: contact shadows, bounced light, headlamp, glow. */
export function stand(a,dt){const M=a.M;animate(a,dt,a.frozen);a.headP=a.man.B('head').getWorldPosition(V());const h=a.man.holder,m=M.melt||0;if(m>.001){h.scale.set(a.K.sc*(1+m*.22),a.K.sc*(1-m*.93),a.K.sc*(1+m*.22));h.position.set(-M.pos.x*m*.22,0,-M.pos.z*m*.22);h.updateMatrixWorld(true)}else h.position.set(0,0,0);h.visible=m<.965;S.bodies.push({x:M.pos.x,z:M.pos.z,top:Math.max(.2,(M.top||2.8)*(1-m))})}
const O=V(),BS=[['footL',0,-.04,.05,.1],['footR',0,-.04,.05,.1],['shinL',0,-.3,0,.075],['shinR',0,-.3,0,.075],['handL',0,-.08,0,.06],['handR',0,-.08,0,.06],['chest',0,0,0,.19],['head',0,.1,0,.13]];
export function shadowsOfBodies(){const U=GIU.uBody.value;for(let k=0;k<2;k++){const a=ACT[k];for(let i=0;i<8;i++){const u=U[k*8+i];if(!a||a.st==='heap'){u.set(0,-99,0,.01);continue}const [b,x,y,z,r]=BS[i];a.man.B(b).localToWorld(O.set(x,y,z));u.set(O.x,O.y,O.z,r*a.K.sc)}}
  const f=ACT.find(a=>a.id==='foreman');headlamp.visible=!!f&&f.man.holder.visible;if(headlamp.visible){const h=f.man.B('head');h.localToWorld(headlamp.position.set(0,.28,.24));const d=V(0,-.14,1).applyQuaternion(h.getWorldQuaternion(new THREE.Quaternion())).normalize();headlamp.target.position.copy(headlamp.position).add(d);headlamp.target.updateMatrixWorld();headlamp.intensity=46*(Math.random()<.02?.4:1);f.man.lamp.material.color.setRGB(9,7.4,5)}
  const s=ACT.find(a=>a.id==='source'),near=((L&&L.glows)||[]).map(p=>({p,d:Math.hypot(p.x-cam.position.x,p.z-cam.position.z)})).sort((a,b)=>a.d-b.d);let n=0;if(s){const G=GLOWS[n++];s.man.B('chest').getWorldPosition(G.position);G.position.addScaledVector(V(Math.sin(s.M.yaw),0,Math.cos(s.M.yaw)),.42);G.color.setRGB(.16,.46,1);G.intensity=(2.6+.9*Math.sin(S.T*1.9)+.4*Math.sin(S.T*7.3));G.distance=9;G.visible=true;s.man.glow.value=1}
  for(;n<2;n++){const G=GLOWS[n],q=near[n-(s?1:0)];G.visible=!!q;if(q){G.position.copy(q.p).setY(q.p.y+.2);G.color.setRGB(.16,.5,1);G.intensity=1.5+.3*Math.sin(S.T*2.7+n);G.distance=6}}}
