// ============================================================================
//  MIKO - real materials for the things near the eye (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps,
//  trim sheets, tiling broken up with decals and grime").
//  The street props, the cars, the boats and the festival gear were turned into flat Lambert on load. Each of those materials now gets a
//  twin, a MeshStandardMaterial with its own roughness, metalness and (for the Poly Haven props) the roughness, metal, occlusion and normal
//  maps of the original scans, cut down to 128 and 256 px (assets/props/pbr, made from data/raw/props). The twin is worn only in Human
//  vision (the town as it is): every other look keeps the Lambert, exactly as before. Switching swaps the mesh's material, so no draw is
//  added and none is split: one material per instanced set, near or far. Past ~40 m the twin quietly turns cheap again in its own shader
//  (the bumps fade out, the roughness goes to the part's mean), which is where the brief wanted Lambert: an instanced set can't be both
//  without a second draw, and the few pixels a prop covers out there cost next to nothing either way.
//  The light: the twins keep the town's own diffuse light (the sky and ground light, the sun, the lamps, the lamp light map), the same
//  sums the Lambert does, so a bench does not jump brighter when it turns real. The environment map only gives them their reflections:
//  core.js's ENV when the light helper's sky is there, until then a small sky of our own (a 128x64 picture of the street's sky, horizon,
//  far fronts and ground, filtered by roughness) whose three parts are coloured every frame by the hour's sky (SKY_REFL, the colours the
//  window panes already reflect), so a brass handle shows dusk at dusk and nothing at night.
//  Switches: S.noPBR (props, cars, boats, storefront kit), S.noReal (all of Step 2). Low tier and Graphics: Light: never (the maps are not
//  even loaded).
// ============================================================================
import * as C from './core.js';
import {Q} from './quality.js';
const {THREE,scene,renderer,camera,S,SKY_REFL,compMat}=C;

export const PBR={on:false,want:false,twins:[],meshes:new Set(),scanN:0,envTex:null,envSrc:null,warmed:false,
  U:{pbrSkyH:SKY_REFL.h,pbrSkyZ:SKY_REFL.z,pbrEnvK:{value:1},pbrNear:{value:new THREE.Vector2(30,46)}}};
const LAM2STD=new WeakMap(),STD2LAM=new WeakMap();

/* Human vision is compositor mode 38 (core.js setStyle); the rest of the looks keep their Lambert */
export const humanVision=()=>compMat.uniforms.mode.value===38;
export const realOK=()=>!Q.low&&!S.noReal;
/* (2026-12-23, Step 2 realism, the owner: "keep the upgraded progress but make it even better") THE FRONTS' SECOND PASS, one switch for all of it:
   the shade under the ledges, the street in the shop glass, the stone's grain and its grey, the lighter wall feet and kerbs (facadepbr.js,
   world.js). S.no56 = true puts the first pass back exactly as it was, live. One uniform, set just before the frame is drawn */
export const U56={v56:{value:0}};
export function tick56(){return U56.v56.value=realOK()&&!S.no56&&humanVision()?1:0;}

// ---------------------------------------------------------------- the environment
/* our own sky until core.js has one: r the sky low down, g the sky overhead, b what stands round a street (the fronts across the way and the
   ground), each a weight; the shader paints them with the hour's colours. A soft roofline that wanders round the horizon, as a street's does */
let OWN=null;
/* (2026-12-24, Step 2 realism, the coordinator: parasols lime on top, white walls lilac) which reading a sky needs goes with the texture itself: 0 our own weights, 1 real colours.
   Asked for as the uniform is sent, so a material can never read one sky the other's way */
export const envMode=u=>({get value(){return OWN&&u.value===OWN?0:1;}});
export function fallbackEnv(){if(OWN)return OWN;const W=128,H=64,/* (2026-12-23, Step 2 realism, second pass: the same size as the live sky's cube once filtered. At 64x32 the two differed, and every program that reads them was built twice the first time Human vision came on) */d=new Float32Array(W*H*4);
  for(let j=0;j<H;j++){const th=(j+0.5)/H*Math.PI,y=Math.cos(th);for(let i=0;i<W;i++){const ph=(i+0.5)/W*Math.PI*2;
      const roof=0.2+0.07*Math.sin(ph*3.0+0.4)+0.05*Math.sin(ph*7.0+1.3)+0.03*Math.sin(ph*13.0+2.1);/* (sin of the roofline's height, 12-20 degrees) */
      const s=Math.min(1,Math.max(0,(y-roof)/0.06+0.5)),zen=Math.min(1,Math.max(0,(y-0.35)/0.55));
      const o=((H-1-j)*W+i)*4;d[o]=s*(1-zen);d[o+1]=s*zen;d[o+2]=(1-s)*(y>0?1:0.75);d[o+3]=1;}}
  const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  const pm=new THREE.PMREMGenerator(renderer);const rt=pm.fromEquirectangular(t);pm.dispose();t.dispose();rt.texture.userData.pbrOwn=1;return OWN=rt.texture;}/* (made once: kept for a switch back) */
