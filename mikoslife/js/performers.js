// ============================================================================
//  MIKO — performers: the town's musicians, painters and showmen as real people (people.js bodies, with playing poses baked
//  over their idle or seated clips), their instruments drawn instanced from the hands every frame (a guitar's neck runs to the
//  fretting hand, an accordion's bellows stretch between the two), and the gear they sit at or paint on (easels and canvases,
//  stools, a piano, a drum kit), built once per site as one mesh.
// ============================================================================
import {THREE,scene,camera,mat,noFilt} from './core.js';
import {Body,PEOPLE,seeded,PropSet,bake,M4,HOOK,LEASH,boneAt,FLAT} from './people.js';

const V3=THREE.Vector3,_a=new V3(),_b=new V3(),_c=new V3(),_d=new V3(),_e=new V3(),_X=new V3(),_Y=new V3(),_Z=new V3(),_F=new V3(),_L=new V3(),_U=new V3(0,1,0),_m=new THREE.Matrix4();
const LM=(o={})=>new THREE.MeshLambertMaterial({vertexColors:true,...o});
const CYL=new THREE.CylinderGeometry(1,1,1,12),CYL6=new THREE.CylinderGeometry(1,1,1,6),BOX=new THREE.BoxGeometry(1,1,1),SPH=new THREE.SphereGeometry(1,12,8);
/* a rod between two points (radius r0 at a, r1 at b) */
function rod(P,a,b,r0,r1,col,g=CYL){const d=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();if(L<1e-5)return;const q=new THREE.Quaternion().setFromUnitVectors(_U,d.clone().normalize());
  const geo=r0===r1?g:new THREE.CylinderGeometry(r1,r0,1,g===CYL6?6:12);P.push([geo,new THREE.Matrix4().compose(new V3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),q,new V3(r0===r1?r0:1,L,r0===r1?r0:1)),col]);}
/* an outline from a half-width profile w(x), x0..x1 (symmetric about the x axis) */
function outline(x0,x1,w,n=40){const s=new THREE.Shape();for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=Math.max(0.0005,w(x));i?s.lineTo(x,y):s.moveTo(x,y);}for(let i=n;i>=0;i--){const x=x0+(x1-x0)*i/n;s.lineTo(x,-Math.max(0.0005,w(x)));}return s;}
const circ=(c,r)=>x=>{const d=r*r-(x-c)*(x-c);return d>0?Math.sqrt(d):0;};
/* a flat body: the outline extruded (back at z = -depth, top at 0) and a top plate in its own colour */
function slab(P,shape,depth,bev,side,top,m=new THREE.Matrix4()){const ex=new THREE.ExtrudeGeometry(shape,{depth:depth-bev*2,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:8}).translate(0,0,-depth+bev);
  P.push([ex,m,side]);if(top!==undefined)P.push([new THREE.ShapeGeometry(shape,8).translate(0,0,0.0015),m,top]);}

// ---------------------------------------------------------------- the instruments (each in its own frame; see place* below)
/* acoustic guitar: origin over the soundhole, +x up the neck, +z out of the top */
function guitarGeo(){const P=[],gw=x=>Math.max(circ(-0.17,0.19)(x),circ(0.08,0.142)(x),x>-0.1&&x<0.04?0.118:0);
  slab(P,outline(-0.36,0.222,gw),0.1,0.012,0x6a2c14,0xdcae6a);
  P.push([new THREE.CircleGeometry(0.044,20),M4(0,0,0.003),0x1a0e08],[new THREE.RingGeometry(0.044,0.056,20),M4(0,0,0.0025),0x5a3418],[BOX,M4(-0.17,0,0.008,0,0,0,0.03,0.15,0.012),0x3a1e0e],[BOX,M4(-0.171,0,0.016,0,0,0,0.006,0.13,0.004),0xf0e8d8]);
  P.push([BOX,M4(0.43,0,-0.018,0,0,0,0.46,0.05,0.028),0x5a3218],[BOX,M4(0.42,0,0.0,0,0,0,0.44,0.054,0.007),0x24160c],[BOX,M4(0.735,0,-0.012,0,-0.22,0,0.18,0.075,0.016),0x2a1a0e]);
  for(let i=0;i<6;i++){P.push([BOX,M4(0.32,(i-2.5)*0.0085,0.007,0,0,0,0.98,0.0016,0.0016),0xd8d6cc]);P.push([CYL,M4(0.71+(i%3)*0.045,(i<3?1:-1)*0.046,-0.012,0,0,Math.PI/2,0.006,0.03,0.006),0xd0d0c8]);}
  return bake(P);}
/* the electric guitar / bass: an offset double-cutaway body; for the bass a longer neck and four strings */
function electricGeo(bass){const P=[],k=bass?1:0.86,s=new THREE.Shape();const pts=[[-0.3,0],[-0.29,0.12],[-0.22,0.178],[-0.12,0.168],[-0.04,0.118],[0.06,0.138],[0.15,0.18],[0.13,0.1],[0.07,0.064],[0.07,-0.064],[0.11,-0.1],[0.09,-0.142],[0,-0.15],[-0.1,-0.17],[-0.22,-0.178],[-0.29,-0.12],[-0.3,0]].map(([x,y])=>new THREE.Vector2(x*k,y*k));
  s.moveTo(pts[0].x,pts[0].y);s.splineThru(pts.slice(1));const col=bass?0x8a2418:0xb8481c;slab(P,s,0.045,0.008,col,col);
  const pg=new THREE.Shape();const pp=[[-0.12,0.1],[-0.02,0.09],[0.06,0.1],[0.06,-0.05],[-0.03,-0.1],[-0.15,-0.12],[-0.2,-0.04]].map(([x,y])=>new THREE.Vector2(x*k,y*k));pg.moveTo(pp[0].x,pp[0].y);pg.splineThru(pp.slice(1));pg.lineTo(pp[0].x,pp[0].y);
  P.push([new THREE.ShapeGeometry(pg,8).translate(0,0,0.003),new THREE.Matrix4(),0xf0ece2]);
  for(const x of bass?[-0.07]:[-0.13,-0.06,0.01])P.push([BOX,M4(x*k,0,0.007,0,0,0,0.022,0.075*k,0.008),0x18181a]);P.push([BOX,M4(-0.2*k,0,0.007,0,0,0,0.02,0.07*k,0.008),0xc8c8c4]);
  const nl=bass?0.86:0.6,n0=0.07*k;P.push([BOX,M4(n0+nl/2,0,-0.012,0,0,0,nl,bass?0.046:0.044,0.022),0xd8b47a],[BOX,M4(n0+nl/2-0.01,0,0.002,0,0,0,nl-0.02,bass?0.048:0.046,0.006),bass?0x3a2414:0xc89a5a],[BOX,M4(n0+nl+0.09,0.012,-0.012,0,0,0,0.2,0.07,0.014),0xd8b47a]);
  const ns=bass?4:6;for(let i=0;i<ns;i++){P.push([BOX,M4((n0+nl)/2-0.1*k,(i-(ns-1)/2)*(bass?0.011:0.0075),0.008,0,0,0,n0+nl+0.2*k,0.0016,0.0016),0xd8d6cc]);P.push([CYL,M4(n0+nl+0.03+i*0.035,0.05,-0.012,0,0,0,0.007,0.03,0.007),0xd0d0c8]);}
  return bake(P);}
