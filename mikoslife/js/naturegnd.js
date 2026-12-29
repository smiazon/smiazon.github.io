// ============================================================================
//  MIKO: the park ground (2026-12-21, the owner: "perfect the nature vibe": texture splatting, a turbulence texture, displacement
//  mapping, ambient occlusion darkening the cracks). Everything here rides on world.js's one ground material (gm): no draws of its own.
//  - natPack: the lawn's and the dust paths' detail textures (world.js grassT, dustT) carry a height map in their alpha: grass tufts, pebbles
//    (the ground's shader is at its 16 samplers: nothing new can be bound). Turbulence and the soft patches are noise worked out in the shader.
//  - natMask: the ground's kerb field texture (wkTex, 1 m) carries three more maps in its spare channels: G worn earth (above 128: the
//    desire lines cutting the lawn corners at path junctions, under the benches, round the trunks) or shade at a wall's foot (below 128),
//    B the canopies (leaf litter, moss, a little shade), A the nature areas themselves (parks, lawns, paths and 5 m round them).
//  - natGround: the shader. In the nature areas the lawn's blades are laid twice at two scales and turns, mixed by the turbulence
//    (no tiling), lush and dry tones and clover patches at several scales, worn earth, leaf litter under the crowns, moss in the shade;
//    near the camera (fading out by 25 m) parallax occlusion mapping gives the grass tufts, the soil, the gravel, the setts and pavers,
//    and the roots round each tree's foot real relief, lit through a bump normal; the cracks darken (setts' joints, a path's edge by the
//    lawn, the gutter by a kerb, a trunk's foot, a wall's foot). The 24 trees nearest ahead of the camera are uniforms (uNT).
//  Low tier (quality.js Q.low): splatting and the masks only, no relief, no per-tree work.
// ============================================================================
import {THREE,scene,camera} from './core.js';
import {Q} from './quality.js';

const NT=24;
export const NAT={on:{value:0},k:{value:new THREE.Vector4(Q.low||Q.gfx==='balanced'?0:1,0.75,1,1)}/* (x: the relief, off on light and balanced; y: leaf litter; z: bump; w: the finer splatting) */,nt:{value:Array.from({length:NT},()=>new THREE.Vector4(1e5,1e5,0.2,0))},wk:null,ctx:null,baseG:null,grid:null,dl:[],fx:1e9,fz:1e9,stat:{}};
try{window.__mikoNat=NAT;}catch(e){}

/* the height maps, periodic so they tile: kind 0 grass tufts (2 m tile: a mound and its blade tips), kind 1 pebbles and soil crumbs (3 m tile) */
function heights(kind,S){const N=S*S;let seed=kind?4711:90210;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const vnoise=L=>{const g=new Float32Array(L*L);for(let i=0;i<L*L;i++)g[i]=rnd();const out=new Float32Array(N),c=S/L;
    for(let y=0;y<S;y++){const fy=y/c,y0=Math.floor(fy),ty=fy-y0,sy=ty*ty*(3-2*ty),ya=(y0%L)*L,yb=((y0+1)%L)*L;
      for(let x=0;x<S;x++){const fx=x/c,x0=Math.floor(fx),tx=fx-x0,sx=tx*tx*(3-2*tx),xa=x0%L,xb=(x0+1)%L;const a=g[ya+xa],b=g[ya+xb],e=g[yb+xa],d=g[yb+xb],top=a+(b-a)*sx;out[y*S+x]=top+((e+(d-e)*sx)-top)*sy;}}return out;};
  const stamp=(A,cx,cy,r,h,pw)=>{const r0=Math.ceil(r);for(let dy=-r0;dy<=r0;dy++)for(let dx=-r0;dx<=r0;dx++){const q=(dx*dx+dy*dy)/(r*r);if(q>=1)continue;const v=h*Math.pow(1-q,pw),k=((cy+dy+S)%S)*S+((cx+dx+S)%S);if(v>A[k])A[k]=v;}};
  const A=new Float32Array(N);
  if(kind===0){const n=vnoise(32);for(let i=0;i<N;i++)A[i]=0.12+0.18*n[i];/* (the soil between the tufts) */
    for(let i=0;i<190;i++){const cx=Math.floor(rnd()*S),cy=Math.floor(rnd()*S),r=6+rnd()*9,h=0.45+rnd()*0.25;stamp(A,cx,cy,r,h,1.4);
      for(let j=0;j<20;j++){const a=rnd()*6.283,d=Math.sqrt(rnd())*r;stamp(A,Math.round(cx+Math.cos(a)*d),Math.round(cy+Math.sin(a)*d),1.1+rnd()*1.3,h+0.12+rnd()*0.35*(1-d/r),0.8);}}}
  else{const n=vnoise(16),m=vnoise(64);for(let i=0;i<N;i++)A[i]=0.15+0.2*n[i]+0.1*m[i];for(let i=0;i<1400;i++)stamp(A,Math.floor(rnd()*S),Math.floor(rnd()*S),1.2+rnd()*2.6,0.5+rnd()*0.5,0.6);}/* (gravel, rounded) */
  let lo=1e9,hi=-1e9;for(let i=0;i<N;i++){lo=Math.min(lo,A[i]);hi=Math.max(hi,A[i]);}const k=255/Math.max(hi-lo,1e-6),u8=new Uint8Array(N);for(let i=0;i<N;i++)u8[i]=Math.round((A[i]-lo)*k);return u8;}
