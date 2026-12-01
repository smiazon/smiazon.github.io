// ============================================================================
//  The flat's two computers (2026-12-01), on the desks down the living-room wall. X at a desk (the flat's one choice, flatact.js) sits
//  Miko in its chair and the screen takes focus: the camera comes square on to the monitor and its desktop opens over the room, crisp
//  (one canvas, drawn here; the room dimmed round it; no glasses filter, it's the page's own), the monitor in the room showing the same.
//  Emily's (the LEFT one, as the owner sees it: the black desk's big monitor, 2026-12-01 swap): Sheets (our own little spreadsheet: A-H, formulas, a treat budget and a
//  walk log), Zoomies (a video call app: opening it, Miko's paw slips onto Nadia's name and calls her by accident; she picks up in her
//  own room at that hour, surprised, and talks to the dog; B barks) and Makko Snacks (the Fanal game, js/tv/g_makko.js, run here
//  in its own console, inside a window). Mark's (the RIGHT one: the rustic desk's monitor on its arm; its idle screen shows his beat grid): Beats, a 16-step drum machine in the
//  spirit of the DAW on its screen (synthesized, through the game's sound). No Makko Snacks on his (the owner). A beat left playing keeps going, quietly,
//  till it's stopped. C closes a window, then leaves; ESC stays the menu's. Sheets lives for the session (in memory).
// ============================================================================
import { S, THREE, camera, clamp, damp } from './core.js';
import { APT } from './world.js';
import { dog, moveToPose } from './actors.js';
import { AU, recPlay, occIn } from './audio.js';
import { FURN } from './homefurn.js';
import { addInteraction, ACT, stopAct } from './flatact.js';
import { TOD } from './daytime.js';
import { createConsole } from './tvconsole.js';
import { has as hasMedia } from './media.js';

const PI = Math.PI, LW = 960, LH = 540, SEAT_Y = 0.52;
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _l = new THREE.Vector3();
const W = (u, y, v, o) => APT.group.localToWorld(o.set(u, APT.fy + y, v));
// the two machines, in the flat's frame: the monitor's face (u, y, v), its size; the chair; the icons on the desktop
const PCS = {
  emily: { id: 'emily', owner: 'Emily', mon: [7.2955, 1.1, 8.95], w: 0.56, h: 0.31, chair: [8.18, 8.95], icons: ['sheets', 'zoomies', 'makko'], win: null, sel: 0, winT: 0 },
  mark: { id: 'mark', owner: 'Mark', mon: [7.2965, 1.12, 7.85], w: 0.53, h: 0.3, chair: [8.18, 7.65], icons: ['beats'], win: null, sel: 0, winT: 0 } };
const NAME = { sheets: 'Sheets', zoomies: 'Zoomies', beats: 'Beats', makko: 'Makko Snacks' };
export const PC = { open: false, cur: null, t: 0, built: false, from: null, k: 1, dirty: true, toast: '', toastT: 0, inT: 0 };
// a window: where it sits on the 960×540 desktop
const WX = 150, WY = 38, WW = 790, WH = 484, BY = WY + 30, BH = WH - 30;

// ---------------------------------------------------------------- sound: one bus into the game's effects (silent with the sound off)
const OUT = { ctx: null, main: null, beats: null };
function out() { const c = AU.ctx; if (!c || !AU.on || !AU.sfx) return null; if (OUT.ctx !== c) { OUT.ctx = c; OUT.main = c.createGain(); OUT.main.gain.value = 0.9; const cp = c.createDynamicsCompressor(); OUT.main.connect(cp); cp.connect(occIn(PCS.mark.mon[0], PCS.mark.mon[2]));/* (the desks are in the studio: heard through its walls, audio.js) */
    OUT.beats = c.createGain(); OUT.beats.gain.value = 0.8; OUT.beats.connect(OUT.main); } return OUT.main; }
function env(c, g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
function tone(f, d, peak, type = 'triangle', at = 0, f1 = f, dest) { const c = AU.ctx, o0 = out(); if (!o0) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + d);
  env(c, g, t, Math.min(0.01, d * 0.2), peak, d); o.connect(g); g.connect(dest || o0); o.start(t); o.stop(t + d + 0.05); }
const click = () => { if (!recPlay('click', { vol: 0.06, rate: 1.25, vary: 0.04 })) tone(1700, 0.03, 0.02); };

// ---------------------------------------------------------------- the view: the desktop over the room
const css = document.createElement('style'); css.textContent = `
#pcview{position:fixed;inset:0;z-index:7;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(14,12,10,.58);opacity:0;transition:opacity .45s var(--ek-ease,ease);user-select:none;-webkit-user-select:none;touch-action:none}
#pcview.on{display:flex}#pcview.in{opacity:1}
#pcview .scr{position:relative;padding:9px;background:#101114;border-radius:7px;box-shadow:0 1px 2px rgba(0,0,0,.4),0 22px 60px rgba(0,0,0,.45)}
#pcview canvas{display:block;border-radius:2px;cursor:default}
#pcview .ph{font:400 12px/1 var(--ek-sans,sans-serif);letter-spacing:.04em;color:var(--ek-ink,#1f1d1a);background:var(--ek-sheet,#efebe2);border:1px solid var(--ek-rule);box-shadow:var(--ek-slip);border-radius:2px;padding:8px 13px;max-width:calc(100vw - 32px);box-sizing:border-box;text-align:center}
`; document.head.appendChild(css);
const VIEW = document.createElement('div'); VIEW.id = 'pcview'; VIEW.innerHTML = '<div class="scr"><canvas width="960" height="540"></canvas></div><div class="ph"></div>'; document.body.appendChild(VIEW);
const CV = VIEW.querySelector('canvas'), CX = CV.getContext('2d'), PH = VIEW.querySelector('.ph');
function sizeView() { const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(Math.max(280, Math.min(innerWidth - 50, (innerHeight - 110) * 16 / 9, 1400))), h = Math.round(w * 9 / 16);
  CV.style.width = w + 'px'; CV.style.height = h + 'px'; const bw = Math.round(w * dpr), bh = Math.round(h * dpr); if (CV.width !== bw || CV.height !== bh) { CV.width = bw; CV.height = bh; } PC.k = bw / LW; PC.dirty = true; }
addEventListener('resize', () => { if (PC.open) sizeView(); });
try { for (const f of ['italic 400 15px Literata', '400 15px Literata', '500 12px Inter', '700 12px Inter', '400 12px Inter', '600 12px Inter']) document.fonts.load(f); } catch (e) {}

