// Every sound. The effects are recordings, cut and layered by sfx/make_real.py into one file, sfx/real.bin (sfx/CREDITS.md says whose). Music is one track at a time from music/,
// and songs you drop in music/own/ play in the menus: they fade in, and go on from where you left them. The sessions' track has three spare players who join as you find hidden tapes.
import { settings } from './settings.js';

const TRACKS = { menu: { bpm: 88, bars: 44 }, yard: { bpm: 92, bars: 40, layers: 3 }, snipers: { bpm: 84, bars: 36 }, skate: { bpm: 96, bars: 48 } };
// what each part of the game plays, how loud, and how much of the top is let through
const MODES = { lobby: ['menu', 1, 20000], edit: ['menu', 0.55, 1500], game: ['yard', 0.6, 20000], match: ['snipers', 0.55, 20000], skate: ['skate', 0.8, 20000], killcam: [null, 0.5, 620], pause: [null, 0.45, 620], hush: [null, 0, 200] };
const PAD = 0.25; // each file carries a little of its own end before the start, and of its start after the end

let ctx = null, place = null, air = null, airOut = null, band = null; // the air of a night map (nights.js): started with the match, let go in the menus
let master, musicBus, musicLow, sfxBus;
let layers = 0;
const musicLevel = () => settings.music / 62, sfxLevel = () => 0.9 * settings.sound / 80;
let muted = false;
let mode = 'lobby', playing = null, want = null, ownList = null, ownEl = null, ownG = null, ownI = 0, ownOn = false, ownBad = 0, ownOff = 0, ownT = 0;
const SONG = 'limitless.killcam.song', SKIP = 20; // the first quiet bars of a long song are not a menu: start just before the drums
const real = {}, takes = {}, lastTake = {}; // the recordings, once they are in, and how many takes there are of each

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

  for (const n of ['m_move', 'm_ok', 'm_back', 'm_no', 'm_slide', 'm_count', 'm_go', 'm_strip', 'm_rank', 'skateroll_1', 'cloth_3', 'step_stone_1', 'step_stone_2', 'step_stone_3', 'step_stone_4', 'bones_1', 'bones_2', 'bones_3']) load(`sfx/${n}.m4a`).then((b) => { real[n] = tight(b, ctx); }).catch(() => {});
  unpack(); load('sfx/own/rifle.m4a').then((b) => { real.rifle = b; }).catch(() => {}); // only on your own machine
  ownFind();
}

