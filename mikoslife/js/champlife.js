// ============================================================================
//  MIKO — life on the Champ-de-Mars lawn (2026-12-06): by day a pickup soccer game between jackets for posts, a frisbee going
//  round three friends, dogs out after the ball and back with it, picnics on blankets, yoga on mats, someone reading, someone in
//  the sun, kids playing tag. At dusk the film crowd walks in and sits on blankets back at the foot of the lawn by City Hall,
//  facing the courthouse wall where 2001 plays (events.js), and walks home after. Fewer out in rain, snow and winter.
//  Real bodies (people.js) moved by hand; the blankets, mats, baskets and jackets one instanced mesh, the balls another.
// ============================================================================
import {THREE,scene,camera,S,VIBE,PI,TAU,clamp,angDiff,solidAt} from './core.js';
import {heightAt,maskAt,M,DETAILS,TREES} from './world.js';
import {Body,PEOPLE,seeded,LIFE} from './people.js';
import {seatAt} from './performers.js';
import {CLK} from './daytime.js';
import {Q as QUAL} from './quality.js';
import {shadowAt} from './actors.js';

let sd=7177;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,RR=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
const hyp=Math.hypot,PS=[0xf5dac6,0xdaaa84,0xbf8c64,0x9c6848,0x774e37];
function pip(P,x,z){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))ins=!ins;}return ins;}
const L={st:0,cx:0,cz:0,R:0,grp:[],aud:[],shown:false};window.__mikoChamp=L;
/* the hour as one line through the night: 12:00 → 12, 23:00 → 23, 1:00 → 25 */
const hh=()=>{const h=CLK.h;return h<12?h+24:h;},dayH=()=>CLK.h;
const rain=()=>S.weather==='rain',snow=()=>S.weather==='snow',winter=()=>snow()||VIBE.wx==='snow'||VIBE.wx==='winter';

// ---------------------------------------------------------------- the gear: one instanced box mesh (blankets, mats, baskets, jackets), one of balls
let IB=null,IS=null,nB=0,nS=0;const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Color(),_Y=new THREE.Vector3(0,1,0),_fr=new THREE.Frustum(),_pm=new THREE.Matrix4(),_v=new THREE.Vector3();
const BOXES=[];/* {x,y,z,yaw,sx,sy,sz,c,on} */
function box(x,z,yaw,sx,sy,sz,c,y0=0){const y=heightAt(x,z)+y0;BOXES.push({x,y,z,yaw,sx,sy,sz,c,on:-1});return BOXES.length-1;}
function setBox(i,on){const b=BOXES[i];if(b.on===on)return;b.on=on;_q.setFromAxisAngle(_Y,b.yaw);_m.compose(_p.set(b.x,b.y,b.z),_q,on?_s.set(b.sx,b.sy,b.sz):_s.set(0,0,0));IB.setMatrixAt(i,_m);IB.instanceMatrix.needsUpdate=true;}
function mkMeshes(){const mt=new THREE.MeshLambertMaterial({flatShading:true});
  IB=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,0.5,0),mt,Math.max(1,BOXES.length));IB.frustumCulled=false;nB=BOXES.length;
  BOXES.forEach((b,i)=>{IB.setColorAt(i,_c.set(b.c));IB.setMatrixAt(i,_m.makeScale(0,0,0));});if(IB.instanceColor)IB.instanceColor.needsUpdate=true;scene.add(IB);
  IS=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mt,8);IS.frustumCulled=false;for(let i=0;i<8;i++){IS.setColorAt(i,_c.set(0xffffff));IS.setMatrixAt(i,_m.makeScale(0,0,0));}scene.add(IS);nS=0;}
const BALLC=[];function ballAt(x,y,z,r,c,flat=false){if(nS>=8)return;_m.compose(_p.set(x,y,z),_q.identity(),_s.set(r,flat?r*0.18:r,r));IS.setMatrixAt(nS,_m);if(BALLC[nS]!==c){BALLC[nS]=c;IS.setColorAt(nS,_c.set(c));IS.instanceColor.needsUpdate=true;}nS++;}

// ---------------------------------------------------------------- the lawn
let H=null,TR=[],FR=null;
function lawn(x,z,r=0){if(!pip(H,x,z)||maskAt(x,z)!==M.PARK)return false;const y=heightAt(x,z);if(solidAt(x,z,y+0.4,0.15))return false;for(const t of TR)if(hyp(t.x-x,t.z-z)<r+1.6)return false;
  if(FR&&hyp(FR[0]-x,FR[1]-z)<r+2.5)return false;/* (the projector's pole) */return true;}
const TAKEN=[];/* [x,z,r] */
function freeAt(x,z,r){if(!lawn(x,z,0.4))return false;for(const [a,b,c] of TAKEN)if(hyp(a-x,b-z)<c+r)return false;for(let k=0;k<12;k++){const a=k/12*TAU;if(!lawn(x+Math.cos(a)*r,z+Math.sin(a)*r,0.3))return false;if(!lawn(x+Math.cos(a)*r*0.55,z+Math.sin(a)*r*0.55,0.3))return false;}return true;}
/* a free round spot of radius r on the lawn, the nearest to (x,z) that is (searched outward on rings) */
function spotNear(x,z,r,maxR=90){for(let d=0;d<=maxR;d+=2){const n=Math.max(1,Math.round(d*TAU/3));const a0=rnd()*TAU;for(let k=0;k<n;k++){const a=a0+k/n*TAU,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(freeAt(px,pz,r)){TAKEN.push([px,pz,r]);return [px,pz];}}}return null;}

