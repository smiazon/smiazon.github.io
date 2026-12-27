// ============================================================================
//  MIKO — Place Jacques-Cartier's one-off objects, made in Blender (2026-12-24, Step 5, the owner: "yes please go ahead, if you want
//  please add more focused blender builds"; and "lets use blender for all niche unique models to give life to the world")
//  world.js asks here before it builds each old object: pjcObject(name, ctx). True means the new model takes its place, false leaves the
//  old one standing. The names, and what world.js hands over:
//    'column'  {x, z, ry, y}              Nelson's Column (its light and landmark stay in world.js; the collider is this file's)
//    'lights'  {x, z, festoon, FESTOON}   the party lights tied to the column's top
//    'cart'    {x, z, ry, y}              the green flower box, which becomes a flower seller's handcart
//    'kiosk'   {b, o}                     each of the two market kiosks (b the map's building, o its box; the map's collider stays)
//    'rest'    {D, OFS, obbOf, maskAt, festoon, FESTOON, x, z}   once, last: things that replace nothing (the flower arch, the trough)
//
//  The shapes come from data/blender/pjc_objects_build.py (assets/props/pjc_objects.glb.gz, one small picture beside it); the stone, wood,
//  iron and tin are the square's one detail sheet (pjcsheet.js). Everything is ONE mesh in ONE draw: each object has a number, its own
//  matrix (the shutters, flaps, wings and petals too), and three versions in the same index buffer. Before each draw the versions the
//  camera needs are listed, and one multi-draw paints them. Between two versions both are drawn for a few metres, each on its half of a
//  fine pattern of dots, so nothing jumps. One small see-through mesh beside it: the taffy's steam and the cart's wet ring.
//
//  REAL (street photos, the city's words): the column, its base, panels, rope ring, fence and posts; the two kiosks, their green, the blue
//  roof and white lantern, the folding fronts; the arch of vines. IMAGINED, on the Alive layer (S.noAlive takes it away): the four morning
//  steps, the taffy, the petals, the handcart, the pigeon and its noon flight, the drink at the trough. [Check]: the trough's own shape.
//  Switches: ?pjc=0 keeps every old object. S.noAlive. Q.low: the middle and far versions only.
// ============================================================================
import {THREE,PI,clamp,S,scene,camera,renderer,addObb,addLight,LIGHTS,uTime,uWind,TERR,SKY_REFL,VIBE} from './core.js';
import {heightAt,GROUND_SNOW} from './world.js';
import {Q} from './quality.js';
import {TOD} from './daytime.js';
import {twin,pbrMesh} from './pbr.js';
import {on,emit} from './signals.js';
import {sheetUniforms,SHEET_GLSL} from './pjcsheet.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const DIR='assets/props/pjc_objects',VER='?v=1',OFF=typeof location!=='undefined'&&/[?&]pjc=0\b/.test(location.search);
export const PJO={ready:false,err:null,obj:{},ms:0,draws:0,open:{},cart:null,trough:null,bird:null};
if(typeof window!=='undefined')window.__pjo=PJO;

/* where things stand. The square runs down to the port along (0.875, 0.485): everything on it lines up with that */
const RY=-0.506;
const N=28,P_COL=0,P_BIRD=1,P_KIO={marche:4,cabane:13},P_ARCH=22,P_CART=23,P_TROUGH=24,P_PETAL=25,P_LINES=26,P_LEAF=27;
const K_FRONT=1,K_SIDE=2,K_FLAP=3,K_FLAP2=4,K_TRAYS=5,K_BOARD=6,K_GOODS=7,K_GOODS2=8;
const B=1.55,CH=0.94,LT=2.13;/* a kiosk's half width, its counter, the top of its glass leaves (as in pjc_objects_kiosk.py) */
const M4=THREE.Matrix4,V3=THREE.Vector3;

const PART=Array.from({length:N},()=>new M4()),X=Array.from({length:N},()=>new THREE.Vector2(0,0));/* x: which version is showing (0 near .. 2 far), y: how far its bulbs are lit */
const U={uPart:{value:PART},uX:{value:X},uShow:{value:new THREE.Vector4(1,0,1,0)},uPSnow:{value:0},tPic:{value:null},uTime,uWind,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z,uRip:{value:0},uPet:{value:[new THREE.Vector2(-1,0),new THREE.Vector2(-1,0),new THREE.Vector2(-1,0)]},uPetG:{value:new THREE.Vector3()},uDay:{value:1},uAlb:{value:new THREE.Vector4(1.85,0.73,1.72,0.82)}};/* uAlb: how the paints are read. The town's sun is about 1.7 on these plain values, so a mid grey as painted would come out white */

