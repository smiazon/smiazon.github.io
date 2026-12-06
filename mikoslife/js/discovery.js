// ============================================================================
//  The discovery film (2026-12-06, the owner): after a find's stamp, "Tab view discovery". A short film of the place, three or four
//  shots (wide, its icon, a low look up at it, Miko in front of it), letterboxed, with its story told one line a shot in white
//  hand-drawn words. The shots are planned when it starts, from where Miko stands and the place's feature (LORE: a landmark's name
//  or a distance ahead, how tall, how wide): each tries angles round the feature until every point of its path is in open air
//  (the ground, the colliders, the drawn buildings' tops, camcol rays between the samples) and it can see what it films.
//  Any key, a click or a tap skips. The hour, the weather and the glasses stay as they are; nothing is saved.
// ============================================================================
import {S,camera,solidAt} from './core.js';
import {heightAt,flyTopAt,LANDMARKS} from './world.js';
import {camClear} from './camcol.js';
import {Q} from './quality.js';
import {sfx} from './audio.js';
import {setRadioDuck} from './radio.js';

/* each place: its lines (t), what the film looks at (f: a landmark's name, or d metres ahead of where Miko stands), how tall it is
   from the ground (h), where its icon starts (b, a sign up on a roof) and how wide (r) */
export const LORE={
  fiveroses:{f:'Farine Five Roses',b:70,h:118,r:30,t:['Since 1948 these red letters have glowed over the Lachine Canal.','They stand on the roof of an old flour mill at the mouth of the canal.','The sign once ended in the English word Flour, taken down in the late 1970s.','For Montrealers it is part of the skyline, as much as any tower.']},
  source:{f:'Source (Jaume Plensa)',h:14,r:5,t:['Source is a giant head by the Catalan artist Jaume Plensa.','It is drawn in steel letters from many alphabets, so the light passes right through it.','Its calm face seems to be listening to the city around it.','A face made of words, for a city that lives in more than one language.']},
  gallery:{d:22,h:14,r:9,t:['A small gallery on a quiet square off Rue Queen.','These blocks were once warehouses and workshops serving the canal and the port.','Artists moved in when the factories moved out, and the walls filled with paintings.','Inside hang works from many times and places, there for anyone who wanders in.']},
  secret:{d:24,h:10,r:10,t:['A quiet edge of the port, where the city goes still and the water does the talking.','Nearby rises Silo No. 5, a giant grain elevator, empty since the 1990s.','Grain from the prairies once poured through here onto ships bound for Europe.','Few people find this corner, which is why it feels like a secret.']},
  bonjour:{d:14,h:5,r:6,t:['A word taller than Miko, saying hello to everyone on the quays.','Bonjour is often the first word a visitor hears in Montréal.','The Old Port behind it opened to walkers for the city\'s 350th birthday in 1992.','After three centuries of ships and cargo, the waterfront became a place to wander.']},
  gibbys:{f:'Gibbys',h:9,r:10,t:['Gibby\'s serves steak inside stone buildings from the early 1800s on Place d\'Youville.','Thick walls, low beams and fireplaces make it feel two hundred years old inside, because it is.','Its courtyard is one of the calmest corners of Old Montréal.','For many families it is the place for a birthday or a big night out.']},
  flyjin:{f:'FLY JIN',h:6,r:4,t:['Flyjin hides down a narrow lane, a Japanese-inspired bar under old stone.','You find it by following the glow, not the street signs.','Late at night the lane fills with music, neon and low voices.']},
  metro:{f:'Guimard Métropolitain entrance',h:5,r:4,t:['This green iron entrance is a real piece of the Paris Métro, designed by Hector Guimard around 1900.','Paris gave it to Montréal after the city\'s own métro opened in 1966.','Its curling stems and orange lamps look like plants growing out of the pavement.','A small corner of Paris, standing in a French-speaking city across the ocean.']},
  armes:{f:'Monument à Maisonneuve',h:10,r:5,t:['Place d\'Armes is one of the oldest squares in Montréal.','At its heart stands Paul de Chomedey de Maisonneuve, who founded the town in 1642.','Around him rise Notre-Dame, the Bank of Montreal and the city\'s first skyscraper.','Three centuries of the city face each other across one square.']},
  notredame:{d:40,h:62,r:22,t:['Notre-Dame was built between 1824 and 1829, then the largest church in North America.','Its architect, James O\'Donnell, was an Irish Protestant from New York.','He grew so attached to it that he became Catholic and was buried in its crypt.','Inside, a deep blue ceiling is scattered with golden stars.']},
  roue:{d:40,h:60,r:30,t:['La Grande Roue opened in 2017, the year Montréal turned 375.','At 60 metres, it is the tallest Ferris wheel in Canada.','Its cabins are heated in winter and cooled in summer, so it turns all year.','From the top you can see the river, the bridge and the whole Old Port.']},
  horloge:{d:30,h:45,r:8,t:['The Clock Tower stands at the end of its pier, built just after the First World War.','It honours the sailors who were lost at sea in that war.','For a century its four faces have greeted ships coming up the St. Lawrence.','Its narrow stairs climb past the clockwork to a wide view of the river.']},
  brewskey:{d:14,h:12,r:8,t:['Brewskey pours beer brewed right here, under old stone and wooden beams.','Rue Saint-Paul is among the oldest streets in the city, laid out in the 1600s.','Merchants once stored furs, wine and grain in buildings like this one.','Now it is a place for long talks and one more round.']},
  pjc:{f:'Nelson\'s Column',h:20,r:4,t:['Place Jacques-Cartier slopes down to the port, and began as a market in the early 1800s.','At the top stands Nelson\'s Column, raised in 1809, the oldest monument in the city.','The square is named for Jacques Cartier, who sailed up the St. Lawrence in 1535.','Today it belongs to painters, flower sellers and street musicians.']},
  champ:{d:20,h:6,r:16,t:['Champ-de-Mars was once a parade ground where soldiers drilled.','The low stones along its edge are what is left of the town walls of the 1700s.','They lay buried under a parking lot until archaeologists found them in the 1980s.','Now it is a quiet lawn where you can trace the edge of the old city.']},
};
export const loreText=id=>LORE[id]?LORE[id].t.join(' '):'';

