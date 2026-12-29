// ============================================================================
//  Controls and access (2026-12-12, the owner's polish list, points 6 and 7). One small module, loaded first (main.js imports it
//  before core.js) so its key listener runs before every other one:
//  - Rebinding: each action keeps its old key in the code (KeyX is "use" everywhere); a key you chose is handed on as that old key,
//    and the old key, left free, does nothing while playing. Menus keep their own keys (arrows, Enter, Esc, WASD).
//  - The gamepad (standard mapping): buttons become the same keys (so every menu, the map and every moment just work), the left
//    stick walks and the right stick looks (main.js reads padMove), with dead zones and a soft curve. In a menu the stick steps
//    like the arrows. The prompts' key caps say the pad's button while the pad was the last thing touched, the keys otherwise.
//  - Settings rows (menu.js SETTINGS): look and stick speed, invert, run hold or toggle, subtitle size, reduce motion, high contrast.
//  - Two late hints, once each: the map's waypoint, and the Story page.
//  Saved in miko.controls (a setting: kept by New game, not in save.js PROGRESS_KEYS).
// ============================================================================
const KEY = 'miko.controls', H = document.documentElement, B = () => document.body.classList;
/* id, name, its key in the code, its pad button (-1 none; the walk is the stick) */
export const ACTIONS = [
  ['up', 'Forward', 'KeyW', -1], ['down', 'Back', 'KeyS', -1], ['left', 'Left', 'KeyA', -1], ['right', 'Right', 'KeyD', -1],
  ['run', 'Run', 'ShiftLeft', 7], ['sneak', 'Sneak', 'KeyC', 6], ['jump', 'Jump', 'Space', 2], ['use', 'Use · leave', 'KeyX', 0], ['sit', 'Sit', 'F17', -1],/* (2026-12-14, the owner: "another button for sit, instead of x": V, held it flies where flying is hers, main.js) */
  ['bark', 'Bark', 'KeyE', 1], ['sniff', 'Sniff', 'KeyF', 3], ['glasses', 'Glasses', 'KeyI', 4], ['radio', 'Radio', 'KeyQ', 10],
  ['metro', 'Métro · photo', 'KeyT', 5], ['eyes', "Miko's eyes", 'KeyU', 11], ['camera', 'Camera', 'KeyO', -1], ['map', 'Map', 'KeyM', 8], ['book', 'Sketchbook', 'KeyK', -1], ['home', 'Home', 'KeyB', -1], ['sleep', 'Sleep', 'KeyG', -1],/* (2026-12-13, the owner: sleep and the dream, dream.js: held, lying in a bed) */
  ['tool1', 'Tool one', 'F13', 14], ['tool2', 'Tool two', 'F14', 15], ['tooluse', 'Use tool', 'F16', 12], ['bag', 'Bag', 'F15', 13],/* (2026-12-13, the owner: "e tool shouldnt action with e, it should be g": Q and E take a tool out, Use tool (G, shared with Sleep) acts) *//* (the pad: the d-pad's left, right and down) *//* (2026-12-13, the owner: inventory, inventory.js listens to these codes) */
];
/* (2026-12-13, the owner: inventory) the two tools take Q and E, so Radio and Bark move: keys chosen by default, rebindable like any other.
   While a home moment is busy (the piano, the drums) only the player's own choices are handed on, never these, so its keys stay its own */
const DEF = { radio: 'KeyR', bark: 'KeyZ', tool1: 'KeyQ', tool2: 'KeyE', tooluse: 'KeyG', bag: 'KeyJ', sit: 'KeyV' };
/* Use tool and Sleep may share a key (G, both by default): in bed it sleeps, up and about it uses the tool in hand (inventory.js) */
const PAIR = (a, b) => a !== b && (a === 'tooluse' || a === 'sleep') && (b === 'tooluse' || b === 'sleep');
const A_ = id => ACTIONS.find(a => a[0] === id);
const PADN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'];
const C = { key: {}, pad: {}, look: 1, stick: 1, inv: false, runT: false, subs: 'm', calm: false, hc: false, seen: {} };
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && typeof j === 'object') for (const k of Object.keys(C)) if (j[k] !== undefined && typeof j[k] === typeof C[k]) C[k] = j[k]; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(C)); } catch (e) {} }
export const CTL = C;
export const keyOf = id => C.key[id] || DEF[id] || A_(id)[2], padOf = id => C.pad[id] ?? A_(id)[3];

// ---------------------------------------------------------------- names of keys
const NICE = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', CapsLock: 'Caps',
  Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\' };
