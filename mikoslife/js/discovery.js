// ============================================================================
//  The discovery film (2026-12-06, the owner): after a find's stamp, "Tab view discovery". A short film of the place, three or four
//  shots (wide, its icon, a low look up at it, Miko in front of it), letterboxed, with its story told one line a shot in white
//  hand-drawn words. The shots are the place's own (LORE: its fixed focus and hand-picked spots round it), kept while their path is in
//  open air and they still see 70% of the subject; a search round it fills in, held to the same line-of-sight test (2026-12-08).
//  Any key, a click or a tap skips. The hour, the weather and the glasses stay as they are; nothing is saved.
// ============================================================================
import {S,camera,solidAt} from './core.js';
import {heightAt,flyTopAt,LANDMARKS} from './world.js';
import {camClear,camColAt} from './camcol.js';
import {Q} from './quality.js';
import {sfx} from './audio.js';
import {setRadioDuck} from './radio.js';
import {cineRelease} from './memcine.js';/* (2026-12-13, the owner: memory and tour one film) */
import {tip,learn} from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */

/* each place: its lines (t); what the film looks at, a fixed point in the world (at: the landmark itself, measured 2026-12-08, never
   where Miko stands), the side it is seen from (face: the find spot's side), how tall it is from the ground (h), where its icon starts
   (b, a sign up on a roof) and how wide (r); cams: hand-picked shots from the open air round it, each [from x,y,z, to x,y,z, look
   height from, to], checked to see at least 70% of it */
