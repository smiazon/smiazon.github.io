// LIMITLESS console shell: power → waking → home (one row of cases on dark water) → a game in an iframe → home again.
// The scene is world.js, the box art covers.js, every sound sound.js, what the console remembers profile.js.
import { World } from './world.js';
import { paintCase, hash } from './covers.js';
import { sound, sfx, ambient, audio, audioState } from './sound.js';
import { bandSvg } from './band.js';
import { RETRO, FOLDER } from './retro.js';
import { TROPHIES, THEMES, profile, saveProfile, award, earned, momentTrophies, themeUnlocked, currentTheme, themesFor, lastGame, fmtDuration } from './profile.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ games
const GAMES = [
  { id: 'killcam', title: 'KILLCAM', kind: 'Snipe, trick or skate', path: 'games/killcam/' },
  { id: 'deadshift', title: 'DEAD SHIFT', kind: 'Zombie survival', path: 'games/deadshift/' },
  { id: 'banquitas', title: 'BANQUITAS', kind: 'Animal football', path: 'games/banquitas/' },
  { id: 'codescape', title: 'CODESCAPE', kind: 'Two worlds, one phone booth', path: 'games/codescape/' },
  { id: 'nightline', title: 'NIGHTLINE', kind: 'Race and roam', path: 'games/nightline/' },
  { id: 'mabel', title: 'MABEL', kind: 'A love story', path: 'games/mabel/' },
  { id: 'marrow', title: 'MARROW SPRING', kind: 'Pogo climbing', path: 'games/marrow/' },
  { id: 'silo5', title: 'SILO 5', kind: 'Ten floors of horror', path: 'games/silo5-descent/' },
  { id: 'lite', title: "MIKO'S LIFE LITE", kind: 'A door in the white', path: 'games/lite/' },
  { id: 'quickglass', title: 'QUICKGLASS', kind: 'Marble running', path: 'games/quickglass/' },
];
GAMES.push(FOLDER); const ALL = [...GAMES, ...RETRO], ALLIDS = ALL.map((g) => g.id), HOST = window.__miko || null; let shelf = false; // the Retro folder, open
const IDS = GAMES.map((g) => g.id), gameOf = (id) => ALL.find((g) => g.id === id);

// ------------------------------------------------------------------ settings (same storage as ever; retired ones are left alone)
const settings = Object.assign({ sound: true, ambient: true, tag: 'PLAYER 1', clock24: true }, (() => { try { return JSON.parse(localStorage.getItem('limitless.console') || '{}'); } catch (e) { return {}; } })());
const saveSettings = () => { try { localStorage.setItem('limitless.console', JSON.stringify(settings)); } catch (e) { /* storage full: keep going */ } };
const applySound = () => { sound.on = settings.sound; sound.bed = settings.ambient; }; applySound();

// ------------------------------------------------------------------ state
let state = 'power', drawing = 'world', current = null, room = null, saver = null, glow = null, unrolled = false;
let zone = 'row', sel = 0, place = 0, row = IDS, saves = false, asking = false, askI = 0, setI = 0, guideI = 0, keyI = 0;
let lastInput = performance.now();
const bootSkippable = !!earned('first-light');
const world = new World($('#sky'));
world.setTheme(currentTheme().sky, true); lightShore();
sel = Math.max(0, IDS.indexOf(lastGame(IDS)));

const show = (id, on = true) => { const el = $(id); el.classList.toggle('on', on); el.inert = !on; };
$$('.layer').forEach((el) => { if (el.id !== 'power') el.inert = true; });
const focusOn = (el) => { if (el && !HOST?.idle && document.activeElement !== el && state !== 'game') el.focus({ preventScroll: true }); };

/** One small light on the far shore per trophy. */
function lightShore() {
  const tone = { bronze: [1, 0.62, 0.32], silver: [0.84, 0.92, 1], gold: [1, 0.80, 0.38], platinum: [0.78, 0.94, 1] }, size = { bronze: 0.9, silver: 1, gold: 1.25, platinum: 1.8 };
  world.setShore(TROPHIES.filter((t) => earned(t.id)).map((t) => ({ seed: (hash(t.id) % 9973) / 9973, color: tone[t.tier], size: size[t.tier] })));
}

