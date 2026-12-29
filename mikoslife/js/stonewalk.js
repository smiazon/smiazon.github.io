// ============================================================================
//  MIKO - the stone walk by the tugboat (2026-12-28, the owner: "a path thats very nice made out of large stones for the floor that leads all the
//  way ... from the bridge down to the plaza, and have a brick wall fence seperating the tracks from this road, and have trees in the path making
//  it look classy and have like 3 benches to eat").
//
//  From the foot of the Rue Mill bridge along the quay, past the tug, to the little square by Bota Bota where The Alchemist is read (events.js,
//  market): six metres wide, level across, large stones with an edge of dark granite. It follows the ways the map already has there, no new route.
//  At its far end it splits: east round to the square's open side, on the square's own level, and straight on to the head of its wide steps.
//  Trees every eight metres in square pits near the park's edge, three benches and the lamps between them, a low brick wall along the old spur.
//  paths.js levels and draws the walk like every other path (its own finish); this file holds the plan of it and what stands along it.
//  ?stone=0 leaves it all out.
// ============================================================================
const hyp=Math.hypot,clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const WK={on:!(typeof location!=='undefined'&&/[?&](stone|paths)=0\b/.test(location.search)),half:3,roads:[],pits:[],seats:[],lamps:[],wall:[],stat:{}};if(typeof window!=='undefined')window.__stonewalk=WK;
/* the middle line of the walk, z to x: from the bridge's foot, along the inner edge of the quay's coping, to the lock house */
const C=[[935,316.9],[922,318.1],[905,319.6],[890,320.9],[876,322.3],[866,323.2],[850,324.5],[800,328.63],[760,331.43],[710,334.73],[703,334.95],[692,334.55],[677,334.0],[663,333.7],[600,333.7]];
export function midX(z){for(let i=0;i+1<C.length;i++){const [a,x]=C[i],[b,y]=C[i+1];if(z>=b){const t=clamp((a-z)/(a-b),0,1);return x+(y-x)*t;}}return C[C.length-1][1];}
const ZE=649,XE=363.35,XB=333.7,ZT=616.2,STEP=8.07,Z0=790.4;/* the way east, the way down the square's open side, the way to the steps, their end; the trees' spacing, laid out so that every path that joins comes in between two trees */
const near=(p,x,z,r=0.7)=>Math.abs(p[0]-x)<r&&Math.abs(p[1]-z)<r;

/* the plan: called by paths.js before the paths are laid out. The map's own lines there keep their ends and their walkers; they move over to the clear side of the
   trees and are no longer drawn. Gives back the ways that lie under the stone. */
