/* (2026-12-24, the owner: "you see the over lapping in the wood? i see alot of floor texture around the map like that, fix it. and make it
   look straigtened")
   How the boards, slabs, pavers and setts are laid. Before, every 4 m cell of ground took its direction from whichever quay or street
   was nearest to it, so the pattern turned or jumped along a 4 m staircase wherever the nearest one changed: 53 km of such edges, and
   Bota Bota's deck alone turned six times. Now the ground is laid the way a crew would lay it:
     decks     every deck is one floor: all its boards one way, along the longest side of its widest part
     squares   every mapped square and pier is one floor, its courses along its longest side
     streets   a street's pavement keeps its street's line, and is joined to the next piece only where the street really bends
     the rest  paths and yards take the direction of the floor they touch when it is nearly the same, and small left-over bits join it
   Where two floors do meet at an angle there is one straight joint, and the pattern carries on across the middle of it.
   Pure functions on arrays, no three.js: data/check_floors.mjs runs the same code outside the game and counts the edges.

   The result rides in the same float texture as the old directions (the ground's material has no sampler left):
     rows 0 .. FH-1        what was there: the nearest street's own line, for its lanes, wheel tracks and gutters (streetgnd.js)
     rows FH .. 2FH-1      a texel per 4 m cell: r = floor A + 4096 B, g = floor C + 4096 deck, b = the A|B joint, a = the A|C joint
                           (a joint: 12 bits of angle, 12 bits of distance from the cell's middle, 8 m either way)
     rows 2FH ..           the floors: where each starts (x, z) and which way it runs (x, z) */
const TAU=Math.PI*2,DEG=Math.PI/180;
/* what kind of floor a surface code is (world.js SF): 1 slabs and pavers (they look the same turned a quarter), 2 setts (they do not), 3 boards */
export const KIND_OF=new Uint8Array(16);for(const i of [2,4,10,13,14,15])KIND_OF[i]=1;for(const i of [3,11,12])KIND_OF[i]=2;KIND_OF[6]=3;

const fold=(a,m)=>{a%=m;if(a>m/2)a-=m;if(a<=-m/2)a+=m;return a;};/* to (-m/2, m/2] */
const pipP=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
/* the direction most of a polygon's outline runs (a quarter turn is the same direction), its longest side there, and that side's start */
function polyDir(P){const E=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>0.5)E.push([Math.atan2(b[1]-a[1],b[0]-a[0]),l,a]);}
  if(!E.length)return null;let best=-1,ba=0;for(const e of E){let s=0;for(const f of E)if(Math.abs(fold(f[0]-e[0],Math.PI/2))<6*DEG)s+=f[1];if(s>best){best=s;ba=e[0];}}
  let sw=0,sa=0,L=null;const ax=[0,0];for(const f of E){const d=fold(f[0]-ba,Math.PI/2);if(Math.abs(d)>=6*DEG)continue;sw+=f[1];sa+=d*f[1];ax[Math.abs(fold(f[0]-ba,Math.PI))<Math.PI/4?0:1]+=f[1];if(!L||f[1]>L[1])L=f;}
  return {a:ba+sa/sw+(ax[1]>ax[0]?Math.PI/2:0),o:L[2],share:best/E.reduce((s,e)=>s+e[1],0)};}

/** F: the old directions (FW x FH x 4 floats, last row first, the size of the direction = 1, or more on a street). CL: the surface code of
    every metre. sites: [{p:[[x,z]..], n}] squares and piers that are one floor. Returns {data, w, h, pal, stat} */
