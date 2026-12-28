// The night on the quay: a slow band somewhere behind the windows (music/jazz.m4a, our own tune, made by music/make_jazz.py), and now and then a police siren
// a long way off, more echo than siren, drifting from one side of the town to the other. nightSound(ac, out) starts both and returns { stop() }.
const BARS = 40, BPM = 66, PAD = 0.25, LOUD = 0.61; // LOUD: the match track plays at .55 through a bus of its own, this comes through the effects at .9
let tape = null;
const rnd = (a, b) => a + Math.random() * (b - a);

/** the far end of the town: five seconds of stone streets, the top gone first */
export function farRoom(ac, secs = 5.5) {
  const n = Math.round(ac.sampleRate * secs), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * (0.34 * (1 - t) ** 2 + 0.03); d[i] = l * Math.exp(-t * 5.2) * Math.min(1, i / (ac.sampleRate * 0.09)); e += d[i] * d[i]; } const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= k; }
  return b;
}
/** one pass of the siren from time t for d seconds, into `into` */
export function siren(ac, into, t, d, seed = Math.random()) {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), pan = ac.createStereoPanner(), way = seed > 0.5 ? 1 : -1, wob = 3.6 + (seed * 7 % 1) * 1.4;
  o.type = 'triangle'; o2.type = 'sawtooth'; o2.detune.value = 5; const h = ac.createGain(); h.gain.value = 0.22;
  // up in a bit over a second, down more slowly, each a little flatter than the last: it is driving away
  for (const q of [o, o2]) { q.frequency.setValueAtTime(560, t); for (let a = t, i = 0; a < t + d; a += wob, i++) { const k = 1.02 - 0.05 * (a - t) / d; q.frequency.exponentialRampToValueAtTime(1180 * k, a + wob * 0.36); q.frequency.exponentialRampToValueAtTime(570 * k, a + wob); } }
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(620, t); lp.frequency.linearRampToValueAtTime(1050, t + d * 0.45); lp.frequency.linearRampToValueAtTime(520, t + d); lp.Q.value = 0.3; hp.type = 'highpass'; hp.frequency.value = 320;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + d * 0.42); g.gain.linearRampToValueAtTime(0.7, t + d * 0.62); g.gain.linearRampToValueAtTime(0, t + d); pan.pan.setValueAtTime(-0.75 * way, t); pan.pan.linearRampToValueAtTime(0.7 * way, t + d);
  o.connect(lp); o2.connect(h).connect(lp); lp.connect(hp).connect(g).connect(pan).connect(into); o.start(t); o2.start(t); o.stop(t + d + 0.1); o2.stop(t + d + 0.1); o.onended = () => pan.disconnect(); return o;
}
/** the wire the siren goes through: nearly all of it is echo */
export function farAway(ac, out) { const into = ac.createGain(), v = ac.createConvolver(), dry = ac.createGain(), wet = ac.createGain(); v.buffer = farRoom(ac); dry.gain.value = 0.007; wet.gain.value = 0.051; into.connect(dry).connect(out); into.connect(v).connect(wet).connect(out); return { into, off() { into.disconnect(); v.disconnect(); dry.disconnect(); wet.disconnect(); } }; }

export function nightSound(ac, out, band = out) {
  let on = true, src = null, timer = 0; const g = ac.createGain(); g.gain.value = LOUD; g.connect(band);
  (tape ||= fetch(new URL('../music/jazz.m4a', import.meta.url)).then((r) => { if (!r.ok) throw new Error('jazz'); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b))).then((b) => { if (!on) return; src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = PAD; src.loopEnd = Math.min(b.duration, PAD + BARS * 240 / BPM); src.connect(g); src.start(ac.currentTime + 0.05, PAD); }).catch(() => { tape = null; });
  const town = farAway(ac, out), live = new Set(), next = (s) => { timer = setTimeout(() => { if (!on) return; const d = rnd(11, 19), o = siren(ac, town.into, ac.currentTime + 0.1, d); live.add(o); setTimeout(() => live.delete(o), d * 1000 + 500); next(d + rnd(26, 80)); }, s * 1000); };
  next(rnd(9, 24));
  return { stop() { on = false; clearTimeout(timer); for (const o of live) { try { o.stop(); } catch { /* already over */ } } if (src) src.stop(); town.off(); g.disconnect(); } };
}