// ---------------------------------------------------------------- drawing kit
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, PI * 2); };
function txt(c, s, x, y, f, col, al = 'left', bl = 'middle') { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = bl; c.fillText(s, x, y); }
function wrap(c, s, maxW) { const ws = s.split(' '), L = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (cur && c.measureText(t).width > maxW) { L.push(cur); cur = w; } else cur = t; } if (cur) L.push(cur); return L; }
const hourNow = () => ((TOD.h % 24) + 24) % 24;
function clockStr(h = hourNow()) { const H = Math.floor(h), m = Math.floor((h - H) * 60); return `${H % 12 || 12}:${String(m).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; }
const spoken = (h = hourNow()) => { const H = Math.floor(h), m = Math.floor((h - H) * 60); return `${H % 12 || 12}:${String(m).padStart(2, '0')}`; };
// the Makko's logo (the owner's own, assets/logos, personal use; a drawn mark without it)
const LOGO = { im: null, ok: false }; try { if (hasMedia('assets/logos/makkos.jpg')) { LOGO.im = new Image(); LOGO.im.onload = () => { LOGO.ok = true; PC.dirty = true; }; LOGO.im.src = 'assets/logos/makkos.jpg'; } } catch (e) {}

function icon(c, id, x, y, s) { c.save(); rr(c, x, y, s, s, s * 0.22); c.clip();
  if (id === 'sheets') { c.fillStyle = '#1f8f55'; c.fillRect(x, y, s, s); c.fillStyle = '#fff'; c.fillRect(x + s * 0.22, y + s * 0.18, s * 0.56, s * 0.64); c.fillStyle = '#1f8f55'; for (let i = 1; i < 4; i++) c.fillRect(x + s * 0.22, y + s * (0.18 + i * 0.16), s * 0.56, s * 0.03); c.fillRect(x + s * 0.47, y + s * 0.18, s * 0.03, s * 0.64); }
  else if (id === 'zoomies') { c.fillStyle = '#f2a93b'; c.fillRect(x, y, s, s); c.fillStyle = '#fffaf0'; rr(c, x + s * 0.16, y + s * 0.2, s * 0.68, s * 0.48, s * 0.12); c.fill(); c.beginPath(); c.moveTo(x + s * 0.3, y + s * 0.66); c.lineTo(x + s * 0.26, y + s * 0.82); c.lineTo(x + s * 0.44, y + s * 0.67); c.fill();
    c.fillStyle = '#e07a2a'; ell(c, x + s * 0.5, y + s * 0.5, s * 0.1, s * 0.08); c.fill(); for (const [dx, dy] of [[-0.12, -0.08], [-0.04, -0.14], [0.04, -0.14], [0.12, -0.08]]) { ell(c, x + s * (0.5 + dx), y + s * (0.41 + dy), s * 0.035, s * 0.045); c.fill(); } }
  else if (id === 'beats') { c.fillStyle = '#231b34'; c.fillRect(x, y, s, s); const C = ['#f07a5a', '#f2c628', '#5ac8c0', '#f0a0b8', '#7ac860', '#b08af0', '#e8a050', '#7ac0f0', '#f07a5a']; for (let i = 0; i < 9; i++) { c.fillStyle = (i * 5) % 3 === 0 ? C[i] : 'rgba(255,255,255,.14)'; rr(c, x + s * (0.18 + (i % 3) * 0.23), y + s * (0.18 + ((i / 3) | 0) * 0.23), s * 0.18, s * 0.18, s * 0.04); c.fill(); } }
  else if (id === 'makko') { if (LOGO.ok) { const im = LOGO.im, a = Math.min(im.width, im.height); c.drawImage(im, (im.width - a) / 2, (im.height - a) / 2, a, a, x, y, s, s); }
    else { c.fillStyle = '#c8282e'; c.fillRect(x, y, s, s); txt(c, 'M', x + s / 2, y + s * 0.47, `italic 600 ${s * 0.56}px Fraunces, Georgia, serif`, '#fff3e0', 'center'); c.fillStyle = '#fff3e0'; rr(c, x + s * 0.3, y + s * 0.74, s * 0.4, s * 0.07, s * 0.035); c.fill(); for (const e of [0.3, 0.7]) for (const f of [-1, 1]) { ell(c, x + s * e, y + s * (0.775 + f * 0.035), s * 0.045, s * 0.045); c.fill(); } } }
  c.restore(); }

// ---------------------------------------------------------------- the desktops: wallpaper, the bar, the icons (cached a size at a time), the window, a note
const BGC = {};
function wallpaper(P, c) { if (P.id === 'emily') { let g = c.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#f4c4a4'); g.addColorStop(0.55, '#e8b4b4'); g.addColorStop(1, '#a99ccc'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
    c.fillStyle = 'rgba(255,240,210,.85)'; ell(c, 690, 250, 54, 54); c.fill(); c.fillStyle = 'rgba(255,240,210,.25)'; ell(c, 690, 250, 84, 84); c.fill();
    for (const [y0, col, a, f] of [[330, '#b98fb0', 40, 0.006], [380, '#8f7aa8', 34, 0.009], [430, '#6d6494', 30, 0.012], [480, '#4f4a76', 22, 0.017]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, LH); for (let x = 0; x <= LW; x += 16) c.lineTo(x, y0 - Math.sin(x * f + y0) * a - Math.sin(x * f * 2.3) * a * 0.3); c.lineTo(LW, LH); c.fill(); } }
  else { const g = c.createLinearGradient(0, 0, LW, LH); g.addColorStop(0, '#0d0f1e'); g.addColorStop(1, '#22163a'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
    c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 1; for (let x = 0; x < LW; x += 40) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, LH); c.stroke(); } for (let y = 0; y < LH; y += 40) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(LW, y + 0.5); c.stroke(); }
    for (const [col, a, f, ph] of [['rgba(240,122,170,.75)', 70, 0.018, 0], ['rgba(90,200,192,.7)', 50, 0.026, 1.7], ['rgba(242,198,40,.5)', 34, 0.04, 3.1]]) { c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); for (let x = 0; x <= LW; x += 4) { const e = Math.sin(x / LW * PI); c.lineTo(x, 300 + Math.sin(x * f + ph) * a * e * (0.6 + 0.4 * Math.sin(x * 0.07 + ph))); } c.stroke(); } } }
function bgLayer(P) { const k = PC.k, key = P.id + CV.width + 'x' + CV.height + (LOGO.ok ? 'L' : ''); if (BGC[P.id] && BGC[P.id].key === key) return BGC[P.id].cv;
  const cv = document.createElement('canvas'); cv.width = CV.width; cv.height = CV.height; const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); wallpaper(P, c);
  P.icons.forEach((id, i) => { const x = 36, y = 46 + i * 104; icon(c, id, x, y, 64); c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 4; txt(c, NAME[id], x + 32, y + 80, '500 12px Inter, sans-serif', '#fff', 'center'); c.restore(); });
  BGC[P.id] = { key, cv }; return cv; }
function drawPC(P, c, k, live) { c.setTransform(1, 0, 0, 1, 0, 0); if (live) c.drawImage(bgLayer(P), 0, 0); c.setTransform(k, 0, 0, k, 0, 0); if (!live) { wallpaper(P, c); P.icons.forEach((id, i) => { icon(c, id, 36, 46 + i * 104, 64); txt(c, NAME[id], 68, 46 + i * 104 + 80, '500 12px Inter, sans-serif', '#fff', 'center'); }); }
  // the bar along the top
  const dark = P.id === 'mark'; c.fillStyle = dark ? 'rgba(8,8,14,.62)' : 'rgba(255,250,244,.62)'; c.fillRect(0, 0, LW, 24); const ink = dark ? '#ece8f4' : '#1f1d1a';
  c.fillStyle = ink; ell(c, 18, 12, 5, 5); c.fill(); txt(c, P.owner, 32, 12.5, '700 12px Inter, sans-serif', ink); txt(c, P.win ? NAME[P.win] : 'Desktop', 32 + c.measureText(P.owner).width + 14, 12.5, '400 12px Inter, sans-serif', ink);
  txt(c, clockStr(), LW - 14, 12.5, '500 12px Inter, sans-serif', ink, 'right');
  // the icons: the chosen one
  if (!P.win && live) { const i = P.sel, x = 36, y = 46 + i * 104; c.fillStyle = 'rgba(255,255,255,.2)'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; rr(c, x - 10, y - 8, 84, 100, 8); c.fill(); c.stroke(); }
  if (P.win) { const a = clamp(P.winT / 0.18, 0, 1); c.globalAlpha = a; chrome(c, NAME[P.win]); APPS[P.win].draw(c, P, k); c.globalAlpha = 1; }
  if (ZM.slip && P.id === 'emily' && P.win === 'zoomies') drawPaw(c);
  if (PC.toastT > 0 && live) { c.font = 'italic 400 15px Literata, Georgia, serif'; const w = c.measureText(PC.toast).width + 32; c.globalAlpha = clamp(PC.toastT / 0.4, 0, 1); c.fillStyle = '#efebe2'; c.fillRect(LW / 2 - w / 2, LH - 62, w, 34); c.strokeStyle = 'rgba(31,29,26,.2)'; c.strokeRect(LW / 2 - w / 2 + 0.5, LH - 61.5, w - 1, 33); txt(c, PC.toast, LW / 2, LH - 45, 'italic 400 15px Literata, Georgia, serif', '#1f1d1a', 'center'); c.globalAlpha = 1; } }
// a window's frame: a sheet of paper, its name in the book face, "C close" on the right
function chrome(c, title) { c.save(); c.shadowColor = 'rgba(10,8,6,.4)'; c.shadowBlur = 26; c.shadowOffsetY = 10; c.fillStyle = '#efebe2'; c.fillRect(WX, WY, WW, WH); c.restore();
  c.fillStyle = 'rgba(31,29,26,.14)'; c.fillRect(WX, WY + 30, WW, 1); txt(c, title, WX + 16, WY + 16, 'italic 400 15px Literata, Georgia, serif', '#1f1d1a');
  const bx = WX + WW - 74; c.fillStyle = '#e5e0d4'; c.strokeStyle = 'rgba(31,29,26,.3)'; rr(c, bx, WY + 7, 18, 17, 3); c.fill(); c.stroke(); txt(c, 'C', bx + 9, WY + 16, '600 10px Inter, sans-serif', '#1f1d1a', 'center'); txt(c, 'close', bx + 24, WY + 16, '400 12px Inter, sans-serif', '#5f5a52'); }

// ---------------------------------------------------------------- Beats (Mark's): 8 sounds, 16 steps, a tempo, presets
const ROWS = [['Kick', '#f07a5a'], ['Snare', '#f2c628'], ['Clap', '#f0a0b8'], ['Hat', '#5ac8c0'], ['Open hat', '#7ac0f0'], ['Perc', '#b08af0'], ['Bass', '#7ac860'], ['Chord', '#e8a050']];
const PRE = [
  { n: 'Lo-fi', bpm: 84, root: 45, ch: [57, 60, 64, 67], p: ['x.......x.x.....', '....x.......x...', '................', 'x.x.x.x.x.x.x.x.', '..............x.', '......x.....x...', 'x.....x...x.....', 'x.......x.......'] },
  { n: 'House', bpm: 122, root: 41, ch: [53, 57, 60, 64], p: ['x...x...x...x...', '................', '....x.......x...', '.x.x.x.x.x.x.x.x', '..x...x...x...x.', '...x.......x....', '..x...x...x...x.', '...x..x....x..x.'] },
  { n: 'Boom bap', bpm: 90, root: 38, ch: [53, 57, 60, 64], p: ['x......x..x.....', '....x.......x...', '............x...', 'x.x.x.x.x.x.x.x.', '.......x........', '..x.......x.....', 'x......x..x.....', 'x...............'] },
  { n: 'Bounce', bpm: 96, root: 43, ch: [55, 58, 62, 67], p: ['x...x...x...x...', '...x..x....x..x.', '...x..x....x..x.', 'x.x.x.x.x.x.x.x.', '................', '..x...x...x...x.', 'x..x..x.x..x..x.', 'x..x..x.........'] },
  { n: 'Clear', bpm: 0, p: Array(8).fill('................') }];
export const BT = { grid: ROWS.map(() => Array(16).fill(0)), bpm: 84, root: 45, ch: [57, 60, 64, 67], play: false, step: -1, qs: -1, next: 0, clock: 0, q: [], cur: [0, 0], pre: 0, fl: Array(8).fill(0), hit: -1 };
function preset(i) { const P = PRE[i]; if (!P) return; BT.pre = i; P.p.forEach((s, r) => { for (let j = 0; j < 16; j++) BT.grid[r][j] = s[j] === 'x' ? 1 : 0; }); if (P.bpm) { BT.bpm = P.bpm; BT.root = P.root; BT.ch = P.ch; } PC.dirty = true; }
preset(0);
const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
function noiseHit(c, t, d, type, f, q, peak, dest, a = 0.002) { if (!AU.noise) return; const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(c, g, t, a, peak, d); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05); }
function osc(c, t, type, f, f1, d, peak, dest, lp) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 && f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(d, 0.15)); env(c, g, t, 0.004, peak, d);
  if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(lp[0], t); fl.frequency.exponentialRampToValueAtTime(lp[1], t + d); fl.Q.value = lp[2] || 1; o.connect(fl); fl.connect(g); } else o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.05); return o; }
function voice(r, t) { const c = AU.ctx; if (!out()) return; const d = OUT.beats, sd = 60 / BT.bpm / 4;
  if (r === 0) { osc(c, t, 'sine', 150, 44, 0.42, 0.9, d); osc(c, t, 'triangle', 900, 200, 0.02, 0.12, d); }
  else if (r === 1) { noiseHit(c, t, 0.2, 'bandpass', 1900, 0.7, 0.42, d); osc(c, t, 'triangle', 200, 160, 0.1, 0.28, d); }
  else if (r === 2) { for (const o of [0, 0.011, 0.023]) noiseHit(c, t + o, 0.03, 'bandpass', 1250, 1.3, 0.38, d); noiseHit(c, t + 0.03, 0.2, 'bandpass', 1150, 1.1, 0.22, d); }
  else if (r === 3) noiseHit(c, t, 0.045, 'highpass', 7600, 0.7, 0.2, d);
  else if (r === 4) noiseHit(c, t, 0.32, 'highpass', 6800, 0.6, 0.16, d, 0.005);
  else if (r === 5) { osc(c, t, 'triangle', 780, 560, 0.08, 0.24, d); osc(c, t, 'sine', 1560, 1200, 0.05, 0.08, d); }
  else if (r === 6) { osc(c, t, 'sawtooth', mtof(BT.root), 0, sd * 1.8, 0.24, d, [520, 140, 5]); osc(c, t, 'sine', mtof(BT.root), 0, sd * 1.8, 0.26, d); }
  else if (r === 7) for (const n of BT.ch) for (const det of [-5, 5]) { const o = osc(c, t, 'sawtooth', mtof(n), 0, 0.38, 0.045, d, [2400, 500, 1.2]); o.detune.value = det; } }
function playStep(j, t) { for (let r = 0; r < 8; r++) if (BT.grid[r][j]) voice(r, t); }
function btPlay(on) { BT.play = on; BT.qs = -1; BT.next = 0; BT.q.length = 0; BT.clock = 1e9; BT.step = on ? 0 : -1; PC.dirty = true; if (!on) BT.fl.fill(0); }
function btTick(dt) { if (!BT.play) return; const sd = 60 / BT.bpm / 4, c = AU.ctx, live = !!(out() && c.state === 'running'); let moved = false;
  if (live) { if (!BT.next || BT.next < c.currentTime - 0.2) BT.next = c.currentTime + 0.04; while (BT.next < c.currentTime + 0.12) { BT.qs = (BT.qs + 1) % 16; playStep(BT.qs, BT.next); BT.q.push([BT.next, BT.qs]); BT.next += sd; }
    while (BT.q.length && BT.q[0][0] <= c.currentTime + 0.005) { BT.step = BT.q.shift()[1]; moved = true; } }
  else { BT.clock += dt; if (BT.clock > sd * 2) BT.clock = sd; while (BT.clock >= sd) { BT.clock -= sd; BT.qs = (BT.qs + 1) % 16; BT.step = BT.qs; moved = true; } }/* (no sound: the playhead keeps time on its own) */
  if (moved) for (let r = 0; r < 8; r++) if (BT.grid[r][BT.step]) BT.fl[r] = 1;
  for (let r = 0; r < 8; r++) BT.fl[r] = Math.max(0, BT.fl[r] - dt * 5); }
const BTL = { top: BY + 54, rh: 48.5, x0: WX + 112, sw: 41.6 };/* the grid's place */
const btn = (c, x, y, w, h, s, on, dark = true) => { c.fillStyle = on ? (dark ? '#ece8f4' : '#1f1d1a') : (dark ? 'rgba(255,255,255,.07)' : '#efebe2'); c.strokeStyle = dark ? 'rgba(255,255,255,.18)' : 'rgba(31,29,26,.3)'; rr(c, x, y, w, h, 4); c.fill(); c.stroke(); txt(c, s, x + w / 2, y + h / 2 + 0.5, '500 12px Inter, sans-serif', on ? (dark ? '#151320' : '#efebe2') : (dark ? '#ece8f4' : '#1f1d1a'), 'center'); };
const APPS = {};
APPS.beats = {
  draw(c) { c.fillStyle = '#16151d'; c.fillRect(WX, BY + 1, WW, BH - 1);
    // the bar: play, the tempo, the presets
    c.fillStyle = BT.play ? '#f07a5a' : 'rgba(255,255,255,.1)'; ell(c, WX + 32, BY + 26, 16, 16); c.fill(); c.fillStyle = '#ece8f4';
    if (BT.play) c.fillRect(WX + 26, BY + 20, 12, 12); else { c.beginPath(); c.moveTo(WX + 27, BY + 18); c.lineTo(WX + 40, BY + 26); c.lineTo(WX + 27, BY + 34); c.fill(); }
    txt(c, 'BPM', WX + 60, BY + 26, '600 10px Inter, sans-serif', 'rgba(236,232,244,.55)'); txt(c, String(BT.bpm), WX + 88, BY + 26, '600 17px Inter, sans-serif', '#ece8f4');
    btn(c, WX + 126, BY + 13, 26, 26, '-', false); btn(c, WX + 156, BY + 13, 26, 26, '+', false);
    PRE.forEach((p, i) => btn(c, WX + 214 + i * 96, BY + 13, 88, 26, `${i + 1}  ${p.n}`, BT.pre === i));
    // the rows
    const { top, rh, x0, sw } = BTL;
    for (let r = 0; r < 8; r++) { const y = top + r * rh, [nm, col] = ROWS[r]; c.fillStyle = col; rr(c, WX + 14, y + 8, 6, rh - 16, 3); c.fill(); txt(c, nm, WX + 28, y + rh / 2, '500 12px Inter, sans-serif', BT.fl[r] > 0.05 ? '#fff' : 'rgba(236,232,244,.8)');
      for (let j = 0; j < 16; j++) { const x = x0 + j * sw, on = BT.grid[r][j]; c.fillStyle = on ? col : ((j >> 2) & 1 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.11)');
        rr(c, x + 2, y + 5, sw - 6, rh - 10, 4); c.fill(); if (on && BT.step === j && BT.play) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); } } }
    if (BT.play && BT.step >= 0) { const x = x0 + BT.step * sw; c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x, top, sw - 2, rh * 8); c.fillStyle = '#ece8f4'; c.beginPath(); c.moveTo(x + sw / 2 - 6, top - 9); c.lineTo(x + sw / 2 + 4, top - 9); c.lineTo(x + sw / 2 - 1, top - 3); c.fill(); }
    { const [r, j] = BT.cur, x = x0 + j * sw, y = top + r * rh; c.strokeStyle = '#ffffff'; c.lineWidth = 2; rr(c, x + 0.5, y + 3, sw - 3, rh - 6, 5); c.stroke(); c.lineWidth = 1; } },
  key(e) { const k = e.code, [r, j] = BT.cur;
    if (k === 'ArrowUp') BT.cur[0] = (r + 7) % 8; else if (k === 'ArrowDown') BT.cur[0] = (r + 1) % 8; else if (k === 'ArrowLeft') BT.cur[1] = (j + 15) % 16; else if (k === 'ArrowRight') BT.cur[1] = (j + 1) % 16;
    else if (k === 'KeyX' || k === 'Enter') { if (!e.repeat) this.tog(r, j); }
    else if (k === 'Space') { if (!e.repeat) btPlay(!BT.play); }
    else if (k === 'Minus' || k === 'NumpadSubtract') this.tempo(-2); else if (k === 'Equal' || k === 'NumpadAdd') this.tempo(2);
    else if (/^Digit[1-5]$/.test(k)) { if (!e.repeat) preset(+k[5] - 1); } else return; PC.dirty = true; },
  tog(r, j) { BT.grid[r][j] ^= 1; if (BT.grid[r][j] && !BT.play && out()) voice(r, AU.ctx.currentTime + 0.01); BT.pre = -1; PC.dirty = true; },
  tempo(d) { BT.bpm = clamp(BT.bpm + d, 60, 170); PC.dirty = true; },
  click(x, y) { if (Math.hypot(x - WX - 32, y - BY - 26) < 18) { btPlay(!BT.play); return; } if (y > BY + 13 && y < BY + 39) { if (x > WX + 126 && x < WX + 152) return this.tempo(-2); if (x > WX + 156 && x < WX + 182) return this.tempo(2); const i = Math.floor((x - WX - 214) / 96); if (i >= 0 && i < PRE.length && x - WX - 214 - i * 96 < 88) preset(i); return; }
    const { top, rh, x0, sw } = BTL, r = Math.floor((y - top) / rh), j = Math.floor((x - x0) / sw); if (r >= 0 && r < 8 && j >= 0 && j < 16) { BT.cur = [r, j]; this.tog(r, j); } },
  hint: () => 'arrows move · x pad · space play · - + tempo · 1-5 presets · c close' };

// ---------------------------------------------------------------- Sheets (Emily's): A-H, typing, formulas
const COLS = 'ABCDEFGH', NROW = 30;
const mk = rows => { const o = {}; rows.forEach((r, i) => r.forEach((v, j) => { if (v !== '' && v !== null && v !== undefined) o[COLS[j] + (i + 1)] = String(v); })); return o; };
export const SH = { si: 0, r: 0, c: 0, edit: null, top: 0, lastClick: 0, books: [
  { name: 'Treat budget', cells: mk([['Item', 'Price', 'Qty', 'Total'], ['Peanut butter bones', 6.5, 2, '=B2*C2'], ['Sweet potato chews', 9, 1, '=B3*C3'], ["Makko's YUM! cookies", 7.25, 3, '=B4*C4'], ['Duck jerky', 11, 1, '=B5*C5'], ['Squeaky hedgehog', 8, 1, '=B6*C6'], [],
    ['Total', '', '=SUM(C2:C6)', '=SUM(D2:D6)'], ['Budget', '', '', 60], ['Left', '', '', '=D9-D8']]) },
  { name: 'Walk log', cells: mk([['Day', 'Where', 'Minutes', 'Squirrels', 'Treats'], ['Mon', 'Old Port', 40, 3, 2], ['Tue', 'Lachine Canal', 55, 6, 3], ['Wed', 'Mount Royal', 70, 11, 4], ['Thu', 'Old Port', 35, 2, 1], ['Fri', 'Parc La Fontaine', 60, 8, 3],
    ['Sat', 'Jean-Talon market', 45, 1, 5], ['Sun', 'The couch', 5, 0, 6], [], ['Total', '', '=SUM(C2:C8)', '=SUM(D2:D8)', '=SUM(E2:E8)'], ['Average', '', '=AVERAGE(C2:C8)', '=AVERAGE(D2:D8)', '=AVERAGE(E2:E8)']]) },
  { name: 'Sheet 3', cells: {} }] };
const ref = (r, c) => COLS[c] + (r + 1);
function rangeRefs(a, b) { const m1 = /^([A-H])(\d+)$/.exec(a), m2 = /^([A-H])(\d+)$/.exec(b); if (!m1 || !m2) throw 0; const c0 = COLS.indexOf(m1[1]), c1 = COLS.indexOf(m2[1]), r0 = +m1[2], r1 = +m2[2], L = [];
  for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) L.push(COLS[c] + r); return L; }
function cellVal(B, rf, seen) { const raw = B.cells[rf]; if (raw === undefined || raw === '') return null; if (raw[0] !== '=') { const n = Number(raw); return raw.trim() !== '' && isFinite(n) ? n : raw; }
  if (seen.has(rf)) return '#LOOP'; seen.add(rf); let v; try { v = formula(raw.slice(1), B, seen); } catch (e) { v = '#ERR'; } seen.delete(rf); return typeof v === 'number' ? (isFinite(v) ? v : '#DIV/0') : v; }
function formula(src, B, seen) { const T = []; const re = /\s*(\d+\.?\d*|\.\d+|[A-Za-z]+\d+:[A-Za-z]+\d+|[A-Za-z]+\d*|[-+*/^(),])/y; let m; re.lastIndex = 0;
  while (re.lastIndex < src.length && (m = re.exec(src))) T.push(m[1].toUpperCase()); if (re.lastIndex < src.trimEnd().length) throw 0; let i = 0;
  const num = v => { if (typeof v === 'string' && v[0] === '#') throw v; return typeof v === 'number' ? v : 0; };
  const list = () => { const L = []; if (T[i] === ')') return L; for (;;) { const t = T[i]; if (/^[A-H]\d+:[A-H]\d+$/.test(t)) { i++; for (const r of rangeRefs(...t.split(':'))) { const v = cellVal(B, r, seen); if (typeof v === 'string' && v[0] === '#') throw v; if (typeof v === 'number') L.push(v); } } else L.push(expr()); if (T[i] === ',') { i++; continue; } return L; } };
  const prim = () => { const t = T[i++]; if (t === undefined) throw 0; if (t === '(') { const v = expr(); if (T[i++] !== ')') throw 0; return v; } if (t === '-') return -prim(); if (t === '+') return prim();
    if (/^[\d.]/.test(t)) return +t; if (/^[A-H]\d+$/.test(t)) return num(cellVal(B, t, seen));
    if (/^[A-Z]+$/.test(t) && T[i] === '(') { i++; const L = list(); if (T[i++] !== ')') throw 0; const s = L.reduce((a, b) => a + b, 0);
      if (t === 'SUM') return s; if (t === 'AVERAGE' || t === 'AVG') return L.length ? s / L.length : 0; if (t === 'MIN') return L.length ? Math.min(...L) : 0; if (t === 'MAX') return L.length ? Math.max(...L) : 0; if (t === 'COUNT') return L.length; throw 0; }
    throw 0; };
  const pow = () => { let v = prim(); while (T[i] === '^') { i++; v = Math.pow(v, prim()); } return v; };
  const term = () => { let v = pow(); while (T[i] === '*' || T[i] === '/') { const o = T[i++], w = pow(); v = o === '*' ? v * w : v / w; } return v; };
  function expr() { let v = term(); while (T[i] === '+' || T[i] === '-') { const o = T[i++], w = term(); v = o === '+' ? v + w : v - w; } return v; }
  const v = expr(); if (i < T.length) throw 0; return v; }
const fmtN = v => { const r = Math.round(v * 100) / 100; return Math.abs(r) >= 10000 ? r.toLocaleString('en-US') : String(r); };
const shown = (B, rf) => { const v = cellVal(B, rf, new Set()); return v === null ? '' : typeof v === 'number' ? fmtN(v) : v; };
const SHL = { fy: BY + 6, gy: BY + 42, rh: 24, hw: 40, ty: WY + WH - 28 }, CW = [168, 81, 81, 81, 81, 81, 81, 80], cxs = j => { let x = WX + 8 + SHL.hw; for (let q = 0; q < j; q++) x += CW[q]; return x; };/* the formula bar, the grid's top, a row, the row numbers, a column, the tabs */
const SHROWS = Math.floor((SHL.ty - SHL.gy - SHL.rh) / SHL.rh);
function shMove(dr, dc) { SH.r = clamp(SH.r + dr, 0, NROW - 1); SH.c = clamp(SH.c + dc, 0, 7); if (SH.r < SH.top) SH.top = SH.r; if (SH.r >= SH.top + SHROWS) SH.top = SH.r - SHROWS + 1; }
function shCommit() { if (SH.edit === null) return; const B = SH.books[SH.si], rf = ref(SH.r, SH.c); if (SH.edit === '') delete B.cells[rf]; else B.cells[rf] = SH.edit; SH.edit = null; }
APPS.sheets = {
  draw(c) { const B = SH.books[SH.si], { fy, gy, rh, hw, ty } = SHL, x0 = WX + 8, cur = ref(SH.r, SH.c);
    c.fillStyle = '#fbfaf7'; c.fillRect(WX, BY + 1, WW, BH - 1);
    // the formula bar
    c.fillStyle = '#fff'; c.strokeStyle = '#d6d2c8'; rr(c, x0, fy, 64, 26, 3); c.fill(); c.stroke(); txt(c, cur, x0 + 32, fy + 13.5, '600 12px Inter, sans-serif', '#1f1d1a', 'center');
    txt(c, 'fx', x0 + 80, fy + 13.5, 'italic 400 14px Literata, Georgia, serif', '#8e887d'); c.fillStyle = '#fff'; rr(c, x0 + 100, fy, WW - 124, 26, 3); c.fill(); c.stroke();
    const raw = SH.edit !== null ? SH.edit : (B.cells[cur] || ''); c.save(); c.beginPath(); c.rect(x0 + 104, fy, WW - 132, 26); c.clip(); txt(c, raw, x0 + 110, fy + 13.5, '400 13px Inter, sans-serif', '#1f1d1a');
    if (SH.edit !== null && (performance.now() / 530 | 0) % 2 === 0) { const w = c.measureText(raw).width; c.fillStyle = '#1f8f55'; c.fillRect(x0 + 111 + w, fy + 6, 1.5, 15); } c.restore();
    // the column letters and the row numbers
    c.fillStyle = '#efece5'; c.fillRect(x0, gy, hw + 734, rh); for (let j = 0; j < 8; j++) txt(c, COLS[j], cxs(j) + CW[j] / 2, gy + rh / 2 + 0.5, (j === SH.c ? '700' : '500') + ' 11px Inter, sans-serif', j === SH.c ? '#1f8f55' : '#6a655c', 'center');
    for (let i = 0; i < SHROWS; i++) { const r = SH.top + i, y = gy + rh + i * rh; c.fillStyle = '#efece5'; c.fillRect(x0, y, hw, rh); txt(c, String(r + 1), x0 + hw / 2, y + rh / 2 + 0.5, (r === SH.r ? '700' : '500') + ' 11px Inter, sans-serif', r === SH.r ? '#1f8f55' : '#6a655c', 'center');
      if (r === 0) { c.fillStyle = '#e9f3ec'; c.fillRect(x0 + hw, y, 734, rh); } }
    c.strokeStyle = '#dedad1'; c.lineWidth = 1; c.beginPath(); for (let j = 0; j <= 8; j++) { const x = Math.round(cxs(j)) + 0.5; c.moveTo(x, gy); c.lineTo(x, gy + rh * (SHROWS + 1)); } for (let i = 0; i <= SHROWS + 1; i++) { const y = gy + i * rh + 0.5; c.moveTo(x0, y); c.lineTo(x0 + hw + 734, y); } c.stroke();
    // the cells: numbers to the right, words to the left and over empty neighbours; the first row bold
    for (let i = 0; i < SHROWS; i++) { const r = SH.top + i, y = gy + rh + i * rh;
      for (let j = 0; j < 8; j++) { const rf = ref(r, j); if (SH.edit !== null && rf === cur) continue; const s = shown(B, rf); if (!s) continue; const v = cellVal(B, rf, new Set()), isN = typeof v === 'number';
        let w = CW[j]; if (!isN) for (let k = j + 1; k < 8 && !B.cells[ref(r, k)] && !(SH.edit !== null && ref(r, k) === cur); k++) w += CW[k];
        c.save(); c.beginPath(); c.rect(cxs(j) + 1, y + 1, w - 2, rh - 2); c.clip(); txt(c, s, isN ? cxs(j) + CW[j] - 6 : cxs(j) + 6, y + rh / 2 + 0.5, (r === 0 ? '700' : '400') + ' 12.5px Inter, sans-serif', String(s)[0] === '#' ? '#b03a2e' : '#1f1d1a', isN ? 'right' : 'left'); c.restore(); } }
    // the chosen cell
    if (SH.r >= SH.top && SH.r < SH.top + SHROWS) { const x = cxs(SH.c), cw = CW[SH.c], y = gy + rh + (SH.r - SH.top) * rh; if (SH.edit !== null) { c.fillStyle = '#fff'; c.fillRect(x, y, Math.max(cw, (c.font = '400 12.5px Inter, sans-serif', c.measureText(SH.edit).width + 14)), rh); c.save(); c.beginPath(); c.rect(x, y, WX + WW - x - 8, rh); c.clip(); txt(c, SH.edit, x + 6, y + rh / 2 + 0.5, '400 12.5px Inter, sans-serif', '#1f1d1a'); c.restore(); }
      c.strokeStyle = '#1f8f55'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, SH.edit !== null ? Math.max(cw, c.measureText(SH.edit).width + 14) - 2 : cw - 2, rh - 2); c.fillStyle = '#1f8f55'; c.fillRect(x + cw - 4, y + rh - 4, 6, 6); c.lineWidth = 1; }
    // the tabs
    c.fillStyle = '#efece5'; c.fillRect(WX, ty, WW, WY + WH - ty); c.fillStyle = 'rgba(31,29,26,.14)'; c.fillRect(WX, ty, WW, 1); let tx = WX + 12;
    SH.books.forEach((b, i) => { c.font = '500 12px Inter, sans-serif'; const w = c.measureText(b.name).width + 26; if (i === SH.si) { c.fillStyle = '#fbfaf7'; c.fillRect(tx, ty, w, 24); c.fillStyle = '#1f8f55'; c.fillRect(tx, ty + 22, w, 2); }
      txt(c, b.name, tx + w / 2, ty + 13, '500 12px Inter, sans-serif', i === SH.si ? '#1f8f55' : '#5f5a52', 'center'); b._x = [tx, tx + w]; tx += w + 4; }); },
  key(e) { const k = e.code, B = SH.books[SH.si];
    if (SH.edit !== null) { if (k === 'Enter' || k === 'NumpadEnter') { shCommit(); shMove(1, 0); } else if (k === 'Tab') { shCommit(); shMove(0, e.shiftKey ? -1 : 1); } else if (k === 'ArrowUp' || k === 'ArrowDown') { shCommit(); shMove(k === 'ArrowUp' ? -1 : 1, 0); }
      else if ((k === 'ArrowLeft' || k === 'ArrowRight') && SH.edit[0] !== '=') { shCommit(); shMove(0, k === 'ArrowLeft' ? -1 : 1); } else if (k === 'Backspace') SH.edit = SH.edit.slice(0, -1); else if (e.key && e.key.length === 1 && SH.edit.length < 120) SH.edit += e.key; PC.dirty = true; return; }
    if (k === 'ArrowUp') shMove(-1, 0); else if (k === 'ArrowDown') shMove(1, 0); else if (k === 'ArrowLeft') shMove(0, -1); else if (k === 'ArrowRight') shMove(0, 1); else if (k === 'Tab') shMove(0, e.shiftKey ? -1 : 1);
    else if (k === 'Enter' || k === 'NumpadEnter' || k === 'F2') SH.edit = B.cells[ref(SH.r, SH.c)] || ''; else if (k === 'Backspace' || k === 'Delete') delete B.cells[ref(SH.r, SH.c)];
    else if (k === 'PageDown' || k === 'PageUp') { SH.si = (SH.si + (k === 'PageDown' ? 1 : 2)) % 3; } else if (e.key && e.key.length === 1 && !e.altKey) SH.edit = e.key; PC.dirty = true; },
  click(x, y) { const { gy, rh, hw, ty } = SHL, x0 = WX + 8; if (y > ty) { SH.books.forEach((b, i) => { if (b._x && x > b._x[0] && x < b._x[1]) { shCommit(); SH.si = i; } }); return; }
    let j = -1; for (let q = 0; q < 8; q++) if (x >= cxs(q) && x < cxs(q) + CW[q]) j = q; const i = Math.floor((y - gy - rh) / rh); if (j < 0 || j > 7 || i < 0 || i >= SHROWS) return; const r = SH.top + i, now = performance.now();
    if (r === SH.r && j === SH.c && SH.edit === null && now - SH.lastClick < 450) SH.edit = SH.books[SH.si].cells[ref(r, j)] || ''; else { shCommit(); SH.r = r; SH.c = j; } SH.lastClick = now; },
  wheel(dy) { SH.top = clamp(SH.top + Math.sign(dy) * 2, 0, NROW - SHROWS); },
  hint: () => SH.edit !== null ? 'type · enter done · arrows next cell' : 'arrows move · type to fill · = for a sum · page up page down sheet · c close' };

// ---------------------------------------------------------------- Zoomies (Emily's): opening it, the paw slips onto Nadia, and she picks up
const LINES = {/* the hour's lines (she's surprised, sees the dog, jokes about the random invite); {t}: the time said out loud */
  late: [["Hello? It's {t}. In the morning.", 'I thought something was wrong. I have one shoe on.', 'And it is... a dog. Hi, dog.', 'A surprise call at {t}, from a dog. Sure. Why not.'],
    ['Mm. Who is this. What time is it.', 'Oh, it is the dog. Hello, small one.', 'You randomly invited me to a call at {t}?', 'Okay. One minute. Then I am going back to sleep.'],
    ["Hi? Emily? Your face is very furry tonight.", "Wait. That's not Emily. That's the dog.", 'Nobody calls me at this hour. What a surprise.', 'Next time just send a text. Or a bark.']],
  dawn: [["Good morning? It's {t}. The birds aren't even up.", "Oh. It's the dog. Of course it's the dog.", 'I love a surprise call. Not before coffee.', 'Did you just invite me to a meeting? What is on the agenda, breakfast?'],
    ["Hey! I'm up, I'm up. Sort of.", 'Who is this little face? Is that the dog?', 'This is the earliest anyone has ever randomly invited me to anything.', 'You get one minute. Then I need toast.'],
    ['Hello from my kitchen at {t}. What a surprise.', 'Hi, dog. Did you press every button again?', "You're the only one who would call me this early. And you can't even talk."]],
  morning: [["Oh! Hi! I wasn't expecting a call this morning.", "Is that... a dog? On Emily's computer?", 'Did you just randomly invite me to a video call? Bold.', "I respect it. I'm making eggs. You can watch."],
    ["Morning! Hang on, my camera's crooked.", 'Hello? Oh. A dog called me. What a surprise.', 'Emily, if you can hear me, your dog is booking meetings.', "It's fine. My half past nine got cancelled anyway."],
    ['Hey you! What a nice surprise. Wait.', "That's a nose. A big wet nose, right on the camera.", 'Did the dog call me? Out of everyone in that phone?', "I'm honoured. Truly. Hi, sweet pea."]],
  lunch: [["Hi! You caught me mid sandwich.", 'Is that the dog? Are you here for the sandwich?', "You can't just invite me to a random lunch call. Okay, you can.", 'No, you cannot have any. Not through the screen.'],
    ['Oh, a surprise lunch date! Who is it?', "It's the dog. My lunch date is the dog.", "Best random invite I've had all week, honestly.", 'Tell Emily I said hi. And to lock her computer.'],
    ["Hello? I'm on my break. What's up?", 'Oh! A dog. Hello! What a surprise.', "Did you call me on purpose? You look like you didn't.", 'Lunch with a dog beats lunch with my boss.']],
  afternoon: [["Hi! I'm at work, I have like two minutes.", 'Wait. Is the dog calling me?', 'A random invite in the middle of the day. Everyone saw it pop up.', 'My boss is right there. Hi, dog. Okay, one more minute.'],
    ['Oh! This is a surprise. Is everything okay?', "That's a dog. That is very clearly a dog.", 'I told my whole team I had an urgent call. It is a dog.', 'Worth it. Look at those ears.'],
    ["Hey! I'm in the middle of a spreadsheet. Oh, it's you.", 'Hi, dog! Did you sit on the keyboard?', 'Randomly inviting people to calls. Very office of you.', "You'd make a great manager."]],
  evening: [['Hey! What a nice surprise. I was just making dinner.', "Oh, it's the dog! Hi, cutie!", "Did you just randomly invite me to a call? I'm in my socks.", "Okay, I'm staying. This is better than my show."],
    ['Hello? Emily? Oh. Hi, dog.', 'A surprise call, on a quiet evening, from a dog.', "I don't even get invites from people. Thank you.", 'Do you want to see my plants? No? Fair.'],
    ['Oh! Hi! I almost didn\'t pick up. Unknown dog.', 'Is that you, little one? You found the call button.', 'Of everyone you could randomly call, you picked me.', "I'm telling everyone about this."]],
  lateeve: [["Hi? It's {t}. Is everything okay?", "Oh, it's a dog. Everything is okay.", "You don't just invite someone to a call at {t}. Unless you're a dog, I guess.", 'I was about to sleep. Now I am wide awake. Thanks.'],
    ["Hello? I'm in bed. What a surprise.", 'Hi, dog. Are you up late too?', 'A random late night call from a dog. Going in my diary.', 'Okay, a little longer. Then we both go to bed.']] };
const BARK = ['Did you just bark at me?', 'Woof to you too.', 'Okay, that was loud. Hi.', "I don't speak dog. But I agree.", "Is that a yes? I'll take it as a yes.", 'Bless you. Was that a sneeze?'], BARK_N = ['Shh! My neighbours are asleep!', 'Shh! Inside voice! It is the middle of the night!'];
const IDLE = ['So... what do we do now?', 'I can see your whole room. Nice plants.', 'Are you going to hang up, or should I?', "I'm not hanging up first.", 'You have a very serious face for a dog.', 'Is someone going to come get you?'];
const bucket = h => h < 5 ? 'late' : h < 8 ? 'dawn' : h < 12 ? 'morning' : h < 14 ? 'lunch' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'lateeve';
export const ZM = { ph: 'list', t: 0, slip: false, b: 'evening', q: [], line: null, lt: 0, typed: 0, last: {}, lastB: -1, lastI: -1, barkT: 0, surpT: 0, ringN: 0, callT: 0, idleT: 0, blinkT: 2, blink: 0, mouth: 0, sleepy: 0, babT: 0, paw: [0, 0], ripple: -1 };
const pick = (A, not) => { if (A.length < 2) return 0; let i; do i = (Math.random() * A.length) | 0; while (i === not); return i; };
function zmStart() { Object.assign(ZM, { ph: 'list', t: 0, slip: true, q: [], line: null, barkT: 0, surpT: 0, ringN: 0, callT: 0, ripple: -1 }); ZM.b = bucket(hourNow()); }
function zmConnect() { ZM.ph = 'call'; ZM.callT = 0; ZM.idleT = 9; ZM.sleepy = ZM.b === 'late' ? 6 : ZM.b === 'lateeve' || ZM.b === 'dawn' ? 2.5 : 0;
  const V = LINES[ZM.b], vi = pick(V, ZM.last[ZM.b] ?? -1); ZM.last[ZM.b] = vi; const t = spoken(); ZM.q = V[vi].map(s => s.replaceAll('{t}', t)); ZM.lt = -1.1; ZM.surpT = 1.2; tone(660, 0.12, 0.03, 'sine'); tone(990, 0.16, 0.03, 'sine', 0.1); }
function zmSay(s, front) { if (front) ZM.q.unshift(s); else ZM.q.push(s); }
function zmBark() { if (ZM.ph !== 'call' || ZM.barkT > 0.4) return; ZM.barkT = 1; dog.happyT = Math.max(dog.happyT || 0, 1.5); if (!recPlay('bark', { vol: 0.5 })) { tone(700, 0.09, 0.05, 'square', 0, 420); tone(760, 0.1, 0.05, 'square', 0.14, 440); }
  const night = ZM.b === 'late' || ZM.b === 'lateeve', A = night && Math.random() < 0.6 ? BARK_N : BARK, i = pick(A, A === BARK ? ZM.lastB : -1); if (A === BARK) ZM.lastB = i; ZM.surpT = 0.9; zmSay(A[i], true); }
function zmHang(P) { const s = Math.floor(ZM.callT), had = ZM.ph === 'call'; ZM.ph = 'list'; ZM.slip = false; ZM.q = []; ZM.line = null; tone(520, 0.14, 0.03, 'sine'); tone(390, 0.18, 0.03, 'sine', 0.12); if (P) { P.win = null; PC.toast = had ? `Call ended  ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Call cancelled'; PC.toastT = 2.4; } }
function zmTick(dt) { ZM.t += dt; ZM.barkT = Math.max(0, ZM.barkT - dt); ZM.surpT = Math.max(0, ZM.surpT - dt); ZM.sleepy = Math.max(0, ZM.sleepy - dt);
  if (ZM.ph === 'list' && ZM.slip) {/* the paw: drifting to the corner, a slip, a click on Nadia's call */
    const t = ZM.t, A = [WX + 600, BY + 380], B = [WX + 690, BY + 40], C = [WX + 712, BY + 74]; let p;
    if (t < 1.1) { const e = t / 1.1, s = e * e * (3 - 2 * e); p = [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s + Math.sin(e * PI) * 30]; }
    else if (t < 1.35) { const e = (t - 1.1) / 0.25; p = [B[0] + (C[0] - B[0]) * e * e, B[1] + (C[1] - B[1]) * e * e]; } else p = C;
    ZM.paw = p; if (t > 1.38 && ZM.ripple < 0) { ZM.ripple = 0; click(); } if (ZM.ripple >= 0) ZM.ripple += dt; if (t > 1.9) { ZM.ph = 'ring'; ZM.t = 0; ZM.slip = false; } }
  else if (ZM.ph === 'ring') { if (ZM.t > ZM.ringN * 1.6 + 0.15) { ZM.ringN++; tone(880, 0.22, 0.03, 'sine'); tone(660, 0.3, 0.03, 'sine', 0.24); } if (ZM.t > 4.4) zmConnect(); }
  else if (ZM.ph === 'call') { ZM.callT += dt;
    if ((ZM.blinkT -= dt) < 0) { ZM.blink = 0.14; ZM.blinkT = 2.4 + Math.random() * 3; } ZM.blink = Math.max(0, ZM.blink - dt);
    if (ZM.line) { const n = ZM.line.length; if (ZM.typed < n) { ZM.typed = Math.min(n, ZM.typed + dt * 34); if ((ZM.babT -= dt) < 0) { ZM.babT = 0.075 + Math.random() * 0.03; tone(260 + Math.random() * 170, 0.05, 0.011, 'triangle'); } }
      else if ((ZM.lt += dt) > 1.1 + n * 0.024) { ZM.line = null; ZM.lt = 0; } }
    else { ZM.lt += dt; if (ZM.q.length && ZM.lt > 0.35) { ZM.line = ZM.q.shift(); ZM.typed = 0; ZM.lt = 0; } else if (!ZM.q.length && (ZM.idleT -= dt) < 0) { ZM.idleT = 8 + Math.random() * 4; const i = pick(IDLE, ZM.lastI); ZM.lastI = i; zmSay(IDLE[i]); } }
    const talking = ZM.line && ZM.typed < ZM.line.length; ZM.mouth = talking ? 0.35 + 0.65 * Math.abs(Math.sin(ZM.callT * 17) * Math.sin(ZM.callT * 6.3)) : damp(ZM.mouth, 0, 14, dt); } }
function drawPaw(c) { const [x, y] = ZM.paw; if (ZM.ripple >= 0 && ZM.ripple < 0.5) { c.strokeStyle = `rgba(242,169,59,${1 - ZM.ripple * 2})`; c.lineWidth = 3; ell(c, x, y, 8 + ZM.ripple * 60, 8 + ZM.ripple * 60); c.stroke(); c.lineWidth = 1; }
  if (ZM.t > 1.1 && ZM.t < 1.4) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 8 - i * 7, y - 30 - i * 4); c.lineTo(x - 24 - i * 7, y - 60 - i * 4); c.stroke(); } c.lineWidth = 1; }
  c.save(); c.translate(x, y); c.rotate(-0.35 + (ZM.t > 1.1 && ZM.t < 1.4 ? 0.5 : 0)); c.fillStyle = '#f7efe4'; c.strokeStyle = '#1d1a1a'; c.lineWidth = 2; ell(c, 0, 8, 13, 11); c.fill(); c.stroke();
  for (const [dx, dy] of [[-12, -6], [-4, -12], [5, -12], [13, -6]]) { ell(c, dx, dy, 5, 6); c.fill(); c.stroke(); } c.restore(); c.lineWidth = 1; }
