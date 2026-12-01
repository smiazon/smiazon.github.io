// ============================================================================
//  MIKO — chars2d: every living thing but Miko drawn flat, the BoJack way: clean dark outlines, flat colour, one soft shade.
//  At load a parts kit draws every figure, view and frame into one atlas by ROLE (skin, top, hips, legs, shoes, layer, plus ink
//  and shade), so each one wears its own palette. Bodies are posed in 3D (a stick skeleton, the clips' own gaits, hands and
//  instruments) and drawn from five sides (the other three mirrored); heads are their own quads, ray-cast from a few ellipsoids
//  (hair, hats, noses, ears), riding the neck, so any head goes on any body. One instanced draw for the town: cylindrical
//  billboards, feet on the ground, lit by the scene (lamps, the light map, fog). Glasses restyle them by uniforms (FLATU).
// ============================================================================
import {THREE,scene,camera,FLATU} from './core.js';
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
async function drawAll(){let area=0;for(const j of JOBS){const c=CELLS[j.i];area+=(c.w*j.ppm*BASE+2*PAD+1)*(c.h*j.ppm*BASE+2*PAD+1);}
  const fit=Math.min(1,Math.sqrt(AW*AH*0.88/area));F2.fit=fit;
  for(const j of JOBS){const c=CELLS[j.i];j.p=j.ppm*BASE*fit;j.W=Math.ceil(c.w*j.p)+2*PAD;j.H=Math.ceil(c.h*j.p)+2*PAD;}
  JOBS.sort((a,b)=>b.H-a.H||b.W-a.W);
  const T0=new Uint16Array(AW*AH),T1=new Uint16Array(AW*AH);
  G=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=AW;c.height=SH;return c.getContext('2d',{willReadFrequently:true});});
  let x=0,y=0,rowH=0,sy=0,last=performance.now();
  const flush=y1=>{pack(sy,y1,T0,T1);for(const g of G){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,AW,SH);}sy=y1;};
  for(const j of JOBS){if(x+j.W>AW){x=0;y+=rowH;rowH=0;}if(y+j.H>AH){F2.full++;continue;}
    if(x===0&&y+j.H>sy+SH)flush(y);
    rowH=Math.max(rowH,j.H);const c=CELLS[j.i];c.u0=(x+PAD)/AW;c.v0=(y+PAD)/AH;c.du=c.w*j.p/AW;c.dv=c.h*j.p/AH;
    drawCell(j,x,y-sy);x+=j.W;if(performance.now()-last>10){await new Promise(r=>setTimeout(r,0));last=performance.now();}}
  flush(y+rowH);G=null;
  if(F2.full)console.warn('[chars2d] atlas full:',F2.full,'cells left out');
  return [T0,T1];}
function drawCell(j,x,y){const c=CELLS[j.i],p=j.p,ox=x+PAD-c.x0*p,oy=y+PAD+(c.y0+c.h)*p;
  for(const g of G){g.save();g.setTransform(p,0,0,-p,ox,oy);g.beginPath();g.rect(c.x0,c.y0,c.w,c.h);g.clip();g.lineJoin=g.lineCap='round';}
  D={p,ink:1.55/p,sh:2.1/p,x:x+PAD,y:y+PAD,c};try{j.fn(D);}catch(e){console.warn('[chars2d] cell failed',e);}
  for(const g of G)g.restore();}
/* the three canvases into two RGBA4444 textures: each channel premultiplied by its canvas's coverage, so the GPU's own filtering and
   mipmaps blend the roles as they should (a far figure's colours average, its edges stay soft) */
function pack(y0,y1,T0,T1){const h=y1-y0;if(h<=0)return;const A=G[0].getImageData(0,0,AW,h).data,B=G[1].getImageData(0,0,AW,h).data,C=G[2].getImageData(0,0,AW,h).data;
  for(let yy=0;yy<h;yy++){let i=yy*AW*4,o=(y0+yy)*AW;for(let xx=0;xx<AW;xx++,i+=4,o++){const a=A[i+3];if(!a)continue;const ma=a/4335,mb=B[i+3]/4335,mc=C[i+3]/4335;
    T0[o]=(Math.round(A[i]*ma)<<12)|(Math.round(A[i+1]*ma)<<8)|(Math.round(A[i+2]*ma)<<4)|Math.round(B[i]*mb);
    T1[o]=(Math.round(B[i+1]*mb)<<12)|(Math.round(B[i+2]*mb)<<8)|(Math.round(C[i]*mc)<<4)|Math.round(C[i+1]*mc);}}}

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
function gaitP(u,G,o){const p=u*TAU,py=G.run?G.y0+G.yb*(0.5-0.5*cs(2*p-TAU*G.d)):G.y0+G.yb*(0.5+0.5*cs(2*p-PI)),px=0.018*sn(p);
  return {y:py,x:px,lean:o.lean,side:-0.012*sn(p),tw:o.tw*cs(p),htw:-o.tw*1.1*cs(p),L:footP(u,G,1,px,py),R:footP(u+0.5,G,-1,px,py),head:[o.hp||0,o.hy||0,0.012*sn(p)]};}
function walkP(u,o={}){const f=0.3*cs(TAU*(u-0.04)),P=gaitP(u,GAIT.walk,{lean:0.05,tw:0.09,hp:0.015*cs(2*u*TAU),hy:o.hy});
  P.aL=o.aL||[0.03-f,0.09,0.18+0.32*Math.max(0,-f)/0.3];P.aR=o.aR||[0.03+f,0.09,0.18+0.32*Math.max(0,f)/0.3];return P;}
function runP(u,o={}){const f=0.6*cs(TAU*(u-0.03)),P=gaitP(u,GAIT.run,{lean:0.18,tw:0.14,hp:-0.12});
  P.aL=o.aL||[-f+0.1,0.14,1.4+0.2*Math.max(0,-f)];P.aR=o.aR||[f+0.1,0.14,1.4+0.2*Math.max(0,f)];return P;}
const idleP=(o={})=>({plant:1,...STAND,side:0.015,aL:HANGL,aR:HANGL,...o});
/* standing at ease (2026-11-30): the weight goes over one leg and back, the other knee easing, the shoulders tilting against the hips,
   the arms hanging with it; held a moment at each side (few frames, long holds: the BoJack way) */
const idleW=(u,o={})=>{const w=sn(u*TAU),a=0.5+0.5*w;return {plant:1,x:0.024*w,side:-0.018*w,L:[0.03,0.04+0.13*(1-a),0.06+0.02*a,0],R:[-0.04,0.04+0.13*a,0.08-0.02*a,0],
  aL:[0.04,0.11+0.025*w,0.2],aR:[0.04,0.11-0.025*w,0.2],head:[0,0,0.02*w],...o};};
const seatP=(o={})=>({...SEAT,aL:{ik:[0.13,0.03,0.3]},aR:{ik:[-0.13,0.03,0.3]},...o});
/* (2026-12-01) the town's small acts (npclife.js): sitting on a kerb or a step, on the grass, kneeling; every pose on the same skeleton, so a new
   look for the bodies carries them. Hand targets from the pelvis (x its left, y up, z ahead) */
const CURB={y:0.24,z:0,L:{ik:[0.1,-0.15,0.42]},R:{ik:[-0.1,-0.15,0.4]}},GRASS={y:0.13,lean:-0.28,L:[1.32,0.45,0.1,0.2],R:[1.28,0.38,0.12,0.2]},KNEEL={y:0.46,lean:0.18,L:{ik:[0.1,-0.37,0.3]},R:{ik:[-0.1,-0.37,-0.32]}};
const curbP=(o={})=>({...CURB,lean:0.2,aL:{ik:[0.14,0.2,0.32]},aR:{ik:[-0.14,0.2,0.32]},...o});
const grassP=(o={})=>({...GRASS,aL:{ik:[0.22,-0.07,-0.28]},aR:{ik:[-0.22,-0.07,-0.28]},...o});
const kneelP=(o={})=>({...KNEEL,aL:{ik:[0.14,-0.05,0.28]},aR:{ik:[-0.14,-0.05,0.28]},...o});
/* standing up from a seat (and, played backwards, sitting down): the hips rise and come forward over the feet, which stay put; the last frame stands */
const RISE=(from,feet,lean0)=>u=>{const k=Math.min(1,u*4/3),e=k*k*(3-2*k),py=from.y+(0.79-from.y)*e,pz=from.z+(feet[2]-0.01-from.z)*e,ln=lean0*(1-e)+0.45*sn(PI*e);
  const lg=s=>({ik:[s*0.09-0,0.097-py,(s>0?feet[2]:feet[2]-0.02)-pz]});return {y:py,z:pz,lean:ln,L:lg(1),R:lg(-1),aL:{ik:[0.15,0.04+0.1*e,0.28-0.28*e]},aR:{ik:[-0.15,0.04+0.1*e,0.28-0.28*e]}};};
