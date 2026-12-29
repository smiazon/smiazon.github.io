// ============================================================================
//  MIKO — main: boot, loop, camera, fly-cam, HUD, customization, dev tools, map, métro
// ============================================================================
import {PEOPLE_SETTING} from './chars2d.js';import {holdPeople} from './peoplelook.js';
import {updateRipplesOf} from './ripples.js';
import {boxOf,floatAt} from './boxof.js';
import {CTL,padMove,runOf,padOn} from './controls.js';/* (first: its key listener runs before every other; rebinding, the pad, the access settings) */
import {en,VIBE,SKY_U,SUN_U,THREE,PI,TAU,R,clamp,lerp,damp,angDiff,V3,_c,S,scene,camera,renderer,canvas,resize,renderFrame,ERAS,compMat,fogD,uTime,
  updateFlicker,updateCull,updateSmallCull,updateLightPool,forHalosNear,HALOS,PSys,glowTex,extraLight,solidAt,groundAt,CULLED,colliders,LIGHTS,flickArr,FIG,setStyle,STYLES,APTU,RAIN_U,cutFlat} from './core.js';
import * as Wm from './world.js';
import {nearestSeg}from './world.js';import {updateHorizon} from './horizon.js';import {startIntro,updateIntro,introDoor,resumeIntro} from './onboard.js';import {freeSceneCopies,uploadAllStatic,atlasSigns,world as coreWorld,freeFarCopies,freeFacadeData,ALT,RES,resDpr,curStylePix} from './core.js';
import {buildWorld,heightAt,maskAt,M,zoneAt,terrainRaw,ZONE_NAMES,LANDMARKS,STATIONS,ANIM,TRAFFIC,SPOTS,WATER,MAP_LABELS,CHURCHES,SKY_CENTER,nearMain} from './world.js';
import * as A from './actors.js';
import {gate,churchNear} from './streetsound.js';import {starsTick,clearSky,wishOn,wishLook} from './wishstar.js';import './cracks.js';
import {radioOpen,setRadioMute,radioRefresh,toggleRadio,setRadioDuck} from './radio.js';import './hud.js';/* the HUD's corners and its one message slot */
setRadioMute(!AU.on);
import {updateFireworks} from './fireworks.js';
import {updateWow,skyInit,skyTick,LW,SKYU,WD} from './wow.js';
import {updateDrones} from './drones.js';
import {updateTrains} from './trains.js';import {updatePortTrain} from './porttrain.js';import {updateXing} from './xing.js';
import {updatePlane} from './plane.js';
import {updateShipFX} from './shipfx.js';
import {updateSailing} from './sailing.js';
import {updateDetails} from './details.js';
import {buildFacadeLights,updateFacadeLights} from './facadelights.js';
import {updateFestival,FEST} from './festival.js';
import {updateEvents,clearEventGround,EVENTS} from './events.js';import {PERF} from './performers.js';import './npclife.js';import './society.js';import('./shoplife.js').catch(e=>console.warn('[shops]',e));/* (2026-12-21, the owner: "make each storefront alive, loud and exciting": the old town's storefronts staged, shoplife.js) *//* (every street a society: thousands of residents with jobs and days, only those near Miko given a body: 2026-12-05) *//* (the town's small acts, its people's small movements, talking to anyone: 2026-12-01) */
import {initFauna,updateFauna,faunaRoots} from './fauna.js';
import {tick as sigTick,emit as sigEmit} from './signals.js';import './hornchain.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") the bus, drained once a frame below; the horn chain and the three-distance test ([New], the Alive layer) */
import {updateRocket,launchRocket,ROCKET} from './rocket.js';
import {updateRealTrees} from './realtrees.js';
import {updateModels} from './models.js';
import {updateAmbience,soundMapCanvas,BED_INFO} from './ambience.js';
import {wear,specsOpen,toggleSpecs,nextGlasses,flipGlasses,UNLOCK,START as START_GLASSES,glassesRefresh,migrateStyle} from './glasses.js';import {bodyBlocked,noseHit} from './camcol.js';import {updateCamCol,camClear,camColReady} from './camcol.js';
import {PLACES,initExplore,updateExplore,drawExploreMap,exploreProgress,exploreWon,carnetList,nearestUnfound,flyEarned,isFound} from './explore.js';
import {itemActive,toggleCamera,toggleScope} from './items.js';import './inventory.js';/* (2026-12-13, the owner: inventory: the bag, the two pockets, the tools in js/tools/) */
import {initMenu,toggleMenu,menuOpen} from './menu.js';
import {tickStats,countBark} from './progress.js';
import {updateHome,doorSound} from './home.js';import './dream.js';/* (2026-12-13, the owner: sleep and the dream) */
import './quests.js';import './gossip.js';import './wildtalk.js';/* (2026-12-13, the owner: quests) ten animal friends, ten quests: questnpc.js, questdata.js */import {domoStep,domoOut} from './domoentrance.js';/* (DOMO's street door on Wellington: walk in and she's home) */
import {updateRides} from './rides.js';
import './motionblur.js';import {focusTick} from './focusmode.js';import {todoTick} from './todo.js';import {FEEL,capped,lookIn,lookOut,lookStop,stick} from './feel.js';import {initShot,devShot} from './devshot.js';import {scentTrail} from './scenttrail.js';import {readSave,writeSave,wipeProgress} from './save.js';import {CLK,TOD,clockStep,setClock,START_HOUR,OLD_HOUR,dow,fmtClock,fogNight,FOGGY} from './daytime.js';import {applyTOD,TODS,LAMP,FOG_COL} from './core.js';import {setBizHour} from './bizsigns.js';import {advanceSeason} from './glasses.js';
import {openMenu,setLoad,setLoaded,closeMenu,menuOpen as mainMenuOpen} from './mainmenu.js';
import {resetProgress} from './progress.js';import {resetGlasses} from './glasses.js';import {resetRadio} from './radio.js';import {resetPet} from './events.js';import {resetExplore} from './explore.js';
import {ghostRoots} from './mikoghost.js';
FIG.roots=()=>A.actorRoots().concat(faunaRoots(),ghostRoots());
try{S.pal=migrateStyle(localStorage.getItem('miko.style'));}catch(err){S.pal=START_GLASSES;}setStyle(S.pal);/* (an old save's retired pair: its heir, or Miko's own eyes) */try{holdPeople(null);}catch(e){}/* (the people as these glasses see them: peoplelook.js) */
import {zoomieTick} from './zoomie.js';import {heatTick} from './heat.js';import {buildAerial,aerialTick} from './aerial.js';import {buildWarm,warmTick} from './warmspots.js';import {AU,initAudio,sfx,updateAudioMix,setListener,muffle,releaseAudio} from './audio.js';
import {Q,freeUploadedImages} from './quality.js';import * as NV from './nav.js';import * as MA from './mapart.js';import {readTouch} from './touch.js';
import * as TIP from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */import './firstplay.js';/* (2026-12-13, the owner: the first play, one thing at a time) */
import './rooms.js';/* (2026-12-24, the owner: every business its own real room) */import {realSky} from './reallight.js';import './behind.js';/* (2026-12-23, Step 2 realism, the owner: "Light: HDR environment map, one sun with soft shadows, filmic tone mapping, correct colour space": Human vision's light, reallight.js) */

const $=id=>document.getElementById(id);
const loadBar=$('loadbar'),loadMsg=$('loadmsg');
// the loading screen (index.html) shows the build's progress over the intro film; the main menu takes its place once the city is built
coreWorld.bodyP=A.dog.pos;coreWorld.bodyBlocked=(x,y,z,dx,dz,r)=>!S.indoor&&!S.fly&&bodyBlocked(x,y,z,dx,dz,r);coreWorld.noseHit=(x,y,z,fx,fz,len)=>S.indoor||S.fly?null:noseHit(x,y,z,fx,fz,len);/* Miko stops at the drawn walls too (camcol.js) */
let PLAY=0;/* seconds played, carried in the save */
const REC=/[?&]record\b/.test(location.search)&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)/* (filming posts frames to serve.py: local only) */,CHOICE=REC?null:openMenu({mode:'boot'});
resize();
console.info('[boot] menu up',Math.round(performance.now()));let _bm='',_bt=performance.now();
await buildWorld((msg,p)=>{if(msg!==_bm){console.info('[boot]',_bm,'→',Math.round(performance.now()-_bt),'ms');_bm=msg;_bt=performance.now();}loadMsg.textContent=msg;loadBar.style.width=(p*100)+'%';setLoad(p,msg);});
console.info('[boot] world built',Math.round(performance.now()));
const _yl=()=>globalThis.scheduler&&scheduler.yield?scheduler.yield():new Promise(r=>setTimeout(r,0));await _yl();/* (a breath on each side of the two: one 0.7 s task under the menu) */
buildFacadeLights();try{buildAerial(heightAt);buildWarm(heightAt);}catch(e){console.error('[aerial]',e);}await _yl();/* the old facades' uplights and the far LED towers, at night (facadelights.js) */
Wm.buildHoles([...PLACES.map(p=>[p.x,p.z,'find '+p.id]),...EVENTS.map(e=>[e.F.x,e.F.z,'event '+e.id])]);/* the cracks and inner plots of the blocks closed, the mapped spots kept open (world.js holes) */
/* a breath between the last steps of the load: each one is a long task, and a key (N, the music) waits for the one under way */
let _bk=performance.now(),_bodyDone;const BODY=new Promise(r=>_bodyDone=r);const brk=async n=>{const d=performance.now()-_bk;if(d>120)console.info('[boot]   ',n,Math.round(d),'ms');await (globalThis.scheduler&&scheduler.yield?scheduler.yield():new Promise(r=>setTimeout(r,0)));_bk=performance.now();};
await brk('build tail');atlasSigns();await brk('atlasSigns');if(!REC){freeSceneCopies();await brk('freeSceneCopies');uploadAllStatic(true);await brk('uploadAllStatic');}/* (the town's own copies go before the people, animals and models load in: the load's heap peak was here) */clearEventGround(Wm.TREES);await brk('clearEventGround');A.initActors();await brk('initActors');initFauna();await brk('initFauna');wear(UNLOCK.has(S.pal)?S.pal:START_GLASSES,true);initExplore();await brk('wear, initExplore');
loadMsg.textContent='Good night, Montréal.';loadBar.style.width='94%';setLoad(.94);/* (the uploads and the warm-up still to come: setLoaded) */
// ---- intro. A pre-recorded film of the Old Port (assets/intro.webm) plays the moment the page opens, behind the title and the
// loading bar, while the world builds; when both are done the game starts. Without the film, the same shots play live after loading.
// Open with ?record to (re)film it: the shots play raw in the Nuit claire look and are saved to assets/intro.webm.
const INTRO_STYLE=2;/* NUIT CLAIRE · navy & orange · soft */
function introShots(){const H=(x,z)=>heightAt(x,z);const lm=(re,fb)=>{const l=LANDMARKS.find(q=>re.test(q.name));return l?[l.x,l.z]:fb;};
  const clock=lm(/Horloge/,[836,-857]),wheel=lm(/Grande Roue/,[607,-430]),pjc=lm(/Place Jacques-Cartier/,[226,-387]),fr=lm(/Five Roses/,[462,1404]),bridge=lm(/Pont Jacques-Cartier/,[1185,-1900]);
  const sp0=[157,50],sp1=[140,88];const SP=(x,z)=>{const g=nearestSeg(x,z,r=>/Saint-Paul/.test(r.n||'')&&r.k!=='sidewalk'&&r.k!=='crossing');if(!g)return [x,z];const u=Math.max(0,Math.min(g.l,(x-g.ax)*g.tx+(z-g.az)*g.tz));return [g.ax+g.tx*u,g.az+g.tz*u];};
  return [
    {f:2,d:6.5,p:t=>[lerp(1010,960,t),lerp(22,30,t),lerp(-300,-220,t)],l:t=>[lerp(-1400,-1700,t),lerp(150,175,t),lerp(-430,-400,t)]},/* from the river: downtown and the cross */
    {f:2,d:6.5,p:t=>{const [x,z]=SP(lerp(sp0[0],sp1[0],t),lerp(sp0[1],sp1[1],t));return [x,H(x,z)+6.2,z];},l:t=>{const [x,z]=SP(lerp(sp0[0],sp1[0],t+0.9),lerp(sp0[1],sp1[1],t+0.9));return [x,H(x,z)+3.2,z];}},/* hovering down Rue Saint-Paul */
    {f:2,d:5.5,p:t=>[lerp(420,330,t),lerp(48,40,t),lerp(-560,-480,t)],l:t=>[lerp(pjc[0]+14,pjc[0]-16,t),H(pjc[0],pjc[1])+8,lerp(pjc[1]-13,pjc[1]+57,t)]},/* over the rooftops of Old Montréal */
    {f:2,d:5.5,p:t=>[lerp(560,735,t),H(560,-560)+lerp(24,34,t),lerp(-560,-745,t)],l:t=>[clock[0],H(clock[0],clock[1])+lerp(24,32,t),clock[1]]},/* the marina → the Clock Tower */
    {f:2,d:8,p:t=>[lerp(375,400,t),lerp(6,170,t*t*(3-2*t)),lerp(545,600,t)],l:t=>[lerp(120,-500,t),lerp(14,40,t),lerp(260,-150,t)]},/* from the water between the piers by Bota Bota, rising to show the whole city */
    {f:2,d:5.5,p:t=>{const a=lerp(2.3,3.2,t);return [wheel[0]+Math.cos(a)*85,H(wheel[0],wheel[1])+lerp(24,34,t),wheel[1]+Math.sin(a)*85];},l:t=>[wheel[0],H(wheel[0],wheel[1])+28,wheel[1]]},/* around the Ferris wheel */
    {f:2,d:5.5,p:t=>[lerp(310,345,t),lerp(34,42,t),lerp(590,632,t)],l:t=>[lerp(460,490,t),24,lerp(700,712,t)]},/* Silo n°5 in its uplights */
    {f:2,d:5.5,p:t=>[lerp(325,360,t),lerp(40,50,t),lerp(1235,1268,t)],l:t=>[fr[0],lerp(42,48,t),fr[1]]},/* Farine Five Roses */
    {f:2,d:6.5,p:t=>[lerp(560,520,t),H(540,-300)+lerp(27,82,t*t*(3-2*t)),lerp(-330,-290,t)],l:t=>[lerp(420,60,t),lerp(12,60,t),lerp(-260,180,t)]},/* crane up to the skyline */
  ];}
window.__introShots=()=>introShots();
function playShots(onDone,{overlay=true}={}){const shots=introShots();let ov=null;
  if(overlay){ov=document.createElement('div');ov.id='cine';ov.innerHTML='<div class="lb t"></div><div class="lb b"></div><h1>MIKO\'S LIFE</h1>';document.body.appendChild(ov);}
  S.fly=true;S.cine=true;window.__mikoFly=true;document.body.classList.add('cinematic');setStyle(INTRO_STYLE);
  let k=0,el=0,done=false;const end=()=>{if(done)return;done=true;S.preFrame=null;S.fly=false;S.cine=false;window.__mikoFly=false;document.body.classList.remove('cinematic');if(ov){ov.classList.add('out');setTimeout(()=>ov.remove(),1800);}onDone();};
  const place=(i,t)=>{const sh=shots[i],e=t*t*(3-2*t)*0.6+t*0.4;const [x,y,z]=sh.p(e),[lx,ly,lz]=sh.l(e);fly.pos.set(x,y,z);const dx=lx-x,dy=ly-y,dz=lz-z;fly.yaw=Math.atan2(-dx,-dz);fly.pitch=Math.atan2(dy,Math.hypot(dx,dz));};
  setStyle(shots[0].f??INTRO_STYLE);place(0,0);S.preFrame=dt=>{if(done)return;el+=dt;let t=el/shots[k].d;if(t>=1){k++;el=0;t=0;if(k>=shots.length)return end();setStyle(shots[k].f??INTRO_STYLE);}place(k,t);if(ov&&k===1)ov.classList.add('notitle');};
  return end;}
function fadeMusic(){const m=$('introMusic');if(!m)return;if(!AU.held){/* (?nointrohold: the old nine-second fade under the game) */const v0=m.volume;let t=0;const iv=setInterval(()=>{t+=0.1;m.volume=Math.max(0,v0*(1-t/9));if(t>=9){clearInterval(iv);m.pause();}},100);return;}
  /* the title song bows out before the game makes a sound: an even fade over 1.4 s (on the clock, not the frames), then it's let go for good
     (its source dropped, so no late key, N or menu switch can start it again under the game), then the game's mix comes up (audio.js) */
  window.__introOver=true;const bye=()=>{m.pause();m.removeAttribute('src');try{m.load();}catch(e){}releaseAudio(1.5);};
  if(m.paused||m.muted||m.volume<0.01)return bye();const v0=m.volume,t0=performance.now(),T=1400;
  const iv=setInterval(()=>{const u=Math.min(1,(performance.now()-t0)/T);m.volume=Math.max(0,v0*Math.cos(u*Math.PI/2));if(u>=1){clearInterval(iv);bye();}},40);}
function enterGame(){const ld=$('loading');wear(UNLOCK.has(S.pal)?S.pal:START_GLASSES,true);S.filmHold=1;start();
  holdFilm().then(()=>window.__inkDone?window.__inkDone():0).then(()=>{S.filmHold=0;ld.style.opacity=0;/* (2026-12-14, the owner: ink loader) the loading line finishes first (js/menustage.js) */setTimeout(()=>{ld.style.display='none';const v=$('introVid');if(v){v.pause();if(Q.low){v.removeAttribute('src');v.load();}/* (low: the film's buffers go too) */}},2500);fadeMusic();});}
/* 2026-12-06 (the owner: "it lags sometimes, in the intro"): the first frame of play froze 1.2-1.7 s as the film faded (the flat's and the
   game's own materials compiled on the spot, the flat's buffers and textures sent up, the camera grid, the sound graph). Now the film holds a
   moment after the choice (2-3.5 s measured, never over 5): the updates run under it (S.filmHold 1: nothing drawn), the programs for what play will draw are
   compiled off the main thread, then real frames are drawn under the film (2) till they run smooth; only then does it fade. ?nofilmhold: off */
/* compileAsync keys every program on the target bound when it is called: the town is drawn into the compositor's target (linear, no tone
   mapping), so compiled for the screen they were all made again at first sight. Called with a target bound, they match */
function compileRT(){const rt=new THREE.WebGLRenderTarget(1,1),prev=renderer.getRenderTarget();renderer.setRenderTarget(rt);let c;try{c=renderer.compileAsync(scene,camera);}finally{renderer.setRenderTarget(prev);}return c.finally(()=>rt.dispose());}
async function holdFilm(){window.__ldStep?.('hold');if(/[?&]nofilmhold\b/.test(location.search))return;const t0=performance.now(),w=ms=>new Promise(r=>setTimeout(r,ms)),raf=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  try{await w(400);/* (restoreSave / the opening place her at 60 / 200 ms) */
    if(renderer.compileAsync){const c=compileRT();c.catch(()=>{});await Promise.race([c,w(3500)]);}
    S.filmHold=2;let ok=0,tp=performance.now();for(let i=0;i<40&&ok<3&&performance.now()-t0<5000;i++){await raf();const tn=performance.now();ok=tn-tp<45?ok+1:0;tp=tn;window.__ldStep?.('frames',ok/3);}/* (drawn under the film till three frames in a row come in under 45 ms: the first sight's uploads done) */}catch(e){console.warn('[intro] hold',e);}
  console.info('[intro] the film held',Math.round(performance.now()-t0),'ms while play was made ready');}
/* (the live fly-over intro is gone: the menu shows over the film while the city loads) */
async function recordIntro(){const ld=$('loading');ld.style.display='none';const m=$('introMusic');if(m)m.pause();
  S.resMul=1;S.forceW=1280;S.forceH=720;resize();document.body.classList.add('cinematic');setStyle(INTRO_STYLE);S.fly=true;window.__mikoFly=true;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));const shots=introShots();
  // warm-up: visit every shot (start, middle, end) so textures, models and trees are loaded and settled before filming
  await wait(4000);for(const sh of shots)for(const t of [0,0.5,1]){const [x,y,z]=sh.p(t),[lx,ly,lz]=sh.l(t);fly.pos.set(x,y,z);const dx=lx-x,dy=ly-y,dz=lz-z;fly.yaw=Math.atan2(-dx,-dz);fly.pitch=Math.atan2(dy,Math.hypot(dx,dz));await wait(1300);}
  await wait(1500);
  let n=0,pending=0,fail=0;S.fixedDt=1/60;
  S.onFrame=()=>{const i=n++;pending++;canvas.toBlob(b=>{fetch('/__intro_frame?i='+i,{method:'POST',body:b}).then(r=>{if(!r.ok)fail++;}).catch(()=>fail++).finally(()=>pending--);},'image/jpeg',0.92);};
  await new Promise(r=>playShots(r,{overlay:false}));S.onFrame=null;S.fixedDt=0;
  while(pending>0)await wait(200);
  const res=await fetch('/__intro_done',{method:'POST',body:'x'});const txt=await res.text();console.info('[record]',n,'frames,',fail,'failed ·',txt);window.__introSaved=res.status;}
function restoreSave(sv){{const c=sv&&sv.clock;if(c&&isFinite(c[0]))setClock(c[0],c[1]);else setClock(OLD_HOUR,0);}/* (a save from before the clock: the old nine at night) */if(!sv||!sv.pos)return;const [x,y,z]=sv.pos;if(![x,y,z].every(Number.isFinite))return;
  setTimeout(()=>{if(sv.indoor){A.dog.pos.set(x,y+0.05,z);}else{leaveHome();A.dog.pos.set(x,y+0.4,z);}A.dog.yaw=sv.yaw||0;A.dog.vy=0;camYaw=A.dog.yaw+Math.PI;camInit=false;lastZone='';
    showMode(sv.indoor?'Home':(sv.street||'Vieux-Montréal'));},60);}
// the save: every 5 s while playing, and when the page goes away
function saveNow(){if(!started||S.cine||S.fly||S.dreamOn)return;/* (2026-12-13, the owner: sleep and the dream) never saved in a dream: she is still in bed */const p=A.dog.pos;if(![p.x,p.y,p.z].every(Number.isFinite))return;let street='';try{street=S.indoor?'':(Wm.streetAt(p.x,p.z)||'');}catch(e){}
  const r=A.dog.ride?(window.__rideFrom||null):null;/* (on the wheel: saved where Miko got on) */let pos=[p.x,p.y,p.z];if(S.indoor&&Wm.APT.toLocal&&Wm.APT.entry){const [lu,lv]=Wm.APT.toLocal(p.x,p.z);if(lv<0.3)pos=[Wm.APT.entry[0],Wm.APT.fy,Wm.APT.entry[1]];}/* (never saved in the doorway: a Continue starts just inside) */
  writeSave({pos:r||pos,yaw:A.dog.yaw,indoor:!!S.indoor,street,play:Math.round(PLAY),clock:[+CLK.h.toFixed(3),CLK.day]});}/* (the hour and the days gone: daytime.js) */
window.__mikoSave=saveNow;
/* the GPU's context can be lost (the graphics process restarting under memory pressure, a sleep and wake): three.js then re-uploads every
   buffer from memory, and the town's static meshes let their arrays go after the first upload (heap-budget), so the city would come back
   invisible. Instead: save where Miko is and reload, which brings the menu back with Continue. */
const onGLLost=e=>{if(e)e.preventDefault();try{saveNow();}catch(er){}try{window.__mikoExploreSave&&window.__mikoExploreSave();}catch(er){}
  /* a phone that lost the GPU while loading, or twice in two minutes, would only lose it again: no reload loop, a word and a button instead */
  let last=0;try{last=+sessionStorage.getItem('mikoLost')||0;sessionStorage.setItem('mikoLost',String(Date.now()));}catch(er){}
  if(!document.body.classList.contains('mkloaded')||Date.now()-last<120000){const d=document.createElement('div');d.id='gpulost';
    d.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#05060d;color:var(--mk-cream,#f3ead8);font:500 17px var(--mk-sans,sans-serif);text-align:center;padding:16px';
    d.innerHTML='<div>Out of memory</div><button style="font:inherit;color:inherit;background:none;border:1px solid currentColor;border-radius:999px;padding:10px 22px">Try again</button>';
    d.querySelector('button').onclick=()=>location.reload();document.body.appendChild(d);return;}
  setTimeout(()=>location.reload(),400);};canvas.addEventListener('webglcontextlost',onGLLost,false);if(S.glLost)onGLLost();/* (lost while the town was still building: core.js noted it) */
// a new game without reloading: the save and every module's progress back to the first night
function newGameReset(){wipeProgress();setClock(START_HOUR,0);resetProgress();resetGlasses();resetRadio();resetPet();resetExplore();for(const o of A.orbs){o.got=false;o.t=0;}S.pal=START_GLASSES;try{glassesRefresh();}catch(e){}try{radioRefresh();}catch(e){}}
// the main menu from inside the game (ESC menu → Main menu): Continue returns, New game starts over at home right here
window.__mikoMenu=()=>{saveNow();openMenu({mode:'game',onCont:()=>{},onNew:()=>{newGameReset();PLAY=0;wear(START_GLASSES,true);if(S.fly)toggleFly();goHome();showMode('Home');setTimeout(startIntro,200);saveNow();}});};
setInterval(()=>{if(started&&!S.cine){if(document.visibilityState==='visible')PLAY+=5;/* (time played counts only while the game is on screen) */saveNow();}},5000);
addEventListener('pagehide',saveNow);addEventListener('beforeunload',saveNow);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNow();});
// ---- the start: the loading screen while the city builds, then (setLoaded) the main menu; the game begins the moment a choice is
// made — the city is already there, nothing left to wait for. (?record films the intro instead.)
await brk('main.js body');console.info('[boot] ready',Math.round(performance.now()));if(REC)setTimeout(recordIntro,300);
else{console.info('[memory] freeing CPU copies of',freeSceneCopies(),'static meshes after upload');await brk('freeSceneCopies 2');uploadAllStatic();await brk('uploadAllStatic 2');if(Q.low){const near=(x,z,r)=>{const st=Math.max(16,r/8);for(let a=x-r;a<=x+r;a+=st)for(let b=z-r;b<=z+r;b+=st){if((a-x)**2+(b-z)**2<=r*r&&Wm.inPlay(a,b))return true;}return false;};console.info('[quality] far meshes without CPU copies:',...freeFarCopies(near),'MB');
  const fi=()=>{const n=freeUploadedImages(renderer,scene),f=freeFacadeData();if(n||f)console.info('[quality] let go after upload:',n,'images,',f,'MB of facade arrays');};fi();setInterval(fi,8000);}/* (low quality: quality.js) */loadBar.style.width='100%';setLoaded();CHOICE.then(c=>BODY.then(()=>{const sv=readSave();if(c==='new'){newGameReset();PLAY=0;}else PLAY=sv&&sv.play||0;closeMenu();enterGame();if(c==='cont'){restoreSave(sv);resumeIntro(sv);}else setTimeout(startIntro,200);/* a new game: the opening (js/onboard.js) */}));}/* (BODY: the rest of this file, which breathes as it runs, has to be through before the game starts) */

await brk('post-load');
// ---------------------------------------------------------------- sky, moon, flying cars
const FOG=scene.fog.color;
const skyClear={value:1},FOGN={value:0},FOGPALE=new THREE.Color();
const SKYT={uTod:{value:new THREE.Vector4(0,0,0,1)},uSunT:{value:new THREE.Vector3(0,1,0)}};/* the hour's sky: x the day's share, y golden, z blue, w the look's own sky (tick) */
const SKYKEEP={2:0.5,4:0.6,5:1,9:1,10:0.5,13:1,14:1,15:0.5,16:0.4};/* skies that stay the look's own at any hour, in part (the painting, the cosmos) or wholly (the eclipse, under the sea) */
/* the street's crowd by the hour (actors.js respawn): the small hours nearly empty, busy from mid-morning to the evening */
const CROWD=[[0,0.35],[3,0.16],[6,0.25],[9,0.85],[13,1],[18,1],[21,0.8],[24,0.35]];const crowdAt=h=>{for(let i=1;i<CROWD.length;i++)if(h<=CROWD[i][0]){const [a,ka]=CROWD[i-1],[b,kb]=CROWD[i];return ka+(kb-ka)*(h-a)/(b-a);}return 0.35;};let bizH=-1;
/* each morning at sunrise the Seasons pair moves on to the next season by itself (winter, spring, summer, fall) */
CLK.dawn.push(()=>{const nm=advanceSeason();if(nm&&started)showMode(nm);});
/* STARRY NIGHT's sky is the painting itself (loaded the first time those glasses go on). 2026-11-30, the owner's choice: Van Gogh's Wheat Field with
   Cypresses (1889, the Met, public domain) in place of the Starry Night crop */
/* 2026-11-30, later: by night the sky turns to The Starry Night itself (starry_sky.jpg, its sky cut so the ends join), cross-fading with the hour */
const STARRY={value:null},STARRYN={value:null};let starryLoading=false;function needStarry(){if(STARRY.value||starryLoading)return;starryLoading=true;const L=new THREE.TextureLoader(),prep=(t,w)=>{t.wrapS=w;t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;};
  /* (both must be in before the sky uses either: the shader reads both) */let a=null,b=null;const done=()=>{if(a&&b){STARRYN.value=b;STARRY.value=a;}};
  L.load('assets/art/wheat_cypresses.jpg',t=>{a=prep(t,THREE.MirroredRepeatWrapping);done();});L.load('assets/art/starry_sky.jpg',t=>{b=prep(t,THREE.RepeatWrapping);done();});}
