// ============================================================================
//  The main menu's own music (2026-12-14, the owner: the menu its own scene, its own song). An original piece, made here and
//  now: a fingerpicked steel-string guitar (Karplus-Strong plucks through a small wooden body), a slow loose 6/8, a warm
//  progression in D and a melody written for it, a soft second guitar and a hummed pad on every other pass, tape hiss, a
//  faint wobble, a small room. One pass is about 95 s; each pass picks its own picking patterns, ornaments and timing.
//  No samples, no files. Its own AudioContext, opened by the first key (title-done), let go when the game starts.
//  The level follows Sound and the Master and Music levels (read only: miko.sound is never written here).
// ============================================================================
const SR = 22050;/* (the plucks are made at half rate: warm, and half the memory) */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const BUF = new Map();/* midi → AudioBuffer (shared by the live and the offline contexts) */

/* a plucked string: a burst of soft noise (the pick position combed in) round a loop that loses its highs a little each pass */
function pluckBuf(m) {
  let b = BUF.get(m); if (b) return b;
  const f = mtof(m), dur = m < 52 ? 3.4 : m < 64 ? 2.8 : 2.2, n = Math.floor(SR * dur), out = new Float32Array(n);
  let P = SR / f - 0.5, N = Math.floor(P), fr = P - N; if (fr < 0.15) { N -= 1; fr += 1; }
  const c = (1 - fr) / (1 + fr), line = new Float32Array(N), pos = Math.max(1, Math.round(N * 0.18));
  let lp = 0, mean = 0; for (let i = 0; i < N; i++) { lp += 0.5 * ((Math.random() * 2 - 1) - lp); line[i] = lp; }
  for (let i = N - 1; i >= pos; i--) line[i] -= 0.9 * line[i - pos];/* (where the finger meets the string) */
  for (let i = 0; i < N; i++) mean += line[i]; mean /= N; for (let i = 0; i < N; i++) line[i] -= mean;
  const t60 = Math.max(1.1, Math.min(6, 5.2 * Math.sqrt(110 / f))), g = Math.pow(10, -3 / (f * t60));
  let k = 0, prev = 0, ax = 0, ay = 0, pk = 0;
  for (let i = 0; i < n; i++) { const x = line[k]; out[i] = x; const avg = 0.5 * (x + prev); prev = x; const y = c * avg + ax - c * ay; ax = avg; ay = y; line[k] = y * g; k = k + 1 === N ? 0 : k + 1; const a = Math.abs(x); if (a > pk) pk = a; }
  const nm = pk > 0 ? 0.6 / pk : 1, fo = Math.floor(SR * 0.25);
  for (let i = 0; i < n; i++) { let e = nm; if (i < 24) e *= i / 24; if (i > n - fo) e *= (n - i) / fo; out[i] *= e; }
  b = new AudioBuffer({ length: n, sampleRate: SR, numberOfChannels: 1 }); b.copyToChannel(out, 0); BUF.set(m, b); return b;
}

// ------------------------------------------------------------------ the song
/* voicings: b the bass, a the other bass, u three notes over them (low to high) */
const CH = {
  D9: { b: 50, a: 57, u: [62, 64, 66] }, Fm7: { b: 42, a: 49, u: [57, 64, 69] }, G7: { b: 43, a: 50, u: [59, 62, 66] }, Em9: { b: 40, a: 47, u: [55, 62, 66] },
  Bm7: { b: 47, a: 54, u: [57, 62, 64] }, As4: { b: 45, a: 52, u: [57, 62, 64] }, A: { b: 45, a: 52, u: [57, 61, 64] }, DF: { b: 42, a: 50, u: [57, 62, 66] },
  G9: { b: 43, a: 50, u: [59, 62, 69] }, Bm: { b: 47, a: 54, u: [59, 62, 66] }, Em7: { b: 40, a: 47, u: [55, 62, 67] }, A7s: { b: 45, a: 52, u: [55, 62, 64] },
};
/* the melody, per bar: [eighth, note] (D major, the notes to sing) */
const MA = [[[0, 69], [2, 74], [3, 76], [5, 74]], [[0, 73], [3, 69], [4, 71]], [[0, 71], [2, 74], [3, 78], [5, 76]], [[0, 74], [3, 71], [5, 69]],
  [[0, 66], [2, 69], [3, 74], [4, 73]], [[0, 69], [3, 73], [5, 71]], [[0, 71], [2, 69], [3, 67], [4, 66]], [[0, 64], [3, 69]]];
