// ============================================================================
//  Place Jacques-Cartier, the fourteen houses' own people (2026-12-27, the brief's Step 6). IMAGINED, all of it, on the Alive layer (S.noAlive).
//  The square is a hill, and that is the story: one person at each house, each with a round nobody else has. Now and then the trattoria's cook drops a
//  lemon. It rolls down past everybody (each has their own way of seeing it go by) to the warehouse at the bottom, where a man with a bowl waits for it.
//  He keeps what comes down. At seven he has enough for a jug, drinks, and starts again. Miko can chase the lemon: her nose sends it on.
//  One draw for the things (crate, stool, bowl, the lemon a moving part), the people are the town's own.
// ============================================================================
import {THREE,S,scene,camera,clamp} from './core.js';
import {CLK} from './daytime.js';
import {shadowAt} from './actors.js';
import * as K from './streetkit.js';
import {PJB} from './pjcbuild.js';
const PI=Math.PI,hyp=Math.hypot,LEMON=0xf2cf2a;
export const PL={ready:false,err:null,n:0,ball:null,W:[]};
const wear=(top,leg,shoe=0x3a2a1e)=>fl=>{fl.pal[1]=fl.pal[2]=top;fl.pal[3]=fl.pal[4]=top;fl.pal[6]=fl.pal[7]=leg;fl.pal[8]=shoe;fl.pat=0;};
/* r: the round, [along the front, out from it, seconds there, facing (o out, i in, u up the hill, d down it), what they do]; h their hours; see: what they do as the lemon goes by */
const CREW={
  mallard:{kit:'woman',seed:9611,hat:'cap',d:[0x2f6a8a,0x2a2e3a],h:[9,19],see:'point',r:[[3.4,1.6,9,'o','mapH'],[3.4,1.6,5,'d','mapPt'],[4.6,2.1,6,'o','lookUp'],[2.4,1.8,4,'o','greet']]},
  pub:{kit:'man',seed:9623,d:[0x24382e,0x1c1c20],h:[11,25],see:'shrug',r:[[9.0,1.5,8,'i','sweep'],[6.2,1.5,7,'u','sweep'],[3.0,1.5,8,'d','sweep'],[5.4,1.2,6,'o','armsX']]},
  gio:{kit:'man',seed:9641,d:[0xf0ece2,0x4a4c52],h:[10,22],see:'hair',cook:1,r:[[10.3,1.7,6,'o','idleBox'],[10.0,1.6,5,'i','browse'],[8.2,1.8,5,'d','hips'],[9.4,1.7,4,'o','talk2']]},
  chariot:{kit:'dress',seed:9653,d:[0x1c1a20,0x1c1a20],h:[10,18],see:'watch',r:[[13.4,3.1,7,'i','hips'],[14.0,1.4,4,'i','point'],[12.2,3.4,6,'i','look'],[13.0,3.0,5,'i','photo']]},
  arches:{kit:'hoodie',seed:9671,hat:'cap',d:[0xc8503a,0x2a2e3a],h:[11,23],see:'laugh',r:[[13.9,1.9,8,'o','present'],[12.9,2.2,5,'d','eat'],[14.3,1.6,5,'o','callOut']]},
  jacopo:{kit:'suit',seed:9689,d:[0xf2f0ea,0x141416],h:[11.5,23],see:'clap',r:[[7.4,1.4,6,'i','wipe'],[8.4,1.8,3,'o','bow'],[8.8,1.8,7,'o','tray'],[6.6,1.5,5,'i','wipe']]},
  maggie:{kit:'woman',seed:9697,d:[0x6a2430,0x1c1a20],h:[11.5,23],see:'nod',r:[[6.0,1.6,8,'o','book'],[4.6,1.9,4,'u','call'],[6.8,1.8,5,'o','thumb'],[3.6,1.6,6,'o','book']]},
  dq:{kit:'casual',seed:9719,hat:'cap',d:[0x3a6ab0,0xe8e4da],h:[11,23],see:'hop',r:[[3.0,1.5,8,'o','lick'],[3.4,1.8,5,'d','yawn'],[2.6,1.6,4,'o','wave']]},
  long:{kit:'woman',seed:9733,d:[0x7a6a9a,0x4a4038],h:[8,21],see:'lookUp',r:[[14.2,1.5,10,'o','feedBirds'],[12.4,2.0,6,'d','idle2'],[15.4,1.7,8,'u','feedBirds']]},
  ware:{kit:'man',seed:9749,hat:'cap',d:[0x5a7a8a,0x3a3a44],h:[8,22],see:'idle',keep:1,r:[[15.2,1.5,9,'u','watch'],[16.8,1.9,6,'u','stretch'],[15.0,1.4,7,'o','scratch']]},
  ben:{kit:'hoodie',seed:9767,d:[0x3f8a5a,0x2e3440],h:[11,23],see:'bop',r:[[5.0,1.4,7,'i','dance2'],[6.6,1.7,5,'o','bop'],[4.4,1.8,4,'o','sip']]},
  cartier:{kit:'casual',seed:9781,hat:'beret',d:[0x4a6a3a,0x5a4a38],h:[8,20],see:'binoc',r:[[6.8,1.3,7,'i','tieShoe'],[4.6,1.4,6,'i','pat'],[7.8,2.0,5,'o','stretch']]},
  green:{kit:'dress',seed:9787,d:[0xe0a03a,0x3a2a1e],h:[9,21],see:'photo',r:[[7.0,1.6,7,'o','binoc'],[8.4,1.5,5,'i','browse'],[6.0,1.8,5,'o','pose']]},
  corner:{kit:'suit',seed:9803,hat:'top',d:[0x7a2430,0x26262a],h:[7,24],see:'wave',r:[[19.4,1.7,8,'o','idleBags'],[20.0,2.2,4,'u','call'],[18.4,1.8,6,'o','smoke'],[19.6,1.8,4,'o','bow']]}};
