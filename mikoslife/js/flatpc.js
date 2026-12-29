// ============================================================================
//  The flat's two computers (2026-12-01), on the desks down the living-room wall. X at a desk (the flat's one choice, flatact.js) sits
//  Miko in its chair and the screen takes focus: the camera comes square on to the monitor and its desktop opens over the room, crisp
//  (one canvas, drawn here; the room dimmed round it; no glasses filter, it's the page's own), the monitor in the room showing the same.
//  Emily's (the LEFT one, as the owner sees it: the black desk's big monitor, 2026-12-01 swap): Sheets (our own little spreadsheet: A-H, formulas, a treat budget and a
//  walk log), Zoomies (a video call app: opening it, Miko's paw slips onto Nadia's name and calls her by accident; she picks up in her
//  own room at that hour, surprised, and talks to the dog; B barks) and Makko Snacks (the Fanal game, js/tv/g_makko.js, run here
//  in its own console, inside a window). Mark's (the RIGHT one: the rustic desk's monitor on its arm; its idle screen shows his beat grid): Beats, a 16-step drum machine in the
//  spirit of the DAW on its screen (synthesized, through the game's sound). No Makko Snacks on his (the owner). A beat left playing keeps going, quietly,
//  till it's stopped. X closes a window, then leaves; ESC stays the menu's. Sheets lives for the session (in memory).
//  Round 2 (2026-12-01): Nadia is a person on a webcam now (painted head and shoulders, her room soft behind her, the screen's light on her
//  face, grain; she breathes, blinks, glances, talks, laughs), white with a black line in the looks that make people so (FLATU), and she
//  hangs up on her own after her lines; the self view is a live webcam on Miko (a small render of the room from the top of the monitor).
//  Mark's got Keys (a synth and a piano roll on Beats' clock), Miko's Life (dev) (the console's Mini, in an editor, with dev tools: teleport,
//  time, speed, fly, size, gravity, wireframe, colliders, weather, spawning), Pixels (a pixel painter: his wallpaper) and a Terminal.
//  Round 3 (2026-12-05): Background on both, six wallpapers each, drawn here and different per desk; saved (miko.desks), on the room's monitor too.
//  Round 4 (2026-12-12, the owner): Mark's is a late-2000s Mac (a menu bar, a glass dock that swells under the pointer, an aurora), Emily's a 2001 XP
//  (the blue taskbar, a start menu, a green hill); the owner's two pictures when they're here (assets/desktops), our own painted ones when not.
//  Round 5 (2026-12-27, the owner: "simpler and better, maybe glossy with liquid glass"): every window, icon, bar, menu and app on both is one kit of glass
//  (js/pc/glass.js: panes showing the wallpaper soft behind them, a lit rim, pill buttons, coloured glass tiles), light on hers, dark on his. Fewer controls, one main action an app
//  (key names wait in the tips). The controls name themselves as they're drawn (G.hits) and the pointer reads that; the glass is painted once and kept.
// ============================================================================
import { S, THREE, camera, clamp, damp, FLATU, renderer, scene } from './core.js';
import { APT, maskAt, M as MM, LANDMARKS } from './world.js';
import { dog, moveToPose, doBark } from './actors.js';
import { countBark } from './progress.js';
import { AU, recPlay, recSeq, MBOX, occIn } from './audio.js';
import { FURN } from './homefurn.js';
import { addInteraction, ACT, stopAct } from './flatact.js';
import { TOD } from './daytime.js';
import { createConsole } from './tvconsole.js';
import { has as hasMedia } from './media.js';
import { onWipe } from './save.js';
import { a4App, a4Icon } from './pc/a4.js';
import { G, shade, TILES, SANS, MONO, begin, wallOf, lumAt, ink, ez, ezSet, hit, hitAt, say, wid, clip, dropPanes, panel, panelSlide, edge, film, pane, gelS, soft, button, round, seg, stepper, slider, field, card, swatch, ring, tips, tipBox, paw, glyph, tile, grad, mix, fade, mkc, rr } from './pc/glass.js';/* (the glass both computers are made of) */
import './flatkeep.js';/* (the flat's things keep their colours under every look) */
import { STAGE_APP } from './pc/creativestage.js';/* (Creative Stage, Mark's: a little arena concert) */

const PI = Math.PI, LW = 960, LH = 540, SEAT_Y = 0.52;
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _l = new THREE.Vector3();
const W = (u, y, v, o) => APT.group.localToWorld(o.set(u, APT.fy + y, v));
// the two machines, in the flat's frame: the monitor's face (u, y, v), its size; the chair; the icons on the desktop
const PCS = {
  emily: { id: 'emily', owner: 'Emily', mon: [7.2955, 1.1, 8.95], w: 0.56, h: 0.31, chair: [8.18, 8.95], icons: ['sheets', 'zoomies', 'makko', 'a4', 'bg'], win: null, sel: 0, winT: 0 },
  mark: { id: 'mark', owner: 'Mark', mon: [7.2965, 1.12, 7.85], w: 0.53, h: 0.3, chair: [8.18, 7.65], icons: ['beats', 'keys', 'dev', 'pixels', 'term', 'stage', 'a4', 'bg'], win: null, sel: 0, winT: 0 } };
const NAME = { stage: 'Creative Stage', a4: 'A4', sheets: 'Sheets', zoomies: 'Zoomies', beats: 'Beats', makko: 'Makko Snacks', keys: 'Keys', dev: "Miko's Life", pixels: 'Pixels', term: 'Terminal', bg: 'Background' };
const ACC = { stage: '#d8ff3a', a4: '#9a5cff', sheets: '#16995a', zoomies: '#f2802a', beats: '#ff5f6d', makko: '#d8343c', keys: '#9b7bff', dev: '#19c2b0', pixels: '#5b7cff', term: '#5fd68a', bg: '#2f8cff' };/* (one accent an app) */
export const PC = { open: false, cur: null, t: 0, built: false, from: null, k: 1, dirty: true, toast: '', toastT: 0, inT: 0 };
// a window: where it sits on the 960×540 desktop (its header HH tall, its body BY..BY + BH; each desk shifts it: wdx, wdy), the card inset in it
const WX = 150, WY = 42, WW = 790, WH = 464, WR = 22, HH = 44, BY = WY + HH, BH = WH - HH, CXI = WX + 8, CWI = WW - 16, CHI = BH - 8;

// ---------------------------------------------------------------- sound: one bus into the game's effects (silent with the sound off)
const OUT = { ctx: null, main: null, beats: null };
function out() { const c = AU.ctx; if (!c || !AU.on || !AU.sfx) return null; if (OUT.ctx !== c) { OUT.ctx = c; OUT.main = c.createGain(); OUT.main.gain.value = 0.9; const cp = c.createDynamicsCompressor(); OUT.main.connect(cp); cp.connect(occIn(PCS.mark.mon[0], PCS.mark.mon[2]));/* (the desks are in the studio: heard through its walls, audio.js) */
    OUT.beats = c.createGain(); OUT.beats.gain.value = 0.8; OUT.beats.connect(OUT.main); } return OUT.main; }
function env(c, g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
function tone(f, d, peak, type = 'triangle', at = 0, f1 = f, dest) { const c = AU.ctx, o0 = out(); if (!o0) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + d);
  env(c, g, t, Math.min(0.01, d * 0.2), peak, d); o.connect(g); g.connect(dest || o0); o.start(t); o.stop(t + d + 0.05); }
const click = () => { if (!recPlay('click', { vol: 0.06, rate: 1.25, vary: 0.04 })) tone(1700, 0.03, 0.02); };
/* (2026-12-21: the call's ring, its connect and its hang-up on a real music box, BigSoundBank CC0; the tones while it loads) */
const mb = (L, vol = 0.03) => { const o = out(); return !!o && recSeq(L, { vol, dest: o }); };/* (through the studio's walls, as the tones) */

// ---------------------------------------------------------------- the view: the desktop over the room
const css = document.createElement('style'); css.textContent = `
#pcview{position:fixed;inset:0;z-index:7;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(14,12,16,.6);opacity:0;transition:opacity .45s var(--ek-ease,ease);user-select:none;-webkit-user-select:none;touch-action:none}
#pcview.on{display:flex}#pcview.in{opacity:1}
#pcview .scr{position:relative;padding:9px;background:linear-gradient(#26272d,#0e0f13);border-radius:19px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),0 1px 2px rgba(0,0,0,.4),0 24px 70px rgba(0,0,0,.5)}
#pcview canvas{display:block;border-radius:11px;cursor:default}
#pcview .ph span{display:inline-flex;align-items:center;gap:7px;margin:0 9px}#pcview .ph b{font:600 11px/1 var(--ek-sans,sans-serif);letter-spacing:.02em;padding:5px 8px 4px;background:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22);border-radius:8px}
#pcview .ph{font:500 12.5px/1 var(--ek-sans,sans-serif);color:#fff;background:rgba(40,40,50,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2),inset 0 1px 0 rgba(255,255,255,.28),0 8px 24px rgba(0,0,0,.3);border-radius:999px;padding:8px 12px;max-width:calc(100vw - 32px);box-sizing:border-box;text-align:center}
`; document.head.appendChild(css);
const VIEW = document.createElement('div'); VIEW.id = 'pcview'; VIEW.innerHTML = '<div class="scr"><canvas width="960" height="540"></canvas></div><div class="ph"></div>'; document.body.appendChild(VIEW);
const CV = VIEW.querySelector('canvas'), CX = CV.getContext('2d'), PH = VIEW.querySelector('.ph');
/* the hint as key caps, a word after each ('x leave' → [X] leave), so controls.js turns them into the pad's buttons while the pad is in hand (an app's own letters stay: data-own) */
const capsHint = s => s.split(' · ').map(p => { const i = p.indexOf(' '), k = i < 0 ? p : p.slice(0, i), w = i < 0 ? '' : p.slice(i + 1); return `<span><b${/^(x|c|f|enter|esc)$/.test(k) ? '' : ' data-own="1"'}>${k === 'arrows' ? '↑ ↓ ← →' : k.toUpperCase()}</b>${w}</span>`; }).join('');
function sizeView() { const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(Math.max(280, Math.min(innerWidth - 50, (innerHeight - 110) * 16 / 9, 1400))), h = Math.round(w * 9 / 16);
  CV.style.width = w + 'px'; CV.style.height = h + 'px'; const bw = Math.round(w * dpr), bh = Math.round(h * dpr); if (CV.width !== bw || CV.height !== bh) { CV.width = bw; CV.height = bh; } PC.k = bw / LW; PC.dirty = true; }
addEventListener('resize', () => { if (PC.open) sizeView(); });
try { for (const f of ['500 12px Inter', '600 12px Inter', '700 12px Inter', '500 12px "JetBrains Mono"']) document.fonts.load(f); } catch (e) {}