// ---------------------------------------------------------------- the material: one for all of it
function material(){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.name='pjc_objects';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sheetUniforms(sh);
    sh.vertexShader=`attribute vec4 pd;attribute vec2 pu;uniform mat4 uPart[${N}];uniform vec2 uX[${N}];uniform vec4 uShow,uWind;uniform vec2 uPet[3];uniform vec3 uPetG;uniform float uTime;uniform vec4 uAlb;varying vec2 vAl;varying vec4 vPd;varying vec2 vPu;varying vec3 vPx;
      float ph(float a,float b){return fract(sin(a*91.37+b*47.71)*43758.545);}
      `+sh.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      int pz=int(pd.z+0.5),pI=pz-(pz/32)*32,pL=pz/32,pF=int(pd.w+0.5);mat4 pM=uPart[pI];vec3 pN0=objectNormal,pP=position;float pHide=0.0;
      if(pI==${P_PETAL}){/* a petal: shaken loose above her, down in a flutter, then blown to the foot of a wall, where it stays */
        float a=pu.x*0.001;int b=int(pu.y+0.5);float q=uPet[b].x-ph(a,1.0)*1.5,T=2.4+ph(a,2.0)*2.2,k=clamp(q/T,0.0,1.0),u=smoothstep(0.0,1.0,(q-T-0.6*ph(a,9.0))/(3.0+4.0*ph(a,3.0)));
        vec3 s=vec3(mix(-1.35,1.35,ph(a,4.0)),0.0,(ph(a,5.0)-0.5)*0.7);s.y=4.55-0.35*s.x*s.x;vec2 g=s.xz+vec2(ph(a,6.0)-0.5,ph(a,7.0)*0.9)*1.5;vec2 e=vec2((ph(a,8.0)<0.5?-1.0:1.0)*(1.95-0.95*ph(a,10.0)*ph(a,10.5)),0.55+3.6*ph(a,11.0));
        vec2 c=mix(mix(s.xz,g,k),e,u)+vec2(sin(q*3.1+a*40.0),cos(q*2.3+a*70.0))*0.16*k*(1.0-k)*4.0;float sp=(1.0-k)*7.0*q+a*30.0,ti=(1.0-k)*(0.7+0.5*sin(q*5.0+a*9.0))+0.10;
        vec3 l=position*(0.065+0.045*ph(a,12.0))*step(0.0,q)*uPet[b].y;float c1=cos(sp),s1=sin(sp),c2=cos(ti),s2=sin(ti);l=vec3(l.x,l.y*c2-l.z*s2,l.y*s2+l.z*c2);l=vec3(l.x*c1+l.z*s1,l.y,l.z*c1-l.x*s1);
        pP=vec3(c.x,mix(s.y,0.035+0.02*ph(a,13.0),k*(1.0+0.10*sin(q*4.0+a*20.0)*(1.0-k)))+dot(c,uPetG.xy)*k+uPetG.z*k,c.y)+l;if(q<0.0||uPet[b].y<0.01)pHide=1.0;}
      if((pF&64)!=0){float w=uTime*1.6+position.x*2.7+position.y*1.9+position.z*4.0;pP+=vec3(sin(w),sin(w*1.31+1.0)*0.5,cos(w*0.83))*(0.006+0.016*uWind.z);}
      if(((pF&1)!=0&&uShow.x<0.5)||((pF&2)!=0&&uShow.y<0.5)||((pF&4)!=0&&uShow.z<0.5))pHide=1.0;
      objectNormal=mat3(pM)*objectNormal;
      /* the near and the far version share the change between them: more than 0, this one is leaving; less, it is coming in */
      float pV=uX[pI].x-float(pL);vPx.x=pV>0.0?pV:(pV<0.0?-1.0-pV-0.0001:0.0);if(abs(pV)>=1.0)pHide=1.0;vPx.y=uX[pI].y;
      {float cov=1.0;if(pI>=4&&pI<${P_ARCH})cov=position.y<2.28&&max(abs(position.x),abs(position.z))<2.42&&!(pI==5||pI==6||pI==14||pI==15)?0.0:1.0;if(pI==${P_CART})cov=position.y<1.9&&abs(position.z)<0.6?0.0:1.0;if(pI>=1&&pI<4||pI>=${P_PETAL}||pd.x>202.5)cov=0.0;vPx.z=smoothstep(0.45,0.9,normalize(objectNormal).y)*cov;}
      vAl=pI==${P_COL}?uAlb.xy:uAlb.zw;vPd=pd;vPu=pd.x>200.5&&pd.x<202.5||pd.x>204.5?pu*(1.0/16384.0):pu*0.001;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n      transformed=pHide>0.5?vec3(0.0,-900.0,0.0):(pM*vec4(pP,1.0)).xyz;');
    let f=SHEET_GLSL+`uniform sampler2D tPic;uniform vec3 uSkyH,uSkyZ;uniform float uPSnow,uTime,uRip,uDay;varying vec2 vAl;varying vec4 vPd;varying vec2 vPu;varying vec3 vPx;\n`+sh.fragmentShader;
    f=f.replace('#include <color_fragment>',`float pDi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));if(vPx.x>0.0?pDi<vPx.x:(vPx.x<0.0&&pDi>=-vPx.x))discard;
      int pC=int(vPd.x+0.5);vec3 pA=vColor.rgb,pE=vec3(0.0);vec2 pK=vec2(0.0);float pRo=floor(vPd.y/16.0+0.01)/15.0,pMe=mod(vPd.y+0.01,16.0)/15.0,pG=0.0;
      if(pC<200){vec4 d=pjcD(pC,vPu);float lum=clamp(max(pA.r,max(pA.g,pA.b))*1.8,0.25,1.0);pA=mix(pA,pjcC2(pC)*lum,d.a)*d.b*2.0;pK=(d.rg-0.5)*0.5;}
      else if(pC==201)pA*=texture2D(tPic,vPu).rgb;
      else if(pC==202){vec3 q=texture2D(tPic,vPu).rgb;pA*=q.b*2.0;pK=-(q.rg-0.5)*3.6;}
      else if(pC==203){pE=pA*(0.10+2.1*vPx.y);pA*=0.55;}
      else if(pC==204){pG=1.0;pA*=0.30;pE=vec3(1.0,0.70,0.40)*0.16*vPx.y;}
      else if(pC==205){vec2 w=vec2(sin(vPu.y*420.0+uTime*2.1)+sin(vPu.x*300.0-uTime*2.7),cos(vPu.x*360.0+uTime*1.7))*(0.0007+0.0035*uRip);pA*=texture2D(tPic,vPu+w).rgb;pG=0.75;pK=w*30.0;}
      diffuseColor.rgb=mix(pow(max(pA,vec3(0.0)),vec3(vAl.x))*vAl.y,vec3(0.86,0.89,0.94),uPSnow*vPx.z*0.92);`);
    f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      {vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vPu),s1=dFdy(vPu);float dt=s0.x*s1.y-s1.x*s0.y;if(abs(dt)>1e-14){vec3 T=normalize((q0*s1.y-q1*s0.y)/dt),Bt=normalize((q1*s0.x-q0*s1.x)/dt);normal=normalize(normal+(T*pK.x+Bt*pK.y)*(1.0-smoothstep(30.0,75.0,length(vViewPosition))));}}`);
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=max(pRo,0.05);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=pMe*0.8;');/* (only the real-material twin has these) */
    f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(pG>0.0){vec3 v=normalize(vViewPosition);float c=clamp(abs(dot(normal,v)),0.0,1.0),fr=0.05+0.95*pow(1.0-c,5.0);float up=(vec4(reflect(-v,normal),0.0)*viewMatrix).y;pE+=(up>0.0?mix(uSkyH,uSkyZ,smoothstep(0.0,0.7,up)):uSkyH*mix(0.7,0.25,smoothstep(0.0,-0.4,up)))*(fr*0.9+0.10)*pG;}
      totalEmissiveRadiance+=pE+pA*vec3(1.0,0.76,0.50)*(vColor.a*vPx.y*4.2);/* what their own bulbs throw on them, baked */`);
    f=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(pC==201)gl_FragColor.a=4096.0;');/* (a painted sign keeps its colours in every look: core.js SGA) */
    sh.fragmentShader=f;};
  m.customProgramCacheKey=()=>'pjcobj1';return m;}

