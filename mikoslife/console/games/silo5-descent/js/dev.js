// SILO 5: the dev menu. A map of the floor you are on that you can click: put yourself, or anybody else, anywhere.
// Opens with the ` key (or F2), from the pause menu and from Settings.
import { THREE, S, OPT, V, clamp, cam } from './core.js';
import { N, CELL, g, cellOf, inside, hit, nearest, collide } from './grid.js';
import { amb } from './light.js';
import { P } from './player.js';
import { ACT, putAway } from './minds.js';
import { MEN, KINDS } from './dress.js';
import { FLOORS } from './floors.js';
const W=N*CELL,el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const nice=s=>s.toLowerCase().replace(/(^| )\w/g,c=>c.toUpperCase());
export const DEV={open:false,on:false,mode:'me',who:'jaw',spawn:null,G:null,cheat:false};
let api,root,cv,cx,out={},drag=null,flash_='',flashT=0;
const TOG=[['god','Nothing can hurt me',()=>G.god,v=>{G.god=v}],['unseen','Monsters ignore me',()=>S.unseen,v=>{S.unseen=v}],['freeze','Freeze monsters',()=>!G.think,v=>{G.think=!v}],['fly','Fly through walls',()=>P.fly,v=>fly(v)],['breath','Never out of breath',()=>P.endless,v=>{P.endless=v}],['lit','All lights on',()=>G.lit,v=>{G.lit=v;light()}],['read','Show position and speed',()=>G.readout,v=>{G.readout=v}]];
let G;
export const light=()=>{amb.intensity=G.lit?7:.0015;OPT.dark=G.lit?0:G.SET.dark/100;OPT.lamp=(G.lit?.12:1)*G.SET.lamp/100;OPT.fog=G.lit?Math.min(.3,G.SET.fog/100):G.SET.fog/100};
const used=()=>{if(!DEV.cheat){DEV.cheat=true;api.save('cheat',true)}};
const say=t=>{flash_=t;flashT=performance.now()+2600;if(out.msg)out.msg.textContent=t};
export function fly(v){P.fly=v;P.up=0;if(!v){land(P.pos.x,P.pos.z)}}
/** Puts you down at a point on this floor; if that point is inside something, right next to it. */
export function land(x,z,yaw){if(!G.L)return;const p=P.pos;P.hide=null;api.unhide();p.set(clamp(x,.3,W-.3),0,clamp(z,.3,W-.3));P.vel.set(0,0,0);if(!P.fly){const c=cellOf(p);if(!inside(...c)||g.blk[c[0]][c[1]]){const q=nearest(p);if(q)p.set(q.x,0,q.z)}for(let i=0;i<8;i++)collide(p,.27);const d=cellOf(p);if(!inside(...d)){const q=nearest(p);if(q)p.set(q.x,0,q.z)}}
  if(yaw!==undefined){P.ty=P.yaw=P.fy=yaw;P.tp=P.pitch=P.fp=0;P.vy=P.vp=P.fvy=P.fvp=0}P.trail.length=0;P.fv=0;P.acS=0;S.reset=true;api.hands();api.fade();used()}
