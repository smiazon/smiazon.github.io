// SILO 5. Ten floors down, one of them on every floor. This file runs the clock, the menus and the consequences.
import { THREE, $, S, OPT, V, Q, rand, clamp, lerp, sstep, damp, tick, drift, renderer, scene, cam, rtHDR, resize, lens, develop, FEED } from './core.js';
import { N, CELL, g, cc, cellOf, inside, hit, los, openness, collide, clearWay, buildNav, route, walkFrom, nearest } from './grid.js';
import { torch, amb, dust, moon, red, GLOWS, headlamp, lampPool, LV, globalLight, haze, rtVol, readWindows } from './light.js';
import { DEV, initDev, paint as devPaint, blink, fly, light as devLight, readout } from './dev.js';
import { buildHand, takeHand, throwHand, press, resetHands, handBusy, HOOKS } from './hands.js';
import { buildMan, prefetch, KINDS, MEN, CLOCK, skinMaterial, std } from './dress.js';
import { facePoint, use, plant } from './walk.js';
import { buildFloor, L, openGate, tickGate, tickWater, mat, floorOK } from './level.js';
import { FLOORS } from './floors.js';
import { P, HOOK, movePlayer, bodyCam, torchHand, lampsTick, placePlayer, makeNoise, EYE } from './player.js';
import { ACT, DO, cast, enlist, putAway, thinkAll, stand, shadowsOfBodies } from './minds.js';
import { CITY, buildCity, cityAt, tickCity, moonAt } from './city.js';
import { Input } from './input.js';
import { AU } from './audio.js';

const input=new Input($('gl')),KEY=/[?&]mute/.test(location.search)?'limitless.silo5.test.':'limitless.silo5.descent.'; // tests never touch a real save

const load=(k,d)=>{try{const v=localStorage.getItem(KEY+k);return v===null?d:JSON.parse(v)}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}};
const LIGHT={dark:50,bright:100,lamp:100,moon:100,sign:100,gi:100,fog:100,lines:100};
const SET=Object.assign({...LIGHT,view:62,vol:80,sens:100,invert:false,soft:true,look:'dots',dots:'fine',sway:80,qual:'auto'},load('settings',{}));
let floor=10,elapsed=0,won=false,stateT=0,deaths=load('deaths',0),menu=null,back=[],cause='',ready=false,camPrev=Q(),hold=null,target=null,noteT=0;
let hadQ='auto';
function apply(){OPT.soft=SET.soft;{const i=SET.look==='film'?0:1,n={fine:450,large:300}[SET.dots]||450;if(OPT.ink!==i||OPT.rows!==n){OPT.ink=i;OPT.rows=n;resize()}document.body.classList.toggle('dots',!!i)}OPT.bright=SET.bright/100;for(const k of ['dark','lamp','moon','sign','gi','fog','lines'])OPT[k]=SET[k]/100;if(L&&['play','pause'].includes(S.state)&&OPT.fish!==SET.view/100){OPT.fish=SET.view/100;lens()}OPT.sway=SET.sway/100;input.sens=SET.sens/100;input.invertY=SET.invert;AU.volume(SET.vol/100);if(SET.qual!==hadQ){hadQ=SET.qual;OPT.auto=hadQ==='high'?1:hadQ==='auto'?.86:.62;resize()}if(G.lit)devLight();save('settings',SET)}
/* ============================ screens ============================ */
const SCREENS=['osd','title','load','note','pause','settings','controls','lost','end','warn','dev'];
const show=(...ids)=>{for(const s of SCREENS)$(s).classList.toggle('on',ids.includes(s));document.body.classList.toggle('play',ids.includes('osd')&&ids.length===1)};
function open(el,items,{sel=0,onBack}={}){menu={el:$(el),items,sel,onBack};draw_();return menu}
function draw_(){const m=menu;if(!m)return;m.el.innerHTML='';m.items.forEach((it,i)=>{const li=document.createElement('li');li.tabIndex=-1;li.className=i===m.sel?'sel':'';li.append(it.t);const v=it.v?it.v():it.s;if(v!==undefined){const s=document.createElement(it.v?'span':'small');if(it.v)s.className='v';s.textContent=v;li.append(s)}
    li.onmousemove=()=>{if(m.sel!==i){m.sel=i;draw_sel();AU.use('tick')}};li.onclick=e=>{e.stopPropagation();m.sel=i;if(it.chg)it.chg(1);else it.go();if(menu===m)draw_()};m.el.append(li)})}
const draw_sel=()=>[...menu.el.children].forEach((li,i)=>li.classList.toggle('sel',i===menu.sel));
function menuKeys(){const m=menu;if(!m)return;let d=(input.menuDown()?1:0)-(input.menuUp()?1:0);if(d){m.sel=(m.sel+d+m.items.length)%m.items.length;draw_sel();AU.use('tick')}
  const it=m.items[m.sel],h=(input.menuRight()?1:0)-(input.menuLeft()?1:0);if(h&&it.chg){it.chg(h);draw_();AU.use('tick')}else if(input.menuOk()){if(it.chg)it.chg(1);else it.go();if(menu===m)draw_()}else if(input.menuBack()&&m.onBack)m.onBack()}
