// ============================================================================
//  THE LIGHT OF STEP 2 (2026-12-23, Step 2 realism, the owner: "Light: HDR environment map, one sun with soft shadows, filmic tone mapping,
//  correct colour space"). Human vision only (the look of the town as it is): every other look keeps its picture exactly as before.
//  - THE CURVE: the compositor (core.js, Human vision) takes the picture back to linear light, adds the air, and lays a filmic curve (AgX) at
//    the hour's exposure instead of the old curve and grade: the night's lamps roll off into white, a sunlit wall keeps its stones.
//  - THE SKY'S LIGHT: the live sky dome (main.js) drawn now and then into a small cube, one face a frame, then prefiltered (PMREM) into
//    ENV.tex and scene.environment for the materials that read it (MeshStandardMaterial); the same cube, read back without a stall, tints
//    the hemisphere's sky and the ambient light toward the sky's real colour, and gives the air its colour.
//  - THE SUN'S SHADOWS of the small things near the camera (what the roofs' shade map can't hold): screen-space ones from the picture's depth
//    (core.js aoPass) for everything in view, and a small shadow map that follows Miko, so her shadow is there even when it falls out of view.
//    Laid with the roofs' shade as the darker of the two, never both.
//  - THE AIR: aerial perspective and a light haze on the river (core.js airL).
//  Switches, all live: S.noReal (all of Step 2), S.noTone, S.noEnv, S.noSunShadow, S.noHaze. The low tier and Graphics: Light keep the curve
//  and the air only (a few sums a pixel), no sky cube, no shadows.
// ============================================================================
import {THREE,S,Q,renderer,camera,scene,hemi,compMat,NATU,NATL,RLU,ENV,AOSS,SUNM,AMBT,FOG_COL,VIBE} from './core.js';
import './sunshade.js';/* (its hooks first: this one is chained after naturelight.js's and sunshade.js's) */
import {TOD} from './daytime.js';
import {sunStep,sunStop,SMK,ST as SMT} from './sunmap.js';/* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") the sun's shadows of what stands on the ground, out to 54 m */

const HV=38;/* (Human vision's compositor mode) */
/* the exposure by the hour (the filmic curve's input gain) and the curve's own settings, tuned on the fixed cameras at 14:00 and 19:30 */
export const RLT={day:0.88,gold:0.95,blue:1.2,night:1.3,inside:1.2,minEv:-12.8,minEvN:-12.2,punch:1.05,sat:1.08,/* (2026-12-23, Step 2 check: 1.1 and 1.22 pushed strong colours past the old picture; these match it at the fixed cameras) */satN:1.0,
  air:{day:0.00045,gold:0.0007,blue:0.0004,night:0.00025,river:0.0045,rh:2.8,sh:1/140},ssK:{len:2.2,thick:0.35,far:32},envK:0.55};
const st={on:false,hv:false,sky:null};

