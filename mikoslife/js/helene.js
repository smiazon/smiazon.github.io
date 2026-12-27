// ============================================================================
//  Rue Sainte-Hélène, the street that looks like a film (2026-12-27, the brief's Step 6). IMAGINED, all of it, on the Alive layer (S.noAlive hides and stops it).
//    THE LANTERNS   gas on iron arms along the stone fronts: the flames move, and everybody drags a long shadow away from the nearest one
//    THE LIGHTER    at dusk he walks up one side and down the other and lights them one by one with his pole
//    THE LATE ONE   the secret: one lantern never lights when it is asked. He tries, he says sorry to it, he walks on, and then it lights
//    THE FILM       by day a very small crew shoots the same four steps again and again, and the slate keeps count. "Coupez !"
//    THE FIVE       a dog walker with five dogs and five opinions
//    THE FOG        low along the paving when it is cold, and before the sun is up
//  Draws near: the fixed things 1, the moving ones 1, paper 1, flames 1, the fog 1 when there is any. (The dogs and people are the town's own herds.)
// ============================================================================
import {THREE,S,scene,camera,uTime} from './core.js';
import {OFS} from './world.js';
import {CLK,TOD} from './daytime.js';
import {shadowAt,sayP,talk} from './actors.js';
import {Body,seeded,LEASH} from './people.js';
import * as K from './streetkit.js';
const PI=Math.PI,TAU=PI*2,{snd}=K,sn=Math.sin,cs=Math.cos,hyp=Math.hypot;
let L=null,A=null,err=0;
const IRON=0x1c2024,BRASS=0xb8923c,WOOD=0x8a5a32,DK=0x26282c;
const _v=new THREE.Vector3(),_w=new THREE.Vector3(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(1,1,1),_e=new THREE.Euler(),UP=new THREE.Vector3(0,1,0);
const unseen=(x,z)=>{const dx=x-camera.position.x,dz=z-camera.position.z;if(dx*dx+dz*dz>2025)return true;camera.getWorldDirection(_v);return dx*_v.x+dz*_v.z<-1;};
const frame=(s,v,f)=>{const [x,z]=L.at(s,v);return {s,v,x,z,y:K.ground(x,z),yaw:L.yaw(s,f)};};
const W=(f,x,z,o)=>{const c=cs(f.yaw),n=sn(f.yaw);o[0]=f.x+c*x+n*z;o[1]=f.z-n*x+c*z;return o;};
const wear=(top,leg,shoe,hem)=>fl=>{fl.pal[1]=top;fl.pal[2]=hem??top;fl.pal[3]=fl.pal[4]=top;fl.pal[6]=fl.pal[7]=leg;fl.pal[8]=shoe;fl.pat=0;};
const cold=()=>K.winter()||S.weather==='snow';

// ---------------------------------------------------------------- the lanterns
/* where they hang, [s, the stone's own distance from the middle, left of it negative], in the order he lights them: up the right side, back down the left.
   All on bare piers of stone, above the town's door lanterns. LATE: the shy one */
const SPOTS=[[9,6.06],[22,6.11],[33.1,5.61],[46.2,5.78],[74.6,5.75],[86.3,5.9],[85.5,-5.27],[72,-5.4],[58.3,-5.63],[43,-5.8]],LATE=7,HL=3.52,ARM=0.62,ROAD=3.3,STOP=4.8;
function lanterns(B){A.la=[];const o=[0,0];for(const [s,v] of SPOTS){const sd=v>0?1:-1,f=frame(s,v,sd>0?'-v':'+v');W(f,0,0.7,o);f.y=K.ground(o[0],o[1]);f.sd=sd;W(f,0,ARM,o);f.lx=o[0];f.lz=o[1];f.i=A.la.length;lantern(B,f);f.lit=false;f.k=0;f.l=K.lamp(o[0],f.y+HL-0.25,o[1],0xffb860,3.4,8.5);f.l.i=0;A.la.push(f);}}
/* an iron arm with a scroll under it, four panes, a hat with a chimney, the burner */
function lantern(B,f){B.on(f.x,f.y+HL,f.z,f.yaw);B.box(0,0.2,0.02,0.13,0.62,0.05,IRON,0,0,0,0.008);for(const y of [-0.03,0.43])B.sph(0,y,0.05,0.016,BRASS,6,5);B.rod([0,0.42,0.03],[0,0.42,ARM+0.05],0.017,IRON,7);B.sph(0,0.42,ARM+0.06,0.026,BRASS,8,6);
  const sc=[];for(let i=0;i<=26;i++){const u=i/26,a=-PI/2+u*TAU*1.15,r=0.19*(1-u*0.72);sc.push([0,0.2+sn(a)*r,0.27+cs(a)*r]);}B.tube([[0,0.0,0.045],[0,0.0,0.2],...sc],0.011,IRON,5,60);B.rod([0,0.42,ARM],[0,0.3,ARM],0.011,IRON,6);
  B.on(f.lx,f.y+HL,f.lz,f.yaw);B.add(new THREE.CylinderGeometry(0.052,0.2,0.13,4,1),IRON,K.mx(0,0.215,0,0,PI/4));B.add(new THREE.CylinderGeometry(0.036,0.036,0.07,8),IRON,K.mx(0,0.305,0));B.add(new THREE.CylinderGeometry(0.212,0.212,0.022,4,1),IRON,K.mx(0,0.145,0,0,PI/4));B.add(new THREE.CylinderGeometry(0.115,0.09,0.035,4,1),IRON,K.mx(0,-0.262,0,0,PI/4));B.sph(0,-0.3,0,0.024,BRASS,8,6);
  for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]])B.rod([a*0.066,-0.25,b*0.066],[a*0.143,0.14,b*0.143],0.0075,IRON,5);for(const y of [0,1])for(const [a,b,c,d] of [[-1,1,1,1],[-1,-1,1,-1],[1,-1,1,1],[-1,-1,-1,1]]){const q=y?0.105:0.07,h=y?-0.05:-0.235;B.rod([a*q,h,b*q],[c*q,h,d*q],0.005,IRON,4);}
  B.rod([0,-0.25,0],[0,-0.17,0],0.009,BRASS,6);B.add(new THREE.CylinderGeometry(0.02,0.012,0.02,8),BRASS,K.mx(0,-0.165,0));/* the little tap with its two rings */B.rod([-0.09,-0.285,0],[0.09,-0.285,0],0.005,BRASS,5);for(const e of [-1,1])B.ring(e*0.1,-0.3,0,0.014,0.003,BRASS,0,0,10,4);}
