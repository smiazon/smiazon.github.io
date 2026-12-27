// SILO 5: light. The flashlight, the moon, the neon sign, dying lamps, the things that glow, and everything they bounce off.
import { THREE, S, OPT, V, Q, qE, rand, clamp, lerp, sstep, damp, drift, scene, cam, renderer, HF, rt, pass, blit, rtHDR, onResize } from './core.js';
import { N, CELL, TH, g, distTex, wallTex, hit, ceilAt, inside } from './grid.js';
/** What the current floor says about its light. */
export const LV={layer:new THREE.Vector2(.35,.85),haze:1,alb:{wall:[.21,.195,.155],low:[.082,.112,.092],floor:[.105,.1,.09],ceil:[.15,.14,.115]},wins:[],lamps:[]};
/* ============================ lights ============================ */
export const torch=new THREE.SpotLight(0xfff1dc,0,30,.86,1,2);torch.castShadow=true;torch.shadow.mapSize.set(2048,2048);torch.shadow.camera.near=.12;torch.shadow.camera.far=30;torch.shadow.bias=-.0006;torch.shadow.normalBias=.012;torch.shadow.radius=2.5;
{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),im=x.createImageData(256,256);
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){const u=(i-127.5)/128,v=(j-127.5)/128,r=Math.hypot(u,v),a=Math.atan2(v,u);
  let l=.05*(1-sstep(.35,1,r))+.055*(1-sstep(.5,.62,r))+.27*Math.exp(-r*r*11)+.6*Math.exp(-r*r*80);l*=1+.05*Math.sin(r*46)+.04*Math.sin(a*3+r*7);l=clamp(l);const k=(j*256+i)*4,s=255*Math.pow(l,1/2.2);im.data[k]=s;im.data[k+1]=s*(1-.03*r);im.data[k+2]=s*(1-.1*r);im.data[k+3]=255}
 x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;torch.map=t}
scene.add(torch,torch.target);
export const amb=new THREE.HemisphereLight(0x9fb4c8,0x40382e,.004);scene.add(amb);
export const lampPool=[0,1].map(()=>{const l=new THREE.SpotLight(0xffd9a0,0,9,1.12,.9,2);l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.camera.near=.1;l.shadow.bias=-.002;l.shadow.normalBias=.02;scene.add(l,l.target);return l});
// dust hanging in the beam
export const dust=(()=>{const n=520,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),s=new Float32Array(n);for(let i=0;i<n;i++){p[i*3]=rand(5);p[i*3+1]=rand(5);p[i*3+2]=rand(5);s[i]=rand(.4,1)}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aS',new THREE.BufferAttribute(s,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uC:{value:V()},uL:{value:V()},uD:{value:V()},uI:{value:0},uH:{value:900}},
 vertexShader:`attribute float aS;uniform float uT,uH,uI;uniform vec3 uC,uL,uD;varying float vL;
 void main(){vec3 p=position+vec3(sin(uT*.13+position.y*3.),.35*sin(uT*.1+position.x*4.)-uT*.012,cos(uT*.11+position.z*3.))*.22;p=mod(p-uC+2.5,5.)-2.5+uC;
 vec3 l=p-uL;float d=length(l);float c=dot(l/d,uD);vL=uI*aS*smoothstep(.86,.985,c)/(1.+d*d*1.2)*smoothstep(.15,.5,d);
 vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uH*.0016*aS/max(-v.z,.1),1.,7.);}`,
 fragmentShader:`varying float vL;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.95,.85)*vL*smoothstep(.5,.1,r)*.05,1.);}`});
 const o=new THREE.Points(g,m);o.frustumCulled=false;scene.add(o);return o})();

// moonlight and the sign: parallel light through the windows, each with its own shadow of the frames
const far=(c,size)=>{const l=new THREE.DirectionalLight(c,0),s=l.shadow;l.castShadow=true;s.mapSize.set(size,size);const k=s.camera;k.left=k.bottom=-27;k.right=k.top=27;k.near=1;k.far=130;s.bias=-.0012;s.normalBias=.03;s.radius=1.6;s.autoUpdate=false;l.target.position.set(N*CELL/2,2,N*CELL/2);l.visible=false;scene.add(l,l.target);l.dir=V(0,-1,0);
  l.aim=d=>{l.dir.copy(d).normalize();l.position.copy(l.target.position).addScaledVector(l.dir,-65);l.updateMatrixWorld();l.target.updateMatrixWorld();s.needsUpdate=true};return l};
