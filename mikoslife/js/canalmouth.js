// ============================================================================
//  The canal mouth and the Mill bridge (2026-12-24, the owner: "the surrounding terrain of bota bota, inclusing the little road that leads
//  down to the river water, thats used for boats, the little water fall, the train tracks passing over bota bota" / "the bridge in rue mill
//  next to rue de la commune should be refined. add a walk pass underneath too. have LED lighting around to make it look modern.").
//  The still shapes are made in Blender (data/blender/canalmouth_build.py). This file:
//    - tells world.js, while it builds, what is open water, what is ramp, what it no longer has to draw (canalObject, one word a call)
//    - puts the pieces in place and merges them: one mesh a distance for the mouth, one for the bridge
//    - draws the falls (a smooth glide over the lip, thin sheets, a pool of foam), the barge's lit rooms, the light lines
//    - makes the ramp and the walk under the bridge walkable: LOW in world.js, two heights over one spot
//  REAL, from the owner's photos: the weir, the ramp, the rail bridge, the glass barge, the two arches. IMAGINED (Alive layer, S.noAlive
//  hides them): the walk under the bridge and the light lines on and under it.
//  Switch: ?canal=0 brings the old ones back.
// ============================================================================
import {THREE,PI,clamp,S,scene,camera,addObb,addLight,addStreak,uTime,TERR,SKY_REFL,VIBE} from './core.js';
import {M,MASK,mi,maskAt,terrainAt,waterYAt,WATER_Y,LOW,GROUND_SNOW} from './world.js';
import {Q} from './quality.js';
import {TOD} from './daytime.js';
import {twin,pbrMesh} from './pbr.js';
import {img,detTex} from './botabota.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const VER='?v=1',ON=!(typeof location!=='undefined'&&/[?&]canal=0\b/.test(location.search));
export const CM={on:ON,ready:false,err:null,rail:[],mill:null,pav:[],meshes:{},stat:{},ms:0};
if(typeof window!=='undefined')window.__canal=CM;
const hyp=Math.hypot,V3=THREE.Vector3;/* the lock gates under the Mill bridge, as mapped: two leaves in a V, its point toward the higher water */
const GT=[[345.6,962.8],[352.9,968.1],[360.1,963.4]],gateZ=x=>x<GT[1][0]?GT[0][1]+(x-GT[0][0])*(GT[1][1]-GT[0][1])/(GT[1][0]-GT[0][0]):GT[1][1]+(x-GT[1][0])*(GT[2][1]-GT[1][1])/(GT[2][0]-GT[1][0]);

// ---------------------------------------------------------------- where things stand (game metres)
/* the weir's crest, bent upstream; the ramp's head and way down; the barge's middle and long way; the rail bridge's two ends */
const CREST=[[432.6,604.4],[441.5,610.7],[451.2,607.75]],FO=[442,606];
const crestZ=x=>{const i=x<CREST[1][0]?0:1,[ax,az]=CREST[i],[bx,bz]=CREST[i+1];return az+(bz-az)*(x-ax)/(bx-ax);};
const upstream=(x,z)=>(z-crestZ(x))*(x<CREST[1][0]?0.816:0.956);/* metres above the lip (+) or below it (-) */
const RA=(()=>{const x=468.8,z=583.9,l=hyp(0.135,0.99),dx=0.135/l,dz=-0.99/l;return {x,z,dx,dz,ry:Math.atan2(dx,dz),L:34,T:4.88,B:-1.35,W:5.2};})();
const rampUV=(x,z)=>{const a=x-RA.x,b=z-RA.z;return [a*RA.dz-b*RA.dx,a*RA.dx+b*RA.dz];},rampXZ=(u,s)=>[RA.x+u*RA.dz+s*RA.dx,RA.z-u*RA.dx+s*RA.dz],rampY=s=>WATER_Y+RA.T+(RA.B-RA.T)*s/RA.L;
const BG={x:446.8,z:559.2,ry:Math.atan2(-0.150,0.989),w:10.4,l:29.5};
const RB=[[338.9,546.9],[446,638]],NSPAN=8;
/* the walk under the bridge: [x, y, z, nx, nz], n toward the water. Its line is the game's own quay, read in the finished town; data/blender/canalmouth_params.json has the same */
export const WALK={w:2.5,o:[349,957.55],p:[[353.211,1.27,925.5,0.9974,0.0715],[353.086,1.27,927.236,0.9974,0.0715],[352.963,1.27,928.956,0.9974,0.0715],[352.841,1.046,930.653,0.9974,0.0715],[352.721,0.806,932.33,0.9974,0.0715],[352.601,0.567,934.0,0.9974,0.0715],[352.482,0.328,935.667,0.9974,0.0715],[352.362,0.089,937.333,0.9974,0.0715],[352.243,-0.149,938.999,0.9974,0.0715],[352.124,-0.387,940.662,0.9974,0.0715],[352.005,-0.623,942.311,0.9974,0.0716],[351.889,-0.855,943.93,0.9974,0.0727],[351.771,-1.081,945.508,0.9969,0.0784],[351.639,-1.302,947.046,0.9954,0.0958],[351.472,-1.518,948.551,0.9917,0.1286],[351.249,-1.6,950.026,0.9849,0.1732],[350.954,-1.6,951.481,0.9747,0.2236],[350.583,-1.6,952.931,0.9627,0.2705],[350.145,-1.6,954.383,0.9533,0.3021],[349.67,-1.6,955.837,0.9488,0.3158],[349.18,-1.6,957.294,0.9476,0.3193],[348.685,-1.6,958.761,0.9474,0.32],[348.182,-1.6,960.25,0.9474,0.3202],[347.67,-1.6,961.766,0.9477,0.3193],[347.157,-1.6,963.3,0.9496,0.3133],[346.664,-1.6,964.832,0.9555,0.295],[346.224,-1.557,966.345,0.9657,0.2595],[345.86,-1.337,967.84,0.9775,0.2111],[345.577,-1.118,969.347,0.9873,0.1591],[345.365,-0.894,970.903,0.9935,0.1141],[345.206,-0.662,972.518,0.9963,0.0856],[345.077,-0.425,974.17,0.9973,0.0736],[344.958,-0.187,975.834,0.9975,0.0705],[344.841,0.051,977.5,0.9975,0.0701],[344.724,0.29,979.167,0.9975,0.07],[344.607,0.529,980.832,0.9975,0.07],[344.491,0.766,982.489,0.9975,0.07],[344.376,1.0,984.125,0.9975,0.07],[344.264,1.229,985.725,0.9975,0.07],[344.154,1.27,987.289,0.9975,0.07],[344.045,1.27,988.832,0.9975,0.07],[343.992,1.27,989.6,0.9975,0.07]]};
let WK=null;

