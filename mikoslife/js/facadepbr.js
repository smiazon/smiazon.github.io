// ============================================================================
//  MIKO - the town's own walls and shop fronts, real up close (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal
//  maps, trim sheets, tiling broken up with decals and grime").
//  Two of the town's materials are patched from here, after their makers' own hooks (each hook calls the one before it, as core.js's and
//  world.js's do), so neither core.js nor world.js is touched:
//   1. FACM, core.js's one texture-array material for every facade shell. The tile repeats every 16 m and every five storeys, and it was
//      flat. Now each building, each face and each storey of each tile copy carries its own tone and a touch of hue; a slow stain wanders
//      over the walls in metres, not tiles; the street wears the foot of every wall (the plinth course darker, damp rising a ragged metre,
//      a pale salt line from the winters); rain runs down in thin streaks, heaviest under each window's sill (the pane numbers core.js
//      keeps in the emissive map's alpha say where a window is above). Within ~30 m the stone and brick stand out of the wall: a height read
//      from the tile's own tone (the mortar and the joints are its dark lines), four texels round the point blended so the joints are soft
//      grooves, not steps; and a faint sheen whose roughness follows the same tone (dressed stone smoother, joints dull, a polished plinth).
//      No sampler is added (the extra reads are of facA and facE, already there): the ground's program sits at 16 and FACM must never
//      fail to link. If it ever does, it is put back as it was at once (see check()).
//   2. world.js's props material (the batch the storefront kit, shopkit.js, builds every front into). shopkit.js tags each part with what it
//      is made of (a tiny code in the batch's sway attribute); here that becomes painted joinery with an enamel's gloss, brass and bronze,
//      black-painted cast iron, steel and anodised aluminium, glass, stone, polished marble and tile, copper and slate. The sun and the lamps
//      give each its highlight (a GGX lobe on top of the Lambert light, shadowed as the light is), and the sky gives each its reflection from
//      the environment map (pbr.js: core.js's ENV, or our own sky coloured by the hour). The wood that woodgrain.js flags gets the same:
//      painted pieces the enamel, bare ones a dull sheen. One sampler added there (the environment), none elsewhere.
//   3. (2026-12-23, Step 2 realism, finish) the shop windows' display glass, world.js's rooms behind the glass (INTM and its pages): the real
//      sky in the part of each pane that sees sky, by fresnel, stronger by day, faint at night (glassHook, S.noPBR). One sampler.
//  Human vision only (every other look keeps the plain Lambert: a uniform, so switching never recompiles). Switches: S.noFacadePBR (walls),
//  S.noPBR (the kit), S.noReal (all of Step 2). Low tier and Graphics: Light: off.
// ============================================================================
import * as C from './core.js';
import {PBR,U56,humanVision,realOK,envNow,fallbackEnv,envMode,tick56} from './pbr.js';
import {Q} from './quality.js';
const {THREE,scene,renderer,S,FACM,SKY_REFL}=C;

export const FP={U:{facPBR:{value:0}},K:{kitOn:{value:0},kitEnv:{value:null},kitEnvK:{value:1},pbrSkyH:SKY_REFL.h,pbrSkyZ:SKY_REFL.z},
  bad:false,kitBad:false,skinBad:false,facOK:null,kitOK:null,skinOK:null,kitMat:null,kitTries:0,skins:[],skinTries:0,envH:0,log:[],
  G:{glOn:{value:0}},glass:[],glBad:false,glOK:null};/* (G, glass, glBad, glOK: the shop windows' glass, part 3. 2026-12-23, Step 2 realism) */
FP.K.kitEnvMode=envMode(FP.K.kitEnv);/* (2026-12-24: the reading goes with the sky itself, pbr.js) */

// ---------------------------------------------------------------- shared GLSL
const NOISE=`
float fpH(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float fpN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(fpH(i),fpH(i+vec3(1.,0.,0.)),f.x),mix(fpH(i+vec3(0.,1.,0.)),fpH(i+vec3(1.,1.,0.)),f.x),f.y),
             mix(mix(fpH(i+vec3(0.,0.,1.)),fpH(i+vec3(1.,0.,1.)),f.x),mix(fpH(i+vec3(0.,1.,1.)),fpH(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float fpL(vec3 c){return dot(c,vec3(0.3,0.59,0.11));}
`;
/* (2026-12-23, Step 2 realism, second pass, the owner: "keep the upgraded progress but make it even better") THE STONE'S OWN GRAIN, close up: the
   skins' pictures hold 4 mm a texel and the mouldings none at all, so at 2 m a wall was a blurred photo framed in plastic. Three sizes of
   relief worked out from the place itself (nothing to load), each let go before it is finer than the screen: value and slope together (Quilez's
   gradient noise), so the light turns on it. kd: 0 rock-faced, 1 tooled ashlar (upright chisel lines), 2 field stone, 3 brick, 4 a dressed
   moulding. Returns the tone in x, the slope in yzw */
const GRAIN=`
vec4 fpND(vec3 x){vec3 i=floor(x),f=fract(x),u=f*f*(3.0-2.0*f),d=6.0*f*(1.0-f);
  float a=fpH(i),b=fpH(i+vec3(1.,0.,0.)),c=fpH(i+vec3(0.,1.,0.)),e=fpH(i+vec3(1.,1.,0.)),g=fpH(i+vec3(0.,0.,1.)),h=fpH(i+vec3(1.,0.,1.)),j=fpH(i+vec3(0.,1.,1.)),l=fpH(i+vec3(1.,1.,1.));
  float k1=b-a,k2=c-a,k3=g-a,k4=a-b-c+e,k5=a-c-g+j,k6=a-b-g+h,k7=-a+b+c-e+g-h-j+l;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z-0.5,d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
vec4 fpGrain(vec3 P,float px,float kd){vec4 r=vec4(0.0);
  vec3 f1=vec3(15.0),f2=vec3(60.0),f3=vec3(210.0);vec3 A=vec3(0.06,0.13,0.14),B=vec3(0.045,0.1,0.1);/* (hand-sized bumps belong to rock faces and rubble: on sawn stone and concrete they looked like hammered tin) */
  if(kd<0.5){f1=vec3(9.0,12.0,9.0);f2=vec3(38.0);B=vec3(0.2,0.24,0.14);A=vec3(0.14,0.2,0.16);}
  else if(kd<1.5){f1=vec3(6.0);f2=vec3(95.0,8.0,95.0);A=vec3(0.05,0.17,0.13);B=vec3(0.016,0.2,0.1);}
  else if(kd<2.5){f1=vec3(13.0,17.0,13.0);f2=vec3(52.0);B=vec3(0.26,0.26,0.14);A=vec3(0.14,0.2,0.16);}
  else if(kd<3.5){f1=vec3(9.0,26.0,9.0);f2=vec3(70.0,110.0,70.0);A=vec3(0.12,0.2,0.18);B=vec3(0.12,0.2,0.14);}
  vec4 n;float w=1.0-smoothstep(0.25,0.7,px*max(f1.x,f1.y));if(w>0.0){n=fpND(P*f1);r+=vec4(n.x*A.x*2.0,n.yzw*B.x)*w;}
  w=1.0-smoothstep(0.25,0.7,px*max(f2.x,f2.y));if(w>0.0){n=fpND(P*f2+7.3);r+=vec4(n.x*A.y*1.6,n.yzw*B.y)*w;r.x-=0.22*w*smoothstep(0.2,0.42,n.x)*step(kd,2.5);}/* (its pits) */
  w=1.0-smoothstep(0.25,0.7,px*f3.x);if(w>0.0){n=fpND(P*f3+1.9);r+=vec4(n.x*A.z*1.6,n.yzw*B.z)*w;}
  return r;}
`;
/* the Lambert's own direct light, then a GGX highlight on top (kept apart in directSpecular, which a Lambert never adds up: added at the end).
   Built from three's own RE_Direct_Lambert signature, so a change in three's chunk can't break it: if the shape is not as expected, nothing */
function directWrap(fs,name,sk,r,f0){const ch=THREE.ShaderChunk.lights_lambert_pars_fragment||'';const m=/void\s+RE_Direct_Lambert\s*\(([^)]*)\)/.exec(ch);if(!m)return null;
  const params=m[1],args=params.split(',').map(p=>p.trim().split(/\s+/).pop());if(!['directLight','geometryNormal','geometryViewDir','reflectedLight'].every(a=>args.includes(a)))return null;
  if(fs.indexOf('#include <lights_lambert_pars_fragment>')<0)return null;
  const fn=`
void ${name}(${params}){RE_Direct_Lambert(${args.join(',')});
  if(${sk}>0.0&&dot(directLight.color,vec3(1.0))>1e-4){vec3 sL=directLight.direction;float sNL=clamp(dot(geometryNormal,sL),0.0,1.0);if(sNL>0.0){vec3 sH=normalize(sL+geometryViewDir);
    float sNH=clamp(dot(geometryNormal,sH),0.0,1.0),sVH=clamp(dot(geometryViewDir,sH),0.0,1.0),sNV=clamp(dot(geometryNormal,geometryViewDir),1e-3,1.0);
    float sa=max(${r}*${r},0.003),sa2=sa*sa,sd=sNH*sNH*(sa2-1.0)+1.0,sD=sa2/(3.14159265*sd*sd),sk2=sa*0.5,sV=0.25/((sNL*(1.0-sk2)+sk2)*(sNV*(1.0-sk2)+sk2));
    vec3 sF=${f0}+(1.0-${f0})*pow(1.0-sVH,5.0);reflectedLight.directSpecular+=directLight.color*sNL*sD*sV*sF*${sk};}}}
#undef RE_Direct
#define RE_Direct ${name}
`;
  return fs.replace('#include <lights_lambert_pars_fragment>','#include <lights_lambert_pars_fragment>\n'+fn);}

