// jbox.js ------------------------------------------------------------------------------------------------------------------------------
//  MIKO - the street's junction boxes (2026-12-25, the low resolution sweep: they were two plain blocks, some 290 of them).
//  A steel cabinet on a concrete foot: chamfered corners, a lid with a drip edge, two doors a side with louvres, hinges and a latch,
//  a warning triangle and a number plate. In the old town some are painted by hand, as the city's own are: hills, waves, tulips, a quilt,
//  a dog on a roof. The paintings are ours, not copies [Check: which real boxes are painted].
//      junctionBox(put, seed, painted)     put(geo, x, y, z, rz, sx, sy, sz, colour, ry) in the box's own frame, +z and -z the doors
import {THREE,PI} from './core.js';
const G={};const keep=(k,f)=>G[k]||(G[k]=f());
const flat=v=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
/* boxes in one go: [cx,cy,cz,sx,sy,sz] centred, no bottoms */
const boxes=L=>{const v=[];for(const [x,y,z,a,b,c] of L){const X=[x-a/2,x+a/2],Y=[y-b/2,y+b/2],Z=[z-c/2,z+c/2];
  quad(v,[X[0],Y[0],Z[1]],[X[1],Y[0],Z[1]],[X[1],Y[1],Z[1]],[X[0],Y[1],Z[1]]);quad(v,[X[1],Y[0],Z[0]],[X[0],Y[0],Z[0]],[X[0],Y[1],Z[0]],[X[1],Y[1],Z[0]]);
  quad(v,[X[1],Y[0],Z[1]],[X[1],Y[0],Z[0]],[X[1],Y[1],Z[0]],[X[1],Y[1],Z[1]]);quad(v,[X[0],Y[0],Z[0]],[X[0],Y[0],Z[1]],[X[0],Y[1],Z[1]],[X[0],Y[1],Z[0]]);quad(v,[X[0],Y[1],Z[1]],[X[1],Y[1],Z[1]],[X[1],Y[1],Z[0]],[X[0],Y[1],Z[0]]);}return flat(v);};
