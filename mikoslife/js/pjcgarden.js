// ============================================================================
//  MIKO — Place De La Dauversière, the raised garden at the top of Place Jacques-Cartier, made in Blender (2026-12-24, Step 5, the owner:
//  "yes please go ahead, if you want please add more focused blender builds")
//  world.js calls pjcGarden(what, ctx) at these moments. Answer true to take the old thing's place, false to leave it:
//    'ground'  {G}      before anything is placed on the ground: shape the three levels here (trees, benches and lamps then stand on them)
//    'settle'  {G}      after the pavements have been smoothed: put back any edge the smoothing softened
//    'area'    {a}      each park area before the old lawn, hedges and bushes are built on it
//    'steps'   {r}      each mapped flight of steps before the old one is built
//    'build'   {G}      after the parks: place the model, its colliders and its lights
//  G = {D, M, OFS, terrainAt, heightAt, maskAt, setMask(x,z,m), getY(x,z), setY(x,z,y) (1 m grid, 10 cm steps), addObb, place, addLight,
//       addHalo, TREES, LANDMARKS, inTown(x,z)}
//  THE FRAME: u runs down the lane from Notre-Dame Street, v away from the lane, metres (data/blender/pjc_garden_build.py has the same).
//  THE GROUND HAS THREE READERS, and each needs its own answer:
//    - Miko (core.js groundAt asks world.heightAt): the exact floors and every tread, 15 cm a step, worked out here (floorAt). Outside the walls
//      she gets the ground as it was before this file touched it, so the lane does not climb toward a wall's foot
//    - people and dogs (world.js heightAt, the 1 m grid): flat levels and a slope over each flight. The grid cannot hold a 15 cm riser
//    - the drawn ground (world.js buildGround, a corner every 2 m): it would cut through the floors, so while its heights are read, and only
//      then, the grid holds other numbers: the lane carried on under the wall, the lawn where the game's own grass shows, the rest well below
//  THE MODEL is one mesh and one draw: three versions by distance in one index list (near under 25 m, middle to 80 m, far), and one shader
//  that also moves what moves (the sails, leaves, the rope, chessmen, sparrows), folds away what the season or the Alive switch leaves out,
//  and lays the snow. It wears the square's shared sheet (pjcsheet.js).
//  INVENTED, on the Alive layer (S.noAlive takes it away): the chess game, the table laid for a dog, the hollows in the steps, the breathing
//  sails, the tapping rope, the sparrows, the mayor's winter scarf.
//  ?garden=0 keeps the old flat lawn.
// ============================================================================
import {THREE,clamp,S,scene,camera,addObb,addLight,addHalo,uTime,uWind,TERR,SKY_REFL,VIBE,world,GROUND_ID} from './core.js';
import {PED_ROADS,GROUND_SNOW,AUDIT} from './world.js';
import {Q} from './quality.js';
import {TOD,CLK} from './daytime.js';
import {twin,pbrMesh} from './pbr.js';
import {on,alive} from './signals.js';
import {sfx,AU} from './audio.js';
import {SHEET_GLSL,sheetUniforms} from './pjcsheet.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const ON=typeof location!=='undefined'&&!/[?&]garden=0\b/.test(location.search);/* (on since 2026-12-24, seen better than the flat lawn at 14:00, 19:30 and in snow; ?garden=0: the old lawn) */
const FILE='assets/props/pjc_garden.glb',VER='?v=3';
export const GARDEN={on:ON,ready:false,err:null,mesh:null,lod:-1,force:null,ms:0,n:null};if(typeof window!=='undefined')window.__garden=GARDEN;

// ---------------------------------------------------------------- the frame and the measures (the same as in pjc_garden_build.py)
const AX=218,AZ=-417.9,UX=0.8742,UZ=0.4856,RY=-Math.atan2(UZ,UX);
const X=(u,v)=>AX+u*UX+v*UZ,Zz=(u,v)=>AZ+u*UZ-v*UX,Uu=(x,z)=>(x-AX)*UX+(z-AZ)*UZ,Vv=(x,z)=>(x-AX)*UZ-(z-AZ)*UX;
const L0=11.8,L1=10.6,L2=9.4,L3=8.5,TR=0.34,RI=0.15,W=51,H=38.2;
const RUNS=[[12.6,8,L0,L1],[29.1,8,L1,L2],[40.9,6,L2,L3]];/* top edge, risers, from, to */
const LANE=[[0,15.2,L0],[17.6,31.2,L1],[33.7,43,L2],[45.4,51,L3]];/* the wall by the lane: from, to, the level it holds */
const BACK=[[1,13,12.95],[13,18.4,12.6],[18.4,29,11.95],[29,35.2,11.05],[35.2,42,9.82],[42,51,8.92]];/* the wall at the back: from, to, the cap's top */
/* the game's own ground round the garden, read in the finished town on 2026-12-24 (data/blender/pjc_garden_ground.json; each list starts at -2) */
const G_LANE=[11.8,11.8,11.79,11.73,11.72,11.66,11.62,11.54,11.48,11.37,11.36,11.21,11.22,11.1,11.02,10.96,10.9,10.78,10.72,10.61,10.5,10.38,10.32,10.22,10.15,10.09,10.0,9.95,9.97,9.82,9.71,9.67,9.59,9.5,9.37,9.24,9.1,8.92,8.66,8.46,8.23,8.05,7.95,7.87,7.79,7.71,7.69,7.61,7.57,7.5,7.5,7.44,7.4,7.4,7.4,7.41,7.4,7.43],
  G_ND=[11.8,11.8,11.8,11.87,11.9,11.9,11.9,11.96,12.0,12.0,12.0,12.02,12.09,12.1,12.1,12.1,12.1,12.1,12.11,12.18,12.2,12.2,12.2,12.2,12.2,12.2,12.2,12.25,12.3,12.32,12.38,12.39,12.4,12.39,12.45,12.45,12.5,12.5,12.5,12.53,12.6,12.6,12.6,12.6,12.6,12.64],
  G_EAST=[7.4,7.41,7.43,7.49,7.5,7.5,7.5,7.5,7.5,7.5,7.5,7.51,7.58,7.6,7.6,7.6,7.6,7.62,7.68,7.7,7.7,7.7,7.7,7.7,7.75,7.79,7.8,7.8,7.8,7.8,7.86,7.89,7.9,7.9,7.9,7.9,7.9,7.9,7.9,7.93,8.0,8.0,8.0,8.0,8.0,8.0],
  G_BACK=[12.6,12.6,12.6,12.74,12.8,12.8,12.81,12.77,12.81,12.77,12.73,12.77,12.78,12.75,12.66,12.65,12.6,12.45,12.37,12.29,12.14,12.12,11.91,11.87,11.8,11.7,11.55,11.43,11.32,11.26,11.08,10.99,10.9,10.82,10.7,10.64,10.53,9.96,8.9,8.79,8.66,8.6,8.52,8.45,8.36,8.27,8.2,8.19,8.1,8.1,8.02,8.0,8.0,8.0,8.0,8.0,8.0,8.0];