const MB = [[[0, 71], [3, 74]], [[0, 76], [4, 74]], [[0, 74], [2, 73], [3, 71]], [[0, 69], [3, 66]], [[0, 67], [3, 71], [5, 74]], [[0, 78], [3, 76]], [[0, 74], [3, 76], [4, 74]], [[0, 73]]];
const A_CH = ['D9', 'Fm7', 'G7', 'Em9', 'Bm7', 'Fm7', 'G7', ['As4', 'A']], B_CH = ['Em7', 'G9', 'Bm', 'DF', 'Em9', 'G7', 'A7s', 'A'];
/* the sections of one pass: [chords, melody, kind] */
const FORM = [
  { ch: ['D9', 'D9'], kind: 'intro' }, { ch: A_CH, kind: 'a1' }, { ch: A_CH, mel: MA, kind: 'a2' }, { ch: B_CH, mel: MB, kind: 'b' },
  { ch: A_CH, mel: MA, kind: 'a3' }, { ch: ['G7', 'Em9', 'D9', 'D9'], kind: 'tag' }];
/* picking patterns over six eighths: b bass, a other bass, 0 1 2 the upper notes, p a pinch (bass and top together) */
const PAT = [['b', '0', '1', 'a', '2', '1'], ['p', '0', '1', '0', '2', '1'], ['b', '1', '2', 'a', '1', '0'], ['b', '0', '2', 'a', '1', '2']];
const SPARSE = ['p', '', '1', '', '0', ''];
const SCALE = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81];
const EIGHTH = 0.4;/* (a bar 2.4 s; ~95 s a pass with the breaths) */

// ------------------------------------------------------------------ the graph
function graph(ctx) {
  const G = { ctx }, mk = (t, o) => Object.assign(ctx['create' + t](), o || {});
  G.out = ctx.createGain(); G.out.gain.value = 0;/* (the level: Sound × Master × Music × the fades) */
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.2;
  G.out.connect(lim); lim.connect(ctx.destination); G.lim = lim;
  G.mix = ctx.createGain(); G.mix.gain.value = 0.8;
  /* tape: a soft curve, a little top taken off */
  const sh = ctx.createWaveShaper(), cu = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512) - 1; cu[i] = Math.tanh(1.4 * x) / Math.tanh(1.4); } sh.curve = cu;
  const top = mk('BiquadFilter'); top.type = 'lowpass'; top.frequency.value = 7200; top.Q.value = 0.5;
  G.mix.connect(sh); sh.connect(top); top.connect(G.out);
  /* the wobble: the whole band through a short delay whose time drifts (wow and a touch of flutter) */
  const wob = ctx.createDelay(0.05); wob.delayTime.value = 0.012;
  [[0.13, 0.0009], [0.47, 0.00035], [5.8, 0.00004]].forEach(([f, d]) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = d; o.connect(g); g.connect(wob.delayTime); o.start(); (G.lfo = G.lfo || []).push(o); });
  wob.connect(G.mix);
  /* the guitar's body: a low wooden bump, an air hole, a dip in the boxy middle, the brightness eased */
  const pk = (f, q, gdb, type = 'peaking') => { const b = mk('BiquadFilter'); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gdb; return b; };
  const body = [pk(98, 1.4, 4), pk(210, 1.8, 3), pk(450, 1.0, -2.5), pk(2600, 0.9, 1.5), pk(5200, 0.7, -5, 'highshelf')];
  for (let i = 0; i < body.length - 1; i++) body[i].connect(body[i + 1]);
  G.gtr = body[0]; body[body.length - 1].connect(wob);
  /* the room: a small, soft one (a made-up response: decaying noise, darker as it goes) */
  const rv = ctx.createConvolver(), L = Math.floor(ctx.sampleRate * 1.6), ib = ctx.createBuffer(2, L, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ib.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const k = i / L, a = 0.06 + 0.5 * k; lp += a * ((Math.random() * 2 - 1) - lp); d[i] = (i < ctx.sampleRate * 0.008 ? 0 : lp) * Math.pow(1 - k, 3.2) * (1 - 0.7 * k); } }
  rv.buffer = ib; const rs = ctx.createGain(); rs.gain.value = 0.32; body[body.length - 1].connect(rs); rs.connect(rv); const rg = ctx.createGain(); rg.gain.value = 0.9; rv.connect(rg); rg.connect(G.mix);
  /* the pad's own way in (no body: it's a voice) */
  G.hum = ctx.createGain(); G.hum.gain.value = 1; const hf = mk('BiquadFilter'); hf.type = 'lowpass'; hf.frequency.value = 900; hf.Q.value = 0.4; G.hum.connect(hf); hf.connect(wob); hf.connect(rs);
  /* hiss: soft noise, very low, under everything (it doesn't wobble) */
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true; const hp = mk('BiquadFilter'); hp.type = 'bandpass'; hp.frequency.value = 5200; hp.Q.value = 0.35; const ng = ctx.createGain(); ng.gain.value = 0.0065;
  ns.connect(hp); hp.connect(ng); ng.connect(G.out); ns.start(); G.hiss = ns;
  G.pass = 0; G.sec = 0; G.bar = 0; G.t = ctx.currentTime + 0.3; G.seed = Math.random;
  return G;
}