/* the small see-through things: the cart's wet ring lies on the paving, the taffy's steam turns to the camera */
const SU={uTime,uWet:{value:0},uSt:{value:new THREE.Vector4(0,0,0,0)},uDay:{value:1}};
function softMesh(ring){const p=[],k=[],ix=[];const G=10;
  for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const a=i/G*2-1,b=j/G*2-1,x=ring[0]+a*1.5,z=ring[1]+b*1.5;p.push(x,heightAt(x,z)+0.02,z);k.push(a,b,0);}
  for(let j=0;j<G;j++)for(let i=0;i<G;i++){const a=j*(G+1)+i;ix.push(a,a+G+1,a+1,a+1,a+G+1,a+G+2);}
  for(let q=0;q<7;q++){const a=p.length/3;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(0,0,0);k.push(u,v,1+q);}ix.push(a,a+1,a+2,a,a+2,a+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('k',new THREE.Float32BufferAttribute(k,3));g.setIndex(ix);g.boundingSphere=new THREE.Sphere(new V3(ring[0],10,ring[1]),60);
  const m=new THREE.ShaderMaterial({uniforms:SU,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:`attribute vec3 k;uniform float uTime,uWet;uniform vec4 uSt;varying vec3 vK;varying float vA;
      void main(){vK=k;vec3 p=position;vA=uWet;if(k.z>0.5){float n=k.z-1.0,t=fract(uTime*0.17+n/7.0);p=uSt.xyz+vec3(sin(n*2.4+uTime*0.6)*0.09*t+0.10*t,t*0.95,cos(n*1.7+uTime*0.5)*0.09*t);vec4 v=viewMatrix*vec4(p,1.0);v.xy+=k.xy*(0.07+0.20*t);vA=uSt.w*sin(t*3.1416)*0.30;gl_Position=projectionMatrix*v;}
        else gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);if(vA<0.004)gl_Position=vec4(2.0,2.0,2.0,1.0);}`,
    fragmentShader:`uniform float uDay;varying vec3 vK;varying float vA;
      void main(){float r=length(vK.xy);if(vK.z>0.5){float a=vA*pow(max(0.0,1.0-r),1.5);gl_FragColor=vec4(mix(vec3(0.42,0.36,0.30),vec3(0.93,0.95,0.97),uDay),a);}
        else{float an=atan(vK.y,vK.x),w=0.055+0.02*sin(an*3.0+1.0);float e=0.60+0.02*sin(an*5.0)+0.015*sin(an*9.0+2.0);/* two rims where the buckets stood, and what ran out downhill */
          float a=1.0-smoothstep(w*0.5,w,abs(r-e));float r2=length(vK.xy-vec2(0.22,0.10));a=max(a,0.8*(1.0-smoothstep(0.03,0.06,abs(r2-0.27))));float run=(1.0-smoothstep(0.05,0.12,abs(vK.y-0.35*vK.x-0.05*sin(vK.x*9.0))))*smoothstep(0.1,0.5,vK.x)*(1.0-smoothstep(0.7,0.98,vK.x));a=max(a,run*0.8);
          a=max(a,0.45*(1.0-smoothstep(0.35,0.62,r)));gl_FragColor=vec4(0.05,0.055,0.065,a*vA*0.36);}}`});
  const me=new THREE.Mesh(g,m);me.name='pjc_soft';me.renderOrder=3;me.userData={noTiny:true,noOcc:true,noSun:true};me.raycast=()=>{};me.matrixAutoUpdate=false;me.visible=false;return me;}

// ---------------------------------------------------------------- one draw for a list of ranges (core.js's pools do the same)
let CUR=null;const EXT=renderer.getContext().getExtension('WEBGL_multi_draw');let wrapped=false;
function wrapGL(){if(wrapped)return;wrapped=true;const gl=renderer.getContext(),de=gl.drawElements.bind(gl);
  gl.drawElements=function(m,c,t,o){const P=CUR;if(P){CUR=null;if(!P.n)return;if(EXT&&P.n>1)EXT.multiDrawElementsWEBGL(m,P.cnt,0,t,P.off,0,P.n);else for(let i=0;i<P.n;i++)de(m,P.cnt[i],t,P.off[i]);return;}return de(m,c,t,o);};}

// ---------------------------------------------------------------- the file, opened into one buffer
async function bytes(){const r=await fetch(DIR+'.glb.gz'+VER);if(!r.ok)throw new Error('no file '+r.status);const b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);
  return h[0]===0x1f&&h[1]===0x8b?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b;}/* (some servers unzip it on the way) */
function picture(){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const t=new THREE.Texture(i);t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;ok(t);};i.onerror=()=>no(new Error('no picture'));i.src=DIR+'_pic.jpg'+VER;});}

/* a growing set of corners: place, facing, colour, what it is, where on the sheet */
class Buf{constructor(){this.p=[];this.n=[];this.c=[];this.d=[];this.u=[];this.i=[];this.nv=0;this.ni=0;}
  /* o: a mesh of the file; base: its object's first part number; lod; turn: a quarter turn to the west (the second kiosk wears the first one's shell) */
  add(o,base,lod,turn,fix){const g=o.geometry,k=o.scale.x,P=g.attributes.position,O=g.attributes._on,C=g.attributes.color,D=g.attributes._d,W=g.attributes._u,I=g.index,n=P.count;
    const p=new Float32Array(n*3),nn=new Int8Array(n*4),d=new Uint8Array(n*4),u=new Int16Array(n*2),c=new Uint8Array(n*4),ii=new Uint32Array(I.count);
    const Ca=C.isInterleavedBufferAttribute?null:C.array;
    for(let i=0;i<n;i++){let x=P.getX(i)*k,y=P.getY(i)*k,z=P.getZ(i)*k,a=O.getX(i),b=O.getY(i);const w=1-Math.abs(a)-Math.abs(b);if(w<0){const e=(1-Math.abs(b))*(a>=0?1:-1),f=(1-Math.abs(a))*(b>=0?1:-1);a=e;b=f;}const l=127/(Math.hypot(a,b,w)||1);let nx=a*l,ny=b*l,nz=w*l;
      let part=D.getZ(i);const fl=D.getW(i);if(turn){let t=x;x=-z;z=t;t=nx;nx=-nz;nz=t;if(part===K_FRONT)part=K_SIDE;else if(part===K_SIDE)part=K_FRONT;}if(fix&&(fl&8))y+=fix(x,z);
      p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;nn[i*4]=nx;nn[i*4+1]=ny;nn[i*4+2]=nz;d[i*4]=D.getX(i);d[i*4+1]=D.getY(i);d[i*4+2]=base+part+lod*32;d[i*4+3]=fl;u[i*2]=W.getX(i);u[i*2+1]=W.getY(i);
      if(Ca)for(let q=0;q<4;q++)c[i*4+q]=Ca[i*4+q];else{c[i*4]=C.getX(i)*255;c[i*4+1]=C.getY(i)*255;c[i*4+2]=C.getZ(i)*255;c[i*4+3]=C.getW(i)*255;}}
    for(let i=0;i<I.count;i++)ii[i]=I.getX(i)+this.nv;this.raw(p,nn,c,d,u,ii);}
  raw(p,n,c,d,u,i){this.p.push(p);this.n.push(n);this.c.push(c);this.d.push(d);this.u.push(u);this.i.push(i);this.nv+=p.length/3;this.ni+=i.length;}
  geometry(){const cat=(L,T)=>{let n=0;for(const a of L)n+=a.length;const o=new T(n);n=0;for(const a of L){o.set(a,n);n+=a.length;}return o;};const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(cat(this.p,Float32Array),3));g.setAttribute('normal',new THREE.BufferAttribute(cat(this.n,Int8Array),4,true));g.setAttribute('color',new THREE.BufferAttribute(cat(this.c,Uint8Array),4,true));
    g.setAttribute('pd',new THREE.BufferAttribute(cat(this.d,Uint8Array),4));g.setAttribute('pu',new THREE.BufferAttribute(cat(this.u,Int16Array),2));g.setIndex(new THREE.BufferAttribute(cat(this.i,Uint32Array),1));return g;}}
