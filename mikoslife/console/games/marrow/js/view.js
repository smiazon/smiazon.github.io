// MARROW SPRING: the stage. A camera on rails that only ever looks straight at the climb, and everything in it that moves.
import * as THREE from 'three';
import { ZONES, REGIONS, zoneIndexAt, regionAt, regionBlend, gravityAt, G, SUMMIT_H } from './level.js';
import { Press, worldMat, instMat, hexv, U } from './riso.js';
import { Cut } from './cut.js';
import { buildScenery, cutSolid, inkOf, skull, longBone, PAPER as P } from './scenery.js';
import { Batch, DARK } from './bones.js';
import { bend, place, stage, sheet, turnSheet } from './bend.js';
import { makePose, computePose, launchSpeed, L0 } from './player.js';
import { buildFolk } from './folk.js';
import { clamp, lerp, smooth, rng } from './util.js';

const D0 = 43, LEVEL = (a, b, t) => a + (b - a) * t;
// sky tones of each part: [bright, dark] at the top, then at the foot
const SKY = [[0.82, 0, 0.24, 0], [0.9, 0.06, 0.3, 0], [0.12, 1, 0.3, 0.88], [0.78, 0.1, 0.42, 0], [0.66, 0, 0.12, 0], [0.86, 0.16, 0.22, 0], [0.5, 0.42, 0.34, 0.06], [0.05, 1, 0.5, 0.9], [0.0, 1, 0.62, 0.9]];
const REGSKY = [0.18, 1, 0.5, 0.82], ls = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const hand = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';

export class View {
  constructor(canvas, world) {
    this.W = world; this.press = new Press(canvas); const S = (this.scene = this.press.scene); this.t = 0; this.calm = false;
    this.cam = { x: 6, h: 3, z: 1, yaw: 0, vx: 0 }; this.slip = 0; this.zi = 0; this.zone = ZONES[0]; this.mat = worldMat(); this._m = new THREE.Matrix4(); this._v = new THREE.Vector3(); this._f = new THREE.Vector3(); this._r = new THREE.Vector3(); this._o = new THREE.Vector3(); this._b = {};
    const G1 = new Cut(12, true), L = new Cut(12), B = new Cut(12), F = new Cut(40), E = new Cut(99, true); buildScenery(world, G1, F, L, B, E); this.ground = E.one(this.mat); S.add(this.ground);
    for (const m of G1.meshes(this.mat)) S.add(m); for (const m of L.meshes(this.mat)) { m.userData.cast = true; this.onSheet(m); } for (const m of B.meshes(this.mat)) this.onSheet(m); for (const m of F.meshes(this.mat)) { m.renderOrder = -1; S.add(m); }
    this.me = new Batch(S, 'me', 20); this.them = new Batch(S, 'them', 10); this.pose2 = makePose(); this.pose3 = makePose(); this.poseE = makePose(); this.frag = {};
    this._things(S); this._parts(S); this._ribbon(S); this.labels = new Map(); this.folk = buildFolk(world, this); this._arc = [];
  }
  onSheet(m) { m.matrixAutoUpdate = false; m.matrix = sheet.m; this.scene.add(m); return m; } // shares the matrix of the board, so all of it turns as one
  solo(fn, cast = true) { const c = new Cut(99); c.wob = 0.03; fn(c); const m = c.one(this.mat); m.userData.cast = cast; m.visible = false; this.scene.add(m); return m; }
  bent(fn, cast = true) { const c = new Cut(99); c.wob = 0.05; fn(c); const m = c.one(this.mat); m.userData.cast = cast; return this.onSheet(m); }
  put(m, x, h, d, rot = 0, sx = 1, sy = sx, sz = sx) { place(m.matrix.elements, x, h, d, rot, sx, sy, sz); m.matrixWorldNeedsUpdate = true; m.visible = true; }
  near(x, h, r = 24) { return Math.abs(h - this.cam.h) < r * 0.6 && Math.abs(x - this.cam.x) < r; }