const tab=(a,t)=>{const q=clamp(t+2,0,a.length-1.001),i=q|0;return a[i]+(a[i+1]-a[i])*(q-i);};
const lane=u=>tab(G_LANE,u),nd=v=>tab(G_ND,v),east=v=>tab(G_EAST,v),back=u=>tab(G_BACK,u);
const TREES=[[3.1,25.7],[3.1,21],[3,16.2],[3,11.4],[3,6.7],[10.8,25.2],[11,20.9],[11,16.1],[10.7,11.5],[10.6,6.7],[10.7,2.1],[33.2,35.2],[32.9,2.3],[38.4,11.2],[38.4,16],[44.2,6.5],[44.2,11.3],[44.2,16],[44.1,25.6],[44.3,34.9],[49.2,1.9],[49.2,6.4],[49.2,11.2],[49.2,15.9],[49.2,20.8],[49.2,25.6],[49.3,34.9]];
const TABLES=[[21,7.6,L1,0.12],[24.4,10.6,L1,-0.2],[20.8,14.4,L1,0.05],[24.6,19.8,L1,0.3],[20.4,23.4,L1,-0.1],[36.4,21.2,L2,1.5],[37,6.4,L2,-0.15],[36.6,13.6,L2,0.2],[37,28.2,L2,1.4],[47.1,13.6,L3,0.1],[47.2,22.8,L3,1.62]];
const TUBS=[[17.05,10.9,L1],[17.05,14.4,L1],[17.05,17.9,L1],[17.05,22.4,L1],[17.05,25.8,L1],[32.9,7.4,L2],[32.9,12.2,L2],[32.9,17,L2],[32.9,23.8,L2],[39.3,21.4,L2],[39.3,26.2,L2],[43.9,21,L3],[48.9,29.6,L3]];
const POLES=[[17.4,8.3],[17.4,9.4],[17.5,19.6],[27.3,5.2],[27.4,13.6],[27.3,22.6]],ROPE=[17.5,19.6],BRONZE=[22,35.5],PANEL=[10.35,27.95],TAP=[22.6,1.35];

// ---------------------------------------------------------------- the floors
/* the level along u: exact treads, or the slope the 1 m grid holds over them */
function level(u,slope){for(const [u0,n,a,b] of RUNS){if(u<u0)return a;const e=u0+(n-1)*TR;if(u<e)return slope?a+(b-a)*clamp((u-u0+0.08)/(e-u0+0.16),0,1):a-(Math.floor((u-u0)/TR)+1)*RI;}return L3;}
const capAt=u=>{for(const b of BACK)if(u<=b[1])return b[2];return 8.92;};
/* the strip behind the back wall, up to the path of the governor's garden */
const strip=(u,v)=>{const b=back(u),c=Math.min(b,capAt(u)-0.08);return c+(b+0.03-c)*clamp((v-38.45)/1.3,0,1);};
/* the garden's floor at (u, v), or null where it is not the garden's */
function floorAt(u,v,slope=false){
  if(v>38.45)return u>=1&&u<=38.2&&v<41.1?strip(u,v):null;
  if(v<0.55){/* the gaps in the lane wall: their aprons, and the third one's steps */
    if(v<-0.45)return null;const f=clamp((v+0.45)/1,0,1);
    if(u>=15.2&&u<=17.6)return lane(u)+0.012+(L1-lane(u)-0.012)*f;if(u>=31.2&&u<=33.7)return lane(u)+0.012+(L2-lane(u)-0.012)*f;
    if(!(u>=43&&u<=45.4)){if(v<0||u<0||u>W)return null;return level(u,slope);}}
  if(u>=43&&u<=45.4&&v<2.1){const q=(2.1-v)/TR;return slope?L3-(L3-7.72)*clamp(q/6.6,0,1):q>6.9?null:L3-Math.min(5,Math.floor(q)+1)*0.155;}
  if(u<0||u>51.32||v>H+0.25)return null;
  if(v>30.6&&v<33.8){/* the way through: up to Notre-Dame Street, down to Rue Le Royer */
    if(u<1.62)return slope?12.4-(12.4-L0)*clamp((u-0.55)/1.1,0,1):u<0.6?12.4:12.4-(Math.floor((u-0.6)/TR)+1)*RI;
    if(u>50)return slope?L3-(L3-7.9)*clamp((u-49.95)/1.3,0,1):L3-Math.min(4,Math.floor((u-50)/TR)+1)*0.155;}
  if(u>W)return null;
  if(u<12.6){if(v<3.4)return L0+Math.max(0,1-u/2.2)*(nd(v)-L0);if(v>34.3)return 12.0+(u<1.7?0.35:0);if(v<29.35&&u<8)return u<0.4?nd(v):nd(v)+0.03+(11.85-nd(v))*clamp((u-0.4)/2.8,0,1);if(u<1.62)return nd(v);return L0;}
  const y=level(u,slope);if(v<34.36||slope)return y;return u<13.05?L0:u<29.1?(u>20.75&&u<23.25?L1:L1+0.06):u<29.55?L1:u<31.48?L2+0.04:u<40.9?L2:u<41.35?L2:L3;}

/* the ground as it was before this file, for the outside of the walls (bilinear, as world.js reads its grid) */
const OLD=new Map();const NX=-577.3,NZ=-1155.8;const okey=(i,j)=>i*4096+j;
function oldAt(x,z){const fx=x-NX,fz=z-NZ,i=Math.floor(fx),j=Math.floor(fz),a=fx-i,b=fz-j,p=OLD.get(okey(i,j)),q=OLD.get(okey(i+1,j)),r=OLD.get(okey(i,j+1)),s=OLD.get(okey(i+1,j+1));if(p===undefined||q===undefined||r===undefined||s===undefined)return null;return (p*(1-a)+q*a)*(1-b)+(r*(1-a)+s*a)*b;}
const REG=[];/* the grid's nodes round the garden: [x, z, u, v, i, j] */
function region(){if(REG.length)return;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [u,v] of [[-7,-7],[59,-7],[-7,47],[59,47]]){x0=Math.min(x0,X(u,v));x1=Math.max(x1,X(u,v));z0=Math.min(z0,Zz(u,v));z1=Math.max(z1,Zz(u,v));}
  for(let j=Math.floor(z0-NZ);j<=Math.ceil(z1-NZ);j++)for(let i=Math.floor(x0-NX);i<=Math.ceil(x1-NX);i++){const x=NX+i,z=NZ+j,u=Uu(x,z),v=Vv(x,z);if(u>-8&&u<60&&v>-8&&v<48)REG.push([x,z,u,v,i,j]);}}

