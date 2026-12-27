// ============================================================================
//  MIKO - what the thirty market huts of the promenade sell (2026-12-25, the owner: "scan around and update everything that is low rez. even small
//  overlooked things" and "really make every corner alive and intentional"). They all had the same coloured boxes on the shelves. Now each
//  trade has its own goods: two shelves at the back, the counter in front, and for some a rail of hanging things under the roof.
//  world.js buildKiosks calls goods(i, put, seed); put draws into the town's prop batch, so nothing here is a draw call of its own.
//    put(geo, along, across, y, sizeAcross, height, sizeAlong, colour, {ra, rz, rx, glow})
// ============================================================================
import {THREE,PI,BOXB,CYLB,CONEB} from './core.js';

const lathe=(pts,n=14)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n);
/* every shape is one unit high or wide, its foot at y 0 */
const VASE=lathe([[0.001,0],[0.26,0],[0.40,0.18],[0.44,0.38],[0.32,0.62],[0.17,0.78],[0.17,0.90],[0.25,1]]),JUG=lathe([[0.001,0],[0.36,0],[0.46,0.30],[0.42,0.58],[0.26,0.80],[0.30,1]]),
  BOWL=lathe([[0.001,0],[0.22,0],[0.24,0.10],[0.40,0.45],[0.5,1],[0.46,1],[0.34,0.45],[0.001,0.22]]),PLATE=lathe([[0.001,0],[0.28,0],[0.5,1],[0.48,1.1],[0.27,0.35],[0.001,0.35]],18),
  JAR=lathe([[0.001,0],[0.46,0],[0.5,0.06],[0.5,0.74],[0.40,0.86],[0.40,0.9]],12),LID=lathe([[0.001,1],[0.44,1],[0.46,0.86],[0.46,0]],12),BOTTLE=lathe([[0.001,0],[0.46,0],[0.5,0.05],[0.5,0.56],[0.20,0.76],[0.17,0.96],[0.22,0.97],[0.22,1],[0.001,1]],12),
  HAT=lathe([[0.5,0.08],[0.46,0.02],[0.29,0.08],[0.28,0.62],[0.22,0.94],[0.001,0.90]],18),DROP=lathe([[0.001,1],[0.30,0.62],[0.5,0.30],[0.34,0.06],[0.001,0]],10),ROUND=new THREE.CylinderGeometry(0.5,0.5,1,20).translate(0,0.5,0),
  BALL=new THREE.IcosahedronGeometry(0.5,2),LOAF=new THREE.SphereGeometry(0.5,12,7,0,PI*2,0,PI*0.5),HOOP=new THREE.TorusGeometry(0.44,0.06,5,16),WEDGE=(()=>{const O=[[0,0]];for(let i=0;i<=5;i++)O.push([Math.sin(i*0.15),Math.cos(i*0.15)]);const P=[],n=O.length,t=(...v)=>{for(const q of v)P.push(q[0][0],q[1],q[0][1]);};for(let i=1;i+1<n;i++){t([O[0],1],[O[i+1],1],[O[i],1]);t([O[0],1],[O[i],1],[O[i+1],1]);}for(let i=0;i<n;i++){const a=O[i],b=O[(i+1)%n];t([a,0],[b,0],[b,1]);t([a,0],[b,1],[a,1]);t([a,0],[b,1],[b,0]);t([a,0],[a,1],[b,1]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(Array.from({length:P.length/3},(_,i)=>i));g.computeVertexNormals();return g;})();/* a cut of cheese, its two cut faces closed */
const hue=(L,r)=>L[Math.floor(r()*L.length)];

/* one thing each: P = put, (a, c, y) where it stands, r the hut's own dice. Every one returns how much shelf it takes */
const T={
  cheese:(P,a,c,y,r)=>{const d=0.24+r()*0.08,h=0.09+r()*0.05,rind=hue([0xe8b23a,0xf0e2b8,0xc86a2a,0xe9d9a4],r);P(ROUND,a,c,y,d,h,d,rind);if(r()<0.6)P(ROUND,a,c,y+h,d*0.8,h*0.9,d*0.8,hue([0xf4ecd2,0xd8a040],r));P(BOXB,a,c+d*0.42,y,0.01,0.07,0.09,0xfaf6ea);return d+0.03;},
  wedge:(P,a,c,y,r)=>{P(BOXB,a,c,y,0.2,0.015,0.24,0x8a6238);P(WEDGE,a-0.07,c-0.08,y+0.015,0.17,0.09,0.17,hue([0xf2c94a,0xf4e6b0],r),{ra:r()*0.5});return 0.27;},
  jar:col=>(P,a,c,y,r)=>{const h=0.13+r()*0.04;P(JAR,a,c,y,0.095,h,0.095,hue(col,r));P(LID,a,c,y+h*0.88,0.09,0.028,0.09,hue([0xd8b04a,0xf4efe2,0xb83a2a],r));P(BOXB,a,c+0.047,y+0.03,0.004,0.05,0.055,0xf7f0dc);return 0.115;},
  bottle:col=>(P,a,c,y,r)=>{const h=0.26+r()*0.05;P(BOTTLE,a,c,y,0.08,h,0.08,hue(col,r));P(BOXB,a,c+0.04,y+0.06,0.004,0.07,0.05,0xf4ead0);return 0.10;},
  can:(P,a,c,y,r)=>{P(ROUND,a,c,y,0.09,0.12,0.09,0xf3ead2);P(ROUND,a,c,y+0.035,0.092,0.05,0.092,0xa8321f);P(ROUND,a,c,y+0.12,0.092,0.008,0.092,0xc9ccd0);if(r()<0.7){P(ROUND,a,c,y+0.13,0.09,0.12,0.09,0xf3ead2);P(ROUND,a,c,y+0.165,0.092,0.05,0.092,0x2e5a34);}return 0.105;},
  choc:(P,a,c,y,r)=>{P(BOXB,a,c,y,0.24,0.03,0.30,hue([0x5a1f2a,0xc9a24a,0x2a4a4a],r));for(let i=0;i<5;i++)for(let j=0;j<3;j++)P(LOAF,a-0.11+i*0.055,c-0.07+j*0.07,y+0.03,0.045,0.05,0.042,hue([0x4a2614,0x6b3a1e,0xf0dfc0,0x2e160c],r));return 0.33;},
  bar:(P,a,c,y,r)=>{const col=hue([0xa8321f,0x2e5a4a,0xd8a83a,0x3a2a5a],r);for(let i=0;i<3;i++)P(BOXB,a+(r()-0.5)*0.01,c,y+i*0.022,0.10,0.02,0.18,col);return 0.20;},
  candle:(P,a,c,y,r)=>{const h=0.08+r()*0.16,d=0.055+r()*0.03;P(ROUND,a,c,y,d,h,d,hue([0xf4ecd8,0xe7b98a,0xb8485a,0x7f9a7a,0xe0c05a],r));P(CYLB,a,c,y+h,0.003,0.015,0.003,0x2a2018);P(DROP,a,c,y+h+0.012,0.018,0.04,0.018,0xffc060,{glow:2.6});return d+0.035;},
  soap:(P,a,c,y,r)=>{const col=hue([0xe9c7d0,0xc7dcc0,0xf1e3b4,0xc6cfe6,0xe6d5bd],r);for(let i=0;i<3;i++)for(let j=0;j<2-(i>1?1:0);j++)P(BOXB,a+(j-0.5*(i>1?0:1))*0.085,c+(r()-0.5)*0.01,y+i*0.04,0.11,0.036,0.075,col,{ra:(r()-0.5)*0.15});return 0.19;},
  bowl:cols=>(P,a,c,y,r)=>{const col=hue(cols,r),n=1+Math.floor(r()*3);for(let i=0;i<n;i++)P(BOWL,a,c,y+i*0.028,0.19,0.085,0.19,col);return 0.21;},
  vase:cols=>(P,a,c,y,r)=>{const h=0.20+r()*0.11;P(r()<0.5?VASE:JUG,a,c,y,0.17,h,0.17,hue(cols,r));return 0.17;},
  plate:cols=>(P,a,c,y,r)=>{const col=hue(cols,r);P(PLATE,a,c-0.09,y+0.12,0.24,0.02,0.24,col,{up:1});return 0.255;},
  mug:cols=>(P,a,c,y,r)=>{const col=hue(cols,r);P(ROUND,a,c,y,0.08,0.09,0.08,col);P(HOOP,a+0.045,c,y+0.045,0.055,0.055,0.055,col,{ra:PI/2});return 0.125;},
  yarn:cols=>(P,a,c,y,r)=>{const col=hue(cols,r);P(BALL,a,c,y+0.06,0.13,0.12,0.13,col);for(let i=0;i<3;i++)P(HOOP,a,c,y+0.06,0.143,0.143,0.10,col,{ra:i*1.05,rx:0.5});return 0.145;},
  knit:cols=>(P,a,c,y,r)=>{for(let i=0;i<3+Math.floor(r()*2);i++){const col=hue(cols,r);P(BOXB,a+(r()-0.5)*0.015,c,y+i*0.05,0.24,0.046,0.27,col);P(BOXB,a,c+0.121,y+i*0.05+0.017,0.003,0.010,0.26,0xf4ead8);}return 0.30;},
  bag:cols=>(P,a,c,y,r)=>{const col=hue(cols,r);P(BOXB,a,c,y,0.09,0.17,0.12,col);P(BOXB,a,c,y+0.17,0.03,0.035,0.12,col);P(BOXB,a,c+0.046,y+0.05,0.003,0.07,0.08,0xf4ead0);return 0.14;},
  flowers:(P,a,c,y,r)=>{P(JAR,a,c,y,0.17,0.20,0.17,hue([0x8fa0a6,0x5d6f64,0xd9d4c4],r));const col=hue([0xe0526a,0xf2c23a,0xf4f0e6,0xb07ad8,0xf08a4a],r);for(let i=0;i<15;i++){const q=i*2.4,rr=0.02+0.075*Math.sqrt(i/15),h=0.24+r()*0.10+(1-i/15)*0.05;P(CONEB,a+Math.cos(q)*rr*1.3,c+Math.sin(q)*rr*1.3,y+0.12,0.012,h-0.12,0.012,0x3f6a2e);P(BALL,a+Math.cos(q)*rr*1.7,c+Math.sin(q)*rr*1.7,y+h,0.055,0.038,0.055,i%5===4?0x5f8a3a:col);}return 0.22;},
  jewel:(P,a,c,y,r)=>{P(BOXB,a,c,y,0.18,0.03,0.22,0x231c2c);P(CONEB,a,c-0.03,y+0.03,0.055,0.17,0.055,0x2d2438);P(HOOP,a,c-0.012,y+0.10,0.10,0.12,0.10,hue([0xd8b04a,0xcfd4da],r),{ra:PI/2});P(BALL,a,c+0.034,y+0.058,0.02,0.024,0.02,hue([0x3fb0c8,0xc83a5a,0x4aa870],r),{glow:0.8});return 0.25;},
  spice:(P,a,c,y,r)=>{const col=hue([0xc8641e,0xd8a01e,0x8a2a1a,0x7a8a3a,0xb8481e,0xe0c060],r);P(ROUND,a,c,y,0.19,0.07,0.19,0x8a6844);P(CONEB,a,c,y+0.06,0.085,0.085,0.085,col);P(BOXB,a+0.03,c+0.10,y+0.05,0.004,0.05,0.06,0xf4ead0);return 0.21;},
  books:(P,a,c,y,r)=>{let d=0;for(let i=0;i<8;i++){const w=0.022+r()*0.026,h=0.20+r()*0.08;P(BOXB,a-0.13+d+w/2,c,y,0.15,h,w*0.94,hue([0x6a2420,0x24402f,0x2a3352,0xb89a5a,0x4a3a2c,0x7a5a3a,0xd9cdb0],r));if(r()<0.6)P(BOXB,a-0.13+d+w/2,c+0.076,y+h*0.7,0.002,0.02,w*0.8,0xd8b660);d+=w;}return d+0.03;},
  sweets:(P,a,c,y,r)=>{P(JAR,a,c,y,0.15,0.22,0.15,0xdfe9ea);const p=hue([[0xe23a5a,0xf4f0f0],[0x4ab0d8,0xf4e05a],[0x8ac84a,0xf08ab0],[0xf28a2a,0xf4d23a]],r);for(let i=0;i<18;i++){const q=i*2.4;P(BALL,a+Math.cos(q)*0.055,c+Math.sin(q)*0.055,y+0.03+(i%6)*0.024,0.044,0.036,0.044,p[i%2]);}P(LID,a,c,y+0.20,0.14,0.04,0.14,0xc9a24a);return 0.175;},
  loaf:(P,a,c,y,r)=>{const t=r();if(t<0.45){P(LOAF,a,c,y,0.17,0.20,0.27,0xb8743a);for(let i=-1;i<2;i++)P(BOXB,a+i*0.06,c,y+0.088,0.11,0.012,0.014,0xeccb94,{ra:0.5});return 0.29;}P(LOAF,a,c,y,0.24,0.24,0.24,0xa8622e);P(BOXB,a,c,y+0.113,0.16,0.01,0.014,0xecd2a2,{ra:0.4});P(BOXB,a,c,y+0.113,0.16,0.01,0.014,0xecd2a2,{ra:1.97});return 0.26;},
  baguettes:(P,a,c,y,r)=>{P(ROUND,a,c,y,0.22,0.20,0.22,0x9a7444);P(HOOP,a,c,y+0.20,0.25,0.25,0.25,0x7a5830,{flat:1});for(let i=0;i<7;i++){const q=i*0.9;P(ROUND,a+Math.cos(q)*0.06,c+Math.sin(q)*0.05,y+0.05,0.05,0.40+r()*0.05,0.05,i%2?0xc98a44:0xb8763a,{rx:Math.cos(q)*0.14});}return 0.27;},
  croissant:(P,a,c,y,r)=>{P(BOXB,a,c,y,0.24,0.02,0.32,0xd8ccb4);for(let i=0;i<4;i++)for(let j=0;j<2;j++)P(LOAF,a-0.11+i*0.073,c-0.05+j*0.10,y+0.02,0.09,0.10,0.06,hue([0xc88438,0xd89a4a],r),{ra:0.4});return 0.35;},
  tin:(P,a,c,y,r)=>{const col=hue([0x2a5a4a,0x7a2a30,0x24405a,0xd0a24a,0x4a3560],r);P(ROUND,a,c,y,0.115,0.15,0.115,col);P(ROUND,a,c,y+0.045,0.117,0.055,0.117,0xf0e4c6);P(ROUND,a,c,y+0.15,0.121,0.026,0.121,col);return 0.14;},
  glass:(P,a,c,y,r)=>{const w=0.24,h=0.30,L=[0xe04a4a,0x3a8ae0,0xf2c83a,0x3ab070,0xa05ad8,0xf08a3a];P(BOXB,a,c-0.08,y,0.02,h,w,0x24262a);for(let i=0;i<3;i++)for(let j=0;j<4;j++)P(BOXB,a-w/2+0.044+i*0.076,c-0.068,y+0.014+j*0.07,0.008,0.06,0.064,hue(L,r),{glow:1.0});return w+0.05;},
  herbs:(P,a,c,y,r)=>{P(ROUND,a,c,y,0.11,0.10,0.11,0xb5673c);for(let i=0;i<14;i++){const q=i*2.4,rr=0.012+0.035*Math.sqrt(i/14);P(CONEB,a+Math.cos(q)*rr,c+Math.sin(q)*rr,y+0.09,0.018,0.10+r()*0.06,0.018,hue([0x4f7f3a,0x6d9a4a,0x8aa870],r),{rx:Math.cos(q)*0.35,rz:Math.sin(q)*0.35});}return 0.145;},
  toy:(P,a,c,y,r)=>{const t=r(),w=hue([0xd8a868,0xc83a30,0x2f6fa8,0xe0b23a,0x4a8a4a],r);if(t<0.4){P(BOXB,a,c,y+0.035,0.09,0.055,0.22,w);P(BOXB,a-0.02,c,y+0.09,0.08,0.05,0.10,0xe7cfa0);for(const s of [-1,1])for(const e of [-1,1])P(BALL,a+e*0.065,c+s*0.05,y+0.032,0.018,0.062,0.062,0x3a2a1c);return 0.25;}if(t<0.72){for(let i=0;i<3;i++)P(BOXB,a+(i%2?0.01:-0.008),c,y+i*0.072,0.07,0.07,0.07,[0xc83a30,0xe0b23a,0x2f6fa8][i],{ra:i*0.4});return 0.12;}P(LOAF,a,c,y+0.02,0.09,0.13,0.17,0xe8b84a);P(BALL,a+0.055,c,y+0.125,0.07,0.07,0.07,0xe8b84a);P(CONEB,a+0.085,c,y+0.12,0.014,0.03,0.014,0xd8642a);return 0.20;},
  hat:cols=>(P,a,c,y,r)=>{const col=hue(cols,r);P(HAT,a,c,y,0.30,0.16,0.30,col);P(ROUND,a,c,y+0.022,0.178,0.035,0.178,hue([0x2a2422,0xa8322a,0xf0e6d0],r));return 0.33;},
  crepe:(P,a,c,y,r)=>{P(ROUND,a,c,y,0.36,0.09,0.36,0x2a2c30);P(ROUND,a,c,y+0.09,0.33,0.012,0.33,0xe8c27a);P(ROUND,a+0.02,c,y+0.10,0.12,0.012,0.12,0x5a3018);return 0.42;},
  fold:(P,a,c,y,r)=>{P(PLATE,a,c,y,0.22,0.02,0.22,0xf6f2ea);P(WEDGE,a-0.05,c-0.06,y+0.02,0.15,0.028,0.15,0xe2b262);P(BALL,a+0.01,c-0.01,y+0.055,0.03,0.03,0.03,0xc8283a);return 0.25;},
  taffy:(P,a,c,y,r)=>{P(BOXB,a,c,y,0.34,0.08,0.62,0x9aa3a8);P(BOXB,a,c,y+0.07,0.32,0.03,0.60,0xf6fafc);for(let i=0;i<7;i++){P(BOXB,a-0.25+i*0.083,c+0.02,y+0.10,0.17,0.012,0.028,0xb8641c);P(BOXB,a-0.25+i*0.083,c+0.13,y+0.104,0.12,0.007,0.010,0xe8d2a6);}return 0.66;},
  sausage:(P,a,c,y,r)=>{P(BOXB,a,c,y,0.20,0.02,0.26,0x8a6238);P(BALL,a,c,y+0.055,0.075,0.07,0.21,0x7a2f22);for(let i=0;i<3;i++)P(BALL,a+0.09-i*0.022,c+0.065,y+0.035,0.055,0.05,0.012,0xb8604a);return 0.29;},
  print:(P,a,c,y,r)=>{const w=0.20+r()*0.08,h=0.26+r()*0.06;P(BOXB,a,c-0.08,y,0.018,h,w,hue([0x2a1d14,0xb8925a,0x1f2023],r));P(BOXB,a,c-0.069,y+0.022,0.004,h-0.044,w-0.044,0xf6f1e4);for(let i=0;i<4;i++)P(BOXB,a+(r()-0.5)*w*0.4,c-0.066,y+0.05+r()*(h-0.13),0.002,0.02+r()*0.05,0.03+r()*w*0.35,hue([0x2c3440,0x5a6470,0x8a5a3a,0x9aa7ae],r));return w+0.035;},
  card:(P,a,c,y,r)=>{P(BOXB,a,c-0.02,y,0.05,0.30,0.30,0x6a4a30);for(let i=0;i<3;i++)for(let j=0;j<3;j++){P(BOXB,a-0.095+i*0.095,c+0.012,y+0.02+j*0.092,0.004,0.074,0.084,0xf8f4ea);P(BOXB,a-0.095+i*0.095,c+0.016,y+0.044+j*0.092,0.002,0.044,0.074,hue([0x4a90c8,0xe0a050,0x5a8a4a,0xc85a4a,0x7a6ab0],r));}return 0.33;},
  lantern:(P,a,c,y,r)=>{const m=hue([0x2a2c30,0x8a6a34,0x6a2a24],r),h=0.20+r()*0.07;P(BOXB,a,c,y,0.13,0.018,0.13,m);P(BOXB,a,c,y+0.02,0.09,h-0.04,0.09,0xffc878,{glow:1.7});for(const s of [-1,1])for(const e of [-1,1])P(BOXB,a+s*0.056,c+e*0.056,y,0.012,h,0.012,m);P(CONEB,a,c,y+h,0.10,0.07,0.10,m,{ra:PI/6});P(HOOP,a,c,y+h+0.085,0.055,0.055,0.055,m);return 0.18;},
  basket:(P,a,c,y,r)=>{const col=hue([0xb8854a,0x9a6a3a,0xcfa468],r),h=0.12+r()*0.06;P(BOWL,a,c,y,0.27,h,0.22,col);for(let i=1;i<4;i++)P(HOOP,a,c,y+h*(0.25*i+0.05),0.17+i*0.03,0.14+i*0.026,0.20,i%2?0x7a5228:col,{flat:1});P(HOOP,a,c,y+h,0.24,0.30,0.24,0x7a5228);return 0.29;},
  cup:(P,a,c,y,r)=>{for(let i=0;i<4;i++)P(ROUND,a,c,y+i*0.03,0.08+i*0.002,0.085,0.08+i*0.002,0xf4efe6);P(ROUND,a,c,y+0.03,0.086,0.05,0.086,0x7a4a2a);return 0.105;},
  machine:(P,a,c,y)=>{P(BOXB,a,c,y,0.32,0.34,0.52,0xc9cdd2);P(BOXB,a,c,y+0.34,0.34,0.03,0.54,0x26282c);P(BOXB,a,c+0.15,y+0.21,0.08,0.06,0.42,0x26282c);for(const s of [-0.12,0.12])P(ROUND,a+s,c+0.18,y+0.15,0.05,0.06,0.05,0x8a8e94);for(let i=0;i<5;i++)P(ROUND,a-0.18+i*0.09,c,y+0.37,0.065,0.06,0.065,0xf6f2ea);return 0.6;}
};
const CER=[0x3f7f9a,0xe7dcc6,0x2f5a5a,0xc9854a,0xf2efe6],TERRA=[0xb5623a,0x9a4c2c,0xc98a5a,0x6a3c28,0xd8b48a],WOOL=[0xc8453a,0xe8dcc4,0x3a5a7a,0xd8a83a,0x5a7a5a,0x8a5a7a],FELT=[0x3a2f2a,0x7a5a3a,0x5a2a2a,0x2f3a4a,0xb8a07a];
/* upper shelf, lower shelf, counter, and what hangs from the rail */
const SHOP=[
  [[T.cheese],[T.cheese,T.wedge],[T.wedge,T.cheese]],[[T.can],[T.bottle([0xa8541a,0xc8741e]),T.can],[T.can,T.bottle([0xb8621c]),T.taffy]],[[T.bar],[T.choc,T.bar],[T.choc]],[[T.candle],[T.candle],[T.candle,T.jar([0xf0dcc0,0xd8a0a8])]],
  [[T.soap],[T.soap,T.bottle([0xd8c890,0xa8c8b0])],[T.soap]],[[T.plate(CER)],[T.bowl(CER),T.mug(CER)],[T.bowl(CER),T.vase(CER),T.mug(CER)]],[[T.knit(WOOL)],[T.knit(WOOL)],[T.knit(WOOL),T.hat([0xc8453a,0xe8dcc4,0x3a5a7a])],'scarf'],[[T.bag([0x4a2e1c,0x7a4a28,0x2a2c30])],[T.mug([0xf4efe6,0x7a4a2a]),T.bag([0x4a2e1c])],[T.machine,T.cup,T.croissant]],
  [[T.flowers],[T.flowers],[T.flowers]],[[T.jewel],[T.jewel],[T.jewel]],[[T.jar([0xe0962a,0xc8741e,0xf0c050])],[T.jar([0xe0962a,0xb8601a]),T.candle],[T.jar([0xe8a83a]),T.wedge]],[[T.jar([0xc8641e,0xd8a01e,0x8a2a1a,0x7a8a3a])],[T.jar([0xb8481e,0xe0c060,0x5a4a2a])],[T.spice],'chili'],
  [[T.books],[T.books],[T.books,T.print]],[[T.sweets],[T.sweets],[T.sweets,T.choc]],[[T.loaf],[T.loaf],[T.baguettes,T.croissant,T.loaf]],[[T.tin],[T.tin],[T.tin,T.mug(CER),T.bag([0x2a5a4a,0x7a2a30])]],
  [[T.glass],[T.glass],[T.glass,T.lantern]],[[T.bottle([0xd8a040,0xb8501e,0xe8c878])],[T.bottle([0xd8a040,0xa83a2a])],[T.bottle([0xd8a040]),T.basket,T.mug([0xe8d0a0])]],[[T.vase(TERRA)],[T.bowl(TERRA),T.vase(TERRA)],[T.vase(TERRA),T.bowl(TERRA)]],[[T.yarn(WOOL)],[T.yarn(WOOL),T.knit([0xd8cdb8,0x8a8276])],[T.yarn(WOOL),T.basket],'scarf'],
  [[T.card],[T.card],[T.card,T.print]],[[T.jar([0x6d7f4a,0x9a8a4a,0x7a5a6a])],[T.herbs],[T.herbs,T.spice],'herb'],[[T.toy],[T.toy],[T.toy]],[[T.hat(FELT)],[T.hat(FELT)],[T.hat(FELT)]],
  [[T.jar([0x5a3018,0xc8283a,0xe0962a])],[T.jar([0xc8283a,0xd8a01e]),T.mug([0xf4efe6])],[T.crepe,T.fold]],[[T.can],[T.can],[T.taffy]],[[T.jar([0x8a5a3a,0xc87a5a])],[T.sausage],[T.sausage,T.wedge],'sausage'],[[T.print],[T.print],[T.print]],[[T.lantern],[T.lantern],[T.lantern],'lamp'],[[T.basket],[T.basket],[T.basket,T.yarn([0xd8cdb8])]]];
const HANG={
  scarf:(P,a,y,r)=>{const c=hue(WOOL,r);P(BOXB,a,0,y-0.62,0.03,0.62,0.13,c);for(let i=0;i<4;i++)P(BOXB,a,0,y-0.56+i*0.13,0.034,0.03,0.134,hue(WOOL,r));for(let i=0;i<5;i++)P(BOXB,a-0.052+i*0.026,0,y-0.68,0.006,0.07,0.008,c);return 0.36;},
  chili:(P,a,y,r)=>{for(let i=0;i<14;i++){const q=i*2.4;P(CONEB,a+Math.cos(q)*0.03,Math.sin(q)*0.03,y-0.05-i*0.028,0.014,0.09,0.014,0xb8281c,{rx:PI-0.5*Math.cos(q),rz:0.5*Math.sin(q)});}return 0.42;},
  herb:(P,a,y,r)=>{const c=hue([0x6d8a4a,0x8a9a6a,0x9a7fb8],r);for(let i=0;i<9;i++)P(CONEB,a+(r()-0.5)*0.02,(r()-0.5)*0.02,y-0.04,0.022,0.30+r()*0.06,0.022,c,{rx:PI+(r()-0.5)*0.5,rz:(r()-0.5)*0.5});P(ROUND,a,0,y-0.09,0.035,0.02,0.035,0xd8c090);return 0.30;},
  sausage:(P,a,y,r)=>{const n=2+Math.floor(r()*2);for(let i=0;i<n;i++){P(BALL,a,0,y-0.12-i*0.19,0.065,0.18,0.065,hue([0x7a2f22,0x8a4028,0x5a2418],r));}return 0.24;},
  lamp:(P,a,y,r)=>{T.lantern(P,a,0,y-0.36,r);return 0.52;}
};

/* fill one hut. i: the trade (KIOSK_NAMES), seed: its own dice, so the rest of the town's dice are left alone */
export function goods(i,put,seed){let s=(seed*7919+i*104729+17)>>>0;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};const q=SHOP[i%SHOP.length];
  const row=(L,c,y,lim,gap)=>{let a=-lim,n=0;while(n++<60){const f=L[Math.floor(r()*L.length)];let w=0;const hold=[];w=f((...z)=>hold.push(z),0,c,y,r);if(a+w>lim)break;for(const z of hold){z[1]+=a+w/2;put(...z);}a+=w+gap*(0.4+r());}};
  row(q[1],-1.04,1.46,1.66,0.03);row(q[0],-1.04,1.90,1.66,0.03);row(q[2],1.10,1.50,1.72,0.09);
  if(q[3]){const y=2.42;put(CYLB,-1.8,0.62,y,0.012,3.6,0.012,0x3a2a1c,{along:1});let a=-1.5;while(a<1.5){const a0=a;a+=HANG[q[3]]((g,x,c,...z)=>put(g,x,c+0.62,...z),a0,y,r);}}}

/* a market table 2.4 m long: two rows of one trade on its top, front row low, back row on a step. kind: the stalls of the summer markets (events.js) */
const TABLE={books:[[T.books],[T.books,T.print]],flowers:[[T.flowers],[T.flowers]],honey:[[T.jar([0xe0962a,0xc8741e,0xf0c050]),T.candle],[T.jar([0xe8a83a]),T.wedge]],bread:[[T.loaf],[T.baguettes,T.croissant,T.loaf]],candles:[[T.candle],[T.candle,T.soap]],
  crafts:[[T.bowl(CER),T.vase(CER)],[T.mug(CER),T.jewel]],cheese:[[T.cheese],[T.wedge,T.cheese]],jam:[[T.jar([0x8a1a2a,0xc8283a,0xe0962a])],[T.jar([0x8a1a2a,0xd8a01e])]]};
const FRUIT=[[0xc4282a,0.075],[0xe8902a,0.08],[0x9ab83a,0.072],[0xe8c83a,0.07],[0x5a2a5a,0.055],[0xe07a5a,0.075],[0x3a7a34,0.09]];export const LEAFY=new THREE.IcosahedronGeometry(0.5,1);
export function table(kind,put,seed){let s=(seed*6271+911)>>>0;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  if(kind==='fruit'){for(let k=0;k<5;k++){const a=-0.96+k*0.48,[col,d]=FRUIT[(k+(seed|0))%FRUIT.length],w=0.42,h=0.13;for(const c of [-0.17,0.17])put(BOXB,a,c,0,0.02,h,w,0xb8925a);for(const e of [-1,1])put(BOXB,a+e*(w/2-0.01),0,0,0.32,h,0.02,0xa07c48);put(BOXB,a,0,0,0.32,0.02,w,0x8a6a3c);
      const n=Math.floor(w/d),m=Math.floor(0.32/d);for(let i=0;i<n;i++)for(let j=0;j<m;j++)put(LEAFY,a-w/2+d*0.5+i*d*0.98+(r()-0.5)*0.01,-0.16+d*0.5+j*d*0.98,h-0.045+(i>0&&j>0&&i<n-1&&j<m-1?0.03:0),d,d*0.94,d,col);
      put(BOXB,a,0.20,0.02,0.006,0.10,0.15,0xf8f2e0);put(BOXB,a,0.205,0.05,0.004,0.014,0.10,0x3a3a3a);put(BOXB,a,0.205,0.08,0.004,0.014,0.07,0x3a3a3a);}
    for(let i=0;i<6;i++)put(LEAFY,-1.0+i*0.4,-0.27,0,0.16,0.14,0.18,i%2?0x4f8a3a:0x7aa84a);return;}
  const q=TABLE[kind]||TABLE.bread;put(BOXB,0,-0.20,0,0.26,0.11,2.3,0x8a6238);const row=(L,c,y,gap)=>{let a=-1.12,n=0;while(n++<40){const hold=[],w=L[Math.floor(r()*L.length)]((...z)=>hold.push(z),0,c,y,r);if(a+w>1.12)break;for(const z of hold){z[1]+=a+w/2;put(...z);}a+=w+gap*(0.4+r());}};
  row(q[0],-0.20,0.11,0.04);row(q[1],0.12,0,0.07);for(let i=0;i<3;i++)put(BOXB,-0.8+i*0.8,0.33,0,0.006,0.08,0.13,0xf8f2e0);}
/* its front: planks with a rail, a cloth in the stall's colour over the edge, scalloped */
export function tableFront(put,col){for(let i=0;i<12;i++)put(BOXB,-1.1+i*0.2,-0.42,0.02,0.02,0.71,0.19,[0x7a5a3a,0x6a4c30,0x86643f][(i*2)%3]);put(BOXB,0,-0.435,0.58,0.02,0.06,2.36,0x57402a);for(let i=0;i<12;i++)put(BOXB,-1.1+i*0.2,0.30,0.02,0.02,0.68,0.19,[0x7a5a3a,0x6a4c30,0x86643f][i%3]);for(const y of [0.10,0.62])put(BOXB,0,0.315,y,0.02,0.06,2.36,0x57402a);for(let i=0;i<12;i++){put(BOXB,-1.1+i*0.2,0.345,0.60,0.012,0.16,0.196,i%2?0xf2efe8:col);put(CONEB,-1.1+i*0.2,0.345,0.605,0.012,0.09,0.098,i%2?0xf2efe8:col,{rx:PI});}}
