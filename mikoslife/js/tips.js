// ============================================================================
//  Learn-by-doing tips (2026-12-13, the owner: "when you do certain things, it sorta tells you what to do after so you learn the
//  mechanics"). One short line at the exact moment a hidden rule would help, then never again: shown or learned, it is remembered
//  (miko.tips.v1, a progress key: New game clears it, Continue keeps it). The on / off switch is a setting (miko.tips.on, Settings: Tips).
//  - One at a time, queued never stacked, each a few seconds of being SEEN (the clock stops while a page, a menu, a film, a memory or the
//    ending has the screen), a short fade, a breath between two. Never in the opening.
//  - The line sits in the HUD's one message slot (hud.js LINE: #tipline, after the opening's line, before the prompts; a prompt up at the
//    same time sits on top of it). Key caps are written as the code's default letter and relabelled live by controls.js (SEL: #tipline):
//    your key if you rebound it, the pad's button if the pad was last touched. On touch the button's name instead.
//  - A tip that belongs to a page (the map's help line, the bedroom wall map) is written into that page's own line for a moment (tipInto).
//  - The game says what happened (ev), each owning file with a one-line hook; the rules that need counting live here.
// ============================================================================
import { S } from './core.js';
import { Q } from './quality.js';
import { onWipe } from './save.js';

const KEY = 'miko.tips.v1', ONK = 'miko.tips.on', T = !!Q.touch, B = () => document.body.classList, $ = id => document.getElementById(id);
export const ST = { s: {}, l: {}, n: {} };/* s: times shown, l: learned, n: counts kept across sessions */
function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') for (const k of ['s', 'l', 'n']) if (j[k] && typeof j[k] === 'object') ST[k] = j[k]; } catch (e) {} }
function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
load();
let ON = true; try { ON = localStorage.getItem(ONK) !== '0'; } catch (e) {}
export const tipsOn = () => ON;
export function setTipsOn(v) { ON = !!v; try { localStorage.setItem(ONK, ON ? '1' : '0'); } catch (e) {} if (!ON) { Qd.length = 0; end(); } }
onWipe.push(() => { ST.s = {}; ST.l = {}; ST.n = {}; Qd.length = 0; end(); SES.crit = 0; SES.cases = 0; });

// ---------------------------------------------------------------- the words: {action} is that action's key (or its button's name on touch)
const KEYS = { up: 'W', down: 'S', left: 'A', right: 'D', run: 'Shift', sneak: 'C', jump: 'Space', use: 'X', act: 'X', sit: 'SIT', bark: 'Z', sniff: 'F', glasses: 'I', radio: 'R',/* (2026-12-13, the owner: inventory: Q and E are the tools now, controls.js DEF) */
  metro: 'T', eyes: 'U', camera: 'O', map: 'M', home: 'B', film: 'Tab', glasses_next: 'P', sound: 'N', esc: 'Esc', bag: 'J', tool1: 'TOOL1', tool2: 'TOOL2', tooluse: 'USE' };
const TAPS = { use: 'Sit', act: 'Sit', sit: 'Sit', sniff: 'Sniff', glasses: 'Glasses', radio: 'Radio', metro: 'Métro', camera: 'Camera', map: 'Map', home: 'Home', bag: 'Bag', bark: 'Bark', jump: 'Jump', esc: 'Menu' };
const fill = s => s.replace(/\{(\w+)\}/g, (_, k) => T ? (TAPS[k] ? `<b>${TAPS[k]}</b>` : '') : `<b>${KEYS[k] || k}</b>`);