// ---------------------------------------------------------------- what world.js asks while it builds
export function canalObject(k,a){if(!CM.on)return false;try{const f=ASK[k];return f?f(a)||false:false;}catch(e){if(!CM.err)console.warn('[canal]',k,e);CM.err=k+': '+e;return false;}}
const ASK={
  /* before the quays are planned: the weir is water from wall to wall, the ramp is ground that goes down to it, the barge's berth is river */
  mask({KIND,COB,CANALW,ELEV,EX0,EZ0,EW,EH,SF}){S.fernOff=(x,z)=>{const [u,s]=rampUV(x,z);return Math.abs(u)<5.5&&s>0&&s<30;};/* (no fern through the slabs by the ramp: banks.js) */const st=CM.stat,node=(x,z)=>{const i=Math.round(x-EX0),j=Math.round(z-EZ0);return i>=0&&j>=0&&i<EW&&j<EH?j*EW+i:-1;};let n=0;
    const up=CANALW[mi(440.5,614.5)];for(let z=602;z<=613;z++)for(let x=433;x<=448;x++){const q=mi(x+0.5,z+0.5);if(MASK[q]===M.WATER||MASK[q]===M.BLD||(x<435&&z<604)||Math.abs(upstream(x+0.5,z+0.5))>4.4)continue;MASK[q]=M.WATER;KIND[q]=0;n++;}/* (the map draws a footpath along the crest itself) */
    for(let z=600;z<=616;z++)for(let x=430;x<=449;x++){const q=mi(x+0.5,z+0.5);if(MASK[q]!==M.WATER)continue;CANALW[q]=upstream(x+0.5,z+0.5)>2.1?up:0;}st.weir=n;
    const wetNode=(x,z)=>{for(const [i,j] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]])if(maskAt(x+i,z+j)!==M.WATER)return false;return true;};
    for(let z=600;z<=616;z++)for(let x=432;x<=450;x++){const nd=node(x,z);if(nd>=0&&wetNode(x,z))ELEV[nd]=Math.min(ELEV[nd],upstream(x,z)>0?-69:-86);}
    /* the ramp: 6.6 m of ground from the service road into the river, cut down to its slab */
    let r=0;for(let z=546;z<=586;z++)for(let x=462;x<=482;x++){const q=mi(x+0.5,z+0.5),[u,s]=rampUV(x+0.5,z+0.5);if(q<0)continue;
      if(Math.abs(u)<=3.35&&s>=0&&s<=26.6){MASK[q]=M.WALK;KIND[q]=3;COB[q]=SF.CONCRETE;CANALW[q]=0;r++;}
      else if(Math.abs(u)<=3.35&&s>26.6&&s<34){if(MASK[q]!==M.WATER){MASK[q]=M.WATER;CANALW[q]=0;}}
      else if(Math.abs(u)<15&&s>6&&s<34&&z<579&&(u>0?x<484:x>462)&&MASK[q]===M.WALK&&terrainAt(x+0.5,z+0.5)<-1.4){MASK[q]=M.PARK;COB[q]=SF.GRASS;}/* (the garden path stops at the ramp's wall) */
      const nd=node(x,z),[u2,s2]=rampUV(x,z);if(nd>=0&&Math.abs(u2)<3.7&&s2>0.4&&s2<34)ELEV[nd]=Math.floor((rampY(s2)-0.05)*10);}st.ramp=r;
    CM.cut=()=>{for(let z=546;z<=586;z++)for(let x=462;x<=482;x++){const nd=node(x,z),[u,s]=rampUV(x,z);if(nd>=0&&Math.abs(u)<3.7&&s>0.4&&s<34)ELEV[nd]=Math.min(ELEV[nd],Math.floor((rampY(s)-0.12)*10));}};/* (cut again once the paths have been smoothed: their gentle slope had filled it) */
    /* the barge lies in the river, not on a block of ground */
    let b=0;for(let z=542;z<=576;z++)for(let x=439;x<=455;x++){const q=mi(x+0.5,z+0.5);if(q<0||MASK[q]===M.WATER)continue;const c=Math.cos(BG.ry),s=Math.sin(BG.ry),dx=x+0.5-BG.x,dz=z+0.5-BG.z,u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<BG.w/2+1.6&&Math.abs(v)<BG.l/2+1.5&&x>=442){MASK[q]=M.WATER;KIND[q]=0;CANALW[q]=0;b++;}}
    for(let z=542;z<=576;z++)for(let x=439;x<=456;x++){let wet=true;for(const [i,j] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]])if(maskAt(x+i,z+j)!==M.WATER)wet=false;const nd=node(x,z);if(wet&&nd>=0&&ELEV[nd]/10>WATER_Y-1.2)ELEV[nd]=Math.round((WATER_Y-1.5)*10);}st.berth=b;
    /* scraps of road and lawn left hanging in the lock under the Mill bridge */
    const sw=CANALW[mi(352.5,975.5)];let c=0;for(let z=951;z<=973;z++)for(let x=345;x<=360;x++){const q=mi(x+0.5,z+0.5),in_=z>=952||x>=351;if(!in_||(x===345&&z>967)||(x>=359&&z>961))continue;if(MASK[q]!==M.WATER&&MASK[q]!==M.BRIDGE&&MASK[q]!==M.BLD){MASK[q]=M.WATER;KIND[q]=0;c++;}CANALW[q]=z+0.5>gateZ(x+0.5)+0.8?sw:0;}
    for(let z=952;z<=973;z++)for(let x=345;x<=359;x++){const nd=node(x,z);if(nd>=0&&!(x<346&&z>967))ELEV[nd]=Math.min(ELEV[nd],-89);}st.lock=c;
    /* what a walker stands on: the slab itself, not the ground's one metre steps */
    /* the slabs beside its walls: stood on, not in (2026-12-27) */LOW.push({x0:RA.x-11,x1:RA.x+15,z0:550,z1:RA.z+3,f:(x,z)=>{const [u,v]=rampUV(x,z),w=Math.abs(u);if(w<3.4||w>4.78||v<2.6||v>26.5)return NaN;const k=Math.sign(u);let e=rampXZ(k*5.3,v);if(maskAt(...e)===M.WATER)e=rampXZ(k*4.6,v);return maskAt(...e)===M.WATER?NaN:terrainAt(...e)+0.15;}});
    LOW.push({x0:RA.x-5,x1:RA.x+9,z0:554,z1:RA.z+1,f:(x,z)=>{const [u,s]=rampUV(x,z);return Math.abs(u)<2.95&&s>0.2&&s<27.5&&maskAt(x,z)!==M.WATER?rampY(s)+0.01:NaN;}});
    walkInit();},
  /* once more after the lock walls and the slivers: nothing walks back onto the weir */
  mask2({KIND,CANALW}){let n=0;for(let z=602;z<=613;z++)for(let x=433;x<=448;x++){const q=mi(x+0.5,z+0.5);if(MASK[q]===M.WATER||MASK[q]===M.BLD||(x<435&&z<604)||Math.abs(upstream(x+0.5,z+0.5))>4.4)continue;MASK[q]=M.WATER;KIND[q]=0;CANALW[q]=upstream(x+0.5,z+0.5)>2.1?CANALW[mi(440.5,614.5)]:0;n++;}CM.stat.weir2=n;},
  /* no quay wall across the ramp's foot */
  noquay({x,z}){if(x>433.6&&x<448&&Math.abs(upstream(x,z))<4.2&&z>603)return true;if(x>345.8&&x<353.5&&z>965&&z<973)return true;if(x<462||x>482||z<550||z>564)return false;const [u,s]=rampUV(x,z);return Math.abs(u)<3.3&&s>18;},
  bld({x,z}){return hyp(x-446.4,z-554.6)<4;},
  rail({ax,az,bx,bz,ym}){const mx=(ax+bx)/2,mz=(az+bz)/2;if(mx<330||mx>455||mz<538||mz>648)return false;CM.rail.push([ax,az,bx,bz,ym]);return true;},
  /* Rue Mill's outer sidewalk is on the bridge itself, behind the arch (the owner's photo); the path over the lock gates is the gates' own */
  lanes({roads,ABS,EXT}){const M0=roads.find(r=>r.b&&r.veh&&r.n==='Rue Mill'&&r.L>70&&r.L<110&&r.seg);if(!M0)return;const g=M0.seg[0];let n=0,out=0;
    for(const r of roads){if(!r.b||r.veh||!r.seg||!r.L)continue;const p=rAt(r,r.L/2),dx=p.x-g.ax,dz=p.z-g.az,u=dx*g.tx+dz*g.tz,o=-dx*g.tz+dz*g.tx;if(u<10||u>76||o>6||o<-13)continue;
      if(r.L>60&&Math.abs(p.tx*g.tx+p.tz*g.tz)>0.9){ABS.add(r);out=Math.max(out,-o+(r.w||2.2)/2);n++;}else if(r.L<26&&hyp(p.x-352.9,p.z-967)<6){ABS.add(r);n++;}}
    if(out>4)EXT.set(M0,{p:0,m:out-(M0.w||6.6)/2});CM.stat.lanes=[n,+out.toFixed(2)];},
  /* the ramp stays cut: the pass that lifts low ledges to the bank leaves it alone */
  keep({x,z}){const [u,s]=rampUV(x,z);return Math.abs(u)<4&&s>0&&s<34;},
  mill({r,Y,hp,hm,QGAPS}){if(!r.flat||!(r.L>70&&r.L<110))return false;const m=r.seg[Math.floor(r.seg.length/2)];if(hyp((m.ax+m.bx)/2-360,(m.az+m.bz)/2-971)>30)return false;CM.mill={r,Y,hp,hm};if(WK&&QGAPS)for(const i of [1,WK.p.length-2]){const e=WK.p[i];QGAPS.push({x:e[0]-e[3]*0.1,z:e[2]-e[4]*0.1,r:1.45});}return true;},
  pav({ob,g}){CM.pav.push([ob.cx,ob.cz,ob.w,ob.d,ob.ry,g].map(v=>+v.toFixed(3)));return !!PAVS&&PAVS.some(q=>hyp(q[0]-ob.cx,q[1]-ob.cz)<0.6&&Math.abs(q[2]-ob.w)<0.4&&Math.abs(q[3]-ob.d)<0.4);},
  foam({x,z}){return (x>425&&x<456&&z>592&&z<618)||(x>338&&x<400&&z>940&&z<1000);},
  tidy({TREES,MODEL_LIST,kill}){let n=0;const bad=(x,z)=>{const [u,s]=rampUV(x,z);if(Math.abs(u)<5.7&&s>-6&&s<34)return true;return !!WK&&walkAt(x,z,1.2)!==null;};
    for(const L of [TREES,MODEL_LIST])for(let i=L.length-1;i>=0;i--)if(bad(L[i].x,L[i].z)){kill(L[i].x,L[i].z,0.4);L.splice(i,1);n++;}CM.stat.tidied=n;},
  solid(ctx){solids(ctx);load();}};
