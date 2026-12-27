// SILO 5: you. A body camera on a chest that breathes, a light in a hand that lags behind the turn, boots that make noise.
import { THREE, S, OPT, V, Q, qE, rand, clamp, lerp, sstep, damp, drift, cam, rtHDR } from './core.js';
import { CELL, g, hit, collide, ceilAt, inside } from './grid.js';
import { torch, dust, lampPool, amb, LV } from './light.js';
import { lampOffset, tickHands, showHands, H } from './hands.js';
import { sp1 } from './walk.js';
import { L } from './level.js';
export const EYE=1.5,CROUCH=.92;
export const P={pos:V(),vel:V(),ty:0,tp:0,yaw:0,pitch:0,vy:0,vp:0,phase:0,h:EYE,stam:1,torch:true,kick:0,kv:0,roll:0,fy:0,fp:0,fvy:0,fvp:0,run:0,noise:0,nx:0,nz:0,step:0,v:0,cr:false,dose:0,hide:null,trail:[],bolts:3,use:null,aim:null,pull:null,lampP:V(),lampD:V(0,0,-1),torchI:1,flick:1,black:0,battery:1};
/** Something made a sound that carries this many metres. */
export function makeNoise(r,x=P.pos.x,z=P.pos.z){if(r>P.noise){P.noise=r;P.nx=x;P.nz=z}}
export const HOOK={step(){},land(){}};
export function spring(o,x,v,target,w,z,dt){const n=Math.max(1,Math.ceil(dt/.008));for(let i=0;i<n;i++){const h=dt/n;o[v]+=((target-o[x])*w*w-2*z*w*o[v])*h;o[x]+=o[v]*h}}
export function movePlayer(dt,mv,wantRun,cr){
  if(P.endless)P.stam=1;if(P.fly){const s=Math.sin(P.yaw),c=Math.cos(P.yaw),v=(wantRun?9:4)*dt;P.pos.x+=(-s*mv.y+c*mv.x)*v;P.pos.z+=(-c*mv.y-s*mv.x)*v;P.h=clamp(P.h+P.up*v*.7,.2,30);P.vel.set(0,0,0);P.v=damp(P.v,0,8,dt);P.run=0;P.cr=false;return}
  if(P.hide){P.vel.set(0,0,0);P.v=damp(P.v,0,8,dt);P.run=0;P.stam=clamp(P.stam+dt/7);P.pos.lerp(P.hide.in,1-Math.exp(-7*dt));P.h=damp(P.h,EYE-.02,6,dt);return}
  const f=mv.y,s=mv.x,l=Math.min(1,Math.hypot(f,s)),on=l>.05;P.cr=cr;
  if(P.stam<=0)P.tired=true;if(P.stam>.35)P.tired=false;const run=wantRun&&f>.2&&!cr&&!P.tired;
  P.stam=clamp(P.stam+(run?-dt/9.5:dt/(on?15:8)));P.run=damp(P.run,run?1:0,4,dt);
  const wade=L&&L.def.water?.82:1,sp=on?(cr?.98:run?3.85:1.85)*(f<-.1?.78:1)*wade*l:0,k=on?(run?4.2:6):8,q=Math.hypot(f,s)||1,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
  const pl=!on&&P.pull;P.vel.x=damp(P.vel.x,pl?pl.x:(-sy*f+cy*s)/q*sp,k,dt);P.vel.z=damp(P.vel.z,pl?pl.z:(-cy*f-sy*s)/q*sp,k,dt);
  const ox=P.pos.x,oz=P.pos.z;P.pos.addScaledVector(P.vel,dt);collide(P.pos,.27);
  const v=Math.hypot(P.pos.x-ox,P.pos.z-oz)/Math.max(dt,1e-4);P.v=damp(P.v,v,10,dt);
  const stride=lerp(.68,1.12,sstep(1.6,3.6,P.v))*(cr?.8:1);P.phase+=v*dt/stride*Math.PI;
  const st=Math.floor(P.phase/Math.PI);if(st!==P.step){P.step=st;if(P.v>.35){const e=clamp(P.v/3.6);P.kv-=(.13+.42*e)*(cr?.4:1);HOOK.step(cr?.25:.35+.65*e,st&1,P.v);const loud=(L&&L.def.loud)||1;makeNoise((cr?1.6:run?13:5.2)*loud);P.trail.push([P.pos.x,P.pos.z,S.T]);if(P.trail.length>900)P.trail.splice(0,300)}}
  P.h=damp(P.h,cr?CROUCH:EYE,6,dt)}
