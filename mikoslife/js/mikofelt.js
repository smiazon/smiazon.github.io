// ============================================================================
//  MIKO — mikofelt: Miko in the felt pen set (felt2d.js; 2026-12-28, the owner: "a mix of pixelated and felt pen"). She is a real figure with bones and every pose of hers is made as she plays, so she has no sheet:
//  just before the picture is drawn she is drawn once, small (160 by 160, flat colours, how far each pixel is), from where the camera is, and a card at her place puts that on the grid with the pen's line and strokes,
//  each pixel at its true depth. Her own meshes stay for her shadow, the wet ground and the white looks (Nuit claire and the like, where she is as she always was); only the main picture leaves them out.
//  tick(on): every frame, from chars2d.js flatFlush.
// ============================================================================
import {THREE,scene,FLATU,SUNM} from './core.js';
import {FAIRLIT,FAIRGL} from './carnlights.js';
import {RMU,RMGL} from './roomclip.js';
import {FELT_INK} from './felt2d.js';
const N=160,NAMES=['miko-coat','miko-gloss','miko-glint'];let root=null,parts=[],eyes=[],card=null,rt=null,live=false;const T={value:0};
const U={tM:{value:null},uQ:{value:new THREE.Matrix4()},uH:{value:1},uG:{value:0.01},uFz:{value:new THREE.Vector2()},uT:T,uE:{value:[new THREE.Vector4(),new THREE.Vector4()]}};
const SC=new THREE.Scene();SC.matrixWorldAutoUpdate=false;SC.autoUpdate=false;const CAM=new THREE.PerspectiveCamera();CAM.matrixAutoUpdate=CAM.matrixWorldAutoUpdate=false;
/* flat: the colour of each corner, and how far it is */
const flat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide,blending:THREE.NoBlending});flat.onBeforeCompile=sh=>{sh.vertexShader='varying float vFar;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFar=-mvPosition.z;');sh.fragmentShader='varying float vFar;\n'+sh.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor=vec4(diffuseColor.rgb,vFar);');};flat.customProgramCacheKey=()=>'mikoFlat';SC.overrideMaterial=flat;
const lin=h=>'vec3('+[16,8,0].map(s=>Math.pow(((h>>s)&255)/255,2.2).toFixed(4)).join(',')+')';
/* her pens: fawn, a darker fawn, white, the eyes and nose */
const PENS=[0xe0b083,0xb58157,0xf4ede0,0x241a1e];
function make(){rt=new THREE.WebGLRenderTarget(N,N,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});U.tM.value=rt.texture;
  const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,FLATU,U,FAIRLIT,RMU,{uFF:SUNM.ff});
    sh.vertexShader='uniform mat4 uQ;uniform float uH;varying vec2 vP;varying vec3 vFair;\n'+sh.vertexShader.replace('#include <begin_vertex>','vP=position.xy*uH;vec3 transformed=(uQ*vec4(vP,0.,1.)).xyz;').replace('#include <beginnormal_vertex>','vec3 objectNormal;{vec2 h2=normalize(uQ[2].xz+vec2(1e-5));objectNormal=normalize(vec3(h2.x*0.62,0.6,h2.y*0.62));}').replace('#include <project_vertex>','#include <project_vertex>\nvFair=transformed;');
    sh.fragmentShader=`uniform float uFF;uniform sampler2D tM;uniform float uH,uG,uT,uBloom;uniform vec2 uFz;uniform vec4 uMode,uE[2];varying vec2 vP;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
`+FELT_INK+FAIRGL.pars+RMGL.pars+`vec4 mk(vec2 g){g+=${N/2}.;return g.x<0.||g.y<0.||g.x>=${N}.||g.y>=${N}.?vec4(0.):texelFetch(tM,ivec2(g),0);}
vec3 pen(vec3 c,out int k){vec3 l=sqrt(max(c,0.)),b;float d=1e9,e;k=0;
${PENS.map((h,i)=>`{vec3 q=sqrt(${lin(h)})-l;e=dot(q*q,vec3(1.,1.3,0.9));if(e<d){d=e;k=${i};b=${lin(h)};}}`).join('\n')}
/* the dark pen only for what is truly dark (her eyes, her nose): a shaded fold of the coat goes to the darker fawn */if(k==3&&max(l.r,max(l.g,l.b))>0.21){k=1;b=${lin(PENS[1])};}return b;}
#define INKO ${lin(0x5a3527)}
#define FOLD ${lin(0x8f5f3e)}
#define FOLDW ${lin(0xc9b49a)}
`+sh.fragmentShader.replace('#include <color_fragment>',`float fw=max(length(vec2(dFdx(vP.y),dFdy(vP.y))),1e-5),nr=smoothstep(0.42,0.2,fw/uG),tk=floor(uT*4.),wo=vn(vP*30.)-0.5,ink=0.,eye=0.;vec2 vQ=vP;if(nr>0.)vQ+=(vec2(vn(vP*52.+tk*3.7),vn(vP*52.+31.+tk*5.1))-0.5)*uG*0.75*nr;
vec2 ip=floor(vQ/uG+1e-3);vec4 c=mk(ip),n;float far=c.a;bool on=c.a>0.,ln=false,fold=false;vec3 fcol=vec3(0.),ic=INKO;int k=0,k2;
if(!on){for(int i=0;i<4;i++){n=mk(ip+(i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.)));if(n.a>0.){ln=true;far=far>0.?min(far,n.a):n.a;}}}
else{pen(c.rgb,k);/* a leg before the body: a line where the one behind begins (none on her face, where it boxed the muzzle in). (2026-12-29, the owner: "it has alot of black dots in her body and head from some angles": her own back, seen along it, falls away as fast as a leg stands before a belly. So only a step counts, not a slope: the pixel on the other side has to be level with this one, and a lone pixel is no line. In a darker fawn, never ink) */float jp=0.05;for(int i=0;i<2;i++)if(uE[i].z>0.&&length(vP-uE[i].xy)<0.13)jp=0.3;if(k!=3)for(int i=0;i<4;i++){vec2 d=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);n=mk(ip+d);if(n.a<=0.||c.a-n.a<jp)continue;vec4 o=mk(ip-d);if(o.a<=0.||abs(o.a-c.a)>(c.a-n.a)*0.35)continue;vec4 s1=mk(ip+d.yx),s2=mk(ip-d.yx),t1=mk(ip+d+d.yx),t2=mk(ip+d-d.yx);if(s1.a>0.&&t1.a>0.&&s1.a-t1.a>jp*0.8||s2.a>0.&&t2.a>0.&&s2.a-t2.a>jp*0.8)fold=true;}}
if(!on&&!ln){c=mk(floor((vP+(vec2(-0.45,0.3)+vec2(wo*1.9,-wo*1.3))*uG*1.7)/uG));if(c.a<=0.||nr<0.3)discard;vec3 q=pen(c.rgb,k);if(k==3)discard;far=c.a;fcol=felt(q,vP*1.7,fw*1.7,0.3,0.);}
else if(ln){fcol=INKO;ink=1.;}
else{vec3 q=pen(c.rgb,k);if(fold)q=k==2?FOLDW:FOLD;if(k!=3&&nr>0.){n=mk(floor((vP+(vec2(-0.45,0.3)+vec2(wo*1.9,-wo*1.3))*uG*0.8)/uG));if(n.a>0.){vec3 q2=pen(n.rgb,k2);if(k2!=3&&!fold)q=q2;}else if(!fold)q=PAPER;}
  if(k==3){fcol=vec3(0.022,0.014,0.022);ic=fcol;ink=1.;}else fcol=felt(q,vP*1.7,fw*1.7,0.3,0.);if(c.r>0.97&&c.g>0.97&&c.b>0.97){fcol=vec3(0.9);eye=1.;ink=0.;}}
/* her eyes, as everybody's: two dark pixels by three with a light in each, a line when shut */
if(on)for(int i=0;i<2;i++){vec4 E=uE[i];if(E.w<0.||mk(floor(E.xy/uG)).a<E.z-0.022)continue;bool sm=uG<0.012;vec2 z=sm?vec2(2.,3.):vec2(1.),q=ip-floor(E.xy/uG-0.5*(z-1.)+1e-3);if(uG>0.034)continue;if(sm&&!ln&&k!=3&&ink<0.5&&eye<0.5&&q.x>-1.5&&q.y>-1.5&&q.x<z.x+0.5&&q.y<z.y+0.5)fcol=mix(${lin(PENS[0])},PAPER,0.35);/* (a plain ring of coat round it, no strokes: the eye stands out) */if(q.x<-0.5||q.y<-0.5||q.x>z.x-0.5||q.y>z.y-0.5)continue;
  if(E.w<0.4&&sm&&abs(q.y-1.)>0.5)continue;if(sm&&E.w>=0.4&&q.y>1.5&&q.x<0.5){fcol=vec3(0.9);eye=1.;ink=0.;}else{fcol=vec3(0.022,0.014,0.022);ic=fcol;ink=1.;}}
/* (2026-12-29, the black dots) how deep a pixel is: as deep as the deepest of hers beside it. The looks ask whether her true, smooth surface is what is seen here (core.js fig); a step of eight millimetres standing a hair before it said no, and dog vision inked a black dot there. At her edge, by the ground, nothing changes */if(on){float dp=0.;for(int i=0;i<8;i++){vec2 d=i<4?(i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.)):(i==4?vec2(1.,1.):i==5?vec2(-1.,1.):i==6?vec2(1.,-1.):vec2(-1.,-1.));dp=max(dp,mk(ip+d).a-c.a);}far=c.a+clamp(dp*1.25,0.,0.09)+0.004;}
gl_FragDepth=clamp((uFz.x*-far+uFz.y)/far*0.5+0.5,0.,1.);diffuseColor.rgb=min(fcol,vec3(0.8));`)
      .replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing','true')).replace('#include <emissivemap_fragment>',FAIRGL.add).replace('#include <emissivemap_fragment>',RMGL.flat)
      .replace('#include <opaque_fragment>',`outgoingLight=mix(diffuseColor.rgb*0.85,outgoingLight,uMode.y);outgoingLight=max(outgoingLight,diffuseColor.rgb*mix(0.3,0.72,eye));
if(ink>0.5)outgoingLight=ic*(0.35+0.65*clamp(dot(outgoingLight,vec3(0.33))/0.02,0.,1.5));
{float bc=mix(0.58,0.95,uBloom),k0=bc*0.7,m=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));if(m>k0)outgoingLight*=(k0+(bc-k0)*(1.-exp(-(m-k0)/(bc-k0))))/m;}
#include <opaque_fragment>`).replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=uRmOn>0.5?1.:-18.4;')/* (the mark of core.js bldL, as the water writes it: most of the shade laid on by depth is given back, so she is one flat colour, not dented at every fold; a house's shade still dims her a little) */;};
  m.customProgramCacheKey=()=>'mikoFelt'+import.meta.url;card=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);card.name='miko-felt';card.frustumCulled=false;card.matrixAutoUpdate=false;card.castShadow=card.receiveShadow=false;card.userData.noTiny=card.userData.noFig=card.userData.portalKeep=true;card.onBeforeRender=draw;scene.add(card);}
