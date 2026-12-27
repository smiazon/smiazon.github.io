// ============================================================================
//  MIKO - the bungee tower behind the monkeys (2026-12-25, the owner: "the tower behind them should be a crane looking tower, and in the top, the walk way
//  path should have cool LED effects around the edges of the crane walk way, and there are people bungie jumping").
//  (2026-12-25, later, with a photo: "the base tower of the bungie jump is this type of tower, make miko able to bungie jump if she walks to the entrance"):
//  the old white grain tower of the quay: a windowed base, a solid white shaft down one side, an open stair frame down the other, a white house on top, and
//  a blue crane arm turning on its roof. Miko walks to the door, X, and she rides up, trots out along the arm and jumps (CR.ride, played by carnplay.js).
//  The arm: a turning ring, the driver's cab, the
//  counter-arm with its concrete blocks, the A-frame with its stays, and the jib as a walkway: lit edges running out to the tip, lit hoops overhead, a jump
//  deck at the end. Three jumpers take turns off it on a long cord: they run out, dive, bounce, and are wound back up.
//  Frame: +z along the arm, x across it, y up from the ground at the foot. world.js bungeeTower() gives the place.
// ============================================================================
import {THREE,PI,TAU,clamp,lerp,scene,camera,uTime,S} from './core.js';
import {Kit,sign,F_,at,fairLight} from './fairkit.js';
import {CTL} from './controls.js';
import {recPlay,AU} from './audio.js';
import * as PP from './people.js';
let C2D=null;import('./chars2d.js').then(m=>{C2D=m;}).catch(()=>{});
export const CR={built:false,J:[],P:[],err:null};
if(typeof window!=='undefined')window.__crane=CR;
const V=(x,y,z)=>new THREE.Vector3(x,y,z),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const YE=0x3f97cc,YD=0x2f78a8,WH=0xf2f1eb,SH=0xdfded6,PN=0x26323c,DK=0x2a2c34,CO=0x9a968c;
const bulb=(K,x,y,z,r,c,led)=>{const g=bulb.g||(bulb.g=new THREE.OctahedronGeometry(1,0));K.geo(g,at(x,y,z,0,0,0,r,r,r),c,led);};
/* f: {cx,cz,g0,yaw,half,r0,AL,H,AY,DH} */
export function buildCrane(f){const {H,AY,AL,r0,DH}=f,K=new Kit();Object.assign(CR,f);const b=f.half-0.55;
  /* a square bar from a to b: cheap, reads as angle iron */
  const bar=(a,c,w,col,led)=>K.rod(a,c,w,col,4,led);
  // the base: three white storeys of small windows, a ledge, sloping shoulders
  const B=f.half+0.02,BT=15,TT=54.4,xs=-b*0.06;K.box(0,(DH+BT)/2,0,B*2,BT-DH,B*2,WH);K.box(0,BT+0.1,0,B*2+0.5,0.45,B*2+0.5,SH);K.box(0,DH+0.15,0,B*2+0.24,0.4,B*2+0.24,SH);K.box(0,9.3,0,B*2+0.12,0.22,B*2+0.12,SH);
  const wn=(x,y,z,ry,w,h,lit)=>{const s=Math.sin(ry),c=Math.cos(ry);K.box(x+s*0.03,y,z+c*0.03,w+0.24,h+0.24,0.10,SH,ry);K.box(x+s*0.08,y,z+c*0.08,w,h,0.06,lit?0xffd89a:PN,ry,0,0,lit?[0,0,0.75]:undefined);K.box(x+s*0.12,y,z+c*0.12,0.06,h,0.04,SH,ry);K.box(x+s*0.12,y+h*0.12,z+c*0.12,w,0.05,0.04,SH,ry);K.box(x+s*0.12,y-h/2-0.14,z+c*0.12,w+0.4,0.12,0.24,SH,ry);};
  for(let k=0;k<4;k++){const ry=k*PI/2,s=Math.sin(ry),c=Math.cos(ry);for(let i=0;i<4;i++)for(let q=0;q<3;q++){const u=(i-1.5)*B*0.46,y=5.8+q*3.35;if((i*3+q*5+k)%7===3)continue;wn(s*B+c*u,y,c*B-s*u,ry,1.0,1.45,(i*5+q*3+k*2)%4===0);}}
  {const a=B+0.1,y0=BT+0.3,y1=19;for(let k=0;k<4;k++){const ry=k*PI/2,s=Math.sin(ry),c=Math.cos(ry),P=(u,y,o)=>[s*o+c*u,y,c*o-s*u];K.quad(P(-a,y0,a),P(a,y0,a),P(b,y1,b),P(-b,y1,b),WH);}}
  // the solid shaft, poured in lifts: the joints between them, ribs at its corners, a few slit windows
  {const w=b-xs,cx=(b+xs)/2;K.box(cx,(BT+TT)/2,0,w,TT-BT,b*2,WH);for(let y=19.5;y<TT-1;y+=3.45)K.box(cx,y,0,w+0.05,0.07,b*2+0.05,SH);for(const x of [xs,b])for(const z of [-b,b])K.box(x,(BT+TT)/2,z,0.5,TT-BT,0.5,SH);for(const z of [-b,b])K.box(cx,(BT+TT)/2,z,0.34,TT-BT,0.3,SH);for(let i=0;i<7;i++)for(const s of [-1,1])wn(cx+w*0.24,23+i*4.6,s*(b+0.02),s>0?0:PI,0.7,1.3,(i+s)%3===0);for(let i=0;i<6;i++)wn(b+0.02,25+i*5.1,-b*0.5,PI/2,0.8,1.3,i%2===0);}
  // the open side: columns, a floor every 4.9 m, a cross on each bay, stairs going back and forth, a line of light under every floor
  {const x0=-b,xm=(x0+xs)/2,NF=8,st=(TT-BT-0.6)/NF;for(const [x,z] of [[x0,-b],[x0,b],[x0,0],[xm,-b],[xm,b]])K.box(x,(BT+TT)/2,z,0.42,TT-BT,0.42,WH);
    for(let i=0;i<=NF;i++){const y=BT+0.5+i*st;K.box((x0+xs)/2,y,0,xs-x0+0.3,0.2,b*2+0.3,SH);K.box(x0-0.08,y-0.14,0,0.05,0.06,b*2,0xfff0d0,0,0,0,[0,0,1.15]);for(const z of [-b-0.1,b+0.1])K.box((x0+xs)/2,y-0.14,z,xs-x0,0.06,0.05,0xfff0d0,0,0,0,[0,0,1.15]);if(i===NF)break;
      for(const z of [-b,b]){const o=i%2;bar([o?x0:xs,y,z],[o?xs:x0,y+st,z],0.1,WH);bar([x0,y+1.1,z],[xs,y+1.1,z],0.035,WH);bar([x0,y+st/2,z],[xs,y+st/2,z],0.07,WH);}for(const q of [-1,1]){const o=(i+(q>0?1:0))%2;bar([x0,y,o?0:q*b],[x0,y+st,o?q*b:0],0.1,WH);}bar([x0,y+1.1,-b],[x0,y+1.1,b],0.035,WH);
      const d=i%2?1:-1,z0=-d*b*0.72,z1=d*b*0.72,sl=Math.atan2(st,z1-z0);for(const x of [xs-0.35,xs-1.25])bar([x,y+0.1,z0],[x,y+st,z1],0.07,SH);for(let k=1;k<13;k++)K.box(xs-0.8,lerp(y+0.1,y+st,k/13),lerp(z0,z1,k/13),0.9,0.05,0.28,SH);for(const e of [0,1])bar([xs-1.25,y+1.05,z0],[xs-1.25,y+st+0.95,z1],0.03,WH);}
    }
  /* the lift (2026-12-25, the owner: "going up goes through the stairs and model it looks bad"): it ran up inside, through eight floors, the white base and the
     house. It stands outside now, on a mast of its own along the open side, tied back to the tower at every floor, and lands level with the deck */
  {const lx=CR.lx=-(f.half+1.4),rx=lx+1.0,TP=AY+3.2;for(const z of [-1.32,1.32]){K.box(rx,TP/2,z,0.16,TP,0.16,YE);K.box(rx-0.10,TP/2,z,0.03,TP,0.05,0x4af0ff,0,0,0,[(x,y)=>y*0.12,1,1.3]);bar([rx+0.05,AY+3.1,z*0.4],[rx+0.05,0,z*0.4],0.022,0x9aa0a8);}
    for(let y=1.4,i=0;y<TP-2.4;y+=2.4,i++){bar([rx,y,-1.32],[rx,y,1.32],0.05,YD);bar([rx,y,i%2?-1.32:1.32],[rx,y+2.4,i%2?1.32:-1.32],0.045,YD);}
    for(const [y,x] of [[4,B],[9.3,B],[14.6,B],...[1,2,3,4,5,6,7].map(k=>[BT+0.5+k*(TT-BT-0.6)/8,b]),[57.5,b+0.6],[60.5,b+0.7]])for(const z of [-1.32,1.32])bar([rx,y,z],[-x,y,z],0.07,YD);
    K.box(lx,0.05,0,2.5,0.14,3.1,DK);for(const z of [-1.5,1.5])K.box(lx,0.14,z,2.5,0.05,0.06,0xffe0a0,0,0,0,[0,0,1.4]);K.box(lx+0.5,TP+0.25,0,2.6,0.4,3.0,DK);K.geo(new THREE.CylinderGeometry(0.55,0.55,0.5,16).toNonIndexed(),at(rx,TP+0.75,0,0,PI/2,0),YE);
    K.box(-(f.half+0.22),AY-0.06,0,0.62,0.10,2.3,DK);for(const z of [-1.2,1.2])K.box(-(f.half+0.22),AY+0.02,z,0.62,0.05,0.06,0x4af0ff,0,0,0,[0,0,1.4]);for(const z of [-1.3,1.3]){bar([-f.half,AY,z],[-f.half,AY+2.5,z],0.07,YE);}bar([-f.half,AY+2.5,-1.3],[-f.half,AY+2.5,1.3],0.07,YE);K.box(-f.half-0.02,AY+2.62,0,0.08,0.10,2.6,0xff4ac8,0,0,0,[(x,y,z)=>z*0.5,2,1.6]);}/* the lift's rails, up through the open side */
  // the house on top: a row of windows, a parapet
  K.box(0,(TT+60.4)/2,0,b*2+1.2,60.4-TT,b*2+1.2,WH);K.box(0,TT+0.1,0,b*2+1.5,0.4,b*2+1.5,SH);K.box(0,60.5,0,b*2+1.7,0.5,b*2+1.7,SH);for(let k=0;k<4;k++){const ry=k*PI/2,s=Math.sin(ry),c=Math.cos(ry),o=b+0.6;for(let i=0;i<3;i++){const u=(i-1)*b*0.62;wn(s*o+c*u,57.6,c*o-s*u,ry,1.5,1.7,i!==1);}}
  /* the name down the solid side, and on the arm's side */
  sign('cr_name',84,420,{bg:'#14101e',edge:'#7ad8ff',draw:(g,w,h)=>{g.textAlign='center';g.textBaseline='middle';g.font='700 66px Fredoka,Nunito,sans-serif';'BUNGEE'.split('').forEach((c,i)=>{const y=h*(0.10+i*0.16);g.shadowColor=g.fillStyle=['#ff5ab8','#ffcf4a','#7ad8ff'][i%3];g.shadowBlur=12;g.fillText(c,w/2,y);g.fillText(c,w/2,y);});}});
  for(const [x,z,ry] of [[b+0.34,b*0.42,PI/2],[(b+xs)/2-0.4,b+0.36,0],[(b+xs)/2-0.4,-b-0.36,PI]]){K.box(x,41,z,2.5,12.4,0.26,DK,ry);K.words('cr_name',at(x+Math.sin(ry)*0.15,41,z+Math.cos(ry)*0.15,ry,0,0,2.36,12.1,1));}
  /* the way in: a lit canopy over the door, its name, a red mat, ropes on posts, the price on a board */
  if(f.door){const q=new THREE.Vector3(f.door[0],f.g0,f.door[1]).applyMatrix4(at(f.cx,f.g0,f.cz,f.yaw).invert()),a=Math.atan2(q.x,q.z),k=Math.round(a/(PI/2))*(PI/2),s=Math.sin(k),c=Math.cos(k);K.M=at(s*B,0,c*B,k);CR.dl=[q.x,q.z,k];
    K.box(0,3.3,1.0,4.4,0.18,2.2,WH);K.box(0,3.19,1.0,3.8,0.03,1.7,0xfff0d8,0,0,0,[0,0,1.2]);K.box(0,3.3,2.12,4.5,0.24,0.07,0xff5ab8,0,0,0,[(x)=>x*0.4,2,1.5]);for(const x of [-1.36,1.36])K.box(x,1.6,0.12,0.12,3.1,0.12,0x7ad8ff,0,0,0,[(x,y)=>y*0.4,1,1.5]);K.box(0,0.03,1.7,2.2,0.05,3.2,0xc8202a);
    sign('cr_door',470,110,{bg:'#14101e',edge:'#ff5ab8',glow:true,t:[['SAUT À L’ÉLASTIQUE',F_.fred,'#ffe08a',0.5,0.54,0.46,0.93]]});K.box(0,4.0,2.0,4.4,1.12,0.16,DK);K.words('cr_door',at(0,4.0,2.1,0,0,0,4.2,1.0,1));for(const x of [-1.7,1.7]){for(const z of [1.4,3.2]){K.cyl(x,0,z,0.05,0.95,0xc8a050,10);bulb(K,x,1.0,z,0.08,0xc8a050);K.cyl(x,0,z,0.18,0.04,0xc8a050,14);}for(let i=0;i<8;i++){const t=i/8,u=(i+1)/8;K.rod([x,0.85-Math.sin(t*PI)*0.22,lerp(1.4,3.2,t)],[x,0.85-Math.sin(u*PI)*0.22,lerp(1.4,3.2,u)],0.028,0x8a1a24,5);}}K.M=null;}
  // the turning ring, the deck on it
  K.cyl(0,H-3.4,0,3.0,1.0,0x5a5e68,24);K.cyl(0,H-2.6,0,2.7,0.5,DK,24);K.box(0,AY-0.12,0,f.half*2,0.24,f.half*2,0x4a4e58);
  for(let i=0;i<28;i++){const a=i/28*TAU;bulb(K,Math.sin(a)*3.1,H-2.75,Math.cos(a)*3.1,0.14,0xffe0a0,[i*0.8,2,2]);}
  for(const [x0,z0,x1,z1] of [[-f.half,-f.half,-1.7,-f.half],[1.7,-f.half,f.half,-f.half],[-f.half,-f.half,-f.half,-1.3],[-f.half,1.3,-f.half,f.half],[f.half,-f.half,f.half,f.half],[-f.half,f.half,-1.7,f.half],[1.7,f.half,f.half,f.half]]){const L=Math.hypot(x1-x0,z1-z0),m=Math.round(L/1.5);for(const h of [0.55,1.1])bar([x0,AY+h,z0],[x1,AY+h,z1],0.035,YE);for(let i=0;i<=m;i++)bar([lerp(x0,x1,i/m),AY,lerp(z0,z1,i/m)],[lerp(x0,x1,i/m),AY+1.1,lerp(z0,z1,i/m)],0.03,YE);}
  /* the driver's cab, glass all round, on the side of the ring; a hut for the ropes; the lift's cage */
  K.box(f.half-1.3,AY+0.2,f.half+1.3,2.4,0.2,2.6,DK);K.box(f.half-1.3,AY+2.6,f.half+1.3,2.5,0.2,2.7,YE);for(const sx of [-1,1])for(const sz of [-1,1])K.box(f.half-1.3+sx*1.15,AY+1.4,f.half+1.3+sz*1.25,0.12,2.3,0.12,YE);K.box(f.half-1.3,AY+1.4,f.half+1.3,2.1,2.1,2.3,0x9fd8ee,0,0,0,[0,0,0.42]);
  K.box(-2.9,AY+1.3,-2.6,3.0,2.6,2.6,YE);K.box(-2.9,AY+2.7,-2.6,3.3,0.2,2.9,DK);K.box(-1.38,AY+1.1,-2.6,0.06,2.0,0.9,0xffe0a0,0,0,0,[0,0,0.6]);for(const x of [-1.7,1.7])for(const z of [-1.7,1.7])bar([x,AY,z],[x,AY+3.0,z],0.07,YE);K.box(0,AY+3.0,0,3.6,0.16,3.6,DK);
  // the counter-arm and its blocks
  const cz=-f.half,cl=15;for(const s of [-1,1]){bar([s*1.6,AY,cz],[s*1.6,AY,cz-cl],0.16,YE);bar([s*1.6,AY+1.1,cz],[s*1.6,AY+1.1,cz-cl],0.05,YE);for(let i=0;i<6;i++){const z=cz-i*cl/6;bar([s*1.6,AY,z],[s*1.6,AY+1.1,z],0.04,YE);bar([-s*1.6,AY,z],[s*1.6,AY,z-cl/6],0.08,YD);}K.box(s*1.72,AY+0.02,cz-cl/2,0.08,0.10,cl,0xff5ab8,0,0,0,[(x,y,z)=>(cz-z)/cl,1,1.2]);}
  K.box(0,AY-0.06,cz-cl/2,3.0,0.08,cl,0x3a3e48);for(let i=0;i<5;i++){K.box(0,AY-0.6,cz-cl+1.0+i*1.15,3.6,3.6,1.0,i%2?CO:0x86827a);K.box(0,AY-0.6,cz-cl+1.0+i*1.15,3.64,0.3,1.02,i%2?YE:DK);}K.cyl(0,AY+0.1,cz-4.5,0,0,DK);K.geo(new THREE.CylinderGeometry(0.8,0.8,2.2,14).toNonIndexed(),at(0,AY+0.95,cz-4.2,0,0,PI/2),0x5a5e68);
  // the A-frame and the stays
  const TY=AY+10,TZ=0.8;for(const s of [-1,1]){bar([s*2.0,AY,f.half-0.8],[s*0.35,TY,TZ],0.24,YE);bar([s*2.0,AY,-f.half+0.8],[s*0.35,TY,TZ],0.24,YE);for(let i=1;i<5;i++){const k=i/5,x=s*lerp(2.0,0.35,k),y=lerp(AY,TY,k),z0=lerp(f.half-0.8,TZ,k),z1=lerp(-f.half+0.8,TZ,k);bar([x,y,z0],[x,y,z1],0.09,YD);bar([x,y,z0],[-x,y,z0],0.09,YD);}
    for(const q of [0.34,0.67,0.98])bar([s*0.35,TY,TZ],[s*1.75,AY+0.1,r0+AL*q],0.055,0xd8dce4);bar([s*0.35,TY,TZ],[s*1.6,AY+0.1,cz-cl+1],0.07,0xd8dce4);for(let i=1;i<18;i++){const k=i/18;bulb(K,s*lerp(0.35,1.75,k),lerp(TY,AY+0.3,k)+0.12,lerp(TZ,r0+AL*0.98,k),0.09,i%2?0xffe0a0:0x7ad8ff,[i*0.9,2,2.2]);}}
  K.box(0,TY,TZ,1.3,0.5,0.7,DK);bulb(K,0,TY+0.7,TZ,0.34,0xff3040,[0,6,2.2]);
  // the walkway: a dark grating, three chords under it, lit edges, lit rails, a hoop of light every 4 m, arrows running out along the floor
  const W=1.55,z0=r0,z1=r0+AL;K.box(0,AY-0.05,(z0+z1)/2,W*2,0.10,AL,0x23262e);for(let i=0;i<AL*2;i++)K.box(0,AY+0.006,z0+i*0.5+0.25,W*2-0.1,0.012,0.05,0x3c414c);
  for(const s of [-1,1]){bar([s*W,AY-0.1,z0],[s*W,AY-0.1,z1],0.15,YE);bar([0,AY-2.0,z0],[0,AY-1.1,z1],0.16,YE);const m=12;for(let i=0;i<m;i++){const a=z0+AL*i/m,c=z0+AL*(i+1)/m,ya=lerp(AY-2.0,AY-1.1,i/m),yb=lerp(AY-2.0,AY-1.1,(i+0.5)/m);bar([s*W,AY-0.1,a],[0,yb,(a+c)/2],0.075,YD);bar([0,yb,(a+c)/2],[s*W,AY-0.1,c],0.075,YD);}
    /* the edge: a broad strip on the deck, one outside it, one along the rail */
    K.box(s*(W-0.09),AY+0.03,(z0+z1)/2,0.13,0.05,AL,0x4af0ff,0,0,0,[(x,y,z)=>(z-z0)/AL,1,1.5]);K.box(s*(W+0.19),AY-0.1,(z0+z1)/2,0.07,0.22,AL,0xff4ac8,0,0,0,[(x,y,z)=>(z-z0)/AL+0.33,1,1.5]);K.box(s*W,AY+1.12,(z0+z1)/2,0.07,0.07,AL,0xffffff,0,0,0,[(x,y,z)=>z*1.4,5,1.0]);
    for(let i=0;i<=24;i++){const z=lerp(z0,z1,i/24);bar([s*W,AY,z],[s*W,AY+1.1,z],0.028,YE);}bar([s*W,AY+0.55,z0],[s*W,AY+0.55,z1],0.022,0xd8dce4);}
  const NH=9;for(let h=0;h<NH;h++){const z=z0+2+h*(AL-3)/NH;for(let i=0;i<12;i++){const a=i/12*PI,c=(i+1)/12*PI,R=W+0.12;bar([Math.cos(a)*R,AY+1.1+Math.sin(a)*2.1,z],[Math.cos(c)*R,AY+1.1+Math.sin(c)*2.1,z],0.05,0xffffff,[(x,y)=>h*5+y*2.2,5,1.15]);}for(const s of [-1,1])bar([s*(W+0.12),AY,z],[s*(W+0.12),AY+1.1,z],0.05,0xffffff,[()=>h*5,5,1.15]);}
  for(let i=0;i<11;i++){const z=z0+2+i*3.1;for(const s of [-1,1])K.box(s*0.34,AY+0.022,z,0.12,0.02,0.95,0xffd23a,s*-0.8,0,0,[i*1.2,2,1.6]);}
  // the jump deck at the tip: open on three sides behind low gates, a lit lip, the winches, flags
  const T=z1+2.4,D2=3.1;CR.tip=T;K.box(0,AY-0.05,T,D2*2,0.14,5.2,0x23262e);bar([-D2,AY-0.2,T-2.6],[D2,AY-0.2,T-2.6],0.14,YE);for(const s of [-1,1]){bar([s*D2,AY-0.2,T-2.6],[s*D2,AY-0.2,T+2.6],0.14,YE);bar([s*D2,AY-0.2,T-2.4],[0,AY-1.2,z1-1],0.1,YD);bar([s*D2,AY-0.2,T+2.4],[0,AY-1.2,z1-1],0.1,YD);}bar([-D2,AY-0.2,T+2.6],[D2,AY-0.2,T+2.6],0.14,YE);
  for(const [x,z,w,d] of [[0,T+2.66,D2*2,0.12],[D2+0.06,T,0.12,5.3],[-D2-0.06,T,0.12,5.3]]){K.box(x,AY+0.05,z,w,0.10,d,0xff3a5a,0,0,0,[(x,y,z)=>(x+z)*0.7,2,1.8]);K.box(x,AY-0.3,z,w*1.02,0.10,d*1.02,0x4af0ff,0,0,0,[0,3,1.3]);}
  const G=[[-D2,T+0.4,-PI/2],[0,T+2.6,0],[D2,T+0.4,PI/2]];CR.G=G;/* the three gates, and the way each looks */
  for(const [x,z,yw] of G){const c=Math.cos(yw),s=Math.sin(yw);for(const u of [-0.95,0.95]){K.box(x+c*u-s*0.15,AY+0.62,z-s*u-c*0.15,0.12,1.24,0.12,YE);}K.box(x-s*1.3+c*1.5,AY+0.4,z-c*1.3-s*1.5,0.7,0.7,0.7,DK,yw);K.geo(new THREE.CylinderGeometry(0.3,0.3,0.6,12).toNonIndexed(),at(x-s*1.3+c*1.5,AY+0.95,z-c*1.3-s*1.5,yw,0,PI/2),0xff5a2a);}
  for(const s of [-1,1]){bar([s*2.6,AY,T+2.2],[s*2.6,AY+5,T+2.2],0.05,0xd8dce4);for(let i=0;i<3;i++)K.box(s*(2.6-0.55),AY+4.6-i*1.0,T+2.2,1.0,0.7,0.03,[0xff4ac8,0xffd23a,0x4af0ff][i]);}
  sign('cr_tip',420,110,{bg:'#14101e',edge:'#4af0ff',glow:true,t:[['LE GRAND SAUT',F_.fred,'#ffe08a',0.5,0.54,0.56,0.9]]});K.box(0,AY+3.75,z1-0.6,4.4,1.2,0.16,DK);for(const r of [0,PI])K.words('cr_tip',at(0,AY+3.75,z1-0.6+(r?-0.1:0.1),r,0,0,4.2,1.08,1));for(const s of [-1,1])bar([s*2.0,AY,z1-0.6],[s*2.0,AY+3.3,z1-0.6],0.07,YE);
  // the hook: a trolley half way out, a lit ring hanging from it
  bar([0,AY-2,r0+14],[0,AY-15,r0+14],0.035,0x9aa0a8);K.box(0,AY-1.9,r0+14,1.0,0.5,1.4,DK);K.geo(new THREE.TorusGeometry(1.5,0.16,8,32).toNonIndexed(),at(0,AY-16.6,r0+14),0xffffff,[(x,y,z)=>y*3,5,1.4]);K.geo(new THREE.TorusGeometry(1.0,0.08,6,28).toNonIndexed(),at(0,AY-16.6,r0+14,PI/2),0xff4ac8,[0,3,1.4]);
  // on the ground: a ring of light where the cord comes lowest, a rail and a board at the foot
  const base=at(f.cx,f.g0,f.cz,f.yaw);K.M=null;const M=K.build('crane');CR.M=M.all;for(const m of M.all){base.decompose(m.position,m.quaternion,m.scale);m.updateMatrix();scene.add(m);m.updateMatrixWorld(true);}/* (the town freezes every still mesh from its own position: a bare matrix is lost) */CR.base=base;CR.inv=base.clone().invert();
  {const L=new Kit();/* (open: bars, two rails, a mesh gate, so whoever rides sees the town drop away) */for(const y of [0.55,1.1])L.box(-0.85,y,0,0.05,0.05,2.4,WH);L.box(0.9,0.09,0,0.06,0.05,2.3,0x4af0ff,0,0,0,[0,0,1.6]);for(const z of [-1.2,1.2]){for(const y of [0.55,1.1])L.box(0,y,z,1.7,0.05,0.05,WH);for(let i=0;i<5;i++)L.box(-0.6+i*0.3,0.55,z,0.025,1.1,0.025,WH);}for(let i=0;i<7;i++)L.box(-0.85,0.55,-0.9+i*0.3,0.025,1.1,0.025,WH);for(const x of [-0.85,0.85])for(const z of [-1.2,1.2])L.box(x,1.35,z,0.1,2.8,0.1,YE);L.box(0,0,0,1.8,0.15,2.5,DK);L.box(0,2.75,0,1.8,0.15,2.5,DK);L.box(0,2.68,0,1.4,0.05,1.9,0xffffff,0,0,0,[0,0,1.2]);const l=L.build('craneLift');CR.lift=l.all;for(const m of l.all)scene.add(m);}
  /* the cords: one bar each, stretched every frame */
  const cg=new THREE.CylinderGeometry(0.035,0.035,1,5,1,true).translate(0,0.5,0);CR.cg=cg;myRope();G.forEach((g,i)=>{const m=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({color:[0xff5ac8,0xffd23a,0x5af0ff][i]}));m.name='craneCord';m.frustumCulled=false;m.raycast=()=>{};m.userData.noTiny=true;scene.add(m);CR.J.push({i,g,cord:m,t:i*11.5,y:0,v:0,st:'wait',b:null,s:i*3.1});});
  /* who else is up there: two in orange with the cords, four waiting on the walkway */
  for(const [x,z,yw,c,o] of [[-1.7,T-0.6,1.2,'talk',1],[1.6,T+0.2,-0.6,'wave',1],[0.6,z1-2,PI,'talk'],[-0.7,z1-2.7,0.2,'idle'],[0.7,z1-5,0,'look'],[-0.6,z1-7.5,0,'clap'],[0.5,z0+7,0,'walk0'],[2.4,-1.5,-1.6,'idle']])CR.P.push({x,z,yaw:yw,c:c==='walk0'?'look':c,o,b:null});
  if(f.door)CR.ride=mikoRide(f);
  CR.built=true;}