// ---------------------------------------------------------------- 1. the facades
const FAC_F_PRE=`uniform float facPBR;
${NOISE}
float fpD=1e4,fpPane=0.0,fpLay=0.0,fpR=1.0,fpSK=0.0,fpHy=0.0,fpWall=0.0;vec2 fpUV=vec2(0.0);vec3 fpF0=vec3(0.04);
`;
/* after the vertex colour: the tone of this building, face, storey and tile copy; stains in metres; the street's wear; the streaks */
const FAC_F_COLOR=`#include <color_fragment>
fpD=length(vViewPosition);fpUV=vMapUv;fpLay=floor(vLay+0.5);
if(facPBR>0.5){
  #ifdef FLAT_SHADED
  vec3 fpN0=normalize(cross(dFdx(vFW),dFdy(vFW)));
  #else
  vec3 fpN0=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
  #endif
  fpWall=1.0-step(0.5,abs(fpN0.y));/* (the roof caps share the material: none of the street's wear up there) */
  vec3 fpBc=floor(vColor*48.0+0.5);float fpB=fpH(fpBc*0.731+vec3(vFK*0.0137,fpLay*1.7,3.1));
  float fpSt=fpH(vec3(fpB*97.0+floor(fpUV.y*5.0),floor(fpUV.x)*1.31+0.5,fpLay+5.0));
  float fpG1=fpN(vFW*vec3(0.17,0.26,0.17)+fpB*31.0),fpG2=fpN(vFW*vec3(0.8,1.25,0.8)+7.7),fpFar=1.0-smoothstep(60.0,150.0,fpD);
  float fpV=1.0+(fpB-0.5)*0.2+(fpSt-0.5)*0.1*fpWall+(fpG1-0.5)*0.26+(fpG2-0.5)*0.12*fpFar;
  vec3 fpHue=mix(vec3(1.02,1.0,0.97),vec3(0.98,0.997,1.025),fpH(vec3(fpB*13.0,1.0,2.0)));/* (a touch warmer or cooler: more and a brown stone went grey) */
  fpHy=fpUV.y*16.0;/* (metres over this face's own street: a tile is ~16 m, storeys counted from the street, world.js) */
  float fpDamp=fpWall*(1.0-smoothstep(0.2,0.9+0.9*fpG2,fpHy))*step(-2.5,fpHy);
  float fpBase=fpWall*(1.0-smoothstep(0.44,0.5,fpHy))*step(-2.5,fpHy);
  float fpSalt=fpWall*(1.0-smoothstep(0.0,0.12,abs(fpHy-(0.5+0.45*fpG2))))*fpG1*(1.0-fpBase);
  float fpStr=0.0;
  if(fpWall>0.5&&fpD<75.0){
    fpPane=textureLod(facE,vec3(fpUV,fpLay),0.0).a;
    float fpA1=textureLod(facE,vec3(fpUV+vec2(0.0,0.024),fpLay),0.0).a,fpA2=textureLod(facE,vec3(fpUV+vec2(0.0,0.06),fpLay),0.0).a;
    float fpGl=step(0.002,fpPane),fpUnder=(1.0-fpGl)*max(step(0.002,fpA1),0.65*step(0.002,fpA2));
    float fpX=fpUV.x*16.0,fpC=fpN(vec3(fpX*6.5,fpHy*0.2,fpB*17.0)),fpC2=fpN(vec3(fpX*2.1,fpHy*0.08,fpB*5.0+2.0));
    /* (and from every storey's line, where the sills, string courses and cornices of the walls' own 3D dressing sit: rain runs hang
       from it and fade over a metre and a half; most windows are 3D, with no pane number in the tile under them) */
    float fpSy=fract(fpHy/3.2+0.08),fpRun=smoothstep(0.5,0.85,fpC)*(0.45+0.55*fpC2)*exp(-(1.0-fpSy)*2.4)*(1.0-fpGl)*step(0.0,fpHy-1.0);
    fpStr=max(fpUnder*(0.45+0.55*fpC),fpRun*0.8)*(1.0-smoothstep(40.0,75.0,fpD));}
  diffuseColor.rgb*=fpV*fpHue*(1.0-0.2*fpDamp)*(1.0-0.14*fpBase)*(1.0-0.28*fpStr);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.92,0.95,0.86),clamp(fpDamp*0.7+fpStr*0.35,0.0,1.0));
  diffuseColor.rgb+=vec3(0.055,0.055,0.05)*fpSalt*fpFar;
  fpR=mix(0.78,0.32,fpBase);fpSK=(1.0-smoothstep(18.0,32.0,fpD))*(1.0-step(0.002,fpPane));}
`;
/* within ~30 m: the stone and brick out of the wall, from the tile's own tone */
const FAC_F_NORMAL=`#include <normal_fragment_maps>
{vec3 fpDx=dFdx(-vViewPosition),fpDy=dFdy(-vViewPosition);vec2 fpUx=dFdx(fpUV),fpUy=dFdy(fpUV);
 if(facPBR>0.5&&fpD<32.0&&fpPane<0.002){float fpDet=fpUx.x*fpUy.y-fpUy.x*fpUx.y;
  if(abs(fpDet)>1e-14){vec3 fpTu=normalize((fpDx*fpUy.y-fpDy*fpUx.y)/fpDet),fpTv=normalize((fpDy*fpUx.x-fpDx*fpUy.x)/fpDet);
   vec2 fpTp=fpUV*256.0-0.5,fpIp=floor(fpTp),fpQ=fpTp-fpIp;ivec2 fpI=ivec2(fpIp);int fpLi=int(fpLay);
   vec3 fpT00=texelFetch(facA,ivec3(fpI&255,fpLi),0).rgb,fpT10=texelFetch(facA,ivec3((fpI+ivec2(1,0))&255,fpLi),0).rgb,fpT01=texelFetch(facA,ivec3((fpI+ivec2(0,1))&255,fpLi),0).rgb,fpT11=texelFetch(facA,ivec3((fpI+ivec2(1,1))&255,fpLi),0).rgb;
   float fp00=fpL(fpT00),fp10=fpL(fpT10),fp01=fpL(fpT01),fp11=fpL(fpT11);
   float fpDu=mix(fp10-fp00,fp11-fp01,fpQ.y),fpDv=mix(fp01-fp00,fp11-fp10,fpQ.x),fpHh=mix(mix(fp00,fp10,fpQ.x),mix(fp01,fp11,fpQ.x),fpQ.y);
   float fpK=(1.0-smoothstep(16.0,32.0,fpD))*2.4;/* (a tone step of 0.2 over a 6 cm texel: a joint's edge about 3 cm deep) */
   normal=normalize(normal-fpK*(fpDu*fpTu+fpDv*fpTv));
   fpR=clamp(fpR+(0.45-fpHh)*0.4,0.25,1.0);/* (the joints and the dark stones duller, the pale dressed faces smoother) */}}}
`;
/* the highlight the direct lights left in directSpecular (a Lambert never adds it) */
const FAC_F_END=`#include <aomap_fragment>
if(facPBR>0.5)totalEmissiveRadiance+=reflectedLight.directSpecular;
`;
function facPatch(sh){let f=sh.fragmentShader,v=sh.vertexShader;
  /* what this needs from core.js's own patch: its varyings and samplers. Anything missing: leave the facades as they were */
  const need=[/varying float vLay/,/varying vec3 vFW/,/varying float vFK/,/sampler2DArray facA/,/sampler2DArray facE/,/#include <color_fragment>/,/#include <normal_fragment_maps>/,/#include <aomap_fragment>/];
  if(!need.every(r=>r.test(f))){FP.log.push('facade: shader not as expected, left alone');return;}
  const w=directWrap(f,'RE_Direct_FP','fpSK','fpR','fpF0');if(w)f=w;
  f=FAC_F_PRE+f.replace('#include <color_fragment>',FAC_F_COLOR).replace('#include <normal_fragment_maps>',FAC_F_NORMAL).replace('#include <aomap_fragment>',FAC_F_END);
  Object.assign(sh.uniforms,FP.U);sh.fragmentShader=f;}
/* put on after world.js's wash has hooked FACM (its program key is fixed text: ours, the outermost, can then switch the patch off) */
function patchFacade(){if(!FACM||FACM.userData.fpbr)return;FACM.userData.fpbr=1;const prev=FACM.onBeforeCompile,ck=FACM.customProgramCacheKey.bind(FACM);
  FACM.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);if(!FP.bad)facPatch(sh);};
  FACM.customProgramCacheKey=function(){return ck()+(FP.bad?'|fpbr-off':'|fpbr1');};FACM.needsUpdate=true;}

/* the stone and brick skins (world.js's sthTextures walls: Lambert with their own normal maps, on the walls nearest the street) get the
   same treatment, lighter: each building's own tone and a stain in metres, rain runs, and the sun's sheen on their relief. Their world
   position and normal come from world.js's wash (vWsP, vWsN), so nothing is added to the vertex shader */
/* (2026-12-23, Step 2 realism, second pass) THE STONE'S COLOUR. Each building's tone was read off street photos, most of them winter ones with the wall in
   shade (579 records: the grey ashlars' middle value is #8d8a85, where the same walls in full light are pale grey), and world.js lets a tone
   darken its stone by 15% and pass on 80% of the photo's cast; the rock-faced picture is a mid grey itself. Dark on dark, with a brown cast:
   the square's east side went nearly black and its warehouses brown. The record still decides which building is paler, warmer or cooler than
   the next. What is put right is the light the photo was taken in: skA.x the stone's own paleness, skA.y how much of the picture's block-to-
   block colour stays, skA.z how much of its contrast, skB.x how much of the record's cast, skB.y how much of its darkness. Brick keeps its
   colour. Old values with S.no56 */
const SKINK={rock:[1.55,0.25,0.48,0,0.4,0.45],ashg:[1.16,0.4,0.7,1,0.5,0.5],ashl:[1.04,0.38,0.68,1,0.55,0.45],rubC:[1.42,0.45,0.8,2,0.45,0.5],rubW:[1.26,0.6,0.8,2,0.6,0.5],rubA:[1.15,0.6,0.9,2,0.7,0.7],
  brick:[1.04,1,1,3,1,0.8],brickD:[1.1,1,1,3,1,0.8],brickY:[1.04,1,1,3,1,0.8],brickO:[1.04,1,1,3,1,0.8],brickP:[1,1,1,3,1,0.8],conc:[1.1,0.8,0.9,4,0.7,0.6]};