// ---------------------------------------------------------------- the line
const css = document.createElement('style'); css.textContent = `
#tipline{position:fixed;left:50%;bottom:var(--slot-lift,var(--slot-b,96px));transform:translate(-50%,8px);z-index:31;pointer-events:none;opacity:0;transition:opacity .45s ease,transform .45s ease;width:max-content;max-width:min(560px,calc(100vw - 32px));text-align:center}
#tipline.on{opacity:1;transform:translate(-50%,0)}
html:root body #tipline .m{display:block;font:italic 400 19px/1.35 var(--mk-serif);color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.75),0 1px 8px rgba(10,10,14,.45)}
html:root body #tipline :is(b,.k){display:inline-block;font:600 15px/1 var(--ek-sans,var(--mk-sans));font-style:normal;padding:0 .15em;color:var(--mk-gold,#e8b664);text-shadow:0 0 3px rgba(10,10,14,.75)}
body:is(.menuon,.pausemenu,.discovering,.nohud,.tvfocus,.intro,.storyend,.dfilm,.tlapse,.waking,.incredits,.tvfull,.respect) #tipline,
body:has(#map.open,#metro.open,#viewfinder.on,#scopeview.on,#wallmap,#coverflow.on) #tipline{visibility:hidden!important}
body.tipyield #obline,body.tipyield #keycap{visibility:hidden!important}/* (a first-play line in the opening: the opening's own line steps aside while it's up, firstplay.js) */
html.hicon:root body #tipline{background:rgba(8,8,12,.86);border-radius:6px;padding:4px 10px}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'tipline'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el);

// ---------------------------------------------------------------- when a line may be seen
const introOpen = () => { try { const v = localStorage.getItem('miko.intro'); return v !== null && v !== 'done'; } catch (e) { return false; } };
const isOpen = (id, c = 'open') => { const e = $(id); return !!(e && e.classList.contains(c)); };
/* op: a first-play line (firstplay.js) may come in the opening too, the opening's own line stepping aside for it while it's up */
export function free(op) { const c = B(); if (!c.contains('playing')) return false;
  for (const k of [op ? 'intro1' : 'intro', 'intro1', 'menuon', 'pausemenu', 'discovering', 'storyend', 'dfilm', 'tlapse', 'waking', 'incredits', 'tvfocus', 'nohud', 'tvfull', 'respect']) if (c.contains(k)) return false;
  if (window.__mikoClose && window.__mikoClose()) return false;/* (2026-12-29: up close to a thing in the flat the line at the foot is that thing's keys) */
  if (S.cine || S.waking || (!op && introOpen()) || isOpen('map') || isOpen('metro') || $('wallmap')) return false;
  const st = window.__mikoStory; if (st && st.MEM && st.MEM.on) return false;
  const ob = $('obline'), gx = $('gfxhint'); if (!op && ob && ob.classList.contains('on') || gx && gx.classList.contains('on')) return false;
  return true; }

// ---------------------------------------------------------------- the queue: one line at a time
const Qd = [];/* waiting: {id, html, at, ttl, ok, max} */
let cur = null, gapTo = 0, lastT = performance.now();
const done = (id, max = 1) => !!ST.l[id] || (ST.s[id] || 0) >= max;
export const seen = id => done(id);
/* ask for a tip: once (or max times) ever; waits for a free moment, up to ttl seconds, while ok() still holds */
export function tip(id, line, o = {}) { if (!ON || done(id, o.max || 1) || (o.keys && T)) return false; if (cur && cur.id === id || Qd.some(q => q.id === id)) return false;
  if (T && o.touch) line = o.touch;/* (touch: its own words) */
  Qd.push({ id, html: fill(line), at: performance.now(), ttl: (o.ttl ?? 12) * 1000, ok: o.ok || null, max: o.max || 1, ms: o.ms || 4600, op: !!o.op, onshow: o.onshow || null }); return true; }
/* learned: never shown again (and gone at once if it's up) */
export function learn(id) { if (ST.l[id]) return; ST.l[id] = Date.now(); save(); if (cur && cur.id === id) cur.left = Math.min(cur.left, 400); const i = Qd.findIndex(q => q.id === id); if (i >= 0) Qd.splice(i, 1); }
export const setN = (k, v) => { ST.n[k] = v; save(); };/* (firstplay.js: its own state, kept with the tips) */
export const mark = id => { ST.s[id] = (ST.s[id] || 0) + 1; save(); };/* (said by something else, the opening's own line: never said again) */
export const count = (k, d = 1) => { ST.n[k] = (ST.n[k] || 0) + d; save(); return ST.n[k]; };
function show(q) { cur = { id: q.id, left: q.ms, max: q.max, marked: false, hidT: 0, op: q.op, onshow: q.onshow }; B().toggle('tipyield', !!q.op); el.innerHTML = `<span class="m">${q.html}</span>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
function end() { if (cur) gapTo = performance.now() + 1300; cur = null; el.classList.remove('on'); B().remove('tipyield'); }
function step() { const now = performance.now(), dt = Math.min(500, now - lastT); lastT = now;
  if (cur) { const vis = free(cur.op) && (el.classList.contains('slotwin') || !el.classList.contains('slotm'));
    if (vis) { if (!cur.marked) { cur.marked = true; ST.s[cur.id] = (ST.s[cur.id] || 0) + 1; save(); if (cur.onshow) try { cur.onshow(); } catch (e) {} } cur.left -= dt; cur.hidT = 0; if (cur.left <= 0) end(); }
    else if ((cur.hidT += dt) > (cur.marked ? 6000 : 15000)) end();/* (a page took the screen a long while: the moment has passed; never seen at all, it may come again) */
    return; }
  if (!ON || now < gapTo || !Qd.length || !(free() || Qd.some(q => q.op) && free(true))) { for (let i = Qd.length - 1; i >= 0; i--) if (now - Qd[i].at > Qd[i].ttl) Qd.splice(i, 1); return; }
  while (Qd.length) { const q = Qd.shift(); if (now - q.at > q.ttl || done(q.id, q.max)) continue; if (q.ok && !q.ok()) continue; if (!free(q.op)) { Qd.unshift(q); break; } show(q); break; } }
