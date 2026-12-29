// ============================================================================
//  MIKO — rooms: a real room behind every business's glass (2026-12-24, the owner: "a rework of all the interior business ... all look unique, and
//  have npcs inside ... a clever way to save memory but i wanna see each interior be completely unique ... make it realistic where you can really
//  see inside"). Every front with display glass (world.js DISPPANES) gets a plan of its own (roomplan.js): only numbers, a few hundred bytes. The
//  nearest nine that face the eye are built in 3D, a slice a frame, and dropped again when left behind. Once a frame they are drawn into a picture as
//  big as the screen, each room only where it is seen through its own front (roomclip.js), with people of the town inside; the panes, door panes
//  and transoms before Miko show that picture where they stand, so it is one room behind them all, with true depth. ?rooms=0 or S.noRooms: the painted
//  windows of before. The low tier keeps those.
// ============================================================================
import * as THREE from 'three';
import {S,scene,camera,renderer,view,gfDim,LPT} from './core.js';
import {DISPPANES,DISPINFO,OLDPANES,heightAt,maskAt,M} from './world.js';
import {goodsOf} from './shopwindow.js';
import {glassHook} from './facadepbr.js';
import {onFrame} from './waterrefl.js';
import {TOD} from './daytime.js';
import {Q} from './quality.js';
import {RMAX,RMU,ROOMX,ROOMDOOR,RMASK} from './roomclip.js';
import {plan as plan0,signature,looks,furnish,seeded,Room} from './roomplan.js';
import {storyTrade,storyWin,winter} from './stpstories.js';
const LITE=Q.low&&!Q.lowDev,LMAX=LITE?6:RMAX,OFF=Q.lowDev||typeof location!=='undefined'&&/[?&]rooms=0\b/.test(location.search),NEAR=LITE?26:42,DROP=LITE?34:50,PMAX=LITE?16:52;/* (2026-12-26, the owner: "i dont see the interior shops anymore, what happened? did they not load?" Light graphics on a computer had none at all: now six; High: fourteen, from further, shops before offices and lofts; the nearest street is dealt first, while Miko is still at home) */
export const ROOMS={redeal:0,on:!OFF,F:[],live:new Array(RMAX).fill(null),err:null,ms:0,tris:0,built:0,buildMs:0,rt:null,seen:0};
let PP=null,SEAT=null,CH=null,SHP=null,asked=false,planned=false,grp=null,PM=null,dirty=false,pickT=0,job=null,lastT=0;
const U={uL:{value:new Float32Array(RMAX)},uDay:{value:new THREE.Color()}},PU={uRmT:{value:null},uRmVP:{value:new THREE.Matrix4()},uRmF:{value:new Float32Array(RMAX)}};

const OLDT={cafe:'cafe',tearoom:'tea',resto:'resto',resto2:'resto',bistro:'resto',bar:'bar',zinc:'bar',brasserie:'pub',boutique:'fashion',bakery:'bakery',bakery2:'bakery',gallery:'gallery',books:'books',souvenir:'souvenir',shoes:'shoes',hats:'hats',fromagerie:'grocery',chocolatier:'sweets',saq:'wine',maple:'souvenir',florist:'flowers',pharmacy:'pharmacy',barber:'hair',jeweller:'jewel',antiques:'furniture',eyewear:'optic',icecream:'icecream',depanneur:'corner',galleryDark:'gallery',gallery2:'gallery',boutique2:'fashion',hotel:'hotel',bank:'bank',epicerie:'grocery'},OLDL=/^(lobby|entry|glass|glass2|stair|display|reno|tv)$/;
/* a front made by hand elsewhere (events.js), whenever it is built */
function gatherX(L){for(;NX<ROOMX.length;NX++){const X=ROOMX[NX];const p=X.panes[0],nx=Math.sin(p[3]),nz=Math.cos(p[3]),g={name:X.name,sp:{},room:X.room,X,quiet:false,nx,nz,ry:p[3],o:-1e9,u0:1e9,u1:-1e9,y0:1e9,y1:-1e9,P:[]};for(const p of X.panes){const u=p[0]*nz-p[2]*nx;g.P.push([p[0],p[1],p[2],p[3],p[4],p[5],1,1,p[6]?3:1,null]);g.o=Math.max(g.o,p[0]*nx+p[2]*nz);g.u0=Math.min(g.u0,u-p[4]/2);g.u1=Math.max(g.u1,u+p[4]/2);g.y0=Math.min(g.y0,p[1]-p[5]/2);g.y1=Math.max(g.y1,p[1]+p[5]/2);}L.push(g);}}
let NX=0;const SIG=new Set(),LK=new Set();
function divide(L){
  for(let i=L.length-1;i>=0;i--){const g=L[i];if(g.u1-g.u0<10.5)continue;const cols=[],pp=[];/* (one long sheet of glass is several panes to the rooms behind it) */for(const p of g.P){const n=p[4]>8.5?Math.round(p[4]/6.6):1;if(n<2){pp.push(p);continue;}for(let k=0;k<n;k++){const q=[...p],d=((k+0.5)/n-0.5)*p[4];q[0]=p[0]+g.nz*d;q[2]=p[2]-g.nx*d;q[4]=p[4]/n-0.02;pp.push(q);}}for(const p of pp.sort((a,b)=>(a[0]*g.nz-a[2]*g.nx)-(b[0]*g.nz-b[2]*g.nx))){const u=p[0]*g.nz-p[2]*g.nx,a=u-p[4]/2,b=u+p[4]/2,c=cols[cols.length-1];if(c&&a<c.b-0.05){c.b=Math.max(c.b,b);c.P.push(p);}else cols.push({a,b,P:[p]});}
    if(cols.length<2)continue;const n=Math.max(2,Math.round((g.u1-g.u0)/7.2)),out=[];let cur=null;for(const c of cols){if(!cur||(c.b-cur.a>(g.u1-g.u0)/n*1.12&&cur.b-cur.a>2.4)){cur={a:c.a,b:c.b,P:[...c.P]};out.push(cur);}else{cur.b=c.b;cur.P.push(...c.P);}}
    if(out.length<2)continue;L.splice(i,1,...out.map((c,k)=>({...g,u0:c.a,u1:c.b,P:c.P,part:k,y0:Math.min(...c.P.map(p=>p[1]-p[5]/2)),y1:Math.max(...c.P.map(p=>p[1]+p[5]/2))})));ROOMS.split=(ROOMS.split||0)+1;}}
