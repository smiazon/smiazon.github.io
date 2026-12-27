// ============================================================================
//  MIKO - the houses of Place Jacques-Cartier, built in Blender (2026-12-24, Step 5 the arcade, the owner: "yes please go ahead, if you want
//  please add more focused blender builds", "focus on the design of the first floor street side of the buildings").
//  Each house is one row of HOUSES. Its shape, shade and lamplight come from data/blender/pjc_<key>_build.py (the kit is bld_kit.py, the
//  bakes bld_pack.py); this file stands it on its real footprint, takes the old one away and gives it what changes: the hour, the wet, the
//  words on its signs, its people. The first is the arcade at 417 to 425, the former Hotel Nelson, with the garden gate beside it.
//    three versions by distance: near (rooms behind the glass, people), middle (the rooms are a picture), far (the front is a picture).
//    They hand over in a third of a second, dot by dot, so nothing jumps; only during that moment are two of them drawn
//    draws: near 2, middle 2, far 1. One shared picture for all the houses (pjcsheet.js), three small ones each
//    the words: NAMES has the real ones and invented ones for anything public. S.publicNames = true turns every sign at once
//  ALIVE LAYER (S.noAlive takes it away): the carriage arch answers Miko's bark, the bent bar in the gate, the lights over the court, the
//  lost glove, the wet brick and the letters that look freshly painted for a minute after rain, the people in the shops.
//  WHAT IS REAL: the footprint and heights (city survey), the arches, keystones, windows and doors (counted on street photos of 2024), the
//  painted wall. IMAGINED: every room behind the glass, the people, the names under S.publicNames.
//  Switches: ?arcade=0 (the old front back), S.publicNames, S.noAlive, Q.low (middle and far only, no detail sheet).
// ============================================================================
import {THREE,PI,clamp,S,scene,camera,renderer,addObb,addLight,addStreak,uTime,uWind,TERR,SKY_REFL,WET_U} from './core.js';
import {GROUND_SNOW} from './world.js';
import {Q} from './quality.js';
import {TOD} from './daytime.js';
import {PBR,twin,pbrMesh} from './pbr.js';
import {ROW} from './pjcrow.js';
import {CELL,sheetUniforms,SHEET_GLSL} from './pjcsheet.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const ARG=typeof location!=='undefined'?location.search:'';
const ON=!/[?&]arcade=0\b/.test(ARG);/* (2026-12-24: seen better than the old front by day, in the evening and in the rain, so it stands unless asked not to) */
export const PJB={on:ON,houses:[],err:null,ms:0};if(typeof window!=='undefined')window.__pjb=PJB;

// ---------------------------------------------------------------- the words: [real, invented]. One switch, S.publicNames
export const NAMES={
  hotel:['HOTEL NELSON','HOTEL LANTERNE'],garden:['Jardin Nelson','Jardin Lanterne'],bar:['Le 419','Le Perron'],
  scoop1:['mlle','mlle'],scoop2:['CATHERINE','ROSALIE'],scoop3:['CAFÉ - CRÈME GLACÉE - CRÊPE','CAFÉ - CRÈME GLACÉE - CRÊPE'],
  gift1:['boutique','boutique'],gift2:['bonjour montréal','petit merle'],gift3:['Boutique Cadeau','Boutique Cadeau']};
const nm=k=>NAMES[k][S.publicNames?1:0];

// ---------------------------------------------------------------- the houses. o: the front's uphill corner on the street line; t: the way along the front; metres
const HOUSES=[{key:'arcade',v:7,o:[280.0668,-381.7134],t:[0.87245,0.48869],y:10.9,box:[-0.3,26.1,-7.2,14,-17,1.5],
  cut:[[0,1.6],[23.95,1.6],[23.95,-16.95],[0,-16.95]],/* what goes of the city's model: the front block. Its low wings behind stay */
  own:[[-0.2,24.2,-17,1.6]],/* the walls the town no longer dresses, x0 x1 z0 z1 */
  shops:{'Mlle Catherine':5.0,'419 Resto Bar':14.2,'Terrasse 419':19.3},/* where each business really is along the front */
  doors:[[1.5,1.5,2.2,-5.05,'door'],[4.0,1.1,2.2,-5.35,'shop'],[12.17,1.2,2.3,-5.95,'door'],[22.38,1.1,2.2,-6.55,'door']],/* x, wide, high, foot, kind */
  lights:[[1.5,-3.4,1.2,0xffd9a8,3,6],[5.0,-3.9,1.3,0xffd2b0,4,7],[9.1,-3.9,1.3,0xffdcae,4,7],[14.5,-4.3,1.3,0xffbe78,4,7],[18.6,-4.6,1.3,0xffbe78,4,7],[22.6,-4.6,1.3,0xffd9a8,3,6],[24.8,-4.2,-1.0,0xffc684,3,6],[24.85,-8.6,-1.6,0xffc684,7,8,1],[24.85,-14.6,-1.2,0xffc684,8,10,1]],/* (the last two are the strings of bulbs over the court: Alive) */
  solid:'gate',people:'arcade'}];

/* the fourteen others (2026-12-25, the owner: "yes please" to building them all the same way): shapes from data/blender/pjc_row_houses.py, places in pjcrow.js. ?row=0 puts the old fronts back.
   their shop glass is the town's own (a real room behind each, rooms.js), so 'glass' hands every pane over; ALIAS: what a front is called on the map, KIND: shops the map does not have */
if(!/[?&]row=0\b/.test(ARG))for(const h of ROW)HOUSES.push({...h});
const ALIAS={'Auberge de la Place':'Paradiso','Souvenirs Place Jacques-Cartier':'Souvenirs Place Jacques Cartie'},
  KIND={'Harlow':['bar','bar'],'Solana':['resto','mexican'],'Le Cube 2':['shop','gift'],'Curateur Public':['office',''],'Bureau touristique':['shop','gift'],'Dairy Queen':['cafe','ice_cream'],"Ben & Jerry's":['cafe','ice_cream'],'Jacopo':['resto','italian']};
const frame=H=>{const [tx,tz]=H.t,nx=-tz,nz=tx,[ox,oz]=H.o;return {tx,tz,nx,nz,ry:Math.atan2(-tz,tx),W:(x,z)=>[ox+tx*x+nx*z,oz+tz*x+nz*z],L:(X,Z)=>{const a=X-ox,b=Z-oz;return [a*tx+b*tz,a*nx+b*nz];}};};
for(const H of HOUSES)H.f=frame(H);