const sky=new THREE.Mesh(new THREE.SphereGeometry(1000,48,24),new THREE.ShaderMaterial({uniforms:{uTime,fogC:{value:FOG},uClear:skyClear,uSky:SKY_U,tStarry:STARRY,tStarryN:STARRYN,uSunD:SUN_U,uMoonAz:SKYU.uMoonAz,uReal:SKYU.uReal,uTod:SKYT.uTod,uSunT:SKYT.uSunT,uFogN:FOGN},side:THREE.BackSide,depthWrite:false,depthTest:true,
  vertexShader:`varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.0);gl_Position=p.xyww;}`,
  fragmentShader:`uniform float uTime,uFogN;uniform vec3 fogC;uniform float uClear,uSky,uMoonAz,uReal;uniform sampler2D tStarry,tStarryN;uniform vec3 uSunD,uSunT;uniform vec4 uTod;varying vec3 vDir;
  float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=0.5,s=0.0;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.07+vec3(1.7,9.2,3.1);a*=0.5;}return s;}
  /* one star layer: jittered point per 3D cell, soft round dot */
  vec3 stars(vec3 d,float sc,float thr,float sz){vec3 p=d*sc,i=floor(p),f=fract(p);float r=h3(i);if(r<thr)return vec3(0);
    vec3 j=vec3(h3(i+1.31),h3(i+7.17),h3(i+3.73))*0.6+0.2;float dd=length(f-j);float tw=0.6+0.4*sin(uTime*(1.0+r*3.0)+r*80.0);
    float t=h3(i+5.5);vec3 tint=t<0.2?vec3(1.0,0.72,0.5):t<0.45?vec3(0.7,0.82,1.0):t<0.55?vec3(1.0,0.9,0.7):vec3(0.95,0.96,1.0);
    return tint*smoothstep(sz,0.0,dd)*tw*(0.4+0.6*(r-thr)/(1.0-thr));}
  /* a distant galaxy: tilted disc with a bright core and two spiral arms */
  vec3 galaxy(vec3 d,vec3 c,vec3 up,float R,float tilt,float rot,vec3 col,float arms){float k=dot(d,c);if(k<0.97)return vec3(0);
    vec3 u=normalize(cross(up,c)),v=cross(c,u);vec2 q=vec2(dot(d,u),dot(d,v))/R;float cr=cos(rot),sr=sin(rot);q=vec2(cr*q.x-sr*q.y,sr*q.x+cr*q.y);q.y/=tilt;
    float r=length(q),a=atan(q.y,q.x);float disc=exp(-r*r*2.2);float core=exp(-r*r*40.0);
    float sp=0.55+0.45*cos(2.0*(a-log(r+0.02)*2.6));float cl=fbm(vec3(q*6.0,rot));
    float b=disc*mix(1.0,sp*(0.6+0.8*cl),arms)*smoothstep(1.6,0.2,r);return col*b*0.55+vec3(1.0,0.93,0.8)*core*0.9;}
  /* the other worlds' skies */
  vec3 skyPreset(vec3 d,float h,float id){
    vec2 cp=d.xz/(h+0.25)*1.3+vec2(uTime*0.004,0.0);float cn=n2(cp)*0.6+n2(cp*2.2)*0.28+n2(cp*5.0)*0.12;float cm=smoothstep(0.03,0.2,h)*(1.0-smoothstep(0.6,0.95,h));vec3 c=vec3(0.0);
    if(id<3.5){vec3 sd=normalize(vec3(-0.95,0.06,0.2));float sun=max(dot(d,sd),0.0);/* sunset */
      c=mix(vec3(1.0,0.62,0.36),vec3(0.98,0.46,0.42),smoothstep(0.0,0.12,h));c=mix(c,vec3(0.42,0.32,0.62),smoothstep(0.12,0.45,h));c=mix(c,vec3(0.16,0.14,0.36),smoothstep(0.45,0.95,h));
      c+=vec3(1.0,0.75,0.4)*(smoothstep(0.9975,0.999,sun)*1.5+pow(sun,40.0)*0.5+pow(sun,6.0)*0.18);c=mix(c,mix(vec3(0.5,0.28,0.45),vec3(1.0,0.66,0.5),pow(sun,3.0)),smoothstep(0.55,0.75,cn)*cm*0.85);}
    else if(id<4.5){/* synthwave: dusk gradient, a striped retro sun, a few stars */
      c=mix(vec3(0.95,0.25,0.55),vec3(0.35,0.05,0.45),smoothstep(0.0,0.25,h));c=mix(c,vec3(0.06,0.02,0.12),smoothstep(0.25,0.8,h));
      float az=atan(d.x,-d.z);vec2 sp=vec2(az*0.9,h-0.13);float r=length(sp);float disc=smoothstep(0.24,0.235,r),stripes=h>0.13?1.0:step(0.45,fract(h*55.0-uTime*0.25));
      c=mix(c,mix(vec3(1.0,0.2,0.6),vec3(1.0,0.9,0.35),smoothstep(0.0,0.35,h)),disc*stripes);c+=vec3(1.0,0.4,0.8)*exp(-r*r/0.06)*0.25;c+=vec3(1.0)*step(0.9975,h3(floor(d*260.0)))*smoothstep(0.25,0.5,h);}
    else if(id<5.5){/* underwater: the bright surface far above, rippling light, shafts */
      c=mix(vec3(0.02,0.16,0.2),vec3(0.3,0.78,0.78),smoothstep(-0.1,0.9,h));c+=vec3(0.6,1.0,0.95)*pow(n2(d.xz/(h+0.3)*4.0+uTime*0.15),3.0)*smoothstep(0.3,0.9,h)*0.6;
      c+=vec3(0.5,0.95,0.9)*pow(n2(vec2(atan(d.x,d.z)*5.0,uTime*0.08)),5.0)*smoothstep(0.0,0.6,h)*0.5;}
    else if(id<6.5){/* pastel: pink into baby blue, round white clouds */
      c=mix(vec3(1.0,0.84,0.9),vec3(0.62,0.8,0.98),smoothstep(0.0,0.6,h));c=mix(c,vec3(1.0,0.98,0.99),smoothstep(0.5,0.62,cn)*cm);}
    else if(id<7.5){/* overcast, soft snow light */ c=mix(vec3(0.86,0.88,0.9),vec3(0.68,0.72,0.79),smoothstep(0.0,0.7,h))*(0.94+0.08*cn);}
    else if(id<8.5){/* CHROME: a clean studio sky, pearl at the horizon into cool blue, no sun, a few soft clouds */
      c=mix(vec3(0.95,0.93,0.96),vec3(0.46,0.62,0.82),smoothstep(0.0,0.6,h));c=mix(c,vec3(0.98,0.98,1.0),smoothstep(0.58,0.72,cn)*cm*0.6);}
    else if(id<10.5){/* RED: a crimson night, darker overhead, red stars, a red haze along the horizon */ c=mix(vec3(0.3,0.02,0.03),vec3(0.07,0.0,0.01),smoothstep(0.0,0.6,h))+vec3(0.5,0.04,0.05)*exp(-h*h/0.01)*0.5;c=mix(c,vec3(0.22,0.02,0.03),smoothstep(0.55,0.75,cn)*cm*0.6);c+=vec3(1.0,0.35,0.3)*stars(d,180.0,0.965,0.32)*1.4;}
    else if(id<11.5){/* paper: warm white, faint pencil clouds */ c=vec3(0.95,0.93,0.88)-vec3(0.06)*smoothstep(0.55,0.6,cn)*cm*(0.5+0.5*step(0.5,fract((d.x+d.z)*60.0)));}
    else if(id<12.5){/* MORNING RISE: dawn over the islands — peach at the horizon toward the sun, cool blue above and behind, the disc just up */
      vec3 sd=uSunD;float sun=max(dot(d,sd),0.0),az=dot(normalize(vec3(d.x,0.0,d.z)+1e-5),normalize(vec3(sd.x,0.0,sd.z)+1e-5))*0.5+0.5;
      c=mix(vec3(1.0,0.72,0.55),vec3(0.98,0.84,0.82),smoothstep(0.0,0.15,h));c=mix(c,vec3(0.56,0.69,0.92),smoothstep(0.12,0.6,h));c=mix(c,vec3(0.33,0.49,0.83),smoothstep(0.55,1.0,h));
      c=mix(c,c*vec3(0.78,0.82,1.05),(1.0-az)*0.55);c+=vec3(1.0,0.8,0.5)*(smoothstep(0.9985,0.9993,sun)*1.6+pow(sun,48.0)*0.6+pow(sun,8.0)*0.25*az);
      c=mix(c,mix(vec3(0.95,0.76,0.78),vec3(1.0,0.86,0.7),pow(sun,3.0)),smoothstep(0.58,0.78,cn)*cm*0.75);}
    else if(id<13.5){/* blackout / ECHO: nothing */ c=vec3(0.0);}
    else if(id<14.5){/* TOTAL ECLIPSE (round 3, the owner: "we cant see the moon since we cant look up", "make the stars more visible and move", "nebulas
         and galaxies and shooting stars"): the black sun in its white crown hangs low (uSunD: 15 degrees up, drifting slowly after the way the view
         looks, main.js), a sunset all round the rim, and over it a sky that shows at eye level, above the roofs: the whole field turning slowly round
         the pole, the stars brighter, denser, twinkling, a galaxy band arching low across it, soft nebulas, a few far galaxies; shooting stars cross it
         often (main.js updateMeteors). Noise only near the band and the nebulas (three octaves) */
      vec3 sd=uSunD;float r=acos(clamp(dot(d,sd),-1.0,1.0));c=mix(vec3(0.85,0.38,0.18),vec3(0.42,0.17,0.3),smoothstep(0.0,0.09,h));c=mix(c,vec3(0.05,0.045,0.13),smoothstep(0.07,0.32,h));c=mix(c,vec3(0.01,0.012,0.035),smoothstep(0.32,0.9,h));
      float ta=uTime*0.01;const vec3 ax=vec3(0.0,0.713,-0.701);float ca=cos(ta),sa=sin(ta);vec3 dr=d*ca+cross(ax,d)*sa+ax*dot(ax,d)*(1.0-ca);/* (the field turned round the pole, north and 45 degrees up: a turn in ten minutes) */
      float ba=uTime*0.004+0.6;vec3 gn=normalize(vec3(cos(ba)*0.87,0.5,sin(ba)*0.87));float gb=dot(d,gn),band=exp(-gb*gb/0.012),thin=exp(-gb*gb/0.0022);/* (the band's plane leans 60 degrees: it arches 30 degrees up at most, and drifts round) */
      float b1=exp(-(1.0-dot(dr,normalize(vec3(0.62,0.3,0.72))))*14.0),b2=exp(-(1.0-dot(dr,normalize(vec3(-0.7,0.42,0.35))))*12.0),b3=exp(-(1.0-dot(dr,normalize(vec3(-0.15,0.5,-0.85))))*16.0),b4=exp(-(1.0-dot(dr,normalize(vec3(0.75,0.35,-0.55))))*15.0);
      vec3 sky=vec3(0.0);if(band+b1+b2+b3+b4>0.01){float nn=n3(dr*4.0)*0.55+n3(dr*9.3+3.1)*0.3+n3(dr*19.0+7.7)*0.15;
        sky+=mix(vec3(0.36,0.4,0.86),vec3(1.0,0.84,0.64),thin*0.8)*band*(0.2+0.8*nn)*(1.0-smoothstep(0.55,0.75,nn)*thin*0.85)*0.7;/* (the band, its dust lanes) */
        sky+=(vec3(0.85,0.22,0.62)*b1+vec3(0.16,0.6,0.75)*b2+vec3(0.95,0.5,0.24)*b3+vec3(0.5,0.3,0.95)*b4)*smoothstep(0.32,0.78,nn)*0.85;}/* (four nebulas: rose, teal, amber, violet) */
      sky+=stars(dr,90.0,0.972,0.26)*3.4+stars(dr,170.0,0.94,0.3)*2.0+stars(dr,300.0,0.88-band*0.12,0.36)*(0.9+band*1.1);
      sky+=galaxy(dr,normalize(vec3(0.3,0.85,-0.45)),vec3(0,1,0),0.07,0.4,0.7,vec3(0.75,0.72,1.0),1.0)+galaxy(dr,normalize(vec3(-0.45,0.75,-0.5)),vec3(0,1,0),0.05,0.8,2.1,vec3(0.6,0.8,1.0),1.0)
        +galaxy(dr,normalize(vec3(0.05,0.55,-0.85)),vec3(0,1,0),0.045,0.35,-0.4,vec3(1.0,0.8,0.7),0.6)+galaxy(dr,normalize(vec3(0.55,0.62,-0.55)),vec3(0,1,0),0.04,0.5,0.3,vec3(1.0,0.75,0.9),1.0);/* (four far galaxies, near the pole so they stay up as the sky turns) */
      c+=sky*smoothstep(0.0,0.06,h)*(1.0-0.7*exp(-r*r/0.02));/* (the stars from just over the rim; the crown's glare dims those beside it) */
      const float R0=0.05;vec3 cu=normalize(cross(sd,vec3(0.0,1.0,0.0)));float a2=atan(dot(d,cu),dot(d,cross(cu,sd)));
      float cor=(exp(-max(r-R0,0.0)/0.035)*0.9+exp(-max(r-R0,0.0)/0.14)*0.35)*(0.75+0.5*n2(vec2(a2*5.0,uTime*0.05)));c+=vec3(1.0,0.97,0.92)*cor*step(R0,r)+vec3(1.0,0.75,0.5)*exp(-pow((r-R0)/0.005,2.0))*0.8;if(r<R0)c=vec3(0.0);}
    else if(id<15.5){/* ALIEN DAY: a teal-to-lilac day, two moons, a giant ringed planet resting on the horizon */
      c=mix(vec3(0.72,0.9,0.86),vec3(0.62,0.58,0.92),smoothstep(0.0,0.7,h));c=mix(c,vec3(1.0,0.86,0.95),smoothstep(0.58,0.75,cn)*cm*0.6);
      for(int i=0;i<2;i++){vec3 md=i==0?normalize(vec3(0.5,0.55,-0.67)):normalize(vec3(-0.3,0.35,-0.9));float rr=i==0?0.07:0.035;if(dot(d,md)>cos(rr)){vec3 u=normalize(cross(vec3(0,1,0),md)),v=cross(md,u);vec2 q=vec2(dot(d,u),dot(d,v))/rr;
        float lit=clamp(0.3+0.7*dot(normalize(vec3(q,sqrt(max(0.0,1.0-dot(q,q))))),normalize(vec3(0.7,0.4,0.6))),0.0,1.0);c=mix(c,(i==0?vec3(0.95,0.92,0.98):vec3(0.98,0.85,0.75))*(0.55+0.5*lit)*(0.9+0.1*n2(q*6.0)),0.88*smoothstep(1.0,0.96,length(q)));}}
      {vec3 pd=normalize(vec3(-0.85,0.05,0.5));vec3 u=normalize(cross(vec3(0,1,0),pd)),v=cross(pd,u);vec2 q=vec2(dot(d,u),dot(d,v))/0.32;float pr=length(q);vec2 rq=vec2(q.x,q.y*4.0+q.x*0.35);float rr2=length(rq),ring=smoothstep(1.3,1.36,rr2)*smoothstep(2.3,2.2,rr2)*(0.55+0.45*sin(rr2*30.0));
       if(dot(d,pd)>0.0){vec3 pc=mix(vec3(0.9,0.62,0.5),vec3(0.98,0.85,0.7),0.5+0.5*sin(q.y*10.0+n2(q*3.0)*3.0));float lit=clamp(0.35+0.65*dot(normalize(vec3(q,sqrt(max(0.0,1.0-pr*pr)))),normalize(vec3(0.6,0.5,0.6))),0.0,1.0);
        if(rq.y>0.0)c=mix(c,vec3(0.96,0.88,0.8),ring*0.8);if(pr<1.0)c=mix(c,pc*(0.4+0.65*lit),0.92);if(rq.y<=0.0)c=mix(c,vec3(0.96,0.88,0.8),ring*0.8);}}}
    else{/* AURORA (the Lab): curtains of light across the whole sky, green low down, violet and rose above, slowly folding, over a field of stars */
      c=mix(vec3(0.03,0.07,0.09),vec3(0.008,0.012,0.035),smoothstep(0.0,0.7,h))+stars(d,180.0,0.965,0.32)*1.4+stars(d,320.0,0.93,0.36)*0.6;float az=atan(d.x,-d.z),el=asin(clamp(h,0.0,1.0));vec3 au=vec3(0.0);
      for(int r=0;r<4;r++){float fr=float(r),tt=uTime*(0.04+fr*0.012),v=el-(0.12+fr*0.09+0.06*sin(az*(1.5+fr*0.7)+tt*2.0+fr*1.9)+0.03*sin(az*5.0-tt*3.0+fr));
        float a=smoothstep(-0.02,0.03,v)*exp(-max(v,0.0)/(0.18+0.05*fr))*mix(1.0,0.65+0.35*sin(az*(40.0+fr*13.0)+4.0*sin(az*3.0+tt*2.0+fr)+tt*4.0),smoothstep(0.0,0.1,v))*(0.35+0.65*(0.5+0.5*sin(az*(2.0+fr)+tt*1.3+fr*2.2)))*(1.0-fr*0.18);
        vec3 ac=mix(vec3(0.15,1.0,0.5),vec3(0.2,0.85,0.75),smoothstep(0.0,0.06,v));ac=mix(ac,vec3(0.55,0.3,0.95),smoothstep(0.08,0.3,v));ac=mix(ac,vec3(0.95,0.35,0.6),smoothstep(0.25,0.5,v)*0.6);au+=ac*a*0.5;}
      c+=au*smoothstep(0.0,0.06,h);}
    return c;}
  /* COSMOS: nebulae in colour, a dozen more galaxies, a ringed planet rising, twice the stars */
  vec3 cosmos(vec3 d,float h){vec3 s=vec3(0.0);
    s+=vec3(0.7,0.15,0.6)*smoothstep(0.5,0.85,fbm(d*2.2+3.0))*0.45+vec3(0.1,0.6,0.7)*smoothstep(0.52,0.85,fbm(d*3.1+11.0))*0.4+vec3(0.9,0.6,0.2)*smoothstep(0.62,0.9,fbm(d*4.0+21.0))*0.25;
    for(int i=0;i<12;i++){float fi=float(i);vec3 gd=normalize(vec3(sin(fi*2.3+0.4),0.25+0.6*fract(fi*0.37),cos(fi*1.7+1.1)));s+=galaxy(d,gd,vec3(0,1,0),0.03+0.04*fract(fi*0.61),0.3+0.6*fract(fi*0.43),fi,mix(vec3(0.7,0.75,1.0),vec3(1.0,0.75,0.85),fract(fi*0.29)),1.0);}
    vec3 pd=normalize(vec3(0.35,0.32,-0.88));float k=dot(d,pd);vec3 u=normalize(cross(vec3(0,1,0),pd)),v=cross(pd,u);vec2 q=vec2(dot(d,u),dot(d,v))/0.11;float pr=length(q);
    vec2 rq=vec2(q.x,q.y*3.2+q.x*0.5);float rr=length(rq),ring=smoothstep(1.35,1.4,rr)*smoothstep(2.1,2.0,rr)*(0.6+0.4*sin(rr*40.0));
    if(pr<1.0&&k>0.0){float lit=clamp(0.25+0.75*dot(normalize(vec3(q,sqrt(1.0-pr*pr))),normalize(vec3(-0.6,0.4,0.7))),0.0,1.0);s=mix(s,mix(vec3(0.85,0.6,0.4),vec3(0.95,0.85,0.65),0.5+0.5*sin(q.y*14.0+fbm(vec3(q*3.0,1.0))*3.0))*lit,1.0);if(rq.y<0.0)s+=vec3(0.9,0.8,0.65)*ring*0.7;}
    else if(k>0.0)s+=vec3(0.9,0.8,0.65)*ring*0.7;
    s+=stars(d,240.0,0.95,0.3)*1.6;return s*smoothstep(0.0,0.15,h);}
  /* COSMOS: a huge black hole hangs low over the town: it bends the stars round it, a blazing photon ring, a wide swirling disc, a halo */
  vec3 bhD(){return normalize(vec3(-0.62,0.3,-0.72));}
  vec3 bhLens(vec3 d){vec3 c=bhD();float k=clamp(dot(d,c),-1.0,1.0),th=acos(k);if(th>1.3||th<1e-4)return d;float E=0.24,be=th-E*E/th*smoothstep(1.3,0.9,th);vec3 pp=normalize(d-c*k);return normalize(c*cos(be)+pp*sin(be));}
  vec3 bhDraw(vec3 d,vec3 c0){vec3 c=bhD();if(dot(d,c)<0.4)return c0;vec3 u=normalize(cross(vec3(0,1,0),c)),v=cross(c,u);vec2 q=vec2(dot(d,u),dot(d,v));float cr=cos(0.28),sr=sin(0.28);q=vec2(cr*q.x-sr*q.y,sr*q.x+cr*q.y);
    float rs=0.16,r=length(q),sh=1.0-smoothstep(rs*0.97,rs*1.01,r);vec2 dq=vec2(q.x,q.y/0.22);float dr=length(dq),an=atan(dq.y,dq.x);
    float disk=smoothstep(rs*1.15,rs*1.5,dr)*(1.0-smoothstep(rs*2.6,rs*5.0,dr));float sw=0.6+0.4*sin(an*4.0-uTime*0.5+dr*60.0)*sin(an*2.0+uTime*0.3+dr*23.0),dop=0.55+0.6*clamp(q.x/(rs*3.0),-1.0,1.0);
    vec3 dc=mix(vec3(1.0,0.38,0.08),vec3(1.0,0.95,0.82),smoothstep(rs*4.2,rs*1.3,dr))*disk*sw*dop*2.0;
    float ring=exp(-pow((r-rs*1.06)/(rs*0.035),2.0)),arch=exp(-pow((r-rs*1.3)/(rs*0.16),2.0))*smoothstep(-rs*0.5,rs*1.2,q.y),glow=exp(-pow(max(r-rs,0.0)/(rs*1.8),2.0));
    return c0*(1.0-sh)+dc*(q.y<0.0?1.0:1.0-sh)+vec3(1.0,0.8,0.55)*(ring*1.8+arch*1.1)+vec3(1.0,0.55,0.3)*glow*0.22*(1.0-sh);}
  /* (wheat_cypresses.jpg, 2026-11-30: the painting round the whole sky, twice, mirrored at each join so the strokes meet; its hills and the cypress
     stand on the horizon, its clouds climb to the zenith; the strokes drift and swirl slowly) */
  vec3 starrySky(vec3 d,float h){float az=atan(d.x,-d.z),el=asin(clamp(h,0.0,1.0));float u=0.03+0.69*(1.0-abs(1.0-(az+3.14159)/3.14159)),v=0.44+0.55*pow(el/1.5708,0.7);/* (round 4, the owner: "less grass and more sky": the horizon high in the painting, only a thin strip of its hills, the swirling sky from a few degrees up; the painting's left seven tenths (off its raw edge), mirrored round, so the big cypress no longer stands up through the sky and no seam shows) */
    vec2 uv=vec2(u,v);float t=uTime*0.05;uv+=vec2(sin(uv.y*23.0+t*2.1+sin(uv.x*9.0)),cos(uv.x*19.0-t*1.7+sin(uv.y*13.0)))*0.0032*smoothstep(0.52,0.66,v);/* (the clouds turn a little, never the trees) */
    float lod=log2(max(length(fwidth(d))*400.0,1e-4));vec3 c=textureLod(tStarry,vec2(uv.x,min(uv.y,0.995)),lod+smoothstep(0.82,0.97,v)*3.0).rgb;
    /* overhead (only seen flying): the painting's top seen flat like a ceiling, soft, so it never pinches to a point */
    if(v>0.85){vec2 cp=d.xz/(h+0.35)*0.42;vec3 cc=textureLod(tStarry,vec2(0.3+cp.x,clamp(0.9+cp.y*0.3,0.6,0.995)),lod+4.0).rgb;c=mix(c,cc,smoothstep(0.88,0.98,v));}
    /* by night: The Starry Night (the old mapping: twice round the horizon up to the zenith, softer as it climbs, a soft ceiling overhead) */
    float n=1.0-smoothstep(0.25,0.75,uTod.x);if(n>0.001){vec2 un=vec2((az+3.14159)/3.14159,max(el/1.5708,0.002));un+=vec2(sin(un.y*23.0+t*2.1+sin(un.x*9.0)),cos(un.x*19.0-t*1.7+sin(un.y*13.0)))*0.0025*smoothstep(0.15,0.4,un.y);/* (its swirls turn a little) */
      vec3 cn=textureLod(tStarryN,un,lod+smoothstep(0.58,0.8,un.y)*4.0).rgb;
      if(un.y>0.6){vec2 cq=d.xz/(h+0.35)*0.42;vec3 cc=textureLod(tStarryN,vec2(0.37+cq.x,clamp(0.76+cq.y,0.5,0.995)),lod+4.0).rgb;cn=mix(cn,cc,smoothstep(0.63,0.82,un.y));}
      c=mix(c,cn,n);}
    return c;}
  vec3 ownSky(vec3 d,float sk){float h=d.y;vec3 d0=d;if(sk>1.5&&sk<2.5)d=bhLens(d);
    if(sk>8.5&&sk<9.5){return mix(fogC,starrySky(d,h),smoothstep(-0.03,0.08,h));}
    if(sk>2.5&&(sk<8.5||sk>9.5)){return mix(fogC,skyPreset(d,h,sk),smoothstep(-0.03,0.1,h));}
    if(sk>0.5&&sk<1.5){/* the TINY PLANET day: flat teal, paler at the horizon, cut-paper clouds with a pale shadow underneath */
      vec3 c=mix(vec3(0.66,0.9,0.86),vec3(0.33,0.74,0.73),smoothstep(0.0,0.45,h));
      vec2 cp=d.xz/(h+0.25)*1.3+vec2(uTime*0.004,0.0);float n=n2(cp)*0.6+n2(cp*2.2)*0.28+n2(cp*5.0)*0.12;float m=smoothstep(0.03,0.2,h)*(1.0-smoothstep(0.6,0.95,h));
      float cl=step(0.62,n)*m,sh=step(0.62,n2(cp+vec2(0.0,0.06))*0.6+n2((cp+vec2(0.0,0.06))*2.2)*0.28+n2((cp+vec2(0.0,0.06))*5.0)*0.12)*m;
      c=mix(c,vec3(0.78,0.93,0.9),sh*(1.0-cl)*0.8);c=mix(c,vec3(0.97,0.99,0.97),cl);
      return mix(fogC,c,smoothstep(-0.03,0.1,h));}
    vec3 zen=vec3(0.012,0.016,0.03),mid=vec3(0.045,0.052,0.078),hor=vec3(0.15,0.16,0.185);
    vec3 c=mix(hor,mid,smoothstep(0.0,0.2,h));c=mix(c,zen,smoothstep(0.18,0.75,h));
    float up=smoothstep(0.02,0.3,h);
    /* --- the Milky Way: a bright band arching over the city, warm core, blue-violet edges, dark dust lanes */
    vec3 gn=normalize(vec3(0.42,0.38,-0.82));float gb=dot(d,gn);float band=exp(-gb*gb/0.022);float thin=exp(-gb*gb/0.004);
    /* (its noise, five fbm, only near the band: past |gb|~0.4 the band is under 1/2500 and adds nothing a screen can show) */
    float mw=0.0;vec3 mwc=vec3(0.0),neb=vec3(0.0);if(band>4e-4){
    float nA=fbm(d*5.0),nB=fbm(d*14.0+3.0),nD=fbm(d*9.0+11.0);
    vec3 coreDir=normalize(vec3(-0.25,0.62,0.74));float core=exp(-pow(distance(d,coreDir),2.0)/0.18);
    mw=band*(0.35+0.9*nA)*(0.55+0.6*nB)+thin*0.5*nB+core*band*1.2;
    /* keep the Mount Royal cross (west, low) readable: the galaxy fades out around it */
    vec3 crossDir=normalize(vec3(-0.99,0.12,-0.07));float nearX=exp(-pow(distance(d,crossDir),2.0)/0.35);mw*=1.0-0.85*nearX;
    float dust=smoothstep(0.42,0.72,nD)*thin*0.85+smoothstep(0.5,0.8,nA)*band*0.3;mw*=1.0-dust;
    mwc=mix(vec3(0.32,0.36,0.72),vec3(0.7,0.55,0.85),nB);mwc=mix(mwc,vec3(1.0,0.82,0.6),clamp(core*1.4+thin*0.25,0.0,1.0));
    neb=vec3(0.55,0.2,0.45)*smoothstep(0.62,0.85,fbm(d*3.0+7.0))*band*0.5+vec3(0.15,0.45,0.5)*smoothstep(0.64,0.88,fbm(d*3.3+21.0))*band*0.4;
    }
    vec3 sky=mwc*mw*0.34+neb*0.35;
    /* --- far galaxies */
    sky+=galaxy(d,normalize(vec3(0.62,0.55,0.35)),vec3(0,1,0),0.085,0.38,0.7,vec3(0.75,0.72,1.0),1.0);
    sky+=galaxy(d,normalize(vec3(-0.2,0.8,0.55)),vec3(0,1,0),0.05,0.85,2.1,vec3(0.6,0.8,1.0),1.0);
    sky+=galaxy(d,normalize(vec3(0.1,0.42,0.9)),vec3(0,1,0),0.035,0.3,-0.4,vec3(1.0,0.8,0.7),0.4);
    sky+=galaxy(d,normalize(vec3(0.85,0.45,-0.25)),vec3(0,1,0),0.045,0.5,0.3,vec3(1.0,0.75,0.9),1.0);
    sky+=galaxy(d,normalize(vec3(0.3,0.93,-0.2)),vec3(0,1,0),0.055,0.45,2.6,vec3(0.85,0.7,1.0),1.0);
    /* a small pale comet hanging just above the Mount Royal cross */
    {vec3 cd=normalize(vec3(-0.99,0.13,-0.06));vec3 tg=vec3(0.25,1.0,0.12);vec3 ct=normalize(tg-cd*dot(tg,cd));vec3 cu=normalize(cross(cd,ct));
      float along=dot(d-cd,ct),side=dot(d-cd,cu);if(dot(d,cd)>0.97){float w=0.0025+along*0.08;
      float tail=along>0.0?exp(-side*side/(w*w))*exp(-along/0.1)*smoothstep(0.0,0.006,along):0.0;float tail2=along>0.0?exp(-pow(side-along*0.18,2.0)/(w*w*2.5))*exp(-along/0.06)*0.5:0.0;
      float head=exp(-dot(d-cd,d-cd)/0.000005);sky+=(vec3(0.75,0.95,1.0)*tail*0.45+vec3(1.0,0.9,0.75)*tail2*0.3+vec3(0.9,1.0,1.0)*(head*1.2+exp(-dot(d-cd,d-cd)/0.00008)*0.15));}}
    /* --- northern lights: one soft, flowing curtain (plus a faint one behind) just right of the moon.
       Everything here is smooth sines — no noise — so it reads as silk, not static, through the pixel filters */
    vec3 aur=vec3(0.0);{float az=atan(d.x,-d.z);float el=asin(clamp(h,-1.0,1.0));float daz=atan(sin(az-uMoonAz),cos(az-uMoonAz));/* (uMoonAz: just right of tonight's real moon, wow.js; 3.3 as ever with the real sky off) */
      float env=exp(-daz*daz/0.15);/* (a little wider than it was, 0.1) */
      for(int r=0;r<2;r++){float fr=float(r);float tt=uTime*(0.05-fr*0.015);
        float base=0.17+fr*0.06+0.035*sin(daz*4.0+tt*2.0+fr*1.3)+0.018*sin(daz*9.0-tt*3.1+fr);
        float v=el-base;float rise=smoothstep(-0.03,0.02,v);float fall=exp(-max(v,0.0)/(0.165+0.06*fr));/* and a little taller (0.13) */
        float streak=0.78+0.22*sin(daz*48.0+3.0*sin(daz*6.0+tt*2.5)+fr*2.0);
        float fold=0.6+0.4*sin(daz*5.0+tt*1.7+fr*2.4);float breathe=0.85+0.15*sin(uTime*0.25+fr*1.9);
        float a=rise*fall*mix(1.0,streak,smoothstep(0.0,0.08,v))*fold*breathe*env*(1.0-fr*0.45);
        vec3 ac=mix(vec3(0.2,0.95,0.55),vec3(0.3,0.9,0.78),smoothstep(0.0,0.07,v));ac=mix(ac,vec3(0.62,0.4,0.9),smoothstep(0.08,0.26,v));
        aur+=ac*a*0.55;}}
    /* --- stars: bright rare, medium, dense faint (denser inside the Milky Way) */
    sky+=stars(d,90.0,0.982,0.24)*3.2*(1.0-0.55*uReal)+stars(d,180.0,0.965,0.32)*1.8*(1.0-0.3*uReal)+/* (uReal: the real bright stars are up (wow.js), so the made-up bright ones step back and the constellations read) */stars(d,320.0,0.92-band*0.14,0.36)*(0.8+band*0.8);
    /* --- clouds drift in front (thicker in bad weather) */
    vec2 cp=d.xz/(h+0.22)*1.6+vec2(uTime*0.006,0.0);float n=n2(cp)*0.55+n2(cp*2.3)*0.3+n2(cp*5.3)*0.15;
    float cl=smoothstep(mix(0.4,0.7,uClear),mix(0.75,0.92,uClear),n)*smoothstep(0.03,0.22,h)*(1.0-smoothstep(0.55,0.95,h)*uClear);
    c+=sky*up*mix(0.3,1.0,uClear)*(1.0-cl);c+=aur*smoothstep(0.0,0.08,h)*mix(0.35,1.0,uClear)*(1.0-cl*0.8);
    c=mix(c,vec3(0.16,0.17,0.195),cl*0.7);
    if(sk>1.5&&sk<2.5){c+=cosmos(d,h);c=bhDraw(d0,c);}
    c=mix(fogC,c,smoothstep(-0.03,0.14,h));return c;}
  /* THE HOUR (2026-11-30): the day's own sky, from the clock's sun (uSunT): blue overhead, pale at the rim, the sun's disc and glow; the golden
     hour warm toward the sun with a pink band, the blue hour deep blue with a last pale rim; clouds lit to match, greyer in bad weather */
  vec3 daySky(vec3 d,float h){vec3 sd=uSunT;float sun=max(dot(d,sd),0.0),az=dot(normalize(vec3(d.x,0.0,d.z)+1e-5),normalize(vec3(sd.x,0.0,sd.z)+1e-5))*0.5+0.5;
    vec3 c=mix(vec3(0.66,0.78,0.9),vec3(0.2,0.4,0.76),smoothstep(0.0,0.5,h));
    /* (round 3) the golden hour: gold all round the rim, brightest toward the sun, apricot and rose above it, a soft warm blue overhead */
    vec3 g=mix(mix(vec3(1.0,0.64,0.46)*0.9,vec3(1.0,0.76,0.4),az),mix(vec3(0.86,0.6,0.66),vec3(1.0,0.68,0.5),az),smoothstep(0.03,0.2,h));g=mix(g,mix(vec3(0.42,0.48,0.74),vec3(0.56,0.56,0.74),az),smoothstep(0.18,0.75,h));c=mix(c,g,uTod.y);
    vec3 b=mix(vec3(0.3,0.36,0.6),vec3(0.05,0.08,0.22),smoothstep(0.0,0.6,h))+vec3(0.32,0.2,0.26)*exp(-h*h/0.008)*az;c=mix(c,b,uTod.z);
    float up=smoothstep(-0.05,0.02,sd.y);c+=vec3(1.0,0.86,0.62)*(smoothstep(0.9988,0.9994,sun)*2.2+pow(sun,64.0)*0.5+pow(sun,6.0)*0.14*(1.0+uTod.y))*up+vec3(1.0,0.7,0.36)*pow(sun,2.5)*0.22*uTod.y;/* (a wide honey glow round the low sun) */
    vec2 cp=d.xz/(h+0.22)*1.6+vec2(uTime*0.006,0.0);float n=n2(cp)*0.55+n2(cp*2.3)*0.3+n2(cp*5.3)*0.15;
    float cl=smoothstep(mix(0.4,0.62,uClear),mix(0.75,0.9,uClear),n)*smoothstep(0.03,0.22,h);
    vec3 cc=mix(vec3(0.96,0.97,0.99),mix(vec3(1.0,0.7,0.52),vec3(0.36,0.32,0.5),uTod.z/(uTod.y+uTod.z+1e-3)),clamp(uTod.y+uTod.z,0.0,1.0))*(1.0+pow(sun,8.0)*0.4);
    c=mix(c,cc*mix(0.62,1.0,uClear),cl*0.85);c=mix(c,vec3(0.58,0.62,0.68)*mix(0.5,1.0,1.0-uTod.z),(1.0-uClear)*0.65);
    return mix(fogC,c,smoothstep(-0.03,0.12,h));}
  /* the look's own sky (o) and the hour's (cy: the night's stars, or the day): uTod.w the look's share, uTod.x the day's in the hour's */
  void main(){vec3 d=normalize(vDir);float h=d.y;vec3 o=vec3(0.0),c;
    if(uTod.w>0.002)o=ownSky(d,uSky);
    if(uTod.w<0.998){vec3 cy=vec3(0.0);if(uTod.x<0.998)cy=(uSky<0.5&&uTod.w>0.002)?o:ownSky(d,0.0);if(uTod.x>0.002)cy=mix(cy,daySky(d,h),uTod.x);c=mix(cy,o,uTod.w);}else c=o;
    c=mix(c,fogC,uFogN*(1.0-0.12*smoothstep(0.10,0.95,h)));/* (a foggy night: the sky goes, a little less straight up) */
    gl_FragColor=vec4(c,1.0);}`}));