/* violin: origin at the tail (the chin end), +x to the scroll, +z out of the top; and the bow (+x from the frog to the tip) */
const violinW=x=>Math.max(circ(0.09,0.102)(x),circ(0.272,0.082)(x),x>0.15&&x<0.22?0.056:0);
function violinGeo(k=1,dark=false){const P=[],sc=M4(0,0,0,0,0,0,k,k,k);slab(P,outline(0,0.356,violinW),0.038,0.007,dark?0x4a1c08:0x7a2a0c,dark?0x6a2c10:0xb0561c,sc);
  const S=(g,m,c)=>P.push([g,m.premultiply(sc),c]);
  S(BOX,M4(0.31,0,0.012,0,0.06,0,0.27,0.026,0.006),0x141210);S(BOX,M4(0.43,0,-0.012,0,0,0,0.15,0.024,0.022),0x7a3a12);S(BOX,M4(0.53,0,-0.012,0,0,0,0.075,0.024,0.026),0x6a2c0c);
  S(new THREE.TorusGeometry(0.016,0.007,5,12),M4(0.575,0,-0.012,Math.PI/2,0,0),0x6a2c0c);S(BOX,M4(0.07,0,0.007,0,0,0,0.08,0.03,0.006),0x161412);S(BOX,M4(0.018,0.03,0.01,0,0,0,0.04,0.05,0.012),0x161412);
  S(BOX,M4(0.162,0,0.012,0,0,0,0.004,0.042,0.022),0xd8c090);for(let i=0;i<4;i++)S(BOX,M4(0.27,(i-1.5)*0.006,0.016,0,0.03,0,0.42,0.0012,0.0012),0xd8d6cc);
  for(const sd of [-1,1])S(BOX,M4(0.15,sd*0.04,0.002,0,0,sd*0.4,0.045,0.004,0.002),0x1a0e08);/* the f-holes */
  return bake(P);}
function bowGeo(){const P=[];rod(P,[0,0,0],[0.74,0,0],0.0055,0.004,0x5a2a10);P.push([BOX,M4(0.03,-0.014,0,0,0,0,0.05,0.022,0.014),0x141212],[BOX,M4(0.38,-0.011,0,0,0,0,0.7,0.002,0.009),0xf2eee2],[BOX,M4(0.735,-0.007,0,0,0,0,0.014,0.016,0.008),0xe8e4d8]);return bake(P);}
/* accordion: the two ends (+x the bass side, the left hand), the bellows a unit wide along x (scaled to the hands' span) */
function accEndGeo(treble){const P=[],sd=treble?-1:1,red=0xa41c28;P.push([BOX,M4(sd*0.05,0,0,0,0,0,0.1,0.38,0.21),red],[BOX,M4(sd*0.1015,0,0,0,0,0,0.003,0.33,0.17),0xd8d4cc]);
  if(treble){P.push([BOX,M4(-0.035,0,0.12,0,0,0,0.05,0.34,0.035),0xf6f2e8]);for(let i=0;i<11;i++)if(i%7!==2&&i%7!==6)P.push([BOX,M4(-0.025,-0.15+i*0.03,0.136,0,0,0,0.03,0.016,0.012),0x141414]);}
  else for(let i=0;i<5;i++)for(let j=0;j<6;j++)P.push([CYL,M4(0.103,-0.12+j*0.045,-0.07+i*0.035,0,0,Math.PI/2,0.008,0.012,0.008),0xf2eee6]);
  P.push([BOX,M4(sd*0.05,0.2,0,0,0,0,0.06,0.025,0.06),0xd8d4cc]);return bake(P);}
function bellowsGeo(){const P=[];for(let i=0;i<10;i++){const x=-0.5+(i+0.5)*0.1,o=i%2;P.push([BOX,M4(x,0,0,0,0,0,0.1,o?0.35:0.37,o?0.185:0.205),o?0x1c1a1e:0x2a2830]);P.push([BOX,M4(x+0.045,0,0,0,0,0,0.01,0.372,0.207),0xe8e0d0]);}return bake(P);}
/* saxophone: origin at the mouthpiece, +y up the horn, +z ahead (the bell turns up and forward) */
function saxGeo(){const P=[],br=0xd8a440;rod(P,[0,0,0],[0,-0.03,0.05],0.007,0.008,0x161616);rod(P,[0,-0.03,0.05],[0,-0.1,0.085],0.009,0.012,br);rod(P,[0,-0.1,0.085],[0,-0.14,0.085],0.012,0.016,br);
  const B=[[0,-0.14,0.085],[0,-0.3,0.075],[0,-0.46,0.066],[0,-0.56,0.07]];for(let i=0;i<3;i++)rod(P,B[i],B[i+1],0.016+i*0.008,0.024+i*0.008,br);
  const bend=new THREE.TorusGeometry(0.045,0.034,8,12,Math.PI);P.push([bend,M4(0,-0.56,0.115,0,Math.PI/2,Math.PI),br]);rod(P,[0,-0.56,0.16],[0,-0.44,0.17],0.036,0.044,br);
  P.push([new THREE.LatheGeometry([[0.044,0],[0.05,0.03],[0.064,0.06],[0.085,0.08],[0.088,0.086]].map(([r,y])=>new THREE.Vector2(r,y)),14),M4(0,-0.44,0.17),br]);
  for(let i=0;i<7;i++)P.push([CYL,M4(0,-0.18-i*0.05,0.1+i*0.004+0.014,Math.PI/2,0,0,0.011,0.006,0.011),0xf0e6d0]);for(let i=0;i<4;i++)P.push([CYL,M4(0.03,-0.25-i*0.07,0.085,0,0,Math.PI/2,0.012,0.008,0.012),0xc89838]);
  return bake(P);}
