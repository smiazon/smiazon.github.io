// ============================================================================
//  MIKO — calèches: Old Montréal's horse carriages. A black lacquered Victoria (burgundy seats, a folded hood, brass lamps,
//  red-spoked wheels, shafts to the horse), the horse a real one (Quaternius, baked like the people: walk or trot matched to its
//  speed, idling, nosing about), a coachman on the box with the reins, now and then passengers. The carriages are one instanced
//  draw, their wheels another. The horse leads along the street; the carriage follows its track, so curves and U-turns bend
//  naturally; no two calèches ever stand on top of one another (the stand is laid out nose to tail on open ground, and a moving
//  one waits, or turns back, when another is in its way).
// ============================================================================
import {THREE,scene,camera,solidAt,angDiff,damp,clamp} from './core.js';
import {Body,PEOPLE,seeded,bake,M4,LEASH,HOOK,SHOWN,SPECS} from './people.js';
import {seatAt} from './performers.js';
import {roadAt,heightAt,maskAt,M} from './world.js';

const V3=THREE.Vector3,_v=new V3(),_w=new V3(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new V3(),_e=new THREE.Euler(),PI=Math.PI;
const CYL=new THREE.CylinderGeometry(1,1,1,12),BOX=new THREE.BoxGeometry(1,1,1),SPH=new THREE.SphereGeometry(1,12,8);
const rod=(P,a,b,r,col)=>{const d=new V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length();P.push([CYL,new THREE.Matrix4().compose(new V3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()),new V3(r,L,r)),col]);};
/* the frame: +z toward the horse, the ground at y = 0, the rear axle at z = -0.78, the front one at z = 0.62 */
const RA=-0.78,FA=0.62,RR=0.56,FR=0.42,TRACK=0.66,HORSE_Z=2.62;
function carriageGeo(){const P=[],K=0x15151a,K2=0x22222a,RED=0x7c1a24,RED2=0x5e1220,BR=0xc9a24c,W=1.08;
  // the body: a side profile (a low tub dipping behind the box), extruded across
  const sp=new THREE.Shape();[[-1.02,0.74],[-1.1,0.98],[-1.08,1.22],[-0.98,1.32],[-0.86,1.3],[-0.5,1.12],[-0.1,1.08],[0.22,1.02],[0.32,0.86],[0.32,0.74]].forEach(([z,y],i)=>i?sp.lineTo(z,y):sp.moveTo(z,y));sp.lineTo(-1.02,0.74);
  const tub=new THREE.ExtrudeGeometry(sp,{depth:W-0.06,bevelEnabled:true,bevelThickness:0.03,bevelSize:0.03,bevelSegments:2,curveSegments:6}).translate(0,0,-(W-0.06)/2).rotateY(PI/2);/* (profile in z, y: rotated so the extrusion runs across x) */
  P.push([tub,new THREE.Matrix4(),K]);
  for(const sd of [-1,1]){P.push([BOX,M4(sd*(W/2+0.031),1.02,-0.45,0,0,0,0.004,0.025,1.0),RED]);P.push([BOX,M4(sd*(W/2+0.031),0.84,-0.4,0,0,0,0.004,0.02,1.15),BR]);}/* pinstripes */
  // the seat: cushion and buttoned back, the floor and a rug
  P.push([BOX,M4(0,1.13,-0.68,0,0,0,W-0.08,0.13,0.52),RED],[BOX,M4(0,1.42,-0.97,-0.22,0,0,W-0.1,0.48,0.12),RED2],[BOX,M4(0,0.88,-0.15,0,0,0,W-0.08,0.04,0.62),0x3a1a1c]);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)P.push([SPH,M4(-0.36+i*0.24,1.32+j*0.16,-0.92+j*0.035,0,0,0,0.012,0.012,0.008),0x2a0a10]);
  for(const sd of [-1,1])P.push([BOX,M4(sd*(W/2-0.02),1.26,-0.62,0,0,0,0.05,0.07,0.62),K2]);/* armrests */
  // the folded hood (a calash): a bellows of canvas over three bows, laid back behind the seat
  P.push([new THREE.CylinderGeometry(0.3,0.3,W+0.06,16,1,false,0,PI).rotateZ(PI/2),M4(0,1.3,-1.1,-0.45,0,0),0x1c1c24]);
  for(const k of [-0.33,0,0.33])P.push([new THREE.CylinderGeometry(0.306,0.306,0.018,16,1,true,0,PI).rotateZ(PI/2),M4(k*W,1.3,-1.1,-0.45,0,0),0x2c2c36]);/* (the folds) */
  rod(P,[-W/2-0.03,1.3,-1.1],[W/2+0.03,1.3,-1.1],0.016,BR);for(const sd of [-1,1])rod(P,[sd*(W/2+0.02),1.3,-1.1],[sd*(W/2+0.02),1.12,-0.62],0.012,BR);/* the hinge, the hood's stays */
  // the coachman's box: an iron frame, the seat, a curved dash and the footboard, a brass rail
  for(const sd of [-1,1]){rod(P,[sd*0.42,1.0,0.28],[sd*0.38,1.48,0.5],0.022,K);rod(P,[sd*0.42,1.0,0.78],[sd*0.38,1.48,0.66],0.022,K);rod(P,[sd*0.42,1.62,0.42],[sd*0.42,1.62,0.74],0.012,BR);rod(P,[sd*0.42,1.5,0.44],[sd*0.42,1.62,0.42],0.012,BR);}
  P.push([BOX,M4(0,1.49,0.57,0,0,0,0.92,0.07,0.38),K],[BOX,M4(0,1.56,0.58,0,0,0,0.86,0.08,0.34),RED],[BOX,M4(0,1.62,0.42,-0.15,0,0,0.86,0.18,0.06),RED2]);
  P.push([BOX,M4(0,1.04,0.93,0,0,0,0.8,0.03,0.34),K2],[BOX,M4(0,1.04,0.93,0,0,0,0.7,0.034,0.26),0x3a2a1c]);
  const dash=new THREE.CylinderGeometry(0.62,0.62,0.86,14,1,true,-0.55,1.1).rotateZ(PI/2);P.push([dash,M4(0,1.22,0.5,0,0,0,1,1,1),K]);/* the dash curving up in front of the feet */
  // fenders over the front wheels, steps, lamps, the undercarriage and springs, the shafts and the singletree
  for(const sd of [-1,1]){P.push([new THREE.TorusGeometry(FR+0.06,0.035,4,14,PI*0.8),M4(sd*TRACK,FR,FA,0,PI/2,PI*0.1),K]);P.push([BOX,M4(sd*(TRACK-0.02),0.62,0.1,0,0,0,0.12,0.02,0.2),K2]);rod(P,[sd*0.52,0.62,0.1],[sd*0.52,0.86,0.12],0.012,K);
    P.push([BOX,M4(sd*0.6,1.38,0.98,0,0,0,0.11,0.17,0.11),K],[BOX,M4(sd*0.6,1.38,1.035,0,0,0,0.085,0.12,0.004),0xfff2c8],[new THREE.ConeGeometry(0.075,0.09,4),M4(sd*0.6,1.51,0.98,0,PI/4,0),BR],[CYL,M4(sd*0.6,1.58,0.98,0,0,0,0.015,0.05,0.015),BR]);rod(P,[sd*0.6,1.28,0.98],[sd*0.48,1.12,0.9],0.012,BR);
    P.push([new THREE.TorusGeometry(0.2,0.022,4,12,PI),M4(sd*0.42,0.72,RA,0,PI/2,PI),K],[new THREE.TorusGeometry(0.18,0.02,4,12,PI),M4(sd*0.42,0.66,FA,0,PI/2,PI),K]);/* leaf springs */
    rod(P,[sd*0.45,0.78,0.5],[sd*0.47,1.04,HORSE_Z+0.7],0.025,0x2a1a12);rod(P,[sd*0.47,1.04,HORSE_Z+0.7],[sd*0.46,1.06,HORSE_Z+0.85],0.02,BR);}
  rod(P,[-TRACK-0.05,RR,RA],[TRACK+0.05,RR,RA],0.03,K);rod(P,[-TRACK-0.05,FR,FA],[TRACK+0.05,FR,FA],0.03,K);rod(P,[0,0.7,RA],[0,0.7,FA],0.035,K);rod(P,[-0.42,0.8,1.12],[0.42,0.8,1.12],0.025,0x2a1a12);
  return bake(P);}
