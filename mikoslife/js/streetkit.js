// ============================================================================
//  streetkit.js (2026-12-26, the brief's Step 6): what the two streets' own layers are made with (amable.js, gabriel.js).
//    lane(re)    a street by its name: a place on it is (s, v), metres along it and metres to the side, from ROADS
//    Bld         a builder: chamfered timber, rods, turned pieces, tubes, all into one mesh with colours, a lamp's glow and moving parts (bones)
//    Atlas       one picture sheet on the card only, painted a cell at a time and copied in, so no picture ever stops the game
//    Papers      every sheet of paper of a street in one draw: hung (they bend in the town's wind), pinned flat, or laid on the ground
//    Fx          flames, smoke, sparks, confetti and glows in one draw, moved on the card
//    Actor, Tale the town's own drawn people (people.js) with a path to walk, and a story told as a generator: it is only woken when its wait is over
//    snd         a sound at a place, from the files the game has or made here
//  Nothing here runs by itself. The people keep the town's one style (chars2d.js).
// ============================================================================
import {THREE,S,scene,renderer,camera,clamp,uTime,uWind,addObb,addLight} from './core.js';
import {ROADS,roadAt,heightAt,groundMeshY,GROUND_SNOW} from './world.js';
import {Q} from './quality.js';
import {AU,recBuf} from './audio.js';
import {dog,shadowAt} from './actors.js';
import {camIgnore} from './camcol.js';
import {TOD} from './daytime.js';
import * as PP from './people.js';
import {seatAt} from './performers.js';
let C2D=null;import('./chars2d.js').then(m=>{C2D=m;}).catch(()=>{});
export {PP};export const c2d=()=>C2D;
const PI=Math.PI,TAU=PI*2,V3=THREE.Vector3,M4=THREE.Matrix4,hyp=Math.hypot;
export const rng=s=>{s=(s*2654435761)>>>0||1;return ()=>{s=(s+0x6D2B79F5)|0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};};

// ---------------------------------------------------------------- a street's own coordinates
export function lane(re){const r=ROADS.find(q=>re.test(q.name||''));if(!r||!r.seg)return null;const L={r,len:r.L,
  at(s,v){const p=roadAt(r,s);let x=p.x,z=p.z;if(s<0){x+=p.tx*s;z+=p.tz*s;}else if(s>r.L){x+=p.tx*(s-r.L);z+=p.tz*(s-r.L);}return [x-p.tz*v,z+p.tx*v];},
  yaw(s,f){/* the way something faces: '+s', '-s' along the street, '+v', '-v' across it */const p=roadAt(r,s);return f==='+s'?Math.atan2(p.tx,p.tz):f==='-s'?Math.atan2(-p.tx,-p.tz):f==='+v'?Math.atan2(-p.tz,p.tx):Math.atan2(p.tz,-p.tx);},
  gy(s,v){const [x,z]=L.at(s,v);return ground(x,z);}};
  const m=roadAt(r,r.L/2);L.mx=m.x;L.mz=m.z;return L;}
export const ground=(x,z)=>{const a=groundMeshY(x,z),b=heightAt(x,z);return Math.abs(a-b)<0.4?a:b;};
/* how far the eye is from the street's own line */
export function laneDist(L,x,z){let b=1e9;for(const g of L.r.seg){const u=clamp((x-g.ax)*g.tx+(z-g.az)*g.tz,0,g.l),d=hyp(x-g.ax-g.tx*u,z-g.az-g.tz*u);if(d<b)b=d;}return b;}

// ---------------------------------------------------------------- shared numbers for the shaders
export const U={uGl:{value:0},uSn:GROUND_SNOW,uWt:{value:0},uGu:{value:0},uDay:{value:1}};
export const wet=()=>S.weather==='rain';
export const winter=()=>(GROUND_SNOW.value||0)>0.3;
/* gust: how hard it blows here just now (0 to 1), set by a street's own listener; it dies away by itself */
let tk=-1;
export function tickU(dt){if(tk===uTime.value)return;tk=uTime.value;/* (once a frame, whoever asks) */U.uGl.value=TOD.lampK??0;U.uDay.value=TOD.dayK??1;const w=wet()?Math.max(0.3,S.rainAmt||0):0;U.uWt.value+=(w-U.uWt.value)*Math.min(1,dt*0.4);U.uGu.value*=Math.exp(-dt*0.42);}

