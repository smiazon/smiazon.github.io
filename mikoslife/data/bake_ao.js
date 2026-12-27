#!/usr/bin/env node
/* (2026-12-23, Step 2 realism, the owner: "Baked shading: ambient occlusion and lightmaps from Blender for buildings and ground")
   Blender is not on this Mac, so the city model's ambient occlusion is baked here, in plain node, no packages.

   What it bakes: for every vertex of the City of Montréal 3D model (city.json + city.bin, ~702k vertices, the order world.js buildCity
   reads them in), how much of the sky it sees past the other buildings: hemisphere rays round the face's normal (cosine weighted, the
   same 48 directions for every vertex, so two triangles that share an edge agree on it), against the whole city model plus the
   code-built buildings (OpenStreetMap footprints raised to their LiDAR height, or to the ground floor the game builds under a clipped
   city wall), through a bounding volume hierarchy of our own. A hit counts less the further it is (nothing past 14 m: a street 15 m
   wide does not darken its own fronts, a courtyard or a lane does). The ground is no occluder (it is lit and gives light back): a ray
   that would reach the ground first is open sky. A vertex that sits inside another building (a party wall's foot) takes its triangle's
   other corners. Coincident vertices facing the same way are averaged afterwards, so the shading has no seams.
   The contact at the foot of a wall (the last metre) is not baked here: the shader works it out from the height over the game's own
   ground (world.js buildCity, attribute cgy), sharper than a vertex could hold.

   Out: data/city3d/city_ao.bin = zlib( 'CAO1', uint32 vertex count, one byte per vertex: 255 open sky .. 0 shut in ).
   Run:  node data/bake_ao.js        (about a minute on 8 cores; prints the time and the size)
*/
const fs=require('fs'),path=require('path'),zlib=require('zlib'),os=require('os');
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const DIR=__dirname,R=14,K=48,OFF=0.1,INW=0.5;