export function layGround({F,FW,FH,FS,GW,GH,X0,Z0,CL,sites=[],dry=false}){
  const N=FW*FH,at=(i,j)=>((FH-1-j)*FW+i)*4;
  /* ---- how much of each kind lies in each 4 m cell */
  const nP=new Uint8Array(N),nR=new Uint8Array(N);let anyW=false;
  for(let z=0;z<GH;z++){const j=(z/FS)|0;for(let x=0;x<GW;x++){const k=KIND_OF[CL[z*GW+x]];if(!k)continue;if(k===3){anyW=true;continue;}const c=j*FW+((x/FS)|0);if(k===1)nP[c]++;else nR[c]++;}}
  /* ---- floors to begin with: a mapped square or pier; or cells side by side that already share one line */
  const G=new Int32Array(N).fill(-1),A=[];/* A: {a angle, w area, r setts, st street, o origin, site} */
  sites.map(s=>({...s,ar:Math.abs(s.p.reduce((t,q,i)=>{const b=s.p[(i+1)%s.p.length];return t+q[0]*b[1]-b[0]*q[1];},0)/2)})).filter(s=>s.ar>150).sort((a,b)=>b.ar-a.ar).forEach(s=>{const d=polyDir(s.p);if(!d||d.share<0.45)return;
    {const [px,pz]=s.p.reduce((t,q)=>[t[0]+q[0]/s.p.length,t[1]+q[1]/s.p.length],[0,0]),i=Math.floor((px-X0)/FS),j=Math.floor((pz-Z0)/FS),g=i>=0&&j>=0&&i<FW&&j<FH?G[j*FW+i]:-1;if(g>=0&&Math.abs(fold(d.a-A[g].a,Math.PI/2))<5*DEG)return;}/* (a square inside a pier that runs the same way is part of its floor) */
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of s.p){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}const g=A.length;let n=0;
    for(let j=Math.max(0,Math.floor((z0-Z0)/FS));j<=Math.min(FH-1,Math.floor((z1-Z0)/FS));j++)for(let i=Math.max(0,Math.floor((x0-X0)/FS));i<=Math.min(FW-1,Math.floor((x1-X0)/FS));i++){const c=j*FW+i;if(!nP[c]&&!nR[c])continue;if(nR[c]>nP[c]&&!s.setts)continue;
      if(!pipP(s.p,X0+(i+0.5)*FS,Z0+(j+0.5)*FS))continue;G[c]=g;n+=nP[c]+nR[c];}
    A.push({a:d.a,w:n,r:0,st:false,o:d.o,site:s.n||'square'});});
  for(const a of A)a.w=0;for(let c=0;c<N;c++)if(G[c]>=0)A[G[c]].w+=nP[c]+nR[c];
  const same=(o,p)=>Math.abs(F[o]-F[p])<0.01&&Math.abs(F[o+1]-F[p+1])<0.01&&Math.abs(F[o+2]-F[p+2])<1e-4&&Math.abs(F[o+3]-F[p+3])<1e-4;
  const Q=new Int32Array(N);
  for(let c0=0;c0<N;c0++){if(G[c0]>=0||(!nP[c0]&&!nR[c0]))continue;const g=A.length,o0=at(c0%FW,(c0/FW)|0),m=Math.hypot(F[o0+2],F[o0+3]);let h=0,t=0,w=0,r=0;Q[t++]=c0;G[c0]=g;
    while(h<t){const c=Q[h++],i=c%FW,j=(c/FW)|0;w+=nP[c]+nR[c];r+=nR[c];for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=FW||b>=FH)continue;const q=b*FW+a;if(G[q]>=0||(!nP[q]&&!nR[q])||!same(o0,at(a,b)))continue;G[q]=g;Q[t++]=q;}}
    A.push({a:Math.atan2(F[o0+3],F[o0+2]),w,r,st:m>1.5,o:[F[o0],F[o0+1]],site:null});}
  /* ---- joining them: a floor (cluster) keeps its street's line, or its square's; the loose bits come to it */
  const n0=A.length,par=Int32Array.from({length:n0},(_,i)=>i);const find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;};
  const Z=A.map((g,i)=>({a:g.a,w:g.w,r:g.r,st:g.st,site:g.site,o:g.o,big:g.w,sw:g.w,lo:0,hi:0,i}));
  const contacts=()=>{const M=new Map();for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){const c=j*FW+i;if(G[c]<0)continue;const a=find(G[c]);for(const [di,dj] of [[1,0],[0,1]]){if(i+di>=FW||j+dj>=FH)continue;const q=c+di+dj*FW;if(G[q]<0)continue;const b=find(G[q]);if(a===b)continue;const k=a<b?a*n0+b:b*n0+a;M.set(k,(M.get(k)||0)+1);}}return M;};
  const diff=(p,q)=>fold(q.a-p.a,p.r>8&&q.r>8?Math.PI:Math.PI/2);
  const join=(p,q)=>{/* the heavier say stays: a square's, then a street's, then the larger */
    const rank=z=>(z.site?1e9:0)+(z.st?1e6:0)+z.w;if(rank(q)>rank(p)){const t=p;p=q;q=t;}const d=diff(p,q);par[q.i]=p.i;
    if(q.st===p.st&&!p.site){const s=p.sw+q.sw,k=d*q.sw/s;p.a+=k;p.lo=Math.min(p.lo-k,d-k+q.lo);p.hi=Math.max(p.hi-k,d-k+q.hi);p.sw=s;if(q.big>p.big){p.big=q.big;p.o=q.o;}}
    if(p.r<=8&&q.r>8&&Math.abs(fold(q.a-p.a,Math.PI))>Math.PI/4)p.a+=Math.PI/2;/* (slabs take the quarter turn the setts want) */
    p.w+=q.w;p.r+=q.r;};
  const pass=(ok)=>{let again=true,n=0;while(again){again=false;const L=[];for(const [k] of contacts()){const p=Z[(k/n0)|0],q=Z[k%n0],d=ok(p,q);if(d>=0)L.push([d,p.i,q.i]);}L.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
      for(const [,i,j] of L){const p=Z[find(i)],q=Z[find(j)];if(p===q||ok(p,q)<0)continue;join(p,q);n++;again=true;}}return n;};
  const J=[n0];
  J.push(pass((p,q)=>{if(p.site||q.site||p.st!==q.st)return -1;const d=diff(p,q),lim=(p.st?1.6:5)*DEG;return Math.max(p.hi,d+q.hi)-Math.min(p.lo,d+q.lo)<=lim?Math.abs(d):-1;}));
  J.push(pass((p,q)=>{if((p.site&&q.site)||(p.st&&q.st)||(p.site&&q.st&&q.r>8)||(q.site&&p.st&&p.r>8))return -1;const d=Math.abs(diff(p,q));return d<=((p.site||q.site)?9:7)*DEG?d:-1;}));
  /* the small bits (a path's end, a landing, a corner): to the neighbour they touch most, whatever its line */
  {for(let round=0;round<12;round++){const M=contacts(),B=new Map();for(const [k,n] of M){const a=(k/n0)|0,b=k%n0;for(const [s,t] of [[a,b],[b,a]]){const z=Z[s];if(z.site||z.w>=(z.r>8?260:420))continue;if(z.r>40&&Z[t].r>40&&Math.abs(diff(z,Z[t]))>25*DEG&&z.w>120)continue;const v=n*(Z[t].w>z.w?1:0.4);const o=B.get(s);if(!o||v>o[0])B.set(s,[v,t]);}}
      if(!B.size)break;let n=0;for(const [s,[,t]] of [...B].sort((x,y)=>Z[x[0]].w-Z[y[0]].w)){const p=Z[find(t)],q=Z[find(s)];if(p===q||q.i!==s)continue;par[q.i]=p.i;p.w+=q.w;p.r+=q.r;n++;}if(!n)break;}}
  /* ---- the cells' floors, one number each, the biggest first */
  const roots=[];for(let i=0;i<n0;i++)if(find(i)===i&&Z[i].w>0)roots.push(Z[i]);roots.sort((a,b)=>b.w-a.w);if(roots.length>3400)roots.length=3400;const num=new Map(roots.map((z,i)=>[z.i,i+1]));
  const C=new Uint16Array(N);for(let c=0;c<N;c++)if(G[c]>=0)C[c]=num.get(find(G[c]))||0;
  /* ---- the joints: the steps between two floors, gathered into runs, each run one straight line (or a few, where it truly turns) */
  const PR=new Map();const pt=(a,b,x,z,v)=>{const k=a<b?a*4096+b:b*4096+a;let l=PR.get(k);if(!l)PR.set(k,l=[]);l.push([x,z,v]);};
  for(let j=0;j<FH;j++)for(let i=0;i<FW;i++){const c=j*FW+i,a=C[c];if(!a)continue;if(i+1<FW&&C[c+1]&&C[c+1]!==a)pt(a,C[c+1],X0+(i+1)*FS,Z0+(j+0.5)*FS,1);if(j+1<FH&&C[c+FW]&&C[c+FW]!==a)pt(a,C[c+FW],X0+(i+0.5)*FS,Z0+(j+1)*FS,0);}
  const LN=[];/* [a, b, x, z, tx, tz (along), u0, u1, residual] */
  const fit=(P,za,zb)=>{let mx=0,mz=0;for(const p of P){mx+=p[0];mz+=p[1];}mx/=P.length;mz/=P.length;let xx=0,xz=0,zz=0;for(const p of P){const a=p[0]-mx,b=p[1]-mz;xx+=a*a;xz+=a*b;zz+=b*b;}
    const th=0.5*Math.atan2(2*xz,xx-zz),bis=fold(zb.a-za.a,Math.PI/2)/2;let best=null;const ext=Math.sqrt((xx+zz)/P.length);
    const cand=[[th,0.35]];for(const q of [0,Math.PI/2])cand.push([za.a+q,0],[zb.a+q,0],[za.a+bis+q,0]);/* (along one floor's own courses, or the mitre between the two: a joint a crew would cut; the plain best line must be clearly better) */
    for(const [a,pen] of cand){const tx=Math.cos(a),tz=Math.sin(a);let s=0,m=0;const O=P.map(p=>(p[0]-mx)*-tz+(p[1]-mz)*tx),lo=Math.min(...O),hi=Math.max(...O),mid=ext<9?0:(lo+hi)/2*0.5;for(const o of O){const d=o-mid;s+=d*d;m=Math.max(m,Math.abs(d));}s=Math.sqrt(s/P.length)+pen;if(!best||s<best.s)best={s,m,tx,tz,x:mx-tz*mid,z:mz+tx*mid};}
    return best;};
  const cut=(P,a,b,dep)=>{const f=fit(P,roots[a-1],roots[b-1]);const U=P.map(p=>(p[0]-f.x)*f.tx+(p[1]-f.z)*f.tz);const u0=Math.min(...U),u1=Math.max(...U);
    if(f.m>4.2&&P.length>5&&dep<7){let k=0,m=-1;for(let i=0;i<P.length;i++){const d=Math.abs((P[i][0]-f.x)*-f.tz+(P[i][1]-f.z)*f.tx);if(d>m&&U[i]>u0+3&&U[i]<u1-3){m=d;k=i;}}if(m>0){const L=P.filter((_,i)=>U[i]<=U[k]),R=P.filter((_,i)=>U[i]>U[k]);if(L.length>1&&R.length>1){cut(L,a,b,dep+1);cut(R,a,b,dep+1);return;}}}
    LN.push([a,b,f.x,f.z,f.tx,f.tz,u0-2.5,u1+2.5,f.m]);};
  for(const [k,P] of PR){const a=(k/4096)|0,b=k%4096,seen=new Uint8Array(P.length);for(let s=0;s<P.length;s++){if(seen[s])continue;const run=[s];seen[s]=1;for(let h=0;h<run.length;h++){const p=P[run[h]];for(let t=0;t<P.length;t++)if(!seen[t]&&Math.abs(P[t][0]-p[0])<=6.1&&Math.abs(P[t][1]-p[1])<=6.1){seen[t]=1;run.push(t);}}cut(run.map(i=>P[i]),a,b,0);}}
  /* ---- the pattern carries on from floor to floor through the middle of their longest joint: each floor's start is moved to agree with the
     neighbour laid before it (squares keep their own edge) */
  {const E=new Map(),add=(a,b,l,L)=>{let m=E.get(a);if(!m)E.set(a,m=[]);m.push([l,b,L]);};for(const L of LN){const l=L[7]-L[6];add(L[0],L[1],l,L);add(L[1],L[0],l,L);}
    const done=new Uint8Array(roots.length+1),O=roots.map((_,i)=>i+1).sort((a,b)=>(roots[b-1].site?1:0)-(roots[a-1].site?1:0)||roots[b-1].w-roots[a-1].w);
    for(const s of O){if(done[s])continue;done[s]=1;const H=[...(E.get(s)||[]).map(e=>[e[0],s,e[1],e[2]])];while(H.length){let bi=0;for(let i=1;i<H.length;i++)if(H[i][0]>H[bi][0])bi=i;const [,a,b,L]=H[bi];H[bi]=H[H.length-1];H.pop();if(done[b])continue;done[b]=1;const p=roots[a-1],q=roots[b-1];
        if(!q.site){const mu=(L[6]+L[7])/2,x=L[2]+L[4]*mu,z=L[3]+L[5]*mu,ca=Math.cos(p.a),sa=Math.sin(p.a),u=(x-p.o[0])*ca+(z-p.o[1])*sa,v=-(x-p.o[0])*sa+(z-p.o[1])*ca;let t=q.a;if(Math.abs(fold(q.a-p.a,Math.PI))>Math.PI/4){/* a quarter turn between them: line the joints up crosswise */const cb=Math.cos(t),sb=Math.sin(t);const sg=Math.sin(q.a-p.a)>0?1:-1,uu=sg*v,vv=-sg*u;q.o=[x-cb*uu+sb*vv,z-sb*uu-cb*vv];}
          else{const fl=Math.cos(q.a-p.a)<0?-1:1,cb=Math.cos(t),sb=Math.sin(t),uu=u*fl,vv=v*fl;q.o=[x-cb*uu+sb*vv,z-sb*uu-cb*vv];}}
        for(const e of E.get(b)||[])if(!done[e[1]])H.push([e[0],b,e[1],e[2]]);}}}
  /* ---- the decks: every piece of boardwalk that hangs together is one floor */
  const DK=[],WC=anyW?new Uint16Array(N):null;
  if(anyW){const id=new Int32Array(GW*GH);const S=[];
    for(let k0=0;k0<GW*GH;k0++){if(id[k0]||KIND_OF[CL[k0]]!==3)continue;const n=DK.length+1,cells=[k0];id[k0]=n;for(let h=0;h<cells.length;h++){const k=cells[h],x=k%GW,z=(k/GW)|0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const a=x+dx,b=z+dz;if(a<0||b<0||a>=GW||b>=GH)continue;const q=b*GW+a;if(id[q]||KIND_OF[CL[q]]!==3)continue;id[q]=n;cells.push(q);}}
      DK.push(deckDir(cells,id,n,GW,GH,X0,Z0));}
    const base=roots.length;for(let z=0;z<GH;z++)for(let x=0;x<GW;x++){const n=id[z*GW+x];if(!n)continue;const i=(x/FS)|0,j=(z/FS)|0,c=j*FW+i,v=base+n;if(v>4094)continue;WC[c]=v;}
    /* (and one cell round it, where the deck's edge is drawn from the cell beside) */
    const W0=WC.slice();for(let j=1;j<FH-1;j++)for(let i=1;i<FW-1;i++){const c=j*FW+i;if(W0[c])continue;for(const o of [1,-1,FW,-FW,FW+1,FW-1,-FW+1,-FW-1])if(W0[c+o]){WC[c]=W0[c+o];break;}}}
  const stat={cells:N,first:n0,joined:J.slice(1),floors:roots.length,decks:DK.length,joints:LN.length};
  if(dry)return {C,roots,LN,DK,WC,stat};
  /* ---- the cells with no floor of their own take a neighbour's (two rings), so an edge never reads nothing */
  {let S=C.slice();for(let r=0;r<2;r++){const T=S.slice();for(let j=1;j<FH-1;j++)for(let i=1;i<FW-1;i++){const c=j*FW+i;if(S[c])continue;for(const o of [1,-1,FW,-FW,FW+1,FW-1,-FW+1,-FW-1])if(S[c+o]){T[c]=S[c+o];break;}}S=T;}C.set(S);}
  /* ---- written out */
  const palN=1+roots.length+DK.length,PRW=Math.ceil(palN/FW),H=2*FH+PRW,D=new Float32Array(FW*H*4);D.set(F.subarray(0,N*4),0);
  const JB=new Float32Array(N),JD=new Float32Array(N).fill(1e9),JO=new Uint16Array(N),JB2=new Float32Array(N),JD2=new Float32Array(N).fill(1e9),JO2=new Uint16Array(N);
  for(const L of LN){const [a,b,x,z,tx,tz,u0,u1,res]=L,R=Math.min(7.5,res+3.6);const xa=x+tx*u0,xb=x+tx*u1,za=z+tz*u0,zb=z+tz*u1;
    for(let j=Math.max(0,Math.floor((Math.min(za,zb)-R-Z0)/FS));j<=Math.min(FH-1,Math.floor((Math.max(za,zb)+R-Z0)/FS));j++)for(let i=Math.max(0,Math.floor((Math.min(xa,xb)-R-X0)/FS));i<=Math.min(FW-1,Math.floor((Math.max(xa,xb)+R-X0)/FS));i++){const c=j*FW+i,own=C[c];if(own!==a&&own!==b)continue;
      const cx=X0+(i+0.5)*FS,cz=Z0+(j+0.5)*FS,u=(cx-x)*tx+(cz-z)*tz;if(u<u0-2||u>u1+2)continue;let nx=-tz,nz=tx,d=(cx-x)*nx+(cz-z)*nz;if(Math.abs(d)>R)continue;
      L.side||(L.side=sideOf(L,C,FW,FH,FS,X0,Z0));/* which side of the line floor b lies on */let s=L.side;if(own===b)s=-s;nx*=s;nz*=s;d*=s;/* now the other floor is where the distance is positive */
      const an=Math.round(((Math.atan2(nz,nx)+TAU)%TAU)/TAU*4096)%4096,of=Math.max(0,Math.min(4095,Math.round((d+8)*256))),v=an+of*4096,oth=own===a?b:a,ad=Math.abs(d)+Math.max(0,u0-u,u-u1);
      if(JO[c]===oth){if(ad<JD[c]){JD[c]=ad;JB[c]=v;}}else if(JO2[c]===oth){if(ad<JD2[c]){JD2[c]=ad;JB2[c]=v;}}
      else if(ad<JD[c]){JD2[c]=JD[c];JB2[c]=JB[c];JO2[c]=JO[c];JD[c]=ad;JB[c]=v;JO[c]=oth;}else if(ad<JD2[c]){JD2[c]=ad;JB2[c]=v;JO2[c]=oth;}}}
  for(let c=0;c<N;c++){const o=(N+(FH-1-((c/FW)|0))*FW+c%FW)*4;D[o]=C[c]+4096*JO[c];D[o+1]=JO2[c]+4096*(WC?WC[c]:0);D[o+2]=JB[c];D[o+3]=JB2[c];}
  const P0=2*N*4;D[P0+2]=1;roots.forEach((z,i)=>{const o=P0+(i+1)*4;D[o]=z.o[0];D[o+1]=z.o[1];D[o+2]=Math.cos(z.a);D[o+3]=Math.sin(z.a);});DK.forEach((d,i)=>{const o=P0+(1+roots.length+i)*4;D[o]=d.x;D[o+1]=d.z;D[o+2]=Math.cos(d.a);D[o+3]=Math.sin(d.a);});
  return {data:D,w:FW,h:H,pal:2*FH,stat,C,roots,LN,DK,WC};}