/* ---- every front: its panes gathered by name and by the wall they stand in */
function gather(){const L=[];for(const [c,ps] of DISPPANES){const inf=DISPINFO.get(c);if(!inf)continue;const [name,sp]=inf,quiet=!!sp.quiet;for(const p of ps){const nx=Math.sin(p[3]),nz=Math.cos(p[3]),u=p[0]*nz-p[2]*nx,o=p[0]*nx+p[2]*nz;
      let g=L.find(g=>g.name===name&&Math.abs(g.nx-nx)+Math.abs(g.nz-nz)<0.12&&Math.abs(g.o-o)<1.2&&u>g.u0-(quiet?3.5:6)&&u<g.u1+(quiet?3.5:6));if(!g)L.push(g={name,sp,quiet,nx,nz,ry:p[3],o,u0:1e9,u1:-1e9,y0:1e9,y1:-1e9,P:[]});g.P.push(p);g.o=Math.max(g.o,o);g.u0=Math.min(g.u0,u-p[4]/2);g.u1=Math.max(g.u1,u+p[4]/2);g.y0=Math.min(g.y0,p[1]-p[5]/2);g.y1=Math.max(g.y1,p[1]+p[5]/2);}}
  /* two bits of one front the first pass kept apart, and what is too high or too small to be a shop's front */
  for(let i=0;i<L.length;i++)for(let j=L.length-1;j>i;j--){const a=L[i],b=L[j];if(a.name===b.name&&Math.abs(a.nx-b.nx)+Math.abs(a.nz-b.nz)<0.12&&Math.abs(a.o-b.o)<1.2&&b.u0<a.u1+4&&b.u1>a.u0-4&&!a.quiet){a.P.push(...b.P);a.u0=Math.min(a.u0,b.u0);a.u1=Math.max(a.u1,b.u1);a.y0=Math.min(a.y0,b.y0);a.y1=Math.max(a.y1,b.y1);a.o=Math.max(a.o,b.o);L.splice(j,1);}}
  /* a front longer than a shop is wide is several rooms side by side, as the real buildings are divided (2026-12-25, the owner: "large and empty ... it should be regular size like the others") */
  divide(L);
  /* the doors and windows that still had a painted room, and the fronts made by hand */
  {const H=new Map(),old=[],ck=(x,z)=>Math.floor(x/5)+','+Math.floor(z/5);for(const p of OLDPANES){const nx=Math.sin(p[3]),nz=Math.cos(p[3]),u=p[0]*nz-p[2]*nx,o=p[0]*nx+p[2]*nz,cc=p[6].replace(/^(F:|R_)/,'').replace(/_p$|\/.*$/,''),c0=cc.replace(/\d+$/,''),t=OLDL.test(cc)?'lobby':/office/i.test(cc)?'office':OLDT[cc]?cc:OLDT[c0]?c0:/^apt/.test(cc)?'loft':(ROOMS.unk=ROOMS.unk||{},ROOMS.unk[cc]=(ROOMS.unk[cc]||0)+1,'lobby');let g=null;const cx=Math.floor(p[0]/5),cz=Math.floor(p[2]/5);
      for(let i=-1;i<2&&!g;i++)for(let j=-1;j<2&&!g;j++)g=(H.get((cx+i)+','+(cz+j))||[]).find(g=>g.t===t&&Math.abs(g.nx-nx)+Math.abs(g.nz-nz)<0.12&&Math.abs(g.o-o)<0.8&&u-p[4]/2<g.u1+1.6&&u+p[4]/2>g.u0-1.6&&Math.max(g.u1,u)-Math.min(g.u0,u)<8.5);
      if(!g){g={name:'q:'+t+' '+p[0].toFixed(0)+' '+p[2].toFixed(0),t,sp:{quiet:/lobby|office|loft/.test(t)?t:0,dp:null},quiet:/lobby|office|loft/.test(t),old:1,nx,nz,ry:p[3],o,u0:1e9,u1:-1e9,y0:1e9,y1:-1e9,P:[]};old.push(g);const k=ck(p[0],p[2]);if(!H.has(k))H.set(k,[]);H.get(k).push(g);}
      g.P.push([p[0],p[1],p[2],p[3],p[4],p[5],1,1,p[5]>1.5&&p[4]<1.6?3:1,null]);g.o=Math.max(g.o,o);g.u0=Math.min(g.u0,u-p[4]/2);g.u1=Math.max(g.u1,u+p[4]/2);g.y0=Math.min(g.y0,p[1]-p[5]/2);g.y1=Math.max(g.y1,p[1]+p[5]/2);}
    ROOMS.old=old.length;divide(old);L.push(...old);}
  try{corners(L);}catch(e){ROOMS.err=String(e&&e.stack||e);}
  ROOMS.F=[];QUE=L;}
/* ---- a corner shop (2026-12-27, the owner: "when looking in the interior of a corner building with glass windows both sides show same npcs but different location, lets just choose
   one and remove the other in all corner places"): two fronts that meet at a corner were two rooms. The better one stays (a business with a name first, then the wider) and the glass
   round the corner looks into the same room from its side. Two real businesses with names of their own both stay */
function corners(L){const H=new Map(),E=[],C=6,rank=f=>(f.name.startsWith('q:')?0:4)+(f.quiet?0:2)+Math.min(8,f.u1-f.u0)/8;for(const f of L){if(f.X)continue;const m=(f.u0+f.u1)/2;f.cx=f.o*f.nx+m*f.nz;f.cz=f.o*f.nz-m*f.nx;for(const k of [-1,1]){const u=k<0?f.u0:f.u1,e={f,k,x:f.o*f.nx+u*f.nz,z:f.o*f.nz-u*f.nx},c=Math.floor(e.x/C)+','+Math.floor(e.z/C);E.push(e);(H.get(c)||H.set(c,[]).get(c)).push(e);}}
  const P=[];for(const e of E){const i=Math.floor(e.x/C),j=Math.floor(e.z/C);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const g of H.get((i+a)+','+(j+b))||[]){if(g.f===e.f)continue;const f=e.f,q=g.f,ra=rank(f),rb=rank(q);if(ra<rb||ra===rb&&(f.cx<q.cx||f.cx===q.cx&&f.cz<=q.cz))continue;const d=Math.hypot(e.x-g.x,e.z-g.z);if(d>3||Math.abs(f.nx*q.nx+f.nz*q.nz)>0.35||Math.abs(f.y0-q.y0)>1.8||f.y1<q.y0||q.y1<f.y0)continue;
      if((q.cx-f.cx)*f.nx+(q.cz-f.cz)*f.nz>0.3||(f.cx-q.cx)*q.nx+(f.cz-q.cz)*q.nz>0.3)continue;if(f.name!==q.name&&!f.name.startsWith('q:')&&!q.name.startsWith('q:'))continue;P.push([ra*10+rb-d,e,g]);}}
  P.sort((a,b)=>b[0]-a[0]);const gone=new Set();ROOMS.corners=0;for(const [,e,g] of P){const f=e.f,q=g.f;if(gone.has(f)||gone.has(q)||q.cor||f.cor&&f.cor[e.k])continue;const W=((q.o-(f.cx*q.nx+f.cz*q.nz)))/(e.k*(f.nz*q.nx-f.nx*q.nz));if(!(W>0.4&&W<(f.u1-f.u0)/2+3.2))continue;
    const dep=p=>f.o-(p[0]*f.nx+p[2]*f.nz),hw=p=>p[4]/2,inn=q.P.filter(p=>dep(p)+hw(p)<9.2),out=q.P.filter(p=>!inn.includes(p));if(!inn.length)continue;const S={k:e.k,W,P:inn,nx:q.nx,nz:q.nz,far:Math.max(...inn.map(p=>dep(p)+hw(p))),y0:Math.min(...inn.map(p=>p[1]-p[5]/2)),y1:Math.max(...inn.map(p=>p[1]+p[5]/2)),at:inn.map(p=>[dep(p)-hw(p),dep(p)+hw(p),p[1]-p[5]/2,p[1]+p[5]/2])};
    {let a=1e9,b=-1e9;for(const p of inn){const u=p[0]*q.nz-p[2]*q.nx;a=Math.min(a,u-hw(p));b=Math.max(b,u+hw(p));}const m=(a+b)/2;S.x=q.o*q.nx+m*q.nz;S.z=q.o*q.nz-m*q.nx;S.w=b-a;}
    (f.cor||(f.cor={}))[e.k]=S;ROOMS.corners++;if(!out.length)gone.add(q);else{q.P=out;q.u0=1e9;q.u1=-1e9;for(const p of out){const u=p[0]*q.nz-p[2]*q.nx;q.u0=Math.min(q.u0,u-hw(p));q.u1=Math.max(q.u1,u+hw(p));}const m=(q.u0+q.u1)/2;q.cx=q.o*q.nx+m*q.nz;q.cz=q.o*q.nz-m*q.nx;q.cor={[g.k]:{none:1}};}}
  for(const f of L)if(f.cor)for(const k of [-1,1])if(f.cor[k]&&f.cor[k].none)delete f.cor[k];if(gone.size){const K=L.filter(f=>!gone.has(f));L.length=0;for(const f of K)L.push(f);}}
