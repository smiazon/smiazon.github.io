// ============================================================================
//  MIKO — the Italian greyhound herself, shaped by hand. One lofted body (rump, the roach over the loin,
//  the deep keel of a chest, the arched neck) skinned to the spine so it flexes in the gallop; a long fine
//  head; rose ears; slender sighthound legs with a real hock and knuckled hare feet; a long whip of a tail.
//  actors.js (updateDog) still runs the state machine and drives the joints; poseMiko() then refines them:
//  planted feet (two-bone IK), the double-suspension gallop, the IG sit, lying down, the donut, eating.
//  (2026-12-24, the owner: "overhaul ... the characters") her body is now one skin made in Blender, with a face that shows her mood:
//  see THE NEW MIKO below. ?oldmiko=1 brings the one lofted here back.
// ============================================================================
import {THREE,PI,TAU,clamp,lerp,damp,S,SPH,SPH0,BOX,rimify,scene,figFlat,VIBE} from './core.js';
import {Q} from './quality.js';import {CLK} from './daytime.js';import {on} from './signals.js';/* (2026-12-24, the owner: "overhaul ... the characters") the light version on phones; the hour, the snow and the fireworks for her moods */

/* Miko's one true look (the appearance editor is gone): red fawn, white chest, socks, blaze and tail tip; bare, only her teal collar (2026-11-28:
   the navy sweater and the red tuque are still built, hidden: D.sweater, D.tuque) */
const LOOK={coat:0xa9683f,mark:0xf4efe8,collar:0x2bd9c9,outfit:0x29498a,hat:0xc8202c,nose:0x1a1210};
const coatMat=rimify(new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x0a0604}));/* the colour lives in each vertex: see paint() */
const markMat=rimify(new THREE.MeshLambertMaterial({color:LOOK.mark,emissive:0x1d1c26}));
const innerMat=new THREE.MeshLambertMaterial({color:0xc8927e,emissive:0x140604});/* the pale burr of a rose ear */
const mouthMat=new THREE.MeshLambertMaterial({color:0x2e1416,emissive:0x0a0304});
const outfitMat=rimify(new THREE.MeshLambertMaterial({color:LOOK.outfit,flatShading:true,side:THREE.DoubleSide}));/* two-sided: the knit's inside shows at the neck, never the dog through it */
const collarMat=new THREE.MeshLambertMaterial({color:LOOK.collar,flatShading:true}),collarLed=new THREE.MeshBasicMaterial({color:new THREE.Color(LOOK.collar).multiplyScalar(2.4)});
const hatMat=rimify(new THREE.MeshLambertMaterial({color:LOOK.hat,flatShading:true})),pomMat=new THREE.MeshLambertMaterial({color:0xf4f0e8,flatShading:true});
const noseMat=new THREE.MeshPhongMaterial({color:LOOK.nose,shininess:60,specular:0x555555}),eyeMat=new THREE.MeshPhongMaterial({color:0x1c0d07,shininess:90,specular:0x666666});
const pinkMat=new THREE.MeshLambertMaterial({color:0xd98f98,emissive:0x2a0a10}),whiteMat=new THREE.MeshBasicMaterial({color:0xffffff});

// ------------------------------------------------------------ geometry kit: splined key sections → lofted rings → one mesh
const V=THREE.Vector3,smt=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},spow=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
const cr=(a,b,c,d,t)=>0.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
/* Catmull-Rom through rows of numbers, n steps a span; each row gets its fractional key index appended */
function spline(K,n){const o=[];for(let i=0;i<K.length-1;i++){const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)];for(let s=0;s<n;s++)o.push(b.map((_,j)=>cr(a[j],b[j],c[j],d[j],s/n)).concat(i+s/n));}o.push(K[K.length-1].concat(K.length-1));return o;}
/* a point round a section: φ from the top (0) through +x (π/2) to the bottom (π); superellipse halves (n>2 squarer, <2 keeled) */
function sec(ph,D,Vv,W,nT,nB){const c=Math.cos(ph),s=Math.sin(ph),e=2/(c>=0?nT:nB);return [c>=0?D*Math.pow(c,e):-Vv*Math.pow(-c,e),W*spow(s,e)];}
/* the angles round a ring: a top arc (half-width mT), a bottom arc (mB), coat between; region per interval (0 coat, 1 top, 2 bottom).
   The arcs move per ring with fixed sample counts, so a marking's edge is a smooth line, not a staircase */
function ringPhi(mT,mB,nT,nC,nB){const P=[],G=[],sg=(a,b,n,g)=>{for(let i=0;i<n;i++){P.push(a+(b-a)*i/n);G.push(g);}};
  sg(0,mT,nT/2,1);sg(mT,PI-mB,nC/2,0);sg(PI-mB,PI+mB,nB,2);sg(PI+mB,TAU-mT,nC/2,0);sg(TAU-mT,TAU,nT/2,1);return {P,G};}
/* rings (equal length, each {p:[V3], w:[[bone,weight]], g:[region per interval]}) → geometry with smooth normals, split into region parts
   sharing every vertex (so the coat and a marking meet without a seam) */
function loft(rings,capA,capB,skin){
  const N=rings[0].p.length,pos=[],si=[],sw=[];
  const put=(v,w)=>{pos.push(v.x,v.y,v.z);if(skin)for(let k=0;k<4;k++){const e=w&&w[k];si.push(e?e[0]:0);sw.push(e?e[1]:0);}};
  for(const r of rings)for(const v of r.p)put(v,r.w);
  const A=capA?(put(capA.p,capA.w||rings[0].w),pos.length/3-1):-1,B=capB?(put(capB.p,capB.w||rings[rings.length-1].w),pos.length/3-1):-1;
  const I={},tri=(g,a,b,c)=>(I[g]||(I[g]=[])).push(a,b,c),L=(rings.length-1)*N;
  for(let j=0;j<rings.length-1;j++){const G=rings[j].g;for(let k=0;k<N;k++){const k1=(k+1)%N,a=j*N+k,b=j*N+k1;tri(G?G[k]:0,a,a+N,b);tri(G?G[k]:0,b,a+N,b+N);}}
  if(A>=0)for(let k=0;k<N;k++)tri(rings[0].g?rings[0].g[k]:0,A,k,(k+1)%N);
  if(B>=0)for(let k=0;k<N;k++)tri(rings[rings.length-1].g?rings[rings.length-1].g[k]:0,L+k,B,L+(k+1)%N);
  // outward winding: test a face on the middle ring against the ring's centre
  const j=rings.length>>1,r=rings[j].p,c=new V();r.forEach(p=>c.add(p));c.divideScalar(N);
  const a=r[0],b=r[1],d=rings[Math.min(rings.length-1,j+1)].p[0],n=new V().subVectors(d,a).cross(new V().subVectors(b,a));
  if(n.dot(new V().subVectors(a,c))<0)for(const g in I){const x=I[g];for(let i=0;i<x.length;i+=3){const t=x[i+1];x[i+1]=x[i+2];x[i+2]=t;}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  if(skin){geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));}
  geo.setIndex([].concat(...Object.values(I)));geo.computeVertexNormals();weld(geo);
  const parts={};for(const g in I){const h=new THREE.BufferGeometry();for(const k in geo.attributes)h.setAttribute(k,geo.attributes[k]);h.setIndex(I[g]);parts[g]=h;}
  return {geo,parts};}
/* coincident vertices (poles, collapsed marking arcs) share one normal: no creases where the loft meets itself */
function weld(g){const p=g.attributes.position,n=g.attributes.normal,m=new Map();
  for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*2e4)+'|'+Math.round(p.getY(i)*2e4)+'|'+Math.round(p.getZ(i)*2e4);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(i);}
  for(const l of m.values())if(l.length>1){let x=0,y=0,z=0;for(const i of l){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i);}const h=Math.hypot(x,y,z)||1;for(const i of l)n.setXYZ(i,x/h,y/h,z/h);}}
/* red fawn, never one flat plastic: darker along the topline (and wherever `dk` says: muzzle, ear tips), paler toward the belly,
   a little low-frequency mottle. Rest-pose normals decide what is "top" */
const C0=new THREE.Color(LOOK.coat),C1=new THREE.Color(0x7a4426),C2=new THREE.Color(0xd8b08c),_c=new THREE.Color();
function paint(lr,dk,base=0){const g=lr.geo||lr,P=g.attributes.position,N=g.attributes.normal,a=new Float32Array(P.count*3),p=new V(),n=new V();
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i);n.fromBufferAttribute(N,i);
    const d=clamp(base+0.5*smt(0.3,0.95,n.y)+(dk?dk(p,n):0),0,0.9),l=0.5*smt(-0.25,-0.9,n.y),m=1+0.035*(Math.sin(p.x*61+p.y*37)*Math.sin(p.z*53-p.y*29)+0.6*Math.sin((p.x+p.z)*23+p.y*17));
    _c.copy(C0).lerp(C1,d).lerp(C2,l).multiplyScalar(m);a[i*3]=_c.r;a[i*3+1]=_c.g;a[i*3+2]=_c.b;}
  const at=new THREE.BufferAttribute(a,3);g.setAttribute('color',at);if(lr.parts)for(const k in lr.parts)lr.parts[k].setAttribute('color',at);return lr;}
const wts=(...w)=>{const o=[];w.forEach((v,i)=>{if(v>0.001)o.push([i,v]);});const s=o.reduce((a,e)=>a+e[1],0);o.forEach(e=>e[1]/=s);return o;};
function mk(geo,m,parent,p,r,s){const o=new THREE.Mesh(geo,m);if(p)o.position.set(...p);if(r)o.rotation.set(...r);if(s)o.scale.set(...s);parent.add(o);return o;}
const SKINNED=[];function skinned(geo,m,parent,bones){const o=new THREE.SkinnedMesh(geo,m);o.frustumCulled=false;o.userData.bones=bones;parent.add(o);SKINNED.push(o);return o;}

// ------------------------------------------------------------ the body: profile keys in the body's rest frame (body origin 0.345 m up)
/* [zTop,yTop, zBottom,yBottom, halfWidth, centre (0 top..1 bottom), nTop,nBottom, chest-white half-angle, weights rear,front,neck,head] */
const NP=[0.14,0.05],NA=0.72,ND=[Math.sin(NA),Math.cos(NA)],NE=[-Math.cos(NA),Math.sin(NA)];/* the neck's rest axis from its base pivot */
const nk=(s,Dn,Vn,W,mB,...w)=>{const z=NP[0]+s*ND[0],y=NP[1]+s*ND[1];return [z+Dn*NE[0],y+Dn*NE[1],z-Vn*NE[0],y-Vn*NE[1],W,Dn/(Dn+Vn),2.2,2.0,mB,...w];};
const BODY=[
  [-0.236,0.050,-0.236,0.020,0.012,0.5,2.2,2.0,0,1,0,0,0],
  [-0.229,0.059,-0.229,-0.012,0.033,0.45,2.4,2.0,0,1,0,0,0],
  [-0.213,0.069,-0.211,-0.034,0.049,0.45,2.5,2.1,0,1,0,0,0],    // buttocks
  [-0.185,0.079,-0.181,-0.044,0.054,0.45,2.6,2.1,0,1,0,0,0],    // over the hips
  [-0.150,0.088,-0.144,-0.043,0.049,0.42,2.6,2.0,0,1,0,0,0],    // croup
  [-0.110,0.093,-0.106,-0.040,0.039,0.40,2.6,2.0,0.25,0.8,0.2,0,0],// the roach: loin arched highest, belly tucked right up
  [-0.070,0.090,-0.064,-0.057,0.041,0.38,2.6,1.9,0.42,0.45,0.55,0,0],
  [-0.030,0.086,-0.026,-0.098,0.051,0.36,2.6,1.8,0.58,0.12,0.88,0,0],
  [0.020,0.083,0.022,-0.128,0.056,0.35,2.6,1.7,0.52,0,1,0,0],      // deep, narrow ribcage
  [0.068,0.086,0.070,-0.135,0.058,0.35,2.6,1.7,0.62,0,1,0,0],      // the keel, down to the elbows
  [0.100,0.089,0.118,-0.121,0.056,0.36,2.5,1.8,0.76,0,1,0,0],
  [0.120,0.094,0.163,-0.085,0.051,0.40,2.4,1.9,0.88,0,1,0,0],      // forechest
  [0.134,0.101,0.192,-0.030,0.044,0.45,2.3,2.0,0.98,0,0.85,0.15,0],// prosternum
  [0.145,0.109,0.205,0.030,0.037,0.48,2.2,2.0,0.92,0,0.55,0.45,0],
  nk(0.06,0.033,0.030,0.031,0.85,0,0.15,0.85,0),                    // the long arched neck
  nk(0.10,0.027,0.025,0.026,0.85,0,0,1,0),
  nk(0.14,0.025,0.024,0.023,0.65,0,0,0.5,0.5),
  nk(0.17,0.021,0.019,0.020,0.45,0,0,0,1),
  nk(0.19,0.011,0.009,0.011,0.2,0,0,0,1)];
function bodyRing(r,off=0,ph){const T=new V(0,r[1],r[0]),B=new V(0,r[3],r[2]),u=new V().subVectors(T,B),h=u.length();u.divideScalar(h);
  const c=T.clone().lerp(B,r[5]),D=h*r[5]+off,Vv=h*(1-r[5])+off,W=r[4]+off;
  return ph.map(f=>{const [a,b]=sec(f,D,Vv,W,r[6],r[7]);return new V(b,c.y+u.y*a,c.z+u.z*a);});}
const bodyW=r=>wts(clamp(r[9],0,1),clamp(r[10],0,1),clamp(r[11],0,1),clamp(r[12],0,1));
// ------------------------------------------------------------ the head (head-local: level, z forward; origin at the top of the neck)
/* [z, top, bottom, halfWidth, centre, nTop, nBottom, blaze half-angle, mouth half-angle] */
const HEAD=[
  [-0.060,0.024,0.004,0.010,0.5,2.2,2.0,0,0],
  [-0.052,0.036,-0.009,0.024,0.5,2.3,2.0,0,0],
  [-0.038,0.0435,-0.018,0.031,0.48,2.4,2.0,0,0],  // occiput
  [-0.016,0.0475,-0.023,0.0355,0.45,2.5,2.0,0,0], // flat skull, widest over the cheeks
  [0.008,0.048,-0.023,0.0345,0.45,2.5,2.0,0.10,0],
  [0.030,0.0448,-0.020,0.0295,0.45,2.4,2.0,0.2,0],  // eyes
  [0.046,0.0318,-0.017,0.0232,0.47,2.4,2.1,0.34,0.3],// a gentle stop
  [0.062,0.0288,-0.0155,0.0190,0.5,2.5,2.1,0.48,0.42],
  [0.080,0.0256,-0.0140,0.0160,0.5,2.6,2.1,0.62,0.45],// the long fine muzzle, almost parallel to the skull
  [0.098,0.0222,-0.0124,0.0140,0.5,2.7,2.1,0.9,0.45],
  [0.110,0.0192,-0.0112,0.0126,0.5,2.8,2.1,1.25,0.2],
  [0.117,0.0140,-0.0078,0.0094,0.5,2.5,2.0,1.5,0]];
