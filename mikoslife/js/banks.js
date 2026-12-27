// ============================================================================
//  MIKO: the banks (2026-12-21, the owner: "perfect the nature vibe")
//  FLOW MAP: how the town's water moves, 4 m a texel, built once from the water grid. The river runs downstream (north-east, past the
//  Old Port), the canal along its channel, the pond turns slowly; every bank slows what passes it and turns it along itself, and the
//  corners eddy (the curl of a slow noise, strongest by the banks). rg the velocity, b how near a bank (the foam), a how far from one.
//  The water's shader (waterrefl.js waterShade) scrolls its ripples and its foam along it in two phases.
//  DRIFT: leaves, petals, foam flecks and pollen afloat near the camera, carried by the same flow map: they eddy at the corners, slow
//  and gather at the banks. One instanced draw (a flat quad each, an atlas of eight), lit like the town.
//  FERNS: Poisson disk sampled (Bridson's, a minimum distance that grows away from the water) along the banks and the lawn edges by the
//  water, only on grass and soil (never a path, a road, a quay's coping or a deck, nor on a bench or a trunk). Fronds with alpha masked
//  leaflets, of every size and lean, swaying in the town's wind (core.js uWind). One instanced draw, near the camera only.
//  Off on the low tier: fewer of each. S.noDrift / S.noFerns turn them off.
// ============================================================================
import {THREE,PI,TAU,scene,camera,uTime,uWind,S,VIBE,Q,solidAt} from './core.js';
import {WU,onFrame} from './waterrefl.js';

const C={};/* the world's grid and lookups, from world.js buildWater */
const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const hsh=(i,j,s)=>{let q=(i*374761393+j*668265263+s*982451653)>>>0;q=(q^(q>>>13))*1274126177>>>0;return ((q^(q>>>16))>>>0)/4294967296;};
const vnoise=(x,z,s=0)=>{const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);
  return (hsh(i,j,s)*(1-ux)+hsh(i+1,j,s)*ux)*(1-uz)+(hsh(i,j+1,s)*(1-ux)+hsh(i+1,j+1,s)*ux)*uz;};
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

export function initBanks(ctx){Object.assign(C,ctx);try{buildFlow();}catch(e){console.warn('[banks] flow',e);}try{initDrift();}catch(e){console.warn('[banks] drift',e);}FERN.todo=true;onFrame(tickBanks);}

// ================================================================ the flow map
const FL={FS:4,FW:0,FH:0,X0:0,Z0:0,px:null,dL:null,dW:null,ok:false};
export const flowState=()=>({ok:FL.ok,w:FL.FW,h:FL.FH,ms:FL.ms});
function buildFlow(){const t0=performance.now(),{GW,GH,MASK,CANALW,M}=C,FS=FL.FS,FW=Math.ceil(GW/FS),FH=Math.ceil(GH/FS),N=FW*FH;
  FL.FW=FW;FL.FH=FH;FL.X0=C.X0;FL.Z0=C.Z0;const wet=new Uint8Array(N),lv=new Uint8Array(N);
  for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){let n=0,l=0;for(const [a,b] of [[1,1],[3,1],[1,3],[3,3]]){const x=Math.min(GW-1,i*FS+a),z=Math.min(GH-1,j*FS+b),k=z*GW+x,m=MASK[k];if(m===M.WATER||m===M.BRIDGE){n++;l=CANALW[k];}}
    if(n>=2){wet[j*FW+i]=1;lv[j*FW+i]=l;}}
  /* metres to the nearest land (from the water) and to the nearest water (from the land): a two-pass chamfer */
  const cham=src=>{const D=new Float32Array(N),a=FS,b=FS*1.4142;for(let o=0;o<N;o++)D[o]=src(o)?0:1e6;
    for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){const o=j*FW+i;let d=D[o];if(!d)continue;if(i>0)d=Math.min(d,D[o-1]+a);if(j>0){d=Math.min(d,D[o-FW]+a);if(i>0)d=Math.min(d,D[o-FW-1]+b);if(i<FW-1)d=Math.min(d,D[o-FW+1]+b);}D[o]=d;}
    for(let j=FH-1;j>=0;j--)for(let i=FW-1;i>=0;i--){const o=j*FW+i;let d=D[o];if(!d)continue;if(i<FW-1)d=Math.min(d,D[o+1]+a);if(j<FH-1){d=Math.min(d,D[o+FW]+a);if(i<FW-1)d=Math.min(d,D[o+FW+1]+b);if(i>0)d=Math.min(d,D[o+FW-1]+b);}D[o]=d;}
    for(let o=0;o<N;o++)if(D[o])D[o]=Math.max(0.5,D[o]-FS/2);return D;};
  const dL=cham(o=>!wet[o]),dW=cham(o=>wet[o]);FL.dL=dL;FL.dW=dW;
  const G0=0.362,G1=-0.932;/* downstream: the St. Lawrence past the Old Port, to the north-east */
  let vx=new Float32Array(N),vz=new Float32Array(N);const at=(i,j)=>dL[Math.max(0,Math.min(FH-1,j))*FW+Math.max(0,Math.min(FW-1,i))];
  for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){const o=j*FW+i;if(!wet[o])continue;const d=dL[o],L=lv[o];
    let gx=at(i+1,j)-at(i-1,j),gz=at(i,j+1)-at(i,j-1);const gl=Math.hypot(gx,gz);let nx=0,nz=0;if(gl>1e-3){nx=gx/gl;nz=gz/gl;}
    let tx=-nz,tz=nx,ux,uz,sp;
    if(L===0){if(tx*G0+tz*G1<0){tx=-tx;tz=-tz;}const w=Math.exp(-d/22);ux=G0*(1-w)+tx*w;uz=G1*(1-w)+tz*w;const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;sp=sm(0,14,d)*(0.28+0.72*sm(18,90,d));}/* (the open river full speed; a basin's water, never far from a wall, slow) */
    else if(L===1){if(tx*G0+tz*G1<0){tx=-tx;tz=-tz;}ux=tx;uz=tz;sp=0.5*sm(0,8,d);}/* the canal: down its channel, to the harbour */
    else{ux=tx;uz=tz;sp=0.16*sm(0,4,d);}/* a pond: one slow turn */
    const x=C.X0+i*FS+2,z=C.Z0+j*FS+2,e=Math.exp(-d/16)*(L===0?0.34:L===1?0.2:0.07),q=38,h=2;/* the eddies: the curl of a slow noise (no sources, no sinks), by the banks */
    const ex=(vnoise(x/q,(z+h)/q,7)-vnoise(x/q,(z-h)/q,7))/(2*h)*q,ez=-(vnoise((x+h)/q,z/q,7)-vnoise((x-h)/q,z/q,7))/(2*h)*q;
    vx[o]=ux*sp+ex*e;vz[o]=uz*sp+ez*e;}
  for(let p=0;p<3;p++){const ax=new Float32Array(N),az=new Float32Array(N);/* smoothed over the water (the land holds still, so a bank slows what passes it) */
    for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){const o=j*FW+i;if(!wet[o])continue;if(i===0||j===0||i===FW-1||j===FH-1){ax[o]=vx[o];az[o]=vz[o];continue;}
      let sx=0,sz=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const q=o+b*FW+a;sx+=vx[q];sz+=vz[q];}ax[o]=sx/9;az[o]=sz/9;}
    vx=ax;vz=az;}
  const px=new Uint8Array(N*4);
  for(let o=0;o<N;o++){const w=wet[o];px[o*4]=Math.round(127.5+127*Math.max(-1,Math.min(1,vx[o])));px[o*4+1]=Math.round(127.5+127*Math.max(-1,Math.min(1,vz[o])));
    px[o*4+2]=w?Math.round(255*Math.max(0,1-dL[o]/9)):255;px[o*4+3]=w?Math.round(255*Math.min(1,dL[o]/48)):0;}
  FL.px=px;const t=new THREE.DataTexture(px,FW,FH,THREE.RGBAFormat,THREE.UnsignedByteType);t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;
  WU.tFlow.value=t;WU.uFlowR.value.set(C.X0,C.Z0,FW*FS,FH*FS);WU.uFlowOn.value=1;FL.ok=true;FL.ms=Math.round(performance.now()-t0);console.info('[banks] flow map',FW+'x'+FH,FL.ms,'ms');}
