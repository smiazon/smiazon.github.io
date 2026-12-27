// SILO 5: how they move. Nothing here is keyframed: feet are planned, the pelvis is a sprung weight on top of them,
// the spine follows, the arms hang and hit walls. The same code walks every body at any size.
import { THREE, S, V, Q, qE, rand, clamp, lerp, sstep, damp, drift, wrap, cam } from './core.js';
import { J, setJ, PAR, HC } from './sculpt.js';
import { collide as hitWalls, ceilAt as roof } from './grid.js';
// one body is worked on at a time; use(a) says whose turn it is
export let WHO=null,man=null,K=null,M=null,PH=null,MQ=null;
export const use=a=>{WHO=a;man=a.man;K=a.K;M=a.M;PH=a.PH;MQ=a.MQ;setJ(man.J)};
const ID=Q(),EY=V();let loose_=false; // everything in this file happens at scale 1: the world is shrunk to fit the body, then put back
const collide=(p,r)=>{if(loose_)return;const s=K.sc;p.x*=s;p.z*=s;hitWalls(p,r*s,true);p.x/=s;p.z/=s},ceilAt=(x,z)=>loose_?99:roof(x*K.sc,z*K.sc)/K.sc;
export const newBody=(man,voice)=>({id:man.kind,man,K:man.K,v:voice,MQ:{},PH:{},M:{pos:V(),yaw:0,speed:0,v:V(),lean:.25,hip:1.55,arms:0,jaw:0,tilt:0,look:V(),w:0,vel:V(),state:'hide',t:0,goal:null,lost:0,feet:null,twitch:0,cover:0,raise:0,duck:0,fix:0,caughtT:0,face:V(),top:2.8}});
function setQ(n,q){MQ[n]=q;const p=PAR[n];man.B(n).quaternion.copy(p?MQ[p].clone().invert().multiply(q):q)}
function modelPos(n){return man.root.worldToLocal(man.B(n).getWorldPosition(V()))}
// Locomotion is simulated, not keyframed. The feet are planned from where the body is about to be,
// the pelvis is a sprung mass vaulting over whichever leg carries the load, the spine and head are
// loose inverted pendulums on top of it, and the arms are particle chains that hang, swing and hit walls.
// Leg 0 is the bad leg: stiff, dragged, swung round from the hip. Leg 1 does the work.
const S1=()=>({x:0,v:0});
export function sp1(o,target,w,z,h){o.v+=((target-o.x)*w*w-2*z*w*o.v)*h;o.x+=o.v*h;return o.x}
function resetFeet(){
  const r=V(Math.cos(M.yaw),0,-Math.sin(M.yaw)),f=V(Math.sin(M.yaw),0,Math.cos(M.yaw));
  M.feet=[1,-1].map((s,i)=>({p:M.pos.clone().addScaledVector(r,s*.11).addScaledVector(f,i?.07:-.06),v:V(),a:V(),q:V(),t:1,dur:1,y:0,yaw:M.yaw+s*.12,vy:0,hold:1,load:1,pit:S1(),lift:0}));
  Object.assign(PH,{x:S1(),y:{x:1.45,v:0},z:S1(),roll:S1(),pyaw:{x:M.yaw,v:0},pitch:{x:.25,v:0},side:S1(),twist:S1(),nx:S1(),ny:S1(),nr:S1(),jaw:S1(),clav:[S1(),S1()],arms:null,pv:V(),acc:V(),hv:V(),hp:null,gait:S1(),buckle:0,nextB:rand(5,12),hair:V(0,-1,0),hairv:V(),I:0,Is:0,af:V(),canes:[1,-1].map((s,i)=>{const p=M.pos.clone().addScaledVector(r,s*.4).addScaledVector(f,.12);return{p,p0:p.clone(),q:p.clone(),t:1,dur:.5,y:0,hold:1}})});M.w=0;M.vel=V()}