/* the walking grid: flat levels, a slope over each flight; beside the walls the outside keeps its own height, and a node within a step of a wall belongs to the outside */
function walkGrid(G){let n=0;for(const [x,z,u,v,i,j] of REG){let y=null;const gap=(u>15&&u<17.8)||(u>31&&u<33.9)||(u>42.9&&u<45.5);
    if(v>(gap?-0.5:0.55)&&v<38.2&&u>-0.1&&u<(v>30.4&&v<34?51.3:50.9))y=floorAt(u,v,true);
    else if(v>38.45)y=floorAt(u,v,true);G.setY(x,z,y===null?OLD.get(okey(i,j)):y);n++;}return n;}

/* what the drawn ground reads. Every one of its corners stands alone: 2 m apart, each fed by its own four nodes (weights .14 .06 .56 .24), so a corner can be put within
   3 mm of any height although a node only holds whole decimetres */
function drawGrid(G){let n=0;const Wt=[0.14,0.06,0.56,0.24];
  for(const [,,,,i,j] of REG){if(!(i&1)||!(j&1))continue;const x=NX+i+0.3,z=NZ+j+0.8,u=Uu(x,z),v=Vv(x,z);if([[0,0],[1,0],[0,1],[1,1]].some(([a,b])=>!OLD.has(okey(i+a,j+b))))continue;const old=oldAt(x,z);let y=old;
    const inside=u>-0.1&&u<51.25&&v>-0.1&&v<=(u<36.5?39.5:38.2);
    const gap=(u>13.4&&u<19)||(u>30&&u<35)||(u>42&&u<46.6);if(!inside&&gap&&v>-1.1&&v<0)y=Math.min(old,(floorAt(u,Math.max(v,-0.44),true)??99)-0.05);
    if(!inside&&u>0.9&&u<40.2&&v>38.2&&v<41.45)y=Math.min(old,strip(Math.min(u,38.2),v)-0.07-(u>34.5&&u<38.2?0.5:0));/* (under the strip behind the back wall) */
    if(inside){const f=floorAt(u,Math.min(v,38.2),true)??level(u,true);
      if(u>0.9&&u<36.5&&v>35)y=Math.min(f,level(u,true))-2.5;/* (by the back wall: right down, or the slope up to the garden behind comes out in front of it) */
      else if(u<2)y=Math.min(nd(v),f-0.07,u>0.45&&v>28.6&&v<35?L0-0.09:99);
      else if(u>41.2&&u<47.4&&v<5.6)y=Math.min(lane(u),7.72)-0.18;/* (right down under the third flight and round it: its corners stand 2 m apart, and one left at the level's height drew a ramp through the steps) */
      else if(v<2)y=Math.min(lane(u),f-(gap?0.27:0.07));/* the lane goes on level under the wall, so the wall stands on it and not in a ditch */
      else if(u>49.1)y=Math.min(east(v),f-0.07);
      else if(v>35.5)y=Math.min(back(u),f-0.07);
      else if(u>=12.6&&u<=28.75&&v<=30)y=L1-0.016;/* the lawn, and round it (under the paving) */
      else y=Math.min(f,level(u,true),level(Math.min(W,u+1.2),true))-0.35;}
    /* the four nodes that make it */
    const d=y*10,b=Math.floor(d),r=d-b;let best=0,be=9;for(let m=0;m<16;m++){let s=0;for(let k=0;k<4;k++)if(m>>k&1)s+=Wt[k];const e=Math.abs(s-r);if(e<be){be=e;best=m;}}if(1-r<be)best=15;
    for(let k=0;k<4;k++)G.setY(NX+i+(k&1),NZ+j+(k>>1),(b+(best>>k&1))/10);n++;}return n;}

/* world.js has no moment of its own just before the ground's heights are read, but it hands core.js the ground's surface picture (GROUND_ID.tex) in the very line before: that
   is the bell here. The first piece of ground added to the scene says the heights have all been read, and the walking grid goes back. (A 'drawn' / 'done' call in
   world.js round buildGround would say it plainly: asked for in the report) */
function aroundTheDraw(G){let tex=GROUND_ID.tex;Object.defineProperty(GROUND_ID,'tex',{configurable:true,enumerable:true,get:()=>tex,set:t=>{tex=t;Object.defineProperty(GROUND_ID,'tex',{configurable:true,enumerable:true,writable:true,value:t});
    const n=drawGrid(G);const back_=()=>{delete scene.add;walkGrid(G);GARDEN.ground=n;};
    scene.add=function(...o){const r=Object.getPrototypeOf(scene).add.apply(this,o);if(o[0]&&o[0].material&&o[0].material.userData&&o[0].material.userData.dressT)back_();return r;};}});}

// ---------------------------------------------------------------- 'ground' and 'settle'
let G0=null;const inside=(x,z,m=0)=>{const u=Uu(x,z),v=Vv(x,z);return u>-m&&u<W+m&&v>-m&&v<H+m;};
function road(pts,w){const seg=[];let L=0;for(let i=1;i<pts.length;i++){const [au,av]=pts[i-1],[bu,bv]=pts[i],ax=X(au,av),az=Zz(au,av),bx=X(bu,bv),bz=Zz(bu,bv),l=Math.hypot(bx-ax,bz-az);seg.push({ax,az,bx,bz,l,s0:L,tx:(bx-ax)/l,tz:(bz-az)/l});L+=l;}
  PED_ROADS.push({name:'Place De La Dauversière',pts:pts.map(([u,v])=>[X(u,v),Zz(u,v)]),w,kind:'ped',sw:0,veh:false,seg,L});}