/* ---------------------------------------------------------------- the BVH (shared by every worker) */
function buildBVH(T){/* T: Float32Array of triangles, 9 floats each. Returns {nodes Float32Array(6/node), kids Int32Array(2/node), order Int32Array} */
  const n=T.length/9|0,cx=new Float32Array(n),cy=new Float32Array(n),cz=new Float32Array(n),idx=new Int32Array(n);
  for(let t=0;t<n;t++){const o=t*9;cx[t]=(T[o]+T[o+3]+T[o+6])/3;cy[t]=(T[o+1]+T[o+4]+T[o+7])/3;cz[t]=(T[o+2]+T[o+5]+T[o+8])/3;idx[t]=t;}
  const maxN=2*n+1,nodes=new Float32Array(maxN*6),kids=new Int32Array(maxN*2);let nn=0;
  const stack=[[0,n,nn++]];/* [start,end,node] */
  const tmp=new Int32Array(n);
  while(stack.length){const [s,e,ni]=stack.pop();let a0=1e30,a1=1e30,a2=1e30,b0=-1e30,b1=-1e30,b2=-1e30,c0=1e30,c1=1e30,c2=1e30,d0=-1e30,d1=-1e30,d2=-1e30;
    for(let i=s;i<e;i++){const t=idx[i],o=t*9;for(let v=0;v<9;v+=3){const x=T[o+v],y=T[o+v+1],z=T[o+v+2];if(x<a0)a0=x;if(x>b0)b0=x;if(y<a1)a1=y;if(y>b1)b1=y;if(z<a2)a2=z;if(z>b2)b2=z;}
      if(cx[t]<c0)c0=cx[t];if(cx[t]>d0)d0=cx[t];if(cy[t]<c1)c1=cy[t];if(cy[t]>d1)d1=cy[t];if(cz[t]<c2)c2=cz[t];if(cz[t]>d2)d2=cz[t];}
    const q=ni*6;nodes[q]=a0;nodes[q+1]=a1;nodes[q+2]=a2;nodes[q+3]=b0;nodes[q+4]=b1;nodes[q+5]=b2;
    if(e-s<=4){kids[ni*2]=-1-s;kids[ni*2+1]=e-s;continue;}/* (a leaf: -1-start, count) */
    const ex=d0-c0,ey=d1-c1,ez=d2-c2,ax=ex>=ey&&ex>=ez?0:ey>=ez?1:2,C=ax===0?cx:ax===1?cy:cz;
    /* binned SAH, 16 bins on the longest axis of the centroids */
    const lo=ax===0?c0:ax===1?c1:c2,ext=ax===0?ex:ax===1?ey:ez;let split=-1;
    if(ext>1e-6){const NB=16,cnt=new Int32Array(NB),bb=new Float64Array(NB*6);for(let i=0;i<NB;i++){bb[i*6]=bb[i*6+1]=bb[i*6+2]=1e30;bb[i*6+3]=bb[i*6+4]=bb[i*6+5]=-1e30;}
      const bin=t=>Math.min(NB-1,((C[t]-lo)/ext*NB)|0);
      for(let i=s;i<e;i++){const t=idx[i],k=bin(t),o=t*9,B=k*6;cnt[k]++;for(let v=0;v<9;v+=3){for(let d=0;d<3;d++){const val=T[o+v+d];if(val<bb[B+d])bb[B+d]=val;if(val>bb[B+3+d])bb[B+3+d]=val;}}}
      const area=(B,i)=>{const dx=B[i+3]-B[i],dy=B[i+4]-B[i+1],dz=B[i+5]-B[i+2];return dx<0?0:2*(dx*dy+dy*dz+dz*dx);};
      const L=new Float64Array(NB),Rr=new Float64Array(NB),LC=new Int32Array(NB),RC=new Int32Array(NB);const acc=new Float64Array([1e30,1e30,1e30,-1e30,-1e30,-1e30]);let c=0;
      for(let i=0;i<NB;i++){c+=cnt[i];for(let d=0;d<3;d++){acc[d]=Math.min(acc[d],bb[i*6+d]);acc[3+d]=Math.max(acc[3+d],bb[i*6+3+d]);}L[i]=area(acc,0);LC[i]=c;}
      acc.set([1e30,1e30,1e30,-1e30,-1e30,-1e30]);c=0;for(let i=NB-1;i>=0;i--){c+=cnt[i];for(let d=0;d<3;d++){acc[d]=Math.min(acc[d],bb[i*6+d]);acc[3+d]=Math.max(acc[3+d],bb[i*6+3+d]);}Rr[i]=area(acc,0);RC[i]=c;}
      let best=1e300;for(let i=0;i<NB-1;i++){if(!LC[i]||!RC[i+1])continue;const cost=L[i]*LC[i]+Rr[i+1]*RC[i+1];if(cost<best){best=cost;split=i;}}
      if(split>=0){let l=s,r=e-1;let w=s;/* partition */let tl=0,tr=0;for(let i=s;i<e;i++){const t=idx[i];if(bin(t)<=split)tmp[s+tl++]=t;else tmp[e-1-tr++]=t;}for(let i=s;i<e;i++)idx[i]=tmp[i];split=s+tl;if(split===s||split===e)split=-1;}}
    if(split<0){/* (all centroids in one place: halve the list) */split=(s+e)>>1;}
    const l=nn++,r=nn++;kids[ni*2]=l;kids[ni*2+1]=r;stack.push([s,split,l],[split,e,r]);}
  /* triangles in leaf order, as v0, e1, e2 */
  const TT=new Float32Array(n*9);for(let i=0;i<n;i++){const o=idx[i]*9,p=i*9;TT[p]=T[o];TT[p+1]=T[o+1];TT[p+2]=T[o+2];TT[p+3]=T[o+3]-T[o];TT[p+4]=T[o+4]-T[o+1];TT[p+5]=T[o+5]-T[o+2];TT[p+6]=T[o+6]-T[o];TT[p+7]=T[o+7]-T[o+1];TT[p+8]=T[o+8]-T[o+2];}
  return {nodes:nodes.slice(0,nn*6),kids:kids.slice(0,nn*2),tris:TT,nn};}

