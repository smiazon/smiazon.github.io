// ============================================================================
//  MIKO - the carnival's show (2026-12-24, the owner: "i want a stage concert in an area, with music and same sound principals. a vip area with a dj
//  set and a bar with a cool view of everything").
//  What lives on the stage and on the raised deck of the fair (carnival.js holds the places, carnsound.js the music and the beat):
//    the band      a singer, a guitar, a bass, keys and drums, with their real gear, playing in time with the recording you hear
//    the crowd     140 people before the stage (a third on a phone): they sway, clap, jump, put their hands or their phones up as the song asks
//    the screens   three, drawn live in one draw: their patterns, colours and words follow the song
//    the beams     sixteen shafts of light and the phones' little lights, one draw, after dark only
//    the deck      a DJ, dancers, guests on the sofas, at the rail and at the bar, a barman who makes each drink (the bottle, the glass, down the
//                  counter to whoever asked), a waiter, and for Miko a free place on a sofa and a bowl of water with a small umbrella
//  Miko barks near the deck: the DJ points at her, turns the music down to a rumble and lets it back in on the bar, and the floor cheers.
//  Hours: the band from half past twelve to ten to one, the DJ from eleven to closing, about half the people by day, all of them after dark, fewer
//  in winter (the deck then has two heaters). After closing the stage is dark, the barman wipes down and two people sweep.
//  Everybody is drawn by the town's one crowd draw (people.js), so the show adds three draws in all: the gear, the screens and the beams.
//  Switches: S.noAlive while playing, ?carnival=0 (never built), window.__carnshow.off=true (this file alone).
//  CTL.calm (reduce motion): the beams hang still, the pulses and the screens' jumps go. Nothing here ever flashes faster than three times a second.
// ============================================================================
import {THREE,PI,TAU,S,clamp,lerp,smooth,scene,camera,renderer,uTime} from './core.js';
import {Q} from './quality.js';
import {TOD} from './daytime.js';
import {CTL} from './controls.js';
import {twin,pbrMesh} from './pbr.js';
import {toOvl} from './fireworks.js';import {Wristbands} from './wristband.js';
import {CARNI} from './carnival.js';
import {SHOW,tickSound,loadBeats,shot,dip,quietAll} from './carnsound.js';

const M4=THREE.Matrix4,V3=THREE.Vector3;
export const SHOWV={off:false,ready:false,err:null,ms:0,people:0,gear:null,screens:null,beams:null,bar:null,bowl:0,miko:{sofa:-1}};
if(typeof window!=='undefined')window.__carnshow=SHOWV;
const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
const fract=x=>x-Math.floor(x),hsh=n=>fract(Math.sin(n*12.9898+4.1414)*43758.5453);

/* the colours of each song (stage) and of the DJ's two halves: a bright one, a deep one, a light one. Used by the screens and the beams */
const PAL=[[0xff3d7a,0x3a1a8a,0xffd36b],[0xffa21f,0xc21a4a,0xfff0c0],[0x6fa8ff,0x141a5a,0xffe6d0],[0x25e0c0,0x0d2f6a,0xff6ab0],[0xff5a2a,0x5a0f3a,0x4fd0ff],[0xc04dff,0x14307a,0xffc24a],[0xff4fa8,0x2a1060,0x3fe0ff]].map(p=>p.map(c=>new THREE.Color(c)));

// ---------------------------------------------------------------- the gear: one mesh, a few of its pieces move
/* every piece: a shape, where, its colour, the moving part it belongs to (0 stands still) and how it glows (LIT below) */
const LIT={none:0,lamp:1,beat:2,dj:3,heat:4,bar:5},PRT={still:0,crash:1,platA:2,platB:3,bottle:4,glass:5,shaker:6,bowl:7,winter:8,hat:9},NP=10;
const O0=new V3(748,0,-318);/* the mesh's own origin, so its numbers stay small */
let GP=[];
const T=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new M4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new V3(sx,sy,sz));
const G0={box:new THREE.BoxGeometry(1,1,1),c8:new THREE.CylinderGeometry(1,1,1,8),c20:new THREE.CylinderGeometry(1,1,1,20),ball:new THREE.SphereGeometry(1,10,7)};
let F=new M4(),part=0;/* the frame pieces are put into, and the part they belong to */
const add=(g,m,col,lit=0)=>GP.push([g,new M4().multiplyMatrices(F,m),col,part,lit]);
const box=(x,y,z,w,h,d,col,lit=0,rx=0,ry=0,rz=0)=>add(G0.box,T(x,y,z,rx,ry,rz,w,h,d),col,lit);
const cyl=(x,y,z,r,h,col,lit=0,rx=0,rz=0,fine=1)=>add(fine?G0.c20:G0.c8,T(x,y,z,rx,0,rz,r,h,r),col,lit);
const ball=(x,y,z,r,col,lit=0)=>add(G0.ball,T(x,y,z,0,0,0,r,r,r),col,lit);
const _q=new THREE.Quaternion(),_up=new V3(0,1,0);
function rod(a,b,r,col,lit=0){const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A),l=d.length();_q.setFromUnitVectors(_up,d.multiplyScalar(1/l));add(G0.c8,new M4().compose(A.add(B).multiplyScalar(0.5),_q.clone(),new V3(r,l,r)),col,lit);}
function lathe(pts,n,x,y,z,col,lit=0){add(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n),T(x,y,z),col,lit);}
const inFrame=(m,fn)=>{const f=F;F=new M4().multiplyMatrices(F,m);fn();F=f;};
const K=0x17181c,CH=0xb9bec6,CRM=0xece4d2;

function kit(y,z){/* the drums: a kick, a snare, two toms, a floor tom, the hats, two cymbals, the throne. Teal, the band's own star on the front */
  const SH=0x0f7f86,HD=0xf1ecde,BR=0xd6b04e,drum=(x,yy,zz,r,h,rx=0,rz=0)=>{cyl(x,yy,zz,r,h,SH,0,rx,rz);cyl(x,yy,zz,r*0.97,h+0.012,HD,0,rx,rz);for(const s of [-1,1])add(new THREE.TorusGeometry(r,0.011,5,20),new M4().multiplyMatrices(T(x,yy,zz,rx,0,rz),T(0,s*h/2,0,PI/2,0,0)),CH);};
  drum(0,y+0.31,z+0.34,0.30,0.42,PI/2);add(new THREE.TorusGeometry(0.30,0.02,6,24),T(0,y+0.31,z+0.555),CRM);
  {const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*TAU,r=i%2?0.075:0.19;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}add(new THREE.ShapeGeometry(s),T(0,y+0.31,z+0.562),0xff4f8a,LIT.beat);}
  for(const s of [-1,1])rod([s*0.28,y+0.2,z+0.42],[s*0.42,y,z+0.62],0.011,CH);
  drum(-0.17,y+0.80,z+0.22,0.15,0.17,-0.32);drum(0.17,y+0.80,z+0.22,0.16,0.18,-0.32);drum(0.24,y+0.62,z-0.14,0.18,0.14);drum(-0.52,y+0.42,z-0.12,0.21,0.36);
  rod([0.24,y,z-0.14],[0.24,y+0.55,z-0.14],0.012,CH);
  const stand=(x,zz,h)=>{rod([x,y+0.12,zz],[x,y+h,zz],0.010,CH);for(let i=0;i<3;i++){const a=i/3*TAU+0.4;rod([x,y+0.32,zz],[x+Math.sin(a)*0.24,y+0.01,zz+Math.cos(a)*0.24],0.008,CH);}};
  stand(0.62,-0.10+z,0.98);stand(0.66,z+0.40,1.38);stand(-0.72,z+0.34,1.26);
  const cym=(x,yy,zz,r)=>lathe([[r,0],[r*0.6,0.018],[r*0.2,0.03],[r*0.17,0.055],[0.001,0.06]],24,x,yy,zz,BR);
  cym(-0.72,y+1.26,z+0.34,0.25);
  part=PRT.crash;{const f=F;F=new M4();cym(0,0,0,0.22);F=f;}part=PRT.hat;{const f=F;F=new M4();cym(0,0,0,0.17);cym(0,-0.03,0,0.17);F=f;}part=0;
  SHOWV.crash=new M4().multiplyMatrices(F,T(0.66,y+1.38,z+0.40,-0.18,0,0.12));SHOWV.hat=new M4().multiplyMatrices(F,T(0.62,y+0.98,z-0.10));
  cyl(0,y+0.48,z-0.62,0.17,0.08,0x202024);rod([0,y,z-0.62],[0,y+0.44,z-0.62],0.02,CH);for(let i=0;i<3;i++){const a=i/3*TAU;rod([0,y+0.2,z-0.62],[Math.sin(a)*0.22,y+0.01,z-0.62+Math.cos(a)*0.22],0.01,CH);}}
function amp(x,z,ry,bass){inFrame(T(x,0,z,0,ry,0),()=>{const h=bass?0.98:0.74,w=bass?0.68:0.76;box(0,h/2+0.03,0,w,h,0.37,K);box(0,h/2+0.03,0.187,w-0.07,h-0.07,0.012,bass?0x33363c:0x4a3a2c);
    if(bass)for(let i=0;i<4;i++)cyl(i%2?0.15:-0.15,0.32+(i>>1)*0.36,0.195,0.125,0.006,0x24262b,0,PI/2);
    box(0,h+0.17,0,w,0.24,0.28,bass?0x24262b:0x8a2a22);box(0,h+0.17,0.142,w-0.06,0.09,0.01,0xc9b98c);for(let i=0;i<7;i++)cyl(-0.24+i*0.075,h+0.17,0.152,0.014,0.016,K,0,PI/2,0,0);ball(w/2-0.07,h+0.17,0.155,0.012,0xff4030,LIT.lamp);
    for(const s of [-1,1])cyl(s*(w/2-0.06),0.015,0,0.025,0.03,0x101010,0,0,0,0);});}
function mic(x,z,ry,boom){inFrame(T(x,0,z,0,ry,0),()=>{cyl(0,0.012,0,0.15,0.024,0x26282d);rod([0,0.02,0],[0,boom?1.18:1.42,0],0.011,CH);if(boom)rod([0,1.10,0.16],[0,1.44,-0.20],0.008,CH);const p=boom?[0,1.45,-0.22]:[0,1.46,-0.03];rod([p[0],p[1]-0.02,p[2]+0.02],[p[0],p[1]+0.03,p[2]-0.10],0.016,0x202228);ball(p[0],p[1]+0.035,p[2]-0.115,0.034,0x9a9ea6);});}
function wedge(x,z,ry){inFrame(T(x,0,z,0,ry,0),()=>{box(0,0.17,0.02,0.62,0.30,0.34,K,0,0.55);box(0,0.205,-0.115,0.56,0.012,0.26,0x34373d,0,0.55-PI/2+PI/2);});}
function keys(x,z,ry){inFrame(T(x,0,z,0,ry,0),()=>{for(const s of [-1,1]){rod([s*0.34,0,-0.18],[s*0.34,0.90,0.18],0.016,CH);rod([s*0.34,0,0.18],[s*0.34,0.90,-0.18],0.016,CH);}rod([-0.4,0.45,0],[0.4,0.45,0],0.014,CH);
    const board=(y,zz,w,col,tilt)=>inFrame(T(0,y,zz,tilt,0,0),()=>{box(0,0,0,w,0.10,0.32,col);box(0,0.053,-0.07,w-0.12,0.012,0.15,0xf3efe4);const n=Math.floor((w-0.12)/0.028);for(let i=0;i<n;i++)if(i%7!==2&&i%7!==6)box(-(w-0.12)/2+0.028*(i+1),0.063,-0.035,0.014,0.014,0.09,0x101010);for(let i=0;i<8;i++)cyl(-w/2+0.12+i*0.06,0.058,0.09,0.011,0.016,0x8a8e96,0,0,0,0);box(w/2-0.16,0.054,0.09,0.13,0.006,0.05,0x39d0ff,LIT.lamp);});
    board(0.94,0,1.26,0xb3262e,0);board(1.13,0.13,0.94,K,-0.12);rod([0.42,0.98,0.12],[0.42,1.10,0.14],0.012,CH);rod([-0.42,0.98,0.12],[-0.42,1.10,0.14],0.012,CH);});}