/** Jump to whatever you are looking at. */
export function blink(){const d=cam.getWorldDirection(V()),l=Math.hypot(d.x,d.z)||1,R=30,k=hit(P.pos.x,P.pos.z,P.pos.x+d.x/l*R,P.pos.z+d.z/l*R)*R,down=d.y<-.05?P.h/-d.y*l:99,t=Math.max(0,Math.min(k-.5,down));land(P.pos.x+d.x/l*t,P.pos.z+d.z/l*t)}
/** Any of them, on any floor. There is one of each, so if they are already here they are moved. */
export async function put(id,x,z){if(!G.L)return;say('Waking '+nice(KINDS[id].name)+'…');let a=ACT.find(a=>a.id===id);if(!a)a=await api.enlist(id);const p=V(x,0,z),c=cellOf(p),q=inside(...c)&&!g.blk[c[0]][c[1]]?p:nearest(p)||p;putAway(a,8);a.M.pos.copy(q);a.M.yaw=Math.atan2(P.pos.x-q.x,P.pos.z-q.z);a.st='roam';a.goal=null;G._plant(a);a.man.holder.visible=true;S.since=99;G._stand(a,.016);used();say(nice(KINDS[id].name)+' is here.');draw()}
export function clear(){for(const a of ACT){a.man.holder.visible=false;api.quiet(a)}ACT.length=0;S.bodies.length=0;S.near=0;used();draw()}
/* ============================ the panel ============================ */
export function initDev(a){api=a;G=DEV.G=a.G;DEV.cheat=!!a.load('cheat',false);root=document.getElementById('dev');
  const box=el('div','box'),head=el('header');head.append(el('h2','','Dev tools'),out.msg=el('span','msg',''));const x=el('button','x','Close');x.onclick=()=>api.close();head.append(x);box.append(head);
  const cols=el('div','cols'),L_=el('div'),R_=el('div','side');cv=el('canvas');cv.width=cv.height=800;cx=cv.getContext('2d');out.map=cv;
  const modes=el('div','row');out.modes=[['me','Click puts me there'],['man','Click puts a monster there']].map(([m,t])=>{const b=el('button','',t);b.onclick=()=>{DEV.mode=m;paint()};b._m=m;modes.append(b);return b});L_.append(modes,cv,out.hint=el('p','hint',''));
  const sec=(t,...k)=>{const s=el('section');s.append(el('h3','',t),...k);R_.append(s);return s},row=c=>el('div','row '+(c||''));
  const fl=row('nums');out.floors=[10,9,8,7,6,5,4,3,2,1].map(n=>{const b=el('button','',n);b.title=nice(FLOORS[n].name)+', '+FLOORS[n].title;b._n=n;b.onclick=()=>{used();api.floor(n)};fl.append(b);return b});sec('Floor',fl);
  const mr=row();out.men=Object.keys(KINDS).map(id=>{const b=el('button','',nice(KINDS[id].name).replace(/^The /,''));b._id=id;b.onclick=()=>{DEV.who=id;DEV.mode='man';paint()};mr.append(b);return b});const mv=row(),near_=el('button','','Put in front of me'),rm=el('button','','Remove all');near_.onclick=()=>{const f=[-Math.sin(P.yaw),-Math.cos(P.yaw)],k=hit(P.pos.x,P.pos.z,P.pos.x+f[0]*5,P.pos.z+f[1]*5)*5;put(DEV.who,P.pos.x+f[0]*Math.max(.8,k-.7),P.pos.z+f[1]*Math.max(.8,k-.7))};rm.onclick=clear;mv.append(near_,rm);out.monsters=sec('Monsters',mr,mv);
  out.go=row();out.goS=sec('Go to',out.go);
  const tg=row('tog');out.tog=TOG.map(([id,t,get,set])=>{const b=el('button','',t);b.onclick=()=>{set(!get());used();paint()};b._g=get;tg.append(b);return b});sec('Switches',tg);
  const sp=row('nums');out.speed=[.25,.5,1,2,4].map(v=>{const b=el('button','',v+'×');b._v=v;b.onclick=()=>{G.speed=v;used();paint()};sp.append(b);return b});sec('Speed of time',sp);
  const dr=row(),B=(t,f)=>{const b=el('button','',t);b.onclick=()=>{used();f();paint()};dr.append(b);return b};out.do=[B('Open the exit',()=>api.gate()),B('Give me everything',()=>{P.items.fuse=P.items.key=true;P.bolts=99;P.stam=1;P.dose=0;say('Fuse, key, 99 bolts.')}),out.sp=B('Always start here',()=>{const s=DEV.spawn;if(s&&s.n===G.L.def.n){DEV.spawn=null;say('Back to the normal start.')}else{DEV.spawn={n:G.L.def.n,x:P.pos.x,z:P.pos.z,yaw:P.yaw};say('You now start this floor from here.')}}),B('Get caught',()=>ACT.length?api.catchMe():say('Nobody is here to catch you. Place somebody first.')),B('See the ending',()=>api.ending())];sec('Do',dr);
  cols.append(L_,R_);box.append(cols,el('p','foot','In play: ` opens this, T jumps to where you look, V flies (Space up, C down). Runs that use any of this do not count for trophies or best time.'));root.append(box);
  const at=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*W]};
  cv.onpointerdown=e=>{if(!G.L||S.state!=='pause')return;const [x,z]=at(e);if(DEV.mode==='man'){put(DEV.who,x,z);return}cv.setPointerCapture(e.pointerId);land(x,z);drag=[x,z];paint()};
  cv.onpointermove=e=>{if(!drag)return;const [x,z]=at(e),dx=x-drag[0],dz=z-drag[1];if(Math.hypot(dx,dz)>.5){P.ty=P.yaw=P.fy=Math.atan2(-dx,-dz);P.tp=P.pitch=P.fp=0;S.reset=true;draw()}};
  cv.onpointerup=cv.onpointercancel=()=>{drag=null}}
