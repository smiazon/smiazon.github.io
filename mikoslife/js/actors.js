// ============================================================================
//  MIKO — actors: Miko herself, the city's creatures, traffic, planes, effects
// ============================================================================
import {Q} from './quality.js';
import {FEEL} from './feel.js';import {ev as tipEv,learn as tipLearn} from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */
import {barkTex,THREE,PI,TAU,R,RI,pick,chance,clamp,lerp,damp,smooth,angDiff,mat,V3,_c,S,scene,camera,viewWedge,inWedge,wedgeMoved,VIEW,
  SPH,SPH0,CYL,CYL6,BOX,CONE,geoFrom,Batch,matProps,matGlow,rimify,uTime,glowTex,petalTex,heartTex,blobTex,PSys,
  moveCircle,pushOut,groundAt,solidAt,addObb,queryCols,mkCanvas,toTex,JPF,NEON,compMat,world,uWind,figFlat,NATU,WET_U} from './core.js';
import './naturelight.js';import {unwedge} from './unwedge.js';import './sunshade.js';/* (2026-12-22: the buildings' shade, the sky seen from the street, contact shadows) *//* (2026-12-21, the owner: "perfect the nature vibe": the trees' shade map, the shafts' sun, the lawn's bounce) */
import {shuttleKit} from './boats.js';import {CLK} from './daytime.js';
import {loadRealTrees,REAL_MID} from './realtrees.js';
import {fractalTree,leafAtlas,ATLAS_AVG} from './fractaltrees.js';import {folPatch} from './foliage.js';/* (2026-12-21, the owner: "perfect the nature vibe") */
import {lineAt} from './lines.js';import {poem} from './poems.js';import {factLine} from './wildfacts.js';import {human as townTalk} from './talk/memory.js';/* (2026-12-28) */
import {loadModels,MODEL_LIST} from './models.js';
import {loadCarModels,pickType} from './cars3d.js';
import {spawnAnimal} from './animals3d.js';
import {Body,PEOPLE,loadKits,updateBodies,herdRoots,seeded,SPECS,SHOWN,LIFE} from './people.js';
import {makeParkLife} from './parklife.js';
import {buildMiko,poseMiko,mikoZ} from './miko.js';import {phonePose} from './phone/phonepose.js';/* (2026-12-14, the owner: Miko using the smiphone) */
import {Caleche,caleches,standSpots,CAL} from './caleche.js';
import {Performer,updatePerformers,gearMesh,stoolParts,pianoParts,drumParts,crateParts,paintersGear} from './performers.js';
import {ICE,heightAt,maskAt,surfaceAt,M,isOpenNPC,npcBody,roadRoom,zoneAt,terrainRaw,ROADS,roadAt,PED_ROADS,CAR_ROADS,SPOTS,TREES,PARKED,TRAFFIC,XSTOP,ANIM,STATIONS,X0,X1,Z0,Z1,WATER,ORB_DEFS as WORLD_ORBS,START,FERRY_PATH,BELUGA,WATER_Y,DETAILS,APT} from './world.js';

export const events={bark:false};
export const audioQ=[];
const _v1=new V3(),_v2=new V3(),_v3=new V3(),_q=new THREE.Quaternion(),_m4=new THREE.Matrix4();

// ============================================================ effects
export const fx=new PSys(2600,glowTex,true,7);
export const softFx=new PSys(700,glowTex,false,6);
export const leafFx=new PSys(500,petalTex,false,6);
export const heartFx=new PSys(400,heartTex,false,7);
export const particles=[];
export function spawn(o){if(particles.length<2400)particles.push(o);}
/* SOFT SHADOWS (2026-12-21, the owner: "perfect the nature vibe"): the blob under whatever stands or flies has a penumbra. aSh per instance: x how
   soft (0 on the ground: a dark contact core and a soft rim; 1 high over it: wide and faint), y how square (0 round, 1 a soft rounded box: a bench, a
   table, a planter). shadowAt's h: how high the thing is over the ground (its shadow grows and softens with it); the props' own (benches, picnic
   tables, bins, planters, lamp posts, bushes, parasols: models.js) round the camera, in the same draw */
const SH_N=420;const shGeo=new THREE.PlaneGeometry(1,1).rotateX(-PI/2),shA=new THREE.InstancedBufferAttribute(new Float32Array(SH_N*2),2);shA.setUsage(THREE.DynamicDrawUsage);shGeo.setAttribute('aSh',shA);
const shMat=new THREE.MeshBasicMaterial({color:0x000000,map:blobTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
shMat.onBeforeCompile=sh=>{sh.uniforms.natC=NATU.natC;sh.vertexShader='attribute vec2 aSh;varying vec2 vSh;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSh=aSh;');
  sh.fragmentShader='varying vec2 vSh;uniform vec4 natC;\n'+sh.fragmentShader.replace('#include <map_fragment>',`{vec2 u=vMapUv*2.0-1.0;float p=mix(2.0,5.0,vSh.y),r=pow(pow(abs(u.x),p)+pow(abs(u.y),p),1.0/p);
    float a0=0.7*pow(1.0-smoothstep(0.15,1.0,r),1.3)+0.15*(1.0-smoothstep(0.0,0.4,r)),a1=0.3*(1.0-smoothstep(0.0,1.0,r))*(1.0-0.3*smoothstep(0.0,1.0,r));
    diffuseColor.a*=mix(a0,a1,vSh.x)*(0.82+0.18*natC.w);}`);};/* (a little darker under the sun) */
shMat.customProgramCacheKey=()=>'blobSoft';
export const shadows=new THREE.InstancedMesh(shGeo,shMat,SH_N);
shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);shadows.frustumCulled=false;shadows.renderOrder=1;shadows.userData.portalKeep=true;/* (Miko's own is one of them, in the flat too: core.js portalSet) */scene.add(shadows);let shN=0;
/* the paw step for the ground under Miko: snow crunches, a wet street splashes now and then, the flat's floor is wood, and outside the
   map's own surface picks it (on a bench, a step or a roof she stands above the ground: a hard tap) */
function pawSound(dog){if(S.indoor)return 'step_wood';if(S.rainAmt>0.5&&S.weather==='snow')return 'crunch';
  const s=dog.pos.y-heightAt(dog.pos.x,dog.pos.z,dog.pos.y)>0.3?'hard':surfaceAt(dog.pos.x,dog.pos.z,dog.pos.y);
  if((S.rainOnly||0)>0.5&&(s==='hard'||s==='stone')&&Math.random()<0.5)return 'splash';
  return s==='hard'?'step':'step_'+s;}
export function shadowAt(x,y,z,sx,sz,ry=0,h=0,sq=0){if(shN>=SH_N)return;const hh=h>0?Math.min(h,8):0,g=1+hh*0.2;_m4.compose(_v1.set(x,y+0.015,z),_q.setFromAxisAngle(_v2.set(0,1,0),ry),_v3.set(sx*g,1,sz*g));shA.setXY(shN,Math.min(1,hh/2.5),sq);shadows.setMatrixAt(shN++,_m4);}
export function shadowsBegin(){shN=0;}
/* the props' contact shadows (2026-12-21): [width, depth, square, soft] per model kind, times its scale; the list round the camera kept every 10 m */
const PSH={street_bench:[1.9,0.78,0.75,0.15],picnic_table:[2.1,1.9,0.7,0.1],trash_can:[0.75,0.75,0,0],planter_flowers:[1.4,1.4,0.8,0],heritage_lamp:[0.7,0.7,0,0],parasol:[2.6,2.6,0,0.85],terrace_table:[1.0,1.0,0.3,0.1],cafe_table:[0.9,0.9,0,0.1],
  bush_a:[1.5,1.5,0,0.2],bush_b:[1.5,1.5,0,0.2],bush_c:[1.5,1.5,0,0.2],bush_d:[1.5,1.5,0,0.2],bush_full_a:[1.1,1.1,0,0.2],bush_full_b:[1.1,1.1,0,0.2],bush_full_c:[1.1,1.1,0,0.2],ground_shrub:[0.9,0.9,0,0.2]};
const PSL={x:1e9,z:1e9,n:-1,list:[]};
function propShadows(){if(S.indoor&&!S.vibeOut)return;const cx=camera.position.x,cz=camera.position.z;
  if((cx-PSL.x)**2+(cz-PSL.z)**2>100||MODEL_LIST.length!==PSL.n){PSL.x=cx;PSL.z=cz;PSL.n=MODEL_LIST.length;PSL.list.length=0;for(const p of MODEL_LIST){const k=PSH[p.k];if(k&&(p.x-cx)**2+(p.z-cz)**2<3600)PSL.list.push(p);}}
  for(const p of PSL.list){if(shN>=SH_N-40)break;/* (room kept for the creatures) */const d2=(p.x-cx)**2+(p.z-cz)**2;if(d2>1600)continue;const k=PSH[p.k],s=p.s||1;shadowAt(p.x,p.y,p.z,k[0]*s,k[1]*s,p.ry||0,k[3]*2.5,k[2]);}}
export function shadowsEnd(){updateBodies();/* (every frame: the real people's props, and their instances up to the GPU) */propShadows();shadows.count=shN;shadows.instanceMatrix.needsUpdate=true;shA.needsUpdate=true;}
const PAW_N=320;export const PAWK={life:7,n:140,sz:1};/* (how long a print lasts and how many are kept: the snow keeps more, longer: wow.js) */const paws=new THREE.InstancedMesh(new THREE.CircleGeometry(0.03,6).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.45,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),PAW_N);paws.frustumCulled=false;paws.renderOrder=1;paws.userData.portalKeep=true;scene.add(paws);PAWK.m=paws;
const pawData=[];let pawI=0;for(let i=0;i<PAW_N;i++)pawData.push({x:0,y:-50,z:0,t:99,ry:0});
function stampPaw(x,y,z,ry){const p=pawData[pawI];pawI=(pawI+1)%Math.min(PAW_N,PAWK.n);p.x=x;p.y=y;p.z=z;p.t=0;p.ry=ry;}
export function updatePaws(dt){const lf=PAWK.life;for(let i=0;i<PAW_N;i++){const p=pawData[i];p.t+=dt;const s=p.t<lf?Math.pow(1-p.t/lf,lf>20?0.6:1):0;_m4.compose(_v1.set(p.x,p.y+0.014,p.z),_q.setFromAxisAngle(_v2.set(0,1,0),p.ry),_v3.set(s*PAWK.sz,1,s*1.3*PAWK.sz));paws.setMatrixAt(i,_m4);}paws.instanceMatrix.needsUpdate=true;}
// rain
const RAIN_N=3200;
export const rain=(()=>{const pos=new Float32Array(RAIN_N*6),end=new Float32Array(RAIN_N*2),spd=new Float32Array(RAIN_N*2);for(let i=0;i<RAIN_N;i++){const x=Math.random(),y=Math.random(),z=Math.random(),s=Math.random();pos.set([x,y,z,x,y,z],i*6);end[i*2]=0;end[i*2+1]=1;spd[i*2]=s;spd[i*2+1]=s;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('endf',new THREE.BufferAttribute(end,1));g.setAttribute('spd',new THREE.BufferAttribute(spd,1));
  const m=new THREE.ShaderMaterial({uniforms:{uTime,uWind,uC:{value:new V3()},amt:{value:1},boost:{value:1},boxK:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float endf;attribute float spd;uniform float uTime,amt,boost,boxK;uniform vec3 uC;uniform vec4 uWind;varying float vA;
    void main(){vec3 B=vec3(36.0,24.0,36.0)*boxK;vec3 b=position;float v=0.9+spd*0.7;vec3 p;p.x=uC.x+(fract(b.x-uC.x/B.x)-0.5)*B.x;p.z=uC.z+(fract(b.z-uC.z/B.z)-0.5)*B.z;p.y=uC.y-8.0*boxK+fract(b.y-uTime*v/B.y)*B.y;
    p.x+=sin(uTime*0.6+b.y*37.0)*0.5;p.z+=cos(uTime*0.45+b.x*29.0)*0.4;p.xz+=uWind.xy*(uWind.z-0.5)*(uC.y+16.0-p.y)*0.5;/* (carried downwind as they fall: the shared wind) */p+=endf*vec3(0.03,0.035,0.02)*boost;/* snowflakes drift (boost: the opening's dream snow in the flat, bigger and brighter, onboard.js) */vec4 mv=viewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;float d=-mv.z;vA=(1.0-smoothstep(4.0,22.0,d))*step(spd,amt*0.7);}`,
    fragmentShader:`uniform float boost;varying float vA;void main(){gl_FragColor=vec4(vec3(0.82,0.85,0.9)*vA*0.9*boost,1.0);}`});
  const l=new THREE.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=6;scene.add(l);return m;})();
// rain streaks (the snow above uses the same trick, but slow and drifting)
export const rainL=(()=>{const N=RAIN_N;const pos=new Float32Array(N*6),end=new Float32Array(N*2),spd=new Float32Array(N*2);for(let i=0;i<N;i++){const x=Math.random(),y=Math.random(),z=Math.random(),s=Math.random();pos.set([x,y,z,x,y,z],i*6);end[i*2]=0;end[i*2+1]=1;spd[i*2]=s;spd[i*2+1]=s;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('endf',new THREE.BufferAttribute(end,1));g.setAttribute('spd',new THREE.BufferAttribute(spd,1));
  const m=new THREE.ShaderMaterial({uniforms:{uTime,uWind,uC:{value:new V3()},amt:{value:0},boost:{value:1},boxK:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute float endf;attribute float spd;uniform float uTime,amt,boost,boxK;uniform vec3 uC;uniform vec4 uWind;varying float vA;
    void main(){vec3 B=vec3(34.0,24.0,34.0)*boxK;vec3 b=position;float v=11.0+spd*5.0;vec3 p;p.x=uC.x+(fract(b.x-uC.x/B.x)-0.5)*B.x;p.z=uC.z+(fract(b.z-uC.z/B.z)-0.5)*B.z;p.y=uC.y-8.0*boxK+fract(b.y-uTime*v/B.y)*B.y;
    vec2 wd=uWind.xy*(uWind.z-0.5)*0.12;p.xz+=wd*(uC.y+16.0-p.y);p+=endf*vec3(0.05+wd.x*0.45,0.45,0.03+wd.y*0.45);/* (slanting with the wind) */vec4 mv=viewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;float d=-mv.z;vA=(1.0-smoothstep(4.0,18.0,d))*step(spd,amt)*(0.6+endf*0.4);}`,
    fragmentShader:`uniform float boost;varying float vA;void main(){gl_FragColor=vec4(vec3(0.5,0.55,0.68)*vA*0.6*boost,1.0);}`});
  const l=new THREE.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=6;scene.add(l);return m;})();
const RIP_N=80;export const ripples=new THREE.InstancedMesh(new THREE.RingGeometry(0.82,1,18).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),RIP_N);
ripples.instanceMatrix.setUsage(THREE.DynamicDrawUsage);ripples.frustumCulled=false;ripples.renderOrder=2;scene.add(ripples);const ripData=[];for(let i=0;i<RIP_N;i++){ripData.push({x:0,y:0,z:0,t:Math.random(),life:R(0.6,1.1),s:R(0.18,0.4)});ripples.setColorAt(i,new THREE.Color(0,0,0));}
export function updateRipples(dt){for(let i=0;i<RIP_N;i++){const r=ripData[i];r.t+=dt;if(r.t>r.life){r.t=0;r.life=R(0.5,1);for(let k=0;k<4;k++){const x=camera.position.x+R(-10,10),z=camera.position.z+R(-10,10);const c=maskAt(x,z);if(c===M.ROAD||c===M.WALK||c===M.WATER||c===M.RES){r.x=x;r.z=z;r.y=c===M.WATER?WATER_Y+0.02:heightAt(x,z)+0.02;break;}}r.s=R(0.12,0.35);}
  const k=r.t/r.life;_m4.compose(_v1.set(r.x,r.y,r.z),_q.identity(),_v3.setScalar(r.s*k+0.01));ripples.setMatrixAt(i,_m4);const a=(1-k)*0.35*(S.rainOnly||0);ripples.setColorAt(i,_c.setRGB(a*0.8,a*0.9,a*1.2));}
  ripples.instanceMatrix.needsUpdate=true;ripples.instanceColor.needsUpdate=true;}


// ------------------------------------------------------------ trees: branching trunks, clustered leafy crowns, tiered pines, snow when it snows
const NONIDX=new WeakMap();const flat=g=>{if(!g.index)return g;let f=NONIDX.get(g);if(!f){f=g.toNonIndexed();NONIDX.set(g,f);}return f;};/* cylinders and cones are indexed: merged vertex by vertex they fell apart into slivers (the 'stick' trunks) */
function mergeC(list){for(const it of list)it.g=flat(it.g);let n=0;for(const it of list)n+=it.g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;const nm=new THREE.Matrix3(),v=new V3(),col=new THREE.Color();
  for(const it of list){const g=it.g,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;nm.getNormalMatrix(it.m);col.set(it.c);if(ua)for(let i=0;i<pa.count;i++){U[(o+i)*2]=ua.getX(i);U[(o+i)*2+1]=ua.getY(i)*(it.vr||1);}
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(it.m);P.set([v.x,v.y,v.z],(o+i)*3);v.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();N.set([v.x,v.y,v.z],(o+i)*3);
      const sh=it.shade?it.shade(i,pa):1;C.set([col.r*sh,col.g*sh,col.b*sh],(o+i)*3);}o+=pa.count;}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(N,3));out.setAttribute('color',new THREE.BufferAttribute(C,3));out.setAttribute('uv',new THREE.BufferAttribute(U,2));return out;}
// a lumpy leaf clump: noisy icosphere with soft (spherical) normals
const BLOB=(()=>{const g=new THREE.IcosahedronGeometry(1,1);const pa=g.attributes.position,v=new V3();
  for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i);const n=Math.sin(v.x*5.1+v.y*3.3)*Math.sin(v.z*4.7-v.y*2.9)*0.5+Math.sin(v.x*11.0+v.z*9.0)*0.2;v.multiplyScalar(1+n*0.22);pa.setXYZ(i,v.x,v.y,v.z);}
  g.computeVertexNormals();for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).normalize();g.attributes.normal.setXYZ(i,v.x,v.y,v.z);}return g;})();
const TCYL=new THREE.CylinderGeometry(0.62,1,1,6,1).translate(0,0.5,0);const SNOWB=new THREE.IcosahedronGeometry(1,0);const LBLOB=new THREE.IcosahedronGeometry(1,0);
const TCONE=new THREE.ConeGeometry(1,1,9,1).translate(0,0.5,0);
function limb(list,x0,y0,z0,x1,y1,z1,r,g=TCYL){const d=new V3(x1-x0,y1-y0,z1-z0),L=d.length();const q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize());
  list.push({g,m:new THREE.Matrix4().compose(new V3(x0,y0,z0),q,new V3(r,L,r)),c:0xffffff,vr:Math.max(0.4,L*6)});}/* vr: the bark tiles by the limb's length */
// a trunk piece: 10 sides, gently irregular in section, tapering 18 %; and the root flare at its foot, buttress lobes spreading into the ground
const TTRUNK=(()=>{const g=new THREE.CylinderGeometry(0.82,1,1,10,5).translate(0,0.5,0);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),a=Math.atan2(z,x),k=1+0.07*Math.sin(a*3+y*7)+0.05*Math.sin(a*7-y*11);pa.setXYZ(i,x*k,y,z*k);}g.computeVertexNormals();return g;})();
const TROOT=(()=>{const g=new THREE.CylinderGeometry(1,1,1,14,3).translate(0,0.5,0);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),a=Math.atan2(z,x),lobe=Math.max(0,Math.sin(a*5+1.3)),f=1+(1-y)*(1-y)*(0.5+0.9*lobe);pa.setXYZ(i,x*f,y-0.15,z*f);}g.computeVertexNormals();return g;})();
function trunk(wood,rnd,tr,lens){wood.push({g:TROOT,m:mat(0,0,0,0,rnd(0,6),0,tr,0.06,tr),c:0xffffff,vr:0.4});let x=0,y=0,z=0,r=tr;for(const len of lens){const x2=x+rnd(-0.02,0.02),z2=z+rnd(-0.02,0.02),y2=y+len;limb(wood,x,y,z,x2,y2,z2,r,TTRUNK);x=x2;y=y2;z=z2;r*=0.82;}return {x,y,z,r};}
// deciduous variant in unit space (height 1, crown radius ~1 across x/z; the instance scales by r,h,r)
function oakVariant(seed){let sd=seed*9301+49297;const rnd=(a,b)=>{sd=(sd*9301+49297)%233280;return a+(b-a)*sd/233280;};
  /* proportions in tree heights (instance scales uniformly by h, crown width by r) */
  const wood=[],leaf=[],snow=[];const tr=0.034;
  const F=trunk(wood,rnd,tr,[0.16,0.14,0.12]);/* a trunk with a slight lean and wobble, up to its fork */
  const nb=3+Math.floor(rnd(0,2));const ends=[];
  for(let i=0;i<nb;i++){const a=i/nb*TAU+rnd(-0.5,0.5),rr=rnd(0.12,0.2),up=rnd(0.14,0.24);const ex=F.x+Math.cos(a)*rr,ez=F.z+Math.sin(a)*rr,ey=F.y+up;limb(wood,F.x,F.y-0.012,F.z,ex,ey,ez,F.r*rnd(0.66,0.8));/* the main limbs from the fork */
    for(let k=0;k<2;k++){const a2=a+rnd(-0.8,0.8),r2=rnd(0.07,0.13),bx=ex+Math.cos(a2)*r2,bz=ez+Math.sin(a2)*r2,by=ey+rnd(0.06,0.16);limb(wood,ex,ey,ez,bx,by,bz,F.r*0.38);ends.push([bx,by,bz]);}}
  for(let k=0;k<2;k++){const yy=rnd(0.22,0.33),a=rnd(0,TAU),bx=Math.cos(a)*0.19,bz=Math.sin(a)*0.19;limb(wood,0,yy,0,bx,yy+0.12,bz,tr*0.3);ends.push([bx,yy+0.12,bz]);}/* a lower branch or two off the trunk */
  const put=(x,y,z,s)=>{const shade=(i,pa)=>{const ny=pa.getY(i);return 0.7+0.4*(ny*0.5+0.5)*(0.55+0.45*y);};
    leaf.push({g:BLOB,m:mat(x,y,z,rnd(0,3),rnd(0,3),0,s*rnd(0.95,1.2),s*0.82,s*rnd(0.95,1.2)),c:0xffffff,shade});
    if(y>0.62)snow.push({g:SNOWB,m:mat(x,y+s*0.45,z,0,rnd(0,3),0,s*0.72,s*0.22,s*0.72),c:0xffffff});};
  for(const [x,y,z] of ends)put(x,y+0.03,z,rnd(0.13,0.17));
  put(F.x,0.72,F.z,0.22);put(F.x+rnd(-0.08,0.08),0.88,F.z+rnd(-0.08,0.08),0.16);put(F.x+rnd(-0.12,0.12),0.62,F.z+rnd(-0.12,0.12),0.17);
  return {wood:mergeC(wood),leaf:mergeC(leaf),snow:mergeC(snow)};}
function poplarVariant(seed){let sd=seed*5741+7;const rnd=(a,b)=>{sd=(sd*9301+49297)%233280;return a+(b-a)*sd/233280;};
  const wood=[],leaf=[],snow=[];trunk(wood,rnd,0.022,[0.2,0.18,0.14]);
  for(let i=0;i<9;i++){const f=i/8,y=0.22+f*0.7,s=0.13-Math.abs(f-0.35)*0.07;const shade=(k,pa)=>0.72+0.35*(pa.getY(k)*0.5+0.5)*(0.6+0.4*f);
    leaf.push({g:BLOB,m:mat(rnd(-0.02,0.02),y,rnd(-0.02,0.02),rnd(0,3),rnd(0,3),0,s*0.85,s*1.5,s*0.85),c:0xffffff,shade});if(f>0.6)snow.push({g:SNOWB,m:mat(0,y+s*0.9,0,0,rnd(0,3),0,s*0.5,s*0.3,s*0.5),c:0xffffff});}
  return {wood:mergeC(wood),leaf:mergeC(leaf),snow:mergeC(snow)};}
function pineVariant(seed){let sd=seed*7919+13;const rnd=(a,b)=>{sd=(sd*9301+49297)%233280;return a+(b-a)*sd/233280;};
  const wood=[],leaf=[],snow=[];trunk(wood,rnd,0.026,[0.3,0.3,0.3]);
  const tiers=5;for(let i=0;i<tiers;i++){const f=i/(tiers-1),y=0.12+f*0.62,r=0.3-f*0.22,hh=0.34-f*0.08;const ry=rnd(0,TAU);
    const shade=(k,pa)=>0.75+0.35*(pa.getY(k)+0.0);
    leaf.push({g:TCONE,m:mat(0,y,0,rnd(-0.05,0.05),ry,rnd(-0.05,0.05),r*rnd(0.92,1.05),hh,r*rnd(0.92,1.05)),c:0xffffff,shade});
    snow.push({g:TCONE,m:mat(0,y+hh*0.34,0,0,ry,0,r*0.8,hh*0.6,r*0.8),c:0xffffff});}
  return {wood:mergeC(wood),leaf:mergeC(leaf),snow:mergeC(snow)};}
