// ============================================================================
//  Settings → Graphics (2026-12-12, the frame budget): High (the game as it was), Balanced, Light (slow laptops).
//  The choice is a setting (miko.graphics), read by quality.js before the town is built: Light builds the low tier's town on a desktop
//  (fewer props, people and trees, no far city). What can change while playing changes at once: the picture's size (core.js resCap), how
//  far the town is drawn, the trees' range, the fireworks, the drones and the lamp shadows. The rest follows at the next start.
//  And one suggestion, once ever: if the first 20 seconds of play take over 22 ms a frame on average, one line offers Light, right there
//  (Enter or a click takes it). Remembered in miko.gfxAsked.
// ============================================================================
import { Q, gfxKnobs } from './quality.js';
import { S, setRes, RES } from './core.js';

const LS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
const LG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const NAME = { high: 'High', balanced: 'Balanced', light: 'Light' };

/* the knobs that move while playing; lamp shadows (wow.js) by its window handle, so this file pulls in nothing heavy */
function applyLive() {
  const k = gfxKnobs(Q.gfx); S.viewMul = k.viewMul; Q.viewMul = k.viewMul; Q.trees = k.trees; Q.sparks = k.sparks; Q.drones = k.drones;
  const W = window.__mikoWOW; if (W) W.lamps = Q.gfx === 'light' ? 0 : 1;
  setRes(RES.key);/* (Picture as chosen, then this setting's cap over it) */
}
export function setGfx(v) { if (!NAME[v]) return; Q.gfx = v; LS('miko.graphics', v); applyLive(); }
/* the row in Settings (menu.js SETTINGS) */
export const GFX_SETTING = { id: 'graphics', name: 'Graphics', key: '', vals: ['high', 'balanced', 'light'], lab: v => NAME[v] || 'High', get: () => Q.gfx, set: setGfx };

// ---------------------------------------------------------------- the suggestion
const css = document.createElement('style'); css.textContent = `
#gfxhint{position:fixed;left:50%;bottom:var(--slot-lift,var(--slot-b,28px));transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:10px;
  padding:8px 13px 8px 12px;border:1.2px solid #f7f4ec;border-radius:3px 6px 4px 5px;color:#f7f4ec;background:rgba(20,18,15,.5);font:400 var(--t2,14px)/1 var(--ek-serif,serif);
  text-shadow:0 0 3px rgba(10,10,14,.75),0 1px 8px rgba(10,10,14,.45);opacity:0;pointer-events:none;transition:opacity .35s ease;white-space:nowrap}
#gfxhint.on{opacity:1;pointer-events:auto}
#gfxhint button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;font:inherit;color:inherit}
#gfxhint kbd{font:400 12px/1 var(--ek-sans,sans-serif);letter-spacing:.06em;padding:5px 8px;min-width:30px;text-align:center;border:1px solid currentColor;border-radius:3px}
body:is(.tvfull,.tvfocus,.pausemenu,.menuon,.incredits,.discovering) #gfxhint,body:has(#map.open,#specs.open,#radio.open,#hwask.on) #gfxhint{visibility:hidden}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'gfxhint'; el.setAttribute('role', 'status');
el.innerHTML = '<span>Running slow</span><button type="button"><kbd>ENTER</kbd>Light graphics</button>'; document.body.appendChild(el);
let upT = 0;
function hide() { el.classList.remove('on'); removeEventListener('keydown', onKey, true); }
function take() { setGfx('light'); hide(); }
function onKey(e) { if (!el.classList.contains('on') || S.menuOpen || getComputedStyle(el).visibility === 'hidden') return;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); take(); } }
el.querySelector('button').addEventListener('click', take);
function offer() { if (LG('miko.gfxAsked') === '1') return; LS('miko.gfxAsked', '1'); el.classList.add('on'); addEventListener('keydown', onKey, true); upT = performance.now();
  const off = () => { if (!el.classList.contains('on')) return; if (performance.now() - upT > 14000) hide(); else setTimeout(off, 500); }; setTimeout(off, 500); }

/* the first 20 s of real play: frames counted only while the town is on screen and moving (not under a menu, the map, a hidden tab); a gap
   over a quarter second (a tab switch, a load) is left out */
const W = { t: 0, n: 0, last: 0, done: Q.gfx === 'light' || LG('miko.gfxAsked') === '1' };
/* the opening (onboard.js: miko.intro holds its step till it's 'done') isn't play yet: the 20 s start at the hand-over, once she's out on her own */
let obT = 0, obV = false; const opening = () => { const n = performance.now(); if (n - obT > 1000) { obT = n; const v = LG('miko.intro'); obV = v !== null && v !== 'done'; } return obV; };
function watch(now) {
  const B = document.body.classList;
  if (Q.gfx === 'light') W.done = true;
  if (!W.applied && window.__mikoWOW) { W.applied = true; if (Q.gfx === 'light') window.__mikoWOW.lamps = 0; }
  if (W.done && W.applied) return;
  requestAnimationFrame(watch);
  if (W.done) return;
  const live = B.contains('playing') && !B.contains('waking') && !B.contains('obscene') && !B.contains('tlapse') && !opening() && !document.hidden && !S.menuOpen && !B.contains('menuon') && !B.contains('tvfull') && !(document.getElementById('map') || {}).classList?.contains('open');
  const dt = now - W.last; W.last = now;
  if (!live || dt > 250 || dt <= 0) return;
  W.t += dt; W.n++;
  if (W.t >= 20000) { W.done = true; const avg = W.t / W.n; console.info('[graphics] first 20 s of play:', avg.toFixed(1), 'ms a frame'); if (avg > ((window.__mikoFeel || {}).cap === 30 ? 36 : 22)) offer(); }/* (2026-12-29: at 30 a second a frame has 33 ms: only one slower than that is slow) */
}
requestAnimationFrame(watch);
try { window.__mikoGfx = { set: setGfx, W, offer, el }; } catch (e) { }
