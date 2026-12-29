// ============================================================================
//  MIKO - the paths off the streets, and the footbridges (2026-12-28, the owner: "focus on the roads off roads not the roads with names but
//  off road paths, and bridges. they all need to be perfect ... perfectly clean and elegant. make the terrain flat in these areas and make it
//  have concrete so miko can skate in them").
//
//  One way of making a path, for all of them (the Old Port, the piers, the canal mouth, Silo no 5, the tracks, Champ-de-Mars, Place Vauquelin):
//    plan    the mapped line, its corners rounded, one width all along
//    stamp   its cells are pavement to the game (concrete: Miko rolls, her paws and wheels sound right)
//    level   the ground under it: flat across, one smooth profile along, the same height where paths meet, eased back into the lawn beside it
//    draw    the ground's own shader draws it from the line itself, not from the 1 m cells: true edges, a thin border, saw cuts square to the
//            path, rounded inner corners where two meet. No extra mesh, no extra draw call, nothing to flicker against the ground
//  Real layout only: every line is OpenStreetMap's. ?paths=0 brings the old ones back (to weigh the before).
// ============================================================================
import {WK,planWalk,walkFloor,walkPieces,pitPieces,onSteps,WALK_GLSL} from './stonewalk.js';/* (the walk of large stones by the tugboat) */
const ON=!(typeof location!=='undefined'&&/[?&]paths=0\b/.test(location.search));
export const PATHS={on:ON,roads:[],extra:[],segs:[],stat:{},err:null};if(typeof window!=='undefined')window.__paths=PATHS;
const hyp=Math.hypot,clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const pip=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
/* the waterfront from the Clock Tower to the canal below Rue Mill, east of the streets; and Champ-de-Mars with Place Vauquelin above it */
export const AREAS=[[[455,-760],[440,-560],[352,-318],[276,-130],[215,95],[205,250],[208,420],[262,520],[283,640],[283,920],[300,950],[235,1300],[232,1420],[600,1420],[600,500],[860,500],[860,-900],[770,-900],[640,-760]],
  [[-10,-330],[60,-500],[230,-420],[205,-390],[120,-262]]];
export const inPaths=(x,z)=>AREAS.some(A=>pip(A,x,z));
const KINDS=/^(footway|path|cycleway|pedestrian|track)$/;
const lenOf=P=>{let L=0;for(let i=0;i+1<P.length;i++)L+=hyp(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);return L;};
const midOf=P=>{let L=lenOf(P)/2;for(let i=0;i+1<P.length;i++){const l=hyp(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);if(l>=L){const t=l?L/l:0;return [P[i][0]+(P[i+1][0]-P[i][0])*t,P[i][1]+(P[i+1][1]-P[i][1])*t];}L-=l;}return P[P.length-1];};
const key=p=>Math.round(p[0]*5)+','+Math.round(p[1]*5);

/* a mapped way that is no street and no footpath by name, but is one on the ground: the park's and the silo's unnamed service ways, and the "sidewalks" that run through the lawns away from any street */
const inBox=(m,a,b,c,d)=>m[0]>a&&m[0]<b&&m[1]>c&&m[1]<d;
function wayToo(r,m,L,streets,proms){if(r.k==='service')return !r.n&&!r.b&&r.w<=3.6&&!inBox(m,330,700,120,260)&&(r.sf?r.sf!=='asphalt':L>14)||(r.k==='service'&&hyp(m[0]-283,m[1]-470)<6);
  if(r.k==='steps')return m[0]>300&&m[0]<480&&m[1]>525&&m[1]<905;/* (the canal mouth's flights of a step or two, which buildSteps leaves out: a slope of the same concrete) */
  if(r.k==='sidewalk'&&!r.n&&!r.b&&L>3&&m[0]>240){if(proms.some(([ax,az,bx,bz])=>{const dx=bx-ax,dz=bz-az,u=clamp(((m[0]-ax)*dx+(m[1]-az)*dz)/(dx*dx+dz*dz||1),0,1);return hyp(m[0]-ax-dx*u,m[1]-az-dz*u)<11;}))return false;/* (the Promenade's own edge: its long benches stand there) */const Q=every(r.pts||r.p,3);let far=0;for(const q of Q){let ok=true;for(const [ax,az,bx,bz,h] of streets){const dx=bx-ax,dz=bz-az,u=clamp(((q[0]-ax)*dx+(q[1]-az)*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(q[0]-ax-dx*u,q[1]-az-dz*u)<h+4){ok=false;break;}}if(ok)far++;}return far>Q.length*0.45;}
  return false;}
/* which roads of the map are paths of ours, and their lines with the corners rounded. fin 0: concrete, 1: a marked bike way, asphalt as it is */
/* off the water: a spot too near it is moved straight inland, three metres at most (the map's line on a lock wall is often a metre out over the edge of ours) */
function inland(x,z,R,wet){const x0=x,z0=z;for(let i=0;i<9;i++){let dx=0,dz=0;for(let a=0;a<16;a++){const c=Math.cos(a*Math.PI/8),s=Math.sin(a*Math.PI/8);for(const q of [0.5,1])if(wet(x+c*R*q,z+s*R*q)){dx-=c/q;dz-=s/q;}}const l=hyp(dx,dz);if(l<0.6)break;x+=dx/l*0.4;z+=dz/l*0.4;if(hyp(x-x0,z-z0)>3)break;}return [x,z];}
const every=(P,st)=>{const O=[P[0]];for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.round(hyp(b[0]-a[0],b[1]-a[1])/st));for(let k=1;k<=n;k++)O.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}return O;};
/* (2026-12-28, round 2) lines set right by hand. Rue Mill's bridge is wider here than on the map, arches and rails unbroken along both its sides: the footway by the lock ran up against
   them, half under the deck. It now comes down its north side to the landing of the footbridge, and begins again south of the bridge; the bridge is crossed at its ends.
   And two short stretches the map leaves out between two pieces of one path along Rue de la Commune. [Check] both on the spot */
const MORE=[[[223.8,176.1],[224.1,190],[224.7,200],[225,215],[226,225],[226.3,235],[226.7,236.7]],[[239.2,63.4],[238,70],[236.5,75],[235.5,80],[234,86],[232.4,92.1]]];
function setRight(roads,prep){const near=(p,x,z,r)=>hyp(p[0]-x,p[1]-z)<r,put=(r,L)=>{r.pts=r.p=L;if(prep)prep(r);};let n=0;
  for(const r of roads){const P=r.pts||r.p;if(!P||P.length<2||r.veh||r.b)continue;const a=P[0],b=P[P.length-1],q=[a,b];
    if(q.some(p=>near(p,371,953.4,1.5))&&q.some(p=>near(p,363.8,1012.5,1.5))){const O=(a[1]<b[1]?P:P.slice().reverse()).filter(p=>p[1]>982);put(r,[[367,980.7],...O]);n++;}
    else if(q.some(p=>near(p,367.5,968.3,0.8))&&q.some(p=>near(p,360.1,963.4,2))){put(r,[[373.7,947.5],[371,953.4],[368.8,962.2],[368.3,965.2]]);n++;}
    else if(q.some(p=>near(p,367.5,968.3,0.8))&&q.some(p=>near(p,375.5,971,2.2))){put(r,[[376.4,971.2],[374.1,969.3],[371,967.1],[368.3,965.2]]);n++;}}
  PATHS.stat.setRight=n;}
/* (once planned: the footway by the lock's round house, whose wall stands a metre further out here than on the map; and the one that ended against Rue Mill's railing: it ends on the pavement there) */
function setRight2(prep){const near=(p,x,z,r)=>hyp(p[0]-x,p[1]-z)<r;let n=0;for(const r of PATHS.roads){const P=r.pts||r.p,q=[P[0],P[P.length-1]];if(r.b)continue;let O=null;
    if(q.some(p=>near(p,360.5,699.3,1.5))&&q.some(p=>near(p,363.2,660.7,1.5)))O=every(P,1).filter((p,i,a)=>i===0||i===a.length-1||p[1]<675&&i%2===0||P.some(o=>near(o,p[0],p[1],0.1))).map(p=>[p[0]+1.2*smooth(673,667,p[1]),p[1]]);
    else if(q.some(p=>near(p,343.5,962.1,0.8))&&!q.some(p=>near(p,343.5,955.1,1.5))){O=P.filter(p=>!near(p,343.5,962.1,0.8));if(!O.length)continue;if(near(P[0],343.5,962.1,0.8))O.unshift([342.2,961.9]);else O.push([342.2,961.9]);}
    /* (Rue Duke's footway began with a little jog: a strip of road showed between it and its kerb) */
    else if(q.some(p=>near(p,303.3,1048.3,0.5))&&q.some(p=>near(p,300.8,1069.2,1.5))){O=P.filter(p=>p[1]>1051);if(!O.length)continue;if(P[0][1]<P[P.length-1][1])O.unshift([304.5,1048.3]);else O.push([304.5,1048.3]);}
    if(O){r.pts=r.p=O;if(prep)prep(r);n++;}}PATHS.stat.setRight+=n;}
/* a flight that climbs to a path from its side is mapped up to the path's middle line: its top steps stood on the concrete, and the board stopped at them. It ends at the path's edge */
function trimFlights(roads,prep){let n=0;const SG=[];for(const r of PATHS.roads){if(r.b)continue;const P=r.pts||r.p;for(let i=0;i+1<P.length;i++)SG.push([P[i],P[i+1],r]);}
  for(const r of roads){if(r.k!=='steps'||r.sk)continue;let P=(r.pts||r.p||[]).map(q=>q.slice());if(P.length<2)continue;const L=lenOf(P);let any=0;for(const e of [0,1]){if(e)P.reverse();const [x,z]=P[0];let h=0;for(const [a,b,w] of SG){const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(x-a[0]-dx*u,z-a[1]-dz*u)>0.5)continue;const Q=w.pts||w.p,h2=w.skw/2;if(hyp(x-Q[0][0],z-Q[0][1])<h2+0.6||hyp(x-Q[Q.length-1][0],z-Q[Q.length-1][1])<h2+0.6){h=0;break;}
          const l=hyp(dx,dz)||1,m=P[1],ml=hyp(m[0]-x,m[1]-z)||1,si=Math.abs((m[0]-x)/ml*dz/l-(m[1]-z)/ml*dx/l);if(si>0.5)h=Math.max(h,(h2+0.06)/si);}
      if(h>0&&h<L-1.2){let t=h;while(P.length>2&&hyp(P[1][0]-P[0][0],P[1][1]-P[0][1])<=t){t-=hyp(P[1][0]-P[0][0],P[1][1]-P[0][1]);P.shift();}const l=hyp(P[1][0]-P[0][0],P[1][1]-P[0][1])||1;P[0]=[P[0][0]+(P[1][0]-P[0][0])*t/l,P[0][1]+(P[1][1]-P[0][1])*t/l];any++;}if(e)P.reverse();}
    if(any){r.pts=r.p=P;r.cutEnd=1;if(prep)prep(r);n++;}}
  PATHS.stat.flights=n;}
export function planPaths({roads,prep,keepOut=()=>false,wet=()=>false,own=()=>false}){if(PATHS.done)return;PATHS.done=true;try{if(ON)setRight(roads,prep);
  const use=new Map();for(const r of roads)for(const p of r.pts||r.p||[]){const k=key(p);use.set(k,(use.get(k)||0)+1);}
  const bEnd=new Set();for(const r of roads)if(r.b&&!r.veh)for(const q of [(r.pts||r.p)[0],(r.pts||r.p)[(r.pts||r.p).length-1]])bEnd.add(key(q));
  const proms=[];for(const r of roads)if(r.k==='pedestrian'&&/^Promenade/i.test(r.n||'')){const P=r.pts||r.p;for(let i=0;P&&i+1<P.length;i++)proms.push([...P[i],...P[i+1]]);}
  const streets=[];for(const r of roads)if(r.veh&&(r.k!=='service'||(r.n&&!/King Edward/.test(r.n))||r.sf==='asphalt'&&r.w>4)){const P=r.pts||r.p;for(let i=0;P&&i+1<P.length;i++)if(inPaths(P[i][0],P[i][1])||inPaths(P[i][0]+25,P[i][1])||inPaths(P[i+1][0]+25,P[i+1][1]))streets.push([P[i][0],P[i][1],P[i+1][0],P[i+1][1],(r.w||8)/2]);}
  /* (the point's path runs into the side wall of the ramp to the water: it stops short of the wall. [Check] how the two really meet) */
  if(ON)for(const r of roads){const P=r.pts||r.p;if(r.k!=='path'||!P||P.length<2)continue;const m=midOf(P);if(hyp(m[0]-511,m[1]-552)>3)continue;const O=every(P,1).filter(q=>!(q[0]<479.5&&q[1]>555.5));if(O.length>1){r.pts=r.p=O.filter((q,i)=>i===0||i===O.length-1||i%3===0);if(prep)prep(r);}}
  const under=ON?planWalk(roads,prep):new Set();
  for(const r of roads){const P=r.pts||r.p;if(!P||P.length<2)continue;const L=lenOf(P);if(L<1.2)continue;const m=midOf(P);if(!inPaths(m[0],m[1])||keepOut(r,m)||under.has(r))continue;if((r.veh||!KINDS.test(r.k))&&!wayToo(r,m,L,streets,proms))continue;
    r.sk=1;r.fin=r.k==='cycleway'&&/^(Rue|Piste|Place|Boulevard)/.test(r.n||'')?1:0;r.skw=r.k==='pedestrian'?r.w:r.fin?Math.max(2.6,r.w):r.k==='service'?3.5:inBox(m,134,151,-460,-434)&&L<120?2.2/* (the little zigzag down from Place Vauquelin: its runs lie three metres apart) */:3;r.plain=r.k==='pedestrian'&&!!r.n;/* (the Promenade: its own kerbs and bands are laid by buildPromenade, only its floor is concrete) */PATHS.roads.push(r);r.p0=P.map(q=>q.slice());
    if(!ON)continue;
    /* a bridge that crosses no water (or hardly any of it) is a path on the ground: its slab lay in the lawn. A long one over low ground keeps its deck, end to end */
    if(r.b){const Q=every(P,1);let w=0;for(const q of Q)if(wet(q[0],q[1]))w++;if(own(r))r.pb=0;else if(!w){r.b=0;r.wasb=1;}else{r.pb=1;if(L>=90)r.deckAll=1;
        /* its two ends carried on to firm ground */const O=P.map(q=>q.slice());for(const e of [0,1]){const a=e?O[O.length-1]:O[0],b=e?O[O.length-2]:O[1],l=hyp(a[0]-b[0],a[1]-b[1])||1,tx=(a[0]-b[0])/l,tz=(a[1]-b[1])/l;let t=0;while(t<5&&wet(a[0]+tx*t,a[1]+tz*t))t+=0.25;if(t>0&&t<5){a[0]+=tx*(t+0.5);a[1]+=tz*(t+0.5);}}r.pts=r.p=O;}}
    if(!r.b){const Q=every(P,1),W2=Q.map((q,i)=>(i===0||i===Q.length-1)&&bEnd.has(key(q))?q:inland(q[0],q[1],2.4,wet));let mv=0,w2=0;for(let i=0;i<Q.length;i++){if(hyp(W2[i][0]-Q[i][0],W2[i][1]-Q[i][1])>0.05)mv++;if(wet(W2[i][0],W2[i][1]))w2++;}
      const lost=()=>{r.sk=0;PATHS.roads.pop();(PATHS.inWater||(PATHS.inWater=[])).push([Math.round(m[0]),Math.round(m[1]),Math.round(L),r.sf||'']);};
      if(w2>Q.length*0.5){lost();continue;}
      if(mv||w2){/* (what stays over the water is left out: the longest dry stretch is the path; the moved line evened out, and thinned back to its bends) */let S=W2;if(w2){let b0=0,b1=-1,i=0;while(i<S.length){if(wet(S[i][0],S[i][1])){i++;continue;}let j=i;while(j+1<S.length&&!wet(S[j+1][0],S[j+1][1]))j++;if(j-i>b1-b0){b0=i;b1=j;}i=j+1;}if(b1-b0<4){lost();continue;}S=S.slice(b0,b1+1);}
        for(let k=0;k<4;k++)S=S.map((q,i)=>i===0||i===S.length-1?q:[(S[i-1][0]+q[0]*2+S[i+1][0])/4,(S[i-1][1]+q[1]*2+S[i+1][1])/4]);r.moved=1;r.pts=r.p=S.filter((q,i)=>i===0||i===S.length-1||i%3===0);if(prep)prep(r);continue;}}
    /* rounded corners: every bend that is only a bend (no other way joins there) becomes a short curve */
    if(P.length>2&&!r.b){const O=[P[0]];for(let i=1;i+1<P.length;i++){const a=P[i-1],b=P[i],c=P[i+1],l1=hyp(b[0]-a[0],b[1]-a[1]),l2=hyp(c[0]-b[0],c[1]-b[1]);if(l1<0.3||l2<0.3){O.push(b);continue;}
        const dot=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(l1*l2);if((use.get(key(b))||0)>1||dot>0.998){O.push(b);continue;}
        const t=Math.min(3.2,l1*0.48,l2*0.48),p=[b[0]+(a[0]-b[0])*t/l1,b[1]+(a[1]-b[1])*t/l1],q=[b[0]+(c[0]-b[0])*t/l2,b[1]+(c[1]-b[1])*t/l2],n=dot>0.9?2:dot>0.5?4:6;
        for(let k=0;k<=n;k++){const u=k/n,v=1-u;O.push([p[0]*v*v+b[0]*2*u*v+q[0]*u*u,p[1]*v*v+b[1]*2*u*v+q[1]*u*u]);}}
      O.push(P[P.length-1]);r.pts=r.p=O;}
    if(prep)prep(r);}
  for(const r of WK.roads){r.p0=r.p.map(q=>q.slice());PATHS.roads.push(r);PATHS.extra.push(r);}
  if(ON)for(const pts of MORE){const r={k:'footway',n:'',w:2,sw:0,b:0,veh:false,sf:'concrete',s:0,cob:0,pts,p:pts,sk:1,fin:0,skw:2,more:1};if(prep)prep(r);r.sw=0;r.sk=1;r.p0=pts.map(q=>q.slice());PATHS.roads.push(r);PATHS.extra.push(r);}
  if(ON)setRight2(prep);
  /* (curves drawn with no more points than they need, 5 cm off at most: fewer pieces where paths meet. Points where another path ends stay) */
  if(ON){const E=new Set();for(const r of PATHS.roads){const P=r.pts||r.p;E.add(key(P[0]));E.add(key(P[P.length-1]));}let a0=0,a1=0;
    for(const r of PATHS.roads){const P=r.pts||r.p;if(r.pb||r.plain||r.stone||P.length<4)continue;a0+=P.length;const K=new Uint8Array(P.length);K[0]=K[P.length-1]=1;for(let i=1;i<P.length-1;i++)if(E.has(key(P[i])))K[i]=1;
      const cut=(a,b)=>{if(b-a<2)return;const dx=P[b][0]-P[a][0],dz=P[b][1]-P[a][1],l=hyp(dx,dz)||1;let m=0,w=-1;for(let i=a+1;i<b;i++){const d=hyp(dx,dz)<0.01?hyp(P[i][0]-P[a][0],P[i][1]-P[a][1]):Math.abs((P[i][0]-P[a][0])*dz-(P[i][1]-P[a][1])*dx)/l;if(d>m){m=d;w=i;}}if(m>0.05){K[w]=1;cut(a,w);cut(w,b);}};
      let a=0;for(let i=1;i<P.length;i++)if(K[i]){cut(a,i);a=i;}const O=P.filter((q,i)=>K[i]);a1+=O.length;if(O.length<P.length){r.pts=r.p=O;if(prep)prep(r);}}PATHS.stat.points=[a0,a1];}
  if(ON)trimFlights(roads,prep);
  PATHS.stat.planned=PATHS.roads.length;PATHS.stat.bridges=PATHS.roads.filter(r=>r.b).length;PATHS.stat.metres=Math.round(PATHS.roads.reduce((s,r)=>s+lenOf(r.pts||r.p),0));
}catch(e){PATHS.err='plan: '+e;console.warn('[paths]',e);}}