/* the spa garden's pavilions, as the map gives them: [x, z, width, depth, turn, ground], the same list as in canalmouth_params.json */
const PAVS=[[404.8,559.15,5.87,14.789,-0.227,-4.7],[428.976,556.39,10.344,15.05,-0.105,-4.7],[417.906,554.838,6.471,15.337,-0.105,-4.7],[413.692,574.41,10.593,23.906,-0.157,-4.7],[416.3,587.1,7.485,4.48,-0.14,-4.7]];

// ---------------------------------------------------------------- the walk under the bridge
function walkInit(){if(!WALK.p)return;const p=WALK.p,s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+hyp(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of p){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[2]);z1=Math.max(z1,q[2]);}
  WK={p,s,L:s[s.length-1]};const B=3.2;LOW.push({x0:x0-B,x1:x1+B,z0:z0-0.2,z1:z1+0.2,f:(x,z,y,d)=>{const q=walkAt(x,z,0.18);if(!q)return NaN;if(d===d&&d>q.y+1.6&&!(y!==undefined&&y<d-1.3))return NaN;return q.y;}});}/* (someone up on the deck stays on the deck) */
/* where a point lies on the walk: how far along, how far out from the wall, its boards' height; null when off it by more than m */
function walkAt(x,z,m=0){let best=null;const {p,s}=WK;for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],dx=b[0]-a[0],dz=b[2]-a[2],L=hyp(dx,dz);if(L<0.01)continue;const t=((x-a[0])*dx+(z-a[2])*dz)/(L*L);if(t<-0.02||t>1.02)continue;const f=clamp(t,0,1),nx=a[3]+(b[3]-a[3])*f,nz=a[4]+(b[4]-a[4])*f,o=(x-a[0]-dx*f)*nx+(z-a[2]-dz*f)*nz;if(o<-m||o>WALK.w+m)continue;const e=Math.abs(o-WALK.w/2);if(!best||e<best.e)best={s:s[i]+L*f,o,y:a[1]+(b[1]-a[1])*f,e};}return best;}

// ---------------------------------------------------------------- colliders, at build time (heights are absolute)
function solids({DECK,QGAPS}){if(CM.cut)CM.cut();const A0=TERR.anchor;TERR.anchor=0;const ob=(x,z,hx,hz,ry,top,bot)=>addObb(x,z,hx,hz,ry,top,bot);
  for(const s of [-1,1]){const a=rampXZ(s*3.32,14.8);ob(a[0],a[1],0.36,11.8,RA.ry,WATER_Y+6.1,WATER_Y-3);}/* the ramp's two walls and their rails */
  ob(BG.x,BG.z,BG.w/2+0.1,BG.l/2+0.1,BG.ry,WATER_Y+8.6,WATER_Y-4);
  {const dx=RB[1][0]-RB[0][0],dz=RB[1][1]-RB[0][1],L=hyp(dx,dz),ry=Math.atan2(dx,dz);for(let i=1;i<NSPAN;i++){const f=i/NSPAN,x=RB[0][0]+dx*f,z=RB[0][1]+dz*f,y=railY();ob(x,z,0.95,0.95,ry,y-3.1,-12);ob(x,z,2.55,0.78,ry,y-2,y-3.1);}}
  if(CM.mill){const {r,Y,hp,hm}=CM.mill,{w0,w1}=r.flat;const at=(s,o)=>{const q=rAt(r,s);return [q.x-q.tz*o,q.z+q.tx*o,Math.atan2(q.tx,q.tz)];};
    for(const sd of [-1,1])for(const [a,b] of [[MS0,w0-1],[w1+1,MS1]])for(let s=a;s<b;s+=1.6){const l=Math.min(1.6,b-s),q=at(s+l/2,sd*((sd>0?hp:hm)+0.05)),y=Y(s+l/2);ob(q[0],q[1],0.17,l/2,q[2],y+1.1,y-0.8);}}
  if(WK){const {p}=WK,W=WALK.w;let n=0;for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],L=hyp(b[0]-a[0],b[2]-a[2]);if(L<0.05)continue;const ry=Math.atan2(b[0]-a[0],b[2]-a[2]),mx=(a[0]+b[0])/2,mz=(a[2]+b[2])/2,nx=(a[3]+b[3])/2,nz=(a[4]+b[4])/2,y=(a[1]+b[1])/2,dy=Math.abs(b[1]-a[1])/2;
      ob(mx+nx*(W+0.02),mz+nz*(W+0.02),0.06,L/2+0.05,ry,y+1.1+dy,y-0.6);if(y<WTOP-0.35)ob(mx-nx*0.12,mz-nz*0.12,0.1,L/2+0.02,ry,y+0.9,y-0.6);}
    /* over open water the walk's own cells carry it; under the bridge LOW does */
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of p){x0=Math.min(x0,q[0]-3);x1=Math.max(x1,q[0]+3);z0=Math.min(z0,q[2]);z1=Math.max(z1,q[2]);}
    for(let z=Math.floor(z0);z<=z1;z++)for(let x=Math.floor(x0);x<=x1;x++){const k=mi(x+0.5,z+0.5),q=walkAt(x+0.5,z+0.5,0.45);if(!q||MASK[k]!==M.WATER||(DECK&&DECK[k]===DECK[k]))continue;MASK[k]=M.BRIDGE;if(DECK)DECK[k]=q.y;n++;}
    for(const [i,sg] of [[0,-1],[p.length-1,1]]){const e=p[i];ob(e[0]+e[3]*W/2+e[4]*0.02*sg,e[2]+e[4]*W/2,W/2,0.07,Math.atan2(-e[4],e[3]),e[1]+1.1,e[1]-0.6);}
    CM.shut=[1,p.length-2].map(i=>{const e=p[i],c=ob(e[0]-e[3]*0.15,e[2]-e[4]*0.15,0.12,1.7,Math.atan2(e[4],e[3])+PI/2,-1e9,-1e9);if(c)c.y0=e[1];return c;}).filter(Boolean);CM.stat.walk=n;}/* (with the Alive layer off the walk is gone: its two ends are shut) */
  TERR.anchor=A0;}
const WTOP=1.27,MS0=16.6,MSM=52.3,MS1=85.2;/* along Rue Mill: the west arch's foot, the middle pier, the east arch's foot */
const railY=()=>CM.rail.length?CM.rail[0][4]:-0.67;
const rAt=(r,s)=>{s=clamp(s,0,r.L);for(const g of r.seg)if(s<=g.s0+g.l+1e-6){const u=s-g.s0;return {x:g.ax+g.tx*u,z:g.az+g.tz*u,tx:g.tx,tz:g.tz};}const g=r.seg[r.seg.length-1];return {x:g.bx,z:g.bz,tx:g.tx,tz:g.tz};};

