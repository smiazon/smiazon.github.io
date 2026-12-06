// ============================================================================
//  MIKO — the little park at Rue McGill and Place d'Youville (2026-12-06, the owner: "add more trees in the park and make it look better
//  and more detailed please. make the pathway more detailed and add floor lights plus benches that are aligned to the side walks").
//  The lawn between the two arms of Place d'Youville, from the McGill corner to the fire station (OSM park "Place d'Youville", x 6..88,
//  z 411..517). Its two rows of mapped lindens stay; here: a second, looser planting of mixed trees in the lawn, the gravel path laid
//  in granite setts with a granite edge, a paved roundel where the paths meet (a planted bed in the middle), two cross paths to the
//  sidewalks, beds of shrubs and stones at both ends, benches in rows along both sidewalks on small paved pads, and in-ground uplights
//  along the paths and at the trees' feet that come on with the street lamps (daytime.js TOD.lampK).
//  Draws: the paving (one mesh), the lenses (one), the light washes (one, not on the low tier). Granite edges, curbs, beds, rocks go
//  into world.js's props batch; trees into TREES (realtrees.js), benches, bins, shrubs into MODEL_LIST: no draws of their own.
// ============================================================================
import {THREE,scene,TERR} from './core.js';
import {TOD} from './daytime.js';
import {Q} from './quality.js';

const hyp=Math.hypot,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hs=(x,z,k=0)=>{const s=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return s-Math.floor(s);};/* (a fixed die per spot: the same park every load) */
/* the map's lines (data/oldport.json): the central gravel path, the two sidewalks along the lawn, the junction where the path to Rue Normand leaves */
const PATH=[[17.5,510.4],[44.7,466.4],[47.9,462.4],[52.0,457.1],[78.0,416.9],[78.3,416.4]];
const SWW=[[8.2,505.9],[7.3,503.3],[7.6,500.8],[22.3,477.5],[39.1,450.7],[53.5,428.6],[63.1,412.4]];/* the west sidewalk (Place d'Youville's west arm) */
const SWE=[[29.6,516.2],[32.6,513.8],[41.6,499.8],[55.6,477.6],[59.1,472.1],[83.6,433.6],[88.2,426.2]];/* the east one */
const RC=[47.9,462.4],RR=4.6,RB=1.9;/* the roundel: centre, outer radius, the bed inside */
export const YPARK={trees:0,benches:0,lights:0,draws:0,ms:0,meshes:[]};

// nearest point on a polyline: [distance, x, z, tangent x, tangent z, s along]
function proj(L,x,z){let bd=1e9,o=null,s0=0;for(let i=0;i<L.length-1;i++){const [ax,az]=L[i],[bx,bz]=L[i+1],l=hyp(bx-ax,bz-az)||1e-6,tx=(bx-ax)/l,tz=(bz-az)/l,u=clamp((x-ax)*tx+(z-az)*tz,0,l),px=ax+tx*u,pz=az+tz*u,d=hyp(x-px,z-pz);
    if(d<bd){bd=d;o=[d,px,pz,tx,tz,s0+u];}s0+=l;}return o;}
function along(L,s){for(let i=0;i<L.length-1;i++){const [ax,az]=L[i],[bx,bz]=L[i+1],l=hyp(bx-ax,bz-az);if(s<=l||i===L.length-2){const t=clamp(s/l,0,1);return [ax+(bx-ax)*t,az+(bz-az)*t,(bx-ax)/l,(bz-az)/l];}s-=l;}return null;}
const lenOf=L=>{let s=0;for(let i=0;i<L.length-1;i++)s+=hyp(L[i+1][0]-L[i][0],L[i+1][1]-L[i][1]);return s;};

