// The red line. It starts at her paws and goes to the next thing, round furniture and round the wall, and it gets stronger the longer she looks for it.
import * as THREE from 'three';
import { V, clamp, lerp, ease, smooth, env, time, wrapA } from './core.js';
import { glow, circle } from './lines.js';

const RED = '#ff3f45', far = { value: 400 }, near = { value: 390 };
export class Guide {
  constructor(G) {
    this.G = G; this.goal = null; this.k = 0; this.t = 0; this.boost = 0; this.path = []; this.left = 0; this.part = 1; this.tick = 0; const s = G.scene;
    this.line = glow([[V(0, 0, 0), V(0, .01, 0)]], { tint: RED, w: .013, halo: .10, haloA: .62, order: 3, run: .5, dynamic: true, on: 0 }); this.ring = glow([circle(0, .014, 0, .42)], { tint: RED, w: .012, halo: .09, haloA: .6, dash: 5, on: 0, order: 3 });
    const arrow = (y) => [V(-.13, y + .12, 0), V(0, y, 0), V(.13, y + .12, 0)]; this.sign = glow([arrow(0), arrow(.13)], { tint: RED, w: .017, halo: .06, haloA: .55, order: 9, on: 0, weights: [1, .5] }); this.sign.material.depthTest = false; this.sign.u.near = near; this.sign.u.far = far; this.sign.material.uniforms.near = near; this.sign.material.uniforms.far = far;
    for (const m of [this.line, this.ring, this.sign]) { m.visible = false; s.add(m); }
  }
  get on() { return !!this.goal; }
  /** p: where to (a place or a function). where: 0 outside, 1 the flat, 2 the flat at night. ring: how wide the ring is (0 none). h: how high the arrow hangs. quiet: no line until she sniffs. loose: she is not pulled along. chase: it runs, so the wall may come and go. */
  to(goal) { this.goal = goal ? { where: 0, ring: .42, h: .62, ...goal } : null; this.t = 0; this.boost = 0; this.part = 1; this.tick = 0; if (goal) { this.k = Math.min(this.k, .4); this.find(); } else { this.path = []; this.left = 0; } }
  spot() { const p = this.goal.p; return typeof p === 'function' ? p() : p; }
  /** She put her nose down: the whole line at once, drawn from her nose on. */
  sniff() { if (!this.goal) return false; this.goal.quiet = false; this.boost = 6; this.part = 0; this.t = Math.max(this.t, 6); return true; }
  /** Outside, from a to b. The wall is in the way, or it is not. */
  round(a, b) { const W = this.G.out.pos, za = a.z - W.z, zb = b.z - W.z; if (za * zb >= 0) return [b]; const x = lerp(a.x, b.x, za / (za - zb)) - W.x; if (Math.abs(x) > 2.8) return [b]; const len = (e) => Math.hypot(W.x + e - a.x, za) + Math.hypot(W.x + e - b.x, zb), e = len(3.25) < len(-3.25) ? 3.25 : -3.25, L = []; if (Math.abs(a.x - W.x) < 3.0 || Math.sign(a.x - W.x) !== Math.sign(e)) L.push(V(W.x + e, 0, W.z + Math.sign(za) * .45)); L.push(V(W.x + e, 0, W.z + Math.sign(zb) * .55), b); return L; }
  find() {
    const G = this.G, g = this.goal, m = G.miko.pos, F = G.flat, W = G.out.pos, to = this.spot(); let L; this.end = null; const inn = (q) => { const a = F.toLocal(m), b = q; return F.way(a.x, a.z, b[0], b[1]).map(([x, z]) => F.toWorld(x, 0, z)); };
    if (G.mode) { if (g.where === G.mode) { const b = F.toLocal(to); L = inn([b.x, b.z]); } else { L = inn([0, .32]); L.push(F.toWorld(0, 0, -1.1)); this.end = F.toWorld(0, 0, -.1); } }
    else if (!g.where) L = this.round(m, to);
    else { const s = g.where === 1 ? -1 : 1, z = (m.z - W.z) * s, x = Math.abs(m.x - W.x); this.end = V(W.x, 0, W.z + .1 * s); const inside = V(W.x, 0, W.z - 1.3 * s); L = z > -.3 && z < 1.6 && x < .34 ? [inside] : [...this.round(m, V(W.x, 0, W.z + 1.35 * s)), inside]; }
    this.path = L; let l = 0, a = m; for (const q of L) { l += Math.hypot(q.x - a.x, q.z - a.z); a = q; } this.left = l; this.through = g.where !== G.mode;
  }
  /** A place this far along the line. */
  along(d) { let a = this.G.miko.pos; for (const q of this.path) { const l = Math.hypot(q.x - a.x, q.z - a.z); if (d <= l) return V(lerp(a.x, q.x, d / l), 0, lerp(a.z, q.z, d / l)); d -= l; a = q; } return V(a.x, 0, a.z); }
  /** Which way to walk, as a yaw. */
  way() { if (!this.goal || !this.path.length || this.left < .3) return null; const m = this.G.miko.pos, q = this.along(this.G.mode ? .55 : 1.1); return Math.atan2(q.x - m.x, q.z - m.z); }
  update(dt, cam) {
    const g = this.goal, G = this.G; if (g && G.free) { this.t += dt; if (this.boost > 0) this.boost -= dt; } if (g && ++this.tick % 3 === 0) this.find(); const show = g && !g.quiet && G.free && !G.story.film && !G.out.lost;
    this.k = lerp(this.k, show ? clamp(.72 + .28 * smooth(4, 16, this.t) + (this.boost > 0 ? .4 : 0)) : 0, ease(show ? 3 : 7, dt)); this.part = Math.min(1, this.part + dt / .9); const on = this.k > .01 && g; this.line.visible = on && this.left > .75; this.ring.visible = !!(on && g.ring && !this.through); this.sign.visible = !!on; if (!on) return; const beat = .5 + .5 * Math.sin(time.value * 3.2);
    if (this.line.visible) { const m = G.miko.pos, P = [this.along(.55)]; let a = m, l = 0; for (const q of this.path) { const d = Math.hypot(q.x - a.x, q.z - a.z); if (l + d > .6) P.push(V(q.x, 0, q.z)); l += d; a = q; if (l > 26) break; } if (!this.through && g.ring && P.length > 1) { const n = P.length, d = Math.hypot(P[n - 1].x - P[n - 2].x, P[n - 1].z - P[n - 2].z), k = Math.max(.05, 1 - g.ring / (d || 1)); P[n - 1].x = lerp(P[n - 2].x, P[n - 1].x, k); P[n - 1].z = lerp(P[n - 2].z, P[n - 1].z, k); }
      for (let r = 0; r < 3 && P.length > 2; r++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], c = Math.min(.25, .5 / (Math.hypot(q.x - p.x, q.z - p.z) || 1)); if (i) Q.push(V(lerp(p.x, q.x, c), 0, lerp(p.z, q.z, c))); if (i < P.length - 2) Q.push(V(lerp(q.x, p.x, c), 0, lerp(q.z, p.z, c))); } Q.push(P[P.length - 1]); P.splice(0, P.length, ...Q); } const O = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], n = Math.min(24, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .8)); for (let j = 1; j <= n; j++) O.push(V(lerp(p.x, q.x, j / n), 0, lerp(p.z, q.z, j / n))); } for (const q of O) q.y = .022; if (O.length > 1) this.line.set([O]); const u = this.line.u, s = this.k; u.alpha.value = s * (.86 + .14 * beat); u.part.value = this.part * 1.02; u.w0.value = .010 + .009 * s * s; u.hw.value = .06 + .08 * s; }
    const e = this.through && this.end ? this.end : this.spot(), d = Math.hypot(e.x - cam.x, e.z - cam.z), b = Math.sin(time.value * 2.6) * .05; if (this.ring.visible) { this.ring.position.set(e.x, (g.y || 0) + .004, e.z); this.ring.scale.setScalar(g.ring / .42 * (1 + .06 * beat)); this.ring.u.alpha.value = this.k; }
    const sc = clamp(d * .17, .75, 2.6); this.sign.position.set(e.x, (this.through ? 1.15 : (g.y || 0) + g.h + (e.y || 0)) + b, e.z); this.sign.rotation.y = Math.atan2(cam.x - e.x, cam.z - e.z); this.sign.scale.setScalar(sc); this.sign.u.alpha.value = this.k * this.part * smooth(env.far.value + 4, env.far.value - 6, d) * smooth(.5, 1.4, d) * (this.through ? 1 : smooth(.45, 1.2, Math.hypot(e.x - G.miko.pos.x, e.z - G.miko.pos.z)));
  }
}
void THREE; void wrapA;
