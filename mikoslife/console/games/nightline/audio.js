// NIGHTLINE: everything you hear. Other cars, sirens, horns and walls stand where they are (HRTF), bend in pitch as they pass,
// fall off with distance and go dull behind a building. Music comes from the car radio.
// Every sound is a recording (sfx/CREDITS.md), kept in one file, sfx/real.bin.
import * as THREE from 'three';
import { G, clamp } from './g.js';
import { Engine, voiceOf, REC } from './engine.js';
import { shore } from './net.js';
export const SONGS = [['sodium', 'Sodium'], ['secondgear', 'Second Gear'], ['wetgrip', 'Wet Grip'], ['lastferry', 'Last Ferry'], ['halcyon172', 'Halcyon 172']];
const V = new THREE.Vector3(), F = new THREE.Vector3(), LV = new THREE.Vector3(), C = 343;
const SIREN = 660; // played at its own speed when it should say this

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

// what the game calls it: [recording, how loud, where (menu, your car, or a place in the world), how much it varies]
const SAY = {
  ui: ['ui', 1, 'ui', 0.1], ok: ['ok', 1, 'ui'], back: ['back', 1, 'ui'], beep: ['beep', 1.7, 'ui'], go: ['go', 1.6, 'ui'], lap: ['lap', 1.4, 'ui'], checkpoint: ['checkpoint', 1, 'ui'], place: ['place', 1, 'ui'], unlock: ['unlock', 1, 'ui'], win: ['win', 1, 'ui'], lose: ['lose', 1, 'ui'], spotted: ['spotted', 1, 'ui'], shift: ['clunk', 0.4, 'ui', 0.1],
  bump: ['bump', 1, 0, 0.16], crash: ['crash', 1, 0, 0.12], nitro: ['nitro', 1], thunder: ['thunder', 1], whoosh: ['whoosh', 1, 0, 0.2], land: ['land', 1, 'own', 0.12], ship: ['ship', 3], bell: ['bell', 4],
};

