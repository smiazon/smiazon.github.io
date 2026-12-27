// ============================================================================
//  MIKO - the Terrain de jeux du Vieux-Port, on the Clock Tower quay (2026-12-25, the owner: "really make every corner alive and intentional").
//  The map has the playground and its name; the game only had its red rubber ground, 63 m long and empty. Now: a wooden boat aground in painted
//  waves (steps at the stern, a deck to stand on, a net up one side, a slide down the other), a rope pyramid, four swings that swing, a
//  spinner, three spring riders, a sand pit, hopscotch, striped posts round the edge, children and the parents watching them.
//  [Check] what stands on the real one: the pieces here are imagined, only the place, its outline and its name are the map's.
// ============================================================================
import {THREE,PI,TAU,clamp,lerp,scene,camera,uTime,S,addObb,addLight} from './core.js';
import {Kit,sign,F_,at,fairLight} from './fairkit.js';
import * as PP from './people.js';
import {TOD} from './daytime.js';
import {dog} from './actors.js';

const EDGE=[[652.9,-557.6],[654,-522.4],[714,-524.8],[715.9,-525.7],[716.2,-527.3],[714.8,-529],[681.7,-560.1]],MID=[682,-539];
const NAVY=0x1f3a5c,CREAM=0xf2ead6,RED=0xc8402f,WOOD=[0xb98a54,0xa87a48,0xc79a62],TEAL=0x3f93a0,DK=0x24272c,STEEL=0xc4cad0,ROPE=0xd9c7a0;
export const PLAY={built:false,P:[],M:[],err:null};if(typeof window!=='undefined')window.__play=PLAY;
let hAt=null;const g=(x,z)=>hAt(x,z);
const inside=(x,z,m=0)=>{let c=false,d=1e9;for(let i=0,j=EDGE.length-1;i<EDGE.length;j=i++){const [a,b]=EDGE[i],[e,f]=EDGE[j];if((b>z)!==(f>z)&&x<(e-a)*(z-b)/(f-b)+a)c=!c;const dx=e-a,dz=f-b,k=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-a-dx*k,z-b-dz*k));}return c&&d>=m;};
/* a frame of its own: x along, z across, y over a level Y */
const frame=(cx,Y,cz,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw),w=(x,z)=>[cx+x*c+z*s,cz-x*s+z*c];return {m:at(cx,Y,cz,yaw),w,yaw,Y,ob:(x,z,sx,sz,top,bot)=>{const [a,b]=w(x,z);addObb(a,b,sx/2,sz/2,yaw,Y+top,Y+bot);}};};
const BOAT=[668.5,-541.5,0.38],NET=[690.5,-540.5],SW=[700.5,-530.2,0.02],SPIN=[682,-528.6],SAND=[660.5,-552.2],SPR=[[659,-528.5,0.5,0],[662.8,-527.2,1.9,1],[666.4,-529.4,-0.6,2]];
const paint=(K,poly,c,dy=0.03)=>{for(let i=1;i+1<poly.length;i++){const q=[poly[0],poly[i],poly[i+1]].map(([x,z])=>[x,g(x,z)+dy,z]);K.tri(q[0],q[1],q[2],c);}};

export function buildPlayground(heightAt){hAt=heightAt;const K=new Kit();let sd=9091;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  ground(K,r);boat(K,r);net(K);swingFrame(K);small(K,r);round(K,r);put(K,'play');moving();folk(r);PLAY.built=true;return 'playground';}
function put(K,name,move){const M=K.build(name,move?{still:false}:{}).all;for(const m of M){m.updateMatrix();scene.add(m);m.updateMatrixWorld(true);PLAY.M.push(m);}return M;}

