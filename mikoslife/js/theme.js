// ============================================================================
//  The opening's theme (2026-12-05): a quiet tune of our own, made here in Web Audio (no files): a soft pad, a felt-piano voice, slow, in
//  D, rain-friendly. It starts under the waking (the pad and a few low notes, as if through sleep), swells as Miko gets up (the melody
//  comes in), and resolves the first time she steps out of the door (a last open chord, let ring and fade). Ducked under the opening's lines,
//  gone when the radio plays. Through the game's master (the sound setting mutes it); nothing is scheduled while the audio is suspended.
//  start() swell() resolve() stop() chime() and update(dt, {speech, radio}) every frame (onboard.js)
// ============================================================================
import { AU } from './audio.js';
import { Q } from './quality.js';

const BPM = 64, E8 = 30 / BPM, VOL = 0.15;/* (an eighth note, in seconds; the theme's whole level under the master) */
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
/* eight bars: Dmaj7 | Bm7 | Gmaj7 | Asus4 | D/F# | Gmaj7 | Em7 | Asus4 (bass, pad tones) */
const BARS = [[38, [57, 62, 66, 73]], [47, [59, 62, 66, 69]], [43, [55, 59, 62, 66]], [45, [57, 62, 64, 69]],
  [42, [57, 62, 66, 69]], [43, [55, 59, 62, 66]], [40, [55, 59, 62, 67]], [45, [57, 62, 64, 69]]];
/* the melody (bar, beat, note, beats long): ours, a slow rising question and its answer */
const MEL = [[0, 1, 74, 1], [0, 2, 73, 1], [0, 3, 69, 1.5], [1, 1, 71, 0.5], [1, 1.5, 73, 0.5], [1, 2, 74, 2],
  [2, 0, 78, 1.5], [2, 1.5, 76, 0.5], [2, 2, 74, 1], [2, 3, 71, 1], [3, 0, 73, 3], [3, 3, 69, 1],
  [4, 1, 69, 1], [4, 2, 74, 1], [4, 3, 76, 1], [5, 0, 78, 2], [5, 2, 79, 1], [5, 3, 78, 1],
  [6, 0, 76, 1.5], [6, 1.5, 74, 0.5], [6, 2, 71, 2], [7, 0, 73, 2], [7, 2, 76, 2]];
/* the low broken chord under it, eighth by eighth (index into the pad tones; -1 the bass) */
const ARP = [-1, 0, 1, 2, 3, 2, 1, 0];
const TH = { on: false, bus: null, duckG: null, lvl: 0, upAt: 0, step: 0, next: 0, iv: null, end: 0, t: 0, duck: 1, rad: 0, radT: 0, gainT: -1, duckT: -1 };

function ctxOk() { const c = AU.ctx; return c && c.state === 'running' && AU.on ? c : null; }
function ensureBus() {
  const c = AU.ctx; if (!c || TH.bus) return !!TH.bus;
  TH.bus = c.createGain(); TH.bus.gain.value = 0; TH.duckG = c.createGain(); TH.duckG.gain.value = 1;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
  TH.bus.connect(lp); lp.connect(TH.duckG); TH.duckG.connect(AU.mus || AU.master || c.destination);/* (the music bus: the Music level and the dips, audio.js) */
  if (AU.rev) { const s = c.createGain(); s.gain.value = 0.55; lp.connect(s); s.connect(AU.rev); }/* (the flat's air: the game's own reverb) */
  return true;
}
/* a felt-piano note: a sine and its octave, a little hammer, a quick fall then a long soft tail */
function piano(c, t, m, v, dur) {
  const f = hz(m), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4200, f * 5); lp.Q.value = 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.32, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 2.2);
  const parts = Q.lowDev ? [[1, 'sine', 1]] : [[1, 'sine', 1], [2, 'triangle', 0.22], [3, 'sine', 0.06]];
  for (const [k, ty, a] of parts) { const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = f * k; o.detune.value = (Math.random() - 0.5) * 4; og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 2.4); }
  lp.connect(g); g.connect(TH.bus);
}
/* the pad: each tone two soft saws a few cents apart, through a dark filter, slow in and slow out (one bar and its overlap) */
function pad(c, t, tones, len, v) {
  const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 760; lp.Q.value = 0.5;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(1.8, len * 0.45)); g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0.0001, t + len + 2.2);
  for (const m of tones) for (const d of Q.lowDev ? [0] : [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + len + 2.4); }
  lp.connect(g); g.connect(TH.bus);
}
function playStep(c, s, t) {
  const bar = Math.floor(s / 8) % 8, e = s % 8, [bass, tones] = BARS[bar], up = TH.lvl && s >= TH.upAt ? 1 : 0;
  if (e === 0) pad(c, t, tones, E8 * 8, 0.016 + 0.008 * up);
  /* asleep: only the bass and a note now and then; up: the broken chord all through */
  const a = ARP[e]; if (up || e === 0 || e === 4) { const m = a < 0 ? bass + 12 : tones[a] - 12; piano(c, t + (Math.random() - 0.5) * 0.012, m, (a < 0 ? 0.05 : 0.03) * (up ? 1 : 0.8), E8 * 2); }
  if (TH.full) band(c, s, t);
  if (up) for (const [b, bt, m, d] of MEL) if (b === bar && Math.floor(bt * 2) === e) piano(c, t + (bt * 2 - e) * E8, m, 0.07, d * E8 * 2);
}
function schedule() {
  if (!TH.on) return; const c = ctxOk(); if (!c) return;
  if (TH.next < c.currentTime - 0.1) TH.next = c.currentTime + 0.05;/* (a throttled tab: carry on from now, never a burst of the missed) */
  while (TH.next < c.currentTime + 0.3) { playStep(c, TH.step, TH.next); TH.step++; TH.next += E8; }
}
function level(v, sec) { const c = AU.ctx; if (!c || !TH.bus) return; if (Math.abs(v - TH.gainT) < 1e-4) return; TH.gainT = v; const g = TH.bus.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + sec); }

