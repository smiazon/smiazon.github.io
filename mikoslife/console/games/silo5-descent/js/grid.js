// SILO 5: the plan of the floor you are on, and every question asked of it: what blocks a body, what blocks an eye,
// how high the ceiling is, how to walk from here to there.
import { THREE, V, clamp } from './core.js';
export const N=13,CELL=2.6,TH=.22,SPAN=N*CELL;
export const EDGE={open:0,wall:1,win:2,rail:3,door:4,gate:5,hole:6,big:7};
const A2=(w,h,v)=>Array.from({length:w},()=>Array(h).fill(v));
/** g.wx[i][j] is the edge on the plane x=i*CELL beside row j, g.wz[i][j] the edge on z=j*CELL beside column i. */
export const g={wx:A2(N+1,N,0),wz:A2(N,N+1,0),inn:A2(N,N,false),ch:A2(N,N,3.2),sky:A2(N,N,false),blk:A2(N,N,false),rects:[],fences:[],solids:[],holes:[],gate:null,gateOpen:false,lintels:new Map()};
export function clearGrid(){Object.assign(g,{wx:A2(N+1,N,0),wz:A2(N,N+1,0),inn:A2(N,N,false),ch:A2(N,N,3.2),sky:A2(N,N,false),blk:A2(N,N,false),rects:[],fences:[],solids:[],holes:[],gate:null,gateOpen:false,lintels:new Map()})}
const DR=16;
export const distData=new Uint8Array((N*DR)**2),distTex=new THREE.DataTexture(distData,N*DR,N*DR,THREE.RedFormat);distTex.magFilter=distTex.minFilter=THREE.LinearFilter;
export const wallData=new Uint8Array((N+1)*(N+1)*4),wallTex=new THREE.DataTexture(wallData,N+1,N+1);
export const cc=i=>(i+.5)*CELL,ci=x=>clamp(Math.floor(x/CELL),0,N-1),cellOf=p=>[ci(p.x),ci(p.z)];
export const inside=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&g.inn[i][j];
export const edge=(x,z,a,b)=>a?g.wx[x+(a>0?1:0)][z]:g.wz[x][z+(b>0?1:0)];
export const setEdge=(x,z,a,b,t)=>{if(a)g.wx[x+(a>0?1:0)][z]=t;else g.wz[x][z+(b>0?1:0)]=t};
const pass=t=>t===0||t===4||t===6||t===5&&g.gateOpen;
export const canGo=(x,z,a,b)=>inside(x+a,z+b)&&!g.blk[x+a][z+b]&&pass(edge(x,z,a,b));
const LISTS={eye:()=>[g.rects],body:()=>[g.rects,g.fences],walk:()=>[g.rects,g.fences,g.holes,g.solids]};
/** Segment against boxes: how far along it the first hit is, 1 if none. */
export function hit(x0,z0,x1,z1,pad=0,kind='eye'){let best=1;const dx=x1-x0,dz=z1-z0;
  for(const L of LISTS[kind]())for(const r of L){let a=0,b=best;
    if(Math.abs(dx)<1e-9){if(x0<r[0]-pad||x0>r[2]+pad)continue}else{let p=(r[0]-pad-x0)/dx,q=(r[2]+pad-x0)/dx;if(p>q)[p,q]=[q,p];if(p>a)a=p;if(q<b)b=q}
    if(Math.abs(dz)<1e-9){if(z0<r[1]-pad||z0>r[3]+pad)continue}else{let p=(r[1]-pad-z0)/dz,q=(r[3]+pad-z0)/dz;if(p>q)[p,q]=[q,p];if(p>a)a=p;if(q<b)b=q}
    if(a<=b&&a<best)best=a}
  return best}