/* ---- Miko's own jump. Local frame: the lift at (lx,0), out along the arm to the middle gate, down on the cord. What she sees is seatMatrix */
const EYE=0.95,ME={on:false};
function mikoRide(f){const R={id:'bungee',name:'the bungee jump',free:true,seats:1,x:f.cx,y:f.g0,z:f.cz,door:f.door,state:'idle',w:0,t:0,dur:999,vy:0,hh:0,
    call(){hear();ME.fl=-1;Object.assign(ME,{on:true,ph:'up',t:0,x:CR.lx,z:0,y:EYE+0.3,yw:-PI/2,pt:-0.05,rl:0,v:0,d:0,out:0,wait:0});R.state='run';R.t=0;R.w=0;},leave(){ME.on=false;R.state='idle';R.w=0;R.vy=0;CR.myCord.visible=CR.har.visible=false;hush();},
    press(){if(ME.on&&ME.ph==='gate'&&ME.t>0.4){ME.go=true;return true;}return ME.on&&ME.ph!=='up2';},say:X=>!ME.on?'':ME.ph==='gate'?X+'jump':ME.ph==='air'&&ME.t<6?'':'<b>C</b> get off',
    seatMatrix(i,m){if(!ME.on){W3(CR.lx,EYE,0,_p);return m.makeRotationY(CR.yaw+PI).setPosition(_p);}W3(ME.x,ME.y,ME.z,_p);_sq.setFromEuler(_se.set(ME.pt,CR.yaw+ME.yw+PI,ME.rl,'YXZ'));return m.makeRotationFromQuaternion(_sq).setPosition(_p);}};return R;}