export function planWalk(roads,prep){const under=new Set();if(!WK.on)return under;const P=r=>r.pts||r.p||[];
  const way=(a,b)=>roads.find(r=>{const q=P(r);if(q.length<2||r.veh)return false;const s=q[0],e=q[q.length-1];return near(s,...a)&&near(e,...b)||near(s,...b)&&near(e,...a);});
  const B=way([337.3,652.7],[319.8,871.2]),B2=roads.find(r=>!r.veh&&r.sf==='wood'&&P(r).length>2&&P(r)[0][0]>315&&P(r).every(q=>q[0]<336&&q[1]>765&&q[1]<880)&&P(r).some(q=>q[1]>850)&&P(r).some(q=>q[1]<790)),D=way([337.3,652.7],[360.8,639.2]),E=way([360.8,639.2],[362.6,617.2]),F=roads.find(r=>!r.veh&&near(P(r)[0]||[0,0],363.2,660.7)&&P(r).some(q=>near(q,365.4,622.7,1)));
  if(!B||!D||!E){WK.on=false;console.warn('[stonewalk] the map changed there: left out',!!B,!!D,!!E);return under;}
  const mv=new Map(),k=p=>Math.round(p[0]*5)+','+Math.round(p[1]*5),lane=z=>+(midX(z)+0.9).toFixed(2);
  for(const q of P(B))mv.set(k(q),[lane(q[1]),q[1]]);
  const to=(x,z,X,Z)=>{for(const r of roads)for(const q of P(r))if(near(q,x,z,0.25))mv.set(k(q),[X,Z]);};
  to(360.8,639.2,XE,639.2);to(362.6,617.2,XE,617.2);to(338.3,641.1,XB+1.4,641.1);to(331.1,640.7,XB+0.3,640.7);for(const r of roads){const q=P(r);if(q.some(p=>near(p,333.4,609.6))&&q.some(p=>near(p,331.1,640.7)))for(const p of q)if(p[1]>612&&p[1]<640)to(p[0],p[1],XB+0.3,p[1]);}
  const ch=new Set();for(const r of roads){let n=0;const O=P(r).map(q=>{const m=mv.get(k(q));if(m){n++;return m.slice();}return q;});if(n){r.pts=r.p=O;ch.add(r);}}
  const put=(r,f)=>{if(!r)return;r.pts=r.p=P(r).map((q,i,a)=>i===0||i===a.length-1?q:f(q));ch.add(r);under.add(r);};
  put(B,q=>q);put(D,q=>[clamp(q[0],336,361),ZE+0.4]);put(E,q=>[XE,q[1]]);if(B2){put(B2,q=>q[1]>868?q:[midX(q[1])+2,q[1]]);}if(F){put(F,q=>q[1]>652?q:[Math.min(q[0],XE+1),q[1]]);under.delete(F);}
  for(const r of ch)if(prep)prep(r);
  const add=(pts,o)=>{const r={k:'footway',n:'',w:WK.half*2,sw:0,b:0,veh:false,sf:'stone',s:0,cob:0,pts,p:pts,sk:1,fin:0,skw:WK.half*2,stone:1,ext:[0,0],...o};if(prep)prep(r);r.sw=0;r.sk=1;WK.roads.push(r);return r;};
  add(C.filter(q=>q[0]>664).map(q=>[q[1],q[0]]).concat([[XB,663],[XB,ZE]]),{ext:[0,WK.half]});
  add([[XB,ZE],[XE,ZE]],{ext:[WK.half,WK.half]});
  add([[XE,ZE],[XE,ZT]],{ext:[WK.half,0],Y:(x,z)=>z<637?-2.69:NaN});/* (level with the square's floor, shorefix.js SQ) */
  add([[XB,ZE],[XB,ZT]],{ext:[WK.half,0],Y:(x,z)=>z<638?-1.87:NaN});/* (two centimetres under the first of the wide steps) */
  /* what stands along it, one row a metre in from the park's edge: a tree at every step, a bench or a lamp half way between two */
  const at=(z,o)=>{const x=midX(z),dx=midX(z-1)-midX(z+1),l=hyp(dx,2);/* (o: across, minus is the park's side) */return {x:x+o*2/l,z:z+o*dx/l,tx:dx/l,tz:-2/l};};
  for(let i=-17;i<=17;i++){const z=Z0+(i+0.5)*STEP;if(z>878&&z<896||z>925||z<655)continue;WK.pits.push(at(z,-1.95));}
  for(const i of [7,1,-5])WK.seats.push(at(Z0+i*STEP,-2.05));
  for(const i of [14,8,5,2,-1,-4,-7,-10,-16])WK.lamps.push(at(Z0+i*STEP,-2.2));
  WK.under=[...under];WK.stat={trees:WK.pits.length,seats:WK.seats.length,metres:Math.round(WK.roads.reduce((s,r)=>s+(r.L||0),0))};return under;}

/* how far a spot is from the stone (minus inside) */
export function walkGap(x,z){let d=99;for(const r of WK.roads)for(const g of r.seg||[]){const px=x-g.ax,pz=z-g.az,u=clamp(px*g.tx+pz*g.tz,0,g.l);d=Math.min(d,hyp(px-g.tx*u,pz-g.tz*u)-WK.half);}return d;}
/* the wide steps down to the square keep their own ground */
export const onSteps=(x,z)=>WK.on&&x>336.9&&x<341.6&&z>615.4&&z<636.6;

