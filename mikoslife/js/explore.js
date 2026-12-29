// Exploration: the 15 iconic places of Miko's Montréal. Each one earns its own pair of glasses (with that place's look);
// 5 places earn the portable telescope, 7 the second radio station, all 15 the third station, flight — and the end credits.
// The map starts under fog and opens up where Miko has walked (soft-edged, remembered between visits).
import {S} from './core.js';
import {flyCaps} from './controls.js';
import {inPlay,maskAt,M,X0,Z0,MW,MH} from './world.js';
import {glassesTitle,wear,grantForFinds,pairForFind} from './glasses.js';
import {unlockStation,stationName} from './radio.js';
import {sfx} from './audio.js';
import {markFound,achieve,STATS} from './progress.js';
import {offerFilm,celebrate,playFilm} from './discovery.js';/* (after the stamp: Tab, the place's short film) */
import {playMemory} from './story.js';
import {cineHeld,cineRelease} from './memcine.js';/* (2026-12-13, the owner: memory and tour one film) */
import {tip,learn,ev as tipEv} from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) *//* (2026-12-12: between the two, Mark and Emily's memory of the place) */

// name · line under it · teaser (on the map before it's found) · where Miko stands (x, z) and which way he looks (the spot tool's
// compass degrees) · g: the glasses that place gave (2026-12-01, round 5: by the order of the finds, not the place: the 1st, 3rd, 5th, 7th, 9th and 11th
// find give the six pairs in the case's order, the 14th Human vision, the 15th flying; g is filled in as they're found, glasses.js pairForFind) · cam: the end credits' shot of it, moved clear of what
// stood in the way (turned by da, this far back, rising h0 → h1 m) — measured, not guessed
export const PLACES=[
  {id:'fiveroses',name:'Farine Five Roses',sub:'the red sign over the canal',teaser:'red letters high in the sky',x:259.7,z:1267.2,deg:125,g:null,cam:{da:0,back:14,h0:14,h1:22}},
  {id:'source',name:'Source',sub:"Jaume Plensa's giant head of letters · Rue Wellington",teaser:'a face as big as a house',x:77.5,z:925.0,deg:142,g:null,cam:{da:1,back:14,h0:14,h1:22}},
  {id:'gallery',name:'Art Gallery',sub:'Place du Sable-Gris · Rue Queen',teaser:'a gallery on a small square',x:2.6,z:761.9,deg:68,g:null,cam:{da:0,back:14,h0:30,h1:40}},
  {id:'secret',name:'The Secret Spot',sub:'Quai de la Pointe-du-Moulin',teaser:'somewhere quiet, by the water',x:540.9,z:558.6,deg:212,g:null},
  {id:'bonjour',name:'The BONJOUR Sign',sub:'the Old Port says hello',teaser:'a word taller than Miko',x:430.6,z:256.4,deg:77,g:null},
  {id:'gibbys',name:"Gibby's",sub:"the steakhouse in the old stables · Place d'Youville",teaser:'old stone and candlelight',x:115.9,z:359.9,deg:25,g:null,cam:{da:0,back:9,h0:14,h1:22}},
  {id:'flyjin',name:'Flyjin',sub:'the neon down Impasse Evans',teaser:'a glow at the end of an alley',x:36.8,z:346.4,rf:7,deg:318,g:null,cam:{da:0,back:22,h0:30,h1:40}},
  {id:'metro',name:'The Métropolitain',sub:'the Guimard entrance · Square-Victoria',teaser:'green iron and an orange glow',x:-397.7,z:337.3,deg:320,g:null,cam:{da:0,back:9,h0:14,h1:22}},
  {id:'armes',name:"Place d'Armes",sub:'by Rue Saint-Pierre',teaser:'an old square of stone',x:-286.9,z:161.7,deg:289,g:null,cam:{da:1,back:22,h0:22,h1:30}},
  {id:'notredame',name:'Notre-Dame Basilica',sub:"twin towers over Place d'Armes",teaser:'two towers and a rose window',x:-44.4,z:-26.0,deg:119,g:null,cam:{da:0,back:14,h0:14,h1:22}},
  {id:'roue',name:'La Grande Roue',sub:'the great Ferris wheel',teaser:'a great wheel of lights',x:580.4,z:-429.7,deg:96,g:null}/* (2026-11-30, round 3: Golden hour is the clock's now; this place and Brewskey give Pixel, whichever is found first) */,
  {id:'horloge',name:'The Clock Tower',sub:"Tour de l'Horloge · the sailors' memorial",teaser:'a clock at the end of a pier',x:834.6,z:-836.6,deg:356,g:null},/* (2026-11-30, round 4: Seasons went to the developer's Lab; the Clock Tower gives its postcard, and counts toward Human vision as every place does) */
  {id:'brewskey',name:'Brewskey',sub:'the brewpub on Rue Saint-Paul Est',teaser:'a pint behind old stone',x:375.4,z:-489.4,deg:184,g:null,cam:{da:1,back:9,h0:14,h1:22}},
  {id:'pjc',name:'Place Jacques-Cartier',sub:'painters, flowers & the column',teaser:'a sloping square with a column',x:301.0,z:-349.7,deg:109,g:null,cam:{da:0,back:14,h0:14,h1:22}},
  {id:'champ',name:'Champ-de-Mars',sub:'the lawn by the old city walls',teaser:'a lawn under the old walls',x:78.6,z:-402.3,deg:187,g:null},
];
for(const p of PLACES)p.yaw=(180-p.deg)*Math.PI/180;/* the spot tool's compass back to Miko's heading */
let flyAt=0;const R_SWIRL=140,R_FIND=26,R_SEE=38,CELL=8,R_HINT=130;let hintSc=1,swc=null,swg=null,swK=0,swD=-1,swT=0,swF=-1;/* (the find radius used to be 30, then 44; 2026-12-06 the owner: smaller, 26, and the swirl starts at 140 m, not 240) */
const ST={found:[],seen:null,won:false};
let fog=null,fg=null,fw=0,fh=0,ready=false,card=null,cardT=null,fx=null,hint=null,hintOn=false,blockT=0;