/* the flow at a point (bilinear): velocity x, z (-1..1), how near a bank (0..1) */
const _f=[0,0,0];function flowAt(x,z){const u=(x-FL.X0)/FL.FS-0.5,v=(z-FL.Z0)/FL.FS-0.5,i=Math.floor(u),j=Math.floor(v);
  if(!FL.ok||i<0||j<0||i>=FL.FW-1||j>=FL.FH-1){_f[0]=0.362*0.9;_f[1]=-0.932*0.9;_f[2]=0;return _f;}
  const fx=u-i,fz=v-j,P=FL.px,W=FL.FW,o=(j*W+i)*4,o2=o+W*4,k00=(1-fx)*(1-fz),k10=fx*(1-fz),k01=(1-fx)*fz,k11=fx*fz;
  for(let c=0;c<3;c++)_f[c]=(P[o+c]*k00+P[o+4+c]*k10+P[o2+c]*k01+P[o2+4+c]*k11)/255;_f[0]=_f[0]*2-1;_f[1]=_f[1]*2-1;return _f;}
const dWAt=(x,z)=>{const i=Math.floor((x-FL.X0)/FL.FS),j=Math.floor((z-FL.Z0)/FL.FS);return !FL.dW||i<0||j<0||i>=FL.FW||j>=FL.FH?1e6:FL.dW[j*FL.FW+i];};

// ================================================================ the drift: what floats on the flow
const DN=Q.low?220:900,DR={mesh:null,n:DN,x:new Float32Array(DN),z:new Float32Array(DN),vx:new Float32Array(DN),vz:new Float32Array(DN),yaw:new Float32Array(DN),spin:new Float32Array(DN),
  sz:new Float32Array(DN),tile:new Uint8Array(DN),age:new Float32Array(DN),life:new Float32Array(DN),wy:new Float32Array(DN),ph:new Float32Array(DN),near:false,nearT:0,stat:0,ms:0};
/* the atlas: eight 64 px tiles. 0 a green leaf, 1 a yellow one, 2 a red maple leaf, 3 a brown curled one, 4 pink petals, 5 white petals,
   6 a fleck of foam (bubbles), 7 a raft of pollen */
function driftAtlas(){const T=64,c=document.createElement('canvas');c.width=T*8;c.height=T;const g=c.getContext('2d');const rnd=mulberry(9127);
  const leaf=(ox,col,vein,lobed)=>{g.save();g.translate(ox+T/2,T/2);g.rotate(-0.6);g.fillStyle=col;g.beginPath();
    if(lobed){for(let k=0;k<=10;k++){const a=-PI/2+k/10*TAU,r=k%2?11:24;g.lineTo(Math.cos(a)*r,Math.sin(a)*r*0.95+2);}}else{g.moveTo(0,-26);g.quadraticCurveTo(15,-6,0,22);g.quadraticCurveTo(-15,-6,0,-26);}
    g.fill();g.strokeStyle=vein;g.lineWidth=1.6;g.beginPath();g.moveTo(0,-22);g.lineTo(0,28);g.stroke();for(let k=-2;k<=2;k++){g.beginPath();g.moveTo(0,k*7);g.lineTo(9,k*7-6);g.moveTo(0,k*7);g.lineTo(-9,k*7-6);g.stroke();}g.restore();};
  leaf(0,'#4c6e22','#36501a');leaf(T,'#b09a2a','#8a7420');leaf(T*2,'#a8401c','#7a2c14',true);
  {g.save();g.translate(T*3+T/2,T/2);g.rotate(0.9);g.fillStyle='#5a4128';g.beginPath();g.moveTo(0,-24);g.quadraticCurveTo(12,-4,2,22);g.quadraticCurveTo(-4,4,-8,-4);g.quadraticCurveTo(-10,-14,0,-24);g.fill();g.strokeStyle='#3e2c1a';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-20);g.lineTo(1,26);g.stroke();g.restore();}
  const petal=(ox,col,n)=>{for(let k=0;k<n;k++){g.save();g.translate(ox+T/2+(rnd()-0.5)*24,T/2+(rnd()-0.5)*24);g.rotate(rnd()*TAU);g.fillStyle=col;g.beginPath();g.ellipse(0,0,5+rnd()*3,8+rnd()*4,0,0,TAU);g.fill();g.restore();}};
  petal(T*4,'#e8a6b8',4);petal(T*5,'#ece6dc',5);
  for(let k=0;k<26;k++){const a=rnd()*TAU,r=Math.pow(rnd(),0.7)*24;g.fillStyle=rnd()<0.6?'#d8dcdc':'#b8c0c2';g.beginPath();g.arc(T*6+T/2+Math.cos(a)*r,T/2+Math.sin(a)*r*0.8,1.5+rnd()*4.5*(1-r/30),0,TAU);g.fill();}
  for(let k=0;k<90;k++){const a=rnd()*TAU,r=Math.pow(rnd(),0.8)*27;g.fillStyle=rnd()<0.7?'#c8b040':'#a89030';g.beginPath();g.arc(T*7+T/2+Math.cos(a)*r,T/2+Math.sin(a)*r*0.7,0.9+rnd()*1.6,0,TAU);g.fill();}
  const t=new THREE.CanvasTexture(c);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;return t;}
