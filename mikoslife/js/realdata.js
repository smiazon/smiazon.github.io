// Real open data for Old Montréal and the Old Port (data/realdata.json, built by data/sweep_import.py):
//   businesses (Ville de Montréal commercial survey 2025 + OpenStreetMap), public trees (species, DBH), hydrants,
//   park furniture, BIXI stations, parking sign poles, heritage buildings, murals.
// It feeds the existing systems before the build (D.points / D.mly), so facades, interiors and props pick the real things up.
// (The parking sign poles are placed in world.js placeMapillary, through the props batch.)

import {restory,shut} from './stpstories.js';
export const REAL={ok:false,biz:new Map(),heritage:[],murals:[],signs:[],stats:{}};
const HOUR0=21.0,DAY0=4;/* the game's evening when the town builds: a Friday at nine (Mo=0); then the clock moves it (bizOpenAt) */
const CAT={restaurant:'resto',cafe:'cafe',bar:'bar',hotel:'hotel',gallery:'gallery',museum:'gallery',beauty:'care',pharmacy:'care',bank:'office'};
const COL={resto:'#ff3a2a',cafe:'#ffb347',bar:'#ff4ad8',hotel:'#ffd890',gallery:'#f4f4ff',care:'#5af0c0',office:'#9ad0ff',shop:'#4ae0ff'};
const d2=(a,b,x,z)=>(a-x)*(a-x)+(b-z)*(b-z);

// OSM opening_hours at the game's hour; null when it cannot be read
const DN=['Mo','Tu','We','Th','Fr','Sa','Su'];
function openAt(oh,HOUR=HOUR0,DAY=DAY0){if(!oh)return null;oh=oh.trim();if(oh==='24/7')return true;let res=null;
  for(const rule of oh.split(';')){const r=rule.trim();if(!r)continue;const m=r.match(/^((?:[A-Z][a-z](?:-[A-Z][a-z])?,?)+)?\s*(.*)$/);if(!m)continue;
    let days=null;if(m[1]){days=new Set();for(const p of m[1].split(',')){const [a,b]=p.split('-');const i=DN.indexOf(a),j=b?DN.indexOf(b):i;if(i<0||j<0)continue;for(let k=i;;k=(k+1)%7){days.add(k);if(k===j)break;}}}
    const rest=m[2].trim();const t=HOUR*60;const yday=(DAY+6)%7;
    if(/^off|closed/.test(rest)){if(!days||days.has(DAY))res=false;continue;}
    for(const sp of rest.split(',')){const q=sp.match(/(\d\d?):(\d\d)\s*-\s*(\d\d?):(\d\d)/);if(!q)continue;const a=+q[1]*60+ +q[2],b=+q[3]*60+ +q[4];
      if(b>a){if((!days||days.has(DAY)))res=(t>=a&&t<b)||(res===true);}
      else{if((!days||days.has(DAY))&&t>=a)res=true;else if((!days||days.has(yday))&&t<b)res=true;else if(res===null&&(!days||days.has(DAY)))res=false;}}}
  return res;}
function defOpen(cat,h=HOUR0){const H=DEFH[cat]||DEFH.shop;return H[0]<H[1]?h>=H[0]&&h<H[1]:h>=H[0]||h<H[1];}/* no hours given: the trade's usual ones */
const DEFH={resto:[11,23],bar:[16,3],hotel:[0,24.01],cafe:[7,18],gallery:[10,17],care:[9,19],office:[9,17],shop:[10,18]};
/* open at an hour of a day (the clock, daytime.js): the business's own hours if OSM has them, else its trade's */
export function bizOpenAt(name,h,day){if(shut(name))return false;const b=REAL.biz.get(name);if(!b)return null;let o=openAt(b.h,h,day);if(o===null)o=defOpen(b.cat,h);return o;}
export const defOpenAt=defOpen;

export async function mergeReal(D){let J;try{J=await (await fetch('data/realdata.json')).json();}catch(e){return;}
  const P=D.points,Y=D.mly||(D.mly={});const st=REAL.stats;
  // businesses: the survey's name where OSM had none, OSM's spelling where both have it
  const old=P.biz||(P.biz=[]);let nb=0,nm=0;
  for(const b of J.biz){const cat=CAT[b.c]||'shop';const k=b.n.toLowerCase();
    const hit=old.find(q=>q[2]&&q[2].toLowerCase()===k&&d2(q[0],q[1],b.x,b.z)<40*40);
    if(!hit){old.push([b.x,b.z,b.n,cat]);nb++;}else nm++;
    let open=openAt(b.h);if(open===null)open=defOpen(hit?hit[3]:cat);
    REAL.biz.set(b.n,{cat:hit?hit[3]:cat,open,col:COL[hit?hit[3]:cat]||COL.shop,h:b.h||'',w:b.w||'',os:b.os===undefined?null:!!b.os});}
  restory(P,REAL);st.biz=J.biz.length;st.bizNew=nb;st.bizMatched=nm;
  // public trees: the inventory replaces the mapped points it duplicates, and brings its size (DBH)
  const T=J.trees,TG=new Map();const key=(x,z)=>Math.floor(x/6)*65536+Math.floor(z/6);
  for(const t of T){const k=key(t[0],t[1]);(TG.get(k)||TG.set(k,[]).get(k)).push(t);}
  const nearT=(x,z,r)=>{const i0=Math.floor(x/6),j0=Math.floor(z/6);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++)for(const t of TG.get(i*65536+j)||[])if(d2(t[0],t[1],x,z)<r*r)return true;return false;};
  const [S,W,N,E]=J.bbox,inB=(x,z)=>x>(W+73.5566)*78079-5&&x<(E+73.5566)*78079+5&&z>(45.5046-N)*111132-5&&z<(45.5046-S)*111132+5;
  const t0=P.tree.length;P.tree=P.tree.filter(q=>!(inB(q[0],q[1])&&nearT(q[0],q[1],4.5)));
  for(const t of T)P.tree.push([t[0],t[1],t[3],t[4]]);st.trees=T.length;st.treesReplaced=t0-(P.tree.length-T.length);
  // street furniture and fixtures, deduped against the photo detections already there
  const add=(arr,pts,r)=>{let n=0;for(const p of pts){if(arr.some(q=>d2(q[0],q[1],p[0],p[1])<r*r))continue;arr.push([p[0],p[1]]);n++;}return n;};
  /* (2026-12-22, the owner: "refine the streets to make it match irl 1:1 old port streets") the City's list has every hydrant: the ones guessed from the street photos inside its area give way to it */
  if(J.hydrants.length)Y.hydrant=(Y.hydrant||[]).filter(q=>!inB(q[0],q[1]));
  st.hydrants=add(Y.hydrant||(Y.hydrant=[]),J.hydrants,3);
  st.bench=add(Y.bench||(Y.bench=[]),J.furniture.filter(f=>f[2]==='bench'),2);
  st.bin=add(Y.bin||(Y.bin=[]),J.furniture.filter(f=>f[2]==='bin'),2);
  st.bike=add(Y.bike||(Y.bike=[]),J.furniture.filter(f=>f[2]==='bikerack'),3);
  st.bixi=add(P.bixi||(P.bixi=[]),J.bixi,18);
  REAL.signs=J.signs;REAL.heritage=J.heritage;REAL.murals=J.murals;REAL.ok=true;
  console.info('[realdata]',JSON.stringify(st));}

export function realBiz(name){return name?REAL.biz.get(name)||null:null;}