setInterval(step, 150);

/* a page's own help line, for a moment: the words swapped in, then back (the map's #maphelp, the wall map's foot) */
const INTO = new WeakMap();
export function tipInto(id, host, line, o = {}) { if (!ON || !host || done(id, o.max || 1) || (o.keys && T) || INTO.get(host)) return false;
  if (T && o.touch) line = o.touch; const was = host.innerHTML, cls = host.className; INTO.set(host, 1); host.innerHTML = fill(line); host.classList.add('tipnow'); ST.s[id] = (ST.s[id] || 0) + 1; save();
  setTimeout(() => { INTO.delete(host); if (host.classList.contains('tipnow')) { host.innerHTML = was; host.className = cls; } }, o.ms || 4600); return true; }
export const intoBusy = host => !!(host && INTO.get(host));

// ---------------------------------------------------------------- the rules that count (each owning file says what happened)
const SES = { crit: 0, critWait: 0, cases: 0, sniffAt: 0, sniffN: 0, hintT: 0, noFindT: 0, swirlSeen: false };
const dog = () => window.__miko && window.__miko.A && window.__miko.A.dog;
export function ev(k, d) {
  switch (k) {
    /* explore.js, every frame outdoors: the swirl's time on screen and the time since the last find */
    case 'explore': if (d.hint) SES.hintT += d.dt; SES.noFindT += d.dt;
      if (!ST.l['sniff-lost'] && (SES.hintT > 45 || SES.noFindT > 240)) tip('sniff-lost', 'Lost? Hold {sniff} and follow your nose', { ttl: 20, ok: () => !S.indoor }); break;
    case 'found': SES.hintT = 0; SES.noFindT = 0; if (SES.sniffAt && performance.now() - SES.sniffAt < 60000) learn('sniff-lost'); break;
    /* main.js: a sniff outdoors (its start) */
    case 'sniff': { const now = performance.now(); if (now - SES.sniffAt > 2500) { SES.sniffN++; if (SES.sniffN >= 2) learn('sniff-lost'); } SES.sniffAt = now; break; }
    /* actors.js: a rat or raccoon ran because Miko came too close (not a bark) */
    case 'critter-flee': if (S.indoor || done('critter-sit')) break; SES.crit++; if (SES.crit >= 2 && !SES.critWait) { SES.critWait = 1;
      const wait = setInterval(() => { const g = dog(); if (!g || S.indoor) return; if (g.speed < 0.5) { clearInterval(wait); SES.critWait = 0; tip('critter-sit', 'Sit with {sit}. Shy ones come to you', { ok: () => !S.indoor }); } }, 400);
      setTimeout(() => { clearInterval(wait); SES.critWait = 0; }, 20000); } break;
    /* glasses.js: the case closed after a different pair went on in it */
    case 'case-swap': if (++SES.cases >= 3 && d.owned >= 3) tip('p-next-pair', '{glasses_next} swaps pairs on the go', { keys: true }); break;
    /* main.js: a click on the town took the mouse back after a page closed */
    case 'relocked': if (cur && cur.id === 'look-click') cur.left = Math.min(cur.left, 400);/* (clicked: done saying it) */ if (count('relock') >= 3) learn('look-click'); break;
  }
}
window.__mikoTips = { ST, tip, learn, setN, mark, ev, tipInto, free, seen, tipsOn, setTipsOn, count, cur: () => cur, queue: Qd };/* (tests, and controls.js, which loads before everything) */
