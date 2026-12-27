// SILO 5: your hands. Two of them, jointed, on arms that hang from shoulders. Everything is on a spring:
// the right one carries the lamp and is always a little late, the left one does the work.
//   model space   wrist at 0, fingers along -z, back of the hand +y, forearm along +z (a right hand; the left is its mirror)
import { THREE, S, V, Q, qE, rand, clamp, lerp, sstep, damp, drift, cam, scene } from './core.js';
import { hit } from './grid.js';
import { PR, rc, setSdf, sdf, meshField, pd, vn3 } from './sculpt.js';
const nz=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
/* ============================ bones ============================ */
const RAD=[[.0108,.0099,.0090,.0076],[.0112,.0102,.0093,.0078],[.0106,.0097,.0088,.0075],[.0094,.0086,.0078,.0066],[.0162,.0136,.0117,.0095]];
const CH=[[[-.0315,.003,-.088],[-.12,0,-1],[.044,.027,.021]],[[-.0098,.006,-.093],[-.025,0,-1],[.048,.031,.022]],[[.0118,.0045,-.088],[.08,0,-1],[.044,.029,.021]],[[.0308,-.001,-.079],[.19,0,-1],[.035,.022,.019]]].map(([p,d,l])=>{d=nz(d);const o=[p];for(const k of l)o.push(add(o[o.length-1],d,k));return o});
CH.push([[-.024,-.012,-.020],[-.050,-.021,-.054],[-.0655,-.026,-.086],[-.074,-.0285,-.112]]);
const LEN=CH.map(c=>[0,1,2].map(j=>Math.hypot(...add(c[j+1],c[j],-1)))),DIR=CH.map(c=>[0,1,2].map(j=>nz(add(c[j+1],c[j],-1))));
// each joint folds about one axis; the first of a finger also swings sideways
const AX=CH.map((c,f)=>[0,1,2].map(j=>{const b=f<4?[0,-1,0]:nz([.72,-.69,0]);return nz(cross(DIR[f][j],b))})),SW=CH.map((c,f)=>f<4?[0,1,0]:nz(cross(AX[f][0],DIR[f][0])).map(v=>-v));
const FORE=.285,UPPER=.30,NB=18,q1=Q(),q2=Q(),v1=V(),v2=V(),v3=V();
const jointQ=(q,f,j,a)=>{q.setFromAxisAngle(v1.fromArray(AX[f][j]),a[f*4+1+j]);if(!j)q.premultiply(q2.setFromAxisAngle(v1.fromArray(SW[f]),a[f*4]));return q};
/** Where the joints of one finger end up, for a set of angles. */
function fk(f,a){const q=Q(),p=V(...CH[f][0]),o=[p.toArray()];for(let j=0;j<3;j++){q.multiply(jointQ(q1,f,j,a));p.add(v3.fromArray(DIR[f][j]).multiplyScalar(LEN[f][j]).applyQuaternion(q));o.push(p.toArray())}return o}
/* ============================ poses ============================ */
const pose=(fn,th)=>{const a=new Float32Array(20);for(let f=0;f<4;f++)a.set(fn(f),f*4);a.set(th,16);return a};
const POSE={relax:pose(f=>[0,.34+.07*f,.52+.05*f,.34],[0,.12,.25,.2]),open:pose(f=>[[.10,.02,-.05,-.12][f],.02+.03*f,.10,.08],[-.30,-.15,.05,.02]),spread:pose(f=>[[.17,.05,-.09,-.21][f],-.10+.03*f,.16,.12],[-.45,-.28,.04,.0]),fist:pose(()=>[0,1.32,1.5,.95],[.25,.55,.75,.6])};
const lineD=(p,c,a)=>{const d=add(p,c,-1),t=dot(d,a);return Math.hypot(...add(d,a,-t))};
/** Close every finger round a bar until it touches, one joint after the other, the way a hand does. */
function wrap(c,ax,R,thumbTo){const a=new Float32Array(20),HI=[1.5,1.7,1.25];ax=nz(ax);
  for(let f=0;f<4;f++)for(let j=0;j<3;j++){const k=f*4+1+j;let best=j?.25:.5;for(let t=j?0:-.2;t<=HI[j];t+=.03){a[k]=t;const p=fk(f,a);let m=9;for(let s=.15;s<=1;s+=.17)m=Math.min(m,lineD(add(p[j],add(p[j+1],p[j],-1),s),c,ax));best=t;if(m<R+RAD[f][j+1]*.96)break}a[k]=best}
  if(thumbTo)thumb(a,thumbTo,c,ax,R);return a}