/* a grid of the paths' straight pieces, for "how far to the nearest path" */
let GR=null;const GC=8;
function grid(){if(GR)return GR;GR=new Map();for(const r of PATHS.roads)for(const g of r.seg||[]){const R=r.skw/2+6;for(let i=Math.floor((Math.min(g.ax,g.bx)-R)/GC);i<=Math.floor((Math.max(g.ax,g.bx)+R)/GC);i++)for(let j=Math.floor((Math.min(g.az,g.bz)-R)/GC);j<=Math.floor((Math.max(g.az,g.bz)+R)/GC);j++){const k=i*65536+j;let a=GR.get(k);if(!a)GR.set(k,a=[]);a.push([r,g]);}}return GR;}
/** how far outside the nearest path's edge a spot is (minus: on it); 99 when none is near. pad: bridges too unless false */
export function pathGap(x,z,bridges=true){if(!ON)return 99;const a=grid().get(Math.floor(x/GC)*65536+Math.floor(z/GC));if(!a)return 99;let d=99;for(const [r,g] of a){if(!bridges&&r.b)continue;const px=x-g.ax,pz=z-g.az,u=clamp(px*g.tx+pz*g.tz,0,g.l),e=hyp(px-g.tx*u,pz-g.tz*u)-r.skw/2;if(e<d)d=e;}return d;}

/** a lamp, a bench, a bin mapped on a path: beside it, at the nearest free spot (null when there is none) */
export function offPath(x,z,pad=0.45,ok=()=>true){if(!ON||pathGap(x,z,false)>=pad)return [x,z];for(let R=0.4;R<=5;R+=0.4)for(let k=0;k<16;k++){const a=k*Math.PI/8,X=x+Math.cos(a)*R,Z=z+Math.sin(a)*R;if(pathGap(X,Z)>=pad&&ok(X,Z))return [X,Z];}return null;}

/* ---------------------------------------------------------------- the ground under them
   Every path is walked at one metre a step; the steps are joined into one net (paths that meet share a step), the net is pulled smooth with
   its ends held where they touch a street, a stair or a bridge, and the ground's own nodes are laid on it: level across, and eased back
   into the land beside over a few metres. */
export function levelPaths({ELEV,EX0,EZ0,EW,EH,maskAt,M,terrainAt,floorAt=terrainAt,roads,nearRail=()=>false,side=()=>false,cap=()=>NaN}){if(!ON||!ELEV)return;try{const t0=performance.now();
  const N=[],CELL=new Map(),ck=(x,z)=>Math.floor(x/2)*65536+Math.floor(z/2);
  const find=(x,z,r)=>{let b=-1,bd=r;const i=Math.floor(x/2),j=Math.floor(z/2);for(let a=i-1;a<=i+1;a++)for(let c=j-1;c<=j+1;c++)for(const n of CELL.get(a*65536+c)||[]){const d=hyp(N[n].x-x,N[n].z-z);if(d<bd){bd=d;b=n;}}return b;};
  const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1];},hard=m=>m===M.ROAD;
  const LK=[];/* links: a, b, length */
  for(const r of PATHS.roads){if(!r.seg||!r.L)continue;const half=r.skw/2,wide=half+(r.plain&&/^Promenade du vieux/i.test(r.n||'')?2.1:0)/* (with the bands of slabs along its two sides, half sunk in the lawn where it rose) */,n=Math.max(1,Math.round(r.L)),ids=[];
    for(let i=0;i<=n;i++){const s=r.L*i/n;let g=r.seg[r.seg.length-1];for(const q of r.seg)if(s<=q.s0+q.l){g=q;break;}const u=clamp(s-g.s0,0,g.l),x=g.ax+g.tx*u,z=g.az+g.tz*u,m=maskAt(x,z);
      let id=find(x,z,i===0||i===n?0.9:0.45);if(id<0){id=N.length;const H=[];for(const o of [-0.7,0,0.7]){const X=x-g.tz*half*o,Z=z+g.tx*half*o,mm=maskAt(X,Z);if(mm!==M.WATER&&mm!==M.BLD)H.push(floorAt(X,Z));}
        N.push({x,z,h:H.length?med(H):floorAt(x,z),fix:0,wet:m===M.WATER||m===M.BRIDGE||!!r.deckAll,w:wide,l:[]});let a=CELL.get(ck(x,z));if(!a)CELL.set(ck(x,z),a=[]);a.push(id);}
      const q=N[id];q.w=Math.max(q.w,wide);if(hard(m)||side(x,z)||cap(x,z)===cap(x,z))q.fix=1;if(r.Y){const y=r.Y(x,z);if(y===y){q.h=y;q.fix=1;q.set=1;}}ids.push(id);}
    /* (an end that runs onto a road lies as high as the road there: the board stopped at a little bank) */
    if(!r.b&&!r.deckAll)for(const e of [0,1]){const g=e?r.seg[r.seg.length-1]:r.seg[0],q=N[ids[e?ids.length-1:0]],X=e?g.bx+g.tx*0.9:g.ax-g.tx*0.9,Z=e?g.bz+g.tz*0.9:g.az-g.tz*0.9;if(q.fix||q.wet||!hard(maskAt(X,Z)))continue;const h=floorAt(X,Z);if(Math.abs(h-q.h)<0.7){q.h=h;q.fix=1;}}
    for(let i=0;i+1<ids.length;i++)if(ids[i]!==ids[i+1])LK.push([ids[i],ids[i+1],hyp(N[ids[i]].x-N[ids[i+1]].x,N[ids[i]].z-N[ids[i+1]].z)]);}
  /* (a mapped flight made into a ramp ends a pace or two short of the way it climbs to: joined to it) */
  for(const r of PATHS.roads){if(r.k!=='steps'||!r.seg||!r.L)continue;const P=r.pts||r.p;for(const p of [P[0],P[P.length-1]]){const id=find(p[0],p[1],1.2);if(id<0||N[id].wet)continue;let b=-1,bd=3.2;const near=new Set([id]);for(const [u,v] of LK){if(near.has(u))near.add(v);else if(near.has(v))near.add(u);}
      for(let i=0;i<N.length;i++){if(near.has(i)||N[i].wet)continue;const d=hyp(N[i].x-N[id].x,N[i].z-N[id].z);if(d<bd){bd=d;b=i;}}if(b>=0&&bd>0.5)LK.push([id,b,bd]);}}
  /* a stair's foot and head keep their height */
  const HD=[];for(const r of roads){if(r.k!=='steps'||r.sk||!r.p)continue;for(const p of [r.p[0],r.p[r.p.length-1]]){const id=find(p[0],p[1],r.cutEnd?1.95:1.2);if(id>=0)HD.push(id);}}
  for(const [a,b,l] of LK){const A=N[a],B=N[b];if(A.wet!==B.wet){const d=A.wet?B:A;d.fix=1;d.br=1;continue;}if(A.wet)continue;A.l.push([b,l]);B.l.push([a,l]);}/* (where a deck begins the ground keeps the quay's own height) */
  /* (a flight's head lies on the way it leads to, three to eight metres on, not on the bank it climbs: buildSteps cuts the bank to the flight) */
  for(const i of HD){const D=new Map([[i,0]]),Q=[i],H=[];while(Q.length){const a=Q.shift(),d=D.get(a);if(d>3)H.push(N[a].h);for(const [b,l] of N[a].l)if(d+l<8&&!D.has(b)){D.set(b,d+l);Q.push(b);}}
    if(H.length>2){const h=med(H);if(Math.abs(h-N[i].h)>0.5)N[i].h=h;}N[i].fix=1;for(const [b] of N[i].l)if(!N[b].fix&&Math.abs(N[b].h-N[i].h)>1)N[b].h=N[i].h;}
  /* (a path along a quay lies flush with its coping, not in a dip behind it) */
  for(const q of N){if((q.fix&&!q.set)||q.wet||q.set)continue;let b=NaN,bd=1e9;for(let a=0;a<16;a++)for(let d=0.5;d<=q.w+1.3;d+=0.4){const X=q.x+Math.cos(a*Math.PI/8)*d,Z=q.z+Math.sin(a*Math.PI/8)*d,v=cap(X,Z);if(v===v){if(d<bd){bd=d;b=v;}break;}}if(b===b&&Math.abs(b-q.h)<1){q.h=b-0.02;q.fix=1;q.by=1;}}
  /* (its foot flush with the coping it lands on: a few centimetres low, the ground dipped behind the quay's edge and the edge showed through the paving) */
  for(const q of N){if(!q.br||q.set)continue;let b=NaN,bd=1e9;for(let a=0;a<16;a++)for(let d=0;d<=q.w+1.3;d+=0.4){const v=cap(q.x+Math.cos(a*Math.PI/8)*d,q.z+Math.sin(a*Math.PI/8)*d);if(v===v){if(d<bd){bd=d;b=v;}break;}}if(b===b&&Math.abs(b-q.h)<0.6)q.h=b-0.02;}
  /* (a footbridge lands on the quay, not down its bank: its foot comes up to the ground three to nine metres on) */
  for(let i=0;i<N.length;i++){if(!N[i].br)continue;const D=new Map([[i,0]]),Q=[i],H=[];while(Q.length){const a=Q.shift(),d=D.get(a);if(d>3)H.push(N[a].h);for(const [b,l] of N[a].l)if(d+l<9&&!D.has(b)){D.set(b,d+l);Q.push(b);}}if(H.length<3)continue;const h=med(H)-0.3;if(h-N[i].h>0.35&&h-N[i].h<2.4){N[i].h=h;}}
  for(const q of N)q.y=q.h;
  /* spikes first (a wall's foot, a hole in the survey), then smooth: each step to the middle of its neighbours */
  const T=new Float64Array(N.length);
  for(let it=0;it<260;it++){for(let i=0;i<N.length;i++){const q=N[i];if(q.fix||!q.l.length){T[i]=q.y;continue;}let s=0,w=0;for(const [b,l] of q.l){const k=1/Math.max(0.4,l);s+=N[b].y*k;w+=k;}const a=s/w;
      T[i]=q.l.length===1?q.y+(a-q.y)*0.35:q.y+(a-q.y)*0.8+(it>30?(clamp(q.h,a-0.35,a+0.35)-q.y)*0.006:0);}
    for(let i=0;i<N.length;i++)N[i].y=T[i];}
  /* never steeper than 1 in 14 where the land allows it: the slope is spread along the path */
  for(let it=0;it<400;it++){let any=0;for(const [a,b,l] of LK){const A=N[a],B=N[b],d=B.y-A.y,lim=0.07*Math.max(l,0.3);if(A.wet||B.wet||Math.abs(d)<=lim)continue;const e=(Math.abs(d)-lim)*Math.sign(d)*0.5;if(A.fix&&B.fix)continue;if(A.fix)B.y-=e*1.6;else if(B.fix)A.y+=e*1.6;else{A.y+=e*0.8;B.y-=e*0.8;}any++;}if(!any)break;}
  PATHS.net=N;
  /* the ground's nodes */
  const W=new Map();const D2=4.5;
  for(const [a,b] of LK){const A=N[a],B=N[b];if(A.wet||B.wet)continue;const w=Math.max(A.w,B.w),R=w+0.9+D2,tx=B.x-A.x,tz=B.z-A.z,L2=tx*tx+tz*tz||1;
    const x0=Math.floor(Math.min(A.x,B.x)-R-EX0),x1=Math.ceil(Math.max(A.x,B.x)+R-EX0),z0=Math.floor(Math.min(A.z,B.z)-R-EZ0),z1=Math.ceil(Math.max(A.z,B.z)+R-EZ0);
    for(let j=Math.max(1,z0);j<=Math.min(EH-2,z1);j++)for(let i=Math.max(1,x0);i<=Math.min(EW-2,x1);i++){const x=EX0+i,z=EZ0+j,u=clamp(((x-A.x)*tx+(z-A.z)*tz)/L2,0,1),d=hyp(x-A.x-tx*u,z-A.z-tz*u)-w;if(d>R-w||onSteps(x,z))continue;
      const y=A.y+(B.y-A.y)*u,k=j*EW+i,o=W.get(k),g=Math.exp(-Math.pow(Math.max(0,d+w)/(0.55*w+0.4),2))+1e-6;if(!o)W.set(k,[d,y*g,g]);else{if(d<o[0])o[0]=d;o[1]+=y*g;o[2]+=g;}}}
  let n=0,mx=0,big=0;for(const [k,[d,sy,sg]] of W){const x=EX0+k%EW,z=EZ0+((k/EW)|0);let ok=true,rd=0,wt=0;for(const [a,b] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const m=maskAt(x+a,z+b);if(m===M.WATER){wt++;if(d>-0.4)ok=false;}else if(m===M.TRENCH||m===M.BLD){ok=false;wt=9;}else if(m===M.ROAD)rd++;}if(wt>1)ok=false;/* (one corner over the water, well inside the path: still the path's) */
    let y=sy/sg;const c=ELEV[k]/10;let cp=NaN;for(const [a,b] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const v=cap(x+a,z+b);if(v===v&&!(cp<=v))cp=v;}
    if((!ok&&!(cp===cp&&wt&&wt<3&&d<=1.6))||rd>1||nearRail(x,z))continue;if(cp===cp){if(d>1.6)continue;y=cp-0.025;}/* (under a quay's coping: flush with it, no lip) */const D=Math.abs(y-c);if(D>(cp===cp?20:x<235?5:2.5)){big++;continue;}const bl=clamp(D/0.28,1.2,D2),w=d<=0.9?1:1-smooth(0,1,(d-0.9)/bl);if(w<=0)continue;if(d>0.9&&(side(x,z)||rd))continue;
    const v=c+(y-c)*w;if(D>mx)mx=D;if(Math.abs(v-c)>0.002){ELEV[k]=v*10;n++;}}
  PATHS.stat.level={steps:N.length,nodes:n,most:+mx.toFixed(2),big,ms:Math.round(performance.now()-t0)};console.info('[paths] levelled:',N.length,'steps,',n,'ground nodes, the most',mx.toFixed(2),'m,',Math.round(performance.now()-t0),'ms');
}catch(e){PATHS.err='level: '+e;console.warn('[paths]',e);}}