/* small things made here: a list of flat pieces [corners, facing, colour, cell, rough and metal, part, flags, sheet place] */
class Bits{constructor(){this.p=[];this.n=[];this.c=[];this.d=[];this.u=[];this.i=[];}
  tri(a,b,c,n,col,cell,rm,part,fl,u=[0,0]){const o=this.p.length/3;for(const q of [a,b,c]){this.p.push(...q);this.n.push(n[0]*127,n[1]*127,n[2]*127,0);this.c.push(col>>16&255,col>>8&255,col&255,0);this.d.push(cell,rm,part,fl);this.u.push(u[0],u[1]);}
    const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(x*n[0]+y*n[1]+z*n[2]<0)this.i.push(o,o+2,o+1);else this.i.push(o,o+1,o+2);}
  into(B){const s=B.nv;B.raw(new Float32Array(this.p),new Int8Array(this.n),new Uint8Array(this.c),new Uint8Array(this.d),new Int16Array(this.u),new Uint32Array(this.i.map(k=>k+s)));}}

// ---------------------------------------------------------------- the party lights: few, warm, from lamp post to lamp post
const STRINGS=[[206.55,-408.44,218.88,-401.24],[218.88,-401.24,234.62,-392.5],[213.57,-391.66,225.5,-385.3],[229.53,-373.62,245.28,-374.62],[250.6,-370.4,260.89,-365.66]];
function strings(b){const post=(x,z)=>LIGHTS.find(l=>l.p===2&&Math.hypot(l.x-x,l.z-z)<1.6);let n=0;
  for(const [ax,az,bx,bz] of STRINGS){const A=post(ax,az),C=post(bx,bz);if(!A||!C)continue;const y0=A.y-0.42,y1=C.y-0.42,L=Math.hypot(C.x-A.x,C.z-A.z),sag=0.055*L,k=Math.max(6,Math.round(L/1.15));const at=t=>[A.x+(C.x-A.x)*t,y0+(y1-y0)*t-sag*4*t*(1-t),A.z+(C.z-A.z)*t];
    const dx=(C.x-A.x)/L,dz=(C.z-A.z)/L,sx=-dz,sz=dx,r=0.009;n++;
    for(let i=0;i<k;i++){const p=at(i/k),q=at((i+1)/k);/* the cord: a thin three-sided line */
      for(const [u0,v0,u1,v1] of [[-r,-r,r,-r],[r,-r,0,r],[0,r,-r,-r]]){const f=(o,u,v)=>[o[0]+sx*u,o[1]+v,o[2]+sz*u],nn=[sx*(u0+u1),(v0+v1),sz*(u0+u1)],l=Math.hypot(...nn)||1,N_=nn.map(e=>e/l);b.tri(f(p,u0,v0),f(q,u0,v0),f(q,u1,v1),N_,0x1b1c1a,200,0x90,P_LINES,0);b.tri(f(p,u0,v0),f(q,u1,v1),f(p,u1,v1),N_,0x1b1c1a,200,0x90,P_LINES,0);}
      if(i){const c=[p[0],p[1]-0.075,p[2]],h=0.052,w=0.034;for(let e=0;e<5;e++){const a0=e*1.2566,a1=a0+1.2566,m0=[c[0]+Math.cos(a0)*w,c[1],c[2]+Math.sin(a0)*w],m1=[c[0]+Math.cos(a1)*w,c[1],c[2]+Math.sin(a1)*w],am=(a0+a1)/2,nx=Math.cos(am),nz=Math.sin(am);
        b.tri([c[0],c[1]-h,c[2]],m0,m1,[nx*0.7,-0.7,nz*0.7],0xffd9a0,203,0x40,P_LINES,0);b.tri([c[0],c[1]+h*1.3,c[2]],m1,m0,[nx*0.8,0.6,nz*0.8],0xffd9a0,203,0x40,P_LINES,0);}}}}
  PJO.strings=n;return n;}

// ---------------------------------------------------------------- the pieces, their places, their solids (at once, before the file is in)
const PL={};let LOADING=false,placed=null;const PLACED=new Promise(r=>{placed=r;});/* (the town is still being built when the file comes in: wait for the last place) */
const W2=(o,x,z)=>[o.x+x*Math.cos(o.ry)+z*Math.sin(o.ry),o.z-x*Math.sin(o.ry)+z*Math.cos(o.ry)];
const L2=(o,X_,Z_)=>{const dx=X_-o.x,dz=Z_-o.z,c=Math.cos(o.ry),s=Math.sin(o.ry);return [dx*c-dz*s,dx*s+dz*c];};
function solid(o,x,z,hx,hz,top,bottom=-0.6){const [a,b]=W2(o,x,z),A0=TERR.anchor;TERR.anchor=o.y;const c=addObb(a,b,hx,hz,o.ry,top,bottom);TERR.anchor=A0;return c;}
export function pjcObject(name,ctx){if(OFF)return false;
  if(name==='column'){const o=PL.column={x:ctx.x,z:ctx.z,ry:RY,y:heightAt(ctx.x,ctx.z)};/* (the platform fits the slope: its top is level, 0.18 m over the paving on the uphill side and 0.8 on the port side) */
    solid(o,0,0,2.5,2.5,1.62);solid(o,0,0,1.76,1.76,5.6);solid(o,0,0,1.0,1.0,16.9);
    for(const [x,z] of BOLL){const [a,b]=W2(o,x,z);const g=heightAt(a,b),A0=TERR.anchor;TERR.anchor=g;addObb(a,b,0.1,0.1,0,0.92,-0.4);TERR.anchor=A0;}load();return true;}
  if(name==='lights'||name==='cone')return true;
  if(name==='oldarch')return Math.hypot(ctx.x-292.35,ctx.z+332.95)<6;/* (Rue Saint-Amable's own first arch, where the new one stands) */
  if(name==='kiosk'){const id=ctx.b.id===1387305239?'marche':'cabane',D0=id==='marche'?0.34:0.26;const o=PL[id]={x:ctx.o.cx,z:ctx.o.cz,ry:RY,y:heightAt(ctx.o.cx,ctx.o.cz)+D0};
    const A0=TERR.anchor;TERR.anchor=o.y;o.L=addLight(o.x,2.0,o.z,0xffc47c,7,7);TERR.anchor=A0;o.Li=o.L.i;if(ctx.b.edges)ctx.b.edges.length=0;ctx.b.noWin=true;/* (no shopfront, awning or sign dressed on walls that are not there any more: neither the drawn fronts nor the ones made from a photo's record) */load();return true;}
  if(name==='cart'){load();return true;}/* (it stands somewhere else now: by the column, then by the garden steps) */
  if(name==='rest'){
    const a=PL.arch={x:292.346,z:-332.954,ry:-0.472};a.y=heightAt(a.x,a.z);for(const s of [-1,1])solid(a,s*1.635,0,0.38,0.38,3.2);
    const t=PL.trough={x:255.72,z:-374.79,ry:RY};t.y=heightAt(t.x,t.z);solid(t,0,-0.1,0.76,0.5,0.62);solid(t,0,-0.5,0.14,0.13,1.2);
    /* the handcart's two places. Only the one it stands in is solid */
    const spot=(x,z,ry)=>{const o={x,z,ry,y:heightAt(x,z)};o.c=solid(o,0,0,0.84,0.60,2.1);o.top=o.c.top;return o;};
    PJO.cart={A:spot(226.0,-388.35,RY),B:spot(...STEPS(ctx)),at:null,wet:0,h:-1};
    for(const [x,z] of [[227,-396.6],[219.6,-388.4],[237.4,-374.0]]){const l=addLight(x,3.4,z,0xffbe78,5,8);l.p=0;}
    load();placed();return true;}
  return false;}