const ring=(w,d,c)=>[[-w+c,d],[w-c,d],[w,d-c],[w,-d+c],[w-c,-d],[-w+c,-d],[-w,-d+c],[-w,d-c]];
const wall=(v,A,y0,B,y1)=>{for(let i=0;i<8;i++){const j=(i+1)%8;quad(v,[A[i][0],y0,A[i][1]],[A[j][0],y0,A[j][1]],[B[j][0],y1,B[j][1]],[B[i][0],y1,B[i][1]]);}};
const top=(v,A,y)=>{for(let i=1;i<7;i++)v.push(A[0][0],y,A[0][1],A[i][0],y,A[i][1],A[i+1][0],y,A[i+1][1]);};
const CASE=()=>keep('case',()=>{const v=[],A=ring(0.44,0.21,0.03);wall(v,A,0.10,A,1.21);return flat(v);});
const LID=()=>keep('lid',()=>{const v=[],A=ring(0.475,0.245,0.035),B=ring(0.46,0.23,0.035),C=ring(0.36,0.13,0.03);wall(v,ring(0.44,0.21,0.03),1.195,A,1.20);wall(v,A,1.20,A,1.235);wall(v,A,1.235,B,1.25);wall(v,B,1.25,C,1.275);top(v,C,1.275);return flat(v);});
const FOOT=()=>keep('foot',()=>{const v=[],A=ring(0.50,0.27,0.02),B=ring(0.485,0.255,0.02);wall(v,A,-0.12,A,0.085);wall(v,A,0.085,B,0.10);top(v,B,0.10);return flat(v);});
const DOORS=()=>keep('doors',()=>boxes([-1,1].flatMap(s=>[-1,1].map(q=>[q*0.205,0.655,s*0.214,0.385,0.99,0.014]))));
const DARK=()=>keep('dark',()=>{const L=[];for(const s of [-1,1]){for(const q of [-1,1]){for(let i=0;i<6;i++)L.push([q*0.205,0.985+i*0.026,s*0.2225,0.24,0.011,0.006]);for(const h of [0.27,0.66,1.04])L.push([q*0.408,h,s*0.216,0.022,0.075,0.022]);}L.push([0.035,0.66,s*0.232,0.022,0.13,0.022],[0,0.655,s*0.2145,0.012,0.98,0.012]);}return boxes(L);});
const TRI=()=>keep('tri',()=>flat([-0.5,-0.29,0,0.5,-0.29,0,0,0.577,0]));
const DISC=()=>keep('disc',()=>{const v=[];for(let i=0;i<18;i++){const a=i/18*2*PI,b=(i+1)/18*2*PI;v.push(0,0,0,Math.cos(a),Math.sin(a),0,Math.cos(b),Math.sin(b),0);}return flat(v);});
const REC=()=>keep('rec',()=>flat([-0.5,-0.5,0,0.5,-0.5,0,0.5,0.5,0,-0.5,-0.5,0,0.5,0.5,0,-0.5,0.5,0]));
/* a hill or a wave: the ground's edge as a curve, filled down to the foot, across both doors (0.78 wide) */
const HILL=(k,f)=>keep('hill'+k,()=>{const v=[],n=16;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;quad(v,[-0.39+a*0.78,0,0],[-0.39+b*0.78,0,0],[-0.39+b*0.78,f(b),0],[-0.39+a*0.78,f(a),0]);}return flat(v);});
const H1=()=>HILL(1,t=>0.30+0.13*Math.sin(t*5.2+0.4)),H2=()=>HILL(2,t=>0.24+0.10*Math.sin(t*6.5+2.6)),H3=()=>HILL(3,t=>0.13+0.05*Math.sin(t*8+1.1)),WV=()=>HILL(4,t=>0.10+0.022*Math.abs(Math.sin(t*PI*4))),WV2=()=>HILL(5,t=>0.10+0.022*Math.abs(Math.cos(t*PI*4)));
const PAL=[[0xf2b84a,0xe8603a,0x2a7a8a,0x1d4a5c,0xfaf0dc],[0x8ac8d8,0x2a7ab0,0x1a4a80,0xf4d06a,0xffffff],[0xf6d8c8,0xd8486a,0x3a8a58,0x25603c,0xfff4e0],[0x3a3560,0xe8a03a,0xd8506a,0x5ab0a8,0xf4ecd8]];
let NO=0;
export function junctionBox(put,seed,painted){let sd=(seed%2147483646)+1;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;r();
  for(let i=0;i<5;i++)r();const no=painted?NO++:0,kind=painted?[4,1,0,2,3][no%5]:-1,dh=[0,0.42,-0.13,0.24,0.68][Math.floor(no/5)%5],P=PAL[kind<0?0:kind===4?3:kind].map((c,i)=>dh&&i<4?new THREE.Color(c).offsetHSL(dh,0,0).getHex():c),/* (five pictures in turn, each round in other colours: no two boxes the same in the old town) */body=kind<0?[0x5f6d5e,0x6d716a,0x7a7c76,0x52604f][Math.floor(r()*4)]:P[0],door=kind<0?new THREE.Color(body).multiplyScalar(1.12).getHex():P[0];
  put(FOOT(),0,0,0,0,1,1,1,0x9c9890);put(CASE(),0,0,0,0,1,1,1,body);put(DOORS(),0,0,0,0,1,1,1,door);put(LID(),0,0,0,0,1,1,1,kind<0?0x4a5048:P[3]);put(DARK(),0,0,0,0,1,1,1,kind<0?0x23271f:new THREE.Color(P[3]).multiplyScalar(0.6).getHex());
  if(kind<0){put(TRI(),-0.205,0.80,0.2235,0,0.12,0.12,1,0xe8b820);put(REC(),-0.205,0.797,0.2242,0,0.012,0.045,1,0x1a1a1a);put(REC(),0.225,0.84,0.2235,0,0.14,0.05,1,0xe8e6de);put(REC(),0.225,0.84,0.2242,0,0.10,0.014,1,0x3a3a3a);if(r()<0.4)put(REC(),-0.19+r()*0.4,0.42+r()*0.2,0.2238,(r()-0.5)*0.5,0.09,0.07,1,[0xd84a3a,0x3a7ac8,0xf0c83a,0xf4f2ec][Math.floor(r()*4)]);return;}
  /* one picture a side, over the two doors; z is out from the face */
  for(const s of [1,-1]){const at=(g,x,y,z,rz,sx,sy,c)=>put(g,x*s,y,s*(0.2226+z),rz,sx,sy,1,c,s<0?PI:0),y0=0.17;
    if(kind===0){at(DISC(),0.12,0.80,0.0005,0,0.15,0.15,P[1]);at(DISC(),0.12,0.80,0.001,0,0.10,0.10,P[4]);at(H1(),0,y0,0.0015,0,1,1.25,P[2]);at(H2(),0,y0,0.002,0,1,1,P[3]);at(H3(),0,y0,0.0025,0,1,1,P[1]);}
    else if(kind===1){at(DISC(),-0.18,0.86,0.0005,0,0.09,0.09,P[3]);for(let i=0;i<5;i++)at(i%2?WV2():WV(),0,y0,0.001+i*0.0005,0,1,5.4-i*1.1,[P[1],P[2],0x5aa8c8,P[1],P[2]][i]);at(TRI(),0.10,0.80,0.004,0,0.20,0.20,P[4]);at(REC(),0.10,0.725,0.004,0,0.24,0.035,0xd84a3a);}
    else if(kind===2){for(let i=0;i<5;i++){const x=-0.30+i*0.15,h=0.36+((i*7)%4)*0.09;at(REC(),x,y0+h/2,0.0005,0,0.014,h,P[3]);at(DISC(),x+0.03,y0+h*0.4,0.001,0.7,0.055,0.018,P[2]);const c=[P[1],0xf0a03a,0x8a4ab0,P[1],0xf0c83a][i];at(DISC(),x,y0+h+0.02,0.0015,0,0.048,0.062,c);for(const q of [-1,0,1])at(TRI(),x+q*0.030,y0+h+0.07,0.002,0,0.05,0.07,c);}at(H3(),0,y0,0.0025,0,1,0.7,P[2]);}
    else if(kind===3){for(let i=0;i<4;i++)for(let j=0;j<5;j++){const x=-0.285+i*0.19,y=y0+0.10+j*0.19,q=(i*3+j*5)%4,c=[P[1],P[2],P[3],P[4]][(i+j*2)%4];if(q===0)at(DISC(),x,y,0.001,0,0.082,0.082,c);else if(q===1)at(REC(),x,y,0.001,PI/4,0.12,0.12,c);else if(q===2)at(TRI(),x,y-0.015,0.001,0,0.17,0.17,c);else{at(REC(),x,y,0.001,0,0.165,0.165,c);at(DISC(),x,y,0.0015,0,0.045,0.045,P[0]);}}}
    else{/* night, a moon, roofs, and a small white dog looking up at it */at(DISC(),0.17,0.95,0.0005,0,0.11,0.11,P[1]);for(const [x,y,c] of [[-0.28,0.98],[-0.12,0.90],[-0.02,1.05],[0.32,0.76],[-0.33,0.74]])at(DISC(),x,y,0.0005,0,0.011,0.011,P[4]);for(const [x,w,h,c] of [[-0.26,0.26,0.34,P[2]],[0.02,0.28,0.27,P[3]],[0.28,0.22,0.40,0x7a5aa0]]){at(REC(),x,y0+h/2,0.001,0,w,h,c);at(TRI(),x,y0+h+0.045,0.001,0,w*1.12,0.16,new THREE.Color(c).multiplyScalar(0.7).getHex());for(const [a,b] of [[-0.05,0.14],[0.05,0.14],[-0.05,0.05]])at(REC(),x+a,y0+b,0.0015,0,0.036,0.05,0xf8dc8a);}
      const X=-0.03,Y=y0+0.385;at(DISC(),X,Y,0.002,0.5,0.036,0.056,P[4]);at(DISC(),X+0.030,Y+0.062,0.0025,0,0.030,0.030,P[4]);at(DISC(),X+0.062,Y+0.066,0.0025,0.35,0.022,0.013,P[4]);at(TRI(),X+0.012,Y+0.092,0.002,0.4,0.03,0.045,P[4]);at(DISC(),X-0.045,Y-0.015,0.002,-0.9,0.030,0.009,P[4]);at(DISC(),X+0.036,Y+0.070,0.003,0,0.005,0.005,0x1a1a24);}}}