function lifeClips(A){const W=u=>sn(u*TAU),W2=u=>sn(u*TAU*2),B=u=>Math.abs(sn(u*TAU)),LK=u=>[0,0.55*sn(u*TAU)*Math.min(1,sn(u*PI)*3),0];
  const talkA=(u,k=1)=>({aR:{ik:[-0.2-0.06*W(u),0.27+0.09*W2(u)*k,0.3+0.04*W(u+0.3)]},aL:{ik:[0.16+0.05*W(u+0.4),0.16+0.06*W(u+0.2)*k,0.26]}});
  const mouth=[-0.03,0.66,0.17],ear=[-0.12,0.72,0.04];
  return {
  /* ---- the idle life: standing (talking, listening, laughing, a shrug, a sip, arms folded...) */
  talk2:{n:4,dur:1.8,tpl:'AB',f:u=>idleP({...talkA(u),head:[0,0.1*W(u),0.05*W(u+0.25)]})},
  nod:{n:2,dur:1.1,tpl:'AB',f:u=>idleP({lean:u<0.5?0.02:0.11,aL:HANGL,aR:HANGL,head:[0,0,0.04]})},
  laugh:{n:4,dur:0.5,tpl:'AB',f:u=>idleP({lean:-0.08+0.05*B(u),side:0.04*W(u),aR:{ik:[-0.05,0.17,0.15]},aL:[0.1,0.12,0.4+0.2*B(u)],head:[0,0,0.12*W(u)]})},
  shrug:{n:2,dur:1.6,tpl:'AB',f:u=>u<0.5?idleP():idleP({aL:{ik:[0.26,0.2,0.2]},aR:{ik:[-0.26,0.2,0.2]},head:[0,0,0.18]})},
  point:{n:2,dur:2,tpl:'A',f:u=>idleP({aR:{ik:[-0.27,0.55+0.03*u,0.4]},head:[0,-0.25,0]})},
  thumb:{n:1,dur:1,tpl:'A',f:u=>idleP({aR:{ik:[-0.12,0.42,0.3]}})},
  sip:{n:2,dur:3,tpl:'AB',prop:'cup',f:u=>idleP(u<0.5?{aR:A(ARM.cup,u).aR}:{aR:{ik:mouth},head:[0,0,0.05]})},
  hair:{n:2,dur:2.2,tpl:'A',f:u=>idleP({aR:{ik:[-0.12,0.86+0.03*u,0.02]},head:[0,0,0.12]})},
  armsX:{n:1,dur:1,tpl:'AB',f:u=>idleP({aL:{ik:[-0.06,0.3,0.15]},aR:{ik:[0.06,0.28,0.17]}})},
  hips:{n:1,dur:1,tpl:'AB',f:u=>idleP({aL:{ik:[0.2,0.1,0.02]},aR:{ik:[-0.2,0.1,0.02]}})},
  stretch:{n:4,dur:4,tpl:'A',f:u=>idleP({side:0.16*W(u),aL:{ik:[0.04,1.0,0.03]},aR:{ik:[-0.04,1.0,0.03]},head:[0,0,0.1*W(u)]})},
  bow:{n:2,dur:1.6,tpl:'A',f:u=>idleP({lean:u<0.5?0.12:0.42})},
  pat:{n:2,dur:1.5,tpl:'A',f:u=>idleP({y:0.66,lean:0.55,L:{ik:[0.1,-0.56,0.05]},R:{ik:[-0.1,-0.56,0.02]},aR:{ik:[-0.06,-0.12-0.04*u,0.48]},aL:{ik:[0.16,0.02,0.22]}})},
  call:{n:2,dur:2.4,tpl:'A',prop:'phone',f:u=>idleP({aR:{ik:ear},aL:u<0.5?HANGL:{ik:[0.2,0.25,0.25]},head:[0,0,0.12]})},
  /* ---- seated on a bench or a chair */
  sitTalk:{n:4,dur:1.8,tpl:'AB',f:u=>seatP({...talkA(u),lean:0.04})},
  sitNod:{n:2,dur:1.2,tpl:'AB',f:u=>seatP({lean:u<0.5?0.0:0.1,head:[0,0,0.05]})},
  sitLaugh:{n:4,dur:0.5,tpl:'AB',f:u=>seatP({lean:-0.12+0.06*B(u),side:0.04*W(u),aR:{ik:[-0.05,0.18,0.13]},head:[0,0,0.12*W(u)]})},
  sitShrug:{n:2,dur:1.6,tpl:'A',f:u=>u<0.5?seatP():seatP({aL:{ik:[0.25,0.2,0.24]},aR:{ik:[-0.25,0.2,0.24]},head:[0,0,0.18]})},
  sitPoint:{n:1,dur:1,tpl:'A',f:u=>seatP({aR:{ik:[-0.27,0.52,0.42]},head:[0,-0.25,0]})},
  sitWave:{n:4,dur:1.2,tpl:'A',f:u=>seatP({aR:A(ARM.wave,u).aR})},
  sitPhone:{n:1,dur:1,tpl:'AB',prop:'phone2',f:u=>seatP({lean:0.12,aL:{ik:[0.04,0.3,0.3]},aR:{ik:[-0.04,0.3,0.3]}})},
  sitSip:{n:2,dur:3,tpl:'AB',prop:'cup',f:u=>seatP(u<0.5?{aR:{ik:[-0.13,0.18,0.3]}}:{aR:{ik:mouth}})},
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
  rise:{n:4,dur:1.1,tpl:'AB',f:RISE(SEAT,[0,0.097,0.36],0)},
  /* ---- on a kerb or a step */
  curb:{n:1,dur:1,tpl:'A',f:u=>curbP()},
  curbTalk:{n:3,dur:1.6,tpl:'A',f:u=>curbP({...talkA(u,0.7),lean:0.12})},
  curbPhone:{n:1,dur:1,tpl:'A',prop:'phone2',f:u=>curbP({lean:0.3,aL:{ik:[0.04,0.26,0.3]},aR:{ik:[-0.04,0.26,0.3]}})},
  curbHug:{n:1,dur:1,tpl:'A',f:u=>curbP({L:{ik:[0.1,-0.15,0.27]},R:{ik:[-0.1,-0.15,0.26]},lean:0.28,aL:{ik:[0.05,0.22,0.3]},aR:{ik:[-0.05,0.21,0.31]},head:[0,0,0.12]})},
  curbSip:{n:2,dur:3,tpl:'A',prop:'cup',f:u=>curbP(u<0.5?{aR:{ik:[-0.12,0.22,0.32]}}:{aR:{ik:mouth},lean:0.1})},
  curbEat:{n:2,dur:2.6,tpl:'A',prop:'bite',f:u=>curbP(u<0.5?{aR:{ik:[-0.1,0.24,0.3]}}:{aR:{ik:mouth},lean:0.1})},
  curbWave:{n:4,dur:1.2,tpl:'A',f:u=>curbP({aR:A(ARM.wave,u).aR})},
  fishS:{n:2,dur:4,tpl:'A',prop:'rod',pts:J=>[add(J.pel,[0,1.5,1.9]),add(J.pel,[0,-0.3,2.1])],f:u=>curbP({lean:0.1,aL:{ik:[0.02,0.22,0.34]},aR:{ik:[-0.06,0.18+0.03*u,0.26]}})},
  riseC:{n:4,dur:1.2,tpl:'A',f:RISE({y:0.24,z:0},[0,0.097,0.4],0.2)},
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
  /* (and turning the head, for nothing: the same pictures, the head's own) */
  sitLook:{alias:'sit',n:12,dur:7,head:LK},sitTilt:{alias:'sit',n:2,dur:4,head:u=>[0,0.15,0.16]},tilt:{alias:'idle',n:6,dur:7,head:u=>[0,0.12,0.15]},
  curbLook:{alias:'curb',n:12,dur:7,head:LK},grassLook:{alias:'grassHug',n:12,dur:8,head:LK},dozeNod:{alias:'doze',n:4,dur:6,head:u=>[0,0,0.32+0.08*sn(u*TAU)]},
};}
/* (each new clip's nearest old one: the baked 3D people (?people3d) and anything missing) */
export const LIFE_FALL={talk2:'talk',nod:'idle',laugh:'clap',shrug:'idle',point:'wave',thumb:'wave',sip:'idleCup',hair:'idle',armsX:'idle',hips:'idle',stretch:'up',bow:'idle',pat:'idle',call:'idlePhone',
  sitTalk:'sit',sitNod:'sit',sitLaugh:'sit',sitShrug:'sit',sitPoint:'sit',sitWave:'sit',sitPhone:'sit',sitSip:'sit',sitLean:'sit',sitCross:'sit',sitStretch:'sit',sitHair:'sit',sitCall:'sit',sitEat:'sit',sitFeed:'sit',sitKnit:'sit',sitSketch:'book',doze:'sit',chess:'sit',chessB:'sit',cards:'sit',rise:'idle',
  curb:'sitG',curbTalk:'curb',curbPhone:'curb',curbHug:'curb',curbSip:'curb',curbEat:'curb',curbWave:'curb',fishS:'curb',riseC:'idle',grassTalk:'sitG',grassLaugh:'sitG',grassEat:'sitG',grassHug:'sitG',grassLie:'sitG',grassPhone:'sitG',grassRead:'sitG',grassWave:'sitG',lotus:'sitG',riseG:'idle',
  tieShoe:'idle',chalk:'idle',fixBike:'idle',scoop:'idle',jog:'run',jacks:'up',squat:'idle',pushup:'idle',rope:'idle',yogaT:'up',yogaW:'idle',taichi:'idle',quad:'idle',calf:'idle',puff:'idle',dance2:'dance',dance3:'dance',danceP:'dance',throw:'wave',
  photo:'lift',film:'idlePhone',pose:'idle',mapH:'idle',mapPt:'wave',binoc:'idle',easel:'paintS',sketch:'idle',sweep:'idle',shovel:'idle',wipe:'idle',vendor:'idle',tray:'idle',walkTray:'walk',walkBox:'walk',idleBox:'idle',walkCall:'walkPhone',
  leanW:'idlePockets',smoke:'idle',fish:'idle',skate:'idle',ollie:'idle',hop:'run',pullDog:'idle',carryKid:'up',walkKid:'walk',onShoulders:'sit',sitLook:'sit',sitTilt:'sit',tilt:'idle',curbLook:'curb',grassLook:'sitG',dozeNod:'doze'};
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
  talk:{n:4,dur:1.6,tpl:'AB',f:u=>idleP({aR:[0.55+0.25*sn(u*TAU),0.22,1.15+0.35*sn(u*TAU*2)],aL:[0.15+0.1*sn(u*TAU+1),0.12,0.5],head:[0,0,0.05*sn(u*TAU)]})},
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
/* the layers (2026-11-30, limbs through clothes): legs and trousers under the top and the skirt or coat (in front of it only when the
   knees come at the camera, seated), the skirt over the legs always (it swings from the knees and covers the thighs however they go),
   an arm in front of the body by where its shoulder is (a far shoulder: behind), raised over it as the hand comes forward, never
   dropped behind just for swinging back; a player's hands over the instrument */
