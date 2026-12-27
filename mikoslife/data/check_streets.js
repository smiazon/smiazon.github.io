// ============================================================================
//  check_streets: the built town held against the real records on disk, street by street (2026-12-22, the owner: "refine the streets to
//  make it match irl 1:1 old port streets").
//
//  How to run: start the game (python3 serve.py), then in the browser console:
//      const C=await import('/data/check_streets.js'); const R=await C.run(); console.log(C.text(R));
//  Nothing is changed: it only reads. It fetches its own fresh copies of
//      data/vmtl.json      City of Montréal: sidewalk, island and roadway outlines, street centre lines with their one-way flag, quays, rails, steps
//      data/vmtl_dem.bin   City of Montréal: the ground, 1 m, tenths of a metre
//      data/oldport.json   OpenStreetMap: street surfaces, one-way, buildings with heights, trees, lamps, benches, crossings, steps, bollards;
//                          Mapillary: hydrants, lights, crossings, covers and grates seen in the street photos
//      data/streets_real.json  OpenStreetMap: every mapped crossing and how it is painted, tactile plates (data/streets_real.py)
//      data/realdata.json  City of Montréal: public trees, hydrants, furniture; BIXI stations
//  and measures what the game really drew or stands on (the traced kerb lines, the ground's surface map, the final trees and posts).
//
//  Per street (every 4 m along the centre line, junctions left out):
//      line   the driven centre line against the City's (m)
//      kerb   each kerb against the City's roadway outline (m, mean of the sizes of the errors)
//      width  roadway width, drawn less surveyed (m, median)
//      walk   sidewalk width, drawn less surveyed (m, median)
//      surf   share of the street in its real paving (setts, pavers, asphalt, concrete)
//      way    one-way direction agrees with the City's
//  Per named square with a mapped paving: the share of its open ground drawn in it.
//      level  ground height against the survey (m, mean of the sizes), and slope along the street (percent points)
// ============================================================================
const PI=Math.PI,hyp=Math.hypot,clamp=(x,a,b)=>x<a?a:x>b?b:x;
const med=a=>{if(!a.length)return NaN;const s=a.slice().sort((x,y)=>x-y);return s[s.length>>1];};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN;
const pct=(a,f)=>{if(!a.length)return NaN;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*f))];};
const r2=x=>Number.isFinite(x)?Math.round(x*100)/100:null;
const inRing=(R,x,z)=>{let c=false;for(let i=0,j=R.length-1;i<R.length;j=i++){const a=R[i],b=R[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
// polygons (rings: outline then holes) by 16 m cell
function polyIndex(list,C=16){const G=new Map();for(const P of list){const R=P[0];if(!R||R.length<3)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of R){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    const e={P,x0,x1,z0,z1};for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=i*65536+j;let a=G.get(k);if(!a)G.set(k,a=[]);a.push(e);}}
  return (x,z)=>{for(const e of G.get(Math.floor(x/C)*65536+Math.floor(z/C))||[]){if(x<e.x0||x>e.x1||z<e.z0||z>e.z1||!inRing(e.P[0],x,z))continue;let h=false;for(let i=1;i<e.P.length;i++)if(inRing(e.P[i],x,z)){h=true;break;}if(!h)return true;}return false;};}
// segments by 8 m cell
function segIndex(C=8){const G=new Map();return {add(ax,az,bx,bz,o){const L=hyp(bx-ax,bz-az),n=Math.max(1,Math.ceil(L/(C/2)));let lk=null;const e=[ax,az,bx,bz,o];for(let i=0;i<=n;i++){const k=Math.floor((ax+(bx-ax)*i/n)/C)*65536+Math.floor((az+(bz-az)*i/n)/C);if(k===lk)continue;lk=k;let a=G.get(k);if(!a)G.set(k,a=[]);if(a[a.length-1]!==e)a.push(e);}},
  near(x,z,r,fn){const s=new Set();for(let i=Math.floor((x-r)/C);i<=Math.floor((x+r)/C);i++)for(let j=Math.floor((z-r)/C);j<=Math.floor((z+r)/C);j++)for(const e of G.get(i*65536+j)||[])if(!s.has(e)){s.add(e);fn(e);}},
  dist(x,z,r,ok){let bd=1e9,b=null;this.near(x,z,r,e=>{if(ok&&!ok(e))return;const dx=e[2]-e[0],dz=e[3]-e[1],l2=dx*dx+dz*dz||1e-9,f=clamp(((x-e[0])*dx+(z-e[1])*dz)/l2,0,1),d=hyp(e[0]+dx*f-x,e[1]+dz*f-z);if(d<bd){bd=d;b=e;}});return [bd,b];},
  ray(x,z,dx,dz,max){let best=-1;const s=new Set();for(let t=0;t<=max+C;t+=C*0.75){const cx=Math.floor((x+dx*t)/C),cz=Math.floor((z+dz*t)/C);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const e of G.get((cx+i)*65536+cz+j)||[]){if(s.has(e))continue;s.add(e);const ex=e[2]-e[0],ez=e[3]-e[1],den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;const qx=e[0]-x,qz=e[1]-z,tt=(qx*ez-qz*ex)/den,uu=(qx*dz-qz*dx)/den;if(tt>0.05&&tt<=max&&uu>=-0.002&&uu<=1.002&&(best<0||tt<best))best=tt;}}return best;}};}
const SURF=sf=>/^(sett|cobblestone|unhewn_cobblestone)$/.test(sf)?'setts':/^(paving_stones|granite|stone|bricks?)$/.test(sf)?'pavers':sf==='asphalt'?'asphalt':/^(concrete|concrete:plates|paved)$/.test(sf)?'concrete':/^(gravel|fine_gravel|compacted|dirt|ground|unpaved)$/.test(sf)?'gravel':sf==='wood'?'wood':'';
const GAME=['lot','asphalt','concrete','setts','pavers','gravel','wood','grass','mulch','rubber','concrete','setts','setts','pavers','pavers'];/* the ground's surface ids (world.js SF) */
const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/^(rue|place|boulevard|avenue|cote|ruelle|promenade|chemin|autoroute|quai|square)\s+/,'').replace(/^(de la|de l'|du|des|de|d')\s*/,'').replace(/[^a-z0-9]/g,'');