/* the fire hydrant (348 on the map; it was a cylinder, a ball and a bar): a flanged barrel, a bonnet with ribs and its five sided nut, two hose caps and the big
   pumper cap, chains */
const lathe=(P,n=14)=>new THREE.LatheGeometry(P.map(q=>new THREE.Vector2(q[0],q[1])),n);
const HYB=()=>keep('hyb',()=>lathe([[0.17,0],[0.17,0.035],[0.125,0.045],[0.115,0.09],[0.112,0.42],[0.13,0.435],[0.13,0.475],[0.112,0.49],[0.11,0.555],[0.145,0.565],[0.145,0.60],[0.001,0.60]]));
const HYT=()=>keep('hyt',()=>lathe([[0.138,0.60],[0.128,0.665],[0.10,0.72],[0.055,0.755],[0.05,0.765],[0.05,0.785],[0.001,0.785]]));
const HYN=()=>keep('hyn',()=>new THREE.CylinderGeometry(0.024,0.028,0.055,5));
const CAPG=()=>keep('cap',()=>{const g=lathe([[0.052,0],[0.052,0.05],[0.066,0.052],[0.066,0.085],[0.05,0.095],[0.022,0.097],[0.022,0.125],[0.001,0.125]],10);g.rotateX(PI/2);return g;});
export function hydrant(put,ry=0,cap=0xe0bc28,body=0xc02018){put(HYB(),0,0,0,0,1,1,1,body);put(HYT(),0,0,0,0,1,1,1,cap);put(HYN(),0,0.81,0,0,1,1,1,cap);
  for(let i=0;i<6;i++){const a=i/6*2*PI;put(HYN(),Math.cos(a)*0.128,0.58,Math.sin(a)*0.128,0,0.42,0.75,0.42,0x8a8478);}
  put(CAPG(),Math.sin(ry)*0.09,0.44,Math.cos(ry)*0.09,0,1.45,1.45,1.15,cap,ry);for(const s of [-1,1]){const a=ry+s*PI/2;put(CAPG(),Math.sin(a)*0.085,0.47,Math.cos(a)*0.085,0,0.95,0.95,1,cap,a);}}
