// ============================================================================
//  Small true things: tonight's real moon (phase, place, lit side) and the bright stars over Montréal turning with
//  real sidereal time; the real hour rung from Notre-Dame and Bon-Secours; Miko's shadows thrown by the street lamps
//  round her; her breath in the cold; rain soaking her coat (darker) and the shake after; ears and head turning to a
//  sound; a yawn, lying down, then a nap when she's left alone. Second pass: her reflection in the shop windows (and a nose print on
//  the glass), cats on the sills, a light and a face at an upstairs window when she barks, prints and snow on her back in the snow, steam
//  from shop doors, one wind for flags, trees, rain, snow and leaves (and leaves piling in the corners in the fall), the métro breathing
//  out of the street grates, the lamps coming on in a wave at dusk and one that buzzes on Saint-Paul, steaming cups on the terraces, a
//  water bowl to drink from, the fireworks on their real summer Saturdays and a light show on the basilica at its evening times.
//  Each on its own flag (WOW.*); WOW.on=0 turns all off.
// ============================================================================
import {THREE,S,VIBE,scene,camera,uTime,clamp,lerp,damp,angDiff,PI,TAU,R,LIGHTS,HALOS,groundAt,view,uWind,WIND,SIGNMASK} from './core.js';
import {geo,LANDMARKS,AUDIT,FLAGM,maskAt,M,heightAt,GROUND_SNOW} from './world.js';
import * as A from './actors.js';
import {mikoWet} from './miko.js';
import {AU} from './audio.js';
import {camRay,camColReady} from './camcol.js';
import {CLK,TOD} from './daytime.js';import {strokes,BELL_REACH} from './streetsound.js';import {emit as sigEmit} from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") the bells, the gusts, the basilica's show */

export const WOW={on:1,sky:1,bells:1,lamps:1,breath:1,wet:1,idle:1,hear:1,refl:1,nose:1,cats:1,peek:1,snow:1,wind:1,leaves:1,metro:1,dusk:1,buzz:1,cafe:1,bowl:1,cal:1,show:1,ms:0,n:0};window.__mikoWOW=WOW;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

// ---------------------------------------------------------------- the real sky
/* low-precision ephemeris (the sun to ~0.01°, the moon to ~1°): ecliptic longitude/latitude → RA/Dec → the sky over 45.50 N 73.56 W
   at the player's own clock. World axes: +x east, +y up, +z south */
const RAD=PI/180,LAT=45.5046*RAD,LON=-73.5566*RAD,EPS=23.4397*RAD,SL=Math.sin(LAT),CL=Math.cos(LAT);
export const SKY={up:true,frac:1,dir:new THREE.Vector3(0.45,0.36,0.82).normalize(),sun:new THREE.Vector3(),lst:0,t:-1e9,tp:-1e9,off:0};window.__mikoMoon=SKY;
function eq2w(ra,dec,lst,o){const H=lst-ra,cd=Math.cos(dec),sd=Math.sin(dec),ch=Math.cos(H);return o.set(-cd*Math.sin(H),SL*sd+CL*cd*ch,-(CL*sd-SL*cd*ch));}
function ecl2eq(l,b){return [Math.atan2(Math.sin(l)*Math.cos(EPS)-Math.tan(b)*Math.sin(EPS),Math.cos(l)),Math.asin(Math.sin(b)*Math.cos(EPS)+Math.cos(b)*Math.sin(EPS)*Math.sin(l))];}
export function skyAt(ms){const d=ms/864e5-10957.5;/* days from J2000.0 */const lst=RAD*(280.16+360.9856235*d)+LON;SKY.lst=lst;
  const M=RAD*(357.5291+0.98560028*d),ls=M+RAD*(1.9148*Math.sin(M)+0.02*Math.sin(2*M)+0.0003*Math.sin(3*M))+RAD*102.9372+PI;const s=ecl2eq(ls,0);eq2w(s[0],s[1],lst,SKY.sun);
  const L=RAD*(218.316+13.176396*d),Mm=RAD*(134.963+13.064993*d),F=RAD*(93.272+13.229350*d),m=ecl2eq(L+RAD*6.289*Math.sin(Mm),RAD*5.128*Math.sin(F)),dist=385001-20905*Math.cos(Mm);
  const v=eq2w(m[0],m[1],lst,SKY.dir),alt=Math.asin(clamp(v.y,-1,1)),a2=alt-Math.asin(6378/dist)*Math.cos(alt),k=Math.cos(a2)/Math.max(1e-6,Math.cos(alt));v.set(v.x*k,Math.sin(a2),v.z*k).normalize();/* (seen from the ground, not the earth's centre: up to a degree lower) */
  SKY.frac=(1-SKY.sun.dot(v))/2;/* lit fraction (sun–earth–moon angle) */SKY.up=v.y>-0.01;return SKY;}
/* the moon's face: the old cratered disc, lit only on the side toward the sun, a faint earthshine on the rest. The disc faces the camera
   (lookAt: local z toward the viewer = -dir, x = up×z, y = z×x), so the sun's direction in that frame gives the terminator */
let MOON=null,HALO=null,MDIR=null,MC=null,MG=null,MBASE=null,MTEX=null,mDone='';
export function skyInit(moon,halo,dir){MOON=moon;HALO=halo;MDIR=dir;SKY.base=dir.clone();SKY.oldMap=moon.material.map;
  MC=document.createElement('canvas');MC.width=MC.height=128;MG=MC.getContext('2d');const src=moon.material.map&&moon.material.map.image;if(src){MG.drawImage(src,0,0,128,128);MBASE=MG.getImageData(0,0,128,128);}
  MTEX=new THREE.CanvasTexture(MC);MTEX.colorSpace=moon.material.map?moon.material.map.colorSpace:THREE.NoColorSpace;scene.add(STARS);}
const _x=new THREE.Vector3(),_y=new THREE.Vector3(),_z=new THREE.Vector3();
function paintMoon(){if(!MBASE)return;_z.copy(SKY.dir).negate();_x.set(_z.z,0,-_z.x).normalize();_y.crossVectors(_z,_x);
  const sx=SKY.sun.dot(_x),sy=SKY.sun.dot(_y),sz=SKY.sun.dot(_z),key=[sx,sy,sz].map(v=>v.toFixed(2)).join();if(key===mDone)return;mDone=key;
  const id=MG.createImageData(128,128),o=id.data,b=MBASE.data;
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){const k=(j*128+i)*4,u=(i+0.5-64)/60,v=(64-j-0.5)/60,r2=u*u+v*v;if(r2>1.08){o[k+3]=0;continue;}
    const w=Math.sqrt(Math.max(0,1-r2)),l=smooth(-0.05,0.09,u*sx+v*sy+w*sz),f=0.05+0.95*l;o[k]=b[k]*f;o[k+1]=b[k+1]*f;o[k+2]=b[k+2]*(f+0.02*(1-l));o[k+3]=b[k+3]*(0.2+0.8*l);}
  MG.putImageData(id,0,0);MTEX.needsUpdate=true;if(MOON.material.map!==MTEX){MOON.material.map=MTEX;MOON.material.needsUpdate=true;}}
/* the bright stars, J2000 (RA hours, Dec degrees, magnitude, B−V): the Big and Little Dippers, Cassiopeia, Orion, the Pleiades, the summer
   triangle and the first-magnitude rest; drawn at the far plane (behind everything, as the sky is) and turned by the real sidereal time */
const CAT=[6.752,-16.716,-1.46,0,14.261,19.182,-0.05,1.23,18.616,38.784,0.03,0,5.278,45.998,0.08,0.8,5.242,-8.202,0.13,-0.03,7.655,5.225,0.34,0.42,5.919,7.407,0.5,1.85,
  19.846,8.868,0.77,0.22,4.599,16.509,0.86,1.54,16.49,-26.432,0.96,1.83,13.42,-11.161,0.97,-0.23,7.755,28.026,1.14,1,22.961,-29.622,1.16,0.09,20.69,45.28,1.25,0.09,
  10.14,11.967,1.35,-0.11,6.977,-28.972,1.5,-0.2,7.577,31.888,1.58,0.03,17.56,-37.104,1.62,-0.22,5.419,6.35,1.64,-0.22,5.438,28.608,1.65,-0.13,5.603,-1.202,1.69,-0.18,
  5.679,-1.943,1.77,-0.2,5.533,-0.299,2.23,-0.22,5.796,-9.67,2.09,-0.18,5.585,9.934,3.33,-0.16,12.9,55.96,1.77,-0.02,11.062,61.751,1.79,1.07,11.031,56.383,2.37,0.03,
  11.897,53.695,2.44,0,12.257,57.033,3.31,0.08,13.399,54.925,2.23,0.02,13.792,49.313,1.86,-0.19,13.42,54.988,4,0.16,3.405,49.861,1.79,0.48,7.14,-26.393,1.83,0.68,
  2.53,89.264,1.98,0.6,6.629,16.399,1.93,0,6.378,-17.956,1.98,-0.24,9.46,-8.659,1.98,1.44,2.12,23.462,2,1.15,0.727,-17.987,2.04,1.02,18.921,-26.297,2.05,-0.13,
  0.14,29.09,2.06,-0.11,1.162,35.621,2.05,1.58,2.065,42.33,2.1,1.37,14.845,74.155,2.08,1.47,17.582,12.56,2.08,0.15,3.136,40.956,2.1,-0.05,11.818,14.572,2.14,0.09,
  0.675,56.537,2.24,1.17,0.153,59.15,2.28,0.34,0.945,60.717,2.15,-0.15,1.43,60.235,2.68,0.13,1.907,63.67,3.37,-0.15,20.37,40.257,2.23,0.67,20.77,33.97,2.48,1.03,
  19.512,27.96,3.08,1.13,19.75,45.131,2.87,-0.03,17.943,51.489,2.24,1.52,10.333,19.842,2.08,1.15,11.235,20.524,2.56,0.12,23.079,15.205,2.49,-0.04,23.063,28.083,2.42,1.67,
  0.221,15.184,2.83,-0.23,21.736,9.875,2.39,1.52,3.791,24.105,2.87,-0.09,3.819,24.053,3.62,-0.07,3.748,24.113,3.7,-0.1,3.763,24.368,3.87,-0.07,3.772,23.948,4.18,-0.06,
  3.753,24.467,4.3,-0.11,5.992,44.947,1.9,0.03,3.038,4.09,2.54,1.64,14.75,27.074,2.37,0.97,13.911,18.398,2.68,0.58,15.578,26.715,2.23,-0.02,15.738,6.426,2.63,1.17,
  13.036,10.959,2.83,0.94,16.504,21.49,2.78,0.94,16.006,-22.622,2.29,-0.12,18.403,-34.385,1.85,-0.03,17.173,-15.725,2.43,0.06,19.771,10.613,2.72,1.52,21.31,62.586,2.45,0.22,
  15.345,71.834,3,0.05,17.537,86.586,4.36,0.02,16.766,82.037,4.21,0.89,15.734,77.794,4.29,0.04,16.292,75.755,4.95,0.37,14.073,64.376,3.65,-0.05,17.507,52.301,2.79,0.98,
  12.934,38.318,2.9,-0.12,12.263,-17.542,2.59,-0.11,1.911,20.808,2.64,0.13,18.835,33.363,3.52,0,18.982,32.69,3.25,-0.05,7.402,-29.303,2.45,-0.08,
  11.237,15.43,3.33,0,9.764,23.774,2.98,0.81,10.278,23.417,3.43,0.31,10.122,16.763,3.5,-0.03,9.879,26.007,3.88,1.22];