const step=(k,a,b,s)=>({v:()=>SET[k]+'%',chg:d=>{SET[k]=clamp(SET[k]+d*s,a,b);if(d>0&&SET[k]>=b&&step.l===k+b)SET[k]=a;step.l=k+SET[k];apply()}});
const pickOf=(k,o)=>({v:()=>SET[k],chg:d=>{SET[k]=o[(o.indexOf(SET[k])+d+o.length)%o.length];apply()}});
const flip=(k,a,b)=>({v:()=>SET[k]?a:b,chg:()=>{SET[k]=!SET[k];apply()}});
function settings(from){const b=()=>{from()};see(false);show('settings');open('mSet',[{t:'Light and picture',go:()=>lights(()=>settings(from))},{t:'Volume',...step('vol',0,100,10)},{t:'Look speed',...step('sens',30,250,10)},{t:'Look up and down',...flip('invert','inverted','normal')},{t:'Sign flashes',...flip('soft','soft','full')},{t:'Camera sway',...step('sway',0,120,20)},{t:'Resolution',v:()=>SET.qual,chg:d=>{const o=['auto','high','low'];SET.qual=o[(o.indexOf(SET.qual)+d+3)%3];apply()}},{t:'Dev tools',go:()=>devOpen()},{t:'Back',go:b}],{onBack:b})}
/* light and picture: one row picks a mood, the rest are yours. The room stays on screen while you change it. */
const MOODS={dark:{},'pitch black':{dark:100,bright:90,lamp:80,moon:40,sign:80,gi:50,fog:110,lines:40},'thick fog':{dark:40,fog:240,lamp:120,moon:140,lines:80},'red night':{dark:60,sign:220,moon:20,gi:140,fog:150},bright:{dark:0,bright:130,gi:150,fog:30}};
const moodNow=()=>Object.keys(MOODS).find(m=>Object.keys(LIGHT).every(k=>SET[k]===(MOODS[m][k]??LIGHT[k])))||'your own';
const see=v=>{S.see=v;$('settings').classList.toggle('see',v);$('settings').querySelector('h2').textContent=v?'Light and picture':'Settings'};
function lights(from){const b=()=>{see(false);from()},mood=d=>{const n=Object.keys(MOODS),i=n.indexOf(moodNow()),m=MOODS[n[(i+d+n.length)%n.length]];for(const k in LIGHT)SET[k]=m[k]??LIGHT[k];apply()};show(...(S.state==='pause'?['osd','settings']:['settings']));see(true);
  open('mSet',[{t:'Mood',v:moodNow,chg:mood},{t:'Darkness',...step('dark',0,100,10)},{t:'Fog',...step('fog',0,300,20)},{t:'Global light',...step('gi',0,200,10)},{t:'Flashlight',...step('lamp',40,200,10)},{t:'Moonlight',...step('moon',0,200,20)},{t:'Red sign',...step('sign',0,240,20)},{t:'Brightness',...step('bright',60,180,10)},{t:'Outlines',...step('lines',0,100,10)},{t:'View width',...step('view',20,90,10)},{t:'Picture',...pickOf('look',['dots','film'])},{t:'Dot size',...pickOf('dots',['fine','large'])},{t:'Back',go:b}],{onBack:b})}
function controls(from){show('controls');open('mCtl',[{t:'Back',go:from}],{onBack:from})}
const quit=()=>{if(window.parent!==window)parent.postMessage({type:'limitless:home'},'*')};
const tell=(title,subtitle)=>{if(window.parent!==window)parent.postMessage({type:'limitless:moment',title,subtitle},'*')};
function titleMenu(){const f=load('floor',0);show('title');const it=[];if(f&&f<10)it.push({t:'Continue',s:`floor ${f}, ${FLOORS[f].name.toLowerCase()}`,go:()=>begin(f,true)});it.push({t:f&&f<10?'Start from the top':'Go in',go:()=>begin(10,false)},{t:'Settings',go:()=>settings(titleMenu)},{t:'Controls',go:()=>controls(titleMenu)});if(window.parent!==window)it.push({t:'Back to LIMITLESS',go:quit});open('mTitle',it)}
/* ============================ floors ============================ */
// one voice per monster; its feet are told what they are walking on
const voice=id=>{const a=AU.actor(id);if(!a.bare){a.bare=a.step;a.step=(v,bad)=>a.bare(v,bad,L&&L.def.surface)}return a};
let busy=false,preload_=null;
/** Never start with your nose against a wall: turn to the longest view, if the planned one is short. */
function faceOut([i,j,yaw],n){const x=cc(i),z=cc(j),far=y=>18*hit(x,z,x-Math.sin(y)*18,z-Math.cos(y)*18);if(n===10||far(yaw)>4)return [i,j,yaw];let b=yaw,bd=far(yaw);for(let k=0;k<4;k++){const y=k*Math.PI/2,d=far(y);if(d>bd+.3){bd=d;b=y}}return [i,j,b]}
const nextIds=n=>FLOORS[n]?FLOORS[n].who:[];
function begin(n,cont){if(busy)return;if(!cont){DEV.cheat=!!(G.god||S.unseen||!G.think||P.fly||P.endless||G.lit||DEV.spawn||(G.speed||1)!==1);save('cheat',DEV.cheat)}AU.init();elapsed=cont?load('time',0):0;P.dose=0;P.bolts=3;won=false;input.lock();goFloor(n)}
const lines={10:'',9:'He strikes five.',8:'Keep walking.',7:'He only listens.',6:'Do not breathe it in.',5:'Let her cry.',4:'Do not look away.',3:'They were one man.',2:'Three point six. Not great.',1:'He is counting.'};
const indoors=()=>{S.clear=0;moonAt(-.50,.40,-.77);OPT.fish=SET.view/100;lens()};
async function goFloor(n,again=false){indoors();if(busy)return;busy=true;S.state='load';menu=null;floor=n;const d=FLOORS[n],t0=performance.now();$('ln').textContent=n;$('lt').textContent=d.name.toLowerCase().replace(/(^| )(?!the )\w/g,c=>c.toUpperCase());$('lp').textContent=again?'':lines[n]||'';show('load');AU.floor(n);$('fade').style.opacity=0;await tick();if(!G.stay)await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)));
  try{for(const k in MEN)MEN[k].holder.visible=false;ACT.length=0;P.items={};P.hide=null;P.dose=P.dose0=again?Math.min(P.dose0||0,.4):P.dose*.5;P.rate=0;S.caught=false;S.dark=0;S.near=0;S.rad=0;hold=null;target=null;bolts.length=0;
    cityAt(d.up,{shown:!d.sealed});buildFloor(d);for(let k=0;k<8&&!floorOK();k++){G.rebuilt=(G.rebuilt||0)+1;buildFloor(d)}dressLight(d);placePlayer(...faceOut(L.start,n));resetHands();P.use=P.aim=P.pull=null;P.up=0;if(DEV.spawn&&DEV.spawn.n===n){P.pos.set(DEV.spawn.x,0,DEV.spawn.z);P.ty=P.yaw=P.fy=DEV.spawn.yaw}if(G.lit)devLight();L.leave(P.yaw);await cast(d.who,buildMan,voice);const want=d.who.length>1?[17,12]:[n===10?19:n===8?10:15];ACT.forEach((a,i)=>putAway(a,want[i]));if(n===1){ACT[0].M.pos.set(cc(5),0,cc(6))}
    L.goal={have:0,need:L.uses.filter(u=>u.part).length};S.reset=true;S.since=0;
    for(let i=0;i<3;i++){S.T+=.016;P.fy=P.yaw;bodyCam(.016);torchHand(.016);lampsTick(.016);frameLights();draw(.016);await tick()}
    save('floor',n);save('time',elapsed)}
  catch(e){console.error(e);$('lp').textContent='Something broke on the way down: '+e.message;busy=false;return}
  for(const m of nextIds(n-1))prefetch([m]);const min=G.stay?0:again?900:2300;await new Promise(r=>setTimeout(r,Math.max(0,min-(performance.now()-t0))));busy=false;S.state='play';stateT=0;show('osd');$('fl').textContent='FLOOR '+n;$('flname').textContent=d.name;say_($('task'),d.task,again?4:7.5);if(!document.pointerLockElement)input.lock();S.reset=true;last=performance.now()}
