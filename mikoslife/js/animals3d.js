// Real animated models (Quaternius, CC0: assets/animals/*.glb). Each instance is a skinned clone with its own
// animation mixer; spawnAnimal() returns {g, mixer, play(name), update(dt)} sized to the height asked for.
import {THREE} from './core.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const cache={};
function load(name){if(!cache[name])cache[name]=new GLTFLoader().loadAsync('assets/animals/'+name+'.glb').catch(e=>{console.warn('[animals] could not load',name,e);return null;});return cache[name];}

// height: metres from the ground to the top of the model; opt.tint = {materialName: colour}; returns null if the file is missing
export async function spawnAnimal(name,height,opt={}){
  const gl=await load(name);if(!gl)return null;
  const model=SkeletonUtils.clone(gl.scene);model.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(model);const h=box.max.y-box.min.y||1;const k=height/h;
  model.scale.multiplyScalar(k);model.position.y=-box.min.y*k;
  model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;const m=o.material;
    const tc=opt.tint&&opt.tint[m.name];o.material=new THREE.MeshLambertMaterial({map:m.map||null,color:tc!==undefined?new THREE.Color(tc):(m.color||new THREE.Color(1,1,1))});}});
  const g=new THREE.Group();g.add(model);
  const mixer=new THREE.AnimationMixer(model);const clips={};
  for(const c of gl.animations){const short=c.name.split('|').pop().replace(/\.\d+$/,'');if(!clips[short])clips[short]=c;}
  let cur=null;
  const api={g,model,mixer,clips,
    play(n,fade=0.3,speed=1){const c=clips[n];if(!c)return;const a=mixer.clipAction(c);a.timeScale=speed;if(cur===a)return;a.reset();if(!cur)a.time=Math.random()*c.duration;a.fadeIn(cur?fade:0).play();if(cur)cur.fadeOut(fade);cur=a;},
    speed(s){if(cur)cur.timeScale=s;},
    update(dt){mixer.update(dt);},
    bone(re){let b=null;model.traverse(o=>{if(!b&&o.isBone&&re.test(o.name))b=o;});return b;}};
  return api;}