/* world.js asks: is this stretch of wall one of ours? (its generic shopfronts, stone, windows, lamps and neon stay off it) */
export function pjcOwn(x,z,nx,nz){if(!ON)return null;for(const H of HOUSES){const [u,v]=H.f.L(x,z);for(const [a,b,c,d] of H.own)if(u>a&&u<b&&v>c&&v<d){if(nx!==undefined&&u<0.6&&!(H.ends&&H.ends.includes('L'))&&nx*H.f.tx+nz*H.f.tz<-0.8)return null;return H;}}return null;}

// ---------------------------------------------------------------- at build time: the old model cut away, the shops moved to their real doors, the gate's posts, the lamps
/* step 'cut' before the city is drawn; 'shops' once the businesses are on their fronts; 'signs' after their boards are planned */
export function pjcBuild(step,ctx){if(!ON)return false;
  try{
    if(step==='cut')for(const H of HOUSES)ctx.CITY_CUT.push(H.cut.map(([x,z])=>H.f.W(x,z)));
    else if(step==='shops'){for(const F of ctx.FACADES){if(F.b&&pjcOwn(F.mx,F.mz,F.nx,F.nz))F.b._fl=null;/* (no pink floodlights at its feet, facadelights.js: it has its own lamps) */if(!F.biz||!F.biz.length)continue;const H=pjcOwn(F.mx,F.mz,F.nx,F.nz);if(!H||F.nx*H.f.nx+F.nz*H.f.nz<0.9)continue;
        for(const b of F.biz){let x=H.shops[b.name];if(x===undefined)for(const k in H.shops)if(ALIAS[k]===b.name)x=H.shops[k];if(x===undefined)continue;b._pj=1;const [X,Z]=H.f.W(x,0);b.s=clamp((X-F.ax)*F.tx+(Z-F.az)*F.tz,0.8,F.len-0.8);}F.biz=F.biz.filter(b=>!(H.gone||[]).includes(b.name));F.biz.sort((a,b)=>a.s-b.s);}
      for(const H of HOUSES)if(H.row)for(const k in H.shops)if(KIND[k]){const [X,Z]=H.f.W(H.shops[k],0);let has=false,at=null;for(const F of ctx.FACADES){if(Math.abs(F.mx-X)+Math.abs(F.mz-Z)>60)continue;if(F.biz&&F.biz.some(b=>b.name===k)){has=true;break;}if(F.nx*H.f.nx+F.nz*H.f.nz>0.9){const u=(X-F.ax)*F.tx+(Z-F.az)*F.tz,o=Math.abs((X-F.ax)*F.nx+(Z-F.az)*F.nz);if(u>0&&u<F.len&&o<2.5)at=[F,u];}}
        if(!has&&at){const [F,u]=at;(F.biz=F.biz||[]).push({s:clamp(u,0.8,Math.max(0.8,F.len-0.8)),name:k,cat:KIND[k][0],fam:KIND[k][1]});F.biz.sort((a,b)=>a.s-b.s);}}}
    else if(step==='glass'){const A0=TERR.anchor;TERR.anchor=0;for(const H of HOUSES)for(const [name,x,y,z,face,w,h] of H.panes||[]){const nm2=ALIAS[name]||name,k=KIND[name]||[],[X,Z]=H.f.W(x,z),bz=ctx.biz(nm2)||{name:nm2,cat:k[0]||'shop',fam:k[1]||''},sp=ctx.planFront(nm2,ctx.frontSpec(nm2,bz.cat,bz.fam),X,Z,ctx.entKind(bz),'old');if(!sp)continue;
        const c=ctx.dispCell(nm2,sp);if(c>=0){ctx.dispAdd(c,X,H.y+y-h/2,Z,H.f.ry+(face==='R'?PI/2:face==='L'?-PI/2:0),w,h,0.92);PJB.panes=(PJB.panes||0)+1;}}TERR.anchor=A0;}
    else if(step==='walls')for(const H of HOUSES){const {nx,nz,tx,tz}=H.f,put=(x,z,a,b)=>{const [X,Z]=H.f.W(x,z);ctx.DRESSED.set(ctx.dkey(X,Z),[a,b,X,Z]);};/* (marked as dressed already: the street-photo stonework goes round it, and still reaches right up to it on the neighbour's side) */
        for(const [x0,x1,z0] of H.own){const eR=!H.row||H.ends.includes('R'),eL=H.row&&H.ends.includes('L');for(let x=x0+0.5;x<x1;x+=0.5)put(x,0,nx,nz);if(eR)for(let z=0;z>z0;z-=0.5)put(x1,z,tx,tz);if(eL)for(let z=0;z>z0;z-=0.5)put(x0,z,-tx,-tz);
          {const y0=H.row?H.y+H.lo-2:H.y-8,y1=H.y+(H.row?H.hi:14),C=(a,b,c,d,nx,nz)=>{const p=H.f.W(a,b),q=H.f.W(c,d);ctx.coverAdd(p[0],p[1],q[0],q[1],y0,y1,nx,nz,null);};C(Math.max(0,x0),0.25,x1,0.25,nx,nz);if(eR)C(x1+0.25,0.25,x1+0.25,z0,tx,tz);if(eL)C(x0-0.25,z0,x0-0.25,0.25,-tx,-tz);}/* (and on the books as covered: a later sweep dresses every wall nobody has covered yet) */}
        for(const [x,w,h,y,k] of H.doors){const [X,Z]=H.f.W(x,0);ctx.doorReg(X,Z,nx,nz,w,h,H.y+y,k,0x3a2a22);}}
    else if(step==='signs'){for(const r of ctx.BIZSIGNS){const H=pjcOwn(r.x,r.z);if(H&&r.nx*H.f.nx+r.nz*H.f.nz>0.8)r.pjb=1;}/* (they stay on the books, for the terraces and the shop life; bizsigns.js hangs no board) */for(const H of HOUSES)solids(H);load();}
  }catch(e){PJB.err=String(e&&e.stack||e);console.warn('[pjcbuild]',step,e);}return true;}
function solids(H){const A0=TERR.anchor;TERR.anchor=0;const {W,ry}=H.f;
  for(const [x,y,z,c,i,r,al] of H.lights){const [X,Z]=W(x,z),L=addLight(X,H.y+y,Z,c,i,r);if(al)(H.al=H.al||[]).push([L,i]);if(z>0)addStreak(X,Z,0.8,3,c,0.3,-1,H.y+y-1.75);}
  if(H.solid==='gate'){/* the gate: shut, but for the gap beside the bent bar */const GAP=24.54,HW=0.36,x0=23.8,x1=25.9;for(const [a,b] of [[x0,GAP-HW],[GAP+HW,x1]]){const [X,Z]=W((a+b)/2,-1.55);addObb(X,Z,(b-a)/2,0.07,ry,H.y-3.2,H.y-8);}}
  TERR.anchor=A0;}