// the setts: running courses of grey and rose-grey granite (Stanstead), 0.5 × 0.25 m, a 2 m tile
let TEX=null;function settTex(){if(TEX)return TEX;const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#2e2b28';g.fillRect(0,0,N,N);
  const pw=N/4,ph=N/8;for(let j=0;j<8;j++){const off=(j%2)*pw/2;for(let i=-1;i<5;i++){const x=i*pw+off,y=j*ph,r=hs(i,j,1),rose=r<0.25,L=44+hs(i,j,2)*18;
      g.fillStyle=rose?`hsl(12,14%,${L-2}%)`:`hsl(${36+hs(i,j,3)*14},${5+hs(i,j,4)*6}%,${L}%)`;g.fillRect(x+2.5,y+2.5,pw-5,ph-5);
      for(let k=0;k<18;k++){const v=hs(i*31+k,j,5);g.fillStyle=v<0.5?'rgba(30,28,26,0.28)':'rgba(255,250,240,0.22)';g.fillRect(x+2+hs(i,j*7+k,6)*(pw-5),y+2+hs(i*3+k,j,7)*(ph-5),1.4,1.4);}/* (the grain) */
      g.fillStyle='rgba(255,255,255,0.10)';g.fillRect(x+1.5,y+1.5,pw-3,1.2);g.fillStyle='rgba(0,0,0,0.16)';g.fillRect(x+1.5,y+ph-2.7,pw-3,1.2);}}/* (each sett's worn top edge, its shadowed foot) */
  TEX=new THREE.CanvasTexture(c);TEX.wrapS=TEX.wrapT=THREE.RepeatWrapping;TEX.colorSpace=THREE.SRGBColorSpace;TEX.anisotropy=4;return TEX;}