/* lit from the first minute he comes until the sun is up; each keeps its own place in the round */
const DUSK=0.12;/* (his round starts when the town's own lamps wake: TOD.lampK) */
const isDark=()=>TOD.lampK>DUSK;
const light=(f,v)=>{if(f.lit===v)return;f.lit=v;if(v){snd('fwboom',f.lx,f.lz,{vol:0.05,range:16,rate:2.3,dur:0.3});snd('hiss',f.lx,f.lz,{vol:0.05,range:14,dur:0.8});}};
function flames(dt){let bd=1e9,b=null;const cx=camera.position.x,cz=camera.position.z;for(const f of A.la){f.k+=((f.lit?1:0)-f.k)*Math.min(1,dt*(f.lit?2.2:0.9));if(f.k<0.004&&!f.lit)f.k=0;/* the flame breathes, and now and then the wind leans on it */const t=A.t*1.0+f.i*7.3,fl=0.88+0.07*sn(t*9.1)+0.05*sn(t*23.7+1)-0.22*Math.max(0,sn(t*0.61)*sn(t*1.37)-0.72)*3;f.l.i=f.k*fl*f.l.i0;f.fl=fl;const d=hyp(f.lx-cx,f.lz-cz);if(d<bd&&f.lit){bd=d;b=f;}}
  let on=0;for(const f of A.la){on=Math.max(on,f.k);}A.fx.lv[1]=on;A.hs-=dt;if(b&&A.hs<0&&bd<13){A.hs=1.6+Math.random()*2.4;snd('hiss',b.lx,b.lz,{vol:0.016,range:13,rate:0.8,dur:1.7});}
  const w=A.fx.m.geometry.attributes.iB;let ch=false;for(const f of A.la){const v=f.k<0.02?0:1;if(f.sh!==v){f.sh=v;ch=true;for(const [i,z] of f.fi)w.array[i*4+1]=z*v;}}if(ch)w.needsUpdate=true;}
/* the long shadows: from the nearest lit lantern, longer the further one stands from it */
function longShadow(x,y,z,w,h){const g=K.U.uGl.value;if(g<0.35)return;let b=81,f=null;for(const q of A.la){if(q.k<0.5)continue;const d=(q.lx-x)**2+(q.lz-z)**2;if(d<b){b=d;f=q;}}if(!f)return;const d=Math.sqrt(b);if(d<0.35)return;const l=Math.min(4.2,h*d/(HL-h)*1.5)*(0.97+0.05*(f.fl-0.9)*8),dx=(x-f.lx)/d,dz=(z-f.lz)/d;shadowAt(x+dx*l*0.36,y,z+dz*l*0.36,w,l*0.95,Math.atan2(dx,dz));}

// ---------------------------------------------------------------- the paper
const SLATE=[0,0,256,208],CHAIR=[256,0,256,96],CASE=[256,96,192,96],MARK=[448,96,64,64];
const SERIF='Georgia,"Times New Roman",serif',SANS='"Helvetica Neue",Arial,sans-serif';
const text=(g,s,x,y,f,c,al='center')=>{g.font=f;g.fillStyle=c;g.textAlign=al;g.textBaseline='alphabetic';g.fillText(s,x,y);};
function slate(){A.at.later(SLATE,(g,w,h)=>{g.fillStyle='#1c1e22';g.fillRect(0,0,w,h);for(let i=-1;i<8;i++){g.beginPath();g.moveTo(i*40,0);g.lineTo(i*40+20,0);g.lineTo(i*40+38,34);g.lineTo(i*40+18,34);g.closePath();g.fillStyle='#f4f0e4';g.fill();}g.strokeStyle='#f4f0e4';g.lineWidth=2;for(const y of [38,92,146]){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}g.beginPath();g.moveTo(w/2,92);g.lineTo(w/2,146);g.stroke();text(g,'Quatre pas',w/2,76,'italic bold 34px '+SERIF,'#f4f0e4');text(g,'scène 1',64,128,'26px '+SANS,'#f4f0e4');text(g,'prise '+A.take,192,128,'bold 26px '+SANS,'#f0c040');text(g,'jour '+(CLK.day+1),w/2,186,'26px '+SANS,'#f4f0e4');});}
function sheets(){A.at.later(CHAIR,(g,w,h)=>{g.fillStyle='#22262c';g.fillRect(0,0,w,h);text(g,'silence',w/2,64,'italic bold 50px '+SERIF,'#f4f0e4');});A.at.later(CASE,(g,w,h)=>{g.fillStyle='#f0c040';g.fillRect(0,0,w,h);text(g,'pellicule',w/2,44,'bold 30px '+SANS,'#1c1e22');text(g,'ne pas ouvrir',w/2,76,'22px '+SANS,'#1c1e22');});
  A.at.later(MARK,(g)=>{g.clearRect(0,0,64,64);g.fillStyle='#e84a3a';g.save();g.translate(32,32);for(const a of [PI/4,-PI/4]){g.save();g.rotate(a);g.fillRect(-29,-6,58,12);g.restore();}g.restore();});slate();}