// ---------------------------------------------------------------- the look: letterbox, subtitles, the prompt (white pencil, index.html #hand)
const css=document.createElement('style');css.textContent=`
body.dfilm>*:not(#c):not(#dfilm):not(svg):not(script):not(style){opacity:0!important;pointer-events:none!important;transition:opacity .4s}
#dfilm{position:fixed;inset:0;z-index:60;pointer-events:none;display:none}#dfilm.on{display:block}
#dfilm .lb{position:absolute;left:0;right:0;height:13vh;background:#000;transition:transform .7s cubic-bezier(.3,.8,.3,1)}#dfilm .lb.t{top:0;transform:translateY(-100%)}#dfilm .lb.b{bottom:0;transform:translateY(100%)}
#dfilm.in .lb{transform:none}
#dfilm .veil{position:absolute;inset:0;background:#000;opacity:1}
#dfilm .ti{position:absolute;left:0;right:0;bottom:calc(13vh + 14px);text-align:center;color:#f7f4ec;font:italic 400 min(7vw,44px)/1.05 var(--ek-serif,Georgia,serif);text-shadow:0 0 3px rgba(10,10,14,.75),0 2px 18px rgba(10,10,14,.5);opacity:0;transition:opacity .8s;filter:url(#mkwob)}
#dfilm .ti.on{opacity:1}
#dfilm .sub{position:absolute;left:0;right:0;bottom:0;height:13vh;display:flex;align-items:center;justify-content:center;padding:0 8vw;box-sizing:border-box;text-align:center;color:#f7f4ec;font:400 min(4.2vw,19px)/1.4 var(--ek-serif,Georgia,serif);letter-spacing:.005em;opacity:0;transition:opacity .35s;filter:url(#mkink)}
#dfilm .sub.on{opacity:1}
#dfilm .ti,#dfilm .sub{animation:mkJit .5s steps(1,end) infinite}
@media (prefers-reduced-motion:reduce){#dfilm .ti,#dfilm .sub{animation:none}}
html:root body.discovering #dprompt{visibility:visible!important}
#dprompt{transition:opacity .6s}
#dprompt.tap{position:fixed;left:50%;bottom:calc(var(--slot-b,96px) + 4px);transform:translateX(-50%);z-index:45;padding:10px 16px;color:#f7f4ec;font:400 15px/1 var(--ek-serif,Georgia,serif);text-shadow:0 0 3px rgba(10,10,14,.75),0 1px 8px rgba(10,10,14,.45);isolation:isolate;pointer-events:auto;filter:url(#mkink)}
#dprompt.tap::before{content:'';position:absolute;inset:0;border:1.2px solid #f7f4ec;border-radius:3px 6px 4px 5px;filter:url(#mkwob) drop-shadow(0 0 1.5px rgba(10,10,14,.55));pointer-events:none;z-index:-1}
.mkv .pl .lo{margin-top:6px;font:400 13px/1.5 var(--ek-serif,Georgia,serif);color:var(--ek-ink-2,#5f5a52)}
`;document.head.appendChild(css);