/* a canvas detail texture (core.js toTex) remade as a data texture with a height map in its alpha; the same picture, the same filters */
export function natPack(t,kind){try{const c=t.image,S=c.width;if(!c.getContext||c.height!==S)return t;const px=c.getContext('2d').getImageData(0,0,S,S).data,H=heights(kind,S),D=new Uint8Array(S*S*4);
    for(let y=0;y<S;y++){const sr=(S-1-y)*S*4,dr=y*S*4;for(let x=0;x<S*4;x+=4){D[dr+x]=px[sr+x];D[dr+x+1]=px[sr+x+1];D[dr+x+2]=px[sr+x+2];D[dr+x+3]=H[y*S+(x>>2)];}}/* (rows reversed: the canvas went up flipped) */
    const d=new THREE.DataTexture(D,S,S);d.wrapS=t.wrapS;d.wrapT=t.wrapT;d.magFilter=t.magFilter;d.minFilter=t.minFilter;d.anisotropy=t.anisotropy;d.generateMipmaps=true;d.needsUpdate=true;t.dispose();c.width=c.height=1;return d;
  }catch(e){console.warn('[nature ground] pack failed',e);return t;}}

/* a separable box blur of a byte map, r cells each way (running sums) */
function blur8(A,W,H,r){const T=new Uint8Array(A.length),n=2*r+1;
  for(let j=0;j<H;j++){const o=j*W;let s=0;for(let i=-r;i<=r;i++)s+=A[o+Math.min(W-1,Math.max(0,i))];for(let i=0;i<W;i++){T[o+i]=(s/n+0.5)|0;s+=A[o+Math.min(W-1,i+r+1)]-A[o+Math.max(0,i-r)];}}
  for(let i=0;i<W;i++){let s=0;for(let j=-r;j<=r;j++)s+=T[Math.min(H-1,Math.max(0,j))*W+i];for(let j=0;j<H;j++){A[j*W+i]=(s/n+0.5)|0;s+=T[Math.min(H-1,j+r+1)*W+i]-T[Math.max(0,j-r)*W+i];}}return A;}

const trunkR=t=>Math.min(0.34,Math.max(0.13,0.021*Math.max(4,(t.h||6)*1.2)));
const crownR=t=>(t.r||2)*1.05;

/* the maps in wkTex's spare channels (called by world.js buildGround right after it makes wkTex, before its upload) */
export function natMask(wkTex,c){try{const t0=performance.now();const {GW,GH,MASK,M,COB,SF}=c,N=GW*GH,wk=wkTex.image.data;if(!wk||wk.length<N*4)return;
    NAT.wk=wkTex;NAT.ctx=c;
    const park=k=>{const m=MASK[k];if(m===M.PARK)return true;if(m===M.ROAD||m===M.BLD||m===M.WATER)return false;const s=COB[k];return s===SF.GRASS||s===SF.MULCH||s===SF.DUST;};
    const Z=new Uint8Array(N);for(let k=0;k<N;k++)Z[k]=park(k)?255:0;blur8(Z,GW,GH,3);for(let k=0;k<N;k++)Z[k]=Math.min(255,Z[k]*3);blur8(Z,GW,GH,2);/* (the areas and 5 m round them, soft-edged) */
    const O=new Uint8Array(N);for(let k=0;k<N;k++)O[k]=MASK[k]===M.BLD?255:0;blur8(O,GW,GH,2);/* (a wall's foot: the share of building within 2 m) */
    for(let j=0;j<GH;j++){const ro=(GH-1-j)*GW;for(let i=0;i<GW;i++){const k=j*GW+i,o=(ro+i)*4;const oc=MASK[k]===M.BLD?0:Math.min(255,O[k]*1.9);wk[o+1]=128-(oc>>1);wk[o+2]=0;wk[o+3]=Z[k];}}
    const nd=desireLines(c,wk);
    if(!Q.lowDev){NAT.baseG=new Uint8Array(N);for(let k=0;k<N;k++)NAT.baseG[k]=wk[k*4+1];}/* (the lines and walls kept, to lay the trees and benches again once they are final) */
    const nt=paintTrees(c.TREES,c.models,wk);
    wkTex.needsUpdate=true;NAT.on.value=1;NAT.stat={ms:Math.round(performance.now()-t0),desire:nd,trees:nt};console.info('[nature ground] masks',NAT.stat);
  }catch(e){NAT.on.value=0;console.warn('[nature ground] masks failed',e);}}