/* ---------------------------------------------------------------- drawing: the pieces of line the ground's shader reads */
/* what is under a path is drawn as the ground beside it (the ribbon lies over that): the lawn runs up to the true edge, never to the 1 m cells.
   CL: the surface code of every metre; soft: the codes a ribbon shows on */
const SOFT=new Set([0,5,7,8,9]);
/* beside the Rue Mill bridge the map's roadway is wider than the bridge: a ragged strip of asphalt lay along its deck, and the footways that come up to it broke off there.
   It is their landing: pavement, level with the lawn beside it. Before the quays read the land. */
export function millSides({MASK,KIND,COB,mi,M,SF,ELEV,EX0,EZ0,EW,EH}){if(!ON||!ELEV)return;const C=new Set(),e1=x=>950+(x-326)*0.66,e2=x=>974.5+(x-361)*0.7;
  const box=(x0,x1,z0,z1,ok)=>{for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){const k=mi(x+0.5,z+0.5);if(k<0||MASK[k]!==M.ROAD&&MASK[k]!==M.FREE||!ok(x+0.5,z+0.5))continue;MASK[k]=M.WALK;KIND[k]=3;COB[k]=SF.CONCRETE;C.add(k);}};
  box(322,347,947,968,(x,z)=>z>e1(x)+0.3+Math.max(0,331-x)*0.45);box(359,377,972,988,(x,z)=>z>e2(x)+0.3);box(387,392,994,998,()=>true);
  const N=[];for(let j=Math.ceil(945-EZ0);j<1000-EZ0;j++)for(let i=Math.ceil(320-EX0);i<394-EX0;i++){const x=EX0+i,z=EZ0+j;let on=0;for(const [a,b] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]])if(C.has(mi(x+a,z+b)))on++;if(on)N.push([j*EW+i,x,z]);}
  const V=N.map(([k,x,z])=>{let bd=1e9,v=NaN;for(let b=-7;b<=7;b++)for(let a=-7;a<=7;a++){const d=a*a+b*b;if(d>=bd||d>50)continue;let ok=true;for(const [p,q] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const c=mi(x+a+p,z+b+q);if(c<0||C.has(c)||MASK[c]!==M.PARK&&MASK[c]!==M.WALK)ok=false;}if(ok){bd=d;v=ELEV[k+b*EW+a];}}return v;});
  N.forEach(([k],i)=>{if(V[i]===V[i]&&V[i]>ELEV[k])ELEV[k]=V[i];});for(let t=0;t<12;t++)for(const [k] of N){const a=(ELEV[k-1]+ELEV[k+1]+ELEV[k-EW]+ELEV[k+EW])/4;if(a>ELEV[k])ELEV[k]=a;}PATHS.stat.mill=C.size;PATHS.millC=C;}