/** Bring the tip of the thumb to a point without going through the bar. */
function thumb(a,to,c,ax,R){const lim=[[-.9,.9],[-.6,1.1],[-.1,1.1],[-.1,1.2]],cost=()=>{const p=fk(4,a);let e=Math.hypot(...add(p[3],to,-1))*30;if(c)for(let j=1;j<3;j++)for(let s=.3;s<=1;s+=.35){const d=lineD(add(p[j],add(p[j+1],p[j],-1),s),c,ax)-R-RAD[4][j+1]*.9;if(d<0)e-=d*60}for(let k=0;k<4;k++)e+=.02*a[16+k]**2;return e};
  let e=cost();for(let st=.4;st>.01;st*=.7)for(let r=0;r<4;r++)for(let k=0;k<4;k++)for(const s of [st,-st]){const o=a[16+k];a[16+k]=clamp(o+s,...lim[k]);const n=cost();if(n<e)e=n;else a[16+k]=o}}
{const p=POSE.pinch=pose(f=>[0,[.72,.82,1.0,1.15][f],[.85,.92,1.1,1.2][f],[.45,.5,.6,.7][f]],[0,0,0,0]),i=fk(0,p)[3],m=fk(1,p)[3];thumb(p,add([(i[0]+m[0])/2,(i[1]+m[1])/2,(i[2]+m[2])/2],[-.002,-.017,.006]))}
const BAR=[0,-.0335,-.080];POSE.bar=wrap(BAR,[1,0,0],.018,[-.036,-.066,-.066]);
/* the lamp lies across the palm from the heel to the root of the first finger */
const TH=.90,RHO=1.22,ZG=.112,LR=.0142,LC=[0,-.0295,-.050],LA=[-Math.cos(TH),0,-Math.sin(TH)];
const basis=(F,N)=>{F=nz(F);N=nz(add(N,F,-dot(N,F)));const Y=N.map(v=>-v),Z=F.map(v=>-v),X=cross(Y,Z);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...X),V(...Y),V(...Z)))};
const GN=[-Math.cos(RHO),Math.sin(RHO),0],GF=add([0,0,-Math.sin(TH)],cross(GN,[0,0,-1]),Math.cos(TH)),GQ=basis(GF,GN),GP=V(0,0,ZG).sub(V(...LC).applyQuaternion(GQ));
const toHand=p=>V(...p).sub(GP).applyQuaternion(GQ.clone().invert()).toArray(),BTN=toHand([-.002,LR+.0125,ZG-.044]),BTN_=toHand([-.002,LR+.0075,ZG-.045]);
POSE.lamp=wrap(LC,LA,LR,BTN);POSE.click=POSE.lamp.slice();thumb(POSE.click,BTN_,LC,LA,LR-.004);
/* ============================ flesh ============================ */
const line=(p,c)=>{let bd=9,bs=0,s0=0;for(let j=0;j<3;j++){const d=add(c[j+1],c[j],-1),L=Math.hypot(...d),t=clamp(dot(add(p,c[j],-1),d)/(L*L)),e=Math.hypot(...add(p,add(c[j],d,t),-1));if(e<bd){bd=e;bs=s0+t*L}s0+=L}return [bd,bs]};
const cutAt=f=>f<4?LEN[f][0]+.004:LEN[4][0]+LEN[4][1]*.55; // the gloves have no fingertips
function fleshHand(){
  PR.length=0;const C=(g,a,c,r1,r2,k)=>{rc('hips',a,c,r1,r2,k);PR[PR.length-1].gp=g};
  CH.forEach((c,f)=>{for(let j=0;j<3;j++)C(f,c[j],c[j+1],RAD[f][j],RAD[f][j+1],.004);if(f<4){C(5,[c[0][0]*.62,.001,-.006],c[0],.0168,.0128,.012);C(5,add(c[0],[0,.0032,.002]),add(c[0],[0,.0032,-.004]),.0112,.0108,.006)}});
  C(5,CH[4][0],CH[4][1],.0175,.0142,.014);C(5,[.021,-.009,-.018],[.029,-.007,-.060],.0165,.0145,.014);C(5,[0,-.002,-.02],[0,-.001,.055],.0245,.0255,.014);
  setSdf((x,y,z,l)=>{const m=[9,9,9,9,9,9];for(const p of l){const e=pd(p,x,y,z),d=m[p.gp],h=p.k-Math.abs(d-e);m[p.gp]=Math.min(d,e)-(h>0?h*h/(4*p.k):0)}
    for(let f=0;f<5;f++)if(m[f]<.03){const s=line([x,y,z],CH[f])[1],c=cutAt(f);m[f]-=.0016*(1-sstep(c-.0012,c+.0008,s))+.0011*Math.exp(-(((s-c+.002)/.0016)**2));for(const j of [1,2]){const k=j===1?LEN[f][0]:LEN[f][0]+LEN[f][1];m[f]-=.0007*Math.exp(-(((s-k)/.005)**2))}}
    let d=9;for(let f=0;f<5;f++)d=Math.min(d,m[f]);const e=m[5],h=.007-Math.abs(d-e);d=Math.min(d,e)-(h>0?h*h/.028:0);
    if(z>-.075&&d<.02)d+=.0011*(vn3(x*70,y*70,z*70)-.5)+.0009*Math.sin(z*420+x*90)*sstep(-.02,.03,z);return d});
  return skin([-.099,-.062,-.196],[.063,.036,.064],.0027,(x,y,z,n)=>{let bf=0,bd=9,bs=0;CH.forEach((c,f)=>{const [d,s]=line([x,y,z],c),e=d-RAD[f][1];if(e<bd){bd=e;bf=f;bs=s}});let dp=9;for(const p of PR)if(p.gp===5)dp=Math.min(dp,pd(p,x,y,z));
    const q=sstep(-.004,.005,dp-bd)*(bf<4?sstep(-.004,.010,bs):1),L=LEN[bf],a=sstep(L[0]-.007,L[0]+.007,bs),b=sstep(L[0]+L[1]-.006,L[0]+L[1]+.006,bs),i=3+bf*3,bare=dp>.002||bs>.02?sstep(cutAt(bf)-.0004,cutAt(bf)+.0014,bs):0,tip=L[0]+L[1]+L[2]-bs;
    const up=bf<4?n[1]:-dot(n,nz([.72,-.69,0])),arm=sstep(.0,.028,z);
    return {w:[[0,(1-q)*(1-arm)],[1,(1-q)*arm],[i,q*(1-a)],[i+1,q*a*(1-b)],[i+2,q*a*b]],info:[bare,bare*sstep(.55,.8,up)*sstep(.0150,.0125,tip)]}})}
