// ============================================================================
//  DANSE FOLLE (2026-12-26, the owner: "even dance machines where miko stands and is animating and dancing"). The dance machine of the fair's
//  arcade: Miko steps up on the left half on her hind legs, arrows rise to the row at the top of the glass, and she dances every step you press.
//  Three songs of its own, one after the other, half a minute each. Nothing is lost by missing: a missed arrow only fades.
//  fairrooms.js builds the machine and shows the glass, carnplay.js plays it (GAMES.danse), the moves are laid over her pose by tools/held.js.
//  Way: 0 left, 1 down, 2 up, 3 right.
// ============================================================================
import { AU } from './audio.js';
import { setRadioDuck } from './radio.js';

const TAU = Math.PI * 2, W = 288, H = 166, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), COL = ['#ff4fa8', '#3ad0ff', '#ffc83a', '#6aff9a'];
const _ = null, SONG = [
  { n: 'NUIT BLANCHE', bpm: 122, seed: 3, sky: ['#1a0a4a', '#5a1a8a', '#ff5a9a'], ch: [[45, 0, 3, 7], [41, 0, 4, 7], [48, 0, 4, 7], [43, 0, 4, 7]], w: 'square', hat: 1,
    L: [69, _, 72, 76, _, 74, 72, _, 69, _, 72, 77, _, 76, 72, _, 67, _, 72, 76, _, 79, 76, _, 74, _, 71, 74, 79, _, 77, 74] },
  { n: 'BISCUIT TURBO', bpm: 138, seed: 11, sky: ['#04304a', '#0a7a8a', '#ffd85a'], ch: [[48, 0, 4, 7], [45, 0, 3, 7], [41, 0, 4, 7], [43, 0, 4, 7]], w: 'square', hat: 0.7,
    L: [72, 76, 79, 76, 84, _, 79, _, 69, 72, 76, 72, 81, _, 76, _, 77, _, 81, 77, 72, _, 77, _, 79, 77, 74, 71, 74, _, 79, _] },
  { n: 'CROISSANT DE LUNE', bpm: 112, seed: 23, sky: ['#0a1430', '#3a2a6a', '#ffb46a'], ch: [[50, 0, 3, 7], [46, 0, 4, 7], [43, 0, 3, 7], [45, 0, 4, 7]], w: 'triangle', hat: 0.8,
    L: [74, _, _, 77, _, 76, 74, _, 70, _, _, 74, _, 77, 74, _, 79, _, 77, 74, _, 70, 67, _, 69, _, 73, 76, _, 79, 76, 73] }];
const BARS = 16;
export const DG = { cv: null, on: false, t: 0, song: -1, N: [], hits: 0, combo: 0, best: 0, word: '', wt: 0, m: [0, 0, 0, 0], last: 0, spin: 0, side: 0, k: 0, third: 0, lit: [0, 0, 0, 0], at: 0 };
let g = null, bus = null;
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/* the steps: two a bar to begin, then one a beat, then some between the beats; never the same arrow three times */
function chart(S) { const R = rng(S.seed * 977 + 5), b = 60 / S.bpm, N = []; let a = -1, a2 = -1; for (let bar = 1; bar < BARS; bar++) for (let e = 0; e < 8; e++) {
  const q = e % 2 === 0, p = bar < 4 ? (e % 4 === 0 ? 1 : 0) : bar < 9 ? (q ? (e === 6 ? 0.5 : 1) : 0) : q ? 0.95 : R() < 0.5 && e !== 7 ? 0.34 : 0; if (bar === BARS - 1 && e > 0) break; if (R() >= p) continue;
  let d; do d = Math.floor(R() * 4); while (d === a && (d === a2 || R() < 0.7)); a2 = a; a = d; N.push({ t: (bar * 4 + e / 2) * b, d, s: 0 }); } return N; }
export const beat = () => DG.on ? DG.t * SONG[DG.song].bpm / 60 : DG.at * 2;

// ---------------------------------------------------------------- the songs, played from here
function voice(f, at, len, vol, type, cut, slide) { const c = AU.ctx, o = c.createOscillator(), v = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + len * 0.8); l.type = 'lowpass'; l.frequency.value = cut;
  v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(vol, at + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(l); l.connect(v); v.connect(bus); o.start(at); o.stop(at + len + 0.03); }