/* ---- painted ground: long waves in three colours, a compass, hopscotch */
function ground(K,r){
  for(let w=0;w<9;w++){const z0=-556+w*4.1,c=[TEAL,CREAM,0x2f6f8c][w%3],th=w%3===1?0.16:0.42,f=x=>z0+Math.sin(x*0.42+w*1.7)*0.85+Math.sin(x*0.17+w)*0.7;for(let x=653;x<716;x+=0.7){const a=f(x),b=f(x+0.7);if(![[x,a-0.1],[x+0.7,b-0.1],[x,a+th],[x+0.7,b+th]].every(q=>inside(q[0],q[1],0.5)))continue;paint(K,[[x,a],[x,a+th],[x+0.7,b+th],[x+0.7,b]],c);}}
  const [cx,cz]=[681.5,-546.5];for(const [r0,r1,c] of [[3.3,3.55,CREAM],[2.85,2.95,CREAM]])for(let i=0;i<48;i++){const a=i*TAU/48,b=a+TAU/48;paint(K,[[cx+Math.cos(a)*r0,cz+Math.sin(a)*r0],[cx+Math.cos(b)*r0,cz+Math.sin(b)*r0],[cx+Math.cos(b)*r1,cz+Math.sin(b)*r1],[cx+Math.cos(a)*r1,cz+Math.sin(a)*r1]],c,0.036);}
  for(let i=0;i<8;i++){const a=i*TAU/8,L=i%2?1.6:2.75,w=0.42;for(const s of [-1,1])paint(K,[[cx,cz],[cx+Math.cos(a+s*0.39)*w*1.7,cz+Math.sin(a+s*0.39)*w*1.7],[cx+Math.cos(a)*L,cz+Math.sin(a)*L]],s>0?(i%2?TEAL:NAVY):CREAM,0.04);}
  [[0,0],[1,0],[2,-0.5],[2,0.5],[3,0],[4,-0.5],[4,0.5],[5,0]].forEach(([i,j],k)=>{const x=705.5+j*0.92,z=-526.6-i*0-0,X=704+i*0.92,Z=-527.0+j*0.92,h=0.42;paint(K,[[X-h,Z-h],[X-h,Z+h],[X+h,Z+h],[X+h,Z-h]],[0xf2c23a,CREAM,TEAL,0xe8785a][k%4],0.036);});}

