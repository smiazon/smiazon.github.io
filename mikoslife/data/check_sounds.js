/* A dry walk for the town's sounds (2026-12-28): nothing is heard, every sound that would play is counted, under the old rules and the new.
   In the game's page: C=await import('/data/check_sounds.js'); C.WALK('stpaul') ... C.ALL() */
import {AU,sfx} from '/js/audio.js';import * as Wm from '/js/world.js';import * as A from '/js/actors.js';import {loudAt} from '/js/ambience.js';import {TOD} from '/js/daytime.js';import {ST,churchNear} from '/js/streetsound.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),RI=(a,b)=>Math.floor(a+Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)],sigEmit=()=>{};let nextBell=0;
function ambientOneShots(){if(AU.indoor)return;const z=AU.zone,P=AU.listener;
  const N=AU.near||{},SP=AU.spots||{},ld=AU.loud??0.3,night=!!AU.night,snow=AU.snowAmt||0;
  const jit=(p,d)=>[p[0]+rnd(-d,d),p[1]+rnd(-d,d)];const ring=(r0,r1)=>{const a=Math.random()*6.283,r=rnd(r0,r1);return [P.x+Math.cos(a)*r,P.z+Math.sin(a)*r];};
  const along=(g,sp)=>{const u=clamp(g.u+rnd(-sp,sp),0,g.l);return [g.ax+g.tx*u,g.az+g.tz*u];};/* (somewhere up or down that street) */
  const small={vol:clamp(1.15-0.65*ld,0.5,1)},street={vol:0.55+0.6*ld};
  // the water: lapping and a creaking hull at the edge, gulls over it, now and then an engine out on it; the cruise ship's horn is ambience.js's
  if(SP.water){const wd=SP.wd;if(wd<20){if(Math.random()<0.55*(1-wd/20))sfx('lap',...jit(SP.water,4));if(Math.random()<0.12)sfx('creak',...jit(SP.water,6));}
    if(wd<90&&snow<0.8&&Math.random()<0.32*(1-wd/90))sfx('gull',...jit(SP.water,18));
    if(wd<70&&Math.random()<0.035)sfx('boat',...SP.far);}
  // the cafés: cups and talk from their terraces
  if(SP.cafes&&SP.cafes.length){const k=Math.min(1,N.cafe||0.5),c=pick(SP.cafes);if(Math.random()<0.35*k)sfx('clink',...jit(c,2.5),small);if(Math.random()<0.3*k)sfx('murmur',...jit(c,4),street);}
  // Place Jacques-Cartier (world.js pjcAlive): its terraces, cups and glasses, talk, and now and then a guitar from one of them
  if(SP.pjc&&SP.pjc.length){const c=pick(SP.pjc),q=[c.x,c.z];if(Math.random()<0.5)sfx('clink',...jit(q,2.5),small);if(Math.random()<0.35)sfx('murmur',...jit(q,3),street);if(Math.random()<0.2)sfx('chatter',...jit(q,3),street);if(Math.random()<0.06){const m=jit(q,1);sfx('terrmusic',...m,small);sigEmit('music',{x:m[0],z:m[1],loud:0.5,range:40,kind:'terrace',src:'terrace'});}}
  /* voices by how busy the street is (AU.busy, from the walkers' street weights): the busiest have people passing all the time, groups
     talking; middling streets someone passing now and then; the quiet ones only a far-off murmur once in a while,
     no children's voices anywhere. Always somewhere round Miko, never on top of him */
  {const b=AU.busy??0.3;
    if(b>0.6){if(Math.random()<0.25+0.4*b)sfx('chatter',...ring(8,20));if(Math.random()<0.3*b)sfx('murmur',...ring(10,24));}
    else if(b>0.25){if(Math.random()<0.1+0.35*b)sfx(Math.random()<0.6?'chatter':'murmur',...ring(10,24));}
    else if(Math.random()<0.05)sfx('murmur',...ring(18,26));}
  // a square: the busker keeps one spot in it, pigeons about its middle
  if(SP.square){const q=[SP.square.x,SP.square.z];if((/^Place /.test(SP.square.n)||(AU.busy??0)>0.5)&&Math.random()<0.18){/* (the busker: in a real square or a busy walk, not a quiet lane) */const bp=AU.busker;if(!bp||Math.hypot(bp[0]-P.x,bp[1]-P.z)>45)AU.busker=jit(q,8);sfx('accordion',...AU.busker);sigEmit('music',{x:AU.busker[0],z:AU.busker[1],loud:0.6,range:45,kind:'accordion',src:'square busker'});}if(Math.random()<0.12)sfx('coo',...jit(q,6));}
  // the trees (the real ones, world.js TREES): birds in them (fewer at night), leaves in the wind; on the mountain at night, an owl
  {const T=SP.trees||[];if(T.length&&snow<0.5){const k=Math.min(1,T.length/4)*(night?0.5:1);if(Math.random()<0.25*k){const t=pick(T);sfx('bird',t[0],t[1],small);}if(T[0][2]<16&&Math.random()<0.2*k)sfx('rustle',T[0][0],T[0][1],{vol:small.vol*(0.6+0.6*Math.min(1,AU.wind||0))});}
    if(z==='mount'&&night&&Math.random()<0.15){const t=T.length?pick(T):N.park?ring(15,40):null;if(t)sfx('owl',t[0],t[1]);}}
  // houses: a fire crackling behind a front on a cold evening, a cat on a step
  if(N.homes&&SP.front){if(AU.cold&&night&&Math.random()<0.1)sfx('crackle',...SP.front,small);if(Math.random()<0.015)sfx('meow',...SP.front,small);}
  // the street: cars pass along the nearest road as often as the survey says (constant by McGill and Saint-Antoine, rare in the little
  // streets); horns and sirens only on the arterials (AU.art, ambience.js), sirens rarer at night
  if(SP.road&&Math.random()<0.01+0.14*ld*ld)sfx('carpass',...along(SP.road,25),street);
  {const A=AU.art;if(A&&A.d<35){/* (on the arterial itself, not a lane off it) */if(Math.random()<0.03+0.1*(ld-0.6)/0.4)sfx('horn',...along(A,40));if(Math.random()<(night?0.008:0.02))sfx('siren',...along(A,150));}}
  if((z==='plat'||z==='east')&&SP.road&&Math.random()<0.18)sfx('bikebell',...along(SP.road,20));
  // Chinatown: wind chimes from its shop doors
  if(SP.doors&&SP.doors.length&&Math.random()<0.25){const d=pick(SP.doors);sfx('chimes',d[0],d[1]);}
  if((AU.rainAmt||0)>0.3)for(let i=0;i<RI(1,4);i++)if(Math.random()<AU.rainAmt)((f)=>f())(()=>sfx('drip',P.x+rnd(-6,6),P.z+rnd(-6,6)));/* (off the eaves round her) */
  if(AU.nearChurch&&(AU.simT*1000)>nextBell&&!(AU.tollUntil>(AU.simT*1000))){nextBell=(AU.simT*1000)+rnd(20000,40000);const nc=AU.nearChurch;for(let i=0;i<4;i++)((f)=>f())(()=>sfx('bell',nc.x,nc.z));sigEmit('bell',{x:nc.x,z:nc.z,loud:0.7,range:260,src:nc.name||'church',count:4});}
}