// ---------------------------------------------------------------- shared state
const NIGHT={value:new THREE.Vector4(0,0,1,0)};/* x windows on, y lamps on, z alive, w day */
const DAMP={value:new THREE.Vector4(0,0,0,0)};/* x how wet the walls are, y how fresh the painted letters look, z snow */
const key=(m,k)=>{m.customProgramCacheKey=()=>'pjb1|'+k;return m;};
const FADE=`{float b=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(0.06711056,0.00583715))));if(uFade>0.0?b>=uFade:b<-uFade)discard;}`;/* (one version shows the dots the other leaves out) */

// ---------------------------------------------------------------- the sign picture: every word on the house, drawn here
function letters(x,txt,X,Y,w,h,lw){/* block letters with small feet, stroke by stroke, the way a wall painter lays them out */
  const G={H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],O:'o',T:[[0,0,1,0],[.5,0,.5,1]],E:[[0,0,0,1],[0,0,1,0],[0,.5,.75,.5],[0,1,1,1]],L:[[0,0,0,1],[0,1,1,1]],N:[[0,0,0,1],[0,0,1,1],[1,0,1,1]],S:'s',A:[[0,1,.5,0],[.5,0,1,1],[.2,.64,.8,.64]],R:[[0,0,0,1],[0,0,.7,0],[0,.5,.7,.5],[.45,.5,1,1]]};
  const n=txt.length,adv=w/(n-0.45);x.lineWidth=lw;x.lineCap='butt';x.lineJoin='miter';for(let i=0;i<n;i++){const g=G[txt[i]];if(!g)continue;const cw=adv*0.62,ox=X+i*adv,p=(a,b)=>[ox+a*cw,Y+lw/2+b*(h-lw)];
    if(g==='o'){x.beginPath();x.ellipse(ox+cw/2,Y+h/2,cw/2,(h-lw)/2,0,0,7);x.stroke();continue;}
    if(g==='s'){x.beginPath();x.moveTo(...p(1,.2));x.bezierCurveTo(...p(.9,-.08),...p(0,-.1),...p(0,.24));x.bezierCurveTo(...p(0,.56),...p(1,.44),...p(1,.76));x.bezierCurveTo(...p(1,1.1),...p(.1,1.08),...p(0,.8));x.stroke();continue;}
    for(const [a,b,c,d] of g){x.beginPath();x.moveTo(...p(a,b));x.lineTo(...p(c,d));x.stroke();if(a===c)for(const e of [b,d]){const q=p(a,e);x.fillRect(q[0]-lw*0.95,e===0?Y:e===1?Y+h-lw*0.42:q[1],lw*1.9,e===0||e===1?lw*0.42:0);}}
    if(txt[i]==='R'){x.beginPath();x.moveTo(...p(.7,0));x.bezierCurveTo(...p(1.05,0),...p(1.05,.5),...p(.7,.5));x.stroke();}}}
/* (2026-12-27, read off the street photos: the blue awning along 407 to 413 says Jardin Nelson, the red one at the corner Terrasse Jacques-Cartier) */
const READ={cartier:{ab:['JARDIN NELSON','JARDIN LANTERNE',{bg:'#27405c',col:'#f4ecd8',size:0.72,wide:0.88}]},corner:{ca:['TERRASSE JACQUES-CARTIER','TERRASSE   ·   DÉJEUNER   ·   DÎNER   ·   SOUPER']}};
function rowPic(H){const X=H.X;for(const k in READ[H.key]||{}){const q=X.words[k];if(q){const [a,b,o]=READ[H.key][k];q.t[0][0]=a;q.t[0][1]=b;if(o){q.bg=o.bg;q.t[0][3]=o.col;q.t[0][6]=o.size;q.t[0][7]=o.wide;}}}/* (its blue: grey letters on the white front could not be read) */let c=H.cv;if(!c){c=H.cv=document.createElement('canvas');c.width=X.sgw;c.height=X.sgh;}const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
  for(const k in X.words){const q=X.words[k],[a,b,w,h]=q.r;x.save();x.beginPath();x.rect(a,b,w,h);x.clip();if(q.bg){x.fillStyle=q.bg;x.fillRect(a,b,w,h);}if(q.edge){x.strokeStyle=q.edge;x.lineWidth=5;x.strokeRect(a+5,b+5,w-10,h-10);}
    x.textAlign='center';x.textBaseline='middle';/* a line: its words, the invented ones, the face, the colour, then across, down, how tall, how wide at most (2026-12-27: these were read one place off, every line of a menu lay on the others) */for(const t of q.t){x.fillStyle=t[3];x.font=t[2].replace('%',Math.round(t[6]*h));x.fillText(t[S.publicNames?1:0],a+w*t[4],b+h*t[5]+h*t[6]*0.04,w*t[7]);}x.restore();}
  signTex(H,c);}