/* one note on the guitar */
function pluck(G, t, m, vel, pan, cut, ring) {
  const ctx = G.ctx, s = ctx.createBufferSource(); s.buffer = pluckBuf(m); s.detune.value = (G.seed() - 0.5) * 6;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400 + 5200 * vel * vel; f.Q.value = 0.3;
  const g = ctx.createGain(); g.gain.value = vel * 0.55; const p = ctx.createStereoPanner(); p.pan.value = pan;
  s.connect(f); f.connect(g); g.connect(p); p.connect(G.gtr);
  if (ring) { g.gain.setValueAtTime(vel * 0.55, ring); g.gain.setTargetAtTime(0, ring, 0.22); }/* (the hand moves on: the old chord let go, still ringing a moment) */
  s.start(Math.max(0, t)); s.stop(t + s.buffer.duration + 0.05);
}
/* one hummed chord (sines and a soft triangle, slow in and out, a slow vibrato) */
function hum(G, t, dur, notes) {
  const ctx = G.ctx;
  notes.forEach((m, i) => {
    const o = ctx.createOscillator(); o.type = i === 0 ? 'triangle' : 'sine'; o.frequency.value = mtof(m - (i === 0 ? 12 : 0));
    const v = ctx.createOscillator(); v.frequency.value = 4.2 + i * 0.6; const vg = ctx.createGain(); vg.gain.value = 3; v.connect(vg); vg.connect(o.detune);
    const g = ctx.createGain(), lv = 0.05 / (1 + i * 0.4); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 1.4); g.gain.setValueAtTime(lv, t + dur - 0.2); g.gain.linearRampToValueAtTime(0, t + dur + 1.4);
    const p = ctx.createStereoPanner(); p.pan.value = (i - 1) * 0.35; o.connect(g); g.connect(p); p.connect(G.hum);
    o.start(t); v.start(t); o.stop(t + dur + 1.6); v.stop(t + dur + 1.6);
  });
}

