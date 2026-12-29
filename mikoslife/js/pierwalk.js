// ============================================================================
//  The pier walk and its docks (2026-12-24, the owner: "update the pier walk, and add docks like this. / make the pier walk feel clean like
//  miami. (with out, palm trees, but make it look rich)", with an aerial of an old harbour full of moored boats and one of our own promenade).
//  The boats, docks and furniture are made in Blender (data/blender/harbour_build.py). This file:
//    - reads the real quay line from the finished town (world.js planQuays) and lays pale stone, a teak strip and a light line along it
//    - puts up the glass and teak railing where the iron one stood, the lamps, planters, wave benches and daybeds
//    - lays four rows of floating docks in the basin under it, with two ways down, and moors the boats: one mesh for all of them far off,
//      a few real ones near by, every one riding the water on its own beat (one small picture on the card holds where each lies)
//  REAL: the quay, its line, width and height. IMAGINED, so all of it is on the Alive layer (S.noAlive): the docks, the boats, the light lines.
//  Switch: ?pierwalk=0 brings the old walk back and leaves the basin empty.
// ============================================================================
import {THREE,PI,TAU,clamp,S,scene,camera,addObb,addLight,addStreak,uTime,TERR,solidAt,queryCols,cellCut} from './core.js';
import {TREES,M,MASK,mi,maskAt,heightAt,terrainAt,waterYAt,WATER_Y,LOW,GROUND_SNOW,onTrack} from './world.js';
import {MODEL_LIST} from './models.js';
import {Q} from './quality.js';
import {TOD} from './daytime.js';
import {twin,pbrMesh} from './pbr.js';
import {img,detTex} from './botabota.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const VER='?v=2',ON=!(typeof location!=='undefined'&&/[?&]pierwalk=0\b/.test(location.search));
export const PW={on:ON,ready:false,err:null,runs:[],marina:null,furn:[],boats:[],meshes:{},lights:[],stat:{},ms:0};
if(typeof window!=='undefined')window.__pier=PW;
const hyp=Math.hypot,V3=THREE.Vector3,rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const WIDE=12.6,STEP=1.25,DY=0.55;/* metres between two cross-sections of the walk; the docks' boards above the water */
export function pierObject(k,a){if(!PW.on)return false;try{return ASK[k](a)||false;}catch(e){if(!PW.err)console.warn('[pier]',k,e);PW.err=k+': '+e;return false;}}

// ---------------------------------------------------------------- the walk: cross-sections along the real quay line, z -15 to 588
/* one: x z the quay line, nx nz toward the water, tx tz along it, top the quay's height, w how far the paving reaches inland, s metres along */
function sections(QUAYS,quayTop){const raw=[];for(let z=-15;z<588;z+=STEP){let b=null;for(const q of QUAYS)for(let i=0;i<q.segs.length;i++){const s=q.segs[i];if(s.nx<0.85||(z-s.az)*(z-s.bz)>0||s.az===s.bz)continue;const f=(z-s.az)/(s.bz-s.az),x=s.ax+(s.bx-s.ax)*f;if(x<262||x>356)continue;if(!b||x>b.x)b={x,z,nx:s.nx,nz:s.nz,top:quayTop(q,q.S[i]+s.L*f),wy:s.wy};}
    if(b){let w=0;for(let o=0.75;o<15;o+=0.5){if(maskAt(b.x-b.nx*o,b.z-b.nz*o)!==M.WALK)break;w=o;}b.w=w;b.trk=onTrack(b.x-b.nx*2,b.z-b.nz*2,0.1,undefined,2.7)||onTrack(b.x-b.nx*7,b.z-b.nz*7,0.1,undefined,2.7)||onTrack(b.x-b.nx*WIDE,b.z-b.nz*WIDE,0.1,undefined,2.7);}raw.push(b);}
  const runs=[];let R=null;for(const b of raw){const p=R&&R[R.length-1];if(!b||b.w<3.5||b.trk||p&&hyp(b.x-p.x,b.z-p.z)>2.6){R=null;if(!b||b.w<3.5||b.trk)continue;}if(!R)runs.push(R=[]);R.push(b);}
  /* (2026-12-24, the owner: "the land side of the pier should be all straight, there should be no patch of land that is sticking out"): one width from end to end, not the old paths' */
  for(const r of runs){let W=WIDE;for(const q of r)for(let o=4;o<=W+0.4;o+=0.5)if(maskAt(q.x-q.nx*o,q.z-q.nz*o)===M.BLD||maskAt(q.x-q.nx*o,q.z-q.nz*o)===M.WATER){W=Math.max(5,o-0.6);break;}PW.stat.wide=(PW.stat.wide||[]).concat(+W.toFixed(1));
    r.forEach((q,i)=>{q.w=W;let m=0,a=0;for(let k=Math.max(0,i-8);k<=Math.min(r.length-1,i+8);k++){a+=r[k].top;m++;}q.y=Math.max(a/m,q.top)+0.05;});for(let n=0;n<3;n++)for(let i=1;i+1<r.length;i++)r[i].y=Math.max(r[i].top+0.04,(r[i-1].y+r[i].y+r[i+1].y)/3);
    let s=0;r.forEach((q,i)=>{const a=r[Math.max(0,i-1)],b=r[Math.min(r.length-1,i+1)],l=hyp(b.x-a.x,b.z-a.z)||1;q.tx=(b.x-a.x)/l;q.tz=(b.z-a.z)/l;q.nx=q.tz;q.nz=-q.tx;if(i)s+=hyp(q.x-r[i-1].x,q.z-r[i-1].z);q.s=s;});r.L=s;}
  return runs.filter(r=>r.L>14);}
/* where a point lies on the walk: o metres inland from the quay line, null when off it */
/* (2026-12-26, the owner: "the path across the river walk isnt flat, it makes running on it weird": the section was picked by z alone, so where the walk slants every other strip
   found none and the floor fell 26 cm there. Now it steps along the walk to the section abreast of the point, and the height runs smoothly from one to the next) */
