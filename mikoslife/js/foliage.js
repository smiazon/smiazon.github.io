// Foliage shading (2026-12-21, the owner: "perfect the nature vibe"): one patch for every leafy Lambert material (the tree scans'
// leaf cards, the fractal trees' leaf cards and cores, the bushes', shrubs' and flowers' cards), no new textures, no new draws.
//   alpha: the leaf-shaped mask cut on a crisp edge one pixel wide, that pixel dithered (no blur, no square cards, no sorting: still
//          alpha-tested and depth-written); far off the mask is held up against the mips, so a thinned crown doesn't go threadbare
//   sss:   the sun through the leaves: a leaf on the sunward skin of its crown, seen against the sun, glows warm yellow-green, its
//          thickness varying across the blade; the crown's shaded side and its heart stay dark
//   gi:    each leaf lit as a part of its whole crown (the crown's own normal blended in), the sky filling its top, the lawn's green
//          bounce lighting its underside, its heart a little darker (less sky, less sun) so a crown reads as a volume, not a flat blob
//   warp:  every tree its own: a seeded lean, twist, lobed crown and height, per instance in the vertex shader (bark and leaves alike,
//          so the leaves stay on their branches); a crown narrowed for a facade only ever loses its lobes, never grows into the wall
//   wind:  the scans' crown sway (was realtrees.js windCrown), unchanged
// FOL.on (x alpha, y sss, z gi, w warp) turns each part off live (window.__mikoFol), for side by side tests; ?nofoliage: no patch at all.
// Low tier (quality.js Q.low): the alpha edge only.
import * as THREE from 'three';
import {Q} from './quality.js';

/* (three only, and quality.js: the wind's uniforms are handed in by realtrees.js, FOL.time / FOL.wind, so this file loads on its own too) */
export const FOL={on:{value:new THREE.Vector4(1,1,1,1)},off:/[?&]nofoliage/.test(location.search),time:{value:0},wind:{value:new THREE.Vector4(0.8,0.6,0.5,0)}};
try{window.__mikoFol=FOL;}catch(e){}
/* the lawn's albedo under the trees (linear), lit by the sun: what bounces up into a crown's underside */
const BOUNCE=new THREE.Color(0.11,0.17,0.05);

const VERT_PARS=`uniform vec4 uFolOn,uFolC,uFolR,uFolW;varying vec3 vFolCN;varying float vFolR;
#ifdef FOL_WIND
uniform float uTime;uniform vec4 uWind;
#endif
`;
/* uFolC: the crown's centre (object space), w: 1/the model's height; uFolR: the crown's radii, w: where the crown starts (0..1 of the height);
   uFolW: x,y the narrowness (instance width over height) below which a crown is held in, z the lobes' depth, w the lean */