function dressLight(d){const M_=d.moon||0,R_=d.red||0;moon.visible=M_>0;red.visible=R_>0;moon.userData.k=M_*.62;moon.intensity=moon.userData.k*OPT.moon;red.userData.k=R_;amb.intensity=.0015;
  moon.aim(d.bare?V(-.085,-1,.05):V(.50,d.up<10?-.52:-.42,.77));red.aim(V(-.84,-clamp(.16+(66-d.up)*.006,.16,.5),.46));readWindows();S.maxEx=d.maxEx||6}
/* ---- death, and going down ---- */
let killer=null;
DO.grab=a=>{if(S.state!=='play'||G.god)return;S.state='caught';stateT=0;killer=a;a.M.state='caught';a.M.caughtT=0;a.M.cs=false;S.caught=true;P.hide=null;P.torch=true;P.black=0;P.torchI=1;P.flick=1;for(const k of ['slit','prompt','task','msg'])$(k).classList.remove('on');if(a.man.veil)a.man.veil.drop(true);AU.lock(a.id,true);AU.scream(a.id);cause=a.K.name};
DO.spot=a=>{if(S.T<(a.hush||0))return;a.hush=S.T+7;AU.lock(a.id,a.watched||a.dist<9)};DO.howl=a=>a.v.say('howl');DO.say=(a,w)=>{if((a.sayT||0)<1.5){a.v.say(w);a.sayT=rand(3,6)}};DO.event=(n,p)=>AU.event(n,p);
function die(why,kind){if(S.state!=='play'||G.god)return;cause=why;S.state=kind;stateT=0;S.caught=false;if(kind==='fall'){AU.event('fall');P.vfall=0}else AU.static(1)}
function lost(){S.state='lost';stateT=0;deaths++;save('deaths',deaths);AU.cut();AU.static(0);$('lw').textContent=cause.toLowerCase().replace(/(^| )\w/g,c=>c.toUpperCase());show('lost');if(!DEV.cheat&&(deaths===1||deaths%5===0))tell("DIDN'T MAKE IT",`${cause}, floor ${floor}`)}
function caught(dt){const a=killer,M=a.M,K=a.K,t=stateT;M.caughtT=t;const toP=Math.atan2(P.pos.x-M.pos.x,P.pos.z-M.pos.z);M.w=damp(M.w,0,10,dt);M.yaw+=Math.atan2(Math.sin(toP-M.yaw),Math.cos(toP-M.yaw))*Math.min(1,dt*14);M.speed=damp(M.speed,0,20,dt);M.melt=0;M.cover=damp(M.cover||0,0,14,dt);
  M.lean=damp(M.lean,.95,11,dt);M.hip=damp(M.hip,1.46,9,dt);M.arms=damp(M.arms,.8,10,dt);M.jaw=damp(M.jaw,t>.28?K.jaw.open:K.jaw.chase,13,dt);M.raise=damp(M.raise||0,0,9,dt);M.tilt=damp(M.tilt,.32,8,dt);M.look.copy(cam.position);a.frozen=false;S.bodies.length=0;stand(a,dt);
  if(!M.cs){M.cs=true;c0.copy(cam.position);q0.copy(cam.quaternion)}facePoint(a,face);const h=a.man.B('head'),f=V(0,-.1,1).applyQuaternion(h.getWorldQuaternion(Q())),b=V(Math.sin(M.yaw),0,Math.cos(M.yaw));f.y=clamp(f.y,-.5,.1);f.lerp(b,.5).normalize();const d=K.face.d,s=K.sc,p=face.clone().addScaledVector(f,lerp(d[0],d[1],sstep(.35,1.75,t))*Math.sqrt(s)),k=sstep(0,.24,t),sh=.012*(1-sstep(1.3,1.9,t))+.004;
  cam.position.lerpVectors(c0,p,k).add(V(drift(S.T*17,1),drift(S.T*17,2),drift(S.T*17,3)).multiplyScalar(sh));const q=Q().setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.position,face,V(0,1,0))),e=Q().setFromEuler(new THREE.Euler(drift(S.T*13,4)*sh*2,drift(S.T*13,5)*sh*2,.12+drift(S.T*9,6)*sh*3,'YXZ'));cam.quaternion.slerpQuaternions(q0,q.multiply(e),k);torchHand(dt,0,face)}
const c0=V(),q0=Q(),face=V();
/* ============================ hands ============================ */
const say_=(el,t,s=2.6)=>{el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),s*1000)};
const msg=(t,s)=>say_($('msg'),t,s);
function pickTarget(){if(P.hide)return null;const f=cam.getWorldDirection(V());let best=null,bs=.80;const tryIt=(u,p)=>{const d=p.clone().sub(cam.position),l=d.length();if(l>(u.kind==='take'?2.2:1.95))return;const s=f.dot(d.multiplyScalar(1/l))+(l<.8?.1:0);if(s>bs&&hit(P.pos.x,P.pos.z,lerp(P.pos.x,p.x,.8),lerp(P.pos.z,p.z,.8))>=1){bs=s;best=u}};
  for(const u of L.uses)if(!u.done)tryIt(u,u.p);for(const h of L.hides)tryIt(h,h.p);return best}