  // ------------------------------------------------ bells, caps, cracked ledges, relics, prints, water
  _things(S) {
    const W = this.W, R = rng(5);
    this.bells = W.bells.map((b) => { const K = inkOf(b.standH / 50 + 0.1), m = this.solo((c) => { const prof = [[0.62, -0.72], [0.52, -0.5], [0.4, -0.1], [0.34, 0.2], [0.2, 0.38], [0.02, 0.42]]; for (let i = 0; i + 1 < prof.length; i++) c.tube([[0, prof[i][1], 0, prof[i][0]], [0, prof[i + 1][1], 0, prof[i + 1][0]]], 12, i ? [1, 1, 0, 0.55] : P, false); c.ball(0, -0.78, 0, 0.15, 0.15, 0.15, K.b, 7, 5); c.tube([[0, 0.4, 0, 0.05], [0, 0.85, 0, 0.05]], 5, K.b); }); return { b, m, x: b.x / 50, h: b.h / 50 }; });
    this.caps = W.polys.filter((p) => p.kind === 'mush').map((p) => { const w = p.hw / 50, K = inkOf(p.top / 50 + 0.1); return { p, x: p.cx / 50, h: p.top / 50, sq: 0, v: 0, m: this.solo((c) => { c.ball(0, 0, 0, w, 0.62, w * 0.8, (i) => (i < 2 ? P : [1, 1, 0, 0.35]), 18, 8, 0, 0.5); for (let i = 0; i < 7; i++) { const a = R() * 6.3, r = Math.sqrt(R()) * 0.75; c.ball(Math.cos(a) * w * r, 0.62 * Math.sqrt(1 - r * r), Math.sin(a) * w * 0.8 * r, 0.16, 0.05, 0.16, [1, 1, 0, 0], 8, 4); } c.tube([[0, -0.1, 0, w * 0.96], [0, 0.0, 0, w]], 18, K.b); c.tube([[0, -0.3, 0, 0.4], [0, -0.08, 0, w * 0.9]], 14, [0.4, 0.4, 0.3, 0.7]); }) }; });
    this.cracks = W.cracks.map((p) => { const m = this.bent((c) => cutSolid(c, p, inkOf(p.top / 50 + 0.1), R)); m.matrix = new THREE.Matrix4(); return { p, y: 0, v: 0, m }; });
    this.relics = W.bones.map((b) => ({ b, x: b.x / 50, h: b.h / 50 + 1.45 }));
    this.prints = W.prints.map((p) => { const m = this.solo((c) => { c.tube(Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * 6.2832) * 0.36, Math.sin(i / 20 * 6.2832) * 0.36, 0, 0.045]), 5, [1, 1, 1, 1], false); c.box(-0.6, 0.6, -0.035, 0.035, -0.03, 0.03, [1, 1, 1, 1]); c.box(-0.035, 0.035, -0.6, 0.6, -0.03, 0.03, [1, 1, 1, 1]); c.disc(0, 0, -0.02, 0.34, 0.34, P, 20); c.disc(0, 0, 0.05, 0.13, 0.13, [1, 1, 0, 0], 12); }, false); return { p, m, x: p.x / 50, h: p.h / 50 }; });
    this.moss = W.moss.map((m) => { const x1 = m.x1 / 50, x2 = m.x2 / 50, h = m.h / 50; return { m, x: (x1 + x2) / 2, h, g: this.bent((c) => { c.swing(0.09, h, () => { for (let x = x1; x < x2; x += 0.13) { const t = 0.2 + R() * 0.32, d = -1 + R() * 2.2; c.tri([x - 0.05, h, d], [x + 0.07, h, d], [x + (R() - 0.5) * 0.14, h + t, d], [1, 1, 0, 0]); if (R() < 0.18) c.disc(x, h + t + 0.06, d, 0.08, 0.08, P, 7); } }); }, false) }; });
    this.steps = Array.from({ length: 4 }, () => this.solo((c) => { c.box(-1, 1, -0.16, 0, -0.9, 0.9, [1, 1, 0, 0.3], P); for (let i = -3; i <= 3; i++) c.box(i * 0.28 - 0.03, i * 0.28 + 0.03, -0.18, -0.02, 0.9, 0.93, P); c.slab([[-0.8, -0.16], [0.8, -0.16], [0.45, -0.42], [-0.45, -0.42]], -0.6, 0.6, [1, 1, 0.3, 0.8]); }));
    this.wish = this.solo((c) => { for (let i = 0; i < 8; i++) c.box(-1 + i * 0.26, -1 + i * 0.26 + 0.15, -0.06, 0, -0.1, 0.02, [1, 1, 0, 0]); }, false);
    this.heart = this.solo((c) => { for (const s of [-1, 1]) c.ball(s * 0.62, 0.45, 0, 0.92, 0.92, 0.7, (i) => (i < 2 ? P : [1, 1, 0, 0.2]), 12, 9); c.slab([[-1.42, 0.2], [1.42, 0.2], [0.75, -0.9], [0, -1.6], [-0.75, -0.9]], -0.55, 0.62, [1, 1, 0, 0.2]); for (const [x, a] of [[-0.3, 0.2], [0.35, -0.25]]) c.tube([[x, 1.1, 0, 0.26], [x + a, 1.9, 0, 0.22]], 7, [0.6, 1, 0.4, 0.9]); });
    this.post = new THREE.Mesh(new THREE.BufferGeometry(), null); // water: printed over whatever is under it
    const w = W.waters[0], c = new Cut(999); c.wob = 0; const a = w.x0 / 50, b = w.x1 / 50, y = w.h1 / 50, l = w.h0 / 50; for (let x = a; x < b; x += 1) { c.quad([x, l, 1.3], [x + 1, l, 1.3], [x + 1, y, 1.3], [x, y, 1.3], P); c.quad([x, y, 1.3], [x + 1, y, 1.3], [x + 1, y, -2.5], [x, y, -2.5], P); }
    const wm = instMat('print'); wm.vertexShader = 'uniform float uT; varying float vF; void main(){ vec3 p = position; p.y += sin(p.x * 1.4 + uT * 1.6 + p.z) * .06; vF = p.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }'; wm.fragmentShader = `varying float vF; uniform float uT; void main(){ float t = .34 + .3 * step(.82, fract(vF * .9 + sin(uT * .4) * .2)) * step(vF, ${(y - 0.35).toFixed(2)}); gl_FragColor = vec4(t, 0., 0., 0.); }`; wm.depthWrite = false; wm.side = THREE.DoubleSide; this.water = c.one(wm); this.water.renderOrder = 60; this.onSheet(this.water);
  }
  bump(poly) { const c = this.caps.find((q) => q.p === poly); if (c) c.v = -7; }

  // ------------------------------------------------ paper bits, dust, petals, rings, the dotted line of a jump
  _parts(S) {
    const mk = (g, n, order) => { const ink = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); ink.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iInk', ink); g.setAttribute('iLen', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); const m = new THREE.InstancedMesh(g, this.flat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = order; m.count = 0; S.add(m); m.ink = ink; return m; };
    this.flat = instMat('flat'); this.flat.fragmentShader = 'varying vec4 vInk; void main(){ gl_FragColor = vec4(vInk.xy, 0., 1.); }';
    this.bits = mk(new THREE.CircleGeometry(1, 9), 340, 30); this.rings = mk(new THREE.RingGeometry(0.86, 1, 34), 12, 29); this.dots = mk(new THREE.CircleGeometry(1, 12), 40, 31);
    this.P = Array.from({ length: 290 }, () => ({ life: 0 })); this.pi = 0; this.Q = Array.from({ length: 12 }, () => ({ life: 0 })); this.qi = 0; this.A = Array.from({ length: 46 }, () => ({ x: 1e9, h: 0, d: 0, s: Math.random() }));
  }
  spray(x, y, n, o = {}) { // px in
    for (let i = 0; i < n; i++) { const p = this.P[this.pi = (this.pi + 1) % this.P.length], a = (o.a ?? Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? 6.3), v = (o.v ?? 3) * (0.35 + Math.random() * 0.65); p.x = x / 50 + (Math.random() - 0.5) * (o.w || 0); p.h = -y / 50; p.d = (o.d || 0.2) + (Math.random() - 0.5) * 1.2; p.vx = Math.cos(a) * v; p.vh = Math.sin(a) * v; p.vd = (Math.random() - 0.4) * v * 0.6; p.g = o.g ?? 6; p.max = p.life = (o.life ?? 0.6) * (0.6 + Math.random() * 0.6); p.r = (o.r ?? 0.12) * (0.5 + Math.random() * 0.8); p.ka = o.a1 ?? 1; p.kb = o.b1 ?? 0; p.sx = o.sx || 1; p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 8; }
  }
  ring(x, y, r, o = {}) { const q = this.Q[this.qi = (this.qi + 1) % this.Q.length]; q.x = x / 50; q.h = -y / 50; q.r = r / 50; q.max = q.life = o.life || 0.5; q.flat = o.flat ?? 0.24; q.ka = o.a1 ?? 0; q.kb = o.b1 ?? 1; }
  _drawParts(dt, S) {
    const e = this.bits.instanceMatrix.array, k = this.bits.ink.array; let n = 0; const set = (x, h, d, rot, sx, sy, a, b) => { if (n >= 340) return; place(this._e || (this._e = new Float32Array(16)), x, h, d, rot, sx, sy, 1); e.set(this._e, n * 16); k[n * 4] = a; k[n * 4 + 1] = b; n++; };
    for (const p of this.P) { if (p.life <= 0) continue; p.life -= dt; p.vh -= p.g * dt; p.x += p.vx * dt; p.h += p.vh * dt; p.d += p.vd * dt; p.rot += p.vr * dt; const u = clamp(p.life / p.max * 1.6, 0, 1) * p.r; set(p.x, p.h, p.d, p.rot, u * p.sx, u, p.ka, p.kb); }
    // what floats in the air of each part
    const z = this.reg ? 9 : this.zi, c = this.cam, night = this.night, T = this.t, wind = this.W.windAt(S.player.x, S.player.h, S.simTime) / 520; this.wind = wind;
    const kind = ['petal', 'dust', 'spore', 'seed', 'petal', 'streak', 'snow', 'star', 'ember', 'spore'][z];
    if (!this.stageD) for (const p of this.A) {
      if (Math.abs(p.x - c.x) > 17 || Math.abs(p.h - c.h) > 11) { const far = p.x > 1e8; p.x = c.x + (Math.random() - 0.5) * 33; p.h = far ? c.h + (Math.random() - 0.5) * 20 : c.h + (kind === 'spore' || kind === 'ember' ? -10.5 : 10.5); if (Math.abs(p.h - c.h) > 11 || !far) p.x = c.x + (Math.random() - 0.5) * 33; p.d = -2 + Math.random() * 9; p.s = Math.random(); }
      const s = p.s * 40; if (kind === 'petal' || kind === 'seed') { p.h -= (0.5 + p.s * 0.6) * dt; p.x += (Math.sin(T * 0.9 + s) * 0.7 + wind * 4) * dt; set(p.x, p.h, p.d, T * (0.6 + p.s) + s, 0.17, 0.07 + 0.06 * Math.abs(Math.sin(T * 2 + s)), 1, kind === 'seed' ? 0.6 : 0); }
      else if (kind === 'streak') { p.x += (wind * 26 + (p.s - 0.5)) * dt; if (Math.abs(wind) > 0.12) set(p.x, p.h + Math.sin(T + s) * 0.1, p.d, 0, 0.35 + Math.abs(wind) * 1.6, 0.025, p.s < 0.5 ? 1 : 0, p.s < 0.5 ? 0 : 0.99); }
      else if (kind === 'snow') { p.h -= (1.1 + p.s) * dt; p.x += (Math.sin(T + s) * 0.5 + wind * 5) * dt; set(p.x, p.h, p.d, 0, 0.05 + p.s * 0.07, 0.05 + p.s * 0.07, 0, p.s < 0.3 ? 0.99 : 0); }
      else if (kind === 'dust') { p.h -= 0.35 * dt; p.x += Math.sin(T * 0.5 + s) * 0.3 * dt; set(p.x, p.h, p.d, s, 0.09, 0.05, p.s < 0.6 ? 1 : 0, p.s < 0.6 ? 0 : 0.99); }
      else { p.h += (kind === 'star' ? 0.12 : 0.55 + p.s * 0.5) * dt; p.x += Math.sin(T * 0.7 + s) * 0.35 * dt; const r = (0.05 + p.s * 0.07) * (0.7 + 0.3 * Math.sin(T * 2 + s)); set(p.x, p.h, p.d, 0, r, r, p.s < 0.55 && kind !== 'star' ? 1 : 0, 0); }
    }
    // the breath of the vents
    for (const v of this.W.vents) { if (!this.near(v.x / 50, clamp(this.cam.h, v.h0 / 50, v.h1 / 50), 26)) continue; const pw = this.W.ventPower(v, S.simTime); if (pw <= 0.02) continue; for (let i = 0; i < 16; i++) { const f = (T * 0.55 + i / 16 + (i % 3) * 0.13) % 1, h = v.h0 / 50 + f * (v.h1 - v.h0) / 50; set(v.x / 50 + Math.sin(i * 4 + T * 2) * v.w / 130, h, Math.cos(i * 7) * 0.8, 0, 0.05, 0.5 * pw, i % 2 ? 1 : 0, 0); } }
    this.bits.count = n; this.bits.instanceMatrix.needsUpdate = true; this.bits.ink.needsUpdate = true;
    const re = this.rings.instanceMatrix.array, rk = this.rings.ink.array; let m = 0; for (const q of this.Q) { if (q.life <= 0) continue; q.life -= dt; const u = 1 - q.life / q.max, r = q.r * (0.25 + 0.75 * Math.sqrt(u)); if (u >= 1) continue; place(this._e, q.x, q.h + 0.04, 0.9, 0, r, r * q.flat, 1); re.set(this._e, m * 16); rk[m * 4] = q.ka; rk[m * 4 + 1] = night && !q.ka ? 0 : q.kb * 0.99; m++; } this.rings.count = m; this.rings.instanceMatrix.needsUpdate = true; this.rings.ink.needsUpdate = true;
  }
  _aim(S) { // where this coil would throw you
    const p = S.player, e = this.dots.instanceMatrix.array, k = this.dots.ink.array; let n = 0;
    if (S.mode === 'play' && p.state === 'ground' && p.holding && p.charge > 0.05) {
      const v = launchSpeed(p.charge, p.mods, p.contact.mat), vx = -Math.sin(p.th) * v, vy = -Math.cos(p.th) * v, x0 = p.tipX, y0 = p.tipY, g = G * gravityAt(p.x, p.h), top = -vy / g, end = Math.min(1.5, top + 0.34 + top * 0.25), night = this.night; this.arcT = ((this.arcT || 0) + 0.004) % 0.06;
      for (let t = 0.1 + this.arcT; t < end && n < 36; t += 0.06) { const x = x0 + vx * t, y = y0 + vy * t + 0.5 * g * t * t; if (t > top && this.W.contact(x, y, 6, p.contact.seg, true)) { break; } const r = 0.115 * (1 - 0.55 * t / end); for (let q = 0; q < 2; q++) { place(this._e, x / 50, -y / 50, 0.5 + q * 0.04, 0, q ? r : r * 1.7, q ? r : r * 1.7, 1); if (n < 40) { e.set(this._e, n * 16); k[n * 4] = q ? 1 : 0; k[n * 4 + 1] = q ? (night ? 0 : 1) : night ? 1 : 0; n++; } } }
    }
    this.dots.count = n; if (n) { this.dots.instanceMatrix.needsUpdate = true; this.dots.ink.needsUpdate = true; }
  }

  // ------------------------------------------------ the scarf: the only cloth it has
  _ribbon(S) {
    const n = 11; this.rb = Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })); const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i + 1 < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1., 0., 0., 1.); }' }); this.scarf = new THREE.Mesh(g, m); this.scarf.frustumCulled = false; this.scarf.renderOrder = 19; S.add(this.scarf); this.rbOn = false;
  }
  _drawRibbon(dt, P, p) {
    const R = this.rb, broken = p.crumpled; let ax = P.che[0], ay = P.che[1] - 12; if (broken) { const f = p.frags.find((q) => q.kind === 'ribs'); if (f) { ax = f.x; ay = f.y; } }
    if (!this.rbOn || Math.hypot(R[0].x - ax, R[0].y - ay) > 400) { for (const q of R) { q.x = ax; q.y = ay; q.vx = q.vy = 0; } this.rbOn = true; }
    const q = Math.min(dt, 0.03), w = (this.wind || 0) * 900; R[0].x = ax; R[0].y = ay;
    for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i]; b.vy += 620 * q; b.vx += (w + Math.sin(this.t * 7 - i * 0.8) * 260 - p.vx * 0.5) * q; b.vx *= 1 - 3.4 * q; b.vy *= 1 - 3.4 * q; const ox = b.x, oy = b.y; b.x += b.vx * q; b.y += b.vy * q; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, m = 6.2; if (l > m) { b.x = a.x + dx / l * m; b.y = a.y + dy / l * m; } if (q > 0) { b.vx = lerp(b.vx, (b.x - ox) / q, 0.5); b.vy = lerp(b.vy, (b.y - oy) / q, 0.5); } }
    const o = this.scarf.geometry.attributes.position, a = o.array; for (let i = 0; i < R.length; i++) { const c = R[i], d = R[Math.min(R.length - 1, i + 1)], b = R[Math.max(0, i - 1)], dx = d.x - b.x, dy = d.y - b.y, l = Math.hypot(dx, dy) || 1, t = 3.6 + i * 0.25; for (let s = 0; s < 2; s++) { const k = s ? 1 : -1, r = bend((c.x - dy / l * t * k) / 50, -(c.y + dx / l * t * k) / 50, -0.16 - i * 0.02, this._b), j = i * 6 + s * 3; a[j] = r.x; a[j + 1] = r.y; a[j + 2] = r.z; } } o.needsUpdate = true;
  }

  // ------------------------------------------------ words: torn strips of paper, glued to the tower
  label(id, text, x, h, d = -1.75, size = 24) {
    let l = this.labels.get(id); if (l && l.text === text) { l.want = 1; return l; }
    if (l) { this.scene.remove(l.m); l.m.geometry.dispose(); l.tex.dispose(); l.m.material.dispose(); }
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = 64, lines = []; g.font = `700 ${f}px ${hand}`; const ws = text.split(' '); let bi = 0, bw = g.measureText(text).width; if (bw > 640) for (let i = 1; i < ws.length; i++) { const q = Math.max(g.measureText(ws.slice(0, i).join(' ')).width, g.measureText(ws.slice(i).join(' ')).width) - (/[.?]$/.test(ws[i - 1]) ? 90 : 0); if (q < bw) { bw = q; bi = i; } } if (bi) lines.push(ws.slice(0, bi).join(' ')); lines.push(ws.slice(bi).join(' '));
    const tw = Math.max(...lines.map((q) => g.measureText(q).width)), w = Math.ceil(tw + 110), t = Math.ceil(lines.length * f * 1.08 + 66); c.width = w; c.height = t; const R = rng(text.length * 77 + 5); g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i <= 16; i++) g.lineTo(6 + i / 16 * (w - 12), 8 + R() * 9); for (let i = 0; i <= 5; i++) g.lineTo(w - 6 - R() * 14, 10 + i / 5 * (t - 20)); for (let i = 16; i >= 0; i--) g.lineTo(6 + i / 16 * (w - 12), t - 8 - R() * 9); for (let i = 5; i >= 0; i--) g.lineTo(6 + R() * 14, 10 + i / 5 * (t - 20)); g.fill();
    g.fillStyle = '#0f0'; g.font = `700 ${f}px ${hand}`; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((q, i) => { g.fillText(q, w / 2, 34 + f * 0.56 + i * f * 1.08); g.lineWidth = 2; g.strokeStyle = '#0f0'; g.strokeText(q, w / 2, 34 + f * 0.56 + i * f * 1.08); });
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; tex.colorSpace = THREE.NoColorSpace; const s = size / 24 * 0.0098, pg = new THREE.PlaneGeometry(w * s, t * s), pos = pg.attributes.position, rot = (R() - 0.5) * 0.07; for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), py = pos.getY(i); pos.setXYZ(i, x + px * Math.cos(rot) - py * Math.sin(rot), h + px * Math.sin(rot) + py * Math.cos(rot), d); }
    const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { t: { value: tex }, k: { value: 0 }, up: { value: 0 } }, vertexShader: 'varying vec2 vUv; uniform float up; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position + vec3(0., up, 0.), 1.); }', fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); if (c.a < .5 || vUv.x > k) discard; gl_FragColor = vec4(0., smoothstep(.3, .7, c.g), 0., 1.); }' })); m.geometry.computeBoundingSphere(); m.renderOrder = 8; this.onSheet(m);
    l = { m, tex, text, x, h, w: w * s, t: t * s, want: 1, k: 0 }; this.labels.set(id, l); return l;
  }
  // a sign never hangs behind your head: while you stand there it slides up over you
  _dodge(l, p, dt) {
    const x = p.x / 50, top = p.h / 50 + 1.75, foot = p.h / 50 - 1.2, on = l.want && Math.abs(p.vy) < 260 && Math.abs(l.x - x) < l.w / 2 + 0.62 && l.h - l.t / 2 < top + 0.1 && l.h + l.t / 2 > foot, to = on ? Math.min(3.4, top + 0.25 + l.t / 2 - l.h) : l.want && l.up > 0.05 && Math.abs(l.x - x) < l.w / 2 + 0.9 && Math.abs(l.h - p.h / 50) < 4 ? l.up : 0;
    l.up = (l.up || 0) + (to - (l.up || 0)) * (1 - Math.exp(-(dt || 0.3) * 7)); l.m.material.uniforms.up.value = l.up;
  }
  _labels(dt, S) {
    for (const l of this.labels.values()) l.want = 0;
    if (S.mode !== 'title') for (let i = 0; i < this.W.runes.length; i++) { const r = this.W.runes[i], q = S.speech; if (q && Math.abs(q.x - r.x) < 420 && Math.abs(q.h + 215 - r.h) < 130) continue; if (this.near(r.x / 50, r.h / 50, 20)) this.label('r' + i, S.fill(r.text), r.x / 50, r.h / 50, -1.7, r.size); }
    if (S.speech) this.label('say' + S.speech.id, S.speech.say, S.speech.x / 50 + (S.speech.x > 1200 ? -1.6 : 1.4), S.speech.h / 50 + (S.speech.id === 'thread' ? 3.2 : 4.3), -0.9, 21);
    for (const [id, l] of this.labels) { l.k = clamp(l.k + (l.want ? 2.6 : -4) * dt, 0, 1); this._dodge(l, S.player, dt); l.m.material.uniforms.k.value = l.k; l.m.visible = l.k > 0; if (!l.want && l.k <= 0 && !this.near(l.x, l.h, 60)) { this.scene.remove(l.m); l.m.geometry.dispose(); l.m.material.dispose(); l.tex.dispose(); this.labels.delete(id); } }
  }

  // ------------------------------------------------ the camera: on rails, never yours to turn
  follow(S, dt, snap = false) {
    const p = S.player, c = this.cam, route = this.W.route; let next = null, best = 1e9; const foot = p.lastGroundH; for (const r of route) if (r.h > foot + 30 && r.h - foot < 1050 && r.h < best) { const dx = Math.abs((r.x1 + r.x2) / 2 - p.x); if (dx < 760) { best = r.h; next = r; } }
    const rise = next ? (next.h - foot) / 50 : 4, low = foot > 15000, reg = regionAt(p.x, foot), big = rise > 9 ? 1.2 : low ? 1.26 : reg && reg.id === 'orrery' ? 1.22 : 1;
    let tx = p.x / 50 + clamp(p.vx * 0.0026, -2.4, 2.4), th = -p.y / 50 + 1.7; if (next && !p.crumpled) { tx += clamp((next.x1 + next.x2) / 100 - tx, -4.2, 4.2) * 0.34; th = Math.max(th, Math.min(th + 2.6, (foot / 50 + rise * 0.5 + 0.9))); }
    if (p.vy > 700 && p.state === 'air') th -= clamp((p.vy - 700) / 170, 0, 5.4);
    if (p.h < 500) th = Math.max(th, 3.9); const fast = p.vy > 900 ? 8 : 4.2; if (snap) { c.x = tx; c.h = th; c.z = big; c.yaw = 0; return; }
    c.x = lerp(c.x, tx, 1 - Math.exp(-dt * 3.4)); c.h = lerp(c.h, th, 1 - Math.exp(-dt * fast)); c.z = lerp(c.z, big, 1 - Math.exp(-dt * 1.4)); c.yaw = 0;
  }
  _aimCamera() {
    stage.d = this.stageD || 0; const c = this.cam; turnSheet(stage.d ? 19 : c.x); const cam = this.press.cam, D = D0 * c.z * (this.press.w / this.press.h < 1.45 ? 1.45 / Math.max(0.7, this.press.w / this.press.h) : 1), q = bend(c.x, c.h, 0, this._b), a = q.a + c.yaw, up = c.up ?? 7.4, y = c.h + up; this._f.set(q.x, c.h, q.z); this._r.set(Math.cos(q.a), 0, -Math.sin(q.a)); this._o.set(Math.sin(q.a), 0, Math.cos(q.a));
    cam.position.set(q.x + Math.sin(a) * D, y, q.z + Math.cos(a) * D); this._v.set(q.x, c.h, q.z); if (c.shift) { this._v.addScaledVector(this._r, c.shift); cam.position.addScaledVector(this._r, c.shift); } 
    // It stands higher than you but looks level, and the lens is pushed down instead, like a camera for photographing buildings: every upright stays upright
    this._v.y = y; cam.lookAt(this._v); cam.updateMatrixWorld(); const e = cam.projectionMatrix.elements; e[9] = -e[5] * up / D; { const k = stage.d ? 0.72 : 1; this.ground.matrix.makeScale(k, 1, k).setPosition(0, 0, 14 * (k - 1)); } // a smaller hill on the poster, clear of the words
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); stage.d = 0; return a;
  }
  toScreen(x, h, d = 0) { const q = bend(x, h, d, this._b); this._v.set(q.x, q.y, q.z).project(this.press.cam); return this._v; }

  // ------------------------------------------------ inks: which two drums are on the press, and where the next sheet begins
  _inks() {
    const c = this.cam, h = c.h * 50, x = c.x * 50, su = this.press.sky.uniforms, pu = this.press.post.uniforms, i = zoneIndexAt(h); let lo = i, hi = i, cut = 1e9;
    let near = 1e9; for (let k = 1; k < ZONES.length; k++) { const d = Math.abs(ZONES[k].h0 - h); if (d < near) { near = d; if (d < 900) { lo = k - 1; hi = k; cut = ZONES[k].h0 / 50; } } }
    let A = ZONES[lo], B = ZONES[hi], sa = SKY[lo], sb = SKY[hi]; const cu = su.uCut.value; if (cut < 1e8) { const v = this.toScreen(c.x, cut, -1); cu.set(0.03, 1, v.y); } else cu.set(0, 1, 9);
    this.reg = null; for (const r of REGIONS) { if (h < r.h0 - 200 || h > r.h1 + 200) continue; const m = r.side > 0 ? r.x0 : r.x1; if ((x - m) * r.side > -900) { const v = this.toScreen(m / 50, c.h, 0); A = ZONES[i]; sa = SKY[i]; B = r; sb = REGSKY; cu.set(r.side, 0.02, v.x * r.side); if ((x - m) * r.side > 1300) cu.z = -9; if ((x - m) * r.side > 0) this.reg = r; } }
    const v4 = (u, s) => u.value.set(s[0], s[1], s[2], s[3]); v4(su.uLo, sa); v4(su.uHi, sb); const c3 = (u, s) => { const q = this._hex || (this._hex = {}); const t = q[s] || (q[s] = hexv(s)); u.value.set(t[0], t[1], t[2]); }; c3(pu.uAlo, A.a); c3(pu.uBlo, A.b); c3(pu.uAhi, B.a); c3(pu.uBhi, B.b); su.uStar.value.set(A.night ? 0.16 : 0, B.night ? 0.16 : 0);
    this.zi = i; this.zone = this.reg || ZONES[i]; // the rider changes ink when its own body crosses the line
  }

  draw(S, dt) {
    const p = S.player, W = this.W, c = this.cam; this.t += dt; U.uT.value = this.t; this.stageD = S.mode === 'title' || S.mode === 'pick' || (S.mode === 'controls' && S.back === 'title') ? 26 : 0; const yaw = this._aimCamera(); this._inks();
    const near = (p.x / 50 - c.x) ** 2 < 400 && Math.abs(-p.y / 50 - c.h) < 14, meR = regionAt(p.x, p.h), night = !!(meR || ZONES[zoneIndexAt(p.h)]).night; if (night !== this.me.night) this.me.style(night); this.night = night;
    // sun by day, low and wide. By the temple it is the moon, and it grows as you climb to it
    const su = this.press.sky.uniforms, hh = c.h / 294, r = c.h > 250 ? 0.34 + 0.5 * smooth(clamp((c.h - 250) / 46, 0, 1)) : 0.44 - 0.1 * hh; su.uSun.value.set((c.sun ?? 1.25) - Math.sin(yaw * 0.5) * 0.62, (c.sunY ?? 0.34) - 0.25 * hh + (c.h > 300 ? -0.9 * smooth(clamp((c.h - 300) / 60, 0, 1)) : 0), this.zi === 2 || this.reg ? 0 : r); su.uRays.value = this.zi === 4 || this.zi === 0 ? 0.0 : 0; su.uPan.value.set(-yaw, -c.h * 0.03);
    // things
    for (const b of this.bells) if (this.near(b.x, b.h, 26)) this.put(b.m, b.x, b.h + 0.42 + 0.3, -1.1, b.b.swing * 0.8, b.b.rung ? 1.06 : 1); else b.m.visible = false;
    for (const q of this.caps) { q.v += (-q.sq * 300 - q.v * 9) * dt; q.sq = clamp(q.sq + q.v * dt, -0.6, 0.6); if (this.near(q.x, q.h, 26)) this.put(q.m, q.x, q.h - 0.62, 0, Math.sin(this.t * 1.3 + q.x) * 0.02, 1 - q.sq * 0.35, 1 + q.sq, 1 - q.sq * 0.35); else q.m.visible = false; }
    for (const q of this.cracks) { const k = q.p; if (!this.near((k.x1 + k.x2) / 100, k.top / 50, 40)) { q.m.visible = false; continue; } let y = 0, x = 0; if (k.fuse > 0) { x = Math.sin(this.t * 60) * 0.05 * (1.6 - k.fuse); y = -0.06; q.v = 0; q.y = 0; } else if (k.gone > 0) { q.v += 26 * dt; q.y -= q.v * dt; y = q.y; } else { q.y = 0; q.v = 0; } q.m.visible = !(k.gone > 0 && (k.gone < 0.35 || y < -16)); q.m.matrix.makeTranslation(x, y, 0).premultiply(sheet.m); q.m.matrixWorldNeedsUpdate = true; }
    for (const q of this.prints) if (!S.stamps.includes(q.p.id) && this.near(q.x, q.h, 26)) this.put(q.m, q.x, q.h + Math.sin(this.t * 2 + q.x) * 0.1, 0.1, Math.sin(this.t * 0.8) * 0.5, 0.95); else q.m.visible = false;
    if (this.near(16, W.heart.h / 50 + 3, 40)) { const b = S.ending ? S.ending.thump || 0 : Math.max(0, Math.sin(this.t * 4)) * 0.4; this.put(this.heart, 16, W.heart.h / 50 + 3.1, -0.8, 0, 1.1 + b * 0.14); } else this.heart.visible = false;
    // skeletons
    stage.d = this.stageD; this.me.begin(); this.them.begin(); const N = this.night, paper = [0, 0, 0, 0.3], hole = N ? DARK : P;
    if (near || this.stageD) { if (p.crumpled) for (const f of p.frags) this.me.loose(f, paper, hole); else this.me.figure(p.pose, paper, hole); this._drawRibbon(dt, p.pose, p); this.scarf.visible = true; } else this.scarf.visible = false;
    let k = 0; for (const s of W.crystals) { const m = this.steps[k++]; if (!m) break; const w = s.w / 50, u = Math.min(1, (s.maxLife - s.life) * 6), bl = s.life < 1.4 && Math.sin(this.t * 24) > 0.3; if (bl) m.visible = false; else this.put(m, s.x / 50, -s.y / 50, 0, 0, w * u, 1, 1); this._echo(s.x, s.y + 34, u); }
    for (; k < 4; k++) this.steps[k].visible = false;
    if (S.showEcho && S.ghost && !S.ghost.cr) { const g = S.ghost; computePose(g.x, g.y, g.th, g.len, this.pose2, this._go || (this._go = { crouch: 0, cx: 0, cy: 0, sx: 0, sy: 0, look: 0, jaw: 0.2, pop: 0, scare: 0 })); this.them.figure(this.pose2, N ? [1, 0, 1, 0] : [0.62, 0, 0.62, 0], P); this.put(this.wish, g.tx / 50, -(g.ty + 56) / 50, 0.4, 0, 1.28, 1); } else this.wish.visible = false;
    if (S.rivalPose && S.mode === 'play') { const g = S.rivalPose; if (this.near(g.x / 50, -g.y / 50, 26) && Math.hypot(g.x - p.x, g.y - p.y) > 60) { computePose(g.x, g.y, g.th, L0, this.pose3, this._go || undefined); this.them.figure(this.pose3, N ? [0.4, 0.5, 0.4, 0.5] : [0.34, 0, 0.34, 0], P); } }
    for (const q of this.relics) if (!S.found.includes(q.b.id) && this.near(q.x, q.h, 26)) { this.them.put('bone', q.x * 50, -(q.h + 0.3 + Math.sin(this.t * 1.7) * 0.12) * 50, -10, 0.5 + Math.sin(this.t) * 0.3, [1, 0, 1, 0], 46, 1.7, 1.7, this.t * 1.4); if (Math.random() < dt * 5) this.spray(q.x * 50, -q.h * 50, 1, { v: 1, g: -0.6, life: 1.4, r: 0.08, w: 1 }); }
    this.folk.draw(S, dt, this.t); this.me.end(); this.them.end(); this._drawParts(dt, S); this._aim(S); stage.d = 0; this._labels(dt, S); this.water.visible = Math.abs(c.h - 42) < 30;
    // foreground opens up around you
    const s = this.toScreen(p.x / 50, -p.y / 50 + 0.4, 0), pr = this.press; U.uFocus.value.set((s.x * 0.5 + 0.5) * pr.rt.width, (s.y * 0.5 + 0.5) * pr.rt.height, pr.rt.height * 0.3, 1); U.uWind.value = Math.abs(this.wind || 0) * 2;
    this.slip = Math.max(0, this.slip - dt * 3.2); const u = pr.post.uniforms, m = pr.H / 720, sl = this.calm ? 0 : this.slip * this.slip; u.uMis.value.set((3.0 + sl * 16 * Math.sin(this.t * 70)) * m, (-2.2 + sl * 11 * Math.cos(this.t * 83)) * m); u.uSeed.value = this.calm ? 0 : Math.floor(this.t * 5) * 3.7;
    const vh = 2 * Math.tan(10 * Math.PI / 180) * D0 * c.z; u.uPan.value.set(c.x / vh, c.h / vh); pr.draw(this._f, this._r, this._o);
  }
  _echo(x, y, u) { // your echo, holding the step up over its head
    const P2 = this.poseE, o = this._eo || (this._eo = { crouch: 0.2, cx: 0, cy: 0, sx: 0, sy: 0, look: 0, jaw: 0.5, pop: 0, scare: 0 }); computePose(x, y + 61 + 14, 0, 60, P2, o); P2.sku[1] = y; for (const s of [1, 2]) { const q = s === 1 ? -1 : 1, h = P2['h' + s], e = P2['e' + s]; h[0] = x + q * 27; h[1] = y - 26; h[2] = 6; e[0] = x + q * 30; e[1] = y + 14; e[2] = 4; }
    const k = this.night ? [1, 0, 1, 0] : [0.75, 0, 0.75, 0]; if (u > 0.4) { const t = this.them; t.seg(P2.p1, P2.k1, k); t.seg(P2.k1, P2.f1, k); t.seg(P2.p2, P2.k2, k); t.seg(P2.k2, P2.f2, k); for (const s of ['1', '2']) { t.seg(P2['s' + s], P2['e' + s], k); t.seg(P2['e' + s], P2['h' + s], k); } t.put('ribs', P2.che[0], P2.che[1], 0, 0, k); t.put('pelvis', P2.pel[0], P2.pel[1], 0, 0, k); t.head(P2, k, P); }
  }
  hit(k) { this.slip = Math.max(this.slip, k); }
}
void LEVEL; void SUMMIT_H; void skull; void longBone; void regionBlend; void ls;