function initDrift(){if(DR.mesh)return;const base=new THREE.PlaneGeometry(1,1).rotateX(-PI/2),g=new THREE.InstancedBufferGeometry();
  g.index=base.index;for(const k of ['position','normal','uv'])g.setAttribute(k,base.attributes[k]);
  const aP=new THREE.InstancedBufferAttribute(new Float32Array(DN*4),4),aS=new THREE.InstancedBufferAttribute(new Float32Array(DN*4),4);aP.setUsage(THREE.DynamicDrawUsage);aS.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP',aP);g.setAttribute('aS',aS);g.instanceCount=0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);
  const m=new THREE.MeshLambertMaterial({map:driftAtlas(),alphaTest:0.45,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec4 aP,aS;varying float vTint;\n'+sh.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n{float c=cos(aP.w),s=sin(aP.w);vec2 q=transformed.xz*aS.x;transformed=vec3(c*q.x-s*q.y,0.0,s*q.x+c*q.y)+aP.xyz;}')
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2((uv.x+aS.y)/8.0,uv.y);vTint=aS.z;');
    sh.fragmentShader='varying float vTint;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vTint;');};
  m.customProgramCacheKey=()=>'drift1';
  const me=new THREE.Mesh(g,m);me.name='drift';me.frustumCulled=false;me.matrixAutoUpdate=false;me.userData.noTiny=true;me.renderOrder=1;me.visible=false;scene.add(me);DR.mesh=me;}
/* what a new one is, by the look's season: leaves, petals, foam, pollen */
function driftKind(){const k=VIBE.key||'',r=Math.random();
  if(k==='snow'||k==='snownight')return r<0.8?6:3;
  if(k==='autumn')return r<0.25?2:r<0.45?1:r<0.62?3:r<0.67?0:6;
  if(k==='spring'||k==='blossom')return r<0.3?4:r<0.42?5:r<0.55?0:r<0.72?7:6;
  return r<0.2?0:r<0.27?1:r<0.33?3:r<0.37?2:r<0.43?4:r<0.47?5:r<0.68?7:6;}
const SZ=[[0.17,0.27],[0.17,0.26],[0.2,0.3],[0.16,0.24],[0.09,0.13],[0.09,0.13],[0.16,0.42],[0.14,0.3]];
function respawn(i,fx,fz,R){const W=C.WATER;for(let t=0;t<6;t++){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*R,x=fx+Math.cos(a)*r,z=fz+Math.sin(a)*r;if(C.maskAt(x,z)!==W)continue;
    const kd=driftKind(),f=flowAt(x,z);if(kd===6&&f[2]<0.3&&t<5)continue;/* (foam is born by the banks) */
    DR.x[i]=x;DR.z[i]=z;DR.vx[i]=f[0]*0.7;DR.vz[i]=f[1]*0.7;DR.yaw[i]=Math.random()*TAU;DR.spin[i]=(Math.random()-0.5)*0.5;DR.tile[i]=kd;DR.sz[i]=SZ[kd][0]+Math.random()*(SZ[kd][1]-SZ[kd][0]);
    DR.age[i]=0;DR.life[i]=14+Math.random()*26;DR.wy[i]=C.waterYAt(x,z);DR.ph[i]=Math.random()*TAU;return true;}
  DR.life[i]=0;DR.age[i]=1;return false;}
const _fw=new THREE.Vector3();
function updateDrift(dt,t){const me=DR.mesh;if(!me)return;const c=camera.position;
  if(S.noDrift||VIBE.curve||S.indoor){me.visible=false;return;}
  if(t>DR.nearT){DR.nearT=t+500;let n=0;for(let k=0;k<24&&!n;k++){const a=k/24*TAU,r=k%2?22:48;if(C.maskAt(c.x+Math.cos(a)*r,c.z+Math.sin(a)*r)===C.WATER)n++;}if(C.maskAt(c.x,c.z)===C.WATER)n++;DR.near=n>0;}
  if(!DR.near){me.visible=false;return;}
  const t0=performance.now();me.visible=true;camera.getWorldDirection(_fw);const fl=Math.hypot(_fw.x,_fw.z)||1,fx=c.x+_fw.x/fl*16,fz=c.z+_fw.z/fl*16;
  const g=me.geometry,P=g.attributes.aP.array,Sa=g.attributes.aS.array,W=C.WATER,SP=0.62;let rs=0;
  for(let i=0;i<DN;i++){DR.age[i]+=dt;let x=DR.x[i],z=DR.z[i];
    if(DR.age[i]>DR.life[i]||(x-c.x)*(x-c.x)+(z-c.z)*(z-c.z)>72*72){if(rs<40&&respawn(i,fx,fz,46)){rs++;x=DR.x[i];z=DR.z[i];}else{Sa[i*4]=0;continue;}}
    const f=flowAt(x,z),k=Math.min(1,dt*0.7);/* (a light thing takes a second or two to come to the water's speed) */
    DR.vx[i]+=(f[0]*SP-DR.vx[i])*k+(Math.random()-0.5)*0.5*dt;DR.vz[i]+=(f[1]*SP-DR.vz[i])*k+(Math.random()-0.5)*0.5*dt;/* (and a little wander of its own) */
    const nx=x+DR.vx[i]*dt,nz=z+DR.vz[i]*dt;
    if(C.maskAt(nx,nz)===W){DR.x[i]=nx;DR.z[i]=nz;}else{DR.vx[i]*=0.2;DR.vz[i]*=0.2;if(DR.life[i]-DR.age[i]>6)DR.life[i]=DR.age[i]+6+Math.random()*6;}/* (against the bank: it lodges there a while, then goes) */
    DR.yaw[i]+=(DR.spin[i]*(0.3+Math.hypot(DR.vx[i],DR.vz[i]))+(f[0]*DR.vz[i]-f[1]*DR.vx[i])*0.8)*dt;/* (turned by the eddies too) */
    const a=DR.age[i],fd=Math.min(1,a/1.6,(DR.life[i]-a)/1.6),kd=DR.tile[i];
    P[i*4]=DR.x[i];P[i*4+1]=DR.wy[i]+(kd===6?0.009:0.014)+Math.sin(t*0.0017+DR.ph[i])*0.006;P[i*4+2]=DR.z[i];P[i*4+3]=DR.yaw[i];
    Sa[i*4]=DR.sz[i]*Math.max(0,fd);Sa[i*4+1]=kd;Sa[i*4+2]=0.85+0.3*((i*0.618)%1);}
  g.instanceCount=DN;g.attributes.aP.needsUpdate=true;g.attributes.aS.needsUpdate=true;DR.ms=DR.ms*0.9+(performance.now()-t0)*0.1;}