// far trees: a trunk and three chunky clumps (or two cones), a snow cap
function oakLow(){const leaf=[{g:TCYL,m:mat(0,0,0,0,0,0,0.03,0.5,0.03),c:0x5a4a40},{g:LBLOB,m:mat(0,0.7,0,0,0,0,0.3,0.24,0.3),c:0xffffff},{g:LBLOB,m:mat(0.17,0.58,0.05,0,1,0,0.2,0.17,0.2),c:0xd8d8d8},{g:LBLOB,m:mat(-0.15,0.6,-0.1,0,2,0,0.2,0.17,0.2),c:0xe0e0e0}];
  return {leaf:mergeC(leaf),snow:mergeC([{g:SNOWB,m:mat(0,0.9,0,0,0,0,0.24,0.08,0.24),c:0xffffff}])};}
function poplarLow(){return {leaf:mergeC([{g:TCYL,m:mat(0,0,0,0,0,0,0.02,0.4,0.02),c:0x5a4a40},{g:LBLOB,m:mat(0,0.58,0,0,0,0,0.11,0.4,0.11),c:0xffffff}]),snow:mergeC([{g:SNOWB,m:mat(0,0.97,0,0,0,0,0.06,0.04,0.06),c:0xffffff}])};}
function pineLow(){return {leaf:mergeC([{g:TCONE,m:mat(0,0.1,0,0,0,0,0.3,0.55,0.3),c:0xffffff},{g:TCONE,m:mat(0,0.45,0,0,0,0,0.2,0.5,0.2),c:0xf0f0f0}]),snow:mergeC([{g:TCONE,m:mat(0,0.62,0,0,0,0,0.15,0.35,0.15),c:0xffffff}])};}
export const TREE_SNOW=[];
/* (2026-12-21, the owner: "perfect the nature vibe") the procedural trees are grown fractally now (fractaltrees.js: oak, maple, elm, spruce,
   white pine, Lombardy poplar), leaf cards in a canvas atlas, foliage.js shading, each tree warped by its own seed; ?oldtrees: the old blobs.
   TREE_LEAF: their leaf materials, {m, near (carded) or far}, for realtrees.js matchProcedural */
export const TREE_LEAF=[];const OLDTREES=/[?&]oldtrees/.test(location.search);
const TR={kinds:[],lx:1e9,lz:1e9};window.__mikoTR=TR;/* (2026-12-21, the owner: "perfect the nature vibe": a handle for measuring the trees' cost) */
function buildTrees(){
  const woodMat=new THREE.MeshLambertMaterial({map:barkTex(),color:0xc8b8a8,vertexColors:true,emissive:0x070504});/* furrowed bark */
  const leafMat=new THREE.MeshLambertMaterial({vertexColors:true});
  const snowMat=new THREE.MeshLambertMaterial({color:0xe8eef6,emissive:0x1a1e28});
  const OL=oakLow(),PL=pineLow(),QL=poplarLow();
  const kinds=OLDTREES?[[0,oakVariant(1)],[0,oakVariant(2)],[0,oakVariant(3)],[1,pineVariant(4)],[1,pineVariant(5)],[2,poplarVariant(6)],[2,poplarVariant(7)]]
    :[[0,'oak',1],[0,'maple',2],[0,'elm',3],[1,'spruce',4],[1,'pine',5],[2,'poplar',6],[2,'poplar',7]].map(([t,k,s])=>[t,fractalTree(k,s)]);
  const groups=kinds.map(()=>[]);
  TREES.forEach(t=>{const opts=kinds.map((k,i)=>i).filter(i=>kinds[i][0]===t.t);const vi=opts[(t.rk!==undefined?t.rk:Math.abs(Math.floor(t.x*7.3+t.z*3.1)))%opts.length];groups[vi].push(t);});
  const leafy=new Set([leafMat]);
  /* one set of materials per variant (no more draws: each variant is its own instanced set already), so its bark, leaves and snow warp alike */
  const fol=V=>{const lc=1/Math.max(0.3,(ATLAS_AVG.r+ATLAS_AVG.g*2+ATLAS_AVG.b)/4)**0.5,o={warp:true,crown:V.crown,h:1,narrow:[0.78,0.98],lobe:0.12,lean:0.03};
    const near=folPatch(new THREE.MeshLambertMaterial({map:leafAtlas(),color:new THREE.Color(lc,lc,lc),vertexColors:true,alphaTest:0.5,side:THREE.DoubleSide}),{...o,alpha:true,light:true,k:[0.6,0.5,1]});
    const far=folPatch(new THREE.MeshLambertMaterial({vertexColors:true}),{...o,light:true,k:[0.5,0.6,0.8]});
    TREE_LEAF.push({m:near,near:true,c0:near.color.clone()},{m:far,near:false,c0:far.color.clone()});leafy.add(near);leafy.add(far);
    return {wood:folPatch(woodMat.clone(),o),leaf:near,snow:folPatch(snowMat.clone(),o),far,farSnow:folPatch(snowMat.clone(),o)};};
  kinds.forEach(([type,V],vi)=>{const list=groups[vi];if(!list.length)return;const pine=type===1;
    const mats=list.map(t=>{const h=type?t.h:t.h*1.15,w=h*(type===2?1:clamp((t.r/t.h)/0.3,0.75,1.5));return new THREE.Matrix4().compose(new V3(t.x,t.y-0.15,t.z),new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),(t.x*1.7+t.z)%TAU),new V3(w,h,w));});
    const cols=list.map(t=>t.c.clone().multiplyScalar(1.35));
    const mk=(g,m,snow)=>{const im=new THREE.InstancedMesh(g,m,list.length);im.count=0;im.frustumCulled=false;if(!snow&&leafy.has(m))im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(list.length*3),3);scene.add(im);if(snow)TREE_SNOW.push(im);return im;};
    if(OLDTREES){const L=type===2?QL:pine?PL:OL;TR.kinds.push({list,mats,cols,near:[mk(V.wood,woodMat),mk(V.leaf,leafMat),mk(V.snow,snowMat,true)],far:[mk(L.leaf,leafMat),mk(L.snow,snowMat,true)]});return;}
    const F=fol(V);TR.kinds.push({list,mats,cols,near:[mk(V.wood,F.wood),mk(V.leaf,F.leaf),mk(V.snow,F.snow,true)],far:[mk(V.low.leaf,F.far),mk(V.low.snow,F.farSnow,true)]});});
  if(!OLDTREES)console.info('[trees] fractal variants, vertices (wood, leaves, far):',kinds.map(k=>k[1].verts.join('/')).join(' · '));
}
let REAL_R2=0;export function handoverTrees(set,r){REAL_R2=r*r;for(const k of TR.kinds)k.real=k.list.map(t=>set.has(t));TR.lx=1e9;}
// swap detailed / simple trees around the camera (re-sorted every ~8 m of movement)
export function updateTrees(){const cx=camera.position.x,cz=camera.position.z,hi=camera.position.y>60;viewWedge();if(hi===TR.hi&&!wedgeMoved(TR,8))return;if(hi!==TR.hi){TR.lx=cx;TR.lz=cz;TR.yaw=VIEW.yaw;TR.all=VIEW.all;}TR.hi=hi;
  const NEAR=70*70,FAR=(S.fogBase>0.003?(camera.position.y>60?1100:470):1600)**2*Q.trees*Q.trees,TH=490000*Q.trees*Q.trees,TH2=1e6*Q.trees*Q.trees;/* (low: shorter, thinner sooner) */// with the night fog on they vanish by ~470 m; fog off: draw them far
  for(const k of TR.kinds){let n=0,f=0;
    for(let i=0;i<k.list.length;i++){const t=k.list[i],d=(t.x-cx)**2+(t.z-cz)**2;
      if(d>FAR)continue;if(d>TH&&(i&1||d>TH2&&i&2))continue;/* (past 700 m every second tree, past 1 km every fourth: a canopy line there, not trees) */if(k.real&&k.real[i]&&d<REAL_R2)continue;/* drawn by the real models */if(!inWedge(t.x,t.z,t.h))continue;/* behind the camera */
      if(d<NEAR){for(const im of k.near){im.setMatrixAt(n,k.mats[i]);if(im.instanceColor)im.setColorAt(n,k.cols[i]);}n++;}
      else{for(const im of k.far){im.setMatrixAt(f,k.mats[i]);if(im.instanceColor)im.setColorAt(f,k.cols[i]);}f++;}}
    for(const im of k.near){im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;if(n){im.computeBoundingSphere();im.frustumCulled=true;}}
    for(const im of k.far){im.count=f;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;if(f){im.computeBoundingSphere();im.frustumCulled=true;}}}}

// ============================================================ trees + parked cars (instanced)
export function buildInstances(){
  buildTrees();
  // parked cars
  const pg=carGeo();const pm=new THREE.InstancedMesh(pg,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}),PARKED.length);
  PARKED.forEach((p,i)=>{_m4.compose(_v1.set(p.x,heightAt(p.x,p.z),p.z),_q.setFromAxisAngle(_v2.set(0,1,0),p.ry),_v3.set(1,1,1));pm.setMatrixAt(i,_m4);pm.setColorAt(i,new THREE.Color(p.classic?pick([0xd8202a,0x2aa0d8,0xf0e0c0,0x2a8a4a]):pick([0x1a1a1f,0x3a3c44,0x6a6e76,0xd8dce4,0x5a1a1a,0x1a2a4a,0x2a4a3a,0x8a8a8a])));});
  pm.frustumCulled=false;scene.add(pm);
  // real car models replace the box cars once they load (kept as a fallback if they don't)
  CARS_READY.then(T=>{if(!T)return;const by=T.map(()=>[]);PARKED.forEach((p,i)=>by[pickType(T,'wp',Math.abs(Math.sin(p.x*12.99+p.z*78.23))%1)].push(p));
    T.forEach((t,k)=>{const L=by[k];if(!L.length)return;const im=new THREE.InstancedMesh(t.geo,t.mat,L.length);L.forEach((p,i)=>{_m4.compose(_v1.set(p.x,heightAt(p.x,p.z),p.z),_q.setFromAxisAngle(_v2.set(0,1,0),p.ry),_v3.set(1,1,1));im.setMatrixAt(i,_m4);});im.computeBoundingSphere();im.userData.park=1;/* (they stand still: sunmap.js) */scene.add(im);});
    pm.visible=false;
    // Québec plates, on the back only (Québec has no front plate): "Je me souviens"
    {const c=mkCanvas(256,128),q=c.getContext('2d');q.fillStyle='#f8f8f4';q.fillRect(0,0,256,128);q.strokeStyle='#1a3a8a';q.lineWidth=5;q.strokeRect(4,4,248,120);q.fillStyle='#1a3a8a';q.textAlign='center';q.font='bold 22px Arial,sans-serif';q.fillText('QUÉBEC',128,30);
      q.font='bold 54px "Arial Narrow",Arial,sans-serif';q.fillStyle='#1a2a5a';q.fillText('M1K 0 42',128,84);q.font='italic 18px Georgia,serif';q.fillStyle='#1a3a8a';q.fillText('Je me souviens',128,114);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
      const all=[];T.forEach((t,k)=>{for(const p of by[k])all.push([p,t.len]);});const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42,0.21),new THREE.MeshLambertMaterial({map:tex,emissive:0x1a1a1a}),all.length*2);let n=0;
      for(const [p,len] of all){const y=heightAt(p.x,p.z)+0.5;for(const e of [-1]){_m4.compose(_v1.set(p.x+Math.sin(p.ry)*e*(len/2+0.02),y,p.z+Math.cos(p.ry)*e*(len/2+0.02)),_q.setFromAxisAngle(_v2.set(0,1,0),p.ry+(e>0?0:PI)),_v3.set(1,1,1));im.setMatrixAt(n++,_m4);}}
      im.count=n;im.computeBoundingSphere();scene.add(im);}});
  // traffic light heads (live)
  TRAFFIC.forEach(t=>{const m=new THREE.MeshBasicMaterial({color:0x000000});const lamp=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.3,0.4),m);lamp.position.set(t.x,3.9,t.z);scene.add(lamp);t.mat=m;});
}
function carGeo(){return geoFrom(b=>{b.add(BOX,mat(0,0.55,0,0,0,0,1.8,0.6,4.3),0xffffff);b.add(BOX,mat(0,1.08,-0.2,0,0,0,1.6,0.55,2.3),0x10141a);b.add(BOX,mat(0,1.37,-0.2,0,0,0,1.55,0.04,2.2),0xffffff);for(const x of [-0.85,0.85])for(const z of [-1.4,1.4])b.add(CYL,mat(x,0.32,z,0,0,PI/2,0.32,0.22,0.32),0x111111);b.add(BOX,mat(0,0.6,2.16,0,0,0,1.4,0.18,0.02),0xfff4d8);b.add(BOX,mat(0,0.62,-2.16,0,0,0,1.5,0.14,0.02),0xff2020);});}

// ============================================================ MIKO — the dog + customization
export const CUSTOM_DEFAULT={name:'Miko',coat:'#b8612e',mark:'#f4efe8',chest:true,socks:true,blaze:true,tailtip:true,collar:'#2bd9c9',collarGlow:true,outfit:'sweater',outfitColor:'#29498a',hat:'tuque',hatColor:'#c8202c',nose:'#1a1210'};
export let custom={...CUSTOM_DEFAULT};try{const s=JSON.parse(localStorage.getItem('miko.custom')||'null');if(s)custom={...CUSTOM_DEFAULT,...s};}catch(e){}
const coatMat=rimify(new THREE.MeshLambertMaterial({flatShading:false,emissive:0x140c08}));
const coatShade=rimify(new THREE.MeshLambertMaterial({flatShading:false,emissive:0x100a06}));
const markMat=rimify(new THREE.MeshLambertMaterial({flatShading:false,emissive:0x1d1c26}));
const outfitMat=rimify(new THREE.MeshLambertMaterial({flatShading:true}));
const outfitShine=new THREE.MeshPhongMaterial({flatShading:true,shininess:90,specular:0xffffff});
const ledMat=new THREE.MeshBasicMaterial();const collarMat=new THREE.MeshLambertMaterial({flatShading:true});const collarLed=new THREE.MeshBasicMaterial();
const hatMat=rimify(new THREE.MeshLambertMaterial({flatShading:true}));const pomMat=new THREE.MeshLambertMaterial({color:0xf4f0e8,flatShading:true});
const noseMat=new THREE.MeshLambertMaterial({color:0x111111});const eyeMat=new THREE.MeshLambertMaterial({color:0x140a06});const pinkMat=new THREE.MeshLambertMaterial({color:0xd98f98,emissive:0x2a0a10,flatShading:true});const whiteMat=new THREE.MeshBasicMaterial({color:0xffffff});
function part(parent,geo,m,p,s,r){const o=new THREE.Mesh(geo,m);o.position.set(...p);if(s)o.scale.set(...s);if(r)o.rotation.set(...r);parent.add(o);return o;}
export const dog={pos:new V3(150,0,505),yaw:PI,speed:0,vy:0,grounded:true,phase:0,idleT:0,sit:0,sitReq:false,sniff:0,barkT:0,happyT:0,pant:0,blinkT:2,lookY:0,lookP:0,sneak:false,airT:0,prevYaw:PI};
export const D={};const _qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_eu=new THREE.Euler();
const MARK={chest:[],socks:[],tailtip:[],blaze:[]};
buildMiko(D);/* js/miko.js: the hand-shaped Italian greyhound, every joint updateDog drives */
export function applyCustom(c){
  custom={...c};try{localStorage.setItem('miko.custom',JSON.stringify(custom));}catch(e){}
  const coat=new THREE.Color(c.coat);coatMat.color.copy(coat);coatShade.color.copy(coat).multiplyScalar(0.8);markMat.color.set(c.mark);
  const setMark=(list,on,shade)=>list.forEach(m=>{m.material=on?markMat:(shade&&m.material===coatShade?coatShade:coatMat);});
  MARK.chest.forEach((m,i)=>m.material=c.chest?markMat:(i===1||i===3?coatShade:coatMat));
  MARK.socks.forEach(m=>m.material=c.socks?markMat:coatMat);MARK.tailtip.forEach(m=>m.material=c.tailtip?markMat:coatMat);MARK.blaze.forEach(m=>m.visible=!!c.blaze);D.jawCoat.visible=!c.blaze;
  for(const k in D.outfits)D.outfits[k].visible=c.outfit===k;
  const oc=new THREE.Color(c.outfitColor);outfitMat.color.copy(oc);outfitShine.color.copy(oc);ledMat.color.copy(oc).multiplyScalar(2.2);
  collarMat.color.set(c.collar);collarLed.color.set(c.collar).multiplyScalar(c.collarGlow?2.4:0.6);D.collarL.visible=!!c.collarGlow;
  D.hat.visible=c.hat==='tuque';D.beret.visible=c.hat==='beret';hatMat.color.set(c.hatColor);noseMat.color.set(c.nose);
}
applyCustom(custom);
/* the bark (2026-12-06, the owner: "more handdrawn like the white line concept"): no blue glow ring now, but white marker strokes round her, the
   pickline.js way: three broken arcs and a fainter second pass of the pen, wobbling, redrawn 8 times a second (a boil), spreading and fading */
const ringMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uA:{value:0},uT:{value:0},uS:{value:1}},
  vertexShader:'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform float uA,uT,uS;varying vec2 vU;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(h1(i),h1(i+1.0),f);}