function useThings(dt){
  if(P.hide){if(input.interactPressed()){const h=P.hide;P.pos.copy(h.out);P.hide=null;h.want=.25;P.ty=P.fy=h.yaw+Math.PI;AU.door('locker',h.p);$('slit').classList.remove('on')}return}
  P.use=null;P.pull=null;target=pickTarget();P.aim=target&&target.type!=='hide'&&target.kind!=='note'?target:null;const u=target,el=$('prompt');el.classList.toggle('on',!!u);if(!u){if(hold)hold=null;return}
  $('pk').textContent=input.lastDevice==='pad'?'A':'E';$('pl').textContent=u.need&&!P.items[u.need]?`${u.label}, needs a ${u.need}`:u.label;const pr=input.interactPressed();
  if(u.type==='hide'){if(pr){P.hide=u;P.trail.push([u.out.x,u.out.z,S.T]);u.want=0;P.ty=u.yaw;P.tp=0;P.torch=false;AU.door('locker',u.p);makeNoise(3);$('slit').classList.add('on');el.classList.remove('on')}return}
  if(u.kind==='take'){if(pr&&!handBusy()){u.done=true;if(u.led)u.led.visible=false;takeHand(u.p,u.obj);P.kv-=.16;if(u.item==='bolts'){P.bolts+=3;msg('Three bolts. They make a noise when they land.')}else{P.items[u.item]=true;msg(u.item==='fuse'?'A fuse. It still rattles right.':'A key with a brass tag: GATE.')}AU.use('tick')}return}
  if(u.kind==='note'){if(pr)readNote(L.def.note,()=>{});return}
  if(u.need&&!P.items[u.need]){if(pr){AU.use('locker');msg(u.need==='fuse'?'The holder is empty. There must be a fuse on this floor.':'It wants a key.')}$('ring').style.strokeDashoffset=113;return}
  const on=input.interactHeld();if(on){if(hold!==u){hold=u;u.sT=0}u.prog=clamp(u.prog+dt/u.hold);u.sT-=dt;if(u.sT<0){u.sT=u.kind==='winch'||u.kind==='crank'?.62:u.kind==='chain'?1.2:u.kind==='valve'||u.kind==='sluice'?1.15:1.4;const k={winch:'crank',sluice:'valve',breaker:'tick',fusebox:'tick',padlock:'tick',lockbox:'tick',desk:'locker'}[u.kind]||u.kind;AU.use(k,u.p)}if(u.loud)makeNoise(u.loud);P.kv+=drift(S.T*6,31)*.02;if(u.grip)P.use=u;const dx=u.p.x-P.pos.x,dz=u.p.z-P.pos.z,l=Math.hypot(dx,dz);if(l>.60)P.pull={x:dx/l*Math.min(1.3,(l-.56)*5),z:dz/l*Math.min(1.3,(l-.56)*5)}}
  else{if(hold===u)hold=null;if(!u.keep)u.prog=Math.max(0,u.prog-dt*.6);else if(!u.big)u.prog=Math.max(0,u.prog-dt*.022)}
  u.anim&&u.anim(u.prog);$('ring').style.strokeDashoffset=113*(1-u.prog);
  if(u.big&&L.big){L.big.set(sstep(0,1,u.prog));if(u.prog>=1)buildNav();if(on&&Math.floor(u.prog*5)!==u.q){u.q=Math.floor(u.prog*5);AU.door('bigdoor',V(L.big.x,1.5,L.big.z))}}
  if(u.prog>=1&&!u.done){u.done=true;hold=null;u.fin&&u.fin();finish(u)}}
function finish(u){if(u.kind==='desk'){if(u.has){P.items.key=true;msg('The key. Taped under the drawer.')}else{msg(['Pay slips.','Dead pens. A photo of a dog.','A calendar, stopped in April.','Iodine tablets. The box is empty.','Somebody scratched out every face.'][Math.floor(rand(5))]);if(rand()<.4)P.bolts++}return}
  if(u.kind==='breaker')AU.use('lever',u.p);if(u.kind==='fusebox')AU.use('fuse',u.p);if(u.need)P.items[u.need]=false;
  if(L.def.n===6&&u.kind==='valve'){let k=0;for(const p of L.piles)if(p.on&&k++%2===0){p.gone=true}AU.event('grain',V(cc(6),1,cc(6)))}
  if(u.big){msg('The door is open. Go.',4);return}
  L.goal.have+=u.part?1:0;const all=L.goal.need?L.goal.have>=L.goal.need:u.opens;if(all||u.opens){openGate();AU.door('gate',V(g.gate.x,1.2,g.gate.z));makeNoise(14,g.gate.x,g.gate.z);msg('Somewhere, a gate goes up.',3.6)}else msg(`${L.goal.need-L.goal.have} to go.`,2.6)}
function readNote(n,then){S.state='note';$('nh').textContent=n[0];$('nb').textContent=n[1];$('nf').textContent=n[2]||'';show('osd','note');AU.use('tick');noteT=0}
/* ---- bolts: something to hear that is not you ---- */
const bolts=[],bg=new THREE.CylinderGeometry(.012,.012,.09,8);
let held=null;
function throwBolt(){if(P.hide||P.bolts<1||handBusy())return;P.bolts--;if(!held){held=new THREE.Mesh(bg,mat('steel'));held.frustumCulled=false;scene.add(held)}held.visible=false;const at=L;
  // it leaves from the fingers, but goes where you are looking
  throwHand(p=>{if(L!==at)return;const m=new THREE.Mesh(bg,mat('steel')),d=cam.getWorldDirection(V()),far=cam.position.clone().addScaledVector(d,7),s=hit(cam.position.x,cam.position.z,p.x,p.z,.05)<1?cam.position.clone().addScaledVector(d,.2):p;m.position.copy(s);m.castShadow=true;L.group.add(m);bolts.push({m,v:far.sub(s).normalize().multiplyScalar(9.5).add(V(0,2.2,0)),n:0,t:0});AU.use('tick')},held)}