// ------------------------------------------------------------------ the row of cases
const rowEl = $('#row'), hits = {};
ALL.forEach((g) => {
  const b = document.createElement('button'); b.setAttribute('aria-label', g.title); b.tabIndex = -1; b.hidden = true; hits[g.id] = b; rowEl.appendChild(b);
  b.onclick = () => { if (swiped || !onRow()) return; const i = row.indexOf(g.id); zone = 'row'; if (i === sel) { if (!asking) rowOk(); } else { if (asking) ask(false, true); select(i); } };
  // reached with Tab: that brings it forward. A press also focuses it, and is left to onclick
  b.onfocus = () => { if (!onRow() || asking || performance.now() - pressT < 150) return; const i = row.indexOf(g.id); if (i >= 0 && (i !== sel || zone !== 'row')) { zone = 'row'; select(i, true); } };
});
const onRow = () => state === 'home' || state === 'saves';
let owed = false; // the case in front should have the focus, but it is still under the water
const homeFocus = () => (asking ? $$('#ask button')[askI] : zone === 'places' ? $$('.places button')[place] : hits[row[sel]] || $('#back'));
function placeHits() { // keep the invisible buttons over the cases as they move
  for (const id of ALLIDS) {
    const b = hits[id], r = onRow() && row.includes(id) ? world.rect(id) : null;
    if (!r) { if (!b.hidden) b.hidden = true; continue; }
    b.hidden = false; const p = b.r || {};
    if (Math.abs(p.x - r.x) + Math.abs(p.y - r.y) + Math.abs(p.w - r.w) + Math.abs(p.h - r.h) > 0.8 || !b.r) { b.r = r; b.style.width = `${r.w.toFixed(1)}px`; b.style.height = `${r.h.toFixed(1)}px`; b.style.transform = `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px)`; b.style.zIndex = 20 - Math.abs(row.indexOf(id) - sel); }
  }
  const has = document.activeElement, want = homeFocus(); // a case can only take the focus once it has risen
  if (!unrolled && !want.hidden && (has === document.body || (owed && has !== $('#back')))) { owed = false; focusOn(want); }
}
function select(i, quiet) {
  i = Math.max(0, Math.min(row.length - 1, i)); const moved = i !== sel; sel = i;
  world.setRow(row, sel, !moved); if (moved && !quiet) sfx.step(sel, row.length);
  paintHome(moved);
}
function paintHome(swap) {
  const id = row[sel], g = gameOf(id), t = $('#cap-title'), l = $('#cap-line'), cap = $('.caption');
  let line = '';
  if (saves) { const s = saveList.find((x) => x.id === id); line = asking ? 'Delete this save?' : s ? `${Math.max(1, Math.round(s.bytes / 1024))} KB saved` : ''; }
  else if (g) { const ms = profile.playMs[id] || 0, played = ms >= 60000 ? `${fmtDuration(ms)} played` : ''; line = [id === lastGame(IDS) ? 'Continue' : g.kind, played].filter(Boolean).join(', '); }
  const title = g ? g.title : saves ? 'Nothing saved yet' : '';
  if (paintHome.want !== `${title}\n${line}`) {
    paintHome.want = `${title}\n${line}`; clearTimeout(paintHome.t); const set = () => { t.textContent = title; l.textContent = line; cap.classList.remove('swap'); };
    if (swap && !calm.matches) { cap.classList.add('swap'); paintHome.t = setTimeout(set, 90); } else set();
  }
  world.dimRow = zone === 'places' || asking;
  for (const k of ALLIDS) hits[k].tabIndex = k === id ? 0 : -1;
  $$('.places button').forEach((b, i) => b.classList.toggle('sel', zone === 'places' && i === place));
  if (onRow()) { const el = homeFocus(); owed = el.hidden; focusOn(el); }
}
function rowOk() { if (saves) { if (row.length) { sfx.ok(); ask(true); } } else if (gameOf(row[sel])?.folder) { sfx.ok(); toShelf(0); } else launch(gameOf(row[sel])); }
/** The Retro folder: the same row, with Miko's old games. Their boxes are painted the first time it is opened. */
let shelfReady = null;
function toShelf(i) {
  shelf = true; zone = 'row'; sel = i; row = RETRO.map((g) => g.id); $('#home').classList.add('saves'); back('Retro'); world.setRow(row, sel, true); paintHome();
  shelfReady ||= (async () => { for (const id of [...row].sort((a, b) => Math.abs(row.indexOf(a) - i) - Math.abs(row.indexOf(b) - i))) { art[id] = paintCase(gameOf(id)); world.addCase(id, art[id]); if (shelf) world.setRow(row, sel, true); await wait(46); } })();
}
function leaveShelf() { shelf = false; row = IDS; sel = IDS.indexOf('retro'); $('#home').classList.remove('saves'); atHome(); world.setRow(row, sel, true); paintHome(); }
/** Home has no way back: in Miko's flat the way out is Esc held. */
function atHome() { show('#back', false); }

const PLACES = [() => toTrophies(), () => toSettings()];
$$('.places button').forEach((b, i) => {
  b.onpointerenter = (e) => { if (state === 'home' && e.pointerType === 'mouse' && (zone !== 'places' || place !== i)) { zone = 'places'; place = i; sfx.move(); paintHome(); } };
  b.onfocus = () => { if (state === 'home' && (zone !== 'places' || place !== i)) { zone = 'places'; place = i; paintHome(); } };
  b.onclick = () => { if (state !== 'home') return; zone = 'places'; place = i; sfx.ok(); PLACES[i](); };
});

function toHome() {
  state = 'home'; drawing = 'world'; saves = false; shelf = false; ask(false, true); row = IDS;
  ['#power', '#boot', '#settings', '#trophies', '#lamp', '#launch', '#name', '#back'].forEach((s) => show(s, false)); show('#home'); $('#home').classList.remove('saves', 'rest');
  atHome(); world.setView('home'); world.setRow(row, sel, true); ambient(true); paintHome();
}

// ------------------------------------------------------------------ power, waking
let boots = 0;
function power() {
  if (state !== 'power') return; const mine = ++boots;
  audio(); lastInput = performance.now(); show('#power', false);
  const now = new Date(), late = now.getHours() % 12 === 3 && now.getMinutes() === 33; // at exactly 3:33 it wakes differently
  $('#o-line').textContent = `${profile.name}, belonging to ${settings.tag}`;
  $('#o-time').textContent = late ? 'It is 3:33. You are up late.' : profile.poweredMs < 60000 ? 'Powered on for the first time' : `Powered on for ${fmtDuration(profile.poweredMs)}`;
  state = 'boot'; show('#boot'); world.boot(late); sfx.boot(late);
  if (late) world.setTheme(THEMES.find((t) => t.id === 'nocturne').sky);
  earn('first-light'); if (late) earn('three-thirty-three');
  const k = late ? 1.38 : 1, at = (ms, f) => setTimeout(() => state === 'boot' && mine === boots && f(), ms * k);
  const [on, off, end] = calm.matches ? [1900, 4300, 4600] : [4300, 6500, 7000]; // with reduced motion there is less to watch
  at(on, () => $('#boot').classList.add('owner')); at(off, () => $('#boot').classList.remove('owner')); at(end, wakeUp);
}
function wakeUp() { if (state !== 'boot') return; world.endBoot(); world.setTheme(currentTheme().sky); lastInput = performance.now(); toHome(); }