/* desire lines: where two paths meet at a corner, people cut it across the lawn; a worn strip from one arm to the other, bowed toward the
   corner, wherever it runs over grass */
function desireLines(c,wk){const {GW,GH,X0,Z0,MASK,M,COB,SF}=c;const roads=(c.roads||[]).filter(r=>!(r.sk&&window.__paths&&window.__paths.on)&&/* (the poured paths wear no dirt line: paths.js) */r.p&&r.p.length>=2&&/^(footway|path|pedestrian|cycleway|track|steps)$/.test(r.k));
  const cellK=(x,z)=>{const i=Math.floor(x-X0),j=Math.floor(z-Z0);return i<0||j<0||i>=GW||j>=GH?-1:j*GW+i;};
  const grass=(x,z)=>{const k=cellK(x,z);return k>=0&&COB[k]===SF.GRASS&&MASK[k]!==M.ROAD&&MASK[k]!==M.BLD&&MASK[k]!==M.WATER;};
  /* the arms out of each junction: every vertex where two or more paths meet (within 1.2 m) */
  const H=new Map(),key=(x,z)=>Math.round(x/2)*100003+Math.round(z/2);
  for(const r of roads){const P=r.p;for(let i=0;i<P.length;i++){const arms=[];if(i>0)arms.push(P[i-1]);if(i<P.length-1)arms.push(P[i+1]);const kk=key(P[i][0],P[i][1]);let L=H.get(kk);if(!L)H.set(kk,L=[]);L.push({x:P[i][0],z:P[i][1],arms,r,i});}}
  const armDir=(e,q)=>{const dx=q[0]-e.x,dz=q[1]-e.z,l=Math.hypot(dx,dz);return l<0.5?null:[dx/l,dz/l,l];};
  let n=0;const seen=new Set();
  for(const L of H.values()){const J=L[0];/* (a junction, or one path's own sharp bend) */const dirs=[];for(const e of L){if(Math.hypot(e.x-J.x,e.z-J.z)>1.2)continue;for(const q of e.arms){const d=armDir(e,q);if(d)dirs.push(d);}}
    if(dirs.length<2)continue;dirs.sort((a,b)=>Math.atan2(a[1],a[0])-Math.atan2(b[1],b[0]));
    for(let a=0;a<dirs.length;a++){const A=dirs[a],B=dirs[(a+1)%dirs.length];let ang=Math.atan2(B[1],B[0])-Math.atan2(A[1],A[0]);if(ang<=0)ang+=Math.PI*2;
      if(ang<0.75||ang>2.0)continue;/* (a corner of 43-115 degrees: sharper is a fork, wider is nearly straight on) */
      const sk=Math.round(J.x)*7919+Math.round(J.z)*31+a;if(seen.has(sk))continue;seen.add(sk);
      const hsh=Math.abs(Math.sin(J.x*12.9898+J.z*78.233)*43758.5453)%1;if(hsh<0.25)continue;/* (not every corner is cut) */
      const la=Math.min(A[2]*0.9,4.5+hsh*4),lb=Math.min(B[2]*0.9,4.5+((hsh*7)%1)*4);if(la<3||lb<3)continue;
      const ax=J.x+A[0]*la,az=J.z+A[1]*la,bx=J.x+B[0]*lb,bz=J.z+B[1]*lb,cx=J.x+((ax+bx)/2-J.x)*0.45,cz=J.z+((az+bz)/2-J.z)*0.45;/* (bowed toward the corner) */
      let on=0,tot=0;for(let s=0.25;s<=0.75;s+=0.125){const u=1-s,x=u*u*ax+2*u*s*cx+s*s*bx,z=u*u*az+2*u*s*cz+s*s*bz;tot++;if(grass(x,z))on++;}if(on<tot*0.7)continue;
      const wd=0.55+hsh*0.35;for(let s=0;s<=1;s+=0.02){const u=1-s,x=u*u*ax+2*u*s*cx+s*s*bx,z=u*u*az+2*u*s*cz+s*s*bz,end=Math.min(1,Math.min(s,1-s)*5);/* (fading out where it meets the paths) */
        for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const k=cellK(x+dx,z+dz);if(k<0)continue;const cx2=X0+(k%GW)+0.5,cz2=Z0+((k/GW)|0)+0.5,d=Math.hypot(cx2-x,cz2-z);const v=Math.max(0,1-d/(wd+0.9))*(0.75+0.25*end);if(v<=0)continue;
          const o=(((GH-1-((k/GW)|0))*GW)+(k%GW))*4,g=128+Math.round(v*127);if(g>wk[o+1])wk[o+1]=g;}}
      n++;if(NAT.dl.length<200)NAT.dl.push([+((ax+bx)/4+cx/2).toFixed(1),+((az+bz)/4+cz/2).toFixed(1)]);}}
  return n;}