export const keyLabel = c => NICE[c] || (/^Key[A-Z]$/.test(c) ? c.slice(3) : /^Numpad\d$/.test(c) ? 'Num ' + c.slice(6) : c);
const keyName = c => /^Key[A-Z]$/.test(c) ? c.slice(3).toLowerCase() : /^Digit\d$/.test(c) ? c.slice(5) : c === 'Space' ? ' ' : /^Shift/.test(c) ? 'Shift' : /^Control/.test(c) ? 'Control' : c;
export const padLabel = i => i >= 0 ? PADN[i] || 'B' + i : '';
/* the keys a choice may take: letters, Space, the modifiers and a few marks (not Esc, Enter, Tab, arrows, digits: the menus, the map and the radio need them) */
const BINDABLE = /^(Key[A-Z]|Space|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|CapsLock|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Backslash|Numpad\d)$/;

// ---------------------------------------------------------------- the keys, as chosen
let TM = null;/* your key → the code's key (null: a key left free, which does nothing) */
let TMU = null;/* (the same, the player's own choices only: while a home moment is busy) */
function mk(kf) { const M = {}; for (const [id, , d] of ACTIONS) if (kf(id) !== d) M[d] = null; for (const [id, , d] of ACTIONS) { const k = kf(id); if (k !== d && !(id === 'tooluse' && k === kf('sleep'))) M[k] = d; } return M; }/* (sharing Sleep's key: the key goes on as Sleep's, inventory.js knows it) */
function tmap() { if (window.__mikoBusy && window.__mikoBusy()) return TMU || (TMU = mk(id => C.key[id] || A_(id)[2])); return TM || (TM = mk(keyOf)); }
const live = () => { const c = B(); if (!c.contains('playing') || c.contains('menuon') || c.contains('pausemenu')) return false; const pc = document.getElementById('pcview'); return !(pc && pc.classList.contains('on')); };
function fire(type, code, o = {}) { const ev = new KeyboardEvent(type, { code, key: keyName(code), bubbles: true, cancelable: true, repeat: !!o.repeat, shiftKey: /^Shift/.test(code) || !!o.shift, ctrlKey: !!o.ctrl });
  (o.target || document.body).dispatchEvent(ev); }
const DOWN = {};/* keys handed on while held: their keyup goes the same way, whatever opened since */
function onKey(e) {
  if (e.type === 'keydown' && e.isTrusted) padMode(false);
  if (L.id) { if (e.type === 'keydown') { if (e.code === 'Escape') stopListen(); else if (e.isTrusted && L.col === 'k' && BINDABLE.test(e.code)) setKey(L.id, e.code); }
    e.stopImmediatePropagation(); e.preventDefault(); return; }
  if (!e.isTrusted) return;
  if (e.type === 'keyup' && DOWN[e.code] !== undefined) { const d = DOWN[e.code]; delete DOWN[e.code]; e.stopImmediatePropagation(); e.preventDefault(); if (d) fire('keyup', d, { target: e.target }); return; }
  const m = tmap(); if (!(e.code in m) || e.type !== 'keydown' || e.metaKey || e.ctrlKey && e.code !== 'ControlLeft' && e.code !== 'ControlRight' || !live()) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (m[e.code] === null && !e.repeat) { const a = ACTIONS.find(q => q[2] === e.code), TP = window.__mikoTips;/* (2026-12-13, the owner: learn-by-doing tips) the old habit key, left free by a rebinding: say where its action went */
    if (a && TP) TP.tip('rebind-old-key', `${a[1].split(' · ')[0]} is on <span class="k">${keyLabel(keyOf(a[0])).toUpperCase()}</span> now`, { max: 3, keys: true }); }/* (its new key as it is: never relabelled) */
  else if (m[e.code] && window.__mikoTips && window.__mikoTips.ST.s['rebind-old-key'] && window.__mikoTips.count('rebind-used:' + m[e.code]) >= 2) window.__mikoTips.learn('rebind-old-key');/* (the new key used twice: learned) */
  e.stopImmediatePropagation(); e.preventDefault(); const d = m[e.code]; DOWN[e.code] = d; if (d) fire('keydown', d, { repeat: e.repeat, target: t, shift: e.shiftKey });
}
addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true);
/* the métro's stations by keys (and so by the pad): up and down choose, Enter rides; Esc stays main.js's (it closes) */
addEventListener('keydown', e => { const m = document.getElementById('metro'); if (!m || !m.classList.contains('open') || B().contains('pausemenu')) return; const st = [...m.querySelectorAll('.st')]; if (!st.length) return;
  let i = st.findIndex(b => b.classList.contains('sel')); if (i < 0) i = Math.max(0, st.findIndex(b => b.classList.contains('cur'))); const c = e.code, d = c === 'ArrowDown' || c === 'KeyS' || c === 'ArrowRight' ? 1 : c === 'ArrowUp' || c === 'KeyW' || c === 'ArrowLeft' ? -1 : 0;
  if (d) i = (i + d + st.length) % st.length; else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { const b = st.find(b => b.classList.contains('sel')); if (b) b.click(); } else return;
  st.forEach((b, k) => b.classList.toggle('sel', k === i)); const L2 = m.querySelector('.line'), r = st[i].getBoundingClientRect(), q = L2 && L2.getBoundingClientRect(); if (q && (r.top < q.top || r.bottom > q.bottom)) L2.scrollTop += r.top < q.top ? r.top - q.top - 8 : r.bottom - q.bottom + 8;
  e.preventDefault(); e.stopImmediatePropagation(); }, true);
