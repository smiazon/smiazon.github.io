// ============================================================================
//  MIKO — a Saturn V launch far beyond the river, to the east-south-east. Every half hour or so (the first a few
//  minutes in) the stack stands lit on its pad by the red launch tower, ignites in a white-hot flash that throws a
//  billowing ground cloud sideways, rises, rolls into its gravity turn and climbs toward the moon, staging, shrinking
//  to a star that winks out just beside it. Its trail lingers, lit warm near the flame and moon-grey above, drifting
//  apart on the winds aloft for a couple of minutes.
//  Flown in true distances (the pad 7.2 km out, the burnout ~46 km), drawn camera-relative: distances beyond R0 are
//  squeezed monotonically into R0…RMAX (4–5 km) along each sight line (sizes scaled to match), so the angles stay true, the
//  depth order stays right and the far plane (5200 m) never clips it. Two meshes (rocket, pad), two PSys.
// ============================================================================
import {THREE,PI,TAU,R,clamp,lerp,damp,mat,V3,S,scene,camera,BOX,BOXB,CYLB,CONEB,glowTex,PSys,geoFrom,pointScale} from './core.js';

// ---------------------------------------------------------------- the flight
const EX=3;// the stack, its pad and its flame are drawn three times life size, so a 111 m Saturn V reads from the city
const C0=[300,0];// the city centre the flight is staged from (Old Montréal / the Old Port)
const AZ=[0.848,0.529];// pad bearing: east-south-east (+x east, +z south), beyond the St. Lawrence
const PERP=[AZ[1],-AZ[0]];// across the line of sight: the flame trench throws the ground cloud this way and that
const PAD=new V3(C0[0]+AZ[0]*7200,0,C0[1]+AZ[1]*7200);
const DECK=7*EX;// the mobile launcher's deck: the rocket stands on it
const MOON=new V3(0.45,0.36,0.82).normalize();// = moonDir in main.js (the moon is drawn at infinity in that direction)
/* the flight ends ~3° east of the moon's centre (the disc is ~4.3° across), so the last star winks out just off its limb */
const ENDD=MOON.clone().add(new V3(0.877,0,-0.481).multiplyScalar(0.05)).normalize();
const P0=PAD.clone().setY(DECK),B1=P0.clone().add(new V3(0,7000,0)),P2=new V3(C0[0],0,C0[1]).addScaledVector(ENDD,46000);
function bez(u,o){const a=(1-u)*(1-u),b=2*u*(1-u),c=u*u;return o.set(a*P0.x+b*B1.x+c*P2.x,a*P0.y+b*B1.y+c*P2.y,a*P0.z+b*B1.z+c*P2.z);}// straight up, then turning over toward the moon
function bezT(u,o){return o.set(2*(1-u)*(B1.x-P0.x)+2*u*(P2.x-B1.x),2*(1-u)*(B1.y-P0.y)+2*u*(P2.y-B1.y),2*(1-u)*(B1.z-P0.z)+2*u*(P2.z-B1.z)).normalize();}
// timeline (s from the start of a sequence): pad lit · ignition (held down) · liftoff · flight · the trail fades
const IGN=20,LIFT=IGN+7,TF=80,TEND=LIFT+TF,STAGE=0.66;// staging at 66 % of the flight
const uOf=tau=>Math.pow(clamp(tau,0,1),1.7);// slow off the pad, then faster and faster

// ---------------------------------------------------------------- camera-relative squeeze
const R0=4000,RMAX=5000,RW=15000,_p=new V3();/* (the far city reaches ~4 km out that way: nearer than R0, it still hides the pad correctly) */
function proj(x,y,z){const c=camera.position,dx=x-c.x,dy=y-c.y,dz=z-c.z,d=Math.hypot(dx,dy,dz)||1;const f=d<R0?d:R0+(RMAX-R0)*(1-Math.exp(-(d-R0)/RW));const k=f/d;_p.set(c.x+dx*k,c.y+dy*k,c.z+dz*k);return k;}