void main(){float r=length(vU),a=atan(vU.y,vU.x),st=floor(uT*8.0),w=0.022/uS+0.006;
  float r0=0.86+(n1(a*2.2+st*1.7)-0.5)*0.09,r1=0.8+(n1(a*2.6+st*2.3+9.0)-0.5)*0.11;
  float gap=step(0.16,fract(a/6.2831853*3.0+0.08+h1(st)*0.06));/* (three strokes, lifted between) */
  float pr=0.65+0.35*n1(a*9.0+st*3.0);/* (the pen's pressure) */
  float e=(1.0-smoothstep(w*0.5,w,abs(r-r0)))*gap*pr,e2=(1.0-smoothstep(w*0.35,w*0.7,abs(r-r1)))*step(0.42,fract(a/6.2831853*2.0+0.3))*0.5;
  float al=max(e,e2)*uA;if(al<0.01)discard;gl_FragColor=vec4(1.0,1.0,1.0,al);}`});
export const ringFx=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-PI/2),ringMat);ringFx.onBeforeRender=()=>{ringMat.uniforms.uA.value=ringFx.material.opacity;ringMat.uniforms.uS.value=ringFx.scale.x;ringMat.uniforms.uT.value=performance.now()/1000;};ringFx.renderOrder=8;scene.add(ringFx);export let ringT={v:9};

const GAITS={walk:{off:[0.25,0.75,0,0.5],duty:0.64,A:0.36,K:0.7,stride:0.36},trot:{off:[0,0.5,0.5,0],duty:0.5,A:0.5,K:1.0,stride:0.62},gallop:{off:[0.58,0.48,0.0,0.1],duty:0.32,A:0.95,K:1.4,stride:1.55}};
const _wp=new V3();
// ---------------------------------------------------------------- moving into place (2026-12-01, the owner: no jump to get on the sofa, no snap into the piano):
// moveToPose(x,y,z,yaw,{d,keep,done,noArc}) walks, turns and, when the height changes, steps Miko up or down to a spot in 0.3-0.6 s
// (by the distance and the turn; a climb by its height), her own physics paused till she's there. Up or down more than 10 cm she
// climbs: a little crouch, the front paws up (or down) first, then the back ones, the body following their heights, pitched to them;
// the higher, the deeper the crouch, the bigger the push and the longer it takes (sat, 0..1). A path over something low on the way
// arcs over it. In the flat the same climb happens by itself: walking into a ledge up to CLIMB high (and no higher than CLIMB over
// the floor: the sofa, the coffee table, the bed, the benches yes; the dining table, the desks, the counters, the piano's top no,
// those still want a jump) or off one down to a metre, she steps up or down it as she walks.
const sm=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
export const CLIMB=0.62;
/* the way there: blocked if anything stands taller than her higher end on the line between (a chair's back, the piano, a drum); then
   round it, by the clear spot near the raised end (the seat, 45-60 cm off) that makes the shortest way: two legs, one move */
function blocked(x0,z0,x1,z1,ym){for(let k=0.15;k<0.9;k+=0.1)if(solidAt(x0+(x1-x0)*k,z0+(z1-z0)*k,ym+0.15,0.1))return true;return false;}
function routeVia(x0,z0,y0,x1,z1,y1){const up=y1>y0,hx=up?x1:x0,hz=up?z1:z0,ylo=Math.min(y0,y1),ym=Math.max(y0,y1);let best=null,bd=1e9;
  for(const r of [0.45,0.6])for(let i=0;i<16;i++){const a=i*TAU/16,wx=hx+Math.sin(a)*r,wz=hz+Math.cos(a)*r,gy=groundAt(wx,wz,ylo+0.1,0.1);
    if(Math.abs(gy-ylo)>0.08||solidAt(wx,wz,gy+0.12,0.12)||solidAt(wx,wz,gy+0.4,0.12)||blocked(x0,z0,wx,wz,ym)||blocked(wx,wz,x1,z1,ym))continue;
    const d=Math.hypot(wx-x0,wz-z0)+Math.hypot(x1-wx,z1-wz);if(d<bd){bd=d;best={x:wx,y:gy,z:wz};}}
  return best;}
export function moveToPose(x,y,z,yaw,o={}){const p=dog.pos;
  if(!o.noArc&&!o.leg&&Math.hypot(x-p.x,z-p.z)>0.15&&blocked(p.x,p.z,x,z,Math.max(p.y,y))){const w=routeVia(p.x,p.z,p.y,x,z,y);
    if(w){const l1=Math.hypot(w.x-p.x,w.z-p.z),l2=Math.hypot(x-w.x,z-w.z),D=o.d||clamp(0.4+(l1+l2)*0.3,0.45,0.75),up=y>p.y,a1=up?Math.atan2(x-w.x,z-w.z):Math.atan2(w.x-p.x,w.z-p.z),f=clamp(l1/(l1+l2)*(up?0.85:1.15),0.3,0.65);
      return moveToPose(w.x,w.y,w.z,a1,{leg:true,d:D*f,keep:o.keep,done:()=>moveToPose(x,y,z,yaw,{...o,leg:true,d:D*(1-f)})});}}
  const dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz),dy=y-p.y,a1=yaw===undefined?dog.yaw:yaw,da=angDiff(dog.yaw,a1),hop=Math.abs(dy)>0.1,sat=clamp((Math.abs(dy)-0.2)/0.42,0,1);
  const d=o.d||clamp(0.3+dist*0.42+Math.abs(da)*0.07+(hop?0.1+0.1*sat:0),0.3,0.6);
  const m={t:0,d,x0:p.x,y0:p.y,z0:p.z,x1:x,y1:y,z1:z,a0:dog.yaw,da,dy,hop,sat,dist,arc:hop?0.012+0.03*sat:0,keep:!!o.keep,sp0:dog.speed,indoor:!!S.indoor,done:o.done,k:0,e:0,fs:0,hs:0};
  m.ph=dy>0?[0.12,0.42,0.38,0.78,0.45]:[0.1,0.45,0.5,0.85,0.3];/* (when each pair of paws goes, and how much the chest follows the front: up, a bound; down, the back paws hold the top till the body's past the edge) */
  m.eb=[sm(0.06,1,m.ph[1]),sm(0.06,1,m.ph[3])];/* (how far along the path each pair of paws lands) */
  if(!o.noArc){const ym=Math.max(p.y,y)+0.45;for(let i=1;i<10;i++){const k=i/10,e=hop?sm(0.06,1,k):sm(0,1,k),bx=p.x+dx*e,bz=p.z+dz*e,base=p.y+dy*(hop?sm(m.ph[0],m.ph[1],k):e);/* (the front paws' height: they lead) */
    const need=groundAt(bx,bz,ym,0.1)+0.015-base;if(need>0)m.arc=Math.max(m.arc,need/Math.sin(PI*k));}m.arc=Math.min(m.arc,0.5);}
  dog.mv=m;dog.vy=0;dog.yawV=0;dog.sitReq=!!o.sit;return m;}
function mvStep(dt){const m=dog.mv;m.t+=dt;const k=m.k=Math.min(1,m.t/m.d),e=m.e=m.hop?sm(0.06,1,k):sm(0,1,k);
  const P=m.ph;m.fs=m.hop?sm(P[0],P[1],k):e;m.hs=m.hop?sm(P[2],P[3],k):e;const base=m.y0+m.dy*(m.hop?P[4]*m.fs+(1-P[4])*m.hs:e);/* (a small bound: the chest goes up with the front paws, the back ones push and follow) */
  dog.pos.set(m.x0+(m.x1-m.x0)*e,base+Math.sin(PI*k)*m.arc,m.z0+(m.z1-m.z0)*e);dog.yaw=m.a0+m.da*sm(0,m.hop?0.6:0.85,k);
  dog.vy=0;dog.grounded=true;dog.airT=0;dog.speed=m.keep?m.sp0:0;dog.mvSp=Math.max(m.dist,Math.abs(m.da)*0.12)/m.d*(1-0.6*sm(0.75,1,k));
  if(k>=1){dog.pos.set(m.x1,m.y1,m.z1);dog.yaw=m.a0+m.da;dog.mv=null;dog.mvSp=0;dog.ry=m.y1;if(m.done)m.done();}}
/* the flat: a ledge just ahead (15-27 cm, so she's at its edge), up more than a step or down more than 20 cm; she climbs it if there's
   floor to stand on past it (the same height 12 and 30 cm on), room over it for her body, and the way isn't a wall */
function climbProbe(){const p=dog.pos,y=p.y,fx=Math.sin(dog.yaw),fz=Math.cos(dog.yaw),FY=APT&&APT.fy!==undefined?APT.fy:y;
  for(let d=0.15;d<=0.27;d+=0.04){const x=p.x+fx*d,z=p.z+fz*d,hu=groundAt(x,z,y+CLIMB-0.24,0.02);
    if(hu>y+0.24){if(hu-FY>CLIMB+0.02)return false;return tryClimb(d,hu,fx,fz);}
    const hd=groundAt(x,z,y,0.02);if(hd<y-0.2){if(y-hd>1)return false;return tryClimb(d,hd,fx,fz);}}
  return false;}
function tryClimb(d,h,fx,fz){const p=dog.pos,up=h>p.y,qy=up?h:p.y,xm=p.x+fx*(d+0.12),zm=p.z+fz*(d+0.12);let x1,z1,ok=false;
  for(const L of [d+0.3,d+0.24,d+0.38]){x1=p.x+fx*L;z1=p.z+fz*L;/* (where she'd stand: 30 cm past the edge, else a little nearer or farther) */
    const g1=groundAt(x1,z1,qy,0.1),gm=groundAt(xm,zm,qy,0.03);if(Math.abs(g1-h)>0.06||Math.abs(gm-h)>0.06)continue;/* (a thin edge, a rail, a gap: not a place to stand) */
    if(solidAt(x1,z1,h+0.08,0.1)||solidAt(x1,z1,h+0.38,0.1)||solidAt(xm,zm,Math.max(h,p.y)+0.1,0.06)||!world.walkable(x1,z1,p.x,p.z))continue;ok=true;break;}
  if(!ok)return false;
  const sat=clamp((Math.abs(h-p.y)-0.2)/0.42,0,1);moveToPose(x1,h,z1,dog.yaw,{d:up?0.34+0.32*sat:0.3+0.24*sat,keep:true,noArc:true});return true;}
const NOSE=0.56,_ns={x:0,y:0,z:0};
const _drip=new THREE.Vector3();
export function updateDog(dt,t,inp){
  // inp: {dx,dz,mag,run,sneak,jump,sniff}
  const {dx,dz,mag,run,sneak,jump,sniff}=inp;dog.sneak=!!sneak&&mag>0;
  const fl=!!S.mikoFly;
  if(dog.mv&&(fl||dog.ride||dog.mv.indoor!==!!S.indoor))dog.mv=null;/* (out the door, aboard, up in the air: let go) */
  if(!dog.mv&&S.indoor&&!fl&&!dog.ride&&dog.grounded&&mag>0.05&&dog.speed>0.2&&Math.abs(angDiff(dog.yaw,Math.atan2(dx,dz)))<0.6)climbProbe();/* (the flat: up onto the sofa, off the bed, as she walks) */
  if(dog.mv){mvStep(dt);dog.jumpHeld=jump;}else{
  let target=fl?(mag>0.05?(run?26:12)*mag:0):mag>0.05?(S.indoor?(run?2.1:sneak?0.45:0.95)*(1-0.14*(dog.softK||0))*(1-0.5*clamp((Math.abs(dog.slope||0)-0.12)/0.2,0,1)):(run?9.2:sneak?1.05:3.4)*FEEL.pace)*mag:0;/* indoors: a slow amble round the flat (2026-11-28: slower again, about 70% of what it was) */
  if(mag>0.05)dog.sitReq=false;const hv=FEEL.home();/* (2026-12-29, the owner: "heavy but steady" at home: a slower start, a longer stop, wide turns; feel.js) */
  if(sniff&&!fl)target=Math.min(target,(S.indoor?0.4:1.05)*mag);/* (2026-12-14, the owner: the sniff "jittery and buggy": nose down she walks on at a slow steady pace; it was a second damp to 0 fighting the walk's every frame, a pace that hung on the frame rate) */
  dog.speed=damp(dog.speed,target*(dog.spdK||1),target>dog.speed?(hv?(run?1.7:2.3):run?3.2:5):dog.skate?1.1:hv?4.2:7,dt);/* (2026-12-14, the owner: tools: on the board she glides to a stop) *//* (2026-12-13, the owner: inventory: dog.spdK, the skateboard's roll, tools/skateboard.js) */
  /* turning (2026-12-05): a turn rate that builds up and settles (damped, at most 9 rad/s), never the whole angle's tenth in the first frame:
     a key pressed sideways no longer flicks her round */
  {const tr=hv?5.2:dog.speed>5?5:10,tm=hv?4.2:9,want=mag>0.05?clamp(angDiff(dog.yaw,Math.atan2(dx,dz))*tr,-tm,tm):0;dog.yawV=damp(dog.yawV||0,want,hv?(mag>0.05?9:14):mag>0.05?22:40,dt);dog.yaw+=dog.yawV*dt;}
  if(dog.sit>0.3)dog.speed=damp(dog.speed,0,10,dt);
  const vx=Math.sin(dog.yaw)*dog.speed*dt,vz=Math.cos(dog.yaw)*dog.speed*dt;const ox=dog.pos.x,oz=dog.pos.z;moveCircle(dog.pos,vx,vz,0.13,dog.pos.y);
  /* people are heavy and Miko light (2026-11-30): run into someone and she's pushed off round them and loses her pace, a hard knock bouncing
     her back a little; they hardly give (a sway: Person.realize). Several at once: the overlaps summed, most of it taken a frame, so no jitter */
  if(!fl&&!dog.ride){let px=0,pz=0,hit=null;const sk=dog.bumpOn?dog.bumpSd:0;for(const p of people){if(!p.g||!p.g.visible)continue;/* (not the crowd's driver in the list, which has no body) */const ex=dog.pos.x-p.pos.x,ez=dog.pos.z-p.pos.z;if(ex>0.45||ex<-0.45||ez>0.45||ez<-0.45||Math.abs(p.pos.y-dog.pos.y)>0.9)continue;
      const d=Math.hypot(ex,ez);if(d>=0.42||d<1e-4)continue;const k=0.42-d,nx=ex/d,nz=ez/d,sd=sk||(Math.sin(dog.yaw)*nz-Math.cos(dog.yaw)*nx>=0?1:-1);if(!dog.bumpOn)dog.bumpSd=sd;px+=(nx-nz*sd*0.35)*k;pz+=(nz+nx*sd*0.35)*k;hit=p;}/* (and a little to the side she was already passing on: head-on she slides round them, never stuck running on the spot) */
    if(hit){const l=Math.hypot(px,pz),nx=px/l,nz=pz/l,into=-(Math.sin(dog.yaw)*nx+Math.cos(dog.yaw)*nz);moveCircle(dog.pos,px*0.85,pz*0.85,0.13,dog.pos.y);
      if(into>0.2){if(!dog.bumpOn&&dog.speed>1.5){dog.kx=nx*dog.speed*0.12;dog.kz=nz*dog.speed*0.12;hit.bk=0.45;hit.bx=-nx;hit.bz=-nz;}dog.speed=Math.min(dog.speed,damp(dog.speed,2,6,dt),lerp(9,3.5,clamp((into-0.2)/0.6,0,1)));/* (2026-11-30, the owner: softer bumps: a light nudge back, a small sway, most of her pace kept) */}dog.bumpOn=true;}else dog.bumpOn=false;/* (pressed into someone she can't run on the spot) */
    if(dog.kx||dog.kz){moveCircle(dog.pos,dog.kx*dt,dog.kz*dt,0.13,dog.pos.y);dog.kx=damp(dog.kx,0,7,dt);dog.kz=damp(dog.kz,0,7,dt);if(Math.abs(dog.kx)+Math.abs(dog.kz)<0.02)dog.kx=dog.kz=0;}}/* (the bounce) */
    unwedge(dt,dog,mag,fl||dog.ride);/* (never stuck: unwedge.js) */
  /* her nose is half a metre ahead of her chest: a wall, a sill or a planter there eases her back off it, at her own pace and a step more, along
     the wall's face so she still slides past (camcol.js noseHit the drawn town, pushOut the solids) */
  if(!fl&&!dog.ride&&!S.indoor&&!(dog.sit>0.4)&&dog.grounded){const p=dog.pos,fx=Math.sin(dog.yaw),fz=Math.cos(dog.yaw),y=Math.max(p.y,groundAt(p.x+fx*0.45,p.z+fz*0.45,Math.max(p.y,groundAt(p.x+fx*0.22,p.z+fz*0.22,p.y,0.05)),0.05)),/* (up a flight of steps: from the step her nose is over, each one she could climb; a planter is not one) */q=world.noseHit?world.noseHit(p.x,y,p.z,fx,fz,NOSE):null;let nx=q?q[0]:0,nz=q?q[1]:0;
    if(!q){_ns.x=p.x+fx*(NOSE-0.08);_ns.z=p.z+fz*(NOSE-0.08);const x0=_ns.x,z0=_ns.z;if(pushOut(_ns,0.08,y)){nx=_ns.x-x0;nz=_ns.z-z0;const f=nx*fx+nz*fz;if(f>0){nx-=f*fx;nz-=f*fz;}}}
    const l=Math.hypot(nx,nz);if(l>1e-3){const k=Math.min(l,(dog.speed+1.2)*dt)/l;moveCircle(p,nx*k,nz*k,0.13,p.y);}}
  const moved=Math.hypot(dog.pos.x-ox,dog.pos.z-oz)/Math.max(dt,1e-4);if(dog.speed>1&&moved<dog.speed*0.3)dog.speed=damp(dog.speed,moved,8,dt);
  if(fl){/* flight: Space climbs, C dives, no gravity; never below the ground */dog.vy=damp(dog.vy,(jump?7.5:0)-(sneak?7.5:0),3,dt);dog.pos.y+=dog.vy*dt;const gf=Math.max(groundAt(dog.pos.x,dog.pos.z,dog.pos.y,0.07),world.flyFloor?world.flyFloor(dog.pos.x,dog.pos.z):-1e9);if(dog.pos.y<gf+0.25){dog.pos.y=S.noFlyEase?gf+0.25:Math.max(gf+0.03,damp(dog.pos.y,gf+0.25,18,dt));dog.vy=Math.max(0,dog.vy);}/* (2026-12-13, the owner: the jitter in flight: over a roof's edge or a kerb she rose its height in one frame; now eased up the last 22 cm, never under it) */dog.pos.y=Math.min(dog.pos.y,420);dog.grounded=false;dog.airT=1;}
  else{dog.vy-=15*dt;dog.pos.y+=dog.vy*dt;}if(dog.ride){/* aboard: sitting in the water taxi as it goes */const r=dog.ride();dog.pos.set(r.x,r.y,r.z);dog.yaw=r.yaw;dog.vy=0;dog.speed=0;dog.sitReq=true;}const gh=groundAt(dog.pos.x,dog.pos.z,dog.pos.y,0.07);
  if(dog.ride){dog.grounded=true;dog.airT=0;}else if(fl){}else if(dog.pos.y<=gh){if(!dog.grounded&&dog.airT>0.15&&!dog.skate)audioQ.push(['step']);/* (2026-12-14: no paw on the board) */dog.pos.y=gh;dog.vy=0;dog.grounded=true;dog.airT=0;}else{if(dog.grounded&&dog.pos.y-gh<0.35&&dog.vy<=0){dog.pos.y=gh;dog.vy=0;}else{dog.grounded=false;dog.airT+=dt;}}
  if(!fl&&jump&&dog.grounded&&!dog.jumpHeld){dog.vy=4.8;dog.grounded=false;dog.sitReq=false;audioQ.push(['jump']);}dog.jumpHeld=jump;
  }
  const moving=dog.speed>0.08||!!dog.mv;if(moving||!dog.grounded)dog.idleT=0;else dog.idleT+=dt;
  const lookWant=dog.radioWant||dog.invWant||dog.toolWant||dog.phoneWant;/* (2026-12-14, the owner: Miko using the smiphone, phone/phonepose.js) *//* (2026-12-14, the owner: tools: the synth between her paws, tools/held.js) */dog.radio=damp(dog.radio||0,lookWant&&!moving&&dog.grounded?1:0,lookWant?6:9,dt);dog.radioWalk=damp(dog.radioWalk||0,dog.radioWant&&moving?1:0,8,dt);dog.glance=Math.max(0,(dog.glance||0)-dt);
  if(dog.eatT>0)dog.idleT=0;const wantSit=!(dog.eatT>0)&&(dog.sitReq||dog.idleT>8||dog.tubWant||((dog.radioWant||dog.toolWant||dog.phoneWant)&&!moving))&&dog.grounded&&!moving;dog.sit=damp(dog.sit,wantSit?1:0,wantSit?3.5:9,dt);
  dog.eatT=Math.max(0,(dog.eatT||0)-dt);{const w=(sniff||dog.eatT>0)&&dog.grounded?1:0;dog.snL=clamp((dog.snL??dog.sniff)+(w?dt/0.42:-dt/0.34),0,1);dog.sniff=dog.snL*dog.snL*(3-2*dog.snL);}/* (eased in and out, no kick at either end: the nose goes down and comes up in ~0.4 s) */
  /* the sniffs themselves (2026-12-14): bursts of 2 or 3 quick breaths, ~0.17 s apart, then a pause; dog.snB drives the nose's dips in
     miko.js and dog.snBurst asks main.js for the sound of the same burst, so the two go together */
  if(dog.sniff>0.6&&!(dog.eatT>0)){dog.snG=(dog.snG??0.3)-dt;if(dog.snG<=0&&!dog.snB){const n=Math.random()<0.55?2:3,iv=0.15+Math.random()*0.04;dog.snB={t:0,n,iv};dog.snBurst={n,iv};dog.snG=n*iv+0.5+Math.random()*0.8;}}else dog.snG=0.25;
  if(dog.snB){dog.snB.t+=dt;if(dog.snB.t>=dog.snB.n*dog.snB.iv)dog.snB=null;}
  if(dog.speed>6)dog.pant=Math.min(1,dog.pant+dt*0.15);else dog.pant=Math.max(0,dog.pant-dt*0.05);
  dog.barkT-=dt;dog.happyT-=dt;
  const sp=dog.skate?0:dog.mv?(dog.mv.hop?0:dog.mvSp):dog.speed;/* (2026-12-14, the owner: "no walking sound while skating": on the board no stride, no step) */const gait=sp<0.08?null:sp<1.9?GAITS.walk:sp<5.2?GAITS.trot:GAITS.gallop;
  if(gait)dog.phase=(dog.phase+sp/gait.stride*dt)%1;const P=dog.phase;
  let bodyY=0.345,pitch=0,flex=0;
  D.legs.forEach((L,i)=>{let up=0,lo=0;
    if(!dog.grounded){up=L.hind?0.55:-0.75;lo=L.hind?0.9:1.1;if(dog.vy<-1){up=L.hind?-0.2:0.2;lo=L.hind?0.9:0.2;}}
    else if(gait){const p=(P+gait.off[i])%1;const amp=gait.A*clamp(sp/(gait.stride*3),0.5,1.2);
      if(p<gait.duty){const q=p/gait.duty;up=lerp(-amp,amp,q);lo=L.hind?0:0.05;}else{const q=(p-gait.duty)/(1-gait.duty);up=lerp(amp,-amp,0.5-0.5*Math.cos(PI*q));lo=gait.K*Math.sin(PI*q);}
      if(p<L.prevP){L.paw.getWorldPosition(_wp);if(!S.indoor&&!(WET_U.value>0.45&&S.weather!=='snow'&&/hard|stone/.test(surfaceAt(_wp.x,_wp.z))))stampPaw(_wp.x,dog.pos.y,_wp.z,dog.yaw);/* (2026-12-27: on the wet stone her steps leave rings, ripples.js, not prints) *//* (no prints on the flat's floors) */if(i===0||i===2)audioQ.push([pawSound(dog)]);}L.prevP=p;}
    if(L.hind){up+=-0.34;lo+=0.72;up=lerp(up,-1.05,dog.sit);lo=lerp(lo,2.5,dog.sit);}else{up=lerp(up,0.64,dog.sit);lo=lerp(lo,-0.05,dog.sit);up=lerp(up,-0.3,dog.radio);lo=lerp(lo,-1.35,dog.radio);}
    L.up=damp(L.up,up,32,dt);L.lo=damp(L.lo,lo,32,dt);L.hip.rotation.x=L.up;L.knee.rotation.x=L.lo;});
  if(gait===GAITS.gallop){bodyY+=0.03*Math.sin(TAU*(P+0.15));pitch=0.1*Math.sin(TAU*P);flex=0.22*Math.sin(TAU*P+PI/2);}else if(gait===GAITS.trot)bodyY+=0.01*Math.cos(TAU*P*2);else if(gait)bodyY+=0.005*Math.cos(TAU*P*2);
  if(!dog.grounded)pitch=clamp(-dog.vy*0.06,-0.3,0.3);
  dog.softK=damp(dog.softK||0,S.indoor&&dog.soft?1:0,5,dt);/* the cushions give: under each step the body sinks a little, a touch heavier (home.js dog.soft) */
  if(dog.softK>0.01)bodyY-=dog.softK*(gait?0.008+0.016*(0.5-0.5*Math.cos(TAU*P*2)):0.012);
  if(dog.mv&&dog.mv.hop){const M=dog.mv,df=M.dy*(M.fs-M.hs),sg=Math.sign(df),th=Math.min(0.42,Math.atan2(Math.abs(df),0.45));pitch=-sg*th;bodyY+=sg*0.12*Math.sin(th)-(0.02+0.04*M.sat)*Math.sin(PI*Math.min(1,M.k/0.9));}/* climbing: crouched, nose up to the front paws (down off a ledge, nose down) */
  if(dog.slope&&!dog.mv)pitch-=Math.atan(dog.slope)*0.85;/* (on her ramp: the body follows its slope, nose down going down) */
  bodyY=lerp(bodyY,0.215,dog.sit);pitch=lerp(pitch,-0.62,dog.sit);bodyY=lerp(bodyY,0.235,dog.radio);pitch=lerp(pitch,-0.8,dog.radio);bodyY-=dog.sniff*0.02;
  D.body.position.y=damp(D.body.position.y,bodyY,20,dt);D.body.rotation.x=damp(D.body.rotation.x,pitch,14,dt);D.rear.rotation.x=damp(D.rear.rotation.x,flex+dog.sit*0.15,14,dt);D.body.position.z=lerp(0,-0.03,dog.sit);
  const br=1+Math.sin(t*(dog.pant>0.2?9:2.2))*(dog.pant>0.2?0.03:0.012);D.front.scale.set(br,br,1);
  /* a shiver standing in the rain, outdoors only: a smooth tremble (2026-12-05: it was a new random offset every frame, white noise, which
     read as the whole dog shaking, and it ran indoors too, the flat's window rain counting as weather) */
  D.body.position.x=S.raining&&!S.indoor&&dog.idleT>2.5&&dog.sniff<0.1?0.0016*Math.sin(t*44)*(0.6+0.4*Math.sin(t*3.1)):0;
  // look at interesting things
  let best=null,bd=6;const look=c=>{const ddx=c.x-dog.pos.x,ddz=c.z-dog.pos.z,d=Math.hypot(ddx,ddz);if(d<bd){const a=angDiff(dog.yaw,Math.atan2(ddx,ddz));if(Math.abs(a)<1.6){bd=d;best={a,p:Math.atan2((c.y||0)-0.45-dog.pos.y,d)};}}};
  for(const r of critters)if(r.g.visible)look(r.pos);for(const c of cats)look(c.g.position);for(const o of orbs)if(!o.got)look(o);
  if(dog.hearT>0){dog.hearT-=dt;if(!best&&dog.speed<6){best={a:angDiff(dog.yaw,Math.atan2(dog.hearX-dog.pos.x,dog.hearZ-dog.pos.z)),p:0.12};bd=3;}}/* a bark, a bell, a horn (wow.js): head and ears turn to it */
  let ly=best?clamp(best.a,-1,1):Math.sin(t*0.4)*0.5*(dog.idleT>1?1:0.1),lp=best?clamp(best.p,-0.5,0.6):0;if(dog.sniff>0.001){const k=dog.sniff;ly=lerp(ly,Math.sin(t*1.9)*0.2+Math.sin(t*0.71+1)*0.1,k);lp=lerp(lp,0,k);}/* (sniffing: the nose sweeps slowly side to side, blended in by the sniff's own weight, never switched) */
  if(dog.wishT>0){dog.wishT-=dt;ly=0;}dog.wishA=damp(dog.wishA||0,dog.wishT>0?1:0,dog.wishT>0?3:1.5,dt);dog.lookY=damp(dog.lookY,ly,5,dt);dog.lookP=damp(dog.lookP,lp,5,dt);D.neckBase.rotation.y=dog.lookY*0.6;
  const neckX=0.72+dog.sniff*1.48-dog.sit*0.3+(gait===GAITS.gallop?0.35:0)-(dog.barkT>0?0.25:0)-dog.wishA*0.45;D.neck.rotation.x=damp(D.neck.rotation.x,neckX,10,dt);
  const bob=Math.sin(t*3.3)*0.06*dog.radio,tilt=dog.glance>0?Math.sin(dog.glance*PI/0.8)*0.35:0;
  D.head.rotation.x=damp(D.head.rotation.x,-neckX-dog.lookP*0.5*(1-dog.radio)+(dog.respect||0)*0.95/* a bowed head at the memorial */+dog.sniff*1.35/* (sniffing: the nose tipped down to the ground: neck ~36 degrees down, head ~63, miko.js) */+dog.sit*0.2+dog.radio*0.95+(dog.phoneWant?dog.radio*1.1:0)/* (bowed down over the smiphone, the snout to its screen) */+bob-dog.wishA*0.7,10,dt);D.head.rotation.y=dog.lookY*0.4*(1-dog.radio);D.head.rotation.z=damp(D.head.rotation.z,tilt+Math.sin(t*1.65)*0.05*dog.radio,8,dt);
  if(D.radioHeld){const par=D.radioHeld.parent;par.updateWorldMatrix(true,false);_qa.setFromRotationMatrix(par.matrixWorld).invert();_qb.setFromEuler(_eu.set(-0.55,dog.yaw+PI,0,'YXZ'));D.radioHeld.quaternion.copy(_qa.multiply(_qb));D.radioHeld.visible=dog.radio>0.25&&!dog.invWant&&!dog.toolWant&&!dog.phoneWant;D.radioHeld.scale.setScalar(D.radioHeld.userData.sc*clamp((dog.radio-0.25)/0.5,0.01,1));if(D.caseHeld){D.caseHeld.quaternion.copy(D.radioHeld.quaternion);D.caseHeld.visible=dog.radio>0.25&&!!dog.invWant;D.caseHeld.scale.setScalar(D.caseHeld.userData.sc*clamp((dog.radio-0.25)/0.5,0.01,1));if(D.caseLid)D.caseLid.rotation.x=-1.9*clamp((dog.radio-0.5)/0.4,0,1);}if(D.glasses){const gp=D.glasses.userData;gp.pop=Math.max(0,(gp.pop||0)-dt*2.5);const k=gp.base||1;D.glasses.scale.setScalar(k);/* (2026-12-05, the owner: no bounce when a pair is swapped: they just sit there) */}D.radioMouth.visible=dog.radioWalk>0.3;}
  const jawT=dog.barkT>0?0.45:(dog.pant>0.15?0.18+Math.sin(t*9)*0.1*dog.pant:0);D.jaw.rotation.x=damp(D.jaw.rotation.x,jawT,20,dt);D.tongue.visible=D.jaw.rotation.x>0.12&&dog.barkT<=0;
  const alert=(best&&bd<4)||dog.barkT>0||dog.radio>0.5?1:0,gal=gait===GAITS.gallop?1:0;
  D.ears.forEach(e=>{const s=e.userData.s;const tx=lerp(lerp(-1.25,-0.45,alert),-1.7,gal)+(gal?Math.sin(t*30+s)*0.15:0);const tz=s*lerp(lerp(0.55,0.3,alert),0.2,gal);e.rotation.x=damp(e.rotation.x,tx,12,dt);e.rotation.z=damp(e.rotation.z,tz,12,dt);});
  const happy=dog.happyT>0;const wagA=happy?0.55:dog.radio>0.5?0.32:dog.sit>0.5?0.18:gait?0.12:0.3;const wagF=happy?16:dog.radio>0.5?3.3:dog.sit>0.5?2.5:gait?4:5;
  D.tail.forEach((s,i)=>{const base=i===0?lerp(lerp(-1.0,-0.3,gal),-1.45,dog.sit):lerp(lerp(0.17,0.03,gal),0.3,dog.sit);s.rotation.x=damp(s.rotation.x,base,10,dt);s.rotation.y=Math.sin(t*wagF-i*0.5)*wagA*(0.35+i*0.15);});
  if(fl){/* the flying pose: front legs reaching forward, hind legs streaming back, ears flapping, tail out straight */
    D.legs.forEach(L=>{const u=L.hind?1.25:-1.35,l=L.hind?0.25:0.12;L.up=damp(L.up,u+Math.sin(t*3+(L.hind?1:0))*0.06,10,dt);L.lo=damp(L.lo,l,10,dt);L.hip.rotation.x=L.up;L.knee.rotation.x=L.lo;});
    D.body.rotation.x=damp(D.body.rotation.x,clamp(-dog.vy*0.045,-0.4,0.4)+Math.sin(t*2.2)*0.03,6,dt);D.body.position.y=damp(D.body.position.y,0.345+Math.sin(t*2.2)*0.03,6,dt);
    D.ears.forEach(e=>{const s2=e.userData.s;e.rotation.x=-1.75+Math.sin(t*15+s2*2)*0.32;e.rotation.z=s2*(0.5+Math.sin(t*15+s2)*0.25);});
    D.tail.forEach((s2,i)=>{s2.rotation.x=damp(s2.rotation.x,i===0?-1.5:0.02,8,dt);s2.rotation.y=Math.sin(t*6-i*0.6)*0.18;});
    }/* (no trail of drops from under her tail any more: in the air it read as her peeing, 2026-11-30) */
  // curled up (home.js asks for it when Miko keeps still on the chaise): legs folded under, nose round to the tail, eyes shut
  dog.curl=damp(dog.curl||0,dog.curlWant&&!moving&&dog.grounded?1:0,dog.curlWant?1.6:6,dt);
  if(dog.curl>0.005){const c=dog.curl;D.legs.forEach(L=>{L.up=lerp(L.up,L.hind?-1.45:-1.3,c);L.lo=lerp(L.lo,L.hind?2.7:0.25,c);L.hip.rotation.x=L.up;L.knee.rotation.x=L.lo;});
    D.body.position.y=lerp(D.body.position.y,0.15,c);D.body.rotation.x=lerp(D.body.rotation.x,0.04,c);D.body.rotation.z=0.3*c;D.rear.rotation.x=lerp(D.rear.rotation.x,0,c);
    D.neckBase.rotation.y=lerp(D.neckBase.rotation.y,1.2,c);D.neck.rotation.x=lerp(D.neck.rotation.x,1.5,c);D.head.rotation.x=lerp(D.head.rotation.x,-1.25,c);D.head.rotation.y=lerp(D.head.rotation.y,0.3,c);D.head.rotation.z=lerp(D.head.rotation.z,0.45,c);
    D.tail.forEach((s2,i)=>{s2.rotation.x=lerp(s2.rotation.x,i===0?-0.25:0.1,c);s2.rotation.y=lerp(s2.rotation.y,i===0?1.15:0.65,c);});}
  else if(D.body.rotation.z)D.body.rotation.z=0;
  dog.blinkT-=dt;if(dog.blinkT<0)dog.blinkT=R(2,5.5);const bl=dog.blinkT<0.12||dog.curl>0.6?0.12:1;D.eyes.forEach(e=>e.scale.y=0.0085*bl);
  /* the flat's ground under her, smoothed (2026-12-05): her ramp is a stair of ten 5 cm colliders, and she was set down each tread whole, the
     camera after her: a 5 cm jolt every 13 cm down it. Five probes along her length (the treads under her paws) give the slope and its mean
     height; the body is drawn at that and pitched to it, the camera follows it (main.js), the paws are set on it (miko.js dog.slope). A
     ledge (a probe more than 13 cm off) is left to the step-up/down */
  {let sl=0,ym=dog.pos.y;if(S.indoor&&dog.grounded&&!dog.mv&&!fl&&!dog.ride){const fx=Math.sin(dog.yaw),fz=Math.cos(dog.yaw);let s=0,hb=0,hf=0,ok=true;
      for(let k=-2;k<=2;k++){const h=groundAt(dog.pos.x+fx*k*0.1,dog.pos.z+fz*k*0.1,dog.pos.y+0.1,0.02);if(Math.abs(h-dog.pos.y)>0.13){ok=false;break;}s+=h;if(k===-2)hb=h;else if(k===2)hf=h;}
      if(ok){ym=s/5;sl=clamp((hf-hb)/0.4,-0.7,0.7);}}
    dog.slope=damp(dog.slope||0,sl,8,dt);if(Math.abs(dog.slope)<1e-4)dog.slope=0;dog.gy=ym;}
  D.root.position.copy(dog.pos);if(S.indoor&&dog.grounded&&!dog.mv&&!fl&&Math.abs((dog.ry??dog.pos.y)-dog.pos.y)<0.36){dog.ry=damp(dog.ry??dog.pos.y,dog.gy,12,dt);D.root.position.y=dog.ry;}else dog.ry=dog.pos.y;
  /* (2026-12-13, the owner: the jitter) out in the town a kerb or a step under a run was taken whole in one frame (set down on it, 10 to 15 cm a
     frame); the model now eases over it (the step kept as an offset that fades), while a slope, a little each frame, is followed exactly. S.noStepEase: off */
  {const gd=!S.indoor&&dog.grounded&&!fl&&!dog.mv&&!dog.ride,dy=dog.pos.y-(dog.py??dog.pos.y);if(gd&&dog.gdWas&&!S.noStepEase&&Math.abs(dy)>0.03&&Math.abs(dy)<0.4)dog.yOff=(dog.yOff||0)-dy;dog.py=dog.pos.y;dog.gdWas=gd;
    if(!gd&&!dog.grounded)dog.yOff=0;dog.yOff=dog.yOff?damp(dog.yOff,0,14,dt):0;if(Math.abs(dog.yOff)<1e-4)dog.yOff=0;if(dog.yOff&&!S.indoor)D.root.position.y+=dog.yOff;}/* (a small step up or down, the flat's: eased, never a pop) */D.root.rotation.y=dog.yaw;
  const lean=gait?clamp(angDiff(dog.yaw,dog.prevYaw)/Math.max(dt,1e-4)*-0.04,-0.25,0.25):0;dog.prevYaw=dog.yaw;D.root.rotation.z=damp(D.root.rotation.z,lean,6,dt);
  poseMiko(dog,dt,t);/* js/miko.js: planted feet, the IG gallop, sit, lie, curl, eating */if(mikoZ.lk>0.7&&mikoZ.kind==='water'&&Math.random()<dt*8){D.nose.getWorldPosition(_drip);spawn({type:'splashp',x:_drip.x,y:_drip.y-0.02,z:_drip.z,vx:0,vy:0,vz:0,life:0.4,t:0,g:dog.pos.y});}/* (she's drunk: a few drops fall off her chin) */phonePose(dog,D,dt,t);/* (2026-12-14, the owner: the smiphone held, its taps and ear twitches) */
  if(dog.toolPose)dog.toolPose(dt,t);/* (2026-12-14, the owner: tools: what's in her mouth or paws, the board under her: tools/held.js) */
  {const gy=groundAt(dog.pos.x,dog.pos.z,dog.pos.y+0.01,0.05);shadowAt(dog.pos.x,gy,dog.pos.z,0.28,0.5,dog.yaw,Math.max(0,dog.pos.y-gy));}/* (2026-12-21: a jump or a flight softens and spreads it) */
}
export function doBark(){dog.barkT=0.32;events.bark=true;ringT.v=0;ringFx.position.set(dog.pos.x,dog.pos.y+0.03,dog.pos.z);audioQ.push(['bark']);}

// ============================================================ NPC helpers
const npcMat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:false});
const darkMat=new THREE.MeshLambertMaterial({color:0x0e0e12});
function distDog(x,z){return Math.hypot(x-dog.pos.x,z-dog.pos.z);}
function nearSpot(list,minD,maxD,tries=12){if(!list.length)return null;for(let i=0;i<tries;i++){const s=list[Math.floor(Math.random()*list.length)];const x=s[0]!==undefined?s[0]:s.p[0],z=s[0]!==undefined?s[1]:s.p[2];const d=distDog(x,z);if(d>minD&&d<maxD)return s;}return null;}
// spatial index of spots for quick "near player" picks
function gridIndex(list,getX,getZ,cell=60,getW=null){const g=new Map();for(const s of list){const k=Math.floor(getX(s)/cell)*65536+Math.floor(getZ(s)/cell);let a=g.get(k);if(!a){a=[];g.set(k,a);}a.push(s);}return {g,cell,pick(x,z,minD,maxD,minW=0){const r=Math.ceil(maxD/cell),gx=Math.floor(x/cell),gz=Math.floor(z/cell);const c=[];let tot=0;for(let i=gx-r;i<=gx+r;i++)for(let j=gz-r;j<=gz+r;j++){const a=g.get(i*65536+j);if(a)for(const s of a){const d=Math.hypot(getX(s)-x,getZ(s)-z);if(d>minD&&d<maxD){if(getW){const w=getW(s);if(w<minW)continue;tot+=w;}c.push(s);}}}
  if(!c.length)return null;if(!getW)return c[Math.floor(Math.random()*c.length)];let u=Math.random()*tot;for(const s of c){u-=getW(s);if(u<=0)return s;}return c[c.length-1];}};}/* getW: a weighted pick (busy streets draw more people), minW: only spots at least that busy */
let IDX={};
export function indexSpots(){IDX.rat=gridIndex(SPOTS.rat,s=>s[0],s=>s[1]);IDX.rac=gridIndex(SPOTS.raccoon.concat(SPOTS.rat.filter(()=>Math.random()<0.2)),s=>s[0],s=>s[1]);IDX.pig=gridIndex(SPOTS.pigeon,s=>s[0],s=>s[1]);IDX.idle=gridIndex(SPOTS.idle,s=>s[0],s=>s[1]);IDX.perch=gridIndex(SPOTS.roofPerch,s=>s[0],s=>s[2]);IDX.gull=gridIndex(SPOTS.gull,s=>s[0],s=>s[2]);
  // road sample points for people / cars: every 8 m of every walkable road, each weighted by how busy that street really is (pedWeight);
  // positions cached on the sample (roadAt walks a merged road's segments: per candidate, per pick, that added up)
  const prom=PROM=PED_ROADS.filter(r=>/^Promenade du vieux port$/i.test(r.name||'')).map(r=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const g of r.seg){x0=Math.min(x0,g.ax,g.bx);x1=Math.max(x1,g.ax,g.bx);z0=Math.min(z0,g.az,g.bz);z1=Math.max(z1,g.az,g.bz);}return {seg:r.seg,x0:x0-45,x1:x1+45,z0:z0-45,z1:z1+45};});const ped=[],car=[];
  for(const r of PED_ROADS){for(let s=0;s<r.L;s+=8){const p=roadAt(r,s);ped.push({r,s,x:p.x,z:p.z,w:pedWeight(r,p.x,p.z,prom)});}}for(const r of CAR_ROADS){for(let s=0;s<r.L;s+=30){const p=roadAt(r,s);car.push({r,s,x:p.x,z:p.z});}}
  IDX.ped=gridIndex(ped,o=>o.x,o=>o.z,80,o=>o.w);IDX.car=gridIndex(car,o=>o.x,o=>o.z,80);
  {let all=0,busy=0;for(const o of ped){all+=o.w;if(o.w>=4)busy+=o.w;}console.info('[crowd] walker spots',ped.length,'— share of the crowd drawn to busy streets',Math.round(busy/(all||1)*100)+'%');}}
/* (2026-12-05) a street's own crowd weight at a point (pedWeight), for society.js: it seeds more residents on the busy streets */
let PROM=[];export function pedW(r,x,z){return pedWeight(r,x,z,PROM);}
/* how busy the streets round a point are, 0 (an empty lane) … 1 (Saint-Paul Ouest, Place Jacques-Cartier): the walkers' own street weights
   (pedWeight) within 30 m, the nearer counting more; the crowd sounds follow it (audio.js ambientOneShots) */
export function busyAt(x,z){const I=IDX.ped;if(!I)return 0.3;const c=I.cell,gx=Math.floor(x/c),gz=Math.floor(z/c);let best=0;
  for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const a=I.g.get(i*65536+j);if(a)for(const o of a){const d=Math.hypot(o.x-x,o.z-z);if(d<30)best=Math.max(best,o.w*(1-0.4*d/30));}}
  return clamp((best-1)/5.5,0,1);}
/* crowd density by street (per metre of road; quiet side streets = 1). Names are PED_ROADS' merged ones (Est/Ouest joined), so
   'Ouest' is told by position: Rue Saint-Paul crosses Saint-Laurent at z≈-107, everything at z>-110 is Saint-Paul Ouest */
const CROWD=[[/^Place Jacques-Cartier$/,6],[/^Rue McGill$/,6],[/^Rue Saint-Jacques$/,6],[/^Promenade du vieux port$/i,6],
  [/^Rue Saint-Amable$/,5],[/^Impasse Evans$/,5],[/^Rue Wellington$/,5],/* the popular little ones: the painters' lane off the square, Flyjin's neon lane (it opens onto Saint-Paul Ouest), Griffintown's main street */
  [/^Place (d'Armes|Royale|Jean-Paul-Riopelle|de la Grande-Paix|Vauquelin)$|^Square Victoria$|^Rue du Square Victoria$/,4],[/^Place d'Youville$/,4],/* the squares (d'Youville as busy as the others since 2026-12-06, the owner: "populate the place youville"; it was 2, a calm street) */
  [/^(Boulevard |Avenue Viger|Rue Notre-Dame|Rue Saint-Antoine|Rue Sainte-Catherine|Rue Peel|Rue Berri|Rue Saint-Denis|Rue De Bleury|Rue Saint-Urbain|Rue University|Côte du Beaver Hall|Rue de La Gauchetière)/,3]];/* the big arteries (3, not more: their sidewalks are mapped as lines of their own with the same name, so they count twice or three times) */
function pedWeight(r,x,z,prom){const n=r.name||'';if(/^Autoroute/.test(n))return 0.25;/* nobody strolls a motorway shoulder */if(/^Boulevard (Robert-Bourassa|Ville-Marie|Bonaventure)/.test(n))return 1;/* (fast traffic boulevards: hardly anyone on foot) */
  const zn=zoneAt(x,z),old=zn==='old'||zn==='port';
  if(/^Rue Saint-Paul$/.test(n))return !old?5:z>-110?7:6;if(/^Rue de la Commune$/.test(n))return old?6:5;/* the old town's two great streets; Saint-Paul Ouest the busiest of all */
  if(/^Rue Saint-Pierre$/.test(n)&&old)return 2;/* Flyjin is No. 417: its lane comes out on Saint-Paul right by the Saint-Pierre corner */
  for(const [re,w] of CROWD)if(re.test(n))return w;
  if(!n&&!r.veh&&Math.hypot(x-161.8,z+426.8)<34)return 4;/* (2026-12-06) Place Vauquelin's own unnamed paths, City Hall's square, busy as the other squares (cityhallsq.js) */
  for(const q of prom){if(x<q.x0||x>q.x1||z<q.z0||z>q.z1)continue;for(const g of q.seg){const px=x-g.ax,pz=z-g.az,u=clamp(px*g.tx+pz*g.tz,0,g.l);if(Math.hypot(px-g.tx*u,pz-g.tz*u)<45)return 6;}}/* the Old Port's waterfront walk: every quay-side path and pier root near the promenade */
  if(!n&&!r.veh&&zn==='port')return 4;/* the piers and wide paths out on the quays */
  if(r.veh&&r.kind==='blvd')return 3;if(r.main)return 2.5;/* wide roads; streets lively with shops and restaurants */
  return n||!r.veh?1:0.6;}/* the rest: side streets, alleys, sidewalks; unnamed service lanes and ramps quieter still */

// ============================================================ critters: rats + raccoons
const SMS=new THREE.SphereGeometry(1,16,12),CYLS=new THREE.CylinderGeometry(1,1,1,12),CONES=new THREE.ConeGeometry(1,1,12);
const RAT_BODY=geoFrom(b=>{b.add(SMS,mat(0,0.034,0,0,0,0,0.04,0.033,0.072),0x4a4440);b.add(SMS,mat(0,0.042,0.072,0.2,0,0,0.025,0.022,0.04),0x57504b);b.add(SMS,mat(0,0.036,0.11,0,0,0,0.007,0.007,0.007),0xd88a92);for(const s of [-1,1]){b.add(CYLS,mat(s*0.017,0.064,0.07,PI/2-0.3,0,s*0.3,0.012,0.003,0.012),0xc98088);b.add(BOX,mat(s*0.025,0.008,0.04,0,0,0,0.01,0.016,0.014),0xc98088);b.add(BOX,mat(s*0.025,0.008,-0.04,0,0,0,0.012,0.016,0.018),0xc98088);}});
const RAC_BODY=geoFrom(b=>{b.add(SMS,mat(0,0.16,0,0,0,0,0.16,0.14,0.24),0x6a6a70);b.add(SMS,mat(0,0.2,0.24,0,0,0,0.1,0.09,0.1),0x7a7a80);b.add(BOX,mat(0,0.21,0.3,0,0,0,0.17,0.04,0.04),0x121216);b.add(SMS,mat(0,0.18,0.34,0,0,0,0.03,0.025,0.05),0xdcdce0);b.add(SMS,mat(0,0.185,0.39,0,0,0,0.015,0.015,0.015),0x111111);for(const s of [-1,1]){b.add(CONES,mat(s*0.06,0.29,0.22,0,0,s*0.3,0.035,0.06,0.02),0x5a5a60);for(const z of [-0.12,0.14])b.add(BOX,mat(s*0.09,0.04,z,0,0,0,0.05,0.08,0.06),0x2a2a2e);}});
const RAC_TAIL=geoFrom(b=>{for(let i=0;i<6;i++)b.add(CYLS,mat(0,0,-i*0.045-0.02,PI/2,0,0,0.045-i*0.003,0.045,0.045-i*0.003),i%2?0x2a2a30:0x8a8a90);});
const RAT_EYES=geoFrom(b=>{for(const s of [-1,1])b.add(SMS,mat(s*0.015,0.05,0.095,0,0,0,0.0055,0.0055,0.0055),0xffffff);});
const RAC_EYES=geoFrom(b=>{for(const s of [-1,1])b.add(SMS,mat(s*0.045,0.215,0.315,0,0,0,0.014,0.014,0.014),0xffffff);});
const RAT_TAIL=new THREE.CylinderGeometry(0.0025,0.007,0.15,4).rotateX(-PI/2).translate(0,0,-0.075);
const eyeMats=[new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,0.25,0.3)}),new THREE.MeshBasicMaterial({color:new THREE.Color(0.3,2,2.2)}),new THREE.MeshBasicMaterial({color:new THREE.Color(0.15,0.15,0.15)}),new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.8,0.5)})];
const tailMat=new THREE.MeshLambertMaterial({color:0xc98088});
class Critter{
  constructor(kind){this.kind=kind;const rac=kind==='raccoon';this.g=new THREE.Group();this.b=new THREE.Mesh(rac?RAC_BODY:RAT_BODY,npcMat);this.g.add(this.b);this.b.add(new THREE.Mesh(rac?RAC_EYES:RAT_EYES,rac?eyeMats[3]:pick(eyeMats.slice(0,3))));
    this.t=new THREE.Group();this.t.position.set(0,rac?0.15:0.03,rac?-0.22:-0.065);this.t.add(new THREE.Mesh(rac?RAC_TAIL:RAT_TAIL,rac?npcMat:tailMat));this.b.add(this.t);this.g.scale.setScalar(rac?R(0.9,1.1):R(0.8,1.25));scene.add(this.g);
    this.pos=new V3(1e5,0,1e5);this.home=new V3();this.state='pause';this.timer=0;this.target=new V3();this.yaw=Math.random()*TAU;this.spd=0;this.ph=Math.random()*10;this.fd=new V3();this.heartT=0;this.g.visible=false;figFlat(this.g);/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter": the old drawn rat or raccoon, while it stands in for the real one, white all over in Nuit claire by night too, its eyes ink: core.js FIG_INKV) */}
  respawn(){const idx=this.kind==='raccoon'?IDX.rac:IDX.rat;const s=idx&&idx.pick(dog.pos.x,dog.pos.z,12,60);if(!s){this.pos.set(1e5,0,1e5);return;}this.pos.set(s[0]+R(-0.3,0.3),0,s[1]+R(-0.3,0.3));this.pos.y=groundAt(this.pos.x,this.pos.z,heightAt(this.pos.x,this.pos.z)+0.9,0.12);/* (2026-12-27: set down by a doorway it stands on the steps, not in them) */this.home.copy(this.pos);this.state='pause';this.timer=R(0,3);}
  pickTarget(r=3.5){for(let k=0;k<6;k++){const a=Math.random()*TAU,d=R(0.5,r);const x=this.home.x+Math.cos(a)*d,z=this.home.z+Math.sin(a)*d;if(isOpenNPC(x,z)&&!solidAt(x,z,heightAt(x,z)+0.05,0.08)){this.target.set(x,0,z);return;}}this.target.copy(this.home);}
  update(dt,t){this._u(dt,t);this.realize(dt,t);}
  /* the real rat / raccoon (people.js): walk and run matched to their speed, eat when they nibble; a raccoon's eyes catch the light */
  realize(dt,t){const rac=this.kind==='raccoon',b=this.bd||(this.bd=new Body(seeded(++PSEED*31+7),{kit:rac?'raccoon':'rat',scarf:false,s:rac?R(0.9,1.1):R(0.8,1.15),look:{a:[0xc89088,0,pick([0x5a524c,0x4a4440,0x6a625a,0x3e3a36])],b:[0,0,0]}}));
    let on=this.g.visible&&b.ready;if(on){const K=PEOPLE.kits[b.kit];if(this.spd>1.6)b.play('run',dt,this.spd/(K.runStride||2.5));else if(this.spd>0.08)b.play('walk',dt,this.spd/(K.stride||0.6));else b.play(this.state==='nibble'?'eat':'idle',dt);
      on=b.show(this.pos.x,this.pos.y,this.pos.z,this.yaw,Math.hypot(this.pos.x-camera.position.x,this.pos.z-camera.position.z));
      if(on&&rac&&K.tn&&Math.hypot(this.pos.x-camera.position.x,this.pos.z-camera.position.z)<25){b.hand(0,_v1);const sx=Math.cos(this.yaw)*0.035,sz=-Math.sin(this.yaw)*0.035,fx2=Math.sin(this.yaw)*0.07,fz2=Math.cos(this.yaw)*0.07;for(const sd of [-1,1])fx.push(_v1.x+sx*sd+fx2,_v1.y+0.03,_v1.z+sz*sd+fz2,0.05,1,0.85,0.45,0.8);}}
    else b.hide();if(on!==this.real){this.real=on;this.b.visible=!on;}}
  _u(dt,t){
    const dx=this.pos.x-dog.pos.x,dz=this.pos.z-dog.pos.z,d=Math.hypot(dx,dz);
    if(d>75){this.respawn();this.g.visible=false;return;}this.g.visible=d<45;if(!this.g.visible)return;
    const rac=this.kind==='raccoon';const alertR=dog.sneak?0.7:(dog.speed>1.6?(rac?2.2:3.3):(rac?0.9:1.5));
    if(this.state!=='flee'&&((d<alertR&&Math.abs(dog.pos.y-this.pos.y)<0.6)||(events.bark&&d<9))){if(!(events.bark&&d<9))tipEv('critter-flee');/* (2026-12-13, the owner: learn-by-doing tips) too close, not a bark: sitting brings shy ones (tips.js) */this.state='flee';this.timer=R(1.6,3);this.fd.set(dx,0,dz).normalize();this.fd.x+=R(-0.4,0.4);this.fd.z+=R(-0.4,0.4);this.fd.normalize();if(Math.random()<0.6)audioQ.push([rac?'chitter':'squeak',this.pos.x,this.pos.z]);}
    this.timer-=dt;let want=0;
    switch(this.state){
      case 'wander':{const tx=this.target.x-this.pos.x,tz=this.target.z-this.pos.z,td=Math.hypot(tx,tz);want=rac?0.55:0.75;this.yaw+=angDiff(this.yaw,Math.atan2(tx,tz))*Math.min(1,dt*8);if(td<0.15||this.timer<0){const r=Math.random();this.state=r<0.4?'pause':r<0.65?'nibble':r<0.8?'groom':'wander';this.timer=R(0.8,3.5);if(this.state==='wander')this.pickTarget();}break;}
      case 'pause':case 'nibble':case 'groom':if(this.timer<0){this.state='wander';this.timer=R(2,6);this.pickTarget();if(dog.sit>0.8&&d<5&&Math.random()<0.5){this.state='curious';this.timer=8;tipLearn('critter-sit');}}break;
      case 'curious':{const tx=dog.pos.x-this.pos.x,tz=dog.pos.z-this.pos.z;want=d>0.5?0.45:0;this.yaw+=angDiff(this.yaw,Math.atan2(tx,tz))*Math.min(1,dt*6);if(d<0.55&&this.heartT<=0){this.heartT=4;spawn({type:'heart',x:this.pos.x,y:this.pos.y+(rac?0.45:0.2),z:this.pos.z,vy:0.35,life:1.6,t:0});audioQ.push([rac?'chitter':'squeak',this.pos.x,this.pos.z]);}if(this.timer<0||dog.sit<0.5){this.state='wander';this.pickTarget();}break;}
      case 'flee':{want=rac?3.4:4.4;const ax=dx/(d+0.01),az=dz/(d+0.01);this.fd.x=lerp(this.fd.x,ax,dt*2);this.fd.z=lerp(this.fd.z,az,dt*2);this.yaw+=angDiff(this.yaw,Math.atan2(this.fd.x,this.fd.z))*Math.min(1,dt*12);if(this.timer<0&&d>4){this.state='pause';this.timer=R(1,3);this.home.copy(this.pos);}break;}
    }
    this.heartT-=dt;this.spd=damp(this.spd,want,10,dt);
    if(this.spd>0.01){const ox=this.pos.x,oz=this.pos.z;const vx=Math.sin(this.yaw)*this.spd*dt,vz=Math.cos(this.yaw)*this.spd*dt;moveCircle(this.pos,vx,vz,rac?0.15:0.06,this.pos.y);if(!isOpenNPC(this.pos.x,this.pos.z)&&maskAt(this.pos.x,this.pos.z)!==M.FREE){this.pos.x=ox;this.pos.z=oz;}const moved=Math.hypot(this.pos.x-ox,this.pos.z-oz);
      if(moved<Math.hypot(vx,vz)*0.4){if(this.state==='flee'){const s=Math.random()<0.5?1:-1;const nx=-this.fd.z*s,nz=this.fd.x*s;this.fd.set(nx,0,nz);this.yaw=Math.atan2(nx,nz);}else if(this.state==='wander')this.pickTarget();}}
    this.pos.y=groundAt(this.pos.x,this.pos.z,this.pos.y+0.2,0.05);
    this.ph+=dt*(this.spd*(rac?10:18)+2);const bob=this.spd>0.05?Math.abs(Math.sin(this.ph))*(rac?0.02:0.012)*Math.min(1,this.spd):0;
    this.g.position.set(this.pos.x,this.pos.y+bob,this.pos.z);this.g.rotation.y=this.yaw;
    const gr=this.state==='groom'?-0.75:0;this.b.rotation.x=damp(this.b.rotation.x,gr+(this.state==='pause'||this.state==='curious'?Math.sin(t*22)*0.05:0)+(this.state==='nibble'?0.2+Math.sin(t*30)*0.08:0),12,dt);
    this.t.rotation.y=Math.sin(this.ph*0.5)*(this.spd>1?0.2:0.5);this.t.rotation.x=this.state==='flee'?0.15:(rac?0.3:-0.1)+Math.sin(t*2+this.ph)*0.08;
    shadowAt(this.pos.x,this.pos.y,this.pos.z,rac?0.4:0.12,rac?0.6:0.2,this.yaw);
  }
}
export const critters=[];

// ============================================================ birds: pigeons + gulls
const PIG_BODY=geoFrom(b=>{b.add(SMS,mat(0,0.09,0,0,0,0,0.06,0.058,0.1),0x6a7080);b.add(SMS,mat(0,0.15,0.07,0,0,0,0.036,0.038,0.04),0x565c6e);b.add(SMS,mat(0,0.12,0.06,0,0,0,0.04,0.03,0.035),0x4a7a6a);b.add(CONES,mat(0,0.147,0.113,PI/2,0,0,0.009,0.03,0.009),0x2a2a2a);b.add(BOX,mat(0,0.1,-0.11,0.2,0,0,0.06,0.012,0.08),0x3a3e48);for(const s of [-1,1]){b.add(SMS,mat(s*0.02,0.158,0.09,0,0,0,0.006,0.006,0.006),0xff7a2a);b.add(BOX,mat(s*0.02,0.02,0.01,0,0,0,0.008,0.04,0.008),0xc85a5a);}});
const GULL_BODY=geoFrom(b=>{b.add(SMS,mat(0,0.12,0,0,0,0,0.075,0.07,0.16),0xf0f0f4);b.add(SMS,mat(0,0.2,0.12,0,0,0,0.045,0.045,0.05),0xf4f4f8);b.add(CONES,mat(0,0.195,0.18,PI/2,0,0,0.01,0.05,0.012),0xf0c020);b.add(BOX,mat(0,0.13,-0.17,0.1,0,0,0.08,0.015,0.1),0x2a2a30);for(const s of [-1,1]){b.add(SMS,mat(s*0.025,0.21,0.14,0,0,0,0.006,0.006,0.006),0x111);b.add(BOX,mat(s*0.025,0.03,0,0,0,0,0.01,0.06,0.01),0xe0a060);}});
class Bird{
  constructor(kind){this.kind=kind;const gull=kind==='gull';this.g=new THREE.Group();this.b=new THREE.Mesh(gull?GULL_BODY:PIG_BODY,npcMat);this.g.add(this.b);const wm=new THREE.MeshLambertMaterial({color:gull?0xc8ccd4:0x5a6070,flatShading:true});
    const wg=new THREE.BoxGeometry(gull?0.26:0.12,0.012,gull?0.14:0.14).translate(gull?0.13:0.06,0,-0.01);this.w=[-1,1].map(s=>{const w=new THREE.Mesh(wg,wm);w.position.set(s*0.045,gull?0.15:0.11,0);w.scale.x=s;this.g.add(w);return w;});scene.add(this.g);
    this.home=new V3();this.pos=new V3(1e5,0,1e5);this.state='ground';this.timer=R(1,4);this.yaw=Math.random()*TAU;this.vel=new V3();this.target=new V3();this.ph=Math.random()*10;this.g.visible=false;figFlat(this.g);/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter": the old drawn pigeon or gull standing in, white all over) */}
  respawn(){if(this.kind==='gull'){let s=null;for(let k=0;k<6&&!s;k++){const q=IDX.gull&&IDX.gull.pick(dog.pos.x,dog.pos.z,10,90);if(!q)break;s=this.ownPerch(q);}if(!s){this.pos.set(1e5,0,1e5);return;}this.pos.set(s[0],s[1],s[2]);this.home.copy(this.pos);this.state='perch';this.timer=R(5,30);return;}
    const s=IDX.pig&&IDX.pig.pick(dog.pos.x,dog.pos.z,12,70);if(!s){this.pos.set(1e5,0,1e5);return;}this.home.set(s[0]+R(-1,1),0,s[1]+R(-1,1));if(!isOpenNPC(this.home.x,this.home.z)){this.pos.set(1e5,0,1e5);return;}this.pos.copy(this.home);this.pos.y=heightAt(this.pos.x,this.pos.z);this.home.y=this.pos.y;this.state='ground';}
  /* (2026-12-23, Step 4 signals, the owner: "Gulls lift off the pier") the posts a gull may stand on are some 70 m apart, so four or five stood in one spot, as one bird,
     and went up as one; and two posts in three were noted at the bare ground's height, metres under the finished quay, so most gulls stood inside the pier and were never
     seen. A gull's height now comes from the railing's own barrier (world.js, a box 0.14 m to each side of the line, its top 2.6 m over the coping). A post holds one gull,
     the others stand along the railing, each their own place. null: no room here, or the railing is buried */
  ownPerch(s){const free=(x,z)=>{for(const o of birds)if(o!==this&&o.kind==='gull'&&o.pos.x<1e4&&Math.hypot(o.home.x-x,o.home.z-z)<0.8)return false;return true;},open=(c,x,y,z)=>{for(const n of [-0.9,0,0.9])if(heightAt(x+c.si*n,z+c.co*n)>y-0.6)return false;return true;};
    const at=c=>{const dx=s[0]-c.cx,dz=s[2]-c.cz;return Math.abs(dx*c.co-dz*c.si)<c.hx+0.1&&Math.abs(dx*c.si+dz*c.co)<0.3;};const L=queryCols(s[0],s[2],10).filter(c=>!c.poly&&Math.abs(c.hz-0.14)<0.005),c0=L.find(at);if(!c0)return heightAt(s[0],s[2])<s[1]-0.6&&free(s[0],s[2])?s:null;
    const y0=c0.top-1.48;if(free(s[0],s[2])&&open(c0,s[0],y0,s[2]))return [s[0],y0,s[2]];
    for(let k=0;k<24;k++){const c=L[Math.floor(Math.random()*L.length)],l=R(-1,1)*Math.max(0,c.hx-0.12),x=c.cx+l*c.co,z=c.cz-l*c.si,y=c.top-1.55;if(Math.hypot(x-s[0],z-s[2])<14&&Math.abs(y-y0)<0.5&&free(x,z)&&open(c,x,y,z))return [x,y,z];}return null;}
  flyTo(){if(this.kind==='pigeon')for(const o of birds)if(o!==this&&o.kind==='pigeon'&&o.state==='ground'&&!(o.scare>0)&&Math.hypot(o.pos.x-this.pos.x,o.pos.z-this.pos.z)<4)o.scare=R(0.08,0.45);/* the flock goes up together, a beat apart */
    this.scare=0;const s=IDX.perch.pick(this.pos.x,this.pos.z,5,60)||[this.pos.x+R(-20,20),this.pos.y+15,this.pos.z+R(-20,20)];this.target.set(s[0],s[1],s[2]);this.state='fly';this.lifted=false;this.timer=14;audioQ.push(['flap',this.pos.x,this.pos.z]);if(this.kind==='gull')audioQ.push(['gull',this.pos.x,this.pos.z]);}
  update(dt,t){this._u(dt,t);this.realize(dt,t);}
  /* the real birds (people.js): a pigeon pecks, waddles and bobs on the ground; in the air pigeons and gulls are the gliding gull
     model (greyed for pigeons), wings beating in the shader; a perched gull is the standing one */
  realize(dt,t){const gull=this.kind==='gull';if(!this.bd){const r=seeded(++PSEED*17+3),c=gull?0xffffff:[0x6f7889,0x6f7889,0x5a6070,0x4a4e5a,0x9ea3ad,0x7a5e52,0xd6d6d2,0x34343a][Math.floor(r()*8)];
      this.bd=new Body(r,{kit:gull?'gull':'pigeon',scarf:false,s:R(0.9,1.1),look:{a:[0,0,c],b:[gull?0:0xb86a64,0,0]}});this.bf=new Body(r,{kit:'gullFly',scarf:false,s:gull?R(0.85,1.05):R(0.45,0.52),look:{a:[0,0,gull?0xf4f4f6:c],b:[0,0,0]}});}
    const b=this.bd,f=this.bf,air=this.state==='fly'||this.state==='circle'||(this.state==='return'&&Math.hypot(this.target.x-this.pos.x,this.target.z-this.pos.z)>0.6);let on=this.g.visible&&b.ready&&f.ready;
    if(on){const cd=Math.hypot(this.pos.x-camera.position.x,this.pos.z-camera.position.z),gp=this.g.position;
      if(air){b.hide();f.fa=this.state==='circle'?(0.15+Math.sin(t*5+this.ph)*0.25):Math.sin(t*(gull?11:26)+this.ph)*(gull?0.75:1.0);on=f.show(gp.x,gp.y,gp.z,this.yaw,cd,this.state==='circle'?0:-0.2,this.state==='circle'?(this.cW<0?-0.35:0.35):0);}
      else{f.hide();if(gull)b.play('idle',dt);else if(this.hop)b.play('walk',dt,1.7);else b.play(Math.sin(t*3+this.ph)>0.45?'peck':Math.sin(t*0.7+this.ph*2)>0.8?'bob':'idle',dt);on=b.show(gp.x,gp.y,gp.z,this.yaw,cd,gull&&Math.sin(t*2+this.ph)>0.8?0.25:0);}}
    else{b.hide();f.hide();}if(on!==this.real){this.real=on;this.b.visible=!on;for(const w of this.w)w.visible=!on;}}
  _u(dt,t){
    const d=distDog(this.pos.x,this.pos.z);if(d>90&&this.state!=='fly'){this.respawn();}this.g.visible=d<(this.kind==='gull'?88:70);/* (Step 4 signals: a gull up over the harbour is seen a little further) */if(!this.g.visible&&this.state!=='fly')return;
    this.timer-=dt;const gull=this.kind==='gull';
    if(this.state==='ground'){
      if(this.scare>0&&(this.scare-=dt)<=0)this.flyTo();
      else if((d<(dog.sneak?1:2.8)&&dog.speed>0.4)||(events.bark&&d<11))this.flyTo();
      else{if(this.timer<0){this.timer=R(0.4,2);this.hop=Math.random()<0.5;this.yaw+=R(-1.5,1.5);}
        if(this.hop){const ox=this.pos.x,oz=this.pos.z;this.pos.x+=Math.sin(this.yaw)*0.35*dt;this.pos.z+=Math.cos(this.yaw)*0.35*dt;if(Math.hypot(this.pos.x-this.home.x,this.pos.z-this.home.z)>3)this.yaw=Math.atan2(this.home.x-this.pos.x,this.home.z-this.pos.z);if(!isOpenNPC(this.pos.x,this.pos.z)||solidAt(this.pos.x,this.pos.z,this.pos.y+0.05)){this.pos.x=ox;this.pos.z=oz;this.yaw+=PI;}}
        this.b.rotation.x=this.hop?Math.sin(t*14+this.ph)*0.12:(Math.sin(t*3+this.ph)>0.6?0.6:0);this.w.forEach(w=>w.rotation.z=damp(w.rotation.z,0,10,dt));}
      this.g.position.set(this.pos.x,this.pos.y+(this.hop?Math.abs(Math.sin(t*14+this.ph))*0.02:0),this.pos.z);
    }else if(this.state==='fly'){
      const tx=this.target.x-this.pos.x,ty=this.target.y-this.pos.y,tz=this.target.z-this.pos.z,td=Math.hypot(tx,ty,tz)||1;const sp=gull?(this.lifted?7:clamp(td*1.1,1.2,7)):6;/* (Step 4 signals: a gull slows to its perch and settles, it stopped dead) */
      this.vel.x=damp(this.vel.x,tx/td*sp,2.5,dt);this.vel.y=damp(this.vel.y,ty/td*sp+(this.pos.y-heightAt(this.pos.x,this.pos.z)<2?3:0),2.5,dt);this.vel.z=damp(this.vel.z,tz/td*sp,2.5,dt);
      this.pos.addScaledVector(this.vel,dt);this.yaw=Math.atan2(this.vel.x,this.vel.z);const f=Math.sin(t*(gull?12:28)+this.ph);this.w.forEach((w,i)=>w.rotation.z=f*(gull?0.6:1.1)*(i?-1:1));this.b.rotation.x=-0.3;
      if(td<(this.lifted?1.5:Math.max(0.3,sp*dt*1.2))||this.timer<0){if(this.lifted){this.lifted=false;this.state='circle';this.cA=this.cA0;this.timer=this.cT;}/* (Step 4 signals: up from the horn, onto its ring: rise()) */else{this.pos.copy(this.target);this.state='perch';this.timer=R(15,40);this.vel.set(0,0,0);}}this.g.position.copy(this.pos);
    }else if(this.state==='perch'){
      this.w.forEach(w=>w.rotation.z=damp(w.rotation.z,0,10,dt));this.b.rotation.x=Math.sin(t*2+this.ph)>0.8?0.3:0;
      if(gull&&(d<2&&Math.abs(dog.pos.y-this.pos.y)<2||events.bark&&d<14))this.flyTo();
      if(this.timer<0){if(gull){if(Math.random()<0.5)audioQ.push(['gull',this.pos.x,this.pos.z]);this.timer=R(8,25);if(Math.random()<0.4)this.circle();}else if(distDog(this.home.x,this.home.z)>6){this.state='return';this.target.copy(this.home);}}
      this.g.position.copy(this.pos);
    }else if(this.state==='circle'){this.cA+=dt*this.cW;const k=1-Math.exp(-dt*4);/* (Step 4 signals: eased onto the ring and turned into it, either way round, at its own pace: rise()) */this.pos.x+=(this.cC.x+Math.cos(this.cA)*this.cR-this.pos.x)*k;this.pos.y+=(this.cC.y+Math.sin(this.cA*2)*2-this.pos.y)*k;this.pos.z+=(this.cC.z+Math.sin(this.cA)*this.cR-this.pos.z)*k;
      this.yaw+=angDiff(this.yaw,this.cW<0?PI-this.cA:-this.cA)*Math.min(1,dt*4);const f=Math.sin(t*5+this.ph);this.w.forEach((w,i)=>w.rotation.z=(0.2+f*0.25)*(i?-1:1));this.g.position.copy(this.pos);if(this.timer<0){this.target.copy(this.home);this.vel.set(Math.sin(this.yaw)*5,0,Math.cos(this.yaw)*5);this.state='fly';this.timer=14;}}
    else if(this.state==='return'){const tx=this.target.x-this.pos.x,ty=this.target.y-this.pos.y,tz=this.target.z-this.pos.z,td=Math.hypot(tx,ty,tz)||1;const sp=Math.min(5,td*2+0.5);
      this.pos.x+=tx/td*sp*dt;this.pos.y+=ty/td*sp*dt;this.pos.z+=tz/td*sp*dt;this.yaw=Math.atan2(tx,tz);const f=Math.sin(t*(td<1?10:24)+this.ph);this.w.forEach((w,i)=>w.rotation.z=f*(td<1?0.5:1)*(i?-1:1));if(td<0.08){this.state='ground';this.timer=1;}this.g.position.copy(this.pos);}
    this.g.rotation.y=this.yaw;
    const gh=heightAt(this.pos.x,this.pos.z);if(this.state!=='perch'&&this.pos.y-gh<6)shadowAt(this.pos.x,gh,this.pos.z,0.2,0.28,this.yaw,this.pos.y-gh);/* (2026-12-21: soft and wide as it rises) */
  }
  circle(){this.rise(R(8,20),R(6,18),R(8,20));}/* (Step 4 signals: flown up to, it jumped onto its ring from the perch) */
  /* (2026-12-23, Step 4 signals, the owner: "Gulls lift off the pier") up off the perch to a ring of its own: up metres over it, r across, T seconds round it, one way
     or the other, its middle a few metres off over the water where there is some, clear of the ship and the sheds; then home to the same perch (the circle's
     own way down). Every gull its own ring, so a flock goes up as a flock and not as one bird on one track */
  rise(up,r,T){const h=this.home,W=[];for(let i=0;i<8;i++){const a=i*PI/4;if(maskAt(h.x+Math.sin(a)*12,h.z+Math.cos(a)*12)===M.WATER)W.push(a);}
    if(!this.cC)this.cC=new V3();for(let k=0;k<6;k++){const a=(W.length?pick(W):Math.random()*TAU)+R(-0.5,0.5),o=R(3,11);this.cC.set(h.x+Math.sin(a)*o,h.y+up,h.z+Math.cos(a)*o);let hit=false;for(let i=0;i<8&&!hit;i++)hit=solidAt(this.cC.x+Math.cos(i*PI/4)*r,this.cC.z+Math.sin(i*PI/4)*r,this.cC.y-2,1);if(!hit)break;r=Math.max(4,r*0.8);}
    this.cR=r;this.cW=(Math.random()<0.5?-1:1)*R(4.5,6.5)/r;this.cA0=Math.random()*TAU;this.cT=T;this.target.set(this.cC.x+Math.cos(this.cA0)*r,this.cC.y+Math.sin(this.cA0*2)*2,this.cC.z+Math.sin(this.cA0)*r);this.lifted=true;this.state='fly';this.timer=9;}
  /* ([New] the horn chain, hornchain.js) a gull on its perch goes up off it with a clap of wings, more than half of them with a cry */
  lift(){if(this.kind!=='gull'||this.state==='fly'||this.state==='circle'||this.pos.x>1e4)return false;this.rise(R(8,17),R(5,13),R(9,15));
    audioQ.push(['flap',this.pos.x,this.pos.z]);if(Math.random()<0.6)audioQ.push(['gull',this.pos.x,this.pos.z]);return true;}
}
export const birds=[];

// ============================================================ cats (glowing eyes)
/* a cat is 26 rigid parts (body, head, ears, a six-link tail): drawn as one skinned mesh, each part riding its own bone (the body, the head and
   the tail links are the very groups the animation turns), plus one mesh for both glowing eyes: 2 draw calls a cat instead of 26, the same shapes */
const CAT_TAIL=new THREE.CylinderGeometry(0.009,0.011,0.042,5).rotateX(-PI/2).translate(0,0,-0.021),CAT_MAT=new THREE.MeshLambertMaterial({vertexColors:true}),CAT_BS=new THREE.Sphere(new V3(0,0.12,-0.1),0.42);
const CAT_EYE=new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,2,0.4)}),CAT_EYES=geoFrom(b=>{for(const s of [-1,1])b.add(SPH0,mat(s*0.019,0,0.043,0,0,0,0.009,1,0.004),0xffffff);});
function catSkin(parts,bones,root){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),M4=new THREE.Matrix4(),NM=new THREE.Matrix3(),v=new V3(),c=new THREE.Color();
  let nv=0,ni=0;for(const q of parts){const g=q[1];nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),SI=new Uint16Array(nv*4),SW=new Float32Array(nv*4),I=new Uint16Array(ni);let o=0,oi=0;
  for(const [bi,g,col,lm] of parts){M4.multiplyMatrices(inv,bones[bi].matrixWorld).multiply(lm);NM.getNormalMatrix(M4);c.set(col);const pa=g.attributes.position,na=g.attributes.normal,n=pa.count;
    for(let i=0;i<n;i++){v.fromBufferAttribute(pa,i).applyMatrix4(M4);P[(o+i)*3]=v.x;P[(o+i)*3+1]=v.y;P[(o+i)*3+2]=v.z;v.fromBufferAttribute(na,i).applyMatrix3(NM).normalize();N[(o+i)*3]=v.x;N[(o+i)*3+1]=v.y;N[(o+i)*3+2]=v.z;
      C[(o+i)*3]=c.r;C[(o+i)*3+1]=c.g;C[(o+i)*3+2]=c.b;SI[(o+i)*4]=bi;SW[(o+i)*4]=1;}
    if(g.index){const X=g.index.array;for(let i=0;i<X.length;i++)I[oi+i]=X[i]+o;oi+=X.length;}else{for(let i=0;i<n;i++)I[oi+i]=o+i;oi+=n;}o+=n;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('color',new THREE.BufferAttribute(C,3));
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));geo.setIndex(new THREE.BufferAttribute(I,1));
  const sk=new THREE.SkinnedMesh(geo,CAT_MAT);root.add(sk);root.updateMatrixWorld(true);sk.bind(new THREE.Skeleton(bones));sk.boundingSphere=CAT_BS.clone();geo.boundingSphere=CAT_BS.clone();return sk;}
class Cat{
  constructor(){const col=pick([[0x151518,0x151518],[0xd8772a,0xf0d0a0],[0xe8e4dc,0x2a2a2a],[0x5a5a62,0x8a8a92],[0x8a5a3a,0xe8d8c0]]);this.col=col;
    this.g=new THREE.Group();scene.add(this.g);const m=col[0],m2=col[1],L=(p,s,r)=>new THREE.Matrix4().compose(new V3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r||[0,0,0]))),new V3(...(s||[1,1,1])));
    const parts=[],part=(bi,geo,c,p,s,r)=>parts.push([bi,geo,c,L(p,s,r)]);/* [bone, geometry, colour, matrix in the bone] */
    this.body=new THREE.Group();this.g.add(this.body);part(0,SMS,m,[0,0.1,-0.02],[0.075,0.1,0.1]);part(0,SMS,m2,[0,0.08,0.05],[0.05,0.07,0.05]);
    for(const s of [-1,1]){part(0,CYLS,m,[s*0.035,0.06,0.07],[0.015,0.12,0.015]);part(0,SMS,m2,[s*0.035,0.004,0.078],[0.017,0.01,0.022]);// forelegs + white paws
      part(0,SMS,m,[s*0.05,0.05,-0.06],[0.038,0.052,0.062]);part(0,CYLS,m,[s*0.05,0.025,-0.035],[0.013,0.05,0.013],[0.5,0,0]);part(0,SMS,m2,[s*0.05,0.004,-0.02],[0.017,0.01,0.024]);}// haunches, hocks, hind paws
    part(0,CYLS,m,[0,0.17,0.05],[0.032,0.07,0.032],[0.5,0,0]);// neck
    this.head=new THREE.Group();this.head.position.set(0,0.21,0.04);this.body.add(this.head);part(1,SMS,m,[0,0,0],[0.052,0.045,0.048]);part(1,SMS,m2,[0,-0.012,0.03],[0.025,0.018,0.02]);part(1,SMS,0xd87a8a,[0,-0.002,0.05],[0.008,0.006,0.005]);
    for(const s of [-1,1])part(1,CONE,m,[s*0.028,0.045,0],[0.018,0.04,0.012]);
    const eyes=new THREE.Mesh(CAT_EYES,CAT_EYE);eyes.position.set(0,0.008,0);eyes.scale.set(1,0.009,1);this.head.add(eyes);this.eyes=[eyes];
    this.tail=[];let par=new THREE.Group();par.position.set(0,0.04,-0.1);this.body.add(par);for(let i=0;i<6;i++){const g=new THREE.Group();if(i)g.position.z=-0.04;par.add(g);part(2+i,CAT_TAIL,m,[0,0,0]);this.tail.push(g);par=g;}
    this.skin=catSkin(parts,[this.body,this.head,...this.tail],this.g);
    figFlat(this.g);/* (Nuit claire: a black cat white all over too; wow.js's cushion cats are 3D) */this.hissT=0;this.blinkT=R(2,6);this.jumpT=0;this.ph=Math.random()*10;this.g.position.set(1e5,0,1e5);}
  place(){const cand=SPOTS.catPerch;for(let i=0;i<20;i++){const c=cand[Math.floor(Math.random()*cand.length)];if(!c)return;const d=distDog(c.p[0],c.p[2]);if(d>15&&d<70){this.g.position.set(...c.p);this.g.rotation.y=c.ry;return;}}}
  update(dt,t){this._u(dt,t);this.realize(dt);}
  /* flat (chars2d.js): the drawn cat, sitting, hissing or leaping, its eyes shining; the old skinned one stands in until it's ready */
  realize(dt){const g=this.g;if(!this.bd)this.bd=new Body(seeded(++PSEED*97+5),{kit:'cat',scarf:false,s:R(0.9,1.1),look:{a:[0,0,this.col[0]],b:[this.col[1],0,0]}});const b=this.bd,on=g.visible&&b.ready&&g.position.x<1e4;
    if(on){b.play(this.jumpT>0?'run':this.hissT>0?'hiss':'sit',dt);b.show(g.position.x,g.position.y,g.position.z,g.rotation.y,Math.hypot(g.position.x-camera.position.x,g.position.z-camera.position.z));}else b.hide();
    if(this.skin.visible===on){this.skin.visible=!on;this.eyes[0].visible=!on;}}
  _u(dt,t){
    const dx=dog.pos.x-this.g.position.x,dz=dog.pos.z-this.g.position.z,d=Math.hypot(dx,dz);this.g.visible=d<30;/* a cat is small: no need to draw it from across town */if(d>90){this.place();return;}if(d>40)return;
    if(this.jumpT>0){this.jumpT-=dt;const k=1-this.jumpT/0.9;this.g.position.lerpVectors(this.from,this.to,k);this.g.position.y+=Math.sin(k*PI)*1.2;if(this.jumpT<=0)this.g.position.copy(this.to);return;}
    const a=angDiff(this.g.rotation.y,Math.atan2(dx,dz));this.head.rotation.y=damp(this.head.rotation.y,d<9?clamp(a,-1.3,1.3):Math.sin(t*0.3+this.ph)*0.6,4,dt);
    if((d<1.4&&Math.abs(this.g.position.y-dog.pos.y)<1&&this.hissT<=0)||(events.bark&&d<6)){this.hissT=2.5;audioQ.push(['hiss',this.g.position.x,this.g.position.z]);
      if(events.bark&&Math.random()<0.7){const c=SPOTS.catPerch.find(c=>{const q=Math.hypot(c.p[0]-this.g.position.x,c.p[2]-this.g.position.z);return q>2&&q<14;});if(c){this.from=this.g.position.clone();this.to=new V3(...c.p);this.jumpT=0.9;this.g.rotation.y=Math.atan2(this.to.x-this.from.x,this.to.z-this.from.z);this.hissT=0;}}}
    this.hissT-=dt;const arch=this.hissT>0?1:0;this.body.scale.y=damp(this.body.scale.y,1+arch*0.25,8,dt);
    this.blinkT-=dt;if(this.blinkT<0)this.blinkT=R(2,7);const bl=this.blinkT<0.15&&d>2?0.15:1;this.eyes.forEach(e=>e.scale.y=0.009*bl);
    this.tail.forEach((s,i)=>{s.rotation.x=i===0?(arch?0.9:-0.9):(arch?0.05:0.18);s.rotation.y=Math.sin(t*(arch?9:1.5)+i*0.6+this.ph)*(arch?0.15:0.22);});
  }
}
export const cats=[];

// ============================================================ people
const PHRASES={
  default:['hi there!','good dog!','look at the little dog!','so cute!','is that a greyhound?','adorable','an iggy!','hey little one','♥','good evening!','hello hello!'],
  old:['the Old Port is so pretty tonight','look, a doggo!','wow, cute sweater','wanna see the ferris wheel?','evening, little wolf'],
  down:['sorry, late for a meeting','what a beautiful dog','cute!','*takes photo*','how\'s it going?'],
  plat:['ohh an iggy!','love your coat','you want a bagel?','you\'re so cute','*sips latte*'],
  china:['好可爱!','小狗!','cute puppy!','dim sum?'],
  village:['slay, baby!','fierce!','gorgeous!','yas queen','kisses!'],
  mount:['nice view, eh','the cross looks amazing tonight','good dog!'],
};
const speechCache={};
function speechTex(txt){if(speechCache[txt])return speechCache[txt];const c=mkCanvas(256,64),g=c.getContext('2d');g.font=`700 24px ${JPF}`;const w=Math.min(250,g.measureText(txt).width+30);g.fillStyle='rgba(8,6,16,0.82)';g.beginPath();g.roundRect(128-w/2,6,w,42,12);g.fill();g.strokeStyle='#ff8fc8';g.lineWidth=2;g.stroke();g.beginPath();g.moveTo(120,48);g.lineTo(128,60);g.lineTo(136,48);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,128,28);const t=toTex(c,{nearest:false,repeat:false});speechCache[txt]=t;return t;}
export const bubbles=[];for(let i=0;i<6;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,fog:false}));s.scale.set(1.3,0.32,1);s.visible=false;s.renderOrder=9;scene.add(s);bubbles.push({s,t:9,base:0});}
// people's lines to Miko: an on-screen bubble that follows the speaker (main.js draws them)
export const talk=[];
/* what a walker says when Miko runs into them */
const BUMPW=["Oh! Hello there, little one.","Whoa, sorry, didn't see you down there!","Oops! You okay, pup?","Easy there, speedy.","Hey! Watch the shoes. Cute, though.","Oh, hi! Where are you off to in such a hurry?","Sorry, my fault. I was on my phone.","Ha! You nearly knocked me over.","Look who it is. Hi, sweetie.","Whoa there. Slow down, little one."];
export function sayP(p,txt){if(talk.length&&talk[0].p!==p)return false;/* one conversation at a time */talk.length=0;talk.push({p,txt,t:0,life:Math.min(17,Math.max(5,3+txt.length*0.06))});/* (2026-12-28: up to 17 s, the long lines of js/talk need the time) */p.lookT=4;return true;}
export function say(x,y,z,txt){const b=bubbles.find(b=>b.t>2.6)||bubbles[0];b.s.material.map=speechTex(txt);b.s.material.needsUpdate=true;b.s.position.set(x,y,z);b.base=y;b.t=0;b.s.visible=true;}
// timeless clothes: wool and camel overcoats, trench beige, navy, burgundy, forest, charcoal, taupe
const TIMELESS=[0x2a2c30,0x3a3228,0xa0805a,0x1e2a40,0x5a1e24,0x2e3a2c,0x6a6258,0x8a8478,0xc8b89a,0x4a3a30,0x26282e,0x7a2a2a];
const OUTFIT={old:TIMELESS,down:TIMELESS,plat:TIMELESS,village:TIMELESS,china:TIMELESS,default:TIMELESS};
let PSEED=0;
const RM=[0,0];/* (a street's room at a point: world.js roadRoom) */
class Person{
  constructor(opts={}){this.g=new THREE.Group();scene.add(this.g);this.opts=opts;this.build(opts.zone||'default');this.ph=Math.random()*10;this.sayT=R(0,5);this.yaw=0;this.pos=new V3(1e5,0,1e5);this.road=null;this.g.visible=false;
    /* the real body (people.js): who they are, what they carry. Walkers: a coffee, a phone, a tote now and then; the idle: a phone or a cup */
    const r=seeded(++PSEED*7919+13),u=r();this.bd=new Body(r,{prop:opts.idle?(u<0.14?'phone':u<0.28?'cup':u<0.52?'pockets':null):(u<0.11?'cup':u<0.21?'phone':u<0.31?'bag':u<0.6?'pockets':null),ult:opts.idle?2.5:1,...(opts.body||{})});/* (hands in the pockets for a good few) */this.lp=new V3(1e5,0,1e5);this.real=false;}
  build(zone){while(this.g.children.length)this.g.remove(this.g.children[0]);
    const coat=pick(OUTFIT[zone]||OUTFIT.default),skin=pick([0xe0b8a0,0xc89a7a,0xa87858,0xf0d0b8,0x6a4a38]),hair=pick([0x111111,0x1e140c,0x2a1a10,0x4a3020,0x6a4a2a,0x6a6a6a,0xb8b0a4,0xd8d0c0,0x9a6a3a,0xc8a060]);const h=R(0.92,1.08);this.h=h;
    // a proper little person: shaped winter coat with shoulders, collar, buttons and pockets; neck, jaw, nose, ears, eyes and
    // brows; one of several hair styles (some with beards or glasses); two-part arms with elbows and hands; hat / scarf
    const COAT=new THREE.LatheGeometry([[0,0],[0.2,0],[0.19,0.1],[0.17,0.3],[0.155,0.45],[0.185,0.54],[0.2,0.59],[0.17,0.645],[0.07,0.68],[0,0.685]].map(([x,y])=>new THREE.Vector2(x,y)),20);
    const hat=pick(['none','none','none','fedora','cap','beret','cloche','hat','tuque']),scarf=chance(0.55)?pick([0x7a1a22,0xc8b48a,0x2a3a5a,0x2e4a32,0xd8d0c0,0x5a3a5a,0x8a6a3a,0x3a3a40]):null;
    const skirt=chance(0.42),long=chance(0.6);/* A-line skirt under the coat for some; long knee-length coats for most */
    const hairStyle=pick(['short','short','long','pony','bun','curly','bald']),beard=hairStyle!=='long'&&hairStyle!=='pony'&&chance(0.25),specs=chance(0.18),glove=pick([0x1a1a1f,0x5a3a2a,0x3a2418,skin,skin]);
    const coatD=new THREE.Color(coat).multiplyScalar(0.72).getHex();
    const seg=(b,x0,y0,z0,x1,y1,z1,r0,r1,col)=>{const d=new V3(x1-x0,y1-y0,z1-z0),L=d.length();const q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize());
      b.add(new THREE.CylinderGeometry(r1,r0,1,10).translate(0,0.5,0),new THREE.Matrix4().compose(new V3(x0,y0,z0),q,new V3(1,L,1)),col);};
    const bodyG=geoFrom(b=>{b.add(COAT,mat(0,0.7*h,0,0,0,0,1,h*1.1,0.74),coat);
      if(long){b.add(new THREE.CylinderGeometry(0.19,0.225,0.3*h,20,1,true).translate(0,-0.15*h,0),mat(0,0.72*h,0,0,0,0,1,1,0.76),coat);b.add(BOX,mat(0,0.58*h,0.165,0,0,0,0.012,0.3*h,0.012),coatD);}/* the coat runs down to the knee, with its front opening */
      if(skirt){b.add(new THREE.CylinderGeometry(0.17,0.235,0.36*h,20,1,true).translate(0,-0.18*h,0),mat(0,(long?0.48:0.72)*h,0,0,0,0,1,1,0.8),pick([0x2a2c30,0x5a1e24,0x3a3228,0x1e2a40,0x6a6258,0x2e3a2c]));}
      b.add(new THREE.TorusGeometry(0.17,0.012,6,24),mat(0,0.86*h,0,PI/2,0,0,1,0.78,1),coatD);/* belt */
      b.add(new THREE.TorusGeometry(0.075,0.03,8,18),mat(0,1.41*h,0,PI/2,0,0,1,1,0.9),coatD);// collar
      for(let i=0;i<4;i++)b.add(SMS,mat(0,(1.28-i*0.13)*h,0.142+i*0.006,0,0,0,0.011,0.011,0.007),0x16161a);// buttons
      for(const sd of [-1,1])b.add(BOX,mat(sd*0.1,0.98*h,0.138,0,0,0,0.085,0.012,0.02),coatD);// pocket flaps
      // neck + head
      b.add(CYLS,mat(0,1.43*h,0.005,0,0,0,0.045,0.07,0.045),skin);
      b.add(SMS,mat(0,1.535*h,0.005,0,0,0,0.094,0.112,0.104),skin);b.add(SMS,mat(0,1.465*h,0.03,0,0,0,0.068,0.05,0.07),skin);// skull, jaw
      b.add(SMS,mat(0,1.525*h,0.104,0.25,0,0,0.015,0.024,0.02),new THREE.Color(skin).multiplyScalar(0.92).getHex());// nose
      for(const sd of [-1,1]){b.add(SMS,mat(sd*0.093,1.53*h,0.0,0,0,0,0.016,0.026,0.012),skin);// ears
        b.add(SMS,mat(sd*0.034,1.555*h,0.09,0,0,0,0.011,0.009,0.006),0x101014);b.add(BOX,mat(sd*0.034,1.578*h,0.093,0,0,sd*-0.12,0.032,0.007,0.008),hair);}// eyes, brows
      if(specs){for(const sd of [-1,1])b.add(new THREE.TorusGeometry(0.019,0.003,5,14),mat(sd*0.034,1.555*h,0.1,0,0,0,1,1,1),0x15151a);b.add(BOX,mat(0,1.556*h,0.101,0,0,0,0.03,0.004,0.004),0x15151a);}
      if(hairStyle!=='bald')b.add(SMS,mat(0,1.565*h,-0.018,0,0,0,hairStyle==='curly'?0.118:0.102,hairStyle==='curly'?0.095:0.082,hairStyle==='curly'?0.12:0.108),hair);
      if(hairStyle==='curly')for(let i=0;i<7;i++){const a=i/7*TAU;b.add(SMS,mat(Math.cos(a)*0.09,1.6*h+Math.sin(i*1.7)*0.02,Math.sin(a)*0.09-0.02,0,0,0,0.04,0.04,0.04),hair);}
      if(hairStyle==='long')b.add(SMS,mat(0,1.43*h,-0.065,0,0,0,0.105,0.17,0.055),hair);
      if(hairStyle==='pony'){b.add(SMS,mat(0,1.56*h,-0.105,0,0,0,0.03,0.03,0.03),hair);seg(b,0,1.56*h,-0.11,0,1.38*h,-0.15,0.03,0.018,hair);}
      if(hairStyle==='bun')b.add(SMS,mat(0,1.64*h,-0.06,0,0,0,0.045,0.04,0.045),hair);
      if(beard)b.add(SMS,mat(0,1.46*h,0.045,0,0,0,0.072,0.06,0.06),hair);
      if(scarf){b.add(new THREE.TorusGeometry(0.075,0.032,8,16),mat(0,1.37*h,0,PI/2,0,0,1,1,1),scarf);b.add(BOX,mat(0.05,1.25*h,0.12,0.2,0,0.15,0.06,0.2,0.025),scarf);}
      // arms: shoulder → elbow → wrist, a natural hang with the elbows slightly bent; gloves or bare hands
      for(const sd of [-1,1]){const sx=sd*0.2,sy=1.34*h,ex=sd*0.225,ey=1.08*h,ez=-0.01,wx=sd*0.23,wy=0.85*h,wz=0.06;
        b.add(SMS,mat(sx,sy,0,0,0,0,0.062,0.062,0.062),coat);seg(b,sx,sy,0,ex,ey,ez,0.056,0.05,coat);b.add(SMS,mat(ex,ey,ez,0,0,0,0.05,0.05,0.05),coat);
        seg(b,ex,ey,ez,wx,wy,wz,0.05,0.042,coat);b.add(CYLS,mat(wx,wy-0.01,wz,0.25,0,0,0.046,0.03,0.046),coatD);// cuff
        b.add(SMS,mat(wx,wy-0.06,wz+0.01,0,0,0,0.036,0.05,0.026),glove);b.add(SMS,mat(wx-sd*0.022,wy-0.045,wz+0.025,0,0,0,0.012,0.022,0.012),glove);}// hand + thumb
      if(hat==='tuque'){const tc=pick([0xc8202c,0x1d5fe0,0xe8c020,0x2a8a4a,0xf0ece4,0x2a2a30]);b.add(SMS,mat(0,1.588*h,-0.012,0,0,0,0.112,0.098,0.114),tc);b.add(new THREE.TorusGeometry(0.104,0.022,6,16),mat(0,1.55*h,-0.01,PI/2,0,0,1,1,1),tc);b.add(SMS,mat(0,1.7*h,-0.015,0,0,0,0.042,0.042,0.042),0xf4f2ec);}
      else if(hat==='hat'){b.add(CYLS,mat(0,1.61*h,0,0,0,0,0.19,0.018,0.19),0x1e1e24);b.add(CYLS,mat(0,1.66*h,0,0,0,0,0.105,0.1,0.105),0x1e1e24);b.add(CYLS,mat(0,1.625*h,0,0,0,0,0.108,0.02,0.108),0x5a1a1a);}
      else if(hat==='hood'){b.add(SMS,mat(0,1.535*h,-0.035,0,0,0,0.13,0.145,0.13),coat);}
      else if(hat==='fedora'){const hc=pick([0x2a2622,0x4a3a2a,0x1e1e24,0x6a5a48]);b.add(CYLS,mat(0,1.612*h,0,0,0,0,0.165,0.012,0.165),hc);b.add(CYLS,mat(0,1.655*h,-0.005,0,0,0,0.1,0.085,0.108),hc);b.add(CYLS,mat(0,1.627*h,-0.005,0,0,0,0.103,0.02,0.111),0x1a1210);b.add(BOX,mat(0,1.7*h,0.0,0,0,0,0.015,0.02,0.15),new THREE.Color(hc).multiplyScalar(0.8).getHex());}
      else if(hat==='cap'){const hc=pick([0x4a4238,0x2a2c30,0x5a4a3a,0x3a3a2a]);b.add(SMS,mat(0,1.6*h,0.0,0,0,0,0.11,0.05,0.12),hc);b.add(SMS,mat(0,1.585*h,0.1,0.25,0,0,0.085,0.012,0.06),hc);}
      else if(hat==='beret'){const hc=pick([0x1a1a20,0x5a1e24,0x1e2a40,0x2e3a2c]);b.add(SMS,mat(0.02,1.615*h,-0.01,0,0,0.18,0.125,0.04,0.125),hc);b.add(SMS,mat(0.02,1.66*h,-0.01,0,0,0,0.012,0.014,0.012),hc);}
      else if(hat==='cloche'){const hc=pick([0x5a1e24,0x3a3228,0x2a2c30,0x6a5a48,0x2e3a2c]);b.add(SMS,mat(0,1.59*h,-0.01,0,0,0,0.112,0.1,0.118),hc);b.add(CYLS,mat(0,1.545*h,-0.01,0,0,0,0.135,0.012,0.14),hc);b.add(new THREE.TorusGeometry(0.11,0.008,5,18),mat(0,1.565*h,-0.01,PI/2,0,0,1,1.05,1),0x1a1210);}
      if(chance(0.4)){const bc=pick([0x4a2a18,0x2a1a12,0x6a3a20,0x1a1410]);const sd=chance(0.5)?1:-1;b.add(BOX,mat(sd*0.21,0.92*h,0.02,0,0,0,0.07,0.2,0.26),bc);b.add(BOX,mat(sd*0.07,1.2*h,0.0,0,0,sd*0.62,0.018,0.62,0.02),bc);b.add(BOX,mat(sd*0.248,0.98*h,0.02,0,0,0,0.006,0.02,0.04),0xb08a40);}/* a leather satchel or handbag */});
    this.body=new THREE.Mesh(bodyG,npcMat);this.g.add(this.body);
    // legs: tapered thigh, knee, shin, a shoe with a sole and a heel, merged into one mesh per leg (cheap to draw)
    const legC=pick([0x15151a,0x2a2a38,0x3a3040,0x2a3a5a,0x3a3228,0x2a2c30]),bootC=pick([0x1a1410,0x3a2418,0x121214,0x4a2a18]);
    const legG=geoFrom(b=>{b.add(new THREE.CylinderGeometry(0.052,0.066,0.34*h,10).translate(0,-0.17*h,0),new THREE.Matrix4(),legC);b.add(SMS,mat(0,-0.34*h,0,0,0,0,0.052,0.055,0.054),legC);
      b.add(new THREE.CylinderGeometry(0.04,0.05,0.3*h,10).translate(0,-0.49*h,0),new THREE.Matrix4(),legC);b.add(SMS,mat(0,-0.665*h,0.035,0,0,0,0.055,0.048,0.115),bootC);
      b.add(BOX,mat(0,-0.705*h,0.035,0,0,0,0.105,0.022,0.23),0x101012);b.add(SMS,mat(0,-0.63*h,0,0,0,0,0.048,0.06,0.05),bootC);});
    this.legs=[-1,1].map(sd=>{const l=new THREE.Group();l.position.set(sd*0.078,0.72*h,0);l.add(new THREE.Mesh(legG,npcMat));
      this.g.add(l);return l;});figFlat(this.body);for(const l of this.legs)figFlat(l);/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter": the old drawn person standing in until the real ones are baked, white all over in Nuit claire by night too, the eyes ink; not the umbrella) */
    this.umb=null;this.cam=zone==='old'&&chance(0.35);
    if(S.weather==='rain'&&chance(0.6)){this.umb=new THREE.Group();this.umb.position.set(0.12,1.02*h,0.05);this.g.add(this.umb);const clear=chance(0.45);const col=clear?new THREE.Color(0.25,0.3,0.36):new THREE.Color(pick([0x111118,0x3a1a2a,0x1a2a3a,0x5a1a1a,0x2a2a2a,0xd8c020]));
      this.umb.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.95,4).translate(0,0.47,0),darkMat));
      this.umb.add(new THREE.Mesh(new THREE.ConeGeometry(0.58,0.28,8,1,true).translate(0,1.02,0),clear?new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}):new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide,flatShading:true})));
      }

    this.phone=false;if(this.phone){const p=new THREE.Mesh(new THREE.PlaneGeometry(0.07,0.12),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,1.6,2)}));p.position.set(0.02,1.2*h,0.25);p.rotation.x=-0.9;p.rotation.y=PI;this.g.add(p);}
    this.zone=zone;}
  respawn(){
    if(this.opts.idle||this.opts.lead){return;}
    if(S.crowdK!==undefined&&!this.opts.busy&&Math.random()>S.crowdK){this.road=null;this.pos.set(1e5,0,1e5);this.retry=R(4,9);return;}/* (the hour: fewer out in the small hours, main.js crowdAt; the busy-street walkers stay) */
    const o=IDX.ped&&IDX.ped.pick(dog.pos.x,dog.pos.z,25,95,this.opts.busy?4:0);if(!o){this.pos.set(1e5,0,1e5);this.road=null;this.retry=1;return;}/* (nowhere to stand: look again in a second, not every frame) */
    const r=o.r;this.s=clamp(o.s+R(-4,4),0,r.L);if(!roadRoom(r,this.s,RM)){this.road=null;this.pos.set(1e5,0,1e5);this.retry=0.3;return;}/* (a stretch with no room between the walls: another spot soon) */this.road=r;this.dir=chance(0.5)?1:-1;this.side=chance(0.5)?1:-1;{const k=Math.random();this.speed=k<0.65?R(0.78,1.1):k<0.92?R(1.1,1.35):R(1.35,1.6);}/* mostly an unhurried stroll, a few in a hurry */this.lat=R(0.2,0.8);
    const z=zoneAt(roadAt(r,this.s).x,roadAt(r,this.s).z);if(z!==this.zone&&OUTFIT[z]&&!this.gone)this.build(z);/* (not once the real body has taken over) */this.place(1);if(npcBody(this.pos.x,this.pos.z)){this.road=null;this.pos.set(1e5,0,1e5);this.retry=0.3;}}
  place(k){const r=this.road;const p=roadAt(r,this.s);const off=(r.kind==='ped'||r.kind==='alley')?this.side*(r.w/2-0.8)*this.lat*1.4:this.side*(r.w/2+(r.sw||3)*this.lat+0.3);
    let o2=off+(this.dl||0);if(roadRoom(r,this.s,RM))o2=clamp(o2>RM[1]?RM[1]-(o2-RM[1])*0.6:o2<RM[0]?RM[0]+(RM[0]-o2)*0.6:o2,RM[0],RM[1]);/* (kept inside the street's room: never in the houses, shoulders clear of the walls; who would have walked further out folds further in, so a narrow stretch doesn't line everyone up on one line) */
    const x=p.x-p.tz*o2,z=p.z+p.tx*o2,nx=lerp(this.pos.x,x,k),nz=lerp(this.pos.z,z,k);
    if(k<1&&npcBody(nx,nz)&&!npcBody(this.pos.x,this.pos.z)){/* a step into a wall isn't taken: the sideways part alone (a step aside), or the part along the street (sliding by the wall); else they wait, then turn back */
      const dx=nx-this.pos.x,dz=nz-this.pos.z,ln=-dx*p.tz+dz*p.tx,la=dx*p.tx+dz*p.tz,sx=this.pos.x-p.tz*ln,sz=this.pos.z+p.tx*ln,ax=this.pos.x+p.tx*la,az=this.pos.z+p.tz*la;
      if(!npcBody(sx,sz)){this.pos.x=sx;this.pos.z=sz;}else if(!npcBody(ax,az)){this.pos.x=ax;this.pos.z=az;}else this.stuck=(this.stuck||0)+1;}else{this.pos.x=nx;this.pos.z=nz;this.stuck=0;}this.pos.y=heightAt(this.pos.x,this.pos.z);this.tyaw=Math.atan2(p.tx*this.dir,p.tz*this.dir);}
  update(dt,t){if(!this.opts.idle&&!this.opts.skate&&!Number.isFinite(this.pos.x+this.pos.z+this.yaw+(this.s||0))){this.pos.set(1e5,0,1e5);this.yaw=0;this.s=0;this.cur=0;this.road=null;this.retry=0.5;this.lookT=0;}/* (2026-12-01: a walker gone NaN, after a teleport, is sent off to come back fresh, never left talking from nowhere) */
    this._u(dt,t);if(!this.g.visible){if(this.bd.slot>=0)this.bd.hide();if(this.dogB)this.dogB.hide();}}
  _u(dt,t){
    const dd=distDog(this.pos.x,this.pos.z);
    if(this.opts.skate){this.g.visible=dd<140;if(!this.g.visible)return;
      if(!this.tgt||Math.hypot(this.tgt[0]-this.pos.x,this.tgt[1]-this.pos.z)<3){for(let k=0;k<12;k++){const c=ICE.cells[Math.floor(Math.random()*ICE.cells.length)];const d=Math.hypot(c[0]-this.pos.x,c[1]-this.pos.z);if(d<12||d>70)continue;let ok=true;for(let f=0.1;f<1;f+=0.1)if(!ICE.on(this.pos.x+(c[0]-this.pos.x)*f,this.pos.z+(c[1]-this.pos.z)*f)){ok=false;break;}if(ok){this.tgt=c;break;}}if(!this.tgt)this.tgt=ICE.cells[0];}
      const ta=Math.atan2(this.tgt[0]-this.pos.x,this.tgt[1]-this.pos.z);this.yaw+=angDiff(this.yaw,ta)*Math.min(1,dt*1.6);const nx=this.pos.x+Math.sin(this.yaw)*this.speed*dt,nz=this.pos.z+Math.cos(this.yaw)*this.speed*dt;
      if(ICE.on(nx,nz)){this.pos.x=nx;this.pos.z=nz;}else this.tgt=null;this.pos.y=ICE.y;
      this.ph+=dt*this.speed*1.4;const st=Math.sin(this.ph);this.legs[0].rotation.x=Math.max(0,st)*0.5;this.legs[1].rotation.x=Math.max(0,-st)*0.5;this.legs[0].rotation.z=-0.12-Math.max(0,st)*0.25;this.legs[1].rotation.z=0.12+Math.max(0,-st)*0.25;
      this.body.rotation.x=0.18;this.body.rotation.z=st*0.1;this.body.position.y=-0.05+Math.abs(st)*0.02;
    }else if(this.opts.idle){this.g.visible=dd<70;if(!this.g.visible)return;if(dd<6)this.yaw+=angDiff(this.yaw,Math.atan2(dog.pos.x-this.pos.x,dog.pos.z-this.pos.z))*Math.min(1,dt*2);else if(this.opts.face!==undefined)this.yaw=this.opts.face;
      this.body.position.y=(this.opts.dance?Math.abs(Math.sin(t*4+this.ph))*0.06:Math.sin(t*1.5+this.ph)*0.005);this.body.rotation.z=this.opts.dance?Math.sin(t*2+this.ph)*0.08:0;
      if(this.opts.drum){this.body.rotation.x=Math.abs(Math.sin(t*6+this.ph))*0.15;}
      if(this.opts.anim)this.opts.anim(this,dt,t,dd);/* performers, strollers */
    }else{
      const L=this.opts.lead;if(L){/* walking with someone: the same street, side by side, the same pace; when they stop, so do they */
        if(!L.road||!L.g.visible){this.road=null;this.g.visible=false;return;}if(this.road!==L.road){this.road=L.road;this.s=L.s;this.pos.copy(L.pos);this.lp.copy(L.pos);}this.dir=L.dir;this.side=L.side;this.lat=L.lat;this.dl=-0.62*L.side;this.speed=L.speed;this.s=L.s-L.dir*0.15;this.lookT=Math.max(this.lookT||0,L.lookT||0);}
      if(!this.road||dd>110){this.g.visible=false;if(!this.road&&(this.retry=(this.retry||0)-dt)>0)return;this.respawn();return;}
      this.lookT=Math.max(0,(this.lookT||0)-dt);if(this.talker===undefined)this.talker=Math.random()<0.2;/* only 1 in 5 people stop to talk */
      /* nonchalant: now and then a pause (a look round, the phone), a glance aside on the move; the pace eases off and back on, a turn takes its time */
      if(L){this.stopT=L.stopT;this.glT=Math.max(this.glT||0,L.glT||0);}else{this.nextStop=(this.nextStop??R(6,40))-dt;if(this.nextStop<0){this.nextStop=R(18,60);this.stopT=R(1.5,4.5);}this.stopT=Math.max(0,(this.stopT||0)-dt);}
      this.nextGl=(this.nextGl??R(3,20))-dt;if(this.nextGl<0){this.nextGl=R(8,30);this.glT=R(0.9,2.2);}this.glT=Math.max(0,(this.glT||0)-dt);
      const want=(this.lookT>0||this.stopT>0?0:this.speed)*(dd<1.6?0.5:1);this.cur=damp(this.cur??want,want,want<(this.cur??0)?2.6:1.2,dt);if(L)this.cur=L.cur;
      const sp=this.cur*Math.max(0,Math.cos(Math.min(PI/2,Math.abs(angDiff(this.yaw,this.tyaw??this.yaw)))));/* (turned round: they face the way first, then go) */
      const s0=this.s;this.s+=sp*this.dir*dt;if(this.s<0||this.s>this.road.L){this.dir*=-1;this.s=clamp(this.s,0,this.road.L);if(!L)this.stopT=Math.max(this.stopT||0,R(0.8,2));}
      else if(!L&&(!roadRoom(this.road,this.s,RM)||this.stuck>20)){this.s=s0;this.dir*=-1;this.stuck=0;this.stopT=Math.max(this.stopT||0,R(0.8,2));}/* (no way on between the walls: they turn back) */
      this.place(Math.min(1,dt*6));this.loveT=Math.max(0,(this.loveT||0)-dt);
      if(dd<0.95&&this.loveT<=0&&(dog.speed>0.6||dd<0.7)){this.loveT=4;/* a bump: a little puff of hearts and a soft, bubbly thup */
        for(let k=0,n=12+Math.floor(Math.random()*4);k<n;k++)spawn({type:'heart',x:this.pos.x+(Math.random()-0.5)*0.35,y:this.pos.y+1.45+Math.random()*0.25,z:this.pos.z+(Math.random()-0.5)*0.35,vx:(Math.random()-0.5)*0.25,vy:0.35+Math.random()*0.35,vz:(Math.random()-0.5)*0.25,life:2.2+Math.random()*1.0,t:0,s:0.14+Math.random()*0.1,ph:Math.random()*6,d:k*0.05});
        /* (no sound for bumping into people: the user didn't like it; the hearts stay) */dog.happyT=Math.max(dog.happyT||0,1.6);if(this.talker||Math.random()<0.7||(window.__mikoDev&&window.__mikoDev.talk)){this.bmp=((this.bmp||0)+1+Math.floor(Math.random()*3))%BUMPW.length;sayP(this,S.plainTalk?(Math.random()<0.55?BUMPW[this.bmp]:lineAt(this.pos.x,this.pos.z)):townTalk({x:this.pos.x,z:this.pos.z,bump:1})||poem(this,{bump:1,x:this.pos.x,z:this.pos.z}));}this.sayT=R(18,28);}/* (2026-12-01, the owner: "make people bump into you and talk to you again": most say something now, not only the one in five who stop to talk; they turn to her while they do: lookT) */
      if(dd<1.2&&dd>1e-3){const ax=this.pos.x-dog.pos.x,az=this.pos.z-dog.pos.z,qx=this.pos.x+ax/dd*(1.2-dd)*0.012,qz=this.pos.z+az/dd*(1.2-dd)*0.012;if(!npcBody(qx,qz)){this.pos.x=qx;this.pos.z=qz;}}/* (the smallest step aside for Miko, not into a wall: they're the heavy ones, updateDog) */
      {const da=angDiff(this.yaw,this.lookT>0?Math.atan2(dog.pos.x-this.pos.x,dog.pos.z-this.pos.z):this.tyaw);this.yaw+=clamp(da*Math.min(1,dt*2.6),-dt*2.2,dt*2.2);}/* they look at Miko while they talk; turns are gentle */this.ph+=dt*sp*5.2;this.legs[0].rotation.x=Math.sin(this.ph)*0.45;this.legs[1].rotation.x=-Math.sin(this.ph)*0.45;this.body.position.y=Math.abs(Math.cos(this.ph))*0.025;
      this.g.visible=dd<80;
    }
    if(this.umb)this.umb.rotation.z=Math.sin(t*1.3+this.ph)*0.05-0.08;
    this.g.position.copy(this.pos);this.g.rotation.y=this.yaw;if(!this.bd.ready&&Math.hypot(this.pos.x-camera.position.x,this.pos.z-camera.position.z)<1.3)this.g.visible=false;/* (only the old 3D stand-in steps out of a close camera: 2026-12-01, the owner: "if i hit x or simply walk to people they disapear". The camera comes within 1.3 m of whoever Miko walks up to or talks with (it pulls in, it swings round to frame them); the drawn body now stays, and only steps out with the camera truly inside it: realize) */
    this.sayT-=dt;if(dd<3.2&&this.sayT<0){this.sayT=R(16,26);if((this.talker||(window.__mikoDev&&window.__mikoDev.talk))&&!talk.length&&Math.random()<0.6)sayP(this,townTalk({x:this.pos.x,z:this.pos.z,sea:LIFE.sea?LIFE.sea():'',old:()=>Math.random()<0.5?poem(this,{x:this.pos.x,z:this.pos.z}):factLine(this.pos.x,this.pos.z,Math.random()<0.25)})/* (2026-12-28, js/talk: never the same thing twice) */||Math.random()<0.4&&factLine(this.pos.x,this.pos.z,Math.random()<0.25)||(S.plainTalk?lineAt(this.pos.x,this.pos.z):poem(this,{x:this.pos.x,z:this.pos.z})));}/* (2026-12-27: some tell what a guide would say of the place) */
    if(this.cam&&Math.random()<dt*0.08&&dd<30){spawn({type:'flash',x:this.pos.x,y:this.pos.y+1.3,z:this.pos.z,life:0.12,t:0});audioQ.push(['shutter',this.pos.x,this.pos.z]);}
    if(this.g.visible&&dd<45)shadowAt(this.pos.x,this.pos.y,this.pos.z,this.umb?0.9:0.55,this.umb?0.9:0.45,this.yaw);
    this.realize(dt,t,dd);
  }
  /* a dog on a leash (the Shiba): trots a little ahead and to the side, stops and sniffs when its person stops; the leash sags between */
  walkDog(dt,t,on){const b=this.bd;if(!this.dogB){const r=seeded(++PSEED*41+9),c=[[0xc0743a,0xf0e6d8],[0xc0743a,0xf0e6d8],[0x2a2420,0xc89a6a],[0xe0d2b8,0xf4eee4],[0x8a5a34,0xe8dccb]][Math.floor(r()*5)];
      this.dogB=new Body(r,{kit:'shiba',scarf:false,s:0.9+r()*0.25,look:{a:[0,0,c[0]],b:[c[1],0,0]}});b.prop='leash';this.dp=new V3().copy(this.pos);this.dy=this.yaw;}
    const D=this.dogB;if(!on||!D.ready){D.hide();b.leash=null;return;}const fx=Math.sin(this.yaw),fz=Math.cos(this.yaw),sd=this.side||1,ox=this.dp.x,oz=this.dp.z;
    const tx=this.pos.x+fx*1.3+fz*0.45*sd,tz=this.pos.z+fz*1.3-fx*0.45*sd;if(Math.hypot(tx-ox,tz-oz)>6)this.dp.set(tx,0,tz);else{this.dp.x=damp(ox,tx,3,dt);this.dp.z=damp(oz,tz,3,dt);}
    const mv=Math.hypot(this.dp.x-ox,this.dp.z-oz)/Math.max(dt,1e-3);if(mv>0.15)this.dy+=angDiff(this.dy,Math.atan2(this.dp.x-ox,this.dp.z-oz))*Math.min(1,dt*6);
    const K=PEOPLE.kits.shiba;if(mv>0.15)D.play('walk',dt,mv/(K.stride||1.3));else D.play(Math.sin(t*0.4+this.ph)>0?'sniff':'idle',dt);
    const dy=heightAt(this.dp.x,this.dp.z);if(D.show(this.dp.x,dy,this.dp.z,this.dy,Math.hypot(this.dp.x-camera.position.x,this.dp.z-camera.position.z)))b.leash=D;else b.leash=null;
    shadowAt(this.dp.x,dy,this.dp.z,0.3,0.7,this.dy);}
  /* the real body: walk at the speed they really move (the clip's stride matched, no sliding), or stand, clap, wave at Miko */
  realize(dt,t,dd){const b=this.bd,o=this.opts,cp=camera.position;let on=!o.keep&&b.ready&&this.g.visible&&!(Math.hypot(cp.x-this.pos.x,cp.z-this.pos.z)<0.5&&cp.y>this.pos.y-0.2&&cp.y<this.pos.y+1.95);/* (never the camera inside someone: they step out of the picture) */
    if(on){const mv=Math.hypot(this.pos.x-this.lp.x,this.pos.z-this.lp.z)/Math.max(dt,1e-3),st=PEOPLE.kits[b.kit].stride||1.4;let pitch=0,roll=0;
      if(o.skate){b.play('idle',dt,0.5);pitch=0.16;roll=Math.sin(this.ph)*0.1;}
      else if(o.still)b.play('idle',0);
      else if(mv>0.15&&mv<6)b.play(this.glT>0&&!b.propNow()?'walkLook':b.v('walk'),dt,mv/st);/* (a glance aside now and then) */
      else if(this.lookT>0&&dd<4)b.play(this.lookT>2.6?'wave':'idle',dt,1,this.lookT>2.6&&b.c!=='wave');
      else if(o.dance)b.play(Math.floor(t/7.3+this.ph)%3?'clap':'up',dt);
      else if(o.drum)b.play('clap',dt,1.4);
      else b.play(o.clip||(this.stopT>0&&!b.propNow()?'look':b.v('idle')),dt,o.rate||1);/* (a pause: a look round) */
      if(this.bk>0){this.bk=Math.max(0,this.bk-dt*1.8);const w=Math.sin((1-this.bk)*PI*3)*this.bk*0.06,fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);pitch+=w*(this.bx*fx+this.bz*fz);roll+=w*(this.bx*fz-this.bz*fx);}/* bumped: a sway, and they're steady again */
      on=b.show(this.pos.x,this.pos.y+(o.dy||0),this.pos.z,this.yaw,Math.hypot(this.pos.x-camera.position.x,this.pos.y-camera.position.y,this.pos.z-camera.position.z),pitch,roll);}
    else b.hide();
    if(o.leash)this.walkDog(dt,t,on);
    this.lp.copy(this.pos);
    if(on!==this.real&&!this.gone){this.real=on;/* the old drawn figure only stands in until the real ones are baked */this.body.visible=!on;for(const l of this.legs)l.visible=!on;if(this.umb)this.umb.visible=!on;
      if(on){this.gone=true;this.body.geometry.dispose();this.body.geometry=new THREE.BufferGeometry();for(const l of this.legs)l.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.geometry=new THREE.BufferGeometry();}});}}}/* (then it goes for good: each was a megabyte of its own geometry) */
}

// ------------------------------------------------------------ Miko's glasses: one universal frame shape (rounded-square lenses,
// keyhole bridge, slim temples back to the ears); each pair's frame colour, finish and lens pattern come from its filter
const _glassCache=new Map();
function roundRect(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
export function setGlasses(spec){const g=D&&D.glasses;if(!g)return;while(g.children.length)g.remove(g.children[0]);if(!spec||!spec.frame){g.visible=false;return;}g.visible=true;g.userData.pop=1;
  const W=0.023,H=0.018,R=0.0055,T=0.0034,dx=0.0165;
  const fm=new THREE.MeshLambertMaterial({color:spec.frame,emissive:new THREE.Color(spec.frame).multiplyScalar(spec.glow?0.6:0.12)});
  const lensTex=spec.tex?new THREE.CanvasTexture(spec.tex):null;if(lensTex)lensTex.colorSpace=THREE.SRGBColorSpace;
  const lm=new THREE.MeshBasicMaterial({map:lensTex,color:new THREE.Color(1,1,1).multiplyScalar(spec.lensK||1),transparent:true,opacity:spec.opacity??0.85,side:THREE.DoubleSide,depthWrite:false});
  const ringShape=roundRect(W+T*2,H+T*2,R+T);ringShape.holes.push(roundRect(W,H,R));const ringGeo=new THREE.ExtrudeGeometry(ringShape,{depth:0.0025,bevelEnabled:false,curveSegments:6});
  const lensGeo=new THREE.ShapeGeometry(roundRect(W,H,R),6);{const uv=lensGeo.attributes.uv,pa=lensGeo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pa.getX(i)/W+0.5,pa.getY(i)/H+0.5);}
  for(const sd of [-1,1]){const ring=new THREE.Mesh(ringGeo,fm);ring.position.set(sd*dx,0,0);g.add(ring);const lens=new THREE.Mesh(lensGeo,lm);lens.position.set(sd*dx,0,0.0012);if(sd<0)lens.scale.x=-1;g.add(lens);
    const temple=new THREE.Mesh(new THREE.BoxGeometry(0.0022,0.0028,0.07),fm);temple.position.set(sd*(dx+W/2+T),0.002,-0.034);temple.rotation.y=sd*0.18;g.add(temple);}
  const bridge=new THREE.Mesh(new THREE.TorusGeometry(0.0042,0.0013,5,10,PI),fm);bridge.position.set(0,0.004,0.001);g.add(bridge);
  if(spec.glow){const gl=new THREE.Mesh(new THREE.TorusGeometry(0.0145,0.0008,4,20),new THREE.MeshBasicMaterial({color:new THREE.Color(spec.frame).multiplyScalar(2.2)}));for(const sd of [-1,1]){const c=gl.clone();c.position.set(sd*dx,0,0.003);c.scale.set(1.0,0.82,1);g.add(c);}}
  g.traverse(o=>o.userData.noFig=true);}
export const people=[];

// ============================================================ drones
class Drone{
  constructor(){this.g=new THREE.Group();scene.add(this.g);const m=new THREE.MeshLambertMaterial({color:0x2a2c34,flatShading:true});
    part(this.g,new THREE.BoxGeometry(0.4,0.12,0.4),m,[0,0,0]);for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){part(this.g,new THREE.CylinderGeometry(0.16,0.16,0.01,10),new THREE.MeshBasicMaterial({color:0x8a8aa0,transparent:true,opacity:0.3,depthWrite:false}),[x*0.3,0.06,z*0.3]);}
    this.red=part(this.g,SPH0,new THREE.MeshBasicMaterial({color:new THREE.Color(3,0.2,0.2)}),[0.22,-0.03,0],[0.03,0.03,0.03]);
    this.coneMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0.05,0.2,0.25),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});this.cone=new THREE.Mesh(new THREE.ConeGeometry(1.6,1,16,1,true).translate(0,-0.5,0),this.coneMat);this.g.add(this.cone);
    this.pos=new V3(dog.pos.x+R(-40,40),R(14,22),dog.pos.z+R(-40,40));this.tgt=this.pos.clone();this.mode='patrol';this.scanT=0;this.cool=R(40,90);}
  update(dt,t,onScan){
    this.cool-=dt;const dd=distDog(this.pos.x,this.pos.z);
    if(this.mode==='patrol'){if(this.pos.distanceTo(this.tgt)<2||dd>120){this.tgt.set(dog.pos.x+R(-60,60),R(14,24),dog.pos.z+R(-60,60));if(dd>120)this.pos.set(dog.pos.x+R(-60,60),20,dog.pos.z+R(-60,60));}
      this.pos.x=damp(this.pos.x,this.tgt.x,0.5,dt);this.pos.z=damp(this.pos.z,this.tgt.z,0.5,dt);this.pos.y=damp(this.pos.y,this.tgt.y+terrainRaw(this.pos.x,this.pos.z),0.8,dt);
      const zn=zoneAt(dog.pos.x,dog.pos.z);if((events.bark&&dd<30&&this.cool<0)||(dd<12&&this.cool<0&&zn==='down')){this.mode='scan';this.scanT=6;this.cool=60;onScan();}}
    else{this.pos.x=damp(this.pos.x,dog.pos.x,2.5,dt);this.pos.z=damp(this.pos.z,dog.pos.z,2.5,dt);this.pos.y=damp(this.pos.y,dog.pos.y+4.2,1.5,dt);this.scanT-=dt;if(this.scanT<0){this.mode='patrol';this.tgt.set(dog.pos.x+R(-60,60),20,dog.pos.z+R(-60,60));}}
    const scan=this.mode==='scan';this.g.position.set(this.pos.x,this.pos.y+Math.sin(t*2)*0.08,this.pos.z);this.g.rotation.y+=dt*(scan?2:0.3);
    this.red.visible=(t*1.2)%1<0.1;const gh=heightAt(this.pos.x,this.pos.z);this.cone.scale.set(1,Math.max(1,this.pos.y-gh),1);this.coneMat.color.setRGB(scan?0.07:0.012,scan?0.02:0.04,scan?0.06:0.05);
  }
}
export const drones=[];

// ============================================================ traffic
const CAR_N=110;const carMesh=new THREE.InstancedMesh(carGeo(),new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}),CAR_N);carMesh.userData.car=1;carMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);carMesh.frustumCulled=false;scene.add(carMesh);
// real models: one instanced mesh per car type, each car drawn in its own type's mesh
let CARM=null;const CARS_READY=loadCarModels().catch(()=>null);
let CART=null;CARS_READY.then(T=>{CART=T;});
// built on first use, and only where there is traffic (a map without car lanes draws no moving cars at all)
function buildCarMeshes(T){_m4.makeScale(0,0,0);const n=T.map(()=>0);cars.forEach(c=>{c.type=pickType(T,'wt');c.slot=n[c.type]++;c.taxi=T[c.type].name==='taxi';});
  CARM=T.map((t,k)=>{if(!n[k])return null;const im=new THREE.InstancedMesh(t.geo,t.mat,n[k]);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;im.userData.car=1;/* (2026-12-13, the owner: no cars in a dream, dream.js) */for(let i=0;i<n[k];i++)im.setMatrixAt(i,_m4);scene.add(im);return {...t,im};});carMesh.visible=false;}
// each car type draws only its own cars (slot = the car's index within its type)
function carSet(i,c,m){if(CARM)CARM[c.type].im.setMatrixAt(c.slot,m);else carMesh.setMatrixAt(i,m);}
const cars=[];const CARCOL=[0x1a1a1f,0x3a3c44,0x6a6e76,0xd8dce4,0x5a1a1a,0x1a2a4a,0xe8c020,0xe8c020,0xd8202a,0x2a4a3a,0xf0f0f0];
for(let i=0;i<CAR_N;i++){const c={road:null,s:0,dir:1,spd:0,max:R(9,14),col:pick(CARCOL),honkT:0,x:1e5,y:0,z:1e5,ry:0};cars.push(c);carMesh.setColorAt(i,new THREE.Color(c.col));}
/* a street closed to cars while a crowd stands in it (events.js, the Beatles' roof): {x, z, r, on}; none start inside, the rest stop short of it */
export const CARZONE=[];const inZone=(x,z,m=0)=>CARZONE.some(q=>q.on&&Math.hypot(x-q.x,z-q.z)<q.r+m);
function respawnCar(c){const o=IDX.car&&IDX.car.pick(dog.pos.x,dog.pos.z,30,170);if(!o){c.road=null;return;}{const p=roadAt(o.r,o.s);if(inZone(p.x,p.z,12)){c.road=null;return;}}c.road=o.r;c.s=o.s;c.dir=chance(0.5)?1:-1;c.spd=c.max*0.7;const hw=o.r.kind==='hwy'||o.r.kind==='trench';c.max=hw?R(20,28):R(9,14);c.lane=o.r.w>=20?chance(0.5)?0.3:0.75:0.45;}
export function updateCars(dt,t){
  if(!CAR_ROADS.length){if(!updateCars.hid){carMesh.visible=false;updateCars.hid=true;}return;}
  if(CART&&!CARM)buildCarMeshes(CART);
  for(let i=0;i<CAR_N;i++){const c=cars[i];
    if(!c.road||distDog(c.x,c.z)>200){respawnCar(c);if(!c.road){_m4.makeScale(0,0,0);carSet(i,c,_m4);continue;}}
    const r=c.road;const p=roadAt(r,c.s);const tx=p.tx*c.dir,tz=p.tz*c.dir;const off=(r.w/2)*c.lane;const x=p.x+(-tz)*(-off)*1+0,z=p.z+tx*(-off);
    // right-hand traffic: right side of travel direction = (-tz, tx) rotated... offset to the right
    const rx=-tz,rz=tx;const X=p.x-rx*off,Z=p.z-rz*off;
    let want=c.max;const ddx=dog.pos.x-X,ddz=dog.pos.z-Z;const ahead=ddx*tx+ddz*tz,lat=Math.abs(ddx*rx+ddz*rz);if(ahead>0&&ahead<9&&lat<1.6&&Math.abs(dog.pos.y-c.y)<2){want=0;if(c.honkT<=0&&ahead<6){c.honkT=R(3,6);audioQ.push(['horn',X,Z]);}}
    if(CARZONE.length&&inZone(X,Z,45)){if(inZone(X,Z)){respawnCar(c);continue;}for(let k=2;k<=34;k+=4){const s2=c.s+c.dir*k;if(s2<0||s2>r.L)break;const p2=roadAt(r,s2);if(inZone(p2.x,p2.z)){want=Math.min(want,Math.max(0,(k-6)*0.9));break;}}}/* (a closed street ahead: stop short of the crowd) */
    for(const q of XSTOP){if(!q.down)continue;const ax=q.x-X,az=q.z-Z,ah=ax*tx+az*tz;if(ah>q.d+1&&ah<q.d+32&&Math.abs(ax*rx+az*rz)<q.w/2+2.5){want=Math.min(want,Math.max(0,(ah-q.d-3.4)*0.9));}}/* a level crossing's arms down: stop short of them (xing.js) */
    // traffic lights (simple global cycle)
    c.honkT-=dt;c.spd=damp(c.spd,want,want<c.spd?3:1,dt);c.s+=c.spd*c.dir*dt;if(c.s<0||c.s>r.L){respawnCar(c);continue;}
    const y=r.kind==='trench'?-7.2:heightAt(X,Z)>-1?Math.max(0,heightAt(X,Z)):0;
    c.x=X;c.z=Z;c.y=y;c.ry=Math.atan2(tx,tz);
    _m4.compose(_v1.set(X,y,Z),_q.setFromAxisAngle(_v2.set(0,1,0),c.ry),_v3.set(1,1,1));carSet(i,c,_m4);
    const d=distDog(X,Z);if(d<160){const hx=X+tx*2.2,hz=Z+tz*2.2,bx=X-tx*2.2,bz=Z-tz*2.2;for(const s of [-0.6,0.6]){fx.push(hx+rx*s,y+0.6,hz+rz*s,0.5,1,0.95,0.8,0.9);fx.push(bx+rx*s,y+0.62,bz+rz*s,0.35,1,0.1,0.1,0.8);}if(CARM?c.taxi:c.col===0xe8c020)fx.push(X,y+(CARM?2.25:1.55),Z,0.3,1,0.9,0.4,0.9);}
    if(d<25)shadowAt(X,y,Z,2.2,4.6,c.ry);
  }
  carMesh.instanceMatrix.needsUpdate=true;if(CARM)for(const t of CARM)if(t)t.im.instanceMatrix.needsUpdate=true;
}

// ============================================================ calèches (horse carriages): js/caleche.js
export {caleches};

// ============================================================ planes (landing next to the airport)
function planeModel(){const g=new THREE.Group();const w=new THREE.MeshLambertMaterial({color:0xe8eaf0,flatShading:true}),bl=new THREE.MeshLambertMaterial({color:0x1d3f8a,flatShading:true});
  part(g,new THREE.CylinderGeometry(2,2,34,10).rotateX(PI/2),w,[0,0,0]);part(g,new THREE.ConeGeometry(2,5,10).rotateX(PI/2),w,[0,0,19.5]);part(g,new THREE.ConeGeometry(2,7,10).rotateX(-PI/2),w,[0,0.6,-20.5]);
  part(g,BOX,w,[0,-0.6,1],[34,0.4,6]);part(g,BOX,bl,[0,3.4,-19],[0.4,7,4]);part(g,BOX,w,[0,1,-19.5],[12,0.3,3]);for(const s of [-1,1])part(g,new THREE.CylinderGeometry(0.9,0.9,4,8).rotateX(PI/2),bl,[s*7,-1.6,2.5],[1,1,1]);
  part(g,BOX,bl,[0,0.3,0],[4.05,0.5,30]);
  const L=(c,p)=>{const m=part(g,SPH0,new THREE.MeshBasicMaterial({color:c}),p,[0.3,0.3,0.3]);return m;};const nl=[L(new THREE.Color(3,0.2,0.2),[-17,-0.5,1]),L(new THREE.Color(0.2,3,0.4),[17,-0.5,1])];const strobe=L(new THREE.Color(4,4,4),[0,7,-21]);const land=L(new THREE.Color(4,3.8,3),[0,-1.5,17]);
  for(let k=0;k<14;k++){const s=k%2?1:-1;part(g,BOX,new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.4,1)}),[s*2.02,0.6,-12+k*1.8],[0.02,0.3,0.6]);}
  g.userData={strobe,land};scene.add(g);return g;}
class Plane{
  constructor(offset){this.g=planeModel();this.t=offset;this.roarT=0;}
  update(dt,t){this.t+=dt;const T=70,k=this.t%T;const g=this.g;const rx=-1210;let x=rx,y,z,pitch=0;
    if(k<30){const u=k/30;z=lerp(-2400,-780,u);y=lerp(220,1.6,smooth(0,1,u)*0.3+u*0.7);pitch=-0.06;}
    else if(k<44){const u=(k-30)/14;z=lerp(-780,100,1-(1-u)*(1-u));y=1.6;pitch=0;}
    else if(k<52){y=1.6;z=100;g.rotation.y=PI;}
    else{const u=(k-52)/18;z=lerp(100,-1400,u*u);y=u<0.35?1.6:1.6+(u-0.35)*420;pitch=u<0.35?0:0.2;}
    const heading=k<44?0:PI;g.position.set(x,y+2.2,z);g.rotation.set(heading===0?pitch:-pitch,heading,0);
    g.userData.strobe.visible=(t*1.3)%1<0.08;g.userData.land.visible=k<44||k>52;
    if(y<400){const d=Math.hypot(x-dog.pos.x,z-dog.pos.z,y-dog.pos.y);if(d<800){fx.push(x,y+0.5,z+(heading===0?18:-18),6,1,0.95,0.85,0.8);}this.roarT-=dt;if(d<500&&this.roarT<0){this.roarT=2.2;audioQ.push(['jet',x,z,d]);}}}
}
export const planes=[];

// ============================================================ ferry (navette) crossing the river
class Ferry{
  constructor(){this.g=new THREE.Group();scene.add(this.g);const K=shuttleKit();this.g.add(new THREE.Mesh(K.body,new THREE.MeshLambertMaterial({vertexColors:true})));this.g.add(new THREE.Mesh(K.glow,new THREE.MeshBasicMaterial({vertexColors:true})));this.t=0;}
  update(dt,t){this.t+=dt;const P=FERRY_PATH;if(!P.length)return;let L=0;const seg=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);seg.push([a,b,l]);L+=l;}
    let d=(this.t*6)%L;let x=P[0][0],z=P[0][1],dx=1,dz=0;for(const [a,b,l] of seg){if(d<=l){const u=d/l;x=lerp(a[0],b[0],u);z=lerp(a[1],b[1],u);dx=(b[0]-a[0])/l;dz=(b[1]-a[1])/l;break;}d-=l;}
    this.g.position.set(x,WATER_Y+Math.sin(t*1.3)*0.08,z);const ty=Math.atan2(dx,dz);this.g.rotation.y+=angDiff(this.g.rotation.y,ty)*Math.min(1,dt*0.8);this.g.rotation.z=Math.sin(t*0.9)*0.02;
    if(distDog(x,z)<600){for(let i=0;i<3;i++)fx.push(x+R(-2,2),WATER_Y+0.05,z+R(-6,6),2.5,1,0.8,0.5,0.25);}}
}
export let ferry=null;

// ============================================================ jazz band + drummers
export const band=[];
/* the band: real players (performers.js) with their instruments, the drummer at a full kit, the pianist at an upright */
function makeMusicians(){const st=ANIM.stage;if(!st)return;const P=[],y=st.y,yaw=PI,fx=Math.sin(yaw),fz=Math.cos(yaw);
  [['sax','man'],['ubass','man'],['drum','man'],['piano','woman'],['trumpet','man']].forEach(([k,kit],i)=>{const x=st.cx-9+i*4.5,z=st.cz-1;let py=y;
    if(k==='drum'){drumParts(P,x+fx*0.62,y,z+fz*0.62,yaw+PI);py=y+0.52;}else if(k==='piano'){pianoParts(P,x+fx*0.75,y,z+fz*0.75,yaw+PI);py=y+0.49;}
    new Performer({x,y:py,z,gy:y,yaw,clip:k,inst:k==='piano'?null:k,kit,look:{top:[0x1a1a22,0x2a2a34,0xe8e0d0,0x6a1a24,0x1a1a22][i],layer:0xf0ece2,bottoms:0x1a1a1e},sway:k==='drum'?0.3:0.8,far:90});
    band.push({body:new THREE.Object3D(),kind:k==='drum'?'drums':k,ph:i});});/* (main.js still nods the old figures' bodies: these stand-ins take it) */
  gearMesh(P);
  for(let i=0;i<22;i++){const p=new Person({idle:true,zone:'down',face:PI,dance:true});p.pos.set(st.cx+R(-13,13),0,st.cz+R(10,34));p.pos.y=heightAt(p.pos.x,p.pos.z);people.push(p);}
  const tt=ANIM.tamtams;if(tt){const P=[];for(let i=0;i<9;i++){const a=i*TAU/9,x=tt.x+Math.cos(a)*9,z=tt.z+14+Math.sin(a)*5,gy=heightAt(x,z);stoolParts(P,x,gy,z,0.42,0.19,0x5a3a22);
    new Performer({x,y:gy+0.42,z,gy,yaw:Math.atan2(tt.x-x,tt.z+14-z),clip:'djembe',inst:'djembe',rate:0.8+i%3*0.15,sway:0.6});}gearMesh(P);}/* the tam-tams: a ring of djembes */
}

// ============================================================ lost lights (collectibles)
export const orbs=[];
const ORB_DEFS=[['Croix du mont Royal',-356,-514],['Belvédère Kondiaronk',-440,-366],['Oratoire Saint-Joseph',-790,-262],['Orange Julep',-825,-48],['Piste de l\'aéroport',-1125,-200],
  ['Habitat 67',-255,718],['Biosphère',330,812],['Silo n° 5',-372,612],['Farine Five Roses',-515,590],['Écluses du canal',-322,496],['Marché Atwater',-700,472],
  ['La Grande Roue',145,615],['Tour de l\'Horloge',325,730],['Paquebot',240,700],['Basilique Notre-Dame',-55,438],['Place Jacques-Cartier',150,470],
  ['L\'Anneau',-300,138],['Centre Bell',-559,232],['Victoria sur le Parc',-186,334],['Place des Festivals',-34,80],['Quartier chinois',0,280],['Le Village',480,120],
  ['Ruelle verte du Plateau',60,-330],['Tam-tams',-170,-310],['Stade olympique',850,-470],['Pont Jacques-Cartier',600,296]];
export function placeOrbs(){
  if(false)for(const [name,x0,z0] of (WORLD_ORBS.length?WORLD_ORBS:ORB_DEFS)){let x=x0,z=z0;for(let r=0;r<40;r+=0.7){const a=r*2.4;x=x0+Math.cos(a)*r;z=z0+Math.sin(a)*r;if(isOpenNPC(x,z)&&!solidAt(x,z,heightAt(x,z)+0.3,0.3))break;}
    const y=groundAt(x,z,heightAt(x,z)+2,0.1)+0.5;orbs.push({name,x,y,z,got:false,t:0,ph:Math.random()*TAU});}
  try{const got=JSON.parse(localStorage.getItem('miko.orbs')||'[]');for(const o of orbs)if(got.includes(o.name)){o.got=true;o.t=9;}}catch(e){}
}
export function saveOrbs(){try{localStorage.setItem('miko.orbs',JSON.stringify(orbs.filter(o=>o.got).map(o=>o.name)));}catch(e){}}

// ============================================================ hologram beluga over the river (Neva touch)
function holoMat(col,amp){return new THREE.ShaderMaterial({uniforms:{uTime,uCol:{value:new THREE.Color(col)},amp:{value:amp}},wireframe:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`uniform float uTime,amp;varying float vY;void main(){vec3 p=position;float w=sin(p.z*0.5/amp-uTime*1.6)*amp*0.35*smoothstep(0.5*amp,-3.0*amp,p.z);p.x+=w;p.y+=sin(p.z*0.3/amp-uTime*1.1)*amp*0.08;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
  fragmentShader:`uniform vec3 uCol;uniform float uTime;varying float vY;void main(){float s=0.55+0.45*step(0.5,fract(vY*3.0-uTime*0.8));gl_FragColor=vec4(uCol*s*(0.8+0.2*sin(uTime*13.0)),1.0);}`});}
