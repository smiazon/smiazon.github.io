// Real tree models for the playable area (inside the construction barriers, plus a ~60 m margin).
//   (2026-12-24, Step 2 nature, the owner: "perfect the nature vibe") THE CROWNS ARE SPRAYS NOW: see "the full crowns" below. What follows
//   here (the scans' own leaves, thinned) is the look S.noNature56 brings back, built only when it is asked for.
//   near (< 45 m): Poly Haven scans — tree_small_02, island_tree_02 (CC0, reduced in Blender: real bark + leaf cards)
//   mid  (< 260 m): the same two scans thinned (one leaf cluster in four, grown to cover; no fine branches): one family at every range
//   beyond that the procedural far trees in actors.js, recoloured to the scans' average leaf colour.
// The procedural trees stay in place until the models finish loading, then hand these trees over. A tree near a facade is
// never dropped: its crown is narrowed (columnar), not the whole tree shrunk; poplars are drawn columnar the same way.
import {THREE,TAU,S,VIBE,scene,camera,viewWedge,inWedge,wedgeMoved,barkTex,uTime,uWind} from './core.js';
import {Q} from './quality.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {TREES,inPlay} from './world.js';
import {TREE_SNOW,TREE_LEAF} from './actors.js';
import {FOL,folPatch,crownOf} from './foliage.js';import {ATLAS_AVG} from './fractaltrees.js';/* (2026-12-21, the owner: "perfect the nature vibe") */

const NEAR=Q.low?16:22,MID=Math.round(260*Q.trees),FAR=Math.round(80*Q.trees);/* (low: shorter ranges, quality.js) *//* (past FAR the mid copy thins again: every fourteenth cluster, grown to cover; a tree there is a few dozen pixels tall) */
const RT={kinds:[],lx:1e9,lz:1e9,ready:false};window.__mikoRT=RT;/* (2026-12-21, the owner: "perfect the nature vibe": a handle for measuring the trees' cost) */

function eligible(t){if(t.t!==0&&t.t!==2)return false;if(inPlay(t.x,t.z))return true;
  for(let a=0;a<TAU;a+=TAU/8)if(inPlay(t.x+Math.cos(a)*60,t.z+Math.sin(a)*60))return true;return false;}

// one model → [{geo,mat}] normalised so the trunk base sits at the origin and the tree is 1 unit tall
function prep(gltf){const root=gltf.scene;root.updateMatrixWorld(true);const parts=[];const box=new THREE.Box3();
  root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.computeBoundingBox();box.union(g.boundingBox);parts.push({g,m:o.material});});
  const h=box.max.y-box.min.y;let cx=0,cz=0,cn=0;/* centre on the trunk where it meets the ground, not the (lopsided) canopy */
  for(const {g} of parts){const pa=g.attributes.position;for(let i=0;i<pa.count;i++)if(pa.getY(i)<box.min.y+h*0.04){cx+=pa.getX(i);cz+=pa.getZ(i);cn++;}}
  if(cn){cx/=cn;cz/=cn;}else{cx=(box.min.x+box.max.x)/2;cz=(box.min.z+box.max.z)/2;}
  let kr=0;const out=parts.map(({g,m})=>{g.translate(-cx,-box.min.y,-cz).scale(1/h,1/h,1/h);g.computeBoundingSphere();{const pa=g.attributes.position;for(let i=0;i<pa.count;i++)kr=Math.max(kr,Math.hypot(pa.getX(i),pa.getZ(i)));}/* the crown's reach per unit of height */
    const leaf=/leaf|leaves|green|atlas/i.test(m.name||'')||m.transparent||m.alphaTest>0||m.alphaMode==='MASK';
    const bark=!leaf&&!m.map&&!!g.attributes.uv;/* a hand-modelled trunk in flat brown: the furrowed bark */
    const lm=new THREE.MeshLambertMaterial({map:m.map||(bark?barkTex():null),color:m.map?new THREE.Color(leaf?1.45:1.25,leaf?1.45:1.25,leaf?1.4:1.25):bark?new THREE.Color(0xd0c0b0):(m.color||new THREE.Color(0x556644)),emissive:leaf?0x0b120a:0x0a0806,vertexColors:!!g.attributes.color,
      alphaTest:leaf?0.45:0,side:leaf?THREE.DoubleSide:THREE.FrontSide,transparent:false});
    if(lm.map)lm.map.colorSpace=THREE.SRGBColorSpace;if(leaf&&FOL.off)windCrown(lm);/* (foliage.js carries the sway now: loadRealTrees) */return {geo:g,mat:lm,leaf,name:m.name||'',img:leaf&&m.map?m.map.image:null};});out.kr=kr;return out;}
/* the crowns lean and stir in the shared wind (core.js uWind, steered by wow.js): only above the old breeze (uWind.z 0.5), so with the wind off they
   stand as still as ever. The scan is one unit tall, so the bend grows with the square of the height up the tree; each tree its own phase */