// ------------------------------------------------------------------ settings
const SETTINGS = [
  { name: 'Sound', val: () => (!settings.sound ? 'Off' : settings.ambient ? 'On' : 'Effects only'), turn: (d) => { const s = [[true, true], [true, false], [false, false]], i = !settings.sound ? 2 : settings.ambient ? 0 : 1; [settings.sound, settings.ambient] = s[(i + d + 3) % 3]; applySound(); ambient(true); } },
  { name: 'Theme', val: () => currentTheme().name, turn: (d) => { const l = THEMES.filter(themeUnlocked); profile.theme = l[(l.indexOf(currentTheme()) + d + l.length) % l.length].id; saveProfile(); world.setTheme(currentTheme().sky); if (l.length === 1) toast('Themes are earned by playing.'); } },
  { name: 'Clock', val: () => `${settings.clock24 ? '24 hour' : '12 hour'}, ${clockHM()}`, turn: () => { settings.clock24 = !settings.clock24; } },
  { name: 'Your name', val: () => settings.tag, go: () => editName('Your name', settings.tag, 16, (t) => { settings.tag = t; saveSettings(); }) },
  { name: 'Console name', val: () => profile.name, go: () => editName('Console name', profile.name, 18, (t) => { profile.name = t; saveProfile(); if (t !== 'LIMITLESS') earn('named'); }) },
  { name: 'Saved games', val: () => { const n = listSaves().length; return n ? `${n}` : 'None'; }, go: () => toSaves(), gap: true },
  { name: 'Lights off', val: () => '', go: () => lightsOff() },
  { name: 'Screensaver', val: () => '', go: () => startSaver() },
];
SETTINGS.forEach((s, i) => {
  const b = document.createElement('button'); if (s.gap) b.className = 'gap'; b.innerHTML = '<span></span><span class="v"></span>'; b.firstChild.textContent = s.name; $('#list').appendChild(b); s.el = b;
  b.onpointerenter = (e) => { if (state === 'settings' && e.pointerType === 'mouse' && i !== setI) { sfx.move(); setI = i; paintSettings(); } };
  b.onfocus = () => { if (state === 'settings' && i !== setI) { setI = i; paintSettings(); } };
  b.onclick = () => { if (state === 'settings') { setI = i; settingOk(); } };
});
function paintSettings() {
  SETTINGS.forEach((s, i) => { s.el.lastChild.textContent = s.val(); s.el.classList.toggle('sel', i === setI); s.el.tabIndex = i === setI ? 0 : -1; });
  $('#facts').textContent = `Powered on for ${fmtDuration(profile.poweredMs)}. ${TROPHIES.filter((t) => profile.trophies[t.id]).length} of ${TROPHIES.length} trophies.`;
  if (state === 'settings') focusOn(SETTINGS[setI].el);
}
function settingOk(d = 1) { const s = SETTINGS[setI]; if (s.turn) { s.turn(d); saveSettings(); sfx.ok(); paintSettings(); } else { sfx.ok(); s.go(); } }
function toSettings() {
  state = 'settings'; saves = false; world.setView('page'); show('#home', false); show('#name', false); show('#settings'); back('Settings'); paintSettings();
}
const back = (title) => { $('#back-t').textContent = title; $('#back').setAttribute('aria-label', `Back from ${title}`); show('#back'); };
$('#back').onclick = () => nav('back');

// saved games: the same row, showing only the games that have something to delete
let saveList = [];
function listSaves() {
  const by = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i), id = k.startsWith('limitless.') && !k.startsWith('limitless.console') ? k.split('.')[1] : k.startsWith('kc_') ? 'killcam' : null;
    if (!id || !gameOf(id)) continue;
    const s = (by[id] ||= { id, keys: [], bytes: 0 }); s.keys.push(k); s.bytes += (localStorage.getItem(k) || '').length;
  }
  return IDS.filter((id) => by[id]).map((id) => by[id]);
}
function toSaves(keep) {
  state = 'saves'; saves = true; saveList = listSaves(); row = saveList.map((s) => s.id); zone = 'row'; homeSel = homeSel ?? sel; sel = keep ? Math.min(sel, Math.max(0, row.length - 1)) : 0;
  show('#settings', false); show('#home'); $('#home').classList.add('saves'); $('#home').classList.remove('rest'); back('Saved games'); world.setView('home'); world.setRow(row, sel, true); ask(false, true); paintHome();
}
let homeSel = null;
function leaveSaves() { sel = homeSel ?? 0; homeSel = null; row = IDS; toSettings(); }
function ask(on, quiet) { asking = on; askI = 0; $('#ask').classList.toggle('on', on); paintAsk(); if (!quiet) paintHome(); }
function paintAsk() { $$('#ask button').forEach((b, i) => { b.classList.toggle('sel', i === askI); b.tabIndex = asking ? 0 : -1; }); if (asking) focusOn($$('#ask button')[askI]); }
function askOk() {
  const s = saveList[sel]; if (askI === 1 && s) { s.keys.forEach((k) => localStorage.removeItem(k)); sfx.back(); toast(`${gameOf(s.id).title} save deleted.`); return toSaves(true); }
  sfx.back(); ask(false);
}
$$('#ask button').forEach((b, i) => { b.onpointerenter = (e) => { if (asking && e.pointerType === 'mouse' && i !== askI) { askI = i; sfx.move(); paintAsk(); } }; b.onfocus = () => { if (asking && i !== askI) { askI = i; paintAsk(); } }; b.onclick = () => { if (asking) { askI = i; askOk(); } }; });