/* the pay station: a post, a slim body with a slanted head, screen, keypad, slot, a P in blue */
const PMB=()=>keep('pmb',()=>{const v=[],w=0.13;const S=[[0.10,-0.02],[0.10,0.40],[0.045,0.50],[-0.10,0.53],[-0.10,-0.02]];/* z,y of the side */for(let i=0;i<S.length;i++){const a=S[i],b=S[(i+1)%S.length];quad(v,[-w,a[1],a[0]],[w,a[1],a[0]],[w,b[1],b[0]],[-w,b[1],b[0]]);}for(const s of [-1,1])for(let i=1;i+1<S.length;i++){const p=[S[0],S[i],S[i+1]].map(q=>[s*w,q[1],q[0]]);if(s<0)p.reverse();v.push(...p[0],...p[1],...p[2]);}return flat(v);});
export function payStation(put){put(boxesK('pmf',[[0,0.02,0,0.24,0.04,0.24],[0,0.56,0,0.09,1.10,0.07]]),0,0,0,0,1,1,1,0x2a2d32);put(PMB(),0,1.08,0,0,1,1,1,0x3c4148);put(boxesK('pmd',[[0,1.36,0.102,0.20,0.10,0.006],[0,1.13,0.104,0.10,0.045,0.012],[0.09,1.24,0.103,0.012,0.05,0.01]]),0,0,0,0,1,1,1,0x14161a);
  for(let i=0;i<9;i++)put(REC(),-0.045+(i%3)*0.03,1.275-Math.floor(i/3)*0.026,0.1025,0,0.021,0.018,1,i===8?0x4ac060:0xb8bcc0);put(boxesK('pms',[[0,1.72,0,0.20,0.20,0.018],[0,1.60,-0.02,0.022,0.08,0.012]]),0,0,0,0,1,1,1,0x1f5fb0);for(const s of [0,PI]){const f=s?-1:1,z=f*0.0105;put(REC(),-0.028*f,1.72,z,0,0.026,0.13,1,0xffffff,s);put(boxesK('pmp',[[0.012,1.773,0,0.06,0.024,0.001],[0.012,1.713,0,0.06,0.024,0.001],[0.040,1.743,0,0.024,0.08,0.001]]),0,0,z,0,1,1,1,0xffffff,s);}}
function boxesK(k,L){return keep(k,()=>boxes(L));}
/* the red street mailbox: a barrel topped body on a dark stand, a rolled rim at each end, the pull-down door with its bar, the collection door and its plate.
   +z is the door side */
