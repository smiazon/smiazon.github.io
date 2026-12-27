// The television picture: the ground, the figures, the cameras, and the replays.
import * as THREE from 'three';
import { openGround } from '../gfx/court.js';
import { fieldOf } from '../gfx/fields.js';
import { Lens, FANS } from './lens.js';
import { Aura } from '../gfx/aura.js';
import { Figures } from '../art/puppets.js';
import { ZERO, NJ, runPose, walkPose, idlePose, actPose, joints, KEYS } from '../art/pose.js';
import { SPECIES } from '../art/head.js';
import { reachSet } from '../art/reach.js';
import { L, W, HL, HW, setPitch } from './pitch.js';
import { Tape } from './tape.js';
import { clamp, diff } from './man.js';
const REF_KIT = { c1: '#26262c', c2: '#e8f03a', pattern: 'plain', shorts: '#26262c', socks: '#26262c', num: '#26262c', trim: '#e8f03a' }, REF_LOOK = { sp: 'owl', coat: 1, style: '', tint: '' }, LINE_LOOK = { sp: 'pigeon', coat: 0, style: '', tint: '' };
const V = new THREE.Vector3(), sm = (u) => u * u * (3 - 2 * u);
export class View {
  constructor(renderer, figs) { this.r = renderer; this.f = figs; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(24, 16 / 9, 0.5, 900); this.pos = new THREE.Vector3(0, 24, 58); this.at = new THREE.Vector3(); this.fov = 24; this.tape = new Tape(); this.shot = { k: 'live' }; this.lookX = this.lookZ = 0; this.lead = 0; this.quat = new THREE.Quaternion(); this.shake = 0; this.men = []; this.lens = new Lens(renderer, figs); }
  async open(o, step) { // {home, away, stand, time, weather, looks}
    this.close(); this.scene.add(this.f.mesh, this.f.shadow); { const F = fieldOf(o.field); setPitch(o.n || 11, F.n ? F : {}); this.st = openGround(o, F); this.court = F.n ? F : null; const q = this.f.smat; q.depthTest = !!this.court; q.polygonOffset = !!this.court; q.polygonOffsetFactor = -2; q.polygonOffsetUnits = -40; } this.scene.add(this.st.group); const T = this.st.T; this.f.lights = o.weather === 'clear' ? T.lights : [[0.1, 0.1, 0.22]]; this.f.u.uTint.value.copy(this.st.tint); this.scene.background = null; await step?.(); await this.f.bake([...o.looks, REF_LOOK, LINE_LOOK, ...FANS], step); this.orange = o.weather === 'snow'; this.fp = { ...ZERO }; this.rJ = new Float64Array(NJ * 3); this.lJ = [new Float64Array(NJ * 3), new Float64Array(NJ * 3)]; this.lm = [{ x: 0 }, { x: 0 }]; this.refB = { x: 0, z: 0, yaw: 0, J: this.rJ, mood: 'calm' }; this.refPh = 0; this.refS = { ...ZERO };
  }
  close() { this.aura?.dispose(); this.aura = null; if (this.st) { this.st.dispose(); this.st = null; this.lens.dispose(); } this.scene.clear(); this.tape.clear(); }
  start(g) { this.g = g; this.aura?.dispose(); this.aura = null; if (g.men.some((m) => m.magic)) this.aura = new Aura(this.scene); this.tape.clear(); this.shot = { k: 'live' }; this.snap = true; }
  /** which way up is, for the hands */
  get dir() { const d = this.cam.getWorldDirection(V), l = Math.hypot(d.x, d.z) || 1; if (this.shot.k === 'live') return [0, -1]; return [d.x / l, d.z / l]; }