export const moon=far(0xa9c4ff,2048),red=far(0xff1a10,1024);
export const GLOWS=[0,1].map(()=>{const l=new THREE.PointLight(0x3a8cff,0,9,1.6);l.visible=false;scene.add(l);return l}); // bodies and barrels that shine by themselves
export const headlamp=new THREE.SpotLight(0xffe2b0,0,24,.42,.7,1.8);headlamp.castShadow=true;headlamp.shadow.mapSize.set(1024,1024);headlamp.shadow.camera.near=.2;headlamp.shadow.bias=-.001;headlamp.shadow.normalBias=.02;headlamp.visible=false;scene.add(headlamp,headlamp.target);
/* ============================ bounced light ============================ */
// Every frame rays leave the flashlight and lamps, land on walls, floor, ceiling or the monster, and turn those spots
// into small coloured lights (then bounce once more). A grid of probes through the whole maze gathers them, with walls
// blocking the way, and every surface reads its indirect light from the probes around it.
export const PG=N*4,PL=4,NV=196,vplData=new Float32Array(NV*3*4),vplTex=new THREE.DataTexture(vplData,NV,3,THREE.RGBAFormat,THREE.FloatType);
const mkP=()=>new THREE.WebGLRenderTarget(PG,PG*PL,{count:3,type:HF,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
let rtP=[mkP(),mkP()];
export const GIU={uLY:{value:LV.layer},uGR:{value:null},uGG:{value:null},uGB:{value:null},uWall:{value:wallTex},uIV:{value:cam.matrixWorld},uGI:{value:1},uBody:{value:Array.from({length:16},()=>new THREE.Vector4(0,-9,0,.1))}};
const mProbe=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',depthTest:false,depthWrite:false,
 uniforms:{uLY:{value:LV.layer},tV:{value:vplTex},tDist:{value:distTex},pR:{value:null},pG:{value:null},pB:{value:null},uK:{value:1},uM:{value:new THREE.Vector4()},uN:{value:NV}},
 fragmentShader:`precision highp sampler2D;uniform sampler2D tV,tDist,pR,pG,pB;uniform float uK;uniform vec2 uLY;uniform vec4 uM;uniform int uN;
 layout(location=0) out vec4 oR;layout(location=1) out vec4 oG;layout(location=2) out vec4 oB;
 float dst(vec2 p){return texture(tDist,p/${(N*CELL).toFixed(3)}).r;}
 float vis(vec2 a,vec2 b){vec2 d=b-a;float L=length(d);d/=max(L,1e-4);float t=.06,v=1.;for(int i=0;i<12;i++){if(t>L-.1)break;float s=dst(a+d*t);if(s<.03)return 0.;t+=max(s*.92,.07);}
  vec2 m=uM.xy-a;float h=clamp(dot(m,d),0.,L);float q=length(m-d*h);return v*mix(.35,1.,smoothstep(.12,.42,q+(h<.05||h>L-.05?.3:0.)));}
 void main(){ivec2 c=ivec2(gl_FragCoord.xy);int k=c.y/${PG};vec3 p=vec3((float(c.x)+.5)*${(CELL/4).toFixed(4)},uLY.x+uLY.y*float(k),(float(c.y-k*${PG})+.5)*${(CELL/4).toFixed(4)});
  vec4 r=vec4(0.),g=r,b=r;
  for(int i=0;i<uN;i++){vec4 a=texelFetch(tV,ivec2(i,0),0);if(a.w<.5)continue;vec3 d=a.xyz-p;float q=dot(d,d);if(q>140.)continue;vec3 n=texelFetch(tV,ivec2(i,1),0).xyz,w=d/sqrt(q+1e-5);float cs=dot(n,-w);if(cs<=0.)continue;
   vec3 e=texelFetch(tV,ivec2(i,2),0).rgb*cs/(q+.22);if(e.r+e.g+e.b<2e-5)continue;e*=vis(p.xz,a.xz);vec4 s=vec4(1.,w);r+=e.r*s;g+=e.g*s;b+=e.b*s;}
  oR=mix(texelFetch(pR,c,0),r,uK);oG=mix(texelFetch(pG,c,0),g,uK);oB=mix(texelFetch(pB,c,0),b,uK);}`});