// ---------------------------------------------------------------- people
const HK=['man','woman','casual','man','woman','dress'];
function mkBody(seed,o={}){const r=seeded(seed);return new Body(r,{kit:PEOPLE.kits[o.kit]?o.kit:'man',ult:0,s:o.s||1,scarf:o.scarf??false,prop:o.prop??null,glove:false});}
const humanReady=()=>['man','woman','casual'].every(k=>PEOPLE.kits[k]);
const K=b=>PEOPLE.kits[b.kit]||{};
function runClip(b,sp,dt){const k=K(b);if(sp>2.3)b.play('run',dt,Math.max(0.6,sp/(k.runStride||2.6)));else if(sp>0.25)b.play('walk',dt,sp/(k.stride||1.3));else b.play('idle',dt);}
function dogClip(b,sp,dt,still='idle'){const k=K(b);if(sp>1.4)b.play('run',dt,sp/((k.runStride||3)*b.s));else if(sp>0.15)b.play('walk',dt,sp/((k.stride||1.2)*b.s));else b.play(still,dt);}
const camD=(x,z)=>hyp(x-camera.position.x,z-camera.position.z);
function inSight(x,z,r=2){_v.set(x,heightAt(x,z)+1,z);const d=_v.distanceTo(camera.position);if(d>110)return false;return _fr.intersectsSphere({center:_v,radius:r});}
function show(b,x,y,z,yaw,pitch=0){const cd=camD(x,z);if(cd>150){b.hide();return;}b.show(x,y,z,yaw,cd,pitch,0);}

/* a sitting / standing member of a group: walks in (npclife.js LIFE.arrive) when seen, walks off when the hour's up; out of sight they
   just come and go. o: x,z,yaw,base ('sitG' | 'stand'), clips (the acts they cycle), s (a kid), hA/hL: here from hour to hour (on the one line) */
function member(o){return Object.assign({b:null,gen:0,st:'off',p:null,ct:0,ci:0,seed:Math.floor(rnd()*1e6)},o);}
function memberStep(m,want,dt,G,now=true){/* (now: the hour has only just come, so they walk; otherwise they were already there, or long gone) */const ready=humanReady();
  if(m.st==='on'){if(!want){const P=m.p||[m.x,heightAt(m.x,m.z),m.z];if(now&&m.b&&m.b.slot>=0&&inSight(P[0],P[2])&&LIFE.leave&&LIFE.leave(m.b,P[0],P[1],P[2],m.yaw,m.base)){m.b=null;}else if(m.b){m.b.hide();m.b=null;}m.st='off';return;}
    const b=m.b;if(!b.ready)return;if(!m.p){const y=heightAt(m.x,m.z);m.p=m.base==='sitG'?seatAt(b,'sitG',m.x,y+0.03,m.z,m.yaw,[]):[m.x,y,m.z];if(!m.p)return;}
    if((m.ct-=dt)<=0){m.ci=(m.ci+1)%m.clips.length;m.ct=m.dur?m.dur[0]+Math.random()*(m.dur[1]-m.dur[0]):6+Math.random()*14;}
    b.play(m.clips[m.ci],dt);show(b,m.p[0],m.p[1],m.p[2],m.yaw);return;}
  if(m.st==='off'&&want&&ready){if((m.wait-=dt)>0)return;const nb=mkBody(m.seed+(++m.gen)*7919,{kit:m.kit||HK[(m.seed+m.gen)%HK.length],s:m.s});
    if(!nb.ready){m.wait=1;return;}const y=heightAt(m.x,m.z),P=m.base==='sitG'?seatAt(nb,'sitG',m.x,y+0.03,m.z,m.yaw,[]):[m.x,y,m.z];m.p=P;
    if(now&&G&&G.seen&&LIFE.arrive){m.st='coming';if(LIFE.arrive(nb,P[0],P[1],P[2],m.yaw,m.base,()=>{m.b=nb;m.st='on';}))return;m.st='off';m.wait=3+Math.random()*6;if(inSight(m.x,m.z))return;}/* (no way in from here: later, or once nobody's looking) */
    m.b=nb;m.st='on';}}