// ---------------------------------------------------------------- materials
const NIGHT={value:new THREE.Vector4(0,0,1,0)},SNOW={value:0};/* x windows, y lamps, z alive, w day */
const key=(m,k)=>{m.customProgramCacheKey=()=>'canal1|'+k;return m;};
function bodyMat(det,two,wy){const m=new THREE.MeshLambertMaterial({vertexColors:true,side:two?THREE.DoubleSide:THREE.FrontSide});m.name='canal_body';const full=!!det,U={uDet:{value:det},uWy:{value:wy}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uNight:NIGHT,uCSnow:SNOW});
    sh.vertexShader='attribute vec4 det;varying vec2 vDU;varying vec4 vDT;varying vec3 vTu,vTv,vWp;varying float vUpY;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vDT=det;vUpY=normal.y;vWp=position;{float a=det.y;vec3 tu=(a<1.5)?vec3(0.0,0.0,1.0):(a<3.5)?vec3(1.0,0.0,0.0):vec3(0.0,1.0,0.0);vec3 tv=(a<0.5)?vec3(1.0,0.0,0.0):(a<2.5)?vec3(0.0,1.0,0.0):(a<4.5)?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);
       vDU=vec2(dot(position,tu)*0.25,dot(position,tv)*0.5);vTu=normalMatrix*tu;vTv=normalMatrix*tv;}`);
    let f=(full?'uniform highp sampler2DArray uDet;\n':'')+`uniform vec4 uNight;uniform float uCSnow,uWy;varying vec2 vDU;varying vec4 vDT;varying vec3 vTu,vTv,vWp;varying float vUpY;
      float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}\n`+sh.fragmentShader;
    f=f.replace('#include <color_fragment>',`diffuseColor.rgb*=pow(vColor.rgb,vec3(1.32))*0.80;/* (the town's light is strong: a colour as chosen comes out one step too pale) */float cLed=step(15.5,vDT.x),cLay=vDT.x-16.0*cLed;
      ${full?'float bOn=step(0.5,cLay);vec4 bDt=texture(uDet,vec3(vDU,max(cLay-1.0,0.0)));diffuseColor.rgb*=mix(1.0,bDt.b*2.0,bOn);':''}
      {float st=step(2.5,cLay)*step(cLay,4.5);vec2 q=vec2(dot(vWp.xz,vec2(0.77,0.64)),vWp.y);float dn=cn(q*vec2(0.9,0.35)+3.0),sk=cn(vec2(q.x*3.1,q.y*0.28))*0.6+cn(vec2(q.x*9.0,q.y*0.5))*0.4,wall=1.0-smoothstep(0.3,0.7,abs(vUpY));
       /* stone and concrete: weed at the waterline, a dark damp band over it, rain runs down the walls, moss where it stays wet */
       float h=vWp.y-uWy;diffuseColor.rgb*=mix(vec3(1.0),mix(vec3(0.46,0.48,0.40),vec3(1.0),smoothstep(0.15,1.3,h+(dn-0.5)*0.9)),st);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.16,0.20,0.09),st*smoothstep(0.42,0.05,h+(sk-0.5)*0.4)*0.8);
       diffuseColor.rgb*=1.0-st*wall*0.34*smoothstep(0.52,0.80,sk);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.80,0.90,0.62),st*0.5*smoothstep(0.55,0.85,cn(q*vec2(0.5,0.6)+9.0))*smoothstep(4.0,0.5,h));}
      {float sn=uCSnow*smoothstep(0.55,0.9,vUpY)*0.85;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.9,0.93,0.97),sn);}`);
    f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      ${two?'normal=normalize(vNormal);':''}${full?'normal=normalize(normal+(vTu*(bDt.r-0.5)+vTv*(bDt.g-0.5))*(bOn*0.9));':''}`);
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vDT.z/255.0;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vDT.w/255.0*0.8;');
    f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vColor.a*uNight.y*mix(vec3(1.0,0.76,0.48)*1.9,vec3(0.34,0.84,1.0)*4.2*uNight.z,cLed);`);/* (what its own windows, lamps and light lines throw on it, baked in Blender) */
    sh.fragmentShader=f;};
  return key(m,'body'+(two?2:1)+(full?'f':'l'));}

/* the light lines. kind: 1 the pale dashes on the blue beam, 2 the arches and lamp posts, 3 under the beams, 7 the walk's handrail, 8 its edges, 9 its ceiling (all imagined: the Alive layer); 4 the barge's front, 5 lamp heads, 6 red, 0 green */
function ledMat(){const m=new THREE.MeshBasicMaterial({color:0xffffff});m.name='canal_led';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uNight:NIGHT,uTime});sh.vertexShader='attribute vec4 led;varying vec4 vL;varying vec3 vLp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=led;vLp=position;');
    sh.fragmentShader='uniform vec4 uNight;uniform float uTime;varying vec4 vL;varying vec3 vLp;\n'+sh.fragmentShader.replace('#include <color_fragment>',`{
      float k=floor(vL.x*10.0+0.5),s=vL.y*128.0,on=uNight.y,al=uNight.z;vec3 c;
      float a=dot(vLp.xz,vec2(0.82,0.57));/* one slow wave runs over the whole bridge, ice blue to sea green, with a violet crest that crosses it every half minute */
      float w=0.5+0.5*sin(a*0.09-uTime*0.35),v=smoothstep(0.86,1.0,sin(a*0.045-uTime*0.21));vec3 cy=mix(vec3(0.16,0.72,1.0),vec3(0.12,1.0,0.78),w);cy=mix(cy,vec3(0.72,0.38,1.0),v);
      float ed=0.65+0.35*smoothstep(0.0,0.3,min(vL.z,1.0-vL.z));
      if(k==1.0)c=mix(vec3(0.62,0.90,1.0),cy,0.45)*1.3*al;else if(k==2.0)c=cy*1.55*al;else if(k==3.0)c=mix(cy,vec3(1.0),0.08)*1.4*al;
      else if(k==7.0)c=vec3(1.0,0.86,0.66)*1.5*al;else if(k==8.0)c=cy*1.35*al;else if(k==9.0){float p=smoothstep(0.75,1.0,sin(s*0.32-uTime*1.15));c=mix(cy,vec3(1.0),0.10+0.35*p)*(1.0+0.6*p)*al;}
      else if(k==4.0)c=vec3(1.0,0.78,0.48)*1.4;else if(k==5.0)c=vec3(1.0,0.93,0.80)*2.2;else{float g=step(0.5,fract(uTime/46.0));bool red=k==6.0;on=1.0;c=(red?vec3(1.0,0.12,0.08):vec3(0.08,1.0,0.42))*(red?mix(1.7,0.10,g):mix(0.10,1.7,g));}/* (the lock's light changes now and then) */
      vec3 off=k==6.0||k==0.0?vec3(0.0):vec3(0.55,0.58,0.58)*(0.25+0.6*uNight.w);diffuseColor.rgb=mix(off,c*ed,k==6.0||k==0.0?1.0:on);}`);};
  return key(m,'led');}

/* glass one looks into: rooms of their true size, each its own (kinds of room in lk.y: 0 the barge's restaurant, 1 its bar upstairs, 2 the roof room, 3 and on the garden's cabins) */
function glassMat(rooms){const m=new THREE.MeshLambertMaterial({color:0xffffff});m.name='canal_glass';const n=Math.max(1,rooms.length),U={uRC:{value:rooms.map(r=>new V3(...r.c))},uRH:{value:rooms.map(r=>new V3(...r.h))},uRK:{value:rooms.map(r=>new V3(r.core[0],r.core[1],r.kind||0))}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uNight:NIGHT,uTime,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z});
    sh.vertexShader='attribute vec4 lk;attribute vec4 lrgb;varying vec4 vLK;varying vec3 vLC,vBP,vBD,vBN;varying vec2 vLU;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLK=lk;vLC=lrgb.rgb;vLU=uv;vBP=position;vBN=normal;vBD=((modelMatrix*vec4(position,1.0)).xyz-cameraPosition)*mat3(modelMatrix);');
    sh.fragmentShader=`uniform vec4 uNight;uniform float uTime;uniform vec3 uSkyH,uSkyZ,uRC[${n}],uRH[${n}],uRK[${n}];varying vec4 vLK;varying vec3 vLC,vBP,vBD,vBN;varying vec2 vLU;
      float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
      vec3 gSky(vec3 r){return r.y>0.0?mix(uSkyH,uSkyZ,smoothstep(0.0,0.7,r.y)):uSkyH*mix(0.75,0.28,smoothstep(0.0,-0.35,r.y));}
      vec4 gRoom(vec3 c,vec3 h,vec3 k,vec3 o,vec3 d){vec3 p=o-c,id=1.0/(d+vec3(1e-5)*(step(vec3(0.0),d)*2.0-1.0));vec3 tb=(sign(d)*h-p)*id;float t=min(tb.x,min(tb.y,tb.z));int f=t==tb.y?(d.y>0.0?1:0):(t==tb.x?2:3);
        if(k.x>0.05){vec2 a=(-k.xy-p.xz)*id.xz,b=(k.xy-p.xz)*id.xz,lo=min(a,b),hi=max(a,b);float t0=max(lo.x,lo.y),t1=min(hi.x,hi.y);if(t0>0.0&&t0<t1&&t0<t){t=t0;f=lo.x>lo.y?4:5;}}
        vec3 q=p+d*t;float y=(q.y+h.y)/(2.0*h.y),kd=k.z;vec2 g=q.xz/vec2(1.7,2.1),gi=floor(g),gf=fract(g)-0.5;float r0=length(gf*vec2(1.7,2.1));
        vec3 wm=kd<0.5?vec3(1.0,0.76,0.40):kd<1.5?vec3(1.0,0.62,0.30):kd<2.5?vec3(1.0,0.88,0.70):vec3(1.0,0.80,0.58);
        /* the lamps hang in rows under the ceiling: their globes are on the look's own way */
        vec3 gl=vec3(0.0);{float hy=h.y-(kd<0.5?0.75:0.55);float tl=(hy-p.y)*id.y;if(tl>0.0&&tl<t){vec2 e=(p+d*tl).xz/vec2(1.7,2.1);vec2 ef=(fract(e)-0.5)*vec2(1.7,2.1);float rr=length(ef);gl=wm*(exp(-rr*rr*90.0)*2.4+exp(-rr*rr*7.0)*0.18);}}
        if(f==1){float j=smoothstep(0.42,0.46,abs(fract(q.z/0.85)-0.5));return vec4(mix(vec3(0.10,0.09,0.08),vec3(0.42,0.31,0.19),j)*(0.5+0.6*exp(-r0*1.6))+gl,0.0);}
        if(f==0){float pl=0.84+0.16*step(0.07,fract(q.x*5.5+step(1.0,mod(q.z,2.0))*0.5));vec3 fl=mix(vec3(0.55,0.40,0.24),vec3(0.36,0.24,0.15),step(0.5,kd)*step(kd,1.5))*pl;float tb2=1.0-smoothstep(0.40,0.43,r0),ch=1.0-smoothstep(0.17,0.20,length(vec2(abs(gf.x*1.7)-0.62,gf.y*2.1)));/* (tables and their chairs, seen from outside) */
          fl=mix(fl,kd<0.5?vec3(0.95,0.72,0.20):vec3(0.30,0.24,0.20),ch*0.85);fl=mix(fl,vec3(0.88,0.84,0.76),tb2);return vec4(fl*(0.30+0.95*exp(-r0*r0*0.8))+wm*exp(-r0*r0*160.0)*1.2+gl,0.0);}
        if(f>=4){float a=f==4?q.z:q.x;/* the core: the restaurant's yellow tiles and pass, the bar's wall of bottles */
          vec3 w;if(kd<0.5){vec2 tl=fract(vec2(a*6.0+step(0.5,fract(y*8.0))*0.5,y*16.0));w=vec3(0.93,0.66,0.14)*(0.82+0.18*step(0.08,min(tl.x,tl.y)))*(0.9+0.2*gh(floor(vec2(a*6.0,y*16.0))));float hat=step(0.36,y)*step(y,0.62)*step(abs(fract(a/3.4)-0.5),0.33);w=mix(w,vec3(1.0,0.90,0.70)*1.3,hat);}
          else{float sh=fract(y*7.0),bt=gh(vec2(floor(a*11.0),floor(y*7.0)));vec3 bc=mix(vec3(0.75,0.36,0.10),mix(vec3(0.16,0.42,0.24),vec3(0.85,0.80,0.66),step(0.66,bt)),step(0.33,bt));float bo=step(0.12,sh)*step(sh,0.45+0.35*bt)*smoothstep(0.5,0.3,abs(fract(a*11.0)-0.5));w=mix(vec3(0.20,0.12,0.07),bc*1.25,bo*step(0.38,y));w+=vec3(1.0,0.66,0.32)*0.25*smoothstep(0.2,0.0,sh)*step(0.38,y);}
          return vec4(w*(0.45+0.75*smoothstep(1.0,0.45,y))+gl,0.0);}
        float a=f==2?q.z:q.x;float mu=smoothstep(0.03,0.05,abs(fract(a/1.25)-0.5)*1.25-0.56);float pt=smoothstep(0.50,0.62,gn(vec2(a*2.6,q.y*3.0)))*smoothstep(-0.1,-h.y,q.y-0.7);vec3 w=mix(vec3(0.26,0.19,0.11)*(0.6+0.5*y),vec3(0.04),mu);w=mix(w,vec3(0.13,0.24,0.09),pt*0.8);return vec4(w+gl,(1.0-mu)*(1.0-pt*0.8));}
      `+sh.fragmentShader.replace('#include <color_fragment>',`
      vec3 gE;{int i=int(floor(vLK.z*10.0+0.5));vec3 c=vec3(0.0),h=vec3(1.0),k=vec3(0.0);for(int j=0;j<${n};j++)if(j==i){c=uRC[j];h=uRH[j];k=uRK[j];}
      vec3 d=normalize(vBD),N=normalize(vBN);float cv=clamp(-dot(d,N),0.05,1.0),F=0.05+0.95*pow(1.0-cv,5.0);float on=uNight.x,day=uNight.w;vec4 r=gRoom(c,h,k,vBP,d);vec3 rf=reflect(d,N);rf.xz+=(vec2(gn(vLU*0.7+vLK.w*7.0),gn(vLU*0.7+9.0+vLK.w*5.0))-0.5)*0.05;
      vec3 in_=r.rgb*mix(vec3(1.0),vLC*1.2,0.5)*(on*1.15+0.34*day*(1.0-on))+gSky(d)*r.w*0.55;
      /* plants on the sill, just inside the glass */
      vec3 U_=normalize(cross(vec3(0.0,1.0,0.0),N));vec2 pq=vLU+vec2(dot(d,U_),d.y)/cv*0.22;float lf=smoothstep(0.52,0.60,gn(pq*vec2(5.0,6.5)+vLK.w*31.0)*0.7+gn(pq*vec2(13.0,15.0)+vLK.w*11.0)*0.3+0.32*(1.0-pq.y/0.75))*step(0.45,fract(vLK.w*13.0))*step(k.z,2.5);in_=mix(in_,vec3(0.10,0.22,0.06)*(0.35+on*0.9+day*0.9)*(0.6+0.8*gn(pq*17.0)),lf*smoothstep(1.0,0.5,pq.y));
      gE=in_*(1.0-F)*0.96+gSky(rf)*F;diffuseColor.rgb=vec3(0.0);}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;');};
  return key(m,'glass'+n);}