function drawBody(J,th,tpl,o){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],B=tpl==='B',T=J.T;
  const hw=(w,d)=>Math.sqrt((w*c)**2+(d*s)**2),kz=Math.max(-0.02,(Z(J.knL)+Z(J.knR))/2-Z(J.pel)-0.22);
  L.push([-0.3,()=>{const q=NP();cap(q,P(add(J.nb,[0,-0.08,0])),0.045,P(add(J.nb,[0,0.06,0])),0.042);part(q,SKN,{sh:0.6});}]);
  /* (round little shoes: a ball at the heel, a bigger one at the toe) */
  const shoe=sd=>{const f=NP();cap(f,P(add(J['an'+sd],[0,-0.018,-0.012])),0.052,P(add(J['toe'+sd],[0,0.008,0])),0.054);part(f,SHO,{sh:0.5});};
  if(B)for(const sd of ['L','R']){const hip=J['hip'+sd],kn=J['kn'+sd],an=J['an'+sd];
    L.push([kz-0.03+0.002*(Z(kn)+Z(an)),()=>{const r=[0.066,0.055,0.048],q=NP();cap(q,P(hip),r[0],P(kn),r[1]);cap(q,P(kn),r[1],P(an),r[2]);part(q,LEG);shoe(sd);}]);}
  else{/* trousers: one outline round the hips and both legs (no seam across the thighs), a line where the near leg crosses the far one */
    const near=Z(J.knL)+Z(J.anL)>=Z(J.knR)+Z(J.anR)?'L':'R',far=near==='L'?'R':'L',r=[0.08,0.066,0.056];
    const legP=(q,sd,k=1)=>{cap(q,P(J['hip'+sd]),r[0]*k,P(J['kn'+sd]),r[1]*k);cap(q,P(J['kn'+sd]),r[1]*k,P(J['an'+sd]),r[2]*k);return q;};
    L.push([kz-0.025,()=>shoe(far)]);L.push([kz-0.005,()=>shoe(near)]);
    L.push([kz-0.01,()=>{const u=NP();cap(u,P(J.hipL),0.08,P(J.hipR),0.08);cap(u,P(J.pel),hw(0.138,0.104),P(J.wa),hw(0.146,0.11));legP(u,'L');legP(u,'R');part(u,LEG);
      const t=NP();cap(t,P(J.hipL),0.078,P(J.hipR),0.078);cap(t,P(J.pel),hw(0.136,0.102),P(J.wa),hw(0.144,0.108));for(const sd of ['L','R'])cap(t,P(J['hip'+sd]),r[0]*0.97,P(mix(J['hip'+sd],J['kn'+sd],0.45)),r[0]*0.93);sub(t,HIP,u);
      const fl=legP(NP(),far);for(const g of G){g.save();g.clip(fl);}inkL(legP(NP(),near),D.ink*2);for(const g of G)g.restore();}]);}
  if(B)L.push([Math.max(0.005,kz+0.005),()=>{const kL=P(J.knL),kR=P(J.knR),pe=P(J.pel),wa=P(add(J.pel,T([0,0.08,0]))),ww=hw(0.148,0.11),hy=Math.min(kL[1],kR[1])+0.02;
    const lo=Math.min(kL[0],kR[0],pe[0]-ww)-0.075,hi=Math.max(kL[0],kR[0],pe[0]+ww)+0.075,q=NP();
    poly(q,[[wa[0]-ww,wa[1]],[wa[0]+ww,wa[1]],[hi,hy+0.01],[(lo+hi)/2,hy-0.015],[lo,hy+0.01]]);part(q,HIP,{sh:1.6});}]);
  /* (2026-11-30: a soft bean, rounder at the tummy than at the shoulders, which round off into the arms) */
  L.push([0,()=>{const q=NP();cap(q,P(J.ch),hw(0.124,0.1),P(J.wa),hw(0.156,0.116));cap(q,P(J.shL),0.06,P(J.shR),0.06);part(q,TOP,{sh:1.5});
    if(c>0.3){const v=NP();poly(v,[P(add(J.nb,T([0.075,0.005,0.045]))),P(add(J.nb,T([-0.075,0.005,0.045]))),P(add(J.nb,T([0,-0.15,0.12])))]);sub(v,LAY,q);
      const e=NP(),a=P(add(J.nb,T([0.07,0.0,0.05]))),b=P(add(J.nb,T([0,-0.15,0.12]))),d=P(add(J.nb,T([-0.07,0.0,0.05])));e.moveTo(a[0],a[1]);e.lineTo(b[0],b[1]);e.lineTo(d[0],d[1]);inkL(e,D.ink*0.8);}}]);
  const IN=o.inst?inst(o.inst,J,P,Z,c,s):[],gk=IN.gk;
  for(const sd of ['L','R']){const sh=J['sh'+sd],el=J['el'+sd],wr=J['wr'+sd],ha=J['ha'+sd],zs=Z(sh),m=(Z(el)+Z(wr))/2-zs;let k=zs+0.06+(m>0?1.2*m:0.35*m);
    if(gk!==undefined&&zs>-0.08)k=Math.max(k,gk+0.02);
    L.push([k,()=>{const q=NP();cap(q,P(sh),0.056,P(el),0.05);cap(q,P(el),0.05,P(wr),0.046);part(q,TOP);
      if(!o.pockets){const h=NP();circ(h,P(add(ha,mul(nrm(sub3(wr,el)),0.006))),0.05);part(h,SKN,{sh:0.5});}/* (round mitten hands) */
      }]);}
  if(o.prop&&o.prop!=='umb'){const h=o.prop==='phone2'?mix(J.haR,J.haL,0.5):J.haR,zk=PROPZ[o.prop];L.push([zk?zk(J,Z,o.u||0):Z(h)+0.09,()=>prop(o.prop,J,P,Z,o.u||0)]);}
  L.push(...IN);if(o.under)L.push([-9,()=>prop(o.under,J,P,Z,0)]);/* (a stool under a seated one) */
  if(o.prop==='umb')L.push([9,()=>umbrella(J,P)]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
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
  broom:(J,Z)=>Z([J.haR[0]*0.5,0.05,0.62])+0.05,shovel:(J,Z)=>Z([0,0.05,0.7])+0.05,map:(J,Z)=>Z(mix(J.haR,J.haL,0.5))+0.1,box:(J,Z)=>Z(mix(J.haR,J.haL,0.5))+0.15};