const SKIN_F_PRE=`uniform float facPBR,fp56;uniform vec4 skA;uniform vec3 skB;
${NOISE}${GRAIN}
float fpR=1.0,fpSK=0.0;vec3 fpF0=vec3(0.04);
`;
const SKIN_F_COLOR=`#include <color_fragment>
if(fp56>0.5&&facPBR>0.5&&skA.x>0.0){vec3 st=max(vColor.rgb,vec3(1e-3)),sx=diffuseColor.rgb/st;float sl=fpL(st),sg=fpL(sx);
  sx=mix(vec3(sg),sx,skA.y);sx=max(skB.z+(sx-skB.z)*skA.z,vec3(0.01));st=mix(vec3(1.0),st/sl,skB.x)*(sl<1.0?mix(1.0,sl,skB.y):mix(1.0,sl,0.6));diffuseColor.rgb=min(sx*st*skA.x,vec3(0.78));}
if(facPBR>0.5){float fpD=length(vViewPosition),fpWall=1.0-step(0.5,abs(normalize(vWsN).y));vec3 fpBc=floor(vColor*48.0+0.5);float fpB=fpH(fpBc*0.731+vec3(3.1,1.7,0.3));
  float fpG1=fpN(vWsP*vec3(0.17,0.26,0.17)+fpB*31.0),fpG2=fpN(vWsP*vec3(0.8,1.25,0.8)+7.7),fpX=vWsP.x+vWsP.z;
  float fpC=fpN(vec3(fpX*6.5,vWsP.y*0.2,fpB*17.0)),fpC2=fpN(vec3(fpX*2.1,vWsP.y*0.08,fpB*5.0+2.0));
  float fpStr=smoothstep(0.6,0.92,fpC)*(0.4+0.6*fpC2)*fpWall*(1.0-smoothstep(30.0,60.0,fpD));
  diffuseColor.rgb*=(1.0+(fpB-0.5)*0.16+(fpG1-0.5)*0.22+(fpG2-0.5)*0.1)*(1.0-0.22*fpStr);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.92,0.95,0.86),fpStr*0.35);
  if(fp56>0.5)diffuseColor.rgb*=1.0+(fpB-0.5)*0.12;/* (second pass: neighbours a little further apart) */
  float fpLum=dot(diffuseColor.rgb,vec3(0.3,0.59,0.11));fpR=clamp(0.9-fpLum*0.7,0.42,0.95);fpSK=(1.0-smoothstep(18.0,32.0,fpD))*fpWall;}
`;
/* WHY HALF THE FRONTS WERE BLACK. world.js lays every wall quad left to right along its run, whichever side of the street it stands on, so on one
   side of each street the triangle's back is what the street sees. The skins are drawn double-sided, and a double-sided Lambert turns its normal round on a back face: those walls were
   lit as if they faced into the house, black in full sun and bright in the shade, while their window surrounds (boxes) were lit right: the
   square's east side at 14:00, white trims on black stone. The wall's own normal always points to the street, so to the eye: it is held to that */
const SKIN_F_NB=`#include <normal_fragment_begin>
#if defined(DOUBLE_SIDED) && !defined(FLAT_SHADED)
if(fp56>0.5&&facPBR>0.5&&dot(normal,vViewPosition)<0.0){normal=-normal;nonPerturbedNormal=normal;
  #ifdef USE_NORMALMAP_TANGENTSPACE
  tbn[2]=normal;
  #endif
}
#endif
`;
/* the joints cut deeper and darker, then the grain */
const SKIN_F_NORMAL=`#include <normal_fragment_maps>
if(fp56>0.5&&facPBR>0.5){float gpx=length(fwidth(vWsP));
  #ifdef USE_NORMALMAP_TANGENTSPACE
  {float cr=smoothstep(0.06,0.42,1.0-mapN.z);mapN.xy*=skA.w<0.5?0.8:1.55;normal=normalize(tbn*mapN);diffuseColor.rgb*=1.0-0.4*cr*(1.0-smoothstep(0.02,0.06,gpx))*(skA.w>2.5?0.5:1.0);}
  #endif
  if(gpx<0.08){vec4 gr=fpGrain(vWsP,gpx,skA.w);vec3 gv=(viewMatrix*vec4(gr.yzw,0.0)).xyz;normal=normalize(normal-(gv-normal*dot(gv,normal)));diffuseColor.rgb*=1.0+gr.x;}}
`;
function skinPatch(sh,m){let f=sh.fragmentShader;const q=m&&m.userData.skin,k=q&&SKINK[q.k]||null;
  if(![/varying vec3 vWsP/,/varying vec3 vWsN/,/#include <color_fragment>/,/#include <aomap_fragment>/].every(r=>r.test(f))){FP.log.push('skin: shader not as expected, left alone');return;}
  const w=directWrap(f,'RE_Direct_FP','fpSK','fpR','fpF0');if(!w){FP.log.push('skin: lambert light not as expected, left alone');return;}f=w;
  f=SKIN_F_PRE+f.replace('#include <color_fragment>',SKIN_F_COLOR).replace('#include <normal_fragment_begin>',SKIN_F_NB).replace('#include <normal_fragment_maps>',SKIN_F_NORMAL).replace('#include <aomap_fragment>',FAC_F_END);
  Object.assign(sh.uniforms,FP.U,{fp56:U56.v56,skA:{value:k?new THREE.Vector4(k[0],k[1],k[2],k[3]):new THREE.Vector4(0,1,1,4)},skB:{value:k?new THREE.Vector3(k[4],k[5],Math.pow(0.3*q.m[0]+0.59*q.m[1]+0.11*q.m[2],2.2)):new THREE.Vector3(1,1,0.3)}});sh.fragmentShader=f;}
const isSkin=m=>m&&!Array.isArray(m)&&m!==FACM&&m.isMeshLambertMaterial&&m.normalMap&&m.map&&m.vertexColors&&m.userData.wash&&!m.userData.fpbr;
/* (tried every half second, not every five: the second pass changes the stone enough for a late switch to be seen) */
function patchSkins(){const seen=new Set();scene.traverse(o=>{if(isSkin(o.material))seen.add(o.material);});
  for(const m of seen){m.userData.fpbr=1;const prev=m.onBeforeCompile,ck=m.customProgramCacheKey.bind(m);
    m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);if(!FP.skinBad)skinPatch(sh,m);};
    m.customProgramCacheKey=function(){return ck()+(FP.skinBad?'|fpbr-off':'|fpbs1');};m.needsUpdate=true;FP.skins.push(m);}
  return seen.size;}

// ---------------------------------------------------------------- 2. the storefront kit (world.js's props material)
/* what each code means: roughness, F0 (a number: a dielectric's), metal (how much the colour is the mirror's, the rest its paint), the sky's share.
   The codes are shopkit.js's KM. The metals keep half their colour as paint would: the street's sky has little to mirror, and at full metal
   a brass handle in the shade went a dull olive */
const KIT_GLSL=`
uniform float kitOn,kitEnvMode,kitEnvK;uniform vec3 pbrSkyH,pbrSkyZ;uniform sampler2D kitEnv;varying float vKitC;
float kitR=1.0,kitSK=0.0,kitM=0.0,kitE=0.0;vec3 kitF0=vec3(0.04);
void kitClass(float k,vec3 alb){
  if(k<1.5){kitR=0.4;kitF0=vec3(0.045);kitE=1.0;}/* painted joinery: an enamel's gloss */
  else if(k<2.5){kitR=0.3;kitM=0.45;kitF0=clamp(alb*1.35+0.05,0.0,1.0);kitE=1.0;}/* brass */
  else if(k<3.5){kitR=0.45;kitF0=vec3(0.05);kitE=1.0;}/* cast iron, painted black */
  else if(k<4.5){kitR=0.32;kitM=0.6;kitF0=clamp(alb*1.1,0.0,1.0);kitE=1.0;}/* steel, galvanised */
  else if(k<5.5){kitR=0.45;kitM=0.6;kitF0=clamp(alb*1.4+0.04,0.0,1.0);kitE=0.9;}/* bronze */
  else if(k<6.5){kitR=0.05;kitM=0.55;kitF0=vec3(0.04);kitE=1.6;}/* glass: its tint mostly gone to the reflection */
  else if(k<7.5){kitR=0.82;kitF0=vec3(0.035);kitE=0.6;}/* stone, brick, terracotta, concrete */
  else if(k<8.5){kitR=0.16;kitF0=vec3(0.045);kitE=1.0;}/* polished marble and glazed tile */
  else if(k<9.5){kitR=0.36;kitM=0.5;kitF0=clamp(alb*0.9+0.06,0.0,1.0);kitE=1.0;}/* anodised and painted aluminium */
  else if(k<10.5){kitR=0.95;kitF0=vec3(0.02);kitE=0.3;}/* cloth */
  else if(k<11.5){kitR=0.58;kitF0=vec3(0.045);kitE=0.8;}/* copper gone green */
  else if(k<12.5){kitR=0.5;kitF0=vec3(0.04);kitE=0.8;}/* slate */
  else{kitR=0.68;kitF0=vec3(0.035);kitE=0.7;}/* bare and oiled wood */
  kitSK=1.0;}
vec3 kitEnvSpec(vec3 N,vec3 V){vec3 R=reflect(-V,N);R=normalize(mix(R,N,kitR*kitR));vec3 Rw=inverseTransformDirection(R,viewMatrix);
  vec3 c=textureCubeUV(kitEnv,Rw,kitR).rgb;vec3 L=kitEnvMode<0.5?c.r*pbrSkyH+c.g*pbrSkyZ+c.b*pbrSkyH*vec3(0.5,0.47,0.43):c;
  float NV=clamp(dot(N,V),0.0,1.0);vec4 r=kitR*vec4(-1.0,-0.0275,-0.572,0.022)+vec4(1.0,0.0425,1.04,-0.04);float a004=min(r.x*r.x,exp2(-9.28*NV))*r.x+r.y;vec2 AB=vec2(-1.04,1.04)*a004+r.zw;
  return L*(kitF0*AB.x+AB.y)*kitEnvK*kitE;}
`;
/* (2026-12-23, Step 2 realism, second pass) the fronts' plain mouldings (window surrounds, sills, string courses, quoins: boxes of one flat colour that
   carry no code) are dressed stone: the pale, greyish ones get the stone's grain, under 30 m of the eye. Its place comes from world.js's wall foot */
