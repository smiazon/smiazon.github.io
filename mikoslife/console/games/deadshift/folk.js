// DEAD SHIFT — the ones who only look. Paper cut-outs that lean out from behind a corner far off, or fly past overhead, and are
// gone when you come near or stare. They are never in the way and never do anything. Also the painted sky.
import * as THREE from 'three';

const _d = new THREE.Vector3(), _f = new THREE.Vector3();
/** a cut-out of its own, off the kit's sheet */
function card(K, name, w, { a, b, basic = false } = {}) { const U = K.sheet.get(name, a, b), h = w / U[4], g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, U[0] + (U[2] - U[0]) * uv.getX(i), U[1] + (U[3] - U[1]) * uv.getY(i)); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aBox', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aHalf', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Mesh(g, K.mats[basic ? 'lit' : 'art']); m.userData.h = h; return m; }

/** spots: [x, y, z, dx, dz] — where it stands and which way it slides out into view (the wall is on the other side) */
export class Peekers {
  constructor(K, name, spots, { w = 0.95, poses = ['0', '1', '2'], b, near = 7, far = 46, basic = false, every = 5, sound = null, zones = null } = {}) {
    this.spots = spots; this.near = near; this.far = far; this.every = every; this.sound = sound; this.zones = zones; this.t = 2; this.at = -1; this.k = 0; this.seen = 0; this.F = K.F.up || K.F;
    this.cards = poses.map((a) => { const m = card(K, name, w, { a, b, basic }); m.visible = false; K.root.add(m); return m; }); this.m = this.cards[0]; this.w = w; this.beat = 0;
  }
  update(dt, t, P, game) {
    if (!P) return; this.t -= dt;
    if (this.at < 0) { if (this.t > 0) return; this.t = 0.4; let best = -1, n = 0; for (let i = 0; i < this.spots.length; i++) { const s = this.spots[i], d = Math.hypot(s[0] - P.x, s[2] - P.z); if (d < this.near + 3 || d > this.far || Math.abs(s[1] - P.y + 1.6) > 7 || i === this.last) continue; if (Math.random() * ++n < 1) best = i; } if (best < 0) return; this.at = this.last = best; this.k = 0; this.seen = 0; this.out = 1; this.m = this.cards[(Math.random() * this.cards.length) | 0]; this.m.visible = true; this.hold = 3 + Math.random() * 6; }
    const s = this.spots[this.at], m = this.m; _d.set(s[0] - P.x, 0, s[2] - P.z); const d = _d.length(); _d.multiplyScalar(1 / (d || 1)); if (game?.camera) { game.camera.getWorldDirection(_f); if (_f.x * _d.x + _f.z * _d.z > 0.985) this.seen += dt; } this.hold -= dt; if (d < this.near || this.seen > 1.6 || this.hold < 0) this.out = 0;
    this.k += ((this.out ? 1 : 0) - this.k) * Math.min(1, dt * (this.out ? 2.6 : 9)); this.beat += dt; if (this.beat < 1 / 12) return; this.beat = 0; const e = Math.round(this.k * 14) / 14, b = Math.floor(t * 12);
    m.position.set(s[0] + s[3] * this.w * 0.95 * e, s[1] + m.userData.h / 2 + (b % 9 === 0 ? 0.02 : 0), s[2] + s[4] * this.w * 0.95 * e); m.rotation.set(0, Math.atan2(P.x - m.position.x, P.z - m.position.z), Math.sin(b * 0.7) * 0.03 + (s[3] || s[4] ? 0.16 : 0) * (1 - e) * 2);
    if (!this.out && this.k < 0.04) { m.visible = false; this.at = -1; this.t = this.every * (0.5 + Math.random()); }
  }
}
/** something that crosses the sky on a wire. path(t) → [x, y, z] */
export class Flyer {
  constructor(K, name, w, path, { a, b, basic = false, step = 12, bank = 0.2, face = true, glow = 0 } = {}) { this.m = card(K, name, w, { a, b, basic }); K.group.add(this.m); this.path = path; this.p = new THREE.Vector3(); this.beat = 0; this.step = step; this.bank = bank; this.face = face; }
  update(dt, t, P) { this.beat += dt; if (this.beat < 1 / this.step) return; this.beat = 0; const [x, y, z] = this.path(t), m = this.m; if (this.face && P) m.rotation.set(0, Math.atan2(P.x - x, P.z - z), Math.sin(t * 1.3) * this.bank); m.position.set(x, y, z); }
}
/** a painted dome round the whole map: draw(x, w, h) fills it, the bottom edge is the horizon */
export function sky(K, draw, { cx = 50, cz = 45, r = 150, y = -14, h = 2.2, layer = null } = {}) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 768; draw(c.getContext('2d'), 2048, 768); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; const g = new THREE.CylinderGeometry(r * 0.32, r, r * h * 0.5, 40, 6, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i) / (r * h * 0.5) + 0.5, R = r * Math.sqrt(Math.max(0.02, 1 - v * v * 0.92)), a = Math.atan2(P.getZ(i), P.getX(i)); P.setX(i, Math.cos(a) * R); P.setZ(i, Math.sin(a) * R); }
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); m.position.set(cx, y + r * h * 0.25, cz); m.renderOrder = -5; const lid = new THREE.Mesh(new THREE.CircleGeometry(r * 0.32, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...K.lidColor || [0.1, 0.08, 0.1]), fog: false, depthWrite: false })); lid.rotation.x = Math.PI / 2; lid.position.y = r * h * 0.25; lid.renderOrder = -5; m.add(lid); K.group.add(m); return m;
}