addEventListener('blur', () => { for (const k of Object.keys(DOWN)) { if (DOWN[k]) fire('keyup', DOWN[k]); delete DOWN[k]; } });
function setKey(id, code) { const old = keyOf(id), o = ACTIONS.find(a => a[0] !== id && !PAIR(id, a[0]) && keyOf(a[0]) === code); if (o) C.key[o[0]] = old; C.key[id] = code; tidy(); stopListen(); }
function setPad(id, b) { const old = padOf(id), o = ACTIONS.find(a => a[0] !== id && padOf(a[0]) === b); if (o) C.pad[o[0]] = old; C.pad[id] = b; tidy(); stopListen(); }
function tidy() { for (const [id, , d, p] of ACTIONS) { if (C.key[id] === (DEF[id] || d)) delete C.key[id]; if (C.pad[id] === p) delete C.pad[id]; } TM = TMU = null; save(); relabelAll(); }
export function resetBinds() { C.key = {}; C.pad = {}; tidy(); }

// ---------------------------------------------------------------- run: held, or a tap on and a tap (or a stop) off
let rL = false, rP = false, rS = 0;
export function runOf(held, speed, dt) { if (!C.runT) { rL = false; rP = held; return held; } if (held && !rP) rL = !rL; rP = held;
  if (speed < 0.3) { rS += dt; if (rS > 0.8) rL = false; } else rS = 0; return rL; }

// ---------------------------------------------------------------- the gamepad
const P = { on: false, prev: [], held: {}, dir: '', dirT: 0, rep: {}, mv: null, t: 0, sx: 0, sy: 0, at: '' };
const curve = (x, y, dz, pw) => { const m = Math.hypot(x, y); if (m < dz) return [0, 0]; const k = Math.pow(Math.min(1, (m - dz) / (1 - dz)), pw) / m; return [x * k, y * k]; };
function pad() { const L0 = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of L0 || []) if (g && g.connected !== false && g.buttons && g.buttons.length) return g; return null; }
/* (2026-12-28, played with a pad: a story's answers, the flip book: the stick and the d-pad choose there too) */
const arrowed = () => { const c = B(); return c.contains('flipon') || c.contains('qtalking') && !!document.querySelector('#qtalk .c button') || c.contains('qplay') && !!document.querySelector('.qsky.draw'); };
const open = (id, c = 'open') => { const e = document.getElementById(id); return !!(e && e.classList.contains(c)); };
const SS = () => (window.__miko && window.__miko.S) || {};
/* where the pad is: a menu (the stick steps), the radio, the glasses case, a moment (B leaves), or out walking */
function where() { const c = B(); if (c.contains('conson') && !c.contains('pausemenu')) return 'off';/* (2026-12-28: the console on the flat's TV reads the pad itself: B in a game there was "leave" here) */ if (c.contains('qbookon') && !c.contains('pausemenu')) return 'menu';/* (the sketchbook: the stick turns its pages, B closes it) */ if (!c.contains('playing') || c.contains('menuon') || c.contains('pausemenu') || c.contains('incredits') || open('map') || open('metro') || c.contains('bagon')) return 'menu';/* (the bag: inventory.js) */
  if (open('radio')) return 'radio'; if (open('specs')) return 'specs';
  const S = SS(); if (S.tvFocus || S.homeUI || S.scope || S.camPOV || c.contains('tvfocus') || open('wallmap', 'on') || (S.busy && S.busy())) return 'moment';
  const p = window.__hudPrompt; if (p && [...p.querySelectorAll('b')].some(b => (b._k0 || b.textContent).trim() === 'C')) return 'moment';/* (a painting: "C leave") */
  return 'walk'; }
/* (2026-12-29, the owner: one shape for every thing in the flat) up close to one of its things (home.js closeLook): X leaves and C is its one main action there, so the
   pad's B is X, its X is C, A is Enter (the same main action, and what turns the console on), Y is F, and the d-pad the arrows */
