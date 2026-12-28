// NIGHTLINE: street life. Traffic lights, people on the pavement, things to knock over, steam from the drains.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { B, N, RW, hillH, mulberry, Z } from './net.js';
import { Paper, pick, F } from './people.js';

const CYCLE = 22;
/** the light for somebody travelling along (fx, fz) into this junction. 2 green, 1 amber, 0 red */
export function lightFor(nd, fx, fz, t) {
  let p = (t + nd.ph) % CYCLE; const A = nd.axis || AX; if (Math.abs(fx * A[0] + fz * A[1]) < 0.7) p = (p + CYCLE / 2) % CYCLE;
  return p < 8.5 ? 2 : p < 10 ? 1 : 0;
}
const AX = [0, 1];
// who walks where
const CAST = { [Z.iron]: [0, 1, 2, 3, 4, 5, 6, 9, 15, 18, 13], [Z.hoshi]: [6, 7, 15, 3, 0, 9, 2, 6, 17], [Z.belle]: [8, 5, 0, 4, 9, 1, 8], [Z.fog]: [14, 5, 4, 2, 14, 1, 18], [Z.jin]: [15, 6, 1, 0, 9, 18, 3], [Z.givre]: [10, 11, 10, 4, 11, 0], [Z.fork]: [12, 13, 12, 17, 13, 11], x: [10, 11, 1, 5] };

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0), COL = new THREE.Color();