function ground(G){G0=G;region();for(const [x,z,,,i,j] of REG)OLD.set(okey(i,j),G.getY(x,z));walkGrid(G);
  /* the map's own things here, moved onto the new levels: the trees where the city's list has them, clear of the steps and the way through; the rest goes (made in the model, or placed again below) */
  const P=G.D.points;let th=null;const keep=[];for(const k in P){const A=P[k];if(!Array.isArray(A)||!A.length||!Array.isArray(A[0])||k==='biz'||k==='ent')continue;if(k==='tree')for(const q of A)if(inside(q[0],q[1],0.4))keep.push([Uu(q[0],q[1]),Vv(q[0],q[1]),q]);P[k]=A.filter(q=>!inside(q[0],q[1],0.4));}
  const Y=G.D.mly||{};for(const k in Y){const A=Y[k];if(Array.isArray(A)&&A.length&&Array.isArray(A[0])&&typeof A[0][0]==='number')Y[k]=A.filter(q=>!inside(q[0],q[1],0.4));}
  for(const [u,v] of TREES){let b=null,bd=4;for(const q of keep){const d=Math.hypot(q[0]-u,q[1]-v);if(d<bd){bd=d;b=q[2];}}const q=b?b.slice():[0,0,7,2.6];q[0]=X(u,v);q[1]=Zz(u,v);P.tree.push(q);}
  for(const [u,v] of [[8.5,34.05],[28.6,4.4]])P.waste.push([X(u,v),Zz(u,v)]);
  /* the ways people and dogs take: along the garden through its three flights, across each level, and close by the lane */
  road([[-1.6,32.2],[12.4,32.2],[15.4,32.2],[29,32.2],[31.7,32.2],[40.8,32.2],[42.8,32.2],[49.8,32.2],[52,32.2],[57,31.5]],2.4);
  road([[-1.6,1.9],[8.6,1.9],[9.2,4.5],[9.2,30.5]],1.8);road([[16.4,-1.6],[16.2,1.2],[15.7,3.2],[15.7,31]],1.4);road([[32.5,-1.6],[32.4,1],[34.2,3.6],[34.2,31]],1.4);
  road([[44.2,-1.6],[44.2,2.6],[45.5,5],[45.5,31]],1.4);road([[8.6,1.7],[12.4,1.9],[15.6,1.9],[18.5,3.1],[26.5,3.1],[29,2.3],[31.7,2.3],[34.2,3.4],[40.7,2.7],[42.8,2.8],[45.5,4.6]],1.5);pave(G);keepFree(G);return false;}
/* the lawn of the map covers all of it. What is paved now says so (or the town's grass tufts grow through the steps), and the paving outside comes up to the walls' foot: each cell
   takes the surface of the ground a little further out (AUDIT.grid: world.js's own surface codes, the kit has no call for them) */
function pave(G){const Gd=AUDIT.grid&&AUDIT.grid();if(!Gd)return 0;let f=0;const at=(u,v)=>Math.floor(Zz(u,v)-Gd.Z0)*Gd.GW+Math.floor(X(u,v)-Gd.X0),green=k=>Gd.MASK[k]===G.M.PARK||Gd.COB[k]===7,same=(k,q)=>{if(k!==q&&green(k)&&!green(q)){Gd.COB[k]=Gd.COB[q];Gd.MASK[k]=Gd.MASK[q];f++;}};
  for(let u=-1;u<52;u+=0.4)for(const v of [-1.3,-0.9,-0.5,-0.1,0.3])same(at(u,v),at(u,-2.3));
  for(let v=-1;v<38.4;v+=0.4){for(const u of [52.4,52,51.6,51.2,50.8])same(at(u,v),at(53.4,v));for(const u of [-1.2,-0.8,-0.4,0,0.3])same(at(u,v),at(-2.2,v));}
  const q=at(20,-2.3);if(!green(q))for(let v=-0.4;v<H;v+=0.5)for(let u=0.2;u<W;u+=0.5){if(soft(u,v)||(u>15.2&&u<29.2&&v>2.8&&v<28.8))continue;/* (the grass runs on a cell under the paving round the lawn, or a grey strip shows at its edge) */const k=at(u,v);if(Gd.COB[k]===7){Gd.COB[k]=Gd.COB[q];f++;}}return f;}
const soft=(u,v)=>(u>16.3&&u<28.1&&v>3.9&&v<27.7)||(v>34.4&&(u<20.7||(u>23.3&&u<31.4)))||(u<8&&v>3.4&&v<29.3);/* the lawn and the beds */
/* world.js lays the garden of Château Ramezay on the first free 22 x 16 m near the château (buildOldTown), and the first free ground was always this lawn: hedges, a fountain and a pergola round
   the mayor. While it looks, this garden says it is taken, so it goes on to the next free ground; the marks are put back before anything else runs. (Asked for in the report: a line there instead) */
function keepFree(G){const B=G.D.buildings,Gd=AUDIT.grid&&AUDIT.grid();if(!B||!Gd)return;Object.defineProperty(B,'find',{configurable:true,writable:true,value(f,t){const r=Array.prototype.find.call(this,f,t);
    if(r&&r.id===87415550&&String(f).includes('87415550')){delete B.find;const was=new Map();for(let v=-1.5;v<41.5;v+=0.4)for(let u=-1.5;u<52.5;u+=0.4){const k=Math.floor(Zz(u,v)-Gd.Z0)*Gd.GW+Math.floor(X(u,v)-Gd.X0);if(!was.has(k)){was.set(k,Gd.MASK[k]);Gd.MASK[k]=G.M.ROAD;}}
      Promise.resolve().then(()=>{for(const [k,m] of was)Gd.MASK[k]=m;const l=G.LANDMARKS.find(q=>/Ramezay/.test(q.name)&&/Jardin/.test(q.name));if(!l)G.LANDMARKS.push({name:'Jardin du Château Ramezay',x:X(44.6,60),z:Zz(44.6,60)});GARDEN.ramezay=l?[+Uu(l.x,l.z).toFixed(1),+Vv(l.x,l.z).toFixed(1)]:'named at its true place, no model';});}
    return r;}});}
function settle(G){walkGrid(G);let n=0;for(let v=-0.4;v<H;v+=0.5)for(let u=0.2;u<W;u+=0.5){const x=X(u,v),z=Zz(u,v);if(v<0.1&&!((u>15.2&&u<17.6)||(u>31.2&&u<33.7)||(u>43&&u<45.4)))continue;
    if(soft(u,v))continue;G.setMask(x,z,G.M.WALK);n++;}
  GARDEN.paved=n;GARDEN.foot=pave(G);return false;}