function noise(at, len, vol, f, type) { const c = AU.ctx; if (!AU.noise) return; const n = c.createBufferSource(), v = c.createGain(), b = c.createBiquadFilter(); n.buffer = AU.noise; b.type = type; b.frequency.value = f; b.Q.value = 0.8; v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); n.connect(b); b.connect(v); v.connect(bus); n.start(at, Math.random()); n.stop(at + len + 0.03); }
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function step(S, i, at) { const bar = Math.floor(i / 16), s = i % 16, C = S.ch[bar % 4], r = C[0], b16 = 15 / S.bpm; if (bar >= BARS) return;
  if (bar === BARS - 1) { if (s === 0) { voice(120, at, 0.4, 0.5, 'sine', 900, 40); noise(at, 0.9, 0.12, 6000, 'highpass'); for (const q of C.slice(1)) voice(hz(r + 12 + q), at, 1.1, 0.09, 'sawtooth', 2200); } return; }
  if (s % 4 === 0) voice(130, at, 0.20, 0.55, 'sine', 900, 42); if (s % 8 === 4 && bar > 0) noise(at, 0.13, 0.17, 1700, 'bandpass'); if (s % 4 === 2) noise(at, 0.05, 0.10 * S.hat, 8200, 'highpass'); else if (bar > 8 && s % 2) noise(at, 0.025, 0.035 * S.hat, 9000, 'highpass');
  const B = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0][s]; if (B && bar > 0) voice(hz(r - 12 + (s === 6 || s === 14 ? 12 : 0)), at, b16 * 1.5, 0.20, 'sawtooth', 620);
  if (bar > 3 && (s === 2 || s === 6 || s === 10 || s === 13)) for (const q of C.slice(1)) voice(hz(r + 12 + q), at, 0.14, 0.040, 'sawtooth', 2600);
  if (bar > 0 && s % 2 === 0) { const m = S.L[(bar % 4) * 8 + s / 2]; if (m && (bar < 4 ? s % 4 === 0 : true)) { voice(hz(m), at, b16 * 2.2, S.w === 'square' ? 0.055 : 0.13, S.w, 3200); if (bar > 11) voice(hz(m + 12), at + b16 * 0.5, b16 * 1.6, 0.03, 'triangle', 5000); } } }
function music() { const c = AU.ctx; if (!c || !AU.on || c.state !== 'running') { DG.si = Math.floor(DG.t * SONG[DG.song].bpm / 15) + 1; return; } if (!bus) { bus = c.createGain(); bus.connect(AU.sfx || AU.master || c.destination); } bus.gain.value = 0.42;
  const S = SONG[DG.song], b16 = 15 / S.bpm; while (DG.si * b16 < DG.t + 0.16) { const at = c.currentTime + DG.si * b16 - DG.t; if (at > c.currentTime - 0.02) step(S, DG.si, Math.max(c.currentTime, at)); DG.si++; } }

// ---------------------------------------------------------------- one dance
export function begin() { DG.song = (DG.song + 1) % SONG.length; Object.assign(DG, { on: true, t: -1.1, si: 0, N: chart(SONG[DG.song]), hits: 0, combo: 0, best: 0, word: '', wt: 0, third: 0, spin: 0, side: 0 }); DG.m.fill(0); DG.lit.fill(0); try { setRadioDuck(0); } catch (e) {} }
export function end() { if (!DG.on) return; DG.on = false; if (bus && AU.ctx) { bus.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.08); const b = bus; bus = null; setTimeout(() => b.disconnect(), 700); } try { setRadioDuck(1); } catch (e) {} }
/* a step: d the way, or -1 for whatever arrow is due (one button, a finger). She makes the move whether it meets an arrow or not */
export function key(d) { if (!DG.on) return; let n = null, bd = 0.17; for (const q of DG.N) { if (q.s || (d >= 0 && q.d !== d)) continue; const e = Math.abs(q.t - DG.t); if (e < bd) { bd = e; n = q; } }
  if (d < 0) d = n ? n.d : Math.floor(Math.random() * 4); DG.m[d] = 1; DG.last = d; if (d === 0) DG.side = -1; if (d === 3) DG.side = 1; if (!n) return; n.s = 1; n.h = DG.t; DG.hits++; DG.combo++; DG.best = Math.max(DG.best, DG.combo); DG.lit[d] = 1; DG.word = bd < 0.065 ? 'PARFAIT' : bd < 0.11 ? 'SUPER' : 'BIEN'; DG.wt = 0.55; if (DG.combo % 10 === 0) DG.spin = 0.0001; }
