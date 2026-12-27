// SILO 5: the camera. Renderer, HDR pipeline (auto exposure, bloom, fisheye lens with rolling shutter, broken video link)
// and the surfaces, which are painted by shaders once and kept as textures.
import * as THREE from 'three';
import { clamp, lerp, sstep } from './sculpt.js';
import { DOTS, dotUniforms } from './dots.js';
export { THREE, clamp, lerp, sstep };
export const $=id=>document.getElementById(id);
export const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)}); // not a timer: those crawl in a hidden tab
// smooth 1D noise for hand-held drift
export const n1=(t,s)=>{const f=i=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return (v-Math.floor(v))*2-1},i=Math.floor(t),u=t-i,w=u*u*(3-2*u);return lerp(f(i),f(i+1),w)};
export const drift=(t,s)=>n1(t,s)*.65+n1(t*2.3,s+9)*.35;
export const Q=()=>new THREE.Quaternion(),qE=(x,y=0,z=0)=>Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
/** What every module may read: the state of the game, the clock, and how bad the picture is. */
export const S={state:'boot',T:0,reset:true,near:0,mot:0,rad:0,dark:0,caught:false,hunt:0};
export const OPT={auto:.86,gi:1,haze:1,fog:1,dark:.5,moon:1,sign:1,lamp:1,lines:1,feed:1,fish:.62,smooth:.4,sway:.8,noise:1,bright:1,qual:1,ink:1,rows:450,soft:true};
/* ============================ renderer ============================ */
export const renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.info.autoReset=false;
export const scene=new THREE.Scene(); scene.background=new THREE.Color(0);
export const cam=new THREE.PerspectiveCamera(90,1,.05,4200); cam.rotation.order='YXZ';
export const HF=THREE.HalfFloatType;
export const rt=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:HF,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,...o});
export const rtHDR=rt({depthBuffer:true,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType),samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
const rtDown=[0,1,2,3,4].map(()=>rt()), rtUp=[0,1,2,3].map(()=>rt());
let rtExp=[rt(),rt()]; rtExp.forEach(r=>r.setSize(1,1));
const rtLDR=rt({type:THREE.UnsignedByteType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
const rtHold=rt({type:THREE.UnsignedByteType});
const qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1), qMesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); qMesh.frustumCulled=false;
const qScene=new THREE.Scene(); qScene.add(qMesh);
const QV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const pass=(fs,u)=>new THREE.ShaderMaterial({vertexShader:QV,fragmentShader:'varying vec2 vUv;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
export function blit(mat,target){qMesh.material=mat;renderer.setRenderTarget(target);renderer.render(qScene,qCam);}

export const mExp=pass(`uniform sampler2D tHDR,tPrev;uniform float dt,uMax,uSpeed,uKey;uniform bool uReset;
void main(){float s=0.,w=0.,pk=0.;
 for(int y=0;y<6;y++)for(int x=0;x<6;x++){vec2 p=(vec2(x,y)+.5)/6.;float k=1.6-length(p-.5)*1.7;vec3 c=textureLod(tHDR,p,5.).rgb;float l=dot(c,vec3(.25,.6,.15));if(!(l>=0.&&l<1e4))l=0.;s+=log(l+.0006)*k;w+=k;pk+=l*l*l;}
 float e=clamp(min(.15*uKey/exp(s/w),.40*mix(1.,uKey,.5)/max(pow(pk/36.,1./3.),1e-4)),.08,uMax);float p=texture2D(tPrev,vec2(.5)).r;if(uReset||!(p>0.))p=e;
 float r=e<p?3.2:1.1;gl_FragColor=vec4(p*pow(e/p,1.-exp(-dt*r*uSpeed)));}`,
 {tHDR:{value:null},tPrev:{value:null},dt:{value:0},uMax:{value:7},uSpeed:{value:1},uKey:{value:1},uReset:{value:true}});
const mDown=pass(`uniform sampler2D t;uniform vec2 px;uniform bool first;
vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;if(first){if(!(c.r>=0.&&c.g>=0.&&c.b>=0.))c=vec3(0.);c=min(c,vec3(30.));}return c;}
void main(){gl_FragColor=vec4((s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))/8.,1.);}`,
 {t:{value:null},px:{value:new THREE.Vector2()},first:{value:false}});
const mUp=pass(`uniform sampler2D t,b;uniform vec2 px;
void main(){vec3 c=vec3(0.);c+=texture2D(t,vUv+px*vec2(-1,0)).rgb+texture2D(t,vUv+px*vec2(1,0)).rgb+texture2D(t,vUv+px*vec2(0,1)).rgb+texture2D(t,vUv+px*vec2(0,-1)).rgb;
 c=c*2.+texture2D(t,vUv+px*vec2(-.7,-.7)).rgb+texture2D(t,vUv+px*vec2(.7,-.7)).rgb+texture2D(t,vUv+px*vec2(-.7,.7)).rgb+texture2D(t,vUv+px*vec2(.7,.7)).rgb;
 gl_FragColor=vec4(texture2D(b,vUv).rgb*.55+c/12.*.75,1.);}`,{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()}});

// The lens: every output pixel is a ray with angle proportional to its radius (equidistant fisheye).
export const mLens=pass(`uniform sampler2D tHDR,tBloom,tExp,tVol;uniform float uRad,uDark,uRoll,uAsp,uTheta,uTanV,uTime,uNoise,uBright,uShut;uniform mat3 uPrev;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 ray(vec2 uv,float k){vec2 p=(uv-.5)*2.*vec2(uAsp,1.)/length(vec2(uAsp,1.));float r=max(length(p),1e-5);float a=min(r*uTheta*k,1.45);return vec3(p/r*sin(a),-cos(a));}
vec2 proj(vec3 d){return d.xy/max(-d.z,.05)/vec2(uAsp*uTanV,uTanV)*.5+.5;}
vec3 S(vec2 u){vec3 c=texture2D(tHDR,clamp(u,.001,.999)).rgb;return clamp(c,0.,40.);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(vec3(i,1.)),h(vec3(i+vec2(1,0),1.)),f.x),mix(h(vec3(i+vec2(0,1),1.)),h(vec3(i+vec2(1,1),1.)),f.x),f.y);}
void main(){
 vec2 q=(vUv-.5)*2.*vec2(uAsp,1.)/length(vec2(uAsp,1.));float r=length(q);
 vec3 d0=ray(vUv,1.),dq=uPrev*d0;
 float rs=(.5-vUv.y)*uRoll;vec3 d=normalize(mix(d0,dq,rs)),dp=normalize(mix(d0,dq,rs+1.)); // rolling shutter: lower rows are read out later
 float j=h(vec3(gl_FragCoord.xy,uTime*60.))-.5;
 // cheap wide glass: the spectrum spreads and focus softens toward the rim
 float ca=(.0045+.030*r*r*r*r)*r;vec3 c=vec3(0.),ws=vec3(0.);
 for(int i=0;i<11;i++){float t=(float((i*4)%11)+j)/10.*uShut,k=(float(i)+j*.9)/10.;vec2 u=proj(normalize(mix(d,dp,t)));
  vec3 w=vec3(smoothstep(.38,.8,k)+.25*smoothstep(.12,.0,k),1.-smoothstep(.0,.36,abs(k-.5)),1.-smoothstep(.2,.62,k));
  vec2 o=(u-.5)*(k-.5)*ca*2.2;c+=S(u+o)*w;ws+=w;}
 c/=ws;
 vec2 u0=proj(d);
 vec2 sm=vUv*vec2(uAsp,1.);float smudge=smoothstep(.5,.85,vn2(sm*3.1+4.)*.6+vn2(sm*11.+vec2(sm.y*9.,0.))*.4),spk=smoothstep(.985,1.,h(vec3(floor(sm*90.),3.)))*smoothstep(.5,.1,length(fract(sm*90.)-.5));
 vec3 bl=texture2D(tBloom,u0).rgb;{vec4 fv=texture2D(tVol,u0);c=c*fv.a+fv.rgb;}c+=bl*(.055+.16*smudge+.3*spk);
 float ex=texture2D(tExp,vec2(.5)).r*uBright;
 c*=ex;
 c*=mix(1.,.30,smoothstep(.4,.95,r));
 vec2 qr=abs(vUv-.5)*2.;float rim=length(pow(qr,vec2(3.4)))+.10*(r-.8);c*=1.-smoothstep(.955,1.03,rim); // housing cuts the corners
 vec2 g=gl_FragCoord.xy;float f=floor(uTime*30.);
 float n=h(vec3(g,f))+h(vec3(g,f+7.))-1.;
 vec2 gc=floor(g/3.);vec3 nb=vec3(h(vec3(gc,f+1.)),h(vec3(gc,f+2.)),h(vec3(gc,f+3.)))-.5;
 float l=dot(c,vec3(.3,.6,.1));
 c+=(n*.9+nb*.6)*uNoise*(.0035+.022*sqrt(l))*(.45+.09*ex);
 c+=uNoise*.0004*ex*(h(vec3(floor(g.y),f,2.))-.5); // row noise from the sensor readout
 {vec2 rg=floor(g/2.);float rf=floor(uTime*24.),hr=h(vec3(rg,rf+9.));if(hr>1.-uRad*.0035){c+=vec3(.7,.85,1.)*(.25+1.6*h(vec3(rg,rf+3.)));}
  float ln=h(vec3(floor(g.y/2.),rf,5.));if(ln>1.-uRad*.004){float sx=h(vec3(floor(g.y/2.),rf,8.))*uAsp,dx=vUv.x*uAsp-sx;c+=vec3(.6,.75,1.)*smoothstep(0.,.002,dx)*exp(-max(dx,0.)*60.);}} // particles go straight through the sensor
 c*=1.-uDark;c=max(c,0.);
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.74);
 c*=mix(vec3(.90,1.02,.97),vec3(1.02,1.,.95),smoothstep(.02,.55,l)); // small sensor: green shadows, warm clipped lights
 c=mix(c,c*c*(3.-2.*c),.28);
 c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 gl_FragColor=vec4(c,1.);}`,
 {uRad:{value:0},uDark:{value:0},tVol:{value:null},uRoll:{value:.7},tHDR:{value:null},tBloom:{value:null},tExp:{value:null},uAsp:{value:1},uTheta:{value:1},uTanV:{value:1},uTime:{value:0},uNoise:{value:1},uBright:{value:1},uShut:{value:.6},uPrev:{value:new THREE.Matrix3()}});
// The stream: soft chroma, over-sharpened luma, blocks that fall apart when the picture moves, and packets that never arrive.
export const mCodec=pass(`uniform sampler2D t,tH;uniform vec2 res;uniform float uMot,uLoss,uSeed,uFeed;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 yc(vec3 c){float y=dot(c,vec3(.299,.587,.114));return vec3(y,c.b-y,c.r-y);}
void main(){vec2 uv=vUv;float S=floor(res.y/45.);bool lost=false;vec2 mb=floor(vUv*res/S);
 if(uLoss>0.){float band=h(vec3(floor(mb.y/2.),uSeed,1.)),bk=h(vec3(floor(mb.x/3.),mb.y,uSeed));lost=band<uLoss*.75&&bk<.35+uLoss*.6;if(lost)uv+=vec2((h(vec3(mb.y,uSeed,5.))-.5)*.09*uLoss,0.);}
 vec3 src=lost?texture2D(tH,uv).rgb:texture2D(t,uv).rgb;vec3 a=yc(src);if(lost){a.yz*=1.5;a.x=floor(a.x*14.+.5)/14.;gl_FragColor=vec4(a.x+a.z,a.x-(.299*a.z+.114*a.y)/.587,a.x+a.y,1.);return;}
 vec3 ch=yc(textureLod(t,vUv,2.).rgb);vec2 e=1.15/res;
 float nb=yc(texture2D(t,vUv+vec2(e.x,0.)).rgb).x+yc(texture2D(t,vUv-vec2(e.x,0.)).rgb).x+yc(texture2D(t,vUv+vec2(0.,e.y)).rgb).x+yc(texture2D(t,vUv-vec2(0.,e.y)).rgb).x;
 a.x+=(a.x-nb*.25)*.75*uFeed;
 vec2 b=(floor(vUv*res/8.)+.5)*8./res;float by=yc(textureLod(t,b,3.).rgb).x;vec3 bc=yc(textureLod(t,(floor(vUv*res/16.)+.5)*16./res,4.).rgb);
 float dt=abs(a.x-by),dk=1.-smoothstep(.03,.2,by);float q=clamp(dk*.38+uMot*.55*(1.-smoothstep(.03,.14,dt)),0.,.85)*uFeed;
 float y=mix(a.x,by,q);ch.yz=mix(ch.yz,bc.yz,(.35+.5*uMot)*uFeed);
 y=mix(y,floor(y*40.+.5)/40.,.35*uMot*uFeed);
 vec3 col=vec3(y+ch.z,y-(.299*ch.z+.114*ch.y)/.587,y+ch.y);
 gl_FragColor=vec4(col,1.);}`,{t:{value:null},tH:{value:null},res:{value:new THREE.Vector2()},uMot:{value:0},uLoss:{value:0},uSeed:{value:0},uFeed:{value:1}});
export const mDots=pass(DOTS,dotUniforms());
const mCopy=pass('uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vUv);}',{t:{value:null}});
export const FEED={loss:0,next:12,sig:4,mot:0,kb:4200};
export function feed(dt){ // the radio link gets worse the closer he is
  const near=S.near;
  FEED.next-=dt*(1+near*3.2);if(FEED.next<0){FEED.next=rand(7,20);FEED.loss=rand(.25,.6)+.35*near;FEED.hold=rand(.1,.32)+.2*near;FEED.cap=true;FEED.onLoss&&FEED.onLoss(FEED.loss)}
  if(FEED.loss>0&&(FEED.hold-=dt)<0)FEED.loss=0;if(Math.random()<dt*9)FEED.seed=rand(50);
  const w=S.mot;FEED.mot=damp(FEED.mot,S.caught?.8:clamp(w*.32),8,dt);FEED.sig=damp(FEED.sig,4.4-2.6*near-FEED.loss*3,2.5,dt);FEED.kb=damp(FEED.kb,(2600+3600*FEED.mot)*(1-FEED.loss*.8)*rand(.8,1.2),3,dt);
  const u=mCodec.uniforms;u.uMot.value=FEED.mot;u.uLoss.value=OPT.feed?FEED.loss:0;u.uSeed.value=FEED.seed||0;u.uFeed.value=OPT.feed}

export const onResize=[];
export function resize(){
  let w=innerWidth*Math.min(devicePixelRatio,2),h=innerHeight*Math.min(devicePixelRatio,2);
  const s=Math.min(1,1680/w,1050/h)*Math.min(OPT.qual,1)*OPT.auto; w=Math.max(64,Math.round(w*s)); h=Math.max(64,Math.round(h*s));
  let k=1.1*Math.max(1,OPT.qual);const st=renderer.domElement.style,dpr=devicePixelRatio;
  if(OPT.ink){ // dots: a small canvas, every pixel of it a whole number of pixels on the screen
    const n=Math.max(1,Math.round(innerHeight*dpr/OPT.rows));w=Math.ceil(innerWidth*dpr/n);h=Math.ceil(innerHeight*dpr/n);k=Math.min(1.9*OPT.auto/.86,1700/w);st.width=w*n/dpr+'px';st.height=h*n/dpr+'px';st.imageRendering='pixelated'}
  else st.width=st.height=st.imageRendering='';
  renderer.setSize(w,h,false);
  const W=Math.round(w*k),H=Math.round(h*k);{const u=mDots.uniforms;u.uHD.value.set(W,H);u.uLod.value=Math.max(0,Math.log2(k)-.35)}
  rtHDR.setSize(W,H); rtLDR.setSize(w,h);rtHold.setSize(w,h);onResize.forEach(f=>f(W,H));mCodec.uniforms.res.value.set(w,h);
  rtDown.forEach((r,i)=>r.setSize(Math.max(2,W>>i+1),Math.max(2,H>>i+1)));
  rtUp.forEach((r,i)=>r.setSize(Math.max(2,W>>i+1),Math.max(2,H>>i+1)));
  lens();
}
export function lens(){
  const asp=innerWidth/innerHeight, th=lerp(46,76,OPT.fish)*Math.PI/180, tv=Math.tan(th)/Math.hypot(asp,1);
  cam.aspect=asp; cam.fov=2*Math.atan(tv)*180/Math.PI; cam.updateProjectionMatrix();
  for(const u of [mLens.uniforms,mDots.uniforms]){u.uAsp.value=asp;u.uTheta.value=th;u.uTanV.value=tv}
  mDots.uniforms.uPix.value=Math.hypot(renderer.domElement.width,renderer.domElement.height)/2/th;
}
addEventListener('resize',()=>resize());
/* ============================ baked surface textures ============================ */
export const NOISE=`
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+71.7));}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(mod(i,per)),h2(mod(i+vec2(1,0),per)),f.x),mix(h2(mod(i+vec2(0,1),per)),h2(mod(i+vec2(1,1),per)),f.x),f.y);}
float fbm(vec2 u,vec2 per,int o){float a=.5,s=0.;for(int i=0;i<8;i++){if(i>=o)break;s+=a*vn(u*per+float(i)*17.,per);per*=2.;a*=.5;}return s;}
float crack(vec2 u,vec2 per){vec2 w=u+.035*vec2(fbm(u,per*2.,4)-.5,fbm(u+.37,per*2.,4)-.5);vec2 p=w*per,i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+h22(mod(i+g,per))-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}`;
export const SURF={
plate:`// riveted steel plate, 4 x 4 m, rust running down from every seam
void surf(vec2 u,out vec3 c,out float H,out float R){
 float big=fbm(u,vec2(3),6),fine=fbm(u,vec2(64),4),mid=fbm(u+.3,vec2(10),6);
 vec2 g=u*vec2(3.,2.);g.x+=.5*mod(floor(g.y),2.);g.x=mod(g.x,3.);vec2 f=fract(g),e=min(f,1.-f)/vec2(3.,2.);float seam=1.-smoothstep(.0008,.0025,min(e.x,e.y));
 float bandx=smoothstep(.016,.0145,e.x),bandy=smoothstep(.016,.0145,e.y);
 vec2 rv=vec2(fract(u.x*60.)-.5,fract(u.y*60.)-.5);float riv=max(smoothstep(.3,.22,length(vec2(rv.x,(e.y-.0085)*60.)))*step(e.y,.017),smoothstep(.3,.22,length(vec2((e.x-.0085)*60.,rv.y)))*step(e.x,.017));
 float pn=h2(floor(g)+3.);vec3 paint=mix(vec3(.21,.225,.22),vec3(.15,.175,.17),pn)*(.7+.6*big);
 float run=fbm(vec2(u.x,u.y*.07+floor(g.y)*.31),vec2(90,1),3)*(1.-.6*f.y);float ru=smoothstep(.44,.64,mid*.7+run*.55+.1*pn+.12*seam+.16*max(bandx,bandy));
 vec3 rust=mix(vec3(.15,.052,.018),vec3(.29,.115,.04),fine);rust=mix(rust,vec3(.05,.022,.012),smoothstep(.5,.75,fbm(u+.6,vec2(24),5)));
 c=mix(paint,rust,ru);c*=1.-.7*seam;c*=mix(1.,.7,riv*.4);c*=.75+.5*fine;
 H=big*.004+fine*.0022*ru+max(bandx,bandy)*.004+riv*.006-seam*.006-ru*.001;R=mix(.5,.9,ru)+(fine-.5)*.2;}`,
conc:`// bare board-marked concrete, stained by seventy years of rain
void surf(vec2 u,out vec3 c,out float H,out float R){
 float big=fbm(u,vec2(3),6),fine=fbm(u,vec2(56),4),mid=fbm(u+.2,vec2(9),6);
 vec2 b=vec2(u.x*3.,u.y*24.);float bd=floor(b.y),bh=h2(vec2(bd,floor(b.x+h2(vec2(bd,2.))*0.)));float line=1.-smoothstep(.0,.06,min(fract(b.y),1.-fract(b.y)));
 float grain=fbm(vec2(u.x*.12+bh,u.y),vec2(20,160),3);
 c=mix(vec3(.18,.172,.155),vec3(.30,.288,.262),mid)*(.7+.5*fine)*(.86+.24*bh)*(.9+.2*grain);
 float run=fbm(vec2(u.x,u.y*.05+.1),vec2(64,1),4)*smoothstep(.3,.7,fbm(u+.13,vec2(5,2),3));c*=mix(vec3(1.),vec3(.34,.29,.23),clamp((run-.16)*2.6,0.,.85));
 float ru=smoothstep(.6,.78,fbm(vec2(u.x+.4,u.y*.12),vec2(30,1),4))*smoothstep(.45,.7,fbm(u+.6,vec2(4),4));c=mix(c,vec3(.19,.075,.028),ru*.7);
 float white=smoothstep(.62,.8,fbm(vec2(u.x+.7,u.y*.2),vec2(26,2),4));c=mix(c,vec3(.42,.41,.38),white*.35);
 float sp=smoothstep(.63,.66,fbm(u+.77,vec2(7),6));c=mix(c,vec3(.2,.185,.16)*(.5+fine),sp);
 float cr=(1.-smoothstep(0.,.02,crack(u,vec2(4))))*smoothstep(.5,.62,fbm(u+.8,vec2(4),4));c*=1.-cr*.75;c*=1.-line*.25;
 H=big*.008+fine*.003+bh*.0025-line*.002+grain*.0015-sp*.012-cr*.008;R=.9+(fine-.5)*.15-.35*clamp((run-.2)*2.,0.,1.);}`,
corr:`// corrugated sheet, 4 x 4 m
void surf(vec2 u,out vec3 c,out float H,out float R){
 float big=fbm(u,vec2(3),6),fine=fbm(u,vec2(60),4),mid=fbm(u+.3,vec2(9),6);float w=sin(u.x*6.28318*52.);
 vec2 g=u*vec2(4.,1.);vec2 f=fract(g),e=min(f,1.-f)/vec2(4.,1.);float lap=1.-smoothstep(.001,.003,min(e.x,e.y));
 float pn=h2(floor(g)+7.);vec3 zinc=mix(vec3(.25,.255,.25),vec3(.36,.355,.335),big)*(.8+.3*pn);
 float run=fbm(vec2(u.x,u.y*.06+pn),vec2(104,1),3);float ru=smoothstep(.46,.62,mid*.62+run*.5+.12*pn+.1*lap);
 vec3 rust=mix(vec3(.14,.048,.018),vec3(.27,.11,.042),fine);c=mix(zinc,rust,ru)*(.72+.5*fine);c*=.82+.18*w;c*=1.-.6*lap;
 vec2 n=vec2(fract(u.x*26.)-.5,(fract(u.y*4.)-.5)*6.5);float nail=smoothstep(.16,.1,length(n));c*=1.-.6*nail;
 H=w*.0065+big*.004+fine*.0015*ru+nail*.004-lap*.003;R=mix(.42,.9,ru)+(fine-.5)*.2;}`,
grain:`// a floor nobody has swept: grain, dust, tracks of rats
void surf(vec2 u,out vec3 c,out float H,out float R){
 float big=fbm(u,vec2(3),6),mid=fbm(u+.2,vec2(9),6),fine=fbm(u,vec2(110),3),g1=fbm(u+.4,vec2(230),2);
 float cover=smoothstep(.34,.56,big*.7+mid*.4);vec3 gr=mix(vec3(.17,.115,.055),vec3(.34,.25,.135),g1)*(.65+.6*fine);gr=mix(gr,vec3(.05,.06,.035),smoothstep(.55,.72,fbm(u+.66,vec2(7),5))*.75);
 vec3 co=mix(vec3(.11,.1,.09),vec3(.2,.19,.17),mid)*(.7+.6*fine);c=mix(co,gr,cover);H=mid*.012+cover*(.012+g1*.007)+fine*.003;R=.95;}`,
wall:`// u: 5.2m wide, v: 0 floor .. 1 ceiling
void surf(vec2 u,out vec3 c,out float H,out float R){
 float y=u.y*3.2;
 float big=fbm(u,vec2(4,3),6),fine=fbm(u,vec2(48,32),4),mid=fbm(u+.31,vec2(11,7),6);
 vec3 conc=mix(vec3(.17,.16,.145),vec3(.29,.275,.25),fine)*(.75+.5*mid);
 float dado=1.-smoothstep(1.18,1.2,y+(.5-fine)*.02);
 vec3 paint=mix(vec3(.40,.375,.30),vec3(.135,.185,.155),dado);
 float stripe=smoothstep(1.17,1.18,y)*(1.-smoothstep(1.225,1.235,y));paint=mix(paint,vec3(.10,.05,.04),stripe*.8);
 paint*=.72+.5*big+.12*fine;
 float damp=smoothstep(.62,0.,y)*.35+smoothstep(2.5,3.2,y)*.22;
 float peelN=fbm(u+.7,vec2(9,6),7)+damp*.55;
 float peel=smoothstep(.605,.62,peelN),edge=smoothstep(.57,.605,peelN)*(1.-peel);
 float cr=1.-smoothstep(.0,.004+.02*smoothstep(.5,.7,mid),crack(u,vec2(5,3)));cr*=smoothstep(.47,.6,fbm(u+.81,vec2(5,4),4));
 c=mix(paint,conc,peel);c*=1.-edge*.25;
 float drip=fbm(vec2(u.x,u.y*.06+.2),vec2(70,1),3)*smoothstep(.35,.75,fbm(u+.13,vec2(6,2),3));
 c*=mix(vec3(1.),vec3(.42,.33,.22),clamp((drip-.18)*2.2,0.,.8));
 float mold=smoothstep(.5,.75,fbm(u+.55,vec2(13,9),6)+damp*.5);c=mix(c,vec3(.025,.028,.02),mold*.72);
 c*=mix(.45,1.,smoothstep(0.,.35,y+mid*.15));
 c*=1.-cr*.75;
 float base=1.-smoothstep(.115,.12,y);c=mix(c,vec3(.05,.045,.04)*(.6+fine),base);
 H=big*.012+fine*.0035*(1.+2.*peel)-peel*.0045+edge*.002-cr*.008+base*.012;
 R=mix(mix(.62,.42,dado),.93,peel);R=mix(R,.8,mold);R+=(fine-.5)*.25;}`,
floor:`// 4m tile
void surf(vec2 u,out vec3 c,out float H,out float R){
 float big=fbm(u,vec2(3),6),fine=fbm(u,vec2(60),4),mid=fbm(u+.2,vec2(9),6);
 c=mix(vec3(.10,.095,.088),vec3(.215,.205,.19),mid)*(.65+.7*fine);
 vec2 s=abs(fract(u*2.+.5)-.5);float seam=1.-smoothstep(.0025,.0055,min(s.x,s.y));
 float cr=(1.-smoothstep(0.,.003+.018*smoothstep(.45,.7,mid),crack(u,vec2(4))))*smoothstep(.5,.62,fbm(u+.77,vec2(4),4));
 float grit=smoothstep(.62,.8,fbm(u+.6,vec2(130),2));c=mix(c,vec3(.27,.25,.22),grit*.3);
 float pud=smoothstep(.54,.615,fbm(u+.43,vec2(3),4)+(.5-mid)*.12);
 float damp=smoothstep(.44,.56,fbm(u+.43,vec2(3),4)+(.5-mid)*.12);
 c*=1.-.5*damp;c*=1.-.8*max(seam,cr*.9);
 H=(mid*.006+fine*.004+grit*.0035-seam*.01-cr*.009)*(1.-pud*.985);
 R=mix(.86,.36,damp);R=mix(R,.045,pud);R+=(fine-.5)*.16*(1.-pud);}`,
ceil:`void surf(vec2 u,out vec3 c,out float H,out float R){
 float big=fbm(u,vec2(3),6),fine=fbm(u,vec2(50),4),mid=fbm(u+.2,vec2(8),6);
 c=mix(vec3(.15,.14,.125),vec3(.27,.255,.225),big)*(.7+.6*fine);
 float st=fbm(u+.5,vec2(4),6);float ring=smoothstep(.5,.545,st)*(1.-smoothstep(.545,.62,st));
 c*=mix(vec3(1.),vec3(.42,.30,.17),ring*.8+smoothstep(.55,.7,st)*.55);
 vec2 s=abs(fract(u*vec2(8.,2.)+.5)-.5)/vec2(8.,2.);float seam=1.-smoothstep(.0,.0022,min(s.x,s.y*1.));c*=1.-seam*.5;
 float cr=1.-smoothstep(0.,.02,crack(u,vec2(5)));cr*=smoothstep(.5,.6,mid);c*=1.-cr*.6;
 H=big*.008+fine*.005-seam*.006-cr*.006;R=.9;}`};
export function bake(kind,size,wM,hM){
  const out=[0,1,2].map(i=>{const r=new THREE.WebGLRenderTarget(size,size,{type:i?THREE.UnsignedByteType:HF,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8});
    const m=pass(NOISE+SURF[kind]+`uniform vec2 dim;
    void main(){vec3 c;float H,R;surf(vUv,c,H,R);
    ${i===0?'gl_FragColor=vec4(max(c,0.),1.);':i===2?'gl_FragColor=vec4(1.,clamp(R,.04,1.),0.,1.);':
    `float e=${(1/size).toFixed(8)};vec3 k;float r,a,b,a2,b2;surf(vUv+vec2(e,0.),k,a,r);surf(vUv+vec2(0.,e),k,b,r);surf(vUv-vec2(e,0.),k,a2,r);surf(vUv-vec2(0.,e),k,b2,r);
     vec3 n=normalize(vec3((a2-a)/(2.*e*dim.x),(b2-b)/(2.*e*dim.y),1.));gl_FragColor=vec4(n*.5+.5,1.);`}}`,{dim:{value:new THREE.Vector2(wM,hM)}});
    blit(m,r); m.dispose(); return r.texture;});
  renderer.setRenderTarget(null);
  return {map:out[0],normalMap:out[1],roughnessMap:out[2]};
}

const INSIDE=new Set(['play','pause','note','fall','fade','lost','load']);
/** Everything after the scene has been drawn: exposure, bloom, lens, video link. */
export function develop(dt,vol,camPrev){
  const e=mExp.uniforms;e.tHDR.value=rtHDR.texture;e.tPrev.value=rtExp[0].texture;e.dt.value=dt;e.uReset.value=S.reset;e.uSpeed.value=S.caught?5:1.25;{const k=S.caught||!INSIDE.has(S.state)?0:OPT.dark;e.uMax.value=S.caught?3:(S.maxEx||6)*(1-.62*k);e.uKey.value=1-.42*k;mDots.uniforms.uGloom.value=k;mDots.uniforms.uLines.value=OPT.lines}blit(mExp,rtExp[1]);rtExp.reverse();
  let src=rtHDR;rtDown.forEach((r,i)=>{mDown.uniforms.t.value=src.texture;mDown.uniforms.px.value.set(1/src.width,1/src.height);mDown.uniforms.first.value=i===0;blit(mDown,r);src=r});
  for(let i=3;i>=0;i--){const s=i===3?rtDown[4]:rtUp[i+1];mUp.uniforms.t.value=s.texture;mUp.uniforms.b.value=rtDown[i].texture;mUp.uniforms.px.value.set(1.2/s.width,1.2/s.height);blit(mUp,rtUp[i])}
  if(OPT.ink){const u=mDots.uniforms;feed(dt);u.tHDR.value=rtHDR.texture;u.tDepth.value=rtHDR.depthTexture;u.tVol.value=vol;u.tBloom.value=rtUp[0].texture;u.tExp.value=rtExp[0].texture;u.uTime.value=S.T%100;u.uBright.value=OPT.bright;u.uRad.value=S.rad;u.uDark.value=S.dark;u.uSoft.value=OPT.soft?1:0;
    u.uLoss.value=OPT.feed?FEED.loss*.8:0;u.uSeed.value=FEED.seed||0;u.uDread.value=S.caught?0:S.near;u.uHunt.value=S.hunt;u.uClear.value=S.clear||0;u.uStill.value=S.state==='title'||S.state==='end'||S.state==='boot'||S.state==='warn'?1:0;u.uCaught.value=S.red||0;u.uRot.value.setFromMatrix4(cam.matrixWorld);camPrev.copy(cam.quaternion);blit(mDots,null);S.reset=false;return}
  const u=mLens.uniforms;u.tVol.value=vol;u.tHDR.value=rtHDR.texture;u.tBloom.value=rtUp[0].texture;u.tExp.value=rtExp[0].texture;u.uTime.value=S.T%100;u.uNoise.value=OPT.noise;u.uBright.value=OPT.bright;u.uRad.value=S.rad;u.uDark.value=S.dark;
  if(S.reset)camPrev.copy(cam.quaternion);u.uShut.value=.5*clamp(.0167/Math.max(dt,.004),.3,1.5);
  u.uPrev.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(camPrev.clone().invert().multiply(cam.quaternion)));camPrev.copy(cam.quaternion);
  blit(mLens,rtLDR);feed(dt);if(FEED.cap||!FEED.loss){if(FEED.cap||(FEED.k=(FEED.k||0)+1)%20===0){mCopy.uniforms.t.value=rtLDR.texture;blit(mCopy,rtHold);FEED.cap=false}}
  mCodec.uniforms.t.value=rtLDR.texture;mCodec.uniforms.tH.value=rtHold.texture;blit(mCodec,null);S.reset=false}