function stageGear(){const s=CARNI.stage,f=s.floor;F=T(s.x-O0.x,s.y+f-O0.y,s.z-O0.z,0,s.yaw,0);const r=s.drumRiser;
  box(r.x,r.h/2,r.z,r.w,r.h,r.d,0x202126);box(r.x,r.h-0.02,r.z+r.d/2+0.006,r.w,0.03,0.012,0xff4f8a,LIT.beat);for(let i=0;i<5;i++)box(r.x-r.w/2+0.34+i*(r.w-0.68)/4,r.h*0.45,r.z+r.d/2+0.006,0.44,0.03,0.012,0xffc24a,LIT.beat);box(r.x,r.h+0.005,r.z,2.3,0.012,2.0,0x7a2432);/* a carpet, so the kick stays put */
  kit(r.h+0.01,r.z+0.05);amp(-3.9,-1.7,0.12,false);amp(-3.0,-1.85,0.05,false);amp(3.0,-1.8,-0.05,true);
  const P=s.spots;mic(P.singer[0],P.singer[1]+0.36,PI,false);mic(P.guitar[0],P.guitar[1]+0.42,PI-0.1,true);mic(P.bass[0],P.bass[1]+0.42,PI+0.1,true);keys(P.keys[0]-0.16,P.keys[1]+0.48,PI-0.32+PI);
  for(const x of [-4.6,-1.5,1.5,4.6])wedge(x,3.95,PI);box(-6.0,0.35,-2.9,0.9,0.7,0.6,0x2b2d33);box(-6.0,0.72,-2.9,0.94,0.05,0.64,CH);box(6.1,0.45,-3.0,0.6,0.9,0.6,0x2b2d33);for(let i=0;i<4;i++)box(6.1,0.16+i*0.19,-2.69,0.5,0.02,0.012,[0x40ff90,0xffb040][i%2],LIT.lamp);/* cases, a rack with its small lamps */
  for(const [x,z] of [[-0.6,-0.4],[0.75,1.0],[-2.4,-0.8],[4.0,-1.9]]){cyl(x,0.11,z,0.035,0.2,0x9ad4e8,0,0,0,0);cyl(x,0.225,z,0.016,0.03,0x2a6ad0,0,0,0,0);}/* water */
  box(0.34,0.008,3.0,0.21,0.004,0.30,0xf4f0e6);box(-2.9,0.008,2.5,0.21,0.004,0.30,0xf4f0e6);/* the running order, taped down */
  const cab=(pts,c)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V3(p[0],0.014,p[1]))),18,0.011,4),new M4(),c);cab([[-3.9,-1.5],[-4.6,-0.2],[-3.6,0.9],[-3.3,1.5]],0x15161a);cab([[3,-1.6],[2.2,-0.3],[3.4,0.6],[3.2,1.5]],0x15161a);cab([[0,2.8],[0.8,3.3],[3.6,3.5],[6.4,1.0],[6.1,-2.6]],0x15161a);cab([[4.6,-0.5],[5.6,-1.2],[6.0,-2.6]],0x7a2432);
  /* the lamps the beams come from, hung under the truss */
  for(const b of BEAM)if(b.st===0)inFrame(T(b.p[0],b.p[1]-f+0.16,b.p[2]),()=>{box(0,0.20,0,0.34,0.10,0.22,K);for(const q of [-1,1])box(q*0.15,0.05,0,0.03,0.26,0.10,K);cyl(0,0,0,0.12,0.24,0x23252b,0,0.5);});
  /* the sound desk out in the crowd */
  F=T(s.x-O0.x,s.y-O0.y,s.z-O0.z,0,s.yaw,0);inFrame(T(s.desk.x,1.12,s.desk.z,0.10,0,0),()=>{box(0,0.03,-0.35,2.2,0.09,0.75,0x23252b);for(let i=0;i<24;i++)box(-1.0+i*0.087,0.085,-0.18-((i*7)%5)*0.045,0.022,0.02,0.05,0xd8dbe0);for(let i=0;i<24;i++)box(-1.0+i*0.087,0.08,-0.56,0.02,0.01,0.02,[0x40ff90,0xffb040,0xff5040][i%3],LIT.lamp);});}
const JUICE=[0xd86a1a,0x8a1a2a,0x2a7a4a,0xe8c24a,0x6ab4d8,0xb84a8a,0xf0e8d8,0x5a2a14];
function glassy(x,y,z,h,r,col,lit=LIT.bar){lathe([[r*0.7,0],[r,h],[r*0.93,h],[r*0.62,0.012],[0.001,0.012]],10,x,y,z,0xcfe4ea);cyl(x,y+h*0.40,z,r*0.80,h*0.66,col,lit,0,0,0);}
const flask=(x,y,z,k,col)=>{const h=[0.30,0.26,0.33,0.24][k],r=[0.038,0.048,0.034,0.055][k];lathe([[0.001,0],[r,0.004],[r,h*0.58],[r*0.42,h*0.76],[r*0.38,h*0.95],[0.001,h*0.95]],8,x,y,z,col,LIT.bar);cyl(x,y+h*0.98,z,r*0.45,0.03,0xd8c890,0,0,0,0);box(x,y+h*0.30,z+r*0.92,r*1.3,h*0.24,0.006,0xf4eedc);};
function deckGear(){const v=CARNI.vip,B=v.bar,D=v.dj;F=T(v.x-O0.x,v.y+v.floor-O0.y,v.z-O0.z,0,v.yaw,0);const r=rng(77);
  /* behind the bar: three shelves of bottles with a light under each */
  const z0=B.bottles.z,x0=B.x-B.w/2+0.2,x1=B.x+B.w/2-0.2;box(B.x,1.95,z0-0.20,B.w,1.72,0.05,0x1c1420);
  for(let j=0;j<3;j++){const y=1.12+j*0.42;if(j)box(B.x,y-0.02,z0,B.w-0.1,0.035,0.26,0x6a4630);box(B.x,y+0.012,z0-0.15,B.w-0.2,0.02,0.02,[0xff8ac0,0xffb45a,0x8ad8ff][j],LIT.bar);const n=Q.low?12:22;for(let i=0;i<n;i++){if(r()<0.12)continue;flask(lerp(x0,x1,(i+0.5)/n)+(r()-0.5)*0.05,y,z0+0.02+(r()-0.5)*0.05,Math.floor(r()*4),JUICE[Math.floor(r()*8)]);}}
  /* on the counter: two taps, clean glasses, a bowl of lemons, a board, a mat */
  const cy=B.h+0.0,cz=B.z;for(const x of [1.5,1.72]){rod([x,cy,cz-0.12],[x,cy+0.34,cz-0.12],0.022,CH);rod([x,cy+0.30,cz-0.12],[x,cy+0.27,cz+0.02],0.013,CH);box(x,cy+0.43,cz-0.12,0.035,0.16,0.035,x<1.6?0xc8283c:0x2a6a4a);}box(1.61,cy+0.008,cz,0.5,0.016,0.30,0x8a8e96);
  for(let i=0;i<8;i++)lathe([[0.034,0],[0.028,0.12],[0.001,0.12]],8,-3.55+(i%4)*0.085,cy,cz-0.16+(i>>2)*0.09,0xdceaf0);lathe([[0.05,0],[0.13,0.07],[0.12,0.07],[0.04,0.012],[0.001,0.012]],12,0.95,cy,cz-0.08,0x3a7a8a);for(let i=0;i<6;i++)ball(0.95+Math.sin(i*2.1)*0.055,cy+0.06+(i%2)*0.03,cz-0.08+Math.cos(i*2.1)*0.055,0.032,i%3?0xf4d23a:0x7ab83a);box(-1.55,cy+0.012,cz-0.10,0.34,0.024,0.22,0xa87848);
  box(B.x,B.h-0.10,B.z+0.335,B.w-0.1,0.025,0.012,0xff8ac0,LIT.bar);box(B.x,0.10,B.z+0.335,B.w-0.1,0.025,0.012,0x8ad8ff,LIT.bar);
  /* what stands on the tables: glasses, a candle in a jar each */
  for(const [i,t] of v.tables.entries()){const y=t[2]+0.012;glassy(t[0]-0.16,y,t[1]+0.10,0.11,0.034,JUICE[i*2]);glassy(t[0]+0.18,y,t[1]-0.06,0.15,0.028,JUICE[i*2+1]);cyl(t[0],y+0.035,t[1]-0.16,0.034,0.07,0xffb45a,LIT.lamp,0,0,0);}
  /* the decks: two turntables, a mixer, a laptop, a record box; facing the DJ */
  F=T(v.x-O0.x,v.y+v.floor-O0.y,v.z-O0.z,0,v.yaw,0).multiply(T(D.table.x,D.table.h,D.table.z,0,-PI/2,0));/* (its -z is where the DJ stands, its +z looks over the floor) */
  for(const s of [-1,1]){box(s*0.46,0.045,-0.10,0.46,0.09,0.36,0x2a2c32);rod([s*0.46+0.17,0.12,0.03],[s*0.46+0.10,0.115,-0.16],0.007,CH);cyl(s*0.46+0.17,0.11,0.03,0.022,0.04,CH,0,0,0,0);box(s*0.46-0.19,0.092,-0.24,0.03,0.008,0.03,0x40ff90,LIT.lamp);}
  box(0,0.05,-0.10,0.32,0.10,0.36,0x1a1b1f);for(let i=0;i<4;i++){box(-0.105+i*0.07,0.105,-0.19,0.012,0.008,0.10,0x50545c);box(-0.105+i*0.07,0.112,-0.21+((i*5)%4)*0.02,0.024,0.016,0.014,0xe8eaee);for(let j=0;j<3;j++)cyl(-0.105+i*0.07,0.11,-0.08+j*0.05,0.011,0.018,[0x39d0ff,0xff6ab0,0xe8eaee][j],j<2?LIT.dj:0,0,0,0);}
  inFrame(T(1.05,0,-0.08,0,0.25,0),()=>{box(0,0.012,0,0.34,0.02,0.24,0x9a9ea6);box(0,0.13,0.125,0.34,0.22,0.012,0x9a9ea6,0,0.28);box(0,0.13,0.116,0.31,0.19,0.006,0x8ad8ff,LIT.lamp,0.28);});box(-1.12,0.16,-0.05,0.36,0.32,0.34,0xa87848);for(let i=0;i<12;i++)box(-1.12,0.19,-0.19+i*0.025,0.315,0.31,0.006,[0xc8283c,0xe8c24a,0x2a6ad0,0xf0ece0,0x2a7a4a][i%5]);
  /* the front of the table: a wall of lights that follows the DJ's beat */
  const hh=D.table.h;for(let i=0;i<24;i++)for(let j=0;j<5;j++){const x=-1.38+i*0.12,y=-hh+0.16+j*0.17;box(x,y,0.462,0.085,0.13,0.012,[0xff4fa8,0xff7a5a,0xffc24a,0x3fe0ff,0x8a5cff][(i+j*2)%5],LIT.dj);}
  part=PRT.platA;for(const p of [PRT.platA,PRT.platB]){part=p;const f=F;F=new M4();cyl(0,0,0,0.155,0.016,0x101114);cyl(0,0.009,0,0.052,0.002,p===PRT.platA?0xff7a3a:0x3fb0ff,0);box(0.09,0.0095,0,0.07,0.002,0.006,0xf0f0f0);F=f;}part=0;
  SHOWV.platA=new M4().multiplyMatrices(F,T(-0.49,0.10,-0.10));SHOWV.platB=new M4().multiplyMatrices(F,T(0.43,0.10,-0.10));
  /* two speakers up on the corner posts, turned to the floor, and the lamps over it */
  F=T(v.x-O0.x,v.y+v.floor-O0.y,v.z-O0.z,0,v.yaw,0);for(const s of [-1,1])inFrame(T(7.45,2.55,s*3.35,0.0,-PI/2+s*0.55,0),()=>{box(0,0,0,0.44,0.74,0.38,K,0,0.18);cyl(0,-0.10,0.205,0.15,0.012,0x33363c,0,PI/2+0.18);cyl(0,0.20,0.15,0.06,0.012,0x33363c,0,PI/2+0.18);});
  /* what the barman's hands move */
  F=new M4();part=PRT.bottle;flask(0,0,0,2,0xd86a1a);part=PRT.shaker;lathe([[0.036,0],[0.045,0.15],[0.040,0.17],[0.022,0.23],[0.001,0.235]],12,0,0,0,CH);part=PRT.glass;glassy(0,0,0,0.13,0.034,0xff7a4a);rod([0.01,0.02,0],[0.035,0.20,0.01],0.004,0xff4fa8);ball(-0.03,0.13,0.01,0.018,0xf4d23a);
  /* Miko's bowl: steel, full, a paper umbrella on its edge */
  part=PRT.bowl;lathe([[0.10,0],[0.155,0.004],[0.15,0.075],[0.14,0.075],[0.118,0.03],[0.001,0.028]],24,0,0,0,0xc4c9d0);cyl(0,0.056,0,0.128,0.004,0x7fc4dc);
  {const cone=new THREE.ConeGeometry(0.115,0.052,12,1,true);inFrame(T(0.10,0.085,-0.05,0.10,0,-0.55),()=>{rod([0,-0.05,0],[0,0.115,0],0.0035,0xd8b888);add(cone,T(0,0.10,0),0xff5a9a);add(cone,T(0,0.099,0,0,0,0,0.985,0.985,0.985),0xffd0e0);for(let i=0;i<6;i++){const a=i/6*TAU;ball(Math.sin(a)*0.075,0.095,Math.cos(a)*0.075,0.009,0xffe08a);}});}
  /* winter: two heaters, a folded blanket on each sofa */
  part=PRT.winter;F=T(v.x-O0.x,v.y+v.floor-O0.y,v.z-O0.z,0,v.yaw,0);for(const [x,z] of [[-2.2,-0.4],[1.75,2.75]]){cyl(x,0.05,z,0.24,0.1,0x3a3c42);rod([x,0.1,z],[x,2.0,z],0.03,CH);cyl(x,2.02,z,0.12,0.26,0xff7a2a,LIT.heat);lathe([[0.42,0],[0.30,0.07],[0.05,0.11],[0.001,0.11]],16,x,2.17,z,CH);}
  for(const s of v.sofas)inFrame(T(s.x,0,s.z,0,s.yaw,0),()=>{box(-s.w/2+0.32,s.seat+0.10,0.02,0.46,0.07,0.5,0xb8384a);box(-s.w/2+0.32,s.seat+0.145,0.02,0.44,0.03,0.48,0xf0e0c8);});part=0;}