const look = () => { const f = window.__mikoClose; return f ? f() : ''; };
function codeFor(i, w) {
  if (i === 9) return 'Escape'; const ARR = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
  if (w === 'radio' && i >= 12 && i <= 15) { if (i < 14) return i === 12 ? 'Equal' : 'Minus';/* (up / down: louder, softer; left / right: the stations, off among them) */
    const on = document.querySelector('#radio .st.on'), n = [0, ...[...document.querySelectorAll('#radio .st:not(.locked)')].map(b => +b.dataset.s).filter(s => s)], j = Math.max(0, n.indexOf(on ? +on.dataset.s : 0));
    return 'Digit' + n[(j + (i === 15 ? 1 : -1) + n.length) % n.length]; }
  if (ARR[i] && arrowed()) return ARR[i];
  if (w === 'moment') { const l = look(); if (l) { if (i < 4) return ['Enter', 'KeyX', 'KeyC', l === 'chess' ? 'KeyN' : l === 'chair' ? 'KeyR' : 'KeyF'][i]; if (ARR[i]) return ARR[i]; } }
  if (i >= 12 && (w === 'walk' || w === 'moment')) { const a = ACTIONS.find(a => padOf(a[0]) === i); if (a) return a[2]; }/* (2026-12-13, the owner: inventory) the d-pad: the two pockets and the bag */
  if (w === 'menu' && B().contains('bagon') && !ARR[i]) { if (i === 0) return 'F13'; if (i === 2 || i === 3) return 'F14'; if (i === 1) return 'Escape'; }/* (in the bag: A pockets in the first, X or Y in the second) */
  if (ARR[i]) return ARR[i];
  if (w === 'menu') { if (i === 0) return 'Enter'; if (i === 1) return 'Escape'; if (open('map')) { if (i === 6) return 'Minus'; if (i === 7) return 'Equal'; if (i === 3) return 'Digit0'; } else if (i === 3 && !open('metro')) return 'KeyN'; }/* (Y: the map back to Miko; in the menus the sound, as N) */
  if (w === 'specs' || w === 'radio') { if (i === 1) return 'Escape'; if (w === 'specs') { if (i === 0) return 'Enter'; if (i === padOf('glasses')) return 'ArrowRight'; } }/* (the case open: its button again puts on the next pair) */
  if (w === 'walk' && i === 3) { const d = document.getElementById('dprompt'); if (d && d.style.opacity === '1') return 'Tab'; }/* (Y while "Tab view discovery" is up: the film) */
  if (w === 'moment') { if (i === 1) return 'KeyC'; if (i === 0 && B().contains('tvfocus')) return 'Enter'; if (i === 2 && B().contains('tvfocus')) return 'KeyX'; }
  const a = ACTIONS.find(a => padOf(a[0]) === i); return a && w !== 'menu' ? a[2] : i === 8 ? 'KeyM' : null;
}
function padMode(on) { if (P.on === on) return; P.on = on; H.classList.toggle('pad', on); relabelAll(); }
function poll(t) {
  const g = pad(), dt = Math.min(0.1, Math.max(0, (t - (P.t || t)) / 1000)); P.t = t; P.last = performance.now();
  if (!g) { for (const i of Object.keys(P.held)) up(+i); P.prev = []; P.mv = null; return; }
  const w = where(), at = w === 'moment' ? look() : '', bs = g.buttons; if (at !== P.at) { P.at = at; if (P.on) relabelAll(); }/* (its caps change as she comes up to a thing, and as she leaves it) */
  const n = Math.min(bs.length, 17);
  for (let i = 0; i < n; i++) { const b = bs[i], on = !!(b && (b.pressed || b.value > 0.5)); if (on && !P.prev[i]) down(i, w); else if (!on && P.prev[i]) up(i); else if (on && P.held[i] && i >= 12 && i <= 15 && (w === 'menu' || at)) repeat(i, t); P.prev[i] = on; }
  const ax = g.axes || [], [mx, my] = curve(ax[0] || 0, ax[1] || 0, 0.18, 1), [cx0, cy0] = curve(ax[2] || 0, ax[3] || 0, 0.15, 1.7);
  if (mx || my || cx0 || cy0) padMode(true);
  /* in a menu the stick is the arrows (held, and stepping again while held) */
  const dir = (w === 'menu' || arrowed()) && Math.hypot(ax[0] || 0, ax[1] || 0) > 0.5 ? (Math.abs(ax[0]) > Math.abs(ax[1]) ? (ax[0] > 0 ? 'ArrowRight' : 'ArrowLeft') : (ax[1] > 0 ? 'ArrowDown' : 'ArrowUp')) : '';
  if (dir !== P.dir) { if (P.dir) fire('keyup', P.dir); P.dir = dir; P.dirT = t; P.dirN = 0; if (dir) fire('keydown', dir); }
  else if (dir && t - P.dirT > 380 + P.dirN * 120) { P.dirN++; fire('keydown', dir, { repeat: true }); }
  /* the look eases toward the stick (a short smoothing, so a flick never jerks the camera) */
  const s = C.stick, k = Math.min(1, dt * 14); P.sx += (cx0 * s - P.sx) * k; P.sy += (cy0 * s * (C.inv ? -1 : 1) - P.sy) * k; if (Math.abs(P.sx) < 1e-3 && !cx0) P.sx = 0; if (Math.abs(P.sy) < 1e-3 && !cy0) P.sy = 0;
  P.mv = w === 'menu' || w === 'off' ? null : { x: mx, y: my, cx: P.sx, cy: P.sy };
}
function down(i, w) { padMode(true); if (w === 'off') { P.held[i] = null; return; }
  if (L.id) { if (L.col === 'p' && i !== 9 && i < 12) setPad(L.id, i); else if (i === 9 || i === 1 && L.col === 'k') stopListen(); P.held[i] = null; return; }
  const c = codeFor(i, w); P.held[i] = c; P.rep[i] = performance.now(); if (c) fire('keydown', c); }
