// Every sound. Effects are made live, with a few real recordings under them (sfx/). Music is one track at a time from music/,
// and songs you drop in music/own/ play in the menus: they fade in, and go on from where you left them. The sessions' track has three spare players who join as you find hidden tapes.
import { settings } from './settings.js';

const TRACKS = { menu: { bpm: 88, bars: 44 }, yard: { bpm: 92, bars: 40, layers: 3 }, snipers: { bpm: 84, bars: 36 }, skate: { bpm: 96, bars: 48 }, unshot: { of: 'yard', bpm: 92, bars: 40, back: true } };
// what each part of the game plays, how loud, and how much of the top is let through
const MODES = { lobby: ['menu', 1, 20000], edit: ['menu', 0.55, 1500], game: ['yard', 0.6, 20000], match: ['snipers', 0.55, 20000], skate: ['skate', 0.8, 20000], unshot: ['unshot', 0.75, 20000], killcam: [null, 0.5, 620], pause: [null, 0.45, 620], hush: [null, 0, 200] };
const PAD = 0.25; // each file carries a little of its own end before the start, and of its start after the end

let ctx = null, place = null, air = null, airOut = null, band = null; // the air of a night map (nights.js): started with the match, let go in the menus
let master, musicBus, musicLow, sfxBus, noiseBuf;
let layers = 0, hall;
const musicLevel = () => settings.music / 62, sfxLevel = () => 0.9 * settings.sound / 80;
let muted = false;
let mode = 'lobby', playing = null, want = null, ownList = null, ownEl = null, ownG = null, ownI = 0, ownOn = false, ownBad = 0, ownOff = 0, ownT = 0;
const SONG = 'limitless.killcam.song', SKIP = 20; // the first quiet bars of a long song are not a menu: start just before the drums
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const real = {}; // the recordings, once they are in

function init() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); if (ownOn && ownEl && ownEl.paused) ownEl.play().catch(() => {}); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0.8;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);

  musicBus = ctx.createGain(); musicBus.gain.value = 0;
  musicLow = ctx.createBiquadFilter(); musicLow.type = 'lowpass'; musicLow.frequency.value = 20000; musicLow.Q.value = 0.4;
  musicBus.connect(musicLow).connect(ctx.destination); // it is mixed already: it goes round the effects' compressor

  sfxBus = ctx.createGain();
  sfxBus.gain.value = sfxLevel();
  sfxBus.connect(master);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // the yard answers back: a short, dull room behind the loud things
  const conv = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.42 * t); q[i] = lp * Math.pow(1 - t, 3.2) * (i < 900 ? i / 900 : 1); } for (const e of [0.061, 0.113, 0.19]) q[(e + c * 0.007) * ctx.sampleRate | 0] += 0.5; }
  conv.buffer = ir; hall = ctx.createGain(); hall.gain.value = 0.5; hall.connect(conv).connect(master);

  for (const n of ['m_move', 'm_ok', 'm_back', 'm_no', 'm_slide', 'm_count', 'm_go', 'm_strip', 'm_rank', 'skateknock_1', 'skateknock_2', 'skateroll_1', 'camshutter_1', 'clapper_1', 'cloth_1', 'cloth_3', 'step_stone_1', 'step_stone_2', 'step_stone_3', 'step_stone_4', 'clack_1']) load(`sfx/${n}.m4a`).then((b) => { real[n] = b; }).catch(() => {});
  load('sfx/own/rifle.m4a').then((b) => { real.rifle = b; }).catch(() => {}); // only on your own machine
  ownFind();
}