sky.frustumCulled=false;sky.renderOrder=1e6;sky.userData.portalKeep=true;scene.add(sky);realSky(sky);/* (Step 2: the sky's light, drawn from this same sky: reallight.js) *//* drawn last of the solid things, at the far plane with the depth test on: its clouds and stars are worked out only where the sky shows (drawn first it was worked out under every wall too: 3-4 ms a frame, a third of the GPU's) */
const moonDir=new V3(0.45,0.36,0.82).normalize();
const moonTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#f4efe4';g.beginPath();g.arc(64,64,60,0,TAU);g.fill();for(let i=0;i<14;i++){g.fillStyle=`rgba(150,140,160,${R(0.1,0.3)})`;g.beginPath();g.arc(R(24,104),R(24,104),R(4,16),0,TAU);g.fill();}return new THREE.CanvasTexture(c);})();
const moon=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshBasicMaterial({map:moonTex,transparent:true,fog:false,color:new THREE.Color(1.5,1.45,1.35),depthWrite:false}));moon.renderOrder=-9;scene.add(moon);
const moonHalo=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,fog:false,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(0.2,0.22,0.27)}));moonHalo.renderOrder=-9;scene.add(moonHalo);skyInit(moon,moonHalo,moonDir);/* wow.js: tonight's real moon and stars */
const haloSys=new PSys(9000,glowTex,true,5);let stopAcc=0;
/* what drifts in the air of each world: petals falling (BLOSSOM), bubbles rising (SUNKEN), golden dust (GOLDEN HOUR), twinkling sparks (COSMOS) */
const airSys=new PSys(7200,glowTex,true,4),airM=[],dustM=[];let airKind=null;
const FAIRY=[[1,0.55,0.85],[1,0.85,0.45],[0.55,0.9,1],[0.75,0.6,1],[1,1,1],[0.6,1,0.8]];/* COSMOS: fairy dust in every colour */
/* what the new worlds need each frame: ECHO's rings (barks and pawsteps), the BIOLUMINESCENT paw prints, the FLASHLIGHT torch, the cloud sea's
   height (ABOVE THE CLOUDS; MORNING RISE's ground mist), the SPRING STORM's lightning */
/* THE WEATHER comes on its own (2026-11-28): mostly clear, now and then cloudy, a shower, or a storm with thunder and lightning. It turns every few
   minutes and each change drifts in (the sky, the rain, the wet ground). In memory only, never saved. No glasses choose it: only the Seasons pair's
   winter brings snow (its vibe) and its spring brings showers more often. The dev Weather button (or R in dev) forces one; WX.speed hurries it (tests) */
const SIGWX={k:null,storm:false};/* (Step 4 signals: the last weather said) */const WX={k:'clear',t:R(120,300),force:null,speed:1},WXP={n:[['clear',0.56],['cloudy',0.2],['rain',0.15],['storm',0.09]],spring:[['clear',0.18],['cloudy',0.2],['rain',0.4],['storm',0.22]]};window.__mikoWX=WX;
function wxRoll(){const T=WXP[VIBE.wx]||WXP.n;let r=Math.random(),k='clear';for(const [n,p] of T){if(r<p){k=n;break;}r-=p;}if(k===WX.k&&k!=='clear'&&Math.random()<0.5)k='clear';
  WX.k=k;WX.t={clear:R(180,420),cloudy:R(100,240),rain:R(90,240),storm:R(70,170)}[k];}
function wxStep(dt){if(!WX.force){WX.t-=dt*WX.speed;if(WX.t<=0)wxRoll();if(VIBE.wx==='spring'&&WX.k==='clear'&&WX.t>150)WX.t=150;}const k=WX.force||WX.k;S.weather=k==='storm'?'rain':k;S.storm=k==='storm';}
const ECHO={b:0,s:0,dist:0,lx:0,lz:0},PAWS={i:0,dist:0,lx:0,lz:0,side:1};let boltT=6,CLOUDY=0;
const torch=new THREE.SpotLight(0xfff0dc,0,24,0.5,0.55,1.3);torch.target=new THREE.Object3D();scene.add(torch);scene.add(torch.target);/* (there from the start, dark: switching it on never recompiles a material) */
function updateVibeFX(dt,T){const u=compMat.uniforms,d=A.dog,p=d.pos;if(u.waterY.value===-7)u.waterY.value=Wm.WATER_Y;
  if(VIBE.echo){if(A.events.bark){u.echoP.value[ECHO.b%4].set(p.x,p.y+0.35,p.z,T);u.echoS.value[ECHO.b%4]=1;ECHO.b++;}
    ECHO.dist+=Math.hypot(p.x-ECHO.lx,p.z-ECHO.lz);if(ECHO.dist>0.85&&d.grounded){ECHO.dist=0;const k=4+ECHO.s%6;u.echoP.value[k].set(p.x,p.y+0.05,p.z,T);u.echoS.value[k]=0.25;ECHO.s++;}}/* (four slots for barks, six for steps: steps never wipe out a bark) */
  ECHO.lx=p.x;ECHO.lz=p.z;
  if(VIBE.paws&&!S.indoor){PAWS.dist+=Math.hypot(p.x-PAWS.lx,p.z-PAWS.lz);if(PAWS.dist>0.33&&d.grounded){PAWS.dist=0;PAWS.side=-PAWS.side;const fx=Math.sin(d.yaw),fz=Math.cos(d.yaw);u.paws.value[PAWS.i%16].set(p.x+fz*0.07*PAWS.side,p.y,p.z-fx*0.07*PAWS.side,T);PAWS.i++;}}
  PAWS.lx=p.x;PAWS.lz=p.z;
  torch.intensity=VIBE.blackout&&!S.indoor?55:0;if(VIBE.blackout){const fx=Math.sin(d.yaw),fz=Math.cos(d.yaw);torch.position.set(p.x+fx*0.25,p.y+0.6,p.z+fz*0.25);torch.target.position.set(p.x+fx*8,p.y-0.6,p.z+fz*8);torch.target.updateMatrixWorld();u.torchP.value.copy(torch.position);u.torchD.value.set(fx*7.75,-1.2,fz*7.75).normalize();}
  if(VIBE.clouds||VIBE.key==='sunrise'||VIBE.key==='sun'){const g=heightAt(p.x,p.z);let tg=g+(VIBE.clouds?0.35:0);if(VIBE.clouds&&Wm.zoneAt(p.x,p.z)==='port')tg=g+5.5;/* (down toward the river the cloud swallows you) */CLOUDY=damp(CLOUDY||tg,tg,1.2,dt);u.cloudY.value=CLOUDY;}
  if((VIBE.lightning||S.storm)&&!S.indoor&&!VIBE.freeze){boltT-=dt;if(boltT<0){boltT=R(6,18);const k=R(0.6,1);u.flash.value=0.5*k;setTimeout(()=>{u.flash.value=Math.max(u.flash.value,0.32*k);},160);setTimeout(()=>sfx('thunder',undefined,undefined,k),R(500,3000));}}}/* (a storm: lightning, the thunder a moment after) */
function updateAir(dt,T){const k=S.indoor?null:VIBE.motes;if(k!==airKind){airKind=k;airM.length=0;}airSys.begin();
  if(k){const N=k==='petals'?260:k==='bubbles'?180:k==='dust'?220:k==='fairy'?760:k==='flakes'?1300:k==='beads'?3400:k==='spores'?380:k==='leaves'?420:k==='flies'?260:200,cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;
    while(airM.length<N){const x=cx+R(-25,25),z=cz+R(-25,25);airM.push({x,y:k==='flies'?heightAt(x,z)+R(0.3,2.2):cy+R(-3,12),z,ph:R(0,TAU),s:R(0.6,1.4)});}
    for(const m of airM){if(k==='petals'){m.y-=dt*0.7*m.s;m.x+=Math.sin(T*1.3+m.ph)*dt*0.6;m.z+=Math.cos(T*0.9+m.ph)*dt*0.5;}else if(k==='bubbles'){m.y+=dt*0.9*m.s;m.x+=Math.sin(T*2+m.ph)*dt*0.2;}
      else if(k==='dust'){m.y+=Math.sin(T*0.5+m.ph)*dt*0.1;m.x+=dt*0.15;}else if(k==='beads'){const dd=Math.hypot(m.x-A.dog.pos.x,m.z-A.dog.pos.z);if(dd<0.6&&Math.abs(m.y-A.dog.pos.y-0.35)<0.6){const f=0.6/(dd||0.01);m.x=A.dog.pos.x+(m.x-A.dog.pos.x)*f;m.z=A.dog.pos.z+(m.z-A.dog.pos.z)*f;}}/* FROZEN TIME: the rain hangs still; Miko pushes through it */else if(k==='spores'){m.y+=dt*0.12*m.s;m.x+=Math.sin(T*0.4+m.ph)*dt*0.18;m.z+=Math.cos(T*0.33+m.ph*1.5)*dt*0.18;}else if(k==='flies'){m.y+=Math.sin(T*0.7+m.ph)*dt*0.15;m.x+=Math.sin(T*0.31+m.ph*2)*dt*0.3;m.z+=Math.cos(T*0.27+m.ph)*dt*0.3;}else if(k==='leaves'){m.y-=dt*(0.5+0.4*m.s);m.x+=(Math.sin(T*1.1+m.ph)*0.9+WD.x*2.2)*dt;m.z+=(Math.cos(T*0.8+m.ph)*0.6+WD.z*2.2)*dt;}else if(k==='flakes'){m.y-=dt*(0.7+0.6*m.s);m.x+=(Math.sin(T*0.7+m.ph)*0.45+WD.x)*dt;m.z+=(Math.cos(T*0.55+m.ph*1.3)*0.35+WD.z)*dt;}/* (WD: the shared wind's push, wow.js; 0 with it off) */else if(k==='fairy'){m.x+=Math.sin(T*0.31+m.ph)*dt*0.3;m.z+=Math.cos(T*0.27+m.ph*1.7)*dt*0.3;m.y+=(Math.sin(T*0.5+m.ph*2.0)*0.18+0.06)*dt;}else m.y+=Math.sin(T+m.ph)*dt*0.05;
      const dx=m.x-cx,dz=m.z-cz,br=k==='beads'?15:30;if(dx*dx+dz*dz>br*br*1.4||m.y<cy-6||m.y>cy+16){const sp=k==='beads'?15:25;m.x=cx+R(-sp,sp);m.z=cz+R(-sp,sp);m.y=k==='flies'?heightAt(m.x,m.z)+R(0.3,2.2):k==='beads'?cy+R(-2.5,7):k==='petals'||k==='flakes'||k==='leaves'?cy+R(6,14):k==='bubbles'?cy-R(2,5):cy+R(-2,10);}
      if(k==='petals')airSys.push(m.x,m.y,m.z,0.14*m.s,1,0.62,0.75,0.9);else if(k==='bubbles')airSys.push(m.x,m.y,m.z,0.1*m.s,0.6,1,0.95,0.55);
      else if(k==='dust')airSys.push(m.x,m.y,m.z,0.07*m.s,1,0.75,0.4,0.6);
      else if(k==='beads'){airSys.push(m.x,m.y,m.z,0.085*m.s,0.85,0.92,1,1);airSys.push(m.x,m.y+0.07,m.z,0.05*m.s,0.85,0.92,1,0.55);}/* (a bead with a little tail: a drop caught mid-fall) */
      else if(k==='spores'){const tw=0.4+0.6*Math.pow(0.5+0.5*Math.sin(T*(0.8+m.s)+m.ph*5),2),c2=(m.ph*10|0)%3;airSys.push(m.x,m.y,m.z,0.1*m.s,c2?0.3:0.75,c2?1:0.45,1,0.85*tw);}
      else if(k==='leaves'){const c2=(m.ph*10|0)%3;airSys.push(m.x,m.y,m.z,0.11*m.s,1,c2===0?0.45:c2===1?0.62:0.3,0.1,0.95);}
      else if(k==='flies'){const tw=Math.pow(Math.max(0,Math.sin(T*(0.9+m.s*0.6)+m.ph*9)),8);if(tw>0.01)airSys.push(m.x,m.y,m.z,0.08*m.s,0.85,1,0.35,tw*(maskAt(m.x,m.z)===M.PARK?1:0.3));}/* SUMMER: fireflies, mostly over the grass */
      else if(k==='flakes')airSys.push(m.x,m.y,m.z,0.075*m.s,0.95,0.97,1,VIBE.day?0.55:0.8);
      else if(k==='fairy'){const c=FAIRY[Math.floor(m.ph*0.955)%6],tw=0.35+0.65*Math.pow(0.5+0.5*Math.sin(T*(1.5+m.s*2)+m.ph*7),3);if((m.ph*100|0)%7===0)airSys.push(m.x,m.y,m.z,1.0*m.s,c[0],c[1],c[2],0.28*tw);/* a star light: a soft bigger glow */ airSys.push(m.x,m.y,m.z,0.2*m.s,c[0],c[1],c[2],tw);}
      else airSys.push(m.x,m.y,m.z,0.12*m.s,0.7,0.8,1,0.9*Math.pow(0.5+0.5*Math.sin(T*3+m.ph*7),6));}}
  if(k==='fairy'){const d=A.dog;if(d.speed>0.6&&dustM.length<160)for(let i=0;i<2;i++)dustM.push({x:d.pos.x+R(-0.2,0.2),y:d.pos.y+R(0.1,0.5),z:d.pos.z+R(-0.2,0.2),vx:R(-0.2,0.2),vy:R(0.1,0.5),vz:R(-0.2,0.2),t:0,c:FAIRY[Math.floor(Math.random()*6)]});}/* and a trail of it behind Miko */
  if(k==='leaves'&&VIBE.kick){const d=A.dog;if(d.speed>3.2&&d.grounded&&dustM.length<120&&Math.random()<dt*14)for(let i=0;i<3;i++)dustM.push({x:d.pos.x+R(-0.25,0.25),y:d.pos.y+0.05,z:d.pos.z+R(-0.25,0.25),vx:R(-0.8,0.8),vy:R(1.2,2.6),vz:R(-0.8,0.8),t:0,g:1,c:[1,[0.45,0.62,0.3][i],0.1]});}/* AUTUMN: Miko kicks the fallen leaves up as he runs */
  for(let i=dustM.length-1;i>=0;i--){const p=dustM[i];p.t+=dt;if(p.t>1.6||(k!=='fairy'&&k!=='leaves')){dustM.splice(i,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt-p.t*0.2*dt;p.z+=p.vz*dt;if(p.g){p.vy-=4*dt;p.vx*=1-dt*1.5;p.vz*=1-dt*1.5;}airSys.push(p.x,p.y,p.z,0.13*(1.6-p.t),p.c[0],p.c[1],p.c[2],(1-p.t/1.6)*0.9);}
  airSys.end();}
// shooting stars: glowing streaks with a fading tail, drawn on the sky dome (every few seconds on clear nights)
const ECL={a:null},_ecF=new V3();/* (the eclipse's heading: frame loop) */
const meteorSys=new PSys(600,glowTex,true,-8);meteorSys.pts.material.uniforms.fogD={value:0};const meteors=[];let meteorT=2,wishT=R(40,80);const sat={t:999,dur:0,p:null,a:null};
// paper lanterns: now and then a group is released from a fire pit on the quays and drifts up and out over the river
const lanternSys=new PSys(4200,glowTex,true,-7);lanternSys.pts.material.uniforms.fogD={value:0.0012};const lanterns=[];let lanternT=R(12,25);
function updateLanterns(dt){if(VIBE.lanterns&&!S.indoor&&dt>0){const cx=camera.position.x,cz=camera.position.z;for(let i=0;i<4&&lanterns.length<1600;i++){if(Math.random()>dt*50)continue;const a=Math.random()*TAU,r=R(8,160),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(maskAt(x,z)===M.WATER||maskAt(x,z)===M.BLD)continue;lanterns.push({x,y:heightAt(x,z)+1.2,z,vy:R(0.7,1.2),ph:Math.random()*10,age:0,hue:R(0,1)});}}/* LANTERN NIGHT: lanterns going up from all over town, all the time */
  lanternT-=dt;if(lanternT<=0){lanternT=R(45,90);const sp=Wm.OP_SPOTS&&Wm.OP_SPOTS.fp;if(sp&&sp.length&&S.weather!=='rain'){const [x,z]=sp[Math.floor(Math.random()*sp.length)];const gy=heightAt(x,z);const n=8+Math.floor(Math.random()*8);
      for(let i=0;i<n;i++)lanterns.push({x:x+R(-3,3),y:gy+1.4,z:z+R(-3,3),vy:R(0.6,1.0),ph:Math.random()*10,age:-i*R(0.4,0.9),hue:R(0,1)});}}
  lanternSys.begin();
  for(let k=lanterns.length-1;k>=0;k--){const L=lanterns[k];L.age+=dt;if(L.age<0)continue;if(L.age>170){lanterns.splice(k,1);continue;}
    L.y+=L.vy*dt*Math.min(1,L.age*0.5+0.2);L.x+=(0.9+Math.sin(L.ph+L.age*0.3)*0.4)*dt;L.z+=(-0.35+Math.cos(L.ph*1.3+L.age*0.25)*0.35)*dt;
    const fl=0.8+0.2*Math.sin(L.age*9+L.ph)*Math.sin(L.age*5.3+L.ph*2),f=Math.min(1,L.age*0.8)*(L.age>150?(170-L.age)/20:1);
    lanternSys.push(L.x,L.y,L.z,0.9,1.0,0.62+L.hue*0.12,0.25,1.6*fl*f);lanternSys.push(L.x,L.y+0.1,L.z,3.2,1.0,0.5,0.18,0.35*fl*f);
    if(VIBE.lanterns&&(L.mw===undefined?(L.mw=maskAt(L.x,L.z)===M.WATER):L.mw)){const wy=Wm.waterYAt(L.x,L.z);lanternSys.push(L.x,2*wy-L.y,L.z,0.9,1.0,0.6,0.25,0.5*fl*f);}/* the river holds them too (checked once a lantern: it drifts slowly) */
    if(L.mw!==undefined&&((k+frame)&31)===0)L.mw=undefined;}
  lanternSys.end();}
/* (2026-12-06, the owner: "if it says make a wish, show the button to make a wish") while the golden star crosses, X (or a tap on the prompt) makes the wish: she keeps looking up, eyes on it, a soft rising chime, then a quiet word */
let wishEl=null,wishUntil=0,wishStar=null;
function wishPrompt(on){if(!wishEl){wishEl=document.createElement('div');wishEl.id='wishprompt';wishEl.className='mk-prompt';wishEl.innerHTML='<b>X</b>wish';/* (one word: the prompts drop their little words, and it read "make wish") */wishEl.style.cssText='position:fixed;left:50%;bottom:36vh;transform:translateX(-50%);z-index:46;opacity:0;transition:opacity .4s;pointer-events:none;cursor:pointer;white-space:nowrap';wishEl.addEventListener('click',e=>{e.stopPropagation();makeWish();});document.body.appendChild(wishEl);}wishEl.style.opacity=on?1:0;wishEl.style.pointerEvents=on?'auto':'none';}
function makeWish(){if(!wishUntil||performance.now()>wishUntil)return false;wishUntil=0;wishPrompt(false);A.dog.wishT=Math.max(A.dog.wishT||0,5);if(wishOn(wishStar))setTimeout(()=>showMode('Wish made'),900);else showMode('Wish made');sfx('wish');return true;}/* (2026-12-28, the owner: "make it ovbious you did": the view lifts to it, it stops and smiles) */
addEventListener('keydown',e=>{if(e.code==='KeyX'&&!e.repeat&&wishUntil&&!S.indoor&&!S.cine&&makeWish()){e.preventDefault();e.stopImmediatePropagation();}},true);
function updateMeteors(dt){meteorT-=dt*(skyClear.value>0.8?1:0.3)*(VIBE.meteors||1);/* (COSMOS: a meteor shower) */if(meteorT<=0){meteorT=R(1.5,5.5);const n=Math.random()<0.15?3:1;
    const ecl=SKY_U.value===14;let fa=0;if(ecl){camera.getWorldDirection(_d);fa=Math.atan2(_d.x,_d.z);}/* (TOTAL ECLIPSE: low, across the way the view looks, where they're seen) */
    for(let i=0;i<n;i++){const az=ecl?fa+R(-1.1,1.1):R(0,TAU),el=ecl?R(0.1,0.42):R(0.6,1.2);const p=new V3(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az));
      const t=new V3(R(-1,1),R(-0.12,0.05),R(-1,1)).projectOnPlane(p).normalize();meteors.push({p,t,sp:R(0.35,0.7),age:-i*0.25,life:R(0.7,1.4),w:R(0.8,1.4)});}}
  sat.t+=dt;if(sat.t>sat.dur+R(15,40)){sat.t=0;const az=R(0,TAU);sat.p=new V3(Math.cos(az)*0.95,0.3,Math.sin(az)*0.95).normalize();sat.a=new V3(R(-1,1),R(0.6,1),R(-1,1)).cross(sat.p).normalize();sat.dur=R(25,40);}
  // a rare, slow, golden "wish" star — Miko stops to look up at it
  wishT-=dt;if(wishT<=0){wishT=R(150,300);if(skyClear.value>0.8&&!S.indoor&&maskAt(A.dog.pos.x,A.dog.pos.z)!==M.BLD){/* (nor in a lobby) *//* (only outside, where the sky is; silent: the owner found a chime out of nowhere odd) */const fw=new V3();camera.getWorldDirection(fw);const cs=clearSky(Math.atan2(fw.x,fw.z));if(!cs){wishT=12;}else{const [az,el]=cs;/* (where no roof hides it; none, and it waits) */
      const p=new V3(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az));const t=new V3(Math.cos(az),-0.12,-Math.sin(az)).multiplyScalar(Math.random()<0.5?1:-1).projectOnPlane(p).normalize();
      p.addScaledVector(t,-0.2).normalize();t.projectOnPlane(p).normalize();const st={p,t,sp:0.067,age:0,life:6,w:2.4,wish:true};meteors.push(st);wishStar=st;A.dog.wishT=6;wishUntil=performance.now()+6000;wishPrompt(true);}}}
  if(wishUntil&&performance.now()>wishUntil){wishUntil=0;wishPrompt(false);}
  meteorSys.begin();
  if(sat.p&&sat.t<sat.dur){const ang=sat.t*0.075;const d=_d.copy(sat.p).applyAxisAngle(sat.a,ang);if(d.y>0.05){const bl=((sat.t*1.3)%2)<0.1?1.6:0.9;meteorSys.push(camera.position.x+d.x*900,camera.position.y+d.y*900,camera.position.z+d.z*900,9,1,0.95,0.85,bl*skyClear.value*Math.min(1,sat.t,sat.dur-sat.t));}}
  starsTick(meteors,dt,skyClear.value);/* (2026-12-28, the owner: "make the shooting star look 2d and hand drwan with a low fps": wishstar.js draws them) */
  meteorSys.end();}
const flyCars=[];for(let l=0;l<0;l++){const r=R(180,620),h=R(90,230),sp=R(18,34)*(l%2?1:-1)/r,n=6+Math.floor(Math.random()*6);for(let i=0;i<n;i++)flyCars.push({r:r+R(-5,5),h:h+R(-3,3),sp,a:Math.random()*TAU,col:sp>0?[1,0.95,0.85]:[1,0.2,0.25]});}
const motes=[];for(let i=0;i<320;i++)motes.push({ox:R(-40,40),oy:R(0.3,6),oz:R(-40,40),ph:Math.random()*TAU,sp:R(0.2,0.6),c:[[0.85,0.88,0.95],[1,0.9,0.7],[0.8,0.85,0.95],[0.9,0.92,1]][i%4]});

await brk('sky');
// ---------------------------------------------------------------- input
try{S.fpv=localStorage.getItem('miko.fpv')==='1';}catch(_){}
const ACTL={w:0,k:0,p:new THREE.Vector3()};/* (the act's own gaze: up to a roof) */const keys={};let actStill=0,started=false,camYaw=0.6,camPitch=0.28,camDist=2.8,camDistIn=1.45,lastMouse=0,dragging=false;
const fly={pos:new V3(),yaw:0,pitch:-0.3,speed:40};
const ui={custom:false,map:false,metro:false,dev:false};
const anyUI=()=>ui.custom||ui.map||ui.metro||menuOpen();
initMenu({fly});window.__rocket=launchRocket;
window.__keysReady=true;/* the title's own N switch steps aside */addEventListener('keydown',e=>{
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'))return;
  keys[e.code]=true;if(e.code==='KeyN'&&!started){const im=$('introMusic');if(im){im.muted=!im.muted;try{localStorage.setItem('miko.introSound',im.muted?'0':'1');}catch(_){}if(!im.muted&&im.paused)im.play().catch(()=>{});}return;}/* on the title: N turns the intro music on or off */if(!started)return;
  if(e.code==='Tab'||e.code==='Space')e.preventDefault();
  if(e.code==='Escape'){if(ui.custom||ui.map||ui.metro)closeAll();else if(!S.cine)toggleMenu(true);}/* ESC: close what's open, or the menu */
  /* (Miko's look is Miko's: the appearance editor is gone, at the owner's wish) */
  const busy=!!(S.busy&&S.busy());/* at home in the middle of something (home.js busy): the tools that would break it wait */
  if(e.code==='KeyM'&&!(S.busyCore?S.busyCore():busy)){toggleMap();}/* (2026-12-13, the owner: learn-by-doing tips) curled up for a nap, the map still opens (home.js busyCore) */
  if(started&&!ui.map&&!anyUI()&&!radioOpen()&&!specsOpen()&&!S.tvFocus&&!S.scope&&!S.camPOV&&!menuOpen()){if(e.code==='Equal'||e.code==='NumpadAdd')zoomCam(1/1.25);else if(e.code==='Minus'||e.code==='NumpadSubtract')zoomCam(1.25);}/* - and =: the camera back and in */
  if(ui.map&&!radioOpen()&&(e.code==='Enter'||e.code==='NumpadEnter')){e.preventDefault();navCursorSet();}
  if(ui.map&&!radioOpen()&&/^Arrow/.test(e.code))e.preventDefault();
  if(ui.map&&!radioOpen()){if(e.code==='Equal'||e.code==='NumpadAdd')mzMid(1.6);else if(e.code==='Minus'||e.code==='NumpadSubtract')mzMid(1/1.6);else if(e.code==='Digit0'||e.code==='Numpad0')mzMiko(Math.max(MZ.z,2.5));}

  if(e.code==='KeyB'){if(ui.map)toggleSoundMap();else if(started&&!ui.custom&&!busy&&!A.dog.ride&&!S.cine&&!(S.indoor&&introDoor(1)))dipTo(toggleApartment);}/* (nor from a ride, which holds her where it is) *//* (not out of the flat while the opening holds the door) *//* B: home (through the same dip to black) (or the sound map while the map is open) */
  if(e.code==='Backquote'||e.code==='F2'){toggleDev();}
  if(e.code==='F17'&&!e.repeat){clearTimeout(SIT.tm);SIT.tm=setTimeout(()=>{SIT.tm=0;if(!S.mikoFly&&!S.fly&&(S.canFly&&!S.indoor||S.dev)&&!anyUI())vFly();},400);}/* (2026-12-14, the owner: "another button for sit, instead of x") Sit (V, controls.js 'sit' as F17): held 0.4 s, up she flies where flying is hers; a tap (the keyup, below) sits, stands or lands */
  if(anyUI()||busy&&/^Key[PUXEFT]$/.test(e.code))return;
  if(e.code==='KeyP'){const nm=e.shiftKey?flipGlasses():wear(nextGlasses(1));showMode(nm||'');if(!e.shiftKey)TIP.learn('p-next-pair');/* (2026-12-13, the owner: learn-by-doing tips) */}
  if(e.code==='KeyR'&&S.dev){const i=WXS.indexOf(WX.force);WX.force=i+1<WXS.length?WXS[i+1]:null;showMode(WX.force?WXN[WX.force]:'Weather on its own');}/* (dev only: the weather is the sky's own) */
  if(e.code==='KeyG'&&!S.fly){S.grain=!S.grain;compMat.uniforms.grain.value=S.grain?1:0;showMode(S.grain?'Grain on':'Grain off');try{localStorage.setItem('miko.grain',S.grain?'1':'0');}catch(_){}}
  if(e.code==='KeyN'){const im0=$('introMusic');if(im0&&im0.muted&&AU.on&&!im0.paused){/* sound is on but the intro was muted: N just brings the intro back */im0.muted=false;try{localStorage.setItem('miko.introSound','1');}catch(_){}showMode('Sound on');return;}
    AU.on=!AU.on;if(AU.master)AU.master.gain.value=AU.on?0.9:0;setRadioMute(!AU.on);{const im=$('introMusic');if(im)im.muted=!AU.on;try{localStorage.setItem('miko.introSound',AU.on?'1':'0');}catch(_){}}/* the intro music follows, and remembers */try{localStorage.setItem('miko.sound',AU.on?'1':'0');}catch(_){}showMode(AU.on?'Sound on':'Sound off');}
  if(e.code==='KeyY'&&S.dev){if(S.fly)copySpot(fly.pos.x,fly.pos.z,fly.yaw);else copySpot(A.dog.pos.x,A.dog.pos.z,A.dog.yaw);}
  if(e.code==='Period'&&!e.repeat){const L=PEOPLE_SETTING.vals,v=L[(L.indexOf(PEOPLE_SETTING.get())+1)%L.length];PEOPLE_SETTING.set(v);showMode(v==='auto'?'Characters by the glasses':PEOPLE_SETTING.lab(v)+' characters');}/* (2026-12-28: the sets of characters, one after the other) */
  if(e.code==='KeyU'&&!S.fly)setFpv(!S.fpv);
  if(e.code==='KeyH'){S.hud=!S.hud;document.body.classList.toggle('nohud',!S.hud);showMode(S.hud?'HUD on':'HUD hidden · H');}/* (2026-12-13, the owner: learn-by-doing tips) H said nothing and every prompt went with it */
  if(e.code==='KeyE'&&A.dog.barkT<=0&&!S.fly){A.doBark();countBark();}
  if(e.code==='KeyT'){if(nearStation)openMetro();else if(taxi)taxi.el=Math.max(taxi.el,taxi.T-1.2);/* T again: skip to the landing */else if(nearTaxi)rideTaxi(nearTaxi);}
  if(e.code==='KeyG'&&S.fly){dropMiko();}
});
addEventListener('keyup',e=>{keys[e.code]=false;
  if(e.code==='F17'&&SIT.tm){clearTimeout(SIT.tm);SIT.tm=0;if(!started)return;if(S.doorAsk)S.doorWag=true;/* (2026-12-27: at the door and at the lit window it is the wag that is asked for: in the air it used to land her in the street) */else if(S.mikoFly||S.fly)vFly();else if(!anyUI()&&!(S.busy&&S.busy()))A.dog.sitReq=!A.dog.sitReq;}});/* (a tap of Sit: down or up; flying, it lands) */
