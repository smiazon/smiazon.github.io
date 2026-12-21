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
// ============================================================================
import {THREE,scene,camera,FLATU,renderer,S,VIBE} from './core.js';
import {Q} from './quality.js';

const PI=Math.PI,TAU=PI*2,sn=Math.sin,cs=Math.cos,cl=(v,a,b)=>v<a?a:v>b?b:v;
export const F2={ready:false,ms:0,cells:0,fit:1,err:null,full:0};
const AW=Q.low?2048:4096,AH=AW*2,BASE=Q.low?0.5:1,PAD=4,SH=512;/* (2026-12-01: two pages tall, 4096 × 8192: the town's small acts, npclife.js, without shrinking everyone) */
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
const FIT=list=>{let area=0;for(const j of list){const c=CELLS[j.i];area+=(c.w*j.ppm*BASE+2*PAD+1)*(c.h*j.ppm*BASE+2*PAD+1);}return Math.min(1,Math.sqrt(AW*AH*0.915/area));};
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
  D={p,ink:1.55/p,sh:2.1/p,x:x+PAD,y:y+PAD,c};try{j.fn(D);}catch(e){console.warn('[chars2d] cell failed',e);}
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
function fillR(q,r){for(let k=0;k<3;k++){const g=G[k];g.fillStyle=k===2?'#000':(r>=0&&((r/3)|0)===k?RC[r%3]:'#000');g.fill(q);}}
/* a part: an ink ring round it (over whatever is behind), its flat colour, the soft shade on the side away from the light */
function part(q,r,o){const t=o&&o.ink!==undefined?o.ink:D.ink;if(t>0)for(let k=0;k<3;k++){const g=G[k];g.fillStyle=g.strokeStyle=k===2?'#f00':'#000';g.lineWidth=2*t;g.fill(q);g.stroke(q);}
  fillR(q,r);const s=o&&o.sh!==undefined?o.sh:1;if(s>0){const g=G[2];g.save();g.clip(q);g.fillStyle='#0f0';g.fill(q);g.translate(-D.sh*s,D.sh*s*0.8);g.fillStyle='#000';g.fill(q);g.restore();}}
/* a region of another colour inside a part (no ring of its own) */
function sub(q,r,clip){for(let k=0;k<2;k++){const g=G[k];if(clip){g.save();g.clip(clip);}g.fillStyle=((r/3)|0)===k?RC[r%3]:'#000';g.fill(q);if(clip)g.restore();}}
function inkL(q,w){for(let k=0;k<3;k++){const g=G[k];g.strokeStyle=k===2?'#f00':'#000';g.lineWidth=w||D.ink;g.stroke(q);}}
function inkF(q){for(let k=0;k<3;k++){const g=G[k];g.fillStyle=k===2?'#f00':'#000';g.fill(q);}}

// ---------------------------------------------------------------- vectors (arrays)
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* pitch (about x: +y leans to +z), yaw (about y: +z turns to +x), roll (about z), applied roll, pitch, yaw */
function R3(v,p,y,r){let [x,Y,z]=v,t;if(r){t=x*cs(r)-Y*sn(r);Y=x*sn(r)+Y*cs(r);x=t;}if(p){t=Y*cs(p)-z*sn(p);z=Y*sn(p)+z*cs(p);Y=t;}if(y){t=x*cs(y)+z*sn(y);z=-x*sn(y)+z*cs(y);x=t;}return [x,Y,z];}

// ================================================================ PEOPLE
/* the figure (metres, facing +z, its left +x): legs, arms, a spine; the head rides the neck base (nb) */
/* (2026-11-30, cuter: shorter legs, narrower soft shoulders, a short neck; the big round head makes up the height) */
const LN={th:0.365,sn:0.355,up:0.255,fo:0.225,hipW:0.085,shW:0.115,shY:0.43,nbY:0.49,ft:0.1,py:0.79};
const HS=1.62;/* (the heads drawn this much up on the bodies: round, about a fifth of the height; 1.18 before) */
function ik2(S,T,a,b,pole){const D0=sub3(T,S),dl=cl(len(D0),0.25*(a+b),0.995*(a+b)),d=nrm(D0),ca=cl((a*a+dl*dl-b*b)/(2*a*dl),-1,1),sa=Math.sqrt(1-ca*ca);
  let P=sub3(pole,mul(d,dot(pole,d)));P=nrm(P);const E=add(add(S,mul(d,a*ca)),mul(P,a*sa));return [E,add(S,mul(d,dl))];}
/* a pose: pelvis (y, x, z), lean (pitch), side (roll), tw (twist); legs L/R [swing, knee bend, splay, toe] or {ik:[x,y,z]};
   arms aL/aR [swing, out, elbow] or {d:[upper dir, fore dir]} or {ik: hand target from the pelvis}; head [pitch, yaw, roll];
   plant: feet put down on the ground (y = 0) */
function joints(P){const pel=[P.x||0,P.y??LN.py,P.z||0],lean=P.lean||0,side=P.side||0,tw=P.tw||0,T=v=>R3(v,lean,tw,side),J={pel,T};
  for(const sd of ['L','R']){const s=sd==='L'?1:-1,g=P[sd]||[0.02,0.06,0.05,0],hip=add(pel,R3([s*LN.hipW,-0.04,0],0,P.htw??tw*0.3,side*0.4));let kn,an;
    if(g.ik){[kn,an]=ik2(hip,add(pel,g.ik),LN.th,LN.sn,[s*0.1,0.1,1]);}
    else{const a=g[0],kb=g[1],ab=g[2]||0,td=[s*sn(ab),-cs(a)*cs(ab),sn(a)*cs(ab)];kn=add(hip,mul(td,LN.th));const a2=a-kb,v=nrm([s*sn(ab)*0.4,-cs(a2),sn(a2)]);an=add(kn,mul(v,LN.sn));}
    const fp=g.ik?(g.fp||0):(g[3]||0),toe=add(an,[0,-0.05+0.11*sn(fp),LN.ft*cs(fp)]);J['hip'+sd]=hip;J['kn'+sd]=kn;J['an'+sd]=an;J['toe'+sd]=toe;}
  J.wa=add(pel,T([0,0.1,0]));J.ch=add(pel,T([0,0.32,0]));J.nb=add(pel,T([0,LN.nbY,0.01]));
  for(const sd of ['L','R']){const s=sd==='L'?1:-1,sh=add(pel,T([s*LN.shW,LN.shY,0])),a=P['a'+sd];let el,wr;
    if(a&&a.ik){[el,wr]=ik2(sh,add(pel,a.ik),LN.up,LN.fo,[s*0.55,-1,-0.45]);}
    else if(a&&a.d){el=add(sh,mul(nrm(a.d[0]),LN.up));wr=add(el,mul(nrm(a.d[1]),LN.fo));}
    else{const [f,ab,eb]=a||[0.03,0.1,0.2],u=[s*sn(ab),-cs(ab)*cs(f),cs(ab)*sn(f)];el=add(sh,mul(u,LN.up));const f2=f+eb;wr=add(el,mul(nrm([s*sn(ab)*0.5,-cs(f2),sn(f2)]),LN.fo));}
    J['sh'+sd]=sh;J['el'+sd]=el;J['wr'+sd]=wr;J['ha'+sd]=add(wr,mul(nrm(sub3(wr,el)),0.045));}
  const h=P.head||[0,0,0];J.hy=h[1];J.hr=h[2]+side;J.hp=h[0]+lean;
  if(P.plant){const m=Math.min(J.anL[1],J.anR[1],J.toeL[1]+0.035,J.toeR[1]+0.035),dy=0.082-m+(P.lift||0);for(const k in J)if(Array.isArray(J[k]))J[k]=[J[k][0],J[k][1]+dy,J[k][2]];}
  J.head=add(J.nb,R3([0,0.165*HS,0.02],J.hp*0.5,J.hy,J.hr));J.top=add(J.nb,R3([0,0.285*HS,0],J.hp*0.5,J.hy,J.hr));J.mid=add(J.nb,R3([0,0.165*HS,0],J.hp*0.5,J.hy,J.hr));
  return J;}
/* the tracked points, as people.js's: right hand, left hand, head, left foot, right foot, neck, hips, crown, mid-head */
const TRK_H=J=>[J.haR,J.haL,J.head,J.anL,J.anR,J.nb,J.pel,J.top,J.mid];