// ---- music ---------------------------------------------------------------
const load = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b));
function stopTrack(p) { const t = ctx.currentTime; p.g.gain.setTargetAtTime(0, t, 0.22); for (const s of p.src) s.stop(t + 1.4); }
async function startTrack(id) {
  if (want === id) return; want = id; const T = TRACKS[id], from = T.of || id;
  try {
    const bufs = await Promise.all([from, ...Array.from({ length: T.layers || 0 }, (_, i) => `${from}_${i + 1}`)].map((n) => load(`music/${n}.m4a`)));
    if (want !== id) return; if (playing) stopTrack(playing);
    if (T.back) for (let c = 0; c < bufs[0].numberOfChannels; c++) bufs[0].getChannelData(c).reverse();
    const g = ctx.createGain(), t0 = ctx.currentTime + 0.08; g.gain.value = 1; g.connect(musicBus); const src = [], lay = [];
    bufs.forEach((b, i) => { const s = ctx.createBufferSource(), v = ctx.createGain(), len = (i ? 8 : T.bars) * 240 / T.bpm; s.buffer = b; s.loop = true; const a = T.back ? b.duration - PAD - len : PAD; s.loopStart = Math.max(0, a); s.loopEnd = Math.min(b.duration, a + len); v.gain.value = i && i > layers ? 0 : 1; s.connect(v).connect(g); s.start(t0, s.loopStart); src.push(s); if (i) lay.push(v); });
    playing = { id, g, src, lay, t0, bpm: T.bpm };
  } catch { if (want === id) want = null; }
}
// your songs, in the menus only. A file that is missing for a moment is asked for again: your song always comes back
function ownFind(n = 0) { fetch('music/own/list.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((l) => { ownList = Array.isArray(l) ? l : []; ownBad = 0; audio.setMode(mode); }).catch(() => { if (!ownList) { ownList = []; audio.setMode(mode); } if (n < 6) setTimeout(ownFind, 1500 * (n + 1), n + 1); }); }
function ownKeep() { if (ownEl && ownEl.currentTime > 1) try { localStorage.setItem(SONG, JSON.stringify({ f: ownList[ownI % ownList.length], t: Math.round(ownEl.currentTime) })); } catch { /* private window */ } }
function ownLoad(at) { const go = () => { ownEl.removeEventListener('loadedmetadata', go); ownBad = 0; const d = ownEl.duration || 0; ownEl.currentTime = at > 0 && at < d - 20 ? at : d > 90 ? SKIP : 0; }; ownEl.addEventListener('loadedmetadata', go); ownEl.src = `music/own/${encodeURIComponent(ownList[ownI % ownList.length])}`; }
function ownStart() {
  if (ownOn) return; ownOn = true; clearTimeout(ownOff); const t = ctx.currentTime;
  if (!ownEl) {
    ownEl = new Audio(); ownEl.preload = 'auto'; ownG = ctx.createGain(); ownG.gain.value = 0; ctx.createMediaElementSource(ownEl).connect(ownG).connect(musicBus); let k = null; try { k = JSON.parse(localStorage.getItem(SONG)); } catch { /* none yet */ } ownI = k ? Math.max(0, ownList.indexOf(k.f)) : 0;
    ownEl.addEventListener('ended', () => { ownI++; ownLoad(0); if (ownOn) ownEl.play().catch(() => {}); }); ownEl.addEventListener('error', () => { ownI++; if (++ownBad < ownList.length) { ownLoad(0); if (ownOn) ownEl.play().catch(() => {}); } else { ownKeep(); ownEl.pause(); ownEl = null; ownList = []; ownOn = false; audio.setMode(mode); setTimeout(ownFind, 2500); } });
    ownLoad(k && ownList[ownI] === k.f ? k.t : 0); if (!ownT) { ownT = setInterval(() => { if (ownOn) ownKeep(); }, 3000); addEventListener('pagehide', ownKeep); }
  }
  ownEl.play().catch(() => {}); ownG.gain.cancelScheduledValues(t); ownG.gain.setTargetAtTime(1, t + 0.1, 1.1);
}
function ownStop() { if (!ownOn) return; ownOn = false; ownKeep(); ownG.gain.cancelScheduledValues(ctx.currentTime); ownG.gain.setTargetAtTime(0, ctx.currentTime, 0.25); ownOff = setTimeout(() => { if (!ownOn) ownEl.pause(); }, 1400); }

function noise(t, dur, { type = 'bandpass', f = 1000, q = 1, gain = 0.5, bus = sfxBus, f2 = null, attack = 0.002, loop = false } = {}) {
  const src = ctx.createBufferSource(); src.loop = loop;
  src.buffer = noiseBuf;
  const filt = ctx.createBiquadFilter();
  filt.type = type;
  filt.frequency.setValueAtTime(f, t);
  if (f2) filt.frequency.exponentialRampToValueAtTime(f2, t + dur);
  filt.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filt).connect(g).connect(bus);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

function tone(t, dur, { f = 440, f2 = null, type = 'sine', gain = 0.3, bus = sfxBus, attack = 0.004, detune = 0 } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.detune.value = detune;
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// a recording, with its own pitch and level
function rec(t, name, { gain = 0.5, rate = 1, bus = sfxBus, dur = 0 } = {}) { const b = real[name]; if (!b) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(bus); s.start(t); if (dur) { g.gain.setTargetAtTime(0, t + dur, 0.03); s.stop(t + dur + 0.2); } return true; }

// ---- the board on the ground, and the board on a rail ----------------------
let roll = null, rail = null;
function loop(buf, type, f, q) { const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; if (buf !== noiseBuf) { src.loopStart = 0.06; src.loopEnd = buf.duration - 0.06; } const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; src.connect(fl).connect(g).connect(sfxBus); src.start(); return { fl, g, src }; }
function ensureRoll() { if (roll || !ctx) return; roll = { rumble: loop(noiseBuf, 'bandpass', 320, 0.9), body: loop(noiseBuf, 'lowpass', 140, 0.7), hiss: loop(noiseBuf, 'bandpass', 5200, 1.4), real: real.skateroll_1 ? loop(real.skateroll_1, 'lowpass', 1400, 0.5) : null }; }
function ensureRail() { if (rail || !ctx) return; rail = { scrape: loop(noiseBuf, 'bandpass', 2700, 3.4), ring: loop(noiseBuf, 'bandpass', 1180, 22), low: loop(noiseBuf, 'bandpass', 420, 1.6) }; }

// ---- public --------------------------------------------------------------
const HEAR = { match: 1, game: 1, pause: 0.35, killcam: 0.45, hush: 0 };
function breathe(m) {
  const on = place && place.sound && HEAR[m] !== undefined, t = ctx.currentTime;
  if (on && !air) { airOut = ctx.createGain(); airOut.gain.value = 0; airOut.connect(ctx.destination); band = ctx.createGain(); band.gain.value = 0; band.connect(ctx.destination); try { air = place.sound(ctx, airOut, band) || {}; } catch (e) { console.warn(e); air = {}; } }
  if (air && !on) { const a = air, l = [airOut, band]; air = airOut = band = null; for (const o of l) o.gain.setTargetAtTime(0, t, 0.3); setTimeout(() => { if (a.stop) a.stop(); for (const o of l) o.disconnect(); }, 1600); }
  if (air) { airOut.gain.setTargetAtTime(muted ? 0 : sfxLevel() * HEAR[m], t, 0.5); band.gain.setTargetAtTime(muted ? 0 : 0.9 * musicLevel() * HEAR[m], t, 0.5); } // band: what a place plays as music, on the music slider
}
export const audio = {
  // the place you are in: { sound(ac, out, band), music } or nothing. music is how loud the match track stays under it, 0 to 1
  setPlace(p) { if (p === place) return; if (ctx && air) { const m = place; place = null; void m; breathe('lobby'); } place = p; if (ctx) audio.setMode(mode); },
  init, stopAll() { if (ctx) { sfxBus.gain.cancelScheduledValues(ctx.currentTime); sfxBus.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => sfxBus.gain.setTargetAtTime(sfxLevel(), ctx.currentTime, 0.05), 9000); } },
  get ready() { return !!ctx; },
  // where the track is, in beats
  beat() { const b = playing ? playing.bpm : 88; return !ctx || !playing ? performance.now() / 1000 * b / 60 : Math.max(0, ctx.currentTime - playing.t0) * b / 60; },
  setMode(m) {
    mode = m; if (!ctx || !ownList) return; const [id, l0, top] = MODES[m] || MODES.lobby, t = ctx.currentTime, level = l0 * (place && m !== 'lobby' ? place.music ?? 1 : 1); breathe(m);
    if (m === 'lobby' && ownList.length) { want = null; if (playing) { stopTrack(playing); playing = null; } ownStart(); } else if (id) { ownStop(); startTrack(id); }
    musicBus.gain.setTargetAtTime(muted ? 0 : musicLevel() * level, t, 0.3); musicLow.frequency.setTargetAtTime(top, t, 0.12);
  },
  get mode() { return mode; }, get playing() { return playing ? playing.id : ownOn ? 'own' : null; }, get song() { return ownEl && { on: ownOn, paused: ownEl.paused, t: ownEl.currentTime, d: ownEl.duration, g: ownG.gain.value }; },
  setLayers(n) { layers = n; if (playing) playing.lay.forEach((v, i) => v.gain.setTargetAtTime(i < n ? 1 : 0, ctx.currentTime, 0.4)); },
  levels() { if (ctx) { sfxBus.gain.setTargetAtTime(sfxLevel(), ctx.currentTime, 0.05); audio.setMode(mode); } },
  toggleMute() {
    muted = !muted;
    if (ctx) { master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05); audio.setMode(mode); }
    return muted;
  },
  // on metal it rings, on stone it growls
  grind(level, stone = 0) {
    if (!ctx || (!rail && !level)) return; ensureRail(); const t = ctx.currentTime, l = muted ? 0 : Math.max(0, Math.min(1.2, level)), w = l ? 0.85 + Math.random() * 0.3 : 1;
    rail.scrape.g.gain.setTargetAtTime(l * (stone ? 0.09 : 0.16), t, 0.03); rail.scrape.fl.frequency.setTargetAtTime((stone ? 1500 : 2900) * w, t, 0.05); rail.ring.g.gain.setTargetAtTime(l * (stone ? 0.05 : 0.55), t, 0.03); rail.low.g.gain.setTargetAtTime(l * (stone ? 0.34 : 0.12), t, 0.03);
  },
  // level 0..1 (board speed); 0 silences the roll
  roll(level) {
    if (!ctx) return;
    ensureRoll();
    const t = ctx.currentTime;
    const l = muted ? 0 : Math.max(0, Math.min(1.3, level));
    roll.rumble.g.gain.setTargetAtTime(l * (roll.real ? 0.14 : 0.26), t, 0.06);
    roll.rumble.fl.frequency.setTargetAtTime(220 + l * 260, t, 0.1);
    roll.body.g.gain.setTargetAtTime(l * 0.35, t, 0.06);
    roll.hiss.g.gain.setTargetAtTime(l * 0.022, t, 0.06);
    if (roll.real) { roll.real.g.gain.setTargetAtTime(l * 0.3, t, 0.06); roll.real.src.playbackRate.setTargetAtTime(0.8 + l * 0.5, t, 0.1); }
  },
  play(name, opt = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const S = SFX[name];
    if (S) S(t, opt);
  },
};

// the menus: recorded and pitched down by sfx/make_menu.py
const UI = { m_move: 0.4, m_ok: 0.5, m_back: 0.45, m_no: 0.45, m_slide: 0.3, m_count: 0.5, m_go: 0.55, m_strip: 0.5, m_rank: 0.6 };
const SFX = {
  ...Object.fromEntries(Object.entries(UI).map(([n, gain]) => [n, (t) => rec(t, n, { gain, rate: n === 'm_move' ? 0.97 + Math.random() * 0.06 : 1 })])),
  ui(t) { tone(t, 0.05, { f: 1800, type: 'sine', gain: 0.05 }); },
  click(t) { tone(t, 0.06, { f: 900, f2: 1400, type: 'triangle', gain: 0.08 }); },
  vote(t) {
    tone(t, 0.12, { f: 660, type: 'triangle', gain: 0.1 });
    tone(t + 0.07, 0.16, { f: 990, type: 'triangle', gain: 0.09 });
  },
  sniper(t) {
    if (rec(t, 'rifle', { gain: 0.62, rate: 0.985 + Math.random() * 0.03 })) return; // your own recording, when it is there
    noise(t, 0.05, { type: 'highpass', f: 3200, gain: 0.5, q: 0.4 });
    noise(t, 0.42, { type: 'lowpass', f: 6500, f2: 260, gain: 0.9, q: 0.3 });
    tone(t, 0.32, { f: 160, f2: 36, gain: 0.85 });
    noise(t, 0.22, { type: 'lowpass', f: 2600, f2: 400, gain: 0.55, bus: hall });
    noise(t + 0.02, 0.05, { type: 'bandpass', f: 3400, q: 5, gain: 0.16 });
  },
  paper(t) {
    noise(t, 0.03, { type: 'highpass', f: 5200, gain: 0.5 });
    noise(t, 0.2, { type: 'bandpass', f: 2600, f2: 700, q: 0.7, gain: 0.6 });
    tone(t, 0.16, { f: 240, f2: 70, gain: 0.45 });
    noise(t, 0.12, { type: 'bandpass', f: 1800, f2: 600, gain: 0.4, bus: hall });
    noise(t + 0.05, 0.12, { type: 'highpass', f: 6500, gain: 0.08, attack: 0.02 });
  },
  echo(t) {
    noise(t, 0.3, { type: 'lowpass', f: 4200, f2: 300, gain: 0.6 });
    tone(t, 0.26, { f: 140, f2: 44, gain: 0.6 });
    [523, 784, 1318].forEach((f, k) => tone(t, 1.1 - k * 0.2, { f, type: 'sine', gain: 0.07 / (k + 1), bus: k ? hall : sfxBus }));
  },
  gong(t) { const f = 620 + Math.random() * 180; [1, 1.51, 2.24, 2.97, 4.1].forEach((m, k) => tone(t, 0.9 - k * 0.13, { f: f * m, type: 'sine', gain: 0.13 / (k + 1) })); noise(t, 0.03, { type: 'highpass', f: 4000, gain: 0.22 }); tone(t, 0.6, { f, gain: 0.12, bus: hall }); },
  clank(t) { [410, 655, 1130, 1790].forEach((f, k) => tone(t, 0.22 - k * 0.03, { f, type: 'square', gain: 0.035 })); noise(t, 0.05, { type: 'bandpass', f: 2400, q: 2, gain: 0.4 }); },
  board_hit(t) { noise(t, 0.06, { type: 'bandpass', f: 1100, q: 1.4, gain: 0.55 }); tone(t, 0.09, { f: 260, f2: 130, type: 'triangle', gain: 0.25 }); for (let i = 0; i < 4; i++) noise(t + 0.03 + Math.random() * 0.14, 0.02, { type: 'bandpass', f: 1800 + Math.random() * 1600, q: 5, gain: 0.12 }); },
  stick(t) { noise(t, 0.03, { type: 'bandpass', f: 2100, q: 3, gain: 0.3 }); tone(t, 0.25, { f: 320, f2: 300, type: 'triangle', gain: 0.07 }); },
  empty(t) { noise(t, 0.02, { type: 'bandpass', f: 2600, q: 5, gain: 0.16 }); },
  reload(t) { noise(t + 0.1, 0.05, { type: 'bandpass', f: 1500, q: 3, gain: 0.25 }); noise(t + 0.62, 0.05, { type: 'bandpass', f: 1200, q: 3, gain: 0.3 }); tone(t + 0.62, 0.08, { f: 200, f2: 120, gain: 0.12 }); noise(t + 1.0, 0.04, { type: 'bandpass', f: 2600, q: 4, gain: 0.25 }); noise(t + 1.13, 0.05, { type: 'bandpass', f: 1800, q: 4, gain: 0.25 }); },
  step(t) { if (rec(t, `step_stone_${1 + (Math.random() * 4 | 0)}`, { gain: 0.34, rate: 0.95 + Math.random() * 0.12 })) return; const f = 500 + Math.random() * 500; noise(t, 0.05, { type: 'bandpass', f, q: 1.2, gain: 0.07 }); tone(t, 0.05, { f: 95, f2: 60, gain: 0.06 }); },
  trick(t, { k = 0 } = {}) { [0, 2, 4, 7, 9, 12, 14, 16].slice(0, 4 + k).forEach((iv, i) => tone(t + i * 0.045, 0.4, { f: mtof(72 + iv), type: 'triangle', gain: 0.055 })); noise(t, 0.5, { type: 'highpass', f: 6000, gain: 0.06, attack: 0.08 }); },
  whoosh(t) { noise(t, 1.5, { type: 'bandpass', f: 300, f2: 2400, q: 1.6, gain: 0.3, attack: 0.5 }); tone(t, 1.4, { f: 70, f2: 130, gain: 0.12, attack: 0.3 }); },
  boom(t) { tone(t, 1.0, { f: 110, f2: 28, gain: 0.9 }); noise(t, 0.7, { type: 'lowpass', f: 1800, f2: 120, gain: 0.6 }); noise(t, 0.4, { type: 'lowpass', f: 2000, gain: 0.5, bus: hall }); },
  roar(t) { tone(t, 1.1, { f: 74, f2: 52, type: 'sawtooth', gain: 0.16, attack: 0.08 }); tone(t, 1.1, { f: 78, f2: 50, type: 'square', gain: 0.07, attack: 0.08 }); noise(t, 0.9, { type: 'bandpass', f: 700, f2: 300, q: 2, gain: 0.2, attack: 0.1 }); for (let i = 0; i < 10; i++) noise(t + i * 0.07, 0.02, { type: 'bandpass', f: 2200, q: 6, gain: 0.12 }); },
  fuse(t) { tone(t, 0.3, { f: 700, f2: 260, type: 'triangle', gain: 0.14 }); },
  parade(t) { [0, 4, 7, 12, 7, 12, 16].forEach((iv, k) => tone(t + k * 0.09, 0.3, { f: mtof(60 + iv), type: 'square', gain: 0.035 })); noise(t, 0.8, { type: 'highpass', f: 5000, gain: 0.05, attack: 0.3 }); },
  done(t) { [0, 5, 9, 12, 17].forEach((iv, k) => tone(t + k * 0.08, 1.1, { f: mtof(60 + iv), type: 'triangle', gain: 0.08 })); },
  fail(t) { [7, 3, 0, -5].forEach((iv, k) => tone(t + k * 0.13, 0.6, { f: mtof(57 + iv), type: 'triangle', gain: 0.08 })); },
  star(t, { k = 0 } = {}) { [0, 7, 12].forEach((iv, i) => tone(t + i * 0.05, 0.7, { f: mtof(67 + k * 4 + iv), type: 'triangle', gain: 0.07 })); noise(t, 0.3, { type: 'highpass', f: 7000, gain: 0.05 }); },
  hush(t) { noise(t, 0.05, { type: 'lowpass', f: 2600, f2: 500, gain: 0.75 }); tone(t, 0.12, { f: 190, f2: 60, gain: 0.5 }); noise(t + 0.03, 0.06, { type: 'bandpass', f: 2400, q: 4, gain: 0.14 }); }, // a long gun with a silencer
  // ---- streaks
  earned(t, { k = 0 } = {}) { [0, 7, 12, 16].forEach((iv, i) => tone(t + i * 0.055, 0.5, { f: mtof(62 + k * 3 + iv), type: 'triangle', gain: 0.075 })); noise(t, 0.25, { type: 'highpass', f: 6000, gain: 0.05 }); },
  nukeready(t) { [0, 3, 7, 12, 15, 19].forEach((iv, i) => tone(t + i * 0.09, 1.4, { f: mtof(50 + iv), type: 'sawtooth', gain: 0.045 })); tone(t, 1.6, { f: 55, f2: 41, gain: 0.5 }); },
  sweep(t) { tone(t, 0.9, { f: 320, f2: 1280, type: 'sine', gain: 0.09, attack: 0.2 }); tone(t + 0.5, 0.7, { f: 1280, type: 'sine', gain: 0.05, bus: hall }); noise(t, 0.9, { type: 'bandpass', f: 600, f2: 3400, q: 3, gain: 0.1, attack: 0.3 }); },
  tag(t) { tone(t, 0.05, { f: 880, type: 'triangle', gain: 0.05 }); tone(t + 0.06, 0.12, { f: 1320, type: 'triangle', gain: 0.05 }); },
  blip(t) { tone(t, 0.09, { f: 1500, type: 'sine', gain: 0.025 }); },
  warn(t) { for (const o of [0, 0.22]) tone(t + o, 0.16, { f: 420, f2: 360, type: 'square', gain: 0.05 }); },
  whistle(t) { tone(t, 0.16, { f: 1700, f2: 2500, gain: 0.08, attack: 0.02 }); tone(t + 0.22, 0.3, { f: 1900, f2: 2900, gain: 0.09, attack: 0.03 }); noise(t, 0.5, { type: 'bandpass', f: 2600, q: 5, gain: 0.03, attack: 0.05 }); },
  bark(t) { for (const o of [0, 0.19]) { tone(t + o, 0.1, { f: 780, f2: 430, type: 'sawtooth', gain: 0.09, attack: 0.008 }); noise(t + o, 0.09, { type: 'bandpass', f: 1300, f2: 800, q: 2.2, gain: 0.3 }); } },
  plane(t) { noise(t, 2.2, { type: 'lowpass', f: 300, f2: 900, gain: 0.4, attack: 1 }); tone(t, 2.2, { f: 96, f2: 72, type: 'sawtooth', gain: 0.06, attack: 0.8 }); },
  thump(t) { tone(t, 0.3, { f: 120, f2: 38, gain: 0.7 }); noise(t, 0.16, { type: 'lowpass', f: 1200, f2: 200, gain: 0.6 }); rec(t, 'skateknock_1', { gain: 0.8, rate: 0.6 }); },
  unbox(t) { rec(t, 'skateknock_2', { gain: 0.7, rate: 0.8 }); [0, 4, 7, 11, 14, 19].forEach((iv, i) => tone(t + 0.05 + i * 0.05, 0.8, { f: mtof(65 + iv), type: 'triangle', gain: 0.07 })); noise(t + 0.05, 0.7, { type: 'highpass', f: 6500, gain: 0.06, attack: 0.05 }); },
  split(t) { for (const d of [-1, 1]) tone(t, 0.4, { f: 440, f2: 440 * (d > 0 ? 1.5 : 0.75), type: 'triangle', gain: 0.09 }); noise(t, 0.35, { type: 'bandpass', f: 900, f2: 3200, q: 2, gain: 0.2, attack: 0.04 }); },
  pop(t) { noise(t, 0.14, { type: 'lowpass', f: 2200, f2: 300, gain: 0.6 }); tone(t, 0.14, { f: 620, f2: 120, gain: 0.3 }); },
  flock(t) { for (let i = 0; i < 16; i++) noise(t + i * 0.075 + Math.random() * 0.02, 0.07, { type: 'bandpass', f: 900 + Math.random() * 900, q: 1.4, gain: 0.16, attack: 0.02 }); for (let i = 0; i < 4; i++) tone(t + 0.4 + i * 0.21, 0.09, { f: 2300 + Math.random() * 600, f2: 3000, gain: 0.03 }); },
  rewind(t) { tone(t, 0.75, { f: 120, f2: 1500, type: 'sawtooth', gain: 0.07, attack: 0.1 }); noise(t, 0.75, { type: 'bandpass', f: 400, f2: 5200, q: 2, gain: 0.3, attack: 0.25 }); for (let i = 0; i < 9; i++) tone(t + i * 0.08, 0.05, { f: 500 + i * 120, type: 'square', gain: 0.02 }); },
  aura(t) { [0, 7, 12, 16, 19, 24].forEach((iv, i) => { tone(t + i * 0.04, 2.4, { f: mtof(57 + iv), type: 'triangle', gain: 0.05, attack: 0.2 }); }); noise(t, 1.2, { type: 'highpass', f: 5000, gain: 0.06, attack: 0.5 }); noise(t + 0.02, 0.04, { type: 'bandpass', f: 2600, q: 4, gain: 0.3 }); tone(t, 0.8, { f: 70, f2: 140, gain: 0.3, attack: 0.1 }); },
  // ---- the last one
  ult(t) { tone(t, 1.6, { f: 62, f2: 40, gain: 0.8 }); noise(t, 0.25, { type: 'highpass', f: 2500, gain: 0.35 }); for (const [o, n] of [[0, 45], [0.55, 52], [1.4, 57]]) { for (const iv of [0, 7, 12]) tone(t + o, 1.1, { f: mtof(n + iv), type: 'sawtooth', gain: 0.045 }); noise(t + o, 0.3, { type: 'bandpass', f: 3000, f2: 600, q: 1, gain: 0.35 }); } noise(t + 1.4, 1.2, { type: 'bandpass', f: 400, f2: 4200, q: 1.4, gain: 0.25, attack: 0.8 }); },
  fall(t) { tone(t, 1.8, { f: 2400, f2: 240, gain: 0.09, attack: 0.2 }); noise(t, 1.8, { type: 'bandpass', f: 3600, f2: 500, q: 3, gain: 0.12, attack: 0.9 }); },
  nuke(t) { // the hit, then the ear that rings while everything under it goes soft
    tone(t, 3.4, { f: 74, f2: 22, gain: 1.1 }); noise(t, 2.4, { type: 'lowpass', f: 2600, f2: 70, gain: 1 }); noise(t, 1, { type: 'lowpass', f: 1800, gain: 0.6, bus: hall });
    noise(t + 0.6, 6.9, { type: 'lowpass', f: 120, f2: 48, gain: 0.95, q: 0.6, attack: 1.4, loop: true }); tone(t + 0.4, 6.9, { f: 34, f2: 27, gain: 0.5, attack: 1 });
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = 5200; o2.frequency.value = 5236; v.gain.setValueAtTime(0.0001, t + 0.7); v.gain.linearRampToValueAtTime(0.05, t + 2.4); v.gain.setValueAtTime(0.05, t + 4.6); v.gain.exponentialRampToValueAtTime(0.0001, t + 8.4); o.connect(v); o2.connect(v); v.connect(sfxBus); for (const q of [o, o2]) { q.start(t + 0.7); q.stop(t + 8.5); } },
  wave(t) { noise(t, 1.8, { type: 'lowpass', f: 700, f2: 90, gain: 1, attack: 0.12 }); tone(t, 1.6, { f: 60, f2: 26, gain: 0.8 }); },
  bolt(t) {
    noise(t + 0.25, 0.04, { type: 'bandpass', f: 2600, q: 4, gain: 0.25 });
    noise(t + 0.42, 0.05, { type: 'bandpass', f: 1800, q: 4, gain: 0.25 });
  },
  needle(t) { // a spring let go, thin steel through the air
    if (!rec(t, 'cloth_1', { gain: 0.12, rate: 2.2 })) noise(t, 0.05, { type: 'highpass', f: 4200, gain: 0.12 });
    tone(t, 0.07, { f: 520, f2: 170, gain: 0.3, type: 'triangle' }); noise(t, 0.03, { type: 'bandpass', f: 1700, q: 2, gain: 0.5 }); noise(t + 0.012, 0.16, { type: 'bandpass', f: 7200, f2: 3000, q: 3, gain: 0.22 });
    [3150, 4720].forEach((f, k) => tone(t + 0.008, 0.2 - k * 0.06, { f, type: 'sine', gain: 0.03 }));
  },
  ping(t) { const f = 2500 + Math.random() * 700; [1, 1.52, 2.3].forEach((m, k) => tone(t, 0.42 - k * 0.11, { f: f * m, type: 'sine', gain: 0.075 / (k + 1) })); noise(t, 0.02, { type: 'highpass', f: 5000, gain: 0.2 }); },
  knife(t) { // the swap: a drag of cloth, the knife turning over, a catch
    rec(t, 'cloth_3', { gain: 0.3, rate: 1.25 }); for (let i = 0; i < 3; i++) noise(t + 0.06 + i * 0.07, 0.05, { type: 'bandpass', f: 2600 + i * 700, q: 3, gain: 0.09 }); noise(t + 0.3, 0.025, { type: 'bandpass', f: 1500, q: 3, gain: 0.3 }); tone(t + 0.3, 0.12, { f: 3400, type: 'sine', gain: 0.022 }); noise(t + 0.42, 0.03, { type: 'bandpass', f: 1100, q: 2, gain: 0.22 });
  },
  blade(t, { d = 1.1 } = {}) { // steel turning over in the air, then the catch
    rec(t, 'cloth_1', { gain: 0.3, rate: 1.3 }); const n = 9; for (let i = 0; i < n; i++) { const u = 0.14 + 0.62 * (i / n); noise(t + d * u, 0.07, { type: 'bandpass', f: 1500 + 2600 * Math.sin(i / n * Math.PI), q: 2.5, gain: 0.1, attack: 0.02 }); } tone(t + d * 0.16, 0.5, { f: 4100, type: 'sine', gain: 0.02 }); tone(t + d * 0.16, 0.35, { f: 6150, type: 'sine', gain: 0.012 });
    noise(t + d * 0.8, 0.03, { type: 'bandpass', f: 1300, q: 2.5, gain: 0.4 }); tone(t + d * 0.8, 0.22, { f: 3300, type: 'sine', gain: 0.03 }); rec(t + d * 0.8, 'cloth_3', { gain: 0.22, rate: 1.4 });
  },
  drum(t) { noise(t + 0.16, 0.03, { type: 'bandpass', f: 1900, q: 4, gain: 0.3 }); for (let i = 0; i < 7; i++) noise(t + 0.42 + i * 0.035, 0.012, { type: 'bandpass', f: 3000 + i * 120, q: 6, gain: 0.13 }); noise(t + 0.86, 0.04, { type: 'bandpass', f: 1400, q: 3, gain: 0.34 }); for (let i = 0; i < 9; i++) noise(t + 0.92 + i * 0.03, 0.01, { type: 'bandpass', f: 3600, q: 7, gain: 0.1 }); },
  dart(t) {
    noise(t, 0.12, { type: 'bandpass', f: 3000, f2: 800, q: 1.5, gain: 0.35 });
    tone(t, 0.05, { f: 420, f2: 200, gain: 0.15, type: 'triangle' });
  },
  throw(t) { noise(t, 0.28, { type: 'bandpass', f: 600, f2: 3200, q: 2, gain: 0.35, attack: 0.05 }); },
  ricochet(t) { tone(t, 0.25, { f: 2400, f2: 900, gain: 0.08, type: 'triangle' }); },
  hit(t) { tone(t, 0.05, { f: 2200, type: 'square', gain: 0.05 }); tone(t, 0.07, { f: 3300, type: 'sine', gain: 0.06 }); },
  kill(t, { streak = 1 } = {}) {
    noise(t, 0.3, { type: 'highpass', f: 2500, gain: 0.22 });
    noise(t + 0.02, 0.16, { type: 'lowpass', f: 900, f2: 200, gain: 0.5 }); // wet paint
    for (let i = 0; i < 5; i++) noise(t + 0.1 + Math.random() * 0.4, 0.02, { type: 'bandpass', f: 1500 + Math.random() * 2500, q: 7, gain: 0.07 });
    tone(t, 0.12, { f: 90, f2: 40, gain: 0.5 });
    const base = 60 + Math.min(streak, 5) * 2;
    [0, 4, 7].forEach((iv, k) => tone(t + k * 0.04, 0.5, { f: mtof(base + iv + 12), type: 'triangle', gain: 0.06 }));
  },
  jump(t) { tone(t, 0.1, { f: 300, f2: 520, gain: 0.08, type: 'triangle' }); },
  double(t) { tone(t, 0.14, { f: 420, f2: 900, gain: 0.08, type: 'triangle' }); noise(t, 0.15, { type: 'bandpass', f: 1200, f2: 2600, gain: 0.08 }); },
  land(t) { tone(t, 0.08, { f: 110, f2: 60, gain: 0.18 }); },
  board(t) {
    noise(t, 0.04, { type: 'bandpass', f: 1500, q: 3, gain: 0.3 }); // clack
    noise(t + 0.02, 0.5, { type: 'lowpass', f: 500, gain: 0.18 }); // roll
  },
  launch(t) {
    noise(t, 0.05, { type: 'bandpass', f: 1300, q: 3, gain: 0.4 });
    noise(t, 0.6, { type: 'bandpass', f: 400, f2: 2600, q: 1.2, gain: 0.25, attack: 0.03 });
    tone(t, 0.4, { f: 200, f2: 700, type: 'triangle', gain: 0.08 });
  },
  swap(t) { noise(t, 0.12, { type: 'bandpass', f: 1800, f2: 900, q: 2, gain: 0.12 }); tone(t + 0.1, 0.04, { f: 1500, gain: 0.05 }); },
  flourish(t) { noise(t, 0.35, { type: 'bandpass', f: 900, f2: 3000, q: 3, gain: 0.12, attack: 0.04 }); },
  exposed(t) {
    rec(t, 'camshutter_1', { gain: 0.8 });
    noise(t, 0.05, { type: 'highpass', f: 4000, gain: 0.35 }); // shutter
    noise(t + 0.07, 0.05, { type: 'highpass', f: 3500, gain: 0.3 });
    tone(t, 0.6, { f: 110, type: 'sawtooth', gain: 0.05 });
  },
  watch(t) { tone(t, 0.08, { f: 1250, type: 'sine', gain: 0.03 }); },
  killcam(t) {
    // tape-stop rewind
    tone(t, 0.7, { f: 600, f2: 60, type: 'sawtooth', gain: 0.07 });
    noise(t, 0.7, { type: 'bandpass', f: 3000, f2: 200, q: 1, gain: 0.15 });
  },
  stinger(t) {
    [0, 3, 7, 10, 14].forEach((iv, k) => tone(t + k * 0.06, 0.9, { f: mtof(62 + iv), type: 'triangle', gain: 0.07 }));
  },
  tape(t) { tone(t, 0.1, { f: 1000, f2: 1500, gain: 0.06 }); tone(t + 0.1, 0.18, { f: 1500, f2: 2200, gain: 0.06 }); },
  seam(t, { v = 1 } = {}) {
    // wheels crossing a tile seam: tick-tick
    noise(t, 0.018, { type: 'bandpass', f: 2400, q: 6, gain: 0.05 * v });
    noise(t + 0.045, 0.018, { type: 'bandpass', f: 2000, q: 6, gain: 0.04 * v });
    tone(t, 0.05, { f: 90, f2: 60, gain: 0.05 * v });
  },
  pop(t) {
    rec(t, 'skateknock_1', { gain: 0.9, rate: 1.05 + Math.random() * 0.12 });
    // tail snap + wood knock
    noise(t, 0.03, { type: 'bandpass', f: 1900, q: 2.5, gain: 0.45 });
    tone(t, 0.09, { f: 190, f2: 95, gain: 0.3, type: 'triangle' });
    noise(t + 0.02, 0.12, { type: 'bandpass', f: 900, f2: 2400, q: 1.5, gain: 0.08, attack: 0.01 });
  },
  flip(t) {
    noise(t, 0.3, { type: 'bandpass', f: 700, f2: 3400, q: 2, gain: 0.22, attack: 0.03 });
    tone(t + 0.05, 0.25, { f: 600, f2: 1400, gain: 0.05, type: 'triangle' });
    noise(t + 0.22, 0.02, { type: 'bandpass', f: 2600, q: 5, gain: 0.12 });
  },
  catch(t) {
    rec(t, Math.random() < 0.5 ? 'skateknock_2' : 'skateknock_1', { gain: 0.95, rate: 0.86 + Math.random() * 0.1 });
    // four wheels landing: clack-clack + thud
    noise(t, 0.03, { type: 'bandpass', f: 1500, q: 3, gain: 0.4 });
    noise(t + 0.028, 0.03, { type: 'bandpass', f: 1300, q: 3, gain: 0.32 });
    tone(t, 0.14, { f: 120, f2: 55, gain: 0.35 });
  },
  grab(t) {
    rec(t, 'cloth_1', { gain: 0.6, rate: 1.2 });
    noise(t, 0.06, { type: 'lowpass', f: 1100, gain: 0.35 });
    tone(t, 0.06, { f: 160, f2: 110, gain: 0.15 });
  },
  ads(t) {
    // cloth rustle + a small glass click as the rifle comes up
    noise(t, 0.09, { type: 'bandpass', f: 2200, f2: 1400, q: 0.9, gain: 0.05, attack: 0.015 });
    tone(t + 0.1, 0.03, { f: 3200, type: 'sine', gain: 0.02 });
  },
  scuff(t) {
    noise(t, 0.16, { type: 'bandpass', f: 1300, f2: 900, q: 1.2, gain: 0.12, attack: 0.02 });
    tone(t, 0.07, { f: 1900, f2: 2300, gain: 0.025, type: 'triangle' });
  },
  goal(t) {
    [0, 4, 7, 12].forEach((iv, k) => tone(t + k * 0.05, 0.5, { f: mtof(67 + iv), type: 'triangle', gain: 0.08 }));
    noise(t, 0.6, { type: 'highpass', f: 1800, gain: 0.14, attack: 0.05 });
  },
  kick(t, { p = 1 } = {}) { tone(t, 0.08, { f: 180 * p, f2: 90, gain: 0.2 }); noise(t, 0.05, { type: 'bandpass', f: 900 * p, q: 2, gain: 0.15 }); },
  bump(t) { tone(t, 0.05, { f: 260, f2: 180, gain: 0.07, type: 'triangle' }); },
  tick(t, { p = 1 } = {}) { tone(t, 0.06, { f: 900 * p, type: 'sine', gain: 0.06 }); },
  grindin(t) { rec(t, 'skateknock_2', { gain: 0.7, rate: 1.3 }); noise(t, 0.05, { type: 'highpass', f: 3500, gain: 0.3 }); [880, 1490, 2310].forEach((f, k) => tone(t, 0.35 - k * 0.07, { f: f * (0.97 + Math.random() * 0.06), type: 'triangle', gain: 0.05 / (k + 1) })); },
  flap(t, { v = 1 } = {}) { rec(t, 'cloth_3', { gain: 0.35 * v, rate: 1.5 + Math.random() * 0.3 }); },
  hurt(t) { noise(t, 0.12, { type: 'lowpass', f: 1400, f2: 300, gain: 0.7 }); tone(t, 0.22, { f: 130, f2: 48, gain: 0.7 }); tone(t, 0.5, { f: 3100, type: 'sine', gain: 0.018, attack: 0.05 }); },
  down(t) { tone(t, 1.1, { f: 90, f2: 30, gain: 0.8 }); noise(t, 0.9, { type: 'lowpass', f: 900, f2: 100, gain: 0.5 }); tone(t, 0.9, { f: 420, f2: 70, type: 'sawtooth', gain: 0.06 }); },
  spawn(t) { noise(t, 0.35, { type: 'bandpass', f: 500, f2: 2600, q: 1.5, gain: 0.14, attack: 0.12 }); tone(t + 0.12, 0.18, { f: 520, f2: 780, type: 'triangle', gain: 0.06 }); },
  shot_far(t, { v = 1, pan = 0, d = 10 } = {}) { const p = ctx.createStereoPanner(); p.pan.value = pan * 0.85; p.connect(sfxBus); const lag = Math.min(0.12, d / 340), q = t + lag; noise(q, 0.3, { type: 'lowpass', f: 5200 - Math.min(3600, d * 60), f2: 220, gain: 0.55 * v, q: 0.3, bus: p }); tone(q, 0.24, { f: 150, f2: 40, gain: 0.4 * v, bus: p }); noise(q, 0.2, { type: 'lowpass', f: 2000, f2: 400, gain: 0.5 * v, bus: hall }); setTimeout(() => p.disconnect(), 900); },
  whiz(t, { pan = 0 } = {}) { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(pan * 0.9, t); p.pan.linearRampToValueAtTime(-pan * 0.9, t + 0.16); p.connect(sfxBus); noise(t, 0.16, { type: 'bandpass', f: 4200, f2: 1500, q: 5, gain: 0.5, attack: 0.03, bus: p }); noise(t, 0.02, { type: 'highpass', f: 5000, gain: 0.35, bus: p }); setTimeout(() => p.disconnect(), 500); },
  bank(t, { k = 0 } = {}) { [0, 4, 7, 11, 14, 16, 19].slice(0, 2 + k).forEach((iv, i) => tone(t + i * 0.04, 0.35, { f: mtof(64 + iv), type: 'triangle', gain: 0.07 })); noise(t, 0.2, { type: 'highpass', f: 7000, gain: 0.04 }); },
  letter(t, { k = 1 } = {}) { const n = [0, 2, 4, 7, 9, 12][Math.min(5, k - 1)]; [0, 12].forEach((o, i) => tone(t + i * 0.07, 0.6, { f: mtof(67 + n + o), type: 'triangle', gain: 0.09 })); noise(t, 0.25, { type: 'highpass', f: 6500, gain: 0.06 }); },
  bail(t) { rec(t, 'skateknock_1', { gain: 1, rate: 0.7 }); noise(t, 0.35, { type: 'lowpass', f: 1200, f2: 200, gain: 0.55 }); tone(t, 0.2, { f: 120, f2: 45, gain: 0.5 }); rec(t + 0.09, 'cloth_3', { gain: 0.8, rate: 0.8 }); rec(t + 0.3, 'skateknock_2', { gain: 0.6, rate: 1.15 }); },
  place(t) { rec(t, 'skateknock_2', { gain: 0.6, rate: 1.1 }); tone(t, 0.08, { f: 170, f2: 90, gain: 0.25, type: 'triangle' }); },
  lift(t) { tone(t, 0.09, { f: 240, f2: 420, gain: 0.09, type: 'triangle' }); },
  // a shot played backwards: it swells, then it is gone
  unshot(t, { v = 1 } = {}) { noise(t, 0.34, { type: 'lowpass', f: 300, f2: 6000, gain: 0.4 * v, attack: 0.3 }); tone(t, 0.32, { f: 44, f2: 160, gain: 0.4 * v, attack: 0.28 }); },
  uncrack(t, { k = 0 } = {}) { for (let i = 0; i < 7; i++) tone(t + i * 0.026, 0.05, { f: 1800 + i * 330 + Math.random() * 200, type: 'triangle', gain: 0.03 + i * 0.006 }); rec(t + 0.2, 'camshutter_1', { gain: 0.8 }); [0, 7].forEach((iv, i) => tone(t + 0.2 + i * 0.05, 0.5, { f: mtof(62 + Math.min(12, k) + iv), type: 'triangle', gain: 0.08 })); },
  jam(t) { tone(t, 0.5, { f: 520, f2: 60, type: 'sawtooth', gain: 0.1 }); noise(t, 0.45, { type: 'bandpass', f: 2600, f2: 300, q: 1.5, gain: 0.35 }); },
  rewind(t) { noise(t, 0.8, { type: 'bandpass', f: 900, f2: 4200, q: 3, gain: 0.18, attack: 0.2 }); for (let i = 0; i < 12; i++) tone(t + i * 0.055, 0.04, { f: 700 + i * 90, type: 'square', gain: 0.016 }); },
};
