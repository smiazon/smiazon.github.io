// ============================================================================
//  Straight quays (2026-12-25, the owner: "this should be straight and the boat on the side", "little pieces of green land and concrete that
//  bleed out and extend out. this should be removed and it should be a straight line", "fix this little plaza area next to bota bota, make it
//  structurally clean, flat ... symetrical and makes sense with the land around. and with the path ways").
//  shoreFix: the City's shoreline and the mapped piers, before anything is drawn from them: in four places their points are laid back on the
//  quay's own straight line. Walls, railings, paths and water all follow from those outlines.
//  shoreGround: the ground there afterwards: filled quay takes the height beside it, a lawn that left goes under water, and the square by
//  Bota Bota is one level floor, with its paths squared round it and one paving down to the tug's quay.
//  Switch: ?shore=0 brings the mapped lines back.
// ============================================================================
const ON=!(typeof location!=='undefined'&&/[?&]shore=0\b/.test(location.search));
export const SHORE={on:ON,moved:0,n:0,err:null};if(typeof window!=='undefined')window.__shore=SHORE;
/* a line through two points, and a point laid on it */
const line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[0]-a[0])/L,(b[1]-a[1])/L];return p=>{const s=(p[0]-a[0])*t[0]+(p[1]-a[1])*t[1];return [a[0]+t[0]*s,a[1]+t[1]*s];};};
/* the tug's quay, straight from the ledge to the bridge's end */
export const tugX=z=>338.6-(z-725)*0.0739;
const RULES=[
  /* by the golf pier: the terminal's lawn with two trees, off its long quay */
  {in:p=>p[0]>336&&p[0]<413&&p[1]>17&&p[1]<42,to:line([333,26],[416,18])},
  /* the basin's inner end: one line from the golf pier to the terminal, meeting it in a clean corner */
  {in:p=>p[0]>313&&p[0]<335&&p[1]>28&&p[1]<82,to:p=>p[1]<38&&p[0]>326?[326.5,26.63]:line([312,110],[326.5,26.63])(p)},
  /* the marina's south side: the long lawn on the shed's quay, the loose curl of wall, the green corner */
  {in:p=>p[0]>345&&p[0]<358&&p[1]>-90&&p[1]<-78,to:()=>[348.2,-77.4]},
  {in:p=>p[0]>=358&&p[0]<536&&p[1]>-113&&p[1]<-78,to:line([366,-79],[534,-96])},
  /* the notch the tug lay in */
  {in:p=>p[0]>326&&p[0]<342&&p[1]>718&&p[1]<776,to:p=>[tugX(p[1]),p[1]]}];