function fleshArm(){
  PR.length=0;const C=(a,c,r1,r2,k)=>rc('hips',a,c,r1,r2,k);C([0,-.002,.044],[0,-.005,.17],.0325,.0395,.02);C([0,-.005,.17],[0,0,FORE],.0395,.042,.03);C([0,0,FORE],[0,0,FORE+UPPER],.043,.053,.03);C([0,-.002,.034],[0,-.002,.046],.0350,.0350,.004);
  setSdf((x,y,z,l)=>{let d=9;for(const p of l){const e=pd(p,x,y,z),h=p.k-Math.abs(d-e);d=Math.min(d,e);if(h>0)d-=h*h/(4*p.k)}if(d>.05)return d;const q=sstep(.055,.09,z),el=Math.exp(-(((z-FORE)/.06)**2));
    return d-q*(.0026+.004*el)*Math.sin(z*(118+40*el)+x*46+6*vn3(x*13,y*13,z*13))+q*.007*(vn3(x*22,y*22,z*16)-.5)});
  return skin([-.076,-.078,-.006],[.076,.076,FORE+UPPER+.02],.0062,(x,y,z)=>{const e=sstep(FORE-.035,FORE+.035,z),w=1-sstep(-.01,.03,z);return {w:[[0,w*.5],[1,(1-w*.5)*(1-e)],[2,(1-w*.5)*e]],info:[-1,0]}})}
function skin(lo,hi,s,at){
  const {P:p,I}=meshField(lo,hi,s),n=p.length/3,nor=new Float32Array(n*3),inf=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4);
  for(let v=0;v<n;v++){const x=p[v*3],y=p[v*3+1],z=p[v*3+2],e=.0014;let a=sdf(x+e,y,z,PR)-sdf(x-e,y,z,PR),b=sdf(x,y+e,z,PR)-sdf(x,y-e,z,PR),c=sdf(x,y,z+e,PR)-sdf(x,y,z-e,PR);const l=Math.hypot(a,b,c)||1,N=[a/l,b/l,c/l];nor.set(N,v*3);let ao=0;for(const [h,w] of [[.005,.55],[.014,.45]])ao+=w*clamp(sdf(x+N[0]*h,y+N[1]*h,z+N[2]*h,PR)/h);
    const r=at(x,y,z,N),w=r.w.sort((a,b)=>b[1]-a[1]).slice(0,4);let t=0;for(const q of w)t+=q[1];w.forEach((q,k)=>{si[v*4+k]=q[0];sw[v*4+k]=q[1]/t});inf.set([ao,...r.info],v*3)}
  const g=new THREE.BufferGeometry(),A=(a,k)=>new THREE.BufferAttribute(a,k);g.setAttribute('position',A(new Float32Array(p),3));g.setAttribute('aRest',A(new Float32Array(p),3));g.setAttribute('normal',A(nor,3));g.setAttribute('aInfo',A(inf,3));g.setAttribute('skinIndex',A(si,4));g.setAttribute('skinWeight',A(sw,4));g.setIndex(I);return g}
const COLOR=`{vec3 p=vR+3.;float ao=vI.x,b=n3(p*60.),c=n3(p*260.),d=n3(p*900.);gC=0.;bool sl=vI.y<-.5;
   vec3 k=sl?mix(vec3(.030,.034,.040),vec3(.060,.064,.070),b)*(.6+.8*d):mix(vec3(.040,.034,.028),vec3(.085,.070,.052),c*.6+b*.4)*(.7+.6*d);
   if(!sl){float bare=clamp(vI.y,0.,1.);vec3 s=mix(vec3(.30,.19,.14),vec3(.44,.31,.245),b)*(.72+.42*c);s*=mix(1.,.30,smoothstep(.46,.78,n3(p*38.)+.25*(c-.5)));s*=mix(1.,.55,smoothstep(.6,.85,n3(p*vec3(150.,150.,90.))));s=mix(s,vec3(.50,.43,.36),vI.z*.8);s*=mix(1.,.35,vI.z*smoothstep(.6,.9,c));k=mix(k,s,bare);}
   gC=sl?1.:1.-clamp(vI.y,0.,1.);k*=mix(.16,1.,smoothstep(.05,.92,ao));diffuseColor.rgb=k*.9;
   vec3 vn=normalize(vNormal);totalEmissiveRadiance=k*emissive*(.07+1.15*pow(max(0.,dot(vn,normalize(vec3(-.62,.74,.25)))),1.6));gR=sl?.92:mix(.7,.5,clamp(vI.y,0.,1.));gH=c*.0005+d*.0003;}`;
/* ============================ rigs ============================ */
export const H={right:null,left:null,lamp:null,cord:null,m:null,ok:false,snap:true};
function rig(gh,ga,m,side){
  const g=new THREE.Group(),bones=Array.from({length:NB},()=>new THREE.Bone());g.add(bones[0]);bones[0].add(bones[1]);bones[1].add(bones[2]);bones[2].position.set(0,0,FORE);
  CH.forEach((c,f)=>{for(let j=0;j<3;j++){const b=bones[3+f*3+j],o=j?c[j-1]:[0,0,0];b.position.set(c[j][0]-o[0],c[j][1]-o[1],c[j][2]-o[2]);(j?bones[3+f*3+j-1]:bones[0]).add(b)}});
  g.updateMatrixWorld(true);const sk=new THREE.Skeleton(bones);for(const q of [gh,ga]){const o=new THREE.SkinnedMesh(q,m);o.frustumCulled=false;g.add(o);o.bind(sk,new THREE.Matrix4())}g.scale.x=side;scene.add(g);
  return {g,bones,side,a:POSE.relax.slice(),v:new Float32Array(20),p:V(),vel:V(),q:Q()}}