// ---------------------------------------------------------------- the sky's light
const CUBE=32,eScene=new THREE.Scene();eScene.matrixWorldAutoUpdate=true;
const cubeRT=Q.low?null:new THREE.WebGLCubeRenderTarget(CUBE,{type:THREE.HalfFloatType,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const cubeCam=cubeRT?new THREE.CubeCamera(1,3000,cubeRT):null;
let pmrem=null,envRT=null;
/* the readback: four averages of the cube (the dome, the rim away from the sun, the rim toward it, the rim all round), into a 4×1 target */
const pScene=new THREE.Scene(),pCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const pRT=new THREE.WebGLRenderTarget(4,1,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,generateMipmaps:false});
const pMat=new THREE.ShaderMaterial({uniforms:{tC:{value:cubeRT?cubeRT.texture:null},sd:{value:new THREE.Vector3(0,1,0)}},depthTest:false,depthWrite:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:`uniform samplerCube tC;uniform vec3 sd;
  void main(){int k=int(gl_FragCoord.x);vec3 s=vec3(0.0);float w=0.0;vec2 ah=normalize(sd.xz+vec2(1e-4,0.0));
    for(int i=0;i<24;i++)for(int j=0;j<5;j++){float az=(float(i)+0.5)/24.0*6.2832;vec2 h=vec2(cos(az),sin(az));float el,wt=1.0;
      if(k==0){el=(float(j)+0.5)/5.0*1.45;wt=sin(el)*cos(el);}else{el=0.015+float(j)*0.03;float a=dot(h,ah);if(k==1)wt=smoothstep(0.2,-0.6,a);else if(k==2)wt=smoothstep(0.4,0.95,a);}
      vec3 d=vec3(h.x*cos(el),sin(el),h.y*cos(el));s+=min(textureCube(tC,d).rgb,vec3(4.0))*wt;w+=wt;}
    gl_FragColor=vec4(clamp(s/max(w,1e-4)*0.5,0.0,1.0),1.0);}`});
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const m=new THREE.Mesh(g,pMat);m.frustumCulled=false;pScene.add(m);}
const PB={buf:null,sync:null,arr:new Uint8Array(16),has:false,c:[new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color()]};
const E={job:-1,h:-99,clr:-1,sk:-1,t:0,n:0};
const _cc=new THREE.Color();
function keep(fn){const prev=renderer.getRenderTarget(),ca=renderer.getClearAlpha(),ac=renderer.autoClear;renderer.getClearColor(_cc);try{fn();}finally{renderer.autoClear=ac;renderer.setClearColor(_cc,ca);renderer.setRenderTarget(prev);}}
/* the main sky (main.js): its geometry and material shared, so the cube sees exactly the sky on screen */
export function realSky(sky){if(!cubeRT||st.sky)return;st.sky=new THREE.Mesh(sky.geometry,sky.material);st.sky.frustumCulled=false;eScene.add(st.sky);}
/* one step of the sky's light: a face a frame, then the prefilter, then the averages and their readback */
function envStep(){const gl=renderer.getContext();
  if(E.job<6){const f=E.job;keep(()=>{if(cubeCam.coordinateSystem!==renderer.coordinateSystem){cubeCam.coordinateSystem=renderer.coordinateSystem;cubeCam.updateCoordinateSystem();}
      cubeCam.position.set(0,0,0);cubeCam.updateMatrixWorld(true);renderer.autoClear=false;renderer.setRenderTarget(cubeRT,f);renderer.setClearColor(0x000000,1);renderer.clear(true,true,false);renderer.render(eScene,cubeCam.children[f]);});E.job++;return;}
  if(E.job===6){keep(()=>{if(!pmrem){pmrem=new THREE.PMREMGenerator(renderer);}envRT=pmrem.fromCubemap(cubeRT.texture,envRT||null);});ENV.tex=envRT.texture;ENV.ver++;E.job++;return;}
  if(E.job===7){keep(()=>{pMat.uniforms.sd.value.copy(compMat.uniforms.sunW.value);renderer.setRenderTarget(pRT);renderer.render(pScene,pCam);
      if(!PB.buf){PB.buf=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,PB.buf);gl.bufferData(gl.PIXEL_PACK_BUFFER,16,gl.STREAM_READ);}else gl.bindBuffer(gl.PIXEL_PACK_BUFFER,PB.buf);
      gl.readPixels(0,0,4,1,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);if(PB.sync)gl.deleteSync(PB.sync);PB.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();});E.job=-1;E.n++;}}
/* the readback, once the card has done it (never waited for) */
function pbPoll(){if(!PB.sync)return;const gl=renderer.getContext();if(gl.getSyncParameter(PB.sync,gl.SYNC_STATUS)!==gl.SIGNALED)return;gl.deleteSync(PB.sync);PB.sync=null;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,PB.buf);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,PB.arr);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  for(let i=0;i<4;i++)PB.c[i].setRGB(PB.arr[i*4]/127.5,PB.arr[i*4+1]/127.5,PB.arr[i*4+2]/127.5);PB.has=true;}
/* when to draw the sky's light again: the hour has moved a quarter of an hour, the clouds have come or gone, the look's sky changed, or 30 s on */
function envWant(now){const u=st.sky&&st.sky.material.uniforms;const clr=u&&u.uClear?u.uClear.value:1,sk=u&&u.uSky?u.uSky.value:0;
  return E.job<0&&(Math.abs(TOD.h-E.h)>0.5&&Math.abs(TOD.h-E.h)<23.5||Math.abs(clr-E.clr)>0.05||sk!==E.sk||now>E.t)?(E.h=TOD.h,E.clr=clr,E.sk=sk,E.t=now+30000,true):false;}