export const LORE={
  fiveroses:{at:[461.9,1403.6],face:-2.16,b:70,h:118,r:30,cams:[[400.9,96,1362.8,407,96.8,1366.9,0.45,0.55],[373.2,96,1344.3,382.1,96.8,1350.2,0.45,0.55],[334.4,96,1318.4,347.1,96.8,1326.9,0.45,0.55],[421.6,96,1342.3,425.6,96.8,1348.4,0.45,0.55]],t:['Since 1948 these red letters have glowed over the Lachine Canal.','They stand on the roof of an old flour mill at the mouth of the canal.','The sign once ended in the English word Flour, taken down in the late 1970s.','For Montrealers it is part of the skyline, as much as any tower.']},
  source:{at:[92.7,972.3],face:-2.83,h:14,r:5,cams:[[92.7,7.8,989.4,92.7,8.6,987.7,0.45,0.55],[104.8,7.8,984.4,103.6,8.6,983.2,0.45,0.55],[109.8,7.8,972.3,108.1,8.6,972.3,0.45,0.55],[104.8,7.8,960.2,103.6,8.6,961.4,0.45,0.55]],t:['Source is a giant head by the Catalan artist Jaume Plensa.','It is drawn in steel letters from many alphabets, so the light passes right through it.','Its calm face seems to be listening to the city around it.']},
  gallery:{at:[2,764],face:-1.19,h:7,r:8,cams:[[-8.8,3.6,780.2,-7.7,4.4,778.6,0.45,0.55],[-20.7,3.6,798,-18.4,4.4,794.6,0.45,0.55],[-11.8,14.7,777.8,-10.4,15.5,776.4,0.45,0.55],[-1.6,3.6,783.2,-1.2,4.4,781.3,0.45,0.55]],t:['A small gallery on a quiet square off Rue Queen.','These blocks were once warehouses and workshops serving the canal and the port.','Artists moved in when the factories moved out, and the walls filled with paintings.','Inside hang works from many times and places, there for anyone who wanders in.']},
  secret:{at:[475.2,708.3],face:2.73,h:45,r:22,cams:[[487.4,50,599,486.4,50.6,607.7,0.5,0.6],[454.6,30,600.2,456.2,30.6,608.8,0.5,0.6],[478.7,23.7,408.3,478.4,24.3,432.3,0.5,0.6]],t:['A quiet edge of the port, where the city goes still.','Nearby rises Silo No. 5, a giant grain elevator, empty since the 1990s.','Grain from the prairies once poured through here onto ships bound for Europe.','Few people find this corner.']},
  bonjour:{at:[303.6,210.5],face:-0.52,h:3,r:8,cams:[[292.7,2.2,229.6,293.6,2.8,228.1,0.4,0.5],[283.3,1.6,246,284.9,2.2,243.2,0.4,0.5],[275.3,1.8,259.9,277.6,2.4,255.9,0.4,0.5]],t:['A word taller than Miko, saying hello to everyone on the quays.','Bonjour is often the first word a visitor hears in Montréal.','The Old Port behind it opened to walkers for the city\'s 350th birthday in 1992.']},
  gibbys:{at:[120.1,356.4],face:-0.87,h:9,r:10,cams:[[98.6,1.6,344.7,100.3,2.2,345.6,0.5,0.6],[104.9,1.7,375.6,106.1,2.3,374.1,0.5,0.6],[84.7,1.6,352.9,87.5,2.2,353.2,0.5,0.6]],t:['Gibby\'s serves steak inside stone buildings from the early 1800s on Place d\'Youville.','Thick walls, low beams and fireplaces make it feel two hundred years old inside, because it is.','Its courtyard is one of the calmest corners of Old Montréal.','For many families it is the place for a birthday or a big night out.']},
  flyjin:{at:[9,328.9],face:1.06,h:10,r:4,cams:[[19.4,3.2,334.8,18.6,3.8,334.3,0.7,0.8],[19.4,4,334.8,18.6,4.6,334.3,0.7,0.8]],t:['Flyjin hides down a narrow lane, a Japanese-inspired bar under old stone.','Follow the glow.','Late at night the lane fills with music, neon and low voices.']},
  metro:{at:[-425.9,321.4],face:1.06,h:5,r:4,cams:[[-425.9,3.7,331.2,-425.9,4.5,330.2,0.45,0.55],[-419,3.7,328.3,-419.7,4.5,327.6,0.45,0.55],[-416.1,3.7,321.4,-417.1,4.5,321.4,0.45,0.55],[-419,3.7,314.5,-419.7,4.5,315.2,0.45,0.55]],t:['This green iron entrance is a real piece of the Paris Métro, designed by Hector Guimard around 1900.','Paris gave it to Montréal after the city\'s own métro opened in 1966.','Its curling stems and orange lamps look like plants growing out of the pavement.']},
  armes:{at:[-51.1,-21.9],face:-0.91,h:10,r:5,cams:[[-51.1,14.1,-9.7,-51.1,14.9,-10.9,0.45,0.55]],t:['Place d\'Armes is one of the oldest squares in Montréal.','In the middle stands Paul de Chomedey de Maisonneuve, who founded the town in 1642.','Around him rise Notre-Dame, the Bank of Montreal and the city\'s first skyscraper.']},
  notredame:{at:[8.7,1.2],face:-2.04,h:62,r:23,cams:[[-44.9,42.7,-52.4,-39.5,43.5,-47,0.45,0.55]],t:['Notre-Dame was built between 1824 and 1829, then the largest church in North America.','Its architect, James O\'Donnell, was an Irish Protestant from New York.','He grew so attached to it that he became Catholic and was buried in its crypt.','Inside, a deep blue ceiling is scattered with golden stars.']},
  roue:{at:[619.6,-430.8],face:-1.54,h:60,r:30,cams:[[546.3,30.6,-428.5,553.6,31.4,-428.7,0.45,0.55],[512.9,30.6,-427.5,523.6,31.4,-427.8,0.45,0.55],[551.2,30.6,-457.3,558,31.4,-454.7,0.45,0.55],[466.3,30.6,-426.1,481.6,31.4,-426.6,0.45,0.55]],t:['La Grande Roue opened in 2017, the year Montréal turned 375.','At 60 metres, it is the tallest Ferris wheel in Canada.','Its cabins are heated in winter and cooled in summer, so it turns all year.','From the top you can see the river, the bridge and the whole Old Port.']},
  horloge:{at:[850.6,-848.4],face:-0.94,h:45,r:8,cams:[[850.6,24.9,-793.4,850.6,25.7,-798.9,0.45,0.55]],t:['The Clock Tower stands at the end of its pier, built just after the First World War.','It honours the sailors who were lost at sea in that war.','For a century its four faces have greeted ships coming up the St. Lawrence.','Its narrow stairs climb past the clockwork to a wide view of the river.']},
  brewskey:{at:[405.3,-530.6],face:-1.89,h:12,r:8,cams:[[379.3,25.2,-542.2,381.4,25.8,-541.3,0.2,0.3],[376.9,25.2,-531.1,379.2,25.8,-531.1,0.2,0.3]],t:['Brewskey pours beer brewed right here, under old stone and wooden beams.','Rue Saint-Paul is among the oldest streets in the city, laid out in the 1600s.','Merchants once stored furs, wine and grain in buildings like this one.','Now it is a place for long talks and one more round.']},
  pjc:{at:[222.4,-393.2],face:1.07,h:20,r:4,cams:[[239.7,21.5,-375.9,238,22.3,-377.6,0.45,0.55]],t:['Place Jacques-Cartier slopes down to the port, and began as a market in the early 1800s.','At the top stands Nelson\'s Column, raised in 1809, the oldest monument in the city.','The square is named for Jacques Cartier, who sailed up the St. Lawrence in 1535.','Today it belongs to painters, flower sellers and street musicians.']},
  champ:{at:[118,-427.9],face:-0.99,h:6,r:16,cams:[[79.7,25,-416.4,82.8,25.6,-417.3,0.2,0.3],[60,32,-405,64.6,32.6,-406.8,0.2,0.3]],t:['Champ-de-Mars was once a parade ground where soldiers drilled.','The low stones along its edge are what is left of the town walls of the 1700s.','They lay buried under a parking lot until archaeologists found them in the 1980s.','Now it is a quiet lawn where you can trace the edge of the old city.']},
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
  prPlace=p;clearTimeout(prT);clearInterval(prOff);prLeft=8000;prT=setTimeout(()=>{if(prPlace!==p)return;
    /* (2026-12-13, the owner: learn-by-doing tips) the prompt's 8 s are counted only while it can be used: the glasses case, the map or a page first holds it, never loses the film. The tip only for the case: the map hides lines, and once it shuts the prompt is back */
    prOff=setInterval(()=>{if(prPlace!==p){clearInterval(prOff);return;}const f=free();pr.style.opacity=f?1:0;if(f&&(prLeft-=250)<=0)hidePrompt();
      else if(!f&&open('specs')&&!Q.touch)tip('tab-film-case','Close the case, then {film}',{keys:true,ttl:8,ok:()=>!!prPlace});},250);},2600);}