function signTex(H,c){if(!H.tSign){const t=H.tSign=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;}H.tSign.needsUpdate=true;H.signFor=!!S.publicNames;}
function signPic(H,R){if(H.row)return rowPic(H);let c=H.cv;if(!c){c=H.cv=document.createElement('canvas');c.width=c.height=1024;}const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,1024,1024);
  const cell=(k,f)=>{const r=R[k];if(!r)return;x.save();x.beginPath();x.rect(...r);x.clip();x.translate(r[0],r[1]);x.fillStyle=x.strokeStyle='#fff';x.textAlign='center';x.textBaseline='middle';f(r[2],r[3]);x.restore();};
  const T=(s,X,Y,size,font,col,max)=>{x.fillStyle=col;x.font=`${font.replace('%',size)}`;x.fillText(s,X,Y,max);},JO='600 %px "Josefin Sans",Futura,sans-serif',FE='%px "IM Fell English",Georgia,serif',BR='%px "Caveat Brush",cursive',FI='italic 500 %px "Cormorant Garamond",Georgia,serif';
  const ink='#4a2f30';
  cell('hotel',(w,h)=>{x.fillStyle=x.strokeStyle='#e4d7bc';letters(x,nm('hotel').replace(' ','  '),16,14,w-32,h-28,15);});
  cell('gate',(w,h)=>{x.lineWidth=5;T(nm('garden'),w/2+2,h*.63+3,82,'italic '+FE,'#0d2233',w*.86);T(nm('garden'),w/2,h*.63,82,'italic '+FE,'#dcb65c',w*.86);x.strokeStyle='#5f7f86';x.lineWidth=2.5;for(let k=0;k<3;k++){x.beginPath();for(let i=0;i<=20;i++){const X=w*.4+i*w*.01,Y=h*.86+k*6+Math.sin(i*1.1+k)*2;i?x.lineTo(X,Y):x.moveTo(X,Y);}x.stroke();}});
  cell('awn419',(w,h)=>T(nm('bar'),w/2,h*.56,46,JO,'#f1e6da',w*.9));
  cell('cath',(w,h)=>{T(nm('scoop1'),w*.5,h*.42,44,BR,ink,w*.8);T(nm('scoop2'),w*.5,h*.72,35,'400 %px "Josefin Sans",Futura,sans-serif',ink,w*.86);});
  cell('cone',(w,h)=>{/* the big cone lying on its side, drawn with one pen */x.strokeStyle=ink;x.lineWidth=3;x.lineJoin='round';x.save();x.translate(w*.5,h*.42);x.rotate(-.42);x.beginPath();x.moveTo(-58,4);x.lineTo(14,-20);x.lineTo(14,24);x.closePath();x.stroke();x.lineWidth=1.6;for(let i=1;i<6;i++){const u=i/6;x.beginPath();x.moveTo(-58+72*u,4-24*u);x.lineTo(-58+72*Math.min(1,u+.28),4+20*Math.min(1,u+.28));x.moveTo(-58+72*u,4+20*u);x.lineTo(-58+72*Math.min(1,u+.28),4-24*Math.min(1,u+.28));x.stroke();}x.lineWidth=3;x.beginPath();x.moveTo(14,-20);x.bezierCurveTo(26,-40,58,-32,54,-12);x.bezierCurveTo(74,-6,70,22,48,20);x.bezierCurveTo(40,36,18,34,14,24);x.stroke();x.beginPath();x.arc(36,-8,10,2,5);x.stroke();x.restore();T(nm('scoop3'),w/2,h*.9,15,JO,ink,w*.96);});
  cell('gift1',(w,h)=>{x.strokeStyle=ink;x.lineWidth=2.4;x.beginPath();for(let i=0;i<9;i++){const a=i*.7;x.moveTo(w*.5,h*.46);x.quadraticCurveTo(w*.5+Math.cos(a)*18,h*.3+Math.sin(a)*10,w*.5+Math.cos(a)*34,h*.38+Math.sin(a)*24);}x.stroke();T(nm('gift1'),w*.5,h*.76,32,JO,ink,w*.8);});
  cell('gift2',(w,h)=>{T(nm('gift1'),w*.5,h*.5,24,BR,ink,w*.8);T(nm('gift2'),w*.5,h*.74,30,JO,ink,w*.88);});
  cell('menu',(w,h)=>{x.fillStyle='#f3eee6';x.fillRect(0,0,w,h);for(let k=0;k<7;k++)for(let s=0;s<2;s++){const X=w*(.28+.44*s),Y=24+k*41;x.fillStyle=['#dc9a94','#a8cbbd','#e6c98e','#c7a8c9'][(k+s*2)%4];x.beginPath();x.arc(X,Y,9.5,0,7);x.fill();x.fillStyle='#8a6a52';x.fillRect(X-3,Y+7,6,9);x.fillStyle='#8f8a84';x.fillRect(X-10,Y+19,20,1.6);}});
  cell('n419v',(w,h)=>[...'419'].forEach((s,i)=>T(s,w/2,h*(.18+.32*i),74,JO,'#2b2927')));
  cell('cadeau',(w,h)=>T(nm('gift3'),w/2,h*.56,34,JO,'#f3cba6',w*.96));cell('cafe',(w,h)=>T('crêpes  gaufres  glaces',w/2,h*.55,23,JO,ink,w*.94));
  cell('n425',(w,h)=>T('425',w/2,h*.58,42,JO,'#f3f3ef'));cell('n419s',(w,h)=>T('419',w/2,h*.58,32,JO,'#e6d59c'));
  cell('plate',(w,h)=>{x.fillStyle='#ad1a32';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(w/2,h*.4,12,0,7);x.moveTo(w/2,h*.4+12);x.lineTo(w/2,h*.78);x.stroke();});
  cell('nosmoke',(w,h)=>{x.fillStyle='#f2f2ee';x.fillRect(0,0,w,h);x.strokeStyle='#bf2a34';x.lineWidth=4;x.beginPath();x.arc(w/2,h/2,16,0,7);x.moveTo(w/2-11,h/2-11);x.lineTo(w/2+11,h/2+11);x.stroke();x.fillStyle='#333';x.fillRect(w/2-10,h/2-2,20,4);});
  cell('card',(w,h)=>{x.fillStyle='#eee2c2';x.fillRect(0,0,w,h);x.fillStyle='#b9a05e';x.beginPath();x.ellipse(w/2,34,34,17,0,0,7);x.fill();T(nm('garden'),w/2,70,20,'italic '+FE,'#6b5226',w*.9);x.fillStyle='#8f7a4c';for(let k=0;k<8;k++)x.fillRect(w*.2+(k%3)*4,96+k*12,w*.6-(k%3)*8,2.2);});
  cell('chalk',(w,h)=>{x.fillStyle='#272b29';x.fillRect(0,0,w,h);T('ce soir',w/2,34,28,BR,'#f0ebe0');for(const [i,s] of ['soupe','moules','tarte'].entries())T(s,w/2,82+i*36,25,BR,['#f0ebe0','#e9cf8c','#e8b3a8'][i]);});
  cell('poster1',(w,h)=>{x.fillStyle='#2f5f86';x.fillRect(0,0,w,h);x.fillStyle='#efc654';x.beginPath();x.arc(w/2,h*.42,24,0,7);x.fill();x.fillStyle='#17334a';x.fillRect(w/2-3,h*.3,6,h*.5);});cell('poster2',(w,h)=>{x.fillStyle='#ae3b46';x.fillRect(0,0,w,h);T('jazz',w/2,h*.4,34,BR,'#f4ebdc');x.fillStyle='#f4ebdc';for(let i=0;i<5;i++)x.fillRect(16+i*13,h*.66,5,24-((i*7)%13));});
  cell('poster3',(w,h)=>{x.fillStyle='#e6dabd';x.fillRect(0,0,w,h);x.strokeStyle='#2b2927';x.lineWidth=5;x.beginPath();x.moveTo(20,h*.7);x.quadraticCurveTo(w/2,h*.1,w-20,h*.7);x.stroke();T('19 h',w/2,h*.84,20,JO,'#2b2927');});
  cell('shirts',(w,h)=>{for(let i=0;i<4;i++){const X=25+i*50;x.fillStyle=['#345f86','#e9e2d2','#a83a44','#5b7a5a'][i];x.beginPath();x.moveTo(X-20,24);x.lineTo(X-8,16);x.lineTo(X+8,16);x.lineTo(X+20,24);x.lineTo(X+15,38);x.lineTo(X+11,36);x.lineTo(X+11,96);x.lineTo(X-11,96);x.lineTo(X-11,36);x.lineTo(X-15,38);x.fill();}});
  cell('mail',(w,h)=>{x.fillStyle='#93744c';x.fillRect(0,0,w,h);for(let j=0;j<3;j++)for(let i=0;i<5;i++){x.fillStyle='#b28f5e';x.fillRect(5+i*31,5+j*32,27,27);x.fillStyle='#3d2e1d';x.fillRect(10+i*31,11+j*32,17,4);}});
  signTex(H,c);}

