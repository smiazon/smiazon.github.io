// ================================================================ Rue Saint-Paul (2026-12-25, the brief's Step 6): the street's own layer.
//  The secret: every shop door on the street has a brass bell on a bracket, and each bell is the next note of one tune. Walk east along the street
//  and it plays from end to end. A bell also rings when somebody opens its door. IMAGINED, so all of it is on the Alive layer (S.noAlive).
//  The tune is ours. The bell is one real strike (audio/oneshots/bikebell_1, its note 1604 Hz) turned up or down to each note.
import {THREE,PI,TAU,clamp,S,scene,camera} from './core.js';
import {ROADS,GROUND_SNOW} from './world.js';import {MARCHE,updateMarche} from './marche.js';
import {dog} from './actors.js';
import {AU,recBuf,SFX_FILES} from './audio.js';
import {SH} from './shoplife.js';
import {SOC} from './society.js';
import {DOORCLOCKS} from './shopkit.js';import {CLK} from './daytime.js';
const BASE=1604,hyp=Math.hypot;
/* steps from D6 in D major; four phrases of eight: out, back, up, home */
const TUNE=[0,2,4,7,4,2,4,2, 0,2,4,7,9,7,4,7, 9,12,11,9,7,9,7,4, 5,4,2,4,7,4,2,0];
/* for n bells: the tune as often as it fits, then its closing notes once more, so the last bell of the street is always home */
let NOTE=[];const score=n=>{const L=[];while(L.length+TUNE.length<=n)L.push(...TUNE);const k=n-L.length;if(k>0)L.push(...TUNE.slice(-k));return L.map(q=>1174.66*Math.pow(2,q/12)/BASE);};
const SP={ready:false,L:[],by:new Map(),im:null,last:null,rung:0,log:null,t:0};
function lineAt(x,z,max){let b=null,bd=max;for(const p of SP.seg){const dx=p[2]-p[0],dz=p[3]-p[1],q=dx*dx+dz*dz||1,t=clamp(((x-p[0])*dx+(z-p[1])*dz)/q,0,1),X=p[0]+dx*t,Z=p[1]+dz*t,d=hyp(x-X,z-Z);if(d<bd){bd=d;b={x:X,z:Z,d};}}return b;}
/* one bell: the bracket's arm and curl in dark iron, the cup, its lip and clapper in brass; hung from its top (0,0,0) so it swings there */
function bellGeo(){const P=[],C=[],col=new THREE.Color(),add=(g,h)=>{const n=g.index?g.toNonIndexed():g;P.push(...n.attributes.position.array);col.setHex(h);for(let i=0;i<n.attributes.position.count;i++)C.push(col.r,col.g,col.b);};
  const prof=[[0.012,0],[0.03,-0.006],[0.042,-0.03],[0.048,-0.065],[0.062,-0.098],[0.078,-0.112],[0.074,-0.116],[0.05,-0.09]].map(p=>new THREE.Vector2(p[0],p[1]));add(new THREE.LatheGeometry(prof,18),0x8a6426);
  add(new THREE.SphereGeometry(0.014,10,8).translate(0,-0.12,0),0x4a3413);add(new THREE.TorusGeometry(0.014,0.004,6,14).translate(0,0.012,0),0x8a6426);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g;}
function armGeo(){const c=new THREE.CatmullRomCurve3([[0,-0.16,-0.2],[0,-0.05,-0.19],[0,0.04,-0.13],[0,0.07,-0.05],[0,0.045,0.01],[0,0.02,0]].map(p=>new THREE.Vector3(...p))),a=new THREE.TubeGeometry(c,18,0.0075,7,false).toNonIndexed(),b=new THREE.BoxGeometry(0.035,0.2,0.012).translate(0,-0.1,-0.2).toNonIndexed();
  const P=[...a.attributes.position.array,...b.attributes.position.array],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;}