const BOLL=[[-4.2,-0.8],[-4.2,1.1],[-1.2,3.9],[1.6,3.9],[4.0,1.6],[4.0,-1.2],[1.2,-4.0]];/* (the same list as pjc_objects_column.py: clear of the two trees) */
/* the garden's steps on the square's side: where the cart goes after lunch */
function STEPS(){return [252.76,-396.87,RY];}/* (on the lane, its back to the garden wall, a few steps short of the lowest flight: pjcgarden.js u 40.6, v -1.5) */

function load(){if(LOADING)return;LOADING=true;
  Promise.all([bytes().then(b=>new Promise((ok,no)=>new GLTFLoader().parse(b,'',ok,no))),picture(),PLACED]).then(([g,t])=>build(g,t)).catch(e=>{PJO.err=String(e);console.warn('[pjc] the objects failed to load, plain blocks stand in',e);standIn();});}

/* plain blocks if the files can't be had, so nothing solid is unseen */
function standIn(){const G=new THREE.Group(),bx=(o,c,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshLambertMaterial({color:c}));const [a,b]=W2(o,x,z);m.position.set(a,o.y+y,b);m.rotation.y=o.ry;G.add(m);};
  const c=PL.column;if(c){bx(c,0x9a9488,0,0.1,0,5,0.9,5);bx(c,0x9a9488,0,3.1,0,2.7,5.4,2.7);bx(c,0x9a9488,0,11.2,0,1.7,10.8,1.7);bx(c,0x8a8478,0,17.9,0,0.7,2,0.7);}
  for(const k of ['marche','cabane'])if(PL[k]){bx(PL[k],0x1f4a3c,0,0.8,0,5,2.6,5);bx(PL[k],0x4a7c80,0,2.6,0,4,1,4);}if(PL.trough)bx(PL.trough,0x8f8b86,0,0.3,0,1.5,0.6,0.8);if(PL.arch)for(const s of [-1,1])bx(PL.arch,0x191b1d,s*1.635,0.3,0,0.74,0.8,0.74);scene.add(G);}

// ---------------------------------------------------------------- everything into one mesh
const OBJ=[];let MESH=null,SOFT=null;const L_={off:new Int32Array(40),cnt:new Int32Array(40),n:0};
function build(gl,pic){const ms={};gl.scene.updateMatrixWorld(true);gl.scene.traverse(o=>{if(o.isMesh)ms[o.name]=o;});U.tPic.value=pic;const buf=new Buf(),X0=gl.scene.userData;
  const col=PL.column,boll=(X0.boll||BOLL);/* the black posts stand on the slope, each on its own piece of ground */
  const fix=col&&((x,z)=>{let b=0,d=1e9;for(const q of boll){const e=Math.hypot(q[0]-x,q[1]-z);if(e<d){d=e;b=q;}}if(b.g===undefined&&!(b.gk>=0)){const [a,c]=W2(col,b[0],b[1]);b.g=heightAt(a,c)-col.y;}return b.g;});
  const lods=Q.low?[1,2]:[0,1,2];
  const obj=(id,o,parts,list,r,h,near,far,max)=>{if(!o)return null;const e={id,o,c:new V3(o.x,o.y+h,o.z),r,near,far,max,parts,R:[null,null,null],on:true};for(const l of lods){const s=buf.ni;list(l);if(buf.ni>s)e.R[l]=[s*4,buf.ni-s];}OBJ.push(e);PJO.obj[id]=e;return e;};
  const get=(n,l)=>{for(let k=l;k>=0;k--)if(ms[n+k])return ms[n+k];return null;};
  obj('column',col,[P_COL],l=>buf.add(ms['COLUMN'+l],P_COL,l,false,fix),11,9.4,[24,31],[82,98],900);
  for(const k of ['marche','cabane'])obj(k,PL[k],[...Array(9).keys()].map(i=>P_KIO[k]+i),l=>{buf.add(ms['KIOSK'+l],P_KIO[k],l,k==='cabane');buf.add(ms[k.toUpperCase()+l],P_KIO[k],l);},4.6,1.6,[17,22.5],[60,74],320);
  obj('arch',PL.arch,[P_ARCH],l=>buf.add(ms['ARCH'+l],P_ARCH,l),3.6,2.5,[19,25],[66,80],260);
  obj('trough',PL.trough,[P_TROUGH],l=>buf.add(ms['TROUGH'+l],P_TROUGH,l),1.2,0.4,[13,17.5],[46,56],150);
  obj('cart',PJO.cart&&PJO.cart.A,[P_CART],l=>buf.add(ms['CART'+l],P_CART,l),1.7,1.0,[19,25],[70,84],200);
  if(col)obj('bird',{x:col.x,z:col.z,y:col.y+19},[1,2,3],l=>{if(ms['PIGEON'+l])buf.add(ms['PIGEON'+l],P_BIRD,l);},14,0,[26,34],[80,95],130);
  /* what is made here: the strings, the petals (three handfuls), the leaves the cart leaves behind */
  const bits=(fn)=>l=>{if(l!==(Q.low?1:0))return;const b=new Bits();fn(b);b.into(buf);};
  if(col){const e=obj('strings',{x:232,z:-385,y:col.y},[P_LINES],bits(strings),42,2,[1e8,1e9],[2e9,3e9],170);if(e&&Q.low)e.R[0]=e.R[1];}
  if(PL.arch){const e=obj('petals',PL.arch,[P_PETAL],bits(b=>{const R=[0xf0637c,0xe04a66,0xf59aae,0xfbb8c6];for(let q=0;q<3;q++)for(let i=0;i<(Q.low?14:42);i++){const u=[7+q*911+i*131,q],c=R[(i*7+q)%4];b.tri([-0.5,0,0],[0,-0.10,0.42],[0.5,0,0],[0,0.96,-0.25],c,200,0xc0,P_PETAL,0,u);b.tri([-0.5,0,0],[0.5,0,0],[0,-0.10,-0.42],[0,0.96,0.25],c,200,0xc0,P_PETAL,0,u);}}),6,2,[1e8,1e9],[2e9,3e9],45);if(Q.low)e.R[0]=e.R[1];}
  if(PJO.cart){const A=PJO.cart.A;const e=obj('leaves',A,[P_LEAF],bits(b=>{for(let i=0;i<13;i++){const h=k=>{const v=Math.sin(i*12.9+k*78.2)*43758.5;return v-Math.floor(v);};const x=(h(1)-0.35)*2.4,z=(h(2)-0.45)*2.0,a=h(3)*6.28,s=0.045+0.035*h(4),[wx,wz]=W2(A,x,z),y=heightAt(wx,wz)-A.y+0.032,c=Math.cos(a)*s,d=Math.sin(a)*s,cl=[0x4a7434,0x5d8a3e,0x3b6030,0xe08aa0][i%4];
      b.tri([x-c*1.5,y,z-d*1.5],[x-d*0.6,y+0.014,z+c*0.6],[x+c*1.5,y+0.008,z+d*1.5],[0,1,0],cl,200,0xc0,P_LEAF,0);b.tri([x-c*1.5,y,z-d*1.5],[x+c*1.5,y+0.008,z+d*1.5],[x+d*0.6,y+0.012,z-c*0.6],[0,1,0],cl,200,0xc0,P_LEAF,0);}}),2,0.3,[1e8,1e9],[2e9,3e9],40);if(Q.low)e.R[0]=e.R[1];SOFT=softMesh([A.x,A.z]);scene.add(SOFT);}
  const g=buf.geometry();g.boundingSphere=new THREE.Sphere(new V3(240,16,-385),120);const m=material();twin(m,{rough:0.8,metal:0,env:0.7});
  /* where the bird sits: the highest point of the admiral */
  if(ms.COLUMN1){const s=ms['COLUMN'+(Q.low?1:0)],P=s.geometry.attributes.position,k=s.scale.x;let b=-1,by=-1;for(let i=0;i<P.count;i++){const y=P.getY(i);if(y>by){by=y;b=i;}}PJO.bird={p:[P.getX(b)*k,by*k,P.getZ(b)*k],t:-1,day:-1};}
  wrapGL();const me=MESH=new THREE.Mesh(g,m);me.name='pjc_objects';me.matrixAutoUpdate=false;me.frustumCulled=false;me.userData={noTiny:true,noOcc:true,noSun:true};me.raycast=()=>{};me.onBeforeRender=pick;me.onAfterRender=()=>{CUR=null;};pbrMesh(me);
  frames();shadows(ms);scene.add(me);PJO.mesh=me;PJO.soft=SOFT;PJO.PART=PART;PJO.X=X;PJO.U=U;PJO.ready=true;tick(true);}