// the people: Nadia, flat with an ink line and one soft shade (the town's 2D people's way), in her own room at that hour
const ROOM = { late: 'bed', lateeve: 'bed', dawn: 'dawn', morning: 'kitchen', lunch: 'kitchen', afternoon: 'office', evening: 'living' };
const FIT = { late: ['#c8a6d8', '#b08cc0'], lateeve: ['#c8a6d8', '#b08cc0'], dawn: ['#9cc0d8', '#86a8c0'], morning: ['#e8c050', '#d0a838'], lunch: ['#e06a5a', '#c85648'], afternoon: ['#5aa8a0', '#468c86'], evening: ['#c0705a', '#a85c48'] };
const INK = '#221d1c', SKN = '#b97a58', SKN2 = '#a3684a', HAIR = '#2a1a14';
function room(c, x, y, w, h, b, t) { const k = ROOM[b]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const u = h / 380, g = (a, bb) => { const G = c.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, a); G.addColorStop(1, bb); return G; };
  if (k === 'bed') { c.fillStyle = g('#2c2848', '#1c1a30'); c.fillRect(x, y, w, h); c.fillStyle = '#141228'; rr(c, x + w * 0.66, y + h * 0.12, w * 0.2, h * 0.32, 4); c.fill(); c.fillStyle = '#e8e4c8'; ell(c, x + w * 0.79, y + h * 0.2, 11 * u, 11 * u); c.fill();
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(240,240,220,.8)'; c.fillRect(x + w * (0.68 + ((i * 37) % 17) / 100), y + h * (0.15 + ((i * 53) % 23) / 100), 2, 2); }
    c.fillStyle = '#4a3a5a'; rr(c, x + w * 0.08, y + h * 0.58, w * 0.84, h * 0.6, 18 * u); c.fill(); const G = c.createRadialGradient(x + w * 0.14, y + h * 0.42, 4, x + w * 0.14, y + h * 0.42, h * 0.55); G.addColorStop(0, 'rgba(255,200,120,.55)'); G.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = G; c.fillRect(x, y, w, h);
    c.fillStyle = '#e8b870'; c.beginPath(); c.moveTo(x + w * 0.1, y + h * 0.36); c.lineTo(x + w * 0.18, y + h * 0.36); c.lineTo(x + w * 0.2, y + h * 0.48); c.lineTo(x + w * 0.08, y + h * 0.48); c.fill(); c.fillStyle = '#3a2a2a'; c.fillRect(x + w * 0.135, y + h * 0.48, 4 * u, h * 0.14); }
  else if (k === 'dawn') { c.fillStyle = g('#ead8d0', '#d8c2bc'); c.fillRect(x, y, w, h); const G = c.createLinearGradient(0, y + h * 0.1, 0, y + h * 0.55); G.addColorStop(0, '#9aa8d8'); G.addColorStop(0.6, '#f7b49a'); G.addColorStop(1, '#f9e0a8'); c.fillStyle = G; c.fillRect(x + w * 0.6, y + h * 0.1, w * 0.28, h * 0.45);
    c.fillStyle = '#fff1c8'; ell(c, x + w * 0.74, y + h * 0.52, 22 * u, 22 * u); c.fill(); c.fillStyle = '#c9a0b8'; c.fillRect(x + w * 0.56, y + h * 0.06, w * 0.06, h * 0.56); c.fillRect(x + w * 0.86, y + h * 0.06, w * 0.06, h * 0.56); c.fillStyle = '#8a6a5a'; c.fillRect(x + w * 0.55, y + h * 0.05, w * 0.38, 5 * u); }
  else if (k === 'kitchen') { c.fillStyle = g('#f4e8c8', '#e8d8b0'); c.fillRect(x, y, w, h); c.fillStyle = '#9cc3b5'; c.fillRect(x, y, w * 0.42, h * 0.3); c.fillStyle = '#86ad9f'; for (let i = 0; i < 3; i++) c.fillRect(x + w * (0.14 * i + 0.13), y + h * 0.2, 3 * u, 18 * u);
    c.fillStyle = '#fffaf0'; for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) { c.fillRect(x + i * 26 * u, y + h * 0.36 + j * 20 * u, 24 * u, 18 * u); } c.fillStyle = '#a8d8f0'; c.fillRect(x + w * 0.64, y + h * 0.06, w * 0.26, h * 0.26); c.fillStyle = '#fff3b0'; ell(c, x + w * (b === 'lunch' ? 0.77 : 0.7), y + h * (b === 'lunch' ? 0.1 : 0.2), 14 * u, 14 * u); c.fill();
    c.strokeStyle = '#8a7a5a'; c.lineWidth = 3 * u; c.strokeRect(x + w * 0.64, y + h * 0.06, w * 0.26, h * 0.26); c.lineWidth = 1; c.fillStyle = '#d06048'; rr(c, x + w * 0.82, y + h * 0.5, 40 * u, 34 * u, 8 * u); c.fill(); }
  else if (k === 'office') { c.fillStyle = g('#d4dce2', '#c0c8ce'); c.fillRect(x, y, w, h); c.fillStyle = '#fbfbf8'; c.fillRect(x + w * 0.06, y + h * 0.1, w * 0.32, h * 0.34); c.strokeStyle = '#9aa2a8'; c.lineWidth = 3 * u; c.strokeRect(x + w * 0.06, y + h * 0.1, w * 0.32, h * 0.34);
    for (const [col, yy] of [['#3a7ad8', 0.18], ['#d84a3a', 0.26], ['#3a9a5a', 0.34]]) { c.strokeStyle = col; c.lineWidth = 2.5 * u; c.beginPath(); for (let i = 0; i < 12; i++) c.lineTo(x + w * (0.08 + i * 0.022), y + h * yy + Math.sin(i * 1.7 + yy * 9) * 5 * u); c.stroke(); }
    c.fillStyle = '#8a6a4a'; c.fillRect(x + w * 0.7, y + h * 0.3, w * 0.24, 5 * u); for (let i = 0; i < 6; i++) { c.fillStyle = ['#d84a3a', '#3a7ad8', '#e8c050', '#3a9a5a', '#6a5aa8', '#d88a3a'][i]; c.fillRect(x + w * (0.71 + i * 0.035), y + h * 0.3 - 40 * u, w * 0.028, 40 * u); } c.fillStyle = '#4a8a4a'; ell(c, x + w * 0.9, y + h * 0.55, 30 * u, 40 * u); c.fill(); c.lineWidth = 1; }
  else { c.fillStyle = g('#eab48c', '#d89a74'); c.fillRect(x, y, w, h); c.fillStyle = '#5a4a3a'; c.fillRect(x + w * 0.66, y + h * 0.1, w * 0.2, h * 0.28); c.fillStyle = '#8ab0c8'; c.fillRect(x + w * 0.675, y + h * 0.125, w * 0.17, h * 0.23); c.fillStyle = '#e8c070'; ell(c, x + w * 0.76, y + h * 0.3, 18 * u, 10 * u); c.fill();
    const G = c.createRadialGradient(x + w * 0.12, y + h * 0.3, 4, x + w * 0.12, y + h * 0.3, h * 0.6); G.addColorStop(0, 'rgba(255,220,150,.6)'); G.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = G; c.fillRect(x, y, w, h); c.fillStyle = '#f0d8a8'; ell(c, x + w * 0.12, y + h * 0.26, 26 * u, 18 * u); c.fill(); c.fillStyle = '#3a2a2a'; c.fillRect(x + w * 0.12 - 2 * u, y + h * 0.3, 4 * u, h * 0.7);
    c.fillStyle = '#5a6a8a'; rr(c, x + w * 0.04, y + h * 0.7, w * 0.92, h * 0.5, 30 * u); c.fill(); }
  c.restore(); }