const DOWN=['gio','chariot','arches','jacopo','maggie','dq','long','ware'];/* (the west side from the trattoria to the water) */
let B=null,tt=0;
const lane=H=>{const f=H.f,o=Math.atan2(f.nx,f.nz),t=Math.atan2(f.tx,f.tz);return {at:(u,v)=>f.W(u,v),yaw:(u,k)=>o,face:k=>{const up=H.up?0:PI;return k==='i'?o+PI:k==='u'?t+up:k==='d'?t+PI-up:o;}};};
function build(){const by=k=>PJB.houses.find(h=>h.key===k);
  for(const k in CREW){const H=by(k),q=CREW[k];if(!H)continue;const g=u=>K.ground(...H.f.W(u,1.5));H.up=g(H.len)>g(0);const L=lane(H);
    PL.W.push({k,q,H,L,a:new K.Actor(L,{kit:q.kit,seed:q.seed,hat:q.hat,dress:wear(...q.d),clips:[...new Set(q.r.map(r=>r[4]).concat(q.see,'nod','sip','idleUmb','pat'))]}),i:0,t:0,see:0});}
  const G=by('gio'),W=by('ware');if(!G||!W)return;B=new K.Bld();
  const put=(H,u,v)=>{const [x,z]=H.f.W(u,v),y=K.ground(x,z);B.on(x,y,z,Math.atan2(H.f.nx,H.f.nz));return [x,y,z];};
  /* the crate of lemons by the trattoria's window */put(G,8.9,0.62);const O=0xb08a54;for(const s of [-1,1]){for(let i=0;i<3;i++){B.box(0,0.06+i*0.09,s*0.17,0.52,0.07,0.014,O);B.box(s*0.26,0.06+i*0.09,0,0.014,0.07,0.34,O);}for(const e of [-1,1])B.box(s*0.24,0.14,e*0.155,0.03,0.28,0.03,0x8a6a3c);}B.box(0,0.02,0,0.5,0.014,0.32,O);
  const lem=(x,y,z,a=0)=>B.add(new THREE.SphereGeometry(0.036,9,7),LEMON,K.mx(x,y,z,0,a,0).multiply(new THREE.Matrix4().makeScale(1.28,1,1)));
  for(let i=0;i<24;i++)lem(-0.19+(i%6)*0.076,0.225+((i*7)%3)*0.016,-0.11+Math.floor(i/6)*0.073,i*1.3);
  /* the stool and the bowl at the foot of the hill; the lemons in it are counted */PL.bowl=put(W,14.2,0.75);B.lathe([[0,0.44],[0.17,0.44],[0.175,0.46],[0.17,0.48],[0,0.48]],0x7a5434,16);for(let i=0;i<3;i++){const a=i*PI*2/3+0.4;B.rod([Math.cos(a)*0.1,0.45,Math.sin(a)*0.1],[Math.cos(a)*0.17,0,Math.sin(a)*0.17],0.014,0x6a4428);}
  B.lathe([[0.05,0.485],[0.09,0.5],[0.145,0.56],[0.155,0.6],[0.145,0.6],[0.085,0.515],[0,0.508]],0x3a6a9a,18);
  const P=[[0,0],[0.07,0.01],[-0.07,0.015],[0.01,0.075],[-0.01,-0.075],[0.035,0.03],[-0.03,-0.025]];P.forEach(([x,z],i)=>{B.e=10+i;lem(x,i>4?0.605:0.555,z,i);});B.e=0;
  /* the one that gets away */B.on(0,0,0);B.bone=1;lem(0,0,0);B.bone=0;
  PL.m=K.propMesh(B,{bones:2,count:true,name:'pjcLemons'});B=null;scene.add(PL.m);PL.bone=PL.m.material.userData.uB.value[1];PL.bone.makeScale(0,0,0);
  /* its way: a line in front of every house, from the crate down to the stool */const T=[];for(const k of DOWN){const H=by(k);if(!H)continue;const a=k==='gio'?8.6:H.up?H.len-0.8:0.8,b=k==='ware'?15.9:H.up?0.8:H.len-0.8,n=Math.max(2,Math.ceil(Math.abs(b-a)/1.5));for(let i=0;i<=n;i++){const u=a+(b-a)*i/n,v=k==='gio'&&i<2?1.3+i*0.8:k==='ware'&&i>=n-1?2.4-(i-n+1)*0.6:2.75+0.25*Math.sin(u*0.7);const [x,z]=H.f.W(u,v);T.push([x,z]);}}
  const D=[0];for(let i=1;i<T.length;i++)D.push(D[i-1]+hyp(T[i][0]-T[i-1][0],T[i][1]-T[i-1][1]));PL.way={T,D,len:D[D.length-1]};}