// ---------------------------------------------------------------- 'build': what is solid, the lamps, the benches, the shrubs, the model
function build(G){const ta=TERR.anchor;TERR.anchor=0;/* (absolute heights from here) */const {place}=G;
  const h0=world.heightAt,prev=(x,z,y)=>h0.call(world,x,z,y);
  world.heightAt=(x,z,y)=>{const dx=x-245,dz=z+423;if(dx*dx+dz*dz>2200||G0===null)return prev(x,z,y);const u=Uu(x,z),v=Vv(x,z);if(u<-1.6||u>52.6||v<-1.6||v>42)return prev(x,z,y);
    const f=floorAt(u,v);if(f!==null)return f;const o=oldAt(x,z);return o===null?prev(x,z,y):o;};
  const box=(u0,u1,v0,v1,top,bot,npc=true)=>{const u=(u0+u1)/2,v=(v0+v1)/2,c=addObb(X(u,v),Zz(u,v),(u1-u0)/2,(v1-v0)/2,RY,top,bot);if(npc)c.npc=true;return c;};
  /* a rail is solid a hand higher than its top bar: from the cap Miko's jump would just clear it */
  for(const [u0,u1,l] of LANE){box(u0-0.04,u1+0.04,-0.03,0.63,l+0.42,l-3);box(u0,u1,0.24,0.36,l+1.62,l+0.4);}
  for(const [v0,v1] of [[0.6,30.6],[33.8,38.45]]){box(50.37,51.03,v0,v1,L3+0.42,6);box(50.64,50.76,v0<1?0.02:v0,v1,L3+1.95,L3+0.4);}
  BACK.forEach(([u0,u1,t],i)=>{box(u0,u1,37.89,38.51,t,t-4);if(i)box(u0,u1,38.14,38.26,t+(i>2?2.5:1.85),t-0.02);});
  for(const [u0,n,a,b] of RUNS){const e=u0+(n-1)*TR;for(const v of [3.5,29.4])box(u0-0.05,e+0.22,v,v+1.1,a,b-1);box(u0-0.05,e+0.22,34.0,34.36,a+0.16,b-1);box(u0-0.05,u0+0.5,34.36,37.95,u0>40?a+0.22:a+0.42,b-1);
    for(const v of [30.62,33.85])for(let k=0;k<4;k++){const q0=u0-0.25+(e-u0+0.55)*k/4,q1=u0-0.25+(e-u0+0.55)*(k+1)/4;box(q0,q1,v-0.03,v+0.03,a+(b-a)*k/4+0.95,b-0.2);}}
  for(const v of [30.2,33.8])box(0.3,1.85,v,v+0.4,12.58,11);box(42.6,43,0.55,2.1,L3,7);box(45.4,45.46,0.6,2.1,L3,7);
  for(const [u,v,y,a] of TABLES){const x=X(u,v),z=Zz(u,v),r=RY+a,c=Math.cos(r),s=Math.sin(r);addObb(x,z,0.9,0.36,r,y+0.76,y-0.1).npc=true;for(const q of [-0.73,0.73])addObb(x+q*s,z+q*c,0.9,0.13,r,y+0.465,y-0.1).npc=true;}
  for(const [u,v,y] of TUBS)box(u-0.46,u+0.46,v-0.46,v+0.46,y+0.72,y-0.1);for(const [u,v] of POLES)box(u-0.07,u+0.07,v-0.07,v+0.07,L1+3,L1-0.2);
  box(TAP[0]-0.2,TAP[0]+0.2,TAP[1]-0.2,TAP[1]+0.2,L1+0.95,L1-0.1);{const [u,v]=BRONZE;box(u-1,u+1,v-1,v+1,L1+0.45,L1-0.2);box(u-0.34,u+0.34,v-0.28,v+0.28,L1+2.9,L1);}
  {const [u,v]=PANEL;box(u-0.05,u+0.05,v-0.97,v+0.97,L0+0.84,L0-0.1);}
  /* the lanterns on their granite blocks: the town's own, so not one draw more */
  let nl=0;for(const [u0,n,a] of RUNS)for(const v of [4.05,29.95]){const u=u0+(n-1)*TR-0.3,x=X(u,v),z=Zz(u,v);if(!place('heritage_lamp',x,a,z,RY,1.15))continue;addLight(x,a+4,z,0xffc68a,11,17).p=2;addHalo(x,a+4.1,z,2.6,'#ffd29a',0.42);box(u-0.15,u+0.15,v-0.15,v+0.15,a+4.8,a-0.2);nl++;}
  /* benches in front of the shrubs, their backs to them, and two by the lower wall; the shrubs themselves */
  let nb=0;for(const [u,v,y,a] of [[8.9,8.9,L0,RY+Math.PI/2],[8.9,13.8,L0,RY+Math.PI/2],[8.9,18.5,L0,RY+Math.PI/2],[8.9,23.2,L0,RY+Math.PI/2],[49.6,8.9,L3,RY-Math.PI/2],[49.6,18.3,L3,RY-Math.PI/2]]){if(!place('street_bench',X(u,v),y,Zz(u,v),a,0.8))continue;addObb(X(u,v),Zz(u,v),0.95,0.28,a,y+0.48,y-0.1).npc=true;nb++;}
  let ns=0;const R=k=>{const s=Math.sin(k*127.1+311.7)*43758.5453;return s-Math.floor(s);};
  for(let i=0;i<30;i++){const u=1.5+(i%3)*2.35+(R(i)-0.5)*0.9,v=4.7+Math.floor(i/3)*2.6+(R(i+50)-0.5)*1.0;if(TREES.some(t=>Math.hypot(t[0]-u,t[1]-v)<0.8))continue;if(place('bush_full_'+'abc'[i%3],X(u,v),floorAt(u,v)-0.05,Zz(u,v),R(i+9)*6.28,1.0+R(i+70)*0.35))ns++;}
  for(const [u,v] of [[14.6,36.4],[17.3,36.1],[19.6,36.5],[24.6,36.4],[27.1,36.2],[4,36.2],[7.6,36.4],[10.9,36.1]])if(place('ground_shrub',X(u,v),floorAt(u,v)-0.03,Zz(u,v),R(u)*6.28,1.15))ns++;
  /* light: warm under the sails, on the mayor from the ground, and what falls out of the panel's letters */
  GARDEN.L={sail:[[21,8.6],[22,16.5]].map(([u,v])=>addLight(X(u,v),L1+2.4,Zz(u,v),0xffd9a0,3.2,8)),mayor:[21.2,22.8].map(u=>{const l=addLight(X(u,33.6),L1+0.9,Zz(u,33.6),0xffe2b8,5.5,5.5);l.p=2;return l;}),panel:addLight(X(9.9,28.0),L0+0.45,Zz(9.9,28.0),0xffb060,1.8,3.2)};
  TERR.anchor=ta;GARDEN.placed={lamps:nl,benches:nb,shrubs:ns};aroundTheDraw(G);
  new GLTFLoader().loadAsync(FILE+VER).then(show).catch(e=>{GARDEN.err=String(e);console.warn('[garden]',e);});return true;}