function nadia(c, x, y, w, h, b, t) { const u = h / 380, cx = x + w * 0.5, base = y + h, bob = Math.sin(t * 1.4) * 2.2 * u, sur = ZM.surpT > 0 ? Math.sin(Math.min(1, ZM.surpT) * PI) : 0, tilt = Math.sin(t * 0.7) * 0.035 + (ZM.barkT > 0.3 ? -0.08 * ZM.barkT : 0);
  const [top, top2] = FIT[b]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 3 * u;
  const hy = base - 250 * u + bob - sur * 6 * u, nb = b === 'late' || b === 'lateeve' || b === 'dawn';
  c.save(); c.translate(cx, hy); c.rotate(tilt); c.fillStyle = HAIR; ell(c, 0, 16 * u, 86 * u, 92 * u); c.fill(); c.stroke(); if (nb) { ell(c, 0, -94 * u, 30 * u, 28 * u); c.fill(); c.stroke(); } c.restore();
  c.fillStyle = SKN; c.fillRect(cx - 22 * u, base - 196 * u + bob, 44 * u, 50 * u); c.strokeRect(cx - 22 * u, base - 196 * u + bob, 44 * u, 50 * u);
  // the shoulders, a soft shade down one side, the neckline
  c.beginPath(); c.moveTo(cx - 160 * u, base + 6); c.bezierCurveTo(cx - 160 * u, base - 100 * u, cx - 120 * u, base - 150 * u + bob, cx - 40 * u, base - 154 * u + bob); c.lineTo(cx + 40 * u, base - 154 * u + bob); c.bezierCurveTo(cx + 120 * u, base - 150 * u + bob, cx + 160 * u, base - 100 * u, cx + 160 * u, base + 6); c.closePath(); c.fillStyle = top; c.fill();
  c.save(); c.clip(); c.fillStyle = top2; c.fillRect(cx + 40 * u, base - 160 * u, 140 * u, 170 * u); c.restore(); c.stroke();
  c.fillStyle = SKN; c.beginPath(); c.moveTo(cx - 34 * u, base - 154 * u + bob); c.quadraticCurveTo(cx, base - 112 * u + bob, cx + 34 * u, base - 154 * u + bob); c.closePath(); c.fill(); c.stroke();
  if (b === 'morning' || b === 'evening') { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 6 * u; c.beginPath(); c.moveTo(cx - 70 * u, base); c.lineTo(cx - 52 * u, base - 140 * u + bob); c.moveTo(cx + 70 * u, base); c.lineTo(cx + 52 * u, base - 140 * u + bob); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3 * u; }
  // the head
  c.save(); c.translate(cx, hy); c.rotate(tilt); c.fillStyle = SKN; for (const e of [-1, 1]) { ell(c, e * 64 * u, 8 * u, 11 * u, 16 * u); c.fill(); c.stroke(); } ell(c, 0, 0, 66 * u, 76 * u); c.fill(); c.stroke();
  c.save(); ell(c, 0, 0, 66 * u, 76 * u); c.clip(); c.fillStyle = SKN2; ell(c, 46 * u, 10 * u, 34 * u, 80 * u); c.fill(); c.restore();
  c.fillStyle = 'rgba(230,110,110,.28)'; for (const e of [-1, 1]) { ell(c, e * 38 * u, 30 * u, 11 * u, 8 * u); c.fill(); }
  // the hair over the forehead
  c.fillStyle = HAIR; c.beginPath(); c.moveTo(-70 * u, 14 * u); c.bezierCurveTo(-76 * u, -70 * u, -30 * u, -84 * u, 0, -82 * u); c.bezierCurveTo(40 * u, -84 * u, 80 * u, -60 * u, 70 * u, 14 * u); c.bezierCurveTo(60 * u, -24 * u, 40 * u, -40 * u, 20 * u, -36 * u); c.bezierCurveTo(4 * u, -50 * u, -30 * u, -46 * u, -44 * u, -30 * u); c.bezierCurveTo(-58 * u, -22 * u, -64 * u, -6 * u, -70 * u, 14 * u); c.fill(); c.stroke();
  if (b === 'late') { c.fillStyle = '#9a86c8'; rr(c, -58 * u, -62 * u, 116 * u, 20 * u, 9 * u); c.fill(); c.stroke(); c.strokeStyle = '#efe6ff'; c.lineWidth = 2 * u; for (const e of [-1, 1]) { c.beginPath(); c.arc(e * 24 * u, -54 * u, 8 * u, 0.2, PI - 0.2); c.stroke(); } c.strokeStyle = INK; c.lineWidth = 3 * u; }
  if (b === 'morning') { c.strokeStyle = '#e8c050'; c.lineWidth = 9 * u; c.beginPath(); c.arc(0, 6 * u, 76 * u, -PI * 0.86, -PI * 0.14); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3 * u; }
  // the eyes (sleepy lids at night), the brows, round glasses, the nose, the mouth
  const lid = ZM.sleepy > 0 ? 0.55 : 0, look = Math.sin(t * 0.37) * 2 * u;
  for (const e of [-1, 1]) { const ex = e * 25 * u, ey = 4 * u; if (ZM.blink > 0) { c.beginPath(); c.moveTo(ex - 9 * u, ey); c.lineTo(ex + 9 * u, ey); c.stroke(); }
    else { c.fillStyle = '#fff'; ell(c, ex, ey, 9.5 * u, 11.5 * u + sur * 2 * u); c.fill(); c.fillStyle = INK; ell(c, ex + look, ey + 1.5 * u, 4.8 * u, 5.4 * u); c.fill(); c.fillStyle = '#fff'; ell(c, ex + look + 1.6 * u, ey - 0.6 * u, 1.4 * u, 1.4 * u); c.fill(); if (lid) { c.fillStyle = SKN; c.fillRect(ex - 11 * u, ey - 13 * u, 22 * u, 13 * u * lid * 1.6); } c.beginPath(); ell(c, ex, ey, 9.5 * u, 11.5 * u + sur * 2 * u); c.lineWidth = 2 * u; c.stroke(); c.lineWidth = 3 * u; }
    c.beginPath(); c.moveTo(ex - 11 * u, -18 * u - sur * 9 * u + (lid ? 3 * u : 0)); c.quadraticCurveTo(ex, -24 * u - sur * 10 * u, ex + 11 * u, -18 * u - sur * 9 * u); c.stroke();
    c.strokeStyle = '#3a2a30'; c.lineWidth = 2.4 * u; ell(c, ex, ey + 1 * u, 17 * u, 16 * u); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3 * u; }
  c.strokeStyle = '#3a2a30'; c.lineWidth = 2.4 * u; c.beginPath(); c.moveTo(-8 * u, 2 * u); c.quadraticCurveTo(0, -3 * u, 8 * u, 2 * u); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3 * u;
  c.beginPath(); c.moveTo(-3 * u, 16 * u); c.quadraticCurveTo(-7 * u, 27 * u, 2 * u, 28 * u); c.stroke();
  const m = ZM.mouth; if (m > 0.08 || sur > 0.3) { const o = Math.max(m, sur * 0.8); c.fillStyle = '#7a2a2a'; ell(c, 0, 44 * u + o * 3 * u, 13 * u - o * 2 * u, (2.5 + 10 * o) * u); c.fill(); c.lineWidth = 2.5 * u; c.stroke(); c.lineWidth = 3 * u; }
  else { c.beginPath(); c.moveTo(-13 * u, 41 * u); c.quadraticCurveTo(0, 51 * u, 13 * u, 41 * u); c.stroke(); }
  c.restore();
  // what's in her hands at that hour
  if (b === 'dawn' || b === 'lateeve') { const mx = cx + 112 * u, my = base - 56 * u + bob; c.fillStyle = '#f0ece0'; rr(c, mx - 24 * u, my - 30 * u, 48 * u, 56 * u, 6 * u); c.fill(); c.stroke(); c.beginPath(); c.arc(mx + 26 * u, my - 4 * u, 12 * u, -PI / 2, PI / 2); c.stroke(); c.fillStyle = SKN; ell(c, mx - 26 * u, my + 4 * u, 14 * u, 18 * u); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2 * u; for (let i = 0; i < 2; i++) { c.beginPath(); for (let k = 0; k < 8; k++) c.lineTo(mx - 6 * u + i * 12 * u + Math.sin(t * 2 + k * 0.9 + i) * 3 * u, my - 36 * u - k * 5 * u); c.stroke(); } }
  if (b === 'lunch') { const sx = cx - 118 * u, sy = base - 60 * u + bob; c.fillStyle = '#e8c890'; c.beginPath(); c.moveTo(sx - 36 * u, sy + 20 * u); c.lineTo(sx + 36 * u, sy + 20 * u); c.lineTo(sx, sy - 30 * u); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#7ac860'; c.fillRect(sx - 30 * u, sy + 8 * u, 60 * u, 6 * u); c.fillStyle = SKN; ell(c, sx + 30 * u, sy + 18 * u, 14 * u, 16 * u); c.fill(); c.stroke(); }
  if (ZM.b === 'late' || ZM.b === 'lateeve') { c.fillStyle = 'rgba(24,18,48,.16)'; c.fillRect(x, y, w, h); }
  c.restore(); }
function miko(c, x, y, w, h, t) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#3a3440'; c.fillRect(x, y, w, h); const C = ['#ff4a6a', '#4aff8a', '#4a8aff', '#ffd04a', '#ff8aff'];
  for (let i = 0; i < 9; i++) { c.fillStyle = C[i % 5]; ell(c, x + 10 + i * (w - 20) / 8, y + 12 + Math.sin(i * 1.3) * 5, 2.4, 2.4); c.fill(); }
  const u = h / 120, cx = x + w * 0.5, base = y + h, b = ZM.barkT > 0 ? ZM.barkT : 0, hy = base - 52 * u - b * 6 * u + Math.sin(t * 2.1) * u; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 1.6 * u;
  c.fillStyle = '#1c274c'; rr(c, cx - 40 * u, base - 24 * u, 80 * u, 40 * u, 16 * u); c.fill(); c.stroke(); c.fillStyle = '#2fc4b2'; c.fillRect(cx - 18 * u, base - 27 * u, 36 * u, 5 * u);
  c.fillStyle = '#a85a2c'; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(cx + e * 14 * u, hy - 18 * u); c.lineTo(cx + e * 32 * u, hy - 30 * u); c.lineTo(cx + e * 30 * u, hy - 4 * u); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = '#c8703a'; ell(c, cx, hy, 28 * u, 24 * u); c.fill(); c.stroke(); c.fillStyle = '#f0d4b4'; ell(c, cx, hy + 11 * u, 16 * u, 11 * u); c.fill(); c.stroke();
  c.fillStyle = INK; ell(c, cx, hy + 5 * u, 5 * u, 3.6 * u); c.fill(); for (const e of [-1, 1]) { ell(c, cx + e * 11 * u, hy - 5 * u, 3 * u, 3.4 * u); c.fill(); }
  if (b > 0.2) { c.fillStyle = '#7a2a2a'; ell(c, cx, hy + 16 * u, 6 * u, 5 * u * b); c.fill(); }
  c.fillStyle = '#d8343c'; c.beginPath(); c.moveTo(cx - 24 * u, hy - 14 * u); c.quadraticCurveTo(cx, hy - 46 * u, cx + 24 * u, hy - 14 * u); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f4efe6'; ell(c, cx, hy - 34 * u, 6 * u, 6 * u); c.fill(); c.stroke();
  if (b > 0.3) txt(c, 'woof', cx + 30 * u, hy - 26 * u, `italic 600 ${13 * u}px Literata, Georgia, serif`, '#fff', 'left');
  c.restore(); c.lineWidth = 1; }