function windCrown(m){m.onBeforeCompile=sh=>{sh.uniforms.uTime=uTime;sh.uniforms.uWind=uWind;sh.vertexShader='uniform float uTime;uniform vec4 uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {float wk=max(uWind.z-0.5,0.0)*2.0;if(wk>0.0){
  #ifdef USE_INSTANCING
  float ph=instanceMatrix[3].x*0.37+instanceMatrix[3].z*0.23;vec3 lw=normalize(transpose(mat3(instanceMatrix))*vec3(uWind.x,0.0,uWind.y));/* (the wind's heading in the tree's own turned frame) */
  #else
  float ph=0.0;vec3 lw=vec3(uWind.x,0.0,uWind.y);
  #endif
  float y2=position.y*position.y,g=0.55+0.45*sin(uTime*0.9+ph)*sin(uTime*0.37+ph*1.7);transformed.xz+=lw.xz*wk*y2*0.03*g;transformed.xz+=vec2(sin(uTime*2.3+ph+position.x*9.0),cos(uTime*1.9+ph+position.z*9.0))*wk*position.y*0.004;}}`);};m.customProgramCacheKey=()=>'windCrown';}
// the mid-range copy of a scan: every keep-th leaf cluster (connected card group), each grown by 'grow' about its centre to
// cover the gaps; the thin branch mesh left out (unseen past 45 m). Bark and leaf materials are shared with the near copy.
function thin(parts,keep,grow,branches=false){const out=[];for(const p of parts){if(!p.leaf){if(!branches&&/branch/i.test(p.name))continue;out.push(p);continue;}
    const g=p.geo,pa=g.attributes.position,N=pa.count,idx=g.index?g.index.array:null;if(!idx){out.push(p);continue;}
    const par=new Int32Array(N);for(let i=0;i<N;i++)par[i]=i;const fd=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
    for(let i=0;i<idx.length;i+=3){const a=fd(idx[i]),b=fd(idx[i+1]),c=fd(idx[i+2]);par[b]=a;par[fd(c)]=a;}
    const cid=new Map();let nc=0;const comp=new Int32Array(N);for(let i=0;i<N;i++){const r=fd(i);let c=cid.get(r);if(c===undefined){c=nc++;cid.set(r,c);}comp[i]=c;}
    const cx=new Float32Array(nc),cy=new Float32Array(nc),cz=new Float32Array(nc),cn=new Float32Array(nc);for(let i=0;i<N;i++){const c=comp[i];cx[c]+=pa.getX(i);cy[c]+=pa.getY(i);cz[c]+=pa.getZ(i);cn[c]++;}
    const ng=g.clone(),np=ng.attributes.position;for(let i=0;i<N;i++){const c=comp[i];if(c%keep)continue;const ox=cx[c]/cn[c],oy=cy[c]/cn[c],oz=cz[c]/cn[c];np.setXYZ(i,ox+(pa.getX(i)-ox)*grow,oy+(pa.getY(i)-oy)*grow,oz+(pa.getZ(i)-oz)*grow);}
    const ki=[];for(let i=0;i<idx.length;i+=3)if(comp[idx[i]]%keep===0)ki.push(idx[i],idx[i+1],idx[i+2]);ng.setIndex(ki);ng.computeBoundingSphere();out.push({...p,geo:ng});}
  out.kr=parts.kr;return out;}
// the scans' leaf texture averaged (alpha-weighted, linear), times the tint the leaf material gives it
function leafAvg(parts){for(const p of parts){if(!p.img||!p.mat.map)continue;try{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.drawImage(p.img,0,0,64,64);const d=x.getImageData(0,0,64,64).data;let r=0,g=0,b=0,w=0;
      for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;const q=new THREE.Color().setRGB(d[i]/255,d[i+1]/255,d[i+2]/255,THREE.SRGBColorSpace);r+=q.r;g+=q.g;b+=q.b;w++;}if(w)return new THREE.Color(r/w*p.mat.color.r,g/w*p.mat.color.g,b/w*p.mat.color.b);}catch(e){}}return null;}
/* the procedural trees' shared leaf material (actors.js), found by its make-up: tinted so its average matches the scans', and given the
   scans' night glow. Done only when exactly one material fits, so nothing else in the scene is ever touched. */
function matchProcedural(avg){if(!avg)return;
  /* (2026-12-21) the fractal trees' leaf materials, listed by actors.js: carded ones carry the atlas's own colour and ~0.88 of vertex shade */
  if(TREE_LEAF.length){let r=0,g=0,b=0,n=0;for(const t of TREES){if(!t.c)continue;r+=t.c.r;g+=t.c.g;b+=t.c.b;n++;}if(!n)return;
    for(const L of TREE_LEAF){const k=1.35*(L.near?0.88:0.9)/n,tx=L.near?ATLAS_AVG:{r:1,g:1,b:1};L.m.color.setRGB(avg.r/(r*k*tx.r),avg.g/(g*k*tx.g),avg.b/(b*k*tx.b));L.m.emissive.setHex(0x0b120a);}
    console.info('[trees] fractal leaves matched to the scans:',TREE_LEAF[0].m.color.toArray().map(v=>+v.toFixed(2)).join(','));return;}
  const found=new Set();/* each near set is added wood, leaf, snow: the leaf mesh is the one just before its snow mesh */
  for(const sn of TREE_SNOW){const i=scene.children.indexOf(sn),o=i>0?scene.children[i-1]:null,m=o&&o.material;if(!o||!o.isInstancedMesh||!o.instanceColor||!m||m.type!=='MeshLambertMaterial'||!m.vertexColors||m.map||m.emissive.getHex()!==0)continue;found.add(m);}
  if(found.size!==1){console.warn('[trees] procedural leaf material not found:',found.size);return;}
  let r=0,g=0,b=0,n=0;for(const t of TREES){if(!t.c)continue;r+=t.c.r;g+=t.c.g;b+=t.c.b;n++;}if(!n)return;const k=1.35*0.9/n;/* (actors.js: instance colour t.c × 1.35, leaf shading ~0.9) */
  const [m]=found;m.color.setRGB(avg.r/(r*k),avg.g/(g*k),avg.b/(b*k));m.emissive.setHex(0x0b120a);m.needsUpdate=true;console.info('[trees] procedural leaves matched to the scans:',m.color.toArray().map(v=>+v.toFixed(2)).join(','));}

// ================================================================ the full crowns (2026-12-24, Step 2 nature, the owner: "perfect the nature vibe")
/* The scans model every leaf (24 triangles each, 250 to 800 on a tree), so a crown the frame could afford was bare sticks with a few big
   leaves. Now the leaves of the same scans are painted into sprays (twigs of some 200 leaves on one card, their own photographs, cut out by
   their own outlines), and the sprays are hung where the scan's leaves grow: gathered in clumps round the ends of the branches, on the
   clumps' skin and a little inside, with the sky between them. A clump is lit as the round mass it is (its own outward normals) and its
   heart, its underside and the inside of the crown are darker, so a tree reads as a mass with depth; foliage.js lets the sun through.
   THREE COPIES, ONE LIST: the sprays are ordered so that any first part of the list covers the crown evenly. Near a tree has them all, the
   mid copy a little under half, the far copy about a sixth, each larger. The shader does the change (a spray past the cut shrinks away, the
   rest grow to cover, all by the tree's own distance) before the copies are swapped, so nothing pops. The mid and far trunks are the scan's,
   simplified here (quadric edge collapse: 1 500 triangles to about 260 and 72), their bark's own colour in the vertices, in the leaves' draw. */
const CR56={n:Q.low?[200,110,60]:[480,215,84],s:0.1,trunk:Q.low?[180,60]:[260,72],p:0.44,
  /* the crowns' mean colour (as the town's materials hold it): a street lime and a park maple in full leaf, near each other in tone [Check] */
  col:[new THREE.Color(0.25,0.345,0.125),new THREE.Color(0.225,0.325,0.11)],rng:[[NEAR*0.4,NEAR-6],[FAR*0.56,FAR-7],[1e5,2e5]]};
const seeded=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
/* the connected pieces of a leaf mesh (a leaf each): its triangles, its middle, its size, its place in the picture */
function pieces(g){const pa=g.attributes.position,ua=g.attributes.uv,I=g.index.array,N=pa.count,par=new Int32Array(N);for(let i=0;i<N;i++)par[i]=i;const fd=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x;};
  for(let i=0;i<I.length;i+=3){const a=fd(I[i]);par[fd(I[i+1])]=a;par[fd(I[i+2])]=a;}
  const M=new Map();for(let i=0;i<I.length;i+=3){const r=fd(I[i]);let c=M.get(r);if(!c)M.set(r,c={t:[],b:new THREE.Box3(),u:[9,9,-9,-9]});c.t.push(i);for(let k=0;k<3;k++){const v=I[i+k];c.b.expandByPoint(_v.fromBufferAttribute(pa,v));const u=ua.getX(v),w=ua.getY(v);c.u[0]=Math.min(c.u[0],u);c.u[1]=Math.min(c.u[1],w);c.u[2]=Math.max(c.u[2],u);c.u[3]=Math.max(c.u[3],w);}}
  const out=[];for(const c of M.values()){c.c=c.b.getCenter(new THREE.Vector3());c.s=c.b.getSize(_v).length();out.push(c);}return out;}
const _v=new THREE.Vector3(),_w=new THREE.Vector3(),_x=new THREE.Vector3(),_y=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
/* the scan's single leaves cut out of its picture by the outline of the mesh itself, stem down, in four strengths of light */
function leafCuts(p,ps){const im=p.img,W=im.width,H=im.height,ua=p.geo.attributes.uv,I=p.geo.index.array,seen=new Map(),out=[];
  for(const c of ps){const w=c.u[2]-c.u[0],h=c.u[3]-c.u[1],ar=w*h,as=Math.max(w,h)/Math.max(1e-6,Math.min(w,h));if(ar<0.006||ar>0.085||as>3.2)continue;const k=c.u.map(v=>v.toFixed(2)).join();const o=seen.get(k);if(o){o.n++;continue;}seen.set(k,{c,w,h,n:1});}
  for(const {c,w,h} of [...seen.values()].sort((a,b)=>b.n-a.n).slice(0,8)){const side=w>h,L=(side?w*W:h*H),B=(side?h*H:w*W),LN=112,sc=LN/L,cw=Math.ceil(B*sc)+6,ch=LN+6;
    const mk=()=>{const q=document.createElement('canvas');q.width=cw;q.height=ch;return q;},m=mk(),x=m.getContext('2d');
    const put=()=>{x.setTransform(1,0,0,1,0,0);x.translate(cw/2,ch-3);if(side)x.rotate(-Math.PI/2),x.translate(0,0);x.scale(sc,sc);/* the stem's end at the foot: a leaf lying down has it at its right, one standing at its bottom */if(side)x.scale(-1,1),x.translate(-c.u[2]*W,-(c.u[1]+h/2)*H);else x.translate(-(c.u[0]+w/2)*W,-c.u[3]*H);};
    put();x.fillStyle='#fff';x.strokeStyle='#fff';x.lineWidth=1.2/sc;x.beginPath();for(const t of c.t){for(let k=0;k<3;k++){const v=I[t+k];x[k?'lineTo':'moveTo'](ua.getX(v)*W,ua.getY(v)*H);}x.closePath();}x.fill();x.stroke();x.globalCompositeOperation='source-in';x.drawImage(im,0,0);
    const v=[0.5,0.68,0.86,1].map(b=>{const q=mk(),y=q.getContext('2d');y.drawImage(m,0,0);y.globalCompositeOperation='source-atop';y.fillStyle=`rgba(8,18,10,${1-b})`;y.fillRect(0,0,cw,ch);return q;});out.push({v,w:cw,h:ch});}
  return out;}
/* the picture of the sprays: 1024 px, four of them. A twig up the middle, side twigs off it, leaves all along, the deep ones first and
   darker, the last ones in the light. What is see-through takes the leaves' mean colour, so the small mips never fringe dark */
function sprayTex(cuts,avg,seed,wide){const N=1024,T=512,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true}),rnd=seeded(seed),R=(a,b)=>a+(b-a)*rnd();
  for(let q=0;q<4;q++){const ox=(q&1)*T,oy=(q>>1)*T;x.save();x.beginPath();x.rect(ox+3,oy+3,T-6,T-6);x.clip();x.translate(ox+T/2,oy+T-26);
    const tw=[],P=[];let px=0,py=0,a=R(-0.12,0.12);const NS=9,ST=(T-120)/NS;for(let i=0;i<=NS;i++){P.push([px,py,a]);px+=Math.sin(a)*ST;py-=Math.cos(a)*ST;a+=R(-0.16,0.16)-a*0.12;}tw.push(P);
    for(let i=1;i<NS;i++)for(const sd of (rnd()<0.75?[-1,1]:[rnd()<0.5?-1:1])){const f=i/NS,L=(0.36+0.3*Math.sin(Math.PI*Math.min(1,f*1.15)))*T*R(0.55,1.02)*(1-f*0.35);let bx=P[i][0],by=P[i][1],b=P[i][2]+sd*R(0.75,1.2);const B=[],n=Math.max(2,Math.round(L/38));for(let k=0;k<=n;k++){B.push([bx,by,b]);bx+=Math.sin(b)*L/n;by-=Math.cos(b)*L/n;b+=R(-0.2,0.2)-sd*0.07;}tw.push(B);}
    x.lineCap='round';for(const B of tw){x.strokeStyle='#4a4030';x.lineWidth=B===P?4.5:2.6;x.beginPath();B.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke();}
    const LF=[];for(const B of tw)for(let k=B===P?2:0;k<B.length;k++)for(let j=0;j<(B===P||k%2?2:3);j++){const p=B[k],end=k===B.length-1;LF.push([p[0]+R(-9,9),p[1]+R(-9,9),p[2]+(end&&j===0?R(-0.3,0.3):(j&1?1:-1)*R(0.5,1.35)),R(0.4,0.68),rnd()]);}
    LF.sort((A,B)=>A[4]-B[4]);
    for(const [lx,ly,la,ls,z] of LF){const q2=cuts[Math.floor(rnd()*cuts.length)],v=q2.v[Math.min(3,Math.floor(z*3.2+R(0,1)))];if(lx<-T/2+22||lx>T/2-22||ly<-T+58||ly>6)continue;x.save();x.translate(lx,ly);x.rotate(la);x.scale(ls*wide*R(0.6,1.05),ls*R(0.72,1.05));x.drawImage(v,-q2.w/2,-q2.h+3);x.restore();}
    x.restore();}
  const im=x.getImageData(0,0,N,N),d=im.data;let r=0,g=0,b=0,w=0,lr=0,lg=0,lb=0;const lin=v=>Math.pow(v/255,2.2);
  for(let i=0;i<d.length;i+=4)if(d[i+3]>140){r+=d[i];g+=d[i+1];b+=d[i+2];w++;if(!(i%28)){lr+=lin(d[i]);lg+=lin(d[i+1]);lb+=lin(d[i+2]);}}
  r/=w;g/=w;b/=w;for(let i=0;i<d.length;i+=4){const k=d[i+3]/255;if(k<1){d[i]=d[i]*k+r*(1-k);d[i+1]=d[i+1]*k+g*(1-k);d[i+2]=d[i+2]*k+b*(1-k);}}
  const t=new THREE.DataTexture(new Uint8Array(d.buffer),N,N,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
  /* the tint that brings the picture's mean to the mean the scans' leaves had (every other green in the town is matched to it) */
  const m=w/7,tint=avg?new THREE.Color(avg.r/(lr/m),avg.g/(lg/m),avg.b/(lb/m)):new THREE.Color(1.45,1.45,1.4);return {t,tint,cover:w/N/N};}
/* the same sprays in winter: the bare twigs alone, finer ones added, a little snow lying along them. Each smaller copy of the picture (mip)
   keeps as much twig as the first: thin lines averaged away would leave the far trees bald poles */
function bareTex(seed){const N=512,T=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true}),rnd=seeded(seed),R=(a,b)=>a+(b-a)*rnd();x.lineCap='round';
  for(let q=0;q<4;q++){const ox=(q&1)*T,oy=(q>>1)*T;x.save();x.beginPath();x.rect(ox+2,oy+2,T-4,T-4);x.clip();x.translate(ox+T/2,oy+T-6);
    const twig=(px,py,a,L,w,d)=>{const n=Math.max(3,Math.round(L/14)),P=[[px,py]];for(let i=0;i<n;i++){px+=Math.sin(a)*L/n;py-=Math.cos(a)*L/n;a+=R(-0.2,0.2);P.push([px,py]);if(d&&i>0&&(d>1||i&1))for(const s of (rnd()<0.45?[-1,1]:[rnd()<0.5?-1:1]))twig(px,py,a+s*R(0.5,1.0),L*R(0.3,0.52)*(1-0.35*i/n),w*0.62,d-1);}
      const go=()=>{x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke();};x.strokeStyle='#6b5d52';x.lineWidth=Math.max(1.25,w);go();if(w>1.3){x.strokeStyle='rgba(226,232,240,0.55)';x.lineWidth=w*0.35;x.save();x.translate(-w*0.3,-w*0.3);go();x.restore();}};
    twig(0,0,R(-0.1,0.1),T-26,3.4,2);x.restore();}
  let d=x.getImageData(0,0,N,N).data,n=N;for(let i=0;i<d.length;i+=4){const k=d[i+3]/255;d[i]=d[i]*k+104*(1-k);d[i+1]=d[i+1]*k+91*(1-k);d[i+2]=d[i+2]*k+82*(1-k);}
  const M=[{data:new Uint8Array(d.buffer),width:N,height:N}],cov=(D,g)=>{let s=0;for(let i=3;i<D.length;i+=4)if(D[i]*g>115)s++;return s/(D.length/4);},c0=cov(M[0].data,1);let lod=0;
  while(n>1){const P=M[M.length-1].data===M[0].data?M[0].data:M.raw,h=n>>1,O=new Uint8Array(h*h*4);for(let y=0;y<h;y++)for(let z=0;z<h;z++)for(let k=0;k<4;k++){const a=(y*2*n+z*2)*4+k;O[(y*h+z)*4+k]=(P[a]+P[a+4]+P[a+n*4]+P[a+n*4+4]+2)>>2;}
    lod++;const W=O.slice();let lo=1,hi=12;for(let i=0;i<9;i++){const g=(lo+hi)/2;if(cov(O,g*(1+lod*0.18))<c0*0.9)lo=g;else hi=g;}for(let i=3;i<W.length;i+=4)W[i]=Math.min(255,O[i]*lo);M.raw=O;M.push({data:W,width:h,height:h});n=h;}
  const t=new THREE.DataTexture(M[0].data,N,N,THREE.RGBAFormat);t.mipmaps=M.map(m=>m);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;}
/* the clumps: where the scan's leaves gather (k-means, seeded), and a few more where its crown has a hole */
function clumpsOf(ps,K,seed){const rnd=seeded(seed),Q0=ps.filter(p=>p.s>0.012).map(p=>p.c),mid=new THREE.Vector3();for(const p of Q0)mid.add(p);mid.multiplyScalar(1/Q0.length);
  const pull=0.4;const PT=Q0.map(p=>{const k=pull*Math.max(0,Math.min(1,(p.y-0.3)/0.3));return new THREE.Vector3(p.x-mid.x*k,p.y,p.z-mid.z*k);});/* (the scans lean: their crown brought a little back over the trunk) */
  let C=[PT[Math.floor(rnd()*PT.length)].clone()];while(C.length<K){let b=null,bd=-1;for(let i=0;i<40;i++){const p=PT[Math.floor(rnd()*PT.length)];let d=1e9;for(const c of C)d=Math.min(d,p.distanceToSquared(c));if(d>bd){bd=d;b=p;}}C.push(b.clone());}
  let A=null;for(let it=0;it<9;it++){A=C.map(()=>[]);for(const p of PT){let b=0,bd=1e9;C.forEach((c,j)=>{const d=p.distanceToSquared(c);if(d<bd){bd=d;b=j;}});A[b].push(p);}C=C.map((c,j)=>{if(!A[j].length)return c;const q=new THREE.Vector3();for(const p of A[j])q.add(p);return q.multiplyScalar(1/A[j].length);});}
  const L=C.map((c,j)=>{let s=0;for(const p of A[j])s+=p.distanceToSquared(c);return {c,r:Math.max(0.092,Math.min(0.16,Math.sqrt(s/Math.max(1,A[j].length))*1.15+0.035))};});
  const bx=new THREE.Box3();for(const p of PT)bx.expandByPoint(p);const cc=bx.getCenter(new THREE.Vector3()),hs=bx.getSize(new THREE.Vector3()).multiplyScalar(0.5);cc.y+=hs.y*0.04;
  for(let n=0;n<7;n++){let b=null,bd=0;for(let i=0;i<260;i++){_v.set(rnd()*2-1,rnd()*2-1,rnd()*2-1);if(_v.lengthSq()>0.72)continue;_v.multiply(hs).add(cc);let d=1e9;for(const q of L)d=Math.min(d,_v.distanceTo(q.c)-q.r*0.6);if(d>bd){bd=d;b=_v.clone();}}if(!b||bd<0.075)break;L.push({c:b,r:Math.min(0.14,0.08+bd*0.35)});}
  return {L,cc,hs};}
/* the sprays: on each clump's skin, some inside, facing more or less outward; ordered by farthest point (any first part of the list is even) */
function sprays(CL,N,seed){const rnd=seeded(seed),{L,cc,hs}=CL,tot=L.reduce((a,q)=>a+q.r*q.r,0),out=[];const G=2.39996;
  for(const q of L){const n=Math.round(N*q.r*q.r/tot);let ph=rnd()*TAU;for(let i=0;i<n;i++){let o=null;for(let t=0;t<6;t++){const y=1-2*(i+rnd())/n,a=ph+i*G+(t?rnd()*TAU:0),h=Math.sqrt(Math.max(0,1-y*y));const d=new THREE.Vector3(Math.cos(a)*h,y,Math.sin(a)*h),k=0.36+0.62*Math.pow(rnd(),0.6),c=q.c.clone().addScaledVector(d,q.r*k);
        let inn=false;for(const u of L)if(u!==q&&c.distanceTo(u.c)<u.r*0.5){inn=true;break;}o={c,d,q,k};if(!inn)break;}
      const f=new THREE.Vector3(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize().addScaledVector(o.d,rnd()<0.45?0.95:0.12).normalize();/* the way it faces: some lie on the clump's skin, the others stand out of it like the twigs they are, so its edge is ragged and the light finds a way through */
      const u=new THREE.Vector3().copy(o.d).multiplyScalar(0.95);u.y+=0.3;u.x+=(rnd()-0.5)*0.9;u.z+=(rnd()-0.5)*0.9;u.addScaledVector(f,-u.dot(f));if(u.lengthSq()<1e-4)u.set(f.y,-f.x,0);u.normalize();
      o.f=f;o.u=u;o.s=CR56.s*(0.8+0.42*rnd())*(q.r/0.125)**0.5;o.t=Math.floor(rnd()*4);o.fl=rnd()<0.5;o.v=rnd();o.w=rnd();out.push(o);}}
  const M=out.length,D=new Float32Array(M).fill(1e9),used=new Uint8Array(M),ord=[];let cur=0;for(let i=0;i<M;i++){ord.push(out[cur]);used[cur]=1;let b=-1,bd=-1;for(let j=0;j<M;j++){if(used[j])continue;D[j]=Math.min(D[j],out[j].c.distanceToSquared(out[cur].c));const w=D[j]*(0.55+0.9*Math.min(1,_v.copy(out[j].c).sub(cc).divide(hs).length()));/* (the crown's skin first) */if(w>bd){bd=w;b=j;}}cur=b;}
  return ord;}
/* a trunk's triangles made fewer: quadric edge collapse on the welded mesh (Garland and Heckbert), to n triangles; each vertex carries the
   bark's own colour there (the picture shrunk to 64 px), so nothing depends on the picture's seams */
function fewer(p,n){const g=p.geo,pa=g.attributes.position,ua=g.attributes.uv,I=g.index?g.index.array:null,n0=I?I.length:pa.count,key=new Map(),V=[],F=[];let px=null;
  try{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.drawImage(p.mat.map.image,0,0,64,64);px=x.getImageData(0,0,64,64).data;}catch(e){}
  const at=i=>{const a=pa.getX(i),b=pa.getY(i),c=pa.getZ(i),k=Math.round(a*4e4)+','+Math.round(b*4e4)+','+Math.round(c*4e4);let v=key.get(k);if(v===undefined){key.set(k,v=V.length);let r=0.14,gg=0.11,bb=0.08;if(px&&ua){const u=Math.floor((((ua.getX(i)%1)+1)%1)*63.99),w=Math.floor((((ua.getY(i)%1)+1)%1)*63.99),o=(w*64+u)*4;const l=v=>Math.pow(v/255,2.2);r=l(px[o]);gg=l(px[o+1]);bb=l(px[o+2]);/* (by hand: the game runs with three's colour management off, so Color.setRGB would leave them display values) */}
      V.push({p:[a,b,c],c:[r,gg,bb],q:new Float64Array(10),e:new Set(),ok:true});}return v;};
  for(let i=0;i<n0;i+=3){const a=at(I?I[i]:i),b=at(I?I[i+1]:i+1),c=at(I?I[i+2]:i+2);if(a===b||b===c||a===c)continue;const f={v:[a,b,c],ok:true};for(const k of f.v)V[k].e.add(F.length);F.push(f);}
  const plane=f=>{const [A,B,C]=f.v.map(k=>V[k].p),u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],w=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];let x=u[1]*w[2]-u[2]*w[1],y=u[2]*w[0]-u[0]*w[2],z=u[0]*w[1]-u[1]*w[0];const l=Math.hypot(x,y,z);if(l<1e-14)return null;x/=l;y/=l;z/=l;return [x,y,z,-(x*A[0]+y*A[1]+z*A[2]),l*0.5];};
  const addQ=(q,P,w)=>{const [a,b,c,d]=P;q[0]+=a*a*w;q[1]+=a*b*w;q[2]+=a*c*w;q[3]+=a*d*w;q[4]+=b*b*w;q[5]+=b*c*w;q[6]+=b*d*w;q[7]+=c*c*w;q[8]+=c*d*w;q[9]+=d*d*w;};
  for(const f of F){const P=plane(f);if(P)for(const k of f.v)addQ(V[k].q,P,P[4]);}
  /* (an open rim, where a limb goes into the trunk or a cut end: held by an upright plane through it, so it does not shrink away) */
  const E=new Map();F.forEach((f,j)=>{for(let k=0;k<3;k++){const a=f.v[k],b=f.v[(k+1)%3],h=Math.min(a,b)*65536+Math.max(a,b);const e=E.get(h);if(e)e.n++;else E.set(h,{a,b,n:1,f:j});}});
  for(const e of E.values())if(e.n===1){const P=plane(F[e.f]);if(!P)continue;const A=V[e.a].p,B=V[e.b].p,d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]];let x=d[1]*P[2]-d[2]*P[1],y=d[2]*P[0]-d[0]*P[2],z=d[0]*P[1]-d[1]*P[0];const l=Math.hypot(x,y,z);if(l<1e-12)continue;x/=l;y/=l;z/=l;const R=[x,y,z,-(x*A[0]+y*A[1]+z*A[2])],w=(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])*0.5;addQ(V[e.a].q,R,w);addQ(V[e.b].q,R,w);}
  const err=(q,p2)=>{const [x,y,z]=p2;return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9];};
  const cost=(a,b)=>{const q=new Float64Array(10);for(let i=0;i<10;i++)q[i]=V[a].q[i]+V[b].q[i];const A=V[a].p,B=V[b].p,m=[(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2];let bp=A,be=err(q,A);const eb=err(q,B),em=err(q,m);if(eb<be){be=eb;bp=B;}if(em<be){be=em;bp=m;}const len=(A[0]-B[0])**2+(A[1]-B[1])**2+(A[2]-B[2])**2;return {a,b,p:bp,e:Math.max(0,be)+len*1e-9};};
  let live=F.length;const nb=k=>{const s=new Set();for(const j of V[k].e){const f=F[j];if(f.ok)for(const v of f.v)if(v!==k)s.add(v);}return s;};
  let H=[];const push=c=>{let i=H.length;H.push(c);while(i){const q=(i-1)>>1;if(H[q].e<=c.e)break;H[i]=H[q];i=q;}H[i]=c;},pop=()=>{const t=H[0],c=H.pop();if(H.length){let i=0;for(;;){let k=2*i+1;if(k>=H.length)break;if(k+1<H.length&&H[k+1].e<H[k].e)k++;if(H[k].e>=c.e)break;H[i]=H[k];i=k;}H[i]=c;}return t;};
  for(const v of V)v.g=0;for(const e of E.values()){const c=cost(e.a,e.b);c.ga=c.gb=0;push(c);}
  while(live>n&&H.length){const c=pop(),A=V[c.a],B=V[c.b];if(!A.ok||!B.ok||A.g!==c.ga||B.g!==c.gb)continue;
    const k=0.5;for(let i=0;i<3;i++)A.c[i]=A.c[i]*k+B.c[i]*(1-k);A.p=c.p.slice();for(let i=0;i<10;i++)A.q[i]+=B.q[i];B.ok=false;A.g++;
    for(const j of B.e){const f=F[j];if(!f.ok)continue;f.v=f.v.map(v=>v===c.b?c.a:v);if(f.v[0]===f.v[1]||f.v[1]===f.v[2]||f.v[0]===f.v[2]){f.ok=false;live--;}else A.e.add(j);}
    for(const v of nb(c.a)){const d=cost(c.a,v);d.ga=A.g;d.gb=V[v].g;push(d);}}
  /* out: every vertex once, its smooth normal, its colour (1.25: the near bark's own strength, prep; a little less green, as the tree's own tint adds some) */
  const id=new Map(),P=[],C=[],X=[];for(const f of F){if(!f.ok)continue;for(const k of f.v){let v=id.get(k);if(v===undefined){id.set(k,v=P.length/3);P.push(...V[k].p);const q=V[k].c;C.push(q[0]*1.25,q[1]*1.2,q[2]*1.4);}X.push(v);}}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setIndex(X);o.computeVertexNormals();return {P,C,X,N:o.attributes.normal.array};}
/* one copy of a crown: the first n sprays (a shallow pyramid each, 4 triangles, so none vanishes edge on) and, for the mid and far copies,
   the trunk. aCd: the spray's middle and its place in the list (the trunk: -1) */
const TILE=[[0,0],[0.5,0],[0,0.5],[0.5,0.5]];
function crownGeo(SP,n,CL,tr){const {cc,hs}=CL,nt=tr?tr.P.length/3:0,nv=n*5+nt,P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),C=new Uint8Array(nv*4),D=new Float32Array(nv*4),I=[];const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  for(let i=0;i<n;i++){const o=SP[i],q=o.q,h=o.s/2;_x.crossVectors(o.u,o.f).normalize();const [tu,tv]=TILE[o.t];
    for(let k=0;k<5;k++){const a=k===4?0:(k&1?1:-1),b=k===4?0:(k&2?1:-1),v=i*5+k;_w.copy(o.c).addScaledVector(_x,a*h).addScaledVector(o.u,b*h).addScaledVector(o.f,k===4?h*0.3:-h*0.12);P.set([_w.x,_w.y,_w.z],v*3);
      _y.copy(_w).sub(q.c).multiplyScalar(1/q.r);const rc=_y.length(),up=_y.y;_v.copy(_w).sub(cc).divide(hs);const re=_v.length();_v.divide(hs).normalize();_y.normalize().multiplyScalar(0.75).addScaledVector(_v,0.55);_y.y+=0.12;_y.normalize();N.set([_y.x,_y.y,_y.z],v*3);
      const uu=o.fl?-a:a;U[v*2]=tu+(uu*0.5+0.5)*0.488+0.006;U[v*2+1]=tv+(0.5-b*0.5)*0.488+0.006;/* (the picture's first row is v 0: the spray's top) */
      const ao=(0.46+0.54*sm(0.3,0.95,re))*(0.66+0.34*sm(0.35,1.05,rc))*(0.7+0.3*sm(-0.9,0.35,up))*(0.86+0.14*sm(-0.9,0.4,(_w.y-cc.y)/hs.y)),L2=235*ao*(0.84+0.24*o.v),wm=o.w-0.5;C.set([Math.min(255,L2*(0.95+0.05*ao+wm*0.16)),Math.min(255,L2),L2*(1.0-0.1*ao-wm*0.2),255],v*4);D.set([o.c.x,o.c.y,o.c.z,i+0.5],v*4);}
    const b=i*5;I.push(b+4,b,b+1,b+4,b+1,b+3,b+4,b+3,b+2,b+4,b+2,b);}
  if(tr){const b=n*5;for(let i=0;i<nt;i++){const v=b+i;for(let k=0;k<3;k++){P[v*3+k]=tr.P[i*3+k];N[v*3+k]=tr.N[i*3+k];C[v*4+k]=Math.max(0,Math.min(255,tr.C[i*3+k]*255));}C[v*4+3]=255;D.set([0,0,0,-1],v*4);}for(const k of tr.X)I.push(b+k);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.setAttribute('aCd',new THREE.BufferAttribute(D,4));g.setIndex(I);g.computeBoundingSphere();return g;}
/* the material: foliage.js's, and round it the change of copy (uMo: from, to metres; how many sprays at each end), the clumps' own normals
   (never turned over on a card's back), and the trunk in the same draw left out of the leaves' light */
function crownMat(tex,tint,cr,mo){const m=new THREE.MeshLambertMaterial({map:tex,color:tint,emissive:0x0b120a,vertexColors:true,alphaTest:0.45,side:THREE.DoubleSide});
  folPatch(m,{warp:true,crown:cr,h:1,narrow:[0.45,0.9],lobe:0.13,lean:0.03,alpha:true,light:true,wind:true,k:[0.3,0.72,1.0]});const prev=m.onBeforeCompile,pk=m.customProgramCacheKey;const U={uMo:{value:new THREE.Vector4(...mo)},uMn:MN56};
  m.onBeforeCompile=(sh,rr)=>{if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev.call(m,sh,rr);Object.assign(sh.uniforms,U);
    sh.vertexShader='attribute vec4 aCd;uniform vec4 uMo,uMn;varying float vLf;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vLf=aCd.w<0.0?0.0:1.0;
  #ifdef USE_INSTANCING
  if(aCd.w>=0.0){float md=distance(instanceMatrix[3].xz,cameraPosition.xz),mt=smoothstep(uMo.x,uMo.y,md),mn=uMo.z*pow(uMo.w/uMo.z,mt)*(1.0-0.58*uMn.w);
    float ms=pow(uMn.x/mn,uMn.y)*smoothstep(0.0,0.14*mn,mn*1.0001+0.14*mn*step(0.999,mt)-aCd.w+0.02*mn);float mq=inversesqrt(length(instanceMatrix[0].xyz)/length(instanceMatrix[1].xyz));/* (a crown narrowed for a facade: its sprays get smaller, never stretched) */
    vec3 mo=(transformed-aCd.xyz)*vec3(mq,1.0/mq,mq);transformed=aCd.xyz+mo*ms-normalize(normal)*(ms-1.0)*max(ms,0.0)*uMn.z;}
  #endif`);
    sh.fragmentShader='varying float vLf;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n  if(vLf<0.5)diffuseColor=vec4(1.0);')
      .replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance=mix(vec3(0.039,0.031,0.024),emissive,vLf);')/* (the bark's own faint glow, not the leaves' green one) */
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n  vec3 lfG=normal;if(vLf>0.5){lfG=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));normal=normalize(mix(normalize(vNormal),lfG,0.34));}')
      .replace('vec3 folNf=normal;','vec3 folNf=lfG;').replace('uFolK.x*uFolOn.z','uFolK.x*uFolOn.z*vLf').replace('fGi=uFolOn.z;','fGi=uFolOn.z*vLf;').replace('*uFolK.z*uFolOn.y;','*uFolK.z*uFolOn.y*vLf;');};
  m.customProgramCacheKey=()=>'cr56|'+(pk?pk.call(m):'');return m;}