const _c=new THREE.Vector3(),_e=new THREE.Vector3(),_q=new THREE.Vector2(),_col=new THREE.Color(),_m=new THREE.Matrix4();let busy=false;
/* once for every camera that looks at the town: her small picture */
function draw(r,s,cam){if(s.overrideMaterial||busy||!cam.isPerspectiveCamera){U.uH.value=0;return;}const e=root.matrixWorld.elements;_c.set(e[12],e[13]+0.36,e[14]).applyMatrix4(cam.matrixWorldInverse);const z=-_c.z;if(z<0.25){U.uH.value=0;return;}
  /* a pixel of hers is eight millimetres; far off, two of the picture's at the least */
  const PR=r.getRenderTarget(),h=PR?PR.height:r.getDrawingBufferSize(_q).y,px=cam.projectionMatrix.elements[5]*h*0.5/z;let g=0.008;while(g*px<2.2&&g<0.16)g*=2;
  const H=N/2*g,n=Math.max(0.02,Math.min(z-0.2,z-1.1>0?z-1.1:0.05)),f=z+1.4,k=n/z;U.uH.value=H;U.uG.value=g;U.uQ.value.copy(cam.matrixWorld).multiply(_m.makeTranslation(_c.x,_c.y,_c.z));U.uFz.value.set(cam.projectionMatrix.elements[10],cam.projectionMatrix.elements[14]);
  for(let i=0;i<2;i++){const v=U.uE.value[i],o=eyes[i];if(!o){v.w=-1;continue;}_e.copy(o.position).applyMatrix4(o.parent.matrixWorld).applyMatrix4(cam.matrixWorldInverse);const q=z/-_e.z;v.set(_e.x*q-_c.x,_e.y*q-_c.y,-_e.z,Math.max(0,(o.scale.y/0.0085-0.12)/0.88));}
  CAM.matrixWorld.copy(cam.matrixWorld);CAM.matrixWorldInverse.copy(cam.matrixWorldInverse);CAM.projectionMatrix.makePerspective((_c.x-H)*k,(_c.x+H)*k,(_c.y+H)*k,(_c.y-H)*k,n,f);CAM.projectionMatrixInverse.copy(CAM.projectionMatrix).invert();CAM.layers.enableAll();
  busy=true;const face=r.getActiveCubeFace(),lv=r.getActiveMipmapLevel(),su=r.shadowMap.autoUpdate,ac=r.autoClear,ca=r.getClearAlpha();r.getClearColor(_col);r.shadowMap.autoUpdate=false;r.autoClear=false;SC.children=parts.filter(o=>o.visible);
  try{r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(SC,CAM);}finally{SC.children=[];r.setClearColor(_col,ca);r.autoClear=ac;r.shadowMap.autoUpdate=su;r.setRenderTarget(PR,face,lv);busy=false;}}
function find(){root=null;for(const o of scene.children)if(o.name==='miko'){root=o;break;}parts=[];eyes=[];if(!root)return false;root.traverse(o=>{if(Math.abs(Math.abs(o.position.x)-0.0225)<1e-6&&Math.abs(o.position.y-0.0318)<1e-6)eyes.push(o);/* (miko.js D.eyes: their height says how open) */if(NAMES.includes(o.name))parts.push(o);});for(const o of parts)if(!o.geometry.attributes.color){const n=o.geometry.attributes.position.count;o.geometry.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(n*3).fill(255),3,true));}return parts.length>1;}
export function tick(on){on=on&&FLATU.uMode.value.x<0.5;if(on&&(!root||root.parent!==scene)&&!find())on=false;if(on&&!card)make();if(card)card.visible=on&&root.visible;T.value=(performance.now()/1000)%3600;if(on===live)return;live=on;for(const o of parts)on?o.layers.disable(0):o.layers.enable(0);}
export const state=()=>({live,root,parts,card,rt,U});