const KIT_F_NORMAL=`#include <normal_fragment_maps>
#ifdef KIT56
if(fp56>0.5&&kitOn>0.5){float gpx=length(fwidth(vWfP));if(gpx<0.05&&(abs(vKitC)<1e-6||abs(vKitC+0.35)<0.02)){/* (-0.35: the granite kerbs, world.js KERB_TAG56) */vec3 ga=diffuseColor.rgb;float gl=dot(ga,vec3(0.3,0.59,0.11)),gx=max(ga.r,max(ga.g,ga.b)),gs=(gx-min(ga.r,min(ga.g,ga.b)))/max(gx,0.01),gk=smoothstep(0.1,0.18,gl)*(1.0-smoothstep(0.16,0.3,gs));
  if(gk>0.01){vec4 gr=fpGrain(vWfP,gpx,4.0)*gk;vec3 gv=(viewMatrix*vec4(gr.yzw,0.0)).xyz;normal=normalize(normal-(gv-normal*dot(gv,normal)));diffuseColor.rgb*=(1.0+gr.x)*(1.0+gk*(fpN(vWfP*vec3(1.1,2.3,1.1))-0.5)*0.14);}}}
#endif
`;
const KIT_F_COLOR=`#include <color_fragment>
if(kitOn>0.5){float kc=vKitC,kk=0.0;if(kc>0.0&&kc<0.0019)kk=floor(kc*1e4+0.5);else if(kc<-0.5){float sp=mod(floor(-kc-1.0),8.0);kk=(abs(sp-3.0)<0.5||abs(sp-6.0)<0.5)?1.0:13.0;}
  if(kk>0.5){kitClass(kk,diffuseColor.rgb);diffuseColor.rgb*=1.0-kitM;}}
`;
const KIT_F_END=`#include <aomap_fragment>
if(kitSK>0.0){totalEmissiveRadiance+=reflectedLight.directSpecular+kitEnvSpec(normal,normalize(vViewPosition))*mix(1.0,0.6,1.0-kitM);}
`;
function cubeDefs(t){const H=t&&t.mapping===THREE.CubeUVReflectionMapping&&t.image&&t.image.height;if(!H)return null;const maxMip=Math.log2(H)-2,th=1/H,tw=1/(3*Math.max(Math.pow(2,maxMip),7*16));
  return `#ifndef ENVMAP_TYPE_CUBE_UV\n#define ENVMAP_TYPE_CUBE_UV\n#endif\n#ifndef CUBEUV_TEXEL_WIDTH\n#define CUBEUV_TEXEL_WIDTH ${tw}\n#define CUBEUV_TEXEL_HEIGHT ${th}\n#define CUBEUV_MAX_MIP ${maxMip.toFixed(1)}\n#endif\n`;}