export async function run(o={}){const t0=performance.now();
  const W=await import('/js/world.js'),MO=await import('/js/models.js');const {AUDIT,terrainAt,heightAt,OFS,maskAt,M,inPlay,DOORREG}=W;
  const J=async f=>(await fetch('/data/'+f)).json();const [V,D,R,SR]=await Promise.all([J('vmtl.json'),J('oldport.json'),J('realdata.json'),J('streets_real.json').catch(()=>null)]);
  const DEM=new Int16Array(await (await fetch('/data/'+V.dem.file)).arrayBuffer()),dm=V.dem;
  const dem=(x,z)=>{const i=Math.round(x-dm.x0),j=Math.round(z-dm.z0);if(i<0||j<0||i>=dm.w||j>=dm.h)return NaN;const v=DEM[j*dm.w+i];return v>-32768?v/10:NaN;};
  const g=AUDIT.grid(),GX=g.X0,GZ=g.Z0,mi=(x,z)=>{const i=Math.floor(x-GX),j=Math.floor(z-GZ);return i<0||j<0||i>=g.GW||j>=g.GH?-1:j*g.GW+i;};
  const cob=(x,z)=>{const k=mi(x,z);return k<0?-1:g.COB[k];};
  const polys=l=>(l||[]).filter(p=>p.k==='poly').map(p=>p.p);
  const inRoad=polyIndex(polys(V.chaussee)),inWalk=polyIndex(polys(V.trottoir)),inIsle=polyIndex(polys(V.ilot));
  const KB=segIndex();for(const P of AUDIT.kerbLines||[])for(let i=0;i+3<P.length;i+=2)KB.add(P[i],P[i+1],P[i+2],P[i+3]);
  for(const R of AUDIT.islands||[])for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length];KB.add(a[0],a[1],b[0],b[1]);}/* (the thin separators are built from their own outlines) */
  const GB=segIndex(16);for(const q of V.geobase)if(q.k==='line')for(let i=0;i+1<q.p.length;i++)GB.add(q.p[i][0],q.p[i][1],q.p[i+1][0],q.p[i+1][1],{n:norm(q.nom_voie),way:q.sens_cir});
  // ---------------------------------------------------------------- streets
  const VEH=new Set(['trunk','trunk_link','primary','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified','living_street','pedestrian','service']);
  const RAW=segIndex(16);for(const r of D.roads)if(VEH.has(r.k)&&r.p)for(let i=0;i+1<r.p.length;i++)RAW.add(r.p[i][0],r.p[i][1],r.p[i+1][0],r.p[i+1][1],r);
  const node=new Map();for(const r of AUDIT.roads())if(VEH.has(r.k)&&r.k!=='service'&&r.pts){for(const p of [r.pts[0],r.pts[r.pts.length-1]]){const k=Math.round(p[0])+','+Math.round(p[1]);node.set(k,(node.get(k)||0)+1);}}
  const JN=[];for(const [k,n] of node)if(n>2)JN.push(k.split(',').map(Number));
  const S=new Map(),st=n=>{let s=S.get(n);if(!s)S.set(n,s={n,len:0,line:[],kl:[],w:[],wr:[],wb:[],sw:[],ks:[],sf:0,sfn:0,want:{},got:{},way:0,wayn:0,lev:[],gr:[],spots:[]});return s;};
  for(const r of AUDIT.roads()){if(!r.n||!VEH.has(r.k)||r.k==='service'||!r.seg||r.b||r.bridge)continue;const s=st(r.n);
    let acc=0,lastH=null;for(const q of r.seg){for(let t=2-acc%4;t<q.l;t+=4){if(t<0)continue;const x=q.ax+q.tx*t,z=q.az+q.tz*t;if(!inPlay(x,z))continue;s.len+=4;
        const [cd,ce]=GB.dist(x,z,16,e=>e[4].n===norm(r.n.replace(/ (Est|Ouest)$/,'')));if(ce&&cd<16)s.line.push(cd);
        // paving
        const [rd,re]=RAW.dist(x,z,8,e=>e[4].n===r.n&&!!SURF(e[4].sf||''));if(re&&rd<6){const want=SURF(re[4].sf),got=GAME[cob(x,z)]||'lot';s.sfn++;s.want[want]=(s.want[want]||0)+1;s.got[got]=(s.got[got]||0)+1;if(want===got||(want==='concrete'&&got==='asphalt'))s.sf++;}
        // one-way
        if(ce&&r.k!=='pedestrian'){const w=ce[4].way,dir=((ce[2]-ce[0])*q.tx+(ce[3]-ce[1])*q.tz)>=0?1:-1;s.wayn++;const mine=r.o?(r.o<0?-1:1):0;if((w===0)===(mine===0)&&(w===0||w*dir===mine))s.way++;}
        // the ground
        const d0=dem(x,z),h0=OFS(x,z);if(Number.isFinite(d0)){s.lev.push(Math.abs(h0-d0));const e8=W.roadAt(r,Math.min(r.L,acc+t+8)),run=Math.min(r.L,acc+t+8)-acc-t,xa=e8.x,za=e8.z,d1=dem(xa,za);if(run>5&&Number.isFinite(d1))s.gr.push(Math.abs((OFS(xa,za)-h0)-(d1-d0))/run*100);}
        // kerbs: only away from junctions, where the City has roadway under the centre line
        if(r.k==='pedestrian'||JN.some(p=>hyp(p[0]-x,p[1]-z)<14)||!inRoad(x,z))continue;const nx=-q.tz,nz=q.tx;const real=[],got=[];
        for(const sd of [1,-1]){let e=0;while(e<16&&inRoad(x+nx*sd*(e+0.1),z+nz*sd*(e+0.1)))e+=0.1;real.push(e<16?e:NaN);const b=KB.ray(x,z,nx*sd,nz*sd,16);got.push(b>0?b:NaN);}
        for(let i=0;i<2;i++){const e=got[i]-real[i];if(Number.isFinite(e)&&Math.abs(e)<6){s.kl.push(Math.abs(e));s.ks.push(e);
            // the sidewalk behind this kerb: real, from the City's outline; drawn, from the kerb to the first cell that is not pavement
            const sd=i?-1:1;let a=real[i]+0.15,w=0;while(w<14&&(inWalk(x+nx*sd*(a+w),z+nz*sd*(a+w))))w+=0.1;let c=0;const b0=got[i]+0.15;while(c<14&&maskAt(x+nx*sd*(b0+c),z+nz*sd*(b0+c))===M.WALK)c+=0.1;if(w>0.5&&w<13&&c<13&&c>0.2)s.sw.push(c-w);if(Math.abs(e)>1.2)s.spots.push([Math.round(x),Math.round(z),r2(e)]);}}
        if(Number.isFinite(real[0]+real[1]+got[0]+got[1])){const wr=real[0]+real[1],wb=got[0]+got[1];if(Math.abs(wb-wr)<8){s.w.push(wb-wr);s.wr.push(wr);s.wb.push(wb);}}}
      acc+=q.l;}}
  const streets=[...S.values()].filter(s=>s.len>=24).map(s=>{const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k+' '+Math.round(n*100/Math.max(1,Object.values(o).reduce((a,b)=>a+b,0)))+'%').slice(0,2).join(', ');
    const q={street:s.n,m:s.len,line:r2(mean(s.line)),kerb:r2(mean(s.kl)),kerb95:r2(pct(s.kl,0.95)),real_w:r2(med(s.wr)),drawn_w:r2(med(s.wb)),width:r2(med(s.w)),walk:r2(med(s.sw)),surf:s.sfn?Math.round(s.sf*100/s.sfn):null,real_surf:top(s.want),drawn_surf:top(s.got),way:s.wayn?Math.round(s.way*100/s.wayn):null,level:r2(mean(s.lev)),slope:r2(mean(s.gr)),spots:s.spots.slice(0,8)};
    q.score=r2((q.kerb||0)*2+Math.abs(q.width||0)+Math.abs(q.walk||0)*0.5+(q.surf===null?0:(100-q.surf)/25)+(q.way===null?0:(100-q.way)/50)+(q.level||0)*2+(q.line||0)*0.5);return q;}).sort((a,b)=>b.score-a.score);
  const all=[...S.values()],cat=k=>all.flatMap(s=>s[k]),sum=k=>all.reduce((a,s)=>a+s[k],0);
  const total={streets:streets.length,metres:Math.round(sum('len')),line:r2(mean(cat('line'))),kerb_mean:r2(mean(cat('kl'))),kerb_95:r2(pct(cat('kl'),0.95)),kerb_bias:r2(mean(cat('ks'))),width_mean_error:r2(mean(cat('w').map(Math.abs))),width_bias:r2(mean(cat('w'))),walk_median:r2(med(cat('sw').map(Math.abs))),walk_bias:r2(mean(cat('sw'))),right_surface:r2(sum('sf')*100/Math.max(1,sum('sfn'))),one_way_right:r2(sum('way')*100/Math.max(1,sum('wayn'))),level_mean:r2(mean(cat('lev'))),level_95:r2(pct(cat('lev'),0.95)),slope_mean:r2(mean(cat('gr')))};
  // ---------------------------------------------------------------- squares: every open metre of a named square in its own paving (a street's centre line misses the rest of it)
  const squares=[];{const L=(SR&&SR.sq||[]).map(q=>({n:q.n,sf:q.sf,p:q.p})).concat(D.areas.filter(a=>a.k==='plaza'&&a.n&&SURF(a.sf||'')).map(a=>({n:a.n,sf:a.sf,p:a.p})));
    for(const q of L){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of q.p){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}const want=SURF(q.sf),c={};let n=0,ok=0;
      for(let z=Math.floor(z0)+0.5;z<z1;z++)for(let x=Math.floor(x0)+0.5;x<x1;x++){if(!inRing(q.p,x,z)||!inPlay(x,z))continue;const m=maskAt(x,z);if(m!==M.WALK&&m!==M.FREE)continue;const s=GAME[cob(x,z)]||'lot';n++;c[s]=(c[s]||0)+1;if(s===want)ok++;}
      if(n>50&&!squares.some(s=>s.square===q.n&&s.m2===n))squares.push({square:q.n,m2:n,real:want,right:Math.round(ok*1000/n)/10,drawn:c});}}
  // ---------------------------------------------------------------- buildings
  const B={n:0,foot:[],at:[],h:[],worst:[]};{const area=P=>{let A=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];A+=a[0]*c[1]-c[0]*a[1];}return Math.abs(A)/2;},mid=P=>{let x=0,z=0;for(const p of P){x+=p[0];z+=p[1];}return [x/P.length,z/P.length];};
    /* (two buildings can share an id in the map: they are paired by where they stand) */
    const RB=D.buildings.filter(b=>b.p&&b.p.length>2).map(b=>({b,c:mid(b.p),a:area(b.p)}));
    for(const b of AUDIT.BLD||[]){if(!b.p||b.skip||b.dupe||b.p.length<3)continue;const c=mid(b.p);if(!inPlay(c[0],c[1])&&!inPlay(c[0]+15,c[1])&&!inPlay(c[0]-15,c[1])&&!inPlay(c[0],c[1]+15)&&!inPlay(c[0],c[1]-15))continue;let r=null,bd=4;for(const q of RB){const d=hyp(q.c[0]-c[0],q.c[1]-c[1]);if(d<bd){bd=d;r=q;}}if(!r||r.a<30)continue;
      B.n++;B.at.push(bd);B.foot.push(Math.abs(area(b.p)-r.a)/r.a*100);const want=r.b.h3||r.b.mh||r.b.h||0,hs=[];if(AUDIT.roofHAt){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of b.p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}const sx=Math.max(1,(x1-x0)/12),sz=Math.max(1,(z1-z0)/12);for(let x=x0+sx/2;x<x1;x+=sx)for(let z=z0+sz/2;z<z1;z+=sz)if(inRing(b.p,x,z)){const h=AUDIT.roofHAt(x,z);if(h>0)hs.push(h);}}const H=hs.length>3?pct(hs,0.9):0;if(want>0&&H>0&&H<300){B.h.push(Math.abs(H-want));if(Math.abs(H-want)>3)B.worst.push([r.b.n||r.b.addr||String(r.b.id),Math.round(c[0]),Math.round(c[1]),r2(want),r2(H)]);}}}
  const FL=(AUDIT.FLOORS||[]).filter(f=>inPlay(f[0],f[1])||inPlay(f[0]+3,f[1])||inPlay(f[0]-3,f[1])||inPlay(f[0],f[1]+3)||inPlay(f[0],f[1]-3));
  const buildings={checked:B.n,stands_off:r2(mean(B.at)),footprint_area_error_pct:r2(mean(B.foot)),height_error_mean:r2(mean(B.h)),height_error_95:r2(pct(B.h,0.95)),off_by_over_3m:B.worst.length,fronts_with_storeys_from_photos:FL.length,storeys_right:r2(FL.filter(f=>f[2]===f[3]).length*100/Math.max(1,FL.length)),storeys_within_one:r2(FL.filter(f=>Math.abs(f[2]-f[3])<=1).length*100/Math.max(1,FL.length)),worst:B.worst.sort((a,b)=>Math.abs(b[4]-b[3])-Math.abs(a[4]-a[3])).slice(0,12)};
  // ---------------------------------------------------------------- objects: each real one has its own in the game, and nothing extra
  const match=(want,have,rad)=>{const G=new Map(),key=(x,z)=>Math.floor(x/rad)*65536+Math.floor(z/rad);have.forEach((p,i)=>{const k=key(p[0],p[1]);let a=G.get(k);if(!a)G.set(k,a=[]);a.push(i);});const used=new Set(),ds=[];let miss=0;const missAt=[];
    for(const p of want){let b=-1,bd=rad;const i0=Math.floor(p[0]/rad),j0=Math.floor(p[1]/rad);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of G.get((i0+i)*65536+j0+j)||[]){if(used.has(q))continue;const d=hyp(have[q][0]-p[0],have[q][1]-p[1]);if(d<bd){bd=d;b=q;}}if(b<0){miss++;missAt.push([Math.round(p[0]),Math.round(p[1])]);}else{used.add(b);ds.push(bd);}}
    return {real:want.length,built:have.length,matched:ds.length,share:r2(ds.length*100/Math.max(1,want.length)),off_mean:r2(mean(ds)),missing:miss,extra:have.length-used.size,missAt:missAt.slice(0,o.full?1e9:40)};};
  const ip=l=>(l||[]).map(p=>[p[0],p[1]]).filter(p=>inPlay(p[0],p[1]));const uniq=(l,r)=>{const o=[];for(const p of l)if(!o.some(q=>hyp(q[0]-p[0],q[1]-p[1])<r))o.push(p);return o;};
  const dry=l=>l.filter(p=>{const m=maskAt(p[0],p[1]);return m!==M.WATER&&m!==M.BLD&&m!==M.BRIDGE;});
  const ML=MO.MODEL_LIST,ml=re=>ML.filter(m=>re.test(m.k)).map(m=>[m.x,m.z]),PUT=AUDIT.PUT||{};
  const objects={
    trees:match(uniq(dry(ip(R.trees)),0.8),ip((AUDIT.trees?AUDIT.trees():[]).map(t=>[t.x,t.z])),3),
    trees_any_record:match(uniq(dry(ip(R.trees).concat(ip(D.points.tree))),2.5),ip((AUDIT.trees?AUDIT.trees():[]).map(t=>[t.x,t.z])),4),
    lamps:match(uniq(dry(ip(D.points.lamp).concat(ip(D.mly.light))),5),ip(AUDIT.posts?AUDIT.posts():[]),5),
    hydrants:match(uniq(dry(ip(R.hydrants)),2),ip(PUT.hydrant),4),
    benches:match(uniq(dry(ip(D.points.bench).concat(ip(R.furniture.filter(f=>f[2]==='bench')))),1.2),ip(ml(/street_bench|wooden_bench/)),3),
    bixi:match(uniq(dry(ip(R.bixi)),10),ip(PUT.bixi),14),
    bollards:match(uniq(dry(ip(D.points.barrier.filter(b=>b[2]==='bollard'))),0.5),ip(PUT.bollard),2),
    covers:match(uniq(ip(D.mly.manhole),3),ip(PUT.manhole),2),
    grates:match(uniq(ip(D.mly.grate),0.8),ip(PUT.grate),4),
    crossings:match(uniq(ip(SR?SR.x:D.mly.zebra),3),ip(AUDIT.xw().map(q=>[q[0],q[1]])),6),
    painted:match(uniq(ip(SR?SR.x.filter(q=>q[2]===1||q[2]===2):D.mly.zebra),3),ip(AUDIT.xw().filter(q=>q[6]===undefined||q[6]===1||q[6]===2).map(q=>[q[0],q[1]])),6),
    tactile:match(uniq(ip(SR?SR.t:[]),1.5),ip(PUT.tactile),3.5),
    stops:match(uniq(ip(D.mly.stop),4),ip(AUDIT.stopSigns?AUDIT.stopSigns():[]),6)};
  // ---------------------------------------------------------------- steps, rails, quays: the built ground answers to the mapped line
  const lines={};{let n=0,ok=0;for(const r of D.roads)if(r.k==='steps'&&r.p){const m=r.p[r.p.length>>1];if(!inPlay(m[0],m[1]))continue;n++;const a=r.p[0],b=r.p[r.p.length-1],da=dem(a[0],a[1]),db=dem(b[0],b[1]);const rise=Math.abs(heightAt(a[0],a[1])-heightAt(b[0],b[1])),real=Math.abs(da-db);if(!Number.isFinite(real)||Math.abs(rise-real)<0.6)ok++;}lines.steps={mapped:n,rise_right:ok};
    const RL=segIndex();for(const r of D.rails){const P=r.p||r;for(let i=0;i+1<P.length;i++)RL.add(P[i][0],P[i][1],P[i+1][0],P[i+1][1]);}const ds=[];for(const r of V.rail)if(r.k==='line')for(const p of r.p)if(inPlay(p[0],p[1])){const [d]=RL.dist(p[0],p[1],8);if(d<8)ds.push(d);}lines.rails={points:ds.length,off_mean:r2(mean(ds)),off_95:r2(pct(ds,0.95))};
    /* each quay line the game walks against the edge of the City's quay, basin and shore outlines */
    const QL=segIndex();for(const l of [V.quai,V.basin,V.water,V.debarc])for(const q of l||[])for(const ring of q.k==='poly'?q.p:[q.p])for(let i=0;i<ring.length-(q.k==='poly'?0:1);i++){const a=ring[i],b=ring[(i+1)%ring.length];if(a&&b)QL.add(a[0],a[1],b[0],b[1]);}
    const dq=[];let far=0;for(const q of AUDIT.quays())for(let i=0;i+1<q.pts.length;i++){const [ax,az]=q.pts[i],[bx,bz]=q.pts[i+1],L=hyp(bx-ax,bz-az);if(L>200)continue;for(let t=0;t<L;t+=4){const x=ax+(bx-ax)*t/L,z=az+(bz-az)*t/L;if(!inPlay(x,z))continue;const [d]=QL.dist(x,z,6);if(d<6)dq.push(d);else far++;}}lines.quays={points:dq.length+far,within_6m:dq.length,off_mean:r2(mean(dq)),off_95:r2(pct(dq,0.95))};}
  // ---------------------------------------------------------------- tidy: things where they should not be
  const tidy={in_roadway:{},in_doorway:{},floating:{},sunk:{},doubled:{},at:{}};{const bump=(o,k)=>o[k]=(o[k]||0)+1,note=(w,k,x,z)=>{const a=tidy.at[w]||(tidy.at[w]=[]);if(a.length<60)a.push([k,Math.round(x*10)/10,Math.round(z*10)/10]);};
    const DG=new Map();for(const d of DOORREG){const k=Math.floor(d.x/4)*65536+Math.floor(d.z/4);let a=DG.get(k);if(!a)DG.set(k,a=[]);a.push(d);}
    const door=(x,z,r)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const d of DG.get((Math.floor(x/4)+i)*65536+Math.floor(z/4)+j)||[]){const dx=x-d.x,dz=z-d.z,v=dx*d.nx+dz*d.nz,u=dx*d.nz-dz*d.nx;if(v>-0.2&&v<1.2&&Math.abs(u)<(d.w||1)/2+r)return true;}return false;};
    const T=[];for(const m of ML)T.push([m.k,m.x,m.z,m.y]);for(const t of (AUDIT.trees?AUDIT.trees():[]))T.push(['tree',t.x,t.z,t.y]);for(const p of (AUDIT.posts?AUDIT.posts():[]))T.push(['post',p[0],p[1],null]);for(const k of ['hydrant','bixi','bollard'])for(const p of PUT[k]||[])T.push([k,p[0],p[1],null]);
    const G=new Map();for(const [k,x,z,y] of T){if(!inPlay(x,z))continue;const kk=k.replace(/_[a-d]$/,''),big=!/^(bush|flower|ground_shrub|succulent|cafe|terrace|parasol)/.test(k),h=OFS(x,z);
      if(big&&maskAt(x,z)===M.ROAD&&AUDIT.inCarriage(x,z)&&!(y!==null&&y-heightAt(x,z)>0.1)){/* (a terrace deck in the parking lane is no obstruction) */bump(tidy.in_roadway,kk);note('road',k,x,z);}if(big&&/^(tree|post|hydrant|bixi|bollard|street_bench|trash_can|bicycle|planter)/.test(k)&&door(x,z,0.15)){bump(tidy.in_doorway,kk);note('door',k,x,z);}
      if(y!==null&&maskAt(x,z)!==M.BRIDGE&&maskAt(x,z)!==M.WATER&&maskAt(x,z)!==M.BLD){if(y-heightAt(x,z)>0.12){bump(tidy.floating,kk);note('float',k,x,z);}else if(y-heightAt(x,z)<-0.2){bump(tidy.sunk,kk);note('sunk',k,x,z);}}
      const c=Math.floor(x)*65536+Math.floor(z);let a=G.get(c);if(!a)G.set(c,a=[]);if(big)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of G.get((Math.floor(x)+i)*65536+Math.floor(z)+j)||[])if(q[0]===kk&&(y===null||Math.abs(q[3]-y)<0.3)&&hyp(q[1]-x,q[2]-z)<(kk==='tree'?0.5:0.3)){bump(tidy.doubled,kk);note('double',k,x,z);break;}a.push([kk,x,z,y]);}
    /* steps in the ground: neighbouring cells of open street more than 25 cm apart, away from mapped stairs */
    const ST=segIndex();for(const r of D.roads)if(r.k==='steps'&&r.p)for(let i=0;i+1<r.p.length;i++)ST.add(r.p[i][0],r.p[i][1],r.p[i+1][0],r.p[i+1][1]);let ns=0,nc=0;const walk=m=>m===M.ROAD||m===M.WALK;
    for(let z=Math.floor(GZ)+2;z<GZ+g.GH-2;z++)for(let x=Math.floor(GX)+2;x<GX+g.GW-2;x++){const a=maskAt(x+0.5,z+0.5);if(!walk(a)||!inPlay(x+0.5,z+0.5))continue;nc++;const h=heightAt(x+0.5,z+0.5);for(const [dx,dz] of [[1,0],[0,1]]){if(!walk(maskAt(x+0.5+dx,z+0.5+dz)))continue;if(Math.abs(heightAt(x+0.5+dx,z+0.5+dz)-h)>0.25&&ST.dist(x,z,5)[0]>5){ns++;note('step','ground',x,z);}}}
    tidy.ground_steps=ns;tidy.ground_cells=nc;
    /* kerbs: a line that stops short (its end is not at another end, a building, water or the edge of play) */
    let ends=0,loose=0;const E=[];for(const P of AUDIT.kerbLines||[]){if(P.closed||P.length<6)continue;E.push([P[0],P[1]],[P[P.length-2],P[P.length-1]]);}
    for(const e of E){if(!inPlay(e[0],e[1]))continue;ends++;if(E.some(q=>q!==e&&hyp(q[0]-e[0],q[1]-e[1])<1.6))continue;let near=false;for(let a=0;a<6.28&&!near;a+=0.52)for(const r of [1,2,3]){const m=maskAt(e[0]+Math.cos(a)*r,e[1]+Math.sin(a)*r);if(m!==M.ROAD&&m!==M.WALK&&m!==M.PARK){near=true;break;}}if(!near){loose++;note('kerb','end',e[0],e[1]);}}tidy.kerb_loose_ends=loose;tidy.kerb_ends=ends;}
  return {when:new Date().toISOString(),ms:Math.round(performance.now()-t0),total,streets,squares,buildings,objects,lines,tidy};}

