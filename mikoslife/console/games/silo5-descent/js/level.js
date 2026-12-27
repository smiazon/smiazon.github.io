// SILO 5: turns the plan of a floor into a place. Walls, broken windows, columns, machines, furniture, things to use.
import { THREE, S, V, Q, qE, rand, clamp, lerp, sstep, scene, bake, NOISE } from './core.js';
import { N, CELL, TH, SPAN, EDGE, g, clearGrid, distTex, cc, inside, edge, setEdge, finishGrid, canGo, buildNav, walkFrom, nearest } from './grid.js';
import { gi, LV, readWindows } from './light.js';
import { std } from './dress.js';
import { Geo, Bag } from './geo.js';
import { leaveMarks, keepId } from './marks.js';

/* ---------- surfaces ---------- */
const baked={},SIZE={wall:[2048,5.2,3.2],floor:[2048,4,4],ceil:[1024,3.7,3.7],plate:[2048,4,4],conc:[2048,4,4],corr:[1024,4,4],grain:[1024,4,4]};
const tex=k=>baked[k]??=bake(k,...SIZE[k]);
const mats=new Map();
/** A baked surface with grime that knows where the walls are. wet: height in metres up to which water has soaked in. */
export function surface(kind,role,tint=0xffffff,opt={}){const key=[kind,role,tint,JSON.stringify(opt)].join();if(mats.has(key))return mats.get(key);
  const wet=opt.wet||0,m=new THREE.MeshStandardMaterial({...tex(kind),color:tint,metalness:opt.metal||0,normalScale:new THREE.Vector2(1.1,1.1),side:opt.side??THREE.FrontSide});
  m.onBeforeCompile=s=>{s.uniforms.tDist={value:distTex};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
    const W=`smoothstep(${wet.toFixed(2)},${(wet+.5).toFixed(2)},vWP.y+.2*mac)`;
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform sampler2D tDist;float gWet;\n'+NOISE).replace('#include <map_fragment>',`#include <map_fragment>
     {float mac=vn((vWP.xz+vWP.y*.7)*.55,vec2(997.))*.6+vn((vWP.zx-vWP.y)*1.3,vec2(997.))*.4;diffuseColor.rgb*=.66+.66*mac;gWet=1.;
     ${role==='wall'?`diffuseColor.rgb*=mix(.5,1.,smoothstep(0.,.3,vWP.y));${wet?`gWet=${W};diffuseColor.rgb*=mix(vec3(.34,.38,.32),vec3(1.),gWet);`:''}`:`float wd=texture2D(tDist,vWP.xz/${SPAN.toFixed(2)}).r;diffuseColor.rgb*=mix(.32,1.,smoothstep(0.,.5,wd));`}}`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(.3,1.,gWet),.05,1.);')};
  gi(m,'surf'+role+wet);mats.set(key,m);return m}

/* ---------- plain materials, made once ---------- */
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const worn=(base,dark,chip)=>cvs(512,1024,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<700;i++){x.fillStyle=`rgba(${dark},${rand(.03,.12)})`;x.fillRect(rand(w),rand(h),rand(1,4),rand(20,220))}for(let i=0;i<90;i++){x.fillStyle=chip;const X=Math.random()<.6?(Math.random()<.5?rand(40):w-rand(40)):rand(w),Y=h-rand(h)*rand();x.beginPath();x.ellipse(X,Y,rand(2,14),rand(2,20),rand(3),0,7);x.fill()}const q=x.createLinearGradient(0,h*.7,0,h);q.addColorStop(0,'rgba(20,14,8,0)');q.addColorStop(1,'rgba(20,14,8,.75)');x.fillStyle=q;x.fillRect(0,0,w,h)});
const grime=(x,w,h,n=400)=>{for(let i=0;i<n;i++){x.fillStyle=`rgba(40,26,12,${rand(.02,.12)})`;x.fillRect(rand(w),rand(h),rand(1,5),rand(10,h*.3))}for(let i=0;i<n/12;i++){x.fillStyle='rgba(60,40,22,.55)';x.beginPath();x.ellipse(rand(w),rand(h),rand(2,w*.05),rand(2,w*.06),0,0,7);x.fill()}};
const trefoil=(x,X,Y,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(X,Y,r*.18,0,7);x.fill();for(let i=0;i<3;i++){const a=i*2.0944+.5236+Math.PI/2;x.beginPath();x.arc(X,Y,r,a-.5236,a+.5236);x.arc(X,Y,r*.28,a+.5236,a-.5236,true);x.fill()}};
const PM={},P_={
  door:()=>std({map:worn('#4a3a2c','14,9,5','#8d7f68'),roughness:.62},'pr'),trim:()=>std({map:worn('#6f6a58','25,20,12','#3a2c1e'),roughness:.7},'pr'),steel:()=>std({color:0x77736a,roughness:.35,metalness:.8},'prm'),lock:()=>std({map:worn('#3c4a48','10,12,10','#5b3520'),roughness:.5,metalness:.3},'pr'),
  red:()=>std({color:0xb01208,roughness:.4},'prm'),wood:()=>std({map:worn('#5a4129','18,10,5','#2c1d10'),roughness:.7},'pr'),pipe:()=>std({color:0x3a2f27,roughness:.62,metalness:.55},'prm'),rust:()=>std({map:worn('#4c2616','10,5,3','#7a3a1a'),roughness:.85,metalness:.2},'pr'),
  frame:()=>std({map:worn('#5c1a12','20,8,5','#7b6a58'),roughness:.75},'pr'),rubble:()=>std({color:0x4b463e,roughness:.95},'prm'),paper:()=>std({color:0x7d7767,roughness:.9,side:THREE.DoubleSide},'prm'),rubber:()=>std({color:0x0d0d0c,roughness:.75},'prm'),belt:()=>std({color:0x14120f,roughness:.9},'prm'),
  coat:()=>std({color:0x0e0f10,roughness:.98,side:THREE.DoubleSide},'prm'),yellow:()=>std({map:cvs(512,512,(x,w,h)=>{x.fillStyle='#8a6a12';x.fillRect(0,0,w,h);trefoil(x,128,250,78,'#0c0a06');trefoil(x,384,250,78,'#0c0a06');x.fillStyle='#0c0a06';for(const y of [40,440])x.fillRect(0,y,w,16);grime(x,w,h,700)}),roughness:.6,metalness:.2},'pr'),
  glass:()=>{const m=std({color:0x030403,roughness:1,transparent:true,opacity:.4,side:THREE.DoubleSide,depthWrite:false},'glass');return keepId(m)},lens:()=>std({color:0x05080a,roughness:.05,metalness:.2},'prm'),
  chart:()=>std({map:cvs(256,2048,(x,w,h)=>{const y=f=>h-f/10.25*h;x.fillStyle='#b9b09a';x.fillRect(0,0,w,h);x.textAlign='right';x.textBaseline='middle';for(let i=1;i<=41;i++){const f=i/4,F=i%4===0;x.fillStyle=f===10?'#8c1410':'#1c1914';x.fillRect(0,y(f)-(F?4:1.5),F?w:i%2?46:80,F?8:3);if(F){x.font=`700 ${f===10?110:96}px "Courier New",monospace`;x.fillText(f,w-52,y(f)+54);x.font='700 34px "Courier New",monospace';x.fillText('FT',w-8,y(f)+74)}}grime(x,w,h,500)}),roughness:.85},'pr'),
  rad:()=>std({map:cvs(256,320,(x,w,h)=>{x.fillStyle='#b59318';x.fillRect(0,0,w,h);x.strokeStyle='#100d06';x.lineWidth=10;x.strokeRect(12,12,w-24,h-24);trefoil(x,128,118,82,'#100d06');x.fillStyle='#100d06';x.font='700 34px Arial';x.textAlign='center';x.fillText('DANGER',128,244);x.font='700 22px Arial';x.fillText('RADIATION',128,278);grime(x,w,h,260)}),roughness:.7},'pr')};
export const mat=k=>PM[k]??=P_[k]();
const stencils={};
/** Letters sprayed through a stencil, on nothing: the wall shows through. */
function stencil(text,color){return stencils[text+color]??=(()=>{const m=std({map:cvs(1024,256,(x,w,h)=>{x.font='700 190px "Arial Narrow",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;x.fillText(text,w/2,h/2+8,w-30);x.globalCompositeOperation='destination-out';for(let i=0;i<520;i++){x.globalAlpha=rand(.2,1);x.beginPath();x.ellipse(rand(w),rand(h),rand(1,9),rand(1,16),rand(3),0,7);x.fill()}x.fillStyle='#000';x.globalAlpha=1;for(let i=1;i<9;i++)x.fillRect(i*w/9,0,7,h)}),transparent:true,depthWrite:false,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2},'sten');return keepId(m)})()}

/* ---------- the builder a floor plan talks to ---------- */
export let L=null; // the floor that is standing now: {group, uses, hides, piles, lamps, gate...}
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(1,1,1,16),CYL32=new THREE.CylinderGeometry(1,1,1,36,1,true),SPH=new THREE.SphereGeometry(1,20,12),PL=new THREE.PlaneGeometry(1,1),I4=new THREE.Matrix4();
export const mtx=(x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(V(x,y,z),qE(rx,ry,rz),V(sx,sy,sz));
export function buildFloor(def){
  if(L){scene.remove(L.group);L.group.traverse(o=>{if(o.geometry&&!o.geometry.keep)o.geometry.dispose()})}
  clearGrid();const group=new THREE.Group();scene.add(group);L={def,group,uses:[],hides:[],piles:[],lamps:[],coats:[],movers:[],start:[0,0,0],warm:[],models:[]};
  // every model knows the real boxes its parts fill, so that check.js can ask what stands in what
  let cur=null;const tap=q=>{cur&&cur.parts.push(q)};
  const quads=new Map(),bags=new Map(),Q_=m=>quads.get(m)||(quads.set(m,Object.assign(new Geo(),{tap})),quads.get(m)),B_=m=>bags.get(m)||(bags.set(m,Object.assign(new Bag(),{tap})),bags.get(m));
  const put=(F,m,geo,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>B_(typeof m==='string'?mat(m):m).add(geo,F.clone().multiply(mtx(x,y,z,sx,sy,sz,rx,ry,rz)));
  const M=def.mats,wallM=surface(M.wall[0],'wall',M.wall[1],{wet:def.wet||0,metal:M.wall[2]||0}),floorM=surface(M.floor[0],'floor',M.floor[1],{}),ceilM=surface(M.ceil[0],'ceil',M.ceil[1],{}),plate=surface('plate','wall',0xffffff,{metal:.25}),conc=surface('conc','wall',M.col||0xffffff,{wet:def.wet||0});
  const VH=M.wall[0]==='wall'?3.2:4,VL=M.wall[0]==='wall'?5.2:4,t=TH/2;
  const solid=(x0,z0,x1,z1)=>g.solids.push([x0,z0,x1,z1]);
  /* frame on a wall: x along it, y up, z out of it */
  const frame=(i,j,a,b,s=0)=>{const n=V(-a,0,-b),x=V(0,1,0).cross(n),p=V(cc(i)+a*(CELL/2-t),0,cc(j)+b*(CELL/2-t)).addScaledVector(x,s);return new THREE.Matrix4().makeBasis(x,V(0,1,0),n).setPosition(p)};
  const solid_=(F,x,z,r)=>{const p=V(x,0,z).applyMatrix4(F);solid(p.x-r,p.z-r,p.x+r,p.z+r)};
  const used=new Set(),K_=(i,j,a,b)=>[i,j,a,b].join();
  /* Room for everything. Whatever is put down fills a box on the floor and may ask for free floor in front of it. Nothing
     else may stand in either, nor in a wall, a doorway, a pit, the way out or the place where you wake up. */
  const kept=[],built=[[],[],[]],hits=(a,c,e=.01)=>a[0]<c[2]-e&&a[2]>c[0]+e&&a[1]<c[3]-e&&a[3]>c[1]+e,round=(q,h,r)=>Math.hypot(Math.max(q[0]-h.x,h.x-q[2],0),Math.max(q[1]-h.z,h.z-q[3],0))<r;
  const inPlan=()=>L.wall0===undefined?[g.rects,g.fences,g.solids]:built;
  const nearEdges=(q,f)=>{for(let i=Math.floor((q[0]-.8)/CELL);i<=Math.floor((q[2]+.8)/CELL);i++)for(let j=Math.floor((q[1]-.8)/CELL);j<=Math.floor((q[3]+.8)/CELL);j++)for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){if(i<0||j<0||i>=N||j>=N)continue;const ty=edge(i,j,a,c);if(!ty||ty===7)continue;const p=(a?cc(i)+a*CELL/2:cc(j)+c*CELL/2),m=a?cc(j):cc(i),R=(o,s0,s1)=>a?[p-o,m+s0,p+o,m+s1]:[m+s0,p-o,m+s1,p+o];if(f(ty,R))return true}return false};
  const inWall=q=>nearEdges(q,(ty,R)=>ty<4?hits(q,R(TH/2,-CELL/2,CELL/2)):[[-CELL/2,-(ty===6?1:.66)],[ty===6?1:.66,CELL/2]].some(([u,v])=>hits(q,R(TH/2,u,v))));
  const inDoor=q=>nearEdges(q,(ty,R)=>ty>3&&hits(q,R(TH/2+(ty===5?1.1:.7),ty===6?-.85:-.7,ty===6?.85:.7)));
  /** Is this box of floor empty? e: how much air it wants around it. */
  const empty=(q,e=0)=>!kept.some(k=>hits(q,k.q))&&!inPlan().some(l=>l.some(r=>hits(q,r,-e)))&&!(L.pits||[]).some(h=>round(q,h,h.r+e));
  /* half width, depth, half width of the free floor in front and how far that reaches from the wall */
  const SIZES={fusebox:[.46,.68,.5,1.6],lockbox:[.46,.68,.5,1.6],padlock:[.44,.2,.5,1.4],breaker:[.38,.62,.5,1.6],winch:[.58,.62,.58,1.7],crank:[.72,1.05,.72,2.1],valve:[.3,.62,.5,1.6],sluice:[.34,.68,.5,1.6],note:[.2,.05,.5,1.4],hide:[.5,.92,.5,1.75],door:[.64,.11,.6,1],lockers:[.17,.46,.17,1.3],ext:[.14,.2,.24,1.25],chart:[.2,.03,.24,1.05],sign:[.25,.03,.27,1.05],coat:[.42,.42,.4,1.2]};
  const onWall=(k,i,j,a,c,s=0,n=1)=>{const F=frame(i,j,a,c,s),[w,d,fw,fd]=SIZES[k],bx=(h,z0,z1)=>{const p=V(-h,0,z0).applyMatrix4(F),q=V(h,0,z1).applyMatrix4(F);return [Math.min(p.x,q.x),Math.min(p.z,q.z),Math.max(p.x,q.x),Math.max(p.z,q.z)]};return {q:bx(w*n,0,d),f:bx(fw*n,d,fd)}};
  const b={
    /** Would this fit here? q: the box it fills, f: the floor it wants free in front, air: how far from pillars and machines. */
    fits(q,f,o={}){const e=L.exit,[si,sj]=L.start,c=[Math.floor((q[0]+q[2])/2/CELL),Math.floor((q[1]+q[3])/2/CELL)];if(!inside(...c)||e&&c[0]===e.i&&c[1]===e.j)return false;
      return empty(q,.05)&&(!f||empty(f))&&!kept.some(k=>k.f&&hits(q,k.f))&&!inWall(q)&&!(f&&!o.ring&&inWall(f))&&!(!o.heap&&inDoor(q))&&!hits(q,[cc(si)-.7,cc(sj)-.7,cc(si)+.7,cc(sj)+.7])},
    keep(q,f){kept.push({q,f})},empty,
    fitsWall(k,i,j,a,c,s=0,n=1){if(used.has(K_(i,j,a,c)))return false;const o=onWall(k,i,j,a,c,s,n);return b.fits(o.q,o.f)},
    onWall(k,i,j,a,c,s=0,n=1){const o=onWall(k,i,j,a,c,s,n);used.add(K_(i,j,a,c));kept.push(o)},
    g,L,put,frame,Q_,B_,plate,conc,wallM,
    cells(x0,z0,x1,z1,o={}){for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++){g.inn[i][j]=true;g.ch[i][j]=o.h||def.h||3.2;if(o.sky)g.sky[i][j]=true}},
    line(x0,z0,x1,z1,type=1){if(x0===x1)for(let j=Math.min(z0,z1);j<Math.max(z0,z1);j++)g.wx[x0][j]=type;else for(let i=Math.min(x0,x1);i<Math.max(x0,x1);i++)g.wz[i][z0]=type},
    set(i,j,a,b_,type){setEdge(i,j,a,b_,type)},
    shell(){for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(g.inn[i][j])for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]])if(!inside(i+a,j+c)&&!edge(i,j,a,c))setEdge(i,j,a,c,1)},
    room(x0,z0,x1,z1,o={}){b.line(x0,z0,x1,z0);b.line(x0,z1,x1,z1);b.line(x0,z0,x0,z1);b.line(x1,z0,x1,z1);if(o.h)for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++)g.ch[i][j]=o.h;for(const [i,j,a,c,type] of o.doors||[])setEdge(i,j,a,c,type||4)},
    /** A column that hides you. */
    col(x,z,r=.34,h,m=conc){const H=h||g.ch[Math.floor(x/CELL)]?.[Math.floor(z/CELL)]||def.h||3.2,q=r*.86;put(I4,m,CYL32,x,H/2,z,r,H,r);g.rects.push([x-q,z-q,x+q,z+q])},
    /** Something big and square: it blocks the body, and the eye if it is tall. */
    block(x0,z0,x1,z1,h,m=plate,o={}){const y=o.y||0;Q_(m).box(x0,y,z0,x1,y+h,z1,4,4,'xXzZY'+(y?'y':''));if(o.free)kept.push({q:[x0,z0,x1,z1]});if(y<1.4&&!o.free)(h+y>1.7?g.rects:g.solids).push([x0,z0,x1,z1]);if(o.cells)for(const [i,j] of o.cells)g.blk[i][j]=true},
    tank(x,z,r,y0,y1,m=plate,blockEye=true){put(I4,m,CYL32,x,(y0+y1)/2,z,r,y1-y0,r);put(I4,m,new THREE.CircleGeometry(1,36),x,y1,z,r,r,1,-Math.PI/2);if(y0<1.4){const q=r*.84;(blockEye&&y1>1.7?g.rects:g.solids).push([x-q,z-q,x+q,z+q])}},
    /** A steel hopper hanging from the ceiling with its chute and its number. */
    hopper(x,z,w,y0,y1,num){const H=y1-y0;put(I4,plate,new THREE.CylinderGeometry(w,w*.16,H*.62,4,1,true),x,y1-H*.31,z,1.18,1,1.18,0,Math.PI/4);put(I4,plate,CYL32,x,y0+H*.19,z,w*.17,H*.38,w*.17);put(I4,'rust',CYL,x,y0+.02,z,w*.2,.05,w*.2);put(I4,'rust',CYL,x,y0+H*.38,z,w*.21,.05,w*.21);
      if(num){const q=y1-H*.40,o=w*.62;for(const [ry,X,Z] of [[0,0,o],[Math.PI,0,-o]])put(I4,stencil(num,'#c9a11c'),PL,x+X,q,z+Z,w*.9,w*.24,1,(ry?-1:1)*-.0+(ry?.0:0),ry,0)}},
    pipe(x0,y0,z0,x1,y1,z1,r=.06,m='pipe'){const a=V(x0,y0,z0),c=V(x1,y1,z1),d=c.clone().sub(a),l=d.length(),q=Q().setFromUnitVectors(V(0,1,0),d.normalize());B_(typeof m==='string'?mat(m):m).add(CYL,new THREE.Matrix4().compose(a.add(c).multiplyScalar(.5),q,V(r,l,r)))},
    chain(x,z,y0,y1){for(let y=y0,i=0;y<y1;y+=.055,i++)put(I4,'rust',new THREE.TorusGeometry(.022,.006,5,10),x,y,z,1,1.5,1,0,i%2*1.57)},
    cable(x0,y0,z0,x1,y1,z1,sag=.5){const c=new THREE.CatmullRomCurve3([V(x0,y0,z0),V(lerp(x0,x1,.25),lerp(y0,y1,.25)-sag*.75,lerp(z0,z1,.25)),V((x0+x1)/2,(y0+y1)/2-sag,(z0+z1)/2),V(lerp(x0,x1,.75),lerp(y0,y1,.75)-sag*.75,lerp(z0,z1,.75)),V(x1,y1,z1)]);B_(mat('rubber')).add(new THREE.TubeGeometry(c,24,.012,6),I4)},
    hole(vx,vz,r=.95){g.holes.push([vx*CELL-r*.8,vz*CELL-r*.8,vx*CELL+r*.8,vz*CELL+r*.8]);(L.pits??=[]).push({x:vx*CELL,z:vz*CELL,r})},
    text(i,j,a,c,s,y,w,str,color='#c9a11c'){put(frame(i,j,a,c,s),stencil(str,color),PL,0,y,.006,w,w/4,1)},
    sign(i,j,a,c,s,y=1.7){b.onWall('sign',i,j,a,c,s);put(frame(i,j,a,c,s),'rad',PL,0,y,.012,.34,.425,1,0,0,rand(-.06,.06))},
    door(i,j,a,c,s=0){b.onWall('door',i,j,a,c,s);const F=frame(i,j,a,c,s),W=.91,H=2.03;put(F,'door',BOX,0,H/2,.012,W,H,.03);for(const [y,h] of [[.52,.7],[1.45,.86]]){for(const k of [1,-1])put(F,'door',BOX,k*.31,y,.032,.03,h,.014);for(const k of [1,-1])put(F,'door',BOX,0,y+k*h/2,.032,.65,.03,.014)}
      for(const k of [1,-1])put(F,'trim',BOX,k*(W/2+.05),H/2+.02,.03,.1,H+.04,.06);put(F,'trim',BOX,0,H+.06,.034,W+.24,.12,.068);put(F,'steel',BOX,.385,1.02,.03,.045,.17,.008);put(F,'steel',CYL,.385,1.05,.055,.011,.05,.011,Math.PI/2);put(F,'steel',BOX,.335,1.05,.08,.12,.02,.018)},
    chart(i,j,a,c,s=0){b.onWall('chart',i,j,a,c,s);put(frame(i,j,a,c,s),'chart',PL,0,10.25*.3048/2,.004,.34,10.25*.3048,1)},
    chair(F,x,z,ry,fallen){const C=F.clone().multiply(mtx(x,fallen?.23:0,z,1,1,1,fallen?-Math.PI/2:0,ry));if(fallen)C.multiply(new THREE.Matrix4().makeTranslation(0,-.42,0));
      put(C,'wood',BOX,0,.45,0,.43,.03,.42);for(const q of [1,-1])for(const w of [1,-1])put(C,'steel',CYL,q*.19,w<0?.44:.22,w*.18,.011,w<0?.88:.44,.011);for(const y of [.64,.8])put(C,'wood',BOX,0,y,-.185,.4,.1,.02);solid_(F,x,z,.2)},
    /** A chair against a wall, or one that fell over. */
    seat(F,x,fallen){const z=fallen?.66:.42,h=fallen?.56:.32,p=V(x,0,z).applyMatrix4(F),q=[p.x-h,p.z-h,p.x+h,p.z+h];if(!b.fits(q))return;b.keep(q);b.chair(F,x,z,rand(-.5,.5),fallen)},
    lockers(i,j,a,c,n,s=0){b.onWall('lockers',i,j,a,c,s,n);const F=frame(i,j,a,c,s);for(let k=0;k<n;k++){const x=(k-(n-1)/2)*.32;put(F,'lock',BOX,x,.95,.2,.31,1.8,.4);put(F,'lock',BOX,x,.95,.405,.27,1.74,.012);for(let q=0;q<4;q++)put(F,'steel',BOX,x,1.62-.045*q,.413,.13,.008,.004);put(F,'steel',BOX,x+.1,1.0,.42,.02,.1,.02);solid_(F,x,.2,.18)}},
    ext(i,j,a,c,s=0){b.onWall('ext',i,j,a,c,s);const F=frame(i,j,a,c,s);put(F,'red',CYL,0,.62,.1,.075,.42,.075);put(F,'red',SPH,0,.83,.1,.075,.05,.075);put(F,'steel',CYL,0,.89,.1,.02,.08,.02);put(F,'steel',BOX,.03,.94,.1,.12,.02,.025)},
    /** A cupboard you can stand in. */
    hide(i,j,a,c,s=0){b.onWall('hide',i,j,a,c,s);const F=frame(i,j,a,c,s),at=(x,y,z)=>V(x,y,z).applyMatrix4(F);for(const k of [1,-1])put(F,'lock',BOX,k*.44,1.05,.36,.03,2.1,.72);put(F,'lock',BOX,0,1.05,.015,.9,2.1,.03);put(F,'lock',BOX,0,2.1,.36,.91,.03,.74);
      const d=new THREE.Group();for(const k of [1,-1]){const h=new THREE.Group(),m=new Bag();m.add(BOX,mtx(-k*.22,.62,0,.43,1.2,.02));m.add(BOX,mtx(-k*.22,1.98,0,.43,.2,.02));for(let q=0;q<9;q++)m.add(BOX,mtx(-k*.22,1.27+q*.075,0,.43,.036,.02,.5));for(const e of [.02,.42])m.add(BOX,mtx(-k*e,1.55,0,.03,.72,.024));const o=new THREE.Mesh(m.build(),mat('lock'));o.castShadow=o.receiveShadow=true;h.add(o);h.position.set(k*.44,0,.72);h.userData.k=k;h.rotation.y=k*.25;d.add(h)}
      d.applyMatrix4(F);group.add(d);const p=at(0,0,.36),o=at(0,0,1.15),n=V(0,0,1).transformDirection(F);solid(p.x-.4,p.z-.4,p.x+.4,p.z+.4);{const l=new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,.05,.02)}));l.position.copy(at(0,2.125,.73));group.add(l)}L.hides.push({type:'hide',label:'hide',p:at(0,1.15,.75),in:p,out:o,yaw:Math.atan2(-n.x,-n.z),doors:d,open:.25})},
    /** A long coat on a hook with a hat over it. It is only a coat. */
    coat(i,j,a,c,s=0,y=2.15){b.onWall('coat',i,j,a,c,s);const F=frame(i,j,a,c,s).multiply(mtx(0,0,.075)),q=new THREE.CylinderGeometry(.1,.3,1.5,22,10,true),p=q.attributes.position;for(let k=0;k<p.count;k++){const Y=p.getY(k),A=Math.atan2(p.getX(k),p.getZ(k)),f=1+.13*Math.sin(A*7+Y*2)*(.8-Y);p.setXYZ(k,p.getX(k)*f*1.05,Y,p.getZ(k)*f*.5)}q.computeVertexNormals();put(F,'coat',q,0,y-.85,.17,1,1,1);put(F,'coat',SPH,0,y-.13,.15,.22,.1,.1);for(const k of [1,-1])put(F,'coat',new THREE.CylinderGeometry(.055,.075,.85,12),k*.27,y-.62,.16,1,1,.8,0,0,k*.12);put(F,'coat',new THREE.CylinderGeometry(.09,.1,.11,20),0,y+.1,.13,1,1,1.15,.15);put(F,'coat',new THREE.CylinderGeometry(.17,.175,.012,24),0,y+.045,.14,1,1,1.15,.15);put(F,'steel',CYL,0,y+.02,.01,.012,.17,.012,Math.PI/2);L.coats.push(V(0,1.4,.17).applyMatrix4(F))},
    mask(x,z,ry=rand(6.28),y=.09){const C=mtx(x,y,z,1,1,1,-1.25,ry);put(C,'rubber',SPH,0,0,0,.09,.115,.075);for(const k of [1,-1]){put(C,'rubber',CYL,k*.04,.025,.066,.03,.02,.03,Math.PI/2,0,0);put(C,'lens',CYL,k*.04,.025,.072,.024,.02,.024,Math.PI/2)}put(C,'rubber',CYL,0,-.06,.08,.026,.05,.026,1.2);put(C,'lock',CYL,0,-.085,.12,.042,.06,.042,1.2)},
    barrel(x,z,tip){if(tip)put(I4,'yellow',CYL,x,.29,z,.29,.88,.29,Math.PI/2,rand(3));else{put(I4,'yellow',CYL,x,.44,z,.29,.88,.29,0,rand(6));for(const y of [.02,.3,.58,.87])put(I4,'yellow',CYL,x,y,z,.3,.02,.3);put(I4,'red',CYL,x,.725,z,.294,.12,.294)}solid(x-.26,z-.26,x+.26,z+.26)},
    pile(x,z,r=1.0,h=.5){const q=new THREE.SphereGeometry(1,30,12,0,6.2832,0,1.57),p=q.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),n=1+.16*Math.sin(X*5+x)*Math.cos(Z*4+z),c=Math.pow(Y,1.5);p.setXYZ(i,X*r*n*1.1,c*h*n-.01,Z*r*n)}q.computeVertexNormals();const u=q.attributes.uv,m=new THREE.Mesh(q,surface('grain','floor',0xffffff));for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/4,p.getZ(i)/4);m.position.set(x,0,z);m.receiveShadow=m.castShadow=true;group.add(m);L.piles.push({x,z,r,m,h:1,on:true})},
    lamp(i,j,o={}){L.lamps.push({x:cc(i)+(o.dx||0),z:cc(j)+(o.dz||0),h:o.h||Math.min(g.ch[i][j],4.2),kind:o.kind??rand(),color:o.color||0xffd9a0,along:o.along,bell:o.bell,power:o.power||1,seed:rand(100),v:0})},
    conveyor(x0,z,x1,w=.95){const s=.62;b.block(x0,z-w/2,x1,z+w/2,.14,mat('belt'),{y:s});g.solids.push([x0,z-w/2,x1,z+w/2]);for(const k of [1,-1])Q_(plate).box(x0,s-.12,z+k*w/2-.04,x1,s+.2,z+k*w/2+.04);for(let x=x0+.3;x<x1;x+=1.25)for(const k of [1,-1]){b.pipe(x,0,z+k*w*.45,x,s,z+k*w*.45,.03,'rust');put(I4,'steel',CYL,x,s-.06,z,.05,w*.9,.05,Math.PI/2)}},
    use(u){L.uses.push(u);return u},
    rail(x0,z0,x1,z1){b.line(x0,z0,x1,z1,3)},
    named(){for(const n of ['fix','item','bolts','note','binNote','desk','chair','chainPull','hide','door','chart','sign','ext','lockers','coat','mask','barrel','pile','block','col','tank','hopper','pipe','chain','cable','cone','conveyor','bin','clock','wheel','truss','bigDoor']){const f=b[n];b[n]=(...a)=>{if(cur&&n!=='chair')return f(...a);const was=cur,k=group.children.length,sl=g.solids.length,u=L.uses.length,h=L.hides.length,m=cur={n,a,parts:[]};L.models.push(m);const r=f(...a);
      for(const o of group.children.slice(k)){o.updateWorldMatrix(true,true);o.traverse(q=>{if(q.isMesh){const x=new THREE.Box3().setFromObject(q,true);m.parts.push([x.min.x,x.min.y,x.min.z,x.max.x,x.max.y,x.max.z])}})}m.use=L.uses[u]||L.hides[h];m.solids=g.solids.slice(sl);cur=was;return r}}},
  };
  def.plan(b,L);L.wall0=g.rects.length;[g.rects,g.fences,g.solids].forEach((l,k)=>built[k]=l.slice());
  /* ---- edges into walls ---- */
  const wg=Q_(wallM),WN={sill:.92,head:Math.min(2.6,(def.h||3.2)-.35),nx:4,ny:3,...def.win};LV.wins=[];
  const Hof=(i,j,a,c)=>Math.max(inside(i,j)?g.ch[i][j]:0,inside(i+a,j+c)?g.ch[i+a][j+c]:0)||def.h||3.2;
  const box=(ax,i,s0,s1,y0,y1,o=0,q=wg)=>{const p=i*CELL;ax?q.box(p-t-o,y0,s0,p+t+o,y1,s1,VL,VH):q.box(s0,y0,p-t-o,s1,y1,p+t+o,VL,VH)};
  const rect=(ax,i,s0,s1,l)=>{const p=i*CELL;l.push(ax?[p-t,s0,p+t,s1]:[s0,p-t,s1,p+t])};
  const shards=new Geo();
  for(const ax of [1,0])for(let i=0;i<=N;i++)for(let j=0;j<N;j++){const at=k=>ax?g.wx[i][k]:g.wz[k][i],hh=k=>ax?Hof(i-1,k,1,0):Hof(k,i-1,0,1),ty=at(j);if(!ty)continue;
    if(ty===1){const s=j,H=hh(j);while(j+1<N&&at(j+1)===1&&hh(j+1)===H)j++;rect(ax,i,s*CELL-t,(j+1)*CELL+t,g.rects);if(!def.bare)box(ax,i,s*CELL-t,(j+1)*CELL+t,0,H);continue}
    const s0=j*CELL,s1=s0+CELL,m=(s0+s1)/2,H=hh(j),p=i*CELL;
    if(ty===2){ // window: sill, lintel, piers, bars, and what is left of the glass
      const e=.17,{sill,head,nx,ny}=WN;rect(ax,i,s0-t,s1+t,g.fences);box(ax,i,s0-t,s1+t,0,sill,.02);box(ax,i,s0-t,s1+t,head,H);for(const [u,v] of [[s0-t,s0+e],[s1-e,s1+t]]){box(ax,i,u,v,sill,head);rect(ax,i,u,v,g.rects)}
      const W=CELL-2*e,h=head-sill,F=ax?new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(p,0,m):new THREE.Matrix4().makeTranslation(m,0,p),bar=.036;
      for(let q=0;q<=nx;q++)put(F,'frame',BOX,-W/2+q*W/nx,sill+h/2,0,q%nx?bar:bar*1.6,h,.05);for(let q=0;q<=ny;q++)put(F,'frame',BOX,0,sill+q*h/ny,0,W,q%ny?bar:bar*1.6,.05);
      const P=(x,y)=>{const v=V(x,y,.004).applyMatrix4(F);return[v.x,v.y,v.z]},nn=ax?[1,0,0]:[0,0,1],pw=W/nx-bar,ph=h/ny-bar;
      for(let a=0;a<nx;a++)for(let c=0;c<ny;c++){const r=rand(),x0=-W/2+a*W/nx+bar/2,y0=sill+c*h/ny+bar/2,U=[[0,0],[1,0],[1,1],[0,1]];if(r<(WN.gone??.46))continue;
        const poly=r<(WN.shard??.72)?[[[0,0],[rand(.3,1),0],[rand(.05,.3),rand(.2,.5)],[0,rand(.4,1)]],[[1,1],[1-rand(.3,.9),1],[1-rand(.1,.3),1-rand(.2,.5)],[1,1-rand(.3,.9)]]].slice(0,rand()<.5?1:2):[U];
        for(const o of poly)shards.quad(...o.map(([u,v])=>P(x0+u*pw,y0+v*ph)),nn,...o.map(([u,v])=>[u,v]))}
      const iA=ax?inside(i-1,j):inside(j,i-1),iB=ax?inside(i,j):inside(j,i);if(iA!==iB){const k=iB?1:-1;LV.wins.push({x:ax?p:m,z:ax?m:p,y:(sill+head)/2,nx:ax?k:0,nz:ax?0:k,a:W*h*.72})}continue}
    if(ty===7){box(ax,i,s0-t,s1+t,5,H);continue}
    if(ty===3){rect(ax,i,s0,s1,g.fences);const F=ax?new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(p,0,m):new THREE.Matrix4().makeTranslation(m,0,p);for(const y of [.55,1.05])put(F,'rust',CYL,0,y,0,.022,CELL,.022,0,0,Math.PI/2);for(const x of [-1.3,0,1.3])put(F,'rust',CYL,x,.53,0,.024,1.06,.024);continue}
    // door, hole or gate: two cheeks and a lintel the tall ones have to duck under
    const w=ty===6?2.0:1.32,lh=Math.min(H,ty===6?2.62:2.28);for(const [u,v] of [[s0-t,m-w/2],[m+w/2,s1+t]]){if(!def.bare)box(ax,i,u,v,0,H);rect(ax,i,u,v,g.rects)}if(H>lh+.02){if(!def.bare)box(ax,i,m-w/2,m+w/2,lh,H);g.lintels.set((ax?'x'+i+','+j:'z'+j+','+i),lh)}
    const F=ax?new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(p,0,m):new THREE.Matrix4().makeTranslation(m,0,p);if(!def.bare||ty===5)for(const k of [1,-1])put(F,'rust',BOX,k*(w/2),lh/2,0,.07,lh,TH+.06);if(!def.bare||ty===5)put(F,'rust',BOX,0,lh,0,w+.07,.07,TH+.06);
    if(ty===5){const gm=new THREE.Group(),q=new Bag();for(let k=0;k<=8;k++)q.add(CYL,mtx(-w/2+k*w/8,lh/2,0,.013,lh,.013));for(const y of [.05,lh*.5,lh-.05])q.add(BOX,mtx(0,y,0,w,.06,.04));q.add(BOX,mtx(.4,1.05,.03,.18,.26,.06));const o=new THREE.Mesh(q.build(),mat('red'));o.castShadow=o.receiveShadow=true;gm.add(o);gm.applyMatrix4(F);group.add(gm);
      const r=ax?[p-t,m-w/2,p+t,m+w/2]:[m-w/2,p-t,m+w/2,p+t];g.fences.push(r);g.gate={mesh:gm,rect:r,x:ax?p:m,z:ax?m:p,y:0,lh}}}
  /* ---- floor, ceiling, pits, the way down ---- */
  const fg=Q_(floorM),cg=Q_(ceilM),FL=4,CLM=3.7,ex=L.exit;
  if(L.pits){const s=new THREE.Shape([[0,0],[SPAN,0],[SPAN,SPAN],[0,SPAN]].map(q=>new THREE.Vector2(...q)));if(ex)s.holes.push(new THREE.Path([[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>new THREE.Vector2((ex.i+u)*CELL,(ex.j+v)*CELL))));
    for(const h of L.pits){const q=new THREE.Path();q.absarc(h.x,h.z,h.r,0,6.2832,true);s.holes.push(q);const c=new THREE.Mesh(new THREE.CylinderGeometry(h.r,h.r,16,30,1,true),surface('conc','ceil',0x9a958a,{side:THREE.BackSide}));c.position.set(h.x,-8,h.z);c.receiveShadow=true;const u=c.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*1.5,u.getY(i)*4);group.add(c);put(I4,'rust',new THREE.TorusGeometry(h.r+.04,.035,8,36),h.x,.02,h.z,1,1,1,Math.PI/2)}
    const q=new THREE.ShapeGeometry(s,24);q.applyMatrix4(new THREE.Matrix4().set(1,0,0,0,0,0,1,0,0,1,0,0,0,0,0,1));{const ix=q.index.array;for(let i=0;i<ix.length;i+=3){const z=ix[i];ix[i]=ix[i+1];ix[i+1]=z}const u=q.attributes.uv,p=q.attributes.position,n=q.attributes.normal;for(let i=0;i<u.count;i++){u.setXY(i,p.getX(i)/FL,p.getZ(i)/FL);n.setXYZ(i,0,1,0)}}const m=new THREE.Mesh(q,floorM);m.receiveShadow=true;group.add(m)}
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(!g.inn[i][j])continue;const a=i*CELL,c=j*CELL,d=a+CELL,e=c+CELL,h=g.ch[i][j],q=CLM;
    if(!L.pits&&!(ex&&ex.i===i&&ex.j===j))fg.quad([a,0,e],[d,0,e],[d,0,c],[a,0,c],[0,1,0],[a/FL,e/FL],[d/FL,e/FL],[d/FL,c/FL],[a/FL,c/FL]);
    if(!g.sky[i][j])cg.quad([a,h,c],[d,h,c],[d,h,e],[a,h,e],[0,-1,0],[a/q,c/q],[d/q,c/q],[d/q,e/q],[a/q,e/q]);
    const nb=(x,z)=>inside(x,z)?g.ch[x][z]:0;let H;
    if((H=nb(i+1,j))>h)cg.quad([d,h,e],[d,h,c],[d,H,c],[d,H,e],[1,0,0],[e/q,h/q],[c/q,h/q],[c/q,H/q],[e/q,H/q]);if((H=nb(i-1,j))>h)cg.quad([a,h,c],[a,h,e],[a,H,e],[a,H,c],[-1,0,0],[c/q,h/q],[e/q,h/q],[e/q,H/q],[c/q,H/q]);
    if((H=nb(i,j+1))>h)cg.quad([a,h,e],[d,h,e],[d,H,e],[a,H,e],[0,0,1],[a/q,h/q],[d/q,h/q],[d/q,H/q],[a/q,H/q]);if((H=nb(i,j-1))>h)cg.quad([d,h,c],[a,h,c],[a,H,c],[d,H,c],[0,0,-1],[d/q,h/q],[a/q,h/q],[a/q,H/q],[d/q,H/q])}
  if(ex){ // steps going down into the dark
    const {i,j,a,b:c}=ex,x0=i*CELL,z0=j*CELL,q=Q_(conc),n=9;for(let k=0;k<n;k++){const u=k/n,v=(k+1)/n,y=-.24*(k+1);const X=a?(a>0?[x0+u*CELL,x0+v*CELL]:[x0+CELL-v*CELL,x0+CELL-u*CELL]):[x0,x0+CELL],Z=c?(c>0?[z0+u*CELL,z0+v*CELL]:[z0+CELL-v*CELL,z0+CELL-u*CELL]):[z0,z0+CELL];q.box(X[0],y-.4,Z[0],X[1],y,Z[1])}
    for(const [sx,sz,X,Z] of [['x',0,x0,z0],['x',0,x0+CELL,z0],['z',1,x0,z0],['z',1,x0,z0+CELL]])if(!sz)q.box(X-t,-3.4,Z,X+t,0,Z+CELL);else q.box(X,-3.4,Z-t,X+CELL,0,Z+t);
    const F=frame(i,j,-a,-c);const sg=new THREE.Mesh(PL,new THREE.MeshBasicMaterial({map:cvs(256,96,(x,w,h)=>{x.fillStyle='#160402';x.fillRect(0,0,w,h);x.fillStyle='#ff4a30';x.font='700 62px "Arial Narrow",Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('SORTIE',w/2,h/2+4)}),color:0x000000}));sg.applyMatrix4(frame(i-a,j-c,a,c).multiply(mtx(0,2.52,.05,.62,.23,1)));group.add(sg);L.exitSign=sg}
  /* ---- pipes, rubble, paper ---- */
  if(!def.noPipes)for(const ax of [1,0])for(let i=0;i<=N;i++)for(let j=0;j<N;j++){const at=k=>ax?g.wx[i][k]:g.wz[k][i];if(at(j)!==1)continue;const s=j;while(j+1<N&&at(j+1)===1)j++;const len=(j+1-s)*CELL;if(len<5||rand()<.4)continue;const m=(s+j+1)/2*CELL,mid=(s+j)>>1,k=(ax?inside(i,mid):inside(mid,i))?(ax?inside(i-1,mid):inside(mid,i-1))&&rand()<.5?-1:1:-1,H=ax?Hof(i-1,mid,1,0):Hof(mid,i-1,0,1);
    for(const [r,y,o] of [[.05,H-.16,t+.075],[.022,H-.3,t+.03]]){const X=ax?i*CELL+k*o:m,Z=ax?m:i*CELL+k*o;put(I4,'pipe',CYL,X,y,Z,r,len,r,ax?Math.PI/2:0,0,ax?0:Math.PI/2);if(r>.03)for(let q=-len/2+.7;q<len/2;q+=1.9)put(I4,'pipe',CYL,ax?X:X+q,y,ax?Z+q:Z,r*1.3,.05,r*1.3,ax?Math.PI/2:0,0,ax?0:Math.PI/2)}}
  const small=(x,z,r)=>L.uses.some(u=>u.item==='bolts'&&Math.hypot(u.p.x-x,u.p.z-z)<r); // nothing lies on top of what lies on the floor
  {const rg=new THREE.IcosahedronGeometry(1,1),rp=rg.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),s=.78+.35*Math.abs(Math.sin(x*5.1+y*3.3)*Math.cos(z*4.7+x));rp.setXYZ(i,x*s,y*s*.7,z*s)}rg.computeVertexNormals();
   const R=g.rects.filter(r=>inside(Math.floor((r[0]+r[2])/2/CELL),Math.floor((r[1]+r[3])/2/CELL))||true),n=700,rub=new THREE.InstancedMesh(rg,mat('rubble'),n),m4=new THREE.Matrix4();let c=0;while(c<n&&R.length){const r=R[Math.floor(rand(R.length))],al=r[2]-r[0]>r[3]-r[1],px=al?rand(r[0],r[2]):(rand()<.5?r[0]:r[2]),pz=al?(rand()<.5?r[1]:r[3]):rand(r[1],r[3]);for(let i=0;i<20&&c<n;i++){const a=rand(6.28),d=rand()**2*.6,s=rand(.006,.034)*(1.4-d),X=px+Math.cos(a)*d,Z=pz+Math.sin(a)*d,on=inside(Math.floor(X/CELL),Math.floor(Z/CELL))&&!small(X,Z,.3);m4.compose(V(X,on?s*.4:-90,Z),qE(rand(6),rand(6),rand(6)),V(s,s,s));rub.setMatrixAt(c++,m4)}}rub.castShadow=rub.receiveShadow=true;rub.frustumCulled=false;group.add(rub);
   const pg=new THREE.PlaneGeometry(.21,.297,4,4),pp=pg.attributes.position;for(let i=0;i<pp.count;i++)pp.setZ(i,.012*Math.sin(pp.getX(i)*17+pp.getY(i)*11));pg.computeVertexNormals();const np=def.paper??40,pap=new THREE.InstancedMesh(pg,mat('paper'),np);for(let i=0;i<np;i++){let X,Z,q=0;do{X=rand(SPAN);Z=rand(SPAN)}while((!inside(Math.floor(X/CELL),Math.floor(Z/CELL))||small(X,Z,.45)||kept.some(k=>hits([X-.12,Z-.12,X+.12,Z+.12],k.q)))&&q++<40);if(small(X,Z,.45))X=-9;m4.compose(V(X,.014,Z),qE(-Math.PI/2,0,rand(6.28)),V(1,1,1));pap.setMatrixAt(i,m4)}pap.receiveShadow=true;pap.frustumCulled=false;group.add(pap)}
  /* ---- ordinary things along the walls ---- */
  const pr=def.props||{};for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(inside(i,j)&&!g.blk[i][j])for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]]){if(edge(i,j,a,c)!==1||used.has(K_(i,j,a,c))||ex&&ex.i===i&&ex.j===j)continue;let r=rand();const h=g.ch[i][j],hang=(k,n=1)=>{for(let q=0;q<5;q++){const s=k==='lockers'?0:rand(-.4,.4);if(b.fitsWall(k,i,j,a,c,s,n)){k==='lockers'?b.lockers(i,j,a,c,n):b[k](i,j,a,c,s);return}}};
    if((r-=pr.door||0)<0){if(h>2.18)hang('door')}else if((r-=pr.chair||0)<0)b.seat(frame(i,j,a,c,rand(-.5,.5)),0,rand()<.4);else if((r-=pr.lock||0)<0)hang('lockers',2+Math.floor(rand(3)));else if((r-=pr.ext||0)<0)hang('ext');else if((r-=pr.chart||0)<0&&h>=3.1)hang('chart');else if((r-=pr.sign||0)<0)hang('sign')}
  for(let i=0;i<(pr.mask||0);i++){let x,z,q=0;do{x=rand(SPAN);z=rand(SPAN)}while(!b.fits([x-.2,z-.2,x+.2,z+.2])&&q++<60);if(q<60){b.keep([x-.2,z-.2,x+.2,z+.2]);b.mask(x,z)}}
  /* ---- lamps ---- */
  // the emergency lamps never went out: one over every way down, and more where the sign cannot reach
  if(ex)L.lamps.push({x:cc(ex.i-ex.a)+ex.a*.92,z:cc(ex.j-ex.b)+ex.b*.92,h:Math.min(g.ch[ex.i-ex.a][ex.j-ex.b],3),kind:3,red:true,color:0xff1a08,power:1.5,seed:0,v:0});else if(L.big)L.lamps.push({x:L.big.x,z:L.big.z-.75,h:5.2,kind:3,red:true,color:0xff1a08,power:1.6,seed:0,v:0});
  if(def.sealed)L.lamps.forEach((l,k)=>{if(k%2&&!l.red)Object.assign(l,{kind:3,red:true,color:0xff1a08,power:1.3})});
  for(const l of L.lamps){const m=l.mat=new THREE.MeshStandardMaterial({color:0x222222,emissive:l.color,emissiveIntensity:0});if(l.red){const o=new THREE.Mesh(new THREE.SphereGeometry(.075,16,10),m),y=l.h-.13;o.position.set(l.x,y,l.z);group.add(o);put(I4,'steel',CYL,l.x,l.h-.03,l.z,.1,.06,.1);for(const y1 of [y+.03,y-.04])put(I4,'steel',new THREE.TorusGeometry(.1,.005,5,18),l.x,y1,l.z,1,1,1,Math.PI/2);for(let k=0;k<4;k++)put(I4,'steel',CYL,l.x+Math.cos(k*1.571)*.1,y-.01,l.z+Math.sin(k*1.571)*.1,.005,.2,.005);if(g.ch[Math.min(N-1,Math.floor(l.x/CELL))][Math.min(N-1,Math.floor(l.z/CELL))]>l.h+.05)b.pipe(l.x,l.h,l.z,l.x,Math.min(24,g.ch[Math.min(N-1,Math.floor(l.x/CELL))][Math.min(N-1,Math.floor(l.z/CELL))]),l.z,.014)}
    else if(l.bell){put(I4,'lock',new THREE.CylinderGeometry(.05,.24,.2,24,1,true),l.x,l.h-.1,l.z,1,1,1);b.pipe(l.x,l.h,l.z,l.x,g.ch[Math.floor(l.x/CELL)][Math.floor(l.z/CELL)],l.z,.012);const o=new THREE.Mesh(new THREE.SphereGeometry(.06,14,10),m);o.position.set(l.x,l.h-.17,l.z);group.add(o)}
    else{const X=l.along!==0,o=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.1,8),m);o.rotation[X?'z':'x']=Math.PI/2;o.position.set(l.x,l.h-.1,l.z);group.add(o);put(I4,'pipe',BOX,l.x,l.h-.03,l.z,X?1.25:.16,.05,X?.16:1.25)}}
  /* ---- everything into as few meshes as possible ---- */
  const sd=[wallM,floorM,ceilM];
  for(const [m,q] of quads)if(!q.empty){const o=new THREE.Mesh(q.build(),m);o.castShadow=m!==floorM;o.receiveShadow=true;group.add(o)}
  for(const [m,q] of bags){const o=new THREE.Mesh(q.build(),m);o.castShadow=!m.transparent;o.receiveShadow=true;o.frustumCulled=false;group.add(o)}
  if(!shards.empty){const o=new THREE.Mesh(shards.build(),mat('glass'));o.frustumCulled=false;o.renderOrder=3;group.add(o)}
  if(def.water){const w=new THREE.Mesh(new THREE.PlaneGeometry(SPAN,SPAN),waterMat());w.rotation.x=-Math.PI/2;w.position.set(SPAN/2,def.water,SPAN/2);w.receiveShadow=true;w.renderOrder=2;group.add(w)}
  finishGrid();L.leave=yaw=>leaveMarks(def,L,yaw,{frame,mtx,used,std,empty});LV.layer.set(.35,Math.max(.85,(Math.min(def.giH||def.h||3.2,9)-.7)/3));LV.haze=def.haze??1;LV.sky=def.sky??.05;Object.assign(LV.alb,def.alb||{wall:[.21,.195,.155],low:[.082,.112,.092],floor:[.105,.1,.09],ceil:[.15,.14,.115]});
  return L}
let water=null;const wT={value:0};
export const tickWater=t=>{wT.value=t%1000};
function waterMat(){if(water)return water;water=new THREE.MeshPhysicalMaterial({color:0x0c1512,roughness:.04,metalness:0,transparent:true,opacity:.8,specularIntensity:1,ior:1.33});
  water.onBeforeCompile=s=>{s.uniforms.uW=wT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uW;\n'+NOISE+'float wv(vec2 p){return fbm(p*.013+uW*.0021,vec2(60.),4)*.6+vn(p*1.7+vec2(uW*.5,-uW*.3),vec2(997.))*.25+vn(p*5.-vec2(uW*.6,uW*.4),vec2(997.))*.08;}').replace('#include <normal_fragment_maps>',`{vec2 e=vec2(.03,0.);float h0=wv(vWP.xz),hx=wv(vWP.xz+e),hz=wv(vWP.xz+e.yx);vec3 wn=normalize(vec3((h0-hx)*1.5,1.,(h0-hz)*1.5));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`).replace('#include <map_fragment>','#include <map_fragment>\n{float sc=smoothstep(.52,.66,fbm(vWP.xz*.03,vec2(12.),5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.08,.045),sc*.8);diffuseColor.a=mix(diffuseColor.a,.97,sc);}')};
  return gi(water,'water')}
/** Slides the gate up and out of the way. */
export function openGate(){const q=g.gate;if(!q||g.gateOpen)return;g.gateOpen=true;g.fences.splice(g.fences.indexOf(q.rect),1);buildNav();if(L.exitSign)L.exitSign.material.color.setScalar(1.6)}
export function tickGate(dt){const q=g.gate;if(q&&g.gateOpen&&q.y<q.lh-.15){q.y=Math.min(q.lh-.15,q.y+dt*.9);q.mesh.position.y=q.y+(q.y<q.lh-.2?rand(-.004,.004):0)}}

/** Can the floor be finished as it was built? Every job, locker and the gate itself must be within reach on foot. */
export function floorOK(){const f=walkFrom({x:cc(L.start[0]),z:cc(L.start[1])}),near=(p,r)=>{const q=nearest(p);return !!q&&Math.hypot(q.x-p.x,q.z-p.z)<r&&f(q)<900};
  for(const u of L.uses)if(!near(u.stand||u.p,u.stand?.75:1.5))return false;for(const h of L.hides)if(!near(h.out,.75))return false;const e=L.exit;return !e||near({x:cc(e.i-(e.a||0)),z:cc(e.j-(e.b||0))},1.2)}