const _q=new THREE.Quaternion(),_ax=new THREE.Vector3(),_p=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1);
function roll(dt){const b=PL.ball;if(!b)return;const {T,D,len}=PL.way;const near=hyp(K.dog.pos.x-b.x,K.dog.pos.z-b.z);if(near<0.55&&b.kick<=0){b.kick=1.1;b.v+=1.6;b.side=((K.dog.pos.x-b.x)*b.dz-(K.dog.pos.z-b.z)*b.dx)>0?-1:1;K.snd('thump',b.x,b.z,{made:1,vol:0.12,range:12,rate:2.2});}
  b.kick-=dt;b.v+=(2.5-b.v)*Math.min(1,dt*0.9);b.s+=b.v*dt;while(b.i<D.length-2&&D[b.i+1]<b.s)b.i++;const f=clamp((b.s-D[b.i])/(D[b.i+1]-D[b.i]||1),0,1),A=T[b.i],C=T[b.i+1],l=hyp(C[0]-A[0],C[1]-A[1])||1;
  b.dx=C[0]*1-A[0];b.dz=C[1]-A[1];b.dx/=l;b.dz/=l;b.off+=((b.kick>0?b.side*0.55:0)-b.off)*Math.min(1,dt*4);b.x=A[0]+(C[0]-A[0])*f-b.dz*b.off;b.z=A[1]+(C[1]-A[1])*f+b.dx*b.off;const y=K.ground(b.x,b.z),hop=0.035*Math.abs(Math.sin(b.s*2.3))*(b.v>1?1:0)+(b.kick>0.6?0.12*Math.sin((1.1-b.kick)*2*PI):0);
  b.a+=b.v*dt/0.037;_q.setFromAxisAngle(_ax.set(b.dz,0,-b.dx),b.a%(PI*2));PL.bone.compose(_p.set(b.x,y+0.037+hop,b.z),_q,_s);shadowAt(b.x,y,b.z,0.1,0.35,0);
  for(const w of PL.W)if(w.a.on&&!w.q.cook&&!w.q.keep&&!w.saw&&hyp(w.a.x-b.x,w.a.z-b.z)<5){w.saw=1;w.see=3.4;}
  if(b.s>=len){PL.ball=null;PL.bone.makeScale(0,0,0);const w=PL.W.find(w=>w.q.keep);if(w)w.got=3.2;K.snd('thump',b.x,b.z,{made:1,vol:0.14,range:14,rate:1.8});}}