const LPROP={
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

// ---- heads: ray-cast from ellipsoids (and a top hat's cylinder), shaded by their normals, inked where parts meet; the face drawn on
/* (2026-11-30, cuter: a round skull, wider than it is tall, full cheeks, a button nose, small round ears; the hair and hats, made for
   the old taller skull, are carried onto the new one by OLDH) */
const SKC=[0,0.165,-0.005],SKR=[0.116,0.11,0.108],JWC=[0,0.118,0.018],JWR=[0.094,0.072,0.088];
const OLDH=q=>{const X=1.16,Y=0.917,Zk=0.982,c=[q.c[0]*X,0.165+(q.c[1]-0.175)*Y,(q.c[2]+0.005)*Zk-0.005];return q.t==='c'?{...q,c,r:q.r*1.07,h:q.h*Y}:{...q,c,r:[q.r[0]*X,q.r[1]*Y,q.r[2]*Zk]};};
const HL={crop:[0.55,0.06,-0.55,1.05],buzz:[0.6,0.05,-0.5,1.025],part:[0.42,0.0,-0.6,1.09],bald:null,curly:[0.5,0.05,-0.5,1.13],afro:null,mop:[0.22,-0.05,-0.5,1.12],
  long:[0.48,0.1,-0.25,1.08],bob:[0.42,-0.25,-0.6,1.1],bun:[0.62,0.1,-0.42,1.04],pony:[0.62,0.1,-0.42,1.04],puff:[0.62,0.1,-0.42,1.05],pixie:[0.32,0.0,-0.5,1.07],wavy:[0.45,0.05,-0.2,1.13]};
export const HEADS=[
  {k:'crop',g:'m',blush:1},{k:'crop',g:'m',beard:1},{k:'part',g:'m'},{k:'part',g:'m',glasses:1},{k:'bald',g:'m',stache:1,blush:1},{k:'curly',g:'m',blush:1},{k:'afro',g:'m'},{k:'mop',g:'m',blush:1},{k:'buzz',g:'m',beard:1,glasses:1},
  {k:'long',g:'f',blush:1},{k:'long',g:'f',glasses:1},{k:'bob',g:'f',blush:1},{k:'bun',g:'f'},{k:'pony',g:'f',blush:1},{k:'puff',g:'f',blush:1},{k:'pixie',g:'f'},{k:'wavy',g:'f',blush:1},
  {k:'crop',g:'m',hat:'tuque',blush:1},{k:'crop',g:'m',beard:1,hat:'tuque'},{k:'long',g:'f',hat:'tuque',blush:1},{k:'bob',g:'f',hat:'tuque',blush:1},
  {k:'crop',g:'m',hat:'cap'},{k:'crop',g:'m',beard:1,hat:'cap'},{k:'bob',g:'f',hat:'cap',blush:1},
  {k:'long',g:'f',hat:'beret',blush:1},{k:'bob',g:'f',hat:'beret'},{k:'crop',g:'m',hat:'beret',blush:1},
  {k:'crop',g:'m',hat:'top'},{k:'long',g:'f',hat:'top',blush:1},{k:'crop',g:'m',hat:'phones',blush:1},{k:'long',g:'f',hat:'phones'}];
const E=(c,r,role,g,o)=>({t:'e',c,r,role,g,...(o||{})});
function headPrims(H){const L=[],hl=HL[H.k],sk=H.k==='afro'?0:1;
  const hair=(n,lim)=>{const e=Math.asin(cl(n[1],-1,1)),a=Math.atan2(n[0],n[2]),ca=cs(a),f=lim[0],sd=lim[1],b=lim[2],h=ca>0?f*ca*ca+sd*(1-ca*ca):b*ca*ca+sd*(1-ca*ca);return e>h;};
  const beard=n=>H.beard&&n[1]<-0.12&&n[2]>-0.25;
  L.push(E(SKC,SKR,n=>beard(n)?HAIR:SKN,1));
  L.push(E(JWC,JWR,n=>beard(n)||(H.beard&&n[1]<0.2)?HAIR:SKN,1));
  L.push(E([0,0.114,0.104],[0.014,0.012,0.013],SKN,1,{gs:8}));
  if(H.beard)L.push(E([0,0.097,0.096],[0.034,0.016,0.012],HAIR,1));/* (2026-11-30: a bald head is just round now, no fringe, no lone moustache) */
  const noEars=/^(long|bob|wavy|afro)$/.test(H.k)||H.hat==='phones';
  if(!noEars)for(const s of [-1,1])L.push(E([s*0.114,0.142,-0.005],[0.021,0.027,0.02],SKN,s>0?2:3));
  const n0=L.length;
  if(hl){const k=hl[3];L.push(E([0,SKC[1]+0.01*k,SKC[2]-0.004],[SKR[0]*k,SKR[1]*k*1.02,SKR[2]*k],n=>hair(n,hl)?HAIR:-1,4));}
  if(H.k==='afro')L.push(E([0,0.21,-0.015],[0.155,0.155,0.155],n=>{const a=Math.atan2(n[0],n[2]);return Math.abs(a)<0.95&&n[1]<0.5?-1:HAIR;},4));
  if(H.k==='curly')for(let i=0;i<7;i++){const a=i/7*TAU;L.push(E([cs(a)*0.07,0.27+0.012*sn(a*3),sn(a)*0.07-0.01],[0.04,0.035,0.04],HAIR,4));}
  if(H.k==='long'||H.k==='wavy'){const w=H.k==='wavy'?1.15:1;L.push(E([0,0.06,-0.05],[0.12*w,0.2,0.075*w],HAIR,4));for(const s of [-1,1])L.push(E([s*0.088*w,0.1,0.005],[0.036*w,0.15,0.07],HAIR,4));}
  if(H.k==='bob'){L.push(E([0,0.12,-0.03],[0.128,0.095,0.1],HAIR,4));for(const s of [-1,1])L.push(E([s*0.094,0.12,0.03],[0.032,0.075,0.06],HAIR,4));}
  if(H.k==='mop')L.push(E([0,0.13,-0.05],[0.115,0.1,0.085],HAIR,4));
  if(H.k==='bun')L.push(E([0,0.27,-0.09],[0.055,0.052,0.055],HAIR,4));
  if(H.k==='pony'){L.push(E([0,0.23,-0.125],[0.04,0.045,0.045],HAIR,4));L.push(E([0,0.12,-0.155],[0.035,0.1,0.04],HAIR,4));}
  if(H.k==='puff')L.push(E([0,0.31,-0.04],[0.1,0.08,0.1],HAIR,4));
  if(H.hat==='tuque'){L.push(E([0,0.205,-0.008],[0.113,0.118,0.123],n=>n[1]<-0.08?-1:n[1]<0.22?HAT2:HAT,5));L.push(E([0,0.335,-0.02],[0.04,0.04,0.04],HAT2,6));}
  if(H.hat==='cap'){L.push(E([0,0.2,0],[0.113,0.105,0.122],n=>n[1]<0.12?-1:HAT,5));L.push(E([0,0.218,0.098],[0.088,0.014,0.07],HAT,7));}
  if(H.hat==='beret')L.push(E([0.015,0.272,-0.01],[0.13,0.042,0.13],HAT,5,{rz:-0.2}));
  if(H.hat==='top'){L.push({t:'c',c:[0,0.252,0],r:0.088,h:0.19,role:y=>y<0.035?HAT2:HAT,g:5});L.push(E([0,0.256,0],[0.15,0.012,0.15],HAT,7));}
  if(H.hat==='phones')for(const s of [-1,1])L.push(E([s*0.108,0.17,0],[0.03,0.046,0.046],HAT,s>0?5:7));
  for(let i=n0;i<L.length;i++)if(!(hl&&i===n0))L[i]=OLDH(L[i]);/* (the hair cap is already the new skull's) */
  return L;}
/* one head, one side: rays through every sub-pixel (3 × 3), the nearest surface wins; ink where two parts (or two colours) meet,
   widened to a line; shade where the surface turns from a light up front and to the left */
function drawHead(H,prims,th){const c=D.c,p=D.p,W=Math.max(1,Math.round(c.w*p)),Hh=Math.max(1,Math.round(c.h*p)),ss=3,SW=W*ss,SHh=Hh*ss,N=SW*SHh;
  const rt=[cs(th),0,-sn(th)],dv=[sn(th),0,cs(th)],Lt=nrm(add(add(mul(rt,-0.55),[0,0.7,0]),mul(dv,0.45)));
  const grp=new Int8Array(N).fill(-1),rol=new Int8Array(N),shd=new Uint8Array(N);
  const pr=prims.map(q=>{const cx=dot(q.c,rt),cy=q.c[1],R=q.t==='c'?Math.max(q.r,q.h):Math.max(q.r[0],q.r[1],q.r[2]);return {q,cx,cy,R:R+0.01};});
  for(let j=0;j<SHh;j++){const sy=c.y0+c.h-(j+0.5)/ss/p;for(let i=0;i<SW;i++){const sx=c.x0+(i+0.5)/ss/p;let bt=1e9,bg=-1,br=0,bn=null;
    for(const P of pr){if(Math.abs(sx-P.cx)>P.R||Math.abs(sy-P.cy)>P.R)continue;const q=P.q;
      const ox=rt[0]*sx+dv[0]*2-q.c[0],oy=sy-q.c[1],oz=rt[2]*sx+dv[2]*2-q.c[2];
      if(q.t==='e'){let qx=ox,qy=oy,qz=oz,dx=-dv[0],dy=0,dz=-dv[2];if(q.rz){const cr=cs(-q.rz),sr=sn(-q.rz);let t=qx*cr-qy*sr;qy=qx*sr+qy*cr;qx=t;t=dx*cr-dy*sr;dy=dx*sr+dy*cr;dx=t;}
        qx/=q.r[0];qy/=q.r[1];qz/=q.r[2];dx/=q.r[0];dy/=q.r[1];dz/=q.r[2];const a=dx*dx+dy*dy+dz*dz,b=2*(qx*dx+qy*dy+qz*dz),cc=qx*qx+qy*qy+qz*qz-1,ds=b*b-4*a*cc;if(ds<0)continue;
        const t=(-b-Math.sqrt(ds))/(2*a);if(t>=bt)continue;const n=[qx+t*dx,qy+t*dy,qz+t*dz],r=typeof q.role==='function'?q.role(n):q.role;if(r<0)continue;
        let nw=[n[0]/q.r[0],n[1]/q.r[1],n[2]/q.r[2]];if(q.rz){const cr=cs(q.rz),sr=sn(q.rz);nw=[nw[0]*cr-nw[1]*sr,nw[0]*sr+nw[1]*cr,nw[2]];}
        bt=t;bg=q.gs?(Math.abs(cs(th))>0.7?q.g:q.gs):q.g;br=r;bn=nw;}
      else{const dx=-dv[0],dz=-dv[2],a=dx*dx+dz*dz,b=2*(ox*dx+oz*dz),cc=ox*ox+oz*oz-q.r*q.r,ds=b*b-4*a*cc;if(ds<0||oy<0||oy>q.h)continue;const t=(-b-Math.sqrt(ds))/(2*a);if(t>=bt)continue;
        bt=t;bg=q.g;br=typeof q.role==='function'?q.role(oy):q.role;bn=[ox+t*dx,0,oz+t*dz];}}
    const k=j*SW+i;if(bg>=0){grp[k]=bg;rol[k]=br;shd[k]=dot(nrm(bn),Lt)<-0.08?1:0;}}}
  // ink: both sides of every change, widened
  const ed=new Uint8Array(N),rr=2;
  for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){const k=j*SW+i;if(i+1<SW){const k2=k+1;if(grp[k]!==grp[k2]||(grp[k]>=0&&rol[k]!==rol[k2])){ed[k]=ed[k2]=1;}}if(j+1<SHh){const k2=k+SW;if(grp[k]!==grp[k2]||(grp[k]>=0&&rol[k]!==rol[k2])){ed[k]=ed[k2]=1;}}}
  const e2=new Uint8Array(N);for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){if(!ed[j*SW+i])continue;for(let d=-rr;d<=rr;d++){const ii=i+d;if(ii>=0&&ii<SW)e2[j*SW+ii]=1;}}
  ed.fill(0);for(let j=0;j<SHh;j++)for(let i=0;i<SW;i++){if(!e2[j*SW+i])continue;for(let d=-rr;d<=rr;d++){const jj=j+d;if(jj>=0&&jj<SHh)ed[jj*SW+i]=1;}}
  const imgs=G.map(g=>g.createImageData(W,Hh)),A=imgs[0].data,B=imgs[1].data,C=imgs[2].data,w=new Float32Array(8);
  for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){w.fill(0);let cov=0;for(let b=0;b<ss;b++)for(let a=0;a<ss;a++){const k=(y*ss+b)*SW+x*ss+a;if(ed[k]){w[6]++;cov++;}else if(grp[k]>=0){w[rol[k]]++;if(shd[k])w[7]++;cov++;}}
    if(!cov)continue;const o=(y*W+x)*4,al=cov/(ss*ss)*255,f=255/cov;A[o]=w[0]*f;A[o+1]=w[1]*f;A[o+2]=w[2]*f;B[o]=w[3]*f;B[o+1]=w[4]*f;B[o+2]=w[5]*f;C[o]=w[6]*f;C[o+1]=w[7]*f;A[o+3]=B[o+3]=C[o+3]=al;}
  G.forEach((g,k)=>g.putImageData(imgs[k],D.x,D.y));
  face(H,th,rt,dv);}