const GI_GLSL=`uniform highp sampler2D uGR,uGG,uGB;uniform sampler2D uWall;uniform mat4 uIV;uniform float uGI;uniform vec4 uBody[16];uniform vec2 uLY;
 vec3 giE(vec3 P,vec3 n){vec3 q=P+n*.13;vec2 g=q.xz/${(CELL/4).toFixed(4)}-.5;vec2 i0=floor(g),f=g-i0;
  ivec2 cl=ivec2(clamp(floor(q.xz/${CELL.toFixed(3)}),0.,${(N-1).toFixed(1)}));
  ivec2 I=ivec2(i0);
  if((I.x&3)==3){ivec2 w=ivec2((I.x+1)/4,cl.y);if(I.x<0||texelFetch(uWall,w,0).r>.5)f.x=q.x<float(w.x)*${CELL.toFixed(3)}?0.:1.;}
  if((I.y&3)==3){ivec2 w=ivec2(cl.x,(I.y+1)/4);if(I.y<0||texelFetch(uWall,w,0).g>.5)f.y=q.z<float(w.y)*${CELL.toFixed(3)}?0.:1.;}
  float yk=clamp((q.y-uLY.x)/uLY.y,0.,${(PL-1.001).toFixed(3)});int k=int(yk);float fy=yk-float(k);
  vec4 r=vec4(0.),gg=r,b=r;
  for(int j=0;j<8;j++){ivec3 o=ivec3(j&1,j>>1&1,j>>2);float w=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)*(o.z==1?fy:1.-fy);if(w<.002)continue;
   ivec2 t=clamp(I+o.xy,ivec2(0),ivec2(${PG-1}));t.y+=${PG}*(k+o.z);r+=w*texelFetch(uGR,t,0);gg+=w*texelFetch(uGG,t,0);b+=w*texelFetch(uGB,t,0);}
  vec4 e=vec4(.25,.5*n);vec3 c=max(vec3(dot(r,e),dot(gg,e),dot(b,e)),vec3(r.x,gg.x,b.x)*.03);
  float oc=1.;for(int j=0;j<16;j++){vec3 d=uBody[j].xyz-P;float l=length(d),R=uBody[j].w;if(l<R*1.25)continue;oc*=1.-.9*clamp(dot(n,d/l),0.,1.)*min(1.,R*R/(l*l))*smoothstep(R*7.,R*2.,l);}
  return c*uGI*oc;}`;
export function gi(m,key){const own=Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')?m.onBeforeCompile:null;
  m.onBeforeCompile=(s,r)=>{if(own)own.call(m,s,r);Object.assign(s.uniforms,GIU);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GI_GLSL).replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n{vec3 wp=(uIV*vec4(-vViewPosition,1.)).xyz,wn=normalize((uIV*vec4(normal,0.)).xyz);irradiance+=giE(wp,wn);}')};
  m.customProgramCacheKey=()=>'gi-'+key;return m}
// flashlight rays, equal energy each
const cookieL=r=>clamp(.05*(1-sstep(.35,1,r))+.055*(1-sstep(.5,.62,r))+.27*Math.exp(-r*r*11)+.6*Math.exp(-r*r*80)),TR=48;let coneE=0;
const coneR=(()=>{const A=.86,n=400,c=[0];for(let i=0;i<n;i++){const r=(i+.5)/n,th=Math.atan(r*Math.tan(A)),dth=(Math.tan(A)/n)*Math.cos(th)**2;c.push(c[i]+cookieL(r)*sstep(Math.cos(A),1,Math.cos(th))*2*Math.PI*Math.sin(th)*dth)}coneE=c[n];
  return Array.from({length:TR},(_,i)=>{const u=(i+.5)/TR*coneE;let k=0;while(c[k+1]<u)k++;return (k+(u-c[k])/(c[k+1]-c[k]))/n})})();