function walkAt(x,z,m=0){for(const r of PW.runs){let i=clamp(Math.round((z-r[0].z)/STEP),0,r.length-1);if(hyp(r[i].x-x,r[i].z-z)>22)continue;let q=r[i],u=0,bu=1e9,bi=i;for(let k=0;k<7;k++){q=r[i];u=(x-q.x)*q.tx+(z-q.z)*q.tz;if(Math.abs(u)<bu){bu=Math.abs(u);bi=i;}const n=clamp(i+Math.round(u/STEP),0,r.length-1);if(n===i)break;i=n;}/* (at a bend it could hop over the one between two for ever: a slot of 6 cm in the floor) */for(const n of [bi-1,bi+1])if(r[n]){const v=Math.abs((x-r[n].x)*r[n].tx+(z-r[n].z)*r[n].tz);if(v<bu){bu=v;bi=n;}}i=bi;q=r[i];u=(x-q.x)*q.tx+(z-q.z)*q.tz;const end=i===0?u<0:i===r.length-1?u>0:false;if(Math.abs(u)>(end?APRON:2.2)+m)continue;const o=-((x-q.x)*q.nx+(z-q.z)*q.nz);if(o>-0.9-m&&o<q.w+m){const n=r[clamp(i+(u>0?1:-1),0,r.length-1)],h=end?q.y+(apronY(q,o,Math.sign(u))-q.y)*Math.min(1,Math.abs(u)/APRON):q.y+(n.y-q.y)*Math.min(1,Math.abs(u)/STEP);return {o,q,r,y:h};}}return null;}
/* (2026-12-28: each end runs down to the ground it meets in a metre and a half, board or paw; it ended in a hard edge of 7 to 15 cm) the ground at its foot, never more than 45 cm down */
const APRON=1.5;function apronY(q,o,d){const [x,z]=at(q,o,d*(APRON+0.05));return clamp(terrainAt(x,z)-0.02,q.y-0.45,q.y);}
const at=(q,o,u=0)=>[q.x-q.nx*o+q.tx*u,q.z-q.nz*o+q.tz*u];
function secAt(r,s){let lo=0,hi=r.length-1;while(hi-lo>1){const m=lo+hi>>1;if(r[m].s<=s)lo=m;else hi=m;}const a=r[lo],b=r[hi],f=clamp((s-a.s)/((b.s-a.s)||1),0,1),m={};for(const k of ['x','z','nx','nz','tx','tz','top','y','w','s'])m[k]=a[k]+(b[k]-a[k])*f;return m;}

// ---------------------------------------------------------------- the harbour under it: a frame of its own, u out from the quay, v along it
const MW=3.2,FL=9.5,BAY=9.6;
/* (2026-12-24, the owner: "dont have the yatch club be next to the cruise, make it be in the inner pier near the clock tower. and on the left of big ferris wheel", "i need more yatchs in the righ side of the carnival")
   a: a point on the quay, U out over the water, V along the quay, HU to the first pontoon's middle, rows and ways: metres along, L: how far a row may reach */
const SITES=[
  {n:'clocktower',a:[713.5,-942.1],U:[0.922,0.388],HU:13,L:58,rows:[26,66,106,146,186,226,266],ways:[86,246],mix:0},
  {n:'fair',a:[668,-255.4],U:[0.053,0.9986],HU:24,L:88,rows:[20,62,104,146,188],ways:[41,167],mix:1},
  /* (2026-12-25, the owner: "there should also be a mini yatch dock around on the right of the boat") two short rows of small boats, beside the tug */
  {n:'tug',a:[338.96,720],U:[0.9973,0.0737],HU:12,L:12,rows:[14,40],ways:[27],mix:2,min:9,wide:11}];
/* the plain mapped docks these stand in for */
const OLD=[[585,815,-1010,-610],[380,660,-262,-92]];
function oldDock(r){const P=r.p||r.pts;if(r.k!=='pier'||r.lockWall||!P||P.length<2)return false;const x=(P[0][0]+P[P.length-1][0])/2,z=(P[0][1]+P[P.length-1][1])/2;if(!OLD.some(o=>x>o[0]&&x<o[1]&&z>o[2]&&z<o[3]))return false;PW.stat.old=(PW.stat.old||0)+1;return true;}
const KIND={SLOOP:[11.4,3.7,1.18],SLOOPS:[8.6,2.9,.98],CRUISER:[14.6,4.3,1.35],RIB:[7.2,2.6,.7],RUN:[8.2,2.5,.82],CAT:[12.4,6.6,1.35]},KN=Object.keys(KIND);/* length, beam, deck */
const TINTS=[0xf4f3ee,0xf4f3ee,0xf4f3ee,0xf1ede2,0x1f3552,0x22364a,0x2b5d78,0x8fb4b8,0x7e2a2c,0x31443c,0xd8d3c6,0x3c4650];
function plan({QUAYS,quayTop,QGAPS,boatFree,KIND:KD,COB,ELEV,EX0,EZ0,EW,EH}){const runs=PW.runs=sections(QUAYS,quayTop);PW.stat.walk=runs.map(r=>[Math.round(r[0].z),Math.round(r[r.length-1].z),r[0].w]);
  /* the ground under the walk: paved right to the straight edge, and pressed just under the slab so nothing of the old one comes through */
  PW.cut=(first,edge)=>{for(const r of runs)for(let i=edge?2:0;i<r.length-(edge?3:0);i++)for(let d=0;d<2;d++){const q=r[i];for(let o=-0.4;o<=q.w+2.2;o+=0.5){const x=q.x-q.nx*o+q.tx*d*0.62,z=q.z-q.nz*o+q.tz*d*0.62;
      if(first&&o<=q.w+0.2){const k=mi(x,z),m=MASK[k];if(k>=0&&m!==M.WATER&&m!==M.BLD&&m!==M.BRIDGE&&m!==M.WALK){MASK[k]=M.WALK;const k0=mi(q.x-q.nx*3,q.z-q.nz*3);KD[k]=KD[k0];COB[k]=COB[k0];}}
      const a=Math.round(x-EX0),b=Math.round(z-EZ0);if(a<0||b<0||a>=EW||b>=EH||maskAt(x,z)===M.WATER)continue;const nd=b*EW+a,o1=-((a+EX0-q.x)*q.nx+(b+EZ0-q.z)*q.nz);
      if(edge&&o1<q.w-0.6)continue;if(o1<0.7)ELEV[nd]=Math.min(ELEV[nd],(q.y-0.04)*10);else ELEV[nd]=(q.y-(o1<q.w-0.6?0.16:0.02))*10;/* (not rounded down to the next ten centimetres: that left a kerb of 8 all along the land side) */}}};PW.cut(true);
  if(runs.length){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const r of runs)for(const q of r){x0=Math.min(x0,q.x-15);x1=Math.max(x1,q.x+2);z0=Math.min(z0,q.z-2);z1=Math.max(z1,q.z+2);}
    LOW.push({x0,x1,z0,z1,f:(x,z,y,d)=>{const a=walkAt(x,z,0);if(!(a&&a.o>(maskAt(x,z)===M.WATER?-0.1:-0.75)))return NaN;if(d===d&&y!==undefined&&a.y>d+1.6&&y<a.y-1.3)return NaN;/* (2026-12-28: on the floating dock below, she walks under the gangway instead of jumping up onto it) */return a.y+0.03;}});}
  PW.marinas=[];for(const st of SITES)harbour(st,QGAPS,boatFree);PW.marina=PW.marinas[0]||null;PW.boats.forEach((b,i)=>b.id=i);PW.stat.boats=PW.marinas.map(m=>m.boats.length);}