const bump=(t,a,b)=>sstep(0,a,t)*sstep(1,b,t);
function updateFeet(dt){
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n,sp=M.speed,w=M.w||0;
  const g_=K.g,dk=M.duck||0;const creep=1-sstep(.35,1.0,sp),run=sstep(2,3.1,sp),mv=sstep(.06,.3,sp),turn=Math.abs(w)*(1-run*.6);
  const vel=V(Math.sin(M.yaw)*sp,0,Math.cos(M.yaw)*sp);
  const ra=vel.clone().sub(M.vel).multiplyScalar(1/Math.max(dt,1e-3)).clampLength(0,14);M.vel.copy(vel);
  if((PH.nextB-=dt)<0){PH.nextB=rand(4,11);PH.buckle=1;M.twitch=1} // now and then the bad knee gives
  PH.buckle=Math.max(0,PH.buckle-dt*2.2);
  for(let k=0;k<n;k++){
    const c=Math.cos(M.yaw),s_=Math.sin(M.yaw),R=V(c,0,-s_),F=V(s_,0,c);
    let any=false;
    M.feet.forEach((ft,i)=>{const s=i?-1:1,bad=i===0,o=M.feet[1-i];
      const wid=lerp(.12,.055,sstep(.4,3,sp))+(bad?.025:0)+.03*creep+(g_.wide||0),reach=Math.min(.58,(.17+.215*sp)*g_.reach)*(bad?.8:1.12);
      if(ft.t<1){
        ft.t=Math.min(1,ft.t+h/ft.dur);const left=(1-ft.t)*ft.dur,ya=M.yaw+w*(left+.22/(.5+sp)),r2=V(Math.cos(ya),0,-Math.sin(ya)),f2=V(Math.sin(ya),0,Math.cos(ya));
        ft.q.copy(M.pos).addScaledVector(vel,left).addScaledVector(r2,s*wid+PH.x.x*.3).addScaledVector(f2,reach*mv);
        // re-planned minimum-jerk swing, so a foot in the air bends smoothly toward a target that moves
        const T_=Math.max(left,.045);for(const ax of ['x','z']){const e=ft.q[ax]-ft.p[ax],j=(60*e/T_**3-36*ft.v[ax]/T_**2-9*ft.a[ax]/T_);ft.a[ax]=clamp(ft.a[ax]+j*h,-90,90);ft.v[ax]+=ft.a[ax]*h;ft.p[ax]+=ft.v[ax]*h}
        const hgt=bad?lerp(lerp(.045,.03,sstep(.4,1.2,sp)),.17,run):lerp(lerp(.27,.10,sstep(.3,1.1,sp)),.24,run);
        // creeping: the foot is lifted high, hangs there, then is set down with care
        ft.y=hgt*lerp(16*ft.t*ft.t*(1-ft.t)*(1-ft.t),bump(ft.t,.38,.68),creep)*lerp(.45,1,Math.max(mv,.0));
        ft.lift=(bad?lerp(.10,.17,sstep(.4,1.6,sp))*(1-run*.6):.015+.05*creep)*Math.sin(Math.PI*ft.t)**2;
        ft.yaw+=wrap(ya+s*(bad?.3:.08)-ft.yaw)*(1-Math.exp(-h*9));
        ft.hold=0;
        if(ft.t>=1){ft.y=0;ft.lift=0;ft.v.set(0,0,0);ft.a.set(0,0,0);
          const hitv=(.1+.21*sp)*(bad?.55:1.25)*lerp(1,.25,creep)*g_.lift;PH.I+=hitv;PH.Is+=s*hitv;WHO.v.step(sp,bad)}}
      else{ft.hold+=h;any=true;
        const e=ft.p.clone().sub(M.pos).addScaledVector(R,-s*wid),al=e.dot(F),la=Math.abs(e.dot(R)),ty=Math.abs(wrap(M.yaw+s*.1-ft.yaw));
        const need=mv>.4?(al<-reach*(bad?.72:1.0)||ty>.75||la>.24):(e.length()>.15||ty>.42);
        if(need&&ft.hold>.05&&(o.t>=1&&o.hold>lerp(.09,.0,sstep(.8,2.2,sp))||sp>2.2&&o.t>.8)){ft.t=0;ft.v.set(0,0,0);ft.a.set(0,0,0);
          const d=sp<.35?1.0:sp<1?lerp(1.0,.66,(sp-.35)/.65):sp<2?lerp(.66,.44,sp-1):lerp(.44,.3,clamp((sp-2)/1.4));
          ft.dur=(mv>.4?d*(bad?1.12:.94):lerp(.62,.4,clamp(turn)))*g_.dur*rand(.95,1.06);PH.y.v+=.12*run}}
      ft.load+=((ft.t>=1?1:0)-ft.load)*(1-Math.exp(-h*(7+4*sp)))});
    // canes and crutches are extra feet: each one travels with the leg on the other side
    for(const i of K.canes){const c=PH.canes[i],s=i?-1:1,o=M.feet[1-i],le=(1-c.t)*c.dur,grab_=M.state==='caught',ya=M.yaw+w*(le+.2),r2=V(Math.cos(ya),0,-Math.sin(ya)),f2=V(Math.sin(ya),0,Math.cos(ya)),out=grab_?.42:.37+.06*run+.1*dk,fr=grab_?.95:.1+.32*dk+Math.min(.5,.17+.2*sp)*mv;
      c.q.copy(M.pos).addScaledVector(vel,c.t<1?le:0).addScaledVector(r2,s*out).addScaledVector(f2,fr);
      if(c.t<1){c.t=Math.min(1,c.t+h/c.dur);const e=c.t*c.t*c.t*(c.t*(6*c.t-15)+10);c.p.lerpVectors(c.p0,c.q,e);collide(c.p,.03);c.y=(.07+.1*run+(grab_?.25:0))*Math.sin(Math.PI*c.t);if(c.t>=1){c.y=0;c.hold=0;WHO.v.cane(sp)}}
      else{c.hold+=h;const e=c.p.clone().sub(M.pos),al=e.dot(F),la=e.dot(R)-s*out;
        if(c.hold>.08&&(grab_?c.hold>9||M.caughtT<.05:mv>.4?(o.t<.25&&al<.12||al<-.42||Math.abs(la)>.34):Math.hypot(al-fr,la)>.24)){c.t=0;c.p0.copy(c.p);c.dur=grab_?.2:mv>.4?clamp(o.dur*.92,.24,.9):.42}}}
    // footfall shock travels up the body over a few hundredths of a second
    {const e=1-Math.exp(-h*20),q=PH.I*e,z=PH.Is*e;PH.I-=q;PH.Is-=z;PH.y.v-=q;PH.pitch.v+=q*.9;PH.side.v+=z*.8;PH.nx.v+=q*2.4;PH.nr.v-=z*1.3;PH.jaw.v+=q*5}
    // pelvis: rides up over a straight leg, sinks onto a bent one
    const A=M.feet[0],B=M.feet[1],W=A.load+B.load+1e-4;let ty=0,tx=0,tz=0;
    [A,B].forEach((ft,i)=>{const s=i?-1:1,e=ft.p.clone().sub(M.pos),x=e.dot(R),z=e.dot(F)-.0,dx=x-(PH.x.x+s*.085),dz=z-PH.z.x;
      const len=(i?lerp(1.435,1.37,sstep(.5,2.6,sp)):lerp(1.45,1.415,run)-.12*(4*PH.buckle*(1-PH.buckle))**2)-(1.55-M.hip)-.05*creep*mv-.5*dk;
      ty+=ft.load*(.1+Math.sqrt(Math.max(.5,len*len-dx*dx-Math.min(dz*dz,.3))));tx+=ft.load*x;tz+=ft.load*z});
    ty/=W;tx/=W;tz/=W;
    // sink in time for the foot that is about to land ahead of him
    M.feet.forEach((ft,i)=>{const s=i?-1:1,sw=ft.t<1,tau=sw?(1-ft.t)*ft.dur:0,e=(sw?ft.q:ft.p).clone().sub(M.pos).addScaledVector(vel,-tau),z=e.dot(F)-PH.z.x,x=e.dot(R)-(PH.x.x+s*.085);
      if(z>0){const y=.1+Math.sqrt(Math.max(.4,2.05-z*z-x*x));ty=lerp(ty,Math.min(ty,y),sw?sstep(.25,.8,ft.t):1)}});const o0={x:PH.x.v,y:PH.y.v,z:PH.z.v};
    PH.g=(PH.g??1)+((any||run<.2?1:0)-(PH.g??1))*(1-Math.exp(-h*22));{const w_=lerp(13,14.5,run);PH.y.v+=(PH.g*((ty-PH.y.x)*w_*w_-w_*1.05*PH.y.v)-(1-PH.g)*6.5)*h;PH.y.x+=PH.y.v*h}
    sp1(PH.x,tx*lerp(.8,.45,run)+.018*drift(S.T*.35,31)*(1-mv),lerp(6,11,run),.62,h);
    sp1(PH.z,clamp(tz*.3,-.12,.12)-.02*creep-.26*dk,9,.7,h);
    PH.acc.set((PH.x.v-o0.x)/h,(PH.y.v-o0.y)/h,(PH.z.v-o0.z)/h);
    PH.af.lerp(PH.acc.clone().add(V(ra.dot(R),0,ra.dot(F))),1-Math.exp(-h*16));const ax=PH.af.x,az=PH.af.z,dl=(A.load-B.load)/W;
    sp1(PH.roll,dl*lerp(.1,.17,sstep(.3,1.5,sp))*(1-.4*run)*g_.roll,9,.55,h); // the unsupported hip drops
    const fy=M.yaw+clamp((wrap(A.yaw-.2-M.yaw)+wrap(B.yaw+.08-M.yaw))*.5,-.6,.6)+(A.p.clone().sub(B.p).dot(F))*-.28;
    PH.pyaw.x+=Math.PI*2*Math.round((fy-PH.pyaw.x)/(Math.PI*2));sp1(PH.pyaw,fy,8,.75,h);
    // torso: thrown by the hips, leans into turns, straightens late
    sp1(PH.pitch,Math.min(1.5,Math.max(M.lean,.1*dk)+dk*1.12+.05*Math.sin(S.T*.43)*(1-run)*g_.loose),5.2*g_.stiff,.42+.2*dk,h);PH.pitch.v-=clamp(az,-25,25)*.028*h*6*g_.loose;
    sp1(PH.side,-clamp(w*sp*.12+w*.06*(1-mv),-.38,.38)-dl*lerp(.07,.15,sstep(.3,1.4,sp))*g_.side+.03*drift(S.T*.3,33),5.6*g_.stiff,.38,h);PH.side.v+=clamp(ax,-25,25)*.02*h*6*g_.loose;
    sp1(PH.twist,clamp(w*.22,-.5,.5)+(A.p.clone().sub(B.p).dot(F))*lerp(.2,.42,sstep(.4,2,sp)),5.4,.45,h);
    sp1(PH.jaw,0,11,.22,h);[0,1].forEach(i=>sp1(PH.clav[i],clamp(PH.acc.y*-.006,-.1,.1),12,.3,h));
  }}