function flyBolts(dt){for(const b of bolts){if(b.n>3)continue;b.t+=dt;b.v.y-=9.8*dt;const p=b.m.position,q=p.clone().addScaledVector(b.v,dt);b.m.rotation.x+=dt*14;b.m.rotation.z+=dt*9;if(hit(p.x,p.z,q.x,q.z,.02)<1){const hx=hit(p.x,p.z,q.x,p.z,.02)<1;if(hx)b.v.x*=-.4;else b.v.z*=-.4;b.v.y*=.7;q.copy(p);clang(b,.8)}
    const pit=L.pits&&L.pits.find(h=>Math.hypot(h.x-q.x,h.z-q.z)<h.r);if(q.y<.015&&!pit){q.y=.015;b.v.set(b.v.x*.45,-b.v.y*.35,b.v.z*.45);b.n++;clang(b,1)}else if(q.y<-6){b.n=9;b.m.visible=false;makeNoise(17,q.x,q.z);AU.event('bang',V(q.x,-3,q.z))}p.copy(q)}}
function clang(b,k){const p=b.m.position;if(b.n<2){makeNoise(15*k,p.x,p.z);AU.event('chain',p)}}
/* ============================ a frame of play ============================ */
const SAYS={jaw:['mumble','gasp','laugh','cry'],clock:['hum','mumble','hum','laugh'],pilgrim:['mumble','hum','cry'],veil:['whimper','mumble','hum'],miller:['cry','gasp','call'],weeper:['cry','whimper','cry'],still:[],laugher:['laugh','laugh','mumble'],crier:['cry','whimper','call'],source:['call','cry','mumble'],foreman:['hum','call','mumble','laugh']};
let evT=9,rush=0;
function voices(dt){for(const a of ACT){const h=a.headP||a.M.pos,mood=a.st==='heap'?'gone':a.id==='still'?(a.frozen?'still':'chase'):a.phase==='hush'?'listen':a.st==='held'?'roam':a.st==='rise'?'stare':a.st==='strike'?'listen':a.st==='fetch'?'chase':a.st==='follow'?'search':a.st;
    a.v.place({x:h.x,y:h.y,z:h.z,dist:a.dist||20,occ:a.see0||los(a.M.pos,P.pos)?0:clamp(.45+(a.dist||9)*.035),open:openness(a.M.pos),mood});a.sayT-=dt;const L_=SAYS[a.id];if(a.sayT<0&&L_.length&&a.phase!=='hush'&&mood!=='gone'&&mood!=='listen'){if(a.id==='laugher'&&a.dist<6&&a.st!=='held'){a.sayT=1;continue}const w=a.st==='held'?(a.id==='crier'?'whimper':'hum'):a.st==='chase'&&a.id!=='pilgrim'?['laugh','howl','gasp','cry'][Math.floor(rand(4))]:L_[Math.floor(rand(L_.length))];a.v.say(w);a.sayT=a.id==='weeper'?rand(2.4,4.2):a.st==='chase'?rand(3,6):rand(5.5,12)}}
  if((evT-=dt)<0){evT=rand(9,24);const r=rand(),behind=V(P.pos.x+Math.sin(P.yaw)*rand(5,11)+rand(-3,3),rand(.5,2.6),P.pos.z+Math.cos(P.yaw)*rand(5,11)+rand(-3,3));AU.event(floor===4&&r<.22?'phone':r<.3?'groan':r<.48?'drip':r<.62?'bang':r<.74?'chain':r<.86?'glass':r<.92&&S.near<.2?'whisper':'thud',r<.92&&r>.86?undefined:behind)}}
function radiation(dt){let w=0;for(const h of L.hots||[]){const d=Math.hypot(h.x-P.pos.x,h.z-P.pos.z);w+=h.w*.55/(d*d+.5)*(los(P.pos,h)?1:.35)}const s=ACT.find(a=>a.id==='source');if(s){const d=s.dist;w+=7.5/(d*d+1.4)*(los(P.pos,s.M.pos)?1:.42)}
  P.rate=damp(P.rate||0,w,4,dt);S.rad=damp(S.rad,clamp(P.rate*.8,0,3.2),3,dt);const k=floor===2?.022:.010;P.dose=clamp(P.dose+(P.rate>.12?P.rate*k:-.004)*dt);AU.geiger(P.rate<.02?0:Math.min(120,2+P.rate*34));if(P.dose>=1&&S.state==='play')die('Radiation','fade')}