function up(i) { const c = P.held[i]; delete P.held[i]; if (c) fire('keyup', c); }
function repeat(i, t) { const t0 = P.rep[i] || t; if (performance.now() - t0 > 380) { P.rep[i] = performance.now() - 260; fire('keydown', P.held[i], { repeat: true }); } }
/* main.js, each frame: the sticks, shaped (null with no pad, or while a menu has it) */
export const padMove = () => P.mv && (P.mv.x || P.mv.y || P.mv.cx || P.mv.cy) ? P.mv : null;
/* its own frame clock (the menus stop the game's); if frames stop coming while the page is shown, a fresh chain takes over */
let gen = 0; function sched() { const g = gen; requestAnimationFrame(t => { if (g !== gen) return; try { poll(t); } finally { sched(); } }); }
sched(); setInterval(() => { if (!document.hidden && performance.now() - (P.last || 0) > 600) { gen++; sched(); } }, 600);
addEventListener('mousedown', () => padMode(false), true); addEventListener('wheel', () => padMode(false), { capture: true, passive: true });

// ---------------------------------------------------------------- key caps on the prompts: your key, or the pad's button
/* what an action's cap says now: your key, or the pad's button while the pad was touched last */
export const capOf = id => { const p = P.on ? padOf(id) : -1; return p >= 0 ? padLabel(p) : keyLabel(keyOf(id)); }; export const padOn = () => P.on, onPad = id => P.on && padOf(id) >= 0;
/* what to hold to take off, then to go up and down, as the player's hands know them (menu.js, explore.js): the pad has no Sit, so there its jump is held (main.js) */
export const flyCaps = () => P.on ? [capOf('jump'), capOf('jump'), capOf('sneak')] : H.classList.contains('touch') ? ['Sit', 'Up', 'Down'] : [capOf('sit'), capOf('jump'), capOf('sneak')];
const CAP = { Z: 'KeyE', R: 'KeyQ', J: 'F15', TOOL1: 'F13', TOOL2: 'F14', USE: 'F16', SIT: 'F17',/* (2026-12-13, the owner: inventory: the keys as pressed now, bark Z, radio R, the bag J, the pockets) */ G: 'KeyG', V: 'KeyV', X: 'KeyX', C: 'KeyC', E: 'KeyE', F: 'KeyF', T: 'KeyT', I: 'KeyI', Q: 'KeyQ', M: 'KeyM', B: 'KeyB', O: 'KeyO', U: 'KeyU', SPACE: 'Space', SHIFT: 'ShiftLeft', ENTER: 'Enter', ESC: 'Escape', TAB: 'Tab', N: 'KeyN' };
function capLabel(o) {
  const t = o.trim(), u = t.toUpperCase();
  if (u === 'WASD') return P.on ? 'L stick' : ['up', 'left', 'down', 'right'].map(id => keyLabel(keyOf(id))).join('');
  if (P.on && /^[1-9]$/.test(t)) return padLabel(padOf('glasses')) || '→';/* (the glasses case: its button again puts on the next pair) */
  const code = CAP[u]; if (!code) return o; const a = ACTIONS.find(a => a[2] === code);
  if (P.on) { if (code === 'Enter') return 'A'; if (code === 'Escape') return 'Menu'; if (P.at) { if (code === 'KeyX') return 'B'; if (code === 'KeyC') return 'X'; if (code === (P.at === 'chess' ? 'KeyN' : P.at === 'chair' ? CAP.R : 'KeyF')) return 'Y'; } if (code === 'KeyC') return 'B'; if (code === 'Tab' || code === 'KeyN') return 'Y'; const p = a ? padOf(a[0]) : -1; return p >= 0 ? padLabel(p) : o; }
  return a ? (keyOf(a[0]) === code ? o : keyLabel(keyOf(a[0]))) : o;
}
/* the reference list on the Controls page: the same, for the keys only */
export const shownKey = t => { if (t === 'W A S D') return ['up', 'left', 'down', 'right'].map(id => keyLabel(keyOf(id))).join(' '); const code = CAP[t.toUpperCase()], a = code && ACTIONS.find(a => a[2] === code); return a && keyOf(a[0]) !== code ? keyLabel(keyOf(a[0])).toUpperCase() : t; };
const SEL = '.mk-prompt,#prompt,#homeprompt,#sleepprompt,#rideprompt,#obprompt,#keycap,#obline,#tipline,#pcview .ph,#mainmenu .foot,#mainmenu .card footer,#menu .foot,#menu nav,#flipb .k,#tvhint,#fnote .leave,#wallmap .close,#lightsapp .hd,#bookv .hd,#chessv .x,#chessv .ft,#guitar .tp';/* (the menus' footers and their row keys too, never a page's own list) */
function relabel(el) { for (const n of el.querySelectorAll('b,kbd')) { if (n.children.length || n.dataset.own) continue;/* (a thing's own letter: hintcaps.js) */ const cur = n.textContent; if (n._k0 === undefined || cur !== n._k1) n._k0 = cur; const l = capLabel(n._k0); n._k1 = l; if (l !== cur) n.textContent = l; } }
const seen = new WeakSet();
function watch(el) { if (seen.has(el)) return; seen.add(el); relabel(el); new MutationObserver(() => relabel(el)).observe(el, { subtree: true, childList: true, characterData: true }); }
function relabelAll() { document.querySelectorAll(SEL).forEach(e => { watch(e); relabel(e); }); mapHelp(); }
setInterval(() => document.querySelectorAll(SEL).forEach(watch), 2000);