function limb(up,lo,target,pole,ext){ // two-bone IK in model space
  const H=modelPos(up),a=V(...J[lo]).sub(V(...J[up])),b=V(...J[ext]).sub(V(...J[lo])),la=a.length(),lb=b.length();
  const d=target.clone().sub(H),L=clamp(d.length(),.2,la+lb-.004);d.normalize();
  const A=(la*la+L*L-lb*lb)/(2*L),h=Math.sqrt(Math.max(0,la*la-A*A)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  const K=d.clone().multiplyScalar(A).addScaledVector(p,h),T=d.multiplyScalar(L);
  const fr=(x,y)=>{const X=x.clone().normalize(),Z=X.clone().cross(y).normalize(),Y=Z.clone().cross(X);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z))};
  const rp=V(0,0,1);
  setQ(up,fr(K,p).multiply(fr(a,rp).invert()));setQ(lo,fr(T.sub(K),p).multiply(fr(b,rp).invert()))}
const yawQ=y=>Q().setFromAxisAngle(V(0,1,0),y);
const LC=1.08; // grip to tip
function poseCanes(inv){man.root.updateMatrixWorld(true);const iq=Q().setFromRotationMatrix(inv);
  for(const i of K.canes){const c=PH.canes[i],o=man.cane[i],k=i?-1:1,H=man.B(i?'handR':'handL'),hs=K.hand?K.hand[i]:1,g=H.localToWorld(V(-.03*k*hs,-.135*hs,.004)),t=c.p.clone();t.y=c.y;const d=t.sub(g),l=d.length();
    const z=V(Math.sin(M.yaw),0,Math.cos(M.yaw)),y=d.clone().multiplyScalar(-1/l),x=y.clone().cross(z).normalize();z.copy(x).cross(y);
    const q=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));o.g.position.copy(g).applyMatrix4(inv);o.g.quaternion.copy(iq).multiply(q);{const w=K.caneW||1;o.g.scale.set(w,clamp(l/LC,.8,1.15),w)}
    if(o.up){const e=man.B(i?'foreR':'foreL').getWorldPosition(V()).sub(H.getWorldPosition(V())).normalize(),b=e.clone().cross(z).normalize(),w=b.clone().cross(e);o.up.position.copy(o.g.position);o.up.quaternion.copy(iq).multiply(Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(b,e,w)))}}}