/* the canopies (B) and the worn earth round the trunks and under the benches (G above 128) */
function paintTrees(TREES,models,wk){const c=NAT.ctx;if(!c||!TREES)return 0;const {GW,GH,X0,Z0}=c;let n=0;
  const put=(x,z,R,fn)=>{const i0=Math.floor(x-R-X0),i1=Math.ceil(x+R-X0),j0=Math.floor(z-R-Z0),j1=Math.ceil(z+R-Z0);for(let j=Math.max(0,j0);j<=Math.min(GH-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(GW-1,i1);i++){const d=Math.hypot(X0+i+0.5-x,Z0+j+0.5-z);if(d<R)fn(((GH-1-j)*GW+i)*4,d);}};
  for(const t of TREES){if(!isFinite(t.x)||!isFinite(t.z))continue;const cr=crownR(t),k=t.t===1?0.55:t.t===2?0.3:0.95,tr=trunkR(t);n++;
    put(t.x,t.z,cr*1.1,(o,d)=>{const q=Math.min(1,d/(cr*1.1)),v=Math.round(255*k*Math.pow(1-q*q,1.4));if(v>wk[o+2])wk[o+2]=v;});
    put(t.x,t.z,tr+1.1,(o,d)=>{const v=128+Math.round(95*Math.min(1,(tr+1.1-d)/0.9));if(v>wk[o+1])wk[o+1]=v;});}
  for(const m of models||[]){if(!/bench/.test(m.k||''))continue;const s=Math.sin(m.ry||0),co=Math.cos(m.ry||0);
    for(let j=Math.floor(m.z-2-Z0);j<=Math.ceil(m.z+2-Z0);j++)for(let i=Math.floor(m.x-2-X0);i<=Math.ceil(m.x+2-X0);i++){if(i<0||j<0||i>=GW||j>=GH)continue;const dx=X0+i+0.5-m.x,dz=Z0+j+0.5-m.z,u=dx*co-dz*s,v=dx*s+dz*co;/* (u along the seat, v across) */
      const q=(u/1.6)**2+(v/1.25)**2;if(q>=1)continue;const o=((GH-1-j)*GW+i)*4,g=128+Math.round(105*(1-q));if(g>wk[o+1])wk[o+1]=g;}}
  return n;}

/* once the trees are final (world.js, after cleanTrees): the canopies and worn rings laid again, and the near-tree grid */
export function natTrees(TREES,models){try{const t0=performance.now();NAT.grid=new Map();
    for(const t of TREES){if(!isFinite(t.x)||!isFinite(t.z))continue;const kk=Math.floor(t.x/16)*65536+Math.floor(t.z/16);let L=NAT.grid.get(kk);if(!L)NAT.grid.set(kk,L=[]);L.push([t.x,t.z,trunkR(t),crownR(t)]);}
    const W=NAT.wk,c=NAT.ctx,wk=W&&W.image&&W.image.data;
    if(wk&&c&&NAT.baseG&&NAT.on.value){const N=c.GW*c.GH;for(let k=0;k<N;k++){wk[k*4+1]=NAT.baseG[k];wk[k*4+2]=0;}paintTrees(TREES,models,wk);W.needsUpdate=true;NAT.baseG=null;}
    NAT.fx=1e9;hookFrame();console.info('[nature ground] trees',TREES.length,Math.round(performance.now()-t0),'ms');
  }catch(e){console.warn('[nature ground] trees failed',e);}}

/* the trees nearest a point 12 m ahead of the camera, into the uniforms (only when that point has moved 2 m) */
const _f=new THREE.Vector3();
function natFrame(cam){if(!NAT.grid||Q.low)return;cam.getWorldDirection(_f);const fl=Math.hypot(_f.x,_f.z)||1;const fx=cam.position.x+_f.x/fl*12,fz=cam.position.z+_f.z/fl*12;
  if((fx-NAT.fx)**2+(fz-NAT.fz)**2<4)return;NAT.fx=fx;NAT.fz=fz;const L=[];const gx=Math.floor(fx/16),gz=Math.floor(fz/16);
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const C=NAT.grid.get((gx+a)*65536+gz+b);if(!C)continue;for(const t of C){const d=(t[0]-fx)**2+(t[1]-fz)**2;if(d<44*44)L.push([d,t]);}}
  L.sort((p,q)=>p[0]-q[0]);const U=NAT.nt.value;for(let i=0;i<NT;i++){const t=L[i]&&L[i][1];if(t)U[i].set(t[0],t[1],t[2],t[3]);else U[i].set(1e5,1e5,0.2,0);}}
