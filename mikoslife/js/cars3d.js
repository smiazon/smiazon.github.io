// Real car models (Kenney Car Kit, CC0: assets/vehicles/*.glb). Each model is merged into one geometry,
// sized to a real car (width ~1.85 m, length per type), sat on the ground and turned to face +z.
import {THREE} from './core.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {twin} from './pbr.js';/* (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps": the cars' paint and glass in Human vision, pbr.js) */

// name · length (m) · how common in traffic · how common parked
export const CAR_TYPES=[
  ['sedan',4.6,5,5],['suv',4.8,4,4],['suv-luxury',4.9,2,2],['hatchback-sports',4.2,2,3],['sedan-sports',4.5,1,1],
  ['taxi',4.7,3,1],['van',5.0,2,2],['delivery',5.8,1,1],['truck',5.4,1,1],['police',4.9,0.5,0.3],['garbage-truck',6.2,0.3,0],['ambulance',6.0,0.3,0],
];
const W=1.85;
export async function loadCarModels(){
  const ld=new GLTFLoader();
  const out=await Promise.all(CAR_TYPES.map(async([name,len,wt,wp])=>{
    try{const g=await ld.loadAsync('assets/vehicles/'+name+'.glb');g.scene.updateMatrixWorld(true);const geos=[];let map=null;
      g.scene.traverse(o=>{if(!o.isMesh)return;const ge=o.geometry.clone().applyMatrix4(o.matrixWorld);for(const k of Object.keys(ge.attributes))if(!['position','normal','uv'].includes(k))ge.deleteAttribute(k);geos.push(ge);map=map||o.material.map;});
      const geo=mergeGeometries(geos.map(x=>x.index?x.toNonIndexed():x));geo.computeBoundingBox();const b=geo.boundingBox;
      const sx=W/(b.max.x-b.min.x),sz=len/(b.max.z-b.min.z),sy=(sx+sz)/2;
      geo.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);geo.scale(sx,sy,sz);
      if(map)map.colorSpace=THREE.SRGBColorSpace;
      const mat=new THREE.MeshLambertMaterial({map,color:new THREE.Color(1.15,1.15,1.15),emissive:0x07070a});twin(mat,{rough:0.38,metal:0.12});/* (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps": a car's paint and glass, smooth enough to carry the sky and the lamps; actors.js's instanced sets are found at the top of the scene, pbr.js) */
      return {name,len,wt,wp,geo,mat};
    }catch(e){console.warn('[cars] could not load',name,e);return null;}}));
  const ok=out.filter(Boolean);console.info('[cars] real car models:',ok.map(t=>t.name).join(', '));return ok.length?ok:null;}
// weighted pick of a type index
export function pickType(types,key,rnd=Math.random()){let tot=0;for(const t of types)tot+=t[key];let r=rnd*tot;for(let i=0;i<types.length;i++){r-=types[i][key];if(r<=0)return i;}return 0;}
