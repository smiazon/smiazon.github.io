// ============================================================================
//  MIKO - the waterside closed up (2026-12-28, the owner: "we have to fuse and close down everylittle nook and crack ... especially next to the
//  water and silo where its bugy with water").
//
//  The quays are lines (world.js planQuays). Where two of them ended a step apart the wall had a notch, the coping a hole and the railing a gap; a jog
//  in a line could face the wrong way; scraps of land were left standing in the river in front of a wall, and cells of the map stayed ground where the
//  river runs. Here, in the order planQuays asks for it:
//    quayJoin    every line's water on one side, scraps in front of a wall dropped, ends that belong together brought to one corner
//    quayMitre   two walls of different height that meet in a corner: one mitre for both
//    quayIslets  land left on the river side of a wall with nothing on it: river
//    quayWet     cells on the river side whose ground lies under the water: river (asked again once the last ground is laid)
//  ?quayends=0 leaves it all out.
// ============================================================================
const hyp=Math.hypot,clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const QE={on:!(typeof location!=='undefined'&&/[?&]quayends=0\b/.test(location.search)),mitre:[],stat:{}};if(typeof window!=='undefined')window.__quayends=QE;
/* by hand, off the ground's own map: ends to cut back [end, the corner that stays], and walls that run on [end, by way of, the other's start]: under Rue
   Mill's bridge on both banks, under the two footbridges of the Bonsecours island, along the cross walls of the two old locks, to the slipway's wall, round the head of
   the narrow basin by the clock tower (its other side drawn back to the same x) */
const CUTS=[[412.6,538.2,413,537],[579.9,-513.5,533.1,-511.2]];
const RUNS=[[392,967.5,[],388,993],[345.4,967.4,[[345.6,953.4]],351.3,950.6],[656.2,-386.9,[],656.5,-377.1],[654.1,-482.5,[],666,-476.9],[369,620,[],375,621.6],[377.5,700.3,[[363,700.3]],363,697],[365.1,884.2,[[351.9,884.2]]],[476.3,549.6,[[475.8,557.9]]],[783.5,-520.5,[[787.6,-520.6]],789,-517.4,787.6]];
const last=q=>q.segs[q.segs.length-1],r1=v=>Math.round(v*10)/10;
const lay=s=>{s.L=hyp(s.bx-s.ax,s.bz-s.az);if(s.L>1e-6){s.tx=(s.bx-s.ax)/s.L;s.tz=(s.bz-s.az)/s.L;s.nx=-s.tz;s.nz=s.tx;}return s;};