export class AudioSys {
  constructor() { this.ctx = null; this.vm = 0.6; this.vs = 0.85; this.ear = new THREE.Vector3(); this.mode = null; this.el = null; this.quiet = true; this.own = null; this.roof = 0; this.order = []; fetch('./music/own/list.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((l) => { this.own = Array.isArray(l) ? l : []; if (this.ctx && this.mode) this._music(true); }); }
  /** browsers only let sound start after a key or a click */
  wake(opts) { if (opts) { this.vm = opts.music; this.vs = opts.sfx; } if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); if (this.el && this.el.paused && this.mode) this.el.play().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this._build(new AC()); if (this.mode && this.own) this._music(true); }
  _build(ctx) {
    this.ctx = ctx; const G1 = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }; const lim = this.lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.16; lim.connect(ctx.destination);
    this.sfx = G1(this.vs, lim); this.world = G1(1, this.sfx); this.own1 = G1(1, this.sfx); this.ui = G1(0.55, this.sfx); this.musicG = G1(this.vm * 0.62, lim); this.musicF = ctx.createBiquadFilter(); this.musicF.type = 'lowpass'; this.musicF.frequency.value = 20000; this.musicF.connect(this.musicG);
    this.beds = []; this.ready = this._unpack();
    { const n = Math.round(ctx.sampleRate * 1.9), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * (0.75 - 0.6 * t); d[i] = l * Math.exp(-t * 5.5); } for (const [ms, a] of [[17, 0.7], [29, 0.55], [47, 0.4], [71, 0.3]]) d[Math.round((ms + c * 5) * ctx.sampleRate / 1000)] += a; } const cv = ctx.createConvolver(); cv.buffer = b; this.wet = G1(0, cv); cv.connect(this.sfx); this.world.connect(this.wet); this.own1.connect(this.wet); } // concrete tube
    // stone lanes: a few hard answers from the walls and nothing after them
    { const n = Math.round(ctx.sampleRate * 0.5), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * 0.35; d[i] = l * 0.5 * Math.exp(-t * 9); } for (const [ms, a] of [[23, 0.6], [44, 0.42], [68, 0.3], [97, 0.2]]) d[Math.round((ms + c * 7) * ctx.sampleRate / 1000)] += a; } const cv = ctx.createConvolver(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; cv.buffer = b; this.slap = G1(0, cv); cv.connect(lp).connect(this.sfx); this.world.connect(this.slap); this.own1.connect(this.slap); }
    // granite under the tyres, the river against the quay
    this.sett = this._bed('sett', 0.034); this.settO = ctx.createOscillator(); this.settO.type = 'triangle'; this.settG = G1(0, this.sett.g.gain); this.settO.connect(this.settG); this.settO.start(); this.lap = this._bed('quay', 0.09); this.lap2 = this._bed('quay', 0.15, null, 1.35);
    // your own car: engine, turbo, tyres, wind, nitro
    this.engF = ctx.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.frequency.value = 5000; this.engG = G1(0, this.own1); this.engF.connect(this.engG); this.eng = new Engine(ctx, this.engF, true); this.turbo = this._bed('spool', 0.4, this.engG);
    this.sq = [this._bed('screech', 0.05), this._bed('scream', 0.048), this._bed('scrub', 0.085)]; this.wind = this._bed('wind', 0.12); this.road = this._bed('road', 0.075); this.spray = this._bed('spray', 0.5); this.nos = this._bed('nos', 0.26); this.scr = this._bed('metal', 0.17); this.rain = this._bed('rain', 0.5); this.roofR = this._bed('roof', 0.3);
    this.wall = [-1, 1].map((s) => { const v = new Voice(this, 4, 1), h = this._bed('wind', 0.16, v.in, 1.2); h.g.gain.value = 1; return { v, h, s, pos: new THREE.Vector3(), k: 0, was: 0 }; });
    this.cars = Array.from({ length: 6 }, () => { const v = new Voice(this, 6, 1.1); v.e = new Engine(ctx, v.in, false); v.sk = this._bed('screech', 0.055, v.in); return v; });
    this.pass = Array.from({ length: 4 }, () => { const v = new Voice(this, 5, 1.5); v.h = this._bed('road', 0.12, v.in, 1.6); v.o = this._bed('e4_1b', 0.07, v.in); v.o.g.gain.value = 1; return v; });
    this.sirens = Array.from({ length: 3 }, (_, i) => { const v = new Voice(this, 16, 0.9); v.o = this._bed('siren', 0.55, v.in); v.o.g.gain.value = 1; v.t = i * 1.7; return v; });
    this.heli = new Voice(this, 30, 0.9); this._bed('heli', 0.075, this.heli.in).g.gain.value = 1;
    this.crowd = new Voice(this, 26, 1); this.crowdN = this._bed('crowd', 0.17, this.crowd.in); this.crowdN2 = this._bed('cheer', 0.2, this.crowd.in); this.shots = Array.from({ length: 8 }, () => new Voice(this, 8, 1)); this.si = 0;
  }