const NS=CAT.length/4,STP=new Float32Array(NS*3),STS=new Float32Array(NS),STC=new Float32Array(NS*3),_v=new THREE.Vector3();
for(let i=0;i<NS;i++){const m=CAT[i*4+2],bv=CAT[i*4+3],I=1.35*clamp(Math.pow(10,-0.4*(m-2.2)),0.45,4);STS[i]=clamp(5.6-0.75*m,2.2,6.8);/* (a touch brighter and bigger than the first pass: the made-up bright stars step back too, main.js uReal) */
  const c=bv<0?[0.78,0.86,1]:bv<0.35?[1,1,1]:bv<0.8?[1,0.95,0.82]:bv<1.3?[1,0.84,0.62]:[1,0.7,0.48];STC.set([c[0]*I,c[1]*I,c[2]*I],i*3);}
const stG=new THREE.BufferGeometry();stG.setAttribute('position',new THREE.BufferAttribute(STP,3).setUsage(THREE.DynamicDrawUsage));stG.setAttribute('aS',new THREE.BufferAttribute(STS,1));stG.setAttribute('aC',new THREE.BufferAttribute(STC,3));
const STU={uA:{value:0},uPx:{value:1}};
const STARS=new THREE.Points(stG,new THREE.ShaderMaterial({uniforms:{...STU,uTime},transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,
  vertexShader:`attribute float aS;attribute vec3 aC;uniform float uPx,uTime,uA;varying vec3 vC;
  void main(){vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position*900.0,1.0);gl_Position=p.xyww;
    float tw=0.78+0.22*sin(uTime*(2.3+aS*1.7)+position.x*91.0+position.z*37.0);vC=aC*uA*tw*smoothstep(-0.01,0.1,position.y);gl_PointSize=max(1.0,aS*uPx);}`,
  fragmentShader:`varying vec3 vC;void main(){vec2 q=gl_PointCoord-0.5;float r=dot(q,q)*4.0;gl_FragColor=vec4(vC*(1.0-smoothstep(0.25,1.0,r)),1.0);}`}));
STARS.frustumCulled=false;STARS.renderOrder=-8;STARS.userData.portalKeep=true;STARS.visible=false;
function placeStars(){for(let i=0;i<NS;i++){eq2w(CAT[i*4]*15*RAD,CAT[i*4+1]*RAD,SKY.lst,_v);STP[i*3]=_v.x;STP[i*3+1]=_v.y;STP[i*3+2]=_v.z;}stG.attributes.position.needsUpdate=true;}
/* main.js calls this each frame where it places the moon: true while the real moon is above the horizon (or the real sky is off) */
export const SKYU={uMoonAz:{value:3.3},uReal:{value:0}};/* main.js sky: the aurora's place (just right of the moon) and how far the made-up bright stars step back */
export function skyTick(nightSky,clear){const pxH=view.H;if(!MOON)return true;SKYU.uMoonAz.value=3.3;SKYU.uReal.value=0;if(!WOW.on||!WOW.sky){STARS.visible=false;if(MOON.material.map!==SKY.oldMap){MDIR.copy(SKY.base);MOON.material.map=SKY.oldMap;MOON.material.needsUpdate=true;HALO.scale.setScalar(1);SKY.tp=-1e9;mDone='';}return true;}
  const now=Date.now()+SKY.off;if(Math.abs(now-SKY.t)>2000){SKY.t=now;skyAt(now);placeStars();MDIR.copy(SKY.dir);}
  if(Math.abs(now-SKY.tp)>60000){SKY.tp=now;paintMoon();}
  STARS.visible=nightSky;STU.uA.value=nightSky?lerp(0.15,1,clamp((clear-0.2)/0.8,0,1))*clamp((clear+0.6)/0.7,0,1):0;/* (below 0.1: fog, no star at all) */STU.uPx.value=clamp((pxH||600)/600,0.6,3);
  if(HALO)HALO.scale.setScalar(0.45+0.55*SKY.frac);SKYU.uReal.value=nightSky?1:0;if(SKY.up&&SKY.dir.y>0.03)SKYU.uMoonAz.value=Math.atan2(SKY.dir.x,-SKY.dir.z)+0.66;/* (the curtain sat 0.66 rad right of the old fixed moon: it keeps that place by the real one) */return SKY.up;}

// ---------------------------------------------------------------- the hour, rung
/* at the turn of each real hour the basilica tolls the count (1 to 12) and the Bon-Secours chapel answers a beat behind; heard far (to ~1.1 km),
   much softer with distance. The random church bells hold off while it rings (audio.js AU.tollUntil) */
const ND=geo(45.50452,-73.55613),BS=geo(45.50922,-73.55105),BELL={h:-1};
const lm=(n,f)=>{const l=LANDMARKS.find(o=>o.name===n);if(l){f[0]=l.x;f[1]=l.z;}return f;};
/* (2026-12-28, the owner: "bells should only sound near churches", "the amount of times i hear bells ... is ridiculous") three strokes at noon and at six, each church its own bell, heard no
   farther than its own streets (streetsound.js strokes); before, up to twelve strokes from both towers across the whole port, three times a day */
export function ringHour(n){lm('Notre-Dame Basilica',ND);lm('Notre-Dame-de-Bon-Secours Chapel',BS);const P=A.dog.pos,near=q=>Math.hypot(q[0]-P.x,q[1]-P.z)<BELL_REACH;AU.tollUntil=performance.now()+180000;/* (and none of the day's others for three minutes after) */
  for(const [q,name] of [[ND,'Notre-Dame Basilica'],[BS,'Notre-Dame-de-Bon-Secours Chapel']]){if(near(q)){strokes({x:q[0],z:q[1],name},Math.min(3,n));hearAt(q[0],q[1],BELL_REACH);}else sigEmit('bell',{x:q[0],z:q[1],loud:0.7,range:BELL_REACH,src:name,count:3});}}
WOW.ring=ringHour;
/* (2026-12-26: by the game's hour, as every clock in town. An hour is a minute long, so only noon, six and nine are rung) */
function bells(dt){const h=Math.floor(TOD.h);if(BELL.h<0)BELL.h=h;else if(h!==BELL.h){const on=h===(BELL.h+1)%24;BELL.h=h;if(on&&(h===12||h===18))ringHour(h%12||12);}}

// ---------------------------------------------------------------- ears to a sound
const HEARD={bark:35,meow:20,accordion:40,horn:45,coo:12,gull:30,bikebell:25,clop:25,cheer:60,trainhorn:200,shiphorn:300};
function hearAt(x,z,range){const dog=A.dog;if(!WOW.hear||S.indoor)return;const d=Math.hypot(x-dog.pos.x,z-dog.pos.z);if(d>range||d<0.6)return;
  if((dog.hearCd||0)>0&&dog.hearT>0)return;dog.hearT=1.8;dog.hearX=x;dog.hearZ=z;dog.hearCd=2.5;
  if(dog.curl>0.5&&d<range*0.4&&Math.random()<0.6)dog.idleT=Math.min(dog.idleT,50);/* a near sound wakes her (she stays lying) */}
function hearQ(){for(const a of A.audioQ){const r=HEARD[a[0]];if(r&&a[1]!==undefined)hearAt(a[1],a[2],r);}}

// ---------------------------------------------------------------- shadows round the street lamps
/* each street lamp within 10 m (the nearest three) throws her shadow away from it: long and faint far off, short and dark close in,
   as wide as she is across the light. One instanced draw, no texture */
const LN=3,lsG=new THREE.PlaneGeometry(1,1).rotateX(-PI/2),lsO=new THREE.InstancedBufferAttribute(new Float32Array(LN),1).setUsage(THREE.DynamicDrawUsage);lsG.setAttribute('aO',lsO);
const LSH=new THREE.InstancedMesh(lsG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
  vertexShader:`attribute float aO;varying vec2 vU;varying float vO;void main(){vU=uv;vO=aO;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 vU;varying float vO;void main(){vec2 q=vU*2.0-1.0;float r=length(q);float a=vO*(1.0-smoothstep(0.35,1.0,r))*mix(0.4,1.0,vU.y);gl_FragColor=vec4(0.0,0.0,0.02,a);}`}),LN);