function sideOf(L,C,FW,FH,FS,X0,Z0){const [a,b,x,z,tx,tz,u0,u1]=L;let s=0;for(let u=u0+1;u<=u1-1;u+=2)for(const v of [-6,-4,-2.5,2.5,4,6]){const i=Math.floor((x+tx*u-tz*v-X0)/FS),j=Math.floor((z+tz*u+tx*v-Z0)/FS);if(i<0||j<0||i>=FW||j>=FH)continue;const c=C[j*FW+i];if(c===b)s+=Math.sign(v);else if(c===a)s-=Math.sign(v);}return s>=0?1:-1;}
/* one deck: its widest place, the way its edges run round there, and the longer way across it for the boards */
function deckDir(cells,id,n,GW,GH,X0,Z0){let x0=1e9,x1=-1,z0=1e9,z1=-1;for(const k of cells){const x=k%GW,z=(k/GW)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;}
  const w=x1-x0+3,h=z1-z0+3,T=new Int32Array(w*h);for(const k of cells)T[((k/GW|0)-z0+1)*w+(k%GW)-x0+1]=9999;
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const c=j*w+i;if(T[c])T[c]=Math.min(T[c],T[c-1]+3,T[c-w]+3,T[c-w-1]+4,T[c-w+1]+4);}
  for(let j=h-2;j>0;j--)for(let i=w-2;i>0;i--){const c=j*w+i;if(T[c])T[c]=Math.min(T[c],T[c+1]+3,T[c+w]+3,T[c+w+1]+4,T[c+w-1]+4);}
  let m=0,mc=0;for(let c=0;c<w*h;c++)if(T[c]>m){m=T[c];mc=c;}const mi=mc%w,mj=(mc/w)|0,on=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&T[j*w+i]>0;
  /* the edge round the widest place, smoothed: the slope of how much deck lies within 3 m, at each edge metre within reach */
  const RR=Math.max(10,m/3*3.2),bins=new Float64Array(180);for(let j=Math.max(1,Math.floor(mj-RR));j<Math.min(h-1,mj+RR);j++)for(let i=Math.max(1,Math.floor(mi-RR));i<Math.min(w-1,mi+RR);i++){if(!on(i,j)||(on(i+1,j)&&on(i-1,j)&&on(i,j+1)&&on(i,j-1)))continue;let gx=0,gz=0;
      for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++)if(a*a+b*b<=18&&on(i+a,j+b)){gx+=a;gz+=b;}if(gx*gx+gz*gz<900)continue;const q=((Math.atan2(gz,gx)/DEG)%90+90)%90;bins[Math.floor(q*2)%180]+=1;}
  let bb=0,bv=-1;const sm=b=>{let s=0;for(let o=-9;o<=9;o++)s+=bins[(b+o+180)%180]*(10-Math.abs(o));return s;};for(let b=0;b<180;b++){const v=sm(b);if(v>bv){bv=v;bb=b;}}
  let s=0,sa=0;for(let o=-12;o<=12;o++){const v=bins[(bb+o+180)%180];s+=v;sa+=v*(o+0.5);}let a=(bb+(s?sa/s:0.5))/2*DEG;
  /* straight sides are measured end to end: the angle whose edges line up best within 4 degrees of that */
  const reach=an=>{let t=0;for(const sg of [1,-1])for(let u=0.5;u<400;u+=0.5){const i=Math.round(mi+Math.cos(an)*u*sg),j=Math.round(mj+Math.sin(an)*u*sg);if(!on(i,j))break;t+=0.5;}return t;};
  {let best=-1,ba=a;for(let d=-4;d<=4;d+=0.25){const an=a+d*DEG,c=Math.cos(an),q=Math.sin(an),H=new Map();for(let j=Math.max(1,Math.floor(mj-RR));j<Math.min(h-1,mj+RR);j++)for(let i=Math.max(1,Math.floor(mi-RR));i<Math.min(w-1,mi+RR);i++){if(!on(i,j)||(on(i+1,j)&&on(i-1,j)&&on(i,j+1)&&on(i,j-1)))continue;const u=i*c+j*q,v=-i*q+j*c;for(const [t,o] of [[u,0],[v,1e5]]){const k=o+Math.round(t);H.set(k,(H.get(k)||0)+1);}}let v=0;for(const x of H.values())v+=x*x;v*=1-Math.abs(d)*0.01;if(v>best){best=v;ba=an;}}a=ba;}
  if(reach(a+Math.PI/2)>reach(a))a+=Math.PI/2;
  return {a,x:X0+x0-1+mi+0.5,z:Z0+z0-1+mj+0.5,w:cells.length,m:m/3};}