export function buildHand(skinMaterial,std){
  const was=sdf,gh=fleshHand(),ga=fleshArm();PR.length=0;setSdf(was);
  const m=H.m=skinMaterial(COLOR);m.emissive=new THREE.Color(1,.93,.8);m.sheen=0;
  // your own lamp a hand's breadth away would burn it white: what the hand sends back has a ceiling
  const f=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{f(s,r);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse/=1.+.55*max(reflectedLight.directDiffuse.r,reflectedLight.directDiffuse.g);reflectedLight.directSpecular/=1.+2.*reflectedLight.directSpecular.g;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=.50;')};m.customProgramCacheKey=()=>k+'-hand';
  H.right=rig(gh,ga,m,1);H.left=rig(gh,ga,m,-1);H.right.a.set(POSE.lamp);H.left.g.traverse(o=>{o.castShadow=true});
  const met=std({color:0x4a4a4c,roughness:.4,metalness:.35},'torchm'),red=std({color:0xb01208,roughness:.5,emissive:0xff1206,emissiveIntensity:.05},'torchb'),T=H.lamp=new THREE.Group(),cy=(r1,r2,l,z,mt=met)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,28),mt);c.rotation.x=-Math.PI/2;c.position.z=z;T.add(c);return c};
  cy(LR,LR,.170,.128);cy(.0225,.0225,.032,.018);cy(.0235,.0225,.008,.0);cy(.0225,.0148,.022,.044);cy(.0155,.0155,.014,.214);cy(.0149,.0149,.005,.2,red);for(let i=0;i<3;i++)cy(.0235,.0235,.0025,.012+i*.006);
  const b=H.btn=new THREE.Mesh(new THREE.CylinderGeometry(.0052,.006,.006,14),red);b.position.set(-.002,LR+.001,ZG-.045);T.add(b);
  // a cord from the tail of the lamp, with a brass tag on it
  const N=9,cm=std({color:0x1a1714,roughness:.95},'cord'),tm=std({color:0xb01208,roughness:.6,emissive:0xff1206,emissiveIntensity:.02},'tag');H.cord={p:Array.from({length:N},()=>V()),o:Array.from({length:N},()=>V()),l:.0135,m:Array.from({length:N-1},()=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(.0017,.0017,1,6),cm);scene.add(o);return o}),tag:new THREE.Mesh(new THREE.BoxGeometry(.017,.028,.0022),tm)};scene.add(H.cord.tag);
  scene.add(T);const all=[H.right.g,H.left.g,T,...H.cord.m,H.cord.tag];for(const o of all)o.traverse(q=>{q.frustumCulled=false});H.all=all;H.ok=true;showHands(false)}
export const showHands=v=>{if(H.ok&&H.vis!==v){H.vis=v;for(const o of H.all)o.visible=v;if(v)H.snap=true}};
/* ============================ motion ============================ */
const MIR=q=>{q.y=-q.y;q.z=-q.z;return q},up=V(0,1,0),X=V(),Y=V(),Z=V(),mx=new THREE.Matrix4(),qF=Q(),qU=Q(),E=V(),Sh=V(),D=V(),W=V(),pole=V();
const aim=(q,z,y)=>{Z.copy(z).normalize();Y.copy(y).addScaledVector(Z,-y.dot(Z));if(Y.lengthSq()<1e-4)Y.set(0,1,0).addScaledVector(Z,-Z.y);Y.normalize();X.crossVectors(Y,Z);return q.setFromRotationMatrix(mx.makeBasis(X,Y,Z))};
/** fingers: every joint is its own small spring, and the little finger is slower than the first. */
function fingers(h,to,dt,w=26,amp=0){const n=Math.max(1,Math.ceil(dt/.008)),e=dt/n;for(let i=0;i<20;i++){const f=i>>2,k=w*(f===4?1:1-.09*f)*(1-.06*Math.max(0,(i&3)-1)),t=to[i]+(amp?amp*drift(S.T*(9+f),i*3.7+(h.side>0?0:50)):0);for(let s=0;s<n;s++){h.v[i]+=((t-h.a[i])*k*k-2*.62*k*h.v[i])*e;h.a[i]+=h.v[i]*e}}
  for(let f=0;f<5;f++)for(let j=0;j<3;j++)jointQ(h.bones[3+f*3+j].quaternion,f,j,h.a)}
/** the arm: a shoulder that stays with you, an elbow that finds its own place. */
function arm(h,wrist,q,B){const s=h.side;h.g.position.copy(wrist);h.g.quaternion.copy(q);
  Sh.copy(B.o).addScaledVector(B.r,.185*s).addScaledVector(B.f,-.07);Sh.y-=.215;D.copy(wrist).sub(Sh);let l=D.length();const max=(FORE+UPPER)*.985;if(l>max){Sh.addScaledVector(D,(l-max)/l);D.copy(wrist).sub(Sh);l=max}
  const c=clamp((UPPER*UPPER+l*l-FORE*FORE)/(2*UPPER*l),-1,1),sn=Math.sqrt(1-c*c);D.multiplyScalar(1/l);pole.set(0,-.72,0).addScaledVector(B.r,.62*s).addScaledVector(B.f,-.25);h.pole=h.pole||pole.clone();h.pole.lerp(pole,.25);pole.copy(h.pole).addScaledVector(D,-h.pole.dot(D)).normalize();E.copy(Sh).addScaledVector(D,UPPER*c).addScaledVector(pole,UPPER*sn);
  v1.set(0,1,0).applyQuaternion(q);aim(qF,W.copy(E).sub(wrist),v1);v2.set(0,1,0).applyQuaternion(qF);aim(qU,W.copy(Sh).sub(E),v2);
  const a=h.bones[1].quaternion.copy(q).invert().multiply(qF),b=h.bones[2].quaternion.copy(qF).invert().multiply(qU);if(s<0){MIR(a);MIR(b)}}