/* the floor beside it, before it is drawn: the odd strip of paving left between the park's path and the stone is lawn again, and the wedge of lawn by the round tower is
   paved like the place it cuts into */
export function walkFloor({MASK,CL,COB,at,own,M,GRASS,soft}){if(!WK.on)return;let a=0,b=0;const like=at(332.5,870.5);
  for(let z=703;z<868;z++)for(let x=Math.floor(midX(z)-10);x<midX(z)-3.2;x++){const k=at(x+0.5,z+0.5);if(MASK[k]!==M.WALK||own.has(k)||soft.has(CL[k]))continue;MASK[k]=M.PARK;COB[k]=CL[k]=GRASS;a++;}
  if(MASK[like]===M.WALK&&!soft.has(CL[like]))for(let z=867;z<875;z++)for(let x=Math.ceil(midX(z)+2.5);x<336;x++){const k=at(x+0.5,z+0.5);if(MASK[k]!==M.PARK&&MASK[k]!==M.FREE&&!own.has(k)||MASK[k]===M.WATER)continue;MASK[k]=M.WALK;COB[k]=COB[like];CL[k]=CL[like];own.delete(k);b++;}
  /* (the head of the wide steps and the strip by the sculptures' forecourt: one straight edge each, no stray cells) */
  const set=(x0,x1,z0,z1,like)=>{let n=0;if(like&&(MASK[like]!==M.WALK||soft.has(CL[like])))return 0;for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){const k=at(x+0.5,z+0.5);if(own.has(k)||MASK[k]!==M.WALK&&MASK[k]!==M.PARK&&MASK[k]!==M.FREE||walkGap(x+0.5,z+0.5)<-0.2)continue;MASK[k]=like?M.WALK:M.PARK;COB[k]=like?COB[like]:GRASS;CL[k]=like?CL[like]:GRASS;n++;}return n;};
  const sq=at(345.5,640.5),fc=at(345.5,656.5);WK.stat.edge=[set(337,360,638,643,sq),set(337,360,643,646,0),set(336,342,652,663,fc)];
  WK.stat.lawn=a;WK.stat.paved=b;}
/* the corner by the round tower: the low quay stops four metres short of the high one, with bare ground between them that hung over the water. The high quay's line runs on down to the
   low one (world.js planQuays: its line before the heights are read, its height after) */
const TW={};
export function towerLine(Q){if(!WK.on)return;const end=(x,z)=>q=>{const s=q.segs[q.segs.length-1];return !q.closed&&hyp(s.bx-x,s.bz-z)<0.8;},st=(x,z)=>q=>!q.closed&&hyp(q.segs[0].ax-x,q.segs[0].az-z)<0.8;
  const hi=Q.find(end(339.3,870.5)),lo=Q.find(st(335,870)),west=Q.find(st(327.8,866.7));if(!hi||!lo||!west){console.warn('[stonewalk] the quays by the tower changed',!!hi,!!lo,!!west);return;}
  const a=hi.segs[hi.segs.length-1],b=lo.segs[0],dx=b.ax-a.bx,dz=b.az-a.bz,L=hyp(dx,dz);if(L>6||L<1)return;hi.segs.push({...a,ax:a.bx,az:a.bz,bx:b.ax,bz:b.az,L,tx:dx/L,tz:dz/L,nx:-dz/L,nz:dx/L});TW.on=hi.tw=lo.tw=west.tw=true;}