function hidePrompt(){clearTimeout(prT);clearInterval(prOff);prPlace=null;if(pr)pr.style.opacity=0;}
let prLeft=0;
addEventListener('keydown',e=>{if(e.code!=='Tab'||!prPlace||!pr||e.repeat)return;if(!free()){if(open('specs'))tip('tab-film-case','Close the case, then {film}',{keys:true,ttl:8,ok:()=>!!prPlace});return;}/* (2026-12-13, the owner: learn-by-doing tips) */if(pr.style.opacity==='0')return;e.preventDefault();e.stopImmediatePropagation();learn('tab-film-case');playFilm(prPlace);},true);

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
/* the subject: a fixed point in the world (LORE at), never where Miko stands; r across, from b up to h over its ground */
function subject(p,lo){let x,z;if(lo.at)[x,z]=lo.at;else{const lm=lo.f&&LANDMARKS.find(q=>q.name===lo.f);x=lm?lm.x:p.x;z=lm?lm.z:p.z;}
  const gy=lo.y??heightAt(x,z),b=lo.b||0;return {x,z,gy,r:lo.r,y0:gy+b,y1:gy+lo.h,Y:k=>gy+b+(lo.h-b)*k};}
const inS=(S,x,y,z)=>Math.hypot(x-S.x,z-S.z)<S.r+1.5&&y>S.y0-1.5&&y<S.y1+1.5;
/* the camera at a sees point b of the subject: nothing drawn stands between (camcol), no drawn building's walls (their roofs' 2 m cells,
   a metre at a time) and no ground, unless what the line meets first is the subject itself */
function sight(a,b,S){const L=dist(a,b);if(L<1e-3)return true;const dx=(b[0]-a[0])/L,dy=(b[1]-a[1])/L,dz=(b[2]-a[2])/L,t=camClear(a[0],a[1],a[2],dx,dy,dz,L),end=Math.min(t,L);
  for(let s=1;s<end;s+=1){const x=a[0]+dx*s,y=a[1]+dy*s,z=a[2]+dz*s;if(inS(S,x,y,z))return true;const top=flyTopAt(x,z);if((top>-1e8&&y<top-0.3)||y<heightAt(x,z)-0.3)return false;}
  return t>=L-0.3||inS(S,a[0]+dx*t,a[1]+dy*t,a[2]+dz*t);}
/* how much of the subject a camera sees: 5 points across it by 4 up it, the share with a clear line */
function seen(c,S){const yw=Math.atan2(S.x-c[0],S.z-c[2]),tx=Math.cos(yw),tz=-Math.sin(yw);let ok=0;
  for(const u of [-0.7,-0.35,0,0.35,0.7])for(const k of [0.12,0.38,0.64,0.9])if(sight(c,V(S.x+tx*u*S.r,S.Y(k),S.z+tz*u*S.r),S))ok++;return ok/20;}
/* the film: the place's own hand-picked shots (LORE cams, measured from the streets, squares and quays round it) while they still see it,
   Miko in front of it last; a search round it only when those fail, and it too must see at least 70% of the subject */