/* the face over it (2026-11-30, cuter): dot eyes set low and wide, each with a tiny highlight, a button nose, a small smile, rosy
   cheeks on some (the head's role 5: the shader turns it pink); glasses round; the headphones' band */
const fz=(x,y)=>{const a=1-(x/SKR[0])**2-((y-SKC[1])/SKR[1])**2,b=1-(x/JWR[0])**2-((y-JWC[1])/JWR[1])**2;return Math.max(a>0?SKC[2]+SKR[2]*Math.sqrt(a):-1,b>0?JWC[2]+JWR[2]*Math.sqrt(b):-1);};
function face(H,th,rt,dv){const P=p=>[dot(p,rt),p[1]],S=(x,y,d=0.002)=>[x,y,fz(x,y)+d],fc=p=>{const n=nrm([(p[0]-SKC[0])/SKR[0]**2,(p[1]-SKC[1])/SKR[1]**2,(p[2]-SKC[2])/SKR[2]**2]);return dot(n,dv);};
  const ink=D.ink*0.62;
  for(const s of [-1,1]){const e=S(s*0.047,0.137),f=fc(e);if(f<0.2)continue;const k=cl(f,0.4,1),a=P(e),q=NP();ell(q,a,0.0165*k,0.021);inkF(q);
    const h=NP();circ(h,[a[0]-0.005*k,a[1]+0.007],0.0062);fillR(h,WHT);
    if(H.glasses){const g=NP();ell(g,[a[0],a[1]+0.002],0.03*k,0.027);inkL(g,ink*1.1);}
    if(H.blush){const c=S(s*0.074,0.106);if(fc(c)>0.3){const b=NP();ell(b,P(c),0.019*cl(fc(c),0.4,1),0.0115);sub(b,LAY);}}}
  if(H.glasses&&fc(S(0,0.14))>0.3){const g=NP(),a=P(S(0.018,0.139)),b=P(S(-0.018,0.139));g.moveTo(a[0],a[1]);g.quadraticCurveTo((a[0]+b[0])/2,a[1]+0.006,b[0],b[1]);inkL(g,ink);}
  if(cs(th)>0.7){const n=NP(),a=P(S(-0.008,0.113,0.012)),b=P(S(0.008,0.113,0.012));n.moveTo(a[0],a[1]);n.quadraticCurveTo((a[0]+b[0])/2,a[1]-0.007,b[0],b[1]);inkL(n,ink*0.9);}
  {const m=[S(-0.021,0.09),S(0,0.08),S(0.021,0.09)].filter(p=>fc(p)>0.12).map(P);if(m.length===3){const q=NP();q.moveTo(m[0][0],m[0][1]);q.quadraticCurveTo(m[1][0],m[1][1]-0.008,m[2][0],m[2][1]);inkL(q,ink*1.1);}
    else if(m.length===2&&fc(S(0,0.08))>0.12){const q=NP();q.moveTo(m[0][0],m[0][1]);q.quadraticCurveTo((m[0][0]+m[1][0])/2,Math.min(m[0][1],m[1][1])-0.004,m[1][0],m[1][1]);inkL(q,ink*1.1);}}
  if(H.hat==='phones'){const q=NP();let pv=null;for(let i=0;i<=10;i++){const a=i/10*PI,pt=P([cs(a)*0.13,0.16+sn(a)*0.135,0]);if(pv)cap(q,pv,0.012,pt,0.012);pv=pt;}part(q,HAT,{sh:0});}}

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
const eyeHi=(c,r)=>{const h=NP();circ(h,[c[0]-r*0.32,c[1]+r*0.34],Math.max(r*0.36,0.0035));fillR(h,A_E);};
function gaitPaws(u,A,lift,ph){return ph.map(f=>{const p=(u+f)*TAU;return [0,lift*Math.max(0,cs(p)),A*sn(p)];});}
const WALK4=[0,0.5,0.75,0.25],TROT=[0,0.5,0.5,0],GALL=[0,0.1,0.55,0.65];
function drawQuad(J,th,sp,o){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],lr=sp.lr;
  for(const l of J.legs){L.push([Z(l.k)*0.8+(l.fr?0.001:0),()=>{const q=NP();cap(q,P(l.at),lr*1.5,P(l.k),lr*1.05);cap(q,P(l.k),lr,P(l.p),lr*0.8);part(q,A_C,{sh:0.6});
    if(sp.sock){const t=NP();cap(t,P(mix(l.k,l.p,0.45)),lr*0.95,P(l.p),lr*0.8);sub(t,A_B,q);}
    const f=NP();if(sp.hoof){cap(f,P(add(l.p,[0,0.02,0])),lr*0.95,P(add(l.p,[0,-0.02,0.01])),lr*1.0);part(f,A_F,{sh:0});}else{cap(f,P(add(l.p,[0,0,-0.01])),lr*0.9,P(add(l.p,[0,-0.005,lr*1.4])),lr*0.85);part(f,sp.sock?A_B:A_C,{sh:0});}}]);}
  L.push([Z(mix(J.tail[0],J.tail[J.tail.length-1],0.5))*0.9,()=>{const q=NP();for(let i=0;i<J.tail.length-1;i++){const r0=sp.tr*(sp.bushy?1+i*0.5:1-i*0.18),r1=sp.tr*(sp.bushy?1.4+i*0.5:1-(i+1)*0.2);cap(q,P(J.tail[i]),Math.max(0.004,r0),P(J.tail[i+1]),Math.max(0.003,r1));}part(q,sp.tailR??A_C,{sh:0.6});
    if(sp.ring){for(let i=1;i<J.tail.length;i++){const r=NP();circ(r,P(J.tail[i]),sp.tr*1.1);sub(r,A_D,q);}}}]);
  L.push([0,()=>{const q=NP();cap(q,P(J.hip),sp.rH,P(J.sh),sp.rS);part(q,A_C,{sh:1.6});
    if(sp.belly){const b=NP();cap(b,P(add(J.hip,[0,-sp.rH*0.62,0.02])),sp.rH*0.62,P(add(J.sh,[0,-sp.rS*0.55,0])),sp.rS*0.7);sub(b,A_B,q);}
    if(sp.saddle){const b=NP();cap(b,P(add(J.hip,[0,sp.rH*0.7,0])),sp.rH*0.6,P(add(J.sh,[0,sp.rS*0.6,-0.04])),sp.rS*0.5);sub(b,A_D,q);}}]);
  const hz=Z(J.head);
  L.push([hz*0.9+0.01,()=>{const q=NP();cap(q,P(J.nb),sp.rS*0.62,P(J.head),sp.hs*0.75);part(q,A_C,{sh:1});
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
        if(sp.glow){part(q2,A_E,{sh:0,ink:D.ink*0.6});const pu=NP();ell(pu,c2,er*0.42,er*0.7);inkF(pu);}else inkF(q2);eyeHi(c2,er);}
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
  L.push([Z(J.head)+0.01,()=>{const q=NP();cap(q,P(J.B),sp.br*0.5,P(J.head),sp.hr*0.8);circ(q,P(J.head),sp.hr);part(q,sp.headR??A_C,{sh:0.8});
    if(sp.neckR!==undefined){const b=NP();cap(b,P(J.B),sp.br*0.5,P(mix(J.B,J.head,0.6)),sp.hr*0.7);sub(b,sp.neckR,q);}
    const bq=NP(),bd=nrm(sub3(J.beak,J.head));poly(bq,[P(add(J.head,add(mul(bd,sp.hr*0.7),[0,sp.bkW,0]))),P(add(J.head,add(mul(bd,sp.hr*0.7),[0,-sp.bkW,0]))),P(J.beak)]);if(sp.bkW>0.012){}part(bq,sp.beakR??A_F,{sh:0,ink:D.ink*0.6});
    for(const e of [-1,1]){const ep=add(J.head,[e*sp.hr*0.6,sp.hr*0.18,sp.hr*0.5]);if(Z(nrm(sub3(ep,J.head)))<-0.1)continue;const q2=NP(),c2=P(ep);circ(q2,c2,sp.hr*0.27);inkF(q2);eyeHi(c2,sp.hr*0.27);}}]);
  L.sort((a,b)=>a[0]-b[0]);for(const e of L)e[1]();}
/* the monkeys and the bunnies of the events: little sitters */
function drawMonkey(o,th){const c=cs(th),s=sn(th),P=p=>[p[0]*c-p[2]*s,p[1]],Z=p=>p[0]*s+p[2]*c,L=[],k=o.k||1;
  const hip=o.hip||[0,0.08*k,0],ch=o.ch||add(hip,[0,0.2*k,0.02]),hd=o.hd||add(ch,[0,0.14*k,0.03]);
  const lim=(a,b,cc,r)=>{const q=NP();cap(q,P(a),r,P(b),r*0.9);cap(q,P(b),r*0.9,P(cc),r*0.8);part(q,A_C,{sh:0.6});const h=NP();circ(h,P(cc),r*1.1);part(h,A_X,{sh:0});};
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
const HCELL={A:{},B:{}};let HTRK=null,HHY=null,HHR=null;const HK={clips:{}};
const VIEWS=[0,PI/4,PI/2,PI*3/4,PI];
function buildHumans(){const CL=humanClips(),frames=[];let s=0;
  /* frame data first (tracks, head turn and roll), then the cells */
  const plan=[];for(const k in CL){const c=CL[k];if(c.alias)continue;const n=c.n,J=[];for(let f=0;f<n;f++)J.push(joints(c.f(f/n)));
    if(c.inst){const m=key=>J.reduce((a,j)=>add(a,mul(j[key],1/J.length)),[0,0,0]),gR=m('haR'),gL=m('haL');for(const j of J){j.gR=gR;j.gL=gL;}}/* (where the instrument hangs) */
    plan.push([k,c,J]);}
  for(const k in CL){const c=CL[k],src=c.alias?plan.find(p=>p[0]===c.alias):plan.find(p=>p[0]===k);if(!src)continue;const n=c.n||src[2].length,Js=src[2];
    HK.clips[k]={s,n,fps:n/(c.dur||CL[src[0]].dur),dur:c.dur||CL[src[0]].dur,src:src[0]};
    for(let f=0;f<n;f++){const J=Js[Math.floor(f/n*Js.length)],hd=c.head?c.head(f/n):null;frames.push({J,hy:hd?hd[1]:J.hy,hr:hd?hd[2]:J.hr});}s+=n;}
  HTRK=new Float32Array(s*9*3);HHY=new Float32Array(s);HHR=new Float32Array(s);
  frames.forEach((F,i)=>{TRK_H(F.J).forEach((p,k)=>HTRK.set(p,(i*9+k)*3));HHY[i]=F.hy;HHR[i]=F.hr;});
  /* cells: each clip's own (not the aliases'), each body, each instrument it's played with, five sides */
  for(const [k,c,Js] of plan){const tps=c.tpl.split(''),insts=c.inst||[''];
    /* the boxes (2026-11-30: each side its own, and each frame its own when nothing is held, so the atlas holds more frames): round the
       body's points, with room for the instrument, umbrella or bag */
    let y1=0,y0=0;for(const J of Js)for(const key in J){const p=J[key];if(!Array.isArray(p)||key==='head'||key==='top'||key==='mid'||key==='pel')continue;y1=Math.max(y1,p[1]);y0=Math.min(y0,p[1]);}
    const held=!!(c.inst&&c.inst[0])||(!!c.prop&&c.prop!=='umb'),mx=held?0.2+(c.inst&&c.inst[0]?(/ubass|bass|hofner|gtr/.test(c.inst[0])?0.45:0.28):0)+(c.prop==='bag'?0.12:0):0.17;
    const top=c.prop==='umb'?2.3:Math.max(y1+0.14,(c.inst||[''])[0]==='ubass'?1.95:0)+(c.inst&&c.inst[0]?0.12:0),yb=Math.min(-0.04,y0-0.08);
    if(c.pts)for(const J of Js)for(const p of c.pts(J))y1=Math.max(y1,p[1]);/* (a big thing held: a fishing rod, a bike, an easel) */
    const xr=(J,th)=>{const C=cs(th),S=sn(th);let lo=1e9,hi=-1e9;for(const key in J){const p=J[key];if(!Array.isArray(p)||key==='head'||key==='top'||key==='mid')continue;const x=p[0]*C-p[2]*S;lo=Math.min(lo,x);hi=Math.max(hi,x);}
      if(c.pts)for(const p of c.pts(J)){const x=p[0]*C-p[2]*S;lo=Math.min(lo,x);hi=Math.max(hi,x);}
      if(c.prop==='umb'){const x=(J.haR[0]*C-J.haR[2]*S)*0.6;lo=Math.min(lo,x-0.42);hi=Math.max(hi,x+0.42);}/* (the canopy, round the shaft's top) */return [lo,hi];};
    const boxes=VIEWS.map(th=>{let lo=1e9,hi=-1e9;const per=Js.map(J=>{const r=xr(J,th);lo=Math.min(lo,r[0]);hi=Math.max(hi,r[1]);return r;});
      return per.map(r=>{const [a,b]=held?[lo,hi]:r;return [a-mx,yb,b-a+2*mx,top-yb];});});
    for(const tp of tps)for(const ins of insts){const key=k+(ins?':'+ins:''),cells=new Int32Array(Js.length*5);HCELL[tp][key]={n:Js.length,cells};
      Js.forEach((J,f)=>VIEWS.forEach((th,v)=>{const C=cs(th),S=sn(th);cells[f*5+v]=cell(boxes[v][f],72,()=>drawBody(J,th,tp,{prop:c.prop,pockets:c.pockets,inst:ins||null,u:f/Js.length,under:c.under}),{nx:J.nb[0]*C-J.nb[2]*S,ny:J.nb[1]});}));}}
  /* the heads, five sides each */
  HK.heads=HEADS.map(H=>{const pr=headPrims(H),box=[-0.21,-0.16,0.42,H.hat==='top'?0.6:H.k==='afro'||H.k==='puff'?0.53:0.5];return VIEWS.map(th=>cell(box,190,()=>drawHead(H,pr,th)));});}
const HUMANH={man:1.79,suit:1.8,woman:1.67,casual:1.65,dress:1.66,hoodie:1.76,business:1.8,casual2:1.75,punk:1.7,worker:1.78,womanA:1.68,womanB:1.68};
const FEM=new Set(['woman','casual','dress','womanA','womanB']);
function humanKit(name){const ks=HUMANH[name]/1.79;return {name,flat:1,human:1,spec:{h:HUMANH[name],flat:1},clips:HK.clips,tn:9,trk:HTRK,hr:0.118*ks,ks,stride:GAIT.walk.S/GAIT.walk.d*ks,runStride:GAIT.run.S/GAIT.run.d/0.62*ks,nf:HTRK.length/27,fem:FEM.has(name)};}

// ================================================================ the set: one instanced draw for every figure in town
/* per instance: where (x, y, z, scale), the lean and build (tilt, width, the head's roll, flags), the body's cell and quad, the head's
   cell, quad and anchor, and the palette (six body colours, three for the head) */
export {FLATU};/* (2026-11-30: kept in core.js, where each pair sets them) */
/* uMode: x fill (0 their colours, 1 all white, 2 all black), y how much the scene lights them (1, or 0 flat), w the rim over the ink too (1); uInk
   the outline; uRim: colour and strength of the rim light the scene's lamps cast round their edges; uShd: the shade's tint */
const VS_PARS=`attribute vec4 iP,iX,iB,iBq,iH,iHq,iHa;attribute vec3 iC0,iC1,iC2;varying vec2 vUv;varying float vQ,vFl,vRimU;varying vec3 vC0,vC1,vC2;`;
const VS_POS=`vec3 toC=cameraPosition-iP.xyz;vec2 hz=toC.xz;float hl=length(hz);hz=hl>1e-4?hz/hl:vec2(0.,1.);vec3 Rt=vec3(hz.y,0.,-hz.x);
bool hd=position.z>0.5;vec4 rq=hd?iH:iB;vec2 lc;
if(hd){lc=iHq.xy+position.xy*iHq.zw;float c=cos(iHa.z),s=sin(iHa.z);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c)+iHa.xy;}
else{lc=iBq.xy+position.xy*iBq.zw;lc.x*=iX.y;float c=cos(iX.x),s=sin(iX.x);lc=vec2(lc.x*c+lc.y*s,-lc.x*s+lc.y*c);}
vec3 transformed=iP.xyz+(Rt*lc.x+vec3(0.,lc.y,0.))*iP.w+vec3(hz.x,0.,hz.y)*(hd?0.05:0.0)*iP.w;
vUv=rq.xy+vec2(position.x,1.0-position.y)*rq.zw;float qw=hd?iHq.z:iBq.z*iX.y;vRimU=sign(rq.z)*min(0.03*abs(rq.z)/max(qw,1e-3),2.5/${AW}.0);
vQ=hd?1.:0.;vFl=iX.w;vC0=iC0;vC1=iC1;vC2=iC2;`;
const FS_PARS=`uniform sampler2D tA0,tA1;uniform vec4 uMode,uRim;uniform vec3 uInk,uShd;varying vec2 vUv;varying float vQ,vFl,vRimU;varying vec3 vC0,vC1,vC2;
vec3 unpk(float c){vec3 s=vec3(floor(c/65536.0),mod(floor(c/256.0),256.0),mod(c,256.0))/255.0;return pow(s,vec3(2.2));}
float covAt(vec2 uv){vec4 a=texture2D(tA0,uv),b=texture2D(tA1,uv);return dot(a,vec4(1.))+b.x+b.y+b.z;}`;
/* the colour: the roles' weights sharpened as the picture is enlarged (they meet in a crisp line however close), blended as it shrinks */
const FS_COL=`vec4 ta=texture2D(tA0,vUv),tb=texture2D(tA1,vUv);float cov=dot(ta,vec4(1.))+tb.x+tb.y+tb.z;if(cov<0.5)discard;
#ifdef F2_MASK
if(mod(floor(vFl/2.0),2.0)>0.5)discard;
#else
vec2 fw2=fwidth(vUv)*${AW}.0;float fp=max(fw2.x,fw2.y),kk=mix(16.0,1.0,smoothstep(0.3,1.8,fp));
vec4 qa=pow(ta/cov,vec4(kk));vec3 qb=pow(tb.xyz/cov,vec3(kk));float qs=dot(qa,vec4(1.))+qb.x+qb.y+qb.z+1e-6;
vec3 P0=unpk(vC0.x),P1,P2,P3,P4,P5=unpk(vC1.z);
if(vQ<0.5){P1=unpk(vC0.y);P2=unpk(vC0.z);P3=unpk(vC1.x);P4=unpk(vC1.y);}else{P1=unpk(vC2.x);P2=unpk(vC2.y);P3=unpk(vC2.z);P4=vec3(0.93,0.91,0.87);P5=mix(P0,vec3(0.86,0.24,0.26),0.42);}
vec3 fcol=(qa.x*P0+qa.y*P1+qa.z*P2+qa.w*P3+qb.x*P4+qb.y*P5)/max(qs-qb.z,1e-6);float mInk=qb.z/qs,m5=qb.y/qs;
float shd=clamp((tb.w/cov-0.5)*mix(7.0,1.0,smoothstep(0.7,1.8,fp))+0.5,0.,1.);fcol*=mix(vec3(1.),uShd,shd);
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
outgoingLight=mix(outgoingLight,uInk,mInk);
if(mod(vFl,2.0)>0.5)outgoingLight+=P5*m5*1.4;
{float cR=covAt(vUv+vec2(vRimU,0.)),cL=covAt(vUv-vec2(vRimU,0.));outgoingLight+=min((rimR*clamp(1.-cR,0.,1.)+rimL*clamp(1.-cL,0.,1.))*uRim.rgb*uRim.w*mix(1.0-mInk,1.0,uMode.w),vec3(1.5));}
`;
const FVH=(s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;})(VS_POS+FS_COL+FS_OUT+FS_RIM);
function flatMat(T,mask){const m=mask?new THREE.MeshBasicMaterial({color:0xffffff,fog:false,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  if(mask)m.defines={F2_MASK:''};
  m.onBeforeCompile=sh=>{sh.uniforms.tA0={value:T[0]};sh.uniforms.tA1={value:T[1]};Object.assign(sh.uniforms,FLATU);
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
    this.A={iP:ia(4),iX:ia(4),iB:ia(4),iBq:ia(4),iH:ia(4),iHq:ia(4),iHa:ia(4),iC0:ia(3),iC1:ia(3),iC2:ia(3)};for(const k in this.A)g.setAttribute(k,this.A[k]);
    g.instanceCount=0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e9);this.g=g;this.n=0;this.own=[];this.dirty=false;
    this.mesh=new THREE.Mesh(g,flatMat(T,false));this.mesh.frustumCulled=false;this.mesh.visible=false;this.mesh.name='flat-people';
    this.grp=new THREE.Group();this.grp.add(this.mesh);scene.add(this.grp);
    /* the figure mask (the outlined, flat-white looks): drawn again with a white stand-in, in that pass only (as people.js's herds) */
    this.maskMat=flatMat(T,true);const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));pg.setDrawRange(0,0);
    this.proxy=new THREE.Mesh(pg,new THREE.MeshBasicMaterial());this.proxy.frustumCulled=false;const me=this.mesh;
    this.proxy.onBeforeRender=(r,s,cam)=>{if(!s.overrideMaterial||!this.n||!me.visible)return;me.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,me.matrixWorld);me.normalMatrix.getNormalMatrix(me.modelViewMatrix);r.renderBufferDirect(cam,s,me.geometry,this.maskMat,me,null);};
    this.proxy.layers.set(1);this.grp.add(this.proxy);}
  alloc(o){if(this.n>=CAP)return -1;const i=this.n++;this.own[i]=o;this.g.instanceCount=this.n;this.mesh.visible=true;return i;}
  free(i){const l=--this.n;if(i!==l){const o=this.own[l];this.own[i]=o;o.slot=i;for(const k in this.A){const a=this.A[k],s=a.itemSize;a.array.copyWithin(i*s,l*s,l*s+s);}}this.own[l]=null;this.g.instanceCount=this.n;this.mesh.visible=this.n>0;this.dirty=true;}
  flush(){if(!this.dirty)return;this.dirty=false;for(const k in this.A){const a=this.A[k];a.clearUpdateRanges();a.addUpdateRange(0,Math.max(1,this.n)*a.itemSize);a.needsUpdate=true;}}}