export function quayJoin(Q,{maskAt,M,terrainAt,canalAt,blocked}){if(!QE.on)return Q;const st=QE.stat={turned:[],scraps:[],joined:[],corners:[],left:[],runs:[],miss:[],spurs:[],cut:[]};QE.mitre=[];
  /* every line runs with the water on the same hand; a jog that faced the land faces the water */
  for(const q of Q){let h=0;for(const s of q.segs)h+=s.L*Math.sign(-s.tz*s.nx+s.tx*s.nz);if(h<0)q.segs=q.segs.reverse().map(s=>({...s,ax:s.bx,az:s.bz,bx:s.ax,bz:s.az,tx:-s.tx,tz:-s.tz}));
    for(const s of q.segs){if(-s.tz*s.nx+s.tx*s.nz<0)st.turned.push([r1((s.ax+s.bx)/2),r1((s.az+s.bz)/2),r1(s.L)]);s.nx=-s.tz;s.nz=s.tx;s.pr=!!q.pier;}q.len=q.segs.reduce((a,s)=>a+s.L,0);}
  /* places settled by hand (below): stubs cut back to a corner, walls run on under a bridge or along a lock's cross wall */
  const near=(x,z,a,b,r=1.3)=>hyp(x-a,z-b)<r;for(const [x,z,cx,cz] of CUTS){const q=Q.find(q=>near(q.segs[0].ax,q.segs[0].az,x,z)||near(last(q).bx,last(q).bz,x,z));if(!q){st.miss.push([x,z]);continue;}const e=near(last(q).bx,last(q).bz,x,z);let n=0;while(q.segs.length>1&&!(e?near(last(q).bx,last(q).bz,cx,cz,0.5):near(q.segs[0].ax,q.segs[0].az,cx,cz,0.5))&&n++<6)e?q.segs.pop():q.segs.shift();}
  /* a jog that runs back on itself: gone */
  for(const q of Q)for(let i=0;i+1<q.segs.length;i++){const a=q.segs[i],b=q.segs[i+1];if(a.tx*b.tx+a.tz*b.tz<-0.35&&Math.min(a.L,b.L)<3&&q.segs.length>2){a.bx=b.bx;a.bz=b.bz;lay(a);q.segs.splice(i+1,1);st.spurs.push([r1(a.ax),r1(a.az)]);i=Math.max(-1,i-2);if(a.L<0.05){q.segs.splice(q.segs.indexOf(a),1);}}}
  for(const [ax,az,P,bx,bz,to] of RUNS){const A=Q.find(q=>!q.dead&&near(last(q).bx,last(q).bz,ax,az)),B=bx===undefined?null:Q.find(q=>!q.dead&&near(q.segs[0].ax,q.segs[0].az,bx,bz));if(!A||(bx!==undefined&&!B)){st.miss.push([ax,az]);continue;}
    if(to!==undefined){B.segs[0].ax=to;lay(B.segs[0]);}const la=last(A);let x=la.bx,z=la.bz;for(const [u,v] of [...P,...(B?[[B.segs[0].ax,B.segs[0].az]]:[])]){if(hyp(u-x,v-z)<0.05)continue;A.segs.push(lay({ax:x,az:z,bx:u,bz:v,sg:la.sg,wy:la.wy,fill:1,under:1,pr:false}));x=u;z=v;}if(B&&B!==A){A.segs.push(...B.segs);A.pier=A.pier||B.pier;B.dead=true;}else if(B)A.closed=true;st.runs.push([r1(ax),r1(az)]);}
  Q=Q.filter(q=>!q.dead);for(const q of Q)q.len=q.segs.reduce((a,s)=>a+s.L,0);
  /* a short line round a scrap of land that lies in front of a long wall: no quay (the scrap goes too, quayIslets) */
  const long=[];for(const q of Q)if(q.len>=16)for(const s of q.segs)if(s.L>3)long.push([q,s]);
  const front=(x,z,self)=>{for(const [q,s] of long){if(q===self)continue;const px=x-s.ax,pz=z-s.az,u=px*s.tx+pz*s.tz,o=px*s.nx+pz*s.nz;if(u>=-0.5&&u<=s.L+0.5&&o>-0.9&&o<8)return true;}return false;};
  const on1=(x,z,self)=>{for(const [q,s] of long){if(q===self)continue;const px=x-s.ax,pz=z-s.az,u=px*s.tx+pz*s.tz;if(u>-1.6&&u<s.L+1.6&&Math.abs(px*s.nx+pz*s.nz)<1.9)return true;}return false;};
  Q=Q.filter(q=>{if(q.len<9&&!q.tw&&q.segs.every(s=>on1(s.ax,s.az,q)&&on1(s.bx,s.bz,q))){st.scraps.push([r1(q.segs[0].ax),r1(q.segs[0].az),r1(q.len)]);return false;}return true;});
  Q=Q.filter(q=>{if(q.len>=16||q.tw)return true;for(const s of q.segs)for(let t=0;t<=s.L+0.01;t+=Math.max(0.5,s.L/Math.ceil(s.L))){const x=s.ax+s.tx*t,z=s.az+s.tz*t;if(!front(x,z,q)||!front(x-s.nx,z-s.nz,q))return true;}st.scraps.push([r1(q.segs[0].ax),r1(q.segs[0].az),r1(q.len)]);return false;});
  /* the ends */
  const dry=(x,z)=>{const m=maskAt(x,z);return m!==M.WATER&&m!==M.BRIDGE;},high=(x,z,s)=>{let h=-1e9;for(const d of [0.8,1.4,2.2,4]){const a=x-s.nx*d,b=z-s.nz*d;if(dry(a,b))h=Math.max(h,terrainAt(a,b));}return h;};
  const good=(ax,az,bx,bz)=>{const l=hyp(bx-ax,bz-az);if(l<0.6)return true;const nx=-(bz-az)/l,nz=(bx-ax)/l;let n=0,ok=0;for(let t=0.3;t<l;t+=0.5){const x=ax+(bx-ax)*t/l,z=az+(bz-az)*t/l;for(let o=-1;o<=1;o++)if(maskAt(x+nx*o,z+nz*o)===M.BRIDGE)return false;if(blocked(x,z))return false;n++;const w=maskAt(x+nx*1.8,z+nz*1.8)===M.WATER||maskAt(x+nx*3,z+nz*3)===M.WATER;if(w&&(dry(x-nx*1.4,z-nz*1.4)||dry(x-nx*3,z-nz*3)))ok++;}return ok>=n*0.6;};
  const plan=(la,fb,self)=>{const gx=fb.ax-la.bx,gz=fb.az-la.bz,d=hyp(gx,gz),dt=la.tx*fb.tx+la.tz*fb.tz;if(dt>0.97&&d>3){const r=-(gx*fb.tx+gz*fb.tz);if(r>3&&r<40&&r<fb.L-1&&Math.abs(gx*fb.nx+gz*fb.nz)<1.2)return {d:1.5,r};}/* (one runs on along the other) */
    if(d>6.6)return null;const cr=la.tx*fb.tz-la.tz*fb.tx;
    if(Math.abs(cr)>0.25){const p=(gx*fb.tz-gz*fb.tx)/cr,X=la.bx+la.tx*p,Z=la.bz+la.tz*p,r=(fb.ax-X)*fb.tx+(fb.az-Z)*fb.tz;
      if(p>-Math.min(5,la.L-0.6)&&p<5.5&&r>-Math.min(5,fb.L-0.6)&&r<5.5&&(d<1.7||(p<0.6||good(la.bx,la.bz,X,Z))&&(r<0.6||good(X,Z,fb.ax,fb.az))))return {d,X,Z};}
    if(d<0.05)return {d};const a=(gx*la.tx+gz*la.tz)/d,b=(gx*fb.tx+gz*fb.tz)/d;if(a>-0.25&&b>-0.25)return d<1.7||good(la.bx,la.bz,fb.ax,fb.az)?{d,S:1}:null;
    /* (they run past each other: the second starts where the first ends, one square step between them) */
    if(dt>0.6){const r=-(gx*fb.tx+gz*fb.tz);if(r>0&&r<fb.L-0.6&&Math.abs(gx*fb.nx+gz*fb.nz)<2.5)return {d,r};}return null;};
  let on=true,guard=0;while(on&&guard++<600){on=false;let best=null;
    for(const A of Q){if(A.closed||A.dead||A.shut)continue;const la=last(A);for(const B of Q){if(B.closed||B.dead||B.open||(A===B&&(A.len<16||A.segs.length<3)))continue;const p=plan(la,B.segs[0]);if(p&&(!best||p.d<best.p.d))best={A,B,p};}}
    if(!best)break;on=true;const {A,B,p}=best,la=last(A),fb=B.segs[0],at=[r1(la.bx),r1(la.bz),r1(p.d)];
    const hA=high(la.bx,la.bz,la),hB=high(fb.ax,fb.az,fb),one=Math.abs(la.wy-fb.wy)<0.6&&canalAt(la)===canalAt(fb)&&(hA<-1e8||hB<-1e8||Math.abs(hA-hB)<1.3);
    if(p.X!==undefined){la.bx=p.X;la.bz=p.Z;fb.ax=p.X;fb.az=p.Z;lay(la);lay(fb);}else if(p.r!==undefined){fb.ax+=fb.tx*p.r;fb.az+=fb.tz*p.r;lay(fb);}
    const g=hyp(fb.ax-la.bx,fb.az-la.bz);if(g>0.02)A.segs.push(lay({ax:la.bx,az:la.bz,bx:fb.ax,bz:fb.az,sg:la.sg,wy:Math.min(la.wy,fb.wy),fill:1,pr:la.pr}));
    if(!one){QE.mitre.push([last(A),fb]);A.shut=true;B.open=true;st.corners.push([...at,r1(hA),r1(hB)]);continue;}
    st.joined.push(at);if(A===B){A.closed=true;continue;}A.segs.push(...B.segs);A.shut=B.shut;A.pier=A.pier||B.pier;A.tw=A.tw||B.tw;B.dead=true;A.len=A.segs.reduce((a,s)=>a+s.L,0);}
  Q=Q.filter(q=>!q.dead);for(const q of Q)q.len=q.segs.reduce((a,s)=>a+s.L,0);
  /* an end that pokes out through another wall's face: drawn back behind it */
  for(const q of Q)if(!q.closed)for(const e of [0,1]){if(e?q.shut:q.open)continue;const s=e?last(q):q.segs[0],x=e?s.bx:s.ax,z=e?s.bz:s.az;if(s.L<3)continue;const ix=(e?-1:1)*s.tx,iz=(e?-1:1)*s.tz;
    for(const [p,w] of long){if(p===q||p.dead)continue;const px=x-w.ax,pz=z-w.az,u=px*w.tx+pz*w.tz,o=px*w.nx+pz*w.nz,di=ix*w.nx+iz*w.nz;if(u<0||u>w.L||o<-0.7||o>1.5||di>-0.3)continue;const b=(o+0.7)/-di;if(b>s.L-1.5)continue;if(e){s.bx+=ix*b;s.bz+=iz*b;}else{s.ax+=ix*b;s.az+=iz*b;}lay(s);st.cut.push([r1(x),r1(z),r1(b)]);break;}}
  for(const q of Q)q.len=q.segs.reduce((a,s)=>a+s.L,0);
  for(const q of Q)if(!q.closed)for(const [k,x,z] of [[q.open,q.segs[0].ax,q.segs[0].az],[q.shut,last(q).bx,last(q).bz]])if(!k)st.left.push([r1(x),r1(z)]);
  console.info('[quays] waterside: jogs turned',st.turned.length,'scraps',st.scraps.length,'joined',st.joined.length,'corners',st.corners.length,'ends left',st.left.length);return Q;}