const SCRAPS=[[290,189,4,0],[295.5,189.5,4,0],[295.5,196,4,0],[289.5,196.5,4,0],[303,116,6,0],[308.5,118.5,6,0],[315,114,9,1]];
export function underPaths({CL,MASK,M,COB,SF,GW,GH,X0,Z0,own,city=null}){if(!ON)return;try{const t0=performance.now(),TT=[],tk=n=>TT.push(n+Math.round(performance.now()-t0));
  const at=(x,z)=>{const i=Math.floor(x-X0),j=Math.floor(z-Z0);return i<0||j<0||i>=GW||j>=GH?-1:j*GW+i;};
  walkFloor({MASK,CL,COB,at,own,M,GRASS:SF.GRASS,soft:SOFT});
  /* (the paths that run onto the Rue Mill bridge's landings: the landing's own pavement for their last two metres, no lawn in between) */
  if(PATHS.millC)for(const k of PATHS.millC)for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const q=k+b*GW+a;if(own.has(q)&&MASK[q]===M.WALK){own.delete(q);COB[q]=SF.CONCRETE;CL[q]=CL[k];}}
  tk('1');
  /* the cells that are only path: pavement the plan laid, with nothing else's floor there */
  /* (a line's own cells that another pass turned back into lawn: the path again) */
  let again=0;for(const r of PATHS.roads){if(r.deckAll||r.plain||!r.seg)continue;const R=r.skw/2+0.2;for(const g of r.seg)for(let z=Math.floor(Math.min(g.az,g.bz)-R);z<=Math.max(g.az,g.bz)+R;z++)for(let x=Math.floor(Math.min(g.ax,g.bx)-R);x<=Math.max(g.ax,g.bx)+R;x++){const k=at(x+0.5,z+0.5);if(k<0||(MASK[k]!==M.PARK&&MASK[k]!==M.FREE)||!SOFT.has(CL[k]))continue;const px=x+0.5-g.ax,pz=z+0.5-g.az,u=clamp(px*g.tx+pz*g.tz,0,g.l);if(hyp(px-g.tx*u,pz-g.tz*u)>R)continue;MASK[k]=M.WALK;COB[k]=SF.CONCRETE;own.set(k,1);again++;}}
  /* (a scrap of paving of a few steps shut in between a path and a quay: no floor of its own, the lawn runs through) */
  tk('w');
  {const seen=new Set(),out=[],way=new Set();for(const r of PATHS.roads)if(r.seg&&!r.deckAll)for(const g of r.seg)for(let u=0;u<=g.l;u+=0.4)for(let o=-r.skw/2;o<=r.skw/2;o+=0.5)way.add(at(g.ax+g.tx*u-g.tz*o,g.az+g.tz*u+g.tx*o));/* (never under a mapped way) */
    for(const k0 of own.keys())for(const d of [1,-1,GW,-GW]){const s0=k0+d;if(own.has(s0)||seen.has(s0)||MASK[s0]!==M.WALK||SOFT.has(CL[s0]))continue;const R=[s0],st=new Set(R);let i=0,soft=0,firm=0;while(i<R.length&&R.length<=40){const c=R[i++];for(const e of [1,-1,GW,-GW]){const n=c+e;if(st.has(n))continue;if(MASK[n]===M.PARK)soft++;if(MASK[n]===M.ROAD||MASK[n]===M.BLD)firm++;if(own.has(n)||MASK[n]!==M.WALK)continue;st.add(n);R.push(n);}}
      for(const c of R)seen.add(c);if(R.length<=40&&soft&&!firm){out.push(...R.filter(c=>!way.has(c)));for(const c of R)if(way.has(c))own.set(c,1);}}for(const k of out){MASK[k]=M.PARK;COB[k]=SF.GRASS;CL[k]=SF.GRASS;}PATHS.stat.scraps=out.length;}
  /* (a slit of lawn one metre wide between two floors, under a mapped way: the floor beside it) */
  {const add=[];for(const r of PATHS.roads){if(!r.seg||r.deckAll||r.pb||r.b)continue;const R=r.skw/2+0.3;for(const g of r.seg)for(let u=0;u<=g.l;u+=0.4)for(let o=-R;o<=R;o+=0.5){const k=at(g.ax+g.tx*u-g.tz*o,g.az+g.tz*u+g.tx*o);if(k<0||MASK[k]!==M.PARK&&MASK[k]!==M.FREE||!SOFT.has(CL[k]))continue;const f=q=>MASK[q]===M.WALK;if(f(k-GW)&&f(k+GW))add.push([k,k-GW]);else if(f(k-1)&&f(k+1))add.push([k,k-1]);}}
    for(const [k,s] of add){MASK[k]=M.WALK;COB[k]=COB[s];CL[k]=CL[s];if(own.has(s))own.set(k,1);}PATHS.stat.slits=add.length;}
  /* (a bare strip a step or two wide between a path and the water's edge: lawn) */
  {const add=[],CD=new Uint8Array(MASK.length);for(const k0 of own.keys())if(MASK[k0]===M.WALK)for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)CD[k0+b*GW+a]=1;for(let k=0;k<MASK.length;k++){if(!CD[k]||MASK[k]!==M.FREE)continue;let p=false,w=false;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const q=k+b*GW+a;if(q<0||q>=MASK.length)continue;if(own.has(q)&&MASK[q]===M.WALK&&Math.abs(a)<3&&Math.abs(b)<3)p=true;else if(MASK[q]===M.WATER)w=true;else if(MASK[q]===M.ROAD){w=false;p=false;a=b=9;}}if(p&&w)add.push(k);}for(const k of add){MASK[k]=M.PARK;COB[k]=SF.GRASS;CL[k]=SF.GRASS;}PATHS.stat.strip=add.length;}
  /* (2026-12-28, round 2: a strip or a corner of plain concrete with paths of ours nearly all round it is no floor either: lawn; one of a few cells goes with the paths, XP) */
  const XP=[];{const con=k=>MASK[k]===M.WALK&&!own.has(k)&&CL[k]===SF.CONCRETE&&!(city&&city[k]===2),seen=new Set();let n=0;for(const k0 of [...own.keys()])for(const d of [1,-1,GW,-GW]){const s0=k0+d;if(seen.has(s0)||!con(s0))continue;const R=[s0],st=new Set(R);let i=0,ow=0,so=0,no=0;while(i<R.length&&R.length<=400){const c=R[i++];for(const e of [1,-1,GW,-GW]){const q=c+e;if(st.has(q))continue;if(con(q)){st.add(q);R.push(q);}else if(own.has(q))ow++;else if((MASK[q]===M.PARK||MASK[q]===M.FREE)&&SOFT.has(CL[q]))so++;else no++;}}
      for(const c of R)seen.add(c);if(R.length>400||no||ow<(ow+so)*0.6||!R.every(k=>{for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(own.has(k+b*GW+a))return true;return false;}))continue;/* (a strip, not a square) */n+=R.length;if(R.length<=14&&!so)XP.push(R);else for(const k of R){MASK[k]=M.PARK;COB[k]=SF.GRASS;CL[k]=SF.GRASS;}}PATHS.stat.between=n;}
  /* (round 3, every path seen from straight above: rugs of lawn left lying on a paved corner, and a bit of path that joins nothing there: the floor round them. [x, z, how far, the path too]) */
  {let n=0;for(const [x,z,R,pt] of SCRAPS){const C=[],IN=new Set(),T=new Map();for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const k=at(x+a,z+b);if(k<0||IN.has(k)||hyp(a,b)>R)continue;if(own.has(k)?pt:SOFT.has(CL[k])&&MASK[k]!==M.BLD&&MASK[k]!==M.WATER){IN.add(k);C.push(k);}}
      for(const k of C)for(const d of [1,-1,GW,-GW]){const q=k+d;if(IN.has(q)||own.has(q)||SOFT.has(CL[q])||MASK[q]!==M.WALK&&MASK[q]!==M.FREE&&MASK[q]!==M.RES)continue;const t=MASK[q]+','+COB[q]+','+CL[q];T.set(t,(T.get(t)||0)+1);}
      const t=[...T].sort((p,q)=>q[1]-p[1])[0];if(!t)continue;const [m,c,l]=t[0].split(',').map(Number);for(const k of C){MASK[k]=m;COB[k]=c;CL[k]=l;own.delete(k);n++;}}PATHS.stat.rugs=n;}
  const O=new Map();for(const [k,f] of own){if(MASK[k]===M.WALK&&(COB[k]===SF.CONCRETE||COB[k]===SF.ASPHALT||COB[k]===SF.LOT))O.set(k,f);}
  
  /* the pieces: 3 m at most, cut where the path runs out onto a square's own floor */
  const S=[];let id=0;const used=new Map();for(const r of PATHS.roads)if(!r.deckAll)for(const p of r.pts||r.p)used.set(key(p),(used.get(key(p))||0)+1);const ends=new Map();
  for(const r of PATHS.roads){if(r.deckAll||r.plain||!r.seg||!r.seg.length)continue;const a=r.seg[0],b=r.seg[r.seg.length-1];for(const [x,z,tx,tz,e] of [[a.ax,a.az,-a.tx,-a.tz,0],[b.bx,b.bz,b.tx,b.tz,1]]){const k=key([x,z]);let l=ends.get(k);if(!l)ends.set(k,l=[]);l.push({r,tx,tz,e});}}
  const roundEnd=(r,e)=>{const p=e?[r.seg[r.seg.length-1].bx,r.seg[r.seg.length-1].bz]:[r.seg[0].ax,r.seg[0].az],L=ends.get(key(p))||[];if(L.length<2||(used.get(key(p))||0)>L.length)return false;/* (into the middle of another path: a flat end) */
    let best=null,bd=1;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const d=L[i].tx*L[j].tx+L[i].tz*L[j].tz;if(d<bd){bd=d;best=[L[i],L[j]];}}return !!best&&best.some(q=>q.r===r&&q.e===e);};
  /* what lies beside a path: past its own cells, the first other thing. 1 lawn, 2 another floor, 3 water or a wall */
  let bc=0;const beside=(x,z,dx,dz,half)=>{bc=0;for(let o=half+0.5;o<half+7;o+=0.5){const k=at(x+dx*o,z+dz*o);if(k<0)return 3;if(O.has(k))continue;if(MASK[k]===M.WATER||MASK[k]===M.BRIDGE||MASK[k]===M.BLD)return 3;bc=CL[k];return SOFT.has(bc)?1:2;}return 1;};
  const PIECE=9,LN=[];for(const r of PATHS.roads){if(!r.seg||!r.L||r.deckAll||r.plain||r.stone)continue;id++;const half=r.skw/2,r0=roundEnd(r,0),r1=roundEnd(r,1),n=Math.max(1,Math.round(r.L*2)),st=r.L/n,V=new Uint8Array(n),two=new Uint8Array(n),hd=new Uint8Array(n),own2=new Uint8Array(n),co=[];let gi=0;
    /* a ring of path round a scrap of lawn no wider than a table: one round of concrete */
    {const a=r.seg[0],b=r.seg[r.seg.length-1];if(r.L<30&&hyp(a.ax-b.bx,a.az-b.bz)<0.3){let cx=0,cz=0;for(const g of r.seg){cx+=g.ax/r.seg.length;cz+=g.az/r.seg.length;}let R=0;for(const g of r.seg)R=Math.max(R,hyp(g.ax-cx,g.az-cz));if(R<half+1.6){S.push([cx-0.05,cz,cx+0.05,cz,0,R+half,0,id]);for(let z=Math.floor(cz-R);z<=cz+R;z++)for(let x=Math.floor(cx-R);x<=cx+R;x++){const k=at(x+0.5,z+0.5);if(k>=0&&!O.has(k)&&SOFT.has(CL[k])&&hyp(x+0.5-cx,z+0.5-cz)<R){MASK[k]=M.WALK;COB[k]=SF.CONCRETE;own.set(k,1);O.set(k,1);}}continue;}}}
    for(let i=0;i<n;i++){const s=(i+0.5)*st;while(gi+1<r.seg.length&&s>r.seg[gi].s0+r.seg[gi].l)gi++;const g=r.seg[gi],u=s-g.s0,x=g.ax+g.tx*u,z=g.az+g.tz*u,k=at(x,z);if(!O.has(k)){hd[i]=1;continue;}
      const L=beside(x,z,-g.tz,g.tx,half),lc=bc,R=beside(x,z,g.tz,-g.tx,half);co[i]=[L===2?lc:-1,R===2?bc:-1].filter(c=>c>=0);if(L===2&&lc!==SF.CONCRETE||R===2&&bc!==SF.CONCRETE)own2[i]=1;if(L!==2&&R!==2||L===1||R===1){V[i]=1;if(L!==2&&R!==2)two[i]=1;}}
    /* a gap under 4 m goes with what is round it; a scrap that lies in another floor, or runs along one for a few steps only, goes with that floor */
    for(let i=0;i<n;){let j=i;while(j<n&&V[j]===V[i])j++;if(!V[i]&&(j-i)*st<30&&i>0&&j<n){/* (2026-12-28: past 9 m only beside plain concrete, a strip by the quay; a square's own floor still runs through) */const far=(j-i)*st>=9;let ok=true;for(let k=i;k<j;k++)if(hd[k]||far&&own2[k]){ok=false;break;}if(ok)V.fill(1,i,j);}i=j;}
    for(let i=0;i<n;){let j=i,t=0;while(j<n&&V[j]===V[i]){t+=two[j];j++;}if(V[i]&&(i>0||j<n)&&t*st<1.5&&(j-i)*st<9)V.fill(0,i,j);i=j;}
    if(r.k==='sidewalk'&&inBox(midOf(r.pts||r.p),680,716,-70,-40))V.fill(0);/* (the pier's setts run through: two lone slabs lay in them) */
    LN.push({r,id,half,r0,r1,n,st,V,hd,own2,co});}
  /* where a drawn path lies: cell -> its line (-1: more than one) */
  const RB=new Map();for(const q of LN)for(const g of q.r.seg)for(let u=0;u<=g.l;u+=0.5){if(!q.V[clamp(Math.floor((g.s0+u)/q.st),0,q.n-1)])continue;for(let o=-q.half+0.3;o<=q.half-0.3;o+=0.5){const k=at(g.ax+g.tx*u-g.tz*o,g.az+g.tz*u+g.tx*o);if(k<0)continue;const v=RB.get(k);RB.set(k,v===undefined||v===q.id?q.id:-1);}}
  const joins=(x,z,me)=>{const v=RB.get(at(x,z));return v!==undefined&&v!==me;};
  let nJ=0,nR=0;for(const {r,id,half,r0,r1,n,st,V,hd,own2} of LN){
    /* (2026-12-28, round 2) a path that stops a few steps short of the next one runs on to it */
    {const p0=r.seg[0],p1=r.seg[r.seg.length-1];for(const e of [0,1]){let i=e?n-1:0,m=0,ok=true;while(i>=0&&i<n&&!V[i]){if(hd[i]||own2[i])ok=false;m++;i+=e?-1:1;}if(!m||m===n||!ok||m*st>7||!joins(e?p1.bx:p0.ax,e?p1.bz:p0.az,id))continue;for(let k=0;k<m;k++)V[e?n-1-k:k]=1;nJ++;}}
    /* each end runs on over the edge of the floor it meets: one straight joint, no lawn in it */
    {const W=V.slice();for(let i=0;i<n;i++)if(W[i])for(let d=1;d<=3;d++){if(i+d<n)V[i+d]=1;if(i-d>=0)V[i-d]=1;}}
    /* and a path whose own line ends up to three metres before that floor reaches it (the lawn in between is paved) */
    const reach=e=>{if(!V[e?n-1:0]||(e?r1:r0))return 0;const g=e?r.seg[r.seg.length-1]:r.seg[0],x=e?g.bx:g.ax,z=e?g.bz:g.az,tx=e?g.tx:-g.tx,tz=e?g.tz:-g.tz;if(joins(x+tx*0.4,z+tz*0.4,id))return 0;let soft=0;for(let s=0.25;s<=4.5;s+=0.25){const k=at(x+tx*s,z+tz*s);if(k<0||MASK[k]===M.WATER||MASK[k]===M.BRIDGE||MASK[k]===M.BLD||MASK[k]===M.ROAD||MASK[k]===M.TRENCH)return 0;if(joins(x+tx*s,z+tz*s,id)){if(!soft&&s<0.6)return 0;}else if(O.has(k))continue;else if(SOFT.has(CL[k])){soft+=0.25;if(soft>3)return 0;continue;}
        const R=s+0.75;if(soft)for(let u=0;u<=R;u+=0.4)for(let o=-half;o<=half;o+=0.4){const c=at(x+tx*u-tz*o,z+tz*u+tx*o);if(c>=0&&(MASK[c]===M.PARK||MASK[c]===M.FREE)&&SOFT.has(CL[c])){MASK[c]=M.WALK;COB[c]=SF.CONCRETE;own.set(c,1);O.set(c,1);}}nR++;return R;}return 0;};
    const e0=reach(0),e1=reach(1);
    for(const g of r.seg){const a0=Math.max(0,Math.round(g.s0/st)),b0=Math.min(n,Math.round((g.s0+g.l)/st));let i=a0;while(i<b0){if(!V[i]){i++;continue;}let j=i;while(j<b0&&V[j]&&(j-i)*st<PIECE)j++;const s0=i===a0?g.s0:i*st,s1=j===b0?g.s0+g.l:j*st,u0=clamp(s0-g.s0,0,g.l)-(i===0?e0:0),u1=clamp(s1-g.s0,0,g.l)+(j>=n?e1:0);
        const f0=i===0?!r0||!O.has(at(g.ax-g.tx,g.az-g.tz)):!V[i-1],f1=j>=n?!r1||!O.has(at(g.bx+g.tx,g.bz+g.tz)):!V[j];if(u1-u0>0.05)S.push([g.ax+g.tx*u0,g.az+g.tz*u0,g.ax+g.tx*u1,g.az+g.tz*u1,g.s0+u0,half,(f0?1:0)+(f1?2:0)+(r.fin?4:0),id]);i=j;}}}
  PATHS.stat.joined=[nJ,nR];
  /* (2026-12-28, round 2: where a drive or a path runs through another floor and nothing is drawn, its cells took the nearest floor one by one, and a pavement's concrete came in lumps into the yard beside it.
     Now each few metres of it take the floor that lies most along both its sides, the yard's when they differ) */
  const TH=new Map();for(const {r,half,n,st,V,hd,co} of LN){if(r.k==='sidewalk')continue;for(let i=0;i<n;i++){if(V[i]||hd[i])continue;const T=new Map();for(let j=Math.max(0,i-8);j<=Math.min(n-1,i+8);j++)for(const c of co[j]||[])T.set(c,(T.get(c)||0)+(c===SF.CONCRETE?0.9:1));let b=-1,bn=0;for(const [c,m] of T)if(m>bn){bn=m;b=c;}if(b<0)continue;
      const s=(i+0.5)*st;let g=r.seg[0];for(const q of r.seg)if(s<=q.s0+q.l){g=q;break;}else g=q;const x=g.ax+g.tx*(s-g.s0),z=g.az+g.tz*(s-g.s0);for(let o=-half-0.6;o<=half+0.6;o+=0.4){const k=at(x-g.tz*o,z+g.tx*o);if(O.has(k)&&!TH.has(k))TH.set(k,b);}}}
  tk('2');id=walkPieces(S,id);PATHS.segs=S;
  /* the ground under the ribbon: the soft ground nearest by, else what is nearest */
  /* (2026-12-28, round 2: the ribbon is drawn over plain concrete too, so under it lies whatever floor is nearest that it can be drawn on: no thread of lawn between a path and the paving beside it;
     and a street's pavement keeps the City's own outline: it lends its concrete to no cell outside it) */
  /* (asphalt, setts and the old town's slabs share their codes with the roadway, where no ribbon is drawn: the cells it may lie on there are marked one by one, none beside a road) */
  const FL=new Set(),flag=q=>{if(q[6]&8||q[6]>=16)return;const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz)||1,tx=dx/l,tz=dz/l,R=q[5]+1,e0=q[6]&1?-0.7:-R,e1=l+(q[6]&2?0.7:R);for(let z=Math.floor(Math.min(q[1],q[3])-R);z<=Math.max(q[1],q[3])+R;z++)for(let x=Math.floor(Math.min(q[0],q[2])-R);x<=Math.max(q[0],q[2])+R;x++){const px=x+0.5-q[0],pz=z+0.5-q[1],u=px*tx+pz*tz;if(u<e0||u>e1||Math.abs(-px*tz+pz*tx)>R)continue;const k=at(x+0.5,z+0.5);if(k<0||FL.has(k))continue;const m=MASK[k];if(m!==M.WALK&&m!==M.PARK&&m!==M.FREE&&m!==M.RES)continue;let ok=true;for(let b=-1;b<=1&&ok;b++)for(let a=-1;a<=1;a++)if(MASK[k+b*GW+a]===M.ROAD){ok=false;break;}if(ok)FL.add(k);}};
  const DR=c=>c===2||c<0.5||c>3&&c<10||c===13||c===14,SCR=new Set(),lend=(q,k)=>!city||city[q]!==2||city[k]===2;
  const Q=[...O.keys()],near=(k,soft,firm,draw,any)=>{const i=k%GW,j=(k/GW)|0,N=draw||5;let b=-1,bd=1e9;for(let dj=-N;dj<=N;dj++)for(let di=-N;di<=N;di++){const a=i+di,c=j+dj;if(a<0||c<0||a>=GW||c>=GH)continue;const q=c*GW+a;if(O.has(q)||MASK[q]===M.WATER||MASK[q]===M.BLD||MASK[q]===M.ROAD||MASK[q]===M.BRIDGE)continue;const s=SOFT.has(CL[q]);if((soft&&!s)||(firm&&s)||SCR.has(q)||(draw&&!DR(CL[q]))||(!any&&!lend(q,k)))continue;const d=di*di+dj*dj;if(d<bd){bd=d;b=q;}}return b;};
  /* (a scrap of lawn of a few cells shut in between paths and paving: that paving; between paths alone, a piece of path more) */
  const extra=R=>{let cx=0,cz=0;for(const c of R){cx+=X0+(c%GW)+0.5;cz+=Z0+((c/GW)|0)+0.5;}cx/=R.length;cz/=R.length;let xx=0,zz=0,xz=0;for(const c of R){const x=X0+(c%GW)+0.5-cx,z=Z0+((c/GW)|0)+0.5-cz;xx+=x*x;zz+=z*z;xz+=x*z;}const t=0.5*Math.atan2(2*xz,xx-zz),tx=Math.cos(t),tz=Math.sin(t);let a=0,b=0;for(const c of R){const x=X0+(c%GW)+0.5-cx,z=Z0+((c/GW)|0)+0.5-cz;a=Math.max(a,Math.abs(x*tx+z*tz));b=Math.max(b,Math.abs(-x*tz+z*tx));}id++;S.push([cx-tx*(a+0.05),cz-tz*(a+0.05),cx+tx*(a+0.05),cz+tz*(a+0.05),0,b+0.85,0,id]);for(const c of R){MASK[c]=M.WALK;COB[c]=SF.CONCRETE;own.set(c,1);O.set(c,1);}};
  let nx=0;for(const R of XP){extra(R);nx++;}
  /* (2026-12-28, round 2: two paths side by side with a step or two of their own concrete between them left a long eye of another floor open there. A piece more along the gap, on the one path's own cuts;
     and a small hole shut in between several paths is filled) */
  tk('a');
  {const GP=new Map(),gk=(x,z)=>Math.floor(x/4)*65536+Math.floor(z/4),put=q=>{if(q[6]>=8)return;const R=q[5]+0.5;for(let i=Math.floor((Math.min(q[0],q[2])-R)/4);i<=Math.floor((Math.max(q[0],q[2])+R)/4);i++)for(let j=Math.floor((Math.min(q[1],q[3])-R)/4);j<=Math.floor((Math.max(q[1],q[3])+R)/4);j++){const c=i*65536+j;let a=GP.get(c);if(!a)GP.set(c,a=[]);a.push(q);}};for(const q of S)put(q);
    const hit=(x,z)=>{let b=null,bd=0;for(const q of GP.get(gk(x,z))||[]){const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz)||1e-3,tx=dx/l,tz=dz/l,u=(x-q[0])*tx+(z-q[1])*tz,v=-(x-q[0])*tz+(z-q[1])*tx,o=Math.max(-u,u-l),d=o<=0?Math.abs(v)-q[5]:(u<0?q[6]&1:q[6]&2)?Math.max(Math.abs(v)-q[5],o):hyp(v,o)-q[5];if(d<bd){bd=d;b=[q,u,tx,tz,v];}}return b;};
    const PT=new Map();let np=0;for(const q of S.slice()){if(q[6]>=8||q[5]>4)continue;const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz);if(l<0.3)continue;const tx=dx/l,tz=dz/l,n=Math.max(1,Math.round(l/0.5));for(let i=0;i<n;i++){const u=(i+0.5)*l/n;for(const e of [1,-1]){const nx=-tz*e,nz=tx*e,x=q[0]+tx*u+nx*q[5],z=q[1]+tz*u+nz*q[5];if(hit(x+nx*0.06,z+nz*0.06))continue;
          let w=0,h=null,soft=0;for(let t=0.1;t<=2.6;t+=0.1){const X=x+nx*t,Z=z+nz*t;h=hit(X,Z);if(h){w=t;break;}const k=at(X,Z);if(k<0||MASK[k]===M.ROAD||MASK[k]===M.WATER||MASK[k]===M.BLD||MASK[k]===M.BRIDGE)break;if(!O.has(k)){soft+=0.1;if(soft>0.75)break;}}
          if(!h||h[0][7]===q[7]&&h[0][4]+h[1]<q[4]+u+6||h[0][7]<q[7]&&(h[0][6]&4)===(q[6]&4)||q[6]&4&&!(h[0][6]&4)||Math.abs(tx*h[3]-tz*h[2])>0.4)continue;const key=q[7]*2+(e>0?1:0);let L=PT.get(key);if(!L)PT.set(key,L=[]);L.push({s:q[4]+u,x:x+nx*w/2,z:z+nz*w/2,w,tx,tz,f:q[6]&4,id:q[7]});}}}
    for(const L of PT.values()){L.sort((a,b)=>a.s-b.s);const B=[];for(const p of L){const b=B[B.length-1];if(b&&p.s-b.s0<1){b.n++;b.x+=p.x;b.z+=p.z;b.s+=p.s;b.w=Math.max(b.w,p.w);}else B.push({...p,s0:p.s,n:1});}for(const b of B){b.x/=b.n;b.z/=b.n;b.s/=b.n;b.h=b.w/2+0.3;}
      for(let i=0;i<B.length;){let j=i;while(j+1<B.length&&B[j+1].s-B[j].s<3.2&&hyp(B[j+1].x-B[j].x,B[j+1].z-B[j].z)<3.6)j++;const a=B[i],c=B[j],P=[[a.x-a.tx*0.9,a.z-a.tz*0.9,a.s-0.9,a.h],...B.slice(i,j+1).map(b=>[b.x,b.z,b.s,b.h]),[c.x+c.tx*0.9,c.z+c.tz*0.9,c.s+0.9,c.h]];
        /* (in as few pieces as its bend allows, 10 cm off at most: a square of the map holds eight) */
        const K=[0];for(let k=0;k+1<P.length;){let b=k+1;for(let m=k+2;m<P.length&&P[m][2]-P[k][2]<14;m++){const dx=P[m][0]-P[k][0],dz=P[m][1]-P[k][1],l=hyp(dx,dz)||1;let d=0;for(let o=k+1;o<m;o++)d=Math.max(d,Math.abs((P[o][0]-P[k][0])*dz-(P[o][1]-P[k][1])*dx)/l);if(d>0.1)break;b=m;}k=b;K.push(b);}
        for(let k=0;k+1<K.length;k++){const A=P[K[k]],C=P[K[k+1]];let h=0;for(let o=K[k];o<=K[k+1];o++)h=Math.max(h,P[o][3]);const q=[A[0],A[1],C[0],C[1],A[2],h,(k?0:1)+(k+2<K.length?0:2)+a.f,a.id];S.push(q);put(q);np++;}i=j+1;}}
    const seen=new Set();let nh=0;const LW=n=>!O.has(n)&&MASK[n]===M.PARK,PK=n=>O.has(n)||MASK[n]===M.WALK&&CL[n]===SF.CONCRETE||LW(n);/* (up to three cells of lawn with it) */const ST=new Set();for(const k of O.keys())for(const e of [0,1,-1,GW,-GW])if(PK(k+e)&&!LW(k+e))ST.add(k+e);for(const k0 of ST){if(seen.has(k0)||hit(X0+(k0%GW)+0.5,Z0+((k0/GW)|0)+0.5))continue;const R=[k0],st=new Set(R);let i=0,open=0,shut=0;while(i<R.length&&R.length<=12){const c=R[i++];for(const e of [1,-1,GW,-GW]){const n=c+e;if(st.has(n))continue;if(hit(X0+(n%GW)+0.5,Z0+((n/GW)|0)+0.5)){shut++;continue;}if(!PK(n)){open+=MASK[n]===M.WALK&&!SOFT.has(CL[n])?1:9;continue;}st.add(n);R.push(n);}}for(const c of R)seen.add(c);if(open>shut*0.35||R.length>12||R.filter(LW).length>3)continue;extra(R);nh++;}
    /* (where the paths of the fort run together by the gate: a torn notch of lawn and two scraps of paving) */for(const C of [[[821,-852],[822,-852],[821,-851],[822,-851]],[[827,-861],[828,-861],[828,-860],[828,-859]],[[822,-858],[822,-857],[823,-857],[822,-856],[823,-856],[822,-855],[822,-854]]]){const R=C.map(([x,z])=>at(x+0.5,z+0.5)).filter(k=>k>=0&&(MASK[k]===M.WALK||MASK[k]===M.PARK||MASK[k]===M.FREE));if(R.length===C.length){extra(R);nh++;}}
    PATHS.stat.twins=[np,nh];}
  {const seen=new Set();for(const k0 of Q)for(const d of [1,-1,GW,-GW]){const s0=k0+d;if(O.has(s0)||seen.has(s0)||!SOFT.has(CL[s0])||MASK[s0]!==M.PARK)continue;const R=[s0],st=new Set(R),T=new Map();let i=0;while(i<R.length&&R.length<=6){const c=R[i++];for(const e of [1,-1,GW,-GW]){const n=c+e;if(st.has(n)||O.has(n))continue;if(MASK[n]!==M.PARK||!SOFT.has(CL[n])){const q=MASK[n]===M.WALK&&!SOFT.has(CL[n])?CL[n]:-1;T.set(q,(T.get(q)||0)+1);continue;}st.add(n);R.push(n);}}
      for(const c of R)seen.add(c);if(R.length>6)continue;let b=-2,bn=0;for(const [c,m] of T)if(c>=0&&m>bn){bn=m;b=c;}if(b<0&&!T.size){extra(R);nx++;continue;}if(b<0)b=2;for(const c of R){MASK[c]=M.WALK;COB[c]=b>14?SF.CONCRETE:b;CL[c]=b;SCR.add(c);}}}
  tk('b');
  PATHS.stat.extra=nx;for(const q of S)flag(q);PATHS.flag=FL;
  /* (under a drawn ribbon the soft ground; where a square's own floor runs through, that floor) */
  const cov=new Set();for(const s of S){const R=s[5]+0.7,dx=s[2]-s[0],dz=s[3]-s[1],L2=dx*dx+dz*dz||1;for(let z=Math.floor(Math.min(s[1],s[3])-R);z<=Math.max(s[1],s[3])+R;z++)for(let x=Math.floor(Math.min(s[0],s[2])-R);x<=Math.max(s[0],s[2])+R;x++){const px=x+0.5-s[0],pz=z+0.5-s[1],t=(px*dx+pz*dz)/L2,u=clamp(t,0,1),l=Math.sqrt(L2);if((s[6]&1&&t*l<0.7)||(s[6]&2&&(1-t)*l<0.7))continue;/* (the last step lies on the floor it runs onto) */if(hyp(px-dx*u,pz-dz*u)<R)cov.add(at(x+0.5,z+0.5));}}
  tk('c');
  const out=[];for(const k of O.keys()){if(cov.has(k)){let b=FL.has(k)?near(k,false):near(k,false,false,4);if(b<0)b=near(k,false,false,9);out.push([k,b>=0?CL[b]:SF.GRASS]);continue;}if(TH.has(k)){out.push([k,TH.get(k)]);continue;}let b=near(k,false,true);if(b<0)b=near(k,false);if(b<0)b=near(k,false,false,false,true);if(b>=0)out.push([k,CL[b]]);}
  /* (paving that reaches in under a drawn path from beside it gives way to it; only at its two ends does the path run out under a floor) */
  {const done=new Set();for(const q of S){const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz)||1,tx=dx/l,tz=dz/l,R=q[5]+0.35,e0=q[6]&1?1.7:-0.5,e1=q[6]&2?l-1.7:l+0.5;for(let z=Math.floor(Math.min(q[1],q[3])-R);z<=Math.max(q[1],q[3])+R;z++)for(let x=Math.floor(Math.min(q[0],q[2])-R);x<=Math.max(q[0],q[2])+R;x++){const px=x+0.5-q[0],pz=z+0.5-q[1],u=px*tx+pz*tz;if(u<e0||u>e1||Math.abs(-px*tz+pz*tx)>R)continue;const k=at(x+0.5,z+0.5);if(k<0||O.has(k)||done.has(k)||MASK[k]!==M.WALK||SOFT.has(CL[k]))continue;if(q[6]&8){const v=-px*tz+pz*tx,f=((v<0?-1:1)*(q[5]+1.6)-v),n=at(x+0.5-tz*f,z+0.5+tx*f);if(n>=0&&MASK[n]===M.WALK&&!SOFT.has(CL[n]))continue;}/* (paving that runs on beside the stone stays paving up to its edge) */if(FL.has(k)||!SCR.has(k)&&DR(CL[k]))continue;done.add(k);const b=near(k,true);if(b>=0)out.push([k,CL[b]]);else{const c=near(k,false,false,9);out.push([k,c>=0?CL[c]:SF.GRASS]);}}}PATHS.stat.under=done.size;}for(const [k,c] of out)CL[k]=c;
  tk('d');
  /* (a corner of a path's own cells left open between two ribbons and the lawn: lawn) */
  {const seen=new Set();let n=0;for(const k0 of O.keys()){if(cov.has(k0)||seen.has(k0)||TH.has(k0))continue;const R=[k0];seen.add(k0);let i=0,so=0,fi=0;while(i<R.length){const c=R[i++];for(const e of [1,-1,GW,-GW]){const q=c+e;if(O.has(q)){if(!cov.has(q)&&!seen.has(q)){seen.add(q);R.push(q);}continue;}if(MASK[q]===M.PARK)so++;else fi++;}}if(R.length>6||!so||fi)continue;for(const k of R)CL[k]=SF.GRASS;n+=R.length;}PATHS.stat.corners=n;}
  /* (a lump of concrete lying loose in a yard, on no map of the City's and against no house: the yard's own floor) */
  {const con=k=>MASK[k]===M.WALK&&CL[k]===SF.CONCRETE&&!cov.has(k)&&!(city&&city[k]===2),seen=new Uint8Array(CL.length);let n=0;for(let k0=GW;k0<CL.length-GW;k0++){if(seen[k0]||!con(k0)||!inPaths(X0+(k0%GW),Z0+((k0/GW)|0)))continue;const R=[k0],T=new Map();seen[k0]=1;let i=0,yd=0,ot=0,bl=0;while(i<R.length){const c=R[i++];for(const e of [1,-1,GW,-GW]){const q=c+e;if(con(q)){if(!seen[q]){seen[q]=1;R.push(q);}continue;}const m=MASK[q];if(CL[q]<2&&(m===M.FREE||m===M.RES||m===M.WALK)){yd++;T.set(CL[q],(T.get(CL[q])||0)+1);}else if(m===M.BLD)bl++;else ot++;}}
      if(R.length>90||yd<(yd+ot+bl)*0.6||bl>(yd+ot+bl)*0.1)continue;let b=0,bn=0;for(const [c,m] of T)if(m>bn){bn=m;b=c;}for(const k of R)CL[k]=b;n+=R.length;}PATHS.stat.lumps=n;}
  tk('e');
  /* (a pavement's back edge to a yard, where a drive crosses it: on the City's map its outline, elsewhere three metres from the roadway. The drive's concrete beyond that is the yard's floor) */
  {const R3=[],R5=[];for(let b=-5;b<=5;b++)for(let a=-5;a<=5;a++){const d=a*a+b*b;if(d<=9.1&&d)R3.push(b*GW+a);if(d<=26)R5.push(b*GW+a);}const band=k=>R3.some(o=>MASK[k+o]===M.ROAD),nc=k=>!!city&&R5.some(o=>city[k+o]===2),isC=k=>MASK[k]===M.WALK&&CL[k]===SF.CONCRETE;let n=0;const fill=[];
    for(const k of TH.keys()){if(cov.has(k)||MASK[k]!==M.WALK||nc(k)||!band(k))continue;if(R5.some(o=>isC(k+o)&&!O.has(k+o)&&band(k+o)))fill.push(k);for(const e of [1,-1,GW,-GW])for(let d=1;d<=5;d++){const q=k+e*d;if(MASK[q]!==M.FREE||CL[q]>1||!band(q))continue;let l=false,r=false;const f=Math.abs(e);for(let u=1;u<=4;u++){if(isC(q+f*u)&&band(q+f*u))l=true;if(MASK[q-f*u]===M.WALK&&band(q-f*u))r=true;}if(l&&r)fill.push(q);}}
    {const F=new Set(fill),on=q=>F.has(q)||isC(q);for(let t=0;t<4;t++){let g=0;for(const k of F){let c=0;for(const e of [1,-1,GW,-GW])if(on(k+e))c++;if(c<2){F.delete(k);g++;}}if(!g)break;}for(const k of F)CL[k]=SF.CONCRETE;const SV=new Uint8Array(CL.length),SL=[];for(const k0 of TH.keys())for(let b=-6;b<=6;b++)for(let a=-6;a<=6;a++){const k=k0+b*GW+a;if(!SV[k]){SV[k]=1;if((MASK[k]===M.WALK||MASK[k]===M.FREE)&&CL[k]===SF.CONCRETE&&!cov.has(k)&&!nc(k))SL.push(k);}}for(let t=0;t<4;t++)for(const k of SL){if(CL[k]!==SF.CONCRETE)continue;let c=0,y=-1;for(const e of [1,-1,GW,-GW]){if(CL[k+e]===SF.CONCRETE)c++;else if(CL[k+e]<2&&MASK[k+e]!==M.ROAD)y=CL[k+e];}if(c<2&&y>=0)CL[k]=y;}}
    const can=k=>isC(k)&&!cov.has(k)&&!(city&&city[k]===2),seen=new Set();for(const k0 of TH.keys())for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const s0=k0+b*GW+a;if(seen.has(s0)||!can(s0)||!nc(s0)&&band(s0))continue;const R=[s0],T=new Map();seen.add(s0);let i=0,yd=0,ot=0;while(i<R.length){const c=R[i++];for(const e of [1,-1,GW,-GW]){const q=c+e;if(can(q)&&(nc(q)||!band(q))){if(!seen.has(q)){seen.add(q);R.push(q);}continue;}const m=MASK[q];if(CL[q]<2&&m!==M.BLD&&m!==M.WATER&&!(city&&city[q]===1)){yd++;T.set(CL[q],(T.get(CL[q])||0)+1);}else ot++;}}
      if(R.length>70||yd<(yd+ot)*0.3)continue;let c=0,m=0;for(const [q,v] of T)if(v>m){m=v;c=q;}for(const k of R)CL[k]=c;n+=R.length;}PATHS.stat.back=[fill.length,n];}
  /* (the City's pavement stops for the eleven metres of a yard's way in, each end a wavy tongue, though people walk straight on: the slabs go across, their back edge one line) */
  if(at(558.5,-572.5)>=0&&inPaths(558,-573)){let n=0;for(let z=-573;z<=-571;z++)for(let x=537;x<=565;x++){const k=at(x+0.5,z+0.5);if(cov.has(k)||CL[k]===SF.CONCRETE||MASK[k]!==M.WALK&&!(z===-573&&MASK[k]===M.FREE))continue;CL[k]=SF.CONCRETE;n++;}PATHS.stat.across=n;}
  tk('f');
  /* (what is left between a street and a path a step or two from it was a row of single squares of lawn, slabs and asphalt: one floor all along) */
  {const T=new Set(),TS=new Uint8Array(CL.length),pth=k=>cov.has(k);for(const k0 of cov)for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const k=k0+b*GW+a;if(k<0||TS[k])continue;TS[k]=1;if(cov.has(k))continue;const m=MASK[k];if(m!==M.WALK&&m!==M.PARK&&m!==M.FREE&&m!==M.RES||city&&city[k]===3||CL[k]>8)continue;for(const d of [1,-1,GW,-GW,GW+1,GW-1,1-GW,-1-GW])if((MASK[k+d]===M.ROAD||MASK[k+2*d]===M.ROAD)&&(pth(k-d)||pth(k-2*d))){T.add(k);break;}}
    const set=[];for(const k of T){const N=new Map();let t=0;for(let b=-5;b<=5;b++)for(let a=-5;a<=5;a++){const q=k+b*GW+a;if(!T.has(q))continue;N.set(CL[q],(N.get(CL[q])||0)+1);t++;}let c=-1,m=0;for(const [q,v] of N)if(v>m){m=v;c=q;}if(m<t*0.7)c=SF.CONCRETE;if(c!==CL[k])set.push([k,c]);}for(const [k,c] of set)CL[k]=c;for(const k of cov)if(!O.has(k)&&MASK[k]===M.WALK&&COB[k]===SF.CONCRETE&&CL[k]===SF.ASPHALT&&[1,-1,GW,-GW,2,-2,2*GW,-2*GW].some(d=>MASK[k+d]===M.ROAD))CL[k]=SF.CONCRETE;PATHS.stat.verge=[T.size,set.length];}
  /* (the stone lies over whatever floor is there: under it only what the ribbon shows on) */
  for(const q of S){if(!(q[6]&8))continue;const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz)||1,R=q[5]+0.8;for(let z=Math.floor(Math.min(q[1],q[3])-R);z<=Math.max(q[1],q[3])+R;z++)for(let x=Math.floor(Math.min(q[0],q[2])-R);x<=Math.max(q[0],q[2])+R;x++){const px=x+0.5-q[0],pz=z+0.5-q[1],u=(px*dx+pz*dz)/l;if(u<-0.6||u>l+0.6||Math.abs(-px*dz+pz*dx)/l>R)continue;const k=at(x+0.5,z+0.5);if(k<0||MASK[k]===M.ROAD||MASK[k]===M.WATER||MASK[k]===M.BLD||MASK[k]===M.BRIDGE||SOFT.has(CL[k])||CL[k]===4||CL[k]>12)continue;CL[k]=4;}}
  /* (and where paving lies along the stone, no line of lawn between them) */
  {const add=[];for(const q of S){if(!(q[6]&8))continue;const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz)||1,tx=dx/l,tz=dz/l,R=q[5]+1.2;for(let z=Math.floor(Math.min(q[1],q[3])-R);z<=Math.max(q[1],q[3])+R;z++)for(let x=Math.floor(Math.min(q[0],q[2])-R);x<=Math.max(q[0],q[2])+R;x++){const px=x+0.5-q[0],pz=z+0.5-q[1],u=px*tx+pz*tz,v=-px*tz+pz*tx,av=Math.abs(v);if(u<0||u>l||av<q[5]-1.3||av>R)continue;const k=at(x+0.5,z+0.5);if(k<0||MASK[k]!==M.WALK||!SOFT.has(CL[k]))continue;const f=(v<0?-1:1)*(q[5]+1.8)-v,n=at(x+0.5-tz*f,z+0.5+tx*f);if(n<0||MASK[n]!==M.WALK||SOFT.has(CL[n]))continue;add.push([k,av<q[5]?4:CL[n]]);}}for(const [k,c] of add)CL[k]=c;PATHS.stat.trim=add.length;}
  /* (a line of lawn thinner than a step between a path and the paving along it, by Champ-de-Mars and on the pier: that paving) */
  {const add=[];for(const [x0,x1,z0,z1] of [[716,734,-263,-253],[383,393,-85,-75]])for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){const k=at(x+0.5,z+0.5);if(k<0||MASK[k]!==M.PARK&&MASK[k]!==M.FREE||!SOFT.has(CL[k])||pathGap(x+0.5,z+0.5,false)>0.75)continue;for(const e of [1,-1,GW,-GW]){const q=k+e;if(MASK[q]===M.WALK&&!O.has(q)&&!SOFT.has(CL[q])){add.push([k,q]);break;}}}for(const [k,q] of add){MASK[k]=M.WALK;COB[k]=COB[q];CL[k]=CL[q];}PATHS.stat.thin=add.length;}
  /* (paving cells left with a lawn's code between a path and the paving along it) */
  {const add=[];for(const k of FL){if(MASK[k]!==M.WALK||O.has(k)||!SOFT.has(CL[k]))continue;for(const e of [1,-1,GW,-GW,2,-2,2*GW,-2*GW]){const q=k+e;if(MASK[q]===M.WALK&&!O.has(q)&&!SOFT.has(CL[q])){add.push([k,CL[q]]);break;}}}for(const [k,c] of add)CL[k]=c;PATHS.stat.walkSoft=add.length;}
  /* (concrete left showing beside a path's edge where nothing but a yard lies: the yard comes up to it) */
  {const add=[];for(const k of cov){if(CL[k]!==SF.CONCRETE||city&&city[k]===2||MASK[k]===M.ROAD||MASK[k]===M.BRIDGE)continue;let y0=0,y1=0,no=false;for(let b=-2;b<=2&&!no;b++)for(let a=-2;a<=2;a++){const q=k+b*GW+a;if(cov.has(q)||MASK[q]===M.BLD||MASK[q]===M.WATER)continue;const c=CL[q];if(c===0)y0++;else if(c===1&&MASK[q]!==M.ROAD)y1++;else{no=true;break;}}if(no||y0+y1<3)continue;add.push([k,y1>y0&&FL.has(k)?1:0]);}for(const [k,c] of add)CL[k]=c;PATHS.stat.rim=add.length;}
  /* (and no line of lawn left under a path's edge where only paving lies beside it) */
  {const add=[];for(const k of cov){if(!SOFT.has(CL[k])||MASK[k]===M.ROAD||MASK[k]===M.BRIDGE)continue;let n=0,bd=99,c=-1;for(let b=-2;b<=2&&n>=0;b++)for(let a=-2;a<=2;a++){const q=k+b*GW+a;if(cov.has(q)||MASK[q]===M.BLD||MASK[q]===M.WATER)continue;if(SOFT.has(CL[q])||MASK[q]===M.ROAD){n=-1;break;}n++;const d=a*a+b*b;if(d<bd&&(DR(CL[q])||FL.has(k))){bd=d;c=CL[q];}}if(n>=2&&c>=0)add.push([k,c]);}for(const [k,c] of add)CL[k]=c;PATHS.stat.rim2=add.length;}
  /* (a few cells of lawn left lying in a car park) */
  for(let z=-814;z<-800;z++)for(let x=790;x<802;x++){const k=at(x+0.5,z+0.5);if(k>=0&&MASK[k]===M.PARK&&SOFT.has(CL[k]))CL[k]=SF.ASPHALT;}
  tk('g');
  /* (2026-12-28, round 2: where a path runs out onto a road or a yard its ribbon broke off along the cells there. It ends in one straight joint short of them, and the asphalt comes up to it) */
  {const drw=(x,z)=>{const k=at(x,z);return k>=0&&MASK[k]!==M.ROAD&&(FL.has(k)||DR(CL[k]));};let n=0;for(let t=0;t<4;t++){const dead=new Set();for(const q of S){if(q[6]>=8||!(q[6]&3)||dead.has(q))continue;for(const e of [1,2]){if(!(q[6]&e))continue;const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz);if(l<0.05)continue;const tx=(e===1?1:-1)*dx/l,tz=(e===1?1:-1)*dz/l,x=e===1?q[0]:q[2],z=e===1?q[1]:q[3];
        const ok=u=>{for(const o of [-0.96,-0.5,0,0.5,0.96])if(!drw(x+tx*u-tz*q[5]*o,z+tz*u+tx*q[5]*o))return false;return true;};let u=0.05;if(ok(u))continue;while(u<5&&!ok(u))u+=0.2;if(u>=5)continue;let rd=-1;for(let v=-1.5;v<u&&rd<0;v+=0.5)for(const o of [0,-0.9,0.9]){const k=at(x+tx*v-tz*q[5]*o,z+tz*v+tx*q[5]*o);if(k>=0&&(MASK[k]===M.ROAD||CL[k]<2&&!O.has(k)&&MASK[k]!==M.BLD&&MASK[k]!==M.WATER)){rd=CL[k];break;}}
        const c=Math.min(u,l);if(rd>=0)for(let v=-1.5;v<=c-0.3;v+=0.35)for(let o=-q[5]-0.4;o<=q[5]+0.4;o+=0.4){const k=at(x+tx*v-tz*o,z+tz*v+tx*o);if(k>=0&&O.has(k)&&MASK[k]!==M.ROAD)CL[k]=rd;}n++;
        if(u>=l-0.25){dead.add(q);const ix=e===1?q[2]:q[0],iz=e===1?q[3]:q[1];for(const p of S){if(p===q||p[7]!==q[7]||p[6]>=8)continue;if(hyp(p[0]-ix,p[1]-iz)<0.06)p[6]|=1;else if(hyp(p[2]-ix,p[3]-iz)<0.06)p[6]|=2;}break;}
        if(e===1){q[0]+=tx*u;q[1]+=tz*u;q[4]+=u;}else{q[2]+=tx*u;q[3]+=tz*u;}}}
      if(dead.size){for(let i=S.length-1;i>=0;i--)if(dead.has(S[i]))S.splice(i,1);}else if(t)break;}
    /* (a straight end on a piece shorter than the path is wide: the round joint behind it stuck out past it. One piece there) */
    let m=0;const byId=new Map();for(const q of S)if(q[6]<8){let a=byId.get(q[7]);if(!a)byId.set(q[7],a=[]);a.push(q);}const gone=new Set();for(const a of byId.values())for(const q of a)for(const e of [1,2]){if(!(q[6]&e)||gone.has(q))continue;let l=hyp(q[2]-q[0],q[3]-q[1]),far=e===1?[q[2],q[3]]:[q[0],q[1]],end=e===1?[q[0],q[1]]:[q[2],q[3]],cur=q;const eat=[];while(l<q[5]+0.3){const nx=a.find(p=>p!==q&&!gone.has(p)&&!eat.includes(p)&&(e===1?hyp(p[0]-far[0],p[1]-far[1])<0.06:hyp(p[2]-far[0],p[3]-far[1])<0.06));if(!nx)break;const f2=e===1?[nx[2],nx[3]]:[nx[0],nx[1]],L=hyp(f2[0]-end[0],f2[1]-end[1])||1;/* (none where it bends) */let dv=0;for(const p of [far,...eat.map(p=>[p[0],p[1]]),...eat.map(p=>[p[2],p[3]])])dv=Math.max(dv,Math.abs((p[0]-end[0])*(f2[1]-end[1])-(p[1]-end[1])*(f2[0]-end[0]))/L);if(dv>0.4)break;eat.push(nx);far=f2;l+=hyp(nx[2]-nx[0],nx[3]-nx[1]);}
      if(!eat.length)continue;const last=eat[eat.length-1];if(e===1){q[2]=far[0];q[3]=far[1];q[6]|=last[6]&2;}else{q[0]=far[0];q[1]=far[1];q[4]=last[4];q[6]|=last[6]&1;}for(const p of eat)gone.add(p);m++;}
    if(gone.size)for(let i=S.length-1;i>=0;i--)if(gone.has(S[i]))S.splice(i,1);
    /* (two bike ways end to end: each a little over the other, no seam) */
    const BK=S.filter(q=>(q[6]&4)&&q[6]<8),X=[];for(const q of BK)for(const e of [1,2]){if(!(q[6]&e))continue;const x=e===1?q[0]:q[2],z=e===1?q[1]:q[3];if(BK.some(p=>p!==q&&((p[6]&1&&hyp(p[0]-x,p[1]-z)<0.3)||(p[6]&2&&hyp(p[2]-x,p[3]-z)<0.3))))X.push([q,e]);}for(const [q,e] of X){const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz)||1,o=0.6;if(e===1){q[0]-=dx/l*o;q[1]-=dz/l*o;q[4]-=o;}else{q[2]+=dx/l*o;q[3]+=dz/l*o;}}PATHS.stat.flat=[n,m,X.length];}
  /* (a path that ends on a square's floor stops at the square's edge: its last metre lay on the setts like a loose sheet) */
  {let sq=0;const F=(x,z)=>{const k=at(x,z);return k>=0&&MASK[k]!==M.ROAD&&!SOFT.has(CL[k])&&CL[k]===SF.PAVERS;};for(const q of S){if(q[6]>=4||!(q[6]&3))continue;for(const e of [1,2]){if(!(q[6]&e))continue;const dx=q[2]-q[0],dz=q[3]-q[1],l=hyp(dx,dz);if(l<2.5)continue;const tx=(e===1?1:-1)*dx/l,tz=(e===1?1:-1)*dz/l,x=e===1?q[0]:q[2],z=e===1?q[1]:q[3],on=u=>F(x+tx*u-tz*(q[5]+0.7),z+tz*u+tx*(q[5]+0.7))&&F(x+tx*u+tz*(q[5]+0.7),z+tz*u-tx*(q[5]+0.7));let u=0;while(u<1.8&&on(u))u+=0.1;if(u<0.4||u>=1.8)continue;u-=0.25;if(e===1){q[0]+=tx*u;q[1]+=tz*u;q[4]+=u;}else{q[2]+=tx*u;q[3]+=tz*u;}sq++;}}PATHS.stat.square=sq;}
  pitPieces(S,id);
  if(typeof location!=='undefined'&&/[?&]pathcheck/.test(location.search)){PATHS.CL=CL;PATHS.cov=cov;}/* (for data/check_paths.js: what lies under a path) */
  PATHS.own=O;tk('z');PATHS.stat.draw={t:TT.join(' '),again,cells:O.size,pieces:S.length,ms:Math.round(performance.now()-t0)};
}catch(e){PATHS.err='under: '+e;console.warn('[paths]',e);}}