// ---------------------------------------------------------------- drawing kit
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, PI * 2); };
function txt(c, s, x, y, f, col, al = 'left', bl = 'middle') { c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = bl; c.fillText(s, x, y); }
function wrap(c, s, maxW) { const ws = s.split(' '), L = []; let cur = ''; for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (cur && c.measureText(t).width > maxW) { L.push(cur); cur = w; } else cur = t; } if (cur) L.push(cur); return L; }
const hourNow = () => ((TOD.h % 24) + 24) % 24;
function clockStr(h = hourNow()) { const H = Math.floor(h), m = Math.floor((h - H) * 60); return `${H % 12 || 12}:${String(m).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; }
const spoken = (h = hourNow()) => { const H = Math.floor(h), m = Math.floor((h - H) * 60); return `${H % 12 || 12}:${String(m).padStart(2, '0')}`; };
// the Makko's logo (the owner's own, assets/logos, personal use; a drawn mark without it)
const LOGO = { im: null, ok: false }; try { if (hasMedia('assets/logos/makkos.jpg')) { LOGO.im = new Image(); LOGO.im.onload = () => { LOGO.ok = true; PC.dirty = true; }; LOGO.im.src = 'assets/logos/makkos.jpg'; } } catch (e) {}

// the app tiles (js/pc/glass.js paints each once as coloured glass): a white sign in a 100 × 100 box; Makko's and A4's keep their own faces
const ball = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, PI * 2); };
const bar5 = (c, x, y, w, h, a = 1, r = 4) => { c.fillStyle = `rgba(255,255,255,${a})`; rr(c, x, y, w, h, r); c.fill(); };
Object.assign(TILES, {
  sheets: { col: ['#3ccf86', '#0d8a4e'], draw(c) { bar5(c, 24, 25, 24, 15, 1); bar5(c, 52, 25, 24, 15, 0.72); for (const y of [44, 63]) { bar5(c, 24, y, 24, 15, 0.86); bar5(c, 52, y, 24, 15, 0.52); } } },
  zoomies: { col: ['#ffb64a', '#ee6f1e'], draw(c) { c.fillStyle = '#fff'; rr(c, 20, 24, 60, 46, 17); c.fill(); c.beginPath(); c.moveTo(32, 64); c.lineTo(29, 82); c.lineTo(50, 68); c.fill(); c.shadowColor = 'transparent'; paw(c, 50, 49, 18, '#f0802a'); } },
  beats: { col: ['#ff9a6a', '#f03e6a'], draw(c) { for (let i = 0; i < 9; i++) bar5(c, 23 + (i % 3) * 19, 23 + ((i / 3) | 0) * 19, 15.5, 15.5, [1, 0.42, 0.42, 0.42, 1, 0.42, 1, 0.42, 1][i], 4.6); } },
  keys: { col: ['#b99bff', '#6a48e6'], draw(c) { for (let i = 0; i < 4; i++) bar5(c, 21 + i * 14.8, 26, 13, 50, 1, 4); c.shadowColor = 'transparent'; c.fillStyle = '#4a30b0'; for (const i of [0, 2]) { rr(c, 30 + i * 14.8, 26, 9.4, 29, [0, 0, 4, 4]); c.fill(); } } },
  dev: { col: ['#3fe0cc', '#0b8f92'], draw(c) { c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(35, 33); c.lineTo(20, 50); c.lineTo(35, 67); c.moveTo(65, 33); c.lineTo(80, 50); c.lineTo(65, 67); c.stroke(); paw(c, 50, 51, 11.5, '#fff'); } },
  pixels: { col: ['#7f9cff', '#3f46d8'], draw(c) { c.shadowBlur = 0; ['..x.x..', 'x.....x', '..xxx..', '.xxxxx.', '.xx.xx.'].forEach((s, y) => [...s].forEach((q, x) => { if (q === 'x') bar5(c, 21 + x * 8.4, 29 + y * 8.4, 7.4, 7.4, 1, 1.6); })); } },
  term: { col: ['#5a5f6e', '#1b1d26'], draw(c) { c.strokeStyle = '#7ef0a8'; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(27, 34); c.lineTo(43, 49); c.lineTo(27, 64); c.stroke(); bar5(c, 49, 60, 25, 8, 1); } },
  stage: { col: ['#4a2a9a', '#150c30'], draw(c) { c.shadowColor = 'transparent'; for (const [col, u, v] of [['255,90,192', 26, 30], ['90,232,255', 50, 50], ['255,216,74', 74, 70]]) { c.fillStyle = grad(c, 0, 24, 0, 78, [[0, `rgba(${col},1)`], [1, `rgba(${col},.12)`]]); c.beginPath(); c.moveTo(u - 3, 25); c.lineTo(u + 3, 25); c.lineTo(v + 17, 76); c.lineTo(v - 17, 76); c.fill(); }
    bar5(c, 18, 19, 64, 6, 1, 3); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { ball(c, 20 + i * 12, 81, 3.6); c.fill(); } } },
  a4: { col: ['#ffffff', '#e6dff2'], full: true, draw(c) { a4Icon(c, 0, 0, 100); } },
  bg: { col: ['#7cc8ff', '#2a7bea'], draw(c) { c.shadowBlur = 0; c.fillStyle = '#fff6c8'; ball(c, 68, 33, 10); c.fill(); c.fillStyle = 'rgba(255,255,255,.62)'; c.beginPath(); c.moveTo(-2, 74); c.quadraticCurveTo(30, 40, 62, 72); c.quadraticCurveTo(82, 56, 102, 68); c.lineTo(102, 102); c.lineTo(-2, 102); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-2, 88); c.quadraticCurveTo(48, 58, 102, 90); c.lineTo(102, 102); c.lineTo(-2, 102); c.fill(); } },
  makko: { col: ['#ff5a52', '#b81a22'], full: true, draw(c) { if (LOGO.ok) { const im = LOGO.im, a = Math.min(im.width, im.height); c.drawImage(im, (im.width - a) / 2, (im.height - a) / 2, a, a, 0, 0, 100, 100); } else txt(c, 'M', 50, 53, 'italic 600 62px Fraunces, Georgia, serif', '#fff3e0', 'center'); } } });

// ---------------------------------------------------------------- the desktops: the wallpaper (cached a size at a time), Mark's bar on top and his dock, Emily's icons, her bar
//  below and its menu, the window, a note. The same glass on both (js/pc/glass.js), light on hers, dark on his; our own art throughout (a paw for a logo)
const isMac = P => P.id === 'mark', wdx = P => isMac(P) ? 65 : 0, wdy = P => isMac(P) ? -8 : 30;/* (his windows stand in the middle; hers beside her icons, clear of the bar) */
const TB = 44, TBY = LH - TB - 12, DKR = 398;/* her bar, the top of the dock's strip (redrawn alone while it moves) */
const BGC = {};
function bgLayer(P) { const k = PC.k, key = P.id + CV.width + 'x' + CV.height + 'w' + WP[P.id] + wpVer(P.id, WP[P.id]); if (BGC[P.id] && BGC[P.id].key === key) return BGC[P.id].cv;
  const cv = mkc(CV.width, CV.height), c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); WPS[P.id][WP[P.id]][1](c); BGC[P.id] = { key, cv }; return cv; }/* (the one chosen in Background, below) */
const clk = () => clockStr().toUpperCase();
function frameFor(P, k, live) { const i = WP[P.id]; begin({ id: P.id, k, live, dark: isMac(P), acc: ACC[P.win] || '#2f8cff', W: wallOf(P.id, i + wpVer(P.id, i), () => wpCv(P.id, i, 480, 270, 'g')) }); }

// Mark's bar: the paw, the app's name; his name and the game's hour
function macBar(c, P) { panel(c, 'bar', 8, 8, 944, 28, 14); paw(c, 27, 22, 8, '#fff'); say(c, P.win ? NAME[P.win] : 'Desktop', 44, 22, 13, 600); const t = clk(); say(c, t, 936, 22, 13, 600, G.T.ink, 'right'); say(c, P.owner, 936 - wid(c, t, 13, 600) - 16, 22, 13, 500, G.T.ink2, 'right'); }

// Mark's dock: a shelf of glass, his apps on it, swelling round the pointer (or the chosen one, from the keys: a cosine over two neighbours, the
// nearest 1.5×, eased), a light under what's open; a click or Enter bounces it open. It slides away under a window.
const DK = { S: 48, G: 10, m: [], mx: null, kb: true, hide: 0, bi: -1, bt: 0, dirty: false }, DKY = LH - 20;/* (DKY: where the icons stand) */
const dkC = (P, i) => LW / 2 + (i - (P.icons.length - 1) / 2) * (DK.S + DK.G);/* (an icon's centre at rest) */
function dockLay(P) { const n = P.icons.length; if (DK.m.length !== n) DK.m = Array(n).fill(1); let tot = DK.G * (n - 1); for (const m of DK.m) tot += DK.S * m; let x = LW / 2 - tot / 2; const L = [];
  for (let i = 0; i < n; i++) { const s = DK.S * DK.m[i]; L.push([x + s / 2, s]); x += s + DK.G; } return { L, x0: LW / 2 - tot / 2, x1: LW / 2 + tot / 2 }; }
function dockTick(P, dt) { const n = P.icons.length; if (DK.m.length !== n) DK.m = Array(n).fill(1); let ch = false; const to = P.win ? 1 : 0, h0 = DK.hide; DK.hide = Math.abs(DK.hide - to) < 0.004 ? to : damp(DK.hide, to, 11, dt); if (DK.hide !== h0) ch = true;
  const fx = DK.bi >= 0 ? dkC(P, DK.bi) : DK.mx !== null ? DK.mx : DK.kb && !P.win ? dkC(P, P.sel) : null;
  for (let i = 0; i < n; i++) { const d = fx === null ? 9 : Math.abs(fx - dkC(P, i)) / (DK.S + DK.G), t = 1 + (d < 2.5 ? 0.25 * (1 + Math.cos(PI * d / 2.5)) : 0), m0 = DK.m[i];
    DK.m[i] = Math.abs(m0 - t) < 0.003 ? t : damp(m0, t, 14, dt); if (DK.m[i] !== m0) ch = true; }
  if (DK.bi >= 0) { DK.bt += dt; ch = true; if (DK.bt > 0.42) { const id = P.icons[DK.bi]; DK.bi = -1; openWin(P, id); } }/* (the bounce, then the window) */
  if (ch) DK.dirty = true; }
function dockLaunch(P, i) { if (DK.bi >= 0 || P.win) return; P.sel = i; DK.bi = i; DK.bt = 0; }
function dockAt(P, x, y) { if (DK.hide > 0.5) return -1; const { L } = dockLay(P); for (let i = 0; i < L.length; i++) { const [cx, s] = L[i]; if (Math.abs(x - cx) < s / 2 + DK.G / 2 && y > DKY - s - 4 && y < LH) return i; } return -1; }
const dockOpen = (P, id) => id === P.win || (id === 'beats' && BT.play) || (DK.bi >= 0 && P.icons[DK.bi] === id);
function drawDock(c, P, live) { const hide = live ? DK.hide : P.win ? 1 : 0; if (hide >= 1) return; const { L, x0, x1 } = dockLay(P);
  const bo = i => DK.bi === i && live ? Math.sin(DK.bt / 0.42 * PI) * 20 : 0;
  c.save(); c.translate(0, hide * 100); panelSlide(c, 'dock', x0 - 13, DKY - 60, x1 - x0 + 26, P.icons.length * (DK.S + DK.G) + 76, 72, 24);
  L.forEach(([cx, s], i) => { tile(c, P.icons[i], cx - s / 2, DKY - s - bo(i), s); if (dockOpen(P, P.icons[i])) { c.fillStyle = '#fff'; ball(c, cx, DKY + 6, 2.2); c.fill(); } });
  const tip = live && !P.win ? (DK.mx !== null ? dockAt(P, DK.mx, DKY - 2) : DK.kb ? P.sel : -1) : -1;
  if (tip >= 0 && hide < 0.05) { const [cx, s] = L[tip], n = NAME[P.icons[tip]], w = wid(c, n, 12, 600) + 24; tipBox(c, n, cx - w / 2, DKY - s - bo(tip) - 34, w); }
  c.restore(); }
function drawDockOnly(P) { const k = PC.k, y0 = Math.floor(DKR * k); frameFor(P, k, true); CX.setTransform(1, 0, 0, 1, 0, 0); CX.save(); CX.beginPath(); CX.rect(0, y0, CV.width, CV.height - y0); CX.clip(); CX.drawImage(bgLayer(P), 0, 0); CX.setTransform(k, 0, 0, k, 0, 0); drawDock(CX, P, true); CX.restore(); }

// Emily's: five apps down the left with their names (a click changes app, a window open or not), her bar below: the paw (its menu), what's open, the hour
const ipos = (P, i) => [14, 16 + i * 92];/* (an icon's cell, 122 × 86) */
function deskIcons(c, P, live) { P.icons.forEach((id, i) => { const [x, y] = ipos(P, i), pale = lumAt(x + 14, y + 64, 94, 18) > 0.56, q = 'di' + i, on = live && ((!P.win && P.sel === i && G.kb) || G.hot === q), e = ez('h' + q, on || P.win === id ? 1 : 0), s = 52 * (1 + 0.05 * e);
    if (e > 0.01) { c.save(); c.globalAlpha *= e; c.fillStyle = 'rgba(255,255,255,.26)'; rr(c, x, y, 122, 86, 18); c.fill(); edge(c, x, y, 122, 86, 18, 0.8); c.restore(); }
    tile(c, id, x + 61 - s / 2, y + 34 - s / 2, s); c.save(); c.shadowColor = pale ? 'rgba(255,255,255,.95)' : 'rgba(0,10,40,.85)'; c.shadowBlur = 5 * G.k; c.shadowOffsetY = pale ? 0 : G.k; say(c, NAME[id], x + 61, y + 73, 12.5, 600, pale ? '#14171d' : '#fff', 'center'); c.restore(); hit(q, x, y, 122, 86); }); }
function deskBar(c, P) { const y = TBY, my = y + TB / 2; panel(c, 'bar', 12, y, 936, TB, 22); button(c, 'paw', 19, y + 6, 84, 32, 'Start', { icon: 'paw', main: true, acc: '#2f8cff', gs: 17 });
  if (P.win) { const n = NAME[P.win], w = wid(c, n, 13, 600) + 52; soft(c, 112, y + 6, w, 32, 16, 1); tile(c, P.win, 118, y + 11, 22); say(c, n, 147, my, 13, 600); }
  say(c, clk(), 930, my, 13, 600, G.T.ink, 'right'); }
// her menu: her name and picture, her apps, Log off (shuts what's open) and Turn off (away from the desk)
export const SM = { open: false, sel: 0 };
const SMW = 272, smH = P => 78 + P.icons.length * 46 + 56, smY = P => TBY - 8 - smH(P);
function smItems(P) { const y = smY(P), L = P.icons.map((id, i) => ({ x: 22, y: y + 72 + i * 46, w: SMW - 20, h: 44, id, k: 'app', s: NAME[id] })), by = y + smH(P) - 46; L.push({ x: 22, y: by, w: 122, h: 36, k: 'logoff', s: 'Log off' }, { x: 152, y: by, w: 122, h: 36, k: 'off', s: 'Turn off' }); return L; }
const smAt = (P, x, y) => smItems(P).findIndex(it => x > it.x && x < it.x + it.w && y > it.y && y < it.y + it.h);
const smShow = () => { SM.open = true; SM.sel = 0; ezSet('menu', 0); click(); };
function smAct(P, it) { SM.open = false; PC.dirty = true; if (it.k === 'off') { click(); stopAct(); return; } if (it.k === 'logoff') { if (P.win) closeWin(P); else click(); return; } goApp(P, it.id); }
function goApp(P, id) { if (P.win === id) return; if (P.win) closeWin(P, true); P.sel = Math.max(0, P.icons.indexOf(id)); openWin(P, id); }
function smKey(e, P) { const k = e.code, L = smItems(P), n = L.length;
  if (k === 'ArrowDown') SM.sel = (SM.sel + 1) % n; else if (k === 'ArrowUp') SM.sel = (SM.sel + n - 1) % n;
  else if (k === 'ArrowRight' || k === 'ArrowLeft') SM.sel = SM.sel === n - 2 ? n - 1 : n - 2;
  else if ((k === 'Enter' || k === 'Space' || k === 'KeyC' || k === 'NumpadEnter') && !e.repeat) { smAct(P, L[SM.sel]); return; } else return; click(); }
function emilyPic(c, x, y, s) { c.save(); ball(c, x + s / 2, y + s / 2, s / 2); c.clip(); c.fillStyle = grad(c, 0, y, 0, y + s, [[0, '#f6d7a8'], [1, '#e8a870']]); c.fillRect(x, y, s, s);
  c.fillStyle = '#5a3a26'; ell(c, x + s * 0.5, y + s * 0.52, s * 0.3, s * 0.34); c.fill(); c.fillStyle = '#3d7a8a'; ell(c, x + s * 0.5, y + s * 1.06, s * 0.4, s * 0.3); c.fill();
  c.fillStyle = '#e8b994'; ell(c, x + s * 0.5, y + s * 0.54, s * 0.2, s * 0.23); c.fill(); c.fillStyle = '#5a3a26'; c.beginPath(); c.ellipse(x + s * 0.5, y + s * 0.44, s * 0.23, s * 0.16, 0, PI, PI * 2); c.fill();
  c.fillStyle = '#2a1d16'; for (const e of [-1, 1]) { ell(c, x + s * (0.5 + e * 0.08), y + s * 0.55, s * 0.022, s * 0.028); c.fill(); }
  c.strokeStyle = '#a0584a'; c.lineWidth = s * 0.03; c.beginPath(); c.arc(x + s * 0.5, y + s * 0.6, s * 0.06, 0.3, PI - 0.3); c.stroke(); c.restore(); edge(c, x, y, s, s, s / 2, 0.9); c.lineWidth = 1; }/* (her picture: our own drawing) */
function startMenu(c, P) { const L = smItems(P), y = smY(P), v = ez('menu', 1, 22); c.save(); c.globalAlpha = Math.min(1, v * 1.4); c.translate(0, (1 - v) * 16); panel(c, 'menu', 12, y, SMW, smH(P), 22);
  emilyPic(c, 26, y + 16, 42); say(c, P.owner, 80, y + 37, 17, 600);
  L.forEach((it, i) => { const on = SM.sel === i; if (it.k === 'app') { if (on) { c.fillStyle = G.T.fillH; rr(c, it.x, it.y, it.w, it.h, 14); c.fill(); edge(c, it.x, it.y, it.w, it.h, 14, 0.9); } tile(c, it.id, it.x + 8, it.y + 6, 32); say(c, it.s, it.x + 52, it.y + 22, 14, 600); return; }
    soft(c, it.x, it.y, it.w, it.h, 18, on ? 1 : 0); glyph(c, it.k === 'off' ? 'power' : 'leave', it.x + 24, it.y + 18, 15, G.T.ink); say(c, it.s, it.x + 40, it.y + 18, 13, 600); }); c.restore(); }

// the screen: the wallpaper, his bar or her icons, the window (springing open, its last picture shrinking away as it shuts), his dock or her bar and menu, a note
const GH = { cv: null, t: 1, b: null };
const wbox = P => [WX - wdx(P), WY - wdy(P), WW, WH], full = P => P.win === 'stage' && !!STAGE_APP.full && STAGE_APP.full();
function ghost(P) { if (!PC.open || P !== PC.cur || P.winT < 0.2 || full(P)) return; const k = PC.k, [x, y, w, h] = wbox(P); GH.cv = mkc(w * k, h * k); GH.cv.getContext('2d').drawImage(CV, x * k, y * k, w * k, h * k, 0, 0, w * k, h * k); GH.b = [x, y, w, h]; GH.t = 0; }
function drawGhost(c) { if (!GH.cv) return; const u = GH.t / 0.16; if (u >= 1) { GH.cv = null; return; } const [x, y, w, h] = GH.b, s = 1 - 0.07 * u * u; c.save(); c.globalAlpha = (1 - u) ** 1.5; c.translate(x + w / 2, y + h / 2); c.scale(s, s); rr(c, -w / 2, -h / 2, w, h, WR); c.clip(); c.drawImage(GH.cv, -w / 2, -h / 2, w, h); c.restore(); }
function drawPC(P, c, k, live) { const mac = isMac(P), A = P.win && APPS[P.win]; frameFor(P, k, live); c.setTransform(1, 0, 0, 1, 0, 0);
  if (full(P)) { c.setTransform(k, 0, 0, k, 0, 0); A.draw(c, P, k, live); return; }/* (the stage's focus: the whole screen is the show) */
  c.drawImage(live ? bgLayer(P) : wpCv(P.id, WP[P.id], c.canvas.width, c.canvas.height, 'm'), 0, 0); c.setTransform(k, 0, 0, k, 0, 0);
  if (mac) macBar(c, P); else deskIcons(c, P, live);
  if (A) { const [x, y] = wbox(P), over = !!(A.over && A.over()), t = live ? P.winT : 9, dx = wdx(P), dy = wdy(P); c.save();
    if (t < 0.4) { const s = 1 - 0.09 * Math.exp(-15 * t) * Math.cos(11 * t), ox = mac ? LW / 2 : 75, oy = mac ? LH - 40 : ipos(P, P.sel)[1] + 40; c.globalAlpha = clamp(t / 0.1, 0, 1); c.translate(ox, oy); c.scale(s, s); c.translate(-ox, -oy); }
    panel(c, 'win', x, y, WW, WH, WR); c.translate(-dx, -dy); G.ox = dx; G.oy = dy;
    if (over) { c.save(); rr(c, WX, WY, WW, WH, WR); c.clip(); ink(true); A.draw(c, P, k, live); c.fillStyle = grad(c, 0, WY, 0, WY + 70, [[0, 'rgba(8,8,14,.5)'], [1, 'rgba(8,8,14,0)']]); c.fillRect(WX, WY, WW, 70); c.restore(); edge(c, WX, WY, WW, WH, WR); head(c, P, A); }
    else { head(c, P, A); A.draw(c, P, k, live); if (ZM.slip && P.win === 'zoomies') drawPaw(c); }
    ink(mac); G.ox = G.oy = 0; c.restore(); }
  if (live) drawGhost(c);
  if (mac) drawDock(c, P, live); else { deskBar(c, P); if (SM.open && live) startMenu(c, P); }
  if (PC.toastT > 0 && live) { const w = wid(c, PC.toast, 14, 600) + 44, y = P.win ? WY - wdy(P) + 4 : 48, cx = P.win ? WX - wdx(P) + WW / 2 : LW / 2; c.globalAlpha = clamp(PC.toastT / 0.3, 0, 1); panel(c, 'toast', cx - w / 2, y, w, 36, 18); say(c, PC.toast, cx, y + 18, 14, 600, G.T.ink, 'center'); c.globalAlpha = 1; }
  tips(c); if (live && P.win === 'a4') APPS.a4.place(WX - wdx(P), WY - wdy(P)); }
// a window's header: his closes at the left, hers at the right; the name (and what the app puts beside it, up to HRX)
const HL = WX + 48, HY = WY + HH / 2, HRX = P => isMac(P) ? WX + WW - 16 : WX + WW - 50, titleOf = P => { const A = APPS[P.win]; return A.title ? A.title() : NAME[P.win]; }, headEnd = (c, P) => HL + wid(c, titleOf(P), 15, 600);
function head(c, P, A) { const mac = isMac(P); round(c, 'x', mac ? WX + 27 : WX + WW - 27, HY, 12.5, 'close', { gs: 12, tip: 'Close' }); if (!mac) tile(c, P.win, WX + 13, HY - 13, 26); say(c, titleOf(P), HL, HY, 15, 600); if (A.head) A.head(c, P); }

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
function playStep(j, t) { for (let r = 0; r < 8; r++) if (BT.grid[r][j]) voice(r, t); for (let r = 0; r < 13; r++) if (KY.roll[r][j]) kVoice(12 * (KY.oct + 1) + r, t, KY.snd); }/* (Keys' roll plays on the same clock) */
function btPlay(on) { BT.play = on; BT.qs = -1; BT.next = 0; BT.q.length = 0; BT.clock = 1e9; BT.step = on ? 0 : -1; PC.dirty = true; if (!on) BT.fl.fill(0); }
function btTick(dt) { if (!BT.play) return; const sd = 60 / BT.bpm / 4, c = AU.ctx, live = !!(out() && c.state === 'running'); let moved = false;
  if (live) { if (!BT.next || BT.next < c.currentTime - 0.2) BT.next = c.currentTime + 0.04; while (BT.next < c.currentTime + 0.12) { BT.qs = (BT.qs + 1) % 16; playStep(BT.qs, BT.next); BT.q.push([BT.next, BT.qs]); BT.next += sd; }
    while (BT.q.length && BT.q[0][0] <= c.currentTime + 0.005) { BT.step = BT.q.shift()[1]; moved = true; } }
  else { BT.clock += dt; if (BT.clock > sd * 2) BT.clock = sd; while (BT.clock >= sd) { BT.clock -= sd; BT.qs = (BT.qs + 1) % 16; BT.step = BT.qs; moved = true; } }/* (no sound: the playhead keeps time on its own) */
  if (moved) { for (let r = 0; r < 8; r++) if (BT.grid[r][BT.step]) BT.fl[r] = 1; for (let r = 0; r < 13; r++) if (KY.roll[r][BT.step]) { KY.fl[r] = 1; KY.lit[r] = Math.max(KY.lit[r], 0.7); } }
  for (let r = 0; r < 8; r++) BT.fl[r] = Math.max(0, BT.fl[r] - dt * 5); }
const BTL = { top: BY + 6, rh: 41, x0: WX + 112, sw: 39.5, ty: BY + 376 }, bx = j => BTL.x0 + j * BTL.sw + (j >> 2) * 8;/* the grid's place (a breath between the beats), the transport's line */
const APPS = {};
APPS.stage = STAGE_APP; STAGE_APP.exit = () => PC.cur && closeWin(PC.cur);
APPS.a4 = a4App({ VIEW, CV, PC, WX, WY, WW, WH, BY, CXI, CWI, CHI, HY, LW, LH, headEnd, right: HRX, clock: () => clockStr(), close: () => PC.cur && closeWin(PC.cur) });/* (the web browser, js/pc/a4.js) */
APPS.beats = {
  head(c, P) { seg(c, 'bp', HRX(P) - 340, HY - 15, 340, 30, PRE.slice(0, 4).map(p => p.n), BT.pre < 4 ? BT.pre : -1); },
  draw(c, P, k, live) { const { top, rh, x0, sw, ty } = BTL;
    for (let r = 0; r < 8; r++) { const y = top + r * rh, [nm, col] = ROWS[r]; say(c, nm, WX + 26, y + rh / 2, 13, 600, BT.fl[r] > 0.05 ? mix(col, '#ffffff', 0.4) : G.T.ink);
      for (let j = 0; j < 16; j++) { const x = bx(j), on = BT.grid[r][j], now = BT.play && BT.step === j; if (on) { gelS(c, x + 2, y + 3, sw - 4, rh - 6, 10, col); if (now) { c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, x + 2, y + 3, sw - 4, rh - 6, 10); c.fill(); } } else { c.fillStyle = now ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.09)'; rr(c, x + 2, y + 3, sw - 4, rh - 6, 10); c.fill(); } } }
    if (live) { const [r, j] = BT.cur; ring(c, bx(j), top + r * rh + 1, sw, rh - 2, 12); hit('grid', x0, top, bx(15) + sw - x0, rh * 8); }
    stepper(c, 'bt', WX + 24, ty - 18, 148, 36, BT.bpm + ' BPM', ['Slower  -', 'Faster  =']); round(c, 'bplay', WX + WW / 2, ty, 25, BT.play ? 'stop' : 'play', { main: true, gs: 20, tip: BT.play ? 'Stop' : 'Play' });
    button(c, 'bclear', WX + WW - 24 - 88, ty - 18, 88, 36, 'Clear', { tip: 'Empty the grid  5' }); },
  key(e) { const k = e.code, [r, j] = BT.cur;
    if (k === 'ArrowUp') BT.cur[0] = (r + 7) % 8; else if (k === 'ArrowDown') BT.cur[0] = (r + 1) % 8; else if (k === 'ArrowLeft') BT.cur[1] = (j + 15) % 16; else if (k === 'ArrowRight') BT.cur[1] = (j + 1) % 16;
    else if (k === 'KeyC' || k === 'Enter') { if (!e.repeat) this.tog(r, j); }
    else if (k === 'Space') { if (!e.repeat) btPlay(!BT.play); }
    else if (k === 'Minus' || k === 'NumpadSubtract') this.tempo(-2); else if (k === 'Equal' || k === 'NumpadAdd') this.tempo(2);
    else if (/^Digit[1-5]$/.test(k)) { if (!e.repeat) preset(+k[5] - 1); } else return; PC.dirty = true; },
  tog(r, j) { BT.grid[r][j] ^= 1; if (BT.grid[r][j] && !BT.play && out()) voice(r, AU.ctx.currentTime + 0.01); BT.pre = -1; PC.dirty = true; },
  tempo(d) { BT.bpm = clamp(BT.bpm + d, 60, 170); PC.dirty = true; },
  click(x, y, P, id) { if (id === 'bplay') btPlay(!BT.play); else if (id === 'bt-') this.tempo(-2); else if (id === 'bt+') this.tempo(2); else if (id === 'bclear') preset(4); else if (id && /^bp\d/.test(id)) preset(+id[2]);
    else if (id === 'grid') { const r = Math.floor((y - BTL.top) / BTL.rh); let j = 15; while (j > 0 && x < bx(j)) j--; if (r >= 0 && r < 8) { BT.cur = [r, j]; this.tog(r, j); } } },
  hint: () => 'arrows move · c pad · space play · - = tempo · 1-5 presets · x close' };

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
const SHL = { gy: BY, rh: 24, hw: 40, ty: BY + 377 }, SHX = CXI, CW = [168, 81, 81, 81, 81, 81, 81, 80], cxs = j => { let x = SHX + SHL.hw; for (let q = 0; q < j; q++) x += CW[q]; return x; };/* the grid's top, a row, the row numbers, a column, the tabs */
const SHROWS = 14, num2 = (B, j) => { const v = B.cells[ref(1, j)]; return !!v && (v[0] === '=' || isFinite(+v)); };/* (a heading over numbers stands to the right as they do) */
function shMove(dr, dc) { SH.r = clamp(SH.r + dr, 0, NROW - 1); SH.c = clamp(SH.c + dc, 0, 7); if (SH.r < SH.top) SH.top = SH.r; if (SH.r >= SH.top + SHROWS) SH.top = SH.r - SHROWS + 1; }
function shCommit() { if (SH.edit === null) return; const B = SH.books[SH.si], rf = ref(SH.r, SH.c); if (SH.edit === '') delete B.cells[rf]; else B.cells[rf] = SH.edit; SH.edit = null; }
APPS.sheets = {
  head(c, P) { const B = SH.books[SH.si], cur = ref(SH.r, SH.c), x = headEnd(c, P) + 24, w = HRX(P) - x, raw = SH.edit !== null ? SH.edit : (B.cells[cur] || ''); field(c, x, HY - 15, w, 30, ''); say(c, cur, x + 16, HY, 13, 700, G.acc); c.fillStyle = G.T.line; c.fillRect(x + 48, HY - 8, 1, 16);
    c.save(); c.beginPath(); c.rect(x + 56, HY - 15, w - 72, 30); c.clip(); say(c, raw, x + 60, HY, 13, 500); if (SH.edit !== null && (performance.now() / 530 | 0) % 2 === 0) { c.fillStyle = G.acc; c.fillRect(x + 61 + c.measureText(raw).width, HY - 8, 1.6, 16); } c.restore(); },
  draw(c, P, k, live) { const B = SH.books[SH.si], { gy, rh, hw, ty } = SHL, x0 = SHX, cur = ref(SH.r, SH.c), H = rh * (SHROWS + 1) + 4, inV = SH.r >= SH.top && SH.r < SH.top + SHROWS, F = `12.5px ${SANS}`;
    card(c, x0, gy, CWI, H, 14, 'rgba(255,255,255,.88)'); c.save(); rr(c, x0, gy, CWI, H, 14); c.clip();
    // the column and the row you're in, lit; hairlines under the rows only
    c.fillStyle = fade(G.acc, 0.09); c.fillRect(cxs(SH.c), gy, CW[SH.c], rh); if (inV) c.fillRect(x0, gy + rh * (SH.r - SH.top + 1), hw, rh);
    for (let j = 0; j < 8; j++) say(c, COLS[j], cxs(j) + CW[j] / 2, gy + rh / 2, 11.5, 600, j === SH.c ? G.acc : G.T.ink2, 'center'); c.fillStyle = G.T.line; for (let i = 1; i <= SHROWS; i++) c.fillRect(x0 + (i === 1 ? 0 : 12), gy + rh * i, CWI - (i === 1 ? 0 : 24), 1);
    for (let i = 0; i < SHROWS; i++) { const r = SH.top + i; say(c, String(r + 1), x0 + hw / 2, gy + rh * (i + 1.5), 11.5, 600, r === SH.r ? G.acc : G.T.ink2, 'center'); }
    // the cells: numbers to the right, words to the left and over empty neighbours; the first row bold
    for (let i = 0; i < SHROWS; i++) { const r = SH.top + i, y = gy + rh + i * rh;
      for (let j = 0; j < 8; j++) { const rf = ref(r, j); if ((SH.edit !== null && rf === cur) || !B.cells[rf]) continue; const v = cellVal(B, rf, new Set()); if (v === null) continue; const isN = typeof v === 'number' || (r === 0 && j > 0 && num2(B, j)), s = typeof v === 'number' ? fmtN(v) : v;
        let w = CW[j]; if (!isN) for (let q = j + 1; q < 8 && !B.cells[ref(r, q)] && !(SH.edit !== null && ref(r, q) === cur); q++) w += CW[q];
        c.font = (r === 0 ? '700 ' : '500 ') + F; const cut = c.measureText(s).width > w - 14; if (cut) { c.save(); c.beginPath(); c.rect(cxs(j) + 1, y + 1, w - 2, rh - 2); c.clip(); }
        c.fillStyle = s[0] === '#' ? '#c0312a' : G.T.ink; c.textAlign = isN ? 'right' : 'left'; c.textBaseline = 'middle'; c.fillText(s, isN ? cxs(j) + CW[j] - 8 : cxs(j) + 8, y + rh / 2 + 0.5); if (cut) c.restore(); } }
    c.restore();
    // the chosen cell
    if (inV) { const x = cxs(SH.c), y = gy + rh + (SH.r - SH.top) * rh, ed = SH.edit !== null, w = ed ? Math.min(Math.max(CW[SH.c], wid(c, SH.edit, 12.5, 500) + 20), WX + WW - 12 - x) : CW[SH.c];
      if (ed) { c.fillStyle = '#fff'; rr(c, x, y, w, rh, 6); c.fill(); c.save(); c.beginPath(); c.rect(x, y, w, rh); c.clip(); say(c, SH.edit, x + 8, y + rh / 2, 12.5, 500); c.restore(); } c.strokeStyle = G.acc; c.lineWidth = 2; rr(c, x + 1, y + 1, w - 2, rh - 1, 6); c.stroke(); c.lineWidth = 1; }
    if (live) hit('cells', x0, gy + rh, CWI, H - rh); seg(c, 'st', WX + WW / 2 - 180, ty, 360, 30, SH.books.map(b => b.name), SH.si); },
  key(e) { const k = e.code, B = SH.books[SH.si];
    if (SH.edit !== null) { if (k === 'Enter' || k === 'NumpadEnter') { shCommit(); shMove(1, 0); } else if (k === 'Tab') { shCommit(); shMove(0, e.shiftKey ? -1 : 1); } else if (k === 'ArrowUp' || k === 'ArrowDown') { shCommit(); shMove(k === 'ArrowUp' ? -1 : 1, 0); }
      else if ((k === 'ArrowLeft' || k === 'ArrowRight') && SH.edit[0] !== '=') { shCommit(); shMove(0, k === 'ArrowLeft' ? -1 : 1); } else if (k === 'Backspace') SH.edit = SH.edit.slice(0, -1); else if (e.key && e.key.length === 1 && SH.edit.length < 120) SH.edit += e.key; PC.dirty = true; return; }
    if (k === 'ArrowUp') shMove(-1, 0); else if (k === 'ArrowDown') shMove(1, 0); else if (k === 'ArrowLeft') shMove(0, -1); else if (k === 'ArrowRight') shMove(0, 1); else if (k === 'Tab') shMove(0, e.shiftKey ? -1 : 1);
    else if (k === 'Enter' || k === 'NumpadEnter' || k === 'F2') SH.edit = B.cells[ref(SH.r, SH.c)] || ''; else if (k === 'Backspace' || k === 'Delete') delete B.cells[ref(SH.r, SH.c)];
    else if (k === 'PageDown' || k === 'PageUp') { SH.si = (SH.si + (k === 'PageDown' ? 1 : 2)) % 3; } else if (e.key && e.key.length === 1 && !e.altKey) SH.edit = e.key; PC.dirty = true; },
  click(x, y, P, id) { if (id && /^st\d/.test(id)) { shCommit(); SH.si = +id[2]; return; } if (id !== 'cells') return;
    let j = -1; for (let q = 0; q < 8; q++) if (x >= cxs(q) && x < cxs(q) + CW[q]) j = q; const i = Math.floor((y - SHL.gy - SHL.rh) / SHL.rh); if (j < 0 || i < 0 || i >= SHROWS) return; const r = SH.top + i, now = performance.now();
    if (r === SH.r && j === SH.c && SH.edit === null && now - SH.lastClick < 450) SH.edit = SH.books[SH.si].cells[ref(r, j)] || ''; else { shCommit(); SH.r = r; SH.c = j; } SH.lastClick = now; },
  wheel(dy) { SH.top = clamp(SH.top + Math.sign(dy) * 2, 0, NROW - SHROWS); },
  hint: () => SH.edit !== null ? 'type · enter done · arrows next cell' : 'arrows move · type to fill · = for a sum · page up page down sheet · x close' };

// ---------------------------------------------------------------- Zoomies (Emily's): opening it, the paw slips onto Nadia, and she picks up
const LINES = {/* the hour's lines (she's surprised, sees the dog, jokes about the random invite); {t}: the time said out loud */
  late: [["Hello? It's {t}. In the morning.", 'I thought something was wrong. I have one shoe on.', 'And it is... a dog. Hi, dog.', 'A surprise call at {t}, from a dog. Sure. Why not.'],
    ['Mm. Who is this. What time is it.', 'Oh, it is the dog. Hello, small one.', 'You randomly invited me to a call at {t}?', 'Okay. One minute. Then I am going back to sleep.'],
    ["Hi? Emily? Your face is very furry tonight.", "Wait. That's not Emily. That's the dog.", 'Nobody calls me at this hour. What a surprise.', 'Next time just send a text. Or a bark.']],
  dawn: [["Good morning? It's {t}. The birds aren't even up.", "Oh. It's the dog. Of course it's the dog.", 'I love a surprise call. Not before coffee.', 'Did you just invite me to a meeting? What is on the agenda, breakfast?'],
    ["Hey! I'm up, I'm up. Sort of.", 'Who is this little face? Is that the dog?', 'This is the earliest anyone has ever randomly invited me to anything.', 'You get one minute. Then I need toast.'],
    ['Hello from my kitchen at {t}. What a surprise.', 'Hi, dog. Did you press every button again?', "You're the only one who would call me this early. And you can't even talk."]],
  morning: [["Oh! Hi! I wasn't expecting a call this morning.", "Is that... a dog? On Emily's computer?", 'Did you just invite me to a video call? Bold.', "I respect it. I'm making eggs. You can watch."],
    ["Morning! Hang on, my camera's crooked.", 'Hello? Oh. A dog called me. What a surprise.', 'Emily, if you can hear me, your dog is booking meetings.', "It's fine. My half past nine got cancelled anyway."],
    ['Hey you! What a nice surprise. Wait.', "That's a nose. A big wet nose, right on the camera.", 'Did the dog call me? Out of everyone in that phone?', "I'm honoured. Hi, sweet pea."]],
  lunch: [["Hi! You caught me mid sandwich.", 'Is that the dog? Are you here for the sandwich?', "You can't just invite me to a random lunch call. Okay, you can.", 'No, you cannot have any. Not through the screen.'],
    ['Oh, a surprise lunch date! Who is it?', "It's the dog. My lunch date is the dog.", "Best random invite I've had all week, honestly.", 'Tell Emily I said hi. And to lock her computer.'],
    ["Hello? I'm on my break. What's up?", 'Oh! A dog. Hello! What a surprise.', "Did you call me on purpose? You look like you didn't.", 'Lunch with a dog beats lunch with my boss.']],
  afternoon: [["Hi! I'm at work, I have like two minutes.", 'Wait. Is the dog calling me?', 'A random invite in the middle of the day. Everyone saw it pop up.', 'My boss is right there. Hi, dog. Okay, one more minute.'],
    ['Oh! This is a surprise. Is everything okay?', "That's a dog. That is very clearly a dog.", 'I told my whole team I had an urgent call. It is a dog.', 'Worth it. Look at those ears.'],
    ["Hey! I'm in the middle of a spreadsheet. Oh, it's you.", 'Hi, dog! Did you sit on the keyboard?', 'Calling people out of nowhere. Very office of you.', "You'd make a great manager."]],
  evening: [['Hey! What a nice surprise. I was just making dinner.', "Oh, it's the dog! Hi, cutie!", "Did you just call me? I'm in my socks.", "Okay, I'm staying. This is better than my show."],
    ['Hello? Emily? Oh. Hi, dog.', 'A surprise call, on a quiet evening, from a dog.', "I don't even get invites from people. Thank you.", 'Do you want to see my plants? No? Fair.'],
    ['Oh! Hi! I almost didn\'t pick up. Unknown dog.', 'Is that you, little one? You found the call button.', 'Of everyone you could call, you picked me.', "I'm telling everyone about this."]],
  lateeve: [["Hi? It's {t}. Is everything okay?", "Oh, it's a dog. Everything is okay.", "You don't just invite someone to a call at {t}. Unless you're a dog, I guess.", 'I was about to sleep. Now I am wide awake. Thanks.'],
    ["Hello? I'm in bed. What a surprise.", 'Hi, dog. Are you up late too?', 'A late night call from a dog. Going in my diary.', 'Okay, a little longer. Then we both go to bed.']] };
const BARK = ['Did you just bark at me?', 'Woof to you too.', 'Okay, that was loud. Hi.', "I don't speak dog. But I agree.", "Is that a yes? I'll take it as a yes.", 'Bless you. Was that a sneeze?'], BARK_N = ['Shh! My neighbours are asleep!', "Shh. Inside voice. It's the middle of the night."];
const BYE = { late: ['Okay. Goodnight, dog.', 'Bye, dog. Go back to sleep.'], dawn: ['Okay, coffee time. Bye, dog.', 'Bye, little one. Have a good day.'], morning: ['Okay, bye, dog.', 'I have to go. Bye, sweet pea.'],
  lunch: ['Break is over. Bye, dog.', 'Okay, bye, dog. Enjoy your day.'], afternoon: ['Okay, I have to go. Bye, dog.', 'My meeting is starting. Bye, dog.'], evening: ['Dinner is burning. Bye, dog!', 'Okay, bye, dog.'], lateeve: ['Okay. Bye, dog. Sleep well.', 'Goodnight, dog.'] };
const bucket = h => h < 5 ? 'late' : h < 8 ? 'dawn' : h < 12 ? 'morning' : h < 14 ? 'lunch' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'lateeve';
export const ZM = { ph: 'list', t: 0, slip: false, b: 'evening', q: [], line: null, lt: 0, typed: 0, last: {}, lastB: -1, barkT: 0, surpT: 0, ringN: 0, callT: 0, blinkT: 2, blink: 0, mouth: 0, sleepy: 0, babT: 0, paw: [0, 0], ripple: -1,
  bye: false, endT: 0, endS: 0, who: '', laughT: 0, leanT: 0, glT: 3, gl: 0, glX: 1, glY: 0, hic: 0, hicT: 7,
  mk: 'smile', mT: 0, nT: 0,
  pose: { yaw: 0, pitch: 0, roll: 0, hy: 0, sh: 0, ha: 0, hv: 0, ay: 0, aa: 0, nd: 0, lx: 0, ly: 0, brow: 0, sp: 0, sE: 9, wE: -1, eye: 'open', mo: 'smile' } };
const pick = (A, not) => { if (A.length < 2) return 0; let i; do i = (Math.random() * A.length) | 0; while (i === not); return i; };
function zmStart() { Object.assign(ZM, { ph: 'list', t: 0, slip: true, q: [], line: null, barkT: 0, surpT: 0, ringN: 0, callT: 0, ripple: -1, bye: false, endT: 0, laughT: 0, leanT: 0 }); ZM.b = bucket(hourNow()); }
function zmConnect() { ZM.ph = 'call'; ZM.callT = 0; ZM.sleepy = ZM.b === 'late' ? 6 : ZM.b === 'lateeve' || ZM.b === 'dawn' ? 2.5 : 0; ZM.bye = false; ZM.endT = 0; ZM.leanT = 2.6; ZM.hic = 0; ZM.hicT = 5 + Math.random() * 5;
  const V = LINES[ZM.b], vi = pick(V, ZM.last[ZM.b] ?? -1); ZM.last[ZM.b] = vi; const t = spoken(); ZM.q = V[vi].map(s => s.replaceAll('{t}', t)); ZM.lt = -1.1; ZM.surpT = 1.2; if (!mb([[MBOX.c5, 0, 1], [MBOX.g5, 0.1, 0.9]])) { tone(660, 0.12, 0.03, 'sine'); tone(990, 0.16, 0.03, 'sine', 0.1); } }
function zmSay(s, front) { if (front) ZM.q.unshift(s); else ZM.q.push(s); }
function zmBark() { if (ZM.ph !== 'call' || ZM.barkT > 0.4) return; ZM.barkT = 1; dog.happyT = Math.max(dog.happyT || 0, 1.5); doBark(); countBark();/* (the game's own bark: her jaw, ears and head in the live view, the ring, the sound) */
  const night = ZM.b === 'late' || ZM.b === 'lateeve', A = night && Math.random() < 0.6 ? BARK_N : BARK, i = pick(A, A === BARK ? ZM.lastB : -1); if (A === BARK) ZM.lastB = i; ZM.surpT = 0.9; ZM.leanT = 1.1; if (A === BARK && Math.random() < 0.7) ZM.laughT = 1.4; zmSay(A[i], true); }
// the call ends (she hangs up after her goodbye, or C / the red button): the call-ended card, then back to the list; quiet when the window's closing anyway
function zmHang(show, who = 'you') { const s = Math.floor(ZM.callT), had = ZM.ph === 'call'; ZM.slip = false; ZM.q = []; ZM.line = null; ZM.mouth = 0; if (!mb([[MBOX.ds5, 0, 1], [MBOX.as4, 0.12, 0.9]])) { tone(520, 0.14, 0.03, 'sine'); tone(390, 0.18, 0.03, 'sine', 0.12); } selfFree();
  if (show) { ZM.ph = 'ended'; ZM.endT = 0; ZM.endS = had ? s : -1; ZM.who = who; } else ZM.ph = 'list'; return had ? s : -1; }
function zmTick(dt) { ZM.t += dt; ZM.barkT = Math.max(0, ZM.barkT - dt); ZM.surpT = Math.max(0, ZM.surpT - dt); ZM.sleepy = Math.max(0, ZM.sleepy - dt);
  if (ZM.ph === 'list' && ZM.slip) {/* the paw: drifting to the corner, a slip, a click on Nadia's call */
    const t = ZM.t, A = [WX + 560, BY + 340], B = [ZCB[0] + 30, BY + 16], C = [ZCB[0] + 46, zrow(0) + 40]; let p;
    if (t < 1.1) { const e = t / 1.1, s = e * e * (3 - 2 * e); p = [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s + Math.sin(e * PI) * 30]; }
    else if (t < 1.35) { const e = (t - 1.1) / 0.25; p = [B[0] + (C[0] - B[0]) * e * e, B[1] + (C[1] - B[1]) * e * e]; } else p = C;
    ZM.paw = p; if (t > 1.38 && ZM.ripple < 0) { ZM.ripple = 0; click(); } if (ZM.ripple >= 0) ZM.ripple += dt; if (t > 1.9) { ZM.ph = 'ring'; ZM.t = 0; ZM.slip = false; } }
  else if (ZM.ph === 'ring') { if (ZM.t > ZM.ringN * 1.6 + 0.15) { ZM.ringN++; if (!mb([[MBOX.g5, 0, 1], [MBOX.ds5, 0.24, 0.9]])) { tone(880, 0.22, 0.03, 'sine'); tone(660, 0.3, 0.03, 'sine', 0.24); } } if (ZM.t > 4.4) zmConnect(); }
  else if (ZM.ph === 'ended') { ZM.endT += dt; if (ZM.endT > 2.8) ZM.ph = 'list'; }
  else if (ZM.ph === 'call') { ZM.callT += dt;
    if ((ZM.blinkT -= dt) < 0) { ZM.blink = 0.16; ZM.blinkT = 2.2 + Math.random() * 3.4; if (Math.random() < 0.15) ZM.blinkT = 0.25; } ZM.blink = Math.max(0, ZM.blink - dt);
    if (ZM.line) { const n = ZM.line.length; if (ZM.typed < n) { ZM.typed = Math.min(n, ZM.typed + dt * 38); if ((ZM.babT -= dt) < 0) { ZM.babT = 0.075 + Math.random() * 0.03; tone(260 + Math.random() * 170, 0.05, 0.011, 'triangle'); } }
      else if ((ZM.lt += dt) > 0.9 + n * 0.02) { ZM.line = null; ZM.lt = 0; } }
    else { ZM.lt += dt; if (ZM.q.length && ZM.lt > 0.35) { ZM.line = ZM.q.shift(); ZM.typed = 0; ZM.lt = 0; }
      else if (!ZM.q.length && !ZM.bye && ZM.lt > 0.5) { ZM.bye = true; const L = BYE[ZM.b]; zmSay(L[(Math.random() * L.length) | 0]); }/* (her lines said: goodbye, */
      else if (!ZM.q.length && ZM.bye && (ZM.endT += dt) > 0.7) { zmHang(true, 'her'); return; } }/* and she hangs up) */
    const talking = ZM.line && ZM.typed < ZM.line.length; ZM.mouth = talking ? 1 : 0;
    if (talking) { if ((ZM.mT -= dt) < 0) { ZM.mT = 0.075 + Math.random() * 0.06; let k; do k = MSH[(Math.random() * MSH.length) | 0]; while (k === ZM.mk); ZM.mk = k; } } else ZM.mk = 'smile';/* (her mouth as she talks: a few drawn shapes swapped on a beat, never stretched) */
    // her pose, on springs (eased in and out, a little overshoot): breathing, small turns, glances (the eyes first, the head after), nods as she talks,
    // a pop of surprise (a dip, then up), a laugh in beats, leaning in to look, a wave goodbye; a hiccup in the stream now and then
    const Q = ZM.pose, t = ZM.callT; if ((ZM.glT -= dt) < 0) { ZM.glT = 3.5 + Math.random() * 5; ZM.gl = 0.7 + Math.random() * 0.6; ZM.glX = Math.random() < 0.5 ? -1 : 1; ZM.glY = Math.random() < 0.35 ? 0.7 : -0.15; } ZM.gl = Math.max(0, ZM.gl - dt);
    ZM.laughT = Math.max(0, ZM.laughT - dt); ZM.leanT = Math.max(0, ZM.leanT - dt); if ((ZM.hicT -= dt) < 0) { ZM.hic = 0.22; ZM.hicT = 7 + Math.random() * 9; } ZM.hic = Math.max(0, ZM.hic - dt);
    if (ZM.surpT > Q.sp + 0.05) Q.sE = 0; else Q.sE += dt; Q.sp = ZM.surpT; Q.wE = ZM.bye ? (Q.wE < 0 ? 0 : Q.wE + dt) : -1;
    const sE = Q.sE, pre = ZM.surpT > 0 && sE < 0.09, pop = ZM.surpT > 0 && !pre && sE < (ZM.laughT > 0 ? 0.3 : 0.75), lau = ZM.laughT > 0 && sE > 0.3, lean = ZM.leanT > 0, wv = Q.wE >= 0 && Q.wE < 2.6, g = ZM.gl > 0 && !talking && !lean ? 1 : 0, br = Math.sin(t * 1.7);
    if (talking) { if ((ZM.nT -= dt) < 0) { ZM.nT = 0.3 + Math.random() * 0.35; Q.nd = Q.nd > 0 ? 0 : 0.04 + Math.random() * 0.05; } } else Q.nd = 0;
    const beat = lau ? (Math.floor(ZM.laughT / 0.15) % 2 ? -3.4 : 1.4) : 0;/* (ha, ha, ha: the head and shoulders hop between two poses) */
    const T = { yaw: Math.sin(t * 0.41) * 0.06 + Math.sin(t * 1.13 + 1) * 0.02 + g * ZM.glX * 0.2 - (wv ? 0.08 : 0), pitch: Math.sin(t * 0.33) * 0.04 + Q.nd + g * ZM.glY * 0.14 - (lau ? 0.14 : 0) - (pop ? 0.06 : 0) + (lean ? 0.06 : 0),
      roll: Math.sin(t * 0.27 + 2) * 0.04 + (lean ? 0.14 : 0) - (lau ? 0.07 : 0) + (wv ? 0.1 : 0), hy: br * 0.8 + (pre ? 6 : pop ? -7 : 0) + beat + (lean ? 7 : 0), sh: br * 1.6 + beat * 0.5 + (pre ? 2 : pop ? -3 : 0) - (lean ? 4 : 0),
      brow: pop ? 1 : lean ? 0.4 : talking ? Q.nd * 4 : 0, ay: wv ? 1 : 0, aa: wv && Q.wE > 0.35 && Q.wE < 2.1 ? (Math.floor(Q.wE / 0.21) % 2 ? 0.34 : -0.3) : 0 };
    const n = Math.max(1, Math.ceil(dt * 60)), d = dt / n;
    for (let i = 0; i < n; i++) { spr(Q, 'yaw', T.yaw, 1.6, 0.75, d); spr(Q, 'pitch', T.pitch, 2.2, 0.6, d); spr(Q, 'roll', T.roll, 1.8, 0.6, d); spr(Q, 'hy', T.hy, 4.2, 0.42, d); spr(Q, 'sh', T.sh, 3, 0.55, d);
      spr(Q, 'brow', T.brow, 5, 0.45, d); spr(Q, 'ha', Q.roll, 2.4, 0.3, d); spr(Q, 'hv', Q.hy, 3.2, 0.3, d); spr(Q, 'ay', T.ay, 2.6, 0.55, d); spr(Q, 'aa', T.aa, 4.6, 0.42, d); }/* (ha, hv: the hair, a beat behind the head) */
    Q.lx = damp(Q.lx, lean || pop ? 0 : g * ZM.glX * 0.9 + Math.sin(t * 0.53) * 0.15, 26, dt); Q.ly = damp(Q.ly, lean || pop ? 0 : g * ZM.glY * 0.8, 26, dt);
    const bp = ZM.blink > 0 ? 1 - ZM.blink / 0.16 : -1;/* (the eyes and the mouth: drawn shapes swapped whole; a three-frame blink, half, shut, half) */
    Q.eye = bp >= 0 ? (bp < 0.28 || bp > 0.72 ? 'half' : 'shut') : pre ? 'shut' : pop ? 'wide' : lau || (wv && Q.wE > 0.2 && Q.wE < 1.3) ? 'happy' : ZM.sleepy > 0 ? 'half' : 'open';
    Q.mo = pre ? 'flat' : pop && sE < 0.5 ? 'O' : lau ? 'laugh' : talking ? ZM.mk : ZM.sleepy > 0 ? 'flat' : wv ? 'grin' : 'smile'; } }
function drawPaw(c) { const [x, y] = ZM.paw; if (ZM.ripple >= 0 && ZM.ripple < 0.5) { c.strokeStyle = `rgba(242,169,59,${1 - ZM.ripple * 2})`; c.lineWidth = 3; ell(c, x, y, 8 + ZM.ripple * 60, 8 + ZM.ripple * 60); c.stroke(); c.lineWidth = 1; }
  if (ZM.t > 1.1 && ZM.t < 1.4) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 8 - i * 7, y - 30 - i * 4); c.lineTo(x - 24 - i * 7, y - 60 - i * 4); c.stroke(); } c.lineWidth = 1; }
  c.save(); c.translate(x, y); c.rotate(-0.35 + (ZM.t > 1.1 && ZM.t < 1.4 ? 0.5 : 0)); c.fillStyle = '#f7efe4'; c.strokeStyle = '#1d1a1a'; c.lineWidth = 2; ell(c, 0, 8, 13, 11); c.fill(); c.stroke();
  for (const [dx, dy] of [[-12, -6], [-4, -12], [5, -12], [13, -6]]) { ell(c, dx, dy, 5, 6); c.fill(); c.stroke(); } c.restore(); c.lineWidth = 1; }
// Nadia on her webcam: head and shoulders drawn like the town's people, her room out of focus behind her, the stream's softness and grain
const ROOM = { late: 'bed', lateeve: 'bed', dawn: 'dawn', morning: 'kitchen', lunch: 'kitchen', afternoon: 'office', evening: 'living' };
const FIT = { late: ['#b9a2cf', '#8a73a6', 'hood'], lateeve: ['#a3b8d2', '#7a90ac', 'tee'], dawn: ['#d9ccba', '#ab9d8a', 'robe'], morning: ['#e2b04a', '#b5862a', 'knit'], lunch: ['#c95a4c', '#983f35', 'tee'], afternoon: ['#4f8f8a', '#346a66', 'shirt'], evening: ['#b8664e', '#874835', 'knit'] };
const INK = '#221d1c', SK = ['#c88d6b', '#9d6449', '#e9b898'], HR = ['#2a1b14', '#140c09', '#3d291f'];
const fmode = () => { const x = FLATU.uMode.value.x; return x > 1.5 ? 2 : x > 0.5 ? 1 : 0; };/* the looks that make people white with a black line (1: Nuit claire, Minuit by day) or black with a white one (2: Minuit by night) */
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
const CAM = { bg: null, bgK: '', lo: null, fg: null, nz: [], nzI: 0 };
function noiseCv() { if (!CAM.nz.length) for (let n = 0; n < 4; n++) { const v = mkc(200, 104), x = v.getContext('2d'), im = x.createImageData(200, 104), d = im.data; for (let i = 0; i < d.length; i += 4) { const q = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = q; d[i + 3] = 255; } x.putImageData(im, 0, 0); CAM.nz.push(v); }
  CAM.nzI = (CAM.nzI + 1) % 4; return CAM.nz[CAM.nzI]; }
function camBg(b, w, h, k) { const key = b + w + 'x' + h + k; if (CAM.bgK === key) return CAM.bg; const bw = Math.round(w * k * 0.5), bh = Math.round(h * k * 0.5), v = CAM.bg && CAM.bg.width === bw && CAM.bg.height === bh ? CAM.bg : mkc(bw, bh), x = v.getContext('2d');
  const s = mkc(bw, bh), sx = s.getContext('2d'); sx.setTransform(bw / w, 0, 0, bh / h, 0, 0); room(sx, 0, 0, w, h, b, 0);
  if (b === 'late' || b === 'lateeve') { sx.fillStyle = 'rgba(6,6,18,.38)'; sx.fillRect(0, 0, w, h); }/* (the room dark round the screen's light) */
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, bw, bh); x.filter = `blur(${Math.max(2, bw / 140).toFixed(1)}px)`; x.drawImage(s, -bw * 0.03, -bh * 0.03, bw * 1.06, bh * 1.06); x.filter = 'none'; CAM.bg = v; CAM.bgK = key; return v; }
// her, into g (the tile's own units, w × h), drawn like the town's people (chars2d.js): flat colour, a dark line, one shade; a big round head
// (wider than tall, full cheeks), dot eyes with a catchlight, a button nose, a small mouth, rosy cheeks, round glasses, a bob with a scalloped fringe.
// A clean rig: every part rigid (the head tilts on the neck, turns by sliding its features, the hair swings from its roots), never bent or stretched.
// fm: 0 painted, 1 white with a black line, 2 black with a white one
const NS = { sk: '#e2b592', skS: '#c99579', hr: '#3d271b', hrS: '#281810', hrL: 'rgba(255,228,204,.34)', bl: 'rgba(240,108,116,.4)', tg: '#dc5a62', mask: '#8d78b6', maskS: '#6f5c96' };
const MSH = ['grin', 'o', 'open', 'smile', 'e', 'grin'];
const spr = (Q, k, to, f, z, dt) => { const w = 2 * PI * f, v = (Q[k + 'V'] || 0) + (w * w * (to - Q[k]) - 2 * z * w * (Q[k + 'V'] || 0)) * dt; Q[k + 'V'] = v; Q[k] += v * dt; };/* (a spring: f its speed, z how soon it settles) */
function person(g, w, h, b, t, fm) { const u = h / 380, Q = ZM.pose, [top, top2, kind] = FIT[b], night = b === 'late' || b === 'lateeve', up = b === 'late';
  const ink = fm === 2 ? '#efede8' : fm ? '#141114' : INK, flat = fm === 1 ? '#f7f5f0' : '#0b0b0e', LW = 2.8 * u, FW = 2.9 * u, m = 790 * u, M = v => v * m;
  const E = (x, y, rx, ry, a = 0) => { g.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, PI * 2); };
  const lin = (x0, y0, x1, y1, S) => { const G = g.createLinearGradient(x0, y0, x1, y1); S.forEach(([o, c]) => G.addColorStop(o, c)); return G; }, rad = (x0, y0, r, S) => { const G = g.createRadialGradient(x0, y0, 0, x0, y0, r); S.forEach(([o, c]) => G.addColorStop(o, c)); return G; };
  /* a part: its line stroked double under the fill (only the outside shows, joined shapes read as one), its colour, its shade (the part less a copy nudged toward the light) */
  const part = (path, f, sh, sx = 0.018, sy = 0.016, lw = LW) => { g.beginPath(); path(0, 0); g.strokeStyle = ink; g.lineWidth = lw * 2; g.stroke(); g.fillStyle = fm ? flat : f; g.fill();
    if (!fm && sh) { g.save(); g.clip(); g.fillStyle = sh; g.fillRect(-1e4, -1e4, 2e4, 2e4); g.beginPath(); path(-M(sx), -M(sy)); g.fillStyle = f; g.fill(); g.restore(); } };
  const band = (path, f, wd) => { g.beginPath(); path(); g.strokeStyle = ink; g.lineWidth = wd + LW * 2; g.stroke(); g.strokeStyle = fm ? flat : f; g.lineWidth = wd; g.stroke(); };
  const cx = w * 0.5, bx = cx + Q.yaw * 12 * u, by = h - 118 * u + Q.sh * u, px = bx + Q.yaw * 10 * u, py = by - 4 * u + Q.hy * u, ro = Q.roll;
  const hx = px + Math.sin(ro) * M(0.152), hy = py - Math.cos(ro) * M(0.152) + Q.pitch * 6 * u, fz = z => Q.yaw * M(z), fp = z => Q.pitch * M(z) * 0.8;/* (the head on a pivot at the neck; its features slide as it turns, by how far forward they sit) */
  const nd = { hood: 10, tee: 22, robe: 70, knit: 12, shirt: 30 }[kind] * u, HF = () => { g.save(); g.translate(hx, hy); g.rotate(ro); };
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  // the hair behind: a bob to the chin (up in a bun at night)
  HF(); part(up ? (o, p) => E(o, p - M(0.004), M(0.127), M(0.123)) : (o, p) => { g.moveTo(o - M(0.132), p + M(0.005)); g.bezierCurveTo(o - M(0.135), p - M(0.17), o + M(0.135), p - M(0.17), o + M(0.132), p + M(0.005));
    g.bezierCurveTo(o + M(0.135), p + M(0.06), o + M(0.142), p + M(0.1), o + M(0.12), p + M(0.114)); g.quadraticCurveTo(o + M(0.096), p + M(0.124), o + M(0.08), p + M(0.1)); g.lineTo(o - M(0.08), p + M(0.1));
    g.quadraticCurveTo(o - M(0.096), p + M(0.124), o - M(0.12), p + M(0.114)); g.bezierCurveTo(o - M(0.142), p + M(0.1), o - M(0.135), p + M(0.06), o - M(0.132), p + M(0.005)); g.closePath(); }, NS.hr, NS.hrS, 0.01, 0.012); g.restore();
  // the neck (the jaw's shadow on it), the shoulders, a neckline by what she's wearing
  part((o, p) => { g.moveTo(px + o - 24 * u, py + p - 44 * u); g.lineTo(px + o + 24 * u, py + p - 44 * u); g.lineTo(bx + o + 25 * u, by + p + 4 * u); g.lineTo(bx + o + 34 * u, by + p + nd + 8 * u); g.lineTo(bx + o - 34 * u, by + p + nd + 8 * u); g.lineTo(bx + o - 25 * u, by + p + 4 * u); g.closePath(); }, NS.sk, NS.skS, 0.004, -0.03);
  part((o, p) => { g.moveTo(bx + o - 30 * u, by + p); g.quadraticCurveTo(bx + o - 100 * u, by + p, bx + o - 138 * u, by + p + 34 * u); g.quadraticCurveTo(bx + o - 170 * u, by + p + 64 * u, bx + o - 178 * u, h + 30 * u); g.lineTo(bx + o + 178 * u, h + 30 * u);
    g.quadraticCurveTo(bx + o + 170 * u, by + p + 64 * u, bx + o + 138 * u, by + p + 34 * u); g.quadraticCurveTo(bx + o + 100 * u, by + p, bx + o + 30 * u, by + p);
    if (kind === 'robe' || kind === 'shirt') g.lineTo(bx + o, by + p + nd); else g.quadraticCurveTo(bx + o, by + p + nd * 2, bx + o - 30 * u, by + p); g.closePath(); }, top, top2, 0.03, 0.022);
  if (kind === 'knit' || kind === 'hood') band(() => { g.moveTo(bx - 33 * u, by - 1 * u); g.quadraticCurveTo(bx, by + nd * 2 + 6 * u, bx + 33 * u, by - 1 * u); }, top2, 6 * u);
  if (kind === 'hood') for (const e of [-1, 1]) { band(() => { g.moveTo(bx + e * 16 * u, by + 16 * u); g.quadraticCurveTo(bx + e * 20 * u, by + 50 * u, bx + e * 17 * u, by + 76 * u); }, '#efe8f6', 2.6 * u); g.beginPath(); E(bx + e * 17 * u, by + 80 * u, 3.4 * u, 4.4 * u); g.fillStyle = ink; g.fill(); }
  if (kind === 'shirt') for (const e of [-1, 1]) part((o, p) => { g.moveTo(bx + o + e * 31 * u, by + p - 2 * u); g.lineTo(bx + o + e * 3 * u, by + p + nd + 2 * u); g.lineTo(bx + o + e * 50 * u, by + p + 22 * u); g.closePath(); }, '#f4f2ec', '#d6d2ca', 0.006, 0.008);
  if (kind === 'robe') { band(() => { g.moveTo(bx - 30 * u, by); g.lineTo(bx + 4 * u, by + nd); }, top2, 9 * u); band(() => { g.moveTo(bx + 30 * u, by); g.lineTo(bx - 4 * u, by + nd + 26 * u); }, top2, 9 * u); }
  // the head: ears, a round skull and full cheeks as one shape
  HF();
  for (const e of [-1, 1]) { const ex = M(e * 0.113) - fz(0.02) * 0.5; part((o, p) => E(ex + o, M(0.035) + p, M(0.022), M(0.029)), NS.sk, NS.skS, 0.006, 0.006); g.beginPath(); g.arc(ex - e * M(0.003), M(0.036), M(0.01), e > 0 ? -1.3 : PI - 1.3, e > 0 ? 1.3 : PI + 1.3); g.strokeStyle = ink; g.lineWidth = FW * 0.8; g.stroke();
    if (b === 'afternoon') part((o, p) => E(ex + o + e * M(0.004), M(0.068) + p, M(0.008), M(0.008)), '#f6f4f0', '#d8d4ce', 0.003, 0.003); }
  part((o, p) => { E(o, p, M(0.116), M(0.11)); E(o, p + M(0.047), M(0.098), M(0.072)); }, NS.sk, NS.skS, 0.02, 0.016);
  // the face: rosy cheeks, the eyes (open, half, shut, happy, wide), the brows, the nose, the mouth, the glasses
  if (!fm) { g.fillStyle = NS.bl; for (const e of [-1, 1]) { g.beginPath(); E(M(e * 0.074) + fz(0.09), M(0.06) + fp(0.09), M(0.02), M(0.012)); g.fill(); } }
  const gx = fz(0.11), gy = M(0.026) + fp(0.11);
  if (!fm) { g.fillStyle = night ? 'rgba(190,210,255,.16)' : 'rgba(255,255,255,.1)'; for (const e of [-1, 1]) { g.beginPath(); E(M(e * 0.047) + gx, gy, M(0.029), M(0.027)); g.fill(); } }
  const k = Q.eye, hl = fm ? flat : '#fff'; g.lineWidth = FW * 1.15;
  for (const e of [-1, 1]) { const ex = M(e * 0.047) + fz(0.1) + Q.lx * M(0.005), ey = M(0.028) + fp(0.1) + Q.ly * M(0.004); g.fillStyle = g.strokeStyle = ink;
    if (k === 'open' || k === 'half') { g.save(); if (k === 'half') { g.beginPath(); g.rect(ex - M(0.03), ey - M(0.003), M(0.06), M(0.04)); g.clip(); } g.beginPath(); E(ex, ey, M(0.0165), M(0.021)); g.fill(); g.fillStyle = hl; g.beginPath();
      if (k === 'open') E(ex - M(0.005), ey - M(0.007), M(0.0062), M(0.0062)); else E(ex - M(0.005), ey + M(0.003), M(0.0042), M(0.0042)); g.fill(); g.restore();
      if (k === 'half') { g.beginPath(); g.moveTo(ex - M(0.021), ey - M(0.003)); g.lineTo(ex + M(0.021), ey - M(0.003)); g.stroke(); } }
    else if (k === 'wide') { g.beginPath(); E(ex, ey, M(0.021), M(0.022)); g.fillStyle = fm ? flat : '#f6f2ea'; g.fill(); g.lineWidth = FW * 0.8; g.stroke(); g.lineWidth = FW * 1.15; g.fillStyle = ink; g.beginPath(); E(ex, ey + M(0.002), M(0.011), M(0.013)); g.fill();
      g.fillStyle = hl; g.beginPath(); E(ex - M(0.004), ey - M(0.002), M(0.004), M(0.004)); g.fill(); }
    else { g.beginPath(); if (k === 'shut') { g.moveTo(ex - M(0.019), ey - M(0.001)); g.quadraticCurveTo(ex, ey + M(0.013), ex + M(0.019), ey - M(0.001)); } else { g.moveTo(ex - M(0.019), ey + M(0.008)); g.quadraticCurveTo(ex, ey - M(0.017), ex + M(0.019), ey + M(0.008)); } g.stroke(); }
    if (k === 'open' || k === 'wide') { g.beginPath(); g.moveTo(ex + e * M(0.014), ey - M(0.016)); g.lineTo(ex + e * M(0.023), ey - M(0.022)); g.lineWidth = FW * 0.8; g.stroke(); g.lineWidth = FW * 1.15; }/* (a lash at the outer corner) */
    const bx2 = M(e * 0.047) + fz(0.1), by2 = M(0.028 - 0.043 - Q.brow * 0.012) + fp(0.1);/* (the brows: up when she's surprised, the inner end a touch higher) */
    g.beginPath(); g.moveTo(bx2 - e * M(0.017), by2 - Q.brow * M(0.004)); g.quadraticCurveTo(bx2, by2 - M(0.006), bx2 + e * M(0.02), by2 + M(0.002)); g.lineWidth = FW; g.stroke(); g.lineWidth = FW * 1.15; }
  g.beginPath(); g.ellipse(fz(0.115), M(0.048) + fp(0.115), M(0.009), M(0.0068), 0, 0.3, PI - 0.3); g.lineWidth = FW * 0.9; g.strokeStyle = ink; g.stroke();/* (the button nose) */
  const mx = fz(0.1), my = M(0.079) + fp(0.1), mo = Q.mo, tooth = fm ? flat : '#f6f2ea';
  const D = (rx, ry, cy, tt, tg) => { g.beginPath(); g.ellipse(mx, my + M(cy), M(rx), M(ry), 0, 0, PI); g.closePath(); g.fillStyle = ink; g.fill(); g.save(); g.clip(); if (tt) { g.fillStyle = tooth; g.fillRect(mx - M(rx), my + M(cy) - 2, M(rx * 2), M(tt) + 2); }
    if (tg && !fm) { g.fillStyle = NS.tg; g.beginPath(); E(mx, my + M(cy + ry), M(rx * 0.6), M(ry * 0.5)); g.fill(); } g.restore(); };
  g.lineWidth = FW; if (mo === 'smile') { g.beginPath(); g.ellipse(mx, my - M(0.014), M(0.021), M(0.02), 0, 0.55, PI - 0.55); g.stroke(); }
  else if (mo === 'flat') { g.beginPath(); g.moveTo(mx - M(0.011), my + M(0.001)); g.lineTo(mx + M(0.011), my + M(0.001)); g.stroke(); }
  else if (mo === 'o' || mo === 'O') { const r = mo === 'o' ? [0.008, 0.0095, 0.003] : [0.012, 0.016, 0.006]; g.beginPath(); E(mx, my + M(r[2]), M(r[0]), M(r[1])); g.fillStyle = ink; g.fill(); if (mo === 'O' && !fm) { g.save(); g.clip(); g.fillStyle = NS.tg; g.beginPath(); E(mx, my + M(0.02), M(0.008), M(0.006)); g.fill(); g.restore(); } }
  else if (mo === 'grin') D(0.022, 0.017, -0.003, 0.0055, 0); else if (mo === 'e') D(0.021, 0.01, -0.002, 0.0045, 0); else if (mo === 'open') D(0.022, 0.022, -0.004, 0.004, 1); else D(0.03, 0.03, -0.006, 0.006, 1);
  g.strokeStyle = ink; g.lineWidth = FW * 1.05; g.beginPath(); for (const e of [-1, 1]) E(M(e * 0.047) + gx, gy, M(0.029), M(0.027)); g.stroke();/* (round glasses: the rims, the bridge, the arms back to the ears, a glint) */
  g.beginPath(); g.moveTo(gx - M(0.018), gy - M(0.004)); g.quadraticCurveTo(gx, gy - M(0.011), gx + M(0.018), gy - M(0.004)); for (const e of [-1, 1]) { g.moveTo(M(e * 0.076) + gx, gy - M(0.004)); g.lineTo(M(e * 0.112) - fz(0.02) * 0.5, gy - M(0.01)); } g.stroke();
  if (!fm) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = FW * 0.8; g.beginPath(); for (const e of [-1, 1]) { g.moveTo(M(e * 0.047 - 0.017) + gx, gy - M(0.008)); g.lineTo(M(e * 0.047 - 0.008) + gx, gy - M(0.018)); } g.stroke(); }
  // the hair in front: side locks that swing a beat behind the head, the fringe, a shine (a bun and the sleep mask pushed up, at night)
  const sw = (Q.ha - Q.roll) * 1.3, sp = (Q.hv - Q.hy) * 0.006;
  for (const e of [-1, 1]) { g.save(); g.translate(M(e * 0.108) + fz(0.03), -M(0.03)); g.rotate(sw + e * sp); const L = up ? 0.09 : 0.15, X = v => M(v * e);
    part((o, p) => { g.moveTo(X(0.016) + o, p); g.quadraticCurveTo(X(0.03) + o, M(L * 0.6) + p, X(0.004) + o, M(L) + p); g.quadraticCurveTo(X(-0.022) + o, M(L * 0.62) + p, X(-0.016) + o, p); g.closePath(); }, NS.hr, NS.hrS, 0.004, 0.012); g.restore(); }
  const fo = fz(0.03);
  if (up) part((o, p) => E(fo + o + M(0.012), p - M(0.128), M(0.05), M(0.045)), NS.hr, NS.hrS, 0.008, 0.01);
  part((o, p) => { o += fo; g.moveTo(o - M(0.121), p + M(0.01)); g.bezierCurveTo(o - M(0.124), p - M(0.163), o + M(0.124), p - M(0.163), o + M(0.121), p + M(0.01)); g.quadraticCurveTo(o + M(0.114), p - M(0.02), o + M(0.098), p - M(0.05));
    const N = [[0.098, -0.05], [0.046, -0.064], [-0.008, -0.066], [-0.06, -0.062], [-0.1, -0.048]]; for (let i = 1; i < N.length; i++) g.quadraticCurveTo(o + M((N[i - 1][0] + N[i][0]) * 0.5 - 0.008), p - M(0.004), o + M(N[i][0]), p + M(N[i][1]));
    g.quadraticCurveTo(o - M(0.116), p - M(0.02), o - M(0.121), p + M(0.01)); g.closePath(); }, NS.hr, NS.hrS, 0.006, 0.016);
  if (!fm) { g.strokeStyle = NS.hrL; g.lineWidth = 5 * u; g.beginPath(); g.ellipse(fo, -M(0.006), M(0.1), M(0.098), 0, PI + 0.55, PI + 0.95); g.moveTo(fo + M(0.1) * Math.cos(PI + 1.12), -M(0.006) + M(0.098) * Math.sin(PI + 1.12)); g.ellipse(fo, -M(0.006), M(0.1), M(0.098), 0, PI + 1.12, PI + 1.22); g.stroke(); }
  if (up) part((o, p) => { g.roundRect(fo + o - M(0.088), p - M(0.1), M(0.176), M(0.026), M(0.013)); }, NS.mask, NS.maskS, 0.004, 0.008);
  g.restore();
  // her hand, waving goodbye: up from below with a little overshoot, a few swings from the wrist
  if (Q.ay > 0.01) { const ex = px + 186 * u, ey = h + 60 * u, wx = px + 150 * u, wy = h + 50 * u + (py - 64 * u - h - 50 * u) * Q.ay, a = Math.atan2(wy - ey, wx - ex), nx = Math.sin(a) * 21 * u, ny = -Math.cos(a) * 21 * u;
    part((o, p) => { g.moveTo(ex + nx + o, ey + ny + p); g.lineTo(wx + nx + o, wy + 6 * u + ny + p); g.lineTo(wx - nx + o, wy + 6 * u - ny + p); g.lineTo(ex - nx + o, ey - ny + p); g.closePath(); }, top, top2, 0.014, 0);
    g.save(); g.translate(wx, wy); g.rotate(-0.12 + Q.aa);/* (a round mitten of a hand, as the town's people have: the palm, the thumb out, three lines for the fingers) */
    part((o, p) => { g.roundRect(o - 25 * u, p - 62 * u, 50 * u, 58 * u, 24 * u); E(o - 25 * u, p - 24 * u, 9 * u, 16 * u, -0.6); }, NS.sk, NS.skS, 0.008, 0.008);
    g.beginPath(); for (const x of [-12, 0, 12]) { g.moveTo(x * u, -60 * u); g.lineTo(x * u, -46 * u); } g.strokeStyle = ink; g.lineWidth = FW * 0.85; g.stroke();
    band(() => { g.moveTo(-20 * u, 4 * u); g.lineTo(20 * u, 4 * u); }, top2, 8 * u); g.restore(); }
  g.restore();
  // the light on her: the screen's, cool, at night; a window's or a lamp's by day (painted only)
  if (!fm) { g.save(); g.globalCompositeOperation = 'source-atop';
    if (night) { g.fillStyle = rad(hx, hy + 20 * u, 330 * u, [[0, 'rgba(0,0,0,0)'], [0.5, 'rgba(10,12,34,.16)'], [1, 'rgba(8,8,26,.46)']]); g.fillRect(0, 0, w, h); g.fillStyle = rad(hx, hy, 170 * u, [[0, 'rgba(180,205,255,.2)'], [1, 'rgba(180,205,255,0)']]); g.fillRect(0, 0, w, h); }
    else if (b === 'evening' || b === 'dawn') { g.fillStyle = lin(0, 0, w, 0, [[0, 'rgba(255,186,120,.16)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(26,12,10,.3)']]); g.fillRect(0, 0, w, h); }
    else { g.fillStyle = lin(0, 0, w, 0, [[0, 'rgba(24,18,20,.14)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(255,246,228,.1)']]); g.fillRect(0, 0, w, h); }
    g.restore(); } }
// the tile: her room (soft, cached a call at a time), her on her own layer, the stream (drawn small, scaled up), grain, a vignette
function camTile(c, x, y, w, h, b, t, k) { const fm = fmode(), q = ZM.hic > 0 ? 0.16 : 0.6, lw = Math.max(64, Math.round(w * k * q)), lh = Math.max(36, Math.round(h * k * q));
  if (!CAM.lo || CAM.lo.width !== lw || CAM.lo.height !== lh) { CAM.lo = mkc(lw, lh); CAM.fg = mkc(lw, lh); }
  const g = CAM.lo.getContext('2d'), f = CAM.fg.getContext('2d'), dx = Math.sin(t * 0.21) * 3, dy = Math.sin(t * 0.17 + 1) * 2;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(camBg(b, w, h, k), (-6 + dx) * lw / w, (-4 + dy) * lh / h, lw * (w + 12) / w, lh * (h + 8) / h);
  f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, lw, lh); f.setTransform(lw / w, 0, 0, lh / h, 0, 0); person(f, w, h, b, t, fm); g.drawImage(CAM.fg, 0, 0);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.imageSmoothingEnabled = ZM.hic <= 0; c.drawImage(CAM.lo, x, y, w, h); c.imageSmoothingEnabled = true;
  c.globalAlpha = 0.055; c.globalCompositeOperation = 'overlay'; c.drawImage(noiseCv(), x, y, w, h); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  const V = c.createRadialGradient(x + w / 2, y + h / 2, h * 0.4, x + w / 2, y + h / 2, w * 0.62); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(1, 'rgba(0,0,0,.32)'); c.fillStyle = V; c.fillRect(x, y, w, h); c.restore(); }
// the self view: a webcam on the monitor's top edge looking at Miko (the room behind her), rendered small a dozen times a second, read back a frame later
const SELF = { pbo: null, fence: null, rt: null, cam: null, cv: null, cx: null, img: null, buf: null, t: 0, pend: false, ok: false, W: 256, H: 144, fail: false, ms: 0, lut: null };
function selfInit() { if (SELF.rt) return; const { W: w, H: h } = SELF; SELF.rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true }); SELF.cam = new THREE.PerspectiveCamera(25, w / h, 0.04, 16);
  if (!SELF.cv) { SELF.cv = mkc(w, h); SELF.cx = SELF.cv.getContext('2d'); SELF.img = SELF.cx.createImageData(w, h); SELF.buf = new Uint8Array(w * h * 4); SELF.lut = new Uint8Array(256); for (let i = 0; i < 256; i++) SELF.lut[i] = Math.min(255, Math.round(Math.pow(i / 255, 0.86) * 255 * 1.08)); } }
function selfFree() { const gl = renderer.getContext(); if (SELF.fence) { gl.deleteSync(SELF.fence); SELF.fence = null; } if (SELF.pbo) { gl.deleteBuffer(SELF.pbo); SELF.pbo = null; } if (SELF.rt) { SELF.rt.dispose(); SELF.rt = null; } SELF.ok = false; SELF.pend = false; SELF.t = 0; }
function selfTick(dt, P) { if (SELF.fail) return; try { selfInit(); const { W: w, H: h } = SELF;
    const gl = renderer.getContext();/* (read back through a pixel buffer and a fence: no stall, the picture lands a frame or two later) */
    if (SELF.pend) { if (!SELF.fence) { SELF.pend = false; return; } const r0 = gl.clientWaitSync(SELF.fence, 0, 0); if (r0 === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(SELF.fence); SELF.fence = null;
      const t0 = performance.now(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, SELF.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, SELF.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const d = SELF.img.data, B = SELF.buf, L = SELF.lut, rw = w * 4;
      for (let r = 0; r < h; r++) { const a = (h - 1 - r) * rw, o = r * rw; for (let i = 0; i < rw; i += 4) { d[o + i] = L[B[a + i]]; d[o + i + 1] = L[B[a + i + 1]]; d[o + i + 2] = L[B[a + i + 2]]; d[o + i + 3] = 255; } }
      SELF.cx.putImageData(SELF.img, 0, 0); SELF.pend = false; SELF.ok = true; SELF.ms += performance.now() - t0; return; }
    if ((SELF.t -= dt) > 0) return; SELF.t = 1 / 10; const t0 = performance.now(), [u, y, v] = P.mon, C = SELF.cam;
    W(u + 0.04, y + P.h / 2 + 0.03, v, C.position); _t.copy(dog.pos); _t.y += 0.56; C.lookAt(_t); C.layers.mask = camera.layers.mask; C.updateMatrixWorld();
    const prev = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(SELF.rt); renderer.clear(); renderer.render(scene, C);
    if (!SELF.pbo) { SELF.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, SELF.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); } else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, SELF.pbo);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); SELF.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    renderer.setRenderTarget(prev); renderer.autoClear = ac;
    SELF.pend = true; SELF.ms += performance.now() - t0; } catch (e) { SELF.fail = true; console.warn('pc: self view', e); } }
function selfTile(c, x, y, w, h, t) { if (!SELF.ok) { miko(c, x, y, w, h, t); return; } c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const a = SELF.W / SELF.H, sw = Math.max(w, h * a), sh = sw / a;
  const pk = ZM.barkT > 0.7 ? Math.sin(PI * (1 - ZM.barkT) / 0.3) : 0;/* (a bark: the picture hops, as she does) */
  c.translate(x + w / 2, y + h / 2 - pk * 4); c.scale(-1 - pk * 0.05, 1 + pk * 0.05); c.drawImage(SELF.cv, -sw / 2, -sh / 2, sw, sh); c.restore();/* (mirrored, as a self view is) */
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const G = c.createRadialGradient(x + w / 2, y + h * 0.45, 4, x + w / 2, y + h * 0.45, w * 0.6); G.addColorStop(0, 'rgba(200,215,255,.10)'); G.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = G; c.fillRect(x, y, w, h);
  c.globalAlpha = 0.05; c.globalCompositeOperation = 'overlay'; c.drawImage(noiseCv(), x, y, w, h); c.restore(); }
// her bark in her tile: white pen strokes round her head (the bark ring's, drawn: broken arcs, boiling 8 times a second, spreading, fading), the active-speaker outline flashing
function barkFx(c, x, y, w, h, k) { const e = 1 - k, a = clamp(1 - e / 0.65, 0, 1), cx = x + w * 0.5, cy = y + h * (SELF.ok ? 0.6 : 0.5), f = Math.floor(ZM.callT * 8), j = i => Math.sin(f * 12.9898 + i * 78.233) * 0.5;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.lineCap = 'round';
  if (a > 0) for (let r = 0; r < 2; r++) { const R = (20 + r * 11 + e * 34) * (h / 108); c.strokeStyle = `rgba(255,255,255,${(r ? 0.55 : 0.95) * a})`; c.lineWidth = r ? 1.6 : 2.6;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const m = (i - 1) * 0.42 + j(i + r * 3 + (s > 0 ? 7 : 0)) * 0.12, l = 0.22 + j(i + 11) * 0.06; c.beginPath(); c.arc(cx, cy, R + j(i * 5 + r) * 3, (s < 0 ? PI : 0) + m - l, (s < 0 ? PI : 0) + m + l); c.stroke(); } }
  c.restore(); const o = clamp(k * 1.8, 0, 1) * (0.75 + 0.25 * Math.cos(e * 30)); c.strokeStyle = `rgba(242,169,59,${o})`; c.lineWidth = 3; c.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); c.lineWidth = 1; }
function miko(c, x, y, w, h, t) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#3a3440'; c.fillRect(x, y, w, h); const C = ['#ff4a6a', '#4aff8a', '#4a8aff', '#ffd04a', '#ff8aff'];
  for (let i = 0; i < 9; i++) { c.fillStyle = C[i % 5]; ell(c, x + 10 + i * (w - 20) / 8, y + 12 + Math.sin(i * 1.3) * 5, 2.4, 2.4); c.fill(); }
  const u = h / 120, cx = x + w * 0.5, base = y + h, b = ZM.barkT > 0 ? ZM.barkT : 0, hy = base - 52 * u - b * 6 * u + Math.sin(t * 2.1) * u; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 1.6 * u;
  c.fillStyle = '#1c274c'; rr(c, cx - 40 * u, base - 24 * u, 80 * u, 40 * u, 16 * u); c.fill(); c.stroke(); c.fillStyle = '#2fc4b2'; c.fillRect(cx - 18 * u, base - 27 * u, 36 * u, 5 * u);
  c.fillStyle = '#a85a2c'; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(cx + e * 14 * u, hy - 18 * u); c.lineTo(cx + e * (32 - b * 4) * u, hy - (30 + b * 9) * u); c.lineTo(cx + e * 30 * u, hy - 4 * u); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = '#c8703a'; ell(c, cx, hy, 28 * u, 24 * u); c.fill(); c.stroke(); c.fillStyle = '#f0d4b4'; ell(c, cx, hy + 11 * u, 16 * u, 11 * u); c.fill(); c.stroke();
  c.fillStyle = INK; ell(c, cx, hy + 5 * u, 5 * u, 3.6 * u); c.fill(); for (const e of [-1, 1]) { ell(c, cx + e * 11 * u, hy - 5 * u, 3 * u, 3.4 * u); c.fill(); }
  if (b > 0.2) { c.fillStyle = '#7a2a2a'; ell(c, cx, hy + 16 * u, 6 * u, 5 * u * b); c.fill(); }
  c.fillStyle = '#d8343c'; c.beginPath(); c.moveTo(cx - 24 * u, hy - 14 * u); c.quadraticCurveTo(cx, hy - 46 * u, cx + 24 * u, hy - 14 * u); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f4efe6'; ell(c, cx, hy - 34 * u, 6 * u, 6 * u); c.fill(); c.stroke();
  c.restore(); c.lineWidth = 1; }
const PEOPLE = [['Nadia', 1, '#d8628a'], ['Mark', 0, '#4f7be0'], ['Mom', 1, '#3fa66a'], ['Dog park group', 0, '#d89a2e'], ['Book club', 0, '#8a62d8']], zrow = i => BY + 6 + i * 81, ZCB = [WX + WW - 118, 90, 38];/* the contacts, a row's top, the call buttons (left, width, height) */
const durS = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const face = (c, n, col, cx, cy, r) => { gelS(c, cx - r, cy - r, r * 2, r * 2, r, col); say(c, n[0], cx, cy + r * 0.02, r * 0.86, 600, '#fff', 'center'); };
APPS.zoomies = {
  over: () => ZM.ph === 'ring' || ZM.ph === 'call', title: () => ZM.ph === 'call' ? 'Nadia' : 'Zoomies',
  head(c, P) { if (ZM.ph === 'call') say(c, durS(Math.floor(ZM.callT)), headEnd(c, P) + 12, HY, 13, 500, 'rgba(255,255,255,.85)'); },
  draw(c, P, k, live) { const cx = WX + WW / 2;
    if (ZM.ph === 'list') { PEOPLE.forEach(([n, on, col], i) => { const y = zrow(i), my = y + 36; card(c, CXI, y, CWI, 73, 16, G.T.fill); face(c, n, col, WX + 48, my, 23); say(c, n, WX + 86, my - 10, 15, 600); c.fillStyle = on ? '#1f9d55' : '#7a808c'; ball(c, WX + 90, my + 12, 4); c.fill(); say(c, on ? 'Online' : 'Away', WX + 100, my + 11.5, 12.5, 500, G.T.ink2);
        button(c, 'call' + i, ZCB[0], my - ZCB[2] / 2, ZCB[1], ZCB[2], 'Call', { icon: 'cam', main: i === 0, gs: 15 }); }); return; }
    if (ZM.ph === 'ring') { const cy = WY + 180; c.fillStyle = grad(c, 0, WY, 0, WY + WH, [[0, '#4a3140'], [1, '#1c1420']]); c.fillRect(WX, WY, WW, WH); if (SELF.ok) { selfTile(c, WX, WY, WW, WH, ZM.t); c.fillStyle = 'rgba(16,14,24,.6)'; c.fillRect(WX, WY, WW, WH); }/* (calling: your own camera behind) */
      for (let i = 0; i < 3; i++) { const e = ((ZM.t * 0.8 + i / 3) % 1); c.fillStyle = `rgba(255,255,255,${0.13 * (1 - e)})`; ball(c, cx, cy, 58 + e * 74); c.fill(); }
      face(c, 'N', PEOPLE[0][2], cx, cy, 56); say(c, 'Calling Nadia', cx, cy + 92, 22, 600, '#fff', 'center'); button(c, 'cancel', cx - 62, WY + WH - 78, 124, 44, 'Cancel', { icon: 'hang', danger: true, gs: 17, px: 14 }); return; }
    if (ZM.ph === 'ended') { const cy = BY + 140, a = clamp(ZM.endT / 0.3, 0, 1) * clamp((2.8 - ZM.endT) / 0.4, 0, 1); c.save(); c.globalAlpha *= a; face(c, 'N', PEOPLE[0][2], cx, cy, 48);
      say(c, ZM.who === 'her' ? 'Nadia left the call' : 'Call ended', cx, cy + 84, 22, 600, G.T.ink, 'center'); if (ZM.endS >= 0) say(c, durS(ZM.endS), cx, cy + 114, 15, 500, G.T.ink2, 'center'); c.restore(); return; }
    camTile(c, WX, WY, WW, WH, ZM.b, ZM.callT, k); film(CAM.lo, 0, 0, CAM.lo.width, CAM.lo.height, WX, WY, WW, WH);
    const sw = 176, sh = 99, sx = WX + WW - sw - 14, sy = WY + WH - sh - 14, by = WY + WH - 62; c.save(); rr(c, sx, sy, sw, sh, 14); c.clip(); selfTile(c, sx, sy, sw, sh, ZM.callT); if (ZM.barkT > 0) barkFx(c, sx, sy, sw, sh, ZM.barkT); c.restore(); edge(c, sx, sy, sw, sh, 14, 1);
    if (ZM.line) { const s = ZM.line.slice(0, Math.floor(ZM.typed)); c.font = `600 16px ${SANS}`; const L = wrap(c, ZM.line, 330), bw = Math.max(...L.map(l => c.measureText(l).width)) + 40, bh = L.length * 23 + 20, y = by - 14 - bh; pane(c, cx - bw / 2, y, bw, bh, 20, 0.62);
      let n = s.length; L.forEach((l, i) => { const part = l.slice(0, Math.max(0, n)); n -= l.length + 1; say(c, part, cx - bw / 2 + 20, y + 21.5 + i * 23, 16, 600, '#fff'); }); }/* (what she says, under her) */
    button(c, 'bark', cx - 118, by, 112, 44, 'Bark', { icon: 'paw', main: true, gs: 18, px: 14, tip: 'E' }); button(c, 'leave', cx + 6, by, 112, 44, 'Leave', { icon: 'hang', danger: true, gs: 17, px: 14, tip: 'X' }); },
  key(e, P) { const k = e.code; if ((k === 'KeyE' || k === 'KeyB') && !e.repeat) zmBark(); else if ((k === 'KeyC' || k === 'Enter' || k === 'Space') && ZM.ph === 'list' && !ZM.slip && !e.repeat) { zmStart(); } },
  back() { if (ZM.ph === 'call' || ZM.ph === 'ring') { zmHang(true); return true; } return false; },/* (X: hang up first, then close) */
  click(x, y, P, id) { if (!id) return; if (id.startsWith('call')) { if (ZM.ph === 'list' && !ZM.slip) zmStart(); } else if (id === 'cancel' || id === 'leave') zmHang(true); else if (id === 'bark') zmBark(); },
  hint: () => ZM.ph === 'call' ? 'e bark · x hang up' : ZM.ph === 'ring' ? 'x cancel' : ZM.slip || ZM.ph === 'ended' ? 'x close' : 'c call · x close' };

// ---------------------------------------------------------------- Keys (Mark's): a little synth on the keyboard, and a piano roll that plays on Beats' clock
const KSND = ['Pluck', 'Pad', 'Bass', 'Bell'], NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const KMAP = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12 }, KLAB = 'AWSEDFTGYHUJK';
export const KY = { snd: 0, oct: 4, roll: Array.from({ length: 13 }, () => Array(16).fill(0)), cur: [7, 0], rec: false, fl: Array(13).fill(0), lit: Array(13).fill(0) };
for (const [j, r] of [[0, 4], [3, 7], [6, 9], [8, 12], [10, 9], [12, 7], [14, 4]]) KY.roll[r][j] = 1;/* (a riff over the lo-fi beat, to start) */
const isBlack = r => [1, 3, 6, 8, 10].includes(r % 12);
function kVoice(n, t, snd) { const c = AU.ctx; if (!out()) return; const d = OUT.beats, f = mtof(n);
  if (snd === 0) { osc(c, t, 'triangle', f, 0, 0.34, 0.16, d, [3400, 600, 2]); osc(c, t, 'sine', f * 2, 0, 0.12, 0.05, d); }
  else if (snd === 1) for (const det of [-7, 7]) { const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; fl.type = 'lowpass'; fl.frequency.value = 1500;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(fl); fl.connect(g); g.connect(d); o.start(t); o.stop(t + 1.2); }
  else if (snd === 2) { osc(c, t, 'sawtooth', f / 2, 0, 0.36, 0.2, d, [900, 160, 6]); osc(c, t, 'sine', f / 2, 0, 0.36, 0.2, d); }
  else { osc(c, t, 'sine', f * 2, 0, 1.2, 0.09, d); osc(c, t, 'sine', f * 5.52, 0, 0.5, 0.03, d); } }
function kPlay(r) { KY.lit[r] = 1; if (out()) kVoice(12 * (KY.oct + 1) + r, AU.ctx.currentTime + 0.005, KY.snd); if (KY.rec && BT.play && BT.step >= 0) KY.roll[r][BT.step] = 1; PC.dirty = true; }
const KL = { top: BY + 4, rh: 19, x0: WX + 78, sw: 42, kb: BY + 264, kw: 54, kh: 144, bh: 88 }, kcx = j => KL.x0 + j * KL.sw + (j >> 2) * 6;
const kWhite = () => [0, 2, 4, 5, 7, 9, 11, 12], kx0 = WX + WW / 2 - 4 * KL.kw;
function kKeyAt(x, y) { const { kb, kw, kh, bh } = KL; if (y < kb || y > kb + kh) return -1; for (const r of [1, 3, 6, 8, 10]) { const i = kWhite().indexOf(r - 1), b = kx0 + (i + 1) * kw - 17; if (y < kb + bh && x > b && x < b + 34) return r; }
  const i = Math.floor((x - kx0) / kw); return i >= 0 && i < 8 ? kWhite()[i] : -1; }
APPS.keys = {
  head(c, P) { seg(c, 'ks', HRX(P) - 300, HY - 15, 300, 30, KSND, KY.snd); },
  draw(c, P, k, live) { const { top, rh, x0, sw, kb, kw, kh, bh } = KL, xe = kcx(15) + sw;
    for (let r = 0; r <= 12; r++) { const y = top + (12 - r) * rh, blk = isBlack(r); if (!blk) { c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, x0, y + 1.5, xe - x0, rh - 3, 6); c.fill(); }
      if (KY.lit[r] > 0.05) { c.fillStyle = fade(G.acc, 0.8 * KY.lit[r]); rr(c, WX + 22, y + 1.5, 46, rh - 3, 6); c.fill(); } if (!blk) say(c, NN[r % 12] + (KY.oct + (r === 12 ? 1 : 0)), WX + 45, y + rh / 2, 11.5, 600, G.T.ink, 'center'); }
    c.fillStyle = 'rgba(255,255,255,.12)'; for (let j = 4; j < 16; j += 4) c.fillRect(kcx(j) - 3.5, top, 1, rh * 13);
    if (BT.play && BT.step >= 0) { c.fillStyle = 'rgba(255,255,255,.13)'; rr(c, kcx(BT.step), top, sw, rh * 13, 8); c.fill(); }
    for (let r = 0; r <= 12; r++) for (let j = 0; j < 16; j++) if (KY.roll[r][j]) { const x = kcx(j) + 1, y = top + (12 - r) * rh + 1.5; gelS(c, x, y, sw - 2, rh - 3, 7, G.acc); if (KY.fl[r] > 0.05 && BT.step === j) { c.fillStyle = `rgba(255,255,255,${0.7 * KY.fl[r]})`; rr(c, x, y, sw - 2, rh - 3, 7); c.fill(); } }
    if (live) { const [r, j] = KY.cur; ring(c, kcx(j), top + (12 - r) * rh, sw, rh, 8); hit('roll', x0, top, xe - x0, rh * 13); hit('lane', WX + 20, top, 52, rh * 13); hit('piano', kx0, kb, kw * 8, kh); }
    // the keys: white glass, dark glass, the letter each is on
    kWhite().forEach((r, i) => { const x = kx0 + i * kw, d = KY.lit[r] > 0.5 ? 2 : 0; c.fillStyle = grad(c, 0, kb, 0, kb + kh, [[0, '#dfe0ea'], [0.12, '#ffffff'], [0.86, '#f3f2f8'], [1, '#d8d8e4']]); rr(c, x + 1.5, kb + d, kw - 3, kh - 4, [5, 5, 12, 12]); c.fill(); if (KY.lit[r] > 0.05) { c.fillStyle = fade(G.acc, 0.75 * KY.lit[r]); c.fill(); } say(c, KLAB[r], x + kw / 2, kb + kh - 24 + d, 14, 600, '#3a3850', 'center'); });
    for (const r of [1, 3, 6, 8, 10]) { const i = kWhite().indexOf(r - 1), x = kx0 + (i + 1) * kw - 16, d = KY.lit[r] > 0.5 ? 2 : 0; c.fillStyle = grad(c, 0, kb, 0, kb + bh, [[0, '#15141e'], [0.8, '#34313f'], [1, '#1a1922']]); rr(c, x, kb + d, 32, bh - 2, [3, 3, 9, 9]); c.fill(); if (KY.lit[r] > 0.05) { c.fillStyle = fade(G.acc, 0.85 * KY.lit[r]); c.fill(); } edge(c, x, kb + d, 32, bh - 2, 9, 0.35); say(c, KLAB[r], x + 16, kb + bh - 20 + d, 13, 600, '#fff', 'center'); }
    const lx = WX + 95, rx = WX + WW - 95, my = kb + 56; round(c, 'kplay', lx - 28, my, 25, BT.play ? 'stop' : 'play', { main: true, gs: 20, tip: BT.play ? 'Stop' : 'Play' }); round(c, 'krec', lx + 30, my, 20, 'rec', { danger: KY.rec, ink: '#ff6a62', tip: KY.rec ? 'Recording  R' : 'Record  R' });
    say(c, BT.bpm + ' BPM', lx, my + 46, 12.5, 600, G.T.ink2, 'center'); stepper(c, 'ko', rx - 70, my - 18, 140, 36, 'Octave ' + KY.oct, ['Lower  Z', 'Higher  C']); },
  key(e) { const k = e.code; if (e.repeat) return; if (k in KMAP) { kPlay(KMAP[k]); return; }
    if (k === 'KeyZ') KY.oct = Math.max(2, KY.oct - 1); else if (k === 'KeyC') KY.oct = Math.min(6, KY.oct + 1); else if (/^Digit[1-4]$/.test(k)) { KY.snd = +k[5] - 1; kPlay(0); }
    else if (k === 'Space') btPlay(!BT.play); else if (k === 'KeyR') KY.rec = !KY.rec;
    else if (k === 'ArrowUp') KY.cur[0] = (KY.cur[0] + 1) % 13; else if (k === 'ArrowDown') KY.cur[0] = (KY.cur[0] + 12) % 13; else if (k === 'ArrowLeft') KY.cur[1] = (KY.cur[1] + 15) % 16; else if (k === 'ArrowRight') KY.cur[1] = (KY.cur[1] + 1) % 16;
    else if (k === 'Enter') { const [r, j] = KY.cur; KY.roll[r][j] ^= 1; if (KY.roll[r][j]) kPlay(r); } PC.dirty = true; },
  click(x, y, P, id) { if (!id) return; const r = 12 - Math.floor((y - KL.top) / KL.rh); if (/^ks\d/.test(id)) { KY.snd = +id[2]; kPlay(0); } else if (id === 'ko-') KY.oct = Math.max(2, KY.oct - 1); else if (id === 'ko+') KY.oct = Math.min(6, KY.oct + 1); else if (id === 'kplay') btPlay(!BT.play); else if (id === 'krec') KY.rec = !KY.rec;
    else if (id === 'roll' && r >= 0 && r <= 12) { let j = 15; while (j > 0 && x < kcx(j)) j--; KY.cur = [r, j]; KY.roll[r][j] ^= 1; if (KY.roll[r][j]) kPlay(r); } else if (id === 'lane' && r >= 0 && r <= 12) kPlay(r); else if (id === 'piano') { const q = kKeyAt(x, y); if (q >= 0) kPlay(q); } },
  hint: () => 'a to k play · z c octave · 1-4 sound · space play · r record · arrows enter roll · x close' };

// ---------------------------------------------------------------- Pixels (Mark's): a 32 × 18 pixel painter; W puts the picture on his desktop
const PXC = ['#14121c', '#f4efe6', '#d8343c', '#f07a5a', '#f2c628', '#7ac860', '#2fc4b2', '#7ac0f0', '#4a5ad8', '#b08af0', '#f0a0b8', '#c8703a'], PXK = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
export const PX = { w: 32, h: 18, px: new Uint8Array(576), col: 2, cur: [16, 9], wall: false, ver: 0, cv: null, dirty: true, down: false, pen: false };
{ const P = PX.px, put = (x, y, c) => { if (x >= 0 && x < 32 && y >= 0 && y < 18) P[y * 32 + x] = c; };/* (to start: a night, the moon, Miko in her hat) */
  for (const [x, y] of [[3, 2], [9, 4], [14, 1], [20, 3], [27, 6], [5, 8], [30, 1], [24, 9]]) put(x, y, 1); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x - 1.5) ** 2 + (y - 1.5) ** 2 < 4.2) put(24 + x, 2 + y, 4);
  const MK = ['.....rw.....', '....rrrr....', '...rrrrrr...', '.oorrrrrroo.', '.oooooooooo.', '.oo.oooo.oo.', '.oooooooooo.', '..oowwwwoo..', '..owwkkwwo..', '...owwwwo...', '....oooo....'];
  MK.forEach((s, y) => [...s].forEach((ch, x) => { const c = { r: 2, w: 1, o: 11, k: 0, y: 4 }[ch]; if (c !== undefined) put(10 + x, 5 + y, c); })); for (let x = 0; x < 32; x++) put(x, 17, 5); }
function pxCanvas() { if (!PX.cv) { PX.cv = document.createElement('canvas'); PX.cv.width = 32; PX.cv.height = 18; } if (PX.dirty) { const c = PX.cv.getContext('2d'); for (let i = 0; i < 576; i++) { c.fillStyle = PXC[PX.px[i]]; c.fillRect(i % 32, (i / 32) | 0, 1, 1); } PX.dirty = false; } return PX.cv; }
function pxSet(x, y, c) { if (x < 0 || x >= 32 || y < 0 || y >= 18 || PX.px[y * 32 + x] === c) return; PX.px[y * 32 + x] = c; PX.dirty = true; if (PX.wall) PX.ver++; }
function pxFill(x, y, c) { const o = PX.px[y * 32 + x]; if (o === c) return; const q = [[x, y]]; while (q.length) { const [a, b] = q.pop(); if (a < 0 || a >= 32 || b < 0 || b >= 18 || PX.px[b * 32 + a] !== o) continue; PX.px[b * 32 + a] = c; q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } PX.dirty = true; if (PX.wall) PX.ver++; }
const PXL = { cs: 19, gx: WX + (WW - 32 * 19) / 2, gy: BY + 2, sy: BY + 379, st: 42 }, pxs = i => WX + WW / 2 + (i - 5.5) * PXL.st;
function pxDo(a) { if (a === 'fill') pxFill(PX.cur[0], PX.cur[1], PX.col); else if (a === 'clear') { PX.px.fill(0); PX.dirty = true; if (PX.wall) PX.ver++; } else if (a === 'wall') wpSet('mark', PXI); click(); }
APPS.pixels = {
  head(c, P) { const r = HRX(P); button(c, 'pxwall', r - 146, HY - 15, 146, 30, PX.wall ? 'On the desktop' : 'Set wallpaper', { main: true, icon: PX.wall ? 'check' : 'image', gs: 14, tip: 'W' }); button(c, 'pxclear', r - 236, HY - 15, 82, 30, 'Clear', { icon: 'trash', gs: 13, tip: 'N' }); button(c, 'pxfill', r - 314, HY - 15, 70, 30, 'Fill', { icon: 'drop', gs: 13, tip: 'F' }); },
  draw(c, P, k, live) { const { gx, gy, cs, sy } = PXL, w = 32 * cs, h = 18 * cs; c.save(); rr(c, gx, gy, w, h, 12); c.clip(); c.imageSmoothingEnabled = false; c.drawImage(pxCanvas(), gx, gy, w, h); c.imageSmoothingEnabled = true; c.restore(); edge(c, gx, gy, w, h, 12, 0.6);
    if (live) hit('pic', gx, gy, w, h); const [cx, cy] = PX.cur; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 4; rr(c, gx + cx * cs, gy + cy * cs, cs, cs, 4); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.lineWidth = 1;
    PXC.forEach((col, i) => swatch(c, 'pxc' + i, pxs(i), sy, 14, col, PX.col === i, PXK[i].replace('Digit', '').replace('Minus', '-').replace('Equal', '='))); },
  key(e) { const k = e.code, [x, y] = PX.cur, i = PXK.indexOf(k);
    if (k.startsWith('Arrow')) { PX.cur = [clamp(x + (k === 'ArrowRight') - (k === 'ArrowLeft'), 0, 31), clamp(y + (k === 'ArrowDown') - (k === 'ArrowUp'), 0, 17)]; if (PX.pen) pxSet(PX.cur[0], PX.cur[1], PX.col); }
    else if (k === 'KeyC' || k === 'Space') { PX.pen = true; pxSet(x, y, PX.col); } else if (k === 'Backspace' || k === 'Delete') pxSet(x, y, 0); else if (i >= 0) PX.col = i;
    else if (!e.repeat && k === 'KeyF') pxDo('fill'); else if (!e.repeat && k === 'KeyN') pxDo('clear'); else if (!e.repeat && k === 'KeyW') pxDo('wall'); PC.dirty = true; },
  up(e) { if (!e || e.code === 'KeyC' || e.code === 'Space') PX.pen = false; PX.down = false; },
  click(x, y, P, id) { if (id === 'pic') { PX.down = true; this.move(x, y); } else if (id && /^pxc\d/.test(id)) PX.col = +id.slice(3); else if (id && /^px(fill|clear|wall)$/.test(id)) pxDo(id.slice(2)); },
  move(x, y) { if (!PX.down) return; const { gx, gy, cs } = PXL, i = Math.floor((x - gx) / cs), j = Math.floor((y - gy) / cs); if (i >= 0 && i < 32 && j >= 0 && j < 18) { PX.cur = [i, j]; pxSet(i, j, PX.col); } },
  hint: () => 'arrows move · c paint · backspace erase · 1-9 0 - = colour · f fill · n clear · w wallpaper · x close' };

// ---------------------------------------------------------------- Terminal (Mark's): a few commands (help lists them); C on an empty line closes it
const PROMPT = 'mark@studio ~ %', FORT = ['A stick in the paw is worth two in the park.', 'Today you will smell something incredible.', 'The mail carrier fears you. As they should.', 'Nap first. Questions later.',
  'A squirrel is thinking about you right now.', 'You will find a crumb under the couch.', 'Sit. Stay. Good things are coming.', 'The best walks take the long way home.', 'Someone will say good dog today. They will mean it.'];
const ASCII = ['        _____', '       /     \\', '      /_______\\', '    _/  o   o  \\_', '   ( \\    ^    / )', '    \\_\\  \\_/  /_/', '       \\_____/', '        miko'];
export const TM = { out: [['Last login on the couch', 3], ['Type help.', 0]], line: '', hist: [], hi: -1, last: -1 };
const tmOut = (s, k = 0) => { for (const l of String(s).split('\n')) TM.out.push([l, k]); while (TM.out.length > 160) TM.out.shift(); };
const CMDS = ['help', 'ls', 'weather', 'fortune', 'miko', 'date', 'whoami', 'play', 'stop', 'bpm', 'todo', 'bark', 'exit'];
function tmRun(cmd) { tmOut(PROMPT + ' ' + cmd, 1); const [a = '', ...rest] = cmd.trim().split(/\s+/), w = a.toLowerCase(); if (cmd.trim()) { TM.hist.push(cmd); TM.hi = TM.hist.length; }
  const wx = { clear: 'clear skies', cloudy: 'cloudy', shower: 'light rain', rain: 'rain', snow: 'snow' }[S.weather] || S.weather || 'clear skies', H = hourNow();
  if (!w) return; if (w === 'help') tmOut(CMDS.join('   '), 2);
  else if (w === 'ls') tmOut('beats/      lofi_84.beat       house_122.beat\nsamples/    boom_bap_90.beat   bounce_96.beat\ntodo.txt    miko.png', 0);
  else if (w === 'weather') tmOut(`Old Port   ${clockStr()}   ${wx}\n${wx === 'clear skies' && H > 7 && H < 21 ? 'Good walk weather.' : 'Stay in. Make beats.'}`, 2);
  else if (w === 'fortune') { let i; do i = (Math.random() * FORT.length) | 0; while (i === TM.last && FORT.length > 1); TM.last = i; tmOut(FORT[i], 4); }
  else if (w === 'miko') tmOut(ASCII.join('\n'), 3); else if (w === 'date') tmOut(`It is ${clockStr()}.`); else if (w === 'whoami') tmOut('mark\nMakes beats. Shares the couch with a dog.');
  else if (w === 'play') { btPlay(true); tmOut(`Playing at ${BT.bpm} BPM.`, 2); } else if (w === 'stop') { btPlay(false); tmOut('Stopped.'); }
  else if (w === 'bpm') { const n = parseInt(rest[0], 10); if (n) { BT.bpm = clamp(n, 60, 170); tmOut(`Tempo ${BT.bpm}.`, 2); } else tmOut(`Tempo ${BT.bpm}.`); }
  else if (w === 'todo' || (w === 'open' && /todo/.test(rest[0] || ''))) tmOut('- finish the lo-fi beat\n- buy dog treats\n- fix the mini game, Miko walks into the fountain\n- call mom', 0);
  else if (w === 'bark' || w === 'woof') { if (!recPlay('bark', { vol: 0.4 })) tone(700, 0.09, 0.04, 'square', 0, 420); dog.barkT = Math.max(dog.barkT || 0, 0.4); }
  else if (w === 'sudo') tmOut('Nice try.', 3); else if (w === 'hi' || w === 'hello') tmOut('Hi.');
  else if (w === 'exit') { const P = PC.cur; if (P) closeWin(P); } else tmOut('not found: ' + a, 3); }
const TMC = ['#eceaf4', '#b4b0c6', '#7ef0a8', '#ffd86a', '#ffb0cc'];
APPS.term = {
  draw(c) { card(c, CXI, BY, CWI, CHI, 14, 'rgba(6,6,12,.62)'); const lh = 20, n = Math.floor((CHI - 24) / lh), L = TM.out.slice(-n + 1), x = CXI + 18, y0 = BY + 22; c.save(); rr(c, CXI, BY, CWI, CHI, 14); c.clip(); const F = `500 13px ${MONO}`;
    L.forEach(([s, k], i) => txt(c, s, x, y0 + i * lh, F, TMC[k])); const y = y0 + L.length * lh, p = PROMPT + ' '; txt(c, p, x, y, F, TMC[1]); const pw = c.measureText(p).width; txt(c, TM.line, x + pw, y, F, '#ffffff');
    if ((performance.now() / 530 | 0) % 2 === 0) { c.fillStyle = G.acc; rr(c, x + pw + c.measureText(TM.line).width + 1, y - 9, 8, 17, 2); c.fill(); } c.restore(); },
  key(e) { const k = e.code; if (k === 'Enter' || k === 'NumpadEnter') { const s = TM.line; TM.line = ''; tmRun(s); } else if (k === 'Backspace') TM.line = TM.line.slice(0, -1);
    else if (k === 'ArrowUp' && TM.hist.length) { TM.hi = Math.max(0, TM.hi - 1); TM.line = TM.hist[TM.hi] || ''; } else if (k === 'ArrowDown' && TM.hist.length) { TM.hi = Math.min(TM.hist.length, TM.hi + 1); TM.line = TM.hist[TM.hi] || ''; }
    else if (k === 'Tab') { const m = CMDS.filter(q => q.startsWith(TM.line.toLowerCase())); if (TM.line && m.length === 1) TM.line = m[0] + ' '; else if (m.length > 1 && TM.line) tmOut(m.join('   '), 1); }
    else if (e.key && e.key.length === 1 && TM.line.length < 60) TM.line += e.key; PC.dirty = true; },
  hint: () => TM.line ? 'enter run · tab complete' : 'type help · x close' };

// ---------------------------------------------------------------- Miko's Life (dev) (Mark's): the console's Mini (js/tvworld.js) running in an editor, in its own console;
// the tools act on that copy alone (its dev hooks), never on the town or the TV's copy
const DVL = { top: BY, gx: WX + 12, gw: 540, gh: 304, ly: BY + 312, lh: 100, tx: WX + 564, tw: 214 };
const TOOLS = [['tp', 'Teleport', '1'], ['time', 'Time', '2'], ['speed', 'Speed', '3'], ['fly', 'Fly', '4'], ['size', 'Size', '5'], ['grav', 'Gravity', '6'], ['wire', 'Wireframe', '7'], ['coll', 'Colliders', '8'], ['wx', 'Weather', '9'], ['reset', 'Reset', '0']];
const SPAWN = [['ball', 'Ball', 'Q'], ['bird', 'Pigeons', 'E'], ['conf', 'Confetti', 'R']], TKEY = { Digit1: 'tp', Digit2: 'time', KeyT: 'time', Digit3: 'speed', Digit4: 'fly', Digit5: 'size', Digit6: 'grav', Digit7: 'wire', Digit8: 'coll', Digit9: 'wx', Digit0: 'reset', KeyQ: 'ball', KeyE: 'bird', KeyR: 'conf' };
const SPEEDS = [[1, 'Normal'], [0.3, 'Slow'], [2, 'Fast']], SIZES = [[1, 'Normal'], [3.2, 'Giant'], [0.35, 'Tiny']], GRAVS = [[1, 'Normal'], [0.17, 'Moon'], [0, 'Off']], WXS = ['Clear', 'Rain', 'Snow'];
export const DV = { con: null, cv: null, e: null, D: null, S: null, err: '', hour: 19.5, sp: 0, sz: 0, gv: 0, fly: false, wire: false, coll: false, wx: 0, map: false, mi: 0, places: null, mapCv: null, log: [], code: 0, hl: -1, hlT: 0, tab: 0, fps: 60, hot: '', hotT: 0,
  start: null, balls: [], birds: [], conf: null, rain: null, snow: null, collM: null, ring: null, R: null, t0: 0, drag: false, built: false };
const SRC = ['// mini/world.js: the Old Port, small', "import { stage } from './gfx.js';", "import { mikoMesh } from './ps1.js';", '', 'export function mini(K) {', '  const st = { x: 0, z: 0, yaw: 0, spd: 0 };', '  const dev = { speed: 1, fly: false, size: 1, grav: 1 };', '',
  '  function build() {', "    S = stage({ look: 'modern', fog: 0x7a5068 });", '    paintGround(maskAt);      // 1 m a pixel', '    raiseBuildings(AUDIT.BLD);', '    plantTrees(PARKS);', '    lampsAlong(ROADS, 24);', '    dog = mikoMesh(S.mat({ vc: true }));', '  }', '',
  '  function teleport(x, z) {', '    while (blocked(x, z)) x += 0.4;', '    st.x = x; st.z = z;', '    camera.snapBehind(st);', '  }', '',
  '  function setHour(h) {', '    const [a, b, k] = between(HOURS, h);', '    S.setSky(mix(a.top, b.top, k));', '    S.sun.intensity = mix(a.si, b.si, k);', '    lamps.visible = h < 7 || h > 18.5;', '  }', '',
  '  function walk(dt) {', "    const fw = K.H('ArrowUp') - K.H('ArrowDown');", '    st.yaw -= K.hx() * 2.6 * dt;', '    st.spd += (fw * 8.5 * dev.speed - st.spd) * dt * 5;', '    if (!dev.fly && blocked(next)) slide();', '    dog.scale.setScalar(1.25 * dev.size);', '  }', '',
  '  function gravity(b, dt) {', '    b.vy -= 9.8 * dev.grav * dt;', '    if (b.y < b.r) b.vy *= -0.72;', '  }', '',
  '  function spawn(kind, n) {', '    for (let i = 0; i < n; i++)', '      things.push(make[kind](st, i));', '    log(`spawned ${n} ${kind}`);', '  }', '',
  '  function wireframe(on) {', '    S.scene.traverse(m => m.wire = on);', '  }', '', '  function colliders(on) {', '    edges = outline(maskAt, BLD | WATER);', '    edges.visible = on;', '  }', '',
  '  function weather(kind) {', "    rain.visible = kind === 'rain';", "    snow.visible = kind === 'snow';", '    S.fog.far = T.ff * (kind ? 0.65 : 1);', '  }', '',
  '  function reset() {', '    Object.assign(dev, DEFAULTS);', '    teleport(...HOME);', '    things.length = 0;', '  }', '', '  return { init, step, draw, exit };', '}', '// TODO: Miko still walks into the fountain'];
const TLINE = { tp: 'function teleport', time: 'function setHour', speed: 'dev.speed', fly: 'dev.fly', size: 'dev.size)', grav: 'function gravity', wire: 'function wireframe', coll: 'function colliders', wx: 'function weather', reset: 'function reset', ball: 'function spawn', bird: 'function spawn', conf: 'function spawn' };
const KW = /^(const|let|function|return|import|from|export|if|for|while|of|new|true|false)$/, SRCT = SRC.map(l => { const T = [], re = /(\/\/.*$)|('[^']*'|`[^`]*`)|(\b\d+(?:\.\d+)?\b|0x[0-9a-f]+)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|(\s+)|(.)/g; let m;
  while ((m = re.exec(l))) T.push([m[0], m[1] ? '#6a6880' : m[2] ? '#9ad88a' : m[3] ? '#f0a868' : m[4] ? (KW.test(m[4]) ? '#c58af0' : '#7ac0f0') : m[5] ? (KW.test(m[5]) ? '#c58af0' : '#d8d4e0') : '#a8a4b8']); return T; });
