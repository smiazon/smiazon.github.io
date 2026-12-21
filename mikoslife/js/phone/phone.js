// ============================================================================
//  The smiphone (2026-12-13, the owner: "basically a modern phone, you can use this anywhere. Make the UI similar to iOS 7 but without the
//  apps being squares with round edges: call them bubs and make the apps be like bubbles that move; make the icons all liquid glass").
//  Miko holds it while it's up (phonepose.js). Our own phone: light, flat, thin type, frosted layers. It slides up in the lower right (centred and bigger on a touch screen). A lock
//  screen with the game's clock (swipe up, or Enter); the home screen's bubs float, wobble, bump and pop open (js/phone/bubs.js); a dock of four.
//  The apps are their own modules, loaded when first opened and let go when closed (js/phone/app_*.js); Games is a folder of bubs.
//  While it's up the mouse is free and the game gets no keys (Miko stands still); Esc goes home, then puts it away; a click on the town too.
//  On close the pointer is taken back (window.__mikoLock, main.js). Its UI sounds go through the game's own sound (muted with it).
//    openPhone(app?)  closePhone()  isPhoneOpen()      dev: __miko.dbg.phone()      refused while a dream is on (window.__mikoDream)
// ============================================================================
import { S, renderer } from '../core.js';
import { CLK, fmtClock, dow } from '../daytime.js';
import { AU, recPlay } from '../audio.js';
import { Q } from '../quality.js';
import { glyph } from './icons.js';
import { has as hasMedia, list as listMedia } from '../media.js';
import { bubField } from './bubs.js';
import { CSS } from './phone_css.js';
import { PP, tap } from './phonepose.js';/* (2026-12-14, the owner: Miko holds it, a paw tap per key, an ear twitch per sound) */