function harbour({n:name,a:A,U:u_,HU,L:LM,rows:RW,ways:WS,mix,min=20,wide=17},QGAPS,boatFree){const l=hyp(...u_),U=[u_[0]/l,u_[1]/l],V=[-U[1],U[0]],XZ=(u,v)=>[A[0]+U[0]*u+V[0]*v,A[1]+U[1]*u+V[1]*v],UV=(x,z)=>[(x-A[0])*U[0]+(z-A[1])*U[1],(x-A[0])*V[0]+(z-A[1])*V[1]];
  const wy=waterYAt(...XZ(HU+20,RW[1])),wet=(u,v)=>maskAt(...XZ(u,v))===M.WATER,u0=HU+MW/2,rows=RW.map(v=>{let L=0;for(let u=u0;u<u0+LM;u+=2){let ok=true;for(const d of [-wide,-wide*0.6,0,wide*0.6,wide])if(!wet(u+3,v+d))ok=false;if(!ok)break;L=u+2-u0;}return {v,L:Math.floor(L/BAY)*BAY+2};}).filter(q=>q.L>min);
  if(!rows.length){PW.stat['no_'+name]=1;return;}
  /* the quay's true edge at each way down */
  const ways=WS.map(v=>{let e=3;while(e>-9&&wet(e,v))e-=0.25;const [x,z]=XZ(e,v);return {v,e,x,z,top:heightAt(...XZ(e-0.8,v))+0.03};}).filter(w=>w.e>-8.5);
  const H0=rows[0].v-10,H1=rows[rows.length-1].v+10,by=wy+DY,MR={name,A,U,V,wy,by,rows,ways,H0,H1,u0,HU,XZ,UV,boats:[],mix,ryU:Math.atan2(U[0],U[1]),ryV:Math.atan2(V[0],V[1])};PW.marinas.push(MR);
  for(const w of ways)QGAPS.push({x:w.x,z:w.z,r:1.3});
  /* what can be walked on out there */
  const g1=HU-MW/2-0.1;MR.at=(u,v)=>{for(const w of ways)if(Math.abs(v-w.v)<1.0&&u>w.e-0.6&&u<g1+0.3){const g0=w.e+0.35;return u<g0?w.top:u>g1?by:w.top+(by-w.top)*(u-g0)/(g1-g0);}
    if(u<HU-MW/2||v<H0||v>H1+2)return NaN;if(u<=HU+MW/2)return v<=H1?by:NaN;
    for(const r of rows){const d=Math.abs(v-r.v);if(d>MW/2+FL)continue;const a=u-u0;if(a>r.L)return NaN;if(d<=MW/2)return by;const j=(a-3)/BAY,k=Math.round(j);return k>=0&&Math.abs(j-k)*BAY<0.58&&3+k*BAY<r.L?by:NaN;}return NaN;};
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [u,v] of [[-9,H0],[-9,H1],[u0+LM+4,H0-14],[u0+LM+4,H1+14]]){const [x,z]=XZ(u,v);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  LOW.push({x0,x1,z0,z1,f:(x,z,y)=>{const [u,v]=UV(x,z),h=MR.at(u,v);return h===h&&(y===undefined||y>h-1.1)?h:NaN;}});
  moor(MR);for(const r of rows)for(let a=8;a<r.L+8;a+=16){const [x,z]=XZ(u0+a,r.v);boatFree(x,z,MR.ryU,16,30,0);}boatFree(...XZ(HU-4,(H0+H1)/2),MR.ryV,H1-H0,14,0);}
/* who lies where: a berth between two fingers holds two boats that fit side by side, or one catamaran */
function moor(MR){const HU=MR.HU,R=rng(4711+MR.mix*77),B=PW.boats,PAIR=MR.mix===2?[['SLOOPS','RUN'],['RIB','SLOOPS'],['RUN','RUN'],['SLOOPS','SLOOPS']]:MR.mix?[['CRUISER','CRUISER'].slice(0,1),['CRUISER','SLOOPS'],['CAT'],['CRUISER','RIB'],['SLOOP','CRUISER'],['CRUISER','RUN'],['SLOOP','SLOOP'],['CRUISER','SLOOPS']]:[['SLOOP','SLOOP'],['SLOOP','SLOOPS'],['SLOOPS','CRUISER'],['SLOOP','SLOOP'],['SLOOPS','SLOOPS'],['CRUISER','RUN'],['CAT'],['SLOOP','RIB'],['CRUISER','SLOOPS'],['SLOOPS','RUN'],['SLOOP','SLOOP']];
  const add=(kind,u,v,ry,t)=>{const [x,z]=MR.XZ(u,v),b={MR,k:kind,x,z,ry,ph:R()*6.28,tint:kind==='RUN'?0xffffff:kind==='RIB'?[0xe9e8e4,0x3a4046,0x8d9296][R()*3|0]:kind==='CAT'||kind==='CRUISER'?[0xf4f3ee,0xf4f3ee,0xf1ede2,0x1f3552][R()*4|0]:TINTS[R()*TINTS.length|0],lit:R()<0.45?1:0,t};B.push(b);MR.boats.push(b);};
  for(const [ri,r] of MR.rows.entries())for(let j=0;3+(j+1)*BAY<=r.L+0.1;j++)for(const sd of [-1,1]){const c=MR.u0+3+(j+0.5)*BAY,p=PAIR[R()*PAIR.length|0],W=p.map(k=>KIND[k][1]),sum=W.reduce((a,b)=>a+b,0),gap=(BAY-1.1-sum)/(p.length+1);let u=c-(BAY-1.1)/2;
    p.forEach((k,i)=>{u+=gap;const [L,b]=KIND[k];if(R()>0.10){const stern=R()<0.62;add(k,u+b/2,r.v+sd*(MW/2+0.75+L/2+(k==='CRUISER'&&stern?0.3:0)),MR.ryV+(sd>0===stern?0:PI),ri);}u+=b;});}
  /* the small fast ones lie along the first pontoon, on the quay's side */
  let v=MR.H0+3;while(v<MR.H1-4){const k=R()<0.55?'RUN':R()<0.5?'RIB':'SLOOPS',[L,b]=KIND[k];if(MR.ways.some(w=>v<w.v+2.2&&v+L>w.v-2.2)){v+=1;continue;}add(k,HU-MW/2-0.35-b/2,v+L/2,MR.ryV+(R()<0.5?PI:0),9);v+=L+1.6+R()*3;}
}