// ------------------------------------------------------------------ typing a name
let entry = null;
const KEYS_ON = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', '.', '-', "'", '&', 'Space', 'Delete', 'Done'];
const keyEls = KEYS_ON.map((k, i) => {
  const b = document.createElement('button'); b.className = `key${k.length > 1 ? ` ${k.toLowerCase()}` : ''}`; b.textContent = k; $('#keys').appendChild(b);
  b.onpointerenter = (e) => { if (entry && e.pointerType === 'mouse' && keyI !== i) { keyI = i; paintName(); } }; b.onfocus = () => { if (entry && keyI !== i) { keyI = i; paintName(); } };
  b.onclick = () => { if (entry) { keyI = i; pressKey(k); } }; return b;
});
const DONE = KEYS_ON.length - 1;
function editName(label, text, max, done) { entry = { text, max, done }; state = 'name'; world.setView('type'); keyI = DONE; show('#settings', false); show('#name'); back(label); paintName(); }
function paintName() { $('#n-text').textContent = entry.text; keyEls.forEach((b, i) => { b.classList.toggle('sel', i === keyI); b.tabIndex = i === keyI ? 0 : -1; }); focusOn(keyEls[keyI]); }
function pressKey(k) {
  if (k === 'Done') return endName(true);
  if (k === 'Delete') { entry.text = entry.text.slice(0, -1); sfx.move(); } else if (entry.text.length < entry.max) { entry.text += k === 'Space' ? ' ' : k; sfx.letter(); } else sfx.no();
  paintName();
}
function endName(keep) { const { text, done } = entry, t = text.trim(); entry = null; if (keep && t) { done(t); sfx.ok(); } else sfx.back(); toSettings(); }
/** The nearest neighbour in a direction, whatever shape the grid takes on this screen. */
function nearest(els, i, dir) {
  const a = els[i].getBoundingClientRect(), cx = a.x + a.width / 2, cy = a.y + a.height / 2, flat = dir === 'left' || dir === 'right', s = dir === 'left' || dir === 'up' ? -1 : 1; let best = i, bs = 1e9;
  els.forEach((el, j) => { if (j === i) return; const r = el.getBoundingClientRect(), dx = r.x + r.width / 2 - cx, dy = r.y + r.height / 2 - cy, along = (flat ? dx : dy) * s, off = Math.abs(flat ? dy : dx) - (flat ? 0 : Math.max(0, (r.width - a.width) / 2)); if (along < 6 || (flat && off > a.height / 2)) return; const v = along + Math.max(0, off) * 2.2; if (v < bs) { bs = v; best = j; } });
  return best;
}
function nameNav(dir) {
  if (dir === 'ok') return pressKey(KEYS_ON[keyI]); if (dir === 'back') return endName(false); if (dir === 'x') return pressKey('Delete'); if (dir === 'start') return endName(true);
  const j = nearest(keyEls, keyI, dir); if (j !== keyI) { keyI = j; sfx.move(); paintName(); }
}
function nameKey(e) {
  if (e.metaKey || e.ctrlKey || (e.altKey && e.key.length > 1) || e.key === 'Tab') return;
  e.preventDefault();
  if (/^Arrow/.test(e.key)) return nameNav(e.key.slice(5).toLowerCase());
  if (e.key === 'Enter') return nameNav('ok');
  if (e.key === 'Escape') return endName(false);
  if (e.key === 'Backspace' || e.key === 'Delete') { keyI = DONE; return pressKey('Delete'); }
  if (/^[\p{L}\p{N} .'&-]$/u.test(e.key)) { keyI = DONE; pressKey(e.key === ' ' ? 'Space' : e.key.toUpperCase()); } // typing leaves Enter meaning done
}

// ------------------------------------------------------------------ into a game and back
const frameEl = $('#game');
let launchId = 0;
async function launch(g) {
  if (state !== 'home' || !g) return;
  const my = ++launchId; state = 'launch'; sfx.ok();
  const ok = await fetch(g.path, { method: 'HEAD' }).then((r) => r.text().then(() => r.ok)).catch(() => false);
  if (my !== launchId) return;
  if (!ok) { state = 'home'; sfx.no(); toast('This game could not be read.'); return paintHome(); }
  current = g; glow = null; world.setAfterglow('', 0); ambient(false); sfx.dive(); $('#home').classList.add('rest'); world.dive();
  await wait(calm.matches ? 250 : 1250); if (my !== launchId) return;
  $('#launch-t').textContent = g.title; show('#home', false); show('#launch');
  profile.launches[g.id] = (profile.launches[g.id] || 0) + 1; profile.last = g.id; saveProfile();
  await wait(calm.matches ? 60 : 380); if (my !== launchId) return;
  let shown = false;
  const reveal = async () => {
    if (shown || my !== launchId) return; shown = true; hookFrame(); frameEl.onload = hookFrame;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); if (my !== launchId) return;
    frameEl.classList.add('on'); $('#tab').classList.add('on'); show('#launch', false); state = 'game'; focusGame();
    setTimeout(() => { if (state === 'game' || state === 'guide') { drawing = 'none'; world.free(); } }, 700);
    if (g.id === 'killcam') earn('killcam-rolling'); if (GAMES.every((x) => x.folder || profile.launches[x.id])) earn('whole-shelf');
  };
  frameEl.onload = reveal; setTimeout(reveal, 25000); frameEl.src = g.path;
}
/** Hands the keyboard to the game. The page inside goes last: focusing the frame after it gives the keys back to the console. */
function focusGame() { frameEl.focus({ preventScroll: true }); try { frameEl.contentWindow.focus(); } catch (e) { /* another origin */ } }
// The running game: while the console's menu is up, the game is held still. It gets no frames, no sound, no keys and no gamepad.
const held = []; let keysDown = new Map(), gameSound = null;
/** The game's sound stops with its picture and goes on from the same note. Each audio context is noticed when the game first uses it. */
function hookSound(w) {
  if (!w.AudioContext) return null;
  const known = new Set(), waiting = new Set(), A = w.AudioContext.prototype, N = w.AudioNode.prototype, { resume, suspend } = A, { connect } = N;
  const hold = (c) => { if (c.state === 'running') { waiting.add(c); suspend.call(c).catch(() => {}); } };
  const meet = (c) => { if (known.has(c) || !(c instanceof w.AudioContext)) return; known.add(c); if (state === 'guide') hold(c); };
  N.connect = function (...a) { meet(this.context); return connect.apply(this, a); };
  A.resume = function () { meet(this); if (state !== 'guide') return resume.call(this); waiting.add(this); return Promise.resolve(); }; // asked for under the menu: it starts when the menu closes
  A.suspend = function () { waiting.delete(this); return suspend.call(this); };
  return { hold: () => known.forEach(hold), go: () => { waiting.forEach((c) => resume.call(c).catch(() => {})); waiting.clear(); } };
}
function hookFrame() {
  try {
    const w = frameEl.contentWindow; if (w.__limitless) return; w.__limitless = true; held.length = 0; keysDown.clear(); gameSound = hookSound(w);
    const stop = (e) => { if (state === 'guide') { e.preventDefault(); e.stopImmediatePropagation(); return true; } return false; };
    w.addEventListener('keydown', (e) => {
      if (menuKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); return state === 'guide' ? guideDo('resume') : openGuide(); }
      if (stop(e)) { if (HOST && e.key === 'Escape') return; const d = KEYS[e.key] || KEYS[e.key.toLowerCase()]; if (d) nav(d); } else keysDown.set(e.code, e.key);
    }, true);
    w.addEventListener('keyup', (e) => { if (!stop(e)) keysDown.delete(e.code); }, true);
    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click', 'wheel', 'mousemove', 'pointermove'].forEach((ev) => w.addEventListener(ev, stop, { capture: true, passive: false }));
    const raf = w.requestAnimationFrame.bind(w); w.requestAnimationFrame = (cb) => (state === 'guide' ? -held.push(cb) : raf(cb)); w.__raf = raf;
    const caf = w.cancelAnimationFrame.bind(w); w.cancelAnimationFrame = (id) => { if (id < 0) held[-id - 1] = null; else caf(id); };
    const pads = w.navigator.getGamepads?.bind(w.navigator); if (pads) Object.defineProperty(w.navigator, 'getGamepads', { configurable: true, value: () => (state === 'guide' || performance.now() < padQuiet ? [] : pads()) });
  } catch (e) { /* another origin: messages only */ }
}
let padQuiet = 0; // after the menu closes the game sees no gamepad for a moment, so the button that closed it does nothing in the game
function openGuide() {
  if (state !== 'game') return;
  try { // let go of everything the player was holding
    const w = frameEl.contentWindow, d = frameEl.contentDocument; keysDown.forEach((key, code) => (d.activeElement || d.body).dispatchEvent(new w.KeyboardEvent('keyup', { key, code, bubbles: true }))); keysDown.clear(); w.dispatchEvent(new w.Event('blur')); d.exitPointerLock?.();
  } catch (e) { /* nothing held */ }
  state = 'guide'; gameSound?.hold(); guideI = 0; $('#g-title').textContent = current ? current.title : 'LIMITLESS'; show('#guide'); $('#tab').classList.remove('on'); sfx.ok(); paintGuide();
}
const guideEls = $$('#guide button');
function paintGuide() { guideEls.forEach((b, i) => b.classList.toggle('sel', i === guideI)); focusOn(guideEls[guideI]); }
function guideDo(what) {
  if (what === 'home') return leaveGame();
  show('#guide', false); state = 'game'; padQuiet = performance.now() + 260; $('#tab').classList.add('on'); sfx.back();
  if (what === 'restart') { held.length = 0; frameEl.contentWindow.location.reload(); } else { gameSound?.go(); const w = frameEl.contentWindow; for (const cb of held.splice(0)) if (cb) (w.__raf || w.requestAnimationFrame).call(w, cb); }
  focusGame();
}
guideEls.forEach((b, i) => { b.onpointerenter = (e) => { if (state === 'guide' && e.pointerType === 'mouse' && i !== guideI) { guideI = i; sfx.move(); paintGuide(); } }; b.onfocus = () => { if (state === 'guide' && i !== guideI) { guideI = i; paintGuide(); } }; b.onclick = () => { if (state === 'guide') guideDo(b.dataset.g); }; });
$('#tab').onclick = () => openGuide();
/** Back to the same case the game came from. Also the way out of a launch that is still loading. */
function leaveGame() {
  const mine = ++launchId; frameEl.onload = null; frameEl.classList.remove('on'); $('#tab').classList.remove('on'); show('#guide', false); held.length = 0; frameEl.blur(); window.focus();
  setTimeout(() => { if (launchId === mine) frameEl.src = 'about:blank'; }, 650);
  if (current) { const i = IDS.indexOf(current.id); if (i >= 0) sel = i; if (state !== 'launch') glow = { id: current.id, t: 0 }; }
  zone = 'row'; const from = current; toHome(); if (from?.retro) toShelf(Math.max(0, RETRO.indexOf(from))); world.surface(); sfx.surface(); lastInput = performance.now();
}
addEventListener('message', (e) => {
  const d = e.data; if (!d || typeof d !== 'object' || e.source !== frameEl.contentWindow) return; // only the game that is running
  if (d.type === 'limitless:home' && (state === 'game' || state === 'guide')) leaveGame();
  if (d.type === 'limitless:moment' && current && (state === 'game' || state === 'guide')) momentTrophies(current.id, String(d.title || ''), String(d.subtitle || '')).forEach(earn);
});