/* ---- the boat: 12 m, clinker planks, a deck at 1.25 m, a wheelhouse, a mast with a look-out and flags */
function boat(K,r){const [cx,cz,yaw]=BOAT,Y=g(cx,cz),F=PLAY.boat=frame(cx,Y,cz,yaw),D=1.25;K.M=F.m;const half=x=>{const t=(x+6)/12;return 1.95*Math.pow(Math.sin(PI*clamp(0.20+t*0.72,0,0.98)),0.62)*(t>0.86?Math.sqrt(Math.max(0,1-Math.pow((t-0.86)/0.14,2)))*0.999+0.001:1);},top=x=>D+0.55+0.7*Math.pow(Math.abs(x)/6,2.4);
  /* the planks, each a strip that overlaps the one under it */
  const N=24,R=7;for(let s=-1;s<=1;s+=2)for(let k=0;k<R;k++)for(let i=0;i<N;i++){const p=(j,q)=>{const x=-6+j*0.5,h=lerp(-0.55,top(x),q/R),b=half(x)*(0.62+0.38*Math.pow(q/R,0.55))+(q===k?0.035:0);return [x+(x>4?(q/R)*0.55*(x-4)/2:0),h,s*b];};const a=p(i,k),b=p(i+1,k),c=p(i+1,k+1),d=p(i,k+1);K.quad(a,b,c,d,k===R-1?CREAM:k===R-2?RED:k%2?NAVY:0x274a72);}
  {const w=half(-6);for(let k=0;k<5;k++)K.box(-6.02,-0.3+k*0.36,0,0.09,0.34,w*1.96*(0.72+k*0.07),k===4?CREAM:NAVY);}
  for(let s=-1;s<=1;s+=2)for(let i=0;i<N;i++){const x0=-6+i*0.5,x1=x0+0.5,e=x=>x+(x>4?0.55*(x-4)/2:0);if(s>0&&x0>=-0.5&&x0<1||s<0&&x0>=1.5&&x0<3)continue;/* a gap for the slide, one for the net */K.rod([e(x0),top(x0)+0.02,s*half(x0)],[e(x1),top(x1)+0.02,s*half(x1)],0.055,WOOD[1]);}
  for(let i=0;i<22;i++){const x=-5.8+i*0.52,w=Math.min(half(x-0.26),half(x+0.26))*0.97;if(w>0.25)K.box(x,D-0.03,0,0.50,0.06,w*2,WOOD[i%3]);}
  for(let i=0;i<4;i++){const x=-4.5+i*3;F.ob(x,0,3.0,half(x)*1.9,D,-0.9);}/* the deck underfoot */
  for(let i=0;i<8;i++){const x=-5.25+i*1.5;for(const s of [-1,1]){if(s>0&&x>-1&&x<1.2||s<0&&x>1.2&&x<3.2)continue;F.ob(x,s*half(x)*0.99,1.5,0.14,top(x),-0.6);}}
  /* the way up: broad steps over the stern */
  for(let i=0;i<7;i++){const x=-6.25-(6-i)*0.34,h=D*(i+1)/7;K.box(x,h-0.04,0,0.36,0.08,1.7,WOOD[i%3]);K.box(x+0.1,h/2-0.2,0,0.08,h,1.5,0x8a6238);F.ob(x,0,0.36,1.7,h,-0.9);}for(const s of [-1,1]){K.rod([-8.35,0.75,s*0.9],[-6.1,D+0.85,s*0.9],0.035,RED);K.rod([-8.35,-0.3,s*0.9],[-8.35,0.75,s*0.9],0.035,RED);K.rod([-7.2,0.2,s*0.9],[-7.2,1.42,s*0.9],0.03,RED);}
  /* the wheelhouse */
  for(const [x,z] of [[-4.3,-0.95],[-4.3,0.95],[-2.5,-0.95],[-2.5,0.95]]){K.box(x,D+1.0,z,0.11,2.0,0.11,CREAM);F.ob(x,z,0.12,0.12,D+2,D-0.1);}K.box(-3.4,D+2.06,0,2.3,0.09,2.4,RED);K.box(-3.4,D+2.13,0,1.9,0.06,2.0,CREAM);for(const z of [-0.95,0.95]){K.box(-3.4,D+0.4,z,1.7,0.8,0.05,CREAM);K.cyl(-3.4,D+1.0,z,0.02,0.01,DK);F.ob(-3.4,z,1.8,0.1,D+0.8,D-0.1);}K.box(-2.5,D+0.4,0,0.05,0.8,1.8,NAVY);F.ob(-2.5,0,0.1,1.9,D+0.8,D-0.1);
  K.rod([-2.62,D+0.95,0],[-2.95,D+0.98,0],0.03,DK);for(let i=0;i<8;i++){const a=i*TAU/8,b=a+TAU/8,p=(q,R2)=>[-2.95,D+0.98+Math.sin(q)*R2,Math.cos(q)*R2];K.rod(p(a,0.30),p(b,0.30),0.022,WOOD[1]);K.rod(p(a,0),p(a,0.40),0.015,WOOD[2]);}
  /* the mast, its look-out, stays and flags */
  K.rod([0.9,D,0],[0.9,7.6,0],0.10,WOOD[1],10);F.ob(0.9,0,0.24,0.24,7.6,D-0.1);for(let i=0;i<10;i++){const a=i*TAU/10,b=a+TAU/10;K.quad([0.9+Math.cos(a)*0.62,4.4,Math.sin(a)*0.62],[0.9+Math.cos(b)*0.62,4.4,Math.sin(b)*0.62],[0.9+Math.cos(b)*0.75,5.1,Math.sin(b)*0.75],[0.9+Math.cos(a)*0.75,5.1,Math.sin(a)*0.75],i%2?RED:CREAM);}K.cyl(0.9,4.36,0,0.63,0.06,WOOD[0],12);
  K.rod([0.9,6.3,-1.9],[0.9,6.3,1.9],0.05,WOOD[1]);for(const [a,b] of [[[0.9,7.5,0],[6.2,top(5.5)+0.1,0]],[[0.9,7.5,0],[-5.9,top(-5.9),0]],[[0.9,6.3,1.9],[0.9,top(0.9),half(0.9)]],[[0.9,6.3,-1.9],[0.9,top(0.9),-half(0.9)]]])K.rod(a,b,0.015,ROPE,4);
  const fl=[RED,0xf2c23a,TEAL,CREAM,0xe8785a,NAVY];for(let q=0;q<2;q++)for(let i=1;i<11;i++){const t=i/11,x=lerp(0.9,q?-5.9:6.2,t),y=lerp(7.5,q?top(-5.9):top(5.5)+0.1,t);K.tri([x-0.2,y+0.02,0],[x+0.2,y-0.02,0],[x,y-0.5,0.08],fl[(i+q)%6]);K.ball(x+0.32,y-0.10,0,0.045,0xffd8a0,[i*0.5,0,1.5]);}
  K.rod([5.6,top(5.4),0],[8.1,top(5.4)+0.75,0],0.075,WOOD[1],8);
  /* the slide, down the port side: steel, with lips */
  {const P=[];for(let i=0;i<=12;i++){const t=i/12,z=half(0.2)-0.2+t*3.7;P.push([z,t<0.08?D+0.02:Math.max(-0.0+0.24,lerp(D+0.05,0.10,Math.pow((t-0.08)/0.92,0.82))+0.05)]);}for(let i=0;i<12;i++){const [z0,y0]=P[i],[z1,y1]=P[i+1],w=0.36;K.quad([0.25-w,y0,z0],[0.25+w,y0,z0],[0.25+w,y1,z1],[0.25-w,y1,z1],STEEL);for(const s of [-1,1]){K.quad([0.25+s*w,y0,z0],[0.25+s*(w+0.05),y0+0.2,z0],[0.25+s*(w+0.05),y1+0.2,z1],[0.25+s*w,y1,z1],RED);}F.ob(0.25,(z0+z1)/2,0.72,z1-z0+0.01,Math.min(y0,y1)+0.01,-0.8);}for(const s of [-1,1])K.rod([0.25+s*0.38,-0.6,P[8][0]],[0.25+s*0.38,P[8][1],P[8][0]],0.04,DK);
    for(const s of [-1,1])K.rod([0.25+s*0.45,D,half(0.2)-0.2],[0.25+s*0.45,D+1.0,half(0.2)-0.2],0.035,RED);K.rod([-0.2,D+1.0,half(0.2)-0.2],[0.7,D+1.0,half(0.2)-0.2],0.035,RED);}
  /* the climbing net, up the starboard side */
  {const z0=-half(2.2)-1.35,z1=-half(2.2)+0.05,p=(u,v)=>[1.55+u*1.4,lerp(-0.35,D+0.28,v),lerp(z0,z1,v)];for(let i=0;i<=5;i++)K.rod(p(i/5,0),p(i/5,1),0.02,ROPE,4);for(let j=0;j<=6;j++)K.rod(p(0,j/6),p(1,j/6),0.02,ROPE,4);K.rod(p(0,1),p(1,1),0.05,WOOD[1]);}
  for(const s of [-1,1]){K.ball(5.0,1.35,s*(half(4.8)*0.96),0.16,CREAM,null,1);K.ball(5.06,1.35,s*(half(4.8)*0.96+0.09),0.08,DK);}/* a painted eye each side of the bow */
  K.M=null;const [lx,lz]=F.w(0.9,0);addLight(lx,Y+4.0,lz,0xffd0a0,7,13).p=0;}