// ---------------------------------------------------------------- the layout (once: the screen, the lawn, City Hall's end of it)
function build(){const P=(DETAILS.proj||[])[0],hull=DETAILS.champHull;if(!P||!hull)return false;H=hull;
  const ry=P.rotation.y,nx=Math.sin(ry),nz=Math.cos(ry),tx=-nz,tz=nx,px=P.position.x,pz=P.position.z,SW=P.geometry.parameters.width;
  const W=(u,v)=>[px+tx*u+nx*v,pz+tz*u+nz*v],face=(x,z,u0=0)=>{const [ax,az]=W(u0,0);return Math.atan2(ax-x,az-z);};
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of H){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}
  TR=TREES.filter(t=>t.x>x0-4&&t.x<x1+4&&t.z>z0-4&&t.z<z1+4);L.cx=(x0+x1)/2;L.cz=(z0+z1)/2;L.R=hyp(x1-x0,z1-z0)/2;
  FR=W(0,Math.min(60,Math.max(30,P.geometry.parameters.height*0.8)));/* (world.js: the projector's pole, PJD out from the wall) */
  /* how far the lawn runs back from the wall, down its middle: the film crowd sits at the far end, by City Hall's steps */
  let vEnd=0;for(let v=6;v<220;v+=1){let any=false;for(let u=-12;u<=12;u+=3){const [x,z]=W(u,v);if(lawn(x,z,0)){any=true;break;}}if(any)vEnd=v;else if(v-vEnd>14)break;}
  L.vEnd=vEnd;const low=QUAL.low;
  // ---- the film crowd: loose rows of blankets, couples and friends and someone alone, facing the wall, back at the foot of the lawn
  {const vB=vEnd-8,vF=Math.max(40,vB-34),Uw=Math.max(SW*0.6,30),cap=low?24:46;const G={kind:'aud',mem:[],box:[],seen:false,want:()=>false};let n=0;
    for(let v=vB;v>=vF&&n<cap;v-=RR(2.8,3.6))for(let u=-Uw+RR(0,2);u<=Uw&&n<cap;u+=RR(2.6,4.2)){if(rnd()<0.22)continue;const uu=u+RR(-0.6,0.6),vv=v+RR(-0.5,0.5),[x,z]=W(uu,vv),k=rnd()<0.3?1:rnd()<0.6?2:rnd()<0.75?3:4,wB=0.85*k+0.4;
      if(!freeAt(x,z,wB*0.55))continue;TAKEN.push([x,z,wB*0.55]);const yaw=face(x,z,uu*0.6);
      const bx=box(x,z,yaw,wB,0.025,1.5,pick([0xc83a3a,0x3a6ab0,0xd8b048,0x3a8a5a,0x8a3a8a,0xe07a3a,0x2a6a6a,0xe8e0d0]),0.005);const g={mem:[],box:[bx]};
      if(k>=3&&rnd()<0.5)g.box.push(box(...[x-Math.sin(yaw)*0.9,z-Math.cos(yaw)*0.9],yaw,0.42,0.28,0.3,0x8a5a2a));/* a basket behind them */
      const hA=18.2+rnd()*1.9,hL=23.4+rnd()*1.8;for(let i=0;i<k;i++){const lu=(i-(k-1)/2)*0.85,mx=x+Math.cos(yaw)*lu,mz=z-Math.sin(yaw)*lu,kid=k>=3&&i===k-1&&rnd()<0.5;
        g.mem.push(member({x:mx,z:mz,yaw:yaw+RR(-0.12,0.12),base:'sitG',clips:rnd()<0.25?['sitG','grassEat','sitG']:rnd()<0.3?['sitG','grassTalk','sitG']:['sitG'],dur:[20,60],s:kid?RR(0.62,0.7):undefined,hA:hA+i*RR(0,0.3),hL:hL+RR(0,0.25),q:rnd(),wait:0}));n++;}
      G.mem.push(g);}
    L.aud=G;}
  const C=W(0,vEnd*0.45);/* the day's games round the middle of the lawn */
  // ---- soccer: a pitch paced out, jackets for posts
  {for(const len of [24,20,16]){let s=null;for(let tries=0;tries<2&&!s;tries++){const a=Math.atan2(nx,nz)+(tries?PI/2:0);s=null;
      for(let d=0;d<70&&!s;d+=3)for(let k=0;k<10&&!s;k++){const aa=rnd()*TAU,cx=C[0]+Math.cos(aa)*d,cz=C[1]+Math.sin(aa)*d,ax=Math.sin(a),az=Math.cos(a);let ok=true;
        for(let i=-len/2-1;i<=len/2+1&&ok;i+=2)for(let j=-8;j<=8&&ok;j+=2){const x=cx+ax*i-az*j,z=cz+az*i+ax*j;if(!lawn(x,z,0)||TAKEN.some(([p,q,r])=>hyp(p-x,q-z)<r+0.5))ok=false;}if(ok)s={cx,cz,ax,az,HL:len/2,HW:7};}}
      if(s){TAKEN.push([s.cx,s.cz,s.HL+1]);L.grp.push(soccer(s,low));break;}}}
  // ---- frisbee, fetch, kids' tag, picnics, yoga, a reader, the sun
  const near=(r,dd=0)=>{const a=rnd()*TAU;return spotNear(C[0]+Math.cos(a)*dd,C[1]+Math.sin(a)*dd,r);};
  {const s=near(7.5,14);if(s)L.grp.push(frisbee(s));}
  for(let i=0;i<2;i++){const s=near(9,20);if(s)L.grp.push(fetch(s,i));}
  {const s=near(5,10);if(s)L.grp.push(tag(s));}
  for(let i=0;i<(low?2:4);i++){const s=near(2.2,16+i*6);if(s)L.grp.push(picnic(s,i,W));}
  {const s=near(3,24);if(s)L.grp.push(yoga(s));}
  for(let i=0;i<2;i++){const s=near(1.6,26);if(s)L.grp.push(solo(s,i?'sun':'read'));}
  mkMeshes();console.info('[champ] lawn life:',L.grp.map(g=>g.kind).join(' '),'· film crowd',L.aud.mem.reduce((a,g)=>a+g.mem.length,0),'on',L.aud.mem.length,'blankets,',Math.max(40,vEnd-42),'-'+(vEnd-8)+' m from the wall');return true;}