function dlog(s, k = 0) { DV.log.push([clockStr().replace(/ (am|pm)$/, ''), s, k]); if (DV.log.length > 60) DV.log.shift(); PC.dirty = true; }
function devOpen() { if (!DV.con) { DV.cv = document.createElement('canvas'); DV.cv.width = 768; DV.cv.height = 432; const snd = { get ctx() { return AU.ctx; }, get out() { return out(); }, get noise() { return AU.noise; } }; DV.con = createConsole(DV.cv, snd, {}); }
  Object.assign(DV, { err: '', D: null, S: null, hour: 19.5, sp: 0, sz: 0, gv: 0, fly: false, wire: false, coll: false, wx: 0, map: false, start: null, built: false, log: [], code: 0, hl: -1 }); devDrop();
  if (!DV.con.ids.includes('mini')) { DV.err = 'The Mini is not on this computer.'; return; } DV.e = DV.con.list.find(e => e.id === 'mini'); DV.t0 = performance.now(); dlog('run dev', 1); dlog('Loading the Old Port');
  const p = DV.con.open('mini', { intro: false }); if (p && p.catch) p.catch(() => { DV.err = 'The build failed.'; dlog('Build failed', 3); }); }
function devClose() { if (DV.D) { DV.D.on = false; DV.D.tick = null; } devDrop(); if (DV.con) DV.con.sleep(); DV.D = null; DV.S = null; }
function devDrop() { for (const k of ['balls', 'birds']) DV[k].length = 0; DV.conf = DV.rain = DV.snow = DV.collM = DV.ring = DV.R = null; }/* (the scene's own S.free() frees what was in it) */
// what the tools change
function devTool(id) { const D = DV.D; if (!D || !D.S) return; DV.hot = id; DV.hotT = 0.3; const L = SRC.findIndex(l => l.includes(TLINE[id])); if (L >= 0) { DV.code = Math.max(0, L - 3); DV.hl = L; DV.hlT = 2.4; } click();
  if (id === 'tp') { DV.map = !DV.map; if (DV.map) { devPlaces(); for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) DV.con.key(k, false); } dlog(DV.map ? 'teleport: pick a place' : 'teleport: closed', 1); }
  else if (id === 'time') { DV.hour = (Math.floor(DV.hour / 2) * 2 + 2) % 24; D.setHour(DV.hour); dlog(`setHour(${DV.hour})  ${clockStr(DV.hour)}`, 1); }
  else if (id === 'speed') { DV.sp = (DV.sp + 1) % 3; D.speed = SPEEDS[DV.sp][0]; dlog(`dev.speed = ${D.speed}`, 1); }
  else if (id === 'fly') { DV.fly = D.fly = !DV.fly; dlog(`dev.fly = ${DV.fly}${DV.fly ? '  space up, z down' : ''}`, 1); }
  else if (id === 'size') { DV.sz = (DV.sz + 1) % 3; D.size = SIZES[DV.sz][0]; dlog(`dev.size = ${D.size}  ${SIZES[DV.sz][1].toLowerCase()} Miko`, 1); }
  else if (id === 'grav') { DV.gv = (DV.gv + 1) % 3; D.grav = GRAVS[DV.gv][0]; dlog(`dev.grav = ${D.grav}${DV.gv === 2 ? '  space to float' : ''}`, 1); }
  else if (id === 'wire') { DV.wire = !DV.wire; devWire(); dlog(`wireframe(${DV.wire})`, 1); }
  else if (id === 'coll') { DV.coll = !DV.coll; devColl(); dlog(`colliders(${DV.coll})`, 1); if (DV.coll) dlog('red walls · blue water · green Miko', 0); }
  else if (id === 'wx') { DV.wx = (DV.wx + 1) % 3; devWx(); dlog(`weather('${WXS[DV.wx].toLowerCase()}')`, 1); }
  else if (id === 'reset') { DV.hour = 19.5; DV.sp = DV.sz = DV.gv = DV.wx = 0; DV.fly = DV.wire = DV.coll = DV.map = false; Object.assign(D, { speed: 1, fly: false, size: 1, grav: 1, y: 0, vy: 0, fogK: 1 });
    for (const o of [...DV.balls.map(b => b.m), ...DV.birds.map(b => b.g)]) D.S.scene.remove(o); DV.balls.length = DV.birds.length = 0; if (DV.conf) DV.conf.P.forEach(p => p.life = 0);
    devWire(); devColl(); devWx(); D.setHour(19.5); if (DV.start) { D.st.yaw = DV.start[2]; D.teleport(DV.start[0], DV.start[1]); } dlog('reset()', 1); dlog('Back to the start', 2); }
  else devSpawn(id); PC.dirty = true; }