const hemi=Array.from({length:TR},(_,i)=>{const u=(i*.754877+.3)%1,v=(i*.56984+.7)%1,r=Math.sqrt(u);return[r*Math.cos(6.283*v),Math.sqrt(1-u),r*Math.sin(6.283*v)]});
export function castRay(o,d,max=24){ // walls, floor, stepped ceiling, monster
  let t=max*hit(o.x,o.z,o.x+d.x*max,o.z+d.z*max),n=null,al=LV.alb.wall;const w=t<max;
  if(w){const x=o.x+d.x*t,z=o.z+d.z*t,y=o.y+d.y*t,fx=Math.abs((x/CELL)-Math.round(x/CELL))*CELL,fz=Math.abs((z/CELL)-Math.round(z/CELL))*CELL;n=Math.abs(fx-TH/2)<Math.abs(fz-TH/2)?[-Math.sign(d.x),0,0]:[0,0,-Math.sign(d.z)];if(y<1.2)al=LV.alb.low}
  if(d.y<0&&o.y/-d.y<t){t=o.y/-d.y;n=[0,1,0];al=LV.alb.floor;if(!inside(Math.floor((o.x+d.x*t)/CELL),Math.floor((o.z+d.z*t)/CELL)))return null}
  {for(let s=.25;s<t;s+=.35){const x=o.x+d.x*s,z=o.z+d.z*s,y=o.y+d.y*s,c=ceilAt(x,z);if(y>c){const y0=o.y+d.y*(s-.35);if(y0<=c&&d.y>0){t=(c-o.y)/d.y;n=[0,-1,0]}else{t=s-.17;n=Math.abs(d.x)>Math.abs(d.z)?[-Math.sign(d.x),0,0]:[0,0,-Math.sign(d.z)]}al=LV.alb.ceil;break}}}
  for(const A of S.bodies){const mx=A.x-o.x,mz=A.z-o.z,L=Math.hypot(d.x,d.z);if(L>.05){const h=(mx*d.x+mz*d.z)/(L*L),q=Math.hypot(mx-d.x*h,mz-d.z*h),y=o.y+d.y*h;if(h>.4&&h<t&&q<.2&&y<A.top&&y>.1){t=h-.2;n=[-d.x/L,0,-d.z/L];al=[.05,.045,.038]}}}
  return n&&t>0?{p:V(o.x+d.x*t+n[0]*.06,o.y+d.y*t+n[1]*.06,o.z+d.z*t+n[2]*.06),n,al}:null}
let vn_=0;const setV=(h,f)=>{const i=vn_++;if(i>=NV)return;const a=i*4,b=(NV+i)*4,c=(2*NV+i)*4;vplData[a]=h.p.x;vplData[a+1]=h.p.y;vplData[a+2]=h.p.z;vplData[a+3]=1;vplData[b]=h.n[0];vplData[b+1]=h.n[1];vplData[b+2]=h.n[2];vplData[c]=f[0]/Math.PI;vplData[c+1]=f[1]/Math.PI;vplData[c+2]=f[2]/Math.PI};

const tmpD=V();
/** One spot of light on a window: what the moon and the sign put on the floor beyond it, and the glow of the frame itself. */
export function readWindows(){for(const w of LV.wins){w.m=null;w.r=null;const o=V(w.x+w.nx*.25,w.y,w.z+w.nz*.25);
  for(const [k,L] of [['m',moon],['r',red]]){const f=L.dir.x*w.nx+L.dir.z*w.nz;if(f>.04){const h=castRay(o,L.dir.clone(),30);if(h)w[k]={h,f:f*w.a}}}}}