// ---------------------------------------------------------------- the body: stone, brick, wood, cloth, rooms
/* kinds, as bld_kit.py numbers them: 0 plain 1 wall 2 cloth 3 leaf 4 lamp 5 sign 6 room 7 room lamp 8 painted brick 9 swinging 10 bulb 11 the bent bar 12 blind */
function bodyMat(H,U,far,fade){const X=H.X,full=!Q.low&&!far,m=new THREE.MeshLambertMaterial({vertexColors:true,side:far?THREE.FrontSide:THREE.DoubleSide});m.name='pjb_'+H.key+(far?'_far':'');
  const RW=!!H.row,HK=RW?'row':H.key,hn=RW?{z0:0,z1:-1,y0:0,y1:1}:X.hn,hc=X.signs.hotel||[0,0,0,0],f2=(...a)=>a.map(v=>v<0?'('+(+v).toFixed(5)+')':(+v).toFixed(5)).join(',');
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uNight:NIGHT,uDamp:DAMP,uTime,uWindB:uWind});if(full)sheetUniforms(sh);
    sh.vertexShader='attribute vec4 det;uniform vec4 uNight,uWindB;uniform float uTime;varying vec2 vAU,vDU;varying vec4 vDT;varying vec3 vTu,vTv,vBP,vBN;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float ki=floor(det.y/8.0+0.001),a=det.y-8.0*ki;vAU=uv;vDT=vec4(det.x,ki,det.z/255.0,det.w/255.0);vBP=position;vBN=normal;
      {vec3 tu=(a<0.5)?vec3(1.0,0.0,0.0):(a<1.5)?vec3(0.0,0.0,1.0):(a<2.5)?vec3(1.0,0.0,0.0):(a<3.5)?vec3(0.0,0.0,1.0):vec3(0.0,1.0,0.0);vec3 tv=(a<0.5)?vec3(0.0,0.0,1.0):(a<2.5)?vec3(0.0,1.0,0.0):(a<3.5)?vec3(1.0,0.0,0.0):(a<4.5)?vec3(0.0,0.0,1.0):vec3(1.0,0.0,0.0);
       vDU=vec2(dot(position,tu),dot(position,tv));vTu=normalMatrix*tu;vTv=normalMatrix*tv;}/* (which way the detail lies on this face came with it) */
      ${far?'':`if(ki>1.5&&ki<3.5){float w=uWindB.z*(ki>2.5?0.022:0.007);transformed+=vec3(sin(uTime*1.7+position.y*2.1+position.z*1.3),0.0,sin(uTime*2.1+position.x*1.9))*w;}
      else if(ki>8.5&&ki<9.5){float h=max(0.0,${f2(X.gloveY||-3.6)}-position.y);transformed.x+=sin(uTime*1.4)*uWindB.z*0.10*h;if(uNight.z<0.5)transformed=vec3(0.0,-60.0,0.0);}
      else if(ki>9.5&&ki<10.5){if(uNight.z<0.5)transformed=vec3(0.0,-60.0,0.0);else transformed.x+=sin(uTime*1.1+position.z)*uWindB.z*0.02;}
      else if(ki>10.5&&ki<11.5&&position.x>${f2(X.gap||24.46)}){float h=position.y-${f2(X.gateFoot)},k=smoothstep(0.02,0.36,h)*(1.0-smoothstep(0.50,1.10,h))*uNight.z;transformed.x+=0.21*k;transformed.z+=0.10*k;}/* the bent bar: straight with the Alive layer off */`}`);
    let f=(full?SHEET_GLSL:'')+(fade?'uniform float uFade;':'')+'vec3 L2(vec3 c){return pow(max(c,vec3(0.0)),vec3(2.2));}/* (the files hold screen colours; light is worked out in linear) */uniform sampler2D tWall,tSign;uniform vec4 uNight,uDamp;varying vec2 vAU,vDU;varying vec4 vDT;varying vec3 vTu,vTv,vBP,vBN;\n'+sh.fragmentShader;
    f=f.replace('#include <color_fragment>',`${fade?FADE:''}
      float ki=floor(vDT.y+0.5),bAO=vColor.a,bLi=vDT.w,bRo=vDT.z,isR=(ki==6.0||ki==7.0)?1.0:0.0;vec3 bc=L2(vColor.rgb),bE=vec3(0.0);float pic=(ki==1.0||ki==8.0)?1.0:0.0;vec3 wp=texture2D(tWall,vAU).rgb;
      ${far?`bc*=mix(vec3(1.0),L2(wp),pic);bE+=L2(texture2D(tWall,vAU+vec2(0.0,0.5)).rgb)*pic*uNight.x*1.25;`
        :`bc*=mix(vec3(1.0),pow(wp.r*2.0,0.72)*mix(vec3(0.93,0.98,1.02),vec3(1.0),smoothstep(0.26,0.50,wp.r)),pic);/* (the town's looks add contrast of their own: a little is held back here) *//* (soot is cooler than the stone it sits on) */bAO=mix(bAO,wp.g,pic);bLi=mix(bLi,wp.b,pic);`}
      ${full?`int ce=int(vDT.x+0.5)-1;float bOn=ce>=0?1.0:0.0;vec4 bD=pjcD(max(ce,0),vDU);bc=mix(bc,mix(bc*bD.b*2.0,L2(pjcC2(max(ce,0))),bD.a),bOn);`:''}
      vec4 sg=texture2D(tSign,vAU);if(ki==5.0)bc=mix(bc,L2(sg.rgb/max(sg.a,0.01)),sg.a);
      if(ki==8.0&&${RW?'false':'true'}){/* the painted wall: the hotel's letters, worn thin but for the minute after rain; wet brick is darker */
        vec2 h=vec2((-vBP.z-${f2(-hn.z0)})/${f2(-hn.z1+hn.z0)},(${f2(hn.y1)}-vBP.y)/${f2(hn.y1-hn.y0)});float dk=mix(1.0,0.60,uDamp.x);bc*=dk;
        if(h.x>0.0&&h.x<1.0&&h.y>0.0&&h.y<1.0){vec4 t=texture2D(tSign,(vec2(${f2(hc[0])},${f2(hc[1])})+h*vec2(${f2(hc[2])},${f2(hc[3])}))/1024.0);
          ${full?'float wr=smoothstep(0.30,0.62,bD.b);':'float wr=0.75;'}float k=t.a*mix(0.30+0.42*wr*smoothstep(0.35,0.62,wp.r+0.12),0.94,uDamp.y);bc=mix(bc,mix(vec3(0.52,0.41,0.27),vec3(0.89,0.79,0.58),uDamp.y),k);}}
      else if(ki<0.5&&vDT.x>0.5&&vBN.y>0.5)bc*=mix(1.0,0.66,uDamp.x);
      bc=mix(bc,vec3(0.90,0.93,0.97),uDamp.z*smoothstep(0.55,0.9,vBN.y)*(1.0-isR)*0.85);
      float ao=mix(0.20,1.0,pow(bAO,0.75));/* (never quite black: the sky and the pale paving reach into every reveal) */
      if(isR>0.5){diffuseColor.rgb=vec3(0.0);bE+=ki==7.0?bc*(uNight.x*1.45+0.30*uNight.w):bc*(ao*0.90*uNight.w+vec3(1.0,0.80,0.56)*bLi*(uNight.x*1.7+0.25*uNight.w));}
      else{diffuseColor.rgb=bc*ao;
        if(ki==4.0)bE+=bc*(uNight.y*1.55+0.10*uNight.w);else if(ki==10.0)bE+=bc*(uNight.y*1.6+0.12*uNight.w);
        else if(ki==12.0){diffuseColor.rgb*=0.74;bE+=bc*vec3(1.0,0.82,0.58)*vDT.z*uNight.x*0.78;}
        bE+=bc*vec3(1.0,0.76,0.48)*bLi*uNight.y*1.15;}/* the light its own lamps and shop windows throw on it, baked */`);
    f=f.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      ${full?'normal=normalize(normal+(vTu*(bD.r-0.5)+vTv*(bD.g-0.5))*(bOn*-1.1)*(gl_FrontFacing?1.0:-1.0));':''}`);
    f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(bRo,bRo*0.55,uDamp.x);').replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\nmetalnessFactor=(vDT.x>9.5&&vDT.x<10.5)?0.6:(vDT.x>6.5&&vDT.x<7.5)||(vDT.x>11.5&&vDT.x<12.5)?0.35:0.0;`);/* (only the Human vision twin has these) */
    f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=bE;');
    sh.fragmentShader=f;};
  return key(m,'b'+(far?'F':'')+(full?'f':'l')+(fade?'d':'')+HK);}