/* the walls the outlines leave open there, given to the quay builder first */
export const SHLINES=ON?[[[338.6,723.5],[tugX(796),796]],[[321.4,56],[326.62,25.7]],[[349.1,-81.4],[350.6,-78.6]],[[368,641.6],[371.5,645.7]]]:[];
export function shoreFix(V,D){if(!ON||!V)return;try{
  const fix=r=>{let n=0;for(let i=0;i<r.length;i++){const p=r[i],R=RULES.find(q=>q.in(p));if(!R)continue;const q=R.to(p);if(Math.hypot(q[0]-p[0],q[1]-p[1])<0.05)continue;r[i]=[+q[0].toFixed(2),+q[1].toFixed(2)];n++;}
    if(n){for(let i=r.length-1;i>0&&r.length>4;i--)if(Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1])<0.25&&!(i===r.length-1))r.splice(i,1);SHORE.moved+=n;SHORE.n++;}};
  for(const L of [V.water,V.basin,V.quai,V.ecluse])for(const it of L||[])if(it.k==='poly')for(const r of it.p)if(r&&r.length>2)fix(r);
  for(const a of D.areas||[])if((a.k==='pier'||a.k==='water')&&a.p&&a.p.length>2)fix(a.p);
  /* nothing of the old lawn's lamps, benches and bins on the steps or in the square */
  for(const src of [D.points||{},D.mly||{}])for(const k in src){if(/^(biz|ent|crossing)$/.test(k))continue;const A=src[k];if(Array.isArray(A)&&A.length&&Array.isArray(A[0]))src[k]=A.filter(p=>{const hit=(p[0]>335.5&&p[0]<361&&p[1]>610&&p[1]<642)||(p[0]>=361&&p[0]<367&&p[1]>616&&p[1]<636);if(hit)SHORE.out=(SHORE.out||'')+k+' ';return !hit;});}
  /* the basin between the fair and the wheel: nothing mapped stands in the water; the wheel's bridge is a new one, wide and straight, and the narrow one to the island beside it is
     widened and starts on the fair's walk (a bench stood on its deck) */
  for(const src of [D.points||{},D.mly||{}])for(const k in src){if(/^(biz|ent|crossing)$/.test(k))continue;const A=src[k];if(Array.isArray(A)&&A.length&&Array.isArray(A[0]))src[k]=A.filter(p=>!(p[0]>560&&p[0]<765&&p[1]<fairQuay(p[0])-0.2&&p[1]>-374)&&!(Math.abs(p[0]-628)<3.6&&p[1]<-374&&p[1]>-386)&&!(Math.abs(p[0]-685.4)<2.6&&p[1]<-374&&p[1]>-389));}
  {const near=(p,x,z)=>Math.hypot(p[0]-x,p[1]-z)<1.5;for(const r of D.roads){const P=r.pts||r.p;if(!r.b||!P)continue;if(near(P[0],689.4,-347)){r.w=3.8;P.splice(0,P.length,[689.3,-345.4],[688.6,-357],[687.4,-366.6],[686,-376.4],[684.3,-386.4]);delete r.bz;}else if(near(P[0],637.8,-383.2)){r.w=3.4;delete r.bz;}}
    D.roads.push({n:'',k:'footway',w:5,s:0,b:1,o:0,sf:'',p:FAIRBR.map(q=>q.slice()),_wheel:1,arch:0.55});}
  /* the short path that cut across the square */
  D.roads=D.roads.filter(r=>{const P=r.pts||r.p;if(r.veh||r.k==='pier'||!P||P.length<2)return true;const a=P[0],b=P[P.length-1],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;const cut=x>339&&x<359&&z>615.5&&z<636.5;if(cut)SHORE.path=(SHORE.path||0)+1;return !cut;});
}catch(e){SHORE.err='fix: '+e;console.warn('[shore]',e);}}

/* water beyond the straight lines, whatever the height survey says (it is smeared by the sheds' roofs there: that made the lawns on the walls) */
/* the fair's north quay is one straight line, and all beyond it is the basin (2026-12-26, the owner: "the terrain is weird, restart it, assume the water and build a bridge": the survey had read two
   moored barges there as lawns) */
