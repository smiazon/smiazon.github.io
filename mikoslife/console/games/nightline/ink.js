// NIGHTLINE: the drawn night. With nitro, before the lights and past the flag, the picture turns into the box it came in: five flat inks and one pink road.
// Every place is printed in inks of its own. It spreads from the car as a moon that grows, and the road is always the brightest thing in it.
import * as THREE from 'three';
import { G } from './g.js';
import { zoneAt, Z } from './net.js';
import { inkU } from './inkglsl.js';

// night, plate, distance, light, moon. Then the road
const P = {
  box: ['#0a0c2c', '#1d2363', '#3a43b4', '#ffb489', '#ffe9c2', '#ff3d6e'],
  hoshi: ['#1a0730', '#43156b', '#b02a8e', '#7ff0d8', '#fff1dc', '#ff3d6e'], belle: ['#2a0a14', '#5e1a2a', '#a8492f', '#f4bd62', '#fff0cc', '#ff4a6a'],
  fog: ['#06201f', '#114541', '#2f7f72', '#b9d9a0', '#f5f2d0', '#ff4a62'], jin: ['#04163a', '#0b3a78', '#1a80c4', '#8fe3ff', '#f2fbff', '#ff3d7a'],
  givre: ['#23306b', '#5c74b8', '#9db7e4', '#dfeafc', '#ffffff', '#ff3d5e'], fork: ['#2b0d2e', '#6b1f3f', '#c44a2a', '#ffb23e', '#fff0c0', '#ff2f6e'],
  desert: ['#240d33', '#5a1f4d', '#b0453f', '#ffa24a', '#ffe9b8', '#ff3d6e'], forest: ['#05181c', '#0f3a3a', '#24706a', '#9fd6a0', '#f4f6cf', '#ff4668'], coast: ['#07183c', '#123a74', '#2f79b8', '#ffc89a', '#fff0d2', '#ff3d6e'], moor: ['#1a1038', '#3d2a68', '#7a5aa8', '#e6b3c8', '#fff0e0', '#ff3d6e'],
  saltwharf: ['#1c0a1e', '#4a1a3c', '#a03a3c', '#ff9a3e', '#ffe6b0', '#ff3d6e'], mirador: ['#1f0b3a', '#51206a', '#a83c78', '#ff9a5a', '#ffeccb', '#ff3d6e'], blackpine: ['#04161a', '#0c3638', '#1f6a64', '#a9dcb4', '#f2f8d8', '#ff4668'], lantern: ['#160a38', '#3c1c70', '#8a3a9a', '#ffb050', '#fff0c8', '#ff3d6e'],
  notredame: ['#04123a', '#0d2f74', '#1f66c0', '#ffc07a', '#fff2d2', '#ff3d6e'], dawn: ['#3a2a6a', '#8a4a8a', '#f07a7a', '#ffc48a', '#fff4dc', '#ff3d6e'],
};
export const INKS = P;
const ZONE = { [Z.hoshi]: 'hoshi', [Z.belle]: 'belle', [Z.fog]: 'fog', [Z.jin]: 'jin', [Z.givre]: 'givre', [Z.fork]: 'fork', [Z.desert]: 'desert', [Z.forest]: 'forest', [Z.coast]: 'coast', [Z.snow]: 'givre', [Z.moor]: 'moor' };
export const inksAt = (p) => { const W = G.world, own = G.save && G.save.ink; if (own && P[own]) return own; return W.track ? (W.wx.hour === 'dawn' ? 'dawn' : W.where) : (p && ZONE[zoneAt(p.x, p.z)]) || 'box'; };