// both eyes stay locked on the lens; every so often they twitch
function aimEyes(dt){const h=man.B('head'),c=h.worldToLocal(EY.clone());if((PH.sn=(PH.sn||0)-dt)<0){PH.sn=rand(.06,.9);PH.sx=rand(-.03,.03);PH.sy=rand(-.04,.04)}
  for(const e of [man.eye,man.eye2]){if(!e)continue;const d=c.clone().sub(e.position);e.rotation.set(clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.85,.85)+(PH.sx||0),clamp(Math.atan2(d.x,d.z),-1.05,1.05)+(PH.sy||0),0,'YXZ')}}
// eyes and glasses throw the flashlight straight back at the camera
function glint(){if(!man.eye)return;const e=man.B('head').getWorldPosition(V()).add(V(0,.12,0)),d=EY.clone().sub(e),l=d.length(),lit=(S.torch?1:0)*(M.see===false?0:1)*clamp(cam.getWorldDirection(V()).dot(d.clone().multiplyScalar(-1/l))*4-2.9);d.multiplyScalar(1/l);
  const n=V(0,0,1).applyQuaternion(man.B('head').getWorldQuaternion(Q())),f=Math.max(0,n.dot(d)),far=sstep(2,7,l);
  man.eye.material.emissiveIntensity=man.lit?3+1.5*Math.sin(S.T*2.1):(man.dull?0:.012*(S.torch?1:.4))+lit*f*f*far*(man.dull?.12:.42);if(man.eye2)man.eye2.material.emissiveIntensity=man.eye.material.emissiveIntensity;
  if(man.lens)man.lens.forEach((o,i)=>{const g=lit*Math.pow(Math.max(0,V(i?-.16:.16,0,1).normalize().applyQuaternion(man.B('head').getWorldQuaternion(Q())).dot(d)),10)*sstep(.7,2.4,l);o.material.emissiveIntensity=g*.05;o.material.opacity=.07+.05*g})}
// highest point of head and back, for low ceilings
function measureTop(){const v=V();let t=0;const at=(b,x,y,z)=>{v.set(x,y,z);man.B(b).localToWorld(v);if(v.y>t)t=v.y},h=HC[1]-J.head[1];
  const w_=K.hw||.08;for(const [x,z] of [[0,-.02],[w_,-.02],[-w_,-.02],[0,.08],[0,-.12]])at('head',x,h+(x||z>.05||z<-.1?K.top*.75:K.top),z);if(man.hat)for(const a of [0,1,2,3,4,5,6,7])at('head',.175*Math.sin(a*.785),h+.09,.2*Math.cos(a*.785));
  at('neck',0,.1,-.07);at('chest',0,.24,-.13);at('chest',0,0,-.15);if(K.back){at('chest',0,.3,-.28);at('chest',.1,.05,-.31);at('chest',-.1,.05,-.31)}for(const s of 'LR')at('arm'+s,0,.07,0);M.top=t}