// ---------------------------------------------------------------- the apps (each its own module)
export const APPS = {
  photos: { name: 'Photos', hue: 38, mod: () => import('./app_photos.js') },
  camera: { name: 'Camera', hue: 205, mod: () => import('./app_camera.js'), instant: () => { const C = window.__mikoCam; if (PH.ownCam || !C || !C.owned || !C.owned()) { PH.ownCam = false; return false; } closePhone(); setTimeout(() => { if (!C.raise()) { PH.ownCam = true; openPhone('camera'); } }, 80); } },/* (the polaroid when Miko has it; the phone's own camera otherwise) */
  music: { name: 'Music', hue: 330, mod: () => import('./app_music.js'), here: () => listMedia('audio').some(f => /^station\d\./.test(f)) || ['dj/monaco.mp3', 'diy/barfly.m4a', 'mayer/rise.mp3', 'krule/ica.mp3', 'beatles/rooftop.mp3', 'monkeys/lofi.mp3', 'circus/circus.mp3', 'festival/concert.mp3', 'outro/credits.mp3'].some(f => hasMedia('audio/' + f)) },
  a4: { name: 'A4', hue: 278, mod: () => import('./app_a4.js') },
  videos: { name: 'Videos', hue: 8, mod: () => import('./app_videos.js'), here: () => listMedia('assets/tv').some(f => /^ch\d\.mp4$/.test(f)) },/* (2026-12-13, the owner: smiphone) the public copy has no songs or clips: their bubs stay away */
  stage: { name: 'Stage', hue: 300, mod: () => import('./app_stage.js') },
  games: { name: 'Games', hue: 258, mod: () => import('./app_games.js') },
  notes: { name: 'Notes', hue: 48, mod: () => import('./app_notes.js') },
  map: { name: 'Map', hue: 150, mod: () => import('./app_map.js') },/* (2026-12-14, the owner: "make the map app show in the phone": its own app now, the big map's page inside the phone) */
  weather: { name: 'Weather', hue: 196, mod: () => import('./app_weather.js') },
  clock: { name: 'Clock', hue: 226, mod: () => import('./app_clock.js') },
  settings: { name: 'Settings', hue: 220, mod: () => import('./app_settings.js') },
};
const HOME = ['videos', 'stage', 'games', 'notes', 'map', 'weather', 'clock', 'settings'], DOCK = ['camera', 'photos', 'music', 'a4'];
const SPOT = [[0.2, 0.14], [0.5, 0.13], [0.8, 0.14], [0.35, 0.39], [0.65, 0.39], [0.2, 0.64], [0.5, 0.65], [0.8, 0.64]], SIZE = [1, 1.06, 1.1, 0.94, 0.98, 1.02, 0.92, 0.96];
export const WALLS = [
  ['Dusk', 'radial-gradient(70% 45% at 15% 20%,#ff8fb1 0,#ff8fb100 70%),radial-gradient(60% 40% at 90% 45%,#ffb36b 0,#ffb36b00 70%),radial-gradient(80% 50% at 30% 85%,#6b5cff 0,#6b5cff00 70%),linear-gradient(170deg,#ee6d8f,#9a5ad8 55%,#3d3f9e)'],
  ['Harbour', 'radial-gradient(70% 45% at 80% 15%,#7ff0dc 0,#7ff0dc00 70%),radial-gradient(70% 45% at 10% 55%,#4aa3ff 0,#4aa3ff00 70%),radial-gradient(70% 45% at 70% 90%,#b28cff 0,#b28cff00 70%),linear-gradient(170deg,#2bb5b0,#2a6fc9 55%,#28307a)'],
  ['Night', 'radial-gradient(60% 35% at 25% 25%,#40e0a8 0,#40e0a800 70%),radial-gradient(70% 40% at 85% 40%,#a050ff 0,#a050ff00 70%),radial-gradient(80% 45% at 40% 95%,#1f5fbf 0,#1f5fbf00 70%),linear-gradient(170deg,#101634,#141a40 55%,#07081a)'],
  ['Peach', 'radial-gradient(70% 45% at 20% 15%,#ffd08a 0,#ffd08a00 70%),radial-gradient(60% 40% at 85% 55%,#ff8a8a 0,#ff8a8a00 70%),radial-gradient(80% 45% at 30% 90%,#d47cff 0,#d47cff00 70%),linear-gradient(170deg,#f7a77c,#e37a96 55%,#a95fae)'],
  ['Moss', 'radial-gradient(70% 45% at 80% 20%,#e7f59a 0,#e7f59a00 70%),radial-gradient(70% 45% at 15% 60%,#58c98a 0,#58c98a00 70%),radial-gradient(70% 45% at 70% 92%,#3a8fb0 0,#3a8fb000 70%),linear-gradient(170deg,#8cc46a,#3f9a78 55%,#235a66)'],
];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const SET = { wall: 0, wobble: true, notes: null, best: {} };
try { const s = JSON.parse(localStorage.getItem('miko.phone') || '{}'); if (s && typeof s === 'object') { if (s.wall >= 0 && s.wall < WALLS.length) SET.wall = s.wall | 0; if (s.wobble === false || s.move === false) SET.wobble = false; if (Array.isArray(s.notes)) SET.notes = s.notes; if (s.best && typeof s.best === 'object') SET.best = s.best; } } catch (e) { }
export const saveSet = () => { try { localStorage.setItem('miko.phone', JSON.stringify(SET)); } catch (e) { } };

const PH = { open: false, root: null, scr: null, st: 'lock', app: null, appId: '', field: null, raf: 0, last: 0, shutAt: -1e9, tm: '', busy: false, sty: null };
export const isPhoneOpen = () => PH.open;
export function addCSS(id, text) { if (document.getElementById(id)) return; const s = document.createElement('style'); s.id = id; s.textContent = text; document.head.appendChild(s); }/* (an app's own look, once) */
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const clockStr = () => fmtClock(CLK.h);
export const dayStr = () => DAYS[dow()];

// ---------------------------------------------------------------- small sounds: a glass plip, a pop, a hush; through the game's sfx bus (silent with the sound off)
const R0 = ['tap', 0.07, 1];
export function blip(kind = 'tick') { PP.ear = 1; const c = AU.ctx; if (!c || !AU.on || !AU.sfx || c.state !== 'running') return; const t = c.currentTime;
  const tone = (f0, f1, d, v, at = 0, type = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d);
    g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(v, t + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(g); g.connect(AU.sfx); o.start(t + at); o.stop(t + at + d + 0.03); };
  /* (2026-12-21: real takes first, BigSoundBank CC0: a fingertip on glass, a pop, a swoosh, the shutter; the made ones while they load) */
  const R = { tick: ['tap', 0.07, 1], pop: ['pop', 0.09, 1.1], up: ['swoosh', 0.06, 1.05], down: ['swoosh', 0.05, 0.9], back: ['swoosh', 0.045, 1.15], shut: ['camshutter', 0.22, 1] }[kind] || R0;
  if (recPlay(R[0], { vol: R[1], rate: R[2], vary: 0.04 })) return;
  if (kind === 'pop') { tone(420, 1150, 0.09, 0.07); tone(1600, 1500, 0.12, 0.02, 0.05); } else if (kind === 'back') tone(1000, 560, 0.1, 0.04);
  else if (kind === 'up') { tone(520, 880, 0.18, 0.035); tone(880, 1320, 0.22, 0.02, 0.12); } else if (kind === 'down') tone(780, 420, 0.2, 0.03);
  else if (kind === 'shut') { tone(2200, 900, 0.05, 0.05, 0, 'triangle'); tone(180, 90, 0.08, 0.05, 0.03, 'triangle'); } else tone(2300, 2200, 0.025, 0.018, 0, 'triangle'); }