// ---------------------------------------------------------------- the glass: panes upstairs, shop windows, the words painted on them
function glassMat(H,U,mid,fade){const m=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false});/* (the staff are drawn after it: glass that wrote its depth hid them) */m.name='pjb_glass';if(H.row)mid=false;const r=H.X.roompic||[0,1,0,1],f2=(...a)=>a.map(v=>v<0?'('+(+v).toFixed(5)+')':(+v).toFixed(5)).join(',');
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uNight:NIGHT,uSkyH:SKY_REFL.h,uSkyZ:SKY_REFL.z});
    sh.vertexShader='attribute vec4 gk;varying vec4 vGK;varying vec2 vGU;varying vec3 vBP,vBD,vBN;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vGK=gk;vGU=uv;vBP=position;vBN=normal;vBD=((modelMatrix*vec4(position,1.0)).xyz-cameraPosition)*mat3(modelMatrix);`);
    sh.fragmentShader=(fade?'uniform float uFade;':'')+`vec3 L2(vec3 c){return pow(max(c,vec3(0.0)),vec3(2.2));}uniform sampler2D tSign,tRoom;uniform vec4 uNight;uniform vec3 uSkyH,uSkyZ;varying vec4 vGK;varying vec2 vGU;varying vec3 vBP,vBD,vBN;
      float gh(float n){return fract(sin(n*91.345)*47453.5);}
      vec3 gSky(vec3 r){vec3 lo=uSkyH*mix(0.62,0.26,smoothstep(0.0,-0.35,r.y));float roof=0.30+0.06*sin(r.x*9.0)+0.03*sin(r.x*23.0);return r.y>roof?mix(uSkyH,uSkyZ,smoothstep(0.0,0.8,r.y)):r.y>0.0?uSkyH*0.55:lo;}/* what stands across the square, then the sky */
      `+sh.fragmentShader.replace('#include <color_fragment>',`${fade?FADE:''}
      float gk_=floor(vGK.x+0.5);vec3 gE=vec3(0.0),gd=normalize(vBD),gn=normalize(vBN);float ga=1.0,cs=max(-dot(gd,gn),0.0),gF=0.05+0.95*pow(1.0-cs,5.0);vec3 gS=gSky(reflect(gd,gn));diffuseColor.rgb=vec3(0.0);
      if(gk_==2.0){vec4 s=texture2D(tSign,vGU);if(s.a<0.02)discard;s.rgb=L2(s.rgb);diffuseColor.rgb=s.rgb;ga=s.a;gE=s.rgb*uNight.y*0.25;}
      else if(gk_==0.0){/* upstairs: a dim room, a lamp somewhere in it on some evenings */
        float sd=vGK.y,li=vGK.z/3.0;vec2 pu=vBP.xy+gd.xy/max(-gd.z,0.15)*1.6;float lx=gh(sd)*0.8-0.4,sp=exp(-2.2*abs(fract(pu.x*0.49+gh(sd*3.0))-0.5+lx*0.3));vec3 rm=vec3(0.052,0.060,0.066)*uNight.w*(0.55+0.45*sp);
        gE=rm*(1.0-gF)+vec3(1.0,0.72,0.42)*li*uNight.x*(0.36+0.62*sp)+gS*(gF+mix(0.06,0.22,uNight.w))*0.9;}/* (old panes hold the sky by day) */
      else{${mid?`vec2 q=vec2((vBP.x-${f2(r[0])})/${f2(r[1]-r[0])},(${f2(r[3])}-vBP.y)/${f2(r[3]-r[2])});q.x+=gd.x/max(-gd.z,0.2)*0.02;q.x=clamp(q.x,0.0,1.0);q.y=clamp(q.y,0.002,0.998)*0.5;vec3 dy=L2(texture2D(tRoom,q).rgb),ni=L2(texture2D(tRoom,q+vec2(0.0,0.5)).rgb);
        gE=(dy*0.85*uNight.w+ni*vec3(1.0,0.80,0.56)*uNight.x*1.7)*(1.0-gF)+gS*(gF+mix(0.03,0.10,uNight.w));`
        :`ga=clamp(gF+mix(0.05,0.12,uNight.w),0.0,1.0);gE=gS;`}}
      diffuseColor.a=ga;`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;');};
  return key(m,'g'+(mid?'m':'n')+(fade?'d':'')+(H.row?'row':H.key));}