function load(){try{const raw=localStorage.getItem('miko.explore.v2')||'{}';let s;try{s=JSON.parse(raw);}catch(e){ST.bad=raw;s={};}/* (2026-12-12: a save that won't parse is kept aside, never written over with an empty list) */ST.found=Array.isArray(s.found)?s.found.filter(id=>PLACES.some(p=>p.id===id)):[];ST.won=!!s.won;
    const seen=s.seen||JSON.parse(localStorage.getItem('miko.explore')||'{}').seen;/* the fog Miko already walked off stays off */if(seen){const b=atob(seen);ST.seen=new Uint8Array(b.length);for(let i=0;i<b.length;i++)ST.seen[i]=b.charCodeAt(i);}}catch(e){}}
load();/* (read at once: the menus show the count before the city is built) */
/* which pair each find gave (round 5: by its turn, glasses.js pairForFind), and flying once all fifteen are found (saved as the finds are: miko.explore.v2) */
function gaveG(){for(const p of PLACES)p.g=null;ST.found.forEach((id,k)=>{const p=PLACES.find(q=>q.id===id);if(p)p.g=pairForFind(k+1);});}
export const flyEarned=()=>ST.found.length>=PLACES.length||ST.won;
const DEVF=()=>{const D=window.__mikoDev||{};return !!(D.fly||D.places);};
gaveG();
/* an old save's places already found: every pair those finds earn under the new order comes with them, quietly (never one taken away) */
grantForFinds(ST.found.length,true);
S.canFly=flyEarned()||DEVF();
// a new game: no places found, the whole map under fog again
export function resetExplore(){ST.found=[];ST.won=false;gaveG();S.canFly=DEVF();S.mikoFly=false;if(ST.seen)ST.seen.fill(0);if(fg&&fog){fg.fillStyle='#d3cdc0';fg.fillRect(0,0,fog.width,fog.height);}}
let saveT=0;function save(){if(ST.bad){try{localStorage.setItem('miko.explore.v2.broken',ST.bad);}catch(e){}ST.bad=null;}try{let b='';for(let i=0;i<ST.seen.length;i++)b+=String.fromCharCode(ST.seen[i]);localStorage.setItem('miko.explore.v2',JSON.stringify({found:ST.found,won:ST.won,seen:btoa(b)}));}catch(e){}}