// ---------------------------------------------------------------- the builder
const _c=new THREE.Color(),_v=new V3(),_n=new V3(),_a=new V3(),_b=new V3(),_d=new V3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new V3(),_m=new M4(),_up=new V3(0,1,0);
export const mx=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>new M4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new V3(1,1,1));
function chamGeo(w,h,d,b){const X=w/2,Y=h/2,Z=d/2;b=Math.min(b,X*0.9,Y*0.9,Z*0.9);const H=[X,Y,Z],P=[],tri=(p,q,r)=>{const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*(p[0]+q[0]+r[0])+ny*(p[1]+q[1]+r[1])+nz*(p[2]+q[2]+r[2])<0)P.push(...p,...r,...q);else P.push(...p,...q,...r);};
  const cv=(sx,sy,sz,ax)=>{const s=[sx,sy,sz];return s.map((q,i)=>q*(i===ax?H[i]:H[i]-b));};
  for(let a=0;a<3;a++)for(const sg of [-1,1]){const o=[(a+1)%3,(a+2)%3],k=(p,q)=>{const s=[0,0,0];s[a]=sg;s[o[0]]=p;s[o[1]]=q;return cv(...s,a);};const A=k(-1,-1),B=k(1,-1),C=k(1,1),D=k(-1,1);tri(A,B,C);tri(A,C,D);}
  for(let a=0;a<3;a++){const o1=(a+1)%3,o2=(a+2)%3;for(const p of [-1,1])for(const q of [-1,1]){const k=(e,ax)=>{const s=[0,0,0];s[a]=e;s[o1]=p;s[o2]=q;return cv(...s,ax);};const A=k(-1,o1),B=k(1,o1),C=k(1,o2),D=k(-1,o2);tri(A,B,C);tri(A,C,D);}}
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])tri(cv(x,y,z,0),cv(x,y,z,1),cv(x,y,z,2));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;}
export class Bld{
  constructor(){this.P=[];this.N=[];this.C=[];this.E=[];this.B=[];this.m=new M4();this.bone=0;this.e=0;this.r=rng(77);this.j=0.07;}
  /* stand here: what follows is in metres from this point, +z the way it faces */
  on(x,y,z,yaw=0){this.m.makeRotationY(yaw).setPosition(x,y,z);return this;}
  add(g,col,l,vary=1){const q=g.index?g.toNonIndexed():g.clone();if(l)q.applyMatrix4(l);q.applyMatrix4(this.m);const p=q.attributes.position,n=q.attributes.normal;_c.setHex(col);const k=1+(this.r()-0.5)*2*this.j*vary;
    for(let i=0;i<p.count;i++){this.P.push(p.getX(i),p.getY(i),p.getZ(i));this.N.push(n.getX(i),n.getY(i),n.getZ(i));this.C.push(_c.r*k,_c.g*k,_c.b*k);this.E.push(this.e);this.B.push(this.bone);}q.dispose();return this;}
  /* a planed piece of timber or stone, its edges broken; x, y, z its middle */
  box(x,y,z,w,h,d,col,rx=0,ry=0,rz=0,b=0.006){return this.add(chamGeo(w,h,d,b),col,mx(x,y,z,rx,ry,rz));}
  rod(a,b,r,col,n=6,r2=r){_a.set(...a);_b.set(...b);_d.subVectors(_b,_a);const L=_d.length();if(L<1e-5)return this;const g=new THREE.CylinderGeometry(r2,r,L,n,1);_q.setFromUnitVectors(_up,_d.normalize());return this.add(g,col,new M4().compose(_v.addVectors(_a,_b).multiplyScalar(0.5),_q,_s.set(1,1,1)));}
  /* a square leg between two points */
  leg(a,b,t,col,ry=0){_a.set(...a);_b.set(...b);_d.subVectors(_b,_a);const L=_d.length();_q.setFromUnitVectors(_up,_d.normalize());const l=new M4().compose(_v.addVectors(_a,_b).multiplyScalar(0.5).clone(),_q.clone(),new V3(1,1,1));if(ry)l.multiply(new M4().makeRotationY(ry));return this.add(chamGeo(t,L,t,t*0.16),col,l);}
  tube(pts,r,col,n=6,seg){const c=new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p)));return this.add(new THREE.TubeGeometry(c,seg||pts.length*4,r,n,false),col);}
  lathe(prof,col,n=14,l){return this.add(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])),n),col,l);}
  sph(x,y,z,r,col,a=8,b=6,sy=1){return this.add(new THREE.SphereGeometry(r,a,b),col,new M4().makeScale(1,sy,1).setPosition(x,y,z));}
  ring(x,y,z,R,r,col,rx=0,ry=0,n=16,m=5,arc=TAU){return this.add(new THREE.TorusGeometry(R,r,m,n,arc),col,mx(x,y,z,rx,ry,0));}
  get tris(){return this.P.length/9;}
  geo(){const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),n));f('position',this.P,3);f('normal',this.N,3);f('color',this.C,3);f('aE',this.E,1);f('aB',this.B,1);this.P=this.N=this.C=this.E=this.B=null;return g;}
}
/* a barrel lying along x, its middle at 0: bulged staves each its own oak, a groove between two, six iron hoops, two heads set in, a bung */
export function barrel(B,L=0.66,R=0.27,ns=18,col=0x8f6236){const rr=t=>R*(1-0.2*Math.pow(Math.abs(t),2.1)),m0=new M4().makeRotationZ(-PI/2),seg=8;const j=B.j;B.j=0.16;
  for(let i=0;i<ns;i++){const P=[],a0=i/ns*TAU+0.012,a1=(i+1)/ns*TAU-0.012;for(let k=0;k<seg;k++){const t0=k/seg*2-1,t1=(k+1)/seg*2-1,p=(a,t,d=0)=>[Math.cos(a)*(rr(t)-d),t*L/2,Math.sin(a)*(rr(t)-d)],q=(a,b,c,d)=>P.push(...a,...c,...b,...a,...d,...c);q(p(a0,t0),p(a1,t0),p(a1,t1),p(a0,t1));}
    /* the end grain, 2 cm thick */for(const e of [-1,1]){const A=[Math.cos(a0)*rr(e),e*L/2,Math.sin(a0)*rr(e)],Bq=[Math.cos(a1)*rr(e),e*L/2,Math.sin(a1)*rr(e)],k=1-0.022/rr(e),C=[Bq[0]*k,Bq[1],Bq[2]*k],D=[A[0]*k,A[1],A[2]*k];if(e<0)P.push(...A,...Bq,...C,...A,...C,...D);else P.push(...A,...C,...Bq,...A,...D,...C);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();B.add(g,col,m0);}
  B.j=j;for(const t of [-0.95,-0.7,-0.36,0.36,0.7,0.95]){const r0=rr(t-0.045)+0.003,r1=rr(t+0.045)+0.003;B.add(new THREE.CylinderGeometry(r1,r0,L*0.045,ns*2,1,true),0x35322f,m0.clone().multiply(new M4().makeTranslation(0,t*L/2,0)));}
  for(const e of [-1,1])for(let k=0;k<5;k++){const w=rr(1)*2*0.96/5,x=(k-2)*w,h=Math.sqrt(Math.max(0,(rr(1)*0.93)**2-x*x))*2;B.add(chamGeo(0.012,h,w*0.97,0.003),0x9c6e40,mx(e*(L/2-0.03),0,x));}
  B.add(new THREE.CylinderGeometry(0.022,0.026,0.03,10),0xc9a06a,mx(0,R+0.006,0));return B;}

/* one material for everything built: vertex colours, a fine grain, snow lying on what faces up, darker in the rain, a lamp's glow (aE above 0: with the street
   lamps, below 0: always), and the bones. basic: lit by its own colours alone (the cellar) */
const GR=`float skH(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float skN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(skH(i),skH(i+vec3(1,0,0)),f.x),mix(skH(i+vec3(0,1,0)),skH(i+vec3(1,1,0)),f.x),f.y),mix(mix(skH(i+vec3(0,0,1)),skH(i+vec3(1,0,1)),f.x),mix(skH(i+vec3(0,1,1)),skH(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;
export function propMat(o={}){const N=o.bones||0,bas=!!o.basic,m=bas?new THREE.MeshBasicMaterial({vertexColors:true,side:o.side||THREE.FrontSide}):new THREE.MeshLambertMaterial({vertexColors:true,side:o.side||THREE.FrontSide});
  const uB=N?{value:Array.from({length:N},()=>new M4())}:null;m.userData.uB=uB;m.userData.uN={value:0};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uGl:U.uGl,uSn:U.uSn,uWt:U.uWt,uN:m.userData.uN});if(N)sh.uniforms.uB=uB;
    sh.vertexShader=`attribute float aE;varying float vE;varying vec4 vWq;uniform float uN;\n${N?`attribute float aB;uniform mat4 uB[${N}];\n`:''}`+sh.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>\n${N?'objectNormal=mat3(uB[int(aB+0.5)])*objectNormal;':''}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>\n${N?'transformed=(uB[int(aB+0.5)]*vec4(transformed,1.0)).xyz;':''}\nvE=aE;${o.count?'if(aE>=10.0){vE=0.0;if(aE-10.0>=uN)transformed*=0.0;}':''}`)
      .replace('#include <project_vertex>',`#include <project_vertex>\nvWq=vec4((modelMatrix*vec4(transformed,1.0)).xyz,${bas?'0.0':'objectNormal.y'});`);
    sh.fragmentShader='varying float vE;varying vec4 vWq;uniform float uGl,uSn,uWt;\n'+GR+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      {float gd=length(vWq.xyz-cameraPosition),k=1.0-smoothstep(7.0,20.0,gd);if(k>0.01&&vE==0.0){float a=skN(vWq.xyz*vec3(46.0,17.0,46.0))-0.5,b=skN(vWq.xyz*9.0)-0.5;diffuseColor.rgb*=1.0+k*(a*0.26+b*0.16);}
      ${bas?'':`float up=smoothstep(0.55,0.85,vWq.w)*step(-0.5,-abs(vE));diffuseColor.rgb*=1.0-0.3*uWt*(0.4+0.6*up);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.80,0.84,0.90),up*clamp(uSn*1.2,0.0,0.94));`}}`)
      .replace(bas?'#include <opaque_fragment>':'#include <emissivemap_fragment>',bas?'outgoingLight*=1.0+abs(vE);\n#include <opaque_fragment>':'#include <emissivemap_fragment>\nif(vE!=0.0)totalEmissiveRadiance+=diffuseColor.rgb*(vE>0.0?vE*uGl:-vE);');};
  m.customProgramCacheKey=()=>`streetkit|${N}|${bas?1:0}|${o.count?1:0}`;return m;}
export function propMesh(B,o={}){const g=B.geo(),m=new THREE.Mesh(g,propMat(o));m.matrixAutoUpdate=false;m.receiveShadow=true;m.name=o.name||'street';if(o.bones){m.frustumCulled=false;m.userData.noSun=m.userData.noTiny=true;/* (its parts are moved by the card: where it is cannot be read off its box) */camIgnore(m);}else g.computeBoundingSphere();return m;}

// ---------------------------------------------------------------- the picture sheet, on the card only
const _p2=new THREE.Vector2(),SRC=new Map();
export class Atlas{
  constructor(W,H){this.W=W;this.H=H;const t=this.tex=new THREE.FramebufferTexture(W,H);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=Q.low?2:8;t.needsUpdate=true;this.q=[];this.n=0;renderer.initTexture(t);}
  /* a scratch canvas of a size (one for each size used) */
  static pad(w,h){const k=w+'x'+h;let p=SRC.get(k);if(!p){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;p={c,g:c.getContext('2d',{willReadFrequently:false}),t};SRC.set(k,p);}return p;}
  /* a drawn canvas texture into its place, x, y from the top left */
  put(t,x,y,h){t.needsUpdate=true;_p2.set(x,this.H-y-h);renderer.copyTextureToTexture(_p2,t,this.tex);this.n++;}
  paint(r,fn){const p=Atlas.pad(r[2],r[3]),g=p.g;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,r[2],r[3]);g.save();fn(g,r[2],r[3]);g.restore();this.put(p.t,r[0],r[1],r[3]);}
  later(r,fn){this.q.push([r,fn]);}
  tick(){const j=this.q.shift();if(j)this.paint(j[0],j[1]);return !!j;}
  uv(r,o,i){o[i]=(r[0]+0.75)/this.W;o[i+1]=1-(r[1]+r[3]-0.75)/this.H;o[i+2]=(r[2]-1.5)/this.W;o[i+3]=(r[3]-1.5)/this.H;}
}

// ---------------------------------------------------------------- the papers
/* one instance: its matrix puts the middle of its top edge, x along it, z out of its face. rect: its picture; w, h; flut: how much the wind has of it; kind 0 paper,
   1 a canvas or a board (no back), 2 laid flat with holes, 3 two sheets back to back (read from both sides); peg 0 none, 1 two wooden pegs, 2 one black clip; roll: how much of it is let down (0 to 1); glow by night */
export class Papers{
  constructor(atlas,n,name){this.A=atlas;this.n=n;const nx=4,ny=7,P=[],Uv=[],K=[],N=[],I=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){P.push(i/nx-0.5,-j/ny,0);Uv.push(i/nx,1-j/ny);K.push(0);N.push(0,0,1);}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;I.push(a,c,b,b,c,d);}
    const part=(x,y,z,w,h,d,k,rx=0)=>{const g=new THREE.BoxGeometry(w,h,d).applyMatrix4(mx(x,y,z,rx,0,0)),o=P.length/3;for(let i=0;i<g.attributes.position.count;i++){P.push(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i));N.push(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i));Uv.push(0,0);K.push(k);}for(const q of g.index.array)I.push(o+q);};
    /* a peg: two slats, the spring round them */
    for(const k of [1,2]){part(0,-0.012,0.0075,0.011,0.072,0.007,k,0.05);part(0,-0.012,-0.0075,0.011,0.072,0.007,k,-0.05);part(0,0.004,0,0.0135,0.006,0.024,k+4);}
    /* a clip: the jaw, its two wire ears */part(0,-0.004,0,0.05,0.022,0.012,3);part(0,0.02,0.007,0.022,0.034,0.002,7,0.25);part(0,0.02,-0.007,0.022,0.034,0.002,7,-0.25);
    const g=this.g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setAttribute('aG',new THREE.Float32BufferAttribute(K,1));g.setIndex(I);
    const at=(k,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);g.setAttribute(k,a);return a;};this.iR=at('iR',4);this.iS=at('iS',4);this.iK=at('iK',4);
    const m=new THREE.MeshLambertMaterial({map:atlas.tex,side:THREE.DoubleSide,alphaTest:0.35});
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uTime,uWind,uGl:U.uGl,uGu:U.uGu,uWt:U.uWt,uDay:U.uDay});
      sh.vertexShader='attribute float aG;attribute vec4 iR,iS,iK;uniform float uTime,uGu;uniform vec4 uWind;varying float vG,vKd,vNg;varying vec2 vMb;\n'+sh.vertexShader
        .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=iR.xy+vec2(uv.x,1.0-(1.0-uv.y)*iK.x)*iR.zw;vMb=iR.xy+vec2(1.0-uv.x,1.0-(1.0-uv.y)*iK.x)*iR.zw;vG=aG;vKd=iS.w;vNg=iK.z;')
        .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float gT=-position.y,gH=iS.y*iK.x,gP=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3;vec3 gN=vec3(instanceMatrix[2][0],instanceMatrix[2][1],instanceMatrix[2][2]);float gB=dot(uWind.xy,gN.xz),gF=iS.z*(0.35+uWind.z*0.9+uGu*2.2);
        float w1=sin(uTime*(2.1+uGu*3.4)+gP-gT*2.4),w2=sin(uTime*(4.7+uGu*6.0)+gP*2.0-gT*5.0+position.x*3.0);
        float gZ=gF*(gB*(0.10+0.42*uGu)+0.05*w1+0.022*w2*(0.4+uGu)),gD=gT*gT*gH*gZ*2.0;
        if(aG<0.5){float dz=2.0*gT*gZ*2.0;objectNormal=normalize(vec3(-gF*0.05*cos(uTime*4.7+gP*2.0-gT*5.0+position.x*3.0)*gT,dz,1.0));}`)
        .replace('#include <begin_vertex>',`vec3 transformed;
        if(aG<0.5)transformed=vec3(position.x*iS.x*(1.0-0.02*abs(gZ)*gT),position.y*gH*(1.0-min(0.35,gZ*gZ*gT*0.9)),gD);
        else{float t=aG>4.5?aG-4.0:aG;bool cl=t>2.5;float on=cl?step(1.5,iK.y):step(0.5,iK.y)*step(iK.y,1.5);transformed=(position+vec3(cl?0.0:(t<1.5?-0.36:0.36)*iS.x,0.0,0.0))*on;}`);
      sh.fragmentShader='varying float vG,vKd,vNg;varying vec2 vMb;uniform float uGl,uWt,uDay;\n'+sh.fragmentShader
        .replace('#include <map_fragment>',`if(vG<0.5){vec4 tx=texture2D(map,vKd>2.5&&!gl_FrontFacing?vMb:vMapUv);if(vKd>1.5&&vKd<2.5)diffuseColor*=tx;else{vec3 cc=tx.rgb;if(!gl_FrontFacing&&vKd<2.5){cc=vKd>0.5?vec3(0.42,0.33,0.22):mix(vec3(0.80,0.76,0.66),cc,0.16);}diffuseColor.rgb*=cc*(1.0-0.16*uWt);}}
        else diffuseColor.rgb*=vG>6.5?vec3(0.30,0.30,0.32):vG>4.5?vec3(0.42,0.42,0.44):vG>2.5?vec3(0.03,0.03,0.035):vec3(0.52,0.33,0.15);`)
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(vG<0.5&&(vKd<1.5||vKd>2.5))totalEmissiveRadiance+=diffuseColor.rgb*(vNg*uGl*vec3(1.0,0.80,0.55)+(vKd<0.5||vKd>2.5?0.10*uDay:0.0));');};
    m.customProgramCacheKey=()=>'streetkit-paper';this.m=new THREE.InstancedMesh(g,m,n);this.m.name=name||'papers';this.m.frustumCulled=false;this.m.receiveShadow=true;this.m.count=0;this.dm=this.da=true;for(let i=0;i<n;i++)this.m.setMatrixAt(i,_m.makeScale(0,0,0));}
  set(i,r,w,h,flut=0,kind=0,peg=0,glow=0.12,roll=1){this.A.uv(r,this.iR.array,i*4);const s=this.iS.array,k=this.iK.array;s[i*4]=w;s[i*4+1]=h;s[i*4+2]=flut;s[i*4+3]=kind;k[i*4]=roll;k[i*4+1]=peg;k[i*4+2]=glow;this.m.count=Math.max(this.m.count,i+1);this.da=true;}
  rect(i,r){this.A.uv(r,this.iR.array,i*4);this.da=true;}
  roll(i,v){if(this.iK.array[i*4]!==v){this.iK.array[i*4]=v;this.da=true;}}
  peg(i,v){this.iK.array[i*4+1]=v;this.da=true;}
  at(i,x,y,z,yaw,pitch=0,roll=0,k=1){this.m.setMatrixAt(i,_m.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(pitch,yaw,roll,'YXZ')),_s.set(k,k,k)));this.dm=true;}
  flush(){if(this.dm){this.m.instanceMatrix.needsUpdate=true;this.dm=false;}if(this.da){this.iR.needsUpdate=this.iS.needsUpdate=this.iK.needsUpdate=true;this.da=false;}}
}

