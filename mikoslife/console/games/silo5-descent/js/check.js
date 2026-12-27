// SILO 5: a check of every floor, made on real layouts: await SILO.check(floor, layouts). Only loaded by tests.
// It asks of everything you can use, hide in or read: is there room to stand in front, does the game offer it to you there,
// does anything cover it, does any model stand inside another, in a wall or in a doorway, and is every way still open.
import { THREE, V, cam } from './core.js';
import { N, CELL, g, cc, inside, edge, canGo, walkFrom, buildNav } from './grid.js';
import { buildFloor, floorOK, L } from './level.js';
import { P } from './player.js';
const BUILD=new Set(['block','col','tank','hopper','pipe','chain','cable','cone','conveyor','bin','clock','wheel','truss','bigDoor']),USES=new Set(['fix','item','bolts','note','binNote','desk','chainPull','hide']),SEEN=new Set(['door','chart','sign','ext','coat','lockers']);
const over=(a,b,e=.02)=>a[0]<b[3]-e&&a[3]>b[0]+e&&a[1]<b[4]-e&&a[4]>b[1]+e&&a[2]<b[5]-e&&a[5]>b[2]+e;
const box=l=>l.reduce((a,b)=>[0,1,2].map(i=>Math.min(a[i],b[i])).concat([3,4,5].map(i=>Math.max(a[i],b[i]))));
const inBox=(p,b,e)=>p.x>b[0]-e&&p.x<b[3]+e&&p.y>b[1]-e&&p.y<b[4]+e&&p.z>b[2]-e&&p.z<b[5]+e;
const D4=[[1,0],[-1,0],[0,1],[0,-1]];
/** Do two models share space? A heap of grain is round, everything else is its boxes. */
function clash(a,b){if(b.n==='pile')[a,b]=[b,a];if(a.n==='pile'){if(b.n==='pile'||BUILD.has(b.n)&&b.n!=='col')return false;const [x,z,r]=a.a;return b.parts.some(q=>q[1]<.25&&Math.hypot(Math.max(q[0]-x,x-q[3],0),Math.max(q[2]-z,z-q[5],0))<r*.85)}
  return a.parts.some(p=>p[1]<2.2&&b.parts.some(q=>over(p,q)))}