// ---------------------------------------------------------------- models (vertex colours pre-shaded: moonlit side, flame-lit base)
const WHITE=0xeeeeea,BLACK=0x161616;
const panel=(n,off=0)=>(x,y,z)=>new THREE.Color((Math.floor((Math.atan2(x,z)+PI)/(TAU/n)+off)%2)?BLACK:WHITE);// the black-and-white roll pattern
function shadeGeo(g,hTop){const P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color;for(let i=0;i<P.count;i++){const l=0.34+0.66*Math.max(0,N.getX(i)*MOON.x+N.getY(i)*MOON.y+N.getZ(i)*MOON.z),h=lerp(1.0,0.62,clamp(P.getY(i)/hTop,0,1));C.setXYZ(i,C.getX(i)*l*h,C.getY(i)*l*h,C.getZ(i)*l*h);}C.needsUpdate=true;return g;}
function rocketGeo(){const fr=(r0,r1,h)=>new THREE.CylinderGeometry(r1,r0,h,32,1,true).translate(0,h/2,0);
  // [y0, y1, r0, r1, colour or pattern]: S-IC with its aft stripes and forward checks, interstage, S-II, adapter, S-IVB, IU, SLA, CSM
  const SECT=[[5.6,14,5.05,5.05,panel(8)],[14,26,5.05,5.05,WHITE],[26,28.5,5.05,5.05,BLACK],[28.5,43.5,5.05,5.05,WHITE],[43.5,47.6,5.05,5.05,panel(8,1)],[47.6,53,5.05,5.05,WHITE],
    [53,77,5.05,5.05,WHITE],[77,78.2,5.05,5.05,BLACK],[78.2,80.5,5.05,4.6,panel(8)],[80.5,84.5,4.6,3.3,WHITE],[84.5,88,3.3,3.3,panel(4)],[88,98,3.3,3.3,WHITE],[98,99,3.3,3.3,0xa8aab0],
    [99,107.5,3.3,1.96,WHITE],[107.5,110.5,1.96,1.96,0xc4c8ce],[110.5,113.8,1.96,0.4,WHITE]];
  const BELL=new THREE.CylinderGeometry(0.42,1,1,12,1,true).translate(0,0.5,0);
  return shadeGeo(geoFrom(b=>{
    for(const [y0,y1,r0,r1,c] of SECT)b.add(fr(r0,r1,y1-y0),mat(0,y0,0),c);
    b.add(CYLB,mat(0,5.3,0,0,0,0,5.1,0.35,5.1),0x2a2a2a);// heat shield
    b.add(BELL,mat(0,0,0,0,0,0,1.85,5.6,1.85),0x2a2724);// five F-1 bells
    for(let i=0;i<4;i++){const a=PI/4+i*PI/2,s=Math.sin(a),c=Math.cos(a);
      b.add(BELL,mat(s*3.65,0,c*3.65,0,0,0,1.85,5.6,1.85),0x2a2724);
      b.add(new THREE.CylinderGeometry(1.5,2.2,9,10).translate(0,4.5,0),mat(s*5.0,4.2,c*5.0),WHITE);// engine fairing
      b.add(BOX,mat(s*7.6,7.2,c*7.6,0,a,0,0.45,6.2,3.6),WHITE);b.add(BOX,mat(s*7.2,10.8,c*7.2,0,a,0.0,0.45,1.6,2.4),WHITE);}// fins
    b.add(CYLB,mat(0,113.6,0,0,0,0,0.42,5.2,0.42),0xb03a1c);// escape tower truss
    b.add(CYLB,mat(0,118.8,0,0,0,0,0.55,4.4,0.55),0xe2e2de);b.add(CONEB,mat(0,123.2,0,0,0,0,0.55,1.6,0.55),0x9a2a14);}),124);}
// the mobile launcher (pad-local: +x across the sight line, +z away from the city): deck, red umbilical tower, crane, swing arms
function padGeo(){return shadeGeo(geoFrom(b=>{
  b.add(BOXB,mat(0,0,0,0,0,0,40,7,36),0x3c3c40);b.add(BOXB,mat(-24,7,0,0,0,0,12,120,12),0x6a2a1e);b.add(BOXB,mat(-24,127,0,0,0,0,9,4,9),0x6a2a1e);
  b.add(BOX,mat(-16,131,0,0,0,0,24,1.4,1.6),0x7a3a24);// hammerhead crane
  for(const y of [50,74,92,104])b.add(BOX,mat(-12.5,7+y,0,0,0,0,11,1.8,2.4),0x5a2a1e);// swing arms
  for(const x of [-14,14])for(const z of [-12,12])b.add(BOXB,mat(x,-6,z,0,0,0,4,6,4),0x2c2c30);}),140);}