/* the pieces ride at the foot of the ground's direction texture (no sampler left for one of their own): a texel per 4 m cell with up to eight
   piece numbers, then two texels a piece */
export function pathRows({data,w,h},{FW,FH,FS,X0,Z0}){if(!ON||!PATHS.segs.length)return {data,h};const S=PATHS.segs;if(S.length>4090){console.warn('[paths] too many pieces',S.length);S.length=4090;}
  const C=new Map();S.forEach((s,n)=>{const R=s[5]+0.6;for(let j=Math.floor((Math.min(s[1],s[3])-R-Z0)/FS);j<=Math.floor((Math.max(s[1],s[3])+R-Z0)/FS);j++)for(let i=Math.floor((Math.min(s[0],s[2])-R-X0)/FS);i<=Math.floor((Math.max(s[0],s[2])+R-X0)/FS);i++){if(i<0||j<0||i>=FW||j>=FH)continue;
      /* (the piece really reaches the cell) */const cx=X0+(i+0.5)*FS,cz=Z0+(j+0.5)*FS,dx=s[2]-s[0],dz=s[3]-s[1],u=clamp(((cx-s[0])*dx+(cz-s[1])*dz)/(dx*dx+dz*dz||1),0,1),d=hyp(cx-s[0]-dx*u,cz-s[1]-dz*u);if(d>R+FS*0.71)continue;const k=j*FW+i;let a=C.get(k);if(!a)C.set(k,a=[]);a.push([d,n+1]);}});
  const rows=Math.ceil(S.length*2/FW),H=h+FH+rows,D=new Float32Array(FW*H*4);D.set(data);let over=0;
  /* (the pieces that change nothing in a square go first: they lie wholly inside the others) */
  const sdf=(s,x,z)=>{const dx=s[2]-s[0],dz=s[3]-s[1],l=hyp(dx,dz)||1e-3,u=((x-s[0])*dx+(z-s[1])*dz)/l,v=Math.abs(-(x-s[0])*dz+(z-s[1])*dx)/l,o=Math.max(-u,u-l);return o<=0?v-s[5]:(u<0?s[6]&1:s[6]&2)?Math.max(v-s[5],o):hyp(v,o)-s[5];};
  const thin=(k,a)=>{const x0=X0+(k%FW)*FS,z0=Z0+((k/FW)|0)*FS,Q=[];for(let j=0;j<=12;j++)for(let i=0;i<=12;i++)Q.push([x0+i*FS/12,z0+j*FS/12]);const L=a.filter(p=>S[p[1]-1][6]<8),D=L.map(p=>Q.map(q=>sdf(S[p[1]-1],q[0],q[1])));while(a.length>8){let b=-1,bc=1e9;for(let i=0;i<L.length;i++){if(!L[i])continue;let c=0;for(let q=0;q<Q.length;q++){const d=D[i][q];if(d>0.3)continue;let m=9;for(let j=0;j<L.length;j++)if(j!==i&&L[j]&&D[j][q]<m&&!((S[L[i][1]-1][6]&4)&&!(S[L[j][1]-1][6]&4)))m=D[j][q];const w=Math.min(m,0.3)-Math.max(d,-0.3);if(w>c)c=w;}if(c<bc){bc=c;b=i;}}if(b<0)break;if(bc>0.05)return;a.splice(a.indexOf(L[b]),1);L[b]=null;}};
  for(const [k,a] of C){if(a.length>8)thin(k,a);a.sort((p,q)=>p[0]-q[0]);if(a.length>8){over++;a.length=8;}const o=(h*FW+k)*4;for(let i=0;i<4;i++)D[o+i]=(a[i*2]?a[i*2][1]:0)+(a[i*2+1]?a[i*2+1][1]:0)*4096;}
  S.forEach((s,n)=>{const o=((h+FH)*FW+n*2)*4;D[o]=s[0];D[o+1]=s[1];D[o+2]=s[2];D[o+3]=s[3];D[o+4]=s[4];D[o+5]=s[5];D[o+6]=s[6];D[o+7]=s[7];});
  PATHS.tex={row:h,FW,FH};PATHS.stat.tex={rows:H-h,over,cells:C.size};return {data:D,h:H};}