function devPlaces() { if (DV.places) return DV.places; const D = DV.D, [X0, X1, Z0, Z1] = D.B, L = [], seen = new Set(); if (APT.door) { L.push(['Home', APT.door[0], APT.door[1]]); seen.add('Home'); }
  const PREF = [/Notre-Dame/i, /Place d.Armes/i, /Jacques-Cartier/i, /Bonsecours/i, /Horloge|Clock/i, /Grande Roue/i, /Callière/i, /sciences/i, /Place Royale/i, /Youville/i, /Cité/i], pr = n => { const i = PREF.findIndex(r => r.test(n)); return i < 0 ? 99 : i; };
  const C = (LANDMARKS || []).filter(q => q && q.name && !q.station && q.x > X0 + 12 && q.x < X1 - 12 && q.z > Z0 + 12 && q.z < Z1 - 12 && !/[Ⓜ]/.test(q.name)).sort((a, b) => pr(a.name) - pr(b.name) || (a.name < b.name ? -1 : 1));
  for (const q of C) { if (L.length >= 9) break; if (seen.has(q.name)) continue; seen.add(q.name); L.push([q.name, q.x, q.z]); }
  if (L.length < 3) for (const [n, x, z] of [['The quay', 330, 480], ['Old Port', 250, 400], ['Cité', 60, 600]]) L.push([n, x, z]); return DV.places = L; }