const MN56={value:new THREE.Vector4(CR56.n[0],CR56.p,0.035,0)};/* x all the sprays, y how the kept ones grow, z how far a grown one is drawn in (so the crown keeps its size), w winter: under half the sprays, larger, so the bare crown is open sky */
/* one scan's three copies */
function fullCrown(parts,seed,wide,avg){const lp=parts.find(p=>p.leaf);if(!lp||!lp.img||!lp.geo.index)return null;const t0=performance.now(),ps=pieces(lp.geo),cuts=leafCuts(lp,ps);if(!cuts.length)return null;const T=sprayTex(cuts,avg,seed,wide);
  const CL=clumpsOf(ps,15,seed+1),SP=sprays(CL,CR56.n[0]+8,seed+2),n0=SP.length,n=[n0,Math.round(CR56.n[1]),Math.round(CR56.n[2])];MN56.value.x=n0;
  const bark=parts.filter(p=>!p.leaf&&!/branch/i.test(p.name)),tr=k=>{const L=bark.map(p=>fewer(p,CR56.trunk[k]));return L[0];};
  const G=[crownGeo(SP,n0,CL,null),crownGeo(SP,n[1],CL,tr(0)),crownGeo(SP,n[2],CL,tr(1))],cr=crownOf(G[0]);
  /* (the reach that decides how much a crown is narrowed for a facade: the sprays' own, not one stray twig's) */
  const rs=SP.map(o=>Math.hypot(o.c.x,o.c.z)+o.s*0.35).sort((a,b)=>a-b),kr=rs[Math.floor(rs.length*0.97)];
  const M=G.map((g,k)=>crownMat(T.t,T.tint,cr,[CR56.rng[k][0],CR56.rng[k][1],n[k],n[Math.min(2,k+1)]])),sticks=parts.filter(p=>!p.leaf);
  for(const p of sticks){p.mat=p.mat.clone();folPatch(p.mat,{warp:true,crown:cr,h:1,narrow:[0.45,0.9],lobe:0.13,lean:0.03});}
  return {kr,M,seed,tint:T.tint,ms:Math.round(performance.now()-t0),cover:T.cover,tex:T.t,lods:[[...sticks,{geo:G[0],mat:M[0],leaf:true}],[{geo:G[1],mat:M[1],leaf:true}],[{geo:G[2],mat:M[2],leaf:true}]]};}