const sidesOf=f=>f.cor?[f.cor[1],f.cor[-1]].filter(Boolean):[],allP=f=>f.cor?f.P.concat(...sidesOf(f).map(s=>s.P)):f.P,faces=f=>f.fc||(f.fc=[f,...sidesOf(f)]);
/* the plan, and for a corner the size the building gives it: its side wall on the side street's line, as deep as the glass there runs, the counter on the inner wall */
function plan(f,s){const S=plan0(f,s),L=sidesOf(f);if(!L.length)return S;S.w=+(2*Math.max(...L.map(q=>q.W))).toFixed(2);S.d=+Math.max(S.d,Math.max(...L.map(q=>q.far))+0.3).toFixed(2);S.h=+Math.max(S.h,Math.max(...L.map(q=>q.y1))-f.y+0.15).toFixed(2);if(L.length===1)S.flip=-L[0].k;S.open={};for(const q of L)S.open[q.k]=q.at.map(a=>[a[0],a[1],a[2]-f.y,a[3]-f.y]);
  S.open.front=f.P.map(p=>{const u=(p[0]-f.x)*f.nz-(p[2]-f.z)*f.nx;return [u-p[4]/2,u+p[4]/2,p[1]-p[5]/2-f.y,p[1]+p[5]/2-f.y];});return S;}
let QUE=null;
/* a front's place, its trade, and a room no other has; only the number it was dealt is kept (salt), the plan is worked out again when it is near */
function deal(f){const u=(f.u0+f.u1)/2;f.x=f.o*f.nx+u*f.nz;f.z=f.o*f.nz-u*f.nx;/* (o along the way out, u along the wall) */f.w=f.u1-f.u0;const g=heightAt(f.x+f.nx*0.7,f.z+f.nz*0.7);f.y=f.y0<g+0.35?f.y0-0.03:Math.min(g+0.1,f.y0);if(f.y0-f.y>1.6)f.y=f.y0-0.7;f.top=f.y1-f.y;
    let d=0.6,inn=false;for(;d<15;d+=0.5){let n=0;for(const k of [-0.3,0,0.3])if(maskAt(f.x-f.nx*d+f.nz*k*f.w,f.z-f.nz*d-f.nx*k*f.w)===M.BLD)n++;if(n>1)inn=true;else if(inn||d>2.4)break;}/* (the wall can stand a metre or two before the plan's edge) */f.deep=Math.max(3.4,d);
    f.win=storyWin(f.name,f.z);const st=storyTrade(f.name);f.trade=st?st:f.room?f.room:f.old&&!f.quiet?(OLDT[f.t]||'general'):f.quiet?(/lob|hall|entr/.test(String(f.sp.quiet))?'lobby':/off|bur|desk/.test(String(f.sp.quiet))?'office':'loft'):goodsOf(f.name,f.sp);
    for(let s=0;s<60;s++){const S=plan(f,s),a=signature(S),b=looks(S);f.salt=s;if(!SIG.has(a)&&!LK.has(b)){SIG.add(a);LK.add(b);break;}ROOMS.redeal++;}}

/* the check the brief asks for: how many rooms are the same as another (0, or it fails) */
export function check(){const A=new Map(),B=new Map(),D=new Map();let same=0,alike=0,size=0;for(const f0 of ROOMS.F){const f={S:f0.S||plan(f0,f0.salt)},a=signature(f.S),b=looks(f.S),c=[f.S.w,f.S.d,f.S.h].join('x');if(A.has(a))same++;if(B.has(b))alike++;if(D.has(c))size++;A.set(a,1);B.set(b,1);D.set(c,1);}return {fronts:ROOMS.F.length,same,alike,sameSize:size,ok:!same&&!alike};}

