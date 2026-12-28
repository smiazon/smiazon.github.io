// NIGHTLINE: everything you hear. Other cars, sirens, horns and walls stand where they are (HRTF), bend in pitch as they pass,
// fall off with distance and go dull behind a building. Music comes from the car radio.
import * as THREE from 'three';
import { G, clamp } from './g.js';
import { Engine, voiceOf } from './engine.js';
import { shore } from './net.js';
export const SONGS = [['sodium', 'Sodium'], ['secondgear', 'Second Gear'], ['wetgrip', 'Wet Grip'], ['lastferry', 'Last Ferry'], ['halcyon172', 'Halcyon 172']];
const V = new THREE.Vector3(), F = new THREE.Vector3(), LV = new THREE.Vector3(), C = 343;
const SIL = 0.0001;

/** one place in the world a sound can come from: source chain -> dullness -> volume -> place */
class Voice {
  constructor(A, ref = 7, roll = 1.15) { const c = A.ctx; this.A = A; this.in = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.g = c.createGain(); this.g.gain.value = 0; this.p = c.createPanner(); this.p.panningModel = 'HRTF'; this.p.distanceModel = 'inverse'; this.p.refDistance = ref; this.p.rolloffFactor = roll; this.p.maxDistance = 900; this.in.connect(this.lp).connect(this.g).connect(this.p).connect(A.world); this.occ = 0; this.of = null; this.dop = 1; this.n = 0; }
  /** where it is, how fast it moves, how loud. Returns the doppler to use on the source */
  put(pos, vel, vol, y = 0.6) {
    const A = this.A, t = A.ctx.currentTime, p = this.p; p.positionX.value = pos.x; p.positionY.value = pos.y + y; p.positionZ.value = pos.z; const dx = pos.x - A.ear.x, dy = pos.y - A.ear.y, dz = pos.z - A.ear.z, d = Math.max(1, Math.hypot(dx, dy, dz));
    if (this.n++ % 7 === 0) this.hid = A.behind(pos, y) ? 1 : 0; this.occ += (this.hid - this.occ) * 0.12; const far = 18000 / (1 + d / 90); this.lp.frequency.setTargetAtTime(far + (620 - far) * this.occ, t, 0.04); this.g.gain.setTargetAtTime(vol * (1 - 0.55 * this.occ), t, 0.04);
    const vl = (LV.x * dx + LV.z * dz) / d, vs = vel ? (vel.x * dx + vel.z * dz) / d : 0; return (this.dop = clamp((C + vl * 1.15) / (C + vs * 1.15), 0.6, 1.7));
  }
  off() { this.g.gain.setTargetAtTime(0, this.A.ctx.currentTime, 0.08); this.of = null; }
}