LSH.instanceMatrix.setUsage(THREE.DynamicDrawUsage);LSH.frustumCulled=false;LSH.renderOrder=1;LSH.count=0;scene.add(LSH);
let LG=null,LGn=0;const LCELL=16,near=[],_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0);
function lampGrid(){LG=new Map();LGn=LIGHTS.length;for(const L of LIGHTS){if(L.p!==2||L.apt)continue;const k=Math.floor(L.x/LCELL)*65536+Math.floor(L.z/LCELL);let a=LG.get(k);if(!a)LG.set(k,a=[]);a.push(L);}}
function lampShadows(){const dog=A.dog;LSH.count=0;if(!WOW.lamps||S.indoor||VIBE.blackout||VIBE.echo||S.fly||dog.ride)return;if(!LG||LIGHTS.length!==LGn)lampGrid();
  const x=dog.pos.x,z=dog.pos.z,gy=groundAt(x,z,dog.pos.y+0.01,0.05);if(dog.pos.y-gy>1.2)return;near.length=0;const gx=Math.floor(x/LCELL),gz=Math.floor(z/LCELL);
  for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const a=LG.get(i*65536+j);if(a)for(const L of a){const d=Math.hypot(L.x-x,L.z-z),h=L.y-gy;if(d<10&&d>0.15&&h>1.6&&h<12)near.push([d,L,h]);}}
  if(!near.length)return;near.sort((a,b)=>a[0]-b[0]);const day=VIBE.day?0.25:1,cy=Math.cos(dog.yaw),sy=Math.sin(dog.yaw);let n=0;
  for(const [d,L,h] of near){if(n>=LN)break;const ux=(x-L.x)/d,uz=(z-L.z)/d,len=clamp(d*0.42/(h-0.42),0.15,4.5),al=Math.abs(ux*sy+uz*cy),ac=Math.sqrt(Math.max(0,1-al*al));
    const along=len+0.62*al+0.22*ac,wide=0.2+0.55*ac+0.14*al,op=Math.min(0.85,1.05*day*Math.pow(1-d/10,1.1)*clamp(1.8/len,0.45,1))*clamp((L.i||1)/1.2,0.5,1);
    _p.set(x+ux*(along*0.5-0.1),gy+0.016,z+uz*(along*0.5-0.1));_q.setFromAxisAngle(_up,Math.atan2(ux,uz));_s.set(wide,1,along);_m.compose(_p,_q,_s);LSH.setMatrixAt(n,_m);lsO.array[n]=op;n++;}
  LSH.count=n;LSH.instanceMatrix.needsUpdate=true;lsO.needsUpdate=true;}

// ---------------------------------------------------------------- her breath in the cold
const BR={t:0,k:0},_n=new THREE.Vector3();
function breath(dt){const dog=A.dog;if(!WOW.breath||S.indoor)return;const cold=VIBE.snow||(S.weather==='snow'&&(S.rainAmt||0)>0.3);if(!cold)return;
  const per=dog.pant>0.2||dog.speed>5?0.85:dog.curl>0.5?3.6:2.4;BR.t+=dt;if(BR.t>per){BR.t=0;BR.k=dog.curl>0.5?2:4;}
  if(BR.k>0&&A.D.nose){BR.k--;A.D.nose.getWorldPosition(_n);const fx=Math.sin(dog.yaw),fz=Math.cos(dog.yaw),v=R(0.35,0.6);
    A.spawn({type:'breath',x:_n.x+fx*0.02,y:_n.y-0.01,z:_n.z+fz*0.02,vx:fx*v+dog.speed*fx*0.6+R(-0.05,0.05),vy:R(0.02,0.1),vz:fz*v+dog.speed*fz*0.6+R(-0.05,0.05),life:R(1.1,1.7),t:0,s:R(0.12,0.17)});}}

// ---------------------------------------------------------------- rain in her coat, and the shake
const WET={w:0,set:-1,cd:0,still:0,sh:-1};
function wet(dt,T){const dog=A.dog;if(!WOW.wet){if(WET.set!==0){WET.set=0;mikoWet(0);}return;}
  const rain=(S.rainOnly||0)>0.3&&!S.indoor&&!S.fly;WET.w=rain?Math.min(1,WET.w+dt*(S.rainOnly||0)/35):Math.max(0,WET.w-dt/(S.indoor?70:140));
  WET.cd-=dt;WET.still=dog.speed<0.25&&dog.grounded&&!dog.ride?WET.still+dt:0;
  if(WET.sh<0&&WET.cd<=0&&WET.w>0.35&&WET.still>0.7&&dog.sit<0.3&&(dog.curl||0)<0.1&&(dog.lie||0)<0.1&&(!rain||WET.still>5)){WET.sh=0;WET.cd=rain?30:14;}
  if(WET.sh>=0){WET.sh+=dt;const k=WET.sh/1.15;if(k>=1){WET.sh=-1;}else{const env=Math.sin(PI*Math.min(1,k*1.15))*(k<0.12?k/0.12:1),f=Math.sin(WET.sh*44);
    A.D.root.rotation.z=f*0.3*env;A.D.head.rotation.z=-f*0.5*env;A.D.ears.forEach(e=>{e.rotation.x=-1.0+f*0.6*env;e.rotation.z=e.userData.s*(0.6+0.5*Math.abs(f)*env);});
    WET.w=Math.max(0,WET.w-dt*0.5);if(SNW.k>0.05&&WET.w<0.2){SNW.k=Math.max(0,SNW.k-dt*1.3);if(Math.random()<0.9)snowPuff(dog,f);}else if(Math.random()<0.85){const side=f>0?1:-1,cy=Math.cos(dog.yaw),sy=Math.sin(dog.yaw),al=R(-0.25,0.3);for(let i=0;i<2;i++){const sp=R(1.6,3.2),up=R(0.4,1.6);
      A.spawn({type:i?'splashp':'jet',x:dog.pos.x+sy*al,y:dog.pos.y+R(0.3,0.42),z:dog.pos.z+cy*al,vx:cy*side*sp+sy*R(-0.4,0.4),vy:up,vz:-sy*side*sp+cy*R(-0.4,0.4),life:R(0.45,0.7),t:0,g:dog.pos.y});}}}}
  const ws=Math.round(WET.w*40)/40;if(ws!==WET.set){WET.set=ws;mikoWet(ws);}}

// ---------------------------------------------------------------- left alone: a sit (actors.js, 8 s), a yawn, lying down, a nap
const ID={yawn:-1,next:18};
function idle(dt){const dog=A.dog;S.wowSleep=false;if(!WOW.idle||S.indoor||S.fly||S.mikoFly||dog.ride||S.cine||dog.radioWant||dog.invWant||dog.phoneWant/* (2026-12-14: busy on the smiphone) */){ID.yawn=-1;return;}
  const t=dog.idleT;if(t<1)ID.next=R(16,24);
  dog.curlWant=t>120;dog.lieWant=t>40&&t<=120;S.wowSleep=(dog.curl||0)>0.7;
  if(ID.yawn<0&&t>ID.next&&(dog.curl||0)<0.1&&WET.sh<0){ID.yawn=0;ID.next=t+R(35,70);}
  if(ID.yawn>=0){ID.yawn+=dt;const k=ID.yawn,o=k<0.9?smooth(0,0.9,k):k<1.6?1:1-smooth(1.6,2.3,k);if(k>2.3)ID.yawn=-1;
    A.D.jaw.rotation.x=Math.max(A.D.jaw.rotation.x,0.66*o);A.D.head.rotation.x-=0.38*o;A.D.eyes.forEach(e=>e.scale.y=Math.min(e.scale.y,0.0085*(1-0.8*o)));
    A.D.ears.forEach(e=>{e.rotation.x=lerp(e.rotation.x,-1.45,o*0.6);});}}

// ---------------------------------------------------------------- the façades round her (one grid, built the first time it's asked)
const FCELL=16;let FG=null,FST=0;
function facGrid(){const L=AUDIT.FACADES;if(!L||!L.length)return null;FG=new Map();for(const F of L){const n=Math.ceil(F.len/6);for(let i=0;i<=n;i++){const u=F.len*i/n,k=Math.floor((F.ax+F.tx*u)/FCELL)*65536+Math.floor((F.az+F.tz*u)/FCELL);let a=FG.get(k);if(!a)FG.set(k,a=[]);if(!a.includes(F))a.push(F);}}return FG;}
/* fn(F,u,d) for each street face within R of x,z on its street side (u along it from its start, d out from it) */
function facNear(x,z,R,fn){const g=FG||facGrid();if(!g)return;FST++;const r=Math.ceil(R/FCELL),gx=Math.floor(x/FCELL),gz=Math.floor(z/FCELL);
  for(let i=gx-r;i<=gx+r;i++)for(let j=gz-r;j<=gz+r;j++){const a=g.get(i*65536+j);if(a)for(const F of a){if(F._wst===FST)continue;F._wst=FST;const px=x-F.ax,pz=z-F.az,u=px*F.tx+pz*F.tz,d=px*F.nx+pz*F.nz;if(u<-0.5||u>F.len+0.5||d<-0.3||d>R)continue;fn(F,u,d);}}}
const bizS=bz=>bz._r?bz._r.s:bz.s,bizW=bz=>bz._r?bz._r.w:4;
const hash=(a,b)=>{const h=Math.sin(a*12.9898+b*78.233)*43758.5453;return h-Math.floor(h);};

// ---------------------------------------------------------------- her reflection in a shop window, and a nose print on the glass
/* a copy of each of her meshes (sharing her geometry and skeleton) drawn mirrored in the glass: every vertex is mirrored through the pane,
   then slid along the line to the camera until it sits just in front of the pane, so it shows exactly where a reflection would, the
   nearer parts over the farther, never inside the wall. Dim and additive, faded at the window's edges, only on a shop front's glass */