function plan(p,lo){const M=dog().pos,S=subject(p,lo),fx=S.x,fz=S.z,gy=S.gy,h=lo.h,r=S.r,Y=S.Y,mid=V(fx,Y(0.5),fz);
  try{camColAt(fx,Y(0.4),fz);}catch(e){}/* (the wall grid round the place itself, not round Miko) */
  const ok=(sh,q=0.7)=>works(sh,1e9)&&[0,0.5,1].every(e=>seen(sh.p(e),S)>=q);
  const hand=(lo.cams||[]).map(c=>({p:e=>V(lerp(c[0],c[3],e),lerp(c[1],c[4],e),lerp(c[2],c[5],e)),l:e=>V(fx,Y(lerp(c[6],c[7],e)),fz)})).filter(sh=>ok(sh));
  const a0=lo.face??(Math.hypot(M.x-fx,M.z-fz)>4?Math.atan2(M.x-fx,M.z-fz):p.yaw+Math.PI);/* (the search starts on the side it faces, or the side Miko came from) */
  const at=(a,d,y)=>V(fx+Math.sin(a)*d,y,fz+Math.cos(a)*d);
  const pick=mk=>{for(const up of [0,1,2])for(const o of TRY){const sh=mk(a0+o,up);if(ok(sh))return sh;}return null;};
  const auto=[/* wide: far and high, drifting sideways */()=>{const D=Math.max(46,r*3+h*1.3);return pick((a,up)=>({p:e=>at(a-0.16+0.32*e,D*(1-0.06*e),gy+Math.max(16,h*0.8)+up*14+3*e),l:e=>V(fx,Y(0.45),fz)}));},
    /* its icon: nearer, a slow push and a little orbit */()=>{const d2=Math.max(13,r*1.8+h*0.45);return pick((a,up)=>({p:e=>at(a+0.42-0.22*e,d2*(1-0.18*e)+up*6,gy+h*0.78+up*8),l:e=>V(fx,Y(0.8+0.06*e),fz)}));},
    /* low, looking up at it */()=>{const d3=Math.max(7,r*1.3+3);return pick((a,up)=>({p:e=>{const q=at(a-0.55-0.14*e,d3+up*4,0);q[1]=heightAt(q[0],q[2])+1.3+0.5*e+up*2;return q;},l:e=>V(fx,Y(0.62+0.3*e),fz)}));}];
  /* Miko in front of it: low behind her, the view split between her and the subject (her ray clear, half the subject seen) */
  const ux=(fx-M.x)/(Math.hypot(fx-M.x,fz-M.z)||1),uz=(fz-M.z)/(Math.hypot(fx-M.x,fz-M.z)||1);let mk=null;
  for(const [bk,sd,y0] of [[3.4,1.1,0.9],[3.4,-1.1,0.9],[2.6,0.7,1.2],[2.6,-0.7,1.2],[4.5,1.6,2.2],[4.5,-1.6,2.2],[2,0,1.6]]){
    const sh={p:e=>V(M.x-ux*(bk-0.7*e)+uz*sd,M.y+y0+0.3*e,M.z-uz*(bk-0.7*e)-ux*sd),l:e=>{const c=sh.p(e),dm=Math.hypot(M.x-c[0],M.z-c[2]),df=Math.hypot(fx-c[0],fz-c[2]),pm=Math.atan2(M.y+0.35-c[1],dm),pf=Math.atan2(Y(0.55)-c[1],df);
      const pt=Math.min(pm+0.22,(pm+pf)/2)/* (she stays in the lower part of the frame, under the letterbox) */,yw=Math.atan2(fx-c[0],fz-c[2]);return V(c[0]+Math.sin(yw)*Math.cos(pt)*10,c[1]+Math.sin(pt)*10,c[2]+Math.cos(yw)*Math.cos(pt)*10);}};
    if(Math.hypot(fx-M.x,fz-M.z)<90&&works(sh,1e9,V(M.x,M.y+0.35,M.z))&&seen(sh.p(0),S)>=0.5&&seen(sh.p(1),S)>=0.5){mk=sh;break;}}
  /* nothing found: straight above it, looking down, turning slowly (always open sky) */
  const over=k=>({over:1,p:e=>at(a0+k+0.3*e,r+8,Math.max(gy+h+26,flyTopAt(fx,fz)+20)),l:e=>mid});
  const L=lo.t.length,out=hand.slice(0,L-1);for(let i=0;out.length<L-1;i++){const s=i<auto.length?auto[i]():over(i*1.6);if(s)out.push(s);}
  out.push(mk||hand[L-1]||auto[2]()||over(4.4));out.forEach(s=>{s.near=s===mk;});return out;}