// ---------------------------------------------------------------- the look
const US={value:new THREE.Vector4(0,1,1,0)},/* snow on the ground 0..1, summer things out, Alive, winter things out */UL={value:new THREE.Vector4(0,0,1,0)},/* lamps, windows, day, sheet detail on */
  UP={value:Array.from({length:32},()=>new THREE.Vector4(0,0,0,1))},UB={value:Array.from({length:3},()=>new THREE.Vector4())},UR={value:new THREE.Vector4(0.6,0,0,0)};/* the rope's way out from its pole; how hard it blows */
function material(low){const m=new THREE.MeshLambertMaterial({vertexColors:true});m.name='pjc_garden';
  m.onBeforeCompile=sh=>{sheetUniforms(sh);Object.assign(sh.uniforms,{uGS:US,uGL:UL,uGP:UP,uGB:UB,uGR:UR,uTime,uGSkyH:SKY_REFL.h,uGSkyZ:SKY_REFL.z});
    sh.vertexShader='attribute vec4 gD;attribute vec2 gU;uniform vec4 uGS,uGL,uGP[32],uGB[3],uGR;uniform float uTime;varying vec2 vGU;varying vec4 vGC;varying float vGUp;varying float vGF;varying vec3 vGW;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {float gkf=floor(gD.z/32.0);int gk=int(gkf+0.5),gi=int(gD.z-gkf*32.0+0.5),gf=int(gD.w+0.5);float gw=color.a;vColor.rgb=pow(vColor.rgb,vec3(1.7))*0.86;/* (the file holds colours as a picture does, the town adds up light; a true 2.2 buries the irons and the risers in this town's dark shade) */vGU=gU;vGUp=normal.y;vGC=vec4(gD.x,floor(gD.y/16.0)/15.0,mod(gD.y,16.0)/15.0,0.0);bool gone=false;
       if((gf&1)!=0&&uGS.y<0.5)gone=true;if((gf&2)!=0){if(uGS.w<0.5)gone=true;else if(gk==0)transformed.y-=gw*0.22*(1.0-clamp(uGS.x*1.2+0.15,0.0,1.0));}if((gf&4)!=0&&uGS.z<0.5)gone=true;
       if(gk==1){float a=uTime*0.85+float(gi)*2.3;transformed.y+=gw*uGS.z*(0.11*sin(a)+0.05*sin(a*2.3+position.x*0.8)+0.03*sin(a*5.1+position.z*1.7))*(0.5+uGR.w);}/* the sails breathe */
       else if(gk==2){float a=uTime*1.7+float(gi)*0.8+position.x*0.6;transformed.x+=gw*gw*0.05*sin(a)*(0.4+uGR.w);transformed.z+=gw*gw*0.05*cos(a*0.83)*(0.4+uGR.w);}
       else if(gk==3){if(gi==0&&gw>0.0)transformed.x+=gw*0.13*(uGR.x-0.45);}
       else if(gk==4){vec4 q=uGP[gi];if(q.w<0.5)gone=true;transformed.xyz+=q.xyz;}
       else if(gk==5){if(gi==30){vGC.w=gw*uGL.x;if(uGL.x<0.04)gone=true;}else if(gi==31)vGC.w=0.02+gw*uGL.x*1.3;else vGC.w=gw*uGL.x*(0.86+0.14*sin(float(gi)*1.7+uTime*0.6));}
       else if(gk==6)transformed.y-=gw*0.028*uGS.z;/* the hollow in the old steps */
       else if(gk==7){vec4 q=uGB[min(gi,2)];transformed.xyz+=q.xyz;transformed.y+=0.03*abs(sin(uTime*38.0+position.x*60.0))*q.w;if(q.w<0.0)gone=true;}
       {float gu=position.x+25.5,gl=gu<15.33?11.8:gu<31.83?10.6:gu<42.95?9.4:8.5;vGF=smoothstep(0.14,0.34,position.y-gl);}if(gone)transformed=vec3(0.0,-60.0,0.0);vGW=transformed;}`);
    let f=(low?'':'#define GDET\n'+SHEET_GLSL)+'uniform vec4 uGS,uGL;uniform vec3 uGSkyH,uGSkyZ;varying vec2 vGU;varying vec4 vGC;varying float vGUp;varying float vGF;varying vec3 vGW;float gDN=0.0;vec2 gSl=vec2(0.0);\n'
      +'float gh2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float gn2(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.0-2.0*q);return mix(mix(gh2(i),gh2(i+vec2(1,0)),q.x),mix(gh2(i+vec2(0,1)),gh2(i+vec2(1,1)),q.x),q.y);}\n'+sh.fragmentShader;
    f=f.replace('#include <color_fragment>',`diffuseColor.rgb*=vColor.rgb;float gCell=floor(vGC.x+0.5);
      if(gCell<199.5){
      #ifdef GDET
        int gc=int(gCell);vec4 gd=pjcD(gc,vGU);float gk2=gc==9?0.16:gc==10?0.55:1.0;diffuseColor.rgb=mix(diffuseColor.rgb,pow(pjcC2(gc),vec3(1.7))*0.86,gd.a*gk2)*(gd.b*2.0);gSl=gd.rg-0.5;gDN=1.0;
      #endif
      }else if(gCell>204.5){float a=gn2(vGW.xz*2.3),b=gn2(vGW.xz*17.0),c=gh2(floor(vGW.xz*70.0));diffuseColor.rgb*=0.90+0.13*a+0.10*(b-0.5)+0.09*(c-0.5);}/* stone dust: the shared sheet has no cell for it yet */
      else if(gCell>203.5){diffuseColor.rgb*=0.8;}
      if(gCell<0.5||abs(gCell-2.0)<0.5||abs(gCell-10.0)<0.5||(gCell>204.5&&gCell<205.5))diffuseColor.rgb*=vec3(0.77,0.735,0.70);/* the stone beside the street photos: a warmer, deeper grey than the town's light made of it */
      if(vGC.w>0.0&&gCell>202.5&&gCell<203.5)diffuseColor.rgb*=mix(0.30,0.75,uGL.x);/* a light that is off, or an empty slot in dark steel */
      {float sn=uGS.x*smoothstep(0.55,0.9,vGUp)*(gCell>202.5&&gCell<204.5?0.0:0.88);float gp=gn2(vGW.xz*0.55)*0.65+gn2(vGW.xz*2.7)*0.35;sn*=max(clamp(vGF,0.0,1.0),0.8*smoothstep(0.50,0.72,gp));/* (the town's paving stays bare in snow: here it lies in trodden patches on the floors, whole on caps, tables and the slab) */diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.88,0.915,0.96),sn);gDN*=1.0-sn;}`);
    f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      #ifdef GDET
      {float gz=1.0-smoothstep(16.0,42.0,length(vViewPosition));if(gz*gDN>0.01){vec3 e1=-dFdx(vViewPosition),e2=-dFdy(vViewPosition);vec2 s1=dFdx(vGU),s2=dFdy(vGU);vec3 p1=cross(e2,normal),p2=cross(normal,e1),t1=p1*s1.x+p2*s2.x,b1=p1*s1.y+p2*s2.y;float iv=inversesqrt(max(max(dot(t1,t1),dot(b1,b1)),1e-14));normal=normalize(normal-(t1*gSl.x+b1*gSl.y)*iv*1.15*gz*gDN);}}
      #endif`);
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vGC.y;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vGC.z*0.85;');/* (only the real-material twin has these) */
    f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vColor.rgb*vGC.w*1.5;
      if(uGS.y>0.5&&abs(gCell-8.0)<0.5&&vGW.y>12.4)totalEmissiveRadiance+=diffuseColor.rgb*(0.30*uGL.z+0.16*uGL.x);/* the sun, or the bulbs at night, through the sails */
      #ifndef USE_ENVMAP
      if(vGC.z>0.5){vec3 r=reflect(normalize(-vViewPosition),normalize(normal));float up=clamp((viewMatrix*vec4(0.0,1.0,0.0,0.0)).y*r.y+0.2,0.0,1.0);totalEmissiveRadiance+=diffuseColor.rgb*mix(uGSkyH,uGSkyZ,up)*0.55*up*vGC.z;}/* bronze and steel catch a little sky in the looks that have no real reflections */
      #endif`);
    sh.fragmentShader=f;};
  m.customProgramCacheKey=()=>'pjcgarden5|'+(low?1:0);return m;}