let pr=null,prT=0,prOff=0,prPlace=null,root=null;
const dog=()=>window.__miko&&window.__miko.A&&window.__miko.A.dog;
const open=id=>{const e=document.getElementById(id);return !!(e&&e.classList.contains('open'));};
/* the film can start: out in the town, nothing else holding the camera, no page or case open */
const free=()=>document.body.classList.contains('playing')&&!S.cine&&!S.fly&&!S.indoor&&!S.camOut&&!S.camPOV&&!S.scope&&!S.menuOpen&&!S.tvFocus&&!open('map')&&!open('specs')&&!open('radio')&&!open('metro')&&!(dog()&&dog().ride);
/* after the stamp: "Tab view discovery" (on touch a tap on it), held a few seconds past the card, then gone */
export function offerFilm(p){if(!LORE[p.id])return;if(!pr){pr=document.createElement('div');pr.id='dprompt';pr.style.opacity=0;
    if(Q.touch){pr.className='tap';pr.textContent='View discovery';pr.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(prPlace&&free())playFilm(prPlace);});}
    else{pr.className='mk-prompt';pr.innerHTML='<b>Tab</b>view discovery';}document.body.appendChild(pr);}
  prPlace=p;clearTimeout(prT);clearTimeout(prOff);prT=setTimeout(()=>{if(prPlace===p)pr.style.opacity=1;},2600);prOff=setTimeout(hidePrompt,10600);}
function hidePrompt(){clearTimeout(prT);clearTimeout(prOff);prPlace=null;if(pr)pr.style.opacity=0;}
addEventListener('keydown',e=>{if(e.code!=='Tab'||!prPlace||!pr||pr.style.opacity==='0'||e.repeat)return;if(!free())return;e.preventDefault();e.stopImmediatePropagation();playFilm(prPlace);},true);

// ---------------------------------------------------------------- the shots
const V=(x,y,z)=>[x,y,z],dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
const ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
/* open air: above the ground, in no collider, clear of a drawn building's top (a metre round it too) */
function airAt(x,y,z){if(!(y>heightAt(x,z)+0.9))return false;if(solidAt(x,z,y,0.5))return false;
  for(const o of [[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]]){const t=flyTopAt(x+o[0],z+o[1]);if(t>-1e8&&y<t+1)return false;}return true;}
function ray(a,b){const L=dist(a,b);if(L<1e-3)return L;return camClear(a[0],a[1],a[2],(b[0]-a[0])/L,(b[1]-a[1])/L,(b[2]-a[2])/L,L);}
/* a shot works if every sample is in open air, nothing drawn lies between one sample and the next, and the view reaches what it looks at
   (within slack metres: the feature itself is solid) */
function works(sh,slack,also){let prev=null;for(let i=0;i<=10;i++){const e=i/10,p=sh.p(e),l=sh.l(e);if(!p.every(Number.isFinite)||!airAt(p[0],p[1],p[2]))return false;
    if(prev&&ray(prev,p)<dist(prev,p)-0.05)return false;const L=dist(p,l);if(ray(p,l)<L-slack)return false;if(also&&ray(p,also)<dist(p,also)-0.4)return false;prev=p;}return true;}