/** the ground shader's part (world.js buildGround): layAt(id, world) gives the floor under a point: its start and its direction */
export const layGLSL=(FW,FH)=>`
vec4 layStreet(vec2 w){ivec2 c=ivec2(clamp(floor((w-flowR.xy)*0.25),vec2(0.0),vec2(${FW-1}.0,${FH-1}.0)));return texelFetch(flowT,ivec2(c.x,${FH-1}-c.y),0);}
vec4 layAt(float id,vec2 w){vec2 g=(w-flowR.xy)*0.25,cf=clamp(floor(g),vec2(0.0),vec2(${FW-1}.0,${FH-1}.0));ivec2 c=ivec2(cf);vec4 q=texelFetch(flowT,ivec2(c.x,${2*FH-1}-c.y),0);
 float hi=floor(q.g/4096.0),z=hi;
 if(!(id>5.5&&id<6.5&&hi>0.5)){float b=floor(q.r/4096.0),c3=q.g-hi*4096.0;z=q.r-b*4096.0;vec2 p=(g-cf-0.5)*4.0;
  if(b>0.5){float o=floor(q.b/4096.0),a=(q.b-o*4096.0)*${(TAU/4096).toFixed(10)};if(dot(p,vec2(cos(a),sin(a)))+o/256.0-8.0>0.0){z=b;c3=0.0;}}
  if(c3>0.5){float o=floor(q.a/4096.0),a=(q.a-o*4096.0)*${(TAU/4096).toFixed(10)};if(dot(p,vec2(cos(a),sin(a)))+o/256.0-8.0>0.0)z=c3;}}
 int n=int(z+0.5);return texelFetch(flowT,ivec2(n%${FW},${2*FH}+n/${FW}),0);}
`;