  // ---- bodies: pose everybody once, and put them on the tape
  live(dt) {
    const g = this.g, t = g.time; for (const m of g.men) { if (m.off) continue; m.pose(dt, t); m.bones(); } const r = g.ref, P = this.fp, sp = Math.hypot(r.vx, r.vz); this.refPh += dt * (sp < 2.2 ? sp * 3.1 : 5.2 + sp * 1.18); const dead = g.phase === 'dead' && g.pt < 1.1 && g.next && g.next.type !== 'throwin'; if (g.carded && g.carded.t < 0.5) actPose(P, { type: 'card' }, 0.5, t); else if (sp > 2.2) runPose(P, this.refPh, Math.min(1, sp / 8), false); else if (sp > 0.25) walkPose(P, this.refPh); else idlePose(P, t); if (dead && !g.carded) { P.armR = 2.4; P.armRs = 0.3; P.elbowR = 0.2; }
    const S = this.refS, q = 1 - Math.exp(-dt * 14); for (const k of KEYS) S[k] += (P[k] - S[k]) * q; const R = this.refB; R.x = r.x; R.z = r.z; const w = g.carded ? Math.atan2(g.carded.m.z - r.z, g.carded.m.x - r.x) : sp > 1.5 ? Math.atan2(r.vz, r.vx) : Math.atan2(g.ball.z - r.z, g.ball.x - r.x); R.face = (R.face || 0) + diff(R.face || 0, w) * Math.min(1, dt * 7); R.yaw = Math.PI / 2 - R.face; joints(S, R.yaw, SPECIES.owl, this.rJ);
    if (g.n === 11) for (let i = 0; i < 2; i++) { const n = this.lm[i], off = g.offLine(i === 0 ? (g.dir[0] > 0 ? 0 : 1) : (g.dir[0] > 0 ? 1 : 0)) * (i === 0 ? 1 : -1), tx = clamp(off, i ? -L / 2 : 0, i ? 0 : L / 2), dx = tx - n.x, v = clamp(dx * 2, -6, 6); n.x += v * dt; n.ph = (n.ph || 0) + dt * (Math.abs(v) > 0.3 ? 5.2 + Math.abs(v) * 1.1 : 0); if (Math.abs(v) > 2) runPose(P, n.ph, Math.min(1, Math.abs(v) / 8), false); else if (Math.abs(v) > 0.3) walkPose(P, n.ph); else idlePose(P, t + i); P.armR = 0.1; const s = i ? 1 : -1; n.z = s * (W / 2 + 1.3); n.yaw = Math.abs(v) > 0.6 ? (v > 0 ? Math.PI / 2 : -Math.PI / 2) : s < 0 ? 0 : Math.PI; joints(P, n.yaw, SPECIES.pigeon, this.lJ[i]); }
    const B = this.men; B.length = 0; for (const m of g.men) B.push(m); R.off = !g.rule.ref; B.push(R); this.tape.put(t, B, g.ball);
  }