const sp=(o,x,v,to,w,z,dt)=>{const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){o[v]+=((to-o[x])*w*w-2*z*w*o[v])*h;o[x]+=o[v]*h}};
/* ---- the lamp hand ---- */
const R={x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,vr:0,step:0,press:0,fid:6,ft:9};
/** A knock: metres a second, and a twist. */
export const jolt=(x,y,z,r=0)=>{R.vx+=x;R.vy+=y;R.vz+=z;R.vr+=r};
export const press=()=>{R.press=.17};
/** Where the lamp wants to be, from the eyes, after the weight of the arm has had its say. */
export function lampOffset(P,dt,near){
  const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),fv=-(P.vel.x*sy+P.vel.z*cy),sv=P.vel.x*cy-P.vel.z*sy,T=S.T,run=P.run,w=sstep(.2,2,P.v);
  if(H.snap){Object.assign(R,{x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,vr:0,fv,sv,af:0,as:0,step:P.step})}
  R.af=damp(R.af||0,clamp((fv-(R.fv??fv))/Math.max(dt,.002),-16,16),16,dt);R.as=damp(R.as||0,clamp((sv-(R.sv??sv))/Math.max(dt,.002),-16,16),16,dt);R.fv=fv;R.sv=sv;
  if(P.step!==R.step){R.step=P.step;const e=clamp(P.v/3.6)*(P.cr?.45:1),k=P.step&1?1:-1;jolt(k*.10*e,-.10-.36*e*e,.05*e,k*.9*e)}
  const tired=clamp(1-P.stam),br=Math.sin(T*(1.5+2.6*tired)),ph=P.phase;
  const tx=clamp(P.vy*.0125,-.075,.075)-sv*.004+Math.sin(ph+.5)*.012*w,ty=clamp(-P.vp*.010,-.05,.05)+br*(.0025+.006*tired)+Math.sin(ph)*.020*run-(P.cr?-.012:0),tz=Math.min(.05,Math.abs(P.vy)*.006)+Math.cos(ph)*.032*run;
  R.vx-=R.as*.85*dt;R.vz+=R.af*.85*dt; // the hand is heavy: you move off, it follows
  sp(R,'x','vx',tx,13,.40,dt);sp(R,'y','vy',ty,14,.36,dt);sp(R,'z','vz',tz,13,.42,dt);sp(R,'r','vr',clamp(-P.vy*.075,-.38,.38)-sv*.03,10.5,.33,dt);
  const f=near*near*.0032,t=S.T;return {x:clamp(R.x,-.13,.13)+drift(t*15,41)*f,y:clamp(R.y,-.11,.09)+drift(t*16,42)*f,z:clamp(R.z,-.10,.12)+drift(t*14,43)*f,roll:R.r+drift(t*13,44)*near*near*.02,pitch:clamp(R.vy*.055,-.09,.09)+clamp(R.z*.35,-.04,.04),yaw:clamp(-R.vx*.045,-.08,.08)}}