const ZB = { tx: WX + 10, ty: BY + 10, tw: WW - 20, th: BH - 72, bar: WY + WH - 50 };/* the call's tile and its bar */
const CALLB = [['Mute', 0], ['Video', 0], ['Bark  B', 'bark'], ['Leave  C', 'leave']];
APPS.zoomies = {
  draw(c, P) { c.fillStyle = '#1b1c22'; c.fillRect(WX, BY + 1, WW, BH - 1);
    if (ZM.ph === 'list') { txt(c, 'Contacts', WX + 24, BY + 26, '600 13px Inter, sans-serif', '#e8e6ee');
      ['New call', 'Join', 'Schedule'].forEach((s, i) => btn(c, WX + 520 + i * 86, BY + 12, 78, 28, s, false));
      [['Nadia', 1], ['Mark', 0], ['Mom', 1], ['Dog park group', 0], ['Book club', 0]].forEach(([n, on], i) => { const y = BY + 56 + i * 52; c.fillStyle = i === 0 && ZM.ripple >= 0 ? 'rgba(242,169,59,.16)' : 'rgba(255,255,255,.04)'; rr(c, WX + 16, y, WW - 32, 44, 6); c.fill();
        c.fillStyle = ['#c86a8a', '#5a7ac8', '#6aa86a', '#c8a050', '#8a6ac8'][i]; ell(c, WX + 42, y + 22, 15, 15); c.fill(); txt(c, n[0], WX + 42, y + 22.5, '600 13px Inter, sans-serif', '#fff', 'center');
        txt(c, n, WX + 68, y + 16, '500 13px Inter, sans-serif', '#e8e6ee'); txt(c, on ? 'Online' : 'Away', WX + 68, y + 31, '400 11px Inter, sans-serif', on ? '#7ac860' : 'rgba(232,230,238,.45)');
        btn(c, WX + WW - 110, y + 9, 76, 26, 'Call', i === 0 && ZM.ripple >= 0); });
      if (!ZM.slip) txt(c, 'Pick someone to call, or close.', WX + 24, WY + WH - 24, '400 12px Inter, sans-serif', 'rgba(232,230,238,.5)'); return; }
    if (ZM.ph === 'ring') { const cx = WX + WW / 2, cy = BY + 170; for (let i = 0; i < 3; i++) { const e = ((ZM.t * 0.8 + i / 3) % 1); c.strokeStyle = `rgba(242,169,59,${0.5 * (1 - e)})`; c.lineWidth = 2; ell(c, cx, cy, 52 + e * 70, 52 + e * 70); c.stroke(); }
      c.fillStyle = '#c86a8a'; ell(c, cx, cy, 52, 52); c.fill(); txt(c, 'N', cx, cy + 2, '600 40px Inter, sans-serif', '#fff', 'center');
      txt(c, 'Calling Nadia' + '...'.slice(0, 1 + ((ZM.t * 2.5) | 0) % 3), cx, cy + 96, 'italic 400 22px Literata, Georgia, serif', '#efebe2', 'center'); c.fillStyle = '#d8443a'; rr(c, cx - 50, cy + 140, 100, 32, 4); c.fill(); txt(c, 'Cancel  C', cx, cy + 156.5, '600 12px Inter, sans-serif', '#fff', 'center'); return; }
    const { tx, ty, tw, th } = ZB; room(c, tx, ty, tw, th, ZM.b, ZM.callT); nadia(c, tx, ty, tw, th, ZM.b, ZM.callT);
    c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, tx + 10, ty + th - 34, 74, 24, 4); c.fill(); txt(c, 'Nadia', tx + 47, ty + th - 21.5, '500 12px Inter, sans-serif', '#fff', 'center');
    if (ZM.line) { const s = ZM.line.slice(0, Math.floor(ZM.typed)); c.font = '400 16px Literata, Georgia, serif'; const L = wrap(c, ZM.line, 300), bw = Math.max(...L.map(l => c.measureText(l).width)) + 30, bh = L.length * 22 + 20, bx = Math.min(tx + tw * 0.5 + 92, tx + tw - bw - 14), by = ty + 26;
      c.fillStyle = '#efebe2'; c.strokeStyle = 'rgba(31,29,26,.25)'; rr(c, bx, by, bw, bh, 4); c.fill(); c.stroke(); c.beginPath(); c.moveTo(bx + 16, by + bh - 1); c.lineTo(bx - 4, by + bh + 22); c.lineTo(bx + 34, by + bh - 1); c.fill();
      let n = s.length; L.forEach((l, i) => { const part = l.slice(0, Math.max(0, n)); n -= l.length + 1; txt(c, part, bx + 15, by + 21 + i * 22, '400 16px Literata, Georgia, serif', '#1f1d1a'); }); }
    const sw = 168, sh = 102; c.fillStyle = '#000'; c.fillRect(tx + tw - sw - 14, ty + th - sh - 14, sw + 4, sh + 4); miko(c, tx + tw - sw - 12, ty + th - sh - 12, sw, sh, ZM.callT);
    txt(c, 'You', tx + tw - sw - 4, ty + th - 24, '500 11px Inter, sans-serif', '#fff');
    const s = Math.floor(ZM.callT); txt(c, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, WX + 22, ZB.bar + 20, '500 12px Inter, sans-serif', 'rgba(232,230,238,.7)');
    CALLB.forEach(([n, a], i) => { const x = WX + WW / 2 - 200 + i * 104; if (a === 'leave') { c.fillStyle = '#d8443a'; rr(c, x, ZB.bar + 4, 92, 32, 4); c.fill(); txt(c, n, x + 46, ZB.bar + 20.5, '600 12px Inter, sans-serif', '#fff', 'center'); } else btn(c, x, ZB.bar + 4, 92, 32, n, a === 'bark' && ZM.barkT > 0.5); }); },
  key(e, P) { const k = e.code; if (k === 'KeyB' && !e.repeat) zmBark(); else if ((k === 'Enter' || k === 'Space') && ZM.ph === 'list' && !ZM.slip && !e.repeat) { zmStart(); } },
  click(x, y, P) { if (ZM.ph === 'list' && !ZM.slip) { if (y > BY + 56 && y < BY + 56 + 5 * 52 && x > WX + WW - 110 && x < WX + WW - 34) zmStart(); return; }
    if (ZM.ph === 'ring') { if (Math.abs(x - WX - WW / 2) < 50 && y > BY + 310 && y < BY + 342) zmHang(P); return; }
    if (ZM.ph === 'call' && y > ZB.bar + 4 && y < ZB.bar + 36) CALLB.forEach(([n, a], i) => { const bx = WX + WW / 2 - 200 + i * 104; if (x > bx && x < bx + 92) { if (a === 'bark') zmBark(); else if (a === 'leave') zmHang(P); } }); },
  hint: () => ZM.ph === 'call' ? 'b bark · c hang up' : ZM.ph === 'ring' ? 'c cancel' : ZM.slip ? 'c close' : 'enter call · c close' };