// ---- the clips
const AD=(A,u)=>{const o=A(u),r={};for(const k in o)r['a'+k]={d:o[k].map(v=>[v.x,v.y,v.z])};return r;};
const ST=u=>{const f=(u*2)%1;return f<0.35?1-2*Math.sin(f/0.35*PI/2):-1+2*Math.sin((f-0.35)/0.65*PI/2);};
const HANGL=[0.04,0.12,0.2],STAND={L:[0.03,0.06,0.06,0],R:[-0.04,0.07,0.07,0]},SEAT={y:0.56,z:-0.04,L:[1.3,1.38,0.07,0],R:[1.3,1.38,0.07,0]};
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
  const mouth=[-0.03,0.66,0.17],ear=[-0.12,0.72,0.04];
  return {
  /* ---- the idle life: standing (talking, listening, laughing, a shrug, a sip, arms folded...) */
  talk2:{n:4,dur:1.8,tpl:'AB',f:u=>idleP({...talkA(u),head:[0,0.1*W(u),0.05*W(u+0.25)]})},
  nod:{n:2,dur:1.1,tpl:'AB',f:u=>idleP({lean:u<0.5?0.02:0.11,aL:HANGL,aR:HANGL,head:[0,0,0.04]})},
  laugh:{n:4,dur:0.5,tpl:'AB',f:u=>idleP({y:LN.py-0.012*B(u*2),lean:-0.1+0.07*B(u),side:0.035*W(u),aR:{ik:[-0.06,0.14+0.02*B(u*2),0.17]},aL:{ik:[0.2,0.24+0.06*B(u),0.2]},head:[0,0.04*W(u),0.1*W(u)+0.04]})},
  shrug:{n:2,dur:1.6,tpl:'AB',f:u=>u<0.5?idleP():idleP({aL:{ik:[0.26,0.2,0.2]},aR:{ik:[-0.26,0.2,0.2]},head:[0,0,0.18]})},
  point:{n:2,dur:2,tpl:'A',f:u=>idleP({aR:{ik:[-0.27,0.55+0.03*u,0.4]},head:[0,-0.25,0]})},
  thumb:{n:1,dur:1,tpl:'A',f:u=>idleP({aR:{ik:[-0.12,0.42,0.3]}})},
  sip:{n:3,dur:3.6,tpl:'AB',prop:'cup',f:u=>idleP(u<0.33?{aR:A(ARM.cup,u).aR}:u<0.66?{aR:{ik:mouth},lean:-0.04,head:[-0.12,0,0.05]}:{aR:{ik:[-0.12,0.32,0.22]},aL:{ik:[0.08,0.28,0.24]},head:[0,0.05,0.03]})},
  hair:{n:2,dur:2.2,tpl:'A',f:u=>idleP({aR:{ik:[-0.12,0.86+0.03*u,0.02]},head:[0,0,0.12]})},
  armsX:{n:1,dur:1,tpl:'AB',f:u=>idleP({aL:{ik:[-0.06,0.3,0.15]},aR:{ik:[0.06,0.28,0.17]}})},
  hips:{n:1,dur:1,tpl:'AB',f:u=>idleP({aL:{ik:[0.2,0.1,0.02]},aR:{ik:[-0.2,0.1,0.02]}})},
  stretch:{n:4,dur:4,tpl:'A',f:u=>idleP({side:0.16*W(u),aL:{ik:[0.04,1.0,0.03]},aR:{ik:[-0.04,1.0,0.03]},head:[0,0,0.1*W(u)]})},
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
  sitSip:{n:3,dur:3.6,tpl:'AB',prop:'cup',f:u=>seatP(u<0.33?{aR:{ik:[-0.13,0.18,0.3]},aL:{ik:[0.08,0.16,0.31]}}:u<0.66?{aR:{ik:mouth},lean:-0.06,head:[-0.12,0,0.05]}:{aR:{ik:[-0.1,0.3,0.24]},aL:{ik:[0.07,0.27,0.26]},head:[0,0.05,0.03]})},
  sitLean:{n:1,dur:1,tpl:'AB',f:u=>seatP({lean:-0.2,aL:{ik:[0.13,0.74,-0.1]},aR:{ik:[-0.13,0.74,-0.1]},head:[0,0,0.06]})},
  sitCross:{n:1,dur:1,tpl:'A',f:u=>seatP({R:[1.52,1.25,-0.32,0.25],aL:{ik:[0.08,0.12,0.34]},aR:{ik:[-0.02,0.14,0.36]}})},
  sitStretch:{n:2,dur:3,tpl:'A',f:u=>seatP({lean:-0.08,aL:{ik:[0.05,0.98,0.02]},aR:{ik:[-0.05,0.98,0.02]},side:0.08*(u<0.5?1:-1)})},
  sitHair:{n:1,dur:1,tpl:'A',f:u=>seatP({aR:{ik:[-0.12,0.86,0.02]},head:[0,0,0.1]})},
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
  curbSip:{n:2,dur:3,tpl:'A',prop:'cup',f:u=>curbP(u<0.5?{aR:{ik:[-0.12,0.22,0.32]}}:{aR:{ik:mouth},lean:0.1})},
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
  jacks:{n:4,dur:0.9,tpl:'A',f:u=>{const k=B(u);return {plant:1,lift:0.05*sn(u*TAU*2)**2,L:{ik:[0.09+0.18*k,-0.68,0]},R:{ik:[-0.09-0.18*k,-0.68,0]},aL:{ik:[0.18+0.1*(1-k),0.0+0.95*k,0.04]},aR:{ik:[-0.18-0.1*(1-k),0.0+0.95*k,0.04]}};}},
  squat:{n:4,dur:1.8,tpl:'A',f:u=>{const k=B(u),py=0.79-0.3*k;return {plant:1,y:py,lean:0.45*k,L:{ik:[0.13,0.097-py,0.04+0.06*k]},R:{ik:[-0.13,0.097-py,0.04+0.06*k]},aL:{ik:[0.13,0.38-0.1*k,0.2+0.25*k]},aR:{ik:[-0.13,0.38-0.1*k,0.2+0.25*k]}};}},
  pushup:{n:4,dur:1.6,tpl:'A',f:u=>{const k=B(u);return {y:0.55-0.06*k,z:0.66,lean:0.95+0.12*k,L:{ik:[0.09,-0.45+0.06*k,-0.66]},R:{ik:[-0.09,-0.45+0.06*k,-0.66]},aL:{ik:[0.2,-0.1+0.06*k,0.46]},aR:{ik:[-0.2,-0.1+0.06*k,0.46]}};}},
  rope:{n:4,dur:0.55,tpl:'A',prop:'rope',pts:J=>[add(J.pel,[0,1.15,0.2]),add(J.pel,[0,-0.8,0.25])],f:u=>({plant:1,lift:0.07*Math.max(0,sn(u*TAU)),L:{ik:[0.08,-0.68,0.02]},R:{ik:[-0.08,-0.68,0.02]},aL:{ik:[0.27,0.1+0.05*cs(u*TAU),0.08+0.05*sn(u*TAU)]},aR:{ik:[-0.27,0.1+0.05*cs(u*TAU),0.08+0.05*sn(u*TAU)]}})},
  yogaT:{n:2,dur:3,tpl:'A',f:u=>idleP({side:0.02*(u<0.5?1:-1),L:STAND.L,R:{ik:[0.02,-0.42,0.06]},aL:{ik:[0.02,1.0,0.04]},aR:{ik:[-0.02,1.0,0.04]}})},
  yogaW:{n:1,dur:1,tpl:'A',f:u=>idleP({y:0.66,L:{ik:[0.42,-0.56,0.12]},R:{ik:[-0.34,-0.6,-0.12]},aL:{d:[[1,0.02,0],[1,0.02,0]]},aR:{d:[[-1,0.02,0],[-1,0.02,0]]},head:[0,0.9,0]})},
  taichi:{n:6,dur:6,tpl:'A',f:u=>{const a=u*TAU;return idleP({y:0.74,side:0.03*sn(a),aL:{ik:[0.22+0.1*cs(a),0.3+0.16*sn(a),0.3]},aR:{ik:[-0.22+0.1*cs(a+PI*0.6),0.3+0.16*sn(a+PI*0.6),0.32]},head:[0,0.2*sn(a),0]});}},
  quad:{n:1,dur:1,tpl:'A',f:u=>idleP({L:{ik:[0.08,-0.42,-0.3],fp:0.6},R:STAND.R,aL:{ik:[0.12,-0.36,-0.24]},aR:[0.05,0.35,0.2]})},
  calf:{n:1,dur:1,tpl:'A',f:u=>idleP({lean:0.3,L:{ik:[0.1,-0.62,0.25]},R:{ik:[-0.1,-0.72,-0.42]},aL:{d:[[0.1,0.35,1],[0,0.3,1]]},aR:{d:[[-0.1,0.35,1],[0,0.3,1]]}})},
  /* (2026-12-06, the outdoor gym under the Bonaventure) on the bars: the hands stay put (a pull-up bar 1.72 up in the figure's frame, the
     dip bars 0.76), the body rises and sinks between them, knees bent; one rep a clip */
  pullup:{n:4,dur:2.4,tpl:'A',f:u=>{const k=0.5-0.5*cs(u*TAU),py=LN.py+0.42*k;return {y:py,lean:-0.04,L:[0.14,0.55,0.04,-0.5],R:[-0.06,0.75,0.04,-0.5],aL:{ik:[0.23,1.72-py,0.03]},aR:{ik:[-0.23,1.72-py,0.03]},head:[-0.12*k,0,0]};}},
  dips:{n:4,dur:1.8,tpl:'A',f:u=>{const k=0.5-0.5*cs(u*TAU),py=LN.py-0.22*k;return {y:py,lean:0.06+0.24*k,L:[0.12,1.3,0.04,-0.6],R:[0.04,1.45,0.04,-0.6],aL:{ik:[0.28,0.76-py,0.02]},aR:{ik:[-0.28,0.76-py,0.02]},head:[0.05,0,0]};}},
  puff:{n:2,dur:1.4,tpl:'A',f:u=>idleP({y:0.72,lean:0.62+0.05*u,L:{ik:[0.12,-0.6,0.08]},R:{ik:[-0.12,-0.6,0.06]},aL:{ik:[0.13,-0.22,0.3]},aR:{ik:[-0.13,-0.22,0.3]}})},
  /* ---- dancing, music, shows */
  dance2:{n:4,dur:1,tpl:'AB',f:u=>{const w=W(u);return {plant:1,x:0.06*w,L:[0.05,0.2+0.2*Math.max(0,w),0.1,0],R:[-0.03,0.2+0.2*Math.max(0,-w),0.1,0],side:0.06*w,aL:{ik:[0.3,0.75+0.12*w,0.1]},aR:{ik:[-0.3,0.75-0.12*w,0.1]},head:[0,0,0.08*w]};}},
  dance3:{n:4,dur:0.8,tpl:'A',f:u=>{const w=W(u);return {plant:1,tw:0.35*w,L:[0.05,0.28,0.12,0],R:[-0.05,0.28,0.12,0],aL:[0.4+0.3*w,0.3,1.4],aR:[0.4-0.3*w,0.3,1.4],head:[0,-0.2*w,0]};}},
  danceP:{n:4,dur:1.2,tpl:'AB',f:u=>{const w=W(u);return {plant:1,x:0.05*w,side:0.05*w,L:[0.05,0.18+0.15*Math.max(0,w),0.08,0],R:[-0.05,0.18+0.15*Math.max(0,-w),0.08,0],aL:{ik:[0.16,0.36,0.36]},aR:{ik:[-0.16,0.36+0.05*w,0.36]},head:[0,0,0.06*w]};}},
  throw:{n:4,dur:0.9,tpl:'A',prop:'ball',f:u=>{const k=u<0.5?u*2:1-(u-0.5)*2;return idleP({lean:-0.1+0.35*(1-k),tw:-0.3*k,aR:{ik:[-0.2,0.75*k+0.35*(1-k),-0.25*k+0.45*(1-k)]},aL:{ik:[0.22,0.35,0.3]}});}},
  photo:{n:2,dur:2,tpl:'A',prop:'cam',f:u=>idleP({aL:{ik:[0.06,0.69,0.19]},aR:{ik:[-0.06,0.69,0.19]},head:[0,0,u<0.5?0:0.05]})},
  film:{n:2,dur:4,tpl:'A',prop:'phone2',f:u=>idleP({aL:{ik:[0.04,0.55,0.34]},aR:{ik:[-0.04,0.55,0.34]},tw:0.15*(u<0.5?1:-1)})},
  pose:{n:2,dur:2,tpl:'AB',f:u=>idleP({side:-0.05,aL:{ik:[0.2,0.1,0.02]},aR:{ik:[-0.15,0.78,0.12]},head:[0,0,u<0.5?0.1:0.16]})},
  mapH:{n:2,dur:3,tpl:'A',prop:'map',f:u=>idleP({lean:0.08,aL:{ik:[0.2,0.36,0.3]},aR:{ik:[-0.2,0.36,0.3]},head:[0,0.05*(u<0.5?1:-1),0]})},
  mapPt:{n:2,dur:2.4,tpl:'A',prop:'map1',f:u=>idleP({aL:{ik:[0.16,0.34,0.3]},aR:{ik:[-0.28,0.5+0.04*u,0.38]},head:[0,-0.3,0]})},
  binoc:{n:1,dur:1,tpl:'A',prop:'binoc',f:u=>idleP({aL:{ik:[0.05,0.7,0.16]},aR:{ik:[-0.05,0.7,0.16]}})},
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
  smoke:{n:3,dur:5,tpl:'A',f:u=>idleP({lean:-0.04,aR:u<0.34?{ik:[-0.04,0.64,0.16]}:{ik:[-0.15,0.22,0.22]},aL:{ik:[0.06,0.26,0.14]}})},
  fish:{n:2,dur:4,tpl:'A',prop:'rod',pts:J=>[add(J.pel,[0,1.5,1.9]),add(J.pel,[0,-0.75,2.1])],f:u=>idleP({aL:{ik:[0.03,0.22,0.32]},aR:{ik:[-0.06,0.12+0.03*u,0.24]}})},
  skate:{n:2,dur:1.6,tpl:'A',prop:'board',pts:J=>[[0,0,0.48],[0,0,-0.48]],f:u=>idleP({y:0.86,lean:0.06,L:{ik:[0.06,-0.66,0.18]},R:{ik:[-0.06,-0.66,-0.2]},aL:{ik:[0.38,0.2+0.04*u,0.05]},aR:{ik:[-0.38,0.2-0.04*u,-0.05]},lift:0.08})},
  ollie:{n:4,dur:0.8,tpl:'A',prop:'board',pts:J=>[[0,0,0.48],[0,0,-0.48]],f:u=>{const k=sn(u*PI);return {y:0.86-0.12*k,lean:0.15*k,plant:1,lift:0.08+0.32*k,L:{ik:[0.06,-0.66+0.2*k,0.18]},R:{ik:[-0.06,-0.66+0.2*k,-0.2]},aL:{ik:[0.38,0.25+0.15*k,0.05]},aR:{ik:[-0.38,0.25+0.15*k,-0.05]}};}},
  hop:{n:4,dur:0.7,tpl:'A',f:u=>{const k=Math.max(0,sn(u*TAU));return {plant:1,lift:0.14*k,L:{ik:[0.08,-0.66,0.04]},R:{ik:[-0.08,-0.5+0.0*k,-0.12]},aL:[0.2,0.35,0.5],aR:[0.2,0.35,0.5]};}},
  pullDog:{n:2,dur:1.4,tpl:'A',f:u=>idleP({lean:-0.14-0.04*u,L:{ik:[0.09,-0.7,0.18]},R:{ik:[-0.09,-0.7,-0.06]},aR:{ik:[-0.1,0.25,0.48]},aL:[0.1,0.15,0.5]})},
  carryKid:{n:1,dur:1,tpl:'A',f:u=>idleP({aL:{ik:[0.14,0.82,0.03]},aR:{ik:[-0.14,0.82,0.03]}})},
  walkKid:{n:NF(8),dur:1,tpl:'A',f:u=>walkP(u,{aL:{ik:[0.14,0.82,0.03]},aR:{ik:[-0.14,0.82,0.03]}})},
  onShoulders:{n:1,dur:1,tpl:'A',f:u=>({y:0.56,L:[1.15,1.5,0.6,0],R:[1.15,1.5,0.6,0],aL:{ik:[0.12,0.16,0.14]},aR:{ik:[-0.12,0.16,0.14]}})},
  /* ---- the society's work (2026-12-05, society.js): pushing a cart or a barrow (the cart is a set piece drawn in front), standing at
     its handle, hammering down on one knee, calling out to the street (a hand by the mouth) */
  cartPush:{n:NF(8),dur:1.1,tpl:'A',f:u=>walkP(u,{aL:{ik:[0.17,0.2,0.4]},aR:{ik:[-0.17,0.2,0.4]}})},
  cartIdle:{n:1,dur:1,tpl:'A',f:u=>idleP({lean:0.08,aL:{ik:[0.17,0.2,0.4]},aR:{ik:[-0.17,0.2,0.4]}})},
  hammer:{n:3,dur:0.7,tpl:'A',f:u=>kneelP({lean:0.5,aR:{ik:[-0.1,-0.22+0.26*B(u),0.44]},aL:{ik:[0.14,-0.33,0.36]},head:[0,-0.3,0]})},
  callOut:{n:2,dur:2.2,tpl:'A',f:u=>idleP({lean:-0.05,aR:{ik:[-0.08,0.66,0.17]},aL:u<0.5?HANGL:{ik:[0.28,0.42,0.3]},head:[0,0,-0.08]})},
  /* ---- (2026-12-21, the owner: "dont make NPCS walk through the buildings, more animations") the street's small doings: the time on a
     watch, a yawn, a scratch of the head, a look up at the buildings (a hand over the eyes), a look in a shop window (hands behind the back),
     a hand held out, a bite, an ice cream, crumbs for the pigeons, a little dance to a busker, a child skipping; on the move with two bags,
     a pizza, a sandwich board, hand in hand, a wave; and shop work: a table wiped, a coffee made, the board set out. The first four are
     drawn in every garment (FASH: the walkers' idle beats; their lean kept under 0.04 so their legs are the ones already drawn) */
  watch:{n:2,dur:2.4,tpl:'A',f:u=>idleP({aL:{ik:[0.03,0.33,0.27]},aR:u<0.5?{ik:[-0.01,0.31,0.25]}:HANGL,head:[0.32,0.06,0.02]})},
  yawn:{n:3,dur:3.2,tpl:'A',f:u=>u<0.33?idleP({aR:{ik:[-0.06,0.56,0.18]},head:[-0.08,0,0]}):u<0.66?idleP({lean:-0.035,aR:{ik:mouth},aL:{ik:[0.3,0.52,0.06]},head:[-0.3,0,0.06]}):idleP({lean:-0.02,aR:{ik:[-0.04,0.66,0.14]},aL:{ik:[0.24,0.22,0.06]},head:[-0.18,0,0.03]})},
  scratch:{n:2,dur:0.7,tpl:'A',f:u=>idleP({aR:{ik:u<0.5?[-0.1,0.88,0.0]:[-0.06,0.9,0.03]},head:[0.05,0,0.1]})},
  lookUp:{n:2,dur:5,tpl:'A',f:u=>idleP({lean:-0.035,aR:{ik:[-0.05,0.8,0.15]},head:[-0.4,u<0.5?0.1:-0.08,0]})},
  browse:{n:2,dur:5,tpl:'A',f:u=>idleP({lean:0.035,aL:{ik:[-0.04,0.03,-0.13]},aR:{ik:[0.05,0.05,-0.13]},head:[0.1,u<0.5?0.16:-0.12,0]})},
  greet:{n:2,dur:0.9,tpl:'A',f:u=>idleP({lean:0.035,aR:{ik:[-0.07,u<0.5?0.23:0.18,0.42]},head:[0.06,0,0.02]})},
  eat:{n:2,dur:2.6,tpl:'A',prop:'bite',f:u=>idleP(u<0.5?{aR:{ik:[-0.1,0.3,0.24]}}:{aR:{ik:mouth},head:[0.05,0,0]})},
  lick:{n:2,dur:2.2,tpl:'A',prop:'cone',f:u=>idleP(u<0.5?{aR:{ik:[-0.08,0.48,0.24]}}:{aR:{ik:[-0.04,0.6,0.2]},head:[0.08,0,0.05]})},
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
const NF=n=>Q.low?({16:10,12:8,8:4,6:4}[n]||n):n;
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
  up:{n:4,dur:2,tpl:'AB',f:u=>idleP(A(ARM.up,u))},
  pump:{n:3,dur:0.5,tpl:'AB',f:u=>idleP({aR:A(ARM.pump,u).aR})},
  lift:{n:1,dur:1,tpl:'AB',prop:'phoneUp',f:u=>idleP({aR:A(ARM.lift,u).aR})},
  hang:{n:1,dur:1,tpl:'A',f:u=>({y:LN.py,L:[0.12,0.25,0.05,-0.6],R:[0.02,0.15,0.05,-0.6],...A(ARM.hang,u)})},
  present:{n:2,dur:2.4,tpl:'A',f:u=>idleP({...A(ARM.present,u),head:[0,-0.3,0]})},
  runBall:{n:NF(8),dur:0.62,tpl:'A',f:u=>runP(u,{aR:A(ARM.dribble,u).aR})},
  cycle:{n:6,dur:0.8,tpl:'A',f:u=>{const a=u*TAU,ft=s=>[s*0.12,-0.62+0.17*sn(a+(s>0?0:PI)),0.2+0.17*cs(a+(s>0?0:PI))];return {y:0.97,lean:0.35,L:{ik:ft(1)},R:{ik:ft(-1)},aL:{ik:[0.22,0.32,0.52]},aR:{ik:[-0.22,0.32,0.52]}};}},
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
function partX(q,r,o,ball,inside){const t=D.ink,ev=x=>{const a=NP();a.addPath(BIG());a.addPath(x);return a;};
  for(let k=0;k<3;k++){const g=G[k];g.fillStyle=g.strokeStyle=k===2?'#f00':'#000';g.lineWidth=2*t;
    g.save();g.clip(ev(ball),'evenodd');g.fill(q);g.stroke(q);g.restore();g.save();g.clip(ball);g.clip(ev(inside),'evenodd');g.stroke(q);g.restore();}
  part(q,r,{...(o||{}),ink:0});}
/* the side of a line through p (2D) across the body's up u: a big box on the far side of it (below: dir -1) */
function halfP(p,u,off,dir){const n=[-u[1],u[0]],o=[p[0]+u[0]*off,p[1]+u[1]*off],e=dir*2;const q=NP();
  poly(q,[[o[0]-n[0]*2,o[1]-n[1]*2],[o[0]+n[0]*2,o[1]+n[1]*2],[o[0]+n[0]*2+u[0]*e,o[1]+n[1]*2+u[1]*e],[o[0]-n[0]*2+u[0]*e,o[1]-n[1]*2+u[1]*e]]);return q;}
const seg2=(q,a,b)=>{q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);return q;};
/* o: lay 'top' or 'bot', top / bot the garments, prop, pockets, inst, u (the clip's phase), under */
function drawBody(J,th,o){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],T=J.T,TOPL=o.lay!=='bot';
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
      const tr=bg.tr,ext=bg.drop||0,pts=p.slice(),rs=tr.slice();if(ext){const a=J['an'+sd];pts.push(P(add(a,[0,-ext,0.01])));rs.push(tr[4]);}return limb(NP(),pts,rs);};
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
    L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();return;}
  /* ================= the top: neck, torso (and a hood, a puffer's collar, a coat's lapels and tails), arms with their hands, what's held */
  const tg=TG[o.top||'tee'],dr=tg.dr,shP=sd=>add(J['sh'+sd],T([(sd==='L'?1:-1)*dr*0.5,-dr,0])),waT=add(J.wa,T([0,tg.lo,0]));
  const torsoQ=()=>{const q=NP();cap(q,P(J.ch),hw(...tg.ch),P(waT),hw(...tg.wa));cap(q,P(shP('L')),tg.sw,P(shP('R')),tg.sw);return q;};
  const T_=(z,fn)=>L.push([z,fn]);
  T_(-0.3,()=>{const q=NP();cap(q,P(add(J.nb,[0,-0.09,0])),0.047,P(add(J.nb,[0,0.06,0])),0.041);part(q,SKN,{sh:0.6});return q;});
  if(tg.hood){const hc=add(J.nb,T([0,-0.035,-0.075]));T_(Z(hc)-Z(J.ch)+0.001,()=>{const q=NP(),pts=[];for(let i=0;i<10;i++){const a=i/10*TAU;pts.push(P(add(hc,T([cs(a)*0.1,sn(a)*0.062+(sn(a)>0?0.02*sn(a):0),-0.02*sn(a)]))));}
    blob(q,hull(pts),0.6);part(q,TOP,{sh:0.8});if(c<-0.3){const l=NP();seg2(l,P(add(hc,T([0,0.075,-0.03]))),P(add(hc,T([0,-0.05,-0.03]))));g2clip(q,()=>inkL(l,D.ink*0.5));}return q;});}
  T_(0,()=>{const q=torsoQ();part(q,TOP,{sh:1.5});sub(halfP(pc,up2,0.1,-1),2,q);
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
    T_(k,()=>{const ua=tg.ua,d=nrm(sub3(ha,wr)),tip=add(ha,mul(d,0.032)),q=NP();limb(q,[P(sh),P(el),P(wr)],ua);if(!o.pockets)limb(q,[P(wr),P(ha),P(tip)],[0.03,0.041,0.03]);
      if(k>0.02){const ball=circ(NP(),P(sh),ua[0]*1.9);partX(q,SKN,{sh:0.8},ball,torsoQ());}else part(q,SKN,{sh:0.8});
      const ms=mix(sh,el,0.55),rm=(ua[0]+ua[1])/2;sub(limb(NP(),[P(ms),P(el),P(wr)],[rm+0.002,ua[1]+0.002,ua[2]+0.002]),4,q);sub(limb(NP(),[P(add(sh,T([0,0.03,0]))),P(sh),P(ms)],[ua[0]+0.002,ua[0]+0.002,rm+0.002]),3,q);
      if(tg.quilt){const l=NP();for(const [a,b,f] of [[sh,el,0.5],[el,wr,0.35],[el,wr,0.7]]){const m2=P(mix(a,b,f)),n2=P(mix(a,b,f+0.05)),dx=n2[0]-m2[0],dy=n2[1]-m2[1],dl=Math.hypot(dx,dy)||1;seg2(l,[m2[0]-dy/dl*0.1,m2[1]+dx/dl*0.1],[m2[0]+dy/dl*0.1,m2[1]-dx/dl*0.1]);}g2clip(q,()=>inkL(l,D.ink*0.45));}
      return q;});}
  if(o.prop==='bags2'){T_(Z(J.haR)+0.05,()=>{bagAt(J.haR,P,LAY);return null;});T_(Z(J.haL)+0.05,()=>{bagAt(J.haL,P,TOP);return null;});}/* (2026-12-21: a bag in each hand, each at its own depth) */
  else if(o.prop&&o.prop!=='umb'&&o.prop!=='board'){const h=o.prop==='phone2'?mix(J.haR,J.haL,0.5):J.haR,zk=PROPZ[o.prop];T_(zk?zk(J,Z,o.u||0):Z(h)+0.09,()=>{prop(o.prop,J,P,Z,o.u||0);return null;});}
  L.push(...IN);
  if(o.prop==='umb')T_(9,()=>{umbrella(J,P);return null;});
  L.sort((a,b)=>a[0]-b[0]);const F=G[3],out=[];for(const e of L)out.push([e[0],e[1]()]);
  /* the flag: painted in the same order, each part's pixels set to "the legs may come over me" where a bottom in front of it could be */
  if(F){const mb=maxBot(J,P,T,hw,pc,up2);F.lineWidth=2*D.ink;for(const [z,q] of out){if(!q||typeof q!=='object'||!(q instanceof Path2D))continue;
    F.fillStyle=F.strokeStyle='#000';F.fill(q);F.stroke(q);if(z<zB){F.save();F.clip(mb);F.fillStyle=F.strokeStyle='#f00';F.fill(q);F.stroke(q);F.restore();}}}}