/* the ground's shader: how far from the nearest edge (minus inside), how far along, which finish */
const GL=()=>{const {row,FW,FH}=PATHS.tex;return `
float ptCov=0.0;vec3 ptCol=vec3(0.0);
float ptH(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ptN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ptH(i),ptH(i+vec2(1.0,0.0)),f.x),mix(ptH(i+vec2(0.0,1.0)),ptH(i+vec2(1.0,1.0)),f.x),f.y);}
${WALK_GLSL}void pathAt(vec2 w,float fw){vec2 cf=floor((w-flowR.xy)*0.25);if(cf.x<0.0||cf.y<0.0||cf.x>${FW-1}.5||cf.y>${FH-1}.5)return;
 vec4 q=texelFetch(flowT,ivec2(int(cf.x),${row}+int(cf.y)),0);if(q.x<0.5)return;
 float D[8];float I[8];float A[8];float a1=0.0,aB=0.0;vec2 T[8];float dC=1e3,dB=1e3,sB=0.0,iB=0.0;vec2 tB=vec2(1.0,0.0);float d1=1e3,s1=0.0,fin=0.0,id1=0.0,dS=1e3,sS=0.0,dP=1e3;vec2 t1=vec2(1.0,0.0);int m=0;
 for(int i=0;i<8;i++){float v=q[i/2];float hi=floor(v/4096.0);float n=(i-(i/2)*2)==0?v-hi*4096.0:hi;D[i]=1e3;I[i]=0.0;A[i]=0.0;T[i]=vec2(1.0,0.0);if(n<0.5)continue;int o=(int(n+0.5)-1)*2;
  vec4 a=texelFetch(flowT,ivec2(o%${FW},${row+FH}+o/${FW}),0),b=texelFetch(flowT,ivec2((o+1)%${FW},${row+FH}+(o+1)/${FW}),0);
  vec2 e=a.zw-a.xy;float l=max(length(e),1e-4);e/=l;vec2 p=w-a.xy;float u=dot(p,e),lat=abs(dot(p,vec2(-e.y,e.x))),f=b.z,over=max(-u,u-l),d;
  bool fa=mod(f,2.0)>0.5,fb=mod(floor(f/2.0),2.0)>0.5;
  if(over<=0.0)d=lat-b.y;else if((u<0.0&&fa)||(u>l&&fb))d=max(lat-b.y,over);else d=length(vec2(lat,over))-b.y;
  if(f>15.5){dP=min(dP,d);continue;}if(f>7.5){if(d<dS){dS=d;sS=b.x+u;}continue;}
  D[i]=d;I[i]=b.w;T[i]=e;A[i]=b.x+clamp(u,0.0,l);if(f>3.5){if(d<dB){dB=d;sB=b.x+u;tB=e;iB=b.w;aB=A[i];}}else dC=min(dC,d);if(d<d1){d1=d;s1=b.x+u;t1=e;fin=f>3.5?1.0:0.0;id1=b.w;a1=A[i];}}
 /* (where a footway crosses a bike way the asphalt runs through, edge and all) */if(dB<0.0){d1=dB;s1=sB;t1=tB;id1=iB;a1=aB;fin=1.0;}else if(fin>0.5&&dC<0.9)fin=0.0;/* (the rounding between the two is the footway's) */
 if(d1<=0.9&&!(dS<-0.05&&fin<0.5)){float d2=1e3,d3=1e3;for(int i=0;i<8;i++){if(abs(T[i].x*t1.y-T[i].y*t1.x)>(abs(I[i]-id1)>0.5?0.42:0.8)&&(abs(I[i]-id1)>0.5||abs(A[i]-a1)>6.0))d2=min(d2,D[i]);else if(abs(I[i]-id1)>0.5)d3=min(d3,D[i]);}
 float h=dB<0.0?0.0:max(1.7-abs(d1-d2),0.0)/1.7,d=d1-h*h*0.425;ptCov=1.0-smoothstep(-fw,fw,d);if(ptCov>0.0){
 float n1=ptN(w*0.33),n2=ptN(w*2.3),n3=ptN(w*19.0),n4=ptN(w*71.0),nr=1.0-smoothstep(6.0,34.0,length(vViewPosition));
 if(fin>0.5){vec3 c=vec3(0.165,0.166,0.172)*(0.93+0.1*n1)*(1.0+(n4-0.5)*0.22*nr);float ed=smoothstep(-0.11-fw,-0.11+fw,d);ptCol=mix(c,vec3(0.40,0.395,0.38),ed);}
 else{vec3 c=vec3(0.415,0.408,0.392)*(0.955+0.09*n1)*(0.985+0.03*n2)*(1.0+((n3-0.5)*0.05+(n4-0.5)*0.07)*nr);
  float pn=floor(s1/2.0);c*=0.982+0.036*ptH(vec2(pn,id1));/* (each poured slab its own tone, just) */
  float jt=abs(fract(s1/2.0+0.5)-0.5)*2.0,jw=max(0.007,fw*0.6),in2=smoothstep(0.0,0.35,d2-0.1)*smoothstep(-0.6,-0.3,d3);/* (no cut runs through a place where two paths meet) */
  float j=(1.0-smoothstep(jw,jw+fw,jt))*min(1.0,0.012/jw)*in2*step(d,-0.17);
  float gb=(1.0-smoothstep(0.006,0.006+fw,abs(d+0.17)))*min(1.0,0.014/fw);/* the border's groove */
  c*=1.0-0.42*max(j,gb);if(d>-0.17)c*=1.055;c*=1.0-0.20*smoothstep(-0.028,0.0,d)*nr;ptCol=c;}
 }}
 if(dS<0.3&&!(fin>0.5&&d1<0.0))stoneAt(w,fw,dS,sS,dP);}
`;};
export function pathGround(sh){if(!ON||!PATHS.tex)return;try{const f=sh.fragmentShader,a='float steep=0.0;',b='#include <specularmap_fragment>',c='bool sdfOn=';if(!f.includes(a)||!f.includes(b)||!f.includes(c)||!f.includes('void main() {')){console.warn('[paths] the ground shader changed: paths left plain');PATHS.err='shader';return;}
  sh.fragmentShader=f.replace('void main() {',GL()+'\nvoid main() {')
    .replace(a,'float ptF=max(length(fwidth(vW))*0.7,0.004);if(idM<0.5||(idM>1.5&&idM<2.5)||(idM>3.5&&idM<9.5)||idM>12.5||texture2D(sidT,vMUv).a>0.99){pathAt(vW,ptF);if(ptCov>0.5){id=fin2(ptCov);sdfOn=false;}}\n      '+a)
    .replace(b,'if(ptCov>0.0){diffuseColor.rgb=mix(diffuseColor.rgb,ptCol,ptCov);gSpec=mix(gSpec,0.75,ptCov);}\n'+b)
    .replace('float ptCov=0.0;','float ptCov=0.0;float fin2(float c){return 2.0;}');
}catch(e){PATHS.err='shader: '+e;console.warn('[paths]',e);}}