const eligibleList=()=>TREES.filter(eligible);
/* each tree gets one scan (near and its thinned copy at mid range), one height rule from its mapped height, a turn and a slight tint
   a crown fitted clear of a facade (t.r) narrows the model's crown to fit (the tree keeps its height: columnar); a poplar is always columnar */
/* a lush tree (the promenade's groves, world.js t.lush) keeps a round crown, never squeezed past half its natural width, and gets a second
   copy of its crown inside the first: turned, a little smaller and darker, filling the gaps the thinned leaf cards leave (one more
   instance in the same draw, no new draw calls). (2026-12-24: only the old crowns need it) */
function placed(list,kinds,fill){const per=[];for(const t of list){const s=Math.abs(Math.floor(t.x*7.3+t.z*3.1)),k=(t.rk!==undefined?t.rk:s)%kinds.length;/* (t.rk: a row of matching trees names its scan) */const kr=kinds[k].kr||0.4,h=Math.max(4,t.h*1.2);let w=t.r?Math.min(1,t.r*1.05/(h*kr)):1;if(t.t===2)w=Math.min(w,0.38);w=Math.max(w,t.lush?0.5:0.22);
    const a0=(t.x*1.7+t.z)%TAU,m=new THREE.Matrix4().compose(new THREE.Vector3(t.x,t.y-0.1,t.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a0),new THREE.Vector3(h*w,h,h*w));
    const v=t.rk!==undefined?1:0.85+((s*13)%30)/100;per.push({t,m,ni:k,mi:k,c:fill?new THREE.Color(v,v*(0.97+((s*7)%6)/100),v*0.92):new THREE.Color(v*(0.9+((s*11)%17)/100),v,v*(0.86+((s*5)%16)/100))});
    if(t.lush&&fill){const m2=new THREE.Matrix4().compose(new THREE.Vector3(t.x,t.y-0.1+h*0.03,t.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a0+2.2),new THREE.Vector3(h*w*0.84,h*0.9,h*w*0.84));
      per.push({t,m:m2,ni:k,mi:k,fill:1,c:new THREE.Color(v*0.78,v*0.8,v*0.7)});}}/* (near and mid only: past 80 m a tree is a few dozen pixels and the gaps don't read) */
  return per;}