/* ---- the rope pyramid: a steel mast, eight stays, seven rings of red rope */
function net(K){const [x,z]=NET,Y=g(x,z),H=5.4,R=4.3,A=8;K.cyl(x,Y-0.3,z,0.11,H+0.35,STEEL,12);K.ball(x,Y+H+0.05,z,0.2,RED);addObb(x,z,0.15,0.15,0,Y+H,Y-1);const p=(i,h)=>{const a=i*TAU/A+0.2,q=1-h/H;return [x+Math.cos(a)*R*q,Y+h,z+Math.sin(a)*R*q];};
  for(let i=0;i<A;i++){const f=p(i,0),gy=g(f[0],f[2]);f[1]=gy;K.rod(f,[x,Y+H-0.1,z],0.028,DK,5);K.box(f[0],gy+0.06,f[2],0.34,0.12,0.34,0x9a968c,i*TAU/A);for(let k=1;k<8;k++){const h=k*0.62,a=p(i,h),b=p(i+1,h),m=[(a[0]+b[0])/2,a[1]-0.06,(a[2]+b[2])/2];K.rod(a,m,0.02,RED,4);K.rod(m,b,0.02,RED,4);K.ball(a[0],a[1],a[2],0.04,DK);if(k<7){const c=p(i+0.5,h+0.62);c[1]-=0.06;K.rod(m,[(p(i,h+0.62)[0]+p(i+1,h+0.62)[0])/2,Y+h+0.56,(p(i,h+0.62)[2]+p(i+1,h+0.62)[2])/2],0.014,ROPE,4);}}}
  K.cyl(x,Y+2.42,z,1.0,0.05,0xe8b23a,16);}

/* ---- the swings: an A-frame in blue tube; the four seats move (moving()) */
const SY=2.75,SX=[-2.55,-0.95,0.95,2.55];
function swingFrame(K){const [cx,cz,yaw]=SW,Y=g(cx,cz),F=PLAY.sw=frame(cx,Y,cz,yaw);K.M=F.m;K.rod([-3.7,SY,0],[3.7,SY,0],0.065,TEAL,10);for(const x of [-3.6,0,3.6])for(const s of [-1,1]){K.rod([x,-0.35,s*1.15],[x,SY,0],0.055,TEAL,8);F.ob(x,s*1.0,0.14,0.3,1.2,-0.5);}K.M=null;}
function moving(){const F=PLAY.sw;PLAY.sws=[];for(let j=0;j<2;j++){const K=new Kit();for(const q of [0,1]){const x=SX[j*2+q];for(const s of [-1,1])K.rod([x+s*0.24,0,0],[x+s*0.22,-2.2,0],0.012,DK,4);K.box(x,-2.22,0,0.5,0.045,0.24,q?RED:0xf2c23a);}const M=put(K,'playSwing'+j,1);for(const m of M)m.matrixAutoUpdate=false;PLAY.sws.push(M);}
  const K=new Kit();K.cyl(0,0.12,0,1.45,0.09,RED,24);K.cyl(0,0.205,0,1.38,0.015,CREAM,24);for(let i=0;i<6;i++){const a=i*TAU/6;K.tri([0,0.225,0],[Math.cos(a)*1.3,0.225,Math.sin(a)*1.3],[Math.cos(a+0.5)*1.3,0.225,Math.sin(a+0.5)*1.3],i%2?TEAL:0xf2c23a);const p=(k,h)=>[Math.cos(a)*k,h,Math.sin(a)*k];K.rod(p(1.3,0.2),p(1.3,0.95),0.028,STEEL,6);K.rod(p(1.3,0.95),p(0.2,0.95),0.028,STEEL,6);}K.cyl(0,0.1,0,0.09,0.95,STEEL,10);const M=put(K,'playSpin',1);for(const m of M)m.matrixAutoUpdate=false;PLAY.spin=M;const [x,z]=SPIN,Y=g(x,z);addObb(x,z,1.25,1.25,0,Y+0.22,Y-0.5);addObb(x,z,0.12,0.12,0,Y+1,Y-0.5);}

