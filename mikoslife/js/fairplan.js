// ================================================================ the ground plan of the fair on Quai Jacques-Cartier, one place for all of it
//  (2026-12-25, the owner: "a lot of the rides and roller coasters are blocking paths and already existing paths ... please space everything out so there
//  isnt any weird overlaps ... we can move the basketball court further from the circus closer to the main walk. and make the circus larger").
//  The front of the fair stands 30 m nearer the town on the ground the court had. The side tents are clear of the big top. The coaster runs INSIDE the two walks
//  along the quay's edges and never puts a leg on a way. Its station has the steps to the north walk. x east, z south to north; metres.
//  (2026-12-25, later, the owner: "an un used building on the right of the circus we can get completely rid of it ... it opens up the side space and we can space out the
//  entire circus more": the long Pavillon Jacques Cartier is gone (world.js DEMOLISH), the yard reaches the marina walk, a south way runs its whole length.)
//  No imports: world.js, bigtop.js, carnival.js, carnsound.js, coaster.js and fairmore.js all read it. ?carnival=0: the tents and the court where they were.
import {penD} from './ridepens.js';
const OFF=typeof location!=='undefined'&&/[?&]carnival=0\b/.test(location.search);
const PI=Math.PI;
/* tents: x, z, canvas radius, height, wall, the way the door looks (0 north, PI/2 east, PI south) */
export const TENT=OFF?{top:[657,-305,26],geant:[622,-321,11,Math.atan2(-16,-8)],chose:[622,-281,11,0],lune:[596,-301,7,null],salle:[704,-306,13,null]}
  :{top:[657,-305,26],geant:[602,-322,11,0],chose:[602,-283,11,PI],lune:[575,-303,7,0],salle:[704,-306,13,PI/2]};
/* the same with the ground kept clear round each */
export const PADS=[[...TENT.top.slice(0,2),28.5],[...TENT.geant.slice(0,2),13],[...TENT.chose.slice(0,2),13],[...TENT.lune.slice(0,2),9],[...TENT.salle.slice(0,2),15]];
export const COURT=OFF?498.8:462.8;/* where the basketball court begins, from the west */
export const STATION={x:639,z:-272};
export const YARD=[[495,-303],[495,-291.5],[490.5,-286],[490,-251.2],[520,-253.2],[545,-254.4],[575,-255.4],[602,-256.4],[626,-258.6],[684,-258.8],[716,-258.8],[757,-262.5],[764,-300],[767.5,-324],[769.5,-344.6],[722,-349],[688,-347.4],[640,-346.3],[604,-345],[584,-341.4],[570,-338.2],[540,-338],[531,-340.4],[500,-339.6],[497,-330]];
export const WAY={p:{a:[496.5,-297.5],b:[510,-297.5],c:[519,-297.5],d:[527.6,-297.5],n1:[532,-307],n2:[538,-310],n3:[538,-320],n4:[539,-335],n5:[521,-337.4],n6:[503,-336.4],n7:[501.4,-312],e1:[548.3,-306.6],
  s1:[531.6,-288.3],s7:[548.2,-288.2],f1:[558,-291],f2:[574,-290.8],f3:[586,-294],f4:[590,-302.4],f5:[602,-302.5],f6:[625,-303.6],g1:[574.6,-283],g2:[574,-259.4],g3:[545,-257.8],g4:[519,-256.1],g5:[496.5,-255.4],g6:[495.2,-275],h1:[602,-260.4],h2:[628,-263.4],h3:[655,-264.2],h4:[684,-264],h5:[685.4,-277],h6:[687.4,-288.2],h7:[712,-288.3],h9:[710,-263.4],h8:[720.6,-267],
  k1:[548,-335.4],k2:[572,-335.5],k3:[587,-338.6],l1:[606,-342],l2:[640,-343.2],l3:[682,-344.2],l4:[686.4,-334.5],l5:[690.3,-325.2],l6:[706,-321.9],l7:[720,-318],l8:[704,-346],m9:[718.6,-341],m1:[721.9,-304],m2:[722.2,-291],m3:[746,-290.6],m4:[721.2,-325],m5:[721.4,-335],m6:[757.5,-289.2],r0:[628,-342.8],r1:[628,-346.6],q1:[689.2,-347]},
  e:['a b','b c','c d','d n1','n1 n2','n2 n3','n3 n4','n4 n5','n5 n6','n6 n7','n7 a','n1 e1','d s1','s1 s7','s7 f1','e1 s7','f1 f2','f2 f3','f3 f4','f4 f5','f5 f6','f2 g1','g1 g2','g2 h1','g2 g3','g3 g4','g4 g5','g5 g6','g6 a','h1 h2','h2 h3','h3 h4','h4 h5','h5 h6','h6 h7','h4 h9','h9 h8','h8 m2','h7 m2','n4 k1','k1 k2','k2 k3','k3 l1','l1 r0','r0 l2','r0 r1','l2 l3','l3 q1','l3 l4','l4 l5','l5 l6','l6 l7','l3 l8','l8 m9','m9 m5','l7 m1','l7 m4','m4 m5','m1 m2','m2 m3','m3 m6']};