/* closest hit along a ray: returns t (Infinity if none); sets HIT_BACK when the face hit faces away from the ray's origin */
let HIT_BACK=false;
function makeTracer(nodes,kids,tris){const st=new Int32Array(128);
  return function trace(ox,oy,oz,dx,dy,dz,tmax){const ix=1/dx,iy=1/dy,iz=1/dz;let best=tmax,sp=0,back=false;st[sp++]=0;
    while(sp){const ni=st[--sp],q=ni*6;
      let t0=(nodes[q]-ox)*ix,t1=(nodes[q+3]-ox)*ix;if(t0>t1){const u=t0;t0=t1;t1=u;}
      let u0=(nodes[q+1]-oy)*iy,u1=(nodes[q+4]-oy)*iy;if(u0>u1){const u=u0;u0=u1;u1=u;}if(u0>t0)t0=u0;if(u1<t1)t1=u1;
      let w0=(nodes[q+2]-oz)*iz,w1=(nodes[q+5]-oz)*iz;if(w0>w1){const u=w0;w0=w1;w1=u;}if(w0>t0)t0=w0;if(w1<t1)t1=w1;
      if(t0>t1||t1<0||t0>best)continue;
      const a=kids[ni*2];if(a<0){const s=-1-a,c=kids[ni*2+1];for(let i=s;i<s+c;i++){const o=i*9;
          const e1x=tris[o+3],e1y=tris[o+4],e1z=tris[o+5],e2x=tris[o+6],e2y=tris[o+7],e2z=tris[o+8];
          const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(det>-1e-9&&det<1e-9)continue;const inv=1/det;
          const sx=ox-tris[o],sy=oy-tris[o+1],sz=oz-tris[o+2],u=(sx*px+sy*py+sz*pz)*inv;if(u<0||u>1)continue;
          const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dy*qy+dz*qz)*inv;if(v<0||u+v>1)continue;
          const t=(e2x*qx+e2y*qy+e2z*qz)*inv;if(t>1e-4&&t<best){best=t;/* det = -d.n (n = e1 x e2, the face's outward normal): det<0 is the ray meeting the face from behind */back=det<0;}}
        continue;}
      st[sp++]=a;st[sp++]=kids[ni*2+1];}
    HIT_BACK=back;return best;};}

/* ---------------------------------------------------------------- the ground (the 1 m survey, holes filled from the nearest surveyed metre) */
function loadGround(){const V=JSON.parse(fs.readFileSync(path.join(DIR,'vmtl.json'))).dem;const raw=new Int16Array(fs.readFileSync(path.join(DIR,V.file)).buffer.slice(0));
  const W=V.w,H=V.h,N=W*H,G=new Float32Array(N),seen=new Uint8Array(N),q=new Int32Array(N);let qh=0,qt=0;
  for(let k=0;k<N;k++){if(raw[k]>-32768){G[k]=raw[k]/10;seen[k]=1;q[qt++]=k;}}
  while(qh<qt){const k=q[qh++],i=k%W,v=G[k];for(const n of [i+1<W?k+1:-1,i>0?k-1:-1,k+W<N?k+W:-1,k-W>=0?k-W:-1]){if(n<0||seen[n])continue;seen[n]=1;G[n]=v;q[qt++]=n;}}
  return {G,W,H,x0:V.x0,z0:V.z0,s:V.step};}
function groundAt(g,x,z){const fx=(x-g.x0)/g.s,fz=(z-g.z0)/g.s;let i=Math.floor(fx),j=Math.floor(fz);const u=Math.min(1,Math.max(0,fx-i)),v=Math.min(1,Math.max(0,fz-j));i=Math.min(g.W-2,Math.max(0,i));j=Math.min(g.H-2,Math.max(0,j));
  const G=g.G,W=g.W,a=G[j*W+i],b=G[j*W+i+1],c=G[(j+1)*W+i],d=G[(j+1)*W+i+1];return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;}

/* ---------------------------------------------------------------- the hemisphere: 48 cosine-weighted directions (a Fibonacci spiral) */
function dirs(){const D=new Float32Array(K*3),ga=Math.PI*(3-Math.sqrt(5));for(let i=0;i<K;i++){const r=Math.sqrt((i+0.5)/K),a=i*ga;D[i*3]=r*Math.cos(a);D[i*3+1]=r*Math.sin(a);D[i*3+2]=Math.sqrt(Math.max(0,1-r*r));}return D;}