let gearU=null;
/* pieces to one geometry, a slice at a time so no frame waits for it */
function* gearMesh(){const L=GP;let n=0;for(const p of L)n+=(p[0].index?p[0].index.count:p[0].attributes.position.count);const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),A=new Float32Array(n*2),v=new V3(),nm=new THREE.Matrix3(),c=new THREE.Color();let o=0,k=0;
  for(const [g,m,col,pt,lit] of L){const p=g.attributes.position,q=g.attributes.normal,ix=g.index,cn=ix?ix.count:p.count;nm.getNormalMatrix(m);c.setHex(col);
    for(let i=0;i<cn;i++){const j=ix?ix.getX(i):i;v.fromBufferAttribute(p,j).applyMatrix4(m);P[o*3]=v.x;P[o*3+1]=v.y;P[o*3+2]=v.z;v.fromBufferAttribute(q,j).applyMatrix3(nm).normalize();N[o*3]=v.x;N[o*3+1]=v.y;N[o*3+2]=v.z;C[o*3]=c.r;C[o*3+1]=c.g;C[o*3+2]=c.b;A[o*2]=pt;A[o*2+1]=lit;o++;}
    if(++k%60===0)yield;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aG',new THREE.BufferAttribute(A,2));g.boundingSphere=new THREE.Sphere(new V3(0,4,0),42);yield;
  gearU={uM:{value:Array.from({length:NP},()=>new M4())},uL:{value:new Float32Array([0,1,0.4,0.4,0,0.5])}};
  const mt=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});mt.name='carnshow_gear';
  mt.onBeforeCompile=sh=>{Object.assign(sh.uniforms,gearU);sh.vertexShader=`attribute vec2 aG;uniform mat4 uM[${NP}];varying float vLit;\n`+sh.vertexShader.replace('#include <beginnormal_vertex>','mat4 gM=uM[int(aG.x+0.5)];vec3 objectNormal=mat3(gM)*normal;').replace('#include <begin_vertex>','vec3 transformed=(gM*vec4(position,1.0)).xyz;vLit=aG.y;');
    sh.fragmentShader='uniform float uL[6];varying float vLit;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{int li=int(vLit+0.5);if(li>0){float k=li==1?uL[1]:li==2?uL[2]:li==3?uL[3]:li==4?uL[4]:uL[5];totalEmissiveRadiance+=diffuseColor.rgb*k;}}');};
  mt.customProgramCacheKey=()=>'carnshow_gear1';if(!Q.low)twin(mt,{rough:0.55,metal:0.05,env:0.8});
  const me=new THREE.Mesh(g,mt);me.name='carnshow_gear';me.position.copy(O0);me.updateMatrixWorld();me.matrixAutoUpdate=false;me.userData={noTiny:true,noOcc:true,noSun:true};me.raycast=()=>{};me.receiveShadow=true;me.visible=false;scene.add(me);pbrMesh(me);SHOWV.gear=me;SHOWV.tris=n/3;GP=[];return me;}

// ---------------------------------------------------------------- the screens: three panels, one draw, everything on them drawn by the card
/* words and signs for them, painted once: Miko's head in profile, a star, a wheel, a wave, four words */
function signs(){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,512);g.fillStyle=g.strokeStyle='#fff';g.lineJoin=g.lineCap='round';const cell=(i,f)=>{g.save();g.beginPath();g.rect((i%4)*256,(i>>2)*256,256,256);g.clip();g.translate((i%4)*256+128,(i>>2)*256+128);f();g.restore();};
  cell(0,()=>{/* a greyhound's head: long nose, folded ear, a slim neck, a collar */g.beginPath();g.moveTo(-104,24);g.quadraticCurveTo(-70,2,-30,-22);g.quadraticCurveTo(-6,-52,34,-52);g.quadraticCurveTo(74,-50,84,-10);g.quadraticCurveTo(96,50,112,118);g.lineTo(28,118);g.quadraticCurveTo(30,70,12,46);g.quadraticCurveTo(-34,52,-92,48);g.quadraticCurveTo(-112,40,-104,24);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.ellipse(8,-14,8,6,-0.2,0,TAU);g.fill();g.beginPath();g.moveTo(34,-40);g.quadraticCurveTo(62,-34,84,16);g.quadraticCurveTo(58,10,40,-12);g.closePath();g.lineWidth=7;g.stroke();g.lineWidth=9;g.beginPath();g.moveTo(26,84);g.lineTo(104,70);g.stroke();g.globalCompositeOperation='destination-over';g.fillStyle='#000';g.fillRect(-128,-128,256,256);});
  cell(1,()=>{g.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU,r=i%2?46:112;g[i?'lineTo':'moveTo'](Math.sin(a)*r,-Math.cos(a)*r);}g.closePath();g.fill();});
  cell(2,()=>{g.lineWidth=9;g.beginPath();g.arc(0,0,98,0,TAU);g.stroke();for(let i=0;i<12;i++){const a=i/12*TAU;g.lineWidth=4;g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(a)*98,Math.cos(a)*98);g.stroke();g.beginPath();g.arc(Math.sin(a)*104,Math.cos(a)*104,13,0,TAU);g.fill();}});
  cell(3,()=>{g.lineWidth=16;for(let j=-1;j<2;j++){g.beginPath();for(let x=-116;x<=116;x+=8)g[x>-116?'lineTo':'moveTo'](x,j*54+Math.sin(x*0.054)*20);g.stroke();}});
  g.textAlign='center';g.textBaseline='middle';for(const [i,t] of [[4,['JUMP']],[5,['HANDS','UP']],[6,['MERCI']],[7,['OLD','PORT']]])cell(i,()=>{let s=t.length>1?104:132;g.font=`900 ${s}px "Arial Black",Arial,sans-serif`;const w=Math.max(...t.map(q=>g.measureText(q).width));if(w>236)s*=236/w;g.font=`900 ${s}px "Arial Black",Arial,sans-serif`;t.forEach((q,k)=>g.fillText(q,0,(k-(t.length-1)/2)*s*0.92));});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return t;}