export function towerTops(Q,at){if(!TW.on)return;const mix=(a,b,t)=>a+(b-a)*clamp(t,0,1),y0=-0.67,yc=-0.86;let n=0;
  for(const q of Q)for(let i=0;i<q.T.length;i++){const [x,z]=at(q,i),v=q.T[i];if(x>326&&x<329.4&&z>857.9&&z<866.9)q.T[i]=mix(yc,v,(866.4-z)/8.4);else if(x>327&&x<335.3&&z>865.2&&z<870.3)q.T[i]=mix(yc,y0,(x-328)/7);else if(x>=335.3&&x<342.6&&z>869.5&&z<871)q.T[i]=mix(y0,v,(x-335)/7.5);else continue;n++;}WK.stat.tower=n;}

/* the finish, for paths.js: the walk's pieces (8) and the pits (16), after the other paths */
export function walkPieces(S,id){if(!WK.on)return id;for(const r of WK.roads){id++;const n=r.seg.length;r.seg.forEach((g,i)=>{const a=i===0?r.ext[0]:0,b=i===n-1?r.ext[1]:0,L=g.l+a+b,m=Math.max(1,Math.ceil(L/12));for(let k=0;k<m;k++){const u0=-a+L*k/m,u1=-a+L*(k+1)/m;S.push([g.ax+g.tx*u0,g.az+g.tz*u0,g.ax+g.tx*u1,g.az+g.tz*u1,g.s0+u0+10,WK.half,(i===0&&k===0?1:0)+(i===n-1&&k===m-1?2:0)+8,id]);}});}
  return id;}
export function pitPieces(S,id){if(!WK.on)return;for(const p of WK.pits)S.push([p.x-p.tx*0.75,p.z-p.tz*0.75,p.x+p.tx*0.75,p.z+p.tz*0.75,0,0.75,3+16,id+1]);}
/* the stones themselves: courses 1.15 m deep laid square to the quay, stones a metre and a half to two metres and a quarter wide, no two joints in line; an edge of dark granite; the pits */
export const WALK_GLSL=`
void stoneAt(vec2 w,float fw,float dS,float sS,float dP){float cS=1.0-smoothstep(-fw,fw,dS);if(cS<=0.0)return;
 float nr=1.0-smoothstep(7.0,38.0,length(vViewPosition)),far=min(1.0,0.012/fw);
 float al=w.y*0.9973-w.x*0.0739,ac=w.x*0.9973+w.y*0.0739;float co=floor(al/1.15),fy=al-co*1.15,wd=1.5+0.375*floor(ptH(vec2(co,3.7))*2.99);
 float ax=ac+ptH(vec2(co,9.1))*2.0,ci=floor(ax/wd),fx=ax-ci*wd,e=min(min(fx,wd-fx),min(fy,1.15-fy)),tn=ptH(vec2(co,ci+17.0)),tw=ptH(vec2(ci+5.0,co+31.0));
 float n1=ptN(w*0.7),n2=ptN(w*3.1+tn*40.0),n3=ptN(w*17.0),n4=ptN(w*61.0);
 vec3 c=mix(vec3(0.335,0.318,0.288),vec3(0.300,0.302,0.306),step(0.62,tw))*(0.83+0.34*tn);
 float bd=smoothstep(-0.46-fw,-0.46+fw,dS);if(bd>0.0){float bs=sS/1.9,bi=floor(bs),bf=(bs-bi)*1.9;vec3 b=vec3(0.176,0.174,0.172)*(0.88+0.24*ptH(vec2(bi,4.4)));float be=min(min(bf,1.9-bf),min(-dS,dS+0.46));c=mix(c,b,bd);e=mix(e,min(e,be),0.0);e=bd>0.5?be:min(e,-0.46-dS);}else e=min(e,-0.46-dS);
 c*=(0.93+0.14*n2)*(0.97+0.06*n1)*(1.0+((n3-0.5)*0.13+(n4-0.5)*0.12)*nr);
 float jt=1.0-smoothstep(0.006,0.006+fw,e);c*=1.0-0.62*jt*far;c*=1.0+0.10*(1.0-smoothstep(0.012,0.05,abs(e-0.03)))*nr;/* (the joint, and the worn edge that catches the light) */
 if(dP<0.0){float r=smoothstep(-0.15-fw,-0.15+fw,dP);vec3 so=vec3(0.060,0.044,0.031)*(0.7+0.6*n3)*(0.8+0.4*n4);so*=1.0-0.45*smoothstep(-0.30,-0.15,dP);c=mix(so,vec3(0.43,0.42,0.40)*(0.93+0.14*n3),r);c*=1.0-0.5*(1.0-smoothstep(0.0,0.006+fw,-dP))*far;}
 ptCol=mix(ptCol,c,cS);ptCov=max(ptCov,cS);}
`;