export function bodyCam(dt){
  const w=lerp(34,8.5,OPT.smooth);spring(P,'yaw','vy',P.ty,w,.95,dt);spring(P,'pitch','vp',P.tp,w,.95,dt);spring(P,'kick','kv',0,17,.5,dt);
  const Y=OPT.sway,a=sstep(.15,1.6,P.v),e=sstep(1.6,3.6,P.v),amp=(a*(1+1.9*e))*Y,ph=P.phase,T=S.T,fear=clamp(S.near);
  const lat=Math.sin(ph)*.016*amp,ver=Math.cos(ph*2)*.011*amp+P.kick*.55*Y,tired=clamp(1-P.stam+.35*fear),br=Math.sin(T*(1.5+2.6*tired));
  const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),strafe=P.vel.x*cy-P.vel.z*sy;
  {const fv=-(P.vel.x*sy+P.vel.z*cy),ac=(fv-(P.fv||0))/Math.max(dt,1e-3);P.fv=fv;P.acS=damp(P.acS||0,clamp(ac,-14,14),10,dt);P.su=P.su||{x:0,v:0};const n=Math.max(1,Math.ceil(dt/.008));for(let i=0;i<n;i++)sp1(P.su,-P.acS*.0052,9,.38,dt/n)}
  P.roll=damp(P.roll,clamp(-P.vy*.018-strafe*.012,-.09,.09),7,dt);const tr=fear*fear*.0035;
  cam.position.set(P.pos.x+cy*lat+drift(T*.5,1)*.006*Y,P.h+ver+br*(.004+.009*tired)*Y,P.pos.z-sy*lat+drift(T*.5,2)*.006*Y);
  cam.rotation.set(P.pitch+(Math.cos(ph*2+.6)*.006*amp-P.kick*.35*Y+drift(T*.7,3)*.0065*Y+br*(.003+.009*tired)*Y+P.su.x*Y)+drift(T*13,21)*tr,P.yaw+(Math.sin(ph+.4)*.0095*amp+drift(T*.6,4)*.0075*Y)+drift(T*12,22)*tr,P.roll+Math.sin(ph+.2)*.0085*amp+drift(T*.45,5)*.007*Y)}