/* ---- spring riders (a gull, a whale, a tug), the sand pit, benches */
function small(K,r){for(const [x,z,a,k] of SPR){const Y=g(x,z);K.M=at(x,Y,z,a);for(let i=0;i<14;i++){const q=i*1.1,p=t=>[Math.cos(t)*0.11,0.04+t*0.022,Math.sin(t)*0.11];K.rod(p(q),p(q+1.1),0.022,DK,4);}K.cyl(0,-0.05,0,0.26,0.08,0x8a8f94,14);
    if(k===0){K.ball(0,0.62,0,0.30,CREAM,null,0.72);K.ball(0.34,0.86,0,0.15,CREAM);K.box(0.52,0.84,0,0.16,0.05,0.06,0xf2a23a);for(const s of [-1,1]){K.ball(0.42,0.90,s*0.11,0.025,DK);K.box(-0.06,0.70,s*0.30,0.46,0.05,0.16,0x9fb0bc,0,s*0.3);}K.box(-0.42,0.66,0,0.26,0.05,0.2,DK);}
    else if(k===1){K.ball(0,0.62,0,0.36,0x3a7ea6,null,0.72);K.ball(0.3,0.60,0,0.28,0x3a7ea6,null,0.75);K.ball(0.16,0.52,0,0.32,CREAM,null,0.62);K.rod([-0.3,0.68,0],[-0.62,0.92,0],0.07,0x3a7ea6,8);K.box(-0.66,0.96,0,0.18,0.05,0.46,0x3a7ea6,0,0,0.4);for(const s of [-1,1])K.ball(0.46,0.68,s*0.17,0.028,DK);}
    else{K.box(0,0.56,0,0.9,0.22,0.42,RED);K.box(0,0.69,0,0.96,0.05,0.48,CREAM);K.box(-0.12,0.86,0,0.32,0.30,0.32,CREAM);K.cyl(-0.12,1.0,0,0.07,0.24,DK,10);K.box(0.47,0.58,0,0.12,0.18,0.30,RED,0,0,0.3);}
    K.rod([0.14,0.96,-0.2],[0.14,0.96,0.2],0.022,DK,6);K.rod([0.14,0.7,0],[0.14,0.96,0],0.022,DK,6);K.M=null;addObb(x,z,0.32,0.32,a,Y+0.8,Y-0.3);}
  {const [x,z]=SAND,Y=g(x,z),W=8,D=5.6;for(let i=0;i<16;i++)for(let j=0;j<11;j++){const f=(a,b)=>{const X=x-W/2+a*W/16,Z=z-D/2+b*D/11;return [X,g(X,Z)+0.06+0.05*Math.sin(a*1.7+b)*Math.cos(b*1.3-a*0.6)+0.03,Z];};K.quad(f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j),[0xd9c08a,0xd2b880,0xdfc896][(i*3+j)%3]);}
    for(const s of [-1,1]){for(let i=0;i<4;i++){const X=x-W/2+1+i*2,Zq=z+s*D/2;K.box(X,g(X,Zq)+0.13,Zq,1.98,0.3,0.24,WOOD[i%3]);addObb(X,Zq,1,0.12,0,g(X,Zq)+0.2,Y-1.2);}for(let i=0;i<3;i++){const Z=z-D/2+0.93+i*1.87,Xq=x+s*W/2;K.box(Xq,g(Xq,Z)+0.13,Z,0.24,0.3,1.84,WOOD[(i+1)%3]);addObb(Xq,Z,0.12,0.93,0,g(Xq,Z)+0.2,Y-1.2);}}
    /* a castle, buckets, a spade, a digger */const c=[x+1.4,z-0.6],cy=g(c[0],c[1])+0.08;for(const [a,b,h] of [[0,0,0.42],[-0.38,-0.3,0.28],[0.38,-0.3,0.28],[-0.38,0.3,0.28],[0.38,0.3,0.28]]){K.cyl(c[0]+a,cy,c[1]+b,0.15,h,0xcbb07a,10,0.86);K.geo(coneG(),at(c[0]+a,cy+h+0.07,c[1]+b,0,0,0,0.13,0.16,0.13),0xc2a670);}K.rod([c[0],cy+0.5,c[1]],[c[0],cy+0.8,c[1]],0.008,DK,4);K.tri([c[0],cy+0.8,c[1]],[c[0],cy+0.68,c[1]],[c[0]+0.18,cy+0.74,c[1]],RED);
    for(const [a,b,q] of [[-1.2,0.8,RED],[-1.7,-0.5,TEAL],[2.6,1.3,0xf2c23a]]){const X=x+a,Z=z+b,y=g(X,Z)+0.08;K.cyl(X,y,Z,0.10,0.2,q,12,1.25);K.rod([X+0.3,y+0.02,Z],[X+0.62,y+0.05,Z+0.14],0.018,WOOD[2],5);K.box(X+0.7,y+0.05,Z+0.18,0.18,0.02,0.12,q,-0.4);}}
  /* benches for the grown-ups, along the south side and by the boat */
  PLAY.B=[];for(const [x,z,a] of [[672,-524.6,PI],[676.4,-524.6,PI],[690,-525.0,PI],[709.5,-526.6,PI],[656.0,-544.5,PI/2],[656.0,-538.5,PI/2],[690.4,-549.0,-0.76],[697.2,-542.6,-0.76]]){const Y=g(x,z);K.M=at(x,Y,z,a);for(let i=0;i<4;i++)K.box(0,0.44,-0.18+i*0.13,1.9,0.045,0.11,WOOD[i%3]);for(let i=0;i<3;i++)K.box(0,0.60+i*0.14,-0.30-i*0.035,1.9,0.11,0.04,WOOD[(i+1)%3],0,-0.25);for(const s of [-0.75,0.75]){K.box(s,0.2,0,0.07,0.42,0.42,DK);K.box(s,0.62,-0.31,0.06,0.5,0.05,DK,0,-0.25);}K.M=null;addObb(x,z,0.95,0.25,a,Y+0.46,Y-0.4);PLAY.B.push([x,z,a,Y]);}}