const VERT_WARP=`
#ifdef FOL_WARP
#ifdef USE_INSTANCING
if(uFolOn.w>0.5){mat3 fM=mat3(instanceMatrix);vec3 fP=instanceMatrix[3].xyz;
  float fs=fract(sin(dot(floor(fP.xz*2.0)+0.5,vec2(12.9898,78.233)))*43758.5453),fs2=fract(fs*91.7+0.31),fs3=fract(fs*47.3+0.77),fs4=fract(fs*13.1+0.53);
  float fsx=length(fM[0]),fsy=length(fM[1]),fRoom=smoothstep(uFolW.x,uFolW.y,fsx/fsy);
  float fy=clamp(position.y*uFolC.w,0.0,1.2),fc=smoothstep(uFolR.w,min(uFolR.w+0.35,0.95),fy);
  vec3 fw=fM*vec3(transformed.x,0.0,transformed.z);float fa=atan(fw.z,fw.x+1e-6);/* (its heading in the world: the lush trees' second crown, turned, lobes with the first) */
  float fl=0.6*sin(2.0*fa+fs*6.2832)+0.4*sin(3.0*fa+fs2*6.2832),flob=1.0+uFolW.z*fc*mix(min(fl,0.0),fl,fRoom);
  float ftw=(fs3-0.5)*0.8*fc,fct=cos(ftw),fst=sin(ftw);
  transformed.xz=vec2(fct*transformed.x-fst*transformed.z,fst*transformed.x+fct*transformed.z)*flob;
  transformed.y*=1.0+(fs4-0.5)*0.14*fc;
  vec3 fld=transpose(fM)*vec3(cos(fs2*6.2832+1.3),0.0,sin(fs2*6.2832+1.3));fld/=vec3(dot(fM[0],fM[0]),dot(fM[1],fM[1]),dot(fM[2],fM[2]));
  transformed+=fld*uFolW.w*(0.35+0.65*fs4)*fsy/max(uFolC.w,1e-3)*fy*fy*fRoom;}
#endif
#endif
`;
const VERT_WIND=`
#ifdef FOL_WIND
{float wk=max(uWind.z-0.5,0.0)*2.0;if(wk>0.0){
  #ifdef USE_INSTANCING
  float ph=instanceMatrix[3].x*0.37+instanceMatrix[3].z*0.23;vec3 lw=normalize(transpose(mat3(instanceMatrix))*vec3(uWind.x,0.0,uWind.y));
  #else
  float ph=0.0;vec3 lw=vec3(uWind.x,0.0,uWind.y);
  #endif
  float y2=position.y*position.y,g=0.55+0.45*sin(uTime*0.9+ph)*sin(uTime*0.37+ph*1.7);transformed.xz+=lw.xz*wk*y2*0.03*g;transformed.xz+=vec2(sin(uTime*2.3+ph+position.x*9.0),cos(uTime*1.9+ph+position.z*9.0))*wk*position.y*0.004;}}
#endif
`;
/* the crown's own normal (the gradient of its ellipsoid) and how deep in it the vertex sits (0 the heart, 1 the skin) */
const VERT_CROWN=`
#ifdef FOL_LIGHT
{vec3 fq=(position-uFolC.xyz)/uFolR.xyz;vFolR=length(fq);vec3 fn=fq/uFolR.xyz;
  #ifdef USE_INSTANCING
  mat3 fIM=mat3(instanceMatrix);fn/=vec3(dot(fIM[0],fIM[0]),dot(fIM[1],fIM[1]),dot(fIM[2],fIM[2]));fn=fIM*fn;
  #endif
  vFolCN=normalMatrix*fn;}
#endif
`;
const FRAG_PARS=`uniform vec4 uFolOn,uFolK;uniform vec3 uFolBounce;varying vec3 vFolCN;varying float vFolR;
`;
/* the cut: the mask sharpened by its own screen gradient (a one-pixel edge however near or far), held up by the mip level far off,
   the edge pixel dithered by interleaved gradient noise (stable on screen) */
const FRAG_ALPHA=`
#ifdef USE_ALPHATEST
{float fa=diffuseColor.a;
  #ifdef USE_MAP
  if(uFolOn.x>0.5){vec2 fts=vec2(textureSize(map,0));vec2 fdx=dFdx(vMapUv*fts),fdy=dFdy(vMapUv*fts);float flod=max(0.0,0.5*log2(max(dot(fdx,fdx),dot(fdy,fdy))));fa*=1.0+flod*0.18;
    float fe=(fa-alphaTest)/max(fwidth(fa),1e-4)+0.5,fn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));if(fe<fn)discard;}
  else if(fa<alphaTest)discard;
  #else
  if(fa<alphaTest)discard;
  #endif
}
#endif
`;
const FRAG_NORMAL=`
vec3 folNf=normal;
#ifdef FOL_LIGHT
normal=normalize(mix(normal,normalize(vFolCN),uFolK.x*uFolOn.z));
#endif
`;
const FRAG_LIGHT=`
#ifdef FOL_LIGHT
{vec3 fN=geometryNormal,fV=geometryViewDir,fUp=normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz),fCN=normalize(vFolCN);
  float fOut=smoothstep(0.15,0.95,vFolR),fGi=uFolOn.z;
  reflectedLight.directDiffuse*=mix(1.0,mix(uFolK.y,1.0,fOut),fGi);/* the heart of a crown: shaded by its own leaves */
  reflectedLight.indirectDiffuse*=mix(1.0,mix(uFolK.y*1.2,1.0,fOut),fGi);
  #if NUM_HEMI_LIGHTS>0
  reflectedLight.indirectDiffuse+=BRDF_Lambert(material.diffuseColor)*hemisphereLights[0].skyColor*clamp(dot(fN,fUp),0.0,1.0)*fOut*0.18*fGi;/* sky on the crown's top */
  #endif
  #if NUM_DIR_LIGHTS>0
  vec3 fL=directionalLights[0].direction,fC=directionalLights[0].color;
  reflectedLight.indirectDiffuse+=BRDF_Lambert(material.diffuseColor)*uFolBounce*fC*max(dot(fL,fUp),0.0)*clamp(0.5-0.5*dot(fN,fUp),0.0,1.0)*(0.5+0.5*fOut)*fGi;/* the lawn's green bounce from below */
  float fBack=max(dot(-fV,fL),0.0),fExpo=smoothstep(-0.45,0.55,dot(fCN,fL))*mix(0.3,1.0,fOut);
  float fTh=1.0;
  #ifdef USE_MAP
  fTh=(0.82+0.36*fract(sin(dot(floor(vMapUv*5.0),vec2(12.9898,78.233)))*43758.5453))*(0.8+0.4*smoothstep(0.04,0.3,sampledDiffuseColor.g));
  #endif
  float fT=(0.4*max(-dot(folNf,fL),0.0)+0.85*pow(fBack,3.0)+0.25*fBack*fBack)*fExpo*fTh;
  reflectedLight.directDiffuse+=BRDF_Lambert(material.diffuseColor*vec3(1.2,1.3,0.62)+vec3(0.012,0.018,0.0))*fC*fT*uFolK.z*uFolOn.y;
  #endif
}
#endif
`;