// ---------------------------------------------------------------- the film
const F={on:false,shots:null,k:0,t:0,dur:[],out:-1,lo:null,after:null};
function build(){if(root)return;root=document.createElement('div');root.id='dfilm';root.innerHTML='<div class="veil"></div><div class="lb t"></div><div class="lb b"></div><div class="ti"></div><div class="sub"></div>';document.body.appendChild(root);}
const $=s=>root.querySelector(s);
function say(i){const s=$('.sub');s.classList.remove('on');setTimeout(()=>{if(!F.on||F.k!==i)return;s.textContent=F.lo.t[i]||'';s.classList.add('on');},i?260:700);}
function filmCam(cam,dt){if(!F.on)return;F.t+=dt;const veil=$('.veil');
  if(F.out>=0){F.out+=dt;veil.style.opacity=Math.min(1,F.out/0.28);if(F.out>=0.3)finish(false);}
  else{let d=F.dur[F.k];if(F.t>=d){if(F.k+1<F.shots.length){F.k++;F.t=0;d=F.dur[F.k];say(F.k);if(F.k===1)$('.ti').classList.remove('on');}else if(F.shots[F.k].near){finish(true);return;}else{F.out=0;F.t=d;}}
    const last=F.k===F.shots.length-1,t=F.t,v=F.k===0?Math.max(0,1-t/0.55):Math.max(0,1-t/0.25);veil.style.opacity=Math.max(v,last?0:Math.max(0,(t-(d-0.22))/0.22)).toFixed(3);}
  if(!F.on)return;const sh=F.shots[F.k],e=ease(Math.min(1,F.t/F.dur[F.k])),p=sh.p(e),l=sh.l(e);cam.position.set(p[0],p[1],p[2]);cam.lookAt(l[0],l[1],l[2]);cam.fov=52;cam.updateProjectionMatrix();
  if(F.cont){F.cont=false;try{cineRelease(true);}catch(e){}}}/* (2026-12-13, the owner: memory and tour one film) the tour's first frame is up: the memory's black and bars go from under it */