const SIT={tm:0},PFLY={t:0,d:0};
function vFly(){if((S.canFly||S.mikoFly)&&!S.indoor){if(S.mikoFly&&!coreWorld.canLand(A.dog.pos.x,A.dog.pos.z))showMode('No landing here');/* (over the river, or out past the edge of town) */else{S.mikoFly=!S.mikoFly;A.dog.vy=S.mikoFly?3:0;showMode(S.mikoFly?'Flying':'Walking');}}else if(S.dev)toggleFly();}/* (nothing until flying is hers) */
canvas.addEventListener('mousedown',()=>{dragging=true;if(started&&!anyUI()&&!S.waking&&document.pointerLockElement!==canvas){lockPointer();if(performance.now()-LK.closeAt<10000)TIP.ev('relocked');/* (2026-12-13, the owner: learn-by-doing tips) */}});
addEventListener('mouseup',()=>dragging=false);
S.camYP=(y,p)=>{if(y!=null)camYaw=y;if(p!=null)camPitch=p;};/* (instantcam.js: level for the lens, the old pitch back after) */
function lookBy(mx,my){if(S.waking)return;mx*=CTL.look;my*=CTL.look*(CTL.inv?-1:1);if(S.lookTap&&S.lookTap(mx,my)){lastMouse=performance.now();return;}/* (2026-12-24, the carnival, the owner: "you can move your head around but thats it": on a ride or at a game the mouse and the finger turn her head there, carnplay.js) *//* (Settings: look speed, invert) *//* (the new game's waking: the camera is the scene's) */if(S.fly){fly.yaw-=mx*0.0025;fly.pitch=clamp(fly.pitch-my*0.0022,-1.5,1.5);}else if(S.scope||S.camPOV||S.fpv){const k=(S.scope?S.scopeFov:S.camPOV?S.camFov:62)/62;camYaw-=mx*0.0028*k;camPitch=clamp(camPitch+my*0.0022*k,-1.45,1.2);}/* the telescope: finer as it zooms, and it can look up at the sky */else lookIn(mx,my);/* (2026-12-29: taken up over the next frames, heavy at home, quick in the street: feel.js) */lastMouse=performance.now();}
addEventListener('mousemove',e=>{if(!started)return;if(document.pointerLockElement===canvas||(dragging&&!anyUI()))lookBy(e.movementX,e.movementY);
  else if(!dragging&&LK.want&&!Q.touch&&relockFree()){const a=performance.now()-LK.closeAt;if(a>250&&a<2500)TIP.tip('look-click','Click anywhere to look around',{keys:true,ttl:4,ok:()=>document.pointerLockElement!==canvas});}});/* (2026-12-13, the owner: learn-by-doing tips) a page closed and the mouse is still free (an Esc close, or the browser said no): say so */
/* touch (touch.js): a finger's drag turns the camera as the mouse does; what's on screen, for which buttons show */
window.__mikoLook=(mx,my)=>{if(started&&!anyUI())lookBy(mx,my);};
window.__mikoTouch=()=>({started,cine:!!S.cine,mainMenu:mainMenuOpen(),panel:anyUI()||radioOpen(),ownClose:radioOpen()||document.body.classList.contains('pausemenu'),/* (the menu has its arrow and Resume) *//* (the glasses case is not a panel: the stick and buttons stay, she walks on with it open) */item:S.camPOV?'cam':S.scope?'scope':'',tv:!!(S.tvFocus||S.recFocus),indoor:!!S.indoor,sitting:A.dog.sitReq,fly:!!S.mikoFly});
/* zoom: the wheel, a trackpad pinch, or - and = while playing. Out from Miko's eyes steps back behind her; pushing in past the closest
   view steps into her eyes. Outside it reaches 24 m back, in the flat 5 m */
let zIn=0;
function setFpv(v){S.fpv=v;camInit=false;showMode(v?"Miko's eyes":'Behind Miko');try{localStorage.setItem('miko.fpv',v?'1':'0');}catch(_){}}
function zoomCam(f){if(S.fly){fly.speed=clamp(fly.speed/f,5,400);return;}
  if(S.fpv&&!S.indoor){if(f>1.0001){setFpv(false);camDist=1.4;zIn=0;}return;}
  if(S.indoor){camDistIn=clamp(camDistIn*f,0.8,3.2);return;}/* (the flat keeps its own, close: a dog's-eye view of the rooms) */
  if(f<1&&camDist<=1.12){zIn-=Math.log(f);if(zIn>0.9){zIn=0;setFpv(true);}return;}zIn=0;
  camDist=clamp(camDist*f,1.1,24);}
addEventListener('wheel',e=>{if(e.ctrlKey&&document.body.classList.contains('playing'))e.preventDefault();/* (a trackpad pinch: the camera, never the page) */
  if(ui.map||ui.custom||radioOpen()||specsOpen()||S.scope||S.camPOV||menuOpen()||S.waking)return;const dy=e.deltaY*(e.deltaMode===1?40:1)*(e.ctrlKey?8:1);zoomCam(Math.exp(clamp(dy,-300,300)*0.001));},{passive:false});
function lockPointer(){try{const r=canvas.requestPointerLock?.();if(r&&r.catch)r.catch(()=>{LK.failAt=performance.now();});}catch(e){}}
function unlock(){try{document.exitPointerLock();}catch(e){}}
/* (2026-12-13, the owner: learn-by-doing tips): the mouse taken back when a page closes. A key or a click that closes a page is a user gesture, so the browser
   allows it (an Esc close is not: then "Click anywhere to look around"). Only once the player has looked round with the mouse this session
   (LK.want), never on touch. Every module's exitPointerLock is marked as ours, so a lock lost by Esc alone opens the pause menu at once */
const LK={want:false,closeAt:-1e9,failAt:-1e9,ours:-1e9,had:false};
{const xp=document.exitPointerLock&&document.exitPointerLock.bind(document);if(xp)document.exitPointerLock=function(){LK.ours=performance.now();return xp();};}
const relockFree=()=>started&&!anyUI()&&!radioOpen()&&!specsOpen()&&!S.tvFocus&&!S.homeUI&&!S.waking&&!S.cine&&!S.scope&&!S.camPOV&&!mainMenuOpen()&&!document.getElementById('wallmap')&&!document.body.classList.contains('tvfocus');
function relock(){LK.closeAt=performance.now();if(!LK.want||Q.touch)return;setTimeout(()=>{if(relockFree()&&document.pointerLockElement!==canvas)lockPointer();},30);}
window.__mikoLock=relock;
document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===canvas;if(on){LK.want=true;LK.had=true;return;}if(!LK.had)return;LK.had=false;
  if(performance.now()-LK.ours<400)return;/* (a page or a moment let it go on purpose) */
  if(started&&!anyUI()&&!S.tvFocus&&!S.cine&&!S.waking&&!mainMenuOpen()&&!document.hidden&&document.body.classList.contains('playing'))toggleMenu(true);});/* (Esc: the mouse free and the menu up, one press) */
const title=$('title');
$('startBtn').addEventListener('click',()=>start());

function start(){if(started)return;started=true;title.style.opacity=0;setTimeout(()=>title.style.display='none',1600);initAudio();lockPointer();document.body.classList.add('playing');
  lastZone='';/* (no key list over the first seconds any more: Controls has them, the opening teaches them) */updateCount();goHome();if(Wm.APT)cutFlat(Wm.APT.group);/* (the flat drawn by what is in view: core.js) */
  setTimeout(()=>import('./core.js').then(C=>{C.warmLab();if(S.dev)C.warmOG();}),6000);/* (Cut-outs and Ligne claire are drawn by the Lab's compositors) *//* the Lab and OG looks' compositors, compiled in the background a few seconds in: P switches glasses without the case, and their first use stalled up to 0.6 s */}
let modeT=null;function showMode(t){if(!String(t).trim())return;const m=$('mode');m.textContent=t;m.style.opacity=1;clearTimeout(modeT);modeT=setTimeout(()=>m.style.opacity=0,1800);}
// ---------------------------------------------------------------- spot picker: copy a place to paste to Claude ("put something here")
const SPOTS_K='miko.spots';let SPOTLIST=[];try{SPOTLIST=JSON.parse(localStorage.getItem(SPOTS_K)||'[]');}catch(e){}
function spotText(x,z,yaw){const LAT0=45.5046,LON0=-73.5566,KX=Math.cos(LAT0*PI/180)*111320,KZ=111132;const lat=LAT0-z/KZ,lon=LON0+x/KX;
  const g=nearestSeg(x,z,r=>!!r.n&&r.k!=='crossing');const st=g?g.r.n:'';const deg=yaw===undefined?'':` · facing ${Math.round(((-yaw*180/PI)%360+540)%360)}°`;
  return `SPOT #${SPOTLIST.length+1} · x ${x.toFixed(1)}, z ${z.toFixed(1)} · ${lat.toFixed(6)}, ${lon.toFixed(6)}${deg}${st?' · near '+st:''}`;}
function copySpot(x,z,yaw){const t=spotText(x,z,yaw);SPOTLIST.push(t);try{localStorage.setItem(SPOTS_K,JSON.stringify(SPOTLIST));}catch(e){}
  navigator.clipboard?.writeText(t).catch(()=>{});toast(`<b>spot ${SPOTLIST.length} copied</b><br><span style="font-size:13px;opacity:.8">${t}</span><br><span style="font-size:13px">paste it to Claude and say what goes there</span>`,6000);}
function copyAllSpots(){const t=SPOTLIST.join('\n');navigator.clipboard?.writeText(t).catch(()=>{});toast(SPOTLIST.length?`all ${SPOTLIST.length} spots copied`:'no spots yet: press Y where you stand',4000);}
let toastT=null;function toast(html,ms=3500){if(!String(html).trim())return;const el=$('toast');el.innerHTML=html;el.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>el.style.opacity=0,ms);}
function closeAll(){if(ui.custom)toggleCustom();if(ui.map)toggleMap();if(ui.metro)closeMetro();}

// ---------------------------------------------------------------- customization UI
const COATS=[['Red Fawn','#b8612e'],['Light Brown','#c98f5a'],['Fawn','#d9a86c'],['Chocolate','#6b3e26'],['Blue','#6d7584'],['Black','#1e1d22'],['Cream','#e8d4b0'],['Seal','#3a2a22']];
function buildCustomUI(){
  const c=A.custom;const el=$('custom');
  el.innerHTML=`<h2>${c.name||'Miko'}</h2><div class="sub vt">— customize —</div>
  <label class="vt">NAME</label><input id="c_name" maxlength="14" value="${c.name}">
  <label class="vt">COAT</label><div class="sw" id="c_coat">${COATS.map(([n,h])=>`<button title="${n}" data-v="${h}" style="background:${h}" class="${c.coat===h?'on':''}"></button>`).join('')}<input type="color" id="c_coatc" value="${c.coat}"></div>
  <label class="vt">WHITE MARKINGS</label><div class="tg">${[['chest','chest'],['socks','socks'],['blaze','blaze'],['tailtip','tail tip']].map(([k,n])=>`<button data-k="${k}" class="${c[k]?'on':''}">${n}</button>`).join('')}</div>
  <label class="vt">OUTFIT</label><div class="tg" id="c_outfit">${[['none','none'],['sweater','knit sweater'],['raincoat','raincoat'],['led','LED jacket'],['bandana','bandana']].map(([k,n])=>`<button data-v="${k}" class="${c.outfit===k?'on':''}">${n}</button>`).join('')}</div>
  <div class="row"><span class="vt">colour</span><input type="color" id="c_outc" value="${c.outfitColor}"></div>
  <label class="vt">HAT</label><div class="tg" id="c_hat">${[['none','none'],['tuque','tuque'],['beret','beret']].map(([k,n])=>`<button data-v="${k}" class="${c.hat===k?'on':''}">${n}</button>`).join('')}</div>
  <div class="row"><span class="vt">colour</span><input type="color" id="c_hatc" value="${c.hatColor}"></div>
  <label class="vt">COLLAR</label><div class="row"><input type="color" id="c_col" value="${c.collar}"><button id="c_glow" class="${c.collarGlow?'on':''}">LED glow</button></div>
  <div class="row"><button id="c_reset">reset</button><button id="c_done" class="primary">let's go ▸</button></div>`;
  const upd=()=>{A.applyCustom(A.custom);el.querySelector('h2').textContent=A.custom.name||'Miko';updateCount();};
  el.querySelector('#c_name').oninput=e=>{A.custom.name=e.target.value||'Miko';upd();};
  el.querySelectorAll('#c_coat button').forEach(b=>b.onclick=()=>{A.custom.coat=b.dataset.v;el.querySelector('#c_coatc').value=b.dataset.v;el.querySelectorAll('#c_coat button').forEach(x=>x.classList.toggle('on',x===b));upd();});
  el.querySelector('#c_coatc').oninput=e=>{A.custom.coat=e.target.value;upd();};
  el.querySelectorAll('.tg button[data-k]').forEach(b=>b.onclick=()=>{A.custom[b.dataset.k]=!A.custom[b.dataset.k];b.classList.toggle('on',A.custom[b.dataset.k]);upd();});
  for(const [id,key] of [['c_outfit','outfit'],['c_hat','hat']])el.querySelectorAll(`#${id} button`).forEach(b=>b.onclick=()=>{A.custom[key]=b.dataset.v;el.querySelectorAll(`#${id} button`).forEach(x=>x.classList.toggle('on',x===b));upd();});
  el.querySelector('#c_outc').oninput=e=>{A.custom.outfitColor=e.target.value;upd();};el.querySelector('#c_hatc').oninput=e=>{A.custom.hatColor=e.target.value;upd();};el.querySelector('#c_col').oninput=e=>{A.custom.collar=e.target.value;upd();};
  el.querySelector('#c_glow').onclick=e=>{A.custom.collarGlow=!A.custom.collarGlow;e.target.classList.toggle('on',A.custom.collarGlow);upd();};
  el.querySelector('#c_reset').onclick=()=>{Object.assign(A.custom,A.CUSTOM_DEFAULT);upd();buildCustomUI();};
  el.querySelector('#c_done').onclick=()=>toggleCustom();
}
function toggleCustom(){ui.custom=!ui.custom;if(ui.custom){if(ui.map)toggleMap();buildCustomUI();unlock();}$('custom').classList.toggle('open',ui.custom);}

await brk('input, customization');
// ---------------------------------------------------------------- map
const mapC=$('mapc'),mapO=$('mapo');let mapBuilt=false;
function buildMap(){const MW=Wm.MW,MH=Wm.MH,MASK=Wm.MASK;mapFit();mapC.width=MW;mapC.height=MH;mapO.width=MW;mapO.height=MH;const g=mapC.getContext('2d'),img=g.createImageData(MW,MH),d=img.data;
  /* ink on paper (2026-12-01, e-ink): the page for the ground, roads left white, lawns and the river a grey wash, buildings a mid grey pressed in with an inked edge */
  const COL={0:[232,227,216],1:[247,244,237],2:[223,218,206],3:[193,198,201],4:[212,212,197],5:[184,178,168],6:[214,207,194],7:[228,223,212],8:[203,204,188],9:[222,212,190]},EDGE=[74,69,62];
  for(let k=0;k<MASK.length;k++){const m=MASK[k];let c=COL[m]||COL[0];if(m===5){const x=k%MW;if((x>0&&MASK[k-1]!==5)||(x<MW-1&&MASK[k+1]!==5)||(k>=MW&&MASK[k-MW]!==5)||(k+MW<MASK.length&&MASK[k+MW]!==5))c=EDGE;}const o=k*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255;}g.putImageData(img,0,0);mapBuilt=true;
  MA.buildPaper(mapC);/* (meanwhile the flat page above; the hand-painted one, mapart.js, comes from a worker in a second or so) */}
/* the map's frame fits the town, or (at home) the flat's plan */
let mapIn=false;const mapIC=document.createElement('canvas');mapIC.id='mapin';$('mapzoom').appendChild(mapIC);
{const st=document.createElement('style');st.textContent='#mapin{display:none}#map.inplan #mapc,#map.inplan #mapo,#map.inplan #maps{display:none!important}#map.inplan #mapin{display:block}#map.inplan #mapwrap{background:#e4dfd3}';document.head.appendChild(st);}
function mapFit(asp){asp=asp||Wm.MW/Wm.MH;const w=$('mapwrap');w.style.aspectRatio=String(asp);w.style.width=`min(calc(94vw - var(--mkcw,0px)),calc(82vh*${asp.toFixed(3)}))`;}
/* the paper map (2026-12-12, mapart.js): the washes stay in the zoomed frame; the ink and the live marks are drawn at the screen's own size over it, so lines and icons stay crisp at any zoom */
const mapK=document.createElement('canvas');mapK.id='mapk';$('mapwrap').insertBefore(mapK,$('mapzbtn'));$('mapwrap').insertBefore(mapO,$('mapzbtn'));
function mapView(){const w=$('mapwrap');return {W:w.clientWidth,H:w.clientHeight,z:MZD.z,x:MZD.x,y:MZD.y,dpr:Math.min(2,devicePixelRatio||1)};}
let inkSeed=-1;
function drawMapOverlay(){const V=mapView();if(!V.W)return;const sd=MA.boil();if(MA.DIRTY.ink||sd!==inkSeed){inkSeed=sd;MA.drawInk(mapK,V);}
  const rt=S.indoor?null:NV.routeAhead(),o=NV.NAV.obj,w=NV.NAV.wp,P=MA.viewP(V);let cur=null;if(NAVC.on&&!NAVC.inside)cur=P(NAVC.a,NAVC.b);
  const at=t=>t&&(t.indoor&&Wm.APT.door?{x:Wm.APT.door[0],z:Wm.APT.door[1],label:t.label}:t);const pop=NV.NAV.pop&&!NV.NAV.pop.indoor?NV.NAV.pop:null;
  MA.drawLive(mapO,V,{dog:{x:A.dog.pos.x,z:A.dog.pos.z,yaw:A.dog.yaw},home:Wm.APT.door||null,orbs:A.orbs,route:rt,wp:at(w),obj:at(o),pop,cursor:cur,T:performance.now()/1000});if(S.questMap)S.questMap(P,V);/* (2026-12-13, the owner: quests) clickable quest marks, quests.js */}
/* home on the maps (2026-12-06, the owner: "a permanent marker on the map saying (home)"): a small inked house, the word under it */
function homeMark(g,x,y,s,word){g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.lineWidth=2.4;g.strokeStyle='rgba(239,235,226,.95)';g.fillStyle='#9b3b2a';
  const house=()=>{g.beginPath();g.moveTo(-8,7);g.lineTo(-8,-2);g.lineTo(0,-9.5);g.lineTo(8,-2);g.lineTo(8,7);g.closePath();};g.lineWidth=4.5;house();g.stroke();g.lineWidth=1.6;g.strokeStyle='#1f1d1a';house();g.fill();g.stroke();g.fillStyle='#efebe2';g.fillRect(-2.2,1,4.4,6);
  if(word){g.font='italic 600 13px Literata, Georgia, serif';g.textAlign='center';g.textBaseline='top';g.lineWidth=3.5;g.strokeStyle='rgba(239,235,226,.92)';g.strokeText('Home',0,10);g.fillStyle='#1f1d1a';g.fillText('Home',0,10);}g.restore();}
/* the route, the objective and the waypoint (and the keyboard cursor) on a map; P: world → that map's pixels, u: its pixels per metre-ish */
function navMapLayer(g,P,u,route,inside){const zs=Math.sqrt(MZ.z),T=performance.now()/1000;const s=inside?u:1;
  if(route)MA.drawRoute(g,route.map(([x,z])=>P(x,z)),(inside?0.07*u:7)/zs,T,NV.NAV.wp?MA.ACC:MA.INK);
  const o=NV.NAV.obj,w=NV.NAV.wp;
  for(const [t,k] of [[o,'obj'],[w,'wp']]){if(!t||!!t.indoor!==!!inside&&inside)continue;let x=t.x,z=t.z;if(!inside&&t.indoor&&Wm.APT.door)[x,z]=Wm.APT.door;const [px,pz]=P(x,z);const ds=(inside?0.13*u:11)/zs;if(k==='wp')MA.drawPin(g,px,pz,ds,T);else MA.drawObj(g,px,pz,ds,T);
    if(k==='obj'&&t.label){g.save();g.font=`italic 500 ${Math.round((inside?0.2*u:26)/zs)}px Literata, Georgia, serif`;g.textAlign='left';g.textBaseline='middle';g.lineWidth=(inside?0.05*u:5)/zs;g.strokeStyle='rgba(239,235,226,.92)';const tx=px+(inside?0.24*u:20)/zs;g.strokeText(t.label,tx,pz);g.fillStyle='#1f1d1a';g.fillText(t.label,tx,pz);g.restore();}}
  if(NAVC.on&&!!NAVC.inside===!!inside){const q=NAVC.inside?NV.flatXZ(NAVC.a,NAVC.b):{x:NAVC.a,z:NAVC.b},[cx,cz]=P(q.x,q.z);const r=(inside?0.22*u:18)/zs;g.save();g.strokeStyle='rgba(8,10,20,.9)';g.lineWidth=r*0.42;
    const cross=()=>{g.beginPath();g.arc(cx,cz,r,0,TAU);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(cx+a*r*0.55,cz+b*r*0.55);g.lineTo(cx+a*r*1.6,cz+b*r*1.6);}g.stroke();};cross();g.strokeStyle='#f7f2e6';g.lineWidth=r*0.18;cross();g.restore();}}
/* the map at home: the flat's plan, Miko's arrow, the route and the dots */
function drawMapIndoor(){const B=NV.planReady()&&NV.planBig();if(!B)return;if(mapIC.width!==B.width||mapIC.height!==B.height){mapIC.width=B.width;mapIC.height=B.height;}const g=mapIC.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(B,0,0);
  const L=NV.PLAN,u=B.width/(L.PU1-L.PU0),P=(x,z)=>{const [a,b]=NV.flatUV(x,z);return [(a-L.PU0)*u,(b-L.PV0)*u];};
  navMapLayer(g,P,u,S.indoor?NV.routeAhead():null,true);
  if(S.indoor){const [dx,dz]=P(A.dog.pos.x,A.dog.pos.z),fx=Math.sin(A.dog.yaw),fz=Math.cos(A.dog.yaw),[c,s]=[Math.cos(Wm.APT.entryYaw||0),Math.sin(Wm.APT.entryYaw||0)],lu=fx*c-fz*s,lv=fx*s+fz*c;
    MA.pawArrow(g,dx,dz,Math.atan2(lu,-lv),0.24*u);}
  {/* north, in the corner: the plan is drawn the flat's way up */const [c,s]=[Math.cos(Wm.APT.entryYaw||0),Math.sin(Wm.APT.entryYaw||0)],nu=s,nv=-c,x=B.width-0.55*u,y=0.55*u,r=0.28*u;g.save();g.translate(x,y);g.rotate(Math.atan2(nu,-nv));g.fillStyle='rgba(31,29,26,.8)';g.beginPath();g.moveTo(0,-r);g.lineTo(r*0.45,r*0.3);g.lineTo(-r*0.45,r*0.3);g.closePath();g.fill();g.rotate(-Math.atan2(nu,-nv));g.font=`600 ${Math.round(r*0.8)}px Josefin Sans, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('N',0,r*1.35);g.restore();}}

/* the mini map (top right): the town map's own picture, turned so the way the camera looks is up, Miko's arrow in the middle, the
   places as small lights, the route and the dots (held on the rim with an arrow when off it); at home the flat's plan the same way.
   The map pictures are cached canvases: per frame only the drawImage and the few live marks; redrawn every other frame */
const MM={c:$('minimap'),g:null,px:0,R:120,RI:6.5,f:0,fr:0},_mmv=new V3();
try{document.fonts.ready.then(()=>MM.fr++);document.fonts.addEventListener('loadingdone',()=>MM.fr++);}catch(e){}/* (a letter's own font may come in after its first stamp: drawn again) */
function drawMiniMap(){const c=MM.c;if(!c)return;const inn=!!S.indoor;const on=started&&!S.cine&&!ui.map&&(!inn||NV.planReady());c.classList.toggle('on',on);if(!on||window.__hudRest&&window.__hudRest.mm||(++MM.f&1))return;/* (resting: nothing to draw) */
  const cwT=performance.now();if(!MM.cw||cwT>MM.cwT){MM.cw=c.clientWidth;MM.cwT=cwT+1000;}/* (its size asked once a second: asking makes the browser lay the page out) */const px=Math.round(MM.cw*(devicePixelRatio||1));if(!px)return;if(px!==MM.px){MM.px=c.width=c.height=px;MM.g=c.getContext('2d');}if(!mapBuilt)buildMap();
  const g=MM.g,r=px/2,R=inn?MM.RI:MM.R,k=r/R,wx=A.dog.pos.x,wz=A.dog.pos.z,T=performance.now()/1000;camera.getWorldDirection(_mmv);const th=-PI/2-Math.atan2(_mmv.z,_mmv.x),s1=(px/148)/k,cs=Math.cos(th),sn=Math.sin(th),u=px/148;
  const scr=(x,z)=>{const ox=(x-wx)*k,oz=(z-wz)*k;return [r+cs*ox-sn*oz,r+sn*ox+cs*oz];};
  /* the page, heading-up (the way she walks is up), clipped to a hand-drawn round */
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,px,px);g.save();const sd=MA.boil(),rim=a=>r*(0.965+0.025*Math.sin(a*3+sd*2.1)+0.012*Math.sin(a*7+sd*4.3));
  g.beginPath();for(let i=0;i<=48;i++){const a=i/48*TAU,rr=rim(a);i?g.lineTo(r+Math.cos(a)*rr,r+Math.sin(a)*rr):g.moveTo(r+Math.cos(a)*rr,r+Math.sin(a)*rr);}g.closePath();g.clip();g.fillStyle=MA.PAPER;g.fillRect(0,0,px,px);
  g.save();g.translate(r,r);g.rotate(th);g.scale(k,k);g.translate(-wx,-wz);g.imageSmoothingEnabled=true;
  if(inn){const L=NV.PLAN,ca=Math.cos(Wm.APT.entryYaw||0),sa=Math.sin(Wm.APT.entryYaw||0);g.save();g.transform(ca,-sa,sa,ca,Wm.APT.ox,Wm.APT.oz);g.translate(L.PU0,L.PV0);g.scale(1/L.PX,1/L.PX);g.drawImage(L.c,0,0);g.restore();}
  else{const pg=MA.miniPage()||mapC,H=MM.R+22;if(!MM.tc){MM.tc=document.createElement('canvas');MM.tc.width=MM.tc.height=H*2;MM.tg=MM.tc.getContext('2d');}/* (2026-12-25, the owner: "minimum 60fps") the piece round Miko kept apart, one to one; the whole town's picture is only read again when she has gone 20 m */
    if(pg!==MM.tp||Math.hypot(wx-MM.tx,wz-MM.tz)>20||T-MM.tt>5){MM.tp=pg;MM.tx=Math.round(wx);MM.tz=Math.round(wz);MM.tt=T;MM.tg.clearRect(0,0,H*2,H*2);MM.tg.drawImage(pg,-(MM.tx-H-Wm.X0),-(MM.tz-H-Wm.Z0));}
    g.drawImage(MM.tc,MM.tx-H,MM.tz-H);}
  g.restore();
  if(!inn){for(const p of carnetList()){if(!p.found)continue;const [x,y]=scr(p.x,p.z);if(Math.hypot(x-r,y-r)<r*0.8)MA.placeIcon(g,p.id,x,y,7.5*u,true,sd);}}
  const rt=NV.routeAhead();if(rt)MA.drawRoute(g,rt.map(([x,z])=>scr(x,z)),(inn?3.4:3.6)*u,T,NV.NAV.wp?MA.ACC:MA.INK);
  if(!inn&&Wm.APT.door){const [hx,hy]=scr(Wm.APT.door[0],Wm.APT.door[1]),dd=Math.hypot(hx-r,hy-r),rm=r*0.8,q=dd>rm?rm/dd:1;const hw=q===1?'Home':'';MA.stamp(g,'home'+hw+sd+'|'+px+MM.fr,r+(hx-r)*q,r+(hy-r)*q,30*u,G2=>MA.homeIcon(G2,0,0,8*u,hw,sd));}/* (home: on the map, or held on its rim) */
  if(inn){g.save();g.font=`600 ${Math.max(9,Math.round(px*0.055))}px Inter, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(43,38,34,.45)';
    for(const [n,uu,vv] of NV.planRooms()){const p=NV.flatXZ(uu,vv),[x,y]=scr(p.x,p.z);if(Math.hypot(x-r,y-r)<r*0.74)g.fillText(n.toUpperCase(),x,y);}g.restore();}
  /* the pin and the objective: where they are, or held on the rim pointing the way; the one just reached pops away */
  const pp=NV.NAV.pop;if(pp&&!!pp.indoor===inn){const kk=(T-pp.t)/0.5;if(kk<1){const [x,y]=scr(pp.x,pp.z);if(Math.hypot(x-r,y-r)<r*0.84)MA.drawPin(g,x,y,7*u,T,kk);}}
  const rimA=[];/* (where pins sit near the rim: the N keeps clear of them) */
  for(const [t,kd] of [[NV.NAV.obj,'obj'],[NV.NAV.wp,'wp']]){if(!t)continue;let x=t.x,z=t.z;if(!inn&&t.indoor&&Wm.APT.door)[x,z]=Wm.APT.door;
    const [sx,sy]=scr(x,z),dd=Math.hypot(sx-r,sy-r),rm=r*0.8,rd=6.5*u;if(dd>r*0.55)rimA.push(Math.atan2(sy-r,sx-r));if(dd<rm&&!(inn&&!t.indoor)){if(kd==='wp')MA.drawPin(g,sx,sy,rd,T);else MA.drawObj(g,sx,sy,rd*0.8,T);}else MA.drawEdge(g,r,r,rm-rd*0.4,Math.atan2(sy-r,sx-r),rd,T,kd==='wp');}
  if(!inn&&S.questMini)S.questMini(g,scr,r,u,T);/* (2026-12-13, the owner: quests) quest marks by type colour, quests.js */
  /* north: a small N riding the rim */
  {let na=th-PI/2;for(const ea of rimA){const d=angDiff(na,ea);if(Math.abs(d)<0.42)na=ea-Math.sign(d||1)*0.42;}MA.northMark(g,r+Math.cos(na)*r*0.8,r+Math.sin(na)*r*0.8,px*0.075,na);}/* (2026-12-14, the owner: the mini map's labels in ink: a drawn N with a tiny arrow, no disc) */
  MA.pawArrow(g,r,r,th-A.dog.yaw+PI,6.2*u);/* Miko, in the middle */
  if(rt&&NV.NAV.wp)MA.turnHint(g,r,r*1.62,MA.nextTurn(rt),9*u);/* the next turn, at the foot */
  g.restore();
  g.strokeStyle='rgba(43,38,34,.88)';g.lineWidth=Math.max(1.2,1.5*u);g.lineJoin='round';g.beginPath();for(let i=0;i<=48;i++){const a=i/48*TAU,rr=rim(a)-g.lineWidth/2;i?g.lineTo(r+Math.cos(a)*rr,r+Math.sin(a)*rr):g.moveTo(r+Math.cos(a)*rr,r+Math.sin(a)*rr);}g.stroke();/* (the rim in ink, by hand) */}
let soundMapOn=false;
function drawSoundMap(){const sc=$('maps');if(!soundMapOn){sc.style.display='none';$('maplegend').style.display='none';return;}
  const cv=soundMapCanvas(Wm.MW,Wm.MH,Wm.X0,Wm.Z0,()=>{if(soundMapOn)drawSoundMap();});sc.style.display='block';const lg=$('maplegend');lg.style.display='block';
  if(!cv){lg.innerHTML='mapping the sounds…';return;}sc.width=cv.width;sc.height=cv.height;sc.getContext('2d').drawImage(cv,0,0);
  lg.innerHTML=Object.entries(BED_INFO).filter(([k])=>k!=='city'&&k!=='underpass').map(([k,v])=>`<span><i style="background:${v.col}"></i>${v.label}</span>`).join('');}