let scrU=null;
function screens(){const s=CARNI.stage,P=[],U=[],I=[],ix=[];const Fs=T(s.x-O0.x,s.y-O0.y,s.z-O0.z,0,s.yaw,0),v=new V3();
  s.screens.forEach((q,i)=>{const m=new M4().multiplyMatrices(Fs,T(q.x,q.y,q.z,0,q.yaw,0));for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(a*q.w/2,b*q.h/2,0.012).applyMatrix4(m);P.push(v.x,v.y,v.z);U.push(a*q.w/2,b*q.h/2);I.push(i);}const n=i*4;ix.push(n,n+1,n+2,n,n+2,n+3);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aS',new THREE.Float32BufferAttribute(I,1));g.setIndex(ix);g.computeBoundingSphere();
  scrU={uB:{value:new THREE.Vector4()},uA:{value:new THREE.Vector4(0,0,0,0)},uW:{value:new THREE.Vector4(0,0,1,0)},uP:{value:[new THREE.Color(),new THREE.Color(),new THREE.Color()]},uH:{value:new THREE.Vector2(2.3,2.3)},tS:{value:signs()}};
  /* uB: the beat (whole, for ever), its phase, the bass, the energy; uA: how lit, the pattern, the last pattern, how far from one to the other; uW: the sign, how strong, the level of the picture by day, 1 = calm */
  const m=new THREE.ShaderMaterial({uniforms:scrU,vertexShader:`attribute float aS;varying vec2 vP;varying float vS,vD;void main(){vP=uv;vS=aS;vec4 mv=modelViewMatrix*vec4(position,1.0);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec4 uB,uA,uW;uniform vec3 uP[3];uniform sampler2D tS;varying vec2 vP;varying float vS,vD;
    float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
    mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
    vec3 pat(float k,vec2 p,float t,float ph,float bass,float en){float a=0.0,b=0.0;
      if(k<0.5){float x=floor(p.x/0.36),h=0.30+3.4*(0.25+0.75*bass)*(0.35+0.65*h1(x+floor(t)*7.0))*(1.0-0.35*ph);float y=p.y+2.3;a=step(y,h)*step(0.12,fract(p.x/0.36))*step(0.25,fract(y/0.20));b=0.10+0.25*smoothstep(3.0,0.0,abs(p.y));return mix(uP[1]*b,mix(uP[0],uP[2],smoothstep(0.4,3.4,y)),a);}/* bars */
      if(k<1.5){float d=length(p);a=smoothstep(0.35,0.0,abs(fract(d*0.55-t*0.25)-0.5)-0.10);b=smoothstep(0.9+0.5*bass,0.6,d);return uP[1]*0.35+mix(uP[0],uP[2],fract(floor(d*0.55-t*0.25)*0.5))*a*(0.30+0.7*en)+uP[2]*b*(1.0-0.5*ph);}/* rings from the middle */
      if(k<2.5){vec3 c=mix(uP[1]*0.5,uP[0]*0.65,smoothstep(-1.0,2.3,p.y));for(int i=0;i<5;i++){float f=float(i),y=1.0-f*0.75+0.30*sin(p.x*(0.8+f*0.13)+t*0.35*(1.0+f*0.2)+f*2.0)+0.12*bass*sin(p.x*3.0-t);c=mix(c,mix(uP[2],mix(uP[0],uP[1],f/4.0),0.25+f*0.18),smoothstep(0.03,-0.03,p.y-y));}return c;}/* dunes that roll */
      if(k<3.5){vec2 q=R(0.785)*p*0.9;vec2 c=floor(q),f=fract(q)-0.5;float o=h1(c.x*3.1+c.y*17.7+floor(t*0.5)*5.0);a=step(max(abs(f.x),abs(f.y)),0.44*(1.0-0.5*ph*step(0.5,o)));return mix(uP[1]*0.25,o<0.4?uP[0]:o<0.7?uP[2]:uP[1],a);}/* tiles */
      if(k<4.5){float d=length(p-vec2(0.0,-0.3));vec3 c=mix(uP[1],uP[0]*0.7,smoothstep(2.4,-1.6,p.y));float st=step(0.18+0.25*smoothstep(0.8,-1.8,p.y+0.3),fract((p.y+0.3)*2.2));c=mix(c,mix(uP[0],uP[2],smoothstep(-1.4,1.3,p.y)),smoothstep(1.42,1.38,d)*max(st,step(0.4,p.y)));return c+uP[2]*0.10*smoothstep(3.2,1.2,d);}/* a low sun, for the slow songs */
      vec2 q=R(t*0.10)*p;float d=length(q),an=atan(q.y,q.x);a=smoothstep(0.05,0.02,abs(d-1.75))+smoothstep(0.035,0.01,abs(d-1.2));float sp=abs(fract(an/6.2831853*12.0)-0.5);a+=step(d,1.75)*smoothstep(0.5-0.02/max(d,0.1),0.5,1.0-sp);float bl=0.0;for(int i=0;i<12;i++){float w=float(i)*0.5235988;bl+=smoothstep(0.19,0.13,length(q-1.95*vec2(cos(w),sin(w))))*(0.35+0.65*step(0.5,fract(float(i)*0.5+floor(t)*0.5)));}return uP[1]*0.30+uP[0]*clamp(a,0.0,1.0)*0.9+uP[2]*bl;}/* the big wheel */
    void main(){float side=step(0.5,vS);vec2 p=vP;/* lit dots, once you are close enough to see them */float near=smoothstep(26.0,9.0,vD);vec2 cl=p/0.045,pc=(floor(cl)+0.5)*0.045;p=mix(p,pc,step(0.01,near));
      float t=uB.x+uB.y,ka=mod(uA.y+side*2.0,6.0),kb=mod(uA.z+side*2.0,6.0);if(uA.y>3.5&&uA.y<4.5)ka=uA.y;vec3 c=uA.w>0.99?pat(ka,p,t,uB.y,uB.z,uB.w):(p.x*0.16+0.5+0.1*sin(p.y*3.0)<uA.w*1.4-0.2?pat(ka,p,t,uB.y,uB.z,uB.w):pat(kb,p,t,uB.y,uB.z,uB.w));
      if(uW.y>0.01){float z=(side>0.5?1.42:2.05)*(1.0+0.05*uB.z*(1.0-uW.w));vec2 q=p/z*0.5+0.5;if(vS>1.5)q.x=1.0-q.x;if(vS>1.5&&uW.x>3.5)q.x=1.0-q.x;if(q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0){float ci=mod(uW.x,4.0),r=floor(uW.x/4.0);float s=texture2D(tS,vec2((ci+q.x)/4.0,1.0-(r+1.0-q.y)/2.0)).r;c=mix(c*(1.0-0.65*uW.y),mix(uP[2],vec3(1.0),0.55)*1.15,smoothstep(0.35,0.6,s)*uW.y);}}
      c*=uA.x*uW.z*(0.80+0.20*(1.0-uB.y)*uB.z*(1.0-uW.w));vec2 dt=fract(cl)-0.5;c*=mix(1.0,1.7*smoothstep(0.50,0.26,length(dt)),near*0.85);
      vec2 e=abs(vP);gl_FragColor=vec4(c+vec3(0.006,0.007,0.010),1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});m.name='carnshow_screens';
  const me=new THREE.Mesh(g,m);me.name='carnshow_screens';me.position.copy(O0);me.updateMatrixWorld();me.matrixAutoUpdate=false;me.userData={noTiny:true,noOcc:true,noSun:true};me.raycast=()=>{};me.visible=false;scene.add(me);SHOWV.screens=me;}

// ---------------------------------------------------------------- the beams, and the phones held up in the slow songs
/* st 0: on the stage's truss (its own frame), 1: over the deck's floor. p: where the lamp hangs */
const BEAM=[];
function beamPlan(){if(BEAM.length)return;const s=CARNI.stage,t=s.truss,v=CARNI.vip,row=(L,n)=>{for(let i=0;i<n;i++)BEAM.push({st:0,p:[lerp(L[0]+0.9,L[1]-0.9,i/(n-1)),L[2]-0.45,L[3]+(L[3]>3?0.25:0)],row:L[3]>3?0:L[3]<-3?2:1,u:i/(n-1)*2-1,d:new V3(0,-1,0),k:0,c:new THREE.Color()});};
  if(Q.low){row(t.front,4);row(t.back,2);}else{row(t.front,4);row(t.mid,3);row(t.back,5);}const n=Q.low?2:4;for(let i=0;i<n;i++)BEAM.push({st:1,p:[i%2?4.4:0.4,3.75,i<2?3.4:-1.0],row:3,u:i/(n-1)*2-1,d:new V3(0,-1,0),k:0,c:new THREE.Color()});}
let bmU=null;const PHONE=[];
function beams(){const n=BEAM.length,s=CARNI.stage,v=CARNI.vip,o=[],V=new V3(),P=[],A=[],ix=[];const Fs=T(s.x-O0.x,s.y-O0.y,s.z-O0.z,0,s.yaw,0),Fv=T(v.x-O0.x,v.y+v.floor-O0.y,v.z-O0.z,0,v.yaw,0);
  for(const b of BEAM){V.set(...b.p).applyMatrix4(b.st?Fv:Fs);b.o=V.clone();o.push(new THREE.Vector4(V.x,V.y,V.z,b.st?5:19));}
  const quad=(a,b,c,d)=>{const k=P.length/3;ix.push(k,k+1,k+2,k,k+2,k+3);for(const q of [a,b,c,d]){P.push(q[0],q[1],q[2]);A.push(q[3],q[4],q[5],q[6]);}};
  for(let i=0;i<n;i++){const N=5;for(let j=0;j<N;j++)quad([0,0,0,i,j/N,-1,0],[0,0,0,i,j/N,1,0],[0,0,0,i,(j+1)/N,1,0],[0,0,0,i,(j+1)/N,-1,0]);quad([0,0,0,i,-1,-1,1],[0,0,0,i,-1,1,1],[0,0,0,i,1,1,1],[0,0,0,i,1,-1,1]);}
  for(const [i,q] of PHONE.entries()){const a=[q[0]-O0.x,q[1]-O0.y,q[2]-O0.z];quad([...a,i%17,-1,-1,2],[...a,i%17,-1,1,2],[...a,i%17,1,1,2],[...a,i%17,1,-1,2]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(A,4));g.setIndex(ix);g.boundingSphere=new THREE.Sphere(new V3(0,8,0),60);
  bmU={uO:{value:o},uD:{value:BEAM.map(()=>new THREE.Vector4(0,-1,0,1))},uC:{value:BEAM.map(()=>new THREE.Vector4(1,1,1,0))},uPh:{value:new THREE.Vector4(0,0,0,0)}};
  const m=new THREE.ShaderMaterial({uniforms:bmU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:`attribute vec4 aB;uniform vec4 uO[${n}],uD[${n}],uC[${n}],uPh;varying vec3 vC;varying vec2 vQ;varying float vK;
      void main(){vK=aB.w;vec3 cam=(inverse(modelMatrix)*vec4(cameraPosition,1.0)).xyz,p=position;vC=vec3(0.0);vQ=vec2(aB.z,aB.y);
      if(aB.w<1.5){int i=int(aB.x+0.5);vec3 o=uO[i].xyz,d=uD[i].xyz;vC=uC[i].rgb*uC[i].a;
        if(aB.w<0.5){vec3 q=o+d*uO[i].w*aB.y,v=normalize(q-cam),s=cross(d,v);float l=length(s);p=q+s/max(l,0.001)*aB.z*(0.07+uD[i].w*aB.y);vC*=smoothstep(0.06,0.5,l);}/* a flat shaft that always turns its side to you; looked at end on it fades and the lamp's flare takes over */
        else{vec3 v=normalize(cam-o),r=normalize(cross(vec3(0.0,1.0,0.0),v)),u=cross(v,r);float f=max(0.0,dot(v,d)),fl=0.30+1.5*pow(f,10.0);p=o+v*0.18+(r*aB.z+u*aB.y)*fl;vC*=1.1+1.6*pow(f,10.0);}}
      else{vec3 v=normalize(cam-p),r=normalize(cross(vec3(0.0,1.0,0.0),v)),u=cross(v,r);float w=fract(aB.x*0.618)*6.28;p.x+=0.07*sin(uPh.y+w*0.1);p+=v*0.12+(r*aB.z+u*aB.y)*0.10;vC=vec3(0.86,0.93,1.0)*uPh.x*(0.65+0.35*sin(w*3.0+uPh.z));}
      gl_Position=dot(vC,vec3(1.0))<0.002?vec4(2.0,2.0,2.0,1.0):projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
    fragmentShader:`varying vec3 vC;varying vec2 vQ;varying float vK;void main(){float a;if(vK<0.5){float s=vQ.x;a=(exp(-5.0*s*s)-0.0067)*pow(1.0-vQ.y,1.25)*(0.35+0.65*smoothstep(0.0,0.05,vQ.y));}else{float d=dot(vQ,vQ);a=vK<1.5?exp(-7.0*d)-0.0009:exp(-9.0*d)*1.3;}if(a<0.003)discard;gl_FragColor=vec4(vC*a,1.0);}`});m.name='carnshow_beams';
  const me=new THREE.Mesh(g,m);me.name='carnshow_beams';me.position.copy(O0);me.updateMatrixWorld();me.matrixAutoUpdate=false;me.frustumCulled=false;me.renderOrder=6;me.userData={noTiny:true,noOcc:true,noSun:true};me.raycast=()=>{};me.visible=false;scene.add(me);if(!Q.low)toOvl(me);SHOWV.beams=me;}
const _d=new V3(),_w=new V3();
/* where each lamp looks: a figure for eight bars, then the next. Slow songs: straight down and still */
function beamTick(dt,dark){const A=SHOW.stage,D=SHOW.dj,calm=CTL.calm,s=CARNI.stage,v=CARNI.vip,on0=SHOW.band*(A.gap?0.35:1),on1=SHOW.djOn,cs=Math.cos(s.yaw),sn=Math.sin(s.yaw);
  const pal=PAL[Math.max(0,A.song)%6],pd=PAL[D.song===1?3:6],fig=A.slow||A.gap?4:Math.floor(hsh(A.song*7+(A.bar>>3))*4),t=calm?0:A.b,E=A.E;let any=0;
  for(let i=0;i<BEAM.length;i++){const b=BEAM[i];let pan,tilt,k,c;
    if(b.st===0){const u=b.u,r=b.row;
      if(fig===0){pan=u*0.9;tilt=0.42+0.30*Math.sin(t*PI/8+u*1.4+r);}/* a fan that breathes */else if(fig===1){pan=(i%2?1:-1)*0.75*Math.sin(t*PI/4+r);tilt=0.40+0.14*r;}/* crossing */
      else if(fig===2){pan=u*0.3+0.55*Math.sin(t*PI/4+i*0.9);tilt=0.50+0.32*Math.cos(t*PI/4+i*0.9);}/* turning */else if(fig===3){pan=u*1.05;tilt=r===2?-0.35-0.25*Math.sin(t*PI/8):0.18+0.45*(0.5+0.5*Math.sin(t*PI/2*0.5+Math.abs(u)*2.4));}/* up over the roof, down over the crowd */
      else{pan=u*0.35;tilt=1.15-0.25*r*0.5+0.05*Math.sin(t*PI/16+u);}
      const turn=Math.floor(A.b)%3===i%3?1:0,pu=calm?0.55:0.35+0.65*Math.exp(-A.phase*2.6)*(0.35+0.65*A.bass)*(turn?1:0.45);k=on0*(A.slow?0.42:(0.30+0.70*E)*pu);c=A.slow?pal[2]:pal[(i+(A.bar>>1))%3===1?2:(i%2)];if(!A.slow&&c===pal[1])c=pal[0];
      const ct=Math.cos(tilt);_d.set(Math.sin(pan)*ct,-Math.sin(tilt),Math.cos(pan)*ct);_w.set(_d.x*cs+_d.z*sn,_d.y,-_d.x*sn+_d.z*cs);}
    else{const q=calm?0:D.b,p2=calm?0.5:0.35+0.65*Math.exp(-D.phase*2.6);k=on1*0.5*p2*(0.4+0.6*D.E);c=pd[(i+(D.bar>>2))%2?0:2];const f=v.floorAt,tx=f[0]+Math.sin(q*PI/4+i*1.7)*1.8-b.p[0],tz=f[1]+Math.cos(q*PI/8+i*2.3)*1.5-b.p[2];_w.set(tx,-b.p[1],tz).normalize();}
    b.d.lerp(_w,1-Math.exp(-dt*(calm?0.8:4))).normalize();b.k+=(k*dark-b.k)*(1-Math.exp(-dt*(k*dark>b.k?18:7)));b.c.lerp(c,1-Math.exp(-dt*3));any=Math.max(any,b.k);
    bmU.uD.value[i].set(b.d.x,b.d.y,b.d.z,b.st?0.55:1.25);bmU.uC.value[i].set(b.c.r,b.c.g,b.c.b,b.k*(b.st?0.34:0.42));}
  const ph=bmU.uPh.value,w=SHOW.band*dark*(A.slow?1:A.song>=0&&A.since<0?0.2:0);ph.x+=(w-ph.x)*(1-Math.exp(-dt*0.7));ph.y=A.b*PI/2;ph.z=uTime.value*0.6;return any>0.004||ph.x>0.01;}

// ---------------------------------------------------------------- people
let PP=null,C2D=null,FC=null,AC=null,seatAt=null,asked=false;
const BAND=[],CROWD=[],DECK=[],LATE=[];let B_=null;/* the barman */
const mk=(kit,seed,o={})=>new PP.Body(PP.seeded(seed),Object.assign({kit,ult:0,scarf:false,prop:null},o));
/* their own colours, once their picture is in */
function dress(e){if(e.dressed||!e.wear||!C2D)return;const fl=C2D.flatLook(e.b,{lay:e.wear.lay,waiter:e.wear.waiter});if(!fl)return;e.dressed=true;const p=fl.pal,w=e.wear;if(w.top!==undefined)p[1]=p[2]=p[3]=w.top;if(w.low!==undefined)p[6]=p[7]=w.low;if(w.shoe!==undefined)p[8]=w.shoe;e.b._pd=0;}
/* clips and how many beats one round of each lasts, so that feet and hands land on the beat */
const BEATS_IN={dance:2,dance2:2,dance3:2,danceP:2,bop:2,bob:1,pump:1,clap:1,hop:2,up:4,nod:2,gtr:2,bass:2,drum:1,dj:2,present:4,wave:2,sitNod:2,piano:4,lift:4};
let CLIPD=null;const durOf=c=>{const q=CLIPD&&CLIPD[c];return q&&q.dur||1;};
/* plays a clip on the beat of a track (or freely when it is not a dance) */
function onBeat(b,c,T_,dt,off=0){const n=BEATS_IN[c];b.play(c,dt,1);if(n&&T_){const d=durOf(c);b.t=((T_.b+off)/n%1+1)%1*d;}}
const near=(x,z)=>Math.hypot(x-camera.position.x,z-camera.position.z);
const _o=[0,0,0],_p=new V3();
function* peopleBuild(){const s=CARNI.stage,v=CARNI.vip,SP=s.spots,W=(o,x,y,z)=>CARNI.toWorld(o,x,y,z,new V3());let n=0;
  /* the band */
  const bd=(id,kit,inst,wear,x,z,yaw,o)=>{const p=W(s,x,s.floor+(o&&o.up||0),z);BAND.push(Object.assign({id,b:mk(kit,8800+BAND.length*7,{inst}),wear,x:p.x,y:p.y,z:p.z,yaw:s.yaw+yaw,lx:x,lz:z},o));};
  bd('singer','woman',null,{top:0xff5a8a,low:0x1a1a22,shoe:0xf4f0e8},SP.singer[0],SP.singer[1],0);bd('guitar','man','egtr',{top:0x2a6a8a,low:0x24262e,shoe:0x8a2a22,lay:0xd8a030},SP.guitar[0],SP.guitar[1],0.10);bd('bass','casual','bass',{top:0xf0b030,low:0x2a3a5a,shoe:0xf4f0e8,lay:0x2a7a5a},SP.bass[0],SP.bass[1],-0.10);
  bd('keys','woman',null,{top:0x6a3ab0,low:0x1a1a22,shoe:0x1a1a1a},SP.keys[0],SP.keys[1],-0.32);bd('drums','man','drum',{top:0xe8e4d8,low:0x22242a,shoe:0x1a1a1a,lay:0xdcc08a},SP.drums[0],s.drumRiser.z-0.57,0,{up:s.drumRiser.h+0.53,seat:true});
  {const p=W(s,s.desk.x+0.3,0.03,s.desk.z+0.55);BAND.push({id:'desk',b:mk('casual',8890),wear:{top:0x1a1a1e,low:0x24262e},x:p.x,y:p.y,z:p.z,yaw:s.yaw+PI});BAND[BAND.length-1].b.phones=true;}yield;
  /* the crowd: the places are carnival.js's; the third nearest the front go wildest */
  const KIT=['woman','man','casual','woman','man','casual','dress','suit'],L=CARNI.crowd.filter(c=>c.zone==='stage');
  for(let i=0;i<L.length;i++){if(Q.low&&i%3)continue;const c=L[i];CROWD.push({i,b:mk(KIT[(i*5+(i>>3))%8],8200+i*3),x:c.x,z:c.z,y:c.y??null,yaw:c.yaw,h:hsh(i+1),q:hsh(i*3+7),f:1-i/L.length,off:(hsh(i*5+2)-0.5)*0.16,c:'idle',at:-1,skip:i%3,d:99});if(i%8===7)yield;}
  /* the deck */
  const F0=v.floor,dk=(id,kit,wear,x,z,yaw,o)=>{const p=W(v,x,F0+(o&&o.up||0)+0.01,z);const e=Object.assign({id,b:mk(kit,8500+DECK.length*7,o&&o.body||{}),wear,x:p.x,y:p.y,z:p.z,lx:x,lz:z,yaw:v.yaw+yaw,h:hsh(DECK.length*11+3),ph:hsh(DECK.length*7+1)*20},o);if(o&&o.hat)e.b.hatK=o.hat;if(o&&o.phones)e.b.phones=true;DECK.push(e);return e;};
  SHOWV.dj=dk('dj','casual',{top:0xffd23a,low:0x1a1a22,shoe:0xf4f0e8},v.dj.x,v.dj.z,v.dj.yaw,{phones:true,h:0});
  B_=SHOWV.barman=dk('bar','man',{waiter:true},v.bartender.x,v.bartender.z,0,{h:0});SHOWV.waiter=dk('waiter','woman',{waiter:true},2.75,-0.9,PI,{h:0});
  v.bar.stools.forEach((q,i)=>{if(i===2)return;/* (one stool stays free) */dk('stool',['dress','suit','woman','man'][i>2?i-1:i],{},q[0],q[1],PI,{up:0.62,seat:true,si:i,h:[0.1,0.35,0.8,0.55][i>2?i-1:i]});});
  const so=v.sofas,sit=(k,u,kit,h)=>{const a=so[k],c=Math.cos(a.yaw),s2=Math.sin(a.yaw);dk('sofa',kit,{},a.x+c*u-s2*0.02,a.z-s2*u,a.yaw,{up:a.seat,seat:true,sofa:k,h});};
  sit(0,-0.7,'woman',0.05);sit(0,0.55,'man',0.3);sit(1,0.75,'dress',0.15);sit(2,-0.65,'suit',0.45);/* (sofa 1 and 2 each keep one end free: Miko's) */
  const R=v.rail;for(let i=0;i<4;i++)dk('rail',['woman','man','casual','woman'][i],{},[-2.0,-1.15,0.95,1.6][i],R.z-0.42,(i%2?0.25:-0.2),{h:[0.2,0.5,0.4,0.75][i]});
  const tb=v.tables[2];dk('table','man',{},tb[0]-0.55,tb[1]-0.25,1.2,{h:0.25});dk('table','dress',{},tb[0]+0.5,tb[1]-0.35,-1.1,{h:0.6});yield;
  const f=v.floorAt;for(let i=0;i<(Q.low?3:7);i++){const a=i*2.4+0.4,r=f[2]*Math.sqrt((i+0.6)/7.2);dk('floor',['woman','casual','man','dress','casual','woman','man'][i],{},f[0]+Math.sin(a)*r,f[1]+Math.cos(a)*r*0.85,PI/2+(hsh(i)-0.5)*1.4,{h:i*0.13});}
  /* after closing: two sweepers, and a hand on the stage in the morning */
  const st=CARNI.stage;LATE.push({id:'sweepA',b:mk('man',8961),wear:{top:0xf07a1a,low:0x2a3a5a},P:[[-6,9],[6,10],[5,15],[-6,16],[-3,21],[5,20]].map(q=>W(st,q[0],0.03,q[1]))});LATE.push({id:'sweepB',b:mk('woman',8964),wear:{top:0xf07a1a,low:0x2a3a5a},P:[[536,-299],[548,-296],[557,-299.5],[565,-293.5],[556,-296]].map(q=>new V3(q[0],0,q[1]))});
  {const p=W(s,-1.2,s.floor,0.9);LATE.push({id:'hand',b:mk('casual',8967),wear:{top:0x1a1a1e,low:0x3a3a42},P:[[-3.2,0.9],[2.6,0.6],[5.4,-1.8],[-1.4,1.4]].map(q=>W(s,q[0],s.floor,q[1]))});}
  for(const e of LATE){e.k=0;e.t=0;e.x=e.P[0].x;e.y=e.P[0].y;e.z=e.P[0].z;e.yaw=0;e.h=0;}
  SHOWV.people=BAND.length+CROWD.length+DECK.length+LATE.length;return true;}

/* walks someone toward a place (in metres of the world), true once there */
function go(e,x,z,dt,sp=1.05){const dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz);if(d<0.04)return true;const m=Math.min(d,sp*dt);e.x+=dx/d*m;e.z+=dz/d*m;turn(e,Math.atan2(dx,dz),dt,8);return false;}
function turn(e,yaw,dt,k=6){let a=yaw-e.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));e.yaw+=a*(1-Math.exp(-dt*k));return Math.abs(a)<0.12;}
function put(e,clip,T_,dt,off=0,roll=0){const b=e.b,d=near(e.x,e.z);e.d=d;if(!b.ready){return;}if(d<(S.camOut?2.6:1.8)&&!e.seat){b.hide();return;}/* (nobody stands in the camera's way) */dress(e);onBeat(b,clip,T_,dt,off);let x=e.x,y=e.y,z=e.z;if(e.seat&&seatAt){const p=seatAt(b,clip,e.x,e.y,e.z,e.yaw,_o);if(p){x=p[0];y=p[1];z=p[2];}}b.show(x,y,z,e.yaw,d,0,roll);}