export class Street {
  constructor(scene, city) {
    this.scene = scene; this.city = city; this.t = 0;
    this._lights(); this._people(130); this._props(); this._steam();
  }
  // ---------- traffic lights ----------
  _lights() {
    this.posts = []; const G = this.city.graph, gm = this.city.gm, L = [];
    for (const nd of G.nodes) { if (!nd.light) continue; if (nd.old) { for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) L.push({ nd, dx, dz, x: nd.x + (dx - dz) * (RW + 1), z: nd.z + (dz + dx) * (RW + 1) }); continue; }
      const E = G.adj[nd.id].filter((a) => !a.e.deck), wide = E.reduce((m, a) => (a.e.hw > m.e.hw ? a : m), E[0]), dir = (a) => { const o = G.nodes[a.to]; return [(o.x - nd.x) / a.d, (o.z - nd.z) / a.d]; }; nd.axis = dir(wide); const left = wide.e.q === Z.fog ? -1 : 1;
      for (const a of E) { const [ox, oz] = dir(a), dx = -ox, dz = -oz; let o = a.e.hw + 1, x = 0, z = 0, ok = false; for (let k = 0; k < 14 && !ok; k++, o += 0.6) { x = nd.x + dx * o - dz * (a.e.hw + 1) * left; z = nd.z + dz * o + dx * (a.e.hw + 1) * left; ok = gm.road(x, z) > 0.5; } if (ok && !this.city.pointBlocked(x, z, 1)) L.push({ nd, dx, dz, x, z }); } }
    const pole = mergeGeometries([new THREE.CylinderGeometry(0.09, 0.13, 6, 6).translate(0, 3, 0), new THREE.BoxGeometry(4.6, 0.12, 0.12).translate(-2.2, 5.85, 0), new THREE.BoxGeometry(0.34, 1.0, 0.24).translate(-4.2, 5.7, 0), new THREE.BoxGeometry(0.3, 0.95, 0.22).translate(0, 3.4, 0.16)]);
    const n = L.length;
    const pm = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.7, metalness: 0.5 }), n);
    const lampG = mergeGeometries([new THREE.CircleGeometry(0.13, 12).translate(-4.2, 0, 0.13), new THREE.CircleGeometry(0.11, 12).translate(0, -2.3, 0.28)]);
    this.lampM = [0, 1, 2].map(() => new THREE.InstancedMesh(lampG, new THREE.MeshBasicMaterial({ color: 0xffffff }), n));
    this.heads = []; let k = 0;
    // one mast per approach, on the far right corner, facing the traffic that has to read it
    for (const { nd, dx, dz, x, z } of L) {
      const yaw = Math.atan2(-dx, -dz); Q.setFromAxisAngle(UP, yaw); M.compose(V.set(x, hillH(x, z), z), Q, ONE); pm.setMatrixAt(k, M);
      [6.02, 5.7, 5.38].forEach((y, l) => { M.compose(V.set(x, y + hillH(x, z), z), Q, ONE); this.lampM[l].setMatrixAt(k, M); });
      this.posts.push({ x, z, y: hillH(x, z), yaw, idx: k, meshes: [pm], lamps: [6.02, 5.7, 5.38] }); this.heads.push({ nd, dx, dz }); k++;
    }
    pm.frustumCulled = false; this.scene.add(pm); this.lampM.forEach((m) => { m.frustumCulled = false; m.setColorAt(0, COL); this.scene.add(m); });
    this.lightT = 0;
  }
  // ---------- people: paper cut-outs that walk the pavements of whatever quarter you are in ----------
  _people(n) {
    this.paper = new Paper(this.scene, n * 2 + 12, this.city.litU); this.people = []; this.extra = []; this._o = {}; const r = mulberry(9);
    for (let i = 0; i < n; i++) this.people.push({ x: 0, z: 0, sp: 1 + r() * 0.6, ph: r() * 6, umb: r() < 0.62, col: 0, br: Math.floor(r() * 10), h: 1.86 + r() * 0.16, live: false, talk: r() < 0.2, push: 0 });
  }
  _spawnPerson(p, px, pz, any) {
    const G = this.city.graph, C = G._cells(); for (let k = 0; k < 10; k++) {
      const a = Math.random() * 6.28, d = any ? 12 + Math.random() * 125 : 95 + Math.random() * 45, l = C.get(Math.floor((px + Math.cos(a) * d) / 80) * 4096 + Math.floor((pz + Math.sin(a) * d) / 80)); if (!l) continue; const e = l[Math.floor(Math.random() * l.length)]; if (e.deck || e.hwy || e.round || e.wild || e.bridge || e.d < 15) continue;
      const A = G.nodes[e.a], s = 10 + Math.random() * (e.d - 12); p.e = e; p.s = s; p.side = Math.random() < 0.5 ? -1 : 1; p.line = e.hw + (e.hw < 5.6 ? 0.55 + Math.random() * 0.6 : 1 + Math.random() * 1.7); p.off = 0; p.dir = Math.random() < 0.5 ? -1 : 1; this._where(p); if (this.city.gm.road(p.x, p.z) < 0.25 || this.city.pointBlocked(p.x, p.z, hillH(p.x, p.z) + 1)) continue; if (any && Math.hypot(p.x - px, p.z - pz) < 9) continue; if (e.old && A.x > 700 && Math.random() < 0.6) continue;
      const cast = CAST[e.q] || CAST.x; p.col = cast[Math.floor(Math.random() * cast.length)]; p.live = true; return;
    }
    p.live = false;
  }
  _where(p) { const e = p.e, G = this.city.graph.nodes, A = G[e.a], C = G[e.b], tx = (C.x - A.x) / e.d, tz = (C.z - A.z) / e.d, o = (p.line + p.off) * p.side; p.tx = tx; p.tz = tz; p.x = A.x + tx * p.s - tz * o; p.z = A.z + tz * p.s + tx * o; }
  // ---------- knockable things ----------
  _props() {
    const c = this.city, r = mulberry(31);
    for (const nd of c.graph.nodes) { // bins and paper boxes on the corners, cones at the harbor
      if (!nd.old || nd.j < 0 || r() < 0.35) continue; const sx = r() < 0.5 ? -1 : 1, sz = r() < 0.5 ? -1 : 1, x = nd.x + sx * (RW + 1 + r() * 5), z = nd.z + sz * (RW + 1.2);
      if (c.pointBlocked(x, z, 0.5) || c.hitsDiag(x - 1, z - 1, x + 1, z + 1, RW) || c.gm.road(x, z) < 0.4) continue; c.props.push({ kind: nd.x > 700 ? 3 : r() < 0.5 ? 0 : 1, x, z, yaw: Math.round(r() * 4) * 1.57 });
    }
    const paint = (g, cr, cg, cb) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, i) => [cr, cg, cb][i % 3]), 3)); g.deleteAttribute('uv'); return g; };
    const geos = [
      mergeGeometries([paint(new THREE.CylinderGeometry(0.34, 0.29, 0.95, 10).translate(0, 0.48, 0), 0.09, 0.12, 0.11), paint(new THREE.CylinderGeometry(0.37, 0.37, 0.08, 10).translate(0, 0.98, 0), 0.16, 0.18, 0.18)]),
      mergeGeometries([paint(new THREE.BoxGeometry(0.62, 1.05, 0.5).translate(0, 0.62, 0), 0.5, 0.09, 0.05), paint(new THREE.BoxGeometry(0.46, 0.4, 0.02).translate(0, 0.84, 0.26), 0.7, 0.66, 0.5), paint(new THREE.BoxGeometry(0.5, 0.12, 0.4).translate(0, 0.06, 0), 0.03, 0.03, 0.03)]),
      mergeGeometries([paint(new THREE.BoxGeometry(0.8, 0.6, 0.7).translate(0, 0.3, 0), 0.36, 0.24, 0.13), paint(new THREE.BoxGeometry(0.6, 0.5, 0.55).rotateY(0.4).translate(0.05, 0.85, 0), 0.42, 0.29, 0.16), paint(new THREE.BoxGeometry(0.1, 0.61, 0.71).translate(0, 0.3, 0), 0.55, 0.44, 0.28)]),
      mergeGeometries([paint(new THREE.ConeGeometry(0.2, 0.75, 10).translate(0, 0.4, 0), 0.85, 0.22, 0.03), paint(new THREE.CylinderGeometry(0.115, 0.145, 0.13, 10).translate(0, 0.42, 0), 0.9, 0.9, 0.9), paint(new THREE.BoxGeometry(0.5, 0.05, 0.5).translate(0, 0.025, 0), 0.7, 0.18, 0.03)]),
    ];
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
    const by = [[], [], [], []]; c.props.forEach((p) => { p.y = hillH(p.x, p.z); p.v = null; by[p.kind].push(p); });
    this.propM = geos.map((g, i) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, by[i].length)); m.frustumCulled = false; by[i].forEach((p, k) => { p.idx = k; p.mesh = m; Q.setFromAxisAngle(UP, p.yaw); M.compose(V.set(p.x, p.y, p.z), Q, ONE); m.setMatrixAt(k, M); }); this.scene.add(m); return m; });
    this.flying = [];
    // lamp posts and signal masts give way too
    c.lamps.forEach((l, k) => { if (!l.hw) this.posts.push({ x: l.x, z: l.z, y: l.y, yaw: l.rot, idx: k, meshes: c.lampMesh }); });
    for (const L of c.quarters.lampSets) L.list.forEach((l, k) => this.posts.push({ x: l.x, z: l.z, y: l.y, yaw: l.rot, idx: k, meshes: L.meshes }));
    this.postCell = new Map(); this.posts.forEach((p) => { const k = Math.floor(p.x / 20) * 999 + Math.floor(p.z / 20); (this.postCell.get(k) || this.postCell.set(k, []).get(k)).push(p); }); this.fallen = [];
    this.cell = new Map(); c.props.forEach((p) => { const k = Math.floor(p.x / 20) * 999 + Math.floor(p.z / 20); (this.cell.get(k) || this.cell.set(k, []).get(k)).push(p); });
  }
  /** a car sweeps the pavement. returns how many things it sent flying */
  smash(car) {
    if (car.speed < 3) return 0; let n = 0; const cx = Math.floor(car.pos.x / 20), cz = Math.floor(car.pos.z / 20), fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of this.cell.get((cx + a) * 999 + cz + b) || []) {
      if (p.v) continue; const dx = p.x - car.pos.x, dz = p.z - car.pos.z, al = dx * fx + dz * fz, si = dx * -fz + dz * fx;
      if (Math.abs(al) > 2.7 || Math.abs(si) > 1.35 || car.pos.y > p.y + 1.4) continue;
      const s = car.speed; p.v = { x: car.vel.x * 0.85 + (Math.random() - 0.5) * 4 + -fz * si * 3, y: 2.5 + s * 0.13 + Math.random() * 2, z: car.vel.z * 0.85 + (Math.random() - 0.5) * 4 + fx * si * 3, rx: (Math.random() - 0.5) * 14, rz: (Math.random() - 0.5) * 14, a: 0, px: p.x, py: p.y + 0.4, pz: p.z, t: 0 };
      this.flying.push(p); n++;
    }
    return n;
  }
  /** posts in the way of a car: returns the hardest hit, 0 for none. Slow cars are stopped, fast ones take the post down */
  hitPost(car) {
    let hit = 0; const cx = Math.floor(car.pos.x / 20), cz = Math.floor(car.pos.z / 20), fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of this.postCell.get((cx + a) * 999 + cz + b) || []) {
      if (p.fall) continue; const dx = p.x - car.pos.x, dz = p.z - car.pos.z, al = dx * fx + dz * fz, si = dx * -fz + dz * fx;
      if (Math.abs(al) > 2.35 || Math.abs(si) > 1.05 || car.pos.y > p.y + 5) continue;
      const s = car.speed; hit = Math.max(hit, s);
      if (s > 7) { p.fall = { a: 0, v: 0.6 + s * 0.06, dx: car.vel.x / s, dz: car.vel.z / s, t: 0 }; this.fallen.push(p); car.vel.multiplyScalar(0.86); car.yawRate += (si > 0 ? -1 : 1) * Math.min(0.9, s * 0.03); }
      else { const d = Math.hypot(dx, dz) || 1; car.vel.x -= dx / d * (s + 0.6); car.vel.z -= dz / d * (s + 0.6); car.pos.x -= dx / d * 0.06; car.pos.z -= dz / d * 0.06; }
    }
    return hit;
  }
  _setPost(p, ang) {
    Q.setFromAxisAngle(UP, p.yaw); if (ang) { Q2.setFromAxisAngle(V.set(p.fall.dz, 0, -p.fall.dx), ang); Q.premultiply(Q2); }
    M.compose(V.set(p.x, p.y, p.z), Q, ONE); p.meshes[0].setMatrixAt(p.idx, M); p.meshes[0].instanceMatrix.needsUpdate = true;
    if (p.meshes[1]) { if (ang) M.makeTranslation(0, -60, 0); p.meshes[1].setMatrixAt(p.idx, M); p.meshes[1].instanceMatrix.needsUpdate = true; }
    if (p.lamps) p.lamps.forEach((y, l) => { M.compose(V.set(p.x, ang ? -60 : p.y + y, p.z), Q, ONE); this.lampM[l].setMatrixAt(p.idx, M); this.lampM[l].instanceMatrix.needsUpdate = true; });
  }
  // ---------- steam ----------
  _steam() {
    const r = mulberry(12), pts = []; for (const nd of this.city.graph.nodes) if (nd.old && nd.j >= 0 && r() < 0.3) pts.push([nd.x + (r() - 0.5) * 30, nd.z + (r() < 0.5 ? 1 : -1) * (12 + r() * 14)]);
    const n = pts.length * 5, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(n * 4); pts.forEach(([x, z], i) => { for (let k = 0; k < 5; k++) a.set([x, hillH(x, z), z, k / 5 + i * 0.17], (i * 5 + k) * 4); });
    g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.steamU = { uT: { value: 0 }, uC: { value: new THREE.Color(0.1, 0.1, 0.12) } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.steamU, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 aO; uniform float uT; varying vec2 vP; varying float vK, vS; void main(){ float k = fract(uT * 0.16 + aO.w); vK = k; vS = aO.w; vP = position.xy; vec3 c = aO.xyz + vec3(k * 1.6 + sin(k * 5.0 + aO.w * 9.0) * 0.3, 0.2 + k * 5.0, 0.0); vec4 mv = viewMatrix * vec4(c, 1.0); mv.xy += position.xy * (0.5 + k * 2.1); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uC; varying vec2 vP; varying float vK, vS; void main(){ float d = length(vP); float w = 0.72 + 0.28 * sin(vP.x * 4.0 + vS * 40.0) * cos(vP.y * 5.0 + vK * 6.0); float a = smoothstep(1.0, 0.1, d) * w * smoothstep(0.0, 0.12, vK) * pow(1.0 - vK, 1.4) * 0.36; gl_FragColor = vec4(uC, a); }' }));
    m.frustumCulled = false; m.layers.set(1); m.renderOrder = 4; this.scene.add(m);
  }
  reset(px, pz) { for (const p of this.people) this._spawnPerson(p, px, pz, true); }

  update(dt, px, pz, cars, wx) {
    this.t += dt; this.steamU.uT.value = this.t; this.steamU.uC.value.copy(wx.city.groundU.uSky.value).multiplyScalar(0.8).addScalar(0.05);
    // lights, five times a second is plenty
    this.lightT -= dt;
    if (this.lightT <= 0) {
      this.lightT = 0.2;
      const on = [[3.4, 0.12, 0.06], [3.2, 1.5, 0.1], [0.12, 2.6, 0.9]];
      this.heads.forEach((h, k) => { const s = lightFor(h.nd, h.dx, h.dz, this.t); [0, 1, 2].forEach((l) => { const c = on[l], q = s === l ? 1 : 0.03; this.lampM[l].setColorAt(k, COL.setRGB(c[0] * q, c[1] * q, c[2] * q)); }); });
      this.lampM.forEach((m) => (m.instanceColor.needsUpdate = true));
    }
    // people
    const umb = wx.rain > 0.12, cm = this.cam || cars[0].pos, O = this._o, PP = this.paper; PP.begin();
    for (const p of this.people) {
      if (!p.live) { if ((p.wait = (p.wait || 0) - dt) > 0) continue; this._spawnPerson(p, px, pz, false); if (!p.live) { p.wait = 1 + Math.random() * 3; continue; } }
      if (Math.abs(p.x - px) + Math.abs(p.z - pz) > 220) { p.live = false; continue; }
      let scare = 0; for (const c of cars) { const dx = p.x - c.pos.x, dz = p.z - c.pos.z, d2 = dx * dx + dz * dz; if (d2 < 150 && c.speed > 6 && Math.abs(c.pos.y - hillH(p.x, p.z)) < 3) { const d = Math.sqrt(d2) || 1; if (d < 3.4 || (c.vel.x * dx + c.vel.z * dz) / (d * c.speed) > 0.55) { scare = 1; p.push = Math.sign((dx * -p.tz + dz * p.tx) * p.side) || 1; } } }
      p.fear = scare ? 0.7 : (p.fear || 0) - dt; if (scare) { const o = p.off, s0 = p.s; p.off += p.push * dt * 7.5; this._where(p); if (Math.abs(p.off) > 6 || this.city.pointBlocked(p.x, p.z, hillH(p.x, p.z) + 1)) { p.off = o; p.s = s0 + p.dir * dt * 6; } } else p.off *= 1 - Math.min(1, dt * 0.5);
      const stop = p.talk && !scare, run = scare ? 2.2 : umb && !p.umb ? 1.5 : 1; if (!stop) { const s0 = p.s; p.s += p.dir * p.sp * run * (scare ? 2 : 1) * dt; this._where(p); if (p.s < 2 || p.s > p.e.d - 2 || (!scare && this.city.gm.road(p.x, p.z) < 0.2)) { p.s = s0; const a = p.dir > 0 ? p.e.b : p.e.a, q = this.city.graph.adj[a]; if (q.length === 2 && this.city.graph.nodes[a].bend) { const e = (q[0].e === p.e ? q[1] : q[0]).e, on = e.a === a; if (!e.deck) { if (on !== p.dir > 0) p.side *= -1; p.e = e; p.dir = on ? 1 : -1; p.s = on ? 2.1 : e.d - 2.1; } else p.dir *= -1; } else p.dir *= -1; } this._where(p); }
      if (Math.abs(cm.x - p.x) < 2.6 && Math.abs(cm.z - p.z) < 2.6 && cm.y < hillH(p.x, p.z) + 5) continue; // nobody walks into the lens
      p.ph += dt * (stop ? 0.7 : 5.4 * p.sp * run); const y = hillH(p.x, p.z) - 0.04, near = Math.hypot(p.x - px, p.z - pz) < 26; if (scare || p.fear > 0) { O.row = F.scared; O.flip = Math.floor(p.ph) & 1 ? 1 : -1; } else if (stop) { O.row = near && Math.floor(p.ph) % 3 ? F.wave : F.front; O.flip = p.side; } else pick(O, p.x, p.z, p.tx * p.dir, p.tz * p.dir, cm.x, cm.z, p.ph);
      PP.add(p.x, y, p.z, p.h, p.col, O.row, O.flip, (Math.floor(p.ph) & 1 ? 0.025 : -0.025) * (scare ? 3 : 1)); if (umb && p.umb && !(p.fear > 0)) { const l = Math.hypot(cm.x - p.x, cm.z - p.z) || 1; PP.add(p.x + (cm.x - p.x) / l * 0.05, y + 0.9, p.z + (cm.z - p.z) / l * 0.05, 1.75, 19, p.br, 1, 0.03); }
    }
    for (const q of this.extra) { if (q.idle) { if (Math.abs(q.x - px) + Math.abs(q.z - pz) > 300) continue; q.ph += dt * 1.1; const n = Math.floor(q.ph) % 6; q.row = q.flip < 0 && n < 2 ? F.wave : F.front + (n & 1); } if (q.walk) pick(O, q.x, q.z, q.hx, q.hz, cm.x, cm.z, q.ph); else { O.row = q.row ?? F.front; O.flip = q.flip || 1; } PP.add(q.x, q.y - 0.04, q.z, q.h || 1.95, q.col, O.row, O.flip, (Math.floor(q.ph || 0) & 1 ? 0.02 : -0.02)); }
    PP.end();
    for (let i = this.fallen.length - 1; i >= 0; i--) {
      const p = this.fallen[i], f = p.fall; f.t += dt;
      if (f.t > 5 && Math.hypot(p.x - px, p.z - pz) > 190) { this._setPost(p, 0); p.fall = null; this.fallen.splice(i, 1); continue; }
      if (f.a >= 1.5) continue; f.v += dt * 2.6 * Math.sin(f.a + 0.2); f.a += f.v * dt; if (f.a >= 1.5) f.a = 1.5; this._setPost(p, f.a);
    }
    // flying things
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const p = this.flying[i], v = p.v; v.t += dt;
      if (v.t > 4 && Math.hypot(p.x - px, p.z - pz) > 170) { p.v = null; this.flying.splice(i, 1); Q.setFromAxisAngle(UP, p.yaw); M.compose(V.set(p.x, p.y, p.z), Q, ONE); p.mesh.setMatrixAt(p.idx, M); p.mesh.instanceMatrix.needsUpdate = true; continue; }
      if (v.rest) continue;
      v.y -= 16 * dt; v.px += v.x * dt; v.py += v.y * dt; v.pz += v.z * dt; v.a += dt;
      const g = hillH(v.px, v.pz) + 0.25; if (v.py < g) { v.py = g; v.y *= -0.35; v.x *= 0.62; v.z *= 0.62; v.rx *= 0.6; v.rz *= 0.6; if (Math.abs(v.y) < 0.7 && Math.hypot(v.x, v.z) < 0.6) v.rest = true; }
      if (this.city.pointBlocked(v.px, v.pz, v.py)) { v.x *= -0.4; v.z *= -0.4; v.px += v.x * dt * 2; v.pz += v.z * dt * 2; }
      Q.setFromEuler(new THREE.Euler(v.a * v.rx, p.yaw, v.a * v.rz)); M.compose(V.set(v.px, v.py, v.pz), Q, ONE); p.mesh.setMatrixAt(p.idx, M); p.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