/* ---------------------------------------------------------------- the footbridges' decks: one straight, gentle line from bank to bank */
export function deckLine(L,sA,sB,hA,hB,ground,arch=0){const W=Math.max(0.1,sB-sA),g=Math.abs(hB-hA)/W,a=arch||Math.min(0.45,0.012*W)*Math.max(0,1-g/0.05);
  return s=>s<=sA?Math.max(ground(s),hA-(sA-s)*0.08):s>=sB?Math.max(ground(s),hB-(s-sB)*0.08):hA+(hB-hA)*(s-sA)/W+a*Math.sin(Math.PI*(s-sA)/W);}
let DP=[],DU=[],DI=[],DN=[];
/* the slab: top, two edges, underside; its picture runs along it in metres */
export function deckMesh(at,Y,s0,s1,half,th=0.34){const n=Math.max(1,Math.ceil((s1-s0)/1.2)),R=[];for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,p=at(s),y=Y(s);R.push([s,p.x,y,p.z,-p.tz,p.tx]);}
  const quad=(a,b,c,d,n1,ua,ub)=>{const o=DP.length/3;for(const [q,u] of [[a,ua[0]],[b,ua[1]],[c,ub[1]],[d,ub[0]]]){DP.push(q[0],q[1],q[2]);DU.push(u[0],u[1]);DN.push(n1[0],n1[1],n1[2]);}DI.push(o,o+1,o+2,o,o+2,o+3);};
  for(let i=0;i<n;i++){const [sa,ax,ay,az,nx,nz]=R[i],[sb,bx,by,bz,mx,mz]=R[i+1],P=(x,y,z,qx,qz,o,h)=>[x+qx*o,y+h,z+qz*o];
    const u0=sa/2,u1=sb/2,w=half/2;
    quad(P(ax,ay,az,nx,nz,-half,0),P(ax,ay,az,nx,nz,half,0),P(bx,by,bz,mx,mz,half,0),P(bx,by,bz,mx,mz,-half,0),[0,1,0],[[u0,0.5-w],[u0,0.5+w]],[[u1,0.5-w],[u1,0.5+w]]);
    for(const sd of [1,-1]){const a=P(ax,ay,az,nx,nz,sd*half,0),b=P(ax,ay,az,nx,nz,sd*half,-th),c=P(bx,by,bz,mx,mz,sd*half,-th),d=P(bx,by,bz,mx,mz,sd*half,0),N=[nx*sd,0,nz*sd],e=[[u0,0.06],[u0,0.2]],f=[[u1,0.06],[u1,0.2]];if(sd>0)quad(a,b,c,d,N,e,f);else quad(d,c,b,a,N,f.map(q=>q),e);}
    quad(P(ax,ay,az,nx,nz,half,-th),P(ax,ay,az,nx,nz,-half,-th),P(bx,by,bz,mx,mz,-half,-th),P(bx,by,bz,mx,mz,half,-th),[0,-1,0],[[u0,0.06],[u0,0.2]],[[u1,0.06],[u1,0.2]]);}
  /* its two ends closed */for(const [r,sd] of [[R[0],-1],[R[n],1]]){const [,x,y,z,nx,nz]=r,p=(o,h)=>[x+nx*o,y+h,z+nz*o],N=[nz*sd,0,-nx*sd],e=[[0.1,0.06],[0.1,0.2]];if(sd>0)quad(p(half,0),p(half,-th),p(-half,-th),p(-half,0),N,e,e);else quad(p(-half,0),p(-half,-th),p(half,-th),p(half,0),N,e,e);}}
export function decksBuild({THREE,scene,mkCanvas}){if(!DP.length)return;const S=512,c=mkCanvas(S,S),g=c.getContext('2d');let sd=28;const r=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296;};
  g.fillStyle='#b9b6ae';g.fillRect(0,0,S,S);for(let i=0;i<14000;i++){const v=165+r()*42|0;g.fillStyle=`rgba(${v},${v-2},${v-7},0.28)`;const w=1+(r()*2|0);g.fillRect(r()*S,r()*S,w,w);}for(let i=0;i<14;i++){g.fillStyle=`rgba(110,106,98,${0.03+r()*0.04})`;g.beginPath();g.ellipse(r()*S,r()*S,20+r()*60,12+r()*40,r()*3,0,7);g.fill();}
  g.fillStyle='rgba(70,68,64,0.75)';g.fillRect(0,0,3,S);g.fillStyle='rgba(255,255,255,0.18)';g.fillRect(3,0,2,S);/* (a cut every 2 m, square to the way) */
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(DP,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(DN,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(DU,2));q.setIndex(DI);
  const m=new THREE.Mesh(q,new THREE.MeshLambertMaterial({map:t,color:0x9a9a98,side:THREE.DoubleSide}));m.name='pathDecks';m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);PATHS.stat.decks={tris:DI.length/3};PATHS.deckMat=m.material;DP=[];DU=[];DI=[];DN=[];}

/* the last lips: where a path runs onto something higher than its own ground (a promenade's slab, a quay's coping, a bridge's landing, the bank a
   stair was cut into), the ground before it is drawn up in an even slope, 1 in 12 where there is room, as wide as the path. After those are laid,
   before the ground is drawn. Three rounds, so a path that joins a raised one follows it. */
/* (ground nearer to another path, or to another leg of the same one, is that one's) */
const other=(x,z,r,s,v)=>{for(const q of PATHS.roads){if(!q.seg||q.pb)continue;if(q!==r){const B=q.bb2||(q.bb2=q.seg.reduce((b,g)=>[Math.min(b[0],g.ax,g.bx),Math.min(b[1],g.az,g.bz),Math.max(b[2],g.ax,g.bx),Math.max(b[3],g.az,g.bz)],[1e9,1e9,-1e9,-1e9]));if(x<B[0]-4||x>B[2]+4||z<B[1]-4||z>B[3]+4)continue;}
      for(const g of q.seg){if(q===r&&g.s0+g.l>s-6&&g.s0<s+6)continue;const u=clamp((x-g.ax)*g.tx+(z-g.az)*g.tz,0,g.l);if(hyp(x-g.ax-g.tx*u,z-g.az-g.tz*u)<Math.min(v-0.2,q.skw/2+1))return true;}}return false;};
export function promBands({cap=()=>NaN,roads=[],ELEV,EX0,EZ0,EW,EH,roadAt,terrainAt,maskAt,M}){if(!ON||!ELEV)return;const VV=new Map();for(const r of PATHS.roads){if(!r.plain||!r.seg||!r.L||!/^Promenade du vieux/i.test(r.n||''))continue;const half=r.skw/2,N=Math.max(2,Math.round(r.L*2)),ds=r.L/N;for(const sd of [1,-1]){const Y=[];for(let i=0;i<=N;i++){const p=roadAt(r,i*ds),h=[];for(const o of [0.3,0.7,1.1,1.5,1.9]){const x=p.x-p.tz*sd*(half+o),z=p.z+p.tx*sd*(half+o),m=maskAt(x,z);if(m===M.PARK||m===M.WALK||m===M.FREE)h.push(terrainAt(x,z));}h.sort((a,b)=>a-b);Y.push(h.length>2?h[h.length>>1]:NaN);}
      const A=Y.map((y,i)=>{if(!(y===y))return NaN;let t=0,w=0;for(let j=Math.max(0,i-5);j<=Math.min(N,i+5);j++)if(Y[j]===Y[j]&&Math.abs(Y[j]-y)<0.25){t+=Y[j];w++;}return t/w;}),V=new Map();
      for(let i=0;i<=N;i++){if(!(A[i]===A[i]))continue;const p=roadAt(r,i*ds);for(let j=Math.ceil(p.z-half-4-EZ0);j<=p.z+half+4-EZ0;j++)for(let a=Math.ceil(p.x-half-4-EX0);a<=p.x+half+4-EX0;a++){if(a<1||j<1||a>=EW-1||j>=EH-1)continue;const x=EX0+a,z=EZ0+j,dx=x-p.x,dz=z-p.z,u=Math.abs(dx*p.tx+dz*p.tz),v=(-dx*p.tz+dz*p.tx)*sd;if(u>0.8||v<half-0.6||v>half+3.6)continue;const k=j*EW+a,o=V.get(k);if(!o||u<o[1])V.set(k,[A[i],u,v,i*ds]);}}
      for(const [k,[y,,v,at]] of V){const x=EX0+k%EW,z=EZ0+((k/EW)|0),e=ELEV[k]/10;if(Math.abs(e-y)>0.45||other(x,z,r,at,Math.max(v,half+1.2))||roads.some(q=>q.k==='steps'&&!q.sk&&q.seg&&q.seg.some(g=>{const u=clamp((x-g.ax)*g.tx+(z-g.az)*g.tz,-1,g.l+1);return hyp(x-g.ax-g.tx*u,z-g.az-g.tz*u)<3;})))continue;let ok=true;for(const [a,b] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const m=maskAt(x+a,z+b);if(m!==M.PARK&&m!==M.WALK&&m!==M.FREE||cap(x+a,z+b)===cap(x+a,z+b))ok=false;}if(!ok)continue;const w=v<=half+2.5?1:1-smooth(half+2.5,half+3.6,v);VV.set(k,(e+(y-e)*w)*10);}}}
  for(const [k,y] of VV)ELEV[k]=y;PATHS.bandV=VV;PATHS.stat.bands=VV.size;}