// ---------------------------------------------------------------- the glass's lens: a displacement map, strongest at the rim (Chrome reads it through backdrop-filter)
function lensSvg() { const N = 96, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const nx = (x + 0.5) / N * 2 - 1, ny = (y + 0.5) / N * 2 - 1, r = Math.min(1, Math.hypot(nx, ny)), k = Math.pow(r, 2.6), i = (y * N + x) * 4;
    d[i] = 128 - nx * k * 120; d[i + 1] = 128 - ny * k * 120; d[i + 2] = 128; d[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="sp-lens" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="0.16" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`; }

// ---------------------------------------------------------------- the phone, built each time it opens and gone when it's put away
function size() { const R = PH.root; if (!R) return; const vw = innerWidth, vh = innerHeight, touch = Q.touch || vw < 760;
  let h = touch ? Math.min(vh * 0.94, vw * 0.94 / 0.49) : Math.min(vh * 0.8, 700, vw * 0.6 / 0.49); h = Math.max(h, 300); const w = h * 0.49;
  R.classList.toggle('touch', touch); R.style.setProperty('--ph', h.toFixed(0) + 'px'); R.style.setProperty('--pw', w.toFixed(0) + 'px'); R.style.setProperty('--pf', (w / 24).toFixed(2) + 'px');
  if (PH.field) { spots(); PH.field.layout(); } }
function spots() { const host = PH.root.querySelector('.sp-bubs'), H = host.offsetHeight || 1, W = host.offsetWidth || 1, pf = parseFloat(PH.root.style.getPropertyValue('--pf')) || 14, dy = (H - pf * 4.5) / H;
  for (const q of PH.field.F.B) { const it = q.it; if (it.dock >= 0) it.at = [(0.7 * pf + (W - 1.4 * pf) * (it.dock + 0.5) / (PH.nDock || 4)) / W, dy]; } }
function build() {
  if (!PH.sty) { PH.sty = document.createElement('style'); PH.sty.id = 'smiphone-css'; PH.sty.textContent = CSS; document.head.appendChild(PH.sty); }
  const R = PH.root = document.createElement('div'); R.id = 'smiphone'; R.setAttribute('role', 'dialog'); R.setAttribute('aria-label', 'smiphone');
  R.innerHTML = `${lensSvg()}<div class="sp-body"><i class="sp-key k1" title="Lock"></i><i class="sp-key k2"></i><i class="sp-key k3"></i><div class="sp-glass"></div><div class="sp-scr locked">
    <div class="sp-wall"></div><div class="sp-home"><div class="sp-dock"></div><div class="sp-bubs"></div></div><div class="sp-app"></div>
    <div class="sp-lock"><div class="ltm"></div><div class="ldt"></div><div class="lmedw"></div><div class="lu"><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>swipe up</div></div>
    <div class="sp-bar"><span class="tm"></span><span class="rt"><span class="dots"><i></i><i></i><i></i><i></i><i class="o"></i></span><span class="bat"><i></i></span></span></div><div class="sp-cam"></div><div class="sp-ind"></div></div></div>`;
  document.body.appendChild(R); PH.scr = R.querySelector('.sp-scr'); PH.appEl = R.querySelector('.sp-app'); PH.lock = R.querySelector('.sp-lock');
  size(); wall();
  const ok = id => !APPS[id].here || APPS[id].here(), home = HOME.filter(ok), dock = DOCK.filter(ok); PH.nDock = dock.length;
  const ROWS = [3, 2, 3], at = []; for (let r = 0, n = 0; n < home.length; r++) { const k = Math.min(ROWS[r % 3], home.length - n); for (let j = 0; j < k; j++, n++) at.push([0.5 + (j - (k - 1) / 2) * 0.3, (SPOT[Math.min(n, 7)] || [0, 0.14 + r * 0.25])[1]]); }
  const items = [...home.map((id, i) => ({ id, name: APPS[id].name, hue: APPS[id].hue, k: SIZE[HOME.indexOf(id)], at: at[i], dock: -1 })), ...dock.map((id, j) => ({ id, name: APPS[id].name, hue: APPS[id].hue, k: 0.7, at: [0.5, 0.9], dock: j, cls: 'dock' }))];
  PH.field = bubField(R.querySelector('.sp-bubs'), items, { onOpen: (it, w) => launch(it.id, w), wobble: () => SET.wobble }); spots(); PH.field.layout();
  // the lock: drag it up (or a key); the side key locks; the home bar goes home
  let ly = null; PH.lock.addEventListener('pointerdown', e => { if (e.target.closest('.lmed')) return; ly = e.clientY; PH.lock.style.transition = 'none'; try { PH.lock.setPointerCapture(e.pointerId); } catch (_) { } });
  PH.lock.addEventListener('pointermove', e => { if (ly === null) return; const d = Math.min(0, e.clientY - ly); PH.lock.style.transform = `translateY(${d}px)`; PH.lock.style.opacity = String(1 + d / 400); });
  const lup = e => { if (ly === null) return; const d = e.clientY - ly; ly = null; PH.lock.style.transition = ''; PH.lock.style.transform = ''; PH.lock.style.opacity = ''; if (d < -40) unlock(); else if (Math.abs(d) < 5) PH.lock.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6%)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' }); };
  PH.lock.addEventListener('pointerup', lup); PH.lock.addEventListener('pointercancel', lup);
  R.querySelector('.k1').addEventListener('click', () => PH.st === 'lock' ? unlock() : lockNow());
  R.querySelector('.sp-ind').addEventListener('click', () => { if (PH.st === 'app') goHome(); else if (PH.st === 'home') closePhone(); else unlock(); });
  // keys typed into a field, the wheel, the pointer: the phone's alone
  for (const t of ['keydown', 'keyup', 'keypress']) R.addEventListener(t, e => { if (e.code !== 'Escape') e.stopPropagation(); });
  R.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  R.addEventListener('contextmenu', e => e.preventDefault());
  R.addEventListener('pointerdown', () => tap(), true);/* (a touch on the glass: her paw taps too) */
}
export function wall() { if (!PH.root) return; const w = WALLS[SET.wall] || WALLS[0]; PH.root.querySelector('.sp-wall').style.background = w[1]; }

// ---------------------------------------------------------------- lock, home, apps
function setLock(on) { PH.st = on ? 'lock' : 'home'; PH.lock.classList.toggle('gone', !on); PH.scr.classList.toggle('locked', on); if (on) media(); }
function unlock() { if (PH.st !== 'lock') return; setLock(false); blip('up'); }
function lockNow() { if (PH.app) closeApp(true); setLock(true); blip('down'); }
function media() { const m = window.__mikoPhoneMedia, box = PH.root && PH.root.querySelector('.lmedw'); if (!box) return; if (!m || !m.title()) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="lmed"><b>${m.title()}<small>${m.sub()}</small></b><button class="ib" type="button">${glyph(m.playing() ? 'pause' : 'play')}</button></div>`;
  box.querySelector('.ib').addEventListener('click', e => { e.stopPropagation(); m.toggle(); setTimeout(media, 60); }); }

export async function launch(id, w) { const A = APPS[id]; if (!A || PH.busy && performance.now() - PH.busyAt < 1500 || PH.st !== 'home') return; if (A.instant && A.instant() !== false) { blip('pop'); return; }
  PH.busy = true; PH.busyAt = performance.now(); blip('pop'); const i = PH.field.indexOf(id), c = PH.field.centre(i), host = PH.root.querySelector('.sp-bubs'), sr = PH.scr.getBoundingClientRect(), hr = host.getBoundingClientRect(), sc = sr.width / PH.scr.offsetWidth || 1;
  const cx = c ? c[0] + (hr.left - sr.left) / sc : PH.scr.offsetWidth / 2, cy = c ? c[1] + (hr.top - sr.top) / sc : PH.scr.offsetHeight / 2, r0 = c ? c[2] : 20; PH.from = [cx, cy, r0, i];
  if (w) w.classList.add('pop');
  let M; try { M = await A.mod(); } catch (e) { console.error('smiphone:', e); PH.busy = false; if (w) w.classList.remove('pop'); return; }
  const el = PH.appEl; el.className = 'sp-app'; el.innerHTML = ''; el.removeAttribute('style'); el.style.transition = 'none'; el.style.clipPath = `circle(${r0}px at ${cx}px ${cy}px)`;
  let app; try { app = M.app(kit(), el) || {}; } catch (e) { console.error('smiphone:', e); PH.busy = false; if (w) w.classList.remove('pop'); return; }
  PH.app = app; PH.appId = id; PH.st = 'app'; el.classList.add('on'); if (app.dark) el.classList.add('dk'); if (app.clear) el.classList.add('clear'); look();
  PH.scr.classList.add('app'); void el.offsetWidth; el.style.transition = ''; el.classList.add('anim'); el.style.clipPath = `circle(${Math.hypot(PH.scr.offsetWidth, PH.scr.offsetHeight).toFixed(0)}px at ${cx}px ${cy}px)`;
  setTimeout(() => { PH.busy = false; if (PH.app === app) el.style.clipPath = 'none'; }, 460); }
function look() { const a = PH.app; PH.scr.classList.toggle('lt', !!a && !a.dark && !a.clear && !a.darkBar); }
export function setDark(on) { const a = PH.app; if (!a) return; a.darkBar = !!on; look(); }
function closeApp(quiet) { const app = PH.app; if (!app) return; PH.app = null; PH.appId = ''; try { app.close && app.close(); } catch (e) { console.error('smiphone:', e); }
  const el = PH.appEl, [cx, cy, r0, i] = PH.from || [0, 0, 0, -1]; PH.scr.classList.remove('app', 'lt');
  if (quiet) { el.className = 'sp-app'; el.innerHTML = ''; } else { el.style.clipPath = `circle(${Math.hypot(PH.scr.offsetWidth, PH.scr.offsetHeight).toFixed(0)}px at ${cx}px ${cy}px)`; void el.offsetWidth; el.style.clipPath = `circle(${r0}px at ${cx}px ${cy}px)`;
    setTimeout(() => { if (!PH.app) { el.className = 'sp-app'; el.innerHTML = ''; } }, 440); }
  const q = PH.field && PH.field.F.B[i]; if (q) { q.w.classList.remove('pop'); q.w.classList.add('back'); setTimeout(() => q.w.classList.remove('back'), 480); } }
export function goHome() { if (PH.st !== 'app') return; closeApp(); PH.st = 'home'; blip('back'); }
function back() { if (PH.st === 'app') { const a = PH.app; if (a && a.back && a.back()) { blip('back'); return; } goHome(); return; } closePhone(); }

// the kit an app gets: the settings, the way home, a nav bar and body
function kit() { return { SET, saveSet, blip, glyph, home: goHome, close: closePhone, back, clock: clockStr, day: dayStr, wall, setDark, root: () => PH.root, scr: () => PH.scr,
  frame(el, title, o = {}) { el.innerHTML = `<div class="nav"><button class="l" type="button" aria-label="Back">${glyph('back')}</button><h1></h1><button class="r" type="button" hidden></button></div><div class="body"></div>`;
    const nav = el.querySelector('.nav'), h = nav.querySelector('h1'), r = nav.querySelector('.r'); h.textContent = title; nav.querySelector('.l').addEventListener('click', () => back());
    if (o.right) { r.hidden = false; r.innerHTML = o.right; if (o.onRight) r.addEventListener('click', o.onRight); } if (o.acc) el.style.setProperty('--acc', o.acc);
    return { nav, title: h, right: r, body: el.querySelector('.body') }; } }; }

// ---------------------------------------------------------------- keys (before the game's: it gets none while the phone is up)
function onKey(e) { if (!PH.open) return; const k = e.code, t = e.target, field = t && t.closest && PH.root.contains(t) && (t.closest('input,textarea') || t.isContentEditable);
  if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (field) { t.blur(); return; } if (!e.repeat) back(); return; }
  if (field) return;/* (typed into a field: the field's, and the phone's own listener keeps it from the game) */
  e.stopImmediatePropagation(); if (e.metaKey || e.ctrlKey) return; if (!e.repeat) tap();
  if (/^(Arrow|Space|Tab|Backspace)/.test(k)) e.preventDefault();
  if (PH.st === 'lock') { if ((k === 'Enter' || k === 'Space' || k === 'ArrowUp' || k === 'KeyW' || k === 'NumpadEnter') && !e.repeat) unlock(); return; }
  if (PH.st === 'app') { const a = PH.app; if (a && a.key && a.key(e)) { e.preventDefault(); return; } if (k === 'Backspace' && !e.repeat) back(); return; }
  if (PH.field && PH.field.key(k === 'KeyX' ? 'Enter' : k)) { if (/Arrow|Key[WASD]/.test(k)) blip('tick'); return; }
  if (k === 'Backspace' && !e.repeat) closePhone(); }