function kitPatch(sh){let f=sh.fragmentShader,v=sh.vertexShader;const t=FP.K.kitEnv.value,defs=cubeDefs(t);
  if(!defs||!/#include <common>/.test(f)||!/#include <lights_lambert_pars_fragment>/.test(f)||!/#include <color_fragment>/.test(f)||!/#include <aomap_fragment>/.test(f)||!/#include <begin_vertex>/.test(v)){FP.log.push('kit: shader not as expected, left alone');return;}
  const w=directWrap(f,'RE_Direct_KIT','kitSK','kitR','kitF0');if(!w){FP.log.push('kit: lambert light not as expected, left alone');return;}f=w;
  /* (the environment's reader: three's own cube-uv chunk, put in by hand when the Lambert doesn't carry it) */
  f=defs+f.replace('#include <cube_uv_reflection_fragment>','').replace('#include <lights_lambert_pars_fragment>',THREE.ShaderChunk.cube_uv_reflection_fragment+'\n'+KIT_GLSL+'\n#include <lights_lambert_pars_fragment>').replace('#include <color_fragment>',KIT_F_COLOR).replace('#include <normal_fragment_maps>',KIT_F_NORMAL).replace('#include <aomap_fragment>',KIT_F_END);
  if(/varying vec3 vWfP;/.test(f)&&!/float fpH\(/.test(f))f='#define KIT56\nuniform float fp56;\n'+f.replace(/void\s+main\s*\(\s*\)\s*\{/,m=>NOISE+GRAIN+m);
  v=(/attribute float sway;/.test(v)?'':'attribute float sway;\n')+'varying float vKitC;\n'+v.replace('#include <begin_vertex>','#include <begin_vertex>\nvKitC=sway;');
  Object.assign(sh.uniforms,FP.K,{fp56:U56.v56});sh.fragmentShader=f;sh.vertexShader=v;}
/* world.js's matPropsW is not exported: it is the Lambert, flat-shaded, vertex-coloured material whose program key carries woodgrain.js's
   '|wood1' and the wind's sway (and is not core.js's matProps). Found once in the scene after the town is built */
const isKit=m=>{if(!m||Array.isArray(m)||!m.isMeshLambertMaterial||!m.vertexColors||!m.flatShading||m===C.matProps)return false;let k='';try{k=m.customProgramCacheKey();}catch(e){}return /\|wood1/.test(k);};
function findKitMat(deep){for(const o of scene.children)if(isKit(o.material))return o.material;
  if(deep){let f=null;scene.traverse(o=>{if(!f&&isKit(o.material))f=o.material;});return f;}return null;}
function patchKit(m){if(m.userData.kitpbr)return;m.userData.kitpbr=1;const prev=m.onBeforeCompile,ck=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);if(!FP.kitBad&&FP.K.kitEnv.value)kitPatch(sh);};
  m.customProgramCacheKey=function(){return ck()+(FP.kitBad||!FP.K.kitEnv.value?'|kit-off':'|kit1:'+FP.envH);};m.needsUpdate=true;FP.kitMat=m;}

// ---------------------------------------------------------------- 3. the shop windows' glass
/* (2026-12-23, Step 2 realism, the owner: "Materials: real roughness and normal maps, trim sheets, tiling broken up with decals and grime")
   the display glass of the shop windows is the painted room itself (world.js's INTM and its shop-room and display pages: MeshBasic, set back
   behind the frame by core.js gfDim), and gfDim lays a painted reflection on every pane (skyPane: the fronts across the way under a
   roofline, a flat two-tone sky above it). In Human vision the part of the pane that sees sky, above that same roofline, now holds the
   real sky: the reflected ray read from the sky the kit's metals read (core.js ENV, a cube of the sky on screen, made by reallight.js,
   else pbr.js's own), weighed by Schlick's fresnel for glass (4% looking straight in, nearly all of it at a glancing angle). The
   fronts across the way are left as gfDim paints them. By day the street is far brighter than a shop's room, so the reflection is weighted
   up then (gfDim's winN: the windows' night) and held under 60%, so the room still shows; at night the sky is dark and a lit room shows as
   before. One sampler added (the sky). Switches: S.noPBR, S.noReal. Low tier: none */
const GLASS_GLSL=`
uniform float glOn,glEnvMode;uniform sampler2D glEnv;
vec3 glSky(vec3 R){vec3 c=textureCubeUV(glEnv,R,0.06).rgb;return glEnvMode<0.5?c.r*uSkyH+c.g*uSkyZ+c.b*uSkyH*vec3(0.5,0.47,0.43):c;}
`;
/* (2026-12-23, Step 2 realism, second pass, the owner: "keep the upgraded progress but make it even better") THE STREET IN THE GLASS. A pane at
   eye level looks across the street, not at the sky, and it showed next to nothing by day: a black slab. Now each ray is thrown back into the
   street: how far the other side stands is read from the town's own map of its fronts (gfMap, core.js: eight looks straight out from the
   pane, the same answer all over it), and there it meets the fronts across the way, softly: one building after another, pale limestone, warm
   stone or brick, each with its storeys, windows, fascia and roofline, lit as the hour lights that side (its foot in this side's shade when the
   sun is over our roofs); above the roofs the live sky, below them the pavement. It slides and widens as you walk, as a real reflection does.
   Each pane sits a hair out of true and old glass is a little wavy. How much of it you see is glass's own law (4% a face looking straight in,
   nearly all at a glancing angle) times how much brighter the street is than a room by day: square to it the room keeps three quarters of its
   light, along the wall the street takes over. At night (winN) the first pass's glass, untouched: lit rooms as clear as they were */
const STREET_GLSL=`
uniform float fp56;uniform vec3 glAmb,glSun,glSunD;flat varying vec3 vGl0,vGlN;varying vec3 vGlR;
float glH(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
vec3 glStreet(vec3 P,vec3 N,vec3 R){vec2 T=vec2(-N.z,N.x),sz=vec2(textureSize(gfMap,0));float D=44.0,g=P.y-1.2;
  if(gfOn>0.5){vec2 o=(vGl0.xz-gfBox.xy)*gfBox.zw*sz;ivec2 mx=ivec2(sz)-1;vec4 t0=texelFetch(gfMap,clamp(ivec2(o),ivec2(0),mx),0);g=t0.r*6528.0+t0.g*25.5-100.0;
    for(int i=0;i<8;i++){float d=4.6+float(i)*3.4;vec4 t=texelFetch(gfMap,clamp(ivec2((vGl0.xz+N.xz*d-gfBox.xy)*gfBox.zw*sz),ivec2(0),mx),0);if(t.b>0.2){D=d+1.4;g=t.r*6528.0+t.g*25.5-100.0;break;}}}
  float rn=max(dot(R,N),0.03),t=min(D/rn,400.0),y=P.y+R.y*t-g,a=dot(P.xz+R.xz*t,T),b=floor(a/8.6),h=glH(b+floor(dot(vGl0.xz,N.xz)*0.125)*0.31),fw=clamp(t*0.0022,0.02,0.6);
  float far=smoothstep(30.0,40.0,D),roof=mix(8.8+6.4*h,6.5+2.5*h,far);
  vec3 sky=glSky(R);sky=mix(sky,vec3(dot(sky,vec3(0.3,0.59,0.11))),0.3)*mix(1.2,1.9,step(0.5,glEnvMode));/* (the stand-in sky, there until the live one is taken, is already pale: raised as much as the live one it turned every pane to milk) */if(y>roof+fw*2.0)return sky;/* (the sky is brighter than any wall under it: the picture on screen holds it back) */
  float sf=max(-dot(N,glSunD),0.0),ys=12.0-D*glSunD.y/max(sf,0.05),lit=sf*smoothstep(ys-0.4-fw,ys+0.4+fw,y);/* (the sun on that side, above the shade our own side throws across) */
  vec3 L=(glAmb+glSun*lit)*1.2,tn=h<0.55?vec3(0.50,0.485,0.455):h<0.8?vec3(0.44,0.40,0.35):vec3(0.40,0.235,0.185);tn*=0.86+0.28*glH(b*1.7+5.0);
  float bx=fract(a/8.6)*3.0,wx=abs(fract(bx)-0.5)*2.867,fy=(y-4.5)/3.5,wy=abs(fract(fy)-0.46)*3.5;
  float up=smoothstep(4.3-fw,4.3+fw,y),win=(1.0-smoothstep(0.52-fw,0.58+fw,wx))*(1.0-smoothstep(0.98-fw,1.06+fw,wy))*up*(1.0-smoothstep(roof-1.5,roof-1.2,y)),sur=(1.0-smoothstep(0.7,0.78+fw,wx))*(1.0-smoothstep(1.16,1.26+fw,wy))*up;
  vec3 c=tn*L*(1.0+0.14*sur);c=mix(c,vec3(0.075,0.085,0.1)*(glAmb*1.6+0.1),win*0.85);
  float cor=smoothstep(roof-0.75-fw,roof-0.6+fw,y);c*=1.0-0.35*smoothstep(roof-1.35,roof-0.75,y)*(1.0-cor);c=mix(c,tn*L*1.18,cor);
  /* the street storey: glass between piers under a painted fascia, an awning on some */
  float sx=abs(fract(bx*0.5+0.25)-0.5)*5.73,h2=glH(b*3.1+9.0);vec3 pc=h2<0.2?vec3(0.18,0.26,0.22):h2<0.4?vec3(0.36,0.17,0.14):h2<0.85?vec3(0.44,0.42,0.38):vec3(0.2,0.23,0.3);
  vec3 sh=mix(vec3(0.13,0.135,0.14)*(glAmb*1.2+0.2),pc*L,max(smoothstep(2.0-fw,2.1+fw,sx),1.0-smoothstep(0.55-fw,0.65+fw,y)));sh=mix(sh,pc*1.25*L,smoothstep(2.95-fw,3.05+fw,y));
  if(h2>0.45)sh=mix(sh,mix(vec3(0.5,0.13,0.11),vec3(0.14,0.27,0.4),step(0.72,h2))*(glAmb+glSun*sf*0.7),smoothstep(2.35-fw,2.45+fw,y)*(1.0-smoothstep(3.0-fw,3.1+fw,y))*(1.0-smoothstep(2.3,2.5+fw,sx)));
  c=mix(sh,c,smoothstep(3.95-fw,4.05+fw,y));
  if(far>0.0){vec3 tr=vec3(0.16,0.2,0.12)*L;c=mix(c,mix(tr,tn*L*0.9,step(0.45,h)),far*0.8);}
  if(y<0.0){float tg=(g-P.y)/min(R.y,-1e-3),q=dot(P.xz+R.xz*tg,T);vec3 pv=vec3(0.36,0.355,0.345)*(glAmb+glSun*max(glSunD.y,0.0)*0.55);c=pv*(0.9+0.2*glH(floor(q*0.8)+floor(tg*0.8)*7.0));c=mix(c,tn*L*0.6,smoothstep(-0.12-fw,0.0,y)*0.7);}
  return mix(c,sky,smoothstep(roof-fw,roof+fw,y));}
`;
const GLASS_F=`
vec3 glDay=outgoingLight;float glDK=0.0;
if(glOn>0.5&&fp56>0.5&&winN<0.995){vec3 gN=cross(dFdx(vGlR),dFdy(vGlR)),gV=normalize(-vGlR);gN=dot(vGlN,vGlN)>0.5?vGlN:normalize(vec3(gN.x,0.0,gN.z)+vec3(1e-9));if(dot(gN,gV)<0.0)gN=-gN;/* (vGlN: the way out the builder gave with the pane; read off the screen only where it gave none: even that grained the edges of what a close pane shows) *//* (from the eye, not from the town's corner: at 300 m out the screen's derivatives had too few digits left and the picture broke up in grains. A pane stands upright) */
  vec3 gT=vec3(-gN.z,0.0,gN.x);float gi=glH(dot(floor(vGl0*3.0),vec3(1.0,0.37,2.3))),ga=dot(vGfW,gT),NV=clamp(dot(gN,gV),0.02,1.0);
  /* (out of true: up to half a degree a pane, and a slow wave in the glass, most near the eye) */
  vec3 gM=normalize(gN+gT*((gi-0.5)*0.022+0.0045*sin(ga*4.1+vGfW.y*1.3+gi*6.0)+0.003*sin(ga*9.7-vGfW.y*3.1))+vec3(0.0,(fract(gi*7.3)-0.5)*0.03+0.005*sin(vGfW.y*3.7+ga*0.9+gi*9.0),0.0));
  float f=0.04+0.96*pow(1.0-NV,5.0);f=2.0*f/(1.0+f);glDK=min(f*2.7,0.86);
  glDay=outgoingLight*(1.0-min(f*1.15,0.86))+glStreet(vGfW,gN,reflect(-gV,gM))*glDK;}/* (the pane lets through what it does not throw back: square on, the room keeps nine tenths of its light and the street lies over it) */
outgoingLight+=gRefl;
if(glOn>0.5&&!(fp56>0.5&&winN<0.005)){vec3 glN=normalize(cross(dFdx(vGfW),dFdy(vGfW))),glV=normalize(cameraPosition-vGfW);if(dot(glN,glV)<0.0)glN=-glN;
  float glC=clamp(dot(glN,glV),0.0,1.0),glF=0.04+0.96*pow(1.0-glC,5.0);vec3 glR=reflect(-glV,glN),glS=glSky(glR);
  float glA=dot(vGfW.xz,vec2(-glN.z,glN.x)),glRl=0.5-0.35*smoothstep(2.0,22.0,vGfW.y)+0.09*sin(floor(glA/7.0)*2.4)+0.05*sin(floor(glA/3.1)*1.7),glUp=smoothstep(glRl-0.05,glRl+0.05,glR.y);/* (core.js skyPane's own roofline) */
  float glK=clamp(glF*mix(2.6,1.0,winN)*mix(1.0,0.6,winN),0.0,0.6)*glUp*(1.0-smoothstep(60.0,140.0,length(cameraPosition-vGfW)));
  outgoingLight=mix(outgoingLight,glS,glK);}
if(glOn>0.5&&fp56>0.5)outgoingLight=mix(glDay,outgoingLight,smoothstep(0.0,1.0,winN));`;
/* the light a front across the street stands in, for its picture in the glass: the town's own ambient, sky and sun lights as the walls get them */
const SUN={amb:{value:new THREE.Color(0.4,0.4,0.42)},sun:{value:new THREE.Color(0,0,0)},dir:{value:new THREE.Vector3(0,1,0)},l:null};const _ca=new THREE.Color();
function sunTick(){if(!SUN.l){for(const o of scene.children)if(o.isDirectionalLight){SUN.l=o;break;}if(!SUN.l)return;}const A=SUN.amb.value,h=C.hemi,a=C.amb,ip=1/Math.PI;
  A.copy(h.color).lerp(h.groundColor,0.45).multiplyScalar(h.intensity*ip);if(a)A.add(_ca.copy(a.color).multiplyScalar(a.intensity*ip));
  SUN.sun.value.copy(SUN.l.color).multiplyScalar(SUN.l.intensity*ip);SUN.dir.value.copy(SUN.l.position).sub(SUN.l.target.position).normalize();}
function glassPatch(sh){let f=sh.fragmentShader;const t=FP.K.kitEnv.value,defs=cubeDefs(t);
  if(!defs||f.indexOf('outgoingLight+=gRefl;')<0||!/varying vec3 vGfW/.test(f)||!/uniform float winN/.test(f)||!/uniform vec3 uSkyH,uSkyZ/.test(f)||!/void\s+main\s*\(\s*\)\s*\{/.test(f)){FP.log.push('glass: shader not as expected, left alone');return;}
  f=defs+f.replace('#include <cube_uv_reflection_fragment>','').replace(/void\s+main\s*\(\s*\)\s*\{/,m=>THREE.ShaderChunk.cube_uv_reflection_fragment+'\n'+GLASS_GLSL+STREET_GLSL+'\n'+m).replace('outgoingLight+=gRefl;',GLASS_F);
  Object.assign(sh.uniforms,FP.G,{glEnv:FP.K.kitEnv,glEnvMode:FP.K.kitEnvMode,fp56:U56.v56,glAmb:SUN.amb,glSun:SUN.sun,glSunD:SUN.dir});sh.fragmentShader=f;
  const near=/attribute vec3 aU;/.test(sh.vertexShader)&&/attribute vec2 aM;/.test(sh.vertexShader);
  sh.vertexShader='uniform float fp56;flat varying vec3 vGl0,vGlN;varying vec3 vGlR;\n'+(near?'attribute float aP;\n':/attribute float sway;/.test(sh.vertexShader)?'':'attribute float sway;\n')+sh.vertexShader.replace('#include <project_vertex>',(near?'vec3 gl00=transformed;vGlN=normalize(vec3(-aU.z,0.0,aU.x));if(fp56>0.5)transformed+=vGlN*aP;\n':'vGlN=vec3(0.0);if(sway>1.0){float pr=(floor(sway)-0.5)/250.0-7.0;vGlN=vec3(sin(pr),0.0,cos(pr));if(fp56>0.5)transformed+=vGlN*(fract(sway)/1.9-0.25);}\n')+'#include <project_vertex>\nvGlR=(modelMatrix*vec4(transformed,1.0)).xyz-cameraPosition;vGl0=(modelMatrix*vec4('+(near?'gl00+aU*(0.5-uv.x)*aM.x+vec3(0.0,(0.5-uv.y)*aM.y,0.0)':'transformed')+',1.0)).xyz;');}/* (near: the sharp panes shopart.js lays before the nearest shops' own, whose corners are not in that order: the middle of the painting instead. vGl0: one corner of the pane, the same over all of it: three's plane ends both its triangles on it) */
function patchGlass(m){if(!m||m.userData.glpbr)return;m.userData.glpbr=1;const prev=m.onBeforeCompile,ck=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);if(!FP.glBad&&FP.K.kitEnv.value)glassPatch(sh);};
  m.customProgramCacheKey=function(){return ck()+(FP.glBad||!FP.K.kitEnv.value?'|gl-off':'|gl1:'+FP.envH+'|56d');};m.needsUpdate=true;FP.glass.push(m);}
/* world.js hands over the rooms' materials once they are built (one line after its interior batches) */
export function glassHook(list){if(Q.low)return;for(const m of list||[])if(m&&m.isMeshBasicMaterial)patchGlass(m);}

// ---------------------------------------------------------------- 4. the shade under the ledges (second pass)
/* (2026-12-23, Step 2 realism, second pass, the owner: "keep the upgraded progress but make it even better") SHADE THAT GIVES THE FRONTS DEPTH.
   A front here is built of boxes and mouldings laid a few centimetres to a metre proud of its wall, each lit as if it stood alone, so a
   cornice, an awning or a sill sat on its wall like a sticker. While the town is built every upright piece that goes into the props batches is
   noted (shadeRec: where, how wide, how far out), and every pane of glass; once all of it stands, each piece is matched to the wall it hangs on
   (world.js COVER, the walls' own quads) and the pieces are compared with one another (shadeBuild):
    - under every ledge, on whatever is really behind it (the wall, a fascia, a pier, a door's leaf, the glass), a soft shade as deep as the ledge
      stands out from THAT surface, starting at its underside, its ends opening like a real one's; none where another piece fills the place;
    - inside every pane's opening, along its head and its jambs, as deep as the frame stands out from the glass;
    - on the wall round the tall pieces (piers, window jambs), a thin halo.
   So the shade follows each front as built, moves with nothing and floats in front of nothing: each strip lies 6 to 8 mm off its own surface.
   They multiply what is under them, all in one pooled draw (chunks of 48 m, gone past 85 m). The glass keeps its share at night (GFU.winN):
   a lit room stays as clear as it was. Hidden, not drawn at all, in every other look and with S.no56 */
const RF=9;let RA=null,RN=0,RON=false;const SHM={mat:null,st:{}};
/* THE SHOP PANES THAT SANK INTO THEIR WALL. A shop bay's panes stand square to the front's own direction, and the wall line under them can be up to 2 degrees
   off it: over a 3 m pane one end went 2 to 5 cm behind the stone, and a strip of raw wall stood inside the window. With the second pass each
   wide shop pane is swung true to its wall in the shader (world.js gives the slope; the first pass keeps the old lie). The slope and the way out travel in the panes'
   unused wind attribute; the sharp panes shopart.js lays before them near Miko are looked up here by place */
export const PANESK=new Map(),paneKey=(x,y,z)=>Math.round(x*20)+','+Math.round(y*10)+','+Math.round(z*20);
export const paneFlat=ry=>Math.floor((ry+7)*250)+1.475;/* (a pane that lies true: only its way out, for the reflection) */
export function paneSway(ry,s,x,z){const c=Math.cos(ry),n=Math.sin(ry);return (X,Y,Z)=>Math.floor((ry+7)*250)+1+clp((((X-x)*c-(Z-z)*n)*s+0.25)*1.9,0.001,0.949);}
function tagNear(g){const P=g.attributes.position,U=g.attributes.aU;if(!P||!U)return;const a=new Float32Array(P.count);for(let q=0;q+3<P.count;q+=4){let x=0,y=0,z=0;for(let k=0;k<4;k++){x+=P.getX(q+k)/4;y+=P.getY(q+k)/4;z+=P.getZ(q+k)/4;}const rx=U.getX(q),rz=U.getZ(q);x+=rz*0.012;z-=rx*0.012;
    let s;for(const [i,j,l] of [[0,0,0],[.02,0,0],[-.02,0,0],[0,0,.02],[0,0,-.02],[0,.04,0],[0,-.04,0]]){s=PANESK.get(paneKey(x+i,y+j,z+l));if(s!==undefined)break;}if(s===undefined)continue;for(let k=0;k<4;k++)a[q+k]=((P.getX(q+k)-x)*rx+(P.getZ(q+k)-z)*rz)*s;}
  g.setAttribute('aP',new THREE.BufferAttribute(a,1));}
export function shadeStart(){if(Q.low||RON)return;RON=true;RA=new Float32Array(RF*(1<<18));RN=0;}
/* does the underside span the piece's whole width? An arch's head touches the bottom of its own box only at its two feet: taken for a ledge it drew a
   straight line of shade across the glass where there is nothing. Asked once per shape */
const FULL=new WeakMap();function fullFoot(g){let r=FULL.get(g);if(r!==undefined)return r;const P=g.attributes.position,I=g.index,b=g.boundingBox.min,B=g.boundingBox.max,yt=b.y+(B.y-b.y)*0.02,W=B.x-b.x||1,on=new Uint8Array(32),n=I?I.count:P.count;
  for(let t=0;t+2<n;t+=3)for(let k=0;k<3;k++){const i=I?I.getX(t+k):t+k,j=I?I.getX(t+(k+1)%3):t+(k+1)%3;if(P.getY(i)>yt||P.getY(j)>yt)continue;let a=(P.getX(i)-b.x)/W*32,c=(P.getX(j)-b.x)/W*32;if(a>c)[a,c]=[c,a];for(let q=Math.max(0,Math.floor(a+0.01));q<Math.min(32,Math.ceil(c-0.01));q++)on[q]=1;}
  let s=0;for(const v of on)s+=v;r=s>=24;FULL.set(g,r);return r;}
/* g, m: a piece as it goes to the batch; kind 0 a solid piece, 1 a pane of glass, 2 an awning's cloth */
export function shadeRec(g,m,kind=0){if(!RON||(kind===1&&g.type==='CircleGeometry'))return;/* (an arch's half round pane is no rectangle: left out) */const e=m.elements;if(e[1]>1e-4||e[1]<-1e-4||e[9]>1e-4||e[9]<-1e-4||e[4]>1e-4||e[4]<-1e-4||e[6]>1e-4||e[6]<-1e-4||e[5]<=0)return;/* (only what stands upright) */
  if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox.min,B=g.boundingBox.max,sx=Math.hypot(e[0],e[2]),sz=Math.hypot(e[8],e[10]),w=sx*(B.x-b.x),h=e[5]*(B.y-b.y),d=sz*(B.z-b.z);
  if(h<0.035||w<0.09||(w<0.22&&h<0.9)||sz<1e-6||w>90||(kind===0&&!fullFoot(g)))return;if(e[13]+e[5]*b.y>40){SHM.hi=(SHM.hi||0)+1;return;}/* (a tower's upper storeys: the strips have faded out by 84 m, so from the street nobody would see them) */
  const cx=(b.x+B.x)/2,cz=(b.z+B.z)/2,x=e[0]*cx+e[8]*cz+e[12],z=e[2]*cx+e[10]*cz+e[14],y=e[13]+C.ofs(x,z);
  if((RN+1)*RF>RA.length){const n=new Float32Array(RA.length*2);n.set(RA);RA=n;}const o=RN*RF;RA[o]=x;RA[o+1]=z;RA[o+2]=y+e[5]*b.y;RA[o+3]=y+e[5]*B.y;RA[o+4]=w/2;RA[o+5]=d/2;RA[o+6]=e[8]/sz;RA[o+7]=e[10]/sz;RA[o+8]=kind;RN++;}
const clp=(v,a,b)=>v<a?a:v>b?b:v;
/* B: the batch the strips go to; COVER: the walls' quads by 2 m cell; breathe: a pause the loading screen can draw in */
export async function shadeBuild(B,COVER,breathe){if(!RON)return;RON=false;const t0=performance.now(),N=RN,A=RA;RA=null;let tw=0,t1=t0;const rest=async()=>{tw+=performance.now()-t1;await breathe();t1=performance.now();};
  /* 1. each piece to the wall it hangs on: a frame is one wall plane, u along it, f out from it */
  /* (a quad's own normal, from its ends: the one it carries is the front's, up to 2 degrees off the wall it stands on, 6 cm over a bay: strips laid by it sank into the wall) */
  for(const L of COVER.values())for(const e of L){if(e.gx!==undefined)continue;const dx=e.x1-e.x0,dz=e.z1-e.z0,l=Math.hypot(dx,dz);if(l<0.05){e.gx=e.nx;e.gz=e.nz;}else{const q=-dz*e.nx+dx*e.nz<0?-1:1;e.gx=-dz/l*q;e.gz=dx/l*q;}}
  const FR=[],FK=new Map(),EF=new Map();const frameOf=e=>{let i=EF.get(e);if(i!==undefined)return i;const D=e.x0*e.gx+e.z0*e.gz,ka=Math.round(Math.atan2(e.gx,e.gz)*200),kd=Math.round(D*5);i=undefined;
    for(let a=-1;a<=1&&i===undefined;a++)for(let b=-1;b<=1&&i===undefined;b++)for(const q of FK.get((ka+a)*100000+kd+b)||[]){const F=FR[q];if(F.nx*e.gx+F.nz*e.gz>0.999&&Math.abs(e.x0*F.nx+e.z0*F.nz-F.D)<0.012&&Math.abs(e.x1*F.nx+e.z1*F.nz-F.D)<0.012){i=q;break;}}
    if(i===undefined){i=FR.length;const k=ka*100000+kd;let l=FK.get(k);if(!l)FK.set(k,l=[]);l.push(i);FR.push({nx:e.gx,nz:e.gz,D,n:0,W:[]});}
    const F=FR[i],ua=e.x0*F.nz-e.z0*F.nx,ub=e.x1*F.nz-e.z1*F.nx;F.W.push([Math.min(ua,ub),Math.max(ua,ub),e.y0]);EF.set(e,i);return i;};
  const fr=new Int32Array(N).fill(-1),U0=new Float32Array(N),U1=new Float32Array(N),Y0=new Float32Array(N),Y1=new Float32Array(N),F0=new Float32Array(N),F1=new Float32Array(N),TL=new Float32Array(N),K=new Uint8Array(N);
  for(let i=0;i<N;i++){const o=i*RF,x=A[o],z=A[o+1],nx=A[o+6],nz=A[o+7],hd=A[o+5],yc=(A[o+2]+A[o+3])/2,kx=Math.floor(x/2),kz=Math.floor(z/2);let best=null,bd=1.3;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=COVER.get((kx+a)*65536+kz+b);if(!L)continue;for(let q=0;q<L.length;q++){const e=L[q];if(e.gx*nx+e.gz*nz<0.994||yc<e.y0-0.5||yc>e.y1+1.4)continue;const f0=(x-e.x0)*e.gx+(z-e.z0)*e.gz-hd;if(f0<-0.3||f0>1.0)continue;
        const dx=e.x1-e.x0,dz=e.z1-e.z0,l2=dx*dx+dz*dz||1,s=((x-e.x0)*dx+(z-e.z0)*dz)/l2,pad=0.6/Math.sqrt(l2);if(s<-pad||s>1+pad)continue;const d=Math.abs(f0);if(d<bd){bd=d;best=e;}}}
    if(best){const k=frameOf(best),F=FR[k],u=x*F.nz-z*F.nx,f=x*F.nx+z*F.nz-F.D;fr[i]=k;F.n++;U0[i]=u-A[o+4];U1[i]=u+A[o+4];Y0[i]=A[o+2];Y1[i]=A[o+3];F0[i]=f-hd;F1[i]=f+hd;K[i]=A[o+8];if(K[i]===3)K[i]=1;/* (a shop pane set true to its wall, PANESK) */else TL[i]=clp(nz*F.nx-nx*F.nz,-0.1,0.1);}/* (TL: how far the piece's face leans out per metre along the wall) */
    if((i&8191)===8191&&performance.now()-t1>12)await rest();}
  EF.clear();FK.clear();{let at=0;for(const F of FR){F.a=at;at+=F.n;F.c=0;}}const ORD=new Int32Array(FR.length?FR[FR.length-1].a+FR[FR.length-1].n:0);for(let i=0;i<N;i++)if(fr[i]>=0){const F=FR[fr[i]];ORD[F.a+F.c++]=i;}
  /* 2. the strips, written 20 m of wall at a time so each lands in its own chunk */
  let P=[],UV=[],CO=[],SW=[],IX=[],nq=0;const sm=[0,0],cnt=[0,0,0,0],c0=new THREE.Color();const stamp=new Int32Array(N).fill(-1);let sid=0;
  const flush=()=>{if(!P.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(UV),2));g.setIndex(IX);let a=0,b=0;const cA=CO,sA=SW,ta=C.TERR.anchor;C.TERR.anchor=0;
    B.add(g,ID4,()=>{c0.r=cA[a++];c0.g=cA[a++];c0.b=cA[a++];return c0;},1,()=>sA[b++]);C.TERR.anchor=ta;P=[];UV=[];CO=[];SW=[];IX=[];};
  /* a card on plane f of frame F over [u0,u1]×[y0,y1]; its shade's own axes start at (ox, oy): x along, y down */
  const quad=(F,f,u0,u1,y0,y1,ox,oy,r,g,b,k,a,sl=0,um=0)=>{if(u1-u0<0.03||y1-y0<0.02)return;const n=P.length/3;for(const [u,y] of [[u0,y1],[u0,y0],[u1,y0],[u1,y1]]){const d=F.D+f+sl*(u-um);P.push(F.nx*d+F.nz*u,y,F.nz*d-F.nx*u);UV.push(u-ox,oy-y);CO.push(r,g,b);SW.push(k+a);}
    IX.push(n,n+1,n+2,n,n+2,n+3);cnt[k&3]++;nq++;const ar=(u1-u0)*(y1-y0);if(ar<0.04)sm[0]++;else if(ar<0.08)sm[1]++;};
  for(let fi=0;fi<FR.length;fi++){const F=FR[fi];if(!F.n)continue;const L=ORD.subarray(F.a,F.a+F.n);L.sort((a,b)=>U0[a]-U0[b]);
    /* the wall's own stretches along u: a strip never runs past the wall's end into the air */
    F.W.sort((a,b)=>a[0]-b[0]);const WS=[];for(const w of F.W){const l=WS[WS.length-1];if(l&&w[0]<l[1]+0.05){l[1]=Math.max(l[1],w[1]);}else WS.push([w[0],w[1]]);}
    const span=u=>{for(const w of WS)if(u>w[0]-0.05&&u<w[1]+0.05)return w;return null;};
    const uA=U0[L[0]],BN=new Map();for(const i of L)for(let b=Math.floor((U0[i]-uA)/2),e=Math.floor((U1[i]-uA)/2);b<=e;b++){let q=BN.get(b);if(!q)BN.set(b,q=[]);q.push(i);}
    const near=[];const gather=(u0,u1,y0,y1)=>{near.length=0;sid++;for(let b=Math.floor((u0-uA)/2),e=Math.floor((u1-uA)/2);b<=e;b++){const q=BN.get(b);if(!q)continue;for(const j of q){if(stamp[j]===sid||U1[j]<u0||U0[j]>u1||Y1[j]<y0||Y0[j]>y1)continue;stamp[j]=sid;near.push(j);}}return near;};
    const ov=(a0,a1,j)=>Math.min(a1,U1[j])-Math.max(a0,U0[j]);
    let seg=-1e9;
    for(const i of L){if(U0[i]>seg+20){flush();seg=U0[i];}
      const w=U1[i]-U0[i],h=Y1[i]-Y0[i],k=K[i];
      if(k===1){/* a pane: its head and jambs, as deep as the frame round it stands out */
        if(w*h<0.12)continue;let d=0.05;gather(U0[i]-0.12,U1[i]+0.12,Y0[i],Y1[i]+0.12);for(const j of near){if(K[j]!==0||F1[j]>0.6)continue;const side=(U1[j]<U0[i]+0.14||U0[j]>U1[i]-0.14)&&Math.min(Y1[j],Y1[i])-Math.max(Y0[j],Y0[i])>h*0.5,top=Y0[j]>Y1[i]-0.16&&ov(U0[i],U1[i],j)>w*0.6;if(side||top)d=Math.max(d,F1[j]-F1[i]);}
        d=clp(d,0.05,0.3);quad(F,F1[i]+0.02,U0[i],U1[i],Y0[i],Y1[i],U0[i],Y1[i],w,h,0.05+d*0.9,6,clp(0.26+d,0.28,0.5),TL[i],(U0[i]+U1[i])/2);continue;}
      const f1=F1[i];if(f1<0.06||F0[i]>0.95)continue;const aw=k===2;
      /* a tall piece against the wall: the halo either side of it */
      if(!aw&&h>1.4&&w<0.9&&f1>0.1&&F0[i]<0.08){const r=clp(f1*1.1,0.1,0.45),s=span((U0[i]+U1[i])/2);if(s)quad(F,0.008,Math.max(s[0],U0[i]-r),Math.min(s[1],U1[i]+r),Y0[i],Y1[i]+r*0.6,U0[i],Y1[i],w,h,r,3,0.4);}
      if(w<0.45||(f1<0.1&&h<0.08))continue;
      /* under it: how far it reaches out, with what stands on it (a cornice is built of several) */
      const yb=aw?Y1[i]-0.02:Y0[i];let e=f1,block=false;gather(U0[i],U1[i],yb-2.4,Y1[i]+0.4);
      if(!aw)for(const j of near){if(j===i||K[j]===1)continue;const o=ov(U0[i],U1[i],j);if(K[j]===0&&o>w*0.75&&Y1[j]>yb-0.03&&Y0[j]<yb-0.05&&F1[j]>f1-0.025){block=true;break;}
          if(o>w*0.6&&Y0[j]>=yb+0.02&&Y0[j]<Y1[i]+0.35&&F1[j]-0.5*(Y0[j]-yb)>e)e=F1[j]-0.5*(Y0[j]-yb);}
      if(block)continue;e=Math.min(e,1.2);
      const H=o=>aw?clp(1.5*o+0.5,0.6,2.2):clp(1.9*o+0.1,0.16,1.6),S=o=>aw?0.7:clp(0.52+0.9*o,0.54,0.8);const ui=(U0[i]+U1[i])/2,ti=TL[i];
      const hid=(u0,u1,y0,y1,f,me)=>{for(const j of near)if(j!==i&&j!==me&&K[j]!==2&&F1[j]>f+0.004&&F0[j]<f+0.4&&ov(u0,u1,j)>(u1-u0)*0.85&&Y1[j]>=y1-0.05&&Y0[j]<=y0+(y1-y0)*0.25)return true;return false;};
      {const hs=H(e),s=span((U0[i]+U1[i])/2);if(s&&e>=0.075&&!hid(U0[i],U1[i],yb-hs,yb,0.0,-1)){const m=Math.min(0.22*hs,0.25);let a=U0[i],b=U1[i];if(ti>1e-3)a=Math.max(a,ui-(f1-0.03)/ti);else if(ti<-1e-3)b=Math.min(b,ui-(f1-0.03)/ti);/* (a long ledge that runs into its wall throws no shade past there) */quad(F,0.008,Math.max(s[0],a-m),Math.min(s[1],b+m),yb-hs,yb,a,yb,b-a,hs,0,1,S(e));}}
      /* the rain a sill throws off runs down the wall from its two ends: only under a real window, down to the next ledge */
      if(!aw&&w<3.4&&h<0.4&&f1<0.4){let win=false,lo=yb-1.5;for(const j of near){if(K[j]===1){if(ov(U0[i],U1[i],j)>w*0.45&&Math.abs(Y0[j]-Y1[i])<0.22)win=true;}else if(j!==i&&K[j]===0&&F1[j]>0.045&&Y1[j]<yb-0.02&&ov(U0[i],U1[i],j)>w*0.4)lo=Math.max(lo,Y1[j]);}
        if(win&&yb-lo>0.45){const s=span((U0[i]+U1[i])/2),r=Math.abs(Math.sin(U0[i]*12.9898+yb*78.233)*43758.5453)%1;if(s)quad(F,0.012,Math.max(s[0],U0[i]-0.12),Math.min(s[1],U1[i]+0.12),lo,yb,U0[i],yb,w,1.5*(0.6+0.4*r),r,0,0.24+0.22*r);}}
      for(let q=0,n=near.length;q<n;q++){const j=near[q];if(j===i||K[j]===2)continue;const a0=Math.max(U0[i],U0[j]),a1=Math.min(U1[i],U1[j]),uj=(U0[j]+U1[j])/2,um=(a0+a1)/2,f=F1[j]+TL[j]*(um-uj),o=e+ti*(um-ui)-f;if(o<0.07||f<0.012||f>f1+ti*(um-ui)-0.035)continue;if(a1-a0<0.28||Y1[j]-Y0[j]<0.14)continue;
        const hs=H(o),yt=Math.min(yb,Y1[j]),y0=Math.max(Y0[j],yb-hs);if(yt-y0<0.05||yb-yt>hs*0.6||hid(a0,a1,y0,yt,f,j))continue;quad(F,f+(K[j]===1?0.022:0.007),a0,a1,y0,yt,U0[i],yb,w,hs,0,K[j]===1?5:1,K[j]===1?S(o)*0.6:S(o),TL[j],um);}}
    flush();if((fi&15)===15&&performance.now()-t1>12)await rest();}
  tw+=performance.now()-t1;SHM.st={pieces:N,high:SHM.hi|0,fronts:FR.length,strips:nq,small:sm,runs:cnt[0],ledges:cnt[1],panes:cnt[2],halos:cnt[3],ms:Math.round(tw),all:Math.round(performance.now()-t0)};console.info('[fronts] shade',JSON.stringify(SHM.st));}