export class AudioSys {
  constructor() { this.ctx = null; this.vm = 0.6; this.vs = 0.85; this.ear = new THREE.Vector3(); this.mode = null; this.el = null; this.quiet = true; this.own = null; this.roof = 0; this.order = []; fetch('./music/own/list.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((l) => { this.own = Array.isArray(l) ? l : []; if (this.ctx && this.mode) this._music(true); }); }
  /** browsers only let sound start after a key or a click */
  wake(opts) { if (opts) { this.vm = opts.music; this.vs = opts.sfx; } if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); if (this.el && this.el.paused && this.mode) this.el.play().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this._build(new AC()); if (this.mode && this.own) this._music(true); }
  _build(ctx) {
    this.ctx = ctx; const G1 = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }; const lim = this.lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.16; lim.connect(ctx.destination);
    this.sfx = G1(this.vs, lim); this.world = G1(1, this.sfx); this.own1 = G1(1, this.sfx); this.ui = G1(0.55, this.sfx); this.musicG = G1(this.vm * 0.62, lim); this.musicF = ctx.createBiquadFilter(); this.musicF.type = 'lowpass'; this.musicF.frequency.value = 20000; this.musicF.connect(this.musicG);
    { const n = ctx.sampleRate * 2, b = (this.noise = ctx.createBuffer(1, n, ctx.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    { const n = Math.round(ctx.sampleRate * 1.9), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * (0.75 - 0.6 * t); d[i] = l * Math.exp(-t * 5.5); } for (const [ms, a] of [[17, 0.7], [29, 0.55], [47, 0.4], [71, 0.3]]) d[Math.round((ms + c * 5) * ctx.sampleRate / 1000)] += a; } const cv = ctx.createConvolver(); cv.buffer = b; this.wet = G1(0, cv); cv.connect(this.sfx); this.world.connect(this.wet); this.own1.connect(this.wet); } // concrete tube
    // stone lanes: a few hard answers from the walls and nothing after them
    { const n = Math.round(ctx.sampleRate * 0.5), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * 0.35; d[i] = l * 0.5 * Math.exp(-t * 9); } for (const [ms, a] of [[23, 0.6], [44, 0.42], [68, 0.3], [97, 0.2]]) d[Math.round((ms + c * 7) * ctx.sampleRate / 1000)] += a; } const cv = ctx.createConvolver(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; cv.buffer = b; this.slap = G1(0, cv); cv.connect(lp).connect(this.sfx); this.world.connect(this.slap); this.own1.connect(this.slap); }
    // granite under the tyres, the river against the quay
    this.sett = this._hiss('bandpass', 150, 1.1); this.settO = ctx.createOscillator(); this.settO.type = 'triangle'; this.settG = G1(0, this.sett.g.gain); this.settO.connect(this.settG); this.settO.start(); this.lap = this._hiss('lowpass', 420, 0.5); this.lap2 = this._hiss('bandpass', 760, 0.9);
    // your own car: engine, turbo, tyres, wind, nitro
    this.engF = ctx.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.frequency.value = 5000; this.engG = G1(0, this.own1); this.engF.connect(this.engG); this.eng = new Engine(ctx, this.engF, true); this.turbo = ctx.createOscillator(); this.turbo.type = 'triangle'; this.turboG = G1(0, this.engG); this.turbo.connect(this.turboG); this.turbo.start();
    this.sq = [this._hiss('bandpass', 1180, 11), this._hiss('bandpass', 1640, 14), this._hiss('bandpass', 720, 3)]; this.wind = this._hiss('bandpass', 420, 0.6); this.road = this._hiss('lowpass', 190, 0.8); this.spray = this._hiss('highpass', 3800, 0.5); this.nos = this._hiss('bandpass', 2600, 0.7); this.scr = this._hiss('bandpass', 3300, 2.4); this.rain = this._hiss('bandpass', 5200, 0.4); this.roofR = this._hiss('bandpass', 1500, 0.5);
    this.wall = [-1, 1].map((s) => { const v = new Voice(this, 4, 1), h = this._hiss('bandpass', 900, 0.6, v.in); h.g.gain.value = 1; return { v, h, s, pos: new THREE.Vector3(), k: 0, was: 0 }; });
    this.cars = Array.from({ length: 6 }, () => { const v = new Voice(this, 6, 1.1); v.e = new Engine(ctx, v.in, false); v.sk = this._hiss('bandpass', 1250, 9, v.in); return v; });
    this.pass = Array.from({ length: 4 }, () => { const v = new Voice(this, 5, 1.5); v.h = this._hiss('bandpass', 520, 0.7, v.in); v.o = ctx.createOscillator(); v.o.type = 'sawtooth'; v.og = ctx.createGain(); v.og.gain.value = 0.1; v.o.connect(v.og).connect(v.in); v.o.start(); return v; });
    this.sirens = Array.from({ length: 3 }, (_, i) => { const v = new Voice(this, 16, 0.9), s = ctx.createWaveShaper(), c = new Float32Array(256); for (let q = 0; q < 256; q++) c[q] = Math.tanh((q / 128 - 1) * 2.4); s.curve = c; const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 1500; bp.gain.value = 8; v.o = [1, 1.008].map((k) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; g.gain.value = 0.16; o.connect(g).connect(s); o.start(); return [o, k]; }); s.connect(bp).connect(v.in); v.t = i * 1.7; return v; });
    { const v = (this.heli = new Voice(this, 30, 0.9)), h = this._hiss('lowpass', 340, 1.2, v.in), am = ctx.createGain(), o = ctx.createOscillator(); h.g.gain.value = 0; o.type = 'sawtooth'; o.frequency.value = -11; am.gain.value = 1.2; o.connect(am).connect(h.g.gain); o.start(); const w = ctx.createOscillator(), wg = ctx.createGain(); w.type = 'triangle'; w.frequency.value = 640; wg.gain.value = 0.05; w.connect(wg).connect(v.in); w.start(); }
    this.crowd = new Voice(this, 26, 1); this.crowdN = this._hiss('bandpass', 950, 0.7, this.crowd.in); this.crowdN2 = this._hiss('bandpass', 2100, 1.4, this.crowd.in); this.shots = Array.from({ length: 8 }, () => new Voice(this, 8, 1)); this.si = 0;
    for (const c of [4, 6, 8, 10, 12]) setTimeout(() => this.eng && import('./engine.js').then((m) => m.loops(ctx, c)), 60 * c);
  }
  _hiss(type, f, q, to = this.own1) { const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(to); s.start(0, Math.random() * 2); return { s, fl, g }; }
  _to(p, v, k = 0.05) { p.setTargetAtTime(v, this.ctx.currentTime, k); }
  volumes(m, s) { this.vm = m; this.vs = s; if (!this.ctx) return; this._to(this.musicG.gain, m * 0.62); this._to(this.sfx.gain, s); }
  /** is there a building, or the roof of a tunnel, between you and it */
  behind(p, y) { const W = G.world; if (!!W.roofed(p) !== !!W.roofed(this.ear)) return true; if (W.track) return false; const e = this.ear, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), n = Math.min(12, Math.ceil(d / 7)); if (d > 260) return true; for (let i = 1; i < n; i++) { const k = i / n; if (W.city.pointBlocked(e.x + dx * k, e.z + dz * k, e.y + (p.y + y - e.y) * k)) return true; } return false; }

  // ---------- every frame while you drive ----------
  update(dt, s, roof) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, P = s.player, cam = G.camera, L = c.listener, W = G.world; this.quiet = false; this.ear.copy(cam.position); LV.copy(P.vel); cam.getWorldDirection(F); if (L.positionX) { L.positionX.value = cam.position.x; L.positionY.value = cam.position.y; L.positionZ.value = cam.position.z; L.forwardX.value = F.x; L.forwardY.value = F.y; L.forwardZ.value = F.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(cam.position.x, cam.position.y, cam.position.z); L.setOrientation(F.x, F.y, F.z, 0, 1, 0); }
    this.roof += (roof - this.roof) * Math.min(1, dt * 5); this._to(this.wet.gain, this.roof * 0.5);
    // ---- you ----
    const spd = P.speed, on = P.frozen && s.phase !== 'intro' && s.phase !== 'lights' ? 0 : 1, load = clamp(P.input.throttle * (P.shiftT > 0 ? 0.1 : 1), 0, 1), vo = voiceOf(P.spec.cyl), rv = clamp((P.rpm - 900) / 6900, 0, 1.05); this.eng.set(P.spec.cyl); this.eng.update(P.rpm, load, 0.75); this.load = (this.load || 0) + (load - (this.load || 0)) * Math.min(1, dt * 9);
    this._to(this.engG.gain, on * (0.22 + 0.24 * this.load + 0.14 * rv)); this._to(this.engF.frequency, 900 + 5200 * this.load * (0.4 + rv) + 2000 * rv); this.spool = (this.spool || 0) + ((this.load * rv) - (this.spool || 0)) * Math.min(1, dt * (load > 0.5 ? 1.8 : 4)); if (vo.turbo && this.lastLoad > 0.7 && load < 0.2 && this.spool > 0.45) this._blow(vo.turbo * this.spool); this.lastLoad = load; this._to(this.turbo.frequency, 2400 + this.spool * 6800); this._to(this.turboG.gain, vo.turbo * this.spool * 0.05);
    const sl = P.grounded && spd > 4 ? Math.max(0, P.slip - 0.22) * 1.2 : 0, wet = W.wx.wet || 0, k = clamp(spd / 60, 0, 1.2), jit = 1 + Math.sin(t * 17) * 0.03; this._to(this.sq[0].g.gain, sl * 0.85 * (1 - wet * 0.75)); this._to(this.sq[1].g.gain, sl * sl * 0.7 * (1 - wet * 0.8)); this._to(this.sq[2].g.gain, sl * (0.14 + wet * 0.3)); this._to(this.sq[0].fl.frequency, (960 + spd * 9) * jit); this._to(this.sq[1].fl.frequency, (1380 + spd * 11) / jit);
    this._to(this.wind.g.gain, k * k * 0.3); this._to(this.wind.fl.frequency, 260 + k * 900); this._to(this.road.g.gain, P.grounded ? k * 0.55 : 0); this._to(this.spray.g.gain, P.grounded ? wet * k * 0.06 : 0); this._to(this.nos.g.gain, P.nitroOn ? 0.28 : 0, 0.03); this._to(this.scr.g.gain, P.scrape * 0.4, 0.02);
    const r = W.wx.rain * (1 - this.roof); this._to(this.rain.g.gain, r * 0.045); this._to(this.roofR.g.gain, r * 0.035);
    // ---- walls: your own noise coming back from the side it is on ----
    const sx = Math.cos(P.yaw), sz = -Math.sin(P.yaw); for (const w of this.wall) { let near = 0; if (W.track) { const f = W.track.near(P.pos.x, P.pos.z), side = f.d > 0 ? 1 : 0, along = Math.sign(W.track.R.tx[f.i] * Math.sin(P.yaw) + W.track.R.tz[f.i] * Math.cos(P.yaw)) || 1; const mine = (side ? 1 : -1) * along; const g = W.track.wall[side][f.i] - Math.abs(f.d); if (mine === w.s) near = clamp(1 - g / 9, 0, 1); } else for (let q = 2; q <= 11; q += 3) if (W.city.pointBlocked(P.pos.x + sx * w.s * q, P.pos.z + sz * w.s * q, P.pos.y + 1)) { near = 1 - (q - 2) / 12; break; } if (this.roof > 0.5) near = Math.max(near, 0.6); w.k += (near - w.k) * Math.min(1, dt * 16); w.pos.set(P.pos.x + sx * w.s * 4, P.pos.y, P.pos.z + sz * w.s * 4); w.v.put(w.pos, P.vel, w.k * k * 0.75); w.v.occ = w.v.hid = 0; w.h.fl.frequency.value = 500 + rv * 900 + k * 700; if (near > 0.5 && w.was < 0.25 && spd > 24) this._whoosh(w.pos, k * 0.5); w.was = w.k; }
    this._cars(dt, s, P); this._pass(dt, P); this._police(dt, s, P);
    const T = W.track; if (T && T.stands && T.stands.length) { let b = null, bd = 1e9; for (const q of T.stands) { const d = (q.x - P.pos.x) ** 2 + (q.z - P.pos.z) ** 2; if (d < bd) { bd = d; b = q; } } this.cheerK = (this.cheerK || 0) + ((G.cheer ? 1 : 0.4) - (this.cheerK || 0)) * dt; V.set(b.x, (b.y || 0) + 3, b.z); this.crowd.put(V, null, 1); this._to(this.crowdN.g.gain, this.cheerK * (0.8 + 0.25 * Math.sin(t * 1.3))); this._to(this.crowdN2.g.gain, this.cheerK * 0.4 * (0.7 + 0.5 * Math.sin(t * 2.9))); } else this._street(s, P, t);
    this._port(dt, s, P, spd, t);
  }
  /** people at a street race: round the first checkpoint before the lights, at the line at the end */
  _street(s, P, t) {
    const M = s.meet, R = s.R; if (!M || !R) return this.crowd.off(); const e = R.closed ? 0 : R.n - 1, end = s.phase === 'finished' || (s.me.prog > R.L * s.laps - 260), a = end ? { x: R.x[e], z: R.z[e] } : M, k = end ? (s.phase === 'finished' ? 1 : 0.7) : s.phase === 'lights' ? 0.75 : s.phase === 'racing' && s.time < 25 ? 0.9 : s.phase === 'intro' ? 0.5 : 0; if (!k) return this.crowd.off();
    this.cheerK = (this.cheerK || 0) + (k - (this.cheerK || 0)) * 0.03; V.set(a.x, P.pos.y + 1.4, a.z); this.crowd.put(V, null, 0.9); this._to(this.crowdN.g.gain, this.cheerK * (0.6 + 0.22 * Math.sin(t * 1.3))); this._to(this.crowdN2.g.gain, this.cheerK * 0.24 * (0.7 + 0.5 * Math.sin(t * 2.9)));
  }
  /** what only the old port sounds like */
  _port(dt, s, P, spd, t) {
    const W = G.world, on = W.where === 'port', p = P.pos; const lane = Math.min(this.wall[0].k, this.wall[1].k); this._to(this.slap.gain, on ? clamp(lane * 1.3 - 0.25, 0, 1) * 0.42 * (1 - this.roof) : 0, 0.12);
    const st = on && P.grounded ? W.city.gm.styleAt(p.x, p.z) : -1, sg = st === 12 && W.city.gm.road(p.x, p.z) < 0 ? clamp(spd / 26, 0, 1) : 0; this._to(this.sett.g.gain, sg * 0.34); this._to(this.settG.gain, sg * 0.26); this._to(this.settO.frequency, clamp(spd / 0.62, 4, 62)); this._to(this.sett.fl.frequency, 110 + spd * 3.4);
    const sh = on ? shore(p.x, p.z) : 99, w = clamp(1 - Math.abs(sh) / 42, 0, 1) * clamp(1.15 - spd / 34, 0.15, 1), sw = 0.62 + 0.38 * Math.sin(t * 0.83) * Math.sin(t * 0.31 + 1); this._to(this.lap.g.gain, w * 0.16 * sw, 0.2); this._to(this.lap2.g.gain, w * 0.035 * (0.4 + 0.6 * Math.max(0, Math.sin(t * 1.9 + Math.sin(t * 0.7) * 2))), 0.12);
    if (!on || s.phase === 'intro' || s.phase === 'lights') return; if ((this.hornT = (this.hornT ?? 24) - dt) < 0) { this.hornT = 95 + Math.random() * 90; this.play('ship', 1, V.set(430, 14, 300)); }
    // the big bell of the basilica: far off everywhere, close by on the square
    const q = Math.hypot(p.x + 5, p.z - 5); if ((this.bellT = (this.bellT ?? 40) - dt) < 0) { this.bellT = 80 + Math.random() * 70; if (q < 620) for (let i = 0; i < 3; i++) setTimeout(() => { if (!this.quiet) this.play('bell', 1, V.set(0, 45, 5)); }, i * 2600); }
  }
  /** the nearest few keep a voice each. A voice only changes car when its own has gone away */
  _assign(pool, list, set) { const n = Math.min(pool.length, list.length); for (const v of pool) { v.keep = false; if (v.of) for (let i = 0; i < n; i++) if (list[i].o === v.of) { v.keep = true; list[i].used = true; v.it = list[i]; break; } } for (let i = 0; i < n; i++) if (!list[i].used) { const v = pool.find((q) => !q.keep); if (!v) break; v.keep = true; v.of = list[i].o; v.it = list[i]; set(v, list[i].o); } for (const v of pool) if (!v.keep) v.off(); }
  _list(src, P, max, filt) { const L = this._L || (this._L = []); L.length = 0; for (const o of src) { if (filt && !filt(o)) continue; const p = o.car ? o.car.pos : o.vis; const d = (p.x - this.ear.x) ** 2 + (p.z - this.ear.z) ** 2; if (d < max * max) { const e = o._snd || (o._snd = { o }); e.d = d; e.used = false; L.push(e); } } L.sort((a, b) => a.d - b.d); return L; }
  _cars(dt, s, P) { this._assign(this.cars, this._list(s.drivers.concat(s.cops ? G.police.units : []), P, 210, (r) => !r.isPlayer && !r.car.frozen), (v, r) => v.e.set(r.car.spec.cyl)); for (const v of this.cars) if (v.of) { const c = v.of.car, d = v.put(c.pos, c.vel, 1.35), ld = clamp(c.input.throttle, 0, 1); v.e.update(c.rpm, ld, 0.4 + 0.5 * ld, d); this._to(v.sk.g.gain, c.speed > 6 ? Math.max(0, c.slip - 0.3) * 0.9 : 0); v.sk.fl.frequency.value = 1150 * d; } else v.e.update(2000, 0, 0); }
  _pass(dt, P) { if (G.world.track) { for (const v of this.pass) v.off(); return; } this._assign(this.pass, this._list(G.world.traffic.cars, P, 60, (c) => c.mode === 'drive' && !c.off), () => {}); for (const v of this.pass) if (v.of) { const c = v.of, sp = c.speed, vx = v.tv || (v.tv = { x: 0, z: 0 }); vx.x = Math.sin(c.visYaw) * sp; vx.z = Math.cos(c.visYaw) * sp; const d = v.put(c.vis, vx, 0.9); this._to(v.h.g.gain, clamp(sp / 16, 0.08, 1) * 0.6); v.h.fl.frequency.value = 480 * d; v.o.frequency.value = (48 + sp * 2.6) * d; } }
  _police(dt, s, P) {
    const pol = G.police, act = s.cops && pol.state !== 'calm'; if (act) this._assign(this.sirens, this._list(pol.units, P, 420, (u) => !u.block || u.car.pos.distanceTo(P.pos) < 80), () => {}); else for (const v of this.sirens) v.off();
    for (const v of this.sirens) if (act && v.of) { v.t += dt; const c = v.of.car, d = v.put(c.pos, c.vel, s.arrest ? Math.max(0, 0.5 - s.arrest.t * 0.3) : 0.5, 1.5), near = c.pos.distanceTo(P.pos) < 28, f = near ? 720 + 520 * ((v.t * 3.2) % 1) : 860 + 420 * Math.sin(v.t * 1.5); for (const [o, k] of v.o) o.frequency.setTargetAtTime(f * k * d, this.ctx.currentTime, 0.012); }
    const h = pol.heli; if (act && h && h.on) this.heli.put(h.pos, h.vel || null, 2.4, 0); else this.heli.off();
  }
  silence() { if (!this.ctx) return; this.quiet = true; for (const n of [this.engG, this.wet, ...[...this.sq, this.wind, this.road, this.spray, this.nos, this.scr, this.rain, this.roofR, this.sett, this.lap, this.lap2].map((h) => h.g), this.slap, this.settG]) this._to(n.gain, 0, 0.06); for (const v of [...this.cars, ...this.pass, ...this.sirens, this.heli, this.crowd, ...this.wall.map((w) => w.v)]) v.off(); }

  // ---------- one shots ----------
  _env(node, to, vol, a, d, at = 0) { const c = this.ctx, g = c.createGain(), t = c.currentTime + at; g.gain.setValueAtTime(SIL, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(SIL, t + a + d); node.connect(g).connect(to); node.start(t, node.buffer ? Math.random() : undefined); node.stop(t + a + d + 0.05); return g; }
  _n(to, type, f, q, vol, a, d, at = 0, f2 = 0) { const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, c.currentTime + at); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, c.currentTime + at + a + d); fl.connect(to); this._env(s, fl, vol, a, d, at); }
  _o(to, type, f, vol, a, d, at = 0, f2 = 0) { const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, c.currentTime + at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, c.currentTime + at + a + d); this._env(o, to, vol, a, d, at); }
  _at(pos, vol = 1) { if (!pos) return this.own1; const v = this.shots[this.si++ % 8]; v.hid = this.behind(pos, 0.6) ? 1 : 0; v.occ = v.hid; v.n = 1; v.put(pos, null, vol); return v.in; }
  _whoosh(pos, vol) { this._n(this._at(pos, 1), 'bandpass', 500, 0.8, vol, 0.05, 0.22, 0, 1700); }
  _blow(k) { for (let i = 0; i < 4; i++) this._n(this.own1, 'bandpass', 3400 - i * 380, 1.4, 0.16 * k * (1 - i * 0.18), 0.008, 0.07, i * 0.062); }
  shift(r, pop) { if (!this.ctx || this.quiet) return; const to = r.isPlayer ? this.own1 : this._at(r.car.pos, 0.8); this._o(to, 'triangle', 120, 0.3, 0.003, 0.05, 0, 60); this._n(to, 'bandpass', 2400, 2, 0.1, 0.002, 0.03); if (pop) for (let i = 0; i < 2 + Math.random() * 3; i++) { const at = 0.03 + i * 0.05 + Math.random() * 0.03; this._n(to, 'lowpass', 900 + Math.random() * 900, 1, 0.75, 0.002, 0.05, at, 200); this._o(to, 'sine', 160, 0.5, 0.002, 0.05, at, 70); } }
  play(name, vol = 1, pos) {
    if (!this.ctx) return; const c = this.ctx, U = this.ui, to = this._at(pos, 1);
    switch (name) {
      case 'ui': this._n(U, 'bandpass', 2600, 3, 0.5 * vol, 0.001, 0.028); this._o(U, 'triangle', 520, 0.16, 0.001, 0.035); break;
      case 'ok': this._o(U, 'triangle', 392, 0.4, 0.002, 0.1); this._o(U, 'triangle', 587, 0.4, 0.002, 0.16, 0.055); this._n(U, 'bandpass', 1800, 2, 0.5, 0.001, 0.03); break;
      case 'back': this._o(U, 'triangle', 440, 0.35, 0.002, 0.09); this._o(U, 'triangle', 294, 0.35, 0.002, 0.12, 0.05); break;
      case 'bump': this._o(to, 'sine', 130, 0.9 * vol, 0.002, 0.13, 0, 48); this._n(to, 'lowpass', 1500, 0.8, 0.9 * vol, 0.001, 0.09, 0, 300); break;
      case 'crash': this._o(to, 'sine', 100, 1.1 * vol, 0.002, 0.3, 0, 34); this._n(to, 'lowpass', 3800, 0.7, 1.2 * vol, 0.001, 0.32, 0, 260); for (let i = 0; i < 7; i++) this._o(to, 'triangle', 1500 + Math.random() * 3800, 0.09 * vol, 0.001, 0.08 + Math.random() * 0.2, 0.02 + Math.random() * 0.22); this._n(to, 'highpass', 5200, 0.8, 0.35 * vol, 0.004, 0.42, 0.05); break;
      case 'nitro': this._n(to, 'bandpass', 700, 0.8, 0.7, 0.03, 0.4, 0, 4200); this._o(to, 'sine', 70, 0.8, 0.01, 0.35, 0, 38); break;
      case 'thunder': this._n(to, 'lowpass', 240, 0.7, 1.0 * vol, 0.25, 2.4, 0.5, 60); this._o(to, 'sine', 46, 0.5 * vol, 0.3, 1.8, 0.6, 30); break;
      case 'whoosh': this._n(to, 'bandpass', 500, 0.7, 1.1 * vol, 0.06, 0.25, 0, 1500); break;
      case 'beep': this._o(U, 'square', 440, 0.28, 0.004, 0.26); this._o(U, 'sine', 440, 0.5, 0.004, 0.26); break;
      case 'go': this._o(U, 'square', 880, 0.28, 0.004, 0.6); this._o(U, 'sine', 880, 0.5, 0.004, 0.6); break;
      case 'lap': [659, 988].forEach((f, i) => { this._o(U, 'triangle', f, 0.55 * vol, 0.004, 0.3, i * 0.09); this._o(U, 'sine', f * 2, 0.14, 0.004, 0.36, i * 0.09); }); break;
      case 'checkpoint': this._o(U, 'triangle', 784, 0.5 * vol, 0.003, 0.18); break;
      case 'place': this._o(U, 'triangle', 523, 0.4 * vol, 0.003, 0.09); this._o(U, 'triangle', 698, 0.4 * vol, 0.003, 0.12, 0.06); break;
      case 'land': this._o(this.own1, 'sine', 82, 1 * vol, 0.002, 0.2, 0, 34); this._n(this.own1, 'lowpass', 700, 1, 0.9 * vol, 0.002, 0.14); break;
      case 'shift': this._n(U, 'bandpass', 2200, 2, 0.5, 0.001, 0.03); break;
      case 'ship': for (const [f, v] of [[87, 1], [110, 0.75], [131, 0.4]]) { this._o(to, 'sawtooth', f, 0.16 * v * vol, 0.5, 3.4); this._o(to, 'sine', f, 0.9 * v * vol, 0.5, 3.6); } break;
      case 'bell': for (const [f, v, d] of [[110, 0.9, 5.5], [220, 0.8, 4.2], [262, 0.5, 3.2], [330, 0.34, 2.6], [440, 0.3, 2], [587, 0.12, 1.2]]) this._o(to, 'sine', f, v * 1.6 * vol, 0.006, d); this._n(to, 'lowpass', 900, 0.8, 0.3 * vol, 0.002, 0.05); break;
      case 'unlock': [440, 554, 659, 880].forEach((f, i) => this._o(U, 'triangle', f, 0.4, 0.005, 0.4, i * 0.08)); break;
      case 'spotted': for (let i = 0; i < 2; i++) { this._n(U, 'bandpass', 1700, 1.2, 0.8 * vol, 0.004, 0.09, i * 0.16); this._o(U, 'square', 1240, 0.09 * vol, 0.002, 0.07, i * 0.16); } break;
      case 'win': [392, 494, 587, 784, 988].forEach((f, i) => { this._o(U, 'sawtooth', f, 0.13, 0.01, i > 3 ? 1.2 : 0.35, i * 0.11); this._o(U, 'triangle', f, 0.4, 0.01, i > 3 ? 1.3 : 0.4, i * 0.11); }); break;
      case 'lose': [392, 349, 294].forEach((f, i) => this._o(U, 'triangle', f, 0.45, 0.01, 0.55, i * 0.19)); break;
    } void c;
  }
  _honk(to, i, len = 0.42) { const S = [[[415, 523], 'sawtooth'], [[294, 370, 440], 'sawtooth'], [[233, 294, 349, 466], 'square'], [[740, 932], 'square'], [[196, 247], 'sawtooth']][i % 5], c = this.ctx, f = c.createBiquadFilter(), o = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.6; o.gain.value = 0.9; f.connect(o).connect(to); if (i === 2) S[0].forEach((q, k) => this._o(f, S[1], q * 1.5, 0.35, 0.008, 0.16, k * 0.13)); else for (const q of S[0]) this._o(f, S[1], q, 0.4, 0.012, len); }
  horn(r) { if (!this.ctx) return; const l = r.look || {}; this._honk(r.isPlayer ? this.own1 : this._at(r.car.pos, 1), r.isPlayer ? (G.save.look[G.save.car] || {}).horn || 0 : l.horn || 0); }
  hornSample(i) { if (this.ctx) this._honk(this.ui, i); }
  /** a car in traffic loses its temper */
  honkAt(pos) { if (this.ctx && !this.quiet) this._honk(this._at(pos, 0.8), Math.floor(Math.random() * 2), 0.3 + Math.random() * 0.3); }
  arrest() { if (!this.ctx) return; for (let i = 0; i < 2; i++) this._n(this.ui, 'bandpass', 1900, 1.4, 0.6, 0.004, 0.1, 1.4 + i * 0.2); for (const at of [3.7, 4.05]) for (let k = 0; k < 7; k++) { this._n(this.ui, 'highpass', 3600, 2, 0.5, 0.001, 0.02, at + k * 0.028); this._o(this.ui, 'triangle', 2600 + k * 90, 0.12, 0.001, 0.03, at + k * 0.028); } }

  // ---------- radio ----------
  /** 'menu' or 'drive' */
  music(m) { if (this.mode === m) return; this.mode = m; if (this.ctx && this.own) this._music(true); }
  _music(fresh) {
    const own = this.own || []; if (this.mode === 'menu' && !own.length) return this._load('./music/menu.m4a', null, true); const list = own.length ? own.map((f) => ['./music/own/' + encodeURIComponent(f), f.replace(/\.[^.]+$/, '')]) : SONGS.map(([f, n]) => [`./music/${f}.m4a`, n]); if (!this.order.length || (fresh && this.order.n !== list.length)) { this.order = list.map((_, i) => i).sort(() => Math.random() - 0.5); this.order.n = list.length; this.i = 0; } const [src, name] = list[this.order[this.i % this.order.length]]; this._load(src, name, false);
  }
  next() { if (!this.ctx || (this.mode === 'menu' && !(this.own || []).length)) return; this.i++; if (this.i >= this.order.length) this.i = 0; this._n(this.ui, 'bandpass', 1500, 0.7, 0.35, 0.01, 0.16); this._music(false); }
  _load(src, name, loop) {
    if (!this.el) { this.el = new Audio(); this.el.preload = 'auto'; this.ctx.createMediaElementSource(this.el).connect(this.musicF); this.el.onended = () => { this.i++; if (this.mode) this._music(false); }; this.el.onerror = () => { if (this.bad++ < 6 && this.mode !== 'menu') { this.i++; this._music(false); } }; this.bad = 0; } if (this.src === src) return; this.src = src; const e = this.el, g = this.musicG.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.07); clearTimeout(this.lt); this.lt = setTimeout(() => { e.src = src; e.loop = loop; e.play().catch(() => {}); this._to(g, this.vm * 0.62, 0.15); if (name && G.hud) G.hud.nowPlaying(name); }, 260);
  }
  duck(on) { if (this.ctx) this._to(this.musicF.frequency, on ? 520 : 20000, 0.1); }
}