// ---------------------------------------------------------------- the falls: a strip that runs with the water over the lip, and the foam it makes
function fallsGeo(){const N=64,pr=[[-3.4,0.0],[-1.8,0.012],[-0.7,0.0],[-0.12,-0.045],[0.12,-0.12],[0.36,-0.34],[0.60,-0.74],[0.80,-1.22],[0.94,-1.68],[1.02,-2.06]],up=waterYAt(440.5,616.5),P=[],U=[],I=[];let arc=0;const A=pr.map((q,i)=>i?(arc+=hyp(q[0]-pr[i-1][0],q[1]-pr[i-1][1])):0);
  const L=[];for(let i=0;i<=N;i++){const x=CREST[0][0]+(CREST[2][0]-CREST[0][0])*i/N,k=clamp((x-CREST[1][0])/0.9*0.5+0.5,0,1),nx=0.577*(1-k)-0.292*k,nz=-(0.816*(1-k)+0.956*k),l=hyp(nx,nz);/* (downstream, the bend rounded) */L.push([x,crestZ(x),nx/l,nz/l]);}
  let sx=0;for(let i=0;i<=N;i++){const [x,z,nx,nz]=L[i];if(i)sx+=hyp(x-L[i-1][0],z-L[i-1][1]);pr.forEach((q,j)=>{P.push(x+nx*q[0],up+q[1],z+nz*q[0]);U.push(sx,A[j]);});if(i<N)for(let j=0;j<pr.length-1;j++){const a=i*pr.length+j,b=a+pr.length;I.push(a,b,a+1,b,b+1,a+1);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();g.userData={up,drop:up-WATER_Y};
  /* the pool: a sheet just over the river, 13 m down from the foot of the falls (its v: metres from the crest) */
  const F=[],FU=[],FI=[],GX=18,GZ=22,seg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return hyp(x-a[0]-dx*t,z-a[1]-dz*t);};
  for(let j=0;j<=GZ;j++)for(let i=0;i<=GX;i++){const x=432.5+i,z=590.5+j,d=Math.min(seg(x,z,CREST[0],CREST[1]),seg(x,z,CREST[1],CREST[2]))*(z>crestZ(clamp(x,CREST[0][0],CREST[2][0]))?-1:1);F.push(x,WATER_Y+0.035,z);FU.push(x,d-0.4);if(i<GX&&j<GZ){const a=j*(GX+1)+i,b=a+GX+1;FI.push(a,b,a+1,b,b+1,a+1);}}
  const f=new THREE.BufferGeometry();f.setAttribute('position',new THREE.Float32BufferAttribute(F,3));f.setAttribute('uv',new THREE.Float32BufferAttribute(FU,2));f.setIndex(FI);f.computeVertexNormals();return [g,f];}
const WN=`float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}float wf(vec2 p){return wn(p)*0.55+wn(p*2.1+7.0)*0.3+wn(p*4.3+3.0)*0.15;}\n`;
function fallsMat(pool){const m=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:pool,depthWrite:!pool});m.name=pool?'canal_foam':'canal_falls';
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uTime,uNight:NIGHT,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z,uCSnow:SNOW});sh.vertexShader='varying vec2 vFU;varying vec3 vFW,vFN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFU=uv;vFW=position-cameraPosition;vFN=normal;');
    sh.fragmentShader='uniform float uTime,uCSnow;uniform vec4 uNight;uniform vec3 uSkyH,uSkyZ;varying vec2 vFU;varying vec3 vFW,vFN;vec3 fE;\n'+WN+sh.fragmentShader.replace('#include <color_fragment>',pool?`{
      float d=vFU.y,t=uTime;vec2 p=vec2(vFU.x,d-t*0.55);p+=vec2(wn(p*0.7+t*0.10),wn(p*0.7+5.0-t*0.08))*0.9;float n=wf(p*2.3+wn(p*0.9)*1.6),c=abs(wf(p*1.7+vec2(0.0,t*0.06)+wn(p*0.8+3.0)*1.3)-0.5)*2.0;
      float boil=smoothstep(2.6,0.0,d)*(0.72+0.5*wf(vec2(vFU.x*2.6,d*2.2-t*2.4))),lace=smoothstep(0.22,0.03,c)*smoothstep(12.0,2.0,d),raft=smoothstep(0.54,0.72,n)*smoothstep(11.0,2.5,d);
      float fo=clamp(boil+lace*0.75+raft*0.6,0.0,1.0),churn=smoothstep(9.5,1.5,d)*(0.55+0.45*wf(p*0.6+4.0))*0.62;float a=max(fo,churn)*smoothstep(13.4,10.0,d+(wn(p*0.5)-0.5)*3.0)*smoothstep(-0.1,0.25,d);vec3 foam=mix(vec3(0.93,0.94,0.92),vec3(0.80,0.74,0.58),smoothstep(2.0,8.0,d)*(0.35+0.65*wn(p*0.45+2.0)));foam=mix(mix(vec3(0.34,0.32,0.19),vec3(0.46,0.42,0.26),wf(p*1.9)),foam,smoothstep(0.05,0.55,fo));/* white where it falls, tan where it has drifted */
      diffuseColor=vec4(foam,a*0.94);fE=vec3(0.0);}`:`{
      float v=vFU.y,t=uTime,fall=smoothstep(3.2,3.9,v),u=vFU.x;/* quick and smooth over the lip, then torn into thin threads */
      float run=v*(1.0+0.35*fall)-t*(0.9+fall*2.6);float th=wn(vec2(u*7.5+wn(vec2(u*0.8,run*0.3))*1.4,run*0.55))*0.6+wn(vec2(u*19.0,run*0.9))*0.4;float wide=wn(vec2(u*0.55,2.0))*0.6+wn(vec2(u*1.7,t*0.05))*0.4;
      vec3 deep=mix(vec3(0.062,0.080,0.050),vec3(0.20,0.19,0.095)*(0.75+0.5*th),fall*0.9);float white=fall*smoothstep(0.56-0.14*smoothstep(4.0,5.6,v),0.92,th+(wide-0.5)*0.55)*0.8+smoothstep(5.25,5.85,v)*0.5*(0.6+0.6*th);
      float rip=smoothstep(0.62,0.80,wn(vec2(u*2.2,run*1.6)))*0.10*(1.0-fall);diffuseColor.rgb=mix(deep,vec3(0.90,0.92,0.89),clamp(white,0.0,0.92))+rip;
      vec3 N=normalize(vFN+vec3((wn(vec2(u*3.0,run*1.2))-0.5)*0.16,0.0,(wn(vec2(u*2.0+4.0,run*1.7))-0.5)*0.20));if(!gl_FrontFacing)N=-N;if(N.y<0.0)N=-N;vec3 d=normalize(vFW);float F=0.02+0.98*pow(1.0-clamp(-dot(d,N),0.0,1.0),5.0);vec3 r=reflect(d,N);fE=mix(uSkyH,uSkyZ,smoothstep(0.0,0.6,abs(r.y)))*F*(1.0-clamp(white,0.0,1.0))*0.8;}`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=fE;');};
  return key(m,pool?'foam':'falls');}

