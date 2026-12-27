// ============================================================================
//  NATURE LIGHT (2026-12-21, the owner: "perfect the nature vibe": volumetric light through the trees, soft shadows, global illumination)
//  - THE TREES' SHADE MAP: every tree round the view drawn from above as the shade its crown and trunk throw on the ground along the sun:
//    one instanced draw into a small target, redrawn as the camera walks on or the sun moves. The compositor reads it (core.js natL): the
//    leaf shade with its sun flecks on the lawns, the paths, the benches and whoever passes under a tree.
//  - THE SUN for the shafts and the shade (core.js rayMat, natL): its colour, warm at the golden hour; its strength, the clouds taking it.
//  - THE BOUNCE: a sunlit lawn round Miko lends the light from below (the hemisphere's ground colour) a green cast, sunlit stone a warm one,
//    so the undersides of the crowns, the trunks, the walls by a park and the people in it take the ground's colour. The sky's cool fill in
//    the shade is natL's.
//  S.noNat: all of it off (the shade map, the shafts, the bounce)
// ============================================================================
import {THREE,S,Q,renderer,camera,hemi,NATU,NATL,VIBE} from './core.js';
import {TREES,surfaceAt} from './world.js';

const RES=Q.gfx==='balanced'?512:1024,SIZE=200,HALF=SIZE/2,MAXN=1800,LEAN=3.2;/* the map: 200 m a side (0.2 m a texel, 2026-12-22: at 0.39 a trunk's shade came out in steps) round a point ahead of the camera; the sun's lean held to 3.2 (shade at most 3.2 times as long as the tree is high) */
const rt=new THREE.WebGLRenderTarget(RES,RES,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false});
rt.texture.name='natCanopy';
/* per tree: aT (x, z, its ground + 100, its crown's reach), aH (the crown's foot and top above the ground, a seed, how dense) */
const geo=new THREE.InstancedBufferGeometry();{const pg=new THREE.PlaneGeometry(2,2);geo.setIndex(pg.index);geo.setAttribute('position',pg.attributes.position);}
const aT=new THREE.InstancedBufferAttribute(new Float32Array(MAXN*4),4),aH=new THREE.InstancedBufferAttribute(new Float32Array(MAXN*4),4);
aT.setUsage(THREE.DynamicDrawUsage);aH.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('aT',aT);geo.setAttribute('aH',aH);geo.instanceCount=0;
const mat=new THREE.ShaderMaterial({uniforms:{uB:{value:new THREE.Vector4()},uS:{value:new THREE.Vector2()}},depthTest:false,depthWrite:false,transparent:true,
  blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
  vertexShader:`attribute vec4 aT,aH;uniform vec4 uB;uniform vec2 uS;varying vec2 vW;varying vec4 vT,vH;
  void main(){vT=aT;vH=aH;float hc=(aH.x+aH.y)*0.5,hv=(aH.y-aH.x)*0.5,sL=length(uS);vec2 S=aT.xy-uS*hc,T2=aT.xy-uS*aH.x;float a=sqrt(aT.w*aT.w+hv*hv*sL*sL)+0.8;
    vec2 lo=min(min(aT.xy-0.8,S-a),T2-0.8),hi=max(max(aT.xy+0.8,S+a),T2+0.8);vec2 w=mix(lo,hi,position.xy*0.5+0.5);vW=w;gl_Position=vec4((w-uB.xy)*uB.z*2.0-1.0,0.0,1.0);}`,
  fragmentShader:`uniform vec2 uS;varying vec2 vW;varying vec4 vT,vH;
  float h21(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  void main(){float hc=(vH.x+vH.y)*0.5,hv=(vH.y-vH.x)*0.5,sL=length(uS);vec2 sd=sL>1e-3?uS/sL:vec2(1.0,0.0),S=vT.xy-uS*hc,d=vW-S;
    float al=dot(d,sd);vec2 pe=d-sd*al;float R=vT.w,A=sqrt(R*R+hv*hv*sL*sL),e=length(vec2(al/A,length(pe)/R));/* (the crown's shade: an ellipse drawn out along the sun) */
    float cov=(1.0-smoothstep(0.5,1.0,e))*vH.w*(0.7+0.3*vn(vW*0.5+vH.z*17.0));/* (and gaps between its clumps of branches) */
    vec2 T0=vT.xy,ba=-uS*vH.x;float t=clamp(dot(vW-T0,ba)/max(dot(ba,ba),1e-4),0.0,1.0),td=length(vW-T0-ba*t),tw=max(0.22,R*0.06),tr=(1.0-smoothstep(tw,tw+0.3,td))*0.9;/* (the trunk's: a band from its foot to the crown) */
    float soft=clamp(length(vW-T0)/(R+hc*sL*0.6+1.0),0.0,1.0);/* (crisp by the trunk, soft far out: the leaves there are high over the ground) */
    if(cov<0.003&&tr<0.003)discard;gl_FragColor=vec4(cov,vT.z,1.0-soft,tr);}`});/* (g: the ground + 100, from aT) */