const ARCH=(w,d,y0,y1,n,g=0)=>{const v=[],P=[[d/2+g,y0]];for(let i=0;i<=n;i++){const a=i/n*PI;P.push([Math.cos(a)*(d/2+g),y1+Math.sin(a)*(d/2+g)]);}P.push([-d/2-g,y0]);for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1];quad(v,[-w/2,a[1],a[0]],[w/2,a[1],a[0]],[w/2,b[1],b[0]],[-w/2,b[1],b[0]]);}for(const s of [-1,1])for(let i=1;i+1<P.length;i++){const p=[P[0],P[i],P[i+1]].map(q=>[s*w/2,q[1],q[0]]);if(s>0)v.push(...p[0],...p[2],...p[1]);else v.push(...p[0],...p[1],...p[2]);}return flat(v);};
const MBB=()=>keep('mbb',()=>ARCH(0.50,0.48,0.16,1.02,26)),MBR=()=>keep('mbr',()=>ARCH(0.024,0.48,0.15,1.02,26,0.012));
const MBD=()=>keep('mbd',()=>{const v=[],n=9,a0=0.28,a1=1.30,r=0.252,w=0.20;for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,p=q=>[Math.cos(q)*r,1.02+Math.sin(q)*r],A=p(a),B=p(b);quad(v,[-w,A[1],A[0]],[w,A[1],A[0]],[w,B[1],B[0]],[-w,B[1],B[0]]);}const A=[Math.cos(a0)*r,1.02+Math.sin(a0)*r];quad(v,[-w,A[1]-0.002,0.235],[w,A[1]-0.002,0.235],[w,A[1],A[0]],[-w,A[1],A[0]]);return flat(v);});
export function mailbox(put,plate=true){const RD=0xc8101a,DK=0x900a12;put(boxesK('mbs',[[-0.20,0.08,0.18,0.05,0.16,0.05],[0.20,0.08,0.18,0.05,0.16,0.05],[-0.20,0.08,-0.18,0.05,0.16,0.05],[0.20,0.08,-0.18,0.05,0.16,0.05],[0,0.15,0,0.48,0.03,0.46]]),0,0,0,0,1,1,1,0x26262a);put(MBB(),0,0,0,0,1,1,1,RD);for(const s of [-1,1])put(MBR(),s*0.247,0,0,0,1,1,1,DK);
  put(MBD(),0,0,0,0,1,1,1,0xd8242c);put(boxesK('mbh',[[0,1.115,0.262,0.26,0.022,0.022],[-0.12,1.115,0.247,0.02,0.02,0.03],[0.12,1.115,0.247,0.02,0.02,0.03]]),0,0,0,0,1,1,1,0xb8bcc0);
  put(boxesK('mbc',[[0,0.385,0.2435,0.40,0.36,0.008]]),0,0,0,0,1,1,1,0xd01a22);put(boxesK('mbk',[[0.15,0.40,0.249,0.022,0.03,0.006],[-0.195,0.50,0.246,0.014,0.05,0.012],[-0.195,0.27,0.246,0.014,0.05,0.012]]),0,0,0,0,1,1,1,0x6a6e72);
  if(plate){put(REC(),0,0.76,0.2415,0,0.34,0.22,1,0xf6f4ee);put(REC(),0,0.79,0.2422,0,0.26,0.035,1,RD);put(REC(),0,0.735,0.2422,0,0.20,0.018,1,0x3a3a40);put(REC(),0,0.705,0.2422,0,0.24,0.012,1,0x8a8a90);}
  put(REC(),0,0.42,0.2485,0,0.13,0.08,1,0xf0ede4);put(REC(),0,0.43,0.249,0,0.10,0.01,1,0x55555c);put(REC(),0,0.41,0.249,0,0.08,0.01,1,0x55555c);}
/* ---- the rest of the small furniture (2026-12-25): the phone booths were one solid blue block, the recycling bins, the bike stations' posts and
   the drinking fountains plain blocks and pipes */