/* the carnet chip (top-left, first of the corner chips): the fifteen, as gilt diamonds — the one thing the night is about. Click: the map */
let chip=null,objT=0,objShown=false,objEl=null;
function paintChip(){if(!chip){const hs=document.getElementById('hudstack');if(!hs)return;chip=document.createElement('div');chip.id='carnetchip';chip.className='mk-chip';chip.title='places found · M map';chip.onclick=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM',key:'m'}));hs.prepend(chip);}
  const n=DEV().places?PLACES.length:ST.found.length;chip.innerHTML=`<b>${n} / ${PLACES.length}</b><span class="d">${PLACES.map((_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`;}
addEventListener('miko-found',()=>paintChip());
/* the first night's note: what the walk is for, said once, on paper */
export function showObjective(){objShown=false;objective();}
function objective(){if(objShown)return;objShown=true;if(objEl)objEl.remove();const el=objEl=document.createElement('div');objEl.id='objective';
  objEl.innerHTML=`<div class="k">Tonight</div><div class="n">Find the 15 places</div>`;
  document.body.appendChild(objEl);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));const off=()=>{el.classList.remove('on');setTimeout(()=>el.remove(),900);};/* (its own card: a second call never strands the first on screen) */setTimeout(off,11000);}
export function initExplore(){
  load();setTimeout(paintChip,0);
  for(const p of PLACES){let {x,z}=p;if(p.id==='flyjin'&&window.__flyjin){const f=window.__flyjin;x=f.x-f.tx*9;z=f.z-f.tz*9;flyAt=1;}/* (2026-12-06, the owner: found only in the lane, 9 m in front of the sign, facing it) */
    // keep each spot on open, walkable ground inside the play area
    if(!inPlay(x,z)||maskAt(x,z)===M.WATER||maskAt(x,z)===M.BLD){let best=null;for(let r=2;r<80&&!best;r+=2)for(let a=0;a<6.283&&!best;a+=0.4){const qx=x+Math.cos(a)*r,qz=z+Math.sin(a)*r;const c=maskAt(qx,qz);if(inPlay(qx,qz)&&c!==M.WATER&&c!==M.BLD)best=[qx,qz];}if(best)[x,z]=best;}
    p.x=x;p.z=z;const h=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5);p.hx=x+((h%1)-0.5)*60;p.hz=z+(((h*7)%1)-0.5)*60;/* the map's '?' sits near, not on, the spot */}
  fw=Math.ceil(MW/CELL);fh=Math.ceil(MH/CELL);if(!ST.seen||ST.seen.length!==fw*fh)ST.seen=new Uint8Array(fw*fh);
  fog=document.createElement('canvas');fog.width=Math.ceil(MW/4);fog.height=Math.ceil(MH/4);fg=fog.getContext('2d');fg.fillStyle='#d3cdc0';/* (paper a shade greyer: the map is ink on paper, 2026-12-01) */fg.fillRect(0,0,fog.width,fog.height);
  for(let j=0;j<fh;j++)for(let i=0;i<fw;i++)if(ST.seen[j*fw+i])punch(X0+i*CELL+CELL/2,Z0+j*CELL+CELL/2,R_SEE*0.55);
  for(const id of ST.found){const p=PLACES.find(q=>q.id===id);if(p)punch(p.x,p.z,110);}
  fx=document.createElement('div');fx.id='dfx';fx.innerHTML='<svg class="frame" preserveAspectRatio="none"><rect x="0" y="0" width="100%" height="100%" pathLength="1000" style="--per:1000"/><rect pathLength="1000" style="--per:1000;x:7px;y:7px;width:calc(100% - 14px);height:calc(100% - 14px)"/></svg>'+['tl','tr','bl','br'].map(c=>`<div class="cn ${c}"><svg viewBox=\"0 0 220 220\"><g fill=\"none\" stroke-linecap=\"round\"><path class=\"ln\" d=\"M8 210 L8 40 Q8 8 40 8 L210 8\" stroke-width=\"3\"/><path class=\"ln\" d=\"M22 196 L22 52 Q22 22 52 22 L196 22\" stroke-width=\"1.4\"/><path class=\"ln\" d=\"M8 8 L62 62\" stroke-width=\"1.4\"/><path class=\"ln\" d=\"M36 36 m-20 0 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0\" stroke-width=\"1.2\"/><path class=\"ln\" d=\"M70 22 L70 34 M100 22 L100 30 M130 22 L130 34 M22 70 L34 70 M22 100 L30 100 M22 130 L34 130\" stroke-width=\"1.4\"/><path class=\"ln\" d=\"M36 4 L36 0 M4 36 L0 36 M62 62 L74 74 M74 78 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0\" stroke-width=\"1.2\"/></g></svg></div>`).join('');document.body.appendChild(fx);
  hint=document.createElement('div');hint.id='dhint';document.body.appendChild(hint);
  /* (2026-12-06, the owner: hot and cold as a hand-drawn swirl: far off it has barely started, it winds outward the closer Miko gets, full at the find) */
  hint.classList.add('sw');swc=document.createElement('canvas');swc.width=swc.height=192;swc.style.cssText='width:96px;height:96px;display:block';hint.appendChild(swc);swg=swc.getContext('2d');
  {const st=document.createElement('style');st.textContent='html:root body #dhint.sw{padding:0!important;top:7vh}html:root body #dhint.sw::before{display:none!important}';document.head.appendChild(st);}
  card=document.createElement('div');card.id='discover';card.innerHTML='<div class="stamp"><b>TROUVÉ</b><em></em><small>MTL</small></div><div class="k"></div><div class="n"></div><div class="s"></div><div class="u"></div>';document.body.appendChild(card);
  ready=true;S.canFly=flyEarned()||DEVF();}/* (round 5: flying is the last reward, every place found) */