let _cg=null;const coneG=()=>_cg||(_cg=new THREE.ConeGeometry(1,1,10).toNonIndexed());

/* ---- the edge: striped posts like mooring poles, a painted board at each way in, three lamps */
function round(K,r){for(let e=0;e<EDGE.length;e++){const a=EDGE[e],b=EDGE[(e+1)%EDGE.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/1.5));for(let i=0;i<n;i++){const t=i/n,x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);if(L>20&&Math.abs(t-0.5)*L<2.2||L>20&&Math.abs(t-0.12)*L<1.6)continue;const y=g(x,z),h=0.62+0.16*Math.sin(i*0.9+e);for(let k=0;k<4;k++)K.cyl(x,y-0.1+k*(h+0.1)/4,z,0.075,(h+0.1)/4,k%2?CREAM:[NAVY,RED,TEAL][(i+e)%3],10);K.ball(x,y+h,z,0.078,k3(i),null,0.6);addObb(x,z,0.07,0.07,0,y+h,y-0.4);}}
  sign('play_name',620,120,{bg:'#1f3a5c',edge:'#f2ead6',t:[['TERRAIN DE JEUX',F_.jo,'#f2ead6',0.5,0.52,0.52,0.88]]});
  for(const [x,z,a] of [[698.6,-544.9,PI*0.76],[684,-523.4,0]]){const y=g(x,z);K.M=at(x,y,z,a);for(const s of [-1,1]){K.cyl(s*1.7,-0.2,0,0.09,2.85,CREAM,10);for(let k=0;k<4;k++)K.cyl(s*1.7,0.1+k*0.66,0,0.095,0.33,RED,10);K.ball(s*1.7,2.72,0,0.14,0xffe0a0,[0,0,1.8]);const [px,pz]=[x+Math.cos(a)*s*1.7,z-Math.sin(a)*s*1.7];addObb(px,pz,0.12,0.12,0,y+2.6,y-0.4);}K.box(0,2.35,0,3.3,0.66,0.07,NAVY);K.words('play_name',at(0,2.35,0.045,0,0,0,3.16,0.6,1));K.words('play_name',at(0,2.35,-0.045,PI,0,0,3.16,0.6,1));K.M=null;}
  for(const [x,z] of [[676,-551],[694,-533.5],[663,-533]]){const y=g(x,z);K.rod([x,y-0.2,z],[x,y+5.2,z],0.06,DK,8);K.rod([x-0.7,y+5.15,z],[x+0.7,y+5.15,z],0.04,DK,6);for(const s of [-1,1])K.ball(x+s*0.7,y+5.0,z,0.17,0xffe6bc,[0,0,1.7]);addObb(x,z,0.1,0.1,0,y+5,y-0.4);addLight(x,y+4.6,z,0xffdcae,8,14).p=0;}}
const k3=i=>[RED,0xf2c23a,TEAL][i%3];