const TRY=[0,0.4,-0.4,0.8,-0.8,1.2,-1.2,1.6,-1.6,2.1,-2.1,2.6,-2.6,3.14];
function plan(p,lo){const M=dog().pos,m=V(M.x,M.y,M.z);let fx,fz;
  const lm=lo.f&&LANDMARKS.find(q=>q.name===lo.f);if(lm){fx=lm.x;fz=lm.z;}else{const d=lo.d??26;fx=M.x+Math.sin(p.yaw)*d;fz=M.z+Math.cos(p.yaw)*d;}
  const gy=heightAt(fx,fz),h=lo.h,r=lo.r,Y=k=>gy+(lo.b||0)+(h-(lo.b||0))*k,top=V(fx,gy+h,fz),mid=V(fx,Y(0.5),fz);/* (b: where the icon starts, a sign up on a roof) */
  const a0=Math.hypot(M.x-fx,M.z-fz)>4?Math.atan2(M.x-fx,M.z-fz):p.yaw+Math.PI;/* (the camera on the side Miko came from) */
  const at=(a,d,y)=>V(fx+Math.sin(a)*d,y,fz+Math.cos(a)*d);
  const pick=(mk,slack)=>{for(const up of [0,1,2])for(const o of TRY){const sh=mk(a0+o,up);if(works(sh,slack))return sh;}return null;};
  /* 1 · wide: far and high, drifting sideways */
  const D=Math.max(46,r*3+h*1.3);
  const wide=pick((a,up)=>({p:e=>at(a-0.16+0.32*e,D*(1-0.06*e),gy+Math.max(16,h*0.8)+up*14+3*e),l:e=>V(fx,Y(0.45),fz)}),r+3);
  /* 2 · its icon: nearer, a slow push and a little orbit */
  const d2=Math.max(13,r*1.8+h*0.45);
  const icon=pick((a,up)=>({p:e=>at(a+0.42-0.22*e,d2*(1-0.18*e)+up*6,gy+h*0.78+up*8),l:e=>V(fx,Y(0.8+0.06*e),fz)}),r+3);
  /* 3 · low, looking up at it */
  const d3=Math.max(7,r*1.3+3);
  const low=pick((a,up)=>({p:e=>{const q=at(a-0.55-0.14*e,d3+up*4,0);q[1]=heightAt(q[0],q[2])+1.3+0.5*e+up*2;return q;},l:e=>V(fx,Y(0.62+0.3*e),fz)}),r+3);
  /* 4 · Miko in front of it: low behind her, the view split between her and the feature (and the camera's ray to her clear) */
  const ux=(fx-M.x)/(Math.hypot(fx-M.x,fz-M.z)||1),uz=(fz-M.z)/(Math.hypot(fx-M.x,fz-M.z)||1);let mk=null;
  for(const [bk,sd,y0] of [[3.4,1.1,0.9],[3.4,-1.1,0.9],[2.6,0.7,1.2],[2.6,-0.7,1.2],[4.5,1.6,2.2],[4.5,-1.6,2.2],[2,0,1.6]]){
    const sh={p:e=>V(M.x-ux*(bk-0.7*e)+uz*sd,M.y+y0+0.3*e,M.z-uz*(bk-0.7*e)-ux*sd),l:e=>{const c=sh.p(e),dm=Math.hypot(M.x-c[0],M.z-c[2]),df=Math.hypot(fx-c[0],fz-c[2]),pm=Math.atan2(M.y+0.35-c[1],dm),pf=Math.atan2(Y(0.55)-c[1],df);
      const pt=Math.min(pm+0.22,(pm+pf)/2)/* (she stays in the lower part of the frame, under the letterbox) */,yw=Math.atan2(fx-c[0],fz-c[2]);return V(c[0]+Math.sin(yw)*Math.cos(pt)*10,c[1]+Math.sin(pt)*10,c[2]+Math.cos(yw)*Math.cos(pt)*10);}};
    if(works(sh,9.5,V(M.x,M.y+0.35,M.z))){mk=sh;break;}}
  /* nothing found: straight above it, looking down, turning slowly (always open sky) */
  const over=k=>({over:1,p:e=>at(a0+k+0.3*e,r+8,Math.max(gy+h+26,flyTopAt(fx,fz)+20)),l:e=>mid});
  const L=lo.t.length,out=[wide||over(0),icon||over(1.6)];if(L>=4)out.push(low||over(3.2));out.push(mk||over(4.4));
  out.forEach(s=>{s.near=s===mk;});void m;void top;return out;}