/* the crown's centre and radii from a geometry (object space): its box, the centre a little low so the top reads as the top */
export function crownOf(geo,h=1){geo.computeBoundingBox();const b=geo.boundingBox,c=new THREE.Vector3(),r=new THREE.Vector3();b.getCenter(c);b.getSize(r).multiplyScalar(0.5);
  r.x=Math.max(r.x,0.05*h);r.z=Math.max(r.z,0.05*h);r.y=Math.max(r.y,0.05*h);c.y-=r.y*0.15;r.y*=1.1;return {c,r,start:Math.max(0,b.min.y/h)};}

/* m: a MeshLambertMaterial. o: {alpha, light, warp, wind (booleans), crown {c,r,start}, h (model height, object units), narrow [lo,hi],
   lobe, lean, k [crown-normal blend, heart shade, glow strength]} */
export function folPatch(m,o={}){if(FOL.off||!m||!m.isMeshLambertMaterial)return m;
  const low=Q.low,alpha=!!o.alpha,light=!!o.light&&!low,warp=!!o.warp&&!low,wind=!!o.wind;if(!alpha&&!light&&!warp&&!wind)return m;
  const cr=o.crown||{c:new THREE.Vector3(0,0.6,0),r:new THREE.Vector3(0.4,0.4,0.4),start:0.3},h=o.h||1,k=o.k||[0.55,0.55,1];
  const U={uFolOn:FOL.on,uFolC:{value:new THREE.Vector4(cr.c.x,cr.c.y,cr.c.z,1/h)},uFolR:{value:new THREE.Vector4(cr.r.x,cr.r.y,cr.r.z,o.start!==undefined?o.start:cr.start)},
    uFolW:{value:new THREE.Vector4((o.narrow||[0.45,0.9])[0],(o.narrow||[0.45,0.9])[1],o.lobe!==undefined?o.lobe:0.12,o.lean!==undefined?o.lean:0.035)},
    uFolK:{value:new THREE.Vector4(k[0],k[1],k[2],0)},uFolBounce:{value:BOUNCE}};
  m.userData.fol=U;
  const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev&&prev!==THREE.Material.prototype.onBeforeCompile)prev(sh,r);Object.assign(sh.uniforms,U);if(wind){sh.uniforms.uTime=FOL.time;sh.uniforms.uWind=FOL.wind;}
    let vs=sh.vertexShader,fs=sh.fragmentShader;const def=(warp?'#define FOL_WARP\n':'')+(wind?'#define FOL_WIND\n':'')+(light?'#define FOL_LIGHT\n':'');
    vs=def+VERT_PARS+vs.replace('#include <begin_vertex>','#include <begin_vertex>'+VERT_WARP+VERT_WIND+VERT_CROWN);
    fs=def+FRAG_PARS+fs;if(alpha)fs=fs.replace('#include <alphatest_fragment>',FRAG_ALPHA);
    if(light)fs=fs.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>'+FRAG_NORMAL).replace('#include <lights_fragment_end>','#include <lights_fragment_end>'+FRAG_LIGHT);
    sh.vertexShader=vs;sh.fragmentShader=fs;};
  const key='fol'+(alpha?'a':'')+(light?'l':'')+(warp?'w':'')+(wind?'i':''),pk=m.customProgramCacheKey;m.customProgramCacheKey=()=>key+'|'+(pk&&pk!==THREE.Material.prototype.customProgramCacheKey?pk.call(m):'');
  m.needsUpdate=true;return m;}