const ray=new THREE.Raycaster();
export async function check(G,n,layouts=20,o={}){const def=G.FLOORS[n],r={floor:n,layouts:0,uses:0,models:0,notOffered:0,covered:0,noRoom:0,unreached:0,inEachOther:0,inWalls:0,inFrontOf:0,inDoorways:0,waysShut:0,unsolved:0,list:{}};
  const bad=(k,t)=>{r[k]++;r.list[k+': '+t]=(r.list[k+': '+t]||0)+1};
  for(let k=0;k<layouts;k++){if(k%4===3)await new Promise(q=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();q()};c.port2.postMessage(0)});if(!o.here){buildFloor(def);for(let i=0;i<8&&!floorOK();i++)buildFloor(def)}r.layouts++;if(!floorOK())bad('unsolved','floor');if(!L.said)L.leave(L.start[2]);L.group.updateMatrixWorld(true);
    const M=L.models.filter(m=>m.parts.length),free=M.filter(m=>!BUILD.has(m.n));for(const m of M)m.box=box(m.parts);r.models+=free.length;const walls=g.rects.slice(L.wall0),meshes=[];L.group.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh&&q.visible&&!(q.material&&q.material.transparent))meshes.push(q)});
    const solid=(x,z,e)=>[g.rects,g.fences,g.solids].some(l=>l.some(w=>Math.hypot(Math.max(w[0]-x,x-w[2],0),Math.max(w[1]-z,z-w[3],0))<e))||(L.pits||[]).some(h=>Math.hypot(h.x-x,h.z-z)<h.r+e-.1);
    const from=walkFrom({x:cc(L.start[0]),z:cc(L.start[1])});
    for(let i=0;i<free.length;i++){const a=free[i];for(const b of M){if(a===b||!BUILD.has(b.n)&&free.indexOf(b)<=i)continue;if(b.n==='pipe'&&a.n==='fix')continue;if(clash(a,b))bad('inEachOther',[a.n,b.n].sort().join(' and '))}
      if(!def.bare&&a.n!=='pile'&&a.parts.some(p=>p[1]<2.2&&walls.some(w=>over([p[0],0,p[2],p[3],1,p[5]],[w[0],0,w[1],w[2],1,w[3]],.035))))bad('inWalls',a.n)}
    for(const l of L.lamps){const q=[l.x-.24,l.h-.3,l.z-.24,l.x+.24,l.h-.02,l.z+.24];for(const m of M)if(m.n!=='pipe'&&m.parts.some(p=>over(p,q)))bad('inEachOther','lamp and '+m.n)}
    // everything with a job: a place to stand, the way there, the prompt, and a clean view of it
    for(const m of free){const u=m.use;if(!USES.has(m.n)||!u||m.n==='bolts'&&!m.use)continue;const all=m.n==='bolts'?L.uses.filter(q=>q.item==='bolts'):[u];for(const u of all){r.uses++;const name=u.label+(u.kind==='desk'?'':''),p=u.p;let spots;
      if(u.out)spots=[[u.out.x,u.out.z]];else if(m.n==='fix'||u.kind==='note'){const [w,h]=u.face.map(q=>-q),q=u.stand&&m.n==='fix'?Math.max(.95,Math.hypot(u.stand.x-p.x,u.stand.z-p.z)):.95;spots=[0,-.25,.25].map(s=>[p.x-w*q+h*s,p.z-h*q+w*s])}
      else spots=Array.from({length:12},(_,i)=>[p.x+Math.sin(i*.5236)*(m.n==='desk'?1.15:.95),p.z+Math.cos(i*.5236)*(m.n==='desk'?1.15:.95)]);
      const ok=spots.map(([x,z])=>!solid(x,z,.3)&&!free.some(b=>b!==m&&b.n!=='pile'&&b.parts.some(q=>q[1]<1.9&&q[4]>.12&&Math.hypot(Math.max(q[0]-x,x-q[3],0),Math.max(q[2]-z,z-q[5],0))<.25))),wall=m.n==='fix'||u.kind==='note'||u.out,need=wall?1:m.n==='desk'?5:6;
      if(wall?!ok[0]:ok.filter(Boolean).length<need)bad('noRoom',name);const S=spots.filter((_,i)=>ok[i]);if(!S.length)continue;if(!S.some(([x,z])=>from({x,z})<900))bad('unreached',name);
      if(m.n==='bolts'||m.n==='item'||u.out||1){let off=0,seen=0;for(const [x,z] of S){P.pos.set(x,0,z);cam.position.set(x,1.5,z);cam.lookAt(p);cam.updateMatrixWorld();if(G._pick()===u)off++;
          const t=u.kind==='note'?V(p.x,p.y,p.z):u.grip&&u.grip.o&&u.kind!=='desk'?new THREE.Box3().setFromObject(u.grip.o).getCenter(V()):p,tt=t.x===0||u.kind==='padlock'||u.kind==='fusebox'||u.kind==='lockbox'?p:t,d=tt.clone().sub(cam.position),len=d.length();ray.set(cam.position,d.normalize());ray.far=len+.3;const h=ray.intersectObjects(meshes,false)[0],own=m.n==='bolts'?[[p.x-.2,-.05,p.z-.2,p.x+.2,.2,p.z+.2]]:m.parts;if(!h||h.distance>len-.02&&u.kind!=='note'||own.some(q=>inBox(h.point,q,.02)))seen++}
        if(off<S.length*(wall?1:.8))bad('notOffered',name);if(seen<S.length*(wall?1:.8))bad('covered',name)}
      const pile=free.find(b=>b.n==='pile'&&Math.hypot(b.a[0]-S[0][0],b.a[1]-S[0][1])<b.a[2]*.55);if(pile&&wall)bad('noRoom',name+', grain')}}
    // nothing in front of a door, a sign or a control, nor in a doorway
    for(const m of free){const q=m.n==='fix'?[m.a[3],m.a[4]]:SEEN.has(m.n)||m.n==='hide'?[m.a[2],m.a[3]]:null;if(!q)continue;const [a,c]=q,b=m.box,w=[b[0]+.03,Math.max(.12,b[1]),b[2]+.03,b[3]-.03,Math.min(2.1,b[4]),b[5]-.03],D=m.n==='sign'||m.n==='chart'||m.n==='ext'?.9:.7;if(a>0)w[0]-=D;if(a<0)w[3]+=D;if(c>0)w[2]-=D;if(c<0)w[5]+=D;
      for(const t of M)if(t!==m&&!(t.n==='pipe'&&t.box[1]>1.7)&&t.n!=='pile'&&t.parts.some(p=>over(p,w)))bad('inFrontOf',`${t.n} before ${m.n}`)}
    if(L.said){const f=L.said,x=cc(f.i),z=cc(f.j),w=f.a?[x+f.a*.75-.45,.97,z-1.1,x+f.a*.75+.45,2.1,z+1.1]:[x-1.1,.97,z+f.c*.75-.45,x+1.1,2.1,z+f.c*.75+.45];for(const t of M)if(t.parts.some(p=>over(p,w)))bad('inFrontOf',t.n+' before the painted words')}
    const gate=g.gateOpen;g.gateOpen=true;const fence=g.gate?g.fences.indexOf(g.gate.rect):-1;if(fence>=0)g.fences.splice(fence,1);
    // how far it is from each square to the next, with the furniture and without it
    const things=new Set(free.flatMap(m=>m.solids)),kept=g.solids,ways=()=>{buildNav();const o=new Map(),mid=(i,j)=>![g.rects,g.fences,kept].some(l=>l.some(w=>cc(i)>w[0]-.28&&cc(i)<w[2]+.28&&cc(j)>w[1]-.28&&cc(j)<w[3]+.28));for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(!inside(i,j)||g.blk[i][j]||!mid(i,j))continue;let w=null;for(const [a,c] of [[1,0],[0,1]])if(canGo(i,j,a,c)&&mid(i+a,j+c)&&!(L.exit&&(L.exit.i===i&&L.exit.j===j||L.exit.i===i+a&&L.exit.j===j+c))){w??=walkFrom({x:cc(i),z:cc(j)});o.set([i,j,a,c].join(),w({x:cc(i+a),z:cc(j+c)}))}}return o};
    g.solids=kept.filter(s=>!things.has(s));const bare=ways();g.solids=kept;for(const [q,d] of ways())if(d>bare.get(q)+1.6)bad('waysShut','cell to cell');
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(!inside(i,j)||g.blk[i][j])continue;for(const [a,c] of D4){const t=edge(i,j,a,c);if(t===4||t===5||t===6&&!def.bare){const h=t===6?.8:.64,x=cc(i),z=cc(j),w=a?[x+a*1.19-(a>0?.65:0),.1,z-h,x+a*1.19+(a>0?0:.65),1.95,z+h]:[x-h,.1,z+c*1.19-(c>0?.65:0),x+h,1.95,z+c*1.19+(c>0?0:.65)];for(const m of free)if(m.n!=='pile'&&m.parts.some(p=>over(p,w)))bad('inDoorways',m.n)}}}
    if(fence>=0)g.fences.push(g.gate.rect);g.gateOpen=gate;buildNav()}
  return r}
