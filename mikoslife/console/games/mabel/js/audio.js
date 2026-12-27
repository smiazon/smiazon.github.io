// Sound: recorded foley (sfx/), two themes on recorded instruments (note()), beds, and the music tracks with crossfades.
import { h } from './brush.js';
const BUF = {}, list = ['cafe', 'city', 'clack_1', 'clack_2', 'clack_3', 'click_1', 'click_2', 'clink_1', 'cloth_1', 'cloth_2', 'cloth_3', 'cloth_4', 'creak_1', 'creak_2', 'cut_1', 'cut_2', 'cut_3', 'door_1', 'dooropen_1', 'doors', 'drag_1', 'drip_1', 'drip_2', 'drip_3', 'exhale_1', 'exhale_2', 'fork_1', 'fork_2', 'hum', 'kettle_1', 'key_1', 'key_2', 'knock', 'latch_1', 'latch_2', 'match_1', 'n_box', 'n_glock', 'n_harp', 'n_kal', 'n_piano', 'page_1', 'page_2', 'page_4', 'paper_1', 'paper_2', 'paper_3', 'paper_4', 'pencil_1', 'pencil_2', 'plate_1', 'plate_2', 'plate_3', 'pop_1', 'pop_2', 'pop_3', 'pour_1', 'radiostatic', 'rumble_1', 'rustle_1', 'rustle_2', 'shatter', 'sit_1', 'smash_1', 'smash_2', 'splash_1', 'step_1', 'step_2', 'step_3', 'step_4', 'stir_1', 'tap_1', 'tap_2', 'tap_3', 'tapoff_1', 'taprun_1', 'ticktock_1', 'ticktock_2', 'unlock_1'];
const NOTE = { box: ['n_box', 77], kal: ['n_kal', 68.65], harp: ['n_harp', 64], piano: ['n_piano', 60], glock: ['n_glock', 84.15] };
const alt = {}; for (const f of list) { const k = f.replace(/_\d$/, ''); (alt[k] = alt[k] || []).push(f); }
let ac = null, sfx, mus, bedG, wet, master, noiseB; const beds = {}; let cur = null, own = [], lastTake = {};
const MUTE = /[?&]mute/.test(location.search); let out;
export const Snd = {
  vol: 1, sfxVol: 1, ready: false, log: [],
  start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createDynamicsCompressor(); master.threshold.value = -10; master.ratio.value = 3; out = ac.createGain(); out.gain.value = MUTE ? 0 : 1; master.connect(out).connect(ac.destination);
    sfx = ac.createGain(); mus = ac.createGain(); bedG = ac.createGain(); sfx.connect(master); mus.connect(master); bedG.connect(master); wet = ac.createConvolver(); const L = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / L * 6) * (1 - i / L); } wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = .28; wet.connect(wg).connect(master);
    noiseB = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); { const d = noiseB.getChannelData(0); let b0 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = b0 * .93 + w * .07; d[i] = b0 * 2.4 + w * .25; } }
    for (const f of list) fetch('sfx/' + f + '.m4a').then((r) => r.ok ? r.arrayBuffer() : Promise.reject(f)).then((b) => ac.decodeAudioData(b)).then((b) => { BUF[f] = b; }).catch((e) => console.warn('no sound', f)); this.levels(); this.ready = true; if (this.want) { const w = this.want; this.want = null; this.music(w[0], w[1]); }
    fetch('music/own/list.json').then((r) => r.ok ? r.json() : []).then((l) => { own = l; }).catch(() => {});
  },
  hushed: 0, hush(v) { this.hushed = v; this.levels(); },
  levels() { if (!ac) return; const hq = this.hushed ? .12 : 1; mus.gain.setTargetAtTime(.62 * this.vol * hq, ac.currentTime, .1); sfx.gain.setTargetAtTime(.9 * this.sfxVol, ac.currentTime, .1); bedG.gain.setTargetAtTime(.8 * this.sfxVol * hq, ac.currentTime, .1); },
  take(k) { const a = alt[k]; if (!a) return BUF[k]; if (a.length < 2) return BUF[a[0]]; let i; do i = Math.random() * a.length | 0; while (i === lastTake[k]); lastTake[k] = i; return BUF[a[i]]; },
  play(k, v = 1, r = 1, o = {}) { this.log.push(k); if (this.log.length > 40) this.log.shift(); if (!ac) return null; const b = this.take(k); if (!b) return null; const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = r * (o.exact ? 1 : .97 + Math.random() * .06); const g = ac.createGain(), t = ac.currentTime + (o.at || 0); g.gain.setValueAtTime(v, t); if (o.dur) { g.gain.setValueAtTime(v, t + o.dur * .6); g.gain.linearRampToValueAtTime(0.0001, t + o.dur); } s.connect(g); let q = g; if (o.pan) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); q = p; } q.connect(sfx); if (o.wet) q.connect(wet); s.start(t, o.off || 0); if (o.dur) s.stop(t + o.dur + .02); return { s, g }; },
  // a note on a real instrument, midi number
  note(m, inst = 'box', v = .4, at = 0, dur = 0) { const q = NOTE[inst]; return this.play(q[0], v, 2 ** ((m - q[1]) / 12), { exact: true, at, wet: true, dur }); },
  // a sound that goes on and can be turned (tap water, hum, rain, room, breath): bed('rain', .3)
  bed(k, v = 0, r = 1, tc = .25) {
    if (!ac) return; let b = beds[k]; if (!b) { if (v <= 0) return; const g = ac.createGain(); g.gain.value = 0; let s; if (['rain', 'room', 'breath', 'fizz'].includes(k)) { s = ac.createBufferSource(); s.buffer = noiseB; const f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(); f.type = k === 'room' ? 'lowpass' : 'bandpass'; f.frequency.value = { rain: 2600, room: 190, breath: 760, fizz: 5200 }[k]; f.Q.value = { rain: .25, room: .3, breath: .9, fizz: .5 }[k]; f2.type = 'highpass'; f2.frequency.value = k === 'room' ? 50 : 300; s.connect(f).connect(f2).connect(g); b = { g, s, f }; } else { const bf = this.take(k); if (!bf) return; s = ac.createBufferSource(); s.buffer = bf; s.loop = true; s.loopStart = Math.min(.06, bf.duration * .1); s.loopEnd = bf.duration - .06; s.connect(g); b = { g, s }; } s.loop = true; g.connect(bedG); s.start(0, Math.random()); beds[k] = b; }
    if (b.v !== v) { b.v = v; b.g.gain.setTargetAtTime(v, ac.currentTime, tc); } if (b.r !== r) { b.r = r; b.s.playbackRate.setTargetAtTime(r, ac.currentTime, .1); }
  },
  quiet(tc = .3) { for (const k in beds) this.bed(k, 0, beds[k].r || 1, tc); },
  // everything stops, as if somebody had lifted the needle
  cut() { this.quiet(.012); this.log.push('CUT'); if (cur && ac) { const g = cur.g.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .015); g.setTargetAtTime(cur.v, t + .5, .7); } },
  music(k, o = {}) {
    if (!ac) { this.want = [k, o]; return; } if (cur && cur.k === k) { this.mvol(o.v ?? 1, o.fade || 1); return; } const f = o.fade ?? 1.6, t = ac.currentTime; if (cur) { const q = cur; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, f / 3); q.end = true; setTimeout(() => { q.els.forEach((e) => { e.pause(); e.src = ''; }); }, f * 1000 + 600); cur = null; } if (!k) return;
    const g = ac.createGain(); g.gain.value = 0; g.connect(mus); g.gain.setTargetAtTime(o.v ?? 1, t + (cur ? .2 : 0), (o.in ?? f) / 3); const q = { k, g, els: [], v: o.v ?? 1, end: false }; const src = own.length && k === 'menu' ? 'music/own/' + encodeURIComponent(own[Math.random() * own.length | 0]) : `music/${k}.m4a`;
    const one = () => { const e = new Audio(src); e.preload = 'auto'; e.preservesPitch = false; const m = ac.createMediaElementSource(e); m.connect(g); q.els.push(e); if (q.els.length > 2) { const d = q.els.shift(); d.pause(); d.src = ''; } e.play().catch(() => {}); if (o.loop !== false) { let next = false; e.addEventListener('timeupdate', () => { if (!next && !q.end && e.duration && e.currentTime > e.duration - (o.tail ?? 2.6)) { next = true; one(); } }); } }; one(); cur = q;
  },
  mvol(v, d = 1) { if (cur && ac) { cur.v = v; cur.g.gain.cancelScheduledValues(ac.currentTime); cur.g.gain.setTargetAtTime(v, ac.currentTime, d / 3); } },
  mrate(r) { if (cur) cur.els.forEach((e) => { e.playbackRate = r; }); },
  get playing() { return cur?.k; }, get now() { return ac ? ac.currentTime : 0; },
};
// the two themes, as notes that small acts can pick out one at a time (hers, his)
export const HERS = [67, 72, 74, 76, 74, 72, 67, 69, 72, 74, 72, 69, 67], HIS = [60, 64, 62, 59, 60, 57, 55, 57, 59, 62, 60]; let hi = 0, ti = 0;
export const hers = (v = .4, inst = 'box') => Snd.note(HERS[hi++ % HERS.length], inst, v), his = (v = .4, inst = 'kal') => Snd.note(HIS[ti++ % HIS.length], inst, v);