function devGo(n, x, z) { const D = DV.D; D.teleport(x, z); DV.map = false; dlog(`teleport(${Math.round(x)}, ${Math.round(z)})  ${n}`, 1); click(); }
function devMap() { if (DV.mapCv) return DV.mapCv; const [X0, X1, Z0, Z1] = DV.D.B, w = Math.round((X1 - X0) / 4), h = Math.round((Z1 - Z0) / 4), v = document.createElement('canvas'); v.width = w; v.height = h; const x = v.getContext('2d'), im = x.createImageData(w, h), d = im.data;
  const COL = { [MM.ROAD]: [52, 54, 64], [MM.WALK]: [120, 114, 104], [MM.PARK]: [70, 112, 60], [MM.WATER]: [34, 70, 116], [MM.BLD]: [164, 140, 120], [MM.RES]: [104, 98, 90] };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = COL[maskAt(X0 + i * 4 + 2, Z0 + j * 4 + 2)] || [86, 82, 78], o = (j * w + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } x.putImageData(im, 0, 0); return DV.mapCv = v; }
// the things in its scene: materials once a scene
function devRes() { if (DV.R) return DV.R; const S2 = DV.D.S, R = DV.R = {}; R.ball = new THREE.SphereGeometry(0.35, 18, 12); R.ballM = ['#e84a5f', '#f2c628', '#2fc4b2', '#7ac0f0', '#f07a5a'].map(c => S2.mat({ color: c, rough: 0.35 }));
  R.body = new THREE.SphereGeometry(0.15, 10, 8); R.head = new THREE.SphereGeometry(0.085, 8, 6); R.beak = new THREE.ConeGeometry(0.025, 0.07, 5); R.wing = new THREE.PlaneGeometry(0.3, 0.14).translate(0.15, 0, 0).rotateX(-PI / 2);
  R.bodyM = S2.mat({ color: '#8d93a0', rough: 0.8 }); R.headM = S2.mat({ color: '#56677a', rough: 0.5 }); R.beakM = S2.mat({ color: '#d8a048' }); R.wingM = S2.mat({ color: '#767c8a', rough: 0.8, side: THREE.DoubleSide });
  for (const m of [...R.ballM, R.bodyM, R.headM, R.beakM, R.wingM]) m.wireframe = DV.wire; return R; }