// open the fog: a soft round hole
function punch(x,z,r){const cx=(x-X0)/4,cz=(z-Z0)/4,rr=r/4;const g=fg.createRadialGradient(cx,cz,rr*0.25,cx,cz,rr);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');fg.globalCompositeOperation='destination-out';fg.fillStyle=g;fg.beginPath();fg.arc(cx,cz,rr,0,6.283);fg.fill();fg.globalCompositeOperation='source-over';}

const DEV=()=>window.__mikoDev||{};
export function updateExplore(dt,pos){/* (the goal note is put up by the opening of a new game, js/onboard.js, when the wall map closes) */if(!ready||S.cine)return;if(S.indoor||DEV().places){if(hintOn){hintOn=false;hint.classList.remove('on');}return;}
  const i0=Math.floor((pos.x-X0)/CELL),j0=Math.floor((pos.z-Z0)/CELL),rc=Math.ceil(R_SEE/CELL);let changed=false;
  for(let j=j0-rc;j<=j0+rc;j++)for(let i=i0-rc;i<=i0+rc;i++){if(i<0||j<0||i>=fw||j>=fh)continue;const k=j*fw+i;if(ST.seen[k])continue;const cx=X0+i*CELL+CELL/2,cz=Z0+j*CELL+CELL/2;if(Math.hypot(cx-pos.x,cz-pos.z)>R_SEE)continue;ST.seen[k]=1;punch(cx,cz,R_SEE*0.55);changed=true;}
  saveT-=dt;if(changed&&saveT<=0){saveT=4;save();}
  if(!flyAt&&window.__flyjin){const f=window.__flyjin,p=PLACES.find(q=>q.id==='flyjin');if(p){p.x=f.x-f.tx*9;p.z=f.z-f.tz*9;p.hx=p.x+7;p.hz=p.z-5;}flyAt=1;}/* (if the sign was built after initExplore) */
  {let nd=1e9,nf=R_FIND,np=null;for(const p of PLACES)if(!ST.found.includes(p.id)){const d=Math.hypot(p.x-pos.x,p.z-pos.z);if(d<nd){nd=d;nf=p.rf||R_FIND;np=p;}}const blocked=!!np&&nd<=nf&&!openPath(pos.x,pos.z,np.x,np.z);/* (2026-12-13, the owner: learn-by-doing tips) right there but a building between: the swirl stays up, full, never a find that looks lost */blockT=blocked?blockT+dt:0;if(blockT>4)tip('find-open-view','So close. See it from the street',{ttl:6,ok:()=>blockT>0});const on=nd<R_SWIRL&&(nd>nf||blocked);if(on!==hintOn){hintOn=on;hint.classList.toggle('on',on);if(on)swK=Math.min(1,Math.max(0,1-(nd-nf)/(R_SWIRL-nf)));if(on){if(ST.found.length)learn('swirl-meaning');else tip('swirl-meaning','The swirl grows as you get close',{ttl:10,ok:()=>hintOn});}}tipEv('explore',{dt,hint:hintOn});if(on){const k=Math.min(1,Math.max(0,1-(nd-nf)/(R_SWIRL-nf)));swK+=(k-swK)*Math.min(1,dt*1.5);swT+=dt;drawSwirl(swK,Math.floor(swT*8));}}/* (a little bigger as it gets closer, a little smaller as it gets farther: 0.95 at the edge, 1.05 near the find) */
  for(const p of PLACES){if(ST.found.includes(p.id))continue;{const rf=p.rf||R_FIND;if(Math.abs(p.x-pos.x)<rf&&Math.abs(p.z-pos.z)<rf&&Math.hypot(p.x-pos.x,p.z-pos.z)<rf&&openPath(pos.x,pos.z,p.x,p.z))discover(p);}}}
/* found along the streets, never through a building: nothing built between Miko and the spot */
/* the swirl: one pencil-thick line winding out from a little curl, up to five turns; it boils a little (8 fps) like the other hand-drawn lines */
function drawSwirl(k,f){const n=Math.round(k*400);if(n===swD&&f===swF)return;swD=n;swF=f;const g=swg,W=192,c=W/2;g.clearRect(0,0,W,W);
  const T=5*6.283,len=0.03+0.97*k,N=Math.max(8,Math.round(420*len)),sd=(f%3)*1.7;
  const P=[];for(let i=0;i<=N;i++){const u=i/420,a=u*T,r=(3+u*82)*(1+0.035*Math.sin(a*0.5+sd)+0.025*Math.sin(a*1.3+2.1+sd*0.6));P.push([c+Math.cos(a+0.6)*r*0.96+1.2*Math.sin(u*9+sd),c+Math.sin(a+0.6)*r+1.2*Math.cos(u*7+sd)]);}
  g.lineCap='round';g.lineJoin='round';
  for(const pass of [0,1]){g.strokeStyle=pass?'#f7f4ec':'rgba(10,10,14,.5)';for(let i=1;i<P.length;i++){const u=i/420,w=(3.2+4.8*Math.min(1,u*1.6))*(1-0.55*Math.max(0,(i/P.length-0.92)/0.08))*(1+0.12*Math.sin(u*23+sd));g.lineWidth=pass?w:w+4;g.beginPath();g.moveTo(P[i-1][0],P[i-1][1]);g.lineTo(P[i][0],P[i][1]);g.stroke();}}}
function openPath(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/1.5);for(let i=1;i<n;i++){const f=i/n;if(maskAt(ax+(bx-ax)*f,az+(bz-az)*f)===M.BLD)return false;}return true;}