/* a wall's top never dives where the land behind it stays up (the 1 m ground had holes under old pontoons: the coping and the railing went down
   into them and came up again) */
const LIFT=[[365.1,884.2,0.7,0.05]];
export function quayTops(Q,at,{terrainAt,maskAt,M}){if(!QE.on)return;const R=25,out=[];for(const q of Q){const T=q.T,n=T.length;if(n<6)continue;const L=new Float32Array(n),H=new Float32Array(n);for(let i=0;i<n;i++){let a=-1e9,b=-1e9;for(let k=0;k<=R;k++){if(i-k>=0)a=Math.max(a,T[i-k]);if(i+k<n)b=Math.max(b,T[i+k]);}H[i]=Math.min(a,b);}
    for(let i=0;i<n;i++){if(H[i]-T[i]<0.7)continue;let a=i,b=i;while(a>0&&H[a]-T[a]>0.12)a--;while(b<n-1&&H[b]-T[b]>0.12)b++;let up=0,c=0,m=0;for(let k=a;k<=b;k++){const [x,z,nx,nz]=at(q,k),t=T[a]+(T[b]-T[a])*(k-a)/Math.max(1,b-a);m=Math.max(m,t-T[k]);let h=-1e9;for(const d of [7,9,11,13]){const w=maskAt(x-nx*d,z-nz*d);if(w!==M.WATER&&w!==M.BRIDGE)h=Math.max(h,terrainAt(x-nx*d,z-nz*d));}c++;if(h>t-0.6)up++;}
      if(up>c*0.7){for(let k=a;k<=b;k++){const f=(k-a)/Math.max(1,b-a);T[k]=Math.max(T[k],T[a]+(T[b]-T[a])*f);}const p=at(q,(a+b)>>1);out.push([Math.round(p[0]),Math.round(p[1]),b-a,r1(m)]);}i=b;}}
  /* nor at the outer corner of a quay, where two walls meet and the land falls away under both: they keep the height they come with, fourteen metres before */
  for(const [sa,sb] of QE.mitre){const A=Q.find(q=>last(q)===sa),B=Q.find(q=>q.segs[0]===sb);if(!A||!B||A===B||A.tw||B.tw||!A.T||!B.T)continue;const na=A.T.length,nb=B.T.length;if(na<30||nb<30)continue;const va=A.T[na-15],vb=B.T[14],da=va-A.T[na-1],db=vb-B.T[0];if(da<0.6||db<0.6||da>2.6||db>2.6||Math.abs(va-vb)>0.8)continue;const c=(va+vb)/2;
    for(let k=0;k<15;k++){A.T[na-1-k]=Math.max(A.T[na-1-k],c+(va-c)*k/14);B.T[k]=Math.max(B.T[k],c+(vb-c)*k/14);}const p=at(B,0);out.push([Math.round(p[0]),Math.round(p[1]),14,r1(Math.max(da,db))]);}
  /* and where a wall was run on by hand its top goes straight from the one end to the other */
  for(const q of Q)for(let i=0;i<q.segs.length;i++){if(!q.segs[i].under||(i&&q.segs[i-1].under))continue;let j=i;while(j+1<q.segs.length&&q.segs[j+1].under)j++;const T=q.T,n=T.length-1,a=Math.max(0,Math.floor(q.S[i])-1),b=Math.min(n,Math.ceil(q.S[j+1])+1),ta=T[Math.max(0,a-3)],tb=j+1<q.segs.length?T[Math.min(n,b+3)]:ta;for(let k=a;k<=b;k++)T[k]=Math.max(T[k],ta+(tb-ta)*(k-a)/Math.max(1,b-a));i=j;}
  /* the lock wall under the footbridge's landing: the coping comes up to the landing (its land had been read off the old basin's floor) */
  for(const [x,z,y,g] of LIFT)for(const q of Q)for(let i=0;i<q.segs.length;i++){const s=q.segs[i];if(hyp(s.bx-x,s.bz-z)>0.8)continue;const T=q.T,s1=q.S[i+1];for(let k=0;k<T.length;k++)T[k]=Math.max(T[k],y-Math.abs(k-s1)*(k>s1?0:g));}
  QE.stat.tops=out;}