/* ---------------------------------------------------------------- what stands there. After the trees are final, before they are drawn */
export function dressWalk({TREES,OFS,addObb,queryCols,bench,lamp,anchor,THREE}){if(!WK.on)return;const kill=(x,z)=>{for(const c of queryCols(x,z,0.6))if(c.hx<=0.4&&c.hz<=0.4&&hyp(c.cx-x,c.cz-z)<0.3){c.top=-1e9;c.bottom=-1e9-1;}};
  let gone=0;const keep=TREES.filter(t=>{if(walkGap(t.x,t.z)>0.7&&!WK.pits.some(p=>hyp(p.x-t.x,p.z-t.z)<4.2))return true;if(t.z<600||t.z>940)return true;kill(t.x,t.z);gone++;return false;});TREES.length=0;for(const t of keep)TREES.push(t);
  WK.pits.forEach((p,i)=>{const y=OFS(p.x,p.z),h=7.4+((i*7)%5)*0.16;TREES.push({x:p.x,y,z:p.z,h,r:2.5,t:0,rk:0,lush:true,lit:i%2===0,c:new THREE.Color().setHSL(0.27,0.44,0.15)});addObb(p.x,p.z,0.2,0.2,0,3,-1);});
  /* the bench looks over the walk to the water; its back is to the park. (bench: world.js, the same bench, seat and place to sit as every other) */
  let ns=0,nl=0;for(const s of WK.seats){const ry=Math.atan2(-s.tz,s.tx);anchor(OFS(s.x,s.z));if(bench(s.x,s.z,ry))ns++;anchor(null);}
  for(const s of WK.lamps){const ry=Math.atan2(-s.tz,s.tx);anchor(OFS(s.x,s.z));if(lamp(s.x,s.z,ry)!==false)nl++;anchor(null);}
  Object.assign(WK.stat,{gone,benches:ns,lampPosts:nl});}

/* the brick wall between the old spur and the walk: panels of brick between piers, a stone cap, level from pier to pier; open where the path crosses the rails */
const OPEN=[[801.2,1.9]];
export function planWall(T){if(!WK.on||!T)return;const P=T.P,L=[];/* the spur's line, set over 3.4 m to the walk's side */
  const Q=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=hyp(b[0]-a[0],b[1]-a[1])||1,s=(b[1]-a[1])/l>0?1:-1;return [p[0]+s*(b[1]-a[1])/l*3.4,p[1]-s*(b[0]-a[0])/l*3.4];}).sort((a,b)=>a[1]-b[1]);
  Q.unshift([Q[0][0]+0.25,Q[0][1]-3]);Q.push([Q[Q.length-1][0]-0.25,Q[Q.length-1][1]+3]);
  const xAt=z=>{for(let i=0;i+1<Q.length;i++)if(z<=Q[i+1][1]){const t=(z-Q[i][1])/(Q[i+1][1]-Q[i][1]||1);return Q[i][0]+(Q[i+1][0]-Q[i][0])*t;}return Q[Q.length-1][0];};
  let a=Q[0][1];const runs=[];for(const [z,h] of OPEN){runs.push([a,z-h]);a=z+h;}runs.push([a,Q[Q.length-1][1]]);
  for(const [z0,z1] of runs){const n=Math.max(1,Math.round((z1-z0)/4.4)),R=[];for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n;R.push([xAt(z),z]);}WK.wall.push(R);}}