/* ---- the room's own paint: everything worked out from where a point is, no textures */
const VS=`attribute vec4 aC;attribute vec4 aL;attribute float aE;varying vec3 vP,vN,vW;varying vec4 vC,vL;varying float vE;void main(){vP=position;vN=normal;vC=vec4(aC.rgb*aC.rgb/65025.0,aC.a);vL=vec4(aL.rgb*aL.rgb,aL.a);vE=aE*3.0;vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`uniform float uL[${RMAX}];uniform vec3 uDay;uniform int uI;varying vec3 vP,vN,vW;varying vec4 vC,vL;varying float vE;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float ln(float v,float w){float f=fwidth(v)+1e-4,a=abs(fract(v-0.5)-0.5);return (1.0-smoothstep(w,w+f,a))*clamp(0.35/f,0.0,1.0);}
void main(){vec3 n=normalize(vN),a=abs(n),c=vC.rgb;int m=int(vC.a+0.5);vec2 q=a.y>0.6?vP.xz:a.x>a.z?vec2(vP.z,vP.y):vec2(vP.x,vP.y);float gl=0.0,sh=0.04,em=vE,t;
  if(m==1){float r=floor(q.x/0.14),y=q.y+h1(vec2(r,3.0))*2.0;float b=floor(y/1.6);c*=0.78+0.4*h1(vec2(r,b));c*=0.9+0.2*ns(vec2(q.x*60.0,y*3.0));c*=1.0-0.45*max(ln(q.x/0.14,0.012),ln(y/1.6,0.0015));gl=0.25;}
  else if(m==2){vec2 g=floor(q/0.34);c*=mod(g.x+g.y,2.0)<0.5?1.0:0.34;c*=1.0-0.2*max(ln(q.x/0.34,0.01),ln(q.y/0.34,0.01));gl=0.4;}
  else if(m==3){float r=floor(q.y/0.075);float x=q.x/0.215+mod(r,2.0)*0.5;vec3 bk=mix(vec3(0.33,0.12,0.075),c,0.42);c=bk*(0.7+0.55*h1(vec2(floor(x),r)));t=max(ln(x,0.028),ln(q.y/0.075,0.075));c=mix(c,vec3(0.5,0.46,0.4),t*0.75);}
  else if(m==4){float r=floor(q.y/0.075);float x=q.x/0.15+mod(r,2.0)*0.5;c*=0.92+0.12*h1(vec2(floor(x),r));t=max(ln(x,0.02),ln(q.y/0.075,0.04));c*=1.0-0.42*t;gl=0.5;}
  else if(m==5){c*=0.9+0.16*ns(q*2.6)+0.05*ns(q*17.0);}
  else if(m==6){vec2 g=fract(vec2(q.x/0.62,q.y/0.8));vec2 e=abs(g-0.5);float d=max(e.x,e.y);c*=1.0-0.35*(smoothstep(0.36,0.375,d)-smoothstep(0.39,0.405,d))+0.12*(smoothstep(0.405,0.41,d)-smoothstep(0.42,0.43,d));gl=0.12;}
  else if(m==7){vec2 g=q/0.11;float s=mod(floor((g.x+g.y)/4.0),2.0);vec2 u=s<0.5?vec2(g.x+g.y,g.x-g.y):vec2(g.x-g.y,g.x+g.y);float r=floor(u.y);c*=0.72+0.5*h1(vec2(r,s*7.0+floor((g.x+g.y)/4.0)));c*=1.0-0.4*ln(u.y,0.05);gl=0.28;}
  else if(m==8){float r=floor(q.x/0.034),k=h1(vec2(r,floor(q.y/0.42)));c*=0.45+1.0*k;c=mix(c,c.brg,step(0.72,h1(vec2(r,9.0))));c*=1.0-0.55*ln(q.x/0.034,0.06);t=fract(q.y/0.3);c=mix(c,vec3(0.75,0.6,0.3),step(0.62,t)*step(t,0.68)*0.6);}
  else if(m==9){c*=0.86+0.2*ns(q*70.0)*0.8+0.08*ns(q*6.0);sh=0.0;}
  else if(m==10){c=mix(c,mix(c,vec3(0.92),0.62),step(0.5,fract(q.x/0.17)));}
  else if(m==11){float k=ns(q*34.0),k2=ns(q*21.0+7.0);c=mix(c,c*0.42,step(0.7,k));c=mix(c,vec3(0.62,0.32,0.2),step(0.78,k2)*0.7);gl=0.45;}
  else if(m==12){gl=0.9;sh=0.25;}
  else if(m==13){/* a painting: nobody's, its own by its colour and place */vec2 p=q*2.1+c.rg*31.0;float k=ns(p)+0.5*ns(p*2.3)+0.25*ns(p*5.0);vec3 c2=vec3(c.b,c.r*0.8+0.1,c.g),c3=vec3(0.86,0.8,0.66);t=h1(floor(c.gb*97.0));if(t<0.35){c=mix(c,c2,smoothstep(0.7,0.76,k));c=mix(c,c3,smoothstep(1.05,1.1,k));}else if(t<0.7){float hz=vP.y+0.1*ns(vec2(q.x*4.0,1.0));c=mix(mix(c2,c3,0.4),c,smoothstep(1.52,1.56,hz));c=mix(c,vec3(0.9,0.7,0.4),1.0-smoothstep(0.1,0.12,length(vec2(fract(q.x*1.1)-0.5,vP.y-1.78))));}else{vec2 g=floor(q*5.0+c.rg*9.0);float z=h1(g);c=z<0.4?c:z<0.65?c2:z<0.85?c3:c*0.2;}}
  else if(m==14){float r=floor(q.y/0.055),L=h1(vec2(r,floor(q.x*1.1)));float on=step(0.22,fract(q.y/0.055))*step(fract(q.y/0.055),0.62)*step(0.18,h1(vec2(floor(q.x/0.012),r)))*step(fract(q.x*1.1),0.12+L*0.6)*step(0.2,L);vec3 ink=dot(c,vec3(0.33))>0.35?c*0.25:vec3(0.92,0.88,0.76);c=mix(c,ink,on*0.85);if(vE>0.5)em*=0.55+0.5*ns(q*7.0);}
  else if(m==16){vec2 g=q/0.075;g.y*=1.1547;float r=floor(g.y);g.x+=mod(r,2.0)*0.5;c*=0.88+0.2*h1(vec2(floor(g.x),r));c*=1.0-0.34*max(ln(g.x,0.06),ln(g.y,0.06));gl=0.4;}
  else if(m==17){float r=floor(q.y/0.27);float x=q.x/0.52+h1(vec2(r,2.0));vec2 id=vec2(floor(x),r);c=mix(c,vec3(0.38,0.36,0.33),0.6)*(0.72+0.5*h1(id))*(0.86+0.26*ns(q*13.0));t=max(ln(x,0.012),ln(q.y/0.27,0.03));c*=1.0-0.42*t;}
  else if(m==18){vec2 g=fract(q/0.6)-0.5;float d=length(g);c*=0.9+0.16*sin(d*34.0)*(1.0-smoothstep(0.34,0.42,d));c*=1.0-0.28*max(ln(q.x/0.6,0.012),ln(q.y/0.6,0.012));gl=0.2;}
  else if(m==19){vec2 g=vec2(q.x/0.1,q.y/0.09);float k=h1(floor(g)+floor(c.rg*50.0));t=step(0.3,fract(g.y))*step(fract(g.y),0.62);c=mix(c,mix(vec3(0.95),c.gbr,step(0.5,k)),t*0.75);}
  else if(m==20){float k=abs(ns(q*3.1+ns(q*5.0)*1.6)-0.5);c*=1.0-0.38*(1.0-smoothstep(0.0,0.05,k));gl=0.6;}
  else if(m==21){vec2 g=abs(fract(q*1.6)-0.5);t=step(0.32,max(g.x,g.y))*step(max(g.x,g.y),0.38);c=mix(c,vec3(0.85,0.76,0.58),max(t,step(g.x+g.y,0.13))*0.8);c*=0.85+0.25*ns(q*60.0);sh=0.0;}
  vec3 V=normalize(cameraPosition-vW);float nv=pow(1.0-abs(dot(normalize(mat3(1.0)*n),V)),3.0);float on=uL[uI];vec3 L=vL.rgb*2.5*on,D=uDay*vL.a;
  vec3 o=c*(L+D)+(L*0.35+D*0.5)*(sh+gl*(0.05+0.3*nv))+(m==15||m==14||em>0.0?c*em*mix(0.25,1.0,on):vec3(0.0));gl_FragColor=vec4(o,0.0);/* (the alpha is the people's: RMASK) */}`;
function matFor(i){const m=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:{...U,uI:{value:i}},stencilWrite:true,stencilRef:i+1,stencilFunc:THREE.EqualStencilFunc});m.name='room';return m;}
/* each room only behind its own panes: they are laid first as a number on the picture (its stencil), the far ones first, and a room is drawn where its number is */
function hole(i){return new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:i+1,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp});}const HOLES=[];
const MATS=[];

/* ---- building one: the furniture in one step, the light on it in the next */
function start(i,f){const S0=f.S,R=new Room(S0.w,S0.h,S0.d,seeded(S0.seed));const q={doors:[],panes:[]};for(const p of f.P){const u=(p[0]-f.x)*f.nz-(p[2]-f.z)*f.nx,a=u-p[4]/2,b=u+p[4]/2,y=p[1]-p[5]/2-f.y;if(y>1.9)continue;if(p[8]===3)q.doors.push(u);else q.panes.push([a,b,y]);}
  /* (a door of several panes is one door; panes side by side one window) */q.doors.sort((a,b)=>a-b);q.doors=q.doors.filter((v,k,a)=>!k||v-a[k-1]>0.75);q.panes.sort((a,b)=>a[0]-b[0]);const J=[];for(const p of q.panes){const l=J[J.length-1];if(l&&p[0]<l[1]+0.22&&Math.abs(p[2]-l[2])<0.5){l[1]=Math.max(l[1],p[1]);l[2]=Math.min(l[2],p[2]);}else J.push([...p]);}q.panes=J;
  if(f.X&&f.X.art)S0.art=f.X.art;q.win=f.win;furnish(R,S0,q);return {i,f,R};}
function finish(j){const {i,f,R}=j,o=ROOMS.live[i];if(!o||o.f!==f)return;const g=R.geometry();const m=new THREE.Mesh(g,MATS[i]||(MATS[i]=matFor(i)));m.position.set(f.x-f.nx*0.05,f.y,f.z-f.nz*0.05);m.rotation.y=f.ry;m.updateMatrixWorld(true);m.matrixAutoUpdate=false;g.computeBoundingSphere();o.mesh=m;o.tris=R.I.length/3;grp.add(m);o.season=R.season;o.sx=R.sx;if(R.mv){o.mv=R.mv;const q=o.mv.build(MATS[i]);m.add(q);q.updateMatrixWorld(true);}
  {const P=[],I=[];let n=0;for(const [x,y,z,ry,w,h] of allP(f)){const a=Math.sin(ry),b=Math.cos(ry);for(const [u,v] of [[-0.5,-0.5],[0.5,-0.5],[0.5,0.5],[-0.5,0.5]]){P.push(x+b*u*(w+0.05)+a*0.05,y+v*(h+0.05),z-a*u*(w+0.05)+b*0.05);}I.push(n,n+1,n+2,n,n+2,n+3);n+=4;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);o.hole=new THREE.Mesh(g,HOLES[i]||(HOLES[i]=hole(i)));o.hole.frustumCulled=false;o.hole.matrixAutoUpdate=false;grp.add(o.hole);}
  if(R.art&&f.X&&f.X.tex){o.art=[];for(const [k,x,y,z,w,h,ry] of R.art){const a=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:f.X.tex(k),stencilWrite:true,stencilRef:i+1,stencilFunc:THREE.EqualStencilFunc,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.ZeroFactor}));a.position.set(x,y,z);a.rotation.y=ry;m.add(a);a.updateMatrixWorld(true);o.art.push(a);}}
  const c=Math.cos(f.ry),s=Math.sin(f.ry);o.ppl=R.ppl.map(p=>({x:m.position.x+p[0]*c+p[2]*s,y:f.y+p[1],z:m.position.z-p[0]*s+p[2]*c,yaw:p[3]+f.ry,clip:p[4],staff:p[5],b:null}));ROOMS.built++;dirty=true;
  let r=0,gg=0,b=0;for(const l of R.lamps){r+=l[3];gg+=l[4];b+=l[5];}const n=Math.max(1,R.lamps.length),k=0.42;RMU.uRmC.value[i].set(r/n*k,gg/n*k,b/n*k,f.S.w/2);o.lc=[r/n*k,gg/n*k,b/n*k];
  RMU.uRmA.value[i].set(f.x,f.z,f.nx,f.nz);RMU.uRmB.value[i].set(f.w/2+0.05,f.y0-0.05,f.y1+0.05,f.S.d+0.1);{const L=sidesOf(f),D=RMU.uRmD.value[i];D.set(0,0,0,0);for(const q of L){D[q.k>0?'x':'y']=1;D.z=D.w?Math.min(D.z,q.y0-0.05):q.y0-0.05;D.w=D.w?Math.max(D.w,q.y1+0.05):q.y1+0.05;}}}
/* ---- an open door (2026-12-25): the dark behind the leaf was an old painted hall. While a shop's door stands open its doorway is one more hole into
   its own room, down to the floor, and shows the same picture as the panes, without the glass */
let DMAT=null;const DGEO=new THREE.PlaneGeometry(1,1);
function doorMat(){const m=new THREE.MeshBasicMaterial({color:0xffffff});m.onBeforeCompile=s=>{Object.assign(s.uniforms,PU);s.vertexShader='varying vec3 vDW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDW=(modelMatrix*vec4(position,1.0)).xyz;');
    s.fragmentShader='varying vec3 vDW;uniform sampler2D uRmT;uniform mat4 uRmVP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec4 rp=uRmVP*vec4(vDW,1.0);diffuseColor.rgb=textureLod(uRmT,clamp(rp.xy/max(rp.w,1e-3)*0.5+0.5,0.0,1.0),0.0).rgb;}');};m.customProgramCacheKey=()=>'roomdoor';return m;}
function closeDoor(o,i){if(!o||!o.dh)return;grp.remove(o.dh);o.dh=null;if(o.dU){o.dU.op.material=o.dU.op.userData.m0||o.dU.op.material;o.dU=null;}RMU.uRmB.value[i].y=o.f.y0-0.05;const L=sidesOf(o.f);if(L.length)RMU.uRmD.value[i].z=Math.min(...L.map(q=>q.y0))-0.05;}
ROOMDOOR.off=U=>{ROOMS.live.forEach((o,i)=>{if(o&&o.dU===U)closeDoor(o,i);});};
ROOMDOOR.fn=U=>{const d=U.d;if(!d||!ROOMS.on||S.noRooms||!grp)return;for(let i=0;i<RMAX;i++){const o=ROOMS.live[i];if(!o||!o.mesh)continue;if(o.dU===U)return;if(o.dU)continue;const f=o.f,F=faces(f).find(q=>{const dx=d.x-q.x,dz=d.z-q.z;return !(d.nx*q.nx+d.nz*q.nz<0.9||Math.abs(dx*q.nx+dz*q.nz)>1.3||Math.abs(dx*q.nz-dz*q.nx)>q.w/2+0.15);});if(!F||Math.abs(d.y-f.y)>1.6)continue;
    const op=U.op;if(!op.userData.m0)op.userData.m0=op.material;op.material=DMAT||(DMAT=doorMat());op.updateWorldMatrix(true,false);const h=new THREE.Mesh(DGEO,HOLES[i]||(HOLES[i]=hole(i)));h.matrixAutoUpdate=false;h.matrix.copy(op.matrixWorld);h.matrixWorld.copy(op.matrixWorld);h.matrixWorldAutoUpdate=false;h.frustumCulled=false;grp.add(h);o.dh=h;o.dU=U;o.dy=d.y;if(F===f)RMU.uRmB.value[i].y=Math.min(f.y0-0.05,d.y-0.02);else RMU.uRmD.value[i].z=Math.min(RMU.uRmD.value[i].z,d.y-0.02);return;}};
function drop(i){const o=ROOMS.live[i];if(!o)return;closeDoor(o,i);ROOMS.live[i]=null;RMU.uRmB.value[i].x=0;PU.uRmF.value[i]=0;if(o.mesh){grp.remove(o.mesh,o.hole);o.mesh.geometry.dispose();o.hole.geometry.dispose();if(o.mv)o.mv.mesh.geometry.dispose();for(const a of o.art||[]){a.geometry.dispose();a.material.dispose();}}for(const p of o.ppl||[])if(p.b){p.b.hide();p.b=null;}o.f.S=null;dirty=true;}
/* who is near and faces the eye */
const facing1=(f,x,z)=>(x-f.x)*f.nx+(z-f.z)*f.nz,facing=(f,x,z)=>{let v=facing1(f,x,z);if(f.cor)for(const q of sidesOf(f))v=Math.max(v,facing1(q,x,z));return v;};
function pick(){const x=camera.position.x,z=camera.position.z,y=camera.position.y;const L=[];for(const f of ROOMS.F){let ok=false,D=1e9;for(const q of f.cor?faces(f):[f]){const u=(x-q.x)*q.nz-(z-q.z)*q.nx,v=facing1(q,x,z),du=Math.max(0,Math.abs(u)-q.w/2),d=Math.hypot(du,v,Math.max(0,y-f.y-6)),k=v>0.15&&v>du*0.09;if(k&&!ok||(k||!ok)&&d<D)D=d;ok=ok||k;}f.dist=D;if(D<NEAR&&ok)L.push(f);}
  for(let i=0;i<RMAX;i++){const o=ROOMS.live[i];if(o&&(o.f.dist>DROP||facing(o.f,x,z)<-1.5))drop(i);}
  const score=f=>{const dx=f.x-x,dz=f.z-z,e=camera.matrixWorld.elements,front=-(dx*e[8]+dz*e[10]);const side=Math.abs(dx*e[0]+dz*e[2]);return f.dist+(front<-f.w/2-2?18:side-f.w/2>front*1.25+3?9:0)+(f.quiet?8:0);};L.sort((a,b)=>score(a)-score(b));L.length=Math.min(L.length,LMAX);
  for(const f of L){if(ROOMS.live.some(o=>o&&o.f===f))continue;let i=ROOMS.live.indexOf(null);if(i>=LMAX)i=-1;if(i<0){let w=-1,ws=score(f)+5;ROOMS.live.forEach((o,k)=>{if(!L.includes(o.f)&&score(o.f)>ws){ws=score(o.f);w=k;}});if(w<0)continue;drop(w);i=w;}if(!f.S)f.S=plan(f,f.salt);ROOMS.live[i]={f,k:0,on:-1,mesh:null,ppl:[]};}}
/* ---- the glass: the picture shown where each pane stands on the screen */
function glass(){const m=gfDim(new THREE.MeshBasicMaterial({map:DOT,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));const p=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{p.call(m,sh,r);Object.assign(sh.uniforms,PU);sh.vertexShader='attribute float aI;varying float vI;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvI=aI;');
    const a='vec4 sc=textureLod(map,gUv,max(l0,min(l0+mix(1.3,3.0,gs.y),4.6)));';if(!sh.fragmentShader.includes(a))ROOMS.err='the glass shader changed';
    sh.fragmentShader=`varying float vI;uniform sampler2D uRmT;uniform mat4 uRmVP;uniform float uRmF[${RMAX}];\n`+sh.fragmentShader.replace(a,`vec4 rp=uRmVP*vec4(vGfW,1.0);vec2 ru=rp.xy/max(rp.w,1e-3)*0.5+0.5;float rk=uRmF[int(vI+0.5)];
      if(rp.w<0.0||ru.x<0.0||ru.y<0.0||ru.x>1.0||ru.y>1.0||fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>rk)discard;/* (off the screen, as in the water: the painted pane behind) */
      vec4 sc=vec4(textureLod(uRmT,ru,0.0).rgb,1.0);gs.y=0.0;`).replace('float gl=gfLit(vGfW);','float gl=1.0;');};/* (the town's map of lit ground storeys is 2 m coarse and cut a window in two: the rooms keep their own hours) */
  const k=m.customProgramCacheKey;m.customProgramCacheKey=()=>k.call(m)+'|rooms';return m;}
let DOT=null;
function panes(){const P=[],Uv=[],C=[],A=[],I=[];let n=0;ROOMS.live.forEach((o,i)=>{if(!o||!o.mesh)return;for(const [x,y,z,ry,w,h] of allP(o.f)){const nx=Math.sin(ry),nz=Math.cos(ry);for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){P.push(x+nz*(a-0.5)*w+nx*0.05,y+(b-0.5)*h,z-nx*(a-0.5)*w+nz*0.05);Uv.push(a,b);C.push(1,1,1);A.push(i);}I.push(n,n+1,n+2,n,n+2,n+3);n+=4;}});
  const g=new THREE.BufferGeometry(),B=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));B('position',P,3);B('uv',Uv,2);B('color',C,3);B('aI',A,1);g.setIndex(I);if(PM)PM.geometry.dispose();
  if(!PM){DOT=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);DOT.needsUpdate=true;PM=new THREE.Mesh(g,glass());PM.name='shopRooms';PM.frustumCulled=false;PM.matrixAutoUpdate=false;PM.userData.noFig=true;scene.add(PM);glassHook([PM.material]);}else PM.geometry=g;PM.userData.n=n;}
/* ---- the people in them */
const _s=[0,0,0],KIT=['man','woman','suit','woman','man'];
function people(dt){if(!PP){if(!asked){asked=true;Promise.all([import('./people.js'),import('./performers.js'),import('./chars2d.js'),import('./shoplife.js')]).then(([a,b,c,d])=>{PP=a;SEAT=b.seatAt;CH=c;SHP=d.SH;}).catch(e=>{ROOMS.err=String(e);});}return;}
  if(!PP.PEOPLE.ready)return;let n=0;const x=camera.position.x,z=camera.position.z;const L=ROOMS.live.filter(o=>o&&o.mesh).sort((a,b)=>a.f.dist-b.f.dist);
  for(const o of L){const open=o.on>0.3&&!S.npcs===false||o.on>0.3&&S.npcs!==false,out=facing(o.f,x,z)<0||o.f.dist>26;for(let k=0;k<o.ppl.length;k++){const p=o.ppl[k];if(!open||out||n>=PMAX){if(p.b&&p.b.slot>=0)p.b.hide();continue;}n++;
      if(!p.b){const h=(o.f.S.seed+k*7919)>>>0;p.b=new PP.Body(PP.seeded(h),{kit:KIT[(h>>>3)%5],ult:0,scarf:false,prop:null});p.t=(h%97)/10;if(!p.b.ready){p.b=null;continue;}}
      p.b.play(p.clip,dt);let X=p.x,Y=p.y,Z=p.z;if(p.clip==='sit'&&SEAT){if(SEAT(p.b,'sit',X,Y,Z,p.yaw,_s)){X=_s[0];Y=_s[1];Z=_s[2];}}p.b.show(X,Y,Z,p.yaw+(p.clip==='sit'?0:Math.sin(uT*0.25+k*2)*0.35),o.f.dist);}}
  ROOMS.people=n;}
/* ---- is it open: the shop's own hours where shoplife.js keeps them */
function lit(o){const f=o.f;if(o.season===false)return 0.5;if(f.shp===undefined&&SHP&&SHP.ready){f.shp=SHP.FR.find(F=>F.name===f.name&&Math.hypot(F.mx-f.x,F.mz-f.z)<14)||null;}const h=__h();if(f.shp&&typeof f.shp.open==='boolean'&&SHP.near.includes(f.shp))return f.shp.open?1:0.1;const late=/^(fiveguys|paintings|pub|bar|hotel|lobby|resto|asian|pizza|loft|corner)$/.test(f.trade);const a=/^(cafe|bakery|hotel|lobby|corner|gym)$/.test(f.trade)?6.5:/^(pub|bar)$/.test(f.trade)?11:9;const b=late?(f.trade==='hotel'||f.trade==='lobby'?30:f.trade==='pub'||f.trade==='bar'?27:23.5):/^(office|bank|clinic|school|realestate|studio)$/.test(f.trade)?18.5:21.5;return (h>=a&&h<b)||h+24<b?1:0.1;}
let CLK=null;import('./daytime.js').then(m=>{CLK=m.CLK||null;}).catch(()=>{});const __h=()=>CLK?(CLK.hold!=null?CLK.hold:CLK.h):12;
/* ---- the picture */
let uT=0;const _b=new THREE.Box3(),_v=new THREE.Vector3(),LIST=[],_cc=new THREE.Color(),_fr=new THREE.Frustum(),_pm=new THREE.Matrix4();
function rect(){/* the piece of the screen the panes cover */let x0=1,y0=1,x1=0,y1=0,any=false;_pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);for(const o of ROOMS.live){if(!o||!o.mesh)continue;const f=o.f;let bx0=9,by0=9,bx1=-9,by1=-9,back=0,nn=0;for(const q of f.cor?faces(f):[f])for(const a of [-1,1])for(const y of [o.dh?Math.min(q.y0,o.dy-0.05):q.y0,q.y1]){nn++;_v.set(q.x+q.nz*a*q.w/2,y,q.z-q.nx*a*q.w/2);const e=_pm.elements,w=e[3]*_v.x+e[7]*_v.y+e[11]*_v.z+e[15];if(w<0.05){back++;continue;}_v.applyMatrix4(_pm);bx0=Math.min(bx0,_v.x);bx1=Math.max(bx1,_v.x);by0=Math.min(by0,_v.y);by1=Math.max(by1,_v.y);}
    if(back===nn){o.mesh.visible=false;continue;}if(back){bx0=by0=-1;bx1=by1=1;}bx0=Math.max(-1,bx0);by0=Math.max(-1,by0);bx1=Math.min(1,bx1);by1=Math.min(1,by1);o.mesh.visible=bx1>bx0&&by1>by0&&facing(f,camera.position.x,camera.position.z)>0;if(!o.mesh.visible)continue;any=true;x0=Math.min(x0,bx0*0.5+0.5);x1=Math.max(x1,bx1*0.5+0.5);y0=Math.min(y0,by0*0.5+0.5);y1=Math.max(y1,by1*0.5+0.5);}return any?[x0,y0,x1,y1]:null;}
/* (2026-12-29, 60 fps on Rue Saint-Paul) at 60 the rooms are drawn every second frame, the one the lamps' map rests (core.js LPT): the panes read them through the view they were drawn from (uRmVP). Every frame at 30, and while the view turns fast */
const DU={t:-1e9,l:-1e9,p:new THREE.Vector3(),q:new THREE.Quaternion(),n:0};
function due(){const n=performance.now(),gap=n-DU.l,since=n-DU.t;DU.l=n;if(!S.noTurns&&gap<25&&(since<20||LPT.drew&&since<40)&&DU.n===PM.userData.n&&DU.p.distanceToSquared(camera.position)<0.04&&DU.q.angleTo(camera.quaternion)<0.012)return false;DU.t=n;DU.n=PM.userData.n;DU.p.copy(camera.position);DU.q.copy(camera.quaternion);return true;}
function draw(){const rk=Math.min(LITE?0.7:0.85,1100/view.W)/* (2026-12-29: seen through glass, 1100 wide is plenty: at the sharpest settings they took 12 ms of the frame by night) */,W=Math.max(64,Math.round(view.W*rk)),H=Math.max(64,Math.round(view.H*rk));if(!ROOMS.rt){ROOMS.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:LITE?2:4,stencilBuffer:true,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});PU.uRmT.value=ROOMS.rt.texture;}else if(ROOMS.rt.width!==W||ROOMS.rt.height!==H)ROOMS.rt.setSize(W,H);
  camera.updateMatrixWorld();const r=rect();ROOMS.seen=r?1:0;if(!r)return;PU.uRmVP.value.copy(_pm);LIST.length=0;LIST.push(grp);for(const o of scene.children)if(o.isLight&&o.visible)LIST.push(o);for(const o of ROOMS.live)if(o&&o.mesh){o.hole.visible=o.mesh.visible;o.hole.renderOrder=-1000-o.f.dist;if(o.dh){o.dh.visible=o.mesh.visible;o.dh.renderOrder=o.hole.renderOrder;}}const fm=CH&&ROOMS.people?CH.flatMesh():null;let fs=null;if(fm){LIST.push(fm);const m=fm.material;fs=[m.stencilWrite,m.stencilRef,m.stencilFunc];m.stencilWrite=true;m.stencilRef=0;m.stencilFunc=THREE.NotEqualStencilFunc;}
  const ch=scene.children,ob=scene.onBeforeRender,mw=scene.matrixWorldAutoUpdate,sm=renderer.shadowMap.autoUpdate,prev=renderer.getRenderTarget(),pf=renderer.getActiveCubeFace(),pl=renderer.getActiveMipmapLevel(),ca=renderer.getClearAlpha(),ac=renderer.autoClear,bg=scene.background,rt=ROOMS.rt;renderer.getClearColor(_cc);
  rt.scissorTest=true;rt.scissor.set(Math.floor(r[0]*W)-2,Math.floor(r[1]*H)-2,Math.ceil((r[2]-r[0])*W)+4,Math.ceil((r[3]-r[1])*H)+4);rt.scissor.x=Math.max(0,rt.scissor.x);rt.scissor.y=Math.max(0,rt.scissor.y);
  grp.visible=true;scene.children=LIST;scene.onBeforeRender=()=>{};scene.matrixWorldAutoUpdate=false;renderer.shadowMap.autoUpdate=false;scene.background=null;renderer.autoClear=true;renderer.setClearColor(0x0c0a08,0);RMU.uRmOn.value=1;
  try{renderer.setRenderTarget(rt);renderer.render(scene,camera);}catch(e){ROOMS.err=String(e&&e.stack||e);ROOMS.on=false;console.warn('[rooms]',e);if((ROOMS.fails=(ROOMS.fails||0)+1)<6)setTimeout(()=>{ROOMS.on=true;},2500*ROOMS.fails);/* (one bad frame no longer empties every shop for good) */}
  finally{if(fs){const m=fm.material;m.stencilWrite=fs[0];m.stencilRef=fs[1];m.stencilFunc=fs[2];}RMU.uRmOn.value=0;scene.children=ch;scene.onBeforeRender=ob;scene.matrixWorldAutoUpdate=mw;renderer.shadowMap.autoUpdate=sm;renderer.autoClear=ac;scene.background=bg;renderer.setClearColor(_cc,ca);renderer.setRenderTarget(prev,pf,pl);grp.visible=false;}}
/* ---- the people in the rooms, laid into the town's mask of figures on the very panes and open doors they are seen through: white with a pen line in Nuit claire
   and in every look that treats the street's people so. One draw for all the glass, one for an open door; whoever stands before the window stays before it */
let MKS=null,MKP=null;const MKD=[];
const mkMat=door=>new THREE.ShaderMaterial({uniforms:{uRmT:PU.uRmT,uRmVP:PU.uRmVP,uRmF:PU.uRmF},side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,
  vertexShader:'attribute float aI;varying float vI;varying vec3 vP;void main(){vI=aI;vP=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0);}',
  fragmentShader:`varying float vI;varying vec3 vP;uniform sampler2D uRmT;uniform mat4 uRmVP;uniform float uRmF[${RMAX}];void main(){${door?'':'if(uRmF[int(vI+0.5)]<0.5)discard;'}vec4 r=uRmVP*vec4(vP,1.0);vec2 u=r.xy/max(r.w,1e-3)*0.5+0.5;if(r.w<0.0||u.x<0.0||u.y<0.0||u.x>1.0||u.y>1.0)discard;
    float a=textureLod(uRmT,u,0.0).a;if(a<0.35)discard;gl_FragColor=vec4(1.0,0.0,clamp((0.96-a)*2.2,0.0,1.0),1.0);}`});
RMASK.fn=(R,cam)=>{if(!PM||!PM.visible||!ROOMS.seen||!ROOMS.people||!ROOMS.rt)return;if(!MKS){MKS=new THREE.Scene();MKS.matrixWorldAutoUpdate=false;MKP=new THREE.Mesh(PM.geometry,mkMat(false));MKP.frustumCulled=false;MKP.matrixAutoUpdate=false;MKS.userData.door=mkMat(true);}
  MKP.geometry=PM.geometry;const L=[MKP];let n=0;for(const o of ROOMS.live)if(o&&o.dU){const op=o.dU.op,m=MKD[n]||(MKD[n]=new THREE.Mesh(op.geometry,MKS.userData.door));n++;m.geometry=op.geometry;m.matrixAutoUpdate=false;m.frustumCulled=false;m.matrixWorld.copy(op.matrixWorld);L.push(m);}MKS.children=L;R.render(MKS,cam);};
let qx=1e9,qz=0;const near1st=()=>{const x=camera.position.x,z=camera.position.z;if(Math.hypot(x-qx,z-qz)<60)return;qx=x;qz=z;const D=new Map();for(const f of QUE){const u=(f.u0+f.u1)/2;D.set(f,Math.hypot(f.o*f.nx+u*f.nz-x,f.o*f.nz-u*f.nx-z));}QUE.sort((a,b)=>D.get(b)-D.get(a));};
function dealSome(ms){if(!QUE)return;near1st();const t1=performance.now();while(QUE.length&&performance.now()-t1<ms){const f=QUE.pop();deal(f);ROOMS.F.push(f);}if(!QUE.length)QUE=null;}
function tick(dt){if(ROOMS.on&&!S.noRooms&&S.indoor&&DISPPANES.size){if(!planned){if((pickT+=dt)>1){planned=true;gather();grp=new THREE.Group();grp.name='rooms';grp.matrixAutoUpdate=false;}}else dealSome(1.5);}
  const off=!ROOMS.on||S.noRooms||S.indoor||S.fly&&camera.position.y>90;if(off){if(PM)PM.visible=false;for(const o of ROOMS.live)if(o)for(const p of o.ppl)if(p.b&&p.b.slot>=0)p.b.hide();return;}if(!DISPPANES.size)return;const t0=performance.now();uT+=dt;
  if(!planned){if((pickT+=dt)<1)return;planned=true;gather();grp=new THREE.Group();grp.name='rooms';grp.matrixAutoUpdate=false;return;}
  if(NX<ROOMX.length)gatherX(QUE||(QUE=[]));
  dealSome(4);
  if((pickT-=dt)<0){pickT=0.25;pick();}
  if(job){const j=job;job=null;finish(j);ROOMS.buildMs=performance.now()-t0;}else{let b=-1;ROOMS.live.forEach((o,i)=>{if(o&&!o.mesh&&(b<0||o.f.dist<ROOMS.live[b].f.dist))b=i;});if(b>=0){try{job=start(b,ROOMS.live[b].f);}catch(e){ROOMS.err=String(e&&e.stack||e);console.warn('[rooms]',ROOMS.live[b].f.name,e);ROOMS.F.splice(ROOMS.F.indexOf(ROOMS.live[b].f),1);drop(b);}ROOMS.startMs=performance.now()-t0;}}
  if(dirty){dirty=false;panes();}
  const day=TOD.dayK??1;U.uDay.value.setRGB(0.5,0.53,0.56).multiplyScalar(0.02+0.62*day);
  ROOMS.live.forEach((o,i)=>{if(!o||!o.mesh)return;if(o.season!==undefined&&o.season!==winter()){drop(i);return;}if(o.mv){o.mv.mesh.visible=!S.noAlive;if(!S.noAlive)o.mv.step(dt,__h());}const w=lit(o);o.on=o.on<0?w:o.on+(w-o.on)*(1-Math.exp(-dt*2));U.uL.value[i]=o.on*(1-0.25*day);if(o.art)for(const a of o.art)a.material.color.setScalar(0.12+0.8*o.on);const c=RMU.uRmC.value[i];c.set(o.lc[0]*o.on+0.06*day,o.lc[1]*o.on+0.06*day,o.lc[2]*o.on+0.065*day,o.f.S.w/2);o.k=Math.min(1,o.k+dt*1.8);PU.uRmF.value[i]=o.k*1.001;});
  try{people(dt);}catch(e){ROOMS.err=String(e&&e.stack||e);}
  if(PM)PM.visible=PM.userData.n>0;if(PM&&PM.visible&&due())draw();ROOMS.ms=ROOMS.ms*0.95+(performance.now()-t0)*0.05;}
if(!OFF)onFrame(tick);
if(typeof window!=='undefined')window.__rooms={ROOMS,check,pick,U};