/* two walls that meet and keep their own heights: one mitre, so face meets face and coping meets coping */
export function quayMitre(Q){if(!QE.on)return;for(const [sa,sb] of QE.mitre){const A=Q.find(q=>last(q)===sa),B=Q.find(q=>q.segs[0]===sb);if(!A||!B||!A.V||!B.V)continue;let nx=sa.nx+sb.nx,nz=sa.nz+sb.nz;const l=hyp(nx,nz);if(l<0.2)continue;nx/=l;nz/=l;const c=Math.max(0.55,nx*sb.nx+nz*sb.nz);
    for(const v of [A.V[A.V.length-1],B.V[0]]){v.nx=nx/c;v.nz=nz/c;}}}

/* the river side of the walls, metre by metre: 1 up to R m in front of one, 2 just behind one */
function sides(Q,{GW,GH,mi},R){const F=new Uint8Array(GW*GH);for(const q of Q)for(const s of q.segs){const e=R+1;for(let z=Math.floor(Math.min(s.az,s.bz)-e);z<=Math.max(s.az,s.bz)+e;z++)for(let x=Math.floor(Math.min(s.ax,s.bx)-e);x<=Math.max(s.ax,s.bx)+e;x++){const k=mi(x+0.5,z+0.5);if(k<0)continue;const px=x+0.5-s.ax,pz=z+0.5-s.az,u=px*s.tx+pz*s.tz,o=px*s.nx+pz*s.nz;if(u<-0.6||u>s.L+0.6)continue;if(o<=0.1&&o>-2.3)F[k]|=2;else if(o>0.1&&o<R)F[k]|=1;}}return F;}
const soft=(m,M)=>m===M.FREE||m===M.WALK||m===M.PARK||m===M.RES;