let winT=0,near_=[];
export function globalLight(dt){
  vn_=0;vplData.fill(0);const O=torch.position,D=torch.target.position.clone().sub(O).normalize(),Rr=V(0,1,0).cross(D).normalize(),U=D.clone().cross(Rr);
  if(torch.intensity>.05){const E=torch.intensity*coneE/TR,tc=[E,E*.87,E*.7];
    for(let i=0;i<TR;i++){const a=i*2.39996,r=coneR[i]*Math.tan(.86),d=D.clone().addScaledVector(Rr,Math.cos(a)*r).addScaledVector(U,Math.sin(a)*r).normalize(),h=castRay(O,d);if(!h)continue;const f=h.al.map((q,j)=>q*tc[j]);setV(h,f);
      const [x,y,z]=hemi[i],nn=V(...h.n),t1=(Math.abs(nn.y)>.5?V(1,0,0):V(0,1,0)).cross(nn).normalize(),t2=nn.clone().cross(t1),d2=nn.clone().multiplyScalar(y).addScaledVector(t1,x).addScaledVector(t2,z),q=castRay(h.p,d2,9);if(q)setV(q,q.al.map((v,j)=>v*f[j]))}}
  lampPool.forEach(L=>{if(!L.visible||L.intensity<.05)return;const E=L.intensity*2.2/16,c_=L.color;for(let i=0;i<16;i++){const a=i*2.39996,c=1-(i+.5)/16*.55,s=Math.sqrt(1-c*c),h=castRay(L.position,V(Math.cos(a)*s,-c,Math.sin(a)*s),10);if(h)setV(h,[h.al[0]*E*c_.r,h.al[1]*E*c_.g,h.al[2]*E*c_.b])}});
  if(headlamp.visible&&headlamp.intensity>.05){const d0=headlamp.target.position.clone().sub(headlamp.position).normalize(),a1=V(0,1,0).cross(d0).normalize(),a2=d0.clone().cross(a1),E=headlamp.intensity*.42/10,c_=headlamp.color;for(let i=0;i<10;i++){const a=i*2.39996,r=.42*Math.sqrt((i+.5)/10),h=castRay(headlamp.position,d0.clone().addScaledVector(a1,Math.cos(a)*r).addScaledVector(a2,Math.sin(a)*r).normalize());if(h)setV(h,[h.al[0]*E*c_.r,h.al[1]*E*c_.g,h.al[2]*E*c_.b])}}
  for(const G of GLOWS)if(G.visible&&G.intensity>.01){const E=G.intensity*12.5/8,c_=G.color;for(let i=0;i<8;i++){const y=1-(i+.5)/4,a=i*2.39996,r=Math.sqrt(1-y*y),h=castRay(G.position,V(Math.cos(a)*r,y,Math.sin(a)*r),9);if(h)setV(h,[h.al[0]*E*c_.r,h.al[1]*E*c_.g,h.al[2]*E*c_.b])}}
  if(LV.wins.length){if((winT-=dt)<0||S.reset){winT=.4;near_=LV.wins.map(w=>[w,Math.hypot(w.x-cam.position.x,w.z-cam.position.z)]).filter(w=>w[1]<19).sort((a,b)=>a[1]-b[1]).slice(0,20).map(w=>w[0])}
    const mi=moon.visible?moon.intensity:0,ri=red.visible?red.intensity:0,mc=moon.color,rc_=red.color,sk=(LV.sky||.05)*OPT.moon;
    for(const w of near_){if(w.m&&mi)setV(w.m.h,w.m.h.al.map((v,j)=>v*mi*w.m.f*[mc.r,mc.g,mc.b][j]));if(w.r&&ri>.02)setV(w.r.h,w.r.h.al.map((v,j)=>v*ri*w.r.f*[rc_.r,rc_.g,rc_.b][j]));
      setV({p:tmpD.set(w.x+w.nx*.16,w.y,w.z+w.nz*.16),n:[w.nx,0,w.nz]},[w.a*(sk*.62+ri*.075),w.a*(sk*.8+ri*.004),w.a*(sk+ri*.003)])}}
  vplTex.needsUpdate=true;
  const u=mProbe.uniforms,[a,b]=rtP;u.uN.value=Math.max(1,Math.min(NV,vn_));u.pR.value=a.textures[0];u.pG.value=a.textures[1];u.pB.value=a.textures[2];u.uK.value=S.reset?1:1-Math.exp(-dt*20);const A=S.bodies[0];u.uM.value.set(A?A.x:-99,A?A.z:-99,0,0);
  blit(mProbe,b);rtP=[b,a];GIU.uGR.value=b.textures[0];GIU.uGG.value=b.textures[1];GIU.uGB.value=b.textures[2];GIU.uGI.value=OPT.gi*(1-.45*OPT.dark)*1.8}