function wheelGeo(){const P=[],r=1;P.push([new THREE.TorusGeometry(r,0.06,5,28),M4(0,0,0,0,PI/2,0),0x141418],[new THREE.TorusGeometry(r-0.075,0.035,4,28),M4(0,0,0,0,PI/2,0),0x8a1c1c]);
  for(let i=0;i<14;i++)P.push([BOX,M4(0,0,0,i*PI/14,0,0,0.035,(r-0.06)*2,0.03),0x9a2020]);P.push([CYL,M4(0,0,0,0,0,PI/2,0.12,0.16,0.12),0x8a1c1c],[CYL,M4(0,0,0,0,0,PI/2,0.07,0.22,0.07),0xc9a24c]);return bake(P);}
/* one instanced draw for every carriage, one for every wheel (a unit wheel, scaled to its radius) */
export const CAL={root:new THREE.Group(),car:null,wheel:null,n:0,wn:0};scene.add(CAL.root);
function cal(){if(CAL.car)return CAL;const lm=new THREE.MeshLambertMaterial({vertexColors:true});CAL.car=new THREE.InstancedMesh(carriageGeo(),lm,8);CAL.wheel=new THREE.InstancedMesh(wheelGeo(),lm,32);
  for(const im of [CAL.car,CAL.wheel]){im.count=0;im.frustumCulled=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);CAL.root.add(im);}return CAL;}
