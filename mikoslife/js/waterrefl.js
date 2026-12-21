// ============================================================================
//  MIKO: the water's mirror and the water's shader (2026-12-21, the owner: "perfect the nature vibe")
//  PLANAR REFLECTION: the basins, the canal, the pond and the near river hold the town upside down. A small mirrored view (a quarter of
//  the picture each way, redrawn every other frame) of the big things only: the buildings, the trees, the sky, the lamps and the signs
//  (no people, no small props), seen from a camera under the nearest water plane in view and cut at the water by an oblique near plane.
//  The water reads it through its ripples, with fresnel. Off on the low tier, in the curved worlds and indoors; S.noRefl turns it off.
//  FLOW: the water's ripples and its foam scroll along the banks' flow map (banks.js) in two phases that cross-fade.
//  The mirror pass runs from the town's own scene pass (renderer.render wrapped here, as core.js wraps it for its pools), right before
//  it, and so does the one frame hook the banks tick from (onFrame).
// ============================================================================
import {THREE,S,VIBE,Q,scene,camera,renderer,sceneDepth,view,uTime,FACM} from './core.js';

/* the water's shared uniforms: the flow map (banks.js fills it), the ripple texture, the mirror */
export const WU={
  tFlow:{value:null},uFlowR:{value:new THREE.Vector4(0,0,1,1)},uFlowOn:{value:0},
  tWN:{value:null},uWfx:{value:1},uWfxT:{value:new THREE.Vector4(0.6,0.6,1,0)},/* (ripple height, foam, ripple size: tuned at the Bassin Bonsecours, 0.6 0.6 1) *//* (0: the water as it was before, for a before/after look) */
  tRefl:{value:null},uReflVP:{value:new THREE.Matrix4()},uRefl:{value:new THREE.Vector4(0,-1e9,1.8,0.55)},/* x on, y the plane's height, z strength, w how far the ripples bend it (m) */
  uSkyR:{value:new THREE.Color(0.05,0.06,0.09)},uHorR:{value:new THREE.Color(0.08,0.09,0.11)}/* (the sky's colour where no mirror is: the fog's, by height) */
};
/* the world's grid lookups, handed in by world.js buildWater (no import back: world.js imports this file) */
const W={maskAt:null,waterYAt:null,WATER:3};
export function initWaterFX(ctx){Object.assign(W,ctx);if(!WU.tWN.value)WU.tWN.value=rippleTex();}

/* the ripples: one tileable 256 px texture. rg: the slope of a sum of waves with whole-number wave vectors (so it tiles), each a little
   smaller and shorter; b: a smooth noise (the two phases' offset, so the cross-fade never pulses all at once); a: a foam pattern */
function rippleTex(){const N=256,d=new Uint8Array(N*N*4);let s=20261221;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const WV=[];for(let i=0;i<34;i++){const k=3+Math.floor(Math.pow(rnd(),1.6)*22),a=rnd()*Math.PI*2;let kx=Math.round(Math.cos(a)*k),ky=Math.round(Math.sin(a)*k);if(!kx&&!ky)kx=3;const m=Math.hypot(kx,ky);WV.push([kx,ky,Math.pow(m,-1.25),rnd()*Math.PI*2]);}
  const vn=(x,y,P)=>{const h=(i,j)=>{i=((i%P)+P)%P;j=((j%P)+P)%P;let q=(i*374761393+j*668265263)>>>0;q=(q^(q>>>13))*1274126177>>>0;return ((q^(q>>>16))>>>0)/4294967296;};
    const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);return (h(i,j)*(1-ux)+h(i+1,j)*ux)*(1-uy)+(h(i,j+1)*(1-ux)+h(i+1,j+1)*ux)*uy;};
  const sx=new Float32Array(N*N),sy=new Float32Array(N*N);let mx=0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N;let gx=0,gy=0;for(const [kx,ky,a,p] of WV){const c=Math.cos(2*Math.PI*(kx*u+ky*v)+p)*a;gx+=c*kx;gy+=c*ky;}const o=y*N+x;sx[o]=gx;sy[o]=gy;mx=Math.max(mx,Math.abs(gx),Math.abs(gy));}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=y*N+x,u=x/N,v=y/N;
    const ph=vn(u*4,v*4,4)*0.6+vn(u*8,v*8,8)*0.4;
    const fo=vn(u*16,v*16,16)*0.5+vn(u*32,v*32,32)*0.3+vn(u*64,v*64,64)*0.2,ridge=1-Math.abs(fo*2-1);/* (the foam lies in thin crinkled lines: a ridged noise) */
    d[o*4]=Math.round(127.5+127*sx[o]/mx);d[o*4+1]=Math.round(127.5+127*sy[o]/mx);d[o*4+2]=Math.round(ph*255);d[o*4+3]=Math.round(Math.pow(ridge,3)*255);}
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat,THREE.UnsignedByteType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}