// ---------------------------------------------------------------- what stands on the walk
/* once the town has its own things in place: a piece goes where nothing else is, on the walk's own beat */
function furnish(){const T0=TERR.anchor;TERR.anchor=0;for(let i=TREES.length-1;i>=0;i--){const t=TREES[i];if(!walkAt(t.x,t.z,0.5))continue;for(const c of queryCols(t.x,t.z,0.6))if(c.hx<=0.4&&hyp(c.cx-t.x,c.cz-t.z)<0.3){c.top=-1e9;c.bottom=-1e9-1;}TREES.splice(i,1);PW.stat.trees=(PW.stat.trees||0)+1;}
  const F=PW.furn,R=rng(99);let n=0;const free=(q,o,u,rad)=>{const [x,z]=at(q,o,u);return maskAt(x,z)===M.WALK&&!onTrack(x,z,2,undefined,3.2)&&!solidAt(x,z,heightAt(x,z)+0.5,rad);};
  const put=(nm,q,o,ry,hx,hz,h,rad,u=0)=>{for(let k=-1;k<=1;k++)if(!free(q,o,u+k*Math.max(0,hz-rad),rad))return false;const [x,z]=at(q,o,u),y=heightAt(x,z);F.push([nm,x,y,z,ry]);if(h)addObb(x,z,hx,hz,ry,y+h,y-1);if(nm==='PLANT'){addObb(x,z,hx+0.28,hz+0.28,ry,y+0.44,y-1);addObb(x,z,hx+0.56,hz+0.56,ry,y+0.22,y-1);}/* (Miko walks up and over the spiky plants) */n++;return true;};
  for(const r of PW.runs){for(let s=6,i=0;s<r.L-4;s+=6,i++){const q=secAt(r,s),ry=Math.atan2(q.tx,q.tz),W=q.w,way=(PW.marinas||[]).some(MR=>MR.ways.some(w=>hyp(w.x-q.x,w.z-q.z)<5.5));/* (+z along the quay, +x is then toward the land or the water: q.n decides) */
      const m=i%8;if(m===0||m===4){put('LAMP',q,3.35,ry+(q.nx*Math.cos(ry)-q.nz*Math.sin(ry)>0?PI:0),0.14,0.14,5,0.3);}/* (its arm reaches in over the walk) */
      if(way)continue;
      if(m===2)put('BENCH',q,4.0,ry+(q.nx*Math.cos(ry)-q.nz*Math.sin(ry)>0?0:PI),0.42,3.6,0.5,0.5);
      if(m===6&&W>7.5){const k=(i>>3)%3;if(k===0){if(put('BED',q,4.3,Math.atan2(q.nx,q.nz),1.05,1.05,0.6,1.0,-2))put('BED',q,4.3,Math.atan2(q.nx,q.nz),1.05,1.05,0.6,1.0,1.4);}else if(k===1)put('SHADE',q,W>9?5.6:4.6,ry,0,0,0,0.3)&&put('BENCH',q,4.6,ry+(q.nx*Math.cos(ry)-q.nz*Math.sin(ry)>0?0:PI),0.42,3.6,0.5,0.5);else put('BENCH',q,4.0,ry+(q.nx*Math.cos(ry)-q.nz*Math.sin(ry)>0?0:PI),0.42,3.6,0.5,0.5);}
      if(m%2===1&&W>6.5)put('PLANT',q,W-0.85,ry+(q.nx*Math.cos(ry)-q.nz*Math.sin(ry)>0?0:PI),0.66,2.5,0.66,0.5);else if(W>5.5)put('BOLL',q,W-0.5,ry,0.1,0.1,0.85,0.2);}}
  for(const MR of PW.marinas||[]){const HU=MR.HU;for(const b of MR.boats){const [L,w,h]=KIND[b.k];b.c=addObb(b.x,b.z,w/2-0.05,L/2-0.1,b.ry,MR.wy+h+0.06,MR.wy-3);}
    for(const w of MR.ways)for(const d of [-1.12,1.12]){const m=(w.e+HU-MW/2)/2,[x,z]=MR.XZ(m,w.v+d);addObb(x,z,0.05,(HU-MW/2-w.e)/2,MR.ryU,w.top+1.1,MR.wy-1);}}
  TERR.anchor=T0;PW.stat.furn=n;return n;}
/* the town's own benches and bins that stand on the new walk go (furniture and all, their solids too) */
function tidy(){let n=0;for(let i=MODEL_LIST.length-1;i>=0;i--){const m=MODEL_LIST[i];if(!/bench|trash/.test(m.k)||!walkAt(m.x,m.z,0.2))continue;for(const c of queryCols(m.x,m.z,0.6))if(c.hx<=1.1&&c.hz<=1.1&&hyp(c.cx-m.x,c.cz-m.z)<0.5&&c.top<m.y+3){c.top=-1e9;c.bottom=-1e9-1;}MODEL_LIST.splice(i,1);n++;}PW.stat.tidied=n;}
const ASK={plan,pier:oldDock,cut:()=>{if(PW.cut)PW.cut(false);return true;},edge:()=>{if(PW.cut)PW.cut(false,true);return true;}/* (the ground along the land side only) */,own:([x,z])=>!!walkAt(x,z,0.6),floor:([x,z])=>{if(!PW.runs.length||x<262||x>356||z<-16||z>589)return false;const a=walkAt(x,z,0);return !!(a&&a.o>-0.1);}/* (2026-12-28: the corner of a metre of water that the slanting quay cuts through is floor on this side of the line: along the railing she was held at every one) */,rail:p=>{if(!PW.runs.length)return false;const a=walkAt(p.x,p.z,0.4);return !!(a&&a.o<1.2);},posts:sp=>{(PW.rails||(PW.rails=[])).push(sp.map(p=>[p.x,p.top,p.z,p.nx,p.nz]));return true;},furnish,load:()=>{tidy();load();return true;}};/* (load: once the quays have given up their railing's line) */

// ---------------------------------------------------------------- materials
const NIGHT={value:new THREE.Vector4(0,0,1,0)},SNOW={value:0},BTEX={value:null},BWY={value:0};/* x windows, y lamps, z alive, w day */
const NOISE=`float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}\n`;
/* a moored boat's place and beat, from the picture: 0 = x, z, heading, beat; 1 = colour, near or far */
const RIDE=`uniform highp sampler2D uB;uniform float uTime,uBwy;varying vec3 vTint;varying float vLit;
  mat3 bR;vec3 bT;bool bGone;
  void ride(float id){vec4 a=texelFetch(uB,ivec2(int(id+0.5),0),0),b=texelFetch(uB,ivec2(int(id+0.5),1),0);float t=uTime,p=a.w;float rx=sin(t*0.62+p)*0.012,rz=sin(t*0.83+p*1.7)*0.022+sin(t*0.31+p*2.3)*0.010;float c=cos(a.z),s=sin(a.z);
    mat3 Y=mat3(c,0.0,-s,0.0,1.0,0.0,s,0.0,c),X=mat3(1.0,0.0,0.0,0.0,cos(rx),sin(rx),0.0,-sin(rx),cos(rx)),Z=mat3(cos(rz),sin(rz),0.0,-sin(rz),cos(rz),0.0,0.0,0.0,1.0);bR=Y*X*Z;
    bT=vec3(a.x+sin(t*0.27+p)*0.05,uBwy+sin(t*0.71+p)*0.045+sin(t*0.43+p*2.0)*0.03,a.y+cos(t*0.23+p*1.3)*0.05);vTint=b.rgb;vLit=fract(b.a);bGone=(floor(b.a+0.001)>0.5)!=(NEARB>0.5);}\n`;