// ---------------------------------------------------------------- the files
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('no '+u));i.src=u;});
const tex=i=>{const t=new THREE.Texture(i);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;t.needsUpdate=true;return t;};
const REN={_det:'det',_gk:'gk'};
/* places come as whole millimetres and the facing folded into two bytes: opened here, the rest goes to the graphics card as it is */
function geo(o){const s=o.geometry,g=new THREE.BufferGeometry(),p=s.attributes.position,q=s.attributes._on,n=p.count,P=new Float32Array(n*3),N=new Int8Array(n*4),k=o.scale.x;
  for(let i=0;i<n;i++){P[i*3]=p.getX(i)*k;P[i*3+1]=p.getY(i)*k;P[i*3+2]=p.getZ(i)*k;let x=q.getX(i),y=q.getY(i);const z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=(1-Math.abs(y))*(x>=0?1:-1),b=(1-Math.abs(x))*(y>=0?1:-1);x=a;y=b;}const l=127/(Math.hypot(x,y,z)||1);N[i*4]=x*l;N[i*4+1]=y*l;N[i*4+2]=z*l;}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));for(const a in s.attributes)if(a!=='position'&&a!=='_on'&&a!=='normal')g.setAttribute(REN[a]||a,s.attributes[a]);g.setIndex(s.index);g.computeBoundingSphere();return g;}
const V=H=>'?v='+H.v;
function load(){for(const H of HOUSES){if(H.asked)continue;H.asked=true;const D='assets/props/pjc/'+H.key;
    Promise.all([new GLTFLoader().loadAsync(D+'.glb'+V(H)),...['_wall.jpg','_far.jpg',...(H.row?[]:['_rooms.jpg'])].map(s=>img(D+s+V(H)))]).then(([g,w,f,r])=>place(H,g,w,f,r)).catch(e=>{PJB.err=String(e&&e.stack||e);console.warn('[pjcbuild] the files failed, a plain block stands in',e);standIn(H);});}}
function place(H,gltf,w,f,r){H.X=gltf.scene.userData&&gltf.scene.userData.signs?gltf.scene.userData:(gltf.parser.json.scenes[0].extras||gltf.parser.json.extras);const X=H.X;X.gateFoot=X.gateFoot??-6.55;
  signPic(H,X.signs);if(document.fonts&&document.fonts.load)Promise.all(['600 30px "Josefin Sans"','30px "IM Fell English"','italic 30px "IM Fell English"','30px "Caveat Brush"'].map(q=>document.fonts.load(q))).then(()=>signPic(H,X.signs),()=>{});
  const G=H.g=new THREE.Group();G.name='pjb_'+H.key;const [ox,oz]=H.o;G.position.set(ox,H.y,oz);G.rotation.y=H.f.ry;G.userData.reflHull=true;const src={};gltf.scene.traverse(o=>{if(o.isMesh)src[o.name]=o;});
  const tW={value:tex(w)},tF={value:tex(f)},tR={value:r?tex(r):null},tS={value:H.tSign};H.L=[];
  for(const [i,n] of ['near','mid','far'].entries()){if(Q.low&&!i){H.L.push(null);continue;}const far=n==='far',uFade={value:0},U={tWall:far?tF:tW,tSign:tS,tRoom:tR,uFade},L={uFade,k:i===0?1:0,parts:[]};
    const add=(o,make,tw)=>{if(!o)return;const a=make(false),b=make(true);if(tw){twin(a,{rough:0.85,metal:0,env:0.55});twin(b,{rough:0.85,metal:0,env:0.55});}const me=new THREE.Mesh(geo(o),a);me.name='pjb_'+n;me.matrixAutoUpdate=false;me.visible=false;G.add(me);L.parts.push({me,a,b,tw});};
    add(src[n],d=>bodyMat(H,U,far,d),!far&&!Q.low);if(!far)add(src[n+'_glass'],d=>glassMat(H,U,i===1,d),false);if(L.parts[1])L.parts[1].me.renderOrder=2;H.L.push(L);}
  scene.add(G);G.updateMatrixWorld(true);H.lod=-1;H.ready=true;PJB.houses.push(H);
  /* every shader made before it is needed: the first walk up to a house is not the moment to wait for one */
  try{const hold=new THREE.Scene();for(const L of H.L)if(L)for(const p of L.parts)for(const m of [p.a,p.b]){const q=new THREE.Mesh(p.me.geometry,m);q.frustumCulled=false;hold.add(q);}renderer.compileAsync&&renderer.compileAsync(hold,camera,scene).then(()=>hold.clear(),()=>hold.clear());}catch(e){}}
function standIn(H){const [x0,x1]=[0,H.len||23.77],hh=H.row?H.hi-H.lo:19,m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,hh,H.row?10.5:16.8),new THREE.MeshLambertMaterial({color:0x8f8b84}));m.position.set((x0+x1)/2,H.row?(H.hi+H.lo)/2:2,H.row?-5.5:-8.45);const G=new THREE.Group();G.position.set(H.o[0],H.y,H.o[1]);G.rotation.y=H.f.ry;G.add(m);scene.add(G);}

// ---------------------------------------------------------------- once a frame: the hour, the distance, the wet
const D1=25,D2=80,TF=0.35;let lastT=-1,damp=0,dryT=1e9,lastBark=0;
function wear(p,fade){const m=fade?p.b:p.a;if(p.cur===m)return;p.cur=m;p.me.material=m;if(p.tw)pbrMesh(p.me);}
function lodTick(H,dt){const [x,z]=H.f.L(camera.position.x,camera.position.z),y=camera.position.y-H.y,B=H.box,d=Math.hypot(Math.max(B[0]-x,0,x-B[1]),Math.max(B[2]-y,0,y-B[3]),Math.max(B[4]-z,0,z-B[5]));H.d=d;
  const e=H.lod<0?0:1.5;let k=d<(H.row?18:D1)+(H.lod===0?e:0)?0:d<(H.row?55:D2)+(H.lod===1?e:H.lod===0?-e:0)?1:2;if(Q.low)k=d<45?1:2;const jump=H.lod<0||dt>0.09||Math.abs(d-(H.dl??d))>12;H.dl=d;
  if(k!==H.lod){H.from=jump?-1:H.lod;H.lod=k;H.ft=jump?1:0;}
  if(H.ft<1)H.ft=Math.min(1,H.ft+dt/TF);const mix=H.ft<1&&H.from>=0;
  for(let i=0;i<3;i++){const L=H.L[i];if(!L)continue;const on=i===H.lod||(mix&&i===H.from);for(const p of L.parts){p.me.visible=on;if(on)wear(p,mix);}if(on&&mix)L.uFade.value=i===H.lod?Math.max(1e-4,H.ft):-Math.max(1e-4,H.ft);}}/* (the new one shows the dots below the line, the old one those above it) */