/* core.js's ENV (a texture, or {value: texture}) when the light helper's sky is in; else ours */
export function envNow(){const E=C.ENV;/* (core.js's ENV: the light helper's live sky, prefiltered, in ENV.tex (reallight.js); else a sky someone set on the scene) */
  const t=E&&E.tex&&E.tex.isTexture?E.tex:E&&E.isTexture?E:scene.environment&&scene.environment.isTexture?scene.environment:null;
  if(t){if(PBR.envSrc!==t){PBR.envSrc=t;PBR.envTex=t;return true;}return false;}
  if(!PBR.envTex||PBR.envSrc!=='own'){try{PBR.envTex=fallbackEnv();PBR.envSrc='own';return true;}catch(e){console.warn('[pbr] env',e);}}return false;}

// ---------------------------------------------------------------- the twins
const TL=new THREE.TextureLoader(),TEX=new Map();
function tex(url,srgb){let t=TEX.get(url);if(t)return t;t=TL.load(url,undefined,undefined,e=>console.warn('[pbr] no map',url));t.flipY=false;/* (glTF's way up) */
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=4;TEX.set(url,t);return t;}
/* the twin's own shader: the reflections painted with the hour's sky (or core.js's ENV as it is), and past ~40 m the bumps and the fine
   roughness let go */
/* (2026-12-24, Step 2 realism, the coordinator: the tint on everything that wears a twin) three opens its #include lines only after onBeforeCompile, so the
   two lines that painted our own sky never found their text: as long as a twin held our sky, before the live one came in, it showed the weights as colours: green
   overhead, red and blue round about. The chunk is opened here instead, and both its readings (the reflection, the sky light) go through pbrEnv. With
   the live sky nothing changes. (The map's own sky light was meant to be left out as well: that line never matched either, and the look was approved with it in, so it stays.)
   Should three's chunk ever change: OWNOK false, and our own sky is not given out at all */
const ENVCH=(()=>{let n=0;const c=(THREE.ShaderChunk.envmap_physical_pars_fragment||'').replace(/return (PI \* )?envMapColor\.rgb \* envMapIntensity;/g,(m,p)=>{n++;return 'return '+(p||'')+'pbrEnv(envMapColor.rgb)*envMapIntensity;';});return n===2?c:null;})();
const OWNOK=!!ENVCH;if(!OWNOK)console.warn('[pbr] three\'s environment chunk not as expected: twins wait for the live sky');
const twinEnv=()=>PBR.envTex===OWN&&!OWNOK?null:PBR.envTex;
function pbrOBC(prev){return function(sh,r){if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev.call(this,sh,r);Object.assign(sh.uniforms,PBR.U);sh.uniforms.pbrEnvMode=envMode(sh.uniforms.envMap);
  const u=this.userData.pbr||{};sh.uniforms.pbrRough={value:u.rough??0.7};
  let f=sh.fragmentShader;
  f='uniform vec3 pbrSkyH,pbrSkyZ;uniform float pbrEnvMode,pbrEnvK,pbrRough;uniform vec2 pbrNear;float pbrFar;\n'+
    'vec3 pbrEnv(vec3 c){return (pbrEnvMode<0.5?c.r*pbrSkyH+c.g*pbrSkyZ+c.b*pbrSkyH*vec3(0.5,0.47,0.43):c)*pbrEnvK;}\n'+f;
  if(ENVCH)f=f.replace('#include <envmap_physical_pars_fragment>',ENVCH);
  f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\npbrFar=smoothstep(pbrNear.x,pbrNear.y,length(vViewPosition));roughnessFactor=mix(roughnessFactor,pbrRough,pbrFar);')
     .replace('#include <normal_fragment_maps>','vec3 pbrN0=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,pbrN0,pbrFar));');
  sh.fragmentShader=f;};}
