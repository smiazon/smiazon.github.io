// ============================================================================
//  The board's sound (2026-12-14, the owner: "skateboard sound is horrible ... make it very asmr friendly and aesthetic"). Built here, no
//  files, the same for the game's context and an OfflineAudioContext (the test's wav):
//  - the roll: warm brown noise through a low-pass that opens gently with speed (180 Hz standing, ~900 Hz flat out), and a whisper of
//    grit above it, itself under a 2.4 kHz ceiling: no hiss, nothing sharp;
//  - the ground: smooth paving and asphalt roll clean; cobbles and setts add a soft low rumble, the wheels' patter on the stones as a slow
//    amplitude flutter of very low noise (its rate follows the speed); the piers' boards a hollow knock at each plank;
//  - seams: a tiny rounded tick, front wheels then back, over the joints (every ~1.5 m of pavement, each plank of a pier);
//  - a push: a soft scuff of a paw on the street; the stop: the roll's filter closing as it slows, so it fades down, never cut.
//  Loops are built seamless (the ends cross-faded), every gain moves by setTargetAtTime: no clicks.
//  makeRoll(ctx, out, roll?) -> { set(speed, surface), seam(), push(), stop(), dispose(), useRoll(buffer) }
//  (2026-12-21: the roll's texture a real one when given: wheels rolling on asphalt, BigSoundBank #1287 CC0, audio/free/sfx/skateroll, a seamless loop
//  (loopStart 0.06, loopEnd its length less 0.06); through the same soft low-pass, so it stays as gentle. useRoll swaps it in mid-ride, cross-faded.
//  The grit, the cobbles, the seams and the push stay made here: there are no clean takes of them)
// ============================================================================
const BUF = new WeakMap();
function loops(ctx) { if (BUF.has(ctx)) return BUF.get(ctx); const sr = ctx.sampleRate, n = Math.floor(sr * 4), fade = Math.floor(sr * 0.25);
  const mk = gen => { const b = ctx.createBuffer(1, n + fade, sr), d = b.getChannelData(0); gen(d); for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[n + i] * (1 - k); }/* (the tail laid over the head: the loop has no seam) */
    const o = ctx.createBuffer(1, n, sr); o.getChannelData(0).set(d.subarray(0, n)); return o; };
  let s = 0x2468ace; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 4294967296) * 2 - 1; };
  const brown = mk(d => { let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * rnd()) / 1.02; d[i] = l * 3.2; } });
  const white = mk(d => { for (let i = 0; i < d.length; i++) d[i] = rnd() * 0.5; });
  const r = { brown, white }; BUF.set(ctx, r); return r; }

export function makeRoll(ctx, out, roll = null) { const B = loops(ctx), t0 = ctx.currentTime;
  const src = b => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.start(t0, Math.random() * 3); return s; };
  const bq = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const bus = gain(1), ceil = bq('lowpass', 2400, 0.5), hp = bq('highpass', 38, 0.5); bus.connect(ceil); ceil.connect(hp); hp.connect(out);
  // the roll
  const realSrc = b => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = Math.max(0.2, b.duration - 0.06); s.start(ctx.currentTime, 0.06 + Math.random() * Math.max(0, b.duration - 0.3)); return s; };
  let real = !!roll, sbg = gain(real ? 2.4 : 1), sb = real ? realSrc(roll) : src(B.brown); const rlp = bq('lowpass', 180, 0.4), rg = gain(0); sb.connect(sbg); sbg.connect(rlp); rlp.connect(rg); rg.connect(bus);/* (the real take is lighter in the lows: 2.4x, measured against the brown after the same low-pass) */
  // the grit, soft
  const sw = src(B.white), gbp = bq('bandpass', 1100, 0.6), glp = bq('lowpass', 1800, 0.5), gg = gain(0); sw.connect(gbp); gbp.connect(glp); glp.connect(gg); gg.connect(bus);
  // the cobbles: very low noise, fluttered at the stones' rate
  const sc = src(B.brown), clp = bq('lowpass', 120, 0.6), cam = gain(0.5), cg = gain(0), lfo = ctx.createOscillator(), ld = gain(0); lfo.type = 'sine'; lfo.frequency.value = 12;
  lfo.connect(ld); ld.connect(cam.gain); sc.connect(clp); clp.connect(cam); cam.connect(cg); cg.connect(bus); lfo.start(t0);
  const all = [sb, sw, sc, lfo]; let sp = 0, surf = 'hard', dead = false;
  const T = (p, v, tc = 0.12) => p.setTargetAtTime(v, ctx.currentTime, tc);
  function set(speed, surface) { if (dead) return; sp = Math.max(0, speed); surf = surface || 'hard'; const k = Math.min(1, sp / 9), on = sp > 0.15 ? 1 : 0, cob = surf === 'stone' ? 1 : 0, wood = surf === 'wood' ? 1 : 0, soft = surf === 'soft' ? 1 : 0;
    T(rg.gain, on * (0.05 + 0.12 * Math.sqrt(k)) * (soft ? 0.55 : 1) * (wood ? 0.85 : 1), 0.18);
    T(rlp.frequency, 160 + 760 * Math.pow(k, 0.8) + cob * 60 + (real ? 200 : 0), 0.25);/* (it opens as she goes, closes as she slows: the stop's fade) */
    T(gg.gain, on * 0.018 * k * (1 + cob * 0.6) * (soft ? 0.3 : 1), 0.2); T(gbp.frequency, 800 + 700 * k, 0.3);
    T(cg.gain, on * cob * (0.12 + 0.2 * k), 0.2); T(ld.gain, on * cob * 0.45, 0.2); T(lfo.frequency, 4 + sp * 5.5, 0.15); }
  function tick(when, vol, f) { const o = ctx.createOscillator(), g = ctx.createGain(), lp = bq('lowpass', 900, 0.4); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.3, when); o.frequency.exponentialRampToValueAtTime(f, when + 0.025);
    g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(vol, when + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07); o.connect(lp); lp.connect(g); g.connect(bus); o.start(when); o.stop(when + 0.09);
    const n = ctx.createBufferSource(); n.buffer = B.white; const nb = bq('bandpass', 650, 0.9), ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, when); ng.gain.linearRampToValueAtTime(vol * 0.5, when + 0.002); ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.03);
    n.connect(nb); nb.connect(ng); ng.connect(bus); n.start(when, Math.random() * 3); n.stop(when + 0.05); }
  /* a joint in the pavement, a plank's edge: front wheels, then back (the wheelbase behind) */
  function seam() { if (dead || sp < 0.4) return; const t = ctx.currentTime, k = Math.min(1, sp / 9), wood = surf === 'wood', v = (wood ? 0.05 : 0.035) * (0.5 + 0.5 * k), f = wood ? 118 : 150, gap = Math.min(0.25, 0.36 / sp);
    tick(t, v, f); tick(t + gap, v * 0.8, f * 0.94); }
  function push() { if (dead) return; const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = B.brown; const b = bq('bandpass', 520, 0.7), l = bq('lowpass', 1400, 0.5), g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.07); g.gain.setTargetAtTime(0.0001, t + 0.12, 0.09); n.connect(b); b.connect(l); l.connect(g); g.connect(bus); n.start(t, Math.random() * 3); n.stop(t + 0.6); }
  function useRoll(b) { if (dead || real || !b) return; real = true; const t = ctx.currentTime, s = realSrc(b), g = gain(0); s.connect(g); g.connect(rlp); g.gain.setTargetAtTime(2.4, t, 0.3); sbg.gain.setTargetAtTime(0, t, 0.3);
    const old = sb; sb = s; all.push(s); setTimeout(() => { try { old.stop(); } catch (e) {} }, 1500); set(sp, surf); }
  function stop() { set(0, surf); }
  function dispose() { if (dead) return; dead = true; const t = ctx.currentTime; bus.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => { for (const s of all) try { s.stop(); } catch (e) {} try { hp.disconnect(); } catch (e) {} }, 900); }
  return { set, seam, push, stop, dispose, useRoll, get speed() { return sp; } }; }