function start(){const [x,z]=PL.way.T[0];for(const w of PL.W){w.saw=0;if(w.q.cook&&w.a.on)w.see=3;}PL.ball={s:0,i:0,v:0.6,a:0,off:0,kick:0,side:1,x,z,dx:0,dz:1};PL.rolls=(PL.rolls||0)+1;}
const _v=new THREE.Vector3(),unseen=a=>{const dx=a.x-camera.position.x,dz=a.z-camera.position.z;if(dx*dx+dz*dz>2000)return true;camera.getWorldDirection(_v);return dx*_v.x+dz*_v.z<-1;};
function step(w,dt){const {a,q,L}=w,open=K.inHours(CLK.h,q.h[0],q.h[1]%24);
  if(!a.on){if(!open)return;const r=q.r[0];a.x=L.at(r[0],r[1])[0];a.z=L.at(r[0],r[1])[1];if(!unseen(a)&&PL.t>3)return;a.put(r[0],r[1],L.face(r[3]));w.i=0;w.t=r[2];a.act(r[4]);}
  if(!open&&unseen(a)&&!PL.ball){a.on=false;return;}
  if(w.see>0&&!a.busy){w.see-=dt;const b=PL.ball;if(b)a.look(b.x,b.z);a.act(w.see<=0?q.r[w.i][4]:q.see);if(w.see<=0)a.face=L.face(q.r[w.i][3]);return;}
  if(q.keep){/* he sees it coming, steps out, has it, puts it in the bowl; seven make a jug */const b=PL.ball;if(w.got>0){w.got-=dt;a.look(PL.bowl[0],PL.bowl[2]);a.act(w.got>1.6?'pat':'nod');if(w.got<=0){PL.n++;w.t=0;}return;}
    if(PL.n>=7){w.jug=(w.jug||0)+dt;a.look(...L.at(15,6));a.act('sip');if(w.jug>9){w.jug=0;PL.n=0;}return;}
    if(b&&PL.way.len-b.s<26){if(!w.wait){w.wait=1;a.go([[14.9,1.65]],{sp:1.1,end:'watch'});}else if(!a.busy){a.look(b.x,b.z);a.act(PL.way.len-b.s<3?'pat':'watch');}return;}w.wait=0;}
  if(a.busy)return;if(S.weather==='rain'){a.act('idleUmb');return;}if((w.t-=dt)>0)return;
  w.i=(w.i+1)%q.r.length;const r=q.r[w.i];w.t=r[2]*(0.85+Math.random()*0.4);a.go([[r[0],r[1]]],{sp:0.9,f:L.face(r[3]),end:r[4]});
  if(q.cook&&w.i===1&&!PL.ball&&PL.way&&PL.wait<=0&&K.winter()===false){PL.wait=70+Math.random()*60;PL.go=1.6;}}
export function updatePjcLife(dt){if(PL.err)return;try{
  if(!PL.ready){if((tt+=dt)<1)return;tt=0;if(S.noAlive||!K.ready()||!K.PP.PEOPLE.ready||!PJB.houses||!PJB.houses.some(h=>h.row&&h.f))return;if(hyp(camera.position.x-290,camera.position.z+350)>260)return;build();PL.ready=true;PL.t=0;PL.wait=12;return;}
  const off=S.noAlive||S.indoor||hyp(camera.position.x-290,camera.position.z+350)>210;if(PL.m)PL.m.visible=!off;if(off){if(PL.on)for(const w of PL.W)w.a.hide();PL.on=false;return;}
  PL.on=true;PL.t+=dt;PL.wait-=dt;K.tickU(dt);if(PL.go>0&&(PL.go-=dt)<=0)start();roll(dt);if(PL.m)PL.m.material.userData.uN.value=PL.n;
  for(const w of PL.W){step(w,dt);w.a.tick(dt,60);}
}catch(e){PL.err=e;console.error('[pjclife]',e);}}
try{window.__pjclife=PL;}catch(e){}