const JAW=[/* jaw-local (hinge at the cheek): [z, top, bottom, halfWidth] */
  [-0.006,0.002,-0.010,0.012],[0.004,0.004,-0.0145,0.0232],[0.030,0.003,-0.0135,0.0183],[0.058,0.0025,-0.0110,0.0138],[0.080,0.002,-0.0088,0.0110],[0.095,0.0015,-0.0066,0.0090],[0.102,0.0005,-0.0038,0.0052]];
const flatRing=(z,top,bot,W,f,nT,nB,ph)=>{const c=top+(bot-top)*f,D=(top-bot)*f,Vv=(top-bot)*(1-f);return ph.map(a=>{const [y,x]=sec(a,D,Vv,W,nT,nB);return new V(x,c+y,z);});};
// ------------------------------------------------------------ limbs: rigid lofted bones with ball ends (a joint never shows a seam as it bends)
/* rows down the bone's local -y: [y, halfWidth, front depth, back depth, fore-aft offset]; rings below `split` are the white sock */
function limb(K,split=-9,inf=0,sc=1,sw=null){const R=spline(K.map(r=>[r[0],r[1]*sc,r[2]*sc,r[3]*sc,r[4]]),2),ph=ringPhi(0,0,0,20,0).P,rings=[];
  const ring=(y,rx,rf,rb,oz,k)=>({p:ph.map(f=>{const [a,b]=sec(f,rf*k+inf,rb*k+inf,rx*k+inf,2.3,2.3);return new V(b,y,oz+a);}),g:ph.map(()=>y<split?1:0),w:sw&&sw(y)});
  const f=R[0],l=R[R.length-1],rt=(f[2]+f[3])*0.42,rbm=(l[2]+l[3])*0.42;
  for(const al of [1.15,0.8,0.42])rings.push(ring(f[0]+rt*Math.sin(al),f[1],f[2],f[3],f[4],Math.cos(al)));
  for(const r of R)rings.push(ring(r[0],r[1],r[2],r[3],r[4],1));
  for(const al of [0.42,0.8,1.15])rings.push(ring(l[0]-rbm*Math.sin(al),l[1],l[2],l[3],l[4],Math.cos(al)));
  return paint(loft(rings,{p:new V(0,f[0]+rt+inf,f[4]),w:sw&&sw(9)},{p:new V(0,l[0]-rbm-inf,l[4]),w:sw&&sw(-9)},!!sw)).parts;}
/* a knuckled hare foot: pivot at the fetlock, sole on the ground, four arched toes with grooves between */
function pawGeo(k){const K=[[-0.0075,-0.002,-0.009,0.004],[-0.005,0.002,-0.0105,0.0064],[0,0.0042,-0.011,0.0077],[0.006,0.0016,-0.011,0.0087],[0.011,-0.0004,-0.011,0.0089],[0.016,-0.0019,-0.0108,0.0084],[0.020,-0.0044,-0.0102,0.0066],[0.0228,-0.0072,-0.0098,0.0036]];
  const R=spline(K,2),ph=ringPhi(0,0,0,20,0).P,rings=R.map(r=>{const z=r[0],c=(r[1]+r[2])/2,h=(r[1]-r[2])/2,toe=smt(0.002,0.008,z)*(1-smt(0.019,0.023,z));
    return {p:ph.map(f=>{let [y,x]=sec(f,h,h,r[3],2.6,3.2);y+=c;if(y>c){let gr=0;for(const xi of [-0.0045,0,0.0045])gr+=Math.exp(-(((x-xi)/0.0011)**2));y-=0.0013*toe*gr*Math.min(1,(y-c)/h*2);}return new V(x*k,y*k,z*k);})};});
  const f=R[0],l=R[R.length-1];return loft(rings,{p:new V(0,(f[1]+f[2])/2*k,(f[0]-0.0015)*k)},{p:new V(0,(l[1]+l[2])/2*k,(l[0]+0.0012)*k)}).geo;}
/* a rose ear: a soft leaf whose outer flap folds back over it so the paler burr shows */
function earGeo(s){const NU=10,NV=10,L=0.05,out=[],inn=[];
  const pt=(u,v)=>{const hw=0.0155*Math.pow(Math.sin(PI*(0.2+0.72*u)),0.6)+0.0015,fa=1.25*smt(0,0.3,u)*(1-0.3*u);let x=v*hw,z=0.0035*(1-v*v)*(1-0.4*u)-0.006*u*u;const y=u*L;
    if(v>0.2){const d=(v-0.2)*hw;x=0.2*hw+d*Math.cos(fa);z+=d*Math.sin(fa);}return new V(s*x,y,z);};
  const G=[];for(let i=0;i<=NU;i++){const row=[];for(let j=0;j<=NV;j++)row.push(pt(i/NU,-1+2*j/NV));G.push(row);}
  const build=(off,flip)=>{const pos=[],idx=[];G.forEach(r=>r.forEach(p=>pos.push(p.x,p.y,p.z)));
    for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j,b=a+1,c=a+NV+1,d=c+1;if(flip)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++)P.setXYZ(i,P.getX(i)+N.getX(i)*off,P.getY(i)+N.getY(i)*off,P.getZ(i)+N.getZ(i)*off);return g;};
  const g0=build(0,false);g0.computeBoundingBox();const nz=g0.attributes.normal.getZ(Math.floor(NV/2));/* the outer (coat) side faces +z at the base */
  const A=build(0,nz<0),B=build(0.0011,nz>=0);return {outer:A,inner:B};}

// ------------------------------------------------------------ build
let D=null;const R0={};
/* ============================================================================
   (2026-12-24, the owner: "overhaul ... the characters", "even update the iggy miko model") THE NEW MIKO: one continuous skin made in Blender
   (data/blender/miko_shape.py the anatomy, miko_build.py the mesh, colours and joints), in assets/props/miko.bin (miko_low.bin on phones).
   The rig below is untouched: same parts, names, sizes and pivots, so everything that moves her still does. What is new hangs off it: bones
   halfway between two joints (a knee bends round, it never pinches), lids, brows, lip corners, eyeballs and ears that show a mood.
   ?oldmiko=1 (or the file missing): today's Miko, all her old code still here, every new line behind `BIN`.
   ============================================================================ */
const MV=2;/* raise after every miko_build.py run, or the browser keeps the old file */
async function loadBin(){try{const r=await fetch('assets/props/'+(Q.low?'miko_low':'miko')+'.bin?v='+MV,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw new Error('HTTP '+r.status);
    const b=await r.arrayBuffer(),n=new DataView(b).getUint32(4,true);if(String.fromCharCode(...new Uint8Array(b,0,4))!=='MIKO')throw new Error('not her file');return {h:JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))),b,o:8+n};}
  catch(e){console.warn('[miko] her new model did not load, the old one it is:',e&&e.message||e);return null;}}
let BIN=/[?&]oldmiko=1/.test(location.search)?null:await loadBin();
const uWet={value:0};
/* the coat: one material for fawn and white. Each corner carries the fawn under it (aF), how far inside a white mark it is (aF.a) and how
   shut in it is (aG.x), so a mark's edge is a clean soft line between corners and the toes read; `color` holds the two already mixed, for
   the passes that only know that (the wet ground's reflection, Nuit claire's mask) */