// ---------------------------------------------------------------- the groups (each: kind, x, z, r, want(), step(dt,t), hide())
const team=[0xd83a2a,0x2a6ac8];
function soccer(s,low){const {cx,cz,ax,az,HL,HW}=s,W2=(u,v)=>[cx+ax*u-az*v,cz+az*u+ax*v],GW=1.6,n=low?3:4,P=[];
  for(const side of [-1,1])for(const j of [-GW,GW]){const [x,z]=W2(side*HL,j);box(x,z,Math.atan2(ax,az)+0.4,0.5,0.14,0.42,pick([0x2a2a30,0x5a3a2a,0x3a4a6a,0x8a2a2a]));}/* (a jacket and a bag for each post) */
  const bx=BOXES.length-4;
  for(let s2=0;s2<2;s2++)for(let i=0;i<n;i++){const kid=i===n-1&&s2===1||i===2&&s2===0,hu=(s2?1:-1)*(i===0?HL-1.2:i===1?HL*0.5:HL*0.15),hv=i===0?0:(i%2?-1:1)*HW*0.45;
    P.push({s:s2,i,kid,hu,hv,u:hu,v:hv,vu:0,vv:0,yaw:0,cd:0,seed:5100+s2*17+i*3,b:null,sp:kid?3.4:4.6});}
  const B={u:0,v:0,y:0,vu:0,vv:0,vy:0,rest:0};const G={kind:'soccer',x:cx,z:cz,r:HL+3,P,B,score:[0,0],box:[bx,bx+1,bx+2,bx+3],
    want:()=>{const h=dayH();return !rain()&&!snow()&&h>=9.3&&h<17.4;},
    hide(){for(const p of P)if(p.b)p.b.hide();},
    step(dt){const k=Math.exp(-1.1*dt);if(B.rest>0){B.rest-=dt;if(B.rest<=0){B.u=0;B.v=0;B.vu=B.vv=B.vy=0;B.y=0;}}
      B.u+=B.vu*dt;B.v+=B.vv*dt;B.vu*=k;B.vv*=k;B.vy-=9.8*dt;B.y+=B.vy*dt;if(B.y<0){B.y=0;B.vy=Math.abs(B.vy)>1.2?-B.vy*0.4:0;}
      if(Math.abs(B.u)>HL+0.4&&B.rest<=0){if(Math.abs(B.v)<GW&&B.y<1.4){G.score[B.u>0?0:1]++;B.rest=2.5;B.vu*=0.2;B.vv*=0.2;G.cheer=B.u>0?0:1;G.cheerT=2.2;}else{B.vu=-B.vu*0.35;B.u=Math.sign(B.u)*(HL+0.4);}}
      if(Math.abs(B.v)>HW){B.vv=-B.vv*0.35;B.v=Math.sign(B.v)*HW;}
      const ch=[0,1].map(s2=>{let bd=1e9,bp=null;for(const p of P)if(p.s===s2&&!(p.i===0&&Math.abs(B.u-p.hu)>HL*0.45)){const d=hyp(p.u-B.u,p.v-B.v);if(d<bd){bd=d;bp=p;}}return bp;});
      if((G.cheerT-=dt)<=0)G.cheer=-1;
      for(const p of P){let tu,tv,vm;const dir=p.s?-1:1;/* (team 0 shoots at +u) */
        if(B.rest>0){tu=p.hu*0.8;tv=p.hv;vm=1.6;}
        else if(p===ch[p.s]){tu=B.u-dir*0.35;tv=B.v;vm=p.sp;}
        else if(p.i===0){tu=p.hu;tv=clamp(B.v*0.5,-GW,GW);vm=2.5;}/* the keeper keeps between the posts */
        else{tu=p.hu*0.55+B.u*0.45+dir*2;tv=p.hv*0.75+B.v*0.25;vm=2.6;}
        const du=tu-p.u,dv=tv-p.v,dd=hyp(du,dv),want=dd>0.3?Math.min(vm,dd*1.8):0,kk=Math.min(1,dt*3.5);p.vu+=((dd?du/dd:0)*want-p.vu)*kk;p.vv+=((dd?dv/dd:0)*want-p.vv)*kk;
        p.u=clamp(p.u+p.vu*dt,-HL-1,HL+1);p.v=clamp(p.v+p.vv*dt,-HW-0.5,HW+0.5);p.cd-=dt;
        if(B.rest<=0&&p.cd<=0&&B.y<0.4&&hyp(p.u-B.u,p.v-B.v)<0.55){p.cd=0.7;const gu=dir*HL,gd=Math.abs(gu-B.u);
          if(gd<9&&Math.random()<0.6){const tv2=(Math.random()-0.5)*GW*3.4,dd2=hyp(gu-B.u,tv2-B.v),v0=8+Math.random()*4;B.vu=(gu-B.u)/dd2*v0;B.vv=(tv2-B.v)/dd2*v0;B.vy=Math.random()<0.4?2.5:0;}
          else{const m=P.filter(q=>q.s===p.s&&q!==p&&q.i!==0);const q=m[Math.floor(Math.random()*m.length)];if(q&&Math.random()<0.65){const d2=hyp(q.u-B.u,q.v-B.v)||1,v0=clamp(d2*1.4,4,10);B.vu=(q.u+dir*1.5-B.u)/d2*v0;B.vv=(q.v-B.v)/d2*v0;}else{B.vu=dir*3.2;B.vv=(Math.random()-0.5)*2;}}}}},/* shoot, pass, or knock it on */
    draw(dt,t){for(const p of P){if(!p.b){p.b=mkBody(p.seed,{kit:p.kid?pick(['man','woman']):HK[p.seed%HK.length],s:p.kid?RR(0.64,0.7):1});p.b.look.a[2]=team[p.s];p.b.cap=0;}
        const b=p.b;if(!b.ready)continue;const [x,z]=W2(p.u,p.v),sp=hyp(p.vu,p.vv);/* (u,v) → world: u along (ax,az), v along (-az,ax) */
        const wx=ax*p.vu-az*p.vv,wz=az*p.vu+ax*p.vv,wy=sp>0.3?Math.atan2(wx,wz):(()=>{const [bx2,bz2]=W2(B.u,B.v);return Math.atan2(bx2-x,bz2-z);})();p.wy=(p.wy??wy)+angDiff(p.wy??wy,wy)*Math.min(1,dt*7);
        if(G.cheer===p.s)b.play('up',dt);else runClip(b,sp,dt);const y=heightAt(x,z);show(b,x,y,z,p.wy);if(camD(x,z)<40)shadowAt(x,y,z,0.45,0.45,0);}
      const [x,z]=W2(B.u,B.v);ballAt(x,heightAt(x,z)+0.11+B.y,z,0.11,0xf2f2ee);}};return G;}