/* trumpet: origin at the mouthpiece, +z out to the bell, the valves upright */
function trumpetGeo(){const P=[],br=0xe0b048;rod(P,[0,0,0],[0,0,0.04],0.006,0.009,0xd8d8d0);rod(P,[0,0,0.04],[0,0,0.31],0.006,0.006,br);rod(P,[0,-0.055,0.04],[0,-0.055,0.4],0.008,0.008,br);
  P.push([new THREE.TorusGeometry(0.0275,0.006,6,12,Math.PI),M4(0,-0.0275,0.04,0,-Math.PI/2,Math.PI/2),br],[new THREE.TorusGeometry(0.0275,0.006,6,12,Math.PI),M4(0,-0.0275,0.31,0,Math.PI/2,Math.PI/2),br]);
  for(let i=0;i<3;i++){const z=0.17+i*0.03;rod(P,[0,-0.075,z],[0,0.02,z],0.011,0.011,br);rod(P,[0,0.02,z],[0,0.045,z],0.006,0.006,br);P.push([CYL,M4(0,0.05,z,0,0,0,0.011,0.008,0.011),0xf2ead8]);}
  P.push([new THREE.LatheGeometry([[0.009,0],[0.014,0.05],[0.024,0.09],[0.045,0.115],[0.062,0.124]].map(([r,y])=>new THREE.Vector2(r,y)),14),M4(0,-0.055,0.4,Math.PI/2,0,0),br]);
  return bake(P);}
/* double bass: origin at the endpin on the floor, +y up the neck, +z its face */
function ubassGeo(){const P=[],k=3.15,sh=outline(0,0.356,violinW);const m=M4(0,0.13,0,0,0,Math.PI/2,k,k,1);slab(P,sh,0.2,0.02,0x5a240c,0x8a3e14,m);
  rod(P,[0,0,0],[0,0.14,-0.08],0.008,0.01,0x9a9a9a);P.push([BOX,M4(0,1.38,-0.04,0,0,0,0.05,0.42,0.045),0x6a2c0c],[BOX,M4(0,1.22,0.02,0.02,0,0,0.05,0.72,0.012),0x141210],[BOX,M4(0,1.66,-0.04,0,0,0,0.05,0.15,0.05),0x6a2c0c]);
  P.push([new THREE.TorusGeometry(0.035,0.014,5,12),M4(0,1.76,-0.04,0,Math.PI/2,0),0x6a2c0c],[BOX,M4(0,0.52,0.03,0,0,0,0.11,0.006,0.05),0xd8c090],[BOX,M4(0,0.3,0.01,0,0,0,0.07,0.16,0.012),0x161412]);
  for(let i=0;i<4;i++)P.push([BOX,M4((i-1.5)*0.01,0.98,0.03,0,0,0,0.0018,1.0,0.0018),0xd8d6cc]);for(const sd of [-1,1])P.push([BOX,M4(sd*0.11,0.62,0.001,0,0,sd*0.15,0.012,0.14,0.003),0x1a0e08]);
  return bake(P);}
function stickGeo(){const P=[];rod(P,[-0.06,0,0],[0.36,0,0],0.008,0.005,0xdcc08a);P.push([SPH,M4(0.365,0,0,0,0,0,0.008,0.008,0.008),0xe8d4a8]);return bake(P);}
function brushGeo(){const P=[];rod(P,[-0.05,0,0],[0.17,0,0],0.005,0.004,0x8a2a1a);rod(P,[0.17,0,0],[0.2,0,0],0.004,0.0045,0xc8c8c0);rod(P,[0.2,0,0],[0.235,0,0],0.0045,0.001,0xffffff);return bake(P);}
function paletteGeo(){const P=[],s=new THREE.Shape();s.absellipse(0,0,0.16,0.11,0,Math.PI*2,false,0);const h=new THREE.Path();h.absellipse(0.1,0.02,0.018,0.014,0,Math.PI*2,true,0);s.holes.push(h);
  P.push([new THREE.ExtrudeGeometry(s,{depth:0.006,bevelEnabled:false,curveSegments:16}),M4(0,0,0,-Math.PI/2,0,0),0xc89a64]);
  [0xd83a2a,0xf0c030,0x2a5ab0,0xf4f0e8,0x3a8a4a,0x8a3a8a,0x1a1a1a].forEach((c,i)=>{const a=-1.9+i*0.55;P.push([SPH,M4(Math.cos(a)*0.1-0.01,0.008,Math.sin(a)*0.065,0,0,0,0.018,0.006,0.016),c]);});return bake(P);}
function djembeGeo(){const P=[];P.push([new THREE.LatheGeometry([[0.13,0],[0.12,0.05],[0.08,0.2],[0.085,0.26],[0.13,0.38],[0.165,0.5],[0.165,0.56]].map(([r,y])=>new THREE.Vector2(r,y)),16),new THREE.Matrix4(),0x7a4422]);
  P.push([CYL,M4(0,0.565,0,0,0,0,0.17,0.016,0.17),0xe8d6b2],[new THREE.TorusGeometry(0.168,0.012,5,16),M4(0,0.54,0,Math.PI/2,0,0),0x2a1a12],[new THREE.TorusGeometry(0.135,0.01,5,16),M4(0,0.36,0,Math.PI/2,0,0),0x2a1a12]);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;rod(P,[Math.cos(a)*0.165,0.53,Math.sin(a)*0.165],[Math.cos(a+0.26)*0.132,0.37,Math.sin(a+0.26)*0.132],0.003,0.003,0xd8c8a0,CYL6);}return bake(P);}