export function quayIslets(Q,G){if(!QE.on)return;const {MASK,CANALW,GW,GH,M,mi}=G,F=sides(Q,G,9),seen=new Uint8Array(GW*GH);let n=0;const at=[];
  for(let k0=GW;k0<GW*GH-GW;k0++){if(F[k0]!==1||seen[k0]||!soft(MASK[k0],M))continue;const L=[k0];seen[k0]=1;let keep=false,w=-1;for(let i=0;i<L.length&&L.length<900;i++){const k=L[i];if(F[k]&2)keep=true;for(const d of [1,-1,GW,-GW]){const m=MASK[k+d];if(m===M.WATER){w=k+d;continue;}if(!soft(m,M)){keep=true;continue;}if(!seen[k+d]){seen[k+d]=1;L.push(k+d);}}}
    if(keep||L.length>=900||w<0)continue;const c=CANALW[w];for(const k of L){MASK[k]=M.WATER;CANALW[k]=c;}n+=L.length;at.push([Math.round(G.X0+k0%GW),Math.round(G.Z0+k0/GW),L.length]);}
  QE.stat.islets=at;QE.stat.isletCells=n;}

export function quayWet(Q,G,late){if(!QE.on)return 0;const {MASK,CANALW,GW,GH,M,mi,X0,Z0,LEVELS,riverY,terrainAt,deckAt,QFL}=G,F=sides(Q,G,9);let n=0;const st=[];
  for(let k=GW;k<GW*GH-GW;k++)if(MASK[k]===M.WATER)for(const d of [1,-1,GW,-GW])if(F[k+d]&&soft(MASK[k+d],M)){st.push(k);break;}
  for(let i=0;i<st.length;i++){const k=st[i],c=CANALW[k],wy=c?LEVELS[c]:riverY;for(const d of [1,-1,GW,-GW]){const e=k+d;if(e<GW||e>=GW*GH-GW||!F[e]||!soft(MASK[e],M)||deckAt(e))continue;if(QFL&&QFL[e]===QFL[e]&&(F[e]&2))continue;/* (on the coping) */if(terrainAt(X0+e%GW+0.5,Z0+((e/GW)|0)+0.5)>wy+0.12)continue;MASK[e]=M.WATER;CANALW[e]=c;if(QFL)QFL[e]=NaN;n++;st.push(e);}}
  if(late)n+=under(Q,G);QE.stat[late?'wetLate':'wet']=n;return n;}