function belugaGeo(L){const pts=[];for(let i=0;i<=14;i++){const t=i/14;let r=Math.sin(Math.pow(t,0.6)*PI)*0.2*L*(1-t*0.5);if(t>0.85)r*=1+(t-0.85)*3;pts.push(new THREE.Vector2(Math.max(r,0.001),(t-0.5)*L));}
  const body=new THREE.LatheGeometry(pts,12).rotateX(PI/2);const tail=new THREE.BufferGeometry();tail.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,-0.46*L,0.3*L,0,-0.62*L,0,0,-0.55*L,0,0,-0.46*L,-0.3*L,0,-0.62*L,0,0,-0.55*L]),3));
  const fin=new THREE.BufferGeometry();fin.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0.14*L,-0.04*L,0.18*L,0.36*L,-0.1*L,0.05*L,0.14*L,-0.04*L,0.08*L,-0.14*L,-0.04*L,0.18*L,-0.36*L,-0.1*L,0.05*L,-0.14*L,-0.04*L,0.08*L]),3));
  const gs=[body,tail,fin].map(g=>{const n=g.index?g.toNonIndexed():g;for(const k of Object.keys(n.attributes))if(k!=='position')n.deleteAttribute(k);return n;});
  const out=new THREE.BufferGeometry();let total=0;gs.forEach(g=>total+=g.attributes.position.count);const arr=new Float32Array(total*3);let o=0;gs.forEach(g=>{arr.set(g.attributes.position.array,o);o+=g.attributes.position.array.length;});out.setAttribute('position',new THREE.BufferAttribute(arr,3));return out;}