function tick(cam){const t=uTime.value,dt=lastT<0||t<lastT?0:clamp(t-lastT,0,0.1),fresh=t!==lastT;const t0=performance.now();
  if(cam&&cam!==camera)return;
  if(fresh){lastT=t;const dk=S.dayK??TOD.dayK??1,al=S.noAlive?0:1;NIGHT.value.set(TOD.winK??(1-dk),TOD.lampK??(1-dk),al,dk);
    const wet=clamp((WET_U.value||0)*1.3,0,1),rain=S.weather==='rain'||S.weather==='storm';if(rain){dryT=0;damp=Math.min(1,damp+dt/9);}else{dryT+=dt;damp=Math.max(0,damp-dt/75,Math.min(damp,wet*0.6));}
    const fr=rain?damp:dryT<60?1:clamp(1-(dryT-60)/12,0,1);DAMP.value.set(damp*al,(dryT<1e8?fr:0)*al,GROUND_SNOW.value||0,0);
    if(PJB.bark)bark(dt);}
  for(const H of PJB.houses){if(H.al)for(const q of H.al)q[0].i=S.noAlive?0:q[1];if(H.signFor!==!!S.publicNames)signPic(H,H.X.signs);lodTick(H,fresh?dt:0);if(fresh)people(H,dt);}
  PJB.ms=performance.now()-t0;}

// ---------------------------------------------------------------- [New, Alive] the carriage arch answers: half a second after Miko's bark, and once more than she barked
let DOG=null,audioQ=null;const echo=[];
function bark(dt){for(let i=echo.length-1;i>=0;i--)if((echo[i][0]-=dt)<=0){audioQ.push(['bark',echo[i][1],echo[i][2]]);PJB.echoed=(PJB.echoed||0)+1;echo.splice(i,1);}
  if(!DOG)return;const b=DOG.barkT;if(b>lastBark+0.05&&!S.noAlive){const H=HOUSES[0];if(H.ready){const [u,v]=H.f.L(DOG.pos.x,DOG.pos.z);if(v>-0.5&&Math.hypot(u-1.5,v)<9&&Math.abs(DOG.pos.y-(H.y-5.1))<4&&echo.length<4){const [X,Z]=H.f.W(1.5,-2.4);echo.push([0.5,X,Z],[0.92,X,Z]);}}}lastBark=b;}

// ---------------------------------------------------------------- the people behind the glass (Alive, near version only): the town's own flat figures
/* k who, y the floor they walk on, r the round they make: [x, z, seconds there, facing (0 out to the square, PI in, PI/2 along the front), what they do].
   No two alike: the scooper goes between the counter and the griddle and leans out to look for the cone they dropped; the gift shop's keeper straightens the shelf and always
   ends at the white dog; the waiter lays the table for two again and stops at the letter; the cook only comes to the door for air */
const CREW={arcade:[
  {k:'woman',seed:9101,y:-4.14,apron:0xd98f8c,r:[[5.0,-3.65,7,0,'idle'],[4.6,-3.65,5,0,'wipeT'],[6.3,-3.65,4,PI/2,'idle2'],[5.5,-3.65,3,0,'look']]},
  {k:'man',seed:9137,y:-4.40,apron:0x5a7a72,r:[[7.9,-3.55,6,PI,'browse'],[8.6,-3.55,5,PI,'idle'],[9.4,-2.5,0,0,'idle'],[9.6,-1.65,8,0,'look'],[9.4,-2.5,0,0,'idle'],[8.6,-3.55,0,PI,'idle']]},
  {k:'man',seed:9173,y:-5.30,apron:0x26262a,waiter:true,r:[[15.2,-5.38,9,0,'wipeT'],[17.2,-5.38,6,0,'idle'],[20.15,-5.38,0,0,'idle'],[20.15,-2.9,0,0,'idle'],[16.0,-2.6,7,0,'wipeT'],[16.5,-2.6,5,0,'look'],[20.15,-2.9,0,0,'idle'],[20.15,-5.38,0,0,'idle']]},
  {k:'woman',seed:9209,y:-6.12,apron:0xe8e6df,r:[[22.35,-3.4,14,PI,'idle'],[22.35,-1.6,10,0,'idle2']]}]};
let PP=null,CL=null;
function people(H,dt){const on=!S.noAlive&&H.lod===0&&H.people;if(!on){if(H.crew)for(const f of H.crew)if(f.b&&f.b.slot>=0)f.b.hide();return;}
  if(!PP){PP='loading';import('./people.js').then(m=>{PP=m;}).catch(()=>{PP='fail';});import('./chars2d.js').then(m=>{CL=m;}).catch(()=>{});return;}if(typeof PP!=='object'||!PP.PEOPLE)return;
  if(!H.crew)H.crew=CREW[H.people].map(q=>({q,i:0,t:q.r[0][2],x:q.r[0][0],z:q.r[0][1],a:q.r[0][3]}));
  for(const f of H.crew){const q=f.q;if(!f.b){if(!PP.PEOPLE.kits[q.k])continue;f.b=new PP.Body(PP.seeded(q.seed),{kit:q.k,ult:0,scarf:false,prop:null,glove:false,s:0.97});}
    const b=f.b;if(!b.ready)continue;if(!f.dressed&&CL&&CL.flatLook){f.dressed=true;b.hatK='n';b.cap=0;b.fl=null;const fl=CL.flatLook(b,{waiter:!!q.waiter,noB:true,clips:['walk','idle','look','wipeT','idle2','browse']});if(fl&&!q.waiter&&fl.pal){fl.pal[1]=fl.pal[2]=q.apron;fl.pat=0;b._pd=0;}}
    const n=q.r[f.i];let clip=n[4],a=n[3],rate=1;if(f.t>0)f.t-=dt;else{const m=q.r[(f.i+1)%q.r.length],dx=m[0]-f.x,dz=m[1]-f.z,l=Math.hypot(dx,dz),s=0.75*dt;clip='walk';rate=0.85;a=Math.atan2(dx,dz);if(l<=s+1e-3){f.x=m[0];f.z=m[1];f.i=(f.i+1)%q.r.length;f.t=q.r[f.i][2];}else{f.x+=dx/l*s;f.z+=dz/l*s;}}
    b.play(clip,dt,rate);const [X,Z]=H.f.W(f.x,f.z);b.show(X,H.y+q.y,Z,a+H.f.ry,Math.hypot(X-camera.position.x,Z-camera.position.z));}}

if(ON){const prev=scene.onBeforeRender;scene.onBeforeRender=function(...a){if(prev)prev.apply(this,a);try{tick(a[2]);}catch(e){if(!PJB.err)console.warn('[pjcbuild] tick',e);PJB.err=String(e&&e.stack||e);}};
  import('./actors.js').then(m=>{DOG=m.dog;audioQ=m.audioQ;PJB.bark=true;}).catch(()=>{});}
