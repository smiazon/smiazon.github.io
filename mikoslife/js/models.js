// Real (CC0) prop models — benches, tables, chairs, bins, pots, planters, bushes, flowers (Poly Haven, reduced in Blender:
// assets/props/*.glb). World code calls place() while it builds; loadModels() then instances every kind and
// updateModels() shows each placement only within its kind's draw distance of the camera.
import {penD} from './ridepens.js';
import {THREE,scene,camera,ofs,viewWedge,inWedge,wedgeMoved} from './core.js';
import {Q} from './quality.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {woodParts} from './woodgrain.js';/* (2026-12-21, the owner: "perfect the nature vibe": grain and worn edges on the wooden parts) */
import {folPatch,crownOf} from './foliage.js';import {bushGeo} from './bushkit.js';import {GROUND_SNOW} from './world.js';
/* snow lies on the leaves that face up, the rest go dull, as the ground whitens */
function snowLeaf(m){m.onBeforeCompile=sh=>{sh.uniforms.uSnL=GROUND_SNOW;sh.vertexShader='varying float vUpL;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUpL=normal.y*0.75+position.y*0.35;');sh.fragmentShader='varying float vUpL;uniform float uSnL;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.0),vec3(0.95,0.72,0.62),uSnL),vec3(0.86,0.90,0.95),uSnL*smoothstep(0.35,0.72,vUpL));');};m.customProgramCacheKey=()=>'snowleaf';return m;}

import {twin,pbrMesh,pbrTick} from './pbr.js';import {facadeTick} from './facadepbr.js';/* (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps, trim sheets, tiling broken up with decals and grime": each prop's Lambert gets a real-material twin, worn in Human vision only: pbr.js) *//* (2026-12-21, the owner: "perfect the nature vibe": the leaf and flower cards cut soft, lit through by the sun, the sky and the lawn) */

// per kind: draw distance (m) and the turn that makes the model face +z (its "front" toward ry)
/* draw distances (m): the art style is a few hundred pixels across, so a bench past ~70 m is a speck; instances grow with the square of these */
const KIND={street_bench:[72,0],/* (the bench faces +z as built: with a half turn every bench sat facing the wall or the road behind it) */ wooden_bench:[65,0],picnic_table:[72,0],trash_can:[52,0],terrace_table:[55,0],terrace_chair:[49,Math.PI]/* (2026-12-26, the owner: "the seats are not aligned with the table ... its outward": the scan's back stands at +z, so every one of them had its back to its table) */,
  cafe_table:[55,0],cafe_chair:[49,0],planter_flowers:[58,0],pot_flower:[30,0],potted_plant:[39,0],succulent_pot:[30,0],flower_cluster:[30,0],
  ground_shrub:[30,0],bush_full_a:[52,0],bush_rail_d:[170,0],bush_rail_e:[170,0],bush_rail_f:[18,0],bush_rail_g:[18,0],bush_full_b:[52,0],bush_full_c:[52,0],flower_plant_a:[30,0],flower_plant_b:[30,0],flower_plant_c:[30,0],bush_a:[62,0,30],bush_b:[62,0,30],bush_c:[62,0,30],bush_d:[62,0,30],chalkboard:[39,0],crate:[52,0],heritage_lamp:[80,0],wall_lantern:[39,0],bicycle:[30,0],parasol:[72,0]};
export const MODEL_LIST=[];
// y is relative to the ground under (x,z) unless TERR.anchor is set (same rule as every other prop)
// optional tint: per-instance colour for the model's tintable part (e.g. a parasol canopy)
const TINT={parasol:[0xf2ece0,0xc8302a,0x2a6a4a,0x23395a,0xc8643a,0xe8b830,0xf8f8f4,0x3a6ab0,0x7a2a3a],bicycle:[0xd8202a,0x1d6fb5,0x2a2a2a,0xe8e4dc,0x2a7a4a,0xe8b020,0x7a3a8a,0xd86a2a,0x5a6a7a,0x40b0c0]};
// which material of a model takes the tint (the parasol canopy, the bicycle frame)
const TINTPART={parasol:n=>!/wood/i.test(n),bicycle:n=>/FF5722/i.test(n)};
/* (2026-12-23, Step 2 realism) each part's real material, by its GLB material's name: the roughness, metal and occlusion (arm) and the bumps
   (nor) of the original Poly Haven scan, cut down in assets/props/pbr (128 and 256 px); metal: how much of the scan's metal is bare (the lamp
   posts are painted cast iron, so a third); rough: the part's mean roughness, what it keeps past ~40 m (and all of it on a part with no maps).
   The bicycle and the parasol have no maps: painted steel, rubber, a varnished pole, cloth */