/** one file: a list of names and sizes, then the recordings one after another */
  async _unpack() {
    const ctx = this.ctx, bin = await (await fetch('./sfx/real.bin')).arrayBuffer(), n = new DataView(bin).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))); let at = 4 + n;
    await Promise.all(list.map(async ([name, size, turn]) => {
      const b = await ctx.decodeAudioData(bin.slice(at, (at += size))), d = b.getChannelData(0); let e = 0; for (let i = 0; i < d.length; i++) e += d[i] * d[i]; const rms = Math.sqrt(e / d.length) || 1;
      if (/^e\d/.test(name)) { const k = (name.endsWith('a') ? 0.2 : 0.17) / rms; for (let i = 0; i < d.length; i++) d[i] *= k; } REC.set(name, { b, rms: /^e\d/.test(name) ? 0.2 : rms, len: turn || b.duration - 0.12 });
    }));
    this.many = {}; for (const name of REC.keys()) { const [, stem, i] = /^(.*?)_?(\d*)$/.exec(name); this.many[stem] = Math.max(this.many[stem] || 0, +i); }
    for (const b of this.beds) b.begin(); return REC.size;
  }
  /** a recording that goes round for ever, at a set strength; `rate` bends it */
  _bed(name, level, to, rate = 1) {
    const c = this.ctx, s = c.createBufferSource(), a = c.createGain(), g = c.createGain(); g.gain.value = 0; s.playbackRate.value = rate; s.connect(a).connect(g).connect(to || this.own1); s.loop = true;
    const h = { s, g, rate: s.playbackRate, begin: () => { const r = REC.get(name) || REC.get(name + '_1'); s.buffer = r.b; s.loopStart = 0.03; s.loopEnd = 0.03 + r.len; a.gain.value = level / r.rms; s.start(0, Math.random() * r.len * 0.9); } }; this.beds.push(h); return h;
  }
  /** play one of the takes of a sound, never the same one twice running */
  _one(stem, to, vol = 1, at = 0, rate = 1, cut = 0) {
    const n = this.many && this.many[stem]; if (!n) return; const L = this.last || (this.last = {}); let i = 1 + Math.floor(Math.random() * n); if (n > 1 && i === L[stem]) i = 1 + (i % n); L[stem] = i;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + at; s.buffer = REC.get(`${stem}_${i}`).b; s.playbackRate.value = rate; g.gain.value = vol; if (cut) { g.gain.setValueAtTime(vol, t + cut); g.gain.linearRampToValueAtTime(0, t + cut + 0.05); s.stop(t + cut + 0.06); } s.connect(g).connect(to); s.start(t);
  }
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
    this._to(this.engG.gain, on * (0.22 + 0.24 * this.load + 0.14 * rv)); this._to(this.engF.frequency, 900 + 5200 * this.load * (0.4 + rv) + 2000 * rv); this.spool = (this.spool || 0) + ((this.load * rv) - (this.spool || 0)) * Math.min(1, dt * (load > 0.5 ? 1.8 : 4)); if (vo.turbo && this.lastLoad > 0.7 && load < 0.2 && this.spool > 0.45) this._blow(vo.turbo * this.spool); this.lastLoad = load; this._to(this.turbo.rate, 1 + this.spool * 1.9); this._to(this.turbo.g.gain, vo.turbo * this.spool * 0.06);
    const sl = P.grounded && spd > 4 ? Math.max(0, P.slip - 0.22) * 1.2 : 0, wet = W.wx.wet || 0, k = clamp(spd / 60, 0, 1.2), jit = 1 + Math.sin(t * 17) * 0.03; this._to(this.sq[0].g.gain, sl * 0.85 * (1 - wet * 0.75)); this._to(this.sq[1].g.gain, sl * sl * 0.7 * (1 - wet * 0.8)); this._to(this.sq[2].g.gain, sl * (0.14 + wet * 0.3)); this._to(this.sq[0].rate, (0.86 + spd * 0.005) * jit); this._to(this.sq[1].rate, (0.9 + spd * 0.005) / jit);
    this._to(this.wind.g.gain, k * k * 0.3); this._to(this.wind.rate, 0.75 + k * 0.6); this._to(this.road.g.gain, P.grounded ? k * 0.55 : 0); this._to(this.spray.g.gain, P.grounded ? wet * k * 0.06 : 0); this._to(this.nos.g.gain, P.nitroOn ? 0.28 : 0, 0.03); this._to(this.scr.g.gain, P.scrape * 0.4, 0.02);
    const r = W.wx.rain * (1 - this.roof); this._to(this.rain.g.gain, r * 0.045); this._to(this.roofR.g.gain, r * 0.035);
    // ---- walls: your own noise coming back from the side it is on ----
    const sx = Math.cos(P.yaw), sz = -Math.sin(P.yaw); for (const w of this.wall) { let near = 0; if (W.track) { const f = W.track.near(P.pos.x, P.pos.z), side = f.d > 0 ? 1 : 0, along = Math.sign(W.track.R.tx[f.i] * Math.sin(P.yaw) + W.track.R.tz[f.i] * Math.cos(P.yaw)) || 1; const mine = (side ? 1 : -1) * along; const g = W.track.wall[side][f.i] - Math.abs(f.d); if (mine === w.s) near = clamp(1 - g / 9, 0, 1); } else for (let q = 2; q <= 11; q += 3) if (W.city.pointBlocked(P.pos.x + sx * w.s * q, P.pos.z + sz * w.s * q, P.pos.y + 1)) { near = 1 - (q - 2) / 12; break; } if (this.roof > 0.5) near = Math.max(near, 0.6); w.k += (near - w.k) * Math.min(1, dt * 16); w.pos.set(P.pos.x + sx * w.s * 4, P.pos.y, P.pos.z + sz * w.s * 4); w.v.put(w.pos, P.vel, w.k * k * 0.75); w.v.occ = w.v.hid = 0; w.h.rate.value = 0.8 + rv * 0.5 + k * 0.4; if (near > 0.5 && w.was < 0.25 && spd > 24) this._whoosh(w.pos, k * 0.5); w.was = w.k; }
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
    const st = on && P.grounded ? W.city.gm.styleAt(p.x, p.z) : -1, sg = st === 12 && W.city.gm.road(p.x, p.z) < 0 ? clamp(spd / 26, 0, 1) : 0; this._to(this.sett.g.gain, sg * 0.34); this._to(this.settG.gain, sg * 0.26); this._to(this.settO.frequency, clamp(spd / 0.62, 4, 62)); this._to(this.sett.rate, 0.75 + spd * 0.022);
    const sh = on ? shore(p.x, p.z) : 99, w = clamp(1 - Math.abs(sh) / 42, 0, 1) * clamp(1.15 - spd / 34, 0.15, 1), sw = 0.62 + 0.38 * Math.sin(t * 0.83) * Math.sin(t * 0.31 + 1); this._to(this.lap.g.gain, w * 0.16 * sw, 0.2); this._to(this.lap2.g.gain, w * 0.035 * (0.4 + 0.6 * Math.max(0, Math.sin(t * 1.9 + Math.sin(t * 0.7) * 2))), 0.12);
    if (!on || s.phase === 'intro' || s.phase === 'lights') return; if ((this.hornT = (this.hornT ?? 24) - dt) < 0) { this.hornT = 95 + Math.random() * 90; this.play('ship', 1, V.set(430, 14, 300)); }
    // the big bell of the basilica: far off everywhere, close by on the square
    const q = Math.hypot(p.x + 5, p.z - 5); if ((this.bellT = (this.bellT ?? 40) - dt) < 0) { this.bellT = 80 + Math.random() * 70; if (q < 620) for (let i = 0; i < 3; i++) setTimeout(() => { if (!this.quiet) this.play('bell', 1, V.set(0, 45, 5)); }, i * 2600); }
  }
  /** the nearest few keep a voice each. A voice only changes car when its own has gone away */
  _assign(pool, list, set) { const n = Math.min(pool.length, list.length); for (const v of pool) { v.keep = false; if (v.of) for (let i = 0; i < n; i++) if (list[i].o === v.of) { v.keep = true; list[i].used = true; v.it = list[i]; break; } } for (let i = 0; i < n; i++) if (!list[i].used) { const v = pool.find((q) => !q.keep); if (!v) break; v.keep = true; v.of = list[i].o; v.it = list[i]; set(v, list[i].o); } for (const v of pool) if (!v.keep) v.off(); }
  _list(src, P, max, filt) { const L = this._L || (this._L = []); L.length = 0; for (const o of src) { if (filt && !filt(o)) continue; const p = o.car ? o.car.pos : o.vis; const d = (p.x - this.ear.x) ** 2 + (p.z - this.ear.z) ** 2; if (d < max * max) { const e = o._snd || (o._snd = { o }); e.d = d; e.used = false; L.push(e); } } L.sort((a, b) => a.d - b.d); return L; }
  _cars(dt, s, P) { this._assign(this.cars, this._list(s.drivers.concat(s.cops ? G.police.units : []), P, 210, (r) => !r.isPlayer && !r.car.frozen), (v, r) => v.e.set(r.car.spec.cyl)); for (const v of this.cars) if (v.of) { const c = v.of.car, d = v.put(c.pos, c.vel, 1.35), ld = clamp(c.input.throttle, 0, 1); v.e.update(c.rpm, ld, 0.4 + 0.5 * ld, d); this._to(v.sk.g.gain, c.speed > 6 ? Math.max(0, c.slip - 0.3) * 0.9 : 0); v.sk.rate.value = 0.97 * d; } else v.e.update(2000, 0, 0); }
  _pass(dt, P) { if (G.world.track) { for (const v of this.pass) v.off(); return; } this._assign(this.pass, this._list(G.world.traffic.cars, P, 60, (c) => c.mode === 'drive' && !c.off), () => {}); for (const v of this.pass) if (v.of) { const c = v.of, sp = c.speed, vx = v.tv || (v.tv = { x: 0, z: 0 }); vx.x = Math.sin(c.visYaw) * sp; vx.z = Math.cos(c.visYaw) * sp; const d = v.put(c.vis, vx, 0.9); this._to(v.h.g.gain, clamp(sp / 16, 0.08, 1) * 0.6); v.h.rate.value = 1.5 * d; v.o.rate.value = (48 + sp * 2.6) / 90 * d; } }
  _police(dt, s, P) {
    const pol = G.police, act = s.cops && pol.state !== 'calm'; if (act) this._assign(this.sirens, this._list(pol.units, P, 420, (u) => !u.block || u.car.pos.distanceTo(P.pos) < 80), () => {}); else for (const v of this.sirens) v.off();
    for (const v of this.sirens) if (act && v.of) { v.t += dt; const c = v.of.car, d = v.put(c.pos, c.vel, s.arrest ? Math.max(0, 0.5 - s.arrest.t * 0.3) : 0.5, 1.5), near = c.pos.distanceTo(P.pos) < 28, f = near ? 720 + 520 * ((v.t * 3.2) % 1) : 860 + 420 * Math.sin(v.t * 1.5); this._to(v.o.rate, f / SIREN * d, 0.012); }
    const h = pol.heli; if (act && h && h.on) this.heli.put(h.pos, h.vel || null, 2.4, 0); else this.heli.off();
  }
  silence() { if (!this.ctx) return; this.quiet = true; for (const n of [this.engG, this.wet, this.turbo.g, ...[...this.sq, this.wind, this.road, this.spray, this.nos, this.scr, this.rain, this.roofR, this.sett, this.lap, this.lap2].map((h) => h.g), this.slap, this.settG]) this._to(n.gain, 0, 0.06); for (const v of [...this.cars, ...this.pass, ...this.sirens, this.heli, this.crowd, ...this.wall.map((w) => w.v)]) v.off(); }

  // ---------- one shots ----------
  _at(pos, vol = 1) { if (!pos) return this.own1; const v = this.shots[this.si++ % 8]; v.hid = this.behind(pos, 0.6) ? 1 : 0; v.occ = v.hid; v.n = 1; v.put(pos, null, vol); return v.in; }
  _whoosh(pos, vol) { this._one('whoosh', this._at(pos, 1), vol * 0.9); }
  _blow(k) { this._one('blow', this.own1, 0.55 * k, 0, 0.94 + Math.random() * 0.12); }
  shift(r, pop) { if (!this.ctx || this.quiet) return; const to = r.isPlayer ? this.own1 : this._at(r.car.pos, 0.8); this._one('clunk', to, 0.5, 0, 0.95 + Math.random() * 0.1); if (pop) for (let i = 0; i < 2 + Math.random() * 3; i++) this._one('pop', to, 0.75, 0.03 + i * 0.05 + Math.random() * 0.03, 0.9 + Math.random() * 0.25); }
  play(name, vol = 1, pos) {
    if (!this.ctx || !this.many) return; const say = SAY[name]; if (!say) return; const [stem, k, where, wob] = say; const now = this.ctx.currentTime, was = this.when || (this.when = {}); if (now - (was[name] ?? -9) < (name === 'nitro' ? 0.5 : name === 'ui' ? 0.02 : 0.05) && now) return; was[name] = now; this._one(stem, where === 'ui' ? this.ui : where === 'own' ? this.own1 : this._at(pos, 1), vol * k, 0, 1 + (Math.random() - 0.5) * (wob || 0));
  }
  _honk(to, i, len = 0) { this._one('horn' + 'ABCDE'[i % 5], to, 0.9, 0, 1, len && i < 3 ? len : 0); }
  horn(r) { if (!this.ctx) return; const l = r.look || {}; this._honk(r.isPlayer ? this.own1 : this._at(r.car.pos, 1), r.isPlayer ? (G.save.look[G.save.car] || {}).horn || 0 : l.horn || 0); }
  hornSample(i) { if (this.ctx) this._honk(this.ui, i); }
  /** a car in traffic loses its temper */
  honkAt(pos) { if (this.ctx && !this.quiet) this._honk(this._at(pos, 0.8), Math.floor(Math.random() * 2), 0.3 + Math.random() * 0.3); }
  arrest() { if (!this.ctx) return; for (const at of [1.4, 1.62]) this._one('slam', this.ui, 1, at, 0.95 + Math.random() * 0.1); this._one('radio', this.ui, 0.6, 2.7); for (const at of [3.7, 4.05]) this._one('cuffs', this.ui, 1, at); }

  // ---------- radio ----------
  /** 'menu' or 'drive' */
  music(m) { if (this.mode === m) return; this.mode = m; if (this.ctx && this.own) this._music(true); }
  _music(fresh) {
    const own = this.own || []; if (this.mode === 'menu' && !own.length) return this._load('./music/menu.m4a', null, true); const list = own.length ? own.map((f) => ['./music/own/' + encodeURIComponent(f), f.replace(/\.[^.]+$/, '')]) : SONGS.map(([f, n]) => [`./music/${f}.m4a`, n]); if (!this.order.length || (fresh && this.order.n !== list.length)) { this.order = list.map((_, i) => i).sort(() => Math.random() - 0.5); this.order.n = list.length; this.i = 0; } const [src, name] = list[this.order[this.i % this.order.length]]; this._load(src, name, false);
  }
  next() { if (!this.ctx || (this.mode === 'menu' && !(this.own || []).length)) return; this.i++; if (this.i >= this.order.length) this.i = 0; this._one('radio', this.ui, 0.6, 0, 1.2, 0.2); this._music(false); }
  _load(src, name, loop) {
    if (!this.el) { this.el = new Audio(); this.el.preload = 'auto'; this.ctx.createMediaElementSource(this.el).connect(this.musicF); this.el.onended = () => { this.i++; if (this.mode) this._music(false); }; this.el.onerror = () => { if (this.bad++ < 6 && this.mode !== 'menu') { this.i++; this._music(false); } }; this.bad = 0; } if (this.src === src) return; this.src = src; const e = this.el, g = this.musicG.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.07); clearTimeout(this.lt); this.lt = setTimeout(() => { e.src = src; e.loop = loop; e.play().catch(() => {}); this._to(g, this.vm * 0.62, 0.15); if (name && G.hud) G.hud.nowPlaying(name); }, 260);
  }
  duck(on) { if (this.ctx) this._to(this.musicF.frequency, on ? 520 : 20000, 0.1); }
}