function frisbee([cx,cz]){const P=[],a0=rnd()*TAU;for(let i=0;i<3;i++){const a=a0+i/3*TAU+RR(-0.3,0.3),r=RR(5.5,7);P.push({hx:cx+Math.cos(a)*r,hz:cz+Math.sin(a)*r,x:0,z:0,vx:0,vz:0,seed:6200+i*13,b:null,yaw:0});P[i].x=P[i].hx;P[i].z=P[i].hz;}
  const D={from:0,to:1,t:0,T:1,hold:0,holdT:1.5,throwT:0,fx:0,fz:0,tx:0,tz:0};const G={kind:'frisbee',x:cx,z:cz,r:9,P,D,box:[],
    want:()=>{const h=dayH();return !rain()&&!snow()&&h>=10.2&&h<17.8;},hide(){for(const p of P)if(p.b)p.b.hide();},
    step(dt){if(D.hold>=0){const h=P[D.hold];D.holdT-=dt;if(D.holdT<=0.5&&!D.throwT)D.throwT=0.5;if(D.throwT>0){D.throwT-=dt;if(D.throwT<=0){D.throwT=0;const to=D.nx??(D.hold+1)%3;D.from=D.hold;D.to=to;D.hold=-1;D.t=0;
          const q=P[to],ox=(Math.random()-0.5)*4,oz=(Math.random()-0.5)*4;D.tx=q.hx+ox;D.tz=q.hz+oz;if(!lawn(D.tx,D.tz,0)){D.tx=q.hx;D.tz=q.hz;}D.fx=h.x;D.fz=h.z;D.T=hyp(D.tx-D.fx,D.tz-D.fz)/9+0.25;D.curve=(Math.random()-0.5)*0.3;}}}
      else{D.t+=dt;if(D.t>=D.T){D.hold=D.to;D.holdT=1+Math.random()*1.8;D.nx=(D.hold+1+(Math.random()<0.5?1:0))%3;}}
      for(let i=0;i<3;i++){const p=P[i];let tx=p.hx,tz=p.hz,vm=1.2;if(D.hold<0&&i===D.to){tx=D.tx;tz=D.tz;vm=Math.min(5,hyp(tx-p.x,tz-p.z)/Math.max(0.2,D.T-D.t)+0.5);}
        const dx=tx-p.x,dz=tz-p.z,d=hyp(dx,dz),want=d>0.2?Math.min(vm,d*2):0,k=Math.min(1,dt*4);p.vx+=((d?dx/d:0)*want-p.vx)*k;p.vz+=((d?dz/d:0)*want-p.vz)*k;p.x+=p.vx*dt;p.z+=p.vz*dt;}},
    draw(dt,t){let disc=null;if(D.hold<0){const k=clamp(D.t/D.T,0,1),dx=D.tx-D.fx,dz=D.tz-D.fz,L2=hyp(dx,dz)||1,s=Math.sin(PI*k)*L2*D.curve;const x=D.fx+dx*k-dz/L2*s,z=D.fz+dz*k+dx/L2*s;disc=[x,heightAt(x,z)+1.15+Math.sin(PI*k)*0.9,z];}
      for(let i=0;i<3;i++){const p=P[i];if(!p.b)p.b=mkBody(p.seed,{kit:HK[(p.seed>>1)%HK.length]});const b=p.b;if(!b.ready)continue;const sp=hyp(p.vx,p.vz);
        let lx,lz;if(disc&&i===D.to){lx=disc[0];lz=disc[2];}else{const q=P[D.hold>=0&&D.hold!==i?D.hold:D.hold===i?D.nx??(i+1)%3:D.from===i?D.to:D.from];lx=q.x;lz=q.z;}
        const yaw=sp>0.4?Math.atan2(p.vx,p.vz):Math.atan2(lx-p.x,lz-p.z);p.yaw+=angDiff(p.yaw,yaw)*Math.min(1,dt*6);
        if(i===D.hold&&D.throwT>0)b.play('throw',dt);else if(disc&&i===D.to&&D.T-D.t<0.45)b.play('up',dt);else runClip(b,sp,dt);
        const y=heightAt(p.x,p.z);show(b,p.x,y,p.z,p.yaw);}
      if(disc)ballAt(disc[0],disc[1],disc[2],0.14,0xf0702a,true);}};return G;}