export function text(R,n=99){const L=[];const T=R.total;L.push(`check_streets · ${T.streets} streets, ${T.metres} m of street in play`);
  L.push(`centre line ${T.line} m off · kerbs ${T.kerb_mean} m off (95%: ${T.kerb_95}, bias ${T.kerb_bias}) · roadway width ${T.width_mean_error} m off (bias ${T.width_bias}) · sidewalk ${T.walk_median} m off (bias ${T.walk_bias})`);
  L.push(`right paving ${T.right_surface}% · one-way right ${T.one_way_right}% · ground ${T.level_mean} m off (95%: ${T.level_95}) · slope ${T.slope_mean} points off`);
  L.push('','street'.padEnd(34)+['m','line','kerb','k95','real w','drawn','width','walk','surf%','way%','level','slope'].map(s=>s.padStart(7)).join('')+'  real / drawn paving');
  for(const q of R.streets.slice(0,n))L.push(q.street.slice(0,33).padEnd(34)+[q.m,q.line,q.kerb,q.kerb95,q.real_w,q.drawn_w,q.width,q.walk,q.surf,q.way,q.level,q.slope].map(v=>String(v===null?'-':v).padStart(7)).join('')+'  '+q.real_surf+' / '+q.drawn_surf);
  if(R.squares&&R.squares.length){L.push('','squares');for(const q of R.squares)L.push('  '+q.square.padEnd(46)+` ${q.m2} m² open · ${q.real} · right ${q.right}% · drawn `+Object.entries(q.drawn).map(([k,v])=>k+' '+v).join(', '));}
  L.push('','buildings '+JSON.stringify({...R.buildings,worst:undefined}));L.push('','objects');for(const k in R.objects){const q=R.objects[k];L.push('  '+k.padEnd(17)+` real ${q.real} · built ${q.built} · matched ${q.matched} (${q.share}%) · ${q.off_mean} m off · missing ${q.missing} · extra ${q.extra}`);}
  L.push('','lines '+JSON.stringify(R.lines));const t=R.tidy;L.push('tidy '+JSON.stringify({...t,at:undefined}));return L.join('\n');}