S.bodies=[]; // {x,z,top} of whoever is standing in the light
// light hanging in dirty air: marched against the flashlight's own shadow map, so he cuts a shadow through the beam
export const rtVol=rt(),rtV2=rt();onResize.push((w,h)=>{for(const t of [rtVol,rtV2])t.setSize(Math.round(w/3),Math.round(h/3))});
// the march is jittered per pixel; this takes the grain out again without smearing light across edges
const mSoft=pass(`uniform sampler2D tV,tD;uniform vec2 uD,uNF;float z(vec2 u){float d=texture2D(tD,u).r;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
 void main(){float c=z(vUv),w=0.;vec4 s=vec4(0.);for(int i=-4;i<=4;i++){float f=float(i);vec2 u=vUv+uD*f;float k=exp(-f*f*.085)/(1.+abs(z(u)-c)*4./(1.+c*.25));s+=texture2D(tV,u)*k;w+=k;}gl_FragColor=s/w;}`,{tV:{value:null},tD:{value:null},uD:{value:new THREE.Vector2()},uNF:{value:new THREE.Vector2()}});
const mVol=pass(`#include <packing>
 uniform sampler2D tD,tS;uniform mat4 uSM,uCW;uniform vec3 uC,uL,uDir;uniform vec2 uNF,uTan;uniform float uI,uT,uMi,uRi,uHi;uniform sampler2D tM,tR,tH;uniform mat4 uMM,uRM,uHM;uniform vec3 uMc,uRc,uHL,uHd,uHc;uniform vec2 uHk;uniform float uK,uFog;uniform vec3 uAm;
 float sun(sampler2D t,mat4 m,vec3 p){vec4 q=m*vec4(p,1.);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 0.;return step(q.z-.0016,unpackRGBAToDepth(texture2D(t,q.xy)));}
 float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))+uT*.61803));}
 float ck(float r){return .05*(1.-smoothstep(.35,1.,r))+.055*(1.-smoothstep(.5,.62,r))+.27*exp(-r*r*11.)+.6*exp(-r*r*80.);}
 float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 u=(i.xy+vec2(37.,17.)*i.z)+f.xy;return .5+.25*(sin(u.x*1.7+sin(u.y*1.3))+sin(u.y*1.9+f.z*2.+i.z*2.1));}
 void main(){float dp=texture2D(tD,vUv).r,z=perspectiveDepthToViewZ(dp,uNF.x,uNF.y);vec3 v=vec3((vUv*2.-1.)*uTan,-1.);float L=min(-z,16.);vec3 dir=(uCW*vec4(v,0.)).xyz;
  float s=0.,j=h(gl_FragCoord.xy),od=0.,len=length(dir);vec3 far=vec3(0.);const int NS=22;for(int i=0;i<NS;i++){float u=(float(i)+j)/float(NS);float t=.35+(L-.35)*u*u;float dt=(L-.35)*2.*u/float(NS);if(t>L)break;vec3 p=uC+dir*t,l=p-uL;if(p.x<0.||p.z<0.||p.x>33.8||p.z>33.8)break;
   // fog: thin in the air, thick along the floor, and it wanders. T is how much of the room is left behind it
   float fg=0.,T=1.;if(uFog>.001){float a=n3(p*vec3(.55,1.1,.55)+vec3(uT*.05,-uT*.015,uT*.035)),b=n3(p*vec3(1.9,2.6,1.9)-vec3(uT*.07,uT*.03,-uT*.05)),m=exp(-max(p.y-.25*a,0.)*2.4),k=smoothstep(.34,.86,a*.70+b*.40);fg=uFog*(.030+.07*k+.75*m*k);od+=fg*dt*len;T=exp(-od);far+=uAm*fg*dt*len*T;}
   if(uMi+uRi>.001){float dn=(.4+1.2*n3(p*.9+vec3(uT*.05,-uT*.02,uT*.04)))*dt;if(uMi>.001)far+=uMc*uMi*sun(tM,uMM,p)*(dn+fg*3.*dt)*T;if(uRi>.001)far+=uRc*uRi*sun(tR,uRM,p)*(dn+fg*3.*dt)*T;}
   if(uHi>.01){vec3 hl=p-uHL;float hd=length(hl),hc=dot(hl/hd,uHd);if(hc>uHk.x){vec4 hq=uHM*vec4(p,1.);hq.xyz/=hq.w;far+=uHc*uHi*step(hq.z-.0012,unpackRGBAToDepth(texture2D(tH,hq.xy)))*smoothstep(uHk.x,uHk.y,hc)/(hd*hd+1.2)*dt*(.5+fg*5.+n3(p*1.7+uT*.1))*T;}}float d2=dot(l,l),d=sqrt(d2);float c=dot(l/d,uDir);if(c<.66)continue;
   vec4 q=uSM*vec4(p,1.);q.xyz/=q.w;float sh=q.z<1.?step(q.z-.0008,unpackRGBAToDepth(texture2D(tS,q.xy))):1.;float r=sqrt(max(0.,1.-c*c))/c/1.1616;
   s+=sh*ck(r)*smoothstep(.652,1.,c)/(d2+.9)*(.55+fg*7.+.9*n3(p*1.7+vec3(uT*.11,-uT*.05,uT*.07)))*T*dt*len*smoothstep(.35,1.1,t);}
  gl_FragColor=vec4(vec3(1.,.95,.86)*s*uI*.00045+far*uK,exp(-od));}`,{uFog:{value:0},uAm:{value:V()},uK:{value:.0035},uMi:{value:0},uRi:{value:0},uHi:{value:0},tM:{value:null},tR:{value:null},tH:{value:null},uMM:{value:new THREE.Matrix4()},uRM:{value:new THREE.Matrix4()},uHM:{value:new THREE.Matrix4()},uMc:{value:V()},uRc:{value:V()},uHL:{value:V()},uHd:{value:V()},uHc:{value:V()},uHk:{value:new THREE.Vector2()},tD:{value:null},tS:{value:null},uSM:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},uC:{value:V()},uL:{value:V()},uDir:{value:V()},uNF:{value:new THREE.Vector2()},uTan:{value:new THREE.Vector2()},uI:{value:0},uT:{value:0}});