const turned=(L,n=20)=>{const v=[];for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);for(let k=0;k<L.length-1;k++){const [r0,y0]=L[k],[r1,y1]=L[k+1];quad(v,[cb*r0,y0,sb*r0],[ca*r0,y0,sa*r0],[ca*r1,y1,sa*r1],[cb*r1,y1,sb*r1]);}}return flat(v);};
const pipe=(P,r,n=8)=>{const v=[],R=[];for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=new THREE.Vector3(Math.abs(d.y)>0.9?1:0,Math.abs(d.y)>0.9?0:1,0).cross(d).normalize(),w=d.clone().cross(u);R.push(Array.from({length:n},(_,k)=>{const t=k/n*2*PI,c=Math.cos(t)*r,q=Math.sin(t)*r;return [P[i][0]+u.x*c+w.x*q,P[i][1]+u.y*c+w.y*q,P[i][2]+u.z*c+w.z*q];}));}
  for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const m=(k+1)%n;quad(v,R[i][k],R[i][m],R[i+1][m],R[i+1][k]);}for(const [E,f] of [[R[0],0],[R[R.length-1],1]])for(let k=1;k<n-1;k++)f?v.push(...E[0],...E[k],...E[k+1]):v.push(...E[0],...E[k+1],...E[k]);return flat(v);};
/* a booth open to the pavement (+z): four posts, etched panes low down, a lit header, and a real telephone on the back wall */
export function phoneBooth(put,lit){const AL=0x6c7278,BL=0x1c3f78,DK=0x17191c;
  const L=[[0,0.03,0,0.94,0.06,0.94],[0,2.29,0,0.96,0.05,0.96]];for(const x of [-1,1]){for(const z of [-1,1])L.push([x*0.43,1.03,z*0.43,0.05,1.96,0.05]);for(const y of [0.14,0.78,1.99])L.push([x*0.43,y,0,0.035,0.05,0.82]);}for(const y of [0.14,0.78,1.99])L.push([0,y,-0.43,0.82,0.05,0.035]);
  put(boxesK('phf',L),0,0,0,0,1,1,1,AL);put(boxesK('phh',[[0,2.13,0,0.94,0.27,0.94]]),0,0,0,0,1,1,1,BL);
  /* the etched panes below the rail, with the clear stripes that keep birds and people from walking into them */{const P=[];for(let i=0;i<5;i++){const y=0.23+i*0.112;P.push([0,y,-0.43,0.80,0.075,0.008]);for(const x of [-1,1])P.push([x*0.43,y,0,0.008,0.075,0.80]);}put(boxesK('phe',P),0,0,0,0,1,1,1,0x7d939f);}
  put(boxesK('phb',[[0,1.36,-0.385,0.46,0.86,0.05],[0,0.885,-0.27,0.52,0.03,0.28]]),0,0,0,0,1,1,1,0x5c6268);/* the back plate and the shelf */
  put(boxesK('pht',[[0.04,1.40,-0.31,0.24,0.50,0.12],[0.04,1.105,-0.30,0.18,0.07,0.13]]),0,0,0,0,1,1,1,DK);/* the telephone and its coin tray */
  {const K=[];for(let a=0;a<3;a++)for(let b=0;b<4;b++)K.push([0.005+a*0.036,1.44-b*0.034,-0.246,0.026,0.024,0.012]);K.push([0.10,1.60,-0.246,0.05,0.012,0.008],[0.04,1.105,-0.232,0.10,0.045,0.006]);put(boxesK('phk',K),0,0,0,0,1,1,1,0xc8ccd0);}
  put(boxesK('phs',[[0.02,1.57,-0.247,0.10,0.045,0.008]]),0,0,0,0,1,1,1,0x9fc7a8);
  put(keep('phr',()=>pipe([[-0.125,1.565,-0.245],[-0.125,1.55,-0.285],[-0.125,1.50,-0.293],[-0.125,1.36,-0.293],[-0.125,1.31,-0.285],[-0.125,1.295,-0.245]],0.023)),0,0,0,0,1,1,1,DK);/* the handset on its hook */
  put(keep('phc',()=>{const Q=[];for(let i=0;i<=16;i++){const t=i/16;Q.push([-0.125+t*0.10,1.30-0.36*Math.sin(t*PI)*(1-0.25*t)-t*0.12,-0.27+0.03*Math.sin(t*PI)]);}return pipe(Q,0.007,5);}),0,0,0,0,1,1,1,0x9aa0a6);/* its steel cord */
  /* TÉLÉPHONE would be the phone company's sign: ours is a white handset on the header, on all four sides */for(let k=0;k<4;k++){const a=k*PI/2,c=Math.cos(a),n=Math.sin(a);lit(keep('phi',()=>pipe([[-0.13,0.035,0.012],[-0.12,-0.02,0.012],[-0.075,-0.035,0.012],[0.075,-0.035,0.012],[0.12,-0.02,0.012],[0.13,0.035,0.012]],0.021,6)),n*0.473,2.135,c*0.473,a);}}