const _se=new THREE.Euler(),_sq=new THREE.Quaternion();
function meTick(dt){const R=CR.ride,A=CR.AY+EYE,tz=CR.tip+2.35;if(!ME.on)return;ME.t+=dt;R.t+=dt;const T=ME.t,e=(k,v,q)=>{ME[k]=lerp(ME[k],v,1-Math.exp(-dt*q));};
  if(ME.ph==='up'){const k=ss(0.6,9,T);ME.y=lerp(EYE+0.3,A,k);ME.x=CR.lx;ME.z=0;ME.yw=lerp(-PI/2,-PI/2+0.7,ss(2,8,T));ME.pt=lerp(0.02,-0.22,ss(1,7,T));const fl=Math.floor(ME.y/4.9);if(fl!==ME.fl){ME.fl=fl;say('clack',0.05,0.7);}if(T>9.4){ME.ph='walk';ME.t=0;say('latch',0.14,0.8);say('bell',0.05,1.2,0.25);}}
  else if(ME.ph==='walk'){/* a trot out along the light */const x1=-CR.half+1.0,l0=x1-CR.lx,l1=Math.hypot(x1,4.4),a=l0+l1,b=tz-4.4,s=Math.min(a+b,ss(0,1.2,T)*T*4.6);/* over the sill, across the deck, out along the arm */if(s<l0){ME.x=CR.lx+s;ME.z=0;e('yw',PI/2,4);}else if(s<a){const k=(s-l0)/l1;ME.x=lerp(x1,0,k);ME.z=lerp(0,4.4,k);e('yw',Math.atan2(-x1,4.4),4);}else{ME.x=0;ME.z=4.4+s-a;e('yw',0,4);}e('pt',-0.10,2);ME.y=A+(CTL.calm?0:Math.abs(Math.sin(s*2.4))*0.05);ME.rl=CTL.calm?0:Math.sin(s*2.4)*0.012;if(s>=a+b-0.02){ME.ph='gate';ME.t=0;ME.go=false;say('click',0.16,0.8);say('latch',0.14,1.15,0.35);say('cheer',0.04,1.05,0.7);}}
  else if(ME.ph==='gate'){ME.x=0;ME.z=tz;ME.y=A+Math.sin(T*2.2)*0.012;e('rl',0,4);e('pt',T<1.4?-0.12:-0.95,1.6);ME.yw=Math.sin(T*0.6)*0.10;if(ME.go||T>8){ME.ph='air';ME.t=0;ME.d=0;ME.v=1.2;ME.out=0;ME.ex=0;ME.top=0;say('swoosh',0.16,0.85);say('cheer',0.09,1,0.15);}}
  else if(ME.ph==='air'){const n=Math.max(1,Math.ceil(dt/0.02)),h=dt/n;for(let q=0;q<n;q++){const x=Math.max(0,-ME.d-L0);ME.v+=(-G0+K2*x)*h;ME.v*=1-(x>0?0.10:0.02)*h;ME.d+=ME.v*h;if(ME.d>1){ME.d=1;ME.v=Math.min(0,ME.v);}}
    ME.out=lerp(ME.out,4.4,1-Math.exp(-dt*0.9));ME.y=A+ME.d;ME.z=tz+0.4+ME.out*(1-0.4*ss(2,10,T));const c=CTL.calm;e('pt',T<2.7?-1.32:c?-0.2:ME.v>3?0.28:ME.v<-3?-0.72:-0.18,T<2.7?2.6:1.5);if(T>2.4)ME.yw+=dt*(c?0.08:0.42)*(1-0.5*ss(8,16,T));e('rl',c?0:Math.sin(T*0.9)*0.22*Math.exp(-T*0.06),2);if(T>19){ME.ph='wind';ME.t=0;ME.y0=ME.d;say('clack',0.1,0.6);}
    /* what she hears: the air, rising with the speed (hear()), cloth flapping, the cord taking her weight, letting go, the crowd up there each time she comes up */
    const ex=Math.max(0,-ME.d-L0),sp=Math.abs(ME.v);if(ex>0&&!ME.ex){const k=clamp(sp/18,0.15,1);say('creak',0.20*k,0.55);say('boat',0.16*k,0.7,0.08);}else if(ex<=0&&ME.ex&&ME.v>2){say('swoosh',0.10,0.7);}ME.ex=ex;if(ME.pv<0&&ME.v>=0&&ex>1){const k=clamp(ex/14,0.1,1);say('fwboom',0.10*k,0.5);say('creak',0.12*k,0.8,0.12);}if(ME.pv>0&&ME.v<=0&&ME.d>-24){ME.top++;if(ME.top<3)say('cheer',0.07/ME.top,1.1);}ME.pv=ME.v;if((ME.fp=(ME.fp||0)-dt*sp)<0){ME.fp=4+Math.random()*3;if(sp>6)say('flap',0.05*sp/18,1.2+Math.random()*0.4);}}
  else{const k=ss(0,8,T);ME.d=lerp(ME.y0,-1.5,k);ME.y=A+ME.d;e('pt',-0.12,1);e('rl',0,2);ME.yw+=dt*0.15;if(T>6.4)R.state='idle';}
  R.vy=ME.ph==='air'?ME.v:0;R.hh=Math.max(0,20+ME.d*0.4);const w=ME.ph==='air'?1:ME.ph==='wind'?1-ss(0,4,T):ME.ph==='gate'?0.25:0;R.w=lerp(R.w,w,1-Math.exp(-dt*1.6));if(R.state==='idle')R.w=0;
  /* the cord ends in a steel ring on her chest: two straps come up to it from her shoulders, so its end is hers, never a loose tip in the air. Slack, it hangs in
     a loop under her; pulled, it runs straight and thin */
  const cd=ME.ph==='air'||ME.ph==='wind'||ME.ph==='gate';CR.myCord.visible=CR.har.visible=cd;if(cd){R.seatMatrix(0,_hm);CR.har.position.setFromMatrixPosition(_hm);CR.har.quaternion.setFromRotationMatrix(_hm);CR.har.updateMatrixWorld(true);
    W3(0.5,CR.AY+0.35,tz-0.1,_q);_p.set(0,-0.30,-0.46).applyMatrix4(_hm);const L=_p.distanceTo(_q),sl=Math.max(0,(ME.ph==='gate'?2.2:L0+1)-L),N=CR.myCord.count,th=1-0.35*clamp((L-L0)/28,0,1);_c.copy(_p).add(_q).multiplyScalar(0.5);_c.y-=sl*0.55;_a.copy(_q);for(let i=1;i<=N;i++){const k=i/N,w=1-k;_b.set(0,0,0).addScaledVector(_q,w*w).addScaledVector(_c,2*w*k).addScaledVector(_p,k*k);_d.copy(_b).sub(_a);const l=Math.max(0.01,_d.length());_m.compose(_a,_sq.setFromUnitVectors(_up,_d.divideScalar(l)),_s1.set(th,l*1.02,th));CR.myCord.setMatrixAt(i-1,_m);_a.copy(_b);}CR.myCord.instanceMatrix.needsUpdate=true;}
  hear(dt);}
