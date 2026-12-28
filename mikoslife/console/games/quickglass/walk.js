// Feet on a ball. Where you stand and where you face are kept in the ball's own turning space, so a ball that rolls, spins or drifts simply takes you along.
import * as THREE from 'three';
const V = THREE.Vector3, ax = new V(), t = new V(), w = new V(), Q = new THREE.Quaternion(), C = new THREE.Quaternion();
export class Orbit {
  constructor() { this.b = null; this.n = new V(0, 1, 0); this.h = new V(0, 0, 1); this.l = new V(); this.v = new V(); this.un = new V(); this.uh = new V(); }
  /** take hold: p is where the body is, v how it moves, h which way it looks */
  take(b, p, v, h) { this.b = b; this.n.subVectors(p, b.p); if (this.n.lengthSq() < 1e-6) this.n.set(0, 1, 0); this.n.normalize(); this.v.copy(v).sub(b.v); this.v.addScaledVector(this.n, -this.v.dot(this.n)); this.h.copy(h).addScaledVector(this.n, -h.dot(this.n)); if (this.h.lengthSq() < 0.02) { this.h.copy(this.v); if (this.h.lengthSq() < 0.02) this.h.set(this.n.y, this.n.z, this.n.x).addScaledVector(this.n, -(this.n.y * this.n.x + this.n.z * this.n.y + this.n.x * this.n.z)); } this.h.normalize(); this.l.crossVectors(this.n, this.h); this.keep(); return this; }
  keep() { C.copy(this.b.q).invert(); this.un.copy(this.n).applyQuaternion(C); this.uh.copy(this.h).applyQuaternion(C); }
  /** turn: how fast the head comes round to the side you push. max: the running speed, grip: how fast you get it */
  step(dt, mx, mz, max, grip, turn, r) { const { b, n, h, l, v } = this; w.copy(n); n.copy(this.un).applyQuaternion(b.q); h.copy(this.uh).applyQuaternion(b.q); n.normalize(); h.addScaledVector(n, -h.dot(n)).normalize(); Q.setFromUnitVectors(w, n); v.applyQuaternion(Q);
    if (mx && turn) { Q.setFromAxisAngle(n, mx * turn * dt); h.applyQuaternion(Q); } l.crossVectors(n, h);
    const m = Math.min(1, Math.hypot(mx, mz)); t.set(0, 0, 0); if (m > 0.05) t.copy(h).multiplyScalar(mz).addScaledVector(l, mx).normalize().multiplyScalar(m * max); t.sub(v); const e = t.length(), k = grip * dt * (m > 0.05 ? 1 : 0.9); v.addScaledVector(t, e > k ? k / e : 1);
    v.addScaledVector(n, -v.dot(n)); const s = v.length(); if (s > 1e-4) { ax.crossVectors(n, v).normalize(); Q.setFromAxisAngle(ax, s * dt / (b.R + r)); n.applyQuaternion(Q).normalize(); h.applyQuaternion(Q); v.applyQuaternion(Q); h.addScaledVector(n, -h.dot(n)).normalize(); v.addScaledVector(n, -v.dot(n)); l.crossVectors(n, h); } this.keep(); return s; }
  place(p, r) { return p.copy(this.b.p).addScaledVector(this.n, this.b.R + r); }
}