/* a recycling bin on wheels: a tapered body, a lid that slopes to the front, a slot, three white arrows */
export function recycleBin(put){const B=0x0e3a6c;put(keep('rcb',()=>{const v=[];const A=ring(0.235,0.23,0.05),C=ring(0.285,0.285,0.05),D=ring(0.305,0.305,0.05);wall(v,A,0.07,C,0.93);wall(v,C,0.93,D,0.935);wall(v,D,0.935,D,0.985);return flat(v);}),0,0,0,0,1,1,1,B);
  put(keep('rcl',()=>{const v=[],A=ring(0.31,0.31,0.05),y=z=>1.06-z*0.16;for(let i=0;i<8;i++){const j=(i+1)%8;quad(v,[A[i][0],0.985,A[i][1]],[A[j][0],0.985,A[j][1]],[A[j][0]*0.94,y(A[j][1]),A[j][1]*0.94],[A[i][0]*0.94,y(A[i][1]),A[i][1]*0.94]);}for(let i=1;i<7;i++)for(const q of [0,i,i+1])v.push(A[q][0]*0.94,y(A[q][1]),A[q][1]*0.94);return flat(v);}),0,0,0,0,1,1,1,0x0c2f57);
  put(boxesK('rcs',[[0,0.80,0.283,0.34,0.075,0.012]]),0,0,0,0,1,1,1,0x0c0e10);put(keep('rcw',()=>pipe([[-0.27,0.09,-0.21],[0.27,0.09,-0.21]],0.09,14)),0,0,0,0,1,1,1,0x141517);
  put(keep('rca',()=>{const v=[];for(let k=0;k<3;k++){const a0=k*2*PI/3+0.35,n=5,ro=0.105,ri=0.07,P=(r,a)=>{const y=0.50+Math.sin(a)*r;return [Math.cos(a)*r,y,0.262+(y-0.5)*0.064];};for(let i=0;i<n;i++){const a=a0+i/n*1.35,b=a0+(i+1)/n*1.35;quad(v,P(ri,a),P(ro,a),P(ro,b),P(ri,b));}const e=a0+1.35;v.push(...P(0.055,e),...P(0.12,e),...P(0.0875,e+0.42));}return flat(v);}),0,0,0,0,1,1,1,0xe8eef2);}
/* a bike station's post: a slab that leans back at the screen, a red cap, a card reader and a map panel behind */
export function bikePost(put){put(keep('bpb',()=>{const v=[],A=ring(0.25,0.15,0.03),B=ring(0.25,0.10,0.03);wall(v,ring(0.30,0.20,0.02),0,ring(0.30,0.20,0.02),0.05);top(v,ring(0.30,0.20,0.02),0.05);wall(v,A,0.05,A,0.92);wall(v,A,0.92,B.map(([x,z])=>[x,z-0.05]),1.50);return flat(v);}),0,0,0,0,1,1,1,0x24262a);
  put(keep('bpc',()=>{const v=[],A=ring(0.28,0.15,0.04).map(([x,z])=>[x,z-0.04]);wall(v,A,1.50,A,1.56);top(v,A,1.56);return flat(v);}),0,0,0,0,1,1,1,0xc01c24);
  put(boxesK('bpr',[[0.13,0.86,0.156,0.11,0.13,0.02],[-0.10,0.86,0.156,0.17,0.05,0.012]]),0,0,0,0,1,1,1,0x70767c);put(boxesK('bps',[[0,0.30,0.152,0.40,0.28,0.006]]),0,0,0,0,1,1,1,0xc01c24);}