/* ---- the other hand ---- */
const A={act:null,t:0,wall:null,idle:0,lift:0,from:V(),to:V(),n:V(),ready:0,guard:0,tapN:0,tapT:0};
const BD={o:V(),r:V(),f:V()},tp=V(),tq=Q(),b1=V(),b2=V(),b3=V(),cs=V();
const F_=V(),N_=V();const face2=(q,F,N)=>{Z.copy(F).normalize().negate();Y.copy(N).negate();Y.addScaledVector(Z,-Y.dot(Z)).normalize();X.crossVectors(Y,Z);return q.setFromRotationMatrix(mx.makeBasis(X,Y,Z))};
const body=(o,x,y,z)=>o.copy(BD.o).addScaledVector(BD.r,x).addScaledVector(BD.f,-z).setY(BD.o.y+y),dirB=(o,x,y,z)=>o.set(0,y,0).addScaledVector(BD.r,x).addScaledVector(BD.f,-z);
export const HOOKS={tap(){},touch(){}};
/** Throw: calls back at the moment the fingers let go. */
export function throwHand(let_go,obj){A.act={k:'throw',t:0,go:let_go,obj};A.wall=null}
export function takeHand(p,obj){A.act={k:'take',t:0,p:p.clone(),obj,o0:obj.position.clone()};A.wall=null}
export const handBusy=()=>!!A.act&&A.act.t<.3;
export const resetHands=()=>{if(A.act&&A.act.obj)A.act.obj.visible=false;Object.assign(A,{act:null,wall:null,ready:0,guard:0,tapN:0,tapT:0});H.snap=true};
/** A bar somewhere in the world: palm to it, fingers over it. */
function onBar(p,ax,ap){N_.copy(ap).addScaledVector(ax,-ap.dot(ax)).normalize();F_.crossVectors(N_,ax).normalize();body(b1,-.185,-.215,.07);b1.subVectors(p,b1).normalize();b1.y+=.55;if(F_.dot(b1)<0)F_.negate();face2(tq,F_,N_);tp.copy(p).sub(b2.set(0,BAR[1],BAR[2]).applyQuaternion(tq));}
const palmTo=(p,q)=>tp.copy(p).sub(b2.set(0,-.016,-.075).applyQuaternion(q));
export function leftHand(P,dt,near){
  const h=H.left,T=S.T,ph=P.phase,run=P.run,a=A;let ps=POSE.relax,w=13,z=.72,fw=20,amp=near>.25?.10*near:.02,stick=false,shown=true;
  // hanging at your side, below the picture
  const walk=sstep(.3,2,P.v);body(tp,-.235,-.47+Math.sin(ph+Math.PI)*.02*walk,-.20-Math.sin(ph+Math.PI)*.05*walk);dirB(F_,.12,-.45,-.88);dirB(N_,.95,-.1,.1);
  // running: it pumps, against the other one
  if(run>.05){body(b3,-.205+Math.cos(ph)*.018,-.285+Math.sin(ph)*.075,-.36-Math.sin(ph)*.105);tp.lerp(b3,sstep(.05,.7,run));dirB(b1,.25,.42+.30*Math.sin(ph),-.85);F_.lerp(b1,run);ps=run>.5?POSE.half:POSE.relax;w=16;z=.55}
  // something is close: it comes up on its own
  a.guard=damp(a.guard,near>.42&&run<.6?sstep(.42,.8,near):0,near>.42?5:2,dt);if(a.guard>.02){const g=a.guard;body(b3,-.165+drift(T*.8,61)*.02,-.215+drift(T*.9,62)*.02,-.375);tp.lerp(b3,g);dirB(b1,.30,.90,-.32);F_.lerp(b1,g);dirB(b1,.32,-.05,-.95);N_.lerp(b1,g);if(g>.35)ps=POSE.spread}
  // a machine you could use: half way there
  const u=P.use,near_=P.aim;a.ready=damp(a.ready,near_&&!u&&run<.4?1:0,6,dt);if(a.ready>.02&&!u){body(b3,-.185,-.30,-.40);tp.lerp(b3,a.ready*.85);dirB(b1,.28,.45,-.85);F_.lerp(b1,a.ready*.8);dirB(b1,.55,-.75,-.3);N_.lerp(b1,a.ready*.6);if(a.ready>.4)ps=POSE.open}
  face2(tq,F_.normalize(),N_.normalize());
  // feeling your way along a wall
  const free=!a.act&&!u&&run<.25&&a.guard<.3&&a.ready<.4&&!P.hide;let wl=null;
  if(free&&P.v<2.5){const L=1.0,ray=k=>{const c=Math.cos(k),s=Math.sin(k),x=-BD.r.x*c+BD.f.x*s,q=-BD.r.z*c+BD.f.z*s,d=hit(P.pos.x,P.pos.z,P.pos.x+x*L,P.pos.z+q*L)*L;return d<L-.01?[P.pos.x+x*d,P.pos.z+q*d,d]:null},m=ray(.90),n1=ray(.80),n2=ray(1.0);
    if(m&&n1&&n2&&m[2]>.26){const tx=n2[0]-n1[0],tz=n2[1]-n1[1],l=Math.hypot(tx,tz);if(l<.30){b1.set(-tz/l,0,tx/l);if(b1.x*(m[0]-P.pos.x)+b1.z*(m[1]-P.pos.z)<0)b1.negate();wl={p:v1.set(m[0],P.h-.13+drift(T*.3,66)*.05,m[1]).clone(),n:b1.clone()}}}}
  if(wl){a.idle=P.v>.25?0:a.idle+dt;if(a.idle>2.2)wl=null}else a.idle=0;
  if(wl){if(!a.wall){a.wall={p:wl.p.clone(),n:wl.n.clone(),lift:1,from:null}}const o=a.wall;if(o.lift<=0&&(o.p.distanceTo(wl.p)>.20||o.n.dot(wl.n)<.8)){o.from=o.p.clone();o.lift=1;o.n.copy(wl.n)}if(o.lift>0){o.lift-=dt/.26;b3.copy(wl.p).addScaledVector(b2.set(P.vel.x,0,P.vel.z),.09);o.p.copy(o.from||b3).lerp(b3,sstep(1,.1,o.lift));if(o.lift<=0)HOOKS.touch(o.p)}
    dirB(F_,.10,.88,-.62);F_.addScaledVector(o.n,-F_.dot(o.n));face2(tq,F_,o.n);palmTo(b3.copy(o.p).addScaledVector(o.n,-.006-.055*Math.sin(Math.PI*clamp(o.lift))),tq);ps=o.lift>.35&&o.from?POSE.open:POSE.spread;w=24;z=.85;stick=o.lift<=0}
  else a.wall=null;
  // the lamp dies: hit it
  if(P.black>.25&&!a.act&&!u){if(!a.tapT)a.tapT=.001}if(a.tapT){a.tapT+=dt;const c=(a.tapT-.20)/.24,k=c<0?0:c%1,n=c<0?0:Math.floor(c)+1,hitK=c<0?0:Math.pow(1-Math.abs(k*2-1),1.6);b3.copy(P.lampP).addScaledVector(P.lampD,-.05).addScaledVector(BD.r,-.062-.10*(1-hitK));b3.y+=.012+.05*(1-hitK);dirB(F_,.35,.35,-.86);dirB(N_,.92,-.34,-.1);face2(tq,F_,N_);palmTo(b3,tq);ps=POSE.open;w=34;z=.8;if(n!==a.tapN&&c>=0&&k>.5){a.tapN=n;jolt(.34,-.10,.02,-1.6);P.flick=rand(.1,.7);HOOKS.tap()}if(a.tapT>.20+.24*3&&P.black<=0||a.tapT>1.6||u||a.act){a.tapT=0;a.tapN=0}}
  // a machine
  if(u&&u.grip){const g=u.grip;let p,ax,on=true;
    if(g.rim){const A0=u.prog*g.turn,c=1.35,k=(A0/c)%1,gr=k<.76,th=g.at+(gr?k*c:lerp(.76*c,0,sstep(.76,.98,k)));p=b1.set(Math.cos(th)*g.rim,Math.sin(th)*g.rim,gr?0:.06*Math.sin((k-.76)/.24*Math.PI)).clone();ax=V(-Math.sin(th),Math.cos(th),0);on=gr;const M=g.o.parent;M.localToWorld(p);ax.transformDirection(M.matrixWorld)}
    else{p=V(...g.p);ax=V(...g.ax);g.o.updateWorldMatrix(true,false);g.o.localToWorld(p);ax.transformDirection(g.o.matrixWorld)}
    if(g.dig&&g.o.worldToLocal(b3.copy(P.pos)).z<.3){p.set(clamp(b3.x,-.34,.34)+.10*Math.sin(T*5),.83+.02*Math.sin(T*11),clamp(b3.z,-.10,.10)).applyMatrix4(g.o.matrixWorld);on=false}
    else if(g.dig){const k=sstep(.5,.62,u.prog);p.lerp(b1.set(...g.dig).applyMatrix4(g.o.matrixWorld).addScaledVector(BD.r,.05*Math.sin(T*9)*k),k);p.y+=.02*Math.sin(T*13)*k;on=k<.3}
    if(g.twist){ax.applyAxisAngle(BD.f,Math.sin(T*7)*g.twist)}
    b2.subVectors(p,BD.o).setY((p.y-BD.o.y)*.5).normalize();onBar(p,ax,b2.clone());ps=g.pinch?POSE.pinch:on?POSE.bar:POSE.open;w=30;z=.9;fw=34;stick=true;amp=.015;
    const e=clamp((h.w0?p.distanceTo(h.w0):0)/Math.max(dt,.002)/2.2);h.w0=p.clone();jolt(drift(T*7,71)*.05*e,-Math.abs(drift(T*8,72))*.06*e,0,drift(T*6,73)*.3*e)}else h.w0=null;
  // picking up, throwing
  const c=a.act;if(c){const t=c.t+=dt;
    if(c.k==='take'){const k=sstep(0,.2,t),e=sstep(.26,.62,t);b3.copy(t<.24?c.p:h.hold||c.p);if(t<.26){dirB(F_,.22,-.35,-.9);dirB(N_,.25,-.9,-.35);face2(tq,F_,N_);palmTo(c.p,tq);reach(tp);ps=t>.15?POSE.pinch:POSE.open;w=30;z=.8}else{body(tp,lerp(-.12,-.24,e),lerp(-.23,-.50,e),lerp(-.40,-.22,e));dirB(F_,.4,.1,-.9);dirB(N_,.5,.6,.2);face2(tq,F_,N_);ps=POSE.pinch;w=17}fw=30;if(t>.66){c.obj.visible=false;a.act=null}}
    else{const wd=sstep(0,.15,t)*(1-sstep(.15,.24,t)),fl=sstep(.15,.25,t),e=sstep(.30,.60,t);body(tp,lerp(lerp(-.215,-.255,wd),-.035,fl),lerp(-.20+.13*wd,-.13,fl)-.36*e,lerp(lerp(-.32,-.16,wd),-.60,fl)+.28*e);dirB(F_,lerp(-.1,.28,fl),lerp(1,.18-.7*e,fl),lerp(.25*wd-.2,-.95,fl));dirB(N_,lerp(.25,.35,fl),lerp(.2,-.85,fl),lerp(-.95,-.45,fl));face2(tq,F_,N_);ps=t<.205?POSE.pinch:POSE.open;fw=t<.2?28:46;w=t<.15?26:44;z=.78;if(c.go&&t>.205){c.go(h.hold.clone());c.go=null;c.obj.visible=false;jolt(-.10,.05,.10,-.5)}if(t>.62)a.act=null}}
  reach(tp);
  // it is carried by the body, so it lives in the body's space and only the difference is sprung
  b1.copy(tp).sub(BD.o);cs.set(b1.dot(BD.r),b1.y,-b1.dot(BD.f));if(H.snap){h.p.copy(cs);h.vel.set(0,0,0);h.q.copy(tq);h.a.set(ps);h.v.fill(0)}
  h.st=damp(h.st||0,stick&&h.p.distanceTo(cs)<.05?1:0,stick?9:30,dt);h.vel.x-=(R.as||0)*.6*dt*(1-h.st);h.vel.z+=(R.af||0)*.6*dt*(1-h.st);
  const n=Math.max(1,Math.ceil(dt/.008)),e=dt/n;for(let i=0;i<n;i++)for(const k of ['x','y','z']){h.vel[k]+=((cs[k]-h.p[k])*w*w-2*z*w*h.vel[k])*e;h.p[k]+=h.vel[k]*e}
  h.gt=u&&u.grip?(h.gt||0)+dt:0;if(h.st>.01||h.gt>.2)h.p.lerp(cs,Math.max(h.st*(1-Math.exp(-60*dt)),sstep(.2,.34,h.gt))); // once it has hold, it has hold
  h.q.slerp(tq,1-Math.exp(-w*.95*dt));const wr=body(v3,h.p.x,h.p.y,h.p.z).clone(),k=near*near*.004;wr.x+=drift(T*14,51)*k;wr.y+=drift(T*15,52)*k;q1.copy(h.q);if(near>.2)q1.multiply(qE(drift(T*12,53)*.05*near,drift(T*13,54)*.05*near,0));
  const Qh=q1.clone();fingers(h,ps,dt,fw,amp);arm(h,wr,Qh,BD);h.g.visible=H.vis&&h.p.y>-.60;
  // what is between the fingers
  h.hold=(h.hold||V()).set(-HP[0],HP[1],HP[2]).applyQuaternion(Qh).add(wr);if(c&&c.obj){if(c.k==='throw'){if(c.go){c.obj.visible=true;c.obj.position.copy(h.hold);c.obj.quaternion.copy(Qh).multiply(qE(0,0,1.3))}}else if(c.t>.17){c.obj.position.lerpVectors(c.o0,b3.copy(h.hold).setY(h.hold.y-.03),sstep(.17,.24,c.t));}}}
