// ============================================================================
//  check_top: every path off the streets, the promenade and the footbridges seen straight from above, everything higher than 4 m cut away (2026-12-28).
//  In the game's console: const T=await import('/data/check_top.js'); await T.plan(); await T.sheets(99600)   -> data/raw/introframes/99600.jpg on (24 views a sheet, 40 x 25 m each, the middle's x,z on each)
//  T.one(x,z,frame) one place, large. It only looks: nothing is changed.
// ============================================================================
import * as W from '/js/world.js';import * as CC from '/js/core.js';
const WX=40,WZ=25,wait=n=>new Promise(r=>{const c=new MessageChannel(),t0=performance.now();c.port1.onmessage=()=>performance.now()-t0>n?r():c.port2.postMessage(0);c.port2.postMessage(0);});
export let tiles=[];
export function plan(){const G=W.AUDIT.grid(),P=window.__paths,T=new Map(),add=(x,z)=>{const a=Math.floor(x/WX),b=Math.floor(z/WZ),k=a+','+b;T.set(k,(T.get(k)||0)+1);};
  for(const k of P.cells.keys())add(G.X0+k%G.GW+0.5,G.Z0+((k/G.GW)|0)+0.5);for(const r of (window.__pier||{}).runs||[])for(const q of r)for(let o=1;o<q.w+3;o+=2)add(q.x-q.nx*o,q.z-q.nz*o);for(const r of P.roads)if(r.b&&r.L)for(let s=0;s<r.L;s+=2){const p=W.roadAt(r,s);add(p.x,p.z);}
  tiles=[...T].filter(t=>t[1]>14).map(([k])=>{const [a,b]=k.split(',').map(Number);return [(a+0.5)*WX,(b+0.5)*WZ];}).sort((p,q)=>Math.round(p[1]/100)-Math.round(q[1]/100)||p[0]-q[0]||p[1]-q[1]);return tiles.length;}
async function look(x,z,wx=WX,wz=WZ){const c=CC.camera,E=await import('/js/events.js'),MD=await import('/js/models.js');try{window.__miko.teleport(x,z);}catch(e){}await wait(120);let y=-1e9;for(let a=-0.4;a<=0.4;a+=0.2)for(let b=-0.4;b<=0.4;b+=0.2){const h=W.heightAt(x+a*wx,z+b*wz);if(h>-8&&h>y)y=h;}if(y<-8)y=W.waterYAt(x,z);
  const H=60,near=c.near,fov=c.fov,asp=c.aspect;const set=()=>{c.position.set(x,y+H,z);c.up.set(0,0,-1);c.lookAt(x,y,z);c.fov=2*Math.atan(wz/2/H)*180/Math.PI;c.aspect=wx/wz;c.near=H-4;c.updateProjectionMatrix();c.updateMatrixWorld(true);};
  set();CC.S.camOverride=set;for(let i=0;i<2;i++){set();try{E.updateEvents(0.05,CC.uTime.value);}catch(e){}}try{CC.updateLightPool(x,z);}catch(e){}CC.updateCull();MD.updateModels();CC.renderFrame();
  return ()=>{CC.S.camOverride=null;c.up.set(0,1,0);c.near=near;c.fov=fov;c.aspect=asp;c.updateProjectionMatrix();};}
const send=async(k,n)=>{const b=await new Promise(r=>k.toBlob(r,'image/jpeg',0.86));await fetch('/__intro_frame?i='+n,{method:'POST',body:b});};
export let done=0;
export async function sheets(from=99600,a=0,b=1e9,cols=6,rows=4){const N=cols*rows,w=400,h=250;let n=0;for(let i=a*N;i<Math.min(tiles.length,b*N);i+=N){const k=document.createElement('canvas');k.width=w*cols;k.height=h*rows;const g=k.getContext('2d');for(let j=0;j<N&&i+j<tiles.length;j++){const [x,z]=tiles[i+j],back=await look(x,z),e=CC.renderer.domElement,X=(j%cols)*w,Y=((j/cols)|0)*h;g.drawImage(e,0,0,e.width,e.height,X,Y,w-2,h-2);back();g.fillStyle='#000';g.fillRect(X,Y,74,14);g.fillStyle='#fff';g.font='12px sans-serif';g.fillText(x+', '+z,X+3,Y+11);}await send(k,from+i/N);n++;done=i/N+1;}return n;}
export async function one(x,z,n,wx=24,wz=15){const back=await look(x,z,wx,wz),e=CC.renderer.domElement,k=document.createElement('canvas');k.width=960;k.height=600;k.getContext('2d').drawImage(e,0,0,e.width,e.height,0,0,960,600);back();await send(k,n);}