function bookGeo(){const P=[];for(const sd of [-1,1])P.push([BOX,M4(sd*0.075,0,0,0,0,sd*0.12,0.15,0.006,0.21),0x6a1a1a],[BOX,M4(sd*0.072,0.008,0,0,0,sd*0.12,0.14,0.01,0.2),0xf2ece0]);return bake(P);}
function hatGeo(){const P=[];P.push([CYL,M4(0,0.075,0,0,0,0,0.088,0.15,0.092),0x1c1a1e],[CYL,M4(0,0.003,0,0,0,0,0.155,0.008,0.16),0x1c1a1e],[CYL,M4(0,0.022,0,0,0,0,0.09,0.03,0.094),0x6a1418]);return bake(P);}
const IP={};let ipOn=false;
function ip(){if(ipOn)return IP;ipOn=true;const l=LM(),d=LM({side:THREE.DoubleSide});
  Object.assign(IP,{gtr:new PropSet(guitarGeo(),d,12),egtr:new PropSet(electricGeo(false),l,12),bass:new PropSet(electricGeo(true),l,8),hofner:new PropSet(violinGeo(2.1,true),l,4),violin:new PropSet(violinGeo(),l,6),bow:new PropSet(bowGeo(),l,6),
    accL:new PropSet(accEndGeo(false),l,6),accR:new PropSet(accEndGeo(true),l,6),bellows:new PropSet(bellowsGeo(),l,6),sax:new PropSet(saxGeo(),l,6),trumpet:new PropSet(trumpetGeo(),l,6),ubass:new PropSet(ubassGeo(),l,6),
    stick:new PropSet(stickGeo(),l,16),brush:new PropSet(brushGeo(),l,16),palette:new PropSet(paletteGeo(),l,16),djembe:new PropSet(djembeGeo(),l,16),ball:new PropSet(new THREE.SphereGeometry(0.042,10,8),new THREE.MeshLambertMaterial(),12),book:new PropSet(bookGeo(),l,6),hat:new PropSet(hatGeo(),l,16),beret:new PropSet(bake([[SPH,M4(0,0.02,0,0,0,0,0.135,0.045,0.135),0x9a1a2a],[CYL,M4(0,0.07,0,0,0,0,0.008,0.02,0.008),0x9a1a2a]]),l,12),phones:new PropSet(bake([[new THREE.TorusGeometry(0.115,0.014,5,16,Math.PI),M4(0,0,0,0,Math.PI/2,0),0x1a1a1e],[CYL,M4(0.115,-0.02,0,0,0,Math.PI/2,0.045,0.035,0.045),0x26262c],[CYL,M4(-0.115,-0.02,0,0,0,Math.PI/2,0.045,0.035,0.045),0x26262c],[new THREE.TorusGeometry(0.03,0.006,4,12),M4(0.134,-0.02,0,0,Math.PI/2,0),0xff8a30],[new THREE.TorusGeometry(0.03,0.006,4,12),M4(-0.134,-0.02,0,0,Math.PI/2,0),0xff8a30]]),l,4)});
  return IP;}