const _hm=new THREE.Matrix4(),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_s1=new THREE.Vector3();
function myRope(){const g=new THREE.CylinderGeometry(0.028,0.028,1,7,1,true).translate(0,0.5,0),m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x2a2418}),44);const c=new THREE.Color();for(let i=0;i<44;i++)m.setColorAt(i,c.setHex(i%2?0xffc21a:0xf2417a));m.frustumCulled=false;m.raycast=()=>{};m.userData.noTiny=true;m.visible=false;scene.add(m);CR.myCord=m;
  /* the harness, in the frame of her eyes: straps, a stitched pad, the ring, the gate of the clip, the cord's wrapped end */
  const K=new Kit(),r=[0,-0.30,-0.46];for(const s of [-1,1]){K.quad([s*0.025-0.018,-0.315,-0.455],[s*0.025+0.018,-0.315,-0.455],[s*0.26+0.03,-0.62,-0.10],[s*0.26-0.03,-0.62,-0.10],0xe0407a);K.quad([s*0.25-0.03,-0.62,-0.10],[s*0.25+0.03,-0.62,-0.10],[s*0.025+0.018,-0.315,-0.455],[s*0.025-0.018,-0.315,-0.455],0xe0407a);}K.box(0,-0.345,-0.45,0.11,0.05,0.02,0x2a2430);
  K.geo(new THREE.TorusGeometry(0.030,0.007,8,18).toNonIndexed(),at(r[0],r[1]-0.02,r[2]),0xd8dce4);K.geo(new THREE.TorusGeometry(0.022,0.006,8,16).toNonIndexed(),at(r[0],r[1]+0.012,r[2],PI/2),0xb8c0cc);const h=new THREE.Group();for(const q of K.build('harness').all){q.frustumCulled=false;q.raycast=()=>{};q.userData.noTiny=true;h.add(q);}h.visible=false;h.matrixAutoUpdate=true;scene.add(h);CR.har=h;}