/* the band: each plays their instrument on the beat, and moves as a player would */
function bandTick(dt){const A=SHOW.stage,on=SHOW.band>0.4,t=uTime.value,d=near(CARNI.stage.x,CARNI.stage.z);if(d>125||!on){for(const e of BAND)e.b.hide();return;}
  const E=A.E,bar8=A.bar>>3,k8=hsh(bar8*3+A.song),beat=A.b;
  for(const [i,e] of BAND.entries()){let c='idle',T_=A,roll=0,off=0;const sw=Math.sin(beat*PI/2+i);
    if(e.id==='desk'){c=fract(t*0.03+0.3)<0.7?'dj':'nod';put(e,c,A,dt);continue;}
    if(A.gap){/* between songs: a word to the crowd, a sip, a hand up */T_=null;c=e.id==='singer'?(fract(t*0.13)<0.6?'talk':'wave'):e.id==='drums'?'sit':['idle','look','idle2','nod'][(i+Math.floor(t/5))%4];if(e.id==='guitar'||e.id==='bass')c=e.id==='bass'?'bass':'gtr';if(e.id==='singer'&&FC&&!e.tk){e.tk=true;FC.talk(e.b,true,0);}}
    else{if(e.tk&&FC){e.tk=false;FC.talk(e.b,false);}
      if(e.id==='singer'){const q=k8;c=SHOWV.hey>0?'point':A.slow?(fract(bar8*0.5)<0.5?'callOut':'idle'):E<0.45?'callOut':q<0.22?'bop':q<0.42?'callOut':q<0.58?'up':q<0.74?'clap':q<0.88?'pump':'dance';if(A.left<6)c='up';if(FC&&fract(t*0.21)<0.02)FC.mood(e.b,'happy',0.9,4);
        /* she works the front of the stage: a few steps left and right with the phrases, back at the stand for the slow ones */const go_=A.slow?0:Math.sin((A.bar>>2)*1.9)*2.1;e.ox=(e.ox||0)+((go_)-(e.ox||0))*(1-Math.exp(-dt*0.8));const p=CARNI.toWorld(CARNI.stage,e.lx+e.ox,CARNI.stage.floor,e.lz+(Math.abs(e.ox)>0.5?0.5:0),_p);const mv=Math.hypot(p.x-e.x,p.z-e.z)/Math.max(dt,1e-3);e.x=p.x;e.z=p.z;if(mv>0.35&&c!=='point'){c='walk';T_=null;}}
      else if(e.id==='drums')c='drum';else if(e.id==='keys')c='dj';else c=e.id==='bass'?'bass':'gtr';}
    if(e.id==='guitar'||e.id==='bass'||e.id==='keys'){roll=0.05*sw*(0.5+E);const s0=e.y0??(e.y0=e.yaw);e.yaw=s0+0.16*Math.sin(beat*PI/8+i*2)*(A.gap?0.2:1);/* a jump on the last beat of a loud phrase */const j=E>0.72&&!A.gap&&!CTL.calm&&(A.bar%8===7)&&e.id!=='keys'?Math.max(0,Math.sin(A.phase*PI))*0.16:0;const y=e.y;e.y=y+j;put(e,c,T_,dt,off,roll);e.y=y;continue;}
    put(e,c,T_,dt,off,roll);}}