function toggleSoundMap(){soundMapOn=!soundMapOn;drawSoundMap();}
function toggleMap(){ui.map=!ui.map;if(ui.map){if(specsOpen())toggleSpecs(false);if(radioOpen())toggleRadio(false);/* (one page at a time) */$('maptitle').textContent='';if(!mapBuilt)buildMap();mapIn=!!S.indoor&&NV.planReady();$('map').classList.toggle('inplan',mapIn);
    if(mapIn){const B=NV.planBig();mapFit(B.width/B.height);}else mapFit();NAVC.on=false;NAVC.inside=mapIn;
    drawMapOverlay();if(mapIn)drawMapIndoor();drawSoundMap();unlock();if(ui.custom)toggleCustom();MAPT.t0=performance.now();MAPT.li=false;}
  else relock();/* (2026-12-13, the owner: learn-by-doing tips) M again: the mouse back to looking round */
  $('map').classList.toggle('open',ui.map);try{muffle(ui.map);setRadioDuck(ui.map?0.3:1);}catch(_){}/* the town muffled and low while the map holds it still, as at a painting (2026-12-06, the owner) */if(ui.map)requestAnimationFrame(()=>{mzMiko(2.5);mzSnap();});$('maphelp').textContent=S.dev?'Enter or click: waypoint · alt-click: teleport · shift-click: copy a spot · B: sound map':(Q.touch?'Tap waypoint':'Click waypoint');if(ui.map)paintCarnet();}
/* the keyboard's cursor on the map: the arrows move it, Enter sets the waypoint there (or takes it off); a, b: world x, z (at home the flat's u, v) */
const NAVC={on:false,inside:false,a:0,b:0};
function navCursorStart(){NAVC.inside=mapIn;const w=NV.NAV.wp;const x=w&&!!w.indoor===mapIn?w.x:A.dog.pos.x,z=w&&!!w.indoor===mapIn?w.z:A.dog.pos.z;if(mapIn)[NAVC.a,NAVC.b]=NV.flatUV(x,z);else{NAVC.a=x;NAVC.b=z;}NAVC.on=true;}
function navCursorTick(dt){let ix=0,iy=0;if(keys.ArrowLeft)ix--;if(keys.ArrowRight)ix++;if(keys.ArrowUp)iy--;if(keys.ArrowDown)iy++;if(!ix&&!iy){NAVC.hold=0;return;}if(!NAVC.on)navCursorStart();NAVC.hold=(NAVC.hold||0)+dt;
  const w=$('mapwrap'),W=w.clientWidth,H=w.clientHeight,L=NV.PLAN,AW=mapIn?L.PU1-L.PU0:Wm.MW,AH=mapIn?L.PV1-L.PV0:Wm.MH,A0=mapIn?L.PU0:Wm.X0,B0=mapIn?L.PV0:Wm.Z0,ppm=W*MZ.z/AW,sp=(110+260*Math.min(1,NAVC.hold/0.7))/ppm;/* (slow first, for a fine nudge) */
  NAVC.a=clamp(NAVC.a+ix*sp*dt,A0,A0+AW);NAVC.b=clamp(NAVC.b+iy*sp*dt,B0,B0+AH);
  const cx=(NAVC.a-A0)/AW*W*MZ.z+MZ.x,cy=(NAVC.b-B0)/AH*H*MZ.z+MZ.y,m=Math.min(60,W*0.15);if(cx<m)MZ.x+=m-cx;else if(cx>W-m)MZ.x-=cx-(W-m);if(cy<m)MZ.y+=m-cy;else if(cy>H-m)MZ.y-=cy-(H-m);mzApply();
  if((frame&1)===0){if(mapIn)drawMapIndoor();else drawMapOverlay();}}
function navCursorSet(){if(!NAVC.on){navCursorStart();}else{let x=NAVC.a,z=NAVC.b;if(NAVC.inside){const p=NV.flatXZ(NAVC.a,NAVC.b);x=p.x;z=p.z;}const on=NV.toggleWaypointAt(x,z,NAVC.inside,NAVC.inside?0.4:12/Math.sqrt(MZ.z));try{if(on)sfx('clink');}catch(e){}}
  if(mapIn)drawMapIndoor();else drawMapOverlay();}
/* the carnet beside the map: what's been found, and what's still whispered about; a row takes the map there */
function paintCarnet(){const el=$('mapcarnet');if(!el)return;const L=carnetList(),pr=exploreProgress();
  el.innerHTML=`<h3>Carnet</h3><ol>${L.map((p,i)=>`<li class="${p.found?'on':''}" data-i="${i}">${p.found?`<b>${p.name}</b>`:`<span>${p.teaser}</span>`}</li>`).join('')}</ol>`;
  el.querySelectorAll('li').forEach(li=>li.addEventListener('click',()=>{const p=L[+li.dataset.i];mzWorld(p.x,p.z,Math.max(MZ.z,3));MAPT.li=true;TIP.learn('carnet-locates');/* (2026-12-13, the owner: learn-by-doing tips) */}));}
// zoom & pan: scroll wheel zooms toward the cursor, drag moves, + / − / 0 keys and the buttons too
const MZ={z:1,x:0,y:0,drag:null,moved:0},MZD={z:1,x:0,y:0};/* MZ: where the view is going; MZD: where it is drawn, easing after it (2026-12-12: zoom and pan smooth) */
function mzApply(){const w=$('mapwrap'),W=w.clientWidth,H=w.clientHeight;MZ.z=Math.max(1,Math.min(7,MZ.z));MZ.x=Math.min(0,Math.max(W-W*MZ.z,MZ.x));MZ.y=Math.min(0,Math.max(H-H*MZ.z,MZ.y));if(MZ.drag)mzSnap();}
function mzSnap(){MZD.z=MZ.z;MZD.x=MZ.x;MZD.y=MZ.y;mzShow();}
function mzShow(){$('mapzoom').style.transform=`translate(${MZD.x}px,${MZD.y}px) scale(${MZD.z})`;MA.DIRTY.ink=true;}
function mzStep(dt){const d=Math.abs(MZD.z-MZ.z)+Math.abs(MZD.x-MZ.x)+Math.abs(MZD.y-MZ.y);if(d<0.01)return false;if(d<0.4){mzSnap();return true;}const f=1-Math.exp(-dt*16),lz=Math.log(MZD.z)+(Math.log(MZ.z)-Math.log(MZD.z))*f,nz=Math.exp(lz),t=(nz-MZD.z)/(MZ.z-MZD.z||1);
  MZD.x+=(MZ.x-MZD.x)*(Math.abs(MZ.z-MZD.z)>1e-4?t:f);MZD.y+=(MZ.y-MZD.y)*(Math.abs(MZ.z-MZD.z)>1e-4?t:f);MZD.z=nz;mzShow();return true;}
/* the map open: the view eases, the ink redrawn when it moved or boils, the live marks every other frame */
function mapTick(dt){mapTips();const mv=mzStep(dt);if(mapIn){if(mv||frame%10===0)drawMapIndoor();return;}if(mv||(frame&1)===0||MA.DIRTY.ink)drawMapOverlay();}
function mzAt(f,cx,cy){const nz=Math.max(1,Math.min(7,MZ.z*f));MZ.x=cx-(cx-MZ.x)*nz/MZ.z;MZ.y=cy-(cy-MZ.y)*nz/MZ.z;MZ.z=nz;mzApply();}
function mzMid(f){const w=$('mapwrap');mzAt(f,w.clientWidth/2,w.clientHeight/2);}
function mzWorld(x,y,z){const w=$('mapwrap'),W=w.clientWidth,H=w.clientHeight;if(z)MZ.z=z;const px=(x-Wm.X0)/Wm.MW*W,pz=(y-Wm.Z0)/Wm.MH*H;MZ.x=W/2-px*MZ.z;MZ.y=H/2-pz*MZ.z;mzApply();}
function mzMiko(z){if(mapIn){MZ.z=1;MZ.x=MZ.y=0;mzApply();return;}const w=$('mapwrap'),W=w.clientWidth,H=w.clientHeight;if(z)MZ.z=z;const px=(A.dog.pos.x-Wm.X0)/Wm.MW*W,pz=(A.dog.pos.z-Wm.Z0)/Wm.MH*H;MZ.x=W/2-px*MZ.z;MZ.y=H/2-pz*MZ.z;mzApply();}
$('mapwrap').addEventListener('wheel',e=>{e.preventDefault();const r=$('mapwrap').getBoundingClientRect();mzAt(Math.exp(-e.deltaY*0.0015),e.clientX-r.left,e.clientY-r.top);},{passive:false});
$('mapwrap').addEventListener('pointerdown',e=>{if(e.target.closest('#mapzbtn'))return;MZ.drag=[e.clientX,e.clientY,MZ.x,MZ.y];MZ.moved=0;$('mapwrap').classList.add('drag');});
addEventListener('pointermove',e=>{if(!MZ.drag)return;MZ.moved=Math.max(MZ.moved,Math.hypot(e.clientX-MZ.drag[0],e.clientY-MZ.drag[1]));MZ.x=MZ.drag[2]+e.clientX-MZ.drag[0];MZ.y=MZ.drag[3]+e.clientY-MZ.drag[1];mzApply();});
addEventListener('pointerup',()=>{MZ.drag=null;$('mapwrap').classList.remove('drag');});
$('mapwrap').addEventListener('dblclick',e=>{const r=$('mapwrap').getBoundingClientRect();mzAt(2,e.clientX-r.left,e.clientY-r.top);});
document.querySelectorAll('#mapzbtn button').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const z=b.dataset.z;if(z==='in')mzMid(1.6);else if(z==='out')mzMid(1/1.6);else mzMiko(Math.max(MZ.z,2.5));}));
$('mapwrap').addEventListener('click',e=>{if(e.target.closest('#mapzbtn')||MZ.moved>5)return;
  if(mapIn){/* at home: a waypoint in the flat */const r=mapIC.getBoundingClientRect(),L=NV.PLAN;const u=L.PU0+(e.clientX-r.left)/r.width*(L.PU1-L.PU0),v=L.PV0+(e.clientY-r.top)/r.height*(L.PV1-L.PV0),p=NV.flatXZ(u,v);
    const on=NV.toggleWaypointAt(p.x,p.z,true,0.45);NAVC.on=false;try{if(on)sfx('clink');}catch(_){}drawMapIndoor();return;}
  const r=mapC.getBoundingClientRect();const x=Wm.X0+(e.clientX-r.left)/r.width*Wm.MW,z=Wm.Z0+(e.clientY-r.top)/r.height*Wm.MH;
  if(e.shiftKey){copySpot(x,z);return;}if(S.dev&&e.altKey){teleport(x,z);drawMapOverlay();return;}/* (dev: alt-click teleports) */
  const wr=$('mapwrap').getBoundingClientRect(),V=mapView(),pl=MA.placeAt(V,e.clientX-wr.left,e.clientY-wr.top),near=20*Wm.MW/r.width,w=NV.NAV.wp;
  let on;if(w&&!w.indoor&&Math.hypot(w.x-x,w.z-z)<near){NV.clearWaypoint();on=false;}/* (the pin itself: off) */else if(pl)on=NV.toggleWaypointAt(pl.x,pl.z,false,1,pl.found?pl.name:'');/* (a place's icon: to it, its name on the pin) */else on=NV.toggleWaypointAt(x,z,false,near);
  NAVC.on=false;try{if(on)sfx('clink');}catch(_){}drawMapOverlay();});
function teleport(x,z){for(let r=0;r<60;r+=1){const a=r*2.4;const px=x+Math.cos(a)*r*0.5,pz=z+Math.sin(a)*r*0.5;const c=maskAt(px,pz);if(c!==M.WATER&&c!==M.TRENCH&&c!==M.BLD&&!Wm.holeAt(px,pz)&&!solidAt(px,pz,heightAt(px,pz)+0.3,0.2)){A.dog.pos.set(px,heightAt(px,pz)+0.5,pz);A.dog.vy=0;camInit=false;if(S.fly){fly.pos.set(px,heightAt(px,pz)+40,pz+40);}return;}}}

/* Stuck (2026-12-06, the owner: "a stuck button, that makes you teleport to the main street you're on, if you're stuck inside a wall"): out of
   the flat to just inside its door; in town to the sidewalk of the nearest real street (a named road with traffic first, any street after), on
   her side of it, the first clear spot there; never while the opening or a ride holds her */
function unstick(){if(!started||S.waking||S.cine||A.dog.ride)return false;const p=A.dog.pos;A.dog.mv=null;A.dog.vy=0;S.auto=null;
  if(S.indoor){const E=Wm.APT.entry;if(!E)return false;S.mikoFly=false;p.set(E[0],Wm.APT.fy+0.05,E[1]);A.dog.yaw=Wm.APT.entryYaw??A.dog.yaw;camInit=false;return true;}
  if(S.fly||S.mikoFly)return false;
  const g=nearestSeg(p.x,p.z,r=>r.veh&&!!r.n&&r.k!=='service'&&r.k!=='crossing')||nearestSeg(p.x,p.z,r=>r.k!=='crossing');if(!g){teleport(p.x,p.z);return true;}
  const u=clamp((p.x-g.ax)*g.tx+(p.z-g.az)*g.tz,0,g.l),qx=g.ax+g.tx*u,qz=g.az+g.tz*u;let nx=-g.tz,nz=g.tx;if((p.x-qx)*nx+(p.z-qz)*nz<0){nx=-nx;nz=-nz;}
  const off=g.r.veh?(g.r.w||8)/2+1.4:0;teleport(qx+nx*off,qz+nz*off);A.dog.yaw=Math.atan2(g.tx,g.tz);return true;}
window.__mikoUnstick=()=>{const r=unstick();if(r)TIP.learn('stuck');return r;};/* (2026-12-13, the owner: learn-by-doing tips) */
// ---------------------------------------------------------------- métro
let nearStation=null;
function openMetro(){ui.metro=true;unlock();const el=$('metro');const cur=nearStation;
  el.innerHTML=`<div class="mh"><b>Métro</b></div><div class="line">${STATIONS.map((s,i)=>`<div class="st ${s===cur?'cur':''}" data-i="${i}"><i></i><span>${en(s.name)}</span></div>`).join('')}</div><div class="vt mf"><kbd>ESC</kbd></div>`;
  el.classList.add('open');el.querySelectorAll('.st').forEach(d=>d.onclick=()=>{const s=STATIONS[+d.dataset.i];if(s!==cur)ride(s);});}
function closeMetro(){ui.metro=false;$('metro').classList.remove('open');relock();}
function ride(s){closeMetro();sfx('mr73');relock();TIP.learn('metro-far-pin');/* (2026-12-13, the owner: learn-by-doing tips) */const f=$('ride');f.classList.add('on');$('ridename').textContent=en(s.name);compMat.uniforms.fade.value=0.2;
  setTimeout(()=>{A.dog.pos.set(s.x,s.y+0.3,s.z);A.dog.vy=0;camInit=false;},1800);setTimeout(()=>{f.classList.remove('on');toast(en(s.name),3000);},3300);}

/* (2026-12-13, the owner: learn-by-doing tips) the tips that watch the walk and the map: pushing into something and not moving, a pin far off with the Métro right
   here, the end of a route to a '?' (which sits up to 30 m off the real spot), and the map open a while with nothing clicked */
const MAPT={t0:0,li:false},TF={stT:0,stX:0,stZ:0};
function tipFrame(dt,il){const p=A.dog.pos,out=!S.indoor&&!S.fly&&!S.mikoFly,w=NV.NAV.wp;
  if(il>0.3&&out&&!A.dog.ride&&!A.dog.mv&&!A.dog.sitReq&&!S.cine&&!S.auto&&!anyUI()&&!taxi&&!limboT){if(TF.stT===0){TF.stX=p.x;TF.stZ=p.z;}TF.stT+=dt;
    if(TF.stT>4){if(Math.hypot(p.x-TF.stX,p.z-TF.stZ)<0.3)TIP.tip('stuck','Stuck? {esc}, then Get unstuck',{ttl:6});TF.stT=0;}}else TF.stT=0;
  if(frame%20===0&&out&&nearStation&&!ui.metro&&w&&!w.indoor){const d=Math.hypot(w.x-p.x,w.z-p.z);if(d>500&&STATIONS.some(s=>s!==nearStation&&Math.hypot(s.x-w.x,s.z-w.z)<d/2))TIP.tip('metro-far-pin','Long way? {metro} hops the Métro',{touch:'Long way? Take the Métro from here',ttl:6,ok:()=>!!nearStation});}
  if(frame%30===0&&out&&w&&!w.indoor&&Math.hypot(w.x-p.x,w.z-p.z)<6){const q=PLACES.find(q=>!isFound(q.id)&&q.hx!==undefined&&Math.hypot(q.hx-w.x,q.hz-w.z)<40);if(q&&Math.hypot(q.x-p.x,q.z-p.z)>(q.rf||26))TIP.tip('map-question-near','Near here. Follow the swirl now',{ttl:8});}}
function mapTips(){if(mapIn||S.dev||!started)return;const h=$('maphelp');if(!h||TIP.intoBusy(h))return;const t=performance.now()-MAPT.t0,ch=window.__mikoStory?window.__mikoStory.chapterNow():0;
  if(t>4000&&!NV.NAV.wp&&(ch===2||ch===3)&&!TIP.seen('map-click-route'))TIP.tipInto('map-click-route',h,'Click a ? to draw the way',{touch:'Tap a ? to draw the way'});
  else if(t>6000&&!MAPT.li&&!NV.NAV.wp&&!TIP.seen('carnet-locates')&&($('mapcarnet')?.getClientRects().length)&&carnetList().some(q=>!q.found))/* (a narrow window folds the Carnet away: no line to click, no tip) */TIP.tipInto('carnet-locates',h,'Click a Carnet line to find it',{touch:'Tap a Carnet line to find it'});}
// ---------------------------------------------------------------- water taxi: Quai King-Edward ↔ Habitat 67 (the land way past Rue Mill is
// closed): Miko sits in a runabout that races across the harbour, the camera riding along behind, swinging out as Habitat comes in
let nearTaxi=null,taxi=null;
function rideTaxi(from){const to=Wm.TAXI.find(t=>t!==from);if(!to||taxi||!from.path)return;
  const cr=(P,i,t)=>{const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)],t2=t*t,t3=t2*t;const f=(a,b,c,d)=>0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);return [f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])];};
  const pts=[];for(let i=0;i+1<from.path.length;i++)for(let t=0;t<1;t+=0.02)pts.push(cr(from.path,i,t));pts.push(from.path[from.path.length-1]);
  const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const L=cum[cum.length-1];
  const at=s=>{s=clamp(s,0,L);let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m;}const f=(s-cum[lo])/Math.max(1e-6,cum[hi]-cum[lo]),a=pts[lo],b=pts[hi];return {x:lerp(a[0],b[0],f),z:lerp(a[1],b[1],f),yaw:Math.atan2(b[0]-a[0],b[1]-a[1])};};
  const vmax=46,acc=15,ta=vmax/acc,da=0.5*acc*ta*ta,T=L<2*da?2*Math.sqrt(L/acc):2*ta+(L-2*da)/vmax;
  const sAt=t=>{t=clamp(t,0,T);if(L<2*da){const h=T/2;return t<h?0.5*acc*t*t:L-0.5*acc*(T-t)*(T-t);}if(t<ta)return 0.5*acc*t*t;if(t>T-ta)return L-0.5*acc*(T-t)*(T-t);return da+(t-ta)*vmax;};
  const boat=from.boat,wy=Wm.WATER_Y,sh=[to.land[0]-to.moor[0],to.land[1]-to.moor[1]];to.boat.visible=false;boat.rotation.y=at(0.5).yaw;
  taxi={el:0,T,from,to,boat};S.fly=true;S.cine=true;window.__mikoFly=true;closeMetro();
  S.preFrame=dt=>{if(!taxi)return;taxi.el+=dt;const t=Math.min(taxi.el,T),s=sAt(t),p=at(s),sp=(sAt(t+0.05)-s)/0.05,v=Math.min(1,sp/30);
    boat.position.set(p.x,wy+0.1*v,p.z);boat.rotation.y+=angDiff(boat.rotation.y,p.yaw)*Math.min(1,dt*5);boat.rotation.x=-0.07*v;boat.rotation.z=Math.sin(taxi.el*2.1)*0.02*v;
    const by=boat.rotation.y,fx=Math.sin(by),fz=Math.cos(by),rx=fz,rz=-fx;A.dog.ride=()=>({x:p.x-fx*0.4,y:wy+0.95+0.1*v,z:p.z-fz*0.4,yaw:by});
    const k=clamp((t-(T-4.5))/4.5,0,1),sd=-(Math.sign(rx*sh[0]+rz*sh[1])||1),side=lerp(2.2,11,k*k)*sd,back=lerp(13,8,k),up=lerp(4.6,3.0,k);
    const cx=p.x-fx*back+rx*side,cz=p.z-fz*back+rz*side,cy=wy+up,lx=p.x+fx*(10-6*k),lz=p.z+fz*(10-6*k),ly=wy+1.3;fly.pos.set(cx,cy,cz);
    const dx=lx-cx,dy=ly-cy,dz=lz-cz;fly.yaw=Math.atan2(-dx,-dz);fly.pitch=Math.atan2(dy,Math.hypot(dx,dz));if(taxi.el>=T+0.7)endTaxi();};
  toast(to.name,2400);}
function endTaxi(){const tx=taxi;if(!tx)return;taxi=null;S.preFrame=null;S.cine=false;S.fly=false;window.__mikoFly=false;A.dog.ride=null;
  tx.to.boat.visible=true;tx.boat.position.set(tx.from.moor[0],Wm.WATER_Y,tx.from.moor[1]);tx.boat.rotation.set(0,tx.from.hy,0);
  const [x,z]=tx.to.land;A.dog.pos.set(x,heightAt(x,z)+0.1,z);{const lk=tx.to.look||[x+1,z],fx=lk[0]-x,fz=lk[1]-z;A.dog.yaw=Math.atan2(fx,fz);camYaw=Math.atan2(-fx,-fz);camPitch=0.12;}/* step off facing what you came to see */A.dog.vy=0;A.dog.sitReq=false;camInit=false;toast(tx.to.name,2600);}

await brk('map, metro, taxi');
// ---------------------------------------------------------------- dev tools
// dev switches: layered over the save, so turning one off puts everything back the way it was
const DEV_SW=[['glasses','all glasses'],['radio','all radio stations'],['places','all places found'],['nofog','no fog on the map'],['fly','flight (V)'],['talk','everyone talks'],['tools','all tools'],['quests','all quests done'],['shot','screenshot key (K)']];
function applyDev(){const D=window.__mikoDev;if(window.__mikoInv&&window.__mikoInv.refresh)window.__mikoInv.refresh();try{localStorage.setItem('miko.dev',JSON.stringify(D));}catch(e){}S.canFly=!!(D.fly||D.places||flyEarned());/* (flying: every place found, 2026-12-01 round 5; the dev's fly / places flags too) */if(!S.canFly&&S.mikoFly){S.mikoFly=false;if(!coreWorld.canLand(A.dog.pos.x,A.dog.pos.z))teleport(A.dog.pos.x,A.dog.pos.z);}glassesRefresh();radioRefresh();if(ui.map){$('maptitle').textContent=`MONTRÉAL · ${exploreProgress().found} / ${exploreProgress().total} places`;drawMapOverlay();}}
/* dev: the season (the WINTER pair's looks laid over whatever is worn) and the weather, at once; neither is saved */
const SEASONS=[['No season',-1],['Fall',3],['Winter',0],['Spring',1],['Summer',2]],WXS=['clear','cloudy','rain','storm','snow'],WXN={clear:'Clear night',cloudy:'Cloudy',rain:'Rain',storm:'Storm',snow:'Snow'};let seasonI=0,seasonAlt;
function setSeason(i){const w=STYLES.findIndex(s=>s.vibe==='snow'&&s.altSet&&!s.off);if(w<0)return;if(seasonAlt===undefined)seasonAlt=ALT[w]||0;seasonI=i%SEASONS.length;const a=SEASONS[seasonI][1];
  if(a<0){ALT[w]=seasonAlt;seasonAlt=undefined;setStyle(S.pal);}else{ALT[w]=a;setStyle(w);}showMode(SEASONS[seasonI][0]);}
initShot(()=>renderFrame(),(t,ms)=>toast(t,ms));/* (2026-12-26: K, a picture with its address into screenshots/) */
function toggleDev(){ui.dev=!ui.dev;S.dev=ui.dev;if(ui.dev&&window.__mikoDev.shot===undefined){window.__mikoDev.shot=true;applyDev();}$('dev').classList.toggle('open',ui.dev);if(ui.dev)buildDev();}
function buildDev(){const el=$('dev');
  el.innerHTML=`<div class="dh">DEV · outils</div><pre id="dstat"></pre>
  <div class="dr"><button id="d_fly">fly [V]</button><button id="d_map">map [M]</button><button id="d_drop">drop Miko [G]</button></div>
  <div class="dr"><button id="d_npc" class="${S.npcs?'on':''}">NPCs</button><button id="d_rain" class="${S.raining?'on':''}">snow</button><button id="d_hud" class="${S.hud?'on':''}">HUD</button></div>
  <div class="dh2">SEASON · WEATHER</div>
  <div class="dr"><button id="d_season">${SEASONS[seasonI][0]}</button><button id="d_wx">${WX.force?WXN[WX.force]:'Weather'}</button></div>
  <div class="dh2">UNLOCK FOR TESTING (your real progress is kept)</div>
  ${DEV_SW.map(([k,l])=>`<label class="sw"><span>${l}</span><input type="checkbox" data-k="${k}" ${window.__mikoDev[k]?'checked':''}><i></i></label>`).join('')}
  <label>play a quest <select id="d_q"><option value="">— quest —</option>${((window.__mikoQuests||{}).QUESTS||[]).map(q=>`<option value="${q.id}">${en(q.title)}</option>`).join('')}</select></label>
  <div class="dr"><button id="d_wipe">reset all progress</button><button id="d_sfx">sound board ↗</button></div>
  <div class="dh2">SPOTS · press Y where you stand, or shift-click the map</div>
  <div class="dr"><button id="d_shot">📷 screenshot [K]</button></div>
  <div class="dr"><button id="d_spot">📍 copy my spot</button><button id="d_spots">copy all (${SPOTLIST.length})</button><button id="d_spclr">clear</button></div>
  <label>fog <input type="range" id="d_fog" min="0" max="0.012" step="0.0002" value="${S.fogBase}"></label>
  <label>view dist <input type="range" id="d_view" min="0.3" max="4" step="0.1" value="${S.viewMul}"></label>
  <label>time scale <input type="range" id="d_ts" min="0" max="4" step="0.1" value="${timeScale}"></label>
  <label>hour <span id="d_hrv">${fmtClock(CLK.h)}</span> <input type="range" id="d_hr" min="0" max="23.99" step="0.05" value="${CLK.h}"></label>
  <label>day speed <input type="range" id="d_dsp" min="0" max="60" step="1" value="${CLK.rate}"></label>
  <label>ambience <input type="range" id="d_amb" min="0" max="1.5" step="0.05" value="${AU.vol.amb}"></label>
  <div class="dh2">FESTIVAL · scène Dupré (the concert runs live, looping)</div>
  <label>concert <input type="range" id="d_fest" min="0" max="${Math.round(FEST.dur())}" step="0.5" value="${FEST.time().toFixed(1)}"></label>
  <pre id="d_festinfo"></pre>
  <div class="dr"><button id="d_fprev">◀ prev cue</button><button id="d_fnext">next cue ▶</button><button id="d_fgo">go to festival</button></div>
  <div class="dr"><button id="d_rocket">🚀 launch the Saturn V</button><button id="d_credits">play the end credits</button></div>
  <label>teleport <select id="d_tp"><option value="">— landmark —</option>${LANDMARKS.map((l,i)=>`<option value="${i}">${en(l.name)}</option>`).join('')}</select></label>
  <div class="dh2">fly: WASD · SPACE/E up · Q/C down · SHIFT fast · wheel speed · G drop</div>`;
  el.querySelector('#d_fly').onclick=toggleFly;el.querySelector('#d_map').onclick=toggleMap;el.querySelector('#d_drop').onclick=dropMiko;
  el.querySelector('#d_npc').onclick=e=>{S.npcs=!S.npcs;e.target.classList.toggle('on',S.npcs);};el.querySelector('#d_rain').onclick=e=>{S.raining=!S.raining;e.target.classList.toggle('on',S.raining);};
  el.querySelector('#d_season').onclick=e=>{setSeason(seasonI+1);e.target.textContent=SEASONS[seasonI][0];};el.querySelector('#d_wx').onclick=e=>{const i=WXS.indexOf(WX.force);WX.force=i+1<WXS.length?WXS[i+1]:null;e.target.textContent=WX.force?WXN[WX.force]:'Weather';showMode(WX.force?WXN[WX.force]:'Weather on its own');};/* (forced in turn; the last press hands it back to the sky) */
  el.querySelector('#d_hud').onclick=e=>{S.hud=!S.hud;document.body.classList.toggle('nohud',!S.hud);e.target.classList.toggle('on',S.hud);};
  el.querySelectorAll('.sw input').forEach(c=>c.onchange=()=>{window.__mikoDev[c.dataset.k]=c.checked;applyDev();});
  el.querySelector('#d_spot').onclick=()=>{if(S.fly)copySpot(fly.pos.x,fly.pos.z,fly.yaw);else copySpot(A.dog.pos.x,A.dog.pos.z,A.dog.yaw);buildDev();};el.querySelector('#d_spots').onclick=copyAllSpots;el.querySelector('#d_spclr').onclick=()=>{SPOTLIST=[];try{localStorage.removeItem(SPOTS_K);}catch(e){}buildDev();toast('spots cleared',2000);};
  el.querySelector('#d_shot').onclick=()=>devShot(()=>renderFrame(),(t,ms)=>toast(t,ms));
  el.querySelector('#d_sfx').onclick=()=>window.open('sfx.html','_blank');
  el.querySelector('#d_wipe').onclick=()=>{if(!confirm('Erase all discovered places, glasses and radio stations?'))return;for(const k of ['miko.explore','miko.glasses','miko.radio','miko.dev'])try{localStorage.removeItem(k);}catch(e){}location.reload();};
  el.querySelector('#d_fog').oninput=e=>S.fogBase=+e.target.value;el.querySelector('#d_view').oninput=e=>S.viewMul=+e.target.value;el.querySelector('#d_ts').oninput=e=>timeScale=+e.target.value;el.querySelector('#d_hr').oninput=e=>{setClock(+e.target.value);$('d_hrv').textContent=fmtClock(CLK.h);};el.querySelector('#d_dsp').oninput=e=>CLK.rate=+e.target.value;/* (the hour, and the day hurried: 60 = a day in 24 s) */
  el.querySelector('#d_amb').oninput=e=>AU.vol.amb=+e.target.value;
  /* (any quest, now: whatever runs is stopped, Miko is taken to where it starts, then it begins; done or not) */
  el.querySelector('#d_q').onchange=e=>{const Q=window.__mikoQuests,q=Q&&Q.QUESTS.find(x=>x.id===e.target.value);e.target.blur();if(!q)return;Q.abort();if(S.fly)toggleFly();if(S.indoor)leaveHome();teleport(q.start[0],q.start[1]);setTimeout(()=>Q.start(q.id),1500);e.target.value='';};
  el.querySelector('#d_tp').onchange=e=>{const l=LANDMARKS[+e.target.value];if(l)teleport(l.x,l.z+ (l.station?0:0));e.target.blur();};
  /* the festival scrubber: drag through the concert, the music and every light / laser / wristband cue follow */
  {const fs=el.querySelector('#d_fest');let lastSeek=0;fs.oninput=()=>{fs.dataset.drag='1';const now=performance.now();if(now-lastSeek>140){lastSeek=now;FEST.seek(+fs.value);}festInfo(+fs.value);};fs.onchange=()=>{FEST.seek(+fs.value);fs.dataset.drag='';fs.blur();};
    const jump=dir=>{const t=FEST.time(),C=FEST.cues();let c=C.find(q=>t>=q.t0&&t<q.t1)||C[0];const i=C.indexOf(c);const n=dir>0?C[(i+1)%C.length]:(t-c.t0>3?c:C[(i-1+C.length)%C.length]);FEST.seek(n.t0+0.05);fs.value=n.t0;festInfo(n.t0);};
    el.querySelector('#d_fprev').onclick=()=>jump(-1);el.querySelector('#d_fnext').onclick=()=>jump(1);
    el.querySelector('#d_rocket').onclick=()=>launchRocket();el.querySelector('#d_credits').onclick=()=>{import('./menu.js').then(m=>m.playCredits({sim:true}));};/* (a simulated win: the fly notice shows at the end too) */el.querySelector('#d_fgo').onclick=()=>{const [x,z]=FEST.W(0,20);if(S.fly)toggleFly();teleport(x,z);const [sx,sz]=FEST.W(0,-4);A.dog.yaw=Math.atan2(sx-x,sz-z);camYaw=A.dog.yaw+PI;camPitch=0.12;};festInfo(FEST.time());}}
