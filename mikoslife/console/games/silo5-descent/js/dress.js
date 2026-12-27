// SILO 5: skin, cloth, hair, teeth, eyes. What makes each body somebody, and what has gone wrong with it.
import { THREE, S, V, Q, qE, rand, clamp, lerp, sstep, scene } from './core.js';
import { gi } from './light.js';
import { BN, BI, PAR, PR, HC, J, setJ, hd, sdf, pd, vn3, rng, prep, seedShapes, SHAPES } from './sculpt.js';
import { M, PH } from './walk.js';
import { collide } from './grid.js';
import { Geo } from './geo.js';
const SEED=(()=>{const q=new URLSearchParams(location.search).get('seed');return q?+q>>>0:Math.random()*4294967296>>>0})();seedShapes(SEED);
export const std=(o,key)=>gi(new THREE.MeshStandardMaterial(o),key);
let holder=null; // everything one monster is made of hangs in one group, so it can be scaled whole
// ---- meshing happens in workers, a floor or two ahead of the player
const jobs=new Map();
const meshOf=id=>{if(!jobs.has(id))jobs.set(id,new Promise((ok,no)=>{let w;const slow=()=>import('./sculpt.js').then(m=>ok(m.sculpt(id)),no);try{w=new Worker(new URL('./sculpt.worker.js',import.meta.url),{type:'module'})}catch(e){return slow()}
  w.onmessage=e=>{ok(e.data.parts);w.terminate()};w.onerror=()=>{w.terminate();slow()};w.postMessage({id,seed:SEED})}));return jobs.get(id)};
export const prefetch=ids=>ids.forEach(id=>MEN[id]||meshOf(id));
export const MEN={};
/** Signs a surface in the alpha channel, so the print knows a body (.5) and an eye (.25) from a wall (1). */
function tag(m,a){if(!m||m.transparent||m.userData.tag)return;m.userData.tag=a;const f=m.onBeforeCompile,k=m.customProgramCacheKey?.()||'';m.onBeforeCompile=function(s,r){f&&f.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a='+a.toFixed(2)+';')};m.customProgramCacheKey=()=>k+'-t'+a;m.needsUpdate=true}
export async function buildMan(kind){
  if(MEN[kind])return MEN[kind];
  const parts=await meshOf(kind);if(MEN[kind])return MEN[kind];jobs.delete(kind);const J0_=J,K=KINDS[kind];prep(kind);Object.assign(K,{...K,hand:SHAPES[kind].hand||K.hand});
  const man={ready:false,kindRot:K.rot??-9};holder=man.holder=new THREE.Group();
  const bones=BN.map(n=>{const b=new THREE.Bone();b.name=n;return b});
  BN.forEach((n,i)=>{const p=PAR[n],a=J[n],o=p?J[p]:[0,0,0];bones[i].position.set(a[0]-o[0],a[1]-o[1],a[2]-o[2]);if(p)bones[BI[p]].add(bones[i])});
  const root=new THREE.Group();root.add(bones[0]);root.updateMatrixWorld(true);const skel=new THREE.Skeleton(bones);
  const mat=skinMaterial(K.color,man);
  for(const p of parts){const g=new THREE.BufferGeometry(),A=(a,n)=>new THREE.BufferAttribute(a,n);g.setAttribute('position',A(p.P,3));g.setAttribute('aRest',A(p.P,3));g.setAttribute('normal',A(p.nor,3));g.setAttribute('aInfo',A(p.info,3));g.setAttribute('skinIndex',A(p.si,4));g.setAttribute('skinWeight',A(p.sw,4));g.setIndex(A(p.I,1));
    const m=new THREE.SkinnedMesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;root.add(m);m.bind(skel,new THREE.Matrix4())}
  const B=n=>bones[BI[n]],put=(o,b,p)=>{o.position.set(p[0]-J[b][0],p[1]-J[b][1],p[2]-J[b][2]);o.castShadow=o.receiveShadow=true;B(b).add(o);return o};
  // eyes
  // wide, bloodshot, tiny pupils; every eye is aimed at the lens
  const eyeTex=()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.scale(2,2);const w=x.createRadialGradient(128,128,40,128,128,128);w.addColorStop(0,'#e9e3d2');w.addColorStop(.5,'#ddcfb8');w.addColorStop(.75,'#b8705c');w.addColorStop(1,'#5e1710');x.fillStyle=w;x.fillRect(0,0,256,256);
    for(let i=0;i<120;i++){x.strokeStyle=`rgba(${Math.random()<.5?'150,18,12':'105,10,10'},${rand(.25,.8)})`;let a=rand(6.28),r=128;const e=rand(46,86);x.lineWidth=rand(.5,1.9);x.beginPath();x.moveTo(128+Math.cos(a)*r,128+Math.sin(a)*r);while(r>e){r-=6;a+=rand(-.13,.13);x.lineWidth*=.97;x.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r)}x.stroke()}
    const R=52,g=x.createRadialGradient(128,128,4,128,128,R);g.addColorStop(0,'#c4d2cc');g.addColorStop(.4,'#7f9894');g.addColorStop(.68,'#3c5250');g.addColorStop(.8,'#0a0d0d');g.addColorStop(1,'#050606');x.fillStyle=g;x.beginPath();x.arc(128,128,R,0,7);x.fill();
    for(let i=0;i<90;i++){const a=rand(6.28);x.strokeStyle=`rgba(${Math.random()<.5?'30,44,44':'240,248,240'},${rand(.15,.5)})`;x.lineWidth=rand(.4,1);x.beginPath();x.moveTo(128+Math.cos(a)*11,128+Math.sin(a)*11);x.lineTo(128+Math.cos(a)*R*.86,128+Math.sin(a)*R*.86);x.stroke()}
    x.fillStyle='#010101';x.beginPath();x.arc(128,128,13,0,7);x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  const eye=(p,r,dead,pin)=>{const g=new THREE.SphereGeometry(r,32,24),u=g.attributes.uv,q=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,.5+q.getX(i)/r*.5*(q.getZ(i)>0?1:2),.5+q.getY(i)/r*.5*(q.getZ(i)>0?1:2));
    const t=eyeTex();return put(new THREE.Mesh(g,gi(new THREE.MeshPhysicalMaterial({userData:{eye:true},map:t,emissiveMap:t,color:0x6f6a62,roughness:.2,clearcoat:1,clearcoatRoughness:.04,emissive:0xfff6e4,emissiveIntensity:0}),'eye')),'head',p)};
  K.dress({man,put,eye,B,root});
  if(K.hs)B('head').scale.setScalar(K.hs);if(K.drop)B('head').position.y-=K.drop;
  holder.add(root);holder.visible=false;scene.add(holder);root.traverse(o=>{if(o.isMesh)tag(o.material,o.material.userData.eye?.25:.5)});Object.assign(man,{root,bones,B,skel,kind,K,J,ready:true});PR.length=0;setJ(J0_);MEN[kind]=man;return man}
function dressA({man,put,eye}){
  man.eye=eye(hd(-.034,-.004,.064),.0215);man.eye2=eye(hd(.037,-.038,.056),.0225);
  // teeth
  // an upper row of long hooks set around the arch, a lower row that stands up to meet them
  const tooth=toothKit(put,0x3d3220);
  for(let i=0;i<13;i++){if(i===8)continue;const a=(i-6)/6*1.22,q=Math.abs(i-6);tooth('head',.006+.030*Math.sin(a),-.087+rand(-.002,.002)-.004*Math.cos(a),.044+.033*Math.cos(a),q===3?.0036:rand(.0021,.0028),q===3?.0135:rand(.0060,.0095),a,rand(-.16,.16))}
  for(let i=0;i<11;i++){if(i===3)continue;const a=(i-5)/5*1.15,q=Math.abs(i-5);tooth('jaw',.017+.027*Math.sin(a),-.194+rand(-.002,.002),.04+.031*Math.cos(a),q===2?.0032:rand(.0020,.0026),q===2?.0120:rand(.0055,.0085),a,rand(-.2,.2))}
  // sparse wet hair, mostly on the sides and back
  const hR=[],hT=[];const hg=new Geo();for(let i=0;i<190;i++){const th=rand(-2.5,2.5)+Math.PI,ph=rand(.25,1.25),dir=V(Math.sin(th)*Math.sin(ph),Math.cos(ph),Math.cos(th)*Math.sin(ph));
    let lo=.05,hi=.2;for(let q=0;q<14;q++){const m=(lo+hi)/2;sdf(HC[0]+dir.x*m,HC[1]+.05+dir.y*m,HC[2]-.02+dir.z*m,PR)<0?lo=m:hi=m}
    let p=dir.clone().multiplyScalar(lo).add(V(HC[0],HC[1]+.05,HC[2]-.02)),d=dir.clone().multiplyScalar(.12).add(V(dir.x,0,dir.z).normalize().multiplyScalar(dir.y*.9)).add(V(rand(-.2,.2),-1+dir.y,rand(-.2,.2))).normalize();const len=rand(.05,.24),seg=8,w=rand(.0004,.0009),sd=V(-d.z,0,d.x).normalize().multiplyScalar(w),root0=p.clone();
    for(let q=0;q<seg;q++){d.y-=.5;d.x+=rand(-.06,.06);d.z+=rand(-.06,.06);d.normalize();const nx=p.clone().addScaledVector(d,len/seg);let g=0;while(sdf(nx.x,nx.y,nx.z,PR)<.003&&g++<8){const o=V(nx.x,0,nx.z-HC[2]+.02).normalize();nx.addScaledVector(o,.004)}
      const A=[p.x-sd.x,p.y,p.z-sd.z],Bb=[p.x+sd.x,p.y,p.z+sd.z],C=[nx.x+sd.x,nx.y,nx.z+sd.z],D=[nx.x-sd.x,nx.y,nx.z-sd.z],nn=[dir.x,dir.y,dir.z];hg.quad(A,Bb,C,D,nn,[0,0],[1,0],[1,1],[0,1]);for(const T of [q,q,q+1,q+1]){hR.push(root0.x,root0.y,root0.z);hT.push(T/seg)}p=nx}}
  put(strandMesh(man,hg,hR,hT,0x0b0807,.42),'head',[0,0,0]);
}
const COLOR_A=`{
     vec3 p=vR+7.;float ao=vI.x,cl=smoothstep(.35,.6,vI.y),mo=smoothstep(.2,.8,vI.z);gC=cl;
     float a=n3(p*9.),b=n3(p*31.),c=n3(p*110.),d=n3(p*330.);
     vec3 q=p*14.+1.6*vec3(n3(p*11.),n3(p*11.+5.),n3(p*11.+9.));
     float vein=1.-smoothstep(0.,.055,abs(n3(q)-.5));vein*=smoothstep(.4,.7,n3(p*4.+3.));
     vec3 sk=mix(vec3(.335,.27,.215),vec3(.46,.385,.31),a*.6+b*.4);
     sk=mix(sk,vec3(.27,.12,.095),smoothstep(.5,.85,b*.55+n3(p*5.+2.)*.6)*.5);
     sk=mix(sk,vec3(.165,.18,.19),vein*.38);
     sk=mix(sk,vec3(.15,.10,.07),smoothstep(.6,.95,n3(p*74.))*.5);sk*=.7+.6*smoothstep(.2,.8,n3(p*22.+4.*a));
     sk*=.72+.5*c;sk*=.8+.4*d;
     float ext=smoothstep(1.1,.75,vR.y)+smoothstep(.36,.5,abs(vR.x));sk=mix(sk,vec3(.12,.075,.062),clamp(ext,0.,1.)*(.35+.4*b));
     sk*=mix(vec3(.2,.07,.05),vec3(1.),smoothstep(.12,.8,ao));
     vec3 dt=vec3(.05,.042,.034);sk=mix(sk,dt,smoothstep(.52,.75,a*.5+b*.35+c*.2)*.5);
     vec3 ct=mix(vec3(.022,.021,.023),vec3(.06,.055,.052),a*.6+c*.4)*(.75+.5*n3(vec3(p.x*900.,p.y*160.,p.z*900.)))*mix(.3,1.,ao);
     ct=mix(ct,vec3(.075,.06,.042),smoothstep(.5,.7,b*.6+a*.5)*.5);
     vec3 fl=mix(vec3(.05,.016,.014),vec3(.014,.006,.006),clamp(b*.8+c*.4,0.,1.))*mix(.12,1.,smoothstep(.1,.8,ao))*mix(.1,.8,smoothstep(.045,.135,vR.z));
     sk=mix(mix(sk,ct,cl),fl,mo);
     sk*=mix(.36,1.,max(cl,mo));sk=mix(sk,sk*vec3(.5,.42,.36),smoothstep(.45,.7,n3(p*vec3(16.,3.,16.)))*(1.-cl)*(1.-mo)*.8);
     float rr=.5+.25*(b-.5)-.14*smoothstep(.5,.8,a),rh=0.;if(cl<.5&&mo<.5)sk=rot(sk*2.6,p,a,b,c,rr,rh)/2.6;
     diffuseColor.rgb=sk;
     gR=mix(mix(rr,.95,cl),.2,mo);
     float wr=n3(vec3(p.x*60.,p.y*240.,p.z*60.));
     gH=mix(c*.0017+d*.0009+wr*.0011+vein*.0009+.0022*(1.-abs(n3(p*vec3(38.,75.,38.)+2.*b)*2.-1.)),c*.0009+.0006*n3(vec3(p.x*700.,p.y*700.,p.z*700.)),cl)+rh;}`;