export const driftState=()=>({on:!!(DR.mesh&&DR.mesh.visible),n:DN,ms:+DR.ms.toFixed(3)});

// ================================================================ the ferns
const FERN={todo:false,gen:null,mesh:null,n:0,x:null,z:null,y:null,yaw:null,s:null,sy:null,tx:null,tz:null,tint:null,bins:new Map(),cx:1e9,cz:1e9,t:0,key:'',ms:0,buildMs:0,uD:{value:70}};
const FMAX=Q.low?5000:16000,FVIS=Q.low?700:2400,FBIN=16;
/* a frond: a stem down the middle and its leaflets (pinnae), longest a third of the way up, each a row of lobes, as an alpha mask */
function frondTex(){const w=64,h=256,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const rnd=mulberry(4411);
  g.strokeStyle='#2c4418';g.lineWidth=2.2;g.beginPath();g.moveTo(w/2,h);g.lineTo(w/2,2);g.stroke();
  for(let t=0.05;t<0.985;t+=0.036){const y=h*(1-t),L=29*Math.pow(Math.sin(PI*Math.min(1,t*1.08+0.04)),0.75)*(1-0.18*t)+2;
    for(const sd of [-1,1]){const ex=w/2+sd*L,ey=y-L*0.42,lob=Math.max(2,Math.round(L/4.2));const col=`hsl(${92+t*14+rnd()*8},${44+rnd()*10}%,${20+t*14+rnd()*5}%)`;g.fillStyle=col;
      for(let k=0;k<lob;k++){const u=(k+0.5)/lob,px=w/2+(ex-w/2)*u,py=y+(ey-y)*u,r=(1-u*0.55)*Math.max(1.6,L*0.16);g.beginPath();g.ellipse(px,py,r*1.05,r*1.5,sd*0.5,0,TAU);g.fill();}
      g.strokeStyle=col;g.lineWidth=1.1;g.beginPath();g.moveTo(w/2,y);g.lineTo(ex,ey);g.stroke();}}
  const t=new THREE.CanvasTexture(c);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;return t;}