/* ---- who plays, who watches */
const mk=(kit,seed,kid)=>new PP.Body(PP.seeded(seed),{kit,ult:0,scarf:false,prop:null,...(kid?{s:0.62+(seed%5)*0.02,age:0.1}:{})});
function folk(r){const P=PLAY.P,KT=['woman','man','casual','dress'],add=(kid,x,z,y,yaw,c,o={})=>P.push(Object.assign({x,z,y,yaw,c,ph:r()*9,b:mk(KT[P.length%4],63000+P.length*37,kid)},o)),F=PLAY.boat,on=(lx,lz,y,yaw,c,o)=>{const [x,z]=F.w(lx,lz);add(1,x,z,F.Y+y,yaw+F.yaw,c,o);};
  on(-3.15,0,1.27,PI/2,'point');on(3.6,0.3,1.27,PI/2,'wave');on(1.9,-0.7,1.27,2.6,'laugh');on(0.9,0.28,4.45,0.9,'look');on(0.25,1.55,1.29,0,'up');
  PLAY.slide={b:mk('casual',63900,1),t:0};
  const [nx,nz]=NET,Y=g(nx,nz);for(const [a,h,c] of [[0.6,1.25,'up'],[2.2,2.5,'up'],[3.9,0.62,'up'],[5.2,1.86,'up']]){const q=(1-h/5.4)*4.3+0.12;add(1,nx+Math.cos(a)*q,nz+Math.sin(a)*q,Y+h,Math.atan2(-Math.cos(a),-Math.sin(a)),c);}add(1,nx+0.3,nz+0.35,Y+2.47,2,'wave');
  for(let i=0;i<4;i++)if(i!==2)add(1,0,0,0,0,'sit',{swing:i});for(let i=0;i<3;i++)add(1,0,0,0,0,i?'laugh':'idle',{spin:i*TAU/3});
  const [sx,sz]=SAND;for(const [a,b,yw] of [[0.9,0.1,0.6],[-1.4,0.4,2.2],[2.2,0.9,-1.5]])add(1,sx+a,sz+b,g(sx+a,sz+b)+0.08,yw,'tieShoe');
  for(let i=0;i<5;i++)add(1,0,0,0,0,i%2?'skip':'run',{run:i});add(1,705.9,-527,g(705.9,-527)+0.03,PI/2,'skip');
  PLAY.B.forEach(([x,z,a,y],i)=>{if(i===3||i===5)return;add(0,x+Math.cos(a)*0.4,z-Math.sin(a)*0.4,y+0.02,a,'sit',{seat:1});if(i%3===0)add(0,x-Math.cos(a)*0.45,z+Math.sin(a)*0.45,y+0.02,a,'sit',{seat:1});});
  for(const [x,z,yw,c] of [[671,-536.0,PI*0.95,'look'],[686.2,-535.4,2.4,'photo'],[701.5,-533.4,0.1,'clap'],[683.4,-526.3,PI,'laugh'],[657.6,-548.6,2.4,'idlePhone'],[690.8,-534.6,PI,'call'],[697,-546.4,-0.6,'idleCup']])add(0,x,z,g(x,z)+0.03,yw,c);}

/* Miko on the slide: a step onto the steel from the deck and it carries them down, faster and faster, and lets go at the foot */
function dogSlide(dt){const F=PLAY.boat,p=dog.pos,on=PLAY.dogOn;PLAY.dogOn=false;if(dog.ride||S.fly||S.cine||S.indoor)return;const c=Math.cos(F.yaw),s=Math.sin(F.yaw),dx=p.x-BOAT[0],dz=p.z-BOAT[1],lx=dx*c-dz*s,lz=dx*s+dz*c,h=p.y-F.Y;
  if(Math.abs(lx-0.25)>0.55||lz<1.55||lz>5.35||h<0.12||h>1.7)return;const face=Math.sin(dog.yaw)*s+Math.cos(dog.yaw)*c;if(!on&&(face<0.2||h<0.8))return;/* only from the top, facing down */
  PLAY.dogOn=true;PLAY.dv=Math.min(5.2,(on?PLAY.dv:0.8)+dt*5);const k=PLAY.dv*dt,sx=(0.25-lx)*Math.min(1,dt*6);p.x+=s*k+c*sx;p.z+=c*k-s*sx;}