function build(){SP.ready=true;SP.seg=[];for(const r of ROADS)if(/^Rue Saint-Paul( |$)/.test(r.name||''))for(let i=0;i+1<r.pts.length;i++){const a=r.pts[i],b=r.pts[i+1];SP.seg.push(Array.isArray(a)?[a[0],a[1],b[0],b[1]]:[a.x,a.z,b.x,b.z]);}
  if(!SP.seg.length)return;const D=[];const had=new Set();
  for(const F of SH.FR){const d=F.d;if(!d||had.has(d)||(d.h||2.3)<1.7)continue;const q=lineAt(d.x,d.z,15);if(!q||(q.x-d.x)*d.nx+(q.z-d.z)*d.nz<0.7*q.d)continue;had.add(d);D.push({d,F,z:q.z,x:q.x,i:0,sw:0,sv:0});}
  /* east is where z falls: the doors in the order she meets them; two within 6 m share a note */
  D.sort((a,b)=>b.z-a.z);let n=-1,px=1e9,pz=1e9;for(const e of D){if(hyp(e.x-px,e.z-pz)>6){n++;px=e.x;pz=e.z;}e.i=n;SP.by.set(e.d,e);if(!SP.L[n])SP.L[n]={i:n,x:px,z:pz,D:[],t:-99};SP.L[n].D.push(e);}
  SP.D=D;if(!D.length)return;NOTE=score(SP.L.length);SP.notes=NOTE;const m=new THREE.InstancedMesh(bellGeo(),new THREE.MeshStandardMaterial({vertexColors:true,metalness:0.75,roughness:0.34}),D.length),a=new THREE.InstancedMesh(armGeo(),new THREE.MeshLambertMaterial({color:0x17181a}),D.length);
  m.count=a.count=0;for(const e of D)e.k=-1;for(const q of [m,a]){q.name='doorBells';q.frustumCulled=false;q.receiveShadow=true;scene.add(q);}SP.im=m;SP.arm=a;}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(0,0,0,'YXZ'),_p=new THREE.Vector3(),_s=new THREE.Vector3(1.5,1.5,1.5);
function place(m,e){if(e.k<0)return;const d=e.d,w=(d.w||1)/2+0.05;_e.set(m===SP.im?e.sw:0,Math.atan2(d.nx,d.nz),0);_p.set(d.x+d.nx*0.32-d.nz*w,d.y+Math.min(d.h||2.3,2.5)-0.06,d.z+d.nz*0.32+d.nx*w);m.setMatrixAt(e.k,_m.compose(_p,_q.setFromEuler(_e),_s));}
/* the strike: always the first take (its note is the one measured), tuned, placed left or right of her */
function strike(e,vol){e.sv=2.6;SP.rung++;if(SP.log)SP.log.push(e.i);const c=AU.ctx;if(!c||!AU.on)return;if(!recBuf('bikebell'))return;const L=AU.sfxBuf.bikebell,k=Math.max(0,(SFX_FILES.bikebell||[]).findIndex(f=>/_1\./.test(f))),b=L[k]||L[0];
  const d=e.d,dx=d.x-camera.position.x,dz=d.z-camera.position.z,r=hyp(dx,dz),v=clamp(1-r/34,0,1);if(v<=0)return;const f=camera.getWorldDirection(_p),t=c.currentTime,s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();
  s.buffer=b;s.playbackRate.value=NOTE[e.i];g.gain.setValueAtTime(vol*v*AU.vol.sfx,t);g.gain.setTargetAtTime(0,t+0.9,0.35);p.pan.value=clamp((dx*-f.z+dz*f.x)/(r+0.1),-1,1)*0.6;s.connect(g);g.connect(p);p.connect(AU.sfx);if(AU.rev){const w=c.createGain();w.gain.value=0.25;p.connect(w);w.connect(AU.rev);}s.start(t);s.stop(t+2.6);}