/* ---------------------------------------------------------------- the worker: AO for a range of vertices */
function work({nodes,kids,tris,P,from,to,grd}){const trace=makeTracer(new Float32Array(nodes),new Int32Array(kids),new Float32Array(tris));const pos=new Float32Array(P);
  const g={G:new Float32Array(grd.G),W:grd.W,H:grd.H,x0:grd.x0,z0:grd.z0,s:grd.s};const DD=dirs();const out=new Float32Array(to-from);
  for(let v=from;v<to;v++){const t=(v/3|0)*9,o=v*3;
    const ax=pos[t],ay=pos[t+1],az=pos[t+2],bx=pos[t+3],by=pos[t+4],bz=pos[t+5],cx=pos[t+6],cy=pos[t+7],cz=pos[t+8];
    let nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);const nl=Math.hypot(nx,ny,nz);
    if(nl<1e-8||ay<-400){out[v-from]=-1;continue;}nx=Math.round(nx/nl*500)/500;ny=Math.round(ny/nl*500)/500;nz=Math.round(nz/nl*500)/500;{const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;}
    /* the point: the vertex, half a metre in toward its triangle's middle (a corner's value stands for the corner's neighbourhood), 10 cm off the face */
    let px=pos[o],py=pos[o+1],pz=pos[o+2];{const mx=(ax+bx+cx)/3-px,my=(ay+by+cy)/3-py,mz=(az+bz+cz)/3-pz,ml=Math.hypot(mx,my,mz);if(ml>1e-6){const f=Math.min(INW,ml*0.5)/ml;px+=mx*f;py+=my*f;pz+=mz*f;}}
    px+=nx*OFF;py+=ny*OFF;pz+=nz*OFF;const gy=groundAt(g,px,pz);if(ny<0.5&&py<gy+0.3)py=gy+0.3;/* (a wall's foot under the street: read from just over the pavement) */
    /* a frame round the normal (the same for the same normal) */
    let tx,ty,tz;if(Math.abs(ny)<0.9){tx=nz;ty=0;tz=-nx;}else{tx=0;ty=-nz;tz=ny;}{const l=Math.hypot(tx,ty,tz);tx/=l;ty/=l;tz/=l;}const bx2=ny*tz-nz*ty,by2=nz*tx-nx*tz,bz2=nx*ty-ny*tx;
    let occ=0,nback=0;
    for(let k=0;k<K;k++){const a=DD[k*3],b=DD[k*3+1],c=DD[k*3+2];const dx=tx*a+bx2*b+nx*c,dy=ty*a+by2*b+ny*c,dz=tz*a+bz2*b+nz*c;
      let tm=R;if(dy<-0.02){const tg=(py-gy)/(-dy);if(tg<tm)tm=tg;}/* (the ground comes first: open) */
      const h=trace(px,py,pz,dx,dy,dz,tm);if(h<tm){const hy=py+dy*h;if(hy<groundAt(g,px+dx*h,pz+dz*h)-0.05)continue;const f=h/R;occ+=1-f*f;if(HIT_BACK)nback++;}}
    out[v-from]=nback>K*0.35?-2:1-occ/K;}/* (-2: inside a neighbour) */
  return out;}

if(!isMainThread){parentPort.postMessage(work(workerData));return;}