export function paint(){if(!root)return;const L=G.L,live=!!L&&S.state==='pause';root.classList.toggle('empty',!live);
  for(const b of out.modes)b.classList.toggle('on',b._m===DEV.mode);for(const b of out.floors)b.classList.toggle('on',live&&b._n===L.def.n);for(const b of out.men)b.classList.toggle('on',b._id===DEV.who);for(const b of out.tog)b.classList.toggle('on',!!b._g());for(const b of out.speed)b.classList.toggle('on',(G.speed||1)===b._v);
  out.hint.textContent=!live?'Pick a floor to begin.':DEV.mode==='me'?'Click a spot. Hold and drag to choose which way you face. North, the city, is up.':`Click to place ${nice(KINDS[DEV.who].name)}.`;out.msg.textContent=performance.now()<flashT?flash_:'';
  out.sp.classList.toggle('on',!!(live&&DEV.spawn&&DEV.spawn.n===L.def.n));out.go.replaceChildren();if(!live)return draw();
  const go=(t,f)=>{const b=el('button','',t);b.onclick=()=>{f();paint()};out.go.append(b)},c=i=>(i+.5)*CELL;go('Start',()=>land(c(L.start[0]),c(L.start[1]),L.start[2]));if(L.exit)go('Exit',()=>{const e=L.exit;land(c(e.i-e.a),c(e.j-e.b),Math.atan2(-e.a,-e.b))});
  const cnt={};for(const u of L.uses){if(u.done)continue;const k=cnt[u.label]=(cnt[u.label]||0)+1;go(nice(u.label).replace(/ .*/,m=>m.toLowerCase())+(k>1?' '+k:''),()=>{const s=u.stand||beside(u.p);land(s.x,s.z,Math.atan2(-(u.p.x-s.x),-(u.p.z-s.z)));P.tp=P.pitch=P.fp=Math.atan2(u.p.y-1.5,Math.max(.4,Math.hypot(u.p.x-s.x,u.p.z-s.z)))})}
  if(L.hides[0])go('Locker',()=>{const h=L.hides[0];land(h.out.x,h.out.z,Math.atan2(-(h.p.x-h.out.x),-(h.p.z-h.out.z)))});for(const a of ACT)go(nice(a.K.name),()=>{const y=a.M.yaw,s=[a.M.pos.x-Math.sin(y)*3,a.M.pos.z-Math.cos(y)*3];land(s[0],s[1],Math.atan2(-(a.M.pos.x-s[0]),-(a.M.pos.z-s[1])))});draw()}