/* ---- the sound of it: two recorded loops held for the ride (the air, the lift's motor), everything else single takes */
const say=(k,vol,rate=1,at_=0)=>{if(vol>0)try{recPlay(k,{vol,rate,at:at_});}catch(e){}};
const LP={wind:['audio/tv/shared/wind.m4a',null,null,0],motor:['audio/free/sfx/washer_1.m4a',null,null,0]};
function hear(dt){const c=AU.ctx;if(!c||AU.synthOnly)return;for(const k in LP){const L=LP[k];if(!L[1]&&!L.ask){L.ask=1;fetch(L[0]).then(q=>q.arrayBuffer()).then(q=>c.decodeAudioData(q)).then(q=>{L[1]=q;}).catch(()=>{});}
    if(dt===undefined||!L[1])continue;const v=Math.abs(ME.v||0),want=!AU.on||!ME.on?0:k==='wind'?(ME.ph==='air'?0.05+0.55*Math.pow(clamp(v/20,0,1),1.6):ME.ph==='wind'||ME.ph==='gate'||ME.ph==='walk'?0.06:0.03+0.03*ss(2,9,ME.t)):(ME.ph==='up'&&ME.t<9.2?0.10*ss(0.2,1,ME.t):ME.ph==='wind'?0.05:0);
    if(!L[2]){const s=c.createBufferSource(),g=c.createGain();s.buffer=L[1];s.loop=true;g.gain.value=0;s.connect(g);g.connect(AU.sfx);s.start();L[2]=[s,g];}
    L[2][1].gain.setTargetAtTime(want*AU.vol.sfx,c.currentTime,k==='wind'?0.09:0.2);L[2][0].playbackRate.setTargetAtTime(k==='wind'?0.75+0.75*clamp(v/20,0,1):ME.ph==='wind'?1.2:0.8,c.currentTime,0.15);}}