let was=false;const _m=new THREE.Matrix4();
export function updatePlayground(dt){if(!PLAY.built)return;try{const cx=camera.position.x,cz=camera.position.z,d=Math.max(0,Math.hypot(cx-MID[0],cz-MID[1])-32),near=d<110&&!S.indoor,t=uTime.value;
  if((PLAY.fl=(PLAY.fl||0)-dt)<0){PLAY.fl=0.5;if(d<700)fairLight();for(const m of PLAY.M)m.visible=d<420;}
  /* open from eight to half past nine in the evening, shut in the rain: the swings hang still and the spinner stops */
  const H=TOD&&TOD.h!==undefined?TOD.h:12,open=H>=8&&H<21.5&&!/rain|storm/.test(String(S.weather||''));PLAY.k=clamp((PLAY.k??(open?1:0))+(open?dt:-dt)/6,0,1);
  if(near){const F=PLAY.sw;PLAY.sws.forEach((M,j)=>{const a=PLAY.k*0.62*Math.sin(t*1.95+j*1.7);PLAY['a'+j]=a;_m.copy(F.m).multiply(at(0,SY,0,0,a));for(const m of M){m.matrix.copy(_m);m.matrixWorld.copy(_m);}});const s=PLAY.spa=(PLAY.spa||0)+dt*0.9*PLAY.k;_m.copy(at(SPIN[0],g(SPIN[0],SPIN[1]),SPIN[1],s));for(const m of PLAY.spin){m.matrix.copy(_m);m.matrixWorld.copy(_m);}}
  if(near)dogSlide(dt);
  if(!near||!open||!PP.PEOPLE.ready){if(was){for(const p of PLAY.P)p.b.hide();PLAY.slide.b.hide();was=false;}return;}was=true;
  for(const p of PLAY.P){let {x,z,y,yaw,c}=p,sp=1;const b=p.b;if(!b.ready)continue;
    if(p.swing!==undefined){const F=PLAY.sw,a=PLAY['a'+(p.swing>>1)],lx=SX[p.swing],L=2.2,lz=-Math.sin(a)*L,[X,Z]=F.w(lx,lz);x=X;z=Z;y=F.Y+SY-Math.cos(a)*L-0.42*b.s+0.02;yaw=F.yaw;const cd=Math.hypot(x-cx,z-cz);if(cd>120){b.hide();continue;}b.play(c,dt,1);b.show(x,y,z,yaw,cd,-a*0.7);continue;}
    if(p.spin!==undefined){const a=-PLAY.spa+p.spin,R=0.95;x=SPIN[0]+Math.cos(a)*R;z=SPIN[1]+Math.sin(a)*R;y=g(SPIN[0],SPIN[1])+0.23;yaw=Math.atan2(-Math.cos(a),-Math.sin(a));}
    if(p.run!==undefined){/* a loop of tag between the net, the compass and the swings */const q=t*0.30+p.run*0.36+Math.sin(t*0.23+p.run)*0.12,X=u=>683.5+Math.cos(u)*(9.5+p.run*0.35),Z=u=>-535.4+Math.sin(u*1)*2.6+Math.sin(u*2)*0.9;x=X(q);z=Z(q);y=g(x,z)+0.03;yaw=Math.atan2(X(q+0.03)-x,Z(q+0.03)-z);sp=1.1;}
    const cd=Math.hypot(x-cx,z-cz);if(cd>120){b.hide();continue;}if(c==='look'||c==='idle'||p.seat)yaw+=Math.sin(t*0.23+p.ph)*(p.seat?0.12:0.5);b.play(c,dt,sp);b.show(x,y,z,yaw,cd);}
  /* one child on the slide: down, round the bow, up again */
  {const S2=PLAY.slide,F=PLAY.boat,b=S2.b;if(!(PLAY.dogOn&&(S2.t>0.94||S2.t<0.02)))S2.t=(S2.t+dt/9)%1;/* waits at the top while Miko has the slide */if(b.ready){const u=S2.t,down=u<0.28;let x,z,y,yaw,c;if(down){const k=Math.pow(u/0.28,1.5),lz=1.7+k*3.6;[x,z]=F.w(0.25,lz);y=F.Y+lerp(1.25,0.22,Math.pow(k,0.82))-0.22;yaw=F.yaw;c='sit';}
    else{const k=(u-0.28)/0.72,W=[[0.25,5.6],[-4,5.2],[-9.6,3.0],[-9.8,0],[-8.4,0],[-6.2,0],[-4.9,1.15],[-1.4,1.2],[0.25,1.4]],n=W.length-1,i=Math.min(n-1,Math.floor(k*n)),f=k*n-i,l=[lerp(W[i][0],W[i+1][0],f),lerp(W[i][1],W[i+1][1],f)];[x,z]=F.w(l[0],l[1]);const e=clamp((l[0]+8.4)/2.2,0,1);y=i>=5?F.Y+1.26:i===4?F.Y+lerp(0,1.26,e):g(x,z)+0.03;const [ax,az]=F.w(W[i+1][0],W[i+1][1]);yaw=Math.atan2(ax-x,az-z);c='run';}
    const cd=Math.hypot(x-cx,z-cz);if(cd>120)b.hide();else{b.play(c,dt,1);b.show(x,y,z,yaw,cd);}}}
 }catch(e){if(!PLAY.err){PLAY.err=String(e&&e.stack||e);console.error('[playground]',PLAY.err);}}}