/* the clock over the spaghetti house's door (it is there in the street photos): its two hands follow the town's one clock */
let HANDS=null,hm=-1;function clockHands(){if(!HANDS){HANDS=[];const m=new THREE.MeshBasicMaterial({color:0x17171a});for(const c of DOORCLOCKS)for(const [l,w] of [[0.56,0.03],[0.8,0.02]]){const g=new THREE.BoxGeometry(w,c.r*l,0.006).translate(0,c.r*l*0.42,0),h=new THREE.Mesh(g,m);h.name='doorClock';h.position.set(c.x,c.y,c.z);h.rotation.order='YXZ';h.rotation.y=c.ry;scene.add(h);HANDS.push(h);}}
  const n=Math.floor(CLK.h*60);if(n===hm)return;hm=n;HANDS.forEach((h,i)=>{h.rotation.z=-(i%2?(n%60)/60:(n%720)/720)*TAU;});}
export function updateStPaul(dt){
  if(MARCHE.built){const a=camera.position.x-384,b=camera.position.z+486;updateMarche(GROUND_SNOW.value,a*a+b*b);}
  if(!SP.ready){if((SP.t+=dt)<1)return;SP.t=0;if(!SH.ready||!SH.FR.length||!ROADS.length)return;build();return;}
  if(!SP.im)return;const on=!S.noAlive;SP.im.visible=SP.arm.visible=on&&SP.im.count>0;if(DOORCLOCKS.length&&!S.indoor)clockHands();if(!on||S.indoor)return;SP.t+=dt;
  /* she goes by: the note of the door she has just passed */
  const x=dog.pos.x,z=dog.pos.z,q=lineAt(x,z,9);if(q){const a=SP.last;if(a&&hyp(q.x-a.x,q.z-a.z)<4&&Math.abs(q.z-a.z)+Math.abs(q.x-a.x)>1e-4)for(const N of SP.L){const u0=(a.x-N.x)*(q.x-a.x)+(a.z-N.z)*(q.z-a.z),u1=(q.x-N.x)*(q.x-a.x)+(q.z-N.z)*(q.z-a.z);if(u0<0&&u1>=0&&hyp(q.x-N.x,q.z-N.z)<4&&SP.t-N.t>6){N.t=SP.t;let b=N.D[0];for(const e of N.D)if(hyp(e.d.x-x,e.d.z-z)<hyp(b.d.x-x,b.d.z-z))b=e;strike(b,0.16);break;}}SP.last=q;}else SP.last=null;
  /* somebody opens one */
  for(const U of SOC.DU||[]){const e=U.d&&SP.by.get(U.d);if(e){if(U.want&&!e.open&&U.a<0.5)strike(e,0.12);e.open=U.want?1:0;}}
  /* (2026-12-25: all the bells of the street were drawn from anywhere in town, 150,000 triangles: now the ones within 75 m of the eye, a bell is 24 cm) */
  if((SP.nt=(SP.nt||0)-dt)<0){SP.nt=0.4;const cx=camera.position.x,cz=camera.position.z,L=SP.near||(SP.near=[]);L.length=0;for(const e of SP.D){e.k=-1;if(hyp(e.d.x-cx,e.d.z-cz)<75)L.push(e);}L.forEach((e,k)=>{e.k=k;place(SP.im,e);place(SP.arm,e);});SP.im.count=SP.arm.count=L.length;SP.im.visible=SP.arm.visible=L.length>0;SP.im.instanceMatrix.needsUpdate=SP.arm.instanceMatrix.needsUpdate=true;}
  let ch=false;for(const e of SP.D)if(e.sv||e.sw){const h=Math.min(dt,0.04);e.sv+=(-90*e.sw-2.4*e.sv)*h;e.sw+=e.sv*h;if(Math.abs(e.sv)<0.02&&Math.abs(e.sw)<0.003)e.sv=e.sw=0;place(SP.im,e);ch=true;}if(ch)SP.im.instanceMatrix.needsUpdate=true;}
try{window.__stp=SP;}catch(e){}