export let FSET=null;

// ---------------------------------------------------------------- per body: its look (body, head, palette), placing it each frame
const hh=v=>{let x=(v|0)^0x9e3779b9;x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return ((x^(x>>>16))>>>0)/4294967296;};
const CAPC=[0x5e5a52,0x4a4038,0x6a6458,0x3a3e48,0x7a6a52],BERC=[0x22222a,0x6a2230,0x2e3448,0xa0784e,0x3a2a2a],TIGHT=[0x2a2628,0x3a3440,0x5a4a44];
function pickHead(b,fem,r){const hat=b.hat?'top':b.beret?'beret':b.phones?'phones':b.cap===1?'tuque':b.cap===2?'cap':b.cap===3?'beret':null;
  const L=HEADS.map((H,i)=>[H,i]).filter(([H])=>(H.hat||null)===hat);let C=L.filter(([H])=>H.g===(fem?'f':'m'));if(!C.length)C=L;
  if(fem&&!hat&&b.hair){const want=b.hair===4?'bob':b.hair===5?'bun':'pony';const w=C.find(([H])=>H.k===want);if(w&&r<0.8)return w[1];}
  return C[Math.floor(r*C.length)%C.length][1];}
function humanLook(b,K){const L=b.look,a=L.a,bb=L.b,seed=(a[0]*7)^(a[2]*13)^(bb[1]*31)^Math.round(b.s*1e4),r1=hh(seed),r2=hh(seed+1),r3=hh(seed+2),fem=K.fem;
  let tpl='A',hip=bb[1],leg=bb[1],top=a[2];
  if(!b.inst){if(b.kit==='dress'){tpl='B';hip=a[2];leg=r2<0.5?a[0]:TIGHT[Math.floor(r3*3)];}
    else if(fem&&r1<0.3){tpl='B';leg=r2<0.5?a[0]:TIGHT[Math.floor(r3*3)];}
    else if(!fem&&r1<0.12&&b.kit!=='suit'){tpl='B';hip=a[2];}}
  const head=pickHead(b,fem,r2),H=HEADS[head],hat=H.hat==='top'?0x1c1a1e:H.hat==='phones'?0x202024:H.hat==='tuque'?bb[0]:H.hat==='cap'?CAPC[(a[2]>>5)%5]:H.hat==='beret'?(b.beret?0x9a1a2a:BERC[(a[2]>>5)%5]):0,hat2=H.hat==='top'?0x6a1418:H.hat==='tuque'?0xe8e2d6:hat;
  const lay=b.inst&&INSTC[b.inst]?INSTC[b.inst]:bb[0];
  const kid=b.s<0.8;/* (a child: a head bigger still, a rounder build) */
  return {tpl,head,hs:kid?1.2:1,ws:kid?1.1:0.92+r3*0.22,pal:[a[0],top,hip,leg,bb[2],lay],hp:[a[1],hat,hat2],inst:b.inst};}
