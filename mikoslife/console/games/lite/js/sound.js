// Sound. A small waltz that starts as one breath and gains a part with every thing that comes home. It always comes from the door, so it leads her back.
import { clamp, lerp } from './core.js';
const E = { sound: 1, music: 1 };
let ac = null, out, mus, musLp, musPan, sfx, wet, bufs = {}, loading = null;
const N = 'step_soft_1 step_soft_2 step_soft_3 step_soft_4 nose_1 nose_2 nose_3 nose_4 latch_1 latch_2 unlock_1 keys_1 keys_2 bounce_1 bounce_2 bounce_3 cloth_1 cloth_2 kettle_1 sigh_1 chimes_1 dreamchime_1 shimmer_1 wish_1 mbox_c mbox_ds mbox_f mbox_g mbox_gs mbox_as piano_c3 piano_g3 piano_c4 piano_g4 piano_c5 piano_g5'.split(' ');
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), pick = (a) => a[Math.floor(Math.random() * a.length)];
// a recording that opens with near silence starts where it can be heard (2026-12-28, every file measured), with a soft 5 ms
const tight = (b, c) => { if (b.duration > 8) return b; const n = b.numberOfChannels, D = [], L = b.length, R = b.sampleRate; let pk = 0, at = 0; for (let q = 0; q < n; q++) { const d = b.getChannelData(q); D.push(d); for (let i = 0; i < L; i++) pk = Math.max(pk, Math.abs(d[i])); } while (at < L && !D.some((d) => Math.abs(d[at]) > pk * 0.02)) at++; const k = 0.005 * R | 0, s = at - k; if (s < 0.035 * R || s > L * 0.7) return b; const o = c.createBuffer(n, L - s, R); for (let q = 0; q < n; q++) { const d = o.getChannelData(q); d.set(D[q].subarray(s)); for (let i = 0; i < k; i++) d[i] *= i / k; } return o; };
export const snd = {
  off: false, layers: new Set(), far: 0, pan: 0, night: 0, hush: 0, duck: 1, bar: 0, solo: null, ready: false,
  async start() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 3; out.connect(ac.destination);
    sfx = ac.createGain(); sfx.connect(out); mus = ac.createGain(); musLp = ac.createBiquadFilter(); musLp.type = 'lowpass'; musLp.frequency.value = 9000; musPan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); mus.connect(musLp); musLp.connect(musPan); musPan.connect(out);
    // a big soft room
    const L = ac.sampleRate * 2.8, ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const t = i / L; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .45 * t); d[i] = lp * Math.pow(1 - t, 2.6) * (i < 900 ? i / 900 : 1); } } wet = ac.createConvolver(); wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = .55; wet.connect(wg); wg.connect(out); this.wetM = ac.createGain(); this.wetM.gain.value = .42; musPan.connect(this.wetM); this.wetM.connect(wet);
    this.next = ac.currentTime + .2; this.beat = 0; this.apply(); loading = Promise.all(N.map(async (n) => { try { const r = await fetch(`sfx/${n}.m4a`); bufs[n] = tight(await ac.decodeAudioData(await r.arrayBuffer()), ac); } catch { /* one sound less */ } })).then(() => { this.ready = true; });
  },
  apply(o) { if (o) Object.assign(E, o); if (!ac) return; sfx.gain.setTargetAtTime(E.sound, ac.currentTime, .05); },
  /** One recorded sound. pan -1..1, vol, rate. */
  play(n, { vol = .5, rate = 1, pan = 0, room = .25, at = 0, lp = 0, bus = null, off = 0, dur = 0 } = {}) {
    if (this.off || !ac || !bufs[n] || ac.state !== 'running') return null; const s = ac.createBufferSource(), g = ac.createGain(), t = Math.max(ac.currentTime, at); s.buffer = bufs[n]; s.playbackRate.value = rate; g.gain.value = vol; let e = s; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); e = f; } e.connect(g); let o = g; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); o = p; } o.connect(bus || sfx); if (room) { const w = ac.createGain(); w.gain.value = room * (bus ? 0 : E.sound); o.connect(w); w.connect(wet); } if (dur) { g.gain.setValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur); s.start(t, off, dur * 2); } else s.start(t, off); return { s, g };
  },
  /** One made tone, soft at both ends. */
  tone(m, { vol = .12, a = .03, d = .8, type = 'sine', pan = 0, at = 0, room = .4, bus = null, to = null, vib = 0, h2 = .22 } = {}) {
    if (this.off || !ac || ac.state !== 'running') return; const t = Math.max(ac.currentTime, at), g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a + d * .25, d * .30); let o = g; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); o = p; } o.connect(bus || sfx); if (room) { const w = ac.createGain(); w.gain.value = room * (bus ? 0 : E.sound); o.connect(w); w.connect(wet); }
    for (const [k, v] of [[1, 1], [2, h2]]) { if (!v) continue; const q = ac.createOscillator(), w = ac.createGain(); q.type = type; q.frequency.setValueAtTime(hz(m) * k, t); if (to != null) q.frequency.exponentialRampToValueAtTime(hz(to) * k, t + a + d * .5); w.gain.value = v; if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.value = hz(m) * k * vib; l.connect(lg); lg.connect(q.frequency); l.start(t); l.stop(t + a + d * 2); } q.connect(w); w.connect(g); q.start(t); q.stop(t + a + d * 2.2); }
  },
  key(kind, m, vol, at, bus) { const K = kind === 'box' ? [['mbox_gs', 68], ['mbox_as', 70], ['mbox_c', 72], ['mbox_ds', 75], ['mbox_f', 77], ['mbox_g', 79]] : [['piano_c3', 48], ['piano_g3', 55], ['piano_c4', 60], ['piano_g4', 67], ['piano_c5', 72], ['piano_g5', 79]]; let b = K[0]; for (const k of K) if (Math.abs(k[1] - m) < Math.abs(b[1] - m)) b = k; return this.play(b[0], { vol, rate: Math.pow(2, (m - b[1]) / 12), at, bus, room: 0 }); },
  update(dt) { // how near the door is decides how much of the music gets out
    if (!ac) return; const t = ac.currentTime, near = 1 - this.far; mus.gain.setTargetAtTime(E.music * (.10 + .90 * near * near) * (1 - this.hush) * this.duck, t, .35); musLp.frequency.setTargetAtTime(lerp(420, 11000, near * near * near) * (1 - .45 * this.night), t, .3); if (musPan.pan) musPan.pan.setTargetAtTime(this.pan * this.far * .8, t, .2); this.wetM.gain.setTargetAtTime(.34 + .5 * this.far, t, .4);
    if (ac.state !== 'running' || !this.ready) return; if (this.next < t - 1) { this.next = t + .1; } while (this.next < t + .35) { this.tick(this.beat, this.next); this.beat = (this.beat + 1) % (BARS.length * 3); this.next += this.night > .5 ? .80 : .70; }
  },
  tick(b, at) {
    const bar = Math.floor(b / 3), q = b % 3, C = BARS[bar], L = this.solo || this.layers, n = this.night > .5 ? 1 : 0, hum = () => (Math.random() - .5) * .018, t = at + Math.max(0, hum()); this.bar = bar;
    if (q === 0) for (const [i, m] of C.c.entries()) this.tone(m, { vol: .030, a: .9, d: 2.6, at, bus: mus, room: 0, type: 'sine', h2: .12, pan: (i - 1) * .4 }); // the breath, always there
    const mel = MEL.filter((x) => x[0] === bar && Math.floor(x[1]) === q);
    if (L.has('ball')) for (const [, bt, m, l] of mel) if (L.has('plant') || (bar % 4 < 2 && l > 1)) this.key('box', m + (n ? 0 : 0), .26, t + (bt % 1) * .7, mus);
    if (L.has('kettle') && q === 0) this.tone(C.b - 12, { vol: .11, a: .05, d: 1.5, at: t, bus: mus, room: 0, type: 'triangle', h2: .1 });
    if (L.has('slippers')) { if (q === 0) this.key('piano', C.b, .22, t, mus); else for (const m of C.c.slice(1)) this.key('piano', m, .115, t + hum() * .5, mus); }
    if (L.has('plant')) for (const [, bt, m, l] of mel) { this.key('piano', m, .30, t + (bt % 1) * .7, mus); void l; }
    if (L.has('hare') && bar % 2) for (let i = 0; i < 2; i++) this.key('box', C.c[(q + i) % 3] + 24, .085, t + i * .35, mus);
    if (L.has('picture') && q === 0 && bar % 2 === 0) this.tone(C.c[1] + 12, { vol: .042, a: .5, d: 2.8, at: t, bus: mus, room: 0, vib: .004, h2: .3 });
    if (L.has('moon')) { if (q === 0) this.tone(C.c[2] - 12, { vol: .040, a: 1.0, d: 3.2, at: t, bus: mus, room: 0, vib: .005, h2: .35 }); if (b === 0) this.play('shimmer_1', { vol: .10, at: t, bus: mus, room: 0, rate: .8 }); }
  },
  // ---- the small sounds ----
  step(v, inside) { this.play(`step_soft_${1 + Math.floor(Math.random() * 4)}`, { vol: clamp(.05 + v * .018, 0, .20) * (inside ? 1 : .8), rate: 1.45 + Math.random() * .25, room: inside ? .12 : .5 }); if (!inside && Math.random() < .5) this.tone(pick([75, 79, 82, 87, 91]), { vol: .010 + v * .0012, a: .004, d: .5, room: .9, h2: .05 }); },
  sniff() { this.play(`nose_${1 + Math.floor(Math.random() * 4)}`, { vol: .5, rate: 1.05 + Math.random() * .1, room: .1 }); },
  take() { this.play('cloth_1', { vol: .35, rate: 1.2 }); this.key('box', 75, .3, 0, null); this.key('box', 79, .3, ac ? ac.currentTime + .10 : 0, null); },
  place() { this.play('cloth_2', { vol: .35 }); this.play('shimmer_1', { vol: .34, rate: 1 }); [63, 70, 75, 79, 82, 87].forEach((m, i) => this.key(i > 3 ? 'box' : 'piano', m, .34, ac ? ac.currentTime + .15 + i * .11 : 0, null)); },
  door(open) { this.play(open ? 'latch_1' : 'latch_2', { vol: .36, rate: open ? 1 : .92 }); if (open) [75, 82].forEach((m, i) => this.tone(m, { vol: .03, a: .02, d: .9, at: ac ? ac.currentTime + i * .09 : 0 })); },
  bounce(k = 1, pan = 0) { this.play(`bounce_${1 + Math.floor(Math.random() * 3)}`, { vol: .5 * k, rate: 1.15, pan, room: .4 }); },
  lost() { this.play('dreamchime_1', { vol: .34, rate: .7, room: .9 }); },
  back() { this.tone(70, { vol: .04, a: .4, d: 2 }); this.tone(77, { vol: .03, a: .7, d: 2.2 }); },
  grow() { [70, 74, 77, 82].forEach((m, i) => this.tone(m, { vol: .045, a: .05, d: .8, at: ac ? ac.currentTime + i * .16 : 0, to: m + 1 })); },
  ring(k, pan) { this.tone(86, { vol: .055 * k, a: .25, d: 1.0, pan, room: .7, vib: .006, to: 87 }); this.tone(90, { vol: .03 * k, a: .3, d: 1.0, pan, room: .7, vib: .006, to: 91 }); },
  keys(vol = .5, pan = 0) { this.play(pick(['keys_1', 'keys_2']), { vol, pan, room: .4 }); },
  ui(up = 1) { this.key('box', up ? 79 : 72, .16, 0, null); },
  /** A visitor talks: a few soft tones of their own, always in tune with the waltz. */
  talk(v, pan = 0, vol = 1) { if (!ac) return 0; const C = [0, 3, 5, 7, 10, 12, 15].map((x) => 63 + x), { base = 0, n = 5, pace = .16, type = 'sine', slide = 1, h2 = .3, vib = .004, len = .22 } = v; let t = ac.currentTime + .03, i = Math.floor(Math.random() * 4); const T0 = t; for (let k = 0; k < n; k++) { i = clamp(i + Math.floor(Math.random() * 5) - 2, 0, 6); const m = C[i] + base; this.tone(m, { vol: .075 * vol, a: .025, d: len * (k === n - 1 ? 2.2 : 1), type, at: t, pan, to: m + slide * (Math.random() < .5 ? -1 : 1), vib, h2, room: .35 }); t += pace * (.8 + Math.random() * .7); } return t - T0; },
  loop(n, vol) { if (!ac || !bufs[n] || ac.state !== 'running') return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[n]; s.loop = true; s.loopStart = .06; s.loopEnd = bufs[n].duration - .06; g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, .5); s.connect(g); g.connect(sfx); s.start(); return { set: (v) => g.gain.setTargetAtTime(v, ac.currentTime, .3), stop: () => { g.gain.setTargetAtTime(0, ac.currentTime, .3); s.stop(ac.currentTime + 1.5); } }; },
  rest(on) { if (ac) { if (on) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); } }, get now() { return ac ? ac.currentTime : 0; }, get ctx() { return ac; }
};
const Eb = { c: [63, 67, 70], b: 51 }, BbD = { c: [62, 65, 70], b: 50 }, Cm = { c: [60, 63, 67], b: 48 }, Ab = { c: [60, 63, 68], b: 56 }, EbG = { c: [63, 67, 70], b: 55 }, Fm = { c: [60, 65, 68], b: 53 }, Bb = { c: [62, 65, 70], b: 58 }, Bb7 = { c: [62, 65, 68], b: 58 };
const BARS = [Eb, BbD, Cm, Ab, EbG, Fm, Bb, Bb7, Eb, BbD, Cm, Ab, EbG, Bb7, Eb, Eb];
const MEL = [[0, 0, 67, 2], [0, 2, 70, 1], [1, 0, 65, 2], [1, 2, 70, 1], [2, 0, 75, 2], [2, 2, 74, 1], [3, 0, 72, 3], [4, 0, 70, 1], [4, 1, 72, 1], [4, 2, 75, 1], [5, 0, 72, 2], [5, 2, 68, 1], [6, 0, 65, 3], [7, 1, 65, 1], [7, 2, 65.0, 1], [8, 0, 67, 2], [8, 2, 70, 1], [9, 0, 65, 2], [9, 2, 74, 1], [10, 0, 75, 2], [10, 2, 79, 1], [11, 0, 77, 2], [11, 2, 75, 1], [12, 0, 75, 1], [12, 1, 74, 1], [12, 2, 72, 1], [13, 0, 70, 2], [13, 2, 65, 1], [14, 0, 63, 3]];