// ---------------------------------------------------------------- the film
const F={on:false,shots:null,k:0,t:0,dur:[],out:-1,lo:null};
function build(){if(root)return;root=document.createElement('div');root.id='dfilm';root.innerHTML='<div class="veil"></div><div class="lb t"></div><div class="lb b"></div><div class="ti"></div><div class="sub"></div>';document.body.appendChild(root);}
const $=s=>root.querySelector(s);
function say(i){const s=$('.sub');s.classList.remove('on');setTimeout(()=>{if(!F.on||F.k!==i)return;s.textContent=F.lo.t[i]||'';s.classList.add('on');},i?260:700);}
function filmCam(cam,dt){if(!F.on)return;F.t+=dt;const veil=$('.veil');
  if(F.out>=0){F.out+=dt;veil.style.opacity=Math.min(1,F.out/0.28);if(F.out>=0.3)finish(false);}
  else{let d=F.dur[F.k];if(F.t>=d){if(F.k+1<F.shots.length){F.k++;F.t=0;d=F.dur[F.k];say(F.k);if(F.k===1)$('.ti').classList.remove('on');}else if(F.shots[F.k].near){finish(true);return;}else{F.out=0;F.t=d;}}
    const last=F.k===F.shots.length-1,t=F.t,v=F.k===0?Math.max(0,1-t/0.55):Math.max(0,1-t/0.25);veil.style.opacity=Math.max(v,last?0:Math.max(0,(t-(d-0.22))/0.22)).toFixed(3);}
  const sh=F.shots[F.k],e=ease(Math.min(1,F.t/F.dur[F.k])),p=sh.p(e),l=sh.l(e);cam.position.set(p[0],p[1],p[2]);cam.lookAt(l[0],l[1],l[2]);cam.fov=52;cam.updateProjectionMatrix();}
const skip=()=>{if(F.out>=0)return;if(F.shots[F.k].near)finish(true);else F.out=0;};
function onKey(e){if(!F.on)return;e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown')skip();}/* any key: back to Miko (from beside her eased, from afar through a dip) */
function onTap(e){if(!F.on)return;e.stopPropagation();skip();}
export function playFilm(p){const lo=LORE[p.id];if(F.on||!lo||!dog()||!free())return;hidePrompt();build();
  let shots;try{shots=plan(p,lo);}catch(err){console.warn('[discovery] no film',err);return;}
  F.on=true;F.shots=shots;F.k=0;F.t=0;F.out=-1;F.lo=lo;F.dur=shots.map((s,i)=>{const w=(lo.t[i]||'').split(/\s+/).length;return Math.min(4.4,Math.max(2.8,1.2+w*0.22));});
  try{document.exitPointerLock&&document.exitPointerLock();}catch(e){}
  S.cine=true;S.camOut=filmCam;document.body.classList.add('dfilm');root.classList.add('on');$('.veil').style.opacity=1;$('.ti').textContent=p.name;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{root.classList.add('in');$('.ti').classList.add('on');}));say(0);
  addEventListener('keydown',onKey,true);addEventListener('keyup',onKey,true);addEventListener('pointerdown',onTap,true);
  try{setRadioDuck(0.45);sfx('discover');}catch(e){}/* (a soft swell, the radio dipped under it: both follow the sound setting) */
  console.info('[discovery] film of',p.id,shots.map(s=>s.p(0).map(v=>+v.toFixed(1))));}
/* back to Miko: from the shot beside her the follow camera eases in (main.js camEase); from afar a dip to black and a cut */
function finish(near){if(!F.on)return;F.on=false;removeEventListener('keydown',onKey,true);removeEventListener('keyup',onKey,true);removeEventListener('pointerdown',onTap,true);
  S.camOut=null;S.cine=false;if(near)S.camEase=1.3;else S.camSnap=true;
  const veil=$('.veil');if(near)veil.style.opacity=0;else{veil.style.transition='opacity .45s';requestAnimationFrame(()=>{veil.style.opacity=0;});}
  root.classList.remove('in');$('.ti').classList.remove('on');$('.sub').classList.remove('on');document.body.classList.remove('dfilm');
  setTimeout(()=>{if(F.on)return;root.classList.remove('on');veil.style.transition='';},800);try{setRadioDuck(1);}catch(e){}}
export const filmOn=()=>F.on;
const place=async id=>(await import('./explore.js')).PLACES.find(q=>q.id===id);
window.__mikoFilm={play:async id=>{const p=await place(id);if(p)playFilm(p);},offer:async id=>{const p=await place(id);if(p)offerFilm(p);},plan:async id=>{const p=await place(id);return p&&plan(p,LORE[id]);},F};/* (tests) */
