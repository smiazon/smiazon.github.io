// ============================================================================
//  The clock (2026-11-30): time passes on its own. A whole day goes by in DAY_SECONDS of play (24 minutes: an hour a minute). The sun
//  rises in the east over the islands at six, stands in the south at half past twelve and sets in the west at seven; the night is the
//  rest. From the sun's height come four weights that every look blends between: night, blue hour, golden hour and day (core.js
//  applyTOD), and the lamps' switch (on at dusk, one by one, off after dawn). The hour is saved with the game (main.js saveNow) and
//  Continue resumes it; a save from before the clock begins at nine in the evening, the game's old fixed hour.
// ============================================================================
import * as THREE from 'three';/* (not through core.js: core reads the weights from here) */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);};

export const DAY_SECONDS=24*60;/* one in-game day, in real seconds */
export const START_HOUR=15.5,OLD_HOUR=21;/* a new game wakes at half past three (2026-12-01: the golden hour comes about a minute in, the sunset at two, as she heads out); old saves had the town at nine at night */
export const RISE=7,SET=17.5,EL_MAX=58,EL_MIN=-42;/* sunrise, sunset (hours), the sun's highest and the deepest night (degrees). 2026-12-01, the owner: the night longer than the day: 10.5 h of day, 13.5 h of night */
/* h: the hour (0-24), day: days gone by, rate: a dev speed-up, hold: a fixed hour (tests), dawn: called once each morning at sunrise */
export const CLK={h:START_HOUR,day:0,rate:1,hold:null,dawn:[],sig:null};/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") sig: signals.js's clock sender (time, lights_on), called after every step */
export const TOD={h:START_HOUR,el:0,n:0,b:0,g:0,d:1,dayK:1,lampK:0,winK:0,sun:new THREE.Vector3(0,1,0)};

export function setClock(h,day){CLK.h=((+h%24)+24)%24;if(day!==undefined&&isFinite(day))CLK.day=Math.max(0,day|0);todFrom(CLK.h);}
export function clockStep(dt){if(CLK.hold!==null){todFrom(CLK.hold);if(CLK.sig)CLK.sig();return;}const h0=CLK.h;CLK.h+=dt*24/DAY_SECONDS*CLK.rate;
  if(CLK.h>=24){CLK.h-=24;CLK.day++;}if(h0<RISE&&CLK.h>=RISE)for(const f of CLK.dawn)try{f(CLK.day);}catch(e){console.warn('[clock] dawn',e);}
  todFrom(CLK.h);if(CLK.sig)CLK.sig();}
/* the sun at an hour: up from seven to half past five, a sine over the day and one under the night; east (+x) at dawn, south (+z) at noon, west at dusk */
export function sunAt(h,out){const day=h>=RISE&&h<SET,u=day?(h-RISE)/(SET-RISE):(((h-SET)%24)+24)%24/(24-SET+RISE);
  const el=day?EL_MAX*Math.sin(Math.PI*u):EL_MIN*Math.sin(Math.PI*u),az=day?Math.PI*u:Math.PI*(1+u);const e=el*Math.PI/180,c=Math.cos(e);
  if(out)out.set(Math.cos(az)*c,Math.sin(e),Math.sin(az)*c);return el;}
/* the four weights from the sun's height (degrees): day above ~8°, golden hour round the horizon, blue hour just after it's gone, night below −12° */
export function todFrom(h){TOD.h=h;const el=sunAt(h,TOD.sun);TOD.el=el;
  const d=smooth(6,18,el),g=smooth(-4,3,el)*(1-smooth(10,21,el)),/* (round 3: the golden hour a little longer, the last hour before sunset: now ~16:35 to 17:40) */b=smooth(-13,-6,el)*(1-smooth(-3,2,el)),n=1-smooth(-14,-8,el);
  const s=d+g+b+n||1;TOD.d=d/s;TOD.g=g/s;TOD.b=b/s;TOD.n=n/s;
  TOD.dayK=clamp(TOD.d+TOD.g*0.75+TOD.b*0.15,0,1);
  TOD.lampK=1-smooth(-2,4,el);/* the street lamps: on as the sun touches the rim, off a little after it's up (each lamp its own moment: core.js) */
  TOD.winK=1-smooth(0,9,el);/* the windows: rooms light up through the golden hour */
  return TOD;}
/* the day of the week (Mo=0): day 0 is the old fixed Friday */
/* one night in four is foggy (2026-12-27): it comes in after nine and lifts around sunrise. 0 to 1 */
export const FOGGY={force:null,c:[0.27,0.285,0.315],c2:[0.10,0.11,0.13],d:0.021};/* force: a test's own; c: its colour, c2: in the looks of two inks (a pale one breaks their paper into specks), d: how thick */
export function fogNight(){if(FOGGY.force!==null)return FOGGY.force;const h=TOD.h,n=CLK.day-(h<12?1:0);if(n%4!==2)return 0;return h>12?smooth(21,22.6,h):1-smooth(5.6,7.4,h);}
export const dow=()=>(4+CLK.day)%7;
export const fmtClock=h=>{const m=Math.floor(((h%24)+24)%24*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
todFrom(CLK.h);