/* the most any bottom could cover (the widest legs, a flared hem, a midi skirt, a boot), an outline wider: where a flagged top gives way */
function maxBot(J,P,T,hw,pc,up2){const q=NP(),t=D.ink*1.2;
  for(const sd of ['L','R']){const h=J['hip'+sd],k=J['kn'+sd],a=J['an'+sd];limb(q,[h,mix(h,k,0.5),k,mix(k,a,0.35),a,add(a,[0,-0.045,0.01])].map(P),[0.1+t,0.097+t,0.093+t,0.096+t,0.112+t,0.112+t]);
    const to=J['toe'+sd];cap(q,P(add(a,[0,0.17,0])),0.056+t,P(add(to,[0,0.008,0])),0.066+t);}
  cap(q,P(J.hipL),0.1+t,P(J.hipR),0.1+t);cap(q,pc,hw(0.16,0.13),P(add(J.pel,T([0,0.06,0]))),hw(0.165,0.13));
  const kL=P(J.knL),kR=P(J.knR),wa=P(add(J.pel,T([0,0.08,0]))),ww=hw(0.15,0.112)+t,hy=Math.min(kL[1],kR[1])-0.1,lo=Math.min(kL[0],kR[0],pc[0]-ww)-0.1,hi=Math.max(kL[0],kR[0],pc[0]+ww)+0.1;
  poly(q,[[wa[0]-ww,wa[1]],[wa[0]+ww,wa[1]],[hi,hy],[lo,hy]]);return q;}
/* draw fn clipped to q on the colour canvases */
function g2clip(q,fn){for(const g of G)if(g){g.save();g.clip(q);}fn();for(const g of G)if(g)g.restore();}
function prop(k,J,P,Z,u=0){const h=J.haR;if(LPROP[k])return LPROP[k](J,P,Z,u);
  if(k==='cup'){const q=NP();cap(q,P(add(h,[0,-0.035,0.01])),0.033,P(add(h,[0,0.075,0.01])),0.04);part(q,LAY,{sh:0.5});const l=NP();const a=P(add(h,[0.04,0.08,0.01])),b=P(add(h,[-0.04,0.08,0.01]));l.moveTo(a[0],a[1]);l.lineTo(b[0],b[1]);inkL(l,D.ink*1.4);}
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
  else if(k==='violin'){const ch=add(add(mix(J.nb,J.head,0.35),mul(F,0.07)),mul(Lx,0.06)),x=sub3(L,ch),f=fr(ch,x,add(U,mul(Lx,-0.55)));
    out.push([zc(ch)+0.08,()=>{shape(f,outl(0,0.356,VLNW),LAY,{sh:1});shape(f,rect(f,0.3,0.58,-0.013,0.013),SHO,{sh:0});}]);
    const br=add(add(ch,mul(nrm(x),0.15)),mul(U,0.03)),bd=nrm(sub3(br,R)),bt=add(R,mul(bd,0.74));out.push([zc(mix(R,bt,0.5))+0.12,()=>{const q=NP(),a=P(R),b=P(bt);q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);inkL(q,D.ink*1.2);}]);}
  else if(k==='accordion'){const cx=sub3(L,R),w=len(cx),d=nrm(cx),mid=add(mix(L,R,0.5),mul(F,0.02)),box=(o,hx,hy,hz)=>{const pts=[];for(const a of [-1,1])for(const b of [-1,1])for(const e of [-1,1])pts.push(P(add(o,add(add(mul(d,a*hx),[0,b*hy,0]),mul(F,e*hz)))));return hull(pts);};
    out.push([zc(mid)+0.06,()=>{const bw=Math.max(0.04,w-0.42);let q=NP();poly(q,box(mid,bw/2,0.17,0.09));part(q,SHO,{sh:0.6});const pl=NP();for(let i=1;i<6;i++){const a=P(add(mid,mul(d,-bw/2+i*bw/6))),e=0.16;pl.moveTo(a[0],a[1]-e);pl.lineTo(a[0],a[1]+e);}inkL(pl,D.ink*0.6);
      q=NP();poly(q,box(add(L,mul(d,-0.06)),0.05,0.19,0.105));part(q,LAY);q=NP();poly(q,box(add(R,mul(d,0.06)),0.05,0.19,0.105));part(q,LAY);}]);}
  else if(k==='sax'){const mo=add(add(J.head,mul(F,0.13)),[0,-0.06,0]),mid=mix(L,R,0.5),up=nrm(sub3(mo,mid)),f=fr(mo,up,F);
    out.push([zc(mid)+0.1,()=>{const q=NP(),pts=[[0,0,0.007],[-0.14,0.085,0.014],[-0.3,0.075,0.022],[-0.46,0.066,0.03],[-0.56,0.08,0.036],[-0.58,0.13,0.04],[-0.5,0.17,0.045],[-0.42,0.175,0.06]];
      for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];cap(q,P(f(a[0],0,a[1])),a[2],P(f(b[0],0,b[1])),b[2]);}part(q,LAY,{sh:1});}]);}
  else if(k==='trumpet'){const mo=add(J.head,add(mul(F,0.12),[0,-0.065,0])),fw=nrm(add(F,[0,-0.12,0])),f=fr(mo,fw,U);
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
  return L;})();
/* the bare head a hatted or second-jaw one stands in for until the second pass is in */
const headBase=i=>{const H=HEADS[i];if(!H.ph)return i;const j=HEADS.findIndex(h=>!h.ph&&h.k===H.k);return j<0?0:j;};
const E=(c,r,role,g,o)=>({t:'e',c,r,role,g,...(o||{})});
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
/* one head, one side: rays through every sub-pixel (2 × 2), the nearest surface wins; ink where two parts (or two colours) meet,
   widened to a line; shade where the surface turns from a light up front and to the left */
function drawHead(H,prims,th){const c=D.c,p=D.p,W=Math.max(1,Math.round(c.w*p)),Hh=Math.max(1,Math.round(c.h*p)),ss=2,SW=W*ss,SHh=Hh*ss,N=SW*SHh;
  const rt=[cs(th),0,-sn(th)],dv=[sn(th),0,cs(th)],Lt=nrm(add(add(mul(rt,-0.55),[0,0.7,0]),mul(dv,0.45)));
  const grp=new Int8Array(N).fill(-1),rol=new Int8Array(N),shd=new Uint8Array(N);
  const pr=prims.map(q=>{const cx=dot(q.c,rt),cy=q.c[1],R=q.t==='c'?Math.max(q.r,q.h):Math.max(q.r[0],q.r[1],q.r[2]);return {q,cx,cy,R:R+0.01};});
  for(let j=0;j<SHh;j++){const sy=c.y0+c.h-(j+0.5)/ss/p,row=pr.filter(P=>Math.abs(sy-P.cy)<=P.R);for(let i=0;i<SW;i++){const sx=c.x0+(i+0.5)/ss/p;let bt=1e9,bg=-1,br=0,bn=null;
    for(const P of row){if(Math.abs(sx-P.cx)>P.R)continue;const q=P.q;
      const ox=rt[0]*sx+dv[0]*2-q.c[0],oy=sy-q.c[1],oz=rt[2]*sx+dv[2]*2-q.c[2];
      if(q.t==='e'){let qx=ox,qy=oy,qz=oz,dx=-dv[0],dy=0,dz=-dv[2];if(q.rz){const cr=cs(-q.rz),sr=sn(-q.rz);let t=qx*cr-qy*sr;qy=qx*sr+qy*cr;qx=t;t=dx*cr-dy*sr;dy=dx*sr+dy*cr;dx=t;}
        qx/=q.r[0];qy/=q.r[1];qz/=q.r[2];dx/=q.r[0];dy/=q.r[1];dz/=q.r[2];const a=dx*dx+dy*dy+dz*dz,b=2*(qx*dx+qy*dy+qz*dz),cc=qx*qx+qy*qy+qz*qz-1,ds=b*b-4*a*cc;if(ds<0)continue;
        const t=(-b-Math.sqrt(ds))/(2*a);if(t>=bt)continue;const n=[qx+t*dx,qy+t*dy,qz+t*dz],r=typeof q.role==='function'?q.role(n):q.role;if(r<0){if(r===-2){bt=t;bg=-1;}continue;}/* (-2: a cut, the body in front: nothing drawn) */
        let nw=[n[0]/q.r[0],n[1]/q.r[1],n[2]/q.r[2]];if(q.rz){const cr=cs(q.rz),sr=sn(q.rz);nw=[nw[0]*cr-nw[1]*sr,nw[0]*sr+nw[1]*cr,nw[2]];}
        bt=t;bg=q.gs?(Math.abs(cs(th))>0.7?q.g:q.gs):q.g;br=r;bn=nw;}
      else{const dx=-dv[0],dz=-dv[2],a=dx*dx+dz*dz,b=2*(ox*dx+oz*dz),cc=ox*ox+oz*oz-q.r*q.r,ds=b*b-4*a*cc;if(ds<0||oy<0||oy>q.h)continue;const t=(-b-Math.sqrt(ds))/(2*a);if(t>=bt)continue;
        bt=t;bg=q.g;br=typeof q.role==='function'?q.role(oy):q.role;bn=[ox+t*dx,0,oz+t*dz];}}
    const k=j*SW+i;if(bg>=0){grp[k]=bg;rol[k]=br;shd[k]=dot(nrm(bn),Lt)<-0.08?1:0;}}}
  // ink: both sides of every change, widened (the hair's two tones meet without a line)
  const ed=new Uint8Array(N),rr=1,same=(a,b)=>a===b||(a===HAIR&&b===3&&!H.hat)||(a===3&&b===HAIR&&!H.hat);
  for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){const k=j*SW+i;if(i+1<SW){const k2=k+1;if(grp[k]!==grp[k2]||(grp[k]>=0&&!same(rol[k],rol[k2]))){ed[k]=ed[k2]=1;}}if(j+1<SHh){const k2=k+SW;if(grp[k]!==grp[k2]||(grp[k]>=0&&!same(rol[k],rol[k2]))){ed[k]=ed[k2]=1;}}}
  const e2=new Uint8Array(N);for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){if(!ed[j*SW+i])continue;for(let d=-rr;d<=rr;d++){const ii=i+d;if(ii>=0&&ii<SW)e2[j*SW+ii]=1;}}
  ed.fill(0);for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){if(!e2[j*SW+i])continue;for(let d=-rr;d<=rr;d++){const jj=j+d;if(jj>=0&&jj<SHh)ed[jj*SW+i]=1;}}
  const g3=G.slice(0,3),imgs=g3.map(g=>g.createImageData(W,Hh)),A=imgs[0].data,B=imgs[1].data,C=imgs[2].data,w=new Float32Array(8);
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){w.fill(0);let cov=0;for(let b=0;b<ss;b++)for(let a=0;a<ss;a++){const k=(y*ss+b)*SW+x*ss+a;if(ed[k]){w[6]++;cov++;}else if(grp[k]>=0){w[rol[k]]++;if(shd[k])w[7]++;cov++;}}
    if(!cov)continue;const o=(y*W+x)*4,al=cov/(ss*ss)*255,f=255/cov;A[o]=w[0]*f;A[o+1]=w[1]*f;A[o+2]=w[2]*f;B[o]=w[3]*f;B[o+1]=w[4]*f;B[o+2]=w[5]*f;C[o]=w[6]*f;C[o+1]=w[7]*f;A[o+3]=B[o+3]=C[o+3]=al;}
  g3.forEach((g,k)=>g.putImageData(imgs[k],D.x,D.y));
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
  for(let i=0;i<n;i++){a+=(sp.tc||0)*(i?1:0);const seg=sp.tl/n,dd=[sn(sw*(i+1)*0.6)*cs(a),sn(a),-cs(a)*cs(sw*(i+1)*0.6)];tp.push(add(tp[i],mul(nrm(dd),seg)));}
  J.tail=tp;return J;}