const mmss=t=>{t=Math.max(0,t);const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=(t%60).toFixed(1).padStart(4,'0');return (h?h+':'+String(m).padStart(2,'0'):m)+':'+s;};
function festInfo(t){const e=$('d_festinfo');if(e)e.textContent=`${mmss(t)} / ${mmss(FEST.dur())}\n${FEST.label(t)}`;}
// DOMO, 650 Wellington: O takes Miko home to the apartment, O again brings her back to where she was
let aptBack=null,aptDist=2.8;function toggleApartment(){const P=Wm.APT;if(!P||!P.group)return;if(S.fly)toggleFly();
  if(!S.indoor){aptBack={x:A.dog.pos.x,y:A.dog.pos.y,z:A.dog.pos.z,yaw:A.dog.yaw,fly:!!S.mikoFly};S.mikoFly=false;/* (2026-12-22, the owner: "i spawn in floating when i try to go back home": flying and B kept her in the air indoors, where she can't land; at home she always walks, and going back out gives her the air again) */aptDist=camDist;P.group.visible=true;S.indoor=true;APTU.aptOn.value=1;
    A.dog.pos.set(P.entry[0],P.fy+0.05,P.entry[1]);A.dog.yaw=P.entryYaw||0;A.dog.vy=0;camDist=Math.min(camDist,2.2);camInit=false;inCam();/* (B home: the same way in as the lobby's, the camera inside) */showMode('Home');}
  else if(!aptBack)leaveHome();/* (a save made at home: no spot outside to go back to yet, so out by the lobby, never left hanging at the flat's height) */
  else{P.group.visible=false;S.indoor=false;APTU.aptOn.value=0;A.dog.pos.set(aptBack.x,aptBack.y+0.3,aptBack.z);A.dog.yaw=aptBack.yaw;S.mikoFly=!!(aptBack.fly&&S.canFly);if(aptBack.fly&&!S.canFly)teleport(aptBack.x,aptBack.z);A.dog.vy=0;camDist=aptDist;camInit=false;showMode(' ');}}
// the game opens at home; the front door leads out onto Rue Wellington
function goHome(){const P=Wm.APT;if(!P||!P.group)return;if(S.fly)toggleFly();S.mikoFly=false;P.group.visible=true;S.indoor=true;APTU.aptOn.value=1;const st=P.start||P.entry;A.dog.pos.set(st[0],P.fy+0.05,st[1]);A.dog.yaw=P.startYaw??P.entryYaw??0;A.dog.vy=0;camDist=Math.min(camDist,2.2);camInit=false;}
let limboT=0,limboEl=null;function limboVeil(){if(!limboEl){limboEl=document.createElement('div');limboEl.id='limbo';/* (onboard.js's scenes hide all but the picture: never this) */limboEl.style.cssText='position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .5s ease;z-index:40';document.body.appendChild(limboEl);}return limboEl;}
/* the dip: ease to black with a soft door sound, swap worlds while it's dark, the camera settled behind Miko, then fade back up slowly.
   out (2026-12-01, the owner: quick): a shorter dip, and in place of the door's whoosh a small chime (audio.js 'exit') */
function dipTo(fn,out){if(limboT)return;limboT=1;const f=limboVeil(),slow=out===2,a=slow?2.6:out?0.26:0.55,sw=slow?2750:out?290:620;/* (out 2: the opening's first way out: 2026-12-12, the owner: a longer fade to black, 2.6 s down while she walks on out of the door by herself, a held beat of black as the street comes up in the ears, then slow up into its street shot) */f.style.transition=`opacity ${a}s ${slow?'ease-in-out':'ease-in'}`;f.style.opacity=1;try{if(out)sfx('exit');else doorSound();}catch(e){}
  if(slow){S.camHold=true;S.auto=()=>({dx:Math.sin(A.dog.yaw),dz:Math.cos(A.dog.yaw),mag:0.4});}/* (the keys aren't hers in the dark: she walks on, slowly) */
  setTimeout(()=>{if(slow){S.camHold=false;S.auto=null;}fn();camYaw=A.dog.yaw+Math.PI;camPitch=0.16;camInit=false;setTimeout(()=>{f.style.transition=`opacity ${slow?2.4:out?0.7:1}s ease-out`;f.style.opacity=0;setTimeout(()=>{limboT=0;},out?450:700);},slow?1200:out?140:380);},sw);}
/* the front door (2026-12-01, the owner: "1 foot away from the door ... quick", no creak, no flicker): walking at it, a step short of its
   frame (30 cm, local v 0.55: the frame's inside face is at 0.25) and she's out. Gone with it: the doorway's fuzz (an SVG chroma filter put
   on and off the WebGL canvas, a new noise offset every frame and a random jump one frame in twenty: the flicker in the door), the creak,
   the camera left standing on the threshold and her walk into the dark */
function doorStep(dt){const P=Wm.APT;if(!S.indoor||!P.toLocal||S.fly||limboT)return;
  const d=A.dog,[lu,lv]=P.toLocal(d.pos.x,d.pos.z);if(lu<2.3||lu>3.45||lv>0.55||lv<-0.6||d.speed<0.2)return;/* (in front of the doorway, moving) */
  const f=P.toLocal(d.pos.x+Math.sin(d.yaw),d.pos.z+Math.cos(d.yaw));if(f[1]-lv>-0.5)return;/* (heading at it, not along the wall) */
  if(introDoor())return;/* (held: the opening turns her back in) */
  if(S.flatDoor&&lv>0.02)return;/* (2026-12-05: a real door, flatdoor.js, swinging open as she comes: out once she's in its frame) */
  dipTo(leaveHome,S.introOut?2:true);}
function leaveHome(){const P=Wm.APT;P.group.visible=false;S.indoor=false;APTU.aptOn.value=0;const dy=P.doorYaw||0,[x0,z0]=P.door,x=x0+Math.sin(dy)*1.4,z=z0+Math.cos(dy)*1.4;A.dog.pos.set(x,heightAt(x,z)+0.05,z);A.dog.yaw=dy+Math.PI/2;A.dog.vy=0;camYaw=A.dog.yaw+Math.PI;camPitch=0.28;camDist=Math.max(aptDist||2.8,2.8);lastMouse=0;camInit=false;/* (out on the sidewalk, turned to walk along it: the camera behind her has the street, not the building, so it starts in third person) */lastZone='';showMode(' ');
  {const o=domoOut();if(o){A.dog.pos.set(o[0],o[1],o[2]);A.dog.yaw=o[3];camYaw=o[3]+Math.PI;camDist=2.4;}}/* (2026-12-06: down in the lift, out into DOMO's lobby, facing its street doors; not the opening's first way out) */}
/* in by the street door (2026-12-06, domoentrance.js): through the street doors on Wellington and into the lobby's lift, she's taken up to the flat's front door;
   O from there goes back out to the sidewalk in front of it */
function walkInHome(){const P=Wm.APT;if(!P||!P.group)return;const dy=P.doorYaw||0,x=P.door[0]+Math.sin(dy)*1.4,z=P.door[1]+Math.cos(dy)*1.4;aptBack={x,y:heightAt(x,z)+0.05,z,yaw:dy};S.mikoFly=false;aptDist=Math.max(camDist,2.8);
  P.group.visible=true;S.indoor=true;APTU.aptOn.value=1;A.dog.pos.set(P.entry[0],P.fy+0.05,P.entry[1]);A.dog.yaw=P.entryYaw||0;A.dog.vy=0;A.dog.speed=0;camDist=Math.min(camDist,2.2);camInit=false;lastZone='';inCam();}
/* home from the street (2026-12-12, the owner: "when I come home my camera is through the door"): she's a step further in, and the camera
   starts behind her in the flat, looking in, never back through the open door on the landing (its line ends 40 cm short of the door's inner
   face; closer in if that's short of the usual), with no ease from where it was outside */
function inCam(){const P=Wm.APT;if(!P.toLocal)return;const fx=Math.sin(A.dog.yaw),fz=Math.cos(A.dog.yaw);for(let k=0;k<12&&P.toLocal(A.dog.pos.x,A.dog.pos.z)[1]<1.5;k++){const nx=A.dog.pos.x+fx*0.15,nz=A.dog.pos.z+fz*0.15;if(solidAt(nx,nz,A.dog.pos.y+0.3,0.2))break;A.dog.pos.x=nx;A.dog.pos.z=nz;}/* (in far enough that the camera's 0.8 m behind her stays inside: lv 1.45 and up) */
  const lv=P.toLocal(A.dog.pos.x,A.dog.pos.z)[1],room=(lv-0.65)/Math.cos(0.1);camYaw=A.dog.yaw+Math.PI;camPitch=0.16;if(room<camDistIn)camDistIn=Math.max(0.8,room);camInit=false;S.camEase=0;S.camSnap=true;lastMouse=0;}
// speech bubbles that follow the speaker: big, warm, easy to read
const talkEls=[];const _tv=new V3();let talkPool=0;
/* (2026-11-30) a speaker's first name, for the looks whose words come in a bar with a name over them (Ligne claire, Minuit: index.html skins) */
const WHO=['Mathieu','Sophie','Karim','Élise','Jean-Guy','Amélie','Olivier','Nadia','Luc','Fatima','Gabriel','Chloé','Marc','Isabelle','Samir','Léa','Pierre','Mei','Diane','Hugo','Rosalie','Yannick','Anaïs','Tomás'],whoOf=new WeakMap();let whoN=0;
const who=p=>{let n=whoOf.get(p);if(!n){n=p.name||WHO[(whoN++*7+3)%WHO.length];whoOf.set(p,n);}return n;};
function updateTalk(dt){const L=A.talk;while(talkEls.length<L.length){const d=document.createElement('div');d.className='talk town';document.body.appendChild(d);talkEls.push(d);}
  const wait=document.body.classList.contains('discovering');/* hold the bubble until a discovery card has faded */
  /* (2026-12-25, the owner: "no rigid boxes, subtitles drift like pollen or warm light, disperse faster if Miko sprints past, pool softly if he sits still") */
  const sp=A.dog.speed||0,still=sp<0.25;talkPool+=((still?1:0)-talkPool)*(1-Math.exp(-dt*(still?0.9:3)));
  for(let i=L.length-1;i>=0;i--){const it=L[i],q=it.p.pos,far=Math.hypot(q.x-A.dog.pos.x,q.z-A.dog.pos.z);if(far>(it.range||9)){L.splice(i,1);continue;}if(!wait)it.t+=dt;const out=it.life-it.t;
    if((sp>5||far>6&&!it.range)&&out>0.8&&it.t>0.5){it.life=it.t+0.75;it.fast=1;}else if(still&&out<1.7&&(it.held=(it.held||0)+dt)<7)it.life+=dt;/* (she sits: the words stay a while longer) */
    if(it.t>it.life)L.splice(i,1);}
  talkEls.forEach((d,i)=>{const it=L[i];if(!it||S.cine||S.indoor||wait){d.style.opacity=0;return;}if(d.dataset.txt!==it.txt){d.innerHTML='<b class="who"></b><span class="say"></span>';d.firstChild.textContent=who(it.p);d.lastChild.textContent=it.txt;d.dataset.txt=it.txt;d.classList.toggle('beast',!!it.p.beast);d.classList.toggle('half',!!it.half);}
    const p=it.p.pos;_tv.set(p.x,p.y+1.95*(it.p.h||1)+0.35,p.z);const far=_tv.distanceTo(camera.position);_tv.project(camera);
    if(_tv.z>1||far>45){d.style.opacity=0;return;}const x=(_tv.x*0.5+0.5)*innerWidth,y=(-_tv.y*0.5+0.5)*innerHeight;
    const bx=boxOf(d,300,60),hw=bx.w/2+12;const mmr=y-bx.h<320&&!document.body.classList.contains('rest-mm')&&!document.body.classList.contains('nohud')&&$('minimap')?boxOf($('minimap'),180,180).w+40:0;/* (nor over the mini map while it is up) */const tx=Math.max(hw,Math.min(innerWidth-hw-mmr,x)),swl=$('dhint'),top=swl&&swl.classList.contains('on')&&Math.abs(tx-innerWidth/2)<hw+48?innerHeight*0.07+boxOf(swl,96,96).h+14:12;const low=Q.touch&&(tx+hw>innerWidth-245||tx-hw<150)?innerHeight-166:1e4;/* (2026-12-28: nor over a phone's stick and round buttons) */floatAt(d,tx,Math.max(Q.touch?130:80,bx.h+top,Math.min(low,y+talkPool*34))/* (clear of the touch buttons, whole on the screen, and under the swirl while it is up) */);const left=it.life-it.t,go=left<(it.fast?0.75:1.5);d.classList.toggle('gone',go);const gt=it.fast?'.7s':'1.4s',pl=(Math.round(talkPool*8)/8).toString();if(d._gt!==gt)d.style.setProperty('--gt',d._gt=gt);if(d._pl!==pl)d.style.setProperty('--pl',d._pl=pl);/* (in eighths: every step sets the letters again, the page's own ease runs between them) */d.style.opacity=Math.min(1,it.t/0.3);});}
function toggleFly(){S.fly=!S.fly;window.__mikoFly=S.fly;if(S.fly){fly.pos.copy(camera.position);fly.yaw=camYaw+PI;fly.pitch=-0.25;showMode('Flying');}else showMode('Walking');}
function dropMiko(){const x=fly.pos.x,z=fly.pos.z;teleport(x,z);}
let timeScale=1;

// ---------------------------------------------------------------- HUD bits
const scanEl=$('scan');let scanLines=[],scanT=0;
function startScan(){const zn=zoneAt(A.dog.pos.x,A.dog.pos.z);scanLines=['> SPVM DRONE ▒▒▒▒▒▒',`> SUBJECT: CANIS FAMILIARIS`,`> BREED: ITALIAN GREYHOUND (IGGY)`,`> NAME: ${(A.custom.name||'MIKO').toUpperCase()} // CHIP: NONE`,`> SECTOR: ${(ZONE_NAMES[zn]||['?'])[0].toUpperCase()}`,`> THREAT: 0.0%   CUTENESS: ${(97+Math.random()*3).toFixed(1)}%`,'> GOOD NIGHT.'];scanT=0;sfx('scan');}
function updateScan(dt){if(!scanLines.length)return;scanT+=dt;const total=scanLines.join('\n');const n=Math.floor(scanT*38);scanEl.textContent=total.slice(0,n)+(n<total.length&&Math.floor(scanT*6)%2?'█':'');if(scanT>total.length/38+4){scanLines=[];scanEl.textContent='';}}
function updateCount(){return;/* the lost-lights counter is retired */const n=A.orbs.filter(o=>o.got).length;$('count').querySelector('span').textContent=`${n} / ${A.orbs.length}`;$('count').querySelector('b').textContent=A.custom.name||'Miko';}
const areaEl=$('area');let lastZone='',zoneCand='',zoneT=0,areaT=null;const seenLM=new Set();
function currentZone(){if(S.indoor)return 'home';if(terrainRaw(A.dog.pos.x,A.dog.pos.z)>6)return 'mount';return zoneAt(A.dog.pos.x,A.dog.pos.z);}
function updateZone(dt){const z=currentZone();if(z!==zoneCand){zoneCand=z;zoneT=0;}zoneT+=dt;
  if(zoneT>1&&z!==TODS.zone)TODS.zone=z;/* (Nuit claire's colours by day follow the district) */
  if(zoneT>1&&z!==lastZone&&started){lastZone=z;const n=z==='home'?['Home','DOMO · 650 Wellington']:(ZONE_NAMES[z]||['','']);areaEl.querySelector('.n').textContent=n[0];areaEl.querySelector('.j').textContent='';areaEl.style.opacity=1;document.body.classList.add('areaon');clearTimeout(areaT);areaT=setTimeout(()=>{areaEl.style.opacity=0;document.body.classList.remove('areaon');},3500);}/* (the street plaque steps aside while the district's name is up: one name at a time) */
  for(const L of LANDMARKS){if(L.station||seenLM.has(L.name))continue;if(Math.hypot(L.x-A.dog.pos.x,L.z-A.dog.pos.z)<45){seenLM.add(L.name);if(started)toast(`<i>${en(L.name)}</i>`,3200);}}}

await brk('dev tools, HUD');
// ---------------------------------------------------------------- camera
const camPos=new V3(),camTgt=new V3(),camTP=new V3();let camInit=false;const _a=new V3(),_b=new V3(),_d=new V3();
const FOC={a:0,p:null},_f2=new V3();
/* how far the camera can back away from p along unit dir (up to max) before touching anything: the ground and the map's walls along the
   centre line, and the drawn town along five rays (the centre and a ring the camera's own size round it) */
const CAMH={d:3,h:[],lift:0,want:0,k:0},_dl=new V3(),_cr=new V3(),_cu=new V3(),_cv=new V3();const CAM_R=0.26,CAM_GAP=0.22;
/* the flat's front doorway is a wall to the camera from inside (the leaf, open or shut, and the landing past it): never a view back through it */
const doorShut=(x,z)=>{if(!S.indoor)return false;const P=Wm.APT;if(!P||!P.toLocal)return false;const [u,v]=P.toLocal(x,z);return v<0.3&&v>-3&&u>2.25&&u<3.5;};
/* (2026-12-24: under the Mill bridge there are two floors: the camera keeps to the one it is on, world.js LOW) */
const camFloor=(x,z,y)=>{for(const b of Wm.LOW)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return heightAt(x,z,y);return heightAt(x,z);};
/* (2026-12-27) standing still, the same look gets the same answer: asked again only every tenth frame (a door may have moved), 1 ms saved in the narrow streets */
const CRM=Array.from({length:16},()=>({x:1e9,y:0,z:0,a:0,b:0,c:0,m:0,f:0,d:0}));let crmI=0;
function camRoom(p,dir,max){for(const q of CRM)if(frame-q.f<10&&Math.abs(q.x-p.x)<0.002&&Math.abs(q.y-p.y)<0.002&&Math.abs(q.z-p.z)<0.002&&Math.abs(q.a-dir.x)<0.0006&&Math.abs(q.b-dir.y)<0.0006&&Math.abs(q.c-dir.z)<0.0006&&Math.abs(q.m-max)<0.002)return q.d;
  const d=camRoom0(p,dir,max),q=CRM[crmI=(crmI+1)&15];q.x=p.x;q.y=p.y;q.z=p.z;q.a=dir.x;q.b=dir.y;q.c=dir.z;q.m=max;q.f=frame;q.d=d;return d;}
function camRoom0(p,dir,max){let d=max;for(let s=0.2;s<=max;s+=0.1){const px=p.x+dir.x*s,py=p.y+dir.y*s,pz=p.z+dir.z*s;if(py<camFloor(px,pz,py)+0.08||solidAt(px,pz,py,0.14)||doorShut(px,pz)||(S.mikoFly&&Wm.bldSolid(px,pz,py))){d=Math.max(0.3,s-0.15);break;}}/* (round 5: in the air, every drawn building solid to the camera too, its roof as well: world.js bldSolid) */
  if(camColReady()){_cu.set(-dir.z,0,dir.x).normalize();_cv.crossVectors(dir,_cu).normalize();
    for(let k=0;k<5;k++){const a=k*1.5708,r=k===4?0:CAM_R;_cr.copy(dir).multiplyScalar(max).addScaledVector(_cu,Math.cos(a)*r).addScaledVector(_cv,Math.sin(a)*r);const L=_cr.length();_cr.divideScalar(L);/* (a cone: from Miko out to the lens's rim) */
      const h=camClear(p.x,p.y,p.z,_cr.x,_cr.y,_cr.z,L+CAM_GAP);if(h<L+CAM_GAP)d=Math.min(d,Math.max(0.3,h*(max/L)-CAM_GAP));}}
  return d;}
/* (2026-12-01) a NaN anywhere (a scripted teleport, a dog.yaw written straight, a talker with no place) once left the camera NaN for good, and
   everyone vanished with it: a frame that comes out non-finite keeps the last good one instead (logged once) */
const CGOOD={p:new V3(0,10,0),q:new THREE.Quaternion(),tgt:new V3(),yaw:0.6,pitch:0.28,d:3,fov:62,ok:false};let camNaNLog=false;
const finV=v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
/* a scene's camera handed back (S.camEase seconds, onboard.js's waking): from its last frame to the follow camera, eased, never a cut */
const CE={p:new V3(),q:new THREE.Quaternion(),f:new THREE.Quaternion(),fov:62,t:0};
function camEase(dt){if(!(S.camEase>0)||S.camOverride||(S.camOut&&!S.indoor))return;CE.t+=dt;const u=Math.min(1,CE.t/S.camEase),e=u*u*(3-2*u);if(u>=1){S.camEase=0;return;}const c=camera;
  c.position.lerpVectors(CE.p,c.position,e);CE.f.copy(c.quaternion);c.quaternion.copy(CE.q).slerp(CE.f,e);/* (2026-12-05: slerpQuaternions(CE.q, c.quaternion) copied CE.q over its own target first: the turn held the shot's angle the whole ease, then snapped 13 degrees at its end) */c.fov=lerp(CE.fov,c.fov,e);c.updateProjectionMatrix();c.updateMatrixWorld();}
function updateCamera(dt,t){if(!Number.isFinite(A.dog.yaw))A.dog.yaw=Number.isFinite(camYaw)?camYaw+PI:0;updateCamera0(dt,t);camEase(dt);const c=camera;
  if(finV(c.position)&&Number.isFinite(c.quaternion.x+c.quaternion.y+c.quaternion.z+c.quaternion.w)&&Number.isFinite(c.fov)&&Number.isFinite(camYaw+camPitch)&&finV(camTgt)&&Number.isFinite(CAMH.d)){
    CGOOD.p.copy(c.position);CGOOD.q.copy(c.quaternion);CGOOD.tgt.copy(camTgt);CGOOD.yaw=camYaw;CGOOD.pitch=camPitch;CGOOD.d=CAMH.d;CGOOD.fov=c.fov;CGOOD.ok=true;return;}
  if(!camNaNLog){camNaNLog=true;console.warn('[camera] non-finite frame kept at the last good one',{pos:c.position.toArray(),yaw:camYaw,dogYaw:A.dog.yaw,dog:A.dog.pos.toArray()});}
  camYaw=CGOOD.yaw;camPitch=CGOOD.pitch;camTgt.copy(CGOOD.tgt);camPos.copy(CGOOD.p);CAMH.d=CGOOD.d;CAMH.h.length=0;for(const k in CAMH)if(typeof CAMH[k]==='number'&&!Number.isFinite(CAMH[k]))CAMH[k]=0;CAMH.lift=0;CAMH.want=0;FOC.a=0;FOC.p=null;camInit=false;
  c.position.copy(CGOOD.p);c.quaternion.copy(CGOOD.q);c.fov=CGOOD.fov;c.updateProjectionMatrix();c.updateMatrixWorld();}