// ---------------------------------------------------------------- the Controls page: each action, its key and its button
const L = { id: '', col: 'k', body: null, t: 0 };
function stopListen() { L.id = ''; clearTimeout(L.t); if (L.body) paintBinds(L.body); }
function listen(id) { if (L.col === 'p' && A_(id)[3] < 0 && ['up', 'down', 'left', 'right'].includes(id)) return; L.id = id; clearTimeout(L.t); L.t = setTimeout(stopListen, 6000); paintBinds(L.body); }
export function bindHTML() { return `<div class="sets binds">${ACTIONS.map(([id, nm]) => `<button class="set bind" data-nav data-b="${id}"><span class="nm">${nm}</span><span class="val"><kbd data-c="k"></kbd><kbd data-c="p"></kbd></span></button>`).join('')}<button class="set bind rs" data-nav data-reset="1"><span class="nm">Reset to default</span></button></div>`; }
export function bindInit(body) { L.body = body; stopListen(); body.querySelectorAll('.bind').forEach(b => b.onclick = e => { if (b.dataset.reset) { resetBinds(); return paintBinds(body); } const k = e.target.closest && e.target.closest('kbd'); if (k) L.col = k.dataset.c; listen(b.dataset.b); }); paintBinds(body); }
export function bindSide(body, item, d) { if (!item || !item.dataset.b || L.id) return !!L.id; const c = d < 0 ? 'k' : 'p'; if (L.col === c) return false; L.col = c; paintBinds(body); return true; }
function paintBinds(body) { if (!body || !body.isConnected) return; body.querySelectorAll('.keys kbd[data-k]').forEach(k => { const t = shownKey(k.dataset.k); if (k.textContent !== t) k.textContent = t; });/* (the list under the rows: a key you just changed shows as yours at once) */ body.querySelectorAll('.bind[data-b]').forEach(b => { const id = b.dataset.b, k = b.querySelector('[data-c=k]'), p = b.querySelector('[data-c=p]'), w = L.id === id;
  k.textContent = w && L.col === 'k' ? 'press a key' : keyLabel(keyOf(id)); p.textContent = w && L.col === 'p' ? 'press a button' : ['up', 'down', 'left', 'right'].includes(id) ? 'L stick' : padLabel(padOf(id)) || '·';
  k.classList.toggle('on', L.col === 'k'); p.classList.toggle('on', L.col === 'p'); k.classList.toggle('wait', w && L.col === 'k'); p.classList.toggle('wait', w && L.col === 'p');
  b.setAttribute('aria-label', `${b.querySelector('.nm').textContent}: ${k.textContent}, ${p.textContent}`); }); }