function bodyMat(det,mode){const boat=mode!=='still',m=new THREE.MeshLambertMaterial({vertexColors:true,side:boat?THREE.DoubleSide:THREE.FrontSide});m.name='pier_'+mode;const full=!!det,U={uDet:{value:det}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uNight:NIGHT,uCSnow:SNOW,uTime,uB:BTEX,uBwy:BWY});
    let v=(boat?`#define NEARB ${mode==='near'?'1.0':'0.0'}\nattribute float bid;\n`+RIDE:'attribute vec3 lp;')+'attribute vec4 det;varying vec2 vDU;varying vec4 vDT;varying vec3 vTu,vTv;varying float vUpY;\n'+sh.vertexShader;
    if(boat)v=v.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nride(bid);objectNormal=bR*objectNormal;');
    v=v.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 lq=${boat?'position':'lp'};vDT=det;vUpY=normal.y;{float a=det.y;vec3 tu=(a<1.5)?vec3(0.0,0.0,1.0):(a<3.5)?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0);vec3 tv=(a<0.5)?vec3(1.0,0.0,0.0):(a<2.5)?vec3(0.0,1.0,0.0):(a<4.5)?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);
       vDU=vec2(dot(lq,tu)*0.25,dot(lq,tv)*0.5);${boat?'tu=bR*tu;tv=bR*tv;':''}vTu=normalMatrix*tu;vTv=normalMatrix*tv;}
      ${boat?'transformed=bGone?vec3(0.0,-9999.0,0.0):bR*transformed+bT;':''}`);
    sh.vertexShader=v;
    let f=(full?'uniform highp sampler2DArray uDet;\n':'')+'uniform vec4 uNight;uniform float uCSnow;varying vec2 vDU;varying vec4 vDT;varying vec3 vTu,vTv;varying float vUpY;'+(boat?'varying vec3 vTint;varying float vLit;':'')+'\n'+NOISE+sh.fragmentShader;
    f=f.replace('#include <color_fragment>',`diffuseColor.rgb*=pow(vColor.rgb,vec3(1.32))*0.80;float cLay=vDT.x;${boat?'if(cLay>7.5){diffuseColor.rgb*=vTint;cLay=0.0;}':''}
      ${full?'float bOn=step(0.5,cLay)*step(cLay,6.5);vec4 bDt=texture(uDet,vec3(vDU,clamp(cLay-1.0,0.0,5.0)));diffuseColor.rgb*=mix(1.0,bDt.b*2.0,bOn);':''}
      {float sn=uCSnow*smoothstep(0.55,0.9,vUpY)*0.85;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.9,0.93,0.97),sn);}`);
    f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      ${full?'normal=normalize(normal+(vTu*(bDt.r-0.5)+vTv*(bDt.g-0.5))*(bOn*0.55));':''}`);
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vDT.z/255.0;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vDT.w/255.0*0.8;');
    f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vColor.a*uNight.y*vec3(1.0,0.78,0.52)*1.9${boat?'*vLit*2.0':'*mix(0.35,1.0,uNight.z)'};${boat?`
      /* a cabin with someone in it: its dark glass glows */if(vDT.z<30.0&&vColor.r<0.16)totalEmissiveRadiance+=vec3(1.0,0.68,0.36)*vLit*1.15*uNight.x;`:''}`);
    sh.fragmentShader=f;};
  m.customProgramCacheKey=()=>'pier1|'+mode+(full?'f':'l');return m;}
/* the light lines: 4 a boat's own (warm, on the lit ones only), 5 lamp heads, 7 warm edges, 8 the docks' sides, sea green to blue in one slow wave */
function ledMat(boat){const m=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});m.name='pier_led'+(boat?'b':'');
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uNight:NIGHT,uTime});sh.vertexShader='attribute vec4 led;varying vec4 vL;varying vec3 vLp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=led;vLp=position;');
    sh.fragmentShader='uniform vec4 uNight;uniform float uTime;varying vec4 vL;varying vec3 vLp;\n'+sh.fragmentShader.replace('#include <color_fragment>',`{float k=floor(vL.x*10.0+0.5),on=uNight.y;vec3 c;float a=dot(vLp.xz,vec2(0.62,0.35)),w=0.5+0.5*sin(a*0.07-uTime*0.30);
      if(k==5.0)c=vec3(1.0,0.92,0.78)*2.1;else if(k==8.0)c=mix(vec3(0.10,0.62,1.0),vec3(0.10,1.0,0.80),w)*2.1*uNight.z;else c=vec3(1.0,0.84,0.62)*1.45;
      float ed=0.65+0.35*smoothstep(0.0,0.3,min(vL.z,1.0-vL.z));diffuseColor.rgb=mix(vec3(0.62,0.62,0.60)*(0.25+0.6*uNight.w),c*ed,on);}`);};
  m.customProgramCacheKey=()=>'pier1led';return m;}

// ---------------------------------------------------------------- the pieces, merged
const T4=(x,y,z,ry=0,rx=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0,'YXZ')),new V3(sx,sy,sz));
function unpack(o){const s=o.geometry,p=s.attributes.position,q=s.attributes._on,n=p.count,k=o.scale.x,P=new Float32Array(n*3),N=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=p.getX(i)*k;P[i*3+1]=p.getY(i)*k;P[i*3+2]=p.getZ(i)*k;let x=q.getX(i),y=q.getY(i);const z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=(1-Math.abs(y))*(x>=0?1:-1),b=(1-Math.abs(x))*(y>=0?1:-1);x=a;y=b;}const l=1/(hyp(x,y,z)||1);N[i*3]=x*l;N[i*3+1]=y*l;N[i*3+2]=z*l;}
  const raw=a=>a?(a.isInterleavedBufferAttribute?null:a.array):null;return {P,N,C:raw(s.attributes.color),D:raw(s.attributes._det),L:raw(s.attributes._led),I:s.index.array,n};}
/* kinds: still (placed for good, its own metres kept for the boards), boat (left in its own metres, each corner knows whose it is), led */
class Heap{constructor(kind){this.k=kind;this.l=[];}
  add(g,m,id,led){if(g)this.l.push([g,m,id,led]);}
  mesh(mat,name){if(!this.l.length)return null;let n=0,ni=0;for(const [g] of this.l){n+=g.n;ni+=g.I.length;}const k=this.k,P=new Float32Array(n*3),N=new Int8Array(n*4),C=k==='led'?null:new Uint8Array(n*4),D=k==='led'?new Uint16Array(n*4):new Uint8Array(n*4),I=n>65535?new Uint32Array(ni):new Uint16Array(ni),LP=k==='still'?new Float32Array(n*3):null,ID=k==='boat'?new Uint16Array(n):null;let o=0,io=0;const v=new V3(),nm=new THREE.Matrix3();
    for(const [g,m,id,led] of this.l){if(m)nm.getNormalMatrix(m);for(let i=0;i<g.n;i++){v.fromArray(g.P,i*3);if(m)v.applyMatrix4(m);v.toArray(P,(o+i)*3);v.fromArray(g.N,i*3);if(m)v.applyMatrix3(nm).normalize();N[(o+i)*4]=v.x*127;N[(o+i)*4+1]=v.y*127;N[(o+i)*4+2]=v.z*127;}
      if(k==='led'){D.set(g.L,o*4);if(led!==undefined)for(let i=0;i<g.n;i++)D[(o+i)*4]=Math.round(led/10*65535);}else{C.set(g.C,o*4);D.set(g.D,o*4);}if(LP)LP.set(g.LP||g.P,o*3);if(ID)ID.fill(id,o,o+g.n);for(let i=0;i<g.I.length;i++)I[io+i]=g.I[i]+o;o+=g.n;io+=g.I.length;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));if(k==='led')g.setAttribute('led',new THREE.BufferAttribute(D,4,true));else{g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.setAttribute('det',new THREE.BufferAttribute(D,4));}
    if(LP)g.setAttribute('lp',new THREE.BufferAttribute(LP,3));if(ID)g.setAttribute('bid',new THREE.BufferAttribute(ID,1));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();const me=new THREE.Mesh(g,mat);me.name=name;me.matrixAutoUpdate=false;this.l=null;PW.stat[name]=ni/3|0;return me;}}
class Quads{constructor(){this.P=[];this.N=[];this.C=[];this.D=[];this.LP=[];this.I=[];this.n=0;}
  /* lp: metres along and across the walk, so the slabs run with the quay */
  q(p,lp,hex,lay,ax,sh,night,ro=190){const [a,b,c,d]=p,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=hyp(nx,ny,nz)||1,s=ny<0&&Math.abs(ny)>0.3*l?-1:1;p.forEach((q,i)=>{this.P.push(...q);this.N.push(nx/l*s,ny/l*s,nz/l*s);const k=sh[i]??sh;this.C.push((hex>>16&255)*k,(hex>>8&255)*k,(hex&255)*k,clamp(night[i]??night,0,1)*255);this.D.push(lay,ax,ro,0);this.LP.push(lp[i][1],0,lp[i][0]);this.n++;});const o=this.n-4;s>0?this.I.push(o,o+1,o+2,o,o+2,o+3):this.I.push(o,o+2,o+1,o,o+3,o+2);}
  g(){return {P:new Float32Array(this.P),N:new Float32Array(this.N),C:new Uint8Array(this.C),D:new Uint8Array(this.D),LP:new Float32Array(this.LP),I:this.I,n:this.n};}}

/* the paving: a stone nose over the quay's edge, a light line let into it, 2.4 m of teak, a bronze line, pale slabs, a dark edge against the lawn */
const STONE=0x877f72,STONE2=0x6a6356,TEAKC=0x92704e,BRONZE=0x54472f,NOSE=0x979083;/* (the town's sun is strong: paler than this and the stone went white, its joints with it) */
function paving(){const q=new Quads(),E=[],lamps=PW.furn.filter(f=>f[0]==='LAMP'),glow=PW.furn.filter(f=>f[0]!=='LAMP'&&f[0]!=='SHADE'&&f[0]!=='BOLL');
  const nt=(x,z,o)=>{let k=0.16*Math.exp(-Math.max(0,o)*1.1);for(const f of lamps){const d=hyp(f[1]-x,f[3]-z);if(d<12)k+=0.26*Math.exp(-d*d/14);}for(const f of glow){const d=hyp(f[1]-x,f[3]-z);if(d<4.5)k+=0.15*Math.exp(-d*d/3);}return k;};
  for(const r of PW.runs)for(let i=0;i+1<r.length;i++){const a=r[i],b=r[i+1],W=Math.min(a.w,b.w),ya=s=>s.y;
    const os=[-0.74,0.34,0.44,2.84,2.94];const rest=Math.max(1,Math.round((W-0.45-2.94)/1.25));for(let k=1;k<=rest;k++)os.push(2.94+(W-0.45-2.94)*k/rest);os.push(W-0.05);const Y=[a,b].map(s=>os.map(()=>ya(s)));
    const cross=Math.floor(a.s/12)!==Math.floor(b.s/12);
    for(let k=0;k+1<os.length;k++){const o0=os[k],o1=os[k+1],led=k===1,last=k===os.length-2,e=k===0?0.034:0.026;const p=[[a,o0,0,k],[a,o1,0,k+1],[b,o1,1,k+1],[b,o0,1,k]].map(([s,o,j,m])=>{const [x,z]=at(s,o);return [x,Y[j][m]+e,z];});
      const lp=[[a.s,o0],[a.s,o1],[b.s,o1],[b.s,o0]],n=p.map((v,j)=>nt(v[0],v[2],lp[j][1]));if(led){E.push([p,a.s]);continue;}
      const hex=k===0?NOSE:k===2?TEAKC:k===3||last?BRONZE:cross?STONE2:STONE,lay=k===2?1:k===3||last?0:3;q.q(p,lp,hex,lay,0,last?0.8:1,n,k===2?165:k===3?110:150);}
    {/* the land side's curb face, the nose's underside and the two ends: a slab, not a sheet */const f4=(v,hex,two)=>{const p=v.map(([s,o,d])=>{const [x,z]=at(s,o);return [x,s.y+0.03-d,z];}),lp=v.map(([s,o,d])=>[s.s+d,o]),n=[0.1,0.1,0.1,0.1];q.q(p,lp,hex,3,0,0.85,n,150);if(two)q.q(p.slice().reverse(),lp.slice().reverse(),hex,3,0,0.85,n,150);};
      f4([[b,W-0.05,0],[b,W-0.05,0.6],[a,W-0.05,0.6],[a,W-0.05,0]],BRONZE,true);f4([[b,-0.74,0.24],[b,0.5,0.24],[a,0.5,0.24],[a,-0.74,0.24]],NOSE,true);
      for(const e of [i===0?a:null,i+2===r.length?b:null])if(e){f4([[e,-0.74,0],[e,-0.74,0.24],[e,0.3,0.24],[e,0.3,0]],NOSE,true);f4([[e,0.3,0],[e,0.3,0.6],[e,W-0.05,0.6],[e,W-0.05,0]],STONE2,true);
        const d=e===a?-1:1,n=Math.max(2,Math.round((W-0.4)/1.25));for(let k=0;k<n;k++){const o0=0.35+(W-0.4)*k/n,o1=0.35+(W-0.4)*(k+1)/n,v=[[o0,0],[o1,0],[o1,1],[o0,1]].map(([o,t])=>{const [x,z]=at(e,o,d*t*APRON);return [x,(t?apronY(e,o,d):e.y)+0.027,z];}),lp=[[e.s,o0],[e.s,o1],[e.s+d*APRON,o1],[e.s+d*APRON,o0]];if(maskAt(v[2][0],v[2][2])===M.WATER||maskAt(v[3][0],v[3][2])===M.WATER)continue;q.q(v,lp,STONE,3,0,1,v.map((p,j)=>nt(p[0],p[2],lp[j][1])),150);}}}
    {/* the nose's outer face */const p=[[a,0],[a,1],[b,1],[b,0]].map(([s,d])=>{const [x,z]=at(s,-0.74);return [x,(s===a?Y[0][0]:Y[1][0])+0.034-0.24*d,z];});q.q(p,[[a.s,0],[a.s,0.24],[b.s,0.24],[b.s,0]],NOSE,3,0,0.92,[0.35,0.35,0.35,0.35],150);}}
  return [q.g(),E];}

function load(){Promise.all([new GLTFLoader().loadAsync('assets/props/harbour.glb'+VER),Q.low?null:img('assets/props/harbour_detail.jpg'+VER)]).then(([g,d])=>build(g,d?detTex(d):null)).catch(e=>{PW.err=String(e);console.warn('[pier] the files failed',e);});}
const NEARN=Q.low?0:18;let SRC=null;
function build(gltf,det){const src={},geo={};gltf.scene.traverse(o=>{if(o.isMesh)src[o.name]=o;});const G=k=>k in geo?geo[k]:(geo[k]=src[k]?unpack(src[k]):null);SRC=G;const T={rough:0.6,metal:0,env:0.7};
  const still=bodyMat(det,'still');twin(still,T);const led=ledMat();const grp=n=>{const g=new THREE.Group();g.name='pier_'+n;g.userData.noSun=false;scene.add(g);return g;};
  const W=PW.walk=grp('walk'),wh=[new Heap('still'),new Heap('still')],wl=new Heap('led'),put=(h,l,nm,m,k)=>{h[0].add(G(nm+'_0'),m);h[1].add(G(nm+'_1'),m);h[1].add(G(nm+'_2'),m);l.add(G(nm+'_LED'),m,0,k);};
  const [pg,E]=paving();wh[0].add(pg,null);{const L={P:[],N:[],L:[],I:[],n:0};for(const [p,s] of E){p.forEach((v,j)=>{L.P.push(...v);L.N.push(0,1,0);L.L.push(0.7*65535,(s%128)/128*65535,(j===1||j===2?1:0)*65535,0);});const o=L.n;L.n+=4;L.I.push(o,o+2,o+1,o,o+3,o+2);}wl.add(L,null);}
  for(const [nm,x,y,z,ry] of PW.furn)put(wh,wl,nm,T4(x,y,z,ry));
  /* the railing: two metre lengths along the spans the quay gave us */
  let nr=0;for(const sp of PW.rails||[]){let L=0;const c=[0];for(let i=1;i<sp.length;i++)c.push(L+=hyp(sp[i][0]-sp[i-1][0],sp[i][2]-sp[i-1][2]));if(L<0.6)continue;const n=Math.max(1,Math.round(L/2)),P=d=>{let i=1;while(i<c.length-1&&c[i]<d)i++;const f=clamp((d-c[i-1])/((c[i]-c[i-1])||1),0,1);return [0,1,2].map(k=>sp[i-1][k]+(sp[i][k]-sp[i-1][k])*f);};
    for(let i=0;i<n;i++){const a=P(L*i/n),b=P(L*(i+1)/n),d=hyp(b[0]-a[0],b[2]-a[2]);put(wh,wl,'RAIL',T4((a[0]+b[0])/2,(a[1]+b[1])/2+0.05,(a[2]+b[2])/2,Math.atan2(b[0]-a[0],b[2]-a[2]),-Math.atan2(b[1]-a[1],d),1,1,d/2));nr++;}}
  PW.stat.rail=nr;wh.forEach((h,l)=>{const me=h.mesh(still,'walk'+l);if(me){pbrMesh(me);W.add(me);cellCut(me,24,null,3);PW.meshes['walk'+l]=me;}});{const e=wl.mesh(led,'walk_led');if(e){W.add(e);PW.meshes.walkLed=e;}}
  setBoats();for(const MR of PW.marinas||[]){const HU=MR.HU,D=MR.dock=grp('docks_'+MR.name),h=[new Heap('still'),new Heap('still')],l=new Heap('led'),{XZ,by,ryU,ryV,u0}=MR;
    const line=(u,v,L,ry,along)=>{const n=Math.round(L/6)||1,k=L/n;for(let i=0;i<n;i++){const [x,z]=along==='u'?XZ(u+k*(i+0.5),v):XZ(u,v+k*(i+0.5));put(h,l,'DOCK',T4(x,by,z,ry,0,1,1,k/6),8);}};
    line(HU,MR.H0,MR.H1-MR.H0,ryV,'v');for(let v=MR.H0+6;v<MR.H1;v+=18)if(!MR.ways.some(w=>Math.abs(w.v-v)<3)){const [x,z]=XZ(HU-MW/2-0.22,v);put(h,l,'PILE',T4(x,by,z));}
    for(const r of MR.rows){line(u0,r.v,r.L,ryU,'u');for(let j=0;3+j*BAY<r.L;j++){const u=u0+3+j*BAY;for(const d of [-1,1]){const [x,z]=XZ(u,r.v+d*MW/2);put(h,l,'FING',T4(x,by,z,ryV+(d>0?0:PI)),8);const [a,b]=XZ(u,r.v+d*(MW/2+FL+0.3));put(h,l,'PILE',T4(a,by,b));if((j+(d>0?1:0))%2===0){const [c,e]=XZ(u+0.9,r.v+d*(MW/2-0.24));put(h,l,'POWER',T4(c,by,e,ryU));}}}
      for(let a=6;a<r.L;a+=24)for(const d of [-1,1]){const [x,z]=XZ(u0+a,r.v+d*(MW/2+1.5));addStreak(x,z,1.0,7,0x39c8ff,0.16,-1,MR.wy+0.03);}}
    for(const w of MR.ways){const g0=w.e+0.35,g1=HU-MW/2-0.1,n=12,sl=Math.atan2(w.top-by,g1-g0),k=hyp(g1-g0,w.top-by)/n;for(let i=0;i<n;i++){const f=(i+0.5)/n,[x,z]=XZ(g0+(g1-g0)*f,w.v);put(h,l,'GANG',T4(x,w.top+(by-w.top)*f,z,ryU,sl,1,1,k*1.002));}}
    h.forEach((q,i)=>{const me=q.mesh(still,'dock'+i);if(me){pbrMesh(me);D.add(me);MR['m'+i]=me;}});{const e=l.mesh(led,'dock_led');if(e)D.add(e);}
    D.userData.reflHull=true;boats(G,det,T,D,MR);}if(PW.boats.length)nearBoats(G,det,T);
  lamps();const prev=scene.onBeforeRender;let last=-1;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);const t=uTime.value;if(t===last)return;last=t;try{tick();}catch(e){if(!PW.err)console.warn('[pier] tick',e);PW.err=String(e);}};tick();PW.ready=true;}

function setBoats(){const B=PW.boats,n=Math.max(1,B.length),px=new Float32Array(n*2*4),c=new THREE.Color();B.forEach((b,i)=>{px.set([b.x,b.z,b.ry,b.ph],i*4);c.set(b.tint);px.set([c.r,c.g,c.b,b.lit?0.99:0],(n+i)*4);});
  /* (sRGB in, the light's own way: what Color.set gives) */
  const t=BTEX.value=new THREE.DataTexture(px,n,2,THREE.RGBAFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;BWY.value=PW.marinas[0]?PW.marinas[0].wy:0;PW.tex=t;PW.px=px;}
function boats(G,det,T,D,MR){const B=MR.boats;
  const far=bodyMat(Q.low?null:det,'far');twin(far,T);const h=new Heap('boat');for(const b of B)if(!Q.low||b.id%3)h.add(G(b.k+'_F_0'),null,b.id);const me=h.mesh(far,'boats_far');me.frustumCulled=true;{const [x,z]=MR.XZ(MR.u0+36,(MR.H0+MR.H1)/2);me.geometry.boundingSphere=new THREE.Sphere(new V3(x,MR.wy+4,z),150);}me.userData.noSun=true;pbrMesh(me);D.add(me);MR.far=me;}
function nearBoats(G,det,T){if(!NEARN)return;const D=new THREE.Group();D.name='pier_near';D.userData.reflHull=true;scene.add(D);const near=bodyMat(det,'near');twin(near,T);PW.near={};for(const k of KN){const hh=new Heap('boat');for(const l of [0,1,2])hh.add(G(k+'_'+l),null,0);const m=hh.mesh(near,'near_'+k),g=new THREE.InstancedBufferGeometry();for(const a of ['position','normal','color','det'])g.setAttribute(a,m.geometry.attributes[a]);g.setIndex(m.geometry.index);const id=new THREE.InstancedBufferAttribute(new Float32Array(NEARN),1);id.setUsage(THREE.DynamicDrawUsage);g.setAttribute('bid',id);g.instanceCount=0;m.geometry=g;m.frustumCulled=false;m.visible=false;m.userData.noSun=true;pbrMesh(m);D.add(m);PW.near[k]={m,g,id};}}
/* the nearest boats wear their full shape; the picture says which, so the far one goes the same moment */
let nT=0;function nearTick(){if(!PW.near)return;const now=performance.now();if(now<nT)return;nT=now+160;const p=camera.position,L=[];for(const b of PW.boats){const d=hyp(b.x-p.x,b.z-p.z,(b.MR.wy+2-p.y))-(b.near?4:0);if(d<46)L.push([d,b]);}L.sort((a,b)=>a[0]-b[0]);L.length=Math.min(L.length,NEARN);const set=new Set(L.map(q=>q[1]));let ch=false;for(const b of PW.boats)if(!!b.near!==set.has(b)){b.near=set.has(b);PW.px[(PW.boats.length+b.id)*4+3]=(b.near?1:0)+(b.lit?0.99:0);ch=true;}
  if(!ch)return;PW.tex.needsUpdate=true;for(const k of KN){const N=PW.near[k];let n=0;for(const b of set)if(b.k===k)N.id.array[n++]=b.id;N.id.needsUpdate=true;N.g.instanceCount=n;N.m.visible=n>0;}PW.stat.near=set.size;}

function lamps(){const A0=TERR.anchor;TERR.anchor=0;for(const f of PW.furn)if(f[0]==='LAMP'){const ry=f[4],l=addLight(f[1]+Math.cos(ry)*1.0,f[2]+5.2,f[3]-Math.sin(ry)*1.0,0xffe2b4,7,13);l.i0=7;PW.lights.push(l);}TERR.anchor=A0;}
/* (2026-12-25) the trees left standing on the promenade's stone grew straight out of the slabs: each has its square of earth under an iron grate, in a
   frame of darker stone, square to the quay */
let GRT=false;function grates(){GRT=true;const P=[],C=[],col=new THREE.Color(),q=(a,b,c,d,h)=>{col.setHex(h);for(const v of [a,b,c,a,c,d]){P.push(...v);C.push(col.r,col.g,col.b);}};let n=0;
  for(const t of TREES){if(maskAt(t.x,t.z)!==M.WALK)continue;const wk=walkAt(t.x,t.z,1.6),s=wk&&wk.q;if(!s)continue;const y=Math.max(heightAt(t.x,t.z),s.y+0.03)-0.04,X=(u,v,h)=>[t.x+s.tx*u+s.nx*v,y+h,t.z+s.tz*u+s.nz*v],R=(u0,v0,u1,v1,h,c)=>{const A=X(u0,v0,h),B=X(u1,v0,h),D=X(u1,v1,h),E=X(u0,v1,h),up=(B[2]-A[2])*(D[0]-A[0])-(B[0]-A[0])*(D[2]-A[2]);up>0?q(A,B,D,E,c):q(A,E,D,B,c);};
    R(-0.80,-0.80,0.80,0.80,0.050,0x5b554a);R(-0.68,-0.68,0.68,0.68,0.056,0x1d140d);
    for(const e of [-1,1]){R(e*0.655-0.025,-0.68,e*0.655+0.025,0.68,0.072,0x24272a);R(-0.68,e*0.655-0.025,0.68,e*0.655+0.025,0.072,0x24272a);R(e*0.02-0.012,-0.68,e*0.02+0.012,0.68,0.071,0x24272a);}
    for(let k=0;k<13;k++){const v=-0.60+k*0.1,g=Math.abs(v)<0.24?Math.sqrt(0.0576-v*v):0;for(const e of [-1,1])R(e<0?-0.66:g,v-0.019,e<0?-g:0.66,v+0.019,0.070,0x2b2f33);}
    for(let k=0;k<16;k++){const a=k/16*TAU,b=(k+1)/16*TAU,w=(r,t)=>X(Math.cos(t)*r,Math.sin(t)*r,0.073),A=w(0.225,a),B=w(0.27,a),D=w(0.27,b),E=w(0.225,b),up=(B[2]-A[2])*(D[0]-A[0])-(B[0]-A[0])*(D[2]-A[2]);up>0?q(A,B,D,E,0x24272a):q(A,E,D,B,0x24272a);}n++;}
  PW.stat.grates=n;if(!n)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));m.name='pierGrates';m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);}
function tick(){if(!GRT&&PW.runs&&PW.runs.length&&TREES.length)grates();const t0=performance.now(),dk=S.dayK??TOD.dayK??1,alive=S.noAlive?0:1;NIGHT.value.set(TOD.winK??(1-dk),TOD.lampK??(1-dk),alive,dk);SNOW.value=GROUND_SNOW.value||0;
  /* (docks and boats stay with the Alive layer off: a real marina lies in each of these basins, only its layout here is ours [Check]) */
  const m=PW.meshes,cx=camera.position.x,cz=camera.position.z;if(m.walk1){let d=1e9;for(const r of PW.runs)for(let i=0;i<r.length;i+=12)d=Math.min(d,hyp(r[i].x-cx,r[i].z-cz));m.walk1.visible=d<90;}for(const MR of PW.marinas||[])if(MR.m1){const [u,v]=MR.UV(cx,cz),d=hyp(Math.max(0,-u,u-MR.u0-90),Math.max(0,MR.H0-v,v-MR.H1));MR.m1.visible=d<70;}
  nearTick();PW.ms=performance.now()-t0;}