/* the clip's cells for this body: its own, else the other body's, else the nearest cousin's (people.js's fallbacks) */
const ANYV={};function humanCells(fl,c){const tp=HCELL[fl.tpl],i=fl.inst;let r=(i&&tp[c+':'+i])||tp[c]||(fl.tpl==='B'&&tp[c.replace(/(Cup|Phone|Leash|Bag|Pockets)$/,'')])||(i&&HCELL.A[c+':'+i])||HCELL.A[c];
  if(!r){if(!(c in ANYV)){const k=Object.keys(HCELL.A).find(k=>k.startsWith(c+':'));ANYV[c]=k?HCELL.A[k]:null;}r=ANYV[c];}return r;}
const _fb=[0,0];let FALL=null;
function frameOf(K,c,t){let q=K.clips[c],k=c;while(!q&&k){k=FALL[k];q=k&&K.clips[k];}if(!q){q=K.clips.idle||K.clips.still;k=q===K.clips.idle?'idle':'still';}let f=Math.floor(t*q.fps)%q.n;if(f<0)f+=q.n;return [q,f,q.src||k];}
const _cam=new THREE.Vector3();
export function flatPut(b,x,y,z,yaw,pitch,roll){const S=FSET,i=b.slot,K=b.h.kit,fl=b.fl,A=S.A,s=b.s*(K.ks||1);
  const cp=camera.position,dx=cp.x-x,dz=cp.z-z,cy=cs(yaw),sy=sn(yaw),lx=dx*cy-dz*sy,fz=dx*sy+dz*cy,phi=Math.atan2(lx,fz);
  const [q,f,src]=frameOf(K,b.c,b.t);let cells=null,ci=-1,hy=0,hr=0;
  if(K.human){cells=humanCells(fl,src);hy=HHY[q.s+f];hr=HHR[q.s+f];}else cells=K.cells[src]||K.cells.idle||K.cells.still;
  if(!cells)return;let fr=Math.floor(f*cells.n/q.n);if(K.flapN&&b.fa!==undefined)fr=cl(Math.round((b.fa+1)/2*(cells.n-1)),0,cells.n-1);
  /* the side drawn, with a little hysteresis (2026-11-30): a figure turning near the line between two sides, or facing almost straight
     at the camera (where the mirror flips), no longer flickers between them */
  const av=Math.abs(phi)/(PI/4);let v=Math.min(4,Math.round(av)),mir=phi<0;if(b._v!==undefined&&Math.abs(av-b._v)<0.62)v=b._v;b._v=v;if((v===0||v===4)&&b._m!==undefined)mir=b._m;b._m=mir;ci=cells.cells[fr*5+v];const C=CELLS[ci];
  /* the lean: the body's own up (pitch and roll, YXZ as people.js's), seen from here */
  let tilt=0;if(pitch||roll){const sr=sn(roll),cr=cs(roll),sp=sn(pitch),cpp=cs(pitch),ux=-sr*cy+cr*sp*sy,uy=cr*cpp,uz=sr*sy+cr*sp*cy,dl=Math.hypot(dx,dz)||1;tilt=Math.atan2((ux*dz-uz*dx)/dl,uy);}
  const P=A.iP.array,X=A.iX.array,Bq=A.iBq.array,Bu=A.iB.array,o=i*4;P[o]=x;P[o+1]=y;P[o+2]=z;P[o+3]=s;
  X[o]=tilt;X[o+1]=fl.ws||1;X[o+3]=fl.flags||0;
  if(mir){Bu[o]=C.u0+C.du;Bu[o+2]=-C.du;Bq[o]=-(C.x0+C.w);}else{Bu[o]=C.u0;Bu[o+2]=C.du;Bq[o]=C.x0;}Bu[o+1]=C.v0;Bu[o+3]=C.dv;Bq[o+1]=C.y0;Bq[o+2]=C.w;Bq[o+3]=C.h;
  const Hu=A.iH.array,Hq=A.iHq.array,Ha=A.iHa.array;
  if(K.human&&fl.head>=0){const ph=phi-hy,ah=Math.abs(ph)/(PI/4);let vh=Math.min(4,Math.round(ah)),mh=ph<0;if(b._vh!==undefined&&Math.abs(ah-b._vh)<0.62)vh=b._vh;b._vh=vh;if((vh===0||vh===4)&&b._mh!==undefined)mh=b._mh;b._mh=mh;const HC=CELLS[HK.heads[fl.head][vh]];
    const hs=HS*(fl.hs||1);if(mh){Hu[o]=HC.u0+HC.du;Hu[o+2]=-HC.du;Hq[o]=-(HC.x0+HC.w)*hs;}else{Hu[o]=HC.u0;Hu[o+2]=HC.du;Hq[o]=HC.x0*hs;}Hu[o+1]=HC.v0;Hu[o+3]=HC.dv;Hq[o+1]=HC.y0*hs;Hq[o+2]=HC.w*hs;Hq[o+3]=HC.h*hs;
    const ax=(mir?-C.nx:C.nx)*(fl.ws||1),ay=C.ny,ct=cs(tilt),st=sn(tilt);Ha[o]=ax*ct+ay*st;Ha[o+1]=-ax*st+ay*ct;Ha[o+2]=tilt+(mir?-hr:hr);Ha[o+3]=0;}
  else{Hq[o+2]=0;Hq[o+3]=0;}
  if(!b._pd){const c0=A.iC0.array,c1=A.iC1.array,c2=A.iC2.array,p=fl.pal,h=fl.hp||[0,0,0],k=i*3;c0[k]=p[0];c0[k+1]=p[1];c0[k+2]=p[2];c1[k]=p[3];c1[k+1]=p[4];c1[k+2]=p[5];c2[k]=h[0];c2[k+1]=h[1];c2[k+2]=h[2];b._pd=1;}
  b._q=q;b._f=f;S.dirty=true;}