// a recording that opens with near silence starts where it can be heard (2026-12-28, every file measured), with a soft 5 ms
const tight = (b, c) => { if (b.duration > 8) return b; const n = b.numberOfChannels, D = [], L = b.length, R = b.sampleRate; let pk = 0, at = 0; for (let q = 0; q < n; q++) { const d = b.getChannelData(q); D.push(d); for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(d[i])); } while (at < L && !D.some((d) => Math.abs(d[at]) > pk * 0.02)) at++; const k = 0.005 * R | 0, s = at - k; if (s < 0.035 * R || s > L * 0.7) return b; const o = c.createBuffer(n, L - s, R); for (let q = 0; q < n; q++) { const d = o.getChannelData(q); d.set(D[q].subarray(s)); for (let i = 0; i < k; i++) d[i] *= i / k; } return o; };
async function unpack() {
  try {
    const b = await (await fetch('sfx/real.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let at = 4 + n;
    for (const [k, l] of list) { const s = k.replace(/_\d+$/, ''); takes[s] = (takes[s] || 0) + 1; ctx.decodeAudioData(b.slice(at, at + l)).then((q) => { real[k] = q; }, () => {}); at += l; }
  } catch { /* quiet, then */ }
}

// ---- music ---------------------------------------------------------------
const load = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b));
function stopTrack(p) { const t = ctx.currentTime; p.g.gain.setTargetAtTime(0, t, 0.22); for (const s of p.src) s.stop(t + 1.4); }
async function startTrack(id) {
  if (want === id) return; want = id; const T = TRACKS[id];
  try {
    const bufs = await Promise.all([id, ...Array.from({ length: T.layers || 0 }, (_, i) => `${id}_${i + 1}`)].map((n) => load(`music/${n}.m4a`)));
    if (want !== id) return; if (playing) stopTrack(playing);
    const g = ctx.createGain(), t0 = ctx.currentTime + 0.08; g.gain.value = 1; g.connect(musicBus); const src = [], lay = [];
    bufs.forEach((b, i) => { const s = ctx.createBufferSource(), v = ctx.createGain(), len = (i ? 8 : T.bars) * 240 / T.bpm; s.buffer = b; s.loop = true; const a = PAD; s.loopStart = a; s.loopEnd = Math.min(b.duration, a + len); v.gain.value = i && i > layers ? 0 : 1; s.connect(v).connect(g); s.start(t0, s.loopStart); src.push(s); if (i) lay.push(v); });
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

// a recording, with its own pitch and level
function rec(t, name, { gain = 0.5, rate = 1, bus = sfxBus, dur = 0 } = {}) { const b = real[name]; if (!b) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(bus); s.start(t); if (dur) { g.gain.setTargetAtTime(0, t + dur, 0.03); s.stop(t + dur + 0.2); } return true; }

// one take of a sound, never the same one twice in a row, and never quite the same pitch
function take(t, stem, { gain = 1, rate = 1, vary = 0.05, bus, dur } = {}) { const n = takes[stem] || 0; if (!n) return false; let i = Math.floor(Math.random() * n); if (n > 1 && i === lastTake[stem]) i = (i + 1) % n; lastTake[stem] = i; return rec(t, `${stem}_${i + 1}`, { gain, rate: rate * (1 + (Math.random() - 0.5) * 2 * vary), bus, dur }); }
// a note: a soft piano with a music box in it, from the nearest key that was recorded
function sing(t, m, gain = 0.5, dur = 0) { const q = [48, 60, 72, 84].reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); rec(t, `n_${q}`, { gain, rate: Math.pow(2, (m - q) / 12), dur }); }
const tune = (t, base, list, gap, gain, dur) => list.forEach((iv, i) => sing(t + i * gap, base + iv, gain, dur));

// ---- the board on the ground, and the board on a rail ----------------------
let roll = null, rail = null;
function loop(buf, type, f, q) { const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = 0.06; src.loopEnd = buf.duration - 0.06; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; src.connect(fl).connect(g).connect(sfxBus); src.start(); return { fl, g, src }; }
function ensureRoll() { if (roll || !ctx || !real.skateroll_1) return; roll = { top: loop(real.skateroll_1, 'lowpass', 1400, 0.5), body: loop(real.skateroll_1, 'lowpass', 190, 0.7) }; }
function ensureRail() { if (rail || !ctx || !real.s_rail_1 || !real.s_stone_1) return; rail = { scrape: loop(real.s_rail_1, 'highpass', 500, 0.4), ring: loop(real.s_rail_1, 'bandpass', 1180, 14), low: loop(real.s_stone_1, 'lowpass', 3200, 0.5) }; }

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
  get ready() { return !!ctx; }, get names() { return Object.keys(SFX); }, get stems() { return { ...takes }; }, has: (n) => !!real[n], // for the checks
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
    if (!ctx || (!rail && !level)) return; ensureRail(); if (!rail) return; const t = ctx.currentTime, l = muted ? 0 : Math.max(0, Math.min(1.2, level)), w = l ? 0.95 + Math.random() * 0.1 : 1;
    rail.scrape.g.gain.setTargetAtTime(l * (stone ? 0 : 1.1), t, 0.03); rail.ring.g.gain.setTargetAtTime(l * (stone ? 0 : 3), t, 0.03); rail.low.g.gain.setTargetAtTime(l * (stone ? 1.8 : 0.3), t, 0.03);
    for (const q of [rail.scrape, rail.ring, rail.low]) q.src.playbackRate.setTargetAtTime((0.75 + l * 0.35) * w, t, 0.06);
  },
  // level 0..1 (board speed); 0 silences the roll
  roll(level) {
    if (!ctx || (!roll && !level)) return; ensureRoll(); if (!roll) return; const t = ctx.currentTime, l = muted ? 0 : Math.max(0, Math.min(1.3, level));
    roll.top.g.gain.setTargetAtTime(l * 0.5, t, 0.06); roll.top.fl.frequency.setTargetAtTime(900 + l * 1700, t, 0.1); roll.body.g.gain.setTargetAtTime(l * 0.9, t, 0.06);
    for (const q of [roll.top, roll.body]) q.src.playbackRate.setTargetAtTime(0.78 + l * 0.5, t, 0.1);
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
  ui(t) { take(t, 'u_tap', { gain: 0.8, rate: 1.3 }); }, click(t) { take(t, 'u_tap'); }, vote(t) { take(t, 'u_put'); take(t + 0.07, 'u_tap'); },
  tick(t, { p = 1 } = {}) { take(t, 'u_tap', { rate: p, vary: 0.02 }); }, place(t) { take(t, 'u_put'); }, lift(t) { take(t, 'u_up'); }, bump(t) { take(t, 'u_put', { gain: 0.8, rate: 0.8 }); },
  // ---- rifles
  sniper(t) { if (!rec(t, 'rifle', { gain: 0.62, rate: 0.985 + Math.random() * 0.03 })) take(t, 'g_sniper', { vary: 0.02 }); }, // your own recording first, when it is there
  paper(t) { take(t, 'g_paper'); }, echo(t) { take(t, 'g_echo', { vary: 0.02 }); }, hush(t) { take(t, 'g_hush'); }, needle(t) { take(t, 'g_needle'); }, dart(t) { take(t, 'g_dart'); },
  shot_far(t, { v = 1, pan = 0, d = 10 } = {}) { const p = ctx.createStereoPanner(), f = ctx.createBiquadFilter(); p.pan.value = pan * 0.85; f.type = 'lowpass'; f.frequency.value = Math.max(1100, 6500 - d * 80); f.connect(p).connect(sfxBus); take(t + Math.min(0.12, d / 340), 'g_far', { gain: 0.8 * v, bus: f }); setTimeout(() => p.disconnect(), 2400); },
  whiz(t, { pan = 0 } = {}) { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(pan * 0.9, t); p.pan.linearRampToValueAtTime(-pan * 0.9, t + 0.2); p.connect(sfxBus); take(t, 'p_whiz', { bus: p }); setTimeout(() => p.disconnect(), 700); },
  // ---- hands
  empty(t) { take(t, 'w_empty'); }, bolt(t) { take(t + 0.2, 'w_bolt', { gain: 0.8 }); }, reload(t) { take(t + 0.1, 'w_out'); take(t + 0.6, 'w_in'); take(t + 0.96, 'w_bolt', { rate: 1.1 }); }, drum(t) { take(t, 'w_drum', { vary: 0.02 }); },
  swap(t) { take(t, 'w_swap'); }, ads(t) { take(t, 'w_ads'); }, flourish(t) { take(t, 'w_flourish'); }, throw(t) { take(t, 'k_throw'); }, knife(t) { take(t, 'k_swap'); },
  blade(t, { d = 1.1 } = {}) { take(t, 'w_swap', { gain: 0.5 }); for (let i = 0; i < 6; i++) take(t + d * (0.14 + 0.1 * i), 'k_turn', { gain: 0.55 + 0.45 * Math.sin(i / 5 * Math.PI) }); take(t + d * 0.8, 'k_catch'); }, // steel turning over in the air, then the catch
  // ---- what a bullet meets
  gong(t) { take(t, 'i_gong'); }, clank(t) { take(t, 'i_clank'); }, board_hit(t) { take(t, 'i_wood'); }, stick(t) { take(t, 'i_wood', { gain: 0.6, rate: 1.2 }); }, ping(t) { take(t, 'i_ping'); }, ricochet(t) { take(t, 'i_ric'); },
  hit(t) { take(t, 'h_hit'); }, kill(t, { streak = 1 } = {}) { take(t, 'h_kill'); tune(t, 72 + Math.min(streak, 5) * 2, [0, 4, 7], 0.04, 0.3, 0.5); },
  bones(t, { pan = 0, far = 0 } = {}) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); p.connect(sfxBus); rec(t + 0.12, `bones_${1 + Math.floor(Math.random() * 3)}`, { gain: 0.75 / (1 + far * 0.09), rate: 0.92 + Math.random() * 0.16, bus: p }); setTimeout(() => p.disconnect(), 3000); }, // a skeleton comes down (dice on a table, slowed)
  // ---- legs
  step(t) { rec(t, `step_stone_${1 + (Math.random() * 4 | 0)}`, { gain: 0.34, rate: 0.95 + Math.random() * 0.12 }); }, jump(t) { take(t, 'p_jump'); }, double(t) { take(t, 'p_double'); }, land(t) { take(t, 'p_land'); },
  hurt(t) { take(t, 'p_hurt', { gain: 0.7 }); }, down(t) { take(t, 'p_down', { gain: 0.8 }); }, spawn(t) { take(t, 'p_spawn'); },
  // ---- the board
  board(t) { take(t, 's_board'); }, launch(t) { take(t, 's_launch'); }, seam(t, { v = 1 } = {}) { take(t, 's_seam', { gain: v }); }, pop(t) { take(t, 's_pop'); }, flip(t) { take(t, 's_flip'); }, catch(t) { take(t, 's_catch'); }, grab(t) { take(t, 's_grab'); },
  scuff(t) { take(t, 's_scuff'); }, grindin(t) { take(t, 's_in'); }, bail(t) { take(t, 's_bail'); }, flap(t, { v = 1 } = {}) { rec(t, 'cloth_3', { gain: 0.35 * v, rate: 1.5 + Math.random() * 0.3 }); },
  // ---- the camera and the tape
  exposed(t) { take(t, 'v_shutter'); }, killcam(t) { take(t, 'v_killcam', { vary: 0.01 }); }, rewind(t) { take(t, 'v_rewind', { vary: 0.01 }); }, tape(t) { take(t, 'v_tape'); }, whoosh(t) { take(t, 'v_whoosh', { vary: 0.02 }); },
  // ---- big ones
  boom(t) { take(t, 'b_boom'); }, roar(t) { take(t, 'b_roar'); }, fall(t) { take(t, 'b_fall', { vary: 0 }); }, wave(t) { take(t, 'b_wave', { vary: 0 }); }, thump(t) { take(t, 'b_drop'); }, plane(t) { take(t, 'b_plane', { vary: 0.02 }); }, flock(t) { take(t, 'b_flock'); },
  whistle(t) { take(t, 'b_whistle'); }, bark(t) { take(t, 'b_bark'); take(t + 0.24, 'b_bark'); }, split(t) { take(t, 'b_split'); tune(t, 69, [0, 7], 0.05, 0.35); },
  nuke(t) { // the hit, then the ear that rings while everything under it goes soft
    take(t, 'b_nuke', { vary: 0 });
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = 5200; o2.frequency.value = 5236; v.gain.setValueAtTime(0.0001, t + 0.7); v.gain.linearRampToValueAtTime(0.03, t + 2.4); v.gain.setValueAtTime(0.03, t + 4.6); v.gain.exponentialRampToValueAtTime(0.0001, t + 8.4); o.connect(v); o2.connect(v); v.connect(sfxBus); for (const q of [o, o2]) { q.start(t + 0.7); q.stop(t + 8.5); } },
  // ---- the ones with a tune in them
  trick(t, { k = 0 } = {}) { tune(t, 72, [0, 2, 4, 7, 9, 12, 14, 16].slice(0, 4 + k), 0.045, 0.32); take(t, 'b_shimmer', { gain: 0.5 }); },
  bank(t, { k = 0 } = {}) { tune(t, 64, [0, 4, 7, 11, 14, 16, 19].slice(0, 2 + k), 0.04, 0.38); }, letter(t, { k = 1 } = {}) { tune(t, 67 + [0, 2, 4, 7, 9, 12][Math.min(5, k - 1)], [0, 12], 0.07, 0.45); },
  star(t, { k = 0 } = {}) { tune(t, 67 + k * 4, [0, 7, 12], 0.05, 0.4); take(t, 'b_shimmer', { gain: 0.45 }); }, done(t) { tune(t, 60, [0, 5, 9, 12, 17], 0.08, 0.5); }, fail(t) { tune(t, 57, [7, 3, 0, -5], 0.13, 0.5); },
  parade(t) { tune(t, 60, [0, 4, 7, 12, 7, 12, 16], 0.09, 0.4); take(t, 'b_cheer'); }, stinger(t) { tune(t, 62, [0, 3, 7, 10, 14], 0.06, 0.45); }, earned(t, { k = 0 } = {}) { tune(t, 62 + k * 3, [0, 7, 12, 16], 0.055, 0.45); },
  nukeready(t) { tune(t, 50, [0, 3, 7, 12, 15, 19], 0.09, 0.6); take(t, 'b_roar', { gain: 0.6 }); }, sweep(t) { take(t, 'b_uav', { vary: 0 }); tune(t + 0.5, 79, [0, 5], 0.12, 0.3); }, tag(t) { tune(t, 81, [0, 7], 0.06, 0.28, 0.2); }, blip(t) { sing(t, 86, 0.12, 0.12); },
  warn(t) { tune(t, 56, [0, -1], 0.2, 0.55, 0.3); }, watch(t) { sing(t, 87, 0.16, 0.12); }, fuse(t) { tune(t, 64, [0, -7], 0.12, 0.45, 0.3); },
  unbox(t) { take(t, 'b_box'); tune(t + 0.1, 65, [0, 4, 7, 11, 14, 19], 0.05, 0.4); }, aura(t) { tune(t, 57, [0, 7, 12, 16, 19, 24], 0.04, 0.42); take(t, 'b_shimmer'); take(t, 'w_bolt', { gain: 0.6 }); },
  ult(t) { take(t, 'b_drop', { rate: 0.8 }); for (const [o, n] of [[0, 45], [0.55, 52], [1.4, 57]]) for (const iv of [0, 7, 12]) sing(t + o, n + iv, 0.5); take(t + 0.55, 'b_drop', { gain: 0.8 }); take(t + 1.0, 'v_whoosh'); take(t + 1.4, 'b_boom', { gain: 0.5 }); },
};