/** An arm is only so long, and does not go through walls. */
function reach(p){body(b1,-.185,-.215,.07);b2.subVectors(p,b1);const l=b2.length(),m=.80;if(l>m)p.copy(b1).addScaledVector(b2,m/l);const k=hit(BD.o.x,BD.o.z,p.x,p.z);if(k<1){p.x=lerp(BD.o.x,p.x,Math.max(.05,k-.04));p.z=lerp(BD.o.z,p.z,Math.max(.05,k-.04))}}
POSE.half=pose(f=>[0,.85+.05*f,1.05,.6],[.1,.35,.45,.35]);const HP=(()=>{const i=fk(0,POSE.pinch)[3],t=fk(4,POSE.pinch)[3];return [(i[0]+t[0])/2,(i[1]+t[1])/2,(i[2]+t[2])/2]})();
const lampPose=new Float32Array(20),qL=Q(),wP=V();
/** Everything, once a frame, after the light knows where it is. */
export function tickHands(P,dt,near,d,roll){if(!H.ok)return;
  BD.o.copy(cam.position);BD.r.set(Math.cos(P.yaw),0,-Math.sin(P.yaw));BD.f.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));P.lampD=d;
  // the lamp, and the hand round it
  const T=S.T,L=H.lamp;L.position.copy(P.lampP).addScaledVector(d,-.004);L.quaternion.setFromRotationMatrix(mx.lookAt(b1.set(0,0,0),d,up)).multiply(qE(0,0,roll));
  R.press=Math.max(0,R.press-dt);const ck=R.press>0?Math.sin(clamp(R.press/.17)*Math.PI):0;H.btn.position.y=LR+.001-.0022*ck;
  R.ft-=dt;if(R.ft<0){R.ft=rand(5,13);R.fid=0}R.fid+=dt;const sq=near*.10+clamp(Math.abs(R.vy)*.12);
  for(let i=0;i<20;i++){const f=i>>2,j=i&3;let t=lerp(POSE.lamp[i],POSE.click[i],ck);if(f<4&&j){const o=R.fid-.11*f;if(o>0&&o<.36)t-=Math.sin(o/.36*Math.PI)*[0,.30,.34,.2][j];t+=sq*(j===1?.5:.8)}else if(f===4&&R.fid>.5&&R.fid<.95&&!ck&&!j)t+=.25*Math.sin((R.fid-.5)/.45*Math.PI);lampPose[i]=t}
  qL.copy(L.quaternion).multiply(GQ);wP.copy(GP).applyQuaternion(L.quaternion).add(L.position);if(H.snap){H.right.a.set(lampPose);H.right.v.fill(0)}fingers(H.right,lampPose,dt,ck?60:26,near>.25?.05*near:.008);arm(H.right,wP,qL,BD);
  leftHand(P,dt,near);cord(L,dt);H.snap=false}