const PB='assets/props/pbr/',PSPEC=[[/^street_lamp_01$/,{m:'street_lamp_01',metal:0.35,rough:0.5}],[/^street_lamp_02$/,{m:'street_lamp_02',metal:0.35,rough:0.5}],
  [/seating_armrests/,{m:'seating_armrests',rough:0.5}],[/seating_supports/,{m:'seating_supports',rough:0.5}],[/seating_timber/,{m:'seating_timber',rough:0.75}],
  [/^metal_trash_can$/,{m:'metal_trash_can',rough:0.5}],[/^round_wooden_table_02$/,{m:'round_wooden_table_02',rough:0.6}],[/^Bar Chair$/,{m:'bar_chair_round_01',rough:0.6}],
  [/set_01_table$/,{m:'set01_table',flat:1,rough:0.6}],[/set_01_chair$/,{m:'set01_chair',flat:1,rough:0.6}],[/picnic_table_bottom/,{m:'picnic_bottom',rough:0.75}],[/picnic_table_table/,{m:'picnic_top',flat:1,rough:0.75}],
  [/chalkboard_01_frame/,{m:'chalk_frame',rough:0.7}],[/chalkboard_01_board/,{m:'chalk_board',flat:1,rough:0.9}],[/^wooden_crate_01$/,{m:'wooden_crate_01',rough:0.8}],
  [/^planter_box_02$/,{m:'planter_box_02',rough:0.75}],[/^planter_pot_clay$/,{m:'planter_pot_clay',rough:0.85}],[/^potted_plant_02_pot$/,{m:'potted_plant_02_pot',rough:0.6}],[/^potted_plant_04$/,{m:'potted_plant_04',rough:0.7}],
  [/FF5722/,{rough:0.35,metal:0}],[/WoodParasol/,{rough:0.5}],[/^Parasol1$/,{rough:0.95}]];
const PPLAIN={bicycle:{rough:0.45,metal:0}};/* (a painted frame: no metal, or it takes the sky's blue) */
function pspec(k,name){if(name==='plain')return PPLAIN[k]||{rough:0.65};const e=PSPEC.find(([re])=>re.test(name||''));if(!e)return null;const o=e[1];
  return o.m?{arm:PB+o.m+'_arm.jpg',nor:o.flat?null:PB+o.m+'_nor.jpg',metal:o.metal??0.4,rough:o.rough}/* (the scans' bare metal kept at 40%: the street's light has little to mirror, and full metal went black) */:o;}
// no two pieces of street furniture standing in each other: each kind keeps a little personal space
const SPACE={street_bench:1.4,wooden_bench:1.4,picnic_table:1.6,trash_can:0.7,planter_flowers:0.9,potted_plant:0.55,pot_flower:0.45,succulent_pot:0.4,crate:0.6,chalkboard:2.2,heritage_lamp:0.8,bicycle:0.45};
const SPG=new Map();const spk=(x,z)=>Math.floor(x/2)*65536+Math.floor(z/2);
function crowded(k,x,z){const r=SPACE[k];if(!r)return false;const gx=Math.floor(x/2),gz=Math.floor(z/2);for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const a=SPG.get(i*65536+j);if(a)for(const p of a){const rr=Math.max(r,SPACE[p.k])*(p.k===k&&k==='bicycle'?1:1);if((p.x-x)**2+(p.z-z)**2<rr*rr)return true;}}
  const key=spk(x,z);let a=SPG.get(key);if(!a)SPG.set(key,a=[]);a.push({k,x,z});return false;}