const RU={uP0:{value:new THREE.Vector3()},uN:{value:new THREE.Vector3(0,0,1)},uT:{value:new THREE.Vector3(1,0,0)},uR:{value:new THREE.Vector4()},uA:{value:0}};
const REF={g:null,list:[],F:null,a:0,on:false,np:0};
function reflMat(src){const c=src.color?src.color.clone():new THREE.Color(1,1,1);const m=new THREE.MeshBasicMaterial({color:c,map:src.map||null,vertexColors:!!src.vertexColors,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,RU);sh.vertexShader='uniform vec3 uP0,uN;varying vec3 vRW;\n'+sh.vertexShader.replace('#include <project_vertex>',`vec4 wq=modelMatrix*vec4(transformed,1.0);
      float sd=dot(wq.xyz-uP0,uN);wq.xyz-=2.0*sd*uN;vec3 rel=wq.xyz-cameraPosition;float s=dot(rel,-uN),D=dot(uP0-cameraPosition,-uN);
      wq.xyz=cameraPosition+rel*((D-0.05+0.02*clamp(s-D,0.0,2.5))/max(s,0.05));vRW=wq.xyz;vec4 mvPosition=viewMatrix*wq;gl_Position=projectionMatrix*mvPosition;`);
    sh.fragmentShader='uniform vec3 uP0,uT;uniform vec4 uR;uniform float uA;varying vec3 vRW;\n'+sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
      {float u=dot(vRW-uP0,uT),y=vRW.y;float e=smoothstep(uR.x,uR.x+0.3,u)*(1.0-smoothstep(uR.y-0.3,uR.y,u))*smoothstep(uR.z,uR.z+0.15,y)*(1.0-smoothstep(uR.w-0.4,uR.w,y));gl_FragColor.rgb*=e*uA*vec3(0.85,0.92,1.05);}`);};
  m.customProgramCacheKey=()=>'mikoRefl';return m;}
function reflBuild(){if(!A.D.root)return false;REF.g=new THREE.Group();REF.g.name='mikoRefl';REF.g.visible=false;scene.add(REF.g);/* (added after her: her matrices are worked out first each frame) */const mats=new Map();
  A.D.root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material))return;let mm=mats.get(o.material);if(!mm)mats.set(o.material,mm=reflMat(o.material));
    const c=o.isSkinnedMesh?new THREE.SkinnedMesh(o.geometry,mm):new THREE.Mesh(o.geometry,mm);if(o.isSkinnedMesh){c.skeleton=o.skeleton;c.bindMatrix.copy(o.bindMatrix);c.bindMode=o.bindMode;}
    c.frustumCulled=false;c.matrixAutoUpdate=false;c.renderOrder=3;c.userData.noTiny=true;
    c.updateMatrixWorld=function(){this.matrixWorld.copy(o.matrixWorld);if(o.isSkinnedMesh){this.bindMatrix.copy(o.bindMatrix);this.bindMatrixInverse.copy(o.bindMatrixInverse);}};c.updateWorldMatrix=c.updateMatrixWorld;
    REF.g.add(c);REF.list.push([c,o]);});return true;}
const shownIn=(o,root)=>{for(let q=o;q&&q!==root;q=q.parent)if(!q.visible)return false;return true;};
function reflect(dt){const dog=A.dog;let best=null,bd=2.4;
  if(WOW.refl&&!S.indoor&&!S.fly&&!dog.ride&&!VIBE.blackout)facNear(dog.pos.x,dog.pos.z,2.4,(F,u,d)=>{if(!F.biz||d<0.12||d>=bd||Math.abs(dog.pos.y-F.gy)>1)return;for(const bz of F.biz){if(bz.cat==='vacant')continue;const s=bizS(bz),w=bizW(bz);if(Math.abs(u-s)<w/2+0.2){best={F,s,w,bz};bd=d;}}});
  if(best&&best.F!==REF.F){REF.F=best.F;}const F=REF.F;const want=best&&F?(VIBE.day?0.12:0.16)*clamp((2.4-bd)/0.8,0,1):0;REF.a=damp(REF.a,want,6,dt);
  if(REF.a<0.004||!F){if(REF.g)REF.g.visible=false;REF.on=false;return;}if(!REF.g&&!reflBuild())return;
  if(best&&best.bz._wg===undefined&&camColReady()){const gs=[];for(const k of [-0.35,-0.15,0.15,0.35])for(const y of [0.5,1.5]){const u=best.s+best.w*k,x=F.ax+F.tx*u+F.nx*2.5,z=F.az+F.tz*u+F.nz*2.5,t=camRay(x,F.gy+y,z,-F.nx,0,-F.nz,3.2);if(t<3.2)gs.push(Math.min(0.6,2.5-t));}
    if(gs.length){gs.sort((a,b)=>a-b);const md=gs[gs.length>>1];best.bz._wg=Math.max(0.05,...gs.filter(g=>g<md+0.08));}}/* (the glass and its riser, not a pilaster standing proud of them: those hide the reflection, as they should) *//* (the shop's glass stands a little out from the mapped wall: found once with the camera's own wall rays) */
  const g0=(best?best.bz._wg??0.05:REF.g0||0.05)+0.035;REF.g0=g0-0.035;RU.uN.value.set(F.nx,0,F.nz);RU.uT.value.set(F.tx,0,F.tz);RU.uP0.value.set(F.ax+F.nx*g0,F.gy,F.az+F.nz*g0);
  if(best)RU.uR.value.set(best.s-best.w/2+0.15,best.s+best.w/2-0.15,F.gy+0.12,F.gy+2.7);RU.uA.value=REF.a;
  const cd=(camera.position.x-RU.uP0.value.x)*F.nx+(camera.position.z-RU.uP0.value.z)*F.nz;if(cd<0.4){REF.g.visible=false;REF.on=false;return;}/* (the camera behind the glass: no reflection) */
  REF.g.visible=true;REF.on=true;for(const [c,o] of REF.list)c.visible=shownIn(o,scene);}
/* the nose print: a soft smudge and two nostrils where she sniffed the glass, fading over twenty seconds */
const NPN=6,npG=new THREE.PlaneGeometry(0.15,0.11),npA=new THREE.InstancedBufferAttribute(new Float32Array(NPN),1).setUsage(THREE.DynamicDrawUsage);npG.setAttribute('aA',npA);
const NPM=new THREE.InstancedMesh(npG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:`attribute float aA;varying vec2 vU;varying float vA;void main(){vU=uv*2.0-1.0;vA=aA;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 vU;varying float vA;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 q=vU;float sm=1.0-smoothstep(0.35,1.0,length(q*vec2(0.9,1.25)));vec2 a=(q-vec2(-0.3,-0.05))*vec2(3.2,4.4),b=(q-vec2(0.3,-0.05))*vec2(3.2,4.4);
    float ns=max(1.0-smoothstep(0.55,1.0,length(a)),1.0-smoothstep(0.55,1.0,length(b)));float grain=0.6+0.4*h(floor(q*28.0));float al=(sm*0.35+ns*0.55)*grain*vA;if(al<0.004)discard;gl_FragColor=vec4(0.86,0.9,0.95,al*0.8);}`}),NPN);
NPM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);NPM.frustumCulled=false;NPM.renderOrder=4;NPM.count=0;scene.add(NPM);
const NP=[];for(let i=0;i<NPN;i++)NP.push({t:99,m:new THREE.Matrix4()});let npI=0,npCd=0;const _np=new THREE.Vector3();
function nosePrint(dt){const dog=A.dog;npCd-=dt;
  if(WOW.nose&&REF.F&&REF.a>0.05&&dog.sniff>0.6&&!(dog.eatT>0)&&npCd<=0&&A.D.nose){const F=REF.F;A.D.nose.getWorldPosition(_np);const fx=Math.sin(dog.yaw),fz=Math.cos(dog.yaw);
    const ny=Math.max(_np.y,dog.pos.y+0.47),t=-(fx*F.nx+fz*F.nz)>0.55?camRay(_np.x+F.nx*0.5,ny,_np.z+F.nz*0.5,-F.nx,0,-F.nz,1.2):9,ds=t-0.5;/* (the glass right in front of her nose, wherever the shopfront has it) */
    if(ds<0.4&&ds>-0.15){npCd=2.2;const p=NP[npI];npI=(npI+1)%NPN;p.t=0;const x=_np.x+F.nx*(0.5-t)+F.nx*0.02,z=_np.z+F.nz*(0.5-t)+F.nz*0.02;
      _q.setFromAxisAngle(_up,Math.atan2(F.nx,F.nz));p.m.compose(_p.set(x,ny,z),_q,_s.set(1,1,1));/* (where her nose met the glass before it went down to sniff) */A.audioQ.push(['sniff',x,z]);}}
  let n=0;for(const p of NP){p.t+=dt;if(p.t>=20)continue;NPM.setMatrixAt(n,p.m);npA.array[n]=(1-p.t/20)*Math.min(1,p.t*4);n++;}NPM.count=n;if(n){NPM.instanceMatrix.needsUpdate=true;npA.needsUpdate=true;}}

// ---------------------------------------------------------------- cats on the sills, and a face at an upstairs window
/* a few cats in the old town, each curled in a loaf on a cushion in a shop window: the head follows Miko about, and when she stops near one it
   gives her the slow blink (eyes closing, held, opening) that cats give a friend */
const CATS={list:null,ledge:null};
function catsBuild(){CATS.list=[];const L=AUDIT.FACADES;if(!L||!A.cats.length)return;const Cat=A.cats[0].constructor,picks=[[243,-150],[300,-262],[226,-372],[205,-90],[338,-395]],used=new Set();
  const lg=new THREE.SphereGeometry(1,14,7),parts=[];
  for(const [px,pz] of picks){let best=null,bd=40;for(const F of L){if(!F.biz||F.zone!=='old'||used.has(F))continue;const d=Math.hypot(F.mx-px,F.mz-pz);if(d>=bd)continue;
      for(const bz of F.biz){if(bz.cat!=='shop'&&bz.cat!=='gallery'&&bz.cat!=='cafe')continue;const s=bizS(bz),w=bizW(bz);if(w<3.2)continue;const u=s-w*0.3;if(u<0.8||u>F.len-0.8)continue;const x=F.ax+F.tx*u+F.nx*0.24,z=F.az+F.tz*u+F.nz*0.24,m=maskAt(x+F.nx*0.5,z+F.nz*0.5);if(m!==M.WALK&&m!==M.ROAD&&m!==M.FREE)continue;best={F,u,x,z};bd=d;break;}}
    if(!best)continue;used.add(best.F);const {F,x,z}=best,y=F.gy+0.8,ry=Math.atan2(F.nx,F.nz)+(used.size%2?0.75:-0.75);
    const c=new Cat();c.g.position.set(x,y-0.085,z);c.g.rotation.y=ry;c.g.scale.setScalar(1.3);c.g.visible=false;/* (sunk into the cushion to the elbows: a loaf, paws tucked) */
    parts.push([x,y,z,ry]);CATS.list.push({c,x,z,y,ry,F,bl:-1,blCd:R(3,6),look:0});}
  if(parts.length){const im=new THREE.InstancedMesh(lg,new THREE.MeshLambertMaterial({color:0x7a2e2a}),parts.length);parts.forEach(([x,y,z,ry],i)=>{im.setMatrixAt(i,_m.compose(_p.set(x,y-0.06,z),_q.setFromAxisAngle(_up,ry),_s.set(0.2,0.065,0.26)));});im.frustumCulled=false;im.visible=false;scene.add(im);CATS.ledge=im;}}
function sillCats(dt,T){if(!WOW.cats){if(CATS.list)for(const k of CATS.list)k.c.g.visible=false;if(CATS.ledge)CATS.ledge.visible=false;return;}if(!CATS.list)catsBuild();const dog=A.dog;let anyNear=false;
  for(const k of CATS.list){const dx=dog.pos.x-k.x,dz=dog.pos.z-k.z,d=Math.hypot(dx,dz),vis=d<32&&!S.indoor;k.c.g.visible=vis;if(!vis)continue;anyNear=true;const c=k.c;
    const a=angDiff(k.ry,Math.atan2(dx,dz)),tgt=d<14&&Math.abs(a)<1.9?clamp(a,-1.25,1.25):Math.sin(T*0.25+k.x)*0.5;c.head.rotation.y=damp(c.head.rotation.y,tgt,d<14?5:1.5,dt);c.head.rotation.x=damp(c.head.rotation.x,d<14?clamp((0.5-(k.y-dog.pos.y))*0.25,-0.3,0.2):0,3,dt);
    k.look=d<5&&dog.speed<0.4?k.look+dt:0;k.blCd-=dt;if(k.bl<0&&k.look>1.2&&k.blCd<=0){k.bl=0;k.blCd=R(5,9);}
    let e=1;if(k.bl>=0){k.bl+=dt;const b=k.bl;e=b<0.5?1-smooth(0,0.5,b):b<1.3?0.02:b<1.9?smooth(1.3,1.9,b):1;if(b>1.9)k.bl=-1;}else{c.blinkT-=dt;if(c.blinkT<0)c.blinkT=R(2,7);if(c.blinkT<0.15)e=0.15;}
    c.eyes.forEach(q=>q.scale.y=0.009*Math.max(0.05,e));
    c.tail.forEach((s,i)=>{s.rotation.x=i===0?-1.2:0.2;s.rotation.y=Math.sin(T*1.2+i*0.6+k.x)*0.18;});c.body.scale.y=1;}
  if(CATS.ledge)CATS.ledge.visible=anyNear;}
/* bark under a dark upstairs window and, now and then, its light comes on, a shape comes to the glass to look down, goes, and the light goes off */
const PEEK={m:null,t:-1,cd:0,F:null};const wallH=F=>F.Hr>0?F.Hr:(F.b&&F.b.h)||0;/* (the wall's real height where it's known) */
function peekMesh(){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{uK:{value:0},uS:{value:0},uX:{value:0}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform float uK,uS,uX;varying vec2 vU;
  void main(){vec2 q=vU;float fr=step(0.06,q.x)*step(q.x,0.94)*step(0.05,q.y)*step(q.y,0.95);float bar=1.0-step(abs(q.x-0.5),0.018)*0.85-step(abs(q.y-0.62),0.015)*0.85;
    vec3 room=mix(vec3(1.0,0.72,0.42),vec3(1.0,0.86,0.62),q.y)*(0.75+0.25*smoothstep(0.9,0.2,distance(q,vec2(0.5,0.85))));
    vec2 h=(q-vec2(0.5+uX,0.42))*vec2(1.0,0.85);float head=1.0-smoothstep(0.1,0.125,length(h-vec2(0.0,0.12)));float body=1.0-smoothstep(0.17,0.2,length((h-vec2(0.0,-0.24))*vec2(0.85,0.55)));float fig=max(head,body)*uS;
    vec3 c=mix(room,vec3(0.11,0.07,0.06),fig*0.92)*bar;float a=fr*uK;if(a<0.003)discard;gl_FragColor=vec4(c*mix(0.25,1.0,uK),a);}`}));m.renderOrder=2;m.frustumCulled=false;m.visible=false;scene.add(m);return m;}