const DOGK=['shiba','dogF','dogP','dogCorgi','dogLow'],COATS=[[0xc0743a,0xf0e6d8],[0x2a2420,0xe0d2b8],[0xe0d2b8,0xf2ece0],[0x8a5a34,0xe8d8c0],[0xd8a860,0xf2e8d0],[0x3a3a40,0xd8d8d0]];
function fetch([cx,cz],n){const a=rnd()*TAU,O={x:cx-Math.cos(a)*6,z:cz-Math.sin(a)*6,yaw:Math.atan2(Math.cos(a),Math.sin(a))},Dg={x:O.x+Math.sin(O.yaw),z:O.z+Math.cos(O.yaw),yaw:O.yaw+PI,sp:0,b:null,k:DOGK[(n*3+1)%DOGK.length],c:COATS[(n*2+1)%COATS.length]},
    Bl={x:0,z:0,y:0,vx:0,vz:0,vy:0},F={st:'wait',t:RR(1,3)},col=n?0xd8e030:0xd83a2a;let ob=null;
  const G={kind:'fetch',x:cx,z:cz,r:10,O,Dg,Bl,F,box:[],want:()=>{const h=dayH();return (!rain()||n===0)&&h>=(n?8:7.4)&&h<(n?18.2:19.4);},hide(){if(ob)ob.hide();if(Dg.b)Dg.b.hide();},
    step(dt){F.t-=dt;const dd=(x,z)=>hyp(x-Dg.x,z-Dg.z);let tx=Dg.x,tz=Dg.z,vm=0;
      if(F.st==='wait'){tx=O.x+Math.sin(O.yaw)*1.1;tz=O.z+Math.cos(O.yaw)*1.1;vm=2;if(F.t<=0){F.st='throw';F.t=0.55;}}
      else if(F.st==='throw'){tx=Dg.x;tz=Dg.z;if(F.t<=0){let a2=O.yaw+(Math.random()-0.5)*1.1,r=10+Math.random()*7,lx=O.x+Math.sin(a2)*r,lz=O.z+Math.cos(a2)*r;for(let k=0;k<6&&!lawn(lx,lz,0);k++){r*=0.7;lx=O.x+Math.sin(a2)*r;lz=O.z+Math.cos(a2)*r;}
          if(!lawn(lx,lz,0)){F.st='wait';F.t=2;}else{const T=0.5+r/22;Bl.x=O.x+Math.sin(O.yaw)*0.3;Bl.z=O.z+Math.cos(O.yaw)*0.3;Bl.y=1.6;Bl.vx=(lx-Bl.x)/T;Bl.vz=(lz-Bl.z)/T;Bl.vy=(0-1.6+4.9*T*T)/T;F.st='out';}}}
      else if(F.st==='out'){Bl.x+=Bl.vx*dt;Bl.z+=Bl.vz*dt;Bl.vy-=9.8*dt;Bl.y+=Bl.vy*dt;if(Bl.y<0){Bl.y=0;Bl.vy=Math.abs(Bl.vy)>1?-Bl.vy*0.45:0;Bl.vx*=0.75;Bl.vz*=0.75;}if(Bl.y===0){const k=Math.exp(-1.6*dt);Bl.vx*=k;Bl.vz*=k;}
        if(!lawn(Bl.x,Bl.z,0)){Bl.vx=-Bl.vx*0.3;Bl.vz=-Bl.vz*0.3;Bl.x+=Bl.vx*dt*2;Bl.z+=Bl.vz*dt*2;}
        tx=Bl.x;tz=Bl.z;vm=6.5;if(dd(Bl.x,Bl.z)<0.4&&Bl.y<0.3){F.st='back';F.lap=Math.random()<0.3?1.2:0;}}
      else if(F.st==='back'){if(F.lap>0){F.lap-=dt;const a3=(F.la=(F.la??0)+dt*2.6);tx=Dg.x+Math.sin(a3)*2;tz=Dg.z+Math.cos(a3)*2;vm=5.5;}/* (a happy lap first, now and then) */
        else{tx=O.x+Math.sin(O.yaw)*0.75;tz=O.z+Math.cos(O.yaw)*0.75;vm=3.6;if(dd(tx,tz)<0.3){F.st='wait';F.t=1.2+Math.random()*2.5;}}}
      const dx=tx-Dg.x,dz=tz-Dg.z,d=hyp(dx,dz),want=d>0.1?Math.min(vm,d*3):0;Dg.sp+=(want-Dg.sp)*Math.min(1,dt*3);if(d>0.05){const st=Math.min(d,Dg.sp*dt);Dg.x+=dx/d*st;Dg.z+=dz/d*st;Dg.yaw+=angDiff(Dg.yaw,Math.atan2(dx,dz))*Math.min(1,dt*6);}
      if(Dg.sp<0.2&&(F.st==='wait'||F.st==='throw'))Dg.yaw+=angDiff(Dg.yaw,Math.atan2(O.x-Dg.x,O.z-Dg.z))*Math.min(1,dt*4);},
    draw(dt,t){if(!ob)ob=mkBody(7300+n*31,{kit:n?'woman':'casual'});if(!Dg.b){const k=PEOPLE.kits[Dg.k]?Dg.k:'shiba';Dg.b=new Body(seeded(7400+n*17),{kit:k,scarf:false,s:k==='shiba'?0.95:1,look:{a:[0,0,Dg.c[0]],b:[Dg.c[1],0,0]}});}
      if(ob.ready){const fy=F.st==='out'?Math.atan2(Bl.x-O.x,Bl.z-O.z):Math.atan2(Dg.x-O.x,Dg.z-O.z),cur=O.cy??O.yaw;O.cy=cur+angDiff(cur,F.st==='throw'?O.yaw:fy)*Math.min(1,dt*3);
        ob.play(F.st==='throw'?'throw':F.st==='back'&&F.lap>0?'laugh':'idle',dt);show(ob,O.x,heightAt(O.x,O.z),O.z,O.cy);}
      const b=Dg.b;if(b&&b.ready){dogClip(b,Dg.sp,dt,F.st==='wait'?(F.t<0.9?'bark':'sit'):'idle');const y=heightAt(Dg.x,Dg.z);show(b,Dg.x,y,Dg.z,Dg.yaw);if(camD(Dg.x,Dg.z)<40)shadowAt(Dg.x,y,Dg.z,0.3,0.6,Dg.yaw);
        if(F.st==='back'){const s=b.s||1;ballAt(Dg.x+Math.sin(Dg.yaw)*0.42*s,y+0.36*s,Dg.z+Math.cos(Dg.yaw)*0.42*s,0.04,col);}}
      if(F.st==='out')ballAt(Bl.x,heightAt(Bl.x,Bl.z)+0.04+Bl.y,Bl.z,0.04,col);}};return G;}