// ---------------------------------------------------------------- the settings rows (menu.js adds them to its own)
const SPEED = [0.5, 0.7, 1, 1.4, 2], SPN = ['Slowest', 'Slow', 'Normal', 'Fast', 'Fastest'], spl = v => SPN[SPEED.indexOf(v)] || 'Normal';
const set = (k, v) => { C[k] = v; save(); apply(); };
export const CTL_SETTINGS = [
  { id: 'look', name: 'Look speed', vals: SPEED, lab: spl, get: () => SPEED.includes(C.look) ? C.look : 1, set: v => set('look', v) },
  { id: 'stick', name: 'Stick speed', when: () => { try { return C.stick !== 1 || [...navigator.getGamepads()].some(Boolean); } catch (e) { return false; } },/* (only with a pad plugged in) */ vals: SPEED, lab: spl, get: () => SPEED.includes(C.stick) ? C.stick : 1, set: v => set('stick', v) },
  { id: 'inv', name: 'Invert look', vals: [false, true], lab: v => v ? 'On' : 'Off', get: () => C.inv, set: v => set('inv', v) },
  { id: 'runT', name: 'Run', vals: [false, true], lab: v => v ? 'Tap on, tap off' : 'Hold', get: () => C.runT, set: v => set('runT', v) },
  { id: 'subs', name: 'Subtitles', vals: ['s', 'm', 'l', 'xl'], lab: v => ({ s: 'Small', m: 'Normal', l: 'Large', xl: 'Largest' })[v], get: () => C.subs, set: v => set('subs', v) },
  { id: 'calm', name: 'Reduce motion', vals: [false, true], lab: v => v ? 'On' : 'Off', get: () => C.calm, set: v => set('calm', v) },
  { id: 'hc', name: 'High contrast', vals: [false, true], lab: v => v ? 'On' : 'Off', get: () => C.hc, set: v => set('hc', v) },
];

// ---------------------------------------------------------------- reduce motion, high contrast, subtitle size
/* reduce motion is the page's own "prefers reduced motion", switched on: every script that asks matchMedia hears yes, and every
   @media (prefers-reduced-motion: reduce) block in the page's styles is opened to all (", all"), so the wipes and the boil stop */
try { const d = Object.getOwnPropertyDescriptor(MediaQueryList.prototype, 'matches'); if (d && d.get) Object.defineProperty(MediaQueryList.prototype, 'matches', { configurable: true, enumerable: d.enumerable, get() { return d.get.call(this) || (C.calm && /prefers-reduced-motion:\s*reduce/.test(this.media)); } }); } catch (e) {}
function calmRules(rs) { for (const r of rs) { if (r.media && r.cssRules && /prefers-reduced-motion:\s*reduce/.test(r.media.mediaText)) { const t0 = r.media.mediaText.replace(/,\s*all$/, ''), want = C.calm ? t0 + ', all' : t0; if (r.media.mediaText !== want) r.media.mediaText = want; } else if (r.cssRules) calmRules(r.cssRules); } }
function calmCSS() { for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } if (rs) calmRules(rs); } }
let calmQ = 0; new MutationObserver(() => { if (!C.calm || calmQ) return; calmQ = setTimeout(() => { calmQ = 0; calmCSS(); }, 300); }).observe(document.head, { childList: true });
const SUBK = { s: 0.85, m: 1, l: 1.25, xl: 1.5 };
const css = document.createElement('style'); css.textContent = `
.mkv .binds .val{gap:6px!important;min-width:0!important}
.mkv .binds .val kbd{min-width:3.4em;box-sizing:border-box;text-align:center;margin:0;opacity:.5;font-style:normal;white-space:nowrap}
.mkv .binds .set.sel .val kbd.on{opacity:1;box-shadow:inset 0 -2px 0 currentColor}
.mkv .binds .val kbd.wait{opacity:1;font-style:italic;text-transform:none;letter-spacing:0}
.mkv .binds .rs .nm{font-style:italic}
:root{--subk:1}#obline .m,#stline .t,#stline .w,.talk .say{zoom:var(--subk)}
html.hicon:root body :is(.mk-prompt,#prompt,#homeprompt,#rideprompt,#obprompt,#mode,#dhint,#toast,#msg,#tvhint,#scent,#obline,#keycap,#street,#objective,#area,#stline,#stch,#achtoast){mix-blend-mode:normal!important;filter:none!important;color:#fff!important;text-shadow:0 0 2px #000,0 0 3px #000,0 1px 8px #000!important}
html.hicon:root body :is(.mk-prompt,#prompt,#homeprompt,#rideprompt,#obprompt,#mode,#dhint,#toast,#msg,#tvhint,#scent,#obline,#keycap,#street,#objective,#area,#stline,#stch,#achtoast) *{color:#fff!important;filter:none!important;mix-blend-mode:normal!important}
html.hicon:root body :is(.mk-prompt,#prompt,#homeprompt,#rideprompt,#obprompt,#mode,#dhint,#toast,#msg,#tvhint,#scent,#obline,#keycap,#objective,#stline .t){background:rgba(8,8,12,.86)!important;border-radius:6px!important;box-shadow:none!important}
html.hicon:root body :is(.mk-prompt,#prompt,#homeprompt,#rideprompt,#obprompt,#keycap,#obline) :is(b,kbd){border:1.5px solid #fff!important;color:#fff!important;background:#000!important}
html.hicon:root body :is(.mk-prompt,#prompt,#homeprompt,#rideprompt,#obprompt)::before{display:none!important}
html.hicon #maphelp{color:#fff!important;font-weight:600!important;filter:none!important}
html:root body #maphelp{color:rgba(247,244,236,.82)!important;text-shadow:0 1px 6px rgba(10,10,14,.8)}/* (the map's footer line sits under the paper, on the dark: light ink) */
#metro .st.sel{color:var(--mk-gold);background:var(--mk-wash);border-left-color:var(--mk-gold)}
html:root body #maphelp.once{color:#f7f4ec!important;font-size:15px!important;font-style:italic;text-shadow:0 1px 6px rgba(10,10,14,.8)}/* (under the paper, on the dark) */
`; document.head.appendChild(css);
function apply() { H.classList.toggle('calm', !!C.calm); H.classList.toggle('hicon', !!C.hc); H.dataset.subs = C.subs; H.style.setProperty('--subk', SUBK[C.subs] || 1); calmCSS(); }
apply(); setTimeout(calmCSS, 3000); setTimeout(calmCSS, 12000);