/** the boards (a tile of 4.48 m along them, 2.24 m across: 16 boards of 14 cm, each cut in two at its own place, every board its own tone,
    fine grain, a pair of screws at each joist). S: the picture's width. grey: for a material with its own colour */
export const DECK_TILE=[4.48,2.24];
export function deckPicture(S,grey=false){const c=document.createElement('canvas');c.width=S;c.height=S/2;const g=c.getContext('2d'),W=S,H=S/2,bh=H/16,px=W/448;/* px: a centimetre */
  let s=20261224;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},R=(a,b)=>a+(b-a)*r();const col=(v,a=1)=>grey?`rgba(${v|0},${v|0},${v|0},${a})`:`rgba(${v|0},${v*0.82|0},${v*0.64|0},${a})`;
  g.fillStyle=grey?'#2a2a2a':'#2a1a10';g.fillRect(0,0,W,H);
  const OFF=[0,7,3,10,5,12,1,8,14,4,11,6,13,2,9,15];/* where each row is cut, in sixteenths of the half tile: never two neighbours close */
  for(let y=0;y<16;y++){const cut=(OFF[y]/16+0.02)*W/2+W*0.02,parts=[[cut,cut+W/2+R(-14,14)*px],[0,cut+W]];parts[1][0]=parts[0][1];const y0=y*bh,gap=Math.max(1,0.5*px);
    for(const [a,b] of parts)for(const sh of [0,-W]){const x0=a+sh,x1=b+sh;if(x1<=0||x0>=W)continue;s=(y*7919+Math.round(a)*31+7)>>>0;for(let i=0;i<4;i++)r();const v=R(150,190);
      g.save();g.beginPath();g.rect(x0+gap*0.6,y0+gap*0.5,x1-x0-gap*1.2,bh-gap);g.clip();g.fillStyle=col(v);g.fillRect(x0,y0,x1-x0,bh);
      for(let i=0;i<26;i++){const gy=y0+R(0,bh),gx=x0+R(-0.1,0.9)*(x1-x0),gl=R(20,130)*px,d=r()<0.6?R(-26,-8):R(6,16);g.strokeStyle=col(v+d,0.5);g.lineWidth=Math.max(0.6,R(0.12,0.4)*px);g.beginPath();g.moveTo(gx,gy);g.quadraticCurveTo(gx+gl/2,gy+R(-0.8,0.8)*px,gx+gl,gy+R(-0.4,0.4)*px);g.stroke();}
      if(r()<0.3){const kx=R(x0+20*px,x1-20*px),ky=y0+R(0.3,0.7)*bh;g.fillStyle=col(v-52,0.7);g.beginPath();g.ellipse(kx,ky,1.6*px,0.9*px,0,0,TAU);g.fill();}
      g.fillStyle='rgba(255,255,255,0.10)';g.fillRect(x0,y0+gap*0.5,x1-x0,Math.max(1,0.5*px));g.fillStyle='rgba(0,0,0,0.12)';g.fillRect(x0,y0+bh-gap*0.5-Math.max(1,0.8*px),x1-x0,Math.max(1,0.8*px));
      g.fillStyle='rgba(25,18,14,0.55)';const J=[];for(let u=0;u<W;u+=W/8)J.push(u+W/16);J.push(x0+2.5*px,x1-2.5*px);for(const u of J)for(const t of [0.27,0.73]){g.beginPath();g.arc(u,y0+t*bh,0.42*px,0,TAU);g.fill();}
      g.restore();}}
  return c;}

