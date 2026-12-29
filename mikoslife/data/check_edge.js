// ============================================================================
//  check_edge: where the world ends, is there something to see that stops her? (2026-12-28)
//  In the game's console: const E=await import('/data/check_edge.js'); await E.flood(); E.edges()   (about 40 s)
//  flood: every metre she can walk to from the town. edges: stretches of the play edge she can reach with no wall, fence, water or drop there, longest first.
//  E.way([x,z],[x,z],[x0,x1,z0,z1]): the way she takes from one spot to another inside a box (how did she get out there?)
// ============================================================================
import * as W from '/js/world.js';import * as CR from '/js/core.js';
let g=null,V=null;const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0);});
const step=(x,z,a,b,y)=>{for(let d=0.25;d<=1;d+=0.25)if(!CR.world.walkable(x+a*d,z+b*d,x+a*(d-0.25),z+b*(d-0.25),y)||CR.solidAt(x+a*d,z+b*d,y+0.4,0.12))return false;return !CR.world.bodyBlocked(x,y,z,a,b,0.13);};
const D4=[[1,0],[-1,0],[0,1],[0,-1]];
export async function flood(st=[[256,20],[400,-275],[420,700]]){g=W.AUDIT.grid();const GW=g.GW,Q=new Int32Array(GW*g.GH);V=new Uint8Array(GW*g.GH);let h=0,t=0,sw=performance.now();for(const [x,z] of st){const k=W.mi(x,z);V[k]=1;Q[t++]=k;}
  while(h<t){const k=Q[h++],x=g.X0+k%GW+0.5,z=g.Z0+((k/GW)|0)+0.5,y=W.heightAt(x,z);for(const [a,b] of D4){const n=k+a+b*GW;if(n<0||n>=V.length||V[n]||!step(x,z,a,b,y))continue;V[n]=1;Q[t++]=n;}if(performance.now()-sw>200){await tick();sw=performance.now();}}return t;}
export const reached=(x,z,r=1)=>{for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(V[W.mi(x+a,z+b)])return true;return false;};
export function edges(min=3){const land=(x,z)=>{const m=W.maskAt(x,z);return m!==3&&m!==5&&m!==6;},E=[];
  const solid=(x,z,nx,nz)=>{for(let d=-3;d<=3;d+=0.25){const X=x+nx*d,Z=z+nz*d,y=W.heightAt(X,Z);if(CR.solidAt(X,Z,y+0.45,0.02))return true;if(Number.isInteger(d)&&CR.world.bodyBlocked(X,y,Z,nx,nz,0.13))return true;}return false;};
  for(let j=2;j*4<g.GH-8;j++)for(let i=2;i*4<g.GW-8;i++){const cx=g.X0+i*4+2,cz=g.Z0+j*4+2;if(!W.inPlay(cx,cz))continue;for(const [a,b] of D4){if(W.inPlay(cx+a*4,cz+b*4))continue;let n=0;for(const t of [-1.5,-0.5,0.5,1.5]){const x=cx+a*2+b*t,z=cz+b*2+a*t;if(CR.world.walkable(x-a*0.5,z-b*0.5)&&land(x+a*0.7,z+b*0.7)&&reached(x-a*1.2,z-b*1.2)&&Math.abs(W.heightAt(x-a*0.7,z-b*0.7)-W.heightAt(x+a*0.7,z+b*0.7))<0.8&&!solid(x,z,a,b))n++;}if(n)E.push([cx+a*2,cz+b*2,n]);}}
  const C=[];for(const e of E){let c=C.find(c=>c.p.some(q=>Math.hypot(q[0]-e[0],q[1]-e[1])<9));if(!c)C.push(c={p:[],m:0});c.p.push(e);c.m+=e[2];}
  return C.filter(c=>c.m>=min).sort((a,b)=>b.m-a.m).map(c=>{const X=c.p.map(q=>q[0]),Z=c.p.map(q=>q[1]);return c.m+' m  x '+Math.min(...X).toFixed(0)+' to '+Math.max(...X).toFixed(0)+'  z '+Math.min(...Z).toFixed(0)+' to '+Math.max(...Z).toFixed(0);});}
export function way(A,B,[x0,x1,z0,z1]){g=W.AUDIT.grid();const GW=g.GW,P=new Map(),s=W.mi(...A),e=W.mi(...B),Q=[s];P.set(s,-1);for(let h=0;h<Q.length&&!P.has(e);h++){const k=Q[h],x=g.X0+k%GW+0.5,z=g.Z0+((k/GW)|0)+0.5,y=W.heightAt(x,z);for(const [a,b] of D4){const n=k+a+b*GW;if(x+a<x0||x+a>x1||z+b<z0||z+b>z1||P.has(n)||!step(x,z,a,b,y))continue;P.set(n,k);Q.push(n);}}if(!P.has(e))return null;const o=[];for(let k=e;k!==-1;k=P.get(k))o.push([Math.round(g.X0+k%GW),Math.round(g.Z0+((k/GW)|0))]);return o.reverse();}