export const los=(a,b,pad=0)=>hit(a.x,a.z,b.x,b.z,pad)>=1;
export const clearWay=(a,b,pad)=>hit(a.x,a.z,b.x,b.z,pad,'walk')>=1;
function push(p,r,L){for(const w of L){const cx=clamp(p.x,w[0],w[2]),cz=clamp(p.z,w[1],w[3]),dx=p.x-cx,dz=p.z-cz,q=dx*dx+dz*dz;
  if(q<r*r){if(q>1e-9){const d=Math.sqrt(q);p.x=cx+dx/d*r;p.z=cz+dz/d*r}else{const o=[p.x-w[0],w[2]-p.x,p.z-w[1],w[3]-p.z],m=Math.min(...o);if(m===o[0])p.x=w[0]-r;else if(m===o[1])p.x=w[2]+r;else if(m===o[2])p.z=w[1]-r;else p.z=w[3]+r}}}}
/** Pushes a round body out of walls, fences and furniture. Monsters also keep off the open shafts. */
export function collide(p,r,monster=false){for(let k=0;k<2;k++){push(p,r,g.rects);push(p,r,g.fences);if(r>.1)push(p,r,g.solids);if(monster&&r>.1)push(p,r*.4,g.holes)}}
export const ceilAt=(x,z)=>{const i=Math.floor(x/CELL),j=Math.floor(z/CELL);if(!inside(i,j))return 99;let h=g.ch[i][j];
  if(g.lintels.size){const fx=x/CELL-i,fz=z/CELL-j,q=.16;if(fx<q)h=Math.min(h,g.lintels.get('x'+i+','+j)??99);if(fx>1-q)h=Math.min(h,g.lintels.get('x'+(i+1)+','+j)??99);if(fz<q)h=Math.min(h,g.lintels.get('z'+i+','+j)??99);if(fz>1-q)h=Math.min(h,g.lintels.get('z'+i+','+(j+1))??99)}
  return h};
const D4=[[1,0],[-1,0],[0,1],[0,-1]];
export function path(a,b){const prev=new Int16Array(N*N).fill(-2),q=[a[0]*N+a[1]],goal=b[0]*N+b[1];prev[q[0]]=-1;let head=0,best=q[0],bd=1e9;
  while(head<q.length){const k=q[head++],x=k/N|0,z=k%N;const d=Math.abs(x-b[0])+Math.abs(z-b[1]);if(d<bd){bd=d;best=k}if(k===goal)break;
    for(const [u,v] of D4)if(canGo(x,z,u,v)){const n=(x+u)*N+z+v;if(prev[n]===-2){prev[n]=k;q.push(n)}}}
  const o=[];let k=prev[goal]===-2?best:goal;while(k>=0){o.unshift([k/N|0,k%N]);k=prev[k]}return o}
/** Cells a body can stand in and reach from here, with how many steps away they are. */
export function reach(from){const d=new Int16Array(N*N).fill(-1),q=[from[0]*N+from[1]];d[q[0]]=0;let h=0;while(h<q.length){const k=q[h++],x=k/N|0,z=k%N;for(const [u,v] of D4)if(canGo(x,z,u,v)){const n=(x+u)*N+z+v;if(d[n]<0){d[n]=d[k]+1;q.push(n)}}}return (i,j)=>d[i*N+j]}
/* ---- the walking map: half a metre a square, with every wall, post, desk and shaft on it ---- */
const F=5,W=N*F,FS=CELL/F,nav=new Uint8Array(W*W),from_=new Int32Array(W*W),que=new Int32Array(W*W),D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const sq=k=>V((k/W|0)*FS+FS/2,0,(k%W)*FS+FS/2);
export function buildNav(r=.28){for(let u=0;u<W;u++)for(let v=0;v<W;v++){const i=u/F|0,j=v/F|0;nav[u*W+v]=g.inn[i][j]&&!g.blk[i][j]?1:0}
  for(const [L,p] of [[g.rects,r],[g.fences,r],[g.solids,r],[g.holes,.16]])for(const q of L)for(let u=Math.max(0,Math.floor((q[0]-p)/FS));u<W&&u*FS<q[2]+p;u++)for(let v=Math.max(0,Math.floor((q[1]-p)/FS));v<W&&v*FS<q[3]+p;v++){const x=(u+.5)*FS,z=(v+.5)*FS,dx=Math.max(q[0]-x,x-q[2],0),dz=Math.max(q[1]-z,z-q[3],0);if(dx*dx+dz*dz<p*p)nav[u*W+v]=0}}
