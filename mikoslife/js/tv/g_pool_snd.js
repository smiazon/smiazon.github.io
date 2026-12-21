// ============================================================================
//  The Deep End's sound (g_pool.js): its own WebAudio graph on the console's output (K.sfx.raw(): nothing when the sound is off).
//  A limiter with make-up gain (this game is loud), a hall reverb (a generated 4 s impulse) and held layers moved every frame:
//  a sub drone, a tension cluster that opens and swells as it comes, a ringing in the ears, the room's air. Over them, one-shots
//  panned to where it is: wet bone-cracking steps, distorted breathing with a rattle, whimpers ring-modulated so they sound wrong,
//  howls far off in the reverb, the stinger when it sees you, the light-out clunk, a whisper, the heartbeat, and the jump scare
//  (stacked, clipped screeches over a sub hit, twice). poolSound(K) → { frame(dt, o), step, breath, whimper, howl, sting, scare,
//  clunk, whisper, heart, splash, snarl, silence(on), stop }.
//  (2026-12-21) Real recordings through the same graph once they're decoded (K.sfx.buf; BigSoundBank CC0, Commons public domain, the Fanal's own: audio/tv/CREDITS.md):
//  bone cracks and wet steps, grunts pitched down, two small dogs' snarl pitched down, a dog's cry ring-modulated, a wolf far off, the silo's stinger,
//  a screech over a far explosion, TV static, a breaker, the silo's whispers and heartbeat; the sub and the air are a subway underpass and a ventilation
//  shaft, looped. The made voices play while they load. The tension cluster and the ringing in the ears stay made (no recording does them better).
// ============================================================================
export function poolSound(K) { let A = null; const DUCK = { k: 1 };
  function curve(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; }
  function impulse(a, dur, dec) { const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(2, n, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, dec) * (i < a.sampleRate * .08 && Math.random() < .02 ? 3 : 1); } } return b; }
  function kill() { if (!A) return; try { clearInterval(A.dog); A.post.gain.value = 0; A.post.disconnect(); for (const s of A.src) s.stop(); } catch (e) { /* gone */ } A = null; }
  function build(r) { kill();
    const a = r.a, G = v => { const g = a.createGain(); g.gain.value = v; return g; }; A = { a, dest: r.dest, nz: r.noise, src: [] };
    A.master = G(1); A.comp = a.createDynamicsCompressor(); A.comp.threshold.value = -9; A.comp.knee.value = 4; A.comp.ratio.value = 12; A.comp.attack.value = .002; A.comp.release.value = .25;
    A.post = G(1.5); A.master.connect(A.comp); A.comp.connect(A.post); A.post.connect(r.dest);
    A.verb = a.createConvolver(); A.verb.buffer = impulse(a, 4, 2.6); A.send = G(1); A.send.connect(A.verb); const vo = G(.9); A.verb.connect(vo); vo.connect(A.master);
    A.dist = { soft: curve(8), hard: curve(60), crush: curve(400) };
    // the held layers
    const osc = (type, f, dst, det = 0) => { const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(dst); o.start(); A.src.push(o); return o; };
    A.sub = G(0); A.sub.connect(A.master); A.subS = G(1); A.subS.connect(A.sub); A.subO = [osc('sine', 31, A.subS), osc('sine', 46.2, A.subS), osc('sine', 33.1, A.subS)];
    A.tf = a.createBiquadFilter(); A.tf.type = 'lowpass'; A.tf.frequency.value = 150; A.tf.Q.value = 6; A.ten = G(0); A.tf.connect(A.ten); A.ten.connect(A.master); A.ten.connect(A.send);
    for (const [f, d] of [[55, -8], [58.3, 6], [82.4, -3], [110, 9], [116.5, -12]]) osc('sawtooth', f, A.tf, d);
    A.ring = G(0); A.ring.connect(A.master); A.ring.connect(A.send); osc('sine', 2637, A.ring); osc('sine', 2702, A.ring);
    A.air = G(0); const n = a.createBufferSource(); n.buffer = r.noise; n.loop = true; const af = a.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 380; A.airS = G(1); n.connect(af); af.connect(A.airS); A.airS.connect(A.air); A.air.connect(A.master); A.air.connect(A.send); n.start(); A.src.push(n); A.airO = [n];
    A.beds = [];
    // a watchdog: the held layers go quiet if the game stops calling frame() (paused, left)
    A.last = performance.now(); A.dog = setInterval(() => { if (A && performance.now() - A.last > 400) try { A.post.gain.setTargetAtTime(0, A.a.currentTime, .05); } catch (e) { /* gone */ } }, 250); }
  const live = () => { const r = K.sfx.raw && K.sfx.raw(); if (!r || !r.dest) { if (A) try { A.post.gain.value = 0; } catch (e) { /* gone */ } return null; }
    if (!A || A.a !== r.a || A.dest !== r.dest) { try { build(r); } catch (e) { A = null; return null; } } return A; };
  const T = (p, v, k = .08) => { try { p.setTargetAtTime(v, A.a.currentTime, k); } catch (e) { /* none */ } };
  // a voice: a source through filters (and a shaper) into an envelope, panned, dry and into the hall
  function voice(src, o, t0, dur, peak, atk = .01) { const a = A.a; let n = src; for (const f of o.f || []) { const b = a.createBiquadFilter(); b.type = f[0]; b.frequency.setValueAtTime(f[1], t0); if (f[2]) b.frequency.exponentialRampToValueAtTime(f[2], t0 + dur); b.Q.value = f[3] ?? .8; n.connect(b); n = b; }
    if (o.sh) { const w = a.createWaveShaper(); w.curve = A.dist[o.sh]; w.oversample = '2x'; n.connect(w); n = w; }
    const g = a.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t0 + atk); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); n.connect(g); let out = g;
    if (o.pan) { try { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p; } catch (e) { /* none */ } }
    out.connect(A.master); if (o.wet) { const s = a.createGain(); s.gain.value = o.wet; out.connect(s); s.connect(A.send); } return g; }
  const noiseV = (t0, dur, o, peak, atk) => { const s = A.a.createBufferSource(); s.buffer = A.nz; s.loop = true; voice(s, o, t0, dur, peak, atk); s.start(t0, Math.random()); s.stop(t0 + dur + .05); return s; };
  const oscV = (type, f, f2, t0, dur, o, peak, atk) => { const s = A.a.createOscillator(); s.type = type; s.frequency.setValueAtTime(f, t0); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t0 + dur); voice(s, o, t0, dur, peak, atk); s.start(t0); s.stop(t0 + dur + .05); return s; };
  const now = (at = 0) => A.a.currentTime + .01 + at;
  // a recording: a decoded take or null (it starts loading); played at a flat level through the filters, shaper, pan and hall a made voice would have
  const rec = name => { try { return K.sfx.buf ? K.sfx.buf(name) : null; } catch (e) { return null; } };
  function recV(b, o, t0, peak, rate = 1) { const a = A.a, s = a.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; let n = s;
    for (const f of o.f || []) { const q = a.createBiquadFilter(); q.type = f[0]; q.frequency.value = f[1]; q.Q.value = f[3] ?? .8; n.connect(q); n = q; }
    if (o.sh) { const w = a.createWaveShaper(); w.curve = A.dist[o.sh]; w.oversample = '2x'; n.connect(w); n = w; }
    const g = a.createGain(); g.gain.value = peak; n.connect(g); let out = g;
    if (o.pan) { try { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); out = p; } catch (e) { /* none */ } }
    out.connect(A.master); if (o.wet) { const w = a.createGain(); w.gain.value = o.wet; out.connect(w); w.connect(A.send); } s.start(t0); return s; }
  const RR = (a, b) => a + Math.random() * (b - a);
  // the held beds, once decoded: copies crossfaded one into the next (equal power) into the layer's gain, the made layer faded out under them
  const CI = new Float32Array(32), CO = new Float32Array(32); for (let i = 0; i < 32; i++) { CI[i] = Math.sin(i / 31 * Math.PI / 2); CO[i] = Math.cos(i / 31 * Math.PI / 2); }
  function bedFill(L) { const a = A.a, d = L.b.duration, x = Math.min(1.2, d / 3); if (L.next < a.currentTime) L.next = a.currentTime + .02;
    while (L.next < a.currentTime + 1.5) { try { const s = a.createBufferSource(), e = a.createGain(), t = L.next; s.buffer = L.b; s.connect(e); e.connect(L.g);
        e.gain.setValueCurveAtTime(CI, t, x); e.gain.setValueCurveAtTime(CO, t + d - x, x); s.start(t, 0); s.stop(t + d + .02); L.next = t + d - x; } catch (e) { return; } } }
  function beds() { if (A.bedsDone) return; let n = 0;
    for (const [k, name, dst, made, mk, gain] of [['sub', 'souterrain/rumble', A.sub, A.subS, A.subO, 3], ['air', 'souterrain/air', A.air, A.airS, A.airO, 1.4]]) {
      if (A.beds.some(L => L.k === k)) { n++; continue; } const b = rec(name); if (!b) continue; const a = A.a, g = a.createGain(), t = a.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 1.5); g.connect(dst);
      made.gain.setValueAtTime(1, t); made.gain.linearRampToValueAtTime(0, t + 1.5); for (const s of mk) try { s.stop(t + 1.6); } catch (e) { /* gone */ }
      A.beds.push({ k, b, g, next: t + .02 }); n++; }
    if (n === 2) A.bedsDone = true; }
  const S = {
    // the held layers: threat 0..1 (how close and how hunting), quiet (silence between), lvl 0..3
    frame(dt, o) { if (!live()) return; A.last = performance.now(); beds(); for (const L of A.beds) bedFill(L); const th = o.threat, q = o.on ? DUCK.k : 0; T(A.post.gain, o.out ? 1.5 : 0, .05);/* (out: in a game at all; on: the held layers) */
      T(A.sub.gain, q * (.1 + .32 * th + .05 * o.lvl), .4); T(A.ten.gain, q * (.015 + .26 * th * th), .3); T(A.tf.frequency, 140 + 2600 * th * th, .3);
      T(A.ring.gain, q * (th > .55 ? (th - .55) * .1 : 0), .5); T(A.air.gain, q * (o.quiet ? .015 : .07 - .012 * o.lvl), .8); },
    silence(on) { DUCK.k = on ? 0 : 1; },
    stop() { kill(); },
    // the charge: a torn snarl
    snarl(pan) { if (!live()) return; const t = now(), b = rec('pool/snarl'); if (b) { recV(b, { f: [['lowpass', 3200]], sh: 'soft', pan, wet: .5 }, t, 1.1, RR(.9, 1.05)); return; } noiseV(t, .9, { f: [['bandpass', 380, 900, 2]], sh: 'crush', pan, wet: .5 }, .7, .03); oscV('sawtooth', 92, 61, t, .9, { f: [['lowpass', 1400]], sh: 'hard', pan, wet: .4 }, .55, .02); oscV('square', 47, 38, t, .8, { sh: 'hard', pan }, .45, .02); },
    step(p, pan, wet) { if (!live() || p <= 0) return; const t = now(), v = .05 + 1.1 * p * p, b = rec('pool/crack'), bw = wet ? rec('pool/wet') : null;
      if (b && (bw || !wet)) { recV(b, { pan, wet: .25 + .5 * (1 - p) }, t, v * 1.3, RR(.75, .95)); if (bw) recV(bw, { pan, wet: .4 }, t + .02, v * .9, RR(.8, 1)); return; }
      oscV('sine', 74, 26, t, .45, { pan, wet: .25 + .5 * (1 - p) }, v, .004); for (let k = 0; k < 3; k++) noiseV(t + k * .028 + Math.random() * .02, .035, { f: [['highpass', 2200 + Math.random() * 1800]], sh: 'hard', pan, wet: .3 }, v * .45, .001);
      if (wet) noiseV(t + .02, .32, { f: [['bandpass', 1100, 280, 1.4]], pan, wet: .4 }, v * .55, .005); },
    breath(p, pan, chase) { if (!live() || p <= .02) return; const t = now(), v = .02 + .6 * p * p * (chase ? 1.3 : 1), b = rec('pool/breath');
      if (b) { recV(b, { f: [['lowpass', 2600]], sh: 'soft', pan, wet: .5 }, t, v * 1.4, RR(.85, 1) * (chase ? 1.08 : 1)); return; }
      noiseV(t, 1.05, { f: [['bandpass', 520, 1500, 4]], sh: 'soft', pan, wet: .5 }, v, .35); noiseV(t + .95, 1.1, { f: [['bandpass', 1900, 330, 3]], sh: 'hard', pan, wet: .5 }, v * 1.2, .08);
      // the rattle in it: noise chopped by a 23 Hz square
      const s = A.a.createBufferSource(); s.buffer = A.nz; s.loop = true; const ch = A.a.createGain(); ch.gain.value = 0; const lfo = A.a.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 19 + Math.random() * 8; lfo.connect(ch.gain); s.connect(ch);
      voice(ch, { f: [['lowpass', 900]], sh: 'hard', pan, wet: .3 }, t + .95, 1, v * .9, .05); s.start(t + .9); s.stop(t + 2.1); lfo.start(t + .9); lfo.stop(t + 2.1);
      if (p > .4) oscV('sawtooth', 70 + Math.random() * 20, 44, t + .95, 1.1, { f: [['lowpass', 500]], sh: 'hard', pan, wet: .3 }, v * .5, .05); },
    // a whimper gone wrong: a glide that doesn't land, ring-modulated
    whimper(p, pan) { if (!live()) return; const a = A.a, t = now(), d = 1.5 + Math.random() * .8, f = 620 + Math.random() * 260, v = .05 + .45 * p * p, b = rec('pool/whimper');
      if (b) { const s = a.createBufferSource(); s.buffer = b; s.playbackRate.value = RR(.85, 1.05); const rm = a.createGain(); rm.gain.value = 0; const car = a.createOscillator(); car.frequency.value = 47 + Math.random() * 30; car.connect(rm.gain); s.connect(rm);
        const dd = b.duration / s.playbackRate.value; voice(rm, { f: [['bandpass', 1300, 0, 1.2]], sh: 'soft', pan, wet: .6 }, t, dd, v * 2.2, .05); s.start(t); car.start(t); car.stop(t + dd + .1); return; }/* (a real dog's cry, ring-modulated: wrong) */
      const o = a.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.7, t + d * .35); o.frequency.linearRampToValueAtTime(f * .62, t + d * .8); o.frequency.linearRampToValueAtTime(f * .9, t + d);
      const vib = a.createOscillator(), vg = a.createGain(); vib.frequency.value = 6.5 + Math.random() * 4; vg.gain.value = f * .05; vib.connect(vg); vg.connect(o.frequency);
      const rm = a.createGain(); rm.gain.value = 0; const car = a.createOscillator(); car.frequency.value = 47 + Math.random() * 30; car.connect(rm.gain); o.connect(rm);
      voice(rm, { f: [['bandpass', 1300, 0, 2.5]], sh: 'soft', pan, wet: .6 }, t, d, v, .12); for (const x of [o, vib, car]) { x.start(t); x.stop(t + d + .1); } },
    howl(pan, far = 1) { if (!live()) return; const a = A.a, t = now(), d = 3.2 + Math.random() * 1.5, f = 250 + Math.random() * 60, b = rec('pool/howl');
      if (b) { recV(b, { f: [['bandpass', 900, 0, .7]], pan, wet: 3 * far }, t, .14, RR(.88, 1.04)); return; }
      for (const [ty, k] of [['sawtooth', 1], ['triangle', 1.5], ['sine', .5]]) { const o = a.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f * k, t); o.frequency.linearRampToValueAtTime(f * k * 2.1, t + d * .3); o.frequency.linearRampToValueAtTime(f * k * 1.6, t + d * .7); o.frequency.exponentialRampToValueAtTime(f * k * .8, t + d);
        const vib = a.createOscillator(), vg = a.createGain(); vib.frequency.value = 5.2; vg.gain.value = f * .03 * k; vib.connect(vg); vg.connect(o.frequency); voice(o, { f: [['bandpass', 900, 0, 1.6]], pan, wet: 3 * far }, t, d, .05 / k, .6); o.start(t); o.stop(t + d + .1); vib.start(t); vib.stop(t + d + .1); } },
    sting() { if (!live()) return; const t = now(), b = rec('silo/stinger'); if (b) { recV(b, { wet: .6 }, t, 1.2, RR(.85, .95)); return; } for (const [f, ty] of [[55, 'sawtooth'], [58.3, 'sawtooth'], [82.4, 'square'], [116.5, 'sawtooth'], [123.5, 'sawtooth']]) oscV(ty, f, f * .94, t, 2.4, { f: [['lowpass', 200, 3800, 2]], sh: 'hard', wet: .6 }, .35, .03);
      noiseV(t, .5, { f: [['bandpass', 300, 5000, .7]], sh: 'hard', wet: .8 }, .4, .45); oscV('sine', 58, 24, t + .45, 1.4, {}, 1.3, .004); oscV('sawtooth', 3100, 2400, t + .45, 1.2, { f: [['highpass', 1500]], sh: 'hard', wet: .8 }, .25, .01); },
    // the jump scare: everything at once, clipped, then again as the jaw opens
    scare() { if (!live()) return; DUCK.k = 0; const t = now(), bs = rec('expo/screech'), bb = rec('shared/boom');
      if (bs && bb) { for (const [at, k] of [[0, 1], [.22, .9]]) { recV(bs, { f: [['highpass', 500]], sh: 'hard', wet: .5 }, t + at, 1.1 * k, RR(.95, 1.1)); recV(bb, { sh: 'soft' }, t + at, 2.4 * k, .8); } return; }/* (a real screech, clipped, over a far explosion, twice) */
      const hit = (at, k) => { const s = t + at;
        for (let i = 0; i < 6; i++) { const f = 1500 + i * 420 + Math.random() * 200, o = A.a.createOscillator(); o.type = i % 2 ? 'square' : 'sawtooth'; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * .3, s + 1.4);
          const w = A.a.createOscillator(), wg = A.a.createGain(); w.frequency.value = 23 + i * 7; wg.gain.value = 260; w.connect(wg); wg.connect(o.frequency); voice(o, { f: [['highpass', 500]], sh: 'crush', wet: .5 }, s, 1.5, .5 * k, .002); o.start(s); o.stop(s + 1.6); w.start(s); w.stop(s + 1.6); }
        oscV('sine', 80, 20, s, 1.6, { sh: 'soft' }, 1.6 * k, .002); oscV('square', 41, 30, s, 1.2, { f: [['lowpass', 220]], sh: 'hard' }, .9 * k, .002);
        noiseV(s, 1.3, { f: [['highpass', 300]], sh: 'crush', wet: .4 }, .9 * k, .002); for (const f of [173, 181, 196, 233]) oscV('square', f, f * .4, s, 1, { sh: 'crush' }, .45 * k, .002); };
      hit(0, 1); hit(.22, .9); },
    cut() { if (!live()) return; const t = now(), b = rec('free/tvstatic_1'); if (b) { recV(b, { sh: 'hard' }, t, 1.2, RR(.9, 1.1)); return; } noiseV(t, .14, { f: [['highpass', 900]], sh: 'crush' }, .9, .002); oscV('square', 233, 110, t, .16, { sh: 'crush' }, .5, .002); oscV('sine', 70, 30, t, .3, {}, 1.1, .002); },
    clunk() { if (!live()) return; const t = now(), b = rec('shared/breaker'), bf = rec('shared/flicker'); if (b) { recV(b, { wet: .8 }, t, 1.4, RR(.8, .95)); if (bf) recV(bf, { wet: .6 }, t + .06, .9, RR(.85, 1)); return; } oscV('sine', 95, 36, t, .5, { wet: .8 }, 1, .003); noiseV(t, .25, { f: [['lowpass', 700]], wet: .8 }, .6, .003); oscV('sawtooth', 120, 60, t, .6, { f: [['lowpass', 900]], sh: 'hard' }, .2, .003); },
    whisper(pan) { if (!live()) return; const t = now(), b = rec('silo/whisper'); if (b) { recV(b, { f: [['highpass', 700]], pan, wet: 1.4 }, t, .4, RR(.85, 1)); return; } for (let k = 0; k < 3; k++) noiseV(t + k * .32, .5, { f: [['bandpass', 2400 + Math.random() * 1600, 1800, 9]], pan, wet: 1.4 }, .12, .1); },
    heart(v) { if (!live()) return; const t = now(), b = rec(v > .6 ? 'silo/heart_fast' : 'silo/heart_slow'); if (b) { recV(b, { f: [['lowpass', 900]] }, t, (.25 + v * 1.1) * 1.3); return; } oscV('sine', 62, 34, t, .2, { f: [['lowpass', 180]] }, .25 + v * 1.1, .004); oscV('sine', 58, 32, t + .16, .22, { f: [['lowpass', 160]] }, (.25 + v * 1.1) * .7, .004); },
    splash(v, pan) { if (!live()) return; noiseV(now(), .28, { f: [['bandpass', 1500, 500, 1]], pan, wet: .3 }, v, .005); } };
  return S; }