function tag([cx,cz]){const P=[];for(let i=0;i<4;i++){const a=i/4*TAU;P.push({x:cx+Math.cos(a)*2.5,z:cz+Math.sin(a)*2.5,vx:0,vz:0,yaw:0,seed:6600+i*7,b:null,w:0,tx:cx,tz:cz});}
  const G={kind:'tag',x:cx,z:cz,r:6,P,it:0,pause:0,box:[],want:()=>{const h=dayH();return !rain()&&h>=10&&h<18;},hide(){for(const p of P)if(p.b)p.b.hide();},
    step(dt){G.pause-=dt;const it=P[G.it];for(let i=0;i<4;i++){const p=P[i];let tx,tz,vm;
        if(G.pause>0){tx=p.x;tz=p.z;vm=0;}
        else if(i===G.it){let bd=1e9,bp=null;for(const q of P)if(q!==p){const d=hyp(q.x-p.x,q.z-p.z);if(d<bd){bd=d;bp=q;}}tx=bp.x;tz=bp.z;vm=3.3;if(bd<0.45){G.it=P.indexOf(bp);G.pause=1.4;}}
        else{const dx=p.x-it.x,dz=p.z-it.z,d=hyp(dx,dz)||1;if(d<4){tx=p.x+dx/d*3;tz=p.z+dz/d*3;vm=3.0;}else{if((p.w-=dt)<=0||hyp(p.tx-p.x,p.tz-p.z)<0.4){p.w=1+Math.random()*2;const a=Math.random()*TAU,r=Math.random()*4.5;p.tx=cx+Math.cos(a)*r;p.tz=cz+Math.sin(a)*r;}tx=p.tx;tz=p.tz;vm=1.4;}
          const rc=hyp(tx-cx,tz-cz);if(rc>5.2){tx=cx+(tx-cx)*5.2/rc;tz=cz+(tz-cz)*5.2/rc;}}
        const dx=tx-p.x,dz=tz-p.z,d=hyp(dx,dz),want=d>0.1?Math.min(vm,d*2.5):0,k=Math.min(1,dt*4);p.vx+=((d?dx/d:0)*want-p.vx)*k;p.vz+=((d?dz/d:0)*want-p.vz)*k;const nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;if(lawn(nx,nz,0)){p.x=nx;p.z=nz;}}},
    draw(dt){for(const p of P){if(!p.b)p.b=mkBody(p.seed,{kit:pick(['man','woman']),s:RR(0.6,0.7)});const b=p.b;if(!b.ready)continue;const sp=hyp(p.vx,p.vz);if(sp>0.3)p.yaw+=angDiff(p.yaw,Math.atan2(p.vx,p.vz))*Math.min(1,dt*8);
      if(G.pause>0)b.play('laugh',dt);else runClip(b,sp,dt);const y=heightAt(p.x,p.z);show(b,p.x,y,p.z,p.yaw);}}};return G;}
/* the still ones: picnics, yoga, a reader, someone in the sun (members that walk in and out) */
function stillGroup(kind,x,z,mem,box2,want,dur){const G={kind,x,z,r:3,mem,box:box2,want,seen:false,hide(){for(const m of mem)if(m.b)m.b.hide();}};return G;}
function picnic([x,z],i){const yaw=rnd()*TAU,c=pick([0xc83a3a,0x3a6ab0,0xe8e0d0,0xd8b048,0x3a8a5a,0xd85a8a]);const bx=[box(x,z,yaw,2.0,0.025,1.6,c,0.005),box(x+Math.cos(yaw)*0.55,z-Math.sin(yaw)*0.55,yaw,0.42,0.28,0.3,0x9a6a32,0.03),box(x+Math.cos(yaw)*0.55,z-Math.sin(yaw)*0.55,yaw,0.44,0.03,0.32,0x7a4a22,0.31)];
  if(rnd()<0.6)bx.push(box(x-Math.cos(yaw)*0.3+Math.sin(yaw)*0.2,z+Math.sin(yaw)*0.3+Math.cos(yaw)*0.2,yaw,0.32,0.06,0.32,0xf2ece0,0.03));/* a plate of something */
  const n=2+Math.floor(rnd()*3),mem=[],h0=10.8+rnd()*1.5+i*0.4,h1=17.2+rnd()*1.7;
  for(let k=0;k<n;k++){const a=yaw+k/n*TAU+0.4,r=0.95,mx=x+Math.sin(a)*r,mz=z+Math.cos(a)*r,lie=k===n-1&&rnd()<0.35;
    mem.push(member({x:mx,z:mz,yaw:Math.atan2(x-mx,z-mz),base:'sitG',clips:lie?['grassLie']:pick([['grassEat','grassTalk','sitG','grassLaugh'],['grassTalk','grassEat','grassLaugh'],['sitG','grassEat','grassPhone','grassTalk']]),s:n>2&&k===1&&rnd()<0.5?RR(0.62,0.7):undefined,hA:h0+k*0.15,hL:h1,wait:0}));}
  return stillGroup('picnic',x,z,mem,bx,()=>!rain()&&!winter());}