// ---------------------------------------------------------------- state
const RK={phase:'idle',t:0,next:R(60,120),rocket:null,pad:null,smoke:null,fire:null,trail:[],last:null,vis:1,quick:false};
export const ROCKET={launch:()=>launchRocket(),phase:()=>RK.phase,time:()=>RK.t,pad:PAD,onLaunch:null,
  /* direction from the camera to the rocket (or the pad), for a dev "look at it" button */
  dir:()=>{const o=new V3();if(RK.phase!=='run')return null;const tau=(RK.t-LIFT)/TF;if(tau>1)return null;bez(uOf(tau),o);return o.sub(camera.position).normalize();}};
function build(){const m=new THREE.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true});
  RK.rocket=new THREE.Mesh(rocketGeo(),m);RK.pad=new THREE.Mesh(padGeo(),m.clone());for(const o of [RK.rocket,RK.pad]){o.frustumCulled=false;o.visible=false;o.renderOrder=1;scene.add(o);}
  RK.pad.rotation.y=Math.atan2(-PERP[1],PERP[0]);
  RK.smoke=new PSys(1700,glowTex,false,2);RK.fire=new PSys(700,glowTex,true,3);for(const p of [RK.smoke,RK.fire])p.pts.material.uniforms.fogD={value:0};}
/* launch now: ignition in ~4 s (dev), or the full sequence with 20 s on the lit pad first (the schedule) */
export function launchRocket(quick=true){if(!RK.rocket)build();{const M=window.__mikoMoon;if(M&&M.up&&M.dir.y>0.1&&window.__mikoWOW&&window.__mikoWOW.on&&window.__mikoWOW.sky){/* wow.js moves the moon to tonight's real place: aim there */MOON.copy(M.dir);ENDD.copy(MOON).add(new V3(MOON.z,0,-MOON.x).normalize().multiplyScalar(0.05)).normalize();P2.set(C0[0],0,C0[1]).addScaledVector(ENDD,46000);}}RK.phase='run';RK.t=quick?IGN-4:0;RK.trail.length=0;RK.last=null;RK.stageFlash=false;if(ROCKET.onLaunch)try{ROCKET.onLaunch();}catch(e){}}

// ---------------------------------------------------------------- smoke
const _a=new V3(),_b=new V3(),_tg=new V3();
function windAt(y){const sp=3+y*0.0022,a=0.6+Math.sin(y/2600)*1.3;return [Math.cos(a)*sp,Math.sin(a)*sp];}// stronger aloft and veering with height: the trail kinks
function puff(x,y,z,s0,a0,t,ground){const [wx,wz]=windAt(y);const o={x,y,z,s0,a0,b:t,die:t+(ground?R(14,22):R(16,26)),/* the trail thins away within half a minute */vx:wx+R(-1,1),vy:R(0.2,1.2),vz:wz+R(-1,1),g:ground};
  if(ground){const sd=Math.random()<0.5?1:-1,sp=R(28,60);o.vx+=PERP[0]*sd*sp;o.vz+=PERP[1]*sd*sp;o.vy=R(2,7);}if(RK.trail.length<1650)RK.trail.push(o);}
function emitTrail(B,tau,t){if(!RK.last){RK.last=B.clone();return;}const d=B.distanceTo(RK.last);const dC=Math.hypot(B.x-C0[0],B.y,B.z-C0[1]),sp=Math.max(22,dC*0.0042);
  let n=Math.min(40,Math.floor(d/sp));const staged=tau>STAGE;
  for(let i=1;i<=n;i++){const f=i*sp/d;_a.lerpVectors(RK.last,B,f);const j=sp*0.35;puff(_a.x+R(-j,j),_a.y+R(-j,j),_a.z+R(-j,j),sp*2.0*(1-0.4*tau)*(staged?0.65:1),staged?0.22:0.5,t,false);/* a thin trail */}
  if(n)RK.last.lerp(B,n*sp/d);}