let hooked=false;
function hookFrame(){if(hooked)return;hooked=true;const prev=scene.onBeforeRender;scene.onBeforeRender=function(r,s,cam,rt){if(prev)prev.call(this,r,s,cam,rt);if(cam===camera)natFrame(cam);};}

/* the shader: world.js gm.onBeforeCompile calls this last. It only adds: functions before main, a block before the detail is laid
   (vec3 detl=), a block before the specular map, a bump after the normal maps. Anything it needs missing (the ground's shader changed
   shape): it leaves the ground as it is */
const NEED=['vec3 detl=','float idM=','sdfOn','i00','o00','i11','o11','wAl','frm','vMUv','wkT','grassT','dustT','settT','paveT','dressT','#include <specularmap_fragment>','#include <normal_fragment_maps>','void main() {'];
export function natGround(sh){try{const fs=sh.fragmentShader;const miss=NEED.filter(s=>!fs.includes(s));if(!/[,\s]sb=/.test(fs))miss.push('sb');if(miss.length){console.warn('[nature ground] shader changed, left plain:',miss.join(' '));return;}
    Object.assign(sh.uniforms,{uNT:NAT.nt,uNatOn:NAT.on,uNatK:NAT.k});
    const LO=Q.low?'#define NG_LO\n':'';
    sh.fragmentShader=fs.replace('void main() {',LO+FUNCS+'\nvoid main() {').replace('vec3 detl=',PRE+'vec3 detl=').replace('#include <specularmap_fragment>',POST+'\n#include <specularmap_fragment>').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+BUMP);
  }catch(e){console.warn('[nature ground] shader failed',e);}}

const FUNCS=`
#define NG_NT ${NT}
uniform vec4 uNT[NG_NT];uniform float uNatOn;uniform vec4 uNatK;
float ngZone=0.0,ngWear=0.0,ngOcc=0.0,ngCan=0.0,ngWv=0.5,ngHm=0.0,ngH=1.0,ngTD=1e4,ngTR=0.2,ngVD=0.0,ngPI=-1.0,ngSs=0.0,ngSr=0.0,ngDK=0.0,ngDS=1.0,ngLod=0.0,ngClov=0.0,ngEP=0.0,ngEL=0.0;
vec2 ngTC=vec2(1e5),ngGX=vec2(0.0),ngGY=vec2(0.0),ngAX=vec2(0.0),ngAY=vec2(0.0),ngP=vec2(0.0);
mat2 ngRot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ngHash(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/* the turbulence: value noise, its fractal sum, and the folded (turbulent) sum with its sharp creases */
float ngVN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ngHash(i),ngHash(i+vec2(1.0,0.0)),f.x),mix(ngHash(i+vec2(0.0,1.0)),ngHash(i+vec2(1.0,1.0)),f.x),f.y);}
float ngFbm(vec2 p){return ngVN(p)*0.65+ngVN(ngRot(1.1)*p*2.03+7.1)*0.35;}
float ngTurb(vec2 p){return abs(ngVN(p)*2.0-1.0)*0.65+abs(ngVN(ngRot(0.7)*p*2.1+5.3)*2.0-1.0)*0.35;}
/* roots: five to seven from the trunk's flare, each its own length, tapering, wandering a little */
float ngRoot(vec2 p){vec2 d=p-ngTC;float r=length(d),R=ngTR;if(r>R+2.0)return 0.0;float s=ngHash(ngTC),n=5.0+floor(s*3.0);
  float a=atan(d.y,d.x)+0.22*sin(r*2.7+s*31.0);float aa=a*n/6.2832+s*13.0,k=mod(floor(aa),n),f=fract(aa)-0.5;
  float len=0.6+1.1*ngHash(ngTC+k*1.7),u=clamp((r-R)/len,0.0,1.0),w=mix(0.17,0.045,u)*(0.75+0.5*ngHash(ngTC+k*3.1));
  float x=min(abs(f)*6.2832*max(r,0.05)/n/w,1.0);
  return clamp(max(sqrt(1.0-x*x)*(1.0-u*u)*0.9,0.8*exp(-max(r-R,0.0)/0.3)),0.0,1.0);}
/* the height (0 low, 1 high) of the ground's relief at world p (aligned frame pa), for the kind picked in ngPI */
float ngHt(vec2 p,vec2 pa){float h=1.0;
  if(ngPI<0.5){vec4 t=textureLod(grassT,p/2.0,ngLod);h=clamp(t.a*0.75+t.g*0.45-0.12,0.0,1.0);}
  else if(ngPI<1.5){vec4 t=textureLod(dustT,p/3.0,ngLod);h=clamp(t.a*0.8+t.r*0.4-0.15,0.0,1.0);}
  else if(ngPI<2.5)h=textureLod(dustT,p/1.2,ngLod).a;
  else if(ngPI<3.5)h=smoothstep(0.24,0.5,dot(textureLod(settT,pa/1.6,ngLod).rgb,vec3(0.333)));
  else if(ngPI<4.5)h=smoothstep(0.36,0.56,dot(textureLod(paveT,pa/2.4,ngLod).rgb,vec3(0.333)));
  else{vec2 q=pa/ngDS,f=fract(q);h=smoothstep(0.2,0.45,dot(textureLod(dressT,vec2((ngDK+0.004+f.x*0.992)/6.0,f.y),ngLod).rgb,vec3(0.333)));}
  if(ngSr>0.0)h=(h*ngSs+ngRoot(p)*ngSr)/(ngSs+ngSr);
  return h;}
/* the lawn and the paths laid again in the nature areas: no tiling, turbulence at three scales, lush and dry, clover */
vec3 ngDetail(float id,vec2 w){vec3 c=surfDetail(id,w);if(ngZone<0.01)return c;
  if(id>6.5&&id<7.5){float tb=ngTurb(w/8.0),pa=ngFbm(ngRot(0.9)*w/4.5+0.37),pb=ngVN(ngRot(2.1)*w/27.0+0.71),pc=ngVN(w/71.0+3.3);
    float turb=tb*0.55+pb*0.25+pc*0.3;
    if(uNatK.w>0.5){vec3 g2=texture2D(grassT,ngRot(1.3)*w/2.7+0.5).rgb*mix(0.85,1.1,texture2D(grassT,w/23.0).g);c=mix(c,g2,smoothstep(0.38,0.62,pa)*ngZone);}
    float dry=smoothstep(0.42,0.85,turb+0.25*(pc-0.5));
    c*=mix(vec3(1.0),mix(vec3(0.9,1.06,0.9),vec3(1.14,1.04,0.76),dry),ngZone);
    c*=mix(1.0,0.84+0.3*pb,ngZone);
    if(uNatK.w>0.5)ngClov=smoothstep(0.6,0.7,ngFbm(ngRot(0.4)*w/3.3+0.13)+0.15*(tb-0.5))*(1.0-ngWear)*ngZone;
    c=mix(c,c*vec3(0.76,1.0,0.98)+vec3(0.0,0.025,0.02),ngClov*0.85);}
  else if(id>4.5&&id<5.5)c*=mix(1.0,(0.84+0.32*ngTurb(w/6.0))*(0.9+0.2*texture2D(dustT,ngRot(1.1)*w/1.1).a),ngZone);
  else if(id>7.5&&id<8.5)c*=mix(1.0,0.85+0.3*ngTurb(w/5.0),ngZone);
  else if((id>1.5&&id<4.5)||(id>9.5&&id<14.5))c*=mix(1.0,0.86+0.26*ngVN(w/5.3),ngZone*0.8);/* (a park's paving weathers in patches too) */
  return c;}
vec3 ngLeaf(float h){return h<0.3?vec3(0.50,0.34,0.12):h<0.55?vec3(0.36,0.23,0.10):h<0.72?vec3(0.52,0.21,0.08):h<0.88?vec3(0.60,0.48,0.15):vec3(0.30,0.26,0.17);}
`;