function updateCamera0(dt,t){
  if(S.instCam&&S.instCam(camera,dt,camYaw,camPitch)){camInit=false;CE.p.copy(camera.position);CE.q.copy(camera.quaternion);CE.fov=camera.fov;CE.t=0;return;}/* the instant camera (instantcam.js): raised to her eye, the view through its little window; handed back eased (S.camEase) */
  if(S.camOverride&&S.indoor){S.camOverride(camera,dt);camInit=false;CE.p.copy(camera.position);CE.q.copy(camera.quaternion);CE.fov=camera.fov;CE.t=0;return;}/* home.js: the TV, up close */
  if(S.camOut&&!S.indoor){S.camOut(camera,dt);camPos.copy(camera.position);if(S.camOutTgt)camTgt.copy(S.camOutTgt);CE.p.copy(camera.position);CE.q.copy(camera.quaternion);CE.fov=camera.fov;CE.t=0;return;}/* events.js: a quiet moment at the memorial */
  const camK=S.camBack>0?2.2:12;S.camBack=Math.max(0,(S.camBack||0)-dt);/* (and the slow way back after it) */
  if(S.fly){const k=keys;const sp=fly.speed*(k.ShiftLeft||k.ShiftRight?5:1)*dt;const fw=_a.set(-Math.sin(fly.yaw)*Math.cos(fly.pitch),Math.sin(fly.pitch),-Math.cos(fly.yaw)*Math.cos(fly.pitch));const rt=_b.set(Math.cos(fly.yaw),0,-Math.sin(fly.yaw));
    if(!anyUI()){if(k.KeyW||k.ArrowUp)fly.pos.addScaledVector(fw,sp);if(k.KeyS||k.ArrowDown)fly.pos.addScaledVector(fw,-sp);if(k.KeyD||k.ArrowRight)fly.pos.addScaledVector(rt,sp);if(k.KeyA||k.ArrowLeft)fly.pos.addScaledVector(rt,-sp);if(k.Space||k.KeyE)fly.pos.y+=sp;if(k.KeyQ||k.KeyC)fly.pos.y-=sp;}
    camera.position.copy(fly.pos);camera.lookAt(_d.copy(fly.pos).add(fw));camera.fov=damp(camera.fov,70,4,dt);camera.updateProjectionMatrix();return;}
  if((S.scope||S.camPOV||S.fpv)&&(!S.indoor||S.scope&&S.scopeIn)){/* (2026-12-13, the owner: inventory: the telescope from the balcony too, tools/telescope.js S.scopeIn) *//* the telescope, Miko's camera, or first-person walking: from Miko's eyes, along the mouse */const cp=Math.cos(camPitch),lx=-Math.sin(camYaw)*cp,ly=-Math.sin(camPitch),lz=-Math.cos(camYaw)*cp;A.dog.yaw=Math.atan2(lx,lz);
    camera.position.set(A.dog.pos.x+lx*0.45,A.dog.pos.y+0.62,A.dog.pos.z+lz*0.45);camera.lookAt(camera.position.x+lx,camera.position.y+ly,camera.position.z+lz);camera.fov=damp(camera.fov,S.scope?S.scopeFov:S.camPOV?S.camFov:74+(S.fovAdd||0)*0.7,10,dt);camera.updateProjectionMatrix();camInit=false;return;}
  if(ui.custom){camYaw+=dt*0.35;}
  if(!started)camYaw+=dt*0.08;
  if(started&&S.wowSleep&&performance.now()-lastMouse>4000)camYaw+=dt*0.03;
  /* (2026-12-08, the owner: stay a while by a show and the camera slowly turns to it: the Beatles on their roof, the buskers, the solo guitarist, the monkeys' reading,
     every act: the performers in view (performers.js PERF, the events' own too) within 40 m, the nearest one's band as one target) */
  ACTL.k=0;if(started&&!S.indoor&&!S.cine&&!S.wildAt&&!(window.__mikoFP&&window.__mikoFP.gate())&&!S.fly&&!S.wowSleep&&A.dog.speed<0.4&&performance.now()-lastMouse>4000){actStill+=dt;if(actStill>3){const dx=A.dog.pos.x,dz=A.dog.pos.z;let n=null,nd=40;for(const p of PERF){if(!p.on)continue;const d=Math.hypot(p.x-dx,p.z-dz);if(d<nd){nd=d;n=p;}}
    if(n&&nd>1.5){let sx=0,sy=0,sz=0,k=0;for(const p of PERF){if(!p.on||Math.hypot(p.x-n.x,p.z-n.z)>12)continue;sx+=p.x;sy+=p.y||0;sz+=p.z;k++;}sx/=k;sy/=k;sz/=k;const w=Math.min(1,(actStill-3)/4)*Math.min(1,dt*0.35);ACTL.p.set(sx,sy+1.2,sz);ACTL.k=Math.min(1,(actStill-3)/4);
      camYaw+=angDiff(camYaw,Math.atan2(sx-dx,sz-dz)+PI)*w;const up=Math.atan2(sy+1.2-(A.dog.pos.y+0.6),Math.hypot(sx-dx,sz-dz));camPitch=damp(camPitch,clamp(0.22-up*0.8,-0.25,0.5),0.25,dt*Math.min(1,(actStill-3)/4));}}}
  else actStill=0;ACTL.w=damp(ACTL.w,ACTL.k,ACTL.k?0.5:2,dt);/* (the camera sits low behind her: its pitch alone never shows a roof, so the gaze itself lifts to the act, below) */
  /* asleep in the street (wow.js): the camera drifts slowly round her */
  if(started&&!ui.custom&&performance.now()-lastMouse>2200&&A.dog.speed>(S.indoor?0.3:1.5))camYaw+=angDiff(camYaw,A.dog.yaw+PI)*Math.min(1,dt*(S.indoor?0.6:0.9));/* (2026-12-05: in the flat too, gently: walking she's kept in front of the camera) */if(S.camAimP!=null)camPitch=damp(camPitch,S.camAimP,3,dt);if(S.camAimY!=null)camYaw+=angDiff(camYaw,S.camAimY)*Math.min(1,dt*2);/* (onboard.js: her way down the ramp, the camera rising as she goes down, its line to her clear of the bed) */
  // looking at the radio: over-the-shoulder, a little above, Miko framed above the radio in his paws
  CAMH.st=A.dog.speed<0.15&&!A.dog.ride?(CAMH.st||0)+dt:0;CAMH.k=damp(CAMH.k||0,CAMH.st>4?1:0,1.5,dt);/* (the radio / glasses framing only once Miko has stood still a good while: opening them on the move never swings the camera round) */
  CAMH.rw=A.dog.invWant?((CAMH.rv||0)>0.02?damp(CAMH.rw??1,0,3,dt):0):A.dog.radioWant?damp(CAMH.rw??1,1,2,dt):(CAMH.rw??1);const rv=CAMH.rv=clamp((A.dog.radio||0)*CAMH.k*CAMH.rw,0,1);/* (the radio only: the glasses case never moves the camera) */if(rv>0.02){camYaw+=angDiff(camYaw,A.dog.yaw+0.75)*Math.min(1,dt*2.4*rv);}
  // a conversation: if someone's talking to Miko and Miko stays still, the camera turns to frame them (lets go past 4 m)
  {let fp=null;if(started&&!S.indoor&&A.dog.speed<0.5&&CAMH.st>1.2&&!(window.__mikoFP&&window.__mikoFP.gate())){/* (2026-12-13: a first play, not before looking at things is shown) *//* (only once she has stopped a moment: a bump in a crowd is no conversation to frame) */let bd=6;for(const it of A.talk){const q=it.p&&it.p.pos;if(!q||!Number.isFinite(q.x+q.y+q.z)||it.p.over)continue;/* (overheard in a crowd, events.js: not a talk to frame) *//* (a speaker with no place yet: not framed, 2026-12-01) */const d=Math.hypot(q.x-A.dog.pos.x,q.z-A.dog.pos.z);if(d<bd){bd=d;fp=it.p;}}
      /* (2026-12-27, the owner: "if there is a convo of animals happening and miko stays still the camera fixes on the convo") the middle of them, held, never from one speaker to the other; a place that already turns the camera to its own sight keeps it (camAimY) */
      const wa=S.wildAt;if(wa&&wa.who&&S.camAimY==null){const P=S.wildFoc||(S.wildFoc={pos:new THREE.Vector3(),h:0.3});let x=0,y=0,z=0,n=0;for(const w of wa.who)if(w.st!=='off'){x+=w.pos.x;y+=w.pos.y;z+=w.pos.z;n++;}if(n){P.pos.set(x/n,y/n,z/n);fp=P;}}else if(wa&&S.camAimY!=null)fp=null;}
    /* (2026-12-29) never into a wall: the first side with room behind her (the one it has, then the other, then wider); none: the camera stays where it is. Next to a shop it was pressed to the wall and rose straight over them, Miko out of the picture */
    if(fp&&!S.noFocRoom){if(fp!==FOC.sp||(FOC.sn=(FOC.sn||0)+1)%20===0){FOC.sp=fp;const q=fp.pos,D=A.dog.pos,b0=Math.atan2(q.x-D.x,q.z-D.z)+PI,pt=clamp(camPitch,0.05,0.6);_f2.set(D.x,D.y+0.42,D.z);_a.set((q.x+D.x)/2,q.y+1.35*(fp.h||1),(q.z+D.z)/2);_f2.lerp(_a,0.7);let sd=null;
        for(const o of [FOC.sd??0.55,0.55,-0.55,1.1,-1.1,1.65,-1.65]){_b.set(Math.sin(b0+o)*Math.cos(pt),Math.sin(pt),Math.cos(b0+o)*Math.cos(pt));if(camRoom(_f2,_b,3.4)>=(o===FOC.sd?2.3:2.7)){sd=o;break;}}FOC.sd=sd;}
      if(FOC.sd==null)fp=null;}
    FOC.a=damp(FOC.a,fp?1:0,fp?2.2:3,dt);if(fp)FOC.p=fp;
    if(FOC.a>0.01&&FOC.p&&!Number.isFinite(FOC.p.pos.x+FOC.p.pos.z))FOC.p=null,FOC.a=0;
    if(FOC.a>0.01&&FOC.p){const q=FOC.p.pos;const ang=Math.atan2(q.x-A.dog.pos.x,q.z-A.dog.pos.z)+PI+(FOC.sd??0.55);camYaw+=angDiff(camYaw,ang)*Math.min(1,dt*(FOC.p===S.wildFoc?2:1.3)*FOC.a);}}/* (2026-12-13, the owner: softer snapping: half the turn rate) */
  {const m=compMat.uniforms.mode.value;CAMH.dg=damp(CAMH.dg||0,m>34.5&&m<35.5?1:0,2,dt);}/* no glasses, a dog's eyes: the camera a little lower, nearer her own height */
  const IN=S.indoor&&started;/* in the flat: low and close, a dog's-eye framing (her height, the rooms round her), never in the furniture (camRoom) */
  const tgt=_a.set(A.dog.pos.x,(IN&&A.dog.ry!=null?A.dog.ry:A.dog.pos.y+(A.dog.yOff||0)/* (a kerb eased: actors.js yOff) */)+(IN?0.36:0.42)-A.dog.sit*0.05-rv*(IN?0.12:0.2)-CAMH.dg*0.1-(S.zoomK||0)*0.12/* (a zoomie hugs low: zoomie.js) */,A.dog.pos.z);
  if(FOC.a>0.01&&FOC.p){const q=FOC.p.pos;tgt.lerp(_f2.set((q.x+A.dog.pos.x)/2,q.y+1.35*(FOC.p.h||1),(q.z+A.dog.pos.z)/2),0.7*FOC.a);}
  {const w=clamp((A.dog.speed-4)/5,0,1);CAMH.sk=damp(CAMH.sk||0,w,w>(CAMH.sk||0)?1.5:0.3,dt);}/* (the run's pull-back eases in, and lets go slowly: a bump that stops her dead no longer zooms the camera in) */
  const dist=lerp(lerp(ui.custom?1.25:started?(IN?camDistIn:camDist*(1+CAMH.sk*0.35)*(1-(S.zoomK||0)*0.2-(S.cozyK||0)*0.08)):3.4,IN?1.4:2.1,rv),3.6,FOC.a*0.8);const pitch=lerp(ui.custom?0.12:IN?Math.max(-0.2,camPitch-0.1)/* (2026-12-12, the owner: in the flat, room to look up a little: the camera may sink below her head and tilt up, not all the way) */:camPitch-CAMH.dg*0.06-(S.zoomK||0)*0.13,IN?0.18:0.26,rv);
  const dir=_b.set(Math.sin(camYaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(camYaw)*Math.cos(pitch));
  if(S.camSnap){S.camSnap=false;camInit=false;}/* (a cut back from a close look: no glide through walls) */
  if(!camInit){camTgt.copy(tgt);camTP.copy(tgt);}
  /* (2026-12-13, the owner: "the jitteryness of the model, especially when miko is flying and running") the follow eased toward her as she
     moves through the frame, not as if she had jumped there at its start: a plain ease left her v/k + v·dt/2 behind, so every frame a little
     longer or shorter than the last moved her on screen (26 m/s in flight: centimetres a frame); this one holds her exactly v/k behind
     whatever the frame's length. S.noCamLin: the old ease */
  {const kk=camK*(IN&&!S.noHeavy?0.85:1.5);/* (2026-12-29: at home the camera has some weight too) */if(S.noCamLin){camTgt.x=damp(camTgt.x,tgt.x,kk,dt);camTgt.y=damp(camTgt.y,tgt.y,kk,dt);camTgt.z=damp(camTgt.z,tgt.z,kk,dt);}
    else{const kd=kk*dt,a=Math.exp(-kd),b=kd>1e-6?(1-a)/kd:1;for(const c of ['x','y','z'])camTgt[c]=tgt[c]+(camTgt[c]-camTP[c])*a-(tgt[c]-camTP[c])*b;}camTP.copy(tgt);}
  /* the camera has a body: how far back it can sit along this exact direction before it would touch anything — the ground, the map's walls,
     or anything drawn (a ring of rays the size of the lens, so no corner of the view ever pokes through) */
  let room=camRoom(camTgt,dir,dist);
  /* boxed in (a wall close behind her, a narrow passage like the Marché Bonsecours's): rather than press in tight against the wall, the
     camera rises over Miko, to the first steeper angle with room enough, and settles back down once the way behind her opens */
  {const want=Math.min(dist,IN?0.6:2.4);/* (indoors it rather comes in close than climbs over her) */let lift=CAMH.want||0;if(!started||room>=want-0.05)lift=CAMH.want=0;else if((CAMH.n=(CAMH.n||0)+1)%3===0){/* (its own counter: it used to count on CAMH.k, the radio framing's weight, and swing the camera) */lift=0;let best=room;/* (the search, up to 8 rays, every third frame; the damped lift glides between) */for(let k=1;k<=8;k++){const p2=pitch+k*0.16;if(p2>1.42)break;_dl.set(Math.sin(camYaw)*Math.cos(p2),Math.sin(p2),Math.cos(camYaw)*Math.cos(p2));const r2=camRoom(camTgt,_dl,dist);if(r2>best+0.2){best=r2;lift=p2-pitch;if(r2>=want)break;}}CAMH.want=lift;}
    CAMH.lift=damp(CAMH.lift,lift,lift>CAMH.lift?3.2:1.1,dt);if(CAMH.lift>0.01){const p2=pitch+CAMH.lift;dir.set(Math.sin(camYaw)*Math.cos(p2),Math.sin(p2),Math.cos(camYaw)*Math.cos(p2));room=camRoom(camTgt,dir,dist);}}
  /* and it holds its distance: it moves in at once when something comes between, but only eases back out once there has been room for
     a good while (the tightest it's needed over the last second and a half), so a gap opening for a moment never yanks it out */
  if(!camInit){CAMH.d=room;CAMH.h.length=0;camInit=true;}
  CAMH.h.push([t,room<dist-0.02?room:1e9]);while(CAMH.h.length&&CAMH.h[0][0]<t-1.6)CAMH.h.shift();let held=dist;for(const q of CAMH.h)held=Math.min(held,q[1]);/* (open sky counts as no limit, so zooming out yourself is never held back) */
  if(room<CAMH.d)CAMH.d=room;else CAMH.d=Math.min(room,damp(CAMH.d,held,held<CAMH.d?10:dist<CAMH.d+0.05?6:1.3,dt));
  const cd=Math.max(0.3,CAMH.d);camPos.set(camTgt.x+dir.x*cd,camTgt.y+dir.y*cd,camTgt.z+dir.z*cd);camPos.y=Math.max(camPos.y,camFloor(camPos.x,camPos.z,camPos.y)+0.12);
  camera.position.copy(camPos);if(CAMH.lift>0.01){const f=Math.min(1,CAMH.lift/0.8)*1.6,hl=Math.hypot(dir.x,dir.z)||1;if(S.noKeepIn)camera.lookAt(_dl.set(camTgt.x-dir.x/hl*f,camTgt.y+0.2*f,camTgt.z-dir.z/hl*f));else{/* (2026-12-29: near and almost overhead that point was so far ahead that she fell out of the picture: never more than 0.3 rad above her) */const up=camPos.y-camTgt.y,bk=Math.hypot(camPos.x-camTgt.x,camPos.z-camTgt.z),pd=Math.max(Math.atan2(up-0.2*f,bk+f),Math.atan2(up,bk)-0.3);camera.lookAt(_dl.set(camPos.x-dir.x/hl*Math.cos(pd),camPos.y-Math.sin(pd),camPos.z-dir.z/hl*Math.cos(pd)));}}else camera.lookAt(camTgt);
  if(ACTL.w>0.01&&!IN){camera.getWorldDirection(_dl).multiplyScalar(3).add(camera.position).lerp(ACTL.p,0.22*ACTL.w);/* (2026-12-13: softer) */camera.lookAt(_dl);}/* (by a show a while: the gaze lifts toward it, the Beatles' roof in view) */
  /* (2026-12-29) and whatever it frames out in town, Miko stays in the picture: the gaze is turned just enough to have her inside four fifths of it (only a talk, a street act or a climb over her ever needs it). S.noKeepIn: off */
  if(started&&!IN&&!S.noKeepIn&&(FOC.a>0.01||CAMH.lift>0.01||ACTL.w>0.01)){const D=_f2.set(A.dog.pos.x,A.dog.pos.y+0.25,A.dog.pos.z).sub(camPos).normalize(),f=camera.getWorldDirection(_dl),w=Math.acos(clamp(f.dot(D),-1,1)),m=camera.fov*PI/360*0.84;
    if(w>m&&w<3.1){const k=Math.sin(m)/Math.sin(w),q=Math.sin(w-m)/Math.sin(w);f.multiplyScalar(k).addScaledVector(D,q);camera.lookAt(f.add(camPos));}}
  if(!IN)wishLook(dt);
  S.camPitch=camPitch;if(IN&&S.aimW>0.01&&S.aim){_dl.copy(camTgt).lerp(S.aim,S.aimW*0.6);camera.lookAt(_dl);}/* (flatact.js: looking up at something high, the paintings over the bowls, the dryer: the gaze rises to it; the camera stays put) *//* (risen over her: it looks a little ahead of her, the way she faces out from the wall) */
  camera.fov=damp(camera.fov,62+VIBE.fov-(CTL.calm?0:S.fovPush||0)/* (a find's push in: discovery.js celebrate) */+(S.fovAdd||0)/* (2026-12-24, the carnival, the owner: "if you step in, you have an effect that your fov is larger": carnfx.js, 0 outside the fair) */+(CTL.calm?0:clamp((A.dog.speed-5)/4,0,1)*8+(S.zoomK||0)*6)/* (reduce motion: no push, no widening at a gallop) */,4,dt);camera.updateProjectionMatrix();
}

// ---------------------------------------------------------------- gamepad
/* the sticks (controls.js: dead zones, a soft curve, speed and invert from Settings); its buttons arrive as the keys they stand for */
function readPad(){return padMove();}

await brk('camera');
// ---------------------------------------------------------------- main loop
const _hv=new THREE.Vector3(),_hm=new THREE.Matrix4(),_hfr=new THREE.Frustum();let FT=0,hudStill=0,galT=0;const clock=new THREE.Clock();let frame=0,fpsAcc=0,fpsN=0,fps=60;
// automatic resolution: when the frame rate sags well below the screen's refresh, render a little coarser (up to ×1.6);
// climb back once there's headroom. Changes at most every 3 s so it never pumps.
/* it steers by what the GPU itself takes per frame (a timer query round the render), aiming at 60 fps: a coarser picture only helps when the
   GPU is what's slow, so a frame held up by the CPU never costs any sharpness, and a 120 Hz screen running at 60+ is left at full resolution.
   Small steps (0.08), up as soon as the GPU nears the 16.7 ms budget, back down only after 2 s with plenty of room. */
const GT={gl:null,ext:null,q:[],cur:null,sum:0,n:0,avg:0};window.__mikoGT=GT;
function gpuBegin(){if(GT.ext===null){GT.gl=renderer.getContext();GT.ext=GT.gl.getExtension('EXT_disjoint_timer_query_webgl2')||false;}if(!GT.ext||GT.cur||GT.q.length>4)return;
  GT.cur=GT.gl.createQuery();GT.gl.beginQuery(GT.ext.TIME_ELAPSED_EXT,GT.cur);}
function gpuEnd(){const gl=GT.gl,ext=GT.ext;if(!ext)return;if(GT.cur){gl.endQuery(ext.TIME_ELAPSED_EXT);GT.q.push(GT.cur);GT.cur=null;}
  while(GT.q.length&&gl.getQueryParameter(GT.q[0],gl.QUERY_RESULT_AVAILABLE)){const q=GT.q.shift();if(!gl.getParameter(ext.GPU_DISJOINT_EXT)){GT.sum+=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;GT.n++;}gl.deleteQuery(q);}}
const HL2={d:new V3(),p:new V3(1e9,0,0)};const RAWT={l:0,m:1e9};/* (the shortest time between two calls of the screen in this half second: its own speed, whatever the game makes of it) */
let resCool=6,hz=60,lowN=0,highN=0,resCeil=9,resCeilT=0,cpuAcc=0,cpuN=0,missN=0,frN=0,dprCool=4,dprCeil=9,dprCeilT=0,dprBad=0,dprGood=0;
/* the town's scale (core.js RES): the GPU timer can't steer it here (the GPU clocks itself down when it has room, so a light frame reads
   as slow), so it is steered by the frame rate itself against the player's target (Settings → Picture), and only when the CPU isn't what holds
   the frame (then a coarser picture would buy nothing). Down at once when frames are missed (0.05, 0.1 when far off), the scale that missed is
   remembered for 12 s; up a step after 2 s on target. The pixel looks (STYLE_PIX) keep the old steer (resMul). */
function autoRes(f){const g=GT.n?GT.sum/GT.n:0;GT.avg=g;GT.sum=0;GT.n=0;const cpu=cpuN?cpuAcc/cpuN:0;cpuAcc=0;cpuN=0;GT.cpu=cpu;if(f<12)return;// a minimised / background window is throttled to ~1 fps: not a real slowdown
  hz=Math.max(hz*0.995,Math.min(RAWT.m<1e8?1000/RAWT.m:f,240));RAWT.m=1e9;if(g>0&&g>500/f)hz=Math.max(hz,60);/* (2026-12-29: it was read off the game's own rate: held up by the graphics for half a minute, the goal sank to that rate, "reached" it and made the picture sharper, so slower still) */if(!started||document.hidden)return;resCool-=0.5;resCeilT-=0.5;if(resCeilT<=0)resCeil=9;
  if(S.forceW)return;
  if(GT.cap!==FEEL.cap){if(GT.cap&&FEEL.cap<50){RES.scale=RES.max;RES.dprNow=RES.dpr;resCeil=dprCeil=9;resCool=2;lowN=0;resize();}GT.cap=FEEL.cap;}/* (2026-12-29: from 60 back to 30 the picture is at its sharpest at once, not step by step over a minute) */
  if(!S.legacyRes&&!curStylePix()){const tgt=Math.min(RES.tgt,hz*0.97,FEEL.cap*0.97),budget=1000/tgt;GT.tgt=tgt;
    /* (2026-12-25, the owner: "minimum 60fps with max graphics") 60 comes first, the sharpness takes what is left: it is given up only when the GPU's
       own time is near the game code's or over it. Measured in Nuit claire at the fair: 17 ms a frame at full sharpness, 14 at the floor. ("No
       glasses" keeps one small size of its own, so it says nothing about this) */
    const gpuLate=!(g>0)||g>cpu*0.8;GT.late=gpuLate;
    /* the screen's scale (core.js RES.dprNow, Balanced, 60 fps round 3): steered by the frames that missed 60 in this half second (main loop:
       missN), never the average (half the frames at 8 ms and half at 25 average 60). Down a step only with the town's scale already at its
       floor and the CPU well inside a frame (a sharper or softer screen changes nothing when the CPU is late); up a step after 4 s clean, never
       back to a step that missed within 20 s */
    const ms=missN/Math.max(1,frN);missN=0;frN=0;GT.miss=ms;dprCool-=0.5;dprCeilT-=0.5;if(dprCeilT<=0)dprCeil=9;
    const dyn=!S.noDynDpr&&RES.dprMin<RES.dpr,dn=resDpr();
    /* (2026-12-25: up again too when the average is safely over the goal and the GPU has room: "none missed for 4 s" never came where the game code is late now and then, so the picture stayed at its softest at 77 frames a second) */
    if(dyn){if(ms>0.05&&RES.scale<=RES.min+1e-3&&(cpu<13||g>cpu*1.5)&&gpuLate&&f<tgt*0.98)dprBad++;else dprBad=0;if(ms<0.01||(g>0&&g<(FEEL.cap<50?20:11)&&f>=tgt*(FEEL.cap<50?1:1.04))/* (held at 30: 4% over never comes, a frame has 33 ms) */)dprGood++;else dprGood=0;
      if(dprCool<=0&&dprBad>=2&&dn>RES.dprMin){dprCeil=dn;dprCeilT=20;const far=f<tgt*0.8;/* (2026-12-27: two steps at once and no long wait when far under: a full-size window took 18 s to come up to 60 at Place Jacques-Cartier) */RES.dprNow=Math.max(RES.dprMin,+(dn-(far?0.25:0.125)).toFixed(3));resize();dprCool=far?0.5:1.5;dprBad=0;dprGood=0;return;}
      const slow30=FEEL.cap<50&&g<28;/* (2026-12-29: at 30 there is room to spare: the sharpness comes back in seconds, not a minute) */if(dprCool<=0&&dprGood>=(slow30?2:8)&&dn<RES.dpr&&dn+0.125<dprCeil-0.001){RES.dprNow=Math.min(RES.dpr,+(dn+0.125).toFixed(3));resize();dprCool=slow30?0.5:2;dprGood=0;return;}}
    if(f<tgt*0.93){lowN++;highN=0;}else if(f>=tgt*0.985){highN++;lowN=0;}else{lowN=0;highN=0;}if(resCool>0)return;
    if(dyn&&resDpr()<RES.dpr)highN=0;/* (the screen's own sharpness comes back before the town's scale goes up) */
    if(lowN>=1&&RES.scale>RES.min&&gpuLate&&(cpu<budget*0.85||1000/f>cpu*1.2+1)){/* (the frames come slower than the CPU makes them: the GPU is what's late) */const st=f<tgt*0.7?0.15:0.05;resCeil=RES.scale;resCeilT=12;RES.scale=Math.max(RES.min,+(RES.scale-st).toFixed(3));resize();resCool=1;lowN=0;}
    else if((highN>=(FEEL.cap<50&&g<28?2:4)||(!gpuLate&&lowN>=4))&&RES.scale<RES.max&&RES.scale+0.05<resCeil-0.001){/* (or the code is what's late: the sharpness comes back, it costs nothing there) */RES.scale=Math.min(RES.max,+(RES.scale+0.05).toFixed(3));resize();resCool=1.5;highN=0;lowN=0;}return;}
  if(curStylePix()&&!S.legacyRes)return;/* (a pair's own pixel look is never steered: its pixels stay one size) */
  if(g>0){if(g>10)lowN++;else lowN=0;if(g<7)highN++;else highN=0;/* (the GPU's share kept under ~10 ms: with the compositor and the browser's own work on top, that is what holds 60 on a 120 Hz screen; 14.5 let frames slip to 17-18 ms) */if(resCool>0)return;
    if(lowN>=1&&S.resMul<1.6){S.resMul=Math.min(1.6,S.resMul+(g>15?0.16:0.08));resize();resCool=1;lowN=0;highN=0;}
    else if(highN>=4&&S.resMul>1){S.resMul=Math.max(1,S.resMul-0.08);resize();resCool=2;highN=0;}return;}
  /* no GPU timer: by the frame rate, against 60 (not the screen's refresh) */
  const tgt=Math.min(hz,60);if(f<tgt*0.9)lowN++;else lowN=0;if(f>tgt*0.98)highN++;else highN=0;if(resCool>0)return;
  if(lowN>=3&&S.resMul<1.6){S.resMul=Math.min(1.6,S.resMul+0.1);resize();resCool=3;lowN=0;}
  else if(highN>=10&&S.resMul>1){S.resMul=Math.max(1,S.resMul-0.1);resize();resCool=3;highN=0;}}
/* frame profiler (off unless __mikoPF.on): CPU ms per stage of the frame, summed until read */
const PF=window.__mikoPF={on:false,acc:new Float64Array(12),n:0,names:['pre','dog','world','npc','fx','anim','cam','lights','audio','cull','render']};let pft=0;function pm(i){if(!PF.on)return;const n=performance.now();if(i>=0)PF.acc[i]+=n-pft;else PF.n++;pft=n;}
/* (2026-12-13, the owner: "fix the jitteryness of the model") the step is the display's own: the frame's rAF timestamp, not the clock read
   whenever the callback happens to run (a millisecond or two late or early each frame, Miko moved by that much more or less than the screen
   advanced: her stride and the camera shook at speed). S.noRafDt: the old clock */
const RAFT={ts:-1};function stepDt(ts){const g=clock.getDelta();let d=g;if(!S.noRafDt&&typeof ts==='number'&&RAFT.ts>=0&&ts>RAFT.ts)d=(ts-RAFT.ts)/1000;RAFT.ts=typeof ts==='number'?ts:-1;return Math.min(d,0.05);}
function tick(ts){
  requestAnimationFrame(tick);if(typeof ts==='number'){const iv=ts-RAWT.l;RAWT.l=ts;if(iv>3&&iv<RAWT.m)RAWT.m=iv;}if(capped(ts))return;/* (2026-12-29, the owner: "start at 30fps but have a switch to 60fps in settings": feel.js) */if(window.__mstageIdle&&window.__mstageIdle(started))return;/* (2026-12-14, the owner: the menu its own scene) nothing updated or drawn while the menu's stage hides the town (js/menustage.js) */pm(-1);const tk0=performance.now();
  if(ui.map&&started){const r=stepDt(ts);frame++;if(!radioOpen())navCursorTick(r);mapTick(r);return;}/* the map is open: the town holds still (no updates, no new frame), only the map keeps drawing; the last frame stays blurred behind it */
  const rdt0=stepDt(ts),rdt=S.fixedDt||rdt0;const dt=rdt*timeScale*(S.slowMo||1);/* (S.slowMo: a find's moment, discovery.js) */S.time+=dt;const T=S.time;if(S.preFrame)S.preFrame(dt);frame++;if(!VIBE.freeze)FT=T;uTime.value=FT;/* (FROZEN TIME: every shader's clock stops — water, flags, clouds, rain) */fpsAcc+=rdt;fpsN++;frN++;if(rdt0*1000>(FEEL.cap<50?1350/FEEL.cap:hz>90?17.5:Math.max(17.5,1500/hz)))missN++;/* (a frame that missed 60: on a 120 Hz screen anything past one 60 fps slot, on a 60 Hz one a whole frame dropped) */if(fpsAcc>0.5){fps=fpsN/fpsAcc;fpsAcc=0;fpsN=0;autoRes(fps);}
  updateFlicker(T);A.shadowsBegin();fxBegin();pm(0);
  // --- input -> Miko
  let ix=0,iy=0;const k=(started&&!S.montage&&!S.waking&&!S.noKeys&&!S.dreamLock&&!S.camHold&&!anyUI()&&!S.fly&&!S.scope&&!S.tvFocus&&!S.homeUI&&!mainMenuOpen())?keys:{};
  if(k.KeyW||k.ArrowUp)iy+=1;if(k.KeyS||k.ArrowDown)iy-=1;if(k.KeyA||k.ArrowLeft)ix-=1;if(k.KeyD||k.ArrowRight)ix+=1;
  let run=runOf(!!(k.ShiftLeft||k.ShiftRight),A.dog.speed,rdt),sneak=k.KeyC||k.ControlLeft,jump=k.Space,sniff=k.KeyF;
  const tp=started&&!anyUI()&&!S.waking&&!S.noKeys&&!S.dreamLock&&!S.camHold&&!S.fly&&!S.scope&&!S.tvFocus&&!S.homeUI&&!mainMenuOpen()?readTouch():null;if(tp){ix+=tp.x;iy+=tp.y;run=run||tp.run;}/* the touch stick (touch.js): analog, a full push runs */
  const gp=started&&!anyUI()&&!S.waking?readPad():null;if(gp){if(!S.noKeys){ix+=gp.x;iy-=gp.y;}const c=stick(gp.cx,gp.cy,rdt);camYaw-=c.x*rdt*2.4;camPitch=clamp(camPitch+c.y*rdt*1.6,-0.3,1.3);if(gp.cx||gp.cy)lastMouse=performance.now();}
  if(S.waking||S.fly)lookStop();else{const l=lookOut(rdt);if(l.x||l.y){camYaw-=l.x*0.0028;camPitch=clamp(camPitch+l.y*0.0022,-0.3,1.3);lastMouse=performance.now();}}
  const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw);let dx=fx*iy+(-fz)*ix,dz=fz*iy+fx*ix;const il=Math.hypot(dx,dz);if(il>1){dx/=il;dz/=il;}
  let mg=Math.min(1,il);if(S.auto){if((il>0.05||jump)&&!S.noKeys)S.auto=null;else if(started&&!anyUI()&&!S.waking){const a=S.auto(dt);if(a){dx=a.dx;dz=a.dz;mg=a.mag;}else S.auto=null;}}/* (onboard.js: her own way down from the bed after the waking; a key of yours and she's yours) */
  /* (2026-12-29) a pad has no Sit: jump held half a second takes off where flying is hers, down held on the ground lands */
  if(padOn()&&!S.cine){PFLY.t=jump&&!S.mikoFly&&S.canFly&&!S.indoor&&!S.fly?PFLY.t+rdt:0;if(PFLY.t>0.5){PFLY.t=0;vFly();}PFLY.d=S.mikoFly&&sneak&&!jump&&A.dog.vy>=0?PFLY.d+rdt:0;if(PFLY.d>0.5){PFLY.d=-1.5;vFly();}}
  A.updateDog(dt,T,{dx,dz,mag:mg,run,sneak,jump,sniff});focusTick(rdt,!!sniff,started&&!anyUI()&&!S.waking);if(started)todoTick();/* (2026-12-29: focusmode.js, todo.js) */pm(1);
  if(started&&!S.indoor&&!S.fly&&!S.mikoFly&&!S.cine){const p=A.dog.pos;if(p.y<heightAt(p.x,p.z)+2&&Wm.mikoTrapped(p.x,p.z,p.y)){const o=Wm.holeOut(p.x,p.z);if(o){p.set(o[0],heightAt(o[0],o[1])+0.05,o[1]);A.dog.vy=0;console.info('[holes] Miko set down out of a closed place at',o.map(v=>+v.toFixed(1)));}}}/* (an old save, a teleport, a landing: never left in a closed hole) */
  if(started){updateHome(rdt);updateRides(rdt);}if(started&&S.dreamTick)S.dreamTick(rdt,dt);if(started&&S.questTick)S.questTick(rdt,dt);if(started&&S.gossipTick)S.gossipTick(rdt);/* (2026-12-13, the owner: quests) the ten friends and their quests, quests.js *//* (2026-12-13, the owner: sleep and the dream, dream.js) */
  if(started&&!S.cine&&!S.dreamOn)updateExplore(dt,A.dog.pos);/* (2026-12-13, the owner: sleep and the dream: no finds in a dream) *//* (it keeps to itself indoors, but the first night's note can show at home) */
  if(started&&!S.cine&&!S.dreamOn)tickStats(dt,A.dog.pos,S.fly||S.mikoFly||!!A.dog.ride);
  // home: walking out of the flat's front door brings Miko down to the street
  doorStep(rdt);/* a step from the front door and she's out (the opening can hold the door: glasses first) */
  if(domoStep(rdt,started&&!S.fly&&!S.mikoFly&&!S.dreamOn&&!S.cine&&!limboT&&!A.dog.ride))dipTo(walkInHome);/* and in by the street door */
  // sniff: a faint scent drifts from Miko's nose toward the nearest place not found yet (a dog's way of pointing; no words)
  if(A.dog.sniff>0.6&&!S.indoor&&!A.dog.sniffOn)TIP.ev('sniff');A.dog.sniffOn=A.dog.sniff>0.6;/* (2026-12-13, the owner: learn-by-doing tips) */
  if(A.dog.sniff>0.6&&!(A.dog.eatT>0)){A.dog.sniffT=(A.dog.sniffT||0)-dt;/* (not while she drinks: wow.js's water bowl) */if(A.dog.sniffT<0){A.dog.sniffT=0.07;const tgt=S.indoor?null:nearestUnfound(A.dog.pos.x,A.dog.pos.z);
    if(tgt){const ddx=tgt.x-A.dog.pos.x,ddz=tgt.z-A.dog.pos.z,dl=Math.hypot(ddx,ddz)||1;A.spawn({type:'scent',x:A.dog.pos.x+Math.sin(A.dog.yaw)*0.35,y:A.dog.pos.y+0.15,z:A.dog.pos.z+Math.cos(A.dog.yaw)*0.35,vx:ddx/dl*2.4,vy:0.05,vz:ddz/dl*2.4,life:1.8,t:0,ph:Math.random()*10});}}}
  if(A.dog.snBurst){if(A.dog.sniff>0.6)sfx('sniff',undefined,undefined,A.dog.snBurst);A.dog.snBurst=null;}/* (2026-12-14: her sniffs in bursts, as her nose dips: actors.js) */
  scentTrail(rdt,T);/* (in real time while the nose slows the world) */
  $('scent').style.opacity=0;
  // --- NPCs
  A.dog.radioWant=radioOpen();A.dog.invWant=specsOpen();
  const wdt=VIBE.freeze?0:dt;/* (the world's own clock: stopped in FROZEN TIME, Miko's keeps going) */
  /* (2026-12-29, the owner: the opening "has to be light weight... cause its painfully laggy") S.light, onboard.js: the opening at home. The town past the glass stands still, four floors down: nothing in it moves but every sixth frame */
  const rest=S.light&&S.indoor,town=!rest||frame%6===0,wd6=rest?wdt*6:wdt;if(town){updateFireworks(wd6);updateDrones(wd6);updatePortTrain(wd6);updateXing(wd6);updateTrains(wd6);updatePlane(wd6);updateShipFX(wd6);updateSailing(wd6);updateDetails(wd6);updateFestival(wd6);}if(started)updateEvents(dt,T);if(town)Wm.updateBridge(FT);updateVibeFX(dt,T);if(started)updateWow(dt,T);
  if(frame%15===0){const cap=document.getElementById('gravcap');const on=started&&compMat.uniforms.mode.value>5.5&&compMat.uniforms.mode.value<6.5;cap.style.display=on?'block':'none';document.body.classList.toggle('grav',on);
    if(on){const sn=Wm.streetAt(A.dog.pos.x,A.dog.pos.z);const zn=Wm.ZONE_NAMES[Wm.zoneAt(A.dog.pos.x,A.dog.pos.z)];const t=S.indoor?'Home':(sn||(zn?zn[0]:'Montréal'));if(cap.textContent!==t)cap.textContent=t;}}
  if(frame%15===0&&started){document.body.classList.toggle('moving',A.dog.speed>0.6);hudStill=A.dog.speed<0.3?hudStill+0.25:0;if(A.dog.speed>7)galT+=0.25;else if(A.dog.speed<0.6&&galT>5&&!S.indoor){A.audioQ.push(['pant',A.dog.pos.x,A.dog.pos.z]);galT=0;}else if(A.dog.speed<2)galT=Math.max(0,galT-0.1);/* (after a long gallop, a stop: Miko catches his breath) */document.body.classList.toggle('idlehud',hudStill>3);/* (the corner chips fade back while Miko is on the move; the quieter ones only come out once he's stood still a moment) */const sn=S.indoor?'Home':Wm.streetAt(A.dog.pos.x,A.dog.pos.z);const el=document.getElementById('street');if(sn&&sn!==el.dataset.n){el.dataset.n=sn;el.querySelector('b').textContent=sn;const zn=Wm.ZONE_NAMES[Wm.zoneAt(A.dog.pos.x,A.dog.pos.z)];el.querySelector('span').textContent='';void zn;}el.classList.toggle('on',!!sn&&S.hud!==false);}
  /* BLOSSOM's stop-motion: the town's people, animals, carriages and cars move only so many times a second while the camera (and Miko) stay smooth */
  pm(2);let ndt=dt;if(VIBE.freeze)ndt=0;else if(VIBE.stopMo){stopAcc+=dt;if(stopAcc<1/VIBE.stopMo)ndt=0;else{ndt=stopAcc;stopAcc=0;}}
  if(rest)ndt=frame%6===3?ndt*6:0;
  if(ndt>0){if(S.npcs){for(const c of A.critters)c.update(ndt,T);for(const b of A.birds)b.update(ndt,T);for(const c of A.cats)c.update(ndt,T);for(const p of A.people)p.update(ndt,T);for(const d of A.drones)d.update(ndt,T,startScan);for(const c of A.caleches)c.update(ndt,T);}
  A.updateCars(ndt,T);for(const p of A.planes)p.update(ndt,T);A.ferry.update(ndt,T);
  updateFauna(ndt,T);}
  A.events.bark=false;sigTick(VIBE.freeze?0:dt);/* (Step 4 signals: whatever has reached its listeners by now is handed over; FROZEN TIME holds it) */pm(3);
  // band animation
  for(const m of A.band){m.body.rotation.x=m.kind==='drums'?Math.abs(Math.sin(T*9))*0.12:Math.sin(T*3+m.ph)*0.06;m.body.rotation.z=Math.sin(T*1.5+m.ph)*0.05;}
  // bark ring
  A.ringT.v+=dt;const rk=A.ringT.v/0.7;A.ringFx.material.opacity=rk<1?(1-rk)*0.8:0;A.ringFx.scale.setScalar(0.2+rk*7);
  // --- lost lights
  for(const o of A.orbs){if(o.got&&o.t>1.2)continue;const bob=Math.sin(T*2+o.ph)*0.08;
    if(!o.got){if(Math.hypot(o.x-camera.position.x,o.z-camera.position.z)<260){A.fx.push(o.x,o.y+bob,o.z,0.35,1,0.9,0.6,1);A.fx.push(o.x,o.y+bob,o.z,1.6,1,0.7,0.3,0.35);A.fx.push(o.x,o.y+bob+3,o.z,0.8,1,0.85,0.5,0.25);for(let j=0;j<3;j++){const a=T*2.5+j*2.09+o.ph;A.fx.push(o.x+Math.cos(a)*0.28,o.y+bob+Math.sin(a*1.3)*0.1,o.z+Math.sin(a)*0.28,0.08,1,1,0.8,1);}}
      const d=Math.hypot(o.x-A.dog.pos.x,o.y-(A.dog.pos.y+0.3),o.z-A.dog.pos.z);if(d<0.6){o.got=true;o.t=0;A.saveOrbs();updateCount();sfx('chime');A.dog.happyT=2.5;compMat.uniforms.flash.value=0.08;const n=A.orbs.filter(q=>q.got).length;toast(`<b>${en(o.name)}</b> ${n} / ${A.orbs.length}`,3500);for(let j=0;j<40;j++)A.spawn({type:'spark',x:o.x,y:o.y,z:o.z,vx:R(-2,2),vy:R(0,3),vz:R(-2,2),life:R(0.6,1.4),t:0});
        if(n===A.orbs.length){sfx('win');const m=$('msg');m.textContent='Every light found.';m.style.opacity=1;setTimeout(()=>m.style.opacity=0,9000);}}}
    else{o.t+=dt;const kk=o.t/1.2;A.fx.push(lerp(o.x,A.dog.pos.x,kk),lerp(o.y,A.dog.pos.y+0.4,kk)+Math.sin(kk*PI)*0.6,lerp(o.z,A.dog.pos.z,kk),0.4*(1-kk),1,0.9,0.6,1);}}
  compMat.uniforms.flash.value=damp(compMat.uniforms.flash.value,0,4,dt);
  // --- particles & emitters
  // weather: it comes on its own (wxStep); no glasses set it, only the Seasons' winter (snow) and spring (showers more often)
  if(S.weather===undefined){try{S.grain=localStorage.getItem('miko.grain')==='1';}catch(_){}S.weather='clear';compMat.uniforms.grain.value=S.grain?1:0;S.rainAmt=0;}
  wxStep(dt);
  {const w=VIBE.key==='snow'||VIBE.key==='snownight'?1:0;S.mtSnow=damp(S.mtSnow??w,w,0.6,dt);Wm.setMountSnow(S.mtSnow);}/* Mount Royal: green woods, white under the winter looks */
  const wx=VIBE.snow?'snow':VIBE.rain?'rain':(S.weather||'clear');/* (SNOW GLOBE: it always snows) */skyClear.value=damp(skyClear.value,wx==='clear'?1:wx==='snow'?0.45:wx==='cloudy'?0.25:0.18,0.8,dt);S.rainAmt=damp(S.rainAmt,wx==='snow'?1:0,1.2,dt);S.rainOnly=damp(S.rainOnly||0,wx==='rain'?(VIBE.rain||S.storm?1:0.45):0,1.2,dt);/* (a shower is lighter than a storm) */
  if(wx!==SIGWX.k||!!S.storm!==SIGWX.storm){const was=SIGWX.k;SIGWX.k=wx;SIGWX.storm=!!S.storm;if(was!==null)sigEmit('weather',{kind:wx,storm:SIGWX.storm,was,src:'weather'});}/* (Step 4 signals: the weather says when it turns) */
  A.rain.uniforms.amt.value=S.indoor&&!S.montage&&!S.vibeOut?0:S.rainAmt;A.rain.uniforms.uC.value.copy(camera.position);A.rainL.uniforms.amt.value=(S.indoor&&!S.montage&&!S.vibeOut)||VIBE.freeze?0:S.rainOnly;A.rainL.uniforms.uC.value.copy(camera.position);
  AU.rainAmt=S.rainOnly;AU.snowAmt=S.rainAmt;Wm.GROUND_WET.value=wx==='rain'?Math.min(1,Wm.GROUND_WET.value+dt/(S.storm?25:45)):Math.max(0,Wm.GROUND_WET.value-dt/150);RAIN_U.value=S.indoor?0:S.rainOnly;/* (the ground gets wet over half a minute or so of rain, and takes a few minutes to dry) */{const sv=S.rainAmt>0.35;for(const m of A.TREE_SNOW)m.visible=sv;}S.raining=wx==='rain'||wx==='snow';
  if(frame%2===0){for(const s of SPOTS.steam){if(Math.abs(s[0]-A.dog.pos.x)>30||Math.abs(s[2]-A.dog.pos.z)>30)continue;if(Math.random()<0.45*(s[3]||1)){if(s[3]===3)A.spawn({type:'jet',x:s[0],y:0.1,z:s[2],vx:R(-0.2,0.2),vy:R(3,4.5),vz:R(-0.2,0.2),life:1.2,t:0});else A.spawn({type:'steam',x:s[0]+R(-0.15,0.15),y:s[1],z:s[2]+R(-0.15,0.15),vx:R(-0.1,0.1)+0.1,vy:R(0.4,0.8),vz:R(-0.1,0.1),life:R(2,3.5),t:0,s:R(0.3,0.6)});}}
    for(const s of SPOTS.drip){if(Math.abs(s[0]-A.dog.pos.x)>18||Math.abs(s[2]-A.dog.pos.z)>18)continue;if(Math.random()<0.05)A.spawn({type:'drip',x:s[0],y:s[1],z:s[2],vy:0,life:3,t:0});}}
  if(S.rainAmt>0.1&&frame%3===0&&A.dog.speed>2&&Math.random()<0.5)A.spawn({type:'splashp',x:A.dog.pos.x,y:A.dog.pos.y+0.02,z:A.dog.pos.z,vx:R(-0.6,0.6),vy:R(0.6,1.2),vz:R(-0.6,0.6),life:0.4,t:0,g:A.dog.pos.y});
  const P=A.particles;
  for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.life){P.splice(i,1);continue;}const kk=p.t/p.life;
    switch(p.type){
      case 'heart':{const tt=p.t-(p.d||0);if(tt<0)break;const k2=tt/(p.life-(p.d||0));p.x+=(p.vx+Math.sin(tt*2.6+p.ph)*0.12)*dt;p.y+=p.vy*dt*(1-k2*0.5);p.z+=(p.vz+Math.cos(tt*2.2+p.ph)*0.1)*dt;
        const pop=k2<0.12?(1-Math.pow(1-k2/0.12,3))*1.18:k2<0.2?1.18-(k2-0.12)/0.08*0.18:1;A.heartFx.push(p.x,p.y,p.z,p.s*pop,1,1,1,0.95*Math.min(1,(1-k2)*2.2));break;}
      case 'breath':p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=1-dt*1.6;p.vz*=1-dt*1.6;p.vy+=dt*0.08;A.softFx.push(p.x,p.y,p.z,p.s*(0.6+kk*2.2),0.88,0.92,1,0.42*Math.sin(Math.min(1,kk*4)*PI*0.5)*(1-kk));break;/* (her breath in the cold, wow.js) */
      case 'steam':p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx+=dt*(0.05+WD.x*0.5);p.vz+=dt*WD.z*0.5;A.softFx.push(p.x,p.y,p.z,p.s*(1+kk*2.5),0.55,0.55,0.66,0.22*Math.sin(kk*PI));break;
      case 'jet':p.vy-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;A.fx.push(p.x,p.y,p.z,0.12,0.5,0.85,1,0.7*(1-kk));break;
      case 'drip':p.vy-=9.8*dt;p.y+=p.vy*dt;if(p.y<heightAt(p.x,p.z)+0.02){p.t=p.life;}A.fx.push(p.x,p.y,p.z,0.04,0.5,0.6,0.8,0.8);break;
      case 'splashp':p.vy-=9.8*dt;p.x+=p.vx*dt;p.y=Math.max(p.g||0,p.y+p.vy*dt);p.z+=p.vz*dt;A.fx.push(p.x,p.y,p.z,0.03,0.5,0.55,0.75,0.8*(1-kk));break;
      case 'spark':p.vy-=4*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=0.97;p.vz*=0.97;A.fx.push(p.x,p.y,p.z,0.07*(1-kk),1,0.85,0.5,1);break;
      case 'scent':p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=Math.sin(p.t*6+p.ph)*0.005+p.vy*dt;A.fx.push(p.x+Math.sin(p.t*5+p.ph)*0.08,p.y,p.z,0.07*Math.sin(kk*PI)+0.02,1,0.8,0.35,0.9*Math.sin(kk*PI));break;
      case 'heart':p.y+=p.vy*dt;for(const [ox,oy,s] of [[0,0,0.12],[-0.03,0.03,0.07],[0.03,0.03,0.07]])A.fx.push(p.x+ox,p.y+oy,p.z,s,1,0.4,0.7,Math.sin(kk*PI));break;
      case 'flash':A.fx.push(p.x,p.y,p.z,2.5,1,1,1,1-kk);break;
    }}
  // fireflies/motes around Miko (more on the mountain & parks)
  const mnt=terrainRaw(A.dog.pos.x,A.dog.pos.z)>2||maskAt(A.dog.pos.x,A.dog.pos.z)===M.PARK;
  for(let i=0;i<(mnt?motes.length:90);i++){const m=motes[i];m.ph+=dt*m.sp;const x=A.dog.pos.x+((m.ox+T*0.3)%80+80)%80-40+Math.sin(m.ph)*0.6,z=A.dog.pos.z+((m.oz)%80+80)%80-40+Math.cos(m.ph*0.8)*0.6;const y=heightAt(x,z)+m.oy+Math.sin(m.ph*1.7)*0.3;const tw=0.5+0.5*Math.sin(m.ph*4);A.fx.push(x,y,z,0.06+tw*0.04,m.c[0],m.c[1],m.c[2],0.6*tw);}
  if(mnt&&Math.random()<0.3)A.spawn({type:'leaf',x:A.dog.pos.x+R(-15,15),y:A.dog.pos.y+R(5,9),z:A.dog.pos.z+R(-15,15),life:8,t:0,ph:Math.random()*10,c:[[1,0.45,0.15],[1,0.75,0.2],[0.8,0.25,0.15]][Math.floor(Math.random()*3)]});
  for(const p of P)if(p.type==='leaf'){p.y-=dt*0.6;p.x+=Math.sin(p.t*1.3+p.ph)*dt*0.5;p.z+=Math.cos(p.t+p.ph)*dt*0.3;A.leafFx.push(p.x,p.y,p.z,0.09,p.c[0],p.c[1],p.c[2],0.9);if(p.y<heightAt(p.x,p.z))p.t=p.life;}
  // flying cars
  for(const c of flyCars){c.a+=c.sp*dt;const x=SKY_CENTER[0]+Math.cos(c.a)*c.r,z=SKY_CENTER[1]+Math.sin(c.a)*c.r;A.fx.push(x,c.h,z,2,c.col[0],c.col[1],c.col[2],1);for(let j=1;j<5;j++){const a2=c.a-c.sp*j*0.08;A.fx.push(SKY_CENTER[0]+Math.cos(a2)*c.r,c.h,SKY_CENTER[1]+Math.sin(a2)*c.r,1.6-j*0.25,c.col[0],c.col[1]*0.6,c.col[2]*0.8,0.4-j*0.08);}}
  // airport approach rabbit lights
  if(ANIM.approach){const n=ANIM.approach.length,ph=(T*2)%1;ANIM.approach.forEach((q,i)=>{const on=Math.abs(i/n-(1-ph))<0.06;A.fx.push(q[0],q[1]+0.5,q[2],on?4:0.8,1,1,1,on?1:0.4);});}
  // metro station markers pulse
  for(const s of STATIONS){if(Math.abs(s.x-A.dog.pos.x)<120&&Math.abs(s.z-A.dog.pos.z)<120)A.fx.push(s.x,s.y+0.3,s.z+4.5,1.2+Math.sin(T*3)*0.3,0.3,0.55,1,0.35);}
  A.fx.end();A.softFx.end();A.leafFx.end();A.heartFx.end();pm(4);
  // --- world animation
  if(ANIM.ferris){ANIM.ferris.wheel.rotation.z=T*0.05;for(const g of ANIM.ferris.gond)g.rotation.z=-T*0.05;if(ANIM.ferris.spin)ANIM.ferris.spin(T*0.05);}
  if(ANIM.pvm)ANIM.pvm.rotation.y=T*0.6;
  if(ANIM.biosphere)ANIM.biosphere.wire.rotation.y=T*0.01;
  for(const b of A.belugas){const u=b.userData;const a=T*u.sp*0.04+u.ph;b.position.set(u.cx+Math.cos(a)*u.r,u.h+Math.sin(T*0.3+u.ph)*3,u.cz+Math.sin(a)*u.r*0.5);b.rotation.y=-a+(u.sp>0?0:PI);}
  const tl=T%24;for(const t of TRAFFIC){if(!t.mat)continue;const green=t.ns===(tl<12);const ph=tl%12;t.mat.color.setRGB(green&&ph<9?0.2:green?2.6:2.8,green&&ph<9?2.6:green?1.6:0.2,green&&ph<9?1:0.2);}
  updateTalk(dt);
  for(const b of A.bubbles){if(!b.s.visible)continue;b.t+=dt;b.s.position.y=b.base+b.t*0.12;b.s.material.opacity=b.t<0.2?b.t/0.2:b.t>2.2?Math.max(0,1-(b.t-2.2)/0.4):1;if(b.t>2.6)b.s.visible=false;}
  if(WATER.tex){WATER.tex.offset.x=T*0.004;WATER.tex.offset.y=T*0.006;}if(WATER.mat)WATER.mat.color.setHex(VIBE.water);/* each pair of glasses has its own river */
  A.updateRipples(dt);updateRipplesOf(dt);/* (ripples.js: the steps on the wet ground) */A.updatePaws(dt);A.shadowsEnd();pm(5);
  // --- the hour (daytime.js): the clock runs while playing (held on the menu and through the opening's seasons; FROZEN TIME stops it)
  clockStep(started&&!S.montage&&!S.waking&&!mainMenuOpen()&&!VIBE.freeze?dt:0);applyTOD(TOD);updateFacadeLights(TOD,uTime.value);
  {const sd=TOD.d+TOD.g+TOD.b+1e-4;SKYT.uTod.value.set(Math.min(1,TOD.d+TOD.g+0.6*TOD.b),TOD.g/sd,TOD.b/sd,TODS.on?Math.max(TODS.k,SKYKEEP[SKY_U.value]||0):1);SKYT.uSunT.value.copy(TOD.sun);}
  /* TOTAL ECLIPSE (round 3): the black sun low where you look: 15 degrees up, ahead of the view, following its way slowly (a turn
     of the camera brings it round in a few seconds), so it is seen at the camera's own pitch, down the street, not lost behind the roofs */
  if(SKY_U.value===14){camera.getWorldDirection(_ecF);const ya=Math.atan2(_ecF.x,_ecF.z);if(ECL.a===null)ECL.a=ya;ECL.a+=angDiff(ECL.a,ya)*(1-Math.exp(-rdt/4));const el=0.26;SUN_U.value.set(Math.sin(ECL.a)*Math.cos(el),Math.sin(el),Math.cos(ECL.a)*Math.cos(el));}else ECL.a=null;
  {const hh=Math.floor(CLK.h);if(hh!==bizH){bizH=hh;setBizHour(CLK.h,dow());}S.crowdK=crowdAt(CLK.h);}/* (the shops open and shut on the hour; the crowd follows it) */
  // --- camera, fog, lights, halos
  updateCamCol(A.dog.pos.x,A.dog.pos.y,A.dog.pos.z);updateCamera(rdt,T);
  pm(6);const alt=Math.max(camera.position.y-heightAt(camera.position.x,camera.position.z)*0,0);const high=clamp((camera.position.y-8)/80,0,1);
  S.fogN=S.noAlive||S.indoor?0:fogNight()*(1-(S.rainAmt||0));FOGN.value=S.fogN;if(S.fogN>0.001){FOG_COL.lerp(FOGPALE.setRGB(...(TODS.look?FOGGY.c2:FOGGY.c)),S.fogN);scene.fog.color.copy(FOG_COL);}/* (a foggy night: daytime.js) */const fd=(S.fogBase*VIBE.fogMul+S.fogN*FOGGY.d)*lerp(1,0.45,high);scene.fog.density=fd;fogD.value=fd;
  if(Wm.ANIM.olyCables)Wm.ANIM.olyCables.visible=!!S.scope;/* the stadium's cables: too fine to see but through the telescope */
  {const sk=SKY_U.value,nightSky=((sk===0||sk===2||sk===10)&&(TODS.k>0.45||TOD.dayK<0.5))||(TOD.dayK<0.4&&sk!==13&&sk!==14&&sk!==5&&sk!==4&&sk!==9&&sk!==16);/* (the hour: the moon by night whatever the look, not by day) */moon.visible=moonHalo.visible=skyTick(nightSky,skyClear.value-2*(S.fogN||0))&&nightSky;meteorSys.pts.visible=(nightSky||sk===14)&&sk!==10;const red=sk===10;if(red!==moon.userData.red){moon.userData.red=red;moon.material.color.setRGB(...(red?[1.7,0.22,0.16]:[1.5,1.45,1.35]));moonHalo.material.color.setRGB(...(red?[0.24,0.015,0.015]:[0.2,0.22,0.27]));moon.scale.setScalar(red?1.6:1);}if(sk===9)needStarry();}moon.position.copy(camera.position).addScaledVector(moonDir,800);moon.lookAt(camera.position);moonHalo.position.copy(moon.position).addScaledVector(moonDir,1);moonHalo.lookAt(camera.position);
  const fcx=S.fly||S.vibeOut?camera.position.x:(A.dog.pos.x*2+camera.position.x)/3,fcz=S.fly||S.vibeOut?camera.position.z:(A.dog.pos.z*2+camera.position.z)/3;/* (the balcony film's camera out over the town: its lights round the lens) */
  updateLightPool(fcx,fcz);updateMeteors(VIBE.freeze?0:rdt);updateRocket(rdt,T);updateLanterns(VIBE.freeze?0:rdt);Wm.AURORA.value=0;/* no aurora: a regular city night */Wm.GROUND_SNOW.value=S.rainAmt||0;A.updateTrees();updateRealTrees();updateModels();
  updateAir(VIBE.freeze?0:rdt,FT);updateHorizon();updateIntro(rdt);
  camera.getWorldDirection(_hv);if(!S.noTurns&&rdt<0.021&&(frame&1)&&HL2.d.dot(_hv)>0.9995&&HL2.p.distanceToSquared(camera.position)<0.09){}else{HL2.d.copy(_hv);HL2.p.copy(camera.position);/* (2026-12-29, at 60: the glows stand still, so every second frame is enough, unless the view turns fast) */
  haloSys.begin();const hr=S.fly||S.vibeOut?600:260;const fo=VIBE.flickOn?(performance.now()-VIBE.flickOn)/1000:9;camera.getWorldDirection(_hv);const hcx=camera.position.x,hcy=camera.position.y,hcz=camera.position.z,hbk=!VIBE.curve;/* (a glow wholly behind the lens can't show: not pushed, not uploaded; half the town's 16 000 each frame) */const hfl=Math.hypot(_hv.x,_hv.z)||1;/* and one outside a side of the view (the frustum's four side planes, a margin of twice its size): ~a third more left out, none that shows. S.noHaloSide: off */const hsd=hbk&&!S.noHaloSide;if(hsd){camera.updateMatrixWorld();_hm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_hfr.setFromProjectionMatrix(_hm);}const HP=_hfr.planes,q0=HP[0].normal,q1=HP[1].normal,q2=HP[2].normal,q3=HP[3].normal,k0=HP[0].constant,k1=HP[1].constant,k2=HP[2].constant,k3=HP[3].constant;if(!VIBE.blackout&&!VIBE.echo)forHalosNear(camera.position.x,camera.position.z,hr*S.viewMul,h=>{if(hbk&&(h.x-hcx)*_hv.x+(h.y-hcy)*_hv.y+(h.z-hcz)*_hv.z<-h.size-2)return;if(hsd){const m=-2*h.size-1;if(q0.x*h.x+q0.y*h.y+q0.z*h.z+k0<m||q1.x*h.x+q1.y*h.y+q1.z*h.z+k1<m||q2.x*h.x+q2.y*h.y+q2.z*h.z+k2<m||q3.x*h.x+q3.y*h.y+q3.z*h.z+k3<m)return;}let a=h.a;if(fo<4)a*=fo<0.6+h.ph*0.3?0.04:fo<1.2+h.ph*0.3?(Math.random()<0.5?0.15:1):1;/* (TOTAL ECLIPSE: the street lamps come on, one by one, flickering) */if(h.flick>=0)a*=flickArr[h.flick];if(LW.on)a*=LW.k(h);/* (wow.js: the lamps coming on in a wave at dusk, the one that buzzes on Saint-Paul) */if(h.blink)a*=((T+h.ph)%1.6)<0.25?1:0.06;haloSys.push(h.x,h.y,h.z,h.size,h.r,h.g,h.b,LAMP.k>=0.999?a:a*(0.15+0.85*clamp((LAMP.k-h.ph*0.035)/0.12,0,1)))/* (the hour: by day a glow is faint; at dusk each comes on at its own moment) */;},hbk&&hfl>0.3?_hv.x/hfl:undefined,hbk&&hfl>0.3?_hv.z/hfl:undefined,hsd?HP:undefined);haloSys.end();}
  pm(7);// --- métro proximity
  nearStation=null;if(!S.fly)for(const s of STATIONS){if(Math.hypot(s.x-A.dog.pos.x,s.z-A.dog.pos.z)<5){nearStation=s;break;}}
  nearTaxi=null;if(!S.fly&&!S.indoor&&!taxi)for(const t of Wm.TAXI){if(Math.hypot(t.land[0]-A.dog.pos.x,t.land[1]-A.dog.pos.z)<4.5){nearTaxi=t;break;}}
  const pr=$('prompt');if(nearStation&&!ui.metro){pr.innerHTML=`<b>T</b> Metro ${en(nearStation.name)}`;pr.style.opacity=1;}else if(nearTaxi){pr.innerHTML=`<b>T</b> Water taxi ${nearTaxi.to}`;pr.style.opacity=1;}else pr.style.opacity=0;
  if(started)tipFrame(dt,il);/* (2026-12-13, the owner: learn-by-doing tips) */
  if(started){aerialTick(rdt);warmTick(rdt);}heatTick(rdt,started);zoomieTick(rdt,started,CTL.calm);/* (the zoomie and the trot; with the sound off too) */
  // --- audio mix by district
  if(AU.ctx){const z=currentZone();AU.zone=z;AU.indoor=!!S.indoor;setListener({x:A.dog.pos.x,z:A.dog.pos.z});
    let wat=0;for(let i=0;i<8;i++){const a=i*TAU/8;if(maskAt(A.dog.pos.x+Math.cos(a)*25,A.dog.pos.z+Math.sin(a)*25)===M.WATER)wat++;}AU.water=wat/8;
    AU.traffic=z==='down'?0.9:z==='east'||z==='res'||z==='multi'?0.45:z==='plat'||z==='village'||z==='china'?0.35:z==='old'?0.2:0.1;
    AU.highway=clamp(1-Math.min(Math.abs(A.dog.pos.x+880),Math.abs(A.dog.pos.z-400)+(A.dog.pos.x<-880?0:999))/120,0,1);
    AU.wind=clamp(terrainRaw(A.dog.pos.x,A.dog.pos.z)/50,0,1)+(camera.position.y>30?0.5:0)+(S.rainAmt||0)*0.35;AU.crickets=(S.weather==='clear'&&maskAt(A.dog.pos.x,A.dog.pos.z)===M.PARK)?0.5*(1-TOD.dayK):0;AU.dayK=TOD.dayK;/* (crickets at night; ambience.js: busier beds by day) */
    if(frame%60===0){AU.near=Wm.ambienceAt(A.dog.pos.x,A.dog.pos.z);AU.busy=A.busyAt(A.dog.pos.x,A.dog.pos.z);AU.near.water=AU.water;AU.spots=Wm.soundSpots(A.dog.pos.x,A.dog.pos.z);
      const mo=new Date(Date.now()+((window.__mikoMoon&&window.__mikoMoon.off)||0)).getMonth();AU.night=!VIBE.day;AU.cold=(S.rainAmt||0)>0.1||mo>=10||mo<=2;}/* (where the one-shots come from: audio.js; cold: November to March, or snow) */
    const nm=nearMain(A.dog.pos.x,A.dog.pos.z);AU.crowd=nm?0.85:(z==='old'?0.15:0.25);AU.traffic*=0.4;
    updateAmbience(dt,A.dog.pos.x,A.dog.pos.z,A.dog.pos.y);// recorded / synthesized beds by location (sound map)
    const JZ={down:0.95,old:0.9,china:0.6,village:0.3,plat:0.85,multi:0.8,canal:0.7,res:0.55,east:0.55,ind:0.35,air:0.2,mount:0.3};AU.jazzZone=(JZ[z]??0.6)*(nm?1.1:0.45);
    const st=ANIM.stage;AU.jazzBoost=st?clamp(1-Math.hypot(st.cx-A.dog.pos.x,st.cz-A.dog.pos.z)/90,0,1)*0.9:0;
    AU.club=z==='village'?clamp(0.6-Math.abs(A.dog.pos.z-120)/80,0,0.6):0;const tt=ANIM.tamtams;AU.drums=tt?clamp(1-Math.hypot(tt.x-A.dog.pos.x,tt.z+14-A.dog.pos.z)/70,0,1):0;
    AU.nearChurch=churchNear(A.dog.pos.x,A.dog.pos.z);
    updateAudioMix(rdt);
    for(const a of A.audioQ)if(gate(a[0],a[1]))sfx(a[0],a[1],a[2],a[3]);}/* (2026-12-28: the scene's own sounds spaced out too, streetsound.js) */
  A.audioQ.length=0;
  pm(8);updateScan(rdt);updateZone(rdt);
  updateCull();updateSmallCull();pm(9);
  if(started)NV.updateNav(rdt,T);if(ui.map&&!radioOpen())navCursorTick(rdt);
  if(ui.map&&frame%10===0){if(mapIn)drawMapIndoor();else drawMapOverlay();}drawMiniMap();
  if(ui.dev&&frame%10===0){const fs=$('d_fest');if(fs&&!fs.dataset.drag){const ft=FEST.time();fs.max=Math.round(FEST.dur());fs.value=ft;festInfo(ft);}}
  if(ui.dev&&frame%10===0){const info=renderer.info.render;$('dstat')&&($('dstat').textContent=`fps ${fps.toFixed(0)}  calls ${info.calls}  tris ${(info.triangles/1000).toFixed(0)}k\npos ${A.dog.pos.x.toFixed(1)}, ${A.dog.pos.y.toFixed(1)}, ${A.dog.pos.z.toFixed(1)}\nzone ${currentZone()}  mask ${maskAt(A.dog.pos.x,A.dog.pos.z)}\ncam ${camera.position.x.toFixed(0)},${camera.position.y.toFixed(0)},${camera.position.z.toFixed(0)} ${S.fly?'[FLY]':''}\ncolliders ${colliders.length}  lights ${LIGHTS.length}  halos ${HALOS.length}`);}
  renderer.info.autoReset=false;renderer.info.reset();
  if(!filmUp()&&!coverUp())gpuBegin(),renderFrame(),gpuEnd();/* (not under the intro film: the loading screen hides the town, and drawing it there took GPU time the film needed) */pm(10);cpuAcc+=performance.now()-tk0;cpuN++;if(S.onFrame)S.onFrame();
}
/* (frame budget, 2026-12-12) the town is not drawn while something opaque covers the whole window: the ESC menu's still of the town (menu.js still(), drawn the moment it opens) or the TV in full screen. The last frame stays on the canvas under it. Was ~4 ms CPU and 12-18 ms GPU a frame for a picture no one saw */
function coverUp(){return document.body.classList.contains('tvfull')||(menuOpen()&&!!$('menu')?.classList.contains('hasstill'));}
const LDV=$('loading'),FILMV=$('introVid');function filmUp(){if(S.filmHold)return S.filmHold===1;/* (enterGame's hold: holdFilm) */return !started&&LDV&&LDV.style.display!=='none'&&LDV.style.opacity!=='0'&&FILMV&&FILMV.dataset.ok==='1'&&!REC;}/* the film fully covers the canvas (opaque, z 50) until enterGame fades it */
function fxBegin(){A.fx.begin();A.softFx.begin();A.leafFx.begin();A.heartFx.begin();}
window.__miko={season:i=>setSeason(i),clock:{CLK,TOD,setClock,TODS},nav:NV,route:NV.ROUTE,A,S,WATER,scene,THREE,camera,renderer,teleport,keys,setCam:(y,p,d)=>{camYaw=y;camPitch=p;camDist=d;if(S.indoor)camDistIn=d;camInit=false;lastMouse=performance.now()+1e5;},camFree:()=>{lastMouse=0;},fly,toggleFly,LANDMARKS,STATIONS,start,meteors,lanterns,dbg:{leaveHome:()=>{if(S.indoor)leaveHome();},walkIn:()=>{if(!S.indoor)dipTo(walkInHome);},cam:(dt,t)=>updateCamera(dt,t),camLift:()=>CAMH.lift,lantern:()=>{lanternT=0;},wish:()=>{wishT=0;}}};
window.__miko.dbg.phone=async()=>(await import('./phone/phone.js')).openPhone();/* (2026-12-13, the owner: smiphone) the phone, loaded the first time it's asked for (the inventory opens it in play) */
import('./uiink_subs.js').catch(()=>{});/* (2026-12-14, the owner: the dialogue subtitles in ink too) */
await brk('main loop');{const t=performance.now(),tx=new Set(),see=v=>{if(v&&v.isTexture&&!v.isRenderTargetTexture)tx.add(v);};scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms){for(const k in m)see(m[k]);if(m.uniforms)for(const k in m.uniforms)see(m.uniforms[k]&&m.uniforms[k].value);}});
  let n=0;for(const x of tx){if(!x.image)continue;try{renderer.initTexture(x);n++;}catch(e){}window.__ldStep?.('tex',n/tx.size);await brk('texture '+(x.name||n));}
  window.__ldStep?.('compile');try{(await import('./mikoghost.js')).ghost();}catch(e){console.warn('[ghost]',e);}/* (the memory's Miko, its looks compiled with the rest) */{const hid=[];scene.traverse(o=>{if(!o.visible&&!o.isLight){hid.push(o);o.visible=true;}});/* (never the lights: the pool's 10 spare point lights shown made every program for 17 lights, and the first frame of play then compiled ~120 more for the real 7, a 1.7 s freeze as the film faded) *//* (the culled parts too: their programs would be linked the first time they show) */const c=compileRT();for(const o of hid)o.visible=false;try{await c;}catch(e){}}try{await (await import('./core.js')).warmPost();}catch(e){}
  {/* then the town drawn once from where the camera stands into a 1×1 target, a slice of it per task: whatever the first real frame would still have uploaded or linked happens here, between keys */
    const rt=new THREE.WebGLRenderTarget(1,1),all=scene.children.slice(),st=all.map(o=>[o.visible]),prev=renderer.getRenderTarget();
    for(const o of all)if(!o.isLight)o.visible=false;/* (the lights stay as they are in every slice: the programs are keyed on how many there are) */for(let i=0,n=4;i<all.length;i+=n,n=Math.min(48,n*2)){const sl=all.slice(i,i+n);sl.forEach((o,j)=>{o.visible=st[i+j][0];});
      renderer.setRenderTarget(rt);try{renderer.render(scene,camera);}catch(e){}renderer.setRenderTarget(prev);for(const o of sl)if(!o.isLight)o.visible=false;window.__ldStep?.('warm',(i+n)/all.length);await brk('warm '+i);}
    all.forEach((o,i)=>{o.visible=st[i][0];});rt.dispose();}console.info('[boot] textures uploaded one by one:',n,'and shaders compiled off the main thread',Math.round(performance.now()-t),'ms');}/* (the first frame used to upload and compile it all in one go: a ~1.7 s freeze under the menu) */window.__ldStep?.('body');_bodyDone();tick();