/* lam: the Lambert worn today; o: {rough, metal, arm (url), nor (url), ns (bump strength), env (reflection strength), ao} */
export function twin(lam,o={}){if(!lam||!lam.isMeshLambertMaterial)return null;let m=LAM2STD.get(lam);if(m)return m;if(Q.low)return null;/* (made even when S.noReal is set at load: the switch is read each frame, so it can be turned back on) */
  m=new THREE.MeshStandardMaterial({map:lam.map,color:lam.color.clone(),vertexColors:lam.vertexColors,alphaTest:lam.alphaTest,side:lam.side,transparent:lam.transparent,opacity:lam.opacity,
    depthWrite:lam.depthWrite,emissive:lam.emissive.clone(),emissiveIntensity:lam.emissiveIntensity,emissiveMap:lam.emissiveMap,flatShading:lam.flatShading,
    roughness:o.arm?(o.roughK??1):(o.rough??0.7),metalness:o.arm?(o.metal??1):(o.metal??0),envMapIntensity:o.env??1});
  m.name=(lam.name||'')+'|pbr';
  if(o.arm){const t=tex(o.arm,false);m.roughnessMap=t;m.metalnessMap=t;m.aoMap=t;m.aoMapIntensity=o.ao??0.55;/* (the scans' occlusion is for a sky alone: the town's lamps and bounce fill those folds) */}
  if(o.nor){m.normalMap=tex(o.nor,false);const s=o.ns??1;m.normalScale.set(s,-s);}/* (no tangents: glTF's maps read with y turned, as GLTFLoader does) */
  if(!PBR.envTex)envNow();m.envMap=twinEnv();
  m.userData={...lam.userData,pbr:{rough:o.rough??0.7}};
  m.onBeforeCompile=pbrOBC(lam.onBeforeCompile);
  const lk=lam.customProgramCacheKey&&lam.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey?lam.customProgramCacheKey.bind(lam):null;
  m.customProgramCacheKey=()=>'pbr2|'+(lk?lk():'');
  LAM2STD.set(lam,m);STD2LAM.set(m,lam);PBR.twins.push(m);return m;}
/* a mesh that may wear a twin: swapped at once if the look already wants it */
export function pbrMesh(o){if(!o||!LAM2STD.has(o.material))return;PBR.meshes.add(o);if(PBR.on)o.material=LAM2STD.get(o.material);}
/* everything under root whose material has a twin */
export function pbrScan(root){if(!root)return;root.traverse(o=>{if((o.isMesh||o.isInstancedMesh)&&!Array.isArray(o.material)&&(LAM2STD.has(o.material)||STD2LAM.has(o.material)))PBR.meshes.add(o);});}

function swapAll(on){for(const o of PBR.meshes){const m=o.material;if(on){const s=LAM2STD.get(m);if(s)o.material=s;}else{const l=STD2LAM.get(m);if(l)o.material=l;}}}
/* compile the twins off the main thread before Human vision first needs them (a dozen programs linking in one frame was a hitch) */
function warm(){if(PBR.warmed||!renderer.compileAsync||!PBR.meshes.size)return;PBR.warmed=true;
  const hold=new THREE.Scene();for(const o of PBR.meshes){const m=LAM2STD.get(o.material)||o.material;if(!STD2LAM.has(m))continue;let p;
    if(o.isInstancedMesh){p=new THREE.InstancedMesh(o.geometry,m,1);if(o.instanceColor)p.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1),3);}else if(o.isSkinnedMesh)continue;else p=new THREE.Mesh(o.geometry,m);
    p.frustumCulled=false;hold.add(p);}/* (each set's own geometry and kind of mesh: the program it will really need) */
  renderer.compileAsync(hold,camera,scene).then(()=>hold.clear()).catch(e=>{console.warn('[pbr] warm',e);hold.clear();});}

/* once a frame (models.js updateModels): which material the look wants; the env map; the cars and boats that came in at the top of the scene */
let tickN=0;
export function pbrTick(){if(!PBR.twins.length)return;tickN++;
  if(envNow()){for(const m of PBR.twins){m.envMap=twinEnv();m.needsUpdate=true;}PBR.warmed=false;}/* (every frame, not every sixtieth: a comparison, and the live sky is worn the frame after it is ready) */
  if(tickN%60===1){
    if(tickN%240===1){for(const o of scene.children)if((o.isMesh||o.isInstancedMesh)&&(LAM2STD.has(o.material)||STD2LAM.has(o.material)))PBR.meshes.add(o);}
    if(tickN>120)warm();}
  const want=realOK()&&!S.noPBR&&humanVision();PBR.want=want;
  if(want!==PBR.on){PBR.on=want;swapAll(want);}
  /* (a mesh that came in since: put right) */
  if(PBR.meshes.size!==PBR._n){PBR._n=PBR.meshes.size;swapAll(PBR.on);}}
if(typeof window!=='undefined')window.__pbr=PBR;