/* W: world.js's own helpers and lists (the build is half-way: the batches not built yet, the trees not final) */
export function youvillePark(W){const t0=performance.now();const {D,TREES,POSTS,SPOTS,MODEL_LIST,OFS,maskAt,M,props,mat,BOXB,CYLB,SPH0,addObb,place,pushRoad}=W;
  const park=(D.areas||[]).find(a=>a.k==='park'&&a.n==="Place d'Youville"&&a.p&&a.p.some(q=>Math.abs(q[0]-45)<45&&Math.abs(q[1]-465)<60));if(!park)return YPARK;
  const ta=TERR.anchor;TERR.anchor=null;
  const lawn=(x,z)=>maskAt(x,z)===M.PARK;
  // ---- the paths: the central one cut at the roundel, the old spur to Rue Normand and a new one to the west sidewalk, straight
  const dE=[59.1-RC[0],472.1-RC[1]],wDir=proj(PATH,RC[0],RC[1]);
  const nx=-wDir[4],nz=wDir[3];/* (across the central path; east is + here) */const sgn=(nx*dE[0]+nz*dE[1])>0?1:-1;
  let west=null;{const ex=-sgn*nx,ez=-sgn*nz;for(let t=RR;t<30;t+=0.25){const x=RC[0]+ex*t,z=RC[1]+ez*t,p=proj(SWW,x,z);if(p[0]<1.15){west=[x,z];break;}}}
  const SEG=[{L:[[17.5,510.4],[44.7,466.4],RC],w:3.0},{L:[RC,[52.0,457.1],[78.0,416.9],[78.3,416.4]],w:3.0},{L:[RC,[51.6,465.3],[52.0,467.7],[59.1,472.1]],w:2.6}];if(west)SEG.push({L:[RC,west],w:2.6});
  for(const S of SEG){/* cut back to the roundel's rim (it lays its own setts) */if(S.L[0]===RC){const [x,z]=S.L[1],l=hyp(x-RC[0],z-RC[1]);S.L[0]=[RC[0]+(x-RC[0])/l*(RR-0.3),RC[1]+(z-RC[1])/l*(RR-0.3)];}
    if(S.L[S.L.length-1]===RC){const [x,z]=S.L[S.L.length-2],l=hyp(x-RC[0],z-RC[1]);S.L[S.L.length-1]=[RC[0]+(x-RC[0])/l*(RR-0.3),RC[1]+(z-RC[1])/l*(RR-0.3)];}}
  const onPath=(x,z,m=0)=>{if(hyp(x-RC[0],z-RC[1])<RR+m)return true;for(const S of SEG){const p=proj(S.L,x,z);if(p[0]<S.w/2+m)return true;}return false;};
  /* the walkers' way through the park (society.js and the walkers know only PED_ROADS): the whole central path as part of the square */
  if(pushRoad){pushRoad(PATH.map(q=>q.slice()),{w:3,k:'pedestrian'},"Place d'Youville");if(west)pushRoad([[west[0],west[1]],RC.slice(),[59.1,472.1]],{w:2.6,k:'pedestrian'},"Place d'Youville");}

  // ---- the paving mesh: strips along the paths (uv in metres / 2, courses across), the roundel in rings, the benches' pads
  const P=[],UV=[],C=[],I=[];const Y=(x,z,dy)=>OFS(x,z)+dy;
  const vtx=(x,z,dy,u,v)=>{const n=hs(Math.floor(x*0.7),Math.floor(z*0.7),9),k=0.9+n*0.14+hs(x,z,8)*0.04;P.push(x,Y(x,z,dy),z);UV.push(u,v);C.push(k*(n<0.3?1.02:0.99),k,k*(n<0.3?0.97:1.0));return P.length/3-1;};
  const quad=(a,b,c,d)=>I.push(a,b,c,a,c,d),quadR=(a,b,c,d)=>I.push(a,c,b,a,d,c);/* (R: the strips and rings run the other way round: faces up) */
  const strip=(L,w,dy=0.035)=>{const len=lenOf(L),n=Math.max(1,Math.ceil(len/0.8)),A=5;let prev=null;
    for(let i=0;i<=n;i++){const s=len*i/n,q=along(L,s);if(!q)break;const [x,z,tx,tz]=q;const row=[];for(let j=0;j<A;j++){const f=j/(A-1)-0.5;row.push(vtx(x-tz*f*w,z+tx*f*w,dy,(f*w+w/2)/2,s/2));}
      if(prev)for(let j=0;j<A-1;j++)quadR(prev[j],row[j],row[j+1],prev[j+1]);prev=row;}};
  const pad=(x,z,tx,tz,a0,a1,b0,b1,dy=0.03)=>{/* a rectangle in the frame (t along, n across = (-tz, tx)) */const row=b=>[a0,(a0+a1)/2,a1].map(a=>vtx(x+tx*a-tz*b,z+tz*a+tx*b,dy,(a-a0)/2,(b-b0)/2));const r0=row(b0),r1=row((b0+b1)/2),r2=row(b1);
    for(const [p,q] of [[r0,r1],[r1,r2]])for(let j=0;j<2;j++)quad(p[j],q[j],q[j+1],p[j+1]);};
  for(const S of SEG)strip(S.L,S.w);
  {const NA=40,rings=[RB,RB+0.9,RB+1.8,RR+0.05];let prev=null;for(const r of rings){const row=[];for(let a=0;a<=NA;a++){const t=a/NA*Math.PI*2;row.push(vtx(RC[0]+Math.cos(t)*r,RC[1]+Math.sin(t)*r,0.045,t*RR/2,r/2));}
      if(prev)for(let a=0;a<NA;a++)quadR(prev[a],row[a],row[a+1],prev[a+1]);prev=row;}}

  // ---- granite: an edge each side of every path, a ring round the roundel and its bed, stones at the lawn's kerb
  const GR=[0x5f5b56,0x56524d,0x666159,0x5a5650];/* (darker than it looks: the lighter greys read as white lines in the looks) */const gcol=(x,z)=>GR[Math.floor(hs(x,z,3)*GR.length)];
  for(const S of SEG){const len=lenOf(S.L);for(let s=0.5;s<len-0.3;s+=1.0){const q=along(S.L,s);if(!q)continue;const [x,z,tx,tz]=q,ry=Math.atan2(tx,tz);
      for(const sd of [-1,1]){const ex=x-tz*sd*(S.w/2+0.07),ez=z+tx*sd*(S.w/2+0.07);if(hyp(ex-RC[0],ez-RC[1])<RR+0.15)continue;if(SEG.some(o=>o!==S&&proj(o.L,ex,ez)[0]<o.w/2+0.1))continue;props.add(BOXB,mat(ex,-0.03,ez,0,ry,0,0.16,0.1,0.98),gcol(ex,ez));}}}
  {const ring=(r,w,h,col,gap)=>{const n=Math.ceil(Math.PI*2*r/0.9);for(let i=0;i<n;i++){const t=(i+0.5)/n*Math.PI*2,x=RC[0]+Math.cos(t)*r,z=RC[1]+Math.sin(t)*r;if(gap&&gap(x,z))continue;props.add(BOXB,mat(x,-0.03,z,0,-t,0,w,h,Math.PI*2*r/n-0.03),col||gcol(x,z));}};
    ring(RR+0.08,0.16,0.1,null,(x,z)=>SEG.some(S=>proj(S.L,x,z)[0]<S.w/2+0.05));ring(RB-0.06,0.2,0.24);
    props.add(CYLB,mat(RC[0],-0.02,RC[1],0,0.2,0,RB-0.15,0.2,RB-0.15),0x3b2c22);}/* the bed's raised rim and its dark mulch */

  // ---- benches along both sidewalks, facing into the park, each on a pad of setts that meets the walk; a bin by every other one
  const BEN=[],D0=2.05;let nb=0;/* (a bench's centre from the sidewalk's middle) */const treeNear=(x,z,r)=>TREES.some(t=>Math.abs(t.x-x)<r&&Math.abs(t.z-z)<r&&hyp(t.x-x,t.z-z)<r),postNear=(x,z,r)=>POSTS.some(p=>Math.abs(p[0]-x)<r&&Math.abs(p[1]-z)<r);
  for(const SW of [SWW,SWE]){const len=lenOf(SW);let k=0;for(let s=7;s<len-6;s+=8.5){let best=null;
      for(const ds of [0,1.2,-1.2,2.4,-2.4]){const q=along(SW,s+ds);if(!q)continue;const [x0,z0,tx,tz]=q;const c=proj(PATH,x0,z0);const ix=c[1]-x0,iz=c[2]-z0,il=hyp(ix,iz)||1;let inx=ix/il,inz=iz/il;const dt=inx*tx+inz*tz;inx-=tx*dt;inz-=tz*dt;const nl=hyp(inx,inz)||1;inx/=nl;inz/=nl;
        if(c[0]<9)continue;/* (too narrow here: the park's tapering ends) */const x=x0+inx*D0,z=z0+inz*D0;
        if(!lawn(x,z)||!lawn(x+inx*1.4,z+inz*1.4)||onPath(x,z,2.2)||treeNear(x,z,1.7)||postNear(x,z,1.4)||BEN.some(b=>hyp(b[0]-x,b[1]-z)<5))continue;best=[x,z,inx,inz,tx,tz,x0,z0];break;}
      if(!best)continue;const [x,z,inx,inz,tx,tz,x0,z0]=best,by=Math.atan2(inx,inz);
      if(!place('street_bench',x,0,z,by,0.8))continue;addObb(x,z,0.95,0.28,by,0.48,-1);SPOTS.idle.push([x+inx*0.7,z+inz*0.7]);BEN.push([x,z,inx,inz,tx,tz]);nb++;
      /* the pad: from the sidewalk's edge (1.1 m out) to 0.9 m in front of the seat, a little wider than the bench */
      {const a0=-1.3,a1=1.3,ox=x0+inx*1.0,oz=z0+inz*1.0,lx=-tz,lz=tx,sg=(lx*inx+lz*inz)>0?1:-1;pad(ox,oz,tx,tz,a0,a1,0,sg*(D0-1.0+0.95),0.03);
        for(const a of [a0-0.07,a1+0.07]){const gx=ox+tx*a+lx*sg*(D0-0.05)/2,gz=oz+tz*a+lz*sg*(D0-0.05)/2;props.add(BOXB,mat(gx,-0.03,gz,0,Math.atan2(inx,inz),0,0.14,0.1,D0+0.0),gcol(gx,gz));}
        {const gx=ox+lx*sg*(D0+0.02),gz=oz+lz*sg*(D0+0.02);props.add(BOXB,mat(gx,-0.03,gz,0,Math.atan2(tx,tz),0,0.14,0.1,a1-a0+0.28),gcol(gx,gz));}}
      if(k++%2===0){const bx=x+tx*1.55+inx*0.05,bz=z+tz*1.55+inz*0.05;if(place('trash_can',bx,0,bz,by,0.9))addObb(bx,bz,0.3,0.3,0,0.9,-1);}}}
  /* on the roundel between the paths, facing its bed */
  for(const t of [0,1,2,3,4,5,6,7].map(i=>i/8*Math.PI*2+0.2)){const x=RC[0]+Math.cos(t)*(RR-0.75),z=RC[1]+Math.sin(t)*(RR-0.75);if(SEG.some(S=>proj(S.L,x,z)[0]<S.w/2+1.3)||BEN.some(b=>hyp(b[0]-x,b[1]-z)<3.5))continue;
    const inx=RC[0]-x,inz=RC[1]-z,l=hyp(inx,inz),by=Math.atan2(inx/l,inz/l);if(!place('street_bench',x,0,z,by,0.8))continue;addObb(x,z,0.95,0.28,by,0.48,-1);SPOTS.idle.push([x+inx/l*0.7,z+inz/l*0.7]);BEN.push([x,z,inx/l,inz/l,0,0]);nb++;}
  /* (the hedges or bushes buildParks set along the lawn's edge: none in front of a bench) */
  for(let i=MODEL_LIST.length-1;i>=0;i--){const m=MODEL_LIST[i];if(!/^bush|^flower_plant|ground_shrub/.test(m.k))continue;if(BEN.some(b=>hyp(b[0]-m.x,b[1]-m.z)<2.2)||onPath(m.x,m.z,0.6))MODEL_LIST.splice(i,1);}

  // ---- more trees: a looser second planting in the lawn either side of the path, big and small, kept off the paths, the benches and the walks
  let nt=0;const TC=()=>new THREE.Color().setHSL(0.2+hs(nt,7,1)*0.13,0.38+hs(nt,7,2)*0.18,0.11+hs(nt,7,3)*0.07);
  const plant=(x,z,h,r,lush)=>{const t={x,y:OFS(x,z),z,h,r,t:0,c:TC()};if(lush){t.lush=true;}TREES.push(t);addObb(x,z,0.25,0.25,0,3,-1);nt++;return t;};
  {const len=lenOf(PATH);for(const sd of [-1,1])for(let s=6+(sd>0?0:3.6);s<len-5;s+=7.2){const q=along(PATH,s);if(!q)continue;const [px,pz,tx,tz]=q,lx=-tz*sd,lz=tx*sd;
      const SW=(lx*nx+lz*nz)*sgn>0?SWE:SWW;let hw=0;for(let d=2;d<20;d+=0.5){if(proj(SW,px+lx*d,pz+lz*d)[0]<1.2){hw=d;break;}}if(hw<7.5)continue;
      const f=0.45+hs(s,sd,4)*0.15,d=2.6+(hw-1.2-2.6-2.4)*f,j=(hs(s,sd,5)-0.5)*1.6,x=px+lx*d+tx*j,z=pz+lz*d+tz*j;
      if(!lawn(x,z)||onPath(x,z,1.6)||treeNear(x,z,4.6)||postNear(x,z,1.6)||BEN.some(b=>hyp(b[0]-x,b[1]-z)<2.6)||proj(SW,x,z)[0]<3.2)continue;
      const small=hs(s,sd,6)<0.35;small?plant(x,z,3.8+hs(s,sd,7)*1.4,1.6+hs(s,sd,8)*0.6):plant(x,z,6+hs(s,sd,7)*4.5,2.4+hs(s,sd,8)*1.2,hs(s,sd,9)<0.4);
      /* its foot in a ring of mulch */props.add(CYLB,mat(x,-0.03,z,0,hs(x,z,1),0,0.85,0.06,0.85),0x3d2e24);}}
  {/* the roundel's bed: a small flowering tree, shrubs and flowers round it */plant(RC[0]+0.2,RC[1]-0.1,4.6,1.9,true);
    for(let i=0;i<7;i++){const t=i/7*Math.PI*2+0.4,r=1.05+hs(i,3,1)*0.35,x=RC[0]+Math.cos(t)*r,z=RC[1]+Math.sin(t)*r;place(i%2?'bush_full_a':'flower_plant_b',x,0.12,z,t,i%2?0.75:2.2);}}

  // ---- the ends: a bed of shrubs, grasses and a few stones in the McGill point and the fire station point, in a granite edge
  const beds=[];for(const [s,sz] of [[9,4.2],[lenOf(PATH)-12,3.4]]){const q=along(PATH,s);if(!q)continue;const [px,pz,tx,tz]=q;
    for(const sd of [-1,1]){const lx=-tz*sd,lz=tx*sd,cx=px+lx*(1.5+0.6+sz*0.55),cz=pz+lz*(1.5+0.6+sz*0.55);if(!lawn(cx,cz))continue;beds.push([cx,cz,sz*0.5,tx,tz]);
      /* an oval of mulch along the path, edged in granite */const ry=Math.atan2(tx,tz);props.add(CYLB,mat(cx,-0.03,cz,0,ry,0,1.25,0.07,sz*0.5),0x3a2b21);
      const NE=16;for(let i=0;i<NE;i++){const a=(i+0.5)/NE*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a),u=ca*1.3,v=sa*(sz*0.5+0.05),
        wx=cx-tz*u+tx*v,wz=cz+tx*u+tz*v,dU=-sa*1.3,dV=ca*(sz*0.5+0.05),dx=-tz*dU+tx*dV,dz=tx*dU+tz*dV;props.add(BOXB,mat(wx,-0.03,wz,0,Math.atan2(dx,dz),0,0.14,0.12,hyp(dx,dz)*Math.PI*2/NE+0.04),gcol(wx,wz));}
      for(let i=0;i<5;i++){const u=(hs(s,i,sd)-0.5)*1.6,v=(hs(i,s,sd+3)-0.5)*sz*0.75,x=cx-tz*u+tx*v,z=cz+tx*u+tz*v;place(['bush_full_b','bush_full_c','ground_shrub','flower_plant_a','flower_plant_c'][i],x,0,z,hs(x,z,2)*6.3,[0.9,0.8,1.8,2.2,2.2][i]);}
      for(let i=0;i<3;i++){const u=(hs(i,s,sd+7)-0.5)*1.4,v=(i-1)*sz*0.28,x=cx-tz*u+tx*v,z=cz+tx*u+tz*v,r=0.28+hs(x,z,4)*0.3;props.add(SPH0,mat(x,r*0.25,z,hs(x,z,5)*3,hs(x,z,6)*3,0,r*1.3,r*0.75,r),[0x6e6a63,0x7a756c,0x5f5c57][i]);addObb(x,z,r,r,0,r,-1);}}}

  // ---- in-ground lights: along the paths' edges, round the roundel, in front of each bench, at every tree's foot in the park (a lens, a warm pool,
  //      and at the trees a soft cone up the trunk). Lit with the street lamps; by day a dull steel ring and glass
  const LP=[],LC=[],LI=[],WP=[],WC=[],WI=[];let nl=0;const warm=new THREE.Color(1.0,0.78,0.5);
  const lens=(x,z)=>{const y=OFS(x,z)+0.05,b=LP.length/3,N=10;LP.push(x,y,z);LC.push(1,0.9,0.7);for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;LP.push(x+Math.cos(a)*0.095,y,z+Math.sin(a)*0.095);LC.push(warm.r,warm.g,warm.b);}
    for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;LP.push(x+Math.cos(a)*0.15,y-0.005,z+Math.sin(a)*0.15);LC.push(0.16,0.16,0.17);}
    for(let i=0;i<N;i++){LI.push(b,b+1+i+1,b+1+i);const o=b+1,r=b+N+2;LI.push(o+i,o+i+1,r+i+1,o+i,r+i+1,r+i);}nl++;};
  const pool=(x,z,r,k)=>{if(Q.low)return;const y=OFS(x,z)+0.06,b=WP.length/3,N=14;WP.push(x,y,z);WC.push(warm.r*k,warm.g*k,warm.b*k);for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;WP.push(x+Math.cos(a)*r,OFS(x+Math.cos(a)*r,z+Math.sin(a)*r)+0.06,z+Math.sin(a)*r);WC.push(0,0,0);}for(let i=0;i<N;i++)WI.push(b,b+i+2,b+i+1);};
  const cone=(x,z,h,r,k)=>{if(Q.low)return;const y=OFS(x,z)+0.05,b=WP.length/3,N=10;for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;WP.push(x+Math.cos(a)*0.12,y,z+Math.sin(a)*0.12);WC.push(warm.r*k,warm.g*k,warm.b*k);WP.push(x+Math.cos(a)*r,y+h,z+Math.sin(a)*r);WC.push(0,0,0);}
    for(let i=0;i<N;i++){const a=b+i*2;WI.push(a,a+1,a+3,a,a+3,a+2);}};
  for(const S of SEG){const len=lenOf(S.L);let side=1;for(let s=1.8;s<len-0.8;s+=5.5){const q=along(S.L,s);if(!q)continue;const [x,z,tx,tz]=q;side=-side;const lx=x-tz*side*(S.w/2-0.28),lz=z+tx*side*(S.w/2-0.28);if(hyp(lx-RC[0],lz-RC[1])<RR+0.5)continue;lens(lx,lz);pool(lx,lz,1.5,0.32);}}
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2+0.31,x=RC[0]+Math.cos(a)*(RB+0.35),z=RC[1]+Math.sin(a)*(RB+0.35);lens(x,z);pool(x,z,1.2,0.26);}
  for(const b of BEN){const x=b[0]+b[2]*0.95,z=b[1]+b[3]*0.95;if(b[4]===0&&b[5]===0)continue;lens(x,z);pool(x,z,1.3,0.28);}
  {const poly=park.p,pip=(x,z)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,az]=poly[i],[bx,bz]=poly[j];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c;}return c;};
    for(const t of TREES){if(Math.abs(t.x-48)>45||Math.abs(t.z-463)>58||!pip(t.x,t.z)||t.t!==0)continue;const c=proj(PATH,t.x,t.z),dx=c[1]-t.x,dz=c[2]-t.z,l=hyp(dx,dz)||1,x=t.x+dx/l*0.7,z=t.z+dz/l*0.7;if(onPath(x,z,0.1))continue;
      lens(x,z);pool(x,z,1.2,0.24);cone(x,z,Math.min(4.6,t.h*0.55),Math.min(1.5,(t.r||2)*0.5),0.16);}}

  // ---- the three meshes
  const mk=(pos,col,idx,uv)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g;};
  {const g=mk(P,C,I,UV);g.computeVertexNormals();const m=new THREE.MeshLambertMaterial({map:settTex(),vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});const me=new THREE.Mesh(g,m);me.name='ypark-paving';me.matrixAutoUpdate=false;scene.add(me);YPARK.meshes.push(me);}
  const day=new THREE.Color(0.32,0.31,0.3);
  {const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),me=new THREE.Mesh(mk(LP,LC,LI),m);me.name='ypark-lenses';me.matrixAutoUpdate=false;
    me.onBeforeRender=()=>{const k=TOD.lampK;m.color.setRGB(day.r+(1.6-day.r)*k,day.g+(1.6-day.g)*k,day.b+(1.6-day.b)*k);};scene.add(me);YPARK.meshes.push(me);}
  if(WP.length){const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),me=new THREE.Mesh(mk(WP,WC,WI),m);me.name='ypark-glow';me.matrixAutoUpdate=false;me.renderOrder=2;
    me.onBeforeRender=()=>{m.color.setScalar(TOD.lampK);};scene.add(me);YPARK.meshes.push(me);}
  TERR.anchor=ta;Object.assign(YPARK,{trees:nt,benches:nb,lights:nl,draws:YPARK.meshes.length,ms:Math.round(performance.now()-t0)});
  console.info("[ypark] the McGill end of Place d'Youville:",nt,'trees,',nb,'benches,',nl,'floor lights,',YPARK.meshes.length,'meshes,',YPARK.ms,'ms');return YPARK;}