/** The hand with the light. face: when something has you, the light points at it. */
export function torchHand(dt,near=0,face=null){
  spring(P,'fy','fvy',P.ty,11.5,.50,dt);spring(P,'fp','fvp',P.tp,11.5,.50,dt);const T=S.T,w=sstep(.2,2,P.v);
  const show=!face&&!P.hide&&S.state!=='title'&&S.state!=='end';showHands(show);const o_=H.ok?lampOffset(P,dt,near):{x:0,y:0,z:0,roll:0,pitch:0,yaw:0};
  const y=P.fy+o_.yaw+drift(T*.9,11)*.02+Math.sin(P.phase+1)*.02*w*(1+P.run*2),p=P.fp+o_.pitch-.035+drift(T*.8,12)*.018+Math.cos(P.phase*2)*.012*w*(1+P.run*2),d=V(-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p));
  // working on something: the light goes half way to the hand that is doing the work
  {const u=P.use,h=H.left&&H.left.hold;P.lk=damp(P.lk||0,u&&u.grip&&h?1:0,7,dt);if(u&&h){const q=V(u.p.x,u.p.y,u.p.z).lerp(h,.62);if(!P.lp)P.lp=q;else P.lp.lerp(q,1-Math.exp(-5*dt))}else if(P.lk<.02)P.lp=null;if(P.lp&&P.lk>.02&&!face)d.lerp(V(P.lp.x-cam.position.x,P.lp.y-cam.position.y+.1,P.lp.z-cam.position.z).normalize(),.85*P.lk).normalize()}
  P.black=Math.max(0,P.black-dt);const dead=P.black>0;P.flick=dead?(Math.random()<.06?rand(.05,.25):0):near>.1&&Math.random()<dt*near*7?rand(.05,.6):damp(P.flick,1,14,dt);
  P.torchI=damp(P.torchI,P.torch?1:0,40,dt);S.torch=P.torchI*P.flick>.3;
  if(face){torch.position.copy(cam.position).add(V(0,-.17,0)).addScaledVector(V(Math.cos(P.yaw),0,-Math.sin(P.yaw)),.13);d.copy(face).sub(torch.position).normalize();torch.intensity=2.4*P.torchI*(Math.random()<.1?.3:1)}
  else{const rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw),fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),ox=.135+o_.x,f0=.44-o_.z;
    const m=P.use,room=m&&m.p?clamp((Math.hypot(m.p.x-P.pos.x,m.p.z-P.pos.z)-(m.thick||0)-.27)/f0,.12,1):1; // and back from the machine in front of you
    P.ext=damp(P.ext??1,P.hide?.12:Math.min(room,Math.max(.12,hit(P.pos.x,P.pos.z,P.pos.x+rx*ox+fx*(f0+.1),P.pos.z+rz*ox+fz*(f0+.1),.05)-.05)),14,dt);const k=P.ext,o=k<.6?ox*lerp(.2,1,k/.6):ox;
    torch.position.set(cam.position.x+rx*o+fx*f0*k,cam.position.y-.185+o_.y+.05*Math.sin(p),cam.position.z+rz*o+fz*f0*k);torch.intensity=95*OPT.lamp*P.torchI*P.flick*lerp(.22,1,sstep(.1,.95,k))}
  torch.target.position.copy(torch.position).add(d);torch.target.updateMatrixWorld();
  if(show&&H.ok){H.m.emissiveIntensity=.5*P.torchI*P.flick;P.lampP.copy(torch.position);tickHands(P,dt,near,d,P.roll*.8+o_.roll-.1)}
  const u=dust.material.uniforms;u.uT.value=T;u.uC.value.copy(cam.position);u.uL.value.copy(torch.position);u.uD.value.copy(d);u.uI.value=torch.intensity*.4*Math.min(1.6,LV.haze);u.uH.value=rtHDR.height}
/** The lamps that still have some life in them: only the nearest two throw real light. */
export function lampsTick(dt,cut=0){const T=S.T;if(!L)return;const near=L.lamps.map(l=>({l,d:Math.hypot(l.x-P.pos.x,l.z-P.pos.z)})).sort((a,b)=>a.d-b.d);
  for(const l of L.lamps){const s=Math.sin(T*3.1+l.seed)*Math.sin(T*7.7+l.seed*2)*Math.sin(T*1.3+l.seed*3),on=(l.off||cut?0:1)*(l.kind<.4?s>-.25?1:.04:l.kind<.75?s>.35?rand(.5,1):.02:l.kind<2?.55:l.red?.28+.72*(.5+.5*Math.sin(T*1.5+l.seed))**1.6:1);l.v=damp(l.v,on,30,dt);l.mat.emissiveIntensity=l.v*5*l.power;l.on=!l.red&&on>.3}
  lampPool.forEach((q,i)=>{const n=near[i];if(!n){q.intensity=0;return}q.position.set(n.l.x,n.l.h-.13,n.l.z);q.target.position.set(n.l.x,0,n.l.z+.001);q.target.updateMatrixWorld();q.color.setHex(n.l.color);q.distance=Math.max(9,n.l.h*2.4);q.intensity=n.l.v*9*n.l.power*Math.max(1,(n.l.h/3.2)**1.6)*(1-sstep(12,18,n.d))})}
export function placePlayer(i,j,yaw){Object.assign(P,{ty:yaw,yaw,fy:yaw,tp:0,pitch:0,fp:0,vy:0,vp:0,fvy:0,fvp:0,stam:1,torch:true,noise:0,h:EYE,v:0,kick:0,kv:0,tired:false,hide:null,trail:[],black:0,run:0,fv:0,acS:0});P.pos.set((i+.5)*CELL,0,(j+.5)*CELL);P.vel.set(0,0,0)}