/* a drinking fountain: a flared stem in green iron, a bowl, a bent spout and a step for the small ones; and a bowl by the ground for dogs */
export function fountain(put){const G0=0x1b332c;put(keep('fos',()=>turned([[0.27,0],[0.27,0.05],[0.20,0.09],[0.12,0.16],[0.095,0.40],[0.10,0.62],[0.15,0.74],[0.25,0.82],[0.285,0.90],[0.285,0.935],[0.26,0.94],[0.235,0.90],[0.12,0.865],[0,0.86]],22)),0,0,0,0,1,1,1,G0);
  put(keep('fop',()=>pipe([[0,0.87,-0.19],[0,1.00,-0.19],[0,1.045,-0.17],[0,1.05,-0.13],[0,1.03,-0.10]],0.016)),0,0,0,0,1,1,1,0xb8bdc0);put(keep('fob',()=>turned([[0.03,0.10],[0.10,0.12],[0.15,0.19],[0.155,0.205],[0.135,0.205],[0.09,0.155],[0,0.15]],16)),0,0,0.30,0,1,1,1,0x8d9296);}
/* a wooden utility pole (2026-12-25): it tapers, carries two braced arms with bell insulators, a transformer on every third one, steel steps, a tin
   number plate, and the ground wire in its wooden strip */
export function utilityPole(put,seed,lean){const WD=0x3a2c20,ST=0x5c6166,PO=0xb9b6a4;
  put(keep('upw',()=>turned([[0.165,-0.1],[0.145,4],[0.118,9.3],[0.09,9.5],[0,9.52]],9)),0,0,0,0,1,1,1,WD);
  put(boxesK('upa',[[0,8.72,0.13,2.0,0.115,0.09],[0,7.72,0.13,1.3,0.10,0.08]]),0,0,0,0,1,1,1,0x33271c);
  put(keep('upb',()=>{const v=[];for(const q of [-1,1]){const A=[q*0.62,8.69,0.18],B=[0.0,8.18,0.17],d=0.022;quad(v,[A[0],A[1]-d,A[2]],[A[0],A[1]+d,A[2]],[B[0],B[1]+d,B[2]],[B[0],B[1]-d,B[2]]);quad(v,[B[0],B[1]-d,B[2]],[B[0],B[1]+d,B[2]],[A[0],A[1]+d,A[2]],[A[0],A[1]-d,A[2]]);}return flat(v);}),0,0,0,0,1,1,1,ST);
  const I=()=>keep('upi',()=>turned([[0.016,0],[0.018,0.07],[0.06,0.085],[0.036,0.13],[0.045,0.155],[0,0.215]],6));
  for(const x of [-0.92,-0.34,0.34,0.92])put(I(),x,8.775,0.13,0,1,1,1,PO);if(lean)return;for(const x of [-0.56,0.56])put(I(),x,7.77,0.13,0,0.8,0.8,0.8,PO);put(I(),0,9.51,0,0,1.1,1.1,1.1,PO);
  put(boxesK('upp',Array.from({length:9},(_,i)=>[(i%2?1:-1)*0.19,3.2+i*0.42,0,0.14,0.02,0.02]).concat([[0,6.55,0,0.30,0.05,0.30],[0,8.5,0,0.27,0.05,0.27]])),0,0,0,0,1,1,1,ST);
  put(boxesK('upn',[[0,1.75,0.152,0.10,0.16,0.012]]),0,0,0,0,1,1,1,0xc9ccc4);put(boxesK('upg',[[0.10,1.3,0.115,0.045,2.6,0.03]]),0,0,0,0,1,1,1,0x5a4736);
  if(seed%3===0){put(keep('upt',()=>turned([[0,6.45],[0.21,6.46],[0.235,6.52],[0.235,7.22],[0.25,7.23],[0.25,7.27],[0.17,7.33],[0,7.35]],20)),0,0,-0.42,0,1,1,1,0x7c8488);put(boxesK('upk',[[0,6.68,-0.18,0.10,0.05,0.16],[0,7.08,-0.18,0.10,0.05,0.16]]),0,0,0,0,1,1,1,ST);
    for(const x of [-0.09,0.09])put(I(),x,7.32,-0.42,0,0.9,0.9,0.9,0x6a3a22);put(keep('upc',()=>pipe([[-0.09,7.50,-0.42],[-0.16,7.75,-0.30],[-0.30,8.2,-0.05],[-0.34,8.75,0.10]],0.009,5)),0,0,0,0,1,1,1,0x15171a);put(keep('upd',()=>pipe([[0.09,7.50,-0.42],[0.18,7.70,-0.26],[0.30,8.2,0.0],[0.34,8.75,0.10]],0.009,5)),0,0,0,0,1,1,1,0x15171a);}}