export const belugas=[];
function makeBelugas(){for(let i=0;i<3;i++){const m=new THREE.Mesh(belugaGeo(i===0?40:14),holoMat(new THREE.Color(0.35,0.75,1.0).multiplyScalar(i===0?0.55:0.7),(i===0?40:14)/7));m.frustumCulled=false;m.userData={r:i===0?BELUGA.r:R(60,120),h:i===0?60:R(20,35),sp:(i===0?1:1.6)*(i%2?-1:1),ph:Math.random()*TAU,cx:BELUGA.x+(i?R(-150,150):0),cz:BELUGA.z+(i?R(-100,100):0)};scene.add(m);belugas.push(m);}}

// ============================================================ init all NPCs
export function initActors(){
  indexSpots();buildInstances();loadRealTrees(set=>handoverTrees(set,REAL_MID));loadModels();
  const QN=n=>Math.round(n*Q.people);/* (low: half the people and animals, quality.js) */
  for(let i=0;i<QN(42);i++)critters.push(new Critter('rat'));makeParkLife(critters);for(let i=0;i<QN(10);i++)critters.push(new Critter('raccoon'));
  for(let i=0;i<QN(40);i++)birds.push(new Bird('pigeon'));for(let i=0;i<QN(16);i++)birds.push(new Bird('gull'));
  for(let i=0;i<QN(28);i++){const c=new Cat();cats.push(c);}
  /* (2026-12-05) the street walkers are the society's residents now (society.js: each one on their own street, going between the
     blocks of their day); ?nosociety brings back the old anonymous walkers to compare */
  if(/[?&]nosociety/.test(location.search)){  for(let i=0;i<QN(75);i++){const p=new Person(i%9===4?{leash:true}:{});people.push(p);if(i%5===2){const q=new Person({lead:p});people.push(q);}}/* every fifth walker has company (a couple, two friends), every ninth a dog on a leash */for(let i=0;i<QN(12);i++)people.push(new Person({busy:true}));/* a dozen more who only ever walk the busy streets: those fill up without thinning the quiet ones */}
  if(ICE.cells.length)for(let i=0;i<QN(18);i++){const p=new Person({idle:true,skate:true,zone:'port'});const c=ICE.cells[Math.floor(Math.random()*ICE.cells.length)];p.pos.set(c[0],ICE.y,c[1]);p.tgt=null;p.speed=R(2.2,4.2);people.push(p);}
  {const sp=SPOTS.idle.slice();for(let i=0;i<QN(40)&&sp.length;i++){const s=sp.splice(Math.floor(Math.random()*sp.length),1)[0];if(!isOpenNPC(s[0],s[1])||npcBody(s[0],s[1]))continue;const z=zoneAt(s[0],s[1]);const p=new Person({idle:true,zone:OUTFIT[z]?z:'default',face:Math.random()*TAU});p.pos.set(s[0],heightAt(s[0],s[1]),s[1]);people.push(p);}}
  {const ctx={fx,shadowAt,audioQ,dog},commune=ROADS.find(r=>r.commune),stp=ROADS.find(r=>r.name==='Rue Saint-Paul');if(commune)caleches.push(new Caleche(commune,null,ctx));if(stp)caleches.push(new Caleche(stp,null,ctx));
    for(const P of standSpots(DETAILS.caleStand))caleches.push(new Caleche(null,P,ctx));}/* (the stand laid out nose to tail on open ground: the map's three spots all fell on one point, horses on top of each other) */
  people.push({update:(dt,t)=>updatePerformers(dt,t)});/* the performers (performers.js), one entry driving them all */
  paintersGear(DETAILS.painters||[],heightAt,o=>new Performer(o));
  {const G=[];for(const o of (DETAILS.gym&&DETAILS.gym.spots)||[]){const p=new Performer({...o,scarf:false,sway:0.15,far:70});p.bd.s=1;G.push(p);}/* the outdoor gym under the Bonaventure (world.js): working out at the back, away from the street; full height, so the hands meet the bars */
    /* (open from early morning to late evening: each comes and goes at their own hour, one keen one (the jogger) stays into the night) */
    if(G.length)people.push({update:()=>{const h=CLK.h;G.forEach((p,i)=>{const a=5.5+((i*1.7)%2.5),b=20.5+((i*1.3)%2);p.vis=i===G.length-1?(h>=5||h<1):(h>=a&&h<b);});}});}
  spawnSquareLife();
  dog.pos.set(START[0],START[1],START[2]);ferry=new Ferry();makeMusicians();placeOrbs();
  /* the real people and animals bake once the city is up, the commonest first; until each is ready the drawn ones stand in */
  if(!/[?&]nopeople/.test(location.search))/* (?nopeople: the old drawn figures only, to compare) */setTimeout(()=>loadKits(['man','woman','casual','suit','dress','horse','pigeon','gullFly','gull','rat','raccoon','hoodie','casual2','business','womanA','womanB','worker','punk','shiba','squirrel','duck']),1500);
}

