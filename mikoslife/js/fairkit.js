// ============================================================================
//  MIKO - the small kit the second half of the fair is built with (2026-12-25, the owner: "really make it dense", "make every corner alive and
//  intentional"): shapes gathered into very few draws. Three buffers per thing: LIT (painted, takes the light of the day), LED (gives light, and runs,
//  chases, breathes: see KINDS) and SIGN (words from one drawn sheet). Used by coaster.js, fairmore.js, bigtop.js, minigolf.js and bungee.js.
//    KINDS  0 steady   1 comet: three bright heads racing along s (0..1), a tail behind each   2 chase: bulbs one after the other (s in metres)
//           3 to the beat   4 a slow run along s (paths)   5 colours run along s   6 breathe   7 sparkle
// ============================================================================
import {THREE,PI,TAU,uTime,cellCut} from './core.js';
import {TOD} from './daytime.js';
import {LBEAT} from './carnlights.js';
export const FU={uT:uTime,uB:LBEAT,uN:{value:1},uE:{value:0.2},uSp:{value:0.5},uC:{value:0}};
export function fairLight(){const l=TOD.lampK??(1-(TOD.dayK??1));FU.uN.value=0.5+1.25*l;FU.uE.value=0.03+0.24*l;FU.uC.value=1-Math.min(1,l);return l;}
let LITM=null,LEDM=null;
export function litMat(){if(LITM)return LITM;const m=LITM=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.name='fairLit';m.onBeforeCompile=s=>{s.uniforms.uE=FU.uE;s.uniforms.uC=FU.uC;/* by day the paint keeps its depth under the bright sky */s.fragmentShader='uniform float uE,uC;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(vec3(1.0),pow(diffuseColor.rgb+0.0001,vec3(0.45))*0.92,uC);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*uE;');};m.customProgramCacheKey=()=>'fairLit2';return m;}
export function ledMat(){if(LEDM)return LEDM;const m=LEDM=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});m.name='fairLed';m.onBeforeCompile=s=>{Object.assign(s.uniforms,FU);
  s.vertexShader='attribute vec3 aL;varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vL=aL;');
  s.fragmentShader='uniform float uT,uN,uSp;uniform vec4 uB;varying vec3 vL;\nvec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.);}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float s=vL.x,k=floor(vL.y+0.5),g=1.0;vec3 w=vec3(0.);
   if(k<0.5)g=1.0;
   else if(k<1.5){float a=fract(uT*uSp-s*3.0),b=fract(uT*uSp*0.5+s*2.0);float c=exp(-a*9.0),h=exp(-a*70.0);g=0.16+0.10*sin(s*220.0-uT*5.0)*0.5+2.3*c+0.5*exp(-b*16.0);w=vec3(1.6)*h;}
   else if(k<2.5){float a=0.5+0.5*cos((s-uT*5.0)*2.1);g=0.25+1.35*a*a*a*a;}
   else if(k<3.5)g=0.30+1.2*uB.w+0.3*uB.z;
   else if(k<4.5){float a=0.5+0.5*cos(s*0.55-uT*2.6);g=0.45+1.15*pow(a,8.0);}
   else if(k<5.5){diffuseColor.rgb=mix(vec3(1.),hue(s*0.03-uT*0.12),0.85);g=0.95;}
   else if(k<6.5)g=0.55+0.45*sin(uT*1.6+s);
   else g=fract(sin(floor(s*7.0)*12.9898+floor(uT*5.0+s)*7.233)*43758.5)>0.72?1.7:0.35;
   diffuseColor.rgb=(diffuseColor.rgb*g+w)*vL.z*uN;}`);};m.customProgramCacheKey=()=>'fairLed1';return m;}
const _m=new THREE.Matrix4(),_n=new THREE.Matrix3(),_v=new THREE.Vector3(),_c=new THREE.Color(),_e=new THREE.Euler(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
/* a place: x y z, turned ry rx rz, sized sx sy sz */
export const at=(x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_s.set(sx,sy,sz));
const GC=new Map();const keep=(k,f)=>{let g=GC.get(k);if(!g){g=f().toNonIndexed();GC.set(k,g);}return g;};
export const BOX_=()=>keep('b',()=>new THREE.BoxGeometry(1,1,1)),CYL_=(n=10,top=1)=>keep('c'+n+','+top,()=>new THREE.CylinderGeometry(top,1,1,n)),SPH_=(a=12,b=8)=>keep('s'+a+','+b,()=>new THREE.SphereGeometry(1,a,b)),CONE_=(n=12)=>keep('k'+n,()=>new THREE.ConeGeometry(1,1,n)),TOR_=(t=0.1,n=24,m=6,arc=TAU)=>keep('t'+[t,n,m,arc],()=>new THREE.TorusGeometry(1,t,m,n,arc)),DISC_=(n=24)=>keep('d'+n,()=>new THREE.CircleGeometry(1,n));
class Buf{constructor(led){this.p=[];this.n=[];this.c=[];this.u=[];this.e=[];this.l=led?[]:null;}}
export class Kit{
  constructor(){this.lit=new Buf(false);this.led=new Buf(true);this.sg=new Buf(false);this.M=null;}
  geo(g,m,col,led){const B=led?this.led:this.lit;if(this.M)m=m?_m.multiplyMatrices(this.M,m).clone():this.M;const P=g.attributes.position,N=g.attributes.normal;if(m)_n.getNormalMatrix(m);{/* how big the whole shape is (the long way by the middle way): core.js cellCut */if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,q=m?m.elements:null,X=(b.max.x-b.min.x)*(q?Math.hypot(q[0],q[1],q[2]):1),Y=(b.max.y-b.min.y)*(q?Math.hypot(q[4],q[5],q[6]):1),Z=(b.max.z-b.min.z)*(q?Math.hypot(q[8],q[9],q[10]):1),h=Math.max(X,Y,Z),l=Math.min(X,Y,Z),e=Math.sqrt(h*Math.max(X+Y+Z-h-l,h*0.02));for(let i=0;i<P.count;i+=3)B.e.push(e);}const f=typeof col==='function';if(!f)_c.set(col);
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);if(m)_v.applyMatrix4(m);B.p.push(_v.x,_v.y,_v.z);const x=_v.x,y=_v.y,z=_v.z;if(f)_c.set(col(x,y,z,P.getX(i),P.getY(i),P.getZ(i)));B.c.push(_c.r,_c.g,_c.b);if(led)B.l.push(typeof led[0]==='function'?led[0](x,y,z,P.getX(i),P.getY(i),P.getZ(i)):led[0],led[1],led[2]??1);_v.fromBufferAttribute(N,i);if(m)_v.applyMatrix3(_n).normalize();B.n.push(_v.x,_v.y,_v.z);}return this;}
  box(x,y,z,sx,sy,sz,col,ry=0,rx=0,rz=0,led){return this.geo(BOX_(),at(x,y,z,ry,rx,rz,sx,sy,sz),col,led);}
  cyl(x,y,z,r,h,col,n=10,top=1,led){return this.geo(CYL_(n,top),at(x,y+h/2,z,0,0,0,r,h,r),col,led);}
  ball(x,y,z,r,col,led,sy=1){return this.geo(SPH_(),at(x,y,z,0,0,0,r,r*sy,r),col,led);}
  /* a round bar from a to b */
  rod(a,b,r,col,n=6,led){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-3;const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/L,dy/L,dz/L));return this.geo(CYL_(n,1),new THREE.Matrix4().compose(new THREE.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),q,new THREE.Vector3(r,L,r)),col,led);}
  tri(a,b,c,col,led,s){const B=led?this.led:this.lit;const V=[a,b,c].map(q=>{const v=new THREE.Vector3(...q);return this.M?v.applyMatrix4(this.M):v;});const n=new THREE.Vector3().subVectors(V[1],V[0]).cross(_v.subVectors(V[2],V[0])).normalize();_c.set(col);V.forEach((v,i)=>{B.p.push(v.x,v.y,v.z);B.n.push(n.x,n.y,n.z);B.c.push(_c.r,_c.g,_c.b);if(led)B.l.push(s?s[i]:led[0],led[1],led[2]??1);});B.e.push(3*Math.max(V[0].distanceTo(V[1]),V[1].distanceTo(V[2]),V[2].distanceTo(V[0])));return this;}
  quad(a,b,c,d,col,led,s){this.tri(a,b,c,col,led,s&&[s[0],s[1],s[2]]);return this.tri(a,c,d,col,led,s&&[s[0],s[2],s[3]]);}
  /* a skin over rings of points (each ring closed or not) */
  loft(R,col,closed=true,led){const f=typeof col==='function';for(let i=0;i+1<R.length;i++){const A=R[i],B=R[i+1],n=A.length;for(let j=0;j<(closed?n:n-1);j++){const k=(j+1)%n;this.quad(A[j],A[k],B[k],B[j],f?col(i,j):col,led);}}return this;}
  words(id,m){const r=SHEET_.at[id];if(!r)return this;const B=this.sg,[u0,v0,u1,v1]=r;const V=[[-.5,-.5,u0,v0],[.5,-.5,u1,v0],[.5,.5,u1,v1],[-.5,-.5,u0,v0],[.5,.5,u1,v1],[-.5,.5,u0,v1]];if(this.M)m=new THREE.Matrix4().multiplyMatrices(this.M,m);for(const [x,y,u,v] of V){_v.set(x,y,0).applyMatrix4(m);B.p.push(_v.x,_v.y,_v.z);B.n.push(0,0,1);B.c.push(1,1,1);B.u.push(u,v);}return this;}
  /* the meshes: {lit, led, sign}; o.inst: how many of them (InstancedMesh) */
  build(name,o={}){const out={},mk=(B,mat,nm)=>{if(!B.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(B.c,3));if(B.l)g.setAttribute('aL',new THREE.Float32BufferAttribute(B.l,3));if(B.u.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(B.u,2));g.computeBoundingSphere();
      const m=o.inst?new THREE.InstancedMesh(g,mat,o.inst):new THREE.Mesh(g,mat);m.name=name+nm;m.userData.noTiny=true;m.userData.fair=true;if(o.inst)m.frustumCulled=false;m.raycast=()=>{};if(!o.inst&&o.still!==false){m.matrixAutoUpdate=false;}if(!o.inst&&B.e.length&&g.boundingSphere.radius>12)cellCut(m,20,B.e,B.l?3:1);return m;};
    out.lit=mk(this.lit,litMat(),'');out.led=mk(this.led,ledMat(),'Led');out.sign=mk(this.sg,signMat(),'Sign');out.all=[out.lit,out.led,out.sign].filter(Boolean);this.lit=this.led=this.sg=null;return out;}
}
/* ---------------------------------------------------------------- the words: one drawn sheet, 2048 x 4096, filled row by row. style: neon (bright on dark), paint (dark on cream), arrow */
const SHEET_={c:null,rows:[],y:0,at:{},t:null};let SGM=null;
export function signMat(){if(SGM)return SGM;SHEET_.c||begin();SHEET_.t=new THREE.CanvasTexture(SHEET_.c);SHEET_.t.colorSpace=THREE.SRGBColorSpace;SHEET_.t.anisotropy=8;SGM=new THREE.MeshBasicMaterial({map:SHEET_.t,vertexColors:true,side:THREE.DoubleSide});SGM.name='fairSign';SGM.onBeforeCompile=s=>{s.uniforms.uN=FU.uN;s.fragmentShader='uniform float uN;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=0.45+0.42*uN;');};SGM.customProgramCacheKey=()=>'fairSign1';return SGM;}
function begin(){const c=SHEET_.c=document.createElement('canvas');c.width=2048;c.height=4096;const g=c.getContext('2d');g.fillStyle='#14121c';g.fillRect(0,0,2048,4096);}
export function sign(id,w,h,o){if(!SHEET_.c)begin();if(SHEET_.at[id])return id;/* rows of the sheet: the row whose height wastes least, else a new one */let row=null;for(const r of SHEET_.rows)if(r.h>=h&&r.x+w<=2048&&(!row||r.h<row.h))row=r;if((!row||row.h>h*1.6)&&SHEET_.y+h<=4096){row={x:0,y:SHEET_.y,h};SHEET_.rows.push(row);SHEET_.y+=h+4;}if(!row){console.warn('[fair] the sign sheet is full at',id);return id;}const x=row.x,y=row.y;row.x+=w+4;const g=SHEET_.c.getContext('2d');g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
  const bg=o.bg||'#1b1430';g.fillStyle=bg;g.fillRect(0,0,w,h);if(o.stripes){g.fillStyle=o.stripes;for(let i=0;i<w;i+=h*0.6){g.beginPath();g.moveTo(i,0);g.lineTo(i+h*0.3,0);g.lineTo(i+h*0.3-h*0.5,h);g.lineTo(i-h*0.5,h);g.fill();}g.fillStyle=bg;g.fillRect(h*0.16,h*0.16,w-h*0.32,h*0.68);}
  if(o.edge){g.strokeStyle=o.edge;g.lineWidth=Math.max(3,h*0.05);g.strokeRect(g.lineWidth,g.lineWidth,w-2*g.lineWidth,h-2*g.lineWidth);}if(o.draw)o.draw(g,w,h);
  for(const [t,f,col,cx,cy,sz,mw] of o.t||[]){let px=sz*h;g.textAlign='center';g.textBaseline='middle';do{g.font=f.replace('%',px.toFixed(1));px*=0.96;}while(g.measureText(t).width>w*(mw||0.9)&&px>6);if(o.glow){g.shadowColor=col;g.shadowBlur=h*0.14;}g.fillStyle=col;g.fillText(t,cx*w,cy*h);if(o.glow)g.fillText(t,cx*w,cy*h);g.shadowBlur=0;}
  g.restore();SHEET_.at[id]=[(x+1)/2048,1-(y+h-1)/4096,(x+w-1)/2048,1-(y+1)/4096];if(SHEET_.t)SHEET_.t.needsUpdate=true;return id;}
export const F_={jo:'700 %px "Josefin Sans",Futura,sans-serif',fell:'%px "IM Fell English",Georgia,serif',brush:'%px "Caveat Brush",cursive',fred:'700 %px Fredoka,Nunito,sans-serif'};