/** a bit of string with a tag on it, because something should swing */
function cord(L,dt){const c=H.cord,n=c.p.length,top=b1.set(0,-.004,.219).applyQuaternion(L.quaternion).add(L.position);if(H.snap||c.p[0].distanceTo(top)>.5)c.p.forEach((p,i)=>{p.copy(top);p.y-=c.l*i;c.o[i].copy(p)});
  const s=Math.max(1,Math.min(4,Math.round(dt/.0085))),e=dt/s;for(let q=0;q<s;q++){for(let i=1;i<n;i++){const p=c.p[i],o=c.o[i],k=Math.exp(-(i===n-1?1.1:2.4)*e);b2.copy(p);p.x+=(p.x-o.x)*k;p.y+=(p.y-o.y)*k-9.8*e*e;p.z+=(p.z-o.z)*k;o.copy(b2)}c.p[0].lerp(top,(q+1)/s);c.o[0].copy(c.p[0]);
    for(let r=0;r<10;r++)for(let i=1;i<n;i++){const a=c.p[i-1],b=c.p[i];b2.subVectors(b,a);const l=b2.length()||1e-6,f=(l-c.l)/l,m=i===1?0:i===n-1?.75:.5;a.addScaledVector(b2,f*m);b.addScaledVector(b2,-f*(1-m))}}
  for(let i=1;i<n;i++){const m=c.m[i-1];b2.subVectors(c.p[i],c.p[i-1]);const l=b2.length();m.position.copy(c.p[i-1]).addScaledVector(b2,.5);m.scale.y=l*1.08;m.quaternion.setFromUnitVectors(up,b2.multiplyScalar(1/(l||1)))}
  b2.subVectors(c.p[n-1],c.p[n-2]).normalize();c.tag.position.copy(c.p[n-1]).addScaledVector(b2,.012);c.tag.quaternion.setFromUnitVectors(b3.set(0,-1,0),b2).multiply(qE(0,S.T*.4+Math.sin(S.T*1.3),0))}