export const fairQuay=x=>-341.1-(x-471.9)*0.0376;
/* the bridge from the fair's walk straight to the wheel's garden path */
export const FAIRBR=[[628,-345],[628,-383.1]];
export const shoreWet=(x,z)=>ON&&((x>333&&x<416&&z<46&&z>26.3-(x-333)*0.0964)||(z>27&&z<108&&x<341&&x>326.8-(z-26.63)*0.1739)||(x>366&&x<536&&z>-116&&z<-79.3-(x-366)*0.1012)||(x>348.6&&x<=366&&z>-100&&z<-79.6)||(x>560&&x<765&&z>-374&&z<fairQuay(x)-0.2));
/* the square: its floor from x 341 to 360, z 615 to 637, level with the promenade beside it */
export const SQ={x:350.5,z:626,hu:11,hv:9.5,y:-2.7,top:-1.85};
export function shoreGround({M,MASK,mi,KIND,COB,SF,ELEV,EX0,EZ0,EW,EH,waterYAt,CANALW}){if(!ON)return;try{
  const nd=(x,z)=>{const i=Math.round(x-EX0),j=Math.round(z-EZ0);return i>=0&&j>=0&&i<EW&&j<EH?j*EW+i:-1;},
    set=(x,z,m,k,c)=>{const q=mi(x,z);if(q<0||MASK[q]===M.WATER||MASK[q]===M.BLD||MASK[q]===M.BRIDGE)return;MASK[q]=m;KIND[q]=k;COB[q]=c;},W=(x,z,c=SF.PAVERS)=>set(x,z,M.WALK,4,c);
  /* filled quay: as high as the quay it joins; a lawn that left: river bed */
  for(let z=718;z<=776;z++){const h=ELEV[nd(326,z)];for(let x=327;x<=tugX(z)+0.6;x++)ELEV[nd(x,z)]=h;for(let x=326;x+0.5<tugX(z+0.5);x++){const q=mi(x+0.5,z+0.5);if(q>=0&&MASK[q]===M.WATER){MASK[q]=M.WALK;CANALW[q]=0;}W(x+0.5,z+0.5);}}
  const l2=line([312,110],[326.5,26.63]),ex=z=>326.5-(z-26.63)*0.1739;void l2;
  for(let z=27;z<=82;z++){const h=ELEV[nd(315,z)],bed=ELEV[nd(345,z)];for(let x=316;x<=338;x++){if(x<=ex(z)+0.6)ELEV[nd(x,z)]=Math.max(h-1,Math.min(h+1,ELEV[nd(x,z)]));else ELEV[nd(x,z)]=Math.min(ELEV[nd(x,z)],bed);}for(let x=314;x+0.5<ex(z+0.5);x++){const q=mi(x+0.5,z+0.5);if(q>=0&&MASK[q]===M.WATER){MASK[q]=M.WALK;CANALW[q]=0;}W(x+0.5,z+0.5,SF.CONCRETE);}}
  for(const [x,z] of [[325.5,25.5],[325.5,26.5],[324.5,26.5]]){const q=mi(x,z);if(MASK[q]===M.WATER){MASK[q]=M.WALK;CANALW[q]=0;W(x,z,SF.CONCRETE);}}
  {const bed=ELEV[nd(380,50)];for(let z=20;z<=42;z++)for(let x=350;x<=412;x++)if(z>26-(x-333)*0.0964+1)ELEV[nd(x,z)]=Math.min(ELEV[nd(x,z)],bed);}
  {const bed=ELEV[nd(460,-130)];for(let z=-86;z<=-77;z++)for(let x=346;x<=350;x++){const q=mi(x-0.5,z-0.5);if(q>=0&&MASK[q]!==M.WATER)ELEV[nd(x,z)]=Math.max(ELEV[nd(x,z)],ELEV[nd(345,z)]);}
    for(let z=-113;z<=-77;z++)for(let x=352;x<=536;x++)if(z<-79-(x-366)*0.1012-1)ELEV[nd(x,z)]=Math.min(ELEV[nd(x,z)],bed);}
  /* the fair's quay: level to its edge, the basin's bed beyond it */
  {const bed=ELEV[nd(600,-362)];for(let x=560;x<=765;x++){const e=fairQuay(x),h=ELEV[nd(x,Math.ceil(e)+5)];for(let z=-374;z<=Math.ceil(e)+4;z++){const q=nd(x,z);if(q<0)continue;if(z>=e-0.7)ELEV[q]=h;else ELEV[q]=Math.min(ELEV[q],bed);}}}
  for(let z=-86;z<-74;z++)for(let x=338;x<366;x++){const q=mi(x+0.5,z+0.5);if(q>=0&&MASK[q]===M.PARK)W(x+0.5,z+0.5,SF.CONCRETE);}/* (the corner by the timber walk: paved like the quay it belongs to) */
  /* the square and the paths round it: a band north, a band south, the path to the west, the promenade to the east; the same paving goes on down the promenade to the tug */
  for(let z=609;z<643;z++)for(let x=334;x<361;x++)W(x+0.5,z+0.5);
  for(let z=584;z<700;z++)for(let x=360;x<372;x++){const q=mi(x+0.5,z+0.5);if(q>=0&&(MASK[q]===M.PARK||MASK[q]===M.WALK||MASK[q]===M.FREE))W(x+0.5,z+0.5);}
  for(let z=690;z<700;z++)for(let x=334;x<361;x++){const q=mi(x+0.5,z+0.5);if(q>=0&&(MASK[q]===M.WALK||MASK[q]===M.FREE))W(x+0.5,z+0.5);}
  for(let z=699;z<868;z++)for(let x=318;x<342;x++){const q=mi(x+0.5,z+0.5);if(q>=0&&x>tugX(z)-9&&(MASK[q]===M.WALK||MASK[q]===M.FREE))W(x+0.5,z+0.5);}
  for(const [z0,z1] of [[613,615],[637,639]])for(let z=z0;z<z1;z++)for(let x=341;x<360;x++)set(x+0.5,z+0.5,M.PARK,7,SF.GRASS);/* (the two long beds) */
  shoreLevel({ELEV,EX0,EZ0,EW,EH});
  /* the river bed in front of the four open walls (the survey reads the old bank or a roof there, and a wall in front of high ground is not built) */
  for(const L of SHLINES){const X=L.map(p=>p[0]),Z=L.map(p=>p[1]);for(let z=Math.floor(Math.min(...Z)-8);z<=Math.max(...Z)+8;z++)for(let x=Math.floor(Math.min(...X)-8);x<=Math.max(...X)+8;x++){const k=mi(x+0.01,z+0.01),q=nd(x,z);if(k<0||q<0||MASK[k]!==M.WATER||MASK[mi(x-0.99,z-0.99)]!==M.WATER)continue;ELEV[q]=Math.min(ELEV[q],Math.round((waterYAt(x,z)-1.5)*10));}}
  for(let z=25;z<=28;z++)for(let x=322;x<=326;x++)ELEV[nd(x,z)]=ELEV[nd(320,z)];
  /* the plaza by Rue William (2026-12-25: "make it look clean"): the dark asphalt patches between its paths and the lot beside it take the paving */
  {const X=-111.07,Z=672.13,fx=-0.815,fz=-0.579;let n=0;for(let u=-42;u<13;u+=0.5)for(let v=-34;v<51;v+=0.5){const q=mi(X+u*fz+v*fx,Z-u*fx+v*fz);if(q<0||MASK[q]!==M.FREE&&MASK[q]!==M.WALK)continue;if(COB[q]!==SF.PAVERS){MASK[q]=M.WALK;KIND[q]=4;COB[q]=SF.PAVERS;n++;}}SHORE.plaza=n;}
  SHORE.ground=1;
}catch(e){SHORE.err='ground: '+e;console.warn('[shore]',e);}}
/* (once more after the quays and the streets are graded: both write their own heights over it) */
export function shoreLevel({ELEV,EX0,EZ0,EW,EH}){if(!ON)return;const nd=(x,z)=>{const i=Math.round(x-EX0),j=Math.round(z-EZ0);return i>=0&&j>=0&&i<EW&&j<EH?j*EW+i:-1;};
  /* levels: the floor flat; west of it the wide steps' bed, a little under their treads */
  for(let z=615;z<=637;z++)for(let x=337;x<=364;x++){const q=nd(x,z);if(q<0)continue;if(x>=341)ELEV[q]=Math.round(SQ.y*10);else ELEV[q]=Math.min(ELEV[q],Math.round((SQ.top-(x-336.5)*0.21-0.22)*10));}
}
/* where the tug lies now: along the straight quay, its fenders on the wall */
export const TUG=ON?{z:797,off:4.35}:null;
export const tugAt=()=>{const x=tugX(TUG.z)+TUG.off;return {x,z:TUG.z,ry:Math.atan2(-0.0739,1)};};
/* the marina's inner corner: the two walls end three metres apart, so a stone piece with the same black railing stands between them; and a post's width of collider in the golf basin's corner */
export function shoreDress({THREE,scene,addObb}){if(!ON)return;try{const a=[348.85,-81.85],b=[350.85,-78.15],L=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2-0.42,z=(a[1]+b[1])/2+0.23,ry=Math.atan2(b[0]-a[0],b[1]-a[1]),y=-0.42;
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;g.name='marinaCorner';const st=new THREE.MeshLambertMaterial({color:0x8b8d8f}),cap=new THREE.MeshLambertMaterial({color:0xb4b4b0}),ir=new THREE.MeshLambertMaterial({color:0x17181b}),box=(m,sx,sy,sz,px,py,pz)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);q.position.set(px,py,pz);q.castShadow=q.receiveShadow=true;g.add(q);};
  box(st,0.95,10,L,0,-5,0);box(cap,1.1,0.16,L+0.1,0,0.06,0);for(const h of [0.28,1.12])box(ir,0.05,0.05,L,0,h+0.1,0);for(let i=0;i<=16;i++)box(ir,i%8?0.022:0.07,i%8?0.86:1.14,i%8?0.022:0.07,0,i%8?0.8:0.66,-L/2+0.04+(L-0.08)*i/16);
  scene.add(g);g.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix();});addObb(x,z,0.3,L/2+0.1,ry,y+1.3,y-9);addObb(326.25,26.35,0.3,0.45,0,0.9,-9);SHORE.dress=1;
}catch(e){SHORE.err='dress: '+e;console.warn('[shore]',e);}}