function armSim(dt,inv){
  const sp=M.speed,run=sstep(2,3.1,sp),dk=M.duck||0;
  if(!PH.arms)PH.arms=[0,1].map(()=>null);
  [['L',1],['R',-1]].forEach(([s,k],i)=>{
    const Sw=man.B('arm'+s).getWorldPosition(V()),Lu=V(...J['fore'+s]).distanceTo(V(...J['arm'+s])),Lf=V(...J['hand'+s]).distanceTo(V(...J['fore'+s])),Lh=.34;
    // where the muscles would like the arm to be; gravity and momentum decide how close it gets
    const cane=K.canes.includes(i),up=!cane&&K.raise?M.raise||0:0,reachA=cane?0:M.arms,rc=cane?.85:Math.max(reachA,up);
    const nz=drift(S.T*.8,k+3),q=yawQ(M.yaw+PH.twist.x*.5).multiply(qE(lerp(lerp(-.08,.5,run)-.1*k*(1-run),-1.35+.12*nz,rc),0,k*lerp(.10+.1*run,.16,rc)));
    const fq=q.clone().multiply(qE(lerp(k>0?-.35:-.16-.35*run,-.35+.15*nz,rc),0,0)),D=V(0,-1,0);
    const tE=Sw.clone().addScaledVector(D.clone().applyQuaternion(q),Lu),tW=tE.clone().addScaledVector(D.clone().applyQuaternion(fq),Lf);
    if(reachA>.05&&M.see){const g=EY.clone().addScaledVector(V(Math.cos(M.yaw),0,-Math.sin(M.yaw)),k*.17).add(V(0,-.05,0)),d=g.sub(Sw),l=d.length();tW.lerp(Sw.clone().addScaledVector(d,Math.min(1,(Lu+Lf)*.93/l)),reachA*.8)}
    const sd_=V(Math.cos(M.yaw),0,-Math.sin(M.yaw)),fd_=V(Math.sin(M.yaw),0,Math.cos(M.yaw)),bend=(W_,pole)=>{const d=W_.clone().sub(Sw),l=clamp(d.length(),.3,(Lu+Lf)*.985);d.normalize();const A_=(Lu*Lu+l*l-Lf*Lf)/(2*l),h_=Math.sqrt(Math.max(0,Lu*Lu-A_*A_));pole.addScaledVector(d,-pole.dot(d)).normalize();return [Sw.clone().addScaledVector(d,A_).addScaledVector(pole,h_),Sw.clone().addScaledVector(d,l)]};
    if(up>.01){ // flat palm to the ceiling, leaning over you
      const W_=Sw.clone().addScaledVector(sd_,k*.62).addScaledVector(fd_,.3);collide(W_,.12);W_.y=Math.min(ceilAt(W_.x,W_.z)-.16,Sw.y+.95);const [e,w]=bend(W_,sd_.clone().multiplyScalar(k).add(V(0,-.3,0)));tE.lerp(e,up);tW.lerp(w,up)}
    if(M.cover>.01&&!cane){const h=man.B('head').getWorldPosition(V()),W_=h.addScaledVector(fd_,.185).addScaledVector(sd_,k*.05).add(V(0,-.24+.012*Math.sin(S.T*5.1+k),0)),[e,w]=bend(W_,sd_.clone().multiplyScalar(k*.28).add(V(0,-1,0)).addScaledVector(fd_,.35));tE.lerp(e,M.cover);tW.lerp(w,M.cover)}
    if(cane){const c=PH.canes[i],tip=c.p.clone();tip.y=c.y;const nom=M.pos.clone().addScaledVector(sd_,PH.x.x+k*(.34+.05*dk)).addScaledVector(fd_,PH.z.x+.14+.1*run+.42*dk);nom.y=1.12+(PH.y.x-1.45)*.6;
      const g=tip.clone().addScaledVector(nom.sub(tip).normalize(),LC);g.y+=.085*(K.hand?K.hand[i]:1);const [e,w]=bend(g,fd_.clone().multiplyScalar(-1).addScaledVector(sd_,k*.45));tE.copy(e);tW.copy(w)}
    const tF=tW.clone().addScaledVector(M.cover>.3&&!cane?V(0,1,0).addScaledVector(sd_,-k*.08).addScaledVector(fd_,-.12).normalize():up>.01?V(0,.5,0).addScaledVector(sd_,k*.25).addScaledVector(fd_,.6).normalize().lerp(tW.clone().sub(tE).normalize(),1-up).normalize():cane?fd_.clone().multiplyScalar(.12).add(V(0,-1,0)).normalize():tW.clone().sub(tE).normalize().add(V(0,rc*-.45,0)).normalize(),Lh);
    let a=PH.arms[i];if(!a||a.E.distanceTo(Sw)>1.4)a=PH.arms[i]={E:tE.clone(),W:tW.clone(),F:tF.clone(),e:tE.clone(),w:tW.clone(),f:tF.clone(),S:Sw.clone()};
    const n=Math.max(1,Math.ceil(dt*160)),h=dt/n,S0=a.S.clone(),cv_=M.cover,kE=cane?500:lerp(lerp(15,120,rc),320,cv_),kW=cane?900:lerp(lerp(9,95,rc),420,cv_),kF=cane?400:lerp(lerp(8,60,rc),260,cv_),dr=cane?30:lerp(lerp(3.1,8,rc),22,cv_);if(cane||up>.3||cv_>.3){tE.y+=9.8/kE;tW.y+=9.8/kW;tF.y+=9.8/kF}const sv=Sw.clone().sub(S0).multiplyScalar(1/n);
    const side=V(Math.cos(M.yaw),0,-Math.sin(M.yaw)).multiplyScalar(k),fw=V(Math.sin(M.yaw),0,Math.cos(M.yaw)),O=V();
    for(let u=1;u<=n;u++){const A=S0.clone().lerp(Sw,u/n);
      for(const [p,o,t,kk] of [['E','e',tE,kE],['W','w',tW,kW],['F','f',tF,kF]]){const P_=a[p],v=P_.clone().sub(a[o]).sub(sv).multiplyScalar(Math.exp(-dr*h)).add(sv);a[o].copy(P_);P_.add(v);P_.x+=(t.x-P_.x)*kk*h*h;P_.y+=((t.y-P_.y)*kk-9.8)*h*h;P_.z+=(t.z-P_.z)*kk*h*h}
      for(let it=0;it<5;it++){
        O.copy(a.E).sub(A);a.E.copy(A).addScaledVector(O,Lu/O.length());
        // shoulder range: loose arms can fling out, but never windmill over the top
        {const u_=a.E.clone().sub(A).divideScalar(Lu),lim=lerp(-.66+.26*run,1,Math.max(rc,M.cover));{const m=(.1-u_.dot(side))*Lu*(1-rc);if(m>0){a.E.addScaledVector(side,m*.6);a.e.addScaledVector(side,m*.55)}const c_=a.W.clone().sub(A).dot(side);if(c_<.02&&rc<.5&&M.cover<.3){a.W.addScaledVector(side,(.02-c_)*.6);a.w.addScaledVector(side,(.02-c_)*.55)}}if(u_.y>lim){const hz=Math.hypot(u_.x,u_.z)||1e-3,q_=Math.sqrt(1-lim*lim)/hz,o1=a.E.clone();a.E.set(A.x+u_.x*q_*Lu,A.y+lim*Lu,A.z+u_.z*q_*Lu);a.e.add(o1.negate().add(a.E))}
         const top=A.y-lerp(.35,-9,Math.max(rc,M.cover));if(a.W.y>top){const m=(a.W.y-top)*.5;a.W.y-=m;a.w.y-=m}}
        O.copy(a.W).sub(a.E);const l=O.length(),m=(l-Lf)/l*.5;a.E.addScaledVector(O,m*.5);a.W.addScaledVector(O,-m*1.5);
        O.copy(a.F).sub(a.W);const l2=O.length(),m2=(l2-Lh)/l2;a.W.addScaledVector(O,m2*.2);a.F.addScaledVector(O,-m2*.8);
        // an elbow only bends one way
        const ud=a.E.clone().sub(A).normalize(),fwd=fw.clone().addScaledVector(ud,-fw.dot(ud));if(fwd.lengthSq()>.01){fwd.normalize();const b=a.W.clone().sub(a.E).dot(fwd);if(b<.05){const m=(.05-b)*.5;a.W.addScaledVector(fwd,m);a.w.addScaledVector(fwd,m)}}
        // keep clear of his own hips and thighs, and of the walls
        for(const [P_,rad,o_] of [[a.E,.2,a.e],[a.W,.215,a.w],[a.F,.2,a.f]].map(q=>(q[1]*=K.girth||1,q))){const e=P_.clone().sub(M.pos);const x=e.dot(side)-PH.x.x*k,z=e.dot(fw);if(!cane&&x<rad&&Math.abs(z)<.2&&P_.y<2.2){const m=(rad-x)*.4;P_.addScaledVector(side,m);o_.addScaledVector(side,m*.9)}
          if(P_.y<.05)P_.y=.05;collide(P_,.045)}}}
    // final exact lengths, then turn directions into bone rotations
    a.S.copy(Sw);const dE=a.E.clone().sub(Sw).normalize(),dW=a.W.clone().sub(a.E).normalize(),dF=a.F.clone().sub(a.W).normalize();
    const iq=Q().setFromRotationMatrix(inv),rest=(x,y)=>V(...J[y]).sub(V(...J[x])).normalize(),yq=yawQ(PH.twist.x*.5+rc*k*-.0);
    const bone=(d,rd)=>{const m=d.applyQuaternion(iq).applyQuaternion(yq.clone().invert());return yq.clone().multiply(Q().setFromUnitVectors(rd,m))};
    setQ('arm'+s,bone(dE,rest('arm'+s,'fore'+s)));const f=bone(dW,rest('fore'+s,'hand'+s));setQ('fore'+s,f);
    const pron=qE(0,k*(cane?.12:lerp(lerp(.25,-1.25,rc),-1.5,M.cover)),0),hq=bone(dF,V(.03*k,-1,.04).normalize()).multiply(pron);setQ('hand'+s,f.clone().multiply(pron).slerp(hq,.75));
    const curl=cane?1.45:lerp(.3+.3*drift(S.T*.7,k+8),-.12+.5*Math.max(0,drift(S.T*2.6,k+8)),rc);setQ('fing'+s,MQ['hand'+s].clone().multiply(qE(0,0,k*-curl)));setQ('tip'+s,MQ['fing'+s].clone().multiply(qE(0,0,k*-(cane?1.95:curl*.8+.12*(1-rc)))))})}