// ---- a colour of the box, worked back through the film curve, so it lands on the screen exactly as it is on the menu ----
const IN = [0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777], OUT = [1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602];
const inv = (m) => new THREE.Matrix3().set(...m).invert(), iIN = inv(IN), iOUT = inv(OUT), v = new THREE.Vector3(), c = new THREE.Color();
export function throughFilm(hex, exposure, out) {
  c.set(hex); v.set(Math.min(0.985, c.r), Math.min(0.985, c.g), Math.min(0.985, c.b)).applyMatrix3(iOUT);
  const f = (y) => { y = Math.max(0.0005, Math.min(0.99, y)); const a = 1 - 0.983729 * y, b = 0.0245786 - 0.432951 * y, d = -0.000090537 - 0.238081 * y; return (-b + Math.sqrt(b * b - 4 * a * d)) / (2 * a); };
  v.set(f(v.x), f(v.y), f(v.z)).applyMatrix3(iIN).multiplyScalar(0.6 / exposure); return out.set(v.x, v.y, v.z);
}

export class Ink {
  constructor(post) { this.u = post.uniforms; this.u.uInk = inkU.uInk; post.material.uniforms.uInk = inkU.uInk; this.r = 0; this.hold = 0; this.t = 0; this.key = ''; this.exp = 0; this.cur = P.box.map((h) => new THREE.Color(h)); this.at = [0.5, 0.42]; this.rate = 1; this.V = new THREE.Vector3(); this.b = -1; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /** the whole picture is drawn, now */
  full(sec = 0.3) { this.r = 1; this.b = -1; this.hold = Math.max(this.hold, sec); }
  /** the colour comes back: it spreads from the car and pushes the drawing out of the picture */
  burst() { if (this.r > 0.5) { this.b = 0.03; this.r = 0; this.hold = 0; } }
  /** ask for the drawn night for at least `sec` */
  want(sec = 0.1, rate = 1) { this.hold = Math.max(this.hold, sec); this.rate = rate; }
  /** lightning: the whole picture for a blink */
  bolt() { if (this.r < 0.5 && this.b < 0 && !this.calm && !(G.save.opts.ink > 1)) { this.r = 0.99; this.hold = Math.max(this.hold, 0.16); } }
  clear() { this.hold = 0; this.r = 0; this.b = -1; inkU.uInk.value.z = -1; }
  update(dt, w, h, mode, player) {
    this.t += dt; this.hold -= dt; const on = mode === 1 || (mode === 0 && this.hold > 0), I = inkU.uInk.value; const R = Math.hypot(w, h);
    // out fast like something thrown, back slower
    this.r = on ? Math.min(1, this.r + dt * (0.5 + this.r * 3.2) * 1.7 * this.rate) : Math.max(0, this.r - dt * 2.1 * (0.35 + this.r)); if (mode === 1) this.r = 1; if (mode === 2) this.r = 0; if (this.b >= 0) { this.b += dt * (0.5 + this.b * 3.4) * 1.5; if (this.b >= 1 || mode) this.b = -1; }
    if (player) { const q = this.V.set(player.pos.x, player.pos.y + 0.7, player.pos.z).project(G.camera); if (q.z < 1) { this.at[0] = Math.max(0.1, Math.min(0.9, q.x * 0.5 + 0.5)); this.at[1] = Math.max(0.1, Math.min(0.9, q.y * 0.5 + 0.5)); } }
    I.x = this.at[0] * w; I.y = this.at[1] * h; I.z = this.r <= 0.001 ? -1 : this.r >= 1 ? R * 9 : this.r * R; I.w = 1 + (this.calm ? 0 : (Math.floor(this.t * 14) * 0.9) % 60); if (this.b >= 0) { I.z = this.b * R; I.w = -I.w; }
    if (I.z < 0) return; const p = P[inksAt(player && player.pos)] || P.box, k = Math.min(1, dt * 3), e = G.renderer.toneMappingExposure; p.forEach((x, i) => { c.set(x); this.cur[i].lerp(c, this.fresh ? k : 1); }); this.fresh = true; for (let i = 0; i < 6; i++) throughFilm('#' + this.cur[i].getHexString(), e, this.u.uInks.value[i]);
  }
}