  // ---- cameras. shot: {k, ...}
  cut(s) { this.shot = s; this.shot.t = 0; this.snap = true; }
  camera(dt) {
    const g = this.g, s = this.shot, b = this.view || g.ball; s.t = (s.t || 0) + dt; let px, py, pz, ax, ay, az, fov, ease = 4;
    if (s.k === 'live' && this.court) { // a small pitch: nearer, lower, and most of it in the picture
      const F = this.court, own = g.ball.owner, kind = this.kind || 'broadcast', S = F.span * (kind === 'close' ? 0.8 : kind === 'wide' ? 1.14 : 1), room = Math.max(0, L / 2 + 1.2 - S / 2); this.lead += (clamp((own ? own.vx : g.ball.vx) * 0.4, -3, 3) - this.lead) * Math.min(1, dt * 0.9); const tx = clamp(b.x + this.lead, -room, room), tz = clamp(b.z, -HW, HW) * 0.16, q = this.snap ? 1 : Math.min(1, dt * 2.4); this.lookX += (tx - this.lookX) * q; this.lookZ += (tz - this.lookZ) * q; const D = S * 1.17, e = F.el; px = this.lookX * 0.9; py = 0.5 + Math.sin(e) * D; pz = this.lookZ + Math.cos(e) * D; ax = this.lookX; ay = 0.5; az = this.lookZ + (F.az ?? -1); fov = 27 + Math.min(3, Math.max(0, g.ball.y - 1.5) * 0.4); ease = 6;
    } else if (s.k === 'live') {
      const own = g.ball.owner, vx = own ? own.vx : clamp(g.ball.vx, -16, 16), set = g.phase === 'set' ? g.set : null; this.lead += (clamp(vx * 0.75 + (own ? g.dir[own.team] * 3 : 0), -8, 8) - this.lead) * Math.min(1, dt * 0.9); const kind = this.kind || 'broadcast', tx = clamp(b.x + this.lead, -L / 2 + 10, L / 2 - 10), tz = clamp(b.z, -W / 2, W / 2) * (set && set.type === 'corner' ? 0.5 : 1); let near = this.snap ? 1 : Math.min(1, dt * 2.6); this.lookX += (tx - this.lookX) * near; this.lookZ += (tz - this.lookZ) * near;
      const close = kind === 'close' ? 0.78 : kind === 'wide' ? 1.25 : 1, zoomSet = set && set.type === 'corner' ? 1.12 : set && set.type !== 'kickoff' ? 0.9 : 1; px = this.lookX * 0.86; py = 25.5; pz = 60; ax = this.lookX; ay = 0.4; az = this.lookZ * (this.lookZ > 0 ? 0.62 : 0.5) - 1.5; fov = (20.5 + Math.max(0, -this.lookZ) * 0.03 - Math.max(0, this.lookZ) * 0.02 + Math.min(4, g.ball.y * 0.35)) * close * zoomSet; ease = 6;
    } else if (s.k === 'behind') { const d = g.dir[s.team], gx = d * L / 2, dx = gx - s.x, dz = -s.z, l = Math.hypot(dx, dz) || 1, c = this.court, bk = c ? 5.6 : 11, si = c ? 1.2 : 1.9; px = s.x - dx / l * bk + dz / l * si; pz = s.z - dz / l * bk - dx / l * si; py = c ? 2.7 : 3.9; ax = gx; ay = 1.1; az = 0; fov = c ? 42 : clamp(1050 / (l + 9), 27, 40); ease = 3; if (g.phase !== 'set' && g.ball.shot) { ax = gx * 0.75 + b.x * 0.25; az = b.z * 0.35; } }
    else if (s.k === 'man') { const m = s.man, d = s.d || 6; let a = s.a + s.t * (s.spin || 0.08); const mx = s.tape ? this.rx : m.x, mz = s.tape ? this.rz : m.z; if (this.court) for (let i = 0; i < 16; i++) { const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4; if (Math.abs(mx + Math.cos(q) * d) < HL - 0.25 && Math.abs(mz + Math.sin(q) * d) < HW - 0.25) { a = q; break; } } px = mx + Math.cos(a) * d; pz = mz + Math.sin(a) * d; py = s.h || 1.5; ax = mx; ay = s.y || 1.15; az = mz; fov = s.fov || 30; ease = 7; }
    else if (s.k === 'pan') { const u = sm(Math.min(1, s.t / s.dur)); px = s.a[0] + (s.b[0] - s.a[0]) * u; py = s.a[1] + (s.b[1] - s.a[1]) * u; pz = s.a[2] + (s.b[2] - s.a[2]) * u; ax = s.p[0] + (s.q[0] - s.p[0]) * u; ay = s.p[1] + (s.q[1] - s.p[1]) * u; az = s.p[2] + (s.q[2] - s.p[2]) * u; fov = s.fov + ((s.fov2 || s.fov) - s.fov) * u; ease = 99; }
    else if (s.k === 'goalcam') { const e = s.side; const c = this.court; px = e * (HL + (c ? 1.8 : 5.5)); py = c ? 2.6 : 3.4; pz = c ? Math.min(3.4, HW - 0.8) : 7.5; ax = e * (HL - (c ? L * 0.14 : 14)) * 0.6 + b.x * 0.4; ay = 0.8 + b.y * 0.25; az = b.z * 0.7; fov = 46; ease = 5; }
    else if (s.k === 'rail') { px = clamp(b.x + s.off, -L / 2 - 4, L / 2 + 4); py = 1.7; pz = s.z; ax = b.x; ay = 0.9 + b.y * 0.4; az = b.z; const d = Math.hypot(px - b.x, pz - b.z); fov = clamp(560 / d, 13, 42); ease = 5; }
    else if (s.k === 'lens' || s.k === 'over') { px = s.x; py = s.y; pz = s.z; ax = s.man.x; ay = 1; az = s.man.z; fov = 40; ease = 99; }
    else if (s.k === 'hand') { const m = s.man, u = sm(Math.min(1, s.t / 2.2)), w = s.amp || 0; px = s.x + Math.sin(s.t * 1.7) * 0.05 * w; py = s.y + (Math.sin(s.t * 2.3) * 0.05 + Math.sin(s.t * 7.1) * 0.012) * w; pz = s.z; const D = Math.hypot(m.x - s.x, m.z - s.z) * 0.012 * w; ax = m.x + (Math.sin(s.t * 1.3 + 1) + 0.4 * Math.sin(s.t * 5.3)) * D; ay = 1.15 + (Math.sin(s.t * 1.9) * 0.8 + 0.35 * Math.sin(s.t * 6.1)) * D; az = m.z; fov = s.fov * (1.25 + ((s.zoom || 1) * 1.05 - 1.25) * u); ease = 9; }
    else if (s.k === 'boots') { const m = s.man, q = g.ball, l = Math.hypot(q.x - m.x, q.z - m.z) || 1, c = (q.x - m.x) / l, n = (q.z - m.z) / l, d = 1.75 - s.t * 0.12, e = 0.75; px = q.x + c * e - n * s.side * d; pz = q.z + n * e + c * s.side * d; py = 0.2 + s.t * 0.03; ax = q.x - c * 0.35; ay = 0.42; az = q.z - n * 0.35; fov = 52; ease = 9; }
    else if (s.k === 'ref') { const r = g.ref, m = s.man, l = Math.hypot(m.x - r.x, m.z - r.z) || 1, sp = Math.hypot(r.vx, r.vz), q = Math.max(0, 1 - 4 / l) * Math.min(1, 0.72 + s.t * 0.12); px = r.x + (m.x - r.x) * q; pz = r.z + (m.z - r.z) * q; py = 1.74 + Math.abs(Math.sin(s.t * 6.2)) * 0.05 * Math.min(1, 0.4 + sp * 0.2); ax = m.x + Math.sin(s.t * 3.1) * 0.08; ay = 1.3; az = m.z; fov = 54; ease = 9; }
    else if (s.k === 'orbit') { const a = s.a + s.t * s.spin; px = s.x + Math.cos(a) * s.d; pz = s.z + Math.sin(a) * s.d; py = s.h - s.t * 0.7; ax = s.x; ay = 0; az = s.z; fov = s.fov; ease = 9; }
    else if (s.k === 'dance') { const u = Math.min(1, s.t / 5), a = (s.s || 1) * (0.42 - 0.84 * u); const r = this.court ? Math.max(4, Math.min(7.6, HW - 0.4 - s.z)) : 8.8; px = s.x + Math.sin(a) * r; pz = s.z + Math.cos(a) * r; py = 0.8 + 0.7 * u; ax = s.x; ay = s.all ? 1.75 : 1.5; az = s.z - 0.8; fov = s.all ? 37 : 32; ease = 99; }
    else { px = b.x - s.d * 13; py = 11; pz = b.z * 0.5 + 9; ax = b.x + s.d * 5; ay = 0.5; az = b.z * 0.8; fov = 34; ease = 4; }
    if (this.court && s.k !== 'live') { const q = (this.keepV ||= {}); q.x = px; q.y = py; q.z = pz; this.st.keep(q); px = q.x; py = q.y; pz = q.z; }
    const e = this.snap ? 1 : 1 - Math.exp(-dt * ease); this.snap = false; this.pos.x += (px - this.pos.x) * e; this.pos.y += (py - this.pos.y) * e; this.pos.z += (pz - this.pos.z) * e; this.at.x += (ax - this.at.x) * e; this.at.y += (ay - this.at.y) * e; this.at.z += (az - this.at.z) * e; this.fov += (fov - this.fov) * e;
    const c = this.cam; c.position.copy(this.pos); if (this.shake > 0.001) { this.shake *= Math.exp(-dt * 6); c.position.y += Math.sin(g.time * 70) * this.shake; } c.lookAt(this.at); const asp = c.aspect; c.fov = asp < 1.6 ? this.fov * clamp(1.6 / asp, 1, 1.5) : this.fov; c.updateProjectionMatrix();
  }