function onKeyUp(e) { if (!PH.open) return; const t = e.target; if (t && t.closest && PH.root.contains(t) && t.closest('input,textarea')) return; if (PH.st === 'app' && PH.app && PH.app.keyup) PH.app.keyup(e); e.stopImmediatePropagation(); }
function onDown(e) { if (!PH.open || PH.root.contains(e.target)) return; if (e.target === renderer.domElement) closePhone(); }/* (a click on the town: put away, and the click takes the mouse back) */
const clearKeys = () => { const K = window.__miko && window.__miko.keys; if (K) for (const k in K) K[k] = false; };

// ---------------------------------------------------------------- a frame: the clock, the bubs, the app
function loop(now) { PH.raf = 0; if (!PH.open) return; const dt = Math.min(0.1, Math.max(0, (now - PH.last) / 1000)); PH.last = now;
  const s = clockStr(); if (s !== PH.tm) { PH.tm = s; PH.root.querySelector('.sp-bar .tm').textContent = s; PH.lock.querySelector('.ltm').textContent = s; PH.lock.querySelector('.ldt').textContent = dayStr(); }
  if (PH.st !== 'app' && PH.field) PH.field.tick(dt);
  if (PH.st === 'app' && PH.app && PH.app.tick) try { PH.app.tick(dt); } catch (e) { console.error('smiphone:', e); }
  PH.raf = requestAnimationFrame(loop); }