const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;const cScene=new THREE.Scene();cScene.add(mesh);cScene.matrixWorldAutoUpdate=false;
const cCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const M={cx:1e9,cz:1e9,sx:0,sz:0,n:-1,t:0,ok:false};
const _cc=new THREE.Color(),_f=new THREE.Vector3(),_s=new THREE.Vector3();

/* a tree's crown from its mapped size (the same rules realtrees.js and actors.js draw it by): its height, reach, foot and top */
function crown(t,o){const ty=t.t|0,h0=t.h||6,H=ty===1?h0:Math.max(4,h0*1.18),r0=t.r||H*0.3;
  o.R=ty===2?Math.min(r0,0.16*H):Math.max(0.9,Math.min(r0*1.05,0.42*H));o.cb=H*(ty===1?0.1:ty===2?0.15:0.3);o.ct=H*0.95;o.d=ty===1?0.95:ty===2?0.85:0.9;return o;}
const CR={R:0,cb:0,ct:0,d:0};
function fill(cx,cz,lx,lz){const L=Math.hypot(lx,lz);let n=0;const A=aT.array,B=aH.array;
  for(let i=0;i<TREES.length&&n<MAXN;i++){const t=TREES[i];if(!t||t.gone)continue;crown(t,CR);const ext=CR.R+(CR.cb+CR.ct)*0.5*L+2;
    if(t.x<cx-HALF-ext||t.x>cx+HALF+ext||t.z<cz-HALF-ext||t.z>cz+HALF+ext)continue;
    const o=n*4;A[o]=t.x;A[o+1]=t.z;A[o+2]=(t.y||0)+100;A[o+3]=CR.R;B[o]=CR.cb;B[o+1]=CR.ct;B[o+2]=((t.x*7.31+t.z*3.17)%97)/97;B[o+3]=CR.d;n++;}
  geo.instanceCount=n;aT.needsUpdate=true;aH.needsUpdate=true;return n;}
function draw(){const prev=renderer.getRenderTarget(),ca=renderer.getClearAlpha(),ac=renderer.autoClear;renderer.getClearColor(_cc);
  renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.clear(true,false,false);if(geo.instanceCount>0){renderer.autoClear=false;renderer.render(cScene,cCam);renderer.autoClear=ac;}
  renderer.setClearColor(_cc,ca);renderer.setRenderTarget(prev);}