const skinTail=tint=>` if(skin){gC=0.;
  float vein=1.-smoothstep(0.,.055,abs(n3(p*15.+1.6*vec3(n3(p*11.),n3(p*11.+5.),n3(p*11.+9.)))-.5));
  vec3 sk=mix(vec3(.34,.30,.25),vec3(.45,.41,.35),a*.6+b*.4);
  sk=mix(sk,vec3(.26,.13,.11),smoothstep(.5,.85,b*.55+n3(p*5.+2.)*.6)*.4);sk=mix(sk,vec3(.17,.19,.21),vein*.4);
  sk=mix(sk,vec3(.16,.105,.07),smoothstep(.62,.9,n3(p*58.))*.55);sk*=.75+.5*c;sk*=.82+.36*d;
  vec3 h=vR-vec3(0.,2.82,.03);float rh=0.;ro=.46+.25*(b-.5);sk=rot(sk,p,a,b,c,ro,rh);
  ${tint}
  else sk=mix(sk,vec3(.12,.075,.062),.3+.35*b);
  sk*=mix(vec3(.2,.07,.05),vec3(1.),smoothstep(.1,.8,ao));sk*=.31;col=sk;
  bump=rh+c*.0014+d*.0008+vein*.0009+.0018*(1.-abs(n3(p*vec3(40.,85.,40.)+2.*b)*2.-1.));}
 vec3 fl=mix(vec3(.05,.012,.011),vec3(.012,.004,.004),clamp(b*.8+c*.4,0.,1.))*mix(.12,1.,smoothstep(.1,.8,ao))*mix(.1,.8,smoothstep(.045,.135,vR.z));
 col=mix(col,fl,mo);ro=mix(ro,.2,mo);diffuseColor.rgb=col;gR=ro;gH=bump;}`;
const TINT_C=`if(y>2.472){float so=exp(-(pow(abs(h.x)-.035,2.)+pow(h.y+.006,2.))/.00055)*step(.02,h.z);sk=mix(sk,vec3(.09,.045,.05),so*.8);
   float hair=smoothstep(.02,-.015,h.z-.03*n3(p*20.))*smoothstep(-.075,-.03,h.y);sk=mix(sk,vec3(.03,.026,.023),hair*(.55+.45*n3(vec3(p.x*300.,p.y*40.,p.z*300.))));
   float sew=exp(-pow((h.y+.0985-(ax-.05)*1.05)/.006,2.))*smoothstep(.045,.055,ax)*step(-.02,h.z);sk=mix(sk,vec3(.10,.014,.012),sew*.85);}`;
const clothColor=(pil,tint=TINT_C)=>`{
 vec3 p=vR+7.;float ao=vI.x,mo=smoothstep(.2,.8,vI.z),x=vR.x,y=vR.y,z=vR.z,ax=abs(x),sg=sign(x);
 float a=n3(p*9.),b=n3(p*31.),c=n3(p*110.),d=n3(p*330.);
 bool torso=y>1.3?ax<${pil?'.2':'.255'}+(2.345-y)*.2:ax<.3;bool arm=!torso&&ax>.2;
 float cx=arm?sg*(y>1.7?${pil?'.24+(2.345-y)*.248':'.31+(2.335-y)*.244'}:${pil?'.4+(1.7-y)*.143':'.465+(1.7-y)*.135'}):(y<1.3?sg*${pil?'.093':'.12'}:0.),rad=arm?${pil?'.05':'.076'}:(y<1.3?${pil?'.066':'.09'}:${pil?'.15':'.21'});
 float u=atan(x-cx,z+(torso&&y>1.3?.02:0.))*rad;
 float weave=n3(vec3(u*900.,y*900.,1.)),dust=smoothstep(.45,.8,a*.5+b*.35+c*.2);
 float w=(.012+.09*clamp((y-1.84)/.56,0.,1.))*${pil?'.8':'1.'};bool front=z>0.&&torso;
 bool V_=front&&y>1.84&&y<2.44&&ax<w;bool collar=y>2.428&&y<=2.472&&ax<${pil?'.078':'.115'}&&z>-${pil?'.095':'.13'};
 float lw=w+${pil?'.05':'.056'}*smoothstep(1.84,1.99,y)*(1.-.25*smoothstep(2.26,2.4,y));if(y>2.235&&y<2.258)lw-=.028;float seam=0.;if(front&&y>1.84&&y<2.42&&!V_)seam=max(1.-smoothstep(.001,.0045,abs(ax-lw)),1.-smoothstep(.0,.003,abs(ax-w)));if(front&&y<=1.84&&y>${pil?'1.3':'1.36'})seam=1.-smoothstep(.0008,.004,abs(x-.012-.6*(1.84-y)*.12));
 vec3 col;float ro=.95,bump=weave*.0006+c*.0006;gC=1.;
 ${pil?`// faded work coat, burlap load, rags
 vec3 coat=mix(vec3(.015,.024,.0245),vec3(.034,.049,.047),a*.6+c*.4)*(.7+.6*weave);
 coat=mix(coat,vec3(.07,.07,.06),smoothstep(.62,.8,b*.6+c*.4)*.35);
 if(y<1.3&&!arm)coat=mix(vec3(.013,.0125,.011),vec3(.026,.024,.02),a)*(.7+.6*weave);
 col=coat;
 if(torso&&y>1.84&&z<-.14){col=mix(vec3(.12,.085,.05),vec3(.2,.15,.095),c)*(.55+.9*n3(vec3(x*420.,y*420.,z*420.)));for(int i=0;i<3;i++){float q=i==0?2.02:i==1?2.2:2.36;if(abs(y-q-.02*sin(x*9.))<.011)col=vec3(.10,.08,.055)*(.5+.8*n3(vec3((x+z)*200.,y*600.,0.)));}bump=c*.0016+weave*.001;}
 if(V_||collar)col=mix(vec3(.17,.15,.115),vec3(.28,.25,.20),c)*mix(1.,.45,smoothstep(.4,.7,b*.5+a*.5));
 if(torso&&z>-.05&&y>1.95&&abs(ax-.115-.02*(2.3-y))<.021){col=vec3(.045,.03,.02)*(.6+.8*c);ro=.6;}
 bool skin=(arm&&y<1.603)||y>2.472;
 if(y<.13&&!arm){col=mix(vec3(.16,.13,.095),vec3(.27,.23,.17),b)*(.6+.7*weave)*mix(.35,1.,smoothstep(0.,.09,y+.05*a));bump=weave*.001+c*.0012;}`
 :`// charcoal wool with a chalk stripe
 vec3 wool=mix(vec3(.0085,.008,.0095),vec3(.017,.0155,.0165),a*.5+c*.5)*(.7+.6*weave);
 float sp=.0165,s=abs(fract(u/sp)-.5)*sp,fw=max(fwidth(u),1e-5);float st=(1.-smoothstep(.0007,.0007+fw,abs(s-.0)))*clamp(.0018/fw,0.,1.);
 wool=mix(wool,vec3(.062,.056,.05),st*(.45+.55*weave)*.7);
 wool=mix(wool,vec3(.05,.041,.03),dust*.3);col=wool;
 if(V_){float vv=.062*clamp((y-2.06)/.33,0.,1.),tw=y>2.365?.0165:mix(.011,.025,clamp((2.365-y)/.45,0.,1.));
  if(ax<=vv){col=mix(vec3(.24,.215,.165),vec3(.36,.33,.27),c)*mix(1.,.4,smoothstep(.45,.7,a));
   if(ax<tw){float q=fract((y+x*1.4)*38.);col=mix(vec3(.055,.008,.008),vec3(.11,.07,.03),step(.78,q))*(.6+.6*weave);ro=.6;}}
  else{float bt=length(vec2(x-.0,fract(y/.055)*.055-.027));}}
 if(collar){col=mix(vec3(.24,.21,.16),vec3(.36,.33,.27),c)*mix(1.,.35,smoothstep(.35,.7,b));}
 bool skin=y>2.472||(arm&&y<1.076);if(arm&&y<1.101&&y>=1.076)col=vec3(.27,.24,.18)*(.6+.5*c);
 if(y<.1&&!arm){col=mix(vec3(.010,.008,.007),vec3(.045,.035,.026),dust);ro=mix(.28,.8,dust);bump=c*.0004;}`}
 col*=1.-seam*.8;col*=mix(.16,1.,smoothstep(.1,.85,ao));
 if(!arm&&y<1.3)col=mix(col,vec3(.06,.048,.036),smoothstep(.55,.05,y+.3*(b-.5))*.55);
${skinTail(tint)}`;
// how a body goes: livid green, marbled veins, black skin that lifts at the edge, wet meat under it, then bone
const ROT=`uniform float uRot;vec3 rot(vec3 sk,vec3 p,float a,float b,float c,inout float r,inout float h){
 float f=n3(p*5.3+11.)*.6+n3(p*13.+3.)*.28+n3(p*47.)*.12+uRot,dead=smoothstep(.5,.6,f),open=smoothstep(.612,.635,f),bone=smoothstep(.70,.72,f);if(uRot<-1.)return sk;
 sk=mix(sk,sk*vec3(.58,.72,.46),smoothstep(.36,.5,f)*.85);
 float mv=1.-smoothstep(0.,.07,abs(n3(p*9.+2.*vec3(n3(p*7.),n3(p*7.+4.),n3(p*7.+8.)))-.5));sk=mix(sk,vec3(.05,.03,.05),mv*.6*smoothstep(.34,.5,f));
 sk=mix(sk,vec3(.034,.024,.018)*(.5+c),dead*.88);
 float rim=smoothstep(.595,.612,f)*(1.-open);sk=mix(sk,vec3(.34,.25,.15),rim*.55);
 float fib=n3(p*vec3(120.,26.,120.));vec3 wet=mix(vec3(.17,.022,.015),vec3(.05,.010,.008),b);wet=mix(wet,vec3(.27,.12,.06),smoothstep(.55,.8,fib)*.5);
 sk=mix(sk,wet,open);sk=mix(sk,vec3(.40,.34,.22)*(.5+.6*c),bone*.9);
 float spore=smoothstep(.7,.86,n3(p*83.)*.5+n3(p*7.+40.)*.55);sk=mix(sk,vec3(.17,.19,.15),spore*.5);
 r=mix(r,.13,open*(1.-bone));h+=-open*.0034+rim*.0014+open*fib*.0012+bone*.0012+spore*.0008;return sk;}`;
const GLOBAL={value:0};export const CLOCK={value:0};
// years in the wet: soot in the hollows, black runs down the limbs, and only the face still catches the light
const FILTH=`{float fh=smoothstep(2.3,2.56,vR.y),so=n3(vR*vec3(5.,2.4,5.)+9.),ru=n3(vec3(vR.x*30.,vR.y*1.9,vR.z*30.)+4.),fi=n3(vR*41.),dk=smoothstep(.4,.74,so*.55+ru*.38+fi*.12+.13*smoothstep(1.9,.2,vR.y)-.1*fh);
 diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(0.)),vec3(1.16));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.2,.155,.13),dk*(1.-.35*fh));diffuseColor.rgb*=mix(.56,.86,fh);
 float bl=smoothstep(.66,.8,ru)*smoothstep(.5,.72,so);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.006,.005),bl*.75);gR=mix(gR,.24,bl*.8);}`;