/* a ride for the owner to hear (the test writes it to a wav): push, roll on paving with its joints, onto cobbles, onto a pier's planks, a
   push, a glide to a stop. renderRide() -> AudioBuffer */
export async function renderRide(sec = 16, sr = 44100, OAC = window.OfflineAudioContext) { const ctx = new OAC(2, sr * sec, sr), m = ctx.createGain(); m.gain.value = 1; m.connect(ctx.destination);
  const R = makeRoll(ctx, m), plan = [], at = (t, f) => plan.push([t, f]);
  /* speed over time: a push to 4 m/s, a second push to 5.5, cruise, cobbles at 6 s, the pier at 10.5 s, a glide down to a stop from 13 s */
  const spd = t => t < 0.3 ? 0 : t < 1.2 ? (t - 0.3) / 0.9 * 4 : t < 2.6 ? 4 : t < 3.4 ? 4 + (t - 2.6) / 0.8 * 1.5 : t < 13 ? 5.5 : Math.max(0, 5.5 * (1 - (t - 13) / 2.6));
  const surf = t => t < 6 ? 'hard' : t < 10.5 ? 'stone' : 'wood';
  at(0.3, () => R.push()); at(2.6, () => R.push()); at(8.6, () => R.push());
  let d = 0, nextSeam = 1.5, wood = 0.16; for (let t = 0; t < sec; t += 0.05) { const v = spd(t); at(t, () => R.set(v, surf(t))); d += v * 0.05;
    const step = surf(t) === 'wood' ? 0.6 : surf(t) === 'stone' ? 9 : 1.5;/* (planks; the cobbles' patter is the rumble, few joints) */ if (d >= nextSeam) { nextSeam = d + step * (0.85 + Math.random() * 0.3); at(t, () => R.seam()); } }
  const Q = new Map(); for (const [t, f] of plan) { const q = Math.round(t * sr / 128); if (!Q.has(q)) Q.set(q, []); Q.get(q).push(f); }/* (one suspend per render quantum) */
  for (const [q, fs] of Q) { if (q <= 0) { fs.forEach(f => f()); continue; } ctx.suspend(q * 128 / sr).then(() => { fs.forEach(f => f()); ctx.resume(); }); }
  return ctx.startRendering(); }
/* an AudioBuffer as a 16-bit wav, with its peak and RMS (dBFS) */
export function toWav(buf) { const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate, out = new DataView(new ArrayBuffer(44 + n * ch * 2)); let pk = 0, ss = 0;
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const C = [...Array(ch)].map((_, i) => buf.getChannelData(i)); let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, C[c][i])); pk = Math.max(pk, Math.abs(v)); ss += v * v; out.setInt16(o, v * 32767, true); o += 2; }
  const db = x => (20 * Math.log10(Math.max(x, 1e-9))).toFixed(1); return { wav: new Blob([out.buffer], { type: 'audio/wav' }), peak: db(pk), rms: db(Math.sqrt(ss / (n * ch))) }; }