// ------------------------------------------------------------------ trophy room, lights off, screensaver
async function toTrophies() {
  if (state !== 'home') return;
  if (!room) {
    try { const m = await import('./trophyroom.js'); room = new m.TrophyRoom(world.renderer, { container: $('#trophies'), trophies: TROPHIES, earned, lake: world, sound: { focus: () => sfx.letter(), drop: () => sfx.far() } }); room.resize(innerWidth, innerHeight); }
    catch (err) { console.warn(err); room = null; sfx.no(); return toast('The trophy room could not be opened.'); }
  }
  if (state !== 'home') return;
  state = 'trophies'; ambient(true, 0.6); show('#home', false); show('#trophies'); back('Trophies'); room.enter(); drawing = 'room'; fadeIn(); $('#back').blur();
}
function leaveTrophies() { if (state !== 'trophies') return; room.exit(); sfx.back(); fadeIn(); toHome(); }

/** One soft breath of black between two places. */
function fadeIn() { const v = $('#dark'); v.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('on'))); }

let saverFrom = null, saverT0 = 0;
const canRest = () => state === 'home' || state === 'saves' || state === 'settings';
async function startSaver() {
  if (!canRest()) return;
  if (!saver) {
    try { const m = await import('./screensaver.js'); saver = new m.Screensaver(world.renderer, { container: $('#saver'), covers: () => IDS.filter((id) => profile.launches[id] && art[id]).map((id) => art[id]), clock: () => clockHM() }); saver.resize(innerWidth, innerHeight); }
    catch (err) { console.warn(err); return; }
  }
  if (!canRest()) return;
  saverFrom = state; state = 'saver'; saverT0 = performance.now(); unrolled = false; document.body.classList.add('saving'); show('#saver'); saver.start(); drawing = 'saver';
}
function stopSaver() { saver.stop(); show('#saver', false); state = saverFrom; drawing = 'world'; world.now.bright = 0; rest(false); world.setView(state === 'settings' ? 'page' : 'home'); setTimeout(() => document.body.classList.remove('saving'), 250); if (state === 'settings') paintSettings(); else paintHome(); }