// ---------------------------------------------------------------- the film
/* +z looks across the pavement at the fronts, +x runs down the street. The camera, a lamp on a stand, the chair, two cases, all by the kerb */
function film(B,f){A.f=f;const o=[0,0],SO=A.SO;/* the camera on its legs, looking along the pavement at the mark */const C=A.cam=[-0.35,0.12];W(f,C[0],C[1],o);A.camYaw=f.yaw+0.98;B.on(o[0],f.y,o[1],A.camYaw);const a0=[0,1.2,0];for(let i=0;i<3;i++){const a=i/3*TAU+PI,p=[sn(a)*0.42,0.0,cs(a)*0.42];B.leg(p,[sn(a)*0.04,1.18,cs(a)*0.04],0.034,WOOD);B.sph(p[0],0.012,p[2],0.022,BRASS,6,4);}B.lathe([[0,0],[0.075,0],[0.075,0.03],[0.045,0.06],[0,0.06]],DK,14,K.mx(a0[0],1.17,a0[2]));
  B.box(0,1.36,-0.03,0.17,0.26,0.32,0x2c3138,0,0,0,0.015);for(const [z,r] of [[0.06,0.115],[-0.17,0.115]]){B.add(new THREE.CylinderGeometry(r,r,0.075,20),0x2c3138,K.mx(0,1.585,z,0,0,PI/2));B.add(new THREE.CylinderGeometry(0.03,0.03,0.082,10),BRASS,K.mx(0,1.585,z,0,0,PI/2));}B.add(new THREE.CylinderGeometry(0.045,0.04,0.13,16),DK,K.mx(0,1.38,0.19,PI/2));B.add(new THREE.CylinderGeometry(0.035,0.035,0.006,14),0x5a86a8,K.mx(0,1.38,0.257,PI/2));for(const [x,y,w2,h,rx] of [[0,1.47,0.17,0.1,-0.5],[0,1.29,0.17,0.08,0.5]])B.box(x,y,0.29,w2,h,0.005,DK,rx);B.box(0.1,1.43,-0.12,0.035,0.045,0.2,DK);B.rod([-0.09,1.33,-0.05],[-0.15,1.33,-0.05],0.008,BRASS,6);B.rod([-0.15,1.33,-0.05],[-0.15,1.26,-0.02],0.006,BRASS,6);SO.add(o[0],o[1],0.3,0.3,A.camYaw,1.6);
  /* the lamp: a stand, a drum with four doors, its glass alight while they shoot */W(f,1.75,0.02,o);const ly=f.yaw-0.72;B.on(o[0],f.y,o[1],ly);for(let i=0;i<3;i++){const a=i/3*TAU;B.rod([sn(a)*0.36,0.01,cs(a)*0.36],[0,0.42,0],0.014,DK,6);}B.rod([0,0.3,0],[0,2.0,0],0.018,0x8a8e94,8);B.add(new THREE.CylinderGeometry(0.17,0.17,0.24,18),0xb0402e,K.mx(0,2.13,0,PI/2));B.ring(0,2.13,0.12,0.17,0.013,DK,0,0,20,5);for(const [x,y,w2,h,rx,ry] of [[0,0.235,0.26,0.13,-0.6,0],[0,-0.235,0.26,0.13,0.6,0],[0.235,0,0.13,0.26,0,0.6],[-0.235,0,0.13,0.26,0,-0.6]])B.box(x,2.13+y,0.17,w2,h,0.006,DK,rx,ry);A.lp=[W(f,1.75,0.02,[0,0]),f.y+2.13,ly];B.e=1.4;B.add(new THREE.CylinderGeometry(0.15,0.15,0.01,18),0xfff0cc,K.mx(0,2.13,0.122,PI/2));B.e=0;SO.add(o[0],o[1],0.2,0.2,ly,2.2);
  /* the chair: two crossed legs each way, a seat and a back of canvas */W(f,-1.62,0.05,o);const cy=f.yaw+0.55;B.on(o[0],f.y,o[1],cy);for(const z of [-0.19,0.19]){B.leg([-0.25,0.02,z],[0.25,0.5,z],0.028,WOOD);B.leg([0.25,0.02,z],[-0.25,0.5,z],0.028,WOOD);}for(const x of [-0.27,0.27]){B.box(x,0.012,0,0.03,0.024,0.46,WOOD);B.box(x,0.5,0,0.032,0.03,0.46,WOOD);B.box(x,0.72,-0.2,0.03,0.46,0.03,WOOD);B.box(x,0.6,0.19,0.028,0.2,0.028,WOOD);B.box(x,0.715,-0.01,0.05,0.022,0.44,WOOD);}B.box(0,0.49,0,0.52,0.012,0.38,0x22262c);B.box(0,0.86,-0.205,0.54,0.17,0.012,0x22262c);A.ch=[W(f,-1.62,0.05,[0,0]),f.y,cy];SO.add(o[0],o[1],0.28,0.24,cy,0.9);
  /* two cases, a coil of cable that runs to the lamp */W(f,0.72,-0.12,o);B.on(o[0],f.y,o[1],f.yaw+0.08);B.box(0,0.15,0,0.56,0.3,0.3,0x8a8e94,0,0,0,0.012);for(const x of [-0.26,0.26])for(const z of [-0.13,0.13])B.box(x,0.15,z,0.05,0.31,0.05,0x5a5e64);B.box(0.02,0.39,0,0.42,0.17,0.26,0x2f5a5a,0,0.12,0,0.012);B.box(0.02,0.49,0,0.14,0.02,0.03,DK,0,0.12);A.cs=[W(f,0.72,0.043,[0,0]),f.y+0.24,f.yaw+0.08];SO.add(o[0],o[1],0.3,0.17,f.yaw,0.48);
  for(const [x,z] of [[-2.45,0.5],[-2.45,-0.85],[2.5,-0.85],[2.5,0.45]]){W(f,x,z,o);B.on(o[0],f.y,o[1],f.yaw);B.box(0,0.012,0,0.26,0.024,0.26,0xc84a1c);B.lathe([[0.1,0.02],[0.028,0.44],[0,0.45]],0xe8602a,14);B.lathe([[0.0705,0.2],[0.052,0.31]],0xf4f0e8,14,K.mx(0,0,0));}
  B.on(f.x,f.y,f.z,f.yaw);const cb=[[1.72,0.014,0.0],[1.5,0.014,-0.2],[1.25,0.014,-0.1],[1.05,0.014,-0.22],[0.98,0.05,-0.12]];B.tube(cb,0.009,0x16181a,5,24);for(let i=0;i<4;i++)B.ring(1.28,0.012+i*0.012,-0.12,0.12-i*0.006,0.008,0x16181a,PI/2,0,18,4);}