export function roomFor(k,x,z){return !crowded(k,x,z);}/* (a hand-built prop keeps its space too: true and taken, false when something already stands there) */
/* PLACE.test(x,y,z,k): true keeps a model off that spot (world.js: the railway's clearance, onTrack) */
export const PLACE={test:null};
export function place(k,x,y,z,ry=0,s=1,tint){if(k==='wooden_bench'){k='street_bench';s*=0.86;}/* (the painted high-backed bench read as an old church pew: every bench is the slatted park bench now) */if(!KIND[k])return false;if(PLACE.test&&PLACE.test(x,y,z,k))return false;if(y<0.5&&penD(x,z)<1)return false;/* (the fair's waiting lines stay clear) */if(y<0.5&&crowded(k,x,z))return false;if(tint===undefined&&TINT[k])tint=TINT[k][Math.abs(Math.floor(x*7.1+z*3.7))%TINT[k].length];MODEL_LIST.push({k,x,y:ofs(x,z)+y,z,ry,s,tint});return true;}/* (false: not placed, so nothing that belongs to it is either) */
const MK={lx:1e9,lz:1e9,kinds:[],ready:false};if(typeof window!=='undefined')window.__mk=MK;/* (2026-12-23, Step 2 realism: the props by kind, for the console and the close-up checks) */

function prep(gltf){const parts=[];gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);const m=o.material;
    if(/glass/i.test(m.name||'')){parts.push({g,m:new THREE.MeshBasicMaterial({color:0xffb860,transparent:true,opacity:0.5,depthWrite:false,side:THREE.DoubleSide})});return;}/* lantern glass: lit from inside */
    if(/bulb/i.test(m.name||'')){parts.push({g,m:new THREE.MeshBasicMaterial({color:0xfff0c8})});return;}
    const cut=m.alphaTest>0||m.transparent||/leaf|leaves|flower|petal|plant|shrub|periwinkle|gazania|empodium/i.test(m.name||'');
    const lm=new THREE.MeshLambertMaterial({map:m.map||null,color:m.map?(cut?new THREE.Color(1.5,1.55,1.45):new THREE.Color(1.25,1.25,1.25)):(m.color||0x888888),vertexColors:!!g.attributes.color,
      alphaTest:cut?0.45:0,side:cut?THREE.DoubleSide:THREE.FrontSide,emissive:cut?0x0b120a:0x0a0908});if(lm.map)lm.map.colorSpace=THREE.SRGBColorSpace;if(cut)folPatch(lm,{alpha:true,light:true,crown:crownOf(g),k:[0.35,0.7,0.85]});/* (2026-12-21, foliage.js) */parts.push({g,m:lm,name:m.name||''});});
  return parts;}

/* one of a thing in one spot: a bin or a bicycle standing inside its twin is left out (data/check_fronts.js counts them) */
function undouble(){const G=new Map(),KEY=/^(trash_can|bicycle|street_bench|potted_plant|chalkboard)$/;for(let n=MODEL_LIST.length,i=0;i<n;i++){const p=MODEL_LIST[i];if(!KEY.test(p.k))continue;const gx=Math.floor(p.x),gz=Math.floor(p.z);let hit=false;for(let a=-1;a<=1&&!hit;a++)for(let b=-1;b<=1&&!hit;b++)hit=(G.get((gx+a)*65536+gz+b)||[]).some(q=>q.k===p.k&&Math.hypot(q.x-p.x,q.z-p.z)<0.35&&Math.abs(q.y-p.y)<0.5);if(hit){p.out=true;continue;}const k=gx*65536+gz;let c=G.get(k);if(!c)G.set(k,c=[]);c.push(p);}
  let w=0;for(const p of MODEL_LIST)if(!p.out)MODEL_LIST[w++]=p;MODEL_LIST.length=w;}