function play(dt){elapsed+=dt;stateT+=dt;S.since+=dt;const mv=input.move();if(input.crouchToggle())P.toggleC=!P.toggleC;const lk=input.look(dt);P.ty-=lk.x;P.tp=clamp(P.tp-lk.y,-1.25,1.25);if(P.hide){const y=P.hide.yaw,d=Math.atan2(Math.sin(P.ty-y-Math.PI),Math.cos(P.ty-y-Math.PI));P.ty=y+Math.PI+clamp(d,-.5,.5);P.tp=clamp(P.tp,-.35,.35)}
  if(input.flashPressed()&&!P.hide){P.torch=!P.torch;press();AU.use('tick')}if(input.throwPressed())throwBolt();
  movePlayer(dt,mv,input.run(),input.crouchHeld()||P.toggleC);if(input.run())P.toggleC=false;bodyCam(dt);torchHand(dt,S.near);S.tp.copy(torch.position);S.td.copy(torch.target.position).sub(torch.position).normalize();
  if(G.think)thinkAll(dt);else{S.bodies.length=0;for(const a of ACT)stand(a,dt)}if(S.state!=='play')return;useThings(dt);flyBolts(dt);radiation(dt);voices(dt);
  for(const p of L.piles){const w=p.gone?0:p.on?1:0;p.h=damp(p.h,w,p.gone?.7:1.3,dt);p.m.scale.set(.6+.4*p.h,Math.max(.001,p.h),.6+.4*p.h);if(p.gone&&p.h<.03){p.on=false;p.m.visible=false}}const m=ACT.find(a=>a.newPile);if(m&&!L.piles.length)m.newPile=null;else if(m){let p=L.piles.find(p=>p.spare);if(!p){p={...L.piles[0],m:L.piles[0].m.clone(),spare:true};L.group.add(p.m);L.piles.push(p)}p.x=m.newPile.x;p.z=m.newPile.z;p.m.position.set(p.x,0,p.z);p.m.visible=true;p.on=true;p.gone=false;p.h=0;m.newPile=null}
  if(L.def.n===4&&(L.dark=(L.dark??16)-dt)<0){L.dark=rand(14,26);P.black=rand(.7,1.4);AU.static(.5);setTimeout(()=>AU.static(0),300)}
  const wn=LV.wins.reduce((a,w)=>Math.min(a,Math.hypot(w.x-P.pos.x,w.z-P.pos.z)),99);
  AU.update(dt,{x:P.pos.x,y:P.h,z:P.pos.z,fx:-Math.sin(P.yaw),fz:-Math.cos(P.yaw),stamina:P.stam,speed:P.v,open:openness(P.pos),fear:clamp(S.near),hidden:!!P.hide,crouch:P.cr,window:clamp(1-(wn-1)/7),light:S.torch});{const l=L.lamps.filter(l=>l.v>.2).sort((a,b)=>Math.hypot(a.x-P.pos.x,a.z-P.pos.z)-Math.hypot(b.x-P.pos.x,b.z-P.pos.z))[0];AU.hum(l?{x:l.x,y:l.h,z:l.z}:null)}
  if(P.fly)return;if(L.pits)for(const h of L.pits)if(Math.hypot(h.x-P.pos.x,h.z-P.pos.z)<h.r-.1){P.fallX=h.x;P.fallZ=h.z;die('The bins','fall');break}
  const ex=L.exit;if(ex&&g.gateOpen){const c=cellOf(P.pos);if(c[0]===ex.i&&c[1]===ex.j){const q=ex.a?(ex.a>0?P.pos.x-ex.i*CELL:(ex.i+1)*CELL-P.pos.x):(ex.b>0?P.pos.z-ex.j*CELL:(ex.j+1)*CELL-P.pos.z);P.pos.y=-Math.max(0,q)*.24*9/CELL*.9;cam.position.y+=P.pos.y;$('fade').style.opacity=sstep(.5,1.9,q);if(q>1.95){S.state='between';if(!G.stay)goFloor(floor-1)}}}
  if(L.big&&P.pos.z>L.big.z+.5)ending()}