function lightsOff() { state = 'lamp'; world.setView('lamp'); ambient(true, 0.5); ['#settings', '#home', '#back'].forEach((s) => show(s, false)); show('#lamp'); tick(); earn('lamplight'); }
function lightsOn() { sfx.back(); toHome(); }
/** Left alone long enough, the band unrolls across the water. Any touch rolls it up again. */
function rest(on) { unrolled = on; $('#home').classList.toggle('rest', on); if (state === 'home') world.setView(on ? 'open' : 'home'); }

// ------------------------------------------------------------------ trophies and themes, told quietly
const TIER = { bronze: '#d99a5b', silver: '#d4dbe3', gold: '#f2c94c', platinum: '#bfe9ff' }, pops = []; let popBusy = false;
function earn(id) {
  const got = award(id); if (!got.length) return;
  for (const t of got) {
    pops.push({ kind: t.id === 'platinum' ? 'Every trophy earned' : 'Trophy earned', name: t.name, color: TIER[t.tier] });
    for (const th of themesFor(t.id)) { profile.theme = th.id; if (state !== 'boot') world.setTheme(th.sky); pops.push({ kind: 'New theme', name: th.name, color: `rgb(${th.tint.map((v) => Math.round(Math.min(1, v * 0.85) * 255)).join(',')})` }); }
  }
  saveProfile(); lightShore(); nextPop();
}
function nextPop() {
  clearTimeout(nextPop.t); if (popBusy || !pops.length) return;
  if (state === 'power' || state === 'boot' || state === 'saver' || state === 'launch') { nextPop.t = setTimeout(nextPop, 600); return; }
  const p = pops.shift(); popBusy = true; $('#pop-k').textContent = p.kind; $('#pop-t').textContent = p.name; $('#pop-i').innerHTML = bandSvg(p.color); $('#pop').classList.add('on'); sfx.trophy();
  setTimeout(() => { $('#pop').classList.remove('on'); setTimeout(() => { popBusy = false; nextPop(); }, 500); }, 3800);
}