/* under a bridge the ground goes with the walls: in front of them it lies under the water, behind them under the deck; and the foot of the slipway's west wall */
const FOOT=[466,468,556,563];
function under(Q,{MASK,CANALW,KIND,COB,GW,GH,X0,Z0,M,mi,riverY,terrainAt,waterYAt,low,DECK}){let n=0;
  /* cells of the old outline still marked river behind a wall, with the ground up there: the floor beside them */
  {const D=new Map();for(const q of Q)for(const s of q.segs)for(let z=Math.floor(Math.min(s.az,s.bz)-4);z<=Math.max(s.az,s.bz)+4;z++)for(let x=Math.floor(Math.min(s.ax,s.bx)-4);x<=Math.max(s.ax,s.bx)+4;x++){const k=mi(x+0.5,z+0.5);if(k<0||MASK[k]!==M.WATER||(DECK&&DECK[k]===DECK[k]))continue;const px=x+0.5-s.ax,pz=z+0.5-s.az,u=clamp(px*s.tx+pz*s.tz,0,s.L),a=px-s.tx*u,b=pz-s.tz*u,d=hyp(a,b),h=a*s.nx+b*s.nz,o=D.get(k);if(!o||d<o[0]-0.02)D.set(k,[d,h]);else if(d<o[0]+0.02)o[1]+=h;}
    const todo=[...D].filter(([k,o])=>{if(o[1]>=-0.3||o[0]>4)return false;const x=X0+k%GW,z=Z0+((k/GW)|0),w=waterYAt(x+0.5,z+0.5)+1.5;return terrainAt(x,z)>w&&terrainAt(x+1,z)>w&&terrainAt(x,z+1)>w&&terrainAt(x+1,z+1)>w;}).map(e=>e[0]);let c=0;for(let g=0;g<4;g++)for(const k of todo){if(MASK[k]!==M.WATER)continue;for(const d of [1,-1,GW,-GW]){const m=MASK[k+d];if(m===M.WALK||m===M.PARK||m===M.ROAD||m===M.RES){MASK[k]=m;KIND[k]=KIND[k+d];COB[k]=COB[k+d];CANALW[k]=0;c++;break;}}}QE.stat.dry=c;n+=c;}
const wetC=(x,z)=>{const k=mi(x,z);return k>=0&&(MASK[k]===M.WATER||MASK[k]===M.BRIDGE);};
  for(const q of Q)for(const s of q.segs){if(!s.under||s.L<4)continue;for(let z=Math.floor(Math.min(s.az,s.bz)-24);z<=Math.max(s.az,s.bz)+24;z++)for(let x=Math.floor(Math.min(s.ax,s.bx)-24);x<=Math.max(s.ax,s.bx)+24;x++){const px=x-s.ax,pz=z-s.az,u=px*s.tx+pz*s.tz,o=px*s.nx+pz*s.nz;if(u<-1||u>s.L+1||o>24||o<-8)continue;
    if(o>0.3){if(wetC(x-0.5,z-0.5)&&wetC(x+0.5,z-0.5)&&wetC(x-0.5,z+0.5)&&wetC(x+0.5,z+0.5))n+=low(x,z,s.wy-2);}else if(DECK){let d=1e9,c=0;for(const [i,j] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const k=mi(x+i,z+j);if(k>=0&&DECK[k]===DECK[k]){d=Math.min(d,DECK[k]);c++;}}if(c===4)n+=low(x,z,d-0.4);}}}
  const [a,b,c,e]=FOOT;for(let z=c;z<e;z++)for(let x=a;x<=b;x++){if(x<b){const k=mi(x+0.5,z+0.5);if(k>=0&&MASK[k]!==M.WATER){MASK[k]=M.WATER;CANALW[k]=0;n++;}}n+=low(x,z,riverY-1.5);}
  return n;}