function peek(dt){if(!PEEK.m)PEEK.m=peekMesh();const m=PEEK.m,U=m.material.uniforms,dog=A.dog;PEEK.cd-=dt;
  if(PEEK.t<0&&WOW.peek&&A.events.bark&&PEEK.cd<=0&&!S.indoor&&!VIBE.day&&Math.random()<0.45){let best=null,bd=7;
    facNear(dog.pos.x,dog.pos.z,7,(F,u,d)=>{if(wallH(F)<8||d<0.6||d>=bd||(F.biz&&F.biz.length)||Math.abs(dog.pos.y-F.gy)>1.2)return;const nm=Math.max(1,Math.round(F.len/4)),mw=F.len/nm,k=clamp(Math.floor(u/mw),0,nm-1);best={F,u:(k+0.5)*mw};bd=d;});
    if(best){const {F,u}=best,H=wallH(F),st=H/Math.max(2,Math.round(H/3.8)),y=F.gy+st*1.5+0.1;m.position.set(F.ax+F.tx*u+F.nx*0.09,y,F.az+F.tz*u+F.nz*0.09);m.rotation.set(0,Math.atan2(F.nx,F.nz),0);m.scale.set(1.05,1.5,1);PEEK.t=0;PEEK.cd=22;PEEK.F=F;}}
  if(PEEK.t<0){m.visible=false;return;}PEEK.t+=dt;const t=PEEK.t;if(t>9.5||S.indoor){PEEK.t=-1;m.visible=false;return;}m.visible=true;
  U.uK.value=t<1.1?0:t<1.25?(Math.random()<0.5?0.4:1):t<8.4?1:t<8.5?0.5:0;U.uS.value=t<2.2?0:t<2.9?smooth(2.2,2.9,t):t<6.6?1:t<7.4?1-smooth(6.6,7.4,t):0;U.uX.value=t<2.9?0.28*(1-smooth(2.2,2.9,t)):t>6.6?-0.25*smooth(6.6,7.4,t):Math.sin(t*0.9)*0.02;}

// ---------------------------------------------------------------- snow: her prints stay, snow settles on her back and tuque, steam from shop doors
const SNW={k:0,blk:null,cap:null,doors:[],dx:1e9,dz:1e9,dt:0};
function snowMeshes(){if(!A.D.body)return false;const mt=new THREE.MeshLambertMaterial({color:0xcfd6e0,flatShading:true});
  SNW.blk=new THREE.Mesh(new THREE.SphereGeometry(1,12,6,0,TAU,0,PI*0.45),mt);SNW.blk.position.set(0,0.07,0.035);SNW.blk.visible=false;A.D.body.add(SNW.blk);
  if(A.D.tuque){SNW.cap=new THREE.Mesh(new THREE.SphereGeometry(1,10,5,0,TAU,0,PI*0.5),mt);SNW.cap.position.set(0,0.052,-0.006);SNW.cap.rotation.x=-0.25;SNW.cap.visible=false;A.D.tuque.add(SNW.cap);}return true;}
function snowfx(dt){const dog=A.dog,snowy=(GROUND_SNOW.value||0)>0.3&&!S.indoor,falling=(S.rainAmt||0)>0.3&&!S.indoor&&!S.fly;
  const PK=A.PAWK;if(PK){const on=WOW.snow&&snowy;PK.life=on?80:7;PK.n=on?320:140;PK.sz=on?1.6:1;if(PK.m){const c=PK.m.material;if(on!==!!c.userData.sn){c.userData.sn=on;c.color.set(on?0x3a4658:0x000000);c.opacity=on?0.62:0.45;}}}/* (prints in the snow last and fill in slowly; on bare ground the old seven seconds) */
  if(!WOW.snow){SNW.k=0;}else if(falling&&!dog.ride)SNW.k=Math.min(1,SNW.k+dt*(S.rainAmt||0)/80);else if(!snowy||S.indoor)SNW.k=Math.max(0,SNW.k-dt/(S.indoor?20:60));
  if(SNW.k>0.02&&!SNW.blk&&!snowMeshes())return;
  if(SNW.blk){const v=SNW.k>0.02,k=Math.sqrt(SNW.k);SNW.blk.visible=v;if(v)SNW.blk.scale.set(0.045+0.015*k,0.006+0.014*k,0.12+0.03*k);if(SNW.cap){SNW.cap.visible=v&&A.D.tuque.visible;if(v)SNW.cap.scale.set(0.024+0.008*k,0.008+0.012*k,0.024+0.008*k);}}
  if(WET.sh<0&&WET.cd<=0&&SNW.k>0.5&&WET.still>1.6&&dog.sit<0.3&&(dog.curl||0)<0.1&&(dog.lie||0)<0.1){WET.sh=0;WET.cd=falling?25:10;}/* (she shakes it off: the same shake as after rain) */
  doorSteam(dt);}
function snowPuff(dog,f){const side=f>0?1:-1,cy=Math.cos(dog.yaw),sy=Math.sin(dog.yaw),al=R(-0.2,0.25),sp=R(0.6,1.4);
  A.spawn({type:'breath',x:dog.pos.x+sy*al,y:dog.pos.y+R(0.35,0.5),z:dog.pos.z+cy*al,vx:cy*side*sp,vy:R(0.2,0.8),vz:-sy*side*sp,life:R(0.6,1),t:0,s:R(0.08,0.14)});}