// ------------------------------------------------------------------ input
/** The first touch after a rest only wakes things up. */
function wake(press) {
  lastInput = performance.now();
  if (state === 'saver') { if (performance.now() - saverT0 > 800) stopSaver(); return true; }
  if (state === 'lamp') { if (!press) return false; lightsOn(); return true; }
  if (unrolled) { rest(false); return true; }
  return false;
}
function nav(dir) {
  if (state === 'power') return power();
  if (state === 'boot') { if (bootSkippable || (HOST && boots > 1)) wakeUp(); return; }
  if (state === 'name') return nameNav(dir);
  if (state === 'trophies') { if (dir === 'back') leaveTrophies(); return; }
  if (state === 'launch') { if (dir === 'back' && current) leaveGame(); return; }
  if (dir === 'start') dir = 'ok';
  if (state === 'guide') {
    if (dir === 'ok') return guideDo(guideEls[guideI].dataset.g); if (dir === 'back') return guideDo('resume');
    if (dir === 'up' || dir === 'down') { guideI = (guideI + (dir === 'up' ? 2 : 1)) % 3; sfx.move(); paintGuide(); } return;
  }
  if (asking) { if (dir === 'ok') askOk(); else if (dir === 'back') { sfx.back(); ask(false); } else if (dir !== 'x') { askI = 1 - askI; sfx.move(); paintAsk(); } return; }
  if (onRow()) {
    if (zone === 'places') {
      if (dir === 'left' || dir === 'right') { const to = dir === 'left' ? 0 : 1; if (to !== place) { place = to; sfx.move(); paintHome(); } }
      if (dir === 'up' || dir === 'back') { zone = 'row'; sfx.move(); paintHome(); } if (dir === 'ok') { sfx.ok(); PLACES[place](); } return;
    }
    if (dir === 'left') select(sel - 1); if (dir === 'right') select(sel + 1);
    if (dir === 'down' && state === 'home' && !shelf) { zone = 'places'; sfx.move(); paintHome(); }
    if (dir === 'ok') rowOk(); if (dir === 'back' && state === 'saves') { sfx.back(); leaveSaves(); } else if (dir === 'back' && shelf) { sfx.back(); leaveShelf(); } return;
  }
  if (state === 'settings') {
    if (dir === 'up' || dir === 'down') { setI = (setI + (dir === 'up' ? -1 : 1) + SETTINGS.length) % SETTINGS.length; sfx.move(); paintSettings(); }
    if ((dir === 'left' || dir === 'right') && SETTINGS[setI].turn) settingOk(dir === 'left' ? -1 : 1);
    if (dir === 'ok') settingOk(); if (dir === 'back') { sfx.back(); zone = 'places'; place = 1; toHome(); }
  }
}
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back' };
let escAt = 0; // in Miko's flat: a tap of Esc goes back a screen as it is let go. Held, it turns the console off (js/limitless.js)
const menuKey = (e) => e.key === 'F1' || e.key === 'Home' || (!!HOST && e.code === 'KeyO' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target?.matches?.('input, textarea, [contenteditable]')); // the side menu over a game
addEventListener('keyup', (e) => { if (!HOST || e.key !== 'Escape' || !escAt) return; const held = performance.now() - escAt; escAt = 0; if (held < 450 && !['power', 'game', 'guide'].includes(state)) { if (state === 'name') nameKey(e); else nav('back'); } });
addEventListener('keydown', (e) => {
  if (['Meta', 'Control', 'Alt', 'Shift'].includes(e.key) || e.metaKey || e.ctrlKey) return;
  if (state === 'power') { e.preventDefault(); if (HOST?.idle) return; return power(); }
  if (state !== 'game' && wake(true)) { e.preventDefault(); return; }
  if ((state === 'game' || state === 'guide' || e.code !== 'KeyO') && menuKey(e)) { e.preventDefault(); if (state === 'game') openGuide(); else if (state === 'guide') guideDo('resume'); return; }
  if (state === 'game') return focusGame(); // a key that landed here by mistake: the next one goes to the game
  if (HOST && e.key === 'Escape') { e.preventDefault(); if (!e.repeat) escAt = performance.now(); return; }
  if (state === 'name') return nameKey(e);
  if (state === 'trophies' && e.key !== 'Escape' && e.key !== 'Backspace') return; // the room reads its own keys
  const onBack = document.activeElement === $('#back') && (e.key === 'Enter' || e.key === ' ');
  const d = onBack ? 'back' : KEYS[e.key] || KEYS[e.key.toLowerCase?.()]; if (d) { e.preventDefault(); if (!(e.repeat && (d === 'ok' || d === 'back'))) nav(d); } else if (state === 'boot') nav('ok');
});
$('#on').onclick = power;
// touch and mouse: a tap or a swipe on the water moves the row, and the water answers
let eat = 0, pressT = -1e9, down = null, swiped = false, wheelT = 0, moved = 0, trail = 0;
addEventListener('pointerdown', (e) => {
  pressT = performance.now();
  if (state === 'power') return;
  if (state === 'boot') { nav('ok'); eat = performance.now() + 450; return; }
  if (state !== 'game' && wake(true)) { eat = performance.now() + 450; e.preventDefault(); e.stopPropagation(); return; }
  swiped = false; down = onRow() ? { x: e.clientX, y: e.clientY, n: 0 } : null;
  if (state === 'home' || state === 'settings') world.touch(e.clientX, e.clientY, 0.5);
}, true);
addEventListener('click', (e) => { if (performance.now() < eat) { eat = 0; e.preventDefault(); e.stopPropagation(); } }, true);
addEventListener('pointermove', (e) => {
  const mx = Math.abs(e.movementX) + Math.abs(e.movementY); world.pointer.x = (e.clientX / innerWidth) * 2 - 1; world.pointer.y = (e.clientY / innerHeight) * 2 - 1;
  if ((moved += mx) > 30) { moved = 0; if (state !== 'lamp' && state !== 'game') wake(false); }
  if (down && e.buttons && onRow() && !asking) { const n = Math.trunc((down.x - e.clientX) / (e.pointerType === 'mouse' ? 150 : 74)); if (n !== down.n && Math.abs(e.clientX - down.x) > Math.abs(e.clientY - down.y)) { zone = 'row'; select(sel + Math.sign(n - down.n)); down.n = n; swiped = true; } }
  if ((trail += mx) > 260 && drawing === 'world' && (state === 'home' || state === 'settings') && e.pointerType === 'mouse') { trail = 0; world.touch(e.clientX, e.clientY, 0.1); }
}, true);
addEventListener('pointerup', () => { pressT = performance.now(); down = null; }, true);
addEventListener('wheel', (e) => {
  if (wake(false) || !onRow() || asking) return; const now = performance.now(), d = Math.sign(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
  if (d && now > wheelT) { wheelT = now + 170; zone = 'row'; select(sel + d); }
}, { passive: true });
addEventListener('contextmenu', (e) => { if (state !== 'game') { e.preventDefault(); if (state !== 'home' && state !== 'power' && state !== 'boot') nav('back'); } });
// Tab walks the page's own order; focus always comes back to something you can see
addEventListener('blur', () => { down = null; });
addEventListener('focus', () => { if (state === 'game') focusGame(); });

const padsWere = {};
function pollPads() {
  const list = navigator.getGamepads ? navigator.getGamepads() : [], now = performance.now();
  if (HOST?.idle) { for (const p of list) if (p) padsWere[p.index] = { b: p.buttons.map((x) => x.pressed), dir: null, next: now + 380, any: true }; return; } // a picture on the TV: the pad walks Miko about, and the press that opened the console is not its first
  for (const p of list) {
    if (!p || !p.connected) continue;
    const was = (padsWere[p.index] ||= { b: [], dir: null, next: 0, any: false }), b = p.buttons.map((x) => x.pressed), hit = (i) => b[i] && !was.b[i];
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0, far = Math.abs(ax) > Math.abs(ay);
    const dir = b[14] || (far && ax < -0.5) ? 'left' : b[15] || (far && ax > 0.5) ? 'right' : b[12] || ay < -0.5 ? 'up' : b[13] || ay > 0.5 ? 'down' : null;
    const any = b.some(Boolean) || p.axes.some((v) => Math.abs(v) > 0.5), fresh = any && !was.any, press = b.some((v, i) => v && !was.b[i]), menu = hit(16) || (b[8] && b[9] && (hit(8) || hit(9)));
    const act = [[0, 'ok'], [1, 'back'], [2, 'x'], [9, 'start']].filter(([i]) => hit(i)).map(([, d]) => d);
    let turn = null; if (dir && (dir !== was.dir || now > was.next)) { turn = dir; was.next = now + (dir !== was.dir ? 380 : 140); }
    was.b = b; was.dir = dir; was.any = any;
    if (state === 'game') { if (menu) openGuide(); continue; }
    if (state === 'power' || state === 'boot') { if (press) nav('ok'); continue; } // any button at all
    if (any) { if (fresh && wake(true)) continue; lastInput = now; }
    if (menu) { if (state === 'guide') guideDo('resume'); continue; }
    if (state === 'trophies') { if (act.includes('back')) leaveTrophies(); continue; } // the room reads the sticks itself
    act.forEach(nav); if (turn) nav(turn);
  }
}

// ------------------------------------------------------------------ clock, words, time
function clockHM(d = new Date()) { const m = String(d.getMinutes()).padStart(2, '0'); return settings.clock24 ? `${String(d.getHours()).padStart(2, '0')}:${m}` : `${((d.getHours() + 11) % 12) + 1}:${m} ${d.getHours() < 12 ? 'AM' : 'PM'}`; }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function tick() {
  const d = new Date();
  if (state === 'lamp') { $('#l-time').textContent = clockHM(d); $('#l-date').textContent = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }); }
  if (state === 'settings') { const v = SETTINGS[2].el.lastChild, s = SETTINGS[2].val(); if (v.textContent !== s) v.textContent = s; }
}
const IDLE_OPEN = 10 * 60e3, IDLE_SAVER = 15 * 60e3, AFTERGLOW = 180000; // the band unrolls after 10 quiet minutes, the screensaver starts after 15
let prevT = performance.now(), saveAcc = 0;
function idleCheck(now) {
  const idle = now - lastInput;
  if (state === 'home' && !unrolled && idle > IDLE_OPEN) { rest(true); earn('patience'); }
  if (canRest() && idle > IDLE_SAVER) startSaver();
}
setInterval(() => {
  const now = performance.now(), d = Math.min(5000, now - prevT); prevT = now; idleCheck(now); tick();
  if (state === 'power' || document.hidden) return;
  profile.poweredMs += d; if ((state === 'game' || state === 'guide') && current) profile.playMs[current.id] = (profile.playMs[current.id] || 0) + d;
  if (profile.poweredMs >= 3600e3) earn('warm-machine'); if (profile.poweredMs >= 36000e3) earn('old-friends'); if ((profile.playMs.killcam || 0) >= 1800e3) earn('killcam-cut'); if (state === 'saver' && now - saverT0 >= 300e3) earn('dreamer');
  if ((saveAcc += d) >= 15000) { saveAcc = 0; saveProfile(); }
}, 1000);
addEventListener('pagehide', saveProfile); document.addEventListener('visibilitychange', () => { if (document.hidden) saveProfile(); });