/* what the sun's shadow map sees of them (sunmap.js): the light versions, on a layer no camera draws. No draw of their own */
function shadows(ms){if(Q.low)return;const mat=new THREE.MeshBasicMaterial();const put=(id,n,o,turn)=>{const s=ms[n];if(!s||!o)return;const P=s.geometry.attributes.position,k=s.scale.x,D=s.geometry.attributes._d,p=new Float32Array(P.count*3),v=new V3();
      for(let i=0;i<P.count;i++){let x=P.getX(i)*k,y=P.getY(i)*k,z=P.getZ(i)*k,q=D.getZ(i);if(turn){const t=x;x=-z;z=t;q=q===1?2:q===2?1:q;}if(D.getW(i)&2)y=-3;v.set(x,y,z);if(id==='marche'||id==='cabane')v.applyMatrix4(rest(id,q,1));p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(s.geometry.index.clone());g.computeBoundingSphere();const me=new THREE.Mesh(g,mat);me.name='pjc_shade_'+id;me.position.set(o.x,o.y,o.z);me.rotation.y=o.ry;me.layers.set(27);me.frustumCulled=false;/* (or core.js's small-things pass would give it its layer back) */me.userData={noTiny:true,noOcc:true};me.raycast=()=>{};scene.add(me);me.updateMatrixWorld(true);(PJO.shade||(PJO.shade={}))[id]=me;};
  put('column','COLUMN1',PL.column);put('marche','KIOSK1',PL.marche);put('cabane','KIOSK1',PL.cabane,true);put('arch','ARCH1',PL.arch);put('trough','TROUGH1',PL.trough);if(PJO.cart)put('cart','CART1',PJO.cart.A);}

// ---------------------------------------------------------------- which versions this camera needs, listed just before the draw
const _f=new THREE.Frustum(),_pm=new M4(),_s=new THREE.Sphere();
function pick(r,s,cam){const L=L_;L.n=0;_pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_f.setFromProjectionMatrix(_pm);const e=cam.matrixWorld.elements,cx=e[12],cy=e[13],cz=e[14],fk=cam.isPerspectiveCamera?1.732/cam.projectionMatrix.elements[5]:9;let tri=0;
  for(const o of OBJ){if(!o.on)continue;_s.center.copy(o.c);_s.radius=o.r;const d=Math.max(0,Math.hypot(o.c.x-cx,o.c.y-cy,o.c.z-cz)-o.r*0.6);if(d>o.max||!_f.intersectsSphere(_s))continue;
    const q=d*fk;let l=clamp((q-o.near[0])/(o.near[1]-o.near[0]),0,1)+clamp((q-o.far[0])/(o.far[1]-o.far[0]),0,1);if(!o.R[2]||o.R[2][1]===0)l=Math.min(l,1);if(!o.R[1])l=0;if(!o.R[0])l=Math.max(l,1);if(o.lod!==undefined)l=o.lod;/* (o.lod: held by a test) */
    o.l=l;for(const p of o.parts)X[p].x=l;const a=Math.floor(l),b=l>a?a+1:a;for(let k=a;k<=b;k++){const R=o.R[k];if(!R)continue;L.off[L.n]=R[0];L.cnt[L.n++]=R[1];tri+=R[1];}}
  MESH.geometry.setDrawRange(0,tri);L.tri=tri/3;CUR=L;}

// ---------------------------------------------------------------- the moving parts
const _a=new M4(),_b=new M4(),FR={s:0,n:PI,e:PI/2,w:-PI/2};
const base=o=>new M4().makeRotationY(o.ry).setPosition(o.x,o.y,o.z);
/* a kiosk's part in its own frame, u from shut (0) to open (1) */
function rest(id,p,u){const m=new M4(),side=id==='marche'?FR.e:FR.w;const hinge=(f,y,z,a)=>m.makeRotationY(f).multiply(_a.makeTranslation(0,y,z)).multiply(_a.makeRotationX(a)).multiply(_a.makeTranslation(0,-y,-z)).multiply(_a.makeRotationY(-f));
  if(p===K_FRONT)return hinge(FR.s,LT,B-0.05,-1.62*u);if(p===K_SIDE)return hinge(side,LT,B-0.05,-1.62*u);if(p===K_FLAP)return hinge(FR.s,CH+0.05,B,(1-u)*1.5);if(p===K_FLAP2)return hinge(side,CH+0.05,B,(1-u)*1.5);
  if(p>=K_TRAYS){const y=p>=K_GOODS?CH:0;return m.makeTranslation(0,y,0).multiply(_a.makeScale(Math.max(u,1e-3),Math.max(u,1e-3),Math.max(u,1e-3))).multiply(_a.makeTranslation(0,-y,0));}return m;}
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
/* the morning in four steps (u 0..1): the front leaves fold up, the side ones follow, the counters swing down and are laid, the bulbs light and the slate goes out */
const STEP=[0,[0,0.25],[0.25,0.5],[0.5,0.64],[0.54,0.68],[0.60,0.75],[0.84,0.96],[0.64,0.76],[0.68,0.8]];
function kiosk(id,u){const o=PL[id];if(!o||o.u===u)return;o.u=u;const b=base(o),p0=P_KIO[id];for(let p=0;p<9;p++)PART[p0+p].copy(b).multiply(p?rest(id,p,ss(STEP[p][0],STEP[p][1],u)):_b.identity());}
function frames(){for(const [k,p] of [['column',P_COL],['arch',P_ARCH],['trough',P_TROUGH],['arch',P_PETAL]])if(PL[k])PART[p].copy(base(PL[k]));if(PJO.cart)PART[P_LEAF].copy(base(PJO.cart.A));
  if(PL.arch){const a=PL.arch,h=(x,z)=>{const [p,q]=W2(a,x,z);return heightAt(p,q)-a.y;};U.uPetG.value.set((h(1.7,1.8)-h(-1.7,1.8))/3.4,(h(0,3.6)-h(0,0))/3.6,0);}}

/* the handcart: on the ground's own tilt */
function cartTo(o){const h=(x,z)=>{const [p,q]=W2(o,x,z);return heightAt(p,q);};const sx=(h(0.7,0)-h(-0.7,0))/1.4,sz=(h(0,0.5)-h(0,-0.5))/1.0,y=(h(0.12,0.5)+h(0.12,-0.5))/2-sx*0.12;
  PART[P_CART].makeRotationY(o.ry).setPosition(o.x,y,o.z).multiply(_a.makeBasis(new V3(1,sx,0).normalize(),new V3(-sx,1,-sz).normalize(),new V3(0,sz,1).normalize()));const e=PJO.obj.cart;if(e){e.c.set(o.x,y+1,o.z);}const s=PJO.shade&&PJO.shade.cart;if(s){s.position.set(o.x,y,o.z);s.updateMatrixWorld(true);}}
const inView=(x,y,z,r)=>{_pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_f.setFromProjectionMatrix(_pm);_s.center.set(x,y,z);_s.radius=r;return Math.hypot(x-camera.position.x,z-camera.position.z)<60&&_f.intersectsSphere(_s);};
function cartTick(h,win,jump){const C=PJO.cart,e=PJO.obj.cart;if(!C||!e)return;
  /* by the column from seven, by the garden steps from one, gone home at nine; a flower seller stays home in the snow */
  const want=S.noAlive||win?null:h>=7&&h<13?C.A:h>=13&&h<21?C.B:null;
  if(want!==C.at&&(jump||C.at===undefined||S.noAlive||!(C.at&&inView(C.at.x,C.at.y+1,C.at.z,2.2))&&!(want&&inView(want.x,want.y+1,want.z,2.2)))){C.at=want;if(want)cartTo(want);/* (never seen to jump: it waits until nobody looks) */
    for(const q of [C.A,C.B])q.c.top=q===want?q.top:q.y-50;}
  e.on=!!C.at;C.wet=S.noAlive||win||C.at===C.A?0:h>=13&&h<18?1-ss(14,18,h):0;const l=PJO.obj.leaves;if(l)l.on=!(S.noAlive||win||C.at===C.A)&&h>=13&&h<21;if(PJO.shade&&PJO.shade.cart)PJO.shade.cart.visible=e.on;}

/* the pigeon: always on the admiral, away only at the noon bell, round the square once or twice and back */
const FLY=30;
function birdTick(dt,h){const b=PJO.bird,e=PJO.obj.bird,c=PL.column;if(!b||!e)return;e.on=!S.noAlive;if(!e.on)return;
  const near=Math.hypot(camera.position.x-c.x,camera.position.z-c.z)<130;
  if(b.h0!==undefined&&b.h0<12&&h>=12&&h<12.2&&b.t<0&&!b.heard){/* noon, and no bell has rung yet: the basilica strikes for it */
    b.t=0;emit('bell',{x:-9,z:-3,loud:1,range:1100,src:'basilica',count:12,alive:true});if(AC&&near)for(let i=0;i<4;i++)setTimeout(()=>AC.audioQ.push(['bell',-9,-3,{range:1100}]),i*2800);}
  if(h<11||h>13)b.heard=false;b.h0=h;
  if(b.t>=0){b.t+=dt;if(b.t>FLY)b.t=-1;}
  if(!near&&b.t<0&&b.set)return;b.set=true;const t=b.t<0?0:b.t,k=b.t<0?0:ss(0,2.6,t)*(1-ss(FLY-4.2,FLY-0.3,t));const at=(t,k,o)=>{const a=0.6+t*0.62,R=8.5+2*Math.sin(t*0.5);return o.set(b.p[0]+Math.cos(a)*R*k,b.p[1]-0.012+k*(1.6+1.3*Math.sin(t*0.7)),b.p[2]+Math.sin(a)*R*k);};
  const p=at(t,k,new V3()),q=at(t+0.12,b.t<0?0:ss(0,2.6,t+0.12)*(1-ss(FLY-4.2,FLY-0.3,t+0.12)),new V3()).sub(p);const yaw=b.t>=0&&q.lengthSq()>1e-5?Math.atan2(q.z,-q.x):0.9+0.5*Math.sin(uTime.value*0.13)*(Math.sin(uTime.value*0.31)>0.3?1:0.2);
  const m=PART[P_BIRD].copy(base(c)).multiply(_a.makeTranslation(p.x,p.y,p.z)).multiply(_a.makeRotationY(yaw)).multiply(_a.makeRotationZ(b.t<0?0.05*Math.sin(uTime.value*2.3)*(Math.sin(uTime.value*0.4)>0.7?1:0):0.25*k)).multiply(_a.makeScale(1.2,1.2,1.2));
  const w=Math.min(1,k*4),glide=Math.sin(t*0.9)>0.55?0.15:1,fl=Math.sin(t*34)*0.85*glide+0.12;
  for(const s of [-1,1]){const M=PART[s<0?P_BIRD+1:P_BIRD+2].copy(m);if(w>0){const z=s*0.055;M.multiply(_a.makeTranslation(-0.03,0.165,z)).multiply(_a.makeRotationX(-s*fl*w)).multiply(_a.makeRotationY(-s*1.35*w)).multiply(_a.makeScale(1+0.75*w,1,1+0.9*w)).multiply(_a.makeTranslation(0.03,-0.165,-z));}}}

/* the petals: a handful shaken loose each time she runs under the arch, three handfuls at most, each left in the gutter until the next is needed */
const PET=[{t:-1},{t:-1},{t:-1}];let petCd=0;
function petalTick(dt,win){const o=PJO.obj.petals;if(!o)return;const ok=!S.noAlive&&!win;let any=false;petCd-=dt;
  if(ok&&AC&&!S.indoor&&!S.fly){const d=AC.dog,[x,z]=L2(PL.arch,d.pos.x,d.pos.z);if(Math.abs(x)<1.5&&Math.abs(z)<0.8&&Math.abs(d.pos.y-PL.arch.y)<1&&d.speed>1.7&&petCd<=0)shake();}
  for(let i=0;i<3;i++){const p=PET[i],u=U.uPet.value[i];if(p.t>=0){p.t+=dt;if(!ok||p.t>240)p.t=-1;}u.x=p.t;u.y=p.t<0?0:p.t>225?(240-p.t)/15:1;if(p.t>=0)any=true;}o.on=any;}
function shake(){let k=0;for(let i=0;i<3;i++){if(PET[i].t<0){k=i;break;}if(PET[i].t>PET[k].t)k=i;}if(PET[k].t>=0&&PET[k].t<14)return;PET[k].t=0;petCd=3;}
PJO.shake=shake;

/* a drink at the trough: the small bowl at its foot. The same prompt, key and pose as the town's other bowls (wow.js) */
const DR={near:false,t:-1,l:0,el:null};
if(typeof addEventListener!=='undefined'&&!OFF)addEventListener('keydown',e=>{if(e.code!=='KeyX'||e.repeat||!DR.near||DR.t>=0||S.noAlive||S.indoor||!document.body.classList.contains('playing'))return;DR.t=0;DR.l=0;DR.on=false;e.preventDefault();e.stopImmediatePropagation();},true);
function drinkTick(dt,win){const o=PL.trough;if(!o||!AC)return;const d=AC.dog,[bx,bz]=W2(o,0,0.66);const by=o.y,dd=Math.hypot(d.pos.x-bx,d.pos.z-bz);DR.near=!S.noAlive&&!win&&!S.indoor&&!S.fly&&!d.ride&&d.grounded&&dd<1.05&&Math.abs(d.pos.y-by)<0.6;
  if(DR.near&&!DR.el){DR.el=document.createElement('div');DR.el.className='mk-prompt';DR.el.innerHTML='<b>X</b> drink';document.body.appendChild(DR.el);}if(DR.el){const s=DR.near&&DR.t<0?'1':'0';if(DR.el.style.opacity!==s)DR.el.style.opacity=s;}
  U.uRip.value=Math.max(0,U.uRip.value-dt*0.9);if(DR.t<0)return;DR.t+=dt;if(DR.t>2.9||(DR.t>0.5&&d.speed>1.2)||S.indoor){if(DR.t<2.9)d.eatT=0;DR.t=-1;return;}
  const tg=Math.atan2(bx-d.pos.x,bz-d.pos.z);if(DR.t<0.4){let a=tg-d.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));d.yaw+=a*Math.min(1,dt*10);const k=Math.min(1,dt*7);d.pos.x+=(bx-Math.sin(d.yaw)*0.42-d.pos.x)*k;d.pos.z+=(bz-Math.cos(d.yaw)*0.42-d.pos.z)*k;}
  if(DR.t>0.3&&!DR.on){DR.on=true;d.eatT=2.5;d.eatKind='water';}DR.l-=dt;if(DR.t>0.7&&DR.t<2.7&&DR.l<=0){DR.l=0.22;U.uRip.value=1;AC.audioQ.push(['splash',bx,bz]);if(Math.random()<0.25)AC.audioQ.push(['drip',bx,bz]);}}