export function meetFloors({own=()=>true,way=own,deck=()=>NaN,face=()=>0,cap=()=>NaN,roads=[],ELEV,EX0,EZ0,EW,EH,roadAt,heightAt,terrainAt,maskAt,M}){if(!ON||!ELEV)return;try{let n=0,mx=0;const DS=0.25;
  /* (a line of the map that lies in a building from end to end, the halls of the Grand Quai and two sheds: nobody walks it) */
  PATHS.inside=[];PATHS.roads=PATHS.roads.filter(r=>{if(!r.seg||!r.L||r.b||r.stone)return true;for(const q of every(r.pts||r.p,1))if(maskAt(q[0],q[1])!==M.BLD)return true;r.sk=0;const m=midOf(r.pts||r.p);PATHS.inside.push([Math.round(m[0]),Math.round(m[1]),Math.round(r.L)]);return false;});
  const ST=[];for(const r of roads)if(r.k==='steps'&&!r.sk&&r.seg)for(const g of r.seg)ST.push([g,clamp(r.w,1.4,4)/2+0.7]);
  const onStair=(x,z)=>{for(const [g,w] of ST){const dx=x-g.ax,dz=z-g.az,u=dx*g.tx+dz*g.tz;if(u>-1.2&&u<g.l+1.2&&Math.abs(-dx*g.tz+dz*g.tx)<w)return true;}return false;};/* (a stair's own ground stays under its treads) */
  /* (little kinks where two paths meet, a dip of a few centimetres in the middle of the way: evened out, never by more than 7 cm) */
  {const E=new Map(),four=[[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]];for(const r of PATHS.roads){if(!r.seg||!r.L||r.deckAll||r.pb||r.stone||r.plain)continue;const R=r.skw/2+0.4;for(const g of r.seg)for(let j=Math.ceil(Math.min(g.az,g.bz)-R-EZ0);j<=Math.max(g.az,g.bz)+R-EZ0;j++)for(let i=Math.ceil(Math.min(g.ax,g.bx)-R-EX0);i<=Math.max(g.ax,g.bx)+R-EX0;i++){if(i<2||j<2||i>=EW-2||j>=EH-2)continue;const k=j*EW+i;if(E.has(k))continue;const x=EX0+i,z=EZ0+j,u=clamp((x-g.ax)*g.tx+(z-g.az)*g.tz,0,g.l);if(hyp(x-g.ax-g.tx*u,z-g.az-g.tz*u)>R)continue;
        let ok=!onSteps(x,z)&&heightAt(x,z)-terrainAt(x,z)<=0.03,w=0;for(const [a,b] of four){const X=x+a,Z=z+b,m=maskAt(X,Z);if(m===M.WALK){if(own(X,Z))w++;else ok=false;/* (never a square's floor: a thin floor of its own may lie on it) */}else if(m!==M.PARK&&m!==M.FREE)ok=false;if(cap(X,Z)===cap(X,Z)||deck(X,Z)===deck(X,Z))ok=false;}for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(onStair(x+a,z+b))ok=false;if(ok&&w>1)E.set(k,ELEV[k]);else E.set(k,NaN);}}
    let n=0;for(let t=0;t<14;t++)for(const [k,o] of E){if(!(o===o))continue;let a=0,w=0;for(const q of [k-1,k+1,k-EW,k+EW])if(E.has(q)){a+=ELEV[q];w++;}if(w<3)continue;a/=w;/* (the way's own ground: the lawn beside it does not pull) */ELEV[k]=clamp(ELEV[k]+(a-ELEV[k])*0.6,o-0.7,o+0.7);if(!t)n++;}PATHS.stat.kinks=n;}
  for(let round=0;round<3;round++)for(const r of PATHS.roads){if(!r.seg||!r.L||r.deckAll||r.pb)continue;const half=r.skw/2,N=Math.max(2,Math.round(r.L/DS)),ds=r.L/N,H=[],T=[],P=[];
    const hAt=(x,z)=>{const m=maskAt(x,z);return m===M.WATER||m===M.BLD?NaN:heightAt(x,z);};
    for(let i=0;i<=N;i++){const p=roadAt(r,ds*i),m=maskAt(p.x,p.z);P.push(p);T.push(m===M.ROAD||m===M.BRIDGE?NaN:terrainAt(p.x,p.z));H.push(hAt(p.x,p.z));}
    const a=P[0],b=P[N],e0=hAt(a.x-a.tx*0.6,a.z-a.tz*0.6),e1=hAt(b.x+b.tx*0.6,b.z+b.tz*0.6);/* (what the path runs into at its two ends) */
    let Y=null;for(const g of [0.083,0.11,0.15,0.22]){const y=H.slice(),st=g*ds;if(e0===e0&&e0-y[0]<0.62&&!(y[0]>=e0-0.6*g))y[0]=e0-0.6*g;if(e1===e1&&e1-y[N]<0.62&&!(y[N]>=e1-0.6*g))y[N]=e1-0.6*g;
      /* (from a slab's edge the first metre lies level with it) */{const up=i=>H[i]-T[i]>0.03,gd=i=>H[i]-T[i]<=0.03;for(let i=0;i<=N;i++)if(up(i))for(const d of [1,-1]){if(!(i+d>=0&&i+d<=N&&gd(i+d)))continue;const e=H[i]-H[i+d];if(e<0.02||e>0.4)continue;for(let j=1;j<=4;j++){const k=i+d*j;if(k<0||k>N||!gd(k))break;if(H[i]-0.01>y[k])y[k]=H[i]-0.01;}}}
      for(let i=1;i<=N;i++)if(y[i-1]===y[i-1]&&H[i]===H[i]&&y[i-1]-st>y[i])y[i]=y[i-1]-st;for(let i=N-1;i>=0;i--)if(y[i+1]===y[i+1]&&H[i]===H[i]&&y[i+1]-st>y[i])y[i]=y[i+1]-st;
      let up=0;for(let i=0;i<=N;i++)if(y[i]-H[i]>up)up=y[i]-H[i];if(up<=0.95||g===0.22){Y=y;break;}}
    const V=new Map();for(let i=0;i<=N;i++){const up=Y[i]-H[i];if(!(up>0.02)||up>1.6||!(T[i]===T[i])||H[i]-T[i]>0.03)continue;mx=Math.max(mx,up);n++;const q=P[i];
      for(let jj=Math.floor(q.z-half-2-EZ0);jj<=q.z+half+3-EZ0;jj++)for(let ii=Math.floor(q.x-half-2-EX0);ii<=q.x+half+3-EX0;ii++){if(ii<0||jj<0||ii>=EW||jj>=EH||onSteps(EX0+ii,EZ0+jj))continue;const x=EX0+ii,z=EZ0+jj,dx=x-q.x,dz=z-q.z,u=dx*q.tx+dz*q.tz,v=Math.abs(-dx*q.tz+dz*q.tx);if(Math.abs(u)>(i===0||i===N?1.2:0.75)||v>half+2||(v>half&&other(x,z,r,ds*i,v)))continue;
        const k=jj*EW+ii,o=V.get(k);if(!o||Math.abs(u)<o[2])V.set(k,[Y[i]-0.01,v,Math.abs(u)]);}}
    for(let [k,[y,v]] of V){const x=EX0+k%EW,z=EZ0+((k/EW)|0),m=maskAt(x+0.01,z+0.01);if(m!==M.BRIDGE&&m!==M.WATER&&deck(x,z)!==deck(x,z)){const h=heightAt(x,z);if(h-terrainAt(x,z)>0.03&&!(cap(x,z)===cap(x,z)))y=Math.min(y,h-0.03);}/* (under a slab, the ramp to the water, the ground stays under it) */if(m===M.WATER||m===M.BLD||m===M.ROAD||onStair(x,z))continue;const e=ELEV[k]/10,w=v<=half+0.6?1:1-smooth(0,1,(v-half-0.6)/1.4);if(y>e&&y-e<1.6)ELEV[k]=(e+(y-e)*w)*10;}}
  /* the paved places round the locks: one even fall between their edges, no waves where two paths pull at it */
  {const X0=300,X1=430,Z0=555,Z1=1015,w=X1-X0,E=[];const open=(x,z)=>{for(let a=-2;a<2;a++)for(let c=-2;c<2;c++){const X=x+a+0.5,Z=z+c+0.5;if(maskAt(X,Z)!==M.WALK||heightAt(X,Z)-terrainAt(X,Z)>0.03)return false;}return true;};
    for(let z=Z0;z<Z1;z++)for(let x=X0;x<X1;x++){const i=Math.round(x-EX0),j=Math.round(z-EZ0);if(i>0&&j>0&&i<EW-1&&j<EH-1&&open(EX0+i,EZ0+j))E.push(j*EW+i);}
    for(let it=0;it<80;it++)for(const k of E)ELEV[k]=(ELEV[k-1]+ELEV[k+1]+ELEV[k-EW]+ELEV[k+EW])/4;PATHS.stat.even=E.length;
    /* (the place by the round tower, between the low walk and the high one: its edges too) */
    {const B=[],L=new Set();const cl=(X,Z)=>{let land=0,no=false;for(const [a,b] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const m=maskAt(X+a,Z+b),v=cap(X+a,Z+b);if(m===M.WALK||m===M.PARK)land++;if(m===M.BLD||m===M.BRIDGE||v===v)no=true;}return [land,no];};
      /* (under the coping, never over it) */for(let z=864;z<884;z++)for(let x=324;x<346;x++){const i=Math.round(x-EX0),j=Math.round(z-EZ0),k=j*EW+i;let c=1e9;for(const [a,b] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const v=cap(EX0+i+a,EZ0+j+b);if(v<c)c=v;}if(c<1e8&&(ELEV[k]/10>c-0.03||ELEV[k]/10<c-0.3&&face(EX0+i,EZ0+j)>=0.6&&x<332))ELEV[k]=(c-0.03)*10;}
      for(let z=864;z<884;z++)for(let x=324;x<346;x++){const i=Math.round(x-EX0),j=Math.round(z-EZ0),k=j*EW+i,[land,no]=cl(EX0+i,EZ0+j);if(land&&ELEV[k]>-30)L.add(k);if(land&&!no&&ELEV[k]>-30&&x>324&&x<345&&z>864&&z<883)B.push(k);}
      for(let it=0;it<250;it++)for(const k of B){let t=0,n=0;for(const q of [k-1,k+1,k-EW,k+EW])if(L.has(q)){t+=ELEV[q];n++;}if(n)ELEV[k]=t/n;}}}
  /* and the ground under a quay's slabs stays just under them, so their inner edge shows straight; a hole left right behind them at the basin's foot is filled, still inside
     the quay's face */
  {let fill=0;for(const r of PATHS.roads){if(!r.seg||r.deckAll||r.pb)continue;const R=r.skw/2+3;for(const g of r.seg)for(let j=Math.floor(Math.min(g.az,g.bz)-R-EZ0);j<=Math.max(g.az,g.bz)+R-EZ0;j++)for(let i=Math.floor(Math.min(g.ax,g.bx)-R-EX0);i<=Math.max(g.ax,g.bx)+R-EX0;i++){if(i<0||j<0||i>=EW||j>=EH)continue;let c=1e9;for(const [a,b] of [[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]]){const v=cap(EX0+i+a,EZ0+j+b);if(v<c)c=v;}if(c>1e8)continue;const k=j*EW+i,e=ELEV[k]/10;
      if(e>c-0.025&&e-c<0.7)ELEV[k]=(c-0.025)*10;else if(e<c-0.3&&e>c-14&&EX0+i>318&&EX0+i<328&&EZ0+j>990&&EZ0+j<1012&&face(EX0+i,EZ0+j)>0.7){ELEV[k]=(c-0.04)*10;fill++;}}}PATHS.stat.fill=fill;}
  /* (the Promenade's bands of slabs were laid on ground levelled for them, promBands: as it was then) */
  if(PATHS.bandV)for(const [k,y] of PATHS.bandV)ELEV[k]=y;
  /* (and under a mapped flight the ground stays below its treads: buildSteps' own line) */
  {let c=0;for(const r of roads){if(!r._line||!r.seg)continue;const [yA,dy,w]=r._line,R=w/2+0.45;for(const g of r.seg)for(let j=Math.ceil(Math.min(g.az,g.bz)-R-EZ0);j<=Math.max(g.az,g.bz)+R-EZ0;j++)for(let i=Math.ceil(Math.min(g.ax,g.bx)-R-EX0);i<=Math.max(g.ax,g.bx)+R-EX0;i++){if(i<0||j<0||i>=EW||j>=EH)continue;const x=EX0+i-g.ax,z=EZ0+j-g.az,u=x*g.tx+z*g.tz;const su=g.s0+u;if(u<-0.2||u>g.l+0.2||su<0.2||su>r.L-0.2||Math.abs(-x*g.tz+z*g.tx)>R||PATHS.roads.some(q=>q.seg&&!q.pb&&q.seg.some(h=>{const a=EX0+i-h.ax,b=EZ0+j-h.az,t=clamp(a*h.tx+b*h.tz,0,h.l);return hyp(a-h.tx*t,b-h.tz*t)<q.skw/2+0.6;})))continue;const k=j*EW+i,y=yA+dy*clamp(su,0,r.L)/r.L-0.06;if(ELEV[k]/10>y&&ELEV[k]/10-y<2.5){ELEV[k]=y*10;c++;}}}PATHS.stat.flight=c;}
  /* (2026-12-28: and the short bends the rounds above left, five to ten centimetres in half a metre where one path meets another: spread over the two or
     three metres round them. An even slope stays as it is; a slab, a street or a square keeps its height and the path comes to it) */
  {const E=new Map(),four=[[-0.5,-0.5],[0.5,-0.5],[-0.5,0.5],[0.5,0.5]];for(const r of PATHS.roads){if(!r.seg||!r.L||r.deckAll||r.pb||r.stone||r.k==='steps')continue;const R=r.skw/2+0.5;for(const g of r.seg)for(let j=Math.ceil(Math.min(g.az,g.bz)-R-EZ0);j<=Math.max(g.az,g.bz)+R-EZ0;j++)for(let i=Math.ceil(Math.min(g.ax,g.bx)-R-EX0);i<=Math.max(g.ax,g.bx)+R-EX0;i++){if(i<2||j<2||i>=EW-2||j>=EH-2)continue;const k=j*EW+i;if(E.has(k))continue;const x=EX0+i,z=EZ0+j,u=clamp((x-g.ax)*g.tx+(z-g.az)*g.tz,0,g.l);if(hyp(x-g.ax-g.tx*u,z-g.az-g.tz*u)>R)continue;
      const h=heightAt(x,z),t=terrainAt(x,z);let ok=!onSteps(x,z)&&h-t<=0.03&&!(PATHS.bandV&&PATHS.bandV.has(k)),wall=false,w=0;for(const [a,b] of four){const X=x+a,Z=z+b,m=maskAt(X,Z);if(m===M.WALK){if(way(X,Z))w++;else ok=false;}else if(m===M.BLD||m===M.WATER||m===M.BRIDGE)wall=true;else if(m!==M.PARK&&m!==M.FREE)ok=false;if(cap(X,Z)===cap(X,Z)||deck(X,Z)===deck(X,Z))ok=false;}for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(onStair(x+a,z+b))ok=false;
      E.set(k,ok&&!wall&&w>1?[ELEV[k],true]:[wall||onStair(x,z)||Math.abs(h*10-ELEV[k])>2.5?NaN:h*10,false]);}}
    const at=q=>{const e=E.get(q);return !e?NaN:e[1]?ELEV[q]:e[0];},mean=k=>{let a=0,w=0;for(const q of [k-1,k+1,k-EW,k+EW]){const v=at(q);if(v===v){a+=v;w++;}}return w>2?a/w:NaN;},near=new Set();
    for(const [k,e] of E){if(!e[1]||!(Math.abs(mean(k)-ELEV[k])>0.12))continue;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const q=k+b*EW+a,o=E.get(q);if(o&&o[1])near.add(q);}}
    for(let t=0;t<40;t++)for(const k of near){const m=mean(k),o=E.get(k)[0];if(m===m)ELEV[k]=clamp(ELEV[k]+(m-ELEV[k])*0.6,o-0.9,o+0.9);}PATHS.stat.soft=near.size;}
  PATHS.stat.meet={n,most:+mx.toFixed(2)};
}catch(e){PATHS.err='meet: '+e;console.warn('[paths]',e);}}
