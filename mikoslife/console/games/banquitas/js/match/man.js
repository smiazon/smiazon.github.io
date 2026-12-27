// One footballer: how he moves, carries the ball, and what his body does about it.
import { ZERO, KEYS, NJ, runPose, walkPose, idlePose, readyPose, actPose, joints } from '../art/pose.js';
import '../art/dance.js';
import { SPECIES } from '../art/head.js';
import { L, W, EDGE_X, EDGE_Z } from './pitch.js';
import { R } from './ball.js';
export const TAU = Math.PI * 2, diff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
let uid = 0;
export class Man {
  constructor(m, team, slot, p, kit) { this.m = m; this.team = team; this.slot = slot; this.id = uid++; this.x = this.z = this.vx = this.vz = 0; this.face = 0; this.wx = this.wz = 0; this.ax = this.az = 0; this.phase = Math.random() * 6; this.P = { ...ZERO }; this.S = { ...ZERO }; this.J = new Float64Array(NJ * 3); this.lean = this.push = 0; this.reset(p, kit); }
  reset(p, kit) { this.p = p; this.kit = kit; this.gk = this.slot.pos === 'GK'; this.magic = !!p.magic; this.st = p.magic ? Object.fromEntries(Object.entries(p.st).map(([k, v]) => [k, Math.min(99, v)])) : p.st; this.size = SPECIES[p.look.sp]; this.en = 1; this.action = null; this.skill = null; this.stun = 0; this.cd = 0; this.tcd = 0; this.think = Math.random() * 0.3; this.mood = 'calm'; this.moodT = 0; this.cards = this.cards || 0; this.top = 6.0 + p.st.pac * 0.033 + (this.gk ? -0.4 : 0) + (p.magic ? 1.35 : 0); this.top *= this.m.rule?.pace || 1; this.goals = 0; this.shots = 0; this.passes = 0; this.passOk = 0; this.wins = 0; this.saves = 0; this.touch = 0; this.runT = 0; this.jock = false; this.charge = 0; this.hold = false; }
  get cos() { return Math.cos(this.face); } get sin() { return Math.sin(this.face); }
  has() { return this.m.ball.owner === this; }
  busy() { return !!this.action || !!this.skill || this.stun > 0; }
  act(type, dur, o) { this.action = { type, t: 0, dur, ...o }; }
  feel(mood, t) { this.mood = mood; this.moodT = t; }
  dist(x, z) { return Math.hypot(this.x - x, this.z - z); }