function discover(p){ST.found.push(p.id);const n=ST.found.length;punch(p.x,p.z,110);markFound(p.id);p.g=pairForFind(n);
  const lines=[],ach=[];for(const i of grantForFinds(n))lines.push(`<b>${glassesTitle(i)}</b> glasses <kbd>I</kbd>`);/* (round 5: the pairs by the finds' order) */
  if(n===5&&!STATS.telescope){STATS.telescope=true;lines.push('Telescope')/* (2026-12-13, the owner: inventory: it goes in the bag, inventory.js) */;dispatchEvent(new Event('miko-telescope'));ach.push('scope');}
  if(n===7&&unlockStation(1)){lines.push(`Radio <b>${stationName(1)}</b>`);ach.push('radio');}
  if(n===1)ach.push('first');
  {let nx=null,nd=1e9;for(const q of PLACES)if(!ST.found.includes(q.id)){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<nd){nd=d;nx=q;}}void nx;}/* (no "Next ..." line on the find card any more: 2026-12-06, the owner) */
  if(n>=PLACES.length&&!ST.won){ST.won=true;if(unlockStation(3))lines.push(`Radio <b>${stationName(3)}</b>`);ach.push('heart');}
  if(n>=PLACES.length){S.canFly=true;lines.push(`Hold <kbd>${flyCaps()[0]}</kbd> to fly`);}/* the last reward: every place found (round 5: its own, no pair needed) */
  save();dispatchEvent(new Event('miko-found'));tipEv('found');/* (2026-12-13, the owner: learn-by-doing tips) */document.body.classList.add('discovering');setTimeout(()=>ach.forEach(a=>achieve(a)),50);/* (the banner waits for the find's moments: body.discovering) */
  /* (2026-12-12) first the moment itself (discovery.js celebrate: the burst, the ribbon, the count, the fanfare), then, chained, the postcard
     when the find gave something (its stamp carries the number), the film's prompt, and last the first pair going on / the end credits */
  sfx('discover');celebrate(p,n,PLACES.length,()=>playMemory(p,()=>{
    /* (2026-12-13, the owner: the memory and the tour one film) the memory's film held on black: the tour opens straight from it, then the rest */
    if(S.tourFilm&&n<PLACES.length&&cineHeld()&&playFilm(p,{cont:true,after:()=>{if(lines.length){showCard('',p.name,p.sub,lines);setTimeout(()=>sfx('unlock'),3000);}else document.body.classList.remove('discovering');}})){}
    else{cineRelease(false);
    if(lines.length){showCard(n>=PLACES.length?'Every place':'',p.name,p.sub,lines);setTimeout(()=>sfx('unlock'),3000);}/* (as the new things appear on the card) */
    else document.body.classList.remove('discovering');
    if(S.tourFilm&&n<PLACES.length)offerFilm(p);}/* (2026-12-27, the owner: "remove the cinematic tour when discovering a place": the memory stays, S.tourFilm brings the tour back) *//* (not the last find: the end credits film every place) */
    const tail=lines.length?7600:600;
    if(n>=PLACES.length)setTimeout(()=>dispatchEvent(new Event('miko-allfound')),tail);/* (2026-12-12, the story: not the credits now, the way home and the ending, story.js; the credits stay in the menu) */
    if(n===1&&p.g)setTimeout(()=>{try{wear(p.g);}catch(e){}},tail);}));/* the very first find: its glasses go on by themselves once the card has gone, so the player sees what glasses do (I takes them off) */}