/* ---------------------------------------------------------------- the borders of the one metre grid as whole lines (2026-12-28, the owner: "make it look perfectly
   clean and elegant"). Where two surfaces meet, the cells' staircase smoothed by itself still ran like a wave along every border that is not square to the grid.
   Here each border between the same two codes is walked from end to end, cut where it really turns, and every stretch of six metres and more gets the one straight
   line that fits its cells; small turns between two such stretches are eased into a curve. Short bits (a round bed, a tree's square) are left as they were.
   code: a code per cell, 255 = no part in it; ok(c, d, k, q): may this pair of cells be a border; snap(x, z): a point an open end has to meet; 1: it may end where its line ends (a wall, the water); null: it eases out.
   Each line: P its points [x, z], G which of its pieces are fitted, D how far each point is from where the fitting stops, lo and hi the two codes (lo lies on the side
   (-tz, tx) of its direction), box. */
export function gridLines({GW,GH,X0,Z0,code,ok,snap=()=>null,eps=0.8,off=0.62,long=6}){
  const V=GW+1,NX=new Map(),IN=new Map(),add=(a,b,p)=>{const k=a*65536+p,o=NX.get(k);if(o===undefined)NX.set(k,b);else if(typeof o==='number')NX.set(k,[o,b]);else o.push(b);const e=b*65536+p;IN.set(e,(IN.get(e)||0)+1);};
  for(let j=1;j<GH-1;j++){const r=j*GW;for(let i=1;i<GW-1;i++){const k=r+i,c=code[k];if(c===255)continue;let d=code[k+1];if(d!==c&&d!==255&&ok(c,d,k,k+1)){const a=j*V+i+1,b=a+V;if(c<d)add(a,b,c*256+d);else add(b,a,d*256+c);}
    d=code[k+GW];if(d!==c&&d!==255&&ok(c,d,k,k+GW)){const a=(j+1)*V+i,b=a+1;if(d<c)add(a,b,d*256+c);else add(b,a,c*256+d);}}}
  const vx=v=>X0+v%V,vz=v=>Z0+Math.floor(v/V);
  const take=(v,p,from)=>{const k=v*65536+p,o=NX.get(k);if(o===undefined)return -1;if(typeof o==='number'){NX.delete(k);return o;}/* (two cells meeting at a corner: keep to the same side) */let bi=0;if(from>=0){const dx=vx(v)-vx(from),dz=vz(v)-vz(from);for(let i=0;i<o.length;i++)if(dx*(vz(o[i])-dz-vz(v)+dz)-dz*(vx(o[i])-vx(v))>0){bi=i;break;}}const b=o.splice(bi,1)[0];if(!o.length)NX.delete(k);return b;};
  const out=[];const walk=(v0,p)=>{const L=[v0];let v=v0,f=-1;for(;;){const b=take(v,p,f);if(b<0)break;L.push(b);f=v;v=b;if(v===v0)break;}if(L.length>=5)out.push(fit(L,p));};
  const PS=x=>x;/* prefix sums for the line through any stretch */
  const fit=(L,p)=>{let closed=L[0]===L[L.length-1]&&L.length>8;let M=[];for(let i=0;i+1<L.length;i++)M.push([(vx(L[i])+vx(L[i+1]))/2,(vz(L[i])+vz(L[i+1]))/2]);
    if(closed){let cx=0,cz=0;for(const q of M){cx+=q[0]/M.length;cz+=q[1]/M.length;}let b=0,bd=-1;M.forEach((q,i)=>{const d=Math.hypot(q[0]-cx,q[1]-cz);if(d>bd){bd=d;b=i;}});M=M.slice(b).concat(M.slice(0,b));M.push(M[0]);}
    const n=M.length,S=new Float64Array((n+1)*5);for(let i=0;i<n;i++){const x=M[i][0]-M[0][0],z=M[i][1]-M[0][1],o=i*5;S[o+5]=S[o]+x;S[o+6]=S[o+1]+z;S[o+7]=S[o+2]+x*x;S[o+8]=S[o+3]+z*z;S[o+9]=S[o+4]+x*z;}
    const line=(a,b)=>{if(b-a>8){a++;b--;}const m=b-a+1,A=a*5,B=(b+1)*5,sx=(S[B]-S[A])/m,sz=(S[B+1]-S[A+1])/m,xx=(S[B+2]-S[A+2])/m-sx*sx,zz=(S[B+3]-S[A+3])/m-sz*sz,xz=(S[B+4]-S[A+4])/m-sx*sz,t=0.5*Math.atan2(2*xz,xx-zz);let tx=Math.cos(t),tz=Math.sin(t);if((M[b][0]-M[a][0])*tx+(M[b][1]-M[a][1])*tz<0){tx=-tx;tz=-tz;}return [sx+M[0][0],sz+M[0][1],tx,tz];};
    const most=(l,a,b)=>{let m=0;for(let i=a;i<=b;i++){const d=Math.abs(-(M[i][0]-l[0])*l[3]+(M[i][1]-l[1])*l[2]);if(d>m)m=d;}return m;};
    let B=[0];{const st=[[0,n-1]];const K=new Uint8Array(n);K[0]=K[n-1]=1;if(closed){K[n>>1]=1;st[0]=[0,n>>1];st.push([n>>1,n-1]);}while(st.length){const [a,b]=st.pop();if(b-a<2)continue;const ax=M[a][0],az=M[a][1],dx=M[b][0]-ax,dz=M[b][1]-az,l=Math.hypot(dx,dz)||1e-6;let md=0,m=-1;for(let i=a+1;i<b;i++){const d=Math.abs((M[i][0]-ax)*dz-(M[i][1]-az)*dx)/l;if(d>md){md=d;m=i;}}if(md>eps){K[m]=1;st.push([a,m],[m,b]);}}B=[];for(let i=0;i<n;i++)if(K[i])B.push(i);}
    /* (joined again as far as one line serves: a gentle slant comes as runs of ten metres and a step, and any two of them alone fit no line) */
    {const O=[0];let i=0;while(i<B.length-1){let b=i+1,miss=0;for(let j=i+2;j<B.length&&miss<9;j++){if(most(line(B[i],B[j]),B[i],B[j])<=(B[j]-B[i]>14?off+0.16:off)){b=j;miss=0;}else miss++;}i=b;O.push(B[i]);}B=O;}
    for(let i=1;i<B.length-1;){if(most(line(B[i-1],B[i+1]),B[i-1],B[i+1])<=off){B.splice(i,1);i=Math.max(1,i-1);}else i++;}
    /* (each cut moved to where the two lines beside it fit best) */
    for(let t=0;t<2;t++)for(let i=1;i<B.length-1;i++){const a=B[i-1],c=B[i+1];let b=B[i],be=1e9;for(let q=Math.max(a+2,B[i]-4);q<=Math.min(c-2,B[i]+4);q++){const e=most(line(a,q),a,q)+most(line(q,c),q,c);if(e<be-1e-6){be=e;b=q;}}B[i]=b;}
    const LN=[],GD=[];for(let i=0;i+1<B.length;i++){const l=line(B[i],B[i+1]);LN.push(l);GD.push(most(l,B[i],B[i+1])<=0.85&&B[i+1]-B[i]>2);}
    const on=(l,q)=>{const u=(q[0]-l[0])*l[2]+(q[1]-l[1])*l[3];return [l[0]+l[2]*u,l[1]+l[3]*u];},E=[];
    const e0=closed?M[0]:[vx(L[0]),vz(L[0])],e1=closed?M[0]:[vx(L[L.length-1]),vz(L[L.length-1])],s0=closed?null:snap(...e0),s1=closed?null:snap(...e1);E.push(Array.isArray(s0)?s0:on(LN[0],e0));
    for(let i=1;i+1<B.length;i++){const a=LN[i-1],b=LN[i],c=a[2]*b[3]-a[3]*b[2],q=M[B[i]];let v=null;if(Math.abs(c)>0.1){const t=((b[0]-a[0])*b[3]-(b[1]-a[1])*b[2])/c;v=[a[0]+a[2]*t,a[1]+a[3]*t];if(Math.hypot(v[0]-q[0],v[1]-q[1])>1.7)v=null;}if(!v){const g=on(a,q),h=on(b,q);v=[(g[0]+h[0])/2,(g[1]+h[1])/2];}E.push(v);}
    E.push(Array.isArray(s1)?s1:on(LN[LN.length-1],e1));if(closed){const a=LN[LN.length-1],b=LN[0],c=a[2]*b[3]-a[3]*b[2];if(Math.abs(c)>0.1){const t=((b[0]-a[0])*b[3]-(b[1]-a[1])*b[2])/c,v=[a[0]+a[2]*t,a[1]+a[3]*t];if(Math.hypot(v[0]-M[0][0],v[1]-M[0][1])<1.7){E[0]=v;E[E.length-1]=v;}}}
    const m=LN.length,len=i=>Math.hypot(E[i+1][0]-E[i][0],E[i+1][1]-E[i][1]),dir=i=>{const l=len(i)||1e-6;return [(E[i+1][0]-E[i][0])/l,(E[i+1][1]-E[i][1])/l];},bend=i=>{const a=dir(i-1),b=dir(i);return Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1])));};
    const ln=[];for(let i=0;i<m;i++)ln.push(len(i));const G0=GD.map((g,i)=>g&&ln[i]>=long),G1=G0.map((g,i)=>g||GD[i]&&ln[i]>=3.2&&(i>0&&G0[i-1]&&bend(i)<0.7||i+1<m&&G0[i+1]&&bend(i+1)<0.7));
    /* the turns eased */
    const P=[E[0]],G=[];for(let i=0;i<m;i++){const nx=i+1<m,t=nx?bend(i+1):9;if(nx&&G1[i]&&G1[i+1]&&t<1.05&&t>0.025){const a=dir(i),b=dir(i+1),q=E[i+1],d=Math.min(ln[i]*0.48,ln[i+1]*0.48,t<0.2?5:3.5),A=[q[0]-a[0]*d,q[1]-a[1]*d],C=[q[0]+b[0]*d,q[1]+b[1]*d];P.push(A);G.push(1);for(let k=1;k<=5;k++){const u=k/5,w=1-u;P.push([w*w*A[0]+2*w*u*q[0]+u*u*C[0],w*w*A[1]+2*w*u*q[1]+u*u*C[1]]);G.push(1);}}else{P.push(E[i+1]);G.push(G1[i]?1:0);}}
    /* how far each point is from where the fitting stops */
    const N=P.length,D=new Float32Array(N).fill(1e9);if(!closed){if(!s0)D[0]=0;if(!s1)D[N-1]=0;}for(let i=0;i<N-1;i++)if(!G[i]){D[i]=0;D[i+1]=0;}for(let t=0;t<2;t++){for(let i=1;i<N;i++)D[i]=Math.min(D[i],D[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));for(let i=N-2;i>=0;i--)D[i]=Math.min(D[i],D[i+1]+Math.hypot(P[i][0]-P[i+1][0],P[i][1]-P[i+1][1]));}
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);}return {P,G,D,closed,lo:Math.floor(p/256),hi:p%256,box:[x0,z0,x1,z1],any:G.some(Boolean)};};
  /* open lines from their first point, then the rings */
  const ST=[];for(const [k,o] of NX){const n=typeof o==='number'?1:o.length,i=IN.get(k)||0;for(let q=i;q<n;q++)ST.push(k);}for(const k of ST)if(NX.has(k))walk(Math.floor(k/65536),k%65536);for(const k of [...NX.keys()])while(NX.has(k))walk(Math.floor(k/65536),k%65536);
  return out.filter(l=>l.any);}