// ---------------------------------------------------------------- flames, smoke, sparks, confetti, glows: one draw
/* kinds: 0 a flame, 1 chimney smoke, 2 confetti, 3 a soft glow (with the lamps), 4 a spark off a fire, 5 steam or breath, 6 a glow that is always there. lv: how much of each group there is */
export class Fx{
  constructor(list,name){const n=list.length,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-0.5,0,0,0.5,0,0,0.5,1,0,-0.5,1,0],3));g.setIndex([0,1,2,0,2,3]);
    const A=new Float32Array(n*4),B=new Float32Array(n*4),r=rng(n+5);list.forEach((q,i)=>{A.set([q.x,q.y,q.z,q.k],i*4);B.set([q.seed??r(),q.size||0.2,q.g||0,q.dir??r()*TAU],i*4);});g.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=n;
    this.lv=Array.from({length:6},()=>0);const u=this.u={uT:uTime,uW:uWind,uGl:U.uGl,uDay:U.uDay,uGu:U.uGu,uLv:{value:this.lv},uC:{value:99}};
    const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
      vertexShader:`attribute vec4 iA,iB;uniform float uT,uGl,uDay,uGu,uC;uniform vec4 uW;uniform float uLv[6];varying vec2 vU;varying vec4 vK;varying float vL;
      void main(){float k=iA.w,sd=iB.x,sz=iB.y,lv=uLv[int(iB.z+0.5)];vec3 p=iA.xyz;vec2 q=position.xy;float a=lv;vec2 wd=uW.xy*(0.3+uW.z+uGu);vU=vec2(q.x+0.5,q.y);vec3 R=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0])),Up=vec3(0.0,1.0,0.0);
        if(k<0.5){float f=0.86+0.14*sin(uT*9.0+sd*40.0)+0.08*sin(uT*23.0+sd*90.0);q*=vec2(sz*0.62,sz*f*(0.5+0.5*lv));p+=R*q.x+Up*q.y;p.xz+=wd*q.y*0.12*sz;}
        else if(k<1.5){float u=fract(uT*0.062+sd);float s=sz*(0.5+2.6*u);p.y+=u*(sz>1.0?7.5:5.0);p.xz+=wd*u*u*4.0+vec2(sin(sd*50.0+u*5.0),cos(sd*31.0+u*4.0))*0.22*u;a*=smoothstep(0.0,0.1,u)*pow(1.0-u,1.35);q.y-=0.5;Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);p+=(R*q.x+Up*q.y)*s;}
        else if(k<2.5){float u=uC-sd*0.5;if(u<0.0||u>9.0)a=0.0;float d=0.6+2.2*fract(sd*17.3),up=1.5*fract(sd*7.7)+0.5;float v=min(u,0.5+up*0.9);vec3 dr=vec3(cos(iB.w),0.0,sin(iB.w));float y=0.5+up*u*0.9-0.62*u*u;float g0=-iB.y;p+=dr*d*(1.0-exp(-u*1.3));p.xz+=wd*0.2*min(u,4.0);p.y+=max(y,-1.28);float sp=y>-1.28?u*7.0+sd*60.0:sd*60.0;a*=1.0-smoothstep(6.5,9.0,u);vec3 X=vec3(cos(sp),sin(sp*0.7)*step(-1.28,y),sin(sp)),Y=normalize(cross(X,vec3(0.3,0.2,0.9)));if(y<=-1.28){X=vec3(cos(sp),0.0,sin(sp));Y=vec3(-sin(sp),0.0,cos(sp));}q.y-=0.5;p+=(X*q.x+Y*q.y*1.5)*0.034;}
        else if(k<3.5||k>5.5){q.y-=0.5;Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float f=1.0+0.07*sin(uT*7.0+sd*40.0)+0.05*sin(uT*17.0+sd*9.0);p+=(R*q.x+Up*q.y)*sz;a*=f*(k>5.5?1.0:uGl);p+=normalize(cameraPosition-p)*0.12;}
        else if(k<4.5){float u=fract(uT*(0.28+0.2*sd)+sd*7.0);p.y+=u*1.5;p.xz+=wd*u*0.5+vec2(sin(sd*90.0+u*9.0),cos(sd*70.0+u*7.0))*0.13*u;a*=(1.0-u)*step(fract(sd*13.0+floor(uT*(0.28+0.2*sd)+sd*7.0)*0.37),0.6);q.y-=0.5;p+=(R*q.x+vec3(0.0,1.0,0.0)*q.y)*0.016;}
        else{float u=fract(uT*0.32+sd);p.y+=u*0.9;p.xz+=wd*u*0.35;a*=smoothstep(0.0,0.2,u)*(1.0-u);q.y-=0.5;p+=(R*q.x+vec3(0.0,1.0,0.0)*q.y)*sz*(0.5+1.6*u);}
        vK=vec4(k,sd,a,uDay);vL=a;gl_Position=a<=0.002?vec4(2.0,2.0,2.0,1.0):projectionMatrix*viewMatrix*vec4(p,1.0);}`,
      fragmentShader:`varying vec2 vU;varying vec4 vK;varying float vL;uniform float uT;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float k=vK.x,sd=vK.y;vec2 c=vU-vec2(0.5);
        if(k<0.5){float t=uT*2.6+sd*30.0,y=vU.y;float x=(vU.x-0.5)*2.0+(n(vec2(y*3.0,t))-0.5)*0.9*y;float w=0.62*sqrt(max(0.0,y*5.0))*step(y,0.2)+step(0.2,y)*0.62*pow(max(0.0,1.0-(y-0.2)/0.8),0.75);float b=smoothstep(w,w*0.25,abs(x))*smoothstep(0.0,0.05,y)*(0.75+0.5*n(vec2(x*2.0,y*4.0-t*1.4)));if(b<0.01)discard;vec3 col=mix(vec3(1.7,0.42,0.06),vec3(2.4,1.35,0.42),smoothstep(0.25,0.95,b));col=mix(col,vec3(0.35,0.42,1.1),smoothstep(0.16,0.0,y)*0.5);gl_FragColor=vec4(col*b*vL,b*0.35*vL);}
        else if(k<1.5||(k>4.5&&k<5.5)){float r=length(c)*2.0,q=n(c*4.0+vec2(sd*20.0,-uT*0.25+sd*9.0));float a=smoothstep(1.0,0.1,r+q*0.5-0.15)*min(1.0,vL*0.85);float lit=clamp(0.35+vU.y*0.6+(q-0.5)*0.7,0.0,1.0);vec3 col=mix(mix(vec3(0.05,0.053,0.066),vec3(0.17,0.17,0.19),lit),mix(vec3(0.42,0.45,0.52),vec3(1.12,1.10,1.06),lit),vK.w);gl_FragColor=vec4(col*a,a);}
        else if(k<2.5){vec3 col=sd<0.3?vec3(0.95,0.93,0.88):sd<0.5?vec3(0.93,0.55,0.62):sd<0.7?vec3(0.95,0.78,0.36):sd<0.86?vec3(0.55,0.72,0.86):vec3(0.62,0.80,0.58);float l=0.18+0.82*vK.w;gl_FragColor=vec4(col*l*vL,vL);}
        else if(k<3.5||k>5.5){float r=length(c)*2.0,a=pow(max(0.0,1.0-r),2.2)*vL;gl_FragColor=vec4(vec3(1.0,0.62,0.27)*a*0.55,0.0);}
        else{float a=smoothstep(0.5,0.0,length(c))*vL;gl_FragColor=vec4(vec3(2.6,1.05,0.25)*a,0.0);}}`});
    this.m=new THREE.Mesh(g,m);this.m.name=name||'streetFx';this.m.frustumCulled=false;this.m.matrixAutoUpdate=false;this.m.renderOrder=6;this.m.userData.noSun=true;this.m.userData.noFig=true;}
}