/* a big round eye's tiny highlight (2026-11-30): role 5, white (or the shine of the ones that glow) */
const eyeHi=(c,r)=>{if(D&&D.c&&(D.c.eyes||(D.c.eyes=[])).length<6)D.c.eyes.push(c[0],c[1],r);/* (2026-12-13, the owner: "eyes with soul": where each eye is in this cell, for the shader's blinks and glances) */const h=NP();circ(h,[c[0]-r*0.32,c[1]+r*0.34],Math.max(r*0.36,0.0035));fillR(h,A_E);};
function gaitPaws(u,A,lift,ph){return ph.map(f=>{const p=(u+f)*TAU;return [0,lift*Math.max(0,cs(p)),A*sn(p)];});}
const WALK4=[0,0.5,0.75,0.25],TROT=[0,0.5,0.5,0],GALL=[0,0.1,0.55,0.65];
/* (2026-12-01) as the people's: each leg one tapered shape from the body to the paw (no step at the knee, no ring round the paw), and a leg
   or the neck in front of the body leaves its outline out where it grows from it (partX), so no seam shows at the shoulder or the hip */
function drawQuad(J,th,sp,o){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],lr=sp.lr;
  const bodyQ=()=>cap(NP(),P(J.hip),sp.rH,P(J.sh),sp.rS);
  for(const l of J.legs){const zl=Z(l.k)*0.8+(l.fr?0.001:0);L.push([zl,()=>{const q=NP();limb(q,[P(l.at),P(l.k),P(l.p)],[lr*1.5,lr*1.05,lr*0.8]);let pw=null;
    if(!sp.hoof){pw=cap(NP(),P(add(l.p,[0,0,-0.01])),lr*0.9,P(add(l.p,[0,-0.005,lr*1.4])),lr*0.85);cap(q,P(add(l.p,[0,0,-0.01])),lr*0.9,P(add(l.p,[0,-0.005,lr*1.4])),lr*0.85);}
    if(zl>0)partX(q,A_C,{sh:0.6},circ(NP(),P(l.at),lr*3.2),bodyQ());else part(q,A_C,{sh:0.6});
    if(sp.sock){const t=NP();cap(t,P(mix(l.k,l.p,0.45)),lr*0.95,P(l.p),lr*0.8);if(pw)t.addPath(pw);sub(t,A_B,q);}
    if(sp.hoof){const f=NP();cap(f,P(add(l.p,[0,0.02,0])),lr*0.95,P(add(l.p,[0,-0.02,0.01])),lr*1.0);part(f,A_F,{sh:0});}}]);}
  L.push([Z(mix(J.tail[0],J.tail[J.tail.length-1],0.5))*0.9,()=>{const q=NP();for(let i=0;i<J.tail.length-1;i++){const r0=sp.tr*(sp.bushy?1+i*0.5:1-i*0.18),r1=sp.tr*(sp.bushy?1.4+i*0.5:1-(i+1)*0.2);cap(q,P(J.tail[i]),Math.max(0.004,r0),P(J.tail[i+1]),Math.max(0.003,r1));}part(q,sp.tailR??A_C,{sh:0.6});
    if(sp.ring){for(let i=1;i<J.tail.length;i++){const r=NP();circ(r,P(J.tail[i]),sp.tr*1.1);sub(r,A_D,q);}}}]);
  L.push([0,()=>{const q=NP();cap(q,P(J.hip),sp.rH,P(J.sh),sp.rS);part(q,A_C,{sh:1.6});
    if(sp.belly){const b=NP();cap(b,P(add(J.hip,[0,-sp.rH*0.62,0.02])),sp.rH*0.62,P(add(J.sh,[0,-sp.rS*0.55,0])),sp.rS*0.7);sub(b,A_B,q);}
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
/* a bird: a body from breast to tail, a round head and its beak, thin legs, the wings folded on its side or spread in the air */
function bJoints(sp,o){const C=[0,sp.legH+sp.br+(o.bob||0),0],pit=o.pitch||0;const B=add(C,R3([0,sp.br*0.3,sp.bl*0.55],pit,0,0)),T=add(C,R3([0,sp.br*0.15,-sp.bl*0.85],pit,0,0));
  const head=o.head||add(B,[0,sp.nh,sp.bl*0.1]);return {C,B,T,head,beak:add(head,[0,o.peck?-sp.hr*0.6:-sp.hr*0.1,sp.hr+sp.bk]),feet:o.feet||[[sp.lw,0,0.02],[-sp.lw,0,-0.02]],flap:o.flap,fly:o.fly};}
function drawBird(J,th,sp,o){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[];
  if(!J.fly)for(const f of J.feet){L.push([Z(f)-0.05,()=>{const q=NP(),hp=add(J.C,[f[0],-sp.br*0.5,0]);cap(q,P(hp),sp.lr*1.4,P(add(f,[0,0.01,0])),sp.lr);cap(q,P(f),sp.lr*1.2,P(add(f,[0,0,sp.lr*5])),sp.lr*0.9);part(q,A_F,{sh:0,ink:D.ink*0.7});}]);}
  const wing=(e)=>{const sh=add(J.C,[e*sp.br*0.6,sp.br*0.35,sp.bl*0.15]);if(J.fly){const a=J.flap*0.9,sp2=sp.span/2,tip=add(sh,[e*sp2*cs(a),sp2*sn(a),-sp.bl*0.25]),mid=add(sh,[e*sp2*0.5*cs(a*0.6),sp2*0.5*sn(a*0.6),0.02]);
      const pts=[sh,mid,tip,add(tip,[-e*0.04,-0.01,-0.08]),add(mid,[0,-0.01,-sp.bl*0.45]),add(sh,[0,-0.02,-sp.bl*0.5])].map(P);return [Z(mid),()=>{const q=NP();blob(q,hull(pts),0.25);part(q,A_C,{sh:0.8});const t=NP();cap(t,P(tip),0.02,P(mix(tip,mid,0.35)),0.03);sub(t,sp.tipR??A_D,q);}];}
    const a=add(sh,[e*0.01,0,0.02]),b=add(J.T,[e*sp.br*0.5,sp.br*0.15,0.02]);return [Z(a)+e*0.001,()=>{const q=NP();cap(q,P(a),sp.br*0.6,P(b),sp.br*0.35);part(q,sp.wingR??A_D,{sh:0.5});}];};
  const wL=wing(1),wR=wing(-1);L.push(wL,wR);
  L.push([0,()=>{const q=NP();cap(q,P(J.T),sp.br*0.55,P(J.C),sp.br);cap(q,P(J.C),sp.br,P(J.B),sp.br*0.85);part(q,A_C,{sh:1.4});
    const t=NP();poly(t,[P(add(J.T,[sp.br*0.45,0.01,0])),P(add(J.T,[-sp.br*0.45,0.01,0])),P(add(J.T,[-sp.br*0.5,-0.02,-sp.tl])),P(add(J.T,[sp.br*0.5,-0.02,-sp.tl]))]);part(t,sp.tailR??A_D,{sh:0});
    if(sp.breast){const b=NP();cap(b,P(add(J.B,[0,-sp.br*0.3,0.02])),sp.br*0.6,P(add(J.C,[0,-sp.br*0.4,0.0])),sp.br*0.6);sub(b,A_B,q);}}]);
  L.push([Z(J.head)+0.01,()=>{const q=NP();cap(q,P(J.B),sp.br*0.5,P(J.head),sp.hr*0.8);circ(q,P(J.head),sp.hr);{const bq=cap(NP(),P(J.C),sp.br,P(J.B),sp.br*0.85);partX(q,sp.headR??A_C,{sh:0.8},circ(NP(),P(J.B),sp.br*0.95),bq);}/* (no seam where the neck leaves the breast) */
    if(sp.neckR!==undefined){const b=NP();cap(b,P(J.B),sp.br*0.5,P(mix(J.B,J.head,0.6)),sp.hr*0.7);sub(b,sp.neckR,q);}
    const bq=NP(),bd=nrm(sub3(J.beak,J.head));poly(bq,[P(add(J.head,add(mul(bd,sp.hr*0.7),[0,sp.bkW,0]))),P(add(J.head,add(mul(bd,sp.hr*0.7),[0,-sp.bkW,0]))),P(J.beak)]);if(sp.bkW>0.012){}part(bq,sp.beakR??A_F,{sh:0,ink:D.ink*0.6});
    for(const e of [-1,1]){const ep=add(J.head,[e*sp.hr*0.6,sp.hr*0.18,sp.hr*0.5]);if(Z(nrm(sub3(ep,J.head)))<-0.1)continue;const q2=NP(),c2=P(ep);circ(q2,c2,sp.hr*0.27);inkF(q2);eyeHi(c2,sp.hr*0.27);}}]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
/* the monkeys and the bunnies of the events: little sitters */
function drawMonkey(o,th){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],k=o.k||1;
  const hip=o.hip||[0,0.08*k,0],ch=o.ch||add(hip,[0,0.2*k,0.02]),hd=o.hd||add(ch,[0,0.14*k,0.03]);
  const lim=(a,b,cc,r)=>{const q=limb(NP(),[P(a),P(b),P(cc)],[r,r*0.9,r*0.8]);partX(q,A_C,{sh:0.6},circ(NP(),P(a),r*2.4),cap(NP(),P(hip),0.085*k,P(ch),0.075*k));const h=NP();circ(h,P(cc),r*1.1);part(h,A_X,{sh:0});};/* (one shape; no seam at the shoulder or the hip) */
  L.push([Z(add(hip,[0,0,-0.15]))-0.05,()=>{const q=NP();const t=o.tail||[add(hip,[0,0,-0.06]),add(hip,[0.08,-0.06,-0.2]),add(hip,[0.18,-0.07,-0.3]),add(hip,[0.22,-0.03,-0.38])];for(let i=0;i<t.length-1;i++)cap(q,P(t[i]),0.018*k,P(t[i+1]),0.014*k);part(q,A_C,{sh:0});}]);
  for(const e of [-1,1]){const kn=o.knee?o.knee(e):add(hip,[e*0.08*k,0.12*k,0.13*k]),ft=o.foot?o.foot(e):add(hip,[e*0.07*k,-0.07*k,0.17*k]);L.push([Z(kn)*0.7,()=>lim(add(hip,[e*0.05*k,0,0]),kn,ft,0.035*k)]);
    const sh=add(ch,[e*0.07*k,0.06*k,0]),el=o.elbow?o.elbow(e):add(sh,[e*0.05*k,-0.1*k,0.07*k]),ha=o.hand?o.hand(e):add(hip,[e*0.1*k,0.07*k,0.17*k]);L.push([Z(el)*0.9+0.05,()=>lim(sh,el,ha,0.03*k)]);}
  L.push([0,()=>{const q=NP();cap(q,P(hip),0.085*k,P(ch),0.075*k);part(q,A_C,{sh:1.4});const b=NP();cap(b,P(add(hip,[0,0.02*k,0.04*k])),0.05*k,P(add(ch,[0,-0.02*k,0.04*k])),0.045*k);sub(b,A_B,q);}]);
  L.push([Z(hd)+0.03,()=>{const hs=0.085*k*(o.baby?1.25:1);for(const e of [-1,1]){const ep=add(hd,[e*hs*1.05,hs*0.1,-hs*0.1]);if(Z(nrm(sub3(ep,hd)))>-0.6){const q=NP();circ(q,P(ep),hs*0.35);part(q,A_X,{sh:0});}}
    const q=NP();circ(q,P(hd),hs);part(q,A_C,{sh:1});const f=[0,-hs*0.1,hs*0.75],fz=cs(th);if(fz>-0.3){const fp=NP();ell(fp,P(add(hd,f)),hs*0.7*Math.max(0.35,Math.abs(fz))+0.004,hs*0.65);sub(fp,A_X,q);inkL(fp,D.ink*0.5);
      for(const e of [-1,1]){const ep=add(hd,[e*hs*0.3,hs*0.1,hs*0.85]);if(Z(nrm(sub3(ep,hd)))<0)continue;const d=NP(),c2=P(ep);circ(d,c2,hs*0.16);inkF(d);eyeHi(c2,hs*0.16);}
      const m=NP(),a=P(add(hd,[-hs*0.2,-hs*0.4,hs*0.8])),b=P(add(hd,[hs*0.2,-hs*0.4,hs*0.8]));m.moveTo(a[0],a[1]);m.lineTo(b[0],b[1]);inkL(m,D.ink*0.6);}}]);
  if(o.food)L.push([Z(o.food)+0.05,()=>{const q=NP();circ(q,P(o.food),0.028*k);part(q,A_F,{sh:0});}]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
/* the animal kits: their clips (frames over the cycle, seconds), drawn by the generic body above with their own proportions */
function aniKit(name,o){const clips={},cellsBy={},TR=[];let s=0;
  for(const k in o.clips){const c=o.clips[k];if(c.alias)continue;const n=c.n||1,Js=[];for(let f=0;f<n;f++)Js.push(c.f(f/n));
    clips[k]={s,n,fps:n/(c.dur||1),dur:c.dur||1,src:k};for(const J of Js)TR.push(o.track?o.track(J):[]);s+=n;
    const cells=new Int32Array(n*5);cellsBy[k]={n,cells};Js.forEach((J,f)=>VIEWS.forEach((th,v)=>{cells[f*5+v]=cell(c.box||o.box,o.ppm,()=>o.draw(J,th));}));}
  for(const k in o.clips){const c=o.clips[k];if(!c.alias)continue;const q=clips[c.alias];clips[k]={...q,src:c.alias};}
  const tn=TR[0]?TR[0].length:0,trk=new Float32Array(Math.max(1,s*tn*3));TR.forEach((t,i)=>t.forEach((p,k)=>trk.set(p,(i*tn+k)*3)));
  return FKITS[name]={name,flat:1,spec:o.spec||{},clips,cells:cellsBy,tn,trk,ks:1,stride:o.stride||1,runStride:o.runStride,trotStride:o.trotStride,flapN:o.flapN||0,hr:o.hr||0.05,look:o.look};}
const hx=(v,k)=>{const r=Math.min(255,((v>>16)&255)*k),g=Math.min(255,((v>>8)&255)*k),b=Math.min(255,(v&255)*k);return (r<<16)|(g<<8)|b;};
const lookOf=(f,fl=0)=>b=>({pal:f(b.look||{a:[0,0,0],b:[0,0,0]}),flags:fl});
function quadKit(name,sp,o){const Q2=(u,x)=>qJoints(sp,x);const A=sp.A||sp.H*0.32,lift=sp.H*0.18,tr=t=>[t.head,t.nb];
  const clips={idle:{n:1,f:u=>Q2(u,{tail:0,tsw:0.15})},walk:{n:6,dur:1,f:u=>Q2(u,{paws:gaitPaws(u,A,lift,WALK4),bob:0.01*cs(u*TAU*2),tsw:0.3*sn(u*TAU)})},
    run:{n:6,dur:0.5,f:u=>Q2(u,{paws:gaitPaws(u,A*1.7,lift*1.6,o.run||TROT),bob:0.025*Math.abs(cs(u*TAU)),tail:0.2,tsw:0.1*sn(u*TAU)})},
    sniff:{n:2,dur:0.8,f:u=>Q2(u,{neck:-(sp.na+0.55),snout:0.5,tail:0.2,tsw:0.4*sn(u*TAU)})},
    sit:{n:1,f:u=>{const hip=[0,sp.rH*0.9,-sp.L*0.3],sh=[0,sp.H*0.88+sp.rS*0.5,sp.L*0.22];return Q2(u,{hip,sh,paws:[[0,0,0],[0,0,0],[sp.w*0.3,0,sp.L*0.55],[sp.w*0.3,0,sp.L*0.55]],tail:-0.6,neck:0.15});}},
    bark:{n:2,dur:0.4,f:u=>Q2(u,{jaw:u<0.5?1:0,neck:0.2,tail:0.4,tsw:0.5*sn(u*TAU)})},...(o.clips||{})};
  clips.gallop={alias:'run'};clips.trot={alias:'run'};clips.eat={alias:'sniff'};clips.low={alias:'sniff'};clips.idle2={alias:'idle'};clips.greet={alias:'bark'};
  return aniKit(name,{clips,ppm:o.ppm||56,box:o.box,draw:(J,th)=>drawQuad(J,th,sp,{}),track:o.track===false?null:tr,stride:4*A,runStride:4*A*1.7/0.5,trotStride:4*A*1.7/0.5,look:o.look,spec:o.spec});}
function birdKit(name,sp,o){const B2=(x)=>bJoints(sp,x||{});
  const clips=o.fly?{fly:{n:5,f:u=>B2({fly:1,flap:(u*5/4)*2-1})}}:{idle:{n:1,f:()=>B2()},walk:{n:4,dur:0.5,f:u=>{const p=u*TAU;return B2({bob:0.008*Math.abs(sn(p)),feet:[[sp.lw,0.02*Math.max(0,sn(p)),0.04*sn(p)],[-sp.lw,0.02*Math.max(0,-sn(p)),-0.04*sn(p)]],head:add([0,sp.legH+sp.br*1.3,sp.bl*0.5+0.025*sn(p*2)],[0,sp.nh,0])});}},
    peck:{n:2,dur:0.5,f:u=>B2(u<0.5?{pitch:0.6,head:[0,sp.legH*0.4+sp.hr,sp.bl*0.9],peck:1}:{pitch:0.3,head:[0,sp.legH+sp.br*1.1,sp.bl*0.75]})},
    bob:{n:2,dur:0.6,f:u=>B2({head:[0,sp.legH+sp.br*1.3+sp.nh*(u<0.5?1:0.7),sp.bl*0.5+(u<0.5?0.03:-0.01)]})}};
  if(!o.fly){clips.hop={alias:'walk'};}else{clips.still={alias:'fly'};clips.idle={alias:'fly'};}
  return aniKit(name,{clips,ppm:o.ppm||100,box:o.box,draw:(J,th)=>drawBird(J,th,sp,{}),track:o.fly?null:J=>[J.head],flapN:o.fly?5:0,look:o.look,stride:0.35,spec:o.spec});}
const EYEW=0xf6f4ee;
function registerAnimals(){
  const dogLook=lookOf(L=>[L.a[2]||0xc0743a,L.b[0]||0xf0e6d8,0x2a2420,0x1a1414,0xf0e6d8,EYEW]);
  /* (2026-11-30, cuter: every animal a big round head, big eyes with a highlight, a short snout or beak, a round body on short legs, a
     fluffier tail; the strides follow the shorter legs (quadKit: 4 × A, A from H). More dogs: a pug, a fluffy poodle, a corgi) */
  const DOGB={H:0.34,L:0.38,rS:0.15,rH:0.145,w:0.08,nk:0.13,na:1.0,hs:0.13,sl:0.05,sr:0.05,sa:0.2,lr:0.034,tl:0.24,tr:0.034,ta:0.9,tc:0.35,tn:3,belly:1,bib:1};
  quadKit('shiba',{...DOGB,ear:'prick',earK:0.85,muz:A_B,ta:1.4,tc:0.6,bushy:1,tr:0.028,sock:1},{box:[-0.75,-0.04,1.5,1.0],look:dogLook});
  quadKit('dogP',{...DOGB,ear:'prick',earK:1.0,muz:A_B,sock:1,bushy:1,tr:0.026},{box:[-0.75,-0.04,1.5,1.0],look:dogLook});
  quadKit('dogF',{...DOGB,ear:'flop',earK:1.05,muz:0,ta:0.5,tc:-0.1,tr:0.038},{box:[-0.75,-0.04,1.5,1.0],look:dogLook});
  quadKit('dogLow',{...DOGB,H:0.16,L:0.38,rS:0.13,rH:0.125,lr:0.036,ear:'flop',earK:1.25,ta:0.6,tc:0.1,sl:0.06,hs:0.12},{box:[-0.7,-0.04,1.4,0.75],look:dogLook});
  quadKit('dogPug',{...DOGB,H:0.22,L:0.3,rS:0.15,rH:0.15,hs:0.14,sl:0.012,sr:0.06,lr:0.036,ear:'flop',earK:0.55,muz:A_D,ta:1.5,tc:0.9,tl:0.13,tr:0.034,bib:0},{box:[-0.6,-0.04,1.2,0.8],look:dogLook});
  quadKit('dogFluff',{...DOGB,lr:0.042,rS:0.16,rH:0.155,ear:'flop',earK:1.2,ta:1.1,tc:0.2,tl:0.2,tr:0.05,bushy:1,bib:0,sl:0.06},{box:[-0.75,-0.04,1.5,1.0],look:dogLook});
  quadKit('dogCorgi',{...DOGB,H:0.15,L:0.38,rS:0.14,rH:0.14,lr:0.036,hs:0.125,ear:'prick',earK:1.25,muz:A_B,sock:1,ta:0.7,tl:0.06,tr:0.04,tn:1},{box:[-0.7,-0.04,1.4,0.8],look:dogLook});
  const CAT={H:0.16,L:0.22,rS:0.085,rH:0.095,w:0.045,nk:0.06,na:1.0,hs:0.085,sl:0.012,sr:0.03,lr:0.02,tl:0.3,tr:0.02,ta:1.3,tc:0.25,tn:4,ear:'prick',earK:0.85,earIn:A_X,belly:1,eyeK:0.27,glow:1,noseR:A_X};
  quadKit('cat',CAT,
    {box:[-0.45,-0.03,0.9,0.62],ppm:80,look:lookOf(L=>[L.a[2],L.b[0],0x1a1a1e,0x1a1a1e,0xd88a92,0xc8ff50],1),track:false,clips:{hiss:{n:1,f:u=>qJoints(CAT,{bob:0.05,tail:0.6})},
      loaf:{n:1,f:u=>qJoints({...CAT,nk:0.05,na:0.6,ta:-0.1,tc:0.1},{hip:[0,0.075,-0.11],sh:[0,0.085,0.11],paws:[[0,0,0.06],[0,0,0.06],[0,0,0.1],[0,0,0.1]],tail:-1.2})}}});
  quadKit('rat',{H:0.05,L:0.11,rS:0.04,rH:0.05,w:0.025,nk:0.025,na:0.35,hs:0.04,sl:0.022,sr:0.014,sa:0.2,lr:0.01,tl:0.16,tr:0.006,ta:0.1,tc:-0.05,tn:3,ear:'round',earK:0.55,tailR:A_F,belly:1,noseR:A_F,eyeK:0.25},
    {box:[-0.3,-0.02,0.6,0.22],ppm:100,track:false,look:lookOf(L=>[L.a[2]||0x5a524c,hx(L.a[2]||0x5a524c,1.4),0x2a2624,0xd88a92,0,EYEW])});
  const RAC={H:0.17,L:0.28,rS:0.11,rH:0.14,w:0.07,nk:0.05,na:0.5,hs:0.095,sl:0.03,sr:0.024,sa:0.2,lr:0.03,tl:0.3,tr:0.05,ta:0.25,tc:-0.05,tn:4,ear:'round',earK:0.42,earIn:A_B,mask:1,muz:A_B,ring:1,glow:1,eyeK:0.24};
  quadKit('raccoon',RAC,
    {box:[-0.6,-0.03,1.2,0.6],ppm:75,look:lookOf(L=>[0x6e6e74,0xd8d8dc,0x1a1a1e,0x2a2a2e,0,0xfff0a0],1),clips:{eat:{n:2,dur:0.5,f:u=>qJoints(RAC,{neck:-0.9,snout:0.4+(u<0.5?0.15:0)})}}});
  quadKit('squirrel',{H:0.07,L:0.11,rS:0.052,rH:0.065,w:0.03,nk:0.04,na:0.9,hs:0.048,sl:0.012,sr:0.016,lr:0.013,tl:0.22,tr:0.042,ta:1.4,tc:0.5,tn:4,bushy:1,ear:'prick',earK:0.75,belly:1,eyeK:0.25},
    {box:[-0.35,-0.02,0.7,0.45],ppm:110,track:false,look:lookOf(()=>[0x8a5a3a,0xe8d8c0,0x6a4028,0x2a1a12,0,EYEW])});
  /* the horse (2026-11-30): a proper horse again, longer in the body and slimmer, on long legs, a long neck, its head a size up with big
     eyes and a shorter muzzle; it was a barrel on stilts */
  quadKit('horse',{H:1.0,L:1.15,rS:0.31,rH:0.33,w:0.15,nk:0.74,na:1.0,hs:0.18,sl:0.3,sr:0.105,sa:0.7,lr:0.052,tl:0.7,tr:0.075,ta:-1.05,tc:-0.1,tn:3,ear:'prick',earK:0.75,mane:1,muz:A_X,hoof:1,tailR:A_D,noseR:A_X,eyeK:0.19,A:0.26},
    {box:[-1.6,-0.05,3.2,2.45],ppm:40,look:lookOf(L=>[L.a[2],L.b[0],L.a[1],L.b[2],L.b[1],EYEW]),run:TROT});
  birdKit('pigeon',{legH:0.035,br:0.066,bl:0.1,hr:0.045,nh:0.06,bk:0.014,bkW:0.008,lr:0.006,lw:0.02,tl:0.07,neckR:A_B,beakR:A_X},{box:[-0.25,-0.02,0.5,0.3],ppm:110,look:lookOf(L=>[L.a[2]||0x6f7889,hx(L.a[2]||0x6f7889,0.95)|0x003020,hx(L.a[2]||0x6f7889,0.7),L.b[0]||0xb86a64,0x3a3a40,EYEW])});
  birdKit('gull',{legH:0.06,br:0.088,bl:0.15,hr:0.058,nh:0.065,bk:0.03,bkW:0.012,lr:0.008,lw:0.03,tl:0.09,tailR:A_C,wingR:A_D},{box:[-0.35,-0.02,0.7,0.42],ppm:90,look:lookOf(()=>[0xf2f2f4,0xffffff,0xa8adb8,0xe8b030,0,EYEW])});
  birdKit('duck',{legH:0.045,br:0.095,bl:0.16,hr:0.065,nh:0.075,bk:0.035,bkW:0.018,lr:0.009,lw:0.035,tl:0.05,breast:1,headR:A_D,beakR:A_F},{box:[-0.35,-0.02,0.7,0.45],ppm:90,look:lookOf(()=>[0x8a7e6c,0x8a4a34,0x2a6a44,0xe8a030,0,EYEW])});
  birdKit('gullFly',{legH:0.06,br:0.08,bl:0.15,hr:0.055,nh:0.06,bk:0.028,bkW:0.012,lr:0.007,lw:0.03,tl:0.1,span:1.15,tailR:A_C,tipR:A_D},{fly:1,box:[-0.7,-0.6,1.4,1.0],ppm:60,look:lookOf(L=>[L.a[2]||0xf4f4f6,0xffffff,0x2a2a30,0xe8b030,0,EYEW])});
  /* the monkeys (sitting, lying, eating, grooming, dangling) and the bunnies */
  const MK=(o)=>u=>o;const mon={sit:{n:1,f:()=>({})},lie:{n:1,f:()=>({hip:[0,0.07,-0.1],ch:[0,0.08,0.12],hd:[0,0.12,0.26],knee:e=>[e*0.06,0.05,-0.22],foot:e=>[e*0.05,0.02,-0.32],hand:e=>[e*0.08,0.03,0.3]})},
    eat:{n:2,dur:1.2,f:u=>({hand:e=>e>0?[0.03,0.36+(u<0.5?0:0.04),0.12]:[e*0.1,0.07,0.17],food:[0.03,0.36+(u<0.5?0:0.04),0.15]})},
    groom:{n:2,dur:1,f:u=>({hand:e=>[e*0.05+0.03*(u<0.5?1:-1),0.25,0.28],hd:[0,0.42,0.06]})},dangle:{n:1,f:()=>({knee:e=>[e*0.08,0.06,0.18],foot:e=>[e*0.07,-0.22,0.22]})}};
  aniKit('monkey',{clips:mon,ppm:90,box:[-0.45,-0.3,0.9,0.85],draw:(J,th)=>drawMonkey(J,th),look:lookOf(L=>[L.a[2]||0x7a6650,0xc8b49a,0x5a4a3a,0,L.b[0]||0xc98a7c,EYEW])});
  const BUN={H:0.06,L:0.11,rS:0.065,rH:0.09,w:0.035,nk:0.04,na:1.2,hs:0.065,sl:0.012,sr:0.022,lr:0.018,tl:0.03,tr:0.03,ta:0.8,tn:1,ear:'long',earK:1.9,tailR:A_B,belly:1,noseR:A_F,eyeK:0.24},bun=(o)=>qJoints(BUN,o);
  aniKit('bunny',{clips:{sit:{n:1,f:()=>bun({hip:[0,0.08,-0.06],sh:[0,0.1,0.06],paws:[[0,0,0.02],[0,0,0.02],[0,0,0.08],[0,0,0.08]]})},hop:{n:4,dur:0.6,f:u=>{const a=Math.max(0,sn(u*TAU));return bun({bob:a*0.08,paws:gaitPaws(u,0.04,0.02,[0,0,0.5,0.5])});}},sleep:{n:1,f:()=>bun({hip:[0,0.07,-0.06],sh:[0,0.07,0.06],neck:-0.6,paws:[[0,0,0.04],[0,0,0.04],[0,0,0.08],[0,0,0.08]]})},idle:{alias:'sit'}},
    ppm:110,box:[-0.3,-0.02,0.6,0.45],draw:(J,th)=>drawQuad(J,th,BUN,{}),look:lookOf(L=>[L.a[2]||0x8a6a4e,0xe8dccb,0x5a4a3a,0xe0a0a8,0,EYEW])});
}
const ANI={};

// ================================================================ the kits: clips, tracked points, cells per frame and side
export const FKITS={};
const HCELL={};let HTRK=null,HHY=null,HHR=null,HSEAT=null;const HK={clips:{}};
const VIEWS=[0,PI/4,PI/2,PI*3/4,PI];
/* the clips every garment is drawn for (the town's walkers and talkers); the rest (npclife.js's acts, the players, rarer moves) only in
   the plain tee and slim trousers, worn by whoever does them (flatHas) */
export const FASH=new Set(['walk','walkPhone','walkPockets','run','idle','idlePhone','idlePockets','talk','talk2','wave','clap','sit','sitTalk','sitPhone','nod','laugh','armsX','hips','dance',
  'watch','yawn','lookUp','browse']);/* (2026-12-21: the walkers' idle beats, in their own clothes) */
const JK=J=>{let s='';for(const k of ['pel','hipL','hipR','knL','knR','anL','anR','toeL','toeR'])for(const v of J[k])s+=Math.round(v*2000)+',';const u=J.T([0,1,0]);return s+Math.round(u[0]*12)+','+Math.round(u[2]*12);};/* (the body's lean to a few degrees: the waist moves under a centimetre) */
function buildHumans(){const CL=humanClips(),frames=[];let s=0;
  /* frame data first (tracks, head turn and roll), then the cells */
  const plan=[];for(const k in CL){const c=CL[k];if(c.alias)continue;const n=c.n,J=[];for(let f=0;f<n;f++)J.push(joints(c.f(f/n)));
    if(c.inst){const m=key=>J.reduce((a,j)=>add(a,mul(j[key],1/J.length)),[0,0,0]),gR=m('haR'),gL=m('haL');for(const j of J){j.gR=gR;j.gL=gL;}}/* (where the instrument hangs) */
    plan.push([k,c,J]);}
  for(const k in CL){const c=CL[k],src=c.alias?plan.find(p=>p[0]===c.alias):plan.find(p=>p[0]===k);if(!src)continue;const n=c.n||src[2].length,Js=src[2];
    HK.clips[k]={s,n,fps:n/(c.dur||CL[src[0]].dur),dur:c.dur||CL[src[0]].dur,src:src[0]};
    for(let f=0;f<n;f++){const J=Js[Math.floor(f/n*Js.length)],hd=c.head?c.head(f/n):null;frames.push({J,hy:hd?hd[1]:J.hy,hr:hd?hd[2]:J.hr});}s+=n;}
  HTRK=new Float32Array(s*9*3);HHY=new Float32Array(s);HHR=new Float32Array(s);HSEAT=new Uint8Array(s);
  frames.forEach((F,i)=>{TRK_H(F.J).forEach((p,k)=>HTRK.set(p,(i*9+k)*3));HHY[i]=F.hy;HHR[i]=F.hr;const J=F.J;HSEAT[i]=J.pel[1]<0.7&&Math.max(J.knL[2],J.knR[2])-J.pel[2]>0.18?1:0;});/* (seated: hips low, knees out in front) */
  /* cells (2026-12-01): each clip's tops (every garment for the town's clips, the tee for the rest), with each instrument it's played
     with; its bottoms, one per garment, shared by every clip, frame and side whose legs stand the same (most acts stand, sit or kneel
     alike); five sides. A top's box: across, round the whole body (so a bottom always fits inside it), from under the hands to over the
     head; a bottom's: round the legs, from the ground to over the hips. The plain tee and slim trousers are drawn first, the others
     after the town is up (ph 1) */
  const BK=new Map(),onlyL=k=>/^(pel|hip|kn|an|toe)/.test(k);plan.sort((a,b)=>(FASH.has(b[0])?1:0)-(FASH.has(a[0])?1:0));
  for(const [k,c,Js] of plan){const insts=c.inst||[''],fa=FASH.has(k);
    let y1=0,y0=0;for(const J of Js)for(const key in J){const p=J[key];if(!Array.isArray(p)||key==='head'||key==='top'||key==='mid'||key==='pel')continue;y1=Math.max(y1,p[1]);y0=Math.min(y0,p[1]);}
    const held=!!(c.inst&&c.inst[0])||(!!c.prop&&c.prop!=='umb'&&c.prop!=='board'),mx=held?0.2+(c.inst&&c.inst[0]?(/ubass|bass|hofner|gtr/.test(c.inst[0])?0.45:0.28):0)+(c.prop==='bag'||c.prop==='bags2'?0.12:0):0.17;
    const top=c.prop==='umb'?2.3:Math.max(y1+0.14,(c.inst||[''])[0]==='ubass'?1.95:0)+(c.inst&&c.inst[0]?0.12:0);
    if(c.pts)for(const J of Js)for(const p of c.pts(J))y1=Math.max(y1,p[1]);/* (a big thing held: a fishing rod, a bike, an easel) */
    const xr=(J,th,legs)=>{const C=cs(th),S=sn(th);let lo=1e9,hi=-1e9;for(const key in J){const p=J[key];if(!Array.isArray(p)||key==='head'||key==='top'||key==='mid'||(legs&&!onlyL(key)))continue;const x=p[0]*C-p[2]*S;lo=Math.min(lo,x);hi=Math.max(hi,x);}
      if(c.pts&&(!legs||c.prop==='board'))for(const p of c.pts(J)){const x=p[0]*C-p[2]*S;lo=Math.min(lo,x);hi=Math.max(hi,x);}
      if(!legs&&c.prop==='umb'){const x=(J.haR[0]*C-J.haR[2]*S)*0.6;lo=Math.min(lo,x-0.42);hi=Math.max(hi,x+0.42);}return [lo,hi];};
    const xb=VIEWS.map(th=>{let lo=1e9,hi=-1e9;const per=Js.map(J=>{const r=xr(J,th);lo=Math.min(lo,r[0]);hi=Math.max(hi,r[1]);return r;});return per.map(r=>{const [a,b]=held?[lo,hi]:r;return [a-mx,b-a+2*mx];});});
    /* a bottom's box: its own legs (and a board or a stool under them) */
    const bBox=(J,th)=>{const r=xr(J,th,1),lg=['an','toe','kn','hip'].flatMap(k=>[J[k+'L'][1],J[k+'R'][1]]),yb=Math.min(-0.04,Math.min(...lg)-0.08-(c.prop==='board'?0.1:0)),
      yt=Math.max(J.pel[1]+0.26,J.knL[1]+0.14,J.knR[1]+0.14);return [r[0]-0.19,yb,r[1]-r[0]+0.38,yt-yb];};
    /* a top's lowest: under the hands and the hem (a coat's tails: the knees), or the ground when something's held */
    const tY0=(J,tk,yb)=>{if(held||c.prop==='umb'||c.pts)return yb;let m=Math.min(J.haL[1],J.haR[1],J.elL[1],J.elR[1])-0.07;m=Math.min(m,J.pel[1]-0.22);if(tk==='coat')m=Math.min(m,J.knL[1]-0.14,J.knR[1]-0.14);return Math.max(yb,m);};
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
          ar[f*5+v]=cell([x0,y0,w,top-y0],72,()=>drawBody(J,th,{lay:'top',top:tk,prop:c.prop,pockets:c.pockets,inst:ins||null,u:f/Js.length,under:c.under}),{nx:J.nb[0]*C-J.nb[2]*S,ny:J.nb[1],ph:tk==='tee'?0:1});}));}}}
  /* the heads, five sides each (the hatted ones and the second jaws in the second pass) */
  HK.heads=HEADS.map(H=>{const pr=headPrims(H),box=H.hat==='cowboy'?[-0.26,-0.16,0.52,0.56]:[-0.21,-0.16,0.42,H.hat==='top'?0.6:H.k==='afro'||H.k==='puff'||H.k==='mohawk'||H.k==='spacebuns'?0.53:0.5];return VIEWS.map(th=>cell(box,190,()=>drawHead(H,pr,th),{ph:H.ph}));});}
const HUMANH={man:1.79,suit:1.8,woman:1.67,casual:1.65,dress:1.66,hoodie:1.76,business:1.8,casual2:1.75,punk:1.7,worker:1.78,womanA:1.68,womanB:1.68};
const FEM=new Set(['woman','casual','dress','womanA','womanB']);
function humanKit(name){const ks=HUMANH[name]/1.79;return {name,flat:1,human:1,spec:{h:HUMANH[name],flat:1},clips:HK.clips,tn:9,trk:HTRK,hr:0.118*ks,ks,stride:GAIT.walk.S/GAIT.walk.d*ks,runStride:GAIT.run.S/GAIT.run.d/0.62*ks,nf:HTRK.length/27,fem:FEM.has(name)};}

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
const VS_POS=`vec3 toC=cameraPosition-iP.xyz;vec2 hz=toC.xz;float hl=length(hz);hz=hl>1e-4?hz/hl:vec2(0.,1.);vec3 Rt=vec3(hz.y,0.,-hz.x);
bool hd=position.z>0.5;vec2 lc,uvT,uvB=vec2(-1.);vBx=0.5;vE=vec4(mod(iC0.w,8192.),abs(iC1.w)>50.?sign(iC1.w)*(abs(iC1.w)-100.):0.,floor(iC0.w/8192.+0.001)/64.,0.);vEp=vec4(1.);/* (2026-12-13: the eyes' state rides the palette's spare fourths: iC0.w the state and a seed, iC1.w a pull or an animal's eye size) */float mir=mod(floor(iX.w/4.+0.01),2.)>0.5?-1.:1.,du;
if(hd){lc=iHq.xy+position.xy*iHq.zw;vG=vec4((iH.z<0.?-lc.x:lc.x)/max(iHq.z/0.42,1e-4),lc.y/max(-iHq.y/0.16,1e-4),mod(iHa.w,5.),floor(iHa.w/5.+0.01));
  float c=cos(iHa.z),s=sin(iHa.z);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c)+iHa.xy;uvT=iH.xy+vec2(position.x,1.0-position.y)*iH.zw;vY=vec4(0.,-1e9,-1e9,1.);du=iH.z;}
else{lc=iBq.xy+position.xy*iBq.zw;float ty1=iBq.y+iBq.w;vEp=vec4(lc-iH.xy,lc-iH.zw);/* (an animal's two eyes, iH: this point from each) */
  uvT=iB.xy+vec2((lc.x-iBq.x)/max(iBq.z,1e-4),(ty1-lc.y)/max(ty1-iL.x,1e-4))*iB.zw;
  vBx=(lc.x-iL.z)/max(iL.w,1e-4);uvB=iBb.xy+vec2(vBx,(iL.y-lc.y)/max(iL.y-iBq.y,1e-4))*iBb.zw;
  vY=vec4(lc.y,iL.x,iBb.z>0.?iL.y:-1e9,0.);vG=vec4(lc.x-iHa.x*mir/max(iX.y,1e-3),lc.y-iHa.y,mod(iHa.w,5.),floor(iHa.w/5.+0.01));du=iB.z*mir;
  lc.x*=mir*iX.y;float c=cos(iX.x),s=sin(iX.x);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c);}
vec3 transformed=iP.xyz+(Rt*lc.x+vec3(0.,lc.y,0.))*iP.w+vec3(hz.x,0.,hz.y)*(hd?0.05:0.0)*iP.w;
if(iC1.w>0.001&&iC1.w<50.){float pl=iC1.w>19.5?(iC1.w-20.)*(hd?0.:clamp(1.-lc.y,0.,1.)):iC1.w;transformed=cameraPosition+(transformed-cameraPosition)*max(0.05,1.-pl/max(length(toC),1e-3));}/* (2026-12-13: drawn as if so many metres nearer, the same size on screen: someone on the couch in front of its cushions, not through them) */
vUv2=vec4(uvT,uvB);float qw=hd?iHq.z:iBq.z*iX.y;vM=vec4(iX.w,sign(du)*min(0.03*abs(du)/max(qw,1e-3),2.5/${AW}.0),iX.z,iC2.w);
vC0=iC0.xyz;vC1=iC1.xyz;vC2=iC2.xyz;vC3=iC3;`;
const FS_PARS=`uniform sampler2D tA0,tA1;uniform vec4 uMode,uRim;uniform vec3 uInk,uShd;uniform float uBloom,uNcF,uET;varying vec4 vUv2,vY,vM,vG,vC3,vE,vEp;varying vec3 vC0,vC1,vC2;varying float vBx;
vec3 unpk(float c){vec3 s=vec3(floor(c/65536.0),mod(floor(c/256.0),256.0),mod(c,256.0))/255.0;return pow(s,vec3(2.2));}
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
float fzS(float x,float y){float a=1.-(x*x)/0.013456-(y-0.165)*(y-0.165)/0.0121,b=1.-(x*x)/0.008836-(y-0.118)*(y-0.118)/0.005184;return max(a>0.?-0.005+0.108*sqrt(a):-1.,b>0.?0.018+0.088*sqrt(b):-1.);}
vec3 prj(float x,float y,float th){float z=fzS(x,y);vec3 n=normalize(vec3(x/0.013456,(y-0.165)/0.0121,(z+0.005)/0.011664));return vec3(x*cos(th)-z*sin(th),y,dot(n,vec3(sin(th),0.,cos(th))));}
float cvg(float d,float px){return clamp(0.5-d/px,0.,1.);}
/* (2026-12-13, the owner: "the eyes are one of the most expressive facial tools") the eyes' life, all here off one clock: a blink every 2 to 6 s
   (one in each 4 s, 1 to 3 s in), a fifth of them twice; the gaze's small jumps; the moods: 0 at ease, 1 laughing (closed arcs), 2 soft and warm,
   3 surprised, 4 sleepy, 5 sad, 6 asleep, 7 talking (the brows lifting with the words). vE: x the state (mood 3 bits, gaze across 4, up 3,
   lips 1, a target 1, an animal's dark lids 1), y an animal's eye size (below 0: they shine), z its own seed */
float hs1(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float blinkK(float t,float sd,float sl){float T=t+sd*97.,k=floor(T/4.),l=T-k*4.-(1.+2.*hs1(k+sd*31.)),d=0.065*sl;
  float b=clamp(1.-abs(l-d)/d,0.,1.);if(hs1(k*1.7+sd*13.)<0.22)b=max(b,clamp(1.-abs(l-0.3*sl-d)/d,0.,1.));return b*b*(3.-2.*b);}
void moodP(float m,float t,float sd,out vec4 P,out vec2 X){P=vec4(0.04,0.,0.006,0.0015);X=vec2(1.,0.);/* P: upper lid, lower lid, brows up, their inner ends up; X: size, laughing arcs */
  if(m<0.5){}else if(m<1.5){P=vec4(0.,0.,0.005,0.);X.y=1.;}else if(m<2.5)P=vec4(0.04,0.1,0.007,0.003);else if(m<3.5){P=vec4(0.,0.,0.01,0.001);X.x=1.12;}
  else if(m<4.5)P=vec4(0.5,0.06,-0.002,0.);else if(m<5.5)P=vec4(0.3,0.05,0.001,0.008);else if(m<6.5)P=vec4(1.,0.,-0.002,0.);
  else{float f=pow(max(0.,sin(t*2.3+sd*20.)),10.);P=vec4(0.04-0.04*f,0.,0.004+0.006*f,0.001*f);}}
vec2 gazeOf(float st,float sd,float t){float tg=bitf(st,11.,1.),k=floor(t*1.2+sd*5.3),k2=floor(t*0.37+sd*2.1);
  vec2 sc=(vec2(hs1(k+sd*7.),hs1(k*1.37+sd*3.))-0.5)*(tg>0.5?vec2(0.22,0.12):vec2(0.45,0.25))+(vec2(hs1(k2+sd),hs1(k2*2.1+sd))-0.5)*(tg>0.5?0.:0.5);
  return clamp(vec2((bitf(st,3.,4.)-7.)/7.,(bitf(st,7.,3.)-3.)/3.)+sc,vec2(-1.,-0.35),vec2(1.));}/* (round 2: never looking so far down the eyes read shut) */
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
  return ik;}`;
/* the colour: the roles' weights sharpened as the picture is enlarged (they meet in a crisp line however close), blended as it shrinks.
   Top over bottom, but where the top flags a pixel the bottom (the legs) comes over it */
const FS_W=`vec4 W0=kT*ta+vec4(kB*ba.x,0.,0.,0.),W1=vec4(kT*tb.xy,kB*ba.zw),W2=vec4(kB*bb.xy,kT*tb.z+kB*bb.z,0.);
vec2 fw2=fwidth(vUv2.xy)*${AW}.0;float fp=max(fw2.x,fw2.y),kk=mix(16.0,1.0,smoothstep(0.3,1.8,fp));
W0=pow(W0/cov,vec4(kk));W1=pow(W1/cov,vec4(kk));W2=pow(W2/cov,vec4(kk));W2.w=0.;float qs=dot(W0,vec4(1.))+dot(W1,vec4(1.))+W2.x+W2.y+W2.z+1e-6;`;/* (the roles' weights: the colour's and the mask's) */
const FS_COL=`vec4 ta=texture2D(tA0,vUv2.xy),tb=texture2D(tA1,vUv2.xy),ba=texture2D(tA0,vUv2.zw),bb=texture2D(tA1,vUv2.zw);
float okT=step(vY.y-1e-4,vY.x),okB=step(vY.x,vY.z+1e-4)*step(-0.002,vBx)*step(vBx,1.002);/* (2026-12-01: the legs only inside their own cell's width: a top wider than them (a fishing rod, a guitar, a sax) sampled the next cells over in the atlas, pale legs standing beside the fisher and the buskers) */ta*=okT;tb*=okT;ba*=okB;bb*=okB;
float cT=dot(ta,vec4(1.))+tb.x+tb.y+tb.z,cB=ba.x+ba.z+ba.w+bb.x+bb.y+bb.z,vT=tb.w/max(cT,1e-3),fT=smoothstep(0.42,0.52,vT)*(1.-vY.w);
float aT=min(cT,1.),aB=min(cB,1.),kT=mix(1.,1.-aB,fT),kB=mix(1.-aT,1.,fT),cov=kT*cT+kB*cB;if(cov<0.5)discard;
bool mem=mod(floor(vM.x/8.0+0.01),2.0)>0.5;/* (2026-12-12, story.js: a memory, Mark and Emily faded over the street: see-through by an ordered dither, its strength in the flags' bits from 16 up) */
if(mem){vec2 q=mod(floor(gl_FragCoord.xy),4.0),q2=mod(q,2.0),q4=floor(q/2.0);float by=(4.0*(2.0*q2.x+3.0*q2.y-4.0*q2.x*q2.y)+(2.0*q4.x+3.0*q4.y-4.0*q4.x*q4.y)+0.5)/16.0;if(by>floor(vM.x/16.0+0.01)/15.0)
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
  if(vY.w>0.5&&vG.z<2.5){float fN=1.-smoothstep(0.011,0.017,px),fS=(1.-smoothstep(0.021,0.028,px))*(1.-fN),th=vG.z*0.7853982,k=smoothstep(0.2,0.45,sm);
    if(fN>0.01&&k>0.01){vec3 fc=vec3(1.);float ik=0.,eg=0.;faceF(pp,th,vM.w,max(px,0.0012),fc,ik,unpk(vC2.x),unpk(vC2.z),unpk(vC0.x),1.,eg,vE);
      ik=max(ik,smoothstep(0.5,0.7,1.-dot(fc,vec3(0.333))));mI=max(mI,ik*fN*k);}/* (what the face drew dark over white: a dark beard, shades) */
    if(fS>0.01&&k>0.01)mI=max(mI,faceS(pp,th,vM.w,px,vE)*fS*k);
    mI=max(mI,(1.-smoothstep(0.6,1.6,abs(sm-0.5)/max(hw,1e-3)))*step(0.02,hw)*(fN+fS)*0.85);}/* (the hair's edge on the face, a pen line) */
  diffuseColor.rgb=vec3(1.,0.,mI);}
if(mem&&uMode.z>0.5)diffuseColor.rgb=vec3(1.,0.06+0.3*floor(vM.x/16.0+0.01)/15.0,uNcF>0.5?diffuseColor.b:0.);/* (2026-12-12: a memory's strength in the green, 0.06..0.36, under the 3D white's) */
#else
vec3 P0=unpk(vC0.x),P1,P2,P3,P4,P5=unpk(vC1.z),P6=unpk(vC3.x),P7=unpk(vC3.y),P8=unpk(vC3.z),P9=unpk(vC3.w);float dkS=smoothstep(0.16,0.05,dot(P0,vec3(0.2126,0.7152,0.0722))),eGl=0.;
vec2 pp=vG.xy;float mpp=max(fwidth(pp.x),fwidth(pp.y)),pf=1.-smoothstep(0.005,0.014,mpp);
if(vY.w<0.5){P1=unpk(vC0.y);P2=unpk(vC0.z);P3=unpk(vC1.x);P4=unpk(vC1.y);
  float pt=vM.z;if(pt>0.5){P1=patT(P1,P5,P3,bitf(pt,0.,4.),pp,pf);if(vC0.z==vC0.y)P2=P1;float bk=bitf(pt,4.,3.);P7=patB(P7,P5,bk,pp,pf);P6=patB(P6,P5,bk,pp,pf);}}
else{P1=unpk(vC2.x);P2=unpk(vC2.y);P3=unpk(vC2.z);P4=vec3(0.93,0.91,0.87);P5=mix(P0,vec3(0.86,0.24,0.26),0.42);}
float sI=qs-W2.z;vec3 fcol=(W0.x*P0+W0.y*P1+W0.z*P2+W0.w*P3+W1.x*P4+W1.y*P5+W1.z*P6+W1.w*P7+W2.x*P8+W2.y*P9)/max(sI,1e-6);if(vY.w>0.5&&mpp<0.0032){float hk=W0.y/max(sI,1e-6);if(hk>0.2){float wv=pp.x+0.012*sin(pp.y*52.+pp.x*14.),fi=floor(wv*72.),ln=cvg(abs(fract(wv*72.)-0.5)/72.-0.0011,mpp)*step(h21(vec2(fi,3.7)),0.42);/* (2026-12-13, the owner: hair with waves and light strands, not a dark blob) */
  fcol=mix(fcol,P1*1.55+vec3(0.09,0.065,0.045),ln*hk*0.75);fcol=mix(fcol,P1*0.78,hk*0.35*cvg(abs(fract(wv*72.+0.5)-0.5)/72.-0.0007,mpp)*step(0.7,h21(vec2(fi,8.1))));
  float rr=length((pp-vec2(0.,0.165))*vec2(0.92,1.)),gl=cvg(abs(rr-0.112)-0.009,mpp)*smoothstep(0.17,0.24,pp.y)*(0.55+0.45*step(0.35,h21(vec2(fi,5.9))));fcol=mix(fcol,P1*1.7+vec3(0.12,0.1,0.08),gl*hk*0.55);/* (2026-12-13, the owner: hair with shine: a broken ring of light round the crown, cut by the strands) */}}float mInk=W2.z/qs,m5=W1.y/qs;
float shT=clamp((vT-0.6*step(0.47,vT))/0.35,0.,1.),vB=bb.w/max(cB,1e-3),shB=clamp((vB-0.6*step(0.47,vB))/0.35,0.,1.);
float shd=clamp(((kT*cT*shT+kB*cB*shB)/cov-0.5)*mix(7.0,1.0,smoothstep(0.7,1.8,fp))+0.5,0.,1.);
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
else if(vG.z<2.5&&uMode.x<1.5){float sm=W0.x/qs;if(sm>0.35){float px=max(fwidth(pp.x),fwidth(pp.y)),fade=1.-smoothstep(0.012,0.03,px);if(fade>0.01){float ik=0.;vec3 fc=fcol;
  float eg=0.;faceF(pp,vG.z*0.7853982,vM.w,max(px,0.0012),fc,ik,P1,P3,P0,1.,eg,vE);fcol=mix(fcol,fc,fade*smoothstep(0.35,0.6,sm));mInk=max(mInk,ik*fade*smoothstep(0.35,0.6,sm));eGl=eg*fade*smoothstep(0.35,0.6,sm);}}}
if(vE.y!=0.&&vY.w<0.5){/* (2026-12-13, the owner: animals too, "soft blinks and glances toward Miko") over each eye the cell drew: the lid of the coat (or the mask)
  closing down over it, the dark eye's shine moved with its look (a cat's or raccoon's slit with it) */
  float r=abs(vE.y),gl=step(vE.y,0.),px=max(mpp,1e-4);if(r>px*1.2){float zm=bitf(vE.x,0.,3.),bk=zm>5.5?1.:max(blinkK(uET,vE.z,1.4),zm>3.5&&zm<4.5?0.55:0.);vec2 gz=gazeOf(vE.x,vE.z,uET);
    vec3 lc=bitf(vE.x,12.,1.)>0.5?P2:P0;
    for(int i=0;i<2;i++){vec2 q=i==0?vEp.xy:vEp.zw;if(i==1&&dot(vEp.xy-vEp.zw,vEp.xy-vEp.zw)<1e-9)break;float d=length(q)-r;if(d>px*2.)continue;
      float ins=cvg(d,px),xr=clamp(q.x/r,-1.,1.),sq=sqrt(max(0.,1.-xr*xr)),yT=r*(1.-2.*bk)*sq,op=ins*cvg(q.y-yT,px);vec2 c=gz*r*vec2(0.26,0.18);
      fcol=mix(fcol,lc,ins-op);mInk*=1.-(ins-op);m5*=1.-(ins-op);
      if(gl>0.5){fcol=mix(fcol,P5,op);mInk=mix(mInk,max(cvg(eS(q,c,vec2(r*0.4,r*0.68)),px),cvg(abs(d)-r*0.08,px)*0.8),op);}else{mInk=mix(mInk,1.,op);m5*=1.-op;}
      float hi=max(cvg(length(q-c-vec2(-0.32,0.34)*r)-max(r*0.34,0.0035),px),0.8*cvg(length(q-c-vec2(0.36,-0.3)*r)-r*0.13,px))*op;fcol=mix(fcol,vec3(0.97,0.96,0.93),hi);mInk*=1.-hi;eGl=max(eGl,hi);
      if(bk>0.04)mInk=max(mInk,cvg(abs(q.y-yT)-max(px*0.55,r*0.11),px)*cvg(abs(q.x)-r*1.02,px)*smoothstep(0.04,0.3,bk));}}}
float skW=W0.x/qs;fcol*=mix(vec3(1.),uShd,shd*(1.-0.6*dkS*skW));/* (dark skin shaded less deep: the face never sinks into its shadow) */
if(uMode.x>0.5)fcol=uMode.x<1.5?vec3(0.92)*mix(1.,0.84,shd):vec3(0.012);
diffuseColor.rgb=fcol;
#endif
`;
const FS_RIM=`vec3 rimR=vec3(0.),rimL=vec3(0.);
#if NUM_POINT_LIGHTS>0
for(int i=0;i<NUM_POINT_LIGHTS;i++){vec3 Lv=pointLights[i].position+vViewPosition;float d=length(Lv);vec3 c=pointLights[i].color*getDistanceAttenuation(d,pointLights[i].distance,pointLights[i].decay);float sx=Lv.x/max(d,1e-3);rimR+=c*max(sx,0.);rimL+=c*max(-sx,0.);}
#endif
#if NUM_DIR_LIGHTS>0
for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 c=directionalLights[i].color*0.15;float sx=directionalLights[i].direction.x;rimR+=c*max(sx,0.);rimL+=c*max(-sx,0.);}
#endif
`;
const FS_OUT=`outgoingLight=mix(diffuseColor.rgb*0.85,outgoingLight,uMode.y);
/* (2026-12-01) faces readable on every skin in dim light: the darkest skins keep a floor of light (as a medium skin would show), the eyes'
   catchlights and whites a faint light of their own, so the ink features always stand off the skin; by day nothing changes */
if(uMode.x<0.5){outgoingLight=mix(outgoingLight,max(outgoingLight,diffuseColor.rgb*1.4*dkS),skW*(1.-mInk));outgoingLight=max(outgoingLight,vec3(0.045+0.08*dkS)*eGl);}
/* (2026-12-13, the owner: faces read at night) a soft fill on the face only: a floor of light under the skin, the eyes' whites and catchlights of the head */
{float fF=step(0.5,vY.w)*max(skW,eGl)*(1.-mInk);outgoingLight=mix(outgoingLight,max(outgoingLight,diffuseColor.rgb*0.6),fF);}
outgoingLight=mix(outgoingLight,uInk,mInk);
if(mod(vM.x,2.0)>0.5)outgoingLight+=P5*m5*1.4;
{vec2 o=vec2(vM.y,0.);float cR=covAt(vUv2.xy+o)*okT+covAt(vUv2.zw+o)*okB,cL=covAt(vUv2.xy-o)*okT+covAt(vUv2.zw-o)*okB;outgoingLight+=min((rimR*clamp(1.-cR,0.,1.)+rimL*clamp(1.-cL,0.,1.))*uRim.rgb*uRim.w*mix(1.0-mInk,1.0,uMode.w)*(1.+1.2*dkS*skW),vec3(1.5));}
/* (2026-12-01) the figures never glow: in their own colours their light is eased in under the bloom's threshold (lower by night), as the
   signs keep theirs; the all-white and silhouette looks are the glasses' own */
if(uMode.x<0.5){float bc=mix(0.58,0.95,uBloom),k0=bc*0.7,m=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));if(m>k0)outgoingLight*=(k0+(bc-k0)*(1.-exp(-(m-k0)/(bc-k0))))/m;}
if(mem){float l=dot(outgoingLight,vec3(0.299,0.587,0.114));outgoingLight=mix(vec3(l),outgoingLight,0.3);outgoingLight=mix(outgoingLight,vec3(1.0,0.93,0.82),0.5)+vec3(0.1,0.09,0.07);}/* (a memory: pale, warm, a little glow, over the bloom's threshold) */
`;
const FVH=(s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;})(VS_PARS+VS_POS+FS_PARS+FS_COL+FS_OUT+FS_RIM);
function flatMat(T,mask){const m=mask?new THREE.MeshBasicMaterial({color:0xffffff,fog:false,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  if(mask)m.defines={F2_MASK:''};
  m.onBeforeCompile=sh=>{sh.uniforms.tA0={value:T[0]};sh.uniforms.tA1={value:T[1]};Object.assign(sh.uniforms,FLATU);sh.uniforms.uNcF=NCF;sh.uniforms.uET=ET;
    let vs=sh.vertexShader.replace('#include <begin_vertex>',VS_POS);if(!mask)vs=vs.replace('#include <beginnormal_vertex>','vec3 objectNormal;{vec2 h2=normalize(cameraPosition.xz-iP.xz+vec2(1e-5));objectNormal=normalize(vec3(h2.x*0.62,0.6,h2.y*0.62));}');
    sh.vertexShader=VS_PARS+'\n'+vs;
    let fs=sh.fragmentShader.replace('#include <color_fragment>',FS_COL);
    if(!mask){fs=fs.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+FS_RIM).replace('#include <opaque_fragment>',FS_OUT+'#include <opaque_fragment>');}
    sh.fragmentShader=FS_PARS+'\n'+fs;};
  m.customProgramCacheKey=()=>'flat2d'+FVH+(mask?'m':'');return m;}
const CAP=Q.low?2200:4600;
class FlatSet{
  constructor(T){const g=new THREE.InstancedBufferGeometry(),P=[0,0,0,1,0,0,1,1,0,0,1,0,0,0,1,1,0,1,1,1,1,0,1,1];
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    const ia=n=>new THREE.InstancedBufferAttribute(new Float32Array(CAP*n),n).setUsage(THREE.DynamicDrawUsage);
    this.A={iP:ia(4),iX:ia(4),iB:ia(4),iBb:ia(4),iBq:ia(4),iL:ia(4),iH:ia(4),iHq:ia(4),iHa:ia(4),iC0:ia(4),iC1:ia(4),iC2:ia(4),iC3:ia(4)};for(const k in this.A)g.setAttribute(k,this.A[k]);
    g.instanceCount=0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e9);this.g=g;this.n=0;this.own=[];this.dirty=false;
    this.mesh=new THREE.Mesh(g,flatMat(T,false));this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.name='flat-people';
    this.grp=new THREE.Group();this.grp.userData.noTiny=true;/* (its box is the one unit quad at the origin: core.js tinyCull took the whole crowd for a far speck past ~1.7 km from it) */this.grp.add(this.mesh);scene.add(this.grp);
    /* the figure mask (the outlined, flat-white looks): drawn again with a white stand-in, in that pass only (as people.js's herds) */
    this.maskMat=flatMat(T,true);const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));pg.setDrawRange(0,0);
    this.proxy=new THREE.Mesh(pg,new THREE.MeshBasicMaterial());this.proxy.frustumCulled=false;const me=this.mesh;
    this.proxy.onBeforeRender=(r,s,cam)=>{if(!s.overrideMaterial||!this.n||!me.visible)return;maskFresh(r,this.maskMat);me.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,me.matrixWorld);me.normalMatrix.getNormalMatrix(me.modelViewMatrix);r.renderBufferDirect(cam,s,me.geometry,this.maskMat,me,null);};
    this.proxy.layers.set(1);this.grp.add(this.proxy);}
  alloc(o){if(this.n>=CAP)return -1;const i=this.n++;this.own[i]=o;this.g.instanceCount=this.n;this.mesh.visible=true;return i;}
  free(i){const l=--this.n;if(i!==l){const o=this.own[l];this.own[i]=o;o.slot=i;for(const k in this.A){const a=this.A[k],s=a.itemSize;a.array.copyWithin(i*s,l*s,l*s+s);}}this.own[l]=null;this.g.instanceCount=this.n;this.mesh.visible=this.n>0;this.dirty=true;}
  flush(){if(!this.dirty)return;this.dirty=false;for(const k in this.A){const a=this.A[k];a.clearUpdateRanges();a.addUpdateRange(0,Math.max(1,this.n)*a.itemSize);a.needsUpdate=true;}}}