function devSpawn(id) { const D = DV.D, st = D.st, S2 = D.S, R = devRes(), sz = D.size, fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
  if (id === 'ball') { for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(R.ball, R.ballM[i % 5]); S2.scene.add(m); DV.balls.push({ m, x: st.x + fx * 4 * sz + (Math.random() - 0.5) * 3, y: D.y + 3 + i * 0.6, z: st.z + fz * 4 * sz + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 2, vy: 0, vz: (Math.random() - 0.5) * 2 }); }
    while (DV.balls.length > 36) S2.scene.remove(DV.balls.shift().m); dlog('spawn(\'ball\', 6)', 1); }
  else if (id === 'bird') { const cx = st.x + fx * 7 * sz, cz = st.z + fz * 7 * sz; for (let i = 0; i < 6; i++) { const g = new THREE.Group(), body = new THREE.Mesh(R.body, R.bodyM), head = new THREE.Mesh(R.head, R.headM), beak = new THREE.Mesh(R.beak, R.beakM);
      body.scale.set(1, 0.85, 1.45); body.position.y = 0.16; head.position.set(0, 0.32, 0.18); beak.position.set(0, 0.31, 0.28); beak.rotation.x = PI / 2; const wl = new THREE.Group(), wr = new THREE.Group(); wl.add(new THREE.Mesh(R.wing, R.wingM)); wr.add(new THREE.Mesh(R.wing, R.wingM)); wr.scale.x = -1;
      wl.position.set(0.05, 0.24, 0); wr.position.set(-0.05, 0.24, 0); g.add(body, head, beak, wl, wr); g.scale.setScalar(1.4); S2.scene.add(g); let x = cx + (Math.random() - 0.5) * 5, z = cz + (Math.random() - 0.5) * 5; if (D.blocked(x, z)) { x = st.x + fx * 3; z = st.z + fz * 3; }
      DV.birds.push({ g, head, wl, wr, x, z, y: 0, yaw: Math.random() * PI * 2, st: 'peck', t: Math.random() * 3, vx: 0, vy: 0, vz: 0 }); }
    while (DV.birds.length > 24) S2.scene.remove(DV.birds.shift().g); dlog('spawn(\'pigeon\', 6)', 1); }
  else if (id === 'conf') { if (!DV.conf) { const N = 420, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), S2.mat({ lit: 0, side: THREE.DoubleSide }), N), cl = new THREE.Color(), C = ['#e84a5f', '#f2c628', '#2fc4b2', '#7ac0f0', '#f07a5a', '#b08af0', '#7ac860', '#ffffff'];
      for (let i = 0; i < N; i++) { m.setColorAt(i, cl.set(C[i % C.length])); } m.frustumCulled = false; m.material.wireframe = DV.wire; S2.scene.add(m); DV.conf = { m, P: Array.from({ length: N }, () => ({ life: 0 })), i: 0, o: new THREE.Object3D() }; }
    const Q = DV.conf; for (let k = 0; k < 150; k++) { const p = Q.P[Q.i = (Q.i + 1) % Q.P.length], a = Math.random() * PI * 2, s = 2 + Math.random() * 5;
      Object.assign(p, { x: st.x, y: D.y + 1.2 * sz, z: st.z, vx: Math.cos(a) * s, vy: 5 + Math.random() * 6, vz: Math.sin(a) * s, rx: Math.random() * 6, ry: Math.random() * 6, sx: (Math.random() - 0.5) * 12, sy: (Math.random() - 0.5) * 12, life: 7 + Math.random() * 3, rest: false }); } dlog('spawn(\'confetti\', 150)', 1); } }
function devWire() { const S2 = DV.D && DV.D.S; if (!S2) return; S2.scene.traverse(o => { if (!o.material || o.isPoints || o.isLine || o === DV.ring) return; for (const m of [].concat(o.material)) m.wireframe = DV.wire; }); }
function devColl() { const D = DV.D, S2 = D.S; if (!DV.collM && DV.coll) { const [X0, X1, Z0, Z1] = D.B, C = 2, gw = (X1 - X0) / C, gh = (Z1 - Z0) / C, K = new Uint8Array(gw * gh), P = [], CO = [];
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const k = maskAt(X0 + (i + 0.5) * C, Z0 + (j + 0.5) * C); K[j * gw + i] = k === MM.BLD || k === MM.TRENCH ? 1 : k === MM.WATER ? 2 : 0; }
    const edge = (a, b, x0, z0, x1, z1) => { if (a === b) return; const k = a || b, c = k === 1 ? [1, 0.23, 0.29] : [0.23, 0.69, 1]; P.push(x0, 0.3, z0, x1, 0.3, z1, x0, 2.6, z0, x1, 2.6, z1); CO.push(...c, ...c, ...c, ...c); };
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const a = K[j * gw + i], x = X0 + i * C, z = Z0 + j * C; if (i + 1 < gw) edge(a, K[j * gw + i + 1], x + C, z, x + C, z + C); if (j + 1 < gh) edge(a, K[(j + 1) * gw + i], x, z + C, x + C, z + C); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); g.userData.lin = true;
    DV.collM = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthTest: false, fog: false })); DV.collM.renderOrder = 10; DV.collM.frustumCulled = false; S2.scene.add(DV.collM);
    DV.ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.72, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x40ff80, transparent: true, opacity: 0.9, depthTest: false, fog: false })); DV.ring.renderOrder = 11; S2.scene.add(DV.ring); }
  if (DV.collM) { DV.collM.visible = DV.coll; DV.ring.visible = DV.coll; } }
function devWx() { const D = DV.D, S2 = D.S, k = DV.wx; D.fogK = k === 1 ? 0.6 : k === 2 ? 0.7 : 1; D.setHour(DV.hour);
  if (k === 1 && !DV.rain) { const N = 900, pos = new Float32Array(N * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); DV.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xa8b8d0, transparent: true, opacity: 0.45 }));
    DV.rain.frustumCulled = false; DV.rain.P = Array.from({ length: N }, () => [Math.random() * 60, Math.random() * 30, Math.random() * 60]); S2.scene.add(DV.rain); }
  if (k === 2 && !DV.snow) { const N = 1100, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); DV.snow = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.9 }));
    DV.snow.frustumCulled = false; DV.snow.P = Array.from({ length: N }, () => [Math.random() * 50, Math.random() * 24, Math.random() * 50, Math.random() * 6]); S2.scene.add(DV.snow); }
  if (DV.rain) DV.rain.visible = k === 1; if (DV.snow) DV.snow.visible = k === 2; }
// every game step (its own dt, after the dev speed): the things move
function devTick(dt) { const D = DV.D; if (!D || !D.S) return; if (DV.S !== D.S) { devDrop(); DV.S = D.S; if (DV.hour !== 19.5) D.setHour(DV.hour); if (DV.wire) devWire(); if (DV.coll) devColl(); if (DV.wx) devWx(); }
  const st = D.st, sz = D.size, G = 9.8 * D.grav; D.dog.scale.setScalar(1.25 * sz); if (!DV.start) DV.start = [st.x, st.z, st.yaw];
  for (const b of DV.balls) { b.vy -= G * dt; if (!D.grav) b.vy *= Math.exp(-dt * 0.5); b.y += b.vy * dt; if (b.y < 0.35) { b.y = 0.35; if (b.vy < 0) b.vy = -b.vy * 0.72; if (Math.abs(b.vy) < 0.5) b.vy = 0; const f = Math.exp(-dt * 1.1); b.vx *= f; b.vz *= f; }
    const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt; if (D.blocked(nx, b.z)) b.vx = -b.vx * 0.7; else b.x = nx; if (D.blocked(b.x, nz)) b.vz = -b.vz * 0.7; else b.z = nz;
    const dx = b.x - st.x, dz = b.z - st.z, d = Math.hypot(dx, dz) || 1, rr2 = 0.55 * sz + 0.35; if (d < rr2 && b.y - D.y < 1.4 * sz) { const k = Math.max(2.5, Math.abs(st.spd) * 1.3); b.vx = dx / d * k + Math.sin(st.yaw) * Math.abs(st.spd) * 0.4; b.vz = dz / d * k + Math.cos(st.yaw) * Math.abs(st.spd) * 0.4; b.vy = Math.max(b.vy, 2.2 + Math.abs(st.spd) * 0.15); b.x = st.x + dx / d * rr2; b.z = st.z + dz / d * rr2; }
    b.m.position.set(b.x, b.y, b.z); b.m.rotation.x += b.vz * dt / 0.35; b.m.rotation.z -= b.vx * dt / 0.35; }
  for (let i = DV.birds.length - 1; i >= 0; i--) { const b = DV.birds[i]; b.t += dt; const dm = Math.hypot(b.x - st.x, b.z - st.z);
    if (b.st === 'peck') { if (dm < 3.5 * Math.max(1, sz) && Math.abs(D.y - b.y) < 3 * Math.max(1, sz)) { b.st = 'fly'; b.t = 0; const a = Math.atan2(b.x - st.x, b.z - st.z) + (Math.random() - 0.5); b.vx = Math.sin(a) * 5; b.vz = Math.cos(a) * 5; b.vy = 3 + Math.random() * 2; b.yaw = a; }
      else { const pk = Math.sin(b.t * 7) > 0.3; b.head.position.y = pk ? 0.2 : 0.32; b.head.position.z = pk ? 0.24 : 0.18; if (Math.sin(b.t * 0.9 + i) > 0.7) { const nx = b.x + Math.sin(b.yaw) * 0.5 * dt, nz = b.z + Math.cos(b.yaw) * 0.5 * dt; if (!D.blocked(nx, nz)) { b.x = nx; b.z = nz; } else b.yaw += 1; } if (Math.random() < dt * 0.4) b.yaw += (Math.random() - 0.5) * 2; b.wl.rotation.z = b.wr.rotation.z = 0.1; } }
    else { b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.vy = Math.max(1.2, b.vy - dt); const f = Math.sin(b.t * 28) * 0.9; b.wl.rotation.z = f; b.wr.rotation.z = f; b.head.position.y = 0.32; if (b.t > 6) { D.S.scene.remove(b.g); DV.birds.splice(i, 1); continue; } }
    b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.yaw; }
  if (DV.conf) { const Q = DV.conf, o = Q.o; let any = false; Q.P.forEach((p, i) => { if (p.life <= 0) { if (p.was !== 0) { o.scale.setScalar(0); o.updateMatrix(); Q.m.setMatrixAt(i, o.matrix); p.was = 0; } return; } any = true; p.life -= dt; p.was = 1;
      if (!p.rest) { const dr = Math.exp(-dt * 1.8); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - G * 0.35 * dt; p.x += p.vx * dt + Math.sin(p.life * 3 + i) * dt * 0.4; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.sx * dt; p.ry += p.sy * dt; if (p.y < 0.02) { p.y = 0.02; p.rest = true; p.rx = -PI / 2; p.ry = 0; } }
      o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx, p.ry, 0); o.scale.setScalar(Math.min(1, p.life)); o.updateMatrix(); Q.m.setMatrixAt(i, o.matrix); }); Q.m.instanceMatrix.needsUpdate = true; Q.m.visible = any; }
  const cam = D.S.cam.position;
  if (DV.rain && DV.rain.visible) { const a = DV.rain.geometry.attributes.position.array; DV.rain.P.forEach((p, i) => { p[1] -= 22 * dt; if (p[1] < 0) p[1] += 30; const x = cam.x + ((p[0] - cam.x) % 60 + 90) % 60 - 30, z = cam.z + ((p[2] - cam.z) % 60 + 90) % 60 - 30, y = p[1] + Math.max(0, cam.y - 15);
      a.set([x, y, z, x + 0.08, y + 0.8, z], i * 6); }); DV.rain.geometry.attributes.position.needsUpdate = true; }
  if (DV.snow && DV.snow.visible) { const a = DV.snow.geometry.attributes.position.array; DV.snow.P.forEach((p, i) => { p[1] -= 1.3 * dt; if (p[1] < 0) p[1] += 24; p[3] += dt;
      a[i * 3] = cam.x + ((p[0] - cam.x) % 50 + 75) % 50 - 25 + Math.sin(p[3]) * 0.4; a[i * 3 + 1] = p[1] + Math.max(0, cam.y - 12); a[i * 3 + 2] = cam.z + ((p[2] - cam.z) % 50 + 75) % 50 - 25 + Math.cos(p[3] * 0.8) * 0.4; }); DV.snow.geometry.attributes.position.needsUpdate = true; }
  if (DV.ring && DV.ring.visible) { DV.ring.position.set(st.x, D.y + 0.06, st.z); DV.ring.scale.setScalar(sz); } }
// every frame the window's open
function devUpdate(dt) { if (!DV.con || DV.err) return; const e = DV.e;
  if (!DV.D && e && e.dev) { DV.D = e.dev; Object.assign(DV.D, { on: true, tick: devTick, speed: 1, fly: false, size: 1, grav: 1, y: 0, vy: 0, fogK: 1 }); }
  if (DV.con.state === 'game:mini:title' && e && e.init) { const t0 = performance.now(); DV.con.key('Enter', true); DV.con.key('Enter', false); DV.built = true; dlog(`Built in ${Math.round(performance.now() - DV.t0)} ms`, 2); dlog('Running. Arrows walk, 1 to 0 tools.', 0); }
  const s = clamp(400 * PC.k / 384, 1, 6); if (Math.abs(DV.con.kit.SC - s) > 0.01) DV.con.resize(s); DV.con.update(dt, true);
  DV.fps = DV.fps * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05; DV.code += dt * 0.35; DV.hlT = Math.max(0, DV.hlT - dt); DV.hotT = Math.max(0, DV.hotT - dt); }