// ---------------------------------------------------------------- placing them, from the hands (Body.hand: 0 right, 1 left, 2 head, 5 neck)
/* a frame from a direction (x) and a rough out-of-plane (z): orthonormal x, y = z × x, z = x × y; scaled, at o */
const _S=new V3();function frameM(o,x,zr,s){_X.copy(x).normalize();_Z.copy(zr).addScaledVector(_X,-zr.dot(_X)).normalize();_Y.crossVectors(_Z,_X);return _m.makeBasis(_X,_Y,_Z).scale(_S.set(s,s,s)).setPosition(o);}
const BALLC=[0xff4a3a,0xffd23f,0x3aa0ff];
function drawInst(b){if(b.cd>75)return;if(FLAT&&!/^(juggle|balloon|reins|djembe)$/.test(b.inst))return;/* (flat people: the instrument, hat and headphones are drawn into the picture, chars2d.js) */const I=ip(),s=b.s,y=b.yaw;_F.set(Math.sin(y),0,Math.cos(y));_L.set(Math.cos(y),0,-Math.sin(y));const R=b.hand(0,_a).clone(),L=b.hand(1,_b).clone(),k=b.inst,lefty=k==='hofner';
  switch(k){
    case 'gtr':case 'egtr':case 'bass':case 'hofner':{const [pk,fr]=lefty?[L,R]:[R,L];_c.copy(fr).sub(pk);/* the neck runs from the picking hand to the fretting hand */
      const o=_e.copy(pk).addScaledVector(_F,-0.035*s).addScaledVector(_c,k==='gtr'?-0.04:-0.02);if(k==='hofner')o.addScaledVector(_c.clone().normalize(),-0.38*s);
      I[k].addM(frameM(o,_c,_F,s));break;}
    case 'violin':{b.hand(5,_c);b.hand(2,_d);const ch=_c.lerp(_d,0.35).addScaledVector(_F,0.07*s).addScaledVector(_L,0.06*s);const x=_e.copy(L).sub(ch);
      const zr=_U.clone().addScaledVector(_L,-0.55);I.violin.addM(frameM(ch,x,zr,s));const br=ch.clone().addScaledVector(x.normalize(),0.15*s).addScaledVector(_U,0.03*s);
      I.bow.addM(frameM(R,br.sub(R),_F,s));break;}
    case 'accordion':{_c.copy(L).sub(R);const w=_c.length(),mid=_e.copy(L).add(R).multiplyScalar(0.5).addScaledVector(_F,0.02*s);_c.normalize();
      I.accL.addM(frameM(_d.copy(L).addScaledVector(_c,-0.11*s),_c,_F,s));I.accR.addM(frameM(_d.copy(R).addScaledVector(_c,0.11*s),_c,_F,s));
      const bw=Math.max(0.04,w-0.42*s);I.bellows.addM(frameM(mid,_c,_F,1).scale(_d.set(bw,s,s)));break;}
    case 'sax':{b.hand(2,_c);const mo=_c.addScaledVector(_F,0.13*s).addScaledVector(_U,-0.02*s);const mid=_d.copy(L).add(R).multiplyScalar(0.5);const up=_e.copy(mo).sub(mid);
      _m.makeBasis(_X.copy(_L).addScaledVector(up.normalize(),-_L.dot(up)).normalize(),up,_Z.crossVectors(_X,up)).scale(_d.set(s,s,s)).setPosition(mo);I.sax.addM(_m);break;}
    case 'trumpet':{b.hand(2,_c);const mo=_c.addScaledVector(_F,0.12*s).addScaledVector(_U,0.0);const fw=_d.copy(_F).addScaledVector(_U,-0.12).normalize();_m.makeBasis(_L,_e.crossVectors(fw,_L),fw).scale(_X.set(s,s,s)).setPosition(mo);I.trumpet.addM(_m);break;}
    case 'ubass':{const base=_c.set(b.px,b.py,b.pz).addScaledVector(_F,0.36*s).addScaledVector(_L,0.1*s);const up=_d.copy(L).addScaledVector(_F,0.04*s).sub(base).normalize();
      _m.makeBasis(_X.crossVectors(up,_F).normalize(),up,_Z.crossVectors(_X,up)).scale(_e.set(s,s,s)).setPosition(base);I.ubass.addM(_m);break;}
    case 'drum':for(const [H,sd] of [[R,-1],[L,1]]){const x=_c.copy(_F).addScaledVector(_U,-0.4).addScaledVector(_L,-sd*0.3);I.stick.addM(frameM(H,x,_U,s));}break;
    case 'djembe':{const base=_c.set(b.px,b.py,b.pz);if(b.seat)base.copy(b.seat).addScaledVector(_F,0.42*s);else base.addScaledVector(_F,0.4*s);base.y=b.gy;I.djembe.add(base.x,base.y,base.z,y,-0.12,0,s);break;}
    case 'paint':{I.brush.addM(frameM(R,_c.copy(_F).addScaledVector(_U,0.35).addScaledVector(_L,0.15),_U,s));I.palette.add(L.x+_L.x*0.06*s,L.y-0.01,L.z+_L.z*0.06*s,y+0.4,0,0.1,s);break;}
    case 'juggle':{const tt=(b.t/0.6)%1;for(let i=0;i<3;i++){const ph=(tt*1.5+i/3)%1,a=ph<0.5?ph*2:(ph-0.5)*2,from=ph<0.5?R:L,to=ph<0.5?L:R;
      _c.copy(from).lerp(to,a);_c.y+=Math.sin(a*Math.PI)*(ph<0.5?0.75:0.18)*s+0.05;_c.addScaledVector(_F,0.08*s);I.ball.add(_c.x,_c.y,_c.z,0,0,0,s,BALLC[i]);}break;}
    case 'book':{_c.copy(L).add(R).multiplyScalar(0.5).addScaledVector(_U,0.03);I.book.add(_c.x,_c.y,_c.z,y,-0.7,0,s);break;}
    case 'balloon':{if(b.bal)for(const q of b.bal)LEASH.seg(R,q,0,1);break;}/* the balloon seller: a string from his hand to each balloon */
    case 'reins':{if(b.reinTo)for(const H of [R,L]){_c.copy(b.reinTo).addScaledVector(_L,(H===L?0.12:-0.12));for(let k2=0;k2<6;k2++)LEASH.seg(H,_c,k2/6,(k2+1)/6);}break;}
  }
  /* hats and headphones ride the head: set off from the head bone along its own up (crown from the point below it, as people.js
     does for caps), tilted with it; a bowed head (the DJ over his decks, a violinist) no longer pushes its face through the band */
  if(!FLAT&&(b.hat||b.beret||b.phones)){b.hand(2,_c);let pi=0,ro=0;_U2.set(0,1,0);if(b.h.kit.tn>8){b.hand(7,_d);b.hand(8,_e);_U2.copy(_d).sub(_e).normalize();const fx=_F.x,fz=_F.z;pi=Math.atan2(_U2.x*fx+_U2.z*fz,_U2.y);ro=-Math.atan2(_U2.x*fz-_U2.z*fx,_U2.y);}
    if(b.hat){_d.copy(_c).addScaledVector(_U2,0.22*s);I.hat.add(_d.x,_d.y,_d.z,y,pi-0.06,ro,s*1.0);}/* (the head a touch big: the hat sits up) */
    if(b.beret){_d.copy(_c).addScaledVector(_U2,0.235*s);I.beret.add(_d.x,_d.y,_d.z,y,pi-0.1,ro+0.18,s*1.04);}
    if(b.phones){_d.copy(_c).addScaledVector(_U2,0.113*s);I.phones.add(_d.x,_d.y,_d.z,y,pi-0.15,ro,s*1.09);}}}
const _U2=new V3();
HOOK.inst=drawInst;HOOK.ends.push(()=>{if(ipOn)for(const k in IP)IP[k].end();});

/* where a body goes so that, in a seated clip, its hips sit on a seat whose top centre is x, y, z (facing yaw) */
export function seatAt(b,clip,x,y,z,yaw,out){const K=PEOPLE.kits[b.kit];if(!K)return null;const s=b.s;boneAt(K,clip,6,_a);const fx=Math.sin(yaw),fz=Math.cos(yaw),lx=Math.cos(yaw),lz=-Math.sin(yaw);
  out[0]=x-(lx*_a.x+fx*_a.z)*s+fx*0.03;out[1]=y-(_a.y-0.1)*s;out[2]=z-(lz*_a.x+fz*_a.z)*s+fz*0.03;return out;}
// ---------------------------------------------------------------- a performer: one body, one clip, in place
const SEAT_CLIPS=new Set(['gtrS','accordion','piano','drum','djembe','paint','reins','book','sit']);
export const PERF=[];
let SEED=7000;
/* o: x, z (feet, or the seat's centre for a seated clip), y (the ground, or the seat's top), yaw, clip, inst, kit ('man' / 'woman'),
   look overrides {skin, hair, top, layer, bottoms, shoes}, s (scale), sway (0..1), far (metres it shows within) */