/* the nearest place on such a line: [distance, + on the lo side; the point there; the normal toward the lo side; is that piece fitted; how much of the fitting holds
   there (0 where it stops .. 1)] or null further off than r */
export function onLine(L,x,z,r=3,i0=0,i1=1e9){const b=L.box;if(x<b[0]-r||x>b[2]+r||z<b[1]-r||z>b[3]+r)return null;const P=L.P,n=P.length;let bd=r,bi=-1,bu=0;for(let i=Math.max(0,i0);i+1<n&&i<i1;i++){const ax=P[i][0],az=P[i][1],dx=P[i+1][0]-ax,dz=P[i+1][1]-az,l2=dx*dx+dz*dz;if(l2<1e-8)continue;let u=((x-ax)*dx+(z-az)*dz)/l2;u=u<0?0:u>1?1:u;const d=Math.hypot(x-ax-dx*u,z-az-dz*u);if(d<bd){bd=d;bi=i;bu=u;}}
  if(bi<0)return null;const N=i=>{const l=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1])||1e-6;return [-(P[i+1][1]-P[i][1])/l,(P[i+1][0]-P[i][0])/l];};let [nx,nz]=N(bi);const end=bu<=0?bi-1:bu>=1?bi+1:-9;if(end!==-9){let e=end;if(L.closed)e=(e+n-1)%(n-1);if(e>=0&&e<n-1){const q=N(e);nx+=q[0];nz+=q[1];const l=Math.hypot(nx,nz)||1e-6;nx/=l;nz/=l;}else{/* (past an open end) */if(bd>0.3)return null;}}
  const px=P[bi][0]+(P[bi+1][0]-P[bi][0])*bu,pz=P[bi][1]+(P[bi+1][1]-P[bi][1])*bu,s=(x-px)*nx+(z-pz)*nz,l=Math.hypot(P[bi+1][0]-P[bi][0],P[bi+1][1]-P[bi][1]),D=Math.min(L.D[bi]+l*bu,L.D[bi+1]+l*(1-bu)),w=Math.max(0,Math.min(1,D/2));return [s<0?-bd:bd,px,pz,nx,nz,!!L.G[bi],w*w*(3-2*w)];}