function hush(){const c=AU.ctx;if(!c)return;for(const k in LP){const n=LP[k][2];if(!n)continue;LP[k][2]=null;try{n[1].gain.setTargetAtTime(0,c.currentTime,0.25);n[0].stop(c.currentTime+1.5);}catch(e){}}}
const mk=(kit,seed,o={})=>{const b=new PP.Body(PP.seeded(seed),Object.assign({kit,ult:0,scarf:false,prop:null},o));b.hatK='n';b.cap=0;return b;};
function dress(e,top,low){if(e.dressed||!C2D||!e.b.ready)return;const fl=C2D.flatLook(e.b,{});if(!fl)return;e.dressed=true;if(top!==undefined){fl.pat=0;const p=fl.pal;p[1]=p[2]=p[3]=p[4]=top;if(low!==undefined)p[6]=p[7]=low;}e.b._pd=0;}
const _p=V(0,0,0),_q=V(0,0,0),_d=V(0,0,0),_up=V(0,1,0),_m=new THREE.Matrix4(),W3=(x,y,z,o)=>o.set(x,y,z).applyMatrix4(CR.base);
const L0=15,K2=0.95,G0=9.81;/* the cord: 15 m slack, then a spring (rest about 10 m further, lowest about 45 m under the deck) */
export function updateCrane(dt){if(!CR.built)return;try{const dx=camera.position.x-CR.cx,dz=camera.position.z-CR.cz,d=Math.hypot(dx,dz),t=uTime.value,vis=d<1500&&!S.indoor;for(const m of CR.M)m.visible=vis;for(const m of CR.lift)m.visible=vis&&d<700;
  if(CR.ride)meTick(dt);
  const near=vis&&d<420&&!S.noAlive;/* (the tower itself is a real one: it stays; its jumpers belong to the Alive layer) */if(!near){if(CR.was){for(const e of CR.P)if(e.b)e.b.hide();for(const j of CR.J){if(j.b)j.b.hide();j.cord.visible=false;}CR.was=false;}return;}CR.was=true;if((CR.fl=(CR.fl||0)-dt)<0){CR.fl=0.5;fairLight();}
  {const p=(t%64)/64,h=p<0.38?ss(0.04,0.38,p):p<0.54?1:1-ss(0.54,0.88,p),y=ME.on&&ME.ph==='up'?ME.y-EYE:lerp(0.2,CR.AY,h);_m.copy(CR.base).multiply(at(CR.lx,y,0));for(const m of CR.lift){m.matrix.copy(_m);m.matrixWorld.copy(_m);}}
  if(!PP.PEOPLE.ready)return;const cd=d,yaw=CR.yaw;
  CR.P.forEach((e,i)=>{if(!e.b)e.b=mk(i%2?'man':'woman',8810+i*37);if(!e.b.ready)return;dress(e,e.o?0xff7a1a:undefined,e.o?0x22242c:undefined);W3(e.x,CR.AY,e.z,_p);if(ME.on&&_p.distanceTo(camera.position)<1.7){e.b.hide();return;}e.b.play(e.c,dt);e.b.show(_p.x,_p.y,_p.z,yaw+e.yaw,cd);});
  for(const j of CR.J){if(ME.on&&j.i===1&&j.st==='wait'){/* (her gate) */if(j.b)j.b.hide();j.cord.visible=false;j.t=-2;continue;}if(!j.b){j.b=mk(['woman','man','casual'][j.i],9130+j.i*71);j.cord.visible=false;}if(!j.b.ready)continue;dress(j,[0xff3a8a,0x3ad0ff,0xffd21a][j.i],[0x2a2a3a,0xf4f0e8,0x7a3aff][j.i]);j.t+=dt;const [gx,gz,gw]=j.g,s=Math.sin(gw),c=Math.cos(gw),b=j.b;
    let x=gx,z=gz,y=0,pitch=0,roll=0,yw=yaw+gw,clip='idle',cord=false;
    if(j.st==='wait'){/* steps up from behind, waves, arms out, and goes */const T=j.t,k=ss(0.5,2.6,T);x=gx-s*lerp(2.4,0.05,k);z=gz-c*lerp(2.4,0.05,k);clip=T<0.5?'idle':T<2.6?'walk':T<5?'wave':'up';if(T>5.9){pitch=ss(5.9,6.7,T)*0.9;}if(T>6.7){j.st='air';j.y=0;j.v=0.6;j.out=0;j.a=0.9;j.t=0;if(d<160)try{recPlay('swoosh',{vol:0.05*(1-d/160),rate:0.9});}catch(e){}}}
    else if(j.st==='air'){const n=Math.max(1,Math.ceil(dt/0.02)),h=dt/n;for(let q=0;q<n;q++){const ex=Math.max(0,-j.y-L0);j.v+=(-G0+K2*ex)*h;j.v*=1-(ex>0?0.10:0.02)*h;j.y+=j.v*h;if(j.y>0){j.y=0;j.v=Math.min(0,j.v);}}j.out=lerp(j.out,4.2,1-Math.exp(-dt*0.9));
      j.a=lerp(j.a,PI+0.35*Math.sin(j.t*1.3)*Math.exp(-j.t*0.08),1-Math.exp(-dt*2.2));y=j.y;x=gx+s*(0.4+j.out*(1-0.5*ss(2,10,j.t)));z=gz+c*(0.4+j.out*(1-0.5*ss(2,10,j.t)));pitch=j.a;roll=0;yw+=CTL.calm?0:0.5*Math.sin(j.t*0.7+j.i);clip='up';cord=true;if(j.t>17&&Math.abs(j.v)<4){j.st='wind';j.t=0;j.y0=j.y;}}
    else if(j.st==='wind'){const T=9,k=ss(0,T,j.t);y=lerp(j.y0,0.2,k);x=gx+s*lerp(2.5,0.7,k);z=gz+c*lerp(2.5,0.7,k);pitch=PI*(1-ss(0.15,0.75,k));yw+=Math.sin(j.t*0.5)*0.6*(1-k);clip=k>0.6?'wave':'up';cord=true;if(k>=1){j.st='wait';j.t=-2-Math.random()*4;}}
    W3(x,CR.AY+0.03+y,z,_p);b.play(clip,dt);b.show(_p.x,_p.y,_p.z,yw,cd,pitch,roll);
    j.cord.visible=cord;if(cord){W3(gx+s*0.3,CR.AY-0.1,gz+c*0.3,_q);_d.copy(_p).sub(_q);const L=Math.max(0.05,_d.length());j.cord.position.copy(_q);j.cord.quaternion.setFromUnitVectors(_up,_d.divideScalar(L));j.cord.scale.set(1,L,1);}}
 }catch(e){if(!CR.err){CR.err=String(e&&e.stack||e);console.error('[crane]',CR.err);}}}