function showCard(k,n,s,lines){card.querySelector('.stamp em').textContent=String(ST.found.length);card.querySelector('.k').textContent=k;card.querySelector('.n').textContent=n;card.querySelector('.s').textContent=s;card.querySelector('.u').innerHTML=lines.map(l=>`<div>${l}</div>`).join('');
  /* three beats: the border traces round the screen, the postcard comes up (0.9 s), the stamp lands on it (2.1 s) and the card jolts */
  card.classList.remove('on','thud');fx.classList.remove('on');void card.offsetWidth;card.classList.add('on');fx.classList.add('on');document.body.classList.add('discovering');clearTimeout(cardT);clearTimeout(stampT);clearTimeout(thudT);
  stampT=setTimeout(()=>sfx('stamp'),2380);thudT=setTimeout(()=>{card.classList.remove('on');card.classList.add('thud');},2500);
  cardT=setTimeout(()=>{card.classList.remove('on','thud');fx.classList.remove('on');document.body.classList.remove('discovering');},7400);}
let stampT=0,thudT=0;

// map layer: fog over the city, then the places — found ones by name, the rest as glimmering question marks with a teaser
export function drawExploreMap(g,t){if(!ready)return;
  const D=DEV();if(!D.places&&!D.nofog){g.save();g.globalAlpha=0.93;g.imageSmoothingEnabled=true;g.drawImage(fog,0,0,MW,MH);g.restore();}
  for(const p of PLACES){const found=D.places||ST.found.includes(p.id);
    if(found){const px=p.x-X0,pz=p.z-Z0;g.fillStyle='#1f1d1a';g.strokeStyle='#efebe2';g.lineWidth=3;g.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,r=k%2?12:30;g.lineTo(px+Math.cos(a)*r,pz+Math.sin(a)*r);}g.closePath();g.stroke();g.fill();
      g.font='italic 500 40px Fraunces,Georgia,serif';g.textAlign='center';g.lineWidth=10;g.lineJoin='round';g.strokeStyle='rgba(239,235,226,.92)';g.strokeText(p.name,px,pz-44);g.fillStyle='#1f1d1a';g.fillText(p.name,px,pz-44);}
    else{const px=p.hx-X0,pz=p.hz-Z0,pulse=0.5+0.5*Math.sin(t*2.2+p.x*0.01);g.strokeStyle=`rgba(31,29,26,${0.15+0.2*pulse})`;g.lineWidth=3;g.beginPath();g.arc(px,pz,34+pulse*10,0,6.283);g.stroke();
      g.font='italic 400 52px Fraunces,Georgia,serif';g.textAlign='center';g.fillStyle=`rgba(31,29,26,${0.45+0.3*pulse})`;g.fillText('?',px,pz+18);}}}/* (the teasers live in the carnet beside the map, not on it) */