// ------------------------------------------------------------------ every frame
let lastT = 0, seenGame = null, slowN = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (HOST?.idle && (slowN = (slowN + 1) % 4)) return; // on the TV across the room: a quarter of the frames
  const ms = lastT ? t - lastT : 16, dt = Math.min(0.1, ms / 1000); lastT = t;
  pollPads();
  if (drawing === 'none') return;
  if (drawing === 'world') {
    if (glow && onRow()) { glow.t += dt * 1000; if (glow.t > AFTERGLOW) glow = null; } // what the last game left behind fades over a few minutes of looking at it
    world.setAfterglow(glow ? glow.id : '', glow ? Math.min(1, glow.t / 2500) * Math.pow(1 - glow.t / AFTERGLOW, 1.4) : 0);
    world.update(dt); world.render(); world.pace(ms); if (onRow()) placeHits();
  } else if (drawing === 'room') { room.update(dt); room.render(); } else if (drawing === 'saver') { saver.update(dt, t / 1000); saver.render(); }
}
function resize() { world.resize(innerWidth, innerHeight); room?.resize(innerWidth, innerHeight); saver?.resize(innerWidth, innerHeight); document.documentElement.style.setProperty('--capx', `${world.captionX().toFixed(1)}px`); }
addEventListener('resize', resize); resize();
requestAnimationFrame(frame);
if (HOST) { show('#power', false); world.setView('lamp'); } // the TV itself says how to turn it on, over the dark water and the band's thin light

// box art is painted while the power screen waits: the case you are about to see first, then its neighbours
const art = {};
(async () => {
  await wait(60); world.warm();
  for (const id of [...IDS].sort((a, b) => Math.abs(IDS.indexOf(a) - sel) - Math.abs(IDS.indexOf(b) - sel))) { art[id] = paintCase(gameOf(id)); world.addCase(id, art[id]); world.setRow(row, sel, true); await wait(12); }
  document.documentElement.dataset.ready = '1';
})();

// for checking the console's own features without waiting: LIMITLESS.idle(minutes), LIMITLESS.glow('silo5'), LIMITLESS.earn(id)
window.LIMITLESS = { power, pause: () => openGuide(), reset: () => { if (state === 'power') return; if (state === 'boot') wakeUp(); if (state === 'saver') stopSaver(); ask(false, true); if (state === 'trophies') room.exit(); if (state === 'game' || state === 'guide' || state === 'launch') leaveGame(); homeSel = null; zone = 'row'; sel = 0; toHome(); }, off: () => { escAt = 0; if (state === 'power') return; window.LIMITLESS.reset(); ambient(false); ['#home', '#back'].forEach((s) => show(s, false)); state = 'power'; drawing = 'world'; world.setView('lamp'); }, menu: () => { if (state === 'guide') guideDo('resume'); else openGuide(); }, nav, get shelf() { return shelf; }, get row() { return row; }, get game() { return state === 'game' || state === 'guide' ? frameEl : null; }, idle: (min) => { lastInput -= min * 60e3; idleCheck(performance.now()); }, glow: (id) => { glow = { id, t: 0 }; }, earn, profile, world, get room() { return room; }, get saver() { return saver; }, audio: audioState, get state() { return state; }, get at() { return { state, zone, place, sel, game: row[sel], setting: setI, key: KEYS_ON[keyI], guide: guideI, asking }; } };