// ---------------------------------------------------------------- two late hints, once each
/* the map: never opened after a minute or so out in town, "M map" (once); its first opening, the waypoint line a little louder.
   The Story page: after the first memory, "Esc story" (once). Both wait for a free slot (hud.js) and never in the opening */
const HN = { pr: null, t: 0, out: 0, mapWas: false };
function hintEl() { if (HN.pr) return HN.pr; const p = HN.pr = document.createElement('div'); p.className = 'mk-prompt'; p.id = 'ctlhint'; p.style.opacity = 0; document.body.appendChild(p); return p; }
function hint(id, html) { C.seen[id] = Date.now(); save(); const p = hintEl(); p.innerHTML = html; watch(p); relabel(p); p.style.opacity = 0.92; clearTimeout(HN.t); HN.t = setTimeout(() => { p.style.opacity = 0; }, 7000); }
function mapHelp() { const h = document.getElementById('maphelp'), m = document.getElementById('map'); if (!h || !m || !m.classList.contains('open') || SS().dev) return;
  const once = h.classList.contains('once'), t = once ? (P.on ? 'Press A on a spot to set a waypoint' : 'Click a spot to set a waypoint') : P.on ? 'A waypoint' : null; if (t && h.textContent !== t) h.textContent = t; }
let STP = null; import('./progress.js').then(m => { STP = m.STATS; }).catch(() => {});
function mapTick() { const c = B(), m = document.getElementById('map'), mo = !!(m && m.classList.contains('open')), h = document.getElementById('maphelp');
  if (mo && !HN.mapWas) { if (!C.seen.mapw && c.contains('playing') && !c.contains('intro')) { C.seen.mapw = Date.now(); save(); if (h) h.classList.add('once'); } }
  if (!mo && HN.mapWas && h) h.classList.remove('once'); if (mo) { C.seen.mapo = C.seen.mapo || Date.now(); setTimeout(mapHelp, 0); } HN.mapWas = mo; return mo; }
{ const m = document.getElementById('map'); if (m) new MutationObserver(mapTick).observe(m, { attributes: true, attributeFilter: ['class'] }); }
setInterval(() => {
  const c = B(), mo = mapTick(), S = SS();
  const free = c.contains('playing') && !c.contains('intro') && !c.contains('menuon') && !c.contains('pausemenu') && !c.contains('discovering') && !c.contains('slotbusy') && !c.contains('storyend') && !mo && !S.cine;
  let intro = null; try { intro = localStorage.getItem('miko.intro'); } catch (e) {} if (intro && intro !== 'done') return;
  if (free && !S.indoor) HN.out++;
  if (free && !C.seen.mapo && !C.seen.mapk && HN.out > 75) { C.seen.mapk = 1; hint('mapk', '<b>M</b> map'); return; }
  const mem = STP && STP.story && STP.story.mem ? Object.keys(STP.story.mem).length : 0;
  if (mem && !C.seen.story) { if (!HN.memT) HN.memT = Date.now(); if (free && Date.now() - HN.memT > 20000) hint('story', '<b>ESC</b> story'); }
}, 1000);
window.__mikoCTL = { C, P, L, where, relabelAll, padMove, fire, onKey, setKey, runOf };/* (tests: onKey takes a plain {type, code, isTrusted} object) */