/* warm air out of a shop door when someone comes out, white in the cold (the Seasons' winter, or snow on the ground) */
function doorSteam(dt){const dog=A.dog;if(!WOW.snow||S.indoor||!(VIBE.key==='snow'||(GROUND_SNOW.value||0)>0.5))return;
  if(Math.hypot(dog.pos.x-SNW.dx,dog.pos.z-SNW.dz)>15){SNW.dx=dog.pos.x;SNW.dz=dog.pos.z;SNW.doors.length=0;facNear(dog.pos.x,dog.pos.z,30,(F,u,d)=>{if(!F.biz)return;for(const bz of F.biz){if(bz.cat==='vacant')continue;const s=bizS(bz);SNW.doors.push({x:F.ax+F.tx*s+F.nx*0.3,z:F.az+F.tz*s+F.nz*0.3,y:F.gy,nx:F.nx,nz:F.nz,cd:R(0,6),p:0});}});}
  SNW.dt-=dt;const chk=SNW.dt<=0;if(chk)SNW.dt=0.25;
  for(const D of SNW.doors){D.cd-=dt;if(chk&&D.cd<=0){for(const p of A.people){const q=p.pos;if(!q||Math.abs(q.x-D.x)>1.7||Math.abs(q.z-D.z)>1.7)continue;if(Math.hypot(q.x-D.x,q.z-D.z)<1.5){D.p=0.7;D.cd=R(8,14);break;}}if(D.cd<=0&&Math.random()<0.004){D.p=0.7;D.cd=R(12,25);}}
    if(D.p>0){D.p-=dt;for(let i=0;i<2;i++)A.spawn({type:'steam',x:D.x+D.nz*R(-0.5,0.5),y:D.y+R(1.2,2.1),z:D.z-D.nx*R(-0.5,0.5),vx:D.nx*R(0.4,0.9),vy:R(0.25,0.5),vz:D.nz*R(0.4,0.9),life:R(1.4,2.4),t:0,s:R(0.25,0.45)});}}}

// ---------------------------------------------------------------- one wind
/* a heading that wanders slowly (mostly from the west-south-west, as Montréal's does), a strength that breathes over a minute or two, gusts
   now and then, stronger in the rain and the storms. core.js uWind carries it to the shaders; WD is its push on things that drift */
export const WD={x:0,z:0};const WN={t:R(0,500),g:0,gt:R(5,20)};
function wind(dt){const u=uWind.value;if(!WOW.wind){WIND.x=0.8;WIND.z=0.6;WIND.s=0.5;u.set(0.8,0.6,0.5,uTime.value*3.4);WD.x=WD.z=0;for(const f of FLAGM)if(f.matrixAutoUpdate&&f.userData.ry0!==undefined)f.rotation.y=f.userData.ry0;return;}
  const fz=VIBE.freeze;if(!fz)WN.t+=dt;const t=WN.t;const a=-0.4+0.8*Math.sin(t*0.009)+0.35*Math.sin(t*0.031+1.3);
  WN.gt-=dt;if(WN.gt<=0){WN.gt=R(8,30);WN.g=R(0.12,0.35);if(!fz&&(WN.g>0.22||S.storm)){const d=A.dog.pos;sigEmit('gust',{x:d.x-WIND.x*60,z:d.z-WIND.z*60,dx:WIND.x,dz:WIND.z,loud:clamp(WN.g/0.35+(S.storm?0.3:0),0,1),speed:9,range:220,src:'wind'});}}/* (Step 4 signals: a strong gust starts 60 m upwind of her and travels at the wind's own pace) */WN.g=Math.max(0,WN.g-dt*0.06);
  let s=0.5+0.16*Math.sin(t*0.021+0.5)+0.08*Math.sin(t*0.067)+WN.g;if(S.storm)s+=0.3;else if(S.weather==='rain')s+=0.1;s=clamp(s,0.3,1);if(!fz)WIND.s=damp(WIND.s,s,1.2,dt);
  WIND.x=Math.cos(a);WIND.z=Math.sin(a);u.x=WIND.x;u.y=WIND.z;u.z=WIND.s;if(!fz)u.w+=dt*3.4*(0.4+1.2*WIND.s);
  const k=fz?0:Math.max(0,WIND.s-0.35)*1.2;WD.x=WIND.x*k;WD.z=WIND.z*k;
  const fa=Math.atan2(-WIND.z,WIND.x);for(const f of FLAGM){if(!f.matrixAutoUpdate)continue;if(f.userData.ry0===undefined)f.userData.ry0=f.rotation.y;f.rotation.y+=angDiff(f.rotation.y,fa+Math.sin(t*0.7+f.position.x)*0.15)*Math.min(1,dt*0.8);}}/* (the pole flags swing round to fly downwind) */
/* leaves in the fall: blown down the street with the wind (main.js airSys reads WD) and piling up in the corners where a wall meets a wall */
const LV={im:null,spots:[],cx:1e9,cz:1e9,k:0},LVN=40;
function leafPiles(dt){const on=WOW.leaves&&WOW.wind&&VIBE.key==='autumn'&&!S.indoor;LV.k=on?Math.min(1,LV.k+dt/90):Math.max(0,LV.k-dt/4);
  if(LV.k<=0){if(LV.im)LV.im.visible=false;return;}
  if(!LV.im){const g=new THREE.IcosahedronGeometry(1,1);{const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const y=pa.getY(i);pa.setY(i,Math.max(-0.15,y));const k=0.85+0.3*hash(pa.getX(i)*7.1,pa.getZ(i)*3.3);pa.setXYZ(i,pa.getX(i)*k,pa.getY(i)*k,pa.getZ(i)*k);}g.computeVertexNormals();}/* (a lumpy low mound) */LV.im=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),LVN);LV.im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(LVN*3),3);LV.im.frustumCulled=false;LV.im.count=0;scene.add(LV.im);}
  const dog=A.dog;if(Math.hypot(dog.pos.x-LV.cx,dog.pos.z-LV.cz)>14){LV.cx=dog.pos.x;LV.cz=dog.pos.z;LV.spots.length=0;
    facNear(dog.pos.x,dog.pos.z,30,(F,u,d)=>{if(F.len<2)return;const cand=[[0.45,1.2],[F.len-0.45,1.2]];for(let q=3;q<F.len-2;q+=5)cand.push([q+hash(F.ax+q,F.az)*2,0.5]);
      for(const [u0,w] of cand){const x=F.ax+F.tx*u0+F.nx*0.4,z=F.az+F.tz*u0+F.nz*0.4,m=maskAt(x,z),h=hash(x,z);if((m!==M.WALK&&m!==M.FREE&&m!==M.PARK)||h>w)continue;/* (at the ends of a wall, where it meets the next, nearly always; along it now and then) */
        if(LV.spots.length<LVN)LV.spots.push({x,z,y:groundAt(x,z,F.gy+0.5,0.05),ry:Math.atan2(F.tx,F.tz),h,nx:F.nx,nz:F.nz});}});}
  const im=LV.im;let n=0;for(const p of LV.spots){const lee=0.55+0.45*clamp(-(p.nx*WIND.x+p.nz*WIND.z)+0.3,0,1),k=LV.k*lee*(0.6+0.5*p.h);if(k<0.05)continue;
    im.setMatrixAt(n,_m.compose(_p.set(p.x,p.y,p.z),_q.setFromAxisAngle(_up,p.ry+p.h),_s.set(0.3*k+0.08,0.14*k+0.02,0.42*k+0.1)));const c=[[0.42,0.2,0.07],[0.36,0.24,0.09],[0.3,0.13,0.05],[0.46,0.3,0.1]][Math.floor(p.h*4)];im.instanceColor.setXYZ(n,c[0],c[1],c[2]);n++;}
  im.count=n;im.visible=n>0;im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;}

// ---------------------------------------------------------------- the métro under the street
/* the Orange line runs under Square-Victoria, Place-d'Armes and Champ-de-Mars: a few grates in the pavement above it breathe out warm air
   as a train goes under (about every four minutes, alternating ways, on the real clock), with the rumble coming up through the ground */
const MET={pts:null,L:0,gr:null,im:null,s:-1};
function metroInit(){const P=[[-425,321],[-268,-159],[19,-642]],seg=[];let L=0;for(let i=0;i+1<P.length;i++){const l=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);seg.push({a:P[i],b:P[i+1],l,s0:L});L+=l;}MET.seg=seg;MET.L=L;MET.gr=[];
  const at=s=>{for(const g of seg)if(s<=g.s0+g.l||g===seg[seg.length-1]){const k=(s-g.s0)/g.l;return [g.a[0]+(g.b[0]-g.a[0])*k,g.a[1]+(g.b[1]-g.a[1])*k];}};MET.at=at;
  for(const f of [0.08,0.22,0.36,0.58,0.73,0.88]){const s=f*L,[x0,z0]=at(s);let q=null;for(let r=0;r<16&&!q;r+=0.75)for(let a=0;a<TAU;a+=0.4){const x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;if(maskAt(x,z)===M.WALK&&maskAt(x+1,z)===M.WALK&&maskAt(x-1,z)===M.WALK&&maskAt(x,z+1)===M.WALK&&maskAt(x,z-1)===M.WALK){q=[x,z];break;}}
    if(q)MET.gr.push({x:q[0],z:q[1],y:groundAt(q[0],q[1],heightAt(q[0],q[1])+1,0.05),s,ry:Math.atan2(seg[0].b[0]-seg[0].a[0],seg[0].b[1]-seg[0].a[1]),k:0});}
  const n=MET.gr.length*9;const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),n);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);let i=0;
  for(const g of MET.gr){_q.setFromAxisAngle(_up,g.ry);const put=(u,v,y,sx,sy,sz,c)=>{_p.set(u,y,v).applyQuaternion(_q);im.setMatrixAt(i,_m.compose(_p.set(g.x+_p.x,g.y+y,g.z+_p.z),_q,_s.set(sx,sy,sz)));im.instanceColor.setXYZ(i,c,c,c*1.05);i++;};
    put(0,0,0.004,0.74,0.008,1.44,0.02);for(let b=0;b<7;b++)put(-0.3+b*0.1,0,0.014,0.035,0.022,1.4,0.16);put(0,0.7,0.014,0.76,0.024,0.05,0.2);}
  im.count=i;im.frustumCulled=false;scene.add(im);MET.im=im;}