export async function loadModels(){undouble();const by=new Map();for(const p of MODEL_LIST){let a=by.get(p.k);if(!a)by.set(p.k,a=[]);a.push(p);}
  if(!Q.low)for(const [far,nr] of [['bush_rail_d','bush_rail_f'],['bush_rail_e','bush_rail_g']]){const a=by.get(far);if(a){by.set(nr,a);KIND[far][2]=KIND[nr][0];}}/* (2026-12-29: the railway's bushes, small leaves near by and the light ones past 18 m) */
  const ld=new GLTFLoader();
  await Promise.all([...by].map(async([k,items])=>{let parts;const bg=/^bush_(?:full|rail)_([a-g])$/.exec(k);if(bg){const g=bushGeo(bg[1]);parts=[{g,m:folPatch(snowLeaf(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:0x060a05})),{light:true,crown:crownOf(g),k:[0.25,0.75,0.35]}),name:'leaves'}];}/* (2026-12-25, the owner: "update everything that is low rez": leaf by leaf, bushkit.js) */else try{parts=prep(await ld.loadAsync('assets/props/'+k+'.glb?v=7'));}catch(e){console.warn('[models] failed',k,e);return;}
    woodParts(k,parts);/* (2026-12-21, the owner: "perfect the nature vibe": the bench slats, picnic tables, crates, tables in procedural grain, edges worn) */
    const [r,turn]=KIND[k];const mats=items.map(p=>new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.y,p.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.ry+turn),new THREE.Vector3(p.s,p.s,p.s)));
    const tinted=items.some(p=>p.tint!==undefined);const cols=tinted?items.map(p=>new THREE.Color(p.tint??0xffffff)):null;
    /* the plain-coloured parts (no texture, solid, untinted) as one mesh in vertex colours: a bench or a lamp was a draw call per part */
    {const isT=n=>tinted&&(TINTPART[k]?TINTPART[k](n||''):true),pl=parts.filter(p=>p.m.isMeshLambertMaterial&&!p.m.map&&!p.m.alphaTest&&!p.m.transparent&&!isT(p.name));
      if(pl.length>1){const P=[],N=[],C=[];for(const {g,m} of pl){const q=g.index?g.toNonIndexed():g;if(!q.attributes.normal)q.computeVertexNormals();const pa=q.attributes.position,na=q.attributes.normal,ca=q.attributes.color,c=m.color;
          for(let i=0;i<pa.count;i++){P.push(pa.getX(i),pa.getY(i),pa.getZ(i));N.push(na.getX(i),na.getY(i),na.getZ(i));C.push(c.r*(ca?ca.getX(i):1),c.g*(ca?ca.getY(i):1),c.b*(ca?ca.getZ(i):1));}}
        const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));mg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));mg.setAttribute('color',new THREE.Float32BufferAttribute(C,3));mg.computeBoundingSphere();
        parts=parts.filter(p=>!pl.includes(p));parts.push({g:mg,m:new THREE.MeshLambertMaterial({vertexColors:true,emissive:pl[0].m.emissive}),name:'plain'});}}
    const ims=parts.map(({g,m,name})=>{const tint=tinted&&(TINTPART[k]?TINTPART[k](name||''):true);if(tint&&m.color)m.color.set(0xffffff);const im=new THREE.InstancedMesh(g,m,items.length);im.count=0;im.frustumCulled=false;if(tint)im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(items.length*3).fill(1),3);scene.add(im);
      {const ps=m.isMeshLambertMaterial&&!m.alphaTest&&!m.transparent?pspec(k,name):null;if(ps&&twin(m,ps))pbrMesh(im);}/* (2026-12-23, Step 2 realism: its real-material twin, pbr.js) */return im;});
    MK.kinds.push({k,items,mats,ims,cols,r2:(Q.low?r*0.7:r)**2,/* (low and Settings → Graphics Light: props to 70% of their range) */m2:(KIND[k][2]||0)**2});}));
  MK.ready=true;MK.lx=1e9;
  console.info('[models] real props:',[...by].map(([k,a])=>k+' '+a.length).join(', '));}

export function updateModels(){pbrTick();facadeTick();/* (2026-12-23, Step 2 realism: which material the look wants, pbr.js) */if(!MK.ready)return;const cx=camera.position.x,cz=camera.position.z;viewWedge();if(!wedgeMoved(MK,5))return;
  for(const K of MK.kinds){let n=0;for(let i=0;i<K.items.length;i++){const p=K.items[i];const d2=(p.x-cx)**2+(p.z-cz)**2;if(d2>K.r2||d2<K.m2||!inWedge(p.x,p.z,4))continue;for(const im of K.ims){im.setMatrixAt(n,K.mats[i]);if(im.instanceColor)im.setColorAt(n,K.cols[i]);}n++;}
    for(const im of K.ims){im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;if(n){im.computeBoundingSphere();im.frustumCulled=true;}}/* off-screen sets are skipped */}}