const tState = id => id === 'time' ? clockStr(DV.hour) : id === 'speed' ? SPEEDS[DV.sp][1] : id === 'fly' ? (DV.fly ? 'On' : 'Off') : id === 'size' ? SIZES[DV.sz][1] : id === 'grav' ? GRAVS[DV.gv][1] : id === 'wire' ? (DV.wire ? 'On' : 'Off') : id === 'coll' ? (DV.coll ? 'On' : 'Off') : id === 'wx' ? WXS[DV.wx] : id === 'tp' ? (DV.map ? 'Open' : 'Map') : 'All';
const tOn = id => (id === 'speed' && DV.sp) || (id === 'fly' && DV.fly) || (id === 'size' && DV.sz) || (id === 'grav' && DV.gv) || (id === 'wire' && DV.wire) || (id === 'coll' && DV.coll) || (id === 'wx' && DV.wx) || (id === 'tp' && DV.map);
const tBox = i => [DVL.tx + (i % 2) * 107, DVL.top + ((i / 2) | 0) * 55, 99, 48], sBox = i => [DVL.tx + i * 71, DVL.top + 279, 64, 54], SLD = { x: DVL.tx + 10, y: DVL.top + 388, w: 186 };
const mapBox = () => { const [X0, X1, Z0, Z1] = DV.D ? DV.D.B : [0, 1, 0, 1], a = (X1 - X0) / (Z1 - Z0), h = Math.min(DVL.gh - 24, 320 / a); return [DVL.gx + 12, DVL.top + (DVL.gh - h) / 2, h * a, h]; };
/* a tool: its name, what it's set to; lit in the accent while it changes the game */
function tool(c, id, nm, key, x, y, w, h, on, s, icon) { const hot = DV.hot === id && DV.hotT > 0, e = ez('h' + id, G.hot === id || hot ? 1 : 0), tc = on ? '#06302c' : G.T.ink; if (on) gelS(c, x, y, w, h, 14, G.acc); else soft(c, x, y, w, h, 14, e); if (icon) { glyph(c, icon, x + w / 2, y + 19, 18, tc); say(c, nm, x + w / 2, y + 40, 11.5, 600, tc, 'center'); } else { say(c, nm, x + 12, y + 16, 13, 600, tc); say(c, s, x + 12, y + 33, 12, 500, on ? tc : G.T.ink2); } hit(id, x, y, w, h, key); }
APPS.dev = {
  title: () => "Miko's Life",
  head(c, P) { const x = headEnd(c, P) + 18, s = DV.err ? 'Build failed' : DV.built ? `${Math.round(DV.fps)} fps` : 'Building'; c.fillStyle = DV.err ? '#ff6a5a' : DV.built ? '#5fe08a' : '#ffd23a'; ball(c, x, HY, 4.5); c.fill(); say(c, s, x + 12, HY, 13, 500, G.T.ink2); seg(c, 'dt', HRX(P) - 150, HY - 15, 150, 30, ['Code', 'Log'], DV.tab); },
  draw(c, P, k, live) { const { top, gx, gw, gh, ly, lh: PH2 } = DVL;
    // the game, or the map to teleport on over it
    c.save(); rr(c, gx, top, gw, gh, 14); c.clip(); c.fillStyle = '#0a0a10'; c.fillRect(gx, top, gw, gh); if (DV.cv && DV.built) { c.imageSmoothingEnabled = true; c.drawImage(DV.cv, gx, top, gw, gh); } else say(c, DV.err || 'Building the Old Port', gx + gw / 2, top + gh / 2, 16, 600, '#fff', 'center');
    if (DV.map && DV.D) { const [mx, my, mw, mh] = mapBox(), [X0, X1, Z0, Z1] = DV.D.B, L = devPlaces(), st = DV.D.st, lx = mx + mw + 12, lw = gx + gw - 10 - lx; c.fillStyle = 'rgba(14,14,22,.86)'; c.fillRect(gx, top, gw, gh); c.save(); rr(c, mx, my, mw, mh, 10); c.clip(); c.imageSmoothingEnabled = false; c.drawImage(devMap(), mx, my, mw, mh); c.imageSmoothingEnabled = true; c.restore(); if (live) hit('map', mx, my, mw, mh);
      const px = x => mx + (x - X0) / (X1 - X0) * mw, pz = z => my + (z - Z0) / (Z1 - Z0) * mh; L.forEach(([nm, x, z], i) => { c.fillStyle = i === DV.mi ? G.acc : '#fff'; ball(c, px(x), pz(z), i === DV.mi ? 5 : 3); c.fill(); });
      c.fillStyle = c.strokeStyle = '#ff7a5a'; ball(c, px(st.x), pz(st.z), 5); c.fill(); c.lineWidth = 2; c.beginPath(); c.moveTo(px(st.x), pz(st.z)); c.lineTo(px(st.x) + Math.sin(st.yaw) * 11, pz(st.z) + Math.cos(st.yaw) * 11); c.stroke(); c.lineWidth = 1;
      L.forEach(([nm], i) => { const y = top + 12 + i * 31, on = i === DV.mi; if (on) gelS(c, lx, y, lw, 28, 14, G.acc); hit('pl' + i, lx, y, lw, 28); say(c, clip(c, nm, lw - 24, 12.5, 600), lx + 12, y + 14, 12.5, 600, on ? '#06302c' : '#fff'); }); } c.restore(); edge(c, gx, top, gw, gh, 14, 0.5);
    // under it the code, scrolling as if someone reads it (a tool's own lines light up when it's used), or the log
    card(c, gx, ly, gw, PH2, 14, 'rgba(6,6,12,.55)'); c.save(); rr(c, gx, ly, gw, PH2, 14); c.clip(); const lh = 17;
    if (DV.tab === 0) { const n = Math.ceil(PH2 / lh) + 1, f = DV.code % SRC.length, i0 = Math.floor(f), off = (f - i0) * lh, F = `500 11.5px ${MONO}`; c.font = F; const cw = c.measureText('M').width; c.textBaseline = 'middle';
      for (let q = 0; q < n; q++) { const L = (i0 + q) % SRC.length, y = ly + 13 + q * lh - off; if (L === DV.hl && DV.hlT > 0) { c.fillStyle = fade(G.acc, 0.34 * Math.min(1, DV.hlT)); rr(c, gx + 6, y - 8.5, gw - 12, lh, 6); c.fill(); }
        c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.5)'; c.fillText(String(L + 1), gx + 32, y); c.textAlign = 'left'; let n0 = 0; for (const [s, col] of SRCT[L]) { if (s.trim()) { c.fillStyle = col; c.fillText(s, gx + 44 + n0 * cw, y); } n0 += s.length; } } }
    else DV.log.slice(-Math.floor((PH2 - 8) / lh)).forEach(([tm, s, q], i) => { const y = ly + 14 + i * lh; txt(c, tm, gx + 14, y, `500 11.5px ${MONO}`, 'rgba(255,255,255,.62)'); txt(c, s, gx + 60, y, `500 11.5px ${MONO}`, ['#eceaf4', '#8fd0ff', '#7ef0a8', '#ffd86a'][q]); });
    c.restore();
    // the tools, the things to drop in, the hour
    TOOLS.forEach(([id, nm, key], i) => tool(c, id, nm, key, ...tBox(i), tOn(id), tState(id))); SPAWN.forEach(([id, nm, key], i) => tool(c, id, nm, key, ...sBox(i), false, '', ['ball', 'bird', 'conf'][i]));
    say(c, 'Time of day', DVL.tx, SLD.y - 26, 12.5, 600); say(c, clockStr(DV.hour), DVL.tx + 206, SLD.y - 26, 12.5, 600, G.T.ink, 'right');
    slider(c, 'hour', SLD.x, SLD.y, SLD.w, DV.hour / 24, { track: grad(c, SLD.x, 0, SLD.x + SLD.w, 0, [[0, '#2a3470'], [0.25, '#e89a7a'], [0.5, '#8ac4f0'], [0.79, '#e8806a'], [1, '#2a3470']]) }); },
  key(e) { const k = e.code;
    if (DV.map && DV.D) { const P = devPlaces(); if (k === 'ArrowUp' || k === 'ArrowDown') { DV.mi = (DV.mi + (k === 'ArrowDown' ? 1 : P.length - 1)) % P.length; click(); return; } if (k === 'Enter' || k === 'Space' || k === 'NumpadEnter') { if (!e.repeat) { const [n, x, z] = P[DV.mi]; devGo(n, x, z); } return; } if (k === 'ArrowLeft' || k === 'ArrowRight') return; }
    if (k === 'KeyL') { if (!e.repeat) { DV.tab ^= 1; click(); } return; } if (TKEY[k]) { if (!e.repeat || TKEY[k] === 'time') devTool(TKEY[k]); return; } if (k === 'Enter' || k === 'NumpadEnter' || k === 'KeyP' || k === 'Backspace') return;/* (the game never pauses or quits under the editor) */
    if (DV.con) DV.con.key(k, true); },
  keyup(e) { if (DV.con) DV.con.key(e.code, false); },
  back() { if (DV.map) { DV.map = false; return true; } return false; },
  click(x, y, P, id) { if (!id) return; if (TOOLS.some(t => t[0] === id) || SPAWN.some(t => t[0] === id)) return devTool(id); if (/^dt\d/.test(id)) { DV.tab = +id[2]; click(); return; } if (id === 'hour') { DV.drag = true; return this.move(x, y); }
    if (id === 'map') { const [mx, my, mw, mh] = mapBox(), [X0, X1, Z0, Z1] = DV.D.B; return devGo('a spot', X0 + (x - mx) / mw * (X1 - X0), Z0 + (y - my) / mh * (Z1 - Z0)); }
    if (/^pl\d/.test(id)) { DV.mi = +id[2]; const [n, px, pz] = devPlaces()[DV.mi]; devGo(n, px, pz); } },
  move(x) { if (!DV.drag || !DV.D) return; const h = Math.round(clamp((x - SLD.x) / SLD.w, 0, 1) * 24 * 4) / 4; if (h !== DV.hour) { DV.hour = h % 24; DV.D.setHour(DV.hour); } },
  up() { if (DV.drag) { DV.drag = false; dlog(`setHour(${DV.hour})  ${clockStr(DV.hour)}`, 1); } },
  hint: () => DV.map ? 'up down choose · enter go · x close map' : 'arrows walk · shift run · space jump · 1-0 tools · q e r drop · l log · x close' };

// ---------------------------------------------------------------- Makko Snacks: the Fanal game, run here in its own console, inside a window
const MK = { con: null, cv: null, err: '' };
function makkoOpen() { if (!MK.con) { MK.cv = document.createElement('canvas'); MK.cv.width = 768; MK.cv.height = 432; const snd = { get ctx() { return AU.ctx; }, get out() { return out(); }, get noise() { return AU.noise; } };
    MK.con = createConsole(MK.cv, snd, { noTown: true }); }
  if (!MK.con.ids.includes('makko')) { MK.err = 'Makko Snacks is not on this computer yet.'; return; } MK.err = ''; const p = MK.con.open('makko', { intro: true }); if (p && p.catch) p.catch(() => { MK.err = 'Makko Snacks would not start.'; }); }
APPS.makko = {
  draw(c, P, k) { const h = CHI, w = h * 16 / 9, x = WX + (WW - w) / 2; c.save(); rr(c, x, BY, w, h, 14); c.clip(); c.fillStyle = '#000'; c.fillRect(x, BY, w, h); if (MK.err || !MK.cv) say(c, MK.err || '', WX + WW / 2, BY + h / 2, 16, 600, '#fff', 'center'); else { c.imageSmoothingEnabled = true; c.drawImage(MK.cv, x, BY, w, h); } c.restore(); edge(c, x, BY, w, h, 14, 0.6); },
  key(e) { if (MK.con) MK.con.key(e.code, true); },
  hint: () => 'arrows choose · space act · enter pause · x close' };

// ---------------------------------------------------------------- Background (both, 2026-12-05, the owner): each desk its own wallpapers, all drawn here, no pictures; the choice is
//  saved (miko.desks: progress, a new game is the first of each) and shows on the monitor in the room. Mark's last one is his own Pixels picture (W in Pixels picks it too)
const WPKEY = 'miko.desks', srnd = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const blob = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
function grain(c, n, a, seed) { const R = srnd(seed); for (let i = 0; i < n; i++) { c.fillStyle = R() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; c.fillRect(R() * LW, R() * LH, 1.4, 1.4); } }
function leaf(c, x, y, L, rot, col, slits, bg) { c.save(); c.translate(x, y); c.rotate(rot); const W2 = L * 0.42; c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(W2, -L * 0.1, W2 * 1.1, -L * 0.75, 0, -L); c.bezierCurveTo(-W2 * 1.1, -L * 0.75, -W2, -L * 0.1, 0, 0); c.fill(); c.clip();
  c.strokeStyle = 'rgba(255,255,240,.28)'; c.lineWidth = Math.max(1, L * 0.012); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L * 0.96); c.stroke();
  if (slits) { c.strokeStyle = bg; c.lineWidth = L * 0.035; c.lineCap = 'round'; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const yy = -L * (0.15 + i * 0.13); c.beginPath(); c.moveTo(s * W2 * 1.2, yy - L * 0.05); c.lineTo(s * W2 * 0.35, yy + L * 0.03); c.stroke(); } c.lineCap = 'butt'; }
  else { c.strokeStyle = 'rgba(255,255,240,.16)'; c.lineWidth = 1; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const yy = -L * (0.12 + i * 0.14); c.beginPath(); c.moveTo(0, yy); c.quadraticCurveTo(s * W2 * 0.5, yy - L * 0.04, s * W2 * 0.8, yy - L * 0.12); c.stroke(); } }
  c.restore(); }
// the owner's two pictures (assets/desktops: personal use, never published), each cropped to the screen once; without them (the public copy) our own painted ones
const IMG = { v: 0, mac: null, xp: null };
function wallImg(key, src, crop) { try { if (!hasMedia(src)) return; const im = new Image(); im.onload = () => { const cv = mkc(LW, LH); crop(cv.getContext('2d'), im, im.width / 640); IMG[key] = cv; IMG.v++; PC.dirty = true; for (const P of Object.values(PCS)) drawMirror(P); }; im.src = src; } catch (e) {} }
wallImg('mac', 'assets/desktops/mac_wall.jpg', (c, im) => { const sh = im.width * 9 / 16; c.drawImage(im, 0, (im.height - sh) / 2, im.width, sh, 0, 0, LW, LH); });
wallImg('xp', 'assets/desktops/xp_ref.jpg', (c, im, u) => { const sh = im.width * 9 / 16, sy = 30 * u, s = LW / im.width; c.drawImage(im, 0, sy, im.width, sh, 0, 0, LW, LH);
  c.drawImage(im, 305 * u, 228 * u, 13 * u, 24 * u, 318 * u * s, (228 * u - sy) * s, 13 * u * s, 24 * u * s); });/* (its picture above the taskbar; the pointer in it painted out with the sky beside it) */
function aurora(c) { c.fillStyle = grad(c, 0, 0, 0, LH, [[0, '#0e0a26'], [0.45, '#2a1352'], [1, '#13081f']]); c.fillRect(0, 0, LW, LH);
  blob(c, 600, 200, 440, 'rgba(190,50,180,.5)'); blob(c, 680, 140, 260, 'rgba(255,110,200,.4)'); blob(c, 220, 380, 320, 'rgba(110,60,210,.38)'); blob(c, 500, 360, 240, 'rgba(255,170,235,.3)');
  c.globalCompositeOperation = 'lighter';/* (soft rays fanning up from low in the middle: each three wedges, narrower and brighter inside) */
  for (const [a, len, w, al] of [[-1.32, 460, 60, 0.16], [-1.1, 380, 46, 0.12], [-0.42, 420, 40, 0.14], [-0.08, 470, 52, 0.22], [0.12, 520, 60, 0.26], [0.32, 500, 50, 0.2], [0.55, 430, 44, 0.16], [0.95, 360, 50, 0.13], [1.25, 300, 60, 0.12]])
    for (const q of [1, 0.6, 0.3]) { c.save(); c.translate(440, 390); c.rotate(a); const g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, 'rgba(255,200,245,0)'); g.addColorStop(0.3, `rgba(255,190,240,${al * 0.6})`); g.addColorStop(1, 'rgba(240,140,230,0)'); c.fillStyle = g;
      c.beginPath(); c.moveTo(-w * q * 0.12, 0); c.lineTo(-w * q, -len); c.lineTo(w * q, -len); c.lineTo(w * q * 0.12, 0); c.closePath(); c.fill(); c.restore(); }
  c.globalCompositeOperation = 'source-over'; const R = srnd(71);
  for (let i = 0; i < 170; i++) { const x = R() * LW, y = R() * LH, b = R(); c.fillStyle = `rgba(255,255,255,${0.25 + b * 0.6})`; c.fillRect(x, y, b > 0.92 ? 2 : 1.2, b > 0.92 ? 2 : 1.2); if (b > 0.96) blob(c, x + 1, y + 1, 5, 'rgba(255,240,255,.5)'); } }
function hill(c) { c.fillStyle = grad(c, 0, 0, 0, 340, [[0, '#1c56d6'], [0.55, '#4a8ced'], [1, '#a9cdf5']]); c.fillRect(0, 0, LW, LH); const R = srnd(29);
  for (const [x, y, w, n] of [[110, 40, 150, 7], [640, 50, 180, 8], [250, 150, 80, 4], [500, 250, 150, 7], [760, 270, 200, 9], [300, 300, 120, 5], [860, 150, 90, 4], [80, 220, 110, 5]])
    for (let i = 0; i < n; i++) blob(c, x + (R() - 0.5) * w, y + (R() - 0.5) * w * 0.22, w * (0.12 + R() * 0.12), 'rgba(255,255,255,.75)');
  c.fillStyle = '#7088aa'; c.beginPath(); c.moveTo(800, 400); c.quadraticCurveTo(900, 376, LW, 384); c.lineTo(LW, 430); c.lineTo(800, 430); c.fill();
  c.fillStyle = grad(c, 0, 320, 0, LH, [[0, '#6ab43c'], [0.35, '#4f9a26'], [1, '#2f7212']]); c.beginPath(); c.moveTo(0, 380); c.bezierCurveTo(150, 335, 300, 318, 470, 330); c.bezierCurveTo(660, 345, 850, 385, LW, 405); c.lineTo(LW, LH); c.lineTo(0, LH); c.fill();
  blob(c, 330, 400, 280, 'rgba(190,235,110,.28)'); c.fillStyle = 'rgba(30,70,10,.35)'; c.beginPath(); c.moveTo(0, 492); c.quadraticCurveTo(480, 462, LW, 486); c.lineTo(LW, LH); c.lineTo(0, LH); c.fill();
  for (let i = 0; i < 900; i++) { c.fillStyle = R() < 0.5 ? 'rgba(200,240,120,.18)' : 'rgba(20,60,10,.18)'; c.fillRect(R() * LW, 360 + R() * 180, 1.2, 2.4); } }
const WP_HILL = ['Hill', c => IMG.xp ? c.drawImage(IMG.xp, 0, 0, LW, LH) : hill(c)], WP_AUR = ['Aurora', c => IMG.mac ? c.drawImage(IMG.mac, 0, 0, LW, LH) : aurora(c)];
const MIKO_PX = ['........ww........', '......rrrrrr......', '.....rrrrrrrr.....', '....rrrrrrrrrr....', '.oo.wwwwwwwwww.oo.', '.oooooooooooooooo.', '.oooooooooooooooo.', '.ooookooooookoooo.', '.oowwoooooooowwoo.', '..owwwwwkkwwwwwo..',
  '..owwwwwwwwwwwwo..', '...owwwkkkkwwwo...', '....owwwwwwwwo....', '.....oooooooo.....', '....oooowwoooo....', '...oooowwwwoooo...', '...oooowwwwoooo...', '...owwoooooowwo...'];
const WPS = {
  emily: [WP_HILL, WP_AUR,
    ['Dusk', c => { c.fillStyle = grad(c, 0, 0, 0, LH, [[0, '#f4c4a4'], [0.55, '#e8b4b4'], [1, '#a99ccc']]); c.fillRect(0, 0, LW, LH);
      c.fillStyle = 'rgba(255,240,210,.85)'; ell(c, 690, 250, 54, 54); c.fill(); c.fillStyle = 'rgba(255,240,210,.25)'; ell(c, 690, 250, 84, 84); c.fill();
      for (const [y0, col, a, f] of [[330, '#b98fb0', 40, 0.006], [380, '#8f7aa8', 34, 0.009], [430, '#6d6494', 30, 0.012], [480, '#4f4a76', 22, 0.017]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, LH); for (let x = 0; x <= LW; x += 16) c.lineTo(x, y0 - Math.sin(x * f + y0) * a - Math.sin(x * f * 2.3) * a * 0.3); c.lineTo(LW, LH); c.fill(); } }],
    ['Blush', c => { c.fillStyle = grad(c, 0, 0, LW, LH, [[0, '#f6e6dc'], [1, '#ecdcec']]); c.fillRect(0, 0, LW, LH);
      for (const [x, y, r, col] of [[180, 140, 380, 'rgba(244,170,170,.75)'], [760, 110, 340, 'rgba(250,214,150,.7)'], [640, 470, 420, 'rgba(176,160,226,.7)'], [120, 500, 300, 'rgba(160,210,190,.6)'], [470, 290, 260, 'rgba(255,236,226,.8)']]) blob(c, x, y, r, col); grain(c, 5000, 0.035, 7); }],
    ['Film', c => { c.fillStyle = grad(c, 0, 0, 0, LH, [[0, '#1d3a44'], [0.45, '#d08a54'], [0.62, '#e8b070'], [1, '#2a2020']]); c.fillRect(0, 0, LW, LH); const R = srnd(31);
      c.fillStyle = '#1a1416'; c.beginPath(); c.moveTo(0, 330); for (let x = 0, h = 300; x <= LW; x += 40 + R() * 50) { h = 230 + R() * 110; c.lineTo(x, h); c.lineTo(x + 40, h); } c.lineTo(LW, 380); c.lineTo(LW, LH); c.lineTo(0, LH); c.fill();
      for (let i = 0; i < 26; i++) { c.fillStyle = R() < 0.6 ? 'rgba(255,196,120,.9)' : 'rgba(255,230,190,.5)'; c.fillRect(R() * LW, 280 + R() * 90, 7, 10); }
      c.fillStyle = '#121012'; c.fillRect(250, 300, 5, 150); blob(c, 252, 300, 70, 'rgba(255,214,150,.55)'); c.fillStyle = '#ffe2b0'; ell(c, 252, 300, 7, 5); c.fill();
      c.fillStyle = 'rgba(255,190,120,.18)'; c.fillRect(0, 450, LW, 40); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,214,160,.3)'; c.fillRect(R() * LW, 452 + R() * 34, 20 + R() * 50, 1.5); }
      c.fillStyle = '#0e0c0e'; ell(c, 600, 410, 11, 12); c.fill(); c.beginPath(); c.moveTo(589, 420); c.lineTo(584, 470); c.lineTo(616, 470); c.lineTo(611, 420); c.fill(); c.beginPath(); c.moveTo(560, 400); c.quadraticCurveTo(600, 340, 640, 400); c.fill(); c.fillRect(599, 372, 2, 40);
      grain(c, 9000, 0.06, 13); c.fillStyle = '#000'; c.fillRect(0, 0, LW, 62); c.fillRect(0, LH - 62, LW, 62);
      txt(c, 'On marche un peu ?', LW / 2, LH - 90, 'italic 400 22px Literata, Georgia, serif', '#fff8e0', 'center'); }],
    ['Leaves', c => { const bg = '#efe6d6'; c.fillStyle = bg; c.fillRect(0, 0, LW, LH); const R = srnd(5), G = ['#2f5a3a', '#3d6e44', '#557f4a', '#26483a', '#6c8f52'];
      for (const [x, y, L, r, sl] of [[-20, 560, 380, 0.7, 1], [990, 600, 420, -0.6, 1], [880, -40, 300, 2.6, 0], [60, -30, 260, -2.5, 0], [300, 600, 240, 0.15, 0], [700, 590, 260, -0.2, 0], [480, 620, 200, 0.05, 1]]) leaf(c, x, y, L, r, G[(R() * 5) | 0], sl, bg);
      for (let i = 0; i < 14; i++) { const x = 420 + R() * 160, y = -10 + i * 22; leaf(c, x + Math.sin(i) * 30, y, 34, (i % 2 ? 1 : -1) * 2.2, G[i % 5], 0, bg); } grain(c, 3000, 0.04, 9); }],
    ['Montréal', c => { c.fillStyle = grad(c, 0, 0, 0, LH, [[0, '#14183a'], [0.55, '#4a2d5e'], [0.75, '#c06a6a'], [1, '#1a1426']]); c.fillRect(0, 0, LW, LH); const R = srnd(17);
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,240,${0.3 + R() * 0.6})`; c.fillRect(R() * LW, R() * 230, 1.6, 1.6); } c.save(); c.beginPath(); c.arc(820, 90, 22, 0, PI * 2); c.clip(); c.fillStyle = '#f6ecd2'; c.beginPath(); c.rect(790, 60, 60, 60); c.arc(811, 84, 20, 0, PI * 2); c.fill('evenodd'); c.restore();/* (a crescent) */
      c.fillStyle = '#231a34'; c.beginPath(); c.moveTo(0, 340); c.bezierCurveTo(140, 250, 300, 220, 420, 260); c.bezierCurveTo(500, 290, 560, 330, 640, 340); c.lineTo(640, 400); c.lineTo(0, 400); c.fill();
      c.strokeStyle = '#f6f0ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(300, 236); c.lineTo(300, 200); c.moveTo(290, 212); c.lineTo(310, 212); c.stroke(); blob(c, 300, 215, 26, 'rgba(240,230,255,.35)');
      c.fillStyle = '#1a1328'; for (const [x, w, h] of [[360, 40, 150], [410, 56, 190], [476, 36, 120], [520, 60, 230], [590, 44, 170], [640, 70, 140], [716, 40, 110]]) { c.fillRect(x, 400 - h, w, h); for (let y = 400 - h + 8; y < 392; y += 10) for (let xx = x + 5; xx < x + w - 4; xx += 8) if (R() < 0.35) { c.fillStyle = 'rgba(255,214,140,.8)'; c.fillRect(xx, y, 3, 4); c.fillStyle = '#1a1328'; } }
      c.fillStyle = '#b87a4a'; c.beginPath(); c.moveTo(520, 170); c.lineTo(550, 120); c.lineTo(580, 170); c.fill();
      c.fillStyle = '#1a1328'; c.beginPath(); c.moveTo(840, 400); c.lineTo(868, 200); c.lineTo(884, 206); c.lineTo(870, 400); c.fill(); c.beginPath(); c.moveTo(780, 400); c.quadraticCurveTo(860, 330, 940, 400); c.fill();
      c.fillStyle = '#0e0b16'; c.fillRect(0, 400, LW, LH - 400); c.strokeStyle = '#2a2040'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 380); c.lineTo(LW, 380); c.stroke(); c.lineWidth = 2;
      for (let x = 0; x < LW; x += 40) { c.beginPath(); c.moveTo(x, 380); c.lineTo(x + 20, 350 + 8 * Math.sin(x / 120)); c.lineTo(x + 40, 380); c.stroke(); } c.strokeStyle = '#2a2040'; for (let x = 60; x < LW; x += 220) { c.beginPath(); c.moveTo(x, 380); c.lineTo(x, 420); c.stroke(); }
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,200,140,${0.15 + R() * 0.3})`; c.fillRect(R() * LW, 410 + R() * 120, 10 + R() * 40, 1.5); } }],
    ['Riso', c => { c.fillStyle = '#f2ebde'; c.fillRect(0, 0, LW, LH); c.globalCompositeOperation = 'multiply';
      for (const [x, y, r, col] of [[330, 260, 170, '#f28ca8'], [470, 300, 150, '#5fa8e0'], [610, 240, 130, '#f6cf4a'], [180, 420, 80, '#5fa8e0'], [800, 420, 90, '#f28ca8']]) { c.fillStyle = col; ell(c, x, y, r, r); c.fill(); }
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(31,29,26,.12)'; for (let y = 0; y < LH; y += 9) for (let x = (y / 9) % 2 * 4.5; x < LW; x += 9) { ell(c, x, y, 1.1, 1.1); c.fill(); } grain(c, 4000, 0.05, 3); }] ],
  mark: [WP_AUR, WP_HILL,
    ['Waves', c => { c.fillStyle = grad(c, 0, 0, LW, LH, [[0, '#0d0f1e'], [1, '#22163a']]); c.fillRect(0, 0, LW, LH);
      c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 1; for (let x = 0; x < LW; x += 40) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, LH); c.stroke(); } for (let y = 0; y < LH; y += 40) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(LW, y + 0.5); c.stroke(); }
      for (const [col, a, f, ph] of [['rgba(240,122,170,.75)', 70, 0.018, 0], ['rgba(90,200,192,.7)', 50, 0.026, 1.7], ['rgba(242,198,40,.5)', 34, 0.04, 3.1]]) { c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); for (let x = 0; x <= LW; x += 4) { const e = Math.sin(x / LW * PI); c.lineTo(x, 300 + Math.sin(x * f + ph) * a * e * (0.6 + 0.4 * Math.sin(x * 0.07 + ph))); } c.stroke(); } }],
    ['Synth', c => { const hz = 330; c.fillStyle = grad(c, 0, 0, 0, hz, [[0, '#120a2a'], [0.6, '#5a1a6a'], [1, '#e0507a']]); c.fillRect(0, 0, LW, hz); const R = srnd(23);
      for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.5})`; c.fillRect(R() * LW, R() * 200, 1.5, 1.5); }
      c.save(); c.beginPath(); c.rect(0, 0, LW, hz); c.clip(); c.fillStyle = grad(c, 0, 170, 0, hz, [[0, '#ffd84a'], [1, '#ff4a8a']]); ell(c, 480, hz, 130, 130); c.fill(); c.fillStyle = '#5a1a6a'; for (let i = 0; i < 6; i++) c.fillRect(340, hz - 16 - i * 17, 280, 3 + i * 0.9); c.restore();
      c.fillStyle = '#1a0a2a'; c.beginPath(); c.moveTo(0, hz); for (const [x, y] of [[90, 270], [180, 300], [260, 250], [360, hz], [600, hz], [690, 260], [780, 290], [870, 240], [LW, 280]]) c.lineTo(x, y); c.lineTo(LW, hz); c.fill();
      c.fillStyle = '#0c0618'; c.fillRect(0, hz, LW, LH - hz); c.strokeStyle = 'rgba(255,80,200,.75)'; c.lineWidth = 1.5; for (let i = -20; i <= 20; i++) { c.beginPath(); c.moveTo(480 + i * 16, hz); c.lineTo(480 + i * 120, LH); c.stroke(); }
      for (let i = 0; i < 12; i++) { const y = hz + Math.pow(i / 11, 2.2) * (LH - hz); c.beginPath(); c.moveTo(0, y); c.lineTo(LW, y); c.stroke(); } c.fillStyle = 'rgba(255,80,200,.25)'; c.fillRect(0, hz - 1, LW, 3); }],
    ['Waveform', c => { c.fillStyle = '#0e0e14'; c.fillRect(0, 0, LW, LH); const R = srnd(41), mid = 290, g = grad(c, 0, 0, LW, 0, [[0, '#5ac8c0'], [0.5, '#b08af0'], [1, '#f07a5a']]);
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1; for (let x = 60; x < LW; x += 105) { c.beginPath(); c.moveTo(x + 0.5, 70); c.lineTo(x + 0.5, LH - 40); c.stroke(); txt(c, String((x - 60) / 105 + 1), x + 4, 80, '500 10px Inter, sans-serif', 'rgba(255,255,255,.3)'); }
      c.fillStyle = g; for (let x = 60; x < LW - 40; x += 4) { const b = (x - 60) % 105, beat = Math.exp(-b / 26), a = (0.18 + 0.75 * beat) * (0.55 + 0.45 * R()) * 140; c.fillRect(x, mid - a, 2.4, a * 2); }
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(372, 70, 2, LH - 110); txt(c, 'miko_04.wav', 60, 48, '600 13px Inter, sans-serif', 'rgba(236,232,244,.7)'); txt(c, '96 BPM', LW - 40, 48, '600 13px Inter, sans-serif', 'rgba(236,232,244,.45)', 'right'); }],
    ['Miko', c => { c.fillStyle = '#1b1a22'; c.fillRect(0, 0, LW, LH); const s = 16, R = srnd(57), C = { r: '#d8343c', w: '#f4efe6', o: '#c8703a', k: '#14121c' };
      for (let i = 0; i < 40; i++) { c.fillStyle = R() < 0.3 ? '#f2c628' : '#f4efe6'; c.fillRect(((R() * LW / 8) | 0) * 8, ((R() * 300 / 8) | 0) * 8, 4, 4); } c.fillStyle = '#f2c628'; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i - 3.5) ** 2 + (j - 3.5) ** 2 < 14 && (i - 5.6) ** 2 + (j - 2.4) ** 2 > 11) c.fillRect(760 + i * 8, 64 + j * 8, 8, 8);
      const x0 = LW / 2 - 9 * s, y0 = 140; MIKO_PX.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) { c.fillStyle = C[ch]; c.fillRect(x0 + x * s, y0 + y * s, s, s); } }));
      c.fillStyle = '#7ac860'; c.fillRect(0, y0 + 18 * s, LW, 8); c.fillStyle = '#3d6e44'; c.fillRect(0, y0 + 18 * s + 8, LW, LH); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x0 + 2 * s, y0 + 18 * s + 8, 14 * s, 8); }],
    ['Code', c => { c.fillStyle = '#15161e'; c.fillRect(0, 0, LW, LH); c.fillStyle = '#1b1c26'; c.fillRect(232, 0, 54, LH); const KW = /\b(import|from|export|function|const|let|for|if|while|return)\b/g;
      SRC.slice(0, 30).forEach((l, i) => { const y = 44 + i * 16.4; txt(c, String(i + 1), 272, y, `400 12px ${MONO}`, 'rgba(236,232,244,.25)', 'right'); let x = 302; c.font = `400 13px ${MONO}`;
        const col = l.trim().startsWith('//') ? '#6a6a86' : null; if (col) { txt(c, l, x, y, `400 13px ${MONO}`, col); return; }
        for (const part of l.split(/(\b(?:import|from|export|function|const|let|for|if|while|return)\b|'[^']*'|`[^`]*`)/)) { if (!part) continue; const kc = KW.test(part) ? '#f07aaa' : /^['`]/.test(part) ? '#f2c628' : '#d8d4e8'; KW.lastIndex = 0; txt(c, part, x, y, `400 13px ${MONO}`, kc); x += c.measureText(part).width; } });
      c.fillStyle = 'rgba(90,200,192,.9)'; c.fillRect(302, 44 + 29 * 16.4 - 7, 8, 15); }],
    ['Pixels', c => { c.imageSmoothingEnabled = false; c.drawImage(pxCanvas(), 0, 0, LW, LH); c.imageSmoothingEnabled = true; c.fillStyle = 'rgba(8,8,14,.18)'; c.fillRect(0, 0, LW, LH); }] ] };