function coatNew(){const m=rimify(new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x0a0604})),rb=m.onBeforeCompile,mc=new THREE.Color(LOOK.mark),me=new THREE.Color(0x1d1c26),g=c=>`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;m.name='coat';
  m.onBeforeCompile=(sh,r)=>{if(rb)rb.call(m,sh,r);sh.uniforms.uWet=uWet;sh.vertexShader='attribute vec4 aF;attribute vec4 aG;varying vec4 vF;varying float vG;\n'+sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvF=aF;vG=aG.x;');
    sh.fragmentShader='varying vec4 vF;varying float vG;uniform float uWet;\n'+sh.fragmentShader.replace('#include <color_fragment>',`{float mk=smoothstep(-0.0012,0.0012,(vF.a-0.5)*0.04),wk=1.0-0.34*uWet;diffuseColor.rgb*=mix(vF.rgb*vec3(wk,wk*0.97,wk*0.95),${g(mc)}*(1.0-0.2*uWet)*vG,mk);totalEmissiveRadiance=mix(totalEmissiveRadiance,${g(me)}*vG,mk);}`);};
  m.customProgramCacheKey=()=>'mikoCoat1';return m;}
function partGeo(p){const {b,o}=BIN,n=p.n,u8=(at,k)=>new Uint8Array(b.slice(o+at,o+at+n*k)),q=new Uint16Array(b,o+p.pos,n*4),P=new Float32Array(n*3),c=u8(p.col,4),C=new Uint8Array(n*3),g=new THREE.BufferGeometry(),A=(k,a,s,nm)=>g.setAttribute(k,new THREE.BufferAttribute(a,s,nm));
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=p.lo[k]+(p.hi[k]-p.lo[k])*q[i*4+k]/65535;C[i*3+k]=c[i*4+k];}
  A('position',P,3);A('normal',new Int8Array(b.slice(o+p.nor,o+p.nor+n*4)),4,true);A('color',C,3,true);if(p.fur!=null){A('aF',u8(p.fur,4),4,true);A('aG',u8(p.occ,4),4,true);}
  A('skinIndex',u8(p.ji,4),4);A('skinWeight',u8(p.jw,4),4,true);g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o+p.idx,o+p.idx+p.t*6)),1));g.computeBoundingSphere();return g;}
/* the bones between: worked out from the joints just before she is drawn (so whatever moved a joint last is in it), never in the tree */
const NW={on:false,mix:[],q0:new THREE.Quaternion(),E:null,rib:0,ear:[null,null],eye:[null,null]};
const _M=new THREE.Matrix4(),_M2=new THREE.Matrix4(),_Q=new THREE.Quaternion(),_Q2=new THREE.Quaternion(),_Q3=new THREE.Quaternion(),_E=new THREE.Euler(),_S1=new V(1,1,1),_O=new V();
/* the ears as she carries them: turned round their root (YXZ), and the tip bent on from there. Folded back (a rose ear), half up and out,
   the tip dropping, as in the owner's photo, pinned flat, one straight up */
const qe=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ')),mir=q=>new THREE.Quaternion(q.x,-q.y,-q.z,q.w);
const EARS={fold:[-0.266,1.08,-1.468,0.5],half:[-0.16,0.42,-1.08,-0.30],pin:[0.27,1.262,-1.763,0.75],up:[0.045,0.307,-0.307,0.9],drop:[0.10,-0.42,-1.42,-0.30]};
function skinNew(root){const h=BIN.h,B=h.bind,L=D.legs,T=D.tail,x=o=>o.rotation;
  const keep=[];const set=(o,v)=>{keep.push([o,o.rotation.x]);o.rotation.x=v;};/* the pose she was modelled in: standing, the jaw a little open */
  set(D.neck,B.neck);set(D.head,-B.neck);set(D.jaw,B.jaw);L.forEach(l=>{const q=l.hind?B.hind:B.front;[l.hip,l.knee,l.ank,l.paw].forEach((j,k)=>set(j,q[k]));});T.forEach((t,i)=>set(t,B.tail[i]));
  const real={front:D.front,rear:D.rear,neck:D.neck,head:D.head,jaw:D.jaw};L.forEach((l,i)=>{real['hip'+i]=l.hip;real['knee'+i]=l.knee;real['ank'+i]=l.ank;real['paw'+i]=l.paw;});T.forEach((t,i)=>real['tail'+i]=t);
  const bones=h.bones.map(n=>{if(real[n])return real[n];const b=new THREE.Bone();b.name=n;b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b;}),at=n=>bones[h.bones.indexOf(n)];
  root.updateMatrixWorld(true);
  const half=(n,o,f)=>NW.mix.push({b:at(n),p:o.parent,o,f,r:o.quaternion.clone(),nb:null});
  half('spine',D.rear,0.5);half('headH',D.head,0.5);half('jawH',D.jaw,0.5);L.forEach((l,i)=>{half('hipH'+i,l.hip,0.5);half('kneeH'+i,l.knee,0.5);half('ankH'+i,l.ank,0.5);half('pawH'+i,l.paw,0.5);});
  for(const [n,f] of [['neck1',1/3],['neck2',2/3]])NW.mix.push({b:at(n),p:D.front,o:D.neckBase,f,r:D.neck.quaternion.clone(),nb:D.neck});/* (the neck turns at its root by two joints in one) */
  const e=B.eye,E=NW.E={};for(const [s,sf] of [[-1,'n'],[1,'p']]){const i=s<0?0:1,yq=new THREE.Quaternion().setFromEuler(new THREE.Euler(-e[3],e[4],e[5],'YXZ')),up=new V(0,1,0).applyQuaternion(yq),fw=new V(0,0,1).applyQuaternion(yq);up.x*=s;fw.x*=s;
    const F=new THREE.Matrix4().makeBasis(new V().crossVectors(up,fw),up,fw);NW.eye[i]={U:at('lidU'+sf),W:at('lidD'+sf),ball:at('ball'+sf),brow:at('brow'+sf),lip:at('lip'+sf),F:F.clone().setPosition(e[0]*s,e[1],e[2]),c:new V(e[0]*s,e[1],e[2]),s,u:0,d:0,br:0,ba:0,ly:0,lz:0};
    const a=B.ear;NW.ear[i]={b:at('ear'+sf),t:at('tip'+sf),s,at:new V(a[0]*s,a[1],a[2]),tp:new V(0,B.tip,0),k:0,pin:0,up:0,pose:{},q:new THREE.Quaternion(),tq:0,x0:D.ears[i].rotation.x,z0:D.ears[i].rotation.z,fx:D.ears[i].userData.flap.rotation.x,fz:D.ears[i].userData.flap.rotation.z};for(const k in EARS){const v=EARS[k],q=qe(v[0],v[1],v[2]);NW.ear[i].pose[k]=s<0?mir(q):q;}
    {const q=qe(a[3],a[4],a[5]);NW.ear[i].q.copy(s<0?mir(q):q);}/* (as modelled) */}
  NW.ribs=at('ribs');NW.gx=NW.gy=0;between();
  const inv=bones.map(b=>b.matrixWorld.clone().invert()),sk=new THREE.Skeleton(bones,inv),up=sk.update;sk.update=function(){between();up.call(this);};NW.sk=sk;
  const M={coat:coatNew(),gloss:new THREE.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x121212})/* (only a breath of shine: under the flat's lamps more than this turned her eyes and nose to gold) */,glint:whiteMat,knit:outfitMat,strap:collarMat,led:collarLed};
  for(const p of h.parts){const o=new THREE.SkinnedMesh(partGeo(p),M[p.name]);o.name='miko-'+p.name;o.frustumCulled=false;(p.name==='knit'?D.sweater:root).add(o);o.updateMatrixWorld(true);o.bind(sk,new THREE.Matrix4());if(p.name==='strap'){D.collar=o;o.visible=false;}else if(p.name==='led'){D.collarLed=o;o.visible=false;}NW[p.name]=o;}
  /* points on her trunk, each on the bone that carries it, to set her down when she sits or lies (as the old rings were) */
  {const g=NW.coat.geometry,P=g.attributes.position,J=g.attributes.skinIndex,W=g.attributes.skinWeight,ok={},v=new V();['front','ribs'].forEach(n=>ok[h.bones.indexOf(n)]=D.front);ok[h.bones.indexOf('rear')]=D.rear;R0.under=[];const inF=D.front.matrixWorld.clone().invert(),inR=D.rear.matrixWorld.clone().invert(),all=[];
    for(let i=0;i<P.count;i++){let f=0,r=0;for(let k=0;k<4;k++){const b=ok[J.getComponent(i,k)],w=W.getComponent(i,k);if(b===D.front)f+=w;else if(b===D.rear)r+=w;}if(Math.max(f,r)<0.8)continue;v.fromBufferAttribute(P,i);all.push({b:f>r?D.front:D.rear,p:v.clone().applyMatrix4(f>r?inF:inR)});}
    const st=Math.max(1,Math.floor(all.length/260));for(let i=0;i<all.length;i+=st)R0.under.push(all[i]);}
  if(!NW.strap)D.collar=D.collarLed=new THREE.Object3D();/* (the phones' file has no collar or sweater in it) */
  /* what other files hang in her mouth (tools/held.js, homevibe.js) was placed for the old bite, 6 mm lower than this one */
  {const add=D.jaw.add;D.jaw.add=function(...o){for(const k of o)k.position.y+=0.006;return add.apply(this,o);};}
  for(const [o,v] of keep)o.rotation.x=v;root.updateMatrixWorld(true);NW.on=true;BIN.b=null;}
const ZAX=new V(0,0,1),XAX=new V(1,0,0);
function between(){for(const m of NW.mix){_Q.copy(m.o.quaternion);if(m.nb)_Q.multiply(m.nb.quaternion);_Q2.copy(m.r).slerp(_Q,m.f);m.b.matrixWorld.multiplyMatrices(m.p.matrixWorld,_M.compose(m.o.position,_Q2,_S1));}
  {const k=NW.rib;_M.makeScale(1+0.034*k,1+0.010*k,1);_M.elements[13]=-0.010*k*0.02;NW.ribs.matrixWorld.multiplyMatrices(D.front.matrixWorld,_M);}/* (the ribs open sideways as she breathes) */
  const H=D.head.matrixWorld;
  for(let i=0;i<2;i++){const e=NW.eye[i],R=NW.ear[i],ey=D.eyes[i],sh=clamp(1-(ey.scale.y/0.0085-0.12)/0.88,0,1);/* (a blink, a yawn, sleep: all still written on D.eyes' height, by whoever does) */
    const u=1-(1-Math.max(e.u,0))*(1-sh)+Math.min(e.u,0)*(1-sh),d=1-(1-e.d)*(1-sh);_M2.multiplyMatrices(H,e.F);
    e.U.matrixWorld.multiplyMatrices(_M2,_M.makeRotationX(0.94*u));e.W.matrixWorld.multiplyMatrices(_M2,_M.makeRotationX(-0.24*d));
    _E.set(-NW.gy,NW.gx,0,'YXZ');_M.makeRotationFromEuler(_E).setPosition(e.c);_M2.makeTranslation(-e.c.x,-e.c.y,-e.c.z);e.ball.matrixWorld.multiplyMatrices(H,_M).multiply(_M2);
    _M.makeTranslation(-e.s*0.0165,-0.0385,-0.0320);_M2.makeRotationZ(e.s*e.ba).multiply(_M);_M2.elements[12]+=e.s*0.0165;_M2.elements[13]+=0.0385+e.br;_M2.elements[14]+=0.0320;e.brow.matrixWorld.multiplyMatrices(H,_M2);
    e.lip.matrixWorld.multiplyMatrices(H,_M.makeTranslation(e.s*0.3*Math.abs(e.lz),e.ly,e.lz));
    /* the ear: its mood's pose, and on top whatever else touched it this frame (the head's shake, a tap from the phone, the wind of a run) */
    const g=D.ears[i],f=g.userData.flap;_E.set(g.rotation.x-R.x0+f.rotation.x-R.fx,0,g.rotation.z-R.z0+f.rotation.z-R.fz);_Q.setFromEuler(_E).multiply(R.q);R.b.matrixWorld.multiplyMatrices(H,_M.compose(R.at,_Q,_S1));
    _Q.setFromAxisAngle(XAX,R.tq);R.t.matrixWorld.multiplyMatrices(R.b.matrixWorld,_M.compose(R.tp,_Q,_S1));}}

/* MOODS: what is already happening to her, read and shown, never written back. One at a time, the strongest; each eases into the next.
   lids 0 open to 1 shut (under 0: wide), brows up (metres) and tipped (radians, + the inner ends up), lip corners up and back, each ear 0
   folded to 1 half up, `one` a single ear right up, pin flat back, the head's tilt, the body down on its legs, the tail tucked, the nose
   down, where she looks */
const FACE={calm:{u:0.29},happy:{u:0.34,d:1,b:0.0006,ly:0.0028,lz:-0.0030,e:0.30,pin:0.10},curious:{u:0,b:0.0020,e:0.55,one:1,tilt:0.17},sniffing:{u:0.34,d:0.2,b:-0.0004,e:0.35},alert:{u:-0.06,b:0.0014,e:1,ly:-0.0003},
  tired:{u:0.62,d:0.3,b:-0.0008,ba:0.12,e:0,nose:0.10},scared:{u:-0.24,b:0.0016,ba:0.42,ly:-0.0014,lz:-0.0022,pin:1,crouch:0.030,tuck:1,nose:0.16,gx:0.32},cold:{u:0.38,d:0.6,b:0.0002,ba:0.22,pin:0.65,crouch:0.014,tuck:0.8,nose:0.10,shiver:1},
  guilty:{u:0.42,b:0.0010,ba:0.40,ly:-0.0006,pin:0.85,crouch:0.010,tuck:0.6,nose:0.34,tilt:0.05,gy:0.30,gx:0.22}};
const FK=['u','d','b','ba','ly','lz','e','one','pin','tilt','crouch','tuck','nose','shiver','gx','gy'],FV={};for(const k of FK)FV[k]=0;
/* now: the mood; force: one held (tests); guilt(s), scare(s): asked for by another file, for so many seconds */
export const mikoMood={now:'calm',force:null,g:0,sc:0,al:0,cu:0,show:false,side:1,flick:4,fi:0,ft:0,gz:2,gx:0,gy:0,guilt(s=5){this.g=Math.max(this.g,s);},scare(s=4){this.sc=Math.max(this.sc,s);},v:FV};if(typeof window!=='undefined')window.__mikoMood=mikoMood;
if(BIN)on('event',e=>{const o=e&&e.sig;if(o&&o.id==='fireworks')mikoMood.show=!!o.on;});/* (the summer Saturdays' show over the bridge starts, ends: fireworks.js) */
const wintry=()=>S.weather==='snow'||VIBE.snow||VIBE.key==='snow'||VIBE.key==='snownight';
function moodOf(dog,dt,still){const m=mikoMood;if(m.force)return m.force;const night=CLK.h>=22||CLK.h<6;m.g=Math.max(0,m.g-dt);m.sc=Math.max(0,m.sc-dt);m.al=Math.max(0,m.al-dt);m.cu=Math.max(0,m.cu-dt);
  if(dog.barkT>0){m.al=3;if(S.indoor&&night)m.bk=true;}else if(m.bk){m.bk=false;m.g=5;m.al=0;}/* (a bark in the flat at night: she knows) */
  if(dog.hearT>0||dog.glance>0)m.cu=1.6;
  if((dog.wk)||dog.curl>0.5)return 'calm';if(dog.eatT>0)return 'happy';
  if(m.sc>0||(m.show&&!S.indoor)||(S.storm&&!S.indoor&&still))return 'scared';if(m.g>0)return 'guilty';if(dog.happyT>0)return 'happy';if(dog.sniff>0.3)return 'sniffing';if(m.al>0)return 'alert';if(m.cu>0)return 'curious';
  if(!S.indoor&&still&&dog.idleT>2.5&&(wintry()||S.raining)&&!(D.sweater&&D.sweater.visible))return 'cold';
  if(dog.lie>0.4||S.wowSleep||(still&&dog.idleT>14&&(night||dog.sit>0.5))||(still&&dog.pant>0.5))return 'tired';return 'calm';}
/* the glasses on her: actors.js builds one flat pair for all seven, and flat it went 13 mm into the bridge of her nose; each half is turned
   round the side of her head (wrapped, as a dog's goggles are), once when a pair is put on */
function fitGlasses(g){g.userData.fit=g.children[0];const w=0.60,x=0.0232,c=Math.cos(w),s=Math.sin(w);for(const o of g.children){const p=o.position,sd=Math.sign(p.x);if(!sd){o.scale.set(2.3,1.5,1);p.set(0,0.0035,0.0075);}
    else if(Math.abs(p.x)>0.025)p.set(sd*0.0300,p.y,-0.0425);else{const z=p.z;p.set(sd*(x+s*z),p.y,c*z);o.rotation.y=sd*w;}}}
/* lying down, the tail comes off her rump, falls to whatever she lies on and rests along it, curving round to her feet (it stood out in the air
   behind her, with her hips rolled over): each bone aimed in the world, then turned back into its own two angles */
const _tq=new THREE.Quaternion(),_td=new THREE.Vector3(),_tp=new THREE.Vector3();
function tailRest(dog,t,k){const gy=dog.pos.y+(dog.softY||0),tl=D.tail,y0=dog.yaw;D.rear.updateWorldMatrix(true,true);
  for(let i=0;i<8;i++){const s=tl[i],r=0.0092*(1-(i+1)*0.11)+0.0016;s.getWorldPosition(_tp);const dy=clamp((gy+r-_tp.y)/0.04,-0.86,0.3),h=y0+0.12+i*0.15+Math.sin(t*2-i*0.5)*0.035,c=Math.sqrt(1-dy*dy);
    _td.set(-Math.sin(h)*c,dy,-Math.cos(h)*c).applyQuaternion(s.parent.getWorldQuaternion(_tq).invert());
    s.rotation.x=lerp(s.rotation.x,Math.atan2(_td.y,-_td.z),k);s.rotation.y=lerp(s.rotation.y,Math.asin(clamp(-_td.x,-1,1)),k);s.updateMatrixWorld(true);}}
/* before the legs find the ground: what a mood does to the whole of her, laid over this frame only (OV) */
function moodBody(dog,dt,t,still,ws,OV){const gl=D.glasses;if(gl.children[0]!==gl.userData.fit&&gl.children.length)fitGlasses(gl);const m=mikoMood,w=moodOf(dog,dt,still);if(w!==m.now){m.now=w;if(w==='curious'){m.side=-m.side;}}const T=FACE[w];for(const k of FK)FV[k]=damp(FV[k],T[k]||0,k==='u'||k==='b'?9:k==='shiver'?3:6,dt);
  const k=(still?1:0.35)*(1-Z.fly)*(1-Z.eat),st=(1-ws)*k,add=(o,a,v)=>{o[a]+=v;OV.push(o,a,v);};if(FV.crouch>1e-4)add(D.body.position,'y',-FV.crouch*st);
  if(FV.nose>1e-3){const n=FV.nose*k*(1-clamp(dog.sniff||0,0,1))*(1-ws*0.6);add(D.neck.rotation,'x',n);add(D.head.rotation,'x',-n*0.55);}
  if(Math.abs(FV.tilt)>1e-3&&(dog.sniff||0)<0.2)add(D.head.rotation,'z',FV.tilt*m.side*(1-Z.eat));
  if(FV.shiver>0.01)add(D.body.position,'x',0.0011*Math.sin(t*52)*(0.55+0.45*Math.sin(t*2.7))*FV.shiver);
  if(FV.tuck>0.01)D.tail.forEach((s,i)=>{const v=(i===0?-0.62:i<3?-0.20:0.02)*FV.tuck*st;add(s.rotation,'x',v);s.rotation.y*=1-0.7*FV.tuck*st;});}
/* after everything: the face, the ears, the breath */
function moodFace(dog,dt,t,still){const m=mikoMood,lie=Math.max(dog.lie||0,dog.curl||0),pant=dog.pant>0.2;
  NW.rib=pant?Math.sin(t*9)*0.8:Math.sin(t*(lie>0.5?1.35:2.0))*(lie>0.5?1:0.75)*(still?1:0.5);
  /* the eyes wander a little, both together; an ear flicks now and then */
  m.gz-=dt;if(m.gz<0){m.gz=0.6+Math.random()*2.4;m.wx=(Math.random()-0.5)*0.24;m.wy=(Math.random()-0.5)*0.12;}m.gx=damp(m.gx,(m.wx||0)+FV.gx*m.side+clamp(dog.lookY||0,-1,1)*0.14,18,dt);m.gy=damp(m.gy,(m.wy||0)+FV.gy,18,dt);NW.gx=m.gx;NW.gy=m.gy;
  m.flick-=dt;if(m.flick<0){m.flick=3+Math.random()*7;m.fi=Math.random()<0.5?0:1;m.ft=0.32;}m.ft=Math.max(0,m.ft-dt);const fl=m.ft>0&&still?Math.sin(PI*(m.ft/0.32)):0;
  const smile=clamp(D.jaw.rotation.x/0.3,0,1)*(pant?1:0),down=smt(0.45,0.95,D.body.rotation.x+D.neck.rotation.x+D.head.rotation.x);/* (nose to the ground or in the bowl: her ears hang out to the sides, or they stood up like horns) */
  for(let i=0;i<2;i++){const e=NW.eye[i],R=NW.ear[i],g=D.ears[i],s=e.s,f=g.userData.flap;e.u=FV.u;e.d=FV.d;e.br=FV.b;e.ba=FV.ba;e.ly=FV.ly+0.0012*smile;e.lz=FV.lz-0.0020*smile;
    /* updateDog's own angles still say how far up (something caught her eye) or pinned (the gallop); the mood goes over them */
    const a0=clamp((g.rotation.x+1.25)/0.8,0,1),p0=clamp((-1.25-g.rotation.x)/0.45,0,1),lead=s===m.side?1:0,a=Math.max(a0,FV.e)*(1-lie*0.7)*(1-down),pin=Math.max(p0,FV.pin)*(1-down),up=FV.one*lead*(1-pin);
    R.k=damp(R.k,clamp(a+0.55*(i===m.fi?fl:0),0,1),14,dt);R.pin=damp(R.pin,pin,12,dt);R.up=damp(R.up,up,10,dt);R.dn=damp(R.dn||0,down,8,dt);
    R.q.copy(R.pose.fold).slerp(R.pose.half,R.k).slerp(R.pose.up,R.up).slerp(R.pose.pin,R.pin).slerp(R.pose.drop,R.dn);R.tq=lerp(lerp(lerp(lerp(EARS.fold[3],EARS.half[3],R.k),EARS.up[3],R.up),EARS.pin[3],R.pin),EARS.drop[3],R.dn)+0.5*ED.o[0]+(FV.shiver>0.05?0.05*FV.shiver*Math.sin(t*49+s):0);
    R.x0=g.rotation.x;R.z0=g.rotation.z;R.fx=f.userData.x;R.fz=f.userData.z;}}

const proxy=()=>({visible:true});/* actors.js's old customizer still sets these; Miko's look no longer listens */
/* rain in her coat (wow.js): the fawn goes a shade darker and the white a little grey while she's wet */
export function mikoWet(w){uWet.value=w;const k=1-0.34*w;coatMat.color.setRGB(k,k*0.97,k*0.95);markMat.color.set(LOOK.mark).multiplyScalar(1-0.2*w);}
export function buildMiko(Dref){D=Dref;
  const root=new THREE.Group();root.name='miko';scene.add(root);D.root=root;
  const body=new THREE.Group();body.position.y=0.345;root.add(body);D.body=body;
  const front=new THREE.Bone();body.add(front);D.front=front;
  const rear=new THREE.Bone();rear.position.set(0,0.03,-0.06);body.add(rear);D.rear=rear;/* the spine flexes over the loin */
  const neckBase=new THREE.Group();neckBase.position.set(0,NP[1],NP[0]);front.add(neckBase);D.neckBase=neckBase;
  const neck=new THREE.Bone();neck.rotation.x=NA;neckBase.add(neck);D.neck=neck;
  const head=new THREE.Bone();head.position.y=0.15;head.rotation.x=-NA;neck.add(head);D.head=head;
  // -- body + neck, one skinned loft
  let rows=[],bRings=[];const BB=[rear,front,neck,head];if(!BIN){rows=spline(BODY,4);const bph=ringPhi(0,0,0,30,10);/* (2026-12-06: finer, 4 rings a key and 40 round, so the tuck, the keel and the arm's crease read smooth) */
  bRings=rows.map(r=>{const ph=ringPhi(0,clamp(r[8],0,1.35),0,30,10);return {p:bodyRing(r,0,ph.P),w:bodyW(r),g:ph.G,k:r[13]};});
  const r0=rows[0],rl=rows[rows.length-1];
  const bl=loft(bRings,{p:new V(0,(r0[1]+r0[3])/2,r0[0]-0.004)},{p:new V(0,(rl[1]+rl[3])/2+0.004,(rl[0]+rl[2])/2+0.005)},true);
  paint(bl,(p,n)=>{const sd=smt(0.35,0.85,Math.abs(n.x));return sd*(0.1*Math.exp(-(((p.z-0.072)/0.02)**2))*smt(0.06,-0.03,p.y)+0.12*Math.exp(-(((p.z+0.112)/0.022)**2))*smt(0.03,-0.045,p.y));});/* the coat a shade deeper in the groove behind the arm and the flank's fold before the thigh: muscle under thin skin */
  skinned(bl.parts[0],coatMat,body,BB);if(bl.parts[2])skinned(bl.parts[2],markMat,body,BB);
  R0.bodyRings=bRings;}/* (2026-12-24, the owner: "overhaul ... the characters") every part drawn in this file stands behind BIN: with the new skin only its joint is made *//* (the knit wants the rings' angles again) */
  // -- the knit sweater: the same loft, a little proud of the coat, chest to loin, with ribbed cuffs
  {const sw=new THREE.Group();body.add(sw);const bph=BIN?null:ringPhi(0,0,0,30,10);const shell=(k0,k1,off)=>{const rr=rows.filter(r=>r[13]>=k0&&r[13]<=k1);return loft(rr.map(r=>({p:bodyRing(r,off,bph.P),w:bodyW(r)})),null,null,true).geo;};
    if(!BIN){skinned(shell(4.9,13.55,0.0042),outfitMat,sw,BB);skinned(shell(4.75,5.15,0.0085),outfitMat,sw,BB);skinned(shell(13.2,13.65,0.0078),outfitMat,sw,BB);}/* a snug roll-neck: the opening hugs the neck */D.sweater=sw;sw.visible=false;}
  // -- head
  if(!BIN){const H=spline(HEAD,3),rings=H.map(r=>{const ph=ringPhi(clamp(r[7],0,1.6),clamp(r[8],0,1.2),8,24,8);return {p:flatRing(r[0],r[1],r[2],r[3],r[4],r[5],r[6],ph.P),g:ph.G};});
    const f=H[0],l=H[H.length-1],hl=loft(rings,{p:new V(0,(f[1]+f[2])/2,f[0]-0.003)},{p:new V(0,(l[1]+l[2])/2+0.001,l[0]+0.0035)});
    paint(hl,p=>0.42*smt(0.04,0.11,p.z)-0.12*smt(-0.02,-0.05,p.z));mk(hl.parts[0],coatMat,head);if(hl.parts[1])mk(hl.parts[1],markMat,head);if(hl.parts[2])mk(hl.parts[2],mouthMat,head);}
  D.nose=BIN?new THREE.Object3D():mk(new THREE.SphereGeometry(1,20,14),noseMat,head,[0,0.0112,0.1175],[0.35,0,0],[0.0105,0.0082,0.0075]);if(BIN){D.nose.position.set(0,0.0112,0.1175);head.add(D.nose);}
  {const eg=BIN?null:new THREE.SphereGeometry(1,20,14);D.eyes=[-1,1].map(s=>{if(BIN){const o=new THREE.Object3D();o.position.set(s*0.0225,0.0318,0.0315);o.scale.set(0.0092,0.0085,0.0062);head.add(o);return o;}/* (their height still says how open: a blink, a yawn, sleep; the new lids read it) */const e=mk(eg,eyeMat,head,[s*0.0225,0.0318,0.0315],[0.15,s*0.6,0],[0.0092,0.0085,0.0062]);
    mk(SPH,whiteMat,e,[s*0.3,0.42,0.72],null,[0.24,0.24,0.24]);return e;});}/* big, dark, set at the stop, with a catch-light */
  const jaw=new THREE.Group();jaw.position.set(0,-0.0118,0.004);head.add(jaw);D.jaw=jaw;
  if(!BIN){const J=spline(JAW,3),rings=J.map(r=>{const ph=ringPhi(0.7,0.95,8,24,8);return {p:flatRing(r[0],r[1],r[2],r[3],0.35,2.2,2.0,ph.P),g:ph.G};});
    const f=J[0],l=J[J.length-1],jl=loft(rings,{p:new V(0,(f[1]+f[2])/2,f[0]-0.003)},{p:new V(0,(l[1]+l[2])/2,l[0]+0.003)});
    paint(jl,p=>0.3*smt(0.03,0.09,p.z),0.1);mk(jl.parts[0],coatMat,jaw);mk(jl.parts[1],mouthMat,jaw);mk(jl.parts[2],markMat,jaw);}/* white chin and throat, the lip line dark */
  {const T=BIN?[[0.004,0.0062,0.0022,0.0060],[0.020,0.0070,0.0034,0.0086],[0.044,0.0088,0.0052,0.0094],[0.066,0.0112,0.0078,0.0092],[0.080,0.0116,0.0084,0.0092],[0.090,0.0080,0.0056,0.0088],[0.097,0.0008,-0.0014,0.0074],[0.100,-0.0060,-0.0076,0.0046]]:[[0,0.0005,-0.0012,0.0062],[0.02,0.0008,-0.0012,0.0078],[0.045,0.0006,-0.0012,0.0082],[0.062,-0.0004,-0.0016,0.0068]];/* a long pink tongue, for panting and lapping */
    const R=spline(T,2),ph=ringPhi(0,0,0,12,0).P,rings=R.map(r=>({p:flatRing(r[0],r[1],r[2],r[3],0.5,2.5,2.5,ph).map(p=>{if(!BIN)p.y-=r[0]*r[0]*1.2;else p.y-=0.0012*Math.exp(-((p.x/0.002)**2));return p;})}));
    D.tongue=mk(loft(rings,{p:BIN?new V(0,0.004,0.002):new V(0,0,-0.003)},{p:BIN?new V(0,-0.0090,0.1002):new V(0,-0.006,0.066)}).geo,pinkMat,jaw,[0,0.003,0.012]);D.tongue.visible=false;}
  D.jawCoat=proxy();
  // -- rose ears
  D.ears=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*0.024,0.039,-0.024);head.add(g);const f=new THREE.Group();f.rotation.set(-0.83,0,-0.78*s);g.add(f);/* the flap's own set, so updateDog's rest angles lay it back along the neck */
    if(!BIN){const e=earGeo(s);paint(e.outer,p=>0.25+0.45*smt(0.015,0.05,p.y));mk(e.outer,coatMat,f);mk(e.inner,innerMat,f);}g.userData.s=s;g.userData.flap=f;g.rotation.set(-1.25,0,s*0.55);return g;});
  // -- collar: a strap fitted round the neck's own section
  if(BIN)D.collarL=proxy();else{const rr=rows.filter(r=>Math.abs(r[13]-14.67)<0.2)[0]||rows.find(r=>r[13]>=14.6);root.updateMatrixWorld(true);
    const ring=(off)=>bodyRing(rr,off,ringPhi(0,0,0,24,0).P).map(p=>neck.worldToLocal(body.localToWorld(p)));
    D.collar=mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring(0.0035),true),36,0.0042,6,true),collarMat,neck);
    const led=mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring(0.0072),true),36,0.0016,4,true),collarLed,neck);D.collarL=proxy();D.collarLed=led;D.collar.visible=false;led.visible=false;}/* (2026-12-05, the owner: no collar; the meshes stay so the old customize code still finds them) */
  // headphones (Miko's radio): band over the head, two padded cups — drawn in the world's ink, not as part of the white figure
  {const hp=new THREE.Group();hp.position.set(0,0.012,-0.006);head.add(hp);D.phones=hp;const band=new THREE.MeshLambertMaterial({color:0x17171c}),pad=new THREE.MeshLambertMaterial({color:0x26262e}),acc=new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,0.7,0.25)});
    const arc=new THREE.Mesh(new THREE.TorusGeometry(0.056,0.0055,5,18,PI),band);arc.rotation.y=PI/2;arc.position.y=0.004;hp.add(arc);
    for(const s of [-1,1]){const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.014,12).rotateZ(PI/2),pad);cup.position.set(s*0.052,0,0);hp.add(cup);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(0.014,0.0025,4,14).rotateY(PI/2),acc);ring.position.set(s*0.06,0,0);hp.add(ring);}
    hp.traverse(o=>o.userData.noFig=true);hp.visible=false;}
  // tuque (Québec winter hat), sitting back between the ears
  {const hat=new THREE.Group();hat.position.set(0,0.049,-0.012);hat.rotation.x=-0.12;head.add(hat);mk(new THREE.CylinderGeometry(0.035,0.039,0.018,12),hatMat,hat);
    mk(new THREE.ConeGeometry(0.033,0.058,12),hatMat,hat,[0,BIN?0.0305:0.037,-0.004],[BIN?-0.16:-0.25,0,0]);mk(SPH,pomMat,hat,[0,BIN?0.061:0.066,BIN?-0.010:-0.014],null,[0.014,0.014,0.014]);D.tuque=hat;hat.visible=false;}
  D.hat=proxy();D.beret=proxy();D.outfits={};
  // -- legs: shoulder/hip → elbow/stifle → carpus/hock → paw
  const FRONT={a:0.12,b:0.17,c:0.04,
    up:[[0.012,0.0125,0.0125,0.0125,0],[0.0,0.0145,0.0165,0.0175,0],[-0.025,0.0148,0.018,0.021,-0.002],[-0.06,0.0134,0.015,0.018,-0.003],[-0.095,0.0117,0.0118,0.0155,-0.003],[-0.12,0.0097,0.0095,0.0125,-0.002]],
    lo:[[0.004,0.009,0.0088,0.0138,-0.0028],[-0.025,0.0106,0.0128,0.0112,0.001],[-0.07,0.0088,0.0098,0.0088,0],[-0.11,0.0076,0.0078,0.0076,0],[-0.15,0.0072,0.0074,0.0074,0],[-0.17,0.0079,0.0081,0.0079,0]],
    pa:[[0.002,0.0068,0.0066,0.0072,0],[-0.02,0.0062,0.006,0.0062,0],[-0.04,0.0068,0.0068,0.007,0.001]],sock:-0.105};
  const HIND={a:0.13,b:0.165,c:0.08,
    up:[[0.012,0.0136,0.022,0.026,-0.002],[-0.004,0.0148,0.028,0.036,-0.004],[-0.035,0.0158,0.033,0.05,-0.01],[-0.07,0.0148,0.026,0.039,-0.01],[-0.105,0.0142,0.0165,0.021,-0.004],[-0.13,0.0118,0.0125,0.0125,0]],/* quads in front, hamstrings fanning out behind */
    lo:[[0.004,0.0092,0.0095,0.0095,0],[-0.025,0.0118,0.0105,0.018,-0.004],[-0.065,0.011,0.0095,0.015,-0.003],[-0.11,0.0082,0.0075,0.0085,-0.001],[-0.15,0.0072,0.0068,0.0085,-0.001],[-0.165,0.0075,0.007,0.0098,-0.002]],
    pa:[[0.003,0.0068,0.0062,0.011,-0.0032],[-0.03,0.0062,0.006,0.0068,0],[-0.065,0.006,0.006,0.0062,0],[-0.08,0.0068,0.0068,0.0068,0.001]],sock:-9};
  /* shoulder and haunch: the top of the upper limb stays with the body, the rest follows the joint, so it reads as muscle, not a tube */
  const swF=y=>{const w=smt(-0.04,0.016,y);return wts(w,1-w);},swH=y=>{const w=smt(-0.06,0.014,y);return wts(w,1-w);};
  const G={},pawF=BIN?null:pawGeo(1.15),pawH=BIN?null:pawGeo(1.1);if(!BIN)for(const [k,S] of [['f',FRONT],['h',HIND]])G[k]={up:limb(S.up,-9,0,1.08,k==='f'?swF:swH),lo:limb(S.lo,S.sock,0,1.22),pa:limb(S.pa,-9,0,1.25)};/* slender, not spindly */
  const sleeve=BIN?null:limb(FRONT.up.slice(0,4),-9,0.004,1.08,swF);D.sleeves=[];
  function leg(parent,x,y,z,hind){const S=hind?HIND:FRONT,g=G[hind?'h':'f'];
    const hip=new THREE.Group();hip.position.set(x,y,z);parent.add(hip);if(!BIN)skinned(g.up[0],coatMat,hip,[parent,hip]);
    if(!hind&&!BIN){const sv=skinned(sleeve[0],outfitMat,hip,[parent,hip]);sv.visible=false;D.sleeves.push(sv);}/* (2026-12-06, the owner: the blue under her armpit was this, the sweater's navy sleeve left showing when the sweater went) */
    const knee=new THREE.Group();knee.position.y=-S.a;hip.add(knee);if(!BIN)mk(g.lo[0],coatMat,knee);if(!BIN&&g.lo[1])mk(g.lo[1],markMat,knee);
    const ank=new THREE.Group();ank.position.y=-S.b;knee.add(ank);if(!BIN)mk(g.pa[0],markMat,ank);
    const paw=new THREE.Group();paw.position.y=-S.c;ank.add(paw);if(!BIN)mk(hind?pawH:pawF,markMat,paw);
    if(!BIN){const k=hind?1.1:1.15;for(const nx of [-0.0052,-0.0017,0.0017,0.0052])mk(SPH0,eyeMat,paw,[nx*k,-0.0086*k,0.0226*k],[0.45,0,0],[0.0011*k,0.0009*k,0.0021*k]);}/* a dark nail on each toe */
    if(!hind&&!BIN)mk(SPH,markMat,ank,[-Math.sign(x)*0.0058,-0.017,-0.0052],[0.3,0,0],[0.0021,0.0036,0.0023]);/* the dewclaw, inside, up the pastern */
    return {hip,knee,ank,paw,hind,up:0,lo:0,prevP:0,a:S.a,b:S.b,c:S.c,ph:0.0105*(hind?1.1:1.15),side:Math.sign(x),z0:hind?-0.218:0.084,q:[0,0,0,0]};}
  D.legs=[leg(front,0.026,-0.03,0.128,false),leg(front,-0.026,-0.03,0.128,false),leg(rear,0.026,-0.035,-0.112,true),leg(rear,-0.026,-0.035,-0.112,true)];
  // -- the radio and the glasses case, held between the front paws
  {const mkR=(parent,pos,rot,sc)=>{const g=new THREE.Group();g.position.set(...pos);g.rotation.set(...rot);g.scale.setScalar(sc);g.userData.sc=sc;parent.add(g);
      const shell=new THREE.MeshLambertMaterial({color:0xd8322a,emissive:0x3a0a08}),dark=new THREE.MeshLambertMaterial({color:0x16161b}),scr=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,0.72,0.28)});
      mk(BOX,shell,g,[0,0,0],null,[0.052,0.074,0.018]);mk(BOX,scr,g,[0,0.009,0.0095],null,[0.038,0.026,0.002]);mk(BOX,dark,g,[0,-0.022,0.0095],null,[0.04,0.012,0.002]);
      const ant=new THREE.Mesh(new THREE.CylinderGeometry(0.0018,0.0018,0.05,4),dark);ant.position.set(0.018,0.058,0);ant.rotation.z=-0.25;g.add(ant);mk(SPH,dark,g,[0.024,0.083,0],null,[0.004,0.004,0.004]);
      g.traverse(o=>o.userData.noFig=true);g.visible=false;return g;};
    D.radioMk=mkR;D.radioMouth=mkR(jaw,[0,-0.006,0.05],[1.35,0,0],0.62);
    D.radioHeld=mkR(D.legs[0].knee,[-0.026,-0.15,0.022],[0,0,0],1.8);/* gripped between the two front paws */
    const g=new THREE.Group();g.position.set(-0.026,-0.15,0.022);g.userData.sc=1.8;D.legs[0].knee.add(g);
    const leather=new THREE.MeshLambertMaterial({color:0x2a1c16,emissive:0x0a0604}),lining=new THREE.MeshLambertMaterial({color:0x7a2a3a,emissive:0x200a10}),brass=new THREE.MeshLambertMaterial({color:0xc8a040,emissive:0x302008});
    mk(BOX,leather,g,[0,-0.012,0],null,[0.066,0.02,0.03]);mk(BOX,lining,g,[0,-0.002,0],null,[0.06,0.002,0.025]);
    const lid=new THREE.Group();lid.position.set(0,0,-0.015);g.add(lid);mk(BOX,leather,lid,[0,0.008,0.015],null,[0.066,0.016,0.03]);mk(BOX,brass,lid,[0,0.006,0.031],null,[0.012,0.008,0.003]);D.caseLid=lid;
    g.traverse(o=>o.userData.noFig=true);g.visible=false;D.caseHeld=g;}
  {const g=new THREE.Group();g.position.set(0,0.0335,0.041);g.rotation.x=-0.06;head.add(g);D.glasses=g;g.userData.pop=0;g.userData.base=1.45;if(BIN){g.position.set(0,0.0338,0.0428);g.rotation.x=-0.2;g.userData.base=1.34;}}/* (2026-12-05, the owner: a better fit: on her eyes (±0.0225, y 0.032), back on the bridge, a little smaller; still big enough to read from the follow camera) */
  // -- the tail: one skinned whip over eight bones, long enough to reach the hock
  const tb=new THREE.Group();tb.position.set(0,0.02,-0.164);rear.add(tb);D.tail=[];{let par=tb;for(let i=0;i<8;i++){const g=new THREE.Bone();if(i>0)g.position.z=-0.04;par.add(g);D.tail.push(g);par=g;}}
  if(!BIN){const ph=ringPhi(0,0,0,12,0).P,rings=[],h=0.011;
    for(let d=-0.012;d<=0.3201;d+=0.01){const r=0.0088*(1-d/0.36)+0.0011+0.0018*smt(0.02,-0.012,d),k=Math.round(d/0.04),dl=d-0.04*k;let w;
      if(d<-h)w=[[0,1]];else if(Math.abs(dl)<h&&k<=7){const s=smt(-h,h,dl);w=wts(...Array.from({length:9},(_,i)=>i===k?1-s:i===k+1?s:0));}else w=[[clamp(Math.floor(d/0.04)+1,1,8),1]];
      rings.push({p:ph.map(f=>new V(Math.sin(f)*r,Math.cos(f)*r+tb.position.y,tb.position.z-d)),w,g:ph.map(()=>d>0.245?1:0)});}
    const l=rings[rings.length-1].p[0],tl=loft(rings,{p:new V(0,tb.position.y,tb.position.z+0.016)},{p:new V(0,tb.position.y,l.z-0.006)},true),TB=[rear,...D.tail];
    paint(tl);skinned(tl.parts[0],coatMat,rear,TB);skinned(tl.parts[1],markMat,rear,TB);}
  // -- bind every skinned part in this rest pose
  root.updateMatrixWorld(true);const skels=new Map();
  for(const m of SKINNED){const key=m.userData.bones;let sk=skels.get(key);if(!sk){sk=new THREE.Skeleton(key);skels.set(key,sk);}m.bind(sk);}
  // rest-pose underside samples, in their bone's frame, to set her down on the floor when she sits or lies
  R0.under=[];const inv=new THREE.Matrix4();bRings.forEach((r,j)=>{if(j%2||r.k>13)return;const bi=r.w.reduce((a,e)=>e[1]>a[1]?e:a)[0];inv.copy(BB[bi].matrixWorld).invert();
    r.p.forEach((p,i)=>{if(i%2)return;R0.under.push({b:BB[bi],p:body.localToWorld(p.clone()).applyMatrix4(inv)});});});
  // standing reference for updateDog's joint angles (sit, jump, fly, radio): its "stand" maps onto this rig's stand
  R0.std=D.legs.map(L=>solve(L,L.z0,L.ph,L.hind?-0.12:-0.28,0));
  if(BIN)skinNew(root);else if(!/[?&]mikosplit/.test(location.search))mergeMiko(root,[D.sweater,D.tuque,D.phones,D.radioMouth,D.radioHeld,D.caseHeld,D.glasses,D.tongue,...D.sleeves]);
  figFlat(root);/* (Nuit claire: her coat white all over at every hour, its shade never read as ink; the shiny nose and eyes always ink) */
  return root;}
/* her ~45 parts drawn as one skinned mesh per material (2026-11-30, 60 fps round 2): each rigid part becomes a bone of its own (so a scaled
   eye or a turned ear moves exactly as before), each skinned part keeps its weights; the parts stay in the tree as bones, out of every pass
   (layers off, noFig). Whatever toggles (sweater, hat, radio, tongue, glasses…) stays apart. ?mikosplit: the old parts */
function mergeMiko(root,keep){root.updateMatrixWorld(true);const skip=new Set();for(const k of keep)if(k)k.traverse(o=>skip.add(o));
  const by=new Map();root.traverse(o=>{if(!o.isMesh||skip.has(o)||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent)return;for(let p=o;p&&p!==root;p=p.parent)if(!p.visible)return;
    const k=o.material.id+'|'+(o.userData.noFig?1:0);let L=by.get(k);if(!L)by.set(k,L={m:o.material,nf:!!o.userData.noFig,list:[]});L.list.push(o);});
  const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),v=new V(),q=new THREE.Vector4();
  for(const {m,nf,list} of by.values()){if(list.length<2)continue;const bones=[],bi=new Map(),bone=b=>{let i=bi.get(b);if(i===undefined){i=bones.length;bi.set(b,i);bones.push(b);}return i;};
    let nv=0,ni=0;for(const o of list){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
    const col=!!m.vertexColors,P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=col?new Float32Array(nv*3):null,SI=new Uint16Array(nv*4),SW=new Float32Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let ov=0,oi=0;
    for(const o of list){const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ca=g.attributes.color,n=pa.count,sk=o.isSkinnedMesh;
      /* rest pose, in root space: a skinned part as bound (its bones at rest give identity), a rigid one as it hangs now */
      M.multiplyMatrices(inv,sk?o.bindMatrix:o.matrixWorld);NM.getNormalMatrix(M);const flip=M.determinant()<0;
      const map=sk?o.skeleton.bones.map(bone):null,own=sk?0:bone(o);
      for(let i=0;i<n;i++){const j=(ov+i)*3,w=(ov+i)*4;v.fromBufferAttribute(pa,i).applyMatrix4(M);P[j]=v.x;P[j+1]=v.y;P[j+2]=v.z;if(na){v.fromBufferAttribute(na,i).applyMatrix3(NM).normalize();N[j]=v.x;N[j+1]=v.y;N[j+2]=v.z;}
        if(col){if(ca){C[j]=ca.getX(i);C[j+1]=ca.getY(i);C[j+2]=ca.getZ(i);}else C[j]=C[j+1]=C[j+2]=1;}
        if(sk){q.fromBufferAttribute(g.attributes.skinIndex,i);SI[w]=map[q.x];SI[w+1]=map[q.y];SI[w+2]=map[q.z];SI[w+3]=map[q.w];q.fromBufferAttribute(g.attributes.skinWeight,i);SW[w]=q.x;SW[w+1]=q.y;SW[w+2]=q.z;SW[w+3]=q.w;}
        else{SI[w]=own;SW[w]=1;}}
      const X=g.index?g.index.array:null,cnt=X?X.length:n;for(let t=0;t<cnt;t+=3){const a0=(X?X[t]:t)+ov,a1=(X?X[t+1]:t+1)+ov,a2=(X?X[t+2]:t+2)+ov;I[oi+t]=a0;I[oi+t+1]=flip?a2:a1;I[oi+t+2]=flip?a1:a2;}oi+=cnt;ov+=n;}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));if(col)geo.setAttribute('color',new THREE.BufferAttribute(C,3));
    geo.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));geo.setIndex(new THREE.BufferAttribute(I,1));geo.computeBoundingSphere();
    const sm=new THREE.SkinnedMesh(geo,m);sm.frustumCulled=false;sm.name='miko-'+(m.name||m.type)+(nf?'-nf':'');if(nf)sm.userData.noFig=true;root.add(sm);sm.updateMatrixWorld(true);sm.bind(new THREE.Skeleton(bones));
    for(const o of list){o.layers.disableAll();o.userData.nf0=!!o.userData.noFig;o.userData.noFig=true;o.userData.merged=sm;}}}

// ------------------------------------------------------------ sagittal two-bone IK: a root-space paw pivot → joint angles in the leg's parent frame
const _m=new THREE.Matrix4(),_v=new V(),_w=new V(),_d=new V();
/* angle convention: a bone at angle θ points (z,y)=(-sinθ,-cosθ): 0 straight down, + swings it back */
const _eu=new THREE.Euler();
/* (2026-12-26, playing) a front paw put anywhere in reach, to the side too: [hip, knee, ankle, paw, the whole leg's swing sideways] */
export function reach(L,tx,ty,tz,thP,thPaw){const par=L.hip.parent;_m.copy(par.matrixWorld).invert().multiply(D.root.matrixWorld);_d.set(0,-1,0).transformDirection(_m);const phi=Math.atan2(-_d.z,-_d.y);
  _v.set(tx,ty,tz).applyMatrix4(_m).sub(L.hip.position);const sw=clamp(Math.atan2(_v.x,-_v.y),-1.1,1.1),p3=thP+phi,cz=_v.z+Math.sin(p3)*L.c,cy=-Math.hypot(_v.x,_v.y)+Math.cos(p3)*L.c,a=L.a,b=L.b,d=clamp(Math.hypot(cz,cy),Math.abs(a-b)+1e-3,(a+b)*0.9995);
  const t1=Math.atan2(-cz,-cy)+Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),t2=t1-PI+Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1));return [t1,t2-t1,p3-t2,thPaw+phi-p3,sw];}
function solve(L,tz,ty,thP,thPaw){const par=L.hip.parent;_m.copy(par.matrixWorld).invert().multiply(D.root.matrixWorld);
  _d.set(0,-1,0).transformDirection(_m);const phi=Math.atan2(-_d.z,-_d.y);_v.set(L.hip.position.x,ty,tz).applyMatrix4(_m);
  const p3=thP+phi,cz=_v.z+Math.sin(p3)*L.c-L.hip.position.z,cy=_v.y+Math.cos(p3)*L.c-L.hip.position.y,a=L.a,b=L.b;
  const d=clamp(Math.hypot(cz,cy),Math.abs(a-b)+1e-3,(a+b)*0.9995),tT=Math.atan2(-cz,-cy);
  const al=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),bend=PI-Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1));
  const t1=L.hind?tT-al:tT+al,t2=L.hind?t1+bend:t1-bend;/* elbows point back, stifles forward */
  return [t1,t2-t1,p3-t2,thPaw+phi-p3];}
/* gaits (phase from updateDog): per-leg offsets, duty, stride; paw lift, carpus/hock fold, stance push, neutral shift [front,hind] */
/* (2026-12-06: each duty is the stance's share of a stride whose length is the paw's sweep, so a planted paw never slides; the stride
   itself blends with the gaits and shortens below 0.5 m/s, so the cadence never drops to a crawl with the paws skating) */
const GA=[{off:[0.25,0.75,0,0.5],duty:0.61,stride:0.36,lift:[0.032,0.028],fold:[0.9,0.5],push:0.12,dz:[0,0.03],sl:0.22,spk:0.3},
  {off:[0,0.5,0.5,0],duty:0.44,stride:0.62,lift:[0.062,0.05],fold:[1.6,0.8],push:0.3,dz:[0.012,0.04],sl:0.27,spk:0.6},
  {off:[0.56,0.47,0,0.09],duty:0.22,stride:1.55,lift:[0.085,0.055],fold:[2.1,0.95],push:0.5,dz:[0.075,0.12],sl:0.34,spk:1}];
const UP0=[0,0,-0.34,-0.34],LO0=[0.05,0.05,0.72,0.72];
/* PLAYING (2026-12-26, the owner: "make the animations for actions like this or eating or drinking better and more advanced too"): her front paws on real
   things. strike(world point, o) sends the nearer paw (or the other one, when that one is still busy) down on it; o.sweep drags it across (a strum), o.leg
   picks the paw, o.v how hard. Between strikes each paw waits a little over where it last was; the head nods with the beat and looks at the paw */
const PLY={on:false,k:0,beat:0,look:0,w:[new V(),new V()],r:[new V(),new V()],u:[9,9],sw:[0,0],v:[1,1],set:[false,false]};export const mikoPlay=PLY;
export function playPaws(on,a,b){PLY.on=on;if(on){PLY.u[0]=PLY.u[1]=9;PLY.set[0]=PLY.set[1]=false;if(a){PLY.w[0].copy(a);PLY.set[0]=true;}if(b){PLY.w[1].copy(b);PLY.set[1]=true;}}}
export function strike(p,o={}){if(!PLY.on||!D.root)return;const q=D.root.worldToLocal(new V().copy(p));let i=o.leg;if(i===undefined){i=q.x>=0?0:1;if(PLY.u[i]<0.14&&Math.abs(q.x)<0.09)i=1-i;}PLY.w[i].copy(p);PLY.set[i]=true;PLY.u[i]=0;PLY.sw[i]=o.sweep||0;PLY.v[i]=o.v??1;PLY.beat=Math.min(1.3,PLY.beat*0.4+0.8*PLY.v[i]);PLY.lx=q.x;}
const Z={gal:0,air:0,fly:0,eat:0,eatT:0,eD:3,eUp:0,lk:0,lkD:0,kind:'water',P:0,bp:0,bend:0,lead:0,rch:0};export const mikoZ=Z;/* (her pose state, for tests: th, the tail's touches cleared last frame) */
/* airborne leg sets [shoulder/hip, elbow/stifle, carpus/hock, paw]: front tucked on the way up, reaching on the way down;
   hind stretched back after the push, tucked under to land; and flying, superdog: forelegs out ahead, hind legs streaming */
const AIR={fu:[-0.55,2.1,1.3,0.6],fd:[-0.8,-0.2,-0.12,0.25],hu:[0.8,0.3,-0.2,1.0],hd:[-1.0,1.6,-1.1,0.3],ff:[-1.5,0.12,0.4,0.7],hf:[1.5,0.2,0.35,1.25]};
const _p=new V();
const _g=[0,0,0,0];/* one leg in one gait at phase P: [z, y, its angle, the paw's] (poseMiko blends two) */
function gaitLeg(G,P,i,L,h,fi,st){const p=(P+G.off[i])%1,sl=Math.min(st*G.duty,0.36),z0=L.z0+G.dz[fi],E=h?0.1+G.push:0.3*G.spk;let z,y,a,w;
  if(p<G.duty){const q=p/G.duty;z=z0+sl/2-sl*q;y=L.ph+0.012*G.spk*smt(0.75,1,q);
    a=h?lerp(-0.14,E,smt(0.45,1,q)):-0.28-0.3*G.spk*Math.sin(PI*q)+(E+0.28)*smt(0.7,1,q);w=0.5*G.spk*smt(0.75,1,q);}
  else{const q=(p-G.duty)/(1-G.duty),f=Math.sin(PI*Math.min(1,q/0.78));z=z0-sl/2+sl*smt(0,1,q);y=L.ph+G.lift[fi]*Math.sin(PI*q);
    a=h?lerp(E,-0.14,smt(0,0.4,q))-G.fold[1]*f:lerp(E,-0.28,smt(0,1,q))+G.fold[0]*f;w=lerp(0.5*G.spk,0,smt(0,0.6,q))+(h?0.35:0.7)*f;}
  _g[0]=z;_g[1]=y;_g[2]=a;_g[3]=w;}

// ------------------------------------------------------------ follow-through: the tail a damped chain, the ears a little behind the head
/* a point's acceleration in her own frame [side, up, forward], smoothed (st: {p,v,a,ok}); a teleport or a hitch starts it over */
const _t1=new V(),_t2=new V(),_t3=new V(),_t4=new V();
function accOf(st,o,dog,dt){o.getWorldPosition(_t1);if(!st.ok||dt<=0||dt>0.1||_t1.distanceTo(st.p)>0.6){st.p.copy(_t1);st.v.set(0,0,0);st.a.set(0,0,0);st.ok=true;return null;}
  _t2.subVectors(_t1,st.p).divideScalar(dt);_t3.subVectors(_t2,st.v).divideScalar(dt).clampLength(0,40);st.v.copy(_t2);st.p.copy(_t1);st.a.lerp(_t3,1-Math.exp(-20*dt));
  const c=Math.cos(dog.yaw),s=Math.sin(dog.yaw);return [st.a.x*c-st.a.z*s,st.a.y,st.a.x*s+st.a.z*c];}
/* a damped spring toward a target, sub-stepped so it moves the same at any frame rate: x[i], x[i+1] its offset and speed */
function spring(x,i,tg,w,z,dt){const n=Math.ceil(dt/0.006),h=dt/n;for(let k=0;k<n;k++){x[i+1]+=(w*w*(tg-x[i])-2*z*w*x[i+1])*h;x[i]+=x[i+1]*h;}x[i]=clamp(x[i],-0.45,0.45);}
const TD={p:new V(),v:new V(),a:new V(),ok:false,o:new Float32Array(32)};
/* the tail: each bone swings a little behind the one before (base acceleration in, slower and freer toward the tip), then kept clear of
   the hind legs (each bone of each leg a capsule): a bone that touches one turns away from it by just as much */
function tailDyn(dog,dt,OV){const tl=D.tail,a=accOf(TD,tl[0].parent,dog,dt),o=TD.o,fz=Z.fly;
  for(let i=0;i<8;i++){const w=TAU*lerp(3.4,2.1,i/7),g=0.0035*(0.7+0.12*i)*(1-fz);
    spring(o,i*4,a?clamp(g*a[0],-0.3,0.3):0,w,0.32,dt);spring(o,i*4+2,a?clamp(-g*a[1]*0.7-g*0.3*a[2],-0.3,0.3):0,w,0.32,dt);
    tl[i].rotation.y+=o[i*4];tl[i].rotation.x+=o[i*4+2];OV.push(tl[i].rotation,'y',o[i*4],tl[i].rotation,'x',o[i*4+2]);}}
function tailClear(OV){const tl=D.tail;D.root.updateMatrixWorld(true);const caps=[];Z.th=0;for(const L of [D.legs[2],D.legs[3]]){const J=[L.hip,L.knee,L.ank,L.paw].map(j=>j.getWorldPosition(new V()));
    caps.push([J[0],J[1],0.019],[J[1],J[2],0.014],[J[2],J[3],0.01]);}
  /* how far bone i is clear of every leg capsule (negative: into one) */
  const gap=i=>{const b=tl[i],rt=0.0088*(1-(i+0.5)*0.04/0.36)+0.0013;b.getWorldPosition(_t1);_t2.set(0,0,-0.04);b.localToWorld(_t2);let g=1;for(const [p,q,r] of caps){const d=segSeg(_t1,_t2,p,q)-r-rt-0.002;if(d<g){g=d;gs=SS.s;}}return g;};let gs=0;
  /* a bone into a leg: it (or, touching near its root, the bone before) turns by small steps whichever way opens the gap most, never more than needed */
  for(let i=0;i<8;i++){let g=gap(i);if(g>=0)continue;Z.th++;const b=gs<0.35&&i>0?tl[i-1]:tl[i];let st=0.14;
    for(let k=0;k<10&&g<0;k++){let best=g,ba=null,bd=0;for(const ax of ['y','x'])for(const sg of [1,-1]){b.rotation[ax]+=sg*st;b.updateMatrixWorld(true);const h=gap(i);b.rotation[ax]-=sg*st;if(h>best){best=h;ba=ax;bd=sg*st;}}
      if(ba){b.rotation[ba]+=bd;OV.push(b.rotation,ba,bd);g=best;}else st*=0.5;b.updateMatrixWorld(true);}}}
/* closest distance between segments ab and cd; SS.s the parameter on ab, SS.n the unit push from cd toward ab */
const SS={s:0,n:new V()},_s1=new V(),_s2=new V(),_s3=new V(),_s4=new V(),_s5=new V();
function segSeg(a,b,c,d){const u=_s1.subVectors(b,a),v=_s2.subVectors(d,c),w=_s3.subVectors(a,c),A=u.dot(u),Bq=u.dot(v),C=v.dot(v),Dd=u.dot(w),E=v.dot(w),den=A*C-Bq*Bq;
  let s=den>1e-12?clamp((Bq*E-C*Dd)/den,0,1):0,t=C>1e-12?(Bq*s+E)/C:0;if(t<0){t=0;s=clamp(-Dd/A,0,1);}else if(t>1){t=1;s=clamp((Bq-Dd)/A,0,1);}
  const p=_s4.copy(a).addScaledVector(u,s),q=_s5.copy(c).addScaledVector(v,t);SS.s=s;SS.n.subVectors(p,q);const l=SS.n.length();if(l>1e-6)SS.n.divideScalar(l);else SS.n.set(1,0,0);return l;}
const ED={p:new V(),v:new V(),a:new V(),ok:false,o:new Float32Array(4)};
function earDyn(dog,dt){const a=accOf(ED,D.head,dog,dt),k=1-Z.fly;spring(ED.o,0,a?clamp(-0.012*a[1]*k,-0.35,0.35):0,TAU*4,0.3,dt);spring(ED.o,2,a?clamp(-0.008*a[0]*k,-0.3,0.3):0,TAU*3.5,0.3,dt);}

/* (2026-12-13, the owner: "miko running on two legs like a human, swinging her arms") dream.js dog.biped 0..1: the whole of her pitched up
   onto her hind legs (root order YXZ: the pitch her own, under the yaw), leaning into the run with speed; the hind legs from their stand,
   swinging, the knee folding through the swing; the front legs as arms, elbows bent, against the legs; the neck takes most of the pitch
   back so she still looks ahead; set down on her hind paws. Laid over the frame's own pose; BPK for tuning */
const BP={P:0,on:false,k:0,ph:0},BPK=window.__mikoBPK={th:1.36,lean:0.1,leg:0.5,knee:0.95,arm:0.75,elb:1.1,neck:0.85,hs:1,ks:1,as:1,es:1,hz:2.3,hzs:0.24,hzMax:3.3,setK:28,bob:0.045,nod:0.14};
/* (2026-12-13, the owner: "make the running cuter") a bouncy little upright trot: short quick steps, the front paws swinging happily,
   the head bobbing, a hop in every step (the ears flopping and the tail wagging: poseMiko, after the ears) */
function biped(dog,dt,sp,gr){const k=clamp(dog.biped||0,0,1),R=D.root;BP.k=k;
  if(k<0.001){if(BP.on){R.rotation.x=0;BP.on=false;BP.on2=false;}return;}if(!BP.on){R.rotation.order='YXZ';BP.on=true;}const K=BPK;
  const run=clamp(sp/7,0,1),mv=clamp(sp/0.5,0,1);if(sp>0.08)BP.P=(BP.P+dt*Math.min(K.hz+sp*K.hzs,K.hzMax))%1;/* (2026-12-13, the owner: the jitter: at a full run the steps came 9 a second, a buzz; the cadence capped, the stride longer instead) */const ph=TAU*BP.P;BP.ph=ph;
  const th=(K.th-K.lean*run)*k;R.rotation.x=-th;
  D.legs.forEach((L,i)=>{const h=L.hind,s0=R0.std[i],pp=ph+(L.side>0?0:PI);let q;
    if(h){const sw=Math.sin(pp)*K.leg*(0.5+0.5*run)*mv,kn=(0.25+0.75*Math.max(0,Math.sin(pp+1.1)))*K.knee*mv+(gr?0:0.5);q=[s0[0]+K.hs*(th+sw-0.12*kn),s0[1]+K.ks*kn,s0[2]-K.ks*kn*0.6,s0[3]];}/* (knees up, little steps) */
    else{const sw=-Math.sin(pp)*K.arm*(0.5+0.5*run)*mv-(gr?0:0.6);q=[s0[0]+K.as*(th+sw-0.35),s0[1]+K.es*K.elb,s0[2]+0.35,s0[3]];}/* (paws up by the chest, swinging) */
    L.hip.rotation.x=lerp(L.hip.rotation.x,q[0],k);L.knee.rotation.x=lerp(L.knee.rotation.x,q[1],k);L.ank.rotation.x=lerp(L.ank.rotation.x,q[2],k);L.paw.rotation.x=lerp(L.paw.rotation.x,q[3],k);
    if(!h)L.hip.rotation.z=lerp(L.hip.rotation.z,L.side*0.18,k);});
  const nx=th*K.neck+Math.sin(2*ph)*K.nod*mv*k;D.neck.rotation.x+=nx;queueMicrotask(()=>{D.neck.rotation.x-=nx;});/* (the head bobbing with each step) */
  R.updateMatrixWorld(true);let mn=Infinity;for(const L of D.legs)if(L.hind){L.paw.getWorldPosition(_p);mn=Math.min(mn,_p.y);}
  /* (2026-12-13, the jitter) set down on the lower hind paw, eased over a few hundredths of a second (the lower paw changing hands at each
     crossing was a kink a frame), and the hop a smooth rise and fall (sin², softer at a run), not a bounce with a corner at the bottom */
  if(mn<Infinity){const off=(dog.pos.y+0.012-mn)*k;BP.off=BP.on2?damp(BP.off,off,K.setK,dt):off;BP.on2=true;const hs=Math.sin(ph);R.position.y+=BP.off+K.bob*(1-0.4*run)*hs*hs*mv*k;}else BP.on2=false;R.updateMatrixWorld(true);}
// ------------------------------------------------------------ every frame, after updateDog
export function poseMiko(dog,dt,t){if(!D)return;
  const fly=!!S.mikoFly,gr=dog.grounded&&!fly,sp=dog.skate?0:dog.mv?(dog.mv.hop?0:dog.mvSp):dog.speed,gk=sp<0.08?0:sp<1.9?1:sp<5.2?2:3,still=sp<0.1&&gr&&!dog.mv;
  /* her own stride clock (2026-12-06): updateDog's switched its stride at 1.9 and 5.2 m/s while the legs blend the gaits over a band, so in
     the bands the paws slid; this one runs on the blended stride, and dog.phase is set back to it (paw prints, sounds, updateDog's bob) */
  const pw=gk>0&&gr?clamp(sp/0.5,0,1):0,gb=sp<3.5?smt(1.6,2.2,sp):1+smt(4.8,5.6,sp),gi=Math.min(2,Math.floor(gb)),G=GA[gi],G2=GA[Math.min(2,gi+1)],gw=gb-gi,stG=lerp(G.stride,G2.stride,gw);
  if(pw>0)Z.P=(Z.P+sp/(stG*Math.max(pw,0.25))*dt)%1;dog.phase=Z.P;const P=Z.P;
  Z.gal=damp(Z.gal,gr&&gk===3?1:0,6,dt);Z.air=damp(Z.air,gr?0:1,gr?11:18,dt);/* (lands softer than it leaves) */Z.fly=damp(Z.fly,fly?1:0,6,dt);
  const WK=dog.wk;if(WK){if(WK.curl!=null)dog.curl=WK.curl;}/* (the waking, onboard.js: the scene holds curled and lying itself, at its own slow pace) */
  const curl=dog.curl||0;dog.lie=damp(dog.lie||0,dog.lieWant&&!dog.curlWant&&still?1:0,dog.lieWant?1.6:6,dt);if(WK&&WK.lie!=null)dog.lie=WK.lie;const lie=dog.lie*(1-curl);
  if(dog.eatT>0&&!(Z.eatT>0)){Z.kind=dog.eatKind||(dog.eatT<2.8?'water':'food');Z.eD=dog.eatT;Z.lk=0;}if(!(dog.eatT>0)&&Z.eatT>0)Z.lk=Z.lkD=1.7;/* (done: she licks her chops) */Z.eatT=dog.eatT;const kind=dog.eatKind||Z.kind;/* home.js: water 2.6 s, food 3 s */
  Z.eat=damp(Z.eat,dog.eatT>0.12&&gr?1:0,dog.eatT>0.12?6:3.5,dt);const eat=Z.eat;
  const radio=dog.radio||0,sit=clamp(dog.sit,0,1)*(1-curl)*(1-lie),ws=Math.max(sit,lie,curl),B=D.body;
  /* turning: the spine curves into the turn and the head leads it (yawV: updateDog's turn rate) */
  const yv=gr?(dog.yawV||0):0;Z.bend=damp(Z.bend,-clamp(yv*0.035,-0.16,0.16)*(1-ws),8,dt);Z.lead=damp(Z.lead,clamp(yv*0.07,-0.3,0.3)*(1-ws),8,dt);const OV=[];
  // -- the spine. Gallop: flexed under in the gathered flight, stretched long in the extended one; low at each stance
  const wg=Z.gal*(1-Z.air);if(wg>0.001){D.rear.rotation.x=lerp(D.rear.rotation.x,0.22*Math.cos(TAU*(P-0.40)),wg);B.rotation.x=lerp(B.rotation.x,0.07*Math.sin(TAU*(P-0.3)),wg);
    B.position.y=lerp(B.position.y,0.334-0.016*Math.cos(4*PI*(P-0.12)),wg);}
  if(sit>0.001){B.rotation.x=lerp(B.rotation.x,lerp(-0.84,-0.9,radio),sit);D.rear.rotation.x=lerp(D.rear.rotation.x,-0.32,sit);const k=0.75*sit*(1-radio);D.neck.rotation.x=lerp(D.neck.rotation.x,0.48,k);D.head.rotation.x=lerp(D.head.rotation.x,0.84-0.48-0.05,k);}/* the upright IG sit: pelvis tucked under, chest high */
  if(lie>0.001){B.rotation.x=lerp(B.rotation.x,BIN?-0.05:0.03,lie);B.rotation.z=lerp(B.rotation.z,-0.12,lie);B.position.z=lerp(B.position.z,0,lie);D.rear.rotation.set(lerp(D.rear.rotation.x,-0.05,lie),0.22*lie,-0.55*lie);/* hips rolled over onto one side */}
  else{D.rear.rotation.y=Z.bend;D.rear.rotation.z=0;}
  if(curl>0.001){B.rotation.z=lerp(B.rotation.z,1.2,curl);B.rotation.x=lerp(B.rotation.x,0,curl);D.rear.rotation.set(lerp(D.rear.rotation.x,-1.3,curl),lerp(D.rear.rotation.y,0,curl),lerp(D.rear.rotation.z,0,curl));}/* the donut: down on her side, the whole spine curled round on itself (seen from above, a ring) */
  /* (2026-12-05: laid over the lying pose by its own weight, never instead of it: it was an else, so the first frame she began to uncurl
     (lie past 0.001) the whole curl let go at once, her body rolled from 1.2 to 0.3 and jumped 4 cm in one frame: the waking's jolt) */
  // -- set her down: sitting on her rump, lying on her chest, curled on her side
  /* (mn starts at +∞: it began at 9, a world height, so on the flat's 4th floor, FY≈10.1, no sample was ever under it and every sit/lie/curl
     pushed her up a metre a frame against updateDog's damp — the float. dog.softY (home.js): the cushion or duvet's top over dog.pos.y, the
     collider's; lying and curled she sinks 3 cm into it) */
  if(ws>0.001){D.root.updateMatrixWorld(true);let mn=Infinity;for(const s of R0.under){_p.copy(s.p).applyMatrix4(s.b.matrixWorld);mn=Math.min(mn,_p.y);}
    if(mn<Infinity)B.position.y+=ws*(dog.pos.y+0.004-mn)+Math.max(lie,curl)*((dog.softY||0)-(dog.noSink?-0.01:0.03));}/* (dog.noSink, story.js's ending: curled on top of the cushion, not in it) */
  // -- head and neck: down into the bowl, steady, lapping or crunching; resting on the paws when lying
  /* (2026-12-26, the owner: "make the animations for ... eating or drinking better and more advanced") water: a sniff first, then five laps and a swallow, over
     and over, the whole head going with the tongue. food: a mouthful taken with a small jerk, chewed with the head up a little and on one side, then
     the other, gulped, and down again. After either: up comes the head and the tongue goes round her lips, twice, and a small shake */
  if(eat>0.001){const lap=kind==='water',e=Z.eD-(dog.eatT||0);let up=0,nx=0,hx=0,hy=0,hz=0,jw=0,tg=0,tr=0;
    if(lap){const c=1.72,q=(e-0.32)/c,f=q-Math.floor(q),sn=1-smt(0.2,0.42,e);if(e<0.32){up=0.35*sn;hx=0.05*Math.sin(e*40)*sn;}else if(f<0.8){const p=f/0.8*5*TAU,s=Math.sin(p);jw=0.13+0.11*Math.max(0,s);tg=1;tr=s;nx=0.025*Math.max(0,-s);hx=-0.035*s;}else{const g=Math.sin(PI*(f-0.8)/0.2);jw=0.02;up=0.22*g;nx=0.05*g;hx=0.14*g;}}
    else{const c=1.3,q=(e-0.15)/c,n=Math.floor(q),f=q-n,side=n%2?1:-1;if(e<0.15)up=0.2;else if(f<0.26){const g=f/0.26;jw=0.42*Math.sin(PI*Math.min(1,g*1.25));nx=0.09*Math.sin(PI*g);hx=-0.12*smt(0.6,1,g);hz=0.10*side*Math.sin(TAU*g);}else if(f<0.86){const g=(f-0.26)/0.6,w=smt(0,0.18,g)*(1-smt(0.88,1,g)),s=Math.sin(g*4.5*TAU);up=0.62*w;jw=0.05+0.2*Math.max(0,s)*(1-0.5*g);hz=side*0.2*w+0.035*s*w;hy=side*0.16*w;hx=0.03*s;}else{const g=Math.sin(PI*(f-0.86)/0.14);up=0.3*g;nx=-0.12*g;hx=0.24*g;jw=0;}}
    Z.eUp=damp(Z.eUp,up,16,dt);D.neckBase.rotation.y=lerp(D.neckBase.rotation.y,0,eat);
    D.neck.rotation.x=lerp(D.neck.rotation.x,2.0+nx-0.35*Z.eUp,eat);D.head.rotation.x=lerp(D.head.rotation.x,-0.95+hx,eat);D.head.rotation.y=lerp(D.head.rotation.y,hy,eat);D.head.rotation.z=lerp(D.head.rotation.z,hz,eat);D.jaw.rotation.x=lerp(D.jaw.rotation.x,jw,eat);
    /* the chest goes down with her: a small bow, the front legs folding under it */{const bw=eat*(1-0.75*Z.eUp),W=[0.2*bw,-0.034*bw];B.rotation.x+=W[0];B.position.y+=W[1];OV.push(B.rotation,'x',W[0],B.position,'y',W[1]);}
    if(tg){D.tongue.visible=eat>0.5;D.tongue.position.z=BIN?0.016+0.016*tr:0.012+0.012*tr;D.tongue.rotation.x=BIN?0.03+0.09*Math.max(0,-tr):0.25+0.35*tr;}else if(eat>0.35)D.tongue.visible=false;D.tongue.rotation.y=0;}
  else if(Z.lk>0&&!(dog.barkT>0)&&(dog.sniff||0)<0.3){const u=1-Z.lk/Z.lkD;let a=0,s=0;if(u<0.7){const q=u/0.7*2,f=q-Math.floor(q);s=q<1?1:-1;a=Math.sin(PI*f);D.jaw.rotation.x=Math.max(D.jaw.rotation.x,0.03+0.11*a);D.tongue.visible=a>0.12;D.tongue.position.z=0.012+0.022*a;D.tongue.rotation.x=-0.42*a;D.tongue.rotation.y=s*(1.1-1.7*f)*0.55;}
    else{D.tongue.visible=false;D.tongue.rotation.set(0,0,0);D.tongue.position.z=0.012;}const w=smt(0.72,0.78,u)*(1-smt(0.92,1,u)),z=0.26*Math.sin(u*Z.lkD*46)*w,up=-0.16*Math.sin(PI*u);D.head.rotation.z+=z;D.neck.rotation.x+=up;D.head.rotation.x-=up*0.7;D.head.rotation.y+=s*0.07*a;OV.push(D.head.rotation,'z',z,D.neck.rotation,'x',up,D.head.rotation,'x',-up*0.7,D.head.rotation,'y',s*0.07*a);Z.eUp=0;}
  else{D.tongue.position.z=0.012;D.tongue.rotation.x=0;D.tongue.rotation.y=0;Z.eUp=0;}Z.lk=Math.max(0,Z.lk-dt*(sp>1.5?4:1));
  if(lie>0.001){const rest=smt(0.6,1,lie);D.neckBase.rotation.y=lerp(D.neckBase.rotation.y,0.12,rest);D.neck.rotation.x=lerp(D.neck.rotation.x,1.62,lie);D.head.rotation.x=lerp(D.head.rotation.x,-1.62+0.08,lie);D.head.rotation.z=lerp(D.head.rotation.z,0.1,lie);}
  /* (2026-12-14, the owner: "mikos legs are through her snout" asleep: the head came round low, between the forelegs folded out in front, and
     they crossed the muzzle. Turned up off the bed at the neck's root (0.1 to 0.5, her side being down), the chin rests on the forelegs) */
  if(curl>0.001){D.neckBase.rotation.y=lerp(D.neckBase.rotation.y,0.5,curl);D.neck.rotation.x=lerp(D.neck.rotation.x,2.6,curl);D.head.rotation.set(lerp(D.head.rotation.x,-0.8,curl),lerp(D.head.rotation.y,0.2,curl),lerp(D.head.rotation.z,0.25,curl));}/* nose round to the tail */
  /* the deep reach: bring the nose to the bowl / the paws / the ground she sniffs. (2026-12-14, the owner: the sniff "jittery and buggy": the reach
     was added to the neck and kept, so updateDog eased on from it and the next frame added more; sniffing, where the nose can't touch the
     ground, it wound the neck round past 4.5 rad against the ease, shaking a little every frame. Now worked out each frame from the pose
     as updateDog left it, eased (Z.rch) and laid over this frame only, as the head's steadying) */
  {let rT=0;const sn=dog.sniff||0,so=eat<=0.2&&lie<=0.2&&curl<=0.2,hf=so?1:0.8;if(!so||sn>0.002){const want=dog.pos.y+(eat>0.2?(kind==='water'?0.10:0.085)+0.13*Z.eUp:lie>0.2?0.03:0.19),k=Math.max(eat,lie,sn)*(1-curl);
      if(k>0.01){const n=so?2:eat>0.2?3:1;for(let i=0;i<n;i++){D.root.updateMatrixWorld(true);D.nose.getWorldPosition(_p);const dn=clamp((_p.y-want)/0.24,-0.4,0.6)*k;rT+=dn;D.neck.rotation.x+=dn;D.head.rotation.x-=dn*hf;}
        D.neck.rotation.x-=rT;D.head.rotation.x+=rT*hf;rT=so?clamp(rT,-0.2*sn,Math.max(0,Math.min(0.15*sn,2.4-D.neck.rotation.x))):clamp(rT,-0.4,eat>0.2?0.95:0.6);}}
    /* (2026-12-14, the owner: sniffing "mikos neck goes too down": the reach took the neck to 80 degrees below level with the head bent back
       up at its end, a fold. Sniffing now holds a greyhound's nose-down pose from updateDog (neck ~36 degrees down from the shoulders, head
       ~63, a gentle curve the same way, nose ~19 cm up), and the reach only trims it a little, the head kept at its angle, never past 2.4) */
    Z.rch=damp(Z.rch,rT,rT!==0?14:9,dt);if(Math.abs(Z.rch)>1e-5){D.neck.rotation.x+=Z.rch;D.head.rotation.x-=Z.rch*hf;OV.push(D.neck.rotation,'x',Z.rch,D.head.rotation,'x',-Z.rch*hf);}
    /* and the sniffs: a quick dip of the nose with each breath of a burst (dog.snB, actors.js; the sound is the same burst), still between */
    if(sn>0.01&&eat<0.2&&dog.snB){const b=dog.snB,ph=b.t/b.iv,f=ph-Math.floor(ph),sb=sn*0.07*Math.pow(Math.sin(Math.PI*f),2);D.head.rotation.x+=sb;D.neck.rotation.x+=sb*0.25;D.jaw.rotation.x+=sb*0.3;OV.push(D.head.rotation,'x',sb,D.neck.rotation,'x',sb*0.25,D.jaw.rotation,'x',sb*0.3);}}
  D.neckBase.rotation.y+=Z.lead*(1-eat);
  /* head steady: the gallop's and trot's pitch and her lean in a turn are mostly taken out at the head, as a running dog's eyes stay level
     (laid over this frame only, like the waking's: updateDog eases the head from where it is) */
  {Z.bp=damp(Z.bp,B.rotation.x,3,dt);const hk=(1-ws)*(1-eat)*(1-Z.fly),hx=-0.7*(B.rotation.x-Z.bp)*hk,hz=-0.5*D.root.rotation.z*hk;D.head.rotation.x+=hx;D.head.rotation.z+=hz;OV.push(D.head.rotation,'x',hx,D.head.rotation,'z',hz);}
  // -- waking (the new game's opening, onboard.js dog.wakeT 2.6 s): up on her feet, a long stretch, front low and rump high, then a yawn, head up, jaw wide
  /* (laid over this frame only and taken off again once it's drawn: updateDog eases these joints from where they were, and would pile it up) */
  if(dog.wakeT>0){dog.wakeT=Math.max(0,dog.wakeT-dt);const u=1-dog.wakeT/2.6,st=Math.sin(PI*clamp(u/0.55,0,1))*(1-curl)*(1-lie),yw=Math.sin(PI*clamp((u-0.45)/0.55,0,1))*(1-curl)*(1-lie);
    const W=[0.3*st,-0.2*st-0.5*yw,0.3*yw,Math.max(0,0.6*yw-Math.max(0,D.jaw.rotation.x))];B.rotation.x+=W[0];D.neck.rotation.x+=W[1];D.head.rotation.x+=W[2];D.jaw.rotation.x+=W[3];
    queueMicrotask(()=>{B.rotation.x-=W[0];D.neck.rotation.x-=W[1];D.head.rotation.x-=W[2];D.jaw.rotation.x-=W[3];});}
  /* the waking's own small moves (onboard.js dog.wk, all 0..1): st a long stretch lying, nose reaching out; yw a yawn, head back and jaw
     wide; up the head lifted off the paws; lk the head turned (radians, to the window); laid over this frame only, as the waking above */
  if(WK){const st=WK.st||0,yw=WK.yw||0,up=WK.up||0,lk=WK.lk||0,W=[-0.5*st-0.55*yw-1.05*up,0.35*st+0.3*yw+0.85*up,Math.max(0,0.62*yw-Math.max(0,D.jaw.rotation.x)),lk*0.6,lk*0.4,-0.06*st];
    D.neck.rotation.x+=W[0];D.head.rotation.x+=W[1];D.jaw.rotation.x+=W[2];D.neckBase.rotation.y+=W[3];D.head.rotation.y+=W[4];B.rotation.x+=W[5];
    queueMicrotask(()=>{D.neck.rotation.x-=W[0];D.head.rotation.x-=W[1];D.jaw.rotation.x-=W[2];D.neckBase.rotation.y-=W[3];D.head.rotation.y-=W[4];B.rotation.x-=W[5];});}
  // -- creeping (2026-12-13, the owner: "miko should SLOWLY crawl", story.js's ending, dog.crawl 0..1): the body low, belly near the floor, the head low and
  //    forward; the legs below solve to their paws, so they fold under her. Laid over this frame only, as the waking's
  {const cr=dog.crawl||0;if(cr>0.001){const W=[(BIN?-0.118:-0.16)*cr,0.5*cr,-0.36*cr,-0.1*cr];B.position.y+=W[0];D.neck.rotation.x+=W[1];D.head.rotation.x+=W[2];B.rotation.x+=W[3];
    OV.push(B.position,'y',W[0],D.neck.rotation,'x',W[1],D.head.rotation,'x',W[2],B.rotation,'x',W[3]);}}
  if(dog.skate&&dog.skate.k>0.001){const k=dog.skate.k,W=[-0.028*k,0.05*k,-0.1*k];B.position.y+=W[0];B.rotation.x+=W[1];D.neck.rotation.x+=W[2];OV.push(B.position,'y',W[0],B.rotation,'x',W[1],D.neck.rotation,'x',W[2]);}/* (the board: a soft crouch, chest a touch low, head up and forward) */
  if(NW.on)moodBody(dog,dt,t,still,ws,OV);/* (2026-12-24, the owner: "overhaul ... the characters") */
  // -- playing: the nod, the look at the paw, a little lean in; the paws themselves in the legs below
  PLY.k=damp(PLY.k,PLY.on&&!dog.mv?1:0,7,dt);if(PLY.k>0.001){const k=PLY.k,b=PLY.beat;PLY.beat=Math.max(0,b*Math.exp(-dt*6.5)-dt*0.05);PLY.look=damp(PLY.look,clamp((PLY.lx||0)*2.4,-0.42,0.42),5,dt);const W=[0.16*k,(0.10*b+0.10)*k,(0.05*b+0.12)*k,PLY.look*0.45*k,PLY.look*0.55*k,-0.005*b*k,-PLY.look*0.22*k];
    B.rotation.x+=W[0];D.neck.rotation.x+=W[1];D.head.rotation.x+=W[2];D.neckBase.rotation.y+=W[3];D.head.rotation.y+=W[4];B.position.y+=W[5];D.head.rotation.z+=W[6];OV.push(B.rotation,'x',W[0],D.neck.rotation,'x',W[1],D.head.rotation,'x',W[2],D.neckBase.rotation,'y',W[3],D.head.rotation,'y',W[4],B.position,'y',W[5],D.head.rotation,'z',W[6]);}
  // -- legs
  D.root.updateMatrixWorld(true);
  /* (2026-12-05: two gaits blended over a band of speed, walk to trot 1.6-2.2 m/s and trot to gallop 4.8-5.6, where it was a switch at 1.9
     and 5.2: the paws jumped to the new gait's phases in one frame, a stumble every time she sped up or slowed through one) */
  D.legs.forEach((L,i)=>{const h=L.hind,fi=h?1:0;let tz=L.z0+(eat>0.01?(h?0.0:0.02)*eat:0),ty=L.ph,tp=h?-0.12:-0.28,tw=0;
    if(pw>0){gaitLeg(G,P,i,L,h,fi,stG);if(gw>0.001){const a0=_g[0],a1=_g[1],a2=_g[2],a3=_g[3];gaitLeg(G2,P,i,L,h,fi,stG);_g[0]=lerp(a0,_g[0],gw);_g[1]=lerp(a1,_g[1],gw);_g[2]=lerp(a2,_g[2],gw);_g[3]=lerp(a3,_g[3],gw);}
      tz=lerp(tz,_g[0],pw);ty=lerp(ty,_g[1],pw);tp=lerp(tp,_g[2],pw);tw=lerp(tw,_g[3],pw);}
    if(dog.slope)ty+=dog.slope*clamp(tz,-0.3,0.3);/* (a ramp: each paw set down on the slope under it, the front ones lower going down) */
    { const M=dog.mv; if(M&&M.hop){/* climbing (actors.js moveToPose): this pair of paws still on the old level, lifted across, then set on the new
        one (the front first); planted where they land while the body goes on over them (a few cm of give, then they slide) */
      const a=M.ph[h?2:0],b=M.ph[h?3:1],q0=clamp((M.k-a)/(b-a),0,1),qs=q0*q0*(3-2*q0),sw=Math.sin(PI*q0),s=M.e*M.dist,sL=M.eb[fi]*M.dist+0.04;
      ty+=M.y0+M.dy*qs-dog.pos.y+sw*(M.dy>0?0.05+0.05*M.sat:0.03);tz+=clamp(lerp(-s,sL-s,qs),-0.1,0.1)+sw*0.04;tp+=sw*(h?0.35:-0.6);tw+=sw*0.4; } }
    /* (2026-12-14, the owner: tools: on the skateboard, tools/skateboard.js dog.skate {k, push 0..1, h deck height}): front paws forward, hind ones back
       and a little apart, knees soft; now and then the hind paw goes down to the street and pushes back */
    if(dog.skate&&dog.skate.k>0.001){const K=dog.skate,k=K.k;tz+=(h?-0.016:0.034)*k;if(h)L.hip.rotation.z=0;
      if(i===3&&K.push>0){const pu=K.push,s=Math.sin(PI*pu),dn=Math.min(1,s*1.8);ty-=(K.h||0.07)*dn;tz+=lerp(0.07,-0.2,pu)*Math.min(1,s*2.2);tp+=0.5*s;tw+=0.2*s;}}
    let q=solve(L,tz,ty,tp,tw);
    // sitting / lying: front paws planted under the chest (stretched out in front when lying); hocks down on the floor, rear pasterns flat
    const fold=h?Math.max(sit,lie)*(1-curl):lie,plant=h?0:sit;
    if(fold>0.001||plant>0.001){L.hip.getWorldPosition(_w);D.root.worldToLocal(_w);
      const s=h?solve(L,_w.z+0.035,L.ph,-1.5,0):lie>0.001?BIN?solve(L,_w.z+0.112,L.ph+0.004,-1.5,0):solve(L,_w.z+0.17,L.ph,-1.3,-0.1):null/* (2026-12-24: her elbows by her ribs and her forearms flat ahead of her, as in the owner's photo; they went 8 cm through whatever she lay on) */,pl=h?null:solve(L,_w.z+(BIN?0.016:-0.012),L.ph,-0.18,0);/* (2026-12-24: her front paws a little further out and her elbows clear of her ribs: they went up into her chest) */
      if(pl&&plant>0.001)q=q.map((v,k)=>lerp(v,pl[k],plant));if(s)q=q.map((v,k)=>lerp(v,s[k],fold));}
    // updateDog's own joint angles (airborne, flying, the radio, the donut), mapped through this rig's stand
    const aw=h?curl:Math.max(radio,curl);if(aw>0.001){const s0=R0.std[i],du=L.up-UP0[i],dl=L.lo-LO0[i];
      const A=[s0[0]+du,s0[1]+dl,h?s0[2]-0.85*dl:s0[2]+Math.max(0,dl)*0.9,s0[3]];if(curl>0.001&&!h&&radio<0.5){A[0]=0.3;A[1]=-1.9;A[2]=0.9;A[3]=0;}if(curl>0.001&&h){A[0]=-0.85;A[1]=2.3;A[2]=-1.7;A[3]=0.2;if(BIN){A[0]=L.side<0?-0.95:-1.05;A[1]=2.42;A[2]=-2.25;A[3]=0.35;}}/* (2026-12-24: folded right up against her belly; a hind foot hung 7 cm down through the bed) *//* (2026-12-06: forearms folded forward under the chest, hind feet kept back: folded toward each other they went through one another) *//* legs folded in to the belly */
      q=q.map((v,k)=>lerp(v,A[k],aw));}
    if(Z.air>0.001){const dn=smt(1.2,-1.6,dog.vy),sw=Math.sin(t*3+(h?1:0))*0.08,U=h?AIR.hu:AIR.fu,Dn=h?AIR.hd:AIR.fd,F=h?AIR.hf:AIR.ff;
      const A=U.map((v,k)=>lerp(lerp(v,Dn[k],dn),F[k]+(k===0?sw:0),Z.fly));q=q.map((v,k)=>lerp(v,A[k],Z.air));}
    let pz=0;if(PLY.k>0.001&&!h&&PLY.set[i]){const u=PLY.u[i]=PLY.u[i]+dt,T=0.17+(PLY.sw[i]?0.05:0),g=u/T,dn=g<0.3?smt(0,0.3,g):g<(PLY.sw[i]?0.85:0.45)?1:1-smt(PLY.sw[i]?0.85:0.45,1.5,g),R=PLY.r[i];_w.copy(PLY.w[i]);D.root.worldToLocal(_w);
      const f=u>5?4:22;R.x=damp(R.x,_w.x,g<0.5?40:f,dt);R.y=damp(R.y,_w.y,g<0.5?40:f,dt);R.z=damp(R.z,_w.z,g<0.5?40:f,dt);const sw=PLY.sw[i]*0.055*(g<1?2*smt(0.05,0.85,g)-1:1-smt(1,2.2,g)*0.5);
      /* the leg swung out to one side as a whole first, then bent in its own plane: reach() gives the four joints and the swing */
      const ty=R.y+L.ph+0.034*(1-dn)*(0.6+0.4*PLY.v[i])+0.003*Math.sin(t*2.1+i*2),S=reach(L,R.x,ty,R.z+sw,-0.62-0.25*(1-dn),0.18*(1-dn)-0.05);
      q=q.map((v,k)=>lerp(v,S[k],PLY.k));pz=S[4]*PLY.k;}
    if(L.hip.rotation.y)L.hip.rotation.y=0;L.hip.rotation.x=q[0];L.knee.rotation.x=q[1];L.ank.rotation.x=q[2];L.paw.rotation.x=q[3];
    L.hip.rotation.z=h?L.side*((BIN&&!h?0.25:0.16)*sit+(BIN&&L.side<0?-0.12:0.36)*curl+0.15*pw*(1-ws)*smt(0,0.11,tz-L.z0)+(BIN?0.34*(dog.crawl||0):0)):0;if(pz)L.hip.quaternion.setFromEuler(_eu.set(q[0],0,pz,'ZYX'));});/* (2026-12-24: creeping, her knees out beside her and under her back's line, where they stood up above it) *//* (reaching forward, a hind paw swings out past the fore one, never through it) */
  if(dog.biped>0.001||BP.on)biped(dog,dt,sp,gr);/* (2026-12-13, the owner: the dream's two-legged run, dream.js) */
  // -- tail: the low IG carriage from updateDog; tucked down and curled forward round the feet when sitting; a happy sweep at the bowl
  const tl=D.tail,rp=B.rotation.x+D.rear.rotation.x;
  if(sit>0.001){tl.forEach((s,i)=>{s.rotation.x=lerp(s.rotation.x,i===0?-1.85-rp:-0.3,sit);if(i>1)s.rotation.y+=0.2*sit;});}
  if(lie>0.001)tl.forEach((s,i)=>{s.rotation.x=lerp(s.rotation.x,i===0?-1.2:0.06,lie);s.rotation.y=lerp(s.rotation.y,i<2?0.25:0.12,lie)+Math.sin(t*2-i*0.5)*0.04*lie;});if(NW.on&&lie>0.001&&curl<0.999)tailRest(dog,t,lie*(1-curl));
  if(curl>0.001)tl.forEach((s,i)=>{s.rotation.x=lerp(s.rotation.x,i===0?-1.2:-0.42,curl);s.rotation.y=lerp(s.rotation.y,0.05,curl);});/* wrapped round to the nose */
  if(Z.fly>0.001)tl.forEach((s,i)=>{s.rotation.x=lerp(s.rotation.x,(i===0?-0.25:0.03)+Math.sin(t*5-i*0.7)*0.06,Z.fly);});/* streaming out behind */
  if(eat>0.001)tl.forEach((s,i)=>{s.rotation.y+=Math.sin(t*13-i*0.6)*0.32*(0.4+i*0.12)*eat;});
  tailDyn(dog,dt,OV);
  if(gr){/* never through the floor: a low segment lies down along it, keeping its heading */const gy=dog.pos.y+(BIN?lie*(dog.softY||0):0);/* (or along the top of the bed she lies on) */
    for(let i=0;i<8;i++){const s=tl[i],r=0.0088*(1-(i+1)*0.04/0.36)+0.0013;s.updateMatrixWorld(true);s.getWorldPosition(_w);_v.set(0,0,-0.04);s.localToWorld(_v);
      if(_v.y<gy+r){const a0=Math.asin(clamp((_v.y-_w.y)/0.04,-1,1)),a1=Math.asin(clamp((gy+r-_w.y)/0.04,-1,1)),fw=(_v.x-_w.x)*Math.sin(dog.yaw)+(_v.z-_w.z)*Math.cos(dog.yaw);
        s.rotation.x+=(fw>0?-1:1)*Math.abs(a1-a0);}}}/* forward-pointing (curled under) segments lie forward, the rest back */
  tailClear(OV);
  earDyn(dog,dt);
  // -- rose ears: folded back at rest, half-pricked when something catches her eye, pinned flat at the gallop (updateDog's angles read, never written back)
  D.ears.forEach(e=>{const s=e.userData.s,a=clamp((e.rotation.x+1.25)/0.8,0,1),pin=clamp((-1.25-e.rotation.x)/0.45,0,1),f=e.userData.flap;f.rotation.x=f.userData.x=-0.83+0.62*a-0.25*pin;f.rotation.z=f.userData.z=s*(-0.78+0.38*a);f.rotation.x+=ED.o[0];f.rotation.z+=ED.o[2];});
  if(NW.on)moodFace(dog,dt,t,still);/* (2026-12-24, the owner: "overhaul ... the characters") */
  if(BP.on&&BP.k>0.01){const k=BP.k,ph=BP.ph;D.ears.forEach(e=>{const f=e.userData.flap,s=e.userData.s;f.rotation.x+=Math.sin(2*ph+s)*0.35*k;f.rotation.z+=s*Math.sin(2*ph+0.8)*0.25*k;});/* (2026-12-13, the owner: cuter) on two legs: the ears flopping, */
    tl.forEach((b,i)=>{const w=Math.sin(t*13-i*0.55)*(0.18+i*0.05)*k;b.rotation.y+=w;OV.push(b.rotation,'y',w);});}/* and the tail wagging */
  // -- drowsy eyes lying down
  if(lie>0.3&&!(WK&&WK.eye!=null))D.eyes.forEach(e=>e.scale.y*=lerp(1,0.35,smt(0.3,1,lie)));
  // -- the waking: breath slow and deep asleep, an ear's flick, the eyes as the scene has them; and where her head is, for its camera
  if(WK){const br=WK.br||0;if(br>0.001){const k=1+br*0.035*Math.sin(t*1.5);D.front.scale.x*=k;D.front.scale.y*=k;}
    if(WK.ear)D.ears.forEach(e=>{if(e.userData.s>0){const f=e.userData.flap;f.rotation.x+=0.55*WK.ear;f.rotation.z+=0.35*WK.ear;}});
    if(WK.eye!=null)D.eyes.forEach(e=>e.scale.y=0.0085*Math.max(0.12,WK.eye));
    if(WK.head)D.head.getWorldPosition(WK.head);}
  if(OV.length)queueMicrotask(()=>{for(let i=0;i<OV.length;i+=3)OV[i][OV[i+1]]-=OV[i+2];});
}