// ---------------------------------------------------------------- the fog
/* sheets of it across the street, one behind the other, knee high to a person, thin where one stands: fading at the walls, at its own top and close to the eye */
function fog(){const P=[],Q=[];for(let i=0;i<21;i++){const s=4+i*4.4,k=(i*0.618)%1,h=1.7+k*1.0;for(let j=0;j<4;j++){const v0=-5.3+j*2.65,v1=v0+2.65,[ax,az]=L.at(s+Math.sin(j*2.1+i)*0.5,v0),[bx,bz]=L.at(s+Math.sin((j+1)*2.1+i)*0.5,v1),ay=OFS(ax,az)-0.02,by=OFS(bx,bz)-0.02,q=[[ax,ay,az,j/4,0],[bx,by,bz,(j+1)/4,0],[bx,by+h,bz,(j+1)/4,1],[ax,ay+h,az,j/4,1]];for(const e of [0,1,2,0,2,3]){P.push(q[e][0],q[e][1],q[e][2]);Q.push(q[e][3],q[e][4],k);}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('q',new THREE.Float32BufferAttribute(Q,3));g.computeBoundingSphere();const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{uT:uTime,uA:{value:0},uGl:K.U.uGl,uDay:K.U.uDay},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec3 q;varying vec3 vP,vQ;void main(){vP=position;vQ=q;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 vP,vQ;uniform float uT,uA,uGl,uDay;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=vec2(vP.x+vP.z*0.8,vP.y*1.6)*0.55+vec2(uT*0.09+vQ.z*31.0,vQ.z*17.0);float n=ns(p)*0.65+ns(p*2.3+uT*0.05)*0.35,d=length(cameraPosition-vP),y=vQ.y+0.35*(0.5-n);float a=uA*smoothstep(0.0,0.14,vQ.x)*smoothstep(1.0,0.86,vQ.x)*(1.0-smoothstep(0.1,0.95,y))*smoothstep(0.0,0.3,vQ.y)*(0.3+1.1*n)*smoothstep(2.5,13.0,d)*(1.0-smoothstep(50.0,72.0,d));if(a<0.003)discard;
      vec3 c=mix(vec3(0.035,0.04,0.06),vec3(0.55,0.58,0.62),uDay)+uGl*vec3(0.075,0.055,0.03);gl_FragColor=vec4(c,min(a,0.6));}`}));
  m.name='helene-fog';m.matrixAutoUpdate=false;m.renderOrder=6;m.visible=false;m.userData.noSun=true;m.userData.noFig=true;return m;}

// ---------------------------------------------------------------- building
const POLE=0,CLAP=1,TAP=2;
function build(){const at=new K.Atlas(512,256),P=new K.Papers(at,5,'helene-paper'),B=new K.Bld(),M=new K.Bld();A={at,P,SO:K.solids(),t:0,hs:2,miss:[],T:{},on:null,take:46+((CLK.day*17)%40),dg:[]};
  lanterns(B);
  /* the crew's place: in the parking lane, behind four cones, the pavement left free for her walk and everybody's */const f=frame(83.5,3.35,'+v');film(B,f);
  /* the pole: 2.2 m of ash, a brass sleeve, a wick and a hook. The slate in somebody's hands */M.bone=POLE;M.on(0,0,0,0);M.rod([0,-0.5,0],[0,1.6,0],0.016,0xa87c48,8,0.012);M.rod([0,1.55,0],[0,1.76,0],0.018,BRASS,8);M.rod([0,1.66,0],[0.05,1.72,0],0.006,BRASS,5);M.rod([0.05,1.72,0],[0.05,1.78,0],0.006,BRASS,5);M.e=2.5;M.sph(0,1.79,0,0.02,0xffb040,7,5);M.e=0;
  M.bone=CLAP;M.box(0,-0.02,0,0.3,0.03,0.02,0xe8e4d8);M.box(0,-0.14,-0.006,0.3,0.23,0.012,0x1c1e22);M.bone=TAP;for(let i=0;i<6;i++)M.box(0.025+i*0.05,0.016,0,0.05,0.032,0.02,i%2?0xf4f0e4:0x1c1e22,0,0,0,0.001);
  A.fix=K.propMesh(B,{name:'helene-things'});A.mov=K.propMesh(M,{bones:3,name:'helene-moving'});A.uB=A.mov.material.userData.uB.value;for(const m of A.uB)m.makeScale(0,0,0);
  /* flames, their glow, a lick of heat; then the fog, low, along both sides; and the film lamp's beam */const G=[];for(const q of A.la){q.fi=[];const add=(o,z)=>{q.fi.push([G.length,z]);G.push({...o,size:z});};add({x:q.lx,y:q.y+HL-0.16,z:q.lz,k:0,g:1,seed:q.i*0.137%1},0.17);add({x:q.lx,y:q.y+HL-0.08,z:q.lz,k:6,g:1,seed:q.i*0.31%1},1.15);add({x:q.lx,y:q.y+HL-0.09,z:q.lz,k:6,g:1,seed:q.i*0.53%1},0.42);}
  G.push({x:A.lp[0][0]+sn(A.lp[2])*0.15,y:A.lp[1],z:A.lp[0][1]+cs(A.lp[2])*0.15,k:6,size:0.95,g:2,seed:0.2});A.lampL=K.lamp(A.lp[0][0]+sn(A.lp[2])*1.4,A.lp[1]-0.5,A.lp[0][1]+cs(A.lp[2])*1.4,0xfff0d0,2.6,5);A.lampL.i=0;
  A.fx=new K.Fx(G,'helene-flames');A.fx.lv[0]=0;A.fx.m.frustumCulled=false;
  A.grp=new THREE.Group();A.grp.name='helene';A.fog=fog();A.grp.add(A.fix,A.mov,P.m,A.fx.m,A.fog);A.grp.matrixAutoUpdate=false;scene.add(A.grp);K.camIgnoreAll([A.mov,P.m,A.fx.m,A.fog]);
  /* paper: the back of the chair, the case, the mark on the ground; the slate follows its board */const c=A.ch;P.set(0,CHAIR,0.5,0.165,0,1,0,0.05);{const n=sn(c[2]),k=cs(c[2]);P.at(0,c[0][0]-n*0.214,c[1]+0.942,c[0][1]-k*0.214,c[2]+PI);}P.set(1,CASE,0.26,0.13,0,1,0,0);P.at(1,A.cs[0][0],A.cs[1],A.cs[0][1],A.cs[2]);const mk=L.at(f.s+2.1,5.05);A.mk=mk;P.set(2,MARK,0.26,0.26,0,2,0,0.05);P.at(2,mk[0],K.ground(mk[0],mk[1])+0.012,mk[1],f.yaw,-PI/2);P.set(3,SLATE,0.3,0.24,0,1,0,0.05);P.at(3,0,-50,0,0);
  sheets();people();tales();}

// ---------------------------------------------------------------- the people
const mk=(kit,seed,hat,clips,dress,s)=>new K.Actor(L,{kit,seed,hat:hat||'n',clips,dress,s});
function people(){A.li=mk('worker',8401,'top',['point','look','shrug','nod','greet','photo','browse','hips','pat'],wear(0x8a6238,0x4e5260,0x3a2a20,0x6e4c2a));A.di=mk('casual',8411,'beret',['callOut','sit','sitLook','sitNod','hips','nod','talk','point','clap'],wear(0x2a2c34,0x5a4a3a,0x241c18));A.op=mk('man',8412,'cap',['film','idle2','look','nod'],wear(0x6a7a5a,0x33363c,0x1c1a18));A.sl=mk('hoodie',8413,'n',['idle2','greet','idlePhone','look','browse'],wear(0xc8583a,0x2f3a4a,0xf0ece0));A.ac=mk('dress',8414,'n',['look','laugh','shrug','idle2','hips','nod','phone'],null);
  A.wa=mk('woman',8421,'tuque',['walkLeash','look','laugh','shrug','idle2'],wear(0xe0a832,0x3a4a6a,0xf0ece0));
  /* five dogs, five sizes, five colours, five places ahead of her */A.dg=[[0.55,0xc0743a,0xf0e6d8,-1.05,1.25],[0.95,0x2a2420,0xc89058,-0.62,2.0],[0.4,0xe8dcc4,0xffffff,-0.05,1.15],[1.15,0x8a5a34,0xe0d2b8,0.5,2.35],[0.7,0x9aa0a4,0xf0ece4,1.05,1.45]].map(([s,a,b,ox,oz],i)=>({b:new Body(seeded(8431+i),{kit:'shiba',scarf:false,s,look:{a:[0,0,a],b:[b,0,0]}}),ox,oz,x:0,z:0,yaw:0,on:false,sn:0,st:3+i*2.7,s}));}
/* the bubble over somebody's head, when nobody else is talking and Miko is near enough to hear */
const tell=(a,txt,r=13)=>{const d=hyp(a.x-K.dog.pos.x,a.z-K.dog.pos.z);if(d>r||talk.length)return false;const y=K.ground(a.x,a.z);return sayP({pos:new THREE.Vector3(a.x,a.seat?y-0.45:y,a.z),h:1,lookT:0,over:true},txt);};
const SORRY=['Pardon. Je t’ai brusquée.','Excuse-moi. Prends ton temps.','Pardon, ma belle. Il est tôt.','Je m’excuse. Je repasse demain.'],COUPEZ=['Coupez !','Coupez ! Encore une.','Coupez ! C’était presque ça.','Coupez ! Trois pas et demi.','Coupez ! On la refait.'];
function tales(){const T=A.T;
  /* ---- the round at dusk. If nobody watched it start, he is as far along as the hour says */
  T.li=new K.Tale(function*(){const a=A.li,N=A.la.length;if(!isDark()){/* the sun is up: they go out one after another */if(a.on&&unseen(a.x,a.z))a.on=false;for(let i=0;i<N;i++)if(A.la[i].lit){light(A.la[i],false);yield 0.7;}A.done=false;yield 2;return;}
    if(A.done){for(const f of A.la)if(!f.lit){f.lit=true;f.k=1;}yield 3;return;}
    /* how far along the dusk is: TOD.lampK runs up while he walks */if(!A.begun){A.begun=true;const late=TOD.lampK>0.97&&!A.seenDay;if(late||S.weather==='storm'){for(const f of A.la){f.lit=true;f.k=1;}A.done=true;A.begun=false;return;}}
    const f0=A.la[0];a.put(1.5,f0.sd*ROAD,'+s');a.pole=1;for(let i=0;i<N;i++){/* by the kerb from one to the next, and up to the wall */const f=A.la[i],prev=i?A.la[i-1]:null,P=[];if(prev)P.push([prev.s,prev.sd*ROAD]);P.push([f.s,f.sd*ROAD],[f.s,f.sd*STOP]);a.go(P,{sp:1.45,wk:'walkHandR',f:f.sd>0?'+v':'-v'});yield a;yield 0.35;
      if(!isDark()){a.pole=0;break;}/* up goes the pole */a.act('point');a.aim=f;yield 1.1;snd('match',f.lx,f.lz,{made:1,vol:0.09,range:13});yield 0.35;
      if(i!==LATE){light(f,true);yield 0.8;a.aim=null;a.act('look');yield 0.7;continue;}
      /* the shy one: twice for nothing */snd('hiss',f.lx,f.lz,{vol:0.05,range:12,rate:1.3,dur:0.35});yield 1.2;snd('match',f.lx,f.lz,{made:1,vol:0.09,range:13});yield 0.4;snd('hiss',f.lx,f.lz,{vol:0.05,range:12,rate:1.3,dur:0.3});yield 1.0;a.aim=null;a.act('look');yield 1.6;a.act('greet');tell(a,SORRY[(CLK.day+(A.so=(A.so||0)+1))%4]);snd('murmur',a.x,a.z,{vol:0.07,range:10,rate:0.8,dur:1.3});yield 2.6;a.act('nod');yield 1.2;
      a.go([[f.s-0.6,f.sd*ROAD],[f.s-4.6,f.sd*ROAD]],{sp:1.0,wk:'walkHandR'});yield a;yield 0.5;light(f,true);yield 0.9;a.look(f.lx,f.lz);yield 1.1;a.act('nod');yield 1.6;}
    A.done=isDark();A.begun=false;a.aim=null;a.go([[43,-ROAD],[-3,-ROAD]],{sp:1.3,wk:'walkHandR'});yield()=>!a.busy||unseen(a.x,a.z)&&hyp(a.x-camera.position.x,a.z-camera.position.z)>20;a.on=false;a.pole=0;});
  /* ---- the four steps, again */
  const f=A.f,S0=f.s,go=[S0+5.5,5.05],end=[S0+2.1,5.05],SLP=[S0-1.0,4.15],SLF=[S0+0.95,4.2];
  const crew=()=>[A.di,A.op,A.sl,A.ac];T.fi=new K.Tale(function*(){const ok=K.inHours(CLK.h,9,17.5)&&S.weather!=='rain'&&S.weather!=='storm'&&S.weather!=='snow',{di,op,sl,ac}=A;if(!ok){if(di.on&&crew().every(a=>unseen(a.x,a.z)))crew().forEach(a=>a.on=false);A.roll=0;yield 3;return;}
    if(!di.on){const c=A.ch;di.sit(c[0][0],c[1]+0.5,c[0][1],c[2],'sitLook');const o=W(f,A.cam[0],A.cam[1],[0,0]);op.put(S0,5,A.camYaw);op.x=o[0]-sn(A.camYaw)*0.52;op.z=o[1]-cs(A.camYaw)*0.52;op.act('film');sl.put(...SLP,A.camYaw);sl.act('idle2');ac.put(go[0],go[1],'-s');ac.act('idle2');}
    yield 2.5+Math.random()*2;/* the slate */A.roll=1;A.fx.lv[2]=1;sl.go([SLF],{sp:0.9,f:A.camYaw+PI,end:'browse'});yield sl;sl.slate=1;yield 0.9;sl.snap=0.001;yield 0.45;snd('clack',sl.x,sl.z,{vol:0.2,range:22,rate:1.1});yield 0.7;sl.slate=0;sl.go([SLP],{sp:1.2,f:A.camYaw,end:'idle2'});yield 1.1;
    /* and she walks: one, two, three, four, stops on the mark, looks up */ac.go([end],{sp:0.92,f:A.camYaw+PI,end:'look'});for(let i=0;i<4;i++){snd('step',ac.x,ac.z,{vol:0.09,range:14,rate:1.2});yield 0.92;}yield ac;yield 1.5;
    di.stand();const c=A.ch;di.put(S0,5,c[2]);{const o=W({x:c[0][0],z:c[0][1],yaw:c[2]},0.1,0.5,[0,0]);di.x=o[0];di.z=o[1];}di.look(ac.x,ac.z);di.act('callOut');tell(di,COUPEZ[A.take%5],15);snd('murmur',di.x,di.z,{vol:0.16,range:20,rate:0.86,dur:0.55});A.take++;A.roll=0;yield 0.9;op.act('look');ac.act(A.take%3?'shrug':'laugh');sl.act('look');slate();yield 2.6;di.act('talk');yield 1.6;ac.act('nod');yield 1.2;
    ac.go([go],{sp:1.05,f:'-s',end:'idle2'});yield 1.6;di.sit(c[0][0],c[1]+0.5,c[0][1],c[2],'sitLook');op.act('film');sl.act('idle2');yield ac;yield 2+Math.random()*3;});
  /* ---- one walker, five dogs: up the right side, over, back down the left, along the edge of the road */
  T.wa=new K.Tale(function*(){const a=A.wa;if(!K.inHours(CLK.h,7,22)||S.weather==='storm'){if(a.on&&unseen(a.x,a.z)){a.on=false;}yield 4;return;}
    if(!a.on){const e=Math.random()<0.5,s=e?62:3;a.put(s,e?-2.9:2.9,e?'-s':'+s');if(!unseen(a.x,a.z)){a.on=false;yield 3;return;}for(const d of A.dg){d.x=a.x;d.z=a.z;d.yaw=a.yaw;}a.nx=!e;}
    const P=a.nx?[[24,2.9],[45,2.8],[64,2.6]]:[[61,-2.7],[40,-2.9],[21,-2.9],[4,-2.9]];for(const p of P){a.go([p],{sp:0.92,wk:'walkLeash',end:'idle2'});yield a;if(Math.random()<0.6){/* somebody has found a smell; everybody waits */A.wt=1;a.act(Math.random()<0.5?'look':'idle2');yield 2.6+Math.random()*2.5;if(Math.random()<0.35)a.act('laugh');yield 1.2;A.wt=0;}}a.nx=!a.nx;yield 1.5;});}
/* the dogs: each to its own place before her, on its lead, stopping at every wall */
function dogs(dt){const a=A.wa,n=sn(a.yaw),c=cs(a.yaw),cd=hyp(a.x-camera.position.x,a.z-camera.position.z),b=a.b,show=a.on&&cd<60&&b&&b.slot>=0;for(const d of A.dg){if(!show){if(d.b.slot>=0)d.b.hide();continue;}if(!d.b.ready)continue;d.st-=dt;if(d.st<0){d.sn=d.sn>0?0:1;d.st=d.sn?1.2+Math.random()*1.6:5+Math.random()*9;}
    const go=a.busy,wob=sn(A.t*0.9+d.ox*9)*0.16,tx=a.x+n*(d.oz*(go?1:0.8))+c*(d.ox+wob),tz=a.z+c*(d.oz*(go?1:0.8))-n*(d.ox+wob),dx=tx-d.x,dz=tz-d.z,l=hyp(dx,dz),sp=d.sn&&l<1.1?0:Math.min(2.4,l*2.2);let clip='idle',rate=1;
    if(l>0.06&&sp>0.12){const st=Math.min(l,sp*dt);d.x+=dx/l*st;d.z+=dz/l*st;let q=Math.atan2(dx,dz)-d.yaw;q=((q%TAU)+TAU*1.5)%TAU-PI;d.yaw+=q*Math.min(1,dt*5);clip=sp>2?'gallop':'walk';rate=clip==='walk'?sp/(0.62*d.s+0.25):0.6;}else if(d.sn||A.wt)clip='sniff';
    d.b.play(clip,dt,rate);const y=K.ground(d.x,d.z);d.b.show(d.x,y,d.z,d.yaw,cd);shadowAt(d.x,y,d.z,0.24*d.s+0.06,0.62*d.s,d.yaw);
    if(d.b.slot>=0&&cd<32&&a.hand(d.ox<0?0:1,_v)){d.b.hand(1,_w);_w.y+=0.04;for(let k=0;k<5;k++)LEASH.seg(_v,_w,k/5,(k+1)/5);}}}
/* the pole: over his shoulder as he goes, its tip at the burner when he reaches up */
function pole(dt){const a=A.li,m=A.uB[POLE];if(!a.on||!a.pole||!a.hand(0,_v)){m.makeScale(0,0,0).setPosition(0,-60,0);return;}a.up=(a.up||0)+((a.aim?1:0)-(a.up||0))*Math.min(1,dt*4.5);const n=sn(a.yaw),c=cs(a.yaw),f=a.aim||a.lf;if(a.aim)a.lf=a.aim;_w.set(-n*0.42+c*0.05,0.9,-c*0.42-n*0.05).normalize();if(f&&a.up>0.01){_h.set(f.lx-_v.x,f.y+HL-0.2-_v.y,f.lz-_v.z).normalize();_w.lerp(_h,a.up).normalize();/* slid up the hand until the wick is at the glass */const r=hyp(f.lx-_v.x,f.y+HL-0.2-_v.y,f.lz-_v.z);_v.addScaledVector(_w,(r-1.78)*a.up);}_q.setFromUnitVectors(UP,_w);m.compose(_v,_q,_s);}
const _h=new THREE.Vector3();
function clapper(dt){const a=A.sl,m=A.uB[CLAP],k=A.uB[TAP];if(!a.on||!a.hand(0,_v)){m.makeScale(0,0,0).setPosition(0,-60,0);k.copy(m);A.P.at(3,0,-50,0,0);return;}if(a.snap)a.snap+=dt;const o=a.snap?(a.snap<0.45?Math.max(0,0.45-a.snap)/0.45*0.55:0):a.slate?0.55:0;if(a.snap>0.9)a.snap=0;const up=a.slate?1:0,y=a.yaw;a.su=(a.su||0)+(up-(a.su||0))*Math.min(1,dt*7);const px=_v.x+sn(y)*0.09-cs(y)*0.02,pz=_v.z+cs(y)*0.09+sn(y)*0.02,py=_v.y+0.1+a.su*0.12;_q.setFromEuler(_e.set(0,y,0,'YXZ'));m.compose(_w.set(px,py,pz),_q,_s);k.makeRotationFromEuler(_e.set(0,y,o,'YXZ')).setPosition(px-cs(y)*0.15,py,pz+sn(y)*0.15);A.P.at(3,px+sn(y)*0.004,py-0.006,pz+cs(y)*0.004,y);}

const all=()=>[A.li,A.di,A.op,A.sl,A.ac,A.wa];let AL=null;
function setOn(v){A.on=v;A.grp.visible=v;/* gone for long in the middle of his round: he has finished it since */const n=CLK.day*24+CLK.h;if(!v)A.gone=n;else if(A.begun&&n-A.gone>1.5){A.T.li.reset();A.begun=false;A.li.on=false;A.li.aim=null;A.done=isDark();}if(!v){for(const a of AL)a.hide();for(const d of A.dg)if(d.b.slot>=0)d.b.hide();for(const f of A.la)f.l.i=0;A.lampL.i=0;}}
export function updateHelene(dt){
  if(err>3)return;try{
    if(!L){if(!K.ready())return;L=K.lane(/Hélène/);if(!L){err=9;return;}}
    const cx=camera.position.x,cz=camera.position.z,d=K.laneDist(L,cx,cz);if(!A){if(d>100||S.noAlive||S.indoor)return;build();AL=all();}
    A.SO.set(!S.noAlive&&!HEL.off);const v=!S.noAlive&&!S.indoor&&!HEL.off&&d<70;if(v!==A.on)setOn(v);if(!v)return;
    dt=Math.min(dt,0.1);K.tickU(dt);A.t+=dt;A.at.tick();if(!isDark())A.seenDay=true;else if(A.done)A.seenDay=false;
    for(const k in A.T)A.T[k].tick(dt);for(const a of AL){a.tick(dt);if(a.on&&a.b&&a.b.slot>=0&&!a.seat)longShadow(a.x,K.ground(a.x,a.z),a.z,0.34,1.7);}{const p=K.dog.pos;if(K.laneDist(L,p.x,p.z)<9&&p.y-OFS(p.x,p.z)<0.5)longShadow(p.x,p.y,p.z,0.2,0.6);}
    flames(dt);dogs(dt);pole(dt);clapper(dt);
    /* steps on the stone, his slow, hers quick */for(const [a,r] of A.st||(A.st=[[A.li,0.72],[A.wa,1.05]])){if(a.busy&&a.on){a.stT=(a.stT||0)-dt;if(a.stT<0){a.stT=0.62/Math.max(0.6,a.sp);snd('step',a.x,a.z,{vol:0.075,range:15,rate:r});}}}
    const fr=A.roll?1:0;A.lampL.i+=((fr*A.lampL.i0)-A.lampL.i)*Math.min(1,dt*6);A.fx.lv[2]=A.lampL.i/A.lampL.i0*0.6;/* the fog: in the cold months, and thin before every sunrise */const fg=S.weather==='rain'?0:cold()?0.8:K.inHours(CLK.h,4.5,8)?0.65:K.inHours(CLK.h,22,4.5)?0.3:0,uA=A.fog.material.uniforms.uA;uA.value+=(fg-uA.value)*Math.min(1,dt*0.3);A.fog.visible=uA.value>0.01;
    A.P.flush();
  }catch(e){err++;console.error('helene',e);}}
export const HEL={off:false,get A(){return A;},get L(){return L;}};