/* ---------------------------------------------------------------- main */
(async()=>{const T0=Date.now();
  const J=JSON.parse(fs.readFileSync(path.join(DIR,'city3d/city.json'))),BIN=fs.readFileSync(path.join(DIR,'city3d/city.bin'));const AB=BIN.buffer.slice(BIN.byteOffset,BIN.byteOffset+BIN.byteLength);
  let NV=0;for(const g of J.groups)NV+=g.n;const P=new Float32Array(NV*3),KD=new Uint8Array(NV);{let at=0;for(const g of J.groups){P.set(new Float32Array(AB,g.pos,g.n*3),at*3);KD.set(new Uint8Array(AB,g.kind,g.n),at);at+=g.n;}}
  const grd=loadGround();console.log('[bake] city vertices',NV,'ground',grd.W+'x'+grd.H,((Date.now()-T0)/1000).toFixed(1)+'s');
  /* the code-built buildings, as closed prisms: OSM footprints the city model does not draw, to their LiDAR height; under a city building
     whose walls are clipped above its ground floor, the ground floor the game builds there */
  const D=JSON.parse(fs.readFileSync(path.join(DIR,'oldport.json')));const ext=[];
  /* city roofs on a 2 m grid (as world.js buildCityRoofMask): a footprint mostly under them is a duplicate the game keeps 4.2 m high */
  const b0=D.bounds,X0=Math.floor(b0[0]),Z0=Math.floor(b0[2]),CW=Math.ceil((b0[1]-X0+1)/2),CH=Math.ceil((b0[3]-Z0+1)/2),CR=new Uint8Array(CW*CH);
  for(let t=0;t<NV;t+=3){if(KD[t]!==0)continue;const o=t*3,xs=[P[o],P[o+3],P[o+6]],zs=[P[o+2],P[o+5],P[o+8]];const i0=Math.floor((Math.min(...xs)-X0)/2),i1=Math.floor((Math.max(...xs)-X0)/2),j0=Math.floor((Math.min(...zs)-Z0)/2),j1=Math.floor((Math.max(...zs)-Z0)/2);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(i<0||j<0||i>=CW||j>=CH)continue;const x=X0+i*2+1,z=Z0+j*2+1,d=(x1,z1,x2,z2)=>(x-x2)*(z1-z2)-(x1-x2)*(z-z2);const a=d(xs[0],zs[0],xs[1],zs[1]),b=d(xs[1],zs[1],xs[2],zs[2]),c=d(xs[2],zs[2],xs[0],zs[0]);if((a>=0&&b>=0&&c>=0)||(a<=0&&b<=0&&c<=0))CR[j*CW+i]=1;}}
  const pip=(Q,x,z)=>{let ins=false;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const [xi,zi]=Q[i],[xj,zj]=Q[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;}return ins;};
  const cover=Q=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of Q){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}const st=Math.max(2,Math.sqrt((x1-x0)*(z1-z0))/14);let n=0,h=0;for(let z=z0+st/2;z<z1;z+=st)for(let x=x0+st/2;x<x1;x+=st){if(!pip(Q,x,z))continue;n++;const i=Math.floor((x-X0)/2),j=Math.floor((z-Z0)/2);if(i>=0&&j>=0&&i<CW&&j<CH&&CR[j*CW+i])h++;}return n?h/n:0;};
  const ear=Q=>{/* ear clipping of a simple polygon (x,z): triangles as index triples */const n=Q.length,V=[...Array(n).keys()];let A=0;for(let i=0,j=n-1;i<n;j=i++)A+=Q[j][0]*Q[i][1]-Q[i][0]*Q[j][1];const s=A>0?1:-1,out=[];let guard=0;
    const cr=(a,b,c)=>((Q[b][0]-Q[a][0])*(Q[c][1]-Q[a][1])-(Q[b][1]-Q[a][1])*(Q[c][0]-Q[a][0]))*s;
    const inT=(p,a,b,c)=>{const x=Q[p][0],z=Q[p][1],d=(i,j)=>((Q[j][0]-Q[i][0])*(z-Q[i][1])-(Q[j][1]-Q[i][1])*(x-Q[i][0]))*s;return d(a,b)>=0&&d(b,c)>=0&&d(c,a)>=0;};
    while(V.length>3&&guard++<n*n){let cut=false;for(let i=0;i<V.length;i++){const a=V[(i+V.length-1)%V.length],b=V[i],c=V[(i+1)%V.length];if(cr(a,b,c)<=0)continue;let ok=true;for(const p of V){if(p===a||p===b||p===c)continue;if(inT(p,a,b,c)){ok=false;break;}}if(!ok)continue;out.push([a,b,c]);V.splice(i,1);cut=true;break;}if(!cut)break;}
    if(V.length===3)out.push([V[0],V[1],V[2]]);return out;};
  let nb=0;for(const b of D.buildings){const Q=b.p;if(!Q||Q.length<3||b.wet)continue;const n=b.n||'';if(b.mm==='tower'||/Horloge|Habitat/.test(n)||n==='Basilique Notre-Dame')continue;
    let base=1e9;for(const [x,z] of Q)base=Math.min(base,groundAt(grd,x,z));if(b.g!==undefined)base=b.g;
    const cz=J.covered[String(b.id)];let top;if(cz!==undefined)top=cz+J.groundH+0.4;else{const H=b.h3||b.h||(b.lv?b.lv*3.2:12);top=base+(cover(Q)>=0.5?4.2:H);}
    if(!(top>base+1))continue;const y0=base-3;
    /* faces outward (the tracer tells a wall's back from its front): walls by the footprint's turn, the lid facing up */
    let A2=0;for(let i=0,j=Q.length-1;i<Q.length;j=i++)A2+=Q[j][0]*Q[i][1]-Q[i][0]*Q[j][1];const ccw=A2>0;
    for(let i=0;i<Q.length;i++){const [ax,az]=Q[i],[cx,cz2]=Q[(i+1)%Q.length];if(ccw)ext.push(ax,y0,az,cx,top,cz2,cx,y0,cz2, ax,y0,az,ax,top,az,cx,top,cz2);else ext.push(ax,y0,az,cx,y0,cz2,cx,top,cz2, ax,y0,az,cx,top,cz2,ax,top,az);}
    for(const [a,bb,c] of ear(Q)){const ux=Q[bb][0]-Q[a][0],uz=Q[bb][1]-Q[a][1],vx=Q[c][0]-Q[a][0],vz=Q[c][1]-Q[a][1],ny=uz*vx-ux*vz;if(ny>=0)ext.push(Q[a][0],top,Q[a][1],Q[bb][0],top,Q[bb][1],Q[c][0],top,Q[c][1]);else ext.push(Q[a][0],top,Q[a][1],Q[c][0],top,Q[c][1],Q[bb][0],top,Q[bb][1]);}nb++;}
  console.log('[bake] code-built buildings as prisms',nb,'triangles',ext.length/9);
  const ALL=new Float32Array(NV*3+ext.length);ALL.set(P,0);ALL.set(ext,NV*3);
  /* (the city model's demolished pieces are cut at load, not here: every triangle stands in the bake) */
  const t1=Date.now();const B=buildBVH(ALL);console.log('[bake] BVH',B.nn,'nodes',((Date.now()-t1)/1000).toFixed(1)+'s');
  const share=a=>{const s=new SharedArrayBuffer(a.byteLength);new a.constructor(s).set(a);return s;};
  const S={nodes:share(B.nodes),kids:share(B.kids),tris:share(B.tris),P:share(P),grd:{G:share(grd.G),W:grd.W,H:grd.H,x0:grd.x0,z0:grd.z0,s:grd.s}};
  const NW=Math.max(1,Math.min(8,os.cpus().length)),CH2=Math.ceil(NV/(NW*6)/3)*3;const jobs=[];for(let f=0;f<NV;f+=CH2)jobs.push([f,Math.min(NV,f+CH2)]);
  const AO=new Float32Array(NV);const t2=Date.now();let done=0;
  await new Promise((res,rej)=>{let live=0;const next=()=>{if(!jobs.length){if(!live)res();return;}const [f,t]=jobs.shift();live++;const w=new Worker(__filename,{workerData:{...S,from:f,to:t}});
      w.on('message',m=>{AO.set(m,f);done+=t-f;live--;process.stdout.write('\r[bake] rays '+Math.round(done/NV*100)+'%   ');w.terminate();next();});w.on('error',rej);};for(let i=0;i<NW;i++)next();});
  console.log('\n[bake] rays',NV*K,((Date.now()-t2)/1000).toFixed(1)+'s');
  /* inside a neighbour (-2): the triangle's other corners; all three inside: open (it is hidden anyway). Degenerate (-1): open */
  for(let t=0;t<NV;t+=3){let s=0,n=0;for(let q=0;q<3;q++)if(AO[t+q]>=0){s+=AO[t+q];n++;}for(let q=0;q<3;q++)if(AO[t+q]<0)AO[t+q]=AO[t+q]===-2&&n?s/n:1;}
  /* coincident vertices facing the same way: one value (no seam down a wall's diagonal or across a roof's fan) */
  {const M=new Map();const key=v=>Math.round(P[v*3]*50)+','+Math.round(P[v*3+1]*50)+','+Math.round(P[v*3+2]*50);const N=new Float32Array(NV*3);
    for(let t=0;t<NV;t+=3){const o=t*3;const ux=P[o+3]-P[o],uy=P[o+4]-P[o+1],uz=P[o+5]-P[o+2],vx=P[o+6]-P[o],vy=P[o+7]-P[o+1],vz=P[o+8]-P[o+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;for(let q=0;q<3;q++){N[(t+q)*3]=nx/l;N[(t+q)*3+1]=ny/l;N[(t+q)*3+2]=nz/l;}}
    for(let v=0;v<NV;v++){const k=key(v);let a=M.get(k);if(!a)M.set(k,a=[]);a.push(v);}
    const AV=AO.slice();for(const a of M.values()){if(a.length<2)continue;for(const v of a){let s=0,n=0;for(const u of a){if(N[v*3]*N[u*3]+N[v*3+1]*N[u*3+1]+N[v*3+2]*N[u*3+2]>0.94){s+=AO[u];n++;}}AV[v]=s/n;}}AO.set(AV);}
  const U=new Uint8Array(8+NV);U.set([67,65,79,49]);new DataView(U.buffer).setUint32(4,NV,true);for(let v=0;v<NV;v++)U[8+v]=Math.max(0,Math.min(255,Math.round(AO[v]*255)));
  const Z=zlib.deflateSync(Buffer.from(U.buffer),{level:9});fs.writeFileSync(path.join(DIR,'city3d/city_ao.bin'),Z);
  const hist=new Array(11).fill(0);for(let v=0;v<NV;v++)hist[Math.min(10,Math.floor(AO[v]*10))]++;
  console.log('[bake] city_ao.bin',Z.length,'bytes (raw',U.length+')','histogram by tenths',hist.map(h=>(h/NV*100).toFixed(1)+'%').join(' '),'total',((Date.now()-T0)/1000).toFixed(1)+'s');})();
