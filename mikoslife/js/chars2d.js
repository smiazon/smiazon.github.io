// ============================================================================
//  MIKO — chars2d: every living thing but Miko drawn flat, the BoJack way: clean dark outlines, flat colour, one soft shade.
//  At load a parts kit draws every figure, view and frame into one atlas by ROLE (skin, top, hips, legs, shoes, layer, plus ink
//  and shade), so each one wears its own palette. Bodies are posed in 3D (a stick skeleton, the clips' own gaits, hands and
//  instruments) and drawn from five sides (the other three mirrored); heads are their own quads, ray-cast from a few ellipsoids
//  (hair, hats, noses, ears), riding the neck, so any head goes on any body. One instanced draw for the town: cylindrical
//  billboards, feet on the ground, lit by the scene (lamps, the light map, fog). Glasses restyle them by uniforms (FLATU).
// ============================================================================
//  CLIP NAMES for other modules (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations"):
//    shop work: sweep (broom), wipe (a window), wipeT (a table), tray, walkTray, barista (tamp, pour, hand over), setBoard (a sandwich
//      board set out on the street), walkBoard (carried under the arm), callOut, vendor, idleBox, walkBox, cartPush, cartIdle
//    street beats: watch, yawn, scratch, lookUp, browse (a shop window), greet (a hand held out), eat, lick (an ice cream), feedBirds,
//      bop (a little dance to a busker), skip (a child), walkEat, walkCone, walkBags, idleBags, walkPizza, idlePizza, walkHandR,
//      walkHandL (hand in hand: the partner on the right, on the left), walkWave
//    already here: talk, talk2, nod, laugh, shrug, point, wave, clap, call, walkCall, idlePhone, walkPhone, sip, walkCup, stretch,
//      tieShoe, photo, leanW, curb (a step), jog, run, dance2, carryKid, walkKid
//  FACES AND MOODS (2026-12-24, the owner: "overhaul ... the characters"): faces.js. mood(body, name, strength, seconds) and talk(body, on, seconds),
//    exported from here too. ?oldpeople=1 in the address brings back the people as they were until that day (until 2026-12-27 S.oldPeople did it while
//    playing; the new bodies have other bones, so it is only at load now).
//  THE CUTE ONES (2026-12-27, the owner: "make the characters more cute ... cute small cartoonish simple looking characters ... clothes fitted with in the body"): a small soft body under a big round
//    head (joints, drawBody2, headPrimsN), faces.js for the faces; the light turns round them (FS_LIT) and each has a soft shadow of its own shape lying behind it (FlatSet, SHD).
// ============================================================================
import {THREE,scene,camera,FLATU,renderer,S,VIBE,SUNM,world} from './core.js';
import {FS_GREY,RM_GREY} from './whiteshade.js';
import {Q} from './quality.js';
import {FAIRLIT,FAIRGL} from './carnlights.js';
import {RMU,RMGL} from './roomclip.js';
import {FACE_GL,packId,express,mood,talk,MOODS,TEMPW} from './faces.js';
import {registerPrimates} from './primates.js';
import {pen,beast} from './beasts2d.js';
export {mood,talk,MOODS};

const PI=Math.PI,TAU=PI*2,sn=Math.sin,cs=Math.cos,cl=(v,a,b)=>v<a?a:v>b?b:v;
export const F2={ready:false,ms:0,cells:0,fit:1,err:null,full:0};
/* (2026-12-24, the owner: "overhaul ... the characters") the switch: true, everything here draws and dresses them the old way */
/* (2026-12-28, the owner: "can we have two versions? one with the current character npc, another one with more 16-32 and 64 bit looking bit character style ... and we can switch between it") PXI: this very file loaded a second time,
   as chars2d.js?pix, by pixel2d.js: the same clips, clothes and animals on longer, realistic bones, for the pixel sheet. Only its tables are used in the game (its pictures are baked: data/pixel). PXP: the pixel pen,
   given by the baking page only. In the first copy, the current characters, both are off and nothing here is different */
const PXI=/[?&]pix\b/.test(import.meta.url);let PXP=null;
const OLDQ_=PXI||/[?&]oldpeople=1/.test(location.search),OLD=OLDQ_,OLDA=OLD&&!PXI;/* (OLDA: the animals and the list of heads: the pixel ones are the new ones) */
const AW=Q.lowDev?2304:Q.low?3072:4096,AH=Math.min(Math.round(AW*2.3/8)*8,renderer.getContext().getParameter(3379)||4096)/* (3379: the device's own largest texture; three's figure is capped at 2048 on a phone, for the photos: core.js) */,BASE=AW/4096,INKK=Q.low?0.78:1/* (2026-12-27: the ink line on the smaller sheets, about as wide on the figure as on the full one: it was twice as wide and more, and ate the arms; a phone's sheet was mostly the margins round its 9,400 drawings, so half the margin and a little more sheet) */,PAD=Q.lowDev?2:4,SH=512;/* (2026-12-01: two pages tall, 4096 × 8192: the town's small acts, npclife.js, without shrinking everyone; 2026-12-27: 2.3 pages, the monkeys and the apes of primates.js) */
/* the roles (the atlas's six colour channels): 0 skin, 1 top, 2 hips (skirt, coat tails, the top of the trousers), 3 legs, 4 shoes,
   5 layer (the collar, what's in the hand, the instrument). A head reads 1 as hair, 2 hat, 3 hat band, 4 the whites of the eyes;
   an animal its own (coat, belly, patches, beak and feet, eyes) */
const SKN=0,TOP=1,HIP=2,LEG=3,SHO=4,LAY=5,HAIR=1,HAT=2,HAT2=3,WHT=4;

// ---------------------------------------------------------------- the atlas: cells, packed in rows, drawn strip by strip
const CELLS=[],JOBS=[];
/* a cell: its box [x0,y0,w,h] in metres round the origin (the feet; a head's is its neck), so many pixels a metre, drawn by fn */
function cell(box,ppm,fn,meta){const i=CELLS.length;CELLS.push({x0:box[0],y0:box[1],w:box[2],h:box[3],...(meta||{})});JOBS.push({i,ppm,fn});return i;}
let G=null,D=null;
const RC=['#f00','#0f0','#00f'];
/* the jobs packed in rows from y0 (2026-12-01: in two passes, the second, every garment but the plain tee and slim trousers, after the
   town is up: F2.pass2 says when it's in) */
const FIT=list=>{let area=0;for(const j of list){const c=CELLS[j.i];area+=(c.w*j.ppm*BASE+2*PAD+1)*(c.h*j.ppm*BASE+2*PAD+1);}let f=Math.min(1,Math.sqrt(AW*AH*0.915/area));
  /* (2026-12-22: the margin round a cell keeps its size however small the drawing, so on a phone's small atlas hundreds of cells, heads and coats, had no room left and were never drawn: a little smaller until all are in) */
  const at=f=>{let a=0;for(const j of list){const c=CELLS[j.i],p=j.ppm*BASE*f;a+=(Math.ceil(c.w*p)+2*PAD)*(Math.ceil(c.h*p)+2*PAD);}return a;};for(let k=0;k<40&&at(f)>AW*AH*0.95;k++)f*=0.98;return f;};
async function drawAll(list,T0,T1,y0,fit){
  for(const j of list){const c=CELLS[j.i];j.p=j.ppm*BASE*fit;j.W=Math.ceil(c.w*j.p)+2*PAD;j.H=Math.ceil(c.h*j.p)+2*PAD;}
  list.sort((a,b)=>b.H-a.H||b.W-a.W);
  G=[0,1,2,3].map(()=>{const c=document.createElement('canvas');c.width=AW;c.height=SH;return c.getContext('2d',{willReadFrequently:true});});
  let x=0,y=y0,rowH=0,sy=y0,last=performance.now();
  const flush=y1=>{pack(sy,y1,T0,T1);for(const g of G){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,AW,SH);}sy=y1;};
  for(const j of list){if(x+j.W>AW){x=0;y+=rowH;rowH=0;}if(y+j.H>AH){F2.full++;continue;}
    if(x===0&&y+j.H>sy+SH)flush(y);
    rowH=Math.max(rowH,j.H);const c=CELLS[j.i];c.u0=(x+PAD)/AW;c.v0=(y+PAD)/AH;c.du=c.w*j.p/AW;c.dv=c.h*j.p/AH;
    drawCell(j,x,y-sy);x+=j.W;if(performance.now()-last>10){await new Promise(r=>setTimeout(r,0));last=performance.now();}}
  flush(y+rowH);G=null;
  if(F2.full)console.warn('[chars2d] atlas full:',F2.full,'cells left out');
  return y+rowH;}
function drawCell(j,x,y){const c=CELLS[j.i],p=j.p,ox=x+PAD-c.x0*p,oy=y+PAD+(c.y0+c.h)*p;
  for(const g of G){g.save();g.setTransform(p,0,0,-p,ox,oy);g.beginPath();g.rect(c.x0,c.y0,c.w,c.h);g.clip();g.lineJoin=g.lineCap='round';}
  D={p,ink:(OLD?1.55:1.14)*INKK/p,sh:2.1*INKK/p,x:x+PAD,y:y+PAD,c};c.eyes=null;c.eg=c.em=0;try{j.fn(D);}catch(e){console.warn('[chars2d] cell failed',e);}
  for(const g of G)g.restore();}
/* the canvases into two RGBA4444 textures: each channel premultiplied by its canvas's coverage, so the GPU's own filtering and
   mipmaps blend the roles as they should (a far figure's colours average, its edges stay soft). The last channel holds the shade and,
   over it, the top picture's flag (0.6 flag + 0.35 shade: the shader reads the flag above the middle) */
function pack(y0,y1,T0,T1){const h=y1-y0;if(h<=0)return;const A=G[0].getImageData(0,0,AW,h).data,B=G[1].getImageData(0,0,AW,h).data,C=G[2].getImageData(0,0,AW,h).data,F=G[3].getImageData(0,0,AW,h).data;
  for(let yy=0;yy<h;yy++){let i=yy*AW*4,o=(y0+yy)*AW;for(let xx=0;xx<AW;xx++,i+=4,o++){const a=A[i+3];if(!a)continue;const ma=a/4335,mb=B[i+3]/4335,mc=C[i+3]/4335;
    T0[o]=(Math.round(A[i]*ma)<<12)|(Math.round(A[i+1]*ma)<<8)|(Math.round(A[i+2]*ma)<<4)|Math.round(B[i]*mb);
    T1[o]=(Math.round(B[i+1]*mb)<<12)|(Math.round(B[i+2]*mb)<<8)|(Math.round(C[i]*mc)<<4)|Math.round((0.35*C[i+1]+(F[i+3]?0.6*F[i]:0))*mc);}}}

// ---------------------------------------------------------------- the pen (metres; every path drawn on all three canvases)
function cap(q,a,ra,b,rb){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
  if(d<=Math.abs(ra-rb)+1e-6){const r=Math.max(ra,rb),p=ra>=rb?a:b;q.moveTo(p[0]+r,p[1]);q.arc(p[0],p[1],r,0,TAU);return q;}
  const t=Math.atan2(dy,dx),f=Math.acos(cl((ra-rb)/d,-1,1));q.moveTo(a[0]+ra*cs(t+f),a[1]+ra*sn(t+f));q.arc(a[0],a[1],ra,t+f,t+TAU-f);q.arc(b[0],b[1],rb,t-f,t+f);q.closePath();return q;}
const circ=(q,a,r)=>{q.moveTo(a[0]+r,a[1]);q.arc(a[0],a[1],r,0,TAU);return q;};
const ell=(q,a,rx,ry,rot=0)=>{q.moveTo(a[0]+rx*cs(rot),a[1]+rx*sn(rot));q.ellipse(a[0],a[1],Math.max(1e-5,rx),Math.max(1e-5,ry),rot,0,TAU);return q;};
const area2=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1];}return s;};
function poly(q,P){if(area2(P)<0)P=P.slice().reverse();q.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)q.lineTo(P[i][0],P[i][1]);q.closePath();return q;}
/* a smooth closed shape through the points (Catmull-Rom as Béziers) */
function blob(q,P,k=1){if(area2(P)<0)P=P.slice().reverse();const n=P.length;q.moveTo(P[0][0],P[0][1]);
  for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];q.bezierCurveTo(p1[0]+(p2[0]-p0[0])/6*k,p1[1]+(p2[1]-p0[1])/6*k,p2[0]-(p3[0]-p1[0])/6*k,p2[1]-(p3[1]-p1[1])/6*k,p2[0],p2[1]);}q.closePath();return q;}
const NP=()=>new Path2D();
function fillR(q,r){if(PXP)return PXP.fillR(q,r);for(let k=0;k<3;k++){const g=G[k];g.fillStyle=k===2?'#000':(r>=0&&((r/3)|0)===k?RC[r%3]:'#000');g.fill(q);}}
/* a part: an ink ring round it (over whatever is behind), its flat colour, the soft shade on the side away from the light */
function part(q,r,o){if(PXP)return PXP.part(q,r,o);const t=o&&o.ink!==undefined?o.ink:D.ink;if(t>0)for(let k=0;k<3;k++){const g=G[k];g.fillStyle=g.strokeStyle=k===2?'#f00':'#000';g.lineWidth=2*t;g.fill(q);g.stroke(q);}
  fillR(q,r);const s=o&&o.sh!==undefined?o.sh:1;if(s>0){const g=G[2];g.save();g.clip(q);g.fillStyle='#0f0';g.fill(q);g.translate(-D.sh*s,D.sh*s*0.8);g.fillStyle='#000';g.fill(q);g.restore();}}
/* a region of another colour inside a part (no ring of its own) */
function sub(q,r,clip){if(PXP)return PXP.sub(q,r,clip);for(let k=0;k<2;k++){const g=G[k];if(clip){g.save();g.clip(clip);}g.fillStyle=((r/3)|0)===k?RC[r%3]:'#000';g.fill(q);if(clip)g.restore();}}
function inkL(q,w){if(PXP)return PXP.inkL(q,w);for(let k=0;k<3;k++){const g=G[k];g.strokeStyle=k===2?'#f00':'#000';g.lineWidth=w||D.ink;g.stroke(q);}}
function inkF(q){if(PXP)return PXP.inkF(q);for(let k=0;k<3;k++){const g=G[k];g.fillStyle=k===2?'#f00':'#000';g.fill(q);}}

// ---------------------------------------------------------------- vectors (arrays)
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* pitch (about x: +y leans to +z), yaw (about y: +z turns to +x), roll (about z), applied roll, pitch, yaw */
function R3(v,p,y,r){let [x,Y,z]=v,t;if(r){t=x*cs(r)-Y*sn(r);Y=x*sn(r)+Y*cs(r);x=t;}if(p){t=Y*cs(p)-z*sn(p);z=Y*sn(p)+z*cs(p);Y=t;}if(y){t=x*cs(y)+z*sn(y);z=-x*sn(y)+z*cs(y);x=t;}return [x,Y,z];}

// ================================================================ PEOPLE
/* the figure (metres, facing +z, its left +x): legs, arms, a spine; the head rides the neck base (nb) */
/* (2026-11-30, cuter: shorter legs, narrower soft shoulders, a short neck; the big round head makes up the height) */
/* (2026-12-27, the owner: "i perfer more sorta cute small cartoonish simple looking characters") the hips stay where the seats and the strides need them; over them a short soft trunk, narrow shoulders, short
   arms whose hands hang at the hem, and a head a third of the height: as tall as before to the crown */
const LN=PXI?{th:0.365,sn:0.355,up:0.245,fo:0.215,hipW:0.072,shW:0.108,shY:0.42,nbY:0.475,ft:0.095,py:0.79}:OLDQ_?{th:0.365,sn:0.355,up:0.255,fo:0.225,hipW:0.085,shW:0.115,shY:0.43,nbY:0.49,ft:0.1,py:0.79}:{th:0.365,sn:0.355,up:0.21,fo:0.185,hipW:0.07,shW:0.098,shY:0.275,nbY:0.325,ft:0.085,py:0.79};
const HS=PXI?1.45:OLDQ_?1.62:2.25,HK_=HS*(OLDQ_?1:0.94),HPPM=OLDQ_?190:260;/* (HK_: most people's own; HPPM: a head's pixels a metre of its own size) */
/* the hands' places were set on the longer trunk: the same gesture on this one (the shoulder, the chin, over the head stay what they were). A fourth number: the place itself, as it is */
const IKY=[[-9,-9],[0,0],[0.2,0.18],[0.43,0.31],[0.66,0.47],[0.95,0.88],[9,8.93]],ikT=t=>{if(OLDQ_||t[3])return t;let y=t[1];for(let i=1;i<IKY.length;i++)if(y<=IKY[i][0]){const a=IKY[i-1],b=IKY[i];y=b[1]+(a[1]-b[1])*(b[0]-y)/(b[0]-a[0]);break;}
  return [t[0]*(t[1]>0.45&&t[1]<0.95&&Math.abs(t[0])<0.2?1.25:0.95),y,t[1]>0.45&&t[2]>0.1?t[2]*1.2+0.02:t[2]];};/* (the heads drawn this much up on the bodies: round, about a fifth of the height; 1.18 before) */
function ik2(S,T,a,b,pole){const D0=sub3(T,S),dl=cl(len(D0),0.25*(a+b),0.995*(a+b)),d=nrm(D0),ca=cl((a*a+dl*dl-b*b)/(2*a*dl),-1,1),sa=Math.sqrt(1-ca*ca);
  let P=sub3(pole,mul(d,dot(pole,d)));P=nrm(P);const E=add(add(S,mul(d,a*ca)),mul(P,a*sa));return [E,add(S,mul(d,dl))];}
/* a pose: pelvis (y, x, z), lean (pitch), side (roll), tw (twist); legs L/R [swing, knee bend, splay, toe] or {ik:[x,y,z]};
   arms aL/aR [swing, out, elbow] or {d:[upper dir, fore dir]} or {ik: hand target from the pelvis}; head [pitch, yaw, roll];
   plant: feet put down on the ground (y = 0) */
function joints(P){const pel=[P.x||0,P.y??LN.py,P.z||0],lean=P.lean||0,side=P.side||0,tw=P.tw||0,T=v=>R3(v,lean,tw,side),J={pel,T};
  for(const sd of ['L','R']){const s=sd==='L'?1:-1,g=P[sd]||[0.02,0.06,0.05,0],hip=add(pel,R3([s*LN.hipW,-0.04,0],0,P.htw??tw*0.3,side*0.4));let kn,an;
    if(g.ik){[kn,an]=ik2(hip,add(pel,g.ik),LN.th,LN.sn,[s*0.1,0.1,1]);}
    else{const a=g[0],kb=g[1],ab=g[2]||0,td=[s*sn(ab),-cs(a)*cs(ab),sn(a)*cs(ab)];kn=add(hip,mul(td,LN.th));const a2=a-kb,v=nrm([s*sn(ab)*0.4,-cs(a2),sn(a2)]);an=add(kn,mul(v,LN.sn));if(PXI&&!P.plant&&pel[1]>0.4&&an[1]<0.085)[kn,an]=ik2(hip,[an[0],0.085,an[2]],LN.th,LN.sn,[s*0.1,0.4,1]);}
    const fp=g.ik?(g.fp||0):(g[3]||0),toe=add(an,[0,-0.05+0.11*sn(fp),LN.ft*cs(fp)]);J['hip'+sd]=hip;J['kn'+sd]=kn;J['an'+sd]=an;J['toe'+sd]=toe;}
  J.wa=add(pel,T([0,0.1,0]));J.ch=add(pel,T([0,0.32,0]));J.nb=add(pel,T([0,LN.nbY,0.01]));
  for(const sd of ['L','R']){const s=sd==='L'?1:-1,sh=add(pel,T([s*LN.shW,LN.shY,0])),a=P['a'+sd];let el,wr;
    if(a&&a.ik){[el,wr]=ik2(sh,add(pel,ikT(a.ik)),LN.up,LN.fo,[s*0.55,-1,-0.45]);}
    else if(a&&a.d){el=add(sh,mul(nrm(a.d[0]),LN.up));wr=add(el,mul(nrm(a.d[1]),LN.fo));}
    else{const [f,ab,eb]=a||[0.03,0.1,0.2],u=[s*sn(ab),-cs(ab)*cs(f),cs(ab)*sn(f)];el=add(sh,mul(u,LN.up));const f2=f+eb;wr=add(el,mul(nrm([s*sn(ab)*0.5,-cs(f2),sn(f2)]),LN.fo));}
    J['sh'+sd]=sh;J['el'+sd]=el;J['wr'+sd]=wr;J['ha'+sd]=add(wr,mul(nrm(sub3(wr,el)),0.045));}
  const h=P.head||[0,0,0];J.hy=h[1];J.hr=h[2]+side;J.hp=h[0]+lean;
  if(P.plant){const m=Math.min(J.anL[1],J.anR[1],J.toeL[1]+0.035,J.toeR[1]+0.035),dy=0.082-m+(P.lift||0);for(const k in J)if(Array.isArray(J[k]))J[k]=[J[k][0],J[k][1]+dy,J[k][2]];}
  const hd=v=>add(J.nb,R3(mul(v,HK_),J.hp*0.5,J.hy,J.hr));J.head=add(hd([0,OLDQ_?0.165:0.16,0]),[0,0,0.02]);J.top=hd([0,0.285,0]);J.mid=hd([0,OLDQ_?0.165:0.16,0]);J.mo=hd([0,0.066,0.112]);J.chn=hd([0.02,0.034,0.06]);/* (the mouth, for what is blown; the chin, for a fiddle) */
  return J;}
/* the tracked points, as people.js's: right hand, left hand, head, left foot, right foot, neck, hips, crown, mid-head */
const TRK_H=J=>[J.haR,J.haL,J.head,J.anL,J.anR,J.nb,J.pel,J.top,J.mid];

// ---- the clips
const AD=(A,u)=>{const o=A(u),r={};for(const k in o)r['a'+k]={d:o[k].map(v=>[v.x,v.y,v.z])};return r;};
const ST=u=>{const f=(u*2)%1;return f<0.35?1-2*Math.sin(f/0.35*PI/2):-1+2*Math.sin((f-0.35)/0.65*PI/2);};
const HANGL=[0.04,0.12,0.2],STAND={L:[0.03,0.06,0.06,0],R:[-0.04,0.07,0.07,0]},SEAT=OLDQ_?{y:0.56,z:-0.04,L:[1.3,1.38,0.07,0],R:[1.3,1.38,0.07,0]}:{y:0.56,z:-0.04,L:[1.38,1.42,0.05,0],R:[1.38,1.42,0.05,0]};
/* (2026-11-30) the walk: feet on paths of their own, solved to the hips. A foot on the ground slides back at one steady speed (the
   figure's own, so nothing skates: stride = S/d a cycle, the kit's stride), rolls heel to toe and lifts off the toe; in the air it
   swings through on an eased arc. The hips ride lowest at each contact and highest over the planted foot, shift over it, and turn
   with the legs while the shoulders turn against them; the arms swing opposite the legs, a beat behind, elbows easing as they come
   forward; the head stays level. Left foot down at u = 0, the right at 0.5. A run: shorter contact, a flight, lowest mid-stance */
/* (2026-11-30: scaled to the shorter legs, ×0.83: a shorter stride, so people.js plays it a little quicker, a cuter patter) */
const GAIT={walk:{S:0.565,d:0.6,lift:0.088,k:1,y0:0.79,yb:0.054,fx:0.068},run:{S:0.665,d:0.36,lift:0.22,k:0.6,y0:0.77,yb:0.042,fx:0.072,run:1}};
function footP(ph,G,s,px,py){ph=((ph%1)+1)%1;let z,y=0,fp;
  if(ph<G.d){const t=ph/G.d;z=G.S/2-G.S*t;fp=t<0.16?0.28*(1-t/0.16):t>0.66?-0.75*(t-0.66)/0.34:0;}
  else{const t=(ph-G.d)/(1-G.d);z=-G.S/2+G.S*(1-cs(PI*t))/2;y=G.lift*Math.pow(Math.max(0,sn(PI*Math.min(1,Math.pow(t,G.k)*1.1))),1.2);fp=t<0.35?-0.75*(1-t/0.35):t>0.6?0.28*(t-0.6)/0.4:0;}
  if(fp<0){y-=0.11*sn(fp);z+=LN.ft*(1-cs(fp));}/* (up on the toe: the ankle rises round it) */
  return {ik:[s*G.fx-px,0.097+y-py,z],fp};}
/* (2026-12-13, the owner: "more human animations") the walk with weight: the hips sink just after each heel lands (the knee takes it), sway a
   little further over the foot that holds them and drop on the free side; the head rides it level */
function gaitP(u,G,o){const p=u*TAU,py=G.run?G.y0+G.yb*(0.5-0.5*cs(2*p-TAU*G.d)):G.y0+G.yb*1.12*(0.5+0.5*cs(2*p-PI-0.55)),px=(G.run?0.018:0.026)*sn(p);
  return {y:py,x:px,lean:o.lean,side:(G.run?-0.012:-0.022)*sn(p),tw:o.tw*cs(p),htw:-o.tw*1.1*cs(p),L:footP(u,G,1,px,py),R:footP(u+0.5,G,-1,px,py),head:[o.hp||0,o.hy||0,0.012*sn(p)]};}
function walkP(u,o={}){const f=0.32*cs(TAU*(u-0.07)),g=0.06*cs(TAU*(u-0.16)),P=gaitP(u,GAIT.walk,{lean:0.05+0.012*cs(2*u*TAU-0.55),tw:0.1,hp:0.018*cs(2*u*TAU-0.55),hy:o.hy});/* (the arms a beat behind the legs, the forearms later still: they follow through; the right a touch fuller than the left) */
  P.aL=o.aL||[0.03-f*0.92,0.09,0.2+0.34*Math.max(0,-f)/0.32-g];P.aR=o.aR||[0.03+f,0.1,0.2+0.34*Math.max(0,f)/0.32+g];return P;}
function runP(u,o={}){const f=0.6*cs(TAU*(u-0.03)),P=gaitP(u,GAIT.run,{lean:0.18,tw:0.14,hp:-0.12});
  P.aL=o.aL||[-f+0.1,0.14,1.4+0.2*Math.max(0,-f)];P.aR=o.aR||[f+0.1,0.14,1.4+0.2*Math.max(0,f)];return P;}
const idleP=(o={})=>({plant:1,...STAND,side:0.015,aL:HANGL,aR:HANGL,...o});
/* standing at ease (2026-11-30): the weight goes over one leg and back, the other knee easing, the shoulders tilting against the hips,
   the arms hanging with it; held a moment at each side (few frames, long holds: the BoJack way) */
const idleW=(u,o={})=>{const w=sn(u*TAU),a=0.5+0.5*w;return {plant:1,x:0.024*w,side:-0.018*w,L:[0.03,0.04+0.13*(1-a),0.06+0.02*a,0],R:[-0.04,0.04+0.13*a,0.08-0.02*a,0],
  aL:[0.04,0.11+0.025*w,0.2],aR:[0.04,0.11-0.025*w,0.2],head:[0,0,0.02*w],...o};};
/* (2026-12-13, the owner: "more human animations") talking hands: four beats a phrase, each its own (an open hand at the chest, both palms out,
   a point made higher up, the hands settling), the head tipping with them and the weight moving; seated, the same from the lap (lo) */
const TALKK=[{aR:[-0.19,0.3,0.27],aL:[0.17,0.02,0.1],hd:[0,0.06,0.05],x:0.012,ln:0.02},{aR:[-0.27,0.22,0.3],aL:[0.26,0.21,0.29],hd:[0,0,-0.04],x:0,ln:0.05},
  {aR:[-0.15,0.43,0.3],aL:[0.19,0.12,0.18],hd:[0,-0.08,0.08],x:-0.012,ln:0.03},{aR:[-0.2,0.16,0.2],aL:[0.15,0.07,0.14],hd:[0,0.03,-0.02],x:0.006,ln:0.01}];
const talkK=(u,lo=0)=>{const K=TALKK[Math.floor(u*4+1e-6)%4],d=lo?[0,0.05,0.06]:[0,0,0];return {aR:{ik:add(K.aR,d)},aL:{ik:add(K.aL,lo?[0,0.1,0.18]:[0,0,0])},head:K.hd,x:lo?0:K.x,lean:K.ln,side:lo?0:-K.x*0.8};};
const seatP=(o={})=>({...SEAT,aL:{ik:[0.13,0.03,0.3]},aR:{ik:[-0.13,0.03,0.3]},...o});
/* (2026-12-01) the town's small acts (npclife.js): sitting on a kerb or a step, on the grass, kneeling; every pose on the same skeleton, so a new
   look for the bodies carries them. Hand targets from the pelvis (x its left, y up, z ahead) */
const CURB={y:0.24,z:0,L:{ik:[0.1,-0.15,0.42]},R:{ik:[-0.1,-0.15,0.4]}},GRASS={y:0.13,lean:-0.28,L:[1.32,0.45,0.1,0.2],R:[1.28,0.38,0.12,0.2]},KNEEL={y:0.46,lean:0.18,L:{ik:[0.1,-0.37,0.3]},R:{ik:[-0.1,-0.37,-0.32]}};
const curbP=(o={})=>({...CURB,lean:0.2,aL:{ik:[0.14,0.2,0.32]},aR:{ik:[-0.14,0.2,0.32]},...o});
const grassP=(o={})=>({...GRASS,aL:{ik:[0.22,-0.07,-0.28]},aR:{ik:[-0.22,-0.07,-0.28]},...o});
const kneelP=(o={})=>({...KNEEL,aL:{ik:[0.14,-0.05,0.28]},aR:{ik:[-0.14,-0.05,0.28]},...o});
/* standing up from a seat (and, played backwards, sitting down): the hips rise and come forward over the feet, which stay put; the last frame stands */
/* (2026-12-13, the owner: sitting down and standing up that read) the chest leans out over the knees first, the hands go to the seat beside the
   hips and push, then the hips lift and come forward and the body straightens, the arms falling to the sides last. Played backwards: a look
   down, the hands reach back for the seat, the hips lower onto it */
const SM=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const RISE=(from,feet,lean0,n=4)=>u=>{const k=Math.min(1,u*n/(n-1)),e=SM(0,1,k),eh=SM(0.18,1,k),py=from.y+(0.79-from.y)*eh,pz=from.z+(feet[2]-0.01-from.z)*e,ln=lean0*(1-e)+0.52*sn(PI*Math.min(1,k*1.15));
  const lg=s=>({ik:[s*0.09-0,0.097-py,(s>0?feet[2]:feet[2]-0.02)-pz]}),ha=SM(0.45,0.95,k),hd=s=>({ik:[s*0.19*(1-ha)+s*0.16*ha,(from.y-py-0.02)*(1-ha)+(-0.3)*ha,(from.z-pz+0.07)*(1-ha)+0.03*ha]});
  return {y:py,z:pz,lean:ln,L:lg(1),R:lg(-1),aL:hd(1),aR:hd(-1),head:[0.12*sn(PI*k),0,0]};};
function lifeClips(A){const W=u=>sn(u*TAU),W2=u=>sn(u*TAU*2),B=u=>Math.abs(sn(u*TAU)),LK=u=>[0,0.55*sn(u*TAU)*Math.min(1,sn(u*PI)*3),0];
  const talkA=(u,k=1)=>({aR:{ik:[-0.2-0.06*W(u),0.27+0.09*W2(u)*k,0.3+0.04*W(u+0.3)]},aL:{ik:[0.16+0.05*W(u+0.4),0.16+0.06*W(u+0.2)*k,0.26]}});
  const N_=!OLDQ_,mouth=N_?[-0.05,0.395,0.27,1]:[-0.03,0.66,0.17],sipT=N_?[-0.035,0.335,0.28,1]:mouth,ear=N_?[-0.275,0.5,0.06,1]:[-0.12,0.72,0.04],hairT=u=>N_?[-0.27,0.62+0.02*u,0.09,1]:[-0.12,0.86+0.03*u,0.02],
    nape=e=>N_?[e*0.23,0.56,-0.13,1]:[e*0.13,0.74,-0.1],kidT=e=>N_?[e*0.25,0.58,0.12,1]:[e*0.14,0.82,0.03],raw=t=>N_?[...t,1]:t;/* (2026-12-27: exact places on the big head: the mouth, the ear, the side of the hair, behind the head, a child's ankles on the shoulders) */
  return {
  /* ---- the idle life: standing (talking, listening, laughing, a shrug, a sip, arms folded...) */
  talk2:{n:4,dur:1.8,tpl:'AB',f:u=>idleP({...talkA(u),head:[0,0.1*W(u),0.05*W(u+0.25)]})},
  nod:{n:2,dur:1.1,tpl:'AB',f:u=>idleP({lean:u<0.5?0.02:0.11,aL:HANGL,aR:HANGL,head:[0,0,0.04]})},
  laugh:{n:4,dur:0.5,tpl:'AB',f:u=>idleP({y:LN.py-0.012*B(u*2),lean:-0.1+0.07*B(u),side:0.035*W(u),aR:{ik:[-0.06,0.14+0.02*B(u*2),0.17]},aL:{ik:[0.2,0.24+0.06*B(u),0.2]},head:[0,0.04*W(u),0.1*W(u)+0.04]})},
  shrug:{n:2,dur:1.6,tpl:'AB',f:u=>u<0.5?idleP():idleP({aL:{ik:[0.26,0.2,0.2]},aR:{ik:[-0.26,0.2,0.2]},head:[0,0,0.18]})},
  point:{n:2,dur:2,tpl:'A',f:u=>idleP({aR:{ik:[-0.27,0.55+0.03*u,0.4]},head:[0,-0.25,0]})},
  thumb:{n:1,dur:1,tpl:'A',f:u=>idleP({aR:{ik:[-0.12,0.42,0.3]}})},
  sip:{n:3,dur:3.6,tpl:'AB',prop:'cup',f:u=>idleP(u<0.33?{aR:A(ARM.cup,u).aR}:u<0.66?{aR:{ik:sipT},lean:-0.04,head:[-0.12,0,0.05]}:{aR:{ik:[-0.12,0.32,0.22]},aL:{ik:[0.08,0.28,0.24]},head:[0,0.05,0.03]})},
  hair:{n:2,dur:2.2,tpl:'A',f:u=>idleP({aR:{ik:hairT(u)},head:[0,0,0.12]})},
  armsX:{n:1,dur:1,tpl:'AB',f:u=>idleP({aL:{ik:[-0.06,0.3,0.15]},aR:{ik:[0.06,0.28,0.17]}})},
  hips:{n:1,dur:1,tpl:'AB',f:u=>idleP({aL:{ik:[0.2,0.1,0.02]},aR:{ik:[-0.2,0.1,0.02]}})},
  stretch:{n:4,dur:4,tpl:'A',f:u=>idleP({side:0.16*W(u),aL:{ik:N_?[0.28,0.6,0.02,1]:[0.04,1.0,0.03]},aR:{ik:N_?[-0.28,0.6,0.02,1]:[-0.04,1.0,0.03]},head:[0,0,0.1*W(u)]})},
  bow:{n:2,dur:1.6,tpl:'A',f:u=>idleP({lean:u<0.5?0.12:0.42})},
  pat:{n:2,dur:1.5,tpl:'A',f:u=>idleP({y:0.66,lean:0.55,L:{ik:[0.1,-0.56,0.05]},R:{ik:[-0.1,-0.56,0.02]},aR:{ik:[-0.06,-0.12-0.04*u,0.48]},aL:{ik:[0.16,0.02,0.22]}})},
  call:{n:2,dur:2.4,tpl:'A',prop:'phone',f:u=>idleP({aR:{ik:ear},aL:u<0.5?HANGL:{ik:[0.2,0.25,0.25]},head:[0,0,0.12]})},
  /* ---- seated on a bench or a chair */
  sitTalk:{n:4,dur:1.8,tpl:'AB',f:u=>{const t=talkK(u,1);return seatP({...t,lean:0.04+t.lean})}},
  sitNod:{n:2,dur:1.2,tpl:'AB',f:u=>seatP({lean:u<0.5?0.0:0.1,head:[0,0,0.05]})},
  sitLaugh:{n:4,dur:0.5,tpl:'AB',f:u=>seatP({lean:-0.14+0.1*B(u),side:0.035*W(u),aR:{ik:[-0.05,0.3,0.14]},aL:{ik:[0.11,0.02+0.05*B(u),0.33]},head:[0,0.04*W(u),0.1*W(u)+0.04]})},
  sitShrug:{n:2,dur:1.6,tpl:'A',f:u=>u<0.5?seatP():seatP({aL:{ik:[0.25,0.2,0.24]},aR:{ik:[-0.25,0.2,0.24]},head:[0,0,0.18]})},
  sitPoint:{n:1,dur:1,tpl:'A',f:u=>seatP({aR:{ik:[-0.27,0.52,0.42]},head:[0,-0.25,0]})},
  sitWave:{n:4,dur:1.2,tpl:'A',f:u=>seatP({aR:A(ARM.wave,u).aR})},
  sitPhone:{n:1,dur:1,tpl:'AB',prop:'phone2',f:u=>seatP({lean:0.12,aL:{ik:[0.04,0.3,0.3]},aR:{ik:[-0.04,0.3,0.3]}})},
  sitSip:{n:3,dur:3.6,tpl:'AB',prop:'cup',f:u=>seatP(u<0.33?{aR:{ik:[-0.13,0.18,0.3]},aL:{ik:[0.08,0.16,0.31]}}:u<0.66?{aR:{ik:sipT},lean:-0.06,head:[-0.12,0,0.05]}:{aR:{ik:[-0.1,0.3,0.24]},aL:{ik:[0.07,0.27,0.26]},head:[0,0.05,0.03]})},
  sitLean:{n:1,dur:1,tpl:'AB',f:u=>seatP({lean:-0.2,aL:{ik:nape(1)},aR:{ik:nape(-1)},head:[0,0,0.06]})},
  sitCross:{n:1,dur:1,tpl:'A',f:u=>seatP({R:[1.52,1.25,-0.32,0.25],aL:{ik:[0.08,0.12,0.34]},aR:{ik:[-0.02,0.14,0.36]}})},
  sitStretch:{n:2,dur:3,tpl:'A',f:u=>seatP({lean:-0.08,aL:{ik:[0.05,0.98,0.02]},aR:{ik:[-0.05,0.98,0.02]},side:0.08*(u<0.5?1:-1)})},
  sitHair:{n:1,dur:1,tpl:'A',f:u=>seatP({aR:{ik:hairT(0)},head:[0,0,0.1]})},
  sitCall:{n:2,dur:2.4,tpl:'A',prop:'phone',f:u=>seatP({aR:{ik:ear},aL:u<0.5?{ik:[0.13,0.03,0.3]}:{ik:[0.2,0.22,0.3]}})},
  sitEat:{n:2,dur:2.6,tpl:'A',prop:'bite',f:u=>seatP(u<0.5?{aR:{ik:[-0.1,0.22,0.3]}}:{aR:{ik:mouth},lean:0.06})},
  sitFeed:{n:3,dur:1.8,tpl:'A',prop:'bite',f:u=>seatP({lean:0.15,aR:{ik:u<0.34?[-0.08,0.22,0.3]:u<0.67?[-0.2,0.18,0.45]:[-0.26,0.06,0.5]},head:[0,-0.15,0]})},
  sitKnit:{n:2,dur:0.8,tpl:'A',prop:'knit',f:u=>seatP({lean:0.1,aL:{ik:[0.06,0.22,0.3]},aR:{ik:[-0.06+0.02*W(u),0.23+0.02*W(u),0.31]}})},
  sitSketch:{n:2,dur:1.4,tpl:'A',prop:'pad',f:u=>seatP({lean:0.12,aL:{ik:[0.08,0.26,0.32]},aR:{ik:[-0.02+0.04*W(u),0.29,0.34]}})},
  doze:{n:1,dur:1,tpl:'A',f:u=>seatP({lean:0.2,aL:{ik:[-0.05,0.24,0.16]},aR:{ik:[0.05,0.22,0.18]},head:[0,0,0.32]})},
  chess:{n:2,dur:3,tpl:'A',under:'stool',f:u=>seatP({lean:0.18,aR:u<0.5?{ik:[-0.13,0.05,0.3]}:{ik:[-0.04,0.12,0.44]},aL:{ik:[0.13,0.05,0.3]}})},
  chessB:{n:2,dur:3,tpl:'A',prop:'chess',under:'stool',f:u=>seatP({lean:0.18,aR:u<0.5?{ik:[-0.13,0.05,0.3]}:{ik:[-0.04,0.12,0.44]},aL:{ik:[0.13,0.05,0.3]}})},
  cards:{n:2,dur:2.5,tpl:'A',prop:'cards',f:u=>seatP({lean:0.1,aL:{ik:[0.06,0.28,0.26]},aR:{ik:[-0.06,0.27+0.04*u,0.27+0.08*u]}})},
  rise:{n:6,dur:1.1,tpl:'AB',f:RISE(SEAT,[0,0.097,0.36],0,6)},
  /* ---- on a kerb or a step */
  curb:{n:1,dur:1,tpl:'A',f:u=>curbP()},
  curbTalk:{n:3,dur:1.6,tpl:'A',f:u=>curbP({...talkA(u,0.7),lean:0.12})},
  curbPhone:{n:1,dur:1,tpl:'A',prop:'phone2',f:u=>curbP({lean:0.3,aL:{ik:[0.04,0.26,0.3]},aR:{ik:[-0.04,0.26,0.3]}})},
  curbHug:{n:1,dur:1,tpl:'A',f:u=>curbP({L:{ik:[0.1,-0.15,0.27]},R:{ik:[-0.1,-0.15,0.26]},lean:0.28,aL:{ik:[0.05,0.22,0.3]},aR:{ik:[-0.05,0.21,0.31]},head:[0,0,0.12]})},
  curbSip:{n:2,dur:3,tpl:'A',prop:'cup',f:u=>curbP(u<0.5?{aR:{ik:[-0.12,0.22,0.32]}}:{aR:{ik:sipT},lean:0.1})},
  curbEat:{n:2,dur:2.6,tpl:'A',prop:'bite',f:u=>curbP(u<0.5?{aR:{ik:[-0.1,0.24,0.3]}}:{aR:{ik:mouth},lean:0.1})},
  curbWave:{n:4,dur:1.2,tpl:'A',f:u=>curbP({aR:A(ARM.wave,u).aR})},
  fishS:{n:2,dur:4,tpl:'A',prop:'rod',pts:J=>[add(J.pel,[0,1.5,1.9]),add(J.pel,[0,-0.3,2.1])],f:u=>curbP({lean:0.1,aL:{ik:[0.02,0.22,0.34]},aR:{ik:[-0.06,0.18+0.03*u,0.26]}})},
  riseC:{n:4,dur:1.2,tpl:'A',f:RISE({y:0.24,z:0},[0,0.097,0.4],0.2,4)},
  /* ---- on the grass */
  grassTalk:{n:3,dur:1.6,tpl:'A',f:u=>grassP({lean:-0.12,aR:{ik:[-0.2-0.05*W(u),0.22+0.08*W2(u),0.25]}})},
  grassLaugh:{n:4,dur:0.5,tpl:'A',f:u=>grassP({lean:-0.34+0.08*B(u),side:0.04*W(u),head:[0,0,0.12*W(u)]})},
  grassEat:{n:2,dur:2.6,tpl:'A',prop:'bite',f:u=>grassP({lean:-0.02,aR:{ik:u<0.5?[-0.12,0.2,0.3]:mouth},aL:{ik:[0.18,0.06,0.32]}})},
  grassHug:{n:1,dur:1,tpl:'A',f:u=>grassP({lean:0.05,L:{ik:[0.1,-0.04,0.36]},R:{ik:[-0.1,-0.04,0.35]},aL:{ik:[0.06,0.26,0.32]},aR:{ik:[-0.06,0.25,0.33]}})},
  grassLie:{n:1,dur:1,tpl:'A',f:u=>grassP({lean:-0.72,aL:{ik:[0.2,-0.03,-0.36]},aR:{ik:[-0.2,-0.03,-0.36]}})},
  grassPhone:{n:1,dur:1,tpl:'A',prop:'phone2',f:u=>grassP({lean:0.02,aL:{ik:[0.04,0.3,0.27]},aR:{ik:[-0.04,0.3,0.27]}})},
  grassRead:{n:1,dur:1,tpl:'A',prop:'pad',f:u=>grassP({lean:0.04,aL:{ik:[0.1,0.26,0.3]},aR:{ik:[-0.08,0.26,0.3]}})},
  grassWave:{n:4,dur:1.2,tpl:'A',f:u=>grassP({lean:-0.12,aR:A(ARM.wave,u).aR})},
  lotus:{n:1,dur:1,tpl:'A',f:u=>grassP({lean:0.04,L:{ik:[-0.12,-0.08,0.24]},R:{ik:[0.12,-0.06,0.26]},aL:{ik:[0.24,0.06,0.2]},aR:{ik:[-0.24,0.06,0.2]}})},
  riseG:{n:4,dur:1.4,tpl:'AB',f:u=>{const k=Math.min(1,u*4/3);if(k<0.01)return grassP();const e=k*k*(3-2*k),py=0.2+0.59*e,pz=0.1*e,lg=s=>({ik:[s*0.1,0.097-py,0.32-0.12*e-pz]});return {y:py,z:pz,lean:0.4*sn(PI*e),L:lg(1),R:lg(-1),aL:{ik:[0.2,0.05,0.25-0.25*e]},aR:{ik:[-0.2,0.05,0.25-0.25*e]}};}},
  /* ---- kneeling */
  tieShoe:{n:2,dur:1,tpl:'A',f:u=>kneelP({lean:0.5,aL:{ik:[0.12,-0.28+0.02*u,0.32]},aR:{ik:[0.04,-0.29,0.33-0.02*u]}})},
  chalk:{n:3,dur:1.5,tpl:'A',f:u=>kneelP({lean:0.55,aR:{ik:[-0.06+0.12*W(u),-0.4,0.5]},aL:{ik:[0.18,-0.32,0.3]}})},
  fixBike:{n:2,dur:1.4,tpl:'A',prop:'bike',pts:J=>[[-0.55,1.05,0.9],[-0.55,0,-0.9]],f:u=>kneelP({lean:0.3,aR:{ik:[-0.28,0.02+0.04*u,0.32]},aL:{ik:[-0.2,0.08,0.4]},head:[0,-0.4,0]})},
  scoop:{n:2,dur:1.2,tpl:'A',f:u=>idleP({y:0.6,lean:0.6,L:{ik:[0.12,-0.5,0.1]},R:{ik:[-0.12,-0.5,0]},aL:{ik:[0.08,-0.3+0.1*u,0.45]},aR:{ik:[-0.08,-0.3+0.1*u,0.45]}})},
  /* ---- exercise */
  jog:{n:6,dur:0.6,tpl:'A',f:u=>{const a=u*TAU,l=Math.max(0,sn(a)),r=Math.max(0,-sn(a));return {plant:1,lift:0.03*B(u*2),lean:0.08,L:{ik:[0.09,-0.66+0.24*l,0.12*l]},R:{ik:[-0.09,-0.66+0.24*r,0.12*r]},aL:[-0.6*sn(a)+0.1,0.12,1.4],aR:[0.6*sn(a)+0.1,0.12,1.4]};}},
  jacks:{n:4,dur:0.9,tpl:'A',f:u=>{const k=B(u);return {plant:1,lift:0.05*sn(u*TAU*2)**2,L:{ik:[0.09+0.18*k,-0.68,0]},R:{ik:[-0.09-0.18*k,-0.68,0]},aL:{ik:N_?[0.22+0.36*k*(1-k)+0.07*k,0.58*k,0.04,1]:[0.18+0.1*(1-k),0.0+0.95*k,0.04]},aR:{ik:N_?[-0.22-0.36*k*(1-k)-0.07*k,0.58*k,0.04,1]:[-0.18-0.1*(1-k),0.0+0.95*k,0.04]}};}},
  squat:{n:4,dur:1.8,tpl:'A',f:u=>{const k=B(u),py=0.79-0.3*k;return {plant:1,y:py,lean:0.45*k,L:{ik:[0.13,0.097-py,0.04+0.06*k]},R:{ik:[-0.13,0.097-py,0.04+0.06*k]},aL:{ik:[0.13,0.38-0.1*k,0.2+0.25*k]},aR:{ik:[-0.13,0.38-0.1*k,0.2+0.25*k]}};}},
  pushup:{n:4,dur:1.6,tpl:'A',f:u=>{const k=B(u);return {y:0.55-0.06*k,z:0.66,lean:0.95+0.12*k,L:{ik:[0.09,-0.45+0.06*k,-0.66]},R:{ik:[-0.09,-0.45+0.06*k,-0.66]},aL:{ik:[0.2,-0.1+0.06*k,0.46]},aR:{ik:[-0.2,-0.1+0.06*k,0.46]}};}},
  rope:{n:4,dur:0.55,tpl:'A',prop:'rope',pts:J=>[add(J.pel,[0,1.15,0.2]),add(J.pel,[0,-0.8,0.25])],f:u=>({plant:1,lift:0.07*Math.max(0,sn(u*TAU)),L:{ik:[0.08,-0.68,0.02]},R:{ik:[-0.08,-0.68,0.02]},aL:{ik:[0.27,0.1+0.05*cs(u*TAU),0.08+0.05*sn(u*TAU)]},aR:{ik:[-0.27,0.1+0.05*cs(u*TAU),0.08+0.05*sn(u*TAU)]}})},
  yogaT:{n:2,dur:3,tpl:'A',f:u=>idleP({side:0.02*(u<0.5?1:-1),L:STAND.L,R:{ik:[0.02,-0.42,0.06]},aL:{ik:N_?[0.28,0.6,0.04,1]:[0.02,1.0,0.04]},aR:{ik:N_?[-0.28,0.6,0.04,1]:[-0.02,1.0,0.04]}})},
  yogaW:{n:1,dur:1,tpl:'A',f:u=>idleP({y:0.66,L:{ik:[0.42,-0.56,0.12]},R:{ik:[-0.34,-0.6,-0.12]},aL:{d:[[1,0.02,0],[1,0.02,0]]},aR:{d:[[-1,0.02,0],[-1,0.02,0]]},head:[0,0.9,0]})},
  taichi:{n:6,dur:6,tpl:'A',f:u=>{const a=u*TAU;return idleP({y:0.74,side:0.03*sn(a),aL:{ik:[0.22+0.1*cs(a),0.3+0.16*sn(a),0.3]},aR:{ik:[-0.22+0.1*cs(a+PI*0.6),0.3+0.16*sn(a+PI*0.6),0.32]},head:[0,0.2*sn(a),0]});}},
  quad:{n:1,dur:1,tpl:'A',f:u=>idleP({L:{ik:[0.08,-0.42,-0.3],fp:0.6},R:STAND.R,aL:{ik:[0.12,-0.36,-0.24]},aR:[0.05,0.35,0.2]})},
  calf:{n:1,dur:1,tpl:'A',f:u=>idleP({lean:0.3,L:{ik:[0.1,-0.62,0.25]},R:{ik:[-0.1,-0.72,-0.42]},aL:{d:[[0.1,0.35,1],[0,0.3,1]]},aR:{d:[[-0.1,0.35,1],[0,0.3,1]]}})},
  /* (2026-12-06, the outdoor gym under the Bonaventure) on the bars: the hands stay put (a pull-up bar 1.72 up in the figure's frame, the
     dip bars 0.76), the body rises and sinks between them, knees bent; one rep a clip */
  pullup:{n:4,dur:2.4,tpl:'A',f:u=>{const k=0.5-0.5*cs(u*TAU),py=N_?1.055+0.31*k:LN.py+0.42*k;return {y:py,lean:-0.04,L:[0.14,0.55,0.04,-0.5],R:[-0.06,0.75,0.04,-0.5],aL:{ik:raw([0.23,1.72-py,0.03])},aR:{ik:raw([-0.23,1.72-py,0.03])},head:[-0.12*k,0,0]};}},
  dips:{n:4,dur:1.8,tpl:'A',f:u=>{const k=0.5-0.5*cs(u*TAU),py=LN.py-0.22*k;return {y:py,lean:0.06+0.24*k,L:[0.12,1.3,0.04,-0.6],R:[0.04,1.45,0.04,-0.6],aL:{ik:raw([0.28,0.76-py,0.02])},aR:{ik:raw([-0.28,0.76-py,0.02])},head:[0.05,0,0]};}},
  puff:{n:2,dur:1.4,tpl:'A',f:u=>idleP({y:0.72,lean:0.62+0.05*u,L:{ik:[0.12,-0.6,0.08]},R:{ik:[-0.12,-0.6,0.06]},aL:{ik:[0.13,-0.22,0.3]},aR:{ik:[-0.13,-0.22,0.3]}})},
  /* ---- dancing, music, shows */
  dance2:{n:4,dur:1,tpl:'AB',f:u=>{const w=W(u);return {plant:1,x:0.06*w,L:[0.05,0.2+0.2*Math.max(0,w),0.1,0],R:[-0.03,0.2+0.2*Math.max(0,-w),0.1,0],side:0.06*w,aL:{ik:N_?[0.33,0.5+0.1*w,0.12,1]:[0.3,0.75+0.12*w,0.1]},aR:{ik:N_?[-0.33,0.5-0.1*w,0.12,1]:[-0.3,0.75-0.12*w,0.1]},head:[0,0,0.08*w]};}},
  dance3:{n:4,dur:0.8,tpl:'A',f:u=>{const w=W(u);return {plant:1,tw:0.35*w,L:[0.05,0.28,0.12,0],R:[-0.05,0.28,0.12,0],aL:[0.4+0.3*w,0.3,1.4],aR:[0.4-0.3*w,0.3,1.4],head:[0,-0.2*w,0]};}},
  danceP:{n:4,dur:1.2,tpl:'AB',f:u=>{const w=W(u);return {plant:1,x:0.05*w,side:0.05*w,L:[0.05,0.18+0.15*Math.max(0,w),0.08,0],R:[-0.05,0.18+0.15*Math.max(0,-w),0.08,0],aL:{ik:[0.16,0.36,0.36]},aR:{ik:[-0.16,0.36+0.05*w,0.36]},head:[0,0,0.06*w]};}},
  throw:{n:4,dur:0.9,tpl:'A',prop:'ball',f:u=>{const k=u<0.5?u*2:1-(u-0.5)*2;return idleP({lean:-0.1+0.35*(1-k),tw:-0.3*k,aR:{ik:[-0.2,0.75*k+0.35*(1-k),-0.25*k+0.45*(1-k)]},aL:{ik:[0.22,0.35,0.3]}});}},
  photo:{n:2,dur:2,tpl:'A',prop:'cam',f:u=>idleP({aL:{ik:N_?[0.08,0.5,0.29,1]:[0.06,0.69,0.19]},aR:{ik:N_?[-0.08,0.5,0.29,1]:[-0.06,0.69,0.19]},head:[0,0,u<0.5?0:0.05]})},
  film:{n:2,dur:4,tpl:'A',prop:'phone2',f:u=>idleP({aL:{ik:[0.04,0.55,0.34]},aR:{ik:[-0.04,0.55,0.34]},tw:0.15*(u<0.5?1:-1)})},
  pose:{n:2,dur:2,tpl:'AB',f:u=>idleP({side:-0.05,aL:{ik:[0.2,0.1,0.02]},aR:{ik:N_?[-0.26,0.6,0.1,1]:[-0.15,0.78,0.12]},head:[0,0,u<0.5?0.1:0.16]})},
  mapH:{n:2,dur:3,tpl:'A',prop:'map',f:u=>idleP({lean:0.08,aL:{ik:[0.2,0.36,0.3]},aR:{ik:[-0.2,0.36,0.3]},head:[0,0.05*(u<0.5?1:-1),0]})},
  mapPt:{n:2,dur:2.4,tpl:'A',prop:'map1',f:u=>idleP({aL:{ik:[0.16,0.34,0.3]},aR:{ik:[-0.28,0.5+0.04*u,0.38]},head:[0,-0.3,0]})},
  binoc:{n:1,dur:1,tpl:'A',prop:'binoc',f:u=>idleP({aL:{ik:N_?[0.09,0.53,0.27,1]:[0.05,0.7,0.16]},aR:{ik:N_?[-0.09,0.53,0.27,1]:[-0.05,0.7,0.16]}})},
  easel:{n:4,dur:2.4,tpl:'A',prop:'easel',pts:J=>[[0,1.75,0.85],[0.4,0,0.95],[-0.4,0,0.95]],f:u=>idleP({aR:{ik:[-0.1+0.07*W(u),0.52+0.06*W2(u+0.2),0.5]},aL:{ik:[0.27,0.16,0.22]},head:[0,0.05,0]})},
  sketch:{n:2,dur:1.4,tpl:'A',prop:'pad',f:u=>idleP({aL:{ik:[0.1,0.32,0.3]},aR:{ik:[-0.02+0.04*W(u),0.35,0.32]}})},
  sweep:{n:4,dur:1.4,tpl:'A',prop:'broom',pts:J=>[[0.5,0,0.7],[-0.5,0,0.7]],f:u=>{const w=W(u);return idleP({lean:0.2,tw:0.2*w,aR:{ik:[-0.08+0.12*w,0.2,0.28]},aL:{ik:[0.0+0.08*w,0.45,0.2]}});}},
  shovel:{n:4,dur:1.6,tpl:'A',prop:'shovel',pts:J=>[[0,0,0.8]],f:u=>{const k=B(u);return idleP({y:0.79-0.12*k,lean:0.15+0.35*k,aR:{ik:[-0.12,0.1+0.15*(1-k),0.3]},aL:{ik:[0.02,0.4-0.15*k,0.22]}});}},
  wipe:{n:4,dur:1.2,tpl:'A',prop:'rag',f:u=>idleP({aR:{ik:[-0.12+0.1*cs(u*TAU),0.58+0.1*sn(u*TAU),0.42]},aL:HANGL})},
  vendor:{n:2,dur:2.5,tpl:'A',prop:'flowers',f:u=>idleP({aR:{ik:[-0.15,0.36+0.04*u,0.32+0.06*u]},aL:{ik:[0.18,0.08,0.06]}})},
  tray:{n:1,dur:1,tpl:'A',prop:'tray',f:u=>idleP({aR:{ik:[-0.2,0.5,0.18]},aL:HANGL})},
  walkTray:{n:NF(8),dur:1,tpl:'A',prop:'tray',f:u=>walkP(u,{aR:{ik:[-0.2,0.5,0.18]}})},
  walkBox:{n:NF(8),dur:1,tpl:'A',prop:'box',f:u=>walkP(u,{aL:{ik:[0.16,0.3,0.3]},aR:{ik:[-0.16,0.3,0.3]}})},
  idleBox:{n:1,dur:1,tpl:'A',prop:'box',f:u=>idleP({aL:{ik:[0.16,0.3,0.3]},aR:{ik:[-0.16,0.3,0.3]}})},
  walkCall:{n:NF(8),dur:1,tpl:'A',prop:'phone',f:u=>walkP(u,{aR:{ik:ear}})},
  leanW:{n:1,dur:1,tpl:'A',pockets:1,f:u=>idleP({lean:-0.05,z:-0.03,R:{ik:[-0.09,-0.42,-0.2]},aR:A(ARM.pockets,u).aR,aL:A(ARM.pockets,u).aL})},
  smoke:{n:3,dur:5,tpl:'A',f:u=>idleP({lean:-0.04,aR:u<0.34?{ik:mouth}:{ik:[-0.15,0.22,0.22]},aL:{ik:[0.06,0.26,0.14]}})},
  fish:{n:2,dur:4,tpl:'A',prop:'rod',pts:J=>[add(J.pel,[0,1.5,1.9]),add(J.pel,[0,-0.75,2.1])],f:u=>idleP({aL:{ik:[0.03,0.22,0.32]},aR:{ik:[-0.06,0.12+0.03*u,0.24]}})},
  skate:{n:2,dur:1.6,tpl:'A',prop:'board',pts:J=>[[0,0,0.48],[0,0,-0.48]],f:u=>idleP({y:0.86,lean:0.06,L:{ik:[0.06,-0.66,0.18]},R:{ik:[-0.06,-0.66,-0.2]},aL:{ik:[0.38,0.2+0.04*u,0.05]},aR:{ik:[-0.38,0.2-0.04*u,-0.05]},lift:0.08})},
  ollie:{n:4,dur:0.8,tpl:'A',prop:'board',pts:J=>[[0,0,0.48],[0,0,-0.48]],f:u=>{const k=sn(u*PI);return {y:0.86-0.12*k,lean:0.15*k,plant:1,lift:0.08+0.32*k,L:{ik:[0.06,-0.66+0.2*k,0.18]},R:{ik:[-0.06,-0.66+0.2*k,-0.2]},aL:{ik:[0.38,0.25+0.15*k,0.05]},aR:{ik:[-0.38,0.25+0.15*k,-0.05]}};}},
  hop:{n:4,dur:0.7,tpl:'A',f:u=>{const k=Math.max(0,sn(u*TAU));return {plant:1,lift:0.14*k,L:{ik:[0.08,-0.66,0.04]},R:{ik:[-0.08,-0.5+0.0*k,-0.12]},aL:[0.2,0.35,0.5],aR:[0.2,0.35,0.5]};}},
  pullDog:{n:2,dur:1.4,tpl:'A',f:u=>idleP({lean:-0.14-0.04*u,L:{ik:[0.09,-0.7,0.18]},R:{ik:[-0.09,-0.7,-0.06]},aR:{ik:[-0.1,0.25,0.48]},aL:[0.1,0.15,0.5]})},
  carryKid:{n:1,dur:1,tpl:'A',f:u=>idleP({aL:{ik:kidT(1)},aR:{ik:kidT(-1)}})},
  walkKid:{n:NF(8),dur:1,tpl:'A',f:u=>walkP(u,{aL:{ik:kidT(1)},aR:{ik:kidT(-1)}})},
  onShoulders:{n:1,dur:1,tpl:'A',f:u=>({y:0.56,L:[1.15,1.5,0.6,0],R:[1.15,1.5,0.6,0],aL:{ik:[0.12,0.16,0.14]},aR:{ik:[-0.12,0.16,0.14]}})},
  /* ---- the society's work (2026-12-05, society.js): pushing a cart or a barrow (the cart is a set piece drawn in front), standing at
     its handle, hammering down on one knee, calling out to the street (a hand by the mouth) */
  cartPush:{n:NF(8),dur:1.1,tpl:'A',f:u=>walkP(u,{aL:{ik:[0.17,0.2,0.4]},aR:{ik:[-0.17,0.2,0.4]}})},
  cartIdle:{n:1,dur:1,tpl:'A',f:u=>idleP({lean:0.08,aL:{ik:[0.17,0.2,0.4]},aR:{ik:[-0.17,0.2,0.4]}})},
  hammer:{n:3,dur:0.7,tpl:'A',f:u=>kneelP({lean:0.5,aR:{ik:[-0.1,-0.22+0.26*B(u),0.44]},aL:{ik:[0.14,-0.33,0.36]},head:[0,-0.3,0]})},
  callOut:{n:2,dur:2.2,tpl:'A',f:u=>idleP({lean:-0.05,aR:{ik:N_?[-0.13,0.44,0.24,1]:[-0.08,0.66,0.17]},aL:u<0.5?HANGL:{ik:[0.28,0.42,0.3]},head:[0,0,-0.08]})},
  /* ---- (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") the street's small doings: the time on a
     watch, a yawn, a scratch of the head, a look up at the buildings (a hand over the eyes), a look in a shop window (hands behind the back),
     a hand held out, a bite, an ice cream, crumbs for the pigeons, a little dance to a busker, a child skipping; on the move with two bags,
     a pizza, a sandwich board, hand in hand, a wave; and shop work: a table wiped, a coffee made, the board set out. The first four are
     drawn in every garment (FASH: the walkers' idle beats; their lean kept under 0.04 so their legs are the ones already drawn) */
  watch:{n:2,dur:2.4,tpl:'A',f:u=>idleP({aL:{ik:[0.03,0.33,0.27]},aR:u<0.5?{ik:[-0.01,0.31,0.25]}:HANGL,head:[0.32,0.06,0.02]})},
  yawn:{n:3,dur:3.2,tpl:'A',f:u=>u<0.33?idleP({aR:{ik:[-0.06,0.56,0.18]},head:[-0.08,0,0]}):u<0.66?idleP({lean:-0.035,aR:{ik:mouth},aL:{ik:[0.3,0.52,0.06]},head:[-0.3,0,0.06]}):idleP({lean:-0.02,aR:{ik:N_?mouth:[-0.04,0.66,0.14]},aL:{ik:[0.24,0.22,0.06]},head:[-0.18,0,0.03]})},
  scratch:{n:2,dur:0.7,tpl:'A',f:u=>idleP({aR:{ik:N_?(u<0.5?[-0.27,0.64,0.05,1]:[-0.25,0.68,0.08,1]):u<0.5?[-0.1,0.88,0.0]:[-0.06,0.9,0.03]},head:[0.05,0,0.1]})},
  lookUp:{n:2,dur:5,tpl:'A',f:u=>idleP({lean:-0.035,aR:{ik:N_?[-0.2,0.62,0.21,1]:[-0.05,0.8,0.15]},head:[-0.4,u<0.5?0.1:-0.08,0]})},
  browse:{n:2,dur:5,tpl:'A',f:u=>idleP({lean:0.035,aL:{ik:[-0.04,0.03,-0.13]},aR:{ik:[0.05,0.05,-0.13]},head:[0.1,u<0.5?0.16:-0.12,0]})},
  greet:{n:2,dur:0.9,tpl:'A',f:u=>idleP({lean:0.035,aR:{ik:[-0.07,u<0.5?0.23:0.18,0.42]},head:[0.06,0,0.02]})},
  eat:{n:2,dur:2.6,tpl:'A',prop:'bite',f:u=>idleP(u<0.5?{aR:{ik:[-0.1,0.3,0.24]}}:{aR:{ik:mouth},head:[0.05,0,0]})},
  lick:{n:2,dur:2.2,tpl:'A',prop:'cone',f:u=>idleP(u<0.5?{aR:{ik:[-0.08,0.48,0.24]}}:{aR:{ik:N_?[-0.06,0.37,0.27,1]:[-0.04,0.6,0.2]},head:[0.08,0,0.05]})},
  feedBirds:{n:3,dur:2.2,tpl:'A',prop:'bite',f:u=>idleP({lean:0.12,aL:{ik:[0.12,0.3,0.24]},aR:{ik:u<0.34?[-0.06,0.3,0.26]:u<0.67?[-0.18,0.26,0.4]:[-0.3,0.12,0.45]},head:[0.25,-0.1,0]})},
  bop:{n:4,dur:0.9,tpl:'A',f:u=>{const w=W(u),d=B(u*2),py=LN.py-0.03*d;return {y:py,side:0.04*w,L:{ik:[0.1,0.097-py,0.03]},R:{ik:[-0.1,0.097-py,-0.01]},aL:{ik:[0.2,0.18+0.06*B(u),0.2]},aR:{ik:[-0.2,0.18+0.06*B(u+0.5),0.2]},head:[0.08*d,0,0.06*w]};}},
  skip:{n:6,dur:0.66,tpl:'A',f:u=>{const s=u<0.5?1:-1,k=(u*2)%1,h=sn(PI*k),up={ik:[s*0.09,-0.42+0.05*h,0.2]},dn={ik:[-s*0.08,-0.7+0.04*(1-h),-0.06+0.08*k]};
    return {plant:1,lift:0.1*h,lean:0.06,L:s>0?up:dn,R:s>0?dn:up,aL:[-s*0.4*h+0.05,0.14,0.5],aR:[s*0.4*h+0.05,0.14,0.5],head:[0,0,0.04*s]};}},
  walkEat:{n:NF(8),dur:1,tpl:'A',prop:'bite',f:u=>walkP(u,{aR:{ik:[-0.1,0.3,0.24]}})},
  walkCone:{n:NF(8),dur:1,tpl:'A',prop:'cone',f:u=>walkP(u,{aR:{ik:[-0.08,0.48,0.24]}})},
  walkBags:{n:NF(8),dur:1,tpl:'A',prop:'bags2',f:u=>walkP(u,{aL:{ik:[0.21,-0.06,0.03+0.03*W(u)]},aR:{ik:[-0.21,-0.06,0.03-0.03*W(u)]}})},
  idleBags:{n:1,dur:1,tpl:'A',prop:'bags2',f:u=>idleP({aL:{ik:[0.21,-0.06,0.03]},aR:{ik:[-0.21,-0.06,0.03]}})},
  walkPizza:{n:NF(8),dur:1,tpl:'A',prop:'pizza',f:u=>walkP(u,{aL:{ik:[0.17,0.24,0.3]},aR:{ik:[-0.17,0.24,0.3]}})},
  idlePizza:{n:1,dur:1,tpl:'A',prop:'pizza',f:u=>idleP({aL:{ik:[0.17,0.24,0.3]},aR:{ik:[-0.17,0.24,0.3]}})},
  walkBoard:{n:NF(8),dur:1,tpl:'A',prop:'aboard',pts:J=>[[J.haR[0]-0.08,1.04,J.haR[2]+0.32],[J.haR[0]-0.08,0.2,J.haR[2]-0.32]],f:u=>walkP(u,{aR:{ik:[-0.22,0.0,0.05]}})},
  setBoard:{n:2,dur:1.6,tpl:'A',prop:'aboardS',pts:J=>[[0.3,0.9,0.7],[-0.3,0,0.3]],f:u=>u<0.5?idleP({lean:0.42,aL:{ik:[0.2,0.08,0.44]},aR:{ik:[-0.2,0.08,0.44]},head:[0.3,0,0]}):idleP({lean:0.08,aL:{ik:[0.2,0.16,0.3]},aR:{ik:[-0.2,0.2,0.32]},head:[0.15,0,0]})},
  walkHandR:{n:NF(8),dur:1,tpl:'A',f:u=>walkP(u,{aR:{ik:[-0.32,0.0,0.06+0.04*W(u)]}})},
  walkHandL:{n:NF(8),dur:1,tpl:'A',f:u=>walkP(u,{aL:{ik:[0.32,0.0,0.06+0.04*W(u)]}})},
  walkWave:{n:NF(8),dur:1,tpl:'A',f:u=>walkP(u,{aR:A(ARM.wave,u).aR})},
  wipeT:{n:4,dur:1.4,tpl:'A',prop:'rag',f:u=>idleP({lean:0.32,aR:{ik:[-0.1+0.12*cs(u*TAU),-0.02,0.44+0.08*sn(u*TAU)]},aL:{ik:[0.22,-0.03,0.36]},head:[0.3,0,0]})},
  barista:{n:4,dur:2.4,tpl:'A',prop:'cup',f:u=>{const k=Math.floor(u*4+1e-6);return idleP(k===0?{lean:0.1,aL:{ik:[0.08,0.18,0.34]},aR:{ik:[-0.08,0.18,0.34]},head:[0.3,0,0]}:k===1?{lean:0.12,aL:{ik:[0.1,0.16,0.33]},aR:{ik:[-0.04,0.12,0.32]},head:[0.3,0,0]}:k===2?{lean:0.06,aL:{ik:[0.12,0.2,0.34]},aR:{ik:[-0.14,0.34,0.3]},head:[0.2,0.1,0]}:{aR:{ik:[-0.12,0.3,0.42]},head:[0,0,0]});}},
  /* (and turning the head, for nothing: the same pictures, the head's own) */
  sitLook:{alias:'sit',n:12,dur:7,head:LK},sitTilt:{alias:'sit',n:2,dur:4,head:u=>[0,0.15,0.16]},tilt:{alias:'idle',n:6,dur:7,head:u=>[0,0.12,0.15]},
  curbLook:{alias:'curb',n:12,dur:7,head:LK},grassLook:{alias:'grassHug',n:12,dur:8,head:LK},dozeNod:{alias:'doze',n:4,dur:6,head:u=>[0,0,0.32+0.08*sn(u*TAU)]},
};}
/* (each new clip's nearest old one: the baked 3D people (?people3d) and anything missing) */
export const LIFE_FALL={cartPush:'walk',cartIdle:'idle',hammer:'chalk',callOut:'wave',talk2:'talk',nod:'idle',laugh:'clap',shrug:'idle',point:'wave',thumb:'wave',sip:'idleCup',hair:'idle',armsX:'idle',hips:'idle',stretch:'up',bow:'idle',pat:'idle',call:'idlePhone',
  sitTalk:'sit',sitNod:'sit',sitLaugh:'sit',sitShrug:'sit',sitPoint:'sit',sitWave:'sit',sitPhone:'sit',sitSip:'sit',sitLean:'sit',sitCross:'sit',sitStretch:'sit',sitHair:'sit',sitCall:'sit',sitEat:'sit',sitFeed:'sit',sitKnit:'sit',sitSketch:'book',doze:'sit',chess:'sit',chessB:'sit',cards:'sit',rise:'idle',
  curb:'sitG',curbTalk:'curb',curbPhone:'curb',curbHug:'curb',curbSip:'curb',curbEat:'curb',curbWave:'curb',fishS:'curb',riseC:'idle',grassTalk:'sitG',grassLaugh:'sitG',grassEat:'sitG',grassHug:'sitG',grassLie:'sitG',grassPhone:'sitG',grassRead:'sitG',grassWave:'sitG',lotus:'sitG',riseG:'idle',
  tieShoe:'idle',chalk:'idle',pullup:'hang',dips:'idle',fixBike:'idle',scoop:'idle',jog:'run',jacks:'up',squat:'idle',pushup:'idle',rope:'idle',yogaT:'up',yogaW:'idle',taichi:'idle',quad:'idle',calf:'idle',puff:'idle',dance2:'dance',dance3:'dance',danceP:'dance',throw:'wave',
  photo:'lift',film:'idlePhone',pose:'idle',mapH:'idle',mapPt:'wave',binoc:'idle',easel:'paintS',sketch:'idle',sweep:'idle',shovel:'idle',wipe:'idle',vendor:'idle',tray:'idle',walkTray:'walk',walkBox:'walk',idleBox:'idle',walkCall:'walkPhone',
  leanW:'idlePockets',smoke:'idle',fish:'idle',skate:'idle',ollie:'idle',hop:'run',pullDog:'idle',carryKid:'up',walkKid:'walk',onShoulders:'sit',sitLook:'sit',sitTilt:'sit',tilt:'idle',curbLook:'curb',grassLook:'sitG',dozeNod:'doze',
  /* (2026-12-21) the street's small doings and the shop work */
  watch:'idle',yawn:'stretch',scratch:'hair',lookUp:'look',browse:'idle',greet:'wave',eat:'sip',lick:'sip',feedBirds:'scoop',bop:'dance',skip:'hop',walkEat:'walk',walkCone:'walk',walkBags:'walkBag',idleBags:'idle',
  walkPizza:'walkBox',idlePizza:'idleBox',walkBoard:'walk',setBoard:'scoop',walkHandR:'walk',walkHandL:'walk',walkWave:'walk',wipeT:'wipe',barista:'vendor'};
/* a clip: frames, seconds, which bodies (A trousers, B skirt or long coat), the pose over u, the instrument drawn, the hand-held prop */
let ARM=null,IKT=null;const IKS=1.06;
const ik=(f,u)=>{const o=f(u),r={};for(const k in o)r['a'+k]={ik:o[k].map(v=>v*IKS)};return r;};
/* frames: more where the motion is (2026-11-30: walk 16, walks with something in hand 12, idle a slow weight shift); fewer on phones */
const NF=n=>Q.low&&!PXI?/* (the pixel set's sheet, p64.bin, holds every step) */({16:10,12:8,8:4,6:4}[n]||n):n;
function humanClips(){const A=(f,u)=>AD(f,u);return {
  walk:{n:NF(16),dur:1,tpl:'AB',f:u=>walkP(u)},
  walkLook:{alias:'walk',head:u=>[0,0.6,0]},
  run:{n:NF(8),dur:0.62,tpl:'AB',f:u=>runP(u)},
  walkCup:{n:NF(12),dur:1,tpl:'A',prop:'cup',f:u=>walkP(u,{aR:A(ARM.cup,u).aR})},
  walkPhone:{n:NF(12),dur:1,tpl:'A',prop:'phone',f:u=>walkP(u,{aR:A(ARM.phone1,u).aR})},
  walkUmb:{n:NF(12),dur:1,tpl:'AB',prop:'umb',f:u=>walkP(u,{aR:A(ARM.umb,u).aR})},
  walkLeash:{n:NF(12),dur:1,tpl:'A',f:u=>walkP(u,{aR:A(ARM.leash,u).aR})},
  walkBag:{n:NF(12),dur:1,tpl:'A',prop:'bag',f:u=>walkP(u,{aR:A(ARM.bag,u).aR})},
  walkPockets:{n:NF(12),dur:1,tpl:'A',pockets:1,f:u=>walkP(u,{aR:A(ARM.pockets,u).aR,aL:A(ARM.pockets,u).aL})},
  idle:{n:NF(6),dur:7,tpl:'AB',f:u=>idleW(u)},
  idle2:{alias:'idle'},
  look:{alias:'idle',n:24,dur:7,head:u=>[0,0.62*sn(u*TAU)*Math.min(1,sn(u*PI)*3),0]},
  idleCup:{n:4,dur:7,tpl:'A',prop:'cup',f:u=>idleW(u,{aR:A(ARM.cup,u).aR})},
  idlePhone:{n:4,dur:7,tpl:'A',prop:'phone2',f:u=>idleW(u,{aR:A(ARM.phone,u).aR,aL:A(ARM.phone,u).aL})},
  idleUmb:{n:4,dur:7,tpl:'AB',prop:'umb',f:u=>idleW(u,{aR:A(ARM.umb,u).aR})},
  idlePockets:{n:4,dur:7,tpl:'A',pockets:1,f:u=>idleW(u,{aR:A(ARM.pockets,u).aR,aL:A(ARM.pockets,u).aL})},
  talk:{n:4,dur:1.6,tpl:'AB',f:u=>idleP(talkK(u))},
  wave:{n:4,dur:1.2,tpl:'AB',f:u=>idleP({aR:A(ARM.wave,u).aR})},
  clap:{n:2,dur:0.42,tpl:'AB',f:u=>{const k=u<0.5?1:0;return idleP({aL:{ik:[0.03+0.12*k,0.42,0.3]},aR:{ik:[-0.03-0.12*k,0.42,0.3]}});}},
  dance:{n:4,dur:1,tpl:'AB',f:u=>{const b=Math.abs(sn(u*TAU));return {plant:1,L:[0.08,0.3+0.3*b,0.1,0],R:[-0.05,0.25+0.3*(1-b),0.1,0],side:0.07*sn(u*TAU),...A(ARM.dance,u),head:[0,0.12*sn(u*TAU),0.08*sn(u*TAU)]};}},
  sit:{n:1,dur:1,tpl:'AB',f:u=>seatP()},
  sitG:{n:1,dur:1,tpl:'AB',f:u=>({y:0.13,lean:-0.28,L:[1.32,0.45,0.1,0.2],R:[1.28,0.38,0.12,0.2],aL:{ik:[0.22,-0.07,-0.28]},aR:{ik:[-0.22,-0.07,-0.28]}})},
  up:{n:4,dur:2,tpl:'AB',f:u=>!OLDQ_?idleP({aL:{ik:[0.31+0.035*sn(u*TAU),0.555-0.03*sn(u*TAU),0.07,1]},aR:{ik:[-0.31+0.035*sn(u*TAU),0.555+0.03*sn(u*TAU),0.07,1]}}):idleP(A(ARM.up,u))}/* (2026-12-27: beside the big head, or it hid them) */,
  pump:{n:3,dur:0.5,tpl:'AB',f:u=>idleP({aR:!OLDQ_?{ik:[-0.3,0.5+0.07*sn(u*TAU),0.09,1]}:A(ARM.pump,u).aR})},
  lift:{n:1,dur:1,tpl:'AB',prop:'phoneUp',f:u=>idleP({aR:A(ARM.lift,u).aR})},
  hang:{n:1,dur:1,tpl:'A',f:u=>({y:OLDQ_?LN.py:1.03,L:[0.12,0.25,0.05,-0.6],R:[0.02,0.15,0.05,-0.6],...A(ARM.hang,u)})},
  present:{n:2,dur:2.4,tpl:'A',f:u=>idleP({...A(ARM.present,u),head:[0,-0.3,0]})},
  runBall:{n:NF(8),dur:0.62,tpl:'A',f:u=>runP(u,{aR:A(ARM.dribble,u).aR})},
  cycle:{n:6,dur:0.8,tpl:'A',f:u=>{const a=u*TAU,ft=s=>[s*0.12,-0.62+0.17*sn(a+(s>0?0:PI)),0.2+0.17*cs(a+(s>0?0:PI))];return {y:0.97,lean:OLDQ_?0.35:0.56,L:{ik:ft(1)},R:{ik:ft(-1)},aL:{ik:[0.22,0.32,0.52,1]},aR:{ik:[-0.22,0.32,0.52,1]}};}},
  /* the players (performers.js): their hands where people.js's IK puts them, their instruments drawn into the picture */
  gtr:{n:NF(8),dur:1,tpl:'A',inst:['gtr','egtr'],f:u=>idleP({...ik(IKT.gtr,u),head:[0.2,0.14,0.03*sn(u*TAU)]})},
  gtrS:{n:NF(8),dur:1,tpl:'A',inst:['gtr'],f:u=>seatP({...ik(IKT.gtrS,u),head:[0.3,0.18,0]})},
  bass:{n:NF(8),dur:1,tpl:'A',inst:['bass'],f:u=>idleP({...ik(IKT.bass,u),head:[0.18,0.15,0]})},
  bassL:{n:NF(8),dur:1,tpl:'A',inst:['hofner','bass'],f:u=>idleP({...ik(IKT.bassL,u),head:[0.18,-0.15,0]})},
  violin:{n:NF(6),dur:1.4,tpl:'A',inst:['violin'],f:u=>idleP({...ik(IKT.violin,u),head:[0.25,0.3,0.22]})},
  accordion:{n:4,dur:1.6,tpl:'A',inst:['accordion'],f:u=>seatP({...ik(IKT.accordion,u),head:[0.1,0.12*sn(u*TAU),0]})},
  sax:{n:2,dur:1,tpl:'A',inst:['sax'],f:u=>idleP({...ik(IKT.sax,u)})},
  trumpet:{n:2,dur:1,tpl:'A',inst:['trumpet',''],f:u=>idleP({...ik(IKT.trumpet,u)})},
  ubass:{n:NF(8),dur:1,tpl:'A',inst:['ubass'],f:u=>idleP({...ik(IKT.ubass,u),head:[0.15,0.35,0]})},
  piano:{n:4,dur:1.5,tpl:'A',f:u=>seatP({...ik(IKT.piano,u),head:[0.22,0,0]})},
  drum:{n:4,dur:0.6,tpl:'A',inst:['drum'],f:u=>seatP({...ik(IKT.drum,u)})},
  djembe:{n:4,dur:0.5,tpl:'A',f:u=>seatP({...ik(IKT.djembe,u),lean:0.15})},
  paint:{n:4,dur:2.4,tpl:'A',inst:['paint'],f:u=>seatP({...ik(IKT.paint,u)})},
  paintS:{n:4,dur:2.4,tpl:'A',inst:['paint'],f:u=>idleP({...ik(IKT.paintS,u)})},
  reins:{n:2,dur:1.6,tpl:'A',f:u=>seatP({...ik(IKT.reins,u),head:[0,0.25*sn(u*PI),0]})},
  juggle:{n:4,dur:0.6,tpl:'A',f:u=>idleP({...ik(IKT.juggle,u)})},
  balloon:{n:2,dur:2,tpl:'A',f:u=>idleP({...ik(IKT.balloon,u)})},
  dj:{n:4,dur:1,tpl:'A',f:u=>idleP({...ik(IKT.dj,u)})},
  book:{n:1,dur:1,tpl:'A',inst:['book'],f:u=>seatP({...ik(IKT.book,u)})},
  poi:{n:4,dur:0.84,tpl:'A',f:u=>idleP({...ik(IKT.poi,u)})},
  ...lifeClips(A),
};}
/* the instruments' colour (the layer channel on a player) */
export const INSTC={gtr:0xc07a38,egtr:0xb8401c,bass:0x8a2418,hofner:0x6a2c10,violin:0x9a4416,accordion:0xa41c28,sax:0xd8a440,trumpet:0xe0b048,ubass:0x7a3412,drum:0xdcc08a,paint:0xc89a64,book:0x6a1a1a};

// ---- drawing a body from one side (th: the camera's angle round from the front, toward the figure's left)
/* (2026-12-01, the fashion pass) every person is two pictures on one quad: a TOP (neck, torso, arms and hands, what's held, the
   instrument) over a BOTTOM (legs, trousers or skirt, shoes), each its own cells, so any top goes on any bottom: 4 tops × 6 bottoms
   from 10 sets of cells, and the bottoms shared by every clip whose legs stand alike. Where the legs are in front (a far arm behind
   the near leg, a seated one's knees over the tummy) the top picture flags its pixels (packed with the shade) and the shader puts the
   legs over them. A top's roles: skin, body, hem band (crop tops, colour blocks), upper sleeve, lower sleeve (short sleeves, a long
   one under a tee), layer (collar, strings, what's held). A bottom's: skin, (flag), waist or skirt, legs, shoes, soles and socks.
   Limbs are one tapered shape each (limb: a smooth width through hip, thigh, knee, calf and ankle, or shoulder, elbow, wrist and the
   mitten of a hand, one fill and one outline: no circle at the joint, no step, no seam), and an arm in front of the body drops its
   outline where it grows out of the shoulder */
export const TOPK=['tee','hood','puff','coat'],BOTK=['slim','baggy','shorts','mini','skirt','flare'];
/* tops: chest and waist widths (across, deep), how much longer (lo), shoulder ball, dropped shoulders, sleeve [shoulder, elbow, wrist] */
const TG={tee:{ch:[0.12,0.098],wa:[0.148,0.11],lo:0,sw:0.056,dr:0,ua:[0.047,0.042,0.036]},
  hood:{ch:[0.142,0.112],wa:[0.162,0.122],lo:-0.075,sw:0.066,dr:0.022,ua:[0.061,0.056,0.05],hood:1},
  puff:{ch:[0.165,0.132],wa:[0.17,0.134],lo:-0.03,sw:0.082,dr:0.012,ua:[0.076,0.07,0.062],quilt:1},
  coat:{ch:[0.128,0.104],wa:[0.152,0.115],lo:-0.025,sw:0.062,dr:0.006,ua:[0.054,0.05,0.045],tails:1}};
/* bottoms: the trouser leg [hip, mid thigh, knee, calf, ankle] (shorts to sh of the thigh), how far the hem falls over the shoe, the shoe */
const BG={slim:{tr:[0.084,0.074,0.062,0.06,0.053],drop:0.012,shoe:'snk'},
  baggy:{tr:[0.1,0.097,0.093,0.096,0.102],drop:0.034,stack:1,cargo:1,shoe:'chunk'},
  flare:{tr:[0.083,0.069,0.057,0.074,0.112],drop:0.044,shoe:'plat'},
  shorts:{tr:[0.1,0.097,0.095],sh:0.62,shoe:'skate',socks:1},
  mini:{sk:0.42,pleat:1,shoe:'boot'},skirt:{sk:-1,shoe:'doc'}};
const SKL=[0.068,0.06,0.047,0.051,0.034];/* a bare leg: full thigh, slim knee, a calf, a fine ankle */
/* shoes: heel and toe balls, the sole's depth, the toe longer, a boot's shaft up the shin */
const SHOE={snk:{h:0.05,t:0.053,so:0.021},chunk:{h:0.058,t:0.062,so:0.034,tx:0.016},skate:{h:0.05,t:0.057,so:0.017},plat:{h:0.055,t:0.058,so:0.042},
  boot:{h:0.054,t:0.056,so:0.04,sf:0.17,sr:0.05},doc:{h:0.052,t:0.055,so:0.03,sf:0.1,sr:0.049}};
/* one tapered limb: round-ended segments through its points, filled and inked as one shape */
function limb(q,pts,rs){for(let i=0;i<pts.length-1;i++)cap(q,pts[i],rs[i],pts[i+1],rs[i+1]);return q;}
/* a part whose outline is left out inside ball ∩ inside (an arm where it grows out of the shoulder, over the body) */
const BIG=(()=>{let p=null;return ()=>{if(!p){p=NP();p.rect(-60,-60,120,120);}return p;};})();
function partX(q,r,o,ball,inside){if(PXP)return PXP.partX(q,r,o,ball,inside);const t=D.ink,ev=x=>{const a=NP();a.addPath(BIG());a.addPath(x);return a;};
  for(let k=0;k<3;k++){const g=G[k];g.fillStyle=g.strokeStyle=k===2?'#f00':'#000';g.lineWidth=2*t;
    g.save();g.clip(ev(ball),'evenodd');g.fill(q);g.stroke(q);g.restore();g.save();g.clip(ball);g.clip(ev(inside),'evenodd');g.stroke(q);g.restore();}
  part(q,r,{...(o||{}),ink:0});}
/* the side of a line through p (2D) across the body's up u: a big box on the far side of it (below: dir -1) */
function halfP(p,u,off,dir){const n=[-u[1],u[0]],o=[p[0]+u[0]*off,p[1]+u[1]*off],e=dir*2;const q=NP();
  poly(q,[[o[0]-n[0]*2,o[1]-n[1]*2],[o[0]+n[0]*2,o[1]+n[1]*2],[o[0]+n[0]*2+u[0]*e,o[1]+n[1]*2+u[1]*e],[o[0]-n[0]*2+u[0]*e,o[1]-n[1]*2+u[1]*e]]);return q;}
const seg2=(q,a,b)=>{q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);return q;};
/* o: lay 'top' or 'bot', top / bot the garments, prop, pockets, inst, u (the clip's phase), under */
/* (2026-12-27, the owner: seated people looked stretched) sat down and seen from in front: the thighs come straight at you, so the knees are drawn a little below the hips and apart, with round knees over the shins: a lap, not two long standing legs */
const satJ=J=>J.pel[1]<0.7&&J.pel[1]>0.3&&Math.min(J.knL[2],J.knR[2])-J.pel[2]>0.18&&Math.min(J.knL[1],J.knR[1])-Math.max(J.anL[1],J.anR[1])>0.15;
if(PXI){for(const k in TG){const g=TG[k];g.ch=[g.ch[0]*0.86,g.ch[1]*0.9];g.wa=[g.wa[0]*0.8,g.wa[1]*0.86];g.ua=g.ua.map(v=>v*0.84);g.sw*=0.8;}for(const k in BG)if(BG[k].tr)BG[k].tr=BG[k].tr.map((v,i)=>v*(i?0.82:0.86));for(let i=0;i<SKL.length;i++)SKL[i]*=0.8;for(const k in SHOE){SHOE[k].h*=0.88;SHOE[k].t*=0.9;}}/* (the pixel ones, 2026-12-28, the owner: not "ballon like, thick": slim limbs, a small body under a big head) */
function drawBody(J,th,o){if(!OLD)return drawBody2(J,th,o);const c=cs(th),s=sn(th),LAP=c>0.5&&satJ(J)?(c-0.5)*2:0;if(LAP)J={...J,knL:add(J.knL,[0.022*LAP,-0.075*LAP,0]),knR:add(J.knR,[-0.022*LAP,-0.075*LAP,0])};
  const P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],T=J.T,TOPL=o.lay!=='bot';
  const hw=(w,d)=>Math.sqrt((w*c)**2+(d*s)**2),kz=Math.max(-0.02,(Z(J.knL)+Z(J.knR))/2-Z(J.pel)-0.22),zB=kz-0.01;
  const near=Z(J.knL)+Z(J.anL)>=Z(J.knR)+Z(J.anR)?'L':'R',far=near==='L'?'R':'L';
  const LP=sd=>{const h=J['hip'+sd],k=J['kn'+sd],a=J['an'+sd];return [h,mix(h,k,0.5),k,mix(k,a,0.35),a];};
  const pc=P(J.pel),up2=(()=>{const a=P(add(J.pel,T([0,1,0])));const d=[a[0]-pc[0],a[1]-pc[1]],l=Math.hypot(d[0],d[1])||1;return [d[0]/l,d[1]/l];})();
  /* skirts: from the waist to the hem, swinging with the knees (mini: the hem k of the way down the thigh; midi: under the knee) */
  const skirtP=(k,fl)=>{const kL=P(J.knL),kR=P(J.knR),wa=P(add(J.pel,T([0,0.08,0]))),ww=hw(0.148,0.11),q=NP();
    if(k>0){const hL=P(mix(J.hipL,J.knL,k)),hR=P(mix(J.hipR,J.knR,k)),hy=Math.min(hL[1],hR[1])-0.005,lo=Math.min(hL[0],hR[0],pc[0]-ww)-0.06-fl,hi=Math.max(hL[0],hR[0],pc[0]+ww)+0.06+fl;
      blob(q,[[wa[0]-ww,wa[1]],[wa[0]+ww,wa[1]],[hi,hy+0.01],[(lo+hi)/2,hy-0.012],[lo,hy+0.01]],0.35);}
    else{const hy=Math.min(kL[1],kR[1])-0.08,lo=Math.min(kL[0],kR[0],pc[0]-ww)-0.085-fl,hi=Math.max(kL[0],kR[0],pc[0]+ww)+0.085+fl;
      blob(q,[[wa[0]-ww,wa[1]],[wa[0]+ww,wa[1]],[(wa[0]+ww+hi)/2+0.01,(wa[1]+hy)/2],[hi,hy+0.012],[(lo+hi)/2,hy-0.015],[lo,hy+0.012],[(wa[0]-ww+lo)/2-0.01,(wa[1]+hy)/2]],0.4);}
    return q;};
  if(!TOPL){/* ================= the bottom: shoes, legs (far, then near over it), trousers or a skirt */
    const bg=BG[o.bot||'slim'],sk=bg.sk!==undefined,sh=SHOE[bg.shoe],bare=!bg.tr||bg.sh;
    const shoe=sd=>{const an=J['an'+sd],to=J['toe'+sd],hl=add(an,[0,-0.018,-0.012]),fd=nrm(sub3(to,an)),tp=add(add(to,[0,0.008,0]),mul(fd,sh.tx||0));
      const mk=(dy)=>{const q=NP(),a=P(hl),b=P(tp);a[1]+=dy;b[1]+=dy;cap(q,a,sh.h,b,sh.t);if(sh.sf){const f=P(add(an,[0,sh.sf,0]));f[1]+=dy;cap(q,f,sh.sr,a,sh.h);}return q;};
      const q=mk(0);part(q,SHO,{sh:0.5});sub(q,5);sub(mk(sh.so),SHO,q);
      if(sh.sf&&Math.abs(c)>0.3){const l=NP();const a=P(add(an,[0,sh.sf*0.85,0.04])),b=P(add(an,[0,0.03,0.05]));for(let i=0;i<3;i++){const y=a[1]+(b[1]-a[1])*(i+0.5)/3;seg2(l,[a[0]-0.016,y],[a[0]+0.016,y]);}inkL(l,D.ink*0.5);}};
    const leg=sd=>{const p=LP(sd).map(P);if(bare)return limb(NP(),p,SKL);
      const tr=bg.tr,ext=PXI?0:bg.drop||0,pts=p.slice(),rs=tr.slice();if(PXI){const a=J['an'+sd],k=J['kn'+sd];rs[4]*=0.86;pts[4]=P(add(a,mul(nrm(sub3(k,a)),rs[4]*0.8-0.012)));}if(ext){const a=J['an'+sd];pts.push(P(add(a,[0,-ext,0.01])));rs.push(tr[4]);}return limb(NP(),pts,rs);};
    const socks=(sd,q)=>{if(!bg.socks)return;const a=J['an'+sd];sub(limb(NP(),[P(add(a,[0,0.115,0])),P(add(a,[0,-0.02,0]))],[0.044,0.04]),5,q);};
    const trs=bg.tr&&!bg.sh,hipsQ=q=>{const r0=(bg.tr||SKL)[0];cap(q,P(J.hipL),r0,P(J.hipR),r0);cap(q,pc,hw(r0+0.052,r0+0.02),P(add(J.pel,T([0,0.06,0]))),hw(r0+0.056,r0+0.022));return q;};
    if(o.under)L.push([-9,()=>prop(o.under,J,P,Z,0)]);if(o.prop==='board')L.push([-9,()=>prop('board',J,P,Z,0)]);
    const kf=kz-0.03,kn=kz-0.012;
    if(trs){/* trousers: the far leg, then hips and the near leg as one shape over it (its outline the line between them) */
      L.push([kf,()=>shoe(far)]);L.push([kf+0.004,()=>{const q=leg(far);part(q,LEG,{sh:0.7});if(bg.stack)stack(far,q);}]);
      L.push([kn-0.004,()=>shoe(near)]);
      L.push([kn,()=>{const q=hipsQ(leg(near));part(q,LEG,{sh:0.8});
        const all=NP();all.addPath(q);all.addPath(leg(far));sub(halfP(pc,up2,0.035,1),HIP,all);/* (the waistband, a belt) */
        if(bg.stack)stack(near,q);if(bg.cargo&&Math.abs(s)>0.45)cargo(near,q);
        if(Math.abs(c)>0.6){const l=NP();const a=P(add(J.pel,T([0,0.03,0.1]))),b=P(add(J.pel,T([0,-0.07,0.1])));seg2(l,a,b);g2clip(all,()=>inkL(l,D.ink*0.45));}}]);}
    else{/* bare legs (shorts, a skirt): each leg its own shape, the shoes over them; shorts or the skirt over the thighs */
      const lr=bg.sh?SKN:LEG;
      L.push([kf,()=>{const q=leg(far);part(q,lr,{sh:0.6});socks(far,q);}]);L.push([kf+0.003,()=>shoe(far)]);L.push([kn,()=>{const q=leg(near);part(q,lr,{sh:0.6});socks(near,q);}]);L.push([kn+0.003,()=>shoe(near)]);
      if(bg.sh)L.push([kn+0.006,()=>{const tr=bg.tr,m=t=>limb(NP(),[P(J['hip'+t]),P(mix(J['hip'+t],J['kn'+t],bg.sh*0.55)),P(mix(J['hip'+t],J['kn'+t],bg.sh))],tr);
        part(m(far),LEG,{sh:0.7});const q=hipsQ(m(near));part(q,LEG,{sh:0.8});const all=NP();all.addPath(q);all.addPath(m(far));sub(halfP(pc,up2,0.035,1),HIP,all);}]);
      if(sk)L.push([kn+0.008,()=>{const q=skirtP(bg.sk,0);part(q,HIP,{sh:1.4});
        if(bg.pleat){const l=NP(),wa=P(add(J.pel,T([0,0.08,0]))),hy=bg.sk>0?Math.min(P(mix(J.hipL,J.knL,bg.sk))[1],P(mix(J.hipR,J.knR,bg.sk))[1]):0;for(const f of [-0.7,-0.35,0,0.35,0.7]){const x=wa[0]+f*hw(0.15,0.11);seg2(l,[x,wa[1]-0.03],[x+f*0.05,hy-0.02]);}g2clip(q,()=>inkL(l,D.ink*0.5));}
        const b=NP();const wa=P(add(J.pel,T([0,0.08,0]))),ww=hw(0.15,0.112);seg2(b,[wa[0]-ww,wa[1]-0.035],[wa[0]+ww,wa[1]-0.035]);g2clip(q,()=>inkL(b,D.ink*0.5));}]);}
    /* (baggy: the hem stacks in soft folds over the shoe; cargo pockets on the outer thigh, side on) */
    function stack(sd,q){const k=J['kn'+sd],a=add(J['an'+sd],[0,-(bg.drop||0),0]),l=NP();for(const [f,w] of [[0.7,0.06],[0.86,0.08]]){const m=P(mix(k,a,f)),d=P(mix(k,a,f+0.05)),dx=d[0]-m[0],dy=d[1]-m[1],dl=Math.hypot(dx,dy)||1,nx=-dy/dl,ny=dx/dl;
        l.moveTo(m[0]-nx*w,m[1]-ny*w);l.quadraticCurveTo(m[0]+dx/dl*0.025,m[1]+dy/dl*0.025-0.012,m[0]+nx*w,m[1]+ny*w);}g2clip(q,()=>inkL(l,D.ink*0.55));}
    function cargo(sd,q){const h=J['hip'+sd],k=J['kn'+sd],m=P(mix(h,k,0.52)),d=P(mix(h,k,0.62)),dx=d[0]-m[0],dy=d[1]-m[1],dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl,nx=-uy,ny=ux,a=0.045,b=0.055;
      const pk=NP();poly(pk,[[m[0]-nx*a-ux*b,m[1]-ny*a-uy*b],[m[0]+nx*a-ux*b,m[1]+ny*a-uy*b],[m[0]+nx*a+ux*b,m[1]+ny*a+uy*b],[m[0]-nx*a+ux*b,m[1]-ny*a+uy*b]]);
      const fl=NP();seg2(fl,[m[0]-nx*a-ux*b*0.45,m[1]-ny*a-uy*b*0.45],[m[0]+nx*a-ux*b*0.45,m[1]+ny*a-uy*b*0.45]);g2clip(q,()=>{inkL(pk,D.ink*0.6);inkL(fl,D.ink*0.5);});}
    if(LAP)for(const [sd,z] of [[far,0.0042],[near,0.0002]])L.push([(sd===far?kf:kn)+z,()=>{const k=P(J['kn'+sd]),r=(bg.tr&&!bg.sh?bg.tr[2]:SKL[2])+0.012,q=NP();ell(q,[k[0],k[1]+0.004],r*1.02,r*0.96);const l=NP();for(let i=0;i<=8;i++){const a=PI*(-0.06+i/8*1.12),x=k[0]+cs(a)*r,y=k[1]+0.004+sn(a)*r*0.96;i?l.lineTo(x,y):l.moveTo(x,y);}inkL(l,D.ink*0.62);}]);
    L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();return;}
  /* ================= the top: neck, torso (and a hood, a puffer's collar, a coat's lapels and tails), arms with their hands, what's held */
  const tg=TG[o.top||'tee'],dr=tg.dr,shP=sd=>add(J['sh'+sd],T([(sd==='L'?1:-1)*dr*0.5,-dr,0])),waT=add(J.wa,T([0,tg.lo,0]));
  const torsoQ=()=>{const q=NP();cap(q,P(J.ch),hw(...tg.ch),P(waT),hw(...tg.wa));cap(q,P(shP('L')),tg.sw,P(shP('R')),tg.sw);return q;};
  const T_=(z,fn)=>L.push([z,fn]);
  T_(-0.3,()=>{const q=NP();cap(q,P(add(J.nb,[0,-0.09,0])),0.047,P(add(J.nb,[0,0.06,0])),0.041);part(q,SKN,{sh:0.6});return q;});
  if(tg.hood){const hc=add(J.nb,T([0,-0.035,-0.075]));T_(Z(hc)-Z(J.ch)+0.001,()=>{const q=NP(),pts=[];for(let i=0;i<10;i++){const a=i/10*TAU;pts.push(P(add(hc,T([cs(a)*0.1,sn(a)*0.062+(sn(a)>0?0.02*sn(a):0),-0.02*sn(a)]))));}
    blob(q,hull(pts),0.6);part(q,TOP,{sh:0.8});if(c<-0.3){const l=NP();seg2(l,P(add(hc,T([0,0.075,-0.03]))),P(add(hc,T([0,-0.05,-0.03]))));g2clip(q,()=>inkL(l,D.ink*0.5));}return q;});}
  T_(0,()=>{const q=torsoQ();if(PXI&&!satJ(J)){const w=P(waT),k=(w[0]-pc[0])*up2[0]+(w[1]-pc[1])*up2[1]-0.05;g2clip(halfP(pc,up2,k,1),()=>part(q,TOP,{sh:1.5}));}/* (a shirt's hem, straight) */else part(q,TOP,{sh:1.5});sub(halfP(pc,up2,0.1,-1),2,q);
    const fr=c>0.3,bk=c<-0.3;
    if(!tg.quilt&&Math.abs(c)>0.3){const l=NP(),zf=c>0?1:-1;for(const sd of [-1,1]){const a=P(add(J.ch,T([sd*0.085,-0.05,zf*0.09]))),b=P(add(waT,T([sd*0.035,0.07,zf*0.1])));l.moveTo(a[0],a[1]);l.quadraticCurveTo((a[0]+b[0])/2+sd*0.014,(a[1]+b[1])/2,b[0],b[1]);}g2clip(q,()=>inkL(l,D.ink*0.36));}/* (2026-12-13, the owner: clothes with a little life: the cloth's soft folds from under the arms toward the waist) */
    if(tg.quilt){const l=NP();for(const y of [-0.06,0.02,0.1,0.18,0.26]){const a=P(add(J.pel,T([-0.3,y,0.13]))),b=P(add(J.pel,T([0.3,y,0.13])));const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];const w=0.3;seg2(l,[m[0]-up2[1]*w,m[1]+up2[0]*w],[m[0]+up2[1]*w,m[1]-up2[0]*w]);}
      if(fr)seg2(l,P(add(J.nb,T([0,-0.06,0.1]))),P(add(waT,T([0,-0.14,0.12]))));g2clip(q,()=>inkL(l,D.ink*0.5));}
    if(fr&&!tg.quilt){if(tg.tails){/* (a coat: lapels open on the layer under it, buttons down the front) */
        const v=NP();poly(v,[P(add(J.nb,T([0.07,0.0,0.05]))),P(add(J.nb,T([-0.07,0.0,0.05]))),P(add(J.nb,T([0,-0.25,0.12])))]);sub(v,LAY,q);
        const e=NP();seg2(e,P(add(J.nb,T([0.075,0,0.05]))),P(add(J.nb,T([0,-0.25,0.12]))));e.lineTo(...P(add(J.nb,T([-0.075,0,0.05]))));seg2(e,P(add(J.nb,T([0,-0.25,0.12]))),P(add(waT,T([0,-0.14,0.12]))));inkL(e,D.ink*0.75);
        for(const y of [-0.3,-0.38])inkF(circ(NP(),P(add(J.nb,T([0.025,y,0.13]))),0.007));}
      else{const v=NP();ell(v,P(add(J.nb,T([0,-0.02,0.05]))),hw(0.052,0.03),0.032);sub(v,LAY,q);const e=NP();ell(e,P(add(J.nb,T([0,-0.02,0.05]))),hw(0.052,0.03),0.032);g2clip(q,()=>inkL(e,D.ink*0.6));
        if(tg.hood){/* (strings and the pouch) */const st=NP();for(const x of [-0.026,0.026])cap(st,P(add(J.nb,T([x,-0.055,0.07]))),0.005,P(add(J.nb,T([x*1.1,-0.13,0.1]))),0.006);part(st,LAY,{sh:0,ink:D.ink*0.35});
          const pk=NP();poly(pk,[P(add(waT,T([-0.085,-0.1,0.13]))),P(add(waT,T([0.085,-0.1,0.13]))),P(add(waT,T([0.06,0.0,0.14]))),P(add(waT,T([-0.06,0.0,0.14])))]);g2clip(q,()=>inkL(pk,D.ink*0.6));}}}
    if(!fr&&!bk&&tg.hood){}
    return q;});
  if(tg.quilt||tg.hood&&c>0.3)T_(0.002,()=>{const q=NP();ell(q,P(add(J.nb,T([0,-0.03,tg.hood?0.015:0]))),hw(tg.hood?0.09:0.075,0.06),tg.hood?0.042:0.05);part(q,TOP,{sh:0.5});return q;});
  if(tg.tails)T_(Math.max(0.006,kz+0.006),()=>{const kL=P(J.knL),kR=P(J.knR),w0=P(waT),ww=hw(...tg.wa),hy=Math.min(kL[1],kR[1])-0.06;
    const lo=Math.min(kL[0],kR[0],w0[0]-ww)-0.05,hi=Math.max(kL[0],kR[0],w0[0]+ww)+0.05,q=NP();blob(q,[[w0[0]-ww,w0[1]+0.04],[w0[0]+ww,w0[1]+0.04],[hi,hy+0.01],[(lo+hi)/2,hy-0.005],[lo,hy+0.01]],0.3);part(q,TOP,{sh:1.6});
    if(c>0.3){const l=NP();seg2(l,[w0[0],w0[1]],[(lo+hi)/2,hy]);inkL(l,D.ink*0.75);}return q;});
  const IN=o.inst?inst(o.inst,J,P,Z,c,s):[],gk=IN.gk;
  for(const sd of ['L','R']){const sh=shP(sd),el=J['el'+sd],wr=J['wr'+sd],ha=J['ha'+sd],zs=Z(sh),m=(Z(el)+Z(wr))/2-zs;let k=zs+0.06+(m>0?1.2*m:0.35*m);
    if(gk!==undefined&&zs>-0.08)k=Math.max(k,gk+0.02);
    T_(k,()=>{const ua=tg.ua,d=nrm(sub3(ha,wr)),tip=add(ha,mul(d,0.032)),q=NP();limb(q,[P(sh),P(el),P(wr)],ua);if(!o.pockets){limb(q,[P(wr),P(ha),P(tip)],[0.03,0.041,0.03]);}/* (a thumb) */
      if(k>0.02){const ball=circ(NP(),P(sh),ua[0]*1.9);partX(q,SKN,{sh:0.8},ball,torsoQ());}else part(q,SKN,{sh:0.8});
      const ms=mix(sh,el,0.55),rm=(ua[0]+ua[1])/2;sub(limb(NP(),[P(ms),P(el),P(wr)],[rm+0.002,ua[1]+0.002,ua[2]+0.002]),4,q);sub(limb(NP(),[P(add(sh,T([0,0.03,0]))),P(sh),P(ms)],[ua[0]+0.002,ua[0]+0.002,rm+0.002]),3,q);
      if(tg.quilt){const l=NP();for(const [a,b,f] of [[sh,el,0.5],[el,wr,0.35],[el,wr,0.7]]){const m2=P(mix(a,b,f)),n2=P(mix(a,b,f+0.05)),dx=n2[0]-m2[0],dy=n2[1]-m2[1],dl=Math.hypot(dx,dy)||1;seg2(l,[m2[0]-dy/dl*0.1,m2[1]+dx/dl*0.1],[m2[0]+dy/dl*0.1,m2[1]-dx/dl*0.1]);}g2clip(q,()=>inkL(l,D.ink*0.45));}
      return q;});}
  if(o.prop==='bags2'){T_(Z(J.haR)+0.05,()=>{bagAt(J.haR,P,LAY);return null;});T_(Z(J.haL)+0.05,()=>{bagAt(J.haL,P,TOP);return null;});}/* (2026-12-21: a bag in each hand, each at its own depth) */
  else if(o.prop&&o.prop!=='umb'&&o.prop!=='board'){const h=o.prop==='phone2'?mix(J.haR,J.haL,0.5):J.haR,zk=PROPZ[o.prop];T_(zk?zk(J,Z,o.u||0):Z(h)+0.09,()=>{prop(o.prop,J,P,Z,o.u||0);return null;});}
  L.push(...IN);
  if(o.prop==='umb')T_(9,()=>{umbrella(J,P);return null;});
  L.sort((a,b)=>a[0]-b[0]);const F=PXP?PXP.F:G[3],out=[];for(const e of L)out.push([e[0],e[1]()]);
  /* the flag: painted in the same order, each part's pixels set to "the legs may come over me" where a bottom in front of it could be */
  if(F){const mb=maxBot(J,P,T,hw,pc,up2);const LAPT=c>0.3&&satJ(J)?halfP(pc,up2,0.005,-1):null;/* (sat down, from in front: the shirt comes down to the lap, the trousers' round waist never up over it) */F.lineWidth=2*D.ink;for(const [z,q] of out){if(!q||typeof q!=='object'||!(q instanceof Path2D))continue;
    F.fillStyle=F.strokeStyle='#000';F.fill(q);F.stroke(q);if(z<zB){F.save();F.clip(mb);if(LAPT)F.clip(LAPT);F.fillStyle=F.strokeStyle='#f00';F.fill(q);F.stroke(q);F.restore();}}}}
/* ================= THE PEOPLE OF 2026-12-27 (the owner: "make the characters more cute, they look kinda weird and ugly ... i perfer more sorta cute small cartoonish simple looking characters ... make the
   clothes fitted with in the body and have structural physics integrity instead of overlapping alot. make everything feel right and fitted across all NPCS"). The same skeleton, clips and things in hand;
   the drawing is new. A small soft body under a big round head: sloping shoulders the sleeves grow out of, arms that hang close with a fist at the end, a shirt down to the tops of the legs, short straight
   legs, small shoes.
   How it holds together: a garment is ONE shape, the union of its parts (a path's overlapping pieces fill as one, with one outline round the whole), always the limb inside it plus the same small ease. A hem
   is cut square across what it covers; a skirt and a coat's tails are the hull of the waist and of both legs down to the hem, so they swing with a stride and lie over a lap; the shirt's hem rises as
   the thighs do, so it never runs through a seat.
   Half widths and depths at the shoulders, chest, waist and hem; the hem's drop under the hips; the sleeve at shoulder, elbow, wrist */
const TG2={tee:{sh:[0.088,0.056],ch:[0.116,0.084],mi:[0.125,0.093],he:[0.133,0.097],hy:-0.15,ua:[0.044,0.041,0.037]},
  hood:{sh:[0.092,0.06],ch:[0.125,0.095],mi:[0.138,0.104],he:[0.134,0.1],hy:-0.155,ua:[0.05,0.05,0.045],hood:1},
  puff:{sh:[0.1,0.072],ch:[0.144,0.114],mi:[0.153,0.12],he:[0.14,0.108],hy:-0.13,ua:[0.059,0.059,0.052],quilt:1},
  coat:{sh:[0.092,0.06],ch:[0.122,0.092],mi:[0.126,0.094],he:[0.136,0.102],hy:-0.1,ua:[0.048,0.046,0.043],tails:0.98}};
/* the trouser leg [hip, mid thigh, knee, calf, hem], where the hem hangs over the ankle; shorts to sh of the thigh; skirts to sk (the thigh is 1, the shin 2), fl how much wider than the legs */
const BG2={slim:{tr:[0.072,0.064,0.057,0.053,0.051],hem:0.05,shoe:'snk'},baggy:{tr:[0.084,0.084,0.084,0.085,0.088],hem:0.014,shoe:'chunk',cargo:1},flare:{tr:[0.074,0.066,0.06,0.07,0.09],hem:0.006,shoe:'plat'},
  shorts:{tr:[0.082,0.086,0.09],sh:0.74,shoe:'skate',socks:1},mini:{sk:0.92,fl:0.03,pleat:1,shoe:'boot'},skirt:{sk:1.4,fl:0.045,shoe:'doc'}};
const SKL2=[0.062,0.055,0.045,0.045,0.036];
const SHOE2={snk:{r:0.049,so:0.018},chunk:{r:0.056,so:0.026},skate:{r:0.05,so:0.016},plat:{r:0.053,so:0.03},boot:{r:0.052,so:0.022,sf:0.15,sr:0.05},doc:{r:0.05,so:0.02,sf:0.075,sr:0.047}};
/* a tube with a square end: round segments through the points, the last cut flat across (r1: how wide it is there) */
function tubeQ(q,pts,rs){const n=pts.length-1,a=pts[n-1],b=pts[n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);limb(q,pts.slice(0,n),rs);if(l<rs[n]*0.7){cap(q,a,rs[n-1],b,rs[n]*0.9);return q;}/* (coming straight at us: round) */
  const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,r0=rs[n-1],r1=rs[n],m=0.012;return poly(q,[[a[0]-uy*r0,a[1]+ux*r0],[b[0]-uy*r1,b[1]+ux*r1],[b[0]-uy*r1*0.5+ux*m,b[1]+ux*r1*0.5+uy*m],[b[0]+uy*r1*0.5+ux*m,b[1]-ux*r1*0.5+uy*m],[b[0]+uy*r1,b[1]-ux*r1],[a[0]+uy*r0,a[1]-ux*r0]]);}
/* the cloth over the waist and both legs: k along them (1 the knee), fl how much wider at the hem */
function drapeQ(J,P,T,hw,k,fl,y0,w0){const pts=[],at=(c,r,n=10)=>{for(let i=0;i<n;i++)pts.push([c[0]+r*cs(i/n*TAU),c[1]+r*sn(i/n*TAU)]);};
  const a=P(add(J.pel,T([0,y0,0]))),w=hw(...w0),u=P(T([0,1,0])),l=Math.hypot(u[0],u[1])||1;pts.push([a[0]-u[1]/l*w,a[1]+u[0]/l*w],[a[0]+u[1]/l*w,a[1]-u[0]/l*w]);at(P(J.pel),hw(0.115,0.092));
  let lo=1e9,x0=1e9,x1=-1e9;for(const sd of ['L','R']){const h=J['hip'+sd],n=J['kn'+sd],an=J['an'+sd],e=P(k<=1?mix(h,n,k):mix(n,an,k-1));at(P(mix(h,n,Math.min(1,k)*0.55)),0.078);if(k>1)at(P(n),0.072);lo=Math.min(lo,e[1]);x0=Math.min(x0,e[0]-0.07-fl);x1=Math.max(x1,e[0]+0.07+fl);
    pts.push([e[0]-0.07-fl,e[1]],[e[0]+0.07+fl,e[1]]);}
  pts.push([(x0+x1)/2,lo-0.014],[x0*0.75+x1*0.25,lo-0.01],[x0*0.25+x1*0.75,lo-0.01]);const q=NP();blob(q,hull(pts),0.35);return {q,lo,x0,x1,a,w};}
function drawBody2(J,th,o){const c=cs(th),s=sn(th),LAP=c>0.5&&satJ(J)?(c-0.5)*2:0;if(LAP)J={...J,knL:add(J.knL,[0.012*LAP,-0.06*LAP,0]),knR:add(J.knR,[-0.012*LAP,-0.06*LAP,0])};
  const P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],T=J.T,hw=(w,d)=>Math.sqrt((w*c)**2+(d*s)**2),kz=Math.max(-0.02,(Z(J.knL)+Z(J.knR))/2-Z(J.pel)-0.22),zB=kz-0.01;
  const near=Z(J.knL)+Z(J.anL)>=Z(J.knR)+Z(J.anR)?'L':'R',far=near==='L'?'R':'L',pc=P(J.pel),up2=(()=>{const a=P(add(J.pel,T([0,1,0]))),d=[a[0]-pc[0],a[1]-pc[1]],l=Math.hypot(d[0],d[1])||1;return [d[0]/l,d[1]/l];})();
  const side=Math.abs(c)<0.3,fr=c>0.3,bk=c<-0.3;
  if(o.lay==='bot'){/* ================= shoes, legs (far, then near over it), trousers or a skirt */
    const bg=BG2[o.bot||'slim'],sh=SHOE2[bg.shoe],bare=!bg.tr||bg.sh;
    /* (two legs that stand together, from the side: one is drawn, not a black sliver of the other behind it) */
    const one=side&&['kn','an','toe'].every(k=>Math.hypot(P(J[k+'L'])[0]-P(J[k+'R'])[0],J[k+'L'][1]-J[k+'R'][1])<0.06);
    const shoe=sd=>{const e=sd==='L'?1:-1,an=J['an'+sd],to=add(J['toe'+sd],[e*0.012,0,0]),f=nrm(sub3(to,an)),hl=add(an,add([0,-0.047,0],mul([0,f[1]+0.5,f[2]],-0.01))),tp=add(to,[0,0.003,-0.012]);
      const mk=dy=>{const q=NP(),a=P(hl),b=P(tp);a[1]+=dy;b[1]+=dy;cap(q,a,sh.r,b,sh.r);if(sh.sf){const g=P(mix(an,J['kn'+sd],sh.sf/LN.sn));g[1]+=dy;tubeQ(q,[a,g],[sh.r,sh.sr]);}else{const g=P(add(an,[0,-0.018,-0.004]));g[1]+=dy;cap(q,a,sh.r,g,sh.r*0.82);}return q;};
      const q=mk(0);part(q,SHO,{sh:0.45});sub(q,5);sub(mk(sh.so),SHO,q);
      if(!sh.sf&&Math.abs(c)<0.8){const l=NP(),a=P(mix(hl,tp,0.5)),r=sh.r;for(const d of [-0.012,0.012])seg2(l,[a[0]+d-0.008*s,a[1]+r*0.95],[a[0]+d-0.018*s,a[1]+r*0.45]);g2clip(q,()=>inkL(l,D.ink*0.45));}};
    const leg=sd=>{const h=J['hip'+sd],k=J['kn'+sd],a=J['an'+sd];if(bare)return limb(NP(),[h,mix(h,k,0.5),k,mix(k,a,0.4),a].map(P),SKL2);
      const f=mix(k,a,1-bg.hem/LN.sn);return tubeQ(NP(),[h,mix(h,k,0.5),k,mix(k,a,0.45),f].map(P),bg.tr);};
    const socks=(sd,q)=>{if(!bg.socks)return;const a=J['an'+sd],k=J['kn'+sd];sub(limb(NP(),[P(mix(a,k,0.2)),P(add(a,[0,-0.03,0]))],[0.052,0.052]),5,q);};
    const hipsQ=q=>{const r0=(bg.tr||SKL2)[0];cap(q,P(J.hipL),r0,P(J.hipR),r0);cap(q,pc,hw(0.118,0.088),P(add(J.pel,T([0,0.07,0]))),hw(0.112,0.084));return q;};
    if(o.under)L.push([-9,()=>prop(o.under,J,P,Z,0)]);if(o.prop==='board')L.push([-9,()=>prop('board',J,P,Z,0)]);
    const kf=kz-0.03,kn=kz-0.012,wide=bg.hem<0.03;
    const line=()=>{if(!(Math.abs(c)>0.6))return;const l=NP();seg2(l,P(add(J.pel,T([0,0.03,0.1]))),P(add(J.pel,T([0,-0.08,0.1]))));return l;};
    const legs=[];if(!one)legs.push([kf,far]);legs.push([kn,near]);
    for(const [z,sd] of legs){const nr=sd===near;
      if(bare)L.push([z,()=>{const q=leg(sd);part(q,bg.sh?SKN:LEG,{sh:0.6});socks(sd,q);}]);
      else if(LAP&&!nr){}else L.push([z,()=>{const q=nr?hipsQ(leg(sd)):leg(sd);if(LAP)q.addPath(leg(far));/* (a lap seen from in front: both legs one shape) */part(q,LEG,{sh:0.7});if(nr){const all=NP();all.addPath(q);all.addPath(leg(far));sub(halfP(pc,up2,0.035,1),HIP,all);const l=line();if(l)g2clip(all,()=>inkL(l,D.ink*0.45));}if(bg.cargo&&!bk&&Math.abs(s)>0.45&&nr)cargo(sd,q);}]);
      /* (a wide hem falls over the shoe, a narrow one sits on it) */L.push([z+(wide?-0.004:0.003),()=>shoe(sd)]);}
    if(bg.sh)L.push([kn+0.006,()=>{const m=t=>tubeQ(NP(),[J['hip'+t],mix(J['hip'+t],J['kn'+t],bg.sh*0.5),mix(J['hip'+t],J['kn'+t],bg.sh)].map(P),bg.tr);
      if(!one)part(m(far),LEG,{sh:0.7});const q=hipsQ(m(near));part(q,LEG,{sh:0.8});const all=NP();all.addPath(q);if(!one)all.addPath(m(far));sub(halfP(pc,up2,0.035,1),HIP,all);const l=line();if(l)g2clip(all,()=>inkL(l,D.ink*0.45));}]);
    if(bg.sk)L.push([kn+0.008,()=>{const d=drapeQ(J,P,T,hw,bg.sk,bg.fl,0.08,[0.104,0.08]);part(d.q,HIP,{sh:1.2});const l=NP(),n=bg.pleat?[-0.62,-0.22,0.22,0.62]:[-0.4,0.3];
        if(!LAP)for(const f of n){const x=(d.x0+d.x1)/2+f*(d.x1-d.x0)/2,xt=d.a[0]+f*d.w,y=d.lo-0.02,h=bg.pleat?0.62:0.36;seg2(l,[x,y],[x+(xt-x)*h,y+(d.a[1]-y)*h]);}g2clip(d.q,()=>inkL(l,D.ink*0.42));}]);
    function cargo(sd,q){const h=J['hip'+sd],k=J['kn'+sd],m=P(mix(h,k,0.62)),d=P(mix(h,k,0.72)),dx=d[0]-m[0],dy=d[1]-m[1],dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl,nx=-uy,ny=ux,a=0.036,b=0.04;
      const pk=NP();poly(pk,[[m[0]-nx*a-ux*b,m[1]-ny*a-uy*b],[m[0]+nx*a-ux*b,m[1]+ny*a-uy*b],[m[0]+nx*a+ux*b,m[1]+ny*a+uy*b],[m[0]-nx*a+ux*b,m[1]-ny*a+uy*b]]);const fl=NP();seg2(fl,[m[0]-nx*a-ux*b*0.4,m[1]-ny*a-uy*b*0.4],[m[0]+nx*a-ux*b*0.4,m[1]+ny*a-uy*b*0.4]);g2clip(q,()=>{inkL(pk,D.ink*0.45);inkL(fl,D.ink*0.4);});}
    if(LAP&&bg.tr)for(const [sd,z] of [[far,0.0042],[near,0.0002]])L.push([(sd===far?kf:kn)+z,()=>{const k=P(J['kn'+sd]),r=(bg.sh?SKL2[2]+0.006:bg.tr[2])+0.004,l=NP();for(let i=0;i<=8;i++){const a=PI*(0.12+i/8*0.76),x=k[0]+cs(a)*r,y=k[1]+sn(a)*r*0.95;i?l.lineTo(x,y):l.moveTo(x,y);}inkL(l,D.ink*0.5);}]);/* (a round knee toward us) */
    L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();return;}
  /* ================= the top: neck, torso (a hood, a collar, a coat's lapels and tails), arms with their hands, what's held */
  const tg=TG2[o.top||'tee'],dep=sd=>(J['hip'+sd][1]-J['kn'+sd][1])/LN.th,st=SM(0.42,0.86,Math.max(dep('L'),dep('R'))),hy=-0.062+(tg.hy+0.062)*st,U=y=>P(add(J.pel,T([0,y,0]))),N=(x,y,z)=>P(add(J.nb,T([x,y,z])));
  const nY=LN.nbY,sY=LN.shY,lv=[[nY+0.012,[0.046,0.042]],[sY+0.032,tg.sh],[sY-0.045,tg.ch],[0.09,tg.mi],[hy+0.05,tg.he],[hy+0.012,tg.he]];
  const torsoQ=()=>{const A=[],B=[];for(const [y,w] of lv){const p=U(y),h=hw(...w);A.push([p[0]-up2[1]*h,p[1]+up2[0]*h]);B.push([p[0]+up2[1]*h,p[1]-up2[0]*h]);}
    const b=U(hy),h=hw(...tg.he)*0.8,m=U(hy-0.012);const q=NP();blob(q,[...A,[b[0]-up2[1]*h,b[1]+up2[0]*h],m,[b[0]+up2[1]*h,b[1]-up2[0]*h],...B.reverse()],0.8);return q;};
  let tail=null;if(tg.tails)tail=drapeQ(J,P,T,hw,tg.tails,0.022,0.06,tg.mi);
  const bodyQ=()=>{const q=torsoQ();if(tail&&!satJ(J))q.addPath(tail.q);return q;},T_=(z,fn)=>L.push([z,fn]);
  /* the neck, in the head's shade */
  T_(-0.3,()=>{const q=NP();if(o.front){/* (the head is behind this picture: the neck stops short, open at the top, where the head's own goes on) */const a=P(add(J.nb,[0,-0.06,0])),b=P(add(J.nb,[0,0.05,0]));poly(q,[[a[0]-0.047,a[1]],[a[0]+0.047,a[1]],[b[0]+0.043,b[1]],[b[0]-0.043,b[1]]]);partX(q,SKN,{sh:0},circ(NP(),[b[0],b[1]+0.05],0.075),BIG());return q;}
    cap(q,P(add(J.nb,[0,-0.06,0])),0.047,P(add(J.nb,[0,0.075,0])),0.043);part(q,SKN,{sh:0});const g=G[2];g.save();g.clip(q);g.fillStyle='#0f0';const y=J.nb[1]+0.022;g.fillRect(-9,y,18,9);g.restore();return q;});
  if(tg.hood){/* the hood down the back: a soft pouch, seen whole from behind, its fold behind the neck from the side and in front */
    const hc=add(J.nb,T([0,-0.03,-0.062]));T_(bk?0.004:Z(hc)-Z(J.pel)-0.002,()=>{const q=NP(),pts=[];for(let i=0;i<12;i++){const a=i/12*TAU;pts.push(P(add(hc,T([cs(a)*0.092,sn(a)*0.062-(sn(a)<-0.5?0.03:0),-0.022*sn(a)]))));}blob(q,hull(pts),0.7);part(q,TOP,{sh:0.8});
      if(bk){const l=NP(),a=P(add(hc,T([-0.052,0.03,-0.03]))),b=P(add(hc,T([0,-0.03,-0.03]))),d=P(add(hc,T([0.052,0.03,-0.03])));l.moveTo(a[0],a[1]);l.quadraticCurveTo(b[0],b[1],d[0],d[1]);g2clip(q,()=>inkL(l,D.ink*0.45));}return q;});}
  T_(0,()=>{const q=bodyQ();part(q,TOP,{sh:1.25});if(!tail)sub(halfP(pc,up2,Math.max(hy+0.055,-0.06),-1),2,q);
    if(tg.quilt){const l=NP();for(const y of [0.2,0.095,-0.01]){const a=U(y),w=0.2,m=U(y-0.022);l.moveTo(a[0]-up2[1]*w,a[1]+up2[0]*w);l.quadraticCurveTo(m[0],m[1],a[0]+up2[1]*w,a[1]-up2[0]*w);}
      if(fr)seg2(l,N(0,-0.03,0.09),U(hy-0.03).map((v,i)=>i?v:v+P([0,0,0.12])[0]));g2clip(q,()=>inkL(l,D.ink*0.42));}
    else if(tg.tails){/* a coat: lapels open on the layer under it, the edge down the front, buttons */
      if(fr){const v=NP(),lo=[0,-0.16,0.095];poly(v,[N(0.05,0.03,0.03),N(-0.05,0.03,0.03),N(...lo)]);sub(v,LAY,q);const e=NP(),b=tail&&!satJ(J)?[(tail.x0+tail.x1)/2+P([0,0,0.03])[0],tail.lo-0.05]:U(hy-0.04);seg2(e,N(0.056,0.02,0.03),N(...lo));e.lineTo(...N(-0.056,0.02,0.03));seg2(e,N(...lo),b);g2clip(q,()=>inkL(e,D.ink*0.55));
        for(const y of [-0.2,-0.265])inkF(circ(NP(),N(0.024,y,0.095),0.0072));}
      else if(bk){const e=NP();seg2(e,U(-0.06),tail?[(tail.x0+tail.x1)/2,tail.lo-0.05]:U(hy-0.04));g2clip(q,()=>inkL(e,D.ink*0.42));}}
    else if(!tg.hood){/* the neckline: the neck in a round collar, its rib the layer's */const e=(k,dy)=>{const v=NP();ell(v,N(0,0.012+dy,0.02),hw(0.06,0.05)*k,0.034*k);return v;};sub(e(1.12,0),LAY,q);if(!bk)sub(e(0.8,0.004),SKN,q);const r=e(1.12,0);g2clip(q,()=>inkL(r,D.ink*0.42));}
    if(tg.hood&&fr){const pk=NP(),z=0.12;poly(pk,[N(-0.078,-0.4-hy*0,z),N(0.078,-0.4,z),N(0.052,-0.29,z),N(-0.052,-0.29,z)]);if(st>0.6)g2clip(q,()=>inkL(pk,D.ink*0.42));}
    return q;});
  if(tail&&satJ(J))T_(Math.max(0.006,kz+0.006),()=>{part(tail.q,TOP,{sh:1.2});return tail.q;});
  if(tg.quilt)T_(0.002,()=>{const q=NP();cap(q,N(0,-0.002,0),hw(0.072,0.064),N(0,0.026,0),hw(0.064,0.056));part(q,TOP,{sh:0.5});return q;});
  if(tg.hood&&!bk)T_(0.002,()=>{/* the hood's collar, crossed over at the throat, the strings out of it */const q=NP();if(fr){limb(q,[N(-0.056,0.022,0.0),N(-0.034,-0.016,0.05),N(0.034,-0.016,0.05),N(0.056,0.022,0.0)],[0.026,0.03,0.03,0.026]);}else cap(q,N(0,0.012,-0.06),0.034,N(0,-0.028,0.05),0.026);part(q,TOP,{sh:0.4});
    if(fr){const l=NP();seg2(l,N(0.006,0.012,0.06),N(-0.006,-0.05,0.07));g2clip(q,()=>inkL(l,D.ink*0.42));for(const x of [-0.03,0.03]){const a=N(x,-0.058,0.075),b=N(x*1.1,-0.118,0.085),st2=NP();cap(st2,a,0.0045,b,0.0065);part(st2,LAY,{sh:0,ink:D.ink*0.34});}}return q;});
  const IN=o.inst?inst(o.inst,J,P,Z,c,s):[],gk=IN.gk,ax=P(add(J.pel,T([0,0.09,0])))[0];
  for(const sd of ['L','R']){const e=sd==='L'?1:-1,sh=J['sh'+sd],el=J['el'+sd],wr=J['wr'+sd],ha=J['ha'+sd],zs=Z(sh),m=(Z(el)+Z(wr))/2-zs;let k=zs+0.06+(m>0?1.2*m:0.35*m);if(gk!==undefined&&zs>-0.08)k=Math.max(k,gk+0.02);
    /* (from the side, the arm on the far side hanging behind the body: not drawn, only slivers of it showed) */
    if(Math.abs(c)<0.8&&zs<0&&!o.prop&&[el,wr,ha].every((p,i)=>Math.abs(P(p)[0]-ax)+(i<2?tg.ua[i+1]:0.034)<hw(...tg.mi)+(side?0.045:0.058)&&p[1]<sh[1]-0.02))continue;
    T_(k,()=>{const ua=tg.ua,d=nrm(sub3(ha,wr)),q=NP();limb(q,[P(sh),P(el),P(wr)],ua);if(!o.pockets){cap(q,P(add(wr,mul(d,0.012))),0.028,P(add(ha,mul(d,-0.004))),0.036);const f=nrm(add(T([-e*0.5,0,1]),mul(d,0.25)));cap(q,P(ha),0.017,P(add(add(ha,mul(d,0.004)),mul(f,0.033))),0.0145);}/* (a fist and its thumb) */
      if(k>0.02){const ball=circ(NP(),P(sh),ua[0]*1.75);partX(q,SKN,{sh:0.7},ball,torsoQ());}else part(q,SKN,{sh:0.7});
      const ms=mix(sh,el,0.62),rm=(ua[0]+ua[1])/2,cf=add(wr,mul(d,0.014));sub(tubeQ(NP(),[P(ms),P(el),P(cf)],[rm+0.004,ua[1]+0.004,ua[2]+0.006]),4,q);sub(limb(NP(),[P(add(sh,T([0,0.02,0]))),P(sh),P(ms)],[ua[0]+0.004,ua[0]+0.004,rm+0.004]),3,q);
      if(!o.pockets){const a=P(wr),b=P(cf),dx=b[0]-a[0],dy=b[1]-a[1],dl=Math.hypot(dx,dy);if(dl>0.005){const l=NP(),w=ua[2]+0.004;seg2(l,[b[0]-dy/dl*w,b[1]+dx/dl*w],[b[0]+dy/dl*w,b[1]-dx/dl*w]);g2clip(q,()=>inkL(l,D.ink*0.4));}}/* (the cuff) */
      if(tg.quilt){const l=NP();for(const [a,b,f] of [[sh,el,0.62],[el,wr,0.42]]){const m2=P(mix(a,b,f)),n2=P(mix(a,b,f+0.05)),dx=n2[0]-m2[0],dy=n2[1]-m2[1],dl=Math.hypot(dx,dy)||1;seg2(l,[m2[0]-dy/dl*0.1,m2[1]+dx/dl*0.1],[m2[0]+dy/dl*0.1,m2[1]-dx/dl*0.1]);}g2clip(q,()=>inkL(l,D.ink*0.4));}
      return q;});}
  if(o.prop==='bags2'){T_(Z(J.haR)+0.05,()=>{bagAt(J.haR,P,LAY);return null;});T_(Z(J.haL)+0.05,()=>{bagAt(J.haL,P,TOP);return null;});}
  else if(o.prop&&o.prop!=='umb'&&o.prop!=='board'){const h=o.prop==='phone2'?mix(J.haR,J.haL,0.5):J.haR,zk=PROPZ[o.prop];T_(zk?zk(J,Z,o.u||0):Z(h)+0.09,()=>{prop(o.prop,J,P,Z,o.u||0);return null;});}
  L.push(...IN);if(o.prop==='umb')T_(9,()=>{umbrella(J,P);return null;});
  L.sort((a,b)=>a[0]-b[0]);const F=G[3],out=[];for(const e of L)out.push([e[0],e[1]()]);
  /* the flag: painted in the same order, each part's pixels set to "the legs may come over me" where a bottom in front of it could be; sat down, from in front, only under the shirt's hem */
  if(F){const mb=maxBot(J,P,T,hw,pc,up2),LAPT=c>0.3&&satJ(J)?halfP(pc,up2,0.0,-1):null;F.lineWidth=2*D.ink;for(const [z,q] of out){if(!q||typeof q!=='object'||!(q instanceof Path2D))continue;
    F.fillStyle=F.strokeStyle='#000';F.fill(q);F.stroke(q);if(z<zB){F.save();F.clip(mb);if(LAPT)F.clip(LAPT);F.fillStyle=F.strokeStyle='#f00';F.fill(q);F.stroke(q);F.restore();}}}}
/* the most any bottom could cover (the widest legs, a flared hem, a midi skirt, a boot), an outline wider: where a flagged top gives way */
function maxBot(J,P,T,hw,pc,up2){const q=NP(),t=D.ink*1.2;
  if(!OLD){for(const sd of ['L','R']){const h=J['hip'+sd],k=J['kn'+sd],a=J['an'+sd],to=J['toe'+sd];limb(q,[h,mix(h,k,0.5),k,mix(k,a,0.4),a].map(P),[0.086+t,0.088+t,0.091+t,0.086+t,0.09+t]);cap(q,P(add(a,[0,-0.045,0])),0.058+t,P(add(to,[0,0.003,-0.012])),0.058+t);}
    cap(q,pc,hw(0.12,0.09)+t,P(add(J.pel,T([0,0.08,0]))),hw(0.112,0.086)+t);q.addPath(drapeQ(J,P,T,hw,1.4,0.045+t,0.08,[0.104+t,0.08+t]).q);return q;}
  for(const sd of ['L','R']){const h=J['hip'+sd],k=J['kn'+sd],a=J['an'+sd];limb(q,[h,mix(h,k,0.5),k,mix(k,a,0.35),a,add(a,[0,-0.045,0.01])].map(P),[0.1+t,0.097+t,0.093+t,0.096+t,0.112+t,0.112+t]);
    const to=J['toe'+sd];cap(q,P(add(a,[0,0.17,0])),0.056+t,P(add(to,[0,0.008,0])),0.066+t);}
  cap(q,P(J.hipL),0.1+t,P(J.hipR),0.1+t);cap(q,pc,hw(0.16,0.13),P(add(J.pel,T([0,0.06,0]))),hw(0.165,0.13));
  const kL=P(J.knL),kR=P(J.knR),wa=P(add(J.pel,T([0,0.08,0]))),ww=hw(0.15,0.112)+t,hy=Math.min(kL[1],kR[1])-0.1,lo=Math.min(kL[0],kR[0],pc[0]-ww)-0.1,hi=Math.max(kL[0],kR[0],pc[0]+ww)+0.1;
  poly(q,[[wa[0]-ww,wa[1]],[wa[0]+ww,wa[1]],[hi,hy],[lo,hy]]);return q;}
/* draw fn clipped to q on the colour canvases */
function g2clip(q,fn){if(PXP)return PXP.clip(q,fn);for(const g of G)if(g){g.save();g.clip(q);}fn();for(const g of G)if(g)g.restore();}
const CUPH=OLDQ_?0.075:0.055;
function prop(k,J,P,Z,u=0){const h=J.haR;if(LPROP[k])return LPROP[k](J,P,Z,u);
  if(k==='cup'){const q=NP();cap(q,P(add(h,[0,-0.035,0.01])),0.033,P(add(h,[0,CUPH,0.01])),0.04);part(q,LAY,{sh:0.5});const l=NP();const a=P(add(h,[0.04,CUPH+0.005,0.01])),b=P(add(h,[-0.04,CUPH+0.005,0.01]));l.moveTo(a[0],a[1]);l.lineTo(b[0],b[1]);inkL(l,D.ink*1.4);}
  else if(k==='phone'||k==='phone2'||k==='phoneUp'){const m=k==='phone2'?mix(J.haR,J.haL,0.5):h,q=NP(),a=P(add(m,[-0.035,-0.07,0.03])),b=P(add(m,[0.035,0.07,0.03]));
    poly(q,[[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]]].map(p=>[p[0],p[1]]));inkF(q);}
  else if(k==='bag'){const t=add(h,[0,-0.02,0]),q=NP(),pts=[];for(const x of [-0.04,0.04])for(const z of [-0.16,0.16])for(const y of [-0.04,-0.36])pts.push(P(add(t,[x,y,z])));
    blob(q,hull(pts),0.3);part(q,LAY,{sh:1.2});const st=NP(),a=P(add(t,[0,-0.06,-0.1])),b=P(h),d=P(add(t,[0,-0.06,0.1]));st.moveTo(a[0],a[1]);st.lineTo(b[0],b[1]);st.lineTo(d[0],d[1]);inkL(st,D.ink*0.9);}}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
  for(const p of P){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}
  up.pop();lo.pop();return lo.concat(up);}
/* (2026-12-01) the small acts' things in hand, drawn into the picture like the cup (their colour the layer's: npclife.js sets it per act) */
const box8=(o,ax,ay,az)=>{const r=[];for(const a of [-1,1])for(const b of [-1,1])for(const e of [-1,1])r.push(add(add(add(o,mul(ax,a)),mul(ay,b)),mul(az,e)));return r;};
const solid=(P,pts,role,o)=>{const q=NP();poly(q,hull(pts.map(P)));if(role<0)inkF(q);else part(q,role,o);return q;};
const line3=(P,a,b,w)=>{const q=NP(),A2=P(a),B2=P(b);q.moveTo(A2[0],A2[1]);q.lineTo(B2[0],B2[1]);inkL(q,w||D.ink);};
const tube=(P,a,b,r,role)=>{const q=NP();cap(q,P(a),r,P(b),r);part(q,role,{sh:0.4});};
const ring3=(P,c,r,n=18)=>{const q=NP();for(let i=0;i<=n;i++){const a=i/n*TAU,p=P(add(c,[0,r*sn(a),r*cs(a)]));i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]);}inkL(q,D.ink*2.2);};
const ROPE=(J,u)=>{const a=u*TAU,m=mix(J.haR,J.haL,0.5);return [add(m,[0,0,0]),[m[0],Math.max(0.02,J.pel[1]+0.15+1.0*cs(a)),m[2]+0.38*sn(a)]];};
const PROPZ={board:()=>-9,bike:(J,Z)=>Z([-0.55,0.5,0]),easel:(J,Z)=>Z([0,1,0.85]),rope:(J,Z,u)=>Z(ROPE(J,u)[1]),rod:(J,Z)=>Z(add(J.pel,[0,0.8,1])),chess:(J,Z)=>Z(add(J.pel,[0,0.1,0.45])),
  broom:(J,Z)=>Z([J.haR[0]*0.5,0.05,0.62])+0.05,shovel:(J,Z)=>Z([0,0.05,0.7])+0.05,map:(J,Z)=>Z(mix(J.haR,J.haL,0.5))+0.1,box:(J,Z)=>Z(mix(J.haR,J.haL,0.5))+0.15,
  /* (2026-12-21) a pizza box on both hands, a sandwich board under the arm or stood out in front */
  pizza:(J,Z)=>Z(mix(J.haR,J.haL,0.5))+0.15,aboard:(J,Z)=>Z(J.haR)+0.04,aboardS:(J,Z)=>Z([0,0.45,0.5])};
/* (2026-12-21) a shopping bag from a hand (paper, a little shorter than the tote) */
function bagAt(h,P,role){const q=NP(),pts=[];for(const x of [-0.05,0.05])for(const z of [-0.13,0.13])for(const y of [-0.07,-0.36])pts.push(P(add(h,[x,y,z])));
  blob(q,hull(pts),0.2);part(q,role,{sh:1});const st=NP(),a=P(add(h,[0,-0.08,-0.07])),b=P(h),d=P(add(h,[0,-0.08,0.07]));st.moveTo(a[0],a[1]);st.lineTo(b[0],b[1]);st.lineTo(d[0],d[1]);inkL(st,D.ink*0.9);}
const LPROP={
  /* (2026-12-21) an ice cream (the cone the skin's warm tone, the scoop the layer's), a pizza box, a sandwich board carried at the side and
     one stood out on the street (two black panels, the chalk face the layer's) */
  cone:(J,P)=>{const h=J.haR,t=add(h,[0,0.05,0.02]),q=NP();poly(q,[P(add(h,[0,-0.05,0.02])),P(add(t,[0.032,0,0])),P(add(t,[-0.032,0,0]))]);part(q,SKN,{sh:0.5});const s=NP();circ(s,P(add(t,[0,0.03,0])),0.036);part(s,LAY,{sh:0.6});},
  pizza:(J,P)=>{const m=add(mix(J.haR,J.haL,0.5),[0,0.035,0.02]);solid(P,box8(m,[0.21,0,0],[0,0.03,0],[0,0,0.21]),LAY,{sh:0.3});line3(P,add(m,[-0.21,0.03,0.21]),add(m,[0.21,0.03,0.21]),D.ink*0.7);},
  aboard:(J,P)=>{const x=J.haR[0]-0.06,z=J.haR[2];solid(P,box8([x,0.62,z],[0.02,0,0],[0,0.4,0],[0,0,0.3]),-1);solid(P,box8([x,0.64,z],[0.024,0,0],[0,0.31,0],[0,0,0.23]),LAY,{sh:0.4,ink:0});},
  aboardS:(J,P)=>{solid(P,[[0.27,0,0.32],[-0.27,0,0.32],[-0.27,0.86,0.5],[0.27,0.86,0.5]],-1);solid(P,[[0.27,0,0.68],[-0.27,0,0.68],[-0.27,0.86,0.5],[0.27,0.86,0.5]],-1);
    solid(P,[[0.21,0.1,0.665],[-0.21,0.1,0.665],[-0.21,0.78,0.52],[0.21,0.78,0.52]],LAY,{sh:0.3,ink:0});},
  cam:(J,P)=>{const m=add(mix(J.haR,J.haL,0.5),[0,0.01,0.035]);solid(P,box8(m,[0.07,0,0],[0,0.045,0],[0,0,0.03]),-1);const l=NP();circ(l,P(add(m,[0,0,0.04])),0.02);part(l,LAY,{sh:0});},
  binoc:(J,P)=>{const m=add(mix(J.haR,J.haL,0.5),[0,0.02,0.05]);for(const x of [-0.035,0.035]){const q=NP();cap(q,P(add(m,[x,0,-0.04])),0.022,P(add(m,[x,0,0.06])),0.026);inkF(q);}},
  map:(J,P)=>{const L2=J.haL,R2=J.haR,q=solid(P,[add(L2,[0.04,0.17,-0.05]),add(R2,[-0.04,0.17,-0.05]),add(R2,[-0.04,-0.1,0.06]),add(L2,[0.04,-0.1,0.06])],LAY,{sh:0.6});
    const m=mix(L2,R2,0.5);line3(P,add(m,[0,0.17,-0.05]),add(m,[0,-0.1,0.06]),D.ink*0.6);line3(P,mix(add(L2,[0.04,0.04,0]),add(R2,[-0.04,0.04,0]),0),add(R2,[-0.04,0.04,0]),D.ink*0.5);},
  map1:(J,P)=>{const L2=J.haL;solid(P,[add(L2,[0.03,0.15,-0.03]),add(L2,[-0.22,0.15,-0.03]),add(L2,[-0.22,-0.08,0.05]),add(L2,[0.03,-0.08,0.05])],LAY,{sh:0.6});line3(P,add(L2,[-0.1,0.15,-0.03]),add(L2,[-0.1,-0.08,0.05]),D.ink*0.6);},
  pad:(J,P)=>{const m=add(mix(J.haR,J.haL,0.5),[0,-0.02,0.03]);solid(P,box8(m,[0.11,0,0],[0,0.05,-0.03],[0,0.01,0.06]),LAY,{sh:0.4});},
  knit:(J,P)=>{const m=add(mix(J.haR,J.haL,0.5),[0,-0.03,0.02]);const q=NP();ell(q,P(m),0.07,0.05);part(q,LAY,{sh:0.8});line3(P,add(J.haR,[0,0.06,0.02]),add(J.haR,[0.03,-0.04,0]),D.ink*0.8);line3(P,add(J.haL,[0,0.06,0.02]),add(J.haL,[-0.03,-0.04,0]),D.ink*0.8);},
  bite:(J,P)=>{const q=NP();ell(q,P(add(J.haR,[0,0.025,0.02])),0.05,0.03);part(q,LAY,{sh:0.6});},
  ball:(J,P)=>{const q=NP();circ(q,P(add(J.haR,[0,0.03,0.02])),0.038);part(q,LAY,{sh:0.6});},
  rag:(J,P)=>{const q=NP();blob(q,[[-0.05,0],[0.04,0.03],[0.05,-0.04],[-0.02,-0.06]].map(p=>{const c=P(J.haR);return [c[0]+p[0],c[1]+p[1]];}));part(q,LAY,{sh:0.4});},
  bike:(J,P)=>{const X=-0.55,rw=0.33,A2=[X,rw,-0.52],F2=[X,rw,0.52],BB=[X,0.3,-0.02],SE=[X,0.86,-0.2],HT=[X,0.9,0.4];
    ring3(P,A2,rw);ring3(P,F2,rw);for(const [a,b] of [[A2,BB],[BB,SE],[SE,A2],[BB,HT],[SE,HT],[HT,F2]])tube(P,a,b,0.018,LAY);
    const s=NP();cap(s,P(add(SE,[0,0.04,-0.05])),0.03,P(add(SE,[0,0.04,0.07])),0.03);inkF(s);line3(P,add(HT,[0.18,0.12,0]),add(HT,[-0.18,0.12,0]),D.ink*2);},
  easel:(J,P)=>{const T2=[0,1.72,0.82];for(const f of [[0.36,0,0.95],[-0.36,0,0.95],[0,0,0.5]])line3(P,T2,f,D.ink*1.8);
    solid(P,[[0.32,0.92,0.8],[-0.32,0.92,0.8],[-0.32,1.46,0.76],[0.32,1.46,0.76]],LAY,{sh:0.3});line3(P,[0.38,0.9,0.81],[-0.38,0.9,0.81],D.ink*2);},
  rope:(J,P,Z,u)=>{const [m,ap]=ROPE(J,u),q=NP(),a=P(J.haR),b=P(ap),c=P(J.haL),cx=2*b[0]-(a[0]+c[0])/2,cy=2*b[1]-(a[1]+c[1])/2;q.moveTo(a[0],a[1]);q.quadraticCurveTo(cx,cy,c[0],c[1]);inkL(q,D.ink*1.3);},
  board:(J,P)=>{const y=Math.min(J.anL[1],J.anR[1])-0.075,m=[0,y,0];solid(P,box8(m,[0.1,0,0],[0,0.014,0],[0,0,0.4]),LAY,{sh:0.5});for(const z of [-0.27,0.27])for(const x of [-0.07,0.07]){const q=NP();circ(q,P([x,y-0.04,z]),0.03);inkF(q);}},
  rod:(J,P)=>{const tip=add(J.pel,[0,1.5,1.9]),bt=add(J.haR,mul(nrm(sub3(J.haR,tip)),0.25));line3(P,bt,tip,D.ink*1.6);line3(P,tip,add(J.pel,[0,J.pel[1]>0.5?-0.75:-0.3,2.1]),D.ink*0.45);},
  broom:(J,P)=>{const g=[J.haR[0]*0.5,0.06,0.62],top=add(J.haL,mul(nrm(sub3(J.haL,g)),0.1));line3(P,top,g,D.ink*1.6);solid(P,box8(g,[0.16,0,0],[0,0.05,0],[0,0,0.03]),LAY,{sh:0.8});},
  shovel:(J,P)=>{const g=[0,0.05,0.7],top=add(J.haL,mul(nrm(sub3(J.haL,g)),0.1));line3(P,top,g,D.ink*1.6);solid(P,box8(add(g,[0,0.02,0.08]),[0.18,0,0],[0,0.012,0],[0,0.02,0.14]),LAY,{sh:0.6});},
  flowers:(J,P)=>{const h=J.haR,q=NP();poly(q,[P(add(h,[0,-0.06,0])),P(add(h,[0.08,0.18,0.03])),P(add(h,[-0.08,0.18,0.03]))]);part(q,LAY,{sh:0.3});
    for(const [x,y] of [[-0.05,0.22],[0.0,0.25],[0.05,0.21],[-0.02,0.19],[0.035,0.18]]){const f=NP();circ(f,P(add(h,[x,y,0.03])),0.03);part(f,TOP,{sh:0.4});}},
  tray:(J,P)=>{const m=add(J.haR,[0,0.035,0.04]);solid(P,box8(m,[0.17,0,0],[0,0.008,0],[0,0,0.17]),LAY,{sh:0.3});const c=NP();cap(c,P(add(m,[0.04,0.02,0])),0.025,P(add(m,[0.04,0.09,0])),0.03);inkF(c);},
  box:(J,P)=>{const m=add(mix(J.haR,J.haL,0.5),[0,0.04,0.1]);solid(P,box8(m,[0.19,0,0],[0,0.15,0],[0,0,0.14]),LAY,{sh:1});line3(P,add(m,[-0.19,0.15,0]),add(m,[0.19,0.15,0]),D.ink*0.8);},
  cards:(J,P)=>{const m=add(J.haL,[0,0.05,0.02]);for(const a of [-0.35,0,0.35]){const q=NP(),c=P(m),w=0.03,h=0.05,ca=cs(a),sa=sn(a);poly(q,[[-w,0],[w,0],[w,h*2],[-w,h*2]].map(([x,y])=>[c[0]+x*ca-y*sa,c[1]+x*sa+y*ca]));part(q,LAY,{sh:0});}},
  stool:(J,P)=>{const c=[J.pel[0],J.pel[1]-0.13,J.pel[2]];for(const [x,z] of [[0.13,0.11],[-0.13,0.11],[0.13,-0.11],[-0.13,-0.11]])line3(P,[c[0]+x,c[1],c[2]+z],[c[0]+x*1.15,0,c[2]+z*1.15],D.ink*1.5);solid(P,box8(c,[0.16,0,0],[0,0.02,0],[0,0,0.14]),SHO,{sh:0.5});},
  chess:(J,P,Z,u)=>{const c=add(J.pel,[0,0.12,0.45]),top=c[1];for(const [x,z] of [[0.14,-0.14],[-0.14,-0.14],[0.14,0.14],[-0.14,0.14]])line3(P,[c[0]+x,top,c[2]+z],[c[0]+x,0,c[2]+z],D.ink*1.4);
    solid(P,box8(c,[0.19,0,0],[0,0.018,0],[0,0,0.19]),LAY,{sh:0.5});for(const [x,z] of [[-0.08,-0.1],[0.05,-0.08],[-0.02,0.09],[0.1,0.06],[0.12,-0.12]]){const q=NP();cap(q,P([c[0]+x,top+0.02,c[2]+z]),0.012,P([c[0]+x,top+0.055,c[2]+z]),0.009);inkF(q);}},
};
/* the umbrella: a shaft up from the hand beside the head, a scalloped dome over it */
function umbrella(J,P){const h=J.haR,top=[h[0]*0.6,2.02,h[2]*0.6],a=P(h),b=P(top),cx=b[0],q=NP(),rx=0.5,ry=0.2,y0=1.92;
  const s=NP();s.moveTo(a[0],a[1]);s.lineTo(b[0],b[1]+0.05);inkL(s,D.ink*1.6);
  const pts=[];for(let i=0;i<=16;i++){const t=PI-i/16*PI;pts.push([cx+cs(t)*rx,y0+sn(t)*ry]);}q.moveTo(pts[0][0],pts[0][1]);for(const p of pts)q.lineTo(p[0],p[1]);
  for(let i=4;i>0;i--){const x1=cx+rx-(4-i)*rx/2,x0=x1-rx/2;q.quadraticCurveTo((x0+x1)/2,y0+0.06,x0,y0);}q.closePath();part(q,LAY,{sh:1.5});
  const r=NP();for(const x of [-0.25,0,0.25]){r.moveTo(cx,y0+ry);r.lineTo(cx+x*1.0,y0+0.01);}inkL(r,D.ink*0.7);
  const tip=NP();cap(tip,[cx,y0+ry],0.008,[cx,y0+ry+0.05],0.006);inkF(tip);}
/* the instruments: flat shapes in their own plane (x along the neck, y across, z out of the top), set from the hands as
   performers.js sets the 3D ones, and drawn into the picture */
const circW=(c,r)=>x=>{const d=r*r-(x-c)*(x-c);return d>0?Math.sqrt(d):0;};
const GTRW=x=>Math.max(circW(-0.17,0.19)(x),circW(0.08,0.142)(x),x>-0.1&&x<0.04?0.118:0),VLNW=x=>Math.max(circW(0.09,0.102)(x),circW(0.272,0.082)(x),x>0.15&&x<0.22?0.056:0);
const outl=(x0,x1,w,n=24)=>{const P=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;P.push([x,Math.max(0.002,w(x))]);}for(let i=n;i>=0;i--){const x=x0+(x1-x0)*i/n;P.push([x,-Math.max(0.002,w(x))]);}return P;};
const ELEC=[[-0.3,0],[-0.29,0.12],[-0.22,0.178],[-0.12,0.168],[-0.04,0.118],[0.06,0.138],[0.15,0.18],[0.13,0.1],[0.07,0.064],[0.07,-0.064],[0.11,-0.1],[0.09,-0.142],[0,-0.15],[-0.1,-0.17],[-0.22,-0.178],[-0.29,-0.12]];
function inst(k,J,P,Z,c,s){const F=[0,0,1],Lx=[1,0,0],U=[0,1,0],R=J.haR,L=J.haL,out=[];
  const fr=(o,x,zr)=>{const X=nrm(x),Zz=nrm(sub3(zr,mul(X,dot(zr,X)))),Y=crs(Zz,X);return (u,v,w=0)=>add(o,add(add(mul(X,u),mul(Y,v)),mul(Zz,w)));};
  const shape=(f,pts,r,o)=>{const q=NP();poly(q,pts.map(p=>P(f(p[0],p[1]))));part(q,r,o);return q;};
  const rect=(f,x0,x1,y0,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  const ring=(f,cx,r,n=14)=>{const q=NP(),pts=[];for(let i=0;i<n;i++){const a=i/n*TAU;pts.push(P(f(cx+cs(a)*r,sn(a)*r)));}poly(q,pts);return q;};
  const zc=p=>Z(p);
  /* (2026-11-30: a guitar or bass hangs from the body, set from where the hands are on average over the clip, so it stays still while
     the strumming hand moves over the soundhole and the fretting hand shifts on the neck; it was set from the hands each frame and
     swung with the strum) */
  if(k==='gtr'||k==='egtr'||k==='bass'||k==='hofner'){const lefty=k==='hofner',gR=J.gR||R,gL=J.gL||L,[pk,fr2]=lefty?[gL,gR]:[gR,gL],nk=sub3(fr2,pk);let o=add(add(pk,mul(F,-0.035)),mul(nk,k==='gtr'?-0.04:-0.02));if(lefty)o=add(o,mul(nrm(nk),-0.38));
    const f=fr(o,nk,F),zz=zc(o)+0.05;out.gk=zz;out.push([zz,()=>{
      if(k==='gtr'){shape(f,outl(-0.36,0.222,GTRW),LAY,{sh:1.2});inkF(ring(f,0,0.045));shape(f,rect(f,0.2,0.66,-0.026,0.026),SHO,{sh:0});shape(f,rect(f,0.65,0.82,-0.036,0.036),SHO,{sh:0});}
      else if(k==='hofner'){const sc=2.1;shape(f,outl(0,0.356,VLNW).map(p=>[p[0]*sc-0.36,p[1]*sc]),LAY,{sh:1.2});shape(f,rect(f,0.38,0.95,-0.024,0.024),SHO,{sh:0});}
      else{const kk=k==='bass'?1:0.86,nl=k==='bass'?0.86:0.6;shape(f,ELEC.map(p=>[p[0]*kk,p[1]*kk]),LAY,{sh:1.2});
        shape(f,rect(f,0.07*kk,0.07*kk+nl,-0.023,0.023),SHO,{sh:0});shape(f,rect(f,0.07*kk+nl,0.07*kk+nl+0.18,-0.03,0.04),SHO,{sh:0});}
      const st=NP();for(const y of [-0.012,0,0.012]){const a=P(f(-0.17,y)),b=P(f(0.8,y));st.moveTo(a[0],a[1]);st.lineTo(b[0],b[1]);}inkL(st,D.ink*0.35);}]);}
  else if(k==='violin'){const ch=OLD?add(add(mix(J.nb,J.head,0.35),mul(F,0.07)),mul(Lx,0.06)):add(J.chn,[0.05,-0.02,0.03]),x=sub3(L,ch),f=fr(ch,x,add(U,mul(Lx,-0.55)));
    out.push([zc(ch)+0.08,()=>{shape(f,outl(0,0.356,VLNW),LAY,{sh:1});shape(f,rect(f,0.3,0.58,-0.013,0.013),SHO,{sh:0});}]);
    const br=add(add(ch,mul(nrm(x),0.15)),mul(U,0.03)),bd=nrm(sub3(br,R)),bt=add(R,mul(bd,0.74));out.push([zc(mix(R,bt,0.5))+0.12,()=>{const q=NP(),a=P(R),b=P(bt);q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);inkL(q,D.ink*1.2);}]);}
  else if(k==='accordion'){const cx=sub3(L,R),w=len(cx),d=nrm(cx),mid=add(mix(L,R,0.5),mul(F,0.02)),box=(o,hx,hy,hz)=>{const pts=[];for(const a of [-1,1])for(const b of [-1,1])for(const e of [-1,1])pts.push(P(add(o,add(add(mul(d,a*hx),[0,b*hy,0]),mul(F,e*hz)))));return hull(pts);};
    out.push([zc(mid)+0.06,()=>{const bw=Math.max(0.04,w-0.42);let q=NP();poly(q,box(mid,bw/2,0.17,0.09));part(q,SHO,{sh:0.6});const pl=NP();for(let i=1;i<6;i++){const a=P(add(mid,mul(d,-bw/2+i*bw/6))),e=0.16;pl.moveTo(a[0],a[1]-e);pl.lineTo(a[0],a[1]+e);}inkL(pl,D.ink*0.6);
      q=NP();poly(q,box(add(L,mul(d,-0.06)),0.05,0.19,0.105));part(q,LAY);q=NP();poly(q,box(add(R,mul(d,0.06)),0.05,0.19,0.105));part(q,LAY);}]);}
  else if(k==='sax'){const mo=OLD?add(add(J.head,mul(F,0.13)),[0,-0.06,0]):add(J.mo,[0,0,0.02]),mid=mix(L,R,0.5),up=nrm(sub3(mo,mid)),f=fr(mo,up,F);
    out.push([zc(mid)+0.1,()=>{const q=NP(),pts=[[0,0,0.007],[-0.14,0.085,0.014],[-0.3,0.075,0.022],[-0.46,0.066,0.03],[-0.56,0.08,0.036],[-0.58,0.13,0.04],[-0.5,0.17,0.045],[-0.42,0.175,0.06]];
      for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];cap(q,P(f(a[0],0,a[1])),a[2],P(f(b[0],0,b[1])),b[2]);}part(q,LAY,{sh:1});}]);}
  else if(k==='trumpet'){const mo=OLD?add(J.head,add(mul(F,0.12),[0,-0.065,0])):add(J.mo,[0,0,0.02]),fw=nrm(add(F,[0,-0.12,0])),f=fr(mo,fw,U);
    out.push([zc(mo)+0.2,()=>{const q=NP();cap(q,P(f(0,0)),0.008,P(f(0.34,0)),0.012);cap(q,P(f(0.16,-0.05)),0.014,P(f(0.26,-0.05)),0.014);part(q,LAY,{sh:0.5});
      const b=NP(),pts=[];for(let i=0;i<14;i++){const a=i/14*TAU;pts.push(P(add(f(0.4,0),add(mul([0,1,0],cs(a)*0.062),mul(crs(fw,U),sn(a)*0.062)))));}poly(b,pts);part(b,LAY,{sh:0.8});}]);}
  else if(k==='ubass'){const base=add(add([J.pel[0],0,J.pel[2]],mul(F,0.36)),mul(Lx,0.1)),up=nrm(sub3(add(L,mul(F,0.04)),base)),f=fr(base,up,F);
    out.push([zc(base)+0.02,()=>{const sc=3.15;shape(f,outl(0,0.356,VLNW).map(p=>[p[0]*sc+0.13,p[1]*sc]),LAY,{sh:1.3});shape(f,rect(f,1.0,1.75,-0.026,0.026),SHO,{sh:0});}]);}
  else if(k==='drum'){for(const [H,sd] of [[R,-1],[L,1]]){const d=nrm(add(add(F,mul(U,-0.4)),mul(Lx,-sd*0.3)));out.push([zc(H)+0.07,()=>{const q=NP();cap(q,P(add(H,mul(d,-0.05))),0.011,P(add(H,mul(d,0.34))),0.008);part(q,LAY,{sh:0});}]);}}
  else if(k==='paint'){const d=nrm(add(add(F,mul(U,0.35)),mul(Lx,0.15)));out.push([zc(R)+0.07,()=>{const q=NP();cap(q,P(add(R,mul(d,-0.04))),0.007,P(add(R,mul(d,0.2))),0.006);inkF(q);const t=NP();circ(t,P(add(R,mul(d,0.21))),0.012);part(t,TOP,{sh:0});}]);
    out.push([zc(L)+0.05,()=>{const o=add(L,mul(Lx,0.06)),q=NP(),pts=[];for(let i=0;i<16;i++){const a=i/16*TAU;pts.push(P(add(o,[cs(a)*0.16,0.03*sn(a)+0.01*cs(a),sn(a)*0.11])));}poly(q,pts);part(q,LAY,{sh:0.5});
      [[0.07,0.03,TOP],[0.02,0.06,HIP],[-0.05,0.05,LEG],[-0.09,-0.01,SKN]].forEach(([x,z,r])=>{const d2=NP();circ(d2,P(add(o,[x,0.012,z])),0.016);part(d2,r,{sh:0,ink:D.ink*0.5});});}]);}
  else if(k==='book'){const m=add(mix(L,R,0.5),[0,0.03,0.02]);out.push([zc(m)+0.1,()=>{for(const sd of [-1,1]){const q=NP(),pts=[];for(const [x,z] of [[0,-0.1],[sd*0.15,-0.1],[sd*0.15,0.1],[0,0.1]])pts.push(P(add(m,R3([x,0,z],-0.7,0,0))));poly(q,pts);part(q,LAY,{sh:0.4});}}]);}
  return out;}

// ---- heads: ray-cast from ellipsoids (and a top hat's cylinder), shaded by their normals, inked where parts meet
/* (2026-11-30, cuter: a round skull, wider than it is tall, full cheeks, a button nose, small round ears; the old hair and hats, made
   for the taller skull, are carried onto it by OLDH) (2026-12-01, the fashion pass: 23 hair styles, a second hair tone on every bare
   head (dyed tips, frosted tips, the buns, the plaits: role 3, the hair's colour unless they dyed it), bucket hats and caps worn
   backwards, four jaws; the face itself is no longer drawn here: the shader draws it on the skin from the person's own face numbers) */
const SKC=[0,0.165,-0.005],SKR=[0.116,0.11,0.108],JWC=[0,0.118,0.018],JWR=[0.094,0.072,0.088];
/* the jaws: round, square, heart (a narrow chin), oval (longer) */
const JAWS={r:[JWC,JWR],s:[[0,0.114,0.016],[0.1,0.072,0.09]],h:[[0,0.11,0.02],[0.08,0.08,0.084]],o:[[0,0.108,0.016],[0.088,0.082,0.086]]};
const OLDH=q=>{const X=1.16,Y=0.917,Zk=0.982,c=[q.c[0]*X,0.165+(q.c[1]-0.175)*Y,(q.c[2]+0.005)*Zk-0.005];return q.t==='c'?{...q,c,r:q.r*1.07,h:q.h*Y}:{...q,c,r:[q.r[0]*X,q.r[1]*Y,q.r[2]*Zk]};};
/* a hair cap's line round the face: [front, sides, back, size] (elevation where the hair starts: front, at the ears, at the back) */
const HL={crop:[0.55,0.06,-0.55,1.05],buzz:[0.6,0.05,-0.5,1.025],part:[0.42,0.0,-0.6,1.09],bald:null,curly:[0.5,0.05,-0.5,1.13],afro:null,mop:[0.22,-0.05,-0.5,1.12],
  long:[0.48,0.1,-0.25,1.08],bob:[0.42,-0.25,-0.6,1.1],bun:[0.62,0.1,-0.42,1.04],pony:[0.62,0.1,-0.42,1.04],puff:[0.62,0.1,-0.42,1.05],pixie:[0.32,0.0,-0.5,1.07],wavy:[0.45,0.05,-0.2,1.13],
  curtain:[0.34,0.04,-0.55,1.08],mohawk:null,mullet:[0.5,0.02,-0.95,1.07],wolf:[0.28,-0.1,-0.8,1.12],spacebuns:[0.58,0.08,-0.45,1.05],pigtails:[0.55,0.06,-0.45,1.05],
  braids:[0.6,0.08,-0.45,1.045],locs:[0.5,0.0,-0.6,1.09],curlylong:[0.4,0.0,-0.3,1.14]};
export const HAIRS=Object.keys(HL);
const LONGH=new Set(['long','wavy','bob','pony','pigtails','braids','locs','curlylong','spacebuns','bun','puff']);
/* the heads drawn: every style bare (with a second jaw for the common ones), then the hats on the styles they suit */
export const HEADS=(()=>{const L=[],J='rshro',add=(k,hat,jaw,ph)=>L.push({k,hat:hat||null,jaw,ph:ph||0});
  HAIRS.forEach((k,i)=>add(k,null,J[i%4]));
  ['crop','long','bob','curly','part','wavy','buzz','pony','afro','locs','curtain','braids'].forEach((k,i)=>add(k,null,J[(i+2)%4],1));
  for(const [hat,ks] of [['tuque',['crop','long','bob','curly','braids']],['cap',['crop','pony','long','buzz']],['capB',['crop','curly','locs','bob']],['bucket',['bob','crop','long','braids']],
    ['beret',['bob','long']],['phones',['crop','long','curly','puff']],['top',['crop']],['cowboy',['crop','long','curly','buzz','pony']]])ks.forEach((k,i)=>add(k,hat,J[i%4],1));
  /* (2026-12-24, the owner: "overhaul ... the characters", drawn the new way only: a bald man's band of hair, a head scarf, a turban, and the hats of the trades, which come by themselves
     with a cook's, a builder's or an officer's clothes (jobOf); last in the list, so everyone else's number stays) */
  if(!OLDA)/* (?oldpeople=1: the atlas exactly as it was) */{add('ring',null,'s',1);add('hijab',null,'o',1);add('turban',null,'r',1);for(const [hat,ks] of [['hard',['crop','bun']],['chef',['crop','bun']],['kepi',['crop','bun']],['straw',['long','bob']]])ks.forEach((k,i)=>add(k,hat,J[i%4],1));}
  return L;})();
/* the bare head a hatted or second-jaw one stands in for until the second pass is in */
const headBase=i=>{const H=HEADS[i];if(!H.ph)return i;const j=HEADS.findIndex(h=>!h.ph&&h.k===H.k);return j<0?0:j;};
const E=(c,r,role,g,o)=>({t:'e',c,r,role,g,...(o||{})});
/* ---- the heads of 2026-12-27 (the owner: "make the characters more cute ... please make the hair detail physics work well with the body and angle"). A big round skull with full cheeks and a soft short chin.
   The hair is one even shell on it, cut along a line that goes round the head (a fringe, the temple, over the ear, the nape), and what hangs from it hangs from a real place and down: behind the
   shoulders, over them, never through the face or the neck. A hat presses it flat. Where the shell is cut its far wall is hair too, seen from inside, so no sky shows between a face and its hair */
const SKN_={c:[0,0.16,-0.004],r:[0.127,0.12,0.118]};
const JAWN={r:[[0,0.106,0.01],[0.117,0.072,0.1],[0,0.067,0.03],[0.064,0.035,0.062]],s:[[0,0.104,0.01],[0.121,0.07,0.1],[0,0.064,0.03],[0.08,0.032,0.062]],
  h:[[0,0.107,0.01],[0.112,0.074,0.099],[0,0.066,0.032],[0.048,0.035,0.056]],o:[[0,0.103,0.01],[0.112,0.077,0.1],[0,0.062,0.03],[0.058,0.034,0.06]]};
/* the hair's line: where it begins (radians up from the head's middle) at these turns from the front: 0, 0.45, 0.9, 1.2 (the temple), 1.45, 1.9 (over and behind the ear), 2.4, the back; k how full;
   sc a cut fringe's points [how deep, how many, how sharp]; t slanted to a side; b the same with a fringe (the second head of a style) */
const HAZ=[0,0.45,0.9,1.2,1.45,1.9,2.4,PI];
const HLN={crop:{l:[0.32,0.27,0.14,-0.34,-0.2,-0.75,-1.08,-1.16],k:1.06,sc:[0.1,9,0.7],t:0.08},buzz:{l:[0.44,0.42,0.32,-0.12,-0.14,-0.66,-1.0,-1.1],k:1.025},part:{l:[0.36,0.3,0.12,-0.36,-0.2,-0.75,-1.08,-1.16],k:1.075,t:0.3},
  curly:{l:[0.24,0.22,0.1,-0.3,-0.22,-0.8,-1.1,-1.2],k:1.09,sc:[0.08,11,0]},mop:{l:[0.06,0.05,0.0,-0.42,-0.45,-0.9,-1.15,-1.2],k:1.1,sc:[0.12,8,0.5],t:0.05},
  long:{l:[0.4,0.28,0.0,-0.62,-1.0,-1.1,-1.15,-1.2],k:1.075,b:[0.08,0.07,0.02,-0.62,-1.0,-1.1,-1.15,-1.2],sc:[0.07,10,0.4]},bob:{l:[0.09,0.08,0.03,-0.66,-1.0,-1.1,-1.2,-1.2],k:1.09,sc:[0.06,10,0.4],b:[0.38,0.26,-0.02,-0.66,-1.0,-1.1,-1.2,-1.2]},
  bun:{l:[0.36,0.32,0.16,-0.34,-0.12,-0.52,-0.92,-1.05],k:1.045,b:[0.12,0.1,0.02,-0.5,-0.12,-0.52,-0.92,-1.05]},pony:{l:[0.14,0.11,0.0,-0.55,-0.12,-0.52,-0.92,-1.05],k:1.06,sc:[0.09,6,0.6],t:0.08},puff:{l:[0.4,0.36,0.22,-0.2,-0.1,-0.5,-0.9,-1.02],k:1.04},
  pixie:{l:[0.13,0.1,0.02,-0.56,-0.36,-0.85,-1.1,-1.2],k:1.07,sc:[0.12,5,0.7],t:0.14},curtain:{l:[0.52,0.24,0.0,-0.5,-0.32,-0.8,-1.08,-1.18],k:1.08},mullet:{l:[0.2,0.17,0.06,-0.26,-0.16,-0.55,-1.1,-1.2],k:1.07,sc:[0.1,8,0.7]},
  wolf:{l:[0.1,0.08,0.0,-0.6,-0.7,-0.85,-1.1,-1.2],k:1.1,sc:[0.17,6,0.8]},spacebuns:{l:[0.16,0.12,0.02,-0.52,-0.12,-0.52,-0.92,-1.05],k:1.05,sc:[0.06,9,0.4]},pigtails:{l:[0.13,0.1,0.02,-0.5,-0.14,-0.52,-0.92,-1.05],k:1.055,sc:[0.05,9,0.3]},
  braids:{l:[0.38,0.33,0.2,-0.2,-0.08,-0.45,-0.88,-1.0],k:1.045},locs:{l:[0.3,0.24,0.08,-0.42,-0.6,-0.85,-1.05,-1.1],k:1.08,sc:[0.08,7,0]},curlylong:{l:[0.24,0.2,0.0,-0.6,-0.95,-1.1,-1.15,-1.2],k:1.11,sc:[0.08,11,0]},
  wavy:{l:[0.56,0.26,-0.06,-0.66,-1.0,-1.1,-1.15,-1.2],k:1.09},afro:{l:[0.2,0.17,0.04,-0.5,-0.75,-0.85,-0.95,-1.0],k:1.0},ring:{l:[1.4,1.4,1.4,-0.12,-0.16,-0.66,-1.0,-1.1],k:1.05,top:0.42},turban:{l:[1.4,1.4,1.2,-0.12,-0.2,-0.66,-1.0,-1.1],k:1.02}};
const EARH=/^(long|bob|wavy|afro|curlylong|locs|wolf|hijab|turban)$/;/* (the hair that hides the ears) */
/* 0 no ear to be seen, 1 an ear, 2 an ear a hat may come down over */
const earM=H=>EARH.test(H.k)||H.hat==='phones'||H.hat==='bucket'?0:H.hat?2:1;
/* a hat's measures, made on the skull of 2026-12-24, carried onto this one */
const HATM=q=>{const X=1.16,Y=1.05,Zk=1.07,c=[q.c[0]*X,0.16+(q.c[1]-0.168)*Y,(q.c[2]+0.006)*Zk-0.004];return q.t==='c'?{...q,c,r:q.r*1.12,h:q.h*Y}:{...q,c,r:[q.r[0]*X,q.r[1]*Y,q.r[2]*Zk]};};
function headPrimsN(H){const L=[],hatted=!!H.hat&&H.hat!=='phones',h5=HLN[H.k],J=JAWN[H.jaw||'r'],t2=H.hat?1:3,R0=SKN_.r,C0=SKN_.c;
  L.push(E(C0,R0,SKN,1),E(J[0],J[1],SKN,1),E(J[2],J[3],SKN,1),E([0,0.045,-0.012],[0.028,0.04,0.028],SKN,1,{nape:1}));/* (the last: the nape, the body's own neck goes on from it) */
  const el=n=>Math.asin(cl(n[1],-1,1)),tri=x=>{x-=Math.floor(x);return x<0.5?x*4-1:3-x*4;};
  const lineAt=(h,l,a)=>{const b=Math.abs(a);let i=0;while(i<6&&HAZ[i+1]<b)i++;const u=cl((b-HAZ[i])/(HAZ[i+1]-HAZ[i]),0,1),m=u*u*(3-2*u);let e=l[i]+(l[i+1]-l[i])*m;
    if(h.sc&&b<1.3){const f=a*h.sc[1]*0.5+0.3,w=h.sc[2],s=tri(f)*w+Math.cos(f*TAU)*(1-w);e+=h.sc[0]*0.5*s*(1-SM(0.95,1.3,b));}if(h.t)e+=h.t*sn(a)*(1-SM(1.0,1.3,b));return e;};
  const F4=(c,r,rl=HAIR,o)=>L.push(E(c,r,rl,4,o)),FT=(c,r,rl=HAIR,o)=>L.push(E(c,r,rl,10,o)),/* (10: a tail, a bun, a plait: a line round it) */ends=n=>n[1]<-0.5?t2:HAIR,ln=H.ph&&!H.hat&&h5&&h5.b?h5.b:h5&&(H.jaw==='h'||H.jaw==='o')&&H.hat&&h5.b?h5.b:h5&&h5.l;
  if(h5&&H.k!=='afro'){const k=hatted?1.028:h5.k;L.push(E([0,C0[1]+0.004*(k>1.03?1:0),C0[2]-0.002],[R0[0]*k,R0[1]*k,R0[2]*k],n=>{const a=Math.atan2(n[0],n[2]),e=el(n);return e>lineAt(h5,ln,a)&&!(h5.top&&e>h5.top)?HAIR:-1;},4,{shell:1,sm:1}));}
  const nh=!hatted,S2=fn=>{for(const s of [-1,1])fn(s);};
  /* what stands out of the shell (its shade the head's own, so it all reads as one head of hair) */
  if(nh){
    if(H.k==='crop'){F4([0.012,0.262,0.034],[0.088,0.032,0.07],HAIR,{rz:0.14,sm:1});F4([0.056,0.274,0.036],[0.038,0.022,0.046],HAIR,{rz:0.35,sm:1});}
    if(H.k==='part'){F4([0.026,0.257,0.042],[0.094,0.036,0.066],HAIR,{rz:0.24,sm:1});}
    if(H.k==='pixie')F4([-0.018,0.264,0.03],[0.09,0.03,0.066],HAIR,{rz:-0.16,sm:1});
    if(H.k==='curtain')S2(s=>F4([s*0.056,0.238,0.056],[0.066,0.04,0.052],HAIR,{rz:-s*0.5,sm:1}));
    if(H.k==='mullet')F4([0.012,0.272,0.036],[0.07,0.03,0.052],HAIR,{rz:0.12,sm:1});
    if(H.k==='mohawk')for(const [y,z,r] of [[0.268,0.068,0.04],[0.296,0.026,0.05],[0.3,-0.03,0.052],[0.272,-0.082,0.046],[0.22,-0.116,0.038]])F4([0,y,z],[0.03,r,0.042],n=>n[1]>0.35?t2:HAIR);
    if(H.k==='curly'||H.k==='curlylong'){for(const az of [0,PI/4,PI/2,PI*3/4])for(let i=0;i<12;i++){const a=-0.45+i/11*(PI+0.9),hx=cs(a)*0.119,z=-0.006-hx*sn(az)*0.95,y=0.166+sn(a)*0.113;if(z>0.0&&y<0.2||y<0.14&&H.k==='curly'&&Math.abs(cs(az))>0.3)continue;F4([hx*cs(az),y,z],[0.031,0.031,0.031],HAIR,{sm:1});}}
    if(H.k==='mop'){for(let i=0;i<7;i++){const a=0.15+i/6*(PI-0.3);F4([cs(a)*0.108,0.176+sn(a)*0.11,0.0],[0.042,0.034,0.066],HAIR,{sm:1,rz:a-PI/2});}F4([0.02,0.3,0.0],[0.05,0.02,0.05],HAIR,{sm:1});}
    if(H.k==='afro'){const c=[0,0.205,-0.022],r=0.166,h=h5;L.push(E(c,[r,r*0.96,r*0.94],n=>{const a=Math.atan2(n[0],n[2]);return el(n)>lineAt(h,[-0.04,-0.08,-0.34,-1.05,-1.15,-1.2,-1.25,-1.25],a)?HAIR:-1;},4,{shell:1,sm:1}));
      for(const az of [0,PI/4,PI/2,PI*3/4])for(let i=0;i<15;i++){const a=-0.62+i/14*(PI+1.24),hx=cs(a)*r*0.92,z=c[2]-hx*sn(az)*0.96,y=c[1]+sn(a)*r*0.89;if(z>0.02&&y<0.215)continue;F4([hx*cs(az),y,z],[0.036,0.036,0.036],HAIR,{sm:1});}}/* (a ring of curls for each side it is seen from) */
    if(H.k==='puff'){FT([0,0.33,-0.03],[0.088,0.07,0.08],t2,{});for(let i=0;i<8;i++){const a=i/8*TAU;FT([cs(a)*0.07,0.332+sn(a)*0.052,-0.03],[0.032,0.03,0.05],t2);}F4([0,0.286,-0.026],[0.05,0.016,0.05],HAIR);}
    if(H.k==='bun'){if(H.jaw==='s'||H.jaw==='o')FT([0,0.31,-0.036],[0.05,0.045,0.05],t2);else{FT([0,0.268,-0.098],[0.056,0.054,0.052],t2);}}
    if(H.k==='spacebuns')S2(s=>FT([s*0.092,0.28,-0.02],[0.05,0.047,0.05],t2));}
  if(H.k==='wolf'){S2(s=>{F4([s*0.112,0.1,-0.018],[0.03,0.05,0.055],HAIR,{sm:1});F4([s*0.092,0.052,-0.05],[0.04,0.04,0.04],ends,{sm:1,rz:s*0.5});});F4([0,0.06,-0.085],[0.08,0.052,0.036],ends,{sm:1});if(nh)for(const [x,y,z] of [[-0.04,0.262,0.03],[0.04,0.267,0.02],[0,0.262,-0.05]])F4([x,y,z],[0.062,0.028,0.05],HAIR,{sm:1});}
  if(H.k==='bob'){F4([0,0.104,-0.05],[0.13,0.062,0.078],ends,{sm:1});S2(s=>F4([s*0.112,0.1,-0.004],[0.028,0.058,0.056],ends,{sm:1}));}
  if(H.k==='mullet'){F4([0,0.07,-0.092],[0.076,0.074,0.032],ends,{sm:1});F4([0,0.01,-0.09],[0.052,0.046,0.024],t2,{sm:1});}
  if(H.k==='curly'&&!nh)S2(s=>{for(const [y,z] of [[0.13,-0.03],[0.1,-0.068]])F4([s*0.108,y,z],[0.032,0.032,0.036],HAIR,{sm:1});});
  if(H.k==='afro'&&!nh)S2(s=>F4([s*0.11,0.12,-0.03],[0.05,0.055,0.06],HAIR,{sm:1}));
  /* a tail: from its tie, out and down */
  if(H.k==='pony'){const lo=!nh||H.ph&&!H.hat;if(lo){const x=H.hat?0:0.03;FT([x,0.1,-0.122],[0.026,0.024,0.026],t2);FT([x*1.6,0.046,-0.142],[0.036,0.062,0.032],HAIR,{rz:-0.12});FT([x*2.0,-0.018,-0.142],[0.028,0.05,0.026],ends);}
    else{FT([0,0.262,-0.104],[0.03,0.028,0.03],t2);FT([0,0.25,-0.142],[0.042,0.042,0.04],HAIR);FT([0,0.17,-0.17],[0.042,0.084,0.034],HAIR);FT([0,0.085,-0.166],[0.03,0.055,0.027],ends);}}
  if(H.k==='pigtails')S2(s=>{FT([s*0.12,0.098,-0.04],[0.02,0.02,0.022],t2);FT([s*0.148,0.055,-0.044],[0.034,0.056,0.034],HAIR,{rz:s*0.3});FT([s*0.156,0.0,-0.042],[0.026,0.04,0.026],ends);});
  if(H.k==='braids')S2(s=>{const p=[[0.11,0.09,-0.045],[0.112,0.06,-0.03],[0.106,0.03,-0.014],[0.098,0.0,0.0],[0.092,-0.03,0.01],[0.089,-0.06,0.016]];p.forEach((q,i)=>FT([s*q[0],q[1],q[2]],[0.0235-0.001*i,0.0205,0.0235],i===5?t2:HAIR));FT([s*0.088,-0.086,0.018],[0.016,0.02,0.016],t2);});
  if(H.k==='locs')for(let i=0;i<13;i++){const a=PI*0.42+i/12*PI*1.16,x=sn(a)*0.118,z=cs(a)*0.104-0.012;F4([x,0.066+0.012*(i%2),z],[0.0215,0.098,0.0215],n=>n[1]<-0.55?t2:HAIR);}
  /* long hair: down the back, and a lock in front of each shoulder; the body's neck and chest cut out of it (CUT: they stand before what hangs behind) */
  const LG={long:[0.104],wavy:[0.112],curlylong:[0.118]}[H.k];
  if(LG){const wv=H.k!=='long';F4([0,0.08,-0.062],[0.121,0.12,0.064],HAIR,{sm:1});F4([0,0.004,-0.074],[LG[0],0.088,0.042],ends,{sm:1});if(!wv)for(let i=0;i<4;i++)F4([(i-1.5)*0.05,-0.074+0.008*Math.abs(i-1.5),-0.072],[0.031,0.03,0.03],t2,{sm:1});
    S2(s=>{F4([s*0.115,0.108,-0.004],[0.028,0.074,0.05],HAIR,{sm:1});F4([s*0.094,0.01,-0.044],[0.034,0.094,0.036],ends,{sm:1});/* (over the shoulder, between the back and the lock in front) */
      if(H.k==='long'){F4([s*0.108,0.036,0.0],[0.027,0.074,0.042],HAIR,{sm:1});F4([s*0.102,-0.02,0.008],[0.025,0.05,0.032],ends,{sm:1,rz:s*0.12});}
      else if(H.k==='wavy')for(const [x,y,z,r,q,t] of [[0.123,0.06,0.004,0.034,0.044,0.25],[0.115,0.008,0.012,0.035,0.042,-0.3],[0.121,-0.045,0.012,0.034,0.042,0.3],[0.11,-0.088,0.014,0.026,0.03,-0.2]])F4([s*x,y,z],[r,q,0.04],y<-0.08?ends:HAIR,{sm:1,rz:s*t});
      else for(const [x,y] of [[0.13,0.085],[0.124,0.04],[0.13,-0.004],[0.118,-0.046]])F4([s*x,y,-0.002],[0.038,0.036,0.046],y<-0.04?ends:HAIR,{sm:1});});
    if(wv)for(let i=0;i<5;i++)F4([(i-2)*0.05,-0.095+0.008*(i%2),-0.07],[0.036,0.034,0.03],ends,{sm:1});}
  if(LG||H.k==='mullet'||H.k==='braids'||H.k==='locs'||H.k==='bob'||H.k==='wolf'){const CUT=-2;L.push(E([0,0.02,0.0],[0.024,0.05,0.024],CUT,9),E([0,-0.1,0],[0.066,0.092,0.045],CUT,9));}
  /* a head scarf round the face and down over the shoulders; a turban wound in folds */
  if(H.k==='hijab'){L.push(E([0,0.162,-0.008],[0.138,0.134,0.131],n=>n[2]>0&&(n[0]/0.76)**2+((n[1]+0.2)/0.8)**2<1?-1:HAT,4,{shell:1,sm:1}));L.push(E([0,0.004,-0.006],[0.092,0.05,0.082],HAT,4,{sm:1}));L.push(E([0.014,-0.028,0.016],[0.084,0.04,0.07],n=>n[1]<-0.55?HAT2:HAT,6));}
  if(H.k==='turban'){L.push(E([0,0.214,-0.01],[0.146,0.09,0.139],n=>n[1]<-0.55?-1:HAT,4));L.push(E([-0.012,0.262,0.0],[0.124,0.064,0.114],HAT,6,{rz:0.3}));L.push(E([0.014,0.243,0.05],[0.104,0.05,0.077],HAT,7,{rz:-0.42}));}
  /* hats, on the skull's own size */
  const W=H.hat,A=q=>L.push(HATM(q));
  if(W==='tuque'){A(E([0,0.212,-0.008],[0.123,0.114,0.122],n=>n[1]<-0.16?-1:n[1]<0.16?HAT2:HAT,5));if(H.k!=='crop'&&H.k!=='braids')A(E([0,0.334,-0.018],[0.034,0.034,0.034],HAT2,6));}
  if(W==='cap'||W==='capB'){const b=W==='capB'?-1:1;A(E([0,0.2,-0.004],[0.1195,0.112,0.12],n=>n[1]<0.1?-1:HAT,5));A(E([0,0.206,0.098*b],[0.078,b>0?0.02:0.015,0.068],HAT,7));if(b<0&&H.k!=='buzz')A(E([0,0.216,0.098],[0.042,0.024,0.026],n=>n[1]<-0.1?-1:HAIR,4));A(E([0,0.31,-0.004],[0.012,0.008,0.012],HAT,5));}/* (backwards: the half-moon over the strap, the hair in it) */
  if(W==='beret'){A(E([0.0,0.234,-0.008],[0.117,0.062,0.118],n=>n[1]<-0.3?-1:HAT,5));A(E([0.026,0.27,-0.012],[0.138,0.04,0.13],HAT,5,{rz:-0.16}));A(E([0.03,0.311,-0.012],[0.008,0.012,0.008],HAT,5));}
  if(W==='top'){A({t:'c',c:[0,0.236,0],r:0.094,h:0.15,role:y=>y<0.035?HAT2:HAT,g:5});A(E([0,0.24,0],[0.152,0.012,0.152],HAT,7));}
  if(W==='bucket'){A(E([0,0.235,-0.005],[0.118,0.1,0.118],n=>n[1]<0.0?-1:n[1]<0.26?HAT2:HAT,5));A(E([0,0.213,-0.005],[0.148,0.024,0.15],HAT,7));}
  if(W==='straw'){A(E([0,0.24,-0.005],[0.113,0.092,0.114],n=>n[1]<0.02?-1:n[1]<0.32?HAT2:HAT,5));A(E([0,0.226,-0.005],[0.182,0.018,0.186],HAT,7,{rz:0.04}));}
  if(W==='cowboy'){A(E([0,0.262,-0.005],[0.1,0.105,0.112],n=>n[1]<0.02?-1:n[1]<0.26?HAT2:HAT,5));A(E([0,0.35,-0.005],[0.056,0.018,0.08],HAT,6));A(E([0,0.226,-0.005],[0.168,0.02,0.18],HAT,7));for(const s of [-1,1])A(E([s*0.168,0.256,-0.005],[0.048,0.016,0.15],HAT,7,{rz:-s*0.85}));}
  if(W==='hard'){A(E([0,0.205,-0.004],[0.125,0.122,0.13],n=>n[1]<0.08?-1:HAT,5));A(E([0,0.214,-0.004],[0.024,0.121,0.13],n=>n[1]<0.1?-1:HAT,6));A(E([0,0.214,0.036],[0.124,0.012,0.12],HAT,7));}/* (a hard hat, a cook's toque, an officer's cap) */
  if(W==='chef'){A({t:'c',c:[0,0.212,-0.004],r:0.114,h:0.07,role:HAT,g:5});A(E([0,0.312,-0.004],[0.136,0.06,0.132],HAT,6));A(E([-0.05,0.342,0.01],[0.076,0.042,0.084],HAT,6));}
  if(W==='kepi'){A({t:'c',c:[0,0.212,-0.004],r:0.114,h:0.042,role:HAT2,g:5});A(E([0,0.27,0.004],[0.136,0.033,0.136],HAT,6));A(E([0,0.214,0.09],[0.08,0.01,0.056],HAT2,7));A(E([0,0.256,0.133],[0.018,0.018,0.01],n=>4,8));}
  return L;}
/* a head's box: what its shapes reach, its lowest always the same (the shader reads the scale off it) */
function headBox(pr){let x=0.15,y=0.3;for(const q of pr){if(q.role===-2)continue;const r=q.t==='c'?[q.r,0,q.r]:q.r,k=q.rz?Math.abs(sn(q.rz)):0;x=Math.max(x,Math.hypot(q.c[0],q.c[2])+Math.max(r[0],r[2]));y=Math.max(y,q.t==='c'?q.c[1]+q.h:q.c[1]+Math.max(r[1],r[0]*k));}x+=0.026;y+=0.022;return [-x,-0.16,2*x,y+0.16];}
function headPrims(H){const L=[],hl=HL[H.k],[jc,jr]=JAWS[H.jaw||'r'],hatted=!!H.hat,t2=hatted?1:3;
  const hair=(n,lim)=>{const e=Math.asin(cl(n[1],-1,1)),a=Math.atan2(n[0],n[2]),ca=cs(a),f=lim[0],sd=lim[1],b=lim[2],h=ca>0?f*ca*ca+sd*(1-ca*ca):b*ca*ca+sd*(1-ca*ca);return e>h;};
  const sk=H.jaw==='o'?[SKR[0],SKR[1]*1.05,SKR[2]]:SKR;
  L.push(E(SKC,sk,SKN,1));L.push(E(jc,jr,SKN,1));
  L.push(E([0,0.114,0.104],[0.014,0.012,0.013],SKN,1,{gs:8}));
  const noEars=/^(long|bob|wavy|afro|curlylong|locs|wolf)$/.test(H.k)||H.hat==='phones'||H.hat==='bucket';
  if(!noEars)for(const s of [-1,1])L.push(E([s*0.114,0.142,-0.005],[0.021,0.027,0.02],SKN,s>0?2:3));
  const n0=L.length;
  /* the cap of hair: the second tone on a short style's fringe (long ones: their ends, below) */
  if(hl&&H.k!=='wavy'){const k=hl[3],frost=!LONGH.has(H.k);L.push(E([0,SKC[1]+0.01*k,SKC[2]-0.004],[SKR[0]*k,SKR[1]*k*1.02,SKR[2]*k],n=>hair(n,hl)?(frost&&n[2]>0.45&&n[1]>0.25?t2:HAIR):-1,4));}/* (frosted: the fringe's tips, seen from the front) */
  const P_=[];/* (the old styles' parts, made for the taller skull: carried over by OLDH) */
  if(H.k==='afro')L.push(E([0,0.21,-0.015],[0.155,0.155,0.155],n=>{const a=Math.atan2(n[0],n[2]);return Math.abs(a)<0.95&&n[1]<0.5?-1:n[1]>0.8?t2:HAIR;},4));
  if(H.k==='curly')for(let i=0;i<7;i++){const a=i/7*TAU;P_.push(E([cs(a)*0.07,0.27+0.012*sn(a*3),sn(a)*0.07-0.01],[0.04,0.035,0.04],n=>n[1]>0.6?t2:HAIR,4));}
  const ends=n=>n[1]<-0.55?t2:HAIR;
  if(H.k==='long'){const w=1;P_.push(E([0,0.06,-0.05],[0.12*w,0.2,0.075*w],ends,4));for(const s of [-1,1])P_.push(E([s*0.088*w,0.1,0.005],[0.036*w,0.15,0.07],ends,4));}
  if(H.k==='bob'){P_.push(E([0,0.12,-0.03],[0.128,0.095,0.1],ends,4));for(const s of [-1,1])P_.push(E([s*0.094,0.12,0.03],[0.032,0.075,0.06],ends,4));}
  if(H.k==='mop')P_.push(E([0,0.13,-0.05],[0.115,0.1,0.085],HAIR,4));
  if(H.k==='bun')P_.push(E([0,0.27,-0.09],[0.055,0.052,0.055],t2,4));
  if(H.k==='pony'){P_.push(E([0,0.23,-0.125],[0.04,0.045,0.045],HAIR,4));P_.push(E([0,0.12,-0.155],[0.035,0.1,0.04],ends,4));}
  if(H.k==='puff')P_.push(E([0,0.31,-0.04],[0.1,0.08,0.1],t2,4));
  /* the new styles (made on the new skull) */
  if(H.k==='curtain')for(const s of [-1,1])L.push(E([s*0.052,0.222,0.082],[0.06,0.042,0.036],HAIR,4,{rz:-s*0.35}));
  if(H.k==='mohawk')for(const [y,z,r] of [[0.268,0.07,0.04],[0.285,0.02,0.046],[0.28,-0.035,0.046],[0.255,-0.085,0.042],[0.205,-0.115,0.036]])L.push(E([0,y,z],[0.024,r,0.04],n=>n[1]>0.4?t2:HAIR,4));
  if(H.k==='mullet')L.push(E([0,0.115,-0.085],[0.098,0.1,0.06],ends,4));
  if(H.k==='wolf'){for(const [x,y,z,r] of [[0.1,0.16,0.02,0.045],[-0.1,0.16,0.02,0.045],[0.085,0.1,-0.04,0.05],[-0.085,0.1,-0.04,0.05],[0,0.1,-0.085,0.07],[0,0.235,0.075,0.05]])L.push(E([x,y,z],[r,r*1.15,r],n=>n[1]<-0.5?t2:HAIR,4));}
  if(H.k==='spacebuns')for(const s of [-1,1])L.push(E([s*0.085,0.268,-0.025],[0.052,0.05,0.052],t2,4));
  if(H.k==='pigtails')for(const s of [-1,1]){L.push(E([s*0.128,0.165,-0.04],[0.03,0.03,0.03],HAIR,4));L.push(E([s*0.145,0.095,-0.045],[0.038,0.075,0.038],ends,4));}
  if(H.k==='braids')for(const s of [-1,1])for(let i=0;i<5;i++)L.push(E([s*(0.105+i*0.004),0.125-i*0.042,-0.04+i*0.004],[0.03,0.026,0.03],i>2?t2:HAIR,4));
  if(H.k==='locs')for(let i=0;i<11;i++){const a=PI*0.32+i/10*PI*1.36,x=sn(a)*0.112,z=cs(a)*0.1-0.012;L.push(E([x,0.085,z],[0.024,0.12,0.024],n=>n[1]<-0.6?t2:HAIR,4));}
  /* (2026-12-13, the owner: "make the girl hair better, it looks like a hijab") the waves (Emily's, and everyone's wavy), as the owner's portrait has her: a centre parting, the
     forehead bare in a soft arch, the hair down past the shoulders in loose locks either side, waving out and in; the neck and shoulders seen
     between them. CUT (role -2): the body's neck and shoulders, nothing drawn there, so what hangs behind them hides as it should and no hair
     closes under the chin */
  if(H.k==='wavy'){const k=1.12;
    L.push(E([0,SKC[1]+0.012,SKC[2]-0.006],[SKR[0]*k,SKR[1]*k*1.03,SKR[2]*k],n=>{if(n[1]>0.3&&Math.abs(n[0])<0.05&&n[2]>-0.3)return -1;/* (the parting: the scalp's line) */
      const e=Math.asin(cl(n[1],-1,1)),a=Math.abs(Math.atan2(n[0],n[2])),h=a<PI/2?-0.42+1.04*cs(a)**3:-0.42-0.55*(a-PI/2)/(PI/2);return e>h?HAIR:-1;},4));
    for(const s of [-1,1]){
      for(const [x,y,z,rx,ry,rz,t] of [[0.118,0.155,0.014,0.036,0.078,0.068,-0.1],[0.136,0.066,0.004,0.043,0.07,0.06,0.14],[0.13,-0.022,0.026,0.041,0.064,0.05,-0.12],[0.142,-0.098,0.03,0.034,0.054,0.04,0.18],
        [0.142,0.09,-0.05,0.05,0.12,0.06,0.06],[0.15,-0.04,-0.045,0.042,0.08,0.05,-0.1]])L.push(E([s*x,y,z],[rx,ry,rz],HAIR,4,{rz:s*t}));}
    L.push(E([0,0.1,-0.07],[0.125,0.13,0.07],HAIR,4));L.push(E([0,-0.04,-0.078],[0.11,0.1,0.05],HAIR,4));
    const CUT=-2;L.push(E([0,0.02,0.002],[0.03,0.075,0.03],CUT,9));L.push(E([0,-0.12,0],[0.092,0.105,0.062],CUT,9));for(const s of [-1,1])L.push(E([s*0.072,-0.038,0],[0.04,0.04,0.04],CUT,9));}
  if(H.k==='curlylong'){L.push(E([0,0.08,-0.05],[0.135,0.19,0.085],ends,4));for(let i=0;i<8;i++){const a=PI*0.4+i/7*PI*1.2;L.push(E([sn(a)*0.12,0.05+0.06*(i%2),cs(a)*0.09-0.03],[0.05,0.06,0.05],ends,4));}}
  /* hats */
  if(H.hat==='tuque'){P_.push(E([0,0.205,-0.008],[0.113,0.118,0.123],n=>n[1]<-0.08?-1:n[1]<0.22?HAT2:HAT,5));P_.push(E([0,0.335,-0.02],[0.04,0.04,0.04],HAT2,6));}
  if(H.hat==='cap'||H.hat==='capB'){const b=H.hat==='capB'?-1:1;P_.push(E([0,0.2,0],[0.113,0.105,0.122],n=>n[1]<0.12?-1:HAT,5));P_.push(E([0,0.218,0.098*b],[0.088,0.014,0.07],HAT,7));if(b<0)P_.push(E([0,0.262,0.07],[0.03,0.022,0.02],HAT2,6));}
  if(H.hat==='beret')P_.push(E([0.015,0.272,-0.01],[0.13,0.042,0.13],HAT,5,{rz:-0.2}));
  if(H.hat==='top'){P_.push({t:'c',c:[0,0.252,0],r:0.088,h:0.19,role:y=>y<0.035?HAT2:HAT,g:5});P_.push(E([0,0.256,0],[0.15,0.012,0.15],HAT,7));}
  if(H.hat==='phones')for(const s of [-1,1])P_.push(E([s*0.108,0.17,0],[0.03,0.046,0.046],HAT,s>0?5:7));
  if(H.hat==='bucket'){L.push(E([0,0.235,-0.005],[0.128,0.105,0.13],n=>n[1]<0.05?-1:n[1]<0.3?HAT2:HAT,5));L.push(E([0,0.212,-0.005],[0.172,0.026,0.178],HAT,7));}
  /* (2026-12-01, the western set: events.js) a cowboy hat: a creased crown with its band, a wide brim turned up at the sides */
  if(H.hat==='cowboy'){L.push(E([0,0.27,-0.005],[0.104,0.118,0.118],n=>n[1]<0.02?-1:n[1]<0.26?HAT2:HAT,5));L.push(E([0,0.368,-0.005],[0.06,0.02,0.085],HAT,6));/* (the crease: its ink ring) */L.push(E([0,0.226,-0.005],[0.19,0.02,0.2],HAT,7));
    for(const s of [-1,1])L.push(E([s*0.19,0.262,-0.005],[0.055,0.016,0.17],HAT,7,{rz:-s*0.85}));}
  for(const q of P_)L.push(OLDH(q));
  return L;}
/* (2026-12-24, the owner: "eyes are random") a gap between two curls, ringed with ink, is a dark spot on the side of a head: an eye where there is none. Every small island of skin or sky with
   hair round it is hair too (4 cm across at most; never one the neck or the shoulders cut) */
function fillHair(grp,rol,shd,cut,W,H,ppm){const N=W*H,seen=new Uint8Array(N),st=new Int32Array(N),lim=0.0017*ppm*ppm,hr=k=>grp[k]>=4&&grp[k]<=7||grp[k]===10;
  for(let s=0;s<N;s++){if(seen[s]||hr(s))continue;let n=0,q=0,edge=false,h=0,all=0,dk=0;st[n++]=s;seen[s]=1;while(q<n){const k=st[q++],x=k%W,y=(k/W)|0;if(cut[k]||x===0||y===0||x===W-1||y===H-1){edge=true;}
      for(let d=0;d<4;d++){const x2=x+(d===0?1:d===1?-1:0),y2=y+(d===2?1:d===3?-1:0);if(x2<0||y2<0||x2>=W||y2>=H)continue;const k2=y2*W+x2;if(hr(k2)){all++;if(grp[k2]===4){h++;dk+=shd[k2];}}else if(!seen[k2]){seen[k2]=1;st[n++]=k2;}}}
    if(edge||n>lim||h<all*0.3)continue;for(let i=0;i<n;i++){const k=st[i];grp[k]=4;rol[k]=HAIR;shd[k]=dk>h/2?1:0;}}
  /* (and the dyed tip of a lock that shows through the locks over it: a pale spot in the middle of the hair) */
  seen.fill(0);for(let s=0;s<N;s++){if(seen[s]||grp[s]!==4||rol[s]!==3)continue;let n=0,q=0,out=0,all=0;st[n++]=s;seen[s]=1;while(q<n){const k=st[q++],x=k%W,y=(k/W)|0;
      for(let d=0;d<4;d++){const x2=x+(d===0?1:d===1?-1:0),y2=y+(d===2?1:d===3?-1:0);if(x2<0||y2<0||x2>=W||y2>=H)continue;const k2=y2*W+x2;if(grp[k2]===4&&rol[k2]===3){if(!seen[k2]){seen[k2]=1;st[n++]=k2;}}else{all++;if(grp[k2]!==4)out++;}}}
    if(n<=lim&&out<all*0.12)for(let i=0;i<n;i++)rol[st[i]]=HAIR;}}
/* one head, one side: rays through every sub-pixel (2 × 2), the nearest surface wins; ink where two parts (or two colours) meet,
   widened to a line; shade where the surface turns from a light up front and to the left */
function drawHead(H,prims,th){if(PXP)return PXP.head(H,prims,th);const c=D.c,p=D.p,W=Math.max(1,Math.round(c.w*p)),Hh=Math.max(1,Math.round(c.h*p)),ss=2,SW=W*ss,SHh=Hh*ss,N=SW*SHh;
  const rt=[cs(th),0,-sn(th)],dv=[sn(th),0,cs(th)],Lt=nrm(add(add(mul(rt,-0.55),[0,0.7,0]),mul(dv,0.45)));
  const grp=new Int8Array(N).fill(-1),rol=new Int8Array(N),shd=new Float32Array(N),cut=new Uint8Array(N);
    const pr=prims.map(q=>{const cx=dot(q.c,rt),cy=q.c[1],R=q.t==='c'?Math.max(q.r,q.h):Math.max(q.r[0],q.r[1],q.r[2]);return {q,cx,cy,R:R+0.01};});
  for(let j=0;j<SHh;j++){const sy=c.y0+c.h-(j+0.5)/ss/p,row=pr.filter(P=>Math.abs(sy-P.cy)<=P.R);for(let i=0;i<SW;i++){const sx=c.x0+(i+0.5)/ss/p;let bt=1e9,bg=-1,br=0,bn=null;
    for(const P of row){if(Math.abs(sx-P.cx)>P.R)continue;const q=P.q;
      const ox=rt[0]*sx+dv[0]*2-q.c[0],oy=sy-q.c[1],oz=rt[2]*sx+dv[2]*2-q.c[2];
      if(q.t==='e'){let qx=ox,qy=oy,qz=oz,dx=-dv[0],dy=0,dz=-dv[2];if(q.rz){const cr=cs(-q.rz),sr=sn(-q.rz);let t=qx*cr-qy*sr;qy=qx*sr+qy*cr;qx=t;t=dx*cr-dy*sr;dy=dx*sr+dy*cr;dx=t;}
        qx/=q.r[0];qy/=q.r[1];qz/=q.r[2];dx/=q.r[0];dy/=q.r[1];dz/=q.r[2];const a=dx*dx+dy*dy+dz*dz,b=2*(qx*dx+qy*dy+qz*dz),cc=qx*qx+qy*qy+qz*qz-1,ds=b*b-4*a*cc;if(ds<0)continue;
        let t=(-b-Math.sqrt(ds))/(2*a),inner=0;if(t>=bt)continue;let n=[qx+t*dx,qy+t*dy,qz+t*dz],r=typeof q.role==='function'?q.role(n):q.role;
        /* (2026-12-27: a shell of hair cut open: through the opening its far wall is seen from inside, hair in its own shade, not the sky) */if(r===-1&&q.shell){t=(-b+Math.sqrt(ds))/(2*a);if(t>=bt)continue;n=[qx+t*dx,qy+t*dy,qz+t*dz];r=q.role(n);inner=1;}
        if(r<0){if(r===-2){bt=t;bg=-3;}continue;}/* (-2: a cut, the body in front: nothing drawn) */
        let nw=[n[0]/q.r[0],n[1]/q.r[1],n[2]/q.r[2]];if(q.rz){const cr=cs(q.rz),sr=sn(q.rz);nw=[nw[0]*cr-nw[1]*sr,nw[0]*sr+nw[1]*cr,nw[2]];}
        if(q.sm){nw=[rt[0]*sx+dv[0]*(2-t),sy-0.15,rt[2]*sx+dv[2]*(2-t)];}/* (sm: shaded as one round head of hair, not lock by lock) */
        bt=t;bg=q.gs?(Math.abs(cs(th))>0.7?q.g:q.gs):q.g;br=r;bn=inner?null:nw;}
      else{const dx=-dv[0],dz=-dv[2],a=dx*dx+dz*dz,b=2*(ox*dx+oz*dz),cc=ox*ox+oz*oz-q.r*q.r,ds=b*b-4*a*cc;if(ds<0||oy<0||oy>q.h)continue;const t=(-b-Math.sqrt(ds))/(2*a);if(t>=bt)continue;
        bt=t;bg=q.g;br=typeof q.role==='function'?q.role(oy):q.role;bn=[ox+t*dx,0,oz+t*dz];}}
    const k=j*SW+i;if(bg>=0){grp[k]=bg;rol[k]=br;shd[k]=!bn?1:OLD?(dot(nrm(bn),Lt)<-0.08?1:0):SM(0.02,-0.62,dot(nrm(bn),Lt));/* (a soft shade on a round head, no hard line across a cheek) */}else if(bg===-3)cut[k]=1;}}
  if(!OLD)fillHair(grp,rol,shd,cut,SW,SHh,ss*p);
  // ink: both sides of every change, widened (the hair's two tones meet without a line)
  const ed=new Uint8Array(N),rr=1,rn=OLD?1:0,same=(a,b)=>a===b||(a===HAIR&&b===3&&!H.hat)||(a===3&&b===HAIR&&!H.hat);
  for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){const k=j*SW+i;if(i+1<SW){const k2=k+1;if(grp[k]!==grp[k2]||(grp[k]>=0&&!same(rol[k],rol[k2]))){ed[k]=ed[k2]=1;}}if(j+1<SHh){const k2=k+SW;if(grp[k]!==grp[k2]||(grp[k]>=0&&!same(rol[k],rol[k2]))){ed[k]=ed[k2]=1;}}}
  const e2=new Uint8Array(N);for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){if(!ed[j*SW+i])continue;for(let d=-rr;d<=rn;d++){const ii=i+d;if(ii>=0&&ii<SW)e2[j*SW+ii]=1;}}
  ed.fill(0);for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){if(!e2[j*SW+i])continue;for(let d=-rr;d<=rn;d++){const jj=j+d;if(jj>=0&&jj<SHh)ed[jj*SW+i]=1;}}
  if(!OLD){const nx=dot(OLD?[0,0.064,-0.034]:[0,0.03,-0.012],rt),i0=Math.max(0,Math.floor((nx-(OLD?0.041:0.03)-c.x0)*p*ss)),i1=Math.min(SW-1,Math.ceil((nx+(OLD?0.041:0.03)-c.x0)*p*ss)),j0=Math.max(0,Math.floor((c.y0+c.h-(OLD?0.05:0.035))*p*ss));
    for(let j=j0;j<SHh;j++)for(let i=i0;i<=i1;i++){const k=j*SW+i;if(ed[k]&&grp[k]<2)ed[k]=0;}}/* (the nape's foot: open, the body's own neck goes on from it) */
  const g3=G.slice(0,3),imgs=g3.map(g=>g.createImageData(W,Hh)),A=imgs[0].data,B=imgs[1].data,C=imgs[2].data,w=new Float32Array(8);
  /* (2026-12-24, the owner: "overhaul ... the characters") every pixel a soft average of the sixteen rays round it, not of its own four: the shader finds the line between two colours where they are even, and with
     a wider slope it runs smooth however near the face is (it went in steps) */
  if(!OLD){const KW=[1,3,3,1];for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){w.fill(0);let cov=0;for(let b=-1;b<3;b++){const jy=y*2+b;if(jy<0||jy>=SHh)continue;for(let a=-1;a<3;a++){const ix=x*2+a;if(ix<0||ix>=SW)continue;const k=jy*SW+ix,q=KW[a+1]*KW[b+1];if(ed[k]){w[6]+=q;cov+=q;}else if(grp[k]>=0){w[rol[k]]+=q;w[7]+=q*shd[k];cov+=q;}}}
      if(!cov)continue;const o=(y*W+x)*4,al=cov/64*255,f=255/cov;A[o]=w[0]*f;A[o+1]=w[1]*f;A[o+2]=w[2]*f;B[o]=w[3]*f;B[o+1]=w[4]*f;B[o+2]=w[5]*f;C[o]=w[6]*f;C[o+1]=w[7]*f;A[o+3]=B[o+3]=C[o+3]=al;}}
  else for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){w.fill(0);let cov=0;for(let b=0;b<ss;b++)for(let a=0;a<ss;a++){const k=(y*ss+b)*SW+x*ss+a;if(ed[k]){w[6]++;cov++;}else if(grp[k]>=0){w[rol[k]]++;if(shd[k])w[7]++;cov++;}}
    if(!cov)continue;const o=(y*W+x)*4,al=cov/(ss*ss)*255,f=255/cov;A[o]=w[0]*f;A[o+1]=w[1]*f;A[o+2]=w[2]*f;B[o]=w[3]*f;B[o+1]=w[4]*f;B[o+2]=w[5]*f;C[o]=w[6]*f;C[o+1]=w[7]*f;A[o+3]=B[o+3]=C[o+3]=al;}
  g3.forEach((g,k)=>g.putImageData(imgs[k],D.x,D.y));
  /* (headphones: a band and two long pads, one shape and one colour: a pad was a ring over the ear, read as a third eye) */
  if(H.hat==='phones'&&!OLD){const P=p=>[dot(p,rt),p[1]],bd=[],N2=14;for(let i=0;i<=N2;i++){const a=i/N2*PI;bd.push([cs(a)*0.142,0.13+sn(a)*0.172,-0.006]);}
    const vis=Math.abs(cs(th)),pad=s=>{const q=NP();cap(q,P([s*0.138,0.122,-0.004]),0.017+0.017*Math.abs(sn(th)),P([s*0.137,0.088,-0.004]),0.017+0.016*Math.abs(sn(th)));return q;},near=[-1,1].filter(s=>vis>0.9||s*sn(th)>0);
    const q=NP();if(vis<0.1)cap(q,P([0.142,0.13,-0.006]),0.012,P([0,0.302,-0.006]),0.012);else for(let i=0;i<N2;i++){const a=P(bd[i]),b=P(bd[i+1]),far=vis<0.9&&bd[i][0]*sn(th)<0;if(far&&Math.hypot(a[0],a[1]-0.16)<0.124)continue;cap(q,a,0.0125,b,0.0125);}for(const s of near)q.addPath(pad(s));part(q,HAT,{sh:0.6});return;}
  if(H.hat==='phones'){const P=p=>[dot(p,rt),p[1]],q=NP();let pv=null;for(let i=0;i<=10;i++){const a=i/10*PI,pt=P([cs(a)*0.13,0.16+sn(a)*0.135,0]);if(pv)cap(q,pv,0.012,pt,0.012);pv=pt;}part(q,HAT,{sh:0});}}
/* (the face: the shader's, FS_FACE) */

// ================================================================ ANIMALS
/* roles for an animal: 0 coat, 1 belly (or a pale part), 2 dark parts (mane, mask, wing bars), 3 hooves, feet, beak; 4 a second accent;
   5 the eyes when they shine (cats, raccoons) */
const A_C=0,A_B=1,A_D=2,A_F=3,A_X=4,A_E=5;
/* a four-legged one: body from hips to shoulders, legs solved to their paws, a neck, a head with its snout, ears and tail */
function qJoints(sp,o){const H=sp.H,L=sp.L,w=sp.w||sp.rS*0.6,bob=o.bob||0;let hip=o.hip||[0,H+bob,-L/2],sh=o.sh||[0,H+bob,L/2];
  const J={hip,sh,legs:[]},up=H*0.52,lo=H*0.53;
  [[1,1],[-1,1],[1,0],[-1,0]].forEach(([s,fr],i)=>{const at=add(fr?sh:hip,[s*w,-(fr?sp.rS:sp.rH)*0.25,0]),pg=o.paws?o.paws[i]:[0,0,0];
    const tgt=[at[0],Math.max(0.02,pg[1]+0.02),at[2]+pg[2]];if(pg[0])tgt[0]=at[0]+s*pg[0];const pole=fr?[0,0,1]:[0,0,-1];
    const [k,p]=ik2(at,tgt,up,lo,pole);J.legs.push({at,k,p,fr,s});});
  const nd=nrm([0,sn(sp.na+(o.neck||0)),cs(sp.na+(o.neck||0))]),nb=add(sh,[0,sp.rS*0.35,sp.rS*0.5]);J.nb=nb;J.head=add(nb,mul(nd,sp.nk));
  const sa=(sp.sa||0)+(o.snout||0);J.snout=add(J.head,mul([0,-sn(sa),cs(sa)],sp.hs*0.6+sp.sl));J.sa=sa;J.jaw=o.jaw||0;
  const tb=add(hip,[0,sp.rH*0.35,-sp.rH*0.75]),tp=[tb];let a=(sp.ta||0.4)+(o.tail||0),d=[0,0,-1];const n=sp.tn||3,sw=o.tsw||0;
  for(let i=0;i<n;i++){a+=sp.tcs?sp.tcs[i]||0:(sp.tc||0)*(i?1:0);const seg=sp.tl/n,dd=[sn(sw*(i+1)*0.6)*cs(a),sn(a),-cs(a)*cs(sw*(i+1)*0.6)];tp.push(add(tp[i],mul(nrm(dd),seg)));}
  J.tail=tp;return J;}
/* a big round eye's tiny highlight (2026-11-30): role 5, white (or the shine of the ones that glow) */
const eyeHi=(c,r)=>{if(D&&D.c&&(D.c.eyes||(D.c.eyes=[])).length<6)D.c.eyes.push(c[0],c[1],r);/* (2026-12-13, the owner: "eyes with soul": where each eye is in this cell, for the shader's blinks and glances) */const h=NP();circ(h,[c[0]-r*0.32,c[1]+r*0.34],Math.max(r*0.36,0.0035));fillR(h,A_E);};
function gaitPaws(u,A,lift,ph){return ph.map(f=>{const p=(u+f)*TAU;return [0,lift*Math.max(0,cs(p)),A*sn(p)];});}
const WALKN=[0,0.5,0.25,0.75]/* (2026-12-24: as four-legged animals walk: a hind foot, then the front one on its own side; it was the other side's) */,WALK4=[0,0.5,0.75,0.25],TROT=[0,0.5,0.5,0],GALL=[0,0.1,0.55,0.65];
/* (2026-12-01) as the people's: each leg one tapered shape from the body to the paw (no step at the knee, no ring round the paw), and a leg
   or the neck in front of the body leaves its outline out where it grows from it (partX), so no seam shows at the shoulder or the hip */
function drawQuad(J,th,sp,o){if(!OLDA)D.ink*=sp.ik||0.9;const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],lr=sp.lr;
  /* (2026-12-24: a chest, a tucked waist and a rump, not a log) */const waist=()=>add(mix(J.hip,J.sh,0.42),[0,(sp.rS+sp.rH)*(sp.tuck??0.07),0]),wr=(sp.rS+sp.rH)*0.5*(1-(sp.tuck??0.07)*2);
  const bodyQ=()=>{if(OLDA)return cap(NP(),P(J.hip),sp.rH,P(J.sh),sp.rS);const w=P(waist()),q=NP();cap(q,P(J.hip),sp.rH,w,wr);cap(q,w,wr,P(J.sh),sp.rS);return q;};
  for(const l of J.legs){const zl=Z(l.k)*0.8+(l.fr?0.001:0);L.push([zl,()=>{const q=NP();limb(q,[P(l.at),P(l.k),P(l.p)],[lr*1.5,lr*1.05,lr*0.8]);let pw=null;
    if(!sp.hoof){pw=cap(NP(),P(add(l.p,[0,0,-0.01])),lr*0.9,P(add(l.p,[0,-0.005,lr*1.4])),lr*0.85);cap(q,P(add(l.p,[0,0,-0.01])),lr*0.9,P(add(l.p,[0,-0.005,lr*1.4])),lr*0.85);}
    if(zl>0)partX(q,A_C,{sh:0.6},circ(NP(),P(l.at),lr*3.2),bodyQ());else part(q,A_C,{sh:0.6});
    if(sp.sock){const t=NP();cap(t,P(mix(l.k,l.p,0.45)),lr*0.95,P(l.p),lr*0.8);if(pw)t.addPath(pw);sub(t,sp.sockC??A_B,q);}
    if(sp.hoof){const f=NP();cap(f,P(add(l.p,[0,0.02,0])),lr*0.95,P(add(l.p,[0,-0.02,0.01])),lr*1.0);part(f,A_F,{sh:0});}}]);}
  L.push([Z(mix(J.tail[0],J.tail[J.tail.length-1],0.5))*0.9,()=>{const q=NP();for(let i=0;i<J.tail.length-1;i++){const r0=!OLDA&&sp.trs?sp.trs[i]:sp.tr*(sp.bushy?1+i*0.5:1-i*0.18),r1=!OLDA&&sp.trs?sp.trs[i+1]:sp.tr*(sp.bushy?1.4+i*0.5:1-(i+1)*0.2);cap(q,P(J.tail[i]),Math.max(0.004,r0),P(J.tail[i+1]),Math.max(0.003,r1));}part(q,sp.tailR??A_C,{sh:0.6});
    if(sp.ring&&!OLDA){const n=J.tail.length-1;for(const u of [0.2,0.42,0.64,0.95]){const k=Math.min(n-1,Math.floor(u*n)),f=u*n-k,p=P(mix(J.tail[k],J.tail[k+1],f)),d=sub3(J.tail[k+1],J.tail[k]),dx=P(d),l=Math.hypot(dx[0],dx[1])||1,ux=dx[0]/l,uy=dx[1]/l,w=u>0.9?0.05:0.017,h=0.09,r=NP();
        poly(r,[[p[0]-ux*w-uy*h,p[1]-uy*w+ux*h],[p[0]+ux*w-uy*h,p[1]+uy*w+ux*h],[p[0]+ux*w+uy*h,p[1]+uy*w-ux*h],[p[0]-ux*w+uy*h,p[1]-uy*w-ux*h]]);sub(r,A_D,q);}}/* (four rings and a dark tip) */
    else if(sp.tip){const n=J.tail.length-1,r=NP();cap(r,P(mix(J.tail[n-1],J.tail[n],0.55)),0.07,P(J.tail[n]),0.09);sub(r,A_B,q);}/* (the fox's white tip) */
    else if(sp.ring){for(let i=1;i<J.tail.length;i++){const r=NP();circ(r,P(J.tail[i]),sp.tr*1.1);sub(r,A_D,q);}}}]);
  L.push([0,()=>{const q=bodyQ();part(q,A_C,{sh:1.6});
    if(sp.belly&&!OLDA){const b=NP(),w=waist();cap(b,P(add(J.hip,[0,-sp.rH*0.95,0])),sp.rH*0.42,P(add(w,[0,-wr*0.98,0])),wr*0.4);cap(b,P(add(w,[0,-wr*0.98,0])),wr*0.4,P(add(J.sh,[0,-sp.rS*0.8,0.02])),sp.rS*0.62);sub(b,A_B,q);}
    else if(sp.belly){const b=NP();cap(b,P(add(J.hip,[0,-sp.rH*0.62,0.02])),sp.rH*0.62,P(add(J.sh,[0,-sp.rS*0.55,0])),sp.rS*0.7);sub(b,A_B,q);}
    if(sp.saddle){const b=NP();cap(b,P(add(J.hip,[0,sp.rH*0.7,0])),sp.rH*0.6,P(add(J.sh,[0,sp.rS*0.6,-0.04])),sp.rS*0.5);sub(b,A_D,q);}}]);
  const hz=Z(J.head);
  L.push([hz*0.9+0.01,()=>{const q=NP();cap(q,P(J.nb),sp.rS*0.62,P(J.head),sp.hs*0.75);partX(q,A_C,{sh:1},circ(NP(),P(J.nb),sp.rS*1.3),bodyQ());
    if(sp.mane){const m=NP();cap(m,P(add(J.nb,[0,sp.rS*0.55,-0.06])),sp.rS*0.22,P(add(J.head,[0,sp.hs*0.75,-0.02])),sp.hs*0.25);part(m,A_D,{sh:0.5});}
    if(sp.bib){const b=NP();cap(b,P(add(J.nb,[0,-sp.rS*0.2,0.05])),sp.rS*0.45,P(add(J.head,[0,-sp.hs*0.4,0.02])),sp.hs*0.4);sub(b,A_B,q);}}]);
  L.push([hz+0.02,()=>{const hs=sp.hs,H=J.head,F=nrm(sub3(J.snout,H)),fc=Z(F),ears=[];
    for(const e of [-1,1]){const b=add(H,[e*hs*0.55,hs*0.6,-hs*0.15]);ears.push([Z(b),b,e]);}
    const earD=(b,e)=>{const q=NP();if(sp.ear==='prick'){const K=sp.earK||0.9,tp=add(b,[e*hs*0.14,hs*K,-hs*0.04]);blob(q,[P(add(b,[-e*hs*0.24,-0.01,hs*0.14])),P(add(b,[e*hs*0.22,-0.01,-hs*0.16])),P(tp)],0.35);part(q,A_C,{sh:0});const i=NP();blob(i,[P(add(b,[-e*hs*0.1,0,hs*0.06])),P(add(b,[e*hs*0.1,0,-hs*0.07])),P(add(b,[e*hs*0.12,hs*K*0.7,-hs*0.03]))],0.35);sub(i,sp.earIn??A_B,q);}/* (2026-11-30: soft-tipped, with some depth so they read side on) */
      else if(sp.ear==='flop'){cap(q,P(add(b,[e*hs*0.15,0,0])),hs*0.28,P(add(b,[e*hs*0.4,-hs*(sp.earK||1.1),0.0])),hs*0.32);part(q,sp.earR??A_C,{sh:0.5});}
      else if(sp.ear==='long'){cap(q,P(add(b,[e*hs*0.05,0,0])),hs*0.22,P(add(b,[e*hs*0.25,hs*(sp.earK||2.2),-hs*0.3])),hs*0.3);part(q,A_C,{sh:0.5});const i=NP();cap(i,P(add(b,[e*hs*0.05,hs*0.2,0.01])),hs*0.1,P(add(b,[e*hs*0.25,hs*(sp.earK||2.2)*0.85,-hs*0.25])),hs*0.15);sub(i,A_F,q);}
      else{circ(q,P(b),hs*(sp.earK||0.38));part(q,A_C,{sh:0});const i=NP();circ(i,P(b),hs*(sp.earK||0.38)*0.55);sub(i,sp.earIn??A_F,q);}};
    ears.sort((a,b)=>a[0]-b[0]);const hd=()=>{const q=NP();circ(q,P(H),hs);cap(q,P(H),hs*0.6,P(J.snout),sp.sr);part(q,A_C,{sh:1.1});
      if(sp.muz){const m=NP();cap(m,P(add(H,mul(F,hs*0.6))),sp.sr*1.05,P(J.snout),sp.sr);sub(m,sp.muz,q);}
      if(sp.mask){const m=NP();cap(m,P(add(H,[-hs*0.6,hs*0.15,hs*0.5])),hs*0.28,P(add(H,[hs*0.6,hs*0.15,hs*0.5])),hs*0.28);sub(m,A_D,q);}
      if(sp.blaze){const m=NP();cap(m,P(add(H,[0,hs*0.6,hs*0.6])),hs*0.15,P(J.snout),sp.sr*0.6);sub(m,A_B,q);}
      if(fc>-0.3){const n=NP();circ(n,P(add(J.snout,mul(F,sp.sr*0.6))),sp.sr*0.55);if(sp.noseR!==undefined)part(n,sp.noseR,{sh:0,ink:D.ink*0.5});else inkF(n);}
      for(const e of [-1,1]){const ep=add(add(H,mul(F,hs*0.6)),[e*hs*0.44,hs*0.14,0]),en=nrm(sub3(ep,H));if(Z(en)<-0.05)continue;const er=hs*(sp.eyeK||0.21),c2=P(ep),q2=NP();circ(q2,c2,er);
        if(sp.glow||sp.mask){D.c.eg=sp.glow?1:0;D.c.em=sp.mask?1:0;}if(sp.glow){part(q2,A_E,{sh:0,ink:D.ink*0.6});const pu=NP();ell(pu,c2,er*0.42,er*0.7);inkF(pu);}else inkF(q2);eyeHi(c2,er);}
      if(J.jaw>0){const m=NP();cap(m,P(add(J.snout,[0,-sp.sr*0.6,-sp.sl*0.2])),sp.sr*0.5,P(add(H,mul(F,hs*0.5))),sp.sr*0.4);part(m,A_F,{sh:0,ink:D.ink*0.7});}};
    for(const [z,b,e] of ears)if(z<Z(H))earD(b,e);hd();for(const [z,b,e] of ears)if(z>=Z(H))earD(b,e);}]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
// ---------------------------------------------------------------- the horse (2026-12-24, the owner: "all NPCS even horses are")
/* a light draught horse, 1.47 m at the withers, built from its own anatomy instead of the dog's four legs: a deep chest, a dipped back, a round croup; the front leg bends at the knee, forward, the hind one at the
   hock, backward; long cannons, a fetlock, a sloped pastern and a hoof that rolls off its toe; an arched neck from the withers to the poll, a long head with a round cheek. Every mass is a row of ellipsoids
   (centre, half sizes: across, up, along), drawn as the hull of each two neighbours, so it is right from every side.
   The walk is a horse's: left hind, left fore, right hind, right fore, a beat apart; the trot on its diagonals. The legs in the order left fore, right fore, left hind, right hind, each foot's path like a
   person's (footP): on the ground it slides back at one steady speed, so nothing skates */
const HWALK=[0.25,0.75,0,0.5],HTROT=[0,0.5,0.5,0],HGAIT={walk:{S:0.66,d:0.62,lift:0.09},trot:{S:0.62,d:0.42,lift:0.17}};
function hoofP(ph,G){ph=((ph%1)+1)%1;if(ph<G.d){const t=ph/G.d;return [G.S/2-G.S*t,0,t>0.72?(t-0.72)/0.28*0.55:0];}
  const t=(ph-G.d)/(1-G.d);return [-G.S/2+G.S*(1-cs(PI*t))/2,G.lift*Math.pow(sn(PI*Math.pow(t,0.85)),1.1),t<0.4?0.55+0.75*t/0.4:t<0.88?1.3*(1-(t-0.4)/0.48):0];}
function hJoints(o){const by=o.bob||0,J={legs:[],br:o.br||0,ear:o.ear||[0,0],jaw:o.jaw||0,by,drop:o.drop||0};
  [[1,1],[-1,1],[1,0],[-1,0]].forEach(([s_,fr],i)=>{const g=o.hoof?o.hoof[i]:[0,0,0],x=s_*(fr?0.115:0.13),fl=g[2]||0,fw=[0,-sn(fl),cs(fl)],dn=[0,-cs(fl),-sn(fl)],z0=(fr?0.45:-0.65)+g[0];
    /* the hoof and the pastern first, from the ground up: turned round the toe, never under the ground */
    const pa=add(mul(dn,0.095),mul(fw,0.055)),hp=[];for(const [u,v,w] of [[0.042,0,0.045],[-0.05,0.01,0.045],[0.078,0.075,0.058],[-0.058,0.075,0.058]])for(const e of [-1,1])hp.push(add(add(pa,[e*w,0,0]),add(mul(fw,u),mul(dn,v))));
    const F0=[x,g[1]-Math.min(...hp.map(p=>p[1])),z0],dz=g[0],at=fr?[x,0.93+by,0.44+0.5*dz]:[x,0.93+by-(o.rest===i?0.03:0),-0.36+0.48*dz],[k,f]=ik2(at,F0,fr?0.43:0.455,fr?0.336:0.42,[0,0,fr?1:-1]);
    J.legs.push({fr,s:s_,at,k,f,hoof:hp.map(p=>add(f,p)),top:fr?[x*0.95,1.08+by,0.42+0.12*dz]:[x*0.95,1.13+by-(o.rest===i?0.02:0),-0.5+0.08*dz]});});
  /* the neck turns at the withers, the head at the poll */
  const np=o.neck||0,N0=[0,1.18+by,0.44],rot=(y,z)=>{const c=cs(np),s=sn(np),yy=y-1.18,zz=z-0.44;return [0,N0[1]+yy*c+zz*s,N0[2]+zz*c-yy*s];};
  J.nk=[[1.20,0.45,0.262],[1.42,0.60,0.195],[1.62,0.755,0.148],[1.785,0.885,0.118]].map(([y,z,r])=>[rot(y,z),r]);const pol=J.pol=rot(1.855,0.925);
  const a=(o.hp??0.84),d=J.hd=[0,-sn(a),cs(a)],n=J.hn=[0,cs(a),sn(a)];J.H=(t,u=0,x=0)=>{t*=1.07;u*=1.12;return [x*1.1,pol[1]+d[1]*t+n[1]*u,pol[2]+d[2]*t+n[2]*u];};
  const bit=J.H(0.5,-0.02);J.head=add(bit,[0,0.18,-0.28]);J.nb=[0,1.25+by,0.42];/* (where the reins and the traces are tied: caleche.js, events.js) */
  const sw=o.tsw||0,lf=o.tl||0;J.tail=[[0,1.335+by,-0.755],[sw*0.05,1.27+by,-0.865-lf*0.1],[sw*0.16,1.04+by+lf*0.05,-0.93-lf*0.22],[sw*0.27,0.78+by+lf*0.1,-0.92-lf*0.3],[sw*0.34,0.56+by+lf*0.14,-0.9-lf*0.34]];return J;}
function drawHorse(J,th){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],side=Math.abs(s),by=J.by;
  const el=(C,r)=>{const p=P(C),hx=Math.hypot(r[0]*c,r[2]*s),a=[];for(let i=0;i<22;i++){const t=i/22*TAU;a.push([p[0]+hx*cs(t),p[1]+r[1]*sn(t)]);}return a;};
  const loft=(q,E)=>{for(let i=0;i<E.length-1;i++)poly(q,hull([...el(...E[i]),...el(...E[i+1])]));return q;};
  const br=J.br*0.012,B=[[0.50,1.13,0.2,0.3,0.2],[0.34,1.12,0.24,0.345,0.2],[0.05,1.095-br,0.27+br,0.305+br,0.2],[-0.22,1.12-br,0.265+br,0.285+br,0.2],[-0.46,1.155,0.265,0.295,0.2],[-0.62,1.11,0.235,0.27,0.17]].map(([z,y,rx,ry,rz])=>[[0,y+by,z],[rx,ry,rz]]);
  const bodyQ=()=>loft(NP(),B),nkE=J.nk.map(([p,r])=>[p,[r*0.58,r,r]]);
  /* a strap: a leather band laid through points on the body, only where the body faces the lens (each point with its outward normal) */
  const strap=(pts,w,clip)=>{const q=NP();for(let i=0;i<pts.length-1;i++){const [a,na]=pts[i],[b,nb]=pts[i+1];if(Z(na)<-0.05||Z(nb)<-0.05)continue;cap(q,P(a),w/2,P(b),w/2);}sub(q,A_E,clip);};
  const ringY=(z,y,rx,ry,k=1.0,a0=0,a1=TAU,m=26)=>Array.from({length:m+1},(_,i)=>{const t=a0+(a1-a0)*i/m;return [[rx*k*cs(t),y+by+ry*k*sn(t),z],[cs(t),sn(t)*0.6,0]];});
  // the tail
  L.push([Z([0,1,-0.95]),()=>{const q=NP(),R=[0.036,0.06,0.078,0.068,0.018];for(let i=0;i<4;i++)cap(q,P(J.tail[i]),R[i],P(J.tail[i+1]),R[i+1]);part(q,A_D,{sh:0.8});
    const h=NP();for(const u of [-0.02,0.022]){h.moveTo(...P(add(J.tail[1],[u,0,u])));h.quadraticCurveTo(...P(add(J.tail[2],[u*1.4,0,u*1.4])),...P(add(J.tail[3],[u,-0.02,u])));}g2clip(q,()=>inkL(h,D.ink*0.35));}]);
  // the legs
  for(const l of J.legs){const zl=Z([l.s*0.2,0,l.fr?0.44:-0.6]);L.push([zl,()=>{const q=NP(),R=l.fr?[0.15,0.108,0.057,0.039,0.047]:[0.205,0.118,0.06,0.043,0.049],mid=mix(l.k,l.f,0.42);
      const pt=[l.top,l.at,l.k,mid,l.f];for(let i=0;i<4;i++)cap(q,P(pt[i]),R[i],P(pt[i+1]),R[i+1]);const hb=mul(add(l.hoof[0],add(l.hoof[1],add(l.hoof[2],l.hoof[3]))),0.25);cap(q,P(l.f),R[4]*0.86,P(hb),0.043);
      const cl_=NP();circ(cl_,P(l.top),l.fr?0.3:0.42);if(zl>0||side<0.5)partX(q,A_C,{sh:0.8},cl_,bodyQ());else part(q,A_C,{sh:0.8});
      const h=NP();poly(h,hull(l.hoof.map(P)));part(h,A_F,{sh:0.3,ink:D.ink*0.85});
      /* (the tendon behind the cannon, the point of the hock: one fine line) */if(side>0.5){const t=NP(),e=l.fr?-1:-1;t.moveTo(...P(add(mix(l.k,l.f,0.25),[0,0,e*0.012])));t.lineTo(...P(add(mix(l.k,l.f,0.8),[0,0,e*0.014])));g2clip(q,()=>inkL(t,D.ink*0.35));}}]);}
  // the body, with its harness: the saddle pad and girth, the strap along the side to the breeching round the quarters
  L.push([0,()=>{const q=bodyQ();part(q,A_C,{sh:2.2});
    strap(ringY(0.17,1.108,0.262,0.325,1.0),0.05,q);const pad=NP();cap(pad,P([0.06,1.425+by,0.17]),0.05,P([-0.06,1.425+by,0.17]),0.05);if(side>0.4)cap(pad,P([0,1.41+by,0.12]),0.045,P([0,1.41+by,0.23]),0.045);sub(pad,A_E,q);
    const sd=[];for(const e of [1,-1])strap([[0.44,0.2],[0.2,0.262],[0,0.27],[-0.22,0.266],[-0.46,0.262]].map(([z,x])=>[[e*x,1.0+by,z],[e,0,0]]),0.036,q);
    
    0;for(const e of [])strap([[[e*0.02,1.45+by,-0.5],[e*0.3,1,0]],[[e*0.17,1.36+by,-0.52],[e,0.5,0]],[[e*0.255,1.18+by,-0.55],[e,0,0]],[[e*0.24,1.0+by,-0.58],[e,0,-0.2]]],0.03,q);
    strap([[[0,1.455+by,-0.5],[0,1,0.01]],[[0,1.41+by,-0.22],[0,1,0.01]],[[0,1.41+by,0.1],[0,1,0.01]]],0.026,q);}]);
  /* (the breeching: a band round the quarters under the tail, hung from the croup, over the near thigh; the collar over the near shoulder) */
  L.push([side>0.35?0.24:Z([0,0,-0.7])+0.01,()=>{const q=bodyQ();for(const l of J.legs)if(!l.fr)cap(q,P(l.top),0.205,P(l.at),0.118);
    strap(Array.from({length:15},(_,i)=>{const t=-PI/2+PI*i/14;return [[0.275*sn(t),1.0+by,-0.44-0.37*cs(t)],[sn(t),0,-cs(t)]];}),0.052,q);
    for(const e of [1,-1])strap([[[e*0.02,1.45+by,-0.5],[e*0.3,1,0]],[[e*0.17,1.36+by,-0.52],[e,0.5,0]],[[e*0.255,1.18+by,-0.55],[e,0,0]],[[e*0.26,1.0+by,-0.58],[e,0,-0.2]]],0.032,q);}]);
  /* (the tug loops: from the girth out to the shafts, 0.46 either side, a hand's width under their tops: they carry them) */
  for(const e of [1,-1])L.push([Z([e*0.42,0,0.17])+0.02,()=>{if(side>0.95){return;}const q=NP();cap(q,P([e*0.27,1.045+by,0.17]),0.018,P([e*0.462,1.0,0.17]),0.022);sub(q,A_E);}]);
  // the neck: the mane along its crest, the collar at its foot
  L.push([Z(J.nk[2][0])*0.9+0.02,()=>{const q=loft(NP(),nkE),nq=NP();partX(q,A_C,{sh:1.4},circ(nq,P(J.nk[0][0]),0.36),bodyQ());
    const N=J.nk,dirs=N.map((x,i)=>{const a=N[Math.max(0,i-1)][0],b=N[Math.min(3,i+1)][0],d=nrm(sub3(b,a));return [0,d[2],-d[1]];});/* (up and back from the neck's line: its crest) */
    if(side>0.35){const up=[],lo=[],e=s>0?1:-1,M=9;for(let i=0;i<=M;i++){const t=0.15+(i/M)*2.95,k=Math.min(2,Math.floor(t)),f=t-k,p=mix(N[k][0],N[k+1][0],f),r=N[k][1]+(N[k+1][1]-N[k][1])*f,u=nrm(mix(dirs[k],dirs[k+1],f));
        up.push(P(add(p,mul(u,r+0.022))));lo.push(P(add(add(p,mul(u,r*(0.0+0.3*(i%2)))),[e*r*0.5,-0.05,0])));}
      const m=NP();blob(m,[...up,P(add(J.pol,[0,0.085,-0.02])),...lo.reverse()],0.7);part(m,A_D,{sh:0.7,ink:D.ink*0.8});}
    else if(c<0){const m=NP();for(let i=0;i<3;i++)cap(m,P(add(N[i][0],mul(dirs[i],N[i][1]))),0.06,P(add(N[i+1][0],mul(dirs[i+1],N[i+1][1]))),0.055);part(m,A_D,{sh:0.5,ink:D.ink*0.8});}
    }]);
  /* the collar: a padded ring round the foot of the neck, leaning back to the withers */
  L.push([side>0.35?0.25:Z(J.nk[2][0])*0.9+0.021,()=>{const q=loft(NP(),nkE);for(const l of J.legs)if(l.fr)cap(q,P(l.top),0.15,P(l.at),0.108);
    const cu=nrm([0,0.86,-0.5]),cc=add(J.nk[0][0],[0,-0.03,0.06]),cp=[];for(let i=0;i<=24;i++){const t=i/24*TAU;cp.push([add(cc,add([0.185*cs(t),0,0],mul(cu,0.275*sn(t)))),add([cs(t),0,0],add(mul(cu,sn(t)*0.6),[0,0,0.35]))]);}
    const whole=NP();whole.addPath(q);whole.addPath(bodyQ());strap(cp,0.075,whole);}]);
  // the head
  const H=J.H;L.push([Z(H(0.2))*0.9+0.06,()=>{const E=(t,u,r0,kx)=>{const r=r0*1.1;return [H(t,u),[r*kx,r,r]];},hq=loft(NP(),[E(0,0,0.092,0.8),E(0.16,-0.03,0.115,0.72),E(0.33,-0.012,0.08,0.8),E(0.49,-0.004,0.062,0.95),E(0.57,-0.006,0.064,0.98)]);
    if(J.jaw)poly(hq,hull([...el(H(0.3,-0.05),[0.045,0.05,0.05]),...el(H(0.53,-0.075-0.03*J.jaw),[0.045,0.03,0.03])]));
    const ear=e=>{const an=J.ear[e>0?0:1],b=H(-0.045,0.055,e*0.052),dr=nrm(add(add(mul(J.hd,-0.92*cs(an)-0.1),mul(J.hn,0.55-1.1*sn(an))),[e*0.16,0,0])),tp=add(b,mul(dr,0.165)),q=NP(),ac=nrm(crs(dr,[1,0,0])),w=0.036;
      blob(q,hull([P(add(b,mul(ac,w))),P(add(b,mul(ac,-w))),P(add(b,[w*0.8,0,0])),P(add(b,[-w*0.8,0,0])),P(add(mix(b,tp,0.5),mul(ac,w*0.95))),P(add(mix(b,tp,0.5),mul(ac,-w*0.95))),P(add(mix(b,tp,0.5),[w*0.7,0,0])),P(add(mix(b,tp,0.5),[-w*0.7,0,0])),P(tp)]),0.45);part(q,A_C,{sh:0.4,ink:D.ink*0.85});
      if(c>-0.3){const i=NP();cap(i,P(mix(b,tp,0.3)),0.014,P(mix(b,tp,0.78)),0.006);sub(i,A_D,q);}};
    const es=[-1,1].sort((a,b)=>a*s-b*s);if(c<-0.3){part(hq,A_C,{sh:1.2});es.forEach(ear);const m=NP();cap(m,P(H(-0.05,0.07)),0.05,P(H(0.02,0.03)),0.05);part(m,A_D,{sh:0.3,ink:D.ink*0.7});return;}
    ear(es[0]);partX(hq,A_C,{sh:1.2},circ(NP(),P(J.nk[3][0]),0.125),loft(NP(),nkE));
    {const m=NP();poly(m,hull([...el(H(0.5,-0.006),[0.066,0.064,0.064]),...el(H(0.62,-0.01),[0.07,0.075,0.075])]));sub(m,A_X,hq);}
    /* the bridle: over the poll, across the brow, round the nose; the bit's ring at the corner of the mouth */
    for(const e of [1,-1]){const n0=[e,0,0];strap([[H(-0.03,0.0,e*0.075),n0],[H(0.2,-0.045,e*0.085),n0],[H(0.47,-0.028,e*0.062),n0]],0.022,hq);}
    strap(Array.from({length:13},(_,i)=>{const t=-PI*0.1+PI*1.2*i/12;return [H(0.4,0.074*sn(t)-0.006,0.07*cs(t)),add([cs(t),0,0],mul(J.hn,sn(t)))];}),0.026,hq);
    strap(Array.from({length:9},(_,i)=>{const t=PI*i/8;return [H(0.055,0.02+0.075*sn(t),0.08*cs(t)),add([cs(t),0,0],mul(J.hn,sn(t)))];}),0.02,hq);
    for(const e of [1,-1])if(e*s>0.25){const r=NP();circ(r,P(H(0.49,-0.028,e*0.06)),0.017);inkL(r,D.ink*0.5);}
    /* the nostrils and the mouth's line, the forelock, the eyes (theirs the shader draws, near) */
    for(const e of [1,-1]){const nn=[e*0.75,0.1,0.55];if(Z(nn)<0.12)continue;const q=NP();ell(q,P(H(0.585,0.022,e*0.036)),0.011+0.006*side,0.016,-0.4*Math.sign(s||1));inkF(q);}
    if(side>0.35){const e=s>0?1:-1,m=NP();m.moveTo(...P(H(0.635,-0.03,e*0.03)));m.quadraticCurveTo(...P(H(0.55,-0.045,e*0.05)),...P(H(0.49,-0.034,e*0.055)));g2clip(hq,()=>inkL(m,D.ink*0.6));
      const j=NP();j.moveTo(...P(H(0.1,-0.115,e*0.08)));j.quadraticCurveTo(...P(H(0.27,-0.13,e*0.08)),...P(H(0.285,-0.035,e*0.07)));g2clip(hq,()=>inkL(j,D.ink*0.45));}
    {const m=NP();cap(m,P(H(-0.06,0.075)),0.034,P(H(0.05,0.088)),0.034);cap(m,P(H(0.05,0.088)),0.034,P(H(0.145,0.082,0.012)),0.012);part(m,A_D,{sh:0.4,ink:D.ink*0.7});}
    ear(es[1]);
    for(const e of [-1,1]){const nn=[e*0.92,0.1,0.34];if(Z(nn)<0.14)continue;const p=P(H(0.165,0.034,e*(side<0.3?0.076:0.07))),q=NP(),r=0.037;circ(q,p,r);inkF(q);(D.c.eyes||(D.c.eyes=[])).push(p[0],p[1],r);}}]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
function horseClips(){const W=u=>sn(u*TAU),st=(i)=>[[0.03,0,0],[-0.07,0,0],[0.07,0,0],[-0.11,0,0]][i],all=[0,1,2,3];
  const go=(G,ph,o)=>u=>hJoints({hoof:ph.map(f=>hoofP(u+f,G)),...o(u)});
  return {idle:{n:4,dur:4.2,f:u=>hJoints({hoof:all.map(st),br:0.5+0.5*W(u),tsw:0.7*W(u),neck:0.02*W(u),ear:u>=0.25&&u<0.5?[0.5,0]:u>=0.75?[0,0.6]:[0,0.05]})},
    idle2:{n:4,dur:5,f:u=>hJoints({hoof:all.map(i=>i===3?[0.1,0.015,0.75]:st(i)),rest:3,br:0.5+0.5*W(u),neck:-0.26+0.02*W(u),hp:0.95,tsw:u>=0.5&&u<0.75?-1:0.1,ear:[0.75,0.6+0.2*W(u)]})},/* (a hind leg resting on its toe, the head low, the ears aside: a doze) */
    walk:{n:8,dur:1,f:go(HGAIT.walk,HWALK,u=>({bob:0.012*cs(u*TAU*2),neck:-0.05+0.05*cs(u*TAU*2+0.5),tsw:0.35*W(u),ear:[0.05,0.1]}))},
    run:{n:8,dur:0.62,f:go(HGAIT.trot,HTROT,u=>({bob:0.03*cs(u*TAU*2+2.6),neck:0.1,hp:0.9,tl:0.5,tsw:0.25*W(u),ear:[-0.05,-0.05]}))},
    sniff:{n:2,dur:1.6,f:u=>hJoints({hoof:[[0.16,0,0],[-0.1,0,0],[0.03,0,0],[-0.05,0,0]],neck:-1.62-0.03*W(u+0.25),hp:1.25,jaw:u<0.5?0:1,tsw:u<0.5?0.4:-0.4,ear:[0.2,0.3]})},
    bark:{n:2,dur:0.7,f:u=>hJoints({hoof:all.map(st),neck:u<0.5?0.12:-0.1,hp:u<0.5?0.62:0.95,jaw:u<0.5?1:0,tsw:0.5,ear:[-0.1,-0.1]})}};}
/* a bird: a body from breast to tail, a round head and its beak, thin legs, the wings folded on its side or spread in the air */
function bJoints(sp,o){const C=[0,sp.legH+sp.br+(o.bob||0),0],pit=o.pitch||0;const B=add(C,R3([0,sp.br*0.3,sp.bl*0.55],pit,0,0)),T=add(C,R3([0,sp.br*0.15,-sp.bl*0.85],pit,0,0));
  const head=o.head||add(B,[0,sp.nh,sp.bl*0.1]);return {C,B,T,head,beak:add(head,[0,o.peck?-sp.hr*0.6:-sp.hr*0.1,sp.hr+sp.bk]),feet:o.feet||[[sp.lw,0,0.02],[-sp.lw,0,-0.02]],flap:o.flap,fly:o.fly};}
function drawBird(J,th,sp,o){if(!OLDA)D.ink*=0.8;const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[];
  if(!J.fly)for(const f of J.feet){L.push([Z(f)-0.05,()=>{const q=NP(),hp=add(J.C,[f[0],-sp.br*0.5,0]);cap(q,P(hp),sp.lr*1.4,P(add(f,[0,0.01,0])),sp.lr);cap(q,P(f),sp.lr*1.2,P(add(f,[0,0,sp.lr*5])),sp.lr*0.9);part(q,A_F,{sh:0,ink:D.ink*0.7});}]);}
  const wing=(e)=>{const sh=add(J.C,[e*sp.br*0.6,sp.br*0.35,sp.bl*0.15]);if(J.fly){const a=J.flap*0.9,sp2=sp.span/2,tip=add(sh,[e*sp2*cs(a),sp2*sn(a),-sp.bl*0.25]),mid=add(sh,[e*sp2*0.5*cs(a*0.6),sp2*0.5*sn(a*0.6),0.02]);
      const pts=[sh,mid,tip,add(tip,[-e*0.04,-0.01,-0.08]),add(mid,[0,-0.01,-sp.bl*0.45]),add(sh,[0,-0.02,-sp.bl*0.5])].map(P);return [Z(mid),()=>{const q=NP();blob(q,hull(pts),0.25);part(q,A_C,{sh:0.8});const t=NP();cap(t,P(tip),0.02,P(mix(tip,mid,0.35)),0.03);sub(t,sp.tipR??A_D,q);}];}
    const a=add(sh,[e*0.01,0,0.02]),b=add(J.T,[e*sp.br*0.5,sp.br*0.15,0.02]);return [Z(a)+e*0.001,()=>{const q=NP();cap(q,P(a),sp.br*0.6,P(b),sp.br*0.35);part(q,sp.wingR??A_D,{sh:0.5});}];};
  const wL=wing(1),wR=wing(-1);L.push(wL,wR);
  L.push([0,()=>{const q=NP();cap(q,P(J.T),sp.br*0.55,P(J.C),sp.br);cap(q,P(J.C),sp.br,P(J.B),sp.br*0.85);part(q,A_C,{sh:1.4});
    const t=NP(),dr=OLDA||J.fly?0.02:0.02+sp.tl*0.55,tw=OLDA?0.5:0.38,ty=OLDA?0.01:sp.br*0.2;poly(t,[P(add(J.T,[sp.br*0.45,ty,0])),P(add(J.T,[-sp.br*0.45,ty,0])),P(add(J.T,[-sp.br*tw,-dr,-sp.tl])),P(add(J.T,[sp.br*tw,-dr,-sp.tl]))]);part(t,sp.tailR??A_D,{sh:0});
    if(sp.breast&&(OLDA||c>-0.5)){const b=NP();cap(b,P(add(J.B,[0,-sp.br*0.3,0.02])),sp.br*0.6,P(add(J.C,[0,-sp.br*0.4,0.0])),sp.br*0.6);sub(b,A_B,q);}}]);
  L.push([Z(J.head)+0.01,()=>{const q=NP();cap(q,P(J.B),sp.br*0.5,P(J.head),sp.hr*0.8);circ(q,P(J.head),sp.hr);{const bq=cap(NP(),P(J.C),sp.br,P(J.B),sp.br*0.85);partX(q,sp.headR??A_C,{sh:0.8},circ(NP(),P(J.B),sp.br*0.95),bq);}/* (no seam where the neck leaves the breast) */
    if(!OLDA&&sp.collar!==undefined){const b=NP(),m=P(mix(J.B,J.head,0.42)),w=sp.hr*1.4;poly(b,[[m[0]-w,m[1]-0.008],[m[0]+w,m[1]-0.008],[m[0]+w,m[1]+0.008],[m[0]-w,m[1]+0.008]]);sub(b,sp.collar,q);}
    if(sp.neckR!==undefined){const b=NP();cap(b,P(J.B),sp.br*0.5,P(mix(J.B,J.head,0.6)),sp.hr*0.7);sub(b,sp.neckR,q);}
    const bq=NP(),bd=nrm(sub3(J.beak,J.head));poly(bq,[P(add(J.head,add(mul(bd,sp.hr*0.7),[0,sp.bkW,0]))),P(add(J.head,add(mul(bd,sp.hr*0.7),[0,-sp.bkW,0]))),P(J.beak)]);if(sp.bkW>0.012){}part(bq,sp.beakR??A_F,{sh:0,ink:D.ink*0.6});
    for(const e of [-1,1]){const ep=add(J.head,[e*sp.hr*0.6,sp.hr*0.18,sp.hr*0.5]);if(Z(nrm(sub3(ep,J.head)))<-0.1)continue;const q2=NP(),c2=P(ep);circ(q2,c2,sp.hr*0.27);inkF(q2);eyeHi(c2,sp.hr*0.27);}}]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
/* the monkeys and the bunnies of the events: little sitters */
function drawMonkey(o,th){if(!OLDA)D.ink*=0.85;const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],k=o.k||1;
  const hip=o.hip||[0,0.08*k,0],ch=o.ch||add(hip,[0,0.2*k,0.02]),hd=o.hd||add(ch,[0,0.14*k,0.03]);
  const lim=(a,b,cc,r)=>{const q=limb(NP(),[P(a),P(b),P(cc)],[r,r*0.9,r*0.8]);partX(q,A_C,{sh:0.6},circ(NP(),P(a),r*2.4),cap(NP(),P(hip),0.085*k,P(ch),0.075*k));const h=NP();circ(h,P(cc),r*1.1);part(h,A_X,{sh:0});};/* (one shape; no seam at the shoulder or the hip) */
  L.push([Z(add(hip,[0,0,-0.15]))-0.05,()=>{const q=NP();const t=o.tail||[add(hip,[0,0,-0.06]),add(hip,[0.08,-0.06,-0.2]),add(hip,[0.18,-0.07,-0.3]),add(hip,[0.22,-0.03,-0.38])];for(let i=0;i<t.length-1;i++)cap(q,P(t[i]),0.018*k,P(t[i+1]),0.014*k);part(q,A_C,{sh:0});}]);
  for(const e of [-1,1]){const kn=o.knee?o.knee(e):add(hip,[e*0.08*k,0.12*k,0.13*k]),ft=o.foot?o.foot(e):add(hip,[e*0.07*k,-0.07*k,0.17*k]);L.push([Z(kn)*0.7,()=>lim(add(hip,[e*0.05*k,0,0]),kn,ft,0.035*k)]);
    const sh=add(ch,[e*0.07*k,0.06*k,0]),el=o.elbow?o.elbow(e):add(sh,[e*0.05*k,-0.1*k,0.07*k]),ha=o.hand?o.hand(e):add(hip,[e*0.1*k,0.07*k,0.17*k]);L.push([Z(el)*0.9+0.05,()=>lim(sh,el,ha,0.03*k)]);}
  L.push([0,()=>{const q=NP();cap(q,P(hip),0.085*k,P(ch),0.075*k);part(q,A_C,{sh:1.4});if(!OLDA&&c<-0.3)return;const b=NP();cap(b,P(add(hip,[0,0.02*k,0.04*k])),0.05*k,P(add(ch,[0,-0.02*k,0.04*k])),0.045*k);sub(b,A_B,q);}]);
  L.push([Z(hd)+0.03,()=>{const hs=0.085*k*(o.baby?1.25:1);for(const e of [-1,1]){const ep=add(hd,[e*hs*1.05,hs*0.1,-hs*0.1]);if(Z(nrm(sub3(ep,hd)))>-0.6){const q=NP();circ(q,P(ep),hs*0.35);part(q,A_X,{sh:0});}}
    const q=NP();circ(q,P(hd),hs);part(q,A_C,{sh:1});const f=[0,-hs*0.1,hs*0.75],fz=cs(th);if(fz>-0.3){const fp=NP();ell(fp,P(add(hd,f)),hs*0.7*Math.max(0.35,Math.abs(fz))+0.004,hs*0.65);sub(fp,A_X,q);inkL(fp,D.ink*0.5);
      for(const e of [-1,1]){const ep=add(hd,[e*hs*0.3,hs*0.1,hs*0.85]);if(Z(nrm(sub3(ep,hd)))<0)continue;const d=NP(),c2=P(ep),er=hs*(OLDA?0.16:0.2);circ(d,c2,er);inkF(d);eyeHi(c2,er);}
      const m=NP(),a=P(add(hd,[-hs*0.2,-hs*0.4,hs*0.8])),b=P(add(hd,[hs*0.2,-hs*0.4,hs*0.8]));m.moveTo(a[0],a[1]);m.lineTo(b[0],b[1]);inkL(m,D.ink*0.6);}}]);
  if(o.food)L.push([Z(o.food)+0.05,()=>{const q=NP();circ(q,P(o.food),0.028*k);part(q,A_F,{sh:0});}]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
/* the animal kits: their clips (frames over the cycle, seconds), drawn by the generic body above with their own proportions */
function aniKit(name,o){o=!OLDA&&beast(name,o)||o;const clips={},cellsBy={},TR=[];let s=0;
  for(const k in o.clips){const c=o.clips[k];if(c.alias)continue;const n=c.n||1,Js=[];for(let f=0;f<n;f++)Js.push(c.f(f/n));
    clips[k]={s,n,fps:n/(c.dur||1),dur:c.dur||1,src:k};for(const J of Js)TR.push(o.track?o.track(J):[]);s+=n;
    const cells=new Int32Array(n*5);cellsBy[k]={n,cells};Js.forEach((J,f)=>VIEWS.forEach((th,v)=>{cells[f*5+v]=cell(o.boxV&&!OLDA?o.boxV(c.box||o.box,th):c.box||o.box,o.ppm,()=>{if(OLDA&&o.old)o.old(k,f/n,th);else o.draw(J,th);},o.meta);}));}/* (o.old: the drawing of before 2026-12-24, in the same places) */
  for(const k in o.clips){const c=o.clips[k];if(!c.alias)continue;const q=clips[c.alias];clips[k]={...q,src:c.alias};}
  const tn=TR[0]?TR[0].length:0,trk=new Float32Array(Math.max(1,s*tn*3));TR.forEach((t,i)=>t.forEach((p,k)=>trk.set(p,(i*tn+k)*3)));
  return FKITS[name]={name,flat:1,spec:o.spec||{},clips,cells:cellsBy,tn,trk,ks:1,stride:o.stride||1,runStride:o.runStride,trotStride:o.trotStride,flapN:o.flapN||0,hr:o.hr||0.05,look:o.look};}
const hx=(v,k)=>{const r=Math.min(255,((v>>16)&255)*k),g=Math.min(255,((v>>8)&255)*k),b=Math.min(255,(v&255)*k);return (r<<16)|(g<<8)|b;};
const lookOf=(f,fl=0)=>b=>({pal:f(b.look||{a:[0,0,0],b:[0,0,0]}),flags:fl});
/* (a box as wide as the animal is from that side: the room saved goes into sharper pictures) */
const BOXB=(b,th)=>{const w=b[2]*(Math.abs(sn(th))<0.1?0.62:1);return [b[0]+(b[2]-w)/2,b[1],w,b[3]];},BOXV=(b,th)=>{const k=Math.max(Math.abs(sn(th)),0.42+0.42*Math.abs(sn(th))),w=b[2]*Math.min(1,k);return [b[0]+(b[2]-w)/2,b[1],w,b[3]];};
function quadKit(name,sp0,o){const OC=quadClips(sp0,o,WALK4,o.clips),oldD=(k,u,th)=>{const c=OC[k]||OC.idle;drawQuad((c.f||OC.idle.f)(u),th,sp0,{});};if(OLDA)return aniKit(name,{clips:OC,ppm:o.ppm||56,box:o.box,draw:(J,th)=>drawQuad(J,th,sp0,{}),track:o.track===false?null:t=>[t.head,t.nb],...strides(sp0),look:o.look,spec:o.spec});
  if(o.horse)return aniKit(name,{clips:{...horseClips(),gallop:{alias:'run'},trot:{alias:'run'},eat:{alias:'sniff'},low:{alias:'sniff'},greet:{alias:'bark'},sit:{alias:'idle'}},ppm:56,box:o.box,boxV:(b,th)=>{const a=Math.abs(sn(th));return a<0.1?[-0.56,b[1],1.12,b[3]]:a<0.9?[-1.02,b[1],2.12,b[3]]:[-1.58,b[1],2.72,b[3]];},old:oldD,draw:drawHorse,track:t=>[t.head,t.nb],
    stride:HGAIT.walk.S/HGAIT.walk.d,runStride:HGAIT.trot.S/HGAIT.trot.d/0.62,trotStride:HGAIT.trot.S/HGAIT.trot.d/0.62,look:o.look,spec:o.spec});
  const sp={...sp0,...(o.n||{})};return aniKit(name,{clips:quadClips(sp,o,WALKN,o.clipsN?o.clipsN(sp):o.clips),ppm:o.ppmN||(o.ppm||56)*1.25,box:o.box,boxV:BOXV,old:oldD,draw:(J,th)=>drawQuad(J,th,sp,{}),track:o.track===false?null:t=>[t.head,t.nb],...strides(sp),look:o.look,spec:o.spec});}
const strides=sp=>{const A=sp.A||sp.H*0.32;return {stride:4*A,runStride:4*A*1.7/0.5,trotStride:4*A*1.7/0.5};};
function quadClips(sp,o,W4,extra){const Q2=(u,x)=>qJoints(sp,x);const A=sp.A||sp.H*0.32,lift=sp.H*0.18;
  const clips={idle:{n:1,f:u=>Q2(u,{tail:0,tsw:0.15})},walk:{n:6,dur:1,f:u=>Q2(u,{paws:gaitPaws(u,A,lift,W4),bob:0.01*cs(u*TAU*2),tsw:0.3*sn(u*TAU)})},
    run:{n:6,dur:0.5,f:u=>Q2(u,{paws:gaitPaws(u,A*1.7,lift*1.6,o.run||TROT),bob:0.025*Math.abs(cs(u*TAU)),tail:0.2,tsw:0.1*sn(u*TAU)})},
    sniff:{n:2,dur:0.8,f:u=>Q2(u,{neck:-(sp.na+0.55),snout:0.5,tail:0.2,tsw:0.4*sn(u*TAU)})},
    sit:{n:1,f:u=>{const hip=[0,sp.rH*0.9,-sp.L*0.3],sh=[0,sp.H*0.88+sp.rS*0.5,sp.L*0.22];return Q2(u,{hip,sh,paws:[[0,0,0],[0,0,0],[sp.w*0.3,0,sp.L*0.55],[sp.w*0.3,0,sp.L*0.55]],tail:-0.6,neck:0.15});}},
    bark:{n:2,dur:0.4,f:u=>Q2(u,{jaw:u<0.5?1:0,neck:0.2,tail:0.4,tsw:0.5*sn(u*TAU)})},...(extra||{})};
  clips.gallop={alias:'run'};clips.trot={alias:'run'};clips.eat={alias:'sniff'};clips.low={alias:'sniff'};clips.idle2={alias:'idle'};clips.greet={alias:'bark'};return clips;}
function birdKit(name,sp0,o){const sp=OLDA?sp0:{...sp0,...(o.n||{})},Bo=x=>bJoints(sp0,x||{});const B2=(x)=>bJoints(sp,x||{});
  const clips=o.fly?{fly:{n:5,f:u=>B2({fly:1,flap:(u*5/4)*2-1})}}:{idle:{n:1,f:()=>B2()},walk:{n:4,dur:0.5,f:u=>{const p=u*TAU;return B2({bob:0.008*Math.abs(sn(p)),feet:[[sp.lw,0.02*Math.max(0,sn(p)),0.04*sn(p)],[-sp.lw,0.02*Math.max(0,-sn(p)),-0.04*sn(p)]],head:add([0,sp.legH+sp.br*1.3,sp.bl*0.5+0.025*sn(p*2)],[0,sp.nh,0])});}},
    peck:{n:2,dur:0.5,f:u=>B2(u<0.5?{pitch:0.6,head:[0,sp.legH*0.4+sp.hr,sp.bl*0.9],peck:1}:{pitch:0.3,head:[0,sp.legH+sp.br*1.1,sp.bl*0.75]})},
    bob:{n:2,dur:0.6,f:u=>B2({head:[0,sp.legH+sp.br*1.3+sp.nh*(u<0.5?1:0.7),sp.bl*0.5+(u<0.5?0.03:-0.01)]})}};
  if(!o.fly){clips.hop={alias:'walk'};}else{clips.still={alias:'fly'};clips.idle={alias:'fly'};}
  return aniKit(name,{clips,ppm:OLDA?o.ppm||100:o.ppmN||o.ppm||100,boxV:o.fly?undefined:BOXB,box:o.box,draw:(J,th)=>drawBird(J,th,OLDA?sp0:sp,{}),track:o.fly?null:J=>[J.head],flapN:o.fly?5:0,look:o.look,stride:0.35,spec:o.spec});}
const EYEW=0xf6f4ee;
function registerAnimals(){
  const PEN={NP,cap,circ,ell,blob,poly,part,partX,sub,inkL,inkF,eyeHi,fillR,limb,add,sub3,mul,nrm,mix,ik2,R3,ink:()=>D.ink,setInk:v=>{D.ink=v;},cell:()=>D.c,lookOf,qJoints,bJoints,gaitPaws,quadClips,strides,hx,BOXV,BOXB,drawQuad,drawBird,drawHorse,drawMonkey,horseClips,WALKN,TROT,isOld:()=>OLDA};pen(PEN);/* (beasts2d.js) */
  const dogLook=lookOf(L=>[L.a[2]||0xc0743a,L.b[0]||0xf0e6d8,0x2a2420,0x1a1414,0xf0e6d8,EYEW]);
  /* (2026-11-30, cuter: every animal a big round head, big eyes with a highlight, a short snout or beak, a round body on short legs, a
     fluffier tail; the strides follow the shorter legs (quadKit: 4 × A, A from H). More dogs: a pug, a fluffy poodle, a corgi) */
  const DOGB={H:0.34,L:0.38,rS:0.15,rH:0.145,w:0.08,nk:0.13,na:1.0,hs:0.13,sl:0.05,sr:0.05,sa:0.2,lr:0.034,tl:0.24,tr:0.034,ta:0.9,tc:0.35,tn:3,belly:1,bib:1};
  quadKit('shiba',{...DOGB,ear:'prick',earK:0.85,muz:A_B,ta:1.4,tc:0.6,bushy:1,tr:0.028,sock:1},{box:[-0.75,-0.04,1.5,1.0],look:dogLook});
  quadKit('dogP',{...DOGB,ear:'prick',earK:1.0,muz:A_B,sock:1,bushy:1,tr:0.026},{box:[-0.75,-0.04,1.5,1.0],/* (2026-12-25) asleep, flat out: the strays by the fair's generator (warmspots.js) */clips:{curl:{n:1,f:u=>qJoints({...DOGB,nk:0.05,na:0.05,ta:-0.3,tc:0.5},{hip:[0,0.125,-0.17],sh:[0,0.115,0.17],paws:[[0.03,0,0.1],[0.03,0,0.1],[0,0,0.12],[0,0,0.12]],tail:-1.0,neck:-0.35,snout:0.25})}},look:dogLook});
  quadKit('dogF',{...DOGB,ear:'flop',earK:1.05,muz:0,ta:0.5,tc:-0.1,tr:0.038},{box:[-0.75,-0.04,1.5,1.0],clips:{curl:{n:1,f:u=>qJoints({...DOGB,nk:0.05,na:0.05,ta:-0.3,tc:0.5},{hip:[0,0.125,-0.17],sh:[0,0.115,0.17],paws:[[0.03,0,0.1],[0.03,0,0.1],[0,0,0.12],[0,0,0.12]],tail:-1.0,neck:-0.35,snout:0.25})}},look:dogLook});
  quadKit('dogLow',{...DOGB,H:0.16,L:0.38,rS:0.13,rH:0.125,lr:0.036,ear:'flop',earK:1.25,ta:0.6,tc:0.1,sl:0.06,hs:0.12},{box:[-0.7,-0.04,1.4,0.75],clips:{curl:{n:1,f:u=>qJoints({...DOGB,H:0.16,rS:0.13,rH:0.125,hs:0.12,nk:0.05,na:0.05,ta:-0.3,tc:0.5},{hip:[0,0.11,-0.17],sh:[0,0.1,0.17],paws:[[0.03,0,0.1],[0.03,0,0.1],[0,0,0.12],[0,0,0.12]],tail:-1.0,neck:-0.35,snout:0.25})}},look:dogLook});
  quadKit('dogPug',{...DOGB,H:0.22,L:0.3,rS:0.15,rH:0.15,hs:0.14,sl:0.012,sr:0.06,lr:0.036,ear:'flop',earK:0.55,muz:A_D,ta:1.5,tc:0.9,tl:0.13,tr:0.034,bib:0},{box:[-0.6,-0.04,1.2,0.8],look:dogLook});
  quadKit('dogFluff',{...DOGB,lr:0.042,rS:0.16,rH:0.155,ear:'flop',earK:1.2,ta:1.1,tc:0.2,tl:0.2,tr:0.05,bushy:1,bib:0,sl:0.06},{box:[-0.75,-0.04,1.5,1.0],look:dogLook});
  quadKit('dogCorgi',{...DOGB,H:0.15,L:0.38,rS:0.14,rH:0.14,lr:0.036,hs:0.125,ear:'prick',earK:1.25,muz:A_B,sock:1,ta:0.7,tl:0.06,tr:0.04,tn:1},{box:[-0.7,-0.04,1.4,0.8],look:dogLook});
  /* the fox (2026-12-27: wildtalk.js): lower and longer than the dogs, a fine long snout, big ears, black stockings, a full tail held low with a white tip */
  quadKit('fox',{H:0.27,L:0.4,rS:0.118,rH:0.112,w:0.065,nk:0.11,na:0.75,hs:0.112,sl:0.085,sr:0.034,sa:0.22,lr:0.026,tl:0.44,tr:0.04,ta:-0.25,tc:0.12,tn:4,bushy:1,tip:1,belly:1,bib:1,muz:A_B,sock:1,sockC:A_D,ear:'prick',earK:1.25,earIn:A_D,eyeK:0.22},
    {box:[-0.95,-0.04,1.8,0.9],n:{ik:0.85,trs:[0.035,0.06,0.078,0.074,0.03],tuck:0.03},look:lookOf(L=>[L.a[2]||0xc85a24,0xf6eee2,0x2a201c,0x1a1414,0,0xffe08a])});
  const CAT={H:0.16,L:0.22,rS:0.085,rH:0.095,w:0.045,nk:0.06,na:1.0,hs:0.085,sl:0.012,sr:0.03,lr:0.02,tl:0.3,tr:0.02,ta:1.3,tc:0.25,tn:4,ear:'prick',earK:0.85,earIn:A_X,belly:1,eyeK:0.27,glow:1,noseR:A_X};
  quadKit('cat',CAT,
    {box:[-0.45,-0.03,0.9,0.62],ppm:80,ppmN:115,n:{ik:0.8,trs:[0.021,0.02,0.019,0.018,0.015],tuck:0.05},look:lookOf(L=>[L.a[2],L.b[0],0x1a1a1e,0x1a1a1e,0xd88a92,0xc8ff50],1),track:false,clips:{hiss:{n:1,f:u=>qJoints(CAT,{bob:0.05,tail:0.6})},
      loaf:{n:1,f:u=>qJoints({...CAT,nk:0.05,na:0.6,ta:-0.1,tc:0.1},{hip:[0,0.075,-0.11],sh:[0,0.085,0.11],paws:[[0,0,0.06],[0,0,0.06],[0,0,0.1],[0,0,0.1]],tail:-1.2})}}});
  quadKit('rat',{H:0.05,L:0.11,rS:0.04,rH:0.05,w:0.025,nk:0.025,na:0.35,hs:0.04,sl:0.022,sr:0.014,sa:0.2,lr:0.01,tl:0.16,tr:0.006,ta:0.1,tc:-0.05,tn:3,ear:'round',earK:0.55,tailR:A_F,belly:1,noseR:A_F,eyeK:0.25},
    {box:[-0.34,-0.02,0.68,0.22],ppm:100,ppmN:240,n:{ik:0.75,tl:0.17,rH:0.044,tuck:0.02,earK:0.6},track:false,look:lookOf(L=>[L.a[2]||0x5a524c,hx(L.a[2]||0x5a524c,1.4),0x2a2624,0xd88a92,0,EYEW])});
  const RAC={H:0.17,L:0.28,rS:0.11,rH:0.14,w:0.07,nk:0.05,na:0.5,hs:0.095,sl:0.03,sr:0.024,sa:0.2,lr:0.03,tl:0.3,tr:0.05,ta:0.25,tc:-0.05,tn:4,ear:'round',earK:0.42,earIn:A_B,mask:1,muz:A_B,ring:1,glow:1,eyeK:0.24};
  quadKit('raccoon',RAC,
    {box:[-0.6,-0.03,1.2,0.6],ppm:75,ppmN:110,n:{ik:0.8,trs:[0.045,0.055,0.055,0.05,0.03],tuck:0.03},look:lookOf(L=>[0x6e6e74,0xd8d8dc,0x1a1a1e,0x2a2a2e,0,0xfff0a0],1),clips:{eat:{n:2,dur:0.5,f:u=>qJoints(RAC,{neck:-0.9,snout:0.4+(u<0.5?0.15:0)})}}});
  quadKit('squirrel',{H:0.07,L:0.11,rS:0.052,rH:0.065,w:0.03,nk:0.04,na:0.9,hs:0.048,sl:0.012,sr:0.016,lr:0.013,tl:0.22,tr:0.042,ta:1.4,tc:0.5,tn:4,bushy:1,ear:'prick',earK:0.75,belly:1,eyeK:0.25},
    {box:[-0.35,-0.02,0.7,0.45],ppm:110,ppmN:190,n:{ik:0.8,ta:0.55,tcs:[0,0.95,0.25,-1.5],tl:0.25,trs:[0.016,0.034,0.044,0.044,0.024],tuck:0.03},track:false,look:lookOf(()=>[0x8a5a3a,0xe8d8c0,0x6a4028,0x2a1a12,0,EYEW])});
  /* the horse (2026-11-30): a proper horse again, longer in the body and slimmer, on long legs, a long neck, its head a size up with big
     eyes and a shorter muzzle; it was a barrel on stilts */
  quadKit('horse',{H:1.0,L:1.15,rS:0.31,rH:0.33,w:0.15,nk:0.74,na:1.0,hs:0.18,sl:0.3,sr:0.105,sa:0.7,lr:0.052,tl:0.7,tr:0.075,ta:-1.05,tc:-0.1,tn:3,ear:'prick',earK:0.75,mane:1,muz:A_X,hoof:1,tailR:A_D,noseR:A_X,eyeK:0.19,A:0.26},
    {box:[-1.6,-0.05,3.2,2.45],ppm:40,horse:1,run:TROT,look:b=>{const L=b.look||{a:[0,0,0],b:[0,0,0]},f=OLDA?[L.a[2],L.b[0],L.a[1],L.b[2],L.b[1],EYEW]:[L.a[2],L.b[0],L.a[1],L.b[2],L.b[1],L.tack===0||b.s===1?L.a[2]:(L.a[2]>>16&255)<70?0x7a4426:0x2c1c16];return {pal:f,flags:0};}});/* (role 5 the harness's leather: dark, tan on a dark coat; the coat's own colour, so not seen, for a horse out of harness: look.tack 0, and events.js's ridden one) */
  birdKit('pigeon',{legH:0.035,br:0.066,bl:0.1,hr:0.045,nh:0.06,bk:0.014,bkW:0.008,lr:0.006,lw:0.02,tl:0.07,neckR:A_B,beakR:A_X},{box:[-0.25,-0.02,0.5,0.3],ppm:110,ppmN:200,look:lookOf(L=>[L.a[2]||0x6f7889,hx(L.a[2]||0x6f7889,0.95)|0x003020,hx(L.a[2]||0x6f7889,0.7),L.b[0]||0xb86a64,0x3a3a40,EYEW])});
  birdKit('gull',{legH:0.06,br:0.088,bl:0.15,hr:0.058,nh:0.065,bk:0.03,bkW:0.012,lr:0.008,lw:0.03,tl:0.09,tailR:A_C,wingR:A_D},{box:[-0.35,-0.02,0.7,0.42],ppm:90,ppmN:155,look:lookOf(()=>[0xf2f2f4,0xffffff,0xa8adb8,0xe8b030,0,EYEW])});
  birdKit('duck',{legH:0.045,br:0.095,bl:0.16,hr:0.065,nh:0.075,bk:0.035,bkW:0.018,lr:0.009,lw:0.035,tl:0.05,breast:1,headR:A_D,beakR:A_F},{box:[-0.35,-0.02,0.7,0.45],ppm:90,ppmN:155,n:{wingR:A_C,tailR:A_X,collar:A_E},look:lookOf(()=>[0x8a7e6c,0x8a4a34,0x2a6a44,0xe8a030,0xe4ded0,EYEW])});
  birdKit('gullFly',{legH:0.06,br:0.08,bl:0.15,hr:0.055,nh:0.06,bk:0.028,bkW:0.012,lr:0.007,lw:0.03,tl:0.1,span:1.15,tailR:A_C,tipR:A_D},{fly:1,box:[-0.7,-0.6,1.4,1.0],ppm:60,look:lookOf(L=>[L.a[2]||0xf4f4f6,0xffffff,0x2a2a30,0xe8b030,0,EYEW])});
  /* the monkeys (sitting, lying, eating, grooming, dangling) and the bunnies */
  const MK=(o)=>u=>o;const mon={sit:{n:1,f:()=>({})},lie:{n:1,f:()=>({hip:[0,0.07,-0.1],ch:[0,0.08,0.12],hd:[0,0.12,0.26],knee:e=>[e*0.06,0.05,-0.22],foot:e=>[e*0.05,0.02,-0.32],hand:e=>[e*0.08,0.03,0.3]})},
    eat:{n:2,dur:1.2,f:u=>({hand:e=>e>0?[0.03,0.36+(u<0.5?0:0.04),0.12]:[e*0.1,0.07,0.17],food:[0.03,0.36+(u<0.5?0:0.04),0.15]})},
    groom:{n:2,dur:1,f:u=>({hand:e=>[e*0.05+0.03*(u<0.5?1:-1),0.25,0.28],hd:[0,0.42,0.06]})},dangle:{n:1,f:()=>({knee:e=>[e*0.08,0.06,0.18],foot:e=>[e*0.07,-0.22,0.22]})}};
  aniKit('monkey',{clips:mon,ppm:OLDA?90:130,box:[-0.45,-0.3,0.9,0.85],draw:(J,th)=>drawMonkey(J,th),look:lookOf(L=>[L.a[2]||0x7a6650,0xc8b49a,0x5a4a3a,0,L.b[0]||0xc98a7c,EYEW])});
  const BUN={H:0.06,L:0.11,rS:0.065,rH:0.09,w:0.035,nk:0.04,na:1.2,hs:0.065,sl:0.012,sr:0.022,lr:0.018,tl:0.03,tr:0.03,ta:0.8,tn:1,ear:'long',earK:1.9,tailR:A_B,belly:1,noseR:A_F,eyeK:0.24},bun=(o)=>qJoints(BUN,o);
  aniKit('bunny',{clips:{sit:{n:1,f:()=>bun({hip:[0,0.08,-0.06],sh:[0,0.1,0.06],paws:[[0,0,0.02],[0,0,0.02],[0,0,0.08],[0,0,0.08]]})},hop:{n:4,dur:0.6,f:u=>{const a=Math.max(0,sn(u*TAU));return bun({bob:a*0.08,paws:gaitPaws(u,0.04,0.02,[0,0,0.5,0.5])});}},sleep:{n:1,f:()=>bun({hip:[0,0.07,-0.06],sh:[0,0.07,0.06],neck:-0.6,paws:[[0,0,0.04],[0,0,0.04],[0,0,0.08],[0,0,0.08]]})},idle:{alias:'sit'}},
    ppm:OLDA?110:180,box:[-0.3,-0.02,0.6,0.45],boxV:BOXV,draw:(J,th)=>drawQuad(J,th,BUN,{}),look:lookOf(L=>[L.a[2]||0x8a6a4e,0xe8dccb,0x5a4a3a,0xe0a0a8,0,EYEW])});
  /* (2026-12-27, the owner: "add more monkey types, spider monkeys, silverback gorillas, albino monkeys and all sorts of monkeys, tall skinny small big strong") */
  registerPrimates({...PEN,aniKit});
}
const ANI={};

// ================================================================ the kits: clips, tracked points, cells per frame and side
export const FKITS={};
const HCELL={};let HWR=null,HTRK=null,HHY=null,HHR=null,HSEAT=null,HFR=null;const HK={clips:{}};
const VIEWS=[0,PI/4,PI/2,PI*3/4,PI];
/* the clips every garment is drawn for (the town's walkers and talkers); the rest (npclife.js's acts, the players, rarer moves) only in
   the plain tee and slim trousers, worn by whoever does them (flatHas) */
export const FASH=new Set(['walk','walkPhone','walkPockets','run','idle','idlePhone','idlePockets','talk','talk2','wave','clap','sit','sitTalk','sitPhone','nod','laugh','armsX','hips','dance',
  'watch','yawn','lookUp','browse']);/* (2026-12-21: the walkers' idle beats, in their own clothes) */
const NOBOX=new Set(['head','top','mid','mo','chn']);/* (points of the head: not the body's picture) */
const JK=J=>{let s='';for(const k of ['pel','hipL','hipR','knL','knR','anL','anR','toeL','toeR'])for(const v of J[k])s+=Math.round(v*2000)+',';const u=J.T([0,1,0]);return s+Math.round(u[0]*12)+','+Math.round(u[2]*12);};/* (the body's lean to a few degrees: the waist moves under a centimetre) */
function buildHumans(){const CL=humanClips(),frames=[];let s=0;
  /* frame data first (tracks, head turn and roll), then the cells */
  const plan=[];for(const k in CL){const c=CL[k];if(c.alias)continue;const n=c.n,J=[];for(let f=0;f<n;f++)J.push(joints(c.f(f/n)));
    if(c.inst){const m=key=>J.reduce((a,j)=>add(a,mul(j[key],1/J.length)),[0,0,0]),gR=m('haR'),gL=m('haL');for(const j of J){j.gR=gR;j.gL=gL;}}/* (where the instrument hangs) */
    plan.push([k,c,J]);}
  for(const k in CL){const c=CL[k],src=c.alias?plan.find(p=>p[0]===c.alias):plan.find(p=>p[0]===k);if(!src)continue;const n=c.n||src[2].length,Js=src[2];
    HK.clips[k]={walk:/^(walk|jog|skip)/.test(k)?1:0,s,n,fps:n/(c.dur||CL[src[0]].dur),dur:c.dur||CL[src[0]].dur,src:src[0]};
    for(let f=0;f<n;f++){const J=Js[Math.floor(f/n*Js.length)],hd=c.head?c.head(f/n):null;frames.push({J,hy:hd?hd[1]:J.hy,hr:hd?hd[2]:J.hr});}s+=n;}
  HTRK=new Float32Array(s*9*3);HHY=new Float32Array(s);HHR=new Float32Array(s);HSEAT=new Uint8Array(s);HFR=new Uint8Array(s);
  HWR=new Float32Array(s*12);/* (both wrists, both elbows: flatWrist) */frames.forEach((F,i)=>{const J=F.J;[J.wrR,J.wrL,J.elR,J.elL].forEach((p,k)=>HWR.set(p,i*12+k*3));});
  frames.forEach((F,i)=>{TRK_H(F.J).forEach((p,k)=>HTRK.set(p,(i*9+k)*3));HHY[i]=F.hy;HHR[i]=F.hr;const J=F.J;HSEAT[i]=J.pel[1]<0.7&&Math.max(J.knL[2],J.knR[2])-J.pel[2]>0.18?1:0;
    /* (2026-12-27) the sides from which a hand is up before the face (a cup at the mouth, a phone, a yawn, a camera): there the head goes behind the body's picture, so the hand and what it holds show over it */
    VIEWS.forEach((th,v)=>{const C=cs(th),S=sn(th);for(const p of [J.haR,J.haL]){const x=(p[0]-J.mid[0])*C-(p[2]-J.mid[2])*S,z=(p[0]-J.mid[0])*S+(p[2]-J.mid[2])*C+0.7*Math.max(0,p[2]-J.mid[2]);if(z>0.1&&Math.hypot(x,p[1]-J.mid[1])<0.36&&p[1]>J.nb[1]-0.02)HFR[i]|=1<<v;}});});/* (seated: hips low, knees out in front) */
  /* cells (2026-12-01): each clip's tops (every garment for the town's clips, the tee for the rest), with each instrument it's played
     with; its bottoms, one per garment, shared by every clip, frame and side whose legs stand the same (most acts stand, sit or kneel
     alike); five sides. A top's box: across, round the whole body (so a bottom always fits inside it), from under the hands to over the
     head; a bottom's: round the legs, from the ground to over the hips. The plain tee and slim trousers are drawn first, the others
     after the town is up (ph 1) */
  const BK=new Map(),onlyL=k=>/^(pel|hip|kn|an|toe)/.test(k);plan.sort((a,b)=>(FASH.has(b[0])?1:0)-(FASH.has(a[0])?1:0));
  for(const F of frames)F.J.front=0;frames.forEach((F,i)=>{F.J.front|=HFR[i];});/* (a pose shared by two clips: open if either needs it) */
  for(const [k,c,Js] of plan){const insts=c.inst||[''],fa=FASH.has(k);
    let y1=0,y0=0;for(const J of Js)for(const key in J){const p=J[key];if(!Array.isArray(p)||NOBOX.has(key)||key==='pel')continue;y1=Math.max(y1,p[1]);y0=Math.min(y0,p[1]);}
    const held=!!(c.inst&&c.inst[0])||(!!c.prop&&c.prop!=='umb'&&c.prop!=='board'),mx=held?0.2+(c.inst&&c.inst[0]?(/ubass|bass|hofner|gtr/.test(c.inst[0])?0.45:0.28):0)+(c.prop==='bag'||c.prop==='bags2'?0.12:0):0.17;
    const top=c.prop==='umb'?2.3:Math.max(y1+(OLD?0.14:0.11),(c.inst||[''])[0]==='ubass'?1.95:0)+(c.inst&&c.inst[0]?0.12:0);
    if(c.pts)for(const J of Js)for(const p of c.pts(J))y1=Math.max(y1,p[1]);/* (a big thing held: a fishing rod, a bike, an easel) */
    const xr=(J,th,legs)=>{const C=cs(th),S=sn(th);let lo=1e9,hi=-1e9;for(const key in J){const p=J[key];if(!Array.isArray(p)||NOBOX.has(key)||(legs&&!onlyL(key)))continue;const x=p[0]*C-p[2]*S;lo=Math.min(lo,x);hi=Math.max(hi,x);}
      if(c.pts&&(!legs||c.prop==='board'))for(const p of c.pts(J)){const x=p[0]*C-p[2]*S;lo=Math.min(lo,x);hi=Math.max(hi,x);}
      if(!legs&&c.prop==='umb'){const x=(J.haR[0]*C-J.haR[2]*S)*0.6;lo=Math.min(lo,x-0.42);hi=Math.max(hi,x+0.42);}return [lo,hi];};
    const xb=VIEWS.map(th=>{let lo=1e9,hi=-1e9;const per=Js.map(J=>{const r=xr(J,th);lo=Math.min(lo,r[0]);hi=Math.max(hi,r[1]);return r;});return per.map(r=>{const [a,b]=held?[lo,hi]:r;return [a-mx,b-a+2*mx];});});
    /* a bottom's box: its own legs (and a board or a stool under them) */
    const bBox=(J,th)=>{const r=xr(J,th,1),lg=['an','toe','kn','hip'].flatMap(k=>[J[k+'L'][1],J[k+'R'][1]]),yb=Math.min(-0.04,Math.min(...lg)-0.08-(c.prop==='board'?0.1:0)),
      yt=Math.max(J.pel[1]+0.26,J.knL[1]+0.14,J.knR[1]+0.14);const m=OLD?0.19:0.16;return [r[0]-m,yb,r[1]-r[0]+2*m,yt-yb];};
    /* a top's lowest: under the hands and the hem (a coat's tails: the knees), or the ground when something's held */
    const tY0=(J,tk,yb)=>{if(held||c.prop==='umb'||c.pts)return yb;let m=Math.min(J.haL[1],J.haR[1],J.elL[1],J.elR[1])-0.07;m=Math.min(m,J.pel[1]-(OLD?0.22:0.2));if(tk==='coat')m=Math.min(m,J.knL[1]-(OLD?0.14:0.06),J.knR[1]-(OLD?0.14:0.06));return Math.max(yb,m);};
    let Bs=null;
    for(const ins of insts){const key=k+(ins?':'+ins:''),E={n:Js.length,T:{},B:null};HCELL[key]=E;
      /* (the bottoms: every garment for the town's clips, standing up and still poses; for the rest only where every frame stands as one
         already drawn, else the slim trousers) */
      if(!Bs){Bs={};const any=fa||/^rise/.test(k)||Js.length===1;for(const bk of BOTK){const ids=[];
        Js.forEach((J,f)=>VIEWS.forEach((th,v)=>{const bb=bBox(J,th);ids.push([bb,J,th,bk+v+'|'+JK(J)+(c.under||'')+(c.prop==='board'?'b':'')+bb.map(x=>Math.round(x*500)).join(',')]);}));
        if(bk!=='slim'&&!any&&!ids.every(d=>BK.has(d[3])))continue;const ar=new Int32Array(Js.length*5);Bs[bk]=ar;
        ids.forEach(([bb,J,th,id],j)=>{let ci=BK.get(id);if(ci===undefined){ci=cell(bb,72,()=>drawBody(J,th,{lay:'bot',bot:bk,under:c.under,prop:c.prop}),{ph:bk==='slim'?0:1});BK.set(id,ci);}ar[j]=ci;});}}
      E.B=Bs;
      for(const tk of fa?TOPK:['tee']){const ar=new Int32Array(Js.length*5);E.T[tk]=ar;
        Js.forEach((J,f)=>VIEWS.forEach((th,v)=>{const C=cs(th),S=sn(th),[x0,w]=xb[v][f],yb=CELLS[Bs.slim[f*5+v]].y0,y0=tY0(J,tk,yb);
          ar[f*5+v]=cell([x0,y0,w,top-y0],72,()=>drawBody(J,th,{lay:'top',top:tk,prop:c.prop,pockets:c.pockets,inst:ins||null,u:f/Js.length,under:c.under,front:J.front>>v&1}),{nx:J.nb[0]*C-J.nb[2]*S,ny:J.nb[1],ph:tk==='tee'?0:1});}));}}}
  /* the heads, five sides each (the hatted ones and the second jaws in the second pass) */
  HK.heads=HEADS.map(H=>{const box=H.hat==='cowboy'||H.hat==='straw'?[-0.26,-0.16,0.52,0.56]:[-0.21,-0.16,0.42,H.hat==='top'||H.hat==='chef'?0.6:H.k==='afro'||H.k==='puff'||H.k==='mohawk'||H.k==='spacebuns'?0.53:0.5];const pr=OLDA?headPrims(H):headPrimsN(H),bx=OLDA?box:headBox(pr);return VIEWS.map(th=>cell(bx,HPPM,()=>drawHead(H,pr,th),{ph:H.ph}));});}
const HUMANH={man:1.79,suit:1.8,woman:1.67,casual:1.65,dress:1.66,hoodie:1.76,business:1.8,casual2:1.75,punk:1.7,worker:1.78,womanA:1.68,womanB:1.68};
const FEM=new Set(['woman','casual','dress','womanA','womanB']);
function humanKit(name){const ks=HUMANH[name]/1.79;return {name,flat:1,human:1,spec:{h:HUMANH[name],flat:1},clips:HK.clips,tn:9,trk:HTRK,hr:(OLD?0.118:0.262)*ks,ks,stride:GAIT.walk.S/GAIT.walk.d*ks,runStride:GAIT.run.S/GAIT.run.d/0.62*ks,nf:HTRK.length/27,fem:FEM.has(name)};}

// ================================================================ the set: one instanced draw for every figure in town
/* per instance: where (x, y, z, scale), the lean and build (tilt, width, mirrored, flags), the top picture's cell and the quad round both,
   the bottom picture's cell and its box [top's lowest, bottom's highest, bottom's x0, width], the head's cell, quad and anchor (w: the
   head's side + 5 × the body's), the palette (skin, top, hem; upper sleeve, lower sleeve, layer; hair, hat, hat band or dyed hair;
   waist or skirt, legs, shoes, soles), and two numbers: the patterns and the face */
export {FLATU};/* (2026-11-30: kept in core.js, where each pair sets them) */
export const NCF={value:1};/* (Nuit claire's faces in the mask's ink, F2_MASK; 0: the old way, read off the scene's dark) */
const ET={value:0};let DOGP=null;/* (2026-12-13: the eyes' clock; Miko, whom they look at) */
/* uMode: x fill (0 their colours, 1 all white, 2 all black), y how much the scene lights them (1, or 0 flat), z the sets' people in the figure mask too (1: Nuit claire), w the rim over the ink too (1); uInk
   the outline; uRim: colour and strength of the rim light the scene's lamps cast round their edges; uShd: the shade's tint */
const VS_PARS=`attribute vec4 iP,iX,iB,iBb,iBq,iH,iHq,iHa,iL,iC2,iC3,iC0,iC1;varying vec4 vUv2,vY,vM,vG,vC3,vE,vEp;varying vec3 vC0,vC1,vC2;varying float vBx;`;
/* (2026-12-27) iHa.w holds, from the bottom up: the head's side (5), the body's (5), the hair's swing (64, 32 still), the shadow's strength (16), and a hand up before the face (1) */
const VS_POS=`float flNr=1.,hw=floor(iHa.w+0.5);vec3 toC=cameraPosition-iP.xyz;vec2 hz=toC.xz;float hl=length(hz);hz=hl>1e-4?hz/hl:vec2(0.,1.);vec3 Rt=vec3(hz.y,0.,-hz.x);
bool hd=position.z>0.5;vec2 lc,uvT,uvB=vec2(-1.);vBx=0.5;vE=vec4(mod(iC0.w,8192.),abs(iC1.w)>50.?sign(iC1.w)*(abs(iC1.w)-100.):0.,floor(iC0.w/8192.+0.001)/64.,0.);vEp=vec4(1.);/* (2026-12-13: the eyes' state rides the palette's spare fourths: iC0.w the state and a seed, iC1.w a pull or an animal's eye size) */float mir=mod(floor(iX.w/4.+0.01),2.)>0.5?-1.:1.,du;
if(hd){lc=iHq.xy+position.xy*iHq.zw;vG=vec4((iH.z<0.?-lc.x:lc.x)/max(iHq.z/0.42,1e-4),lc.y/max(-iHq.y/0.16,1e-4),mod(hw,5.),(mod(floor(hw/25.+0.001),64.)-32.)/32.);
#ifndef F2_OLD
  vG.xy=vec2(iH.z<0.?-lc.x:lc.x,lc.y)/max(-iHq.y/0.16,1e-4);
#endif
  float c=cos(iHa.z),s=sin(iHa.z);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c)+iHa.xy;uvT=iH.xy+vec2(position.x,1.0-position.y)*iH.zw;vY=vec4(0.,-1e9,-1e9,1.);du=iH.z;}
else{lc=iBq.xy+position.xy*iBq.zw;float ty1=iBq.y+iBq.w;vEp=vec4(lc-iH.xy,lc-iH.zw);/* (an animal's two eyes, iH: this point from each) */
  uvT=iB.xy+vec2((lc.x-iBq.x)/max(iBq.z,1e-4),(ty1-lc.y)/max(ty1-iL.x,1e-4))*iB.zw;
  vBx=(lc.x-iL.z)/max(iL.w,1e-4);uvB=iBb.xy+vec2(vBx,(iL.y-lc.y)/max(iL.y-iBq.y,1e-4))*iBb.zw;
  vY=vec4(lc.y,iL.x,iBb.z>0.?iL.y:-1e9,0.);vG=vec4(lc.x-iHa.x*mir/max(iX.y,1e-3),lc.y-iHa.y,mod(hw,5.),mod(floor(hw/5.+0.001),5.));du=iB.z*mir;
  lc.x*=mir*iX.y;float c=cos(iX.x),s=sin(iX.x);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c);}
vec3 transformed=iP.xyz+(Rt*lc.x+vec3(0.,lc.y,0.))*iP.w+vec3(hz.x,0.,hz.y)*(hd?(hw>25599.5?-0.03:0.05):0.0)*iP.w;/* (a hand up before the face: the head behind the body's picture) */
if(iC1.w>0.001&&iC1.w<50.){float D=max(length(toC),1e-3);if(iC1.w>19.5){if(!hd){float A=min(iC1.w-20.,D*0.9),yn=clamp(iHa.y-0.1,0.25,1.);flNr=1./max(0.15,1.+(D/(D-A)-1.)*(1.-lc.y/yn));}}else flNr=max(0.05,1.-iC1.w/D);}/* (2026-12-27: straight in 1/depth, so it's nothing at the neck exactly: the neck stays behind the chin) *//* (2026-12-13: drawn as if so many metres nearer, the same size on screen: someone on the couch in front of its cushions, not through them) */
vUv2=vec4(uvT,uvB);float qw=hd?iHq.z:iBq.z*iX.y;vM=vec4(iX.w,sign(du)*min(0.04*abs(du)/max(qw,1e-3),3.5/${AW}.0),iX.z,iC2.w);
vC0=iC0.xyz;vC1=iC1.xyz;vC2=iC2.xyz;vC3=iC3;
#ifndef F2_OLD
/* (2026-12-24, the owner: "overhaul ... the characters") a person's head: the face's numbers and its muscles, twelve bits at a time, in what the head doesn't use of the palette (they come in by the names normal and uv, five numbers three.js declares for every shader and a flat figure has no use for: all sixteen places are taken); their body: the neck's place
   where the lean has it, the clothes' details, and how broad they are at the shoulders, the belly, the hips */
if(iHq.z>0.0){if(hd){vM.zw=vec2(mod(iC2.w,4096.),floor(iC2.w/4096.));vC3=vec4(mod(normal.x,4096.),floor(normal.x/4096.),mod(normal.y,4096.),floor(normal.y/4096.));vEp=vec4(mod(normal.z,4096.),floor(normal.z/4096.),mod(uv.x,4096.),floor(uv.x/4096.));
    vE=vec4(mod(iC0.w,8192.),0.,floor(iC0.w/262144.)/64.,mod(floor(iC0.w/8192.),32.));}
  else{float c=cos(iX.x),s=sin(iX.x),bd=floor(iX.z/262144.);vec2 q=iBq.xy+position.xy*iBq.zw;vG.xy=q-vec2((iHa.x*c-iHa.y*s)*mir/max(iX.y,1e-3),iHa.x*s+iHa.y*c);
    vM.z=mod(iX.z,16384.);vec3 k=vec3(mod(bd,4.),mod(floor(bd/4.),4.),floor(bd/16.));vEp=vec4(mod(floor(iX.z/16384.),16.),(k.x-1.)*0.065,k.y*0.075,(k.z-1.)*0.06);vE=vec4(iL.w>0.?1./iL.w:0.,0.,0.,1.);}}
else vE.w=0.;
#endif
`;
const FS_PARS=`uniform sampler2D tA0,tA1;uniform vec4 uMode,uRim,uPm;uniform vec3 uInk,uShd;uniform float uBloom,uNcF,uET;varying vec4 vUv2,vY,vM,vG,vC3,vE,vEp;varying vec3 vC0,vC1,vC2;varying float vBx;
#ifdef F2_OLD
#define HSH 1.
#define BSC vec2(1.)
#define SHK 7.
#else
#define SHK 1.2
#define BSC vec2(1.07,1.14)
/* (BSC: the clothes' prints and details were measured on the longer trunk) */
#define HSH (0.12+0.88*smoothstep(0.02,0.2,dot(P1,vec3(0.333))))
#endif
vec3 unpk(float c){vec3 s=vec3(floor(c/65536.0),mod(floor(c/256.0),256.0),mod(c,256.0))/255.0;return pow(s,vec3(2.2));}
/* (2026-12-24, the owner: "overhaul ... the characters") a picture enlarged, near: a smooth curve through its pixels (four samples stand in for sixteen), so an outline runs clean where it wobbled from pixel to pixel */
vec4 texS(sampler2D t,vec2 uv){vec2 sz=vec2(${AW}.,${AH}.),p=uv*sz-0.5,f=fract(p),i=p-f,g=1.-f,w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3,x0=(i-0.5+w1/a)/sz,x1=(i+1.5+w3/b)/sz;
  return a.y*(a.x*textureLod(t,x0,0.)+b.x*textureLod(t,vec2(x1.x,x0.y),0.))+b.y*(a.x*textureLod(t,vec2(x0.x,x1.y),0.)+b.x*textureLod(t,x1,0.));}
float covAt(vec2 uv){vec4 a=texture2D(tA0,uv),b=texture2D(tA1,uv);return dot(a,vec4(1.))+b.x+b.y+b.z;}
float bitf(float v,float sh,float n){return mod(floor(v/exp2(sh)+0.001),exp2(n));}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
float eS(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return (length(d)-1.)*min(r.x,r.y);}
float sgS(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float t=clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.);return length(pa-ba*t);}
float stS(vec2 p,float r){float a=atan(p.x,p.y),k=6.2832/5.;a=mod(a+k*0.5,k)-k*0.5;return length(p)*cos(a)-r*mix(1.,0.45,smoothstep(0.,0.63,abs(a)));}
/* (2026-12-01) the clothes' patterns, in metres from the neck: stripes, flannel, camo, flames, tie-dye, stars, a diagonal colour block */
vec3 patT(vec3 c,vec3 c2,vec3 c3,float k,vec2 p,float f){if(k<0.5||f<0.01)return c;vec3 r=c;
  if(k<1.5)r=mix(c,c2,step(0.5,fract(p.y/0.055)));
  else if(k<2.5){float a=step(0.6,fract(p.x/0.075)),b=step(0.6,fract(p.y/0.075));r=mix(c,c2,0.5*max(a,b))*mix(1.,0.72,a*b);}
  else if(k<3.5){float n=vn(p*15.)*0.65+vn(p*33.+7.)*0.35;r=n<0.45?c:n<0.6?c*0.62:mix(c,c3,0.55)*0.9;}
  else if(k<4.5){float y=(p.y+0.5)/0.24,fl=0.55+0.45*vn(vec2(p.x*24.,y*2.))-y;r=fl>0.25?vec3(0.98,0.78,0.2):fl>0.?vec3(0.95,0.36,0.08):c;}
  else if(k<5.5){float a=atan(p.y+0.27,p.x)*2.+length(p-vec2(0.,-0.27))*42.;r=mix(mix(c,c2,0.5+0.5*sin(a)),c3,0.35+0.35*sin(a*1.7+2.));}
  else if(k<6.5){vec2 g=floor(p/0.07),q=fract(p/0.07)-0.5+(vec2(h21(g),h21(g+3.1))-0.5)*0.4;r=stS(q*0.07,0.016)<0.?c2:c;}
  else r=p.x*0.8+p.y+0.24<0.?c2:c;
  return mix(c,r,f);}
vec3 patB(vec3 c,vec3 c2,float k,vec2 p,float f){if(k<0.5||f<0.01)return c;vec3 r=c;
  if(k<1.5){float n=vn(p*13.)*0.65+vn(p*29.+3.)*0.35;r=n<0.45?c:n<0.6?c*0.6:c*1.25+0.04;}
  else if(k<2.5){float a=step(0.58,fract(p.x/0.085)),b=step(0.58,fract(p.y/0.085));r=mix(c,c2,0.55*max(a,b))*mix(1.,0.7,a*b);}
  else if(k<3.5)r=mod(floor(p.x/0.06)+floor(p.y/0.06),2.)<0.5?c:c2;
  else if(k<4.5)r=c*(1.+0.35*smoothstep(-0.75,-0.55,p.y)*smoothstep(-0.3,-0.55,p.y)*smoothstep(0.08,0.0,abs(abs(p.x)-0.07)));
  else{float y=(p.y+1.2)/0.3,fl=0.55+0.45*vn(vec2(p.x*24.,y*2.))-y;r=fl>0.25?vec3(0.98,0.78,0.2):fl>0.?vec3(0.95,0.36,0.08):c;}
  return mix(c,r,f);}
/* a print on the chest (front) or the back: a star, a smiley, a heart, a bolt, a slogan, a ring, a flame, "11" */
float prS(float k,vec2 p){if(k<1.5)return stS(p,0.045);
  if(k<2.5)return max(length(p)-0.05,-min(min(length(p-vec2(0.018,0.012))-0.008,length(p-vec2(-0.018,0.012))-0.008),max(abs(length(p-vec2(0.,0.004))-0.026)-0.006,p.y+0.004)));
  if(k<3.5){vec2 q=vec2(abs(p.x),p.y+0.045)/0.085;float d=q.y+q.x>1.?length(q-vec2(0.25,0.75))-0.3536:sqrt(min(dot(q-vec2(0.,1.),q-vec2(0.,1.)),dot(q-0.5*max(q.x+q.y,0.),q-0.5*max(q.x+q.y,0.))))*sign(q.x-q.y);return d*0.085;}
  if(k<4.5)return min(sgS(p,vec2(0.02,0.05),vec2(-0.012,0.002))-0.011,sgS(p,vec2(0.012,0.002),vec2(-0.02,-0.05))-0.011);
  if(k<5.5)return min(min(abs(p.y-0.025),abs(p.y))-0.007+0.*p.x,abs(p.y+0.025)-0.007)+max(0.,abs(p.x)-(abs(p.y)<0.012?0.05:0.035));
  if(k<6.5)return abs(length(p)-0.04)-0.009;
  if(k<7.5){float y=(p.y+0.05)/0.1;return length(vec2(p.x*(1.+y*0.8),max(0.,abs(p.y)-0.02)))-0.035*(1.-y*0.5)+0.01*sin(p.y*90.);}
  return min(max(abs(p.x-0.018)-0.008,abs(p.y)-0.045),max(abs(p.x+0.018)-0.008,abs(p.y)-0.045));}
/* the face (2026-12-01, Mii-like: one shared face, a handful of numbers): eyes (dots, round, sleepy, almond, wide, lashes), their spacing
   and height, brows (none, thin, thick, arched, cross, worried), nose (button, round, long, small), mouth (smile, grin, o, smirk, flat,
   laugh), freckles, blush, a mole, glasses (round, square, tiny shades), a beard (stubble, full, goatee, moustache, full and moustache),
   earrings; drawn on the head's skin as seen from its side (th), so the hair, hats and turning hide them as they should */
float cvg(float d,float px){return clamp(0.5-d/px,0.,1.);}
/* (2026-12-13, the owner: "the eyes are one of the most expressive facial tools") the eyes' life, all here off one clock: a blink every 2 to 6 s
   (one in each 4 s, 1 to 3 s in), a fifth of them twice; the gaze's small jumps; the moods: 0 at ease, 1 laughing (closed arcs), 2 soft and warm,
   3 surprised, 4 sleepy, 5 sad, 6 asleep, 7 talking (the brows lifting with the words). vE: x the state (mood 3 bits, gaze across 4, up 3,
   lips 1, a target 1, an animal's dark lids 1), y an animal's eye size (below 0: they shine), z its own seed */
float hs1(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float blinkK(float t,float sd,float sl){float T=t+sd*97.,k=floor(T/4.),l=T-k*4.-(1.+2.*hs1(k+sd*31.)),d=0.065*sl;
  float b=clamp(1.-abs(l-d)/d,0.,1.);if(hs1(k*1.7+sd*13.)<0.22)b=max(b,clamp(1.-abs(l-0.3*sl-d)/d,0.,1.));return b*b*(3.-2.*b);}
vec2 gazeOf(float st,float sd,float t){float tg=bitf(st,11.,1.),k=floor(t*1.2+sd*5.3),k2=floor(t*0.37+sd*2.1);
  vec2 sc=(vec2(hs1(k+sd*7.),hs1(k*1.37+sd*3.))-0.5)*(tg>0.5?vec2(0.22,0.12):vec2(0.45,0.25))+(vec2(hs1(k2+sd),hs1(k2*2.1+sd))-0.5)*(tg>0.5?0.:0.5);
  return clamp(vec2((bitf(st,3.,4.)-7.)/7.,(bitf(st,7.,3.)-3.)/3.)+sc,vec2(-1.,-0.35),vec2(1.));}/* (round 2: never looking so far down the eyes read shut) */
#ifdef F2_OLD
float fzS(float x,float y){float a=1.-(x*x)/0.013456-(y-0.165)*(y-0.165)/0.0121,b=1.-(x*x)/0.008836-(y-0.118)*(y-0.118)/0.005184;return max(a>0.?-0.005+0.108*sqrt(a):-1.,b>0.?0.018+0.088*sqrt(b):-1.);}
vec3 prj(float x,float y,float th){float z=fzS(x,y);vec3 n=normalize(vec3(x/0.013456,(y-0.165)/0.0121,(z+0.005)/0.011664));return vec3(x*cos(th)-z*sin(th),y,dot(n,vec3(sin(th),0.,cos(th))));}
void moodP(float m,float t,float sd,out vec4 P,out vec2 X){P=vec4(0.04,0.,0.006,0.0015);X=vec2(1.,0.);/* P: upper lid, lower lid, brows up, their inner ends up; X: size, laughing arcs */
  if(m<0.5){}else if(m<1.5){P=vec4(0.,0.,0.005,0.);X.y=1.;}else if(m<2.5)P=vec4(0.04,0.1,0.007,0.003);else if(m<3.5){P=vec4(0.,0.,0.01,0.001);X.x=1.12;}
  else if(m<4.5)P=vec4(0.5,0.06,-0.002,0.);else if(m<5.5)P=vec4(0.3,0.05,0.001,0.008);else if(m<6.5)P=vec4(1.,0.,-0.002,0.);
  else{float f=pow(max(0.,sin(t*2.3+sd*20.)),10.);P=vec4(0.04-0.04*f,0.,0.004+0.006*f,0.001*f);}}
void faceF(vec2 h,float th,float F,float px,inout vec3 col,inout float ink,vec3 hair,vec3 dye,vec3 P0,float wm,inout float eg,vec4 EZ){
  float et=bitf(F,0.,3.),bt=bitf(F,3.,3.),nt=bitf(F,6.,2.),mt=bitf(F,8.,3.),es=bitf(F,11.,2.),eh=bitf(F,13.,2.),frk=bitf(F,15.,1.),bl=bitf(F,16.,1.),mo=bitf(F,17.,1.),gl=bitf(F,18.,2.),bd=bitf(F,20.,3.),er=bitf(F,23.,1.);
  vec3 W=vec3(0.95,0.94,0.9);float lw=max(px*0.9,0.0026),dk=smoothstep(0.16,0.05,dot(P0,vec3(0.2126,0.7152,0.0722)));/* (dk: the darkest skins, whose eyes get bigger catchlights, 2026-12-01) */
  /* beard first (the mouth goes over it) */
  if(bd>0.5){vec3 m=prj(0.,0.099,th),g=prj(0.,0.06,th);float kx=clamp(m.z,0.4,1.);
    if(bd<1.5){float dm=smoothstep(0.106,0.094,h.y);col=mix(col,hair,0.13*dm);if(px<0.0024){vec2 g=h/0.0064,gi=floor(g),gf=(fract(g)-0.5+(vec2(h21(gi),h21(gi+5.3))-0.5)*0.6)*0.0064;/* (2026-12-13: stubble in marker dots) */
      col=mix(col,hair*0.85,0.75*cvg(length(gf)-0.0009,px)*dm*step(h21(gi+1.7),0.5)*wm);}}
    else if(bd<2.5||bd>4.5){float yb=0.104-0.012*abs(h.x-m.x)/0.09;float c=smoothstep(yb+px*0.5,yb-px*0.5,h.y);col=mix(col,hair,c*wm);ink=max(ink,cvg(abs(h.y-yb)-0.0012,px)*0.7*step(h.y,yb+0.01));}
    else if(bd<3.5){float d=eS(h,g.xy,vec2(0.024*kx,0.02));col=mix(col,hair,cvg(d,px)*step(0.1,g.z));}
    if(bd>3.5){float d=eS(h,m.xy,vec2(0.03*kx,0.0085));col=mix(col,hair,cvg(d,px)*step(0.1,m.z));ink=max(ink,cvg(abs(d)-0.001,px)*0.6*step(0.1,m.z));}}
  /* cheeks */
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 c=prj(s*0.074,0.106,th);if(c.z<0.3)continue;float k=clamp(c.z,0.4,1.);
    if(bl>0.5)col=mix(col,mix(col,vec3(0.95,0.42,0.45),0.55),cvg(eS(h,c.xy,vec2(0.019*k,0.0115)),px)*wm);
    if(frk>0.5)for(int j=0;j<3;j++){vec2 o=vec2((float(j)-1.)*0.009*k,(j==1?0.005:-0.002));col=mix(col,col*0.6,cvg(length(h-c.xy-o)-0.0026,px)*wm);}}
  if(mo>0.5){vec3 c=prj(0.042,0.094,th);if(c.z>0.2)ink=max(ink,cvg(length(h-c.xy)-0.003,px)*0.85);}
  /* eyes, brows, glasses (2026-12-13, the owner: "revamp ALL THE npc eyes and make them have soul": a white, a warm iris and its pupil, two
     catchlights, an upper lid whose line carries the mood, blinks, glances, brows that move; far off, a dot that still blinks) */
  float ex=0.047+(es-1.)*0.0065,ey=0.137+(eh-1.)*0.006,zm=bitf(EZ.x,0.,3.),sd=EZ.z;vec4 MP;vec2 MX;moodP(zm,uET,sd,MP,MX);
  if(et>1.5&&et<2.5&&zm>3.5&&zm<4.5)MP.x=min(1.,MP.x+0.17);/* (2026-12-13 round 2: open and bright by default, heavy only when sleepy) *//* (the sleepy eyes: heavy, kind lids) */
  float bk=zm>5.5?0.:blinkK(uET,sd,zm>3.5&&zm<4.5?1.8:1.),lidU=mix(MP.x,1.,bk),lidL=MP.y*(1.-bk);vec2 gz=gazeOf(EZ.x,sd,uET);
  if(zm>4.5&&zm<5.5)gz.y=min(gz.y,-0.4);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 e=prj(s*ex,ey,th);if(e.z<0.2)continue;float k=clamp(e.z,0.4,1.);vec2 q=h-e.xy;
    if(dk>0.01)col=mix(col,col*2.2+0.03,dk*0.8*cvg(eS(q,vec2(0.,0.001),vec2(0.027*k,0.03)),px*2.));/* (a soft lighter rim round the eye on dark skin: it reads off the skin in dim light) */
    float ew=0.021,eh2=0.022,ir=0.0135;if(et<0.5){ew=0.018;eh2=0.021;ir=0.0158;}else if(et<1.5){}else if(et<2.5){eh2=0.02;ir=0.0118;}else if(et<3.5){ew=0.022;eh2=0.0155;ir=0.0115;}else if(et<4.5){eh2=0.026;ir=0.0158;}else{ew=0.019;eh2=0.021;ir=0.0145;}
    ew*=MX.x;eh2*=MX.x;ir*=1.14;if(zm>2.5&&zm<3.5)ir*=0.8;
    vec2 u=vec2(q.x/k,q.y);if(et>2.5&&et<3.5){float a=s*0.22;u=vec2(u.x*cos(a)-u.y*sin(a),u.x*sin(a)+u.y*cos(a));}
    float xr=clamp(u.x/ew,-1.,1.),sq=sqrt(max(0.,1.-xr*xr)),yT=eh2*(1.-2.*lidU)*sq,yB=-eh2*(1.-2.*lidL)*sq,inX=cvg(abs(u.x)-ew*1.02,px),hi=0.;
    if(px>0.0042){/* far: a dot, squashed shut by the blink, a laughing arc */float oy=max(0.1,1.-max(0.,lidU-0.1)*1.05-lidL*0.5);vec2 cc=vec2(gz.x*ew*0.25,-eh2*(1.-oy)*0.5);
      if(MX.y>0.5)ink=max(ink,cvg(abs(u.y+eh2*0.25-eh2*0.75*sq)-max(0.0022,px*0.45),px)*inX);
      else{ink=max(ink,cvg(eS(u,cc,vec2(ew*0.82,max(eh2*0.95*oy,px*0.45))),px));hi=oy>0.5?cvg(length(u-cc-vec2(-0.3*ew,0.33*eh2))-0.0058-0.0016*dk,px):0.;}}
    else if(MX.y>0.5){/* laughing: the eyes shut into arcs, a crease under */ink=max(ink,cvg(abs(u.y+eh2*0.3-eh2*0.85*sq)-0.0021,px)*inX);ink=max(ink,0.5*cvg(abs(u.y+eh2*0.85-eh2*0.3*sq)-0.0008,px)*cvg(abs(u.x)-ew*0.7,px));}
    else{float op=cvg(eS(u,vec2(0.),vec2(ew,eh2)),px)*cvg(u.y-yT,px)*cvg(yB-u.y,px);
      vec2 c=gz*vec2(max(0.,ew-ir*0.92),max(0.,eh2-ir)*0.75+0.002);c.y-=0.0012;float dI=length(u-c)-ir,iC=cvg(dI,px)*op;
      vec3 irs=mix(vec3(0.07,0.045,0.035),vec3(0.42,0.27,0.15),0.7*smoothstep(ir*0.8,-ir,u.y-c.y));
      col=mix(col,vec3(0.97,0.96,0.93),op);col=mix(col,irs,iC);eg=max(eg,op*0.45);
      ink=max(ink,cvg(length(u-c)-ir*0.5,px)*op);ink=max(ink,cvg(abs(dI)-0.0007,px)*op*0.75);
      hi=max(cvg(length(u-c-vec2(-0.34,0.38)*ir)-ir*0.36,px),0.9*cvg(length(u-c-vec2(0.42,-0.36)*ir)-ir*0.17,px))*op;
      /* the lids: the upper a firm line, heavier as it closes, with a flick at the outer corner; the lower a soft crease when it rises */
      float wl=0.0011+0.0013*sq+0.0005*smoothstep(0.5,1.,lidU);ink=max(ink,cvg(abs(u.y-yT)-wl,px)*inX);
      vec2 fa=vec2(s*ew*0.86,0.0012),fb=et>4.5?vec2(s*(ew+0.0062),lidU>0.7?-0.003:0.0052):vec2(s*(ew+0.0028),lidU>0.7?-0.0015:0.0022);ink=max(ink,cvg(sgS(u,fa,fb)-0.0012,px));
      if(et>4.5&&lidU<0.7)for(int j=0;j<2;j++){float xj=s*ew*(0.45+0.25*float(j));float yj=eh2*(1.-2.*lidU)*sqrt(max(0.,1.-xj*xj/(ew*ew)));ink=max(ink,cvg(sgS(u,vec2(xj,yj),vec2(xj+s*0.004,yj+0.006))-0.001,px));}
      if(lidL>0.05)ink=max(ink,0.55*cvg(abs(u.y-yB)-0.0008,px)*cvg(abs(u.x)-ew*0.8,px));
      else ink=max(ink,0.35*cvg(abs(eS(u,vec2(0.),vec2(ew,eh2)))-0.0007,px)*step(u.y,-eh2*0.35)*op);}
    ink*=1.-hi;col=mix(col,vec3(0.98,0.97,0.95),hi);eg=max(eg,hi);
    /* brows */
    if(bt>0.5){float by=ey+0.041+(bt>2.5&&bt<3.5?0.005:0.),yi=bt>3.5&&bt<4.5?-0.008:bt>4.5?0.007:0.,yo=bt>3.5&&bt<4.5?0.004:bt>4.5?-0.005:0.;
      by+=MP.z-0.0012*bk;yi+=MP.w;yo-=MP.w*0.35;/* (2026-12-13: the mood's lift, a sad tilt, a dip with each blink) */
      vec3 a=prj(s*(ex-0.017),by+yi,th),b=prj(s*(ex+0.019),by+yo,th),m=prj(s*ex,by+(bt>2.5&&bt<3.5?0.007:0.)+0.5*(yi+yo),th);float w=bt>1.5&&bt<2.5?0.0042:bt<1.5?0.0018:0.0028;
      if(m.z>0.15)ink=max(ink,cvg(min(sgS(h,a.xy,m.xy),sgS(h,m.xy,b.xy))-w,px));}
    /* glasses */
    if(gl>0.5){vec2 g=q-vec2(0.,0.002);float d=gl<1.5?eS(g,vec2(0.),vec2(0.029*k,0.027)):length(max(abs(g)-vec2(0.022*k,0.014),0.))-0.008;
      if(gl>2.5){d=eS(g,vec2(0.,-0.001),vec2(0.024*k,0.0145));col=mix(col,dye*0.35,cvg(d,px));ink*=1.-cvg(d+0.002,px)*0.6;}
      ink=max(ink,cvg(abs(d)-0.0022,px));}}
  if(gl>0.5){vec3 a=prj(-ex+0.026,ey+0.003,th),b=prj(ex-0.026,ey+0.003,th);if(min(a.z,b.z)>0.3)ink=max(ink,cvg(sgS(h,a.xy,b.xy)-0.0018,px));}
  /* nose */
  {vec3 n=prj(0.,0.113,th);if(n.z>0.35){vec2 q=h-n.xy;
    if(nt<0.5)ink=max(ink,cvg(abs(eS(q,vec2(0.,0.004),vec2(0.009,0.0065)))-0.0012,px)*step(q.y,0.002));
    else if(nt<1.5){float d=eS(q,vec2(0.,0.),vec2(0.0085,0.0075));col=mix(col,col*0.86,cvg(d,px));ink=max(ink,cvg(abs(d)-0.0011,px)*step(q.y,0.003));}
    else if(nt<2.5)ink=max(ink,max(cvg(sgS(q,vec2(0.002,0.018),vec2(0.003,0.0)),px*0.6+0.0006)*0.9,cvg(abs(eS(q,vec2(-0.003,0.003),vec2(0.006,0.004)))-0.0011,px)*step(q.y,0.002)));
    else ink=max(ink,cvg(length(q)-0.0034,px));}}
  /* mouth (2026-12-13: with the mood: a laugh, a talking mouth opening on the words, a soft smile, an o of surprise; some painted lips) */
  if(zm>0.5&&zm<1.5)mt=5.;else if(zm>2.5&&zm<3.5)mt=2.;else if(zm>6.5&&fract(uET*3.6+sd*9.)<0.42)mt=2.;else if(zm>1.5&&zm<2.5&&mt>2.5&&mt<5.)mt=0.;
  {vec3 m=prj(0.,0.087,th);if(m.z>0.12){float k=clamp(m.z,0.4,1.);vec2 q=h-m.xy;if(dk>0.01)col=mix(col,col*1.9+0.02,dk*0.6*cvg(eS(q,vec2(0.,0.002),vec2(0.032*k,0.022)),px*2.));
    if(mt<0.5&&bitf(EZ.x,10.,1.)>0.5){float d=eS(q,vec2(0.,-0.001),vec2(0.0125*k,0.0062));col=mix(col,vec3(0.93,0.42,0.34),cvg(d,px));ink=max(ink,cvg(abs(d)-0.0007,px)*0.55);ink=max(ink,cvg(sgS(q,vec2(-0.009*k,-0.0005),vec2(0.009*k,-0.0005))-0.0006,px)*0.5);}
    else if(mt<0.5)ink=max(ink,cvg(abs(eS(q,vec2(0.,0.012),vec2(0.021*k,0.02)))-0.0013,px)*step(q.y,-0.003));
    else if(mt<1.5){float d=max(eS(q,vec2(0.,0.004),vec2(0.023*k,0.018)),q.y-0.004);ink=max(ink,cvg(d,px));float t=cvg(max(d+0.0016,-(q.y+0.0035)),px);ink*=1.-t;col=mix(col,W,t);eg=max(eg,t*0.6);}
    else if(mt<2.5)ink=max(ink,cvg(eS(q,vec2(0.,-0.002),vec2(0.0068*k,0.008)),px));
    else if(mt<3.5)ink=max(ink,cvg(min(sgS(q,vec2(-0.016*k,0.),vec2(0.012*k,0.002)),sgS(q,vec2(0.012*k,0.002),vec2(0.019*k,0.007)))-0.0014,px));
    else if(mt<4.5)ink=max(ink,cvg(sgS(q,vec2(-0.014*k,0.),vec2(0.014*k,0.))-0.0014,px));
    else{float d=max(eS(q,vec2(0.,0.006),vec2(0.025*k,0.024)),q.y-0.006);ink=max(ink,cvg(d,px));float t=cvg(eS(q,vec2(0.,-0.012),vec2(0.012*k,0.007)),px)*cvg(d+0.001,px);ink*=1.-t;col=mix(col,vec3(0.86,0.32,0.36),t);}}}
  /* earrings */
  if(er>0.5)for(int i=0;i<2;i++){float s=i==0?-1.:1.;float X=s*0.13*cos(th)+0.008*sin(th),f=s*sin(th);if(f<-0.3)continue;float d=length(h-vec2(X,0.115))-0.0065;col=mix(col,vec3(0.92,0.74,0.3),cvg(d,px));ink=max(ink,cvg(abs(d)-0.001,px)*0.6);}
}
/* (Nuit claire, further off) the face as two dots and a short mouth, never thinner than a pixel */
float faceS(vec2 h,float th,float F,float px,vec4 EZ){float zm=bitf(EZ.x,0.,3.),bq=zm>5.5?0.88:blinkK(uET,EZ.z,1.)*0.85;float es=bitf(F,11.,2.),eh=bitf(F,13.,2.),ex=0.047+(es-1.)*0.0065,ey=0.137+(eh-1.)*0.006,ik=0.,r=max(0.017,px*0.55);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 e=prj(s*ex,ey,th);if(e.z<0.2)continue;ik=max(ik,cvg(eS(h,e.xy,vec2(r*clamp(e.z,0.5,1.),max(r*1.15*(1.-bq),px*0.45))),px));}
  vec3 m=prj(0.,0.087,th);if(m.z>0.12){float w=0.016*clamp(m.z,0.4,1.);ik=max(ik,cvg(sgS(h,m.xy-vec2(w,0.),m.xy+vec2(w,0.))-max(0.003,px*0.4),px));}
  return ik;}
#else
${FACE_GL}
/* how broad a body is, by its height under the neck: shoulders, belly (mostly forward, seen from the side), hips and legs */
float bodyW(vec2 p,float v){float sh=smoothstep(0.02,-0.07,p.y)*smoothstep(-0.4,-0.16,p.y),be=smoothstep(-0.16,-0.36,p.y)*smoothstep(-0.62,-0.44,p.y),hi=smoothstep(-0.4,-0.54,p.y);
  float fw=v>0.5&&v<3.5?(p.x<0.?1.25:0.45):1.;return 1.+vEp.y*sh*(v>1.5&&v<2.5?0.5:1.)+vEp.z*be*fw+vEp.w*hi;}
/* the details of the clothes, over what the picture has, in metres under the neck (x from the body's middle, v the side): an apron, a safety vest's bands, a suit's shirt and tie, a cook's double
   row of buttons, a uniform, scrubs, a zip, (8: nothing), a knit's ribs, a polo's collar, dungarees, a backpack, a camera on its strap, a high collar, a cardigan */
float bxS(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void detN(float k,vec2 p,float v,float px,float tT,float tB,float tN,vec3 P1,vec3 P5,vec3 P7,inout vec3 col,inout float ink){
  float xc=v<0.5?0.:v<1.5?-0.062:v<2.5?-0.1:0.,kx=v<0.5||v>3.5?1.:v<1.5?0.8:v<2.5?0.34:0.8,f=v<2.5?1.:0.;vec2 q=vec2((p.x-xc)/kx,p.y),a=vec2(abs(q.x),q.y);float w=0.0021,d;
  if(k<1.5){if(f>0.5){float hw=p.y>-0.3?0.078:0.078+0.05*smoothstep(-0.3,-0.4,p.y);d=max(abs(q.x)-hw,max(p.y+0.12,-0.72-p.y));float c=cvg(d,px)*max(tT,tB);col=mix(col,P5,c);ink=mix(ink,0.,c);ink=max(ink,cvg(abs(d)-w,px)*max(tT,tB));
      d=sgS(a,vec2(0.066,-0.12),vec2(0.045,0.));col=mix(col,P5*0.85,cvg(d-0.007,px)*tT);ink=max(ink,0.8*cvg(abs(q.y+0.42)-w,px)*step(abs(q.x),0.128)*max(tT,tB));ink=max(ink,0.8*cvg(abs(bxS(q-vec2(0.,-0.5),vec2(0.055,0.036),0.01))-w*0.8,px)*max(tT,tB));}
    else{d=abs(p.y+0.42)-0.009;col=mix(col,P5,cvg(d,px)*tT);}}
  else if(k<2.5){d=min(abs(p.y+0.23),abs(p.y+0.36))-0.018;d=min(d,max(abs(a.x-0.072)-0.014,-p.y-0.23));vec3 rf=vec3(0.86,0.88,0.86);col=mix(col,rf,cvg(d,px)*tT);ink=max(ink,0.6*cvg(abs(d)-0.0012,px)*tT);if(f>0.5&&v<1.5)ink=max(ink,cvg(abs(q.x)-w,px)*tT);}
  else if(k<3.5){if(v<1.5){float y=clamp(-p.y/0.23,0.,1.),V=a.x-0.052*(1.-y);d=max(V,-p.y-0.23);col=mix(col,vec3(0.93,0.92,0.89),cvg(d,px)*tT*step(p.y,0.01));float tie=max(a.x-(0.009+0.011*y),max(-p.y-0.228,p.y+0.03));tie=min(tie,max(a.x-0.013,abs(p.y+0.035)-0.012));
      vec3 tc=length(P5-vec3(0.85))<0.45?vec3(0.32,0.04,0.06):P5;col=mix(col,tc,cvg(tie,px)*tT);ink=max(ink,0.8*cvg(abs(tie)-0.0013,px)*tT);
      ink=max(ink,cvg(abs(d)-w,px)*tT*step(p.y,-0.004));d=min(sgS(a,vec2(0.054,-0.005),vec2(0.082,-0.1)),sgS(a,vec2(0.082,-0.1),vec2(0.006,-0.23)));ink=max(ink,0.8*cvg(d-w*0.8,px)*tT);
      ink=max(ink,cvg(max(abs(q.x)-w,p.y+0.23),px)*tT);ink=max(ink,cvg(length(q-vec2(0.012,-0.29))-0.006,px)*tT);ink=max(ink,0.7*cvg(sgS(q,vec2(0.05,-0.16),vec2(0.088,-0.155))-w,px)*tT);}}
  else if(k<4.5){if(v<1.5){float g=1.;for(int j=0;j<4;j++)g=min(g,length(a-vec2(0.036,-0.1-0.07*float(j)))-0.0062);ink=max(ink,cvg(g,px)*tT*0.8);d=min(sgS(q,vec2(0.05,-0.01),vec2(0.064,-0.09)),sgS(q,vec2(0.064,-0.09),vec2(0.064,-0.45)));ink=max(ink,0.6*cvg(d-w*0.7,px)*tT);}
    d=max(abs(p.y-0.008)-0.02,abs(p.x)-0.06);col=mix(col,vec3(0.93,0.92,0.89),cvg(d,px)*max(tN,tT));ink=max(ink,0.6*cvg(abs(d)-0.0012,px)*max(tN,tT));}
  else if(k<5.5){vec3 gd=vec3(0.75,0.55,0.16);if(v<1.5){d=min(sgS(a,vec2(0.05,-0.004),vec2(0.036,-0.07)),sgS(a,vec2(0.036,-0.07),vec2(0.003,-0.05)));ink=max(ink,0.85*cvg(d-w*0.7,px)*tT);ink=max(ink,0.8*cvg(max(abs(q.x)-w*0.8,p.y+0.05),px)*tT);
      d=stS(q-vec2(0.066,-0.13),0.02);col=mix(col,gd,cvg(d,px)*tT);ink=max(ink,0.7*cvg(abs(d)-0.001,px)*tT);d=abs(bxS(q-vec2(-0.066,-0.15),vec2(0.026,0.028),0.004));ink=max(ink,0.6*cvg(d-w*0.6,px)*tT);}
    d=max(abs(p.y+0.025)-0.012,abs(abs(p.x)-0.105)-0.026);if(v<0.5||v>3.5)col=mix(col,gd,cvg(d,px)*tT);d=abs(p.y+0.49)-0.018;col=mix(col,vec3(0.02),cvg(d,px)*max(tT,tB)*0.9);if(f>0.5)col=mix(col,gd,cvg(bxS(q-vec2(0.,-0.49),vec2(0.018,0.014),0.003),px)*max(tT,tB));}
  else if(k<6.5){if(v<1.5){d=sgS(a,vec2(0.05,-0.002),vec2(0.,-0.085));ink=max(ink,cvg(d-w,px)*tT);d=abs(bxS(q-vec2(0.066,-0.17),vec2(0.032,0.034),0.004));ink=max(ink,0.7*cvg(d-w*0.7,px)*tT);}}
  else if(k<7.5){if(v<1.5){d=abs(q.x);ink=max(ink,cvg(max(d-w,p.y+0.03),px)*tT);d=max(abs(d-0.0052)-0.0016,abs(fract(p.y/0.012)-0.5)*0.012-0.0035);ink=max(ink,0.6*cvg(d,px)*tT*step(p.y,-0.03)*step(px,0.004));d=sgS(a,vec2(0.05,-0.33),vec2(0.082,-0.42));ink=max(ink,0.8*cvg(d-w,px)*tT);}}
  else if(k<8.5){}
  else if(k<9.5){float r=abs(fract(p.x/0.017)-0.5)*0.017;ink=max(ink,0.22*cvg(r-0.0012,px)*tT*step(px,0.004));d=abs(p.y+0.02-0.5*p.x*p.x*8.)-0.012;ink=max(ink,0.6*cvg(abs(abs(p.y+0.485)-0.026)-0.0012,px)*tT);}
  else if(k<10.5){if(v<1.5){d=min(sgS(a,vec2(0.052,-0.002),vec2(0.04,-0.064)),sgS(a,vec2(0.04,-0.064),vec2(0.004,-0.036)));float c=max(max(p.y*0.4+a.x-0.047,-p.y-0.062),-(a.x*1.1+p.y+0.022));col=mix(col,P5,cvg(c,px)*tT);ink=max(ink,cvg(d-w*0.8,px)*tT);
      ink=max(ink,0.7*cvg(abs(bxS(q-vec2(0.,-0.09),vec2(0.011,0.055),0.003))-w*0.5,px)*tT);for(int j=0;j<2;j++)ink=max(ink,cvg(length(q-vec2(0.,-0.075-0.034*float(j)))-0.0034,px)*tT);}}
  else if(k<11.5){if(f>0.5){d=max(abs(q.x)-0.084,p.y+0.17);float c=cvg(d,px)*tT;col=mix(col,P7,c);ink=max(ink,cvg(abs(d)-w,px)*tT);d=abs(bxS(q-vec2(0.,-0.25),vec2(0.045,0.034),0.006));ink=max(ink,0.7*cvg(d-w*0.7,px)*tT);d=sgS(a,vec2(0.07,-0.19),vec2(0.062,0.02))-0.0135;col=mix(col,P7,cvg(d,px)*tT);ink=max(ink,cvg(abs(d)-w*0.7,px)*tT*step(-0.18,p.y));
      d=length(a-vec2(0.069,-0.19))-0.0085;col=mix(col,vec3(0.72,0.55,0.2),cvg(d,px)*tT);}
    else{d=sgS(vec2(abs(p.x),p.y),vec2(0.02,-0.26),vec2(0.075,0.02))-0.0135;d=min(d,max(p.y+0.34,abs(p.x)-0.13));col=mix(col,P7,cvg(d,px)*tT);ink=max(ink,cvg(abs(d)-w*0.7,px)*tT);}}
  else if(k<12.5){vec3 pk=dot(P5-P1,P5-P1)<0.03?P1*0.35:P5;if(v<1.5){d=sgS(a,vec2(0.078,0.01),vec2(0.092,-0.24))-0.0145;col=mix(col,pk*0.75,cvg(d,px)*tT);ink=max(ink,cvg(abs(d)-w*0.8,px)*tT);}
    else if(v>2.5){vec2 g=vec2(v>3.5?p.x:p.x-0.03,p.y+0.24);d=bxS(g,vec2(v>3.5?0.1:0.082,0.19),0.05);float c=cvg(d,px)*tT;col=mix(col,pk,c);ink*=1.-c;ink=max(ink,cvg(abs(d)-0.0035,px)*tT);float e=abs(bxS(g+vec2(0.,0.075),vec2(0.068,0.075),0.02));e=min(e,sgS(g,vec2(-0.06,0.085),vec2(0.06,0.085)));ink=max(ink,0.8*cvg(e-w*0.8,px)*tT);}
    else{d=bxS(p-vec2(0.098,-0.22),vec2(0.04,0.17),0.03);float c=cvg(d,px)*tT;col=mix(col,pk,c);ink=max(ink,cvg(abs(d)-w,px)*tT);}}
  else if(k<13.5){if(v<1.5){d=sgS(a,vec2(0.052,0.),vec2(0.024,-0.24))-0.0042;col=mix(col,vec3(0.03),cvg(d,px)*tT);d=bxS(q-vec2(0.,-0.27),vec2(0.052,0.034),0.008);d=min(d,bxS(q-vec2(0.,-0.236),vec2(0.018,0.012),0.004));col=mix(col,vec3(0.05,0.05,0.055),cvg(d,px)*tT);
      float l=length(q-vec2(0.,-0.272))-0.022;col=mix(col,vec3(0.3,0.31,0.34),cvg(l,px)*tT);col=mix(col,vec3(0.02,0.03,0.06),cvg(l+0.007,px)*tT);col=mix(col,vec3(0.85),cvg(length(q-vec2(-0.006,-0.264))-0.0035,px)*tT);}
    else if(v>2.5){d=sgS(vec2(abs(p.x),p.y),vec2(0.05,0.01),vec2(0.,-0.01))-0.004;col=mix(col,vec3(0.03),cvg(d,px)*tT);}}
  else if(k<14.5){d=max(abs(p.y-0.012)-0.036,abs(p.x)-0.075);float t=max(tN,tT);col=mix(col,P1,cvg(d,px)*tN);ink=max(ink,0.8*cvg(abs(abs(p.y-0.012)-0.036)-w*0.7,px)*step(abs(p.x),0.075)*t);}
  else{if(v<1.5){d=max(abs(q.x)-0.026,p.y+0.0);col=mix(col,P5,cvg(d,px)*tT);ink=max(ink,cvg(abs(abs(q.x)-0.026)-w*0.8,px)*tT);for(int j=0;j<4;j++)ink=max(ink,cvg(length(q-vec2(0.036,-0.16-0.07*float(j)))-0.0045,px)*tT);}}}
#endif
`;
/* the colour: the roles' weights sharpened as the picture is enlarged (they meet in a crisp line however close), blended as it shrinks.
   Top over bottom, but where the top flags a pixel the bottom (the legs) comes over it */
const FS_W=`vec4 W0=kT*ta+vec4(kB*ba.x,0.,0.,0.),W1=vec4(kT*tb.xy,kB*ba.zw),W2=vec4(kB*bb.xy,kT*tb.z+kB*bb.z,0.);
vec2 fw2=fwidth(vUv2.xy)*${AW}.0;float fp=max(fw2.x,fw2.y),kk=mix(16.0,1.0,smoothstep(0.3,1.8,fp));

#ifdef F2_OLD
float mW=cov;
#else
float mW=max(max(max(W0.x,W0.y),max(W0.z,W0.w)),max(max(W1.x,max(W1.y,W1.z)),max(W1.w,max(W2.x,max(W2.y,W2.z)))));mW=max(mW,1e-4);/* (2026-12-24: against the strongest of them: a pixel three parts share even-handedly came out black, the thin black slits under the arms) */
#endif
W0=pow(W0/mW,vec4(kk));W1=pow(W1/mW,vec4(kk));W2=pow(W2/mW,vec4(kk));W2.w=0.;float qs=dot(W0,vec4(1.))+dot(W1,vec4(1.))+W2.x+W2.y+W2.z+1e-6;`;/* (the roles' weights: the colour's and the mask's) */
/* (2026-12-27: how much light each side gets, before the colours: the shade drawn into them gives way to it) */
const FS_RIM=`vec3 rimR=vec3(0.),rimL=vec3(0.);
#if NUM_POINT_LIGHTS>0
for(int i=0;i<NUM_POINT_LIGHTS;i++){vec3 Lv=pointLights[i].position+vViewPosition;float d=length(Lv);vec3 c=pointLights[i].color*getDistanceAttenuation(d,pointLights[i].distance,pointLights[i].decay);float sx=Lv.x/max(d,1e-3);rimR+=c*max(sx,0.);rimL+=c*max(-sx,0.);}
#endif
#if NUM_DIR_LIGHTS>0
for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 c=directionalLights[i].color*0.15;float sx=directionalLights[i].direction.x;rimR+=c*max(sx,0.);rimL+=c*max(-sx,0.);}
#endif
`;
const FS_COL=`vec2 uT=vUv2.xy,uB=vUv2.zw,pfw=fwidth(vG.xy);float bX=vBx;
#ifndef F2_OLD
/* (2026-12-24) the drawn head bent to the person's own, the drawn body to their build */
if(vY.w>0.5){faceId();uT+=(headW(vG.xy)-vG.xy)*vec2(uPm.x,-uPm.y);
  /* (2026-12-27, the owner: "make the hair detail physics work well with the body and angle") the ends of the hair swing: what hangs under the chin, and a tail behind the head, a beat after the step and the turn (flatPut), more the lower */
  float hk=smoothstep(0.05,-0.09,vG.y);if(vG.z>1.5&&vG.z<3.5)hk=max(hk,smoothstep(0.12,0.18,vG.x)*smoothstep(0.26,0.08,vG.y));uT.x-=vG.w*hk*0.024*uPm.x;}
else if(vE.w>0.5){float dx=vG.x/bodyW(vG.xy*BSC,vG.w)-vG.x;uT.x+=dx*uPm.z;uB.x+=dx*uPm.z;bX+=dx*vE.x;}
#endif
vec4 ta,tb,ba,bb;
#ifdef F2_OLD
ta=texture2D(tA0,uT);tb=texture2D(tA1,uT);ba=texture2D(tA0,uB);bb=texture2D(tA1,uB);
#else
ta=texture2D(tA0,uT);tb=texture2D(tA1,uT);ba=texture2D(tA0,uB);bb=texture2D(tA1,uB);/* (these four always, outside any branch: read inside one, right at the distance where the smoother reading takes over, a pixel got no size to go by and took the smallest copy of the atlas: a head full of holes for a frame) */
{vec2 fq=fwidth(vUv2.xy)*${AW}.0;float nr=smoothstep(0.86,0.7,max(fq.x,fq.y));if(nr>0.){ta=mix(ta,texS(tA0,uT),nr);tb=mix(tb,texS(tA1,uT),nr);if(vY.w<0.5){ba=mix(ba,texS(tA0,uB),nr);bb=mix(bb,texS(tA1,uB),nr);}}}
#endif
float okT=step(vY.y-1e-4,vY.x),okB=step(vY.x,vY.z+1e-4)*step(-0.002,bX)*step(bX,1.002);/* (2026-12-01: the legs only inside their own cell's width: a top wider than them (a fishing rod, a guitar, a sax) sampled the next cells over in the atlas, pale legs standing beside the fisher and the buskers) */ta*=okT;tb*=okT;ba*=okB;bb*=okB;
#ifndef F2_OLD
if(vY.w>0.5)headAdd(vG.xy,vG.z,max(max(pfw.x,pfw.y),0.0008),ta,tb);
#endif
float cT=dot(ta,vec4(1.))+tb.x+tb.y+tb.z,cB=ba.x+ba.z+ba.w+bb.x+bb.y+bb.z,vT=tb.w/max(cT,1e-3),fT=smoothstep(0.42,0.52,vT)*(1.-vY.w);
float aT=min(cT,1.),aB=min(cB,1.),kT=mix(1.,1.-aB,fT),kB=mix(1.-aT,1.,fT),cov=kT*cT+kB*cB;if(cov<0.5)discard;
/* (2026-12-29) someone between the lens and Miko (atLens, from 512 up): in the white looks only their outline is left, a hollow drawing she shows through */
vec4 fwU=fwidth(vUv2);bool hol=vM.x>511.9&&uMode.z>0.25&&mod(floor(vM.x/16.0+0.01),16.0)<7.5;
if(hol){
#ifdef F2_MASK
bool inn=true;for(int i=0;i<4;i++){vec4 o=vec4(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.,0.,0.);o.zw=o.xy*fwU.zw*2.6;o.xy*=fwU.xy*2.6;vec4 a0=textureLod(tA0,uT+o.xy,0.),a1=textureLod(tA1,uT+o.xy,0.),b0=textureLod(tA0,uB+o.zw,0.),b1=textureLod(tA1,uB+o.zw,0.);
if(max((dot(a0,vec4(1.))+a1.x+a1.y+a1.z)*okT,vY.w>0.5?0.:(b0.x+b0.z+b0.w+b1.x+b1.y+b1.z)*okB)<0.5)inn=false;}if(inn)discard;
#else
discard;
#endif
}
bool mem=!hol&&mod(floor(vM.x/8.0+0.01),2.0)>0.5;/* (2026-12-12, story.js: a memory, Mark and Emily faded over the street: see-through by an ordered dither, its strength in the flags' bits from 16 up) */
if(mem){vec2 q=mod(floor(gl_FragCoord.xy),4.0),q2=mod(q,2.0),q4=floor(q/2.0);float by=(4.0*(2.0*q2.x+3.0*q2.y-4.0*q2.x*q2.y)+(2.0*q4.x+3.0*q4.y-4.0*q4.x*q4.y)+0.5)/16.0;if(by>mod(floor(vM.x/16.0+0.01),16.0)/15.0*(vY.w>0.5?1.7:1.0)&&!(uMode.y>0.99&&uMode.y<0.9995))/* (2026-12-27: the face stays nearly whole, or nobody knows them; in Ligne claire's day, uMode.y 0.995, no holes at all: each was inked round, a black shape) */
#ifdef F2_MASK
if(uMode.z<0.75)
#endif
discard;}/* (in the white looks' mask a memory is whole, not dithered: its holes were each outlined, a black and grey check; the compositor fades it instead, by the green: core.js) */
${FS_W}
#ifdef F2_MASK
if(uMode.z<0.5&&mod(floor(vM.x/2.0),2.0)>0.5)discard;/* (the sets' people, the festival crowd and the events', kept out; Nuit claire (uMode.z) takes them in: white with a line like everyone) */
/* (2026-12-05, the owner: "i cant really see the detail of the faces" in Nuit claire) the face's ink written into the mask itself: red, its blue
   the ink (the compositor's rule for the 3D ones, core.js), so the pen lines no longer hang on how dark the night left them in the scene:
   the whole face near (eyes, brows, nose, mouth, glasses, a dark beard, the hair's edge), only eyes and mouth further, then nothing */
if(uMode.z>0.5&&uNcF>0.5){float mI=smoothstep(0.3,0.7,W2.z/qs),sm=W0.x/qs,hw=fwidth(sm);vec2 pp=vG.xy;float px=max(fwidth(pp.x),fwidth(pp.y));
#ifndef F2_OLD
  if(vY.w>0.5){float fN=1.-smoothstep(0.011,0.017,px),fS=(1.-smoothstep(0.021,0.028,px))*(1.-fN),k=smoothstep(0.2,0.45,sm);
    if(fN>0.01&&k>0.01){vec3 fc=vec3(1.);float ik=0.,eg=0.;faceN(pp,vG.z,max(px,0.0012),fc,ik,unpk(vC2.x),unpk(vC2.z),vec3(1.),eg);ik=max(ik,smoothstep(0.5,0.7,1.-dot(fc,vec3(0.333))));mI=max(mI,ik*fN*k);}
    if(fS>0.01&&k>0.01)mI=max(mI,faceFar(pp,vG.z,px)*fS*k);
    mI=max(mI,(1.-smoothstep(0.6,1.6,abs(sm-0.5)/max(hw,1e-3)))*step(0.02,hw)*(fN+fS)*0.85);}
#else
  if(vY.w>0.5&&vG.z<2.5){float fN=1.-smoothstep(0.011,0.017,px),fS=(1.-smoothstep(0.021,0.028,px))*(1.-fN),th=vG.z*0.7853982,k=smoothstep(0.2,0.45,sm);
    if(fN>0.01&&k>0.01){vec3 fc=vec3(1.);float ik=0.,eg=0.;faceF(pp,th,vM.w,max(px,0.0012),fc,ik,unpk(vC2.x),unpk(vC2.z),unpk(vC0.x),1.,eg,vE);
      ik=max(ik,smoothstep(0.5,0.7,1.-dot(fc,vec3(0.333))));mI=max(mI,ik*fN*k);}/* (what the face drew dark over white: a dark beard, shades) */
    if(fS>0.01&&k>0.01)mI=max(mI,faceS(pp,th,vM.w,px,vE)*fS*k);
    mI=max(mI,(1.-smoothstep(0.6,1.6,abs(sm-0.5)/max(hw,1e-3)))*step(0.02,hw)*(fN+fS)*0.85);}/* (the hair's edge on the face, a pen line) */
#endif
${FS_GREY}  diffuseColor.rgb=vec3(1.,0.,mI);}
if(mem&&uMode.z>0.5)diffuseColor.rgb=vec3(1.,0.06+0.3*mod(floor(vM.x/16.0+0.01),16.0)/15.0,uNcF>0.5?diffuseColor.b:0.);if(hol)diffuseColor.rgb=vec3(1.,0.,0.);/* (2026-12-12: a memory's strength in the green, 0.06..0.36, under the 3D white's) */
#else
${FS_RIM}float ms=vM.y<0.?-1.:1.,lLs=dot(rimR-rimL,vec3(0.3,0.55,0.15))/(dot(rimR+rimL,vec3(0.3,0.55,0.15))+0.1);/* (which side of the picture the light is on: 1 the right, -1 the left) */
vec3 P0=unpk(vC0.x),P1,P2,P3,P4,P5=unpk(vC1.z),P6=unpk(vC3.x),P7=unpk(vC3.y),P8=unpk(vC3.z),P9=unpk(vC3.w);float dkS=smoothstep(0.16,0.05,dot(P0,vec3(0.2126,0.7152,0.0722))),eGl=0.,fInk=0.;
vec2 pp=vG.xy*(vY.w>0.5?vec2(1.):BSC);float mpp=max(fwidth(pp.x),fwidth(pp.y)),pf=1.-smoothstep(0.005,0.014,mpp);
if(vY.w<0.5){P1=unpk(vC0.y);P2=unpk(vC0.z);P3=unpk(vC1.x);P4=unpk(vC1.y);
  float pt=vM.z;if(pt>0.5){P1=patT(P1,P5,P3,bitf(pt,0.,4.),pp,pf);if(vC0.z==vC0.y)P2=P1;float bk=bitf(pt,4.,3.);P7=patB(P7,P5,bk,pp,pf);P6=patB(P6,P5,bk,pp,pf);}}
else{P1=unpk(vC2.x);P2=unpk(vC2.y);P3=unpk(vC2.z);P4=vec3(0.93,0.91,0.87);P5=mix(P0,vec3(0.86,0.24,0.26),0.42);}
float sI=qs-W2.z;vec3 fcol=(W0.x*P0+W0.y*P1+W0.z*P2+W0.w*P3+W1.x*P4+W1.y*P5+W1.z*P6+W1.w*P7+W2.x*P8+W2.y*P9)/max(sI,1e-6);
#ifndef F2_OLD
/* (2026-12-27) the hair: a few clean strands falling from the crown, and two soft spots of light on it that keep to the light's side as the camera goes round */
if(vY.w>0.5&&mpp<0.0085){float hk=smoothstep(0.4,0.7,W0.y/max(sI,1e-6));if(hk>0.){vec2 c=pp-vec2(0.,0.155);float q=clamp(max(c.y,0.)/0.146,0.,0.96),R=0.146*sqrt(1.-q*q),lon=asin(clamp(c.x/R,-1.,1.)),u=lon*3.1+0.35*vE.z,fi=floor(u),hs=h21(vec2(fi,2.7+floor(vE.z*9.)));
  float d=abs(fract(u)-0.5-(hs-0.5)*0.5)/3.1*R*cos(lon*0.9),yy=c.y+0.05*hs,ln=cvg(d-0.0012,mpp)*step(hs,0.72)*smoothstep(0.125,0.105,yy)*smoothstep(-0.02-0.13*hs,0.03,yy)*(1.-smoothstep(0.0028,0.006,mpp));fcol=mix(fcol,P1*0.66,ln*hk*0.6);
  float sd=lLs>0.25?1.:-1.;vec2 g=vec2(c.x*ms*sd,c.y);vec2 a=g-vec2(0.055,0.086),b=g-vec2(0.098,0.05);a=vec2(a.x*0.82-a.y*0.57,a.x*0.57+a.y*0.82);a=vec2(a.x,a.y+a.x*a.x*7.);b=vec2(b.x*0.5-b.y*0.87,b.x*0.87+b.y*0.5);
  float gl=max(smoothstep(1.2,0.72,length(a/vec2(0.031,0.0088))),smoothstep(1.25,0.7,length(b/vec2(0.0085,0.0066))));fcol=mix(fcol,P1*1.45+vec3(0.075,0.06,0.055)*(0.35+0.65*HSH),gl*hk*0.62);}}
#else
if(vY.w>0.5&&mpp<0.0032){float hk=W0.y/max(sI,1e-6);if(hk>0.2){float wv=pp.x+0.012*sin(pp.y*52.+pp.x*14.),fi=floor(wv*72.),ln=cvg(abs(fract(wv*72.)-0.5)/72.-0.0011,mpp)*step(h21(vec2(fi,3.7)),0.42);/* (2026-12-13, the owner: hair with waves and light strands, not a dark blob) */
  fcol=mix(fcol,P1*1.55+vec3(0.09,0.065,0.045),ln*hk*0.75);fcol=mix(fcol,P1*0.78,hk*0.35*cvg(abs(fract(wv*72.+0.5)-0.5)/72.-0.0007,mpp)*step(0.7,h21(vec2(fi,8.1))));
  float rr=length((pp-vec2(0.,0.165))*vec2(0.92,1.)),gl=cvg(abs(rr-0.112)-0.009,mpp)*smoothstep(0.17,0.24,pp.y)*(0.55+0.45*step(0.35,h21(vec2(fi,5.9))));fcol=mix(fcol,P1*1.7+vec3(0.12,0.1,0.08)*HSH,gl*hk*0.55);/* (2026-12-13, the owner: hair with shine: a broken ring of light round the crown, cut by the strands) */}}
#endif
float mInk=W2.z/qs,m5=W1.y/qs;
#ifndef F2_OLD
if(vY.w<0.5)mInk=mix(clamp((mInk-0.2)*2.4,0.,1.),mInk,smoothstep(0.7,1.8,fp));/* (2026-12-27: the thin line between two legs of one colour whole, not in dashes) */
#endif
float shT=clamp((vT-0.6*step(0.47,vT))/0.35,0.,1.),vB=bb.w/max(cB,1e-3),shB=clamp((vB-0.6*step(0.47,vB))/0.35,0.,1.);
float shd=clamp(((kT*cT*shT+kB*cB*shB)/cov-0.5)*mix(vY.w>0.5?SHK:7.0,1.0,smoothstep(0.7,1.8,fp))+0.5,0.,1.);
if(vY.w<0.5){float pt=vM.z,tm=(W0.y+W0.z+(bitf(pt,13.,1.)>0.5&&pp.y>-0.1&&pp.y<0.0?W0.x:0.))/qs,vw=vG.w;
  if(pt>0.5&&tm>0.4&&pf>0.01){float pr=bitf(pt,7.,4.);
    if(pr>8.5){if(vw<1.5){/* (2026-12-13: print 9, a button-up's lines: the collar's points, the placket and its buttons, a chest pocket) */float sx=vw>0.5?0.8:1.;vec2 p=vec2(pp.x/sx,pp.y),c=vec2(abs(p.x),p.y);
      float d=min(min(sgS(c,vec2(0.05,-0.004),vec2(0.032,-0.078)),sgS(c,vec2(0.032,-0.078),vec2(0.004,-0.058))),sgS(p,vec2(0.004,-0.062),vec2(0.004,-0.44)));vec2 bq=abs(p-vec2(0.066,-0.165))-vec2(0.03,0.034);d=min(d,abs(length(max(bq,0.))+min(max(bq.x,bq.y),0.)));
      d=min(d,abs(p.y+0.14)<0.002?1.:sgS(p,vec2(0.036,-0.137),vec2(0.096,-0.137)));float bt=1.;for(int j=0;j<4;j++)bt=min(bt,length(p-vec2(-0.008,-0.1-0.075*float(j)))-0.0048);
      mInk=max(mInk,max(cvg(d-0.0011,mpp),cvg(bt,mpp))*pf*0.8);}}
    else if(pr>0.5&&(vw<0.5||vw>3.5)){vec3 pc=length(P5-P1)<0.2?(dot(P1,vec3(0.33))>0.4?vec3(0.05):vec3(0.92)):P5;float d=prS(pr,vec2(vw>3.5?-pp.x:pp.x,pp.y+(vw>3.5?0.2:0.22)));fcol=mix(fcol,pc,cvg(d,mpp)*pf);mInk=max(mInk,cvg(abs(d)-0.0016,mpp)*pf*0.8);}
    if(bitf(pt,11.,1.)>0.5&&abs(vw-2.)>0.5){float sx=vw>0.5&&vw<3.5?0.7:1.;float d=sgS(pp,vec2(0.09*sx,-0.03),vec2(-0.12*sx,-0.37))-0.011;fcol=mix(fcol,vec3(0.11,0.1,0.1),cvg(d,mpp)*pf);}
    if(bitf(pt,13.,1.)>0.5){float sw=vw>1.5&&vw<2.5?0.062:0.088;float d=max(abs(pp.y+0.055)-0.03,abs(pp.x)-sw);if(vw<0.5)d=min(d,sgS(pp,vec2(0.035,-0.07),vec2(0.05,-0.24))-0.022);fcol=mix(fcol,P5,cvg(d,mpp)*pf);mInk=max(mInk,cvg(abs(d)-0.0012,mpp)*0.7*pf);}
    if(bitf(pt,12.,1.)>0.5&&vw<1.5){float x=pp.x/(vw>0.5?0.8:1.),y=-0.06-0.045*(1.-min(1.,x*x/0.0036));float d=abs(x)<0.065?abs(pp.y-y)-0.0045:1.;fcol=mix(fcol,vec3(0.86,0.7,0.3),cvg(d,mpp)*pf);mInk=max(mInk,cvg(abs(d)-0.0008,mpp)*0.4*pf);}}}

#ifndef F2_OLD
else if(vG.z<3.5&&uMode.x<1.5){float sm=smoothstep(0.35,0.6,W0.x/qs);if(sm>0.){float px=max(pfw.x,pfw.y),fade=(1.-smoothstep(0.012,0.03,px))*sm;if(fade>0.01){float ik=0.,eg=0.;vec3 fc=fcol;faceN(pp,vG.z,max(px,0.0008),fc,ik,P1,P3,P0,eg);fcol=mix(fcol,fc,fade);mInk=max(mInk,ik*fade);eGl=eg*fade;fInk=ik*fade;}}}
if(vY.w<0.5&&vE.w>0.5&&vEp.x>0.5&&pf>0.01){vec3 c2=fcol;float k2=mInk;detN(vEp.x,vec2(pp.x/bodyW(pp,vG.w),pp.y),vG.w,mpp,smoothstep(0.35,0.6,(W0.y+W0.z)/max(sI,1e-6))*step(mInk,0.6),smoothstep(0.35,0.6,(W1.z+W1.w)/max(sI,1e-6))*step(mInk,0.6),smoothstep(0.35,0.6,W0.x/max(sI,1e-6))*step(-0.05,pp.y)*step(abs(pp.x),0.07),P1,P5,P7,c2,k2);fcol=mix(fcol,c2,pf);mInk=mix(mInk,k2,pf);}
#else
else if(vG.z<2.5&&uMode.x<1.5){float sm=W0.x/qs;if(sm>0.35){float px=max(fwidth(pp.x),fwidth(pp.y)),fade=1.-smoothstep(0.012,0.03,px);if(fade>0.01){float ik=0.;vec3 fc=fcol;
  float eg=0.;faceF(pp,vG.z*0.7853982,vM.w,max(px,0.0012),fc,ik,P1,P3,P0,1.,eg,vE);fcol=mix(fcol,fc,fade*smoothstep(0.35,0.6,sm));mInk=max(mInk,ik*fade*smoothstep(0.35,0.6,sm));eGl=eg*fade*smoothstep(0.35,0.6,sm);}}}
#endif
if(vE.y!=0.&&vY.w<0.5){/* (2026-12-13, the owner: animals too, "soft blinks and glances toward Miko") over each eye the cell drew: the lid of the coat (or the mask)
  closing down over it, the dark eye's shine moved with its look (a cat's or raccoon's slit with it) */
  float r=abs(vE.y),gl=step(vE.y,0.),px=max(mpp,1e-4);if(r>px*1.2){float zm=bitf(vE.x,0.,3.),bk=zm>5.5?1.:max(blinkK(uET,vE.z,1.4),zm>3.5&&zm<4.5?0.55:0.);vec2 gz=gazeOf(vE.x,vE.z,uET);
    vec3 lc=bitf(vE.x,12.,1.)>0.5?P2:P0;
    
#ifndef F2_OLD
    /* (2026-12-24, the owner: "theyre not expresive") an animal's eye as it is: a dark brown iris almost the whole of it, a big pupil, the light in it, a paler rim of its coat so it shows on a dark one; the upper
       lid lies flat over it when it's calm, comes down when it dozes or is cross, lifts when it's curious; the lower one rises when it's glad; the brow's fold tips up at the inner end when it's worried */
    vec3 rimC=mix(lc,vec3(1.),0.16)+0.05;float hp=(zm>0.5&&zm<2.5)?1.:0.,cu=zm>2.5&&zm<3.5?1.:0.,wo=zm>4.5&&zm<5.5?1.:0.,an=zm>3.5&&zm<4.5?1.:0.;bool two=dot(vEp.xy-vEp.zw,vEp.xy-vEp.zw)>1e-9;
    for(int i=0;i<2;i++){if(i==1&&!two)break;vec2 q=i==0?vEp.xy:vEp.zw,oth=i==0?vEp.xy-vEp.zw:vEp.zw-vEp.xy;/* (oth: from the other eye to this one, seen from this point: the outer side) */float R=r*(1.+0.1*cu),ou=two?sign(oth.x)*-1.:0.;
      float d=length(q)-R;if(d>max(px*2.,r*0.7))continue;float xr=clamp(q.x/R,-1.,1.),sq=sqrt(max(0.,1.-xr*xr)),b2=max(blinkK(uET,vE.z,1.4),max(zm>5.5?1.:0.,an*0.42));
      float yT=R*sq*mix(0.86+0.14*cu,-0.75,b2)-R*(0.16*wo*xr*ou)-an*R*0.12*xr*ou*-1.,yB=-R*sq*mix(1.,0.42,hp*(1.-b2)),ins=cvg(d,px),op=ins*cvg(q.y-yT,px)*cvg(yB-q.y,px);
      float ring=cvg(d-r*0.13,px)*(1.-ins)*(1.-smoothstep(0.2,0.7,mInk))*smoothstep(0.3,0.05,dot(P0,vec3(0.333)));fcol=mix(fcol,rimC,ring*0.5);
      vec2 c=gz*R*vec2(0.24,0.16);fcol=mix(fcol,lc*0.92,ins-op);mInk*=1.-(ins-op);m5*=1.-(ins-op);
      if(gl>0.5){fcol=mix(fcol,P5,op);mInk=mix(mInk,max(cvg(eS(q,c,vec2(R*(0.34+0.2*cu),R*0.7)),px),0.),op);}
      else{vec3 ir=mix(vec3(0.16,0.085,0.045),vec3(0.36,0.2,0.1),smoothstep(-0.2,-0.9,q.y/R));fcol=mix(fcol,ir,op);mInk*=1.-op;fcol=mix(fcol,vec3(0.02,0.016,0.02),op*cvg(length(q-c)-R*0.58,px+R*0.06));}
      m5*=1.-op;if(uMode.x>0.5)mInk=mix(mInk,1.,op*cvg(length(q-c)-R*0.6,px));float hi=max(cvg(length(q-c-vec2(-0.3,0.32)*R)-R*0.27,px),0.85*cvg(length(q-c-vec2(0.34,-0.34)*R)-R*0.12,px))*op;fcol=mix(fcol,vec3(0.97,0.96,0.93),hi);mInk*=1.-hi;eGl=max(eGl,hi);
      float ln=cvg(abs(q.y-yT)-max(px*0.6,R*0.1),px)*cvg(abs(q.x)-R*1.12,px);ln=max(ln,0.7*cvg(abs(q.y-yB)-max(px*0.4,R*0.05),px)*cvg(abs(q.x)-R*0.9,px));
      ln=max(ln,max(wo,an)*cvg(abs(q.y-R*(1.42+(an-wo)*0.34*xr*ou))-max(px*0.5,R*0.09),px)*cvg(abs(q.x)-R*0.95,px));mInk=max(mInk,ln);}
#else
    for(int i=0;i<2;i++){vec2 q=i==0?vEp.xy:vEp.zw;if(i==1&&dot(vEp.xy-vEp.zw,vEp.xy-vEp.zw)<1e-9)break;float d=length(q)-r;if(d>px*2.)continue;
      float ins=cvg(d,px),xr=clamp(q.x/r,-1.,1.),sq=sqrt(max(0.,1.-xr*xr)),yT=r*(1.-2.*bk)*sq,op=ins*cvg(q.y-yT,px);vec2 c=gz*r*vec2(0.26,0.18);
      fcol=mix(fcol,lc,ins-op);mInk*=1.-(ins-op);m5*=1.-(ins-op);
      if(gl>0.5){fcol=mix(fcol,P5,op);mInk=mix(mInk,max(cvg(eS(q,c,vec2(r*0.4,r*0.68)),px),cvg(abs(d)-r*0.08,px)*0.8),op);}else{mInk=mix(mInk,1.,op);m5*=1.-op;}
      float hi=max(cvg(length(q-c-vec2(-0.32,0.34)*r)-max(r*0.34,0.0035),px),0.8*cvg(length(q-c-vec2(0.36,-0.3)*r)-r*0.13,px))*op;fcol=mix(fcol,vec3(0.97,0.96,0.93),hi);mInk*=1.-hi;eGl=max(eGl,hi);
      if(bk>0.04)mInk=max(mInk,cvg(abs(q.y-yT)-max(px*0.55,r*0.11),px)*cvg(abs(q.x)-r*1.02,px)*smoothstep(0.04,0.3,bk));}
#endif
}}

#ifndef F2_OLD
shd*=1.-0.75*smoothstep(0.1,0.6,lLs*ms);/* (the drawn shade is on the side away from a light up on the left: with the light on that side it gives way) */
#endif
float skW=W0.x/qs;fcol*=mix(vec3(1.),mix(uShd,vec3(0.88,0.72,0.7),BSC.x>1.&&uMode.x<0.5?skW:0.),shd*(1.-0.6*dkS*skW));/* (2026-12-27: a warm shade on the skin, not a violet one) *//* (dark skin shaded less deep: the face never sinks into its shadow) */
if(uMode.x>0.5)fcol=uMode.x<1.5?vec3(0.92)*mix(1.,0.84,shd):vec3(0.012);
diffuseColor.rgb=fcol;
#endif
`;
const FS_OUT=`outgoingLight=mix(diffuseColor.rgb*0.85,outgoingLight,uMode.y);
if(mem&&uMode.x<0.5&&vM.x<255.9){bool lwM=uMode.y>0.99&&uMode.y<0.9995;vec3 mC=lwM?diffuseColor.rgb:outgoingLight;float mL=min(dot(mC,vec3(0.3,0.55,0.15)),1.0);outgoingLight=mix(mC,vec3(1.0,0.9,0.74)*(lwM?0.11+mL*0.55:0.22+mL),(lwM?0.72:0.45)*(1.0-(lwM?1.0:0.75)*mInk));}/* (a memory: an old print's faded colours) */
/* (2026-12-01) faces readable on every skin in dim light: the darkest skins keep a floor of light (as a medium skin would show), the eyes'
   catchlights and whites a faint light of their own, so the ink features always stand off the skin; by day nothing changes */
if(uMode.x<0.5){outgoingLight=mix(outgoingLight,max(outgoingLight,diffuseColor.rgb*1.4*dkS),skW*(1.-mInk));outgoingLight=max(outgoingLight,vec3(0.045+0.08*dkS)*eGl);}
/* (2026-12-13, the owner: faces read at night) a soft fill on the face only: a floor of light under the skin, the eyes' whites and catchlights of the head */
{float fF=step(0.5,vY.w)*max(skW,eGl)*(1.-mInk);outgoingLight=mix(outgoingLight,max(outgoingLight,diffuseColor.rgb*0.6),fF);}
vec3 inkC=uInk*(1.-0.8*fInk*dkS);
#ifndef F2_OLD
/* (2026-12-27, the owner: "have lighting effect the color and shade of the characters too, not exagarated but little detaisl") in their own colours: a little lighter on the side the light comes from and a little of its
   colour there, a breath of shade on the other, both going round them as the camera does; never enough to darken a face. And the line round them a dark plum, not black (the looks with a line of their own keep it) */
if(uMode.x<0.5&&uMode.y>0.5){float hx=clamp(vG.x*ms/(vY.w>0.5?0.13:0.15),-1.,1.),g=lLs*hx;vec3 lc=min(lLs>0.?rimR:rimL,vec3(1.));float lm=max(lc.r,max(lc.g,lc.b));
  outgoingLight*=1.+0.12*max(g,0.)-0.15*max(-g,0.);outgoingLight+=diffuseColor.rgb*lc*0.2*max(g,0.);outgoingLight*=mix(vec3(1.),lc/max(lm,1e-3),0.16*smoothstep(0.03,0.3,lm)*(0.4+0.6*max(g,0.)));
  if(distance(uInk,vec3(0.1098,0.0784,0.0941))<0.02)inkC=vec3(0.046,0.011,0.014)*(1.-0.5*fInk*dkS);}
#endif
outgoingLight=mix(outgoingLight,inkC,mInk);
if(mod(vM.x,2.0)>0.5)outgoingLight+=P5*m5*1.4;
{vec2 o=vec2(vM.y,0.);float cR=covAt(uT+o)*okT+covAt(uB+o)*okB,cL=covAt(uT-o)*okT+covAt(uB-o)*okB;outgoingLight+=min((rimR*clamp(1.-cR,0.,1.)+rimL*clamp(1.-cL,0.,1.))*uRim.rgb*uRim.w*mix(1.0-mInk,1.0,uMode.w)*(1.+1.2*dkS*skW),vec3(1.5));
#ifndef F2_OLD
if(uMode.x<0.5)outgoingLight*=1.-0.2*abs(lLs)*clamp(1.-(lLs>0.?cL:cR),0.,1.)*(1.-mInk);/* (the edge away from the light, softly) */
#endif
}
/* (2026-12-01) the figures never glow: in their own colours their light is eased in under the bloom's threshold (lower by night), as the
   signs keep theirs; the all-white and silhouette looks are the glasses' own */
if(uMode.x<0.5){float bc=mix(0.58,0.95,uBloom),k0=bc*0.7,m=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));if(m>k0)outgoingLight*=(k0+(bc-k0)*(1.-exp(-(m-k0)/(bc-k0))))/m;}
if(mem&&vM.x<255.9&&uMode.y>0.99&&uMode.y<0.9995)outgoingLight=mix(outgoingLight,vec3(0.62,0.52,0.4),0.36);/* (Ligne claire by day flattens light into steps: the whole drawing, its ink too, faded a third of the way to old paper) */
if(mem&&vM.x<255.9&&!(uMode.y>0.99&&uMode.y<0.9995)){float l=dot(outgoingLight,vec3(0.299,0.587,0.114));outgoingLight=mix(vec3(l),outgoingLight,0.3);outgoingLight=mix(outgoingLight,vec3(1.0,0.93,0.82),0.5)+vec3(0.1,0.09,0.07);}/* (a memory: pale, warm, a little glow, over the bloom's threshold; from 256 up it is only someone fading in a doorway, flatDoor: their own colours) */
`;
const FVH=(s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;})(VS_PARS+VS_POS+FS_PARS+FS_COL+FS_OUT+FS_RIM);
const PMU={value:new THREE.Vector4()};/* (texture a metre: a head's across and down, a body's across) */
function flatMat(T,mask,old=OLD){const m=mask?new THREE.MeshBasicMaterial({color:0xffffff,fog:false,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  m.defines={};if(mask)m.defines.F2_MASK='';if(old)m.defines.F2_OLD='';
  m.onBeforeCompile=sh=>{sh.uniforms.tA0={value:T[0]};sh.uniforms.tA1={value:T[1]};Object.assign(sh.uniforms,FLATU);sh.uniforms.uNcF=NCF;sh.uniforms.uET=ET;sh.uniforms.uPm=PMU;
    /* (2026-12-27, the owner: "fix the animations of the humans, they are glitching and stretching, when sitting") the seated come nearer in depth only: moving the card's lower corners themselves bent the picture between them, long legs and a short chest, the more the closer you stood */
    let vs=sh.vertexShader.replace('#include <begin_vertex>',VS_POS).replace('#include <project_vertex>','#include <project_vertex>\nif(abs(flNr-1.)>1e-4){vec4 nr=projectionMatrix*viewMatrix*vec4(cameraPosition+(transformed-cameraPosition)*flNr,1.);if(nr.w>0.06)gl_Position.z=nr.z/nr.w*gl_Position.w;}');if(!mask)vs=vs.replace('#include <beginnormal_vertex>','vec3 objectNormal;{vec2 h2=normalize(cameraPosition.xz-iP.xz+vec2(1e-5));objectNormal=normalize(vec3(h2.x*0.62,0.6,h2.y*0.62));}');
    sh.vertexShader=VS_PARS+'\n'+vs;
    let fs=sh.fragmentShader.replace('#include <color_fragment>',FS_COL);
    if(!mask){sh.uniforms.uFF=SUNM.ff;fs='uniform float uFF;\n'+fs.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing','(gl_FrontFacing||uFF>0.5)'))/* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") a body drawn mirrored, facing the other way, is wound the other way round: the card took it for the back of the picture, turned its normal about and lit it from behind. Every side is the front now (uFF: 1 in Human vision, reallight.js; S.noSunMap: 0, as it was) */.replace('#include <opaque_fragment>',FS_OUT+'#include <opaque_fragment>');
      /* (2026-12-24, the carnival) they stand in the light of the fair's bulbs (carnlights.js) */Object.assign(sh.uniforms,FAIRLIT,RMU);sh.vertexShader='varying vec3 vFair;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFair=(modelMatrix*vec4(transformed,1.0)).xyz;');fs=FAIRGL.pars+RMGL.pars+fs.replace('#include <emissivemap_fragment>',FAIRGL.add).replace('#include <emissivemap_fragment>',RMGL.flat);/* (and in the shops' rooms: rooms.js) */}
    if(!mask){/* (in a shop's room they mark themselves in the picture's spare alpha: 1 a figure, down to a half its ink, by the same rule as the mask's) */const a=FS_COL.indexOf('if(uMode.z>0.5&&uNcF>0.5){'),b=FS_COL.indexOf('if(mem&&uMode.z>0.5)');fs=fs.replace(FS_COL,()=>FS_COL+'\nfloat rmA=1.;\n'+FS_COL.slice(a,b).replace('if(uMode.z>0.5&&','if(uRmOn>0.5&&uMode.z>0.5&&').replace('diffuseColor.rgb=vec3(1.,0.,mI);',RM_GREY)+'\n').replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uRmOn>0.5)gl_FragColor.a=rmA;');}
    sh.fragmentShader=FS_PARS+'\n'+fs;};
  m.customProgramCacheKey=()=>'flat2i'+FVH+(mask?'m':'')+(old?'o':'');return m;}
/* ---- the shadows (2026-12-27, the owner: "clever little details that are huge ... like shadows being the same as the character but clearly behind and if i spin my camera it will match my camera and stay behind the
   model"). Every figure and animal once more, in its own shape (the same pictures, the same pose, head and all), laid on the ground from its feet, away from the camera and a little to its right (behind it
   exactly, it would hide it), so it swings round as the camera does. One draw for all, off the same numbers. Softer and fainter the further from the feet. uSh: how long, how dark, how far off they are seen */
export const SHU={value:new THREE.Vector4(0.6,0.3,Q.low?30:55,0)};
const shMat=T=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,uniforms:{tA0:{value:T[0]},tA1:{value:T[1]},uSh:SHU},
  vertexShader:`attribute vec4 iP,iX,iB,iBb,iBq,iH,iHq,iHa,iL;uniform vec4 uSh;varying vec4 vU,vY,vR;varying vec3 vN,vS;
void main(){float hw=floor(iHa.w+0.5),st=mod(floor(hw/1600.+0.0001),16.)/15.;vec3 toC=cameraPosition-iP.xyz;vec2 hz=toC.xz;float hl=length(hz);hz=hl>1e-4?hz/hl:vec2(0.,1.);bool hd=position.z>0.5;st*=1.-smoothstep(uSh.z*0.6,uSh.z,length(toC));vU=vY=vR=vec4(0.);vN=vS=vec3(0.);
if(st<0.02||uSh.y<0.01||(hd&&iHq.z<=0.)){gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 Rt=vec3(hz.y,0.,-hz.x);float mir=mod(floor(iX.w/4.+0.01),2.)>0.5?-1.:1.,ty1=iBq.y+iBq.w,c,s;vec2 lc;
if(hd){lc=iHq.xy+position.xy*iHq.zw;c=cos(iHa.z);s=sin(iHa.z);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c)+iHa.xy;vU=vec4(iH.xy+vec2(position.x,1.-position.y)*iH.zw,-1.,-1.);vY=vec4(0.,-1.,-1.,1.);
  c=cos(iX.x);s=sin(iX.x);vec2 b=vec2(lc.x*c-lc.y*s,lc.x*s+lc.y*c);b.x/=mir*iX.y;vN=vec3((b.x-iBq.x)/max(iBq.z,1e-4),(ty1-b.y)/max(ty1-iL.x,1e-4),1.);vR=iB;}/* (the head leaves out what the body covers: no darker neck) */
else{lc=iBq.xy+position.xy*iBq.zw;float bx=(lc.x-iL.z)/max(iL.w,1e-4);vU=vec4(iB.xy+vec2((lc.x-iBq.x)/max(iBq.z,1e-4),(ty1-lc.y)/max(ty1-iL.x,1e-4))*iB.zw,iBb.xy+vec2(bx,(iL.y-lc.y)/max(iL.y-iBq.y,1e-4))*iBb.zw);vY=vec4(lc.y,iL.x,iBb.z>0.?iL.y:-1e9,0.);vN=vec3(bx,0.,0.);
  lc.x*=mir*iX.y;c=cos(iX.x);s=sin(iX.x);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c);}
float y=max(lc.y,-0.03);vec3 p=iP.xyz+(Rt*(lc.x+y*uSh.x*0.62)-vec3(hz.x,0.,hz.y)*y*uSh.x)*iP.w+vec3(0.,0.02,0.);vS=vec3(y,st*uSh.y,0.);
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);/* (nearer in depth only, a little at the feet, more at the head: a slope or a kerb doesn't cut it) */vec3 tc=cameraPosition-p;vec4 nr=projectionMatrix*viewMatrix*vec4(p+tc*min(0.5,(0.04+0.12*clamp(y,0.,1.8))/max(length(tc),0.1)),1.);if(nr.w>0.06)gl_Position.z=nr.z/nr.w*gl_Position.w;}`,
  fragmentShader:`uniform sampler2D tA0,tA1;varying vec4 vU,vY,vR;varying vec3 vN,vS;float cv(vec2 u,float b){vec4 a=texture2D(tA0,u,b),c=texture2D(tA1,u,b);return min(1.,dot(a,vec4(1.))+c.x+c.y+c.z);}
void main(){float t=clamp(vS.x/1.75,0.,1.),b=0.6+1.6*t,a;vec2 bu=vR.xy+vN.xy*vR.zw;float a0=cv(vU.xy,b),a1=cv(vU.zw,b),a2=cv(bu,b);
if(vY.w>0.5)a=a0*(1.-smoothstep(0.55,0.95,a2)*step(0.,vN.x)*step(vN.x,1.)*step(0.,vN.y)*step(vN.y,1.));
else a=max(a0*step(vY.y-1e-4,vY.x),a1*step(vY.x,vY.z+1e-4)*step(0.,vN.x)*step(vN.x,1.));
a=smoothstep(0.08,mix(0.8,0.55,t),a)*vS.y*mix(1.,0.65,t);if(a<0.004)discard;gl_FragColor=vec4(0.035,0.02,0.05,a);}`});
const CAP=Q.low?2200:4600;
class FlatSet{
  constructor(T){const g=new THREE.InstancedBufferGeometry(),P=[0,0,0,1,0,0,1,1,0,0,1,0,0,0,1,1,0,1,1,1,1,0,1,1];
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    const ia=n=>new THREE.InstancedBufferAttribute(new Float32Array(CAP*n),n).setUsage(THREE.DynamicDrawUsage);
    this.A={iP:ia(4),iX:ia(4),iB:ia(4),iBb:ia(4),iBq:ia(4),iL:ia(4),iH:ia(4),iHq:ia(4),iHa:ia(4),iC0:ia(4),iC1:ia(4),iC2:ia(4),iC3:ia(4),normal:ia(3),uv:ia(2)};for(const k in this.A)g.setAttribute(k,this.A[k]);
    g.instanceCount=0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e9);this.g=g;SUNM.atlas=T;/* (sunmap.js: the figures' two pictures, for their shadows) */this.n=0;this.own=[];this.dirty=false;this.T=T;
    this.mesh=new THREE.Mesh(g,flatMat(T,false));this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.name='flat-people';
    this.grp=new THREE.Group();this.grp.userData.noTiny=true;/* (its box is the one unit quad at the origin: core.js tinyCull took the whole crowd for a far speck past ~1.7 km from it) */this.grp.add(this.mesh);scene.add(this.grp);
    /* the figure mask (the outlined, flat-white looks): drawn again with a white stand-in, in that pass only (as people.js's herds) */
    if(!OLD){const sg=new THREE.InstancedBufferGeometry();sg.setIndex(g.index);sg.setAttribute('position',g.attributes.position);for(const k of ['iP','iX','iB','iBb','iBq','iL','iH','iHq','iHa'])sg.setAttribute(k,this.A[k]);sg.instanceCount=0;sg.boundingSphere=g.boundingSphere;
      const sm=this.shd=new THREE.Mesh(sg,shMat(T));sm.frustumCulled=false;sm.visible=false;sm.renderOrder=-1;sm.name='flat-shadows';this.grp.add(sm);}
    this.maskMat=flatMat(T,true);const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));pg.setDrawRange(0,0);
    this.proxy=new THREE.Mesh(pg,new THREE.MeshBasicMaterial());this.proxy.frustumCulled=false;const me=this.mesh;
    /* (2026-12-29: only what the picture itself has just drawn. In the flat, with no window in view, the town's people are left out of it, and what the card held of them was the last ones seen: Mark's and Emily's outlines stayed on the couch after they had gone) */me.onBeforeRender=()=>{this.seen=true;};
    this.proxy.onBeforeRender=(r,s,cam)=>{if(PIX.on){PXM.mask(r,s,cam);return;}if(!s.overrideMaterial||!this.n||!me.visible||!this.seen)return;this.seen=false;this.maskMat=maskFresh(r,this.maskMat);me.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,me.matrixWorld);me.normalMatrix.getNormalMatrix(me.modelViewMatrix);r.renderBufferDirect(cam,s,me.geometry,this.maskMat,me,null);};
    this.proxy.layers.set(1);this.grp.add(this.proxy);}
  alloc(o){if(this.n>=CAP)return -1;const i=this.n++;this.own[i]=o;this.count();return i;}
  count(){this.g.instanceCount=this.n;this.mesh.visible=this.n>0;const d=this.shd;if(d){d.geometry.instanceCount=this.n;d.visible=this.n>0&&SHU.value.y>0.01;}}
  free(i){const l=--this.n;if(i!==l){const o=this.own[l];this.own[i]=o;o.slot=i;for(const k in this.A){const a=this.A[k],s=a.itemSize;a.array.copyWithin(i*s,l*s,l*s+s);}}this.own[l]=null;this.count();this.dirty=true;}
  flush(){if(!this.dirty)return;this.dirty=false;for(const k in this.A){const a=this.A[k];a.clearUpdateRanges();a.addUpdateRange(0,Math.max(1,this.n)*a.itemSize);a.needsUpdate=true;}}}
/* (2026-12-14, the owner: "make the people white in the filters" in Nuit claire: once, after a load, the 2D crowd was missing from the figure mask
   altogether (orange or black like the town, never white) while Miko was white: the mask material itself drew nothing, even drawn alone, a fresh
   copy of it drew, and the material flagged for an update drew again. Not seen again in five loads; whatever left it stale, its upload list is
   rebuilt every mask draw (a few entries) and the material refreshed whenever the look changes (people.js's herds the same) */
export function maskFresh(r,m){const p=r.properties.get(m);if(p)p.uniformsList=null;const md=FLATU.uMode.value.x*7+FLATU.uMode.value.z,now=performance.now(),u=m.userData;if(u._mo&&now>u._mt-2500){u._mo.dispose();u._mo=null;}
  if(u._mf!==md||now>(u._mt||0)){if(!u._mf0){u._mf=md;u._mt=now+4000;u._mf0=1;return m;}
    /* (2026-12-26, the owner: "the humans and NPCS are no longer white again, only inside buildings") the flag above did nothing when the shader it asked for was the one already there: three.js then keeps the stale entry as it is. A fresh copy is what heals it, so the stand-in is
       swapped for one every 4 s and at each change of look; its shader is cached, the old one let go once the new has drawn */
    const c=m.clone();c.defines={...m.defines};c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;if(u._mo)u._mo.dispose();c.userData={_mf:md,_mt:now+4000,_mf0:1,_mo:m};u._mo=null;return c;}
  return m;}/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter": should the stale state above come back (people and animals not white, Miko white), the material is also flagged every 4 s, so it heals itself within seconds; the program is cached, so this is only a lookup) */
export let FSET=null;
/* ---- the three sets of characters (2026-12-28, pixel2d.js, felt2d.js): FSET is whichever is on show. PIX.on: the pixel one or the felt pen, which share it; PIX.want: the one asked for (it comes once the town's own pictures are done and the sheet is in); PIX.is: the one on show; setPeople(id) switches while playing:
   everybody drawn at that moment is moved over where they stand, the same body, clip, clothes and look */
export const PIX={on:false,want:'drawn',is:'drawn',ready:false,busy:null,err:null,ms:0};let F_OWN=null,PXM=null,MKF=null;/* (MKF: Miko in the felt pen set, mikofelt.js) */
const pixLoad=()=>PIX.busy||(PIX.busy=(async()=>{while(!F2.pass2)await new Promise(r=>setTimeout(r,250));const t0=performance.now();
  const M=await import('./pixel2d.js'),[V,b]=await Promise.all([import('./chars2d.js?pix'),M.load('assets/pixel/p'+(Q.low||renderer.capabilities.maxTextureSize<8192?64:128)+'.bin')]);
  const X=V.pixTables(ARM,IKT,FALL);X.JOBS.length=0;Object.assign(X,{SHU,ET,NCF});await M.make(X,b,b.table,maskFresh,F_OWN.grp);PXM=M;PIX.ready=true;PIX.ms=performance.now()-t0;console.info('[pixel2d] the pixel characters are in,',Math.round(PIX.ms),'ms');})().catch(e=>{PIX.err=String(e&&e.stack||e);PIX.busy=null;console.error('[pixel2d]',e);throw e;}));
function pixSwap(on){const to=on?PXM.set():F_OWN,from=FSET;if(to===from)return;const L=from.own.slice(0,from.n);from.n=0;from.own.length=0;from.count();FSET=to;PIX.on=on;
  for(const b of L){b.slot=to.alloc(b);b._pd=0;b._q=b._f=b._v=b._m=b._vh=b._mh=undefined;if(b.slot>=0&&b.px!==undefined)flatPut(b,b.px,b.py,b.pz,b.yaw||0,b.pp||0,b.pr||0);}to.dirty=true;to.count();}
const SETS={drawn:'Drawn',pixel:'Pixel',felt:'Felt pen'},setOf=v=>Object.hasOwn(SETS,v)?v:'drawn';/* (a set that is no more, kept from before: the drawn one) */
export async function setPeople(id){id=PIX.want=setOf(id);if(id!=='drawn'){try{await pixLoad();}catch(e){return false;}if(PIX.want!==id)return false;/* (another was asked for meanwhile) */PXM.look(id==='felt'?1:0);if(id==='felt'&&!MKF)MKF=await import('./mikofelt.js').catch(e=>{console.error('[mikofelt]',e);return null;});if(PIX.want!==id)return false;}if(PIX.on!==(id!=='drawn'))pixSwap(id!=='drawn');PIX.is=id;return true;}
/* the setting (Settings, Picture, Characters; the . key goes to the next one): kept in miko.people, on this device */
/* (2026-12-29, the owner: "human vision ... the characters in the main one", "dog filter ... the characters felt pen") auto: they go with what is on her nose: the felt pen with her own eyes, the drawn ones through any glasses (peoplelook.js says which, PMODE.bare). hold: a film's own set while it runs. One picked in Settings or with the . key stays */
export const PMODE={v:'auto',bare:false,hold:null};const modeOf=v=>v!=='auto'&&Object.hasOwn(SETS,v)?v:'auto';
export const peopleFor=()=>PMODE.hold||(PMODE.v==='auto'?(PMODE.bare?'felt':'drawn'):PMODE.v);
export const peopleNow=()=>{const w=peopleFor();return w===PIX.want&&(w===PIX.is||PIX.busy&&!PIX.ready)?Promise.resolve(true):setPeople(w);};
export const pixReady=()=>pixLoad().then(()=>MKF||import('./mikofelt.js')).catch(()=>0);/* (the felt pen made ready before it is wanted: the opening) */
export const PEOPLE_SETTING={id:'people',name:'Characters',key:'.',vals:['auto',...Object.keys(SETS)],lab:v=>v==='auto'?'Auto':SETS[setOf(v)],get:()=>PMODE.v,set:v=>{PMODE.v=modeOf(v);peopleNow();try{localStorage.setItem('miko.people',PMODE.v);}catch(_){}}};
if(!PXI)try{PMODE.v=modeOf((/[?&]people=(\w+)/.exec(location.search)||[])[1]||localStorage.getItem('miko.people'));PIX.want=peopleFor();}catch(_){}

// ---------------------------------------------------------------- per body: its look (body, head, palette), placing it each frame
const hh=v=>{let x=(v|0)^0x9e3779b9;x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return ((x^(x>>>16))>>>0)/4294967296;};
/* (2026-12-01) the wardrobe: a style picked first, then pieces and a palette that go together. The town's main vibe is Y2K, indie,
   alternative and hip-hop streetwear; a minority dress smart, sporty, for work, as elders always have, or as kids. Seeded per person
   (the same look every time they come back), with the season's layers: puffers, coats and beanies in winter, shorts and bare arms in
   summer. People.js's colours are left for the old 3D bodies */
const SKINS=[0xf2d6c0,0xeac4a6,0xe0b48e,0xd4a07a,0xc28c64,0xac7850,0x966444,0x825438,0x70472e,0x5e3b26];
const HAIRC=[0x16120f,0x2e1e14,0x4a3020,0x6a4226,0x8c3a1e,0xb8622a,0x9c7a48,0xd8b870,0xe8e0c8],GREY=[0x9a9894,0xc8c6c0,0xe0ded8];
const DYES=[0xf06aa8,0xb89ae8,0x4a8ae8,0x3ab8b0,0x7ad04a,0xd8302a,0xf08a30,0xf0e6b8,0x7a3ab8,0xd0d4dc,0x1a1a1e];
/* palettes: tops, bottoms, accents (collars, prints, contrast sleeves), shoes */
const PALS={
  y2k:{t:[0xf4b8cc,0xc8b4e8,0xa8d0f0,0xb8e8d0,0xf8e8a0,0xc8ccd4,0xf4f2ee,0xe84a8c,0xc8f060,0x7aa8d8,0xf0a8e0],b:[0x8ab0d8,0x5a7aa8,0xeeeae2,0xe8a0c0,0x222024,0xd0c0a0,0xc8ccd4,0xb8a8e0],
    a:[0xe84a8c,0xf4f2ee,0x7aa8d8,0xc8f060,0xf8e070,0xb89ae8,0x222024],s:[0xf2f0ea,0xc8ccd4,0xf4b8cc,0x222024,0xb8a8e0]},
  street:{t:[0x1e1e22,0xf0eee8,0x9a9ca0,0x5a5e3a,0xc8b48a,0x283048,0xc82a2a,0x2a4ab0,0x2a5a3a,0xe8742a,0xece2cc,0x5a3e2a,0x7a2a3a],b:[0x1e1e22,0x2e3a52,0x5a5e3a,0xc8b48a,0x6a6a6e,0x4a6a98,0x3a3a3e,0xd8d2c4],
    a:[0xf0eee8,0x1e1e22,0xc82a2a,0xe8c84a,0x2a4ab0,0xe8742a,0x3aa860],s:[0xf2f0ea,0x1e1e22,0xc82a2a,0xc8b48a,0x6a6a6e,0x2a4ab0]},
  indie:{t:[0xa8583a,0xc8a040,0x8a9a78,0x6a84a0,0x6a2a34,0xe8dcc4,0x6a4a34,0x5e5c42,0x30384f,0xc0909a,0x3a6a6a,0xd8c8a8],b:[0x6a4a30,0x2e3a52,0x1e1e22,0x9c8c6a,0xe0d4bc,0x4a5a7a,0x5a3a3a],
    a:[0xe8dcc4,0xc8a040,0x6a2a34,0x30384f,0xa8583a,0xf0eee8],s:[0x6a4a30,0x6c2a2e,0xe8dcc4,0x1e1e22,0x9c6c42]},
  alt:{t:[0x161618,0x2a2a2e,0x3a3a3e,0x7a1a24,0x4a2a5a,0x24342a,0xd8d0c0,0x5a1a2a],b:[0x161618,0x2a2a2e,0x7a1a24,0x3a2a4a,0x24242a],a:[0xd8302a,0x7ac83a,0xf06aa8,0xd8d0c0,0x9a6ae8,0xe8e4dc],s:[0x161618,0x161618,0x3a1a1e,0xd8d0c0]},
  smart:{t:[0x283048,0x3a3a40,0xb08a5a,0x7a7a80,0xf0eee8,0xb8cce0,0x6a2a34,0x5e5c42,0xe8dcc4],b:[0x3a3a40,0x283048,0xc8b89a,0x1e1e22,0x6a6a70],a:[0xf0eee8,0xb8cce0,0x6a2a34,0xe8dcc4],s:[0x1a1616,0x5c3c28,0x6c2a2e]},
  sporty:{t:[0x2a4ab0,0xc82a2a,0x1e1e22,0xf0eee8,0x2a8a8a,0x5a3a9a,0xf0c830,0x3aa860,0xe8742a],b:[0x1e1e22,0x283048,0x7a7a80,0x2a4ab0,0xc82a2a],a:[0xf0eee8,0x1e1e22,0xf0c830],s:[0xf2f0ea,0x1e1e22,0xc82a2a]},
  work:{t:[0xa89468,0x6a4a2e,0xd8742a,0x283048,0x5e5c42,0x8a3a2a,0x4a5a6a],b:[0xa89468,0x6a4a2e,0x3a4a64,0x5e5c42,0x3a3a3e],a:[0xe8c84a,0xf0eee8,0x2a2a2e],s:[0x5c3c28,0x3a2a1e,0x1e1a18]},
  classic:{t:[0xb08a5a,0x283048,0x3a3a40,0x6a2a34,0x2a4a3a,0xe8dcc4,0x7a7a80,0x8a6a4a],b:[0x3a3a40,0x6a6a70,0x283048,0xc8b89a,0x4a3a2e],a:[0xe8dcc4,0x6a2a34,0xf0eee8,0xc8a040],s:[0x1a1616,0x5c3c28]},
  kids:{t:[0xe83a3a,0xf0c830,0x3a7ae8,0x3ab860,0xf07ab0,0xf08a30,0x8a5ae0,0x40c0d0],b:[0x4a6a98,0x283048,0xf07ab0,0xa89468,0x3ab860,0x1e1e22],a:[0xf0eee8,0xf0c830,0xe83a3a,0x3a7ae8],s:[0xf2f0ea,0xe83a3a,0x3a7ae8,0xf07ab0,0xf0c830]}};
/* the styles: weight; tops and bottoms (weights); crop tops; top patterns, bottom patterns, prints (id: weight); straps, chains;
   hats; hair; dyed hair; glasses (0 none, 1 round, 2 square, 3 tiny shades); earrings */
const STY={
  y2k:{w:22,T:{tee:5,puff:2,hood:2,coat:0.4},B:{flare:4,mini:3,baggy:2,skirt:1,shorts:1.2,slim:0.6},crop:0.5,tp:{0:5,6:2,5:2,4:1,1:1,7:0.6},bp:{0:8,5:0.6,3:0.4},pr:{0:3,1:2,3:2,2:1.4,6:0.6},strap:0.35,chain:0.12,
    hat:{n:7,bucket:2,capB:1,phones:1,tuque:0.8},hairF:['spacebuns','pigtails','curtain','long','bob','pony','bun','wavy','puff','braids','curlylong'],hairM:['curtain','buzz','crop','curly','mop','spacebuns','bob','locs'],dye:0.45,gl:{0:7,3:3,1:0.6},er:0.5},
  street:{w:26,T:{hood:5,tee:4,puff:2.5,coat:0.4},B:{baggy:6,slim:1.5,shorts:1.6,flare:0.5,mini:0.6,skirt:0.3},crop:0.12,tp:{0:7,3:1.4,7:1,2:0.6,1:0.6},bp:{0:6,1:1.4,3:0.3},pr:{0:3,6:2,8:1.4,4:1,5:1,1:0.8},strap:0.35,chain:0.35,
    hat:{n:6,cap:2,capB:2,tuque:1.6,bucket:1,phones:1.2},hairF:['braids','locs','puff','pony','bun','curly','afro','long','buzz','curlylong'],hairM:['buzz','crop','braids','locs','afro','curly','mohawk','part'],dye:0.2,gl:{0:8,3:2},er:0.4},
  indie:{w:16,T:{tee:4,coat:2.5,hood:1.5,puff:0.6},B:{slim:3,flare:2,skirt:1.6,mini:1,baggy:1,shorts:0.6},crop:0.12,tp:{0:5,1:2.5,2:1.6},bp:{0:6,2:1},pr:{0:6,6:1,7:0.8},strap:0.25,chain:0.05,
    hat:{n:7,beret:1.4,tuque:1.6,bucket:0.6},hairF:['curtain','bob','wavy','long','mullet','wolf','bun','pixie','curly'],hairM:['mullet','wolf','mop','curtain','part','curly','crop'],dye:0.12,gl:{0:5,1:2.5,2:1},er:0.3},
  alt:{w:12,T:{tee:4,hood:2.5,coat:2,puff:0.6},B:{baggy:2.5,slim:2.5,mini:2,skirt:1,flare:0.6},crop:0.18,tp:{0:5,2:2,4:0.6,6:0.4},bp:{0:5,2:2.2},pr:{0:2,5:2,1:1,7:1,6:1},strap:0.3,chain:0.45,
    hat:{n:8,tuque:2,phones:1,capB:0.6},hairF:['wolf','mohawk','long','bob','pigtails','mullet','pixie','curtain','locs'],hairM:['mohawk','wolf','mullet','long','crop','buzz','locs','mop'],dye:0.55,gl:{0:8,1:1,3:0.8},er:0.6},
  smart:{w:7,T:{coat:3,tee:3,puff:0.6},B:{slim:4,skirt:1.6,flare:0.3},crop:0,tp:{0:8,1:1,2:0.6},bp:{0:9,2:0.6},pr:{0:1},strap:0.2,chain:0,hat:{n:9,beret:0.5},hairF:['bob','bun','long','part','pony','pixie','wavy'],hairM:['part','crop','buzz','curly','bald'],dye:0.03,gl:{0:6,2:3,1:1},er:0.2},
  sporty:{w:6,T:{hood:3,tee:3,puff:1.2},B:{slim:3,shorts:2,baggy:1},crop:0.2,tp:{0:8,7:1.5},bp:{0:9},pr:{0:3,8:2,6:1},strap:0.15,chain:0.1,hat:{n:5,cap:3,capB:1,phones:1},hairF:['pony','bun','braids','puff','bob'],hairM:['buzz','crop','curly','braids'],dye:0.08,gl:{0:9,3:1},er:0.2,suit:1},
  work:{w:4,T:{coat:2,puff:2,tee:2,hood:1},B:{baggy:3,slim:2},crop:0,tp:{0:5,2:2.5},bp:{0:9},pr:{0:1},strap:0,chain:0,hat:{n:5,tuque:3,cap:2},hairF:['pony','bun','crop'],hairM:['crop','buzz','bald','curly','part'],dye:0,gl:{0:8,2:1},er:0.05},
  classic:{w:0,T:{coat:3,tee:2.5,puff:1.5},B:{slim:4,skirt:2},crop:0,tp:{0:8,2:1},bp:{0:9},pr:{0:1},strap:0.1,chain:0,hat:{n:6,beret:1.5,cap:1.5,tuque:1},hairF:['bob','bun','pixie','wavy','part'],hairM:['part','crop','bald','buzz'],dye:0,gl:{0:4,1:2,2:3},er:0.25},
  kids:{w:0,T:{tee:4,hood:2,puff:1.5},B:{slim:2,shorts:2,skirt:1,mini:0.6,baggy:1},crop:0,tp:{0:4,1:2,6:2,7:1},bp:{0:9},pr:{0:2,1:2,2:2,3:1.4,5:1},strap:0,chain:0,hat:{n:6,tuque:2,cap:1.5,bucket:1},hairF:['pigtails','puff','bun','spacebuns','bob','curly','braids','pony'],hairM:['crop','curly','mop','buzz','afro','curtain'],dye:0.02,gl:{0:12,1:1},er:0.05}};
const FEMB=new Set(['mini','skirt']);
const pickW=(o,r)=>{let t=0;for(const k in o)t+=o[k];let u=r*t;for(const k in o){u-=o[k];if(u<=0)return k;}return Object.keys(o)[0];};
const pickA=(a,r)=>a[Math.floor(r*a.length)%a.length];
const jitC=(c,r)=>{const k=0.9+r*0.2;return (Math.min(255,((c>>16)&255)*k)<<16)|(Math.min(255,((c>>8)&255)*k)<<8)|Math.min(255,(c&255)*k);};
const isGrey=c=>{const r=(c>>16)&255,g=(c>>8)&255,b=c&255;return Math.max(r,g,b)-Math.min(r,g,b)<26&&r>120;};
const SEASON=()=>S.weather==='snow'||VIBE.wx==='snow'||VIBE.wx==='winter'?'winter':VIBE.wx==='summer'?'summer':'fall';
/* the heads by hat and hair */
const HMAP={};HEADS.forEach((H,i)=>{const h=H.hat||'n';(HMAP[h]||(HMAP[h]={}));(HMAP[h][H.k]||(HMAP[h][H.k]=[])).push(i);});
/* the face's numbers (24 bits): eyes, brows, nose, mouth, spacing, height, freckles, blush, mole, glasses, beard, earrings */
function faceOf(R,fem,st,old,kid){const E=pickW(fem?{0:3,1:1.5,2:1,3:1.6,4:1,5:2.4}:{0:4,1:1.5,2:1.4,3:1.5,4:1,5:0.3},R()),B=pickW(kid?{0:2,1:3,3:2,5:1}:{0:1,1:2.5,2:2,3:2,4:1,5:1.5},R()),N=Math.floor(R()*4),Mo=pickW({0:3.5,1:1.5,2:0.8,3:1.7,4:1.4,5:1},R());
  const es=Math.floor(R()*3),eh=Math.floor(R()*3),fr=R()<0.18?1:0,bl=R()<(fem||kid?0.45:0.15)?1:0,mo=R()<0.1?1:0,gl=+pickW(STY[st].gl,R())+(old&&R()<0.3?1:0);
  const bd=fem||kid?0:pickW(old?{0:3,1:1,2:2,4:1.5,5:1.5}:{0:6,1:1.6,2:1,3:0.6,4:0.5,5:0.4},R()),er=R()<STY[st].er*(fem?1.4:0.6)?1:0;
  return (+E)|(+B<<3)|(N<<6)|(+Mo<<8)|(es<<11)|(eh<<13)|(fr<<15)|(bl<<16)|(mo<<17)|(Math.min(3,gl)<<18)|(+bd<<20)|(er<<23);}
function humanLook(b,K){const L=b.look,a=L.a,bb=L.b,seed=(a[0]*7)^(a[2]*13)^(bb[1]*31)^Math.round(b.s*1e4);let n=0;const R=()=>hh(seed+(n++)*7919);
  const kid=b.s<0.8,old=isGrey(a[1])||b.old,fem=K.fem,sea=SEASON(),win=sea==='winter',sum=sea==='summer';
  let st=kid?'kids':old?(R()<0.7?'classic':'smart'):b.kit==='suit'||b.kit==='business'?(R()<0.75?'smart':'street'):b.kit==='worker'?'work':b.kit==='punk'?'alt':b.kit==='hoodie'?'street':null;
  if(b.styK&&STY[b.styK]&&!kid)st=b.styK;/* (a style asked for: society.js, a role's outfit) */
  if(!st){const w={};for(const k in STY)if(STY[k].w)w[k]=STY[k].w;st=pickW(w,R());}if(b.inst&&(st==='classic'||st==='kids'))st='indie';
  const S=STY[st],PL=PALS[st];
  /* the pieces, weighted by the season and the body (skirts mostly on the femme kits) */
  const Tw={...S.T},Bw={...S.B};if(win){Tw.puff=(Tw.puff||0)*3+1;Tw.coat=(Tw.coat||0)*2.5+0.6;Tw.hood=(Tw.hood||0)*1.4;Tw.tee=(Tw.tee||0)*0.25;Bw.shorts=0;Bw.mini=(Bw.mini||0)*0.4;}
  if(sum){Tw.tee=(Tw.tee||0)*2+1;Tw.hood=(Tw.hood||0)*0.4;Tw.puff=0;Tw.coat=(Tw.coat||0)*0.1;Bw.shorts=(Bw.shorts||0)*3+1;Bw.mini=(Bw.mini||0)*1.5;}
  for(const k in Bw)if(FEMB.has(k)&&!fem)Bw[k]*=st==='alt'||st==='y2k'?0.06:0.02;
  let top=pickW(Tw,R()),bot=pickW(Bw,R());
  const skin=pickA(SKINS,R());let hair=old?pickA(GREY,R()):(()=>{const d=SKINS.indexOf(skin);return d>=6&&R()<0.85?HAIRC[Math.floor(R()*3)]:pickA(HAIRC,R());})();
  const tc=jitC(pickA(PL.t,R()),R()),acs=PL.a.filter(c=>c!==tc),ac=jitC(pickA(acs.length?acs:PL.a,R()),R());let bc=jitC(pickA(PL.b,R()),R());
  if(S.suit&&R()<0.5)bc=tc;/* (a tracksuit) */
  let sleeveU=tc,sleeveL=tc,hem=tc,lay=ac;
  if(top==='tee'){const sh=R()<(sum?0.85:win?0.04:0.32);if(sh)sleeveL=skin;else if(R()<0.28&&st!=='smart')sleeveL=jitC(pickA(PL.a.concat(PL.t),R()),R());/* (a long sleeve under it) */}
  else if((top==='puff'||top==='hood')&&R()<0.22){sleeveU=sleeveL=ac;lay=tc;}/* (varsity, raglan) */
  if(top!=='coat'&&!kid&&R()<S.crop*(fem?1:0.25)*(win?0.3:1))hem=skin;else if(R()<0.08)hem=ac;
  const shoe=jitC(pickA(PL.s,R()),R()),sole=/boot|doc/.test(BG[bot].shoe)?0x1a1818:R()<0.62?0xf2f0ea:shoe;
  let hip=bc,leg=bc;if(bot==='mini'||bot==='skirt'){hip=bc;leg=(win||sea==='fall')&&R()<0.6?pickA([0x1a1818,0x2a2628,0x3a3440,0x5a4a44],R()):skin;}
  else if(R()<0.35)hip=pickA([0x1a1818,0x5c3c28,0x2a2628,0xc8ccd4],R());/* (a belt) */
  if(bot==='shorts')hip=bc;
  /* patterns and prints */
  const tp=+pickW(S.tp,R()),bp=FEMB.has(bot)?(R()<0.3?2:+pickW(S.bp,R())):+pickW(S.bp,R()),pr=top==='coat'?0:+pickW(S.pr,R()),strap=R()<S.strap?1:0,chain=R()<S.chain&&top!=='coat'?1:0;
  const scarf=R()<(win?0.55:sea==='fall'?0.2:0)&&top!=='hood'?1:0,pat=tp|(Math.min(7,bp)<<4)|(pr<<7)|(strap<<11)|(chain<<12)|(scarf<<13);
  /* the head: a hat (winter: more beanies), then hair that goes with it */
  const Hw={...S.hat};if(win)Hw.tuque=(Hw.tuque||0)*2.5+2;if(sum){Hw.tuque=0;Hw.bucket=(Hw.bucket||0)*1.6;}
  let hat=b.hatK||(b.hat?'top':b.phones?'phones':b.beret?'beret':kid?pickW({n:6,tuque:win?4:0.5,cap:1.2,bucket:0.8},R()):pickW(Hw,R()));
  const wantH=fem?(R()<0.82?S.hairF:S.hairM):(R()<0.85?S.hairM:S.hairF);let cand=HMAP[hat]?wantH.filter(k=>HMAP[hat][k]):[];if(!cand.length&&HMAP[hat])cand=Object.keys(HMAP[hat]);if(!cand.length){hat='n';cand=wantH.filter(k=>HMAP.n[k]);if(!cand.length)cand=['crop'];}
  const hk=pickA(cand,R()),hl=HMAP[hat][hk]||HMAP.n.crop,head=pickA(hl,R());
  const dye=!old&&R()<S.dye?pickA(DYES,R()):hair;if(!old&&R()<S.dye*0.35)hair=dye;
  const hc=hat==='n'?0:hat==='cowboy'?(b.hatC??0x5a3e26):hat==='top'?0x1c1a1e:hat==='phones'?pickA([0x202024,0xf0eee8,0xe84a8c,0xc8ccd4],R()):jitC(pickA(PL.a.concat(PL.t),R()),R());
  const hat2=hat==='n'?dye:hat==='cowboy'?(b.hatB??0x2a1a12):hat==='tuque'||hat==='bucket'?jitC(pickA(PL.a,R()),R()):hat==='capB'?jitC(pickA(PL.a,R()),R()):hat==='top'?0x6a1418:hc;
  const face=faceOf(R,fem,st,old,kid),lay2=b.inst&&INSTC[b.inst]?INSTC[b.inst]:lay;
  return {st,top,bot,head,hs:kid?1.2:1,ws:kid?1.08:0.94+R()*0.14,fw:0.95+R()*0.09,pal:[skin,tc,hem,sleeveU,sleeveL,lay2,hip,leg,shoe,sole],hp:[hair,hc,hat2],pat,face,inst:b.inst};}
/* ---- who they are now (2026-12-24, the owner: "even the face and style it has to be more random and unique"): from the look above, which stays as it was (every module sets its colours, prints and heads
   the same way), a second, finer one: an age from child to very old, a height, one of nine builds, a posture and a way of walking, the skull bent to the person, sixteen numbers for the features, the
   clothes' details for the season and the job (a cook's buttons, an officer's badge, a builder's bands and hard hat come from the colours society.js and shoplife.js dress them in) */
const HI=(k,hat)=>HEADS.findIndex(H=>H.k===k&&H.hat===(hat||null));
const HX={ring:HI('ring'),hijab:HI('hijab'),turban:HI('turban')};
/* builds: weight for men, for women, for the old; shoulders, belly, hips (0 to 3 each), width */
const BUILDS=[[3,3,2,1,0,0,0.93],[4,4,2,1,0,1,0.98],[2.6,1.2,0.3,3,0,1,0.98],[1.8,0.6,1,2,1,2,1.08],[1.2,0.9,1.6,1,3,2,1.07],[0.5,2.2,1.6,0,1,3,1.0],[1,2.6,1.6,0,0,1,0.92],[1.8,2,2.4,1,2,1,1.02],[1,0.6,0.4,3,1,1,1.05]];
function personOf(b,fl,K){const L=b.look,seed=((L.a[0]*7)^(L.a[2]*13)^(L.b[1]*31)^Math.round((b._s0??b.s)*1e4))+5000011;let n=0;const R=()=>hh(seed+(n++)*104729),I=k=>Math.floor(R()*k),G2=()=>(R()+R()+R())/1.5-1;/* (G2: -1 to 1, mostly near 0) */
  const kid=(b._s0??b.s)<0.8,old=!kid&&(isGrey(L.a[1])||!!b.old),fem=!!K.fem,sea=SEASON(),st=fl.st,teen=!kid&&!old&&R()<(st==='y2k'||st==='street'||st==='alt'?0.24:0.08),mid=!kid&&!old&&!teen&&R()<0.36;
  const ag=old?(R()<0.4?3:2):mid?1:0,W=BUILDS.map(q=>q[old?2:fem?1:0]),B=kid?[0,0,0,1,R()<0.25?1:0,1,1.05]:BUILDS[+pickW({...W},R())];
  const w={kid,old,teen,fem,ag,x:[],bld:B[3]+B[4]*4+B[5]*16,ws:B[6]*(0.97+R()*0.07),ht:kid?1:1+0.075*G2()-(old?0.03:teen?0.035:0),hs:kid?1.12+R()*0.08:teen?0.97+R()*0.04:0.9+R()*0.075+(B[4]>1?0.015:0),
    hu:old?0.05+R()*0.1:R()<0.2?0.03+R()*0.02:R()*0.012,sw:(R()<0.25?0.028:0.01)*(0.6+R()*0.8),dog:+pickW({0:6,1:2.4,2:1.6,3:0.8},R())};
  for(let i=0;i<40;i++)w.x.push(R());
  /* a head of their own the old list hadn't: thin on top, a scarf, a turban, a straw hat in summer */
  const H=HEADS[fl.head],bare=H&&!H.hat;w.h0=fl.head;w.h=fl.head;w.hat1=null;
  if(!kid&&!b.inst&&!b.hatK&&!b.hat&&!b.phones&&!b.beret){if(!fem&&bare&&(old&&R()<0.42||mid&&R()<0.12)&&/crop|part|bald|buzz/.test(H.k))w.h=HX.ring;
    else if(fem&&R()<0.045&&fl.pal[2]!==fl.pal[0]&&fl.pal[4]!==fl.pal[0]&&!/mini|shorts/.test(fl.bot)){w.h=HX.hijab;w.hat1=jitC(pickA([0x2a3a5a,0x6a2a34,0xe8dcc4,0x3a6a6a,0x1e1e22,0xb89ac8,0xc8a040,0x7a8a6a,0xd0909a],R()),R());}
    else if(!fem&&!teen&&R()<0.022){w.h=HX.turban;w.hat1=jitC(pickA([0xe8742a,0x2a4ab0,0x1e1e22,0xf0eee8,0x6a1a2a,0xc8a040],R()),R());w.beard=1;}
    else if(sea==='summer'&&R()<0.1){w.h=HI(fem?(R()<0.5?'long':'bob'):'bob','straw');w.hat1=0xd8c08a;w.hat2=pickA([0x2a2a2e,0x7a2a3a,0x2a4ab0],R());}}
  /* the clothes' details, when the garment and its print leave room for one */
  const pt=fl.pat||0,pl=!((pt&15)||((pt>>7)&15)),cold=sea!=='summer';let d=0;
  if(fl.top==='tee'&&pl)d=+pickW(st==='smart'||st==='classic'?{16:4,9:cold?3:0.4,10:2,14:cold?1.6:0,15:1.6,0:1}:st==='indie'?{16:2.2,9:cold?2.4:0.3,14:cold?1:0,11:0.8,15:1.4,0:2.4}:st==='work'?{11:2.4,16:2,0:2}:st==='kids'?{11:1.4,0:4}:st==='sporty'?{10:1,0:3}:st==='alt'?{16:0.8,14:0.8,0:4}:{16:0.7,10:0.4,11:0.5,0:5},R());
  else if(fl.top==='hood'&&pl)d=R()<0.42?7:0;else if(fl.top==='coat'&&st==='smart')d=R()<0.6&&!fem?3:0;
  if(!d&&!((pt>>11)&1)&&fl.top!=='coat'&&!b.inst&&!old){const u=R();if(u<(st==='kids'?0.3:st==='street'||st==='sporty'||st==='y2k'?0.17:0.1))d=12;else if(u<0.24&&(st==='indie'||st==='smart'))d=13;}
  if((pt>>13)&1&&(d===14||d===3||d===10))d=0;/* (a scarf over it) */w.det=d;return w;}
/* a trade read off the clothes a module put on them: [the detail, a hat of its own] */
const HV=new Set([0xe8f040,0xf08a20,0xf0d020,0xc8f040,0xf0c830]);
function jobOf(fl){const P=fl.pal,H=HEADS[fl.head]||{},cap=H.hat==='cap';
  if(P[5]===0xe8e4da&&P[1]===0xf4f2ec)return [4,'chef'];
  if(P[5]===0xd8dcd8&&P[2]===0xd8dcd8)return [2,cap?'hard':null];
  if(P[5]===0xd8c070)return [5,cap?'kepi':null];
  if(P[2]===0xf0ece2&&(P[5]===0xf0ece2||P[5]===0x141416))return [1,null];
  if(P[5]===0xf0eee8&&(P[1]===0x2a2e3a||P[1]===0x3a3a40))return [3,null];
  if(P[1]===P[6]&&(P[1]===0x6ab0b8||P[1]===0x7a9ad8))return [6,null];
  if(P[1]===0x3a5a8a&&P[6]===0x3a5a8a)return [11,null];
  if(P[1]===0xf2f0ea&&P[6]===0x141416&&P[4]===0xf2f0ea)return [16,null];
  return null;}
/* all of it packed for the shader. The features: from the old face's numbers (the modules' own faces, Mark's and Emily's, are set there), each kind opened out into several */
function packN(b,fl){const w=fl.nw,x=w.x,I=(i,k)=>Math.floor(x[i]*k),pk=(i,a)=>a[Math.floor(x[i]*a.length)],F=fl.face|0,et=F&7,bt=(F>>3)&7,nt=(F>>6)&3,mt=(F>>8)&7,es=(F>>11)&3,gl=(F>>18)&3,bd=(F>>20)&7;
  const pr=(fl.pat>>7)&15,po=pr===9&&!w.p9||fl.lips?1:0,kid=w.kid,fem=w.fem,old=w.old,dk=SKINS.indexOf(fl.pal[0])>=6;
  let h=fl.head===w.h0?w.h:fl.head,job=po?null:jobOf(fl);if(job&&job[1]){const j=HI(LONGH.has(HEADS[h].k)||HEADS[h].k==='hijab'?'bun':'crop',job[1]);if(j>=0&&HEADS[h].k!=='hijab'&&HEADS[h].k!=='turban')h=j;}
  if(HEADS[h].ph&&!F2.pass2)h=headBase(h);w.hd=h;const own=h===w.h&&w.h!==w.h0,H=HEADS[h];
  const hp=fl.hp||[0,0,0];w.hp=own&&w.hat1!==null?[hp[0],w.hat1,w.hat2??hx(w.hat1,0.82)]:H.hat==='hard'||H.hat==='chef'?[hp[0],hp[1]||0xf0c020,hp[1]||0xf0c020]:H.hat==='kepi'?[hp[0],hp[1]||0x1e2a48,0x141418]:hp;
  const o={ek:pk(0,[[0,3,1,4],[0,5,1],[3,4,5],[7,3,1],[6,2],[1,2,6,0]][Math.min(5,et)]),es:1+I(1,5),ex:1+es*2+I(2,2),ey:w.teen?2+I(3,3):4+I(3,4),bk:[1,1,2,3,4,5][Math.min(5,bt)],bw:bt===2?2+I(4,2):bt===1?I(4,2):fem?I(4,2):1+I(4,2),
    ir:dk?I(5,3):I(5,8),la:et===5||fem&&x[6]<0.55?1:0,gl:gl===3?(x[7]<0.42?3:0):gl===2?(fem&&x[7]<0.4?4:2):gl===1?(x[7]<0.35?5:1):0,nk:pk(8,[[0,3,0],[1,5,1],[2,4,2],[3,0,3]][nt]),ns:fem?1+I(9,4):3+I(9,5),mw:1+I(10,6),lf:I(11,4),lp:fl.lips||fem&&!kid&&x[12]<0.22?1:0,
    bd:w.beard&&bd<2?2:bd,fr:(F>>15)&1,bl:(F>>16)&1,mo:(F>>17)&1?1+I(13,3):0,ag:w.ag,er:(F>>23)&1?1+I(14,3):0,po,em:earM(H),es2:fem?I(15,5):2+I(15,6),jw:fem?(H.jaw==='s'?1:2)+I(16,H.jaw==='s'?5:7):5+I(16,H.jaw==='s'?7:10),ch:I(17,8),cr:I(18,8),cw:I(19,8),sl:I(20,8)};
  if(o.ek===3&&o.es<3)o.es=3;if(bt===0)o.bw=0;
  if(kid)Object.assign(o,{ek:pk(0,[0,2,6,3]),es:6+I(1,2),ey:I(3,2),bw:Math.min(o.bw,1),nk:pk(8,[0,3,1]),ns:I(9,3),mw:I(10,4),lf:I(11,2),jw:5+I(16,6),ch:I(17,3),bk:o.bk===4?1:o.bk,es2:2+I(15,4)});
  else if(old)Object.assign(o,{es:Math.max(0,o.es-2),ns:Math.min(7,o.ns+1),es2:Math.min(7,o.es2+2),lf:Math.min(o.lf,1),ek:x[21]<0.5?pk(0,[5,4,3,7]):o.ek,bw:fem?o.bw:1+I(4,3)});
  if(po){const m=!fl.lips;Object.assign(o,m?{ek:0,es:5,ex:3,ey:4,bk:1,bw:1,ir:1,la:1,nk:0,ns:2,mw:3,lf:1,jw:8,es2:3}:{ek:2,es:5,ex:3,ey:4,bk:3,bw:0,ir:1,la:1,nk:3,ns:1,mw:2,lf:2,jw:5,es2:2},{ch:3,cr:3,cw:3,sl:3,ag:0,mo:0,gl:0});}
  w.I=packId(o);w.id=o;w.po=po;fl.tmp=po?1:bt===4?(x[22]<0.25?4:2):bt===5?(x[22]<0.4?5:3):mt===0?1:mt===1?pk(23,[1,6]):mt===2?0:mt===3?7:mt===4?pk(23,[0,2,3]):6;if(kid&&fl.tmp===4)fl.tmp=6;
  let det=job?job[0]:pr===9?0:w.det,pat=fl.pat||0;if(det===16){det=0;if(!pr)pat|=9<<7;}else if(det&&pr&&det!==5&&det!==1&&det!==2&&det!==12&&det!==13)det=0;if(po)det=0;
  w.pat=(pat&16383)+det*16384+(po?1+16:w.bld)*262144;w.pf=fl.face;return w;}
/* the clip's cells for this body: its own (or its instrument's), else the nearest cousin's (people.js's fallbacks) */
const ANYV={};function humanCells(fl,c){const i=fl.inst;let r=(i&&HCELL[c+':'+i])||HCELL[c];
  if(!r){if(!(c in ANYV)){const k=Object.keys(HCELL).find(k=>k.startsWith(c+':'));ANYV[c]=k?HCELL[k]:null;}r=ANYV[c];}return r;}
const _fb=[0,0];let FALL=null;
function frameOf(K,c,t){let q=K.clips[c],k=c;while(!q&&k){k=FALL[k];q=k&&K.clips[k];}if(!q){q=K.clips.idle||K.clips.still;k=q===K.clips.idle?'idle':'still';}let f=Math.floor(t*q.fps)%q.n;if(f<0)f+=q.n;return [q,f,q.src||k];}
const _cam=new THREE.Vector3();
const drawn=ci=>ci!==undefined&&CELLS[ci]&&CELLS[ci].u0!==undefined&&(F2.pass2||!CELLS[ci].ph);/* (2026-12-22: a second-pass cell only once its rows are on the GPU: until then the hats and coats were being shown empty, people without a head for some seconds) */
/* (2026-12-24, Step 2 realism, the owner: "keep the upgraded progress but make it even better") the people as the sun sees them (sunmap.js): the same figures put into another set, picked for an eye off toward the sun
   (ex, ez along the ground) instead of the camera's, so the shadow has the side of them the sun is on. Each keeps, apart from its own, the side last picked for the
   sun (no flicker between two); everything of theirs is put back after. L: distance, body, distance, body...; out: how many */
let EYE=null;const _sE=new THREE.Vector3();
export function flatShade(L,n,set,ex,ez){if(!FSET||!OLD)return 0;/* (2026-12-27: the figures have a shadow of their own now, behind them as the camera sees them (SHD): none from the sun as well, or they would have two) */const F0=FSET,P=set.A.iP.array;let k=0;FSET=set;EYE=_sE;
  try{for(let i=0;i<n;i++){const b=L[i*2+1];if(!b.h||!b.fl||b._es===undefined||b.slot<0||b.pull)continue;const s0=b.slot,v=b._v,m=b._m,vh=b._vh,mh=b._mh,pd=b._pd,q=b._q,f=b._f;
      b.slot=k;b._pd=1;b._v=b._sv;b._m=b._sm;b._vh=b._svh;b._mh=b._smh;P[k*4+3]=0;_sE.set(b.px+ex*40,b.py,b.pz+ez*40);
      try{flatPut(b,b.px,b.py,b.pz,b.yaw,b.pp,b.pr);}finally{b._sv=b._v;b._sm=b._m;b._svh=b._vh;b._smh=b._mh;b.slot=s0;b._v=v;b._m=m;b._vh=vh;b._mh=mh;b._pd=pd;b._q=q;b._f=f;}k++;}}
  finally{FSET=F0;EYE=null;}return k;}
/* (2026-12-27) how strongly this one's shadow lies on the ground, 0 to 15: none when they are off it (a ride, a trapeze, a bird in the air). The ground under them is asked for now and then, not every frame */
function shadeOf(b,x,y,z,now){if(S.indoor)return 15;if(b._gt===undefined||now>b._gt||Math.abs(x-b._gx)+Math.abs(z-b._gz)>0.7){let g=y;try{g=world.heightAt(x,z,y+0.4);}catch(_){}b._gy=Number.isFinite(g)?g:y;b._gx=x;b._gz=z;b._gt=now+0.5+(b._es||0)*0.4;}return Math.round(15*cl(1.25-Math.abs(y-b._gy)/0.55,0,1));}
/* (2026-12-27, the owner: "make the hair detail physics work well with the body and angle") the swing of the hair's ends: a beat behind the steps, streaming back in a run, left behind when they turn. In the drawn cell's own x, -1 to 1 */
function swayOf(b,q,src,yaw,vh,mh,now){const dt=Math.min(0.1,Math.max(0,now-(b._yt||now)));b._yt=now;if(b._yl===undefined)b._yl=yaw;let d=yaw-b._yl;d=Math.atan2(sn(d),cs(d));b._yl=yaw-d*Math.exp(-dt*6);const run=/^(run|jog|hop|skip)/.test(src),mv=run||q.walk,p=b.t*q.fps/q.n*TAU;
  let w=-cl(d*1.4,-0.8,0.8)*(vh===2?0.5:1)*(mh?-1:1);if(mv)w+=(run?0.35:0.3)*sn(p-0.7)*(vh===2?0.3:1);else w+=0.07*sn(now*1.1+(b._es||0)*50);if(mv&&vh>0&&vh<4)w+=(run?0.6+0.2*sn(2*p-0.9):0.14+0.12*sn(2*p-0.9));return Math.round(cl(w,-1,1)*31)+32;}
export function flatPut(b,x,y,z,yaw,pitch,roll){if(PIX.on)return PXM.put(b,x,y,z,yaw,pitch,roll);const S=FSET,i=b.slot,K=b.h.kit,fl=b.fl,A=S.A,s=b.s*(K.ks||1),nw=OLD||!K.human?null:fl.nw||(fl.nw=personOf(b,fl,K));
  if(!Number.isFinite(x+y+z+yaw+(pitch||0)+(roll||0)+b.t)||!Number.isFinite(camera.position.x+camera.position.z))return;/* (2026-12-01: a body or camera with no finite place is skipped this frame; one NaN used to throw here and stop everyone drawing) */
  const cp=EYE||camera.position,dx=cp.x-x,dz=cp.z-z,cy=cs(yaw),sy=sn(yaw),lx=dx*cy-dz*sy,fz=dx*sy+dz*cy,phi=Math.atan2(lx,fz);
  const [q,f,src]=frameOf(K,b.c,b.t);let E=null,cells=null,hy=0,hr=0;
  if(K.human){E=humanCells(fl,src);if(!E)return;hy=HHY[q.s+f]+(b.hyo||0);hr=HHR[q.s+f];}/* (2026-12-21: b.hyo, the head turned a moment toward Miko or a sound: npclife.js) */else{cells=K.cells[src]||K.cells.idle||K.cells.still;if(!cells)return;}
  const nn=E?E.n:cells.n;let fr=Math.floor(f*nn/q.n);if(K.flapN&&b.fa!==undefined)fr=cl(Math.round((b.fa+1)/2*(nn-1)),0,nn-1);
  /* the side drawn, with a little hysteresis (2026-11-30): a figure turning near the line between two sides, or facing almost straight
     at the camera (where the mirror flips), no longer flickers between them */
  const av=Math.abs(phi)/(PI/4);let v=Math.min(4,Math.round(av)),mir=phi<0;if(b._v!==undefined&&Math.abs(av-b._v)<0.62)v=b._v;if(v>b.vcap)v=b.vcap;b._v=v;/* (b.vcap, 2026-12-28: never turned further from us than this side, for a staged scene: story.js) */if((v===0||v===4)&&b._m!==undefined)mir=b._m;b._m=mir;
  /* (2026-12-25, the owner: "make the insturments facing the right way": a guitar is never shown in a mirror: from the far side the player keeps the straight front or back picture) */
  if(mir&&b.inst&&ONEWAY.has(b.inst)){if(v<=1){v=0;mir=false;}else if(v>=3){v=4;mir=false;}}
  let C,Bc=null;
  if(E){/* the top and the bottom they wear (the plain ones until the second pass is in) */let ta=E.T[fl.top],ba=E.B[fl.bot];const k=fr*5+v;
    if(!ta||!drawn(ta[k]))ta=E.T.tee;if(!ba||!drawn(ba[k]))ba=E.B.slim;C=CELLS[ta[k]];Bc=CELLS[ba[k]];if(!drawn(ta[k])||!drawn(ba[k]))return;if(b.noLegs)Bc=null;/* (2026-12-29, the owner: Emily under the blanket: "remove her legs, so it give the ilusion its inside the blanket") */}
  else{C=CELLS[cells.cells[fr*5+v]];if(C&&C.ph&&!F2.pass2)return;/* (drawn in the second pass: primates.js) */}if(!C)return;
  /* the lean: the body's own up (pitch and roll, YXZ as people.js's), seen from here */
  if(nw&&!nw.po&&nw.hu>0.02)pitch=(pitch||0)+Math.min(0.03,nw.hu*0.3);/* (2026-12-24: the old a little bent) */
  let tilt=0;if(pitch||roll){const sr=sn(roll),cr=cs(roll),sp=sn(pitch),cpp=cs(pitch),ux=-sr*cy+cr*sp*sy,uy=cr*cpp,uz=sr*sy+cr*sp*cy,dl=Math.hypot(dx,dz)||1;tilt=Math.atan2((ux*dz-uz*dx)/dl,uy);}
  /* (2026-12-13, the owner: "more human") never quite still: a seated body sways with its breath, every head drifts a little, each on its own time */
  const lt0=performance.now()/1000,lt=lt0+(b._es||hh(i*131))*60,seat=K.human&&HSEAT&&HSEAT[q.s+f];if(seat)tilt+=0.011*sn(lt*1.3);else if(K.human)tilt+=0.0045*sn(lt*1.05);/* (2026-12-21: standing too, a breath's sway) */if(nw&&q.walk){const p=(b.t*q.fps/q.n)*TAU;tilt+=nw.sw*sn(p);}/* (each their own walk: some roll with it, most hardly) */const hdr=K.human?(seat?0.03:0.02)*sn(lt*0.55)+0.012*sn(lt*1.7):0;
  const P=A.iP.array,X=A.iX.array,Bq=A.iBq.array,Bu=A.iB.array,Bb=A.iBb.array,Lq=A.iL.array,o=i*4;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=s;
  X[o]=tilt;if(nw&&(!nw.I||!b._pd&&!EYE))packN(b,fl);const wsN=nw?(nw.po?1:nw.ws):fl.ws||1;X[o+1]=wsN;X[o+2]=nw?nw.pat:fl.pat||0;X[o+3]=(b._lk<15&&!EYE?lensFlags(b,fl.flags):fl.flags||0)+(mir?4:0);
  Bu[o]=C.u0;Bu[o+1]=C.v0;Bu[o+2]=C.du;Bu[o+3]=C.dv;
  if(Bc){Bq[o]=C.x0;Bq[o+1]=Bc.y0;Bq[o+2]=C.w;Bq[o+3]=C.y0+C.h-Bc.y0;Bb[o]=Bc.u0;Bb[o+1]=Bc.v0;Bb[o+2]=Bc.du;Bb[o+3]=Bc.dv;Lq[o]=C.y0;Lq[o+1]=Bc.y0+Bc.h;Lq[o+2]=Bc.x0;Lq[o+3]=Bc.w;}
  else{Bq[o]=C.x0;Bq[o+1]=C.y0;Bq[o+2]=C.w;Bq[o+3]=C.h;Bb[o]=Bb[o+1]=Bb[o+2]=Bb[o+3]=0;Lq[o]=C.y0;Lq[o+1]=-1e9;Lq[o+2]=0;Lq[o+3]=1;}
  const Hu=A.iH.array,Hq=A.iHq.array,Ha=A.iHa.array;
  const hd=nw?nw.hd:fl.head;let ex=null;if(nw)ex=EYE?b._ex:express(b,performance.now()/1000,warmTo(b,x,z,nw));
  if(K.human&&fl.head>=0){const ph=phi-hy,ah=Math.abs(ph)/(PI/4);let vh=Math.min(4,Math.round(ah)),mh=ph<0;if(b._vh!==undefined&&Math.abs(ah-b._vh)<0.62)vh=b._vh;if(vh>b.vcap)vh=b.vcap;b._vh=vh;if((vh===0||vh===4)&&b._mh!==undefined)mh=b._mh;b._mh=mh;
    let hc=HK.heads[hd][vh];if(!drawn(hc))hc=HK.heads[headBase(hd)][vh];const HC=CELLS[hc];
    const hs=HS*(nw?(nw.po?0.97:nw.hs):fl.hs||1),hx=nw?hs:hs*(fl.fw||1);if(mh){Hu[o]=HC.u0+HC.du;Hu[o+2]=-HC.du;Hq[o]=-(HC.x0+HC.w)*hx;}else{Hu[o]=HC.u0;Hu[o+2]=HC.du;Hq[o]=HC.x0*hx;}Hu[o+1]=HC.v0;Hu[o+3]=HC.dv;Hq[o+1]=HC.y0*hs;Hq[o+2]=HC.w*hx;Hq[o+3]=HC.h*hs;
    const ax=(mir?-C.nx:C.nx)*wsN,ay=C.ny,ct=cs(tilt),st=sn(tilt);Ha[o]=ax*ct+ay*st;Ha[o+1]=-ax*st+ay*ct;Ha[o+2]=tilt+(mir?-hr:hr)+hdr+(b.lu?b.lu*sn(phi):0);
    if(nw){const hu=nw.po?0:nw.hu;Ha[o]-=hu*0.3*sn(phi);Ha[o+1]-=hu*0.22;if(ex){Ha[o+2]+=ex.roll*(b._es>0.5?1:-1)*(Math.abs(cs(phi))*0.8+0.2);Ha[o+1]+=ex.drop;}}/* (2026-12-24: a stoop carries the head forward and down; the mood tips it, lifts it, lets it sink) *//* (b.lu: looking up, events.js's crowd under the Beatles' roof: the head tipped back, seen most from the side) */Ha[o+3]=vh+5*v+(OLD||EYE?800:25*swayOf(b,q,src,yaw,vh,mh,lt0)+1600*shadeOf(b,x,y,z,lt0)+(HFR[q.s+f]>>v&1?25600:0));}
  else{Hq[o+2]=0;Hq[o+3]=0;Ha[o+3]=5*v+800+(OLD||EYE?0:1600*shadeOf(b,x,y,z,lt0));const ey=C.eyes;if(ey){Hu[o]=ey[0];Hu[o+1]=ey[1];Hu[o+2]=ey.length>3?ey[3]:ey[0];Hu[o+3]=ey.length>3?ey[4]:ey[1];}}
  {const c0=A.iC0.array,c1=A.iC1.array,hu=K.human,th=(hu?(b._vh||0):v)*PI/4,mr=hu?b._mh:mir;if(b._es===undefined)b._es=hh((b.slot+1)*977+Math.round(x*13))*0.999;
    if(nw){const e=ex||b._ex;if(!EYE&&e){const yh=yaw+hy;c0[o+3]=gazeN2(b,x,y+1.5*s,z,cs(yh),sn(yh),th,mr)+e.c+e.d*8192+Math.floor(b._es*64)*262144;if(A.normal){const f=A.normal.array,g=i*3;f[g]=nw.I[1];f[g+1]=nw.I[2];f[g+2]=e.a;A.uv.array[i*2]=e.b;}}}
    else c0[o+3]=eyeState(b,x,y+(hu?1.5*s:(K.spec&&K.spec.H||0.3)*1.2),z,cy,sy,th,mr,hu)+(!hu&&C.em?4096:0)+Math.floor(b._es*64)*8192;c1[o+3]=!hu&&C.eyes?(C.eg?-1:1)*(100+C.eyes[2]):b.pull?Math.min(19,b.pull):hu&&!b.noPull&&HSEAT&&HSEAT[q.s+f]?20+1.1*cl(0.6+1.6*cs(phi),0,1):0;}/* (2026-12-13, the owner: "i dont see there legs or feet when they sit": anyone seated is drawn leaning toward the lens, the feet 1.1 m nearer, the knees 0.65, the chest a quarter, the head not at all (20 + the pull: the shader tapers it up the body), so the legs come out in front of the seat's cushions and front, as a seated person's do; none from behind; b.noPull: not at all, a child carried behind a head); 2026-12-26: measured up to their own neck, so on the ground it no longer comes over the chin; below zero above it, as only the picture's corners are moved) */
  if(!b._pd){const c0=A.iC0.array,c1=A.iC1.array,c2=A.iC2.array,c3=A.iC3.array,p=fl.pal,h=nw?nw.hp:fl.hp||[0,0,0],k=i*4;c0[k]=p[0];c0[k+1]=p[1];c0[k+2]=p[2];c1[k]=p[3];c1[k+1]=p[4];c1[k+2]=p[5];c2[o]=h[0];c2[o+1]=h[1];c2[o+2]=h[2];c2[o+3]=nw?nw.I[0]:fl.face||0;
    c3[o]=p[6]||0;c3[o+1]=p[7]||0;c3[o+2]=p[8]||0;c3[o+3]=p[9]||0;b._pd=1;}
  b._q=q;b._f=f;S.dirty=true;}
/* (2026-12-13, the owner: "make them hyper expressive") the eyes' state for the shader, a few numbers a body: the mood from what they're doing (or
   b.mood), and where they look: b.lookAt (a point), else Miko when she's near and in front of them (softening as they do), else ahead */
const MOODC={laugh:1,sitLaugh:1,grassLaugh:1,clap:1,dance:1,dance2:1,wave:1,callOut:1,cheer:1,talk:7,talk2:7,sitTalk:7,grassTalk:7,curbTalk:7,call:7,sitCall:7,
  doze:6,dozeNod:6,sleep:6,curl:6,loaf:4,grassLie:4,sitLean:4,stretch:4,shrug:3,point:3,nod:2,sitNod:2,grassHug:2,curbHug:2,pat:2,sitFeed:2,hug:2};
/* (2026-12-24) the moods by name (faces.js mood) for the animals, and for the people the old way */
const MOODN={calm:0,happy:2,laughing:1,curious:3,surprised:3,worried:5,annoyed:4,sleepy:4,sad:5,proud:2,love:2,asleep:6,talking:7};
function eyeState(b,x,y,z,cy,sy,th,mr,hu){let m=b.mood!==undefined&&b.mood!==null?b.mood:MOODC[b.c]||0,T=b.lookAt,tg=0;if(typeof m==='string')m=MOODN[m]||0;if(b.moodT&&performance.now()/1000>b.moodT){b.moodT=0;b.mood=undefined;m=0;}if(!m&&b.talking&&hu)m=7;
  if(!T&&DOGP){const dx=DOGP.x-x,dz=DOGP.z-z,d2=dx*dx+dz*dz;if(d2<(hu?20:30)&&d2>0.04){const lz=dx*sy+dz*cy;if(lz>-0.2*Math.sqrt(d2)){T=_ey.set(DOGP.x,DOGP.y+0.3,DOGP.z);if(hu&&!m&&d2<9)m=2;}}}
  let gx,gy;if(T){const dx=T.x-x,dy=T.y-y,dz=T.z-z,l=Math.hypot(dx,dy,dz)||1;let lx=dx*cy-dz*sy;const lz=dx*sy+dz*cy;if(mr)lx=-lx;gx=(lx*cs(th)-lz*sn(th))/l;gy=dy/l*1.6;tg=1;}
  else{gx=-sn(th);gy=0;}
  const q=(Math.round(cl(gx,-1,1)*7)+7)*8+(Math.round(cl(gy,-1,1)*3)+3)*128;return m+q+(b.fl&&b.fl.lips?1024:0)+tg*2048;}
const _ey=new THREE.Vector3();
/* (2026-12-24, the owner: "eyes are random") where a person's eyes go, in the head's own frame: to b.lookAt, or to Miko when she's near and in front of them, never further round than eyes turn (the head does
   the rest: b.hyo), and with nothing to look at straight ahead of the face, whichever side it is seen from. gx along the picture, gy up */
function gazeN2(b,x,y,z,cy,sy,th,mr){let T=b.lookAt,tg=0,al=0,up=0;if(!T&&DOGP&&b._wm)T=_ey.set(DOGP.x,DOGP.y+0.3,DOGP.z);
  if(T){const dx=T.x-x,dy=T.y-y,dz=T.z-z,l=Math.hypot(dx,dz)||1e-3,lx=dx*cy-dz*sy,lz=dx*sy+dz*cy;al=Math.atan2(lx,lz);up=dy/Math.hypot(l,dy)*1.5;tg=1;if(Math.abs(al)>2){al=0;up=0;tg=0;}al=cl(al,-0.75,0.75);if(mr)al=-al;}
  const gx=sn(al)*1.35*cs(th)-0.36*sn(th)*cs(al);return Math.round(cl(gx,-1,1)*7)+7+(Math.round(cl(up,-1,1)*3)+3)*16+tg*128;}
/* Miko near and in front of them: how they take her (nw.dog: most warm to her, some melt, some are curious, a few are wary of dogs) */
const WARM=[['happy',0.75],['love',0.85],['curious',0.8],['worried',0.6]];
function warmTo(b,x,z,nw){b._wm=0;if(!DOGP)return null;const dx=DOGP.x-x,dz=DOGP.z-z,d2=dx*dx+dz*dz;if(d2>20||d2<0.04)return null;const lz=dx*sn(b.yaw||0)+dz*cs(b.yaw||0);if(lz<-0.2*Math.sqrt(d2))return null;b._wm=1;return d2<11?WARM[nw.po?1:nw.dog]:null;}
/* (2026-12-29) someone on the street between the lens and Miko: they hid her whole. Whoever covers her goes see-through (the doorways' own fade, flatDoor), whoever is right in the lens goes altogether, a quarter of
   a second each way. b._lk: how much of them is left, 0 to 15. Never indoors, in a conversation's or a film's own camera, nor a memory (story.js). False: nothing of them to draw */
export function atLens(b,x,y,z){const c=camera.position,dx=x-c.x,dz=z-c.z,d2=dx*dx+dz*dz;let g=15;const k0=b._lk===undefined?15:b._lk;
  if(d2<30&&DOGP&&!S.indoor&&!S.cine&&!S.camOut&&!S.camHold&&!S.fly&&!S.noLensOut){const ex=DOGP.x-c.x,ez=DOGP.z-c.z,e=Math.hypot(ex,ez)||1e-3,t=(dx*ex+dz*ez)/e,h=c.y-y,H=1.8*(b.s||1);
    if(e<9&&t>0&&t<e-0.12&&h>-0.3&&!(t>e-0.9&&/^(pat|kneel|sitFeed)$|Hug$/.test(b.c))/* (whoever is stroking her stays) */){const w=Math.abs(dx*ez-dz*ex)/e,hu=b.h&&b.h.kit&&b.h.kit.human;
      if(h<H+0.9&&d2<(k0<8?1.2:0.8))g=0;else if(hu&&h+(DOGP.y+0.3-c.y)*t/e<H&&w<0.3+0.22*t/e+(k0<15?0.14:0))g=4;}}
  if(g===15&&k0===15)return true;const n=performance.now(),dt=Math.min(0.1,(n-(b._lt||n-16))/1000);b._lt=n;const v=k0<g?Math.min(g,k0+dt*60):Math.max(g,k0-dt*60);b._lk=v>14.9?15:v;return v>0.5;}
/* the flags as drawn: a door's fade or this one, whichever leaves less */
export function lensFlags(b,f){f=f||0;const k=b._lk;if(k===undefined||k>=15||(f&8)&&f<256)return f;const n=Math.max(1,Math.round(k));return (f&3)|(776+16*(f>=256?Math.min(n,f>>4&15):n));}
export function flatAlloc(b){if(!FSET)return -1;const K=FKITS[b.kit];if(!K)return -1;if(!b.fl)b.fl=K.human?humanLook(b,K):K.look(b);if(b.set)b.fl.flags=(b.fl.flags||0)|2;
  if(K.human){if(!b.fl.nw)b.fl.nw=personOf(b,b.fl,K);sizeOf(b);}
  const i=FSET.alloc(b);b._pd=0;return i;}
/* (2026-12-24) their own height, put on once the first time they are drawn (the feet stay down, the stride and all that hangs from their hands go with b.s); a new b.s given since is a new start */
function sizeOf(b){if(b._s0===undefined||b.s!==b._sA)b._s0=b.s;const w=b.fl&&b.fl.nw,po=b.fl&&((b.fl.pat>>7&15)===9||b.fl.lips);b.s=b._sA=OLD||!w||po?b._s0:b._s0*w.ht;}
export function flatFree(b){FSET.free(b.slot);}
/* someone going through a doorway d {x,z,nx,nz,w}, at (x,z). The room beyond an open door is a picture just in front of the wall (society.js mkUnit,
   its plane 0.165 m out), so a figure stepping through used to be sliced by it: a head left floating, half a body. Here they are drawn over that
   picture and melt into the room's dark as they step in (and out of it coming out); seen from the side they are gone sooner, so they never show over
   the wall. open: a moving door is there; without one they fade on the step. d null: off the door, themselves again. False: not to be drawn */
const DPL=0.165;
export function flatDoor(b,d,x,z,open){let k=1,pull=0;
  if(d){const v=(x-d.x)*d.nx+(z-d.z)*d.nz;if(open){const cx=camera.position.x-d.x,cz=camera.position.z-d.z,c=Math.max(0.05,(cx*d.nx+cz*d.nz)/(Math.hypot(cx,cz)||1)),deep=Math.min(0.5,(Math.max(0,(d.w||1)/2-0.3)+0.08)*c/Math.sqrt(1-Math.min(0.9999,c*c)));
      k=(v-DPL+deep)/(deep+0.12);if(v<DPL+0.4)pull=(DPL+0.4-v)/Math.max(0.35,c);}
    else k=(v-0.22)/0.4;}
  const n=k>=1?16:Math.round(k*15);if(n<=0)return false;if(d)b._dr=1;else if(!b._dr)return true;else b._dr=0;
  b.pull=pull;if(!b.fl&&b.kit&&FKITS[b.kit]&&FKITS[b.kit].human)b.fl=humanLook(b,FKITS[b.kit]);if(b.fl)b.fl.flags=((b.fl.flags||0)&3)|(n>15?0:264+16*n);return true;}
/* (npclife.js) a body's look made now: o.noB with the act's clips (o.clips): a top or bottom it hasn't for every one of them becomes the
   plain tee or slim trousers (the palette, hair, face and prints still their own), the thing in hand's colour (o.lay), a waiter's whites and blacks (o.waiter) */
const ONEWAY=new Set(['gtr','egtr','bass','hofner','violin','accordion','sax','ubass']);
export function flatLook(b,o={}){const K=FKITS[b.kit];if(!K||!K.human)return null;if(!b.fl)b.fl=humanLook(b,K);const fl=b.fl;
  if(o.noB){const ok=(t,sd)=>!!o.clips&&o.clips.every(c=>{const q=c&&HK.clips[c];if(!q)return true;const E=humanCells(fl,q.src);return !!(E&&E[sd][t]);});
    if(fl.top!=='tee'&&!ok(fl.top,'T'))fl.top='tee';if(fl.bot!=='slim'&&!ok(fl.bot,'B')){if(FEMB.has(fl.bot))fl.pal[7]=fl.pal[6];fl.bot='slim';}}
  if(o.waiter){fl.pal[1]=fl.pal[2]=fl.pal[3]=fl.pal[4]=0xf2f0ea;fl.pal[6]=fl.pal[7]=0x141416;fl.pat=0;fl.top='tee';fl.bot='slim';}
  if(o.lay!==undefined)fl.pal[5]=o.lay;b._pd=0;return fl;}
/* can this body show clip c in its own clothes (every garment for the town's clips, the plain ones for the rest)? */
export function flatHas(b,c){const q=HK.clips[c];if(!q)return false;if(!b.fl)return true;const E=humanCells(b.fl,q.src);if(!E)return false;return (b.fl.top==='tee'||!!E.T[b.fl.top])&&(b.fl.bot==='slim'||!!E.B[b.fl.bot]);}
/* a tracked point (a hand, the head) in the world: the frame on show, turned and scaled as the figure stands */
const _m=new THREE.Matrix4(),_e=new THREE.Euler(),_s=new THREE.Vector3(),_p=new THREE.Vector3();
export function flatTrack(b,k,out){const K=PIX.on?PXM.kitOf(b):b.h.kit,q=b._q||frameOf(K,b.c,b.t)[0],f=b._f||0,T=K.trk,tn=K.tn,s=b.s*(K.ks||1);if(!tn||k>=tn)return out.set(b.px,b.py,b.pz);const o=((q.s+f)*tn+k)*3;
  _m.makeRotationFromEuler(_e.set(b.pp||0,b.yaw,b.pr||0,'YXZ')).scale(_s.set(s,s,s)).setPosition(b.px,b.py,b.pz);return out.set(T[o],T[o+1],T[o+2]).applyMatrix4(_m);}
/* (2026-12-25, the owner: the wristbands "actually be on the wrist") the wrist where the DRAWING has it: the side drawn (one of five, maybe mirrored), its width and its lean,
   on the figure's own plane. k 0 the right one, 1 the left. o.ang: the forearm's direction on the screen; o.vis 0: behind the body */
const HWR_=()=>HWR;
export function flatWrist(b,k,out,o){const K=b.h.kit,i=b.slot,PX=PIX.on,HWR=PX?PXM.ctx().HWR:HWR_();if(!FSET||!K.human||!HWR||i===undefined||i<0||b._v===undefined)return false;const q=b._q||frameOf(K,b.c,b.t)[0],w=(q.s+(b._f||0))*12+k*3,A=FSET.A,X=A.iX.array,s=A.iP.array[i*4+3],mir=X[i*4+3]>=4&&Math.floor(X[i*4+3]/4+0.01)%2?-1:1,ws=X[i*4+1]*mir,ca=cs(b._v*PI/4),sa=sn(b._v*PI/4);
  const px=(HWR[w]*0.9+HWR[w+6]*0.1),py=(HWR[w+1]*0.9+HWR[w+7]*0.1),pz=(HWR[w+2]*0.9+HWR[w+8]*0.1),c=cs(X[i*4]),t=sn(X[i*4]);const u=(px*ca-pz*sa)*ws,ue=(HWR[w+6]*ca-HWR[w+8]*sa)*ws,x=u*c+py*t,y=-u*t+py*c,ex=ue*c+HWR[w+7]*t,ey=-ue*t+HWR[w+7]*c;
  const cp=EYE||camera.position,dx=cp.x-b.px,dz=cp.z-b.pz,l=Math.hypot(dx,dz)||1;out.set(b.px+dz/l*x*s,b.py+y*s,b.pz-dx/l*x*s);o.ang=Math.atan2(y-ey,x-ex);const zz=px*sa+pz*ca;o.vis=(OLD||PX?(zz<-0.03&&Math.abs(u)<0.17&&py>0.7&&py<1.5)||(zz<0.06&&Math.abs(u)<0.21&&py>=1.45&&py<1.98):(zz<-0.03&&Math.abs(u)<0.13&&py>0.66&&py<1.12)||(zz<0.06&&Math.abs(u)<0.28&&py>=1.16&&py<1.76))?0:1;/* (behind the body, behind the head) */return true;}
export function flatFlush(){if(FSET){FSET.flush();if(!OLD){const w=FLATU.uMode.value.x,d=S.dayK??1;SHU.value.x=S.indoor?0.42:0.6;SHU.value.y=S.noShade?0:(S.indoor?0.42:0.46+0.32*d)*(w>1.5?0:w>0.5?0.6:1);FSET.count();}if(PIX.on)PXM.flush(DOGP);}if(MKF)MKF.tick(PIX.is==='felt');/* (weaker at night, short and faint indoors, fainter still under the white looks; S.noShade: none) */ET.value=(performance.now()/1000)%3600;const A=window.__miko&&window.__miko.A;DOGP=A&&A.dog?A.dog.pos:null;}

// ---------------------------------------------------------------- build: once, after the world is up
let BUILD=null;
/* the second pass's rows into the textures already on the GPU (a sub-image upload and new mipmaps), then the arrays let go */
function upRows(tex,T,y0,y1){try{const p=renderer.properties.get(tex),gl=renderer.getContext();if(!p||!p.__webglTexture){tex.needsUpdate=true;return false;}
  renderer.state.bindTexture(gl.TEXTURE_2D,p.__webglTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,2);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,y0,AW,y1-y0,gl.RGBA,gl.UNSIGNED_SHORT_4_4_4_4,T.subarray(y0*AW,y1*AW));gl.generateMipmap(gl.TEXTURE_2D);renderer.state.bindTexture(gl.TEXTURE_2D,null);return true;}
  catch(e){console.warn('[chars2d] second pass upload',e);tex.needsUpdate=true;return false;}}
export function buildFlat(arm,ikt,fall){if(BUILD)return BUILD;ARM=arm;IKT=ikt;FALL=fall;
  return BUILD=(async()=>{const t0=performance.now();try{
    buildHumans();for(const k in HUMANH)FKITS[k]=humanKit(k);registerAnimals();
    /* two passes (2026-12-01): the plain tee and slim trousers, the bare heads and the animals now; every other garment, the hats and the
       second jaws once the town is up (they're worn by then: until that, the plain ones stand in) */
    const J0=JOBS.filter(j=>!CELLS[j.i].ph),J1=JOBS.filter(j=>CELLS[j.i].ph),fit=FIT(JOBS);F2.fit=fit;PMU.value.set(HPPM*BASE*fit/AW,HPPM*BASE*fit/AH,72*BASE*fit/AW,0);F2.cells=CELLS.length;F2.n0=J0.length;F2.n1=J1.length;
    const T0=new Uint16Array(AW*AH),T1=new Uint16Array(AW*AH),dbg=/[?&]flatdbg/.test(location.search);
    const y0=await drawAll(J0,T0,T1,0,fit);
    const tex=[T0,T1].map(d=>{const t=new THREE.DataTexture(d,AW,AH,THREE.RGBAFormat,THREE.UnsignedShort4444Type);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;});if(dbg)F2.T=[T0,T1,AW];
    FSET=F_OWN=new FlatSet(tex);for(const k in FKITS)FKITS[k].hh={kit:FKITS[k]};F2.ready=true;
    F2.ms=performance.now()-t0;console.info('[chars2d]',J0.length,'cells now,',J1.length,'after,',Object.keys(FKITS).length,'kits, fit',fit.toFixed(2),Math.round(F2.ms),'ms');
    /* the second pass, a slice at a time between frames */
    setTimeout(async()=>{try{const t1=performance.now();await new Promise(r=>setTimeout(r,1500));const ts=performance.now(),y1=await drawAll(J1,T0,T1,y0,fit);
      const a=upRows(tex[0],T0,y0,y1),b=upRows(tex[1],T1,y0,y1);JOBS.length=0;F2.pass2=true;for(const o of FSET.own)if(o)o._pd=0;if(PIX.want!=='drawn')setPeople(PIX.want);F2.ms2=performance.now()-ts;F2.rows=[y0,y1];
      if(!dbg){if(a&&b)for(const t of tex)t.image.data=null;else for(const t of tex)t.onUpdate=()=>{t.image.data=null;};}
      console.info('[chars2d] second pass',J1.length,'cells',Math.round(F2.ms2),'ms, rows',y0,y1,'of',AH);}catch(e){console.error('[chars2d] second pass failed',e);}},0);}
    catch(e){F2.err=String(e&&e.stack||e);console.error('[chars2d] build failed',e);}return F2.ready;})();}
export function flatRoots(){return F_OWN?[F_OWN.proxy]:[];}/* (one stand-in for both sets: PIX) */
export function flatMesh(){return FSET&&FSET.n?FSET.mesh:null;}/* (the town's drawn people themselves: rooms.js) */
export {ANI,CELLS,HCELL,HK};

/* (2026-12-28) for pixel2d.js, from the ?pix copy: the tables made, nothing drawn; and what its own flatPut and its baking page work with */
export function pixTables(arm,ikt,fall){ARM=arm;IKT=ikt;FALL=fall;buildHumans();const NH=CELLS.length;for(const k in HUMANH)FKITS[k]=humanKit(k);registerAnimals();F2.pass2=true;
  return {PXI,NH,CELLS,JOBS,HCELL,HK,HEADS,FKITS,LN,HS,VIEWS,HTRK,HHY,HHR,HSEAT,HFR,HWR,humanCells,frameOf,personOf,jobOf,headBase,HI,LONGH,sizeOf,humanLook,eyeState,warmTo,shadeOf,lensFlags,hh,ONEWAY,SHU,FS_PARS,FS_RIM,NCF,ET,CAP,
    setPen:p=>{PXP=p;},setCell:d=>{D=d;},setDog:p=>{DOGP=p;}};}