const PXI = WPS.mark.length - 1;/* (his own pixel picture) */
export const WP = { emily: 0, mark: 0, sel: 0, th: {} };
function wpSet(id, i, quiet) { WP[id] = clamp(i | 0, 0, WPS[id].length - 1); if (id === 'mark') { PX.wall = WP.mark === PXI; PX.ver++; } PC.dirty = true; if (PCS[id] && PCS[id].mir) drawMirror(PCS[id]);
  if (!quiet) { try { localStorage.setItem(WPKEY, JSON.stringify({ v: 2, e: WP.emily, m: WP.mark })); } catch (e) {} PC.toast = 'Wallpaper set'; PC.toastT = 2; } }
try { const j = JSON.parse(localStorage.getItem(WPKEY) || 'null'); if (j && j.v === 2) {/* (a v1 choice, from before the Aurora and the Hill, gives way to them) */ wpSet('emily', j.e, true); wpSet('mark', j.m, true); } } catch (e) {}
onWipe.push(() => { wpSet('emily', 0, true); wpSet('mark', 0, true); });/* (a new game: the first of each) */
const wpVer = (id, i) => (id === 'mark' && i === PXI ? 'p' + PX.ver : '') + 'i' + IMG.v;
function wpCv(id, i, w, h, key) { const k = i + ':' + w + 'x' + h + wpVer(id, i), C = WP.th[id + key]; if (C && C.k === k) return C.cv; const cv = C && C.cv.width === w && C.cv.height === h ? C.cv : document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); c.setTransform(w / LW, 0, 0, h / LH, 0, 0); WPS[id][i][1](c); WP.th[id + key] = { k, cv }; return cv; }/* (each painted once a size: the monitor and the thumbnails reuse it) */
const NC = 4, TW = 174, TH = 98, TX0 = WX + (WW - NC * TW - (NC - 1) * 16) / 2, TY0 = BY + 50, tpos = i => [TX0 + (i % NC) * (TW + 16), TY0 + ((i / NC) | 0) * (TH + 66)];
APPS.bg = {
  draw(c, P) { WPS[P.id].forEach(([n], i) => { const [x, y] = tpos(i), on = WP[P.id] === i, sel = WP.sel === i, q = 'wp' + i, e = ez('h' + q, G.live && G.hot === q ? 1 : 0), z = e * 3; shade(c, x + 1, y + 1, TW - 2, TH - 2, 14, 12, 5, 0.3, '#000');
      c.save(); rr(c, x - z, y - z, TW + z * 2, TH + z * 2, 14 + z); c.clip(); c.drawImage(wpCv(P.id, i, TW * 2, TH * 2, 't' + i), x - z, y - z, TW + z * 2, TH + z * 2); c.restore(); edge(c, x - z, y - z, TW + z * 2, TH + z * 2, 14 + z, 0.9);
      if (on) { c.strokeStyle = G.acc; c.lineWidth = 3; rr(c, x - 4, y - 4, TW + 8, TH + 8, 18); c.stroke(); c.lineWidth = 1; gelS(c, x + TW - 30, y + TH - 30, 22, 22, 11, G.acc); glyph(c, 'check', x + TW - 19, y + TH - 19, 12, '#fff'); } else if (sel) ring(c, x - 4, y - 4, TW + 8, TH + 8, 18, G.T.ink);
      say(c, n, x + TW / 2, y + TH + 22, 13.5, 600, on || sel ? G.T.ink : G.T.ink2, 'center'); hit(q, x, y, TW, TH + 34); }); },
  key(e, P) { const k = e.code, n = WPS[P.id].length; if (k === 'ArrowRight') WP.sel = (WP.sel + 1) % n; else if (k === 'ArrowLeft') WP.sel = (WP.sel + n - 1) % n; else if (k === 'ArrowDown' || k === 'ArrowUp') WP.sel = (WP.sel + (k === 'ArrowDown' ? NC : n - NC)) % n;
    else if ((k === 'Enter' || k === 'Space' || k === 'KeyC' || k === 'NumpadEnter') && !e.repeat) { if (WP[P.id] !== WP.sel) wpSet(P.id, WP.sel); } else return; click(); },
  click(x, y, P, id) { if (!id || !id.startsWith('wp')) return; const i = +id.slice(2); WP.sel = i; if (WP[P.id] !== i) wpSet(P.id, i); click(); },
  hint: () => 'arrows choose · c set · x close' };

// ---------------------------------------------------------------- in and out
function pcCam(cam, dt) { const P = PC.cur; if (!P) return; const [u, y, v] = P.mon; W(u + 0.72, y + 0.01, v, _p); W(u, y, v, _t); const k = 1 - Math.exp(-dt * 4.5); cam.position.lerp(_p, k); _l.lerp(_t, k); cam.lookAt(_l); cam.fov = damp(cam.fov, 40, 4, dt); cam.near = 0.02; cam.updateProjectionMatrix(); }
export function openPC(P) { if (typeof P === 'string') P = PCS[P]; if (!P || ACT.on || !PC.built) return; ACT.on = 'pc'; ACT.t = 0; ACT.hint = ''; ACT.onStop = closePC; S.homeUI = true; PC.open = true; PC.cur = P; PC.t = 0; PC.inT = 0;
  document.body.classList.add('tvfocus'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
  camera.getWorldDirection(_l).multiplyScalar(2).add(camera.position); S.camOverride = pcCam;
  W(P.chair[0], SEAT_Y, P.chair[1], _p); W(P.mon[0], 0, P.mon[2], _t); PC.from = dog.pos.distanceTo(_p) < 1.8 && dog.pos.y < APT.fy + 0.3 ? dog.pos.clone() : null;
  moveToPose(_p.x, _p.y, _p.z, Math.atan2(_t.x - _p.x, _t.z - _p.z)); dog.sitReq = true;
  SM.open = false; DK.mx = null; DK.kb = true; DK.bi = -1; DK.hide = P.win ? 1 : 0;
  P.mir.m.visible = true; sizeView(); PC.dirty = true; VIEW.classList.add('on'); click(); }
function closePC() { const P = PC.cur; PC.open = false; SM.open = false; DK.bi = -1; DK.mx = null; DK.m.fill(1); GH.cv = null; G.hot = G.press = null; VIEW.classList.remove('in'); setTimeout(() => { if (!PC.open) VIEW.classList.remove('on'); }, 460);
  if (S.camOverride === pcCam) S.camOverride = null; camera.near = 0.05; camera.updateProjectionMatrix();
  if (P) { if (P.win === 'makko' || P.win === 'zoomies' || P.win === 'dev' || P.win === 'stage') closeWin(P, true); if (P.win && APPS[P.win].leave) APPS[P.win].leave(); dog.sitReq = false;
    if (PC.from) moveToPose(PC.from.x, PC.from.y, PC.from.z, Math.atan2(PC.from.x - dog.pos.x, PC.from.z - dog.pos.z)); else { W(P.chair[0] + 0.5, 0, P.chair[1], _p); moveToPose(_p.x, _p.y, _p.z, dog.yaw); }
    P.mir.m.visible = true; drawMirror(P, true); dropPanes(true); } }
function openWin(P, id) { GH.cv = null; P.win = id; P.winT = 0; PC.dirty = true; click(); if (id === 'zoomies') zmStart(); if (id === 'makko') makkoOpen(); if (id === 'dev') devOpen(); if (id === 'bg') WP.sel = WP[P.id]; if (APPS[id].open) APPS[id].open(P); }
function closeWin(P, quiet) { const w = P.win; if (!w) return; if (!quiet) ghost(P); if (APPS[w].close) APPS[w].close(); if (w === 'zoomies' && (ZM.ph === 'call' || ZM.ph === 'ring')) { const s = zmHang(false); if (!quiet) { PC.toast = s >= 0 ? `Call ended  ${durS(s)}` : 'Call cancelled'; PC.toastT = 2.4; } }
  P.win = null; if (!quiet && !recPlay('click', { vol: 0.05, rate: 0.9, vary: 0.04 })) tone(700, 0.05, 0.015); if (w === 'zoomies') { ZM.slip = false; ZM.ph = 'list'; selfFree(); }
  if (w === 'sheets') shCommit(); if (w === 'makko' && MK.con) MK.con.sleep(); if (w === 'dev') devClose(); if (w === 'pixels') APPS.pixels.up(); PC.dirty = true; }

// ---------------------------------------------------------------- keys and the pointer while it's open (capture: before home.js and the game)
addEventListener('keydown', e => { if (!PC.open || ACT.on !== 'pc' || S.menuOpen || APPS.a4.owns(e)) return; const k = e.code; if (k === 'Escape' || e.metaKey || e.ctrlKey) return;/* (ESC: the menu's) */
  if (!PC.cur.win && !SM.open && /^Key[WASD]$/.test(k)) { if (!e.repeat) stopAct(); return; }/* (2026-12-29: from the desktop a step walks her away; in an app the letters are the app's, X closes it first) */
  e.preventDefault(); e.stopImmediatePropagation(); const P = PC.cur, mac = isMac(P); PC.dirty = true; G.kb = true;
  if (SM.open && !mac) { if ((k === 'KeyX' || k === 'Tab') && !e.repeat) { SM.open = false; click(); } else smKey(e, P); return; }/* (her menu, over everything) */
  if (P.win === 'sheets' && SH.edit !== null) { APPS.sheets.key(e); return; }/* (typing: X is a letter) */
  if (P.win === 'term' && !(k === 'KeyX' && TM.line === '')) { APPS.term.key(e); return; }/* (the terminal: X closes it on an empty line) */
  if (k === 'KeyX' || (k === 'Backspace' && P.win === 'makko')) { if (!e.repeat) { if (P.win) { if (!(APPS[P.win].back && APPS[P.win].back())) closeWin(P); } else stopAct(); } return; }
  if (P.win) { APPS[P.win].key(e, P); return; }
  const n = P.icons.length; if (!mac && k === 'Tab' && !e.repeat) { smShow(); return; }
  if (/^Arrow/.test(k)) { if (DK.bi >= 0) return; P.sel = (P.sel + (k === 'ArrowDown' || k === 'ArrowRight' ? 1 : n - 1)) % n; click(); DK.kb = true; DK.mx = null; }
  else if ((k === 'Enter' || k === 'Space' || k === 'KeyC' || k === 'NumpadEnter') && !e.repeat) { if (mac) dockLaunch(P, P.sel); else openWin(P, P.icons[P.sel]); } }, true);
addEventListener('keyup', e => { if (!PC.open || ACT.on !== 'pc') return; const w = PC.cur && PC.cur.win; if (w === 'makko' && MK.con) MK.con.key(e.code, false); else if (w && APPS[w].keyup) APPS[w].keyup(e); else if (w === 'pixels') APPS.pixels.up(e); }, true);
function at(e) { const r = CV.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * LW, (e.clientY - r.top) / r.height * LH]; }
function setHot(id) { if (id === G.hot) return; G.hot = id; G.hotT = 0; PC.dirty = true; }
/* a press: what the picture says is there (G.hits: the last thing drawn wins), its name handed to the app with the point */
CV.addEventListener('pointerdown', e => { if (!PC.open) return; e.preventDefault(); const [x, y] = at(e), P = PC.cur, mac = isMac(P); PC.dirty = true; G.kb = false;
  if (!mac && SM.open) { const i = smAt(P, x, y); if (i >= 0) smAct(P, smItems(P)[i]); else if (!(x > 12 && x < 12 + SMW && y > smY(P) && y < TBY)) SM.open = false; return; }/* (her menu: an item, or a click off it closes it) */
  const h = hitAt(x, y), id = h && h[0], f = full(P); G.press = id; if (id === 'paw') { smShow(); return; } if (id && /^di\d/.test(id)) { goApp(P, P.icons[+id[2]]); return; } if (id === 'x') { closeWin(P); return; }
  if (P.win) { const wx = f ? x : x + wdx(P), wy = f ? y : y + wdy(P); if (!f && (wx < WX || x + wdx(P) > WX + WW || wy < WY || wy > WY + WH)) return; if (APPS[P.win].click) APPS[P.win].click(wx, wy, P, id); return; }
  if (mac) { const i = dockAt(P, x, y); if (i >= 0) dockLaunch(P, i); } });
CV.addEventListener('pointermove', e => { if (!PC.open) return; const P = PC.cur, [x, y] = at(e), f = full(P); if (G.kb) { G.kb = false; PC.dirty = true; }
  if (e.buttons & 1) { if (P.win && APPS[P.win].move) { APPS[P.win].move(f ? x : x + wdx(P), f ? y : y + wdy(P)); PC.dirty = true; } return; }
  let over = false; if (isMac(P)) { const { x0, x1 } = dockLay(P); if (!P.win && y > DKY - 74 && x > x0 - 24 && x < x1 + 24) { DK.mx = x; DK.kb = false; over = dockAt(P, x, y) >= 0; } else DK.mx = null; }/* (the pointer over his dock) */
  else if (SM.open) { const i = smAt(P, x, y); if (i >= 0 && i !== SM.sel) { SM.sel = i; PC.dirty = true; } setHot(null); CV.style.cursor = i >= 0 ? 'pointer' : ''; return; }
  const h = hitAt(x, y); setHot(h && h[0]); const cur = !h ? over ? 'pointer' : '' : /^(pic|cells)$/.test(h[0]) ? 'crosshair' : 'pointer'; if (CV.style.cursor !== cur) CV.style.cursor = cur; });
CV.addEventListener('pointerleave', () => { DK.mx = null; setHot(null); });
addEventListener('pointerup', () => { if (!PC.open) return; const P = PC.cur; if (G.press) { G.press = null; PC.dirty = true; } if (P && P.win && APPS[P.win].up) { APPS[P.win].up(); PC.dirty = true; } });
CV.addEventListener('wheel', e => { if (!PC.open) return; e.preventDefault(); const P = PC.cur; if (P.win && APPS[P.win].wheel) { APPS[P.win].wheel(e.deltaY); PC.dirty = true; } }, { passive: false });
VIEW.addEventListener('pointerdown', e => { if (e.target === VIEW && PC.open && ACT.on === 'pc') stopAct(); });/* (a tap off the screen: away) */

// ---------------------------------------------------------------- the monitors in the room: the desktop, small (Mark's DAW picture stays when it's idle)
function drawMirror(P, now) { const M = P.mir; if (!M) return; const c = M.cv.getContext('2d'); if (PC.open && PC.cur === P) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(CV, 0, 0, M.cv.width, M.cv.height); }
  else { const w = P.win, bg = P.id === 'mark' && !w && BT.play; if (bg) { P.win = 'beats'; P.winT = 1; } drawPC(P, c, M.cv.width / LW, false); if (bg) P.win = w; } M.tx.needsUpdate = true; }/* (a beat left playing: its grid on the screen; else the desktop, its wallpaper) */
function build() { if (PC.built || !APT.group || !FURN.built) return; PC.built = true;
  for (const P of Object.values(PCS)) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 288; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.h), new THREE.MeshBasicMaterial({ map: tx, color: 0xc4c4c4, toneMapped: false })); m.position.set(P.mon[0], APT.fy + P.mon[1], P.mon[2]); m.rotation.y = PI / 2; APT.group.add(m);
    P.mir = { cv, tx, m, t: 0 }; m.visible = true; drawMirror(P);
    addInteraction({ k: 'pc_' + P.id, label: `X ${P.owner}'s computer`, r: 0.8, p: [P.mon[0] + 0.01, P.mon[1], P.mon[2]], size: 0.5, hi: false,
      near: L => L.y < 0.62 ? Math.hypot(L.u - (P.chair[0] + 0.15), (L.v - P.chair[1]) * 1.3) : null, use: () => openPC(P) }); } }

// ---------------------------------------------------------------- every frame (home.js)
export function updatePC(dt, L, indoor) { if (!PC.built) { build(); if (!PC.built) return; }
  if (!indoor) { if (BT.play) btPlay(false); return; }
  btTick(dt); for (let r = 0; r < 13; r++) { KY.fl[r] = Math.max(0, KY.fl[r] - dt * 4); KY.lit[r] = Math.max(0, KY.lit[r] - dt * 3); } if (PC.toastT > 0) { PC.toastT -= dt; PC.dirty = true; }
  if (OUT.beats) OUT.beats.gain.value = PC.open && PC.cur === PCS.mark ? 0.8 : 0.22 / (1 + Math.max(0, dog.pos.distanceTo(PCS.mark.mir.m.getWorldPosition(_t)) - 1) * 0.5);/* (left playing: quiet, softer across the flat) */
  if (PC.open) { const P = PC.cur; PC.t += dt; dog.sitReq = true; dog.wishT = 0.3; if (PC.t > 0.4 && !VIEW.classList.contains('in')) VIEW.classList.add('in');
    if (P.win) { P.winT += dt; if (P.winT < 0.45) PC.dirty = true; } if (GH.cv) { GH.t += dt; PC.dirty = true; }
    if (P.win === 'zoomies') { zmTick(dt); if (ZM.ph === 'call' || ZM.ph === 'ring') selfTick(dt, P); PC.dirty = true; } if (P.win === 'sheets' && SH.edit !== null) PC.dirty = true;
    if (P.win === 'dev') { devUpdate(dt); PC.dirty = true; } if (P.win === 'stage') { STAGE_APP.update(dt, PC.k); PC.dirty = true; } if (P.win === 'term' || (P.win === 'keys' && (BT.play || KY.lit.some(v => v > 0)))) PC.dirty = true;
    if (P.win === 'makko' && MK.con && !MK.err) { const s = clamp(CHI * 16 / 9 * PC.k / 384, 2, 8); if (Math.abs(MK.con.kit.SC - s) > 0.01) MK.con.resize(s); if (MK.con.update(dt, true)) PC.dirty = true; }
    if (P.win === 'beats' && BT.play) PC.dirty = true;
    const mac = isMac(P), ph = SM.open && !mac ? 'arrows choose · c open · x close' : P.win ? APPS[P.win].hint() : mac ? 'arrows choose · c open · x leave' : 'arrows choose · c open · tab start · x leave'; if (PH.dataset.raw !== ph) { PH.dataset.raw = ph; PH.innerHTML = capsHint(ph); }
    if (mac) dockTick(P, dt); const cs = clk(); if (cs !== PC.cs) { PC.cs = cs; PC.dirty = true; }/* (the clock in the bar ticks) */
    if (PC.dirty) { PC.dirty = false; DK.dirty = false; drawPC(P, CX, PC.k, true); if (G.busy) PC.dirty = true; }/* (something still easing: another frame) */ else if (DK.dirty) { DK.dirty = false; if (P.win) drawPC(P, CX, PC.k, true); else drawDockOnly(P); }/* (only the dock while it moves) */
    if ((P.mir.t -= dt) < 0) { P.mir.t = 0.1; drawMirror(P); } }
  else if (BT.play) { const M = PCS.mark.mir; M.m.visible = true; if ((M.t -= dt) < 0) { M.t = 0.16; drawMirror(PCS.mark); } } }
try { window.__mikoPC = { PC, PCS, BT, SH, ZM, MK, DV, KY, PX, TM, SELF, WP, wpSet, devTool, tmRun, open: openPC, openWin: (id, w) => openWin(PCS[id], w), closeWin: id => closeWin(PCS[id]), preset, btPlay, zmBark, zmConnect, G, formula: s => formula(s, SH.books[SH.si], new Set()) }; } catch (e) {}/* (for tests) */