// ---------------------------------------------------------------- Miko's sun shadow (a small map that follows her)
const SMR=1024,SMH=9;/* (18 m square round her: ~1.8 cm a texel) */
const smRT=Q.low?null:new THREE.WebGLRenderTarget(SMR,SMR,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,depthBuffer:true});
if(smRT){smRT.depthTexture=new THREE.DepthTexture(SMR,SMR);smRT.depthTexture.type=THREE.FloatType;smRT.depthTexture.minFilter=smRT.depthTexture.magFilter=THREE.NearestFilter;}
const smCam=new THREE.OrthographicCamera(-SMH,SMH,SMH,-SMH,0.5,80),smScene=new THREE.Scene();smScene.matrixWorldAutoUpdate=false;smScene.autoUpdate=false;
const smMat=new THREE.MeshDepthMaterial({colorWrite:false});smScene.overrideMaterial=smMat;
const SM={root:null,t:0,list:[],k:0,n:0,on:false,draws:0,max:4};
const _v=new THREE.Vector3(),_b=new THREE.Box3();
function mikoRoot(){if(SM.root&&SM.root.parent)return SM.root;for(const o of scene.children)if(o.name==='miko'){SM.root=o;return o;}return null;}
/* her biggest visible parts (the body, the head, the legs, the tail): the shadow's shape is theirs; eyes, nose, collar add nothing a texel holds */
function mikoParts(r){const now=performance.now();if(now<SM.t&&SM.list.length)return SM.list;SM.t=now+700;const L=[];
  r.traverse(o=>{if(!o.isMesh||!o.geometry||o.material&&o.material.transparent)return;let v=true;for(let p=o;p;p=p.parent)if(!p.visible){v=false;break;}if(!v)return;const g=o.geometry,n=g.index?g.index.count:(g.attributes.position?g.attributes.position.count:0);if(n>0)L.push([n,o]);});
  L.sort((a,b)=>b[0]-a[0]);SM.list=L.slice(0,SM.max).map(x=>x[1]);return SM.list;}
function smDraw(r,sw){mikoRoot();const ps=mikoParts(r);if(!ps.length)return false;r.getWorldPosition(_v);_v.y+=0.4;
  smCam.position.copy(_v).addScaledVector(sw,40);smCam.lookAt(_v);smCam.updateMatrixWorld(true);smCam.updateProjectionMatrix();
  RLU.sunM.value.multiplyMatrices(smCam.projectionMatrix,smCam.matrixWorldInverse);
  smScene.children=ps;keep(()=>{renderer.autoClear=false;renderer.setRenderTarget(smRT);renderer.setClearColor(0xffffff,1);renderer.clear(true,true,false);renderer.render(smScene,smCam);});smScene.children=[];
  SM.draws+=ps.length;RLU.tSun.value=smRT.depthTexture;return true;}

// ---------------------------------------------------------------- the wakes in the shade
/* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") the water writes into the picture's alpha how much of the
   light there is its own body's (-16 none of it, a mirror, to -24 all of it: waterrefl.js), and the compositor shades that share. A boat's wake laid over it pulled the
   mark up out of that range, so the foam read as no shade at all, a bright patch in the quay's shade, or, further up, all of it, with a hard edge between. No reading
   of the one number puts that right. So the foam now writes its own: its alpha adds -24, all body, by its own cover (the card's constant blend alpha), and the water's
   mark goes over to it by just as much as the picture does. With 1 there it is the plain blend, as before. The wakes are found by what they are: flat planes with the 64 by
   256 trail on them (sailing.js) */