export function flatAlloc(b){if(!FSET)return -1;const K=FKITS[b.kit];if(!K)return -1;if(!b.fl)b.fl=K.human?humanLook(b,K):K.look(b);if(b.set)b.fl.flags=(b.fl.flags||0)|2;
  const i=FSET.alloc(b);b._pd=0;return i;}
export function flatFree(b){FSET.free(b.slot);}
/* (npclife.js) a body's look made now: trousers only (o.noB: the small acts are drawn on that body alone), the thing in hand's colour (o.lay) */
export function flatLook(b,o={}){const K=FKITS[b.kit];if(!K||!K.human)return null;if(!b.fl)b.fl=humanLook(b,K);const fl=b.fl;
  if(o.noB&&fl.tpl==='B'){fl.tpl='A';fl.pal[2]=fl.pal[3]=b.look.b[1];}if(o.lay!==undefined)fl.pal[5]=o.lay;b._pd=0;return fl;}
/* can this body show clip c in its own clothes (a skirt drawn only for the clips that have one)? */
export function flatHas(b,c){const q=HK.clips[c];if(!q)return false;return !b.fl||b.fl.tpl!=='B'||!!HCELL.B[q.src];}
/* a tracked point (a hand, the head) in the world: the frame on show, turned and scaled as the figure stands */
const _m=new THREE.Matrix4(),_e=new THREE.Euler(),_s=new THREE.Vector3(),_p=new THREE.Vector3();
export function flatTrack(b,k,out){const K=b.h.kit,q=b._q||frameOf(K,b.c,b.t)[0],f=b._f||0,T=K.trk,tn=K.tn,s=b.s*(K.ks||1);if(!tn||k>=tn)return out.set(b.px,b.py,b.pz);const o=((q.s+f)*tn+k)*3;
  _m.makeRotationFromEuler(_e.set(b.pp||0,b.yaw,b.pr||0,'YXZ')).scale(_s.set(s,s,s)).setPosition(b.px,b.py,b.pz);return out.set(T[o],T[o+1],T[o+2]).applyMatrix4(_m);}
export function flatFlush(){if(FSET)FSET.flush();}

// ---------------------------------------------------------------- build: once, after the world is up
let BUILD=null;
export function buildFlat(arm,ikt,fall){if(BUILD)return BUILD;ARM=arm;IKT=ikt;FALL=fall;
  return BUILD=(async()=>{const t0=performance.now();try{
    buildHumans();for(const k in HUMANH)FKITS[k]=humanKit(k);registerAnimals();
    const [T0,T1]=await drawAll();const tex=[T0,T1].map(d=>{const t=new THREE.DataTexture(d,AW,AH,THREE.RGBAFormat,THREE.UnsignedShort4444Type);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;if(!/[?&]flatdbg/.test(location.search))t.onUpdate=()=>{t.image.data=null;};return t;});if(/[?&]flatdbg/.test(location.search))F2.T=[T0,T1,AW];
    FSET=new FlatSet(tex);for(const k in FKITS)FKITS[k].hh={kit:FKITS[k]};F2.cells=CELLS.length;F2.ready=true;JOBS.length=0;
    F2.ms=performance.now()-t0;console.info('[chars2d]',CELLS.length,'cells,',Object.keys(FKITS).length,'kits, fit',F2.fit.toFixed(2),Math.round(F2.ms),'ms');}
    catch(e){F2.err=String(e&&e.stack||e);console.error('[chars2d] build failed',e);}return F2.ready;})();}
export function flatRoots(){return FSET?[FSET.proxy]:[];}
export {ANI,CELLS,HCELL,HK};