/* one fern: nine fronds round a crown, each rising then arching over, a strip of four quads (uv.y up the frond: the sway's weight) */
function fernGeo(){const pos=[],uv=[],nor=[],idx=[],rnd=mulberry(777),NF=9,SEG=5;
  for(let f=0;f<NF;f++){const yaw=f/NF*TAU+(rnd()-0.5)*0.5,L=0.62+rnd()*0.4,W=0.32+rnd()*0.06,a0=0.95+rnd()*0.45,dr=1.25+rnd()*0.5,cy=Math.cos(yaw),sy=Math.sin(yaw);
    let x=0,y=0.02,v0=pos.length/3;for(let s=0;s<=SEG;s++){const t=s/SEG,a=a0-dr*t,hw=W/2*(1-0.25*t);
      for(const sd of [-1,1]){pos.push(x*sy+sd*hw*cy,y,x*cy-sd*hw*sy);uv.push(sd<0?0:1,t);nor.push(0,1,0);}
      x+=Math.cos(a)*L/SEG;y+=Math.sin(a)*L/SEG;}
    for(let s=0;s<SEG;s++){const a=v0+s*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);return g;}
function initFernMesh(){const m=new THREE.MeshLambertMaterial({map:frondTex(),alphaTest:0.42,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uTime,uWind,uFernD:FERN.uD});
    sh.vertexShader='uniform float uTime,uFernD;uniform vec4 uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {float k=uv.y*uv.y;vec3 ip=vec3(instanceMatrix[3]);mat3 im=mat3(instanceMatrix);
    float ph=uTime*(1.4+0.8*uWind.z)+ip.x*0.29+ip.z*0.23+position.x*2.3+position.z*1.9,gs=(0.3+uWind.z)*(0.6+0.4*sin(uTime*0.55+ip.x*0.045+ip.z*0.035));/* (a gust rolls through the bank) */
    vec3 wl=transpose(im)*vec3(uWind.x,0.0,uWind.y)/max(dot(im[0],im[0]),1e-4);
    transformed+=wl*k*(0.04+0.1*gs)*(0.65+0.35*sin(ph));transformed.y-=k*0.03*gs*(0.5+0.5*sin(ph*1.3));transformed.xz+=vec2(sin(ph*1.7),cos(ph*1.3))*k*0.014;
    transformed*=1.0-smoothstep(uFernD*0.8,uFernD,distance(ip.xz,cameraPosition.xz));}`);};/* (they shrink away at the draw distance, never pop) */
  m.customProgramCacheKey=()=>'fern1';
  const me=new THREE.InstancedMesh(fernGeo(),m,FVIS);me.count=0;me.name='ferns';me.frustumCulled=false;me.userData.noTiny=true;me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  me.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(FVIS*3).fill(1),3);me.instanceColor.setUsage(THREE.DynamicDrawUsage);scene.add(me);FERN.mesh=me;}
/* Poisson disk sampling (Bridson): every candidate square metre of bank, in a seeded shuffled order, seeds a growth unless a fern already
   covers it; each growth throws k darts in the ring [r, 2r] round a live fern and keeps those no closer than r to any (r the larger of the
   two ferns'); r grows from 1.3 m at the water to 3.3 m ten metres off, and a slow noise opens glades and packs clumps */
function* fernGen(){const t0=performance.now(),rnd=mulberry(20261221),M=C.M,QFL=C.qfl?C.qfl():null,DECK=C.deck?C.deck():null;
  const okCell=(x,z)=>{const m=C.maskAt(x,z);if(m!==M.PARK&&m!==M.FREE)return false;const s=C.surfaceAt(x,z);if(s!=='grass'&&!(s==='soil'&&C.mulchAt&&C.mulchAt(x,z)))return false;/* (grass, or a bed's mulch: never a gravel path) */const k=C.mi(x,z);if(k<0)return false;if(QFL&&QFL[k]===QFL[k])return false;if(DECK&&DECK[k]===DECK[k])return false;return true;};
  const rad=(x,z,dw)=>(1.3+2.0*sm(1.5,10,dw))*(0.85+0.7*vnoise(x/11,z/11,3));
  const valid=(x,z)=>{const dw=dWAt(x,z);if(dw>11||(S.fernOff&&S.fernOff(x,z)))return -1;if(vnoise(x/17,z/17,5)<0.27)return -1;/* (a glade) */
    if(!okCell(x,z)||!okCell(x+0.6,z)||!okCell(x-0.6,z)||!okCell(x,z+0.6)||!okCell(x,z-0.6))return -1;const y=C.heightAt(x,z);if(solidAt(x,z,y+0.25,0.32))return -1;return dw;};
  const X=[],Z=[],Rr=[],Y=[],B=new Map(),BS=2,key=(i,j)=>i*65536+j;let RMAX=0;
  const covered=(x,z,r)=>{const n=Math.ceil(Math.max(r,RMAX)/BS),i0=Math.floor(x/BS),j0=Math.floor(z/BS);for(let j=j0-n;j<=j0+n;j++)for(let i=i0-n;i<=i0+n;i++){const L=B.get(key(i,j));if(!L)continue;for(const q of L){const d=Math.max(r,Rr[q]);if((X[q]-x)*(X[q]-x)+(Z[q]-z)*(Z[q]-z)<d*d)return true;}}return false;};
  const add=(x,z,r)=>{const q=X.length;X.push(x);Z.push(z);Rr.push(r);Y.push(C.heightAt(x,z));RMAX=Math.max(RMAX,r);const k=key(Math.floor(x/BS),Math.floor(z/BS));let L=B.get(k);if(!L)B.set(k,L=[]);L.push(q);return q;};
  /* the candidates: land texels of the flow grid within 12 m of the water, each square metre in them */
  const cand=[];for(let j=0;j<FL.FH;j++)for(let i=0;i<FL.FW;i++){const o=j*FL.FW+i;const d=FL.dW[o];if(!d||d>12)continue;for(let b=0;b<4;b++)for(let a=0;a<4;a++)cand.push(FL.X0+i*4+a+0.5,FL.Z0+j*4+b+0.5);}
  for(let i=cand.length/2-1;i>0;i--){const k=Math.floor(rnd()*(i+1));let t=cand[i*2];cand[i*2]=cand[k*2];cand[k*2]=t;t=cand[i*2+1];cand[i*2+1]=cand[k*2+1];cand[k*2+1]=t;}
  yield;let tY=performance.now();
  for(let c=0;c<cand.length&&X.length<FMAX;c+=2){const x=cand[c]+(rnd()-0.5)*0.9,z=cand[c+1]+(rnd()-0.5)*0.9;
    if(performance.now()-tY>3){yield;tY=performance.now();}
    const dw=valid(x,z);if(dw<0)continue;const r=rad(x,z,dw);if(covered(x,z,r))continue;const act=[add(x,z,r)];
    while(act.length&&X.length<FMAX){const ai=Math.floor(rnd()*act.length),p=act[ai];let hit=false;
      for(let k=0;k<14;k++){const a=rnd()*TAU,d=Rr[p]*(1+rnd()),sx=X[p]+Math.cos(a)*d,sz=Z[p]+Math.sin(a)*d,dv=valid(sx,sz);if(dv<0)continue;const sr=rad(sx,sz,dv);if(covered(sx,sz,sr))continue;act.push(add(sx,sz,sr));hit=true;break;}
      if(!hit){act[ai]=act[act.length-1];act.pop();}
      if(performance.now()-tY>3){yield;tY=performance.now();}}}
  const N=X.length;Object.assign(FERN,{n:N,x:new Float32Array(X),z:new Float32Array(Z),y:new Float32Array(Y),yaw:new Float32Array(N),s:new Float32Array(N),sy:new Float32Array(N),tx:new Float32Array(N),tz:new Float32Array(N),tint:new Float32Array(N*3)});
  for(let q=0;q<N;q++){const dw=dWAt(X[q],Z[q]);FERN.yaw[q]=rnd()*TAU;FERN.s[q]=(0.6+0.75*rnd())*(1.15-0.35*sm(1,10,dw));FERN.sy[q]=0.75+rnd()*0.5;FERN.tx[q]=(rnd()-0.5)*0.42;FERN.tz[q]=(rnd()-0.5)*0.42;
    const v=0.78+rnd()*0.4,yl=rnd()*0.18;FERN.tint[q*3]=v*(1+yl*0.9);FERN.tint[q*3+1]=v;FERN.tint[q*3+2]=v*(0.85-yl*0.4);
    const k=Math.floor(X[q]/FBIN)*65536+Math.floor(Z[q]/FBIN);let L=FERN.bins.get(k);if(!L)FERN.bins.set(k,L=[]);L.push(q);}
  FERN.buildMs=Math.round(performance.now()-t0);console.info('[banks] ferns',N,'by Poisson disk sampling,',FERN.buildMs,'ms (in slices)');}
const _m4=new THREE.Matrix4(),_q4=new THREE.Quaternion(),_e=new THREE.Euler(0,0,0,'YXZ'),_ps=new THREE.Vector3(),_sc=new THREE.Vector3(),_col=new THREE.Color();
function updateFerns(t){if(FERN.todo&&FL.ok){FERN.todo=false;FERN.gen=fernGen();}
  if(FERN.gen){const r=FERN.gen.next();if(r.done){FERN.gen=null;initFernMesh();FERN.cx=1e9;}return;}
  const me=FERN.mesh;if(!me)return;const k=VIBE.key||'',winter=k==='snow'||k==='snownight';
  if(S.noFerns||VIBE.curve||S.indoor||winter){me.visible=false;return;}me.visible=true;
  const c=camera.position,D=Math.max(30,70*(Q.trees||1));FERN.uD.value=D;
  if(Math.hypot(c.x-FERN.cx,c.z-FERN.cz)<6&&t<FERN.t&&FERN.key===k)return;
  const t0=performance.now();FERN.cx=c.x;FERN.cz=c.z;FERN.t=t+1500;FERN.key=k;const autumn=k==='autumn';
  const n0=Math.ceil((D+8)/FBIN),bi=Math.floor(c.x/FBIN),bj=Math.floor(c.z/FBIN),A=me.instanceMatrix.array,CA=me.instanceColor.array;let n=0;
  for(let j=bj-n0;j<=bj+n0&&n<FVIS;j++)for(let i=bi-n0;i<=bi+n0&&n<FVIS;i++){const L=FERN.bins.get(i*65536+j);if(!L)continue;
    for(const q of L){if(n>=FVIS)break;const dx=FERN.x[q]-c.x,dz=FERN.z[q]-c.z;if(dx*dx+dz*dz>(D+8)*(D+8))continue;/* (a margin: the list is redrawn only every 6 m) */
      _e.set(FERN.tx[q],FERN.yaw[q],FERN.tz[q]);_q4.setFromEuler(_e);const s=FERN.s[q];_m4.compose(_ps.set(FERN.x[q],FERN.y[q]-0.03,FERN.z[q]),_q4,_sc.set(s,s*FERN.sy[q],s));_m4.toArray(A,n*16);
      let r=FERN.tint[q*3],g=FERN.tint[q*3+1],b=FERN.tint[q*3+2];if(autumn){r*=1.55;g*=0.95;b*=0.55;}CA[n*3]=r;CA[n*3+1]=g;CA[n*3+2]=b;n++;}}
  me.count=n;me.instanceMatrix.needsUpdate=true;me.instanceColor.needsUpdate=true;FERN.ms=performance.now()-t0;}
export const fernState=()=>({n:FERN.n,drawn:FERN.mesh?FERN.mesh.count:0,building:!!FERN.gen,buildMs:FERN.buildMs,ms:+FERN.ms.toFixed(3)});

// ================================================================ the shore field (2026-12-23, Step 2 realism, the owner: "Water and air: reflections, waterline foam, light haze over the river")
/* metres from the water's edge, signed (less than zero on land), on a half-metre grid 192 m square round the point 40 m ahead of the
   camera, for the real water's foam line and the quays' shade on it (waterrefl.js). Built from the 1 m water grid, its cells smoothed
   bilinearly (a diagonal quay comes out in half-metre steps, not metre ones), with the waterline of every hull standing in the water
   stamped in (Bota Bota, the tug, the moored boats of the marinas: where each triangle crosses its water level), then a two-pass chamfer
   each way. Rebuilt in slices of a couple of ms (never one long frame) once the point ahead has moved 28 m. Only while the real water is
   on and off the low tier: RG8 (g the nearest water's level, for the quays' wet band), 295 KB on the card, one more texture in the water's material */
const SH={hcpu:0,hn:0,hmx:0,mx:0,N:384,T:0.5,x0:0,z0:0,cx:1e9,cz:1e9,gen:null,tex:null,n:0,ms:0,hulls:null,hullT:0,occ:null,da:null,db:null,lv:null};
export const shoreState=()=>({on:WU.uShoreOn.value,x0:SH.x0,z0:SH.z0,builds:SH.n,ms:+SH.ms.toFixed(2),cpu:+(SH.cpu||0).toFixed(2),maxSlice:+(SH.mx||0).toFixed(2),slices:SH.slices,scanCpu:+(SH.hcpu||0).toFixed(2),scanMaxSlice:+(SH.hmx||0).toFixed(2),scanSlices:SH.hn||0,hulls:SH.hulls?SH.hulls.filter(h=>!h.quay).length:0,quayTiles:SH.quay?SH.quay.length:0,movers:SH.movers||0,left:SH.left||0,laid:SH.laid?SH.laid.length:0,segs:SH.hulls?SH.hulls.reduce((a,h)=>a+h.seg.length/4,0):0,building:!!SH.gen});
/* the hulls: every mesh (or instance) of the town's own that stands in the water and crosses its level, and the segments where its
   triangles cross that level, in the world's metres. Walked again now and then (the Kenney boats swap in after the load) */
const _hv=new THREE.Vector3(),_hm=new THREE.Matrix4(),_hi=new THREE.Matrix4();
/* (2026-12-24, Step 2 nature, the owner: "perfect the nature vibe") in slices: a hull of up to 90 000 vertices was cut in one go, a hitch
   every five minutes. Now it stops every 512 vertices or triangles to look at the time, and goes on at the next frame once a millisecond is
   spent (B.t: when this slice began). mw is the caller's own copy: the boat may move between two slices, its cut stays the one it had */
function* hullSegs(g,mw,wy,B){const P=g.attributes.position,I=g.index,n=I?I.count:P.count,out=[];if(!P||n<3)return out;const nv=P.count,X=new Float32Array(nv*3);
  const late=()=>performance.now()-B.t>1;
  for(let i=0;i<nv;i++){if((i&511)===511&&late()){hTick(B.t);yield;B.t=performance.now();}_hv.set(P.getX(i),P.getY(i),P.getZ(i)).applyMatrix4(mw);X[i*3]=_hv.x;X[i*3+1]=_hv.y-wy;X[i*3+2]=_hv.z;}
  const cut=(a,b)=>{const t=X[a*3+1]/(X[a*3+1]-X[b*3+1]);out.push(X[a*3]+(X[b*3]-X[a*3])*t,X[a*3+2]+(X[b*3+2]-X[a*3+2])*t);};
  for(let t=0;t+2<n;t+=3){if((t&2047)<3&&t&&late()){hTick(B.t);yield;B.t=performance.now();}const a=I?I.getX(t):t,b=I?I.getX(t+1):t+1,c=I?I.getX(t+2):t+2;const ya=X[a*3+1],yb=X[b*3+1],yc=X[c*3+1];
    if((ya>0&&yb>0&&yc>0)||(ya<=0&&yb<=0&&yc<=0))continue;const L0=out.length;if((ya>0)!==(yb>0))cut(a,b);if((yb>0)!==(yc>0))cut(b,c);if((yc>0)!==(ya>0))cut(c,a);if(out.length-L0!==4)out.length=L0;}
  return out;}
/* where a hull is now against where it was cut: moved by more than 40 cm along the water (the bobbing doesn't count), or turned by 3 degrees */
const _ha=new THREE.Matrix4(),_hb=new THREE.Matrix4();
function hullNow(h){const o=h.o;if(!o.parent)return null;o.updateWorldMatrix(true,false);if(h.k<0)return o.matrixWorld;if(h.k>=o.count)return null;o.getMatrixAt(h.k,_hb);return _ha.multiplyMatrices(o.matrixWorld,_hb);}
function hullMoved(h){const m=hullNow(h);if(!m)return true;const a=m.elements,b=h.m;return Math.hypot(a[12]-b[0],a[14]-b[1])>0.4||Math.abs(a[8]-b[2])+Math.abs(a[10]-b[3])>0.05*Math.max(1e-6,Math.hypot(b[2],b[3]));}
/* (a boat under way: sailing.js marks its own; any other, the ferry, the amphibious bus, is caught by having moved) */
const underWay=o=>{for(let p=o;p;p=p.parent)if(p.userData&&p.userData.underWay)return true;return false;};
function* findHulls(H){const W=C.WATER,sp=new THREE.Sphere(),cand=[],BT={t:performance.now()},t00=BT.t,H0=H.length;let tY=BT.t;
  scene.traverse(o=>{if(!(o.isMesh||o.isInstancedMesh)||!o.visible||o.userData.pool||o.isSkinnedMesh)return;const g=o.geometry,m=Array.isArray(o.material)?o.material[0]:o.material;if(!g||!g.attributes||!g.attributes.position||!g.attributes.position.count||!m)return;
    if(m.transparent||m.isShaderMaterial||(m.customProgramCacheKey&&/^wfx/.test(m.customProgramCacheKey()))||g.attributes.position.count>90000)return;
    cand.push(o);});
  for(const o of cand){if(underWay(o))continue;const g=o.geometry;if(performance.now()-tY>1){hTick(tY);yield;tY=performance.now();}if(!g.boundingSphere)g.computeBoundingSphere();o.updateWorldMatrix(true,false);
    const insts=o.isInstancedMesh?o.count:1;for(let k=0;k<insts;k++){let mw=o.matrixWorld;if(o.isInstancedMesh){o.getMatrixAt(k,_hi);mw=_hm.multiplyMatrices(o.matrixWorld,_hi);}
      sp.copy(g.boundingSphere).applyMatrix4(mw);if(sp.radius>70||sp.radius<0.8||C.maskAt(sp.center.x,sp.center.z)!==W)continue;const wy=C.waterYAt(sp.center.x,sp.center.z);if(sp.center.y-sp.radius>wy||sp.center.y+sp.radius<wy)continue;
      const mc=new THREE.Matrix4().copy(mw),me=mc.elements,hx=sp.center.x,hz=sp.center.z,hr=sp.radius;BT.t=tY;const seg=yield* hullSegs(g,mc,wy,BT);tY=BT.t;/* (its place kept first: sp and mw are shared, and frames may pass in there) */
      if(seg.length<8)continue;H.push({x:hx,z:hz,r:hr,seg:new Float32Array(seg),o,k:o.isInstancedMesh?k:-1,m:[me[12],me[14],me[8],me[10]]});
      if(!o.isInstancedMesh){let r=o;while(r.parent&&r.parent!==scene)r=r.parent;let nm=0;r.traverse(q=>{if(q.isMesh)nm++;});if(nm<=6)r.userData.reflHull=true;}}}/* (a lone hull is lent to the real water's mirror) */
  /* (2026-12-24, Step 2 nature: a boat that moves must not leave a ring of foam behind. At least 0.8 s after the first was cut, each hull is
     looked at again: whoever has moved is under way and is left out. shoreWatch goes on looking at the ones that were laid) */
  while(performance.now()-t00<800){hTick(tY);yield;tY=performance.now();}
  let w=H0;for(let i=H0;i<H.length;i++)if(!hullMoved(H[i]))H[w++]=H[i];SH.movers=H.length-w;H.length=w;
  hTick(tY);}
/* the hulls laid in the field, one looked at each frame: one that has set off is struck from the list and the field is laid again without it */
function shoreWatch(){const L=SH.laid;if(!L||!L.length||SH.gen)return;SH.wi=((SH.wi||0)+1)%L.length;const h=L[SH.wi];if(!hullMoved(h))return;
  if(SH.hulls)SH.hulls=SH.hulls.filter(q=>q!==h&&q.o!==h.o);SH.laid=null;SH.left=(SH.left||0)+1;SH.cx=1e9;}
/* the quays' faces (world.js, the meshes it lends the mirror: reflKeep) stand 60 cm out over the water, so the mask's edge is not where
   the water meets the stone: the faces' own line, cut at the water's level, is. Gathered once (they never move) into 32 m tiles that
   are stamped like hulls. The faces are upright, so a level read a little off (a basin's face read at the river's) cuts the same line */
/* (the scans' own time and their longest slice, for shoreState) */
const hTick=t=>{const d=performance.now()-t;SH.hcpu+=d;SH.hn++;if(d>SH.hmx)SH.hmx=d;};
function* quayFaces(H){let tY=performance.now();const TL=new Map(),v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  for(const o of scene.children){if(!o.isMesh||!o.userData.reflKeep||!o.geometry||!o.geometry.attributes.position)continue;const P=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:P.count;o.updateWorldMatrix(true,false);
    for(let t=0;t+2<n;t+=3){if((t&1023)===0&&performance.now()-tY>1){hTick(tY);yield;tY=performance.now();}
      for(let q=0;q<3;q++){const k=I?I.getX(t+q):t+q;v[q].set(P.getX(k),P.getY(k),P.getZ(k)).applyMatrix4(o.matrixWorld);}
      const ymin=Math.min(v[0].y,v[1].y,v[2].y),ymax=Math.max(v[0].y,v[1].y,v[2].y);if(ymax<-12||ymin>4||ymax-ymin<0.01)continue;
      const cx=(v[0].x+v[1].x+v[2].x)/3,cz=(v[0].z+v[1].z+v[2].z)/3,wy=C.waterYAt(cx,cz);if(ymin>wy||ymax<=wy)continue;
      const pts=[];for(const [a,b] of [[0,1],[1,2],[2,0]]){const ya=v[a].y-wy,yb=v[b].y-wy;if((ya>0)!==(yb>0)){const f=ya/(ya-yb);pts.push(v[a].x+(v[b].x-v[a].x)*f,v[a].z+(v[b].z-v[a].z)*f);}}
      if(pts.length!==4)continue;const gx=Math.floor(cx/32),gz=Math.floor(cz/32),key=gx+','+gz;let a=TL.get(key);if(!a)TL.set(key,a={x:(gx+0.5)*32,z:(gz+0.5)*32,r:24,seg:[]});a.seg.push(...pts);}}
  for(const a of TL.values())H.push({x:a.x,z:a.z,r:a.r,seg:new Float32Array(a.seg),quay:1});hTick(tY);}
function* shoreGen(cx,cz){const t0=performance.now(),N=SH.N,T=SH.T,x0=Math.round(cx-N*T/2),z0=Math.round(cz-N*T/2),{MASK,GW,GH,X0,Z0,M}=C;let tY=t0,sl=0,cpu=0;
  const brk=()=>performance.now()-tY>1,yl=()=>{const d=performance.now()-tY;cpu+=d;sl++;if(d>mx)mx=d;};let mx=0;
  const occ=SH.occ||(SH.occ=new Uint8Array(N*N)),A=SH.da||(SH.da=new Float32Array(N*N)),B=SH.db||(SH.db=new Float32Array(N*N)),LV=SH.lv||(SH.lv=new Uint8Array(N*N));
  const land=(i,j)=>{if(i<0||j<0||i>=GW||j>=GH)return 0;const m=MASK[j*GW+i];return m===M.WATER||m===M.BRIDGE?0:1;};let wet=0;
  /* the water's level by the texel (the river's, the canal's, a basin's), 1/16 m from -12 to +4: what the quays' wet band stands on */
  const WY0=C.waterYAt(-1e7,-1e7),CW=C.CANALW,LVS=C.LEVELS,enc=y=>Math.max(0,Math.min(255,Math.round((y+12)*16)));
  const lvAt=(i,j)=>{for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=GW||jj>=GH){continue;}const k=jj*GW+ii;if(!land(ii,jj))return enc(CW[k]?LVS[CW[k]]:WY0);}return enc(WY0);};
  for(let j=0;j<N;j++){const z=z0+(j+0.5)*T-Z0-0.5,cj=Math.floor(z),fz=z-cj;
    for(let i=0;i<N;i++){const x=x0+(i+0.5)*T-X0-0.5,ci=Math.floor(x),fx=x-ci;
      const v=(land(ci,cj)*(1-fx)+land(ci+1,cj)*fx)*(1-fz)+(land(ci,cj+1)*(1-fx)+land(ci+1,cj+1)*fx)*fz;const o=j*N+i;occ[o]=v>=0.5?1:0;if(!occ[o]){wet++;LV[o]=lvAt(ci,cj);}}
    if(brk()){yl();yield;tY=performance.now();}}
  if(!wet){SH.ms=performance.now()-t0;WU.uShoreOn.value=0;SH.cx=cx;SH.cz=cz;return;}/* (no water in the square) */
  const now=performance.now();if(!SH.hulls||now>SH.hullT){yl();SH.hcpu=0;SH.hn=0;SH.hmx=0;SH.hullT=now+(SH.hulls?300000:30000);if(!SH.quay){const Q2=[];yield* quayFaces(Q2);SH.quay=Q2;}const H=SH.quay.slice();yield* findHulls(H);SH.hulls=H;tY=performance.now();}/* (in slices too) */
  const laid=[];for(const h of SH.hulls){if(h.x+h.r<x0||h.z+h.r<z0||h.x-h.r>x0+N*T||h.z-h.r>z0+N*T)continue;if(h.o){if(hullMoved(h))continue;laid.push(h);}const S2=h.seg;
    for(let q=0;q<S2.length;q+=4){const ax=S2[q],az=S2[q+1],bx=S2[q+2],bz=S2[q+3],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/(T*0.5)));
      for(let s=0;s<=n;s++){const i=Math.floor((ax+(bx-ax)*s/n-x0)/T),j=Math.floor((az+(bz-az)*s/n-z0)/T);if(i>=0&&j>=0&&i<N&&j<N)occ[j*N+i]=1;}}}
  /* the chamfer (1 and √2 a texel), forward then back: A the distance to land from the water, B to the water from the land */
  for(let o=0;o<N*N;o++){A[o]=occ[o]?0:1e4;B[o]=occ[o]?1e4:0;}
  const R2=1.41421;
  /* (B carries the nearest water's level onto the land: LV) */
  const rel=(D,o,q,w)=>{const v=D[q]+w;if(v<D[o]){D[o]=v;if(D===B)LV[o]=LV[q];}};
  for(const D of [A,B]){for(let j=0;j<N;j++){for(let i=0;i<N;i++){const o=j*N+i;if(!D[o])continue;if(i>0)rel(D,o,o-1,1);if(j>0){rel(D,o,o-N,1);if(i>0)rel(D,o,o-N-1,R2);if(i<N-1)rel(D,o,o-N+1,R2);}}if((j&15)===15&&brk()){yl();yield;tY=performance.now();}}
    for(let j=N-1;j>=0;j--){for(let i=N-1;i>=0;i--){const o=j*N+i;if(!D[o])continue;if(i<N-1)rel(D,o,o+1,1);if(j<N-1){rel(D,o,o+N,1);if(i<N-1)rel(D,o,o+N+1,R2);if(i>0)rel(D,o,o+N-1,R2);}}if((j&15)===0&&brk()){yl();yield;tY=performance.now();}}}
  if(!SH.tex){const t=new THREE.DataTexture(new Uint8Array(N*N*2),N,N,THREE.RGFormat,THREE.UnsignedByteType);t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;SH.tex=t;}
  const px=SH.tex.image.data;for(let o=0;o<N*N;o++){const d=occ[o]?-(B[o]-0.5)*T:(A[o]-0.5)*T;px[o*2]=Math.max(0,Math.min(255,Math.round((d+2)/12*255)));px[o*2+1]=LV[o];}/* (r: -2..10 m; g: the level) */
  SH.tex.needsUpdate=true;WU.tShore.value=SH.tex;WU.uShoreR.value.set(x0,z0,N*T,N*T);WU.uShoreOn.value=1;SH.laid=laid;SH.x0=x0;SH.z0=z0;SH.cx=cx;SH.cz=cz;yl();SH.n++;SH.ms=performance.now()-t0;SH.slices=sl;SH.cpu=cpu;SH.mx=mx;}
const _sf=new THREE.Vector3();
function updateShore(){if(!FL.ok)return;if(!WU.uWR.value||Q.low||VIBE.curve||S.indoor){if(SH.gen)SH.gen=null;return;}
  if(SH.gen){const r=SH.gen.next();if(r.done)SH.gen=null;return;}shoreWatch();
  const c=camera.position;if(c.y>160){WU.uShoreOn.value=0;SH.cx=1e9;return;}/* (from high up no line shows: built again on the way down) */camera.getWorldDirection(_sf);const fl=Math.hypot(_sf.x,_sf.z)||1,cx=c.x+_sf.x/fl*40,cz=c.z+_sf.z/fl*40;
  if(Math.hypot(cx-SH.cx,cz-SH.cz)<28)return;SH.gen=shoreGen(cx,cz);const r=SH.gen.next();if(r.done)SH.gen=null;}

function tickBanks(dt,now){if(!C.maskAt)return;updateDrift(dt,now);updateFerns(now);try{updateShore();}catch(e){console.warn('[banks] shore',e);SH.gen=null;WU.uShoreOn.value=0;}}
try{window.__mikoBanks={flowState,driftState,fernState,flowAt,shoreState,laid:()=>SH.laid};}catch(e){}