function metro(dt){if(!WOW.metro){AU.metroRum=0;if(MET.im)MET.im.visible=false;return;}if(!MET.gr)metroInit();MET.im.visible=!S.indoor;
  const now=(Date.now()+SKY.off)/1000,per=240,cyc=Math.floor(now/per),ph=now-cyc*per,sp=13,dir=cyc%2?-1:1,run=(MET.L+120)/sp;
  let ts=-1e9;if(ph<run)ts=dir>0?-60+ph*sp:MET.L+60-ph*sp;MET.s=ts;const dog=A.dog;let rum=0;
  if(ts>-1e8){const [tx,tz]=MET.at(clamp(ts,0,MET.L));const d=Math.hypot(tx-dog.pos.x,tz-dog.pos.z)+Math.max(0,-ts,ts-MET.L);rum=S.indoor?0:0.5*Math.pow(clamp(1-d/80,0,1),1.5);
    if(rum>0){camera.getWorldDirection(_n);const dx=tx-camera.position.x,dz=tz-camera.position.z;AU.metroPan=clamp((dx*-_n.z+dz*_n.x)/(Math.hypot(dx,dz)+0.1),-1,1)*0.6;}}
  AU.metroRum=rum;
  for(const g of MET.gr){const k=ts>-1e8?clamp(1-Math.abs(ts-g.s)/45,0,1):0;g.k=damp(g.k,k,k>g.k?3:0.5,dt);if(g.k<0.03||S.indoor||Math.abs(g.x-dog.pos.x)>45||Math.abs(g.z-dog.pos.z)>45)continue;
    for(let r=g.k*dt*45;r>0;r--)if(Math.random()<r)A.spawn({type:'steam',x:g.x+R(-0.3,0.3),y:g.y+0.05,z:g.z+R(-0.6,0.6),vx:R(-0.15,0.15),vy:R(0.9,1.6)*(0.5+g.k),vz:R(-0.15,0.15),life:R(2.2,3.8),t:0,s:R(0.5,0.9)});}}

// ---------------------------------------------------------------- dusk: the lamps come on in a wave; one on Saint-Paul buzzes and flickers
export const LW={on:false,k:null};
const DW={t:-1,x:0,z:0,day:null,lit:[]},FL={L:null,hs:[],near:false,f:1,b:0,cd:2,bz:0,init:false};
const waveK=(x,z,ph)=>{const on=Math.hypot(x-DW.x,z-DW.z)/16+(ph%1)*1.6,e=DW.t-on;return e<0?0.03:e<0.5?(Math.random()<0.5?0.12:1):1;};
LW.k=h=>{let k=1;if(DW.t>=0)k*=waveK(h.x,h.z,h.ph);if(FL.near&&h._fl)k*=FL.f;return k;};
function dusk(dt){const day=!!VIBE.day;if(DW.day===null)DW.day=day;
  if(WOW.dusk&&DW.day&&!day&&!S.indoor){if(DW.t>=0)for(const L of DW.lit)L.i=L._i0;DW.t=0;DW.x=A.dog.pos.x;DW.z=A.dog.pos.z;DW.lit=LIGHTS.filter(L=>L.p===2&&!L.apt&&Math.abs(L.x-DW.x)<300&&Math.abs(L.z-DW.z)<300);for(const L of DW.lit)L._i0=L.i;}DW.day=day;
  if(DW.t>=0){DW.t+=dt;if(DW.t>22||!WOW.dusk||VIBE.day){for(const L of DW.lit)L.i=L._i0;DW.t=-1;DW.lit=[];}else for(const L of DW.lit)L.i=L._i0*waveK(L.x,L.z,hash(L.x,L.z));}
  /* the buzzing lamp: a street lamp on Saint-Paul by Saint-Sulpice, fine from afar; close to, it hums and its light stutters now and then */
  if(!FL.init){FL.init=true;let bd=4;for(const L of LIGHTS){if(L.p!==2||L.apt)continue;const d=Math.hypot(L.x-263,L.z+185.9);if(d<bd){bd=d;FL.L=L;}}if(FL.L){FL.i0=FL.L.i;for(const h of HALOS)if(Math.abs(h.x-FL.L.x)<1.4&&Math.abs(h.z-FL.L.z)<1.4&&Math.abs(h.y-FL.L.y)<2.5){h._fl=1;FL.hs.push(h);}}}
  const L=FL.L,dog=A.dog;const near=!!L&&WOW.buzz&&!S.indoor&&!VIBE.day&&DW.t<0&&Math.hypot(L.x-dog.pos.x,L.z-dog.pos.z)<16;
  if(!near){if(FL.near&&L){L.i=FL.i0;FL.f=1;}FL.near=false;}else{FL.near=true;FL.cd-=dt;if(FL.b<=0&&FL.cd<=0){FL.b=R(0.5,1.3);FL.cd=R(2.5,7);A.audioQ.push(['buzz',L.x,L.z,FL.b]);}
    if(FL.b>0){FL.b-=dt;FL.f=Math.random()<0.45?R(0.05,0.3):1;}else{FL.f=1;FL.bz-=dt;if(FL.bz<=0){FL.bz=1.6;if(Math.hypot(L.x-dog.pos.x,L.z-dog.pos.z)<7)A.audioQ.push(['buzz',L.x,L.z,1.4]);}}L.i=FL.i0*FL.f;}
  LW.on=DW.t>=0||FL.near;}

// ---------------------------------------------------------------- café life: steam off the cups on the terraces; a water bowl by a door
const CAFE={im:null,n:0,t:0};
function cafe(dt){const C=AUDIT.CUPS;if(!WOW.cafe||!C||!C.length){if(CAFE.im)CAFE.im.visible=false;return;}
  if(!CAFE.im){const g=new THREE.CylinderGeometry(0.036,0.028,0.07,9).translate(0,0.035,0);CAFE.im=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0xf2efe8}),C.length);
    C.forEach((c,i)=>{const [x,z]=c,y=c[3]=heightAt(x,z)+(c[2]||0.745);CAFE.im.setMatrixAt(i,_m.compose(_p.set(x,y,z),_q.identity(),_s.set(1,1,1)));});CAFE.im.frustumCulled=false;scene.add(CAFE.im);}/* (one draw for every cup in town) */
  CAFE.im.visible=!S.indoor;CAFE.t-=dt;if(CAFE.t>0||S.indoor)return;CAFE.t=0.09;const cx=camera.position.x,cz=camera.position.z;
  const puff=(x,y,z)=>A.spawn({type:'steam',x:x+R(-0.01,0.01),y,z:z+R(-0.01,0.01),vx:R(-0.03,0.03),vy:R(0.12,0.22),vz:R(-0.03,0.03),life:R(1.2,2),t:0,s:R(0.05,0.08)});
  for(const c of C){if(Math.abs(c[0]-cx)>18||Math.abs(c[1]-cz)>18)continue;if(Math.random()<0.5)puff(c[0],c[3]+0.08,c[1]);}
  for(const c of AUDIT.CUPS2||[]){if(Math.abs(c[0]-cx)>18||Math.abs(c[1]-cz)>18)continue;if(Math.random()<0.4)puff(c[0],c[2]+0.02,c[1]);}}/* (and the cups the event terraces set out themselves, events.js) */