export class Performer{
  constructor(o){this.o=o;const r=seeded(o.seed||++SEED*13+5);this.kit=o.kit||(r()<0.5?'man':'woman');this.bd=new Body(r,{kit:this.kit,prop:null,scarf:o.scarf??r()<0.3,s:o.s||1,inst:o.inst||null,lod:o.lod});
    this.bd.hat=!!o.hat;this.bd.beret=!!o.beret;this.bd.phones=!!o.phones;this.bd.cap=0;/* (a performer's head is theirs: no street tuque, which the ones with empty hands drew under a top hat) */this.bd.reinTo=null;this.ph=r()*10;this.x=o.x;this.z=o.z;this.y=o.y;this.yaw=o.yaw||0;this.clip=o.clip||'idle';this.rate=o.rate||1;this.far=o.far||70;this.vis=true;this.on=false;
    const L=o.look;if(L){const a=this.bd.look.a,b=this.bd.look.b;if(L.skin!==undefined)a[0]=L.skin;if(L.hair!==undefined)a[1]=L.hair;if(L.top!==undefined)a[2]=L.top;if(L.layer!==undefined)b[0]=L.layer;if(L.bottoms!==undefined)b[1]=L.bottoms;if(L.shoes!==undefined)b[2]=L.shoes;}
    this.bd.t=r()*4;this.bd.gy=o.gy??o.y;if(!o.rate)this.rate=0.9+r()*0.2;/* (each player their own tempo: no two buskers strum in step) */PERF.push(this);}
  get ready(){return this.bd.ready;}
  /* where the body stands: for a seated clip the hips go over the seat, the seat's top under them */
  spot(){const b=this.bd;if(!b.ready)return null;if(!(SEAT_CLIPS.has(this.clip)&&this.o.seat!==false))return [this.x,this.y,this.z];b.seat=new V3(this.x,this.y,this.z);return seatAt(b,this.clip,this.x,this.y,this.z,this.yaw,[]);}
  update(dt,t){const b=this.bd;if(!b.ready||!this.vis){b.hide();this.on=false;return;}const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,cd=Math.hypot(this.x-cx,(this.y||0)-cy,this.z-cz);
    if(cd>this.far){b.hide();this.on=false;return;}const p=this.sp||(this.sp=this.spot());if(!p)return;b.play(this.clip,dt,this.rate);
    const sw=this.o.sway??0.5,ph=t*1.1+this.ph,bob=this.o.bob?Math.abs(Math.sin(t*this.o.bob+this.ph))*0.025:0;
    this.on=b.show(p[0],p[1]+bob,p[2],this.yaw+Math.sin(ph*0.37)*0.05*sw,cd,Math.sin(ph*0.9)*0.025*sw+(this.pitch||0),Math.sin(ph*0.6)*0.035*sw+(this.roll||0));}/* (pitch, roll: a body swinging on a trapeze) */
  hide(){this.bd.hide();this.on=false;}
}
export function updatePerformers(dt,t){for(const p of PERF)if(!p.ext)p.update(dt,t);}/* (the events' own performers are driven by events.js) */