/* one bar: the picking, the melody over it, the second guitar and the hum when it's their pass */
function bar(G, t, sec, i, pat, len) {
  const r = G.seed, S = FORM[sec], name = S.ch[i], halves = Array.isArray(name) ? name : [name], odd = G.pass % 2 === 1, e = len / 6;
  const mel = S.mel ? S.mel[i] : null, melAt = new Set(mel ? mel.map(n => n[0]) : []), end = t + len;
  const j = () => (r() - 0.5) * 0.024;
  for (let k = 0; k < 6; k++) {
    const c = CH[halves[k < 3 || halves.length === 1 ? 0 : 1]], tok = (S.kind === 'intro' || S.kind === 'tag') ? SPARSE[k] : pat[k], tk = t + k * e + j();
    const ringTo = end + e * 0.6;
    if (tok === 'b' || tok === 'p') pluck(G, tk - 0.008, c.b, 0.78 + r() * 0.1, -0.12, 0, ringTo + e);
    if (tok === 'a') pluck(G, tk, c.a, 0.6 + r() * 0.1, -0.1, 0, ringTo);
    if (tok === 'p' && !melAt.has(k)) pluck(G, tk + 0.014, c.u[2], 0.55 + r() * 0.1, 0.1, 0, ringTo);
    if (/^[012]$/.test(tok) && !melAt.has(k)) pluck(G, tk, c.u[+tok], 0.38 + r() * 0.16, -0.05 + 0.08 * +tok, 0, ringTo);
    if (odd && (S.kind === 'a2' || S.kind === 'b' || S.kind === 'a3') && k % 2 === 1) pluck(G, tk + 0.03, c.u[(k >> 1) % 3] + 12, 0.24 + r() * 0.08, 0.45, 0, ringTo);/* (the second guitar, high and to the right) */
  }
  if (mel) for (const [at, m0] of mel) {
    let m = m0; const q = r();
    if (S.kind === 'a3' && q < 0.22) { const si = SCALE.indexOf(m); if (si > 0 && si < SCALE.length - 1) m = SCALE[si + (r() < 0.5 ? -1 : 1)]; }/* (the last time round it wanders a little) */
    if (S.kind === 'a2' && G.pass > 0 && q > 0.9) continue;/* (a breath left out now and then) */
    const tm = t + at * e + j() + 0.006, v = 0.82 + r() * 0.12;
    if (r() < 0.18 && SCALE.includes(m - 2)) { pluck(G, tm - 0.07, m - 2, v * 0.7, 0.04, 0, tm + 0.02); pluck(G, tm, m, v * 0.75, 0.04, 0, end + e * 2); }/* (a hammer-on: the note below, then the note) */
    else pluck(G, tm, m, v, 0.04, 0, end + e * 2.5);
  }
  if (odd && (S.kind === 'b' || S.kind === 'a3')) hum(G, t, len, CH[halves[0]].u);
}

/* schedule bars until `until` (context time) */
function feed(G, until) {
  while (G.t < until) {
    const S = FORM[G.sec], n = S.ch.length;
    if (G.bar === 0) G.pat = PAT[Math.floor(G.seed() * PAT.length)];
    const phraseEnd = (G.bar % 4 === 3) || G.bar === n - 1, last = G.sec === FORM.length - 1 && G.bar === n - 1;
    const len = 6 * EIGHTH * G.tempo * (1 + (phraseEnd ? 0.07 : 0) + (last ? 0.35 : 0) + (G.seed() - 0.5) * 0.03);/* (loose: a breath at each phrase's end, a long one at the end of the pass) */
    bar(G, G.t, G.sec, G.bar, G.pat, len); G.t += len;
    if (++G.bar >= n) { G.bar = 0; if (++G.sec >= FORM.length) { G.sec = 0; G.pass++; G.tempo = 0.97 + G.seed() * 0.06; } }
  }
}