function poseMan(dt,t){
  const sp=M.speed,run=sstep(2,3.1,sp),creep=(1-sstep(.35,1,sp))*sstep(.05,.3,sp),br=Math.sin(t*1.7);
  man.root.position.copy(M.pos);man.root.rotation.set(0,M.yaw,0);man.root.updateMatrixWorld(true);
  const inv=man.root.matrixWorld.clone().invert(),py=wrap(PH.pyaw.x-M.yaw);
  man.B('hips').position.set(PH.x.x,PH.y.x+.05,PH.z.x-.06*Math.min(PH.pitch.x,.9));
  const dk=M.duck||0,L=PH.pitch.x+.015*br,Sd=PH.side.x,Tw=PH.twist.x,ch=py+Tw;
  setQ('hips',qE(L*(.2+.22*dk),py,PH.roll.x));setQ('sp1',qE(L*(.42+.25*dk),lerp(py,ch,.3),PH.roll.x*.35+Sd*.3));
  setQ('sp2',qE(L*(.72+.13*dk),lerp(py,ch,.65),Sd*.7-PH.roll.x*.25));setQ('chest',qE(L*(1+.03*br),ch,Sd-PH.roll.x*.35));
  man.root.updateMatrixWorld(true);
  // the head stays eerily level and locked on while he creeps, and comes loose when he runs
  const hp=modelPos('head'),lk=M.look.clone().applyMatrix4(inv).sub(hp),fast=M.state==='caught';
  const hy=clamp(Math.atan2(lk.x,lk.z),-1.35,1.35),hx=clamp(-Math.atan2(lk.y+.02,Math.hypot(lk.x,lk.z)),-.6,1.25);
  const hw=man.B('head').getWorldPosition(V());if(!PH.hp)PH.hp=hw.clone();const hv=hw.clone().sub(PH.hp).multiplyScalar(1/Math.max(dt,1e-3)).clampLength(0,9),ha=hv.clone().sub(PH.hv).multiplyScalar(1/Math.max(dt,1e-3)).clampLength(0,40);PH.hp.copy(hw);PH.hv.copy(hv);
  if(M.twitch>.9||Math.random()<dt*.2){M.twitch=0;PH.jr=rand(4,8)*(Math.random()<.5?-1:1);PH.jy=rand(-5,5);WHO.v.crack()}
  const loose=.15+.85*run,n=Math.max(1,Math.ceil(dt*120)),h=dt/n,la=ha.clone().applyQuaternion(Q().setFromRotationMatrix(inv));
  for(let i=0;i<n;i++){const je=1-Math.exp(-h*22),j1=(PH.jr||0)*je,j2=(PH.jy||0)*je;PH.jr=(PH.jr||0)-j1;PH.jy=(PH.jy||0)-j2;PH.nr.v+=j1;PH.ny.v+=j2;const w=fast?16:lerp(5.5,8,run),z=fast?.9:lerp(.72,.34,loose);PH.nx.v-=la.z*.09*loose*h*w*.3;PH.nr.v+=la.x*.07*loose*h*w*.3;
    sp1(PH.nx,hx+.1*run,w,z,h);sp1(PH.ny,hy,w*.8,z,h);sp1(PH.nr,M.tilt+.45*dk*(1-sstep(.5,.0,M.tilt)*0)+.08*Math.sin(t*.5)-Sd*.5*loose,w*.9,z,h)}
  const hq=qE(clamp(PH.nx.x,-.9,1.4),clamp(PH.ny.x,-1.6,1.6),clamp(PH.nr.x,-1.2,1.2));
  setQ('neck',Q().slerpQuaternions(MQ.chest,hq,.5-.42*dk));setQ('head',hq);setQ('jaw',hq.clone().multiply(qE(M.jaw*.5+clamp(PH.jaw.x,K.jaw.idle?-.12:0,.3)*(K.jaw.idle?1:.15)+.03*br*(K.jaw.idle?1:0),(.02+.04*PH.nr.v*.1)*(K.jaw.idle?1:0),(.06*M.jaw+.03*Math.sin(t*2.1))*(K.jaw.idle?1:.2))));
  // hair hangs from wherever the scalp is, and trails
  const gt=V(0,-1,0).addScaledVector(hv,-.12);PH.hairv.addScaledVector(gt.sub(PH.hair),dt*90).multiplyScalar(Math.exp(-dt*5));PH.hair.addScaledVector(PH.hairv,dt);if(man.hairG)man.hairG.value.copy(PH.hair).applyQuaternion(Q().setFromRotationMatrix(inv)).applyQuaternion(hq.clone().invert());
  man.root.updateMatrixWorld(true);aimEyes(dt);armSim(dt,inv);if(man.cane)poseCanes(inv);glint();
  [['L',1,0],['R',-1,1]].forEach(([s,k,i])=>{const f=M.feet[i],bad=i===0,yF=wrap(f.yaw-M.yaw),H=modelPos('thigh'+s),fd=V(Math.sin(yF),0,Math.cos(yF));
    const b=f.p.clone().setY(0).applyMatrix4(inv);b.x+=k*f.lift;b.y=f.y;
    const ankle=a=>a>=0?b.clone().addScaledVector(fd,.13-.15*Math.cos(a)+.08*Math.sin(a)).add(V(0,.02+.08*Math.cos(a)+.15*Math.sin(a),0)):b.clone().addScaledVector(fd,-.07+.05*Math.cos(a)+.1*Math.sin(a)).add(V(0,.1*Math.cos(a)-.05*Math.sin(a),0));
    const Lm=1.452;let need=0;if(b.z<H.z+.05&&ankle(0).distanceTo(H)>Lm){let lo=0,hi=1.15;for(let q=0;q<9;q++){const m=(lo+hi)/2;ankle(m).distanceTo(H)>Lm?lo=m:hi=m}need=hi}
    const tgt=f.t<1?(bad?lerp(.5,.18,sstep(.3,.9,f.t))*(1-run*.5):lerp(lerp(.75,-.32*(1-run),sstep(.15,.8,f.t)),lerp(.55,.35,f.t),creep)):0;
    const m=Math.max(1,Math.ceil(dt*120));for(let q=0;q<m;q++)sp1(f.pit,tgt,f.t<1?lerp(11,17,run):20,.95,dt/m);
    let a=f.pit.x;if(f.t>=1&&a<need||a<need&&need<1.1&&f.y<.03){a=need;f.pit.x=a;f.pit.v=0}
    limb('thigh'+s,'shin'+s,ankle(a),V(k*(bad?-.12:.2+.25*creep)+Math.sin(yF)*.8,0,1),'foot'+s);
    setQ('foot'+s,qE(a,yF+k*.1,bad&&f.t<1?.18*Math.sin(Math.PI*f.t):0))});
  man.root.updateMatrixWorld(true);measureTop();if(man.soft&&!man.cal&&dt>0)man.soft(dt)}