  update(dt, time) {
    this.cd -= dt; this.tcd -= dt; this.moodT -= dt; if (this.moodT < 0) this.mood = 'calm'; const own = this.has(); let sp = Math.hypot(this.vx, this.vz);
    if (this.skill) this.doSkill(dt); else if (this.action) this.doAction(dt); else if (this.stun > 0) { this.stun -= dt; const k = Math.max(0, 1 - 5 * dt); this.vx *= k; this.vz *= k; }
    else {
      const me = this === this.m.me, h = me ? this.m.help : 0, wl = Math.hypot(this.wx, this.wz), tired = this.en > 0.35 ? 1 : 0.8 + 0.57 * this.en; let top = this.top * (this.team === 1 ? this.m.lvl([0.88, 0.94, 0.98, 1.02]) : 1) * (this.sprint ? tired : 0.62 + (me ? h * 0.18 : 0)); if (own) top *= (this.sprint ? 0.9 + this.st.dri * 0.0006 : 0.92) + (me ? h * 0.05 : 0); if (this.jock) top = Math.min(top, 3.9); if (this.team === 1 && this.m.human) top *= [0.93, 0.98, 1.0, 1.03][this.m.diff]; if (own && this.m.n < 3 && !this.magic) top *= this.m.n === 1 ? 0.84 : 0.92;/* a short pitch: with the ball at his feet nobody just runs away */ if (this.charge) top *= 0.72 + h * 0.2;
      const k = wl > 0.04 ? top * Math.min(1, wl) / wl : 0, tx = this.wx * k, tz = this.wz * k, dx = tx - this.vx, dz = tz - this.vz, dl = Math.hypot(dx, dz), acc = (wl > 0.04 ? 13 + this.st.pac * 0.06 : 15) * (own ? 0.86 : 1) * (0.8 + 0.2 * tired) * (1 + h * 0.45), st = Math.min(dl, acc * dt); if (dl > 0) { this.vx += dx / dl * st; this.vz += dz / dl * st; }
      let want = this.face; sp = Math.hypot(this.vx, this.vz); if (this.jock || (this.watch && sp < 3.2)) want = Math.atan2(this.m.ball.z - this.z, this.m.ball.x - this.x); else if (wl > 0.1) want = Math.atan2(this.wz, this.wx); const d = diff(this.face, want), rate = (own ? 7.2 + this.st.dri * 0.045 : 10.5) * (sp > 6.5 ? 0.62 + h * 0.25 : 1) * (1 + h * 0.35); this.face += Math.sign(d) * Math.min(Math.abs(d), rate * dt);
    }
    sp = Math.hypot(this.vx, this.vz); const hard = this.sprint && sp > 5; if (this.magic) this.en = 1; else if (!this.gk) this.en = clamp(this.en + (hard ? -0.0105 * (this === this.m.me ? 1 - this.m.help * 0.5 : 1) * (1.5 - this.st.phy / 140) : 0.0022) * dt * this.m.drain, 0, 1);
    this.x += this.vx * dt; this.z += this.vz * dt; const bx = L / 2 + EDGE_X, bz = W / 2 + EDGE_Z; this.x = clamp(this.x, -bx, bx); this.z = clamp(this.z, -bz, bz);
    if (this.has() && !this.skill && !this.hold && !this.still) this.dribble(dt); if (this.still && !this.action) this.still = false; if (this.hold && this.has()) { const b = this.m.ball; b.x = this.x + this.cos * 0.38; b.z = this.z + this.sin * 0.38; b.y = 1.12; }
  }
  /** the ball runs a little ahead of him and he knocks it on, further the faster he goes and the clumsier he is */
  dribble(dt) {
    const b = this.m.ball, sp = Math.hypot(this.vx, this.vz); this.touch += dt * (1.3 + sp * 0.32); const wave = Math.max(0, Math.sin(this.touch * Math.PI)); if (this.touch % 2 < dt * (1.3 + sp * 0.32) && sp > 2) this.m.fx('touch', this.x); const lead = 0.42 + sp * 0.05 + wave * sp * 0.062 * (1.55 - this.st.dri / 100), s = this.p.foot * 0.09, tx = this.x + this.cos * lead - this.sin * s, tz = this.z + this.sin * lead + this.cos * s, k = 1 - Math.exp(-dt * (13 + this.st.dri * 0.1));
    const nx = b.x + (tx - b.x) * k, nz = b.z + (tz - b.z) * k; b.vx = (nx - b.x) / dt; b.vz = (nz - b.z) / dt; b.vy = 0; b.roll(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.y += (R - b.y) * Math.min(1, dt * 14);
  }
  begin(mv, side) { this.skill = { m: mv, s: side, t: 0, a0: this.face, out: false, done: false }; this.m.onSkill(this, mv); }
  doSkill(dt) {
    const k = this.skill, mv = k.m, b = this.m.ball; k.t += dt; const u = Math.min(1, k.t / mv.dur), s = k.s, [vf, vr] = mv.spd(u, s), q = 0.86 + this.st.pac * 0.0025, c = Math.cos(k.a0), n = Math.sin(k.a0), tx = (c * vf - n * vr) * q, tz = (n * vf + c * vr) * q, e = Math.min(1, dt * 17); this.vx += (tx - this.vx) * e; this.vz += (tz - this.vz) * e; const tc = mv.turnCurve ? mv.turnCurve(u) : u * u * (3 - 2 * u); this.face = k.a0 + mv.turn(s) * tc; k.spin = mv.spin ? mv.spin(u, s) : 0;
    if (b.owner === this && !k.out) { const [bf, bu, br] = mv.ball(u, s), fc = this.cos, fs = this.sin, nx = this.x + fc * bf - fs * br, nz = this.z + fs * bf + fc * br; b.vx = (nx - b.x) / dt; b.vz = (nz - b.z) / dt; b.roll(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.y = Math.max(R, bu); if (mv.release && u >= mv.release.at) { k.out = true; const [f, up, r] = mv.release.vel; b.kick(c * f - n * r * s, up * 0.92, n * f + c * r * s); b.last = this; b.safe = { team: 1 - this.team, until: this.m.time + mv.release.nocatch }; this.cd = 0.15; b.to = { man: this }; } }
    if (!k.done && u >= mv.window[0] && mv.fool > 0) { k.done = true; this.m.fool(this, mv, s); } if (u >= 1) { this.skill = null; if (b.owner === this) b.y = Math.max(R, Math.min(b.y, 0.3)); }
  }
  doAction(dt) {
    const a = this.action, m = this.m; a.t += dt; const u = Math.min(1, a.t / a.dur), slow = (k) => { const q = Math.max(0, 1 - k * dt); this.vx *= q; this.vz *= q; };
    switch (a.type) {
      case 'kick': slow(a.run ? 1.6 : 4.2); if (a.flick && this.has() && !a.done) { const b = m.ball, q = Math.min(1, u / a.at), nx = this.x + this.cos * (0.42 - q * 0.3), nz = this.z + this.sin * (0.42 - q * 0.3); b.roll(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.y = R + 2.15 * Math.sin(Math.min(1, q * 1.12) * Math.PI * 0.62); } else if (this.has() && !a.done && !this.hold && !this.still) { const b = m.ball, s = this.p.foot * 0.12, k = Math.min(1, dt * 16), tx = this.x + this.cos * 0.5 - this.sin * s, tz = this.z + this.sin * 0.5 + this.cos * s; b.x += (tx - b.x) * k; b.z += (tz - b.z) * k; b.y += (R - b.y) * k; } if (!a.done && u >= a.at) { a.done = true; this.still = false; a.fn?.(); } break;
      case 'tackle': slow(2.2); if (!a.done && u >= 0.28) { a.done = true; m.tackle(this, false); } break;
      case 'slide': { const s = Math.max(0, 9.2 * (1 - u * 1.3)); this.vx = this.cos * s; this.vz = this.sin * s; if (u < 0.62 && !a.done) m.tackle(this, true); break; }
      case 'dive': { const s = u < 0.5 ? a.sp : a.sp * Math.max(0, 1 - (u - 0.5) * 6); this.vx = a.dx * s; this.vz = a.dz * s; break; }
      case 'header': case 'throw': case 'gkthrow': slow(3); if (!a.done && u >= (a.at || 0.4)) { a.done = true; a.fn?.(); } break;
      case 'plane': break; case 'fall': slow(3.5); break; default: slow(7);
    }
    if (u >= 1) { const f = a.end; this.action = null; f?.(); }
  }
  /** the body: a pose for what he is doing, eased so nothing snaps */
  pose(dt, time) {
    const P = this.P, sp = Math.hypot(this.vx, this.vz), s = Math.min(1, sp / 8.2), a = this.action, b = this.m.ball; P.spin = 0; this.phase += dt * (sp < 2.2 ? sp * 3.1 : 5.2 + sp * 1.18);
    if (sp > 2.2) runPose(P, this.phase, s, this.sprint && sp > 6.6); else if (sp > 0.25) walkPose(P, this.phase); else if (this.gk && this.m.live && !this.hold) readyPose(P, time + this.id, 0.8); else idlePose(P, time + this.id * 1.7);
    if (this.jock || (this.gk && !this.hold && sp < 4 && this.m.live)) { const k = this.jock ? 1 : 0.5; P.spine = Math.max(P.spine, 0.32 * k); P.kneeL += 0.35 * k; P.kneeR += 0.35 * k; P.hipL += 0.2 * k; P.hipR += 0.2 * k; P.armLs = P.armRs = 0.55; }
    if (this.hold && !a) { P.armL = P.armR = 0.75; P.elbowL = P.elbowR = 1.5; P.armLs = P.armRs = -0.12; }
    let spin = 0; if (this.skill) { const u = Math.min(1, this.skill.t / this.skill.m.dur); this.skill.m.pose(u, this.skill.s, P); spin = this.skill.spin || 0; } else if (a) { const u = Math.min(1, a.t / a.dur); actPose(P, a, u, a.t); if (a.type === 'spin') spin = u < 0.5 ? u * 2 * Math.PI : Math.PI; else if (a.twirl && u < a.at) { const q = u / a.at; spin = q * q * (3 - 2 * q) * TAU; P.air += 0.3 * Math.sin(q * Math.PI); P.armLs = P.armRs = 1.2; } } else if (this.stun > 0) { P.spine = -0.25; P.roll = Math.sin(time * 13) * 0.18; P.armLs = P.armRs = 0.9; P.kneeL = 0.6; } else if (this.charge > 0) { const f = this.p.foot > 0; P[f ? 'hipR' : 'hipL'] = -0.55 * this.charge; P[f ? 'kneeR' : 'kneeL'] = 1.2 * this.charge; P.armLs = P.armRs = 0.45 + this.charge * 0.3; } else if (this.gesture) { const dn = this.gesture[1] === '_'; actPose(P, { type: this.gesture, i: this.di || 0 }, 0.5, dn ? time - (this.m.danceT || 0) : time); if (dn) spin = P.spin; }
    if (this.magic && !a && !this.skill && time - (this.hop || -9) < 0.45) { const q = (time - this.hop) / 0.45; spin = q * q * (3 - 2 * q) * TAU; P.air += 0.28 * Math.sin(q * Math.PI); P.armLs = P.armRs = 1.1; P.kneeL += 0.6 * Math.sin(q * Math.PI); }
    if (this.en < 0.22 && sp < 0.6 && !a && !this.skill && !this.gk && !this.gesture) { P.spine += 0.5; P.armL = P.armR = 0.75; P.elbowL = P.elbowR = 0.2; P.kneeL = P.kneeR = 0.35; P.head -= 0.25; }
    if (dt > 0) { const f = this.face, ax = (this.vx - this.ax) / dt, az = (this.vz - this.az) / dt, sd = -ax * Math.sin(f) + az * Math.cos(f), fw = ax * Math.cos(f) + az * Math.sin(f), k = 1 - Math.exp(-dt * 8); this.ax = this.vx; this.az = this.vz; this.lean += (clamp(sd / 26, -1, 1) - this.lean) * k; this.push += (clamp(fw / 26, -1, 1) - this.push) * k; }
    if (!a && !this.skill && this.gesture && this.gesture[1] === '_') P.look = 0; else if (!a && !this.skill) { P.roll += this.lean * 0.3; P.spine += this.push * 0.24; const y = diff(this.face, Math.atan2(b.z - this.z, b.x - this.x)); P.look = -clamp(y, -1.1, 1.1) * 0.85; } else P.look = 0;
    const S = this.S, q = dt > 0 ? 1 - Math.exp(-dt * (a || this.skill || this.gesture ? 30 : 17)) : 1; for (const k of KEYS) S[k] += (P[k] - S[k]) * q; this.yaw = Math.PI / 2 - this.face - spin;
  }
  bones() { return joints(this.S, this.yaw, this.size, this.J); }
}