/* places come as whole millimetres and the facing folded into two bytes: opened here, the rest goes to the card as it is (botabota.js does the same) */
function open(o){const s=o.geometry,g=new THREE.BufferGeometry(),p=s.attributes.position,q=s.attributes._on,n=p.count,P=new Float32Array(n*3),N=new Int8Array(n*4),k=o.scale.x;
  for(let i=0;i<n;i++){P[i*3]=p.getX(i)*k;P[i*3+1]=p.getY(i)*k;P[i*3+2]=p.getZ(i)*k;let x=q.getX(i),y=q.getY(i);const z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=(1-Math.abs(y))*(x>=0?1:-1),b=(1-Math.abs(x))*(y>=0?1:-1);x=a;y=b;}const l=127/(Math.hypot(x,y,z)||1);N[i*4]=x*l;N[i*4+1]=y*l;N[i*4+2]=z*l;}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('color',s.attributes.color);g.setAttribute('gD',s.attributes._d);g.setAttribute('gU',s.attributes._u);g.setIndex(s.index);return g;}
function show(gl){const src=[];gl.scene.traverse(o=>{if(o.isMesh)src.push(o);});const ex=gl.scene.userData.lod?gl.scene.userData:(gl.userData.lod?gl.userData:(gl.parser.json.scenes[0].extras||{})),lod=ex.lod,g=open(src[0]);
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,10.4,-1),33);const low=!!Q.low,mat=material(low),me=new THREE.Mesh(g,mat);me.name='pjc_garden';me.position.set(X(25.5,19),0,Zz(25.5,19));me.rotation.y=RY;me.matrixAutoUpdate=false;me.updateMatrix();me.updateMatrixWorld(true);me.userData.noSun=true;
  GARDEN.n=lod;GARDEN.at=[[0,lod[0]*3],[lod[0]*3,lod[1]*3],[(lod[0]+lod[1])*3,lod[2]*3]];GARDEN.mesh=me;GARDEN.low=low;
  if(!low)twin(mat,{rough:0.8,metal:0,env:0.8});scene.add(me);pbrMesh(me);if(!low)shades(g,me);ears();board(ex);pick();const prev=scene.onBeforeRender;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);try{tick();}catch(e){if(!GARDEN.err)console.warn('[garden] tick',e);GARDEN.err=String(e);}};GARDEN.ready=true;}
/* what the sun map reads (sunmap.js takes loose pieces up to 24 m across): the far version cut in thirds along the garden, and each sail by itself, as meshes that draw nothing */
function shades(g,me){const [a,n]=GARDEN.at[2],ix=g.index,p=g.attributes.position,D=g.attributes.gD,B=[[],[],[],[]];
  for(let t=a;t<a+n;t+=3){const i=ix.getX(t),j=ix.getX(t+1),k=ix.getX(t+2),f=D.getW(i),kd=D.getZ(i)>>5;if(f&2)continue;const up=Math.min(g.attributes.normal.getY(i),g.attributes.normal.getY(j));const x=(p.getX(i)+p.getX(j)+p.getX(k))/3;if(f&1&&kd===1){B[3].push(i,j,k);continue;}if(up>0.9&&Math.max(Math.abs(p.getX(i)-p.getX(j)),Math.abs(p.getZ(i)-p.getZ(k)),Math.abs(p.getX(i)-p.getX(k)))>2.2)continue;/* (no floors) */B[x<-8.5?0:x<8.5?1:2].push(i,j,k);}
  GARDEN.shade=[];B.forEach((q,s)=>{if(!q.length)return;const P=new Float32Array(q.length*3);q.forEach((i,o)=>{P[o*3]=p.getX(i);P[o*3+1]=p.getY(i);P[o*3+2]=p.getZ(i);});const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.BufferAttribute(P,3));h.computeBoundingSphere();
    const o=new THREE.Mesh(h,new THREE.MeshBasicMaterial({visible:false}));o.name='garden_shade'+s;o.matrixAutoUpdate=false;o.matrix.copy(me.matrix);o.matrixWorld.copy(me.matrix);o.frustumCulled=true;scene.add(o);GARDEN.shade[s]=o;});}

// ---------------------------------------------------------------- the chess game: Paris, the opera, 1858, one piece a day
const GAME='e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'.split(' ');
let CH=null,chDay=-1;function board(ex){const a=ex.boardry||0;CH={c:Math.cos(a),s:Math.sin(a)};}
function chessTo(day){const at=[];for(let i=0;i<8;i++){at[i]=[i,0];at[8+i]=[i,1];at[16+i]=[i,6];at[24+i]=[i,7];}/* (file, row from Black's side; the order the pieces were made in) */const out=[[],[]];const sq=t=>[t.charCodeAt(0)-97,8-(+t[1])],who=(f,r)=>at.findIndex((q,i)=>q&&q[0]===f&&q[1]===r);
  const n=day%(GAME.length+3);/* (the mate stands three days, then somebody sets the pieces up again) */for(let k=0;k<Math.min(n,GAME.length);k++){const m=GAME[k],[f0,r0]=sq(m.slice(0,2)),[f1,r1]=sq(m.slice(2));const p=who(f0,r0),x=who(f1,r1);if(x>=0&&x!==p){at[x]=null;out[x<16?0:1].push(x);}if(p>=0)at[p]=[f1,r1];if(m==='e1c1'){const r=who(0,7);if(r>=0)at[r]=[3,7];}}
  const put=(i,x,z)=>UP.value[i].set(x*CH.c+z*CH.s,0,-x*CH.s+z*CH.c,1);for(let i=0;i<32;i++)if(at[i]){const j=Math.sin(i*91.7)*0.003;put(i,(at[i][0]-3.5)*0.042+j,(at[i][1]-3.5)*0.042-j);}
  for(const s of [0,1])out[s].forEach((i,k)=>{put(i,-0.235-0.034*(k>>3),(s?1:-1)*(0.16-(k&7)*0.036)*1);UP.value[i].y=-0.019;});GARDEN.chess={day,moves:Math.min(n,GAME.length)};}