// ---------------------------------------------------------------- the pieces, merged
const T4=(x,y,z,ry=0,rx=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0,'YXZ')),new V3(sx,sy,sz));
function unpack(o){const s=o.geometry,p=s.attributes.position,q=s.attributes._on,n=p.count,k=o.scale.x,P=new Float32Array(n*3),N=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=p.getX(i)*k;P[i*3+1]=p.getY(i)*k;P[i*3+2]=p.getZ(i)*k;let x=q.getX(i),y=q.getY(i);const z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=(1-Math.abs(y))*(x>=0?1:-1),b=(1-Math.abs(x))*(y>=0?1:-1);x=a;y=b;}const l=1/(hyp(x,y,z)||1);N[i*3]=x*l;N[i*3+1]=y*l;N[i*3+2]=z*l;}
  const raw=a=>a?(a.isInterleavedBufferAttribute?null:a.array):null;return {P,N,C:raw(s.attributes.color),D:raw(s.attributes._det),L:raw(s.attributes._led),I:s.index.array,n};}
class Heap{constructor(kind){this.k=kind;this.l=[];}
  add(g,m,led){if(g)this.l.push([g,m,led]);}
  mesh(mat,name){if(!this.l.length)return null;let n=0,ni=0;for(const [g] of this.l){n+=g.n;ni+=g.I.length;}const P=new Float32Array(n*3),N=new Int8Array(n*4),W=this.k==='led'?4:0,C=W?null:new Uint8Array(n*4),D=W?new Uint16Array(n*4):new Uint8Array(n*4),I=n>65535?new Uint32Array(ni):new Uint16Array(ni);let o=0,io=0;const v=new V3(),nm=new THREE.Matrix3();
    for(const [g,m,led] of this.l){nm.getNormalMatrix(m);for(let i=0;i<g.n;i++){v.fromArray(g.P,i*3).applyMatrix4(m).toArray(P,(o+i)*3);v.fromArray(g.N,i*3).applyMatrix3(nm).normalize();N[(o+i)*4]=v.x*127;N[(o+i)*4+1]=v.y*127;N[(o+i)*4+2]=v.z*127;}
      if(W)D.set(g.L,o*4);else{C.set(g.C,o*4);D.set(g.D,o*4);if(led)for(let i=0;i<g.n;i++)D[(o+i)*4]+=16;}for(let i=0;i<g.I.length;i++)I[io+i]=g.I[i]+o;o+=g.n;io+=g.I.length;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));if(W)g.setAttribute('led',new THREE.BufferAttribute(D,4,true));else{g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.setAttribute('det',new THREE.BufferAttribute(D,4));}
    g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();const me=new THREE.Mesh(g,mat);me.name=name;me.matrixAutoUpdate=false;this.l=null;CM.stat[name]=ni/3|0;return me;}}