// ---------------------------------------------------------------- their gear: built once per site, merged
export function gearMesh(parts){const g=bake(parts);const m=new THREE.Mesh(g,LM());m.matrixAutoUpdate=false;scene.add(m);return m;}
/* stretched canvases with paintings on them: one atlas of little Montréal scenes, 4 × 2 */
let ATLAS=null;
function atlas(){if(ATLAS)return ATLAS;const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const SK=[['#f4b27a','#e86a5a','#5a4a8a'],['#9ad0f0','#f0e8d0','#f8c890'],['#2a2a5a','#6a4a8a','#f0a060'],['#f8d8a0','#f0a080','#a8c8e0'],['#bcd8e8','#e8e0d0','#d8c0a0'],['#1a2240','#3a3a6a','#c8a060'],['#f0c8a0','#e89070','#8a6a9a'],['#d8e8f0','#a8c8d8','#e8d8b8']];
  for(let i=0;i<8;i++){const x0=(i%4)*256,y0=Math.floor(i/4)*256,[a,b2,c2]=SK[i],gr=g.createLinearGradient(0,y0,0,y0+256);gr.addColorStop(0,c2);gr.addColorStop(0.55,b2);gr.addColorStop(1,a);g.fillStyle=gr;g.fillRect(x0,y0,256,256);
    if(i%3===0){g.fillStyle='rgba(255,240,200,0.9)';g.beginPath();g.arc(x0+60+rnd()*130,y0+70+rnd()*40,18+rnd()*14,0,7);g.fill();}
    const hz=y0+150+rnd()*30;for(let k=0;k<9;k++){const bw=18+rnd()*34,bh=40+rnd()*80,bx=x0+k*28+rnd()*10-10;g.fillStyle=['#5a3a3a','#7a5a4a','#3a3a4a','#8a6a5a','#4a4a5a'][k%5];g.fillRect(bx,hz-bh,bw,bh+120);
      if(rnd()<0.6){g.beginPath();g.moveTo(bx-3,hz-bh);g.lineTo(bx+bw/2,hz-bh-14-rnd()*12);g.lineTo(bx+bw+3,hz-bh);g.fill();}g.fillStyle='rgba(255,210,120,0.8)';for(let w=0;w<5;w++)if(rnd()<0.5)g.fillRect(bx+3+rnd()*(bw-8),hz-bh+8+rnd()*(bh-10),4,6);}
    if(i===2||i===5){g.fillStyle='#c8ccd4';g.beginPath();g.ellipse(x0+170,hz-120,26,34,0,Math.PI,0);g.fill();g.fillRect(x0+144,hz-120,52,40);}/* a silver dome (Bonsecours) */
    for(let k=0;k<260;k++){const px=x0+rnd()*256,py=y0+rnd()*256;g.fillStyle=`rgba(${200+rnd()*55|0},${170+rnd()*70|0},${120+rnd()*90|0},0.18)`;g.fillRect(px,py,6+rnd()*10,2+rnd()*3);}/* brush strokes */
    g.fillStyle=['#3a5a3a','#6a4a2a','#2a3a5a'][i%3];g.globalAlpha=0.55;g.fillRect(x0,y0+215,256,41);g.globalAlpha=1;g.strokeStyle='#f4efe4';g.lineWidth=5;g.strokeRect(x0+2.5,y0+2.5,251,251);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return ATLAS=t;}
/* canvases: [x, y, z, ry, w, h, pitch, painting index, face sign]; the painting on the side the painter sees */
export function canvasMesh(list){const pos=[],uv=[],idx=[];const q=new THREE.Quaternion(),e=new THREE.Euler(),v=new V3();
  for(const [x,y,z,ry,w,h,pi,k,fs] of list){q.setFromEuler(e.set(pi,ry,0,'YXZ'));const u0=(k%4)/4,v0=1-Math.floor((k%8)/4)/2-0.5,n=pos.length/3;
    for(const [cx,cy] of [[-1,0],[1,0],[1,1],[-1,1]]){v.set(cx*w/2*fs,cy*h,0).applyQuaternion(q);pos.push(x+v.x,y+v.y,z+v.z);uv.push(u0+(cx+1)/2*0.25,v0+cy*0.5);}idx.push(n,n+1,n+2,n,n+2,n+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  g.computeBoundingSphere();const C=g.boundingSphere.center.clone(),r=g.boundingSphere.radius;g.translate(-C.x,-C.y,-C.z);
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:atlas(),emissive:0x2a2420,side:THREE.DoubleSide}));m.position.copy(C);scene.add(m);m.updateMatrixWorld();noFilt(m,0.92,0.45,60+r);return m;}/* (2026-12-01, the owner: the street painters' canvases never filtered either, like the art alley's: core.js noFilt; centred so its distance test works) */
/* a round leather pouf of a stool (h high, r wide), a wooden crate, a piano stool */
export function stoolParts(P,x,y,z,h=0.5,r=0.215,col=0x6a3a22){P.push([new THREE.CylinderGeometry(r,r*0.96,h-0.05,14),M4(x,y+(h-0.05)/2,z),col],[new THREE.CylinderGeometry(r*0.97,r,0.05,14),M4(x,y+h-0.025,z),0x8a5a36],[new THREE.TorusGeometry(r,0.012,5,16),M4(x,y+h*0.45,z,Math.PI/2,0,0),0xc8a050]);}
/* an upright piano (its keyboard on the player's side: +z of its frame toward the player) */
export function pianoParts(P,x,y,z,ry){const c=Math.cos(ry),s=Math.sin(ry),at=(lx,ly,lz)=>[x+c*lx+s*lz,y+ly,z-s*lx+c*lz],R=(lx,ly,lz,sx,sy,sz,col,rx=0)=>P.push([BOX,mat(...at(lx,ly,lz),rx,ry,0,sx,sy,sz),col]);
  const K=0x1a1214;R(0,0.65,-0.12,1.5,1.3,0.55,K);R(0,1.31,-0.12,1.56,0.04,0.6,K);R(0,0.73,0.24,1.42,0.05,0.22,0xf4f0e6);R(0,0.76,0.13,1.46,0.08,0.06,K);for(let i=0;i<36;i++)if(i%7!==2&&i%7!==6)R(-0.66+i*0.037,0.765,0.2,0.016,0.02,0.12,0x101010);
  R(0,1.0,0.17,1.3,0.3,0.03,0x2a1a1c);for(const sd of [-1,1]){R(sd*0.72,0.36,0.25,0.06,0.72,0.08,K);R(sd*0.72,0.04,0.3,0.06,0.08,0.12,K);}R(0,0.08,0.22,0.12,0.06,0.04,0xc8a050);
  R(0,0.46,0.75,0.8,0.06,0.36,K);for(const sx of [-1,1])for(const sz of [-1,1])R(sx*0.35,0.22,0.75+sz*0.14,0.05,0.44,0.05,K);/* the bench */}
/* a drum kit: kick, snare, two toms, floor tom, hi-hat, ride and crash, the throne (its frame: +z toward the drummer) */
export function drumParts(P,x,y,z,ry,shell=0xa01c22){const c=Math.cos(ry),s=Math.sin(ry),at=(lx,ly,lz)=>[x+c*lx+s*lz,y+ly,z-s*lx+c*lz],CH=0xc8ccd2,W=0xf4f0e8,BR=0xd0a848;
  const drum=(lx,ly,lz,r,d,rx=0,rz=0)=>{P.push([CYL,mat(...at(lx,ly,lz),rx,ry,rz,r,d,r),shell]);P.push([CYL,mat(...at(lx,ly,lz),rx,ry,rz,r*0.98,d+0.006,r*0.98),W]);};
  drum(0,0.3,-0.25,0.28,0.4,Math.PI/2);P.push([CYL,mat(...at(0,0.3,-0.04),Math.PI/2,ry,0,0.27,0.01,0.27),0x1a1a1a]);
  drum(0.1,0.62,0.12,0.18,0.14);rod(P,at(0.1,0,0.12),at(0.1,0.55,0.12),0.01,0.01,CH);drum(-0.14,0.78,-0.22,0.14,0.16,0.3);drum(0.16,0.8,-0.2,0.15,0.17,0.3);drum(-0.42,0.45,0.08,0.2,0.36);
  for(const [lx,lz,h,r] of [[0.42,0.06,0.9,0.18],[-0.5,-0.32,1.15,0.24],[0.42,-0.42,1.3,0.2]]){rod(P,at(lx,0,lz),at(lx,h,lz),0.01,0.01,CH);P.push([CYL,mat(...at(lx,h,lz),0.08,ry,0,r,0.006,r),BR]);if(lx>0.4&&lz>0)P.push([CYL,mat(...at(lx,h-0.03,lz),0,ry,0,r,0.006,r),BR]);}
  P.push([CYL,mat(...at(0,0.48,0.62),0,ry,0,0.2,0.08,0.2),0x1a1a1a]);rod(P,at(0,0,0.62),at(0,0.44,0.62),0.02,0.02,CH);}