/* (2026-12-14, the owner: "make the people white in the filters" in Nuit claire: once, after a load, the 2D crowd was missing from the figure mask
   altogether (orange or black like the town, never white) while Miko was white: the mask material itself drew nothing, even drawn alone, a fresh
   copy of it drew, and the material flagged for an update drew again. Not seen again in five loads; whatever left it stale, its upload list is
   rebuilt every mask draw (a few entries) and the material refreshed whenever the look changes (people.js's herds the same) */
export function maskFresh(r,m){const p=r.properties.get(m);if(p)p.uniformsList=null;const md=FLATU.uMode.value.x*7+FLATU.uMode.value.z,now=performance.now();if(m.userData._mf!==md||now>(m.userData._mt||0)){m.userData._mf=md;m.userData._mt=now+4000;if(m.userData._mf0)m.needsUpdate=true;m.userData._mf0=1;}}/* (2026-12-21, the owner: "make the people and animals white in the nuit claire filter": should the stale state above come back (people and animals not white, Miko white), the material is also flagged every 4 s, so it heals itself within seconds; the program is cached, so this is only a lookup) */
export let FSET=null;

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
/* the clip's cells for this body: its own (or its instrument's), else the nearest cousin's (people.js's fallbacks) */
const ANYV={};function humanCells(fl,c){const i=fl.inst;let r=(i&&HCELL[c+':'+i])||HCELL[c];
  if(!r){if(!(c in ANYV)){const k=Object.keys(HCELL).find(k=>k.startsWith(c+':'));ANYV[c]=k?HCELL[k]:null;}r=ANYV[c];}return r;}