// ---------------------------------------------------------------- Makko Snacks: the Fanal game, run here in its own console, inside a window
const MK = { con: null, cv: null, err: '' };
function makkoOpen() { if (!MK.con) { MK.cv = document.createElement('canvas'); MK.cv.width = 768; MK.cv.height = 432; const snd = { get ctx() { return AU.ctx; }, get out() { return out(); }, get noise() { return AU.noise; } };
    MK.con = createConsole(MK.cv, snd, { noTown: true }); }
  if (!MK.con.ids.includes('makko')) { MK.err = 'Makko Snacks is not on this computer yet.'; return; } MK.err = ''; const p = MK.con.open('makko', { intro: true }); if (p && p.catch) p.catch(() => { MK.err = 'Makko Snacks would not start.'; }); }
const MKB = { x: WX, y: BY + 1, w: WW, h: BH - 1 };
APPS.makko = {
  draw(c, P, k) { c.fillStyle = '#000'; c.fillRect(MKB.x, MKB.y, MKB.w, MKB.h); if (MK.err || !MK.cv) { txt(c, MK.err || '', WX + WW / 2, BY + BH / 2, 'italic 400 16px Literata, Georgia, serif', '#efebe2', 'center'); return; }
    const a = 16 / 9, w = Math.min(MKB.w, MKB.h * a), h = w / a; c.imageSmoothingEnabled = true; c.drawImage(MK.cv, MKB.x + (MKB.w - w) / 2, MKB.y + (MKB.h - h) / 2, w, h); },
  key(e) { if (MK.con) MK.con.key(e.code, true); },
  hint: () => 'arrows choose · space act · enter pause · c close' };