// ---------------------------------------------------------------- solids and lamps that go with the Alive layer
export function solids(){const L=[];let on=true;return {add(x,z,hx,hz,ry,top){const c=addObb(x,z,hx,hz,ry,top,-0.3);L.push([c,c.top,c.bottom]);return c;},set(v){if(v===on)return;on=v;for(const [c,t,b] of L){c.top=v?t:-1e9;c.bottom=v?b:-1e9;}}};}
export function lamp(x,y,z,col,i,r,f=-1){const L=addLight(x,0,z,col,i,r,f);L.y=y;L.i0=i;return L;}

// ---------------------------------------------------------------- sound
const MADE=new Map();
function made(name){let b=MADE.get(name);if(b)return b;const c=AU.ctx,sr=c.sampleRate,D={tape:0.55,pulley:0.5,roll:1.1,thump:0.35,scratch:0.3,flick:0.09,match:0.7,chalk:0.22}[name]||0.4;b=c.createBuffer(1,Math.floor(sr*D),sr);const d=b.getChannelData(0);let l=0,l2=0;const r=rng(name.length*131+7);
  for(let i=0;i<d.length;i++){const t=i/sr,u=t/D,w=r()*2-1;let v=0;
    if(name==='tape'){/* tape torn off its roll: a rising rasp of little catches, then the snap */const f=150+420*u;const saw=((t*f)%1);v=(w*0.6+w*l*0.4)*(saw<0.45?1:0.25)*(u<0.82?0.35+0.5*u:0);if(u>0.84&&u<0.9)v=w*(1-(u-0.84)/0.06);l=w;v=v-l2*0.55;l2=v;}
    else if(name==='pulley'){const f=1050+260*Math.sin(u*9)+90*Math.sin(t*180);l+=TAU*f/sr;v=(Math.sin(l)*0.5+Math.sin(l*2.01)*0.24)*Math.pow(Math.sin(PI*u),1.5)*(0.6+0.4*Math.sin(t*95))*0.5;}
    else if(name==='roll'){l=l*0.975+w*0.025;const bump=Math.pow(Math.max(0,Math.sin(t*TAU*6.4)),7);v=l*5*(0.35+bump)*Math.sin(PI*u);}
    else if(name==='thump'){v=Math.sin(TAU*(62*t-38*t*t))*Math.exp(-t*13)+w*Math.exp(-t*70)*0.35;}
    else if(name==='flick'){v=w*Math.exp(-t*85)*(0.5+0.5*Math.sin(t*5200));}
    else{l=l*0.35+w*0.65;v=(w-l)*Math.pow(Math.sin(PI*Math.min(1,u*1.05)),0.6)*(0.55+0.45*Math.sin(t*70+3*Math.sin(t*31)))*0.6;}
    d[i]=clamp(v,-1,1);}
  MADE.set(name,b);return b;}