const _fb=[0,0];let FALL=null;
function frameOf(K,c,t){let q=K.clips[c],k=c;while(!q&&k){k=FALL[k];q=k&&K.clips[k];}if(!q){q=K.clips.idle||K.clips.still;k=q===K.clips.idle?'idle':'still';}let f=Math.floor(t*q.fps)%q.n;if(f<0)f+=q.n;return [q,f,q.src||k];}
const _cam=new THREE.Vector3();
const drawn=ci=>ci!==undefined&&CELLS[ci]&&CELLS[ci].u0!==undefined;
export function flatPut(b,x,y,z,yaw,pitch,roll){const S=FSET,i=b.slot,K=b.h.kit,fl=b.fl,A=S.A,s=b.s*(K.ks||1);
  if(!Number.isFinite(x+y+z+yaw+(pitch||0)+(roll||0)+b.t)||!Number.isFinite(camera.position.x+camera.position.z))return;/* (2026-12-01: a body or camera with no finite place is skipped this frame; one NaN used to throw here and stop everyone drawing) */
  const cp=camera.position,dx=cp.x-x,dz=cp.z-z,cy=cs(yaw),sy=sn(yaw),lx=dx*cy-dz*sy,fz=dx*sy+dz*cy,phi=Math.atan2(lx,fz);
  const [q,f,src]=frameOf(K,b.c,b.t);let E=null,cells=null,hy=0,hr=0;
  if(K.human){E=humanCells(fl,src);if(!E)return;hy=HHY[q.s+f]+(b.hyo||0);hr=HHR[q.s+f];}/* (2026-12-21: b.hyo, the head turned a moment toward Miko or a sound: npclife.js) */else{cells=K.cells[src]||K.cells.idle||K.cells.still;if(!cells)return;}
  const nn=E?E.n:cells.n;let fr=Math.floor(f*nn/q.n);if(K.flapN&&b.fa!==undefined)fr=cl(Math.round((b.fa+1)/2*(nn-1)),0,nn-1);
  /* the side drawn, with a little hysteresis (2026-11-30): a figure turning near the line between two sides, or facing almost straight
     at the camera (where the mirror flips), no longer flickers between them */
  const av=Math.abs(phi)/(PI/4);let v=Math.min(4,Math.round(av)),mir=phi<0;if(b._v!==undefined&&Math.abs(av-b._v)<0.62)v=b._v;b._v=v;if((v===0||v===4)&&b._m!==undefined)mir=b._m;b._m=mir;
  let C,Bc=null;
  if(E){/* the top and the bottom they wear (the plain ones until the second pass is in) */let ta=E.T[fl.top],ba=E.B[fl.bot];const k=fr*5+v;
    if(!ta||!drawn(ta[k]))ta=E.T.tee;if(!ba||!drawn(ba[k]))ba=E.B.slim;C=CELLS[ta[k]];Bc=CELLS[ba[k]];if(!drawn(ta[k])||!drawn(ba[k]))return;}
  else C=CELLS[cells.cells[fr*5+v]];if(!C)return;
  /* the lean: the body's own up (pitch and roll, YXZ as people.js's), seen from here */
  let tilt=0;if(pitch||roll){const sr=sn(roll),cr=cs(roll),sp=sn(pitch),cpp=cs(pitch),ux=-sr*cy+cr*sp*sy,uy=cr*cpp,uz=sr*sy+cr*sp*cy,dl=Math.hypot(dx,dz)||1;tilt=Math.atan2((ux*dz-uz*dx)/dl,uy);}
  /* (2026-12-13, the owner: "more human") never quite still: a seated body sways with its breath, every head drifts a little, each on its own time */
  const lt=performance.now()/1000+(b._es||hh(i*131))*60,seat=K.human&&HSEAT&&HSEAT[q.s+f];if(seat)tilt+=0.011*sn(lt*1.3);else if(K.human)tilt+=0.0045*sn(lt*1.05);/* (2026-12-21: standing too, a breath's sway) */const hdr=K.human?(seat?0.03:0.02)*sn(lt*0.55)+0.012*sn(lt*1.7):0;
  const P=A.iP.array,X=A.iX.array,Bq=A.iBq.array,Bu=A.iB.array,Bb=A.iBb.array,Lq=A.iL.array,o=i*4;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=s;
  X[o]=tilt;X[o+1]=fl.ws||1;X[o+2]=fl.pat||0;X[o+3]=(fl.flags||0)+(mir?4:0);
  Bu[o]=C.u0;Bu[o+1]=C.v0;Bu[o+2]=C.du;Bu[o+3]=C.dv;
  if(Bc){Bq[o]=C.x0;Bq[o+1]=Bc.y0;Bq[o+2]=C.w;Bq[o+3]=C.y0+C.h-Bc.y0;Bb[o]=Bc.u0;Bb[o+1]=Bc.v0;Bb[o+2]=Bc.du;Bb[o+3]=Bc.dv;Lq[o]=C.y0;Lq[o+1]=Bc.y0+Bc.h;Lq[o+2]=Bc.x0;Lq[o+3]=Bc.w;}
  else{Bq[o]=C.x0;Bq[o+1]=C.y0;Bq[o+2]=C.w;Bq[o+3]=C.h;Bb[o]=Bb[o+1]=Bb[o+2]=Bb[o+3]=0;Lq[o]=C.y0;Lq[o+1]=-1e9;Lq[o+2]=0;Lq[o+3]=1;}
  const Hu=A.iH.array,Hq=A.iHq.array,Ha=A.iHa.array;
  if(K.human&&fl.head>=0){const ph=phi-hy,ah=Math.abs(ph)/(PI/4);let vh=Math.min(4,Math.round(ah)),mh=ph<0;if(b._vh!==undefined&&Math.abs(ah-b._vh)<0.62)vh=b._vh;b._vh=vh;if((vh===0||vh===4)&&b._mh!==undefined)mh=b._mh;b._mh=mh;
    let hc=HK.heads[fl.head][vh];if(!drawn(hc))hc=HK.heads[headBase(fl.head)][vh];const HC=CELLS[hc];
    const hs=HS*(fl.hs||1),hx=hs*(fl.fw||1);if(mh){Hu[o]=HC.u0+HC.du;Hu[o+2]=-HC.du;Hq[o]=-(HC.x0+HC.w)*hx;}else{Hu[o]=HC.u0;Hu[o+2]=HC.du;Hq[o]=HC.x0*hx;}Hu[o+1]=HC.v0;Hu[o+3]=HC.dv;Hq[o+1]=HC.y0*hs;Hq[o+2]=HC.w*hx;Hq[o+3]=HC.h*hs;
    const ax=(mir?-C.nx:C.nx)*(fl.ws||1),ay=C.ny,ct=cs(tilt),st=sn(tilt);Ha[o]=ax*ct+ay*st;Ha[o+1]=-ax*st+ay*ct;Ha[o+2]=tilt+(mir?-hr:hr)+hdr+(b.lu?b.lu*sn(phi):0);/* (b.lu: looking up, events.js's crowd under the Beatles' roof: the head tipped back, seen most from the side) */Ha[o+3]=vh+5*v;}
  else{Hq[o+2]=0;Hq[o+3]=0;Ha[o+3]=5*v;const ey=C.eyes;if(ey){Hu[o]=ey[0];Hu[o+1]=ey[1];Hu[o+2]=ey.length>3?ey[3]:ey[0];Hu[o+3]=ey.length>3?ey[4]:ey[1];}}
  {const c0=A.iC0.array,c1=A.iC1.array,hu=K.human,th=(hu?(b._vh||0):v)*PI/4,mr=hu?b._mh:mir;if(b._es===undefined)b._es=hh((b.slot+1)*977+Math.round(x*13))*0.999;
    c0[o+3]=eyeState(b,x,y+(hu?1.5*s:(K.spec&&K.spec.H||0.3)*1.2),z,cy,sy,th,mr,hu)+(!hu&&C.em?4096:0)+Math.floor(b._es*64)*8192;c1[o+3]=!hu&&C.eyes?(C.eg?-1:1)*(100+C.eyes[2]):b.pull?Math.min(19,b.pull):hu&&HSEAT&&HSEAT[q.s+f]?20+1.1*cl(0.6+1.6*cs(phi),0,1):0;}/* (2026-12-13, the owner: "i dont see there legs or feet when they sit": anyone seated is drawn leaning toward the lens, the feet 1.1 m nearer, the knees 0.65, the chest a quarter, the head not at all (20 + the pull: the shader tapers it up the body), so the legs come out in front of the seat's cushions and front, as a seated person's do; none from behind) */
  if(!b._pd){const c0=A.iC0.array,c1=A.iC1.array,c2=A.iC2.array,c3=A.iC3.array,p=fl.pal,h=fl.hp||[0,0,0],k=i*4;c0[k]=p[0];c0[k+1]=p[1];c0[k+2]=p[2];c1[k]=p[3];c1[k+1]=p[4];c1[k+2]=p[5];c2[o]=h[0];c2[o+1]=h[1];c2[o+2]=h[2];c2[o+3]=fl.face||0;
    c3[o]=p[6]||0;c3[o+1]=p[7]||0;c3[o+2]=p[8]||0;c3[o+3]=p[9]||0;b._pd=1;}
  b._q=q;b._f=f;S.dirty=true;}