export function calecheFlush(){if(!CAL.car)return;CAL.car.count=CAL.n;CAL.wheel.count=CAL.wn;CAL.car.visible=CAL.n>0;CAL.wheel.visible=CAL.wn>0;CAL.car.instanceMatrix.needsUpdate=CAL.wheel.instanceMatrix.needsUpdate=true;CAL.n=CAL.wn=0;}

const COATS=[{a:[0,0x1e140c,0x6a3a1c],b:[0x8a5a34,0x2a1c14,0x2a2018]},{a:[0,0x0c0806,0x2e1e12],b:[0x4a3020,0x1a120c,0x1a1410]},{a:[0,0xc8c0b0,0xd8d2c4],b:[0xe8e4dc,0x8a7a70,0x4a4038]},
  {a:[0,0xe8dcc0,0x9a7448],b:[0xc8b498,0x5a4434,0x3a3028]},{a:[0,0x2a1a10,0x8a4a26],b:[0xb07a4a,0x3a2418,0x2a2018]},{a:[0,0x7a7068,0x9a948c],b:[0xc0bab0,0x4a4440,0x2a2624]}];
export const caleches=[];let SEED=500;
/* ctx: {fx, shadowAt, audioQ, dog} from actors.js */
export class Caleche{
  constructor(road,parked,ctx){this.road=road;this.parked=parked||null;this.ctx=ctx;const r=seeded(++SEED*977+31);this.r=r;
    this.horse=new Body(r,{kit:'horse',scarf:false,prop:null,s:0.97+r()*0.06,look:COATS[Math.floor(r()*COATS.length)]});
    this.coach=new Body(r,{kit:r()<0.7?'man':'woman',scarf:r()<0.5,prop:null,inst:'reins',glove:true});/* (leather gloves on the reins) */this.coach.hat=true;
    this.pass=[];this.s=road?road.L*(0.2+r()*0.6):0;this.dir=r()<0.5?1:-1;this.spd=0;this.want=1.5;this.gaitT=r()*20;this.turn=-1;this.block=0;this.wheelA=0;this.clopT=0;this.lt=0;
    this.trail=[];this.hp=new V3();this.hy=0;this.cp=new V3();this.cy=0;this.g=null;this.vis=false;this.hideT=0;this.passT=0;
    if(parked){this.hp.set(parked.x+Math.sin(parked.ry)*HORSE_Z,0,parked.z+Math.cos(parked.ry)*HORSE_Z);this.hy=parked.ry;this.cp.set(parked.x,0,parked.z);this.cy=parked.ry;}
    else{this.lane(this.s,this.dir,this.hp);for(let k=0;k<30;k++){this.lane(this.s-this.dir*k*0.2,this.dir,_v);this.trail.push(_v.clone());}}
    this.newFares();}
  /* who rides: none, one, a couple, a family of three */
  newFares(){for(const b of this.pass)b.hide();this.pass=[];if(this.parked)return;const r=this.r,n=r()<0.25?0:r()<0.45?1:r()<0.85?2:3;
    for(let i=0;i<n;i++)this.pass.push(new Body(r,{kit:['man','woman','casual','suit','dress'][Math.floor(r()*5)],prop:null,scarf:r()<0.5,s:i===2?0.7:1}));}
  /* a point on the street, in this direction's lane (right-hand traffic) */
  lane(s,dir,out){const r=this.road,p=roadAt(r,clamp(s,0,r.L)),off=dir>0?-2.5:2.5;return out.set(p.x+p.tz*off,0,p.z-p.tx*off);}
  /* the horse's next point: along the lane, or round the U-turn at a street's end (a half circle across both lanes) */
  step(d){const r=this.road;if(this.turn<0){this.s+=d*this.dir;if(this.s>r.L-3||this.s<3){this.s=clamp(this.s,3,r.L-3);this.beginTurn();}else{this.lane(this.s,this.dir,this.hp);return;}}
    const T=this.turn;T.u+=d/2.5;if(T.u>=PI){this.turn=-1;this.dir*=-1;this.lane(this.s,this.dir,this.hp);return;}this.hp.set(T.cx+T.nx*2.5*Math.cos(T.u)+T.tx*2.5*Math.sin(T.u),0,T.cz+T.nz*2.5*Math.cos(T.u)+T.tz*2.5*Math.sin(T.u));}
  beginTurn(){const p=roadAt(this.road,this.s),off=this.dir>0?-2.5:2.5;this.turn={u:0,cx:p.x,cz:p.z,nx:p.tz*off/2.5,nz:-p.tx*off/2.5,tx:p.tx*this.dir,tz:p.tz*this.dir};this.block=0;}
  /* a point d metres back along the horse's track */
  back(d,out){let left=d,prev=this.hp;for(const q of this.trail){const l=prev.distanceTo(q);if(l>=left){return out.copy(prev).lerp(q,l>0?left/l:0);}left-=l;prev=q;}return out.copy(prev);}
  others(){for(const o of caleches){if(o===this)continue;_v.set(o.cp.x-this.hp.x,0,o.cp.z-this.hp.z);const d=_v.length();if(d>8.5)continue;const f=(_v.x*Math.sin(this.hy)+_v.z*Math.cos(this.hy))/(d||1);if(f>0.55||d<3.2)return true;
      _v.set(o.hp.x-this.hp.x,0,o.hp.z-this.hp.z);const d2=_v.length();if(d2<6&&(_v.x*Math.sin(this.hy)+_v.z*Math.cos(this.hy))/(d2||1)>0.55)return true;}
    /* (2026-12-12) nor through people: someone just ahead of the horse, in its path, and it waits for them to pass */
    const fx=Math.sin(this.hy),fz=Math.cos(this.hy);for(const b of SHOWN){if(b===this.coach||this.pass.includes(b))continue;const sp=SPECS[b.kit];if(!sp||!(sp.h>1.3)||sp.quad)continue;const ax=b.px-this.hp.x,az=b.pz-this.hp.z,ah=ax*fx+az*fz;if(ah>-0.4&&ah<2.4&&Math.abs(ax*fz-az*fx)<1.0)return true;}
    return false;}
  update(dt,t){const {dog}=this.ctx,dd=Math.hypot(this.cp.x-dog.pos.x,this.cp.z-dog.pos.z);
    if(!this.parked){/* walk mostly; now and then a trot down a straight; a wait when another calèche is in the way, a U-turn if it doesn't clear */
      this.gaitT-=dt;if(this.gaitT<0){this.gaitT=12+this.r()*25;this.want=this.r()<0.22?2.9+this.r()*0.5:1.25+this.r()*0.5;}
      const blocked=this.turn<0&&this.others();this.block=blocked?this.block+dt:0;if(this.block>7&&this.turn<0)this.beginTurn();
      const want=blocked?0:this.turn>=0?Math.min(this.want,1.1):this.want;this.spd=damp(this.spd,want,want<this.spd?1.6:0.6,dt);
      const d=this.spd*dt;if(d>0){this.step(d);const h=this.trail[0];if(!h||h.distanceTo(this.hp)>0.2)this.trail.unshift(this.hp.clone());if(this.trail.length>40)this.trail.pop();}
      this.back(0.6,_w);if(_w.distanceToSquared(this.hp)>1e-6){const ty=Math.atan2(this.hp.x-_w.x,this.hp.z-_w.z);this.hy+=angDiff(this.hy,ty)*Math.min(1,dt*4);}
      this.back(HORSE_Z,this.cp);this.back(HORSE_Z+1.5,_w);const ty=Math.atan2(this.cp.x-_w.x,this.cp.z-_w.z);this.cy+=angDiff(this.cy,ty)*Math.min(1,dt*5);
      this.wheelA+=d;this.passT-=dt;if(this.turn>=0&&this.passT<0&&this.r()<0.25){this.passT=60;this.newFares();}/* (new fares now and then, at a turn) */}
    const vis=dd<110;if(!vis){if(this.vis){this.hide();this.vis=false;}return;}this.vis=true;
    const gy=heightAt(this.cp.x,this.cp.z),hy=heightAt(this.hp.x,this.hp.z),cx=camera.position.x,cz=camera.position.z,cd=Math.hypot(this.cp.x-cx,this.cp.z-cz);
    // the horse: walk or trot at the pace it really goes (the clip's stride matched), or standing about
    const K=PEOPLE.kits.horse;if(K){const H=this.horse;if(this.spd>2.2)H.play('trot',dt,this.spd/(K.trotStride||5));else if(this.spd>0.12)H.play('walk',dt,this.spd/(K.stride||1.6));
      else{this.lt-=dt;if(this.lt<0){this.lt=4+this.r()*8;this.idle=['idle','idle','idle2','low','eat'][Math.floor(this.r()*5)];}H.play(this.parked?this.idle||'idle':'idle',dt);}
      this.hOk=H.show(this.hp.x,hy,this.hp.z,this.hy,Math.hypot(this.hp.x-cx,this.hp.z-cz))!==false;}
    /* (2026-12-12, the owner: carriages rolled on alone: when the horse can't be drawn (its kit not loaded, or no slot free in the crowd), the whole calèche waits hidden) */
    if(!K||!this.hOk){this.hide();return;}
    // the carriage and its wheels (pitched with the street's slope)
    const C=cal(),pitch=Math.atan2(gy-heightAt(this.cp.x+Math.sin(this.cy)*1.4,this.cp.z+Math.cos(this.cy)*1.4),1.4);
    _q.setFromEuler(_e.set(pitch,this.cy,0,'YXZ'));if(CAL.n<8){_m.compose(_v.set(this.cp.x,gy,this.cp.z),_q,_s.set(1,1,1));C.car.setMatrixAt(CAL.n++,_m);}
    for(const [sx,z,r] of [[-1,RA,RR],[1,RA,RR],[-1,FA,FR],[1,FA,FR]]){if(CAL.wn>=32)break;_v.set(sx*(TRACK+0.06),r,z).applyQuaternion(_q);_v.x+=this.cp.x;_v.y+=gy;_v.z+=this.cp.z;
      const m=new THREE.Matrix4().makeRotationX(this.wheelA/r);_m.compose(_v,_q,_s.set(r,r,r)).multiply(m);C.wheel.setMatrixAt(CAL.wn++,_m);}
    // the coachman on the box, reins to the bit; the fares on the seat
    const fx=Math.sin(this.cy),fz=Math.cos(this.cy),lx=Math.cos(this.cy),lz=-Math.sin(this.cy),Q=(x,y,z,o)=>o.set(this.cp.x+lx*x+fx*z,gy+y-z*Math.sin(pitch),this.cp.z+lz*x+fz*z);
    const cb=this.coach;if(cb.ready){cb.play('reins',dt,this.spd>0.1?1:0.4);Q(0,1.6,0.58,_v);const p=seatAt(cb,'reins',_v.x,_v.y,_v.z,this.cy,[]);if(cb.show(p[0],p[1],p[2],this.cy,cd)&&K&&this.horse.slot>=0){this.horse.hand(0,_w);cb.reinTo=(cb.reinTo||new V3()).copy(_w).addScaledVector(_v.set(Math.sin(this.hy),0,Math.cos(this.hy)),0.28).add(_v.set(0,-0.18,0));}}
    this.pass.forEach((b,i)=>{if(!b.ready)return;b.play('sit',dt);const n=this.pass.length,x=n===1?0.12:(i-(n-1)/2)*0.36;Q(x,1.19,-0.66,_v);const p=seatAt(b,'sit',_v.x,_v.y,_v.z,this.cy,[]);b.show(p[0],p[1],p[2],this.cy,cd);});
    // the traces from the horse's collar to the singletree
    if(K&&this.horse.slot>=0&&cd<45){this.horse.hand(1,_w);_w.y-=0.3;const hl=Math.cos(this.hy),hz=-Math.sin(this.hy);for(const sd of [-1,1]){Q(sd*0.36,0.8,1.12,_v);_s.set(_w.x+hl*sd*0.28,_w.y,_w.z+hz*sd*0.28);for(let k=0;k<4;k++)LEASH.seg(_v,_s,k/4,(k+1)/4);}}
    // lamps, the clop of hooves, a shadow, a gentle nudge to Miko
    const X=this.ctx;if(dd<60)for(const sd of [-1,1]){Q(sd*0.6,1.38,1.04,_v);X.fx.push(_v.x,_v.y,_v.z,0.55,1,0.72,0.32,0.75);}
    this.clopT-=dt;if(dd<30&&this.spd>0.3&&this.clopT<0){this.clopT=this.spd>2.2?0.18:0.32;X.audioQ.push(['clop',this.hp.x,this.hp.z]);}
    if(dd<40){X.shadowAt(this.cp.x,gy,this.cp.z,1.9,3.2,this.cy);X.shadowAt(this.hp.x,hy,this.hp.z,0.9,2.4,this.hy);}
    for(const [px,pz,rr] of [[this.cp.x,this.cp.z,1.5],[this.hp.x,this.hp.z,1.2]]){const ax=dog.pos.x-px,az=dog.pos.z-pz,d=Math.hypot(ax,az);if(d<rr&&d>1e-3){dog.pos.x+=ax/d*0.05;dog.pos.z+=az/d*0.05;}}}
  hide(){this.horse.hide();this.coach.hide();for(const b of this.pass)b.hide();}
}
/* the stand: the first calèche where the map puts it, the others nose to tail behind it (or ahead, or alongside) on open ground */
export function standSpots(list){if(!list||!list.length)return [];const P0=list[0],ry=P0.ry,fx=Math.sin(ry),fz=Math.cos(ry),lx=Math.cos(ry),lz=-Math.sin(ry),L=HORSE_Z+1.5+1.25+0.9;/* (nose to tail, a horse's length apart) */
  const open=(x,z)=>{for(let a=-1.3;a<=HORSE_Z+1.4;a+=0.5)for(const b of [-0.75,0,0.75]){const px=x+fx*a+lx*b,pz=z+fz*a+lz*b,m=maskAt(px,pz);if(m===M.BLD||m===M.WATER||solidAt(px,pz,heightAt(px,pz)+0.6,0.25))return false;}return true;};
  const out=[],taken=(x,z)=>out.some(q=>Math.hypot(q.x-x,q.z-z)<L-0.2);
  for(let i=0;i<list.length;i++){let got=null;for(const [k,lat] of [[-i,0],[i,0],[-i,2.6],[-i,-2.6],[i,2.6],[i,-2.6],[-i-1,0],[-i-1,2.6],[i+1,0]]){const x=P0.x+fx*k*L+lx*lat,z=P0.z+fz*k*L+lz*lat;if(!taken(x,z)&&(i===0||open(x,z))){got={x,z,ry};break;}}if(got)out.push(got);}
  return out;}
HOOK.ends.push(calecheFlush);