const FO={n:-1,t:0,L:[]};
function foam(on,now){if(now>FO.t&&scene.children.length!==FO.n){FO.t=now+2000;FO.n=scene.children.length;for(const o of scene.children){const m=o.isMesh&&o.material;if(!m||!m.isMeshBasicMaterial||!m.transparent||m.depthWrite||m.blending!==THREE.NormalBlending||o.geometry.type!=='PlaneGeometry')continue;const i=m.map&&m.map.image;if(!i||i.width!==64||i.height!==256)continue;
      m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ConstantAlphaFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;m.blendAlpha=1;FO.L.push(m);}}
  const a=on?-24:1;for(const m of FO.L)m.blendAlpha=a;}

// ---------------------------------------------------------------- each frame, before the frame is drawn
const pre0=NATL.pre,DR={ind:null,t:-1e9,a:new THREE.Vector4(),v:new THREE.Vector4()};/* (DR: the exposure at a door, pre) */
function pre(){if(pre0)pre0();const u=RLU,cm=compMat.uniforms,hv=cm.mode.value===HV&&!S.noReal,ind=S.indoor&&!S.vibeOut,out=!ind&&!VIBE.curve,now=performance.now();st.hv=hv;foam(hv&&!S.noSunMap&&!Q.low,now);
  if(!hv){u.rlK.value.set(0,0,0,0);u.rlS.value.w=0;AOSS.set(0,0,0,0);u.sunP.value.w=SUNM.ff.value=0;DR.ind=null;if(SUNM.on){SUNM.on=false;sunStop();}if(ENV.on){ENV.on=false;if(scene.environment===ENV.tex)scene.environment=null;}return;}
  const T=TOD,sunK=NATU.natC.value.w;/* (the sun's strength there now: naturelight.js, 0 at night and indoors) */
  /* the curve and its exposure by the hour */
  const nw=!S.noSunMap,ex=ind?RLT.inside:T.d*RLT.day+T.g*RLT.gold+T.b*RLT.blue+T.n*RLT.night;u.sunP.value.w=SUNM.ff.value=nw?1:0;/* (w: the lamp-lit walls eased, core.js) */
  /* (at night the darks sink a little further and the colours fade, as the eye sees them by lamplight) */
  u.rlT.value.set(ex,ind?RLT.minEv:RLT.minEv+(RLT.minEvN-RLT.minEv)*T.n,RLT.punch,ind?RLT.sat:RLT.sat+(RLT.satN-RLT.sat)*T.n);
  /* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") through a door the exposure went from the street's (0.88 by day) to the rooms' (1.2) in one frame, a jump of a third in the
     light. Now it starts where it was and gets there in 0.9 s, slow at both ends, as an eye does */
  if(ind!==DR.ind){if(DR.ind!==null&&nw){DR.a.copy(DR.v);DR.t=now;}DR.ind=ind;}
  if(nw&&now-DR.t<900){let k=(now-DR.t)/900;k=k*k*(3-2*k);u.rlT.value.lerpVectors(DR.a,u.rlT.value,k);}DR.v.copy(u.rlT.value);
  /* the air, by the hour (thicker at the golden hour, thin at night), its colour the sky's own at the rim */
  const A=RLT.air,dn=T.d*A.day+T.g*A.gold+T.b*A.blue+T.n*A.night;u.rlH.value.set(dn,A.sh,A.river*(0.55+0.45*(T.g+T.b)+0.25*T.n),A.rh);
  if(PB.has){const a=PB.c[1],b=PB.c[2];u.hzC.value.set(a.r**2.2,a.g**2.2,a.b**2.2);u.hzS.value.set(b.r**2.2,b.g**2.2,b.b**2.2);}
  else{const f=FOG_COL;u.hzC.value.set(f.r**2.2,f.g**2.2,f.b**2.2);u.hzS.value.copy(u.hzC.value);}
  /* the sun's shadows of the small things: screen-space everywhere in view, the map round Miko */
  const sh=out&&!S.noSunShadow&&!Q.low&&sunK>0.004&&NATU.aoK.value.x>0.01;
  if(sh){const sw=cm.sunW.value,se=Math.max(sw.y,0.08),K=RLT.ssK;AOSS.set(1,Math.min(6,K.len/Math.max(se,0.35)),K.thick,K.far);
    u.rlS.value.set(K.far,1,0,0);
    const r=smRT&&mikoRoot();let m=false;if(r&&r.visible){r.getWorldPosition(_v);if(_v.distanceTo(camera.position)<30){m=true;SM.k++;if(!S.noShade)SM.on=false;/* (2026-12-27: her shadow lies behind her as the camera sees it, like everyone's: behind.js) */else if(SM.k%2===0||!SM.on)SM.on=smDraw(r,sw);}}
    if(!m)SM.on=false;if(SM.on){u.rlS.value.z=SMH*2.6;u.rlS.value.w=1;u.sunP.value.set(1.6/SMR,0.03,0.04/80,u.sunP.value.w);}
    /* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") the sun map (sunmap.js), on the frames between Miko's own. As it comes in, the looks along the screen draw in to what they
       are good at, the last half metre where a thing meets the ground, and leave the rest to it: they lost a shadow whenever what cast it left the picture */
    const hi=Q.gfx==='light'?0:Math.min(1,(T.sun.y-0.085)/0.05),/* (Graphics set to Light while playing: off at once) */k=nw&&hi>0?sunStep(sw,!m||SM.k%2===1)*hi:0;if(!nw||hi<=0)sunStop();/* (the real sun's height, not the light's: by night the same light stands for the moon, high up, and between the two it swings across the sky. They fade from eight degrees to five, where they would run out of any map) */SUNM.on=k>0.002;
    if(SUNM.on){SUNM.smK.value.set(k,SMT.mdraws?k:0,SMK.rad*0.72,SMK.rad);/* (nobody and nothing on the move near: that map isn't looked at) */SUNM.smP.value.set(...SUNM.px);AOSS.y+=(0.7-AOSS.y)*k;AOSS.w+=(20-AOSS.w)*k;u.rlS.value.x=SMK.rad*1.4;}}
  else{AOSS.set(0,0,0,0);u.rlS.value.w=0;SM.on=false;if(SUNM.on||ind){SUNM.on=false;sunStop();}}
  /* the sky's light: the cube now and then, a step a frame */
  const env=!S.noEnv&&!Q.low&&!!st.sky&&out;
  if(env){if(E.job>=0)envStep();else if(envWant(now)){E.job=0;envStep();}pbPoll();}
  const eon=env&&!!ENV.tex;if(eon!==ENV.on){ENV.on=eon;scene.environment=eon?ENV.tex:null;}else if(eon&&scene.environment!==ENV.tex)scene.environment=ENV.tex;
  u.rlK.value.set(S.noTone?0:1,S.noHaze||ind?0:1,sh?Math.min(1,sunK*4):0,eon&&PB.has?RLT.envK:0);}
/* after the hour's light is set (core.js applyTOD, then naturelight.js): the hemisphere's sky turned toward the sky's real colour, its brightness kept */
const tod0=NATL.tod;
const lum=c=>c.r*0.2126+c.g*0.7152+c.b*0.0722,_tc=new THREE.Color();
function tod(T,sun){if(tod0)tod0(T,sun);const k=RLU.rlK.value.w;AMBT.k=0;if(!st.hv||k<0.001||!PB.has)return;const s=PB.c[0],l=lum(hemi.color),ls=lum(s);if(ls<1e-4)return;
  _tc.copy(s).multiplyScalar(l/ls);hemi.color.lerp(_tc,k);AMBT.c.copy(PB.c[3]);AMBT.k=k*0.7;}/* (and the ambient toward the rim's colour: core.js updateLightPool) */
NATL.pre=pre;NATL.tod=tod;
export const realDebug={st,E,PB,SM,RLT,cubeRT,smRT,get envRT(){return envRT;}};
try{window.__mikoReal=realDebug;}catch(e){}