function skinMaterial(color,man){if(man)color+='\n'+FILTH;
  const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.5,metalness:0,sheen:.1,sheenRoughness:.6,sheenColor:new THREE.Color(.35,.12,.08)});
  const uR={value:man?man.kindRot:-9},uG=man?(man.glow??={value:0}):GLOBAL;if(man)man.rot=uR;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uRot:uR,uGlow:uG,uTm:CLOCK});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aRest;attribute vec3 aInfo;varying vec3 vR;varying vec3 vI;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aRest;vI=aInfo;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
     varying vec3 vR;varying vec3 vI;
     float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
     float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
     float gR,gH,gC;uniform float uGlow,uTm;${ROT}`)
    .replace('#include <color_fragment>',color)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.15,1.);')
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=mix(1.,.12,gC);material.specularF90*=mix(1.,.12,gC);\n#ifdef USE_SHEEN\nmaterial.sheenColor*=1.-gC;\n#endif')
    .replace('#include <normal_fragment_maps>',`{float fw=length(fwidth(vR));float k=1.-smoothstep(.0012,.006,fw);
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
     vec3 g=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(dt)*normal-g*k*1.7);}`);};
  let hs=7;for(let i=0;i<color.length;i++)hs=Math.imul(hs,31)+color.charCodeAt(i)|0;return gi(m,'skin'+hs)}
/* ---------------- the monsters ---------------- */
/** Teeth are fangs: a broad root in a bloody gum, a curve inwards, a point like a needle, no two the same length. */
const FANG=(()=>{const R=7,N=8,p=[],c=[],I=[],q=[];for(let n=0;n<=N;n++){const t=n/N,r=(1-t**1.7)*(1+.16*Math.sin(t*7)*(1-t))+.012*(1-t),y=-t,z=-.95*t*t;for(let k=0;k<=R;k++){const a=k/R*Math.PI*2,rr=r*(k%2?.86:1);p.push(Math.sin(a)*rr,y,z+Math.cos(a)*rr);const g=sstep(.34,.10,t+.05*Math.sin(a*2)),v=.42+.58*sstep(.05,.75,t);c.push(lerp(v,.62,g),lerp(v*.95,.012,g),lerp(v*.80,.010,g))}}
  for(let n=0;n<N;n++)for(let k=0;k<R;k++){const a=n*(R+1)+k,b=a+R+1;I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(I);g.computeVertexNormals();return g})();
function toothKit(put,color){const c=new THREE.Color(color).lerp(new THREE.Color(0xf0e6c4),.78),tm=gi(new THREE.MeshPhysicalMaterial({color:c,vertexColors:true,roughness:.28,clearcoat:.8,clearcoatRoughness:.15}),'fang');
  const one=(b,x,y,z,w,l,rx,ry,rz,s)=>{const t=put(new THREE.Mesh(FANG,tm),b,hd(x,y,z));t.scale.set(w,l*s,w*.8);t.rotation.set(rx*s,ry,rz);return t};let n=0;
  // way: 1 hangs down, -1 stands up
  return (b,x,y,z,w,h,ry,rz,way=b==='jaw'?-1:1)=>{const big=lerp(1.75,1.10,sstep(.005,.012,h))*lerp(1,.5,sstep(.45,.95,Math.abs(Math.sin(rz)))),long=big*(n++%4===1?rand(1.9,2.5):rand(.9,1.45)),r=rz+rand(-.10,.10),sx=Math.sin(rz)*2*h*-way,sy=Math.cos(rz)*2*h*way;
    if(rand()<.4)one(b,x*.93+rand(-.5,.5)*w*2,y+sy*.8,z-.0085,w*.62,4*h*rand(.7,1.15),rand(-.1,.25),ry,rz+rand(-.3,.3),way);
    return one(b,x+sx,y+sy,z,w*lerp(1.9,1.35,sstep(.004,.009,w)),4*h*long,rand(-.16,.10),ry,r,way)}}
function buttons(put,ys,x,color){const m=std({color,roughness:.8},'btn'),g=new THREE.CylinderGeometry(.0115,.0115,.004,18);g.rotateX(Math.PI/2);for(const y of ys){let z=.25;while(sdf(x,y,z,PR)>0&&z>0)z-=.002;put(new THREE.Mesh(g,m),y>1.68?'sp1':'hips',[x,y,z+.001])}}
function dressSuit({man,put,eye,root}){
  man.eye=eye(hd(-.035,-.002,.061),.0225);man.eye2=eye(hd(.035,-.002,.061),.0225);
  const tooth=toothKit(put,0x2f2717);
  for(let i=0;i<15;i++){const x=(i-7)/7*.05,lift=5.2*x*x,a=x*13;tooth('head',x,-.1085+lift+rand(-.0008,.0008),.0735-9*x*x,.0036,rand(.0046,.0058),a,x*4);if(i!==9)tooth('jaw',x*.96,-.1235+lift+rand(-.0008,.0008),.0705-9*x*x,.0033,rand(.004,.005),a,x*4)}
  // thread through the cut cheeks
  const th=std({color:0x080605,roughness:.8},'thread');
  for(const k of [1,-1])for(let i=0;i<5;i++){const ax=.054+i*.0075,y=-.0985+(ax-.05)*1.05;let z=.1;for(let q=0;q<60&&sdf(ax*k,HC[1]+y,HC[2]+z,PR)>0;q++)z-=.002;const m=put(new THREE.Mesh(new THREE.CapsuleGeometry(.0011,.017,3,6),th),'head',hd(ax*k,y,z+.0015));m.rotation.set(0,k*.9,k*(-.5+rand(-.3,.3)))}
  // fedora: brim and pinched crown turned from one profile
  const prof=[[.172,.004],[.176,.0],[.172,-.003],[.135,.0],[.1,.004],[.0985,.03],[.097,.06],[.094,.088],[.086,.104],[.07,.108],[.045,.1],[.02,.092],[.0001,.09]],hg=new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(...p)),64),hp=hg.attributes.position;
  for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);const r=Math.hypot(x,z),a=Math.atan2(x,z),br=sstep(.1,.17,r);
    y+=br*(-.022*Math.cos(a)*(Math.cos(a)>0?1.25:.5)+.012*Math.sin(a)**2+.006*Math.sin(a*3+1));if(y>.05&&r<.1){const u=sstep(.05,.1,y);x*=1-.24*u*sstep(-.03,.08,z);y-=.012*u*sstep(0,-.09,z)}
    z*=1.2;x+=.0015*vn3(x*60,y*60,z*60);y+=.004*(vn3(x*24+5,y*24,z*24)-.5);hp.setXYZ(i,x,y,z)}hg.computeVertexNormals();
  const fm=std({color:0x15110e,roughness:.97,side:THREE.DoubleSide},'felt'),hat=put(new THREE.Mesh(hg,fm),'head',hd(0,.088,-.014));hat.rotation.set(.05,0,-.06);
  const bg=new THREE.CylinderGeometry(.0995,.1012,.027,48,1,true);bg.scale(1,1,1.2);const band=new THREE.Mesh(bg,std({color:0x050404,roughness:.55,side:THREE.DoubleSide},'band'));band.position.y=.019;hat.add(band);man.hat=hat;
  // wire glasses; the lenses flare white when they catch your light
  const wire=std({color:0x4a4030,roughness:.3,metalness:.9},'wire'),ring=new THREE.TorusGeometry(.029,.0015,8,40);man.lens=[];
  for(const k of [1,-1]){const o=put(new THREE.Mesh(ring,wire),'head',hd(.0355*k,-.003,.118));o.rotation.y=k*.16;
    const lm=new THREE.MeshPhysicalMaterial({color:0x101210,roughness:.04,specularIntensity:.35,transparent:true,opacity:.1,emissive:0xfff4e0,emissiveIntensity:0,depthWrite:false,side:THREE.DoubleSide});
    const g=new THREE.SphereGeometry(.09,24,12,0,6.3,0,Math.asin(.0285/.09));g.rotateX(Math.PI/2);g.translate(0,0,-.0855);const l=new THREE.Mesh(g,lm);o.add(l);l.castShadow=false;man.lens.push(l);
    if(k<0){const cm=std({color:0xb8b4a8,roughness:.3},'crk');for(const [a,b,c,d] of [[-.02,.018,.004,-.002],[.004,-.002,.022,-.014],[.004,-.002,-.008,-.026],[.004,-.002,.012,.024]]){const L=Math.hypot(c-a,d-b),m=new THREE.Mesh(new THREE.BoxGeometry(L,.0005,.0004),cm);m.position.set((a+c)/2,(b+d)/2,.0045);m.rotation.z=Math.atan2(d-b,c-a);o.add(m)}}
    const t=put(new THREE.Mesh(new THREE.CylinderGeometry(.0013,.0013,.125,6),wire),'head',hd(.0785*k,.001,.052));t.rotation.set(Math.PI/2,0,k*.19)}
  const br=put(new THREE.Mesh(new THREE.TorusGeometry(.0085,.0014,6,16,Math.PI),wire),'head',hd(0,.0,.1225));
  buttons(put,[1.835,1.755],.012,0x0c0a09);
  // watch chain
  const pts=[];for(let i=0;i<=16;i++){const u=i/16,x=lerp(-.075,.04,u);{const y=1.9-.045*Math.sin(u*Math.PI);let z=.3;while(z>0&&sdf(x,y,z,PR)>.003)z-=.002;pts.push(V(x-J.sp1[0],y-J.sp1[1],z+.002-J.sp1[2]))}}
  const ch=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.0024,5),std({color:0x7a5a22,roughness:.3,metalness:.95},'gold'));put(ch,'sp1',J.sp1);
  // cane
  const wood=std({color:0x1e1009,roughness:.32},'cane'),g=new THREE.Group(),sh=new THREE.Mesh(new THREE.CylinderGeometry(.0125,.009,1.08,14),wood);sh.position.y=-.54;const kn=new THREE.Mesh(new THREE.SphereGeometry(.03,20,14),wood);kn.scale.set(1,.8,1.15);kn.position.y=.012;
  const co=new THREE.Mesh(new THREE.CylinderGeometry(.0145,.0135,.035,14),wire);co.position.y=-.045;const fe=new THREE.Mesh(new THREE.CylinderGeometry(.0105,.0115,.04,14),wire);fe.position.y=-1.06;g.add(sh,kn,co,fe);g.traverse(o=>{o.castShadow=o.receiveShadow=true;o.frustumCulled=false});root.add(g);man.cane=[null,{g}]}
function dressPilgrim({man,put,eye,root}){
  dressPilgrimFace({man,put,eye});
  buttons(put,[1.835,1.7,1.57,1.44],.03,0x1a140c);
  // forearm crutches
  const steel=std({color:0x55524a,roughness:.38,metalness:.85},'steel'),rub=std({color:0x0a0a0a,roughness:.85},'rubber');man.cane=[0,1].map(()=>{
    const g=new THREE.Group(),up=new THREE.Group(),add=(q,geo,m,y,z=0,rx=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(0,y,z);o.rotation.x=rx;q.add(o);return o};
    add(g,new THREE.CylinderGeometry(.0135,.0135,.5,14),steel,-.24);add(g,new THREE.CylinderGeometry(.0105,.0105,.6,14),steel,-.76);for(let i=0;i<7;i++)add(g,new THREE.SphereGeometry(.0042,8,6),rub,-.34-.024*i,.0125);
    add(g,new THREE.CylinderGeometry(.018,.026,.05,16),rub,-1.055);add(g,new THREE.CylinderGeometry(.0165,.0165,.13,12),rub,.0,.045,Math.PI/2);
    add(up,new THREE.CylinderGeometry(.0125,.0125,.34,12),steel,.17,-.052);const cu=add(up,new THREE.CylinderGeometry(.06,.057,.05,24,1,true,-2.5,5),steel,.33);steel.side=THREE.DoubleSide;
    for(const q of [g,up]){q.traverse(o=>{o.castShadow=o.receiveShadow=true;o.frustumCulled=false});root.add(q)}return{g,up}})}
function strandMesh(man,hg,R,A,color,rough,key){const g=hg.build();g.setAttribute('aRoot',new THREE.Float32BufferAttribute(R,3));g.setAttribute('aT',new THREE.Float32BufferAttribute(A,1));
  man.hairG={value:V(0,-1,0)};const m=new THREE.MeshStandardMaterial({color,roughness:rough,side:THREE.DoubleSide});
  m.onBeforeCompile=s=>{s.uniforms.uG=man.hairG;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aRoot;attribute float aT;uniform vec3 uG;').replace('#include <begin_vertex>',`vec3 o=position-aRoot;float ol=length(o);vec3 transformed=aRoot+(ol>1e-5?normalize(o/max(ol,1e-5)+(uG-vec3(0.,-1.,0.))*aT*1.3)*ol:vec3(0.));`)};
  gi(m,'strand');const h=new THREE.Mesh(g,m);h.frustumCulled=false;h.castShadow=h.receiveShadow=true;return h}
/* ---------- heavy deformity: the Pilgrim's slab of a skull, and what is under the veil ---------- */
const sunk=(x,y,sx,sy)=>`exp(-(pow((h.x-(${x}))/${sx},2.)+pow((h.y-(${y}))/${sy},2.)))*step(0.,h.z)`;
const lips=(x,y,rx,ry,a)=>`{vec2 q=h.xy-vec2(${x},${y});q=vec2(q.x*${Math.cos(a).toFixed(4)}+q.y*${Math.sin(a).toFixed(4)},q.y*${Math.cos(a).toFixed(4)}-q.x*${Math.sin(a).toFixed(4)});float r=length(q/vec2(${rx},${ry}));sk=mix(sk,vec3(.13,.028,.022),smoothstep(1.9,1.05,r)*step(0.,h.z)*.8);}`;
const blotch=`sk=mix(sk,vec3(.30,.115,.085),smoothstep(.42,.72,n3(p*8.+4.)*.6+b*.4)*.6);sk=mix(sk,vec3(.12,.06,.05),smoothstep(.62,.9,n3(p*19.+1.))*.45);`;
const TINT_P=`if(y>2.472){${blotch}float so=${sunk('.083','-.004','.052','.040')}+${sunk('-.088','.05','.032','.022')};sk=mix(sk,vec3(.075,.03,.03),clamp(so,0.,1.)*.8);${lips('-.025','-.115','.122','.038',-.3)}}`;
const TINT_V=`if(y>2.5){${blotch}float so=${sunk('.06','.056','.040','.034')}+${sunk('-.046','.002','.030','.021')};sk=mix(sk,vec3(.06,.026,.03),clamp(so,0.,1.)*.85);${lips('.032','-.088','.118','.032',1.0)}}`;
const veilColor=()=>`{
 vec3 p=vR+7.;float ao=vI.x,mo=smoothstep(.2,.8,vI.z),x=vR.x,y=vR.y,z=vR.z,ax=abs(x);
 float a=n3(p*9.),b=n3(p*31.),c=n3(p*110.),d=n3(p*330.);bool arm=ax>.3;
 float weave=n3(vec3(p.x*700.,p.y*700.,p.z*700.)),ro=.93,bump=weave*.0006+c*.0007;gC=1.;
 vec3 col=mix(vec3(.0075,.0072,.0085),vec3(.017,.0155,.016),a*.5+c*.5)*(.65+.7*weave);
 col=mix(col,vec3(.045,.037,.027),smoothstep(.5,.85,a*.5+b*.35+c*.2)*.3);col*=mix(.2,1.,smoothstep(.1,.85,ao));
 if(y<.1&&!arm){col=vec3(.012,.01,.009);ro=.4;}
 bool skin=y>2.5||(arm&&y<1.149);
${skinTail(TINT_V)}`;
const drapeColor=`{vec3 p=vR+7.;float a=n3(p*7.),b=n3(p*31.),c=n3(p*110.),w=n3(p*vec3(720.,720.,720.));gC=1.;
 vec3 col=mix(vec3(.0075,.0072,.0085),vec3(.018,.0165,.017),a*.5+c*.5)*(.65+.7*w);col=mix(col,vec3(.05,.041,.03),smoothstep(.5,.85,a*.5+b*.35+c*.2)*.3);
 col=mix(col,vec3(.062,.05,.037),smoothstep(.5,.02,vR.y+.35*(b-.5))*.6);diffuseColor.rgb=col*vI.x;gR=.94;gH=w*.0006+c*.0008;}`;
/* ---------- cloth: particles on a grid, held by a bone along the top row ---------- */
function mkCloth({nu,nv,closed,at,bone,mat,free=false,ao}){
  const n=nu*nv,R0=new Float32Array(n*3),p=new Float32Array(n*3),q=new Float32Array(n*3),nor=new Float32Array(n*3),inf=new Float32Array(n*3),uv=new Float32Array(n*2),A=[],B=[],L=[],S=[],id=(i,j)=>j*nu+(closed?(i+nu)%nu:i),I=[];
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const u=i/(closed?nu:nu-1),v=j/(nv-1),k=id(i,j);R0.set(at(u,v),k*3);uv[k*2]=u;uv[k*2+1]=1-v;inf[k*3]=ao?ao(u,v):1}
  const link=(a,b,s)=>{A.push(a);B.push(b);S.push(s);L.push(Math.hypot(R0[a*3]-R0[b*3],R0[a*3+1]-R0[b*3+1],R0[a*3+2]-R0[b*3+2]))},mu=closed?nu:nu-1;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=id(i,j);if(j<nv-1)link(a,id(i,j+1),1);if(i<mu)link(a,id(i+1,j),1);if(i<mu&&j<nv-1){link(a,id(i+1,j+1),.4);link(id(i+1,j),id(i,j+1),.4);I.push(a,id(i,j+1),id(i+1,j),id(i+1,j),id(i,j+1),id(i+1,j+1))}if(j<nv-2)link(a,id(i,j+2),.12);if(closed||i<nu-2)link(a,id(i+2,j),.12)}
  const T=new Float32Array(n);for(let j=1;j<nv;j++)for(let i=0;i<nu;i++){const a=id(i,j)*3,b=id(i,j-1)*3;T[id(i,j)]=T[id(i,j-1)]+Math.hypot(R0[a]-R0[b],R0[a+1]-R0[b+1],R0[a+2]-R0[b+2])}
  const g=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(p,3),na=new THREE.BufferAttribute(nor,3);pa.setUsage(THREE.DynamicDrawUsage);na.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',pa);g.setAttribute('normal',na);g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('aRest',new THREE.BufferAttribute(R0,3));g.setAttribute('aInfo',new THREE.BufferAttribute(inf,3));g.setIndex(I);
  const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;holder.add(mesh);
  return {nu,nv,n,closed,R0,p,q,nor,T,bone,mesh,free,A:Uint32Array.from(A),B:Uint32Array.from(B),L:Float32Array.from(L),S:Float32Array.from(S),last:null,pa,na}}
const cv=V(),clockT=()=>S.T;
function clothRest(c,man,yawOnly){const b=man.B(c.bone),o=J[c.bone],w=b.getWorldPosition(V()),cy=Math.cos(M.yaw),sy=Math.sin(M.yaw);
  for(let i=0;i<c.n;i++){const x=c.R0[i*3]-o[0],y=c.R0[i*3+1]-o[1],z=c.R0[i*3+2]-o[2];if(yawOnly)cv.set(w.x+x*cy+z*sy,Math.max(.015,w.y+y),w.z-x*sy+z*cy);else cv.set(x,y,z).applyMatrix4(b.matrixWorld);c.p[i*3]=cv.x;c.p[i*3+1]=cv.y;c.p[i*3+2]=cv.z}}
function clothStep(c,man,dt,caps,hold=0,puff=0){
  const {p,q,n,nu,A,B,L,S,T}=c,b=man.B(c.bone),o=J[c.bone],w=b.getWorldPosition(V());let extra=0;
  if(!c.free&&(!c.last||c.last.distanceTo(w)>.45)){clothRest(c,man,!hold);q.set(p);extra=40}
  const pin=c.free?0:nu,from=c.last&&!extra?p.slice(0,pin*3):null,to=new Float32Array(pin*3);for(let i=0;i<pin;i++){cv.set(c.R0[i*3]-o[0],c.R0[i*3+1]-o[1],c.R0[i*3+2]-o[2]).applyMatrix4(b.matrixWorld);to[i*3]=cv.x;to[i*3+1]=cv.y;to[i*3+2]=cv.z}
  const E=caps.filter(k=>k.e).map(k=>{const m=man.B(k.b),R=J[k.b];return{m:m.matrixWorld.elements,i:m.matrixWorld.clone().invert().elements,c:k.e.map((v,a)=>v-R[a]),r:k.r}});
  const tgt=hold?new Float32Array(n*3):null;if(hold){const a=p.slice();clothRest(c,man);tgt.set(p);p.set(a)}const fz=V(0,0,1).applyQuaternion(b.getWorldQuaternion(Q())).multiplyScalar(puff*Math.sin(clockT()*(puff>.03?9:3.2)));
  const C=caps.filter(k=>!k.e).map(k=>{const m=man.B(k.b),r=J[k.b],f=v=>V(v[0]-r[0],v[1]-r[1],v[2]-r[2]).applyMatrix4(m.matrixWorld),a=f(k.a),e=f(k.c);return[a.x,a.y,a.z,e.x-a.x,e.y-a.y,e.z-a.z,Math.max(1e-6,a.distanceToSquared(e)),k.r,k.s-k.r]});
  const N_=Math.max(1,Math.round(dt*120))+extra,h=1/120,dr=Math.exp(-(c.free?1.1:2.2)*h);
  for(let s=0;s<N_;s++){const f=Math.min(1,(s+1)/Math.max(1,N_-extra));
    for(let i=0;i<pin*3;i++)p[i]=from?from[i]+(to[i]-from[i])*f:to[i];
    for(let i=pin;i<n;i++){const k=i*3;for(let a=0;a<3;a++){const v=clamp((p[k+a]-q[k+a])*dr,-.07,.07);q[k+a]=p[k+a];p[k+a]+=v}p[k+1]-=9.8*h*h;
      if(hold){const v=1-((i/nu|0)/(c.nv-1)),g=hold*v*Math.sqrt(v);for(let a=0;a<3;a++)p[k+a]+=(tgt[k+a]-p[k+a])*g;const w=Math.exp(-((v-.4)**2)*22-((i%nu)/nu*2-1)**2*14)*h*.6;p[k]+=fz.x*w;p[k+1]+=fz.y*w;p[k+2]+=fz.z*w}}
    for(let it=0;it<3;it++){
      for(let e=0;e<A.length;e++){const a=A[e],d=B[e];if(d<pin&&a<pin)continue;const x=p[d*3]-p[a*3],y=p[d*3+1]-p[a*3+1],z=p[d*3+2]-p[a*3+2],l=Math.sqrt(x*x+y*y+z*z)+1e-9,m=(l-L[e])/l*S[e],wa=a<pin?0:d<pin?1:.5,wb=d<pin?0:a<pin?1:.5;
        p[a*3]+=x*m*wa;p[a*3+1]+=y*m*wa;p[a*3+2]+=z*m*wa;p[d*3]-=x*m*wb;p[d*3+1]-=y*m*wb;p[d*3+2]-=z*m*wb}
      if(pin)for(let i=pin;i<n;i++){const t=(i%nu)*3,k=i*3,x=p[k]-p[t],y=p[k+1]-p[t+1],z=p[k+2]-p[t+2],l=Math.sqrt(x*x+y*y+z*z),m=T[i]*1.03;if(l>m){const u=m/l;p[k]=p[t]+x*u;p[k+1]=p[t+1]+y*u;p[k+2]=p[t+2]+z*u}}
      if(it===2)for(let i=pin;i<n;i++){const k=i*3;
        for(const a of E){const m=a.i,X=p[k],Y=p[k+1],Z=p[k+2],x=(m[0]*X+m[4]*Y+m[8]*Z+m[12]-a.c[0]),y=(m[1]*X+m[5]*Y+m[9]*Z+m[13]-a.c[1]),z=(m[2]*X+m[6]*Y+m[10]*Z+m[14]-a.c[2]),l=Math.sqrt((x/a.r[0])**2+(y/a.r[1])**2+(z/a.r[2])**2);if(l<1&&l>.05){const u=1/l,x2=x*u+a.c[0],y2=y*u+a.c[1],z2=z*u+a.c[2],w=a.m,nx=w[0]*x2+w[4]*y2+w[8]*z2+w[12],ny=w[1]*x2+w[5]*y2+w[9]*z2+w[13],nz=w[2]*x2+w[6]*y2+w[10]*z2+w[14];q[k]+=(nx-X)*.6;q[k+1]+=(ny-Y)*.6;q[k+2]+=(nz-Z)*.6;p[k]=nx;p[k+1]=ny;p[k+2]=nz}}
        for(const a of C){const X=p[k]-a[0],Y=p[k+1]-a[1],Z=p[k+2]-a[2];let u=(X*a[3]+Y*a[4]+Z*a[5])/a[6];u=u<0?0:u>1?1:u;const x=X-a[3]*u,y=Y-a[4]*u,z=Z-a[5]*u,r=a[7]+a[8]*u,l2=x*x+y*y+z*z;if(l2<r*r){const m=r/(Math.sqrt(l2)+1e-6)-1;p[k]+=x*m;p[k+1]+=y*m;p[k+2]+=z*m;q[k]+=x*m*.4;q[k+1]+=y*m*.4;q[k+2]+=z*m*.4}}
        if(p[k+1]<.014){p[k+1]=.014;const m=c.free?.75:.35;q[k]+=(p[k]-q[k])*m;q[k+2]+=(p[k+2]-q[k+2])*m;q[k+1]=p[k+1]}}}}
  c.last=(c.last||V()).copy(w)}
function clothSkin(c){const {p,nor,nu,nv,closed}=c;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const l=(j*nu+(closed?(i+nu-1)%nu:Math.max(0,i-1)))*3,r=(j*nu+(closed?(i+1)%nu:Math.min(nu-1,i+1)))*3,t=(Math.max(0,j-1)*nu+i)*3,d=(Math.min(nv-1,j+1)*nu+i)*3,k=(j*nu+i)*3;
    const ax=p[r]-p[l],ay=p[r+1]-p[l+1],az=p[r+2]-p[l+2],bx_=p[d]-p[t],by=p[d+1]-p[t+1],bz=p[d+2]-p[t+2],x=by*az-bz*ay,y=bz*ax-bx_*az,z=bx_*ay-by*ax,m=1/(Math.sqrt(x*x+y*y+z*z)+1e-9);nor[k]=x*m;nor[k+1]=y*m;nor[k+2]=z*m}
  c.pa.needsUpdate=c.na.needsUpdate=true}
function hairOn(man,put,{n,c,hi,len,color,skip,wide,seg=8}){const hR=[],hT=[],hg=new Geo();for(let i=0;i<n;i++){const th=wide?rand(6.283):rand(-2.4,2.4)+Math.PI,ph=wide?rand(.05,1.35):rand(.3,1.75),dir=V(Math.sin(th)*Math.sin(ph),Math.cos(ph),Math.cos(th)*Math.sin(ph));if(skip&&skip(dir))continue;const o=V(...c);let lo=.05,h_=hi;for(let q=0;q<14;q++){const m=(lo+h_)/2;sdf(o.x+dir.x*m,o.y+dir.y*m,o.z+dir.z*m,PR)<0?lo=m:h_=m}
    let p=o.clone().addScaledVector(dir,lo),d=dir.clone().multiplyScalar(.3).add(V(rand(-.2,.2),-.8,rand(-.2,.2))).normalize();const L=rand(...len),w=wide?rand(.0010,.0024):rand(.0006,.0013),sd=V(-d.z,0,d.x).normalize().multiplyScalar(w),r0=p.clone();
    for(let q=0;q<seg;q++){d.y-=.45;d.x+=rand(-.08,.08);d.z+=rand(-.08,.08);d.normalize();const nx=p.clone().addScaledVector(d,L/seg);let g=0;while(sdf(nx.x,nx.y,nx.z,PR)<.003&&g++<10){const u=V(nx.x-o.x,0,nx.z-o.z).normalize();nx.addScaledVector(u,.005)}
      hg.quad([p.x-sd.x,p.y,p.z-sd.z],[p.x+sd.x,p.y,p.z+sd.z],[nx.x+sd.x,nx.y,nx.z+sd.z],[nx.x-sd.x,nx.y,nx.z-sd.z],[dir.x,dir.y,dir.z],[0,0],[1,0],[1,1],[0,1]);for(const T_ of [q,q,q+1,q+1]){hR.push(r0.x,r0.y,r0.z);hT.push(T_/seg)}p=nx}}
  put(strandMesh(man,hg,hR,hT,color,.5),'head',[0,0,0])}
function mouthTeeth(tooth,{c,r,a,n,z,bend,w,h,split}){for(let i=0;i<n;i++)for(const up of [1,-1]){if(Math.random()<.14)continue;const u=((i+.5)/n*2-1)*.86,g=r[1]*Math.sqrt(1-u*u)*.92*up,x=c[0]+u*r[0]*Math.cos(a)-g*Math.sin(a),y=c[1]+u*r[0]*Math.sin(a)+g*Math.cos(a);
    tooth((split?y<split:up<0)?'jaw':'head',x,y,z-bend*u*u+rand(-.004,.004),rand(...w),rand(...h),u*.7,a+rand(-.3,.3))}}
function dressPilgrimFace({man,put,eye}){man.eye=eye(hd(.083,-.004,.121),.0335,false);man.eye2=eye(hd(-.088,.042,.142),.018,true);
  mouthTeeth(toothKit(put,0x43351f),{c:[-.025,-.115],r:[.122,.031],a:-.3,n:14,z:.15,bend:.045,w:[.0052,.0095],h:[.0055,.0125]});
  hairOn(man,put,{n:210,c:hd(0,.08,-.03),hi:.36,len:[.08,.34],color:0x1a140f,skip:d=>vn3(d.x*3+9,d.y*3,d.z*3)<.42})}
function woodCane(root){const wood=std({color:0x1e1009,roughness:.32},'cane'),wire=std({color:0x4a4030,roughness:.3,metalness:.9},'wire'),g=new THREE.Group(),sh=new THREE.Mesh(new THREE.CylinderGeometry(.0145,.0105,1.08,14),wood);sh.position.y=-.54;const kn=new THREE.Mesh(new THREE.CapsuleGeometry(.0155,.1,6,14),wood);kn.rotation.x=Math.PI/2;kn.position.set(0,.004,.02);
  const co=new THREE.Mesh(new THREE.CylinderGeometry(.0165,.0155,.035,14),wire);co.position.y=-.045;const fe=new THREE.Mesh(new THREE.CylinderGeometry(.0125,.0135,.04,14),wire);fe.position.y=-1.06;g.add(sh,kn,co,fe);g.traverse(o=>{o.castShadow=o.receiveShadow=true;o.frustumCulled=false});root.add(g);return{g}}
function dressVeil({man,put,eye,root}){
  man.eye=eye(hd(.06,.056,.105),.0245,false,true);man.eye2=eye(hd(-.046,.002,.104),.0145,true);
  mouthTeeth(toothKit(put,0x3d301c),{c:[.032,-.088],r:[.118,.025],a:1.0,n:12,z:.125,bend:.03,w:[.004,.0066],h:[.004,.0085],split:-.125});
  hairOn(man,put,{n:150,c:hd(0,.07,-.04),hi:.34,len:[.06,.26],color:0x2a241c,skip:d=>vn3(d.x*3+2,d.y*3,d.z*3)<.45});
  man.cane=[null,woodCane(root)];
  const cloth=skinMaterial(drapeColor);cloth.side=THREE.DoubleSide;cloth.sheen=0;
  const rim=(th,y,hi=.4,pad=.01)=>{const s=Math.sin(th),c=Math.cos(th),L=PR.filter(p=>Math.abs(p.c[1]-y)<p.R+.1&&!/arm|fore|hand|fing|tip/.test(BN[p.b]));let r=hi;while(r>.03&&sdf(s*r,y,c*r,L)>0)r-=.006;return r+pad};
  const waist=Array.from({length:72},(_,i)=>rim(i/72*6.28318,1.7));
  const skirt=mkCloth({nu:60,nv:15,closed:true,bone:'hips',mat:cloth,at:(u,v)=>{const a=u*6.28318,r=lerp(waist[Math.round(u*72)%72],1,0),e=v*(1+.0*v),f=.17*v+.05*v*v+.02*v*Math.sin(a*11+1)+.014*v*Math.sin(a*5+2);return[Math.sin(a)*(r+f),1.7-1.63*e,Math.cos(a)*(r+f)]},ao:(u,v)=>.72+.28*Math.sin(u*6.28318*11+1)});
  const cape=mkCloth({nu:48,nv:12,closed:false,bone:'chest',mat:cloth,at:(u,v)=>{const a=.1+u*(6.28318-.2),k=sstep(0,.5,v),f=v*(.02*Math.sin(a*9)+.012*Math.sin(a*4+1));return[Math.sin(a)*(.1+.25*k+.03*v+f),2.462-.075*sstep(0,.45,v)-.5*Math.max(0,(v-.28)/.72),-.02+Math.cos(a)*(.1+.115*k+.05*v+f)]},ao:(u)=>.78+.22*Math.sin(u*56)});
  // rope at the waist
  const pts=[];for(let i=0;i<48;i++){const a=i/48*6.28318,r=waist[Math.round(i*1.5)%72]+.004;pts.push(V(Math.sin(a)*r-J.hips[0],1.7+.008*Math.sin(a*2)-J.hips[1],Math.cos(a)*r-J.hips[2]))}
  put(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),140,.012,8,true),std({color:0x17110a,roughness:1},'rope')),'hips',J.hips);
  // the veil: sackcloth sewn to a cap, hanging straight down from the widest part of the head
  const NU=38,NV=22,hl=PR.filter(p=>['head','jaw'].includes(BN[p.b])),vr=[];
  for(let i=0;i<NU;i++){const a=(i/(NU-1)*2-1)*1.95;let m=.1;vr.push(Array.from({length:NV},(_,j)=>{const y=HC[1]+.215-.55*j/(NV-1);let r=.32;while(r>.05&&sdf(Math.sin(a)*r,y,HC[2]-.03+Math.cos(a)*r,hl)>0)r-=.006;return m=Math.max(r+.014,m*.994)}))}
  for(let t=0;t<5;t++)for(let i=1;i<NU-1;i++)for(let j=0;j<NV;j++)vr[i][j]=Math.max(vr[i][j],(vr[i-1][j]+vr[i+1][j])/2);
  const cv_=document.createElement('canvas');cv_.width=cv_.height=1024;const x=cv_.getContext('2d');x.fillStyle='#8f8266';x.fillRect(0,0,1024,1024);
  for(let i=0;i<26000;i++){x.fillStyle=`rgba(${Math.random()<.5?'40,32,20':'205,192,160'},${rand(.03,.13)})`;Math.random()<.5?x.fillRect(rand(1024),rand(1024),rand(6,30),1):x.fillRect(rand(1024),rand(1024),1,rand(6,30))}
  const stain=(X,Y,r,c)=>{const g=x.createRadialGradient(X,Y,r*.1,X,Y,r);g.addColorStop(0,c+',.75)');g.addColorStop(.7,c+',.4)');g.addColorStop(1,c+',0)');x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)};
  const tu=X=>(Math.asin(clamp(X/.17,-1,1))/1.95+1)/2*1024,tv=Y=>(.215-Y)/.55*1024;
  for(let i=0;i<34;i++)stain(rand(1024),rand(1024),rand(40,210),Math.random()<.6?'rgba(48,34,18':'rgba(30,26,18');stain(tu(.03),tv(-.1),130,'rgba(58,16,10');stain(tu(.05),tv(-.17),100,'rgba(40,12,8');for(let i=0;i<9;i++){const X=tu(rand(-.02,.08)),Y=tv(-.12);x.strokeStyle=`rgba(45,12,8,${rand(.3,.7)})`;x.lineWidth=rand(2,7);x.beginPath();x.moveTo(X,Y);x.lineTo(X+rand(-8,8),Y+rand(60,300));x.stroke()}
  x.fillStyle='rgba(50,38,22,.5)';x.fillRect(0,960,1024,64);
  x.save();x.globalCompositeOperation='destination-out';x.beginPath();const ex=tu(.06),ey=tv(.056);for(let i=0;i<=26;i++){const a=i/26*6.283,sx=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.5,sy=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.5;x.lineTo(ex+sx*78+rand(-12,12),ey+sy*46+rand(-10,10))}x.fill();for(let i=0;i<NU;i++)if(Math.random()<.45)x.fillRect(rand(1024),1024-rand(8,46),rand(4,18),60);x.restore();
  x.strokeStyle='#1b140b';for(let i=0;i<9;i++){const a=rand(6.283);x.lineWidth=rand(1.5,3.5);x.beginPath();x.moveTo(ex+Math.cos(a)*66,ey+Math.sin(a)*46);x.quadraticCurveTo(ex+Math.cos(a)*90,ey+Math.sin(a)*60,ex+Math.cos(a+rand(-.5,.5))*rand(90,130),ey+Math.sin(a)*70+rand(10,50));x.stroke()}
  for(let q=0;q<3;q++){const X=[190,820,560][q];x.setLineDash([16,12]);x.lineWidth=5;x.beginPath();x.moveTo(X,0);x.bezierCurveTo(X+40,340,X-50,640,X+20,1024);x.stroke();x.setLineDash([]);x.lineWidth=2;x.beginPath();x.moveTo(X+7,0);x.bezierCurveTo(X+47,340,X-43,640,X+27,1024);x.stroke()}
  const bc=document.createElement('canvas');bc.width=bc.height=512;{const y=bc.getContext('2d'),im=y.createImageData(512,512);for(let b=0;b<512;b++)for(let a=0;a<512;a++){const U=a/512,W=b/512,n=vn3(U*9+3*vn3(U*5,W*4,1),W*3.2,2),m=vn3(U*26+4,W*9+3*n,5),t=((a^b)&1)*.05+.05*Math.sin(a*1.57)*Math.sin(b*1.57),v=255*clamp((1-Math.abs(2*n-1))*.62+(1-Math.abs(2*m-1))*.28+t),k=(b*512+a)*4;im.data[k]=im.data[k+1]=im.data[k+2]=v;im.data[k+3]=255}y.putImageData(im,0,0)}
  const bt=new THREE.CanvasTexture(bc);
  const tx=new THREE.CanvasTexture(cv_);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  const veil=mkCloth({nu:NU,nv:NV,closed:false,bone:'head',mat:std({map:tx,bumpMap:bt,bumpScale:9,color:0x625b4c,roughness:.95,side:THREE.DoubleSide,alphaTest:.5},'veil'),at:(u,v)=>{const i=Math.round(u*(NU-1)),j=Math.round(v*(NV-1)),a=(u*2-1)*1.95,r=vr[i][j]+.012*v+sstep(.15,1,v)*(.02*Math.sin(a*8+.6)+.011*Math.sin(a*15+1));return[Math.sin(a)*r,HC[1]+.215-.55*v,HC[2]-.03+Math.cos(a)*r]}});
  const felt=std({color:0x0d0c0c,roughness:.97,side:THREE.DoubleSide},'felt'),cap=new THREE.Group(),dm=new THREE.SphereGeometry(1,40,16,0,6.2832,0,1.75),dp=dm.attributes.position;
  for(let i=0;i<dp.count;i++){let X=dp.getX(i),Y=dp.getY(i),Z=dp.getZ(i);Y=Y>0?Y*.068+.006*(vn3(X*3+4,Y*3,Z*3)-.5):Y*.2;const s=(1+.05*(vn3(X*4,Y*4+8,Z*4)-.5))*(1+.13*sstep(-.02,.02,Y)*sstep(.07,.03,Y));dp.setXYZ(i,X*.21*s,Y-.012*Z*sstep(0,.05,Y),Z*.215*s)}dm.computeVertexNormals();
  const pk=new THREE.PlaneGeometry(1,1,24,5),pp=pk.attributes.position;for(let i=0;i<pp.count;i++){const a=pp.getX(i)*2.1,t=.5-pp.getY(i),r=.2+t*.125*Math.cos(a*.72);pp.setXYZ(i,Math.sin(a)*r,-.004-t*.045*Math.cos(a)-.014*Math.sin(a)**2,Math.cos(a)*r)}pk.computeVertexNormals();
  cap.add(new THREE.Mesh(dm,felt),new THREE.Mesh(pk,felt));cap.traverse(o=>{o.castShadow=o.receiveShadow=true;o.frustumCulled=false});holder.add(cap);const c0=V(...hd(-.004,.222,-.012)).sub(V(...J.head)),cq=qE(.05,0,.05);
  const legs=[];for(const s of 'LR'){const k=s==='L'?1:-1;legs.push({b:'thigh'+s,a:[.085*k,1.5,0],c:J['shin'+s],r:.11,s:.088},{b:'shin'+s,a:J['shin'+s],c:[.1*k,.14,-.02],r:.09,s:.08},{b:'foot'+s,a:[.1*k,.06,-.04],c:[.11*k,.05,.18],r:.06,s:.058})}
  const top=[{b:'chest',a:[-.2,2.335,-.02],c:[.2,2.335,-.02],r:.078,s:.078},{b:'chest',a:[0,2.26,-.05],c:[0,2.0,-.02],r:.175,s:.165},{b:'neck',a:[0,2.44,-.03],c:[0,2.6,-.02],r:.085,s:.085}];for(const s of 'LR')top.push({b:'arm'+s,a:J['arm'+s],c:J['fore'+s],r:.09,s:.088});
  const fall=[...top,...legs,{b:'head',a:hd(0,.08,-.03),c:hd(0,-.04,.02),r:.13,s:.1},{b:'hips',a:[0,1.7,0],c:[0,1.5,0],r:.2,s:.24}];
  const skull=hl.filter(p=>p.t===1&&p.m>.035).sort((a,b)=>b.m-a.m).slice(0,14).map(p=>({b:BN[p.b],e:p.c,r:p.r.map(v=>v+.018)}));
  const k_=man.veil={off:false,t:0,v:V(),w:V(),on(){this.off=false;this.t=0;veil.free=false;veil.last=null;cap.position.set(0,-9,0)},
    drop(hard){if(this.off)return;this.off=true;this.t=0;const f=V(Math.sin(M.yaw),0,Math.cos(M.yaw)),hv=PH.hv.clone();veil.free=true;
      for(let i=0;i<veil.n;i++){const r=1-Math.floor(i/NU)/(NV-1),s=(hard?2.2:1.15)+r*(hard?1.4:.75);veil.q[i*3]=veil.p[i*3]-(f.x*s+hv.x)/120;veil.q[i*3+1]=veil.p[i*3+1]-(.35*r+hv.y)/120;veil.q[i*3+2]=veil.p[i*3+2]-(f.z*s+hv.z)/120}
      this.v.copy(f).multiplyScalar(hard?2.4:1.5).add(hv).add(V(0,.7,0));this.w.set(f.z,0,-f.x).multiplyScalar(4.2).add(V(0,rand(-1,1),0));k_.onDrop&&k_.onDrop()}};
  man.soft=dt=>{clothStep(skirt,man,dt,legs);clothSkin(skirt);clothStep(cape,man,dt,top);clothSkin(cape);
    if(!k_.off){clothStep(veil,man,dt,[...skull,top[0],top[1]],.11,M.state==='chase'?.05:.02);clothSkin(veil);
      const h=man.B('head');cap.position.copy(c0).applyMatrix4(h.matrixWorld);cap.quaternion.copy(h.getWorldQuaternion(Q())).multiply(cq)}
    else{k_.t+=dt;if(k_.t<7){clothStep(veil,man,dt,k_.t<1.6?fall:[]);clothSkin(veil);const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++){k_.v.y-=9.8*h;cap.position.addScaledVector(k_.v,h);const w=k_.w.length();if(w>1e-3)cap.quaternion.premultiply(Q().setFromAxisAngle(k_.w.clone().divideScalar(w),w*h));
        const up=V(0,1,0).applyQuaternion(cap.quaternion),fl=.03+.19*Math.sqrt(Math.max(0,1-up.y*up.y));if(cap.position.y<fl){cap.position.y=fl;k_.v.y*=-.22;const e=Math.exp(-9*h);k_.v.x*=e;k_.v.z*=e;k_.w.multiplyScalar(Math.exp(-7*h)).addScaledVector(up.clone().cross(V(0,up.y<0?-1:1,0)),26*h)}}const q=V(cap.position.x,0,cap.position.z);collide(q,.2);cap.position.x=q.x;cap.position.z=q.z}}}}

/* ============================ the new ones ============================ */
// bare, starved skin with room for a face and for a wound down one side
const bareColor=(tint,extra='')=>`{
 vec3 p=vR+7.;float ao=vI.x,mo=smoothstep(.2,.8,vI.z),cl=smoothstep(.35,.6,vI.y),y=vR.y,ax=abs(vR.x);gC=0.;
 float a=n3(p*9.),b=n3(p*31.),c=n3(p*110.),d=n3(p*330.);vec3 h=vR-vec3(0.,2.82,.03);
 float vein=1.-smoothstep(0.,.055,abs(n3(p*14.+1.6*vec3(n3(p*11.),n3(p*11.+5.),n3(p*11.+9.)))-.5));
 vec3 sk=mix(vec3(.36,.32,.27),vec3(.5,.46,.40),a*.6+b*.4);sk=mix(sk,vec3(.27,.12,.095),smoothstep(.5,.85,b*.55+n3(p*5.+2.)*.6)*.4);sk=mix(sk,vec3(.15,.17,.2),vein*.45);
 sk*=.72+.5*c;sk*=.8+.4*d;float ext=smoothstep(1.1,.75,y)+smoothstep(.36,.5,ax);sk=mix(sk,vec3(.11,.07,.06),clamp(ext,0.,1.)*(.35+.4*b));
 float rr=.5+.25*(b-.5),rh=0.;sk=rot(sk,p,a,b,c,rr,rh);
 ${tint}
 sk*=mix(vec3(.2,.07,.05),vec3(1.),smoothstep(.12,.8,ao));
 vec3 ct=mix(vec3(.022,.021,.023),vec3(.06,.055,.052),a*.6+c*.4)*mix(.3,1.,ao);
 vec3 fl=y>2.5?mix(vec3(.05,.012,.011),vec3(.012,.004,.004),clamp(b*.8+c*.4,0.,1.))*mix(.12,1.,smoothstep(.1,.8,ao))*mix(.1,.8,smoothstep(.045,.135,vR.z))
  :mix(vec3(.34,.05,.03),vec3(.09,.014,.012),clamp(n3(p*vec3(60.,140.,60.))*.8+b*.4-.2,0.,1.))*mix(.2,1.,ao)+vec3(.12,.09,.05)*smoothstep(.62,.8,n3(p*vec3(30.,90.,30.)+3.));
 sk=mix(mix(sk*.36,ct,cl),fl*(y>2.5?1.:.6),mo);diffuseColor.rgb=sk;gR=mix(mix(rr,.95,cl),.14,mo);gH=mix(c*.0016+d*.0009+vein*.0009+.002*(1.-abs(n3(p*vec3(38.,75.,38.)+2.*b)*2.-1.)),c*.0009,cl)+rh*(1.-mo);${extra}}`;
const TINT_W=`if(y>2.47){float so=exp(-(pow(ax-.034,2.)+pow(h.y+.004,2.))/.0009)*step(.02,h.z);sk=mix(sk,vec3(.05,.02,.022),clamp(so*1.2,0.,1.));
  float tr=exp(-pow((ax-.036-.006*sin(h.y*50.))/.010,2.))*smoothstep(.01,-.03,h.y)*smoothstep(-.3,-.12,h.y)*step(.0,h.z);sk=mix(sk,vec3(.012,.008,.010),tr*.92);rr=mix(rr,.08,tr);
  float lp=length(vec2(h.x,(h.y+.118+6.*h.x*h.x)*1.7));sk=mix(sk,vec3(.12,.02,.018),smoothstep(.062,.04,lp)*step(0.,h.z)*.75);}`;
const TINT_L=`if(y>2.47){float so=exp(-(pow(ax-.035,2.)+pow(h.y-.002,2.))/.0006)*step(.02,h.z);sk=mix(sk,vec3(.09,.03,.03),so*.85);
  float sew=exp(-pow((h.y+.0985-(ax-.05)*1.05)/.009,2.))*smoothstep(.045,.055,ax)*step(-.02,h.z);sk=mix(sk,vec3(.2,.02,.015),sew*.9);
  float lp=length(vec2(h.x*.8,h.y+.116-5.4*h.x*h.x));sk=mix(sk,vec3(.17,.018,.014),smoothstep(.055,.03,lp)*step(0.,h.z)*.8);}`;
// charred through, and lit from the inside where the char has split
const sourceColor=`{
 vec3 p=vR+7.;float ao=vI.x,mo=smoothstep(.2,.8,vI.z),y=vR.y;gC=0.;float a=n3(p*9.),b=n3(p*31.),c=n3(p*110.),d=n3(p*330.);
 vec3 q=p*7.+1.5*vec3(n3(p*6.),n3(p*6.+5.),n3(p*6.+9.));float w=abs(n3(q)-.5),w2=abs(n3(q*2.3+4.)-.5);float brk=smoothstep(.42,.72,n3(p*17.+4.)*.6+n3(p*3.+2.)*.5);float cr=max(1.-smoothstep(0.,.022,w),(1.-smoothstep(0.,.03,w2))*.55)*brk;float halo=(1.-smoothstep(0.,.13,w))*brk;
 vec3 ch=mix(vec3(.012,.010,.009),vec3(.055,.04,.032),c*.6+b*.4);ch=mix(ch,vec3(.16,.14,.12),smoothstep(.62,.85,n3(p*60.))*.5);
 vec3 raw=mix(vec3(.20,.035,.022),vec3(.07,.014,.010),b);float peel=smoothstep(.56,.6,a*.6+b*.4);ch=mix(ch,raw,peel*.8);ch*=mix(.25,1.,smoothstep(.1,.8,ao));
 vec3 sk=mix(ch,vec3(.05,.012,.011),mo);diffuseColor.rgb=sk;gR=mix(mix(.75,.2,peel),.16,mo);gH=c*.0022+d*.001-cr*.004+peel*-.002;
 float pu=.7+.3*sin(uTm*1.9+p.y*2.)+.12*sin(uTm*7.3);vec3 hot=mix(vec3(.05,.22,1.),vec3(.55,.85,1.),cr*cr);totalEmissiveRadiance+=uGlow*pu*(cr*cr*hot*.55+halo*vec3(.004,.02,.10)+mo*vec3(.05,.2,.7)*.22+vec3(.006,.02,.07)*(1.-ao));}`;
// poured grain; the head is a sack somebody tied shut
const millColor=`{
 vec3 p=vR+7.;float ao=vI.x,mo=smoothstep(.2,.8,vI.z),y=vR.y;gC=1.;float a=n3(p*7.),b=n3(p*31.),c=n3(p*110.);bool sack=y>2.585;
 vec3 gq=p*vec3(230.,150.,230.)+2.*b;float g1=n3(gq),g2=n3(gq*.5+9.),g3=n3(p*640.);
 vec3 gr=mix(vec3(.15,.095,.04),vec3(.40,.29,.14),smoothstep(.25,.75,g1))*(.5+.75*g2)*(.8+.4*g3);gr=mix(gr,vec3(.05,.058,.032)*(.5+g1),smoothstep(.5,.66,a*.6+b*.35+.1*c));gr=mix(gr,vec3(.03,.02,.012),smoothstep(.6,.78,n3(p*13.+5.))*.7);
 vec3 bl=mix(vec3(.17,.125,.075),vec3(.29,.225,.14),c)*(.45+.55*smoothstep(.2,.8,.5+.5*sin(p.x*1500.)*sin(p.y*1500.)))*(.7+.5*a);vec3 h=vR-vec3(0.,2.82,.03);
 bl=mix(bl,vec3(.045,.03,.02),smoothstep(.45,.7,a*.5+b*.5)*.75);float st=exp(-pow((length(vec2(h.x-.006,(h.y+.13)*.55))-.03)/.05,2.))*step(0.,h.z);bl=mix(bl,vec3(.035,.02,.012),st*.85);
 if(h.y<-.17&&h.y>-.24)bl=vec3(.12,.09,.055)*(.4+.9*n3(vec3(atan(vR.x,vR.z)*40.,y*900.,1.)));
 vec3 sk=sack?bl:gr;sk*=mix(.2,1.,smoothstep(.1,.85,ao));sk=mix(sk,vec3(.0015,.001,.0008),mo);sk=mix(sk,vec3(.02,.011,.007),(sack?1.:0.)*smoothstep(.11,.03,min(length(h.xy-vec2(-.045,.0)),min(length(h.xy-vec2(.05,-.01)),length((h.xy-vec2(.008,-.14))*vec2(1.,.6)))))*step(0.,h.z)*.75);diffuseColor.rgb=sk*.62;gR=.96;gH=sack?c*.0012+.0007*sin(p.x*1500.)*sin(p.y*1500.):g1*.0042+g2*.0025;}`;
const TINT_S=`if(y>2.472){sk=mix(vec3(.60,.59,.56),vec3(.72,.70,.66),a)*(.9+.2*c);float cz=abs(n3(p*15.+vec3(2.,0.,5.))-.5+.18*(n3(p*44.)-.5));float cl_=smoothstep(.02,.0,cz)*smoothstep(-.24,-.1,h.y);
   sk=mix(sk,vec3(.05,.035,.03),cl_*.95);sk=mix(sk,vec3(.42,.36,.27),smoothstep(.5,.75,b*.5+a*.5)*.55);float so=exp(-(pow(ax-.037,2.)+pow(h.y-.004,2.))/.0007)*step(.02,h.z);sk=mix(sk,vec3(.05,.03,.035),so*.9);
   float sl=exp(-pow(h.x/.012,2.))*smoothstep(.02,-.02,h.y)*step(0.,h.z);sk=mix(sk,vec3(.14,.03,.025),sl*.8);sk*=1.05;ro=.2;}`;
const TINT_F=`if(y>2.472){float bn=smoothstep(-.045,-.075,h.y+.03*(n3(p*30.)-.5))*step(-.03,h.z);sk=mix(sk,mix(vec3(.42,.35,.22),vec3(.6,.53,.38),b)*(.6+.6*c),bn);sk=mix(sk,vec3(.22,.03,.02),exp(-pow((h.y+.058+.03*(n3(p*30.)-.5))/.014,2.))*.9*step(-.03,h.z));
   float so=exp(-(pow(ax-.036,2.)+pow(h.y+.004,2.))/.0008)*step(.02,h.z);sk=mix(sk,vec3(.03,.014,.014),so*.9);}`;
const gownColor=`{vec3 p=vR+7.;float a=n3(p*6.),b=n3(p*27.),c=n3(p*110.),w=n3(p*vec3(800.,800.,800.));gC=1.;float hem=smoothstep(1.35,.85,vR.y);
 if(n3(p*vec3(9.,5.,9.)+3.)*.7+n3(p*30.)*.3>.80-.24*hem)discard;
 vec3 col=mix(vec3(.17,.185,.165),vec3(.27,.28,.25),a*.6+c*.4)*(.7+.5*w);col=mix(col,vec3(.06,.05,.033),smoothstep(.42,.72,a*.45+b*.35+.35*hem));col=mix(col,vec3(.09,.018,.012),smoothstep(.62,.74,n3(p*4.+8.)*.7+b*.3)*.85);
 diffuseColor.rgb=col*vI.x*.42;gR=.92;gH=w*.0006+c*.0009;}`;
const wetEye=(man,put,eye,A,B,ra,rb,c)=>{man.eye=eye(A,ra);if(B)man.eye2=eye(B,rb);if(c)for(const e of [man.eye,man.eye2])if(e)e.material.color.setHex(c)};
const blackEyes=(man,put,A,B,r)=>{const m=gi(new THREE.MeshPhysicalMaterial({color:0x020202,roughness:.06,clearcoat:1,clearcoatRoughness:.02,emissive:0xffffff,emissiveIntensity:0}),'eye0');for(const [k,p] of [['eye',A],['eye2',B]])man[k]=put(new THREE.Mesh(new THREE.SphereGeometry(r,28,20),m),'head',p);man.dull=true};
function dressWeeper({man,put,eye,root}){
  wetEye(man,put,eye,hd(-.034,-.006,.058),hd(.034,-.006,.058),.017,.017,0x3a3633);const tooth=toothKit(put,0x3a3020);
  for(let i=0;i<9;i++){const x=(i-4)/4*.03;tooth('head',x,-.103-6*x*x,.066-9*x*x,.0032,rand(.004,.0065),x*13,rand(-.2,.2));if(i%3)tooth('jaw',x,-.136-6*x*x,.062-9*x*x,.003,rand(.004,.006),x*13,rand(-.3,.3))}
  hairOn(man,put,{n:760,c:hd(0,.05,-.02),hi:.3,len:[.45,1.0],color:0x080706,wide:true,seg:11,skip:d=>d.z>.25&&Math.abs(d.x)<.62&&Math.random()<.94});
  const cloth=skinMaterial(gownColor);cloth.side=THREE.DoubleSide;cloth.sheen=0;
  const rim=(th,y,hi=.42,pad=.014)=>{const s=Math.sin(th),c=Math.cos(th),L=PR.filter(p=>Math.abs(p.c[1]-y)<p.R+.1&&!/arm|fore|hand|fing|tip/.test(BN[p.b]));let r=hi;while(r>.03&&sdf(s*r,y,c*r,L)>0)r-=.006;return r+pad};
  const NU=52,NV=17,chest=Array.from({length:NU},(_,i)=>rim(i/NU*6.28318,2.27)),hip=Array.from({length:NU},(_,i)=>Math.max(rim(i/NU*6.28318,1.66),.12));
  const gown=mkCloth({nu:NU,nv:NV,closed:true,bone:'chest',mat:cloth,at:(u,v)=>{const a=u*6.28318,i=Math.round(u*NU)%NU,r=lerp(chest[i]+.012,hip[i]+.05,sstep(0,.42,v))+.12*Math.max(0,v-.4)+.012*v*Math.sin(a*9+1),L=1.5+.10*Math.sin(a*2+1)+.05*Math.sin(a*7);return[Math.sin(a)*r,2.29-L*v,Math.cos(a)*r]},ao:(u,v)=>.7+.3*Math.sin(u*6.28318*9+1)});
  const caps=[{b:'chest',a:[-.13,2.22,-.01],c:[.13,2.22,-.01],r:.1,s:.1},{b:'chest',a:[0,2.2,-.01],c:[0,2.0,-.01],r:.125,s:.115},{b:'hips',a:[-.05,1.62,0],c:[.05,1.62,0],r:.11,s:.11},{b:'sp1',a:[0,1.95,0],c:[0,1.72,0],r:.1,s:.1}];for(const s of 'LR'){const k=s==='L'?1:-1;caps.push({b:'thigh'+s,a:[.085*k,1.5,0],c:J['shin'+s],r:.085,s:.06},{b:'shin'+s,a:J['shin'+s],c:[.1*k,.3,-.02],r:.06,s:.05})}
  man.soft=dt=>{clothStep(gown,man,dt,caps);clothSkin(gown)}}
function dressLaugher({man,put,eye}){wetEye(man,put,eye,hd(-.035,.0,.062),hd(.035,.0,.062),.0215,.0215);const tooth=toothKit(put,0x4a3c22);
  for(let i=0;i<17;i++){const x=(i-8)/8*.056,lift=5.4*x*x,a=x*13;tooth('head',x,-.099+lift+rand(-.001,.001),.074-9*x*x,.0036,rand(.0055,.0085),a,x*4+rand(-.1,.1));if(i%5!==2)tooth('jaw',x*.96,-.134+lift+rand(-.001,.001),.070-9*x*x,.0033,rand(.005,.0075),a,x*4+rand(-.15,.15))}
  hairOn(man,put,{n:90,c:hd(0,.05,-.02),hi:.3,len:[.05,.18],color:0x15100b,skip:d=>vn3(d.x*3+4,d.y*3,d.z*3)<.5});stitches(put,1)}
function dressCrier({man,put,eye}){wetEye(man,put,eye,hd(-.034,-.006,.058),hd(.034,-.006,.058),.018,.018);const tooth=toothKit(put,0x3a3020);
  for(let i=0;i<9;i++){const x=(i-4)/4*.03;tooth('head',x,-.103-6*x*x,.066-9*x*x,.0032,rand(.004,.0065),x*13,rand(-.2,.2));tooth('jaw',x,-.136-6*x*x,.062-9*x*x,.003,rand(.004,.006),x*13,rand(-.3,.3))}
  hairOn(man,put,{n:120,c:hd(0,.05,-.02),hi:.3,len:[.08,.3],color:0x15100b,skip:d=>vn3(d.x*3+4,d.y*3,d.z*3)<.45});stitches(put,-1)}
function stitches(put,k){const m=std({color:0x0b0907,roughness:.7},'thread'),g=new THREE.CapsuleGeometry(.0022,.05,3,6);for(let i=0;i<13;i++){const y=1.62+i*.063,b=y<1.8?'sp1':y<2.0?'sp2':'chest';let z=.2;const x=.062*k;while(z>0&&sdf(x,y,z,PR)>0)z-=.002;if(z<=0)continue;const o=put(new THREE.Mesh(g,m),b,[x,y,z+.001]);o.rotation.set(0,k*.5,Math.PI/2+rand(-.35,.35));if(i%4===1){const l=put(new THREE.Mesh(g,m),b,[x+.02*k,y-.03,z+.004]);l.rotation.set(rand(-.3,.3),0,rand(-.3,.3))}}}
function dressSource({man,put,eye}){man.eye=eye(hd(.043,.014,.068),.024);man.eye.material.emissive.setHex(0x9fd0ff);man.lit=true;mouthTeeth(toothKit(put,0x2a2016),{c:[-.008,-.118],r:[.034,.05],a:-.15,n:7,z:.09,bend:.02,w:[.003,.0045],h:[.005,.009]});man.glow.value=1;
  hairOn(man,put,{n:46,c:hd(0,.05,-.02),hi:.3,len:[.04,.16],color:0x0a0807,skip:d=>vn3(d.x*3+4,d.y*3,d.z*3)<.55})}
function dressMiller({man,put}){const m=std({color:0x4a3a22,roughness:1},'rope');const t=put(new THREE.Mesh(new THREE.TorusGeometry(.088,.011,8,40),m),'neck',hd(0,-.205,-.005));t.rotation.x=Math.PI/2;for(const [x,l,r] of [[.05,.3,.12],[.075,.22,-.1]]){const o=put(new THREE.Mesh(new THREE.CapsuleGeometry(.0065,l,3,8),m),'neck',hd(x,-.21-l/2,.09));o.rotation.set(-.12,0,r)}}
function dressStill({man,put}){blackEyes(man,put,hd(-.037,.004,.074),hd(.037,.004,.074),.021);buttons(put,[1.835,1.755],.012,0x0c0a09);const tooth=toothKit(put,0x6a6048);for(let i=0;i<11;i++)for(const k of [1,-1]){const y=-.03-i*.015;tooth(i>6?'jaw':'head',k*.0062,y,.082-.35*Math.abs(y+.105)**2*9,.0026,.0052,0,k*1.45+rand(-.15,.15),-1)}}
function dressForeman({man,put,eye,root}){wetEye(man,put,eye,hd(-.036,-.006,.06),hd(.036,-.006,.06),.0185,.0185,0x8a8578);const tooth=toothKit(put,0x7a6a48);
  for(let i=0;i<13;i++){const x=(i-6)/6*.046,a=x*14;tooth('head',x,-.101+1.5*x*x,.074-10*x*x,.0044,rand(.008,.011),a,rand(-.08,.08));if(i!==4)tooth('jaw',x,-.134+1.5*x*x,.071-10*x*x,.0042,rand(.007,.0105),a,rand(-.12,.12))}
  buttons(put,[1.835,1.7,1.57,1.44],.03,0x1a140c);
  // hard hat with a lamp that still works
  const hat=new THREE.Group(),m=std({color:0x6b4a12,roughness:.55,side:THREE.DoubleSide},'hat'),dm=new THREE.SphereGeometry(.118,40,20,0,6.2832,0,1.62),q=dm.attributes.position;for(let i=0;i<q.count;i++){let x=q.getX(i),y=q.getY(i),z=q.getZ(i);const dent=.02*Math.exp(-((x-.06)**2+(z+.03)**2+(y-.09)**2)/.0016);y+=.012*sstep(.02,.008,Math.abs(x))*sstep(0,.05,y)-dent;q.setXYZ(i,x*.98,y*.95,z*1.17)}dm.computeVertexNormals();
  const br=new THREE.CylinderGeometry(.13,.152,.012,44,1,true);br.scale(.96,1,1.2);const b1=new THREE.Mesh(br,m);b1.position.y=-.006;hat.add(new THREE.Mesh(dm,m),b1);
  const lm=std({color:0x23211d,roughness:.5,metalness:.6},'lampb'),c1=new THREE.Mesh(new THREE.CylinderGeometry(.036,.03,.045,24),lm);c1.rotation.x=Math.PI/2;c1.position.set(0,.048,.152);const ls=new THREE.Mesh(new THREE.CircleGeometry(.031,24),new THREE.MeshBasicMaterial({color:new THREE.Color(9,7.4,5)}));ls.position.set(0,.048,.1755);hat.add(c1,ls);man.lamp=ls;
  put(hat,'head',hd(0,.092,-.012));hat.rotation.set(.04,0,-.07);hat.traverse(o=>{o.castShadow=o!==ls;o.receiveShadow=true;o.frustumCulled=false});man.hat=hat;
  // keys on a ring
  const km=std({color:0x5a5348,roughness:.35,metalness:.9},'steel'),ring=put(new THREE.Mesh(new THREE.TorusGeometry(.05,.004,8,28),km),'hips',[.165,1.5,.13]);for(let i=0;i<7;i++){const k=new THREE.Mesh(new THREE.BoxGeometry(.012,rand(.07,.12),.004),km);k.position.set(rand(-.03,.03),-.09,rand(-.01,.01));k.rotation.z=rand(-.4,.4);ring.add(k)}}
const sock=(x,y,z)=>0;
// g: gait. lean: posture per mood. sp: speeds in m/s. sc: whole-body scale (1 is 2.9 m tall)
export const KINDS={
 jaw:{name:'THE HANGING JAW',rot:.045,color:COLOR_A,dress:dressA,sc:1,face:{o:[.004,-.055,.05],d:[.46,.27]},
  g:{dur:1,roll:1,side:1,lift:1,reach:1,loose:1,stiff:1},lean:{idle:.27,stare:.02,chase:.62,search:.4},sp:{idle:1.05,c0:2.5,c1:3.35,search:1.5},jaw:{idle:.12,stare:.7,chase:.55,open:1.9},tilt:.62,canes:[],top:.175},
 clock:{name:"THE FIVE O'CLOCK MAN",rot:.02,color:clothColor(false),dress:dressSuit,sc:1.06,hs:1.45,drop:.1,hand:[1.45,1.45],caneW:1.55,girth:1.42,face:{o:[.004,-.055,.05],d:[.68,.42]},
  g:{wide:.045,dur:1.2,roll:.75,side:.55,lift:.75,reach:1.06,loose:.45,stiff:1.35},lean:{idle:.07,stare:-.03,chase:.36,search:.2},sp:{idle:.95,c0:2.3,c1:3.3,search:1.35},jaw:{idle:0,stare:0,chase:.12,open:1.75},tilt:.34,canes:[1],raise:true,top:.235},
 pilgrim:{name:'THE PILGRIM',rot:.03,color:clothColor(true,TINT_P),dress:dressPilgrim,sc:1.08,hs:1.18,face:{o:[-.01,-.035,.13],d:[.72,.4]},hw:.17,hr:.2,back:true,
  g:{wide:.02,dur:1.06,roll:1.1,side:1.15,lift:1.15,reach:.95,loose:.8,stiff:.85},lean:{idle:.42,stare:.2,chase:.6,search:.55},sp:{idle:1.05,c0:1.45,c1:1.62,search:1.2},jaw:{idle:.05,stare:.35,chase:.45,open:1.25},tilt:.42,canes:[0,1],caneW:1.3,top:.28},
 veil:{name:'THE VEILED MAN',rot:.03,color:veilColor(),dress:dressVeil,sc:1.04,face:{o:[.015,-.02,.11],d:[.62,.35]},hw:.14,hr:.18,veil:true,
  g:{dur:1.1,roll:1.25,side:1.05,lift:.95,reach:1,loose:.75,stiff:1},lean:{idle:.3,stare:.06,chase:.52,search:.4},sp:{idle:.85,c0:2.5,c1:3.4,search:1.4},jaw:{idle:.04,stare:.9,chase:.6,open:1.3},tilt:.4,canes:[1],top:.31},
 miller:{name:'THE MILLER',color:millColor,dress:dressMiller,sc:1.12,face:{o:[0,-.03,.09],d:[.66,.38]},hw:.12,hr:.17,girth:1.35,
  g:{wide:.05,dur:1.25,roll:1.3,side:1.2,lift:1.3,reach:.95,loose:.9,stiff:.8},lean:{idle:.3,stare:.08,chase:.55,search:.4},sp:{idle:.9,c0:2.4,c1:3.2,search:1.3},jaw:{idle:0,stare:0,chase:0,open:.4},tilt:.5,canes:[],top:.22},
 weeper:{name:'THE WEEPER',rot:.0,color:bareColor(TINT_W),dress:dressWeeper,sc:1.1,face:{o:[0,-.05,.06],d:[.52,.3]},
  g:{dur:1.05,roll:.9,side:1,lift:.9,reach:1,loose:1,stiff:.9},lean:{idle:.44,stare:.0,chase:.66,search:.4},sp:{idle:.75,c0:2.9,c1:3.7,search:1.5},jaw:{idle:.25,stare:.55,chase:.9,open:1.75},tilt:.5,canes:[],top:.18},
 still:{name:'THE STILL MAN',rot:-.02,color:clothColor(false,TINT_S),dress:dressStill,sc:1.14,hs:1.12,hand:[1.22,1.22],girth:1.15,face:{o:[0,-.03,.07],d:[.56,.32]},
  g:{wide:.02,dur:.9,roll:.5,side:.4,lift:.6,reach:1.1,loose:.3,stiff:1.5},lean:{idle:.04,stare:.0,chase:.22,search:.1},sp:{idle:1.2,c0:3.6,c1:4.4,search:2},jaw:{idle:0,stare:0,chase:0,open:1.5},tilt:.3,canes:[],top:.21},
 laugher:{name:'THE BROTHER WHO LAUGHS',rot:.02,color:bareColor(TINT_L),dress:dressLaugher,sc:1.05,face:{o:[0,-.05,.06],d:[.5,.29]},
  g:{dur:.95,roll:1.2,side:1.2,lift:1,reach:1,loose:1.2,stiff:.9},lean:{idle:.2,stare:-.04,chase:.5,search:.3},sp:{idle:1.15,c0:2.5,c1:3.3,search:1.6},jaw:{idle:.35,stare:.9,chase:.7,open:1.7},tilt:.7,canes:[],top:.175},
 crier:{name:'THE BROTHER WHO CRIES',rot:.03,color:bareColor(TINT_W),dress:dressCrier,sc:1.05,face:{o:[0,-.05,.06],d:[.5,.29]},
  g:{dur:1.1,roll:.9,side:1,lift:.8,reach:.95,loose:.9,stiff:.8},lean:{idle:.48,stare:.2,chase:.7,search:.5},sp:{idle:.85,c0:2.4,c1:3.2,search:1.4},jaw:{idle:.3,stare:.6,chase:.8,open:1.7},tilt:.4,canes:[],top:.18},
 source:{name:'THE SOURCE',color:sourceColor,dress:dressSource,sc:1.16,face:{o:[0,-.04,.07],d:[.56,.33]},
  g:{dur:1.35,roll:1.2,side:1.3,lift:.7,reach:.85,loose:1,stiff:.7},lean:{idle:.4,stare:.2,chase:.45,search:.4},sp:{idle:.62,c0:.8,c1:.95,search:.7},jaw:{idle:.3,stare:.6,chase:.7,open:1.6},tilt:.5,canes:[],top:.19},
 foreman:{name:'THE FOREMAN',rot:.05,color:clothColor(true,TINT_F),dress:dressForeman,sc:1.36,hand:[1.36,1.36],girth:1.2,back:true,face:{o:[0,-.05,.06],d:[.5,.3]},
  g:{wide:.03,dur:1.15,roll:1,side:.9,lift:1.3,reach:1,loose:.6,stiff:1.1},lean:{idle:.16,stare:.0,chase:.3,search:.2},sp:{idle:1.3,c0:2.1,c1:2.75,search:1.5},jaw:{idle:.1,stare:.35,chase:.4,open:1.6},tilt:.35,canes:[],top:.24},
};
for(const k in KINDS)KINDS[k].id=k;
export { skinMaterial };