export const wallGap=(x,z)=>{let d=99;for(const R of WK.wall)for(let i=0;i+1<R.length;i++){const [ax,az]=R[i],[bx,bz]=R[i+1],dx=bx-ax,dz=bz-az,u=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,hyp(x-ax-dx*u,z-az-dz*u));}return d;};
export function buildWall({surf,brick,props,BOXB,mat,OFS,addObb,anchor}){if(!WK.on||!WK.wall.length)return;const W=surf(),H=1.02,hw=0.17,tint=[1.12,1.04,0.98],CAP=0x85817a;let m=0,np=0;
  /* four faces of a box in brick, half a metre of picture to a metre of wall */
  const box=(x,z,tx,tz,hl,h2,y0,y1,ends)=>{const nx=tz,nz=-tx,c=(u,v,y)=>[x+tx*u+nx*v,y,z+tz*u+nz*v],k=x*0.37+z*0.21;for(const s of [1,-1]){W.quad(c(-hl,s*h2,y0),c(hl,s*h2,y0),c(hl,s*h2,y1),c(-hl,s*h2,y1),[k-hl/2,y0/2],[k+hl/2,y0/2],[k+hl/2,y1/2],[k-hl/2,y1/2],[nx*s,0,nz*s],tint);if(ends)W.quad(c(s*hl,-h2,y0),c(s*hl,h2,y0),c(s*hl,h2,y1),c(s*hl,-h2,y1),[k-h2/2,y0/2],[k+h2/2,y0/2],[k+h2/2,y1/2],[k-h2/2,y1/2],[tx*s,0,tz*s],tint);}};
  for(const R of WK.wall){const G=[];for(let i=0;i+1<R.length;i++){const [ax,az]=R[i],[bx,bz]=R[i+1];let hi=-1e9,lo=1e9;for(let u=0;u<=1.001;u+=0.125)for(const o of [-0.5,0,0.5]){const y=OFS(ax+(bx-ax)*u+o,az+(bz-az)*u);hi=Math.max(hi,y);lo=Math.min(lo,y);}G.push([hi,lo]);}
    for(let i=0;i+1<R.length;i++){const [ax,az]=R[i],[bx,bz]=R[i+1],l=hyp(bx-ax,bz-az),tx=(bx-ax)/l,tz=(bz-az)/l,ry=Math.atan2(tx,tz),x=(ax+bx)/2,z=(az+bz)/2,[hi,lo]=G[i],top=hi+H;box(x,z,tx,tz,l/2,hw,lo-0.35,top,false);anchor(0);
      props.add(BOXB,mat(x,top,z,0,ry,0,hw*2+0.12,0.075,l-0.3),CAP);addObb(x,z,hw+0.05,l/2,ry,top+0.08,lo-1);anchor(null);m+=l;}
    for(let i=0;i<R.length;i++){const [x,z]=R[i],a=R[Math.max(0,i-1)],b=R[Math.min(R.length-1,i+1)],l=hyp(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,ry=Math.atan2(tx,tz),g=[G[i-1],G[i]].filter(Boolean),top=Math.max(...g.map(q=>q[0]))+H+0.16,lo=Math.min(...g.map(q=>q[1]))-0.35;box(x,z,tx,tz,0.25,0.25,lo,top,true);anchor(0);
      props.add(BOXB,mat(x,top,z,0,ry,0,0.62,0.09,0.62),CAP);props.add(BOXB,mat(x,top+0.09,z,0,ry,0,0.44,0.05,0.44),CAP);addObb(x,z,0.26,0.26,ry,top+0.14,lo);anchor(null);np++;}}
  const me=W.mesh(brick);if(me){me.name='stoneWalkWall';me.receiveShadow=true;me.castShadow=true;}Object.assign(WK.stat,{wall:Math.round(m),piers:np});}