// ------------------------------------------------------------------ live
const MM = { G: null, iv: 0, lvl: -1, want: 0, mod: null, stopT: 0 };
const lvlOf = v => Math.pow(Math.max(0, Math.min(100, v)) / 100, 2);/* (the game's own slider curve, audio.js) */
function level() {
  const A = MM.mod, playing = document.body.classList.contains('playing'), im = document.getElementById('introMusic');
  let on; if (playing && A) on = !!A.AU.on; else if (im && !playing) on = !im.muted; else { try { on = localStorage.getItem('miko.sound') !== '0'; } catch (e) { on = true; } }
  let mix = { master: 100, music: 100 }; if (A) mix = A.MIX; else { try { Object.assign(mix, JSON.parse(localStorage.getItem('miko.mix') || '{}')); } catch (e) {} }
  return on ? 0.9 * lvlOf(mix.master) * lvlOf(mix.music) : 0;
}
function poll() {
  const G = MM.G; if (!G) return; const c = G.ctx; if (c.state === 'suspended' && !MM.stopT) c.resume().catch(() => {});
  feed(G, c.currentTime + 1.6);
  const v = MM.want * level(); if (Math.abs(v - MM.lvl) > 1e-4) { MM.lvl = v; const t = c.currentTime; G.out.gain.cancelScheduledValues(t); G.out.gain.setTargetAtTime(v, t, MM.firstIn ? 1.4 : 0.12); MM.firstIn = false; }
}
/* start (or bring back) the song: called on the first key, and when the menu opens from inside the game */
export function startMenuMusic() {
  if (MM.G && !MM.stopT) return MM.G;
  if (MM.G) hardStop();
  let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); } catch (e) { return null; }
  const G = MM.G = graph(ctx); G.tempo = 0.98 + Math.random() * 0.04; MM.want = 1; MM.lvl = -1; MM.firstIn = true; MM.stopT = 0;
  if (!MM.mod) import('./audio.js').then(m => { MM.mod = m; }).catch(() => {});/* (the game's levels, live; till then they're read from storage) */
  poll(); MM.iv = setInterval(poll, 250);
  return G;
}
/* fade out (the game is starting, or the menu closing) and let it all go */
export function stopMenuMusic(sec = 2.4) {
  const G = MM.G; if (!G || MM.stopT) return; MM.stopT = performance.now(); MM.want = 0;
  const c = G.ctx, t = c.currentTime; G.out.gain.cancelScheduledValues(t); G.out.gain.setValueAtTime(Math.max(0, MM.lvl), t); G.out.gain.linearRampToValueAtTime(0, t + sec);
  setTimeout(() => { if (MM.G === G && MM.stopT) hardStop(); }, sec * 1000 + 300);
}
function hardStop() { const G = MM.G; MM.G = null; clearInterval(MM.iv); MM.iv = 0; MM.stopT = 0; if (G) { try { G.ctx.close(); } catch (e) {} } BUF.clear(); }
export const menuMusicOn = () => !!MM.G && !MM.stopT;
/* for tests: what is playing, and where the gains sit */
export function menuMusicState() { const G = MM.G; if (!G) return null; return { state: G.ctx.state, time: G.ctx.currentTime, out: G.out.gain.value, want: MM.want, level: level(), target: MM.lvl, pass: G.pass, section: FORM[G.sec].kind, bar: G.bar, scheduledTo: G.t, buffers: BUF.size }; }

/* render the opening seconds offline (no sound) and measure them: { peak, rms, dbPeak, dbRms, clipped, seconds } */
export async function renderMenuMusic(sec = 8, from = 0, keep = false) {
  const sr = 44100, ctx = new OfflineAudioContext(2, Math.floor(sr * (sec + from)), sr), G = graph(ctx); G.tempo = 1; G.t = 0.05;
  G.out.gain.value = 0.9;/* (full level: Sound on, Master and Music at 100) */
  feed(G, sec + from); const buf = await ctx.startRendering(); let pk = 0, ss = 0, n = 0, clip = 0;
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = Math.floor(from * sr); i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; if (a >= 0.999) clip++; ss += d[i] * d[i]; n++; } }
  const rms = Math.sqrt(ss / Math.max(1, n)), db = x => Math.round(200 * Math.log10(Math.max(1e-9, x))) / 10;
  return { buffer: keep ? buf : undefined, seconds: sec, from, peak: +pk.toFixed(4), rms: +rms.toFixed(4), dbPeak: db(pk), dbRms: db(rms), clipped: clip, pass: G.pass, section: FORM[G.sec].kind, bars: G.bar };
}
/* the length of one pass at the base tempo (s) */
export function passLength() { let s = 0; FORM.forEach((S, si) => S.ch.forEach((_, b) => { const pe = b % 4 === 3 || b === S.ch.length - 1, last = si === FORM.length - 1 && b === S.ch.length - 1; s += 6 * EIGHTH * (1 + (pe ? 0.07 : 0) + (last ? 0.35 : 0)); })); return s; }