const PRE=`
vec2 ngOff=vec2(0.0);
ngGX=dFdx(vW);ngGY=dFdy(vW);ngAX=dFdx(wAl);ngAY=dFdy(wAl);ngVD=length(vViewPosition);
{vec4 nm=texture2D(wkT,vMUv);ngZone=nm.a*uNatOn;float gq=nm.g*2.0-1.0;ngWear=max(gq,0.0);ngOcc=max(-gq,0.0);ngCan=nm.b;ngWv=nm.r;}
if(ngZone>0.01){
  /* the borders: a path's edge against the lawn, the lawn's edge against a path */
  if(sdfOn){float sbc=max(sb,0.0);bool lawn=abs(id-7.0)<0.5;
    float g7=(abs(i00-7.0)<0.5||abs(i10-7.0)<0.5||abs(i01-7.0)<0.5||abs(i11-7.0)<0.5||(abs(i00-idM)<0.5&&abs(o00-7.0)<0.5)||(abs(i10-idM)<0.5&&abs(o10-7.0)<0.5)||(abs(i01-idM)<0.5&&abs(o01-7.0)<0.5)||(abs(i11-idM)<0.5&&abs(o11-7.0)<0.5))?1.0:0.0;
    if(!lawn&&id>0.5&&id<15.5)ngEP=g7*exp(-sbc/0.16);
    if(lawn){float o=(abs(i00-idM)<0.5)?o00:(abs(i10-idM)<0.5)?o10:(abs(i01-idM)<0.5)?o01:o11;bool hard=(o>1.5&&o<6.5)||o>9.5;ngEL=hard?exp(-sbc/0.35):0.0;}}
  if(id>0.5&&id<1.5&&ngWv<0.5)ngEP=max(ngEP,smoothstep(0.3,0.49,ngWv));/* (the gutter by a kerb) */
  #ifndef NG_LO
  if(ngVD<32.0){for(int i=0;i<NG_NT;i++){vec4 t=uNT[i];vec2 d=vW-t.xy;float r2=dot(d,d);if(r2<ngTD){ngTD=r2;ngTC=t.xy;ngTR=t.z;}}ngTD=sqrt(ngTD);}
  /* relief: parallax occlusion mapping, near only */
  if(ngVD<25.0&&uNatK.x>0.5){float S=0.0;
    if(id>6.5&&id<7.5){ngPI=0.0;S=0.05;}else if(id>4.5&&id<5.5){ngPI=1.0;S=0.02;}else if(id>7.5&&id<8.5){ngPI=2.0;S=0.03;}
    else if(id>2.5&&id<3.5){ngPI=3.0;S=0.03;}else if(id>3.5&&id<4.5){ngPI=4.0;S=0.014;}
    else if(id>10.5&&id<14.5){ngPI=5.0;S=0.025;ngDK=id<11.5?0.0:id<12.5?1.0:id<13.5?2.0:5.0;ngDS=id<11.5?2.0:id<12.5?1.2:id<13.5?3.0:1.6;}
    float fd=(1.0-smoothstep(14.0,25.0,ngVD))*smoothstep(0.05,0.4,ngZone);
    {float tm=ngPI<0.5?128.0:ngPI<1.5?85.3:ngPI<2.5?213.0:ngPI<3.5?160.0:ngPI<4.5?106.7:256.0/ngDS;ngLod=max(log2(max(max(length(ngGX),length(ngGY))*tm,1e-4)),0.0);}/* (one plain trilinear fetch a step, at the pixel's own mip: no anisotropic taps in the loop) */
    ngSs=S;ngSr=(ngPI>-0.5&&ngPI<2.5&&ngTD<ngTR+2.0)?0.1:0.0;float St=(ngSs+ngSr)*fd;
    if(St>0.001){vec3 V=normalize(cameraPosition-vec3(vW.x,vWY,vW.y));float vy=max(V.y,0.25);vec2 dir=-V.xz/vy*St;
      mat2 Ra=mat2(frm.z,-frm.w,frm.w,frm.z);
      float N=floor(mix(10.0,4.0,vy)),dl=1.0/N,dep=0.0;vec2 dO=dir*dl,o=vec2(0.0);float h=ngHt(vW,wAl),hp=h;
      for(int i=0;i<10;i++){if(float(i)>=N||dep>=1.0-h)break;hp=h;o+=dO;dep+=dl;h=ngHt(vW+o,wAl+Ra*o);}
      if(dep>0.0){float af=(1.0-h)-dep,bf=(1.0-hp)-(dep-dl),wq=clamp(af/min(af-bf,-1e-5),0.0,1.0);o=mix(o,o-dO,wq);dep-=dl*wq;}
      ngOff=o;ngH=1.0-dep*fd;ngHm=(1.0-dep)*St;}}
  #endif
}
vec2 ngW=vW+ngOff;wAl+=vec2(frm.z*ngOff.x+frm.w*ngOff.y,-frm.w*ngOff.x+frm.z*ngOff.y);ngP=ngW;
#define vW ngW
#define surfDetail(a,b) ngDetail(a,b)
`;