/* shapes drawn here because the game's own ground decides them: quads with a colour, a surface and a shade */
class Quads{constructor(){this.P=[];this.N=[];this.C=[];this.D=[];this.I=[];this.n=0;}
  q(a,b,c,d,hex,lay=0,ax=0,sh=1,night=0,ro=230,me=0){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=hyp(nx,ny,nz)||1;for(const p of [a,b,c,d]){this.P.push(...p);this.N.push(nx/l,ny/l,nz/l);const s=Array.isArray(sh)?sh[(this.n)%4]:sh;this.C.push((hex>>16&255)*s,(hex>>8&255)*s,(hex&255)*s,night*255);this.D.push(lay,ax,ro,me);this.n++;}const o=this.n-4;this.I.push(o,o+1,o+2,o,o+2,o+3);}
  box(m,sx,sy,sz,hex,lay,sh=1,night=0){const v=(x,y,z)=>new V3(x*sx/2,y*sy/2,z*sz/2).applyMatrix4(m).toArray();for(const [A,B,Cc,Dd] of [[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]])this.q(v(...A),v(...B),v(...Cc),v(...Dd),hex,lay,0,sh,night);}
  g(){return {P:new Float32Array(this.P),N:new Float32Array(this.N),C:new Uint8Array(this.C),D:new Uint8Array(this.D),I:this.I,n:this.n};}}

function load(){Promise.all([new GLTFLoader().loadAsync('assets/props/canalmouth.glb'+VER),Q.low?null:img('assets/props/canalmouth_detail.jpg'+VER)]).then(([g,d])=>place(g,d?detTex(d):null)).catch(e=>{CM.err=String(e);console.warn('[canal] the files failed',e);});}
function place(gltf,det){const X=gltf.scene.userData,src={},geo={};gltf.scene.traverse(o=>{if(o.isMesh)src[o.name]=o;});const G=k=>k in geo?geo[k]:(geo[k]=src[k]?unpack(src[k]):null);
  const site={mouth:[new Heap(),new Heap(),new Heap()],mill:[new Heap(),new Heap(),new Heap()],walk:[new Heap(),new Heap(),new Heap()]},leds={mouth:new Heap('led'),mill:new Heap('led'),walk:new Heap('led')};
  const put=(s,nm,m,led)=>{for(let l=0;l<3;l++)site[s][l].add(G(nm+'_'+l),m,led);leds[s].add(G(nm+'_LED'),m);};
  /* the rail bridge: eight spans, seven columns */
  if(CM.rail.length){const y=railY(),dx=RB[1][0]-RB[0][0],dz=RB[1][1]-RB[0][1],L=hyp(dx,dz),ry=Math.atan2(dx,dz);for(let i=0;i<NSPAN;i++){const f=(i+0.5)/NSPAN;put('mouth','SPAN',T4(RB[0][0]+dx*f,y,RB[0][1]+dz*f,ry,0,1,1,L/NSPAN/17.57));if(i){const e=i/NSPAN;put('mouth','PIER',T4(RB[0][0]+dx*e,y,RB[0][1]+dz*e,ry));}}}
  put('mouth','FALLS',T4(FO[0],WATER_Y,FO[1]));put('mouth','RAMP',T4(...(([x,z])=>[x,WATER_Y,z])(rampXZ(0,17)),RA.ry));put('mouth','BARGE',T4(BG.x,WATER_Y,BG.z,BG.ry));if(src.PAVS_0)put('mouth','PAVS',T4(...X.pavo));
  {/* a path of pale slabs along each ramp wall: it covers the seam between the cut and the lawn */const q=new Quads();for(const s of [-1,1])for(let a=2.6;a<26.4;a+=1.4){const b=Math.min(26.5,a+1.385),pt=(u,v,e)=>{const [x,z]=rampXZ(u,v),[x2,z2]=rampXZ(s*5.3,v);let y=terrainAt(x2,z2);if(maskAt(x2,z2)===M.WATER)y=terrainAt(...rampXZ(s*4.6,v));return [x,y+e,z];};
      /* (2026-12-27: laid proud of the lawn on a kerb of its own, so the grass no longer bites into its edge; a little narrower, the stone of the walls) */const hx=[0xa9a293,0xb1aa9b,0xa39c8e][Math.round(a/1.4)%3],o=4.75,A=[pt(s*3.4,a,0.16),pt(s*o,a,0.14),pt(s*o,b,0.14),pt(s*3.4,b,0.16)],dn=(p,d)=>[p[0],p[1]-d,p[2]],K=[A[1],A[2],dn(A[2],0.9),dn(A[1],0.9)];if(s>0){q.q(A[0],A[3],A[2],A[1],hx,3,0,0.94);q.q(K[0],K[1],K[2],K[3],0x8f8878,3,0,0.85);}else{q.q(A[0],A[1],A[2],A[3],hx,3,0,0.94);q.q(K[3],K[2],K[1],K[0],0x8f8878,3,0,0.85);}
      for(const [e,w] of [[a,a<2.7],[b,b>26.4]])if(w){const p=pt(s*3.4,e,0.16),r=pt(s*o,e,0.14),B=[p,r,dn(r,0.9),dn(p,0.9)];if((s>0)===(e===a))q.q(B[0],B[1],B[2],B[3],0x8f8878,3,0,0.85);else q.q(B[3],B[2],B[1],B[0],0x8f8878,3,0,0.85);}}site.mouth[0].add(q.g(),new THREE.Matrix4());}
  if(CM.mill)mill(put,site.mill,leds.mill);
  if(WK&&src.WALK_0)put('walk','WALK',T4(WALK.o[0],0,WALK.o[1]),true);
  /* one body material a site: the weed and the damp sit on each place's own water */
  const T={rough:0.7,metal:0,env:0.5},GR={};for(const s of ['mouth','mill','walk']){const wy=s==='mouth'?WATER_Y:-2.8,m1=bodyMat(det,true,wy);const g=GR[s]=new THREE.Group();g.name='canal_'+s;twin(m1,T);
    site[s].forEach((h,l)=>{if(Q.low&&l)return;const me=h.mesh(m1,'canal_'+s+l);if(!me)return;pbrMesh(me);g.add(me);CM.meshes[s+l]=me;});const e=leds[s].mesh(CM.led||(CM.led=ledMat()),'canal_led_'+s);if(e){g.add(e);CM.meshes['led_'+s]=e;}scene.add(g);}
  GR.mouth.userData.reflHull=GR.mill.userData.reflHull=true;CM.groups=GR;
  /* the barge's rooms, and the garden cabins' */
  const kinds={BARGE:[0,1,2]};for(const nm of ['BARGE','PAVS']){const o=src[nm+'_LIT'];if(!o)continue;const u=unpack(o),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(u.P,3));g.setAttribute('normal',new THREE.BufferAttribute(u.N,3));for(const [a,b] of [['uv','uv'],['_lk','lk'],['color','lrgb']])g.setAttribute(b,o.geometry.attributes[a]);g.setIndex(o.geometry.index);g.computeBoundingSphere();
    const me=new THREE.Mesh(g,glassMat((X.rooms[nm]||[]).map((r,i)=>({...r,kind:(kinds[nm]||[])[i]??3+i}))));me.name='canal_glass_'+nm;if(nm==='BARGE'){me.position.set(BG.x,WATER_Y,BG.z);me.rotation.y=BG.ry;}else me.position.set(...X.pavo);GR.mouth.add(me);CM.meshes['glass_'+nm]=me;}
  const [fg,pg]=fallsGeo(),fm=new THREE.Mesh(fg,fallsMat(false)),pm=new THREE.Mesh(pg,fallsMat(true));fm.name='canal_falls';pm.name='canal_foam';pm.renderOrder=2;scene.add(fm,pm);CM.meshes.falls=fm;CM.meshes.foam=pm;
  lamps();const prev=scene.onBeforeRender;let last=-1;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);const t=uTime.value;if(t===last)return;last=t;try{tick();}catch(e){if(!CM.err)console.warn('[canal] tick',e);CM.err=String(e);}};tick();CM.ready=true;}