const ID4=new THREE.Matrix4();
/* not marked transparent, so the batch is pooled with the solid ones (core.js POOL) and drawn after them (its order); the blending still multiplies */
export function shadeMat(){if(SHM.mat)return SHM.mat;const m=new THREE.MeshBasicMaterial({color:0xffffff,blending:THREE.MultiplyBlending,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  m.onBeforeCompile=sh=>{sh.uniforms.winN=C.GFU.winN;
    sh.vertexShader='attribute vec3 color;attribute float sway;varying vec4 vSh;varying vec2 vSu;varying vec3 vSw;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvSh=vec4(color,sway);vSu=uv;vSw=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader='uniform float winN;varying vec4 vSh;varying vec2 vSu;varying vec3 vSw;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
  float fd=1.0-smoothstep(52.0,84.0,distance(cameraPosition,vSw));if(fd<=0.0)discard;
  float k=floor(vSh.w+0.001),a=vSh.w-k,gl=step(3.5,k),x=vSu.x,y=vSu.y,s=0.0;k-=4.0*gl;
  if(k<0.5){/* the rain's runs under a sill: one from each end, a few thin ones between */float q=1.0-smoothstep(0.2,1.0,y/vSh.g),j=x*4.6+vSh.b*40.0,i=floor(j),h=mix(fract(sin(i*12.9898)*43758.5453),fract(sin((i+1.0)*12.9898)*43758.5453),smoothstep(0.0,1.0,fract(j)));
    float ed=min(abs(x-0.04),abs(x-vSh.r+0.04))+0.012*sin(y*9.0+vSh.b*20.0);s=a*q*(exp(-ed*ed/0.006)*0.95+0.7*smoothstep(0.5,1.0,h)*step(0.0,x)*step(x,vSh.r))*smoothstep(-0.01,0.08,y);}
  else if(k<1.5){/* under a ledge: densest in the crease, its ends opening as it falls */float p=1.0-clamp(y/vSh.g,0.0,1.0),e=0.015+0.32*max(y,0.0);s=a*(0.7*p*sqrt(p)+0.3*p*p*p*p)*smoothstep(-e,e,x)*smoothstep(-e,e,vSh.r-x)+0.16*exp(-max(y,0.0)/0.02)*step(0.0,x)*step(x,vSh.r);}
  else if(k<2.5){/* inside an opening: the head, then the jambs */float r=vSh.b;s=1.0-(1.0-a*exp(-y/(r*1.5)))*(1.0-0.62*a*exp(-x/r))*(1.0-0.62*a*exp(-(vSh.r-x)/r));}
  else{/* round a pier or a jamb */vec2 d=max(max(-vSu,vSu-vSh.rg),0.0);float r=vSh.b,q=length(d)/r;s=a*exp(-q*1.9)*(1.0-smoothstep(0.6,1.0,q));}
  s*=fd*mix(1.0,mix(1.0,0.2,winN),gl);
  s+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0;
  diffuseColor=vec4(1.0-s*vec3(1.0,0.985,0.95),1.0);`);};
  m.customProgramCacheKey=()=>'fshade3';m.visible=false;m.name='frontShade';SHM.mat=m;return m;}
/* just before the scene is drawn (world.js bakeTick) */
export function fronts56(){const on=tick56();if(on)sunTick();if(on&&FP.near&&FP.near.geometry!==FP.nearG){FP.nearG=FP.near.geometry;tagNear(FP.nearG);}if(SHM.mat)SHM.mat.visible=on>0.5&&!S.noShade56&&!S.noBakeAO;return on;}

// ---------------------------------------------------------------- checks
/* every program the material has: linked, and with no more than 16 samplers. A failure puts that material back as it was */
let SAMP=null;
function progsOK(m,tag){const p=renderer.properties.get(m);if(!p||!p.programs||!p.programs.size)return null;const gl=renderer.getContext();let ok=true,maxS=0,np=0;
  if(!SAMP)SAMP=new Set(['SAMPLER_2D','SAMPLER_3D','SAMPLER_CUBE','SAMPLER_2D_SHADOW','SAMPLER_2D_ARRAY','SAMPLER_2D_ARRAY_SHADOW','SAMPLER_CUBE_SHADOW','INT_SAMPLER_2D','INT_SAMPLER_3D','INT_SAMPLER_CUBE','INT_SAMPLER_2D_ARRAY',
    'UNSIGNED_INT_SAMPLER_2D','UNSIGNED_INT_SAMPLER_3D','UNSIGNED_INT_SAMPLER_CUBE','UNSIGNED_INT_SAMPLER_2D_ARRAY'].map(k=>gl[k]).filter(v=>v!==undefined));
  for(const [key,pr] of p.programs){const P=pr.program;if(!P||key.indexOf(tag)<0)continue;np++;if(!gl.getProgramParameter(P,gl.LINK_STATUS)){ok=false;continue;}
    let ns=0;const n=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const u=gl.getActiveUniform(P,i);if(u&&SAMP.has(u.type))ns+=u.size;}maxS=Math.max(maxS,ns);}
  return np?{ok:ok&&maxS<=16,samplers:maxS,programs:np}:null;}/* (only the programs with our patch in: none yet, ask again later) */
function check(){if(!FP.bad&&FP.facOK===null){const r=progsOK(FACM,'|fpbr1');if(r){FP.facOK=r;if(!r.ok){FP.bad=true;FACM.needsUpdate=true;console.warn('[facadepbr] facade program failed, put back',r);}}}
  if(FP.skins.length&&!FP.skinBad&&FP.skinOK===null){let r=null;for(const m of FP.skins){const q=progsOK(m,'|fpbs1');if(q){r=r||{ok:true,samplers:0,programs:0};r.ok=r.ok&&q.ok;r.samplers=Math.max(r.samplers,q.samplers);r.programs+=q.programs;}}
    if(r){FP.skinOK=r;if(!r.ok){FP.skinBad=true;for(const m of FP.skins)m.needsUpdate=true;console.warn('[facadepbr] skin program failed, put back',r);}}}
  if(FP.glass.length&&!FP.glBad&&FP.glOK===null&&FP.envH){let r=null;for(const m of FP.glass){const q=progsOK(m,'|gl1:'+FP.envH);if(q){r=r||{ok:true,samplers:0,programs:0};r.ok=r.ok&&q.ok;r.samplers=Math.max(r.samplers,q.samplers);r.programs+=q.programs;}}
    if(r){FP.glOK=r;if(!r.ok){FP.glBad=true;for(const m of FP.glass)m.needsUpdate=true;console.warn('[facadepbr] glass program failed, put back',r);}}}/* (2026-12-23, Step 2 realism: the shop windows' glass) */
  if(FP.kitMat&&!FP.kitBad&&FP.kitOK===null){const r=progsOK(FP.kitMat,'|kit1:'+FP.envH);if(r){FP.kitOK=r;if(!r.ok){FP.kitBad=true;FP.kitMat.needsUpdate=true;console.warn('[facadepbr] kit program failed, put back',r);}}}}

// ---------------------------------------------------------------- once a frame (pbr.js's tick)
let n=0;
export function facadeTick(){if(Q.low){FP.U.facPBR.value=0;FP.K.kitOn.value=0;FP.G.glOn.value=0;return;}/* (Graphics: Light chosen while playing: off at once) */n++;const ok=realOK(),hv=humanVision();
  FP.U.facPBR.value=ok&&!S.noFacadePBR&&hv?1:0;/* (a program that failed is rebuilt without the patch: the uniform then reaches nothing) */FP.K.kitOn.value=ok&&!FP.kitBad&&!S.noPBR&&hv?1:0;FP.G.glOn.value=ok&&!FP.glBad&&!S.noPBR&&hv?1:0;
  if(n%30===0){if(!FACM.userData.fpbr&&(FACM.userData.wash||n>1800))patchFacade();
    if(!PBR.envTex)envNow();const E=PBR.envTex&&PBR.envTex.mapping===THREE.CubeUVReflectionMapping?PBR.envTex:fallbackEnv();
    if(E&&FP.K.kitEnv.value!==E){FP.K.kitEnv.value=E;FP.envH=E.image&&E.image.height||0;if(FP.kitMat){FP.kitMat.needsUpdate=true;FP.kitOK=null;}for(const m of FP.glass)m.needsUpdate=true;FP.glOK=null;}
    if(!FP.skins.length&&FACM.userData.wash&&FP.skinTries<120){FP.skinTries++;patchSkins();}
    if(!FP.near){const o=scene.children.find(o=>o.name==='shopNearWindows');if(o){FP.near=o;glassHook([o.material]);FP.glOK=null;}}/* (second pass: the sharp panes near Miko, made by shopart.js the first time Miko comes near a shop) */
    if(!FP.kitMat&&FP.kitTries<240){FP.kitTries++;const m=findKitMat(FP.kitTries%10===0);if(m)patchKit(m);}
    check();}}
if(typeof window!=='undefined')window.__fpbr=FP;
