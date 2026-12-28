// Everybody who comes. Each has a head, a way to stand, one small habit and a voice made of a few tones.
import * as THREE from 'three';
import { V, clamp, lerp, ease, smooth, time, wrapA } from './core.js';
import { Being } from './beings.js';
import { SPOTS, eyeTo } from './flat.js';
import { openAt } from './lines.js';
import { snd } from './sound.js';

export const WHO = {
  pip: { name: 'Pip', shape: 0, kind: 'worker', H: 1.12, tint: '#7cc4ff', foot: '#5a6bff', say: { base: 12, n: 7, pace: .10, len: .12, h2: .1 }, spot: 'ball', float: .10, pace: 1.7 },
  oda: { name: 'Oda', shape: 16, kind: 'aide', legs: 1, H: 1.52, tint: '#ffd84f', foot: '#ff8a4c', say: { base: -5, n: 4, pace: .34, len: .5, h2: .35, vib: .008 }, spot: 'kettle', pace: 1.2 },
  fen: { name: 'Fen', shape: 17, kind: 'aide', legs: 0, H: 1.74, tint: '#5fe6d0', foot: '#2f8fd8', say: { base: -7, n: 5, pace: .22, len: .16, type: 'triangle', h2: 0 }, spot: 'slippers', pace: 1.5 },
  lulu: { name: 'Lulu', shape: 5, kind: 'aide', legs: 3, H: 1.18, tint: '#ff9fd6', foot: '#a06bff', say: { base: 7, n: 5, pace: .15, len: .2, h2: .5 }, spot: 'plant', pace: 1.5 },
  tam: { name: 'Tam', shape: 14, kind: 'aide', legs: 2, H: 1.36, tint: '#cfe4ff', foot: '#8f8bff', say: { base: 0, n: 6, pace: .13, len: .10, vib: .02, h2: .2 }, spot: 'hare', pace: 1.2 },
  iris: { name: 'Iris', shape: 15, kind: 'aide', legs: 0, H: 1.66, tint: '#c79bff', foot: '#ff5fa8', say: { base: -2, n: 3, pace: .42, len: .5, slide: 2, h2: .15 }, spot: 'picture', pace: 1.2 },
  moss: { name: 'Moss', shape: 4, kind: 'worker', H: 1.24, tint: '#a8e6a0', foot: '#2c9a8f', say: { base: -12, n: 3, pace: .6, len: .9, h2: .4, vib: .006 }, spot: 'moon', float: .03, pace: .9 },
  emily: { name: 'Emily', shape: 3, kind: 'aide', legs: 1, H: 1.62, tint: '#ffa9b8', foot: '#ff6a86', say: { base: 5, n: 5, pace: .2, len: .3, h2: .25, vib: .006 }, pace: 1.45, stand: [6.02, 7.78] },
  mark: { name: 'Mark', shape: 13, kind: 'aide', legs: 0, H: 1.80, tint: '#9fd0ff', foot: '#3d6fe8', say: { base: -9, n: 5, pace: .22, len: .3, h2: .3, vib: .004 }, pace: 1.45, stand: [5.98, 8.62] }
};
export class Guest {
  constructor(id, scene, flat) { const w = WHO[id]; Object.assign(this, { id, w, flat, name: w.name }); this.b = new Being(id, w); this.b.u.alpha.value = 0; this.b.want.alpha = 0; this.on = false; this.path = []; this.v = 0; this.yaw = 0; this.home = false; this.where = 'out'; this.talkT = 0; this.t = Math.random() * 9; this.fade = 1; scene.add(this.b.group); this.b.group.visible = false; }
  get pos() { return this.b.pos; } get H() { return this.b.H; } get here() { return this.b.here; }
  show(p, where = 'out') { this.on = true; if (p) this.pos.set(p.x, 0, p.z); this.where = where; this.path = []; this.b.want.alpha = 1; return this; }
  hide(now) { this.on = false; this.b.want.alpha = 0; if (now) this.b.u.alpha.value = 0; }
  seat() { const s = this.w.stand || SPOTS[this.w.spot].stand; this.home = true; this.show(this.flat.uv(s[0], s[1]), 'in'); }
  spot() { return this.w.stand || SPOTS[this.w.spot].stand; }
  walk(points, then) { this.path = points.map((p) => p.isVector3 ? p : this.flat.uv(p[0], p[1])); this.then = then; }
  /** From outside the door to their own spot. */
  comeIn(then) { const d = this.flat.uv(2.875, -.35), e = this.flat.uv(2.875, .75); this.where = 'both'; this.home = true; const r = this.flat.route([2.875, .75], this.spot()); this.walk([d, e, ...r], () => { this.where = 'in'; if (then) then(); }); }
  talk(cam, vol = 1) { const dx = this.pos.x - cam.x, dz = this.pos.z - cam.z, d = Math.hypot(dx, dz) || 1, rx = (dx * -this.camF.z + dz * this.camF.x) / d; this.talkT = .4 + snd.talk(this.w.say, rx * .7, vol * clamp(1.3 - d / 14)); this.b.want.talk = 1; }
  update(dt, cam, camF, miko, mode) {
    this.camF = camF; const b = this.b, p = this.pos; this.t += dt; let v = 0; if (this.path.length) { const q = this.path[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), sp = this.w.pace * (this.rush || 1); if (d < .12 + sp * dt) { this.path.shift(); if (!this.path.length && this.then) { const f = this.then; this.then = null; f(); } } else { v = sp; p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; b.face.set(dx / d, 0, dz / d); } }
    this.v = lerp(this.v, v, ease(8, dt)); b.want.go = v ? 1 : 0; this.talkT -= dt; if (this.talkT < 0) b.want.talk = 0; b.want.alpha = this.on ? 1 : 0;
    const dm = Math.hypot(miko.x - p.x, miko.z - p.z); b.meet = false; b.lean = 0; b.arms = null; b.tilt = 0; b.down = 0; b.want.shut = 0; let y = (this.w.float || 0) + (this.w.float ? Math.sin(this.t * 1.7) * .035 : 0);
    if (!v) { const look = this.lookAt || (dm < 2.6 ? miko : null); if (look) { const dx = look.x - p.x, dz = look.z - p.z, d = Math.hypot(dx, dz) || 1; b.face.set(dx / d, 0, dz / d); b.down = (look.y ?? .5) < 1 ? smooth(4, 1.2, d) : 0; if (d < 1.9) b.lean = 0; } else if (this.where === 'in') this.habit(dt); if (this.act) this.act(b, this.t, dt); if ((mode === 2 || (!mode && Math.cos(this.flat.ry) < 0)) && this.where === 'in' && this.talkT < 0) { b.want.shut = 1; b.tilt = .10 + Math.sin(this.t * .6) * .04; b.arms = null; } }
    if (this.id === 'pip') y += Math.abs(Math.sin(this.t * 3.1)) * .085 * (this.joy ?? .6); if (this.id === 'pip' && v) y += .05; if (this.lift) y += this.lift; p.y = lerp(p.y, y, ease(9, dt));
    let k = 1; if (this.where !== 'out') { const o = openAt(p, cam); const z = (p.z - this.flat.root.position.z) * Math.cos(this.flat.ry); k = this.where === 'in' || z > .02 ? o : 1; } if (this.where === 'out' && mode) { const d = Math.hypot(p.x - cam.x, p.z - cam.z); k = smooth(.2, 1.4, d) ; } if (mode) { const d = Math.hypot(p.x - cam.x, p.z - cam.z); k *= .08 + .92 * smooth(.75, 1.5, d); } let dim = this.dim ?? 1; if (eyeTo.value.y > -99) { const ax = miko.x - cam.x, az = miko.z - cam.z, L = ax * ax + az * az || 1, t = ((p.x - cam.x) * ax + (p.z - cam.z) * az) / L; if (t > .06 && t < .97) dim *= lerp(.16, 1, smooth(.22, .62, Math.hypot(p.x - cam.x - ax * t, p.z - cam.z - az * t))); } this.dimK = lerp(this.dimK ?? 1, dim, ease(5, dt)); k *= this.dimK; this.fade = k; const a = b.u.alpha.value; b.update(cam, dt); this.a = b.u.alpha.value; b.u.alpha.value = this.a * k; b.group.visible = b.group.visible && b.u.alpha.value > .004; this.raw = a;
  }
  after() { this.b.u.alpha.value = this.a; } // after the picture is taken, give back their own presence
  /** What they do when nobody is looking. */
  habit(dt) {
    const b = this.b, t = this.t, F = this.flat, at = (u, v) => { const q = F.uv(u, v), dx = q.x - this.pos.x, dz = q.z - this.pos.z, d = Math.hypot(dx, dz) || 1; b.face.set(dx / d, 0, dz / d); };
    switch (this.id) {
      case 'pip': at(5.05, 6.55); b.down = .8; break; // watches the ball and hops
      case 'oda': at(6.2, 1.95); b.lean = Math.sin(t * .9) * .05; b.arms = [1.1, 1.0 + Math.sin(t * .9) * .1, .8, -.5]; if ((this.hum = (this.hum ?? 6) - dt) < 0) { this.hum = 9 + Math.random() * 6; this.wantHum = true; } break;
      case 'fen': b.down = 1; at(2.72 + Math.sin(t * .4) * 1.2, 6.62 + Math.cos(t * .33)); if ((this.stroll = (this.stroll ?? 8) - dt) < 0) { this.stroll = 14 + Math.random() * 6; const s = this.spot(); this.walk([[2.95, 5.35], [2.95, 6.6], s]); } break; // cannot help looking for things
      case 'lulu': at(1.75, 9.95); b.arms = [1.35 + Math.sin(t * 1.4) * .10, .45, .6, .5]; break; // waters
      case 'tam': at(9.72, 7.86); b.arms = [.55, 2.2, .55, 2.2]; break; // hugs himself, warm now
      case 'iris': at(7.06, 8.08); b.tilt = Math.sin(t * .35) * .30; b.arms = [.65, 2.5, .8, -.4]; break; // looks at the picture with a tilted head
      case 'moss': b.want.shut = 1; b.tilt = .16 + Math.sin(t * .6) * .04; b.lean = .03; break; // sleeps
      case 'emily': at(5.2, 8.1); break; case 'mark': at(5.2, 8.1); break;
    }
  }
}