const BOWL={list:null,pr:null,dr:null};window.__mikoBowls=BOWL;
function bowlsBuild(){BOWL.list=[];const L=AUDIT.FACADES;if(!L)return;const used=new Set();
  for(const [px,pz] of [[243,-150],[226,-372]]){let best=null,bd=60;for(const F of L){if(!F.biz||used.has(F))continue;const d=Math.hypot(F.mx-px,F.mz-pz);if(d>=bd)continue;for(const bz of F.biz){if(bz.cat!=='cafe'&&bz.cat!=='shop')continue;const s=bizS(bz),w=bizW(bz),u=s+w/2-0.45;if(u>F.len-0.4)continue;
      const x=F.ax+F.tx*u+F.nx*0.75,z=F.az+F.tz*u+F.nz*0.75;if(maskAt(x,z)!==M.WALK)continue;best={F,x,z};bd=d;break;}}/* (clear of the shopfront, which stands up to ~0.6 m out from the mapped wall) */
    if(!best)continue;used.add(best.F);const {F,x,z}=best,y=groundAt(x,z,F.gy+0.5,0.05);
    const pr=[[0.0,0],[0.1,0],[0.125,0.012],[0.14,0.055],[0.135,0.058],[0.118,0.02],[0.0,0.02]].map(([a,b])=>new THREE.Vector2(a,b));const bw=new THREE.Mesh(new THREE.LatheGeometry(pr,18),new THREE.MeshLambertMaterial({color:0xa8adb6,emissive:0x101216}));bw.position.set(x,y,z);scene.add(bw);
    const U={uR:{value:-9},uTime};const wm=new THREE.Mesh(new THREE.CircleGeometry(0.122,22).rotateX(-PI/2),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
      vertexShader:`varying vec2 vU;void main(){vU=position.xz/0.122;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`uniform float uR,uTime;varying vec2 vU;void main(){float r=length(vU),e=uTime-uR;float w=e>0.0&&e<2.0?sin((r-e*0.45)*38.0)*exp(-e*2.2)*smoothstep(e*0.45+0.15,e*0.45-0.05,r):0.0;
        vec3 c=mix(vec3(0.16,0.2,0.24),vec3(0.32,0.38,0.44),0.5+0.5*vU.y)+vec3(0.5,0.55,0.6)*max(w,0.0)*0.8+vec3(0.25)*pow(max(0.0,1.0-length(vU-vec2(-0.35,-0.35))*2.2),3.0);gl_FragColor=vec4(c,0.82);}`}));
    wm.position.set(x,y+0.045,z);wm.renderOrder=2;scene.add(wm);BOWL.list.push({x,y,z,bw,wm,U});}
  BOWL.pr=document.createElement('div');BOWL.pr.className='mk-prompt';BOWL.pr.style.opacity=0;BOWL.pr.innerHTML='<b>X</b> drink';document.body.appendChild(BOWL.pr);}
addEventListener('keydown',e=>{if(e.code!=='KeyX'||e.repeat||!BOWL.near||BOWL.dr||!WOW.on||!document.body.classList.contains('playing')||S.indoor)return;BOWL.dr={b:BOWL.near,t:0,l:0};e.preventDefault();e.stopImmediatePropagation();},true);/* (X by the bowl: a drink, not a sit; registered before main.js's keys) */
function bowls(dt,T){if(!BOWL.list)bowlsBuild();const dog=A.dog;let near=null;
  for(const b of BOWL.list){const d=Math.hypot(b.x-dog.pos.x,b.z-dog.pos.z),v=WOW.bowl&&d<40&&!S.indoor;b.bw.visible=b.wm.visible=v;if(v&&d<1.05&&dog.grounded&&!S.fly&&!dog.ride&&Math.abs(dog.pos.y-b.y)<0.5)near=b;}
  BOWL.near=near;if(BOWL.pr)BOWL.pr.style.opacity=near&&!BOWL.dr?1:0;
  const D=BOWL.dr;if(!D)return;const b=D.b;D.t+=dt;if(D.t>2.9||(D.t>0.5&&dog.speed>1.2)||!WOW.bowl||S.indoor){if(D.t<2.9)dog.eatT=0;BOWL.dr=null;return;}
  /* she steps up to it, head down, and laps (miko.js's own drinking pose, the one the flat's bowl uses: dog.eatT, 'water') */
  const tg=Math.atan2(b.x-dog.pos.x,b.z-dog.pos.z);if(D.t<0.4){dog.yaw+=angDiff(dog.yaw,tg)*Math.min(1,dt*10);const fx=Math.sin(dog.yaw),fz=Math.cos(dog.yaw),k=Math.min(1,dt*7);dog.pos.x+=(b.x-fx*0.4-dog.pos.x)*k;dog.pos.z+=(b.z-fz*0.4-dog.pos.z)*k;}
  if(D.t>0.3&&!D.on){D.on=1;dog.eatT=2.5;dog.eatKind='water';}
  D.l-=dt;if(D.t>0.7&&D.t<2.7&&D.l<=0){D.l=0.22;b.U.uR.value=uTime.value;A.audioQ.push(['splash',b.x,b.z]);if(Math.random()<0.25)A.audioQ.push(['drip',b.x,b.z]);}}

// ---------------------------------------------------------------- the real calendar: the fireworks' summer Saturdays, the basilica's evening show
/* L'International des Feux: Saturday nights from late June to early August, 22:00 to about 22:30 (the last minutes the finale). fireworks.js asks */
WOW.fwShow=()=>{if(WOW.fwTest)return WOW.fwTest;/* (2026-12-26: by the game's clock and its own week: the sixth night of seven, no snow on the ground) */if(CLK.day%7!==5||GROUND_SNOW.value>0.3)return 0;const h=TOD.h;return h>=22&&h<23.3?1:h>=23.3&&h<23.8?2:0;};
/* the basilica's evening light show (its real one plays inside, three times an evening; here its façade carries it too): slow washes of
   colour climbing the stone, at about 18:00, 19:30 and 21:00 for 40 minutes (not Sunday's last), one draw only while it plays */
const SHOW={m:null,init:false};
WOW.showOn=()=>{if(WOW.showTest)return true;const h=TOD.h;return [18,19.5,21].some(s=>h>=s&&h<s+1.15)&&!(CLK.day%7===6&&h>=21);};/* (2026-12-26: the game's hours; about seventy seconds each) */
function showInit(){SHOW.init=true;/* the façade's front, measured with the camera's wall rays from Place d'Armes (the portico; the towers stand ~1.6 m behind it) */
  const c=[-8.7,-2.4],nx=-0.937,nz=-0.349;
  /* a plane a little behind the façade, drawn only where something stands in front of it (depth test GREATER): the light falls on the stone,
     the towers and whatever is in the square, never on the sky round them, like a projector's would */
  const W=46,H=72,y0=heightAt(c[0]+nx*2,c[1]+nz*2)-2;const U={uTime,uK:{value:0}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthFunc:THREE.GreaterDepth,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float uTime,uK;varying vec2 vU;
    void main(){vec2 q=vec2((vU.x-0.5)*${W.toFixed(1)},vU.y*${H.toFixed(1)});float edge=smoothstep(0.0,0.06,vU.x)*smoothstep(1.0,0.94,vU.x)*smoothstep(1.0,0.9,vU.y);
      float t=uTime*0.12,ph=fract(t*0.25);vec3 a=vec3(0.25,0.4,1.0),b=vec3(1.0,0.62,0.25),c=vec3(0.75,0.3,0.95);vec3 col=ph<0.33?mix(a,b,smoothstep(0.2,0.33,ph)):ph<0.66?mix(b,c,smoothstep(0.53,0.66,ph)):mix(c,a,smoothstep(0.86,1.0,ph));
      float climb=smoothstep(0.0,1.0,1.0-abs(fract(q.y/40.0-uTime*0.05)-0.5)*2.0);float cols=0.65+0.35*sin(q.x*0.8+uTime*0.6);
      float base=0.3+0.7*smoothstep(0.0,10.0,q.y)*(1.0-0.45*smoothstep(25.0,70.0,q.y));vec3 o=col*(0.35+0.65*climb)*cols*base;gl_FragColor=vec4(o*edge*uK*0.42,1.0);}`}));
  m.position.set(c[0]-nx*2.2,y0+H/2,c[1]-nz*2.2);m.rotation.y=Math.atan2(nx,nz);m.renderOrder=2;m.frustumCulled=false;m.visible=false;scene.add(m);SHOW.m=m;
  /* (2026-12-06, the owner: its colours in every look) the lit stone's stand-in for the signs' mask, just in front of the portico: drawn nowhere
     itself (no colour, no depth), only green into the mask while the show plays, so core.js sgKeep gives the façade back its own colours */
  {const k=new THREE.Mesh(new THREE.PlaneGeometry(W+6,H),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));k.position.set(c[0]+nx*0.4,y0+H/2,c[1]+nz*0.4);k.rotation.y=Math.atan2(nx,nz);k.visible=false;k.frustumCulled=false;scene.add(k);
    (SIGNMASK.x||(SIGNMASK.x=[])).push(k);if(SIGNMASK.m&&!SIGNMASK.m.includes(k))SIGNMASK.m.push(k);SHOW.k=k;}SHOW.U=U;SHOW.c=c;SHOW.n=[nx,nz];}
function basilica(dt){if(!SHOW.init)showInit();if(!SHOW.m)return;{const sh=WOW.show&&WOW.showOn();if(sh!==SHOW.sig){const was=SHOW.sig;SHOW.sig=sh;if(was!==undefined)sigEmit('event',{x:SHOW.c[0],z:SHOW.c[1],id:'basilica-show',on:sh,loud:0.6,range:700,src:'basilica'});}}/* (Step 4 signals: the show starts and ends) */const fr=(camera.position.x-SHOW.c[0])*SHOW.n[0]+(camera.position.z-SHOW.c[1])*SHOW.n[1];const on=WOW.show&&!S.indoor&&!VIBE.day&&WOW.showOn()&&fr>8&&Math.hypot(SHOW.c[0]-camera.position.x,SHOW.c[1]-camera.position.z)<700;/* (from in front of it only: seen from behind or the side the plane's light would fall on the wrong walls) */
  SHOW.U.uK.value=damp(SHOW.U.uK.value,on?1:0,0.6,dt);SHOW.m.visible=SHOW.U.uK.value>0.01;if(SHOW.k)SHOW.k.visible=SHOW.U.uK.value>0.5;}/* (its own colours once it is bright: while it comes up the look keeps the stone) */

export function updateWow(dt,T){if(!WOW.on){LSH.count=0;if(WET.set!==0){WET.set=0;mikoWet(0);}wowOff();return;}const t0=performance.now();const dog=A.dog;
  dog.hearCd=Math.max(0,(dog.hearCd||0)-dt);if(WOW.hear)hearQ();if(WOW.bells)bells(dt);lampShadows();breath(dt);wet(dt,T);idle(dt);
  wind(dt);leafPiles(dt);reflect(dt);nosePrint(dt);sillCats(dt,T);peek(dt);snowfx(dt);metro(dt);dusk(dt);cafe(dt);bowls(dt,T);basilica(dt);
  WOW.ms+=performance.now()-t0;WOW.n++;}
/* WOW.on=0: everything this pass added goes back the way it was */
function wowOff(){const u=uWind.value;u.set(0.8,0.6,0.5,uTime.value*3.4);WD.x=WD.z=0;WIND.s=0.5;for(const f of FLAGM)if(f.matrixAutoUpdate&&f.userData.ry0!==undefined)f.rotation.y=f.userData.ry0;
  if(REF.g)REF.g.visible=false;REF.a=0;NPM.count=0;if(CATS.list)for(const k of CATS.list)k.c.g.visible=false;if(CATS.ledge)CATS.ledge.visible=false;if(PEEK.m)PEEK.m.visible=false;PEEK.t=-1;
  if(SNW.blk)SNW.blk.visible=false;if(SNW.cap)SNW.cap.visible=false;const PK=A.PAWK;if(PK){PK.life=7;PK.n=140;PK.sz=1;if(PK.m&&PK.m.material.userData.sn){PK.m.material.userData.sn=false;PK.m.material.color.set(0);PK.m.material.opacity=0.45;}}
  if(LV.im)LV.im.visible=false;LV.k=0;AU.metroRum=0;if(MET.im)MET.im.visible=false;if(DW.t>=0){for(const L of DW.lit)L.i=L._i0;DW.t=-1;}if(FL.near&&FL.L){FL.L.i=FL.i0;FL.near=false;}LW.on=false;
  if(CAFE.im)CAFE.im.visible=false;if(BOWL.list)for(const b of BOWL.list)b.bw.visible=b.wm.visible=false;if(BOWL.pr)BOWL.pr.style.opacity=0;BOWL.near=null;BOWL.dr=null;if(SHOW.m)SHOW.m.visible=false;}
WOW._np=NPM;WOW._wet=WET;WOW._idle=ID;WOW._sky=SKY;WOW._ref=REF;WOW._cats=CATS;WOW._peek=PEEK;WOW._snw=SNW;WOW._met=MET;WOW._dw=DW;WOW._fl=FL;WOW._bowl=BOWL;WOW._show=SHOW;WOW._lv=LV;/* (for tests) */