export function start() {
  stop(0); if (!ensureBus()) return; const c = AU.ctx; TH.on = true; TH.full = 0; TH.lvl = 0; TH.step = 0; TH.t = 0; TH.end = 0; TH.rad = 0; TH.radT = 0; TH.gainT = -1; TH.duckT = -1;
  TH.next = c.currentTime + 0.15; level(VOL * 0.6, 4); TH.iv = setInterval(schedule, 60);
}
/* she's up: the melody comes in at the next bar, and the whole lifts */
export function swell() { if (!TH.on || TH.lvl) return; TH.lvl = 1; TH.upAt = Math.ceil(TH.step / 8) * 8; level(VOL, 3.5); }
/* (2026-12-26, the owner's brief: "swings the door open into the full live swell of the theme") the whole tune at once, from its first bar, with the band in: strings high
   and low, a soft drum on the bar, the melody doubled an octave up. soft(): back under their voices; resolve() closes it as ever */
export function full() { start(); if (!TH.on) return; TH.lvl = 1; TH.full = 1; TH.upAt = 0; TH.gainT = -1; level(VOL * 1.9, 1.6); }
export function soft() { if (TH.on) { TH.full = 0; TH.gainT = -1; level(VOL * 0.6, 2.5); } }
function band(c, s, t) { const bar = Math.floor(s / 8) % 8, e = s % 8, [bass, tones] = BARS[bar];
  if (e === 0) { pad(c, t, tones.map(m => m + 12), E8 * 8, 0.010); pad(c, t, [bass, bass + 12], E8 * 8, 0.016); }
  if (e === 0 || e === 5) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.16); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(e ? 0.09 : 0.16, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g); g.connect(TH.bus); o.start(t); o.stop(t + 0.8); }
  for (const [b, bt, m, d] of MEL) if (b === bar && Math.floor(bt * 2) === e) { const q = t + (bt * 2 - e) * E8; piano(c, q, m + 12, 0.03, d * E8 * 2); pad(c, q, [m], d * E8 * 2 * 0.8, 0.012); } }
/* out of the door: no more bars; the open chord (Dmaj9) and the tune's last note, let ring, the whole fading */
export function resolve() {
  if (!TH.on) return; TH.on = false; clearInterval(TH.iv); TH.iv = null; const c = ctxOk(); if (!c || !TH.bus) { stop(2); return; }
  const t = Math.max(c.currentTime + 0.05, TH.next);
  pad(c, t, [50, 57, 64, 66, 69, 73], 5, 0.02); piano(c, t, 38, 0.06, 4); piano(c, t + 0.02, 50, 0.04, 4);
  [62, 66, 69, 73, 76].forEach((m, i) => piano(c, t + 0.18 + i * 0.16, m, 0.035, 3)); piano(c, t + 1.1, 74, 0.08, 6);
  const g = TH.bus.gain; g.cancelScheduledValues(c.currentTime); g.setValueAtTime(g.value, c.currentTime); g.linearRampToValueAtTime(VOL, t + 0.4); g.setValueAtTime(VOL, t + 3); g.linearRampToValueAtTime(0, t + 10);
  TH.gainT = 0; setTimeout(() => { if (!TH.on) stop(0); }, (t - c.currentTime + 10.5) * 1000);
}
/* the glasses go on: a bright chord rising, over whatever is playing (or alone) */
export function chime() {
  if (!ensureBus()) return; const c = ctxOk(); if (!c) return; const t = c.currentTime + 0.03;
  if (!TH.on) level(VOL, 0.3);
  pad(c, t, [62, 66, 69, 73, 76], 2.6, 0.018); [74, 78, 81, 85, 86].forEach((m, i) => piano(c, t + i * 0.13, m, 0.05, 2.5)); piano(c, t, 50, 0.05, 3);
  if (!TH.on) { TH.gainT = -1; setTimeout(() => { if (!TH.on) level(0, 3); }, 3500); }
}
export function stop(sec = 1.5) {
  TH.on = false; clearInterval(TH.iv); TH.iv = null; if (!TH.bus) return; if (sec <= 0) { const c = AU.ctx; TH.bus.gain.cancelScheduledValues(c.currentTime); TH.bus.gain.value = 0; TH.gainT = 0; return; } level(0, sec); }
export const themeOn = () => TH.on;
/* every frame: under a line it steps back; when the radio plays it gives way, and after a few seconds of it, it's done */
export function update(dt, o = {}) {
  if (!TH.bus || !AU.ctx) return; TH.t += dt; if (TH.on && TH.t > 300) stop(6);/* (five minutes and it lets the flat be) */
  if (o.radio) { TH.radT += dt; if (TH.on && TH.radT > 6) stop(1); } else TH.radT = 0;
  const d = o.radio ? 0 : o.speech ? 0.6 : 1; if (Math.abs(d - TH.duckT) < 1e-3 || AU.ctx.state !== 'running') return; TH.duckT = d;
  const g = TH.duckG.gain, t = AU.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(d, t + (o.radio ? 1.2 : 0.6));
}