/* Rue Mill's deck, laid along the game's own road line: asphalt, kerbs, a walk and a cycle lane on the river side, beams underneath, then the arches */
function mill(put,H,led){const {r,Y,hp,hm}=CM.mill,rw=(r.w||6.6)/2,q=new Quads(),at=(s,o,dy=0)=>{const p=rAt(r,s);return [p.x-p.tz*o,Y(clamp(s,0,r.L))+dy,p.z+p.tx*o];};
  const strip=(a,b,o0,o1,dy,hex,lay,ax=0,sh=1)=>q.q(at(a,o0,dy),at(a,o1,dy),at(b,o1,dy),at(b,o0,dy),hex,lay,ax,sh),face=(a,b,o,y0,y1,hex,s)=>s>0?q.q(at(a,o,y0),at(b,o,y0),at(b,o,y1),at(a,o,y1),hex,0,0):q.q(at(b,o,y0),at(a,o,y0),at(a,o,y1),at(b,o,y1),hex,0,0);
  const A=MS0-1.5,B=MS1+1.5,wide=hm-rw>1.5,sd=wide?-1:1,wo=wide?hm:hp;/* (the wide side carries the walk) */
  for(let s=A;s<B-0.01;s+=1.7){const e=Math.min(B,s+1.7);strip(s,e,-rw+0.02,rw-0.02,0.03,0x4d5054,3,0);
    if(wo-rw>1){const cy=Math.min(2.2,(wo-rw)*0.48);const lo=(x,y)=>sd<0?[-y,-x]:[x,y];let [a,b]=lo(rw,rw+cy);strip(s,e,a,b,0.10,0x5b6a66,3,0);[a,b]=lo(rw+cy,wo-0.12);strip(s,e,a,b,0.15,0xbcb6aa,3,0);[a,b]=lo(rw+cy-0.07,rw+cy+0.07);strip(s,e,a,b,0.16,0xdedacb,0);face(s,e,sd*rw,0.03,0.12,0xc4beb2,-sd);}
    if(Math.floor(s/5.1)!==Math.floor((s-1.7)/5.1))strip(s,Math.min(B,s+2.9),-0.06,0.06,0.042,0xd9b13a,0);
    for(const o of [-rw+0.28,rw-0.28])strip(s,e,o-0.05,o+0.05,0.042,0xdcdacf,0);
    /* the dark underside and its crossbeams */
    strip(e,s,-hm,hp,-0.47,0x4b4e50,3,1,0.75);const m=(s+e)/2,c=at(m,(hp-hm)/2,-0.68),p=rAt(r,m);q.box(T4(c[0],c[1],c[2],Math.atan2(p.tx,p.tz)),hp+hm-0.2,0.42,0.30,0x33383a,2,0.85,0.12);}
  H[0].add(q.g(),new THREE.Matrix4(),true);
  for(const [s0,s1,nm] of [[MS0,MSM,'ARCHW'],[MSM,MS1,'ARCHE']])for(const d of [-1,1]){const o=d*((d>0?hp:hm)+0.02),a=at(s0,o),b=at(s1,o),dx=b[0]-a[0],dz=b[2]-a[2],l=hyp(dx,dz),ry=Math.atan2(dx,dz)+(d>0?PI:0),sl=Math.atan2(b[1]-a[1],l)*(d>0?1:-1);
    put('mill',nm,T4((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,ry,sl,1,1,l/(nm==='ARCHW'?35.5:32.5)),true);}
  {const p=rAt(r,MSM),ry=Math.atan2(p.tx,p.tz);for(const d of [-1,1]){const a=at(MSM,d*((d>0?hp:hm)+0.45));put('mill','MIDPIER',T4(a[0],a[1]+0.35,a[2],ry+PI/2));}
    let i=0;for(const s of [21,42,62,82]){const d=i++%2?-1:1,a=at(s,d*((d>0?hp:hm)+0.05)),t=rAt(r,s);put('mill','LAMP',T4(a[0],a[1],a[2],Math.atan2(t.tx,t.tz)+(d>0?PI:0)));}}
  /* the lock's gate, shut, holding the upper basin back: two leaves in a V */
  for(const [x,z] of [GT[0],GT[2]]){const dx=GT[1][0]-x,dz=GT[1][1]-z,l=hyp(dx,dz);put('mill','GATE',T4(x,-2.35,z,Math.atan2(-dz,dx),0,l/8.9,1,1));}
  /* the lock's west bank under the road, in the same grey blocks: the map leaves it ragged there */
  {const w=new Quads(),y1=1.36,y0=-9.4,X=345.55,Z=951.45;for(const [a,b,c,d,ax] of [[351.45,Z,X,Z,2],[X,Z,X,967.75,1]]){const n=Math.ceil(hyp(c-a,d-b)/2.5);for(let i=0;i<n;i++){const p=[a+(c-a)*i/n,b+(d-b)*i/n],q=[a+(c-a)*(i+1)/n,b+(d-b)*(i+1)/n];for(const [h0,h1] of [[y0,-4],[-4,-1.3],[-1.3,y1]])w.q([q[0],h0,q[1]],[p[0],h0,p[1]],[p[0],h1,p[1]],[q[0],h1,q[1]],0x9a978f,4,ax,1);}}
    w.q([X-1.9,y1,Z-1.2],[X-1.9,y1,967.9],[X+0.12,y1,967.9],[X+0.12,y1,Z-1.2],0xb9b4a8,3,0,1);w.q([X,y1,Z-1.3],[X,y1,Z+0.12],[351.5,y1,Z+0.12],[351.5,y1,Z-1.3],0xb9b4a8,3,0,1);H[0].add(w.g(),new THREE.Matrix4());}
  for(const [nm,x,z,ry] of [['SIGNAL',349.2,949.5,PI*0.5],['RING',346.0,983,PI*0.5],['RING',349.4,940,PI*0.5]]){if(maskAt(x,z)===M.WATER)continue;put('mill',nm,T4(x,terrainAt(x,z),z,ry));const t=TERR.anchor;TERR.anchor=0;addObb(x,z,0.12,0.12,0,terrainAt(x,z)+3,terrainAt(x,z)-1);TERR.anchor=t;}}

/* what the lights throw on the water and the walls near them */
function lamps(){const A0=TERR.anchor;TERR.anchor=0;CM.lights=[];const L=(x,y,z,c,i,r)=>{const l=addLight(x,y,z,c,i,r);l.i0=i;CM.lights.push(l);};
  if(CM.mill){const {r,Y,hp,hm}=CM.mill;for(const s of [24,34.5,45,60,69,78])for(const d of [-1,1]){const p=rAt(r,s),o=d*((d>0?hp:hm)+0.6),x=p.x-p.tz*o,z=p.z+p.tx*o;if(maskAt(x,z)===M.WATER)addStreak(x-p.tz*d*0.8,z+p.tx*d*0.8,1.4,9,0x56cfff,0.30,-1,waterYAt(x,z)+0.03);if(s===34.5||s===69)L(x,Y(s)+1.6,z,0x6fd6ff,2.2,9);}
    if(WK){const n=WK.p.length;for(const f of [0.32,0.5,0.68]){const q=WK.p[Math.round(f*(n-1))];L(q[0]+q[3]*1.3,q[1]+1.9,q[2]+q[4]*1.3,0x8fdcff,2.4,7);}}}
  TERR.anchor=A0;for(const v of [-10,-3,4,11]){const c=Math.cos(BG.ry),s=Math.sin(BG.ry);for(const u of [-7.2,7.2])addStreak(BG.x+u*c+v*s,BG.z-u*s+v*c,1.6,8,0xffc070,0.30,-1,WATER_Y+0.03);}}

// ---------------------------------------------------------------- once a frame
let al=-1;
function tick(){const t0=performance.now(),dk=S.dayK??TOD.dayK??1,alive=S.noAlive?0:1;NIGHT.value.set(TOD.winK??(1-dk),TOD.lampK??(1-dk),alive,dk);SNOW.value=GROUND_SNOW.value||0;
  if(al!==alive){al=alive;const w=CM.groups&&CM.groups.walk;if(w)w.visible=!!alive;for(const l of CM.lights||[])l.i=alive?l.i0:0;if(CM.shut)for(const c of CM.shut){c.top=alive?-1e9:c.y0+1.6;c.bottom=alive?-1e9:c.y0-1.5;}}
  const m=CM.meshes,cx=camera.position.x,cz=camera.position.z,dm=hyp(cx-430,cz-585),dl=hyp(cx-360,cz-970);
  if(m.mouth1)m.mouth1.visible=dm<190;if(m.mouth2)m.mouth2.visible=dm<75;if(m.mill1)m.mill1.visible=dl<150;if(m.mill2)m.mill2.visible=dl<65;if(m.walk1)m.walk1.visible=dl<120;if(m.foam)m.foam.visible=dm<420;CM.ms=performance.now()-t0;}