/* a slatted wooden crate round a box w × h × d (the busker's seat) */
export function crateParts(P,x,y,z,ry,w=0.52,h=0.44,d=0.44){const c=Math.cos(ry),s=Math.sin(ry),at=(lx,lz)=>[x+c*lx+s*lz,z-s*lx+c*lz],WD=0xa07444,WD2=0x7a5430;
  for(let i=0;i<3;i++){const yy=y+0.02+i*h/3;for(const [lx,lz,sx,sz] of [[0,d/2,w,0.016],[0,-d/2,w,0.016],[w/2,0,0.016,d],[-w/2,0,0.016,d]]){const [px,pz]=at(lx,lz);P.push([BOX,mat(px,yy+h/7,pz,0,ry,0,sx,h/3.6,sz),i%2?WD:WD2]);}}
  P.push([BOX,mat(x,y+h-0.012,z,0,ry,0,w+0.02,0.024,d+0.02),WD]);for(const [lx,lz] of [[w/2,d/2],[-w/2,d/2],[w/2,-d/2],[-w/2,-d/2]]){const [px,pz]=at(lx,lz);P.push([BOX,mat(px,y+h/2,pz,0,ry,0,0.04,h,0.04),WD2]);}}
/* Place Jacques-Cartier's painters: the map's easels and stools (thin sticks, a plain board) sheathed in proper ones at the same spots,
   each canvas with a painting on the painter's side; the caricaturists get a stool, a sketch board on their table and a sitter */
const LEG6=new THREE.CylinderGeometry(1,1,1,6).translate(0,0.5,0),BOXB=new THREE.BoxGeometry(1,1,1).translate(0,0.5,0);
export function paintersGear(list,heightAt,mk){const P=[],cv=[],W=0x9a6a3e,E=new THREE.Euler(),Q=new THREE.Quaternion(),O=new V3();
  list.forEach((q,i)=>{const gy=heightAt(q.x,q.z),fx=Math.sin(q.face),fz=Math.cos(q.face),c=Math.cos(q.face),s=Math.sin(q.face);
    if(i<5){const ex=q.x+fx*0.9,ez=q.z+fz*0.9,ey=heightAt(ex,ez);
      /* in the easel's own frame (yaw q.face, YXZ like world.js's stand-in under it): the front legs lean back away from the painter, the back
         leg leans in to meet them, the canvas stands on the tray with its back on the front legs at their lean, painted side to the painter
         (the legs used to tilt about the world x, all three the same way, and the canvas toward him, its picture 2 cm off the board) */
      const ln=0.13,zAt=y=>-0.2+y*Math.tan(ln),at=(lx,lz)=>[ex+c*lx+s*lz,ez-s*lx+c*lz];
      for(const sx of [-1,1]){const [x,z]=at(sx*0.3,-0.2);P.push([LEG6,mat(x,heightAt(x,z),z,ln,q.face,0,0.036,1.66,0.036),W]);}{const [x,z]=at(0,0.42);P.push([LEG6,mat(x,heightAt(x,z),z,-0.27,q.face,0,0.036,1.6,0.036),W]);}
      const [bx,bz]=at(0,zAt(1.0)-0.036-0.027),B=mat(bx,ey+1.0,bz,ln,q.face,0,1,1,1),F=(lx,ly,lz,sx,sy,sz,col,g=BOX)=>P.push([g,B.clone().multiply(M4(lx,ly,lz,0,0,0,sx,sy,sz)),col]);
      F(0,0,0,0.8,0.656,0.054,0xf4efe4,BOXB);F(0,-0.015,0,0.86,0.03,0.16,W);F(0,0.67,0.0,0.3,0.035,0.07,W);F(0,0.3,0.045,0.06,0.9,0.025,W);F(0,-0.45,0.06,0.62,0.03,0.025,W);/* tray (deep enough to reach the legs), top clamp, the mast and a crossbar behind */
      Q.setFromEuler(E.set(ln,q.face,0,'YXZ'));O.set(0,0.025,-0.029).applyQuaternion(Q);cv.push([bx+O.x,ey+1.0+O.y,bz+O.z,q.face,0.76,0.61,ln,i,-1]);
      stoolParts(P,q.x,gy,q.z,0.52);mk({x:q.x,y:gy+0.52,z:q.z,gy,yaw:q.face,clip:'paint',inst:'paint',beret:i%2===0,look:{top:[0xe8e0d0,0xb8c4d0,0xd8c8a8,0x8a9a7a,0xc8a078][i]},sway:0.25});}
    else{const tx=q.x+fx*0.9,tz=q.z+fz*0.9,ty=heightAt(tx,tz)+0.72,bx=tx-fx*0.12,bz=tz-fz*0.12;stoolParts(P,q.x,gy,q.z,0.5,0.2,0x2a2a30);
      const B=mat(bx,ty,bz,-0.38,q.face,0,1,1,1),F=(lx,ly,lz,sx,sy,sz,col,g=BOX)=>P.push([g,B.clone().multiply(M4(lx,ly,lz,0,0,0,sx,sy,sz)),col]);F(0,0,0,0.44,0.54,0.025,0x3a2a1c,BOXB);F(0,0.0,-0.03,0.5,0.025,0.05,0x3a2a1c);
      Q.setFromEuler(E.set(-0.38,q.face,0,'YXZ'));O.set(0,0.03,-0.015).applyQuaternion(Q);cv.push([bx+O.x,ty+O.y,bz+O.z,q.face,0.38,0.48,-0.38,4+i,-1]);
      mk({x:q.x,y:gy+0.5,z:q.z,gy,yaw:q.face,clip:'paint',inst:'paint',look:{top:0x2a2a30},sway:0.3});
      const sx=tx+fx*0.7,sz=tz+fz*0.7,sy=heightAt(sx,sz);stoolParts(P,sx,sy,sz,0.48,0.2,0x6a2a2a);mk({x:sx,y:sy+0.48,z:sz,gy:sy,yaw:q.face+Math.PI,clip:'sit',sway:0.15,far:60});}});/* a sitter, keeping still for the portrait */
  if(P.length)gearMesh(P);if(cv.length)canvasMesh(cv);}