const mk=(parts,n)=>parts.map(p=>{const im=new THREE.InstancedMesh(p.geo,p.mat,Math.max(1,n));im.count=0;im.frustumCulled=false;im.castShadow=false;
    if(p.leaf)im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,n)*3).fill(1),3);scene.add(im);return im;});
/* the crowns as they were (S.noNature56), built the first time they are asked for */
function oldSets(src,list){const K=[],near=src.map(p=>thin(p,2,1.45,true)),mid=src.map(p=>thin(p,8,2.3)),far=src.map(p=>thin(p,14,3.0));/* (near: every second leaf cluster, grown by nearly half, branches kept: the scans were 20-32k triangles a tree) *//* (2026-12-21, the owner: "perfect the nature vibe": 1.3 to 1.45, the crowns read full; same vertices) */
  /* (2026-12-21, the owner: "perfect the nature vibe") every scan's bark and leaves through foliage.js: the leaves cut soft, lit through by the
     sun, by the sky and the lawn; every tree its own lean, twist and lobed crown (bark and leaves alike; a crown narrowed for a facade only loses lobes) */
  for(const parts of near){const lp=parts.find(p=>p.leaf);if(!lp)continue;const cr=crownOf(lp.geo),o={warp:true,crown:cr,h:1,narrow:[0.45,0.9],lobe:0.13,lean:0.03};
    for(const p of parts)folPatch(p.mat,p.leaf?{...o,alpha:true,light:true,wind:true,k:[0.55,0.5,1]}:o);}
  const per=placed(list,near,true);
  near.forEach((parts,i)=>{const items=per.filter(p=>p.ni===i);K.push({items,ims:mk(parts,items.length),r:NEAR});});
  mid.forEach((parts,i)=>{const items=per.filter(p=>p.mi===i);K.push({items,ims:mk(parts,items.length),r:MID,mid:true,lo:NEAR,hi:FAR});});
  far.forEach((parts,i)=>{const items=per.filter(p=>p.mi===i&&!p.fill);K.push({items,ims:mk(parts,items.length),r:MID,mid:true,lo:FAR,hi:MID});});return K;}