export function haze(){const u=mVol.uniforms;if(!torch.shadow.map){renderer.setRenderTarget(rtVol);renderer.setClearColor(0,1);renderer.clear();return}
  u.uFog.value=LV.haze>0?OPT.fog*(.55+.45*Math.min(LV.haze,2.2)):0;{const m=moon.visible?moon.intensity:0,r=red.visible?red.intensity:0;u.uAm.value.set(.55+m*1.1+r*1.15,.72+m*1.25+r*.05,.70+m*1.3+r*.03).multiplyScalar(2.3*(1-.55*OPT.dark))}
  u.tD.value=rtHDR.depthTexture;u.tS.value=torch.shadow.map.texture;u.uSM.value.copy(torch.shadow.matrix);u.uCW.value.copy(cam.matrixWorld);u.uC.value.copy(cam.position);u.uL.value.copy(torch.position);u.uDir.value.copy(torch.target.position).sub(torch.position).normalize();u.uNF.value.set(cam.near,cam.far);const t=Math.tan(cam.fov*Math.PI/360);u.uTan.value.set(t*cam.aspect,t);
  const k=OPT.haze*LV.haze;u.uI.value=torch.intensity*k*(S.caught?.2:1);u.uT.value=S.T%100;
  for(const [l,t_,m,c,i] of [[moon,'tM','uMM','uMc','uMi'],[red,'tR','uRM','uRc','uRi']]){const on=l.visible&&l.shadow.map;u[i].value=on?l.intensity*k:0;if(on){u[t_].value=l.shadow.map.texture;u[m].value.copy(l.shadow.matrix);u[c].value.set(l.color.r,l.color.g,l.color.b)}}
  {const l=headlamp,on=l.visible&&l.shadow.map;u.uHi.value=on?l.intensity*k:0;if(on){u.tH.value=l.shadow.map.texture;u.uHM.value.copy(l.shadow.matrix);u.uHL.value.copy(l.position);u.uHd.value.copy(l.target.position).sub(l.position).normalize();u.uHc.value.set(l.color.r,l.color.g,l.color.b);u.uHk.value.set(Math.cos(l.angle),Math.cos(l.angle*(1-l.penumbra)))}}
  blit(mVol,rtVol);const v=mSoft.uniforms;v.tD.value=rtHDR.depthTexture;v.uNF.value.set(cam.near,cam.far);v.tV.value=rtVol.texture;v.uD.value.set(1/rtVol.width,0);blit(mSoft,rtV2);v.tV.value=rtV2.texture;v.uD.value.set(0,1/rtVol.height);blit(mSoft,rtVol)}