// ---------------------------------------------------------------- once a frame
let AC=null,lastT=-1,lastH=-1;
/* winter comes to the arch, the kiosks and the trough while nobody looks at them (at once when the look itself is a winter one, or after a minute and a half of waiting) */
const WIN={on:null,look:null,w:0};
function season(want,look,dt){if(WIN.on===null||look!==WIN.look){WIN.on=want;WIN.look=look;WIN.w=0;return want;}if(want===WIN.on){WIN.w=0;return want;}WIN.w+=dt;let seen=false;for(const k of ['arch','marche','cabane','trough']){const o=PL[k];if(o&&inView(o.x,o.y+1.5,o.z,3)){seen=true;break;}}if(!seen||WIN.w>90){WIN.on=want;WIN.w=0;}return WIN.on;}
PJO.win=WIN;
function tick(force){const t=uTime.value;if(!PJO.ready||(t===lastT&&!force))return;const dt=lastT<0?0:clamp(t-lastT,0,0.1);lastT=t;const t0=performance.now();
  const h=TOD.h,jump=lastH<0||Math.abs(h-lastH)>0.3;lastH=h;const sn=GROUND_SNOW.value||0,look=VIBE.key==='snow'||VIBE.key==='snownight'||VIBE.wx==='winter',win=season(look||sn>(WIN.on?0.2:0.4),look,dt),lamp=TOD.lampK??(1-(TOD.dayK??1));
  U.uShow.value.set(win?0:1,win?1:0,S.noAlive?0:1,0);U.uPSnow.value=win?Math.max(sn,0.85):sn;U.uDay.value=SU.uDay.value=TOD.dayK??1;
  /* open from eight, shut at nine in the evening; 24 seconds each way. Without the Alive layer they simply stand open */
  const u=S.noAlive?1:h<12?clamp((h-8)/0.4,0,1):1-clamp((h-21)/0.4,0,1);
  for(const k of ['marche','cabane']){const o=PL[k];if(!o)continue;const lag=k==='cabane'?0.12:0;const v=S.noAlive?1:h<12?clamp((h-8-lag)/0.4,0,1):1-clamp((h-21-lag)/0.4,0,1);kiosk(k,v);const lit=ss(0.80,0.92,v)*(0.12+0.88*lamp);for(let i=0;i<9;i++)X[P_KIO[k]+i].y=lit;if(o.L)o.L.i=o.Li*Math.max(0.02,ss(0.80,0.92,v));PJO.open[k]=v;}
  X[P_LINES].y=lamp;X[P_COL].y=0;
  cartTick(h,win,jump);birdTick(dt,h);petalTick(dt,win);drinkTick(dt,win);
  const cx=camera.position.x,cz=camera.position.z;let vis=false;for(const o of OBJ)if(o.on&&Math.hypot(o.c.x-cx,o.c.z-cz)-o.r<o.max){vis=true;break;}MESH.visible=vis&&!PJO.hide;
  if(SOFT){const c=PL.cabane,st=c&&win&&!S.noAlive?ss(0.75,0.9,c.u||0):0;if(c){const [x,z]=W2(c,-0.85,B+0.21);SU.uSt.value.set(x,c.y+CH+0.27,z,st);}SU.uWet.value=PJO.cart?PJO.cart.wet:0;SOFT.visible=!PJO.hide&&(SU.uWet.value>0.01||st>0.01)&&Math.hypot(236-cx,-388-cz)<55;}
  PJO.ms=performance.now()-t0;}

if(!OFF){const prev=scene.onBeforeRender;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);try{tick();}catch(e){if(!PJO.err)console.warn('[pjc] tick',e);PJO.err=String(e);}};
  /* (the bus is asked a moment later: this file is read while world.js still is) */
  setTimeout(()=>{import('./actors.js').then(m=>{AC=m;}).catch(()=>{});try{on('bell',()=>{const b=PJO.bird;if(!b||b.t>=0||b.heard||Math.abs(TOD.h-12)>0.3)return;b.heard=true;b.t=0;},{x:222.4,z:-393.2,range:1100,alive:true,tag:'pigeon on the admiral'});}catch(e){console.warn('[pjc] no signals',e);}},0);}