function yoga([x,z]){const yaw=rnd()*TAU,mem=[],bx=[];for(let k=0;k<3;k++){const lu=(k-1)*1.3,mx=x+Math.cos(yaw)*lu,mz=z-Math.sin(yaw)*lu;bx.push(box(mx,mz,yaw,0.62,0.012,1.75,pick([0x7a4ab0,0x2a9a9a,0xd85a7a,0x4a7ad8]),0.004));
    mem.push(member({x:mx,z:mz,yaw,base:'stand',clips:['yogaW','yogaT','yogaW','lotus'],dur:[7,7],kit:k===1?'casual':'woman',hA:8.2+k*0.05,hL:11.3,wait:0}));}
  const G=stillGroup('yoga',x,z,mem,bx,()=>!rain()&&!winter());G.sync=1;return G;}
function solo([x,z],kind){const yaw=rnd()*TAU,bx=[box(x,z,yaw,kind==='sun'?0.85:1.4,0.02,kind==='sun'?1.9:1.2,kind==='sun'?pick([0x2a9ad8,0xf2c81a,0xe86a3a]):pick([0x3a6ab0,0xd8b048]),0.004)];
  const mem=[member({x,z,yaw,base:'sitG',clips:kind==='sun'?['grassLie']:['grassRead','grassRead','sitG'],dur:[25,60],hA:kind==='sun'?11.3:10.2,hL:kind==='sun'?16.2:17.9,wait:0})];
  return stillGroup(kind,x,z,mem,bx,()=>!rain()&&!winter());}

// ---------------------------------------------------------------- each frame
let tried=0;
function step(dt,t){if(!L.st){if((tried-=dt)>0)return;tried=2;if(!DETAILS.proj||!DETAILS.champHull)return;try{L.st=build()?1:-1;}catch(e){console.error('[champ] build failed',e);L.st=-1;}if(L.st<1)return;}
  if(L.st<0)return;const cd=camD(L.cx,L.cz),near=cd<L.R+170&&!S.indoor&&S.npcs!==false;
  if(!near){if(L.shown){L.shown=false;IB.visible=IS.visible=false;for(const g of L.grp)g.hide();for(const g of L.aud.mem)for(const m of g.mem)if(m.b&&m.st==='on'){m.b.hide();}}return;}
  if(!L.shown){L.shown=true;IB.visible=IS.visible=true;}
  _pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);nS=0;const h=hh(),H24=dayH();
  for(const g of L.grp){const seen=inSight(g.x,g.z,g.r);g.seen=seen;
    if(g.mem){/* still groups: each member by the hour */let any=false;for(const m of g.mem){const want=g.want()&&H24>=m.hA&&H24<m.hL;memberStep(m,want,dt,g,want?H24-m.hA<0.5:H24>=m.hL&&H24-m.hL<0.5);if(m.st!=='off')any=true;}
      if(g.sync&&g.mem[0].st==='on'){const c=Math.floor(t/7)%4;for(const m of g.mem){m.ci=c;m.ct=99;}}/* (the yoga class: one pose all together) */
      for(const i of g.box)setBox(i,any);continue;}
    const want=g.want();if(want!==!!g.on&&!seen){g.on=want;if(!want)g.hide();}/* (games start and stop out of sight) */
    for(const i of g.box)setBox(i,!!g.on);if(!g.on)continue;g.step(Math.min(dt,0.05));if(humanReady())g.draw(dt,t);}
  /* the film crowd: in by dusk, home after the film (in the rain only a few, under the snow fewer) */
  {const A=L.aud,share=rain()?0.15:snow()?0.4:winter()?0.7:1;for(const g of A.mem){g.seen=inSight(g.mem[0].x,g.mem[0].z,2);let any=false;
      for(const m of g.mem){const want=h>=m.hA&&h<m.hL&&m.q<share;memberStep(m,want,dt,g,want?h-m.hA<0.5:h>=m.hL&&h-m.hL<0.5);if(m.st!=='off')any=true;}for(const i of g.box)setBox(i,any);}}
  for(let i=nS;i<8;i++){IS.setMatrixAt(i,_m.makeScale(0,0,0));}IS.instanceMatrix.needsUpdate=true;}

/* parklife.js puts this in the critters' list: update(dt,t) runs with the town's NPCs */
export class ChampLife{constructor(){this.g=new THREE.Group();this.g.visible=false;this.pos=new THREE.Vector3(1e5,0,1e5);}update(dt,t){step(dt,t);}}