/* the coaster after its loop (X: metres past the loop's end, else the place itself), height over the station's ground, z */
export const TRACK=(LX,dx,LY,LZ0,LZ1,STY,LIFT)=>[[LX+dx,LY,LZ1],[LX+dx+2.2,LY+0.05,LZ1],[LX+dx+5,LY+0.5,LZ1],[755.8,3.9,-322.9],[760.0,5.6,-329],[759.8,6.8,-336.6],[754.6,7.6,-342.8],[746,8,-345.2],[734,7.6,-345.4],[722,7.8,-345.3],[710,9.4,-343.6],[700,10.4,-341],[690,9.4,-338.8],[680,7.4,-337.5],[668,7.9,-337.4],[658,9,-337.4],[648,7.7,-337.4],[638,6.6,-337.3],[629,6.7,-335.4],[623.4,6.9,-330],[621.7,6.9,-322],[621.7,6.7,-312],[621.7,6.5,-302],[621.7,6.1,-292],[622.2,5.4,-283.6],[625,4.6,-276.6],[631,STY,-272.4],[637,STY,-272],
  [646,STY,-272],[652,STY+0.15,-272],[657,4.9,-271.9],[663,6.9,-271.4],[672,10.6,-270.2],[681,14.3,-268.6],[689,17.4,-267.3],[695,19,-266.9],[699.5,LIFT,-266.8],[705,18.2,-266.8],[712,14.4,-267.2],[718.6,10.6,-269.6],[724,8,-274.6],[727,7,-281.6],[727.6,7.2,-290],[727.6,7.3,-298],[728,6.2,-306],[729.2,4.6,-312.6],[731.6,3.4,-318.4],[LX-5.4,2.7,LZ0+0.5],[LX-2.2,LY+0.03,LZ0],[LX,LY,LZ0]];
export const LOOPX=742;
/* on the fair's ground? (the quay's own street lamps stay off it) */
export const inFair=(x,z)=>{if(OFF)return false;let s=false;for(let i=0,j=YARD.length-1;i<YARD.length;j=i++){const a=YARD[i],b=YARD[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])s=!s;}return s;};
/* (2026-12-25) the warm corner behind the popcorn stand (warmspots.js): x, z, the room it keeps clear of planters and mushrooms (fairmore.js) */
export const WARMAT=[512.4,-285.0,3.4];

/* (2026-12-26, the owner: "the path in the circus have random poles and walls in the middle": the town's own lamps, benches and bins were mapped before the fair had its
   ways) every mapped thing standing on a way steps back to just beside it; one that would land on another way goes. How far inside a way a point is: */
export const wayIn=(x,z)=>{let b=null;for(const e of WAY.e){const [a,c]=e.split(' '),A=WAY.p[a],B=WAY.p[c];if(!A||!B)continue;const h=/^[abcd]$/.test(a)&&/^[abcd]$/.test(c)?4.6:2.7,ux=B[0]-A[0],uz=B[1]-A[1],t=Math.max(0,Math.min(1,((x-A[0])*ux+(z-A[1])*uz)/(ux*ux+uz*uz||1))),px=A[0]+ux*t,pz=A[1]+uz*t,d=Math.hypot(x-px,z-pz);if(!b||d-h<b.d)b={d:d-h,h,px,pz,nx:d>0.05?(x-px)/d:-uz/Math.hypot(ux,uz),nz:d>0.05?(z-pz)/d:ux/Math.hypot(ux,uz)};}return b;};
/* a mapped thing in a ride's waiting line steps to the nearest free ground beside it (false: there is none) */
function offPen(p,r){if(penD(p[0],p[1])>r)return true;const [x0,z0]=p;for(let q=0.4;q<7;q+=0.4)for(let i=0;i<16;i++){const a=i/16*2*PI,x=x0+Math.sin(a)*q,z=z0+Math.cos(a)*q;if(penD(x,z)>r+0.1&&wayIn(x,z).d>r+0.1&&inFair(x,z)){p[0]=x;p[1]=z;return true;}}return false;}
export function fairClear(D){if(OFF)return 0;let n=0;const R={bench:1.15,banner:0.8,light:0.7,lamp:0.7};
  for(const src of [D.points||{},D.mly||{}])for(const k in src){if(/^(biz|ent|barrier|crossing|signal|hotel|manhole|grate|zebra|plain)$/.test(k))continue;const A=src[k];if(!Array.isArray(A)||!A.length||!Array.isArray(A[0]))continue;const r=R[k]||0.7;
    src[k]=A.filter(p=>{if(p[0]<480||p[0]>780||p[1]<-355||p[1]>-245)return true;if(!offPen(p,r)){n++;return false;}const w=wayIn(p[0],p[1]);if(w.d>r)return true;n++;for(const s of [1,-1]){const x=w.px+w.nx*s*(w.h+r+0.1),z=w.pz+w.nz*s*(w.h+r+0.1),v=wayIn(x,z);if(v.d>=r-0.05){p[0]=x;p[1]=z;return true;}}return false;});}
  return n;}