/* (2026-12-13, the owner: "make them hyper expressive") the eyes' state for the shader, a few numbers a body: the mood from what they're doing (or
   b.mood), and where they look: b.lookAt (a point), else Miko when she's near and in front of them (softening as they do), else ahead */
const MOODC={laugh:1,sitLaugh:1,grassLaugh:1,clap:1,dance:1,dance2:1,wave:1,callOut:1,cheer:1,talk:7,talk2:7,sitTalk:7,grassTalk:7,curbTalk:7,call:7,sitCall:7,
  doze:6,dozeNod:6,sleep:6,loaf:4,grassLie:4,sitLean:4,stretch:4,shrug:3,point:3,nod:2,sitNod:2,grassHug:2,curbHug:2,pat:2,sitFeed:2,hug:2,armsX:5};
function eyeState(b,x,y,z,cy,sy,th,mr,hu){let m=b.mood!==undefined?b.mood:MOODC[b.c]||0,T=b.lookAt,tg=0;
  if(!T&&DOGP){const dx=DOGP.x-x,dz=DOGP.z-z,d2=dx*dx+dz*dz;if(d2<(hu?20:30)&&d2>0.04){const lz=dx*sy+dz*cy;if(lz>-0.2*Math.sqrt(d2)){T=_ey.set(DOGP.x,DOGP.y+0.3,DOGP.z);if(hu&&!m&&d2<9)m=2;}}}
  let gx,gy;if(T){const dx=T.x-x,dy=T.y-y,dz=T.z-z,l=Math.hypot(dx,dy,dz)||1;let lx=dx*cy-dz*sy;const lz=dx*sy+dz*cy;if(mr)lx=-lx;gx=(lx*cs(th)-lz*sn(th))/l;gy=dy/l*1.6;tg=1;}
  else{gx=-sn(th);gy=0;}
  const q=(Math.round(cl(gx,-1,1)*7)+7)*8+(Math.round(cl(gy,-1,1)*3)+3)*128;return m+q+(b.fl&&b.fl.lips?1024:0)+tg*2048;}