  // ---- one frame. tapeT: replay time, or undefined for now
  frame(dt, tapeT) {
    const g = this.g, f = this.f; let ball = g.ball; const rep = tapeT !== undefined; if (rep) { ball = this.tape.seek(tapeT); if (this.shot.man && this.shot.tape) { const m = this.tape.man(this.men.indexOf(this.shot.man)); if (m) { this.rx = m.x; this.rz = m.z; } } } this.view = rep ? ball : null; this.camera(dt); this.st.live = this.shot.k === 'live'; if (!rep && this.shot.k === 'lens') { this.lens.phone(this, dt, ball); return; } if (!rep && this.shot.k === 'over') { this.lens.over(this, dt, ball); return; }
    this.people(this.cam, rep, ball, dt); this.st.update(dt, this.cam, this.mood || 0); this.r.autoClear = true; this.r.setClearColor(0x000000, 1); this.r.render(this.scene, this.cam);
  }
  /** everybody on the pitch, set up for one camera */
  people(cam, rep, ball, dt) {
    const g = this.g, f = this.f; f.begin(cam); const cp = cam.position, tight = cam.fov < 12 ? 40 : 15 * (30 / cam.fov); let slot = 0; const near = this.nearL || (this.nearL = []); near.length = 0;
    const RF = this.men.length - 1; for (let i = 0; i <= RF; i++) { const m = this.men[i]; if (!m || m.off) continue; const d = Math.hypot(m.x - cp.x, m.z - cp.z); near.push(d < tight && this.shot.k !== 'live' ? d : 1e9); } const order = near.length ? [...near].sort((a, b) => a - b)[7] ?? 1e9 : 0; let ni = 0, her = null;
    for (let i = 0; i <= RF; i++) { const m = this.men[i]; if (!m || m.off) continue; const d = near[ni++], q = rep ? this.tape.man(i) : m; if (!q) continue; const o = this.oo?.[i] || ((this.oo ||= [])[i] = {}); if (m.magic) { her = this.her ||= {}; her.x = q.x; her.z = q.z; } o.headScale = g.big || 1; reachSet.head = g.big || 1; o.kit = i === RF ? REF_KIT : m.kit; o.num = i === RF ? 0 : m.num; o.gk = i !== RF && m.gk; o.glove = '#f2f2ee'; o.mood = q.mood; o.time = g.time + i; o.boot = i === RF ? '#26262c' : m.p.boot; o.slot = d < 1e8 && d <= order && slot < 8 ? slot++ : undefined; o.look = rep || i === RF ? 0 : -(m.S.look || 0); const J = rep ? (o.J ||= new Float64Array(NJ * 3)) : q.J; if (rep) J.set(q.J); f.man(i === RF ? REF_LOOK : m.p.look, J, q.x, 0, q.z, q.yaw, o); }
    if (!rep && g.n === 11) for (let i = 0; i < 2; i++) { const n = this.lm[i], o = this.lo?.[i] || ((this.lo ||= [])[i] = { kit: REF_KIT, num: 0, boot: '#26262c' }); o.time = g.time; f.man(LINE_LOOK, this.lJ[i], n.x, 0, n.z, n.yaw, o); }
    f.ball(ball.x, ball.y, ball.z, 0.115 * (this.shot.k === 'live' ? 1.18 : 1), ball.q, this.orange ? '#ff8a2a' : '#fdfcf6', this.orange ? '#7a2a10' : '#22202a');
    if (!rep && this.shot.k === 'live' && g.human && g.me && g.phase !== 'goal' && !g.me.off) { const m = g.me, h = 2.25 * (m.size.tall || 1) + (m.size.neck || 0) * 0.3; f.mark(m.x, h + 0.12 * Math.sin(g.time * 5), m.z, 0.42, '#9be32f'); if (this.hint && this.hint !== m) f.mark(this.hint.x, 2.3, this.hint.z, 0.24, '#f4f6f2'); }
    if (this.aura || her) (this.aura ||= new Aura(this.scene)).update(dt, cam, her, ball, ball.hot || 0);
    f.end();
  }
  size(w, h) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
}
