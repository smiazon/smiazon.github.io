// Real tree models for the playable area (inside the construction barriers, plus a ~60 m margin).
//   near (< 45 m): Poly Haven scans — tree_small_02, island_tree_02 (CC0, reduced in Blender: real bark + leaf cards)
//   mid  (< 260 m): the same two scans thinned (one leaf cluster in four, grown to cover; no fine branches): one family at every range
//   beyond that the procedural far trees in actors.js, recoloured to the scans' average leaf colour.
// The procedural trees stay in place until the models finish loading, then hand these trees over. A tree near a facade is
// never dropped: its crown is narrowed (columnar), not the whole tree shrunk; poplars are drawn columnar the same way.
import {THREE,TAU,scene,camera,viewWedge,inWedge,wedgeMoved,barkTex,uTime,uWind} from './core.js';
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

export async function loadRealTrees(handover){
  const list=TREES.filter(eligible);if(!list.length)return;
  const ld=new GLTFLoader();const get=u=>ld.loadAsync(u).then(prep).catch(e=>{console.warn('[trees] failed',u,e);return null;});
  const near=(await Promise.all(['assets/trees/tree_small_02.glb?v=2','assets/trees/island_tree_02.glb?v=2'].map(get))).filter(Boolean);
  if(!near.length)return;const mid=near.map(p=>thin(p,8,2.3)),far=near.map(p=>thin(p,14,3.0));near.splice(0,near.length,...near.map(p=>thin(p,2,1.45,true)));/* (near: every second leaf cluster, grown by nearly half, branches kept: the scans were 20-32k triangles a tree) *//* (2026-12-21, the owner: "perfect the nature vibe": 1.3 to 1.45, the crowns read full; same vertices) */
  /* (2026-12-21, the owner: "perfect the nature vibe") every scan's bark and leaves through foliage.js: the leaves cut soft, lit through by the
     sun, by the sky and the lawn; every tree its own lean, twist and lobed crown (bark and leaves alike; a crown narrowed for a facade only loses lobes) */
  FOL.time=uTime;FOL.wind=uWind;
  for(const parts of near){const lp=parts.find(p=>p.leaf);if(!lp)continue;const cr=crownOf(lp.geo),o={warp:true,crown:cr,h:1,narrow:[0.45,0.9],lobe:0.13,lean:0.03};
    for(const p of parts)folPatch(p.mat,p.leaf?{...o,alpha:true,light:true,wind:true,k:[0.55,0.5,1]}:o);}
  // each tree gets one scan (near and its thinned copy at mid range), one height rule from its mapped height, a turn and a slight tint
  /* a crown fitted clear of a facade (t.r) narrows the model's crown to fit (the tree keeps its height: columnar); a poplar is always columnar */
  /* a lush tree (the promenade's groves, world.js t.lush) keeps a round crown, never squeezed past half its natural width, and gets a second
     copy of its crown inside the first: turned, a little smaller and darker, filling the gaps the thinned leaf cards leave (one more
     instance in the same draw, no new draw calls) */
  const per=[];for(const t of list){const s=Math.abs(Math.floor(t.x*7.3+t.z*3.1)),k=(t.rk!==undefined?t.rk:s)%near.length;/* (t.rk: a row of matching trees names its scan) */const kr=near[k].kr||0.4,h=Math.max(4,t.h*1.2);let w=t.r?Math.min(1,t.r*1.05/(h*kr)):1;if(t.t===2)w=Math.min(w,0.38);w=Math.max(w,t.lush?0.5:0.22);
    const a0=(t.x*1.7+t.z)%TAU,m=new THREE.Matrix4().compose(new THREE.Vector3(t.x,t.y-0.1,t.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a0),new THREE.Vector3(h*w,h,h*w));
    const v=t.rk!==undefined?1:0.85+((s*13)%30)/100;per.push({t,m,ni:k,mi:k,c:new THREE.Color(v,v*(0.97+((s*7)%6)/100),v*0.92)});
    if(t.lush){const m2=new THREE.Matrix4().compose(new THREE.Vector3(t.x,t.y-0.1+h*0.03,t.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a0+2.2),new THREE.Vector3(h*w*0.84,h*0.9,h*w*0.84));
      per.push({t,m:m2,ni:k,mi:k,fill:1,c:new THREE.Color(v*0.78,v*0.8,v*0.7)});}}/* (near and mid only: past 80 m a tree is a few dozen pixels and the gaps don't read) */
  const mk=(parts,n)=>parts.map(p=>{const im=new THREE.InstancedMesh(p.geo,p.mat,Math.max(1,n));im.count=0;im.frustumCulled=false;im.castShadow=false;
    if(p.leaf)im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,n)*3).fill(1),3);scene.add(im);return im;});
  near.forEach((parts,i)=>{const items=per.filter(p=>p.ni===i);RT.kinds.push({items,ims:mk(parts,items.length),r:NEAR});});
  mid.forEach((parts,i)=>{const items=per.filter(p=>p.mi===i);RT.kinds.push({items,ims:mk(parts,items.length),r:MID,mid:true,lo:NEAR,hi:FAR});});
  far.forEach((parts,i)=>{const items=per.filter(p=>p.mi===i&&!p.fill);RT.kinds.push({items,ims:mk(parts,items.length),r:MID,mid:true,lo:FAR,hi:MID});});
  RT.ready=true;handover(new Set(per.map(p=>p.t)));matchProcedural(leafAvg(near[0]));
  const tris=k=>k.ims.reduce((a,im)=>a+(im.geometry.index?im.geometry.index.count:im.geometry.attributes.position.count)/3,0);
  console.info('[trees] real models for',list.length,'trees · near',RT.kinds.filter(k=>!k.mid).map(tris).map(Math.round),'tris · mid',RT.kinds.filter(k=>k.mid).map(tris).map(Math.round));}

export function updateRealTrees(){if(!RT.ready)return;const cx=camera.position.x,cz=camera.position.z;viewWedge();if(!wedgeMoved(RT,6))return;
  const N2=NEAR*NEAR,M2=MID*MID;
  for(const k of RT.kinds){let n=0;for(const p of k.items){const d=(p.t.x-cx)**2+(p.t.z-cz)**2;const want=k.mid?(d>=k.lo*k.lo&&d<k.hi*k.hi):d<N2;if(!want||!inWedge(p.t.x,p.t.z,p.t.h*0.9))continue;
      for(const im of k.ims){im.setMatrixAt(n,p.m);if(im.instanceColor)im.setColorAt(n,p.c);}n++;}
    for(const im of k.ims){im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;if(n){im.computeBoundingSphere();im.frustumCulled=true;}}}}
// trees beyond MID are drawn by the procedural far set (actors.js keeps them for d ≥ MID)
export const REAL_MID=MID;