/* what one of the crowd does now: chosen anew every eight bars or when the song turns, from how loud it is and who they are */
function crowdClip(e,A,mode){const r=fract(e.q*7.3+(A.bar>>3)*0.381+e.i*0.0137),f=e.f;
  if(mode===0)return r<0.42?'clap':r<0.60?'up':r<0.72?'laugh':r<0.86?'talk':'idle';/* between songs */
  if(mode===1)return e.lift?'lift':r<0.30?'bop':r<0.45?'nod':r<0.62?'up':r<0.85?'look':'idle';/* a slow one: phones up */
  if(mode===3)return r<0.34+0.25*f?'hop':r<0.60+0.2*f?'up':r<0.78?'pump':r<0.90?'clap':'dance';/* the loud part */
  if(mode===2)return r<0.16?'dance':r<0.30?'dance2':r<0.42?'danceP':r<0.50?'dance3':r<0.62?'bop':r<0.72+0.1*f?'up':r<0.84?'clap':r<0.90?'film':r<0.96?'pump':'nod';
  return r<0.30?'bop':r<0.50?'nod':r<0.62?'clap':r<0.72?'talk':r<0.80?'film':r<0.90?'idleCup':'look';}
let cwT=0;
function crowdTick(dt,full){const A=SHOW.stage,s=CARNI.stage,far=near(s.x,s.z);if(far>150||full<=0){if(CROWD.shown){for(const e of CROWD)e.b.hide();CROWD.shown=false;}return;}CROWD.shown=true;cwT++;
  const loud=A.E>0.68&&A.bass>0.2,mode=SHOW.band<0.4?-1:A.gap?0:A.slow?1:loud?3:A.E>0.42?2:4,key=(A.bar>>3)*8+mode+A.song*1000,sway=Math.sin(A.b*PI/2);
  for(const e of CROWD){if(e.h>full){if(e.on){e.b.hide();e.on=false;}continue;}const d=near(e.x,e.z);if(d>118){if(e.on){e.b.hide();e.on=false;}continue;}
    e.acc=(e.acc||0)+dt;const ev=d<26?1:d<55?2:3;if(e.on&&(cwT+e.skip)%ev)continue;const step=e.acc;e.acc=0;if(!e.b.ready)continue;if(e.y===null)e.y=(CARNI.stage.y)+0.024;
    if(e.at!==key){/* (not all in the same instant) */if(e.wait===undefined)e.wait=e.q*(mode===0?0.9:1.6);e.wait-=step;if(e.wait<=0||!e.on){e.at=key;e.wait=undefined;e.c=mode<0?(e.q<0.5?'talk':'look'):crowdClip(e,A,mode);}}
    if(d<(S.camOut?2.6:1.8)){e.b.hide();e.on=false;continue;}const c=e.c;onBeat(e.b,c,mode>0?A:null,step,e.off+(e.q>0.8?0.08:0));const roll=mode===1||c==='lift'?0.055*sway:c==='bop'?0.02*sway:0;e.b.show(e.x,e.y,e.z,e.yaw+0.10*Math.sin(uTime.value*0.17+e.i),d,0,roll);e.on=true;}}

/* ---- the wristbands (2026-12-25, the owner: "give bright wristbands to the audience too like the large saint paul festival"): one on every wrist before the stage
   and on the deck. The whole crowd is one picture, played with the song: a slow one breathes, a loud one runs in rings from the stage, in halves, in sparks */
const WB={m:null,b:null,c:new THREE.Color(),w:new THREE.Color(1,1,1)};SHOWV.bands=WB;
function bandInit(){WB.b=new Wristbands((CROWD.length+DECK.length)*2,'carnshow_bands',!Q.low);WB.m=WB.b.pts;}
const pls=(x,k)=>Math.exp(-fract(x)*k),_bw=new V3();
function bandCol(e,A,on,out){const P=PAL[((A.song|0)%PAL.length+PAL.length)%PAL.length],E=A.E||0.4,b=A.b||0,kick=Math.exp(-fract(A.phase||b)*4.5),s=CARNI.stage;const dx=e.x-s.x,dz=e.z-s.z,cu=Math.cos(s.yaw),su=Math.sin(s.yaw),u=dx*cu-dz*su,v=dx*su+dz*cu;/* u across the crowd, v away from the stage */
  let c=P[0],k=0;if(on<0.3||A.gap){c=P[2];k=0.35+0.25*Math.sin(uTime.value*1.4+e.q*6.3);}
  else if(A.slow){c=P[2];k=0.25+0.75*(0.5+0.5*Math.sin(b*PI/4-v*0.22));}
  else{const f=Math.floor((A.bar||0)/4)%5,h=E>0.62;
    if(f===0){const q=b-v*0.11;c=P[((Math.floor(q/2)%3)+3)%3];k=0.22+0.95*pls(q,3.2);}/* rings of light run out from the stage, one a beat */
    else if(f===1){const l=(u<0)===(Math.floor(b)%2===0);c=l?P[0]:P[1];k=l?0.45+0.75*kick:0.35;if(!l)c=P[2];}/* left, right */
    else if(f===2){const r=hsh(Math.floor(b*2)*17.3+e.i*3.1);c=r>0.62?P[2]:P[0];k=r>0.62?1.25:0.16;}/* sparks */
    else if(f===3){const q=fract((Math.atan2(u,v-6)/TAU)*2+b*0.125);c=P[q<0.33?0:q<0.66?2:0];k=0.25+1.0*Math.pow(0.5+0.5*Math.cos(q*TAU),2);}/* a wheel turning over the crowd */
    else{c=P[(Math.floor((u+12)/4)+Math.floor(b))%3];k=0.4+0.75*kick;}
    k*=h?1.1:0.9;if(E>0.86&&kick>0.8&&!CTL.calm){c=WB.w;k=1.2;}}
  if(CTL.calm)k=0.7;return out.copy(c).multiplyScalar(k);}
function bandsTick(day,open){if(!WB.m){if(!CROWD.length||!DECK.length)return;bandInit();}const s=CARNI.stage,d=near(s.x,s.z),v=open&&d<150&&!S.noWrist;WB.m.visible=v;if(!v)return;const A=SHOW.stage,D_=SHOW.dj,fade=(1-0.45*day)*(1-smooth(110,150,d));let i=0;
  for(const L of [CROWD,DECK])for(const e of L){const deck=L===DECK,B=WB.b;if(!e.on||!e.b.ready||(e.b.slot!==undefined&&e.b.slot<0)){B.off(i++);B.off(i++);continue;}
    if(e.q===undefined)e.q=hsh((e.i||i)*5.7);if(deck){const P=PAL[(Math.floor((D_.bar||0)/8)+3)%PAL.length];WB.c.copy(P[(Math.floor(e.q*9)+(D_.bar|0))%3]).multiplyScalar(0.35+0.75*Math.exp(-fract(D_.phase||0)*3.5));}else bandCol(e,A,SHOW.band,WB.c);WB.c.multiplyScalar(fade*1.25);
    for(let q=0;q<2;q++,i++){if(q===1&&deck){B.off(i);continue;}if(B.wrist(i,e.b,q))B.lit(i,WB.c.r,WB.c.g,WB.c.b);}}
  WB.b.flush();}