// ---------------------------------------------------------------- in and out
function pcCam(cam, dt) { const P = PC.cur; if (!P) return; const [u, y, v] = P.mon; W(u + 0.72, y + 0.01, v, _p); W(u, y, v, _t); const k = 1 - Math.exp(-dt * 4.5); cam.position.lerp(_p, k); _l.lerp(_t, k); cam.lookAt(_l); cam.fov = damp(cam.fov, 40, 4, dt); cam.near = 0.02; cam.updateProjectionMatrix(); }
export function openPC(P) { if (typeof P === 'string') P = PCS[P]; if (!P || ACT.on || !PC.built) return; ACT.on = 'pc'; ACT.t = 0; ACT.hint = ''; ACT.onStop = closePC; S.homeUI = true; PC.open = true; PC.cur = P; PC.t = 0; PC.inT = 0;
  document.body.classList.add('tvfocus'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
  camera.getWorldDirection(_l).multiplyScalar(2).add(camera.position); S.camOverride = pcCam;
  W(P.chair[0], SEAT_Y, P.chair[1], _p); W(P.mon[0], 0, P.mon[2], _t); PC.from = dog.pos.distanceTo(_p) < 1.8 && dog.pos.y < APT.fy + 0.3 ? dog.pos.clone() : null;
  moveToPose(_p.x, _p.y, _p.z, Math.atan2(_t.x - _p.x, _t.z - _p.z)); dog.sitReq = true;
  P.mir.m.visible = true; sizeView(); PC.dirty = true; VIEW.classList.add('on'); click(); }
function closePC() { const P = PC.cur; PC.open = false; VIEW.classList.remove('in'); setTimeout(() => { if (!PC.open) VIEW.classList.remove('on'); }, 460);
  if (S.camOverride === pcCam) S.camOverride = null; camera.near = 0.05; camera.updateProjectionMatrix();
  if (P) { if (P.win === 'makko' || P.win === 'zoomies') closeWin(P, true); dog.sitReq = false;
    if (PC.from) moveToPose(PC.from.x, PC.from.y, PC.from.z, Math.atan2(PC.from.x - dog.pos.x, PC.from.z - dog.pos.z)); else { W(P.chair[0] + 0.5, 0, P.chair[1], _p); moveToPose(_p.x, _p.y, _p.z, dog.yaw); }
    P.mir.m.visible = true; drawMirror(P, true); } }
function openWin(P, id) { P.win = id; P.winT = 0; PC.dirty = true; click(); if (id === 'zoomies') zmStart(); if (id === 'makko') makkoOpen(); }
function closeWin(P, quiet) { const w = P.win; if (!w) return; if (w === 'zoomies' && ZM.ph !== 'list') { zmHang(quiet ? null : P); P.win = null; } else { P.win = null; if (!quiet) tone(700, 0.05, 0.015); } if (w === 'zoomies') { ZM.slip = false; ZM.ph = 'list'; }
  if (w === 'sheets') shCommit(); if (w === 'makko' && MK.con) MK.con.sleep(); PC.dirty = true; }

// ---------------------------------------------------------------- keys and the pointer while it's open (capture: before home.js and the game)
addEventListener('keydown', e => { if (!PC.open || ACT.on !== 'pc' || S.menuOpen) return; const k = e.code; if (k === 'Escape' || e.metaKey || e.ctrlKey) return;/* (ESC: the menu's) */
  e.preventDefault(); e.stopImmediatePropagation(); const P = PC.cur; PC.dirty = true;
  if (P.win === 'sheets' && SH.edit !== null) { APPS.sheets.key(e); return; }/* (typing: C is a letter) */
  if (k === 'KeyC' || (k === 'Backspace' && P.win === 'makko')) { if (!e.repeat) { if (P.win) closeWin(P); else stopAct(); } return; }
  if (P.win) { APPS[P.win].key(e, P); return; }
  const n = P.icons.length; if (k === 'ArrowDown' || k === 'ArrowRight') { P.sel = (P.sel + 1) % n; click(); } else if (k === 'ArrowUp' || k === 'ArrowLeft') { P.sel = (P.sel + n - 1) % n; click(); }
  else if ((k === 'Enter' || k === 'Space' || k === 'KeyX' || k === 'NumpadEnter') && !e.repeat) openWin(P, P.icons[P.sel]); }, true);
addEventListener('keyup', e => { if (!PC.open || ACT.on !== 'pc') return; if (PC.cur && PC.cur.win === 'makko' && MK.con) MK.con.key(e.code, false); }, true);
function at(e) { const r = CV.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * LW, (e.clientY - r.top) / r.height * LH]; }
CV.addEventListener('pointerdown', e => { if (!PC.open) return; e.preventDefault(); const [x, y] = at(e), P = PC.cur; PC.dirty = true;
  if (P.win) { if (y > WY && y < WY + 30 && x > WX + WW - 80 && x < WX + WW) { closeWin(P); return; } if (x < WX || x > WX + WW || y < WY || y > WY + WH) return; if (APPS[P.win].click) APPS[P.win].click(x, y, P); return; }
  P.icons.forEach((id, i) => { const ix = 36, iy = 46 + i * 104; if (x > ix - 10 && x < ix + 74 && y > iy - 8 && y < iy + 92) { P.sel = i; openWin(P, id); } }); });