const beside=p=>{for(let r=.9;r<1.6;r+=.3)for(let a=0;a<6.28;a+=.52){const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,c=cellOf({x,z});if(inside(...c)&&!g.blk[c[0]][c[1]]&&hit(x,z,p.x+Math.sin(a)*.6,p.z+Math.cos(a)*.6)>=1)return {x,z}}return {x:p.x,z:p.z}};
/** The map, drawn straight from what the game itself bumps into. */
export function draw(){if(!cx)return;const k=800/W,I='#060603',A='#caffef',R='#ff1008',D='#2c3a36',M='#5f7a72';cx.fillStyle=I;cx.fillRect(0,0,800,800);const L=G.L;if(!L||S.state!=='pause')return;
  cx.fillStyle='#141a17';for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(g.inn[i][j]&&!g.blk[i][j])cx.fillRect(i*CELL*k,j*CELL*k,CELL*k+1,CELL*k+1);const rect=(r,c)=>{cx.fillStyle=c;cx.fillRect(r[0]*k,r[1]*k,Math.max(2,(r[2]-r[0])*k),Math.max(2,(r[3]-r[1])*k))};
  for(const r of g.solids)rect(r,D);for(const r of g.fences)rect(r,M);for(const r of g.rects)rect(r,A);cx.strokeStyle=R;cx.lineWidth=2;for(const h of L.pits||[]){cx.beginPath();cx.arc(h.x*k,h.z*k,h.r*k,0,7);cx.stroke()}
  cx.font='600 19px ui-monospace, Menlo, monospace';cx.textBaseline='middle';const tag=(x,z,t,c)=>{const w=cx.measureText(t).width,X=clamp(x*k+13,4,794-w),Y=clamp(z*k,14,786);cx.fillStyle=I;cx.fillRect(X-3,Y-12,w+6,24);cx.fillStyle=c;cx.fillText(t,X,Y)};
  if(L.exit){cx.fillStyle=R;const e=L.exit;cx.fillRect(e.i*CELL*k+4,e.j*CELL*k+4,CELL*k-8,CELL*k-8);tag(e.i*CELL+.1,(e.j+.5)*CELL,'EXIT',A)}
  for(const h of L.hides){cx.strokeStyle=M;cx.strokeRect(h.p.x*k-7,h.p.z*k-7,14,14)}for(const u of L.uses){if(u.done)continue;cx.fillStyle=A;cx.fillRect(u.p.x*k-6,u.p.z*k-6,12,12);if(!/note|bolts/i.test(u.label+u.kind))tag(u.p.x,u.p.z,u.label,A)}
  if(DEV.spawn&&DEV.spawn.n===L.def.n){cx.strokeStyle=A;cx.lineWidth=3;cx.beginPath();cx.arc(DEV.spawn.x*k,DEV.spawn.z*k,13,0,7);cx.stroke()}
  for(const a of ACT){cx.fillStyle=R;cx.beginPath();cx.arc(a.M.pos.x*k,a.M.pos.z*k,10,0,7);cx.fill();tag(a.M.pos.x,a.M.pos.z,nice(a.K.name).replace(/^The /,''),R)}
  const x=P.pos.x*k,z=P.pos.z*k,y=P.yaw;cx.save();cx.translate(x,z);cx.rotate(-y);cx.fillStyle='rgba(202,255,239,.16)';cx.beginPath();cx.moveTo(0,0);cx.arc(0,0,95,-Math.PI/2-.62,-Math.PI/2+.62);cx.fill();cx.fillStyle=A;cx.beginPath();cx.moveTo(0,-17);cx.lineTo(11,12);cx.lineTo(0,6);cx.lineTo(-11,12);cx.fill();cx.restore()}
let fps=60,t0=0;
export function readout(now){if(t0)fps+=(1000/Math.max(1,now-t0)-fps)*.04;t0=now;return `X ${P.pos.x.toFixed(1)}  Z ${P.pos.z.toFixed(1)}  FACING ${Math.round(((-P.yaw*57.2958)%360+360)%360)}°  ${Math.round(fps)} FPS`+ACT.map(a=>`\n${a.K.name.replace('THE ','')}  ${a.st.toUpperCase()}  ${Math.hypot(a.M.pos.x-P.pos.x,a.M.pos.z-P.pos.z).toFixed(1)} M`).join('')}