function newSets(src,list){const F=src.map((p,i)=>fullCrown(p.map(q=>({...q})),7001+i*131,i?1.25:1.3,CR56.col[i%2]));if(F.some(f=>!f))return null;const K=[],per=placed(list,F,false),R=[[0,NEAR],[NEAR,FAR],[FAR,MID]];
  F.forEach((f,i)=>{const items=per.filter(p=>p.ni===i);f.lods.forEach((parts,k)=>K.push({items,ims:mk(parts,items.length),r:R[k][1],mid:k>0,lo:R[k][0],hi:R[k][1],lod:k}));});
  RT.info=F.map(f=>({ms:f.ms,cover:+f.cover.toFixed(2),kr:+f.kr.toFixed(2)}));RT.full=F;return K;}
/* winter (the Seasons' winter and its lab night, the two looks that lay the snow): the leaves are down, the same sprays wear the bare picture.
   Only the map and its colours change, never the program, so nothing is compiled again */
function setBare(on){RT.bare=on;MN56.value.w=on?1:0;for(const f of RT.full||[]){if(on&&!f.bare)f.bare=bareTex(f.seed+9);for(const m of f.M){m.map=on?f.bare:f.tex;m.color.copy(on?BARK1:f.tint);m.emissive.setHex(on?0x0a0806:0x0b120a);}}}
const BARK1=new THREE.Color(1.15,1.12,1.12);