/* the carnet beside the map: found places by name, in the order Miko found them, then the rest as whispers */
export function carnetList(){const D=DEV().places,f=id=>D||ST.found.includes(id);const order=[...ST.found.map(id=>PLACES.find(p=>p.id===id)).filter(Boolean),...PLACES.filter(p=>!f(p.id))];
  if(D)return PLACES.map(p=>({id:p.id,name:p.name,teaser:p.teaser,found:true,x:p.x,z:p.z}));return order.map(p=>({id:p.id,name:p.name,teaser:p.teaser,found:f(p.id),x:f(p.id)?p.x:p.hx,z:f(p.id)?p.z:p.hz}));}
export const foundIds=()=>DEV().places?PLACES.map(p=>p.id):ST.found.slice();/* in the order Miko found them (the map at home strings them together) */
export const exploreProgress=()=>DEV().places?{found:PLACES.length,total:PLACES.length,won:true}:{found:ST.found.length,total:PLACES.length,won:ST.won};
export const exploreWon=()=>ST.won;
export const exploreFog=()=>ready?fog:null;/* (the paper map, mapart.js, hatches it in its own hand) */
/* the nearest place not found yet (its true spot): what Miko's nose follows when she sniffs */
export function nearestUnfound(x,z){let best=null,bd=1e9;for(const p of PLACES){if(ST.found.includes(p.id))continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}return best?{id:best.id,x:best.x,z:best.z,d:bd}:null;}
export const isFound=id=>ST.found.includes(id);
export const foundOrder=()=>ST.found.slice();
void wear;
/* the ninja's map: the nearest place not found yet shows through the fog (its '?' sits right on it), and he tells you which way */
export function revealNearest(x,z){let best=null,bd=1e9;for(const p of PLACES){if(ST.found.includes(p.id))continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}if(!best)return null;if(fg)punch(best.x,best.z,70);best.hx=best.x;best.hz=best.z;return {p:best,d:bd};}