/* the barman: takes an order, finds the bottle, pours, mixes, and slides the glass down the counter to whoever asked; wipes between two */
const BR={st:0,t:0,g:null,x:0,gx:0,n:0};SHOWV.bar=BR;
const hideM=new M4().makeScale(0,0,0);
function barTick(dt,open){const v=CARNI.vip,e=B_;if(!e)return;const W=(x,z)=>CARNI.toWorld(v,x,v.floor+0.01,z,_p),U=gearU.uM.value,zb=v.bartender.z,back=e.b,cY=v.floor+v.bar.h;BR.t+=dt;let c='idle';const say=s=>{BR.st=s;BR.t=0;};
  const loc=(m,x,y,z,rz=0)=>m.copy(T(v.x-O0.x,v.y-O0.y,v.z-O0.z,0,v.yaw,0)).multiply(T(x,y,z,0,0,rz));
  U[PRT.bottle].copy(hideM);U[PRT.shaker].copy(hideM);const want=DECK.filter(g=>g.id==='stool'&&g.on);
  if(!open){/* closing up: he wipes the length of the counter */BR.g=null;U[PRT.glass].copy(hideM);BR.x=v.bar.x+2.3*Math.sin(uTime.value*0.05);const p=W(BR.x,zb);const there=go(e,p.x,p.z,dt,0.5);turn(e,v.yaw,dt);put(e,there||Math.hypot(p.x-e.x,p.z-e.z)<0.4?'wipeT':'walk',null,dt);return;}
  if(BR.st===0){if(!BR.g){BR.g=want.length?want[BR.n++%want.length]:null;BR.gx=BR.g?v.bar.stools[BR.g.si][0]:v.bar.x;}const p=W(BR.gx+0.25,zb);if(go(e,p.x,p.z,dt)){turn(e,v.yaw,dt);c=BR.t>20?'nod':'talk';if(!BR.g){c='wipeT';if(BR.t>5)say(5);}else{BR.g.ask=true;if(!BR.sat){BR.sat=true;BR.t=0;}if(BR.t>2.6){BR.g.ask=false;BR.sat=false;say(1);}}}else{c='walk';if(!BR.sat)BR.t=0;}}
  else if(BR.st===1){const bx=clamp(BR.gx*0.6+((BR.n*1.7)%2)-1,-3.4,1.8),p=W(bx,zb-0.18);if(go(e,p.x,p.z,dt)){if(turn(e,v.yaw+PI,dt)&&BR.t>1.2){c='present';if(BR.t>2.6){shot('clink',e.x,e.y+1.3,e.z,-34,{near:2,reach:14,deck:true});say(2);}}else c='look';}else{c='walk';BR.t=Math.min(BR.t,1);}}/* at the shelves, back to the room */
  else if(BR.st===2||BR.st===3){const x=clamp(BR.gx+0.35,-3.5,1.1),p=W(x,zb);BR.x=x;if(BR.st===2){if(go(e,p.x,p.z,dt)){if(turn(e,v.yaw,dt)){shot('ice',e.x,e.y+1.1,e.z,-32,{near:2,reach:14,deck:true});say(3);}c='idle';}else c='walk';if(back.slot>=0){const h=back.hand(0,_w);hold(U[PRT.bottle],h,0);}}
    else{turn(e,v.yaw,dt);const q=BR.t;loc(U[PRT.glass],x-0.10,cY,v.bar.z-0.02);c=q<2.2?'barista':q<4.4?'barista':'nod';
      if(q<2.2&&back.slot>=0){const h=back.hand(0,_w);hold(U[PRT.bottle],h,1.9);if(q>0.3&&!BR.p){BR.p=true;shot('pourwine',e.x,e.y+1.1,e.z,-31,{near:2,reach:14,deck:true});}}else loc(U[PRT.bottle],x+0.30,cY,v.bar.z-0.05);
      if(q>=2.2&&q<4.4&&back.slot>=0){const h=back.hand(1,_w);hold(U[PRT.shaker],h,0.4+0.5*Math.sin(q*16));if(!BR.s){BR.s=true;shot('ice',e.x,e.y+1.2,e.z,-30,{near:2,reach:14,at:0.1,deck:true});shot('ice',e.x,e.y+1.2,e.z,-31,{near:2,reach:14,at:0.7,deck:true});shot('stir',e.x,e.y+1.1,e.z,-34,{near:2,reach:14,at:1.4,deck:true});}}
      if(q>5){BR.p=BR.s=false;say(4);}}}
  else if(BR.st===4){/* down the counter it goes */const q=clamp(BR.t/0.9,0,1),x=lerp(BR.x-0.10,BR.gx+0.12,q*q*(3-2*q));loc(U[PRT.glass],x,cY,v.bar.z+lerp(-0.02,0.16,q));c=BR.t<1.2?'present':'nod';if(BR.t>1.9){if(BR.g){BR.g.sipT=16;BR.g=null;}U[PRT.glass].copy(hideM);say(5);}}
  else{U[PRT.glass].copy(hideM);c='wipeT';if(BR.t>4.5)say(0);}
  if(BR.st<2)U[PRT.glass].copy(hideM);put(e,c,null,dt);}
function hold(m,h,tilt){m.copy(T(h.x-O0.x,h.y-O0.y-0.10,h.z-O0.z,0,CARNI.vip.yaw,tilt));}

/* the waiter: a round of the sofas with the tray; Miko's bowl comes with her as soon as Miko shows up on the deck */
const WT={P:[[2.75,-0.9],[1.5,0.9],[2.1,1.75],[1.2,1.0],[-1.5,0.6],[-3.5,1.55],[-1.6,0.7]],k:0,t:0,bowl:0,mode:0};
function waiterTick(dt,want){const v=CARNI.vip,e=SHOWV.waiter;WT.t+=dt;const at=(x,z)=>{const p=CARNI.toWorld(v,x,0,z,_p);return go(e,p.x,p.z,dt,1.15);};let c;
  if(want&&!WT.bowl&&WT.mode===0){WT.mode=1;WT.t=0;}
  if(WT.mode===1){if(at(-1.2,-0.75)){c='tray';if(WT.t>2.2){WT.mode=2;}}else c='walkTray';}/* fetched at the bar */
  else if(WT.mode===2){if(at(v.bowl[0]+0.45,v.bowl[1]-0.75)){const b=CARNI.toWorld(v,v.bowl[0],0,v.bowl[1],_p);turn(e,Math.atan2(b.x-e.x,b.z-e.z),dt,9);WT.mode=3;WT.t=0;c='tray';}else c='walkTray';}
  else if(WT.mode===3){const b=CARNI.toWorld(v,v.bowl[0],0,v.bowl[1],_p);turn(e,Math.atan2(b.x-e.x,b.z-e.z),dt,9);c=WT.t<1.1?'scoop':'pat';if(WT.t>0.8&&!WT.bowl){WT.bowl=1;shot('clink',b.x,e.y+0.1,b.z,-32,{near:2,reach:14,rate:0.8});}if(WT.t>2.4){WT.mode=0;WT.t=0;WT.k=4;}}
  else{const p=WT.P[WT.k%WT.P.length];if(at(p[0],p[1])){const stop=WT.k%WT.P.length===0?7:WT.k%WT.P.length===2||WT.k%WT.P.length===5?3.5:0;c=stop===3.5&&WT.t>1?'bow':'tray';if(WT.t>stop){WT.k++;WT.t=0;}}else{c='walkTray';WT.t=0;}}
  put(e,c,null,dt);}

/* everybody else on the deck */
function deckTick(dt,open,full,miko){const v=CARNI.vip,D=SHOW.dj,t=uTime.value,d=near(v.x,v.z);if(d>120){if(DECK.shown){for(const e of DECK)e.b.hide();DECK.shown=false;}return;}DECK.shown=true;const close=!open,late=TOD.h>=1&&TOD.h<2.2;
  const loud=D.E>0.72&&SHOW.djOn>0.5,cheer=SHOWV.cheer>0;
  for(const e of DECK){if(e===B_){if(open||late)barTick(dt,open);else{e.b.hide();}continue;}if(e===SHOWV.waiter){if(open)waiterTick(dt,!!miko);else e.b.hide();continue;}
    const need=e.id==='dj'?SHOW.djOn<0.4:close||e.h>full;e.on=!need;if(need){e.b.hide();continue;}
    const u=fract(t*0.05+e.ph),m=miko&&miko.d<3.2;let c='idle',T_=null,roll=0;
    switch(e.id){
      case 'dj':T_=D;c=SHOWV.heyD>0?(SHOWV.heyD>1.2?'point':'wave'):SHOW.dipK>0?'up':loud&&(D.bar%8===7)?'pump':fract(D.bar/16)>0.82?'clap':'dj';if(SHOWV.heyD>0&&miko)turn(e,Math.atan2(miko.x-e.x,miko.z-e.z),dt,8);else turn(e,v.yaw+v.dj.yaw,dt,5);roll=0.03*Math.sin(D.b*PI/2);break;
      case 'floor':T_=D;c=cheer?(e.h<0.5?'up':'hop'):SHOW.dipK>0?'up':['dance','dance2','danceP','bop','dance3','dance','up'][Math.floor(fract(e.ph*0.37+(D.bar>>3)*0.29)*7)];if(!loud&&c==='up')c='bop';break;
      case 'stool':if(e.sipT>0){e.sipT-=dt;c='sitSip';}else c=e.ask?'sitTalk':u<0.3?'sitTalk':u<0.45?'sitLaugh':u<0.7?'sitNod':'sitLook';if(c==='sitNod')T_=D;break;
      case 'sofa':c=cheer?'sitWave':m?(u<0.4?'sitLaugh':u<0.7?'sitPoint':'sitTalk'):u<0.25?'sitTalk':u<0.4?'sitLaugh':u<0.65?'sitSip':u<0.85?'sitNod':'sitLook';if(c==='sitNod')T_=D;break;
      case 'rail':c=cheer?'up':u<0.30?'look':u<0.5?'sip':u<0.62?'film':u<0.82?'bop':'point';if(c==='bop')T_=D;break;
      case 'table':c=cheer?'laugh':u<0.4?'talk':u<0.6?'sip':u<0.75?'laugh':'idleCup';break;}
    e.b.lookAt=m&&miko?miko.pos:null;if(e.b.lookAt===null)delete e.b.lookAt;put(e,c,T_,dt,(e.h-0.5)*0.15,roll);}}

/* nobody left but the people who tidy up */
function lateTick(dt,open){const h=TOD.h,night=!open&&(h<4.2),morning=h>=8.6&&h<12.4;for(const e of LATE){const on=e.id==='hand'?morning&&CARNI.on:night&&CARNI.on;if(!on||near(e.x,e.z)>100){e.b.hide();continue;}
    if(e.id==='sweepB'&&!e.y){for(const p of e.P)p.y=(CARNI.stalls[0]||CARNI.stage).y+0.03;e.y=e.P[0].y;}
    e.t+=dt;const p=e.P[e.k%e.P.length];let c;if(go(e,p.x,p.z,dt,e.id==='hand'?1.0:0.28)){c=e.id==='hand'?['bow','hips','scoop'][e.k%3]:'sweep';if(e.t>(e.id==='hand'?6:3)){e.k++;e.t=0;}}else{c=e.id==='hand'?'walk':'sweep';e.t=0;}
    put(e,c,null,dt);}}

// ---------------------------------------------------------------- Miko on the deck
const PR={el:null,what:'',t:-1,l:0,on:false},_m={x:0,y:0,z:0,d:0,pos:null};let lastBark=0,barkCool=0,singCool=0;
function prompt(w){if(!PR.el&&w){PR.el=document.createElement('div');PR.el.className='mk-prompt';document.body.appendChild(PR.el);}if(!PR.el)return;if(w&&PR.txt!==w){PR.txt=w;PR.el.innerHTML='<b>X</b> '+w;}const o=w?'1':'0';if(PR.el.style.opacity!==o)PR.el.style.opacity=o;}
if(typeof addEventListener!=='undefined')addEventListener('keydown',e=>{if(e.code!=='KeyX'||e.repeat||!PR.what||PR.t>=0||S.noAlive||S.indoor||!AC||!document.body.classList.contains('playing'))return;const d=AC.dog;
  if(PR.what==='drink'){PR.t=0;PR.l=0;PR.on=false;}
  else{const v=CARNI.vip,q=SHOWV.miko.free;if(!q||d.mv)return;const p=CARNI.toWorld(v,q[0],v.floor+0.45,q[1],new V3());AC.moveToPose(p.x,p.y,p.z,v.yaw+PI,{sit:true,done:()=>{SHOWV.miko.sofa=1;d.sitReq=true;d.happyT=Math.max(d.happyT||0,3);}});}
  e.preventDefault();e.stopImmediatePropagation();},true);