const CH=[[-60,52],[415,-594]];
/* the walks: [x,z] to [x,z], followed at a dog's trot, the hour of the day */
export const PATHS={stpaul:{n:'Saint-Paul west',a:[60,150],b:[215,-60],h:13},stpaulN:{n:'Saint-Paul west, night',a:[60,150],b:[215,-60],h:21.5},water:{n:'By the water, the quays',a:[330,60],b:[420,-180],h:15},basilica:{n:"Place d'Armes",a:[-20,-20],b:[10,-60],h:11},chapel:{n:'The chapel and the pub',a:[400,-560],b:[430,-620],h:16},pjc:{n:'Place Jacques-Cartier',a:[232,-400],b:[290,-330],h:18},circus:{n:'The circus',a:[540,-300],b:[660,-300],h:20}};
export function setAt(x,z,h){AU.listener={x,z};TOD.h=h;AU.zone=Wm.zoneAt(x,z);AU.spots=Wm.soundSpots(x,z);AU.near=Wm.ambienceAt(x,z);AU.busy=A.busyAt(x,z);AU.W=Wm.soundProbe(x,z,Wm.heightAt(x,z)+0.4);AU.loud=loudAt(x,z,AU.W);AU.night=h>20||h<6.5;AU.indoor=false;}
export function WALK(id,mins=20,old=false){const P=PATHS[id],n=Math.round(mins*40),LOG=[];const keep={h:TOD.h,l:AU.listener,s:AU.simT,d:AU.dry,g:AU.log};AU.dry=true;AU.log=LOG;AU.simT=1000;nextBell=0;AU.tollUntil=0;AU.busker=null;ST.reset();
  for(let i=0;i<n;i++){AU.simT=1000+i*1.5;const u=1-Math.abs(((i*1.5*1.1/60)%2)-1);if(i%4===0)setAt(P.a[0]+(P.b[0]-P.a[0])*u,P.a[1]+(P.b[1]-P.a[1])*u,P.h);
    const c=old?CH.find(q=>Math.hypot(q[0]-AU.listener.x,q[1]-AU.listener.z)<200):churchNear(AU.listener.x,AU.listener.z);AU.nearChurch=c?(old?{x:c[0],z:c[1]}:c):null;(old?ambientOneShots:AU.street)();}
  Object.assign(AU,{simT:keep.s,dry:keep.d,log:keep.g,listener:keep.l});TOD.h=keep.h;const by={};for(const e of LOG)by[e[0]]=(by[e[0]]||0)+1;for(const k in by)by[k]=+(by[k]/mins).toFixed(2);
  const T=LOG.map(e=>e[5]).sort((a,b)=>a-b);let g=0;for(let i=1;i<T.length;i++)g=Math.max(g,T[i]-T[i-1]);return {place:P.n,perMin:+(LOG.length/mins).toFixed(1),kinds:Object.keys(by).length,longestQuiet:+g.toFixed(0),by:Object.entries(by).sort((a,b)=>b[1]-a[1]).map(e=>e.join(' ')).join(', ')};}
export const ALL=(m=20)=>Object.keys(PATHS).map(k=>({old:WALK(k,m,true),now:WALK(k,m)}));