/* before each frame: the map follows the camera (a point 60 m ahead of it) and the sun; redrawn when either has moved enough, or every 3 s */
function pre(){const N=NATU;if(N.natC.value.w<0.004||N.natK.value.x<0.001||camera.position.y>90){N.natS.value.w=0;return;}
  camera.getWorldDirection(_f);_f.y=0;if(_f.lengthSq()<1e-6)_f.set(0,0,-1);_f.normalize();
  const cx=Math.round((camera.position.x+_f.x*60)/4)*4,cz=Math.round((camera.position.z+_f.z*60)/4)*4,lx=N.natS.value.x,lz=N.natS.value.y,now=performance.now();
  if(!M.ok||Math.hypot(cx-M.cx,cz-M.cz)>15||Math.abs(lx-M.sx)+Math.abs(lz-M.sz)>0.03||TREES.length!==M.n||now-M.t>3000){
    M.cx=cx;M.cz=cz;M.sx=lx;M.sz=lz;M.n=TREES.length;M.t=now;const x0=cx-HALF,z0=cz-HALF;mat.uniforms.uB.value.set(x0,z0,1/SIZE,0);mat.uniforms.uS.value.set(lx,lz);
    fill(cx,cz,lx,lz);draw();N.canB.value.set(x0,z0,1/SIZE,0);N.tCan.value=rt.texture;M.ok=true;}
  N.natS.value.w=M.ok?1:0;}
/* the bounce: what the ground round the camera is (a few points on two rings, twice a second), eased */
const GB={g:0,s:0,t:0,clr:1},HG0=new THREE.Color(),G_GRASS=new THREE.Color(0.8,1.22,0.68),G_STONE=new THREE.Color(1.12,1.0,0.86);
function ring(){const cx=camera.position.x+_f.x*5,cz=camera.position.z+_f.z*5;let g=0,s=0,n=0;
  for(const r of [4,11,20])for(let k=0;k<8;k++){const a=k/8*Math.PI*2+r;const w=surfaceAt(cx+Math.cos(a)*r,cz+Math.sin(a)*r);n++;if(w==='grass')g++;else if(w==='soil')g+=0.5;else if(w==='stone'||w==='hard')s++;}
  return [g/n,s/n];}
function tod(T,sun){const N=NATU,ind=S.indoor&&!S.vibeOut;
  if(S.noNat||ind||Q.low){N.natC.value.w=0;N.natS.value.w=0;N.natS.value.z=0;return;}
  const wx=VIBE.snow?'snow':VIBE.rain?'rain':(S.weather||'clear');GB.clr+=((wx==='clear'?1:wx==='cloudy'?0.3:wx==='snow'?0.35:0.12)-GB.clr)*0.02;/* (the clouds take the sun: the shafts and the leaf shade go with it) */
  _s.copy(sun.position).normalize();const up=Math.min(1,Math.max(0,(_s.y-0.015)/0.12)),k=up*GB.clr*(sun.intensity>0?1:0);
  const g=Math.min(1,T.g*1.4),st=(0.42+0.58*g)*k,mx=Math.max(sun.color.r,sun.color.g,sun.color.b,1e-3);/* (the shafts: full and warm low in the sky, soft at noon) */
  N.natC.value.set(sun.color.r/mx*st,sun.color.g/mx*st,sun.color.b/mx*st,k);
  let lx=_s.x/Math.max(_s.y,0.05),lz=_s.z/Math.max(_s.y,0.05);const ll=Math.hypot(lx,lz);if(ll>LEAN){lx*=LEAN/ll;lz*=LEAN/ll;}N.natS.value.x=lx;N.natS.value.y=lz;
  const now=performance.now();if(now>GB.t){GB.t=now+500;const [gg,ss]=ring();GB.tg=gg;GB.ts=ss;}GB.g+=((GB.tg||0)-GB.g)*0.03;GB.s+=((GB.ts||0)-GB.s)*0.03;
  if(k>0.01){const b=k*Math.min(1,T.d+T.g);HG0.copy(hemi.groundColor);hemi.groundColor.multiply(_cc.setRGB(1,1,1).lerp(G_GRASS,GB.g*b*0.85).lerp(G_STONE,GB.s*b*0.5)).multiplyScalar(1+0.25*b*Math.max(GB.g,GB.s*0.6));}}
if(!Q.low){NATL.pre=pre;NATL.tod=tod;}
export const natDebug={M,GB,rt};