export async function loadRealTrees(handover){
  const list=eligibleList();if(!list.length)return;
  const ld=new GLTFLoader();const get=u=>ld.loadAsync(u).then(prep).catch(e=>{console.warn('[trees] failed',u,e);return null;});
  const src=(await Promise.all(['assets/trees/tree_small_02.glb?v=2','assets/trees/island_tree_02.glb?v=2'].map(get))).filter(Boolean);
  if(!src.length)return;FOL.time=uTime;FOL.wind=uWind;RT.src=src;RT.list=list;
  RT.sets={};setLook();
  RT.ready=true;handover(new Set(list));
  const tris=k=>k.ims.reduce((a,im)=>a+(im.geometry.index?im.geometry.index.count:im.geometry.attributes.position.count)/3,0);
  console.info('[trees] real models for',list.length,'trees · triangles a tree, near, mid, far:',RT.kinds.map(tris).map(Math.round).join(' '),RT.info?JSON.stringify(RT.info):'');}
/* which crowns are up: the full ones, or the old (S.noNature56), each built once; the other's draws at nothing */
function setLook(){const old=!!S.noNature56;let K=RT.sets[old?'old':'new'];if(!K){try{K=old?null:newSets(RT.src,RT.list);}catch(e){console.warn('[trees] full crowns failed, the old ones stay',e);K=null;}if(!K)K=RT.sets.old||oldSets(RT.src,RT.list);RT.sets[old?'old':'new']=K;}
  if(RT.kinds!==K)for(const k of RT.kinds)for(const im of k.ims){im.count=0;im.visible=false;}for(const k of K)for(const im of k.ims)im.visible=true;RT.kinds=K;RT.old=old;RT.lx=1e9;
  matchProcedural(old?leafAvg(RT.src[0]):CR56.col[0].clone().multiplyScalar(0.8));}/* (the fractal trees take the tone of whichever crowns stand beside them; 0.8: the shade the crowns carry in their own vertices) */

export function updateRealTrees(){if(!RT.ready)return;if(!!S.noNature56!==RT.old)setLook();const wi=VIBE.key==='snow'||VIBE.key==='snownight';if(!RT.old&&wi!==!!RT.bare)setBare(wi);const cx=camera.position.x,cz=camera.position.z;viewWedge();if(!wedgeMoved(RT,6))return;
  const N2=NEAR*NEAR;
  for(const k of RT.kinds){let n=0;for(const p of k.items){const d=(p.t.x-cx)**2+(p.t.z-cz)**2;const want=k.mid?(d>=k.lo*k.lo&&d<k.hi*k.hi):d<N2;if(!want||!inWedge(p.t.x,p.t.z,p.t.h*0.9))continue;
      for(const im of k.ims){im.setMatrixAt(n,p.m);if(im.instanceColor)im.setColorAt(n,p.c);}n++;}
    for(const im of k.ims){im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;if(n){im.computeBoundingSphere();im.frustumCulled=true;}}}}
// trees beyond MID are drawn by the procedural far set (actors.js keeps them for d ≥ MID)
export const REAL_MID=MID;