// ---------------------------------------------------------------- open and close
export async function openPhone(appId) {
  if (PH.open) { if (appId && PH.st !== 'app') { if (PH.st === 'lock') setLock(false); launch(appId); } return true; }
  const D = window.__mikoDream; if (D && (D.active || (D.st && D.st !== 'idle'))) return false;/* (no phone in a dream) */
  if (S.menuOpen || document.getElementById('wallmap')) return false;
  build(); PH.open = true; S.phone = true; clearKeys();
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { }
  if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
  setLock(performance.now() - PH.shutAt > 45000 && !appId); PH.tm = '';
  addEventListener('keydown', onKey, true); addEventListener('keyup', onKeyUp, true); addEventListener('pointerdown', onDown, true); addEventListener('resize', size);
  requestAnimationFrame(() => requestAnimationFrame(() => PH.root && PH.root.classList.add('in'))); blip('up');
  PH.last = performance.now(); PH.raf = requestAnimationFrame(loop);
  dispatchEvent(new Event('miko-phone-open')); if (appId) setTimeout(() => launch(appId), 300);
  return true; }
export function closePhone() { if (!PH.open) return; PH.open = false; S.phone = false; if (PH.app) closeApp(true); PH.st = 'lock';
  removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKeyUp, true); removeEventListener('pointerdown', onDown, true); removeEventListener('resize', size);
  if (PH.raf) cancelAnimationFrame(PH.raf); PH.raf = 0; PH.shutAt = performance.now(); clearKeys(); blip('down');
  const R = PH.root, F = PH.field; PH.root = null; PH.field = null; R.classList.remove('in'); setTimeout(() => { if (F) F.destroy(); R.remove(); }, 560);
  if (window.__mikoLock) window.__mikoLock(); dispatchEvent(new Event('miko-phone-close')); }
export const togglePhone = () => PH.open ? (closePhone(), false) : openPhone();
try { window.__mikoPhone = { PH, openPhone, closePhone, isPhoneOpen, togglePhone, launch, goHome, APPS, SET }; } catch (e) { }/* (for tests and the bag) */