CV.addEventListener('wheel', e => { if (!PC.open) return; e.preventDefault(); const P = PC.cur; if (P.win && APPS[P.win].wheel) { APPS[P.win].wheel(e.deltaY); PC.dirty = true; } }, { passive: false });
VIEW.addEventListener('pointerdown', e => { if (e.target === VIEW && PC.open && ACT.on === 'pc') stopAct(); });/* (a tap off the screen: away) */

// ---------------------------------------------------------------- the monitors in the room: the desktop, small (Mark's DAW picture stays when it's idle)
function drawMirror(P, now) { const M = P.mir; if (!M) return; const c = M.cv.getContext('2d'); if (PC.open && PC.cur === P) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(CV, 0, 0, M.cv.width, M.cv.height); }
  else { const w = P.win, bg = P.id === 'mark' && !w; if (bg) { P.win = 'beats'; P.winT = 1; } drawPC(P, c, M.cv.width / LW, false); if (bg) P.win = w; } M.tx.needsUpdate = true; }/* (a beat left playing: its grid on the screen) */
function build() { if (PC.built || !APT.group || !FURN.built) return; PC.built = true;
  for (const P of Object.values(PCS)) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 288; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.h), new THREE.MeshBasicMaterial({ map: tx, color: 0xc4c4c4, toneMapped: false })); m.position.set(P.mon[0], APT.fy + P.mon[1], P.mon[2]); m.rotation.y = PI / 2; APT.group.add(m);
    P.mir = { cv, tx, m, t: 0 }; m.visible = true; drawMirror(P);
    addInteraction({ k: 'pc_' + P.id, label: `X ${P.owner}'s computer`, r: 0.8, p: [P.mon[0] + 0.01, P.mon[1], P.mon[2]], size: 0.5, hi: false,
      near: L => L.y < 0.62 ? Math.hypot(L.u - (P.chair[0] + 0.15), (L.v - P.chair[1]) * 1.3) : null, use: () => openPC(P) }); } }

// ---------------------------------------------------------------- every frame (home.js)
export function updatePC(dt, L, indoor) { if (!PC.built) { build(); if (!PC.built) return; }
  if (!indoor) { if (BT.play) btPlay(false); return; }
  btTick(dt); if (PC.toastT > 0) { PC.toastT -= dt; PC.dirty = true; }
  if (OUT.beats) OUT.beats.gain.value = PC.open && PC.cur === PCS.mark ? 0.8 : 0.22 / (1 + Math.max(0, dog.pos.distanceTo(PCS.mark.mir.m.getWorldPosition(_t)) - 1) * 0.5);/* (left playing: quiet, softer across the flat) */
  if (PC.open) { const P = PC.cur; PC.t += dt; dog.sitReq = true; dog.wishT = 0.3; if (PC.t > 0.4 && !VIEW.classList.contains('in')) VIEW.classList.add('in');
    if (P.win) { P.winT += dt; if (P.winT < 0.3) PC.dirty = true; }
    if (P.win === 'zoomies') { zmTick(dt); PC.dirty = true; } if (P.win === 'sheets' && SH.edit !== null) PC.dirty = true;
    if (P.win === 'makko' && MK.con && !MK.err) { const s = clamp(WW * PC.k / 384, 2, 8); if (Math.abs(MK.con.kit.SC - s) > 0.01) MK.con.resize(s); if (MK.con.update(dt, true)) PC.dirty = true; }
    if (P.win === 'beats' && BT.play) PC.dirty = true;
    const ph = P.win ? APPS[P.win].hint() : 'arrows choose · enter open · c leave'; if (PH.textContent !== ph) PH.textContent = ph;
    if (PC.dirty) { PC.dirty = false; drawPC(P, CX, PC.k, true); }
    if ((P.mir.t -= dt) < 0) { P.mir.t = 0.1; drawMirror(P); } }
  else if (BT.play) { const M = PCS.mark.mir; M.m.visible = true; if ((M.t -= dt) < 0) { M.t = 0.16; drawMirror(PCS.mark); } } }
try { window.__mikoPC = { PC, PCS, BT, SH, ZM, MK, open: openPC, openWin: (id, w) => openWin(PCS[id], w), closeWin: id => closeWin(PCS[id]), preset, btPlay, zmBark, zmConnect, formula: s => formula(s, SH.books[SH.si], new Set()) }; } catch (e) {}/* (for tests) */