const _w=new V3();
/* a sound at x, z: o.vol, o.range (metres to silence), o.rate, o.lp (behind a wall: hertz), o.made (one of the ones above) */
export function snd(type,x,z,o={}){const c=AU.ctx;if(!c||!AU.on||S.indoor||S.noAlive)return false;const dx=x-camera.position.x,dz=z-camera.position.z,r=hyp(dx,dz),R=o.range||16,v=clamp(1-r/R,0,1);if(v<=0)return false;const b=o.made?made(type):recBuf(type);if(!b)return false;
  camera.getWorldDirection(_w);const t=c.currentTime+(o.at||0),s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();s.buffer=b;s.playbackRate.value=(o.rate||1)*(1+(Math.random()-0.5)*0.08);g.gain.value=(o.vol??0.1)*v*v*AU.vol.sfx;p.pan.value=clamp((dx*-_w.z+dz*_w.x)/(r+0.1),-1,1)*0.65;
  if(o.lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;s.connect(f);f.connect(g);}else s.connect(g);g.connect(p);p.connect(AU.sfx);s.start(t);if(o.dur){g.gain.setTargetAtTime(0,t+o.dur,0.08);s.stop(t+o.dur+0.5);}return true;}

// ---------------------------------------------------------------- the people and their stories
const _o=[0,0,0],HO={ang:0,vis:1};
export class Actor{
  /* o: kit, seed, s (size), hat ('n', 'top', 'cap', 'beret'...), clips he needs, dress(fl, body), inst */
  constructor(L,o){this.L=L;this.o=o;this.x=0;this.z=0;this.yaw=0;this.clip='idle';this.rate=1;this.path=[];this.pi=0;this.sp=1;this.wk='walk';this.end='idle';this.on=false;this.seat=null;this.b=null;this.ok=false;this.t=0;this.face=null;this.hold=0;this.y=null;this.fade=1;this.door=null;}
  body(){if(!PP.PEOPLE.ready||!C2D||!C2D.F2.ready)return null;const o=this.o;if(!this.b){this.b=new PP.Body(PP.seeded(o.seed),{kit:o.kit,ult:0,scarf:false,prop:null,inst:o.inst||null,glove:false,s:o.s||1});this.b.hatK=o.hat||'n';this.b.cap=0;}
    if(!this.b.ready)return null;if(!this.ok){const fl=C2D.flatLook(this.b,{noB:true,clips:['walk','idle'].concat(o.clips||[])});if(!fl)return null;this.ok=true;if(o.dress)o.dress(fl,this.b);this.b._pd=0;}return this.b;}
  put(s,v,f){const [x,z]=this.L.at(s,v);this.x=x;this.z=z;this.path.length=0;this.seat=null;if(f!==undefined)this.yaw=typeof f==='string'?this.L.yaw(s,f):f;this.on=true;return this;}
  sit(x,y,z,yaw,clip='sit'){this.seat=[x,y,z];this.x=x;this.z=z;this.yaw=yaw;this.clip=clip;this.path.length=0;this.on=true;return this;}
  stand(){this.seat=null;return this;}
  /* walk through the places [s, v], then look f and do clip end */
  go(P,o={}){this.seat=null;this.path.length=0;this.pi=0;for(const q of P){const a=this.L.at(q[0],q[1]);this.path.push(a[0],a[1]);}this.sp=o.sp||1.05;this.wk=o.wk||'walk';this.end=o.end||'idle';this.face=o.f===undefined?null:typeof o.f==='string'?this.L.yaw(P[P.length-1][0],o.f):o.f;this.on=true;return this;}
  get busy(){return this.path.length>0;}
  act(clip,rate=1){this.clip=clip;this.rate=rate;return this;}
  look(x,z){this.face=Math.atan2(x-this.x,z-this.z);}
  tick(dt,far=70){if(!this.on){this.hide();return;}let clip=this.clip,rate=this.rate;
    if(this.path.length){const tx=this.path[this.pi],tz=this.path[this.pi+1],dx=tx-this.x,dz=tz-this.z,l=hyp(dx,dz),st=this.sp*dt;clip=this.wk;rate=this.sp/0.95;const a=Math.atan2(dx,dz);let d=((a-this.yaw)%TAU+TAU*1.5)%TAU-PI;if(l>0.02)this.yaw+=d*Math.min(1,dt*7);
      if(l<=st+1e-3){this.x=tx;this.z=tz;this.pi+=2;if(this.pi>=this.path.length){this.path.length=0;this.clip=this.end;this.rate=1;}}else{this.x+=dx/l*st;this.z+=dz/l*st;}}
    else if(this.face!==null){const d=((this.face-this.yaw)%TAU+TAU*1.5)%TAU-PI;this.yaw+=d*Math.min(1,dt*6);if(Math.abs(d)<0.01)this.face=null;}
    const cd=hyp(this.x-camera.position.x,this.z-camera.position.z);if(cd>far){this.hide();return;}const b=this.body();if(!b)return;
    b.play(clip,dt,rate);let x=this.x,z=this.z,y=this.y!==null?this.y:heightAt(x,z);if(this.seat){if(!seatAt(b,clip,this.seat[0],this.seat[1],this.seat[2],this.yaw,_o))return;x=_o[0];y=_o[1];z=_o[2];}
    if(this.door&&C2D.flatDoor&&!C2D.flatDoor(b,this.door,x,z,false)){b.hide();return;}b.show(x,y,z,this.yaw,cd);if(cd<40&&!this.seat&&this.y===null)shadowAt(x,y,z,0.5,0.42,this.yaw);}
  /* where the drawing has a hand (0 right, 1 left), a little toward the eye: something held there sits on it. false: none to be had */
  hand(k,out){const b=this.b;if(!b||!b.ready||!C2D||!(b.slot>=0)||!C2D.flatWrist(b,k,out,HO))return false;const dx=camera.position.x-out.x,dz=camera.position.z-out.z,l=hyp(dx,dz)||1,q=HO.vis?0.07:-0.05;out.x+=dx/l*q;out.z+=dz/l*q;return true;}
  hide(){if(this.b&&this.b.slot>=0)this.b.hide();}
}
/* a story: a generator that yields what it waits for: seconds, an actor (until they are where they were going), or a function (until it says yes) */
export class Tale{constructor(fn){this.fn=fn;this.it=null;this.w=0;this.c=null;}
  tick(dt){if(this.w>0){this.w-=dt;return;}const c=this.c;if(c){if(typeof c==='function'?!c():c.busy)return;this.c=null;}if(!this.it)this.it=this.fn();const r=this.it.next();if(r.done){this.it=null;this.w=0.5;return;}const v=r.value;if(typeof v==='number')this.w=v;else this.c=v||null;}
  reset(){this.it=null;this.w=0;this.c=null;}}
export const inHours=(h,a,b)=>a<=b?h>=a&&h<b:h>=a||h<b;
export {dog,camIgnore};
export const camIgnoreAll=l=>l.forEach(o=>camIgnore(o));
export const ready=()=>ROADS.length>0;