/** The nearest square a body can stand on. */
function stand_(p){const u=clamp(Math.floor(p.x/FS),0,W-1),v=clamp(Math.floor(p.z/FS),0,W-1);if(nav[u*W+v])return u*W+v;let b=-1,bd=1e9;for(let a=-5;a<=5;a++)for(let c=-5;c<=5;c++){const x=u+a,z=v+c;if(x<0||z<0||x>=W||z>=W||!nav[x*W+z])continue;const d=((x+.5)*FS-p.x)**2+((z+.5)*FS-p.z)**2;if(d<bd&&hit(p.x,p.z,(x+.5)*FS,(z+.5)*FS)>=1){bd=d;b=x*W+z}}return b}
export const nearest=p=>{const k=stand_(p);return k<0?null:sq(k)};
let qn=0;function flood(k0,goal){from_.fill(-2);qn=0;if(k0<0)return;from_[k0]=-1;que[0]=k0;let h=0,n=1;while(h<n){const k=que[h++];if(k===goal)return;const u=k/W|0,v=k%W;for(const [a,b] of D8){const x=u+a,z=v+b;if(x<0||z<0||x>=W||z>=W)continue;const q=x*W+z;if(!nav[q]||from_[q]!==-2||a&&b&&!(nav[u*W+z]&&nav[x*W+v]))continue;from_[q]=k;que[n++]=q;qn=n}}}
/** Points to walk through from a to b, as near as one can get. */
export function route(a,b){const s=stand_(a);let e=stand_(b);flood(s,e);if(e<0||from_[e]===-2){let bd=1e9;for(let k=0;k<W*W;k++)if(from_[k]!==-2){const p=sq(k),d=(p.x-b.x)**2+(p.z-b.z)**2;if(d<bd){bd=d;e=k}}}const o=[];for(let k=e;k>=0;k=from_[k])o.push(sq(k));return o.reverse()}
/** How far it is on foot from one place to any other, in metres; 999 if there is no way. */
export function walkFrom(a){const s=stand_(a),d=new Float32Array(W*W).fill(999);flood(s,-1);if(s>=0)d[s]=0;for(let h=1;h<qn;h++){const k=que[h],p=from_[k];d[k]=d[p]+(((k/W|0)!==(p/W|0)&&k%W!==p%W)?1.414:1)*FS}return p=>{const k=stand_(p);return k<0?999:d[k]}}
export const walkDist=(a,b)=>walkFrom(a)(b);
/** Average distance to the walls around a point: a closet is about 1, a hall 8 or more. The sound of the room follows it. */
export function openness(p){let s=0;for(let i=0;i<12;i++){const a=i*.5236;s+=Math.min(18,18*hit(p.x,p.z,p.x+Math.sin(a)*18,p.z+Math.cos(a)*18))}return s/12+.25*Math.min(20,Math.max(0,ceilAt(p.x,p.z)-3.2))}
export function finishGrid(){ // distance to the nearest opaque wall, for grime, contact darkening and for the bounced light
  const M=N*DR;for(let z=0;z<M;z++)for(let x=0;x<M;x++){const X=(x+.5)/DR*CELL,Z=(z+.5)/DR*CELL;let m=1;for(const r of g.rects){const dx=Math.max(r[0]-X,X-r[2],0);if(dx>=m)continue;const dz=Math.max(r[1]-Z,Z-r[3],0);if(dz>=m)continue;m=Math.min(m,Math.hypot(dx,dz));if(!m)break}distData[z*M+x]=m*255}
  distTex.needsUpdate=true;const W=t=>t&&t!==3&&t!==7?255:0;
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const k=(j*(N+1)+i)*4;wallData[k]=j<N?W(g.wx[i][j]):0;wallData[k+1]=i<N?W(g.wz[i][j]):0;wallData[k+3]=255}wallTex.needsUpdate=true;
  buildNav()}