// ---------------------------------------------------------------- between launches the pad stays on the horizon, its tower lit
function idlePad(dt){if(!RK.rocket)build();const wx=S.weather||'clear',wv=wx==='clear'?1:wx==='cloudy'?0.5:wx==='snow'?0.35:0.3;RK.vis=damp(RK.vis,wv*Math.exp(-Math.pow((S.fogBase||0)*900,2))*(S.indoor?0:1),1.2,dt);const V=RK.vis;
  RK.pad.visible=V>0.01;if(!RK.pad.visible)return;const k=proj(PAD.x,PAD.y,PAD.z);RK.pad.position.copy(_p);RK.pad.scale.setScalar(EX*k);RK.pad.material.opacity=V;RK.pad.material.color.setRGB(0.66,0.56,0.48);}
// ---------------------------------------------------------------- per frame
export function updateRocket(dt,t){
  if(RK.phase==='idle'){const playing=typeof document!=='undefined'&&document.body.classList.contains('playing')&&!S.cine;
    if(playing)RK.next-=dt;if(RK.next<=0){if(S.indoor)RK.next=20;else{RK.next=R(6,10)*60;launchRocket(false);}/* (more often, at the user's request: every 6–10 min) */}
    if(RK.phase==='idle'){idlePad(dt);return;}}
  RK.t+=dt;const T=RK.t,c=camera.position;
  const wx=S.weather||'clear',wv=wx==='clear'?1:wx==='cloudy'?0.5:wx==='snow'?0.35:0.3;RK.vis=damp(RK.vis,wv*Math.exp(-Math.pow((S.fogBase||0)*900,2))*(S.indoor?0:1),1.2,dt);const V=RK.vis;
  const tau=(T-LIFT)/TF,flying=tau>=0&&tau<1,lit=T>=IGN&&tau<1;
  // rocket: on the pad until liftoff, then along the flight path, nose along the tangent
  let B=_b;if(tau<0)B.copy(P0);else bez(uOf(tau),B);bezT(clamp(uOf(tau),0,1),_tg);
  const fadeR=tau<0.84?1:clamp((0.97-tau)/0.13,0,1);RK.rocket.visible=tau<0.97&&V>0.01;
  if(RK.rocket.visible){const k=proj(B.x,B.y,B.z);RK.rocket.position.copy(_p);RK.rocket.scale.setScalar(EX*k);RK.rocket.quaternion.setFromUnitVectors(_a.set(0,1,0),_tg);
    const glow=lit?(0.95+0.05*Math.sin(T*31)):0.72;RK.rocket.material.color.setRGB(glow*(lit?1.08:0.95),glow*(lit?0.95:0.97),glow*(lit?0.85:1.0));RK.rocket.material.opacity=V*fadeR;}
  RK.pad.visible=V>0.01;if(RK.pad.visible){const k=proj(PAD.x,PAD.y,PAD.z);RK.pad.position.copy(_p);RK.pad.scale.setScalar(EX*k);RK.pad.material.opacity=V;
    const pl=T<IGN?0.75:T<LIFT+10?0.75+0.5*Math.min(1,(T-IGN)/2):0.6;RK.pad.material.color.setRGB(pl*1.1,pl*0.92,pl*0.8);}
  // exhaust: the ground cloud while held down and clearing the tower, then the trail along the climb
  if(T>=IGN&&T<LIFT+12){RK.gAcc=(RK.gAcc||0)+dt*5;while(RK.gAcc>1){RK.gAcc--;puff(PAD.x+R(-18,18),R(8,30),PAD.z+R(-18,18),R(30,55),0.5,T,true);}}
  if(flying&&tau<0.97)emitTrail(B,tau,T);
  const fl=0.85+0.15*Math.sin(T*37)*Math.sin(T*23.3),staged=tau>STAGE,starK=tau<0.8?0:clamp((tau-0.8)/0.1,0,1),endK=tau<0.93?1:clamp((1-tau)/0.07,0,1);
  const fx=B.x,fy=B.y,fz=B.z,flame=lit?(T<LIFT?clamp((T-IGN)/1.5,0,1):1)*endK:0;
  const sm=RK.smoke,fi=RK.fire;sm.begin();fi.begin();
  for(let i=RK.trail.length-1;i>=0;i--){const p=RK.trail[i];if(T>=p.die){RK.trail.splice(i,1);continue;}const age=T-p.b;
    if(p.g){const dr=Math.exp(-age/6);p.x+=p.vx*dr*dt;p.z+=p.vz*dr*dt;p.y+=p.vy*dt*(0.4+0.6*dr);}else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
    const s=p.s0*(1+age*(p.g?0.06:0.035)),life=clamp((p.die-T)/Math.max(1,p.die-p.b),0,1);
    const a=p.a0*Math.min(1,age*1.5)*Math.pow(life,1.3)*(1-0.25*clamp(age/90,0,1))*V;if(a<0.004)continue;
    const dx=p.x-fx,dy=p.y-fy,dz=p.z-fz,dl=Math.hypot(dx,dy,dz),L=flame*(staged?0.25:1)/(1+(dl/(140*EX))**2);// lit by the flame when near it
    const k=proj(p.x,p.y,p.z);sm.push(_p.x,_p.y,_p.z,s*k,0.42+L*0.8,0.45+L*0.45,0.52+L*0.15,a);/* moonlit grey */
    if(L>0.05&&age<6)fi.push(_p.x,_p.y,_p.z,s*k*0.8,1,0.55,0.22,a*L*0.5);}
  // the flame: white core, orange plume (it balloons as the air thins), the glow round it; after staging a smaller, bluer J-2 flame
  if(flame>0.01){const ag=flame*fl*V;
    if(T<LIFT){for(const sd of [-1,1])for(let j=0;j<5;j++){const q=j*28*EX,k=proj(PAD.x+PERP[0]*sd*q,DECK*0.6,PAD.z+PERP[1]*sd*q);fi.push(_p.x,_p.y,_p.z,(40-j*5)*EX*k,1,0.75-j*0.08,0.4-j*0.06,ag*(0.9-j*0.15));}}/* fire out of the trench */
    const len=(staged?50:120)*EX*(1+4*tau),core=(staged?7:18)*EX*(1+2.5*tau),col=staged?[0.78,0.86,1.0]:[1,0.95,0.8];
    for(let j=0;j<8;j++){const f=j/7,k=proj(fx-_tg.x*len*f,fy-_tg.y*len*f,fz-_tg.z*len*f);const r=lerp(col[0],1,f),g=lerp(col[1],staged?0.7:0.42,f),bb=lerp(col[2],staged?0.95:0.14,f);
      fi.push(_p.x,_p.y,_p.z,core*(1.05+f*0.9)*k,r,g,bb,ag*(1-f*0.82)*(1-starK*0.8));}
    const k=proj(fx,fy,fz);fi.push(_p.x,_p.y,_p.z,(staged?220:520)*EX/3*(1+2*tau)*k*(1-starK*0.7),1,staged?0.75:0.62,staged?0.6:0.3,ag*(staged?0.12:0.24));
    if(starK>0){const px=k*Math.hypot(fx-c.x,fy-c.y,fz-c.z)*7/pointScale.value;fi.push(_p.x,_p.y,_p.z,px*(0.8+0.25*Math.sin(T*13)),1,0.96,0.88,1.6*starK*endK*V);}/* the last star */
    if(T<LIFT+6){const kh=proj(PAD.x,300,PAD.z);fi.push(_p.x,_p.y,_p.z,2600*kh,1,0.62,0.32,0.13*ag*Math.min(1,(LIFT+6-T)/3));}}/* the horizon lights up */
  if(staged&&tau<STAGE+1.5/TF){const k=proj(fx,fy,fz),e=1-(tau-STAGE)*TF/1.5;fi.push(_p.x,_p.y,_p.z,900*k,1,0.9,0.7,0.8*e*V);}/* staging flash */
  // the pad: floodlights on the stack, red lights up the tower
  if(RK.pad.visible&&T<TEND){const lk=T<LIFT?1:clamp(1-(T-LIFT)/20,0.4,1);
    for(const [u,y,z,r,g,b,s] of [[-24,134,0,1,0.15,0.1,5],[-24,70,0,1,0.15,0.1,4],[-30,9,-20,0.95,0.95,1,8],[30,9,-20,0.95,0.95,1,8],[-30,9,20,0.95,0.95,1,8]]){
      const bl=r===1?(((T*1.1)%1.6)<0.6?1:0.2):1,k=proj(PAD.x+(PERP[0]*u+AZ[0]*z)*EX,y*EX,PAD.z+(PERP[1]*u+AZ[1]*z)*EX);fi.push(_p.x,_p.y,_p.z,s*EX*k*6,r,g,b,0.8*bl*lk*V);}}
  sm.end();fi.end();
  if(T>=TEND&&!RK.trail.length){RK.phase='idle';RK.rocket.visible=false;}}/* (the pad stays) */