/* returns true or false as each third of the song is over */
export function tick(dt) { if (!DG.on) return; DG.t += dt; music(); for (const q of DG.N) if (!q.s && DG.t - q.t > 0.17) { q.s = 2; DG.combo = 0; DG.word = 'OUPS'; DG.wt = 0.35; } for (let i = 0; i < 4; i++) { DG.m[i] = Math.max(0, DG.m[i] - dt / 0.34); DG.lit[i] = Math.max(0, DG.lit[i] - dt / 0.3); } DG.wt -= dt; if (DG.spin > 0 && (DG.spin += dt / 0.62) >= 1) DG.spin = 0;
  const L = DG.N, a = Math.floor(L.length * DG.third / 3), b = Math.floor(L.length * (DG.third + 1) / 3); if (DG.third < 3 && L[b - 1].s && DG.t > L[b - 1].t + 0.2) { DG.third++; let n = 0; for (let i = a; i < b; i++) if (L[i].s === 1) n++; return n / (b - a) > 0.5; } }

// ---------------------------------------------------------------- how she dances (over the two-legged pose of miko.js; add() is taken off again each frame)
const ez = u => u * u * (3 - 2 * u);
export function pose(dt, add, D, dog, up) { DG.k += ((DG.on ? 1 : 0) - DG.k) * (1 - Math.exp(-dt * 6)); const k = DG.k * up; if (k < 0.01) return; const b = beat(), f = b - Math.floor(b), bob = Math.pow(1 - Math.abs(f * 2 - 1), 1.5), sw = Math.sin(b * Math.PI), m = DG.m.map(ez), R = D.root;
  const hop = Math.sin(Math.PI * clamp((1 - DG.m[2]) * 1.6, 0, 1)) * (DG.m[2] > 0 ? 1 : 0);
  add(R.position, 'y', 0.18 * k + k * (0.022 * bob + 0.13 * hop - 0.055 * m[1])); add(R.rotation, 'z', k * (0.07 * sw + 0.24 * (m[0] - m[3]))); if (DG.spin > 0) add(R.rotation, 'y', TAU * ez(DG.spin)); else add(R.rotation, 'y', k * 0.16 * (m[0] - m[3]));
  add(D.neck.rotation, 'x', k * (0.10 * bob - 0.22 * m[2] + 0.18 * m[1])); add(D.head.rotation, 'z', k * (-0.12 * sw - 0.20 * (m[0] - m[3]))); add(D.jaw.rotation, 'x', k * 0.16 * Math.max(m[2], m[0], m[3]));
  for (const L of D.legs) { const s = L.side, out = s > 0 ? m[0] : m[3];
    if (L.hind) { const lift = out * 0.9; add(L.hip.rotation, 'x', k * (-0.55 * m[1] - 0.75 * lift - 0.10 * Math.max(0, s * sw))); add(L.knee.rotation, 'x', k * (0.95 * m[1] + 0.9 * lift + 0.2 * Math.max(0, s * sw))); add(L.hip.rotation, 'z', k * s * 0.38 * lift); }
    else { add(L.hip.rotation, 'x', k * (-1.75 * m[2] - 0.85 * out + 0.45 * m[1] + 0.22 * Math.sin(b * Math.PI + (s > 0 ? 0 : Math.PI)))); add(L.hip.rotation, 'z', k * s * (0.75 * out + 0.30 * m[2])); add(L.knee.rotation, 'x', k * (-0.9 * m[2] - 0.7 * out)); } } }