const _ey=new THREE.Vector3();
export function flatAlloc(b){if(!FSET)return -1;const K=FKITS[b.kit];if(!K)return -1;if(!b.fl)b.fl=K.human?humanLook(b,K):K.look(b);if(b.set)b.fl.flags=(b.fl.flags||0)|2;
  const i=FSET.alloc(b);b._pd=0;return i;}
export function flatFree(b){FSET.free(b.slot);}
/* (npclife.js) a body's look made now: o.noB with the act's clips (o.clips): a top or bottom it hasn't for every one of them becomes the
   plain tee or slim trousers (the palette, hair, face and prints still their own), the thing in hand's colour (o.lay), a waiter's whites and blacks (o.waiter) */
export function flatLook(b,o={}){const K=FKITS[b.kit];if(!K||!K.human)return null;if(!b.fl)b.fl=humanLook(b,K);const fl=b.fl;
  if(o.noB){const ok=(t,sd)=>!!o.clips&&o.clips.every(c=>{const q=c&&HK.clips[c];if(!q)return true;const E=humanCells(fl,q.src);return !!(E&&E[sd][t]);});
    if(fl.top!=='tee'&&!ok(fl.top,'T'))fl.top='tee';if(fl.bot!=='slim'&&!ok(fl.bot,'B')){if(FEMB.has(fl.bot))fl.pal[7]=fl.pal[6];fl.bot='slim';}}
  if(o.waiter){fl.pal[1]=fl.pal[2]=fl.pal[3]=fl.pal[4]=0xf2f0ea;fl.pal[6]=fl.pal[7]=0x141416;fl.pat=0;fl.top='tee';fl.bot='slim';}
  if(o.lay!==undefined)fl.pal[5]=o.lay;b._pd=0;return fl;}
/* can this body show clip c in its own clothes (every garment for the town's clips, the plain ones for the rest)? */
export function flatHas(b,c){const q=HK.clips[c];if(!q)return false;if(!b.fl)return true;const E=humanCells(b.fl,q.src);if(!E)return false;return (b.fl.top==='tee'||!!E.T[b.fl.top])&&(b.fl.bot==='slim'||!!E.B[b.fl.bot]);}
/* a tracked point (a hand, the head) in the world: the frame on show, turned and scaled as the figure stands */
const _m=new THREE.Matrix4(),_e=new THREE.Euler(),_s=new THREE.Vector3(),_p=new THREE.Vector3();
export function flatTrack(b,k,out){const K=b.h.kit,q=b._q||frameOf(K,b.c,b.t)[0],f=b._f||0,T=K.trk,tn=K.tn,s=b.s*(K.ks||1);if(!tn||k>=tn)return out.set(b.px,b.py,b.pz);const o=((q.s+f)*tn+k)*3;
  _m.makeRotationFromEuler(_e.set(b.pp||0,b.yaw,b.pr||0,'YXZ')).scale(_s.set(s,s,s)).setPosition(b.px,b.py,b.pz);return out.set(T[o],T[o+1],T[o+2]).applyMatrix4(_m);}
export function flatFlush(){if(FSET)FSET.flush();ET.value=(performance.now()/1000)%3600;const A=window.__miko&&window.__miko.A;DOGP=A&&A.dog?A.dog.pos:null;}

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
    const J0=JOBS.filter(j=>!CELLS[j.i].ph),J1=JOBS.filter(j=>CELLS[j.i].ph),fit=FIT(JOBS);F2.fit=fit;F2.cells=CELLS.length;F2.n0=J0.length;F2.n1=J1.length;
    const T0=new Uint16Array(AW*AH),T1=new Uint16Array(AW*AH),dbg=/[?&]flatdbg/.test(location.search);
    const y0=await drawAll(J0,T0,T1,0,fit);
    const tex=[T0,T1].map(d=>{const t=new THREE.DataTexture(d,AW,AH,THREE.RGBAFormat,THREE.UnsignedShort4444Type);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;});if(dbg)F2.T=[T0,T1,AW];
    FSET=new FlatSet(tex);for(const k in FKITS)FKITS[k].hh={kit:FKITS[k]};F2.ready=true;
    F2.ms=performance.now()-t0;console.info('[chars2d]',J0.length,'cells now,',J1.length,'after,',Object.keys(FKITS).length,'kits, fit',fit.toFixed(2),Math.round(F2.ms),'ms');
    /* the second pass, a slice at a time between frames */
    setTimeout(async()=>{try{const t1=performance.now();await new Promise(r=>setTimeout(r,1500));const ts=performance.now(),y1=await drawAll(J1,T0,T1,y0,fit);
      const a=upRows(tex[0],T0,y0,y1),b=upRows(tex[1],T1,y0,y1);JOBS.length=0;F2.pass2=true;F2.ms2=performance.now()-ts;F2.rows=[y0,y1];
      if(!dbg){if(a&&b)for(const t of tex)t.image.data=null;else for(const t of tex)t.onUpdate=()=>{t.image.data=null;};}
      console.info('[chars2d] second pass',J1.length,'cells',Math.round(F2.ms2),'ms, rows',y0,y1,'of',AH);}catch(e){console.error('[chars2d] second pass failed',e);}},0);}
    catch(e){F2.err=String(e&&e.stack||e);console.error('[chars2d] build failed',e);}return F2.ready;})();}
export function flatRoots(){return FSET?[FSET.proxy]:[];}
export {ANI,CELLS,HCELL,HK};