const POST=`
if(ngZone>0.01){vec2 p=ngP;float lawn=(id>6.5&&id<7.5)?1.0:0.0,soft=(id>4.5&&id<9.5)?1.0:0.0;
  float lum=dot(diffuseColor.rgb,vec3(0.3,0.59,0.11)),key=clamp(lum/0.15,0.5,1.6);
  float fw=length(ngGX)+length(ngGY),sharp=1.0-smoothstep(0.012,0.05,fw);/* (metres a pixel: fine patterns give way to their average) */
  #ifdef NG_LO
  sharp=0.0;
  #endif
  vec4 nB=texture2D(dustT,p/1.6),nA=vec4(0.0,0.0,0.0,ngFbm(p/1.9));/* (nB.a: crumbs of soil; nA.a: the ragged edges) */
  /* worn earth: desire lines, benches, round the trunks, the lawn's trodden edge */
  float wr=max(ngWear,ngEL*0.6);
  #ifndef NG_LO
  wr=max(wr,(1.0-smoothstep(ngTR+0.3,ngTR+1.2,ngTD))*0.85);
  #endif
  float wm=smoothstep(0.3,0.7,wr*1.15+(nA.a-0.5)*0.8+(nB.a-0.5)*0.25)*lawn;
  vec3 soil=vec3(0.27,0.21,0.15)*(0.72+0.5*nB.a)*key;
  diffuseColor.rgb=mix(diffuseColor.rgb,soil,wm*ngZone);
  /* clover in flower: small white heads, near only */
  #ifndef NG_LO
  if(ngClov>0.05&&ngVD<10.0){vec2 q=p/0.11,ci=floor(q),f=fract(q)-0.5-(vec2(ngHash(ci+5.0),ngHash(ci+9.0))-0.5)*0.5;float fl=(1.0-smoothstep(0.1,0.16,length(f)))*step(ngHash(ci+71.0),0.1*ngClov)*(1.0-smoothstep(6.0,10.0,ngVD));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.78,0.78,0.72)*key*0.8,fl*ngZone*(1.0-wm));}
  #endif
  /* grass creeping over a soft path's edge */
  if(id>4.5&&id<5.5&&ngEP>0.0){float cr=smoothstep(0.5,0.8,ngEP+(nA.a-0.5)*0.9);vec3 gc=texture2D(grassT,p/2.0).rgb*vec3(0.17,0.30,0.12)*1.3*key;diffuseColor.rgb=mix(diffuseColor.rgb,gc,cr*ngZone);}
  /* moss: in the shade of the crowns and walls, round the trunks, and in the joints of the setts and pavers */
  float ms=clamp(ngCan*0.55+ngOcc*0.9,0.0,1.0);
  #ifndef NG_LO
  ms=max(ms,(1.0-smoothstep(ngTR+0.2,ngTR+1.6,ngTD))*0.7);
  #endif
  ms*=smoothstep(0.35,0.65,ngVN(p/1.7)+0.2*(nB.a-0.5));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.17,0.24,0.07)*key,ms*0.45*lawn*(1.0-wm)*ngZone);
  if(ngPI>2.5&&ngH<0.99){float jt=1.0-smoothstep(0.1,0.5,ngH);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.10,0.15,0.05)*key*0.9,jt*0.55*ngZone*(0.5+0.5*nA.a));}
  /* leaf litter under the crowns: single leaves near, their colour far */
  float lit=ngCan*uNatK.y*(soft>0.5?1.0:0.22);
  lit*=smoothstep(0.2,0.6,(ngVN(p/1.3)*0.55+ngVN(ngRot(0.8)*p/4.1)*0.45)*0.8+ngCan*0.45);/* (ragged, patchy, no disc's edge) */
  if(lit>0.01){diffuseColor.rgb*=mix(vec3(1.0),vec3(0.9,0.86,0.76),lit*0.5*ngZone);
    float cov=0.0;vec3 lc=vec3(0.0);
    #ifndef NG_LO
    if(sharp>0.0){for(int k=0;k<2;k++){vec2 q=ngRot(float(k)*1.7)*p/0.075+float(k)*13.1;vec2 ci=floor(q),f=fract(q)-0.5;float hs=ngHash(ci);
      vec2 d=ngRot(hs*31.4)*(f-(vec2(ngHash(ci+3.1),ngHash(ci+7.7))-0.5)*0.4);float e=length(d*vec2(1.0,2.1));float m=(1.0-smoothstep(0.26,0.34,e))*step(hs,lit*0.85);
      lc=mix(lc,ngLeaf(ngHash(ci+11.3))*(0.85+0.3*fract(hs*7.0))*(soft>0.5?1.0:0.6),m);cov=max(cov,m);}}
    #endif
    float ca=lit*0.85*0.3;vec3 la=vec3(0.45,0.31,0.12);
    vec3 lcol=mix(la,lc,sharp*step(0.001,cov));float lk=mix(ca,cov,sharp);
    diffuseColor.rgb=mix(diffuseColor.rgb,lcol*key*0.72,lk*ngZone);}
  /* roots: bark where they break the ground */
  #ifndef NG_LO
  if(ngSr>0.0){float rt=ngRoot(p);float bk=smoothstep(0.35,0.7,rt)*soft*0.8;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.26,0.21,0.16)*(0.8+0.4*nB.a)*key,bk*ngZone*(1.0-smoothstep(14.0,25.0,ngVD)));}
  #endif
  /* ambient occlusion: the cracks and the feet of things darken */
  float ao=1.0;
  ao*=1.0-0.45*ngOcc;
  ao*=1.0-0.38*ngEP;
  ao*=1.0-0.12*ngEL*lawn;
  ao*=1.0-0.1*ngCan;
  ao*=mix(0.58,1.0,ngH);
  #ifndef NG_LO
  ao*=1.0-0.42*exp(-max(ngTD-ngTR,0.0)/0.28);
  #endif
  diffuseColor.rgb*=mix(1.0,ao,ngZone);}
`;

const BUMP=`
#ifndef NG_LO
{vec2 dH=vec2(dFdx(ngHm),dFdy(ngHm));vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp);
  if(ngZone>0.01&&ngHm>0.0){vec3 R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1);vec3 gr=sign(det)*(dH.x*R1+dH.y*R2)*uNatK.z;normal=normalize(abs(det)*normal-gr);}}
#endif
`;