// ---------------------------------------------------------------- the glass
const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function arrow(d, x, y, s, c, edge, a = 1) { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate([Math.PI, Math.PI / 2, -Math.PI / 2, 0][d]); g.scale(s, s); g.beginPath(); g.moveTo(9, 0); g.lineTo(0, 9); g.lineTo(0, 4); g.lineTo(-8, 4); g.lineTo(-8, -4); g.lineTo(0, -4); g.lineTo(0, -9); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (edge) { g.lineWidth = 2; g.strokeStyle = edge; g.stroke(); } g.restore(); }
const txt = (s, x, y, z, c, al = 'center') => { g.font = `900 ${z}px "Fredoka","Trebuchet MS",sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = '#12062a'; g.fillText(s, x + 1, y + 2); g.fillStyle = c; g.fillText(s, x, y); };
/* a small dancing dog, for the sides */
function pup(x, y, s, b, c) { const j = Math.abs(Math.sin(b * Math.PI)) * 5 * s, q = Math.sin(b * Math.PI) > 0 ? 1 : -1; y -= j; g.fillStyle = c; g.beginPath(); g.ellipse(x, y - 13 * s, 5 * s, 9 * s, q * 0.14, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + q * 2 * s, y - 27 * s, 4.6 * s, 4.2 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + q * 7 * s, y - 26 * s, 4.6 * s, 2.2 * s, q * 0.1, 0, TAU); g.fill();
  g.lineCap = 'round'; g.lineWidth = 2.6 * s; g.strokeStyle = c; g.beginPath(); g.moveTo(x - 3 * s, y - 6 * s); g.lineTo(x - 5 * s, y + j); g.moveTo(x + 3 * s, y - 6 * s); g.lineTo(x + 5 * s, y + j); g.moveTo(x - 4 * s, y - 18 * s); g.lineTo(x - 11 * s, y - (q > 0 ? 27 : 14) * s); g.moveTo(x + 4 * s, y - 18 * s); g.lineTo(x + 11 * s, y - (q > 0 ? 14 : 27) * s); g.moveTo(x - q * 4 * s, y - 8 * s); g.quadraticCurveTo(x - q * 12 * s, y - 6 * s, x - q * 12 * s, y - 14 * s); g.stroke(); }
export function glass() { if (!DG.cv) { DG.cv = document.createElement('canvas'); DG.cv.width = W; DG.cv.height = H; g = DG.cv.getContext('2d'); draw(0); } return DG.cv; }
export function draw(dt) { if (!g) return; DG.at += dt; const S = SONG[DG.on ? DG.song : Math.floor(DG.at / 7) % 3], b = beat(), f = b - Math.floor(b), pu = Math.pow(1 - f, 2), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, S.sky[0]); gr.addColorStop(0.65, S.sky[1]); gr.addColorStop(1, S.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  /* rays turn slowly behind it all, and breathe with the beat */
  g.save(); g.translate(W / 2, H * 0.62); g.rotate(b * 0.06); g.globalAlpha = 0.10 + 0.10 * pu; g.fillStyle = '#ffffff'; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -220); g.lineTo(26, -220); g.fill(); } g.restore();
  for (let i = 0; i < 16; i++) { const h = 5 + 20 * Math.abs(Math.sin(i * 1.7 + Math.floor(b * 2) * 2.1)) * (0.5 + 0.5 * pu); px(i * 18 + 2, H - h, 14, h, 'rgba(255,255,255,.16)'); }
  pup(36, H - 10, 1.5, b, DG.combo >= 10 ? '#fff6d8' : 'rgba(18,6,42,.85)'); pup(W - 36, H - 10, 1.5, b + 1, DG.combo >= 10 ? '#fff6d8' : 'rgba(18,6,42,.85)');
  if (!DG.on) { const z = 30 + 3 * pu; txt('DANSE', W / 2, 46, z, '#ffd85a'); txt('FOLLE', W / 2, 78, z, '#ff7ad0'); for (let i = 0; i < 4; i++) arrow(i, W / 2 - 54 + i * 36, 122, 1.35 + (Math.floor(b) % 4 === i ? 0.35 : 0), COL[i], '#ffffff'); return; }
  const X0 = W / 2 - 57, LX = i => X0 + i * 38, Y0 = 24, SP = 82; g.fillStyle = 'rgba(10,4,30,.62)'; g.fillRect(X0 - 21, 0, 156, H);
  for (let i = 0; i < 4; i++) { arrow(i, LX(i), Y0, 1.45 + 0.12 * pu + 0.25 * DG.m[i], DG.m[i] > 0 ? 'rgba(255,255,255,.35)' : null, '#d8d0f0'); if (DG.lit[i] > 0) { g.globalAlpha = DG.lit[i]; g.strokeStyle = COL[i]; g.lineWidth = 3; g.beginPath(); g.arc(LX(i), Y0, 14 + (1 - DG.lit[i]) * 16, 0, TAU); g.stroke(); g.globalAlpha = 1; } }
  for (const n of DG.N) { if (n.s === 1) continue; const y = Y0 + (n.t - DG.t) * SP; if (y > H + 16 || y < -16) continue; arrow(n.d, LX(n.d), y, 1.45, COL[n.d], '#ffffff', n.s === 2 ? 0.25 : 1); }
  if (DG.t < 0) txt(S.n, W / 2, H * 0.55, S.n.length > 14 ? 15 : 18, '#ffffff'); else if (DG.wt > 0) txt(DG.word, W / 2, 62, 17 + 5 * Math.max(0, DG.wt - 0.35) * 5, DG.word === 'OUPS' ? '#ff9a8a' : DG.word === 'PARFAIT' ? '#ffe86a' : '#c8fff0');
  if (DG.combo > 3) { txt(DG.combo, 36, 40, 26, '#ffffff'); txt('de suite', 36, 60, 10, '#ffd8f0'); } const pr = clamp(DG.t / (DG.N[DG.N.length - 1].t + 0.3), 0, 1); px(W - 62, 36, 52, 5, 'rgba(10,4,30,.6)'); px(W - 61, 37, 50 * pr, 3, '#ffe86a'); }
