// ============================================================================
//  MIKO — core engine: helpers, renderer, post, fast batches, materials,
//  textures, sign/art atlases, collision, light pool, halos, streaks, particles
// ============================================================================
import {RMASK,MASKX} from './roomclip.js';
import * as THREE from 'three';
import { TEN, TENU, TEN_FS, TEN_ACC, tenTod } from './looks10.js';/* (2026-12-28: ten new looks, the developer's tab) */
export { THREE };
import { Q } from './quality.js';export { Q };import { MEDIA as MEDIA_ } from './media.js';
THREE.ColorManagement.enabled = false;
export const PI = Math.PI, TAU = PI * 2;
/* every canvas that gets words on it remembers it: that's how the signs are found (signNote below), whoever painted them */
{const mark=P=>{if(!P)return;for(const k of ['fillText','strokeText']){const f=P[k];P[k]=function(...a){const c=this.canvas;if(c)c._txt=1;return f.apply(this,a);};}};mark(CanvasRenderingContext2D.prototype);if(typeof OffscreenCanvasRenderingContext2D!=='undefined')mark(OffscreenCanvasRenderingContext2D.prototype);}
// ---------------------------------------------------------------- the curved world (TINY PLANET glasses): every vertex sinks with the square of its
// distance from the camera, so the town rolls away over a near horizon like a little planet, while Miko still walks the flat city forever.
// It lives in every shader as one uniform, uCurve: 0 = flat, so switching costs nothing and needs no recompiling.
const CURVE_GLSL = `#ifndef MIKO_CURVE
#define MIKO_CURVE
uniform float uCurve;uniform float uSnap;
vec4 curve4(vec4 v){if(uCurve!=0.0){mat3 R=mat3(viewMatrix);vec3 w=transpose(R)*v.xyz;v.xyz+=R*vec3(0.0,-(w.x*w.x+w.z*w.z)*uCurve,0.0);}return v;}
#endif
`;/* (guarded: declared once however many ways it arrives, and every use below checks for it, so a shader built without <common> just stays flat instead of failing to compile) */
THREE.ShaderChunk.common = CURVE_GLSL + THREE.ShaderChunk.common;
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', '#ifdef MIKO_CURVE\nmvPosition = curve4( mvPosition );\n#endif\ngl_Position = projectionMatrix * mvPosition;\n#ifdef MIKO_CURVE\nif(uSnap>0.0){gl_Position.xy=floor(gl_Position.xy/gl_Position.w*uSnap+0.5)/uSnap*gl_Position.w;}\n#endif\n');
/* the game's own shaders bend too: whatever they hand projectionMatrix is already in view space */
THREE.ShaderMaterial.prototype.onBeforeCompile = function (sh) { if (!/gl_Position\s*=\s*projectionMatrix\s*\*/.test(sh.vertexShader)) return;
  sh.vertexShader = CURVE_GLSL + sh.vertexShader.replace(/gl_Position\s*=\s*projectionMatrix\s*\*\s*([^;]+);/g, 'gl_Position=projectionMatrix*curve4($1);'); };
/* sprites (a boat's navigation lights, glints on the water) have a vertex shader of their own: they bend with the planet too */
THREE.ShaderChunk.sprite_vert = THREE.ShaderChunk.sprite_vert.replace(/gl_Position\s*=\s*projectionMatrix\s*\*\s*mvPosition;/, '#ifdef MIKO_CURVE\nmvPosition = curve4( mvPosition );\n#endif\ngl_Position = projectionMatrix * mvPosition;'); THREE.ShaderLib.sprite.vertexShader = THREE.ShaderChunk.sprite_vert;
/* the light map (LP, below): every lamp in town lights the ground and the walls round it, in every lit material, for two texture reads instead
   of a point light each. Map 1: the irradiance on the ground (rgb) and the lamps' height (a, weighted by it); map 2: what a wall at a lamp's
   own height gets facing +x, -x, +z, -z (an ambient cube's four sides). Ground gets map 1 as is; a wall its sides along its normal, most at
   the lamp's height and less above and below; everything a faint bounce; wet ground a glint of each lamp. uLPK: on, bounce, -, wet */
/* (2026-12-21, the owner: "cove lighting in the aparmtnet / contact shadows on the furnature so it grounds it / penumbra on the shadows please to
   soften them / an area light / global illumination inside the aparmtnet to bounce the life out": map 1 is now four maps in one (1024²): Q0 the
   lamps on the ground (bottom left, as before, and in the flat lit at the top of whatever stands there, each lamp's shadow in it), Q1 the light
   bounced off the floor, the rugs and the lit ceiling (rgb) and the contact shadow at the floor (a), Q2 the lamps on the floor itself under a
   table (rgb) and how high that table is (a), Q3 the coves' colour (rgb) and how far the cove's wall is (a). Q1-Q3 only in the flat (uLPG.y:
   flatgi.js builds them). uLPG: floor, on, bounce, contact; uLPC: cove strength, ledge, strip, ceiling (over the floor)) */
const LP_GLSL=`#ifndef MIKO_LP
#define MIKO_LP
uniform sampler2D uLPMap,uLPMap2;uniform vec4 uLPBox,uLPK,uLPG,uLPC;
float lpL(vec3 c){return dot(c,vec3(0.3,0.5,0.2));}
vec3 lpIrr(vec3 wp,vec3 wn,vec3 wv,inout float ao){vec2 uv=(wp.xz+wn.xz*0.35-uLPBox.xy)*uLPBox.z+0.5;if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0)return vec3(0.0);
  vec2 q=clamp(uv,vec2(0.001),vec2(0.999))*0.5;vec4 t=texture2D(uLPMap,q);vec4 f=texture2D(uLPMap2,uv);float g=lpL(t.rgb);vec3 x=vec3(0.0);float yL=g>1e-5?t.a/g:wp.y;
  float hy=wp.y-uLPG.x;bool gi=uLPG.y>0.5&&hy>-0.3&&hy<3.0;
  if(gi){vec4 fl=texture2D(uLPMap,q+vec2(0.0,0.5));if(hy<fl.a-0.03){t.rgb=fl.rgb;g=lpL(t.rgb);}/* (under a table: the floor's own light, not the table top's) */
    vec4 gb=texture2D(uLPMap,q+vec2(0.5,0.0));float ga=texture2D(uLPMap,clamp((wp.xz+wn.xz*0.05-uLPBox.xy)*uLPBox.z+0.5,vec2(0.001),vec2(0.999))*0.5+vec2(0.5,0.0)).a;ao=mix(1.0,ga,uLPG.w*(1.0-smoothstep(0.03,0.8,hy))*(wn.y>0.5&&hy>0.12?0.0:1.0));/* (the contact shadow: at the floor, fading up walls and the sides of things; none on their tops) */
    x+=gb.rgb*uLPG.z*ao*(wn.y<0.0?mix(0.65,0.62,-wn.y):mix(0.65,0.3,wn.y));/* (the bounce: the ceiling sees the whole floor, a wall half of it, the floor the little the walls and ceiling send back) */
    vec4 cv=texture2D(uLPMap,q+vec2(0.5,0.5));if(cv.a<1.9&&cv.r+cv.g+cv.b>0.0005){float d=cv.a;/* (the cove: its ceiling washed from the wall out, and its wall, bright over the ledge and fading down under it) */
      float ce=(1.0-smoothstep(-0.85,-0.4,wn.y))*smoothstep(uLPC.w-0.08,uLPC.w-0.03,hy),pc=(1.0-smoothstep(1.0,2.2,d))/(1.0+d*d/0.25);
      float wa=(1.0-smoothstep(0.25,0.5,abs(wn.y)))*(1.0-smoothstep(0.06,0.16,abs(d-0.35))),ab=smoothstep(uLPC.y-0.02,uLPC.z,hy);
      x+=cv.rgb*uLPC.x*(ce*pc*1.8+wa*(ab*(1.15-0.6*clamp((hy-uLPC.z)/max(uLPC.w-uLPC.z,0.01),0.0,1.0))+(1.0-ab)*0.4*exp(-max(uLPC.y-hy,0.0)/0.55))+smoothstep(0.3,0.6,wn.y)*ab*(1.0-smoothstep(0.15,0.3,d))*0.8);}}/* (and what's up in the cove with the strip, the ledge's top, a blind's box: lit by it) */
  vec3 e=vec3(0.0);if(g>1e-5){float dy=(yL-wp.y)*0.5;vec3 c=t.rgb/g;
  float side=dot(f,vec4(max(wn.x,0.0),max(-wn.x,0.0),max(wn.z,0.0),max(-wn.z,0.0)));
  e=t.rgb*max(wn.y,0.0)*smoothstep(-1.0,0.5,yL-wp.y)+c*side*0.85*pow(1.0+dy*dy,-1.2)+(gi?vec3(0.0):t.rgb*uLPK.y);
  if(uLPK.w>0.01&&wn.y>0.7){vec3 r=reflect(-wv,wn);vec2 F=vec2(f.x-f.y,f.z-f.w)/max(dot(f,vec4(1.0)),1e-4);float s=min(length(F),0.95);vec3 Lv=normalize(vec3(F.x,sqrt(1.0-s*s),F.y));
    e+=c*g*pow(max(dot(r,Lv),0.0),30.0)*uLPK.w*3.0;}
  if(gi)e*=mix(1.0,ao,0.55);}
  return (e+x)*uLPK.x;}
vec3 lpIrr(vec3 wp,vec3 wn,vec3 wv){float a=1.0;return lpIrr(wp,wn,wv,a);}/* (the three-argument reader other shaders call, fabric.js) */
vec4 lpTex(vec2 uv){return texture2D(uLPMap,clamp(uv,vec2(0.001),vec2(0.999))*0.5);}/* (map 1's lamps quarter at a map uv) */
#endif
`;
THREE.ShaderChunk.lights_pars_begin = LP_GLSL + THREE.ShaderChunk.lights_pars_begin.replace('pow( lightDistance, decayExponent )', 'pow( decayExponent > 1.9 ? max( lightDistance, 0.6 ) : decayExponent < 0.0 ? sqrt( lightDistance * lightDistance + 0.9 ) : lightDistance, abs( decayExponent ) )');/* (below 0: a street lamp seen as the globe it is, not a point: lK) *//* (the flat's hard lamps, core.js APTL: full strength out to 60 cm, a bulb's glow, not a white-hot spot on the counter it sits on) */
THREE.ShaderChunk.lights_fragment_end = THREE.ShaderChunk.lights_fragment_end + `
#ifdef MIKO_LP
{mat3 lpR=transpose(mat3(viewMatrix));vec3 lpW=cameraPosition+lpR*geometryPosition;if(uLPK.x>0.0){float lpAO=1.0;reflectedLight.directDiffuse+=BRDF_Lambert(material.diffuseColor)*lpIrr(lpW,normalize(lpR*geometryNormal),normalize(lpR*geometryViewDir),lpAO);reflectedLight.indirectDiffuse*=lpAO;}}
#endif
`;
/* (2026-12-21, the owner: "contact shadows on the furnature so it grounds it / penumbra on the shadows please to soften them": in the flat the
   light map carries every lamp's light on whatever faces up, with its shadow; so the few real point lights there (updateLightPool) give
   only the sides of things their light: their diffuse on a face turned up is left to the map (their highlights stay theirs)) */
{const ch=THREE.ShaderChunk.lights_fragment_begin,a='#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )',re=/(getPointLightInfo\( pointLight, geometryPosition, directLight \);)([\s\S]*?)(RE_Direct\([^;]*\);)/;
  if(ch.includes(a)&&re.test(ch))THREE.ShaderChunk.lights_fragment_begin=ch.replace(a,'float lpPtK=1.0;vec3 lpDD;\n#ifdef MIKO_LP\nif(uLPG.y>0.5){lpPtK=1.0-smoothstep(0.5,0.9,dot(geometryNormal,normalize(viewMatrix[1].xyz)));}\n#endif\n'+a)
    .replace(re,'$1 lpDD=reflectedLight.directDiffuse;$2$3 reflectedLight.directDiffuse=lpDD+(reflectedLight.directDiffuse-lpDD)*lpPtK;');
  else console.warn('[flatgi] lights_fragment_begin not as expected: point lights keep lighting the floor');}

// ---------------------------------------------------------------- helpers
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
export const rand = mulberry32(51477);
export const R=(a,b)=>a+(b-a)*rand();
export const RI=(a,b)=>Math.floor(R(a,b+1));
export const pick=a=>a[Math.floor(rand()*a.length)];
export const chance=p=>rand()<p;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
/* Math.hypot of two numbers, the engine's own arithmetic (V8: both scaled by the larger, sqrt of the squares, scaled back; checked bit for bit)
   without the builtin's argument array: tens of millions of calls at load were ~1.4 GB of garbage */
export function hyp(a,b){a=Math.abs(a);b=Math.abs(b);let m=0;if(a>m)m=a;if(b>m)m=b;if(m===Infinity)return Infinity;if(a!==a||b!==b)return NaN;if(m===0)return 0;const x=a/m,y=b/m;return Math.sqrt(x*x+y*y)*m;}
export const damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
export const smooth=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);};
export function angDiff(a,b){let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d;}
export const V3=THREE.Vector3;
const _e=new THREE.Euler(),_q=new THREE.Quaternion(),_mp=new THREE.Vector3(),_ms=new THREE.Vector3();export const _c=new THREE.Color();
export function mat(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){_e.set(rx,ry,rz,'YXZ');_q.setFromEuler(_e);return new THREE.Matrix4().compose(_mp.set(x,y,z),_q,_ms.set(sx,sy,sz));}/* (compose only reads the two vectors: shared ones, no garbage per call) */
export const S = { publicNames:!MEDIA_.local||/[?&]public\b/.test(typeof location==='undefined'?'':location.search),/* (invented names on any copy that isn't the owner's own; ?public to see them here) */ time:0, dt:0, fogBase:0, raining:true, rainAmt:1, era:1, dev:false, fly:false, npcs:true, hud:true, paused:false, uiOpen:false, viewMul:Q.viewMul, resMul:1, occOn:!Q.low, occEvery:40, impOn:false };/* (viewMul 4 on desktop; shorter on low, quality.js. occOn: what stands behind the houses is not drawn, on but for the low tier since 2026-12-29 (occBox below: a night street from 3.5-4 M triangles to about 1 M, the same picture). impOn: the far impostors, +3.5 ms GPU from high up for ~12 fewer draws. Off) */
/* STEP 2 REALISM (2026-12-23, Step 2 realism, the owner: "Light: HDR environment map, one sun with soft shadows, filmic tone mapping, correct colour space")
   S.noReal: everything of Step 2 off at once (every helper reads it each frame, so it switches without a reload); ?real=0 sets it.
   The light's own switches (reallight.js): S.noTone the filmic curve, S.noEnv the sky's light, S.noSunShadow the small things' sun shadows, S.noHaze the air */
if(typeof location!=='undefined'&&/[?&]real=0(&|$)/.test(location.search))S.noReal=true;
/* (2026-12-23, Step 4 signals, the owner: "Put invented additions on a separate "Alive" layer I can switch off.") S.noAlive: every invented [New]
   reaction off at once, live (signals.js alive()). ?alive=0 sets it, ?alive=1 clears it, else the Settings row's miko.alive */
S.noAlive=false;if(typeof location!=='undefined'){if(/[?&]alive=0(&|$)/.test(location.search))S.noAlive=true;else if(!/[?&]alive=1(&|$)/.test(location.search))try{S.noAlive=localStorage.getItem('miko.alive')==='0';}catch(_){}}
/* a gate in front of every key handler (core.js runs first, so it's the first listener): a scene that holds the keys (the new game's waking, onboard.js) sets S.keyGate(e) → true to swallow one */
addEventListener('keydown', e => { if (S.keyGate && S.keyGate(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

// ---------------------------------------------------------------- shared geometry
export const BOX=new THREE.BoxGeometry(1,1,1);
export const BOXB=new THREE.BoxGeometry(1,1,1).translate(0,0.5,0);
// tree bark: furrowed grey-brown, tiled up trunks and limbs (procedural trees and any tree model without its own bark map)
let BARK=null;export function barkTex(){if(BARK)return BARK;const c=document.createElement('canvas');c.width=128;c.height=256;const q=c.getContext('2d');let sd=29;const rnd=()=>((sd=(sd*16807)%2147483647)/2147483647);
  q.fillStyle='#6a5a4c';q.fillRect(0,0,128,256);for(let i=0;i<900;i++){const v=(60+rnd()*60)|0;q.fillStyle='rgba('+(v+20)+','+(v+8)+','+(v-6)+',0.35)';q.fillRect(rnd()*128,rnd()*256,2+rnd()*5,4+rnd()*14);}
  for(let k=0;k<14;k++){let x=rnd()*128;q.strokeStyle='rgba(28,20,14,0.75)';q.lineWidth=2+rnd()*2.5;q.beginPath();q.moveTo(x,0);for(let y=16;y<=256;y+=16){x+=(rnd()-0.5)*6;q.lineTo(x,y);}q.stroke();}/* the furrows */
  for(let k=0;k<40;k++){const x=rnd()*128,y=rnd()*256;q.strokeStyle='rgba(30,22,16,0.55)';q.lineWidth=1.5;q.beginPath();q.moveTo(x,y);q.lineTo(x+(rnd()-0.5)*10,y+3+rnd()*5);q.stroke();}/* cross cracks */
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,3);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return BARK=t;}
export const CYL=new THREE.CylinderGeometry(1,1,1,8);
export const CYLB=new THREE.CylinderGeometry(1,1,1,8).translate(0,0.5,0);
/* thin posts and pickets (a fence's bars, railings) need no round 8-sided, capped cylinder: a few centimetres across they are a pixel or two, and
   the town has hundreds of thousands of them (3 M triangles, a big share of the load's memory). Batch.add swaps these in by thickness. */
const CYL4=new THREE.CylinderGeometry(1,1,1,4,1,true).rotateY(Math.PI/4).translate(0,0.5,0),CYL6O=new THREE.CylinderGeometry(1,1,1,6,1,true).translate(0,0.5,0);
export const CYL6=new THREE.CylinderGeometry(1,1,1,6);
export const CYL6B=new THREE.CylinderGeometry(1,1,1,6).translate(0,0.5,0);
export const CYL16B=new THREE.CylinderGeometry(1,1,1,16).translate(0,0.5,0);
export const SPH=new THREE.IcosahedronGeometry(1,1);
export const SPH0=new THREE.IcosahedronGeometry(1,0);
/* a full bin bag (2026-12-22): sagging, creased, its neck tied; it was a twenty-sided die */
export const BAGG=(()=>{const P=[[0,-0.86],[0.7,-0.86],[1.0,-0.52],[0.98,-0.1],[0.72,0.42],[0.34,0.76],[0.1,0.92],[0.24,1.14]].map(q=>new THREE.Vector2(q[0],q[1])),g=new THREE.LatheGeometry(P,11),a=g.attributes.position;
  for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),t=Math.atan2(z,x),k=1+(y>-0.8&&y<0.8?0.11*Math.sin(t*3+y*2.3)+0.08*Math.sin(t*5-y*4):0);a.setXYZ(i,x*k,y+(y>0.3&&y<1?0.05*Math.sin(t*2):0),z*k);}g.computeVertexNormals();return g;})();
export const SPH2=new THREE.SphereGeometry(1,16,10);
export const HEMI=new THREE.SphereGeometry(1,16,8,0,TAU,0,PI/2);
export const PLANE=new THREE.PlaneGeometry(1,1);
export const CONE=new THREE.ConeGeometry(1,1,6);
export const CONEB=new THREE.ConeGeometry(1,1,6).translate(0,0.5,0);
export const CONE4B=new THREE.ConeGeometry(0.7071,1,4).rotateY(PI/4).translate(0,0.5,0);
export const HIPB=new THREE.CylinderGeometry(0.4243,0.7071,1,4,1).rotateY(PI/4).translate(0,0.5,0);
export const TORUS=new THREE.TorusGeometry(1,0.06,6,24);

// ---------------------------------------------------------------- renderer + post
export const canvas=document.getElementById('c');
/* (60 fps round 3, 2026-11-30: the canvas opaque. three.js always asks the browser for a see-through canvas (alpha), so every frame the
   page's compositor blended the whole 2880×1620 picture over the page behind it; the picture is opaque everywhere (the compositor writes
   alpha 1), so the context is made here without alpha, and without the stencil nothing uses. The depth stays: hand renders of the scene to
   the screen need it. ?canvasalpha: three's own context, as before) */
const _ctx=/[?&]canvasalpha/.test(location.search)?null:(()=>{try{return canvas.getContext('webgl2',{alpha:false,depth:true,stencil:false,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});}catch(e){return null;}})();
export const renderer=new THREE.WebGLRenderer(_ctx?{canvas,context:_ctx,antialias:false,powerPreference:'high-performance'}:{canvas,antialias:false,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.setPixelRatio(1);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();S.glLost=(S.glLost||0)+1;},false);/* (from the start: a GPU lost while the town builds is caught by main.js once it is up) */
/* low (phones): every image or canvas texture goes to the GPU at most Q.texCap on its long side (three.js draws it down as it uploads, redraws
   included). The big painted atlases (2048×4096) were 32 MB each there, and a phone's tab is killed long before a desktop's */
if(Q.texCap){renderer.capabilities.maxTextureSize=Math.min(renderer.capabilities.maxTextureSize,Q.texCap);const cw=console.warn;console.warn=function(m){if(typeof m==='string'&&(m.startsWith('THREE.WebGLRenderer: Texture has been resized')||m.startsWith('THREE.WebGLRenderer: Image in DataTexture is too big')))return;/* (data textures can't be drawn down: they go up as they are, as before) */return cw.apply(console,arguments);};}
/* the light map's samplers (uLPMap 14, uLPMap2 15) are set by hand in syncCurve, once a frame: a program linked during a frame drew that frame
   with both at unit 0, beside the façades' texture arrays or the target being drawn into (WebGL refuses the draw: "two textures of different
   types", "feedback loop"). Now set the first time each program is used */
{const gl=renderer.getContext(),up=gl.useProgram.bind(gl),seen=new WeakSet();gl.useProgram=function(p){up(p);if(p&&!seen.has(p)){seen.add(p);const a=gl.getUniformLocation(p,'uLPMap');if(a){gl.uniform1i(a,14);const b=gl.getUniformLocation(p,'uLPMap2');if(b)gl.uniform1i(b,S.lpOld?13:15);}}};}
export const scene=new THREE.Scene();
/* each render brings every matrix in the scene up to date; a hidden top-level set (NPCs out of range, the flat while you are
   outside, spare models) is left until it is shown again, when its matrices are refreshed before it is drawn */
scene.updateMatrixWorld=function(force){if(this.matrixAutoUpdate)this.updateMatrix();if(this.matrixWorldNeedsUpdate||force){this.matrixWorld.copy(this.matrix);this.matrixWorldNeedsUpdate=false;force=true;}
  const ch=this.children;for(let i=0,l=ch.length;i<l;i++){const c=ch[i];if(c.visible===false&&!force)continue;if(c.matrixWorldAutoUpdate===true||force===true)c.updateMatrixWorld(force);}};
/* the root itself never moves: with its own matrix left alone it no longer forces every child's world matrix each frame, so the skip above
   actually happens (it was forced through every frame: ~2.5 ms of the frame went to hidden sets) */
scene.matrixAutoUpdate=false;
export const FOG_COL=new THREE.Color(0.075,0.088,0.11);// cold winter haze
scene.fog=new THREE.FogExp2(FOG_COL,S.fogBase);
/* what only adds light fades to nothing in the fog, not to the fog's colour (2026-12-27: on a foggy night a beam came out as a white slab) */
{const f=THREE.Material.prototype.setValues;THREE.Material.prototype.setValues=function(v){f.call(this,v);if(v&&v.blending===THREE.AdditiveBlending&&!this.isRawShaderMaterial)this.defines={...(this.defines||{}),MIKO_FOGADD:''};};
  THREE.ShaderChunk.fog_fragment=THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );','#ifdef MIKO_FOGADD\n\t\tgl_FragColor.rgb *= 1.0 - fogFactor;\n\t#else\n\t\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );\n\t#endif');}
export const fogD={value:S.fogBase};
export const camera=new THREE.PerspectiveCamera(62,1,0.05,5200);// far enough for the airliner turning behind Mount Royal
export const uTime={value:0};
/* one wind for the town (wow.js steers it): xy its heading on the ground (unit), z its strength (0.5 the old fixed breeze, so with it off nothing moves
   differently), w the flags' wave phase (it runs faster in a gust). Flags, swaying props, the realtrees' crowns, rain, snow, steam and leaves read it */
export const uWind={value:new THREE.Vector4(0.8,0.6,0.5,0)};export const WIND={x:0.8,z:0.6,s:0.5};
export const pointScale={value:400};
export const ERAS=[
  {name:'2001 · PS2 ERA',pix:3.2,dither:1.0,levels:28,bloom:0.9},
  {name:'2004 · LATE-GEN',pix:1.6,dither:0.7,levels:52,bloom:1.0},
  {name:'MODERN · 1:1',pix:1,dither:0.0,levels:255,bloom:1.1},
];
const rtOpt={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
const sceneRT=new THREE.WebGLRenderTarget(4,4,{...rtOpt,depthBuffer:true});sceneRT.depthTexture=new THREE.DepthTexture(4,4);sceneRT.depthTexture.type=THREE.UnsignedIntType;
export const sceneDepth=()=>sceneRT.depthTexture;/* (pickline.js: its line only where the thing is in sight) */
const blA=new THREE.WebGLRenderTarget(4,4,{...rtOpt,depthBuffer:false});
const blB=new THREE.WebGLRenderTarget(4,4,{...rtOpt,depthBuffer:false});
const postScene=new THREE.Scene(),postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const triGeo=new THREE.BufferGeometry();
triGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
triGeo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
const VQ=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`;
/* the bright pass. By day (day: a daylight look, or S.dayK from the sky) the sunlit walls and the sky were blooming white, almost blinding:
   then the threshold rises, the glow is cut by a third, and only what is far brighter than its surroundings (a lamp, a sign, the sun's
   glint) blooms, not a broad bright wall. Night unchanged (2026-11-30) */
const brightMat=new THREE.ShaderMaterial({uniforms:{t:{value:null},px:{value:new THREE.Vector2()},day:{value:0}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D t;uniform vec2 px;uniform float day;varying vec2 vUv;
  float mx(vec3 c){return max(c.r,max(c.g,c.b));}
  void main(){vec3 c=vec3(0.);c+=texture2D(t,vUv+px*vec2(-1.,-1.)).rgb;c+=texture2D(t,vUv+px*vec2(1.,-1.)).rgb;c+=texture2D(t,vUv+px*vec2(-1.,1.)).rgb;c+=texture2D(t,vUv+px*vec2(1.,1.)).rgb;c=clamp(c*0.25,vec3(0.),vec3(64.));/* (one dot that is no number at all was spread into a black box by the blur) */
  float l=mx(c),k=smoothstep(mix(0.62,0.9,day),mix(1.5,2.1,day),l);
  if(day>0.01){float la=0.;for(int i=0;i<8;i++){float a=float(i)*0.7854;la+=mx(texture2D(t,vUv+px*12.*vec2(cos(a),sin(a))).rgb);}la*=0.125;
    k*=mix(1.,0.15+0.85*smoothstep(0.08,0.5,l-la),day)*(1.-0.35*day);}
  gl_FragColor=vec4(c*k,1.);}`});
const blurMat=new THREE.ShaderMaterial({uniforms:{t:{value:null},dir:{value:new THREE.Vector2()}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D t;uniform vec2 dir;varying vec2 vUv;
  void main(){vec3 c=texture2D(t,vUv).rgb*0.227;c+=texture2D(t,vUv+dir*1.38).rgb*0.316;c+=texture2D(t,vUv-dir*1.38).rgb*0.316;c+=texture2D(t,vUv+dir*3.23).rgb*0.07;c+=texture2D(t,vUv-dir*3.23).rgb*0.07;gl_FragColor=vec4(c,1.);}`});
/* THE SUN'S SHAFTS (2026-12-21, the owner: "volumetric lighting through the trees"): drawn at a quarter size after the glow, into the glow's spare
   target (blB). From each point the light is gathered on the way to the sun across the picture: open sky round the sun lights the way, buildings
   and leaves stop it, so the sun seen through a crown's gaps throws rays and one behind a roof throws none; the more leaves on the way, the
   stronger they are (they belong to the trees). r the light, g the leaves met. The compositor lays them on (natL) */
const rayMat=new THREE.ShaderMaterial({uniforms:{tS:{value:null},tD:{value:null},sunUV:{value:new THREE.Vector2()},asp:{value:1},cnear:{value:0.05},cfar:{value:4000}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D tS,tD;uniform vec2 sunUV;uniform float asp,cnear,cfar;varying vec2 vUv;
  float lin(vec2 uv){float d=texture2D(tD,uv).r;return cnear*cfar/(cfar-d*(cfar-cnear));}
  void main(){vec2 dl=sunUV-vUv;float L=length(dl*vec2(asp,1.0));vec2 st=dl*min(1.0,1.1/max(L,1e-3))/32.0;
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));vec2 q=vUv+st*j;float s=0.0,fo=0.0,w=1.0,ws=0.0;
    for(int i=0;i<32;i++){vec2 qc=clamp(q,0.001,0.999),dq=(q-sunUV)*vec2(asp,1.0);float d=lin(qc);if(d>cfar*0.5)s+=w*exp(-dot(dq,dq)*14.0);else if(d<260.0){vec3 c=texture2D(tS,qc).rgb;fo+=step(c.b*1.12,c.g)*step(c.r*0.8,c.g)*w;}ws+=w;w*=0.97;q+=st;}
    float f=fo/ws;gl_FragColor=vec4(min(s/ws*2.5,1.0)*mix(0.45,1.0,smoothstep(0.02,0.2,f)),f,0.0,1.0);}`});
/* THE CONTACT SHADOW (2026-12-22, light and finish): half the picture's size, from its depth alone. Nine looks round each point, half a metre out and a little
   more far off, count what stands over it (a wall's foot, a wheel, a cornice, a door's reveal); then one blur that keeps to its own depth. r the light
   left, g and b the depth (log), so the compositor takes it up without a halo (natL aoAt) */
const aoT=()=>new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,generateMipmaps:false}),aoA=aoT(),aoB=aoT();
const AO_VP=`uniform sampler2D tD;uniform vec2 px;uniform float cnear,cfar,tanH;varying vec2 vUv;
  float lin(vec2 uv){float d=texture2D(tD,uv).r;return cnear*cfar/(cfar-d*(cfar-cnear));}
  vec3 vp(vec2 uv){uv=(floor(uv/px-0.25)+0.5)*px;/* (a half-size pixel's middle falls between two depth rows: always read the same one, or the road shows bands) */float d=lin(uv);return vec3((uv*2.0-1.0)*vec2(tanH*px.y/px.x,tanH)*d,-d);}`;
/* (Step 2, the light: a = the sun's own shadows of the small things, the screen-space ones. From each point toward the sun (sunV, in the view),
   twelve looks along the ray, closer together near the start, each laid on the picture's depth: something nearer the lens than the ray, and not
   much nearer (it stands in front, it has a back), takes the sun. ssK: x on, y the ray's length (m), z how thick a thing counts as (m), w how far
   out (m). The blur after keeps to its depth, so the shadow's edge stays soft and grainless) */
/* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") the sun map (sunmap.js): tSs what stands still, tSm what moves, each a depth picture from the sun, wS and wM the world into them, mSs and mSm
   the view into them (set as the shade is drawn). smK: x and y how much of each, z and w where they fade out (m); smP: xy a texel of the still one, zw of the moving one
   (parts of the picture). */
export const SUNM={on:false,tSs:{value:null},tSm:{value:null},mSs:{value:new THREE.Matrix4()},mSm:{value:new THREE.Matrix4()},smK:{value:new THREE.Vector4()},smP:{value:new THREE.Vector4()},wS:new THREE.Matrix4(),wM:new THREE.Matrix4(),px:[0,0,0,0],ff:{value:0},atlas:null};
const aoMat=new THREE.ShaderMaterial({uniforms:{tD:{value:null},px:{value:new THREE.Vector2(1,1)},cnear:{value:0.05},cfar:{value:4000},tanH:{value:0.6},sunV:{value:new THREE.Vector3(0,1,0)},ssK:{value:new THREE.Vector4()}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:AO_VP+`uniform vec3 sunV;uniform vec4 ssK;
  #ifdef SUNMAP
  uniform highp sampler2DShadow tSs,tSm;uniform highp mat4 mSs,mSm;uniform vec4 smK,smP;
  /* nine looks in a square, each already the card's own blend of four texels: an even soft edge that stays put (no grain to crawl), a little wider far off where
     a half-size pixel covers more ground */
  /* far off the ground is seen almost edge on, and one pixel of this half-size picture is a metre of it from front to back: looked at in one spot, a lamppost's
     long shadow under a low sun came out as a row of dashes. W: that pixel's length on the ground (on the plane of N); where it is longer than the square of
     looks, they are laid along it instead, so a thin shadow is evenly pale and a broad one stays whole */
  vec3 foot(vec3 P,vec3 N){vec3 D=P/max(-P.z,1e-3),h=vec3(0.0,2.0*tanH*px.y,0.0);float k=dot(P,N),a=dot(D+h,N),b=dot(D-h,N);if(a*b<=0.0||abs(a)<1e-4||abs(b)<1e-4)return vec3(0.0);vec3 w=(D+h)*(k/a)-(D-h)*(k/b);float l=length(w);return w*min(1.0,3.0/max(l,1e-4));}
  float sunHit(vec3 P,vec3 N,float d){vec3 o=P+N*(0.035+d*0.0012)+sunV*0.02,W=foot(P,N);float r=0.9+d*0.028,s=0.0,m=0.0;vec3 q=(mSs*vec4(o,1.0)).xyz;vec2 e=smP.xy*r;
    if(smK.x>0.002&&q.x>0.002&&q.y>0.002&&q.x<0.998&&q.y<0.998&&q.z<1.0){vec3 g=mat3(mSs)*W;if(length(g.xy/smP.xy)>4.5){for(int i=0;i<8;i++)s+=textureLod(tSs,q+g*((float(i)+0.5)/8.0-0.5)*1.25,0.0);s=(1.0-s/8.0)*smK.x;}else{
      float c=textureLod(tSs,q,0.0);for(int i=0;i<4;i++)s+=textureLod(tSs,vec3(q.xy+vec2((i&1)*2-1,(i>>1)*2-1)*e,q.z),0.0);
      /* (middle and corners all in the sun, or all out of it, nearly everywhere: the other four would say the same) */
      float a=s+c;if(a<0.001||a>4.999)s=a*3.2;else{s+=c*4.0;for(int i=0;i<4;i++)s+=2.0*textureLod(tSs,vec3(q.xy+(i<2?vec2(i*2-1,0):vec2(0,i*2-5))*e,q.z),0.0);}s=(1.0-s/16.0)*smK.x;}}
    if(smK.y>0.002){q=(mSm*vec4(o,1.0)).xyz;if(q.x>0.002&&q.y>0.002&&q.x<0.998&&q.y<0.998&&q.z<1.0){vec3 g=mat3(mSm)*W;if(length(g.xy/smP.zw)>4.5){for(int i=0;i<6;i++)m+=textureLod(tSm,q+g*((float(i)+0.5)/6.0-0.5)*1.25,0.0);}else{e=smP.zw*r*0.8;m=textureLod(tSm,q,0.0)*2.0;for(int i=0;i<4;i++)m+=textureLod(tSm,vec3(q.xy+vec2((i&1)*2-1,(i>>1)*2-1)*e,q.z),0.0);}m=(1.0-m/6.0)*smK.y*(1.0-smoothstep(36.0,44.0,d));}}
    return max(s,m)*(1.0-smoothstep(smK.z,smK.w,d));}
  #define SSN 9
  #define SSJ (0.35+0.3*j2)
  #else
  #define SSN 14
  #define SSJ j2
  #endif
  void main(){vec3 P=vp(vUv);float d=-P.z;if(d>92.0){gl_FragColor=vec4(1.0);return;}
    vec3 pr=vp(vUv+vec2(px.x,0.0)),pl=vp(vUv-vec2(px.x,0.0)),pu=vp(vUv+vec2(0.0,px.y)),pd=vp(vUv-vec2(0.0,px.y));
    vec3 N=normalize(cross(abs(pr.z-P.z)<abs(P.z-pl.z)?pr-P:P-pl,abs(pu.z-P.z)<abs(P.z-pd.z)?pu-P:P-pd));
    float R=0.45+d*0.02,rp=min(R*0.5/(tanH*d),0.11),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))),oc=0.0;
    for(int i=0;i<9;i++){float r=(float(i)+0.35+j*0.6)/9.0,a=j*6.2832+float(i)*2.39996;vec3 v=vp(vUv+vec2(cos(a)*px.x/px.y,sin(a))*rp*r)-P;float vv=dot(v,v);
      oc+=max(dot(v,N)/sqrt(vv+1e-5)-0.16-d*0.002,0.0)*max(1.0-vv/(R*R),0.0);}/* (nothing under nine degrees counts: a road's own waves aren't a corner) */
    float sv=1.0;if(ssK.x>0.5&&d<ssK.w&&dot(N,sunV)>0.02){float j2=fract(j*7.31+0.37),oz=0.0;vec3 o=P+N*(0.03+d*0.0015);vec2 sc=vec2(tanH*px.y/px.x,tanH);
      for(int i=0;i<SSN;i++){float t=(float(i)+SSJ)/float(SSN);t=0.04+t*t*ssK.y;vec3 q=o+sunV*t;if(q.z>-0.1)break;vec2 u=q.xy/(-q.z)/sc*0.5+0.5;if(u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0)break;
        float dz=-q.z-lin(u),th=ssK.z+t*0.08+d*0.006;oz=max(oz,smoothstep(0.012+d*0.0015,0.05+d*0.003,dz)*(1.0-smoothstep(th*0.6,th,dz))*(1.0-0.55*t/ssK.y));if(oz>0.99)break;}/* (fainter the farther from what casts it: the edge widens and pales as a real one does) */
      sv=1.0-oz*(1.0-smoothstep(ssK.w*0.7,ssK.w,d));}
    #ifdef SUNMAP
    if(d<smK.w&&dot(N,sunV)>0.02)sv=min(sv,1.0-sunHit(P,N,d));
    #endif
    float z=clamp((log2(max(d,0.05))+4.4)/16.0,0.0,1.0)*255.0;gl_FragColor=vec4(clamp(1.0-oc*0.27,0.0,1.0),floor(z)/255.0,fract(z),sv);}`});
/* (the same pass with the sun map in it, sunmap.js: its own program, so the pass without it is the old one to the letter) */
const aoMatS=new THREE.ShaderMaterial({uniforms:{...aoMat.uniforms,tSs:SUNM.tSs,tSm:SUNM.tSm,mSs:SUNM.mSs,mSm:SUNM.mSm,smK:SUNM.smK,smP:SUNM.smP},defines:{SUNMAP:1},vertexShader:VQ,depthTest:false,depthWrite:false,fragmentShader:aoMat.fragmentShader});
const aoBl=new THREE.ShaderMaterial({uniforms:{t:{value:null},sk:{value:0}},vertexShader:VQ,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D t;uniform float sk;varying vec2 vUv;
  void main(){ivec2 p=ivec2(gl_FragCoord.xy),mx=textureSize(t,0)-1;vec4 c=texelFetch(t,p,0);float z=c.g+c.b/255.0,s=c.r,a=c.a,w=1.0;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec4 q=texelFetch(t,clamp(p+ivec2(x,y),ivec2(0),mx),0);float k=exp(-abs(q.g+q.b/255.0-z)*420.0);s+=q.r*k;a+=q.a*k;w+=k;}
    gl_FragColor=vec4(s/w,c.gb,mix(a/w,c.a,sk));}`});/* (sk: with the sun map on, its shadows come in soft already: most of this blur is left off them, or a passer-by's, a few pixels thick across the square, washes out) *//* (Step 2: the sun shadows' alpha blurred with it) */
export const AOSS=new THREE.Vector4();/* (Step 2: aoMat ssK, set by reallight.js: zero, none) */
function aoPass(){const N=NATU;if(!(N.aoK.value.x>0.01)||N.natK.value.x<0.001)return;const dv=view.W>2200?3:2,w=Math.max(2,Math.ceil(view.W/dv)),h=Math.max(2,Math.ceil(view.H/dv));if(aoA.width!==w||aoA.height!==h){aoA.setSize(w,h);aoB.setSize(w,h);}
  const u=aoMat.uniforms;u.tD.value=sceneRT.depthTexture;u.px.value.set(1/sceneRT.width,1/sceneRT.height);u.cnear.value=camera.near;u.cfar.value=camera.far;u.tanH.value=Math.tan(camera.fov*Math.PI/360);
  u.ssK.value.copy(AOSS);if(AOSS.x>0.5)u.sunV.value.copy(compMat.uniforms.sunW.value).transformDirection(camera.matrixWorldInverse);/* (Step 2: the small things' sun shadows, reallight.js sets AOSS) */
  const sm=SUNM.on&&AOSS.x>0.5;if(sm){SUNM.mSs.value.multiplyMatrices(SUNM.wS,camera.matrixWorld);SUNM.mSm.value.multiplyMatrices(SUNM.wM,camera.matrixWorld);}/* (sunmap.js: the view into the sun's pictures, from the camera this frame was drawn with) */
  postQuad.material=sm?aoMatS:aoMat;renderer.setRenderTarget(aoA);renderer.render(postScene,postCam);postQuad.material=aoBl;aoBl.uniforms.t.value=aoA.texture;aoBl.uniforms.sk.value=sm?0.7:0;renderer.setRenderTarget(aoB);renderer.render(postScene,postCam);N.tAO.value=aoB.texture;}
/* SOFT EDGES (2026-12-22): the town is drawn without the card's own smoothing, so roofs, railings and window bars came out in steps. In Human vision, the look
   closest to a photograph, the finished picture is gone over once: where the brightness turns sharply the edge is found and followed a few pixels
   either way (FXAA's idea). The drawn and pixel looks keep their hard lines: they are their style */
const aaRT=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false});
const aaMat=new THREE.ShaderMaterial({uniforms:{t:{value:aaRT.texture},px:{value:new THREE.Vector2(1,1)}},vertexShader:VQ,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D t;uniform vec2 px;varying vec2 vUv;
  float L(vec2 o){return dot(texture2D(t,vUv+o*px).rgb,vec3(0.299,0.587,0.114));}
  void main(){vec3 c=texture2D(t,vUv).rgb;float m=dot(c,vec3(0.299,0.587,0.114)),n=L(vec2(0.0,1.0)),s=L(vec2(0.0,-1.0)),e=L(vec2(1.0,0.0)),w=L(vec2(-1.0,0.0));float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),r=hi-lo;
    if(r<max(0.03,hi*0.1)){gl_FragColor=vec4(c,1.0);return;}
    float ne=L(vec2(1.0)),nw=L(vec2(-1.0,1.0)),se=L(vec2(1.0,-1.0)),sw=L(vec2(-1.0));
    float sb=clamp(abs((2.0*(n+s+e+w)+ne+nw+se+sw)/12.0-m)/r,0.0,1.0);sb=sb*sb*(3.0-2.0*sb);sb*=sb*0.8;
    bool hz=(abs(n+s-2.0*m)*2.0+abs(ne+se-2.0*e)+abs(nw+sw-2.0*w))>=(abs(e+w-2.0*m)*2.0+abs(ne+nw-2.0*n)+abs(se+sw-2.0*s));
    float a=hz?n:e,b=hz?s:w,ga=abs(a-m),gb=abs(b-m);float sd=ga>=gb?1.0:-1.0,g=max(ga,gb)*0.25,av=0.5*(m+(ga>=gb?a:b));vec2 st=hz?vec2(0.0,sd):vec2(sd,0.0),al=hz?vec2(1.0,0.0):vec2(0.0,1.0);
    vec2 b0=st*0.5;float dp=0.0,dn=0.0,vp=0.0,vn=0.0;bool ep=false,en=false;float q=1.0;
    for(int i=0;i<7;i++){if(!ep){dp+=q;vp=L(b0+al*dp)-av;ep=abs(vp)>=g;}if(!en){dn+=q;vn=L(b0-al*dn)-av;en=abs(vn)>=g;}if(ep&&en)break;q=i<2?1.0:i<4?1.5:3.0;}
    bool pn=dp<dn;float ds=min(dp,dn),of=0.0;if(((pn?vp:vn)<0.0)!=(m-av<0.0))of=0.5-ds/(dp+dn);
    gl_FragColor=vec4(texture2D(t,vUv+st*max(of,sb)*px).rgb,1.0);}`});
const AAM={38:1};
// Art styles (P cycles). Duotones à la Despelote at different strengths (mixed with the real colours),
// the painted ink-and-paper look, and a classic cold winter grade.
export const PALETTES=[
  {dark:[0.09,0.16,0.52],light:[1.0,0.58,0.2]},   // navy & sodium orange
  {dark:[0.36,0.05,0.34],light:[0.84,0.83,0.95]}, // plum & lilac
  {dark:[0.1,0.27,0.16],light:[0.95,0.89,0.7]},   // pine & cream
  {dark:[0.42,0.1,0.26],light:[0.95,0.8,0.86]},   // wine & blush
  {dark:[0.08,0.09,0.13],light:[0.9,0.92,0.95]},  // ink & snow
  {dark:[0.22,0.12,0.07],light:[0.97,0.89,0.72]}, // sepia
  {dark:[0.04,0.24,0.3],light:[1.0,0.73,0.56]},   // dawn teal & peach
  {dark:[0.05,0.08,0.22],light:[1.0,0.84,0.5]},   // midnight & gold
  {dark:[0.32,0.02,0.05],light:[1.0,0.92,0.84]},  // Five Roses: neon red & flour white
  {dark:[0.1,0.14,0.25],light:[0.88,0.92,0.98]},  // Source: steel letters & silver
];
export const STYLES=[
  {name:'MIKO · painted night (main)',mode:5,pal:0,mix:0.18,fig:0.55,off:1},
  {name:'FROZEN TIME · everything stops but Miko',mode:27,pal:0,mix:0,fig:0,vibe:'frozen',off:1},
  {name:'NUIT CLAIRE · navy & sodium orange, soft',mode:5,pal:0,mix:0.3,fig:0.35,tod:'nuit'},/* (2026-11-30: by day the two-tone print, everyone white with a black line, its colours by the hour and the district; by night navy and sodium orange as before: applyTOD) */
  {name:'ONE BIT · ink & paper, dithered',mode:15,pal:0,mix:0,fig:0,vibe:'moon',pix:2,alts:5,off:1},
  {name:'BIOLUMINESCENT · the night glows back',mode:28,pal:0,mix:0,fig:0,vibe:'bio',off:1},
  {name:'COSMOS · fairy dust, star lights, a black hole',mode:16,pal:0,mix:0,fig:0,vibe:'cosmos',alts:2,altSet:[null,{mode:29,vibe:'alien'}],off:1},
  {name:'GOLDEN HOUR · sunrise, the golden hour, sunset, a warm night',mode:17,pal:0,mix:0,fig:0,vibe:'sun',tod:'sun',off:1},/* (2026-11-30, round 3: no pair now: the golden hour is the clock's, every look's, the last hour before sunset: applyTOD GOLDK) *//* (2026-11-30: Sunset / Sunrise folded in: its world follows the sun, VP sun is rebuilt each frame from sunrise, golden, sunset and warm night: applyTOD) */
  {name:'SUNSET / SUNRISE · the sun on the rim of the world, going down or coming up',mode:17,pal:0,mix:0,fig:0,vibe:'sunset',alts:2,altSet:[null,{mode:31,vibe:'sunrise'}],off:1},/* (2026-11-30: one with Golden hour) *//* (was MORNING RISE: the sunrise stays its other look; the sunset is Golden hour's shader with the sun right down on the horizon) */
  {name:'SUNKEN · the old town under the sea',mode:19,pal:0,mix:0,fig:0,vibe:'sunken',alts:2,altSet:[null,{mode:32,vibe:'clouds'}],off:1},
  {name:'BLOSSOM · a pastel toy town in stop-motion',mode:20,pal:0,mix:0,fig:0,vibe:'blossom',off:1},
  {name:'SEASONS · winter, spring, summer, fall',mode:21,pal:0,mix:0,fig:0,vibe:'snow',alts:4,altSet:[null,{mode:34,vibe:'spring'},{mode:39,vibe:'summer'},{mode:33,vibe:'autumn'}],lab:1},/* (was WINTER; the only pair whose looks bring their own weather: snow, spring showers, falling leaves) *//* (2026-11-30, round 4, the owner: "get rid of seasons, put it in the dev settings": out of the case, in the Lab (lab:1, dev only) with its four looks; the town's own seasons still turn at dawn) */
  {name:'SILENT FILM · 1925, sixteen frames a second',mode:22,pal:0,mix:0,fig:0,vibe:'film',off:1},
  {name:'CHROME · a city of mirrors',mode:23,pal:0,mix:0,fig:0,vibe:'dawn',alts:2,altSet:[null,{vibe:'rainmirror'}],off:1},
  {name:'STARRY NIGHT · Van Gogh\'s sky over the town',mode:5,pal:0,mix:0.3,fig:0.35,vibe:'starry',tod:'starry'},/* (2026-12-12, the owner: "too saturated. make it have the Nuit claire vibe but with the paintings in the sky. make the colours slightly different": the town drawn as Nuit claire is, its own inks (STARK), the painted sky kept, a little calmer: sny; Nuit claire's own sampling, the pixel grid broke its lines into noise) *//* (2026-12-06, the owner: "more pixelated and not blurry. and gray": a coarser grid, no glow, its own colours rich) *//* (2026-12-01, round 5: in pixels, the default's pixels laid over its own look) *//* (2026-11-30, round 4: Lantern night went, the owner didn't want it) */
  {name:'NO GLASSES · a dog\'s eyes',mode:35,pal:0,mix:0,fig:0,fov:16,pix:3,pss:2,tod:'dog',mask:1},/* (2026-12-06: the figure mask on, so the people stand out: fig4) *//* (2026-12-01, round 5: the default is the dog's eyes in pixels: Pixel's pipeline, pss twice the grid, no dither, the far town into the air) *//* (Miko's own view, what a new game starts with: blue and yellow, soft far off, a little more in the dark, a wider view) */
  {name:'RED · the whole town under a red moon',mode:25,pal:0,mix:0,fig:0,vibe:'neon',alts:2,altSet:[null,{vibe:'blackout'}],off:1},
  {name:'CYBERPUNK · LED towers like Chongqing, the old port in neon',mode:37,pal:0,mix:0,fig:0,vibe:'cyber',mask:1,off:1},/* (was ECHO: the sonar pulses belonged to its vibe and stay retired with it) */
  {name:'TINY PLANET · a sunny cel-shaded day on a little round world',mode:12,pal:0,mix:0,fig:0,vibe:'tiny',fov:18,curve:0.0085,alts:2,altSet:[null,{curve:-0.0045}],off:1},/* a whole other vibe: daylight, teal sky, ink lines, a fisheye globe; flipped, the ground curves up and the town wraps over your head */
  /* the Lab: twenty experiments, always there to try, never found, never counted (lab:1). Their pictures are drawn by labMat (modes 100+) */
  {name:'BLUEPRINT · lab',mode:100,pal:0,mix:0,fig:0,vibe:'paper',lab:1},
  {name:'RISO · lab',mode:101,pal:0,mix:0,fig:0,vibe:'dusk',lab:1},
  {name:'STAINED GLASS · lab',mode:102,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'WOODBLOCK · lab',mode:103,pal:0,mix:0,fig:0,vibe:'paper',lab:1},
  {name:'THERMAL · lab',mode:104,pal:0,mix:0,fig:0,vibe:'night',mask:1,lab:1},
  {name:'NIGHT VISION · lab',mode:105,pal:0,mix:0,fig:0,vibe:'night',mask:1,lab:1},
  {name:'TERMINAL · lab',mode:106,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'WATERCOLOUR · lab',mode:107,pal:0,mix:0,fig:0,vibe:'wash',lab:1},
  {name:'CHARCOAL · lab',mode:108,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'NEON NOIR · lab',mode:109,pal:0,mix:0,fig:0,vibe:'noir',lab:1},
  {name:'POINTILLISM · lab',mode:110,pal:0,mix:0,fig:0,vibe:'seurat',lab:1},
  {name:'AURORA · lab',mode:111,pal:0,mix:0,fig:0,vibe:'aurora',lab:1},
  {name:'CUT-OUTS · lab',mode:112,pal:0,mix:0,fig:0,vibe:'paper',lab:1,tod:'cut',mask:1},
  {name:'MONDRIAN · lab',mode:113,pal:0,mix:0,fig:0,vibe:'paper',lab:1},
  {name:'INFRARED · lab',mode:114,pal:0,mix:0,fig:0,vibe:'ir',lab:1},
  {name:'GLITCH · lab',mode:115,pal:0,mix:0,fig:0,vibe:'night',lab:1},
  {name:'MINIATURE · lab',mode:116,pal:0,mix:0,fig:0,vibe:'tiny',lab:1},
  {name:'NIGHTHAWKS · lab',mode:117,pal:0,mix:0,fig:0,vibe:'hopper',lab:1},
  {name:'SNOW GLOBE · lab',mode:118,pal:0,mix:0,fig:0,vibe:'snownight',curve:0.0085,fov:10,lab:1},
  {name:'SYNTHWAVE · lab',mode:119,pal:0,mix:0,fig:0,vibe:'synth',lab:1},
  /* the Lab's second shelf: twenty more, real media and old processes (modes 120–139, drawn by labMat2) */
  {name:'SUMI-E · lab',mode:120,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'ETCHING · lab',mode:121,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'LINOCUT · lab',mode:122,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'CYANOTYPE · lab',mode:123,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'DAGUERREOTYPE · lab',mode:124,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'IMPASTO · lab',mode:125,pal:0,mix:0,fig:0,vibe:'night',lab:1},
  {name:'PASTEL · lab',mode:126,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'POSTER · lab',mode:127,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'COMIC · lab',mode:128,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'LIGNE CLAIRE · lab',mode:129,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'NOCTURNE · lab',mode:130,pal:0,mix:0,fig:0,vibe:'nocturne',lab:1},
  {name:'MOSAIC · lab',mode:131,pal:0,mix:0,fig:0,vibe:'moon',mask:1,lab:1},
  {name:'STIPPLE · lab',mode:132,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'CROSS-STITCH · lab',mode:133,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'CHALKBOARD · lab',mode:134,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'SCRATCHBOARD · lab',mode:135,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'POLAROID · lab',mode:136,pal:0,mix:0,fig:0,vibe:'night',lab:1},
  {name:'PENCIL · lab',mode:137,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'RED CHALK · lab',mode:138,pal:0,mix:0,fig:0,vibe:'moon',lab:1},
  {name:'GOLD LEAF · lab',mode:139,pal:0,mix:0,fig:0,vibe:'night',mask:1,lab:1},
  /* OG: the very first glasses, the art filters from before the worlds, as they were on 2026-10-09 (og:1, always there like the Lab, never counted; modes 200+, drawn by ogMat) */
  {name:'MIKO · og',mode:205,pal:0,mix:0.18,fig:0.55,og:1},
  {name:'MINUIT · og',mode:202,pal:7,mix:0.3,fig:0.6,og:1},
  {name:'ZINE · og',mode:208,pal:0,mix:0,fig:0.55,pix:1.6,og:1},
  {name:'PIXEL NOIR · og',mode:210,pal:0,mix:0,fig:0.1,pix:4.5,og:1},
  {name:'CRAYON · og',mode:211,pal:0,mix:0,fig:0.2,pix:1.6,og:1},
  {name:'NUIT CLAIRE · og',mode:202,pal:0,mix:0.2,fig:0.5,og:1},
  {name:'NUIT · og',mode:202,pal:0,mix:0.45,fig:0.8,og:1},
  {name:'VIEUX-PORT · og',mode:202,pal:1,mix:1.0,fig:1,og:1},
  {name:'CANAL · og',mode:202,pal:2,mix:0.5,fig:0.8,og:1},
  {name:'ROSE · og',mode:202,pal:3,mix:0.72,fig:1,og:1},
  {name:'HIVER · og',mode:202,pal:4,mix:1.0,fig:1,og:1},
  {name:'SÉPIA · og',mode:202,pal:5,mix:0.62,fig:0.5,og:1},
  {name:'AUBE · og',mode:202,pal:6,mix:0.55,fig:0.6,og:1},
  {name:'PAINTED · og',mode:201,pal:0,mix:0,fig:0.45,og:1},
  {name:'CLASSIC · og',mode:200,pal:0,mix:0,fig:0,og:1},
  {name:'FIVE ROSES · og',mode:202,pal:8,mix:0.62,fig:0.8,og:1},
  {name:'SOURCE · og',mode:202,pal:9,mix:0.6,fig:0.75,og:1},
  /* the new pairs (2026-11-28), after the found ones the owner kept: the case shows them in glasses.js ORDER, not in this list's */
  {name:'TOTAL ECLIPSE · noon gone dark, a sky you can see',mode:30,pal:0,mix:0,fig:0,vibe:'eclipse',pix:3,pss:2},/* (round 5: in pixels too) *//* (round 3: Space went; the eclipse hangs low where you look, the stars turn, nebulas, a galaxy band, shooting stars: main.js sky 14) */
  {name:'WOODBLOCK · an ukiyo-e print, flat inks and bold keylines',mode:103,pal:0,mix:0,fig:0,vibe:'paper'},/* (2026-12-05, the owner: Woodblock from the Lab in Charcoal's place, Charcoal back to the Lab only; same index so saves carry over) *//* (2026-12-01, the owner: Cut-outs out of the case (it stays in the Lab), Charcoal from the Lab in its place, same index so saves carry over) *//* (round 4: mask, the people and Miko outlined) *//* (round 3: its own pair; Pixel is the pair after Human vision) */
  {name:'LIGNE CLAIRE · the clean line, by day and by night',mode:140,pal:0,mix:0,fig:0,vibe:'clean',tod:'lw'},/* (2026-11-30: one pair, stitched by the clock in labMat2, mode 140; round 4: Woodblock went, the night is the clean line's own) */
  {name:'MINUIT · a vintage print in a colour gradient, shadowy figures',mode:36,pal:0,mix:0,fig:0,vibe:'minuit',mask:1,tod:'minuit'},/* (2026-11-30, was MINUIT SEPIA: a soft halftone in a running gradient; by night black figures rimmed white by the lamps, by day white ones darkened at the sides) */
  {name:'HUMAN VISION · the town as people see it',mode:38,pal:0,mix:0,fig:0},
  {name:'PIXEL · the town in fine pixels, with depth',mode:40,pal:0,mix:0,fig:0,vibe:'pixel',pix:3,pss:2,off:1},/* (2026-12-01, round 5: no pair now: its pixels are the default's, no glasses, and Total eclipse's and Starry night's) *//* (2026-11-30, round 3: its own pair, was Cut-outs' flip. pss: the town drawn at twice the pixel grid, each pixel the mean of four, so it holds still as the camera moves) */
  {name:'ATELIER · the town as it is, printed: dots, keylines, coloured shade',mode:41,pal:0,mix:0,fig:0,mask:1,tod:'atl'},/* (2026-12-06, the owner: "like nuit claire style with dots and also cool shadows and lighting colors of wood block but the vibe of the normal one": Human vision's colours, Nuit claire's halftone, Woodblock's shade and keyline. Last in the list so every saved index stays; given with the first pair: glasses.js) */
  ...TEN,/* (2026-12-28, the owner: "a new glasses tab in the dev mode ... with new creative looks": looks10.js, lab:1 as the Lab's; after the rest, so every saved index stays) */
];
/* the 2D figures' look (chars2d.js reads these): x fill (0 their colours, 1 all white, 2 all black), y how much the scene lights them, w the rim over
   the ink too; uInk the outline; uRim the lamps' rim light (colour, strength; a negative colour darkens); uShd the shade's tint. Each pair sets its own
   (setStyle), some by the hour (lookTOD) */
export const FLATU={uBloom:{value:0},uMode:{value:new THREE.Vector4(0,1,0,0)},uInk:{value:new THREE.Color(0x1c1418)},uRim:{value:new THREE.Vector4(1,0.92,0.8,0.45)},uShd:{value:new THREE.Vector3(0.7,0.68,0.82)}};
const FLAT0=()=>{const F=FLATU;F.uMode.value.set(0,1,0,0);F.uInk.value.setHex(0x1c1418);F.uRim.value.set(1,0.92,0.8,0.45);F.uShd.value.set(0.7,0.68,0.82);};
const maskRT=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true});maskRT.depthTexture=new THREE.DepthTexture(4,4);maskRT.depthTexture.type=THREE.UnsignedIntType;
const maskMat=new THREE.MeshBasicMaterial({color:0xffffff,fog:false});
/* NUIT CLAIRE's 3D people and animals (the festival's rigged people, events.js performers, the 3D cats, Miko's coat: figFlat at their making): drawn again into the
   mask in red, so the compositor paints them white whatever their colour (a dark coat, a black cat), not black by the figures' ink rule; the
   vertex-coloured ones keep their eyes and mouth as ink (blue). Layer 4: vertex-coloured, 5: the rest, 6: ink (figFlat) */
const FIG_INKV=[0x101014,0x0c0806,0x141010,0x0a0606,0x120a06,0x3a1a18,0x121216,0xff7a2a,0x000111];/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter": the old drawn stand-ins (actors.js people, rats, raccoons, birds; fauna.js dogs, monkeys, bunnies) white too, their own eyes, noses, a monkey's mouth and a raccoon's mask kept as ink by their exact colours) */
const maskFlatV=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,vertexColors:true});maskFlatV.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float ik=step(distance(vColor,vec3(0.1412,0.102,0.0863)),0.01)+step(distance(vColor,vec3(0.3529,0.1725,0.1569)),0.01)'+FIG_INKV.map(h=>`+step(distance(vColor,vec3(${(((h>>16)&255)/255).toFixed(4)},${(((h>>8)&255)/255).toFixed(4)},${((h&255)/255).toFixed(4)})),0.005)`).join('')+';diffuseColor.rgb=vec3(1.0,0.0,min(ik,1.0));}');};maskFlatV.customProgramCacheKey=()=>'maskFlatV2';
const maskFlat=new THREE.MeshBasicMaterial({color:0xff0000,fog:false}),maskInk=new THREE.MeshBasicMaterial({color:0xff00ff,fog:false});
export function figFlat(root){root.traverse(o=>{if(!o.isMesh||o.userData.noFig||!o.material||Array.isArray(o.material)||o.material.isMeshBasicMaterial||o.material.isShaderMaterial)return;/* (a figure's basic bits, a cat's eyes, a blob, keep to the ink rule) */o.layers.enable(o.material.isMeshPhongMaterial?6:o.geometry.attributes.color&&o.material.vertexColors?4:5);});}/* (6: the shiny ones, Miko's nose and eyes: ink at every hour, the nuit light caught them pale) */export const SIGNMASK={m:[],k:0.92};/* (the signs' meshes for the mask, and each look's sgK: sgKeep) */
/* NATURE LIGHT (2026-12-21, the owner: "perfect the nature vibe"): the sun through the trees, laid on the picture by the compositor (natL). tRay the
   sun's shafts (rayMat, at a quarter size), tCan the trees' shade seen from above (naturelight.js), canB its corner (xy) and scale (z); natK each look's
   share (x the leaf shade, y the shafts, z the dust in them, w the sky's cool fill in the shade: setStyle NATK); natC the sun's colour and its strength
   now (w); natS: xy the sun's lean (its run over its rise), z the shafts drawn this frame, w the shade map ready. S.noNat: all of it off. (2026-12-22, light and finish) tShd
   the buildings' shade and the sky seen from the street, shdB its corner, scale and whether it is there (sunshade.js); tAO the contact shadow (aoPass);
   aoK how much of each: x the contact shadow, y the buildings' shade, z the sky's share, w the eye opening in the shade */
export const NATU={tShd:{value:null},shdB:{value:new THREE.Vector4()},tAO:{value:null},aoK:{value:new THREE.Vector4()},tRay:{value:null},tCan:{value:null},canB:{value:new THREE.Vector4()},natK:{value:new THREE.Vector4()},natC:{value:new THREE.Vector4()},natS:{value:new THREE.Vector4()},uWind};
export const NATL={tod:null,pre:null};
/* THE LIGHT OF STEP 2 (2026-12-23, Step 2 realism, the owner: "Light: HDR environment map, one sun with soft shadows, filmic tone mapping, correct colour space") (reallight.js sets these each frame; all zero is the old picture, and every look but Human vision keeps them zero).
   rlK: x the filmic curve on, y the air on, z the small things' sun shadows (their strength), w the sky's light share. rlT: the exposure, the curve's
   darkest stop (log2), its punch and its saturation. rlH: the air's density at the river (per metre), one over its height, the river's own haze
   (per metre) and how high that lies (m). rlS: x how far out the small things' shadows reach (m), y the screen-space shadows' share, z the shadow
   map's reach (m), w the map there. hzC, hzS: the air's colour (linear light) away from the sun and toward it, from the sky itself. tSun, sunM:
   the sun's shadow map of what stands near the camera and its projection from the world */
export const RLU={lmpK:{value:new THREE.Vector4(1.3,0.58,0,0)},rlK:{value:new THREE.Vector4()},rlT:{value:new THREE.Vector4(1,-12.47393,1,1)},rlH:{value:new THREE.Vector4(0,1/150,0,2.5)},rlS:{value:new THREE.Vector4(45,1,0,0)},
  hzC:{value:new THREE.Vector3(0.36,0.45,0.6)},hzS:{value:new THREE.Vector3(0.6,0.55,0.48)},tSun:{value:null},sunM:{value:new THREE.Matrix4()},sunP:{value:new THREE.Vector4()}};
/* the sky's light for the new materials: ENV.tex the live sky prefiltered (PMREM), also scene.environment while Human vision wears it; ENV.on whether it is
   in use now, ENV.ver counts each new sky (reallight.js) */
export const ENV={tex:null,on:false,ver:0};
export const AMBT={c:new THREE.Color(),k:0};/* (Step 2: the sky's colour at the rim and its share in the ambient light, updateLightPool) *//* (naturelight.js's hooks: after the hour's light is set, and before the frame is drawn) */
export const compMat=new THREE.ShaderMaterial({uniforms:{sharp:{value:0},grain:{value:0},tS:{value:null},tB:{value:null},tD:{value:null},tM:{value:null},tMD:{value:null},px:{value:new THREE.Vector2(1,1)},cnear:{value:0.05},cfar:{value:4000},uTime,alt:{value:0},echoP:{value:Array.from({length:10},()=>new THREE.Vector4(0,0,0,-99))},echoS:{value:new Array(10).fill(0)},paws:{value:Array.from({length:16},()=>new THREE.Vector4(0,0,0,-99))},torchP:{value:new THREE.Vector3()},torchD:{value:new THREE.Vector3(0,0,1)},cloudY:{value:0},waterY:{value:-7},dith:{value:1},lev:{value:32},bloom:{value:1},flash:{value:0},fade:{value:0},
    cDark:{value:new THREE.Vector3(...PALETTES[0].dark)},cLight:{value:new THREE.Vector3(...PALETTES[0].light)},mode:{value:2},dmix:{value:0.45},figA:{value:0.8},sgK:{value:0.92},kpOn:{value:0},tanH:{value:0.6},camRot:{value:new THREE.Matrix3()},camPos:{value:new THREE.Vector3()},tGlyph:{value:null},sunW:{value:new THREE.Vector3(0,1,0)},sunUV:{value:new THREE.Vector2(0.5,0.5)},sunOn:{value:0},tGnd:{value:null},gndB:{value:new THREE.Vector4(0,0,0,0)},todT:{value:new THREE.Vector3(1,1,1)},todL:{value:new THREE.Vector3()},todS:{value:1},lk:{value:new THREE.Vector4()},lk2:{value:new THREE.Vector4()},cMid:{value:new THREE.Vector3()},cWarm:{value:new THREE.Vector3()},sny:{value:0},gold:{value:new THREE.Vector4()},goldC:{value:new THREE.Vector4(1.2,0.97,0.66,0)},accA:{value:new THREE.Vector4()},accN:{value:0},accC0:{value:new THREE.Vector3()},accC1:{value:new THREE.Vector3()},accC2:{value:new THREE.Vector3()},accC3:{value:new THREE.Vector3()},dayG:{value:0},...NATU,...RLU},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D tS,tB,tD,tM,tMD;uniform vec2 px;uniform float alt,grain,cnear,cfar,uTime,dith,lev,bloom,flash,fade,mode,dmix,figA,sgK,kpOn;uniform vec3 cDark,cLight;varying vec2 vUv;
  /* the hour on every look (applyTOD): its night, blue-hour, golden-hour and day variant blended into a tint, a lift and a saturation */
  uniform vec3 todT,todL;uniform float todS;
  /* (2026-11-30) a look's own clock: x its day share, y Golden hour's morning, z spare, w spare (applyTOD lookTOD) */
  uniform vec4 lk;/* lk2.x Nuit claire's night share, lk2.y its sodium warmth; cMid its night blue, cWarm the sodium orange (lookTOD) */uniform vec4 lk2;uniform vec3 cMid,cWarm;uniform float sny;/* (Starry night drawn as Nuit claire: its sky the painting) */
  /* THE GOLDEN HOUR (2026-11-30, round 3: a time, not a pair): the last hour before sunset and the first after sunrise, on every look and on no
     glasses: the light gone honey, the shade violet, a warm haze glowing on the sun's side of the picture. gold.x its weight (each look's own share:
     applyTOD GOLDW), gold.yz the sun on the screen, gold.w how much the view faces it; goldC the look's honey (a dog's eyes: yellow, no red) */
  uniform vec4 gold,goldC;
  vec3 todG(vec3 c){float l=dot(c,vec3(0.299,0.587,0.114));c=max(mix(vec3(l),c,todS)*todT+todL,0.0);
    if(gold.x>0.002){float L=dot(c,vec3(0.299,0.587,0.114));vec3 w=c*goldC.rgb+goldC.rgb*vec3(0.05,0.03,0.0)*smoothstep(0.25,0.85,L),sh=c*vec3(0.86,0.83,1.08)+vec3(0.016,0.0,0.034)*(1.0-L);
      vec3 g=mix(sh,w,smoothstep(0.08,0.5,L));vec2 sd=(vUv-gold.yz)*vec2(1.0,0.8);g+=goldC.rgb*vec3(0.85,0.6,0.32)*exp(-dot(sd,sd)*2.6)*gold.w*(0.12+0.22*(1.0-L));/* (the haze lit from the sun's side) */
      c=mix(c,g,gold.x);}
    return c;}
  vec3 hsv(float h,float sa,float v){vec3 k=clamp(abs(mod(h*6.0+vec3(0.,4.,2.),6.0)-3.0)-1.0,0.,1.);return v*mix(vec3(1.),k,sa);}
  float h21(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float lin(vec2 uv){float d=texture2D(tD,uv).r;return cnear*cfar/(cfar-d*(cfar-cnear));}
  float fig(vec2 uv){return texture2D(tM,uv).r>0.5&&texture2D(tMD,uv).r<=texture2D(tD,uv).r+0.00002?1.0:0.0;}
  /* (2026-12-06, no glasses) a figure anywhere in the four texels a pixel look's one pixel is made of: a far walker one texel wide still counts */
  float fig4(vec2 uv){if(texture2D(tM,uv).r<0.01)return 0.0;vec2 h=px*0.5;return max(max(fig(uv+vec2(-h.x,-h.y)),fig(uv+vec2(h.x,-h.y))),max(fig(uv+vec2(-h.x,h.y)),fig(uv+vec2(h.x,h.y))));}
  float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(0.5,a.y*0.75)));}
  float b4(vec2 a){return b2(0.5*a)*0.25+b2(a);}
  /* THE SPECKLE PRINT's grain (2026-11-30, round 4, the owner's risograph reference): grains of a few screen pixels (one grain ~ 1/760 of the
     picture's height, whatever the screen), white noise gathered into clumps by two coarser noises, spread back to the whole 0..1 range. A look
     thresholds its light against it: dense ink in the shade, sparse in the light, the clumps carrying the surface's own texture. Fixed to the screen:
     still when the camera is, crawling a little when it moves, never flickering */
  float speck(vec2 fc){float gs=max(1.0,1.0/(fwidth(vUv.y)*700.0));vec2 g=floor(fc/gs);return clamp((h21(g)*0.42+vn(g*0.19)*0.32+vn(g*0.05+3.7)*0.26-0.5)*1.8+0.5,0.004,0.996);}
  /* (speckle tuning, 2026-11-30, the owner: "yes do the speckle tuning": the print was grain from end to end, busier and muddier than the reference.
     Now fewer, larger, softer clumps, and the grain never reaches 0 or 1, so a tone at the band's ends prints clean.) spk: the light t against the
     grain: at or under lo solid ink (0), at or over hi bare paper (1), only between them the speckle, its density following the light, so a wall
     turning from the light reads as a speckled gradient and the lit plane and the deep shade stay flat */
  float spk(float t,float n,float lo,float hi){return step(n,smoothstep(lo,hi,t));}
  uniform vec4 echoP[10];uniform float echoS[10];uniform vec4 paws[16];uniform vec3 torchP,torchD;uniform float cloudY,waterY;
  uniform float tanH;uniform mat3 camRot;uniform vec3 camPos;uniform sampler2D tGlyph;uniform vec3 sunW;uniform vec2 sunUV;uniform float sunOn;
  /* is the sun blocked from here? march across the screen toward it: anything nearer the camera in the way casts the shadow */
  float sunVis(vec2 uv,float d0){if(sunOn<0.5)return 0.55;vec2 dir=sunUV-uv;float L=length(dir);if(L<1e-4)return 1.0;dir/=L;for(int i=1;i<=16;i++){vec2 q=uv+dir*float(i)*0.014;if(q.x<0.0||q.y<0.0||q.x>1.0||q.y>1.0)break;if(lin(q)<d0-1.5)return 0.0;}return 1.0;}
  /* the scene rebuilt from depth: view-space position, its normal, edges where shapes part or turn */
  vec3 vpos(vec2 uv){float d=lin(uv);return vec3((uv*2.0-1.0)*vec2(tanH*px.y/px.x,tanH)*d,-d);}
  vec3 vnrm(vec2 uv){vec3 p=vpos(uv),pr=vpos(uv+vec2(px.x,0.)),pl=vpos(uv-vec2(px.x,0.)),pu=vpos(uv+vec2(0.,px.y)),pd=vpos(uv-vec2(0.,px.y));
    vec3 dx=abs(pr.z-p.z)<abs(p.z-pl.z)?pr-p:p-pl;vec3 dy=abs(pu.z-p.z)<abs(p.z-pd.z)?pu-p:p-pd;return normalize(cross(dx,dy));}
  float dedge(vec2 uv,float s){float d0=lin(uv),m=0.0;for(int i=0;i<4;i++){float a=float(i)*1.571;m=max(m,abs(lin(uv+vec2(cos(a),sin(a))*px*s)-d0)/max(d0,0.5));}return m;}
  float nedge(vec2 uv,float s){vec3 n0=vnrm(uv);float m=0.0;for(int i=0;i<4;i++){float a=float(i)*1.571+0.785;m=max(m,1.0-dot(n0,vnrm(uv+vec2(cos(a),sin(a))*px*s)));}return m;}
  /* the town drawn smaller than the screen comes up sharp: a Catmull-Rom filter (five bilinear taps), kept inside its neighbours so edges
     don't ring, then a touch of contrast-adaptive sharpening (CAS) where the picture was enlarged. sharp 0: a plain bilinear read */
  uniform float sharp;
  vec3 sS(vec2 uv){if(sharp<0.001)return texture2D(tS,uv).rgb;vec2 sp=uv/px,tc=floor(sp-0.5)+0.5,f=sp-tc;
    vec2 w0=f*(-0.5+f*(1.0-0.5*f)),w1=1.0+f*f*(-2.5+1.5*f),w2=f*(0.5+f*(2.0-1.5*f)),w3=f*f*(-0.5+0.5*f),w12=w1+w2,t0=(tc-1.0)*px,t3=(tc+2.0)*px,t12=(tc+w2/w12)*px;
    vec3 a=texture2D(tS,vec2(t12.x,t0.y)).rgb,b=texture2D(tS,vec2(t0.x,t12.y)).rgb,m=texture2D(tS,t12).rgb,d=texture2D(tS,vec2(t3.x,t12.y)).rgb,e=texture2D(tS,vec2(t12.x,t3.y)).rgb;
    float ka=w12.x*w0.y,kb=w0.x*w12.y,km=w12.x*w12.y,kd=w3.x*w12.y,ke=w12.x*w3.y;vec3 r=(a*ka+b*kb+m*km+d*kd+e*ke)/(ka+kb+km+kd+ke);
    vec3 lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));r=clamp(r,lo,hi);
    vec3 av=(a+b+d+e)*0.25;float ct=dot(hi-lo,vec3(0.3,0.5,0.2))/(dot(hi,vec3(0.3,0.5,0.2))+0.02);float w=sharp*(1.0-smoothstep(0.25,1.0,ct));
    return max(r+(r-av)*w*0.5,lo*0.85);}
  vec3 tone(vec2 uv,float k){return 1.0-exp(-(sS(uv)+texture2D(tB,uv).rgb*bloom*1.2)*k);}
  /* THE SIGNS KEEP THEIR COLOURS (2026-12-01, the owner: "i cant see the mcdonalds sign at all its all orange"): the business signs' faces and plates are drawn
     into the mask's green (bizsigns.js meshes, SIGNMASK: the figures are white there, so r tells them apart), depth-tested like the figures. On a sign the
     look gives way to the sign's own colours (its glow only lightly: the bloom ran a logo's red and yellow into one orange), with a light touch of the
     hour's grade; sgK how much (each look's own: setStyle), less at the sign's edge so a stylised look still draws its outline */
  float sgn(vec2 uv){if(texture2D(tS,uv).a>2048.0)return 1.0;vec4 m=texture2D(tM,uv);float d=texture2D(tD,uv).r;return m.g>0.5&&m.r<0.5&&d<0.9999999&&texture2D(tMD,uv).r<=d+0.00002?1.0:0.0;}/* (never the sky: the basilica show's stand-in is a plane, wow.js) */
  vec3 kpCol(vec3 col,vec2 uv,float vg);
  vec3 sgKeep(vec3 col,vec2 uv,float vg){if(sgK<0.001&&kpOn<0.5)return col;if(texture2D(tS,uv).a<2048.0){vec4 m=texture2D(tM,uv);if(m.g<0.5||m.r>0.5||sgn(uv)<0.5)return col;if(m.b>0.5&&kpOn>0.5)return kpCol(col,uv,vg);if(sgK<0.001)return col;}
    float e=(sgn(uv+vec2(px.x*1.5,0.0))+sgn(uv-vec2(px.x*1.5,0.0))+sgn(uv+vec2(0.0,px.y*1.5))+sgn(uv-vec2(0.0,px.y*1.5)))*0.25;
    vec3 tc=1.0-exp(-(sS(uv)+texture2D(tB,uv).rgb*bloom*0.3)*1.5);tc=mix(tc,todG(tc),0.3)*mix(1.0,vg,0.5);return mix(col,tc,sgK*mix(0.5,1.0,e));}
  /* FLAT PAINTED THINGS (2026-12-06, the owner: "the graffiti on the floor and other things like that are not visible in nuit claire", "same with
     other filters like ligne claire and minuit"): chalk, murals, road paint and crossings, posters, menu boards, ghost signs lie at the depth and
     normal of what's under them, so the ink (depth, normals) never finds them and the bands flatten their colours away. They are drawn into the
     mask's green at a quarter (DCL: decalScan), depth-tested like the signs. dcl(): x the ink where their colour turns, y how vivid, z lighter or
     darker than round it; each look draws them its own way. Off them, one mask read */
  vec3 dcl(vec2 uv,float k){vec4 m=texture2D(tM,uv);if(m.g<0.1||m.g>0.45||m.r>0.5||m.b>0.5||texture2D(tMD,uv).r>texture2D(tD,uv).r+0.00002)return vec3(0.0);
    vec2 o=px*k;vec3 c0=1.0-exp(-texture2D(tS,uv).rgb*1.5),a=1.0-exp(-texture2D(tS,uv+vec2(o.x,0.0)).rgb*1.5),b=1.0-exp(-texture2D(tS,uv-vec2(o.x,0.0)).rgb*1.5),d=1.0-exp(-texture2D(tS,uv+vec2(0.0,o.y)).rgb*1.5),e=1.0-exp(-texture2D(tS,uv-vec2(0.0,o.y)).rgb*1.5);
    vec3 sc=vec3(1.0)/max(max(max(c0,a),max(b,max(d,e))),vec3(0.06));/* (read against the brightest near: a mark in the shade inks as one in the sun) */
    const vec3 W=vec3(0.299,0.587,0.114);float L=dot(c0,W);
    #define DSIDE(n) (length((n-c0)*sc)*clamp(0.8+(dot(n,W)-L)*dot(sc,W)*4.0,0.5,1.0))
    float ed=max(max(DSIDE(a),DSIDE(b)),max(DSIDE(d),DSIDE(e)));/* (the line leans to the darker side of the turn, so a thin white stripe keeps some white; only a half: the ground round a mark is not in the mask, so the line has to sit inside it) */
    vec2 o2=o*2.5;vec3 a2=1.0-exp(-texture2D(tS,uv+vec2(o2.x,0.0)).rgb*1.5),b2=1.0-exp(-texture2D(tS,uv-vec2(o2.x,0.0)).rgb*1.5),d2=1.0-exp(-texture2D(tS,uv+vec2(0.0,o2.y)).rgb*1.5),e2=1.0-exp(-texture2D(tS,uv-vec2(0.0,o2.y)).rgb*1.5);
    float ef=max(length(a2-b2),length(d2-e2))*dot(sc,vec3(0.333));ed=max(ed,ef*0.55*smoothstep(0.08,0.17,ed/max(ef,1e-3))*(1.0-smoothstep(0.06,0.14,ed)));/* (close up a mark's edge is soft over many pixels: read wider, only on a slope (a sharp edge two pixels off is no slope here), so the line stays thin) */
    float La=dot(a+b+d+e,W)*0.25,mx=max(c0.r,max(c0.g,c0.b)),st=(mx-min(c0.r,min(c0.g,c0.b)))/max(mx,1e-3);
    return vec3(smoothstep(0.12,0.34,ed),smoothstep(0.08,0.4,st)*smoothstep(0.03,0.2,mx),clamp((L-La)/max(La,0.05),-1.0,1.0));}
  vec3 grade(vec3 c){float l=dot(c,vec3(0.299,0.587,0.114));
    c=mix(c,c*vec3(0.86,0.96,1.1),(1.0-l)*0.45); c=mix(c,c*vec3(1.16,1.0,0.76),smoothstep(0.35,1.0,l)*0.6); c+=vec3(0.010,0.012,0.016);
    c=mix(vec3(l),c,mix(0.62,1.05,smoothstep(0.3,0.9,l))); c=clamp((c-0.035)*1.1,0.0,1.0); return pow(c,vec3(1.08));}
  uniform float dayG;
  vec3 gradeD(vec3 c){float l=dot(c,vec3(0.299,0.587,0.114));c=mix(c,c*vec3(0.94,0.985,1.06),(1.0-l)*0.55);c=mix(c,c*vec3(1.03,1.0,0.95),smoothstep(0.45,1.0,l)*0.6);c=mix(vec3(l),c,0.9);c=clamp((c-0.018)*1.03,0.0,1.0);c=mix(c,c*c*(3.0-2.0*c),0.22);l=max(c.r,max(c.g,c.b));return c*(l>0.5?(0.5+(l-0.5)*0.76)/l:1.0);}
  /* a soft shoulder for sun-struck walls: brightness rolls off past 0.7 instead of clipping into one flat colour */
  vec3 shoulder(vec3 g){float L=dot(g,vec3(0.299,0.587,0.114));return L>0.7?g*(0.7+(L-0.7)/(1.0+(L-0.7)*2.6))/L:g;}
  /* (2026-12-01, round 5) Pixel's tones laid over a look drawn in pixels (pix, pss): twelve steps of light and nine of colour, no dither, so nothing crawls */
  vec3 pxQ(vec3 g){g=clamp(g,0.0,1.0);float L=dot(g,vec3(0.299,0.587,0.114)),Lq=floor(L*12.0+0.5)/12.0;vec3 cq=floor((g-L)*9.0+0.5)/9.0;return clamp(Lq+cq,0.0,1.0);}
  /* a screen-space mirror: march the reflected ray across the screen until it passes behind something, then home in on the crossing */
  float ssr(vec3 P0,vec3 rv,out vec2 ruv){float t=0.2,tp=0.0;ruv=vec2(0.5);if(rv.z>0.4)return 0.0;for(int i=0;i<36;i++){vec3 P=P0+rv*t;if(P.z>-0.05)break;vec2 u2=(P.xy/(-P.z))/vec2(tanH*px.y/px.x,tanH)*0.5+0.5;if(u2.x<0.0||u2.y<0.0||u2.x>1.0||u2.y>1.0)break;
    float sd=lin(u2);if(-P.z>sd+0.02){if(-P.z<sd+0.35+(t-tp)*1.2){float a=tp,bb=t;for(int k=0;k<5;k++){float m=(a+bb)*0.5;vec3 Q=P0+rv*m;vec2 uq=(Q.xy/(-Q.z))/vec2(tanH*px.y/px.x,tanH)*0.5+0.5;if(-Q.z>lin(uq))bb=m;else a=m;}
      vec3 Q=P0+rv*bb;ruv=(Q.xy/(-Q.z))/vec2(tanH*px.y/px.x,tanH)*0.5+0.5;return smoothstep(1.0,0.8,max(abs(ruv.x-0.5),abs(ruv.y-0.5))*2.0);}return 0.0;}tp=t;t+=0.12+t*0.11;}return 0.0;}
  /* CYBERPUNK's pieces. The ground's height (a small terrain texture) tells a tower's face from the old town's */
  uniform sampler2D tGnd;uniform vec4 gndB;
  float cyGnd(vec2 xz){return gndB.z>0.0?texture2D(tGnd,clamp((xz-gndB.xy)*gndB.zw,0.0,1.0)).r*64.0-16.0:4.0;}
  vec3 cyPal(float k){k=fract(k)*6.0;vec3 a=vec3(1.0,0.1,0.55),b=vec3(1.0,0.07,0.06),c=vec3(1.0,0.62,0.16),d=vec3(1.0,0.92,0.8),e=vec3(0.1,0.24,1.0),f=vec3(0.05,0.8,0.82);/* pink, red, gold, warm white, deep blue, teal: Chongqing's mix, not one hue */
    return k<1.0?mix(a,b,k):k<2.0?mix(b,c,k-1.0):k<3.0?mix(c,d,k-2.0):k<4.0?mix(d,e,k-3.0):k<5.0?mix(e,f,k-4.0):mix(f,a,k-5.0);}
  vec3 cyHue(float k){float i=floor(fract(k)*8.0);return i<0.5?vec3(1.0,0.1,0.55):i<1.5?vec3(1.0,0.06,0.05):i<2.5?vec3(0.1,0.24,1.0):i<3.5?vec3(1.0,0.6,0.15):i<4.5?vec3(0.95,0.95,1.0):i<5.5?vec3(0.04,0.78,0.8):i<6.5?vec3(0.62,0.14,1.0):vec3(1.0,0.32,0.1);}/* one clean hue a screen: pink, red, blue, gold, white, teal, violet, orange */
  vec3 cyNe(float k){k=fract(k);return k<0.45?vec3(1.0,0.55,0.12):k<0.68?vec3(1.0,0.07,0.05):k<0.82?vec3(1.0,0.84,0.55):k<0.92?vec3(1.0,0.1,0.5):vec3(0.04,0.8,0.75);}/* the old town's neon: mostly gold and red, warm white, some pink, a little teal */
  /* a line of LEDs every p metres, w wide, seen at fp metres a pixel: crisp up close with a glow round it, its average far off (no shimmer) */
  float cyBand(float x,float p,float w,float fp){float dd=abs(fract(x/p+0.5)-0.5)*p;float s=1.0-smoothstep(w*0.5,w*0.5+fp,dd)+exp(-dd/(w+fp)*1.5)*0.3;return mix(s,w/p*1.4+0.06,smoothstep(p*0.25,p*0.9,fp));}
  /* a character in a cell (f in 0…1): a few straight strokes, like hanzi seen from afar; aa is the blur in cell units */
  float cyGlyph(vec2 f,float s,float aa){float m=0.0;
    for(int i=0;i<3;i++){float fi=float(i),r=fract(s*(7.13+fi*3.71)),r2=fract(s*(13.7+fi*5.3));
      if(r>0.3){float y=0.14+fi*0.36,x0=0.1+r2*0.35*step(0.55,r),x1=0.9-fract(r2*7.0)*0.35*step(0.75,r);m=max(m,(1.0-smoothstep(0.07,0.07+aa,abs(f.y-y)))*step(x0,f.x)*step(f.x,x1));}
      if(fract(r*5.3)>0.4){float x=0.18+fi*0.32,y0=0.08+r2*0.45*step(0.6,fract(r*9.1));m=max(m,(1.0-smoothstep(0.07,0.07+aa,abs(f.x-x)))*step(y0,f.y)*step(f.y,0.92));}}
    return mix(m,0.32,smoothstep(0.1,0.5,aa));}
  /* a tower's video wall: each tower (a 45 m cell behind its face) plays its own show in its own colours: scrolling text, a colour wash, a beating heart, ad panels, a white office face with a ticker, falling light, an equaliser */
  vec3 cyLED(vec3 wp,vec3 wn,float hA,float fp){vec2 tg=normalize(vec2(-wn.z,wn.x)+1e-5);float u=dot(wp.xz,tg),v=hA,t=uTime;
    vec2 cell=floor((wp.xz-normalize(wn.xz+1e-5)*15.0)/45.0);float id=h21(cell),k2=h21(cell+7.3),sel=floor(id*7.0);vec3 A=cyHue(k2),B=cyHue(k2+0.38),e;
    if(sel<0.5){float cw=3.2,col=floor(u/cw),sp=(2.0+4.0*h21(vec2(col,3.1)))*(h21(vec2(col,8.2))>0.5?1.0:-0.6);float y=v+t*sp;vec2 f=vec2(fract(u/cw),fract(y/cw));/* columns of characters scrolling */
      float on=step(0.25,h21(vec2(col,floor(t*0.2)+1.0)));float gch=cyGlyph(f,h21(vec2(col,floor(y/cw))),fp/cw*1.5);vec3 cc=h21(vec2(col,5.5))>0.6?vec3(1.0,0.95,0.9):B;
      e=A*(0.18+0.22*(0.5+0.5*sin(v*0.05-t*1.3)))+cc*gch*on*1.3;}
    else if(sel<1.5){float w=0.5+0.5*sin(v*0.035-t*0.7+u*0.012+6.0*vn(vec2(u*0.035,v*0.03-t*0.25)));vec3 C=cyPal(k2+t*0.03+v*0.004);e=mix(mix(A,B,w),C,0.3*smoothstep(0.55,0.8,vn(vec2(u*0.05+t*0.2,v*0.05))))*(0.35+0.5*w+0.3*cyBand(v,3.6,0.5,fp));/* a slow colour wash, swirling like a video, floor lines through it */
      float sc=fract(t*0.12+k2);float sy=abs(v-sc*90.0);e+=vec3(1.0,0.95,0.9)*exp(-sy*sy/(18.0+fp*fp))*0.8;}
    else if(sel<2.5){vec2 p=vec2(fract(u/30.0)*30.0-15.0,mod(v-12.0,48.0)-24.0);float pu=exp(-fract(t*1.1)*5.0)+0.6*exp(-fract(t*1.1-0.18)*5.0)*step(0.18,fract(t*1.1));/* a big red heart, beating */
      float R=8.0*(1.0+0.12*pu);vec2 q=p/R;q.x*=1.1;q.y+=0.15;float x2=q.x*q.x,y3=q.y*q.y*q.y;float a3=x2+q.y*q.y-1.0;float hf=a3*a3*a3-x2*y3;float aw=fp/R*2.0+0.01;float hh=1.0-smoothstep(-aw,aw,hf);
      vec3 bg=mix(vec3(1.0,0.1,0.55)*0.55,vec3(0.12,0.1,0.75)*0.5,0.5+0.5*sin(p.y*0.08+t*0.6));float rim=(1.0-smoothstep(0.0,aw*2.0+0.015,abs(hf)))*(1.0-hh);e=mix(bg,vec3(1.0,0.03,0.07)*(1.4+0.7*pu),hh)+vec3(1.0,0.75,0.8)*rim*(0.5+0.8*pu);}
    else if(sel<3.5){vec2 q=vec2(u/7.5,v/5.0);vec2 qc=floor(q);float sw=floor(t*0.35+h21(qc)*3.0);vec3 pc=cyHue(h21(qc+sw*1.7)+k2);vec2 f=fract(q);/* ad panels, each changing picture on its own beat */
      float st=0.6+0.4*sin((f.x+f.y)*9.0-t*3.0+h21(qc)*6.0);float gap=mix(step(0.05,f.x)*step(f.x,0.95)*step(0.06,f.y)*step(f.y,0.94),0.86,smoothstep(0.4,1.5,fp));e=pc*st*gap*0.95;}
    else if(sel<4.5){float fl=cyBand(v,3.6,0.35,fp);vec2 wc=floor(vec2(u/1.8,v/3.6));float lit=step(0.45,h21(wc+k2*9.0));vec3 wt=mix(vec3(1.0,0.97,0.92),vec3(1.0,0.78,0.45),step(0.6,h21(wc+2.2)));/* a white-lit office face, a ticker band round it */
      e=wt*(fl*0.75+lit*0.32);float bv=mod(v,60.0)-30.0;if(abs(bv)<2.6){float y=(bv+2.6)/5.2;float x=u-t*9.0;e=mix(vec3(0.9,0.04,0.05)*0.8,vec3(1.0,0.95,0.85)*1.4,cyGlyph(vec2(fract(x/4.0),y),h21(vec2(floor(x/4.0),k2)),fp/4.0*1.5));}}
    else if(sel<5.5){float col=floor(u/1.4);float s=cyBand(u,1.4,0.35,fp);float dr=fract((v*0.025)+t*(0.25+0.3*h21(vec2(col,1.0)))+h21(vec2(col,2.0)));/* falling light down thin strips */
      float tail=pow(dr,6.0);e=A*s*(0.3+1.2*tail)+vec3(1.0)*s*pow(dr,30.0)*0.8;}
    else{float bar=floor(u/2.6);float pv=mod(v,40.0);float hg=40.0*(0.15+0.8*vn(vec2(bar*0.73,t*2.2+k2*20.0)));/* an equaliser */
      float on=step(pv,hg)*mix(step(0.12,fract(u/2.6))*step(0.15,fract(pv)),0.7,smoothstep(0.4,1.2,fp));e=mix(A,B,pv/40.0)*on*1.05+vec3(1.0)*exp(-abs(pv-hg)/(0.5+fp))*0.7+A*0.06;}
    float ph=dot(wp.xz,vec2(0.8,0.6))-(fract(t/16.0)*5000.0-2800.0);return e+vec3(1.0,0.85,0.7)*exp(-ph*ph/5000.0)*0.45;}/* and every 16 s one wave of light crosses the whole skyline, all the towers in time */
  /* the crown: tower tops carry red neon characters, or a gold or white light line */
  vec3 cyCrown(vec3 wp,vec3 wn,float dt,float fp){vec2 tg=normalize(vec2(-wn.z,wn.x)+1e-5);float u=dot(wp.xz,tg);vec2 cell=floor((wp.xz-normalize(wn.xz+1e-5)*15.0)/45.0);float r=h21(cell+3.9);
    if(r<0.6){float y=1.0-(dt-0.6)/5.0;if(y<0.0||y>1.0)return vec3(0.0);float cw=5.0;float g=cyGlyph(vec2(fract(u/cw),y),h21(vec2(floor(u/cw),r*17.0)),fp/cw*1.5);float fl=r<0.08?step(0.15,h21(vec2(floor(uTime*8.0),r))):1.0;
      return vec3(1.0,0.05,0.04)*(g*1.9+0.08)*fl;}
    return (r<0.8?vec3(1.0,0.6,0.15):vec3(1.0,0.95,0.9))*(1.0-smoothstep(0.4,0.6+fp,abs(dt-0.8)))*1.6;}
  /* neon signs on the low walls: a tube frame with glyphs bent inside, a tall blade sign here and there, a few of them buzzing */
  vec3 cySign(vec3 wp,vec3 wn,float hA,float fp){vec2 nz=normalize(wn.xz+1e-5),tg=vec2(-nz.y,nz.x);float u=dot(wp.xz,tg),t=uTime;vec2 key=vec2(floor(u/7.0),floor(dot(wp.xz,nz)/4.0));
    float r=h21(key),r2=h21(key+3.3),r3=h21(key+9.1);if(r>0.62)return vec3(0.0);bool blade=r<0.14;
    vec2 p=vec2(fract(u/7.0)*7.0-3.5,hA),hs,c0;if(blade){hs=vec2(0.32,1.1+r2*0.6);c0=vec2((r3-0.5)*3.0,5.0+r2*0.6);}else{hs=vec2(0.8+r2*1.6,0.28+r3*0.22);c0=vec2((r3-0.5)*(3.0-hs.x),3.4+r2*0.7);}
    vec2 q=p-c0,dq=abs(q)-hs;float sd=length(max(dq,0.0))+min(max(dq.x,dq.y),0.0);float tw=0.035;
    float tube=1.0-smoothstep(tw,tw+fp,abs(sd)),glow=exp(-max(abs(sd)-tw,0.0)/0.4)*0.35,gl=0.0;
    vec2 inn=hs-0.09,qi=q+inn;if(sd<-0.06&&qi.x>0.0&&qi.y>0.0){vec2 csz=blade?vec2(inn.x*2.0,0.55):vec2(0.34,inn.y*2.0);vec2 ci=floor(qi/csz),f=(fract(qi/csz)-0.5)*csz;float hb=h21(ci+key*1.7),m=9.0;
      for(int s=0;s<3;s++){if(fract(hb*(3.1+float(s)*5.7))>0.45)m=min(m,length(vec2(max(abs(f.x)-0.28*csz.x,0.0),f.y-(float(s)-1.0)*0.36*csz.y)));}
      for(int s=0;s<4;s++){if(fract(hb*(11.3+float(s)*7.9))>0.5)m=min(m,length(vec2(f.x-(s<2?-0.3:0.3)*csz.x,max(abs(f.y-(mod(float(s),2.0)<0.5?-0.18:0.18)*csz.y)-0.17*csz.y,0.0))));}
      gl=mix(1.0-smoothstep(tw,tw+fp,m)+exp(-m/0.12)*0.3,0.25,smoothstep(0.03,0.12,fp));}/* (seven-segment strokes: up close glyphs, far off a glow) */
    float fl=r2>0.85?step(0.12,h21(vec2(key.x,floor(t*9.0)))):1.0;fl*=0.85+0.15*sin(t*1.7+r*20.0);
    return (cyNe(r3*3.1)*(tube*1.6+glow)+cyNe(r3*3.1+0.4)*gl*1.4)*fl;}
  /* THE FLAT'S LIGHT COLOURS IN THE LOOK (2026-12-05, the owner: "the orange will swap, unless we go outside"): at home, once a lamp is given a
     colour (flatlights.js, the tablet), the look's own accent (accA.rgb: Nuit claire's orange, Minuit's amber, the dog's yellow) becomes it, at the
     picture's own lightness. Several colours: each pixel takes the one nearest the light that falls on it (a pink lamp's pool pink, a blue one's
     blue), and where the light has no colour of its own, the one its patch of the room is given (2.4 m cells), so the flat reads in all of them */
  uniform vec4 accA;uniform float accN;uniform vec3 accC0,accC1,accC2,accC3;
  vec3 accSw(vec3 col){if(accA.w<0.002||accN<0.5)return col;const vec3 W=vec3(0.299,0.587,0.114);float lc=dot(col,W);vec3 p=col-lc,a=accA.rgb-dot(accA.rgb,W);float pl=length(p),al=max(length(a),1e-3);
    float w=smoothstep(0.5,0.85,dot(p,a)/max(pl*al,1e-4))*smoothstep(0.015,0.07,pl)*accA.w;if(w<0.002)return col;vec3 T=accC0;
    if(accN>1.5){vec3 s=texture2D(tS,vUv).rgb,sp=s-dot(s,W);float sl=length(sp),bs=-9.0,pk=floor(h21(floor((camPos+camRot*vpos(vUv)).xz/2.4))*accN);
      for(int i=0;i<4;i++){if(float(i)>accN-0.5)break;vec3 C=i==0?accC0:i==1?accC1:i==2?accC2:accC3,cp=C-dot(C,W);float sc=dot(sp,cp)/max(sl*length(cp),1e-4)*smoothstep(0.02,0.1,sl)+(float(i)==pk?0.4:0.0);if(sc>bs){bs=sc;T=C;}}}
    vec3 tp=T-dot(T,W);return mix(col,clamp(lc+tp*(pl/al),0.0,1.0),w);}
  /* NATURE LIGHT (2026-12-21, the owner: "perfect the nature vibe"): the sun in the parks and under the tree rows, laid on a look's toned picture c.
     THE LEAF SHADE: the trees' shade map (tCan, seen from above: r a crown's shade, g the ground it stands on, b how crisp, a a trunk's) read where
     this point's ray to the sun crosses the crowns, so a bench, a wall or a passer-by under a tree takes it too. In it the sun comes through in flecks
     that stir with the wind, crisp by the trunk and soft out at the crown's edge, drawn out when the sun is low; the shade loses only the sun's part
     of the light (more on what faces the sun) and is filled by the sky's cool light. THE SHAFTS: the sun's rays through the gaps in the crowns (tRay:
     rayMat), more in deep air than on what stands close, warm at the golden hour, soft at noon, a few motes of dust and pollen catching them */
  uniform sampler2D tRay,tCan;uniform vec4 canB,natK,natC,natS,uWind;
  /* (2026-12-22) THE BUILDINGS' SHADE: from the shade map (sunshade.js), how high the roofs' shade reaches here: the sun's part of the light goes, a soft
     edge half a metre wide, the sky's cool light left; how much sky the spot sees between the roofs darkens the foot of a narrow street; and the
     contact shadow (tAO, half size) taken up by the four nearest of its texels at this depth. In deep shade the eye opens a little (aoK.w) */
  uniform sampler2D tShd,tAO;uniform vec4 shdB,aoK;
  /* (Step 2, the light: RLU) */uniform vec4 rlK,rlT,rlH,rlS,sunP,lmpK;uniform vec3 hzC,hzS;uniform sampler2D tSun;uniform mat4 sunM;float gSun=0.0;
  vec2 aoAt2(vec2 uv,float d0){vec2 sz=vec2(textureSize(tAO,0)),p=uv*sz-0.5,b=floor(p),f=p-b;vec2 s=vec2(0.0);float w=0.0,zl=log2(max(d0,0.05));ivec2 mx=ivec2(sz)-1;
    for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1);vec4 t=texelFetch(tAO,clamp(ivec2(b+o),ivec2(0),mx),0);vec2 q=mix(1.0-f,f,o);float k=(q.x*q.y+0.02)*exp(-abs((t.g+t.b/255.0)*16.0-4.4-zl)*18.0)+1e-5;s+=t.ra*k;w+=k;}return s/w;}
  float aoAt(vec2 uv,float d0){return aoAt2(uv,d0).x;}
  /* THE SMALL THINGS' SUN SHADOWS (Step 2): what the roofs' shade map can't hold, a lamppost, a bench, an awning, a parasol, a car, a passer-by,
     Miko. From the picture's own depth, marched toward the sun (aoPass, its alpha), and where there is one, the sun's shadow map of what stands round
     the camera (reallight.js), read soft (eight looks round, turned at each pixel). How much of the sun is gone there, 0 to 1 */
  float propSh(vec2 uv,float d0,float ssv){float s=(1.0-ssv)*rlS.y;
    if(rlS.w>0.5&&d0<rlS.z){vec3 wp=camPos+camRot*vpos(uv),wn=camRot*vnrm(uv);vec4 q=sunM*vec4(wp+wn*sunP.y,1.0);vec3 u=q.xyz/q.w*0.5+0.5;
      if(u.x>0.0&&u.y>0.0&&u.x<1.0&&u.y<1.0&&u.z<1.0){float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))),m=0.0;vec2 r=vec2(cos(a),sin(a))*sunP.x;
        for(int i=0;i<8;i++){float t=(float(i)+0.5)/8.0,b=float(i)*2.39996;vec2 o=sqrt(t)*vec2(r.x*cos(b)-r.y*sin(b),r.x*sin(b)+r.y*cos(b));m+=step(texture2D(tSun,u.xy+o).r+sunP.z,u.z);}
        s=max(s,m*0.125*(1.0-smoothstep(rlS.z*0.8,rlS.z,d0)));}}
    return s*rlK.z*(1.0-smoothstep(rlS.x*0.75,rlS.x,d0));}
  vec3 bldL(vec3 c,vec2 uv,float d0){vec2 ao2=aoAt2(uv,d0);vec3 c0=c;
    if(aoK.x>0.002&&d0<90.0)c*=mix(1.0,ao2.x,aoK.x*(1.0-smoothstep(45.0,90.0,d0)));
    float ps=rlK.z>0.002&&d0<rlS.x?propSh(uv,d0,ao2.y):0.0;bool sd=false;/* (Step 2: the small things' sun shadows, taken with the roofs' shade, the darker of the two: never both) */
    if(shdB.w>0.5&&d0<240.0&&aoK.y+aoK.z>0.004){vec3 wp=camPos+camRot*vpos(uv),wn=camRot*vnrm(uv);vec2 su=(wp.xz+wn.xz*0.75-shdB.xy)*shdB.z,eg=min(su,1.0-su);
      float e=smoothstep(0.0,0.05,min(eg.x,eg.y))*(1.0-smoothstep(180.0,240.0,d0));
      if(e>0.002){vec4 m=texture2D(tShd,su);float op=mix(m.g,1.0,clamp((wp.y-m.a)/max(m.b,3.0),0.0,1.0)),df=0.0,bs=0.0;
        if(aoK.y>0.003&&natC.w>0.004){float ndl=max(dot(wn,sunW),0.0),sr=ndl*natC.w*3.0;df=sr/(sr+1.0);if(df>0.01){vec2 o=vec2(0.23,0.09)*shdB.z;float w=0.16+d0*0.004;
          bs=(smoothstep(-w,w,texture2D(tShd,su+o).r-wp.y)+smoothstep(-w,w,texture2D(tShd,su-o).r-wp.y)+smoothstep(-w,w,texture2D(tShd,su+vec2(-o.y,o.x)).r-wp.y)+smoothstep(-w,w,texture2D(tShd,su+vec2(o.y,-o.x)).r-wp.y))*0.25*aoK.y*e;
          if(rlK.z>0.002){bs=max(bs,ps);gSun=bs;sd=true;}c=mix(c,c*(1.0-df*0.8)*vec3(0.9,0.99,1.1),bs);}}
        c*=1.0-aoK.z*e*(1.0-op)*mix(0.22,0.34,natC.w)*(1.0-df*(1.0-bs)*0.85);}}
    if(!sd&&ps>0.002&&natC.w>0.004){vec3 wn=camRot*vnrm(uv);float ndl=max(dot(wn,sunW),0.0),sr=ndl*natC.w*3.0,df=sr/(sr+1.0);c=mix(c,c*(1.0-df*0.8)*vec3(0.9,0.99,1.1),ps);gSun=ps;}/* (out of the shade map's reach: the small things' shadows alone, laid the same way) */
    /* (2026-12-23, Step 2 realism, the owner: "Water and air: reflections, waterline foam, light haze over the river") a shade on water dims
       only the water's own dark body, never the sky and the sun's glint it reflects: Human vision's real water (waterrefl.js) leaves its mark in
       the picture's alpha, -(16 + 8 x the body's share of its light), and every darkening above is given back to the rest, in light (the town's
       colours are display values, light to the power 2.2). Nothing else writes a negative alpha, so every other pixel and look is as before */
    {float wa=texture2D(tS,uv).a;if(wa<-8.0){float wb=clamp((-wa-16.0)*0.125,0.0,1.0);/* (a boat's wake keeps its mark inside this range itself: reallight.js foam) */vec3 r=clamp(c/max(c0,vec3(1e-4)),0.0,1.0);c=c0*pow(wb*pow(r,vec3(2.2))+(1.0-wb),vec3(1.0/2.2));}}
    if(aoK.w>0.003)c=1.0-pow(max(1.0-c,0.0),vec3(1.0+0.42*aoK.w));
    return c;}
  vec3 natL(vec3 c,vec2 uv,float d0){bool sk=d0>cfar*0.5;if(natK.x>0.001){if(!sk)c=bldL(c,uv,d0);else if(aoK.w>0.003)c=1.0-pow(max(1.0-c,0.0),vec3(1.0+0.2*aoK.w));}if(natC.w<0.004||natK.x+natK.y<0.001)return c;
    if(!sk&&natK.x>0.001&&natS.w>0.5&&d0<150.0){vec3 wp=camPos+camRot*vpos(uv);vec2 cu=(wp.xz-canB.xy)*canB.z;
      if(cu.x>0.002&&cu.y>0.002&&cu.x<0.998&&cu.y<0.998){vec4 m=texture2D(tCan,cu);
        if(m.r+m.a>0.004){float dh=wp.y-(m.g-100.0);if(dh>0.25&&dh<4.5)m=texture2D(tCan,cu-natS.xy*(dh*canB.z));/* (above the ground: where its own ray to the sun meets the crowns) */
          vec2 sl=natS.xy;float sL=length(sl);vec2 sd=sL>1e-3?sl/sL:vec2(1.0,0.0);vec2 sp=wp.xz-sl*max(dh,0.0);float al=dot(sp,sd);vec2 pp=sp-sd*al+sd*al/(1.0+0.5*sL);/* (a fleck is an image of the sun: long when it is low) */
          float wt=uTime*(0.7+0.9*uWind.z);vec2 q=pp*1.3+uWind.xy*(0.08+0.2*uWind.z)*(sin(wt*1.3+sp.x*0.23)+0.6*sin(wt*2.3+sp.y*0.19));
          float n=vn(q)*0.55+vn(q*2.6+vec2(5.2,1.3))*0.3+vn(q*6.3+vec2(1.7,8.4)+wt*0.05)*0.15;
          float sf=mix(0.035,0.2,1.0-m.b),th=0.5+0.26*m.r,lit=smoothstep(th-sf,th+sf,n);
          float sh=max(m.r*(1.0-lit)*(1.0-smoothstep(2.6,4.5,dh)),dh<0.35?m.a:0.0);
          if(sh>0.004){vec3 wn=camRot*vnrm(uv);float ndl=max(dot(wn,sunW),0.0),sr=ndl*natC.w*3.0,df=sr/(sr+1.0);/* (df: the sun's part of the light there) */
            vec3 sc=c*(1.0-df*0.94)*mix(vec3(1.0),vec3(0.86,1.0,1.13),natK.w);c=mix(c,sc,min(max(sh-gSun,0.0)*natK.x,1.0));/* (Step 2: the leaves' shade only past the sun shadow already there) */}}}}
    if(natS.z>0.5&&natK.y>0.001){float r=texture2D(tRay,uv).r;if(r>0.002){float air=sk?0.15:smoothstep(1.0,28.0,d0);vec3 rl=min(natC.rgb*r*natK.y*air,vec3(0.85));c=1.0-(1.0-c)*(1.0-rl);
      if(natK.z>0.001&&!sk&&d0>2.0&&d0<80.0){float gs=max(1.5,1.0/(fwidth(vUv.y)*140.0));vec2 g=gl_FragCoord.xy/gs+vec2(uTime*0.21,uTime*0.08)+uWind.xy*uTime*0.12;vec2 ci=floor(g),f=fract(g);float h=h21(ci);
        if(h>0.94){vec2 pq=vec2(h21(ci+3.1),h21(ci+7.7))*0.6+0.2;float dd=length(f-pq);float tw=0.5+0.5*sin(uTime*(1.5+h*3.0)+h*40.0);c+=natC.rgb*exp(-dd*dd*70.0)*tw*min(r*3.0,1.0)*natK.z*0.5;}}}}
    return c;}
  /* THE FILMIC CURVE (Step 2): AgX (Troy Sobotka's, as three.js r160 has it) on linear light, with its darkest stop (rlT.y), a punch (rlT.z) and a
     saturation (rlT.w) of its own, so the night's dark blue keeps its depth and a lamp or a sunlit wall rolls off into white instead of clipping in a
     flat colour. In: linear sRGB light; out: the screen's values */
  vec3 agxC(vec3 x){vec3 x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+0.4298*x2+0.1191*x-0.00232;}
  vec3 agx(vec3 c){const mat3 S2R=mat3(0.6274,0.0691,0.0164,0.3293,0.9195,0.0880,0.0433,0.0113,0.8956),R2S=mat3(1.6605,-0.1246,-0.0182,-0.5876,1.1329,-0.1006,-0.0728,-0.0083,1.1187);
    const mat3 I=mat3(0.856627153315983,0.137318972929847,0.11189821299995,0.0951212405381588,0.761241990602591,0.0767994186031903,0.0482516061458583,0.101439036467562,0.811302368396859);
    const mat3 O=mat3(1.1271005818144368,-0.1413297634984383,-0.14132976349843826,-0.11060664309660323,1.157823702216272,-0.11060664309660294,-0.016493938717834573,-0.016493938717834257,1.2519364065950405);
    c=I*(S2R*c);c=clamp((log2(max(c,vec3(1e-10)))-rlT.y)/(4.026069-rlT.y),0.0,1.0);c=agxC(c);
    c=pow(max(c,vec3(0.0)),vec3(rlT.z));float l=dot(c,vec3(0.2126,0.7152,0.0722));c=max(vec3(l)+rlT.w*(c-l),vec3(0.0));/* (the look: punch, saturation) */
    c=R2S*pow(max(O*c,vec3(0.0)),vec3(2.2));return clamp(pow(max(c,vec3(0.0)),vec3(1.0/2.2)),0.0,1.0);}
  /* THE FLAT'S THINGS KEEP THEIR COLOURS (2026-12-27, the owner: "all interactive things in the apartment should remain always with no filter (even in nuit
     claire) for example piano and computers or guitars. plants"): green and blue in the mask (FLATK, flatkeep.js), drawn as Human vision draws the
     flat (mode 38's own sums, its filmic curve too; kpOn: 1 and the daylight), none of the look, no tint of the hour; only the outermost pixel is shared with the look */
  float kpM(vec2 uv){vec4 m=texture2D(tM,uv);return m.b*m.g*(1.0-m.r);}/* (its depth not asked again: only the edge's softness hangs on it) */
  vec3 kpCol(vec3 col,vec2 uv,float vg){float e=(kpM(uv+vec2(px.x,0.0))+kpM(uv-vec2(px.x,0.0))+kpM(uv+vec2(0.0,px.y))+kpM(uv-vec2(0.0,px.y)))*0.25,D=clamp(kpOn-1.0,0.0,1.0);
    vec3 c=sS(uv)+texture2D(tB,uv).rgb*(1.0-0.8*D)*bloom*1.25;float mx=max(c.r,max(c.g,c.b));if(mx>lmpK.x)c*=mix((lmpK.x*(1.0+lmpK.y*log(mx/lmpK.x)))/mx,1.0,D);
    vec3 sh=agx(pow(max(c,vec3(0.0)),vec3(2.2))*rlT.x),L3=vec3(dot(sh,vec3(0.299,0.587,0.114)));float gn=smoothstep(1.04,1.4,sh.g/max(max(sh.r,sh.b),0.004)),bs=sh.b/max(max(sh.r,sh.g*0.94),0.004),bn=smoothstep(1.02,1.16,bs)*(1.0-smoothstep(2.4,3.0,bs));
    sh=mix(sh,mix(L3,sh,0.5)*vec3(1.1,1.0,0.94),gn);sh=mix(sh,mix(L3,sh,0.4),bn);float bk=smoothstep(1.7,2.6,sh.r/max(sh.g,0.004))*smoothstep(1.05,1.4,sh.g/max(sh.b,0.004))*(1.0-smoothstep(0.72,0.95,sh.r));sh=mix(sh,mix(L3,sh,0.6)*vec3(1.03,1.0,0.98),bk);
    c=mix(sh*mix(vec3(0.97,0.99,1.03),vec3(1.0),smoothstep(0.1,0.6,L3.r)),sh,D)*mix(vg,1.0,mix(0.45,0.75,D));return mix(col,c,mix(0.6,1.0,smoothstep(0.0,1.0,e)));}
  /* THE AIR (Step 2): aerial perspective. Along the view ray the air thins with height over the river (rlH.y), so the far town fades into the sky's
     own colour at the horizon (hzC, warmer toward the sun: hzS) and the heights stand clearer; and a thin haze lies on the water itself (rlH.z, its
     height rlH.w), over the river and the basins, the far bank's foot softened by it. Worked out exactly for the ray's climb; linear light in and out */
  vec3 airL(vec3 L,vec2 uv){vec3 vr=camRot*vpos(uv);float d=length(vr);vec3 vd=vr/max(d,1e-3);float h0=max(camPos.y-waterY,0.0),h1=max(camPos.y+vr.y-waterY,0.0),dh=h1-h0;
    float k=rlH.y,e0=exp(-k*h0),e1=exp(-k*h1),F=abs(dh)>0.5?(e0-e1)/(k*dh):e0;
    float k2=1.0/rlH.w,f0=exp(-k2*h0),f1=exp(-k2*h1),F2=abs(dh)>0.05?(f0-f1)/(k2*dh):f0;
    float T=exp(-(rlH.x*F+rlH.z*F2)*d),mu=max(dot(vd,sunW),0.0);return L*T+mix(hzC,hzS,mu*mu*mu*mu)*(1.0-T);}
  void main(){
    float fK=0.0,fE=0.0;vec3 fW=vec3(1.0);vec2 sU=vUv;/* (where the sign mask is read: the dog's lens draws the picture in a little) *//* (a figure kept out of the hour's grade: its share, its edge's, its colour) */
    vec3 c=sS(vUv); vec3 b=texture2D(tB,vUv).rgb;
    b*=1.0-0.8*dayG;/* (2026-12-22: cones, barriers and lit signs don't glow in the sun) */c+=b*bloom*1.25; c=1.0-exp(-c*1.5);
    vec2 q=vUv-0.5; float vig=1.0-dot(q,q)*0.9;
    vec3 col;
    if(mode>12.5){ vec2 fc=gl_FragCoord.xy;float d0=lin(vUv);float far=1.0-smoothstep(150.0,520.0,d0);bool sky=d0>cfar*0.5;
      if(mode<15.5){ // ONE BIT: ordered dither, two inks, outlines; pressing the pair again changes the inks
        vec3 cf=tone(vUv,2.4);float l=pow(clamp(dot(cf,vec3(0.299,0.587,0.114))*1.3,0.0,1.0),0.62);float thr=b4(0.5*fc)*0.25+b2(fc);
        vec3 ink=vec3(0.12,0.11,0.13),paper=vec3(0.93,0.9,0.8),line=ink;
        if(alt>0.5&&alt<1.5){ink=vec3(0.06,0.21,0.12);paper=vec3(0.62,0.74,0.22);line=ink;}/* pocket green */
        else if(alt>1.5&&alt<2.5){ink=vec3(0.05,0.2,0.5);paper=vec3(0.86,0.92,1.0);line=paper;}/* blueprint */
        else if(alt>2.5&&alt<3.5){ink=vec3(0.05,0.025,0.0);paper=vec3(1.0,0.66,0.12);line=paper*0.85;}/* amber screen */
        else if(alt>3.5){ink=vec3(0.1,0.11,0.3);paper=vec3(1.0,0.74,0.78);line=ink;}/* rose & navy */
        col=mix(ink,paper,step(thr,l));col=mix(col,line,smoothstep(0.04,0.1,dedge(vUv,1.0))*far);}
      else if(mode<16.5){ // COSMOS: cool starlight, every edge rimmed in blue-violet, the glow of a hundred galaxies
        vec3 cf=tone(vUv,1.5);vec3 g=grade(cf);g=mix(g,g*vec3(0.78,0.82,1.15),0.5);
        if(!sky){vec3 n=vnrm(vUv);vec3 wn=camRot*n;float rim=pow(1.0-clamp(n.z,0.0,1.0),3.0);g+=vec3(0.45,0.5,1.0)*rim*0.35*(0.4+0.6*clamp(wn.y,0.0,1.0))*far;
          if(wn.y>0.8){vec3 vd=normalize(camRot*vpos(vUv));vec3 vr=transpose(camRot)*vec3(vd.x,-vd.y,vd.z);/* the floor is a still mirror: whatever sky it reflects, it shows */
            if(vr.z<-0.01){vec2 ruv=vec2(vr.x/(-vr.z)/(tanH*px.y/px.x),vr.y/(-vr.z)/tanH)*0.5+0.5;ruv+=vec2(vn(fc*0.05+uTime*0.3)-0.5,vn(fc*0.05-uTime*0.25)-0.5)*px*3.0;
              if(ruv.x>0.0&&ruv.x<1.0&&ruv.y>0.0&&ruv.y<1.0&&lin(ruv)>cfar*0.5)g=mix(g,tone(ruv,1.5)*0.9+g*0.25,smoothstep(0.8,0.95,wn.y)*0.75*smoothstep(1.0,0.86,ruv.y)*smoothstep(0.0,0.06,ruv.x)*smoothstep(1.0,0.94,ruv.x));}}}/* (faded toward the screen's edges: no hard-cut panes of sky on the floor) */
        col=g*vig+texture2D(tB,vUv).rgb*bloom*0.45*vec3(0.8,0.85,1.2);}
      else if(mode<17.5){ // GOLDEN HOUR: a low honey sun, violet shade, beams the buildings and trees cut, a warm rim on whatever faces the sun, almost no glow
        vec3 g=grade(tone(vUv,1.2));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(g*vec3(0.92,0.78,0.98),g*vec3(1.16,1.0,0.74),smoothstep(0.12,0.7,l));
        float lo=(1.0-smoothstep(0.06,0.18,sunW.y))*(1.0-lk.y)*lk.x;g=mix(g,g*vec3(1.06,0.84,0.98)+vec3(0.025,0.0,0.04)*(1.0-l),lo*0.65);/* SUNSET: the sun on the rim: redder light, the shade gone violet (in the evening) */
        /* (2026-11-30, one pair with Sunset / Sunrise) SUNRISE in the morning (lk.y): cool blue shade, a low mist on the ground; after dark a warm night (lk.x low) */
        if(lk.y>0.01){g=mix(g,g*vec3(0.88,0.9,1.08),lk.y*(1.0-smoothstep(0.12,0.75,l)));if(!sky){vec3 wp=camPos+camRot*vpos(vUv);g=mix(g,vec3(1.0,0.88,0.84),(1.0-smoothstep(0.3,4.5,wp.y-cloudY))*(1.0-exp(-d0*0.02))*0.38*lk.y);}}
        g=mix(g,g*vec3(1.12,0.96,0.78)+vec3(0.02,0.008,0.0),(1.0-lk.x)*0.6);
        if(!sky){vec3 wn=camRot*vnrm(vUv);float ndl=max(dot(wn,sunW),0.0);g+=mix(mix(vec3(1.0,0.62,0.26),vec3(1.0,0.66,0.42),lk.y),vec3(1.0,0.42,0.22),lo)*ndl*ndl*0.12*sunVis(vUv,d0)*far*lk.x;}g=shoulder(g);/* (keep the sun-struck walls from burning out: their stones still show) */
        g=mix(g,mix(mix(vec3(1.0,0.7,0.38),vec3(1.0,0.84,0.76),lk.y),vec3(0.95,0.5,0.46),lo),(1.0-exp(-d0*0.0045))*mix(0.16,0.42,lk.x));
        float shaft=0.0;if(sunOn>0.5&&lk.x>0.4){vec2 tc=vUv,dl=(vUv-sunUV)/28.0;float il=1.0;for(int i=0;i<28;i++){tc-=dl;shaft+=step(cfar*0.5,lin(clamp(tc,0.0,1.0)))*il;il*=0.94;}shaft*=0.03*smoothstep(1.3,0.15,length((vUv-sunUV)*vec2(px.y/px.x,1.0)));}
        col=(g+vec3(1.0,0.72,0.36)*shaft+texture2D(tB,vUv).rgb*bloom*(sky?0.22:0.06))*vig;}
      else if(mode<19.5){ // SUNKEN: the water sways, caustic light dances on everything that faces up, shafts from the surface, deep teal far away
        vec2 uv=vUv+vec2(sin(vUv.y*24.0+uTime*1.3),cos(vUv.x*20.0+uTime*1.1))*px*1.6;vec3 g=tone(uv,1.5)*vec3(0.55,0.95,1.0);float du=lin(uv),fk=1.0-exp(-du*0.03);
        if(du<cfar*0.5){vec3 wn=camRot*vnrm(uv);vec3 wp=camPos+camRot*vpos(uv);vec2 p=wp.xz*0.55;float t=uTime*0.6,cau=0.0;
          for(int k=0;k<3;k++){vec2 q2=p*(1.0+float(k)*0.7)+vec2(t*(0.3+float(k)*0.2),-t*0.25);cau+=pow(1.0-abs(sin(q2.x+sin(q2.y*1.3+t))*sin(q2.y+sin(q2.x*1.1-t))),6.0);}
          g+=vec3(0.55,1.0,0.9)*cau*0.33*clamp(wn.y*0.8+0.3,0.0,1.0)*(1.0-fk);}
        g=mix(g,vec3(0.02,0.2,0.25),fk);g+=vec3(0.4,0.9,0.85)*pow(vn(vec2(vUv.x*7.0+vUv.y*1.5+uTime*0.08,uTime*0.05)),3.0)*smoothstep(0.1,1.0,vUv.y)*0.22;
        col=g*vig+texture2D(tB,uv).rgb*bloom*vec3(0.5,1.0,0.9)*0.6;}
      else if(mode<21.5){ // WINTER: snow on everything that faces the sky; by day soft and white, by night blue under the moon, glittering, the windows warm
        vec3 g=grade(tone(vUv,1.5));float l=dot(g,vec3(0.299,0.587,0.114));g=alt<0.5?clamp((mix(vec3(l),g,0.85)*vec3(0.94,0.98,1.06)-0.05)*1.15,0.0,1.0):mix(vec3(l),g,0.9)*vec3(0.86,0.93,1.12);
        if(!sky){vec3 wn=camRot*vnrm(vUv);vec3 wp=camPos+camRot*vpos(vUv);float sn=smoothstep(0.45,0.75,wn.y+(vn(wp.xz*2.0)-0.5)*0.35)*(1.0-step(wp.y,waterY+0.35)*0.92);/* (the river stays dark open water: no snow lies on it) */
          vec3 snow=alt<0.5?vec3(0.95,0.97,1.0)*(0.8+0.25*l):vec3(0.4,0.48,0.7)*(0.5+1.5*l)+vec3(0.03,0.04,0.08);g=mix(g,snow,sn*0.9);
          g+=vec3(1.0)*step(0.985,h21(floor(wp.xz*30.0)))*sn*(alt<0.5?0.22:0.45)*(0.5+0.5*sin(uTime*3.0+wp.x*9.0))*far;}/* (and it glitters) */
        col=(g+texture2D(tB,vUv).rgb*bloom*(alt<0.5?0.15:0.55)*vec3(1.0,0.9,0.75))*vig;}
      else if(mode<23.5){ vec3 cf=tone(vUv,1.5);
        if(alt>0.5){ // RAINY MIRROR CITY: a warm wet night in heavy rain, every street a mirror of the lamps and the windows, rings where the drops land
          vec3 g=grade(c);float l=dot(g,vec3(0.299,0.587,0.114));g=mix(g*vec3(0.8,0.86,1.02),g*vec3(1.16,0.98,0.78),smoothstep(0.2,0.7,l));
          if(!sky){vec3 n=vnrm(vUv);vec3 wn=camRot*n;if(wn.y>0.75){vec3 P0=vpos(vUv),wp=camPos+camRot*P0;vec2 ruv;float hit=ssr(P0,reflect(normalize(P0),n),ruv);
            ruv+=vec2(vn(wp.xz*3.0+uTime*1.7)-0.5,vn(wp.xz*3.0-uTime*1.4)-0.5)*px*7.0;vec3 rc=tone(ruv,1.5)*1.1+texture2D(tB,ruv).rgb*bloom*0.9;
            vec2 cq=wp.xz*1.3+vec2(h21(floor(wp.xz*0.37))*7.0);vec2 cl=floor(cq);float ph=fract(uTime*0.9+h21(cl)*5.0);float rr=length(fract(cq)-0.5-(vec2(h21(cl+3.1),h21(cl+7.7))-0.5)*0.4);float rings=smoothstep(0.03,0.0,abs(rr-ph*0.45))*(1.0-ph)*step(0.55,h21(cl+floor(uTime*0.9+h21(cl)*5.0)*1.31))*0.18;/* (a drop lands here and there, a ring spreading and fading) */
            g=mix(g*0.5,rc,hit*0.72)+rings*vec3(0.7,0.62,0.5)*far;}}
          col=(g+texture2D(tB,vUv).rgb*bloom*vec3(1.0,0.82,0.6)*0.7)*vig;}
        else{ // CHROME: every surface polished: a studio of bright strip lights above, the dark floor below, and the town itself mirrored in the floors
        if(sky)col=grade(cf);else{vec3 n=vnrm(vUv);vec3 wn=camRot*n;vec3 P0=vpos(vUv),vd=normalize(P0),rv=reflect(vd,n),r=camRot*rv;float ry=r.y,az=atan(r.x,r.z);
          vec3 env=ry>0.0?mix(vec3(0.96,0.9,0.88),vec3(0.5,0.66,0.82),smoothstep(0.0,0.7,ry)):mix(vec3(0.62,0.6,0.64),vec3(0.035,0.035,0.05),smoothstep(0.0,0.22,-ry));
          env+=vec3(1.0)*(smoothstep(0.025,0.0,abs(ry-0.16))*0.9+smoothstep(0.018,0.0,abs(ry-0.4))*0.7)+vec3(1.0,0.98,0.96)*smoothstep(0.97,1.0,sin(az*3.0))*smoothstep(0.05,0.25,ry)*smoothstep(0.85,0.6,ry)*0.9;
          float fres=pow(1.0-max(n.z,0.0),2.5);float l=dot(cf,vec3(0.299,0.587,0.114));col=env*(0.78+0.4*fres)*(0.8+0.35*l)+cf*0.07;
          vec2 ruv=vUv;float hit=wn.y>0.75?ssr(P0,rv,ruv):0.0;col=mix(col,tone(ruv,1.5)*1.05+env*0.1,hit*0.8);
          if(wn.y>0.75&&(camPos+camRot*P0).y<waterY+0.4)col=mix(col*0.22+vec3(0.015,0.02,0.03),tone(ruv,1.5)*0.75,hit*0.6);/* the river: dark polished steel holding the town, not a white sheet */
          col=mix(col,vec3(0.05,0.05,0.07),smoothstep(0.05,0.12,dedge(vUv,1.2))*0.55*far);col=mix(col,vec3(0.8,0.82,0.86),1.0-exp(-d0*0.004));}
        col=(col+texture2D(tB,vUv).rgb*bloom*(sky?0.3:0.12))*vig;}}
      else if(mode<24.5){ // STARRY NIGHT: the town as it is; only the sky is Van Gogh's painting (LANTERN NIGHT: the same, under a plain night sky)
        /* (2026-12-06, the owner: "more pixelated and not blurry. and gray": the glow's soft halo was the blur, and Pixel's tones (pxQ) snapped every
           quiet colour to grey. Now a coarser grid (pix 4), no glow but a touch on the lamps, the colours pushed to the painting's own: the shade
           ultramarine, the light chrome yellow, each channel in eight steps, so the hue holds and nothing goes grey) */
        vec3 g=sky?texture2D(tS,vUv).rgb:1.0-exp(-(sS(vUv)+b*bloom*0.25)*1.5);float l=dot(g,vec3(0.299,0.587,0.114));g=max(mix(vec3(l),g,sky?1.45:1.6),0.0);
        g=mix(g,g*vec3(0.5,0.72,1.5)+vec3(0.0,0.015,0.07),(1.0-smoothstep(0.06,0.5,l))*0.8);g=mix(g,g*vec3(1.2,1.06,0.5)+vec3(0.07,0.05,0.0),smoothstep(0.42,0.85,l)*0.75);
        vec3 q=floor(sqrt(clamp(g*(sky?1.0:vig),0.0,1.0))*7.0+0.5)/7.0;col=q*q;}/* (round 5: in pixels) */
      else if(mode<25.5){
        if(alt>0.5){ // FLASHLIGHT: a total blackout; the only light is the little torch Miko carries
          vec3 wp=camPos+camRot*vpos(vUv),v=wp-torchP;float dl=max(length(v),0.01);float cone=sky?0.0:smoothstep(0.83,0.95,dot(v/dl,torchD))*(1.0-smoothstep(7.0,20.0,dl));float spill=sky?0.0:exp(-dl*0.45)*1.8;/* (round Miko the torch's own glow: he never disappears) */
          col=tone(vUv,1.6)*(cone*1.3+spill)*vec3(1.0,0.96,0.88)+vec3(0.003,0.003,0.006);}
        else{ // RED: the whole town under a red moon: one red light over everything, the shadows nearly black, the brightest things burning pale
        vec3 cf=tone(vUv,1.6);float l=pow(clamp(dot(cf,vec3(0.299,0.587,0.114))*1.3,0.0,1.0),0.85);
        vec3 r=l<0.5?mix(vec3(0.025,0.0,0.006),vec3(0.78,0.05,0.06),l/0.5):mix(vec3(0.78,0.05,0.06),vec3(1.0,0.66,0.58),(l-0.5)/0.5);
        col=mix(r,cf*vec3(1.0,0.3,0.3),0.18);col=mix(col,vec3(0.012,0.0,0.002),smoothstep(0.04,0.1,dedge(vUv,1.2))*far*0.55);col=(col+texture2D(tB,vUv).rgb*bloom*vec3(1.0,0.18,0.15)*0.65)*vig;}}
      else if(mode<27.5){ // FROZEN TIME: a cool, silvery stillness; the light holds its breath
        vec3 g=grade(c);float l=dot(g,vec3(0.299,0.587,0.114));g=mix(vec3(l),g,0.32)*vec3(0.9,0.97,1.08)+vec3(0.015,0.02,0.03);g=mix(g,vec3(0.78,0.83,0.92)*(0.6+l*0.5),smoothstep(0.55,1.0,l)*0.3);
        if(!sky)g=mix(g,g*0.7,smoothstep(0.04,0.1,dedge(vUv,1.2))*far*0.6);col=(g+texture2D(tB,vUv).rgb*bloom*vec3(0.7,0.82,1.0)*0.45)*vig;}
      else if(mode<28.5){ // BIOLUMINESCENT NIGHT: trees, grass and the river glow cyan and violet, breathing; paw prints light up and fade
        vec3 cs=texture2D(tS,vUv).rgb;vec3 g=grade(c)*vec3(0.55,0.62,0.9)*0.85;
        if(!sky){vec3 wn=camRot*vnrm(vUv);vec3 wp=camPos+camRot*vpos(vUv);float green=max(smoothstep(1.03,1.22,cs.g/(max(cs.r,cs.b)+0.0004)),smoothstep(1.25,1.6,cs.g/(cs.r+0.0004))*smoothstep(0.85,1.1,cs.g/(cs.b+0.0004)))*step(0.0004,cs.g);/* (under the blue night light grass reads green against red, not blue) */
          float n=vn(wp.xz*0.35+uTime*0.05)*0.6+vn(wp.xz*1.3-uTime*0.08)*0.4;vec3 bio=mix(vec3(0.1,1.0,0.9),vec3(0.65,0.3,1.0),smoothstep(0.35,0.7,n));float pulse=0.75+0.25*sin(uTime*1.3+wp.x*0.2+wp.z*0.15);
          g+=bio*green*(0.65+0.8*smoothstep(0.3,0.9,n))*pulse*far;
          float water=step(0.9,wn.y)*(1.0-smoothstep(waterY+0.8,waterY+2.0,wp.y));float rip=pow(vn(wp.xz*0.6+vec2(uTime*0.3,uTime*0.17)),3.0)+pow(vn(wp.xz*2.1-uTime*0.4),4.0)*0.6;
          g+=mix(vec3(0.05,0.8,0.9),vec3(0.5,0.25,1.0),vn(wp.xz*0.05))*water*(0.2+rip*1.3);
          {float mz=smoothstep(0.55,0.85,vn(wp.xz*0.9+wp.y*0.3))*smoothstep(0.5,0.78,vn(wp.xz*7.0+vec2(wp.y*2.0)));g+=bio*mz*(0.1+0.12*pulse)*(1.0-water)*(0.35+0.65*step(0.7,wn.y))*(1.0-smoothstep(30.0,110.0,d0));}/* glowing moss in the paving joints and up the walls' feet: the streets breathe too */
          for(int i=0;i<16;i++){vec4 pw=paws[i];float age=uTime-pw.w;if(age<0.0||age>6.0)continue;float dd=length(wp.xz-pw.xz);g+=vec3(0.3,1.0,0.95)*(1.0-smoothstep(0.04,0.1,dd))*step(abs(wp.y-pw.y),0.5)*step(0.6,wn.y)*exp(-age*0.6)*1.6;}}
        col=(g+texture2D(tB,vUv).rgb*bloom*vec3(0.45,0.85,1.0)*0.7)*vig;}
      else if(mode<29.5){ // ALIEN DAY: a lilac day under two moons; the trees purple, the grass teal
        vec3 cs=texture2D(tS,vUv).rgb;vec3 g=grade(tone(vUv,1.4));float l=dot(g,vec3(0.299,0.587,0.114));
        if(!sky){vec3 wn=camRot*vnrm(vUv);float green=smoothstep(1.03,1.22,cs.g/(max(cs.r,cs.b)+0.002))*step(0.003,cs.g);vec3 tree=vec3(0.62,0.26,0.88)*(0.35+l*1.4),grass=vec3(0.1,0.85,0.78)*(0.3+l*1.3);
          g=mix(g,mix(tree,grass,smoothstep(0.7,0.88,wn.y)),green*0.92);g=mix(g,g*vec3(0.94,0.9,1.12),0.35);g=clamp((mix(vec3(dot(g,vec3(0.333))),g,1.18)-0.045)*1.12,0.0,1.0);g=mix(g,vec3(0.8,0.72,0.95),(1.0-exp(-d0*0.003))*0.3);}/* (crisper: it read washed out) */
        col=(shoulder(g)+texture2D(tB,vUv).rgb*bloom*(sky?0.3:0.08))*vig;}
      else if(mode<30.5){ // TOTAL ECLIPSE: noon gone dark, a sunset burning all round the horizon, the lamps coming on
        vec3 g=grade(tone(vUv,1.5));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(vec3(l),g,0.75)*vec3(0.78,0.8,0.98);
        if(!sky)g=mix(g,vec3(0.55,0.25,0.15),(1.0-exp(-d0*0.004))*0.45);col=pxQ((g+texture2D(tB,vUv).rgb*bloom*vec3(1.0,0.85,0.6)*0.9)*vig);}/* (round 5: in pixels) */
      else if(mode<31.5){ // MORNING RISE: the sun just up over the islands, cool blue shade, low mist on the ground, beams through the streets
        vec3 g=grade(tone(vUv,1.4));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(g*vec3(0.88,0.88,1.06),g*vec3(1.16,1.02,0.86),smoothstep(0.12,0.75,l));
        if(!sky){vec3 wn=camRot*vnrm(vUv);vec3 wp=camPos+camRot*vpos(vUv);float ndl=max(dot(wn,sunW),0.0);g+=vec3(1.0,0.66,0.42)*ndl*ndl*0.13*sunVis(vUv,d0)*far;
          float mist=(1.0-smoothstep(0.3,4.5,wp.y-cloudY))*(1.0-exp(-d0*0.02));g=mix(g,vec3(1.0,0.88,0.84),mist*0.38);}
        g=shoulder(g);g=mix(g,vec3(1.0,0.84,0.76),(1.0-exp(-d0*0.0028))*0.26);
        float shaft=0.0;if(sunOn>0.5){vec2 tc=vUv,dl=(vUv-sunUV)/28.0;float il=1.0;for(int i=0;i<28;i++){tc-=dl;shaft+=step(cfar*0.5,lin(clamp(tc,0.0,1.0)))*il;il*=0.94;}shaft*=0.022*smoothstep(1.3,0.15,length((vUv-sunUV)*vec2(px.y/px.x,1.0)));}
        col=shoulder(g+vec3(1.0,0.8,0.6)*shaft+texture2D(tB,vUv).rgb*bloom*(sky?0.12:0.06))*vig;}/* (looking into the sun no longer whites out the screen) */
      else if(mode<32.5){ // ABOVE THE CLOUDS: a sea of cloud fills the streets at sunrise, roofs and steeples standing out of it; down in it, all soft white
        vec3 g=grade(tone(vUv,1.4));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(g*vec3(0.9,0.9,1.06),g*vec3(1.14,1.02,0.88),smoothstep(0.12,0.75,l));
        vec3 P0=vpos(vUv),vd=normalize(camRot*P0);float L=sky?1e5:length(P0);
        if(camPos.y>cloudY+0.05){if(vd.y<-0.0005){float tp=(camPos.y-cloudY)/(-vd.y);if(tp<L){vec3 cp=camPos+vd*tp;float n=vn(cp.xz*0.04+uTime*0.012)*0.55+vn(cp.xz*0.13-uTime*0.02)*0.3+vn(cp.xz*0.5+uTime*0.03)*0.15;
          float tw=pow(max(dot(normalize(vec3(sunW.x,0.0,sunW.z)),normalize(vec3(vd.x,0.0,vd.z))),0.0),4.0);vec3 cc=mix(vec3(0.66,0.68,0.86),vec3(1.0,0.93,0.9),smoothstep(0.32,0.72,n))+vec3(1.0,0.62,0.4)*tw*0.4*smoothstep(0.4,0.8,n);
          cc=mix(cc,vec3(1.0,0.86,0.82),1.0-exp(-tp*0.0025));g=mix(g,cc,1.0-exp(-(L-tp)*0.9));}}}
        else g=mix(g*1.05+0.04,vec3(0.95,0.93,0.95),(1.0-exp(-min(L,400.0)*0.028))*0.96);/* (inside the cloud the nearest few metres stay clear: Miko can still find his way) */
        col=shoulder(g+texture2D(tB,vUv).rgb*bloom*(sky?0.12:0.08))*vig;}/* (no white blot of glare round the sun) */
      else if(mode<33.5){ // AUTUMN: the trees gone orange and red, leaves lying on everything that faces the sky
        vec3 cs=texture2D(tS,vUv).rgb;vec3 g=grade(tone(vUv,1.45));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(g*vec3(0.9,0.86,0.96),g*vec3(1.14,1.0,0.8),smoothstep(0.2,0.7,l));
        if(!sky){vec3 wn=camRot*vnrm(vUv);vec3 wp=camPos+camRot*vpos(vUv);float green=smoothstep(1.03,1.22,cs.g/(max(cs.r,cs.b)+0.002))*step(0.003,cs.g);
          float n=vn(wp.xz*0.35+vec2(wp.y*0.4));vec3 fall=mix(vec3(0.98,0.48,0.1),vec3(0.78,0.16,0.07),smoothstep(0.3,0.7,n));fall=mix(fall,vec3(0.98,0.78,0.22),smoothstep(0.62,0.85,vn(wp.xz*1.1+3.0)));g=mix(g,fall*(0.3+l*1.5),green*0.92);
          /* fallen leaves: real little leaves, each its own colour and turn, in drifts; far off the drifts are a warm tint; on the river only a few float */
          float up=smoothstep(0.78,0.92,wn.y),onW=step(wp.y,waterY+0.35),pt=smoothstep(0.38,0.68,vn(wp.xz*0.8)*0.65+vn(wp.xz*2.9)*0.35)*(1.0-onW*0.85),lv=0.0;vec3 lc=vec3(0.0);
          for(int k=0;k<2;k++){vec2 lp=wp.xz*(3.3+float(k)*2.1)+float(k)*7.3;vec2 ci=floor(lp),cq=fract(lp)-0.5;float hh=h21(ci+float(k)*3.1),an=hh*31.4;vec2 dq=cq-(vec2(h21(ci+5.2),h21(ci+8.9))-0.5)*0.4;vec2 rq=vec2(cos(an)*dq.x-sin(an)*dq.y,sin(an)*dq.x+cos(an)*dq.y);
            float lf=smoothstep(0.3,0.24,length(rq*vec2(1.0,2.0))+abs(rq.y)*0.6)*step(h21(ci+11.7),pt);vec3 cc=hh<0.3?vec3(0.9,0.36,0.08):hh<0.55?vec3(0.74,0.15,0.06):hh<0.8?vec3(0.96,0.7,0.18):vec3(0.55,0.3,0.1);lc=mix(lc,cc*(0.85+0.3*h21(ci+2.0)),lf*(1.0-lv));lv=max(lv,lf);}
          float nearL=1.0-smoothstep(20.0,55.0,d0);g=mix(g,lc*(0.35+l*1.2),lv*up*nearL*0.92);g=mix(g,g*vec3(1.25,0.85,0.55),pt*up*(1.0-nearL)*0.45*far);}
        col=(shoulder(g)+texture2D(tB,vUv).rgb*bloom*vec3(1.0,0.8,0.55)*0.2)*vig;}
      else if(mode<34.5){ // SPRING STORM: everything wet and green, the streets shining, lightning now and then
        vec3 cs=texture2D(tS,vUv).rgb;vec3 g=grade(tone(vUv,1.5));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(vec3(l),g,1.15)*vec3(0.9,1.0,0.98);
        if(!sky){vec3 n=vnrm(vUv);vec3 wn=camRot*n;float green=smoothstep(1.03,1.22,cs.g/(max(cs.r,cs.b)+0.002))*step(0.003,cs.g);g=mix(g,g*vec3(0.75,1.35,0.85),green*0.7);}/* (the streets shine when it really rains: the wet pass) */
        col=(g+texture2D(tB,vUv).rgb*bloom*0.35)*vig;}
      else if(mode<35.5){ // NO GLASSES: Miko's own eyes, a dog's: two kinds of cone, blue and yellow (reds and greens fold into ochre, olive and grey), sharp up close and softer far off, a little more seen in the dark
        /* a dog's wide view (2026-11-30): a wider lens (fov +16) drawn in a little toward the middle, so the edges are gently compressed
           rather than stretched, and soft at the rim, where a dog's eye sees motion more than detail */
        vec2 dq=vUv-0.5,da=dq*vec2(px.y/px.x,1.0);float r2=dot(da,da)/max(dot(vec2(0.5*px.y/px.x,0.5),vec2(0.5*px.y/px.x,0.5)),1e-4);vec2 du=0.5+dq*(0.9+0.1*r2);du=(floor(du/(2.0*px))+0.5)*2.0*px;sU=du;/* (round 5, in pixels: the lens's read snapped to a screen pixel's middle, where one bilinear read is the mean of its four, so the pixels hold still) */
        b=texture2D(tB,du).rgb*(1.0-0.65*lk.x);c=1.0-exp(-(sS(du)+b*bloom*1.25)*1.5);d0=lin(du);sky=d0>cfar*0.5;
        float fg=fig4(du);/* (2026-12-06, the owner: "no glasses makes us see no humans": the people folded into the street's ochre and grey, went soft past 16 m and into the air, and by night into the dark. Now from the figure mask: sharp, out of the air, their colours kept, lifted by night, a dark line round them) */
        float sb=max(sky?0.45:smoothstep(16.0,120.0,d0),smoothstep(0.45,1.0,r2)*0.7)*(1.0-fg);vec3 g=c;
        if(sb>0.01){vec2 o=px*(1.6+1.4*smoothstep(0.45,1.0,r2));vec3 s4=(texture2D(tS,du+o).rgb+texture2D(tS,du-o).rgb+texture2D(tS,du+vec2(o.x,-o.y)).rgb+texture2D(tS,du+vec2(-o.x,o.y)).rgb)*0.25;g=mix(g,1.0-exp(-(s4+b*bloom*1.25)*1.5),sb*0.75);}/* (no blur near the middle: only the far town and the rim go soft) */
        g=natL(g,du,d0);/* (2026-12-21, the owner: "perfect the nature vibe": the leaf shade and the shafts, natL) */
        if(!sky){float dk=smoothstep(14.0,380.0,d0);g=mix(g,mix(vec3(0.07,0.16,0.21),vec3(0.6,0.72,0.84),lk.x)+g*0.4,dk*0.6*(1.0-fg*0.9));}/* (round 5, Pixel's depth: the far town into the air, its colour by the hour) */
        vec3 L=g*g;vec3 dc=vec3(dot(L.rg,vec2(0.29275,0.70725)));dc.b=L.b+0.02234*(L.g-L.r);dc=sqrt(max(dc,0.0));/* the dichromat's view (Viénot): red and green read as one */
        float l=dot(dc,vec3(0.299,0.587,0.114));dc=mix(vec3(l),dc,0.88);dc=mix(dc,grade(dc),0.35);
        dc+=vec3(0.016,0.018,0.024)*(1.0-smoothstep(0.0,0.3,l));dc=pow(max(dc,0.0),vec3(0.93));/* the dark lifted a little: more rods */
        if(fg>0.5){float fl=dot(dc,vec3(0.299,0.587,0.114));dc=mix(vec3(fl),dc,1.3);dc=mix(dc,pow(max(dc-0.03,0.0),vec3(0.86))*1.3*(0.75+0.5*smoothstep(0.1,0.6,fl)),1.0-lk.x);}/* (2026-12-22: lifted by a gain now, not by adding light: dark clothes had gone a milky grey and everyone near the lens looked see-through) *//* (a dog sees people first: their colours fuller, by night out of the dark) */
        else{vec2 o2=2.0*px;if(texture2D(tM,du+vec2(o2.x,0.0)).r+texture2D(tM,du-vec2(o2.x,0.0)).r+texture2D(tM,du+vec2(0.0,o2.y)).r+texture2D(tM,du-vec2(0.0,o2.y)).r>0.01){
          float fo=max(max(fig4(du+vec2(o2.x,0.0)),fig4(du-vec2(o2.x,0.0))),max(fig4(du+vec2(0.0,o2.y)),fig4(du-vec2(0.0,o2.y))));dc=mix(dc,vec3(0.2,0.165,0.145),fo*0.74);}}/* (one pixel of ink round them; 2026-12-29, the owner: "make it not black but rather another color": a soft dark brown) */
        col=pxQ(dc*mix(1.0,vig,0.45));}/* (round 5: in pixels, Pixel's steps; the rods' moving grain went: no dither, nothing crawls) */
      else if(mode<36.5){ // MINUIT (2026-11-30, was the sepia postcard): a vintage print laid in a running colour gradient, indigo through magenta and rose to peach by
        /* night, teal through coral to cream by day; (round 4) printed in grain like the owner's risograph reference, no static. Its people
           are shadows: by night black, rimmed white where the lamps catch them (the light just beside them sets the rim); by day white, their sides
           darkened by the light. Miko too: the figure mask draws her the same */
        vec2 dq=vUv-0.5;vec3 g=tone(vUv,1.5);/* (round 4: the planes no longer part at the corners: a clean print) */
        vec3 W3=vec3(0.299,0.587,0.114);float l=dot(g,W3),dw=lk.x;
        /* (2026-11-30, round 3, the owner: "the filter around could have like a texture or dots of lime green, make the colors more dynamic and lighting,
           cause its very one color") a screen print in three inks over the gradient: by night deep purple shade, violet and magenta in the mids, the
           lamps' own pools turned amber and gold, the hottest cores cream; by day plum and teal shade, burnt orange mids, cream lights. The lime is a
           second screen of dots printed over the lights and mid-tones (denser where it's brighter, none in the deep shade or a lamp's hot core), a lime
           fringe round every light source, the trees lime by day, a lime band low in the sky. Light and shade read: the lit side of a thing climbs the
           ramp, its shade falls to purple. All procedural, fixed to the screen's pixels, no texture read but the glow the look already had */
        vec3 bb=texture2D(tB,vUv).rgb*bloom;float bl=dot(bb,W3),mx=max(g.r,max(g.g,g.b)),st=(mx-min(g.r,min(g.g,g.b)))/max(mx,1e-3);
        float wm=max(clamp((g.r-g.b)/max(mx,1e-3),0.0,1.0)*smoothstep(0.1,0.45,mx)*smoothstep(0.2,0.5,st),smoothstep(0.04,0.3,bl)*clamp((bb.r-bb.b)/max(max(bb.r,bb.g),1e-3),0.0,1.0));/* (warm light: a lamp's pool, a lit window, the sun) */
        float t=clamp(pow(l,0.78)*mix(1.18,0.94,dw)+(vUv.y-0.5)*0.08,0.0,1.0);t=mix(t,t*t*(3.0-2.0*t),0.7);vec3 dk=dcl(vUv,1.0+dw);t=clamp(t+dk.z*0.35+dk.y*0.45*(t>0.62?-1.0:1.0),0.0,1.0);/* (the flat painted things: their tone kept, a vivid mark a step off its ground: dcl) *//* (an S-curve: the shade sinks, the light lifts; round 4: the gradient holds still, so the grain does) */
        vec3 nA=vec3(0.02,0.008,0.05),nB=vec3(0.15,0.035,0.3),nC=vec3(0.5,0.1,0.62),nD=vec3(0.96,0.26,0.56),nE=vec3(1.0,0.82,0.66);
        vec3 dA=vec3(0.04,0.08,0.16),dB=vec3(0.3,0.09,0.3),dC=vec3(0.86,0.28,0.12),dD=vec3(1.0,0.56,0.2),dE=vec3(1.0,0.9,0.72);
        nB=mix(nB,vec3(0.05,0.12,0.32),(1.0-vUv.x)*0.45);dB=mix(dB,vec3(0.06,0.3,0.36),(1.0-vUv.x)*0.4);/* (the shade leans blue to the left: a chromatic bar across the picture) */
        wm=smoothstep(0.3,0.8,wm)*mix(1.0,0.5,dw);float cool=(1.0-smoothstep(0.02,0.2,(g.r-g.b)/max(mx,1e-3)))*smoothstep(0.06,0.3,mx);/* (only a real lamp's light runs warm; the sky-lit shade is cool) */
        dB=mix(dB,vec3(0.12,0.2,0.36),cool*0.6);dC=mix(dC,vec3(0.56,0.16,0.42),cool*0.75);dD=mix(dD,vec3(0.98,0.46,0.44),cool*0.6);/* (by day the shade plum and coral, the sun orange) */
        nC=mix(nC,vec3(0.78,0.1,0.42),wm);nD=mix(nD,vec3(1.0,0.4,0.18),wm);nE=mix(nE,vec3(1.0,0.84,0.46),wm);dD=mix(dD,vec3(1.0,0.66,0.22),wm);/* (a lamp's light runs magenta, orange, gold: never through grey) */
        vec3 A=mix(nA,dA,dw),B=mix(nB,dB,dw),C=mix(nC,dC,dw),D=mix(nD,dD,dw),E=mix(nE,dE,dw);
        /* (2026-11-30, round 4, the owner: "keep the same colors but create the art style of the image": the reference's speckle print in Minuit's
           inks. The halftone screens went. Three inks on the paper: the shade one solid ink (deep purple by night, navy-plum by day), the mid ink
           (violet and magenta / burnt orange), the light ink (rose and amber / orange), the paper (peach / cream) where the light is full; each
           step thrown to the next by the clumped grain (speck), so walls, ground and sky carry their texture in grain. Lime is a fourth ink, in
           grain: in the mids, round each light, the trees by day, a band low in the sky. Clean light, solid shadow, Minuit's silhouettes) */
        float n=speck(fc),n2=speck(fc+vec2(57.0,23.0)),dm0=lin(vUv),sk0=step(cfar*0.5,dm0),fk=(1.0-sk0)*smoothstep(40.0,420.0,dm0);
        float ts=clamp((t-0.1)/0.8+smoothstep(0.05,0.6,bl)*0.3,0.0,1.0);ts=mix(ts,0.5,fk*mix(0.35,0.2,dw));/* (the deep shade one ink, the full light bare paper; the lamps lift it; the far town eased toward the mid ink: depth) */
        ts*=1.0-smoothstep(0.35,0.95,length(dq*vec2(1.0,1.25))*1.3)*0.3;/* (the print's corners darker) */
        ts=smoothstep(0.04,0.96,ts);float qv=ts*2.0,qi=floor(qv),qs=qi+step(n,smoothstep(0.28,0.74,qv-qi));/* (speckle tuning: each ink flat, the grain only in the turn from one to the next) */vec3 I0=mix(A,B,0.6),I1=mix(C,D,0.5);
        vec3 r=qs<0.5?I0:qs<1.5?I1:E;qs*=1.5;/* (three inks: the shade, the mid, the paper; qs kept on the old scale below) */
        r=mix(r,g*1.15,smoothstep(0.45,0.85,st)*smoothstep(0.15,0.45,mx)*0.45*(1.0-wm*0.5)*step(0.5,qs));/* (a sign keeps its own colour where it's lit) */
        vec3 LIME=mix(vec3(0.68,1.0,0.2),vec3(0.62,0.92,0.1),dw);
        if(dw>0.01&&sk0<0.5){vec3 cs=texture2D(tS,vUv).rgb;float gr=smoothstep(1.04,1.22,cs.g/(max(cs.r,cs.b)+0.002))*step(0.003,cs.g);r=mix(r,qs<0.5?vec3(0.16,0.3,0.1):LIME,gr*dw*step(0.2,dw));}/* (by day the trees and lawns lime, their shade a dark green) */
        if(sk0>0.5)r=mix(r,LIME*mix(0.6,0.9,dw),step(n2,(1.0-smoothstep(0.42,0.62,vUv.y))*0.12));/* (a lime grain low in the sky) */
        float lc=smoothstep(0.26,0.42,ts)*(1.0-smoothstep(0.6,0.8,ts))*(1.0-sk0*0.7)*(1.0-wm*0.8)*mix(1.0,0.35+0.65*cool,dw);r=mix(r,LIME*mix(0.85,1.0,ts),step(n2,lc*0.05));/* (lime grain in the violet and magenta mids, never over the orange) */
        float fr=smoothstep(0.03,0.28,bl)*(1.0-smoothstep(0.45,1.0,bl+t*0.3));r=mix(r,LIME,step(n2,fr*mix(0.14,0.07,dw)));/* (speckle tuning: the lime sparse) *//* (a lime grain round each light; its core stays gold and cream) */
        r*=0.97+0.04*vn(fc*0.5);/* (the paper's grain) */
        r=mix(r,mix(A,B,0.3),dk.x*0.85*(1.0-smoothstep(70.0,140.0,dm0)));/* (and drawn in the shade's ink where their colour turns) */
        float f0=fig(vUv);if(f0>0.5){float rim=0.0,eg=0.0,dm=1.0;for(int i=0;i<8;i++){float an=float(i)*0.7854;vec2 o=vec2(cos(an),sin(an))*px*mix(2.4,3.6,dm);if(fig(vUv+o)<0.5){eg=1.0;rim=max(rim,dot(tone(vUv+o*2.0,1.5),W3)+dot(texture2D(tB,vUv+o*2.0).rgb,W3)*bloom*1.5);}}
          rim+=dot(texture2D(tB,vUv).rgb,W3)*bloom*2.5;/* (a lamp near the figure lights its edge however dark the street behind it) */
          float rk=eg*max(0.4,smoothstep(0.03,0.32,rim));
          r=mix(mix(vec3(0.012,0.01,0.02),vec3(0.97,0.96,0.95),rk),/* (round 3: the rim white again by night, the owner: the lime belongs in the world) */mix(vec3(0.96,0.95,0.93),vec3(0.08,0.05,0.1),eg*max(0.45,smoothstep(0.1,0.55,rim))*0.9),dm);{vec4 mP=texture2D(tM,vUv);if(mP.r>0.5&&mP.g<0.5)r=mix(r*(1.0-min(mP.b,0.25)),vec3(0.05,0.03,0.07),smoothstep(0.3,0.7,mP.b));}fK=1.0;fW=r;}/* (by night black, rimmed white by the light beside it; by day white, its sides darkened by the light: the same rim, inverted) */
        col=r;}
      else if(mode>37.5&&mode<38.5){ // HUMAN VISION: the game's own original look (what no glasses used to be: the night grade), only sharper and cleaner: no dither banding, a light unsharp mask for an HD crispness
        vec3 nb=(tone(vUv+vec2(px.x,0.0),1.5)+tone(vUv-vec2(px.x,0.0),1.5)+tone(vUv+vec2(0.0,px.y),1.5)+tone(vUv-vec2(0.0,px.y),1.5))*0.25;
        vec3 sh=clamp(natL(c,vUv,d0)+(c-nb)*0.35,0.0,1.0);bool rt=rlK.x>0.5;
        /* (Step 2, the light: the picture as light again, the shade and the sharpening it was given kept as they were laid, the air added in light,
           then the filmic curve at the hour's exposure (rlT.x) in place of the old curve and grade. Without the curve the air alone, on the old picture) */
        if(rt||rlK.y>0.002){vec3 c0=-log(max(1.0-c,vec3(1e-6)))/1.5;
          /* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") a wall close under a lamp came out a white patch: its light and the glow over it, taken to the power 2.2, ran far past the top of the curve. By night what is
             brighter than a lit wall is eased off before that (lmpK: from x up, y the slope left), all three colours together so the lamp's warmth stays, and the stone's joints with it */
          if(sunP.w>0.5&&rt&&!sky){float mx=max(c0.r,max(c0.g,c0.b));if(mx>lmpK.x)c0*=mix((lmpK.x*(1.0+lmpK.y*log(mx/lmpK.x)))/mx,1.0,dayG);}
          vec3 L=pow(c0*clamp(sh/max(c,vec3(1e-4)),0.0,4.0),vec3(2.2));if(rlK.y>0.002&&!sky)L=airL(L,vUv);
          sh=rt?agx(L*rlT.x):1.0-exp(-1.5*pow(L,vec3(1.0/2.2)));}
        {float gn=smoothstep(1.04,1.4,sh.g/max(max(sh.r,sh.b),0.004)),bs=sh.b/max(max(sh.r,sh.g*0.94),0.004),bn=smoothstep(1.02,1.16,bs)*(1.0-(rt?smoothstep(2.4,3.0,bs):smoothstep(1.5,1.9,bs)));/* (2026-12-23, Step 2 realism: under the filmic curve a deep blue wall passes 1.9 and this taming let go of it, so the empty lane's tiles went electric blue; with the curve on it holds on to 2.4) */vec3 L3=vec3(dot(sh,vec3(0.299,0.587,0.114)));sh=mix(sh,mix(L3,sh,0.5)*vec3(1.1,1.0,0.94),gn);if(!sky){sh=mix(sh,mix(L3,sh,0.4),bn);float bk=smoothstep(1.7,2.6,sh.r/max(sh.g,0.004))*smoothstep(1.05,1.4,sh.g/max(sh.b,0.004))*(1.0-smoothstep(0.72,0.95,sh.r));sh=mix(sh,mix(L3,sh,0.6)*vec3(1.03,1.0,0.98),bk);}else sh=mix(sh,mix(L3,sh,0.8)*1.04+0.012,dayG);}/* (grass and leaves: the green of a photograph; brick the red of fired clay, not of paint; the sky a little milky, as over a river) */col=rt?mix(sh*mix(vec3(0.97,0.99,1.03),vec3(1.0),smoothstep(0.1,0.6,dot(sh,vec3(0.299,0.587,0.114)))),sh,dayG)*mix(vig,1.0,mix(0.45,0.75,dayG)):mix(grade(sh)*vig,gradeD(sh)*mix(1.0,vig,0.35),dayG);}/* (Step 2: on the filmic curve, only a cool breath in the night's shade and a soft corner) *//* (2026-12-22, light and finish: by day a daylight picture, whites white, not the night's amber and blue; the corners hardly darker) *//* (2026-12-21, the owner: "perfect the nature vibe": the leaf shade and the shafts, natL) */
      else if(mode>38.5&&mode<39.5){ // SUMMER: a warm July night: the leaves deep and lush, the air soft, the lights honey (fireflies float over it: VP summer)
        vec3 cs=texture2D(tS,vUv).rgb;vec3 g=grade(tone(vUv,1.5));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(g*vec3(0.86,0.97,1.08),g*vec3(1.14,1.02,0.84),smoothstep(0.15,0.7,l));
        if(!sky){float green=smoothstep(1.03,1.22,cs.g/(max(cs.r,cs.b)+0.002))*step(0.003,cs.g);g=mix(g,g*vec3(0.8,1.25,0.78),green*0.6);g=mix(g,vec3(0.16,0.13,0.11),(1.0-exp(-d0*0.003))*0.25);}
        col=(shoulder(g)+texture2D(tB,vUv).rgb*bloom*vec3(1.0,0.85,0.55)*0.45)*vig;}
      else if(mode>39.5&&mode<40.5){ // PIXEL (2026-11-30): the town drawn small and enlarged square (STYLE_PIX), just enough to feel like another game and keep every
        /* detail: teal in the shade, warm where the lamps and lanterns burn, a hard one-pixel line where shapes part, the figures flat. (Round 3, the
           owner: "a little more depth", "the flickering of pixels too fast makes that effect feel flat".) Why it shimmered: the town was drawn at the
           pixel grid itself, so every edge, cobble and string of bulbs jumped a whole pixel as the camera moved, and an ordered dither fixed to the
           screen slid under everything. Now the town is drawn at twice the grid (pss) and each pixel is the mean of its four (one bilinear read at
           the pixel's centre), and the tones step without dither, so a pixel holds still until the thing under it really moves. Depth: the far
           town fades into the air's colour (teal by night, pale blue by day), near shade is deeper with a contact shadow where things meet,
           near colours richer and warmer, far ones cooler, and the line round a form is dark up close, lighter far off, firm against the sky */
        vec3 g=grade(tone(vUv,mix(2.1,1.45,smoothstep(0.1,0.45,dot(sS(vUv),vec3(0.33))))));float l=dot(g,vec3(0.299,0.587,0.114));g=mix(g*vec3(0.74,0.94,1.06),g*vec3(1.14,1.0,0.84),smoothstep(0.12,0.62,l));g+=vec3(0.015,0.04,0.055)*(1.0-smoothstep(0.0,0.3,l));/* (the night lifted to a readable teal) */
        g=max(mix(vec3(l),g,1.3),0.0);float dk=sky?1.0:smoothstep(14.0,380.0,d0);vec3 hz=mix(vec3(0.07,0.16,0.21),vec3(0.6,0.72,0.84),lk.x);
        if(!sky){float oc=0.0;for(int i=0;i<4;i++){float an=float(i)*1.571+0.4;float dj=d0-lin(vUv+vec2(cos(an),sin(an))*px*4.0);oc+=smoothstep(0.15,1.6,dj)*(1.0-smoothstep(3.0,14.0,dj));}
          g*=1.0-clamp(oc*0.25,0.0,1.0)*0.4*(1.0-dk);/* (a contact shadow where things meet, near only) */
          g=mix(mix(vec3(dot(g,vec3(0.333))),g,1.15)*vec3(1.04,1.0,0.94)*mix(0.9,1.0,smoothstep(0.08,0.4,l)),g,dk);/* (near: richer, warmer, its shade deeper) */
          g=mix(g,hz+g*0.4,dk*0.6);g=mix(g,g*vec3(0.92,0.98,1.06),dk*0.5);}/* (far: into the air, cooler) */
        float e=smoothstep(0.03,0.08,dedge(vUv,1.0));g=mix(g,mix(vec3(0.02,0.04,0.06),hz*0.7,dk*0.8),e*mix(0.62,0.25,dk));
        g+=texture2D(tB,vUv).rgb*bloom*vec3(1.0,0.62,0.36)*0.4;g=clamp(g,0.0,1.0);{float L=dot(g,vec3(0.299,0.587,0.114)),Lq=floor(L*12.0+0.5)/12.0;vec3 cq=floor((g-L)*9.0+0.5)/9.0;g=clamp(Lq+cq,0.0,1.0);}/* (twelve steps of light and nine of colour, no dither: nothing crawls, and a grey stays grey, no pink and green specks) */
        col=g*mix(1.0,vig,0.6);}
      else if(mode>40.5&&mode<41.5){ // ATELIER (2026-12-06, the owner: "sorta looks like normal but with cool textures that make the game feel artistic"): Human vision's true colours and light, printed.
        /* Woodblock's light: the shade in a cool ink (blue by day, violet at the golden hour, navy at night), the lit sides warm, the shade stepped in a few
           flat tones, its keyline round the forms, the wood grain faint in the shade. Nuit claire's texture: a 45-degree halftone in the shade and the
           mid-tones, printed in the shade's own ink (never black: the colour stays), its pale dots in the night's dark, a paper grain. The lamps' pools
           warm at night. The figures and Miko keep their own colours, no dots, a thin ink line round them. lk.x the day, lk.y the golden hour, lk.z the night (lookTOD 'atl') */
        const vec3 W=vec3(0.299,0.587,0.114);float dw=lk.x,gh=lk.y,nt=lk.z;
        vec3 nb=(tone(vUv+vec2(px.x,0.0),1.5)+tone(vUv-vec2(px.x,0.0),1.5)+tone(vUv+vec2(0.0,px.y),1.5)+tone(vUv-vec2(0.0,px.y),1.5))*0.25;
        vec3 g=grade(clamp(natL(c,vUv,d0)+(c-nb)*0.5,0.0,1.0));/* (2026-12-21: natL) */float L=dot(g,W);g=max(mix(vec3(L),g,1.12+0.08*dw),0.0);g*=1.0+0.22*nt*(1.0-smoothstep(0.0,0.35,L));L=dot(g,W);vec3 g0=g;/* (a touch richer than Human vision; the night's shade lifted a little: the print reads in it) */
        vec3 SH=mix(mix(vec3(0.84,0.93,1.22),vec3(0.97,0.83,1.2),gh),vec3(0.76,0.86,1.38),nt),LT=mix(mix(vec3(1.09,1.01,0.86),vec3(1.14,0.98,0.78),gh),vec3(1.08,0.97,0.84),nt);/* (the hour's shade ink and light, each about the picture's own lightness) */
        vec3 DOT=mix(mix(vec3(0.54,0.6,0.82),vec3(0.66,0.54,0.8),gh),vec3(0.5,0.56,0.86),nt),INKL=mix(vec3(0.07,0.065,0.1),vec3(0.03,0.04,0.11),nt);
        float gs=max(3.0,1.0/(fwidth(vUv.y)*190.0)),sk=sky?1.0:0.0;/* (the screen: ~190 dots up the picture, whatever the screen) */
        float shd=1.0-smoothstep(0.06,0.52,L),lit=smoothstep(0.45,0.92,L),ink=0.0,wm=0.0;
        if(!sky){vec3 wn=camRot*vnrm(vUv);float ndl=dot(wn,sunW);shd=clamp(shd+(1.0-smoothstep(-0.1,0.22,ndl))*0.3*(dw+gh),0.0,1.0);lit*=mix(1.0,0.6+0.4*smoothstep(0.0,0.5,ndl),dw+gh);/* (the sides the sun misses take more of the shade's ink, the ones it strikes more warmth) */
          float dl=lin(vUv-vec2(px.x,0.)),dr=lin(vUv+vec2(px.x,0.)),dd=lin(vUv-vec2(0.,px.y)),du=lin(vUv+vec2(0.,px.y));
          float j=max(max(abs(dl-d0),abs(dr-d0)),max(abs(du-d0),abs(dd-d0)))/max(d0,0.5),i0=1.0/d0,cr=max(abs(1.0/dl+1.0/dr-2.0*i0)/px.x,abs(1.0/du+1.0/dd-2.0*i0)/px.y)*d0;
          ink=max(smoothstep(0.04,0.08,j),smoothstep(0.9,1.8,cr)*0.7)*(1.0-smoothstep(45.0,200.0,d0));/* (the keyline: where the depth jumps or creases, fading off by 200 m) */
          vec3 dk=dcl(vUv,1.0);ink=max(ink,dk.x*0.85*(1.0-smoothstep(70.0,140.0,d0)));/* (the flat painted things keylined where their colour turns: dcl) */
          float mx=max(c.r,max(c.g,c.b)),wh=clamp((c.r-c.b)/max(mx,1e-3),0.0,1.0);vec3 bb=b*bloom;float bl=dot(bb,W),bw=clamp((bb.r-bb.b)/max(max(bb.r,bb.g),1e-3),0.0,1.0);
          wm=max(smoothstep(0.15,0.5,wh)*smoothstep(0.12,0.45,mx),smoothstep(0.05,0.3,bl)*smoothstep(0.15,0.6,bw)*0.8)*nt;/* (warm light at night: a lamp's pool, a lit window) */
          float Lq=(floor(L*6.0)+smoothstep(0.3,0.7,fract(L*6.0)))/6.0;g*=mix(1.0,Lq/max(L,1e-3),0.5*(1.0-smoothstep(0.35,0.62,L)));/* (the shade in flat steps, the light left smooth) */
          float wg=vn(vec2(fc.x*0.015,fc.y*0.4))*0.6+vn(vec2(fc.x*0.05,fc.y*1.2))*0.4;g*=1.0+(wg-0.5)*0.1*shd;}/* (the wood grain printing through the shade) */
        else{float Lq=(floor(L*10.0)+smoothstep(0.2,0.8,fract(L*10.0)))/10.0;g*=mix(1.0,Lq/max(L,1e-3),0.35);}/* (the sky graded in soft bands: bokashi) */
        g=mix(g,g*SH+vec3(0.006,0.008,0.024)*(1.0+nt),shd*(0.6-0.2*sk)*(1.0-wm*0.7));g=mix(g,g*LT,lit*0.55);/* (coloured shade, warm light) */
        g=mix(g,g*vec3(1.16,0.95,0.66)+vec3(0.045,0.02,0.0),wm*0.7);/* (the lamps' pools sodium-warm) */
        float amt=clamp(1.0-smoothstep(0.1,0.66,L),0.0,1.0)*(1.0-sk*0.85)*(1.0-0.5*smoothstep(150.0,600.0,d0))*(1.0-wm*0.6);/* (the halftone: the shade and the mid-tones, thinner far off, none in the light or the sky) */
        vec2 hp=mat2(0.7071,-0.7071,0.7071,0.7071)*fc/gs;vec2 hf=fract(hp)-0.5;float rr=sqrt(amt)*0.6,aa=0.9/gs+0.04,hd=1.0-smoothstep(rr-aa,rr+aa,length(hf));
        g*=1.0+amt*0.1;g*=mix(vec3(1.0),DOT,hd*0.75);/* (each dot in the shade's ink, the picture's own colour under it) */
        float n=speck(fc);g=mix(g,vec3(0.72,0.78,0.98)*0.55,step(n,0.035)*nt*(1.0-smoothstep(0.03,0.13,L))*(1.0-sk)*(1.0-wm)*0.6);/* (Nuit claire's pale dots, sparse, in the night's dark) */
        g*=0.965+0.05*vn(fc*0.55)-0.02*smoothstep(0.72,1.0,vn(vec2(fc.x*0.06,fc.y*0.9)));/* (paper: its grain, a few fibres) */
        g=mix(g,INKL,ink*0.82);
        float mr=texture2D(tM,vUv).r;if(max(mr,max(max(texture2D(tM,vUv+vec2(px.x,0.)).r,texture2D(tM,vUv-vec2(px.x,0.)).r),max(texture2D(tM,vUv+vec2(0.,px.y)).r,texture2D(tM,vUv-vec2(0.,px.y)).r)))>0.5){
          float f0=fig(vUv);vec2 o1=px*1.5;float e=max(max(fig(vUv+vec2(o1.x,0.)),fig(vUv-vec2(o1.x,0.))),max(fig(vUv+vec2(0.,o1.y)),fig(vUv-vec2(0.,o1.y))));
          g=mix(g,mix(g0,g0*LT,lit*0.4),f0);g=mix(g,INKL,max(e-f0,0.0)*0.9);}/* (a figure: its own colours, clean; a thin ink line just outside it) */
        col=g*mix(1.0,vig,0.7);}
      else { // CYBERPUNK: Chongqing at night: towers wear video walls, each its own show and colours, red neon on their crowns; the low town glows gold and red; wet streets and the river mirror it all; no outlines
        vec3 cs=texture2D(tS,vUv).rgb,bl=texture2D(tB,vUv).rgb*bloom,g=grade(c),vp=vpos(vUv),vd=normalize(camRot*vp);float l=dot(g,vec3(0.299,0.587,0.114)),t=uTime;
        if(sky)col=mix(vec3(0.008,0.012,0.035),vec3(0.2,0.06,0.16),exp(-max(vd.y,0.0)*6.0))+vec3(0.16,0.07,0.04)*exp(-max(vd.y,0.0)*22.0)+cs*vec3(0.55,0.6,0.85)*0.7+bl*vec3(1.0,0.6,0.5)*0.3;/* a navy night, the city's warm glow along the horizon */
        else{vec3 n=vnrm(vUv),wn=camRot*n,wp=camPos+camRot*vp;float hA=wp.y-cyGnd(wp.xz),fp=d0*tanH*2.0*px.y,vert=1.0-smoothstep(0.22,0.45,abs(wn.y)),fg=fig(vUv);
          float tall=smoothstep(20.0,28.0,hA)*(1.0-smoothstep(0.1,0.25,abs(wn.y)))*(1.0-smoothstep(0.12,0.35,length(fwidth(wn))))*(1.0-fg);/* height above the ground, on a sheer flat face: a tower's, not the old town's (nor the mountain's) */
          float onW=step(wp.y,waterY+0.5);
          vec3 nh=wn.y>0.6?mix(mix(vec3(1.0,0.55,0.14),vec3(1.0,0.1,0.45),smoothstep(0.45,0.75,vn(wp.xz*0.05))),vec3(1.0,0.07,0.06),smoothstep(0.6,0.8,vn(wp.xz*0.03+7.0))*0.8):cyNe(h21(floor((wp.xz-normalize(wn.xz+1e-5)*6.0)/16.0)+0.5));/* one neon colour a building; on the ground they drift into each other */
          float lc=dot(cs,vec3(0.299,0.587,0.114)),lamp=smoothstep(0.3,0.85,lc)*(0.4+0.6*smoothstep(0.05,0.3,(cs.r-cs.b)/(lc+0.05)));/* what burned warm: windows, lamps, shopfronts */
          vec3 base=mix(vec3(l),g,0.35)*vec3(0.5,0.62,1.0)*1.3+vec3(0.012,0.016,0.035);
          base=mix(base,l*nh*1.5,smoothstep(0.06,0.45,l)*0.55*(1.0-onW));base=mix(base,nh*1.5,lamp*0.7*(1.0-tall))+nh*lamp*0.6*(1.0-tall);/* pools of light and lit windows turn neon */
          base+=vec3(1.0,0.5,0.14)*vert*exp(-max(hA,0.0)/10.0)*0.2*(1.0-tall)*(1.0-onW)*(1.0-smoothstep(200.0,1400.0,d0));/* the old town floodlit gold from below, like Hongyadong */
          if(fg>0.5)base=g*vec3(1.05,1.08,1.25)+vec3(0.03,0.035,0.06);/* Miko and the people keep their own colours */
          vec3 led=vec3(0.0),sgn=vec3(0.0);if(tall>0.01){led=cyLED(wp,wn,hA,fp)*tall;base=mix(base,vec3(0.01,0.01,0.025)+g*0.15,tall*0.85);float dt=8.0;vec2 su=px*vec2(0.0,1.0/max(fp,1e-3));if(lin(vUv+su*8.0)>d0*1.12+8.0||vUv.y+su.y*8.0>1.0){float a0=0.0,a1=8.0;for(int k=0;k<5;k++){float m=(a0+a1)*0.5;vec2 uq=vUv+su*m;if(uq.y>1.0||lin(uq)>d0*1.12+8.0)a1=m;else a0=m;}dt=a1;}/* how far below the tower's top: march up the screen till the tower ends */if(dt<5.8)led=led*0.12+cyCrown(wp,wn,dt,fp)*tall;}
          if(vert>0.5&&hA>2.2&&hA<7.5&&d0<170.0&&fg<0.5&&tall<0.5){float green=smoothstep(1.03,1.22,cs.g/(max(cs.r,cs.b)+0.002));sgn=cySign(wp,wn,hA,fp)*(1.0-smoothstep(110.0,170.0,d0))*(1.0-green);}
          if(wn.y>0.8&&(d0<220.0||onW>0.5)&&fg<0.5){float wet=mix(0.3+0.45*smoothstep(0.35,0.7,vn(wp.xz*0.12)),0.85,onW);vec2 ruv=vUv;float hit=d0<220.0?ssr(vp,reflect(normalize(vp),n),ruv):0.0;/* wet streets, puddles, the river: mirrors of the neon */
            ruv+=vec2(vn(wp.xz*(2.0+onW)+t*1.3)-0.5,vn(wp.xz*(2.0+onW)-t*1.1)-0.5)*px*(4.0+onW*8.0);vec3 rs=texture2D(tS,ruv).rgb,rp=camPos+camRot*vpos(ruv);float rl=dot(rs,vec3(0.299,0.587,0.114)),rh=rp.y-cyGnd(rp.xz);
            vec3 rc=cyNe(h21(floor(rp.xz/16.0)+0.5))*(smoothstep(0.2,0.8,rl)*1.4+texture2D(tB,ruv).r*bloom*0.6)+vec3(0.45,0.35,0.4)*rl*0.6;rc=mix(rc,cyPal(h21(floor(rp.xz/45.0)+7.3)+rh*0.005-t*0.06)*0.7,smoothstep(20.0,28.0,rh));
            if(onW>0.5&&hit<0.5){vec3 vr=transpose(camRot)*vec3(vd.x,-vd.y,vd.z);if(vr.z<-0.01){vec2 mu=vec2(vr.x/(-vr.z)/(tanH*px.y/px.x),vr.y/(-vr.z)/tanH)*0.5+0.5;/* the river: far off it is a flat mirror (the skyline is too far for the marched ray) */
              mu+=vec2(vn(wp.xz*0.4+t*0.5)-0.5,vn(wp.xz*0.9-t*0.4)-0.5)*px*vec2(3.0,14.0);float inb=step(0.0,mu.x)*step(mu.x,1.0)*step(0.0,mu.y)*step(mu.y,1.0);
              if(inb>0.5){vec3 mp=camPos+camRot*vpos(mu);float mh=mp.y-cyGnd(mp.xz),ml=dot(texture2D(tS,mu).rgb,vec3(0.299,0.587,0.114));bool ms=lin(mu)>cfar*0.5;
                rc=ms?mix(vec3(0.02,0.03,0.08),vec3(0.3,0.1,0.18),exp(-max(-vd.y,0.0)*4.0)):mix(cyNe(h21(floor(mp.xz/16.0)+0.5))*smoothstep(0.2,0.8,ml)*1.4+vec3(0.45,0.35,0.4)*ml*0.5,cyPal(h21(floor(mp.xz/45.0)+7.3)+mh*0.005-t*0.06)*0.75,smoothstep(20.0,28.0,mh));hit=0.8;}}}
            base=mix(base*mix(1.0,0.75,wet)+nh*0.035*(1.0-onW),rc,hit*wet*(onW>0.5?1.0:1.0-smoothstep(150.0,220.0,d0)));}
                    base=mix(base,mix(vec3(0.03,0.045,0.12),vec3(0.2,0.07,0.12),exp(-max(vd.y,0.0)*5.0)),(1.0-exp(-d0*0.0024))*0.55);/* navy haze, a warm red glow low down */
          base+=vec3(0.5,0.22,0.16)*(1.0-smoothstep(0.0,10.0,hA))*(1.0-exp(-d0*0.012))*(1.0-onW)*0.1;/* a low glowing mist in the streets */
          col=base+led*1.6*mix(1.0,0.6,1.0-exp(-d0*0.0005))+sgn*1.2+bl*mix(nh,vec3(1.0),0.25)*0.9;
          }
        col=(1.0-exp(-col*1.3))*vig;}
    }
    else if(mode>11.5){ // tiny planet: a fisheye lens rounds the town into a little globe under a teal sky; crisp, saturated, cel-touched, with real depth
      vec2 dd=vUv-0.5;float asp=px.y/px.x;vec2 dn=vec2(dd.x*asp,dd.y);float r2=dot(dn,dn),rm=0.25*asp*asp+0.25,kk=0.24;
      vec2 uv=0.5+dd*(1.0+kk*r2)/(1.0+kk*rm);/* barrel: the centre swells, the edges bow away (corners stay corners) */
      vec3 cs=texture2D(tS,uv).rgb,bl=(texture2D(tS,uv+vec2(px.x,0.)).rgb+texture2D(tS,uv-vec2(px.x,0.)).rgb+texture2D(tS,uv+vec2(0.,px.y)).rgb+texture2D(tS,uv-vec2(0.,px.y)).rgb)*0.25;
      cs=max(cs+(cs-bl)*0.55,0.0);/* sharpened: the lens's stretch never goes soft */
      vec3 cf=cs+texture2D(tB,uv).rgb*bloom*0.2;cf=1.0-exp(-cf*1.45);
      float l=dot(cf,vec3(0.299,0.587,0.114));float t3=l*3.0;float lq=(floor(t3)+smoothstep(0.42,0.58,fract(t3))+0.2)/3.0;
      vec3 cc=cf*mix(1.0,clamp(lq/max(l,0.02),0.0,2.0),0.3);float gl=dot(cc,vec3(0.333));cc=mix(vec3(gl),cc,1.38);/* saturated: no grey */
      cc=mix(cc*vec3(0.84,0.9,1.16),cc*vec3(1.1,1.03,0.9),smoothstep(0.15,0.75,l));/* cool violet shade, warm sun */
      float d0=lin(uv),dmax=0.0,occ=0.0;
      for(int i=0;i<8;i++){float a2=float(i)*0.785;vec2 dv=vec2(cos(a2),sin(a2));float di=lin(uv+dv*px*1.2);dmax=max(dmax,abs(di-d0)/max(d0,0.5));
        float dj=d0-lin(uv+dv*px*5.0);occ+=smoothstep(0.08,1.2,dj)*(1.0-smoothstep(4.0,18.0,dj));}
      cc*=1.0-clamp(occ/8.0,0.0,1.0)*0.5;/* creases and contact shadows: depth */
      cc=clamp((cc-0.025)*1.1,0.0,1.0);
      float near=1.0-smoothstep(150.0,520.0,d0);float ink=smoothstep(0.02,0.045,dmax)*near;/* crisp ink where shapes part */
      col=mix(cc,vec3(0.08,0.1,0.13),clamp(ink,0.0,0.95));
    }
    else if(mode>10.5){ // coloured crayon on white paper: waxy strokes whose direction changes patch by patch, denser in the shadows,
      // the paper's tooth showing through, darker crayon outlines, lights as yellow crayon halos
      vec2 fc=gl_FragCoord.xy;float bt=floor(uTime*8.0);vec2 bj=(vec2(h21(vec2(bt,2.1)),h21(vec2(bt,5.3)))-0.5)*px*2.2;c=texture2D(tS,vUv+bj).rgb+texture2D(tB,vUv+bj).rgb*bloom*1.25;c=1.0-exp(-c*1.5);/* the drawing boils: redrawn eight times a second */
      vec3 cf=1.0-exp(-c*1.9);float l=dot(cf,vec3(0.299,0.587,0.114));float mx=max(cf.r,max(cf.g,cf.b)),mn=min(cf.r,min(cf.g,cf.b));float sat=(mx-mn)/max(mx,1e-3);
      float hue=0.0;if(mx>mn){if(mx==cf.r)hue=mod((cf.g-cf.b)/(mx-mn),6.0);else if(mx==cf.g)hue=(cf.b-cf.r)/(mx-mn)+2.0;else hue=(cf.r-cf.g)/(mx-mn)+4.0;hue/=6.0;}
      l=clamp(pow(l,0.55)*1.25,0.0,1.0);/* night scenes are dark: lift so the page stays mostly paper */
      vec3 cray=sat<0.3||mx<0.06?vec3(0.42,0.42,0.45):hue<0.04||hue>0.94?vec3(0.9,0.2,0.22):hue<0.1?vec3(0.95,0.5,0.15):hue<0.18?vec3(0.98,0.8,0.18):hue<0.42?vec3(0.25,0.68,0.3):hue<0.55?vec3(0.15,0.65,0.78):hue<0.72?vec3(0.25,0.4,0.85):hue<0.85?vec3(0.58,0.3,0.78):vec3(0.95,0.42,0.68);
      float dark=clamp((0.92-l)*1.15,0.0,1.0);float d00=lin(vUv);if(d00>cfar*0.6)dark=0.0;/* sky = blank paper */
      float ang=(0.15+0.5*h21(floor(fc/70.0)+floor(uTime*4.0)*0.37))*3.1416;vec2 dir=vec2(cos(ang),sin(ang));float jit=vn(fc*vec2(0.05,0.3))*0.35;
      float h1=fract(dot(fc,dir)/4.5+jit);float h2=fract(dot(fc,vec2(-dir.y,dir.x))/4.5+jit);
      float tooth=vn(fc*0.9);float wob=vn(vec2(dot(fc,vec2(-dir.y,dir.x))*0.06,dot(fc,dir)*0.6));
      float cover=step(h1,dark*0.85)*(0.55+0.45*wob)+step(h2,(dark-0.5)*1.4)*0.7*(0.55+0.45*wob);cover=clamp(cover*(0.6+0.5*tooth),0.0,1.0);
      cover=max(cover,dark*0.12);/* light waxy wash under the hatching */
      vec3 paper=vec3(0.985,0.975,0.95)*(0.975+0.025*vn(fc*0.2));col=mix(paper,cray*mix(1.05,0.75,dark),cover);
      float d0=lin(vUv);float dmax=0.0;for(int i=0;i<6;i++){float a2=float(i)*1.047;float di=lin(vUv+vec2(cos(a2),sin(a2))*px*1.3);dmax=max(dmax,abs(di-d0)/max(d0,0.5));}
      float ol=smoothstep(0.04,0.12,dmax)*(1.0-smoothstep(150.0,450.0,d0))*(0.5+0.5*vn(fc*0.6));col=mix(col,cray*0.5,clamp(ol,0.0,0.8));
      col=mix(col,vec3(1.0,0.84,0.3),clamp(dot(texture2D(tB,vUv).rgb,vec3(0.33))*bloom*0.9,0.0,0.65));
    }
    else if(mode>9.5){ // pixel noir: chunky pixels snapped to a tight palette (charcoal → maroon-brown → beige → bone), no dithering
      vec3 cf=1.0-exp(-c*1.8);float l=dot(cf,vec3(0.299,0.587,0.114));l=pow(clamp(l*1.2,0.0,1.0),1.05);
      float mx=max(cf.r,max(cf.g,cf.b)),mn=min(cf.r,min(cf.g,cf.b));float sat=(mx-mn)/max(mx,1e-3);float red=step(0.0,cf.r-cf.g*1.3)*smoothstep(0.35,0.65,sat)*step(0.12,mx);
      vec3 P0=vec3(0.06,0.06,0.065),P1=vec3(0.12,0.105,0.1),P2=vec3(0.19,0.15,0.14),P3=vec3(0.29,0.2,0.19),P4=vec3(0.4,0.27,0.24),P5=vec3(0.56,0.43,0.36),P6=vec3(0.74,0.65,0.54),P7=vec3(0.86,0.84,0.77);
      float t=l*7.0;vec3 pal=t<0.6?P0:t<1.4?P1:t<2.2?P2:t<3.0?P3:t<3.9?P4:t<4.9?P5:t<5.9?P6:P7;
      // a hint of the scene's own hue survives in the cool darks (teal-black) and the warm lights stay warm
      pal=mix(pal,pal*vec3(0.85,1.0,1.05),step(cf.b,cf.r)<0.5?0.25*(1.0-l):0.0);
      col=mix(pal,mix(vec3(0.55,0.16,0.12),vec3(0.95,0.42,0.32),step(0.55,l)),red);
      if(l>0.9)col=vec3(0.97,0.96,0.92);// point lights read as bright pixel dots
    }
    else if(mode>7.5){ // zine illustration: thick ink lines, flat palette fills (violet / pink / mint / mustard / lilac grey),
      // off-register colour, sparse hatching in the shadows, pink glows, paper grain
      vec2 fc=gl_FragCoord.xy;vec2 mis=px*vec2(1.6,-1.2);
      vec3 cf=texture2D(tS,vUv+mis).rgb+texture2D(tB,vUv+mis).rgb*bloom*1.2;cf=1.0-exp(-cf*1.9);
      float l=dot(cf,vec3(0.299,0.587,0.114));float mx=max(cf.r,max(cf.g,cf.b)),mn=min(cf.r,min(cf.g,cf.b));float sat=(mx-mn)/max(mx,1e-3);
      float hue=0.0;if(mx>mn){if(mx==cf.r)hue=mod((cf.g-cf.b)/(mx-mn),6.0);else if(mx==cf.g)hue=(cf.b-cf.r)/(mx-mn)+2.0;else hue=(cf.r-cf.g)/(mx-mn)+4.0;hue/=6.0;}
      float band=floor(clamp(l*2.6,0.0,0.999)*4.0)/3.0;// four flat value steps
      vec3 pc;if(sat<0.22||mx<0.06)pc=mix(vec3(0.3,0.25,0.55),vec3(0.74,0.72,0.8),band);
      else{vec3 hc=hue<0.05||hue>0.92?vec3(0.95,0.38,0.52):hue<0.17?vec3(0.96,0.74,0.28):hue<0.45?vec3(0.33,0.83,0.63):hue<0.58?vec3(0.32,0.76,0.86):hue<0.78?vec3(0.5,0.42,0.9):vec3(0.86,0.4,0.82);
        pc=mix(vec3(0.3,0.25,0.55),hc,0.45+0.55*band);}
      // ink: depth silhouettes (weighted by nearness) + colour edges
      float d0=lin(vUv);float dmax=0.0,cE=0.0;for(int i=0;i<8;i++){float a2=float(i)*0.785;vec2 dv=vec2(cos(a2),sin(a2))*px*1.4;float di=lin(vUv+dv);dmax=max(dmax,abs(di-d0)/max(d0,0.5));
        vec3 ci=1.0-exp(-texture2D(tS,vUv+dv).rgb*1.9);cE=max(cE,length(ci-(1.0-exp(-texture2D(tS,vUv).rgb*1.9))));}
      float ink=smoothstep(0.025,0.08,dmax)*(1.0-smoothstep(120.0,400.0,d0))+smoothstep(0.16,0.3,cE)*0.85;
      // sparse hatching in the darkest value
      float hz=abs(fract((fc.x+fc.y)/5.5+vn(fc*0.03)*0.4)-0.5)*2.0;ink=max(ink,smoothstep(0.82,0.95,hz)*step(band,0.01)*0.75);
      vec3 inkc=vec3(0.08,0.06,0.12);col=mix(pc,inkc,clamp(ink,0.0,1.0));
      col+=vec3(0.9,0.25,0.65)*dot(texture2D(tB,vUv).rgb,vec3(0.33))*bloom*0.9;// magenta glow round the lights
      col*=0.94+0.07*vn(fc*0.5)+0.04*(h21(floor(fc*0.5))-0.5);// paper grain
      col=mix(col,col*vec3(0.85,0.8,1.05),0.25*smoothstep(0.35,0.85,length(q)));
    }
    else if(mode>6.5){ // oil painting: Kuwahara paint patches, brush strokes along edges, impasto relief lit from the upper left,
      // depth-based crease shadows and aerial haze, warm chiaroscuro grade, canvas weave
      vec2 fc=gl_FragCoord.xy;vec3 m0=vec3(0.),m1=vec3(0.),m2=vec3(0.),m3=vec3(0.),s0=vec3(0.),s1=vec3(0.),s2=vec3(0.),s3=vec3(0.);
      for(int j=0;j<5;j++)for(int k=0;k<5;k++){vec2 o=vec2(float(j),float(k))*px*3.4;
        vec3 a=texture2D(tS,vUv-o).rgb,bq=texture2D(tS,vUv+vec2(o.x,-o.y)).rgb,cq=texture2D(tS,vUv+vec2(-o.x,o.y)).rgb,dq=texture2D(tS,vUv+o).rgb;
        m0+=a;s0+=a*a;m1+=bq;s1+=bq*bq;m2+=cq;s2+=cq*cq;m3+=dq;s3+=dq*dq;}
      m0/=25.;m1/=25.;m2/=25.;m3/=25.;float v0=dot(s0/25.-m0*m0,vec3(1.)),v1=dot(s1/25.-m1*m1,vec3(1.)),v2=dot(s2/25.-m2*m2,vec3(1.)),v3=dot(s3/25.-m3*m3,vec3(1.));
      vec3 kc=m0;float vm=v0;if(v1<vm){vm=v1;kc=m1;}if(v2<vm){vm=v2;kc=m2;}if(v3<vm){vm=v3;kc=m3;}
      kc=1.0-exp(-(kc*1.3+b*bloom*1.4)*1.6);
      vec3 W=vec3(0.299,0.587,0.114);float l=dot(kc,W);
      vec2 gr=vec2(dot(m1+m3-m0-m2,W),dot(m2+m3-m0-m1,W));float an=atan(gr.y,gr.x)+1.5708+0.4;mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));vec2 rp=R*fc;
      float st=vn(rp*vec2(0.014,0.11))*0.55+vn(rp*vec2(0.006,0.04))*0.3+vn(rp*vec2(0.03,0.2))*0.15;
      float canvas=(sin(fc.x*1.3)*sin(fc.y*1.3))*0.5+vn(fc*0.25)*0.5;
      float h=l*0.6+st*0.5+canvas*0.02;vec2 dh=vec2(dFdx(h),dFdy(h));dh=clamp(dh,-0.05,0.05);vec3 n=normalize(vec3(-dh*34.0,1.0));vec3 Ld=normalize(vec3(-0.55,0.6,0.6));
      float relief=clamp(0.72+0.42*dot(n,Ld),0.62,1.18);float spec=pow(max(0.0,dot(reflect(-Ld,n),vec3(0.,0.,1.))),18.0)*0.3*smoothstep(0.1,0.55,l);
      // depth: crease/contact shadows and aerial haze
      float d0=lin(vUv);float occ=0.;for(int i=0;i<8;i++){float a2=float(i)*0.785;vec2 dv=vec2(cos(a2),sin(a2));
        float d1=lin(vUv+dv*px*3.0),d2=lin(vUv+dv*px*8.0);float j1=d0-d1,j2=d0-d2;occ+=smoothstep(0.15,2.2,j1)*(1.0-smoothstep(6.0,30.0,j1))+smoothstep(0.3,3.5,j2)*(1.0-smoothstep(8.0,40.0,j2))*0.7;}
      float ao=1.0-clamp(occ/12.0,0.,1.)*0.6;float far=smoothstep(40.0,520.0,d0);
      // chiaroscuro grade: deep warm umber shadows, saturated mids, golden lights
      vec3 colr=mix(vec3(l),kc,1.6);colr*=1.0+(st-0.5)*0.42;colr+=(vec3(vn(rp*0.01),vn(rp*0.011+3.0),vn(rp*0.012+7.0))-0.5)*0.05;colr*=vec3(1.1,1.0,0.84);colr=mix(vec3(0.075,0.045,0.028),colr,smoothstep(-0.02,0.42,l)*0.75+0.25);
      colr=mix(colr,colr*vec3(1.12,1.0,0.78)+0.03,smoothstep(0.55,0.95,l));
      colr=mix(colr,vec3(0.26,0.28,0.34)*(0.55+0.6*l),far*0.38);
      col=colr*relief*ao+vec3(1.0,0.92,0.75)*spec;
      float vg=length(q*vec2(1.0,1.15));col*=mix(1.0,0.45,smoothstep(0.38,0.85,vg));col=mix(col,col*vec3(1.05,0.95,0.82),0.3);
    }
    else if(mode<0.5){ col=grade(c)*vig; float d=b4(gl_FragCoord.xy)-0.5; col=floor(clamp(col,0.0,1.0)*lev+0.5+d*dith)/lev; }
    else if(mode<1.5||(mode>4.5&&mode<5.5)){ // painted: ink outlines, flat bands of light, paper grain (mode 5 adds the Nuit claire grain)
      float d0=lin(vUv);float dl=lin(vUv-vec2(px.x,0.)),dr=lin(vUv+vec2(px.x,0.)),du=lin(vUv+vec2(0.,px.y)),dd=lin(vUv-vec2(0.,px.y));
      float jump=max(max(abs(dl-d0),abs(dr-d0)),max(abs(du-d0),abs(dd-d0)))/max(d0,0.5);float ink=smoothstep(0.035,0.12,jump)*(1.0-smoothstep(60.0,260.0,d0));
      vec3 dk=mode>4.5?dcl(vUv,1.0+lk.x):vec3(0.0);ink=max(ink,dk.x*(1.0-smoothstep(70.0,140.0,d0)));/* (Nuit claire: the flat painted things inked where their colour turns, as wide as its figures' line: dcl) */
      c=natL(c,vUv,d0);/* (2026-12-21, the owner: "perfect the nature vibe": the leaf shade in the print, natL) */
      float L0=max(dot(c,vec3(0.299,0.587,0.114)),1e-4);float Lq=(floor(L0*7.0)+smoothstep(0.35,0.65,fract(L0*7.0)))/7.0;c*=mix(1.0,Lq/L0,0.55);
      col=grade(mix(c,vec3(0.06,0.055,0.075),ink*0.78))*vig;
      vec2 fc=gl_FragCoord.xy;col*=0.94+0.05*vn(fc*0.35)+0.03*vn(fc*1.7+13.0)-0.025*smoothstep(0.7,1.0,vn(vec2(fc.x*0.08,fc.y*1.1)));
      if(mode>4.5){/* NUIT CLAIRE (2026-11-30, the owner: two colours but never washed out): the light read against its own hour's range (lk.y the
           floor, lk.z the top: applyTOD NUITK), a little local contrast (the light less its blur, so a cornice, a window, a cobble keep their edge
           at any exposure), a soft shoulder instead of a clip at the top, then laid along the ink-to-paper ramp: part dithered, part continuous (lk.w) */
        const vec3 W=vec3(0.299,0.587,0.114);float L=dot(c,W);vec2 o3=px*3.0;
        float Lb=0.25*(dot(1.0-exp(-(texture2D(tS,vUv+o3).rgb+texture2D(tB,vUv+o3).rgb*bloom*1.25)*1.5),W)+dot(1.0-exp(-(texture2D(tS,vUv-o3).rgb+texture2D(tB,vUv-o3).rgb*bloom*1.25)*1.5),W)
          +dot(1.0-exp(-(texture2D(tS,vUv+vec2(o3.x,-o3.y)).rgb+texture2D(tB,vUv+vec2(o3.x,-o3.y)).rgb*bloom*1.25)*1.5),W)+dot(1.0-exp(-(texture2D(tS,vUv-vec2(o3.x,-o3.y)).rgb+texture2D(tB,vUv-vec2(o3.x,-o3.y)).rgb*bloom*1.25)*1.5),W));
        float x=max(L+(L-Lb)*1.1-lk.y,0.0)/max(lk.z-lk.y,1e-3);float l=clamp((1.0-exp(-2.2*x))/0.936,0.0,1.0);l=clamp(l+dk.z*0.4+dk.y*0.5*(l>0.6?-1.0:1.0),0.0,1.0);/* (a painted mark keeps its tone: lighter or darker than round it as it is, a vivid one lifted out of the shade, sunk a step on the sunlit paper) */l=mix(l,l*l*(3.0-2.0*l),0.5)*mix(vig,1.0,0.6);
        vec2 g2=gl_FragCoord.xy;float n=speck(g2),skC=step(cfar*0.5,d0);/* (round 4: day and night the speckle print's clumped grain, the owner's reference, on everything built; the sky stays a clean gradient, skC) */
        vec3 duo=mix(cDark,cLight,mix(spk(l,n,0.2,0.66),l,skC));/* (speckle tuning: the paper and the ink each flat, the grain only between; no half-colour) */duo=mix(duo,cDark*0.7,ink*0.6);/* (the ink line keeps the shapes apart) */
        if(lk2.w>0.001){/* NUIT CLAIRE BY DAY (2026-11-30, round 3, the owner: "same with the day time in nuit claire", more dynamic): still the orange
             print, but in more inks: the ink's deep brown in the shade, burnt orange where the sun strikes, a cool teal in the shade's mid-tones (the
             sky's light on the walls the sun misses), the paper's orange in the light, cream at the brightest, and whatever burns (a lamp, a lit window,
             a sign) glowing pale gold. The night's print: a 45-degree halftone in the shade, a fine ordered grain in the light, the paper's grain */
          vec2 g3=gl_FragCoord.xy;float mx=max(c.r,max(c.g,c.b)),sun=clamp((c.r-c.b)/max(mx,1e-3),0.0,1.0),shd=(1.0-smoothstep(0.04,0.26,sun))*smoothstep(0.08,0.3,mx)*(1.0-step(cfar*0.5,d0));
          vec3 bb=b*bloom;float glw=smoothstep(0.08,0.45,dot(bb,W))*smoothstep(0.1,0.5,clamp((bb.r-bb.b)/max(max(bb.r,bb.g),1e-3),0.0,1.0)+0.2);
          float t=clamp(l,0.0,1.0),d1=mix(spk(t,n,0.16+0.06*shd,0.68),t,skC);/* (speckle tuning: one ink and the paper, as the reference: the sunlit planes bare paper, the deep shade the ink, the grain only where the light turns; the shade facing the sky a little lower, so it speckles more) */
          vec3 PAP=mix(cLight,vec3(1.0,0.9,0.72),0.18);/* (the paper: the hour's orange, a touch of cream for the air) */
          vec3 tri=mix(cDark,PAP,d1);
          tri=mix(tri,vec3(1.0,0.9,0.56),step(0.45,glw)*0.85);/* (what burns glows gold, a flat accent) */
          tri*=0.975+0.035*vn(g3*0.55);tri=mix(tri,cDark*0.6,ink*(0.5+0.4*vn(g3*0.35+3.0)));
          duo=mix(duo,tri,lk2.w);}
        if(lk2.x>0.001){/* NUIT CLAIRE BY NIGHT (2026-11-30, round 2, the owner: "more sorta dark and refined", "a little more color to imitate the orange
             light at night", "more hybrid and textures"): a tri-tone print, ink-navy shadows, the blue only in the mid-lights, and sodium orange wherever
             the scene has real warm light (the source pixel's warmth, the lamps' own bloom, anything burning bright: pools, windows, signs, lanterns),
             so a pool on dark cobbles glows orange and fades back to blue. Printed: a 45-degree halftone screen in the shadows, a fine ordered grain in
             the lights, paper grain, the ink a little bled along the edges; all fixed to the screen's pixels and procedural (no texture read) */
          float mx=max(c.r,max(c.g,c.b)),wh=clamp((c.r-c.b)/max(mx,1e-3),0.0,1.0);vec3 bb=b*bloom;float bl=dot(bb,W),bw=clamp((bb.r-bb.b)/max(max(bb.r,bb.g),1e-3),0.0,1.0);
          float wm=max(smoothstep(0.15,0.5,wh)*smoothstep(0.12,0.45,mx),smoothstep(0.05,0.3,bl)*smoothstep(0.15,0.6,bw)*0.8);wm=max(wm,smoothstep(0.6,0.85,L))*lk2.y*(1.0-step(cfar*0.5,d0));/* (a wall only lit by a shop's glow stays mostly blue) */
          float t=clamp(l+wm*0.3,0.0,1.0),t1=clamp(t/0.6,0.0,1.0);
          float d1=mix(spk(t,n,0.08,0.32),t1,skC),d2=mix(spk(t,n,0.5,0.78),clamp((t-0.6)/0.4,0.0,1.0),skC);/* (speckle tuning: three flat inks, navy, blue, the light, the grain only in the turns between them) */
          vec3 tri=mix(mix(cDark+cWarm*0.04*wm,mix(cMid,cWarm*0.42,wm*smoothstep(0.25,0.7,t)),d1),mix(cLight,cWarm,wm),d2);/* (the orange is in the light: a lamp's pool, not its shadow) */
          tri*=0.97+0.04*vn(g2*0.55)-0.02*smoothstep(0.72,1.0,vn(vec2(g2.x*0.06,g2.y*0.9)));/* (paper: its grain, a few fibres) */
          tri=mix(tri,vec3(0.84,0.88,0.98),step(n,0.03)*smoothstep(0.05,0.12,t)*(1.0-smoothstep(0.24,0.34,t))*(1.0-wm)*0.6*(1.0-skC));/* (speckle tuning: the pale dots only in the shade's turn, sparse) *//* (the day's dark speckle turned over: pale dots in the night's dark, the same clumped grain, 2026-11-30 the owner) */
          tri=mix(tri,cDark*0.6,ink*(0.5+0.4*vn(g2*0.35+3.0)));/* (the ink line, bled a little) */
          duo=mix(duo,tri,lk2.x);}
        col=mix(col,duo,dmix);
        if(sny>0.5&&skC>0.5){vec3 sk=texture2D(tS,vUv).rgb;col=mix(vec3(dot(sk,W)),sk,0.8)*mix(1.0,vig,0.4);}}}/* (STARRY NIGHT: the painting, its stars and moon, kept as the sky, a little quieter than the paint, 2026-12-12) */
    else { // duotone dither, blended with the real colours by dmix
      float l=dot(c,vec3(0.299,0.587,0.114));l=smoothstep(0.025,0.36,l);l=l*l*(3.0-2.0*l);l*=vig;
      float n=h21(floor(gl_FragCoord.xy))*0.8+h21(floor(gl_FragCoord.xy*0.5))*0.2;
      vec3 duo=mix(cDark,cLight,step(n,l));
      vec3 real=grade(c)*vig;real=mix(real,real*mix(cDark,cLight,0.5)*1.6,0.25*(1.0-dmix));// soft styles keep the scene's colours, lightly tinted
      col=mix(real,duo,dmix);
}
    /* vivid light keeps its own colour through the paint (aurora, neon, fireworks, the wheel) */
    if(mode>0.5&&mode<2.5||(mode>4.5&&mode<5.5)){float mx=max(c.r,max(c.g,c.b)),sat=(mx-min(c.r,min(c.g,c.b)))/max(mx,1e-3);col=mix(col,c*vig*1.15,smoothstep(0.45,0.8,sat)*smoothstep(0.04,0.2,mx)*0.75*(mode>4.5?0.1:1.0-lk.x*0.9));}/* (Nuit claire keeps to its two colours at every hour) */
    if(figA>0.01&&mode<12.5&&max(max(texture2D(tM,vUv).r,max(texture2D(tM,vUv+vec2(px.x,0.)).r,texture2D(tM,vUv-vec2(px.x,0.)).r)),max(texture2D(tM,vUv+vec2(0.,px.y)).r,texture2D(tM,vUv-vec2(0.,px.y)).r))>0.5){/* (no figure in the five texels: nothing to outline, the 27 reads skipped) */vec2 o1=px*(1.0+lk.x);/* (by day Nuit claire's line is two pixels) */float f0=fig(vUv);float e=max(max(fig(vUv+vec2(o1.x,0.)),fig(vUv-vec2(o1.x,0.))),max(fig(vUv+vec2(0.,o1.y)),fig(vUv-vec2(0.,o1.y))));
      float inner=min(min(fig(vUv+vec2(o1.x,0.)),fig(vUv-vec2(o1.x,0.))),min(fig(vUv+vec2(0.,o1.y)),fig(vUv-vec2(0.,o1.y))));float edge=max(e-f0,0.0)+f0*(1.0-inner);
      vec3 own=grade(c);float shade=smoothstep(0.0,0.5,dot(c,vec3(0.33)));float kw=lk2.z,nk=(1.0-lk.x)*kw;vec3 white=vec3(0.97,0.97,0.95)*mix(mix(0.84,1.0,shade),1.0,kw);float gm=1.0;if(kw>0.5){float mg=0.0;for(int i=0;i<5;i++){vec2 d=i==0?vec2(0.0):i==1?vec2(o1.x,0.0):i==2?vec2(-o1.x,0.0):i==3?vec2(0.0,o1.y):vec2(0.0,-o1.y);vec4 t=texture2D(tM,vUv+d);if(t.r>0.5&&t.g>0.04&&t.g<0.45)mg=max(mg,t.g);}if(mg>0.0)gm=mix(0.55,0.92,clamp((mg-0.06)/0.3,0.0,1.0));}/* (2026-12-12: a memory, Mark and Emily, whole in the mask with its strength in the green (chars2d.js): white and lined like everyone, faded by it) */
      {vec4 mF=texture2D(tM,vUv);float ik=(1.0-smoothstep(mix(0.1,0.025,nk),mix(0.32,0.06,nk),dot(c,vec3(0.333))))*max(lk.x,kw);if(kw>0.5)ik=mF.r>0.5&&mF.g<0.5?smoothstep(0.3,0.7,mF.b):1.0-smoothstep(0.012,0.03,dot(c,vec3(0.333)));/* (2026-12-12, the owner: every person and animal white in Nuit claire and Starry night, not greyed: only true black, eyes and pen lines, stays ink) *//* (a 3D one drawn red into the mask, figFlat: white all over whatever it wears, only its eyes and mouth ink; magenta: ink; the 2D ones red too, their face's pen lines in the blue: chars2d.js F2_MASK) */if(kw>0.5)white*=1.0-(mF.r>0.5&&mF.g<0.5?min(mF.b,0.25):0.0);/* (2026-12-28: a little grey in them, whiteshade.js) */white=mix(white,vec3(0.03),ik);}/* (Nuit claire's print: a figure's own dark lines, its eyes and Miko's nose, stay black ink; by night read against the night's light) */
      col=mix(col,mix(own*1.15,white,figA*mix(0.12,1.0,kw)),f0*gm);/* (2026-12-22: only the prints that draw people white whiten them; the painted night was laying half a coat over everyone, grey ghosts) */col=mix(col,vec3(0.05),min(edge,1.0)*min(1.0,figA*1.6)*gm);fK=f0*figA*kw*gm;fW=white;fE=min(edge,1.0)*min(1.0,figA*1.6)*kw*gm;}
    col=accSw(col);col=todG(col);col=sgKeep(col,sU,vig);col=mix(col,fW,fK);col=mix(col,vec3(0.05),fE);/* (white figures stay the one white at every hour: the hour's tint never reaches them, 2026-11-30 the owner: "they have to remain the same white. even miko") */col+=flash; col*=1.0-fade;
    if(grain>0.0){vec2 gc=floor(gl_FragCoord.xy*0.75);float gn=fract(sin(dot(gc+fract(uTime*23.17)*vec2(91.7,47.3),vec2(12.9898,78.233)))*43758.5453)-0.5;float lu=dot(col,vec3(0.299,0.587,0.114));col+=gn*grain*(0.07+0.1*(1.0-lu));col*=1.0-grain*0.06*dot(vUv-0.5,vUv-0.5)*4.0;}/* film grain */
    gl_FragColor=vec4(col,1.0);
  }`});
/* LETTERS: sixteen glyphs from blank to dense, white on black, for the city set in type */
{const c=document.createElement('canvas');c.width=512;c.height=48;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,48);g.fillStyle='#fff';g.font='bold 40px "Courier New",Courier,monospace';g.textAlign='center';g.textBaseline='middle';
  [' ','.',':','i','l','r','c','o','a','e','s','x','k','B','M','W'].forEach((ch,i)=>g.fillText(ch,i*32+16,26));const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;compMat.uniforms.tGlyph.value=t;}
/* RAIN ON THE TOWN: the wet pass, between the town's render and every look. While the ground is wet (it builds as rain starts, dries slowly after)
   only the hard ground (asphalt, concrete, setts, pavers, flagstones, brick; a little on the boardwalks) darkens and turns to a mirror of the lamps,
   windows and neon above it, deeper in the puddles, with rings where the drops land. Grass, soil, sand and the river are left as they are (the river
   keeps its own). Which ground is hard comes from the surface grid (world.js: the ground's id texture, its alpha). Every look then draws the wet
   town in its own way. Off entirely while dry. */
export const SKY_REFL={h:{value:new THREE.Vector3()},z:{value:new THREE.Vector3()}};/* (the sky low down and overhead by the hour, for the panes and the wet ground: set in applyTOD) */
export const WET_U={value:0},RAIN_U={value:0},GROUND_ID={tex:null,b:new THREE.Vector4(0,0,0,0)};
const wetRT=new THREE.WebGLRenderTarget(4,4,{...rtOpt,depthBuffer:false});
const wetMat=new THREE.ShaderMaterial({uniforms:Object.assign({},compMat.uniforms,{sharp:{value:0},tS:{value:null},tId:{value:null},idB:{value:GROUND_ID.b},wet:WET_U,rainK:RAIN_U,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z}),vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:compMat.fragmentShader.slice(0,compMat.fragmentShader.indexOf('void main(){'))+`
  uniform sampler2D tId;uniform vec4 idB;uniform float wet,rainK;uniform vec3 uSkyH,uSkyZ;
  void main(){vec4 c4=texture2D(tS,vUv);vec3 c=c4.rgb;float d0=lin(vUv);/* (c4.a: the real water's mark, passed on to the compositor: bldL. 2026-12-23, Step 2 realism) */
    if(d0>150.0||idB.z<=0.0){gl_FragColor=vec4(c,c4.a);return;}
    vec3 P0=vpos(vUv),n=vnrm(vUv),wn=camRot*n,wp=camPos+camRot*P0;vec2 iu=vec2((wp.x-idB.x)*idB.z,1.0-(wp.z-idB.y)*idB.w);
    float ha=0.0;if(iu.x>0.0&&iu.y>0.0&&iu.x<1.0&&iu.y<1.0){vec2 gs=1.0/idB.zw,tp=iu*gs-0.5,tb=floor(tp),tf=tp-tb;/* (the 1 m grid read bilinear and sharpened: the wet edge runs along the path, not in steps) */
      float a00=texture2D(tId,(tb+0.5)/gs).a,a10=texture2D(tId,(tb+vec2(1.5,0.5))/gs).a,a01=texture2D(tId,(tb+vec2(0.5,1.5))/gs).a,a11=texture2D(tId,(tb+1.5)/gs).a;
      float hv=mix(mix(a00,a10,tf.x),mix(a01,a11,tf.x),tf.y),hm=max(max(a00,a10),max(a01,a11));ha=hm*smoothstep(0.3,0.7,hv/max(hm,0.01));}
    float hard=smoothstep(0.84,0.94,wn.y)*(1.0-step(wp.y,waterY+0.45))*ha;
    if(hard<0.01){gl_FragColor=vec4(c,c4.a);return;}
    float near=1.0-smoothstep(100.0,150.0,d0),pn=vn(wp.xz*0.3)*0.6+vn(wp.xz*1.1+7.0)*0.4,pud=smoothstep(0.66-0.1*wet,0.72-0.1*wet,pn)*smoothstep(0.35,0.8,wet);/* puddles: pools that grow as it keeps raining */
    vec2 ruv;float hit=ssr(P0,reflect(normalize(P0),n),ruv);
    ruv+=vec2(vn(wp.xz*3.0+uTime*1.7)-0.5,vn(wp.xz*3.0-uTime*1.4)-0.5)*px*mix(5.0,1.5,pud)*(0.35+rainK*0.65);
    /* (2026-12-22, light and finish) wet asphalt is a rough film, not a sheet of glass: the picture in it is drawn out up and down, more the farther off the thing is
       that it shows, and only a puddle keeps it sharp. Where the ray finds nothing it takes the hour's sky, not black */
    float sp=(1.0-pud*0.92)*clamp(abs(ruv.y-vUv.y)*0.16+0.004,0.004,0.06),jt=h21(gl_FragCoord.xy)-0.5;vec3 rc=vec3(0.0);float rw=0.0;for(int i=0;i<7;i++){float o=(float(i)-3.0+jt)/3.0,w=1.0-o*o*0.75;vec2 u=ruv+vec2((h21(gl_FragCoord.yx+float(i)*7.0)-0.5)*sp*0.12,o*sp);u=clamp(u,vec2(0.002),vec2(0.998));rc+=min(texture2D(tS,u).rgb,vec3(6.0))*w;rw+=w;}rc/=rw;
    float cs=clamp(dot(-normalize(P0),n),0.0,1.0),fres=mix(0.14,1.0,pow(1.0-cs,2.4));
    float k=hard*near*fres*mix(0.42,0.9,pud)*smoothstep(0.0,0.5,wet);
    vec3 col=c*mix(1.0,mix(0.62,0.4,pud),hard*wet);col=mix(col,rc*1.05,hit*k);col+=(uSkyH*0.5+uSkyZ*0.2)*vec3(0.42,0.44,0.48)*(1.0-hit)*k*0.7;/* darker wet albedo, the mirror over it */
    vec2 cq=wp.xz*1.3+vec2(h21(floor(wp.xz*0.37))*7.0);vec2 cl=floor(cq);float ph=fract(uTime*0.9+h21(cl)*5.0);float rr=length(fract(cq)-0.5-(vec2(h21(cl+3.1),h21(cl+7.7))-0.5)*0.4);
    col+=vec3(0.5,0.52,0.58)*smoothstep(0.03,0.0,abs(rr-ph*0.45))*(1.0-ph)*step(0.55,h21(cl+floor(uTime*0.9+h21(cl)*5.0)*1.31))*0.07*rainK*hard*(1.0-smoothstep(10.0,40.0,d0))*(0.3+0.7*dot(c,vec3(0.4)));/* rings where the drops land */
    gl_FragColor=vec4(col,1.0);}`});
/* THE LAB: twenty experimental worlds (STYLES with lab:1, modes 100–119). They get a compositor of their own, so the main one stays the size it was;
   it shares compMat's uniforms (the same objects) and its helpers (everything before its main), and is compiled in the background before first use */
export const labMat=new THREE.ShaderMaterial({uniforms:compMat.uniforms,vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:compMat.fragmentShader.slice(0,compMat.fragmentShader.indexOf('void main(){'))+`
  float lum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}
  float satOf(vec3 c){float mx=max(c.r,max(c.g,c.b));return (mx-min(c.r,min(c.g,c.b)))/max(mx,1e-3);}
  float hueOf(vec3 c){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),d=mx-mn;if(d<1e-4)return 0.0;float h=mx==c.r?mod((c.g-c.b)/d,6.0):mx==c.g?(c.b-c.r)/d+2.0:(c.r-c.g)/d+4.0;return h/6.0;}
  float isGreen(vec3 s){return max(smoothstep(1.03,1.22,s.g/(max(s.r,s.b)+0.0004)),smoothstep(1.25,1.6,s.g/(s.r+0.0004))*smoothstep(0.85,1.1,s.g/(s.b+0.0004)))*step(0.0004,s.g);}
  vec3 h33(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
  vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
  /* anti-aliased lines at every whole number of u (grids ruled on the world) */
  float gridL(vec2 u){vec2 w=max(fwidth(u),vec2(1e-4));vec2 d=abs(fract(u+0.5)-0.5)/w;return (1.0-min(min(d.x,d.y),1.0))*(1.0-smoothstep(0.25,0.5,max(w.x,w.y)));}
  float lineL(float u){float w=max(fwidth(u),1e-4);return (1.0-min(abs(fract(u+0.5)-0.5)/w,1.0))*(1.0-smoothstep(0.25,0.5,w));}
  float isWater(vec3 p,vec3 n){return step(0.85,n.y)*(1.0-smoothstep(waterY+0.4,waterY+1.2,p.y));}
  float edges(vec2 uv,float s){return max(smoothstep(0.03,0.08,dedge(uv,s)),smoothstep(0.22,0.5,nedge(uv,s)));}
  /* a halftone dot of a screen at angle a, cell size s, covering amt of its cell */
  float hdot(vec2 p,float a,float s,float amt){vec2 f=fract(rot(p,a)/s)-0.5;float r=sqrt(clamp(amt,0.0,1.0))*0.64;return 1.0-smoothstep(r-0.07,r+0.07,length(f));}
  vec2 vor3(vec3 p,out vec3 id){vec3 i=floor(p),f=fract(p);float F1=9.0,F2=9.0;id=i;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(float(x),float(y),float(z));vec3 r=g+h33(i+g)*0.8+0.1-f;float d=dot(r,r);if(d<F1){F2=F1;F1=d;id=i+g;}else if(d<F2)F2=d;}return vec2(sqrt(F1),sqrt(F2));}
  vec2 vor2(vec2 p,out vec2 id){vec2 i=floor(p),f=fract(p);float F1=9.0,F2=9.0;id=i;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 r=g+vec2(h21(i+g),h21(i+g+17.3))*0.8+0.1-f;float d=dot(r,r);if(d<F1){F2=F1;F1=d;id=i+g;}else if(d<F2)F2=d;}return vec2(sqrt(F1),sqrt(F2));}
  void main(){
    vec2 fc=gl_FragCoord.xy;vec3 cs=texture2D(tS,vUv).rgb,b=texture2D(tB,vUv).rgb;vec3 c=1.0-exp(-(cs+b*bloom*1.25)*1.5);
    vec2 q=vUv-0.5;float vig=1.0-dot(q,q)*0.9,asp=px.y/px.x;float d0=lin(vUv);bool sky=d0>cfar*0.5;float far=1.0-smoothstep(150.0,520.0,d0);
    vec3 P0=vpos(vUv),vd=normalize(camRot*P0),wp=camPos+camRot*P0;float m=mode-100.0;vec3 col=c;
    if(m<0.5){ // BLUEPRINT: the town as an architect's drawing: white lines on prussian paper, a metre grid on every floor, storeys ruled up the walls, section hatching in the shade
      vec3 paper=vec3(0.07,0.2,0.45)*(0.9+0.12*vn(fc*0.01)+0.05*vn(fc*0.35)),ink=vec3(0.85,0.92,1.0);
      if(sky)col=paper+ink*(lineL(fc.x/24.0)*0.05+lineL(fc.y/24.0)*0.05+lineL(fc.x/120.0)*0.1+lineL(fc.y/120.0)*0.1);
      else{vec3 n=vnrm(vUv),wn=camRot*n;float l=lum(tone(vUv,1.6));col=paper*(wn.y>0.7?1.14:abs(wn.x)>abs(wn.z)?0.98:0.84);
        float hz=abs(fract((fc.x-fc.y)/7.0)-0.5)*2.0;col=mix(col,mix(paper,ink,0.5),smoothstep(0.8,0.95,hz)*smoothstep(0.3,0.06,l)*0.45*far);
        float fl=smoothstep(0.7,0.9,wn.y),wt=isWater(wp,wn);col=mix(col,ink,(gridL(wp.xz)*0.14+gridL(wp.xz/5.0)*0.28)*fl*far*(1.0-wt));col=mix(col,ink,lineL(wp.z/2.5+sin(wp.x*0.35)*0.3)*wt*0.3*far);/* (the river: ruled waves) */col=mix(col,ink,lineL(wp.y/3.2)*0.22*(1.0-fl)*far);
        col=mix(col,ink,edges(vUv,1.0)*(0.3+0.65*far));}
      col+=ink*smoothstep(0.3,1.0,lum(b))*0.55;col*=0.9+0.1*vig;}
    else if(m<1.5){ // RISO: printed in two inks, fluorescent pink and blue, each a halftone at its own angle, a little off register, the paper showing through
      vec3 paper=vec3(0.95,0.93,0.87)*(0.97+0.03*vn(fc*0.4)),PINK=vec3(1.0,0.35,0.6),BLUE=vec3(0.08,0.4,0.78);
      vec3 cA=tone(vUv+vec2(2.0,-1.5)*px,2.6),cB=tone(vUv,2.6);float lA=lum(cA),lB=lum(cB);
      float aB=clamp(pow(1.0-lB,1.6)*0.95,0.0,1.0),aP=clamp(clamp((cA.r-cA.b)*1.8+0.2,0.0,1.0)*(0.3+0.9*lA)+smoothstep(0.5,1.0,lA)*0.35,0.0,1.0)*0.9;
      float dB=hdot(fc,0.26,4.2,aB*(0.85+0.3*vn(fc*0.9+17.0))),dP=hdot(fc+vec2(1.3,0.7),1.18,4.2,aP*(0.85+0.3*vn(fc*0.9)));
      dB=max(dB,smoothstep(0.84,0.96,aB));dP=max(dP,smoothstep(0.82,0.95,aP));dB*=step(0.025,h21(floor(fc*0.5)+3.0));dP*=step(0.025,h21(floor(fc*0.5)+9.0));/* (the drum's little voids) */
      col=paper*mix(vec3(1.0),BLUE,dB*0.92)*mix(vec3(1.0),PINK,dP*0.88);if(!sky)col*=mix(vec3(1.0),BLUE*0.75,smoothstep(0.035,0.09,dedge(vUv,1.0))*far*0.8);}
    else if(m<2.5){ // STAINED GLASS: the whole town leaded into panes of jewel glass, lit from behind
      vec3 JW[6];JW[0]=vec3(0.78,0.06,0.12);JW[1]=vec3(0.08,0.2,0.78);JW[2]=vec3(0.05,0.55,0.28);JW[3]=vec3(0.98,0.62,0.08);JW[4]=vec3(0.45,0.12,0.62);JW[5]=vec3(0.15,0.55,0.8);
      vec2 F;float lead;vec3 gc;float l=lum(tone(vUv,1.7));
      if(sky){vec2 id2;vec2 sp=vec2(atan(vd.x,-vd.z)*2.6,vd.y*4.0);F=vor2(sp,id2);float hh=h21(id2+3.7);gc=hh<0.45?JW[1]:hh<0.7?JW[5]:hh<0.85?JW[4]:JW[3];
        gc*=0.45+0.5*smoothstep(0.6,0.0,vd.y)+0.35*vn(sp*6.0)+lum(c)*0.8;float fw=fwidth(F.y-F.x);lead=1.0-smoothstep(0.04,0.04+fw*1.5,F.y-F.x);}
      else{vec3 n=vnrm(vUv),wn=camRot*n;vec3 id3;F=vor3(wp*0.75,id3);float hh=h21(id3.xz+id3.y*7.13);gc=JW[int(hh*5.99)];vec3 own=normalize(c+1e-3)*0.9;
        gc=mix(gc,own,0.3)*(0.2+1.7*l)*(0.8+0.35*vn(wp.xz*3.0+wp.y*2.0+id3.xy));gc=mix(own*(0.2+1.7*l),gc,1.0-smoothstep(35.0,110.0,d0));/* (far off the panes are too small to see: just the glass's glow) */
        float fw=fwidth(F.y-F.x);lead=(1.0-smoothstep(0.05,0.05+fw*1.5,F.y-F.x))*(1.0-smoothstep(0.15,0.4,fw));lead=max(lead,smoothstep(0.03,0.07,dedge(vUv,1.5)))*(0.4+0.6*far);}
      col=mix(gc+b*bloom*0.6,vec3(0.025,0.02,0.03),lead)*vig;}
    else if(m<3.5){ // WOODBLOCK: an ukiyo-e print: flat inks (indigo, prussian, vermilion, ochre), a graded bokashi sky with bands of cloud, bold keylines, Hokusai's scales on the water, the wood grain printing through
      vec3 PAPER=vec3(0.93,0.88,0.76),INK=vec3(0.13,0.11,0.12),PRU=vec3(0.13,0.3,0.5),IND=vec3(0.09,0.15,0.3),PAL=vec3(0.6,0.72,0.74),VER=vec3(0.8,0.28,0.18),OCH=vec3(0.84,0.64,0.36),GRN=vec3(0.36,0.5,0.34),ROSE=vec3(0.88,0.62,0.55);
      float wg=vn(vec2(fc.x*0.015,fc.y*0.4))*0.6+vn(vec2(fc.x*0.05,fc.y*1.2))*0.4;
      if(sky){float h=vd.y;col=mix(PAPER,PAL,smoothstep(0.0,0.22,h));col=mix(col,PRU,smoothstep(0.22,0.55,h));col=mix(col,IND,smoothstep(0.55,0.95,h));
        vec2 cp=vec2(atan(vd.x,-vd.z)*1.6,h*9.0);float cb=vn(cp+vec2(uTime*0.01,0.0))*0.7+vn(cp*2.0)*0.3;col=mix(col,PAPER*0.99,step(0.6,cb)*smoothstep(0.03,0.1,h)*(1.0-smoothstep(0.4,0.55,h)));}
      else{vec3 n=vnrm(vUv),wn=camRot*n;vec3 cf=tone(vUv,1.6);float l=lum(cf),h=hueOf(cf),s=satOf(cf);vec3 base;
        if(isGreen(cs)>0.5)base=l<0.3?GRN*0.65:GRN;else if(s<0.2)base=l<0.16?IND:l<0.4?PRU:l<0.68?PAL:PAPER;
        else if(h<0.07||h>0.92)base=l<0.3?VER*0.72:VER;else if(h<0.18)base=l<0.35?OCH*0.72:OCH;else if(h<0.45)base=GRN;else if(h<0.7)base=l<0.3?IND:PRU;else base=ROSE;
        if(isWater(wp,wn)>0.5){vec2 w=wp.xz*vec2(0.5,0.75)+vec2(uTime*0.12,0.0);vec2 cq=fract(w)-vec2(0.5,0.0);float r=length(cq);float sc=smoothstep(0.07,0.0,abs(fract(r*3.2)-0.5)-0.14)*step(r,0.98);base=mix(mix(PRU,IND,0.4),PAPER,sc*0.8*(1.0-smoothstep(25.0,90.0,d0)));}
        base*=0.93+0.1*wg;col=mix(base,INK,edges(vUv,1.18)*0.9*(0.35+0.65*far));col=mix(col,INK,dcl(vUv,1.18).x*0.85*(1.0-smoothstep(70.0,140.0,d0)));/* (the flat painted things keylined too: dcl) *//* (2026-12-05, the owner: a tiny sliver thinner, 1.3 to 1.18) */col=mix(col,PAPER*0.95,(1.0-exp(-d0*0.004))*0.6);}
      col*=0.96+0.06*vn(fc*0.6);}
    else if(m<4.5){ // THERMAL: the town by its heat: cold sky and river, walls holding the day, lamps and windows burning, every living thing white-hot
      vec3 sm=(texture2D(tS,vUv+vec2(px.x*1.5,0.0)).rgb+texture2D(tS,vUv-vec2(px.x*1.5,0.0)).rgb+texture2D(tS,vUv+vec2(0.0,px.y*1.5)).rgb+texture2D(tS,vUv-vec2(0.0,px.y*1.5)).rgb)*0.25;
      float l=lum(1.0-exp(-sm*2.0)),hb=lum(b)*bloom,heat;vec3 n=sky?vec3(0.0,0.0,1.0):vnrm(vUv);
      if(sky)heat=0.03+0.06*(1.0-vUv.y);
      else{vec3 wn=camRot*n;heat=0.2+0.3*l+0.07*vn(wp.xz*0.08+wp.y*0.1)+(wn.y>0.8?-0.04:0.03);heat=mix(heat,0.08+0.05*vn(wp.xz*0.3),isWater(wp,wn));heat+=hb*1.4;heat=mix(heat,0.12,(1.0-exp(-d0*0.006))*0.6);}
      heat=mix(heat,0.8+0.2*pow(clamp(n.z,0.0,1.0),0.6),fig(vUv));heat=clamp(heat+(h21(fc+floor(uTime*30.0))-0.5)*0.025,0.0,1.0);
      col=heat<0.25?mix(vec3(0.0,0.0,0.03),vec3(0.2,0.0,0.45),heat/0.25):heat<0.5?mix(vec3(0.2,0.0,0.45),vec3(0.85,0.05,0.35),(heat-0.25)/0.25):heat<0.75?mix(vec3(0.85,0.05,0.35),vec3(1.0,0.55,0.0),(heat-0.5)/0.25):mix(vec3(1.0,0.55,0.0),vec3(1.0,1.0,0.85),(heat-0.75)/0.25);
      vec2 ce=abs(fc-0.5/px);col=mix(col*(0.9+0.1*vig),vec3(1.0),(step(ce.x,0.6)*step(6.0,ce.y)*step(ce.y,16.0)+step(ce.y,0.6)*step(6.0,ce.x)*step(ce.x,16.0))*0.6);}
    else if(m<5.5){ // NIGHT VISION: an intensifier tube: green phosphor, the IR lamp on the goggles, lights flaring, sparkling noise, two round eyepieces
      vec3 cf=1.0-exp(-(cs*7.0+b*bloom*3.0));float l=lum(cf);if(!sky){vec3 n=vnrm(vUv);l+=0.55*exp(-d0*0.06)*clamp(n.z,0.0,1.0);}l+=fig(vUv)*0.35;
      l=pow(clamp(l,0.0,1.0),0.8);float nz=h21(fc*0.71+fract(uTime*7.3)*91.0);l=l*(0.82+0.36*nz)+(nz-0.5)*0.05;
      col=(vec3(0.18,1.0,0.32)*l*1.05+vec3(0.85,1.0,0.85)*smoothstep(0.75,1.0,l)*0.6)*(0.92+0.08*sin(fc.y*1.5708));
      float e1=length(vec2(q.x*asp-0.27,q.y)),e2=length(vec2(q.x*asp+0.27,q.y));col*=max(smoothstep(0.5,0.46,e1),smoothstep(0.5,0.46,e2));}
    else if(m<6.5){ // TERMINAL: the town typed out in green letters on a black screen, denser where it's brighter, scanlines and a blinking cursor
      vec2 cell=vec2(7.0,11.0),ci=floor(fc/cell),f=fract(fc/cell);vec2 cu=(ci+0.5)*cell*px;vec3 cc=tone(cu,1.8);float e=lin(cu)>cfar*0.5?0.0:smoothstep(0.04,0.12,dedge(cu,4.0));
      float l=clamp(smoothstep(0.04,0.95,lum(cc))+e*0.5,0.0,1.0);l*=step(0.06,l);float gi=floor(l*15.99);/* (the darks blank, the lit things dense: you can read it) */float gv=texture2D(tGlyph,vec2((gi*32.0+3.0+f.x*26.0)/512.0,0.08+f.y*0.84)).r;
      col=vec3(0.2,0.95,0.4)*gv*(0.15+1.05*l*l)+vec3(0.6,1.0,0.7)*gv*smoothstep(0.8,1.0,l)*0.4+vec3(0.0,0.04,0.015)*(0.5+l);
      if(ci.x==2.0&&ci.y==2.0)col=mix(col,vec3(0.3,1.0,0.5),step(0.5,fract(uTime*1.1)));col*=(0.82+0.18*step(0.5,fract(fc.y*0.5)))*(0.96+0.04*sin(uTime*60.0))*vig;}
    else if(m<7.5){ // WATERCOLOUR: transparent washes on cold-pressed paper, pigment pooling at the wet edges, granulating in the shade, a pencil underdrawing, the margins left bare
      vec2 wob=(vec2(vn(fc*0.035),vn(fc*0.035+7.3))-0.5)*px*7.0;vec3 a=tone(vUv+wob,1.5);
      vec3 bl=(tone(vUv+wob+px*vec2(4.0,0.0),1.5)+tone(vUv+wob-px*vec2(4.0,0.0),1.5)+tone(vUv+wob+px*vec2(0.0,4.0),1.5)+tone(vUv+wob-px*vec2(0.0,4.0),1.5))*0.25;
      vec3 pig=mix(a,bl,0.5);float l=lum(pig);pig=clamp(mix(vec3(l),pig,1.35)*1.15,0.0,1.0);float cover=clamp(1.0-pow(l,1.4)*0.9,0.0,1.0),edge=clamp(length(a-bl)*3.0,0.0,1.0),gran=vn(fc*0.45)*0.6+vn(fc*1.3)*0.4;
      vec3 paper=vec3(0.97,0.955,0.92)*(0.97+0.03*vn(fc*0.8));vec3 wash=paper*mix(vec3(1.0),pig,cover*(0.75+0.35*gran));wash*=1.0-edge*0.35*cover;
      if(!sky)wash=mix(wash,vec3(0.35,0.33,0.32),smoothstep(0.04,0.1,dedge(vUv,1.0))*far*0.35);
      float bd=max(abs(q.x),abs(q.y))+(vn(fc*0.02)-0.5)*0.05;col=mix(wash,paper,smoothstep(0.44,0.48,bd));}
    else if(m<8.5){ // CHARCOAL: drawn on toned paper: smudged charcoal following the forms, hard dark contours, white chalk where the light falls
      vec3 PAP=vec3(0.8,0.76,0.68);float tooth=vn(fc*0.7)*0.6+vn(fc*2.1)*0.4;float l=clamp(pow(lum(tone(vUv,2.2)),0.6)*1.15,0.0,1.0);
      float lx=lum(tone(vUv+vec2(px.x*2.0,0.0),2.2))-lum(tone(vUv-vec2(px.x*2.0,0.0),2.2)),ly=lum(tone(vUv+vec2(0.0,px.y*2.0),2.2))-lum(tone(vUv-vec2(0.0,px.y*2.0),2.2));
      float an=length(vec2(lx,ly))>0.02?atan(ly,lx):0.9;vec2 dir=vec2(cos(an),sin(an)),r=vec2(dot(fc,dir),dot(fc,vec2(-dir.y,dir.x)));
      float strk=vn(vec2(r.x*0.9,r.y*0.045))*0.7+vn(vec2(r.x*2.3,r.y*0.1))*0.3,dark=1.0-l,cover=smoothstep(strk*0.7,strk*0.7+0.25,dark);
      col=PAP*(0.9+0.1*tooth);col=mix(col,col*0.72,dark*0.55);col=mix(col,vec3(0.1,0.09,0.09),cover*(0.55+0.45*tooth)*0.85);
      if(!sky)col=mix(col,vec3(0.07,0.065,0.06),smoothstep(0.035,0.1,dedge(vUv,1.2))*(0.55+0.45*tooth)*(0.4+0.6*far));
      col=mix(col,vec3(0.97,0.96,0.92),clamp(smoothstep(0.8,0.97,l)+lum(b)*bloom*0.8,0.0,1.0)*(0.55+0.45*tooth));col*=0.92+0.08*vig;}
    else if(m<9.5){ // NEON NOIR: black and white rain, only the neon keeps its colour; wet streets mirror it; blinds throw bars of shadow on the walls
      vec3 g=grade(c);float l=lum(g),neon=smoothstep(0.45,0.8,satOf(c))*smoothstep(0.08,0.3,lum(c));
      col=mix(vec3(pow(clamp(l*1.9,0.0,1.0),0.95)),c*1.35,neon);
      if(!sky){vec3 n=vnrm(vUv),wn=camRot*n;
        if(wn.y>0.75){vec2 ruv;float hit=ssr(P0,reflect(normalize(P0),n),ruv);ruv+=vec2(vn(wp.xz*3.0+uTime*1.7)-0.5,vn(wp.xz*3.0-uTime*1.4)-0.5)*px*6.0;vec3 rc=1.0-exp(-(texture2D(tS,ruv).rgb+texture2D(tB,ruv).rgb*bloom)*1.5);
          float rn=smoothstep(0.45,0.8,satOf(rc))*smoothstep(0.08,0.3,lum(rc));col=mix(col*0.55,mix(vec3(lum(rc)),rc*1.3,rn),hit*0.7);}
        else if(abs(wn.y)<0.3)col*=1.0-step(0.5,fract(wp.y*2.2+(wp.x+wp.z)*0.35))*smoothstep(0.12,0.4,l)*0.45*(1.0-smoothstep(20.0,60.0,d0));}
      col=(col+b*bloom*0.7)*vig;}
    else if(m<10.5){ // POINTILLISM: Seurat's afternoon: only dots of pure colour, side by side, and the eye mixes them
      vec3 PIG[14];PIG[0]=vec3(0.12,0.2,0.62);PIG[1]=vec3(0.2,0.45,0.85);PIG[2]=vec3(0.1,0.5,0.35);PIG[3]=vec3(0.45,0.72,0.25);PIG[4]=vec3(0.98,0.88,0.3);PIG[5]=vec3(0.98,0.58,0.15);PIG[6]=vec3(0.88,0.22,0.15);PIG[7]=vec3(0.92,0.52,0.66);PIG[8]=vec3(0.5,0.3,0.65);PIG[9]=vec3(0.97,0.95,0.86);PIG[10]=vec3(0.28,0.26,0.52);PIG[11]=vec3(0.62,0.78,0.94);PIG[12]=vec3(0.82,0.66,0.36);PIG[13]=vec3(0.36,0.62,0.58);
      col=vec3(0.93,0.9,0.82)*(0.96+0.04*vn(fc*0.5));
      for(int L=0;L<3;L++){float S=5.2+float(L)*0.8;vec2 o=vec2(float(L)*1.7,float(L)*2.9);vec2 ci=floor((fc+o)/S);vec2 j=vec2(h21(ci+float(L)*13.1),h21(ci+float(L)*7.7+3.0))-0.5;vec2 ctr=(ci+0.5+j*0.5)*S-o;
        vec3 t=tone(ctr*px,1.35);t=clamp(mix(vec3(lum(t)),t,1.35),0.0,1.0);/* (Seurat's light: no black, shade is violet and blue) */float best=9.0,sec=9.0;vec3 cb=PIG[9],c2=PIG[9];
        for(int k=0;k<14;k++){vec3 d=t-PIG[k];float dd=dot(d,d);if(dd<best){sec=best;c2=cb;best=dd;cb=PIG[k];}else if(dd<sec){sec=dd;c2=PIG[k];}}
        vec3 dc=h21(ci*1.31+float(L))<pow(best/(best+sec+1e-4),1.5)*0.9?c2:cb;/* (mostly the nearest pure colour, now and then its neighbour) */col=mix(col,dc,smoothstep(0.56,0.42,length(fc-ctr)/S));}}
    else if(m<11.5){ // AURORA: a night under a sky full of curtains of light; the town takes their colour, the river holds them
      float t=uTime*0.05;vec3 ac=mix(vec3(0.15,1.0,0.55),vec3(0.62,0.3,1.0),vn(vec2(t*3.0,1.7)+wp.xz*0.004));float pulse=0.7+0.3*sin(uTime*0.4+vn(vec2(t,5.0))*6.0);
      if(!sky){vec3 n=vnrm(vUv),wn=camRot*n;vec3 g=grade(c);float l=lum(g);g=mix(vec3(l),g,0.75)*vec3(0.8,0.9,1.05)+ac*pulse*(0.07+0.22*clamp(wn.y,0.0,1.0))*(0.4+0.6*far)*(0.6+0.8*l);
        if(isWater(wp,wn)>0.5){vec3 rv=transpose(camRot)*vec3(vd.x,-vd.y,vd.z);if(rv.z<-0.01){vec2 ruv=vec2(rv.x/(-rv.z)/(tanH*asp),rv.y/(-rv.z)/tanH)*0.5+0.5;ruv+=vec2(vn(wp.xz*0.4+uTime*0.3)-0.5,vn(wp.xz*0.4-uTime*0.25)-0.5)*px*10.0;
          if(ruv.x>0.0&&ruv.x<1.0&&ruv.y>0.0&&ruv.y<1.0&&lin(ruv)>cfar*0.5)g=mix(g,tone(ruv,1.5)*0.85,0.7*smoothstep(1.0,0.85,ruv.y));}}
        col=g;}
      col=(col+b*bloom*0.5*vec3(0.8,1.0,0.9))*vig;}
    else if(m<12.5){ // CUT-OUTS: Matisse with scissors: flat sheets of painted paper, cobalt, coral, lemon, leaf green, cut by hand, each casting a little shadow on the one behind
      /* (2026-11-30, round 4, the owner: "make the visuals more visually simpler so we can see". What made it hard: every pixel picked its own paper
         by its hue, so textures (cobbles, stone, bark) broke into confetti; grey surfaces flipped between cobalt and white; the far town turned to
         mush. Now: the colour read from a wider cross, one sheet per surface: the ground one flat sheet (sand by day, cobalt by night), the walls
         their paper with one shade step by the way they face the sun, grey stone always the white paper, only the darkest things black; lit windows
         and lamps lemon; the town in three layers going paler with distance; the people and Miko read crisp from the picture's centre, outlined
         in black. lk.x the day: lookTOD 'cut') */
      float dw=lk.x;vec2 cut=(vec2(vn(fc*0.05),vn(fc*0.05+9.0))-0.5)*px*1.2;vec2 o=px*2.5;
      vec3 cf=(tone(vUv+cut,1.6)*2.0+tone(vUv+cut+vec2(o.x,0.0),1.6)+tone(vUv+cut-vec2(o.x,0.0),1.6)+tone(vUv+cut+vec2(0.0,o.y),1.6)+tone(vUv+cut-vec2(0.0,o.y),1.6))/6.0;float l=lum(cf),h=hueOf(cf),s=satOf(cf),dd=lin(vUv+cut);
      vec3 BLU=vec3(0.12,0.27,0.72),COR=vec3(0.93,0.33,0.27),LEM=vec3(0.98,0.84,0.22),LEAF=vec3(0.18,0.58,0.36),BLK=vec3(0.07,0.07,0.08),WHT=vec3(0.97,0.95,0.9),ORG=vec3(0.97,0.55,0.18),SAND=vec3(0.96,0.8,0.56),NB=vec3(0.07,0.12,0.38),pc;
      float f0=fig(vUv),bq=lum(b)*bloom;
      if(dd>cfar*0.5){vec2 sp=vec2(atan(vd.x,-vd.z)*3.0,vd.y*5.0);float shp=step(0.66,vn(sp*1.1+vec2(uTime*0.02,0.0))*0.8+vn(sp*2.2+3.0)*0.2);/* (big flat clouds) */
        pc=mix(mix(NB,vec3(0.56,0.76,0.95),dw),mix(vec3(0.16,0.24,0.56),WHT,dw),shp);pc=mix(pc,LEM,max(step(0.9992,dot(vd,normalize(sunW)))*step(0.0,sunW.y),step(0.7,lum(cs))*(1.0-dw))*(1.0-shp));}/* (the sun and the moon cut in lemon) */
      else{vec3 wn=camRot*vnrm(vUv);float fl=step(0.7,wn.y),wt=isWater(wp,wn),gr=isGreen(texture2D(tS,vUv+cut).rgb);
        if(gr>0.5)pc=LEAF;else if(s<0.25)pc=l<0.07?BLK:l<0.2?BLU:WHT;else if(h<0.07||h>0.9)pc=COR;else if(h<0.13)pc=ORG;else if(h<0.2)pc=LEM;else if(h<0.48)pc=LEAF;else pc=BLU;/* (grey stone is the white paper; only the darkest things black) */
        float sh=1.0-fl;sh*=step(dot(wn,normalize(vec3(sunW.x,0.0,sunW.z)+1e-4)),0.0);pc*=mix(1.0,mix(0.82,0.86,dw),sh);/* (a wall turned from the sun: one shade step) */
        if(fl>0.5&&gr<0.5)pc=mix(NB*1.4,SAND,dw);/* (the ground one sheet: no texture to break it up) */
        if(wt>0.5)pc=mix(NB,BLU,dw);
        pc*=mix(0.7,1.0,dw);pc=mix(pc,LEM,step(0.3,bq)*(1.0-fl*0.5)*(1.0-dw*0.7));/* (by night the paper dims and what's lit is lemon) */
        float ly=step(50.0,dd)*0.2+step(140.0,dd)*0.22+step(330.0,dd)*0.24;pc=mix(pc,mix(vec3(0.24,0.33,0.62),vec3(0.86,0.9,0.96),dw),ly);/* (three layers, each paler: depth) */
        if(dd<70.0){pc*=1.0-step(lin(vUv+cut+vec2(-2.0,2.0)*px)+0.8,dd)*0.25;/* (a nearer sheet's shadow) */
          pc=mix(pc,WHT,step(dd+0.8+dd*0.02,lin(vUv+cut+vec2(1.0,-1.0)*px))*0.8);}}/* (the cut edge catches the light) */
      if(f0>0.5){float fl2=lum(cs),fh=hueOf(cs),fs=satOf(cs);pc=fs<0.25?(fl2<0.08?BLK:fl2<0.3?BLU:WHT):(fh<0.07||fh>0.9)?COR:fh<0.13?ORG:fh<0.2?LEM:fh<0.48?LEAF:BLU;}/* (the people and Miko crisp, their own paper, no far fade) */
      if(max(max(texture2D(tM,vUv+vec2(px.x*1.5,0.0)).r,texture2D(tM,vUv-vec2(px.x*1.5,0.0)).r),max(texture2D(tM,vUv+vec2(0.0,px.y*1.5)).r,texture2D(tM,vUv-vec2(0.0,px.y*1.5)).r))>0.5){
        float e=max(max(fig(vUv+vec2(px.x*1.5,0.0)),fig(vUv-vec2(px.x*1.5,0.0))),max(fig(vUv+vec2(0.0,px.y*1.5)),fig(vUv-vec2(0.0,px.y*1.5))));pc=mix(pc,BLK,max(e-f0,0.0));}/* (a black line round each) */
      col=pc*(0.96+0.05*vn(vec2(fc.x*0.02+fc.y*0.08,fc.y*0.02)));}
    else if(m<13.5){ // MONDRIAN: every wall and floor ruled into Mondrian's grid: thick black lines, white, and now and then red, yellow, blue
      vec3 RED=vec3(0.86,0.13,0.1),YEL=vec3(0.98,0.82,0.12),BLU=vec3(0.1,0.22,0.6),WHT=vec3(0.95,0.94,0.9),BLK=vec3(0.06);
      if(sky)col=vec3(0.95,0.94,0.9)*(0.97+0.03*vn(fc*0.3));
      else{vec3 n=vnrm(vUv),wn=camRot*n;bool flr=wn.y>0.7;vec2 u2=flr?wp.xz:vec2(abs(wn.x)>abs(wn.z)?wp.z:wp.x,wp.y);
        vec2 S=vec2(6.0),ci=floor(u2/S),f=u2-ci*S;vec2 sp=vec2(1.5+h21(ci+3.7)*3.0,1.2+h21(ci+9.1)*3.6);bool vt=h21(ci+1.3)>0.5;vec2 sub=vt?vec2(step(sp.x,f.x),0.0):vec2(0.0,step(sp.y,f.y));
        float ln=min(min(f.x,S.x-f.x),min(f.y,S.y-f.y)),ln2=vt?abs(f.x-sp.x):abs(f.y-sp.y);float fw=max(fwidth(u2.x),fwidth(u2.y));float line=(1.0-smoothstep(0.2-fw,0.2+fw,min(ln,ln2)))*(1.0-smoothstep(0.3,0.8,fw));
        float r=h21(ci*1.7+sub*5.3+2.0);vec3 fill=r<0.62?WHT:r<0.74?RED:r<0.84?YEL:r<0.94?BLU:BLK;if(flr&&r<0.85)fill=WHT;if(flr&&wp.y<waterY+0.4){fill=BLU;line*=0.0;}
        col=mix(fill*(flr?1.0:abs(wn.x)>abs(wn.z)?0.86:0.94)*(0.75+0.35*lum(tone(vUv,1.6))),BLK,line*(0.3+0.7*far));col=mix(col,vec3(0.92,0.91,0.88),(1.0-exp(-d0*0.003))*0.5);col=mix(col,BLK,smoothstep(0.04,0.1,dedge(vUv,1.0))*0.8*far);}}
    else if(m<14.5){ // INFRARED: false-colour film: every leaf burns rose-red, the sky goes deep, the river black, the rest in strange cool pastels
      vec3 cf=tone(vUv,1.5);float l=lum(cf);
      if(sky){col=mix(vec3(0.16,0.26,0.42),vec3(0.02,0.05,0.14),smoothstep(0.0,0.6,vd.y))+vec3(1.0,0.95,0.92)*smoothstep(0.82,0.98,l)*0.8*smoothstep(0.02,0.12,vd.y);}/* (only real cloud stays white) */
      else{vec3 n=vnrm(vUv),wn=camRot*n;vec3 fl=mix(vec3(l),vec3(cf.g*0.95+0.05,cf.r*0.85,cf.g*0.55+cf.b*0.4),0.7);
        col=mix(fl,mix(vec3(0.95,0.12,0.38),vec3(1.0,0.6,0.78),smoothstep(0.3,0.8,l))*(0.45+l*1.1),isGreen(cs));col=mix(col,vec3(0.02,0.03,0.06)+cf*0.1,isWater(wp,wn)*0.85);col=mix(col,vec3(0.5,0.6,0.7),(1.0-exp(-d0*0.003))*0.3);}
      col=clamp((col+b*bloom*vec3(1.0,0.3,0.4)*0.45-0.06)*1.2,0.0,1.0);col=pow(col,vec3(1.15))*vig;}
    else if(m<15.5){ // GLITCH: a corrupted stream: bursts of torn bands and stale macro-blocks, the colour planes slipping, bright pixels sorted into drips
      float T=floor(uTime*8.0),k2=max(step(0.6,h21(vec2(T,3.1)))*(0.5+0.5*h21(vec2(T,8.3))),0.18);vec2 uv=vUv;float band=floor(vUv.y*24.0+h21(vec2(T,1.0))*24.0),bh=h21(vec2(band,T));uv.x+=(bh-0.5)*0.12*k2*step(0.7,bh);
      vec2 blk=floor(fc/16.0);if(h21(blk+T*0.37)>1.0-0.12*k2)uv=(blk*16.0+(vec2(h21(blk+T),h21(blk-T))*2.0-1.0)*24.0)*px;
      float sp=0.002+0.012*k2;vec3 g=grade(vec3(tone(uv+vec2(sp,0.0),1.5).r,tone(uv,1.5).g,tone(uv-vec2(sp,0.0),1.5).b));
      float on=step(0.55,h21(vec2(floor(fc.x/2.0),floor(uTime*0.5)))),mxl=0.0;vec3 drip=vec3(0.0);for(int i=1;i<10;i++){vec3 cc=tone(uv+vec2(0.0,float(i)*px.y*4.0),1.5);float lc=lum(cc);if(lc>mxl&&lc>0.6){mxl=lc;drip=cc;}}
      g=mix(g,drip*vec3(1.0,0.85,1.1),on*step(lum(g)+0.05,mxl)*0.85);float lv=mix(32.0,6.0,k2);g=floor(g*lv+0.5)/lv;col=g*(0.92+0.08*sin(fc.y*1.7+uTime*30.0))*vig;}
    else if(m<16.5){ // MINIATURE: tilt-shift: a sharp band where Miko is, everything above and below melting out of focus, toy-bright colours: the town as a model railway
      float dfoc=lin(vec2(0.5,0.36)),bf=max(clamp(abs(vUv.y-0.4)*2.8-0.22,0.0,1.0),clamp(abs(d0-dfoc)/(dfoc*2.5+1.0)-0.25,0.0,1.0)*0.6),rad=bf*6.5;vec3 acc=vec3(0.0);
      for(int i=0;i<12;i++){float a=float(i)*2.39996,r=sqrt(float(i)+0.5)/3.46;acc+=tone(vUv+vec2(cos(a),sin(a))*r*rad*px,1.5);}
      vec3 g=grade(acc/12.0);g=clamp((mix(vec3(lum(g)),g,1.45)-0.04)*1.12,0.0,1.0);col=shoulder(pow(g,vec3(0.95)))*vig;}
    else if(m<17.5){ // NIGHTHAWKS: Hopper's night: simplified planes, deep green shadow, a warm hard light pouring out of the windows onto an empty street
      vec3 m0=vec3(0.0),m1=m0,m2=m0,m3=m0,s0=m0,s1=m0,s2=m0,s3=m0;
      for(int j=0;j<3;j++)for(int k=0;k<3;k++){vec2 o=vec2(float(j),float(k))*px*2.0;vec3 a=texture2D(tS,vUv-o).rgb,bq=texture2D(tS,vUv+vec2(o.x,-o.y)).rgb,cq=texture2D(tS,vUv+vec2(-o.x,o.y)).rgb,dq=texture2D(tS,vUv+o).rgb;m0+=a;s0+=a*a;m1+=bq;s1+=bq*bq;m2+=cq;s2+=cq*cq;m3+=dq;s3+=dq*dq;}
      m0/=9.0;m1/=9.0;m2/=9.0;m3/=9.0;float v0=dot(s0/9.0-m0*m0,vec3(1.0)),v1=dot(s1/9.0-m1*m1,vec3(1.0)),v2=dot(s2/9.0-m2*m2,vec3(1.0)),v3=dot(s3/9.0-m3*m3,vec3(1.0));vec3 kc=m0;float vm=v0;if(v1<vm){vm=v1;kc=m1;}if(v2<vm){vm=v2;kc=m2;}if(v3<vm){kc=m3;}
      kc=1.0-exp(-(kc+b*bloom)*2.6);float l=lum(kc);vec3 tc=l<0.25?mix(vec3(0.04,0.12,0.1),vec3(0.27,0.36,0.31),smoothstep(0.02,0.25,l)):mix(vec3(0.27,0.36,0.31),vec3(1.0,0.88,0.56),smoothstep(0.25,0.62,l));
      col=mix(tc,kc*vec3(1.05,0.97,0.82),0.35);col=mix(col,col*1.12+vec3(0.04,0.03,0.0),smoothstep(0.42,0.5,l)*0.4);if(sky)col=mix(vec3(0.03,0.07,0.07),vec3(0.07,0.14,0.13),1.0-vUv.y)+b*bloom*0.2;
      col*=(0.95+0.06*vn(fc*vec2(0.08,0.3)))*vig;}
    else if(m<18.5){ // SNOW GLOBE: the little round town inside a glass ball, snow swirling in it, on a wooden base in a dark warm room
      vec2 dn=vec2(q.x*asp,q.y-0.035);float R=0.48,r=length(dn);
      if(r<R){float k=r/R;vec2 uv=0.5+vec2(dn.x/asp,dn.y+0.035)*(0.8+0.32*k*k);vec3 g=grade(1.0-exp(-(texture2D(tS,uv).rgb+texture2D(tB,uv).rgb*bloom*1.25)*1.6));
        if(lin(uv)<cfar*0.5){vec3 wn=camRot*vnrm(uv),w2=camPos+camRot*vpos(uv);float sn=smoothstep(0.45,0.75,wn.y+(vn(w2.xz*2.0)-0.5)*0.35)*(1.0-step(w2.y,waterY+0.35)*0.92);g=mix(g,vec3(0.55,0.62,0.85)*(0.45+1.4*lum(g))+0.05,sn*0.85);}
        for(int L=0;L<2;L++){float S=34.0+float(L)*22.0;vec2 p=fc/S+vec2(sin(uTime*0.3+float(L))*0.6,uTime*(0.35+float(L)*0.2));vec2 ci=floor(p),fp=fract(p)-0.5;vec2 o=(vec2(h21(ci+float(L)*7.0),h21(ci+float(L)*7.0+3.3))-0.5)*0.6;g+=vec3(0.95,0.97,1.0)*smoothstep(0.12-float(L)*0.03,0.0,length(fp-o))*0.8*step(0.35,h21(ci+11.0));}
        float a2=atan(dn.y,dn.x);g=mix(g,g*vec3(0.75,0.85,1.1)+vec3(0.06,0.08,0.12),smoothstep(0.78,1.0,k)*0.6);g+=vec3(1.0,0.95,0.85)*smoothstep(0.05,0.0,abs(k-0.83))*smoothstep(1.6,2.0,a2)*smoothstep(2.75,2.35,a2)*0.55+vec3(1.0)*smoothstep(0.02,0.0,abs(k-0.965))*0.25;col=g;}
      else{col=(vec3(0.06,0.04,0.03)+texture2D(tB,vUv*0.5+0.25).rgb*0.15*vec3(1.0,0.7,0.45))*(1.0-length(q)*0.8)+vec3(1.0,0.75,0.45)*smoothstep(0.04,0.0,abs(r-R-0.012))*0.25;}
      if(dn.y<-R*0.74){float w=R*0.92+(-R*0.74-dn.y)*0.25;if(abs(dn.x)<w){vec3 wood=mix(vec3(0.32,0.17,0.08),vec3(0.5,0.28,0.12),vn(vec2(dn.x*40.0,dn.y*3.0)))*(0.7+0.3*smoothstep(-0.5,-0.3,dn.y));col=mix(wood,vec3(0.9,0.72,0.35),smoothstep(0.006,0.0,abs(dn.y+R*0.8))*0.9)*(0.75+0.35*smoothstep(w,w*0.3,abs(dn.x)));}}}
    else{ // SYNTHWAVE: 1985 at night: a neon grid on every floor, cyan edges, storeys traced in light, pink haze, the striped sun on the horizon
      vec3 g=grade(c);float l=lum(g);g=mix(g*vec3(0.55,0.35,0.85),g*vec3(1.2,0.6,1.1),smoothstep(0.1,0.7,l));
      if(!sky){vec3 n=vnrm(vUv),wn=camRot*n;float fl=smoothstep(0.75,0.9,wn.y);g=g*mix(1.0,0.45,fl)+vec3(1.0,0.2,0.75)*gridL(wp.xz/3.0)*fl*(0.25+0.75*far)*1.2+vec3(0.2,0.9,1.0)*lineL(wp.y/2.0)*(1.0-fl)*0.25*far;
        g=mix(g,vec3(0.3,0.95,1.0),edges(vUv,1.0)*0.75*(0.3+0.7*far));g=mix(g,vec3(0.55,0.12,0.5),(1.0-exp(-d0*0.006))*0.6);}
      col=(g+b*bloom*vec3(1.0,0.4,0.9)*0.7)*vig*(0.93+0.07*sin(fc.y*2.0));}
    col=accSw(col);col=todG(col);col=sgKeep(col,vUv,vig);col+=flash;col*=1.0-fade;
    if(grain>0.0){vec2 gc=floor(fc*0.75);float gn=fract(sin(dot(gc+fract(uTime*23.17)*vec2(91.7,47.3),vec2(12.9898,78.233)))*43758.5453)-0.5;col+=gn*grain*(0.07+0.1*(1.0-lum(col)));}
    gl_FragColor=vec4(col,1.0);
  }`});
/* THE LAB'S SECOND SHELF: twenty more (modes 120–139), real media and old processes: ink wash, etching, lino, sun prints, silver plates, paint, pastel,
   posters, comics, tesserae, thread, chalk, film, gold leaf. A compositor of their own again (two halves compile faster than one whole), with labMat's helpers */
export const labMat2=new THREE.ShaderMaterial({uniforms:compMat.uniforms,vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:labMat.fragmentShader.slice(0,labMat.fragmentShader.indexOf('void main(){'))+`
  float fbm(vec2 p){return vn(p)*0.5+vn(p*2.03+7.1)*0.3+vn(p*4.07+3.3)*0.2;}
  float lumT(vec2 uv,float k){return lum(tone(uv,k));}
  /* the picture a little softened (a medium never holds a single pixel) */
  vec3 soft(vec2 uv,float r,float k){return (tone(uv,k)*2.0+tone(uv+vec2(r,0.0)*px,k)+tone(uv-vec2(r,0.0)*px,k)+tone(uv+vec2(0.0,r)*px,k)+tone(uv-vec2(0.0,r)*px,k))/6.0;}
  /* which way the light changes here (strokes run across it, along the forms) */
  float strokeAng(vec2 uv,float k){vec2 g=vec2(lumT(uv+vec2(px.x*2.0,0.0),k)-lumT(uv-vec2(px.x*2.0,0.0),k),lumT(uv+vec2(0.0,px.y*2.0),k)-lumT(uv-vec2(0.0,px.y*2.0),k));return length(g)>0.02?atan(g.y,g.x):0.9;}
  /* the angle a surface's hatching runs at, by the way it faces: floors one way, each wall its own */
  float faceAng(vec3 wn){return wn.y>0.7?0.3:abs(wn.y)<0.3?(abs(wn.x)>abs(wn.z)?1.15:-0.45):0.75;}
  /* parallel lines of period s at angle a, each w of the period wide (0 none, 1 solid), anti-aliased */
  float hatch(vec2 p,float a,float s,float w){float v=rot(p,a).y/s;float t=abs(fract(v)-0.5)*2.0,aa=fwidth(v)*2.0+0.02;return w<0.005?0.0:smoothstep(1.0-w-aa,1.0-w+aa,t);}
  /* POSTER's three screens at uv: how much teal, warm and navy ink each lays down (0..1; a part is a grained tint). Planes take their tone from
     the way they face more than from their texture, so a wall prints as one flat sheet and the edges stay crisp */
  vec3 pInk(vec2 uv){vec3 a=soft(uv,3.5,2.6);float l=mix(lum(a),lum(soft(uv,9.0,2.6)),0.6),h=hueOf(a),s=satOf(a),d=lin(uv),bl=lum(texture2D(tB,uv).rgb)*bloom;
    if(d>cfar*0.5){vec3 vd=normalize(camRot*vpos(uv));float y=vd.y;vec3 k=vec3(smoothstep(0.0,0.05,y),1.0-smoothstep(0.03,0.08,y),smoothstep(0.2,0.27,y));
      return k*(1.0-smoothstep(0.55,0.8,l));}/* (banded down to the horizon's warm glow; the moon and the stars left as bare paper) */
    vec3 wn=camRot*vnrm(uv);bool fl=wn.y>0.7;float lit=fl?0.5:abs(wn.y)<0.4?(dot(wn.xz,vec2(0.55,0.83))>0.0?1.0:0.0):0.5,t=l+bl*0.6,ly=step(110.0,d)+step(320.0,d);
    vec3 k=fl?vec3(0.3,0.0,0.0):lit>0.75?vec3(0.0):vec3(1.0,0.0,0.0);/* by the way it faces: floors and roofs a pale teal, the lit walls the bare paper, the others teal */
    if(t<0.1&&ly<0.5)k=vec3(1.0,0.0,1.0);else if(t<0.2&&ly<0.5)k.x=1.0;/* the deep shade under navy */
    if(ly>1.5)k=vec3(t>0.45?0.0:0.7,0.0,0.0);/* (far off the town is one flat teal layer, its lights left as paper) */
    if(isGreen(texture2D(tS,uv).rgb)>0.5)k=t<0.1&&ly<0.5?vec3(1.0,0.0,1.0):vec3(1.0,0.4,0.0);/* (trees and lawns: teal over a warm tint, olive) */
    else if(s>0.3&&(h<0.14||h>0.93)&&l>0.16)k=vec3(t<0.3?0.6:0.0,1.0,0.0);/* lamps, lit windows, brick: the warm ink */
    if(isWater(camPos+camRot*vpos(uv),wn)>0.5)k=t>0.5?vec3(0.0,0.35,0.0):vec3(1.0,0.0,ly>0.5?0.0:0.75);
    k.y=max(k.y,smoothstep(0.35,0.75,bl)*0.8);k.z*=1.0-smoothstep(0.3,0.6,bl);k.x*=1.0-smoothstep(0.5,0.9,bl);
    return k;}
  /* the clean line's edges (speckle tuning, 2026-11-30: cheaper, so the night's figure mask costs nothing in all): where the depth jumps, and where
     it creases, from one cross of five depth reads (1/depth is flat across any plane, so where it bends two faces meet); it was the depth's jump
     plus the normals' turn, five normals of five reads each */
  float lcEdge(vec2 uv){float d0=lin(uv),dl=lin(uv-vec2(px.x,0.)),dr=lin(uv+vec2(px.x,0.)),dd=lin(uv-vec2(0.,px.y)),du=lin(uv+vec2(0.,px.y));
    float j=max(max(abs(dl-d0),abs(dr-d0)),max(abs(du-d0),abs(dd-d0)))/max(d0,0.5);float i0=1.0/d0,c=max(abs(1.0/dl+1.0/dr-2.0*i0)/px.x,abs(1.0/du+1.0/dd-2.0*i0)/px.y)*d0;
    return max(smoothstep(0.04,0.07,j),smoothstep(0.8,1.6,c));}
  void main(){
    vec2 fc=gl_FragCoord.xy;vec3 cs=texture2D(tS,vUv).rgb,b=texture2D(tB,vUv).rgb;vec3 c=1.0-exp(-(cs+b*bloom*1.25)*1.5);
    vec2 q=vUv-0.5;float vig=1.0-dot(q,q)*0.9,asp=px.y/px.x;float d0=lin(vUv);bool sky=d0>cfar*0.5;float far=1.0-smoothstep(150.0,520.0,d0);
    vec3 P0=vpos(vUv),vd=normalize(camRot*P0),wp=camPos+camRot*P0;float m=mode-120.0;vec3 col=c;float bl=lum(b)*bloom;
    if(m>19.5){ // LIGNE CLAIRE (2026-11-30): one pair, stitched by the clock (lk.x the day). By day the clear look (round 3: no line on the world):
      /* flat colour in three soft steps, a flat blue sky with white clouds. (Round 4, the owner: "woodblock looks horrible, use ligne claire to figure
         out the one for the night": the woodblock went.) By night the clean line's own night, as Hergé drew it: deep flat blues and violets in three
         steps, the lamps' pools and the lit windows flat amber and cream shapes, one thin even line round the forms (navy, not black, fading far off),
         a flat sky graded once, simple stars and the moon. Through the dusk the two cross */
      float dw=lk.x;vec3 LC=vec3(0.0),WB=vec3(0.0);vec3 dk=sky?vec3(0.0):dcl(vUv,1.0);float dkf=dk.x*(1.0-smoothstep(50.0,110.0,d0));/* (the flat painted things: one clean line where their colour turns, out further than the world's: dcl) */float e0=sky||(dw>0.99&&d0>36.0)?0.0:lcEdge(vUv),eg=dw>0.99?0.0:e0*(1.0-smoothstep(40.0,240.0,d0)),egd=e0*(1.0-smoothstep(28.0,36.0,d0));/* (2026-12-01, the owner: by day the black line again, only on what's close in front of Miko; then x2 further: ~28-36 m from the camera) */
      if(dw>0.01){vec3 a=soft(vUv,1.5,1.9);float l=lum(a);vec3 ch=max(mix(vec3(1.0),a/max(l,0.03),1.2),vec3(0.0));float ql=0.14+0.16*smoothstep(0.045,0.095,l)+0.26*smoothstep(0.2,0.3,l)+0.3*smoothstep(0.48,0.62,l);vec3 pc=clamp(ch*ql,0.0,1.0);/* (round 3: the three steps of flat colour meet softly: soft shading, no hard band) */
        if(sky){float h=max(vd.y,0.0);pc=mix(mix(vec3(0.72,0.86,0.96),vec3(1.0,0.76,0.5),lk.y),mix(vec3(0.3,0.55,0.86),vec3(0.5,0.55,0.82),lk.y),smoothstep(0.0,0.45,h));/* (round 3: the golden hour's flat sky, gold at the rim) */vec2 cp=vec2(atan(vd.x,-vd.z)*2.2+uTime*0.004,h*7.0);float cl=fbm(cp)*0.75+fbm(cp*2.3+4.0)*0.25-h*0.5;
          float cw=smoothstep(0.5,0.52,cl),ci=smoothstep(0.47,0.5,cl)*(1.0-cw);pc=mix(pc,vec3(0.99,0.99,0.97),cw);pc=mix(pc,vec3(0.8,0.87,0.95),ci*0.55*smoothstep(0.02,0.08,h));/* (round 3: no ink round the clouds by day, a soft blue-grey underside) */pc=mix(pc,vec3(1.0,0.97,0.86),step(0.8,lum(cs))*0.8);}/* (flat clouds, inked; the sun left as paper) */
        else{pc=mix(pc,mix(vec3(0.72,0.84,0.95),pc,0.65),smoothstep(110.0,650.0,d0)*0.65);}/* (2026-11-30, round 3, the owner: "black borders during the day so i cant really see infront of me": by day no line at all
          on the world, only flat colour, soft shading and the air's blue taking the distance; the 2D figures keep their own thin line (FLATU uInk); the night's
          woodblock keeps its heavy line (eg), and through the dusk the two cross) *//* (by day the line thins and fades with distance and the far town takes the air's blue: the night's full-weight line (eg, kept for the
          woodblock) had come over to the day with the pair's consolidation, and far off, where every step of a facade is an edge, it inked the town solid) */
        LC=pc*(0.985+0.015*vn(fc*0.4));LC=mix(LC,vec3(0.035,0.035,0.05),clamp(max(egd,dkf*0.9),0.0,1.0));}
      if(dw<0.99){vec3 NV=vec3(0.035,0.05,0.13),BL=vec3(0.1,0.16,0.36),VI=vec3(0.25,0.24,0.5),PL=vec3(0.46,0.5,0.72),AMB=vec3(1.0,0.7,0.28),CRM=vec3(1.0,0.93,0.7),INKN=vec3(0.015,0.02,0.06);vec3 pc;
        if(sky){float h=max(vd.y,0.0);pc=mix(vec3(0.2,0.22,0.48),NV*1.3,smoothstep(0.0,0.35,h));/* (the sky flat, graded once: violet at the rim, navy above) */
          vec2 sq=vec2(atan(vd.x,-vd.z)*60.0,h*60.0);vec2 si=floor(sq),sf=fract(sq)-0.5;float sr=h21(si);float star=step(0.93,sr)*(1.0-step(0.17+0.08*fract(sr*13.0),length(sf)))*smoothstep(0.03,0.12,h);/* (simple stars, round and even) */
          pc=mix(pc,CRM,star*0.9);pc=mix(pc,CRM,step(0.55,lum(cs)));}/* (the moon as it is, flat cream) */
        else{vec3 a=soft(vUv,1.5,1.9);float l=lum(a);vec3 ch=max(mix(vec3(1.0),a/max(l,0.02),0.8),vec3(0.0));l=max(l+dk.z*0.08+dk.y*0.1,0.0);/* (a painted mark a step up the night's blues) */
          float q=smoothstep(0.08,0.11,l)+smoothstep(0.26,0.32,l);vec3 base=q<1.0?mix(NV,BL,q):mix(BL,VI,q-1.0);/* (three flat steps of night blue) */
          pc=mix(base,base*ch*vec3(0.95,0.9,1.15),0.4);/* (each thing keeps a little of its own colour, cooled) */
          float mx=max(cs.r,max(cs.g,cs.b)),wh=clamp((a.r-a.b)/max(max(a.r,a.g),1e-3),0.0,1.0),bw=clamp((b.r-b.b)/max(max(b.r,b.g),1e-3),0.0,1.0);
          float wm=max(smoothstep(0.25,0.5,wh)*smoothstep(0.1,0.18,l),smoothstep(0.12,0.3,bl)*smoothstep(0.1,0.4,bw));/* (warm light: a lamp's pool, a lit window, a sign) */
          pc=mix(pc,AMB*mix(0.75,1.0,step(0.3,l)),step(0.5,wm));pc=mix(pc,CRM,step(0.5,wm)*step(0.42,l+bl*0.5));/* (flat amber, the brightest cream: clean shapes) */
          pc=mix(pc,PL*mix(0.6,0.75,dw),smoothstep(90.0,600.0,d0)*0.6*(1.0-step(0.5,wm)));/* (the far town fades into the night air, paler) */
          if(lk.z>0.5&&fig(vUv)>0.5){/* THE FIGURES BY NIGHT (speckle tuning, 2026-11-30: they read oddly, their colours chopped into the town's steps, big orange
               and cream patches where a coat is warm): flat and clean, each keeping its own colours cooled into the night, in two flat tones (their own
               light and their cool shade: the 2D figures are drawn flat and unlit, lookTOD; no stepping, it made blotches of their painted shading), a thin even line round them */
            /* (2026-12-27, the owner: "in nuit claire the people and animals who are outside not white again", with a picture in this look): white with a black line and ink faces, as in
               Nuit claire; a memory (its strength in the mask's green) lets the night through */
            vec4 mF=texture2D(tM,vUv);float ik=mF.r>0.5&&mF.g<0.5?smoothstep(0.3,0.7,mF.b):1.0-smoothstep(0.012,0.03,dot(texture2D(tS,vUv).rgb,vec3(0.333)));float gm=mF.g>0.04&&mF.g<0.45?mix(0.3,0.75,clamp((mF.g-0.06)/0.3,0.0,1.0)):1.0;
            float fe=0.0;for(int i=0;i<4;i++){float an=float(i)*1.5708;fe=max(fe,1.0-fig(vUv+vec2(cos(an),sin(an))*px));}pc=mix(pc,mix(vec3(0.97,0.97,0.95)*(1.0-(mF.r>0.5&&mF.g<0.5?min(mF.b,0.2):0.0)),vec3(0.03),max(ik,fe)),gm);dkf=0.0;eg=0.0;}
          pc=mix(pc,INKN,max(eg,dkf)*0.85);}
        WB=pc;}
      col=mix(WB,LC,dw);}
    else if(m<0.5){ // SUMI-E: ink washed on rice paper: three wet tones that dry with a darker rim, a loaded brush for the contours, mist taking the distance, the artist's red seal
      vec3 PAP=vec3(0.93,0.9,0.83)*(0.96+0.04*fbm(fc*vec2(0.01,0.05))),INK=vec3(0.07,0.07,0.085);PAP*=1.0-smoothstep(0.78,0.84,vn(rot(fc,0.5)*vec2(0.03,0.6)))*0.05;
      vec2 wob=(vec2(vn(fc*0.018),vn(fc*0.018+5.0))-0.5)*px*12.0;float l=pow(lum(soft(vUv+wob,4.0,2.6)),0.55);
      float mist=sky?1.0:1.0-exp(-d0*0.007);mist=max(mist,smoothstep(0.45,0.72,fbm(fc*vec2(0.003,0.016)+vec2(uTime*0.006,0.0)))*smoothstep(12.0,50.0,d0)*0.85);
      float inkA=(1.0-l)*(1.0-mist*0.72);if(sky)inkA=0.16+(1.0-l)*0.6*smoothstep(-0.05,0.55,vd.y);
      float lv=inkA*3.2+(fbm(fc*0.025)-0.5)*0.7,fr=fract(lv);float qv=clamp((floor(lv)+smoothstep(0.42,0.58,fr))/3.2,0.0,1.0),pool=smoothstep(0.36,0.5,fr)*smoothstep(0.64,0.5,fr)*step(0.5,lv);
      col=mix(PAP,INK,clamp(qv*0.92+pool*0.1,0.0,1.0));
      if(!sky){float e=edges(vUv+wob*0.4,1.6),press=smoothstep(0.2,0.7,vn(fc*0.012+3.0)),dry=step(0.3,vn(vec2(fc.x*0.4,fc.y*0.04)+fc.yx*0.05));
        col=mix(col,INK,clamp(e*(0.45+0.55*press),0.0,1.0)*mix(0.5,1.0,dry)*(0.35+0.65*far)*(1.0-mist*0.6));}
      vec2 sp=fc-vec2(1.0/px.x-64.0,58.0);if(abs(sp.x)<16.0&&abs(sp.y)<20.0){float ring=step(12.5,max(abs(sp.x),abs(sp.y)*0.8)),cut=(1.0-ring)*step(0.5,h21(floor((sp+40.0)/vec2(4.0,4.5))))*step(abs(sp.x),11.0)*step(abs(sp.y),15.0);
        col=mix(col,vec3(0.72,0.13,0.1)*(0.85+0.15*vn(fc*0.8)),(1.0-cut)*(1.0-step(0.78,vn(fc*1.3))*0.6)*0.92);}}
    else if(m<1.5){ // ETCHING: a copperplate: engraved lines that run with each face, crossing over again in the shade, bitten deeper in the dark; the plate's mark pressed into the paper
      vec3 PAP=vec3(0.93,0.9,0.82)*(0.97+0.03*vn(fc*0.6)),INK=vec3(0.11,0.09,0.08);float l=pow(lum(soft(vUv,1.5,2.6)),0.6),a=0.0;
      if(sky)l=l>0.72?l:mix(0.62,0.12,smoothstep(0.0,0.5,vd.y));else a=faceAng(camRot*vnrm(vUv));
      vec2 p=fc+vec2(0.0,(vn(fc*0.015)-0.5)*2.5);float ink=max(max(hatch(p,a,4.2,clamp((0.85-l)*1.05,0.0,0.85)),hatch(p,a+1.25,4.6,clamp((0.5-l)*1.6,0.0,0.8))),hatch(p,a-0.7,3.8,clamp((0.25-l)*2.2,0.0,0.7)));
      if(!sky)ink=max(ink,edges(vUv,1.0)*(0.4+0.6*far));col=mix(PAP*0.97,INK,ink*0.92);
      vec2 dm=min(fc,1.0/px-fc);float ed=min(dm.x,dm.y);if(ed<18.0)col=PAP*1.02;col*=1.0-0.14*smoothstep(1.5,0.0,abs(ed-18.0));col+=0.04*smoothstep(1.5,0.0,abs(ed-20.0));}
    else if(m<2.5){ // LINOCUT: cut from lino and printed by hand: black ink with gouge marks running along the forms, a second block in vermilion for the warm lights
      vec3 PAP=vec3(0.92,0.88,0.8)*(0.96+0.04*vn(fc*0.5)),INK=vec3(0.07,0.065,0.08),RED=vec3(0.84,0.24,0.14);
      vec3 a=soft(vUv,3.0,2.6);float l=pow(lum(a),0.65),an=strokeAng(vUv,2.6);vec2 dir=vec2(cos(an),sin(an)),r=vec2(dot(fc,dir),dot(fc,vec2(-dir.y,dir.x)));
      float g=vn(vec2(r.x*0.13,r.y*0.012))*0.75+vn(vec2(r.x*0.3,r.y*0.03))*0.25,carve=smoothstep(0.46,0.54,l+(g-0.5)*0.6);
      if(sky){float sw=fract((fc.y+sin(fc.x*0.006+vn(fc*0.003)*4.0)*30.0)/10.0);carve=max(carve,step(sw,mix(0.32,0.04,smoothstep(0.0,0.55,vd.y)))*step(0.32,vn(vec2(fc.x*0.015,floor(fc.y/10.0)*3.1))));}
      vec3 a2=tone(vUv+vec2(2.0,-2.0)*px,2.6);float warm=smoothstep(0.1,0.3,a2.r-a2.b)*smoothstep(0.3,0.55,lum(a2));
      float inkM=1.0-carve;if(!sky)inkM=max(inkM,smoothstep(0.04,0.1,dedge(vUv,2.0))*(0.4+0.6*far));inkM*=1.0-step(0.86,vn(fc*0.7+11.0))*0.35;
      col=mix(mix(PAP,RED,warm*0.9),INK,inkM);}
    else if(m<3.5){ // CYANOTYPE: a sun print: the town in prussian blue, the lights left paper white, the chemistry brushed on by hand past the edges
      vec3 PAP=vec3(0.94,0.93,0.88)*(0.96+0.04*vn(fc*0.7)),PRU=vec3(0.06,0.2,0.48),DEEP=vec3(0.02,0.06,0.2);
      vec2 bw=(vec2(vn(fc*0.05),vn(fc*0.05+3.0))-0.5)*px*3.0;float l=lum(soft(vUv+bw,1.5,2.0));
      vec3 blue=mix(DEEP,PRU*1.15,fbm(fc*0.008)*0.8+0.2)*(0.92+0.08*vn(fc*1.1));vec3 im=mix(blue,PAP*vec3(0.97,0.99,1.0),smoothstep(0.1,0.85,l));
      if(!sky)im=mix(im,mix(im,PAP,0.45),edges(vUv,1.0)*0.3*far);
      float bx=abs(q.x)*2.0+(vn(vec2(fc.y*0.03,7.0))-0.5)*0.035+(vn(vec2(fc.y*0.4,3.0))-0.5)*0.01,by=abs(q.y)*2.0+(vn(vec2(fc.x*0.012,fc.y*0.06))-0.5)*0.05;
      float inside=(1.0-smoothstep(0.9,0.925,bx))*(1.0-smoothstep(0.86,0.885,by));vec3 outC=mix(PAP,PRU*1.3,smoothstep(0.55,0.8,vn(vec2(fc.x*0.006,fc.y*0.25)))*0.4*(1.0-smoothstep(0.92,1.0,max(bx,by))));
      col=mix(outC,im,inside);}
    else if(m<4.5){ // DAGUERREOTYPE: a silvered mirror plate behind an oval brass mat: soft at the edges, tarnish blooming round the oval, dust and hairline scratches
      vec2 e2=vec2(q.x*asp,q.y);float k=length(vec2(e2.x/(0.44*asp),e2.y/0.46));float rad=smoothstep(0.35,0.95,k)*5.0;vec3 acc=tone(vUv,2.4);
      for(int i=0;i<6;i++){float an=float(i)*1.047;acc+=tone(vUv+vec2(cos(an),sin(an))*rad*px,2.4);}float l=pow(lum(acc/7.0),0.7)*0.9+0.05;
      vec3 sil=mix(vec3(0.05,0.045,0.04),vec3(0.82,0.84,0.86),smoothstep(0.03,0.9,l))+vec3(0.95,0.97,1.0)*smoothstep(0.85,1.0,l)*0.2;
      if(!sky)sil=mix(sil,sil*0.6,edges(vUv,1.0)*0.4*far);
      vec3 irid=0.5+0.5*cos(6.283*(k*2.2+vn(fc*0.01)*0.6+vec3(0.0,0.33,0.67)));sil=mix(sil,sil*0.7+irid*vec3(0.25,0.22,0.3),smoothstep(0.86,1.0,k)*0.5);sil*=vec3(1.0,0.98,0.94);
      sil=mix(sil,vec3(0.9),step(0.9975,h21(floor(fc*0.5)))*0.7);sil+=0.25*step(0.988,vn(rot(fc,0.4)*vec2(0.002,0.9)))*step(0.6,vn(fc*0.01));sil*=1.0-smoothstep(0.55,1.0,k)*0.45;
      if(k>1.0){float ang=atan(e2.y,e2.x);vec3 br=mix(vec3(0.38,0.27,0.11),vec3(0.86,0.68,0.36),clamp(0.5+0.3*sin(ang*2.0+0.6)+(vn(fc*0.04)-0.5)*0.3,0.0,1.0));
        float bead=length(vec2((fract(ang*60.0/6.283)-0.5)*0.9,(k-1.07)*14.0));br*=1.0-0.35*smoothstep(0.012,0.0,abs(k-1.045))-0.3*smoothstep(0.012,0.0,abs(k-1.1));br*=1.0+0.4*smoothstep(0.32,0.2,bead)-0.25*smoothstep(0.42,0.32,bead)*step(0.2,bead);br*=1.0+0.35*smoothstep(1.05,1.0,k)-0.3*smoothstep(1.0,1.012,k)*smoothstep(1.03,1.012,k);col=br*vig;}
      else col=sil;}
    else if(m<5.5){ // IMPASTO: thick oil laid on with a loaded brush: flattened colour, strokes that follow the forms, their ridges catching the light
      vec3 m0=vec3(0.0),m1=m0,m2=m0,m3=m0,s0=m0,s1=m0,s2=m0,s3=m0;
      for(int j=0;j<3;j++)for(int k=0;k<3;k++){vec2 o=vec2(float(j),float(k))*px*2.5;vec3 a=texture2D(tS,vUv-o).rgb,bq=texture2D(tS,vUv+vec2(o.x,-o.y)).rgb,cq=texture2D(tS,vUv+vec2(-o.x,o.y)).rgb,dq=texture2D(tS,vUv+o).rgb;m0+=a;s0+=a*a;m1+=bq;s1+=bq*bq;m2+=cq;s2+=cq*cq;m3+=dq;s3+=dq*dq;}
      m0/=9.0;m1/=9.0;m2/=9.0;m3/=9.0;float v0=dot(s0/9.0-m0*m0,vec3(1.0)),v1=dot(s1/9.0-m1*m1,vec3(1.0)),v2=dot(s2/9.0-m2*m2,vec3(1.0)),v3=dot(s3/9.0-m3*m3,vec3(1.0));vec3 kc=m0;float vm=v0;if(v1<vm){vm=v1;kc=m1;}if(v2<vm){vm=v2;kc=m2;}if(v3<vm){kc=m3;}
      kc=1.0-exp(-(kc+b*bloom)*2.4);float an=strokeAng(vUv,2.4)+1.5708;vec2 dir=vec2(cos(an),sin(an)),r=vec2(dot(fc,dir),dot(fc,vec2(-dir.y,dir.x)));
      vec2 sc=r/vec2(30.0,8.0);float row=floor(sc.y),sx=sc.x+h21(vec2(row,3.0))*7.0;vec2 sid=vec2(floor(sx),row),sf=vec2(fract(sx),fract(sc.y));
      float ht=smoothstep(0.0,0.3,sf.y)*smoothstep(1.0,0.7,sf.y)*smoothstep(0.0,0.12,sf.x)*(0.6+0.4*vn(vec2(sf.x*3.0,sf.y*12.0)+sid))+vn(vec2(r.x*0.05,r.y*0.9))*0.6;
      vec3 nn=normalize(vec3(-dFdx(ht)*2.0,-dFdy(ht)*2.0,1.0));float sh=dot(nn,normalize(vec3(-0.5,0.6,0.65))),spc=pow(max(dot(reflect(normalize(vec3(0.5,-0.6,-0.65)),nn),vec3(0.0,0.0,1.0)),0.0),18.0);
      vec2 sctr=((sid.x+0.5-h21(vec2(row,3.0))*7.0)*30.0*dir+(row+0.5)*8.0*vec2(-dir.y,dir.x))*px;vec3 pc=mix(kc,soft(sctr,2.0,2.4),0.55)*(0.92+0.16*(h21(sid)-0.5));float l=lum(pc);pc=clamp(mix(vec3(l),pc,1.45),0.0,1.0);pc=mix(pc*vec3(0.75,0.85,1.15),pc*vec3(1.12,1.0,0.82),smoothstep(0.15,0.55,l));
      col=(pc*(0.78+0.4*sh)+spc*0.3*(0.3+l))*vig*(0.97+0.03*sin(fc.x*1.7)*sin(fc.y*1.7));}
    else if(m<6.5){ // PASTEL: soft pastel on dark blue paper: the paper is the night, colour laid on in strokes that catch on its tooth, white for the lamps
      vec3 WH=vec3(0.98,0.95,0.86);float tooth=vn(fc*0.85)*0.55+vn(fc*2.2)*0.45;vec3 PAP=vec3(0.15,0.18,0.26)*(0.92+0.16*tooth);
      vec3 a=soft(vUv,2.0,1.7);float l=lum(a);vec3 pig=clamp(mix(vec3(l),a,1.6)*1.3,0.0,1.0);pig=mix(pig,WH,0.18+0.25*smoothstep(0.5,1.0,l));
      vec2 r1=rot(fc,0.85),r2=rot(fc,-0.5);float s1=vn(vec2(r1.x*0.45,r1.y*0.028)),s2=vn(vec2(r2.x*0.5,r2.y*0.03)+9.0);
      float cov=smoothstep(0.0,0.3,l*1.5-0.12-(1.0-tooth)*0.45-s1*0.35),cov2=smoothstep(0.0,0.3,l*1.4-0.55-s2*0.3+tooth*0.25);
      if(sky){cov*=0.6;col=mix(PAP,vec3(0.32,0.42,0.62),(1.0-smoothstep(0.0,0.35,vd.y))*0.55*(0.4+0.6*tooth));}else col=PAP;
      col=mix(col,pig,cov);col=mix(col,mix(pig,WH,0.4),cov2*0.8);if(!sky)col=mix(col,vec3(0.05,0.05,0.09),edges(vUv,1.3)*(0.3+0.4*tooth)*far);
      col+=vec3(1.0,0.85,0.55)*smoothstep(0.1,0.6,bl)*(0.5+0.5*tooth)*0.5;col*=0.94+0.06*vig;}
    else if(m<7.5){ // POSTER: a screen-printed travel poster: three inks (teal, a warm vermilion, navy) laid over cream paper and multiplied where they cross, each a hair off register, flat planes, crisp keylines, grained tints, the paper's tooth through all of it
      vec3 PAP=vec3(0.96,0.91,0.79)*(0.955+0.05*fbm(fc*0.012))*(0.985+0.03*h21(fc)),TEA=vec3(0.16,0.5,0.56),WRM=vec3(0.97,0.43,0.24),NAV=vec3(0.15,0.17,0.36);
      vec3 k0=pInk(vUv);float kw=pInk(vUv+vec2(2.0,-1.5)*px).y;/* (the warm screen printed a little off) */
      float kl=sky?0.0:smoothstep(0.04,0.09,dedge(vUv-vec2(1.0,0.5)*px,1.0))*(0.35+0.65*far);
      float cT=k0.x>0.97?1.0:hdot(fc,0.26,4.6,k0.x),cW=kw>0.97?1.0:hdot(fc+vec2(1.7,0.9),1.31,4.6,kw),cN=max(k0.z>0.97?1.0:hdot(fc+vec2(0.6,2.2),0.79,4.6,k0.z),kl);/* (a tint is a screen of dots, each ink at its own angle) */
      vec3 vo=vec3(vn(fc*0.5),vn(fc*0.5+31.0),vn(fc*0.5+57.0));/* (each ink lies a little unevenly, the paper peeking through in specks) */
      cT*=0.88+0.12*vo.x;cW*=0.9+0.1*vo.y;cN*=0.9+0.1*vo.z;cT*=step(0.004,h21(fc+5.0));cW*=step(0.004,h21(fc+11.0));
      col=PAP*mix(vec3(1.0),TEA,cT)*mix(vec3(1.0),WRM,cW)*mix(vec3(1.0),NAV,cN);}
    else if(m<8.5){ // COMIC: a pop-art panel: primaries, Ben-Day dots for the shading, solid blacks, a fat ink line round everything
      vec3 RED=vec3(0.88,0.13,0.13),YEL=vec3(1.0,0.86,0.12),BLU=vec3(0.1,0.32,0.78),WHT=vec3(0.98,0.97,0.93),BLK=vec3(0.04);
      vec3 a=soft(vUv,2.0,2.8);float l=lum(a),h=hueOf(a),s=satOf(a);vec3 hu=s<0.25?BLU:(h<0.07||h>0.9)?RED:h<0.2?YEL:h<0.5?vec3(0.1,0.6,0.3):BLU;
      vec2 df=fract(rot(fc,0.785)/7.0)-0.5;float dd=length(df);vec3 pc;
      if(sky){pc=mix(vec3(0.05,0.12,0.38),BLU,1.0-smoothstep(0.3,0.36,dd));pc=mix(pc,mix(YEL,WHT,0.5),smoothstep(0.55,0.7,l));}
      else{if(l<0.1)pc=BLK;else if(l<0.5){float rr=mix(0.48,0.2,smoothstep(0.1,0.5,l));pc=mix(s<0.25?WHT:mix(WHT,hu,0.25),hu,1.0-smoothstep(rr-0.06,rr+0.06,dd));}else pc=s<0.25?WHT:hu;
        if(l>0.85)pc=s<0.25?WHT:mix(hu,WHT,0.4);pc=mix(pc,BLK,smoothstep(0.3,0.45,edges(vUv,2.0))*(0.5+0.5*far));}
      col=pc*(0.97+0.03*vn(fc*0.5));}
    else if(m<9.5){ // LIGNE CLAIRE: the clean line: one even black line round every form, flat colour in three steps, flat stars
      vec3 a=soft(vUv,2.5,1.9);float l=lum(a);vec3 ch=max(mix(vec3(1.0),a/max(l,0.03),1.15),vec3(0.0));float ql=l<0.07?0.12:l<0.25?0.26:l<0.55?0.5:0.82;vec3 pc=clamp(ch*ql,0.0,1.0);
      if(sky){pc=mix(vec3(0.17,0.29,0.46),vec3(0.07,0.1,0.24),step(0.16,vd.y));vec2 sp=vec2(atan(vd.x,-vd.z)*40.0,vd.y*40.0),sf=fract(sp)-0.5;pc=mix(pc,vec3(1.0,0.93,0.65),step(0.93,h21(floor(sp)))*(1.0-smoothstep(0.1,0.16,length(sf)))*step(0.05,vd.y));pc=mix(pc,vec3(0.98,0.94,0.8),step(0.8,l));}
      else pc=mix(pc,vec3(0.05,0.05,0.07),max(smoothstep(0.035,0.06,dedge(vUv,1.0)),smoothstep(0.25,0.4,nedge(vUv,1.0)))*(0.4+0.6*far));
      col=pc*(0.98+0.02*vn(fc*0.4));}
    else if(m<10.5){ // NOCTURNE: Whistler on the river: everything dissolved in blue fog, the lamps turned to soft gold, dragged across in long horizontal strokes
      vec2 dr=vec2((vn(vec2(fc.y*0.08,fc.x*0.004))-0.5)*5.0,(vn(fc*0.01)-0.5)*2.0)*px;vec3 a=soft(vUv+dr,3.0,2.0);{float la=lum(a);a=mix(mix(vec3(0.05,0.09,0.13),vec3(0.42,0.52,0.5),smoothstep(0.0,0.6,la)),a,0.4);}
      vec3 gl=vec3(0.0);for(int i=0;i<8;i++){float an=float(i)*0.785;gl+=texture2D(tB,vUv+vec2(cos(an)/asp,sin(an))*0.03).rgb;}float glow=lum(gl/8.0)*bloom*2.5+bl*1.5;
      float fogk=sky?1.0:1.0-exp(-d0*0.03);vec3 FOG=mix(vec3(0.1,0.15,0.22),vec3(0.2,0.26,0.3),vUv.y);vec3 base=mix(a*vec3(0.85,0.95,1.05),FOG,fogk*0.88)+vec3(1.0,0.72,0.35)*glow*0.9*(0.6+0.4*fogk);
      float l=lum(base);base=mix(vec3(l)*vec3(0.75,0.9,1.0),base,0.8);base*=0.9+0.2*(vn(vec2(fc.x*0.008,fc.y*0.18))*0.6+vn(vec2(fc.x*0.02,fc.y*0.5))*0.4);
      col=shoulder(base*(0.96+0.04*sin(fc.x*1.9)*sin(fc.y*1.9)))*vig;}
    else if(m<11.5){ // MOSAIC: Byzantine tesserae: stone and glass set in rows, a dark course round each form, a lapis heaven of gold stars; gold glints as you move
      float S=fig(vUv)>0.5?5.0:9.0,row=floor(fc.y/S),ox=h21(vec2(row,1.7))*S;vec2 cid=vec2(floor((fc.x+ox)/S),row),f=vec2(fract((fc.x+ox)/S),fract(fc.y/S)),ctr=vec2((cid.x+0.5)*S-ox,(row+0.5)*S)*px;
      vec2 jr=vec2(h21(cid+3.1),h21(cid+5.7))*0.09+0.04;float aa=1.0/S,tile=smoothstep(jr.x,jr.x+aa,f.x)*smoothstep(1.0-jr.y*0.8,1.0-jr.y*0.8-aa,f.x)*smoothstep(jr.y,jr.y+aa,f.y)*smoothstep(1.0-jr.x*0.8,1.0-jr.x*0.8-aa,f.y);
      vec3 PAL[11];PAL[0]=vec3(0.06,0.1,0.32);PAL[1]=vec3(0.14,0.26,0.6);PAL[2]=vec3(0.1,0.45,0.5);PAL[3]=vec3(0.15,0.35,0.22);PAL[4]=vec3(0.62,0.25,0.15);PAL[5]=vec3(0.75,0.55,0.25);PAL[6]=vec3(0.88,0.84,0.74);PAL[7]=vec3(0.45,0.45,0.48);PAL[8]=vec3(0.05,0.05,0.07);PAL[9]=vec3(0.6,0.1,0.1);PAL[10]=vec3(0.98,0.78,0.32);
      vec3 t=tone(ctr,2.4);float l=lum(t);bool sk=lin(ctr)>cfar*0.5;vec3 tc;bool gold=false;
      if(sk){tc=mix(PAL[0],PAL[1],h21(cid)*0.6);if(h21(cid+9.0)>0.985||l>0.7){tc=PAL[10];gold=true;}}
      else{vec3 t2=clamp(mix(vec3(l),t,1.35)*1.1,0.0,1.0);float best=9.0;int bi=0;for(int k=0;k<11;k++){vec3 d=t2-PAL[k];float dd=dot(d,d);if(dd<best){best=dd;bi=k;}}
        tc=PAL[0];for(int k=0;k<11;k++)if(k==bi)tc=PAL[k];gold=bi==10||(bi==5&&l>0.5);if(gold)tc=PAL[10];if(dedge(ctr,S*0.6)>0.14)tc=PAL[8];}
      vec3 tn=normalize(vec3(h21(cid+1.0)-0.5,h21(cid+2.0)-0.5,2.5));float lit=0.85+0.25*dot(tn,normalize(vec3(-0.3,0.5,0.8)));
      if(gold)tc*=0.75+0.9*pow(max(0.0,sin(dot(camPos.xz,vec2(0.37,0.29))*0.8+h21(cid)*6.28+uTime*0.3)),8.0);
      col=mix(vec3(0.16,0.14,0.12)*(0.8+0.3*vn(fc*0.5)),tc*lit*(0.94+0.08*vn(fc*0.6+cid)),tile)*vig;}
    else if(m<12.5){ // STIPPLE: pen and ink, nothing but dots: denser in the dark, sparse in the light, the contours set down in a tight run of them
      vec3 PAP=vec3(0.95,0.93,0.88)*(0.97+0.03*vn(fc*0.4)),INK=vec3(0.09,0.08,0.1);float ev=sky?0.0:edges(vUv,1.0)*0.85*(0.4+0.6*far),cov=0.0;
      for(int L=0;L<2;L++){float S=3.6+float(L)*0.9;vec2 o=vec2(float(L)*1.3,float(L)*2.1),ci=floor((fc+o)/S),j=vec2(h21(ci+float(L)*5.3),h21(ci+float(L)*8.1+2.0))-0.5,ctr=(ci+0.5+j*0.6)*S-o;
        float dk=smoothstep(0.12,0.92,1.0-pow(lumT(ctr*px,2.4),0.7));if(sky)dk*=0.85;dk=max(dk,ev);float on=step(h21(ci*1.7+float(L)*3.3),dk),rr=S*(0.2+0.17*dk+0.07*h21(ci+9.0));cov=max(cov,on*(1.0-smoothstep(rr-0.6,rr+0.6,length(fc-ctr))));}
      col=mix(PAP,INK,cov);}
    else if(m<13.5){ // CROSS-STITCH: the town sewn on black Aida cloth: a cross of twisted thread for every square that holds any light, the bare weave for the dark
      float S=9.0;vec2 ci=floor(fc/S),f=fract(fc/S);vec3 t=soft((ci+0.5)*S*px,3.0,2.6);float l=lum(t);
      vec2 hd=min(f,1.0-f);col=vec3(0.07,0.07,0.09)*(0.92+0.16*(0.5+0.5*sin(fc.x*1.396)*sin(fc.y*1.396)))*(1.0-(1.0-smoothstep(0.08,0.18,length(hd)))*0.7);
      if(l>0.07){vec3 TH[12];TH[0]=vec3(0.12,0.16,0.4);TH[1]=vec3(0.25,0.42,0.75);TH[2]=vec3(0.55,0.75,0.9);TH[3]=vec3(0.15,0.5,0.5);TH[4]=vec3(0.25,0.55,0.25);TH[5]=vec3(0.85,0.65,0.25);TH[6]=vec3(0.95,0.5,0.15);TH[7]=vec3(0.8,0.15,0.2);TH[8]=vec3(0.95,0.6,0.7);TH[9]=vec3(0.95,0.92,0.82);TH[10]=vec3(0.55,0.55,0.6);TH[11]=vec3(0.3,0.3,0.35);
        vec3 t2=clamp(mix(vec3(l),t,1.3)*1.1,0.0,1.0);float best=9.0;vec3 th=TH[0];for(int k=0;k<12;k++){vec3 d=t2-TH[k];float dd=dot(d,d);if(dd<best){best=dd;th=TH[k];}}float w=0.19,aa=1.0/S,d1=abs(f.x-f.y)*0.7071,d2=abs(f.x+f.y-1.0)*0.7071;
        float sa=1.0-smoothstep(w,w+aa,d1),sb=1.0-smoothstep(w,w+aa,d2);float tw1=0.88+0.12*sin((f.x+f.y)*9.0+1.0),tw2=0.88+0.12*sin((f.x-f.y)*9.0);
        col=mix(col,th*tw1*0.82,sa);col=mix(col,col*0.55,(1.0-smoothstep(w,w*2.2,d2))*sa*(1.0-sb));col=mix(col,th*tw2,sb);}
      col*=0.95+0.05*vig;}
    else if(m<14.5){ // CHALKBOARD: the town drawn in chalk on an old slate: broken lines, scribbled light, coloured sticks for the lamps, the last lesson half wiped off
      float gr=vn(fc*0.9)*0.5+vn(fc*2.4)*0.5,sm=fbm(rot(fc,0.25)*vec2(0.003,0.012))*0.7+fbm(fc*0.006+4.0)*0.3;vec3 brd=vec3(0.1,0.15,0.13)*(0.85+0.3*sm)+vec3(0.06,0.07,0.065)*smoothstep(0.55,0.8,sm)*0.6;
      vec3 a=soft(vUv,1.5,2.0);float l=lum(a),s=satOf(a),h=hueOf(a);vec3 ch=vec3(0.92,0.93,0.9);if(s>0.35&&l>0.3)ch=(h<0.07||h>0.9)?vec3(1.0,0.6,0.62):h<0.2?vec3(1.0,0.9,0.5):h<0.5?vec3(0.62,0.95,0.6):vec3(0.6,0.8,1.0);
      vec2 cw=fc+vec2((vn(fc*0.015)-0.5)*10.0,(vn(fc*0.02+5.0)-0.5)*8.0);float chalk=max(hatch(cw,0.75,6.0,clamp((l-0.38)*1.0,0.0,0.55))*smoothstep(0.35,0.55,vn(rot(cw,0.75)*vec2(0.025,0.18))),hatch(cw,-0.6,6.5,clamp((l-0.62)*1.3,0.0,0.5))*smoothstep(0.35,0.55,vn(rot(cw,-0.6)*vec2(0.025,0.18)+7.0)))*smoothstep(0.25,0.6,gr+0.2);
      if(!sky){float e=edges(vUv,1.4);chalk=max(chalk,smoothstep(0.2,0.6,e)*smoothstep(0.2,0.55,gr+0.15*e)*(0.35+0.65*far));}
      else{vec2 sp=vec2(atan(vd.x,-vd.z),vd.y)*30.0,sf=fract(sp)-0.5;float fw=fwidth(sp.x)*1.5;chalk=max(chalk,step(0.965,h21(floor(sp)))*step(0.06,vd.y)*max((1.0-smoothstep(0.0,fw,abs(sf.x)))*step(abs(sf.y),0.22),(1.0-smoothstep(0.0,fw,abs(sf.y)))*step(abs(sf.x),0.22))*smoothstep(0.15,0.5,gr));}
      chalk=max(chalk,smoothstep(0.75,0.95,l)*smoothstep(0.15,0.5,gr));col=(mix(brd,ch,chalk*0.9)+ch*smoothstep(0.15,0.7,bl)*0.25*gr)*(0.95+0.05*vig);}
    else if(m<15.5){ // SCRATCHBOARD: white scraped out of black ink with a blade: lines that run with each face, cut wider where the light is, crossed in the brightest
      vec3 BK=vec3(0.03,0.03,0.035),WH=vec3(0.95,0.93,0.86);float l=lum(soft(vUv,1.0,2.0)),a=0.0;if(sky)l*=0.6;else a=faceAng(camRot*vnrm(vUv))+0.3;
      vec2 p=fc+vec2(0.0,sin(fc.x*0.02+fc.y*0.01)*2.0);float sc=max(hatch(p,a,4.5,clamp(l*1.1-0.12,0.0,0.9)),hatch(p,a+1.4,5.0,clamp((l-0.6)*1.6,0.0,0.8)));
      if(sky)sc=max(sc,hatch(fc,0.0,5.0,smoothstep(0.3,0.0,vd.y)*0.3));else sc=max(sc,smoothstep(0.45,0.8,edges(vUv,1.0))*0.55*far);
      col=mix(BK,WH,sc)*(0.96+0.04*vig);}
    else if(m<16.5){ // POLAROID: an instant print in its white frame: lifted cyan blacks, creamy warm lights, soft and vignetted, the developer's uneven edge
      vec2 R=1.0/px;float B=R.y*0.04,BB=R.y*0.15;vec2 lo=vec2(B,BB),hi=R-vec2(B,B);
      if(fc.x<lo.x||fc.y<lo.y||fc.x>hi.x||fc.y>hi.y){col=vec3(0.94,0.93,0.9)*(0.97+0.03*vn(fc*0.3));col*=1.0-0.1*smoothstep(5.0,0.0,min(min(abs(fc.x-lo.x),abs(fc.x-hi.x)),min(abs(fc.y-lo.y),abs(fc.y-hi.y))));}
      else{float sk2=(hi.x-lo.x)/R.x;vec2 uv=0.5+(fc-(lo+hi)*0.5)/(R*sk2);vec3 a=(tone(uv,2.2)*2.0+tone(uv+px*vec2(1.5,0.0),2.2)+tone(uv-px*vec2(1.5,0.0),2.2))*0.25;float l=lum(a);vec3 g=vec3(0.08,0.12,0.15)+mix(vec3(l),a,0.75)*vec3(0.86,0.95,0.84);
        g=mix(g,g*vec3(1.08,1.0,0.86)+vec3(0.04,0.02,0.0),smoothstep(0.4,0.9,l));g=pow(g,vec3(0.9));vec2 pq=(fc-lo)/(hi-lo)-0.5;g*=1.0-dot(pq,pq)*0.9;
        vec2 u3=(fc-lo)/(hi-lo);float dev=smoothstep(0.0,0.06,u3.y+(vn(vec2(u3.x*14.0,1.0))-0.5)*0.05)*smoothstep(0.0,0.03,u3.x+(vn(vec2(u3.y*11.0,4.0))-0.5)*0.03);col=mix(g*vec3(1.1,1.05,0.9)+0.06,g,dev);}}
    else if(m<17.5){ // PENCIL: a sketchbook of graph paper: graphite hatching, a second searching line beside the first, a yellow pencil for the lamps
      vec3 GRD=vec3(0.55,0.72,0.88),GR=vec3(0.22,0.23,0.26);col=vec3(0.97,0.97,0.95)*(0.98+0.02*vn(fc*0.5));col=mix(col,GRD,(lineL(fc.x/18.0)+lineL(fc.y/18.0))*0.3);col=mix(col,GRD*0.9,max(lineL(fc.x/90.0),lineL(fc.y/90.0))*0.4);
      float l=pow(lum(soft(vUv,1.0,2.6)),0.6),tooth=vn(fc*1.2)*0.6+vn(fc*3.1)*0.4;vec2 p=fc+vec2((vn(fc*0.03)-0.5)*3.0,0.0);
      float gph=max(max(hatch(p,0.8,3.5,clamp((0.8-l)*0.9,0.0,0.75)),hatch(p,-0.75,3.8,clamp((0.45-l)*1.4,0.0,0.7))*0.9),hatch(p,0.05,3.2,clamp((0.2-l)*2.0,0.0,0.7)))*(0.55+0.45*tooth);
      if(sky)gph=max(hatch(p,0.8,3.5,mix(0.25,0.6,smoothstep(0.0,0.5,vd.y))*step(l,0.7)),hatch(p,-0.75,3.8,0.35*smoothstep(0.2,0.6,vd.y)*step(l,0.7)))*(0.55+0.45*tooth);else{float e=edges(vUv,1.0),e2=smoothstep(0.04,0.1,max(dedge(vUv+vec2(6.0,2.0)*px,1.0),dedge(vUv-vec2(5.0,3.0)*px,1.0)));gph=max(max(gph,e*(0.7+0.3*tooth)*(0.35+0.65*far)),e2*0.3*tooth*far);}
      col=mix(col,GR,gph*0.85);col=mix(col,vec3(1.0,0.82,0.3),smoothstep(0.15,0.6,bl)*0.45*(0.5+0.5*tooth));col*=0.96+0.04*vig;}
    else if(m<18.5){ // RED CHALK: trois crayons on buff paper: sanguine for the forms, black chalk in the deepest shade, white chalk for the light
      vec3 SAN=vec3(0.66,0.24,0.13),BLK=vec3(0.13,0.09,0.08),WHT=vec3(0.98,0.95,0.88);float tooth=vn(fc*0.8)*0.6+vn(fc*2.2)*0.4;vec3 PAP=vec3(0.86,0.77,0.63)*(0.93+0.1*tooth)*(1.0-lineL(fc.y/6.0)*0.025);
      float l=clamp(pow(lumT(vUv,2.0),0.85)*1.1,0.0,1.0),an=strokeAng(vUv,2.0);vec2 dir=vec2(cos(an),sin(an)),r=vec2(dot(fc,dir),dot(fc,vec2(-dir.y,dir.x)));float strk=vn(vec2(r.x*0.8,r.y*0.05))*0.7+vn(vec2(r.x*2.0,r.y*0.12))*0.3;
      col=mix(PAP,SAN,smoothstep(strk*0.6,strk*0.6+0.3,(1.0-l)*1.1)*(0.55+0.45*tooth)*0.85);col=mix(col,BLK,smoothstep(0.5,0.75,(1.0-l)-strk*0.25)*(0.5+0.5*tooth)*0.8);
      if(!sky)col=mix(col,mix(SAN,BLK,0.55),smoothstep(0.035,0.1,dedge(vUv,1.2))*(0.5+0.5*tooth)*(0.4+0.6*far));
      col=mix(col,WHT,clamp(smoothstep(0.78,0.97,l)+bl*0.7,0.0,1.0)*(0.5+0.5*tooth))*(0.93+0.07*vig);}
    else{ // GOLD LEAF: Klimt's golden phase: the lit walls laid in leaf, sheet by sheet, the shade in black lacquer, both patterned with spirals, eyes and blocks; Miko painted as she is
      vec3 GOLD=vec3(0.86,0.64,0.26),BLK=vec3(0.05,0.04,0.035);float l=pow(lumT(vUv,2.4),0.65);
      if(fig(vUv)>0.5)col=clamp((1.0-exp(-(cs+b*bloom)*3.5))*vec3(1.05,0.98,0.9)+0.03,0.0,1.0);
      else if(sky){vec2 sp=vec2(atan(vd.x,-vd.z)*9.0,vd.y*9.0),g=fract(sp)-0.5;float rr=length(g),line=smoothstep(0.12,0.05,abs(fract(rr*7.0-atan(g.y,g.x)/6.283)-0.5))*step(rr,0.45)*step(0.5,h21(floor(sp)));
        col=mix(vec3(0.07,0.055,0.045),GOLD*0.6,line*0.55)+GOLD*step(0.996,h21(floor(fc/2.0)))*0.8;col=mix(col,GOLD*1.15,smoothstep(0.6,0.85,l));}
      else{vec3 wn=camRot*vnrm(vUv);vec2 u2=wn.y>0.7?wp.xz:vec2(abs(wn.x)>abs(wn.z)?wp.z:wp.x,wp.y),ci=floor(u2/1.2),g=fract(u2/1.2)-0.5;float mk=h21(ci+7.7),det=1.0-smoothstep(0.12,0.4,fwidth(u2.x/1.2)+fwidth(u2.y/1.2)),rr=length(g),mo=0.0;
        if(mk<0.35)mo=smoothstep(0.1,0.04,abs(fract(rr*6.0-atan(g.y,g.x)/6.283)-0.5))*step(rr,0.42);
        else if(mk<0.6){vec2 rq=abs(g);mo=step(max(rq.x/0.4,rq.y/0.3),1.0)*(1.0-step(max(rq.x/0.3,rq.y/0.2),1.0))+step(max(rq.x/0.15,rq.y/0.1),1.0);}
        else if(mk<0.8)mo=smoothstep(0.03,0.0,abs(rr-0.33))+smoothstep(0.03,0.0,abs(rr-0.2))+step(rr,0.08);
        mo=clamp(mo,0.0,1.0)*det;vec2 sid=floor(u2/0.45);float glint=pow(max(0.0,dot(normalize(vec3(h21(sid)-0.5,0.6,h21(sid+1.0)-0.5)),reflect(vd,wn))),12.0)*det;
        vec3 leaf=GOLD*(0.75+0.3*h21(sid+3.3))+vec3(1.0,0.9,0.6)*glint*0.6;vec3 dk=mix(BLK,GOLD*0.8,mo*0.9),lt=mix(leaf*(0.6+0.6*l),mk>0.35&&mk<0.6?mix(BLK,vec3(0.95,0.93,0.86),step(0.5,h21(ci+1.1))):vec3(0.27,0.18,0.06),mo*0.85);
        col=mix(dk,lt,smoothstep(0.18,0.45,l));col=mix(col,GOLD*0.55*(0.4+l),(1.0-det)*0.8);col=mix(col,BLK,smoothstep(0.035,0.09,dedge(vUv,1.0))*0.7*far)+GOLD*bl*0.6;}
      col*=vig;}
    col=accSw(col);col=todG(col);col=sgKeep(col,vUv,vig);col+=flash;col*=1.0-fade;
    if(grain>0.0){vec2 gc=floor(fc*0.75);float gn=fract(sin(dot(gc+fract(uTime*23.17)*vec2(91.7,47.3),vec2(12.9898,78.233)))*43758.5453)-0.5;col+=gn*grain*(0.07+0.1*(1.0-lum(col)));}
    gl_FragColor=vec4(col,1.0);
  }`});
/* OG: the very first glasses, the art filters of the first weeks, exactly as they were on 2026-10-09 before the worlds came (duotones, the painted night,
   zine, pixel noir, crayon, classic). A compositor of their own (modes 200+), with compMat's uniforms and helpers, compiled only when the OG folder opens */
export const ogMat=new THREE.ShaderMaterial({uniforms:compMat.uniforms,vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:compMat.fragmentShader.slice(0,compMat.fragmentShader.indexOf('void main(){'))+`
  void main(){
    float m=mode-200.0;
    vec3 c=texture2D(tS,vUv).rgb; vec3 b=texture2D(tB,vUv).rgb;
    c+=b*bloom*1.25; c=1.0-exp(-c*1.5);
    vec2 q=vUv-0.5; float vig=1.0-dot(q,q)*0.9;
    vec3 col;
    if(m>10.5){ // coloured crayon on white paper: waxy strokes whose direction changes patch by patch, denser in the shadows,
      // the paper's tooth showing through, darker crayon outlines, lights as yellow crayon halos
      vec2 fc=gl_FragCoord.xy;vec3 cf=1.0-exp(-c*1.9);float l=dot(cf,vec3(0.299,0.587,0.114));float mx=max(cf.r,max(cf.g,cf.b)),mn=min(cf.r,min(cf.g,cf.b));float sat=(mx-mn)/max(mx,1e-3);
      float hue=0.0;if(mx>mn){if(mx==cf.r)hue=mod((cf.g-cf.b)/(mx-mn),6.0);else if(mx==cf.g)hue=(cf.b-cf.r)/(mx-mn)+2.0;else hue=(cf.r-cf.g)/(mx-mn)+4.0;hue/=6.0;}
      l=clamp(pow(l,0.55)*1.25,0.0,1.0);/* night scenes are dark: lift so the page stays mostly paper */
      vec3 cray=sat<0.3||mx<0.06?vec3(0.42,0.42,0.45):hue<0.04||hue>0.94?vec3(0.9,0.2,0.22):hue<0.1?vec3(0.95,0.5,0.15):hue<0.18?vec3(0.98,0.8,0.18):hue<0.42?vec3(0.25,0.68,0.3):hue<0.55?vec3(0.15,0.65,0.78):hue<0.72?vec3(0.25,0.4,0.85):hue<0.85?vec3(0.58,0.3,0.78):vec3(0.95,0.42,0.68);
      float dark=clamp((0.92-l)*1.15,0.0,1.0);float d00=lin(vUv);if(d00>cfar*0.6)dark=0.0;/* sky = blank paper */
      float ang=(0.15+0.5*h21(floor(fc/70.0)))*3.1416;vec2 dir=vec2(cos(ang),sin(ang));float jit=vn(fc*vec2(0.05,0.3))*0.35;
      float h1=fract(dot(fc,dir)/4.5+jit);float h2=fract(dot(fc,vec2(-dir.y,dir.x))/4.5+jit);
      float tooth=vn(fc*0.9);float wob=vn(vec2(dot(fc,vec2(-dir.y,dir.x))*0.06,dot(fc,dir)*0.6));
      float cover=step(h1,dark*0.85)*(0.55+0.45*wob)+step(h2,(dark-0.5)*1.4)*0.7*(0.55+0.45*wob);cover=clamp(cover*(0.6+0.5*tooth),0.0,1.0);
      cover=max(cover,dark*0.12);/* light waxy wash under the hatching */
      vec3 paper=vec3(0.985,0.975,0.95)*(0.975+0.025*vn(fc*0.2));col=mix(paper,cray*mix(1.05,0.75,dark),cover);
      float d0=lin(vUv);float dmax=0.0;for(int i=0;i<6;i++){float a2=float(i)*1.047;float di=lin(vUv+vec2(cos(a2),sin(a2))*px*1.3);dmax=max(dmax,abs(di-d0)/max(d0,0.5));}
      float ol=smoothstep(0.04,0.12,dmax)*(1.0-smoothstep(150.0,450.0,d0))*(0.5+0.5*vn(fc*0.6));col=mix(col,cray*0.5,clamp(ol,0.0,0.8));
      col=mix(col,vec3(1.0,0.84,0.3),clamp(dot(texture2D(tB,vUv).rgb,vec3(0.33))*bloom*0.9,0.0,0.65));
    }
    else if(m>9.5){ // pixel noir: chunky pixels snapped to a tight palette (charcoal → maroon-brown → beige → bone), no dithering
      vec3 cf=1.0-exp(-c*1.8);float l=dot(cf,vec3(0.299,0.587,0.114));l=pow(clamp(l*1.2,0.0,1.0),1.05);
      float mx=max(cf.r,max(cf.g,cf.b)),mn=min(cf.r,min(cf.g,cf.b));float sat=(mx-mn)/max(mx,1e-3);float red=step(0.0,cf.r-cf.g*1.3)*smoothstep(0.35,0.65,sat)*step(0.12,mx);
      vec3 P0=vec3(0.06,0.06,0.065),P1=vec3(0.12,0.105,0.1),P2=vec3(0.19,0.15,0.14),P3=vec3(0.29,0.2,0.19),P4=vec3(0.4,0.27,0.24),P5=vec3(0.56,0.43,0.36),P6=vec3(0.74,0.65,0.54),P7=vec3(0.86,0.84,0.77);
      float t=l*7.0;vec3 pal=t<0.6?P0:t<1.4?P1:t<2.2?P2:t<3.0?P3:t<3.9?P4:t<4.9?P5:t<5.9?P6:P7;
      // a hint of the scene's own hue survives in the cool darks (teal-black) and the warm lights stay warm
      pal=mix(pal,pal*vec3(0.85,1.0,1.05),step(cf.b,cf.r)<0.5?0.25*(1.0-l):0.0);
      col=mix(pal,mix(vec3(0.55,0.16,0.12),vec3(0.95,0.42,0.32),step(0.55,l)),red);
      if(l>0.9)col=vec3(0.97,0.96,0.92);// point lights read as bright pixel dots
    }
    else if(m>7.5){ // zine illustration: thick ink lines, flat palette fills (violet / pink / mint / mustard / lilac grey),
      // off-register colour, sparse hatching in the shadows, pink glows, paper grain
      vec2 fc=gl_FragCoord.xy;vec2 mis=px*vec2(1.6,-1.2);
      vec3 cf=texture2D(tS,vUv+mis).rgb+texture2D(tB,vUv+mis).rgb*bloom*1.2;cf=1.0-exp(-cf*1.9);
      float l=dot(cf,vec3(0.299,0.587,0.114));float mx=max(cf.r,max(cf.g,cf.b)),mn=min(cf.r,min(cf.g,cf.b));float sat=(mx-mn)/max(mx,1e-3);
      float hue=0.0;if(mx>mn){if(mx==cf.r)hue=mod((cf.g-cf.b)/(mx-mn),6.0);else if(mx==cf.g)hue=(cf.b-cf.r)/(mx-mn)+2.0;else hue=(cf.r-cf.g)/(mx-mn)+4.0;hue/=6.0;}
      float band=floor(clamp(l*2.6,0.0,0.999)*4.0)/3.0;// four flat value steps
      vec3 pc;if(sat<0.22||mx<0.06)pc=mix(vec3(0.3,0.25,0.55),vec3(0.74,0.72,0.8),band);
      else{vec3 hc=hue<0.05||hue>0.92?vec3(0.95,0.38,0.52):hue<0.17?vec3(0.96,0.74,0.28):hue<0.45?vec3(0.33,0.83,0.63):hue<0.58?vec3(0.32,0.76,0.86):hue<0.78?vec3(0.5,0.42,0.9):vec3(0.86,0.4,0.82);
        pc=mix(vec3(0.3,0.25,0.55),hc,0.45+0.55*band);}
      // ink: depth silhouettes (weighted by nearness) + colour edges
      float d0=lin(vUv);float dmax=0.0,cE=0.0;for(int i=0;i<8;i++){float a2=float(i)*0.785;vec2 dv=vec2(cos(a2),sin(a2))*px*1.4;float di=lin(vUv+dv);dmax=max(dmax,abs(di-d0)/max(d0,0.5));
        vec3 ci=1.0-exp(-texture2D(tS,vUv+dv).rgb*1.9);cE=max(cE,length(ci-(1.0-exp(-texture2D(tS,vUv).rgb*1.9))));}
      float ink=smoothstep(0.025,0.08,dmax)*(1.0-smoothstep(120.0,400.0,d0))+smoothstep(0.16,0.3,cE)*0.85;
      // sparse hatching in the darkest value
      float hz=abs(fract((fc.x+fc.y)/5.5+vn(fc*0.03)*0.4)-0.5)*2.0;ink=max(ink,smoothstep(0.82,0.95,hz)*step(band,0.01)*0.75);
      vec3 inkc=vec3(0.08,0.06,0.12);col=mix(pc,inkc,clamp(ink,0.0,1.0));
      col+=vec3(0.9,0.25,0.65)*dot(texture2D(tB,vUv).rgb,vec3(0.33))*bloom*0.9;// magenta glow round the lights
      col*=0.94+0.07*vn(fc*0.5)+0.04*(h21(floor(fc*0.5))-0.5);// paper grain
      col=mix(col,col*vec3(0.85,0.8,1.05),0.25*smoothstep(0.35,0.85,length(q)));
    }
    else if(m<0.5){ col=grade(c)*vig; float d=b4(gl_FragCoord.xy)-0.5; col=floor(clamp(col,0.0,1.0)*lev+0.5+d*dith)/lev; }
    else if(m<1.5||(m>4.5&&m<5.5)){ // painted: ink outlines, flat bands of light, paper grain (m 5 adds the Nuit claire grain)
      float d0=lin(vUv);float dl=lin(vUv-vec2(px.x,0.)),dr=lin(vUv+vec2(px.x,0.)),du=lin(vUv+vec2(0.,px.y)),dd=lin(vUv-vec2(0.,px.y));
      float jump=max(max(abs(dl-d0),abs(dr-d0)),max(abs(du-d0),abs(dd-d0)))/max(d0,0.5);float ink=smoothstep(0.035,0.12,jump)*(1.0-smoothstep(60.0,260.0,d0));
      float L0=max(dot(c,vec3(0.299,0.587,0.114)),1e-4);float Lq=(floor(L0*7.0)+smoothstep(0.35,0.65,fract(L0*7.0)))/7.0;c*=mix(1.0,Lq/L0,0.55);
      col=grade(mix(c,vec3(0.06,0.055,0.075),ink*0.78))*vig;
      vec2 fc=gl_FragCoord.xy;col*=0.94+0.05*vn(fc*0.35)+0.03*vn(fc*1.7+13.0)-0.025*smoothstep(0.7,1.0,vn(vec2(fc.x*0.08,fc.y*1.1)));
      if(m>4.5){float l=dot(c,vec3(0.299,0.587,0.114));l=smoothstep(0.025,0.36,l);l=l*l*(3.0-2.0*l)*vig;float n=h21(floor(gl_FragCoord.xy))*0.8+h21(floor(gl_FragCoord.xy*0.5))*0.2;
        vec3 duo=mix(cDark,cLight,step(n,l));col=mix(col,col*mix(cDark,cLight,0.5)*1.6,0.12);col=mix(col,duo,dmix);}}
    else { // duotone dither, blended with the real colours by dmix
      float l=dot(c,vec3(0.299,0.587,0.114));l=smoothstep(0.025,0.36,l);l=l*l*(3.0-2.0*l);l*=vig;
      float n=h21(floor(gl_FragCoord.xy))*0.8+h21(floor(gl_FragCoord.xy*0.5))*0.2;
      vec3 duo=mix(cDark,cLight,step(n,l));
      vec3 real=grade(c)*vig;real=mix(real,real*mix(cDark,cLight,0.5)*1.6,0.25*(1.0-dmix));// soft styles keep the scene's colours, lightly tinted
      col=mix(real,duo,dmix);
}
    /* vivid light keeps its own colour through the paint (aurora, neon, fireworks, the wheel) */
    if(m>0.5&&m<2.5||(m>4.5&&m<5.5)){float mx=max(c.r,max(c.g,c.b)),sat=(mx-min(c.r,min(c.g,c.b)))/max(mx,1e-3);col=mix(col,c*vig*1.15,smoothstep(0.45,0.8,sat)*smoothstep(0.04,0.2,mx)*0.75);}
    if(figA>0.01){float f0=fig(vUv);float e=max(max(fig(vUv+vec2(px.x,0.)),fig(vUv-vec2(px.x,0.))),max(fig(vUv+vec2(0.,px.y)),fig(vUv-vec2(0.,px.y))));
      float inner=min(min(fig(vUv+vec2(px.x,0.)),fig(vUv-vec2(px.x,0.))),min(fig(vUv+vec2(0.,px.y)),fig(vUv-vec2(0.,px.y))));float edge=max(e-f0,0.0)+f0*(1.0-inner);
      vec3 own=grade(c);float shade=smoothstep(0.0,0.5,dot(c,vec3(0.33)));vec3 white=vec3(0.97,0.97,0.95)*mix(0.84,1.0,shade);
      col=mix(col,mix(own*1.15,white,figA),f0);col=mix(col,vec3(0.05),min(edge,1.0)*min(1.0,figA*1.6));}
    col=todG(col);col+=flash; col*=1.0-fade;
    if(grain>0.0){vec2 gc=floor(gl_FragCoord.xy*0.75);float gn=fract(sin(dot(gc+fract(uTime*23.17)*vec2(91.7,47.3),vec2(12.9898,78.233)))*43758.5453)-0.5;float lu=dot(col,vec3(0.299,0.587,0.114));col+=gn*grain*(0.07+0.1*(1.0-lu));col*=1.0-grain*0.06*dot(vUv-0.5,vUv-0.5)*4.0;}/* film grain */
    gl_FragColor=vec4(col,1.0);
  }`});
/* THE NEW TAB's compositor (looks10.js, modes 300 and up): made and compiled only when the tab opens (warmTen) or one of its looks is put on */
export const TENM={m:null,make(fs=TEN_FS){const src=labMat.fragmentShader;return TENM.m=new THREE.ShaderMaterial({uniforms:Object.assign({},compMat.uniforms,TENU),vertexShader:VQ,depthTest:false,depthWrite:false,fragmentShader:src.slice(0,src.indexOf('void main(){'))+fs});}};
let tenWarm=false;export function warmTen(){if(tenWarm)return;tenWarm=true;try{const pm=postQuad.material;postQuad.material=TENM.m||TENM.make();if(renderer.compileAsync)renderer.compileAsync(postScene,postCam).catch(()=>{});else renderer.compile(postScene,postCam);postQuad.material=pm;}catch(e){console.warn('[new looks] warm',e);}}
/* compile them off the main thread's critical path, before anyone picks a Lab look (the first pick would otherwise hitch) */
let labWarm=false;export function warmLab(){if(labWarm)return;labWarm=true;try{const pm=postQuad.material;for(const lm of [labMat,labMat2]){postQuad.material=lm;if(renderer.compileAsync)renderer.compileAsync(postScene,postCam).catch(()=>{});else renderer.compile(postScene,postCam);}postQuad.material=pm;}catch(e){console.warn('[lab] warm',e);}}
let ogWarm=false;export function warmOG(){if(ogWarm)return;ogWarm=true;try{const pm=postQuad.material;postQuad.material=ogMat;if(renderer.compileAsync)renderer.compileAsync(postScene,postCam).catch(()=>{});else renderer.compile(postScene,postCam);postQuad.material=pm;}catch(e){console.warn('[og] warm',e);}}/* (only when the OG folder opens) */
/* the compositor's own programs (bright pass, blur, the look) built off the main thread at load, like the town's: the first frame used to link them all in one go */
export async function warmPost(){if(!renderer.compileAsync)return;const pm=postQuad.material;try{for(const m of [brightMat,blurMat,compMat,wetMat,rayMat,aoMat,...(Q.low?[]:[aoMatS]),aoBl,aaMat]){postQuad.material=m;await renderer.compileAsync(postScene,postCam);}}catch(e){}postQuad.material=pm;}
/* a style can carry a whole vibe, not just a filter: daylight and a teal sky, a wider camera. All of it switches in the same frame. */
export const SUN_U={value:new THREE.Vector3(0,1,0)};/* the sky's sun (sunrise, eclipse): the same direction as the light */
export const VIBE={key:'night',day:0,fov:0,curve:0,mask:0,fogMul:1,water:0x070a12,meteors:1,motes:null,snow:0},SKY_U={value:0};
/* CYBERPUNK tells a tower from the old town by height above the ground: the terrain, once, into a 128² texture (about 45 m a texel, -16…48 m) */
let gndBusy=false;function cyGround(){if(gndBusy)return;gndBusy=true;import('./world.js').then(W=>{const N=128,x0=-2600,z0=-4400,sx=5200,sz=6400,a=new Uint8Array(N*N);let lo=1e9,hi=-1e9;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=Math.max(W.terrainAt(x0+(i+0.5)*sx/N,z0+(j+0.5)*sz/N),W.WATER_Y+2);lo=Math.min(lo,h);hi=Math.max(hi,h);a[j*N+i]=Math.max(0,Math.min(255,Math.round((h+16)/64*255)));}
  if(hi-lo<0.5){gndBusy=false;return;}/* (the terrain isn't in yet: try again next time) */
  const tx=new THREE.DataTexture(a,N,N,THREE.RedFormat,THREE.UnsignedByteType);tx.magFilter=tx.minFilter=THREE.LinearFilter;tx.needsUpdate=true;const u=compMat.uniforms;u.tGnd.value=tx;u.gndB.value.set(x0,z0,1/sx,1/sz);}).catch(e=>{gndBusy=false;console.warn('[cyber] ground',e);});}
let STYLE_PIX=0,STYLE_SS=1;export const curStylePix=()=>STYLE_PIX;export const ALT={};/* each pair's second look (pressing it again flips it), by index */
/* (2026-12-21, the owner: "perfect the nature vibe") each look's share of the nature light (natL), by compositor mode: [the leaf shade, the shafts, the
   dust in them, the sky's cool fill]. Human vision all of it; a dog's eyes most of it, in their own two colours; Nuit claire's print the shade a
   little (it reads the light against its own range); Atelier between. The rest none, and none on the low tier */
const NATK={38:[1,1,1,1],35:[0.85,0.7,0.5,0.7],5:[0.45,0.3,0,0],41:[0.8,0.55,0.4,0.8]},NATK0=[0,0,0,0];
export function setStyle(i){i=((i%STYLES.length)+STYLES.length)%STYLES.length;const st0=STYLES[i],alt=ALT[i]||0,ov=alt&&st0.altSet&&st0.altSet[alt],st=ov?Object.assign({},st0,ov):st0;compMat.uniforms.alt.value=alt;/* (a pair's other looks override its mode, world, curve…) */
  {const vk=st.vibe||'night',fov=st.fov||0;if(fov!==VIBE.fov){camera.fov+=fov-VIBE.fov;camera.updateProjectionMatrix();}VIBE.fov=fov;if(vk!==VIBE.key){VIBE.key=vk;applyVibe(vk);}VIBE.curve=st.curve||0;curveFit(VIBE.curve!==0);if((VIBE.curve<0)!==!!VIBE.inv){VIBE.inv=VIBE.curve<0;scene.traverse(o=>{if(!o.isMesh&&!o.isInstancedMesh)return;if(VIBE.inv){o.userData._fc=o.frustumCulled;o.frustumCulled=false;}else if(o.userData._fc!==undefined){o.frustumCulled=o.userData._fc;delete o.userData._fc;}});}/* (inside-out lifts the far town into view: what the camera's frustum would have culled where it stood must still be drawn) */VIBE.mask=st.mask||0;}if((st.pix||0)!==STYLE_PIX||(st.pss||1)!==STYLE_SS){STYLE_PIX=st.pix||0;STYLE_SS=st.pss||1;resize();}TODS.pal=st.pal;const p=PALETTES[st.pal];const u=compMat.uniforms;u.cDark.value.set(...p.dark);u.cLight.value.set(...p.light);u.mode.value=st.mode;NATU.natK.value.fromArray(Q.low?NATK0:(NATK[st.mode]||st.nat||NATK0));/* (2026-12-21: the nature light's share) */if(st.mode===37)cyGround();u.dmix.value=st.mix;u.figA.value=st.fig;u.sgK.value=SIGNMASK.k=st.mode===5||st.mode===35||st.mode===36||st.mode===40||st.mode===112?0.8:st.mode===140?0.85:0.92;/* (the signs' own colours: sgKeep) */
  TODS.look=st.tod||'';TODS.ix=i;u.sny.value=TODS.look==='starry'?1:0;FLAT0();u.lk.value.set(0,0,0,0);u.lk2.value.set(0,0,0,0);if(TODS.look)lookTOD(LAST_T);/* (the looks that turn with the hour: their state at once, not at the next frame) */if(FIG.panes)FIG.panes();return st.name;}
export const setPalette=setStyle;
export const FIG={roots:()=>[],panes:null};/* (panes: world.js's painted window people, white in Nuit claire) */
const postQuad=new THREE.Mesh(triGeo,compMat);postQuad.frustumCulled=false;postScene.add(postQuad);
/* the compositor specialised to the look worn: the same shader with `mode` a constant, so the compiler keeps that look's branch alone (the
   general one carries forty: Minuit drew ~1.7 ms less of GPU at 2160×1350, the others 0.1-0.6 ms; the picture is the same sums). Linked off
   the main thread the first time a look is worn (renderer.compileAsync), checked, then used; until then (or if it ever failed) the general
   shader draws, as before. S.noCompVar turns it off */
const CVAR=new Map(),cvScene=new THREE.Scene(),cvQuad=new THREE.Mesh(triGeo,compMat);cvQuad.frustumCulled=false;cvScene.add(cvQuad);
function compVar(base){const md=compMat.uniforms.mode.value;if(S.noCompVar||!renderer.compileAsync)return base;const k=base.id+'|'+md;const v=CVAR.get(k);if(v!==undefined)return v||base;
  CVAR.set(k,null);const fs=base.fragmentShader;if(fs.indexOf('fade,mode,dmix')<0)return base;
  const m=new THREE.ShaderMaterial({uniforms:base.uniforms,vertexShader:base.vertexShader,fragmentShader:'const float mode='+(+md).toFixed(1)+';\n'+fs.replace('fade,mode,dmix','fade,dmix'),depthTest:false,depthWrite:false});
  cvQuad.material=m;renderer.compileAsync(cvScene,postCam).then(()=>{const p=renderer.properties.get(m).currentProgram,gl=renderer.getContext();if(p&&p.program&&gl.getProgramParameter(p.program,gl.LINK_STATUS))CVAR.set(k,m);else m.dispose();}).catch(()=>m.dispose());cvQuad.material=compMat;return base;}
/* the TV screens are never filtered (2026-11-29, the owner: "the tv should remain always the same with no filter"). A screen (home.js adds
   it to NOFILT, layer 4) is drawn once more, alone and at the window's full size, then laid over the finished picture through the Human
   vision grade only (its tone, grade and vignette; the door's fade and the film grain still reach it), whatever pair is on: the
   duotones, the Lab, dog vision, the seasons. Whatever stands in front of the set (Miko, a plant) still hides it: each pixel is checked
   against the scene's own depth. A pixel look (STYLE_PIX) is drawn small into pxRT and enlarged square on the GPU, so the set over it is sharp */
export const NOFILT=new Set();const NF_LAYER=4;
const nfRT=new THREE.WebGLRenderTarget(4,4,{...rtOpt,depthBuffer:true});
/* PAINTINGS NEVER FILTERED (2026-12-01, the owner: "with any glasses / filter on i wanna see the paintings regular without a filter. while
   wandering around"): a painting's canvas (the art alley's, the flat's, a mural) gets a twin in NOFILT, its own image unlit (MeshBasic, the
   mesh's own geometry and matrix), drawn with the TV in the clear pass, near enough (nfR) and in view. k its brightness, dn how much the night
   dims it (0 indoors). The frames stay the look's */
const NFT=new Map();
export function noFilt(me,k=1,dn=0.4,R=60){const m=me&&me.material,map=m&&m.map;if(!map)return null;const key=map.uuid+'|'+k+'|'+dn+'|'+(m.polygonOffset?1:0)+'|'+m.side;let bm=NFT.get(key);
  if(!bm){bm=new THREE.MeshBasicMaterial({map,toneMapped:false,fog:false,side:m.side,polygonOffset:!!m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor||0,polygonOffsetUnits:m.polygonOffsetUnits||0});bm.userData.k=k;bm.userData.dn=dn;NFT.set(key,bm);}
  const tw=new THREE.Mesh(me.geometry,bm);tw.matrixAutoUpdate=false;tw.matrixWorldAutoUpdate=false;tw.matrixWorld=me.matrixWorld;tw.frustumCulled=false;tw.userData.src=me;tw.userData.nfR=R;NOFILT.add(tw);return tw;}
/* the same for a thing coloured by its corners, no picture on it (2026-12-27, the owner: "like place des arms colorful panels should alwasy be colorful") */
export function noFiltCol(me,k=1,dn=0.4,R=60){const bm=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:me.material.side});bm.userData.k=k;bm.userData.dn=dn;NFT.set('col|'+me.uuid,bm);
  const tw=new THREE.Mesh(me.geometry,bm);tw.matrixAutoUpdate=false;tw.matrixWorldAutoUpdate=false;tw.matrixWorld=me.matrixWorld;tw.frustumCulled=false;tw.userData.src=me;tw.userData.nfR=R;NOFILT.add(tw);return tw;}
const NFS=new THREE.Scene();NFS.matrixWorldAutoUpdate=false;NFS.autoUpdate=false;const NF_LIVE=[];
/* (the clear pass draws only these, from a scene of its own: the whole town was walked for the TV, and its light state, with no light on layer 4,
   bumped every lit material's program key each frame in the flat) */
const nfMaskM=new THREE.MeshBasicMaterial({color:0x0000ff,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const NFM=new THREE.Scene();NFM.matrixWorldAutoUpdate=false;NFM.autoUpdate=false;NFM.overrideMaterial=nfMaskM;
const pxRT=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,generateMipmaps:false});
const pxMat=new THREE.ShaderMaterial({uniforms:{t:{value:pxRT.texture}},vertexShader:VQ,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D t;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(t,vUv).rgb,1.0);}`});
/* (2026-12-01, the owner: "fix the tv screen, its not perfectly on the tv and looks like its floating and moving") the clear picture sat where the
   camera alone put it, while the look under it is drawn otherwise: the dog's lens (no glasses, mode 35) draws the picture in toward the middle, so
   the set's bezel sat inward of its screen, more so the further from the middle, and slid as the view turned; and a pixel look's bezel steps on
   its own grid. Now the clear picture is read through the same lens, and only where the look's own pixel, read the same way, is the screen: the
   NOFILT meshes drawn blue into the figure mask (NFM), depth-tested like the signs. A screen pixel the look gives the set but the sharp picture
   just misses (its edge) takes the nearest of the sharp picture's own */
const nfMat=new THREE.ShaderMaterial({uniforms:{tV:{value:nfRT.texture},tD:{value:null},tM:{value:null},tMD:{value:null},lens:{value:0},pg:{value:new THREE.Vector2(1,1)},sp:{value:new THREE.Vector2(1,1)},bloom:compMat.uniforms.bloom,flash:compMat.uniforms.flash,fade:compMat.uniforms.fade,grain:compMat.uniforms.grain,uTime},
  vertexShader:VQ,depthTest:false,depthWrite:false,transparent:true,
  fragmentShader:`uniform sampler2D tV,tD,tM,tMD;uniform float lens,bloom,flash,fade,grain,uTime;uniform vec2 pg,sp;varying vec2 vUv;
  vec3 grade(vec3 c){float l=dot(c,vec3(0.299,0.587,0.114));
    c=mix(c,c*vec3(0.86,0.96,1.1),(1.0-l)*0.45); c=mix(c,c*vec3(1.16,1.0,0.76),smoothstep(0.35,1.0,l)*0.6); c+=vec3(0.010,0.012,0.016);
    c=mix(vec3(l),c,mix(0.62,1.05,smoothstep(0.3,0.9,l))); c=clamp((c-0.035)*1.1,0.0,1.0); return pow(c,vec3(1.08));}
  vec2 lensU(vec2 u){if(lens<0.5)return u;vec2 dq=u-0.5,da=dq*vec2(sp.y/sp.x,1.0);float r2=dot(da,da)/max(dot(vec2(0.5*sp.y/sp.x,0.5),vec2(0.5*sp.y/sp.x,0.5)),1e-4);return 0.5+dq*(0.9+0.1*r2);}/* (compMat mode 35's own) */
  void main(){vec2 uc=(floor(vUv*pg)+0.5)/pg,mu=lensU(uc);if(lens>0.5)mu=(floor(mu/(2.0*sp))+0.5)*2.0*sp;/* (the look's pixel, read as the look reads it) */
    vec4 m=texture2D(tM,mu);if(m.b<0.5||m.r>0.5||m.g>0.5||texture2D(tMD,mu).r>texture2D(tD,mu).r+0.00002)discard;/* (not the set there, or something in front of it) */
    vec2 vu=lensU(vUv);vec4 v=texture2D(tV,vu);
    if(v.a<0.004){vec2 o=max(1.0/pg,sp);for(int i=0;i<8;i++){float a=float(i)*0.785,r=i<4?1.0:2.0;vec4 q=texture2D(tV,vu+vec2(cos(a),sin(a))*o*r);if(q.a>v.a)v=q;}if(v.a<0.004)discard;}
    vec3 c=1.0-exp(-v.rgb*1.5);vec2 q=vUv-0.5;vec3 col=grade(c)*(1.0-dot(q,q)*0.9);/* (Human vision's own sums, compMat mode 38, less its bloom: that is read from the
      filtered picture, at the look's own size, so it would differ from pair to pair) */
    col+=flash;col*=1.0-fade;
    if(grain>0.0){vec2 gc=floor(gl_FragCoord.xy*0.75);float gn=fract(sin(dot(gc+fract(uTime*23.17)*vec2(91.7,47.3),vec2(12.9898,78.233)))*43758.5453)-0.5;float lu=dot(col,vec3(0.299,0.587,0.114));col+=gn*grain*(0.07+0.1*(1.0-lu));}
    gl_FragColor=vec4(col,min(v.a,1.0));}`});
const _nfB=new THREE.Box3(),_nfV=new THREE.Vector3(),_nfF=new THREE.Frustum(),_nfM=new THREE.Matrix4(),_nfS=new THREE.Sphere();
/* which NOFILT meshes are to be drawn this frame (NF_LIVE): shown (their own and every parent), in view; the TV only in the flat; a twin near enough */
const _nfO=new THREE.Vector3();function nfLive(){NF_LIVE.length=0;if(!NOFILT.size)return false;_nfF.setFromProjectionMatrix(_nfM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const cp=camera.position;
  for(const m of NOFILT){const src=m.userData.src;if(src?S.noNfArt:!S.indoor)continue;if(src){let c=m.userData.nfC;if(!c){const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();c=m.userData.nfC=g.boundingSphere.center.clone();}_nfO.copy(c).applyMatrix4(m.matrixWorld);const dx=_nfO.x-cp.x,dz=_nfO.z-cp.z,R=m.userData.nfR+30+m.geometry.boundingSphere.radius;/* (from the middle of the thing itself: the arcade's screens are one mesh at the map's origin, 700 m off, and were never kept) */if(dx*dx+dz*dz>R*R)continue;}/* (far off: no walk up its parents) *//* (S.noNfArt: the paintings through the look again) */let o=src||m,on=true,top=o;for(;o;o=o.parent){if(!o.visible){on=false;break;}top=o;}if(!on||(src&&top!==scene))continue;
    if(src){if(m.geometry!==src.geometry&&!m.userData.own)m.geometry=src.geometry;/* (own: a twin of a piece of the thing only, the food trucks' lettering) */const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();_nfS.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
      if(_nfS.center.distanceTo(cp)>m.userData.nfR+_nfS.radius)continue;if(!VIBE.curve&&!_nfF.intersectsSphere(_nfS))continue;NF_LIVE.push(m);continue;}
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();_nfB.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);if(VIBE.curve||_nfF.intersectsBox(_nfB))NF_LIVE.push(m);}
  return NF_LIVE.length>0;}
function nfPass(){const cc=renderer.getClearColor(_nfC),ca=renderer.getClearAlpha();const dk=S.dayK??1;
  for(const bm of NFT.values()){const u=bm.userData;bm.color.setScalar(u.k*(1-u.dn*(1-dk)));}/* (a painting outdoors dims a little with the night, as under the lamps) */
  renderer.setClearColor(0x000000,0);NFS.children=NF_LIVE;renderer.setRenderTarget(nfRT);renderer.clear();renderer.render(NFS,camera);NFS.children=[];renderer.setClearColor(cc,ca);
  const u=nfMat.uniforms,md=compMat.uniforms.mode.value,px=view.oW!==view.pW;u.tD.value=sceneRT.depthTexture;u.tM.value=maskRT.texture;u.tMD.value=maskRT.depthTexture;u.lens.value=md>34.5&&md<35.5?1:0;
  u.pg.value.set(px?view.pW:view.oW,px?view.pH:view.oH);u.sp.value.set(1/sceneRT.width,1/sceneRT.height);
  postQuad.material=nfMat;renderer.setRenderTarget(null);const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(postScene,postCam);renderer.autoClear=ac;}/* (over the picture: no clear) */
const _nfC=new THREE.Color();
/* the clear pass's own programs made ready ahead (onboard.js's waking): its twins are drawn from NFS, with no lights, so their keys differ from
   the main pass's; the tank's ~26 were linked the first frame it came into view, a 0.1 s stall as the waking handed over */
export function warmNf(i=0,max=4){const L=[];for(const m of NOFILT)m.traverse(o=>{if(o.material&&!o.children.length)L.push(o);});const P=renderer.info.programs,p0=P.length,prev=renderer.getRenderTarget();renderer.setRenderTarget(nfRT);
  try{for(;i<L.length&&P.length-p0<max;i++)renderer.compileAsync(L[i],camera,NFS).catch(()=>{});}catch(e){i=L.length;}finally{renderer.setRenderTarget(prev);}return i<L.length?i:-1;}/* (a few new programs a call: from i, the next i back, -1 when done) */
/* THE WAY CRYSTALS OVER EVERY LOOK (2026-12-05, the owner: "the crystals that indicate where we are supposed to go should be sharper and easier to
   see across all filters. like the tv screen"): nav.js's markers live in a scene of their own (OVL), drawn last, straight onto the screen at its
   full size, past every pair (the duotones, the pixel looks, dog vision). Their own colours, cut facets, an ink rim, a soft halo. Hidden by a wall
   only in part: each pixel is checked against the scene's depth and drawn fainter behind it, as the ghost was. Through dog vision's lens they sit
   where the look puts their spot (its inverse, per vertex). kind 0 halo (a billboard), 1 rim (back faces, a shell), 2 the crystal */
export const OVL=new THREE.Scene();
export const OVU={tD:{value:null},res:{value:new THREE.Vector2(1,1)},sp:{value:new THREE.Vector2(1,1)},lens:{value:0}};
export const OV_LENS=`uniform float lens;uniform vec2 sp;vec2 lensU(vec2 u){if(lens<0.5)return u;vec2 dq=u-0.5,da=dq*vec2(sp.y/sp.x,1.0);float r2=dot(da,da)/max(dot(vec2(0.5*sp.y/sp.x,0.5),vec2(0.5*sp.y/sp.x,0.5)),1e-4);return 0.5+dq*(0.9+0.1*r2);}
vec2 lensI(vec2 s){float a=sp.y/sp.x,R=max(dot(vec2(0.5*a,0.5),vec2(0.5*a,0.5)),1e-4);vec2 d=s-0.5,q=d;if(dot(d*vec2(a,1.0),d*vec2(a,1.0))>R*1.3)return s;/* (2026-12-26: far outside the picture the steps below ran away and folded a point back into it: the whole crowd's wristbands stood in a row across dog vision, round Miko) */for(int i=0;i<5;i++){vec2 da=q*vec2(a,1.0);q=d/(0.9+0.1*dot(da,da)/R);}return 0.5+q;}
`;
export function ovlMat(kind,hex,al=1){const h=typeof hex==='string'?parseInt(hex.slice(1),16):hex;/* (the hex as is, sRGB: drawn straight to the screen, no colour management) */
  return new THREE.ShaderMaterial({uniforms:{...OVU,col:{value:new THREE.Vector3((h>>16&255)/255,(h>>8&255)/255,(h&255)/255)},al:{value:al},kind:{value:kind}},transparent:true,depthTest:false,depthWrite:false,fog:false,
    side:kind===1?THREE.BackSide:THREE.FrontSide,blending:kind===0?THREE.AdditiveBlending:THREE.NormalBlending,
    vertexShader:OV_LENS+`uniform float kind;varying vec3 vP;varying vec2 vU;void main(){vU=uv;vec4 mv;
      if(kind<0.5){mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);mv.xy+=position.xy*length(modelMatrix[0].xyz);}else mv=modelViewMatrix*vec4(position,1.0);vP=mv.xyz;
      gl_Position = projectionMatrix * mv;
      if(lens>0.5&&gl_Position.w>0.0){vec2 s=gl_Position.xy/gl_Position.w*0.5+0.5;gl_Position.xy=(lensI(s)*2.0-1.0)*gl_Position.w;}}`,
    fragmentShader:OV_LENS+`uniform sampler2D tD;uniform vec2 res;uniform vec3 col;uniform float al,kind;varying vec3 vP;varying vec2 vU;
      void main(){vec2 mu=lensU(gl_FragCoord.xy/res);if(lens>0.5)mu=(floor(mu/(2.0*sp))+0.5)*2.0*sp;bool hid=gl_FragCoord.z>texture2D(tD,mu).r+0.00002;
        if(kind<0.5){float r=length(vU-0.5)*2.0;float g=max(1.0-r,0.0);gl_FragColor=vec4(col*(g*g*0.8+pow(g,6.0)*0.6)*al,1.0);return;}/* (the halo: added, through walls too) */
        if(kind<1.5){gl_FragColor=vec4(0.05,0.045,0.08,(hid?0.3:0.82)*al);return;}/* (the ink rim) */
        vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float l=max(dot(n,normalize(vec3(0.35,0.8,0.5))),0.0);
        gl_FragColor=vec4(min(col*(0.58+0.55*l)+vec3(pow(l,10.0)*0.4),1.0),(hid?0.5:1.0)*al);}`});}
function ovlPass(){let on=false;for(const c of OVL.children)if(c.visible){on=true;break;}if(!on)return;
  const md=compMat.uniforms.mode.value;OVU.tD.value=sceneRT.depthTexture;OVU.lens.value=md>34.5&&md<35.5?1:0;OVU.sp.value.set(1/sceneRT.width,1/sceneRT.height);renderer.getDrawingBufferSize(OVU.res.value);
  renderer.setRenderTarget(null);const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(OVL,camera);renderer.autoClear=ac;}
export const view={W:4,H:4,oW:4,oH:4,pW:4,pH:4};
/* the picture: the screen itself is drawn at its own pixels (up to 2 a CSS pixel), sharp, and the town under it at RES.scale of that, set on the
   fly by main.js (autoRes) to hold the frame rate the player picked (Settings → Picture). The compositor brings the town up to the screen with a
   sharpening filter (sS), so the type and the edges stay crisp at any scale. A pair with a pixel look of its own (STYLE_PIX) keeps it: drawn
   small and enlarged square, as before. tgt: the frame rate aimed at; dpr: screen pixels per CSS pixel at most; min/max: the town's scale */
/* (60 fps round 3, 2026-11-30: the screen's own pixels, dpr, float too in Balanced. Measured with the pane shown at 1920×1080: the frames
   that missed 60 came from the pixels (Nuit claire at Place d'Armes, downtown, the Place Jacques-Cartier: 30-40% of frames over 16.6 ms at
   dpr 1.5, ~10% at 1), not from the CPU. dprNow is the screen's scale this moment, between dprMin and dpr: down a step (0.125) when the town's
   scale is already at its floor and frames are still missed, back up a step at a time after 4 s with none missed (main.js autoRes), so it is
   as sharp as the frame rate allows: 1.5 in the flat or a quiet street, toward 1 in the busiest views. Quality and Max fps keep one dpr, as
   their names say. ?nodyndpr / S.noDynDpr: Balanced at 1.5 always, as before) */
export const RES={key:'balanced',scale:0.85,min:0.6,max:1,tgt:66,dpr:1.5,dprMin:1,dprNow:1.5,sharp:0.55};
export const RES_KEYS={quality:{tgt:60,dpr:2,dprMin:2,min:0.75,max:1,sharp:0.4},balanced:{tgt:66,/* (2026-12-25, the owner: "minimum 60fps with max graphics": a little over 60, so it steps down before 60 is lost; it was 90, and the sharpness paid for frames nobody asked for) */dpr:1.5,dprMin:1,min:0.6,max:1,sharp:0.55},fps:{tgt:120,dpr:1,dprMin:1,min:0.5,max:0.9,sharp:0.7}};
if(typeof location!=='undefined'&&/[?&]nodyndpr/.test(location.search))S.noDynDpr=true;
export function setRes(k){const p=RES_KEYS[k]||RES_KEYS.balanced;RES.key=RES_KEYS[k]?k:'balanced';Object.assign(RES,p);RES.dprNow=RES.dpr;resCap();RES.scale=Math.min(RES.max,Math.max(RES.min,RES.scale));resize();}
/* Settings → Graphics (quality.js Q.gfx, graphics.js) caps the picture over whichever Picture is chosen: balanced, the screen at 1.25 pixels a
   CSS pixel; light (slow laptops), the screen at 1 and the town at most 0.85 of it, down to 0.5 when frames are missed. High: as Picture says */
const RES_CAP={balanced:{dpr:1.25},light:{dpr:1,max:0.85,min:0.5}};
export function resCap(){const c=RES_CAP[Q.gfx];if(!c)return;RES.dpr=Math.min(RES.dpr,c.dpr);RES.dprMin=Math.min(RES.dprMin??RES.dpr,RES.dpr);RES.dprNow=Math.min(RES.dprNow??RES.dpr,RES.dpr);
  if(c.max)RES.max=Math.min(RES.max,c.max);if(c.min)RES.min=Math.min(RES.min,c.min);RES.scale=Math.min(RES.max,Math.max(RES.min,RES.scale));}
try{const k=localStorage.getItem('miko.picture');if(RES_KEYS[k]){RES.key=k;Object.assign(RES,RES_KEYS[k]);RES.dprNow=RES.dpr;}}catch(e){}resCap();
/* the screen's scale this moment (Balanced: dprNow; the others their own) */
export const resDpr=()=>S.noDynDpr?RES.dpr:Math.min(RES.dpr,Math.max(RES.dprMin??RES.dpr,RES.dprNow??RES.dpr));
export function resize(){
  const e=ERAS[S.era];let sh=0;
  if(STYLE_PIX||S.forceW||S.legacyRes){const pix=STYLE_PIX||e.pix*(S.resMul||1);/* (a pair's own pixel look holds its size: it is light enough at any frame rate) */
    view.W=Math.max(8,Math.floor(innerWidth/pix));view.H=Math.max(8,Math.floor(innerHeight/pix));
    if(S.forceW){view.W=S.forceW;view.H=S.forceH;}/* fixed size while filming the intro (and benchmarks) */view.oW=S.forceOW||view.W;view.oH=S.forceOH||view.H;view.pW=view.oW;view.pH=view.oH;
    if(STYLE_PIX&&!S.forceW&&!S.legacyRes){const d=Math.min(devicePixelRatio||1,RES.dpr);view.oW=Math.max(8,Math.round(innerWidth*d));view.oH=Math.max(8,Math.round(innerHeight*d));
      if(STYLE_SS>1){view.W*=STYLE_SS;view.H*=STYLE_SS;}}/* (PIXEL, round 3: the town at twice the grid, the look at the grid: each pixel the mean of four, so it holds still) *//* (the window full size: the look enlarged square on the GPU, pxRT, so a TV over it stays sharp) */if(S.forceW&&S.forceSharp)sh=RES.sharp*(view.oW>view.W*1.03?1:0.5);}
  else{const d=Math.min(devicePixelRatio||1,resDpr());view.oW=Math.max(8,Math.round(innerWidth*d));view.oH=Math.max(8,Math.round(innerHeight*d));
    view.W=Math.max(8,Math.round(view.oW*RES.scale));view.H=Math.max(8,Math.round(view.oH*RES.scale));sh=RES.sharp*(RES.scale<0.97?1:0.5);view.pW=view.oW;view.pH=view.oH;}
  canvas.style.imageRendering=view.oW===view.W&&(STYLE_PIX||S.legacyRes)?'pixelated':'auto';pxRT.setSize(view.pW,view.pH);nfRT.setSize(view.oW,view.oH);compMat.uniforms.sharp.value=sh;
  renderer.setSize(view.oW,view.oH,false);sceneRT.setSize(view.W,view.H);wetRT.setSize(view.W,view.H);maskRT.setSize(view.W,view.H);
  const bw=Math.max(2,view.W>>2),bh=Math.max(2,view.H>>2);blA.setSize(bw,bh);blB.setSize(bw,bh);
  camera.aspect=view.W/view.H;camera.updateProjectionMatrix();
  pointScale.value=view.H/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
  brightMat.uniforms.px.value.set(1/view.W,1/view.H);
  compMat.uniforms.dith.value=e.dither;compMat.uniforms.lev.value=e.levels;compMat.uniforms.bloom.value=e.bloom;
}
addEventListener('resize',resize);
/* push uCurve into every compiled program (new ones as they appear), straight through GL, then hand three its state back */
let curveSet=-1,snapSet=-1,curveN=-1;/* (uSnap: SYNTHWAVE's PS1 wobble — vertices snapped to a coarse screen grid) */
let lpSet=-1;/* (the light map's place and switches go the same way: on a change, or when a new program appears) */
function syncCurve(){const v=VIBE.curve||0,sn=VIBE.snap||0,P=renderer.info.programs;if(!P||(v===curveSet&&sn===snapSet&&P.length===curveN&&LP.ver===lpSet))return;const gl=renderer.getContext();
  for(const p of P){const m=p.getUniforms().map;if(m.uCurve||m.uSnap||m.uLPK){gl.useProgram(p.program);if(m.uCurve)m.uCurve.setValue(gl,v);if(m.uSnap)m.uSnap.setValue(gl,sn);
    if(m.uLPK){const pr=p.program;if(!p._lpl)p._lpl=[gl.getUniformLocation(pr,'uLPMap'),gl.getUniformLocation(pr,'uLPMap2'),gl.getUniformLocation(pr,'uLPBox'),gl.getUniformLocation(pr,'uLPK'),gl.getUniformLocation(pr,'uLPG'),gl.getUniformLocation(pr,'uLPC')];const l=p._lpl;
      gl.uniform1i(l[0],14);gl.uniform1i(l[1],S.lpOld?13:15);gl.uniform4f(l[2],LP.box.x,LP.box.y,LP.box.z,LP.box.w);gl.uniform4f(l[3],LP.k.x,LP.k.y,LP.k.z,LP.k.w);if(l[4])gl.uniform4f(l[4],LP.g.x,LP.g.y,LP.g.z,LP.g.w);if(l[5])gl.uniform4f(l[5],LP.c.x,LP.c.y,LP.c.z,LP.c.w);}}}/* (uLPG, uLPC: the flat's bounce, contact shadow and cove, 2026-12-21, flatgi.js) */
  renderer.resetState();curveSet=v;snapSet=sn;curveN=P.length;lpSet=LP.ver;}
let lastRF=0;const _sunP=new THREE.Vector3(),_sunF=new THREE.Vector3();
/* far and tiny: a top-level prop, figure or group (a busker 1 km off, a bench across the river) whose whole extent would cover less than about a
   pixel and a quarter of the picture is left out of the frame's draw (it's back the moment it would show). Each one cost a draw call or
   twenty for nothing a pixel can hold. Never anything holding a light (that would recompile every lit material), points or lines. */
const TINY={list:[],hid:[],scanN:0,b:new THREE.Box3(),s:new THREE.Sphere(),v:new THREE.Vector3()};
function tinyInfo(o){const u=o.userData;let bad=false,free=false;o.traverse(q=>{if(q.isLight||q.isPoints||q.isLine||q.isInstancedMesh||q.userData.noTiny)bad=true;if(q.isSkinnedMesh||q.frustumCulled===false)free=true;});u._occFree=free;/* (a skinned herd's box is its bind pose, not where its people are: never judged hidden) */
  if(bad){u._tr=-1;return;}TINY.b.setFromObject(o);if(TINY.b.isEmpty()){u._tr=-1;return;}TINY.b.getBoundingSphere(TINY.s);u._tr=TINY.s.radius+TINY.s.center.distanceTo(o.position);u._tt=TINY.scanN;}
/* things with nothing to draw this frame (an instanced set down to 0, a particle set or line buffer at a 0 draw range) still cost a whole
   draw call each in three.js: ~35 a frame. They sit out the frame's render and are put back right after (whoever owns .visible keeps it). */
const EMPTY={list:[],t:0,hid:[]};
function emptyCull(){const now=performance.now();if(now>EMPTY.t){EMPTY.t=now+3000;EMPTY.list.length=0;OCM.L.length=0;scene.traverse(o=>{if(o.isMesh){occNested(o);if(o.parent!==scene)cutFind(o,true);}{const mt=o.material;if(mt&&!Array.isArray(mt)&&mt.transparent&&mt.side===THREE.DoubleSide&&!mt.forceSinglePass)mt.forceSinglePass=true;}/* (a see-through two-sided material drew each object twice and flagged itself changed twice a draw: three.js re-derived its program every time, ~2.4 GB of churn and CPU a minute) */if(o.isInstancedMesh||o.isPoints||o.isLine||(o.isMesh&&o.geometry&&o.geometry.drawRange.count!==Infinity))EMPTY.list.push(o);});}
  const H=EMPTY.hid;H.length=0;for(const o of EMPTY.list){if(!o.visible||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)continue;/* (a stand-in that draws something else in its hook stays) */const g=o.geometry;if((o.isInstancedMesh&&o.count===0)||(g&&g.drawRange.count===0)){o.visible=false;H.push(o);}}}
function emptyRestore(){for(const o of EMPTY.hid)o.visible=true;EMPTY.hid.length=0;}
function tinyCull(){TINY.hid.length=0;if(VIBE.curve||S.noTiny)return;const f=view.H/(2*Math.tan(camera.fov*Math.PI/360)),cp=camera.position,L=TINY.list;let bud=12;
  if(TINY.scanN++%60===0){L.length=0;for(const o of scene.children){if(o.isLight||o.isPoints||o.isLine||o.isInstancedMesh||o.isSprite||o.userData.cull!==undefined||o.userData.noTiny)continue;if(o.isMesh||o.isGroup||o.type==='Object3D')L.push(o);}}
  for(let i=0;i<L.length;i++){const o=L[i];if(!o.visible||o.parent!==scene)continue;const u=o.userData;if((u._tr===undefined||(u._tr>0&&TINY.scanN-u._tt>600))&&bud-->0)tinyInfo(o);const r=u._tr;/* (measured a few a frame, re-measured every ~10 s: no hitch) */if(!(r>0)||r>150)continue;
    const dx=o.position.x-cp.x,dy=o.position.y-cp.y,dz=o.position.z-cp.z,d2=dx*dx+dy*dy+dz*dz;if(r<=40&&d2>=1e4&&2*r*f<1.25*Math.sqrt(d2)){o.visible=false;TINY.hid.push(o);continue;}
    if(OB.live&&!u.noOcc&&!u._occFree&&!(S.mirOn&&o.layers.mask>>11&1)&&occObj(o,o.position.x-r,o.position.y-r,o.position.z-r,o.position.x+r,o.position.y+r,o.position.z+r)){o.visible=false;TINY.hid.push(o);OC.n++;}}}/* (and a set behind the buildings: last frame's depth, below) */
function tinyRestore(){for(const o of TINY.hid)o.visible=true;TINY.hid.length=0;}
/* the view test for the town's fixed pieces, done here in a few multiply-adds per mesh: three's own test rebuilds every world sphere from the
   geometry each frame (~3 000 visible meshes, four in five of them behind or beside the lens: ~1.5 ms of the frame). A top-level static mesh
   keeps its world sphere (re-taken if its matrix or geometry changes); one wholly outside the view is left out of this frame's draw, one inside
   skips three's second test. Exactly three's own test (the same sphere, the same six planes), so nothing that would show is ever left out. */
const SC={list:[],hid:[],pass:[],n:0,fr:new THREE.Frustum(),m:new THREE.Matrix4(),v:new THREE.Vector3()};
/* hiding what's behind the buildings: last frame's depth, brought down to a 16th (each texel the farthest surface over 16×16 pixels, so no slit
   between two roofs is lost) and read back without a stall (a pixel buffer and a fence, a frame or two late). A static mesh whose whole sphere
   lies behind every texel it covers, as seen from where that depth was taken, is left out. While the camera moves the test grows the sphere by
   how far it went and turns harder; a jump or a fast turn sits it out until fresh depth comes. S.occOn (off on the low tier; on since 2026-12-29, when the boxes below made it save far more than the read-back costs). */
const OC={ok:false,n:0,w:0,h:0,rtA:null,rtB:null,buf:null,sync:null,data:null,D:null,vp:new THREE.Matrix4(),cam:new THREE.Vector3(),dir:new THREE.Vector3(),pend:null,frame:0,
  mvp:new THREE.Matrix4(),slack:0,tanH:1,asp:1,v:new THREE.Vector3(),cd:new THREE.Vector3()};
export const OCC=OC;
const ocMatA=new THREE.ShaderMaterial({uniforms:{t:{value:null},px:{value:new THREE.Vector2()},cn:{value:0.05},cf:{value:5200}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D t;uniform vec2 px;uniform float cn,cf;varying vec2 vUv;
  void main(){vec2 b=(floor(vUv/px/4.0)*4.0+0.5)*px;float m=0.0;for(int j=0;j<4;j++)for(int i=0;i<4;i++){float d=texture2D(t,b+vec2(float(i),float(j))*px).r;m=max(m,d);}
    gl_FragColor=vec4(cn*cf/(cf-m*(cf-cn)),0.0,0.0,1.0);}`});
const ocMatB=new THREE.ShaderMaterial({uniforms:{t:{value:null},px:{value:new THREE.Vector2()}},vertexShader:VQ,depthTest:false,depthWrite:false,
  fragmentShader:`uniform sampler2D t;uniform vec2 px;varying vec2 vUv;
  void main(){vec2 b=(floor(vUv/px/4.0)*4.0+0.5)*px;float m=0.0;for(int j=0;j<4;j++)for(int i=0;i<4;i++)m=max(m,texture2D(t,b+vec2(float(i),float(j))*px).r);gl_FragColor=vec4(m,0.0,0.0,1.0);}`});
/* after the town is drawn: bring its depth down and ask for it back */
function occCapture(){if(!S.occOn||VIBE.curve||!renderer.capabilities.isWebGL2)return;const gl=renderer.getContext();if(OC.pend)return;/* (one read in flight at a time) */
  if(S.occEvery&&OC.fresh){const el=performance.now()-(OC.tCap||0),far=camera.position.distanceTo(OC.cam);camera.getWorldDirection(OC.cd);if(el<S.occEvery&&far<0.6&&OC.cd.dot(OC.dir)>0.99996)return;/* (2026-12-29: asking is about 1 ms on a free chip and 10 or more on one that is shared. So never more than a sixteenth of the time goes on asking, 120 ms apart at the most) */if(el<Math.min(120,(OC.cost||0)*16)&&far<0.9)return;}OC.tCap=performance.now();/* (2026-12-25: S.occEvery ms: the read-back is what costs, so a view that stays put is read a few times a second) */
  const W=sceneRT.width,H=sceneRT.height,aw=Math.ceil(W/4),ah=Math.ceil(H/4),bw=Math.ceil(aw/4),bh=Math.ceil(ah/4);
  if(!OC.rtA||OC.rtA.width!==aw||OC.rtA.height!==ah){if(OC.rtA){OC.rtA.dispose();OC.rtB.dispose();}const o={type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,generateMipmaps:false};
    OC.rtA=new THREE.WebGLRenderTarget(aw,ah,o);OC.rtB=new THREE.WebGLRenderTarget(bw,bh,o);OC.w=bw;OC.h=bh;OC.data=new Float32Array(bw*bh*4);OC.D=new Float32Array(bw*bh);OC.ok=false;
    if(OC.buf)gl.deleteBuffer(OC.buf);OC.buf=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,OC.buf);gl.bufferData(gl.PIXEL_PACK_BUFFER,bw*bh*16,gl.STREAM_READ);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
  ocMatA.uniforms.t.value=sceneRT.depthTexture;ocMatA.uniforms.px.value.set(1/W,1/H);ocMatA.uniforms.cn.value=camera.near;ocMatA.uniforms.cf.value=camera.far;postQuad.material=ocMatA;renderer.setRenderTarget(OC.rtA);renderer.render(postScene,postCam);
  ocMatB.uniforms.t.value=OC.rtA.texture;ocMatB.uniforms.px.value.set(1/aw,1/ah);postQuad.material=ocMatB;renderer.setRenderTarget(OC.rtB);renderer.render(postScene,postCam);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,OC.buf);gl.readPixels(0,0,OC.w,OC.h,gl.RGBA,gl.FLOAT,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  OC.pend={t:OC.tCap,sync:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),vp:new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),cam:camera.position.clone(),dir:camera.getWorldDirection(new THREE.Vector3()),tanH:Math.tan(camera.fov*Math.PI/360),asp:camera.aspect,w:OC.w,h:OC.h};gl.flush();}
/* before the frame's culling: take the depth in if it has come, and decide whether it can be trusted from here */
function occPoll(){OC.n=0;const gl=renderer.getContext();if(!S.occOn||VIBE.curve){OC.ok=false;return;}const P=OC.pend;
  if(P&&P.w===OC.w&&P.h===OC.h&&gl.getSyncParameter(P.sync,gl.SYNC_STATUS)===gl.SIGNALED){gl.deleteSync(P.sync);const c0=performance.now();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,OC.buf);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,OC.data);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);OC.cost=(OC.cost||0)*0.8+(performance.now()-c0)*0.2;OC.tD=P.t;
    let dm=0;for(let i=0,n=OC.w*OC.h;i<n;i++){OC.D[i]=OC.data[i*4];if(OC.D[i]>dm)dm=OC.D[i];}if(!(dm>0.1)){OC.pend=null;OC.fresh=false;OC.ok=false;return;}/* (a browser that can't read a float target back gives zeros: that would hide the whole town) */OC.vp.copy(P.vp);OC.cam.copy(P.cam);OC.dir.copy(P.dir);OC.tanH=P.tanH;OC.asp=P.asp;OC.pend=null;OC.fresh=true;OB.gen++;if(S.impOn)hizBuild();}
  else if(P&&(P.w!==OC.w||P.h!==OC.h)){gl.deleteSync(P.sync);OC.pend=null;OC.fresh=false;}
  if(!OC.fresh){OC.ok=false;return;}const mv=camera.position.distanceTo(OC.cam);camera.getWorldDirection(OC.cd);const turn=OC.cd.dot(OC.dir);
  OC.ok=mv<1.6&&turn>0.5;OC.slack=0.6+mv*2.5;OC.mv=mv;/* (more than ~3° of turn since that depth: the edges of the view can't be judged) */}
/* the same depth as a max-pyramid texture, for the GPU's own test (the far city's impostors, world.js): padded to a power of two with 0 (never
   hidden past the edge), each level the farthest of four below it */
export const HIZU={uHiZ:{value:null},uHiZVP:{value:new THREE.Matrix4()},uHiZI:{value:new THREE.Vector4()},uInvVP:{value:new THREE.Matrix4()}};
function hizBuild(){let P2=1;while(P2<Math.max(OC.w,OC.h))P2*=2;const lv=[];let L=new Float32Array(P2*P2);for(let j=0;j<OC.h;j++)for(let i=0;i<OC.w;i++)L[j*P2+i]=OC.D[j*OC.w+i];lv.push({data:L,width:P2,height:P2});
  for(let s=P2;s>1;){const n=s>>1,M=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=(2*j)*s+2*i;M[j*n+i]=Math.max(L[a],L[a+1],L[a+s],L[a+s+1]);}lv.push({data:M,width:n,height:n});L=M;s=n;}
  let t=HIZU.uHiZ.value;if(!t||t.image.width!==P2){if(t)t.dispose();t=new THREE.DataTexture(lv[0].data,P2,P2,THREE.RedFormat,THREE.FloatType);t.minFilter=THREE.NearestMipmapNearestFilter;t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;HIZU.uHiZ.value=t;}
  t.image=lv[0];t.mipmaps=lv;t.needsUpdate=true;HIZU.uHiZVP.value.copy(OC.vp);HIZU.uHiZI.value.set(1,OC.w,OC.h,0);}
function occHidden(x,y,z,r){const e=OC.vp.elements,w=e[3]*x+e[7]*y+e[11]*z+e[15];r+=OC.slack+OC.mv*w*0.35;/* (a far one behind a near wall slides out from behind it fastest: grown with its distance) */if(w-r<1)return false;
  const nx=(e[0]*x+e[4]*y+e[8]*z+e[12])/w,ny=(e[1]*x+e[5]*y+e[9]*z+e[13])/w,ry=r*1.15/(w*OC.tanH),rx=ry/OC.asp;
  const W=OC.w,H=OC.h,x0=Math.floor((nx-rx)*0.5*W+0.5*W),x1=Math.floor((nx+rx)*0.5*W+0.5*W),y0=Math.floor((ny-ry)*0.5*H+0.5*H),y1=Math.floor((ny+ry)*0.5*H+0.5*H);
  if(x0<0||y0<0||x1>=W||y1>=H)return false;if((x1-x0+1)*(y1-y0+1)>600)return false;/* (a big one: not worth the look) */const near=w-r,D=OC.D;
  for(let j=y0;j<=y1;j++){const o=j*W;for(let i=x0;i<=x1;i++)if(D[o+i]>=near)return false;}return true;}
/* (2026-12-29, the owner: "minimum 60 fps with max graphics without removing anything") HIDDEN BEHIND THE HOUSES, round 2. The test above took whole spheres of whole meshes and stopped at the first
   turn of the head; the pools, the ground, the far city and the cut meshes (nearly all of a street's triangles) never went through it. Now a box is tested, tightly, and only its place counts: what
   stands behind a wall stays behind it whichever way the lens turns, so the last depth is asked for the part of it the lens sees now (OB: the view's edges as that depth saw them). A box
   goes only when two depths in a row say so, and is back in the very frame one of them doesn't. S.occOn=false: off. */
const OB={live:false,gen:0,x0:-1,x1:1,y0:-1,y1:1,gx:0,gy:0,hx:0,hy:0,pd:0,go:0,n:0,t:0,ax:1,ay:1,v:new THREE.Vector3()};
function occAim(){OB.live=false;OB.n=OB.t=0;if(!OC.ok||S.indoor||S.fly||S.vibeOut){OC.ok=false;return;}const e=OC.vp.elements,v=OB.v;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<4;i++){v.set(i&1?1:-1,i&2?1:-1,1).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld);const w=e[3]*v.x+e[7]*v.y+e[11]*v.z;if(w<0.15){OC.ok=false;return;}
    const x=(e[0]*v.x+e[4]*v.y+e[8]*v.z)/w,y=(e[1]*v.x+e[5]*v.y+e[9]*v.z)/w;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  OB.x0=x0;OB.x1=x1;OB.y0=y0;OB.y1=y1;const mv=OC.mv,ax=1/(OC.tanH*OC.asp),ay=1/OC.tanH;OB.gx=2/OC.w+0.12*mv*ax;OB.gy=2/OC.h+0.12*mv*ay;OB.ax=ax;OB.ay=ay;/* (a texel more all round) */OB.go=1.6*mv+0.004*Math.min(400,Math.max(0,performance.now()-OC.tD));/* (what stands in front may have gone aside too, a carriage or a train: four metres a second since that depth) */OB.hx=(0.15+mv)*ax;OB.hy=(0.15+mv)*ay;OB.pd=0.3+mv;OB.live=true;}
export function occBox(x0,y0,z0,x1,y1,z1){OB.t++;const e=OC.vp.elements;let w0=1e9,a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
  for(let i=0;i<8;i++){const x=i&1?x1:x0,y=i&2?y1:y0,z=i&4?z1:z0,w=e[3]*x+e[7]*y+e[11]*z+e[15];if(w<1)return false;const a=(e[0]*x+e[4]*y+e[8]*z+e[12])/w,b=(e[1]*x+e[5]*y+e[9]*z+e[13])/w;if(w<w0)w0=w;if(a<a0)a0=a;if(a>a1)a1=a;if(b<b0)b0=b;if(b>b1)b1=b;}
  const gx=OB.gx+OB.hx/w0,gy=OB.gy+OB.hy/w0;a0=Math.max(a0-gx,OB.x0);a1=Math.min(a1+gx,OB.x1);b0=Math.max(b0-gy,OB.y0);b1=Math.min(b1+gy,OB.y1);if(a0>=a1||b0>=b1||a0<-1.03||a1>1.03||b0<-1.05||b1>1.05)return false;/* (what that depth never saw is never judged) */
  const W=OC.w,H=OC.h,i0=Math.max(0,Math.floor((a0+1)*0.5*W)),i1=Math.min(W-1,Math.floor((a1+1)*0.5*W)),j0=Math.max(0,Math.floor((b0+1)*0.5*H)),j1=Math.min(H-1,Math.floor((b1+1)*0.5*H)),near=w0-OB.pd,D=OC.D;let dm=1e9;
  for(let j=j0;j<=j1;j++){const o=j*W;for(let i=i0;i<=i1;i++){const d=D[o+i];if(d>=near)return false;if(d<dm)dm=d;}}
  /* a step aside uncovers more the nearer the thing in front is: a post at arm's length moves half the picture. So round the place too, as far as the nearest thing before it can have moved */
  const th=OB.go/Math.max(0.3,dm);if(th*OB.ax<0.02)return true;a0-=th*OB.ax;a1+=th*OB.ax;b0-=th*OB.ay;b1+=th*OB.ay;if(a0<-1.03||a1>1.03||b0<-1.05||b1>1.05)return false;
  const I0=Math.max(0,Math.floor((a0+1)*0.5*W)),I1=Math.min(W-1,Math.floor((a1+1)*0.5*W)),J0=Math.max(0,Math.floor((b0+1)*0.5*H)),J1=Math.min(H-1,Math.floor((b1+1)*0.5*H));
  for(let j=J0;j<=J1;j++){const o=j*W;for(let i=I0;i<=I1;i++)if(D[o+i]>=near)return false;}return true;}
/* two in a row: n[i] how many depths said so, g[i] the last that did */
function occTwice(h,n,g,i){if(!h){n[i]=0;return false;}const G=OB.gen&0xffff;if(g[i]!==G||!n[i]){n[i]=n[i]&&((G-g[i])&0xffff)<=2?Math.min(3,n[i]+1):1;g[i]=G;}if(n[i]<2)return false;OB.n++;return true;}
function occObj(o,x0,y0,z0,x1,y1,z1){const u=o.userData,q=u._oh||(u._oh={n:[0],g:[0]});return occTwice(occBox(x0,y0,z0,x1,y1,z1),q.n,q.g,0);}
/* the meshes inside sets (a ship's, a mill's, a market's: three walks to them by itself), found on emptyCull's walk */
const OCM={L:[],h:[],b:new THREE.Box3(),s:new THREE.Sphere()};/* (left out by their layer, never by .visible: some sets switch their own parts on and off while the scene is drawn) */
function occNested(o){if(!o.isMesh||o.isSkinnedMesh||!o.frustumCulled||o.children.length||o.userData.noOcc||o.userData.pool||o.userData.cells||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||!(o.layers.mask&1))return;const g=o.geometry;if(!g||!g.attributes.position||(o.parent===scene&&!o.isInstancedMesh))return;
  const n=Math.min(g.drawRange.count,g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);if(n>700)OCM.L.push(o);}
function occNests(){OCM.h.length=0;if(!OB.live)return;for(const o of OCM.L){if(!o.visible||!o.parent||(S.mirOn&&o.layers.mask>>11&1))continue;let p=o.parent;while(p&&p.visible)p=p.parent;if(p)continue;const s=OCM.s;
    if(o.isInstancedMesh){if(!o.boundingSphere)continue;s.copy(o.boundingSphere);}else{const g=o.geometry;if(!g.boundingBox&&g.attributes.position.array&&g.attributes.position.array.length)g.computeBoundingBox();
      if(g.boundingBox&&!g.boundingBox.isEmpty()){const b=OCM.b.copy(g.boundingBox).applyMatrix4(o.matrixWorld);if(occObj(o,b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z)){OCM.h.push(o,o.layers.mask);o.layers.mask=0;}continue;}if(!g.boundingSphere)continue;s.copy(g.boundingSphere);}
    s.applyMatrix4(o.matrixWorld);const c=s.center,r=s.radius;if(r<400&&occObj(o,c.x-r,c.y-r,c.z-r,c.x+r,c.y+r,c.z+r)){OCM.h.push(o,o.layers.mask);o.layers.mask=0;}}}
function staticCull(){SC.hid.length=0;SC.pass.length=0;if(VIBE.curve||S.noStaticCull)return;
  if(SC.n++%60===0){SC.list.length=0;for(const o of scene.children){if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.matrixAutoUpdate||o.children.length)continue;SC.list.push(o);}}
  camera.updateMatrixWorld();SC.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);SC.fr.setFromProjectionMatrix(SC.m);const P=SC.fr.planes;
  const p0=P[0].normal,p1=P[1].normal,p2=P[2].normal,p3=P[3].normal,p4=P[4].normal,p5=P[5].normal,c0=P[0].constant,c1=P[1].constant,c2=P[2].constant,c3=P[3].constant,c4=P[4].constant,c5=P[5].constant;
  for(let i=0,L=SC.list,n=L.length;i<n;i++){const o=L[i];if(!o.visible||!o.frustumCulled||o.parent!==scene||o.matrixWorldNeedsUpdate)continue;const bs=o.geometry.boundingSphere;if(!bs)continue;
    const e=o.matrixWorld.elements;let c=o.userData._sc;
    if(!c||c.bs!==bs||c.r0!==bs.radius||c.x0!==bs.center.x||c.y0!==bs.center.y||c.e0!==e[0]||c.e5!==e[5]||c.e12!==e[12]||c.e13!==e[13]||c.e14!==e[14]){SC.v.copy(bs.center).applyMatrix4(o.matrixWorld);
      c=o.userData._sc={bs,r0:bs.radius,x0:bs.center.x,y0:bs.center.y,e0:e[0],e5:e[5],e12:e[12],e13:e[13],e14:e[14],x:SC.v.x,y:SC.v.y,z:SC.v.z,r:bs.radius*o.matrixWorld.getMaxScaleOnAxis()};}
    const x=c.x,y=c.y,z=c.z,r=-c.r;
    if(p0.x*x+p0.y*y+p0.z*z+c0<r||p1.x*x+p1.y*y+p1.z*z+c1<r||p2.x*x+p2.y*y+p2.z*z+c2<r||p3.x*x+p3.y*y+p3.z*z+c3<r||p4.x*x+p4.y*y+p4.z*z+c4<r||p5.x*x+p5.y*y+p5.z*z+c5<r){o.visible=false;SC.hid.push(o);}
    else if(OB.live&&!o.userData.noOcc&&!(S.mirOn&&o.layers.mask>>11&1)/* (11: the water's mirror may show it all the same) */&&occStat(o,x,y,z,-r)){o.visible=false;SC.hid.push(o);OC.n++;}
    else if(PT.on&&ptOut(x,y,z,-r)){o.visible=false;SC.hid.push(o);PT.n++;}/* (the flat: not seen through its glazing) */
    else{o.frustumCulled=false;SC.pass.push(o);}}}
function occStat(o,x,y,z,r){if(o.userData.pool)return false;/* (piece by piece: poolSet) */const b=o.geometry.boundingBox,e=o.matrixWorld.elements;if(b&&b.max.x>=b.min.x&&e[0]===1&&e[5]===1&&e[10]===1){const a=b.min,c=b.max;return occObj(o,a.x+e[12],a.y+e[13],a.z+e[14],c.x+e[12],c.y+e[13],c.z+e[14]);}return r<400&&occObj(o,x-r,y-r,z-r,x+r,y+r,z+r);}
/* the flat (S.indoor): its only openings are on the King side (the tall glazing and the recessed balcony), so the town outside is drawn only
   where it can show through that wall: what lies in the pyramid from the lens through the façade's rectangle. The flat itself (anything
   touching its box, the landing, Miko, the furniture) always draws. world.js buildApartment fills APTP. S.noPortal turns it off */
export const APTP={g:null};
const PT={on:false,live:false,open:true,n:0,hid:[],pl:[0,1,2,3,4].map(()=>new THREE.Plane()),q:[0,1,2,3].map(()=>new THREE.Vector3()),c:new THREE.Vector3(),s:new THREE.Sphere(),fr:new THREE.Frustum(),m:new THREE.Matrix4(),v:new THREE.Vector3()};
function portalSet(){PT.on=false;PT.n=0;const A=APTP;if(!S.indoor||!A.g||!A.g.visible||VIBE.curve||S.noPortal||S.vibeOut)return;const c=camera.position,dx=c.x-A.ox,dz=c.z-A.oz;if(dx*A.sR+dz*A.cR>9.9)return;/* (the lens out at the glass: no culling) */
  const Y0=A.fy-0.2,Y1=A.fy+A.hw+0.2,V=10.3,W=(u,y,k)=>PT.q[k].set(A.ox+u*A.cR+V*A.sR,y,A.oz-u*A.sR+V*A.cR);W(-0.1,Y0,0);W(10.8,Y0,1);W(10.8,Y1,2);W(-0.1,Y1,3);PT.c.copy(PT.q[0]).add(PT.q[2]).multiplyScalar(0.5);
  for(let i=0;i<4;i++){const p=PT.pl[i];p.setFromCoplanarPoints(c,PT.q[i],PT.q[(i+1)%4]);if(p.distanceToPoint(PT.c)<0)p.negate();}
  const p4=PT.pl[4];p4.normal.set(A.sR,0,A.cR);p4.constant=-(A.sR*A.ox+A.cR*A.oz)-9.9;/* (past the glazing: local v over 9.9) */PT.on=true;
  /* the glazing wholly out of view: none of the town can show, so every set outside is left out at once (not walked object by object), the
     flat, Miko, the sky, the lights and the sprites and points (sparks, glows) aside */
  PT.fr.setFromProjectionMatrix(PT.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));PT.open=!S.portalShut&&ptSees(PT.fr.planes,PT.q);if(PT.open)return;/* (S.portalShut: a scene that knows none of the town shows through the glass, onboard.js's waking: the bedroom's window gives on the balcony's wall and the dark, and drawing the town behind it was half of each frame) */
  for(const o of scene.children){if(!o.visible||!(o.isMesh||o.isGroup)||o===A.g||o.userData.portalKeep||o.name==='miko')continue;/* (meshes and sets only: never a light, whose count would recompile every lit shader) */PT.v.setFromMatrixPosition(o.matrixWorld);
    const dx=PT.v.x-A.ox,dz=PT.v.z-A.oz,u=dx*A.cR-dz*A.sR,v=dx*A.sR+dz*A.cR;if(u>-0.4&&u<11.1&&v>-2.7&&v<10.4&&PT.v.y>A.fy-0.6&&PT.v.y<A.fy+3.3)continue;/* (a set placed in the flat) */
    o.visible=false;PT.hid.push(o);}}
/* is any of the glazing's rectangle in view: the rectangle clipped by each side of the view in turn (a long wall beside the lens can have
   corners past both sides and still be wholly out of sight) */
function ptSees(planes,pts){let P=pts;for(const pl of planes){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=pl.distanceToPoint(a),db=pl.distanceToPoint(b);if(da>=0)o.push(a);if((da>=0)!==(db>=0))o.push(a.clone().lerp(b,da/(da-db)));}P=o;if(!P.length)return false;}return true;}
function portalRestore(){for(const o of PT.hid)o.visible=true;PT.hid.length=0;}
/* true: a sphere wholly outside the flat and out of the pyramid */
function ptOut(x,y,z,r){const A=APTP,dx=x-A.ox,dz=z-A.oz,u=dx*A.cR-dz*A.sR,v=dx*A.sR+dz*A.cR;
  const qu=Math.max(-0.4-u,0,u-11.1),qv=Math.max(-2.7-v,0,v-10.4),qy=Math.max(A.fy-0.6-y,0,y-A.fy-3.3);if(qu*qu+qv*qv+qy*qy<=r*r)return false;
  if(S.light&&r<(S.lightR??8))return true;/* (2026-12-29, the opening at home, onboard.js: the town's small things, four floors down, are left out) */
  const P=PT.pl;for(let i=0;i<5;i++){const n=P[i].normal;if(n.x*x+n.y*y+n.z*z+P[i].constant<-r)return true;}return false;}
function ptObj(o){const s=PT.s;if(o.isSprite){s.center.setFromMatrixPosition(o.matrixWorld);s.radius=0.7072*o.matrixWorld.getMaxScaleOnAxis();}else{const g=o.geometry,bs=o.boundingSphere||(g&&g.boundingSphere);if(!bs)return false;s.copy(bs).applyMatrix4(o.matrixWorld);}
  if(!ptOut(s.center.x,s.center.y,s.center.z,s.radius))return false;for(let p=o.parent;p;p=p.parent)if(p===APTP.g)return false;PT.n++;return true;}
/* three's own test, per object, while the main pass draws (children of sets, figures, anything the static walk doesn't take) */
{const fio=THREE.Frustum.prototype.intersectsObject,fis=THREE.Frustum.prototype.intersectsSprite;
  THREE.Frustum.prototype.intersectsObject=function(o){return fio.call(this,o)&&!(PT.live&&ptObj(o));};THREE.Frustum.prototype.intersectsSprite=function(o){return fis.call(this,o)&&!(PT.live&&ptObj(o));};}
/* the lights seen from the mask pass too (layer 1): three.js counts a pass's lights, and a pass with none bumped the light state, so on the next
   frame every lit material re-derived its program key (~140 a frame, ~1.1 ms of CPU under the looks that draw the mask). Nothing in that pass
   is lit (maskMat), so the picture is the same. Rescanned every 2 s (a light added later) */
const MLT={t:0};function maskLights(){const n=performance.now();if(n<MLT.t)return;MLT.t=n+2000;for(const o of scene.children)if(o.isLight)o.layers.enable(1);}
/* the town's fixed meshes (Batch chunks, tiles, signs: world-space geometry at the origin, ~3 800 of them) sit out three's matrix walk each
   frame (~0.6 ms): matrixWorldAutoUpdate off, matrix kept as is; checked again every second, so one that moves off the origin comes back.
   They also join staticCull's own list. S.noFreeze: off */
const FRZ={t:0,on:false};
function freezeStatic(){const now=performance.now();cutStep();if(now<FRZ.t)return;FRZ.t=now+1000;const off=!!S.noFreeze;
  if(off&&!FRZ.on)return;FRZ.on=!off;
  for(const o of scene.children){const u=o.userData;if(u._frz){if(off||o.position.x!==0||o.position.y!==0||o.position.z!==0||o.rotation.x!==0||o.rotation.y!==0||o.rotation.z!==0||o.scale.x!==1||o.scale.y!==1||o.scale.z!==1||o.children.length){o.matrixWorldAutoUpdate=true;if(u._frz===2)o.matrixAutoUpdate=true;u._frz=0;o.matrixWorldNeedsUpdate=true;}continue;}
    if(off||!(o.isMesh||o.isPoints||o.isLine)||o.isSkinnedMesh||o.children.length||!o.matrixWorldAutoUpdate||!((o.geometry&&o.geometry.userData.freed)||u.cull!==undefined))continue;
    if(o.position.x!==0||o.position.y!==0||o.position.z!==0||o.rotation.x!==0||o.rotation.y!==0||o.rotation.z!==0||o.scale.x!==1||o.scale.y!==1||o.scale.z!==1)continue;
    cutFind(o);o.updateMatrix();o.matrixWorld.copy(o.matrix);o.matrixWorldNeedsUpdate=false;o.matrixWorldAutoUpdate=false;u._frz=o.matrixAutoUpdate?2:1;o.matrixAutoUpdate=false;}}
/* the figure mask drawn from a scene of its own: only the sets that hold something on layer 1 (figures, herd proxies, the 2D people), not the
   whole town walked again (~8 500 nodes, ~0.5 ms). A scene of its own also keeps its own light state, so the lit materials' program keys stay
   put. The list is retaken every half second; the figures' own parts are put on layer 1 then too (they were walked every frame).
   S.noMaskScene: the old whole-scene pass */
const MSC=new THREE.Scene();MSC.matrixWorldAutoUpdate=false;MSC.autoUpdate=false;
/* the business signs' meshes (bizsigns.js rebuild: plates and faces) drawn green into the same mask, for sgKeep. S.noSignKeep: off */
const SGN=new THREE.Scene();SGN.matrixWorldAutoUpdate=false;SGN.autoUpdate=false;SGN.overrideMaterial=new THREE.MeshBasicMaterial({color:0x00ff00,fog:false,side:THREE.DoubleSide});
const MSK={t:0,n:-1};
/* EVERY SIGN IN ITS OWN COLOURS (2026-12-25, the owner: "make all the signs across the game readable in nuitclaire and every glasses (maybe make it normal color) just like the
   store front signs"): not only the shop signs but the fair's, the festival's, the kiosks', the stop signs, the metro, the labels in the gallery. A mesh counts as a sign when the
   picture on it has words (the canvases above) or its material says userData.sign; userData.noSign keeps one out (a whole train car, a whole lobby on one picture). Not in the flat: its
   posters and lights are the owner's own. Found on instSplit's walk, every 5 s. A solid one costs nothing: it writes 64 into the picture's alpha and the looks read it there (sgn; the
   water's own mark is under -8). A see-through one is drawn green into the mask by a twin cut by its alpha, in view and within 150 m only. By night a painted sign gets a small
   light of its own, so its words can be read. S.noAllSigns before the start: off */
const SGA={A:new Map(),L:new Set(),nt:-1,M:new Map(),T:[],tw:new THREE.Scene()};SGA.tw.matrixWorldAutoUpdate=false;SGA.tw.autoUpdate=false;const _sgS=new THREE.Sphere();S.sga=SGA;/* (for tests) */
function signIs(m){if(m.userData.noSign)return false;if(m.userData.sign)return true;if(m.isMeshPhongMaterial||m.isShaderMaterial)return false;const t=m.map;return !!(t&&t.image&&t.image._txt);}
export function signTag(m){if(m.userData._sg)return;m.userData._sg=1;const f=m.onBeforeCompile,own=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'),k=m.customProgramCacheKey;
  m.onBeforeCompile=function(s,r){f.call(this,s,r);s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=4096.0;');};const kk=own?null:f.toString();m.customProgramCacheKey=()=>(own?k.call(m):kk)+'|sg';m.needsUpdate=true;}
function signNote(o,m){if(S.noAllSigns||m.userData._sg===2||!signIs(m))return;for(let p=o;p;p=p.parent)if(p===APTP.g)return;
  if(!m.userData._sgL){m.userData._sgL=1;if(m.isMeshLambertMaterial&&!m.emissiveMap&&m.map&&m.emissive&&m.emissive.getHex()<0x202020&&!m.userData.decal){m.emissiveMap=m.map;m.emissive.setHex(0xffffff);m.emissiveIntensity=0.02;m.needsUpdate=true;SGA.L.add(m);SGA.nt=-1;}}
  if(!m.transparent){signTag(m);return;}
  if(o.userData.pool||o.userData.freeAll||o.isInstancedMesh||!m.map||SGA.A.has(o)||SIGNMASK.m.includes(o))return;
  let g=SGA.M.get(m.map);if(!g){g=new THREE.MeshBasicMaterial({map:m.map,color:0x00ff00,fog:false,side:m.side,alphaTest:0.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    g.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(map,vMapUv).a;');};g.customProgramCacheKey=()=>'signA';SGA.M.set(m.map,g);}
  const t=new THREE.Mesh(o.geometry,g);t.matrixAutoUpdate=false;t.matrixWorldAutoUpdate=false;t.matrixWorld=o.matrixWorld;t.frustumCulled=o.frustumCulled;SGA.A.set(o,t);}
function signPass(){const nk=clamp(1-(S.dayK||0),0,1),T=SGA.T;if(Math.abs(nk-SGA.nt)>0.02){SGA.nt=nk;for(const m of SGA.L)m.emissiveIntensity=0.02+0.34*nk;}
  T.length=0;for(const [o,t] of SGA.A){let p=o,top=o,on=true;for(;p;p=p.parent){if(!p.visible){on=false;break;}top=p;}if(!on)continue;if(top!==scene){if(!o.parent)SGA.A.delete(o);continue;}
    const b=o.geometry&&o.geometry.boundingSphere;if(b){_sgS.copy(b).applyMatrix4(o.matrixWorld);if(_sgS.center.distanceTo(camera.position)>150+_sgS.radius)continue;}T.push(t);}
  if(T.length){SGA.tw.children=T;renderer.render(SGA.tw,camera);SGA.tw.children=[];}}
/* the flat painted things (the shaders' dcl): every mesh whose material says userData.decal (chalk, murals, road paint, posters, menu boards,
   ghost signs), retaken every 2 s, a pooled batch by its stand-in (its chunks have no arrays of their own), drawn a quarter green into the
   mask, nearer than their own face, for the looks that read it (decalOn: Nuit claire, Minuit, Woodblock, Ligne claire). S.noDecal: off */
/* the flat's things in their own colours under every look: fn(renderer, camera) draws them green and blue into the mask (flatkeep.js), sceneD the
   scene's depth it reads. Off outdoors and in Human vision, which is their colours already. S.noKeep: off */
export const FLATK={fn:null,sceneD:()=>sceneRT.depthTexture};
const DCL=new THREE.Scene();DCL.matrixWorldAutoUpdate=false;DCL.autoUpdate=false;DCL.overrideMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color(0,0.25,0),fog:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const DCS={t:0,L:[],px:[]};
function decalOn(){const md=compMat.uniforms.mode.value;return !S.noDecal&&(md===5||md===36||md===103||md===140);}
function decalScan(){const now=performance.now();if(now<DCS.t)return DCS.L.length+DCS.px.length>0;DCS.t=now+2000;const L=[],PX=new Set();
  scene.traverse(o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||!m.userData.decal||m.userData._sg)return;const P=o.userData.pool;if(P){if(P.px)PX.add(P.px);return;}if(o.userData.freeAll)return;L.push(o);});
  DCS.L=L;DCS.px=[...PX];return L.length+PX.size>0;}
const _dcV=[];
function decalPass(){const V=_dcV;V.length=0;for(const o of DCS.L){let p=o,top=o,on=true;for(;p;p=p.parent){if(!p.visible){on=false;break;}top=p;}if(on&&top===scene)V.push(o);}/* (shown, and still in the town: an event's art taken away since the scan is left out) */
  if(V.length){DCL.children=V;renderer.render(DCL,camera);}
  if(DCS.px.length){V.length=0;for(const x of DCS.px)if(x.userData.pool.n>0){x.visible=true;V.push(x);}if(V.length){DCL.children=V;renderer.render(DCL,camera);}for(const x of V)x.visible=false;}DCL.children=[];}
const FLV=new THREE.Scene(),FLF=new THREE.Scene(),FLK=new THREE.Scene();for(const f of [FLV,FLF,FLK]){f.matrixWorldAutoUpdate=false;f.autoUpdate=false;}FLV.overrideMaterial=maskFlatV;FLF.overrideMaterial=maskFlat;FLK.overrideMaterial=maskInk;/* (Nuit claire's white-all-over figures: figFlat) */
/* (2026-12-28, light graphics: nobody but Miko was in the mask, so people were orange in Nuit claire, yellow or grey in Storybook) the crowd and the herds are drawn into it by a stand-in, straight from their own shape
   (chars2d.js, people.js). When that came first, before the shape's buffers were made, three.js kept an empty set of bindings for that shape and that shader for good, and a fresh material with the same shader got the
   same empty set. A new mark on the shape's positions makes three bind them again: a few calls, twice soon after a load, then every 5 s */
function mkBind(o,now){if(o.geometry.drawRange.count!==0||!o.parent)return;for(const q of o.parent.children){const g=q!==o&&q.isMesh&&q.visible&&q.geometry,a=g&&g.attributes.position;if(!a||a.isInterleavedBufferAttribute)continue;const u=g.userData;if(now>(u.mkT||0)){u.mkN=(u.mkN||0)+1;u.mkT=now+(u.mkN<3?1500:5000);a.data={};}}}
function maskScene(){const now=performance.now(),R=FIG.roots(),nu=INKL();if(now>MSK.t||R.length!==MSK.n||nu!==MSK.nu){MSK.t=now+500;MSK.n=R.length;MSK.nu=nu;
    for(const r of R)r.traverse(o=>{if(!o.userData.noFig)o.layers.enable(1);});
    /* (2026-12-27, the owner: "make white the default") whatever has bones is somebody: in the mask and white all over without being told to, wherever it was made. Only what is marked noFig stays out (glasses, props), and the eyes stay ink */if(!S.noWhiteAll)scene.traverse(o=>{if(o.isMesh&&o.layers.mask===2)mkBind(o,now);if(!o.isSkinnedMesh||o.userData.noFig||(o.layers.mask&2)&&(o.layers.mask&112))return;o.layers.enable(1);figFlat(o);});
    const L=[],LV=[],LF=[],LK=[];for(const o of scene.children){if(o.isLight)continue;let hit=0;o.traverse(q=>{if(hit!==15&&(q.isMesh||q.isPoints||q.isLine||q.isSprite)){const m=q.layers.mask;if(m&2)hit|=1;if(m&16)hit|=2;if(m&32)hit|=4;if(m&64)hit|=8;}});if(hit&1)L.push(o);if(nu){if(hit&2)LV.push(o);if(hit&4)LF.push(o);if(hit&8)LK.push(o);}}MSC.children=L;FLV.children=LV;FLF.children=LF;FLK.children=LK;}
  return MSC;}
/* one material drawn both instanced and plain (the port track and its sleepers, the crossing's posts and arms, a few models): three keeps one
   program state per material, so each switch re-derived the program key (~8 a frame, ~0.3 ms). The instanced ones get a twin of their own,
   kept in step (colour, emissive, opacity, map, visible) every frame. Scanned every 5 s. S.noInstSplit: off */
const ISP={t:0,tw:new Map()};
function instSplit(){const T=ISP.tw;if(S.noInstSplit){if(T.size){scene.traverse(o=>{if(o.userData._isp){o.material=o.userData._isp;delete o.userData._isp;}});T.clear();}return;}
  for(const [m,c] of T){if(c.color&&m.color)c.color.copy(m.color);if(c.emissive&&m.emissive)c.emissive.copy(m.emissive);c.opacity=m.opacity;c.visible=m.visible;if(c.map!==m.map){c.map=m.map;c.needsUpdate=true;}if(c.emissiveIntensity!==undefined)c.emissiveIntensity=m.emissiveIntensity;if(c._v!==m.version){c._v=m.version;c.needsUpdate=true;}}
  const now=performance.now();if(now<ISP.t)return;ISP.t=now+5000;const plain=new Set(),inst=[];
  scene.traverse(o=>{const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||o.isSkinnedMesh)return;signNote(o,m);if(o.isInstancedMesh)inst.push(o);else plain.add(m);});
  for(const o of inst){const m=o.material;if(!plain.has(m)||m.isShaderMaterial||m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)continue;/* (a material with a compile hook of its own may keep its shader: left alone) */let c=T.get(m);if(!c){try{c=m.clone();}catch(e){continue;}c.onBeforeCompile=m.onBeforeCompile;if(Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'))c.customProgramCacheKey=m.customProgramCacheKey;c._v=m.version;T.set(m,c);}
    o.userData._isp=m;o.material=c;}}
function staticRestore(){const H=OCM.h;for(let i=0;i<H.length;i+=2)H[i].layers.mask=H[i+1];H.length=0;for(const o of SC.hid)o.visible=true;for(const o of SC.pass)o.frustumCulled=true;SC.hid.length=0;SC.pass.length=0;}
export function renderFrame(){if(VIBE.fps){const now=performance.now();if(now-lastRF<1000/VIBE.fps-2)return;lastRF=now;}/* (SILENT FILM: the picture itself holds each frame) */if(NATL.pre)NATL.pre();/* (2026-12-21: the trees' shade map, naturelight.js) */lpRender();syncCurve();lpBind();updateCurveFit();occPoll();HIZU.uHiZI.value.x=OC.ok&&HIZU.uHiZ.value?1:0;HIZU.uHiZI.value.w=OC.slack+(OC.mv||0)*30;camera.updateMatrixWorld();HIZU.uInvVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).invert();
  freezeStatic();instSplit();occAim();tinyCull();portalSet();staticCull();emptyCull();occNests();renderer.setRenderTarget(sceneRT);PT.live=PT.on;renderer.render(scene,camera);PT.live=false;OB.live=false;OC.box=OB.n;portalRestore();occCapture();
  // figure mask: characters only, flat white, with their own depth to test against the scene. Only the styles that outline
  // figures read it; the scene's matrices were just brought up to date by the main pass, so this pass skips that walk
  {const u=compMat.uniforms;u.tanH.value=Math.tan(camera.fov*Math.PI/360);u.camRot.value.setFromMatrix4(camera.matrixWorld);u.camPos.value.copy(camera.position);
    u.sunW.value.copy(moonL.position).normalize();_sunP.copy(camera.position).addScaledVector(u.sunW.value,1000).project(camera);u.sunUV.value.set(_sunP.x*0.5+0.5,_sunP.y*0.5+0.5);camera.getWorldDirection(_sunF);u.sunOn.value=_sunF.dot(u.sunW.value)>0.05&&Math.abs(_sunP.x)<1.6&&Math.abs(_sunP.y)<1.6?1:0;
    {const fd=_sunF.dot(u.sunW.value);u.gold.value.y=u.sunUV.value.x;u.gold.value.z=Math.min(u.sunUV.value.y,1.4);u.gold.value.w=fd>0?Math.min(1,fd*1.6):0;if(fd<=0)u.gold.value.y=u.gold.value.z=-9;}}/* (the golden hour's haze: from the sun's side, only when the view faces it) */
  const nK=!!FLATK.fn&&!!S.indoor&&!S.noKeep&&compMat.uniforms.mode.value!==38;compMat.uniforms.kpOn.value=nK?1+(S.dayK||0):0;
  const nF=compMat.uniforms.figA.value>0.01||VIBE.mask||nK/* (whoever stands before them stays the look's) */,nS=!S.noSignKeep,nC=nfLive(),nD=decalOn()&&decalScan();compMat.uniforms.sgK.value=nS?SIGNMASK.k:0;/* (nC: a TV or a painting in view, drawn clear: nfPass) */
  if(nF||nS||nC||nD||nK){const ms=!nF?null:S.noMaskScene?scene:maskScene();if(ms===scene){for(const r of FIG.roots())r.traverse(o=>{if(!o.userData.noFig)o.layers.enable(1);});maskLights();}
  const cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha(),fg=scene.fog,bg=scene.background;renderer.setClearColor(0x000000,1);scene.overrideMaterial=maskMat;scene.fog=null;scene.background=null;camera.layers.set(1);
  scene.matrixWorldAutoUpdate=false;renderer.setRenderTarget(maskRT);renderer.clear();if(ms===scene)renderer.render(scene,camera);else if(ms){MSC.overrideMaterial=maskMat;renderer.render(MSC,camera);}
  if(ms&&INKL()&&(FLV.children.length||FLF.children.length||FLK.children.length)){const ac=renderer.autoClear;renderer.autoClear=false;if(FLV.children.length){camera.layers.set(4);renderer.render(FLV,camera);}if(FLF.children.length){camera.layers.set(5);renderer.render(FLF,camera);}if(FLK.children.length){camera.layers.set(6);renderer.render(FLK,camera);}renderer.autoClear=ac;camera.layers.set(1);}/* (Nuit claire: its 3D people and animals over again, red, white all over: figFlat) */scene.matrixWorldAutoUpdate=true;
  camera.layers.set(0);const acM=renderer.autoClear;renderer.autoClear=false;if(ms&&RMASK.fn&&!S.noRoomWhite)RMASK.fn(renderer,camera);if(ms||TODS.look==='ten'&&TENU.tnK.value.w>0.02)for(const f of MASKX)f(renderer,camera);/* (the people behind the shops' glass: rooms.js; the New tab's looks: only the trail) */if(nD)decalPass();/* (the flat painted things, a quarter green, behind any figure nearer: dcl) *//* (2026-12-01: the signs and the clear things draw over the figures already in the mask: an auto clear here wiped them, so Nuit claire's white figures and Miko lost their white whenever a sign was in view) */if(nS&&SIGNMASK.m.length){SGN.children=SIGNMASK.m;renderer.render(SGN,camera);SGN.children=[];}if(nS&&!S.noAllSigns)signPass();/* (then the signs, in green, behind any figure nearer: sgKeep) */if(nK)FLATK.fn(renderer,camera);
  if(nC){NFM.children=NF_LIVE;renderer.render(NFM,camera);NFM.children=[];}/* (and the clear things, in blue, the same way: nfMat) */renderer.autoClear=acM;
  scene.overrideMaterial=null;scene.fog=fg;scene.background=bg;renderer.setClearColor(cc,ca);}
  tinyRestore();staticRestore();emptyRestore();aoPass();
  let src=sceneRT;if(WET_U.value>0.004&&(!S.indoor||S.vibeOut)&&GROUND_ID.tex){wetMat.uniforms.tS.value=sceneRT.texture;wetMat.uniforms.tId.value=GROUND_ID.tex;postQuad.material=wetMat;renderer.setRenderTarget(wetRT);renderer.render(postScene,postCam);src=wetRT;}/* (rain: the wet ground, under every look) */
  {const u=brightMat.uniforms.day;u.value+=(Math.max(VIBE.day?1:0,S.dayK||0)-u.value)*0.08;FLATU.uBloom.value=u.value;}/* (the figures keep under the threshold: chars2d.js) *//* (eased: a look switched by day doesn't snap its glow) */
  postQuad.material=brightMat;brightMat.uniforms.t.value=src.texture;renderer.setRenderTarget(blA);renderer.render(postScene,postCam);
  const bw=blA.width,bh=blA.height;postQuad.material=blurMat;
  for(let i=0;i<2;i++){
    blurMat.uniforms.t.value=blA.texture;blurMat.uniforms.dir.value.set((1+i)/bw,0);renderer.setRenderTarget(blB);renderer.render(postScene,postCam);
    blurMat.uniforms.t.value=blB.texture;blurMat.uniforms.dir.value.set(0,(1+i)/bh);renderer.setRenderTarget(blA);renderer.render(postScene,postCam);
  }
  {const N=NATU,on=N.natK.value.y>0.001&&N.natC.value.w>0.004&&compMat.uniforms.sunOn.value>0.5&&compMat.uniforms.mode.value<99.5;N.natS.value.z=on?1:0;/* (2026-12-21, the owner: "volumetric lighting through the trees": the sun's shafts, a quarter size, into the glow's spare target: rayMat) */
    if(on){const u=rayMat.uniforms;u.tS.value=src.texture;u.tD.value=sceneRT.depthTexture;u.sunUV.value.copy(compMat.uniforms.sunUV.value);u.asp.value=view.W/view.H;u.cnear.value=camera.near;u.cfar.value=camera.far;postQuad.material=rayMat;renderer.setRenderTarget(blB);renderer.render(postScene,postCam);N.tRay.value=blB.texture;NATL.rayRT=blB;}}
  postQuad.material=compVar(compMat.uniforms.mode.value>299.5?TENM.m||TENM.make():compMat.uniforms.mode.value>199.5?ogMat:compMat.uniforms.mode.value>119.5?labMat2:compMat.uniforms.mode.value>99.5?labMat:compMat);/* (a Lab look: its own compositor) */compMat.uniforms.tS.value=src.texture;compMat.uniforms.tB.value=blA.texture;compMat.uniforms.tD.value=sceneRT.depthTexture;compMat.uniforms.tM.value=maskRT.texture;compMat.uniforms.tMD.value=maskRT.depthTexture;compMat.uniforms.px.value.set(1/sceneRT.width,1/sceneRT.height);compMat.uniforms.cnear.value=camera.near;compMat.uniforms.cfar.value=camera.far;
  const cfx=S.carnFx?S.carnFx.rt():null;/* (2026-12-24, the carnival, the owner: "a sorta vibrant saturation boost effect with all the colors": inside the fair the finished picture goes to carnfx.js's target, and its one pass brings it to the screen; null everywhere else) */
  const mfx=S.motionFx?S.motionFx.rt():null,out=mfx||cfx;/* (2026-12-29, the owner: "a small amount of motion blur": motionblur.js; null while the camera rests) */
  const px=view.oW!==view.pW,aa=!px&&!S.noAA&&AAM[compMat.uniforms.mode.value]&&!Q.low;if(aa&&(aaRT.width!==view.oW||aaRT.height!==view.oH))aaRT.setSize(view.oW,view.oH);renderer.setRenderTarget(px?pxRT:aa?aaRT:out);renderer.render(postScene,postCam);
  if(aa){aaMat.uniforms.px.value.set(1/view.oW,1/view.oH);postQuad.material=aaMat;renderer.setRenderTarget(out);renderer.render(postScene,postCam);}
  if(px){postQuad.material=pxMat;renderer.setRenderTarget(out);renderer.render(postScene,postCam);}/* (a pixel look, enlarged square) */
  if(mfx)S.motionFx.draw(cfx);
  if(cfx)S.carnFx.draw();
  if(nC)nfPass();
  ovlPass();/* (the way crystals, over it all: nav.js) */
  if(S.postDraw)S.postDraw();/* (over everything: pickline.js, the line round the thing X would use) */
}

// ---------------------------------------------------------------- the curved world's water (TINY PLANET, its inside-out flip, SNOW GLOBE)
/* the curve bends vertices, so whatever is drawn with long flat triangles stays straight while the town rolls away under it: the river is one 40 km
   sheet of four corners (it vanished, and inside-out it hung overhead as a black lid), a cruise ship's decks are 230 m boxes (they parted from the
   hull), a wake is one 60 m quad. While the world is curved, the river, the boats and the ships swap to finely cut copies (cut once, kept: only
   their positions stay in memory once uploaded), and swap back the moment it's flat again. */
const CF={on:false,busy:false,next:0,sw:[],river:null,rgeo:null,rpos:null,P:40000/1778,cache:new WeakMap(),KB:null};
const CUT_L=2.5;/* metres: the longest edge left (a straight edge sags curve × (L/2)² off the bend: ~1 cm) */
const _cm4=new THREE.Matrix4();
function cuttable(o){const g=o.geometry;if(!g||o.isSkinnedMesh||g.userData.freed||(g.morphAttributes&&Object.keys(g.morphAttributes).length)||!g.attributes.position)return false;
  for(const k in g.attributes){const a=g.attributes[k];if(!a.isBufferAttribute||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.normalized||a.usage!==THREE.StaticDrawUsage||a.array.length<a.count*a.itemSize)return false;}return true;}
/* a box, plane or cylinder exactly as three made it (not moved, uvs untouched) can simply be rebuilt with more segments */
function canon(g){if(!/^(Box|Plane|Cylinder)Geometry$/.test(g.type)||!g.parameters)return false;const p=g.parameters,T=THREE[g.type];
  const r=g.type==='BoxGeometry'?new T(p.width,p.height,p.depth,p.widthSegments,p.heightSegments,p.depthSegments):g.type==='PlaneGeometry'?new T(p.width,p.height,p.widthSegments,p.heightSegments):new T(p.radiusTop,p.radiusBottom,p.height,p.radialSegments,p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength);
  const a=g.attributes.position.array,b=r.attributes.position.array,u=g.attributes.uv;let ok=a.length===b.length;for(let i=0;ok&&i<a.length;i+=7)if(Math.abs(a[i]-b[i])>1e-4)ok=false;
  if(ok&&u){const v=r.attributes.uv.array;if(u.array.length!==v.length)ok=false;for(let i=0;ok&&i<v.length;i+=5)if(Math.abs(u.array[i]-v[i])>1e-4)ok=false;}r.dispose();return ok;}
function paramCut(g,s){const p=g.parameters,n=v=>Math.min(96,Math.max(1,Math.ceil(Math.abs(v)*s/CUT_L)));
  if(g.type==='BoxGeometry'){const a=Math.max(p.widthSegments,n(p.width)),b=Math.max(p.heightSegments,n(p.height)),c=Math.max(p.depthSegments,n(p.depth));return a===p.widthSegments&&b===p.heightSegments&&c===p.depthSegments?null:new THREE.BoxGeometry(p.width,p.height,p.depth,a,b,c);}
  if(g.type==='PlaneGeometry'){const a=Math.max(p.widthSegments,n(p.width)),b=Math.max(p.heightSegments,n(p.height));return a===p.widthSegments&&b===p.heightSegments?null:new THREE.PlaneGeometry(p.width,p.height,a,b);}
  const h=Math.max(p.heightSegments,n(p.height));return h===p.heightSegments?null:new THREE.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,p.radialSegments,h,p.openEnded,p.thetaStart,p.thetaLength);}
/* anything else: each triangle cut into an N×N grid, N set by its longest edge; the vertices on each edge snap to that edge's own count, so the
   triangle next door (which shares the edge, so the count) meets it vertex for vertex: no cracks (the snapped ones leave harmless slivers) */
function gridCut(src,maxL){const ix=src.index?src.index.array:null,P=src.attributes.position.array,names=Object.keys(src.attributes),A=names.map(k=>src.attributes[k]),nV=ix?src.index.count:src.attributes.position.count;
  const vi=t=>ix?ix[t]:t,el=(a,b)=>{const x=P[a*3]-P[b*3],y=P[a*3+1]-P[b*3+1],z=P[a*3+2]-P[b*3+2];return Math.sqrt(x*x+y*y+z*z);},sg=L=>Math.max(1,Math.ceil(L/maxL));
  let tot=0;for(let t=0;t+2<nV;t+=3){const a=vi(t),b=vi(t+1),c=vi(t+2),N=Math.max(sg(el(a,b)),sg(el(b,c)),sg(el(c,a)));tot+=N*N;}
  if(tot<=Math.floor(nV/3))return null;if(tot>200000)return gridCut(src,maxL*Math.sqrt(tot/200000)*1.05);/* (a cap: a huge mesh is cut coarser) */
  const out=A.map(a=>new Float32Array(tot*3*a.itemSize)),g=new THREE.BufferGeometry();let o=0;
  const put=(a,b,c,wa,wb,wc)=>{for(let k=0;k<A.length;k++){const s=A[k].itemSize,ar=A[k].array,d=out[k],oo=o*s;for(let e=0;e<s;e++)d[oo+e]=ar[a*s+e]*wa+ar[b*s+e]*wb+ar[c*s+e]*wc;}o++;};
  const vert=(a,b,c,i,j,N,nab,nbc,nca)=>{let t;if(j===0){t=Math.round(i/N*nab)/nab;put(a,b,c,1-t,t,0);}else if(i===0){t=Math.round(j/N*nca)/nca;put(a,b,c,1-t,0,t);}else if(i+j===N){t=Math.round(j/N*nbc)/nbc;put(a,b,c,0,1-t,t);}else put(a,b,c,(N-i-j)/N,i/N,j/N);};
  const groups=src.groups.length?src.groups:[{start:0,count:nV,materialIndex:0}];
  for(const gr of groups){const s0=o;for(let t=gr.start;t+2<Math.min(gr.start+gr.count,nV);t+=3){const a=vi(t),b=vi(t+1),c=vi(t+2),nab=sg(el(a,b)),nbc=sg(el(b,c)),nca=sg(el(c,a)),N=Math.max(nab,nbc,nca);
      for(let j=0;j<N;j++)for(let i=0;i<N-j;i++){vert(a,b,c,i,j,N,nab,nbc,nca);vert(a,b,c,i+1,j,N,nab,nbc,nca);vert(a,b,c,i,j+1,N,nab,nbc,nca);if(i+j<N-1){vert(a,b,c,i+1,j,N,nab,nbc,nca);vert(a,b,c,i+1,j+1,N,nab,nbc,nca);vert(a,b,c,i,j+1,N,nab,nbc,nca);}}}
    if(src.groups.length)g.addGroup(s0,o-s0,gr.materialIndex);}
  names.forEach((k,i)=>g.setAttribute(k,new THREE.BufferAttribute(out[i].subarray(0,o*A[i].itemSize),A[i].itemSize)));
  const N=g.attributes.normal;if(N){const n=N.array;for(let i=0;i<n.length;i+=3){const l=1/(Math.sqrt(n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2])||1);n[i]*=l;n[i+1]*=l;n[i+2]*=l;}}
  fastSphere(g);return g;}
function fit(o){if(!CF.on||!o.isMesh||o.userData._flatGeo||!cuttable(o))return;const g=o.geometry;let cg=CF.cache.get(g);
  if(cg===undefined){let s=o.matrixWorld.getMaxScaleOnAxis();if(o.isInstancedMesh&&o.count){o.getMatrixAt(0,_cm4);s*=_cm4.getMaxScaleOnAxis();}s=Math.max(s,1e-3);
    cg=canon(g)?paramCut(g,s):gridCut(g,CUT_L/s);if(cg){cg.userData.cut=true;for(const k in cg.attributes)if(k!=='position')cg.attributes[k].onUpload(_freeArr);}CF.cache.set(g,cg||null);}
  if(cg){o.userData._flatGeo=g;o.geometry=cg;CF.sw.push(o);}}
/* the river while curved: a disc of rings round the camera (fine underfoot, coarse far off), following it in steps of the ripple map's own period
   so the ripples never slide */
function riverGrid(){const R=[0];let r=0,st=1.2;while(r<20000){r+=st;st*=1.06;R.push(r);}const S=128,nr=R.length,nv=1+(nr-1)*S,pos=new Float32Array(nv*3),uv=new Float32Array(nv*2),nor=new Float32Array(nv*3),idx=[];
  uv[0]=uv[1]=0.5;for(let v=0;v<nv;v++)nor[v*3+2]=1;
  for(let k=1;k<nr;k++)for(let s=0;s<S;s++){const v=1+(k-1)*S+s,a=s/S*TAU,x=Math.cos(a)*R[k],y=Math.sin(a)*R[k];pos[v*3]=x;pos[v*3+1]=y;uv[v*2]=x/40000+0.5;uv[v*2+1]=y/40000+0.5;
    const s1=(s+1)%S;if(k===1)idx.push(0,v,1+s1);else{const p0=1+(k-2)*S+s,p1=1+(k-2)*S+s1,v1=1+(k-1)*S+s1;idx.push(p0,v,v1,p0,v1,p1);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);g.boundingSphere=new THREE.Sphere(new V3(),20000);g.userData.cut=true;return g;}
/* the canals (their own sheets, colours freed after upload): rebuilt from their positions, flat, uv as world.js gave them (x/22.5, z/22.5) */
function canalCut(o){const g=o.geometry,p=g.attributes.position.array,ix=g.index?g.index.array:null;if(!ix||o.userData._flatGeo)return;let cg=CF.cache.get(g);
  if(cg===undefined){const t=new THREE.BufferGeometry(),n=new Float32Array(p.length),uv=new Float32Array(p.length/3*2);for(let i=0;i<p.length/3;i++){n[i*3+1]=1;uv[i*2]=p[i*3]/22.5;uv[i*2+1]=p[i*3+2]/22.5;}
    t.setAttribute('position',new THREE.BufferAttribute(p,3));t.setAttribute('normal',new THREE.BufferAttribute(n,3));t.setAttribute('uv',new THREE.BufferAttribute(uv,2));t.setIndex(new THREE.BufferAttribute(ix,1));
    cg=gridCut(t,CUT_L);if(cg){cg.userData.cut=true;for(const k in cg.attributes)if(k!=='position')cg.attributes[k].onUpload(_freeArr);}CF.cache.set(g,cg||null);}
  if(cg){o.userData._flatGeo=g;o.geometry=cg;CF.sw.push(o);}}
const _cv=new V3();
async function fitScan(){if(CF.busy)return;CF.busy=true;try{const [W,Sl,B]=await Promise.all([import('./world.js'),import('./sailing.js'),import('./boats.js')]);if(!CF.on)return;
    const bg=new Set();try{const K=B.boatKits();for(const k in K){bg.add(K[k].body);bg.add(K[k].glow);if(K[k].U){bg.add(K[k].U.body);bg.add(K[k].U.glow);}}}catch(e){}
    const nm=W.WATER.mat&&W.WATER.mat.normalMap,WY=W.WATER_Y,job=[];
    for(const f of W.WATER.shipFX||[])f.g.traverse(o=>job.push([0,o]));for(const b of (Sl.sailingBoats()||[])){b.g.traverse(o=>job.push([0,o]));job.push([0,b.wake]);}
    scene.traverse(o=>{if(!o.isMesh||!o.geometry)return;const g=o.geometry;
      if(!CF.river&&g.type==='PlaneGeometry'&&g.parameters&&g.parameters.width>=20000){CF.river=o;return;}
      if(o===CF.river)return;if(nm&&o.material&&o.material.normalMap===nm){job.push([1,o]);return;}
      if(bg.has(g)){job.push([0,o]);return;}
      /* and whatever else floats: a mesh (with its colours still in memory) standing on the water near its level */
      if(!o.userData._flatGeo&&g.boundingSphere&&!g.userData.freed&&!g.userData.cut){_cv.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);if(Math.abs(_cv.y-WY)<25&&g.boundingSphere.radius<300&&W.maskAt(_cv.x,_cv.z)===W.M.WATER)job.push([0,o]);}});
    const rv=CF.river;if(rv&&CF.on&&!rv.userData._flatGeo){if(!CF.rgeo)CF.rgeo=riverGrid();CF.rpos=rv.position.clone();rv.userData._flatGeo=rv.geometry;rv.geometry=CF.rgeo;}/* (the river first: it is most of what shows) */
    /* the cutting itself in slices of ~6 ms a frame: the first time a curved pair went on, it all ran at once (a 0.15-0.4 s stall) */
    let t0=performance.now();for(const [k,o] of job){if(!CF.on)return;if(o){if(k)canalCut(o);else fit(o);}if(performance.now()-t0>6){await new Promise(r=>setTimeout(r,0));t0=performance.now();}}
  }catch(e){console.warn('[curve] water fit',e);}finally{CF.busy=false;}}
function curveFit(on){if(on===CF.on)return;CF.on=on;if(on){CF.next=0;return;}
  for(const o of CF.sw)if(o.userData._flatGeo){o.geometry=o.userData._flatGeo;delete o.userData._flatGeo;}CF.sw.length=0;
  const rv=CF.river;if(rv&&rv.userData._flatGeo){rv.geometry=rv.userData._flatGeo;delete rv.userData._flatGeo;rv.position.copy(CF.rpos);}}
/* every frame while curved: the river disc follows the camera; every few seconds new boats (Kenney models arrive late) are cut too */
function updateCurveFit(){if(!CF.on)return;const t=performance.now();if(t>CF.next){CF.next=t+4000;fitScan();}
  const rv=CF.river;if(rv&&rv.geometry===CF.rgeo&&CF.rpos){const P=CF.P;rv.position.x=CF.rpos.x+Math.round((camera.position.x-CF.rpos.x)/P)*P;rv.position.z=CF.rpos.z+Math.round((camera.position.z-CF.rpos.z)/P)*P;}}
export const curveFitState=()=>({on:CF.on,swapped:CF.sw.length,river:!!(CF.river&&CF.river.geometry===CF.rgeo)});

// ---------------------------------------------------------------- fast chunked batches
// Transforms template vertices straight into growable typed arrays (no per-prim BufferGeometry).
const TPL=new WeakMap();
function tpl(geo){
  let t=TPL.get(geo);if(t)return t;
  const pa=geo.attributes.position,n=pa.count;
  let idx=geo.index?geo.index.array:null;if(!idx){idx=new Uint32Array(n);for(let i=0;i<n;i++)idx[i]=i;}
  if(!geo.boundingBox)geo.computeBoundingBox();const bb=geo.boundingBox;
  t={pos:pa.array,uv:geo.attributes.uv?geo.attributes.uv.array:null,nor:geo.attributes.normal?geo.attributes.normal.array:null,idx,n,cx:(bb.min.x+bb.max.x)/2,cy:(bb.min.y+bb.max.y)/2,cz:(bb.min.z+bb.max.z)/2,sx:bb.max.x-bb.min.x,sy:bb.max.y-bb.min.y,sz:bb.max.z-bb.min.z};
  TPL.set(geo,t);return t;
}
/* low (Q.weld): the same template with its corners shared (a box 8 vertices, not 24). Only for batches with no uv and no normals, whose
   materials shade flat or not at all, and whose colour and sway are read at the vertex's own position: the same triangles, the same picture,
   a third of the vertices on the GPU (the props' fine and mid tiers were 1.1 GB of a phone's memory) */
const TPLW=new WeakMap(),Q16=v=>Math.min(65535,Math.round(v*8192)),NOQ=v=>v;
/* low: a built chunk in fewer bytes. Under 65,536 vertices its index is 16-bit; a flat-shaded prop chunk whose colours all sit in 0-1 keeps
   them as four bytes (rgb and an opaque alpha, the 4-byte step a GPU wants) instead of twelve. Glows, signs and anything brighter keep floats */
function lean(A,material){if(A.idx instanceof Uint32Array&&A.pos.length/3<65536)A.idx=Uint16Array.from(A.idx);
  const C=A.col,n=C.length/3,K=C instanceof Uint16Array?1/8192:1,f32=()=>{if(K!==1)A.col=Float32Array.from(C,v=>v*K);};
  if(A.uv||A.nor||!material||!material.isMeshLambertMaterial||!material.flatShading)return f32();for(let i=0;i<C.length;i++)if(C[i]*K>1.002||C[i]<0)return f32();
  const c=new Uint8Array(n*4),k=255*K;for(let i=0;i<n;i++){c[i*4]=Math.round(C[i*3]*k);c[i*4+1]=Math.round(C[i*3+1]*k);c[i*4+2]=Math.round(C[i*3+2]*k);c[i*4+3]=255;}A.col=c;
  if(A.sw.every(v=>v===0)){A.sw=null;(material.defaultAttributeValues||(material.defaultAttributeValues={})).sway=[0];}/* (nothing in it sways: no sway array, the shader reads a steady 0) */}
function tplW(geo){let w=TPLW.get(geo);if(w)return w;const t=tpl(geo),P=t.pos,n=t.n,map=new Map(),re=new Uint32Array(n),pos=[];let k=0;
  for(let i=0;i<n;i++){const key=P[i*3]+','+P[i*3+1]+','+P[i*3+2];let j=map.get(key);if(j===undefined){j=k++;map.set(key,j);pos.push(P[i*3],P[i*3+1],P[i*3+2]);}re[i]=j;}
  w=k===n?{...t,uv:null,nor:null}:{...t,pos:new Float32Array(pos),uv:null,nor:null,n:k,idx:Uint32Array.from(t.idx,i=>re[i])};TPLW.set(geo,w);return w;}
const CHUNK=96;
// terrain hook: every primitive is lifted onto the ground at its centre (or an explicit anchor height)
export const TERR={fn:null,anchor:null};
export function ofs(x,z){if(TERR.anchor!==null)return TERR.anchor;return TERR.fn?TERR.fn(x,z):0;}
export const CULLED=[];
/* meshes with spare, coarser index lists for distance (userData.lods: [full, …], lodD: the distances each next one starts at): updateCull picks one */
export const LODS=[];
/* the far city's 1 km tiles: boxes while near (their nearest edge within IMPU.uImpD), a ray-traced quad each past it (world.js buildFarImpostors); both sides judge from the same camera spot */
export const IMP_TILES=[],IMPU={uImpCam:{value:new THREE.Vector3(0,-1e6,0)},uImpD:{value:450}};
/* a chunk's vertices fill blocks of doubling size; a full block is sealed and kept, and build() joins them once into exact arrays
   (growing one array by copying it cost a copy and twice the zero-filling of ~2 GB of street props at load) */
class ChunkBuf{
  constructor(o){this.o=o;this.n=0;this.ni=0;this.done=[];this.c16=!!(Q.weld&&!o.uv&&!o.normal&&!o.single);this.blk(2048,4096);}/* (c16, low: colours gathered as 16-bit, 1/8192 steps up to 8, half the bytes while the town builds) */
  blk(cv,ci){this.cap=cv;this.icap=ci;this.b0=this.n;this.i0=this.ni;this.pos=new Float32Array(cv*3);this.col=this.c16?new Uint16Array(cv*3):new Float32Array(cv*3);this.sw=new Float32Array(cv);
    this.uv=this.o.uv?new Float32Array(cv*2):null;this.nor=this.o.normal?new Float32Array(cv*3):null;this.i16=this.c16&&cv<=65536;this.idx=this.i16?new Uint16Array(ci):new Uint32Array(ci);}/* (i16: a block's indices counted from its own first vertex, 16-bit) */
  grow(nv,ni){const vo=this.n-this.b0+nv>this.cap,io=this.ni-this.i0+ni>this.icap;if(!vo&&!io)return;this.seal();
    this.blk(vo?Math.max(this.c16?Math.min(this.cap*2,65536):this.cap*2,nv):Math.max(this.cap,nv),io?Math.max(this.icap*2,ni):Math.max(this.icap,ni));}/* (only the side that ran out doubles: welded boxes (8 corners, 36 indices) filled the index block while their vertex blocks sat half empty, ~0.7 GB of a phone's load) */
  seal(){const v=this.n-this.b0,i=this.ni-this.i0;if(v||i)this.done.push({pos:this.pos,col:this.col,sw:this.sw,uv:this.uv,nor:this.nor,idx:this.idx,v,i,b0:this.i16?this.b0:0});}
  /* the chunk's exact arrays (what slice(0,n) of one big array gave) */
  pack(drop){this.seal();const B=this.done,n=this.n,ni=this.ni;const one=(k,w,T,cnt)=>{if(!B.length||!B[0][k])return null;const out=new T(cnt*w);let o=0;for(const b of B){const L=(k==='idx'?b.i:b.v)*w;if(k==='idx'&&b.b0){const s=b.idx,d=b.b0;for(let j=0;j<L;j++)out[o+j]=s[j]+d;}else out.set(b[k].subarray(0,L),o);o+=L;}return out;};
    const R={pos:one('pos',3,Float32Array,n),col:one('col',3,this.c16?Uint16Array:Float32Array,n),sw:one('sw',1,Float32Array,n),uv:one('uv',2,Float32Array,n),nor:one('nor',3,Float32Array,n),idx:one('idx',1,Uint32Array,ni)};
    if(drop){this.done=[];this.pos=this.col=this.sw=this.uv=this.nor=this.idx=null;}/* (built: the blocks go now, not when the whole batch is done) */return R;}
  packed(){const A=this.pack();this.done=[{...A,v:this.n,i:this.ni}];this.blk(2048,4096);return A;}/* (the joined arrays stand in for the blocks: geometry() may be asked again) */
}
/* BufferGeometry.computeVertexNormals, the same arithmetic straight on the arrays (each triangle's three normals read before any is
   written back, sums rounded to float32 after every triangle, as three does); anything unusual goes to three's own */
export function fastNormals(g){const P=g.attributes.position,I=g.index;let N=g.attributes.normal;
  if(!P||P.isInterleavedBufferAttribute||P.normalized||P.itemSize!==3||(N&&(N.isInterleavedBufferAttribute||N.normalized||N.itemSize!==3||N.count!==P.count))||(I&&(I.isInterleavedBufferAttribute||I.normalized||I.itemSize!==1||I.count%3))||(!I&&P.count%3)){g.computeVertexNormals();return g;}
  if(!N){N=new THREE.BufferAttribute(new Float32Array(P.count*3),3);g.setAttribute('normal',N);}else N.array.fill(0,0,N.count*3);
  const p=P.array,n=N.array;
  if(I){const ix=I.array,ic=I.count;for(let i=0;i<ic;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;const bx=p[b],by=p[b+1],bz=p[b+2];
      const cx=p[c]-bx,cy=p[c+1]-by,cz=p[c+2]-bz,ax=p[a]-bx,ay=p[a+1]-by,az=p[a+2]-bz;const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax;
      const a0=n[a]+x,a1=n[a+1]+y,a2=n[a+2]+z,b0=n[b]+x,b1=n[b+1]+y,b2=n[b+2]+z,c0=n[c]+x,c1=n[c+1]+y,c2=n[c+2]+z;
      n[a]=a0;n[a+1]=a1;n[a+2]=a2;n[b]=b0;n[b+1]=b1;n[b+2]=b2;n[c]=c0;n[c+1]=c1;n[c+2]=c2;}}
  else for(let i=0,L=P.count*3;i<L;i+=9){const bx=p[i+3],by=p[i+4],bz=p[i+5];const cx=p[i+6]-bx,cy=p[i+7]-by,cz=p[i+8]-bz,ax=p[i]-bx,ay=p[i+1]-by,az=p[i+2]-bz;
      const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax;n[i]=x;n[i+1]=y;n[i+2]=z;n[i+3]=x;n[i+4]=y;n[i+5]=z;n[i+6]=x;n[i+7]=y;n[i+8]=z;}
  for(let i=0,L=N.count*3;i<L;i+=3){const x=n[i],y=n[i+1],z=n[i+2];const s=1/(Math.sqrt(x*x+y*y+z*z)||1);n[i]=x*s;n[i+1]=y*s;n[i+2]=z*s;}
  N.needsUpdate=true;return g;}
/* BufferGeometry.computeBoundingSphere, the same arithmetic in one tight pass over the array (box centre, then the farthest vertex) */
export function fastSphere(g){const a=g.attributes.position.array;let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;const L=g.attributes.position.count*3;
  for(let i=0;i<L;i+=3){const x=a[i],y=a[i+1],z=a[i+2];x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);}
  let cx=0,cy=0,cz=0;if(!(x1<x0||y1<y0||z1<z0)){cx=(x0+x1)*0.5;cy=(y0+y1)*0.5;cz=(z0+z1)*0.5;if(g.boundingBox===null){g.boundingBox=new THREE.Box3();g.boundingBox.min.set(x0,y0,z0);g.boundingBox.max.set(x1,y1,z1);}}let r2=0;
  for(let i=0;i<L;i+=3){const dx=cx-a[i],dy=cy-a[i+1],dz=cz-a[i+2];r2=Math.max(r2,dx*dx+dy*dy+dz*dz);}
  if(g.boundingSphere===null)g.boundingSphere=new THREE.Sphere();g.boundingSphere.center.set(cx,cy,cz);g.boundingSphere.radius=Math.sqrt(r2);return g;}
const _nm=new THREE.Matrix3();
const PTALLY=typeof location!=='undefined'&&/ptally/.test(location.search)?(globalThis.__PTALLY={}):null;
let BDBG=typeof location!=='undefined'&&(location.search.match(/bdbg=(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/)||[]).slice(1).map(Number);if(!BDBG||!BDBG.length)BDBG=null;
/* POOLS (2026-11-30, 60 fps round 2): each batch the town builds at load keeps its chunks' vertices in one GPU buffer of its own (written
   as each chunk is made; the chunk's own arrays go at once, its positions and index kept for the camera's walls and the rays, as before).
   The chunks stay what they were for everything else (their spheres, their draw distances, the view tests, the portal, tiny and empty
   culls); only the drawing changes: each scene pass, the batch's chunks that would be drawn are drawn by one stand-in mesh, in one
   multi-draw (nearest first), instead of one draw call each (~190 at Place Jacques-Cartier, a third of the frame's draws). Same
   material, same program, same triangles. Opaque batches only (a see-through one is drawn in order); desktop only (the phone's lean
   formats differ). ?nopool: off (load time: a pooled chunk has no arrays left to draw by itself) */
const POOL={list:[],hid:[],cur:null,ok:false,ext:null};
{const gl=renderer.getContext();POOL.ext=gl.getExtension('WEBGL_multi_draw');POOL.ok=!!POOL.ext&&!Q.weld&&renderer.capabilities.isWebGL2&&!/[?&]nopool/.test(location.search);
  if(POOL.ok){const de=gl.drawElements.bind(gl);gl.drawElements=function(m,c,t,o){const P=POOL.cur;if(P){POOL.cur=null;if(P.n)POOL.ext.multiDrawElementsWEBGL(m,P.cnt,0,t,P.off,0,P.n);return;}return de(m,c,t,o);};}}
const PW={position:3,color:3,sway:1,uv:2,normal:3,snowc:3},PA={position:'pos',color:'col',sway:'sw',uv:'uv',normal:'nor'};
function poolNew(B,material,order,name){if(!POOL.ok||!_early||B.o.single||!material||Array.isArray(material)||material.transparent||B.chunks.size<2)return null;
  let NV=0,NI=0;for(const c of B.chunks.values()){NV+=c.n;NI+=c.ni;}if(!NV||!NI)return null;
  const gl=renderer.getContext(),keys=['position','color','sway'].concat(B.o.uv?['uv']:[],B.o.normal?['normal']:[]),buf={};gl.bindVertexArray(null);
  for(const k of keys){buf[k]=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf[k]);gl.bufferData(gl.ARRAY_BUFFER,NV*PW[k]*4,gl.STATIC_DRAW);}
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,NI*4,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);renderer.resetState();
  return {mat:material,order,name,keys,buf,ib,NV,NI,v:0,i:0,m:[],r:[],n:0,px:null};}
/* (2026-12-29) a chunk is 96 m across: with the lens in the middle of one, all of it was drawn, what lay behind and beside too. Its triangles sorted into 24 m squares (each keeps its order), so
   poolSet asks for each square by itself. c: off, count, middle x y z, half x y z of each. S.noSub: whole chunks */
function chunkCells(P,I,size=24){const T=I.length/3|0;if(T<1200)return null;const cell=new Map(),K=new Uint16Array(T),n=[];
  for(let t=0;t<T;t++){const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,k=(Math.floor((P[a]+P[b]+P[c])/3/size)+2048)*4096+Math.floor((P[a+2]+P[b+2]+P[c+2])/3/size)+2048;let i=cell.get(k);if(i===undefined){cell.set(k,i=cell.size);n.push(0);if(i>600)return null;}K[t]=i;n[i]++;}
  const N=n.length;if(N<2)return null;const at=new Int32Array(N),c=new Float32Array(N*8),x0=new Float32Array(N*6);let o=0;for(let i=0;i<N;i++){at[i]=o;c[i*8]=o*3;c[i*8+1]=n[i]*3;o+=n[i];for(let k=0;k<3;k++){x0[i*6+k]=1e9;x0[i*6+3+k]=-1e9;}}
  const J=new Uint32Array(I.length);for(let t=0;t<T;t++){const i=K[t],q=at[i]++*3;for(let v=0;v<3;v++){const a=I[t*3+v];J[q+v]=a;for(let k=0;k<3;k++){const p=P[a*3+k];if(p<x0[i*6+k])x0[i*6+k]=p;if(p>x0[i*6+3+k])x0[i*6+3+k]=p;}}}
  for(let i=0;i<N;i++)for(let k=0;k<3;k++){c[i*8+2+k]=(x0[i*6+k]+x0[i*6+3+k])/2;c[i*8+5+k]=(x0[i*6+3+k]-x0[i*6+k])/2+0.01;}return {I:J,c};}
function poolPut(P,A,mesh,freeAll){const n=A.pos.length/3,I=A.idx;if(!I||P.v+n>P.NV||P.i+I.length>P.NI)return false;for(const k of P.keys){const a=A[PA[k]];if(!a||a.constructor!==Float32Array||a.length!==n*PW[k])return false;}
  const gl=renderer.getContext();gl.bindVertexArray(null);for(const k of P.keys){gl.bindBuffer(gl.ARRAY_BUFFER,P.buf[k]);gl.bufferSubData(gl.ARRAY_BUFFER,P.v*PW[k]*4,A[PA[k]]);}
  const R=new Uint32Array(I.length),sb=chunkCells(A.pos,I);(P.sb||(P.sb=[])).push(sb&&sb.c);const IS=sb?sb.I:I;for(let j=0;j<I.length;j++)R[j]=IS[j]+P.v;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,P.ib);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,P.i*4,R);gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);renderer.resetState();
  mesh.userData.pool=P;P.m.push(mesh);P.r.push(P.i*4,I.length);(P.vr||(P.vr=[])).push(P.v,n);/* (where its vertices lie: sunmap.js reads them back for the sun's shadows) */P.v+=n;P.i+=I.length;
  const g=mesh.geometry;g.userData.freed=true;g.userData.pooled=true;for(const k in g.attributes)if(freeAll||!_keepCPU.has(k))_freeArr.call(g.attributes[k]);if(freeAll){if(g.index)_freeArr.call(g.index);mesh.raycast=()=>{};}
  return true;}
function poolDone(P){if(!P.m.length){const gl=renderer.getContext();for(const k of P.keys)gl.deleteBuffer(P.buf[k]);gl.deleteBuffer(P.ib);return;}const gl=renderer.getContext(),g=new THREE.BufferGeometry();
  for(const k of P.keys)g.setAttribute(k,new THREE.GLBufferAttribute(P.buf[k],gl.FLOAT,PW[k],4,P.NV));g.setIndex(new THREE.GLBufferAttribute(P.ib,gl.UNSIGNED_INT,1,4,P.NI));
  g.boundingSphere=new THREE.Sphere(new V3(),1e7);g.userData.freed=true;const px=new THREE.Mesh(g,P.mat);px.name=(P.name||'')+':pool';px.frustumCulled=false;px.matrixAutoUpdate=false;px.visible=false;if(P.order!==undefined)px.renderOrder=P.order;
  Object.assign(px.userData,{noTiny:true,freeAll:true,noOcc:true,pool:P});px.raycast=()=>{};px.onBeforeRender=()=>{POOL.cur=P;};px.onAfterRender=()=>{POOL.cur=null;};
  scene.add(px);P.px=px;const N=P.pt?P.pt.li.length:P.m.length+(P.sb?P.sb.reduce((a,c)=>a+(c?c.length/8:0),0):0);P.cnt=new Int32Array(N);P.off=new Int32Array(N);P.d=new Float64Array(N);P.o=[];if(P.pt)P.ord=new Int32Array(N);POOL.list.push(P);}
/* each pass over the scene: the chunks that would draw sit out, their stand-in draws them (whoever owns .visible keeps it) */
const _psF=new THREE.Frustum(),_psM=new THREE.Matrix4();
function poolSet(cam){const L=cam.layers.mask,cp=cam.position;/* (60 fps round 4: each chunk tested against the view too, as three did before the pools: ~55% of the chunks drawn at the Place Jacques-Cartier were behind or beside the camera; S.poolAll: every chunk in range, as before) */
  const fv=!VIBE.curve&&!S.poolAll;if(fv)_psF.setFromProjectionMatrix(_psM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const pl=_psF.planes;
  for(const P of POOL.list){P.n=0;const o=P.o;o.length=0;
    for(let j=0,M=P.m,N=M.length;j<N;j++){const m=M[j];if(!m.visible||!(m.layers.mask&L)||m.parent!==scene||(P.pt&&m.userData._flatGeo))continue;const s=m.geometry.boundingSphere,c=s.center;m.visible=false;POOL.hid.push(m);
      if(fv&&!P.pt){let out=false;for(let k=0;k<6;k++){const pn=pl[k].normal;if(pn.x*c.x+pn.y*c.y+pn.z*c.z+pl[k].constant<-s.radius){out=true;break;}}if(out)continue;}/* (out of view: hidden for this pass all the same, so three never draws it by itself) */
      const dx=c.x-cp.x,dy=c.y-cp.y,dz=c.z-cp.z;P.d[j]=dx*dx+dy*dy+dz*dz;o.push(j);}
    if(o.length>1)o.sort((a,b)=>P.d[a]-P.d[b]);/* (nearest first: the GPU's early depth test, as three's own order gave) */
    if(P.pt){gpSet(P,o,cam);continue;}
    const main=cam===camera&&OB.live,ON=main?P.on||(P.on=new Uint8Array(P.cnt.length)):null,OG=main?P.og||(P.og=new Uint16Array(P.cnt.length)):null;if(!P.s0){P.s0=new Int32Array(P.m.length);let a=P.m.length;P.m.forEach((m,j)=>{P.s0[j]=a;a+=P.sb&&P.sb[j]?P.sb[j].length/8:0;});}
    let n=0,end=-1;const cut=fv&&!S.noSub;for(let q=0;q<o.length;q++){const j=o[q],r0=P.r[j*2],C=P.sb&&P.sb[j];if(main){const b=P.m[j].geometry.boundingBox;if(b&&occTwice(occBox(b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z),ON,OG,j))continue;}
      if(!C||!cut){P.off[n]=r0;P.cnt[n++]=P.r[j*2+1];end=-1;continue;}const s0=P.s0[j];
      for(let i=0,L=C.length/8;i<L;i++){const a=i*8,x=C[a+2],y=C[a+3],z=C[a+4],hx=C[a+5],hy=C[a+6],hz=C[a+7];let out=false;for(let k=0;k<5;k++){const pn=pl[k].normal;if(pn.x*x+pn.y*y+pn.z*z+pl[k].constant<-(Math.abs(pn.x)*hx+Math.abs(pn.y)*hy+Math.abs(pn.z)*hz)){out=true;break;}}if(out)continue;
        if(main&&occTwice(occBox(x-hx,y-hy,z-hz,x+hx,y+hy,z+hz),ON,OG,s0+i))continue;const of=r0+C[a]*4;if(of===end)P.cnt[n-1]+=C[a+1];else{P.off[n]=of;P.cnt[n++]=C[a+1];}end=of+C[a+1]*4;}}/* (neighbours that both show go as one) */
    P.n=n;P.px.visible=n>0;}}
/* THE GROUND POOLED (60 fps round 3, 2026-11-30): the ground (world.js buildGround: ~100 meshes of one Phong material, 128 m tiles merged
   2x2 or 4x4 to save draws, 50-70 drawn at the Place Jacques-Cartier, ~600k triangles: the frame's biggest single cost in vertices) drawn as
   one multi-draw, as the batches are. With draws free, each 128 m tile is its own range again: tested against the view on its own (a merged
   512 m mesh was drawn whole for a corner in view) and at its own distance LOD (full, every 2nd, every 4th row, at the same distances as
   before, measured from the tile's middle: the merged mesh kept its whole 512 m at full detail while its middle was near). Same vertices, same
   material and program. The meshes keep their own geometry for everything else (camera walls, rays, the merged mesh's view test first).
   A: per mesh {pos,nor,uv,lodD,parts:[{c:[x,y,z],r,base,lods:[full,lod2|null,lod4|null]}]}, the arrays in hand as the ground is built.
   ?nopool / ?nogpool: off */
const _gpF=new THREE.Frustum(),_gpM=new THREE.Matrix4();
function gpSet(P,o,cam){const cp=cam.position,F=_gpF,cv=!!VIBE.curve,old=!!S.gpOld;/* (S.gpOld: each merged mesh whole at its own LOD, as before: for same-view comparisons) */F.setFromProjectionMatrix(_gpM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const pl=F.planes,T=P.pt,oc=OB.live&&cam===camera;let n=0;
  for(let q=0;q<o.length;q++){const j=o[q],ol=P.m[j].userData.lodI|0;for(let t=P.p0[j],t1=P.p0[j+1];t<t1;t++){const x=T.c[t*4],y=T.c[t*4+1],z=T.c[t*4+2],r=T.c[t*4+3];
      if(old){const k=T.cnt[t*3+ol]>=0?ol:0;if(!T.cnt[t*3+k])continue;P.d[n]=(x-cp.x)**2+(y-cp.y)**2+(z-cp.z)**2;P.ord[n]=n;P.off[n]=T.off[t*3+k];P.cnt[n]=T.cnt[t*3+k];n++;continue;}
      if(!cv){let out=false;for(let k=0;k<6;k++){const pn=pl[k].normal;if(pn.x*x+pn.y*y+pn.z*z+pl[k].constant<-r){out=true;break;}}if(out)continue;}
      if(oc){const B=T.b,b=t*6;if(B[b]<=B[b+3]&&occTwice(occBox(B[b],B[b+1],B[b+2],B[b+3],B[b+4],B[b+5]),T.on,T.og,t))continue;}
      const dx=x-cp.x,dy=y-cp.y,dz=z-cp.z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)-T.lr[t],L0=T.d[t*2],L1=T.d[t*2+1],li=T.li[t];/* (the same distances and 40 m of hysteresis as core.js's LODs) */
      let k=0;if(P.lodI)k=ol;else if(!cv){if(d>L0+(li>0?-40:40))k=1;if(k===1&&d>L1+(li>1?-40:40))k=2;}while(k>0&&T.cnt[t*3+k]<0)k--;T.li[t]=k;if(!T.cnt[t*3+k])continue;
      P.d[n]=d2;P.ord[n]=n;P.off[n]=T.off[t*3+k];P.cnt[n]=T.cnt[t*3+k];n++;}}
  /* nearest first (the GPU's early depth test) */
  if(n>1){const ord=P.ord.subarray(0,n);ord.sort((a,b)=>P.d[a]-P.d[b]);const O=P.o2||(P.o2=new Int32Array(P.off.length)),C=P.c2||(P.c2=new Int32Array(P.off.length));for(let q=0;q<n;q++){O[q]=P.off[ord[q]];C[q]=P.cnt[ord[q]];}P.off.set(O.subarray(0,n));P.cnt.set(C.subarray(0,n));}
  P.n=n;P.px.visible=n>0;}
export function poolLod(meshes,A,material,name,keys=['position','normal','uv'],lodI=false){/* (keys: the attributes drawn; an A entry's attrs:{name:array} for any not pos/nor/uv; lodI: one part per mesh, at the LOD core.js's LODS walk gave the mesh (updateCull); a part's lr: how far in from its sphere's edge the LOD distance is measured, half its radius by default) */if(!POOL.ok||/[?&]nogpool/.test(location.search)||meshes.length<2)return null;
  let NV=0,NI=0,NT=0;for(const a of A){if(!a.pos)a.pos=a.attrs.position;NV+=a.pos.length/3;for(const t of a.parts){NT++;for(const L of t.lods)if(L)NI+=L.length;}}
  const gl=renderer.getContext(),buf={};gl.bindVertexArray(null);
  for(const k of keys){buf[k]=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf[k]);gl.bufferData(gl.ARRAY_BUFFER,NV*PW[k]*4,gl.STATIC_DRAW);}
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,NI*4,gl.STATIC_DRAW);
  const T={c:new Float32Array(NT*4),d:new Float32Array(NT*2),lr:new Float32Array(NT),off:new Int32Array(NT*3),cnt:new Int32Array(NT*3),li:new Int8Array(NT),b:new Float32Array(NT*6),on:new Uint8Array(NT),og:new Uint16Array(NT)};
  const P={mat:material,name,keys,buf,ib,NV,NI,v:0,i:0,m:[],r:[],pt:T,lodI,p0:new Int32Array(meshes.length+1),n:0,px:null};const src={position:'pos',normal:'nor',uv:'uv'};let t=0;
  for(let j=0;j<meshes.length;j++){const a=A[j],n=a.pos.length/3;for(const k of keys){gl.bindBuffer(gl.ARRAY_BUFFER,buf[k]);gl.bufferSubData(gl.ARRAY_BUFFER,P.v*PW[k]*4,(a.attrs&&a.attrs[k])||a[src[k]]);}
    P.p0[j]=t;for(const pt of a.parts){T.c.set([pt.c[0],pt.c[1],pt.c[2],pt.r],t*4);{const L=pt.lods[0],p=a.pos,b=pt.base*3;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let q=0;q<L.length;q++){const v=L[q]*3+b,x=p[v],y=p[v+1],z=p[v+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}T.b.set([x0,y0,z0,x1,y1,z1],t*6);}T.lr[t]=pt.lr??pt.r*0.5;T.d[t*2]=a.lodD?a.lodD[0]:1e9;T.d[t*2+1]=a.lodD?a.lodD[1]:1e9;
      for(let k=0;k<3;k++){const L=pt.lods[k];if(!L){T.cnt[t*3+k]=-1;continue;}/* (-1: no such LOD, the finer one stands in; an empty list draws nothing) */const R=new Uint32Array(L.length),b=P.v+pt.base;for(let q=0;q<L.length;q++)R[q]=L[q]+b;gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,P.i*4,R);T.off[t*3+k]=P.i*4;T.cnt[t*3+k]=L.length;P.i+=L.length;}t++;}
    P.m.push(meshes[j]);meshes[j].userData.pool=P;P.v+=n;
    const g=meshes[j].geometry;g.userData.freed=true;g.userData.pooled=true;for(const k in g.attributes)if(!_keepCPU.has(k))_freeArr.call(g.attributes[k]);/* (as freeAfterUpload would once it went up: positions and the full index stay for the camera and the rays) */
    const ul=meshes[j].userData.lods;if(ul)for(let k=1;k<ul.length;k++)if(ul[k]&&ul[k]!==g.index)_freeArr.call(ul[k]);}/* (the far LODs' lists live in the pool now) */
  P.p0[meshes.length]=t;
  gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);renderer.resetState();poolDone(P);return P;}
function poolRestore(){for(const m of POOL.hid)m.visible=true;POOL.hid.length=0;for(const P of POOL.list)P.px.visible=false;POOL.cur=null;}
{const rr=renderer.render;renderer.render=function(s,c){if(s!==scene||!POOL.list.length)return rr.call(this,s,c);poolSet(c);try{return rr.call(this,s,c);}finally{poolRestore();}};}
/* CITY CELLS (60 fps round 4, 2026-12-01): the city model's meshes (world.js buildCity: 9 non-indexed meshes, one per texture page, ~700k
   vertices, each 1-2 km wide and so always drawn whole, every triangle through the vertex shader whatever the view) are cut into 128 m cells:
   their triangles regrouped cell by cell (each cell's biggest first), the mesh drawn by one multi-draw of the cells in view, nearest first,
   each cell only down to the triangles still half a pixel big at its distance (the rest of its list, the small ones, left off). Same
   vertices, same material, one draw as before. The demolished triangles (parked at -1e5 by the cuts: they made a 71 km bounding sphere)
   are put last and never drawn. ?nocells: off (the meshes whole, as before); S.cellPx: the size in pixels a triangle must keep to be drawn (default 0.5: same frame, ~0.002% of pixels change; 1 dropped 3x more and moved ~0.025%) */
const CELLS={cur:null,ok:!!POOL.ext&&renderer.capabilities.isWebGL2&&!/[?&]nocells/.test(location.search),F:new THREE.Frustum(),M:new THREE.Matrix4(),n:0};
if(CELLS.ok){const gl=renderer.getContext(),da=gl.drawArrays.bind(gl);gl.drawArrays=function(m,f,c){const C=CELLS.cur;if(C){CELLS.cur=null;if(C.n)POOL.ext.multiDrawArraysWEBGL(m,C.first,0,C.cnt,0,C.n);return;}return da(m,f,c);};}
export function cellSplit(mesh,size=128){const g=mesh.geometry;if(!CELLS.ok||g.index||!g.attributes.position)return null;const P=g.attributes.position.array,T=P.length/9|0;
  const key=new Float64Array(T),E=new Float32Array(T),live=[];let dead=0;
  for(let t=0;t<T;t++){const o=t*9,ax=P[o],ay=P[o+1],az=P[o+2],bx=P[o+3],by=P[o+4],bz=P[o+5],cx=P[o+6],cy=P[o+7],cz=P[o+8];
    if(ay<-400||by<-400||cy<-400||(ax===bx&&ay===by&&az===bz&&ax===cx&&ay===cy&&az===cz)){key[t]=Infinity;dead++;continue;}/* (demolished: last, never drawn) */
    const e=Math.max(Math.hypot(ax-bx,ay-by,az-bz),Math.hypot(bx-cx,by-cy,bz-cz),Math.hypot(cx-ax,cy-ay,cz-az));E[t]=e;
    key[t]=(Math.floor((ax+bx+cx)/3/size)+512)*1024+Math.floor((az+bz+cz)/3/size)+512;live.push(t);}
  const ord=new Int32Array(T);for(let t=0;t<T;t++)ord[t]=t;ord.sort((a,b)=>key[a]-key[b]||E[b]-E[a]);
  for(const k in g.attributes){const A=g.attributes[k],s=A.itemSize*3,src=A.array,dst=new src.constructor(src.length);for(let q=0;q<T;q++)dst.set(src.subarray(ord[q]*s,ord[q]*s+s),q*s);g.setAttribute(k,new THREE.BufferAttribute(dst,A.itemSize,A.normalized));}
  const c=[],e=new Float32Array(T-dead),p=g.attributes.position.array;let q=0;
  while(q<T-dead){const k=key[ord[q]];let q1=q;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;while(q1<T-dead&&key[ord[q1]]===k){e[q1]=E[ord[q1]];for(let v=0;v<9;v+=3){const x=p[q1*9+v],y=p[q1*9+v+1],z=p[q1*9+v+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}q1++;}
    c.push({x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,y1-y0,z1-z0)/2,hx:(x1-x0)/2,hy:(y1-y0)/2,hz:(z1-z0)/2,t0:q,t1:q1});q=q1;}
  g.setDrawRange(0,(T-dead)*3);{const pa=g.attributes.position;const b=new THREE.Box3();const v=new V3();for(let i=0;i<(T-dead)*3;i++){v.fromBufferAttribute(pa,i);b.expandByPoint(v);}g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());}
  const N=c.length,C={c,e,first:new Int32Array(N),cnt:new Int32Array(N),d:new Float64Array(N),o:new Int32Array(N),f2:new Int32Array(N),c2:new Int32Array(N),n:0,live:(T-dead)*3};
  mesh.userData.cells=C;mesh.onBeforeRender=(r,s,cam)=>{cellSet(C,cam);CELLS.cur=C;};mesh.onAfterRender=()=>{CELLS.cur=null;};return C;}
/* THE NEW ADDITIONS IN CELLS TOO (2026-12-25, the owner: "minimum 60fps with every new addition we added with max graphics ... not remove anything"): the fair's props, the golf, the quays
   and the far shores were each one mesh, drawn whole as soon as a corner was in view (800,000 triangles of fair from across the harbour). cellCut does for any still mesh, indexed or
   not, what cellSplit does for the city: its triangles sorted into cells, only the cells in view drawn, each only down to what is still half a pixel big. E0: how big the whole
   shape a triangle belongs to is (fairkit.js knows), so a lamp goes as one piece when it is too small to see, never full of holes. k: over 1 keeps small things longer (lights).
   A mesh that stands somewhere of its own is read in its own space. S.noCells: whole again */
if(CELLS.ok){const gl=renderer.getContext(),de=gl.drawElements;gl.drawElements=function(m,c,t,o){const C=CELLS.cur;if(C&&C.ix){CELLS.cur=null;if(C.n)POOL.ext.multiDrawElementsWEBGL(m,C.cnt,0,t,C.off,0,C.n);return;}return de.call(gl,m,c,t,o);};}
export function cellCut(mesh,size=24,E0=null,k=1){const g=mesh.geometry;if(!CELLS.ok||mesh.userData.cells||mesh.isInstancedMesh||mesh.isSkinnedMesh||!g.attributes.position||g.groups.length||!g.attributes.position.array.length)return null;
  const P=g.attributes.position.array,I=g.index?g.index.array:null,T=(I?I.length:P.length/3)/3|0;if(T<2500||T>33000000)return null;
  const cell=new Map(),K=new Float64Array(T),E=new Float32Array(T);let dead=0;
  for(let t=0;t<T;t++){const a=(I?I[t*3]:t*3)*3,b=(I?I[t*3+1]:t*3+1)*3,c=(I?I[t*3+2]:t*3+2)*3,ax=P[a],ay=P[a+1],az=P[a+2],bx=P[b],by=P[b+1],bz=P[b+2],cx=P[c],cy=P[c+1],cz=P[c+2];
    if(ay<-400||(ax===bx&&ay===by&&az===bz&&ax===cx&&ay===cy&&az===cz)){K[t]=9e15;dead++;continue;}
    const e=E0?E0[t]:Math.sqrt(Math.max((ax-bx)**2+(ay-by)**2+(az-bz)**2,(bx-cx)**2+(by-cy)**2+(bz-cz)**2,(cx-ax)**2+(cy-ay)**2+(cz-az)**2));E[t]=e;
    const q=(Math.floor((ax+bx+cx)/3/size)+2048)*4096+Math.floor((az+bz+cz)/3/size)+2048;let i=cell.get(q);if(i===undefined)cell.set(q,i=cell.size);
    K[t]=(i*65536+Math.max(0,Math.min(65535,40000-Math.round(Math.log2(Math.max(e,1e-4))*2800))))*33554432+t;}
  if(cell.size>4000)return null;K.sort();const L=T-dead,ord=new Int32Array(T);for(let q=0;q<T;q++)ord[q]=q<L?K[q]%33554432:0;
  if(I){const J=new I.constructor(L*3);for(let q=0;q<L;q++){const o=ord[q]*3;J[q*3]=I[o];J[q*3+1]=I[o+1];J[q*3+2]=I[o+2];}g.setIndex(new THREE.BufferAttribute(J,1));}
  else if(g.userData.freed){const J=new Uint32Array(L*3);for(let q=0;q<L;q++){const o=ord[q]*3;J[q*3]=o;J[q*3+1]=o+1;J[q*3+2]=o+2;}g.setIndex(new THREE.BufferAttribute(J,1));}/* (2026-12-29: its arrays are gone to the GPU, all but the positions: a list of its corners in the new order does the same) */
  else for(const n in g.attributes){const A=g.attributes[n],s=A.itemSize*3,src=A.array,dst=new src.constructor(L*s);for(let q=0;q<L;q++){const o=ord[q]*s,w=q*s;for(let v=0;v<s;v++)dst[w+v]=src[o+v];}const B=new THREE.BufferAttribute(dst,A.itemSize,A.normalized);B.gpuType=A.gpuType;g.setAttribute(n,B);}
  const p=g.attributes.position.array,J=g.index&&g.index.array,c=[],e=new Float32Array(L);let q=0;
  while(q<L){const w=Math.floor(K[q]/2199023255552);let q1=q,x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;while(q1<L&&Math.floor(K[q1]/2199023255552)===w){e[q1]=E[ord[q1]];for(let v=0;v<3;v++){const o=(J?J[q1*3+v]:q1*3+v)*3,x=p[o],y=p[o+1],z=p[o+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}q1++;}
    c.push({x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,y1-y0,z1-z0)/2,hx:(x1-x0)/2,hy:(y1-y0)/2,hz:(z1-z0)/2,t0:q,t1:q1});q=q1;}
  g.setDrawRange(0,L*3);const N=c.length,C={c,e,first:new Int32Array(N),off:new Int32Array(N),cnt:new Int32Array(N),d:new Float64Array(N),o:new Int32Array(N),f2:new Int32Array(N),c2:new Int32Array(N),n:0,live:L*3,ix:J?J.BYTES_PER_ELEMENT:0,k:1/k,me:mesh};
  mesh.userData.cells=C;const ob=mesh.onBeforeRender;mesh.onBeforeRender=function(r,s,cam,...a){ob.call(this,r,s,cam,...a);cellSet(C,cam);if(C.ix)for(let i=0;i<C.n;i++)C.off[i]=C.first[i]*C.ix;CELLS.cur=C;};const oa=mesh.onAfterRender;mesh.onAfterRender=function(...a){oa.apply(this,a);CELLS.cur=null;};CELLS.cut=(CELLS.cut||0)+1;return C;}
/* THE FLAT IN CELLS (2026-12-29, the owner: the opening "is painfully laggy"): its furniture is eighteen meshes that each run through every room, so all of the flat was drawn whichever way she
   looked. Cut into 2 m cells once, as the game begins (about 0.2 s, under the paper; before homelife.js notes which triangles are the guitar's or the book's) */
export function cutFlat(root){if(!root||S.noFlatCut||root.userData.cut)return 0;root.userData.cut=true;const L=[];root.updateMatrixWorld(true);root.traverse(o=>{const g=o.geometry;if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.userData.cells||o.userData.noCut||Array.isArray(o.material)||!g||!g.attributes.position||g.userData.freed||g.drawRange.start||g.drawRange.count<Infinity)return;
  if(!g.boundingSphere)g.computeBoundingSphere();const n=(g.index?g.index.count:g.attributes.position.count)/3;if(n>=4000&&g.boundingSphere.radius>=1.6)L.push(o);});let k=0;for(const o of L)try{if(cellCut(o,2,null,2))k++;}catch(e){console.warn('[cells]',e);}return k;}
/* the still meshes of the town that are big and wide and not in cells yet: found on freezeStatic's walk, cut one at a time so none of it is felt */
const CUTQ={L:[],seen:new WeakSet(),t:0};
function cutFind(o,nest){if(CUTQ.seen.has(o)||!CELLS.ok)return;CUTQ.seen.add(o);const u=o.userData,g=o.geometry;if(u.cells||u.pool||u.freeAll||u.noCut||!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||o.material.transparent||!g||!g.attributes.position||(g.userData.freed&&(g.index||!g.attributes.position.array.length))||g.userData.lods||g.morphAttributes.position||u.lods)return;
  if(o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||!g.boundingSphere||g.boundingSphere.radius<45)return;const n=g.index?g.index.count:g.attributes.position.count;if(n<(nest?45000:27000)||g.drawRange.start||g.drawRange.count<n)return;CUTQ.L.push(o);}
function cutStep(){const now=performance.now();if(!CUTQ.L.length||now<CUTQ.t)return;CUTQ.t=now+700;const o=CUTQ.L.shift();if(o.parent&&o.geometry.attributes.position.array&&o.geometry.attributes.position.array.length)try{cellCut(o,o.geometry.boundingSphere.radius>600?160:32,null,2);}catch(e){console.warn('[cells]',e);}OC.cutMs=Math.max(OC.cutMs||0,performance.now()-now);}
const _cI=new THREE.Matrix4(),_cP=new THREE.Vector3();
function cellSet(C,cam){let cp=cam.position,own=false;const cs=C.c,N=cs.length;let n=0;if(C.me){const m=C.me.matrixWorld.elements;own=!(m[0]===1&&m[5]===1&&m[10]===1&&m[12]===0&&m[13]===0&&m[14]===0);_cP.setFromMatrixPosition(cam.matrixWorld);if(own)_cP.applyMatrix4(_cI.copy(C.me.matrixWorld).invert());cp=_cP;}
  if(VIBE.curve||S.noCells){C.first[0]=0;C.cnt[0]=C.live;C.n=1;return;}/* (the curved world moves vertices in the shader: everything, as before) */
  const oc=OB.live&&cam===camera,oN=oc?C.on||(C.on=new Uint8Array(N)):null,oG=oc?C.og||(C.og=new Uint16Array(N)):null,mw=own?C.me.matrixWorld.elements:null;const F=CELLS.F;CELLS.M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(own)CELLS.M.multiply(C.me.matrixWorld);F.setFromProjectionMatrix(CELLS.M);const pl=F.planes;
  const rt=renderer.getRenderTarget(),hp=rt?rt.height:renderer.getContext().drawingBufferHeight,px=(S.cellPx??0.5)*2*Math.tan((cam.fov||50)*Math.PI/360)/Math.max(1,hp)/(cam.zoom||1)*(C.k||1);
  for(let i=0;i<N;i++){const c=cs[i];let out=false;for(let k=0;k<6;k++){const pn=pl[k].normal;if(pn.x*c.x+pn.y*c.y+pn.z*c.z+pl[k].constant<-c.r){out=true;break;}}if(out)continue;
    if(oc){let x=c.x,y=c.y,z=c.z,hx=c.hx,hy=c.hy,hz=c.hz;if(own){const a=mw;x=a[0]*c.x+a[4]*c.y+a[8]*c.z+a[12];y=a[1]*c.x+a[5]*c.y+a[9]*c.z+a[13];z=a[2]*c.x+a[6]*c.y+a[10]*c.z+a[14];hx=Math.abs(a[0])*c.hx+Math.abs(a[4])*c.hy+Math.abs(a[8])*c.hz;hy=Math.abs(a[1])*c.hx+Math.abs(a[5])*c.hy+Math.abs(a[9])*c.hz;hz=Math.abs(a[2])*c.hx+Math.abs(a[6])*c.hy+Math.abs(a[10])*c.hz;}
      if(occTwice(occBox(x-hx,y-hy,z-hz,x+hx,y+hy,z+hz),oN,oG,i))continue;}/* (behind the houses) */
    const d=Math.hypot(c.x-cp.x,c.y-cp.y,c.z-cp.z),dn=d-c.r;let t1=c.t1;
    if(dn>0&&px>0){const th=dn*px,e=C.e;if(e[t1-1]<th){let lo=c.t0,hi=t1-1;while(lo<hi){const m=(lo+hi)>>1;if(e[m]>=th)lo=m+1;else hi=m;}t1=Math.max(lo,c.t0+1);}}/* (biggest first: the triangles still a pixel or more) */
    C.d[n]=d;C.o[n]=n;C.f2[n]=c.t0*3;C.c2[n]=(t1-c.t0)*3;n++;}
  if(n>1){const o=C.o.subarray(0,n);o.sort((a,b)=>C.d[a]-C.d[b]);for(let q=0;q<n;q++){C.first[q]=C.f2[o[q]];C.cnt[q]=C.c2[o[q]];}}else if(n===1){C.first[0]=C.f2[0];C.cnt[0]=C.c2[0];}
  C.n=n;}
export const poolInfo=()=>({on:POOL.ok,pools:POOL.list.length,chunks:POOL.list.reduce((a,P)=>a+P.m.length,0),MB:Math.round(POOL.list.reduce((a,P)=>a+P.NV*P.keys.reduce((b,k)=>b+PW[k]*4,0)+P.NI*4,0)/1e6)});
export class Batch{
  constructor(o={}){this.o=o;this.chunks=new Map();}
  add(geo,m,color=0xffffff,k=1,sway=0){
    if(geo===CYLB){const e=m.elements,r=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[8],e[9],e[10]));if(r<0.035)geo=CYL4;else if(r<0.09)geo=CYL6O;}
    const t=(Q.weld&&!this.o.uv&&!this.o.normal&&!this.o.single)?tplW(geo):tpl(geo),e=m.elements;if(BDBG&&e[12]>BDBG[0]&&e[12]<BDBG[1]&&e[14]>BDBG[2]&&e[14]<BDBG[3]){(globalThis.__BDBG||(globalThis.__BDBG=[])).push([+e[12].toFixed(1),+e[13].toFixed(1),+e[14].toFixed(1),(new Error().stack.split('\n')[2]||'').trim().slice(0,90)]);}/* ?bdbg=x0,x1,z0,z1: who adds what where */
    /* fine detail (bars, mullions, brackets, posts: under a pixel or two past ~130 m) goes to a sibling batch with a shorter draw distance */
    if(this.o.fine){const a=Math.sqrt(e[0]*e[0]+e[1]*e[1]+e[2]*e[2])*t.sx,b=Math.sqrt(e[4]*e[4]+e[5]*e[5]+e[6]*e[6])*t.sy,c=Math.sqrt(e[8]*e[8]+e[9]*e[9]+e[10]*e[10])*t.sz;const mx=Math.max(a,b,c),mid=a+b+c-mx-Math.min(a,b,c);
      if(mid<0.16||mx<0.5){this.nFine=(this.nFine||0)+1;this.o.fine.add(geo,m,color,k,sway);return;}
      /* mouldings, sills, rails and posts (under ~0.45 m across or ~1.6 m long) were most of the town's triangles at 150-240 m, about a pixel
         there: a middle batch that stops sooner */
      if(this.o.mid&&(mid<0.45||mx<1.6)){this.nMid=(this.nMid||0)+1;this.o.mid.add(geo,m,color,k,sway);return;}this.nBig=(this.nBig||0)+1;}if(PTALLY&&this.o.tally){const k=(new Error().stack.split('\n')[2]||'').trim().replace(/^at /,'').replace(/https?:\/\/[^/]+\//,'').slice(0,80);PTALLY[k]=(PTALLY[k]||0)+t.idx.length/3;}/* ?ptally: who adds how many triangles to a batch */
    const wx=e[0]*t.cx+e[4]*t.cy+e[8]*t.cz+e[12],wz=e[2]*t.cx+e[6]*t.cy+e[10]*t.cz+e[14];
    const CK=this.o.chunk||CHUNK,key=this.o.single?0:(Math.floor(wx/CK)*10000+Math.floor(wz/CK));const oy=this.o.single?0:ofs(wx,wz);
    let c=this.chunks.get(key);if(!c){c=new ChunkBuf(this.o);c.ix=Math.floor(wx/CK);c.iz=Math.floor(wz/CK);this.chunks.set(key,c);}
    c.grow(t.n,t.idx.length);
    const base=c.n,lo=base-c.b0,P=t.pos,n=t.n,pos=c.pos,col=c.col,sw=c.sw;const cf=typeof color==='function',sf=typeof sway==='function';
    const e0=e[0],e1=e[1],e2=e[2],e4=e[4],e5=e[5],e6=e[6],e8=e[8],e9=e[9],e10=e[10],e12=e[12],e13=e[13],e14=e[14];
    const q=c.c16?Q16:NOQ;let cr,cg,cb;if(!cf){_c.set(color);cr=q(_c.r*k);cg=q(_c.g*k);cb=q(_c.b*k);}
    if(cf||sf){/* colour or sway from a function: called vertex by vertex, in order, as ever */
      for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];
        const X=e0*x+e4*y+e8*z+e12,Y=e1*x+e5*y+e9*z+e13+oy,Z=e2*x+e6*y+e10*z+e14;
        const o=(lo+i)*3;pos[o]=X;pos[o+1]=Y;pos[o+2]=Z;
        if(cf){_c.copy(color(X,Y,Z));col[o]=q(_c.r*k);col[o+1]=q(_c.g*k);col[o+2]=q(_c.b*k);}else{col[o]=cr;col[o+1]=cg;col[o+2]=cb;}
        sw[lo+i]=sf?sway(X,Y,Z):sway;}}
    else{/* the common case: plain colour and sway, tight loops */
      for(let i=0,o=lo*3;i<n*3;i+=3,o+=3){const x=P[i],y=P[i+1],z=P[i+2];pos[o]=e0*x+e4*y+e8*z+e12;pos[o+1]=e1*x+e5*y+e9*z+e13+oy;pos[o+2]=e2*x+e6*y+e10*z+e14;}
      for(let o=lo*3,oe=(lo+n)*3;o<oe;o+=3){col[o]=cr;col[o+1]=cg;col[o+2]=cb;}sw.fill(sway,lo,lo+n);}
    if(c.uv){const u=t.uv;if(u){if(u.length>=n*2)c.uv.set(u.subarray(0,n*2),lo*2);else for(let i=0;i<n*2;i++)c.uv[lo*2+i]=u[i];}}/* (no uv: the fresh block is zero already) */
    if(c.nor){const N=t.nor,cn=c.nor;if(N){_nm.getNormalMatrix(m);const ne=_nm.elements;for(let i=0;i<n;i++){const o=(lo+i)*3;const nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2];let a=ne[0]*nx+ne[3]*ny+ne[6]*nz,b=ne[1]*nx+ne[4]*ny+ne[7]*nz,d=ne[2]*nx+ne[5]*ny+ne[8]*nz;const l=Math.sqrt(a*a+b*b+d*d)||1;cn[o]=a/l;/* (sqrt, not hypot: this runs for every vertex of the town at load) */cn[o+1]=b/l;cn[o+2]=d/l;}}else for(let i=0;i<n;i++)cn[(lo+i)*3+1]=1;}
    const I=t.idx,ID=c.idx,li=c.ni-c.i0,ib=c.i16?lo:base;for(let i=0;i<I.length;i++)ID[li+i]=I[i]+ib;c.ni+=I.length;c.n+=n;
  }
  build(material,{order,cull=0,name,freeAll=false}={}){
    const out=[],PL=poolNew(this,material,order,name);
    /* a chunk with only a few dozen triangles in its cell (a lone roof vent, one bollard) still cost a whole draw call and a node in the
       scene walk every frame (two thirds of the town's chunk draws were under 200 vertices). Small chunks are joined with their small
       neighbours into one mesh per 2×2 (short-range detail) or 4×4 cells: the same triangles, a fraction of the draws. */
    const groups=new Map(),one=[],SM=600,merge=!this.o.single&&!(material&&material.transparent&&material.blending===THREE.NormalBlending);
    /* (each chunk is packed, made a mesh and, while the town is loading, sent to the GPU a few meshes at a time, its working blocks let go as it
       goes: the build no longer holds every chunk's blocks, packed copies and merged copies at once) */
    const pend=[];let pv=0;const emit=A=>{one.push(A);mk(A);if(_early){pv+=A.pos.length;if(pv>4e6){uploadEarly(pend.splice(0));pv=0;}}one.length=0;};
    for(const c of this.chunks.values()){if(!c.n)continue;if(!merge||c.n>=SM||c.ix===undefined){emit(c.pack(true));continue;}
      const sup=cull&&cull<=600?2:cull>=2000?16:4,/* (16×16 cells for the far facades' scraps: 200 of them drew ~50 triangles a call) */k=Math.floor(c.ix/sup)*100003+Math.floor(c.iz/sup);let G=groups.get(k);if(!G)groups.set(k,G=[]);G.push(c);}
    for(const G of groups.values()){if(G.length===1){emit(G[0].pack(true));continue;}const P=G.map(c=>c.pack(true));const n=G.reduce((s,c)=>s+c.n,0),ni=G.reduce((s,c)=>s+c.ni,0);
      const cat=(k,w,T,cnt)=>{if(!P[0][k])return null;const o=new T(cnt*w);let at=0;for(let i=0;i<P.length;i++){o.set(P[i][k],at);at+=G[i].n*w;}return o;};
      const idx=new Uint32Array(ni);let at=0,base=0;for(let i=0;i<P.length;i++){const I=P[i].idx;for(let j=0;j<I.length;j++)idx[at+j]=I[j]+base;at+=I.length;base+=G[i].n;}
      emit({pos:cat('pos',3,Float32Array,n),col:cat('col',3,P[0].col.constructor,n),sw:cat('sw',1,Float32Array,n),uv:cat('uv',2,Float32Array,n),nor:cat('nor',3,Float32Array,n),idx});P.length=0;}
    this.chunks.clear();if(PL)poolDone(PL);uploadEarly(pend);return out;
    function mk(A){
      const g=new THREE.BufferGeometry();
      if(Q.weld)lean(A,material);/* (low: 8-bit colours and 16-bit indices where nothing is lost) */
      g.setAttribute('position',new THREE.BufferAttribute(A.pos,3));
      g.setAttribute('color',A.col.BYTES_PER_ELEMENT===1?new THREE.BufferAttribute(A.col,4,true):new THREE.BufferAttribute(A.col,3));
      if(A.sw)g.setAttribute('sway',new THREE.BufferAttribute(A.sw,1));
      if(A.uv)g.setAttribute('uv',new THREE.BufferAttribute(A.uv,2));
      if(A.nor)g.setAttribute('normal',new THREE.BufferAttribute(A.nor,3));
      g.setIndex(new THREE.BufferAttribute(A.idx,1));fastSphere(g);
      const mesh=new THREE.Mesh(g,material);mesh.matrixAutoUpdate=false;if(order!==undefined)mesh.renderOrder=order;
      mesh.userData.cull=cull;if(freeAll)mesh.userData.freeAll=true;mesh.name=name||'';scene.add(mesh);if(cull)CULLED.push(mesh);out.push(mesh);if(PL&&poolPut(PL,A,mesh,freeAll))return;freeAfterUpload(mesh);pend.push(mesh);
    }
  }
  geometry(){const c=[...this.chunks.values()][0],A=c.packed();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A.pos,3));g.setAttribute('color',new THREE.BufferAttribute(A.col,3));g.setAttribute('sway',new THREE.BufferAttribute(A.sw,1));g.setIndex(new THREE.BufferAttribute(A.idx,1));g.computeVertexNormals();return g;}
}
/* a built, never-moving set (a ship, a stage's frame): its solid meshes joined into one per material in the set's own frame, multi-material
   boxes split by face group. The same triangles, colours and textures; dozens of draw calls become a handful. Transparent parts, hidden ones,
   anything with children and anything a filter refuses are left as they are. */
export function mergeStatic(root,only){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),by=new Map(),drop=[];
  root.traverse(m=>{if(m===root||!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||m.children.length||!m.visible||m.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return;if(only&&!only(m))return;
    const g=m.geometry,mats=Array.isArray(m.material)?m.material:[m.material];if(!g||!g.attributes.position||mats.some(x=>!x||x.transparent)||Object.keys(g.morphAttributes||{}).length)return;
    for(let p=m.parent;p&&p!==root;p=p.parent)if(!p.visible)return;
    const M=new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld),ranges=Array.isArray(m.material)?g.groups.map(q=>[m.material[q.materialIndex],q.start,q.count]):[[m.material,0,Infinity]];
    if(!ranges.length)return;for(const [mt,st,cn] of ranges){if(!mt)continue;const k=mt.uuid+'|'+m.renderOrder+'|'+Object.keys(g.attributes).sort().join(',');let L=by.get(k);if(!L)by.set(k,L={mt,ro:m.renderOrder,list:[]});L.list.push([g,M,st,cn]);}drop.push(m);});
  const nm=new THREE.Matrix3(),v=new THREE.Vector3(),out=[];
  for(const {mt,ro,list} of by.values()){const keys=Object.keys(list[0][0].attributes);let nv=0,ni=0;const sel=list.map(([g,M,st,cn])=>{const I=g.index?g.index.array:null,cnt=Math.min(cn,(I?I.length:g.attributes.position.count)-st);let lo=Infinity,hi=-1;
      if(I){for(let i=st;i<st+cnt;i++){const x=I[i];if(x<lo)lo=x;if(x>hi)hi=x;}}else{lo=st;hi=st+cnt-1;}nv+=hi-lo+1;ni+=cnt;return [g,M,st,cnt,lo,hi];});
    const A={};for(const k of keys){const a=list[0][0].attributes[k];A[k]=new Float32Array(nv*a.itemSize);}const IX=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let ov=0,oi=0;
    for(const [g,M,st,cnt,lo,hi] of sel){const n=hi-lo+1,flip=M.determinant()<0;nm.getNormalMatrix(M);
      for(const k of keys){const a=g.attributes[k],w=a.itemSize,D=A[k];for(let i=0;i<n;i++){const s0=lo+i;if(k==='position'){v.fromBufferAttribute(a,s0).applyMatrix4(M);D[(ov+i)*3]=v.x;D[(ov+i)*3+1]=v.y;D[(ov+i)*3+2]=v.z;}
          else if(k==='normal'){v.fromBufferAttribute(a,s0).applyMatrix3(nm).normalize();D[(ov+i)*3]=v.x;D[(ov+i)*3+1]=v.y;D[(ov+i)*3+2]=v.z;}else{D[(ov+i)*w]=a.getX(s0);if(w>1)D[(ov+i)*w+1]=a.getY(s0);if(w>2)D[(ov+i)*w+2]=a.getZ(s0);if(w>3)D[(ov+i)*w+3]=a.getW(s0);}}}
      const I=g.index?g.index.array:null;for(let t=0;t<cnt;t+=3){const a0=(I?I[st+t]:st+t)-lo+ov,a1=(I?I[st+t+1]:st+t+1)-lo+ov,a2=(I?I[st+t+2]:st+t+2)-lo+ov;IX[oi+t]=a0;IX[oi+t+1]=flip?a2:a1;IX[oi+t+2]=flip?a1:a2;}oi+=cnt;ov+=n;}
    const geo=new THREE.BufferGeometry();for(const k of keys){const a=list[0][0].attributes[k];geo.setAttribute(k,new THREE.BufferAttribute(A[k],a.itemSize));}geo.setIndex(new THREE.BufferAttribute(IX,1));geo.computeBoundingSphere();
    const me=new THREE.Mesh(geo,mt);me.renderOrder=ro;root.add(me);out.push(me);}
  for(const m of drop)m.parent.remove(m);return out;}
/* a figure built of rigid parts on a chain of groups (hips, torso, head, upper and lower limbs): all its parts as ONE skinned mesh, each part
   bound whole to the group it hangs from (that group is its bone, so the code that turns the groups animates it exactly as before):
   one draw call instead of one per part. parts: [[group, geometry (vertex colours), matrix in the group or null], …] */
export function skinParts(root,parts,material,sphere){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),v=new THREE.Vector3(),bones=[],bi=new Map();
  let nv=0,ni=0;for(const [b,g] of parts){if(!bi.has(b)){bi.set(b,bones.length);bones.push(b);}nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),SI=new Uint16Array(nv*4),SW=new Float32Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let o=0,oi=0;
  for(const [b,g,lm] of parts){M.multiplyMatrices(inv,b.matrixWorld);if(lm)M.multiply(lm);NM.getNormalMatrix(M);const k=bi.get(b),pa=g.attributes.position,na=g.attributes.normal,ca=g.attributes.color,n=pa.count,flip=M.determinant()<0;
    for(let i=0;i<n;i++){const q=(o+i)*3;v.fromBufferAttribute(pa,i).applyMatrix4(M);P[q]=v.x;P[q+1]=v.y;P[q+2]=v.z;if(na){v.fromBufferAttribute(na,i).applyMatrix3(NM).normalize();N[q]=v.x;N[q+1]=v.y;N[q+2]=v.z;}
      if(ca){C[q]=ca.getX(i);C[q+1]=ca.getY(i);C[q+2]=ca.getZ(i);}else{C[q]=C[q+1]=C[q+2]=1;}SI[(o+i)*4]=k;SW[(o+i)*4]=1;}
    const X=g.index?g.index.array:null,cnt=X?X.length:n;for(let t=0;t<cnt;t+=3){const a0=(X?X[t]:t)+o,a1=(X?X[t+1]:t+1)+o,a2=(X?X[t+2]:t+2)+o;I[oi+t]=a0;I[oi+t+1]=flip?a2:a1;I[oi+t+2]=flip?a1:a2;}oi+=cnt;o+=n;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('color',new THREE.BufferAttribute(C,3));
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));geo.setIndex(new THREE.BufferAttribute(I,1));
  const sk=new THREE.SkinnedMesh(geo,material);root.add(sk);root.updateMatrixWorld(true);sk.bind(new THREE.Skeleton(bones));
  /* (the bounds are given, not measured from a pose: a part swinging never takes the figure out of view) */sk.boundingSphere=sphere.clone();geo.boundingSphere=sphere.clone();
  sk.boundingBox=new THREE.Box3().setFromCenterAndSize(sphere.center,new THREE.Vector3(1,1,1).multiplyScalar(sphere.radius*2));geo.boundingBox=sk.boundingBox.clone();return sk;}
export function geoFrom(fn){const b=new Batch({single:true});fn(b);return b.geometry();}
const _cp=new V3();
// the wedge of ground the camera can see, with a margin: instanced sets (trees, street furniture) leave out what stands behind you.
// Looking steeply down or flying high, nothing is left out. Updaters re-sort when the view turns by ~8° or moves a few metres.
const _vf=new V3();export const VIEW={cx:0,cz:0,fx:0,fz:1,cosL:-1,all:true,yaw:0};
export function viewWedge(){camera.getWorldDirection(_vf);const fl=hyp(_vf.x,_vf.z);VIEW.cx=camera.position.x;VIEW.cz=camera.position.z;
  VIEW.all=!!S.noWedge||fl<0.8||camera.position.y>50;if(fl>1e-4){VIEW.fx=_vf.x/fl;VIEW.fz=_vf.z/fl;}VIEW.yaw=Math.atan2(VIEW.fx,VIEW.fz);
  const hf=Math.atan(Math.tan(camera.fov*Math.PI/360)*(camera.aspect||1.6));VIEW.cosL=Math.cos(Math.min(Math.PI,hf+0.32));return VIEW;}
export function inWedge(x,z,r=0){if(VIEW.all)return true;const dx=x-VIEW.cx,dz=z-VIEW.cz,d=hyp(dx,dz);if(d<r+22)return true;return (dx*VIEW.fx+dz*VIEW.fz)/d>VIEW.cosL-r/d;}
export function wedgeMoved(L,dist){const V=VIEW;let dy=Math.abs(V.yaw-(L.yaw??1e9));if(dy>Math.PI)dy=2*Math.PI-dy;if(hyp(V.cx-L.lx,V.cz-L.lz)<dist&&dy<0.14&&V.all===L.all)return false;L.lx=V.cx;L.lz=V.cz;L.yaw=V.yaw;L.all=V.all;return true;}
/* the town's static geometry is 2.7 GB of arrays that three.js keeps in memory after the GPU has them, and the page sits near the
   browser's 4.4 GB heap limit (tabs crash). Only positions and indices are ever read back (the camera's collision grid, the events'
   raycasts), so a solid, opaque, scene-level mesh lets go of its colours, normals, sway and uvs the moment they are uploaded.
   (Dynamic ones, points, lines, glows and anything nested in a moving group are left alone.) */
const _keepCPU=new Set(['position']),_empty={};
function _freeArr(){const C=this.array.constructor;this.array=_empty[C.name]||(_empty[C.name]=new C(0));}
export function freeAfterUpload(o){if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.parent!==scene)return;const m=o.material;if(!m||Array.isArray(m)||m.transparent||m.depthWrite===false)return;
  const g=o.geometry;if(!g||g.userData.freed)return;g.userData.freed=true;const all=!!o.userData.freeAll;
  /* (freeAll: fine and small street detail, which the camera's collision and the events' rays never need: its positions and index go too) */
  if(all){o.raycast=()=>{};if(g.index&&g.index.isBufferAttribute&&g.index.version===0)g.index.onUpload(_freeArr);}
  for(const k in g.attributes){if(!all&&_keepCPU.has(k))continue;const a=g.attributes[k];if(!a.isBufferAttribute||a.isInterleavedBufferAttribute||a.usage!==THREE.StaticDrawUsage||a.version>0)continue;a.onUpload(_freeArr);}}
/* push every static mesh to the GPU now (one 1×1 draw while the menu is up), so their arrays are let go at once instead of
   whenever Miko first sees each part of town: the heap drops right after the build, when it peaks */
/* while the town is still being built, each batch goes to the GPU the moment it is made (one 1×1 draw with a flat stand-in material,
   which uploads every attribute) so its arrays are let go there and then: the load no longer holds the whole town's colours, normals
   and uvs at once (the heap peaked at 4.5-6.4 GB before the end-of-load upload, against Chrome's ~4.4 GB) */
let _early=true;const _UPS=new THREE.Scene(),_upCam=new THREE.PerspectiveCamera();let _upRT=null;_UPS.overrideMaterial=new THREE.MeshBasicMaterial();_UPS.matrixAutoUpdate=false;
export function uploadEarly(list){if(!_early)return;const L=list.filter(o=>o.geometry&&o.geometry.userData.freed&&!o.geometry.userData.pooled);if(!L.length)return;_upRT=_upRT||new THREE.WebGLRenderTarget(1,1);
  const st=L.map(o=>[o.visible,o.frustumCulled]);for(const o of L){o.visible=true;o.frustumCulled=false;}_UPS.children=L;const prev=renderer.getRenderTarget();
  try{renderer.setRenderTarget(_upRT);renderer.render(_UPS,_upCam);}catch(e){console.warn('[memory] early upload',e);}finally{renderer.setRenderTarget(prev);_UPS.children=[];L.forEach((o,i)=>{o.visible=st[i][0];o.frustumCulled=st[i][1];});}}
export function uploadAllStatic(keepEarly){if(!keepEarly){_early=false;if(_upRT){_upRT.dispose();_upRT=null;}}const vis=[],rt=new THREE.WebGLRenderTarget(1,1);
  for(const o of scene.children){vis.push([o,o.visible,o.frustumCulled]);const g=o.geometry,pend=g&&g.userData.freed&&Object.keys(g.attributes).some(k=>k!=='position'&&g.attributes[k].array&&g.attributes[k].array.length);o.visible=!!pend;if(pend)o.frustumCulled=false;}
  const prev=renderer.getRenderTarget(),om=scene.overrideMaterial;scene.overrideMaterial=_UPS.overrideMaterial;/* (one flat stand-in program: uploading needs no shader of its own, and the lights are hidden here, so each real one would have been compiled for nothing) */
  renderer.setRenderTarget(rt);try{renderer.render(scene,camera);}catch(e){console.warn('[memory] upload pass',e);}scene.overrideMaterial=om;renderer.setRenderTarget(prev);
  for(const [o,v,f] of vis){o.visible=v;o.frustumCulled=f;}uploadLods(rt);rt.dispose();}
/* the coarser index lists of the distance LODs (ground, far terrain, far blocks): each drawn once now so the GPU has it, and its CPU copy let go
   (they stayed in memory, ~80 MB, until the camera first came near enough to want each one) */
function uploadLods(rt){const prev=renderer.getRenderTarget(),L=[];for(const m of LODS){const u=m.userData;if(!u.lods)continue;const cur=m.geometry.index;
    for(const ix of u.lods){if(!ix||!ix.isBufferAttribute||ix===cur||!ix.array||!ix.array.length)continue;if(!ix.onUploadCallback||ix.onUploadCallback===THREE.BufferAttribute.prototype.onUploadCallback)ix.onUpload(_freeArr);m.geometry.index=ix;
      _UPS.children=[m];const st=[m.visible,m.frustumCulled];m.visible=true;m.frustumCulled=false;renderer.setRenderTarget(rt);try{renderer.render(_UPS,_upCam);}catch(e){}m.visible=st[0];m.frustumCulled=st[1];L.push(ix);}
    m.geometry.index=cur;}_UPS.children=[];renderer.setRenderTarget(prev);console.info('[memory] LOD index lists uploaded and freed:',L.length);}
/* the town's small lit signs (a shop's name board, a plaque: one quad, its own canvas texture, its own material: ~160 of them, 90 draw calls
   round Place Jacques-Cartier) go onto shared atlas pages, pixel for pixel with a gutter of repeated edge pixels, and are joined per 64 m
   cell and look (side, glow): a cell's signs are one draw call. They keep their 200 m draw distance. */
export function atlasSigns(){const L=scene.children.filter(o=>o.isMesh&&o.userData.cull===200&&!o.children.length&&o.matrixAutoUpdate&&o.position.lengthSq()===0&&o.rotation.x===0&&o.rotation.y===0&&o.rotation.z===0&&o.scale.x===1&&o.scale.y===1&&o.scale.z===1
    &&o.geometry.attributes.position&&o.geometry.attributes.position.count===4&&o.geometry.attributes.uv&&o.geometry.attributes.normal&&o.material&&o.material.isMeshLambertMaterial&&o.material.map&&o.material.emissiveMap===o.material.map
    &&!o.material.transparent&&!o.material.alphaTest&&!o.material.vertexColors&&o.material.map.image&&o.material.map.image.width&&o.material.map.repeat.x===1&&o.material.map.repeat.y===1&&o.material.map.offset.x===0&&o.material.map.offset.y===0);
  if(L.length<8)return 0;const G=8,AW=2048,AH=2048,texs=[...new Set(L.map(o=>o.material.map))].sort((a,b)=>b.image.height-a.image.height),pages=[],rect=new Map();
  let pg=null,x=0,y=0,sh=0;const page=()=>{const c=document.createElement('canvas');c.width=AW;c.height=AH;pg={c,g:c.getContext('2d')};pages.push(pg);x=0;y=0;sh=0;};
  for(const t of texs){const im=t.image,w=im.width,h=im.height;if(w+2*G>AW||h+2*G>AH)continue;if(!pg)page();if(x+w+2*G>AW){x=0;y+=sh;sh=0;}if(y+h+2*G>AH){page();}
    const g=pg.g,X=x+G,Y=y+G;g.drawImage(im,X,Y);/* the gutter: edge pixels pulled outward, so a far mip level blends the sign with itself */
    g.drawImage(im,0,0,w,1,X,Y-G,w,G);g.drawImage(im,0,h-1,w,1,X,Y+h,w,G);g.drawImage(im,0,0,1,h,X-G,Y,G,h);g.drawImage(im,w-1,0,1,h,X+w,Y,G,h);
    g.drawImage(im,0,0,1,1,X-G,Y-G,G,G);g.drawImage(im,w-1,0,1,1,X+w,Y-G,G,G);g.drawImage(im,0,h-1,1,1,X-G,Y+h,G,G);g.drawImage(im,w-1,h-1,1,1,X+w,Y+h,G,G);/* (sides and corners from the sign itself: drawing the page onto itself copied the whole 16 MB page twice a sign, ~1.8 GB of passing copies in Safari's GPU process) */
    rect.set(t,{p:pages.length-1,X,Y,w,h});x+=w+2*G;sh=Math.max(sh,h+2*G);}
  const T=pages.map(q=>{const t=new THREE.CanvasTexture(q.c);const t0=texs[0];t.colorSpace=t0.colorSpace;t.anisotropy=Math.max(...texs.map(q=>q.anisotropy||1));return t;});
  const by=new Map();let n=0;for(const o of L){const m=o.material,r=rect.get(m.map);if(!r)continue;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const c=g.boundingSphere.center;
    const k=[r.p,m.side,m.emissiveIntensity,m.color.getHex(),m.emissive.getHex(),Math.floor(c.x/64),Math.floor(c.z/64)].join('|');let B=by.get(k);if(!B)by.set(k,B={r0:r,m,list:[]});B.list.push([o,r]);}
  const drop=new Set();for(const B of by.values()){if(B.list.length<2)continue;const nv=B.list.length*4,P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=[];let v=0;
    for(const [o,r] of B.list){const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,ix=g.index?g.index.array:[0,1,2,0,2,3];
      for(let i=0;i<4;i++){P[(v+i)*3]=pa.getX(i);P[(v+i)*3+1]=pa.getY(i);P[(v+i)*3+2]=pa.getZ(i);N[(v+i)*3]=na.getX(i);N[(v+i)*3+1]=na.getY(i);N[(v+i)*3+2]=na.getZ(i);
        U[(v+i)*2]=(r.X+ua.getX(i)*r.w)/AW;U[(v+i)*2+1]=1-(r.Y+(1-ua.getY(i))*r.h)/AH;}for(const q of ix)I.push(q+v);v+=4;drop.add(o);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('uv',new THREE.BufferAttribute(U,2));geo.setIndex(I);geo.computeBoundingSphere();
    const m0=B.m,mat=new THREE.MeshLambertMaterial({map:T[B.r0.p],emissive:m0.emissive,emissiveMap:T[B.r0.p],emissiveIntensity:m0.emissiveIntensity,side:m0.side,color:m0.color});
    const me=new THREE.Mesh(geo,mat);me.matrixAutoUpdate=false;me.userData.cull=200;scene.add(me);CULLED.push(me);n++;}
  for(const o of drop){scene.remove(o);const i=CULLED.indexOf(o);if(i>=0)CULLED.splice(i,1);o.geometry.dispose();o.material.dispose();}
  const used=new Set(L.filter(o=>!drop.has(o)).map(o=>o.material.map));for(const t of texs)if(!used.has(t))t.dispose();
  console.info('[signs]',drop.size,'small signs on',pages.length,'atlas pages in',n,'meshes');return drop.size;}
/* while the town builds, its scratch arrays pile up faster than the browser sweeps them (the heap read 4.8 GB at load, 2.2 GB a moment
   later, and a tab can die at the top of that hill): past ~3.3 GB a builder waits, a few idle moments at a time, for the sweep */
export async function heapGate(limit=3.3e9,maxMs=3000){const pm=performance.memory;if(!pm||pm.usedJSHeapSize<limit)return;const t0=performance.now();
  while(pm.usedJSHeapSize>limit&&performance.now()-t0<maxMs)await new Promise(r=>setTimeout(r,80));}
/* low quality (quality.js): a static mesh well outside the playable town keeps no CPU copy at all. Its positions and index only served
   the camera's collision and the events' rays, which never reach it (near(x,z,r): is any playable ground within r of x,z) */
export function freeFarCopies(near){let n=0,b=0;const v=new THREE.Vector3();
  for(const o of scene.children){const g=o.geometry;if(!o.isMesh||o.isInstancedMesh||!g||!g.userData.freed||o.userData.freeAll||!g.attributes.position||!g.attributes.position.array.length)continue;
    if(Object.keys(g.attributes).some(k=>k!=='position'&&g.attributes[k].array&&g.attributes[k].array.length))continue;/* (not on the GPU yet) */
    if(!g.boundingSphere)continue;v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);if(near(v.x,v.z,g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()+120))continue;
    if(!g.boundingBox)g.computeBoundingBox();/* (kept: anything measuring it later must not read the emptied array) */const P=g.attributes.position;b+=P.array.byteLength;_freeArr.call(P);if(g.index&&g.index.array&&g.index.array.length&&!(o.userData.lods&&o.userData.lods.includes(g.index))){b+=g.index.array.byteLength;_freeArr.call(g.index);}
    o.userData.freeAll=true;o.raycast=()=>{};n++;}
  return [n,Math.round(b/1e6)];}
/* low quality: the facade texture arrays' CPU copies, once on the GPU */
export function freeFacadeData(){let b=0;const u=FACM.userData.arr||[];for(const t of u){const p=renderer.properties.get(t);if(!t.image||!t.image.data||!p||!p.__webglTexture||p.__version!==t.version)continue;b+=t.image.data.byteLength;t.image={data:null,width:t.image.width,height:t.image.height,depth:t.image.depth};}return Math.round(b/1e6);}
export function freeSceneCopies(){let n=0;for(const o of scene.children){if(o.isMesh&&o.geometry&&!o.geometry.userData.freed){freeAfterUpload(o);n++;}}return n;}
/* small lit things far off (a band's amps across the harbour, a drone's arms, a model's bolts): each was a draw call and a material switch
   for a pixel or less. Past 300 times its own size (never nearer than 80 m) a mesh leaves the camera's layer, so code that shows and hides it
   (.visible) is never fought. Glows (additive or see-through) and shaders stay: those are the night's lights; a solid unlit speck goes like the rest. */
const SMC={list:[],t:0},_sv=new THREE.Vector3();
function smallOK(o){if(!o.isMesh||o.isInstancedMesh||!o.frustumCulled||!o.geometry||!o.geometry.attributes.position)return false;const mt=o.material;if(Array.isArray(mt)||!mt||!(mt.isMeshLambertMaterial||mt.isMeshPhongMaterial||mt.isMeshStandardMaterial||mt.isMeshBasicMaterial)||mt.blending===THREE.AdditiveBlending)return false;/* (2026-12-25: a see-through sign goes too, but only at half the size, below: some eighty of them past 500 m were a fifth of the draws at the market huts) */
  const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();return g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()<8;}
export function updateSmallCull(){const now=performance.now();
  if(now>SMC.t){SMC.t=now+4000;const old=SMC.list;SMC.list=[];const walk=o=>{if(o.name==='miko')return;if(smallOK(o))SMC.list.push(o);else if(o.isInstancedMesh&&(o.userData.smI||(o.layers.mask&1)))ins.push(o);for(const c of o.children)walk(c);};const ins=[];walk(scene);SMC.ins=ins;const keep=new Set(SMC.list);for(const o of old)if(!keep.has(o))o.layers.enable(0);}/* (rescanned every 4 s: things load and come and go; one that left the list is given back its layer) */
  const p=camera.position,off=!!VIBE.curve,L=SMC.list,N=L.length,step=!S.noTurns&&now-(SMC.l||0)<21?6:3/* (at 60 a sixth: the same tenth of a second) */,ph=SMC.ph=((SMC.ph||0)+1)%step;SMC.l=now;/* (a third of them each frame: a thing 80 m off can't cross its line in three frames) */
  for(let i=ph;i<N;i+=step){const o=L[i];const s=o.geometry&&o.geometry.boundingSphere;if(!s){o.layers.enable(0);continue;}/* (a swapped or freed geometry: left drawn) */_sv.copy(s.center).applyMatrix4(o.matrixWorld);const r=s.radius*o.matrixWorld.getMaxScaleOnAxis(),d=_sv.distanceTo(p);
    if(off||d<Math.max(80,r*(o.material.transparent&&o.material.isMeshBasicMaterial?600:300)))o.layers.enable(0);else o.layers.disable(0);}
  /* pools of moving things (2026-12-25): one with nobody in it, or a handful all so far off that each is a speck, is not drawn */
  const I=SMC.ins||[];for(let i=ph;i<I.length;i+=step){const o=I[i],n=o.count;let show=true;if(n===0)show=false;else if(!off&&n<=24&&o.geometry&&o.material&&!Array.isArray(o.material)&&o.material.blending!==THREE.AdditiveBlending&&!o.material.isShaderMaterial){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const a=o.instanceMatrix.array,s=g.boundingSphere,R=s?s.radius+s.center.length():1e9,M=o.matrixWorld.elements,k0=o.matrixWorld.getMaxScaleOnAxis();show=false;for(let q=0;q<n&&!show;q++){const e=q*16,k=Math.max(Math.hypot(a[e],a[e+1],a[e+2]),Math.hypot(a[e+4],a[e+5],a[e+6]),Math.hypot(a[e+8],a[e+9],a[e+10]))*k0;if(k<1e-5)continue;const x=a[e+12],y=a[e+13],z=a[e+14],X=M[0]*x+M[4]*y+M[8]*z+M[12]-p.x,Y=M[1]*x+M[5]*y+M[9]*z+M[13]-p.y,Z=M[2]*x+M[6]*y+M[10]*z+M[14]-p.z;if(X*X+Y*Y+Z*Z<Math.max(80,R*k*300)**2)show=true;}}
    if(show){if(o.userData.smI){o.layers.enable(0);o.userData.smI=0;}}else if(o.layers.mask&1){o.layers.disable(0);o.userData.smI=1;}}}
const _cl={x:1e9,y:0,z:1e9,m:-1,n:0};
export function updateCull(force){
  /* the nearest draw distance is 130 m: half a metre of camera travel can't change what it shows, so the walk over every chunk only
     runs once the camera has moved that far (or the view distance changed), and every tenth frame regardless */
  const p=camera.position;if(!force&&S.viewMul===_cl.m&&++_cl.n<10&&(p.x-_cl.x)**2+(p.y-_cl.y)**2+(p.z-_cl.z)**2<0.25)return;_cl.x=p.x;_cl.y=p.y;_cl.z=p.z;_cl.m=S.viewMul;_cl.n=0;
  _cp.copy(camera.position);const mul=S.viewMul;
  const mulS=Math.min(mul,1.35);/* small street detail stops at a sensible range; buildings & skyline keep the full view distance */
  for(const m of CULLED){const s=m.geometry.boundingSphere,c=m.userData.cull;m.visible=_cp.distanceTo(s.center)-s.radius<c*(c<=240?1:c<=600?mulS:mul);}/* (street detail at its own range whatever the view distance: past it a sill is under a pixel) */
  IMPU.uImpCam.value.copy(_cp);IMPU.uImpD.value=VIBE.curve||!S.impOn?1e9:450;if(IMPU.mesh)IMPU.mesh.visible=IMPU.uImpD.value<1e8;/* (off, every quad of it went off the screen in its vertex shader: 266 000 vertices a frame, ~0.5 ms of GPU, for nothing) */for(const m of IMP_TILES){const b=m.userData.impBox,dx=Math.max(b[0]-_cp.x,0,_cp.x-b[2]),dz=Math.max(b[1]-_cp.z,0,_cp.z-b[3]);m.visible=Math.hypot(dx,dz)<=IMPU.uImpD.value;}
  for(const m of LODS){const s=m.geometry.boundingSphere,u=m.userData,d=_cp.distanceTo(s.center)-(u.lodR??s.radius);/* (lodR: a big merged tile measures from nearer its middle) */let k=0;if(!VIBE.curve)while(k<u.lodD.length&&d>u.lodD[k]+(k<u.lodI?-40:40))k++;/* (40 m of hysteresis; a curved world lifts the far ground into view: full detail) */
    if(k!==u.lodI){u.lodI=k;m.geometry.index=u.lods[k];}}
}

// ---------------------------------------------------------------- materials
export function withSway(m){
  m.onBeforeCompile=(sh)=>{sh.uniforms.uTime=uTime;
    sh.uniforms.uWind=uWind;sh.vertexShader='attribute float sway;\nuniform float uTime;uniform vec4 uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    if(sway>0.0){float ph=uTime*1.55+position.x*0.37+position.z*0.23,wk=0.4+1.2*uWind.z;transformed.x+=sin(ph)*sway*0.07*wk;transformed.z+=cos(ph*0.83+1.7)*sway*0.06*wk;transformed.y+=sin(ph*1.9)*sway*0.01;transformed.xz+=uWind.xy*(uWind.z-0.5)*sway*0.1;}`);
    /* (2026-12-25: what sways and is green is a plant: in winter it withers to straw and carries snow where it faces the sky; the terrace planters, hydrangeas and grasses stood green in the snow) */
    if(m.userData.snowU){sh.uniforms.uPlS=m.userData.snowU;sh.vertexShader='uniform float uPlS;varying float vPlS;\n'+sh.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nvPlS='+(m.userData.snowT?'step(abs(sway-0.25),0.051);if(abs(sway-0.3)<0.0004&&uPlS>0.35)gl_Position=vec4(2.0,2.0,2.0,1.0);/* (a petal: gone under the snow) */':'step(0.0005,sway);'));sh.fragmentShader='uniform float uPlS;varying float vPlS;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 pc=diffuseColor.rgb;float gn=smoothstep(1.03,1.22,pc.g/max(max(pc.r,pc.b),0.001))*vPlS*uPlS;float lm=dot(pc,vec3(0.3,0.6,0.1));vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float up=abs((vec4(fn,0.0)*viewMatrix).y);diffuseColor.rgb=mix(pc,mix(vec3(1.25,0.95,0.62)*lm,vec3(0.80,0.84,0.90),smoothstep(0.45,0.85,up)*0.8),gn);}');}};/* (leaning downwind in the shared wind: uWind.z 0.5 is the old breeze exactly) */
  return m;
}
export const matProps=withSway(new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
export const matPlants=withSway(new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));/* (2026-12-27: the beds and planters of the event places: leaves 0.25, petals 0.3, for winter) */
/* (2026-12-22, light and finish) the cut stone, the sills, the cornices and the concrete were one flat tone and looked like plastic: pale, greyish colours now
   carry a stone's grain, fine and coarse, fixed to the place it stands, and gone by 60 m. Paint, wood and metal keep their flat colour */
if(!Q.low){const sw=matProps.onBeforeCompile;matProps.onBeforeCompile=(sh,r)=>{sw(sh,r);
  sh.vertexShader='varying vec3 vGrW;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    {vec4 gw=vec4(transformed,1.0);
    #ifdef USE_INSTANCING
    gw=instanceMatrix*gw;
    #endif
    vGrW=(modelMatrix*gw).xyz;}`);
  sh.fragmentShader=`varying vec3 vGrW;
  float gr3(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
  float grN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(gr3(i),gr3(i+vec3(1,0,0)),f.x),mix(gr3(i+vec3(0,1,0)),gr3(i+vec3(1,1,0)),f.x),f.y),mix(mix(gr3(i+vec3(0,0,1)),gr3(i+vec3(1,0,1)),f.x),mix(gr3(i+vec3(0,1,1)),gr3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 gc=diffuseColor.rgb;float mx=max(gc.r,max(gc.g,gc.b)),mn=min(gc.r,min(gc.g,gc.b)),st=smoothstep(0.1,0.22,mx)*(1.0-smoothstep(0.3,0.5,(mx-mn)/max(mx,1e-3)));float gd=length(vGrW-cameraPosition);st*=1.0-smoothstep(35.0,60.0,gd);
    if(st>0.01){float fine=(1.0-smoothstep(5.0,14.0,gd))*(grN(vGrW*38.0)-0.5),mid=(1.0-smoothstep(14.0,34.0,gd))*(grN(vGrW*9.0)-0.5),big=grN(vGrW*vec3(1.6,0.7,1.6))-0.5;diffuseColor.rgb*=1.0+st*(fine*0.3+mid*0.2+big*0.26);diffuseColor.rgb*=mix(vec3(1.0),vec3(1.02,1.0,0.965),st*(big+0.5));}}`);};}
export const matGlow=withSway(new THREE.MeshBasicMaterial({vertexColors:true}));
export const matPaint=new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});matPaint.userData.decal=1;
export const matBeam=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
/* light shafts: fade where the cone turns edge-on (its silhouette) and close to the camera, so a cone reads as soft light, not a grey triangle
   (no normals in the batch: the facet's own normal from screen derivatives) */
matBeam.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 vBV;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBV=-mvPosition.xyz;');
  sh.fragmentShader='varying vec3 vBV;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`{vec3 fn=normalize(cross(dFdx(vBV),dFdy(vBV)));float face=abs(dot(fn,normalize(vBV)));float dist=length(vBV);
    outgoingLight*=smoothstep(0.05,0.6,face)*smoothstep(3.0,14.0,dist);}
#include <opaque_fragment>`);};
export const matPuddle=new THREE.MeshPhongMaterial({color:0x0a0c16,specular:0xb0b8ff,shininess:140,transparent:true,opacity:0.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
export const uRim={value:new THREE.Color(0.25,0.3,0.45)};
export function rimify(m){m.onBeforeCompile=(sh)=>{sh.uniforms.uRim=uRim;sh.fragmentShader='uniform vec3 uRim;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`{vec3 vd=normalize(vViewPosition);float rim=1.0-clamp(dot(normal,vd),0.0,1.0);outgoingLight+=uRim*pow(rim,2.2);}\n#include <opaque_fragment>`);};return m;}

// ---------------------------------------------------------------- canvas helpers
export function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function toTex(c,{nearest=true,repeat=true}={}){const t=new THREE.CanvasTexture(c);if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.magFilter=nearest?THREE.NearestFilter:THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return t;}
export const JPF='"Hiragino Sans","Hiragino Kaku Gothic ProN","PingFang TC","Yu Gothic","Noto Sans CJK",Helvetica,Arial,sans-serif';
export const NEON=['#ff2a6d','#05d9e8','#ff6ec7','#39ff88','#fffb96','#ff9f1c','#b967ff','#01cdfe','#ff4a3d','#7dffea','#ffd23f'];
export function lighten(hex,a=0.6){_c.set(hex);_c.lerp(new THREE.Color(1,1,1),a);return '#'+_c.getHexString();}
export function noiseFill(g,w,h,n,a){for(let i=0;i<n;i++){g.fillStyle=chance(0.5)?`rgba(255,255,255,${a*rand()})`:`rgba(0,0,0,${a*rand()*1.4})`;g.fillRect(rand()*w|0,rand()*h|0,1+(rand()*2|0),1+(rand()*2|0));}}
export const glowTex=toTex((()=>{const c=mkCanvas(64,64),g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.12,'rgba(255,255,255,0.7)');gr.addColorStop(0.4,'rgba(255,255,255,0.16)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return c;})(),{nearest:false,repeat:false});
export const heartTex=toTex((()=>{const c=mkCanvas(64,64),g=c.getContext('2d');const heart=(s,o)=>{g.beginPath();g.moveTo(32,52*s+o);g.bezierCurveTo(6,36*s+o,6,12*s+o,22,12*s+o);g.bezierCurveTo(28,12*s+o,32,18*s+o,32,22*s+o);g.bezierCurveTo(32,18*s+o,36,12*s+o,42,12*s+o);g.bezierCurveTo(58,12*s+o,58,36*s+o,32,52*s+o);g.closePath();};
  const gr=g.createRadialGradient(26,22,2,32,32,30);gr.addColorStop(0,'#fff6fa');gr.addColorStop(0.45,'#ffd0e2');gr.addColorStop(1,'#ff86b0');heart(1,0);g.fillStyle=gr;g.fill();g.fillStyle='rgba(255,255,255,0.8)';g.beginPath();g.ellipse(22,21,4.5,3,-0.6,0,TAU);g.fill();return c;})(),{nearest:false,repeat:false});
export const petalTex=toTex((()=>{const c=mkCanvas(32,32),g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();g.ellipse(16,16,7,12,0.6,0,TAU);g.fill();return c;})(),{nearest:false,repeat:false});
export const blobTex=toTex((()=>{const c=mkCanvas(64,64),g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,0.75)');gr.addColorStop(0.55,'rgba(0,0,0,0.4)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return c;})(),{nearest:false,repeat:false});
export function glowText(g,txt,x,y,size,color,core=true,font=JPF,weight=900){g.font=`${weight} ${size}px ${font}`;g.textAlign='center';g.textBaseline='middle';g.shadowColor=color;g.shadowBlur=size*0.55;g.fillStyle=color;g.fillText(txt,x,y);g.shadowBlur=size*0.2;g.fillText(txt,x,y);if(core){g.shadowBlur=0;g.fillStyle=lighten(color,0.65);g.fillText(txt,x,y);}g.shadowBlur=0;}

// ---------------------------------------------------------------- facade textures (16m x 16m tiles)
const WARM=['#ffcf8a','#ffcf8a','#ffe2b0','#fff1d0','#ffb870'],COOL=['#cfe8ff','#e6fff4','#bfe0ff','#fff4d8'],MIX=['#ffcf8a','#ffe2b0','#9fe8ff','#ff9ad5','#b0ffcf','#fff1d0','#8fb0ff'];
export const FAC={};
// lit windows that differ façade by façade: window size & floor height, how busy the building is, whole office floors
// left on or dark, warm / neutral / cool / fluorescent light, brightness, the odd half-drawn blind
export const APTU={aptOn:{value:0},aptC:{value:new THREE.Vector3()},aptH:{value:new THREE.Vector3(1,1,1)},aptR:{value:0}};
/* (2026-12-21, the owner: windows deeper, interior mapping, stained glass) a lit window at night is a room, not a sticker: the view ray
   goes into a box behind the pane (back wall, side walls, floor, ceiling, shifting as the camera moves) lit by one lamp (a pendant, a
   standard lamp in a back corner, a table lamp, or a screen's cool flicker), so the light is strongest at the back and falls off toward
   the frame; one shape at most on the back wall (a shelf of books, a picture, a doorway) and now and then a plant against the light, all
   soft and dim, then frosted by the glass. ro: the point on the glass (x from the pane's middle, y up from the room's floor, z 0), rd: the
   view ray in the same frame (z into the room), pm: the pane in metres, fk: the flat's number. Returns the room's light (about 1 on
   average) in rgb and the lamp's hot core in a. wCover: what hangs at the glass (a sheer, a blind part way down, drapes), x how much of
   the room shows, y the light let through. wrTemp: the flat's bulbs (tungsten, warm LED, neutral, a cool LED). winDeep 0 turns it off */
export const SKYR_GLSL=`
#ifndef MIKO_SKYR
#define MIKO_SKYR
uniform vec3 uSkyH,uSkyZ;
/* (2026-12-22, light and finish) what a pane throws back by day: from the street an upper window shows the sky, a lower one the fronts across the way, more at a
   glancing angle; each pane of old glass sits a hair out of true (id), so the picture breaks from pane to pane. Black at night */
vec3 skyPane(vec3 wp,vec3 n,float id){vec3 I=normalize(wp-cameraPosition);vec3 m=normalize(n+vec3(fract(id*7.13)-0.5,(fract(id*3.71)-0.5)*1.4,fract(id*11.9)-0.5)*0.07);if(dot(m,I)>0.0)m=-m;vec3 r=reflect(I,m);
  float f=0.2+0.7*pow(1.0-min(abs(dot(m,I)),1.0),2.6),a=dot(wp.xz,vec2(-n.z,n.x)),rl=0.5-0.35*smoothstep(2.0,22.0,wp.y)+0.09*sin(floor(a/7.0)*2.4)+0.05*sin(floor(a/3.1)*1.7),w=0.035+min(fwidth(r.y),0.12)*2.0,s=smoothstep(rl-w,rl+w,r.y);
  return mix(uSkyH*vec3(0.3,0.275,0.25)*(0.8+0.3*sin(a*1.9)*sin(r.y*17.0)),mix(uSkyH,uSkyZ,clamp((r.y-0.1)*1.3,0.0,1.0)),s)*f;}
#endif
`;
export const WROOM_GLSL=`
#ifndef MIKO_WDEEP
#define MIKO_WDEEP
uniform float winDeep;uniform float winT;
float wrH(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
vec3 wrTemp(float fk){float t=fract(fk*5.31);return t<0.45?vec3(1.0,0.8,0.58):t<0.8?vec3(1.0,0.9,0.76):t<0.93?vec3(0.97,0.96,0.93):vec3(0.86,0.93,1.0);}
vec2 wCover(vec2 pq,vec2 pm,float fk){float cv=fract(fk*23.7);
  if(cv<0.16)return vec2(0.3,0.86+0.14*sin(pq.x*pm.x*26.0+sin(pq.y*4.0)*1.5));
  if(cv<0.3){float b=0.42+0.4*fract(fk*7.9),bl=smoothstep(b-0.012,b+0.012,pq.y);return vec2(1.0-bl,mix(1.0,0.5+0.1*pq.y,bl)*(1.0-0.6*(1.0-smoothstep(0.0,0.035,abs(pq.y-b)))));}
  if(cv<0.44){float dr=1.0-smoothstep(0.12,0.2,min(pq.x,1.0-pq.x));return vec2(1.0-dr,mix(1.0,0.2+0.08*sin(pq.x*pm.x*30.0),dr));}
  return vec2(1.0);}
vec4 wRoom(vec3 ro,vec3 rd,vec2 pm,float fk,float sill){
  float h1=fract(fk*91.7),h2=fract(fk*13.37),h3=fract(fk*71.13),h4=fract(fk*37.91),sd=h3<0.5?-1.0:1.0;
  float RW=max(pm.x*1.8,2.4),RH=max(2.7,sill+pm.y+0.3),RD=3.0+1.8*h2;rd+=vec3(1e-5);
  vec3 tb=(mix(vec3(-0.5*RW,0.0,0.0),vec3(0.5*RW,RH,RD),step(0.0,rd))-ro)/rd;float th=min(min(tb.x,tb.y),tb.z);vec3 hp=ro+rd*th;
  vec3 fn=th==tb.z?vec3(0.0,0.0,-1.0):th==tb.x?vec3(-sign(rd.x),0.0,0.0):vec3(0.0,-sign(rd.y),0.0);
  vec3 Lp=h1<0.4?vec3((h2-0.5)*RW*0.4,RH-0.55,RD*(0.45+0.2*h3)):h1<0.7?vec3(sd*RW*0.33,1.45,RD*0.8):h1<0.92?vec3((h3-0.5)*RW*0.5,0.95,RD*0.68):vec3(sd*RW*0.2,0.85,RD-0.25);
  float scr=step(0.92,h1),fl=1.0-scr*(0.3+0.22*sin(winT*7.3+fk*40.0)*sin(winT*2.1+fk*17.0)+0.18*(wrH(vec3(floor(winT*4.0),fk,1.0))-0.5));
  vec3 dl=Lp-hp;float d2=dot(dl,dl),ir=(0.3+0.7*max(dot(fn,dl*inversesqrt(d2)),0.0))/(0.5+d2*0.32);
  float pk=fract(fk*3.77);vec3 wc=pk<0.4?vec3(0.86,0.8,0.7):pk<0.6?vec3(0.68,0.74,0.64):pk<0.8?vec3(0.66,0.7,0.8):vec3(0.84,0.66,0.56);
  vec3 alb=fn.y>0.5?vec3(0.5,0.34,0.22):fn.y<-0.5?vec3(0.9,0.88,0.84):wc*(fn.z<-0.5?1.0:0.88);float sh=1.0;
  if(fn.z<-0.5){vec2 b=hp.xy;float sx=(h4-0.5)*RW*0.45;
    if(h2<0.4){float sy=1.45+0.4*h3,inx=1.0-smoothstep(0.5,0.56,abs(b.x-sx));sh-=0.55*inx*(1.0-smoothstep(0.015,0.04,abs(b.y-sy)));
      sh-=0.35*inx*step(sy,b.y)*(1.0-smoothstep(0.17,0.24,b.y-sy+0.05*sin(b.x*31.0)))*step(0.3,fract(b.x*8.0+h1*5.0));}
    else if(h2<0.7){vec2 q=abs(b-vec2(-sx,1.6))-vec2(0.34,0.24);float pf=max(q.x,q.y);sh-=0.4*(1.0-smoothstep(0.0,0.03,abs(pf+0.02)))+0.12*step(pf,-0.04);}
    else{sh-=0.6*(1.0-smoothstep(-0.03,0.03,max(abs(b.x+sx*1.3)-0.45,b.y-2.05)));}}
  if(h4>0.55){float zp=0.9+0.5*h3;if(zp<th*rd.z){vec2 c=(ro+rd*(zp/rd.z)).xy-vec2(-sd*RW*0.3,0.0);
    float leaf=1.0-smoothstep(0.24,0.32,length((c-vec2(0.0,1.05))*vec2(1.0,1.3))+0.06*sin(atan(c.y-1.05,c.x)*7.0));sh-=0.7*max(leaf,(1.0-smoothstep(0.14,0.17,abs(c.x)))*step(c.y,0.55));}}
  vec3 rf=alb*ir*max(sh,0.08)*2.6*fl;vec3 lr=Lp-ro;float ls=dot(lr,rd)/dot(rd,rd);vec3 lc=ro+rd*ls-Lp;float core=(ls>0.0&&ls<th)?exp(-dot(lc,lc)*120.0):0.0;
  return vec4(mix(rf,rf*vec3(0.62,0.76,1.1),scr),core*fl);}
#endif
`;
export const WINGLSL=`
#ifndef MIKO_WINN
#define MIKO_WINN
uniform float winN;
#endif
${SKYR_GLSL}
${WROOM_GLSL}
float wh3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
vec3 winLight(vec3 wp,vec3 n,float ppl){
  vec2 nn=normalize(n.xz+vec2(1e-4));float fid=wh3(vec3(floor(dot(wp.xz,nn)*0.5+0.25),nn*7.0));float bid=wh3(vec3(floor(wp.x/45.0),floor(wp.z/45.0),3.1));
  float u=dot(wp.xz,vec2(-nn.y,nn.x));float ww=1.3+fid*1.2,fh=3.0+fract(fid*7.3)*1.1;vec2 c=vec2(u/ww,wp.y/fh),cell=floor(c),f=fract(c);
  float fx=0.1+fract(fid*13.0)*0.14,fy=0.13+fract(fid*29.0)*0.12;float frame=step(fx,f.x)*step(f.x,1.0-fx)*step(fy,f.y)*step(f.y,1.0-fy);
  float occ=mix(0.015,0.26,pow(fract(fid*3.7+bid),1.8));float floorOn=step(0.965,wh3(vec3(cell.y,fid*31.0,1.0))),floorOff=step(wh3(vec3(cell.y,fid*17.0,2.0)),0.22);
  /* lights off in most flats: two panes a flat, three flats in ten with someone home (most panes lit), the rest nearly all dark, and only
     about one whole-lit office floor in five left on: 22% of what used to glow */
  float ap=wh3(vec3(floor(cell.x*0.5)+0.5,cell.y,fid*53.0+bid)),keep=step(wh3(vec3(cell+0.37,fid*67.0)),mix(0.035,0.62,step(ap,0.3)));
  float r=wh3(vec3(cell,fid*91.0));float on=max(step(r,occ)*(1.0-floorOff)*keep,floorOn*step(r,0.9)*step(wh3(vec3(cell.y,fid*41.0,4.0)),0.22));
  float k=wh3(vec3(cell+11.0,fid));vec3 col=k<0.5?vec3(1.0,0.64,0.32):k<0.78?vec3(1.0,0.84,0.6):k<0.93?vec3(0.78,0.88,1.0):vec3(0.55,0.68,1.0);
  float bright=0.28+0.42*wh3(vec3(cell+5.0,fid));float blind=wh3(vec3(cell+3.0,fid))<0.22?mix(0.35,1.0,smoothstep(0.42,0.58,f.y)):1.0;
  /* frosted: the light pools soft in the middle of the pane and falls off to the frame; a third of them with curtains drawn to the sides */
  col*=mix(1.22,0.5,smoothstep(0.08,0.72,length((f-vec2(0.5,0.6))*vec2(1.5,1.15))));
  if(wh3(vec3(cell+9.1,fid))<0.33)col*=0.4+0.6*smoothstep(fx+0.02,fx+0.17,f.x)*smoothstep(fx+0.02,fx+0.17,1.0-f.x);
  /* someone home in one lit window out of twenty (ppl 0: never, at street level): a soft backlit shape, no face — standing, sat low, or a cat on the sill */
  if(ppl>0.5&&on>0.5&&blind>0.5){float pr=wh3(vec3(cell+7.7,fid));if(pr<0.05){float lx=f.x*ww,ly=f.y*fh,pc=ww*(0.3+0.4*fract(pr*53.1)),sl=fy*fh,sil;
    if(pr<0.017){vec2 q=vec2((lx-pc)/0.2,(ly-sl-0.1)/0.1);sil=max(1.0-smoothstep(0.7,1.1,length(q)),1.0-smoothstep(0.05,0.1,length(vec2(lx-pc-0.2,ly-sl-0.22))));}
    else{float hy=sl+(pr<0.034?0.95:1.3);sil=max(1.0-smoothstep(0.08,0.14,length(vec2(lx-pc,(ly-hy)*0.85))),(1.0-smoothstep(0.75,1.1,length(vec2((lx-pc)/0.27,(ly-hy+0.45)/0.34))))*step(ly,hy-0.2));
      sil=max(sil,(1.0-smoothstep(0.16,0.24,abs(lx-pc)))*step(ly,hy-0.42));}
    col*=1.0-0.62*sil;}}
  /* (2026-12-21, the owner: windows deeper, interior mapping, stained glass) the flat's own bulbs, a room behind the glass up close (wRoom), its light on the sill below */
  float pool=0.0;if(winDeep>0.5&&on*winN>0.02){float fk=wh3(vec3(floor(cell.x*0.5)+0.5,cell.y,fid*53.0+bid+0.7));col=mix(col,dot(col,vec3(0.3,0.59,0.11))*wrTemp(fk)*1.1,0.5);
    vec3 vI=wp-cameraPosition;float cd=length(vI);vI/=max(cd,1e-3);
    if(frame>0.5&&cd<90.0){vec2 fr2=vec2(fx,fy),pm=vec2(ww,fh)*(1.0-2.0*fr2),pq=(f-fr2)/(1.0-2.0*fr2);float fd=1.0-smoothstep(45.0,90.0,cd);
      vec4 rm=wRoom(vec3((pq.x-0.5)*pm.x,f.y*fh,0.0),vec3(dot(vI.xz,vec2(-nn.y,nn.x)),vI.y,max(abs(dot(vI.xz,nn)),0.05)),pm,fk,fy*fh);
      col=col*mix(vec3(1.0),rm.rgb,fd*0.85)+dot(col,vec3(0.3,0.59,0.11))*wrTemp(fk)*rm.a*1.8*fd;}
    pool=(1.0-frame)*step(fx,f.x)*step(f.x,1.0-fx)*step(f.y,fy)*exp(-(fy-f.y)*fh*7.0)*0.45;}
  // unlit rooms aren't pitch black: tinted glass with the sky in it (brighter up the pane and at a glancing angle), a sheen sliding by
  vec3 V=normalize(cameraPosition-wp);float fr=pow(1.0-abs(dot(V.xz,nn)),3.0),st=pow(max(0.0,sin(u*0.55+wp.y*0.9+(V.x+V.z)*6.0)),14.0);
  vec3 refl=vec3(0.026,0.032,0.046)*(0.7+0.6*f.y)+vec3(0.045,0.06,0.09)*fr*(0.5+0.5*f.y)+vec3(0.04,0.048,0.064)*st;
  return col*on*(frame*blind+pool)*bright*winN+(refl*(1.0+0.6*(1.0-winN))+skyPane(wp,vec3(nn.x,0.0,nn.y),wh3(vec3(cell+floor(f*2.0)*0.31,fid*5.0))))*frame*(1.0-on*winN);}/* (by day (winN 0) the rooms go dark behind the glass and the sky in the panes is a day's) */
vec3 winLight(vec3 wp,vec3 n){return winLight(wp,n,1.0);}
`;
/* street level reads dark except where a business is: a map of the town's ground storeys, 2 m a texel (built once by world.js from its
   façades): R,G the pavement height (dm, +100 m), B 255 a business front (or one of the ~15% of plain fronts left lit), 100 a plain
   front, 0 no façade known (then 12 m cells pick, 15% lit). gfLit(wp) is 0 for a window in a dark street storey, 1 elsewhere;
   gfUp(wp) is 1 above the street storey (window people only up there) */
export const GFU={gfMap:{value:null},gfBox:{value:new THREE.Vector4(0,0,1,1)},gfOn:{value:0},winN:{value:1},winDeep:{value:Q.low?0:1},winT:uTime,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z};/* (winDeep, winT: the rooms behind lit panes and their clock, WROOM_GLSL; off on the low tier) *//* winN: the windows' night, 1 lit as ever, 0 by day (applyTOD) */
export const GFGLSL=`
#ifndef MIKO_WINN
#define MIKO_WINN
uniform float winN;
#endif
${SKYR_GLSL}
uniform sampler2D gfMap;uniform vec4 gfBox;uniform float gfOn;
vec2 gfState(vec3 wp){if(gfOn<0.5)return vec2(1.0,1.0);vec2 uv=(wp.xz-gfBox.xy)*gfBox.zw;if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0)return vec2(1.0,step(6.0,wp.y));
  vec4 t=texture2D(gfMap,uv);float gy=(t.r*65280.0+t.g*255.0)*0.1-100.0;if(wp.y>gy+4.4)return vec2(1.0,1.0);
  if(t.b>0.7)return vec2(1.0,0.0);if(t.b>0.2)return vec2(0.0,0.0);
  return vec2(step(0.85,fract(sin(dot(floor(wp.xz/12.0),vec2(12.9898,78.233)))*43758.5453)),0.0);}
float gfLit(vec3 wp){return gfState(wp).x;}
`;
export function buildGroundMask(facs,groundAt,fineAt,spanOf,step=2){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(const F of facs){for(const [x,z] of [[F.ax,F.az],[F.ax+F.tx*F.len,F.az+F.tz*F.len]]){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}}
  if(!(x1>x0))return null;x0-=8;z0-=8;x1+=8;z1+=8;const W=Math.ceil((x1-x0)/step),H=Math.ceil((z1-z0)/step),D=new Uint8Array(W*H*4);
  const put=(i,h,b)=>{const v=Math.max(0,Math.min(65535,Math.round((h+100)*10)));D[i]=v>>8;D[i+1]=v&255;D[i+2]=b;};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)put((j*W+i)*4,groundAt(x0+(i+0.5)*step,z0+(j+0.5)*step),0);
  const stamp=(F,u0,u1,b)=>{for(let u=u0;u<=u1;u+=0.5){const px=F.ax+F.tx*u,pz=F.az+F.tz*u,h=fineAt(px+F.nx*1.2,pz+F.nz*1.2);for(let o=-2.2;o<=2.2;o+=0.5){const i=Math.floor((px+F.nx*o-x0)/step),j=Math.floor((pz+F.nz*o-z0)/step);if(i>=0&&j>=0&&i<W&&j<H)put((j*W+i)*4,h,b);}}};
  let lucky=0,plain=0,bizN=0;
  for(const F of facs){const h=Math.sin(F.mx*12.9898+F.mz*78.233)*43758.5453,keep=h-Math.floor(h)<0.15;keep?lucky++:plain++;stamp(F,0,F.len,keep?255:100);}
  for(const F of facs)for(const bz of F.biz||[]){const sp=spanOf(bz);if(sp>0){bizN++;stamp(F,Math.max(0,bz.s-sp),Math.min(F.len,bz.s+sp),255);}}
  const t=new THREE.DataTexture(D,W,H,THREE.RGBAFormat,THREE.UnsignedByteType);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.flipY=false;t.needsUpdate=true;
  t.onUpdate=()=>{t.onUpdate=null;t.image.data=null;};/* (the page sits near the heap limit: the GPU keeps the only copy) */
  GFU.gfMap.value=t;GFU.gfBox.value.set(x0,z0,1/(W*step),1/(H*step));GFU.gfOn.value=1;return {W,H,lucky,plain,bizN};}
/* a room behind street-level glass on a plain (not a business) front: its lights off, the room barely seen */
export function gfDim(m,nc=0){const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);Object.assign(sh.uniforms,GFU,APTWIN);
    sh.vertexShader='varying vec3 vGfW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvGfW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    /* (2026-12-21, the owner: windows deeper, interior mapping, stained glass) nc, the atlas's cells a side: the painted room stands a third
       of a metre behind the glass, so it slides behind the frame as the view turns (held to its own cell, darker where the view runs past it, as a
       room's side wall would be). 0: flat as before */
    const px=nc>0?`{vec3 qx=dFdx(vGfW),qy=dFdy(vGfW);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);float det=ux.x*uy.y-uy.x*ux.y;det=abs(det)<1e-14?1e-14:det;
       vec3 dU=(qx*uy.y-qy*ux.y)/det,dV=(qy*ux.x-qx*uy.x)/det;float mu=max(length(dU),1e-4),mv=max(length(dV),1e-4);vec3 tU=dU/mu,tV=dV/mv,nO=cross(tU,tV),vI=normalize(vGfW-cameraPosition);if(dot(nO,vI)>0.0)nO=-nO;
       vec2 c0=floor(vMapUv*${nc.toFixed(1)})/${nc.toFixed(1)},su=vMapUv+vec2(dot(vI,tU),dot(vI,tV))/max(-dot(vI,nO),0.2)*0.3/vec2(mu,mv)*winDeep;gUv=clamp(su,c0+0.01/${nc.toFixed(1)},c0+0.99/${nc.toFixed(1)});
       gSide=1.0-0.45*smoothstep(0.0,0.3,length((su-gUv)*vec2(mu,mv)));}`:'';
    sh.fragmentShader='varying vec3 vGfW;uniform vec4 aptWB,aptWL,aptWS;\n'+GFGLSL+(nc>0?WROOM_GLSL:'')+sh.fragmentShader.replace('#include <map_fragment>',`vec3 gRefl=vec3(0.0);float gAptL=0.5;vec2 gUv=vMapUv;float gSide=1.0;${px}
      {vec2 gs=gfState(vGfW);vec2 tz=vMapUv*vec2(textureSize(map,0)),dx=dFdx(tz),dy=dFdy(tz);float l0=0.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1e-6));
       vec4 sc=textureLod(map,gUv,max(l0,min(l0+mix(1.3,3.0,gs.y),4.6)));sc.rgb*=gSide;float cd=length(cameraPosition-vGfW);
       sc.rgb*=1.0+(fract(sin(dot(floor(vGfW*48.0),vec3(12.9898,78.233,45.164)))*43758.5453)-0.5)*0.16*(1.0-smoothstep(3.0,12.0,cd));
       sc.rgb=mix(sc.rgb,vec3(dot(sc.rgb,vec3(0.3,0.59,0.11))),0.18*gs.y);diffuseColor*=sc;
       float gl=gfLit(vGfW);diffuseColor.rgb=mix(diffuseColor.rgb*0.2+vec3(0.012,0.016,0.024),diffuseColor.rgb,gl);
       gAptL=dot(sc.rgb,vec3(0.3,0.59,0.11));
       vec3 gn=normalize(cross(dFdx(vGfW),dFdy(vGfW))),V=(cameraPosition-vGfW)/max(cd,1e-3);float fr=pow(1.0-abs(dot(gn,V)),3.0),st=pow(max(0.0,sin((vGfW.x+vGfW.z)*0.55+vGfW.y*0.9+(V.x+V.z)*6.0)),14.0);
       gRefl=vec3(0.042,0.054,0.078)*(0.45+1.6*fr)*(0.8+0.4*smoothstep(-1.0,1.0,V.y))+vec3(0.06,0.072,0.095)*st+skyPane(vGfW,dot(gn,V)<0.0?-gn:gn,fract(sin(floor(dot(vGfW.xz,vec2(-gn.z,gn.x))/1.3)*12.9+floor(vGfW.y/3.2)*78.2)*43758.5));}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      if(aptWS.w>0.5){vec2 aw=vGfW.xz-aptWB.xy;float au=aw.x*aptWB.z-aw.y*aptWB.w,av=aw.x*aptWB.w+aw.y*aptWB.z,ay=vGfW.y-aptWL.w;/* the flat's own panes on Rue King, at night from the town: what its rooms give (flatlights.js) */
        if(au>3.6&&au<10.7&&av>9.6&&av<12.5&&ay>-0.2&&ay<2.9)diffuseColor.rgb=(au<7.1?aptWL.rgb:aptWS.rgb)*(0.45+0.6*gAptL);}`)
      .replace('#include <envmap_fragment>','#include <envmap_fragment>\noutgoingLight+=gRefl;');};
  const ck=m.customProgramCacheKey;m.customProgramCacheKey=()=>(ck?ck.call(m):'')+'|gf'+(nc||'');return m;}
/* every pane painted also gets a number (128 + n, in paint order: neighbours on a floor run on) on a third canvas, which goes into the
   emissive layer's alpha: the shader turns most of them off per copy of the tile, a flat (two panes) at a time, and knows glass from wall */
let _wc=null,_wn=0,_wr=null;const wid=(x,y,w,h)=>{if(!_wc)return;const x0=Math.floor(x),y0=Math.floor(y);if(_wr){const k=(_wn%127)*4;_wr[k]=Math.max(0,x0);_wr[k+1]=Math.max(0,y0);_wr[k+2]=Math.min(255,Math.ceil(x+w));_wr[k+3]=Math.min(255,Math.ceil(y+h));}/* (2026-12-21, the owner: windows deeper, interior mapping, stained glass) each pane's box too, so the shader knows where in its pane a texel sits */_wc.fillStyle=`rgb(${128+(_wn++%127)},0,0)`;_wc.fillRect(x0,y0,Math.ceil(x+w)-x0,Math.ceil(y+h)-y0);};
function winDraw(g,e,x,y,w,h,lit,cols,{arch=false,blinds=true,frame=null}={}){wid(x,y,w,h);
  const path=(c)=>{c.beginPath();if(arch){c.moveTo(x,y+h);c.lineTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,PI,0);c.lineTo(x+w,y+h);c.closePath();}else c.rect(x,y,w,h);};
  if(frame){g.fillStyle=frame;g.fillRect(x-2,y-2,w+4,h+4);}
  if(lit){const col=pick(cols);g.fillStyle=col;g.globalAlpha=0.5;path(g);g.fill();g.globalAlpha=1;e.fillStyle=col;path(e);e.fill();
    const k=rand();if(blinds&&k<0.3){e.fillStyle='rgba(0,0,0,0.45)';for(let yy=y+2;yy<y+h;yy+=4)e.fillRect(x,yy,w,2);}else if(k<0.5){e.fillStyle='rgba(0,0,0,0.7)';e.fillRect(x+w*0.55,y,w*0.45,h);}else if(k<0.62){e.fillStyle='rgba(10,20,10,0.85)';e.beginPath();e.arc(x+w*0.3,y+h,h*0.4,PI,0);e.fill();}
    const gr=e.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'rgba(0,0,0,0.3)');gr.addColorStop(1,'rgba(0,0,0,0)');e.fillStyle=gr;e.fillRect(x,y,w,h);}
  else{g.fillStyle='#1c2029';path(g);g.fill();g.fillStyle='rgba(120,140,200,0.12)';g.beginPath();g.moveTo(x,y+h);g.lineTo(x+w*0.35,y);g.lineTo(x+w*0.55,y);g.lineTo(x+w*0.2,y+h);g.fill();}
}
/* each facade also gets two quieter variants for the shells' other faces: key+'#P' a party wall (no windows at all) and key+'#K' a back
   (about one window in three). The window helpers are swapped out while the tile draws; the faces with painted surrounds round
   every window keep the plain brick or flat wall for a party wall, and all their windows on a back. */
const FAC_SURR=new Set(['triplex','triplex2','painted','loft','brick','duplex']);
function mkFac(key,draw,emI=0.95,o={}){
  const S=256,cm=mkCanvas(S,S),ce=mkCanvas(S,S),ci=mkCanvas(S,S),g=cm.getContext('2d'),e=ce.getContext('2d'),wc0=_wc;e.fillStyle='#000';e.fillRect(0,0,S,S);
  _wc=ci.getContext('2d');_wc.fillStyle='#000';_wc.fillRect(0,0,S,S);_wn=0;const wr0=_wr;_wr=new Uint8Array(512);
  const w0=winDraw,s0=sash;let n=0;if(o.blank){winDraw=()=>{};sash=()=>{};}else if(o.sparse&&!FAC_SURR.has(o.base)){winDraw=(...a)=>{if(n++%3===0)w0(...a);};sash=(...a)=>{if(n++%3===0){const wd=winDraw;winDraw=w0;s0(...a);winDraw=wd;}};}
  const wr=_wr;try{draw(g,e,S);}finally{winDraw=w0;sash=s0;_wc=wc0;_wr=wr0;}
  if(o.blank&&FAC_SURR.has(o.base)){const wl=g.__wall||'#8a7a6a';if(o.base==='painted'){g.fillStyle=wl;g.fillRect(0,0,S,S);noiseFill(g,S,S,3000,0.1);}else brick(g,S,wl,'rgba(40,20,15,0.3)');e.fillStyle='#000';e.fillRect(0,0,S,S);}
  g.fillStyle=g.__wall||'#555';g.fillRect(0,S-3,3,3);e.fillStyle='#000';e.fillRect(0,S-3,3,3);
  FAC[key]=new THREE.MeshLambertMaterial({map:toTex(cm),emissiveMap:toTex(ce),emissive:0xffffff,emissiveIntensity:emI,vertexColors:true});FAC[key].userData.idc=ci;FAC[key].userData.wr=wr;
  // break up the repeating tile: every copy of the tile on every façade gets its own mood — some dark, some dimmer or
  // brighter, warmer or cooler — so whole streets of buildings stop lighting up in the same pattern
  FAC[key].onBeforeCompile=sh=>{sh.vertexShader='varying vec3 vFW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFW=(modelMatrix*vec4(position,1.0)).xyz;');
    sh.fragmentShader='varying vec3 vFW;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec2 tl=floor(vEmissiveMapUv*2.0);float h=fract(sin(dot(vec3(tl,floor(vFW.x*0.07)+floor(vFW.z*0.07)*13.0+floor(vFW.y*0.1)*3.0),vec3(12.9898,78.233,45.164)))*43758.5453);
       vec3 tint=h<0.35?vec3(1.05,0.82,0.62):h<0.75?vec3(1.0):vec3(0.8,0.9,1.15);totalEmissiveRadiance*=step(0.22,h)*(0.5+0.75*fract(h*7.13))*tint;}`);};
  if(!o.blank&&!o.sparse&&key!=='silo'){mkFac(key+'#P',draw,emI,{blank:true,base:key});mkFac(key+'#K',draw,emI,{sparse:true,base:key});}
}
function brick(g,S,col,mortar){g.fillStyle=col;g.fillRect(0,0,S,S);noiseFill(g,S,S,2500,0.1);g.fillStyle=mortar;for(let y=0;y<S;y+=4){g.fillRect(0,y,S,1);for(let x=(y/4%2)*4;x<S;x+=8)g.fillRect(x,y,1,4);}}
mkFac('stone',(g,e,S)=>{g.__wall='#8f8a84';g.fillStyle='#8f8a84';g.fillRect(0,0,S,S);noiseFill(g,S,S,3000,0.12);g.fillStyle='rgba(0,0,0,0.18)';for(let y=0;y<S;y+=8){g.fillRect(0,y,S,1);for(let x=(y/8%2)*12;x<S;x+=24)g.fillRect(x,y,1,8);}
  for(let f=0;f<5;f++)for(let b=0;b<4;b++){const x=b*64+19,y=f*51.2+10;winDraw(g,e,x,y,26,34,chance(0.24),WARM,{arch:true,frame:'#6a655f'});g.fillStyle='#a8a29a';g.fillRect(x+10,y-4,6,5);g.fillRect(x-4,y+36,34,3);}});
/* Silo n°5: poured concrete and nothing else (an abandoned grain elevator has no windows): formwork lifts, rain streaks, rust bleeding from the ties */
mkFac('silo',(g,e,S)=>{g.__wall='#8a867e';g.fillStyle='#8a867e';g.fillRect(0,0,S,S);noiseFill(g,S,S,4000,0.1);g.fillStyle='rgba(0,0,0,0.12)';for(let y=0;y<S;y+=S/8)g.fillRect(0,y,S,2);
  for(let i=0;i<70;i++){const x=Math.random()*S,w=1+Math.random()*4,h=S*(0.2+Math.random()*0.8);const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(40,36,30,0.28)');gr.addColorStop(1,'rgba(40,36,30,0)');g.fillStyle=gr;g.fillRect(x,Math.random()*S*0.3,w,h);}
  for(let i=0;i<26;i++){const x=Math.random()*S,y=Math.random()*S;g.fillStyle='rgba(120,60,30,0.35)';g.fillRect(x,y,2,2);const gr=g.createLinearGradient(0,y,0,y+40);gr.addColorStop(0,'rgba(120,60,30,0.25)');gr.addColorStop(1,'rgba(120,60,30,0)');g.fillStyle=gr;g.fillRect(x,y,2,40);}
  e.fillStyle='#000';e.fillRect(0,0,S,S);},0);
mkFac('stone2',(g,e,S)=>{g.__wall='#7f7a74';g.fillStyle='#7f7a74';g.fillRect(0,0,S,S);noiseFill(g,S,S,3000,0.12);
  for(let f=0;f<5;f++){g.fillStyle='rgba(255,255,255,0.1)';g.fillRect(0,f*51.2+46,S,4);for(let b=0;b<4;b++){winDraw(g,e,b*64+16,f*51.2+8,32,32,chance(0.24),WARM,{frame:'#5a5550'});}}});
mkFac('glass',(g,e,S)=>{g.__wall='#12202e';g.fillStyle='#12202e';g.fillRect(0,0,S,S);const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(0,'rgba(90,130,190,0.25)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,S,S);
  for(let f=0;f<8;f++){const p=R(0.05,0.65);for(let b=0;b<16;b++){const x=b*16,y=f*32;if(chance(p)){const c=pick(COOL);wid(x+1,y+3,14,24);e.fillStyle=c;e.fillRect(x+1,y+3,14,24);g.fillStyle=c;g.globalAlpha=0.35;g.fillRect(x+1,y+3,14,24);g.globalAlpha=1;if(chance(0.3)){e.fillStyle='rgba(0,0,0,0.5)';e.fillRect(x+3,y+14,4,13);}}}
    g.fillStyle='#0a1018';g.fillRect(0,f*32+27,S,5);e.fillStyle='#000';e.fillRect(0,f*32+27,S,5);}
  g.fillStyle='rgba(160,190,220,0.25)';for(let x=0;x<S;x+=16)g.fillRect(x,0,1,S);},1.05);
mkFac('glass2',(g,e,S)=>{g.__wall='#0d2a2c';g.fillStyle='#0d2a2c';g.fillRect(0,0,S,S);
  for(let f=0;f<6;f++){const y=f*42.6;g.fillStyle='#284a4c';g.fillRect(0,y,S,14);g.fillStyle='#07181a';g.fillRect(0,y+14,S,28);for(let x=0;x<S;x+=R(10,40)){const w=R(8,40);if(chance(0.4)){const c=pick(COOL);wid(x,y+16,w,24);e.fillStyle=c;e.fillRect(x,y+16,w,24);}}}},1.05);
mkFac('ribs',(g,e,S)=>{g.__wall='#7a7e86';g.fillStyle='#1a1e26';g.fillRect(0,0,S,S);for(let f=0;f<8;f++)for(let x=0;x<S;x+=8){if(chance(0.3)){const c=pick(COOL);wid(x+3,f*32+4,4,24);e.fillStyle=c;e.fillRect(x+3,f*32+4,4,24);}}g.fillStyle='#8a8e96';for(let x=0;x<S;x+=8)g.fillRect(x,0,3,S);for(let f=0;f<8;f++){g.fillStyle='#5a5e66';g.fillRect(0,f*32,S,3);}},1.0);
mkFac('office',(g,e,S)=>{g.__wall='#5c5e64';g.fillStyle='#5c5e64';g.fillRect(0,0,S,S);noiseFill(g,S,S,2000,0.1);for(let f=0;f<8;f++)for(let b=0;b<8;b++)winDraw(g,e,b*32+5,f*32+6,22,20,chance(0.24),COOL,{blinds:true});},1.0);
mkFac('triplex',(g,e,S)=>{g.__wall='#b09282';brick(g,S,'#b09282','rgba(40,20,15,0.25)');
  for(let f=0;f<5;f++)for(let b=0;b<3;b++){const x=b*85+22,y=f*51.2+8;g.fillStyle='#ece6dc';g.fillRect(x-4,y-5,48,4);winDraw(g,e,x,y,40,36,chance(0.24),WARM,{frame:'#ece6dc'});g.fillStyle='#ece6dc';g.fillRect(x+19,y,2,36);g.fillStyle='#6a4a3a';g.fillRect(x-3,y+38,46,4);}});
mkFac('triplex2',(g,e,S)=>{g.__wall='#948a80';brick(g,S,'#948a80','rgba(30,25,20,0.25)');
  for(let f=0;f<5;f++)for(let b=0;b<3;b++){const x=b*85+24,y=f*51.2+10;winDraw(g,e,x,y,36,34,chance(0.24),WARM,{frame:'#3a3230',arch:chance(0.3)});g.fillStyle='#d8d2c8';g.fillRect(x-3,y+36,42,3);}});
mkFac('painted',(g,e,S)=>{g.__wall='#d2c8bc';g.fillStyle='#d2c8bc';g.fillRect(0,0,S,S);noiseFill(g,S,S,3000,0.1);
  for(let f=0;f<5;f++)for(let b=0;b<4;b++){const x=b*64+18,y=f*51.2+10;g.fillStyle='rgba(0,0,0,0.35)';g.fillRect(x-9,y,7,32);g.fillRect(x+30,y,7,32);winDraw(g,e,x,y,28,32,chance(0.24),MIX,{frame:'#f0ece4'});}});
mkFac('loft',(g,e,S)=>{g.__wall='#8a4a3a';brick(g,S,'#8a4a3a','rgba(30,10,5,0.3)');
  for(let f=0;f<3;f++)for(let b=0;b<2;b++){const x=b*128+14,y=f*85+10,w=100,h=66;const lit=chance(0.5);winDraw(g,e,x,y,w,h,lit,chance(0.5)?WARM:COOL,{arch:true,blinds:false,frame:'#3a2a24'});g.fillStyle='#2a1c18';for(let k=1;k<6;k++)g.fillRect(x+k*w/6,y+10,2,h-10);for(let k=1;k<4;k++)g.fillRect(x,y+k*h/4+6,w,2);e.fillStyle='#000';for(let k=1;k<6;k++)e.fillRect(x+k*w/6,y+10,2,h-10);for(let k=1;k<4;k++)e.fillRect(x,y+k*h/4+6,w,2);}});
mkFac('brick',(g,e,S)=>{g.__wall='#7a4a3a';brick(g,S,'#7a4a3a','rgba(30,10,5,0.3)');g.globalAlpha=0.18;g.fillStyle='#e8e0c8';g.font='bold 40px Georgia';g.fillText(pick(['BISCUITS','FARINE','TABAC','CHAUSSURES','LAITERIE']),20,120);g.globalAlpha=1;
  for(let f=0;f<5;f++)for(let b=0;b<4;b++)if(chance(0.6))winDraw(g,e,b*64+20,f*51.2+12,24,30,chance(0.3),WARM,{frame:'#3a2a24'});});
mkFac('duplex',(g,e,S)=>{g.__wall='#9a7a66';brick(g,S,'#9a7a66','rgba(30,20,10,0.25)');
  for(let f=0;f<5;f++)for(let b=0;b<2;b++){const x=b*128+30,y=f*51.2+8;g.fillStyle='#e8e2d8';g.fillRect(x-6,y-4,80,40);winDraw(g,e,x,y,68,32,chance(0.24),WARM,{blinds:true});g.fillStyle='#e8e2d8';g.fillRect(x+22,y,3,32);g.fillRect(x+44,y,3,32);}});
mkFac('ware',(g,e,S)=>{g.__wall='#565a62';g.fillStyle='#565a62';g.fillRect(0,0,S,S);g.fillStyle='rgba(0,0,0,0.3)';for(let x=0;x<S;x+=4)g.fillRect(x,0,1,S);for(let b=0;b<6;b++)if(chance(0.5))winDraw(g,e,b*42+8,R(20,200),26,10,chance(0.24),COOL,{});});
mkFac('multicolor',(g,e,S)=>{g.__wall='#223';g.fillStyle='#101218';g.fillRect(0,0,S,S);const cols=['#ff3a6a','#ffd23f','#39c8ff','#6aff8a','#ff8a2a','#b967ff','#ff6ec7'];for(let y=0;y<S;y+=32)for(let x=0;x<S;x+=16){const c=pick(cols);g.fillStyle=c;g.fillRect(x+1,y+1,14,30);e.fillStyle=c;e.globalAlpha=0.55;e.fillRect(x+1,y+1,14,30);e.globalAlpha=1;}},1.1);
mkFac('concrete',(g,e,S)=>{g.__wall='#6e6c68';g.fillStyle='#6e6c68';g.fillRect(0,0,S,S);noiseFill(g,S,S,3500,0.15);for(let f=0;f<5;f++)for(let b=0;b<4;b++)if(chance(0.25))winDraw(g,e,b*64+22,f*51.2+14,20,20,chance(0.15),WARM,{});g.fillStyle='rgba(0,0,0,0.25)';for(let i=0;i<30;i++)g.fillRect(R(0,S),R(0,S),R(1,3),R(10,60));},0.8);

// ---- Old Montréal facades (from street photos): greystone ashlar, red/ochre brick with stone surrounds, rubble stone, neoclassical
function ashlar(g,S,base,rows=12,var_=14){g.fillStyle=base;g.fillRect(0,0,S,S);_c.set(base);const b=[_c.r*255,_c.g*255,_c.b*255];
  for(let y=0;y<S;y+=rows){const off=((y/rows)%2)*16;for(let x=-off;x<S;x+=32){const v=RI(-var_,var_);g.fillStyle=`rgb(${b[0]+v|0},${b[1]+v|0},${b[2]+v-2|0})`;g.fillRect(x+1,y+1,31,rows-1);}}
  g.fillStyle='rgba(0,0,0,0.22)';for(let y=0;y<S;y+=rows){g.fillRect(0,y,S,1);const off=((y/rows)%2)*16;for(let x=-off;x<S;x+=32)g.fillRect(x,y,1,rows);}noiseFill(g,S,S,3500,0.1);}
function sash(g,e,x,y,w,h,lit,{arch=false,panes=[3,4],frame='#ece4d2',surround=null,key=true,sill=true}={}){
  if(surround){g.fillStyle=surround;g.fillRect(x-4,y-(arch?w/2:0)-5,w+8,h+(arch?w/2:0)+5);if(key){g.fillStyle=lighten(surround,0.15);g.fillRect(x+w/2-4,y-(arch?w/2:0)-7,8,9);}}
  winDraw(g,e,x,y-(arch?w/2:0),w,h+(arch?w/2:0),lit,WARM,{arch,blinds:false,frame});
  // muntins (drawn on both map and emissive so lit panes read as divided glass)
  const [px,py]=panes;g.fillStyle=frame;e.fillStyle='rgba(20,12,6,0.85)';
  for(let k=1;k<px;k++){const xx=x+k*w/px;g.fillRect(xx-1,y-(arch?w/2:0),2,h+(arch?w/2:0));e.fillRect(xx-1,y-(arch?w/2:0),2,h+(arch?w/2:0));}
  for(let k=1;k<py;k++){const yy=y+k*h/py;g.fillRect(x,yy-1,w,2);e.fillRect(x,yy-1,w,2);}
  g.fillRect(x,y+h/2-1.5,w,3);e.fillRect(x,y+h/2-1.5,w,3);
  if(sill){g.fillStyle=surround?lighten(surround,0.1):'#cfc7b8';g.fillRect(x-5,y+h,w+10,4);g.fillStyle='rgba(0,0,0,0.3)';g.fillRect(x-5,y+h+4,w+10,2);}
}
mkFac('grey',(g,e,S)=>{g.__wall='#a59d90';ashlar(g,S,'#a59d90');for(let f=0;f<5;f++){g.fillStyle='rgba(255,255,255,0.1)';g.fillRect(0,f*51.2+48,S,3);for(let b=0;b<4;b++)sash(g,e,b*64+19,f*51.2+8,26,34,chance(0.45),{surround:'#bdb5a6'});}});
mkFac('greyB',(g,e,S)=>{g.__wall='#9d9588';ashlar(g,S,'#9d9588',10);for(let b=0;b<=4;b++){g.fillStyle='#b4ac9e';g.fillRect(b*64-4,0,8,S);g.fillStyle='rgba(0,0,0,0.18)';g.fillRect(b*64+4,0,2,S);}
  for(let f=0;f<5;f++){g.fillStyle='#b4ac9e';g.fillRect(0,f*51.2+46,S,5);for(let b=0;b<4;b++)sash(g,e,b*64+20,f*51.2+20,24,24,chance(0.45),{arch:true,surround:'#c2baac',panes:[2,3]});}});
mkFac('redbrick',(g,e,S)=>{g.__wall='#8e3f2e';brick(g,S,'#8e3f2e','rgba(40,20,15,0.35)');for(let f=0;f<5;f++)for(let b=0;b<4;b++)sash(g,e,b*64+19,f*51.2+9,26,34,chance(0.45),{surround:'#b8b0a2'});});
mkFac('ochre',(g,e,S)=>{g.__wall='#b98e46';brick(g,S,'#b98e46','rgba(60,40,15,0.3)');for(let f=0;f<5;f++){g.fillStyle='#d8cfbc';g.fillRect(0,f*51.2+47,S,3);for(let b=0;b<4;b++)sash(g,e,b*64+20,f*51.2+10,24,33,chance(0.45),{surround:'#d0c8b6',key:false});}});
mkFac('rubble',(g,e,S)=>{g.__wall='#857b6c';g.fillStyle='#6a6256';g.fillRect(0,0,S,S);for(let i=0;i<900;i++){const x=R(0,S),y=R(0,S),w=R(6,18),h=R(4,11),v=RI(95,150);g.fillStyle=`rgb(${v+10},${v+2},${v-12})`;g.beginPath();g.ellipse(x,y,w/2,h/2,R(-0.3,0.3),0,TAU);g.fill();}noiseFill(g,S,S,3000,0.15);
  for(let f=0;f<5;f++)for(let b=0;b<3;b++){const x=b*85+30,y=f*51.2+12;const lit=chance(0.4);sash(g,e,x,y,22,26,lit,{surround:'#a89e8c',key:false,panes:[2,4]});g.fillStyle=pick(['#2a3a2a','#3a2a1a','#1a2a3a','#5a1a1a']);g.fillRect(x-11,y-2,9,30);g.fillRect(x+24,y-2,9,30);}});
mkFac('neoclassic',(g,e,S)=>{g.__wall='#b3ab9d';ashlar(g,S,'#b3ab9d',14,10);for(let b=0;b<=4;b++){g.fillStyle='#c8c0b2';g.fillRect(b*64-6,0,12,S);g.fillStyle='rgba(0,0,0,0.2)';g.fillRect(b*64+6,0,2,S);}
  for(let f=0;f<5;f++){g.fillStyle='#c8c0b2';g.fillRect(0,f*51.2+44,S,6);for(let b=0;b<4;b++){sash(g,e,b*64+20,f*51.2+8,24,32,chance(0.5),{surround:'#d2cabc',panes:[3,4]});g.fillStyle='#d2cabc';g.beginPath();g.moveTo(b*64+14,f*51.2+4);g.lineTo(b*64+32,f*51.2-3);g.lineTo(b*64+50,f*51.2+4);g.fill();}}});
/* every façade tile as one layer of a texture array, and one material that picks its layer per vertex (the batch's sway attribute
   carries it): the 39 façade materials were a draw call per material in every cell of the town, ~90 a frame for 17k triangles */
/* the flat's windows on Rue King from outside (flatlights.js sets them, gfDim's panes read them): the flat's frame (x, z, cos, sin), the
   living room's light (rgb, floor y), the studio's (rgb, on) */
export const APTWIN={aptWB:{value:new THREE.Vector4()},aptWL:{value:new THREE.Vector4()},aptWS:{value:new THREE.Vector4()}};
export const FACI={};export const FACM=(()=>{const keys=Object.keys(FAC),S=256,n=keys.length,A=new Uint8Array(S*S*4*(n+1)),E=new Uint8Array(S*S*4*n),em=new Float32Array(64);
  /* (2026-12-21, the owner: windows deeper, interior mapping, stained glass) one more layer of the wall array holds every pane's box (x0, y0, x1, y1 on the canvas), a row per tile, a column per pane number */
  keys.forEach((k,i)=>{const wr=FAC[k].userData.wr;if(wr){A.set(wr.subarray(0,127*4),((n*S+i)*S)*4);delete FAC[k].userData.wr;}});
  keys.forEach((k,i)=>{FACI[k]=i;const m=FAC[k];em[i]=m.emissiveIntensity;for(const [t,D] of [[m.map,A],[m.emissiveMap,E]]){const d=t.image.getContext('2d').getImageData(0,0,S,S).data;
    for(let y=0;y<S;y++)D.set(d.subarray((S-1-y)*S*4,(S-y)*S*4),(i*S+y)*S*4);}
    {const ci=m.userData.idc,d=ci.getContext('2d').getImageData(0,0,S,S).data,a=new Uint8Array(S*S),b=new Uint8Array(S*S);for(let k=0;k<S*S;k++)a[k]=d[k*4];
      /* each number spread 3 texels past its pane (a max filter, across then down): the frame's edge and the frosted glow round a pane follow that pane */
      for(let y=0;y<S;y++)for(let x=0;x<S;x++){let v=a[y*S+x];if(!v)for(let q=-3;q<=3;q++){const xx=x+q;if(xx>=0&&xx<S&&a[y*S+xx]>v)v=a[y*S+xx];}b[y*S+x]=v;}
      for(let y=0;y<S;y++)for(let x=0;x<S;x++){let v=b[y*S+x];if(!a[y*S+x])for(let q=-3;q<=3;q++){const yy=y+q;if(yy>=0&&yy<S&&b[yy*S+x]>v)v=b[yy*S+x];}a[y*S+x]=v;}
      for(let y=0;y<S;y++){const r=(S-1-y)*S,o=(i*S+y)*S*4;for(let x=0;x<S;x++)E[o+x*4+3]=a[r+x];}ci.width=ci.height=1;delete m.userData.idc;}});/* (rows flipped: a canvas texture is uploaded upside down, an array layer can't be; the panes' numbers into the emissive alpha) */
  const mk=(D,d=n)=>{const t=new THREE.DataArrayTexture(D,S,S,d);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
  const tA=mk(A,n+1),tE=mk(E),one=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);one.needsUpdate=true;
  const m=new THREE.MeshLambertMaterial({map:one,emissiveMap:one,emissive:0xffffff,emissiveIntensity:1,vertexColors:true});/* (the 1×1 maps only switch on the uv varyings) */
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{facA:{value:tA},facE:{value:tE},facEm:{value:em}},GFU,APTWIN);
    /* vFK: one number for the whole wall plane (its line and which way it faces), so each copy of a tile on each wall picks its own lit panes */
    sh.vertexShader='attribute float sway;varying float vLay;varying vec3 vFW;varying float vFK;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLay=sway;vFW=(modelMatrix*vec4(position,1.0)).xyz;{vec3 wn=normalize(mat3(modelMatrix)*objectNormal);vec2 nh=wn.xz/max(length(wn.xz),1e-3);vFK=floor(dot(nh,vFW.xz)*0.25+0.5)+floor(nh.x*4.0+0.5)*977.0+floor(nh.y*4.0+0.5)*331.0;}');
    sh.fragmentShader='uniform highp sampler2DArray facA;uniform highp sampler2DArray facE;uniform float facEm[64];uniform vec4 aptWB,aptWL,aptWS;varying float vLay;varying vec3 vFW;varying float vFK;\nfloat fh3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}\n'+GFGLSL+WROOM_GLSL+sh.fragmentShader
      /* lights off in most flats: the pane's number (texel-exact at the mip being drawn) and the tile copy pick it; three flats in ten
         have someone home (most of their panes lit), the rest nearly all dark: 22% of the panes that used to glow still do */
      .replace('#include <map_fragment>',`float fLay=floor(vLay+0.5);vec4 fA=texture(facA,vec3(vMapUv,fLay)),fE=texture(facE,vec3(vMapUv,fLay));
      vec2 fTp=vMapUv*256.0;float fLod=clamp(floor(0.5*log2(max(max(dot(dFdx(fTp),dFdx(fTp)),dot(dFdy(fTp),dFdy(fTp))),1e-6))+0.5),0.0,8.0);int fLi=int(fLod);
      float fId=texelFetch(facE,ivec3(ivec2(floor(fract(vMapUv)*256.0))>>fLi,int(fLay)),fLi).a*255.0;vec2 fCp=floor(vMapUv);
      float fHome=step(fh3(vec3(floor(max(fId-128.0,0.0)*0.5),fCp.x+vFK*0.37,fCp.y+fLay*0.13)),0.3);
      float wKeep=fId<0.5?1.0:step(fh3(vec3(floor(fId),fCp.x*1.31+vFK*0.071,fCp.y+fLay*0.29+7.0)),mix(0.035,0.62,fHome));
      float fLit=step(0.04,dot(fE.rgb,vec3(0.333))),fGl=smoothstep(0.3,0.5,fE.a)*max(fLit,1.0-smoothstep(0.1,0.28,dot(fA.rgb,vec3(0.3,0.59,0.11))));
      fA.rgb=mix(fA.rgb,vec3(0.075,0.085,0.11),fGl*fLit*(1.0-wKeep)*0.85);/* (a pane turned off loses its painted lamplight too) */
      diffuseColor*=fA;vec3 wDx=dFdx(vFW),wDy=dFdy(vFW);vec2 wUx=dFdx(vMapUv),wUy=dFdy(vMapUv);float wLc=0.5*log2(max(max(dot(wUx,wUx),dot(wUy,wUy))*65536.0,1e-6));`)
      /* the glass: lit panes frosted (a softer copy of the light over the sharp one: blinds and bars smear, the glow falls off to the
         frame, a fine grain up close); dark panes a tinted pane with the sky in it, stronger at a glancing angle, a sheen sliding by */
      .replace('#include <emissivemap_fragment>',`{vec3 fB=texture(facE,vec3(vMapUv,fLay),1.7).rgb;float fM=smoothstep(0.3,0.5,fE.a);vec3 em=mix(fE.rgb,fB*1.12,0.62*fM);
       em*=1.0+(fh3(vec3(floor(fTp*0.5),fLay))-0.5)*0.22*(1.0-smoothstep(0.0,1.5,fLod))*fM;
       if(winDeep>0.5&&winN>0.02&&fId>127.5&&wKeep>0.5&&wLc<3.0&&dot(em,vec3(1.0))>0.004){/* (2026-12-21, the owner: windows deeper, interior mapping, stained glass) a lit pane: the room behind it, the flat's bulbs, its light on the sill and the reveal (WROOM_GLSL) */
         vec4 pr=texelFetch(facA,ivec3(int(fId)-128,int(fLay),${n}),0)*255.0;vec2 pa=vec2(pr.r,256.0-pr.a),ps=max(vec2(pr.b,256.0-pr.g)-pa,vec2(1.0)),pq=(fract(vMapUv)*256.0-pa)/ps;
         float fk=fh3(vec3(floor(max(fId-128.0,0.0)*0.5)+0.5,fCp.x*1.7+vFK*0.13,fCp.y+fLay*0.41)),lm=dot(em,vec3(0.3,0.59,0.11)),fd=(1.0-smoothstep(1.0,2.6,wLc))*winN;vec3 tk=wrTemp(fk);
         if(pq.x>=0.0&&pq.x<=1.0&&pq.y>=0.0&&pq.y<=1.0){float det=wUx.x*wUy.y-wUy.x*wUx.y;det=abs(det)<1e-14?1e-14:det;
           vec3 dU=(wDx*wUy.y-wDy*wUx.y)/det,dV=(wDy*wUx.x-wDx*wUy.x)/det;float mu=length(dU),mv=length(dV);vec3 tU=dU/max(mu,1e-5),tV=dV/max(mv,1e-5),nO=cross(tU,tV),vI=normalize(vFW-cameraPosition);if(dot(nO,vI)>0.0)nO=-nO;
           vec2 pm=ps/256.0*vec2(mu,mv);float sill=clamp(2.3-pm.y,0.2,0.95);
           vec4 rm=wRoom(vec3((pq.x-0.5)*pm.x,sill+pq.y*pm.y,0.0),vec3(dot(vI,tU),dot(vI,tV),max(-dot(vI,nO),0.05)),pm,fk,sill);vec2 cv=wCover(pq,pm,fk);
           em=mix(em,lm*tk*1.08,0.5*winN);em=em*mix(vec3(1.0),rm.rgb,cv.x*fd*0.85)*mix(1.0,cv.y,fd)+lm*tk*rm.a*1.8*cv.x*fd;}
         else if(fd>0.01){vec3 pc=textureLod(facE,vec3(fCp+(pa+ps*0.5)/256.0,fLay),2.0).rgb;vec2 od=max(max(-pq,pq-1.0),0.0)*ps*0.0625;
           em+=pc*tk*fd*step(pq.y,1.0)*(pq.y<0.0?exp(-od.y*7.0)*(1.0-smoothstep(0.0,0.04,od.x))*0.5:exp(-od.x*9.0)*0.22*(1.0-0.5*clamp(pq.y,0.0,1.0)));}}
       totalEmissiveRadiance*=em*facEm[int(fLay)]*wKeep;
       if(aptWS.w>0.5){vec2 aw=vFW.xz-aptWB.xy;float au=aw.x*aptWB.z-aw.y*aptWB.w,av=aw.x*aptWB.w+aw.y*aptWB.z,ay=vFW.y-aptWL.w;
         if(au>3.6&&au<10.7&&av>9.6&&av<12.5&&ay>-0.2&&ay<2.9)totalEmissiveRadiance=fM*(au<7.1?aptWL.rgb:aptWS.rgb)*0.9;}}/* (the flat's own panes, from the town at night: flatlights.js, as gfDim's) */
      {vec2 tl=floor(vEmissiveMapUv*2.0);float h=fract(sin(dot(vec3(tl,floor(vFW.x*0.07)+floor(vFW.z*0.07)*13.0+floor(vFW.y*0.1)*3.0),vec3(12.9898,78.233,45.164)))*43758.5453);
       vec3 tint=h<0.35?vec3(1.05,0.82,0.62):h<0.75?vec3(1.0):vec3(0.8,0.9,1.15);totalEmissiveRadiance*=step(0.22,h)*(0.5+0.75*fract(h*7.13))*tint*gfLit(vFW)*mix(0.2,1.0,winN);}
      {vec3 fV=normalize(cameraPosition-vFW);float fr=pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.0),dk=1.0-step(0.01,dot(totalEmissiveRadiance,vec3(1.0)));
       float st=pow(max(0.0,sin((vFW.x+vFW.z)*0.55+vFW.y*0.9+(fV.x+fV.z)*6.0)),14.0);
       
       #ifdef FLAT_SHADED
       vec3 fN=normalize(cross(dFdx(vFW),dFdy(vFW)));
       #else
       vec3 fN=inverseTransformDirection(normalize(vNormal),viewMatrix);
       #endif
       if(dot(fN,fV)<0.0)fN=-fN;
       totalEmissiveRadiance+=fGl*dk*(vec3(0.045,0.058,0.085)*(0.4+1.6*fr)+vec3(0.06,0.072,0.095)*st+skyPane(vFW,fN,fh3(vec3(fId,fCp))));}`);};
  m.customProgramCacheKey=()=>'facArray';m.userData.arr=[tA,tE];return m;})();
// ---------------------------------------------------------------- shopfront rows (8 styles, 16m x 4m)
export const SHOP_ROWS=8;
export const shopMat=(()=>{
  // cozy Old Montréal shopfronts: warm lamplight behind wooden mullioned windows (8 rows, one per business type)
  const W=512,Hh=1024,cm=mkCanvas(W,Hh),ce=mkCanvas(W,Hh),g=cm.getContext('2d'),e=ce.getContext('2d');g.fillStyle='#1a1a20';g.fillRect(0,0,W,Hh);e.fillStyle='#000';e.fillRect(0,0,W,Hh);
  // rows: 0 restaurant · 1 boutique · 2 lobby/office · 3 gallery/care · 4 café · 5 closed/garage · 6 bakery · 7 pub
  const FRAME=['#2a1c14','#1e2a22','#3a1e1a','#1a2230','#2a2a2a','#4a3322'];
  const WARM=['#ffcf8a','#ffd89a','#ffc47a','#ffe2b0'];
  for(let r=0;r<8;r++){
    const top=r*128+10,hh=118;let x=0;
    while(x<W){const w=Math.min(W-x,RI(80,150));const fr=pick(FRAME);
      g.fillStyle=r===5?'#3a3c42':'#5a544c';g.fillRect(x,top,w,hh);
      // wooden frame + base panel (kickplate)
      g.fillStyle=fr;g.fillRect(x+5,top+10,w-10,hh-10);g.fillStyle='rgba(0,0,0,0.25)';g.fillRect(x+5,top+hh-18,w-10,18);
      const gx=x+10,gy=top+16,gw=w-20,gh=hh-38;
      const glow=(col,a=1)=>{g.fillStyle=col;g.globalAlpha=0.45;g.fillRect(gx,gy,gw,gh);g.globalAlpha=1;e.globalAlpha=a;e.fillStyle=col;e.fillRect(gx,gy,gw,gh);e.globalAlpha=1;
        const grd=e.createLinearGradient(0,gy,0,gy+gh);grd.addColorStop(0,'rgba(0,0,0,0.35)');grd.addColorStop(0.5,'rgba(0,0,0,0)');grd.addColorStop(1,'rgba(0,0,0,0.3)');e.fillStyle=grd;e.fillRect(gx,gy,gw,gh);};
      const sil=(c='rgba(40,20,8,0.75)')=>{e.fillStyle=c;g.fillStyle='rgba(20,10,5,0.6)';};
      const lamp=(lx,ly)=>{e.fillStyle='rgba(255,240,200,0.95)';e.beginPath();e.arc(lx,ly,4,0,TAU);e.fill();e.fillStyle='rgba(40,20,8,0.7)';e.fillRect(lx-0.5,gy,1,ly-gy-3);};
      if(r===5){// closed: dark panelled door / garage, maybe a dim transom
        if(chance(0.5)){g.fillStyle=pick(['#4a4d55','#55504a','#3d4048']);g.fillRect(x+6,top+22,w-12,hh-22);g.fillStyle='rgba(0,0,0,0.35)';for(let y=top+24;y<top+hh;y+=5)g.fillRect(x+6,y,w-12,1);}
        else{g.fillStyle='#2a1a12';g.fillRect(x+w/2-16,top+30,32,hh-30);e.fillStyle='rgba(255,200,130,0.5)';e.fillRect(x+w/2-12,top+22,24,6);}}
      else if(r===2){// lobby: dim warm, a reception lamp and a plant
        glow('#caa878',0.45);sil();lamp(gx+gw*0.3,gy+30);e.fillRect(gx+gw*0.2,gy+gh-22,gw*0.3,22);e.beginPath();e.arc(gx+gw*0.8,gy+gh-20,9,0,TAU);e.fill();e.fillRect(gx+gw*0.8-2,gy+gh-12,4,12);}
      else if(r===3){// gallery: soft white walls, framed art
        glow('#f0e6d4',0.75);for(let k=0;k<2;k++){const ax=gx+8+k*gw/2,aw=gw/2-18;e.fillStyle='rgba(60,40,30,0.8)';e.fillRect(ax,gy+18,aw,26);e.fillStyle=`hsla(${pick([10,30,200,350,45])},45%,55%,0.9)`;e.fillRect(ax+3,gy+21,aw-6,20);}}
      else if(r===1){// boutique: display with shelves of folded goods / books, hanging lamps
        glow(pick(WARM),0.85);sil();for(let y=gy+34;y<gy+gh-6;y+=20){e.fillStyle='rgba(50,28,12,0.75)';e.fillRect(gx+4,y,gw-8,3);for(let k=gx+6;k<gx+gw-10;k+=RI(6,11)){e.fillStyle=`hsla(${pick([20,30,40,15,200,350])},${RI(20,45)}%,${RI(28,48)}%,0.9)`;e.fillRect(k,y-RI(7,12),RI(4,8),RI(7,12));}}lamp(gx+gw*0.3,gy+14);lamp(gx+gw*0.7,gy+14);}
      else if(r===6){// bakery: counter with breads, warm golden
        glow('#ffcc80',0.9);e.fillStyle='rgba(60,32,12,0.8)';e.fillRect(gx,gy+gh-26,gw,26);for(let k=gx+6;k<gx+gw-8;k+=12){e.fillStyle='rgba(190,120,50,0.95)';e.beginPath();e.ellipse(k+4,gy+gh-30,6,4,0,0,TAU);e.fill();}lamp(gx+gw/2,gy+16);}
      else{// restaurant / café / pub: tables, chairs & lamps silhouetted in warm light
        const col=r===7?'#ffa850':r===4?'#ffc890':pick(WARM);glow(col,r===7?0.8:0.9);sil();
        for(let k=0;k<2;k++){const tx=gx+gw*(0.28+k*0.44);e.fillRect(tx-10,gy+gh-24,20,3);e.fillRect(tx-1,gy+gh-22,2,22);e.fillRect(tx-16,gy+gh-18,4,18);e.fillRect(tx+12,gy+gh-18,4,18);if(r!==7)e.fillRect(tx-6,gy+gh-30,3,6);}
        if(r===7){e.fillStyle='rgba(50,25,8,0.8)';e.fillRect(gx,gy+18,gw,4);for(let k=gx+8;k<gx+gw-6;k+=9){e.fillStyle=`rgba(${RI(120,200)},${RI(60,110)},20,0.85)`;e.fillRect(k,gy+6,4,12);}}
        lamp(gx+gw*0.28,gy+22);lamp(gx+gw*0.72,gy+22);
        if(r===4&&chance(0.6)){e.fillStyle='rgba(255,250,235,0.9)';e.font='italic 10px Georgia';e.fillText(pick(['café','espresso','croissants']),gx+6,gy+12);}}
      // mullions & transom bar in the frame colour
      if(r!==5){e.fillStyle='rgba(30,18,10,0.85)';g.fillStyle=fr;const nm=Math.max(1,Math.round(gw/40));for(let k=1;k<nm;k++){const mx=gx+k*gw/nm;e.fillRect(mx-1.5,gy,3,gh);g.fillRect(mx-1.5,gy,3,gh);}e.fillRect(gx,gy+18,gw,2);g.fillRect(gx,gy+18,gw,2);}
      g.fillStyle='#060608';g.fillRect(x,top,3,hh);x+=w;}
    noiseFill(g,W,Hh,800,0.08);
  }
  return new THREE.MeshLambertMaterial({map:toTex(cm),emissiveMap:toTex(ce),emissive:0xffffff,emissiveIntensity:0.62,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
})();
export function shopUV(row){return {v0:1-(row+1)/8+0.002,v1:1-(row+1)/8+118/1024};}

// ---------------------------------------------------------------- sign atlas
const AW=2048,AH=4096,atlasC=mkCanvas(AW,AH),ag=atlasC.getContext('2d');ag.fillStyle='#000';ag.fillRect(0,0,AW,AH);
let axp=0,ayp=0,arow=0;
function alloc(w,h){if(axp+w>AW){axp=0;ayp+=arow;arow=0;}const r={x:axp,y:ayp,w,h};axp+=w;arow=Math.max(arow,h);return r;}
function slotUV(r){return{u0:(r.x+1.5)/AW,u1:(r.x+r.w-1.5)/AW,v0:1-(r.y+r.h-1.5)/AH,v1:1-(r.y+1.5)/AH};}
function signBg(g,w,h,style,color){
  if(style==='neon'){g.fillStyle='#08060e';g.fillRect(0,0,w,h);g.strokeStyle=color;g.lineWidth=5;g.shadowColor=color;g.shadowBlur=14;g.beginPath();g.roundRect(9,9,w-18,h-18,12);g.stroke();g.shadowBlur=0;g.strokeStyle=lighten(color,0.7);g.lineWidth=1.5;g.stroke();return {fg:color,glow:true,halo:color};}
  if(style==='box'){const bg=pick(['#fff5de','#fff1a8','#ffe14d','#f4f7ff']);g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle='#1a1414';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);return {fg:pick(['#1a0e0e','#b3121f','#0e2a6b']),glow:false,halo:bg};}
  const bg=pick(['#c21d2a','#1b3fb5','#0f6b4a','#6b1bb5','#d4570f','#b5125a']);g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,0.12)';g.fillRect(0,0,w,h*0.08);g.strokeStyle='rgba(255,255,255,0.8)';g.lineWidth=3;g.strokeRect(10,10,w-20,h-20);return {fg:'#ffffff',glow:false,halo:lighten(bg,0.3)};
}
function makeSign(w,h,drawFn){const r=alloc(w,h);ag.save();ag.beginPath();ag.rect(r.x,r.y,w,h);ag.clip();ag.translate(r.x,r.y);const info=drawFn(ag,w,h);ag.restore();return {...slotUV(r),color:info.halo};}
function textSign(txt,w,h,style,color,vertical,font=JPF){
  return makeSign(w,h,(g)=>{const s=signBg(g,w,h,style,color);
    const put=(c,x,y,size)=>{if(s.glow)glowText(g,c,x,y,size,s.fg,true,font);else{g.font=`900 ${size}px ${font}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=s.fg;g.fillText(c,x,y);}};
    if(vertical){const ch=[...txt];const size=Math.min(w*0.66,(h-60)/ch.length*0.92);const tot=ch.length*size*1.04;let y0=h/2-tot/2+size/2;ch.forEach((c,k)=>put(c,w/2,y0+k*size*1.04,size));}
    else{let size=h*0.58;g.font=`900 ${size}px ${font}`;const mw=g.measureText(txt).width;if(mw>w-50)size*=(w-50)/mw;put(txt,w/2,h/2+2,size);}return s;});
}
/* English names for French-named landmarks, stations and lights. Only what's shown on screen changes: the French names stay as the keys
   other code matches against (and that saves store). Streets and squares keep their Montréal names, as English signage there does. */
export const EN_NAMES={'Basilique Notre-Dame':'Notre-Dame Basilica','Belvédère Kondiaronk':'Kondiaronk Lookout','Biosphère':'Biosphere','Cathédrale Marie-Reine-du-Monde':'Mary, Queen of the World Cathedral',
  'Centre Bell':'Bell Centre','Centre des sciences':'Science Centre','Centre des sciences de Montréal':'Montréal Science Centre','Croix du mont Royal':'Mount Royal Cross','Croix du Mont-Royal':'Mount Royal Cross','Farine Five Roses':'Five Roses Flour sign',
  'Maison Manuvie':'Manulife Building','Marché Atwater':'Atwater Market','Marché Bonsecours':'Bonsecours Market','Monument à Sir George-Étienne Cartier (Tam-tams)':'George-Étienne Cartier Monument (Tam-tams)',
  'Oratoire Saint-Joseph':"Saint Joseph's Oratory",'Palais des congrès':'Convention Centre','Paquebot de croisière':'Cruise ship','Pont Jacques-Cartier':'Jacques Cartier Bridge',
  'Porte de la Gauchetière (est)':'De La Gauchetière Gate (east)','Porte de la Gauchetière (ouest)':'De La Gauchetière Gate (west)','Porte du Quartier chinois (nord)':'Chinatown Gate (north)','Porte du Quartier chinois (sud)':'Chinatown Gate (south)',
  'Silo n° 5':'Silo No. 5','Square Dorchester':'Dorchester Square','Stade olympique':'Olympic Stadium','Station Beaudry':'Beaudry Station','Tour Anneau':'Ring Tower','Tour CIBC':'CIBC Tower','Tour Torsade':'Twist Tower',
  "Tour de l'Horloge":'Clock Tower','Tour de la Bourse':'Stock Exchange Tower','YUL · Aéroport Montréal-Trudeau':'YUL · Montréal-Trudeau Airport','Écluses du canal':'Canal locks','Navette · Habitat 67':'Shuttle · Habitat 67',
  'Tour du Port de Montréal':'Port of Montréal Tower','Jardin du Château Ramezay':'Château Ramezay Garden','Notre-Dame-des-Navigateurs':'Our Lady of the Sailors','Banque Nationale':'National Bank',
  'Festival stage · Parc Jean-Drapeau':'Festival stage · Jean-Drapeau Park',"Piste de l'aéroport":'Airport runway','Oratoire':'Oratory','YUL Aéroport':'YUL Airport','Côte-des-Neiges · Oratoire':'Côte-des-Neiges · Oratory',
  'Bonaventure · Centre Bell':'Bonaventure · Bell Centre',"Place-d'Armes · Vieux-Port":"Place-d'Armes · Old Port",'Pie-IX · Olympique':'Pie-IX · Olympic','Jean-Drapeau · Biosphère':'Jean-Drapeau · Biosphere'};
export const en=n=>{if(!n)return n;if(EN_NAMES[n])return EN_NAMES[n];const m=/^(Ⓜ\s*)(.*)$/.exec(n);return m&&EN_NAMES[m[2]]?m[1]+EN_NAMES[m[2]]:n;};
export const SIGNS={v:[],vcn:[],h:[],hcn:[],hvil:[],s:[],vend:[],letters:{},icon:{}};
const VFR=['HÔTEL','BAR','CAFÉ','CINÉMA','JAZZ','PIZZA','CLUB','BISTRO','TAVERNE','DISCO','MUSÉE','BIÈRE','BAGEL','CABARET','SALON','DÉLI'];/* (2026-12-22: signs in French, as in the street) */
const VCN=['中華餐館','茶樓','麵家','點心','福','龍鳳','好運','酒家','燒臘','中醫','金龍','粥麵'];
const HFR=['DÉPANNEUR','BIÈRE ET VIN','POUTINE','CAFÉ','BAGELS','BOULANGERIE','PHARMACIE','BRASSERIE','OUVERT 24 H','LIBRAIRIE','FRIPERIE','BISTRO','CASSE-CROÛTE','PÂTISSERIE','FROMAGERIE','DISQUES','VIANDE FUMÉE','CRÊPES','TABAC','BUANDERIE','ÉPICERIE','BAR JAZZ'];
const HCN=['中華料理','NOODLES 麵','DIM SUM','茶 TEA','BBQ 燒臘','HOT POT'];
const HVIL=['CABARET','BAR','DISCO','KARAOKE','LOUNGE','DRAG SHOW'];
for(let i=0;i<16;i++)SIGNS.v.push(textSign(VFR[i],128,512,pick(['neon','neon','box','dark']),pick(NEON),true,'Arial Black,Arial'));
for(let i=0;i<12;i++)SIGNS.vcn.push(textSign(VCN[i],128,512,pick(['neon','dark','dark','box']),pick(['#ff3a3a','#ffd23f','#ff6a2a','#39ff88']),true));
for(let i=0;i<22;i++)SIGNS.h.push(textSign(HFR[i],512,128,pick(['neon','neon','box','dark']),pick(NEON),false,'Arial Black,Arial'));
for(let i=0;i<6;i++)SIGNS.hcn.push(textSign(HCN[i],512,128,pick(['neon','dark']),pick(['#ff3a3a','#ffd23f','#ff6a2a']),false));
for(let i=0;i<6;i++)SIGNS.hvil.push(textSign(HVIL[i],512,128,'neon',pick(['#ff5fb0','#b967ff','#ff3a6a','#4ae8ff']),false,'Arial Black,Arial'));
// iconic
SIGNS.icon.schwartz=textSign("SCHWARTZ'S",512,128,'neon','#ff3a3a',false,'Georgia');
SIGNS.icon.bell=makeSign(512,128,(g,w,h)=>{g.fillStyle='#050508';g.fillRect(0,0,w,h);glowText(g,'CENTRE BELL',w/2,h/2+4,70,'#ff2a2a',true,'Arial Black,Arial');return {halo:'#ff2a2a'};});
SIGNS.icon.julep=makeSign(512,128,(g,w,h)=>{g.fillStyle='#1a0a02';g.fillRect(0,0,w,h);glowText(g,'Orange Julep',w/2,h/2+4,72,'#ff8a1a',true,'Georgia','italic 900');return {halo:'#ff8a1a'};});
SIGNS.icon.yul=makeSign(512,128,(g,w,h)=>{g.fillStyle='#0a1020';g.fillRect(0,0,w,h);glowText(g,'YUL',110,h/2+2,80,'#ffffff',true,'Arial Black,Arial');glowText(g,'MONTRÉAL–TRUDEAU',330,h/2+4,34,'#8fd8ff',true,'Arial');return {halo:'#bfe0ff'};});
SIGNS.icon.jazz=makeSign(512,128,(g,w,h)=>{g.fillStyle='#05030a';g.fillRect(0,0,w,h);glowText(g,'♪ JAZZ MTL ♪',w/2,h/2+4,70,'#ffd23f',true,'Georgia');return {halo:'#ffd23f'};});
SIGNS.icon.atwater=textSign('ATWATER MARKET',512,128,'dark','#fff',false,'Georgia');
SIGNS.icon.vieuxport=textSign('OLD PORT',512,128,'neon','#4ae8ff',false,'Arial Black,Arial');
SIGNS.icon.pda=makeSign(512,128,(g,w,h)=>{g.fillStyle='#05050a';g.fillRect(0,0,w,h);glowText(g,'PLACE DES ARTS',w/2,h/2+4,56,'#ff5fb0',true,'Arial');return {halo:'#ff5fb0'};});
SIGNS.icon.poolroom=textSign('MONTRÉAL POOL ROOM',512,128,'neon','#39ff88',false,'Arial Black,Arial');
SIGNS.icon.redV=makeSign(256,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#ff1a2a';g.shadowColor='#ff1a2a';g.shadowBlur=30;g.lineWidth=34;g.lineJoin='miter';g.beginPath();g.moveTo(30,20);g.lineTo(128,236);g.lineTo(226,20);g.stroke();g.shadowBlur=0;g.strokeStyle='#ff9aa0';g.lineWidth=10;g.stroke();return {halo:'#ff1a2a'};});
// squares / icons
const ICONS=['fleur','leaf','bagel','cup','note','bike','cat','heart','cocktail','star','moon','fleur','note','heart'];
function tube(g,fn,col,lw=8){g.strokeStyle=col;g.shadowColor=col;g.lineWidth=lw;g.shadowBlur=18;g.beginPath();fn();g.stroke();g.shadowBlur=0;g.strokeStyle=lighten(col,0.7);g.lineWidth=lw*0.35;g.beginPath();fn();g.stroke();}
for(const ic of ICONS){const color=pick(NEON),c2=pick(NEON);
  SIGNS.s.push(makeSign(256,256,(g,w,h)=>{g.fillStyle='#07060c';g.fillRect(0,0,w,h);g.lineCap='round';g.lineJoin='round';tube(g,()=>g.roundRect(14,14,w-28,h-28,26),c2,5);
    if(ic==='fleur'){tube(g,()=>{g.moveTo(128,40);g.bezierCurveTo(90,90,100,150,128,170);g.bezierCurveTo(156,150,166,90,128,40);g.moveTo(118,150);g.bezierCurveTo(60,150,50,90,80,90);g.moveTo(138,150);g.bezierCurveTo(196,150,206,90,176,90);g.moveTo(80,175);g.lineTo(176,175);g.moveTo(128,175);g.lineTo(128,215);},color);}
    else if(ic==='leaf'){tube(g,()=>{const p=[[128,36],[146,80],[176,66],[168,110],[210,100],[196,130],[220,140],[160,170],[168,196],[132,186],[132,226],[124,226],[124,186],[88,196],[96,170],[36,140],[60,130],[46,100],[88,110],[80,66],[110,80]];g.moveTo(...p[0]);for(const q of p)g.lineTo(...q);g.closePath();},'#ff2a2a');}
    else if(ic==='bagel'){tube(g,()=>{g.ellipse(128,128,80,60,0,0,TAU);},'#ffb84a');tube(g,()=>{g.ellipse(128,128,26,18,0,0,TAU);},'#ffb84a');}
    else if(ic==='cup'){tube(g,()=>{g.moveTo(70,100);g.lineTo(80,200);g.lineTo(160,200);g.lineTo(170,100);g.closePath();g.moveTo(170,120);g.arc(185,140,20,-1.2,1.2);},color);tube(g,()=>{for(let k=0;k<3;k++){g.moveTo(95+k*25,85);g.bezierCurveTo(85+k*25,65,110+k*25,55,95+k*25,35);}},c2,5);}
    else if(ic==='note'){tube(g,()=>{g.ellipse(95,180,22,16,-0.4,0,TAU);g.moveTo(115,175);g.lineTo(115,60);g.lineTo(185,45);g.lineTo(185,160);g.moveTo(115,85);g.lineTo(185,70);},color);tube(g,()=>g.ellipse(165,165,22,16,-0.4,0,TAU),color);}
    else if(ic==='bike'){tube(g,()=>{g.arc(80,160,40,0,TAU);g.moveTo(216,160);g.arc(176,160,40,0,TAU);g.moveTo(80,160);g.lineTo(120,100);g.lineTo(176,160);g.moveTo(120,100);g.lineTo(165,100);g.lineTo(176,160);g.moveTo(110,85);g.lineTo(130,85);},'#ff3a3a');}
    else if(ic==='cat'){tube(g,()=>{g.moveTo(70,190);g.lineTo(70,95);g.lineTo(90,55);g.lineTo(110,85);g.lineTo(146,85);g.lineTo(166,55);g.lineTo(186,95);g.lineTo(186,190);g.closePath();},color);}
    else if(ic==='heart'){tube(g,()=>{g.moveTo(128,196);g.bezierCurveTo(40,140,60,60,128,96);g.bezierCurveTo(196,60,216,140,128,196);},color);}
    else if(ic==='cocktail'){tube(g,()=>{g.moveTo(60,70);g.lineTo(196,70);g.lineTo(128,140);g.closePath();g.moveTo(128,140);g.lineTo(128,200);g.moveTo(96,200);g.lineTo(160,200);},color);tube(g,()=>g.arc(160,60,14,0,TAU),c2,5);}
    else if(ic==='star'){tube(g,()=>{for(let k=0;k<=10;k++){const a=-PI/2+k*PI/5,r=k%2?40:90;const p=[128+Math.cos(a)*r,132+Math.sin(a)*r];k?g.lineTo(...p):g.moveTo(...p);}},color);}
    else{tube(g,()=>{g.arc(128,128,72,0.9,TAU-0.9);g.arc(158,118,58,TAU-1.3,1.3,true);},color);}
    return {halo:color};}));}
// STM metro logo
SIGNS.icon.stm=makeSign(256,256,(g,w,h)=>{g.fillStyle='#0a2a6a';g.fillRect(0,0,w,h);g.fillStyle='#1d5fe0';g.beginPath();g.arc(128,128,112,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(128,212);g.lineTo(56,120);g.lineTo(98,120);g.lineTo(98,44);g.lineTo(158,44);g.lineTo(158,120);g.lineTo(200,120);g.closePath();g.fill();return {halo:'#4a8aff'};});
for(let i=0;i<4;i++){const hc=pick(['#e8202a','#1f5fd8','#1fae5a','#f0f0f0']);
  SIGNS.vend.push(makeSign(128,256,(g,w,h)=>{g.fillStyle='#e9eef5';g.fillRect(0,0,w,h);g.fillStyle=hc;g.fillRect(0,0,w,40);g.fillStyle='#fff';g.font=`900 20px Arial`;g.textAlign='center';g.fillText(pick(['FROID','COLD','DRINK','PEPSI?']),w/2,27);
    for(let r=0;r<4;r++)for(let k=0;k<5;k++){const x=8+k*23,y=50+r*38;g.fillStyle=`hsl(${RI(0,360)},70%,${RI(35,60)}%)`;g.fillRect(x,y,15,26);g.fillStyle='#ddd';g.fillRect(x+3,y-3,9,4);}
    g.fillStyle='#1a1c22';g.fillRect(10,208,108,36);return {halo:'#dff4ff'};}));}
// Farine Five Roses letters (each its own plane so a few can die)
// neon letters: a white-hot tube core with a red glow around it (crisp and readable from far away)
for(const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){SIGNS.letters[L]=makeSign(128,160,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.font='900 140px Arial Black,Arial';g.textAlign='center';g.textBaseline='middle';
  g.shadowColor='#ff1a10';g.shadowBlur=34;g.fillStyle='#ff2a18';g.fillText(L,w/2,h/2+6);g.shadowBlur=14;g.fillText(L,w/2,h/2+6);g.shadowBlur=0;
  g.lineWidth=7;g.strokeStyle='#ff3a24';g.strokeText(L,w/2,h/2+6);g.fillStyle='#fff6f0';g.fillText(L,w/2,h/2+6);return {halo:'#ff2020'};});}
// carved wooden hanging signs (Old Montréal) + flags
SIGNS.board=[];SIGNS.flag={};
for(const txt of ['Chocolates','Art Gallery','Antiques','Coffee','Jeweller','Crepes','Boutique','Cheese Shop','Books','Soap Shop','Souvenirs','Maple House','Pastries','Bistro','Hatter','Inn']){
  SIGNS.board.push(makeSign(256,128,(g,w,h)=>{const bg=pick(['#3a2414','#1d3a2c','#4a1a1e','#1a2440','#111']);const oval=chance(0.35);g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle=bg;g.beginPath();oval?g.ellipse(w/2,h/2,w/2-4,h/2-4,0,0,TAU):g.roundRect(4,4,w-8,h-8,14);g.fill();
    g.strokeStyle='#c9a24e';g.lineWidth=4;g.beginPath();oval?g.ellipse(w/2,h/2,w/2-12,h/2-12,0,0,TAU):g.roundRect(12,12,w-24,h-24,10);g.stroke();
    let s=36;g.font=`italic 700 ${s}px Georgia,serif`;const mw=g.measureText(txt).width;if(mw>w-50){s*=(w-50)/mw;g.font=`italic 700 ${s}px Georgia,serif`;}g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f0d38a';g.fillText(txt,w/2,h/2+2);return {halo:'#ffd08a'};}));}
SIGNS.flag.qc=makeSign(256,128,(g,w,h)=>{g.fillStyle='#0a3fa8';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w/2-10,0,20,h);g.fillRect(0,h/2-10,w,20);g.font='bold 40px "Apple Symbols","Segoe UI Symbol",serif';g.textAlign='center';g.textBaseline='middle';for(const [x,y] of [[w/4,h/4],[3*w/4,h/4],[w/4,3*h/4],[3*w/4,3*h/4]])g.fillText('⚜',x,y+2);return {halo:'#4a7aff'};});
SIGNS.flag.ca=makeSign(256,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d52b1e';g.fillRect(0,0,64,h);g.fillRect(w-64,0,64,h);g.save();g.translate(w/2,h/2);g.scale(0.42,0.42);g.translate(-128,-132);const p=[[128,36],[146,80],[176,66],[168,110],[210,100],[196,130],[220,140],[160,170],[168,196],[132,186],[132,226],[124,226],[124,186],[88,196],[96,170],[36,140],[60,130],[46,100],[88,110],[80,66],[110,80]];g.beginPath();g.moveTo(...p[0]);for(const q of p)g.lineTo(...q);g.closePath();g.fill();g.restore();return {halo:'#ff6060'};});
SIGNS.flag.mtl=makeSign(256,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d52b1e';g.fillRect(w/2-9,0,18,h);g.fillRect(0,h/2-9,w,18);g.fillStyle='#1a3a8a';g.font='bold 30px serif';g.textAlign='center';g.textBaseline='middle';for(const [x,y,c] of [[w/4,h/4,'⚜'],[3*w/4,h/4,'✿'],[w/4,3*h/4,'❀'],[3*w/4,3*h/4,'☘']])g.fillText(c,x,y);return {halo:'#ffffff'};});
export const signTex=toTex(atlasC,{repeat:false});signTex.magFilter=THREE.LinearFilter;
export const FLICK_N=16,flickArr=new Float32Array(FLICK_N).fill(1);let flickCursor=0;
export function nextFlick(p=0.16){return chance(p)?(flickCursor++%FLICK_N):-1;}
export function updateFlicker(t){for(let i=0;i<FLICK_N;i++){const p=3+((i*1.618)%1)*7;const loc=(t+i*2.71)%p;let v=1;if(loc<0.55){const h=Math.sin(Math.floor(t*22)*12.9898+i*78.233)*43758.5453;v=(h-Math.floor(h))>0.45?1:0.1;}if(i%5===0&&((t*0.13+i)%11)<1.2)v=0.08;if(i===15)v=((t*7)%1)<0.5&&((t*0.7)%3)<1.2?0.05:0.9;flickArr[i]=v;}
  /* 13 & 14: oil flames, a soft restless flicker that never goes out */for(const i of [13,14])flickArr[i]=0.86+0.07*Math.sin(t*13.1+i*2.3)+0.05*Math.sin(t*29.7+i)+0.03*Math.sin(t*5.3+i*4.1);}
function makeSignMat(additive){
  const m=new THREE.ShaderMaterial({
    uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{map:{value:null}}]),
    vertexShader:`attribute vec3 color;attribute float sway;uniform float flick[16];varying vec2 vUv;varying vec3 vCol;varying float vF;varying float vY;
    #include <fog_pars_vertex>
    void main(){vUv=uv;vCol=color;vF=sway<0.0?1.0:flick[int(sway)];vY=position.y;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
    fragmentShader:`uniform sampler2D map;uniform float uTime;varying vec2 vUv;varying vec3 vCol;varying float vF;varying float vY;
    #include <fog_pars_fragment>
    void main(){vec3 t=texture2D(map,vUv).rgb;vec3 c=t*vCol*vF;
    ${additive?'c*=0.6+0.4*step(0.5,fract(vY*14.0-uTime*1.5));c*=0.85+0.15*sin(uTime*9.0);':''}
    gl_FragColor=vec4(c,${additive?'1.0':'4096.0'});/* (4096: a sign, core.js SGA; far above what a cloud of additive glows can add up to: 160 of them once read as a sign and left a grey patch in the sky) */
    #include <fog_fragment>
    ${additive?'gl_FragColor.rgb*=(1.0-fogFactor);':''}
    }`,
    fog:true,transparent:additive,depthWrite:!additive,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,side:THREE.DoubleSide,
  });
  m.uniforms.map.value=signTex;m.uniforms.flick={value:flickArr};m.uniforms.uTime=uTime;return m;
}
export const matSign=makeSignMat(false),matHolo=makeSignMat(true);

// ---------------------------------------------------------------- art atlas: murals + chalk
const ART=2048,artC=mkCanvas(ART,ART),arg=artC.getContext('2d');
export const ARTS={mural:[],wide:[],chalk:[]};
function artSlot(x,y,w,h){return {u0:(x+1)/ART,u1:(x+w-1)/ART,v0:1-(y+h-1)/ART,v1:1-(y+1)/ART};}
const PAL=[['#ff5f6d','#ffc371','#2a1a4a','#4ae8d8'],['#1fd1f9','#b621fe','#fdfd96','#101030'],['#f9d423','#ff4e50','#2a9d8f','#264653'],['#ff9a9e','#fad0c4','#a18cd1','#2a2a40'],['#43e97b','#38f9d7','#fa709a','#1a1a2e'],['#f6d365','#fda085','#5b247a','#1bcedf']];
function drawMural(g,w,h,kind){
  const P=pick(PAL);const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,P[3]);gr.addColorStop(1,P[2]);g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){g.fillStyle=pick(P);g.globalAlpha=R(0.15,0.5);g.beginPath();g.arc(R(0,w),R(0,h),R(10,w*0.25),0,TAU);g.fill();}g.globalAlpha=1;
  if(kind==='face'){g.fillStyle=P[0];g.beginPath();g.ellipse(w/2,h*0.55,w*0.28,h*0.36,0,0,TAU);g.fill();g.fillStyle=P[1];g.beginPath();g.ellipse(w/2-w*0.1,h*0.5,w*0.06,h*0.035,0,0,TAU);g.ellipse(w/2+w*0.1,h*0.5,w*0.06,h*0.035,0,0,TAU);g.fill();g.fillStyle=P[3];g.beginPath();g.arc(w/2-w*0.1,h*0.5,w*0.025,0,TAU);g.arc(w/2+w*0.1,h*0.5,w*0.025,0,TAU);g.fill();g.fillStyle=P[2];g.beginPath();g.ellipse(w/2,h*0.72,w*0.08,h*0.03,0,0,TAU);g.fill();g.strokeStyle=P[1];g.lineWidth=8;for(let i=0;i<8;i++){g.beginPath();g.moveTo(w/2,h*0.2);g.quadraticCurveTo(R(0,w),R(0,h*0.3),R(0,w),R(0,h*0.2));g.stroke();}}
  else if(kind==='dog'){g.fillStyle=P[1];g.beginPath();g.moveTo(w*0.15,h*0.75);g.bezierCurveTo(w*0.2,h*0.45,w*0.55,h*0.5,w*0.65,h*0.55);g.lineTo(w*0.72,h*0.3);g.lineTo(w*0.86,h*0.28);g.lineTo(w*0.8,h*0.38);g.lineTo(w*0.72,h*0.62);g.lineTo(w*0.7,h*0.9);g.lineTo(w*0.66,h*0.9);g.lineTo(w*0.6,h*0.66);g.lineTo(w*0.3,h*0.66);g.lineTo(w*0.26,h*0.9);g.lineTo(w*0.22,h*0.9);g.closePath();g.fill();g.fillStyle='#fff';g.font=`900 ${w*0.12}px Georgia`;g.textAlign='center';g.fillText('MIKO',w/2,h*0.18);for(let i=0;i<30;i++){g.fillStyle=P[0];g.fillRect(R(0,w),R(0,h*0.4),3,3);}}
  else if(kind==='text'){g.fillStyle=P[1];g.font=`900 ${w*0.22}px Arial Black,Arial`;g.textAlign='center';g.textBaseline='middle';const t=pick(['MTL','I REMEMBER','HELLO/HI','LOVE','LOVE MTL','HEY']);let s=w*0.22;g.font=`900 ${s}px Arial Black`;const mw=g.measureText(t).width;if(mw>w*0.9){s*=w*0.9/mw;g.font=`900 ${s}px Arial Black`;}g.strokeStyle=P[2];g.lineWidth=s*0.12;g.strokeText(t,w/2,h/2);g.fillText(t,w/2,h/2);}
  else if(kind==='whale'){g.fillStyle=P[1];g.beginPath();g.ellipse(w*0.45,h*0.55,w*0.35,h*0.16,-0.2,0,TAU);g.fill();g.beginPath();g.moveTo(w*0.78,h*0.45);g.lineTo(w*0.95,h*0.3);g.lineTo(w*0.9,h*0.55);g.fill();for(let i=0;i<40;i++){g.fillStyle='#fff';g.globalAlpha=R(0.3,1);g.fillRect(R(0,w),R(0,h),2,2);}g.globalAlpha=1;}
  else if(kind==='flower'){for(let k=0;k<5;k++){const cx=R(w*0.2,w*0.8),cy=R(h*0.2,h*0.8),r=R(w*0.08,w*0.16);g.fillStyle=pick(P);for(let p=0;p<8;p++){g.beginPath();g.ellipse(cx+Math.cos(p*PI/4)*r,cy+Math.sin(p*PI/4)*r,r*0.6,r*0.3,p*PI/4,0,TAU);g.fill();}g.fillStyle=P[1];g.beginPath();g.arc(cx,cy,r*0.4,0,TAU);g.fill();}}
  else if(kind==='raccoon'){g.fillStyle='#6a6a72';g.beginPath();g.ellipse(w/2,h*0.58,w*0.3,h*0.3,0,0,TAU);g.fill();g.fillStyle='#1a1a22';g.beginPath();g.ellipse(w/2,h*0.5,w*0.26,h*0.08,0,0,TAU);g.fill();g.fillStyle=P[1];g.beginPath();g.arc(w/2-w*0.1,h*0.5,w*0.035,0,TAU);g.arc(w/2+w*0.1,h*0.5,w*0.035,0,TAU);g.fill();g.fillStyle='#6a6a72';g.beginPath();g.moveTo(w*0.25,h*0.4);g.lineTo(w*0.3,h*0.2);g.lineTo(w*0.4,h*0.34);g.moveTo(w*0.75,h*0.4);g.lineTo(w*0.7,h*0.2);g.lineTo(w*0.6,h*0.34);g.fill();}
  else{for(let i=0;i<10;i++){g.strokeStyle=pick(P);g.lineWidth=R(6,30);g.beginPath();g.moveTo(0,R(0,h));g.bezierCurveTo(R(0,w),R(0,h),R(0,w),R(0,h),w,R(0,h));g.stroke();}}
}
{const kinds=['face','dog','text','whale','flower','raccoon','abstract','face'];kinds.forEach((k,i)=>{const x=(i%4)*512,y=Math.floor(i/4)*512;arg.save();arg.translate(x,y);drawMural(arg,512,512,k);arg.restore();ARTS.mural.push(artSlot(x,y,512,512));});
 ['text','dog'].forEach((k,i)=>{const x=i*1024,y=1024;arg.save();arg.translate(x,y);drawMural(arg,1024,512,k);arg.restore();ARTS.wide.push(artSlot(x,y,1024,512));});
 const CH=['hop','sun','flower','heart','cat','rainbow','star','spiral','miko','smile','house','planet','fish','allo','ttt','bike'];
 CH.forEach((k,i)=>{const x=(i%8)*256,y=1536+Math.floor(i/8)*256;arg.save();arg.translate(x,y);arg.clearRect(0,0,256,256);arg.lineCap='round';arg.lineJoin='round';
   const col=pick(['#ffd1dc','#bde0fe','#fdffb6','#caffbf','#ffc6ff','#ffadad','#9bf6ff','#ffffff']);
   const chalk=(fn,c=col,lw=10)=>{arg.fillStyle=c;arg.globalAlpha=0.28;arg.beginPath();fn();arg.fill();for(let p=0;p<3;p++){arg.strokeStyle=c;arg.globalAlpha=0.7;arg.lineWidth=lw+p*3;arg.save();arg.translate(R(-1.5,1.5),R(-1.5,1.5));arg.beginPath();fn();arg.stroke();arg.restore();}arg.globalAlpha=1;};
   if(k==='hop'){for(let n=0;n<8;n++){const row=[0,1,2,2,3,4,4,5][n],col2=[0,0,-0.5,0.5,0,-0.5,0.5,0][n];chalk(()=>arg.rect(98+col2*60,210-row*34,60,32),pick(['#ffd1dc','#bde0fe','#fdffb6']),4);}arg.fillStyle='#fff';arg.globalAlpha=0.6;arg.font='bold 18px Arial';for(let n=1;n<=8;n++)arg.fillText(n,122+[0,0,-30,30,0,-30,30,0][n-1],232-[0,1,2,2,3,4,4,5][n-1]*34);arg.globalAlpha=1;}
   else if(k==='sun'){chalk(()=>arg.arc(128,128,40,0,TAU),'#fdffb6');chalk(()=>{for(let a=0;a<12;a++){arg.moveTo(128+Math.cos(a*PI/6)*55,128+Math.sin(a*PI/6)*55);arg.lineTo(128+Math.cos(a*PI/6)*85,128+Math.sin(a*PI/6)*85);}},'#ffd6a5');}
   else if(k==='flower'){chalk(()=>{for(let p=0;p<6;p++){arg.moveTo(128,100);arg.ellipse(128+Math.cos(p*PI/3)*30,100+Math.sin(p*PI/3)*30,20,12,p*PI/3,0,TAU);}});chalk(()=>{arg.moveTo(128,130);arg.lineTo(128,230);},'#caffbf');}
   else if(k==='heart'){chalk(()=>{arg.moveTo(128,200);arg.bezierCurveTo(40,140,60,60,128,96);arg.bezierCurveTo(196,60,216,140,128,200);},'#ffadad',9);}
   else if(k==='cat'){chalk(()=>{arg.arc(128,140,50,0,TAU);arg.moveTo(90,105);arg.lineTo(95,65);arg.lineTo(115,92);arg.moveTo(166,105);arg.lineTo(161,65);arg.lineTo(141,92);arg.moveTo(110,135);arg.arc(110,135,4,0,TAU);arg.moveTo(146,135);arg.arc(146,135,4,0,TAU);});}
   else if(k==='rainbow'){['#ffadad','#ffd6a5','#fdffb6','#caffbf','#9bf6ff','#bdb2ff'].forEach((c,n)=>chalk(()=>arg.arc(128,200,100-n*12,PI,0),c,8));}
   else if(k==='star'){chalk(()=>{for(let s=0;s<=10;s++){const a=-PI/2+s*PI/5,r=s%2?35:85;const p=[128+Math.cos(a)*r,132+Math.sin(a)*r];s?arg.lineTo(...p):arg.moveTo(...p);}},'#fdffb6');}
   else if(k==='spiral'){chalk(()=>{for(let a=0;a<18;a+=0.2){const r=a*5;const p=[128+Math.cos(a)*r,128+Math.sin(a)*r];a?arg.lineTo(...p):arg.moveTo(...p);}});}
   else if(k==='miko'){arg.fillStyle='#ffd1dc';arg.globalAlpha=0.7;arg.font='bold 54px Georgia';arg.textAlign='center';arg.fillText('MIKO',128,110);arg.fillText('♥',128,180);arg.globalAlpha=1;}
   else if(k==='smile'){chalk(()=>{arg.arc(128,128,70,0,TAU);arg.moveTo(160,140);arg.arc(128,140,32,0,PI);arg.moveTo(106,110);arg.arc(104,110,4,0,TAU);arg.moveTo(154,110);arg.arc(152,110,4,0,TAU);},'#fdffb6');}
   else if(k==='house'){chalk(()=>{arg.rect(70,120,116,90);arg.moveTo(60,125);arg.lineTo(128,60);arg.lineTo(196,125);arg.rect(115,160,26,50);});}
   else if(k==='planet'){chalk(()=>arg.arc(128,128,45,0,TAU),'#bdb2ff');chalk(()=>arg.ellipse(128,128,90,22,-0.3,0,TAU),'#9bf6ff');}
   else if(k==='fish'){chalk(()=>{arg.ellipse(120,128,60,30,0,0,TAU);arg.moveTo(180,128);arg.lineTo(220,100);arg.lineTo(220,156);arg.closePath();},'#9bf6ff');}
   else if(k==='allo'){arg.fillStyle=col;arg.globalAlpha=0.7;arg.font='bold 56px Arial';arg.textAlign='center';arg.fillText(pick(['HELLO!','HI','MTL','HEY THERE']),128,145);arg.globalAlpha=1;}
   else if(k==='ttt'){chalk(()=>{arg.moveTo(100,50);arg.lineTo(100,210);arg.moveTo(156,50);arg.lineTo(156,210);arg.moveTo(50,100);arg.lineTo(210,100);arg.moveTo(50,156);arg.lineTo(210,156);});chalk(()=>{arg.arc(75,75,15,0,TAU);arg.moveTo(113,113);arg.lineTo(143,143);arg.moveTo(143,113);arg.lineTo(113,143);},'#ffadad');}
   else{chalk(()=>{arg.arc(80,160,35,0,TAU);arg.moveTo(211,160);arg.arc(176,160,35,0,TAU);arg.moveTo(80,160);arg.lineTo(120,110);arg.lineTo(176,160);},'#ffadad');}
   arg.restore();ARTS.chalk.push(artSlot(x,y,256,256));});}
const artTex=toTex(artC,{nearest:false,repeat:false});
export const matMural=new THREE.MeshLambertMaterial({map:artTex,emissiveMap:artTex,emissive:0xffffff,emissiveIntensity:0.32,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});matMural.userData.decal=1;
export const matChalk=new THREE.MeshLambertMaterial({map:artTex,emissiveMap:artTex,emissive:0xffffff,emissiveIntensity:0.75,transparent:true,depthWrite:false,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});matChalk.userData.decal=1;

// ---------------------------------------------------------------- collision (oriented boxes)
export const colliders=[];const CH=8,chash=new Map();let cstamp=0;
/* take out the small round colliders (tree trunks, posts) within r of a point — for ground an event has cleared */
export function dropSmallCols(x,z,r){let n=0;for(let ix=Math.floor((x-r)/CH);ix<=Math.floor((x+r)/CH);ix++)for(let iz=Math.floor((z-r)/CH);iz<=Math.floor((z+r)/CH);iz++){const a=chash.get(ix*65536+iz);if(!a)continue;for(let i=a.length-1;i>=0;i--){const c=a[i];if(c.poly||c.hx>0.7||c.hz>0.7||hyp(c.cx-x,c.cz-z)>r)continue;a.splice(i,1);const j=colliders.indexOf(c);if(j>=0){colliders.splice(j,1);n++;}}}return n;}
function hashCol(c,minX,minZ,maxX,maxZ){for(let ix=Math.floor(minX/CH);ix<=Math.floor(maxX/CH);ix++)for(let iz=Math.floor(minZ/CH);iz<=Math.floor(maxZ/CH);iz++){const k=ix*65536+iz;let a=chash.get(k);if(!a){a=[];chash.set(k,a);}a.push(c);}}
export function addObb(cx,cz,hx,hz,ry,top,bottom=-12){const oy=ofs(cx,cz);top+=oy;bottom+=oy;const co=Math.cos(ry),si=Math.sin(ry);const ex=Math.abs(co)*hx+Math.abs(si)*hz,ez=Math.abs(si)*hx+Math.abs(co)*hz;const c={cx,cz,hx,hz,co,si,top,bottom,s:0};colliders.push(c);hashCol(c,cx-ex,cz-ez,cx+ex,cz+ez);return c;}
export function addCol(minX,minZ,maxX,maxZ,top,bottom=-12){return addObb((minX+maxX)/2,(minZ+maxZ)/2,(maxX-minX)/2,(maxZ-minZ)/2,0,top,bottom);}
const qres=[];
/* things that move (the port train's cars, porttrain.js): oriented boxes like any other, moved every frame, outside the grid; found by
   every query near them unless MOV.skip (a street's walker room, world.js, is laid without them) */
export const MOVERS=[],MOV={skip:false};
export function queryCols(x,z,r){cstamp++;qres.length=0;for(let ix=Math.floor((x-r)/CH);ix<=Math.floor((x+r)/CH);ix++)for(let iz=Math.floor((z-r)/CH);iz<=Math.floor((z+r)/CH);iz++){const a=chash.get(ix*65536+iz);if(!a)continue;for(const c of a){if(c.s!==cstamp){c.s=cstamp;qres.push(c);}}}
  if(MOVERS.length&&!MOV.skip)for(const c of MOVERS)if(c.on&&Math.abs(c.cx-x)<c.rr+r&&Math.abs(c.cz-z)<c.rr+r){c.s=cstamp;qres.push(c);}return qres;}
// polygon colliders (real building footprints)
export function addPoly(pts,top,bottom=-12){let minX=1e9,minZ=1e9,maxX=-1e9,maxZ=-1e9;for(const [x,z] of pts){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}const oy=ofs((minX+maxX)/2,(minZ+maxZ)/2);top+=oy;bottom+=oy;const c={poly:pts,top,bottom,s:0,cx:0,cz:0,hx:0,hz:0,co:1,si:0,minX,minZ,maxX,maxZ};colliders.push(c);hashCol(c,minX,minZ,maxX,maxZ);return c;}
function pip(P,x,z){let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,zi]=P[i],[xj,zj]=P[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
function polyNear(P,x,z){let bd=1e9,bx=0,bz=0;for(let i=0,j=P.length-1;i<P.length;j=i++){const [ax,az]=P[j],[bx2,bz2]=P[i];const dx=bx2-ax,dz=bz2-az,l2=dx*dx+dz*dz||1;let t=((x-ax)*dx+(z-az)*dz)/l2;t=clamp(t,0,1);const px=ax+dx*t,pz=az+dz*t,d=(x-px)*(x-px)+(z-pz)*(z-pz);if(d<bd){bd=d;bx=px;bz=pz;}}return [Math.sqrt(bd),bx,bz];}
function polyInside(c,x,z,pad){if(x<c.minX-pad||x>c.maxX+pad||z<c.minZ-pad||z>c.maxZ+pad)return false;if(pip(c.poly,x,z))return true;return pad>0&&polyNear(c.poly,x,z)[0]<pad;}
function loc(c,x,z){const dx=x-c.cx,dz=z-c.cz;return [dx*c.co-dz*c.si,dx*c.si+dz*c.co];}
export const STEP=0.24;
export const world={heightAt:(x,z)=>0,walkable:(x,z)=>true};
export function groundAt(x,z,y,r=0.08){let gh=world.heightAt(x,z,y);for(const c of queryCols(x,z,r)){if(c.top>y+STEP||c.top<=gh)continue;if(c.aptHole&&S.indoor)continue;if(c.poly){if(polyInside(c,x,z,r))gh=c.top;continue;}const [lx,lz]=loc(c,x,z);if(Math.abs(lx)<c.hx+r&&Math.abs(lz)<c.hz+r)gh=c.top;}return gh;}
export function solidAt(x,z,y,pad=0){for(const c of queryCols(x,z,pad+0.1)){if(y>=c.top||y<c.bottom-0.01)continue;if(c.aptHole&&S.indoor)continue;/* the building around the flat */if(c.poly){if(polyInside(c,x,z,pad))return true;continue;}const [lx,lz]=loc(c,x,z);if(Math.abs(lx)<c.hx+pad&&Math.abs(lz)<c.hz+pad)return true;}return false;}
export function pushOut(p,r,y,ok){let hit=false;for(const c of queryCols(p.x,p.z,r+0.1)){if(c.top<=y+STEP||c.bottom>y+0.45)continue;if(ok&&!ok(c))continue;/* (ok: which solids count, for a prop settling its own footing) */
  if(c.poly){if(p.x<c.minX-r||p.x>c.maxX+r||p.z<c.minZ-r||p.z>c.maxZ+r)continue;const ins=pip(c.poly,p.x,p.z);const [d,nx,nz]=polyNear(c.poly,p.x,p.z);if(ins||d<r){hit=true;let dx=p.x-nx,dz=p.z-nz;const l=hyp(dx,dz)||1;dx/=l;dz/=l;if(ins){dx=-dx;dz=-dz;}p.x=nx+dx*r;p.z=nz+dz*r;}continue;}
  const [lx,lz]=loc(c,p.x,p.z);const qx=clamp(lx,-c.hx,c.hx),qz=clamp(lz,-c.hz,c.hz);const ex=lx-qx,ez=lz-qz,d2=ex*ex+ez*ez;
  if(d2<r*r){hit=true;let nx,nz;if(d2>1e-8){const d=Math.sqrt(d2);nx=qx+ex/d*r;nz=qz+ez/d*r;}else{const px=c.hx-Math.abs(lx),pz=c.hz-Math.abs(lz);if(px<pz){nx=Math.sign(lx||1)*(c.hx+r);nz=lz;}else{nz=Math.sign(lz||1)*(c.hz+r);nx=lx;}}
    p.x=c.cx+nx*c.co+nz*c.si;p.z=c.cz-nx*c.si+nz*c.co;}}return hit;}
export function moveCircle(p,dx,dz,r,y){const ox=p.x,oz0=p.z,me=world.bodyP===p&&world.bodyBlocked;/* (Miko only: her body also stops at the drawn walls, see camcol.js bodyBlocked) */p.x+=dx;let h1=pushOut(p,r,y);if(!world.walkable(p.x,p.z,ox,oz0,me?y:undefined)||(me&&(world.bodyBlocked(ox,y,oz0,p.x-ox,0,0.22)||(h1&&p.z!==oz0&&world.bodyBlocked(ox,y,oz0,0,p.z-oz0,0.22))))/* (2026-12-28: a solid's shove sideways is held to the drawn walls too: a parked bike used to push her through one) */){p.x=ox;p.z=oz0;h1=true;}const oz=p.z,ox2=p.x;p.z+=dz;let h2=pushOut(p,r,y);if(!world.walkable(p.x,p.z,ox2,oz,me?y:undefined)||(me&&(world.bodyBlocked(ox2,y,oz,0,p.z-oz,0.22)||(h2&&p.x!==ox2&&world.bodyBlocked(ox2,y,oz,p.x-ox2,0,0.22))))){p.z=oz;p.x=ox2;h2=true;}return h1||h2;}

// ---------------------------------------------------------------- lights (grid pooled)
export const hemi=new THREE.HemisphereLight(0x6a7a92,0x1a1c22,0.72*PI);scene.add(hemi);
export const amb=new THREE.AmbientLight(0x283038,0.38*PI);scene.add(amb);
const moonL=new THREE.DirectionalLight(0xaebdd4,0.5*PI);moonL.position.set(40,80,60);scene.add(moonL);
let HEMI0=hemi.intensity,AMB0=amb.intensity,MOON0=moonL.intensity,AMBC=0x283038;let indoorK=-1;
/* every pair of glasses carries a world: its sky light and ground bounce, its sun, its haze, which sky, the river's colour, what drifts in the air.
   (hemi sky / ground / strength · ambient · sun colour / strength / direction · fog colour & density · sky id · water · extras) */
const VP={
  night:{hs:0x6a7a92,hg:0x1a1c22,hi:0.72,ac:0x283038,ai:0.38,sc:0xaebdd4,si:0.5,sp:[40,80,60],fog:[0.075,0.088,0.11],fm:1,sky:0,water:0x070a12},
  tiny:{hs:0xd0f2ff,hg:0xa07a52,hi:1.0,ac:0x9a8a80,ai:0.42,sc:0xfff0d0,si:1.7,sp:[70,120,30],fog:[0.6,0.86,0.86],fm:0.18,sky:1,water:0x1b6670,day:1},
  dusk:{hs:0x9a88d8,hg:0x3a2440,hi:0.95,ac:0x4a3470,ai:0.5,sc:0xffc070,si:1.1,sp:[-120,45,30],fog:[0.32,0.2,0.36],fm:0.7,sky:3,water:0x2a2a50,day:1},
  paper:{hs:0xf0ece0,hg:0x8a8478,hi:1.1,ac:0xb0a898,ai:0.55,sc:0xfff4e0,si:1.4,sp:[60,120,40],fog:[0.92,0.9,0.84],fm:0.35,sky:11,water:0x5a8aa0,day:1},
  moon:{hs:0x9aa8c8,hg:0x2a2c34,hi:1.1,ac:0x506080,ai:0.6,sc:0xd8e0f0,si:1.0,sp:[40,80,60],fog:[0.075,0.088,0.11],fm:1,sky:0,water:0x0a0e18},
  cosmos:{hs:0x6a6ab8,hg:0x18122e,hi:0.85,ac:0x2a2450,ai:0.45,sc:0xc8c0ff,si:0.6,sp:[40,80,60],fog:[0.05,0.04,0.1],fm:0.7,sky:2,water:0x0a0c1e,meteors:10,motes:'fairy'},
  golden:{hs:0xffd0a0,hg:0x6a4a3a,hi:0.9,ac:0x8a6a5a,ai:0.4,sc:0xffa858,si:1.5,sp:[-95,24,20],fog:[0.95,0.62,0.42],fm:0.55,sky:3,water:0x3a4a6a,day:1,motes:'dust'},
  sunset:{hs:0xf0a8a0,hg:0x4a2a3a,hi:0.8,ac:0x6a4a62,ai:0.42,sc:0xff7a40,si:1.35,sp:[-120,5,30],fog:[0.9,0.46,0.4],fm:0.6,sky:3,water:0x3a3a62,day:1,motes:'dust'},/* SUNSET: the sun right on the rim, long red light, violet shade */
  summer:{hs:0x8a8aa8,hg:0x262a1e,hi:0.9,ac:0x3a4036,ai:0.48,sc:0xffdcb0,si:0.6,sp:[-60,40,70],fog:[0.11,0.12,0.13],fm:0.8,sky:0,water:0x0a1420,motes:'flies'},/* SUMMER: a warm July night, the air soft, fireflies in the grass */
  /* (2026-11-30) GOLDEN HOUR's sun: rebuilt every frame from sunrise, golden, sunset and its warm night (lookTOD); its sky is the hour's */
  sun:{hs:0xffd0a0,hg:0x6a4a3a,hi:0.9,ac:0x8a6a5a,ai:0.4,sc:0xffa858,si:1.5,sp:[40,80,60],fog:[0.95,0.62,0.42],fm:0.55,sky:0,water:0x3a4a6a,day:1,motes:'dust'},
  warmday:{hs:0xffe6c8,hg:0x8a7058,hi:1.3,ac:0xb09a88,ai:0.6,sc:0xfff0d4,si:1.85,sp:[60,110,40],fog:[0.9,0.78,0.62],fm:0.36,sky:0,water:0x2a4a62,day:1},/* (its high noon: a warm day) */
  warmnight:{hs:0xb08a74,hg:0x4a3222,hi:1.7,ac:0x6a4a36,ai:1.0,sc:0xffc890,si:0.55,sp:[40,80,60],fog:[0.22,0.14,0.1],fm:0.85,sky:0,water:0x24161a},
  clean:{hs:0xd8ecff,hg:0x8a8070,hi:1.15,ac:0xa4a4ac,ai:0.56,sc:0xfff4e4,si:1.7,sp:[60,110,40],fog:[0.74,0.84,0.95],fm:0.3,sky:0,water:0x2a6a8a,day:1},/* LIGNE CLAIRE / WOODBLOCK: a clean daylight; the night is the hour's */
  pixel:{hs:0x5a7a9a,hg:0x141c24,hi:0.82,ac:0x2a3a4a,ai:0.42,sc:0x9ab8d0,si:0.45,sp:[40,80,60],fog:[0.06,0.1,0.13],fm:1.1,sky:0,water:0x081418},/* PIXEL: a teal night for the lanterns to glow in */
  minuit:{hs:0x8a5aa0,hg:0x1a1030,hi:0.82,ac:0x3a2450,ai:0.45,sc:0xc8a8ff,si:0.5,sp:[40,80,60],fog:[0.16,0.07,0.19],fm:1.0,sky:0,water:0x120a20},/* MINUIT: a violet night */
  sepia:{hs:0x8a7a68,hg:0x201810,hi:0.85,ac:0x3a3026,ai:0.45,sc:0xd8c8a8,si:0.5,sp:[40,80,60],fog:[0.11,0.09,0.07],fm:1.1,sky:0,water:0x0a0806},/* MINUIT SEPIA: the old postcard's night */
  synth:{hs:0xb060ff,hg:0x200a30,hi:0.85,ac:0x401a5a,ai:0.42,sc:0xff4ab0,si:0.9,sp:[0,60,-120],fog:[0.2,0.04,0.26],fm:0.9,sky:4,water:0x1a0830,day:1,snap:110},
  sunken:{hs:0x6ad8d0,hg:0x0a2a30,hi:0.95,ac:0x1a4a50,ai:0.5,sc:0x9af0e8,si:1.0,sp:[5,150,5],fog:[0.03,0.22,0.26],fm:2.0,sky:5,water:0x0a3a40,day:1,motes:'bubbles'},
  blossom:{hs:0xfff0f4,hg:0xc8a0b0,hi:1.15,ac:0xd8b8c8,ai:0.55,sc:0xfff0e0,si:1.3,sp:[60,110,40],fog:[0.98,0.86,0.9],fm:0.45,sky:6,water:0x7ab8d0,day:1,motes:'petals',stopMo:8},
  snow:{hs:0xe8f0ff,hg:0x8a94a8,hi:0.85,ac:0xa8b8d0,ai:0.45,sc:0xf0f4ff,si:0.8,sp:[40,90,60],fog:[0.82,0.86,0.92],fm:1.3,sky:7,water:0x405a70,day:1,snow:1,motes:'flakes'},
  snownight:{hs:0x6a7aa0,hg:0x2a3042,hi:0.8,ac:0x2a3450,ai:0.42,sc:0xb8c8f0,si:0.75,sp:[45,36,82],fog:[0.09,0.11,0.16],fm:1.3,sky:0,water:0x0a1018,snow:1,motes:'flakes'},
  film:{hs:0xe0e0e0,hg:0x606060,hi:1.1,ac:0x909090,ai:0.5,sc:0xf0f0f0,si:1.2,sp:[60,100,40],fog:[0.75,0.75,0.75],fm:0.8,sky:7,water:0x506070,day:1,fps:16},
  dawn:{hs:0xeef2ff,hg:0x4a5060,hi:1.0,ac:0x8a8e9a,ai:0.5,sc:0xfff4ec,si:1.2,sp:[60,100,40],fog:[0.86,0.86,0.9],fm:0.4,sky:8,water:0x6a8a9a,day:1},
  starry:{hs:0x5a6c9a,hg:0x161a26,hi:0.74,ac:0x242c42,ai:0.38,sc:0xb4c0d8,si:0.5,sp:[40,80,60],fog:[0.06,0.085,0.15],fm:1,sky:9,water:0x070c1c},/* (2026-12-12: drawn as Nuit claire now, so a night near Nuit claire's own: no yellow moonlight on every wall, the yellow only where a lamp burns) */
  frozen:{hs:0xc8d4e8,hg:0x40485a,hi:0.85,ac:0x5a6478,ai:0.45,sc:0xe0e8ff,si:0.7,sp:[40,80,60],fog:[0.12,0.14,0.18],fm:1,sky:0,water:0x0a1018,freeze:1,motes:'beads'},
  bio:{hs:0x2a3a6a,hg:0x080a14,hi:0.5,ac:0x101830,ai:0.3,sc:0x6a7ab8,si:0.3,sp:[40,80,60],fog:[0.02,0.03,0.07],fm:0.9,sky:0,water:0x041018,motes:'spores',paws:1},
  alien:{hs:0xd8c8ff,hg:0x4a6a6a,hi:1.0,ac:0x8a8aa8,ai:0.5,sc:0xfff0f8,si:1.3,sp:[-60,90,40],fog:[0.72,0.76,0.92],fm:0.3,sky:15,water:0x0e3440,day:1},/* (a deep teal river: the bright one blew out) */
  eclipse:{hs:0x3a4468,hg:0x14141e,hi:0.55,ac:0x2a2a40,ai:0.35,sc:0x8a8aa0,si:0.25,sp:[50,95,-70],fog:[0.12,0.08,0.11],fm:0.8,sky:14,water:0x0a0c18,flickOn:1,meteors:2.2},/* (round 3: shooting stars twice as often) */
  sunrise:{hs:0xffd8c8,hg:0x5a5060,hi:0.9,ac:0x7a6a80,ai:0.42,sc:0xffc49a,si:1.6,sp:[190,14,-90],fog:[0.96,0.78,0.72],fm:0.3,sky:12,water:0x5a7a9a,day:1,motes:'dust'},
  clouds:{hs:0xffe0d8,hg:0x8a8090,hi:1.0,ac:0x9a8a98,ai:0.5,sc:0xffc8a0,si:1.5,sp:[190,14,-90],fog:[0.98,0.86,0.82],fm:0.15,sky:12,water:0x8a9ab0,day:1,clouds:1},
  autumn:{hs:0xffe0c0,hg:0x5a4030,hi:0.95,ac:0x8a7060,ai:0.45,sc:0xffd09a,si:1.3,sp:[-70,55,40],fog:[0.85,0.68,0.52],fm:0.6,sky:3,water:0x4a5a6a,day:1,motes:'leaves',kick:1},
  spring:{hs:0xb8c8c0,hg:0x3a4a3a,hi:0.8,ac:0x607068,ai:0.45,sc:0xd8e0e0,si:0.6,sp:[40,90,60],fog:[0.46,0.52,0.52],fm:1.4,sky:7,water:0x405a5a,day:1,wx:'spring',motes:'petals'},/* (no longer a forced storm: spring showers come often, from the weather) */
  rainmirror:{hs:0x5a5060,hg:0x141018,hi:0.7,ac:0x2a2028,ai:0.38,sc:0xffc890,si:0.35,sp:[40,80,60],fog:[0.09,0.07,0.07],fm:1.3,sky:0,water:0x0a0c12,rain:1},
  lantern:{hs:0x6a5a7a,hg:0x1a1418,hi:0.75,ac:0x3a2a30,ai:0.4,sc:0xffb070,si:0.35,sp:[40,80,60],fog:[0.08,0.06,0.07],fm:0.9,sky:0,water:0x0a0a14,lanterns:1},
  blackout:{hs:0x3a4050,hg:0x000000,hi:0.1,ac:0x101218,ai:0.06,sc:0x000000,si:0,sp:[40,80,60],fog:[0,0,0],fm:1.2,sky:13,water:0x000000,blackout:1},
  echo:{hs:0x000000,hg:0x000000,hi:0.04,ac:0x000000,ai:0.02,sc:0x000000,si:0,sp:[40,80,60],fog:[0,0,0],fm:1,sky:13,water:0x000000,echo:1},
  cyber:{hs:0x34447a,hg:0x140c08,hi:0.55,ac:0x1a1e38,ai:0.34,sc:0xc8b8ff,si:0.3,sp:[40,80,60],fog:[0.05,0.06,0.13],fm:1.1,sky:0,water:0x04060e},/* CYBERPUNK: a navy night; the colour comes from the compositor's video walls and neon */
  neon:{hs:0xff3a30,hg:0x200304,hi:0.8,ac:0x4a0808,ai:0.42,sc:0xff3020,si:1.0,sp:[45,36,82],fog:[0.14,0.012,0.018],fm:1,sky:10,water:0x1a0204},
  /* the Lab's worlds */
  noir:{hs:0x3a4050,hg:0x0a0a10,hi:0.6,ac:0x1a1c24,ai:0.32,sc:0x9aa8c0,si:0.35,sp:[40,80,60],fog:[0.04,0.045,0.06],fm:1.4,sky:0,water:0x050608,rain:1},
  seurat:{hs:0xe8f2ff,hg:0x6a7a4a,hi:1.05,ac:0xa0a090,ai:0.5,sc:0xfff0d0,si:1.5,sp:[-60,110,50],fog:[0.82,0.86,0.9],fm:0.3,sky:8,water:0x4a7a9a,day:1},
  aurora:{hs:0x3a6a80,hg:0x0a1418,hi:0.75,ac:0x1a3038,ai:0.4,sc:0x8ad8c0,si:0.45,sp:[-40,70,-80],fog:[0.03,0.06,0.08],fm:0.8,sky:16,water:0x041014},
  ir:{hs:0xe0ecff,hg:0x5a6a50,hi:1.0,ac:0x9a9a90,ai:0.5,sc:0xfff4e0,si:1.6,sp:[60,120,30],fog:[0.7,0.76,0.82],fm:0.25,sky:8,water:0x10202a,day:1},
  hopper:{hs:0x3a5a50,hg:0x0a1210,hi:0.6,ac:0x1a2a26,ai:0.35,sc:0xb0c8b8,si:0.3,sp:[40,80,60],fog:[0.03,0.06,0.055],fm:0.9,sky:0,water:0x040a0a},
  nocturne:{hs:0x5a7090,hg:0x18202a,hi:0.85,ac:0x34445a,ai:0.5,sc:0xc0d0e8,si:0.5,sp:[40,80,60],fog:[0.16,0.2,0.26],fm:2.4,sky:0,water:0x0c1420},
  wash:{hs:0xf4f0ff,hg:0x8a8070,hi:1.1,ac:0xb0a8a0,ai:0.55,sc:0xfff0e0,si:1.3,sp:[60,110,40],fog:[0.92,0.9,0.92],fm:0.35,sky:6,water:0x6a9ab8,day:1},
};
function applyVibe(k){const p=VP[k]||VP.night;hemi.color.set(p.hs);hemi.groundColor.set(p.hg);HEMI0=p.hi*PI;AMBC=p.ac;AMB0=p.ai*PI;moonL.color.set(p.sc);MOON0=p.si*PI;moonL.position.set(...p.sp);
  FOG_COL.setRGB(...p.fog);if(scene.fog)scene.fog.color.copy(FOG_COL);SKY_U.value=p.sky;Object.assign(VIBE,{day:p.day||0,fogMul:p.fm,water:p.water,meteors:p.meteors||1,motes:p.motes||null,snow:p.snow||0,stopMo:p.stopMo||0,fps:p.fps||0,snap:p.snap||0,freeze:p.freeze||0,rain:p.rain||0,lanterns:p.lanterns||0,blackout:p.blackout||0,echo:p.echo||0,lightning:p.lightning||0,kick:p.kick||0,paws:p.paws||0,wx:p.wx||null,clouds:p.clouds||0,flickOn:p.flickOn?performance.now():0});SUN_U.value.set(...p.sp).normalize();indoorK=-1;}/* indoors the sky and the moon don't reach: the flat is lit by its own lamps */
/* THE HOUR (2026-11-30, daytime.js): every look's light now follows the clock. A look's own world (its VP above) holds at its own hour: a night
   look (most of them) at night, Golden hour and the sunsets at the golden hour, the daylight looks by day. At the other hours the light is the
   hour's own (the night, the blue hour, the golden hour, the day) tinted by the look's colours, so Golden hour at noon is a warm noon and at
   night a warm night. KEEP: worlds that stay themselves whatever the hour (the eclipse is dark at noon), wholly or in part. Sky: main.js uTod */
const TODK={blue:{hs:0x5468a8,hg:0x1a2030,hi:0.78,ac:0x2c3a66,ai:0.42,sc:0x8a9ad8,si:0.32,fog:[0.13,0.17,0.3],fm:0.8,water:0x101a34},
  golden:{hs:0xffb888,hg:0x4a3046,hi:0.78,ac:0x5e4462,ai:0.32,sc:0xff9a48,si:2.15,fog:[0.96,0.66,0.42],fm:0.72,water:0x4a4a6e},/* (round 3: a real golden hour: a strong low honey sun, the shade violet and lower so light and shade read, a warm haze) */
  day:{hs:0xc4dcff,hg:0x7a7462,hi:1.35,ac:0x9a9ea4,ai:0.62,sc:0xfff0dc,si:1.85,fog:[0.64,0.74,0.86],fm:0.36,water:0x24465e}};
/* (2026-12-22) Human vision's golden hour, as a camera sees it: only what the low sun strikes goes honey, the shade and the sky's light stay near neutral */
const GOLDEN_R={hs:0xb9b6cc,hg:0x4a4246,hi:0.78,ac:0x605a6c,ai:0.36,sc:0xffb070,si:2.35,fog:[0.84,0.72,0.6],fm:0.5,water:0x4a5068};
const NATIVE={clean:'d',golden:'g',sunset:'g',sunrise:'g',clouds:'g',dusk:'g',synth:'g',tiny:'d',paper:'d',blossom:'d',snow:'d',film:'d',dawn:'d',alien:'d',spring:'d',seurat:'d',ir:'d',wash:'d',sunken:'d',autumn:'d'};
const KEEP={eclipse:1,blackout:1,echo:1,sunken:0.8,cosmos:0.5,starry:0.35,neon:0.5,synth:0.5,alien:0.5,aurora:0.4,cyber:0.35};
/* (round 3) how much of the golden hour's own grade (todG gold) each look takes, by its compositor mode: Nuit claire draws the hour in its own two
   colours (its 18:45 mood is this moment), the eclipse keeps its dark noon, Minuit and the woodblock print take part; a dog's eyes take it yellow */
const GOLDW={38:0.38,5:0,30:0,36:0.4,140:0.65,24:0.85,35:0.85,112:0.8,41:0.75},GOLDY=new THREE.Vector4(1.12,1.06,0.7,0),GOLDH=new THREE.Vector4(1.2,0.97,0.66,0);
/* the grade on the picture itself, per hour, for the looks made for the night and for those made for the day: [tint, lift, saturation] */
const TODG={n:{n:[[1,1,1],[0,0,0],1],b:[[0.9,0.95,1.1],[0,0.004,0.014],0.94],g:[[1.1,0.98,0.84],[0.012,0.004,0],1.08],d:[[1.03,1.01,0.98],[0,0,0],1.02]},
  d:{n:[[0.8,0.88,1.12],[0,0.002,0.012],0.78],b:[[0.88,0.92,1.1],[0,0.004,0.014],0.9],g:[[1.08,0.98,0.88],[0.008,0.002,0],1.06],d:[[1,1,1],[0,0,0],1]}};
/* Nuit claire's (and every pal-0 duotone's) navy and sodium orange, per hour: day a pale teal and warm cream, the golden hour plum and amber, the blue hour ink and lilac */
const PALT={n:PALETTES[0],b:{dark:[0.05,0.09,0.4],light:[0.86,0.66,0.66]},g:{dark:[0.3,0.11,0.36],light:[1.0,0.64,0.26]},d:{dark:[0.16,0.3,0.54],light:[1.0,0.88,0.66]}};
/* NUIT CLAIRE by the hour (2026-11-30, the owner: "the same vibe dark blue for night and orange for day", the 18:45 look the model): ink and
   paper per hour, and the light's floor and top (lo, hi) each hour's picture is read against, so the day isn't washed to paper nor the night sunk in ink */
export const NUITK={n:{dark:[0.012,0.016,0.05],light:[0.42,0.53,0.8],mid:[0.07,0.15,0.36],warm:[1.0,0.55,0.15],lo:0.02,hi:0.66},b:{dark:[0.07,0.05,0.22],light:[0.7,0.55,0.66],lo:0.03,hi:0.65},
  g:{dark:[0.3,0.11,0.36],light:[1.0,0.64,0.26],lo:0.07,hi:0.8},d:{dark:[0.27,0.08,0.03],light:[1.0,0.65,0.27],lo:0.16,hi:1.3},soft:0.35,mix:0.96};
/* STARRY NIGHT's inks (2026-12-12): Nuit claire's print in Van Gogh's colours, calmer than the paint: prussian ink and a soft cobalt by night, chrome
   yellow lamplight for the sodium, by day a pale cobalt shade on wheat, at the golden hour ultramarine and straw */
export const STARK={n:{dark:[0.014,0.03,0.075],light:[0.46,0.57,0.72],mid:[0.06,0.16,0.31],warm:[0.95,0.79,0.34],lo:0.02,hi:0.66},b:{dark:[0.05,0.08,0.24],light:[0.66,0.66,0.66],lo:0.03,hi:0.65},
  g:{dark:[0.14,0.15,0.36],light:[0.96,0.8,0.45],lo:0.07,hi:0.8},d:{dark:[0.3,0.4,0.63],light:[0.96,0.87,0.64],lo:0.16,hi:1.3},soft:0.35,mix:0.96};
export const printLook=()=>NUL()||TODS.look==='ten';/* (a look in two inks, blue and orange: what matters is drawn white in it. The New tab's looks: the trail goes in the figures' mask, and each gives it its own colour, looks10.js) */
/* (2026-12-27) the looks whose 3D people and animals are drawn in the mask red with their eyes, nose and mouth as ink: Nuit claire's, and Minuit and Ligne claire by night, where Miko and the plush monkey had no face */const INKL=()=>NUL()||TODS.look==='ten'&&FLATU.uMode.value.z>0.5||TODS.look==='minuit'||TODS.look==='lw'&&compMat.uniforms.lk.value.x<=0.5;
const NUL=()=>TODS.look==='nuit'||TODS.look==='starry'||TODS.look==='lw'&&compMat.uniforms.lk.value.z>0.5;/* (the looks drawn Nuit claire's way: its figures' masks, its inks by the hour) */
export const TODS={on:1,k:0,key:'',pal:0,look:'',zone:''};/* look: the pair's own clock (STYLES tod); zone: Miko's district (main.js), Nuit claire's colours by day follow it *//* on: 0 freezes the look at its own hour (tests); k: the look's own share now */
const _tc={},_ta=new THREE.Color(),_tb=new THREE.Color(),_tg=new THREE.Color(),_tv=new THREE.Vector3(),_tm=new THREE.Vector3();
const tcol=(o,f,x)=>{const id=o._id||(o._id=Math.random());const k=id+f;let c=_tc[k];if(!c){c=_tc[k]=Array.isArray(x)?new THREE.Color(...x):new THREE.Color(x);}return c;};
const lum=c=>Math.max(0.02,c.r*0.3+c.g*0.59+c.b*0.11);
let MOONW=new THREE.Vector3(40,80,60);
let LAST_T=null;
/* the look's accent that the flat's lamp colours take over (accSw): by compositor mode; the looks that keep the town's own colours (Human vision,
   Ligne claire, Starry night, the eclipse) show a lamp's colour as it is, and Charcoal has none. ACCU: what flatlights.js asks for (n colours, k its share) */
const ACCENT={st:[0.95,0.79,0.34],5:[1.0,0.6,0.22],36:[1.0,0.62,0.2],35:[0.88,0.78,0.36],...TEN_ACC};
export const ACCU={n:0,k:0,c:[new THREE.Color(),new THREE.Color(),new THREE.Color(),new THREE.Color()]};
const INK={v:0};/* (the flat's share of Nuit claire's indoor day: its shade blue, read against a room's light, not the street's) */
const SKYP={dh:[0.95,1.02,1.12],dz:[0.34,0.52,0.86],gh:[1.35,0.86,0.5],gz:[0.52,0.46,0.56],bh:[0.2,0.24,0.4],bz:[0.07,0.1,0.22]};/* (the sky the window panes throw back, by the hour: low down, and overhead) */
export function applyTOD(T){LAST_T=T;if(VIBE.key==='sun')sunVP(T);const p=VP[VIBE.key]||VP.night,N=VP.night,nat=NATIVE[VIBE.key]||'n',keep=KEEP[VIBE.key]||0;
  let k=TODS.on?(nat==='n'?T.n+0.1*T.b:nat==='g'?T.g+0.35*T.d+0.2*T.b:T.d+0.4*T.g):1;k=Math.min(1,Math.max(k,keep));TODS.k=k;
  if(VIBE.key==='sun'){k=1;TODS.k=0;}/* (Golden hour's light is its own at every hour, already the hour's; its sky is the hour's) */
  const W=[[N,T.n],[TODK.blue,T.b],[compMat.uniforms.mode.value===38?GOLDEN_R:TODK.golden,T.g],[TODK.day,T.d]];
  const mixC=(f,out)=>{out.setRGB(0,0,0);for(const [o,w] of W)if(w>0){const c=tcol(o,f,o[f]);out.r+=c.r*w;out.g+=c.g*w;out.b+=c.b*w;}const pc=tcol(p,f,p[f]),l=lum(pc);
    out.r*=Math.pow(Math.min(1.8,Math.max(0.4,pc.r/l)),0.35);out.g*=Math.pow(Math.min(1.8,Math.max(0.4,pc.g/l)),0.35);out.b*=Math.pow(Math.min(1.8,Math.max(0.4,pc.b/l)),0.35);return out.lerp(pc,k);};
  const mixN=f=>{let v=0;for(const [o,w] of W)v+=o[f]*w;return v+(p[f]-v)*k;};
  mixC('hs',hemi.color);mixC('hg',hemi.groundColor);HEMI0=mixN('hi')*PI;mixC('ac',_ta);AMBC=_ta.getHex();AMB0=mixN('ai')*PI;mixC('sc',moonL.color);
  /* the sun's light from where the sun is; at night the moon's, from where the look hangs it (an eclipse keeps its own sun) */
  const up=keep>=1?0:Math.min(1,Math.max(0,(T.sun.y+0.03)/0.12));MOONW.set(...p.sp).normalize();_tv.copy(MOONW).lerp(T.sun,up).normalize();moonL.position.copy(_tv).multiplyScalar(110);
  MOON0=mixN('si')*PI*(keep>=1?1:Math.max(0.25,Math.abs(up-0.5)*2));/* (dims as it hands over from the sun to the moon, at the rim) */
  mixC('fog',FOG_COL);if(scene.fog)scene.fog.color.copy(FOG_COL);VIBE.fogMul=mixN('fm');
  {mixC('water',_tb);VIBE.water=_tb.getHex();}
  S.dayK=T.dayK;VIBE.day=keep>=1?(p.day||0):T.dayK>0.45?1:0;
  /* the picture's grade, and Nuit claire's two colours */
  {const G=TODG[nat==='n'?'n':'d'],u=compMat.uniforms;_tv.set(0,0,0);_tm.set(0,0,0);let sa=0;for(const [h,w] of [['n',T.n],['b',T.b],['g',T.g],['d',T.d]]){const g=G[h];_tv.x+=g[0][0]*w;_tv.y+=g[0][1]*w;_tv.z+=g[0][2]*w;_tm.x+=g[1][0]*w;_tm.y+=g[1][1]*w;_tm.z+=g[1][2]*w;sa+=g[2]*w;}
    const q=TODS.on?Math.max(Math.min(keep,0.6),TODS.look==='lw'||TODS.look==='minuit'?0.7:0):1;/* (even a world that keeps its light takes some of the hour in its picture; the looks that draw their own night take little) */u.todT.value.set(1,1,1).lerp(_tv,1-q);u.todL.value.copy(_tm).multiplyScalar(1-q);u.todS.value=1+(sa-1)*(1-q);
    if(TODS.pal===0&&TODS.on){u.cDark.value.set(0,0,0);u.cLight.value.set(0,0,0);const nu=NUL(),NK=TODS.look==='starry'?STARK:NUITK;for(const [h,w] of [['n',T.n],['b',T.b],['g',T.g],['d',T.d]]){const P=nu?NK[h]:PALT[h];u.cDark.value.x+=P.dark[0]*w;u.cDark.value.y+=P.dark[1]*w;u.cDark.value.z+=P.dark[2]*w;u.cLight.value.x+=P.light[0]*w;u.cLight.value.y+=P.light[1]*w;u.cLight.value.z+=P.light[2]*w;}}}
  {const u=compMat.uniforms,md=u.mode.value,gw=GOLDW[md]??(md>99.5?0.6:1);u.gold.value.x=TODS.on?Math.min(1,T.g*1.15)*gw*(1-Math.min(1,keep)):0;u.goldC.value.copy(md===35?GOLDY:GOLDH);}
  /* the windows: rooms lit at night, dark by day */
  GFU.winN.value=T.winK;{const a=GFU.uSkyH.value,b=GFU.uSkyZ.value;a.set(0,0,0);b.set(0,0,0);for(const [w,h,z] of [[T.d,SKYP.dh,SKYP.dz],[T.g,SKYP.gh,SKYP.gz],[T.b,SKYP.bh,SKYP.bz]]){a.x+=h[0]*w;a.y+=h[1]*w;a.z+=h[2]*w;b.x+=z[0]*w;b.y+=z[1]*w;b.z+=z[2]*w;}}compMat.uniforms.dayG.value=TODS.on&&compMat.uniforms.mode.value===38?Math.min(1,T.d+0.55*T.g+0.25*T.b):0;LAMP.k=T.lampK;if(TODS.look)lookTOD(T);
  {const u=compMat.uniforms,ac=ACCENT[TODS.look==='starry'?'st':u.mode.value],ind=S.indoor&&!S.vibeOut;u.accN.value=ind&&ac?ACCU.n:0;u.accA.value.w=ind&&ac?ACCU.k:0;if(ac)u.accA.value.set(ac[0],ac[1],ac[2],u.accA.value.w);
    ['accC0','accC1','accC2','accC3'].forEach((k,i)=>{const c=ACCU.c[i];u[k].value.set(c.r,c.g,c.b);});}
  if(NATL.tod)NATL.tod(T,moonL);}/* (2026-12-21, the owner: "perfect the nature vibe": the lawn's and the stone's bounce, the sun's strength for natL: naturelight.js) */
/* (2026-11-30) THE LOOKS THAT TURN WITH THE HOUR. GOLDEN HOUR (VP sun): the sunrise in the morning, the golden hour, the sunset, and a warm night of
   its own, blended by where the sun stands. NUIT CLAIRE: a two-tone print at every hour (one ink and the paper; by day everyone white with a black
   line): burnt orange by day, plum and amber at the golden hour, navy and cool blue by night (NUITK). LIGNE CLAIRE /
   WOODBLOCK: the clean line by day, the print by night (labMat2 mode 140). MINUIT: its figures black and rimmed white by night, white and
   darkened at the sides by day (the compositor, mode 36). lk.x: the look's day share */
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
function sunVP(T){const P=VP.sun,wN=Math.min(1,T.n+T.b),dd=1-wN,mo=1-sm(11.5,13.5,T.h),lo=1-sm(3,22,T.el),hi=sm(22,42,T.el);
  const W=[[VP.sunrise,dd*mo*lo],[VP.golden,dd*(1-lo)*(1-hi)],[VP.warmday,dd*(1-lo)*hi],[VP.sunset,dd*(1-mo)*lo],[VP.warmnight,wN]];
  for(const f of ['hs','hg','ac','sc','water','fog']){const o=tcol(P,f,P[f]);o.setRGB(0,0,0);for(const [v,w] of W)if(w>0){const c=tcol(v,f,v[f]);o.r+=c.r*w;o.g+=c.g*w;o.b+=c.b*w;}}
  for(const f of ['hi','ai','si','fm']){let v=0;for(const [o,w] of W)v+=o[f]*w;P[f]=v;}P._mo=dd*mo*lo;P._dw=dd;}
function lookTOD(T){if(!T)return;const L=TODS.look,u=compMat.uniforms,F=FLATU;let dw=Math.min(1,Math.max(0,T.d+0.7*T.g+0.2*T.b));if(!TODS.on)dw=L==='lw'?1:L==='sun'?0.8:0;/* (frozen: each at its own hour) */
  if(L==='nuit'||L==='starry'){const K=L==='starry'?STARK:NUITK;let lo=0,hi=0;for(const [h,w] of [['n',T.n],['b',T.b],['g',T.g],['d',T.d]]){lo+=K[h].lo*w;hi+=K[h].hi*w;}if(!TODS.on){lo=K.n.lo;hi=K.n.hi;}
    {INK.v+=((S.indoor&&!S.vibeOut?1:0)-INK.v)*0.12;const k=INK.v*Math.min(1,T.d+0.6*T.g+0.3*T.b);/* (2026-12-05, the owner: in the flat by day "make the dark areas still dark (blue in nuit claire)": the shade the night's navy-blue, the light read against a room's (the window's sun and the lamps light it orange), not the open street's) */
      if(k>0.001&&TODS.on){const td=Math.min(1,T.d+0.5*T.g);/* (2026-12-05, the owner: "make the day time in the apartment brighter in the darker areas": by day the shade a softer blue and more of the room reaching the light, still under the windows' sun) */u.cDark.value.lerp(_tv.set(0.05+0.09*td,0.1+0.1*td,0.29+0.14*td),k*0.9);lo+=(APTL.nLo-0.05*td-lo)*k;hi+=(APTL.nHi-APTL.nDay*td-hi)*k;}}
    u.dmix.value=K.mix;u.figA.value=1;u.lk.value.set(dw,lo,hi,K.soft);u.lk2.value.set(TODS.on?Math.min(1,T.n+0.7*T.b):1,1,0,TODS.on?Math.min(1,T.d*1.25+0.25*T.g):0);/* (w: the day's print in more inks; at the golden hour mostly the two-tone 18:45) */u.cMid.value.set(...K.n.mid);u.cWarm.value.set(...K.n.warm);/* (the night's tri-tone: the night and most of the blue hour, never the golden hour nor the day) */
    F.uMode.value.set(1,0.3,1,0);/* (z: the sets' people too, the festival crowd and the events', in the mask: chars2d.js F2_MASK) */F.uInk.value.setRGB(0.01,0.01,0.012);F.uRim.value.w=0;u.lk2.value.z=1;}/* (the figures white and flat with a black line at every hour, as Miko: the mask paints her the same; lk2.z keeps them out of the hour's grade) *//* (by day the figures white and flat with a black line, as Miko: the mask paints her the same) */
  else if(L==='sun'){u.lk.value.set(dw,VP.sun._mo||0,0,0);}
  else if(L==='dog'){u.lk.value.set(dw,0,0,0);}
  else if(L==='atl'){u.lk.value.set(dw,TODS.on?Math.min(1,T.g*1.1):0,TODS.on?Math.min(1,T.n+0.6*T.b):1,0);}/* (ATELIER: its day, golden hour and night shares, for the shade's ink by the hour) *//* (NO GLASSES, round 5: its day share, for the air the far town fades into) */
  else if(L==='cut'){u.lk.value.set(TODS.on?dw:1,0,0,0);}/* (CUT-OUTS, round 4: its day share, the ground's sheet and the lit paper by it) */
  else if(L==='lw'){u.lk.value.set(dw,TODS.on?Math.min(1,T.g*1.1):0,0,0);if(dw>0.5){F.uMode.value.set(0,0.995,0,0);/* (0.995: a memory without holes, chars2d.js) */F.uInk.value.setRGB(0.02,0.02,0.025);}else{F.uMode.value.set(1,0.3,1,0);F.uInk.value.setRGB(0.01,0.01,0.012);F.uRim.value.w=0;}/* (speckle tuning: by night the figures flat, unlit, their shade one cool tone; the compositor cools them and lines them, from the figure mask) */
    VIBE.mask=dw<0.99?1:0;u.lk.value.z=dw<0.99?1:0;}
  else if(L==='ten'){const m=!S.fly&&!S.vibeOut&&window.__miko&&window.__miko.A,d=m&&m.dog&&m.dog.pos;tenTod(T,u,F,S,STYLES[TODS.ix],ALT[TODS.ix]||0,d?d.x:LP.fx||0,d?d.z:LP.fz||0,TODS.on,d&&!S.indoor?d.y:APTWIN.aptWL.value.w);}/* (looks10.js; Miko herself, LP's point lies a third of the way to the camera) */
  else if(L==='minuit'){u.lk.value.set(dw,0,0,0);F.uMode.value.set(1,0.25,1,1);F.uRim.value.set(-1.2,-1.2,-1.1,1.4);}}/* (2026-12-26, the owner: people white "in nuit claire and all other filters related to this style": white in Minuit at every hour, by night too, with their pen lines) *//* (2026-12-13, the owner: "make the people white in the filters that they are normally white": z 0.5, the sets' people (the festival crowd, the events', the squares') in the figure mask too, white by day and black by night like everyone; Nuit claire's face ink and memory green (z 1) stay its own) */
/* the lamps' switch: a street lamp comes on at its own moment of the dusk (L.th, from where it stands), a shop's light and a sign's stay on low by day */
export const LAMP={k:1};
const lampOf=L=>{if(L.apt||LAMP.k>=0.999)return 1;if(L.th===undefined){const h=Math.sin(L.x*12.9898+L.z*78.233)*43758.5453;L.th=(h-Math.floor(h))*0.35;}
  const on=Math.min(1,Math.max(0,(LAMP.k-L.th)/0.12));return L.p===2?on:L.sign?0.1+0.9*on:L.p===0?0.03+0.97*on:0.08+0.92*on;};/* (2026-12-22: a shop's lamps and lanterns barely show on a wall in daylight) */
export const LIGHTS=[];const LG=48,lgrid=new Map();
/* the flat at night (2026-11-29): each lamp hard and bright where it lands (a steeper falloff, a shorter reach, more light), the room between
   them dark and warm (the sky's share and the fills low), so the flat reads as pools of lamplight, not one even colour. A light marked L.fill
   is a soft room fill (kept low, its gentle falloff: Miko and the way through stay readable); L.k, L.dk: a lamp's own strength and falloff. Applied as
   the lights are used, so it can be tuned live */
export const APTL={lamp:1.3,fill:0.25,dk:2.2,rng:0.8,hemi:0.08,amb:0.27,lpw:24,nLo:0.16,nHi:1.3,nDay:0.28,dayH:0.07,dayA:0.08,dayS:0.015};/* (dayH/A/S: what the day adds indoors; it was 0.22, 0.25, 0.1, the sun as if the roof were off: 2026-12-05 the owner, "only shine sun through the windows and the balcony door": flatlights.js lays the sun's patches and the windows' daylight) */
const lI=L=>L.apt?L.i*(L.k??(L.fill?APTL.fill:APTL.lamp)):L.i*lampOf(L),lR=L=>L.apt&&!L.fill?L.r*APTL.rng:L.r,lK0=L=>L.dk||(L.apt&&!L.fill?APTL.dk:1.4),lK=L=>{const k=lK0(L);return SUNM.ff.value>0.5&&!L.apt&&k<1.9&&k>0?-k:k;};/* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") a lamp as a point lights a wall a metre away far past white. Its fall-off is marked with a minus, and the shaders (lights_pars_begin above, the light map's lpMat) then measure from a soft globe: two thirds of the light on a wall 1 m off, the street 4 m below as before (4 in 100 less). The bulbs, which only glow, keep all of theirs */
/* L.p, the light's rank in the pool: 2 street lamps, 1 most lights, 0 decorative (the caller sets it on the returned light) */
export function addLight(x,y,z,color,intensity,range,flick=-1){y+=ofs(x,z);const L={x,y,z,color:new THREE.Color(color),i:intensity,r:range,f:flick,d:0,p:1,s:0};LIGHTS.push(L);const k=Math.floor(x/LG)*65536+Math.floor(z/LG);let a=lgrid.get(k);if(!a){a=[];lgrid.set(k,a);}a.push(L);return L;}
/* the nearest few lamps are real point lights (their hot spot on the wall right by them, Miko lit as she passes); every other lamp is in the
   light map (LP). Each live point light costs every lit pixel: 16 were ~2.3 ms of a 1080p frame. S.poolN: how many (16 made, the rest off) */
const POOL_MAX=16,pool=[];let POOL_N=6;for(let i=0;i<POOL_MAX;i++){const l=new THREE.PointLight(0xffffff,0,8,1.4);l.visible=i<POOL_N;scene.add(l);pool.push(l);}
export function setPoolN(n){POOL_N=Math.max(0,Math.min(POOL_MAX,n));pool.forEach((l,i)=>{l.visible=i<POOL_N;if(!l.visible)l.intensity=0;});}
export const extraLight=new THREE.PointLight(0xcfe4ff,0,30,1.5);scene.add(extraLight);
const cand=[],poolL=[];
export function updateLightPool(fx,fz){LP.fx=fx;LP.fz=fz;
  {const k=S.indoor&&!(S.vibeOut>1||(S.vibeOut&&(S.dayK||0)>0.3))?1:0,dk=k?(S.dayK||0):0;indoorK=k;/* (S.vibeOut: the balcony film's camera out over the town (homevibe.js): far off (2) the town lit as the town; by the building (1) too by day, but by night the flat's own warm low light, its lamps glowing out of the balcony) */hemi.intensity=HEMI0*(k?APTL.hemi+APTL.dayH*dk:1);amb.intensity=AMB0*(k?APTL.amb+APTL.dayA*dk:1);amb.color.set(k?0x2c1e1e:AMBC);if(k&&dk>0)amb.color.lerp(_c.set(0x8a8c90),dk*0.6);if(!k&&AMBT.k>0.001){const a=amb.color,l=a.r*0.2126+a.g*0.7152+a.b*0.0722,t=AMBT.c,lt=t.r*0.2126+t.g*0.7152+t.b*0.0722;if(lt>1e-4)a.lerp(_c.copy(t).multiplyScalar(l/lt),AMBT.k);}/* (Step 2: the ambient light turned toward the sky's colour at the rim, its brightness kept: reallight.js) */moonL.intensity=MOON0*(k?0.03+APTL.dayS*dk:1);}/* (every frame now: the hour moves them; indoors by day the windows' light comes in) */
  cand.length=0;const gx=Math.floor(fx/LG),gz=Math.floor(fz/LG);
  for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const a=lgrid.get(i*65536+j);if(a)for(const L of a){if(L.apt&&(!S.indoor||!indoorK))continue;/* the flat's lamps light only the flat (the street's still spill in at the windows) (and not when the balcony film lights it as the town: it's daylight out there, homevibe.js) */const dx=L.x-fx,dz=L.z-fz;L.d=dx*dx+dz*dz;cand.push(L);}}
  /* ranked by what they give the view, not by distance alone: a street lamp beats a shop glow or a string of bulbs at the same distance */
  for(const L of cand)L.s=(L.p+1)*lI(L)/(L.d+(S.indoor&&!S.vibeOut?4:64));/* (in the flat, the lamps of the room she's in) */cand.sort((a,b)=>b.s-a.s);
  const sc=cand[POOL_N]?cand[POOL_N].s:0;for(const L of poolL)L.pw=0;poolL.length=0;
  for(let i=0;i<POOL_N;i++){const L=cand[i],pl=pool[i];if(!L){pl.intensity=0;continue;}const fade=sc>0?clamp((L.s-sc)/(sc*0.35),0,1):1;/* the last ranks fade as they near the cut, so none pops */L.pw=fade;poolL.push(L);/* (what the point light gives, the map leaves out) */
    pl.position.set(L.x,L.y,L.z);pl.color.copy(L.color);pl.distance=lR(L);pl.decay=lK(L);pl.intensity=(VIBE.blackout||VIBE.echo)?0:lI(L)*fade*(L.f>=0?flickArr[L.f]:1);}/* (FLASHLIGHT and ECHO: every lamp in town is out) */
  const n=cand[0];if(n)uRim.value.copy(n.color).multiplyScalar(0.35*clamp(1.4-Math.sqrt(n.d)/10,0.3,1)).add(_c.setRGB(0.08,0.1,0.18));
  return cand[0];
}

// ---------------------------------------------------------------- the light map: every lamp within 128 m, drawn from above into two small maps
/* each lamp a quad its range wide, added up: map 1 the irradiance it gives the ground (a point light's own falloff: 1/d^1.4 with three's soft
   window at its range, times the cosine), map 2 what it gives a wall at its own height on each of four sides. The lit materials read them (LP_GLSL, bound on
   texture units 14 and 15 and set in each program by syncCurve). Rebuilt every frame from the lamp grid (a few hundred quads into 512²: ~0.1 ms) */
const LPS=512,LPW=256,LPN=4096;
export const LP={on:1,bounce:0.06,cx:0,cz:0,ver:0,n:0,k:new THREE.Vector4(),box:new THREE.Vector4(),g:new THREE.Vector4(),c:new THREE.Vector4()};
/* (2026-12-21, the owner: "global illumination inside the aparmtnet to bounce the life out / an area light / penumbra on the shadows please to
   soften them"): flatgi.js's hand in the map. ready: built for the flat's box (cx, cz, w); occ: what stands where (top, bottom); atl: each lamp's
   shadow, worked out once (L._fgT: its tile); pre / post: the map's other three quarters, drawn before and after the lamps; g, c: uLPG, uLPC */
export const LPX={ready:false,gi:false,cx:0,cz:0,w:0,occ:null,atl:null,pre:null,post:null,g:new THREE.Vector4(),c:new THREE.Vector4(),lR};
const lpOpt={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false};
const lpRT1=new THREE.WebGLRenderTarget(LPS*2,LPS*2,lpOpt),lpRT2=new THREE.WebGLRenderTarget(LPS,LPS,lpOpt);LP.rt=[lpRT1,lpRT2];LP.S=LPS;/* (map 1: four quarters, LP_GLSL; outdoors only its first) */
const lpGeo=new THREE.InstancedBufferGeometry();lpGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));lpGeo.setIndex([0,1,2,0,2,3]);
const lpA=new Float32Array(LPN*4),lpC=new Float32Array(LPN*4),lpH=new Float32Array(LPN*2),lpT=new Float32Array(LPN*4),lpW=new Float32Array(LPN*4);/* x, z, range, height (world) | r,g,b ×intensity, flicker | height over the ground | its shadow's tile (u, v, size, reach) | its share in the point lights, a window's half width, half height, the way it faces */
const lpAA=new THREE.InstancedBufferAttribute(lpA,4).setUsage(THREE.DynamicDrawUsage),lpCA=new THREE.InstancedBufferAttribute(lpC,4).setUsage(THREE.DynamicDrawUsage),lpHA=new THREE.InstancedBufferAttribute(lpH,2).setUsage(THREE.DynamicDrawUsage),lpTA=new THREE.InstancedBufferAttribute(lpT,4).setUsage(THREE.DynamicDrawUsage),lpWA=new THREE.InstancedBufferAttribute(lpW,4).setUsage(THREE.DynamicDrawUsage);
lpGeo.setAttribute('lA',lpAA);lpGeo.setAttribute('lC',lpCA);lpGeo.setAttribute('lH',lpHA);lpGeo.setAttribute('lT',lpTA);lpGeo.setAttribute('lW',lpWA);lpGeo.instanceCount=0;
/* pass 0: what faces up (in the flat at the top of whatever stands there: occ), 1: the walls at the lamp's height, 2: the floor under things. In the flat
   (fg.x) each lamp's light is cut by its shadow (atl: r on top of things, g on the floor, b at its own height) and every lamp is in passes 0 and 2
   whole (the point lights then leave what faces up to the map); a window (lW.y) is a rectangle: its light the form factor of its pane */
const lpMat=new THREE.ShaderMaterial({uniforms:{box:{value:new THREE.Vector4()},flick:{value:flickArr},pass:{value:0},fg:{value:new THREE.Vector4()},occ:{value:null},atl:{value:null}},depthTest:false,depthWrite:false,transparent:true,
  blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,
  vertexShader:`attribute vec4 lA;attribute vec4 lC;attribute vec2 lH;attribute vec4 lT;attribute vec4 lW;uniform vec4 box;uniform float flick[16];varying vec2 vRel,vP;varying vec4 vC,vT,vW;varying vec2 vRH;varying float vY,vK;
  void main(){vec2 w=lA.xy+position.xy*lA.z;vRel=position.xy*lA.z;vP=w;float f=lC.w<0.0?1.0:flick[int(lC.w)];vC=vec4(lC.rgb*f,1.0);vRH=vec2(lA.z,max(lH.x,0.3));vY=lA.w;vK=lH.y;vT=lT;vW=lW;gl_Position=vec4((w-box.xy)*box.z*2.0,0.0,1.0);}`,
  fragmentShader:`uniform float pass;uniform vec4 box,fg;uniform sampler2D occ,atl;varying vec2 vRel,vP;varying vec4 vC,vT,vW;varying vec2 vRH;varying float vY,vK;
  float lum(vec3 c){return dot(c,vec3(0.3,0.5,0.2));}
  vec3 ffe(vec3 a,vec3 b){float d=clamp(dot(a,b),-0.9999,0.9999);vec3 c=cross(a,b);float l=length(c);return l>1e-6?acos(d)*c/l:vec3(0.0);}
  vec3 ffv(vec3 p,vec3 c,vec3 t,float hw,float hh){vec3 u=vec3(0.0,hh,0.0),a=t*hw;vec3 v0=normalize(c-a-u-p),v1=normalize(c+a-u-p),v2=normalize(c+a+u-p),v3=normalize(c-a+u-p);
    vec3 F=(ffe(v0,v1)+ffe(v1,v2)+ffe(v2,v3)+ffe(v3,v0))*0.15915494;return dot(F,c-p)<0.0?-F:F;}
  void main(){bool gi=fg.x>0.5,wall=pass>0.5&&pass<1.5;float pw=vW.x,wgt=(wall&&vW.y<=0.0)||!gi?1.0-pw:1.0;if(wgt<0.004)discard;/* (2026-12-21, the owner: "an area light") a window's whole light is the map's indoors: its point light is left out of the pool */
    float vv=1.0;if(vT.z>0.0){vec2 r=vRel/vT.w;if(abs(r.x)<1.0&&abs(r.y)<1.0){vec4 s=texture2D(atl,vT.xy+(r*0.5+0.5)*vT.z);vv=pass<0.5?s.r:wall?s.b:s.g;}}
    if(vv<0.002)discard;vec3 C=vC.rgb*wgt*vv;float rt=0.0;if(gi&&!wall){vec4 oc=texture2D(occ,(vP-box.xy)*box.z+0.5);float tp=pass<0.5?oc.r:oc.b;rt=tp>0.05?tp:0.0;}/* (pass 2: under what hangs over, at the top of what's under it) */
    if(vW.y>0.0){vec3 n=vec3(sin(vW.w),0.0,cos(vW.w));if(dot(vRel,n.xz)<0.02)discard;float x=length(vRel)/vRH.x,win=clamp(1.0-x*x*x*x,0.0,1.0);win*=win;
      vec3 c=vec3(vP.x-vRel.x,vRH.y,vP.y-vRel.y),p=vec3(vP.x,wall?vRH.y:rt+0.01,vP.y);vec3 F=ffv(p,c,vec3(n.z,0.0,-n.x),vW.y,vW.z)*win;
      if(wall){float l=lum(C);gl_FragColor=vec4(max(F.x,0.0),max(-F.x,0.0),max(F.z,0.0),max(-F.z,0.0))*l;}else{vec3 g=C*max(F.y,0.0);float l=lum(g);if(l<1e-6)discard;gl_FragColor=vec4(g,pass>1.5?0.0:l*vY);}return;}
    if(!wall){float h=vRH.y-rt;if(h<0.02)discard;float D=sqrt(dot(vRel,vRel)+h*h),x=D/vRH.x,win=clamp(1.0-x*x*x*x,0.0,1.0);win*=win;vec3 e=C*win/(gi?pow(max(D,vK>1.9?0.6:0.3),abs(vK)):max(pow(vK<0.0?sqrt(D*D+0.9):D,abs(vK)),0.01));
      vec3 g=e*h/D;float l=lum(g);if(l<1e-6)discard;gl_FragColor=vec4(g,pass>1.5?0.0:l*vY);}
    else{float d=max(length(vRel),vK>1.9?0.75:0.5),x2=d/vRH.x,w2=clamp(1.0-x2*x2*x2*x2,0.0,1.0);float l=lum(C)*w2*w2/pow(vK<0.0?sqrt(d*d+0.9):d,abs(vK));if(l<1e-6)discard;vec2 q=-vRel/d;
      gl_FragColor=vec4(max(q.x,0.0),max(-q.x,0.0),max(q.y,0.0),max(-q.y,0.0))*l;}}`});
const lpMesh=new THREE.Mesh(lpGeo,lpMat);lpMesh.frustumCulled=false;const lpScene=new THREE.Scene();lpScene.add(lpMesh);lpScene.matrixAutoUpdate=false;const lpCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
/* indoors the map covers the flat alone (APTL.lpw metres, ~5 cm a texel, not 50): a lamp's pool keeps its hard edge instead of a half-metre blur */
function lpBuild(fx,fz,gi){const ind=S.indoor&&!S.vibeOut&&APTU.aptOn.value>0,lw=ind?APTL.lpw:LPW,cx=ind?APTU.aptC.value.x:Math.round(fx/8)*8,cz=ind?APTU.aptC.value.z:Math.round(fz/8)*8,h=lw/2;if(cx!==LP.cx||cz!==LP.cz||lw!==LP.w){LP.cx=cx;LP.cz=cz;LP.w=lw;LP.ver++;}
  let n=0;const off=VIBE.blackout||VIBE.echo;if(!off){const g0=Math.floor((cx-h)/LG),g1=Math.floor((cx+h)/LG),k0=Math.floor((cz-h)/LG),k1=Math.floor((cz+h)/LG);
  for(let i=g0;i<=g1;i++)for(let j=k0;j<=k1;j++){const a=lgrid.get(i*65536+j);if(!a)continue;for(const L of a){if(n>=LPN)break;if(L.apt&&(!S.indoor||!indoorK))continue;const pw=L.pw||0;if((!gi&&pw>0.99)||!(lI(L)>0))continue;
    if(Math.abs(L.x-cx)>h+L.r||Math.abs(L.z-cz)>h+L.r)continue;if(L.gh===undefined)L.gh=Math.min(12,Math.max(0.3,L.y-(L.apt?APTU.aptC.value.y-1.4:TERR.fn?TERR.fn(L.x,L.z):0)));/* (over the flat's floor, or the street) */
    const o=n*4,T=gi?L._fgT:null,ar=gi?L.area:null;lpA[o]=ar?ar.x:L.x;lpA[o+1]=ar?ar.z:L.z;lpA[o+2]=ar?ar.r:lR(L);lpA[o+3]=ar?ar.y:L.y;const k=lI(L)*(ar?ar.k:1);lpC[o]=L.color.r*k;lpC[o+1]=L.color.g*k;lpC[o+2]=L.color.b*k;lpC[o+3]=L.f;lpH[n*2]=ar?ar.gh:L.gh;lpH[n*2+1]=lK(L);
    lpT[o]=T?T[0]:0;lpT[o+1]=T?T[1]:0;lpT[o+2]=T?T[2]:0;lpT[o+3]=T?T[3]:1;lpW[o]=pw;lpW[o+1]=ar?ar.hw:0;lpW[o+2]=ar?ar.hh:0;lpW[o+3]=ar?ar.a:0;n++;}}}
  LP.n=n;lpGeo.instanceCount=n;for(const at of [lpAA,lpCA,lpHA,lpTA,lpWA]){at.clearUpdateRanges();at.addUpdateRange(0,Math.max(1,n*at.itemSize));at.needsUpdate=true;}
  lpMat.uniforms.box.value.set(cx,cz,1/lw,0);LP.box.set(cx,cz,1/lw,1/LPS);}
const _lpCC=new THREE.Color();export const LPT={t:-1e9,v:-1,drew:true};
function lpRender(){const on=LP.on&&!S.legacyLP;const k1=on&&!(VIBE.blackout||VIBE.echo)?1:0,wet=Math.round(WET_U.value*20)/20;
  const ind=S.indoor&&!S.vibeOut&&APTU.aptOn.value>0,gi=!!(k1&&ind&&LPX.ready&&!S.noFlatGI&&LPX.w===APTL.lpw&&Math.abs(LPX.cx-APTU.aptC.value.x)<0.01&&Math.abs(LPX.cz-APTU.aptC.value.z)<0.01);LPX.gi=gi;
  if(LP.k.x!==k1||LP.k.y!==LP.bounce||LP.k.w!==wet){LP.k.set(k1,LP.bounce,0,wet);LP.ver++;}
  if(gi?!LP.g.equals(LPX.g)||!LP.c.equals(LPX.c):LP.g.y!==0){if(gi){LP.g.copy(LPX.g);LP.c.copy(LPX.c);}else LP.g.set(0,0,0,0);LP.ver++;}if(!k1)return;
  /* (2026-12-29, 60 fps on Rue Saint-Paul: 2 ms of the graphics' 14) outdoors only the flicker changes from one frame to the next: at 60 the map is laid every second frame, at 30 every one. rooms.js takes the frames between */
  {const tn=performance.now();LPT.drew=false;if(!gi&&!S.noTurns&&LPT.v===LP.ver&&tn-LPT.t<20&&Math.round(LP.fx/8)*8===LP.cx&&Math.round(LP.fz/8)*8===LP.cz)return;LPT.t=tn;LPT.drew=true;}
  lpBuild(LP.fx,LP.fz,gi);LPT.v=LP.ver;const prt=renderer.getRenderTarget(),cc=renderer.getClearColor(_lpCC),ca=renderer.getClearAlpha(),ac=renderer.autoClear;renderer.setClearColor(0x000000,0);renderer.autoClear=false;
  const u=lpMat.uniforms;u.fg.value.set(gi?1:0,APTU.aptC.value.y-1.4,0,0);u.occ.value=gi?LPX.occ:null;u.atl.value=gi?LPX.atl:null;
  lpRT1.viewport.set(0,0,LPS*2,LPS*2);renderer.setRenderTarget(lpRT1);if(gi&&LPX.pre)LPX.pre(renderer,lpRT1);else renderer.clear(true,false,false);
  u.pass.value=0;lpRT1.viewport.set(0,0,LPS,LPS);renderer.setRenderTarget(lpRT1);if(LP.n)renderer.render(lpScene,lpCam);
  if(gi){u.pass.value=2;lpRT1.viewport.set(0,LPS,LPS,LPS);renderer.setRenderTarget(lpRT1);if(LP.n)renderer.render(lpScene,lpCam);}
  lpRT1.viewport.set(0,0,LPS*2,LPS*2);u.pass.value=1;renderer.setRenderTarget(lpRT2);renderer.clear(true,false,false);if(LP.n)renderer.render(lpScene,lpCam);
  if(gi&&LPX.post)LPX.post(renderer,lpRT1);
  renderer.autoClear=ac;renderer.setClearColor(cc,ca);renderer.setRenderTarget(prt);}
function lpBind(){const gl=renderer.getContext(),st=renderer.state;if(!LP.k.x)return;const t1=renderer.properties.get(lpRT1.texture).__webglTexture,t2=renderer.properties.get(lpRT2.texture).__webglTexture;
  st.bindTexture(gl.TEXTURE_2D,t2,S.lpOld?gl.TEXTURE13:gl.TEXTURE15);st.bindTexture(gl.TEXTURE_2D,t1,gl.TEXTURE14);st.activeTexture(gl.TEXTURE0);}
/* (units 14 and 15: three hands out units from 0 per draw, and the street ground takes fourteen (0-13) of its own. Map 2 on 13 was overwritten
   by the ground's last texture at its first draw each frame, so whatever drew after it lit its walls from the ground's picture, and what
   that was changed with the draw order: S.lpOld puts it back on 13) */

// ---------------------------------------------------------------- point sprites
heartTex.flipY=false;/* (2026-11-30: point sprites read the picture with gl_PointCoord, top down: unflipped, the hearts stand the right way up) */
export function makePointsMat(tex,additive){
  return new THREE.ShaderMaterial({uniforms:{map:{value:tex},scale:pointScale,fogD,fogC:{value:FOG_COL}},
    vertexShader:`attribute float size;attribute vec4 pcol;varying vec4 vC;varying float vFog;uniform float scale,fogD;
    void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;float z=max(-mv.z,0.05);gl_PointSize=clamp(size*scale/z,0.0,480.0);vC=pcol;vC.a*=smoothstep(0.35,1.8,z);vFog=1.0-exp(-fogD*fogD*z*z);}`,
    fragmentShader:`uniform sampler2D map;uniform vec3 fogC;varying vec4 vC;varying float vFog;
    void main(){vec4 t=texture2D(map,gl_PointCoord);vec4 c=vC*t;${additive?'gl_FragColor=vec4(c.rgb*c.a*(1.0-vFog),1.0);':'if(c.a<0.02)discard;gl_FragColor=vec4(mix(c.rgb,fogC,vFog),c.a);'}}`,
    transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending});
}
export class PSys{
  constructor(max,tex,additive,order=0){this.max=max;this.n=0;const g=new THREE.BufferGeometry();
    this.pos=new Float32Array(max*3);this.size=new Float32Array(max);this.col=new Float32Array(max*4);
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size',new THREE.BufferAttribute(this.size,1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('pcol',new THREE.BufferAttribute(this.col,4).setUsage(THREE.DynamicDrawUsage));
    this.geo=g;this.pts=new THREE.Points(g,makePointsMat(tex,additive));this.pts.frustumCulled=false;this.pts.renderOrder=order;scene.add(this.pts);}
  begin(){this.n=0;}
  push(x,y,z,s,r,g,b,a){if(this.n>=this.max)return;const i=this.n++;this.pos[i*3]=x;this.pos[i*3+1]=y;this.pos[i*3+2]=z;this.size[i]=s;this.col[i*4]=r;this.col[i*4+1]=g;this.col[i*4+2]=b;this.col[i*4+3]=a;}
  end(){this.geo.setDrawRange(0,this.n);const n=this.n,was=this._n|0;this._n=n;if(!n&&!was)return;/* only the part in use goes to the GPU (the whole buffer went every frame) */for(const k of ['position','size','pcol']){const at=this.geo.attributes[k];if(n&&at.addUpdateRange){at.clearUpdateRanges();at.addUpdateRange(0,n*at.itemSize);}at.needsUpdate=true;}}
}
// halos in a grid so only nearby ones are pushed
export const HALOS=[];const HG=64,hgrid=new Map();export const FAR_HALOS=[];
export function addHalo(x,y,z,size,color,a=0.3,flick=-1,blink=0,far=false,ph){y+=ofs(x,z);const c=new THREE.Color(color);const h={x,y,z,size,r:c.r,g:c.g,b:c.b,a,flick,blink,ph:ph!==undefined?ph:rand()*10};/* (ph given: no die thrown, the town's other dice stay where they were) */HALOS.push(h);
  if(far){FAR_HALOS.push(h);return h;}const k=Math.floor(x/HG)*65536+Math.floor(z/HG);let arr=hgrid.get(k);if(!arr){arr=[];hgrid.set(k,arr);}arr.push(h);return h;}
/* fx,fz (optional): the view's flat direction; cells outside the circle, or wholly behind the view, are skipped (a 1 km radius was ~2000 cells a frame) */
/* fr (optional): the view's side planes (a Frustum's planes 0-3): a cell whose box (its glows' height span, grown by their biggest size)
   lies wholly outside one is skipped whole (half the cells in view of the wedge test are beside the view) */
const hbox=new Map();function hcell(k,a){let b=hbox.get(k);if(!b||b.n!==a.length){let y0=1e9,y1=-1e9,s=0;for(const h of a){if(h.y<y0)y0=h.y;if(h.y>y1)y1=h.y;if(h.size>s)s=h.size;}b={n:a.length,y0,y1,s:2*s+1};hbox.set(k,b);}return b;}
export function forHalosNear(x,z,rad,fn,fx,fz,fr){const r=Math.ceil(rad/HG),gx=Math.floor(x/HG),gz=Math.floor(z/HG),R2=(rad+HG)**2,dir=fx!==undefined;
  for(let i=gx-r;i<=gx+r;i++){const cx=(i+0.5)*HG-x;for(let j=gz-r;j<=gz+r;j++){const cz=(j+0.5)*HG-z;if(cx*cx+cz*cz>R2)continue;if(dir&&cx*fx+cz*fz<-HG*1.5)continue;const k=i*65536+j,a=hgrid.get(k);if(!a)continue;
    if(fr){const b=hcell(k,a),x0=i*HG,x1=x0+HG,z0=j*HG,z1=z0+HG;let out=false;for(let q=0;q<4&&!out;q++){const n=fr[q].normal;if(n.x*(n.x>0?x1:x0)+n.y*(n.y>0?b.y1:b.y0)+n.z*(n.z>0?z1:z0)+fr[q].constant<-b.s)out=true;}if(out)continue;}
    for(const h of a)fn(h);}}for(const h of FAR_HALOS)fn(h);}

// ---------------------------------------------------------------- wet reflection streaks
export const STREAKS=[];
export function addStreak(x,z,w,len,color,k=0.5,flick=-1,y=0.02){if(y>-1)y+=ofs(x,z);const c=new THREE.Color(color).multiplyScalar(k);STREAKS.push({x,y,z,w,len,c,flick});}
export function buildStreaks(){
  const n=STREAKS.length,pos=new Float32Array(n*12),cor=new Float32Array(n*8),col=new Float32Array(n*12),sz=new Float32Array(n*8),fl=new Float32Array(n*4),idx=new Uint32Array(n*6);
  STREAKS.forEach((s,i)=>{const cs=[[-1,0],[1,0],[-1,1],[1,1]];cs.forEach((c,j)=>{const v=i*4+j;pos.set([s.x,s.y,s.z],v*3);cor.set(c,v*2);col.set([s.c.r,s.c.g,s.c.b],v*3);sz.set([s.w,s.len],v*2);fl[v]=s.flick;});const b=i*4;idx.set([b,b+2,b+1,b+1,b+2,b+3],i*6);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('corner',new THREE.BufferAttribute(cor,2));g.setAttribute('scol',new THREE.BufferAttribute(col,3));g.setAttribute('ssize',new THREE.BufferAttribute(sz,2));g.setAttribute('aFlick',new THREE.BufferAttribute(fl,1));g.setIndex(new THREE.BufferAttribute(idx,1));
  const m=new THREE.ShaderMaterial({uniforms:{uTime,flick:{value:flickArr},fogD},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:`attribute vec2 corner;attribute vec3 scol;attribute vec2 ssize;attribute float aFlick;uniform float flick[16];uniform float fogD;varying vec2 vC;varying vec3 vCol;varying float vFog;
    void main(){vec3 p=position;vec2 d=cameraPosition.xz-p.xz;float L=length(d);d=L>0.001?d/L:vec2(0.0,1.0);vec2 pr=vec2(-d.y,d.x);float len=min(ssize.y,L*0.92);
    p.xz+=d*(corner.y*len-0.1)+pr*corner.x*ssize.x*(1.0+corner.y*0.6);vC=corner;float f=aFlick<0.0?1.0:flick[int(aFlick)];vCol=scol*f;
    vec4 mv=viewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;float z=-mv.z;vFog=1.0-exp(-fogD*fogD*z*z);}`,
    fragmentShader:`uniform float uTime;varying vec2 vC;varying vec3 vCol;varying float vFog;
    void main(){float s=1.0-abs(vC.x);s*=s;float a=smoothstep(0.0,0.1,vC.y)*(1.0-vC.y);a*=a;float sh=0.7+0.3*sin(vC.y*40.0-uTime*2.4+vC.x*2.0);gl_FragColor=vec4(vCol*s*a*sh*(1.0-vFog)*2.2,1.0);}`});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh);
}