// ---------------------------------------------------------------- once a frame
let lastT=-1,gustK=0,ropeT=2,ropeV=0,ropeX=0.6,tapN=0;const BIRD=[0,1,2].map(i=>({s:0,t:0,a:0.9*i-0.9,h:i*1.7}));
const ears=()=>on('gust',o=>{gustK=Math.max(gustK,0.5+0.5*(o&&o.k||0.5));},{x:X(ROPE[0],ROPE[1]),z:Zz(ROPE[0],ROPE[1]),range:220,tag:'garden sails'});
function pick(){const c=camera.position,u=Uu(c.x,c.z),v=Vv(c.x,c.z),du=Math.max(0,-u,u-W),dv=Math.max(0,-v,v-H),d=Math.hypot(du,dv,Math.max(0,c.y-15));GARDEN.d=d;const l=GARDEN.lod;let k=d<25?0:d<80?1:2;
  if(l>=0&&k!==l){const e=l<k?[25,80][l]:-[25,80][k];if(e>0?d<e+2:d>-e-2)k=l;}/* (2 m of give, so standing on the line does not flicker) */if(GARDEN.low&&k<1)k=1;if(GARDEN.force!==null)k=GARDEN.force;if(k!==l){GARDEN.lod=k;GARDEN.mesh.geometry.setDrawRange(GARDEN.at[k][0],GARDEN.at[k][1]);}}
function tick(){const t=uTime.value;if(t===lastT)return;const dt=lastT<0?0:clamp(t-lastT,0,0.1);lastT=t;const t0=performance.now();pick();
  const sn=clamp(GROUND_SNOW.value||0,0,1),winter=sn>0.12||VIBE.wx==='snow'||VIBE.wx==='winter'||S.weather==='snow'?1:0,al=alive()?1:0,dk=S.dayK??TOD.dayK??1,lk=TOD.lampK??(1-dk);US.value.set(sn,winter?0:1,al,winter);UL.value.set(lk,TOD.winK??(1-dk),dk,1);
  const near=GARDEN.d<60;if(GARDEN.shade&&GARDEN.shade[3])GARDEN.shade[3].visible=!winter;const L=GARDEN.L;if(L){L.sail[0].i=L.sail[1].i=winter?0:3.2;}
  if(CLK.day!==chDay){chDay=CLK.day;chessTo(chDay+6);}/* (a new save finds the game already six moves on) */
  /* the rope: pushed out by the wind, falls back on its pole, and that is the tap */
  gustK=Math.max(0,gustK-dt/5);const w=clamp((uWind.value.z||0.3)*0.8+gustK*0.8,0,1.5);UR.value.w=w;
  if(near&&al){ropeT-=dt;if(ropeT<0){ropeV+=0.7+w*1.1;ropeT=(1.1+Math.random()*2.6)/(0.5+w);}ropeV-=(4.2*ropeX+0.6)*dt;ropeV*=1-0.5*dt;ropeX+=ropeV*dt;if(ropeX<0){ropeX=0;if(ropeV<-0.22&&GARDEN.d<18){tapN++;sfx('clink',X(ROPE[0],ROPE[1]),Zz(ROPE[0],ROPE[1]),{range:13});}ropeV=-ropeV*0.32;}ropeX=Math.min(ropeX,1);UR.value.x=ropeX;GARDEN.taps=tapN;}
  /* the sparrows: they sit through the speech until somebody comes too near, and come back when it is quiet */
  if(near&&al){const p=AU.listener||camera.position,mx=p.x-X(22,33.95),mz=p.z-Zz(22,33.95),md=Math.hypot(mx,mz);BIRD.forEach((b,i)=>{const q=UB.value[i];if(b.s===0){if(md<3+i*0.25){b.s=1;b.t=-0.12*i;}else{const h=Math.sin(t*0.9+b.h*3.1);q.set(0,h>0.93?(h-0.93)*0.5:0,0,0);}}
      if(b.s===1){b.t+=dt;const k=Math.max(0,b.t);q.set(Math.sin(b.a)*k*3.2,k*k*0.9+k*1.4,-Math.cos(b.a)*k*2.6,k>0?1:0);if(k>3.2){b.s=2;b.t=9+i*1.3;q.w=-1;}}
      else if(b.s===2){b.t-=dt;if(b.t<0&&md>7){b.s=3;b.t=2.6;}}
      else if(b.s===3){b.t-=dt;const k=Math.max(0,b.t);q.set(Math.sin(b.a)*k*2.4,k*k*0.5+k*0.5,-Math.cos(b.a)*k*2.0,1);if(b.t<=0){b.s=0;q.set(0,0,0,0);}}});}
  GARDEN.ms=performance.now()-t0;}

// ---------------------------------------------------------------- the entry point
export function pjcGarden(what,ctx){if(!ON)return false;try{
    if(what==='ground')return ground(ctx.G);if(what==='settle')return settle(ctx.G);
    if(what==='area'){const P=ctx.a.p;if(!P||P.length<3)return false;let x=0,z=0;for(const q of P){x+=q[0];z+=q[1];}return inside(x/P.length,z/P.length);}
    if(what==='steps'){const P=ctx.r.pts||ctx.r.p;let x=0,z=0;for(const q of P){x+=q[0];z+=q[1];}return inside(x/P.length,z/P.length,1.2);}
    if(what==='build')return build(ctx.G);}
  catch(e){GARDEN.err=String(e&&e.stack||e);console.warn('[garden]',what,e);}return false;}
GARDEN.floorAt=floorAt;GARDEN.uv=(x,z)=>[Uu(x,z),Vv(x,z)];GARDEN.xz=(u,v)=>[X(u,v),Zz(u,v)];GARDEN.oldAt=oldAt;GARDEN.chessTo=chessTo;/* (for tests) */