const unit=()=>{man.holder.scale.setScalar(1);man.holder.updateMatrix();man.holder.matrixWorld.copy(man.holder.matrix)};
const inn=()=>{const s=K.sc;unit();M.pos.divideScalar(s);M.look.divideScalar(s);M.speed/=s;EY.copy(cam.position).divideScalar(s)};
const outt=()=>{const s=K.sc;M.pos.multiplyScalar(s);M.look.multiplyScalar(s);M.speed*=s;M.top*=s;man.holder.scale.setScalar(s);man.holder.updateMatrixWorld(true)};
/** One frame of one body. frozen: hold the pose exactly. */
export function animate(a,dt,frozen=false){use(a);inn();if(!frozen){updateFeet(dt);poseMan(dt,S.T)}outt();if(frozen)M.top/=K.sc}
/** Stand the body where M.pos says, feet under it. */
export function plant(a){use(a);inn();resetFeet();PH.y.x-=.5*(M.duck||0);PH.pitch.x+=1.1*(M.duck||0);M.top=2.8;outt()}
export const DK=1.25;
/** Measures how tall the body stands for each amount of crouch, so it knows how far to fold under a beam. */
export function calibrate(a){if(a.man.tops)return;use(a);man.cal=true;loose_=true;const o=[];M.state='film';M.speed=0;M.w=0;M.lean=K.lean.idle;M.arms=M.jaw=M.raise=M.cover=0;M.tilt=.1;M.hip=1.52;unit();
  for(let i=0;i<=10;i++){M.duck=i/8;resetFeet();M.look.set(M.pos.x+Math.sin(M.yaw)*5,1.5,M.pos.z+Math.cos(M.yaw)*5);PH.pitch.x=M.lean+M.duck*1.12;PH.y.x=1.45-.5*M.duck;let m=0;for(let q=0;q<36;q++){updateFeet(1/24);poseMan(1/24,0);if(q>25)m=Math.max(m,M.top)}o.push(m*K.sc)}
  for(let i=1;i<o.length;i++)o[i]=Math.min(o[i],o[i-1]-.001);man.tops=o;M.duck=0;M.fix=0;resetFeet();man.cal=false;loose_=false}
/** Where the face is, for the last thing the camera sees. */
export const facePoint=(a,out)=>{use(a);return man.B('head').localToWorld(out.set(...(K.face?.o||[.004,-.055,.05]).map((v,i)=>HC[i]-J.head[i]+v)))};