// Place Jacques-Cartier and the Saint-Vincent corner: performers, their crowds, kids, strollers
function spawnSquareLife(){const L=DETAILS.pjcLife;const isOpenNPC=(x,z)=>{const m=maskAt(x,z);return m!==M.BLD&&m!==M.WATER&&!solidAt(x,z,heightAt(x,z)+0.3,0.2)&&!npcBody(x,z);};/* the square's paving counts as open ground */const add=(x,z,face,o={})=>{const p=new Person({idle:true,zone:'old',face,...o});p.pos.set(x,heightAt(x,z)+(o.y||0),z);p.yaw=face;p.g.position.copy(p.pos);p.g.rotation.y=face;people.push(p);return p;};
  if(L){const put=[];for(const c of L.crowd)if(isOpenNPC(c.x,c.z)&&!put.some(q=>Math.hypot(q[0]-c.x,q[1]-c.z)<0.55)){put.push([c.x,c.z]);add(c.x,c.z,c.face,chance(0.3)?{clip:'clap'}:{});}/* (never two on one spot: 2026-12-12) *//* some of the crowd round a show clap along */
    for(const k0 of L.kids){let k=null;for(const o of [0,0.5,-0.5,1,-1]){const x=k0.x+Math.cos(k0.face)*o,z=k0.z-Math.sin(k0.face)*o;if(isOpenNPC(x,z)&&!put.some(q=>Math.hypot(q[0]-x,q[1]-z)<0.42)){k={x,z,face:k0.face};break;}}if(!k)continue;/* (side by side, never on one spot) */put.push([k.x,k.z]);const p=add(k.x,k.z,k.face,{anim:(q,dt,t)=>{q.body.position.y=Math.abs(Math.sin(t*5+q.ph))*0.05;},clip:'clap',body:{s:0.62,ult:0}});p.g.scale.setScalar(0.62);/* kids: clapping at the show */}
    for(const f of L.perf){const gy=heightAt(f.x,f.z);if(f.kind==='juggler')new Performer({x:f.x,y:gy,z:f.z,yaw:f.face,clip:'juggle',inst:'juggle',kit:'man',look:{top:0xc83a2a,layer:0xf0d040},sway:0.4,bob:5});/* three balls in a cascade, from hand to hand */
      else if(f.kind==='statue'){const p=add(f.x,f.z,f.face,{y:f.y||0,still:true,body:{kit:'man',prop:null,scarf:false,look:{a:[0xc8a048,0xb08a3a,0xc8a048],b:[0xc8a048,0xb89440,0xa88838]}}});/* the living statue: gold from head to toe, never a twitch */const gold=new THREE.MeshLambertMaterial({color:0xc8a048,emissive:0x2a1e08});p.g.traverse(o=>{if(o.isMesh)o.material=gold;});p.opts.anim=(q)=>{q.body.position.y=0;q.yaw=f.face;};}
      else if(f.kind==='violin')new Performer({x:f.x,y:gy,z:f.z,yaw:f.face,clip:'violin',inst:'violin',kit:'woman',look:{top:0x2a2a34,layer:0xe8e0d0,bottoms:0x2a2a30},sway:0.8});/* the violinist by the kiosk, her case open for coins */
      else if(f.kind==='balloons'){const p=new Performer({x:f.x,y:gy,z:f.z,yaw:f.face,clip:'balloon',inst:'balloon',kit:'man',look:{top:0x3a6ab0,layer:0xf4f0e8},sway:0.5});p.bd.bal=(f.bal||[]).map(([bx,by,bz])=>new THREE.Vector3(bx,gy+by-0.23,bz));}}/* (the balloons themselves are the map's; their strings run from his hand, every frame: performers.js) */
    // strollers: amble between spots on the square, legs swinging, a pause now and then
    /* (unhurried: each at their own pace, easing off and on, turning gently; they stop, look round, and wander on) */
    for(const s0 of L.stroll){if(!isOpenNPC(s0.x,s0.z))continue;const p=add(s0.x,s0.z,R(0,TAU),chance(0.3)?{body:{prop:'pockets'}}:{});let tgt=null,wait=R(0,4),cur=0;const pace=R(0.7,1.05);
      p.opts.anim=(q,dt,t)=>{q.opts.face=undefined;if(wait>0){wait-=dt;cur=damp(cur,0,3,dt);if(cur<0.05){q.opts.clip=q.lookAround?'look':undefined;return;}}else if(!tgt){const [x,z]=L.spot(R(0.1,0.88),R(-0.3,0.3));if(isOpenNPC(x,z))tgt=[x,z];return;}
        q.opts.clip=undefined;const dx=(tgt?tgt[0]:q.pos.x+Math.sin(q.yaw))-q.pos.x,dz=(tgt?tgt[1]:q.pos.z+Math.cos(q.yaw))-q.pos.z,d=Math.hypot(dx,dz);if(tgt&&d<0.5){tgt=null;wait=R(1.5,7);q.lookAround=chance(0.55);return;}
        if(wait<=0)cur=damp(cur,Math.min(pace,d*0.8+0.2),1.4,dt);q.yaw+=clamp(angDiff(q.yaw,Math.atan2(dx,dz))*dt*2.2,-dt*1.6,dt*1.6);const k=Math.max(0,Math.cos(angDiff(q.yaw,Math.atan2(dx,dz))));/* (they turn, then go) */
        {let od=0.8,ox=0,oz=0;const hx=Math.sin(q.yaw),hz=Math.cos(q.yaw);for(const b of SHOWN){if(b===q.bd)continue;const sp=SPECS[b.kit];if(!sp||!(sp.h>1.3)||sp.quad)continue;const ax=b.px-q.pos.x,az=b.pz-q.pos.z,dd=Math.hypot(ax,az);if(dd<od&&ax*hx+az*hz>0){od=dd;ox=ax;oz=az;}}
          if(od<0.8){q.yaw+=(ox*hz-oz*hx>0?-1:1)*dt*2.4;if(od<0.5){cur=damp(cur,0,4,dt);if(cur<0.05)wait=R(0.4,1.2);}}}/* (2026-12-12) round whoever is in the way, or wait for them: never through them */
        {const nx=q.pos.x+Math.sin(q.yaw)*cur*k*dt,nz=q.pos.z+Math.cos(q.yaw)*cur*k*dt;if(npcBody(nx,nz)){tgt=null;wait=R(0.5,2);return;}q.pos.x=nx;q.pos.z=nz;}/* (never into a wall: they stop and pick another spot) */q.pos.y=heightAt(q.pos.x,q.pos.z);q.ph+=dt*5;q.legs[0].rotation.x=Math.sin(q.ph)*0.4;q.legs[1].rotation.x=-Math.sin(q.ph)*0.4;};}}
  // the busker at the Saint-Vincent corner: an accordion (bellows breathing in and out) and a slow sway
  const B=DETAILS.busker;if(B){const gy=heightAt(B.x,B.z),P=[];crateParts(P,B.x,gy,B.z,B.face);gearMesh(P);/* (round the map's plain box) */
    new Performer({x:B.x,y:gy+0.44,z:B.z,gy,yaw:B.face,clip:'accordion',inst:'accordion',kit:'man',hat:false,beret:true,look:{top:0x2a3a5a,layer:0xe8e0d0,bottoms:0x3a3230},sway:1});}}

// characters get the hand-drawn look (flat white figures with black outlines) in the final pass
export function actorRoots(){const out=[];const D0=typeof D!=='undefined'?D:null;if(D0&&D0.root)out.push(D0.root);for(const list of [people,cats,critters,birds])for(const a of list)if(a&&a.g)out.push(a.g);out.push(CAL.root);return out.concat(herdRoots());}

addEventListener('miko-tune',()=>{dog.glance=0.8;dog.happyT=Math.max(dog.happyT,0.6);});