/* ============================ the sign, the moon, the frame ============================ */
S.tp=V();S.td=V(0,0,-1);let beat=-1,alt=0;
function frameLights(){alt++;if(red.visible)red.intensity=CITY.v*(red.userData.k||0)*OPT.sign;if(moon.visible)moon.intensity=(moon.userData.k||0)*OPT.moon;if(alt%2)moon.shadow.needsUpdate=true;else red.shadow.needsUpdate=true;shadowsOfBodies();S.hunt=damp(S.hunt,ACT.some(a=>a.st==='chase'||a.st==='fetch'||a.st==='stare')&&S.state==='play'?1:0,3,.016);S.red=S.state==='caught'?sstep(0,OPT.soft?.55:.1,stateT):0;if(CITY.beat!==beat){beat=CITY.beat;AU.sign(beat!==3)}}
function draw(dt){renderer.info.reset();cam.updateMatrixWorld();CLOCK.value=S.T%1000;tickWater(S.T);globalLight(dt);renderer.setRenderTarget(rtHDR);renderer.render(scene,cam);haze();develop(dt,rtVol.texture,camPrev)}
const clockText=s=>[s/3600,s/60%60,s%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':');
let osdT=0;function osd(now){if(now-osdT<220)return;osdT=now;$('el').textContent=clockText(elapsed);const m=Math.floor(elapsed/60)+194;$('clock').textContent=`26-04 ${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;$('dose').firstElementChild.style.width=(P.dose*100).toFixed(1)+'%';$('dose').classList.toggle('hot',P.dose>.6||P.rate>1);$('sv').textContent=((P.rate||0)*3.6).toFixed(2)+' mSv/h';const it=[];for(const k in P.items||{})if(P.items[k])it.push(k.toUpperCase());if(P.bolts)it.push('BOLTS '+P.bolts);$('inv').textContent=it.join('   ');$('sig').innerHTML=[1,2,3,4].map(i=>`<u style="height:${i*25}%"${FEED.sig>=i-.5?'':' class="o"'}></u>`).join('')}
/* ---- the outside: title and ending ---- */
function outside(){for(const k in MEN)MEN[k].holder.visible=false;ACT.length=0;S.bodies.length=0;if(L)L.group.visible=false;cityAt(0,{outside:true});for(const l of [torch,moon,red])l.intensity=0;moon.visible=red.visible=headlamp.visible=false;for(const l of GLOWS)l.visible=false;for(const l of lampPool)l.intensity=0;S.torch=false;S.rad=0;S.near=0;S.caught=false;S.dark=0;P.torch=false;LV.wins=[];LV.haze=0;GIoff();S.maxEx=5}
const GIoff=()=>{for(const w of [])w};
function toTitle(){outside();moonAt(...SHOT.moon);OPT.fish=SHOT.fish;lens();S.state='title';stateT=0;AU.floor(0);S.reset=true;input.unlock();titleMenu()}
/* the title and the last shot are the same place: level with the roof, out over the river, the sign in front of downtown */
const SHOT={pos:[70,46,160],at:[42,67.5,21],fish:-.44,moon:[.125,.345,-.93]};
function titleCam(dt){stateT+=dt;const t=S.T;S.clear=1;const [px,py,pz]=SHOT.pos,[ax,ay,az]=SHOT.at;cam.position.set(px+Math.sin(t*.021)*6,py+Math.sin(t*.05)*.5+drift(t*.3,1)*.2,pz+Math.cos(t*.017)*4);const q=new THREE.Matrix4().lookAt(cam.position,V(ax+Math.sin(t*.021)*5+Math.sin(t*.03)*1.2,ay,az),V(0,1,0));cam.quaternion.setFromRotationMatrix(q);cam.rotation.z+=drift(t*.3,6)*.006;$('title').style.setProperty('--glow',CITY.v.toFixed(3));AU.update(dt,{x:0,y:2,z:0,fx:.7,fz:-.7,stamina:1,speed:0,open:18,fear:0,hidden:false,crouch:false,window:1,light:false})}
let figs=null;
function ending(){moonAt(...SHOT.moon);OPT.fish=-.1;lens();won=true;S.state='end';stateT=0;outside();AU.floor(1);AU.ending();input.unlock();show('end');$('end').classList.remove('show');S.reset=true;save('floor',0);const best=load('best',0);if(!DEV.cheat&&(!best||elapsed<best))save('best',Math.round(elapsed));$('et').textContent=`Ten floors in ${clockText(elapsed)}. The sign is still on. Nobody has paid that bill since 1994.`;if(!DEV.cheat)tell('ESCAPED SILO 5',`Ten floors down in ${clockText(elapsed)}`);
  open('mEnd',[{t:'Main menu',go:toTitle}]);menu.locked=true;if(!figs){figs=new THREE.Group();const m=new THREE.MeshBasicMaterial({color:0x000000}),glow=new THREE.MeshBasicMaterial({color:0x000000});figs.userData.glow=glow;const b=new THREE.CapsuleGeometry(.34,1.9,4,10),h=new THREE.SphereGeometry(.24,12,10);for(let i=0;i<10;i++){const x=4+(i%5)*6.4,y=[63.6,49.4][i/5|0],o=new THREE.Group(),w=new THREE.Mesh(new THREE.PlaneGeometry(2.3,2.1),glow);w.position.set(0,.85,-.02);const s=new THREE.Mesh(b,m),q=new THREE.Mesh(h,m);s.position.y=.1;q.position.set(rand(-.12,.12),1.55,0);s.scale.setScalar(.8);o.add(w,s,q);o.position.set(x,y,34.62);figs.add(o)}scene.add(figs)}figs.visible=true}
function endCam(dt){stateT+=dt;const t=stateT,k=sstep(0,16,t);const [px,py,pz]=SHOT.pos,[ax,ay,az]=SHOT.at,up=sstep(1.5,16,t);cam.position.set(lerp(20,px,k)+drift(S.T*.8,1)*.08*(1-k),lerp(1.6,py,up)+Math.sin(t*4)*.03*(1-k),lerp(50,pz,k));{const f=lerp(-.1,SHOT.fish,k);if(Math.abs(f-OPT.fish)>.002){OPT.fish=f;lens()}}cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.position,V(lerp(17,ax,k),lerp(26,ay,k),lerp(0,az,k)),V(0,1,0)));const on=t>9.5?CITY.v:0;figs.userData.glow.color.setRGB(.55*on,.03*on,.015*on);S.clear=sstep(11,14,t);if(t>12.5&&menu&&menu.locked){menu.locked=false;$('end').classList.add('show')}AU.update(dt,{x:0,y:2,z:0,fx:0,fz:-1,stamina:.6,speed:0,open:20,fear:0,hidden:false,crouch:false,window:1,light:false})}
/* ============================ pause ============================ */
function pause(){if(S.state!=='play')return;S.state='pause';AU.suspend();input.unlock();input.release();show('osd','pause');pauseMenu()}
function pauseMenu(){show('osd','pause');$('pp').textContent=FLOORS[floor].task;open('mPause',[{t:'Resume',go:resume},{t:'Restart this floor',go:()=>{AU.resume();goFloor(floor,true)}},{t:'Settings',go:()=>settings(pauseMenu)},{t:'Controls',go:()=>controls(pauseMenu)},{t:'Dev tools',go:()=>devOpen()},{t:'Main menu',go:()=>{AU.resume();toTitle()}}],{onBack:resume})}
/* ---- the dev menu: see dev.js ---- */
function devOpen(){if(busy||!['play','pause','title'].includes(S.state))return;if(S.state==='play'){S.state='pause';AU.suspend();input.unlock();input.release()}DEV.open=DEV.on=true;menu=null;see(S.state==='pause');show(...(S.state==='pause'?['osd','dev']:['dev']));devPaint()}
function devClose(){if(!DEV.open)return;DEV.open=false;see(false);if(S.state==='pause')resume();else titleMenu()}
function devKeys(){const k=input.pressed;if(k.has('Backquote')||k.has('F2')){DEV.open?devClose():devOpen();return true}if(DEV.open){if(k.has('Escape')||input.menuBack())devClose();return true}
  if(DEV.on&&S.state==='play'&&!P.hide){if(k.has('KeyT')){blink();AU.use('tick')}if(k.has('KeyV')){fly(!P.fly);DEV.cheat=true;save('cheat',true);msg(P.fly?'Flying. Space up, C down.':'On foot.',1.6)}P.up=P.fly?(input.keys.has('Space')?1:0)-(input.crouchHeld()?1:0):0}return false}
function resume(){menu=null;S.state='play';AU.resume();show('osd');input.release();input.pressed.clear();input.lock();lockT=performance.now()}
let lockT=0;document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&S.state==='play'&&!G.test&&performance.now()-lockT>400)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.state==='play'&&!G.test)pause()});
$('note').addEventListener('mousedown',()=>closeNote());
function closeNote(){if(S.state!=='note'||noteT<.25)return;S.state='play';show('osd');input.pressed.clear();input.mouseDown=false}
/* ============================ the clock ============================ */
let last=0,slow=.0167,tq=0,drawAcc=0;
function update(dt){S.T+=dt;tickCity(dt,rtHDR.height);tickGate(dt);
  if(S.state==='play'){play(dt);lampsTick(dt)}
  else if(S.state==='caught'){stateT+=dt;caught(dt);lampsTick(dt);if(stateT>1.95)lost()}
  else if(S.state==='fall'){stateT+=dt;P.vfall=(P.vfall||0)+9.8*dt;P.pos.x=damp(P.pos.x,P.fallX,5,dt);P.pos.z=damp(P.pos.z,P.fallZ,5,dt);cam.position.set(P.pos.x,cam.position.y-P.vfall*dt,P.pos.z);cam.rotation.x=damp(cam.rotation.x,.9,1.6,dt);cam.rotation.z+=dt*.5;torchHand(dt);S.dark=sstep(.7,1.35,stateT);if(stateT>1.5){S.dark=0;lost()}}
  else if(S.state==='fade'){stateT+=dt;S.rad=3+stateT*6;S.dark=sstep(.9,2.2,stateT);bodyCam(dt);torchHand(dt);if(stateT>2.4){S.dark=0;P.dose=0;lost()}}
  else if(S.state==='lost'){stateT+=dt;if(stateT>2.1&&!busy)goFloor(floor,true)}
  else if(S.state==='title')titleCam(dt);else if(S.state==='end')endCam(dt)
  for(const h of (L&&L.hides)||[]){h.open=damp(h.open,h===P.hide?.02:h.want??.25,7,dt);h.doors.children.forEach(d=>{d.rotation.y=d.userData.k*h.open*(h===P.hide?.2:1)})}
  if(L)for(const m of L.movers)m(dt);frameLights()}
function keys_(){if(devKeys())return;if(menu&&!menu.locked){menuKeys();return}if(S.state==='play'&&input.pausePressed())pause();if(S.state==='note'&&(input.interactPressed()||input.menuBack()||input.menuOk()))closeNote()}
function loop(now){requestAnimationFrame(loop);if(G.manual)return;const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;input.poll();keys_();
  const st=S.state;if(st==='load'||st==='boot'||st==='between'||st==='warn'){input.endFrame();return}
  if(st==='pause'){input.endFrame();if(S.see){S.T+=dt;tickCity(dt,rtHDR.height);frameLights();draw(dt)}return}if(st==='note'){noteT+=dt;input.endFrame();return}
  if(SET.qual==='auto'&&st==='play'&&!document.hidden){slow+=(dt-slow)*.03;if(slow>.0186&&OPT.auto>.5&&now-tq>1400){tq=now;OPT.auto=Math.max(.5,OPT.auto-(slow>.027?.18:.08));slow=.0167;resize()}}else tq=now;
  update(Math.min(.05,dt*(G.speed||1)));for(let k=1;k<Math.ceil(G.speed||1)&&S.state==='play';k++)update(dt);input.endFrame();if(S.state==='play')osd(now);if(G.readout)$('devline').textContent=S.state==='play'||S.state==='pause'?readout(now):'';else if($('devline').textContent)$('devline').textContent='';
  drawAcc+=dt;if((S.state==='title'||S.state==='end')&&drawAcc<.03)return;if(S.state!=='lost'&&S.state!=='load')draw(Math.min(.06,drawAcc));drawAcc=0}
HOOKS.tap=()=>AU.use('tick');
HOOK.step=(v,l,s)=>AU.step(v,l,L.def.surface==='grain'?'grain':L.def.surface,s);FEED.onLoss=v=>{if(S.state==='play'||S.state==='caught'){AU.static(v);setTimeout(()=>AU.static(0),FEED.hold*1000)}};
/* for checking floors without playing down to them */
const G=window.SILO={_shot:SHOT,_moon:moonAt,_hit:hit,_DO:DO,_plant:plant,_stand:stand,_rs:resize,_los:los,_route:route,_walk:walkFrom,_near:nearest,_way:clearWay,_pick:pickTarget,check:async(...a)=>(await import('./check.js')).check(G,...a),S,OPT,SET,P,ACT,FLOORS,KINDS,MEN,CITY,FEED,g,cam,torch,moon,red,LV,renderer,scene,input,AU,THREE,manual:false,stay:false,test:false,god:false,think:true,get L(){return L},goFloor:(n,a)=>goFloor(n,a),update,draw,ending,toTitle,openGate,finish,die,floorOK,cellOf,ready:false,run(s,dt=1/60){for(let i=0;i<s/dt;i++){update(dt)}},shot(){S.reset=true;for(let i=0;i<4;i++){frameLights();draw(.1)}}};
/* ============================ start ============================ */
(async()=>{S.state='warn';show('warn');apply();const go=async soft=>{SET.soft=soft;apply();AU.init();AU.floor(0);for(let i=0;!ready&&i<600;i++){$('mWarn').style.opacity=.4;await new Promise(r=>setTimeout(r,50))}toTitle()};
  open('mWarn',[{t:'Soft flashes',go:()=>go(true)},{t:'Full flashes',go:()=>go(false)}]);resize();requestAnimationFrame(loop);
  initDev({G,save,load,close:devClose,floor:n=>{DEV.open=false;see(false);AU.init();AU.resume();if(S.state==='title'){elapsed=load('time',0);P.dose=0;P.bolts=3;won=false}input.lock();goFloor(n)},enlist:id=>enlist(id,buildMan,voice),quiet:a=>{try{a.v.say&&a.v.place({x:a.M.pos.x,y:2,z:a.M.pos.z,dist:99,occ:1,open:1,mood:'gone'})}catch(e){/* no sound yet */}},hands:resetHands,unhide:()=>$('slit').classList.remove('on'),fade:()=>{$('fade').style.opacity=0},gate:()=>{if(!L.exit&&L.big){L.big.set(1);buildNav();for(const u of L.uses)if(u.big){u.prog=1;u.done=true}}else if(!g.gateOpen)openGate();msg('The way out is open.')},catchMe:()=>{devClose();const a=ACT[0];if(a){const t=G.god;G.god=false;DO.grab(a);G.god=t}},ending:()=>{devClose();ending()}});
  await tick();buildHand(skinMaterial,std);await tick();buildCity();await tick();const f=load('floor',0)||10;prefetch(nextIds(f));if(f!==10)prefetch(nextIds(10));for(const k of ['door','trim','steel'])mat(k);S.reset=true;outside();titleCam(.01);tickCity(.01,900);draw(.1);ready=G.ready=true})().catch(e=>{console.error(e);$('mWarn').textContent='SILO 5 could not start: '+e.message});