const SEATS=[[-3.35,3.2],[2.7,3.2]];/* the free ends of two sofas */
function mikoTick(dt){SHOWV.hey=Math.max(0,(SHOWV.hey||0)-dt);SHOWV.heyD=Math.max(0,(SHOWV.heyD||0)-dt);SHOWV.cheer=Math.max(0,(SHOWV.cheer||0)-dt);barkCool-=dt;singCool-=dt;
  if(!AC||S.fly||S.indoor){PR.what='';prompt('');return null;}const d=AC.dog,v=CARNI.vip,f=v.y+v.floor,dx=d.pos.x-v.x,dz=d.pos.z-v.z,c=Math.cos(v.yaw),s=Math.sin(v.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c,up=d.pos.y>f-0.3&&d.pos.y<f+2,onDeck=up&&Math.abs(lx)<8.2&&Math.abs(lz)<4.2;
  /* a bark: the DJ hears it on the deck and just under it, the singer from the front rows */
  const bt=d.barkT||0;if(bt>lastBark+0.05&&CARNI.open>0.5){const dj=SHOWV.dj,dd=dj?Math.hypot(d.pos.x-dj.x,d.pos.z-dj.z):99;
    if(dj&&SHOW.djOn>0.5&&dd<15&&barkCool<0){barkCool=22;SHOWV.heyD=2.6;SHOWV.bark=true;dip();AC.say(dj.x,dj.y+2.05,dj.z,['Miko!','This one is for Miko','Good ears, Miko'][Math.floor(Math.random()*3)]);if(FC)FC.mood(dj.b,'laugh',1,3);}
    else{const st=CARNI.stage,q=BAND[0],p=q&&Math.hypot(d.pos.x-q.x,d.pos.z-q.z);if(q&&SHOW.band>0.5&&p<20&&p<dd&&singCool<0){singCool=35;SHOWV.hey=1.8;AC.say(q.x,q.y+2.0,q.z,SHOW.stage.gap?'Hello, Miko!':'Hey, Miko!');}}}
  lastBark=bt;if(SHOWV.bark&&SHOW.dipK<=0&&SHOWV.heyD<=0){SHOWV.bark=false;SHOWV.cheer=3.2;const p=CARNI.toWorld(v,v.floorAt[0],v.floor+1.6,v.floorAt[1],_p);shot('cheer1',p.x,p.y,p.z,-24,{near:4,reach:45,deck:true});d.happyT=Math.max(d.happyT||0,3);}/* the music is back: the floor cheers */
  if(!onDeck){PR.what='';prompt('');if(Math.hypot(dx,dz)>45)WT.bowl=0;if(PR.t>=0){PR.t=-1;d.eatT=0;}SHOWV.miko.sofa=-1;return null;}
  _m.x=d.pos.x;_m.y=d.pos.y;_m.z=d.pos.z;_m.pos=d.pos;const b=CARNI.toWorld(v,v.bowl[0],v.floor,v.bowl[1],_p),bx=b.x,by=b.y,bz=b.z,bd=Math.hypot(d.pos.x-bx,d.pos.z-bz),free=d.grounded&&!d.ride&&!d.mv;
  let what='';SHOWV.miko.free=null;if(free&&d.pos.y<f+0.2){if(WT.bowl&&bd<1.0)what='drink';else for(const q of SEATS)if(Math.hypot(lx-q[0],lz-(q[1]-0.6))<1.0){what='sit';SHOWV.miko.free=q;}}
  PR.what=what;prompt(PR.t<0?what:'');
  if(PR.t>=0){PR.t+=dt;if(PR.t>2.9||(PR.t>0.5&&d.speed>1.2)){if(PR.t<2.9)d.eatT=0;PR.t=-1;}
    else{if(PR.t<0.4){const tg=Math.atan2(bx-d.pos.x,bz-d.pos.z);let a=tg-d.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));d.yaw+=a*Math.min(1,dt*10);const k=Math.min(1,dt*7);d.pos.x+=(bx-Math.sin(d.yaw)*0.40-d.pos.x)*k;d.pos.z+=(bz-Math.cos(d.yaw)*0.40-d.pos.z)*k;}
      if(PR.t>0.3&&!PR.on){PR.on=true;d.eatT=2.5;d.eatKind='water';}PR.l-=dt;if(PR.t>0.7&&PR.t<2.7&&PR.l<=0){PR.l=0.22;AC.audioQ.push(['splash',bx,bz]);if(Math.random()<0.25)AC.audioQ.push(['drip',bx,bz]);}}}
  _m.d=0;return _m;}

// ---------------------------------------------------------------- the screens' programme
const SC={cut:-1,k:0,p:0,mix:1,w:0,wk:0};
function screenTick(dt,on,day){const A=SHOW.stage,u=scrU,calm=CTL.calm;/* a new picture every eight bars and with each song; now and then a word or Miko's head for two bars */
  const cut=(A.song+2)*1000+(A.bar>>3);if(cut!==SC.cut){SC.cut=cut;SC.p=SC.k;SC.k=A.gap?1:A.slow?4:[0,1,2,3,5,2,0][Math.floor(hsh(cut*1.7)*7)];SC.mix=SC.p===SC.k?1:0;SC.w=A.gap?6:Math.floor(hsh(cut*3.1)*8);if(SC.w===6&&!A.gap)SC.w=0;if(A.slow&&SC.w>=4)SC.w=3;}
  SC.mix=Math.min(1,SC.mix+dt*1.6);const b8=A.bar%8,show=A.gap?1:b8>=6||(b8===3&&A.E>0.7)?1:0;SC.wk+=(show-SC.wk)*(1-Math.exp(-dt*6));
  const pal=PAL[Math.max(0,A.song)%6];for(let i=0;i<3;i++)u.uP.value[i].lerp(pal[i],1-Math.exp(-dt*2));
  u.uB.value.set(Math.floor(calm?A.b/8:A.b)%4096,calm?0.5:A.phase,calm?0.3:A.bass,A.E);u.uA.value.set(on,SC.k,SC.p,SC.mix);u.uW.value.set(SC.w,SC.wk*on,lerp(1.0,1.9,day),calm?1:0);}

// ---------------------------------------------------------------- built a little at a time, then once a frame
const JOBS=[];let built=0,scOn=0;
function jobs(ms){const t0=performance.now();while(JOBS.length&&performance.now()-t0<ms){const j=JOBS[0];if(j.next().done)JOBS.shift();}SHOWV.jobMs=Math.max(SHOWV.jobMs||0,performance.now()-t0);}
function* buildAll(){beamPlan();yield;stageGear();yield;deckGear();yield;yield* gearMesh();screens();yield;for(const c of CARNI.crowd.filter(q=>q.zone==='stage')){const i=PHONE.i=(PHONE.i??-1)+1;if(hsh(i*9+4)<0.36&&(!Q.low||i%3===0)){const f=0.28;PHONE.push([c.x+Math.sin(c.yaw)*f-Math.cos(c.yaw)*0.16,CARNI.stage.y+1.93,c.z+Math.cos(c.yaw)*f+Math.sin(c.yaw)*0.16]);(PHONE.ids||(PHONE.ids=new Set())).add(i);}}
  beams();yield;SHOWV.ready=true;}
let lastT=-1,wasOn=false,avg=0;
function hideAll(){for(const m of [SHOWV.gear,SHOWV.screens,SHOWV.beams])if(m)m.visible=false;for(const L of [BAND,CROWD,DECK,LATE])for(const e of L){e.b.hide();e.on=false;}CROWD.shown=DECK.shown=false;PR.what='';prompt('');quietAll();}
function tick(){const t=uTime.value;if(t===lastT||!CARNI.stage.spots)return;const dt=lastT<0?0:clamp(t-lastT,0,0.1);lastT=t;
  const cx=camera.position.x,cz=camera.position.z,on=CARNI.on&&!S.noAlive&&!SHOWV.off;if(!on){if(wasOn){hideAll();CARNI.beat.src=false;wasOn=false;}/* (each frame: core.js's culling puts back what it hid, over a single 'off') */for(const m of [SHOWV.gear,SHOWV.screens,SHOWV.beams])if(m)m.visible=false;return;}wasOn=true;
  const ds=near(CARNI.stage.x,CARNI.stage.z),dv=near(CARNI.vip.x,CARNI.vip.z),dq=Math.hypot(cx-clamp(cx,497,770),cz-clamp(cz,-344,-268));if(dq>450)return;const t0=performance.now();
  if(!built){built=1;JOBS.push(buildAll());loadBeats();}if(JOBS.length)jobs(3);
  if(dq<320)tickSound(dt);
  if(dq<130&&!asked){asked=true;Promise.all([import('./people.js'),import('./chars2d.js'),import('./performers.js'),import('./faces.js'),import('./actors.js')]).then(([p,c,f,g,a])=>{PP=p;C2D=c;seatAt=f.seatAt;FC=g;AC=a;}).catch(e=>{SHOWV.err=String(e);console.warn('[carnshow] people',e);});}
  if(PP&&PP.PEOPLE.ready&&!SHOWV.people&&!JOBS.length&&!SHOWV.pj){SHOWV.pj=true;const K0=PP.PEOPLE.kits.man;CLIPD=K0&&K0.clips||null;JOBS.push(peopleBuild());}
  const open=CARNI.open>0.5,day=TOD.dayK??1,dark=1-smooth(0.12,0.45,day),wn=CARNI.winter;
  if(SHOWV.ready){const g=SHOWV.gear;g.visible=Math.min(ds,dv)<150;const L=gearU.uL.value,A=SHOW.stage,D=SHOW.dj,q=CTL.calm?0.5:1,o=CARNI.open;L[1]=0.5+0.9*o;L[2]=SHOW.band*(0.35+1.3*q*A.bass*Math.exp(-A.phase*2.2));L[3]=SHOW.djOn*(0.45+1.4*q*D.bass*Math.exp(-D.phase*2.2));L[4]=wn?1.6*o:0;L[5]=o*(0.25+0.55*dark);
    if(g.visible){const U=gearU.uM.value;U[PRT.crash].copy(SHOWV.crash).multiply(T(0,0,0,SHOW.band>0.4&&!A.gap?0.22*Math.sin(A.phase*9)*Math.exp(-A.phase*1.5)*(Math.floor(A.b)%4===0?1:0.15):0,0,0));U[PRT.hat].copy(SHOWV.hat).multiply(T(0,SHOW.band>0.4&&!A.gap?0.012*Math.exp(-((A.phase*2)%1)*6):0,0));
      const sp=t*3.49*(SHOW.djOn>0.3?1:0);U[PRT.platA].copy(SHOWV.platA).multiply(T(0,0,0,0,-sp,0));U[PRT.platB].copy(SHOWV.platB).multiply(T(0,0,0,0,-sp*1.02-1,0));if(wn)U[PRT.winter].identity();else U[PRT.winter].copy(hideM);
      const v=CARNI.vip;if(WT.bowl&&open)U[PRT.bowl].copy(T(v.x-O0.x,v.y+v.floor-O0.y,v.z-O0.z,0,v.yaw,0)).multiply(T(v.bowl[0],0.004,v.bowl[1],0,0.6,0));else U[PRT.bowl].copy(hideM);if(!DECK.length||dv>110)for(const p of [PRT.bottle,PRT.glass,PRT.shaker])U[p].copy(hideM);}
    const want=SHOW.band*(A.gap?0.75:1);scOn+=(want-scOn)*(1-Math.exp(-dt*1.5));const sv=SHOWV.screens;sv.visible=ds<420;if(sv.visible)screenTick(dt,scOn,day);
    const bv=dark>0.02&&Math.min(ds,dv)<380&&(SHOW.band>0.02||SHOW.djOn>0.02);SHOWV.beams.visible=(bv||SHOWV.beamLeft)&&beamTick(dt,bv?dark:0);SHOWV.beamLeft=SHOWV.beams.visible&&bv;}
  if(SHOWV.people&&!SHOWV.pd){SHOWV.pd=true;for(const e of CROWD)e.lift=PHONE.ids?PHONE.ids.has(e.i):e.q<0.3;}
  const full=CARNI.open*(0.5+0.5*SHOW.night)*(wn?0.8:1);
  if(SHOWV.pd&&dq<130){const m=mikoTick(dt);bandTick(dt);crowdTick(dt,open?(SHOW.band>0.4?full:full*0.12):0);deckTick(dt,open,full*0.98+0.01,m);lateTick(dt,open);bandsTick(day,open);SHOWV.far=false;}
  else if(SHOWV.pd&&!SHOWV.far){SHOWV.far=true;for(const L of [BAND,CROWD,DECK,LATE])for(const e of L){e.b.hide();e.on=false;}if(WB.m)WB.m.visible=false;PR.what='';prompt('');}
  avg+=(performance.now()-t0-avg)*0.05;SHOWV.ms=avg;}
/* it hooks itself in after the ground's own tick (carnival.js), so the places are there. ?carnival=0: nothing here ever runs */
if(CARNI.on){const prev=scene.onBeforeRender;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);try{tick();}catch(e){if(!SHOWV.err)console.warn('[carnshow] tick',e);SHOWV.err=String(e&&e.stack||e);}};}
SHOWV.lists={BAND,CROWD,DECK,LATE,WT};SHOWV.sound=SHOW;