/* the shader: added to the water's Phong material (world.js buildWater: the river and every level of its own), after whatever compile
   hook it had (the aurora's glint). Its normal comes from the flow-carried ripples, its foam lines the banks, and the mirror (or the sky's
   colour where there is none) goes over it by fresnel, the lamps' and the sun's own highlights kept on top */
const SHADED=new WeakSet();
export function waterShade(m){if(SHADED.has(m))return m;SHADED.add(m);const prev=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev.call(m,sh,r);Object.assign(sh.uniforms,WU);if(!/uniform float uTime/.test(sh.fragmentShader)){sh.uniforms.uTime=uTime;sh.fragmentShader='uniform float uTime;\n'+sh.fragmentShader;}
    sh.vertexShader='varying vec3 vWp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='uniform sampler2D tFlow,tWN,tRefl;uniform vec4 uFlowR,uRefl;uniform float uFlowOn,uWfx;uniform vec4 uWfxT;uniform mat4 uReflVP;uniform vec3 uSkyR,uHorR;varying vec3 vWp;\n'+sh.fragmentShader
      .replace('#include <normal_fragment_maps>',`
  vec3 wfxN=vec3(0.0,1.0,0.0);float wfxF=0.0;
  if(uWfx<0.5){
  #include <normal_fragment_maps>
  }else{vec2 xz=vWp.xz/uWfxT.z,fu=(vWp.xz-uFlowR.xy)/uFlowR.zw;vec4 fl=vec4(0.66,0.05,0.0,1.0);/* (off the map: the river, downstream) */
    if(uFlowOn>0.5&&fu.x>0.0&&fu.y>0.0&&fu.x<1.0&&fu.y<1.0)fl=texture2D(tFlow,fu);
    vec2 fv=fl.rg*2.0-1.0;float bank=fl.b,dc=length(vWp-cameraPosition);
    float T=uTime*0.055+texture2D(tWN,xz*0.019).b*1.7,p0=fract(T),p1=fract(T+0.5),w0=1.0-abs(p0*2.0-1.0);/* two phases, half a cycle apart, each fading out as it wraps */
    vec2 d0=fv*(p0-0.5)*7.0,d1=fv*(p1-0.5)*7.0;
    vec2 s0=(texture2D(tWN,(xz-d0)*0.071).rg*2.0-1.0)+(texture2D(tWN,(xz-d0)*0.23+vec2(0.37,0.11)).rg*2.0-1.0)*0.55;
    vec2 s1=(texture2D(tWN,(xz-d1)*0.071+vec2(0.5,0.21)).rg*2.0-1.0)+(texture2D(tWN,(xz-d1)*0.23+vec2(0.73,0.59)).rg*2.0-1.0)*0.55;
    vec2 sl=mix(s1,s0,w0)+(texture2D(tWN,xz*0.013+vec2(uTime*0.0035,-uTime*0.0027)).rg*2.0-1.0)*0.7;/* (and a wide slow swell the flow doesn't carry) */
    float amp=uWfxT.x*(0.07+0.13*min(length(fv)*1.6,1.0))*mix(1.0,0.4,smoothstep(40.0,500.0,dc));
    wfxN=normalize(vec3(-sl.x*amp,1.0,-sl.y*amp));normal=normalize((viewMatrix*vec4(wfxN,0.0)).xyz);
    float f0=texture2D(tWN,(xz-d0)*0.16).a,f1=texture2D(tWN,(xz-d1)*0.16+vec2(0.41,0.77)).a,fb=bank*bank;
    wfxF=smoothstep(0.55,0.95,mix(f1,f0,w0)+fb*0.45-0.2)*fb*(1.0-smoothstep(70.0,180.0,dc))*uWfxT.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.5,0.54,0.56),wfxF*0.7);specularStrength*=1.0-wfxF*0.8;}`)
      .replace('#include <opaque_fragment>',`
  if(uWfx>0.5){vec3 V=normalize(cameraPosition-vWp);float cs=max(dot(V,wfxN),0.0),F=min((0.02+0.98*pow(1.0-cs,5.0))*uRefl.z,0.92);/* (strength 1.8: the looks' grading eats the plain Fresnel's share) */
    vec3 rd=reflect(-V,wfxN);vec3 rc=mix(uHorR,uSkyR,smoothstep(0.0,0.45,rd.y));
    float onP=uRefl.x*(1.0-smoothstep(0.08,0.3,abs(vWp.y-uRefl.y)));
    if(onP>0.0){vec4 cp=uReflVP*vec4(vWp.x+wfxN.x*uRefl.w*6.0,uRefl.y,vWp.z+wfxN.z*uRefl.w*6.0,1.0);vec2 ru=clamp(cp.xy/cp.w*0.5+0.5,0.002,0.998);vec4 tr=texture2D(tRefl,ru);rc=mix(rc,tr.rgb,onP*tr.a);}
    vec3 dif=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+totalEmissiveRadiance,spc=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
    outgoingLight=dif*(1.0-F*(1.0-wfxF))+spc+rc*F*(1.0-wfxF*0.8);}
  #include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'wfx2';return m;}

// ---------------------------------------------------------------- the frame hook and the mirror pass
const _hooks=[];export function onFrame(f){_hooks.push(f);}
const RL=11;/* the mirror's own layer (0 the town, 1 the figure mask, 4-6 Nuit claire's figures, 31 hidden) */
const MR={far:2000,rt:null,cam:new THREE.PerspectiveCamera(),list:[],scanT:0,frame:0,plane:NaN,pickT:0,px:0,pz:0,rx:0,rz:0,last:0,n:0,ms:0,picked:new Set(),stat:{}};
MR.cam.layers.set(RL);MR.cam.matrixAutoUpdate=true;
const _cc=new THREE.Color(),_v=new THREE.Vector3(),_n=new THREE.Vector3(0,1,0),_p=new THREE.Vector3(),_t=new THREE.Vector3(),_rm=new THREE.Matrix4(),_lk=new THREE.Vector3(),_pl=new THREE.Plane(),_cp=new THREE.Vector4(),_q=new THREE.Vector4();
export const mirrorState=()=>({on:WU.uRefl.value.x,plane:MR.plane,list:MR.list.length,picked:MR.picked.size,size:MR.rt?[MR.rt.width,MR.rt.height]:null,ms:+MR.ms.toFixed(3),stat:MR.stat});

/* the big things the mirror shows: the sky, the lights (all of them, so the lit materials keep one light state and never rebuild their
   program keys between the passes), the city model, the facades and the far city's pools, the trees, the lamps' and the signs' glow */
const BIG_POOL=/^(farbuild|farterrain):pool$/;
/* the street props' pools (world.js props: flat-shaded, vertex-coloured Lambert): the bridges, the railings and the quays' furniture are in
   them; only their chunks over or by the water are lent to the mirror, so the town's other props cost it nothing */
const isProps=o=>{const m=o.material;return o.name===':pool'&&!!m&&m.isMeshLambertMaterial&&m.vertexColors&&m.flatShading;};
function nearWater(c){const s=c.geometry&&c.geometry.boundingSphere;if(!s||!W.maskAt)return false;const r=Math.min(s.radius,90),st=Math.max(3,r/8);
  for(let x=s.center.x-r;x<=s.center.x+r;x+=st)for(let z=s.center.z-r;z<=s.center.z+r;z+=st)if(W.maskAt(x,z)===W.WATER)return true;return false;}
function wantObj(o){const u=o.userData||{};if(o.name==='miko'||u.car||u.fig||o.isSkinnedMesh||o.isSprite||o.isPoints||o.isLine)return false;
  if(u.reflKeep)return true;if(u.cells)return true;/* (the city model, drawn in 128 m cells) */
  if(u.pool)return /:pool$/.test(o.name||'')&&(o.material===FACM||BIG_POOL.test(o.name)||isProps(o));/* (a pool's stand-in, never its chunks: every façade in one, the far city's buildings and land) */
  const m=o.material,g=o.geometry;if(!m||!g)return false;
  if(m.side===THREE.BackSide&&g.parameters&&g.parameters.radius>=500)return !!S.reflSky;/* (the sky's dome: left out unless asked, the mirror cleared see-through and the
     water's own sky shown there instead, from the fog's colour, as the compositor hazes the real one: one draw fewer, and right at every hour) */
  if(o.isInstancedMesh&&((m.userData&&m.userData.fol)||u.tree||/tree|leaf|trunk|canopy/i.test(o.name||'')))return true;/* (the trees: their foliage materials, foliage.js) */
  return false;}
function scanList(){const now=performance.now();if(now<MR.scanT)return;MR.scanT=now+3000;const L=new Set(),P=MR.picked;
  const rootOf=o=>{while(o.parent&&o.parent!==scene)o=o.parent;return o;};
  if(now>(MR.lightT||0)){MR.lightT=now+15000;const LL=[];scene.traverse(o=>{if(o.isLight)LL.push(o);});MR.lights=LL;}/* (the whole tree walked for lights only every 15 s) */
  for(const o of MR.lights||[]){if(!o.parent)continue;if(o.layers.isEnabled(0)){o.layers.enable(RL);L.add(rootOf(o));}else o.layers.disable(RL);}
  for(const o of scene.children){if(!wantObj(o))continue;L.add(o);o.traverse(q=>q.layers.enable(RL));if(!P.has(o)){P.add(o);const pl=o.userData.pool,pr=isProps(o);if(pl&&pl.m)for(const c of pl.m)if(!pr||nearWater(c))c.layers.enable(RL);}}
  MR.list=[...L];MR.stat={roots:MR.list.length,lights:0};for(const o of MR.list)o.traverse(q=>{if(q.isLight)MR.stat.lights++;});}
/* the nearest water in front of the camera: its level is the mirror's plane (one plane a pass: the river's, the canal's or the pond's) */
function pickPlane(){const c=camera.position;if(!W.maskAt){MR.plane=NaN;return;}camera.getWorldDirection(_v);const yaw=Math.atan2(_v.x,_v.z);let best=1e9,y=NaN;
  for(const d of [3,6,10,16,24,36,52,75,110,160])for(const a of [-0.55,-0.25,0,0.25,0.55]){const x=c.x+Math.sin(yaw+a)*d,z=c.z+Math.cos(yaw+a)*d;if(W.maskAt(x,z)!==W.WATER)continue;const wy=W.waterYAt(x,z);if(c.y<wy+0.3)continue;const k=d*(a?1.15:1);if(k<best){best=k;y=wy;}}
  MR.plane=y;}
function ensureRT(){const w=Math.max(96,Math.round(view.W/4)),h=Math.max(54,Math.round(view.H/4));
  if(!MR.rt){MR.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,stencilBuffer:false});MR.rt.texture.generateMipmaps=false;WU.tRefl.value=MR.rt.texture;}
  else if(MR.rt.width!==w||MR.rt.height!==h)MR.rt.setSize(w,h);}
/* the mirrored camera, as three's Reflector places it: under the plane, looking up at the mirrored target, its up mirrored too (a proper
   camera, not a flipped one: the faces keep their winding), with the near plane tilted onto the water so nothing under it shows */
function placeCam(h){const vc=MR.cam,c=camera;c.updateMatrixWorld();_p.setFromMatrixPosition(c.matrixWorld);const pw=_t.set(_p.x,h,_p.z);
  _v.subVectors(pw,_p);if(_v.dot(_n)>0)return false;_v.reflect(_n).negate().add(pw);
  _rm.extractRotation(c.matrixWorld);_lk.set(0,0,-1).applyMatrix4(_rm).add(_p);const tg=_lk.subVectors(pw,_lk).reflect(_n).negate().add(pw);/* (the point a metre ahead, mirrored) */
  vc.position.copy(_v);vc.up.set(0,1,0).applyMatrix4(_rm).reflect(_n);vc.lookAt(tg);vc.fov=c.fov;vc.aspect=c.aspect;vc.near=c.near;vc.far=Math.min(c.far,MR.far);vc.zoom=c.zoom||1;vc.updateProjectionMatrix();vc.updateMatrixWorld(true);/* (2 km: past that the fog has it all) */
  _pl.setFromNormalAndCoplanarPoint(_n,pw).applyMatrix4(vc.matrixWorldInverse);_cp.set(_pl.normal.x,_pl.normal.y,_pl.normal.z,_pl.constant);
  const e=vc.projectionMatrix.elements;_q.set((Math.sign(_cp.x)+e[8])/e[0],(Math.sign(_cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);_cp.multiplyScalar(2/_cp.dot(_q));
  e[2]=_cp.x;e[6]=_cp.y;e[10]=_cp.z+1-0.003;e[14]=_cp.w;vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();return true;}
function mirror(){const u=WU.uRefl.value;
  if(S.noRefl||Q.low||VIBE.curve||S.indoor||!W.maskAt){u.x=0;return;}
  const now=performance.now(),cp=camera.position,jump=Math.abs(cp.x-MR.px)+Math.abs(cp.z-MR.pz)>3;if(now>MR.pickT||jump){MR.pickT=now+180;MR.px=cp.x;MR.pz=cp.z;pickPlane();}/* (a cut or a teleport picks the plane again at once) */
  if(!(MR.plane===MR.plane)||camera.position.y<MR.plane+0.3){u.x=0;return;}
  MR.frame++;if(u.x>0&&Math.abs(u.y-MR.plane)<0.01&&(MR.frame&1)&&Math.abs(cp.x-MR.rx)+Math.abs(cp.z-MR.rz)<2)return;/* (every other frame: the last image holds, read with the matrices it was drawn with) */
  ensureRT();scanList();if(!placeCam(MR.plane)){u.x=0;return;}
  renderer.getClearColor(_cc);const t0=performance.now(),ca=renderer.getClearAlpha(),prev=renderer.getRenderTarget(),sm=renderer.shadowMap.autoUpdate,mw=scene.matrixWorldAutoUpdate,ch=scene.children,ac=renderer.autoClear;
  renderer.shadowMap.autoUpdate=false;scene.matrixWorldAutoUpdate=false;scene.children=MR.list;renderer.autoClear=true;renderer.setClearColor(_cc,0);
  try{renderer.setRenderTarget(MR.rt);renderer.render(scene,MR.cam);}
  catch(e){console.warn('[mirror]',e);S.noRefl=true;}
  finally{scene.children=ch;scene.matrixWorldAutoUpdate=mw;renderer.shadowMap.autoUpdate=sm;renderer.autoClear=ac;renderer.setClearColor(_cc,ca);renderer.setRenderTarget(prev);}
  WU.uReflVP.value.multiplyMatrices(MR.cam.projectionMatrix,MR.cam.matrixWorldInverse);MR.rx=cp.x;MR.rz=cp.z;u.x=1;u.y=MR.plane;MR.ms=MR.ms*0.9+(performance.now()-t0)*0.1;}
/* the sky's colour for water with no mirror: the fog's at the horizon, deeper and bluer overhead */
function skyTint(){const f=scene.fog&&scene.fog.color;if(!f)return;WU.uHorR.value.copy(f);WU.uSkyR.value.setRGB(f.r*0.62,f.g*0.74,Math.min(1.5,f.b*1.0+0.02));}
function tick(){const now=performance.now(),dt=MR.last?Math.min(0.1,(now-MR.last)/1000):0.016;MR.last=now;
  for(const f of _hooks){try{f(dt,now);}catch(e){console.warn('[water] frame hook',e);}}
  skyTint();mirror();}
/* the town's scene pass (into the scene target, whose depth core.js lends as sceneDepth) is the frame's beat: the hooks, then the mirror */
{const rr=renderer.render;renderer.render=function(s,c){if(s===scene&&c===camera){const rt=this.getRenderTarget();if(rt&&rt.depthTexture&&rt.depthTexture===sceneDepth())tick();}return rr.call(this,s,c);};}
try{window.__mikoMirror=mirrorState;}catch(e){}