const skip=()=>{if(F.out>=0)return;if(F.shots[F.k].near)finish(true);else F.out=0;};
function onKey(e){if(!F.on)return;e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown')skip();}/* any key: back to Miko (from beside her eased, from afar through a dip) */
function onTap(e){if(!F.on)return;e.stopPropagation();skip();}
/* o.cont (2026-12-13, explore.js after the memory's film, memcine.js): the bars are already in and the screen black, the tour opens from it;
   o.after: run once the film is over. True when it plays */
export function playFilm(p,o={}){const lo=LORE[p.id];if(F.on||!lo||!dog()||!free())return false;hidePrompt();build();
  let shots;try{shots=plan(p,lo);}catch(err){console.warn('[discovery] no film',err);return false;}
  F.on=true;F.shots=shots;F.k=0;F.t=0;F.out=-1;F.lo=lo;F.cont=!!o.cont;F.after=o.after||null;F.dur=shots.map((s,i)=>{const w=(lo.t[i]||'').split(/\s+/).length;return Math.min(4.4,Math.max(2.8,1.2+w*0.22));});
  try{document.exitPointerLock&&document.exitPointerLock();}catch(e){}
  S.cine=true;S.camOut=filmCam;document.body.classList.add('dfilm');root.classList.add('on');$('.veil').style.opacity=1;$('.ti').textContent=p.name;
  if(o.cont){root.querySelectorAll('.lb').forEach(b=>{b.style.transition='none';});root.classList.add('in');void root.offsetWidth;root.querySelectorAll('.lb').forEach(b=>{b.style.transition='';});requestAnimationFrame(()=>$('.ti').classList.add('on'));}
  else requestAnimationFrame(()=>requestAnimationFrame(()=>{root.classList.add('in');$('.ti').classList.add('on');}));say(0);
  addEventListener('keydown',onKey,true);addEventListener('keyup',onKey,true);addEventListener('pointerdown',onTap,true);
  try{setRadioDuck(0.45);if(!o.cont)sfx('shimmer');}catch(e){}/* (a soft swell, the radio dipped under it: both follow the sound setting) */
  console.info('[discovery] film of',p.id,shots.map(s=>s.p(0).map(v=>+v.toFixed(1))));return true;}
/* back to Miko: from the shot beside her the follow camera eases in (main.js camEase); from afar a dip to black and a cut */
function finish(near){if(!F.on)return;F.on=false;removeEventListener('keydown',onKey,true);removeEventListener('keyup',onKey,true);removeEventListener('pointerdown',onTap,true);
  if(F.cont){F.cont=false;try{cineRelease(true);}catch(e){}}
  S.camOut=null;S.cine=false;if(near)S.camEase=1.3;else S.camSnap=true;
  const veil=$('.veil');if(near)veil.style.opacity=0;else{veil.style.transition='opacity .45s';requestAnimationFrame(()=>{veil.style.opacity=0;});}
  root.classList.remove('in');$('.ti').classList.remove('on');$('.sub').classList.remove('on');document.body.classList.remove('dfilm');
  setTimeout(()=>{if(F.on)return;root.classList.remove('on');veil.style.transition='';},800);try{setRadioDuck(1);}catch(e){}
  if(window.__mikoLock)window.__mikoLock();/* (2026-12-13, the owner: learn-by-doing tips) back to Miko: the mouse back to looking round (a key that skipped is a gesture; a film that ran out is not: then the click tip) */
  const a=F.after;F.after=null;if(a)try{a();}catch(e){console.warn('[discovery] after the film',e);}}
export const filmOn=()=>F.on;
const place=async id=>(await import('./explore.js')).PLACES.find(q=>q.id===id);
window.__mikoFilm={play:async id=>{const p=await place(id);if(p)playFilm(p);},offer:async id=>{const p=await place(id);if(p)offerFilm(p);},plan:async id=>{const p=await place(id);return p&&plan(p,LORE[id]);},seen:async(id,c)=>{const p=await place(id),S=subject(p,LORE[id]);camColAt(S.x,S.Y(0.4),S.z);return {seen:seen(c,S),air:airAt(c[0],c[1],c[2]),S};},F};/* (tests) */

// ---------------------------------------------------------------- the find itself (2026-12-12, the owner: "make the screen sorta feel like an
//  accomplishment"; calmed 2026-12-13: "knowledge obtained", cozy and cute): a soft warm glow, motes of light drifting up from the place,
//  a soft vignette, the world hushing a moment as the camera leans in (main.js: S.slowMo, S.fovPush), and a ribbon sliding in: "New place", the name, "12 of 15 places". ~3.6 s,
//  any key or a tap ends it sooner. Drawn on the page over the game (never through the glasses' looks). done() then chains the rest: the
//  postcard when the find gave something (glasses, the telescope, a station), the film's prompt.
const ccss=document.createElement('style');ccss.textContent=`
#dcel{position:fixed;inset:0;z-index:50;pointer-events:none;display:none}#dcel.on{display:block}
#dcel canvas{position:absolute;inset:0;width:100%;height:100%}
#dcel .fl{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at var(--x,50%) var(--y,45%),rgba(255,248,226,.92) 0,rgba(255,222,160,.5) 16%,rgba(255,196,130,.16) 42%,rgba(255,190,120,0) 70%)}
#dcel.on .fl{animation:dcFlash 1.8s ease-out both}
@keyframes dcFlash{0%{opacity:0}25%{opacity:.42}100%{opacity:0}}/* (2026-12-13, the owner: cozy, not a party: a soft warm glow, no flash) */
#dcel .vg{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 75% 70% at 50% 46%,rgba(12,9,6,0) 52%,rgba(12,9,6,.58) 100%);transition:opacity .7s ease}
#dcel.in .vg{opacity:1}
#dcel .bn{position:absolute;left:50%;top:14vh;transform:translate(calc(-50% - 70px),0);opacity:0;transition:transform .9s cubic-bezier(.2,.8,.3,1),opacity .6s ease;text-align:center;filter:drop-shadow(0 10px 24px rgba(10,8,6,.38))}
#dcel.in .bn{transform:translate(-50%,0);opacity:1}
#dcel.out .bn{transform:translate(-50%,-18px);opacity:0;transition:transform .5s ease-in,opacity .45s ease-in}
#dcel.out .vg{opacity:0;transition-duration:.5s}
#dcel .rb{position:relative;padding:15px 62px 13px;min-width:min(360px,80vw);max-width:calc(100vw - 40px);box-sizing:border-box;background:var(--ek-sheet,#efebe2);color:var(--ek-ink,#1f1d1a);
  clip-path:polygon(0 0,100% 0,calc(100% - 22px) 50%,100% 100%,0 100%,22px 50%)}
#dcel .rb::before,#dcel .rb::after{content:'';position:absolute;left:30px;right:30px;height:1px;background:var(--ek-acc,#b5541f);opacity:.75}#dcel .rb::before{top:6px}#dcel .rb::after{bottom:6px}
#dcel .k{font:600 11px/1 var(--ek-sans,Inter,sans-serif);letter-spacing:.34em;padding-left:.34em;text-transform:uppercase;color:var(--ek-acc,#b5541f)}
#dcel .n{font:italic 500 min(8.4vw,54px)/1.08 var(--ek-serif,Georgia,serif);letter-spacing:-.01em;margin:7px 0 5px;white-space:nowrap}
#dcel.in .n{animation:dcName 1.1s ease-out .2s both}
@keyframes dcName{0%{opacity:0;transform:scale(1.03);letter-spacing:.03em}100%{opacity:1;transform:none;letter-spacing:-.01em}}
#dcel .c{font:500 13px/1 var(--ek-sans,Inter,sans-serif);letter-spacing:.08em;color:var(--ek-ink-2,#5f5a52);font-variant-numeric:lining-nums tabular-nums}
#dcel .d{display:flex;justify-content:center;gap:5px;margin-top:9px}
#dcel .d i{width:7px;height:7px;transform:rotate(45deg);border:1px solid var(--ek-ink-2,#5f5a52);box-sizing:border-box}
#dcel .d i.on{background:var(--ek-ink,#1f1d1a);border-color:var(--ek-ink,#1f1d1a)}
#dcel .d i.nw{background:var(--ek-acc,#b5541f);border-color:var(--ek-acc,#b5541f)}
#dcel.in .d i.nw{animation:dcPop .7s ease-out .55s both}
@keyframes dcPop{0%{transform:rotate(45deg) scale(0)}100%{transform:rotate(45deg) scale(1)}}
@media (prefers-reduced-motion:reduce){#dcel .bn{transition:opacity .3s}#dcel.in .n{animation:none}}
`;document.head.appendChild(ccss);
const C={on:false,el:null,cv:null,g:null,P:[],t0:0,last:0,done:null,T:[],end:0,out:false};
const RM=()=>matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/* where the place is on screen (its landmark, half way up), kept inside the frame; behind the camera: up the middle */
function placeXY(p){const lo=LORE[p.id];let x=p.x,z=p.z,y;if(lo&&lo.at){[x,z]=lo.at;y=heightAt(x,z)+(lo.h||4)*0.5;}else{const d=dog();y=(d?d.pos.y:heightAt(x,z))+1.5;}
  const v=camera.position.clone().set(x,y,z).project(camera),W=innerWidth,H=innerHeight;if(!(v.z<1)||!Number.isFinite(v.x))return [W*0.5,H*0.42];
  return [Math.min(0.88,Math.max(0.12,v.x*0.5+0.5))*W,Math.min(0.8,Math.max(0.18,0.5-v.y*0.5))*H];}
/* (2026-12-13, the owner: "knowledge obtained", cozy and cute, not a party) in place of the confetti: soft motes of warm light drifting
   up from the place like dust in a sunbeam, and a few small gold sparkles twinkling slowly */
function burst(x,y){const n=RM()?8:26;
  for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()*2-1)*1.0,v=30+Math.random()*80;C.P.push({x:x+(Math.random()*2-1)*46,y:y+(Math.random()*2-1)*22,vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:2+Math.random()*3,tw:Math.random()*6.3,life:2+Math.random()*1.2,age:-Math.random()*0.6,k:2});}
  for(let i=0;i<(RM()?3:10);i++){const a=Math.random()*6.283,v=20+Math.random()*70;C.P.push({x:x+(Math.random()*2-1)*30,y:y+(Math.random()*2-1)*20,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,s:4+Math.random()*5,tw:Math.random()*6.3,life:1.4+Math.random()*1,age:-Math.random()*0.5,k:1});}}
function star(g,x,y,s){g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,r=k%2?s*0.22:s;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.closePath();g.fill();}
function celTick(now){if(!C.on)return;const dt=Math.min(0.05,(now-C.last)/1000)||0.016;C.last=now;const t=(now-C.t0)/1000,g=C.g,dpr=C.dpr;
  const W=innerWidth,H=innerHeight;if(C.cv.width!==Math.round(W*dpr)||C.cv.height!==Math.round(H*dpr)){C.cv.width=Math.round(W*dpr);C.cv.height=Math.round(H*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  for(const q of C.P){q.age+=dt;if(q.age<0)continue;if(q.k===0){q.vx*=Math.exp(-1.6*dt);q.vy=q.vy*Math.exp(-1.6*dt)+620*dt;q.x+=q.vx*dt+Math.sin(q.f)*24*dt;q.y+=q.vy*dt;q.r+=q.vr*dt;q.f+=q.vf*dt;
      const al=Math.min(1,(q.life-q.age)/0.5);if(al<=0)continue;g.globalAlpha=al;g.fillStyle=q.c;g.save();g.translate(q.x,q.y);g.rotate(q.r);g.scale(1,Math.cos(q.f));g.fillRect(-q.w/2,-q.h/2,q.w,q.h);g.restore();}
    else if(q.k===2){q.vx*=Math.exp(-1.1*dt);q.vy=q.vy*Math.exp(-1.1*dt)-10*dt;q.tw+=dt*2.2;q.x+=q.vx*dt+Math.sin(q.tw)*10*dt;q.y+=q.vy*dt;/* a mote: rising, swaying, a soft glow */
      const al=Math.max(0,Math.min(1,q.age/0.35,(q.life-q.age)/0.8))*(0.75+0.25*Math.sin(q.tw*1.7));if(al<=0)continue;g.globalAlpha=al;const r=q.s*3.2,gr=g.createRadialGradient(q.x,q.y,0,q.x,q.y,r);
      gr.addColorStop(0,'rgba(255,246,222,.95)');gr.addColorStop(0.3,'rgba(255,226,170,.5)');gr.addColorStop(1,'rgba(255,214,150,0)');g.fillStyle=gr;g.beginPath();g.arc(q.x,q.y,r,0,6.283);g.fill();}
    else{q.vx*=Math.exp(-2.2*dt);q.vy=q.vy*Math.exp(-2.2*dt)+12*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.tw+=dt*6;const al=Math.max(0,Math.min(1,(q.life-q.age)/0.4))*(0.55+0.45*Math.sin(q.tw));if(al<=0)continue;
      g.globalAlpha=al;g.fillStyle='#fff3cf';star(g,q.x,q.y,q.s*(0.7+0.3*Math.sin(q.tw*0.7)));g.fillStyle='#e8b664';g.globalAlpha=al*0.8;star(g,q.x,q.y,q.s*0.45);}}
  g.globalAlpha=1;
  /* the world slows a moment as the camera pushes in, then eases back (both back to normal by the end) */
  if(!RM()){const sm=t<0.3?1-0.3*(t/0.3):t<0.9?0.7:t<1.9?0.7+0.3*ease((t-0.9)/1):1;S.slowMo=C.out?1:sm;S.fovPush=C.out?0:3*ease(Math.min(1,t/1.6));/* (2026-12-13: a gentle hush, not a freeze) */}
  if(C.on)requestAnimationFrame(celTick);}
function celEnd(){if(!C.on||C.out)return;C.out=true;S.slowMo=1;S.fovPush=0;C.el.classList.add('out');C.el.classList.remove('in');C.T.push(setTimeout(celStop,520));}
function celStop(){if(!C.on)return;C.on=false;C.T.forEach(clearTimeout);C.T=[];removeEventListener('keydown',celKey,true);removeEventListener('pointerdown',celKey,true);
  S.slowMo=1;S.fovPush=0;document.body.classList.remove('celebrating');C.el.classList.remove('on','in','out');C.P.length=0;C.g.clearRect(0,0,C.cv.width,C.cv.height);const d=C.done;C.done=null;if(d)try{d();}catch(e){console.warn('[discovery] after the find',e);}}
/* any key (not one held from before, not in the first half second) or a tap: it ends sooner; the key still does its own thing */
function celKey(e){if(!C.on||e.repeat||performance.now()-C.t0<600)return;celEnd();}
export function celebrate(p,n,total,done){if(C.on)celStop();
  if(!C.el){C.el=document.createElement('div');C.el.id='dcel';C.el.innerHTML='<div class="vg"></div><div class="fl"></div><canvas></canvas><div class="bn"><div class="rb"><div class="k">New place</div><div class="n"></div><div class="c"></div><div class="d"></div></div></div>';document.body.appendChild(C.el);C.cv=C.el.querySelector('canvas');C.g=C.cv.getContext('2d');}
  C.dpr=Math.min(1.5,devicePixelRatio||1);C.el.querySelector('.n').textContent=p.name;C.el.querySelector('.c').textContent=`${n} of ${total} places`;
  C.el.querySelector('.d').innerHTML=Array.from({length:total},(_,i)=>`<i class="${i<n-1?'on':i===n-1?'nw':''}"></i>`).join('');
  const [x,y]=placeXY(p);C.el.style.setProperty('--x',x+'px');C.el.style.setProperty('--y',y+'px');
  C.on=true;C.out=false;C.done=done;document.body.classList.add('celebrating');C.P.length=0;C.t0=C.last=performance.now();burst(x,y);C.el.classList.remove('in','out');void C.el.offsetWidth;C.el.classList.add('on');
  C.T.push(setTimeout(()=>{if(C.on&&!C.out)C.el.classList.add('in');},60));C.T.push(setTimeout(celEnd,3600));
  addEventListener('keydown',celKey,true);addEventListener('pointerdown',celKey,true);requestAnimationFrame(celTick);}
export const celebrating=()=>C.on;
window.__mikoCel={C,celebrate,end:celEnd,tick:celTick};/* (tests) */
