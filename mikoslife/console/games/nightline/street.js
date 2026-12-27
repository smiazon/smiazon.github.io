// NIGHTLINE: street life. Traffic lights, people on the pavement, things to knock over, steam from the drains.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { B, N, RW, hillH, mulberry, districtOf } from './city.js';

const CYCLE = 22;
/** traffic light for traffic entering a junction. ns: travelling north-south. 2 green, 1 amber, 0 red */
export function lightFor(i, j, ns, t) {
  let p = (t + ((i * 7 + j * 5) % 4) * 2.5) % CYCLE; if (!ns) p = (p + CYCLE / 2) % CYCLE;
  return p < 8.5 ? 2 : p < 10 ? 1 : 0;
}
export const hasLight = (i, j) => i > 0 && j > 0 && i < N && j < N && i !== j && i + j !== N && !(i <= 4 && j >= 7);

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0), COL = new THREE.Color();

export class Street {
  constructor(scene, city) {
    this.scene = scene; this.city = city; this.t = 0;
    this._lights(); this._people(150); this._props(); this._steam();
  }
  // ---------- traffic lights ----------
  _lights() {
    this.nodes = []; this.posts = [];
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) if (hasLight(i, j)) this.nodes.push([i, j]);
    const pole = mergeGeometries([new THREE.CylinderGeometry(0.09, 0.13, 6, 6).translate(0, 3, 0), new THREE.BoxGeometry(4.6, 0.12, 0.12).translate(-2.2, 5.85, 0), new THREE.BoxGeometry(0.34, 1.0, 0.24).translate(-4.2, 5.7, 0), new THREE.BoxGeometry(0.3, 0.95, 0.22).translate(0, 3.4, 0.16)]);
    const n = this.nodes.length * 4;
    const pm = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.7, metalness: 0.5 }), n);
    const lampG = mergeGeometries([new THREE.CircleGeometry(0.13, 12).translate(-4.2, 0, 0.13), new THREE.CircleGeometry(0.11, 12).translate(0, -2.3, 0.28)]);
    this.lampM = [0, 1, 2].map(() => new THREE.InstancedMesh(lampG, new THREE.MeshBasicMaterial({ color: 0xffffff }), n));
    this.heads = []; let k = 0;
    // one mast per approach, on the far right corner, facing the traffic that has to read it
    for (const [i, j] of this.nodes) for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const x = i * B + dx * (RW + 1.0) - dz * (RW + 1.0), z = j * B + dz * (RW + 1.0) + dx * (RW + 1.0);
      const yaw = Math.atan2(-dx, -dz); Q.setFromAxisAngle(UP, yaw); M.compose(V.set(x, hillH(x, z), z), Q, ONE); pm.setMatrixAt(k, M);
      [6.02, 5.7, 5.38].forEach((y, l) => { M.compose(V.set(x, y, z), Q, ONE); this.lampM[l].setMatrixAt(k, M); });
      this.posts.push({ x, z, y: hillH(x, z), yaw, idx: k, meshes: [pm], lamps: [6.02, 5.7, 5.38] }); this.heads.push({ i, j, ns: dz !== 0 }); k++;
    }
    pm.frustumCulled = false; this.scene.add(pm); this.lampM.forEach((m) => { m.frustumCulled = false; m.setColorAt(0, COL); this.scene.add(m); });
    this.lightT = 0;
  }
  // ---------- people ----------
  _people(n) {
    this.pn = n; const r = mulberry(9);
    const part = (g, leg, arm, skin) => { g = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g; const c = g.attributes.position.count; g.setAttribute('aP', new THREE.Float32BufferAttribute(new Float32Array(c * 3).map((_, q) => [leg, arm, skin][q % 3]), 3)); g.deleteAttribute('uv'); return g; };
    const geo = mergeGeometries([
      part(new THREE.CapsuleGeometry(0.17, 0.42, 3, 8).scale(1.15, 1, 0.8).translate(0, 1.18, 0), 0, 0, 0),
      part(new THREE.SphereGeometry(0.115, 8, 7).translate(0, 1.66, 0), 0, 0, 1), part(new THREE.SphereGeometry(0.123, 8, 5, 0, 6.3, 0, 1.7).translate(0, 1.68, -0.015), 0, 0, 2),
      part(new THREE.CapsuleGeometry(0.075, 0.68, 2, 6).translate(-0.09, 0.44, 0), 1, 0, 2), part(new THREE.CapsuleGeometry(0.075, 0.68, 2, 6).translate(0.09, 0.44, 0), -1, 0, 2),
      part(new THREE.CapsuleGeometry(0.055, 0.46, 2, 6).translate(-0.25, 1.14, 0), 0, 1, 0), part(new THREE.CapsuleGeometry(0.055, 0.46, 2, 6).translate(0.25, 1.14, 0), 0, -1, 0)]);
    geo.setAttribute('aW', new THREE.InstancedBufferAttribute(this.pw = new Float32Array(n * 2), 2));
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; attribute vec2 aW; varying float vSkin;')
        .replace('#include <begin_vertex>', `vec3 transformed = position; vSkin = aP.z;
          float sw = sin(aW.x) * aW.y; if (aP.x != 0.0) { float h = 0.86 - transformed.y; float a = sw * aP.x * 0.55; transformed.z += sin(a) * h; transformed.y += (1.0 - cos(a)) * h; }
          if (aP.y != 0.0) { float h = 1.4 - transformed.y; float a = sw * aP.y * 0.5; transformed.z += sin(a) * h; }
          transformed.y += abs(cos(aW.x)) * 0.03 * aW.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSkin;').replace('#include <color_fragment>', '#include <color_fragment>\n if (vSkin > 1.5) diffuseColor.rgb = vec3(0.02, 0.022, 0.03) + diffuseColor.rgb * 0.12; else if (vSkin > 0.5) diffuseColor.rgb = mix(vec3(0.42, 0.26, 0.17), vec3(0.12, 0.06, 0.04), fract(diffuseColor.r * 37.0));');
    };
    this.pm = new THREE.InstancedMesh(geo, mat, n);
    const ug = mergeGeometries([new THREE.ConeGeometry(0.62, 0.26, 10, 1, true).translate(0, 2.12, 0.05), new THREE.CylinderGeometry(0.012, 0.012, 0.95, 4).translate(0, 1.7, 0.05)]);
    this.um = new THREE.InstancedMesh(ug, new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide, emissive: 0x111111 }), n);
    const coats = [0x7a2430, 0x23466b, 0xb08a3a, 0x3f5a44, 0x8d8f98, 0x5b3f78, 0xc9c2b4, 0x20242c, 0xa6512d, 0x2f7f83], brolly = [0x0f1118, 0xb02a3a, 0x1f5fa8, 0xd8b23a, 0x121824, 0x5a2a7a, 0xd4dae2, 0x1a1d22];
    this.people = [];
    for (let i = 0; i < n; i++) {
      this.people.push({ x: 0, z: 0, ax: 0, dir: 1, sp: 1 + r() * 0.7, ph: r() * 6, off: 0, line: 0, w: 1, umb: r() < 0.6, h: 0.92 + r() * 0.16, live: false, talk: r() < 0.16 });
      this.pm.setColorAt(i, COL.setHex(coats[Math.floor(r() * coats.length)])); this.um.setColorAt(i, COL.setHex(brolly[Math.floor(r() * brolly.length)]));
    }
    this.pm.frustumCulled = this.um.frustumCulled = false; this.scene.add(this.pm, this.um);
  }
  _spawnPerson(p, px, pz, any) {
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * 6.28, d = any ? 15 + Math.random() * 130 : 105 + Math.random() * 45, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
      const ax = Math.random() < 0.5 ? 0 : 1; // 0: walks along z
      const line = Math.round((ax ? z : x) / B) * B + (Math.random() < 0.5 ? -1 : 1) * (RW + 0.8 + Math.random() * 1.1);
      const s = ax ? x : z, X = ax ? s : line, Z = ax ? line : s;
      if (X < -8 || Z < -8 || X > N * B + 8 || Z > N * B + 8 || this.city.pointBlocked(X, Z, 1)) continue;
      const cell = ((s % B) + B) % B; if (cell < RW + 2 || cell > B - RW - 2) continue;
      if (this.city.hitsDiag(X - 1, Z - 1, X + 1, Z + 1, RW)) continue;
      if (districtOf(Math.min(N - 1, Math.max(0, Math.floor(X / B))), Math.min(N - 1, Math.max(0, Math.floor(Z / B)))) === 'harbor' && Math.random() < 0.7) continue;
      p.ax = ax; p.line = line; p.s = s; p.dir = Math.random() < 0.5 ? -1 : 1; p.off = 0; p.live = true; p.turn = 0; return;
    }
    p.live = false;
  }
  // ---------- knockable things ----------
  _props() {
    const c = this.city, r = mulberry(31);
    for (const nd of c.graph.nodes) { // bins and paper boxes on the corners, cones at the harbor
      if (nd.j < 0 || r() < 0.35) continue; const sx = r() < 0.5 ? -1 : 1, sz = r() < 0.5 ? -1 : 1, x = nd.x + sx * (RW + 1 + r() * 5), z = nd.z + sz * (RW + 1.2);
      if (c.pointBlocked(x, z, 0.5) || c.hitsDiag(x - 1, z - 1, x + 1, z + 1, RW)) continue; c.props.push({ kind: nd.x > 700 ? 3 : r() < 0.5 ? 0 : 1, x, z, yaw: Math.round(r() * 4) * 1.57 });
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
    const r = mulberry(12), pts = []; for (const nd of this.city.graph.nodes) if (nd.j >= 0 && r() < 0.3) pts.push([nd.x + (r() - 0.5) * 30, nd.z + (r() < 0.5 ? 1 : -1) * (12 + r() * 14)]);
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
      this.heads.forEach((h, k) => { const s = lightFor(h.i, h.j, h.ns, this.t); [0, 1, 2].forEach((l) => { const c = on[l], q = s === l ? 1 : 0.03; this.lampM[l].setColorAt(k, COL.setRGB(c[0] * q, c[1] * q, c[2] * q)); }); });
      this.lampM.forEach((m) => (m.instanceColor.needsUpdate = true));
    }
    // people
    const umb = wx.rain > 0.12;
    this.people.forEach((p, i) => {
      if (!p.live) { this._spawnPerson(p, px, pz, false); if (!p.live) { M.compose(V.set(0, -50, 0), Q, ONE); this.pm.setMatrixAt(i, M); this.um.setMatrixAt(i, M); return; } }
      const x = p.ax ? p.s : p.line + p.off, z = p.ax ? p.line + p.off : p.s;
      if (Math.abs(x - px) + Math.abs(z - pz) > 230) { p.live = false; }
      let scare = 0;
      for (const c of cars) { const dx = x - c.pos.x, dz = z - c.pos.z, d2 = dx * dx + dz * dz; if (d2 < 150 && c.speed > 6) { const d = Math.sqrt(d2) || 1, to = (c.vel.x * dx + c.vel.z * dz) / (d * c.speed); if (d < 3.2 || to > 0.55) { scare = 1; const lat = p.ax ? dz : dx; p.push = Math.sign(lat || 1); } } }
      if (scare) { const o = p.off + p.push * dt * 7; const X = p.ax ? p.s : p.line + o, Z = p.ax ? p.line + o : p.s; if (Math.abs(o) < 6 && !this.city.pointBlocked(X, Z, 1)) p.off = o; else p.s += p.dir * dt * 6; }
      else p.off *= 1 - Math.min(1, dt * 0.5);
      const cell = ((p.s % B) + B) % B, stop = p.talk && !scare; if (!stop) { p.s += p.dir * (p.sp + scare * 4 + (umb && !p.umb ? 1.6 : 0)) * dt; if ((cell < RW + 1.4 && p.dir < 0) || (cell > B - RW - 1.4 && p.dir > 0)) p.dir *= -1; }
      const close = this.cam && Math.abs(this.cam.x - x) < 3 && Math.abs(this.cam.z - z) < 3 && this.cam.y < 6; // nobody walks into the lens
      const run = scare ? 1.6 : umb && !p.umb ? 1.35 : 1; p.ph += dt * (stop ? 0 : 6.5 * p.sp * run); this.pw[i * 2] = p.ph; this.pw[i * 2 + 1] = stop ? 0 : run;
      const wantYaw = p.ax ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (p.dir > 0 ? 0 : Math.PI);
      Q.setFromAxisAngle(UP, stop ? i * 2.4 : wantYaw); M.compose(V.set(x, hillH(x, z) - (close ? 60 : 0), z), Q, ONE.setScalar(p.h)); this.pm.setMatrixAt(i, M);
      if (umb && p.umb) this.um.setMatrixAt(i, M); else { M.compose(V.set(0, -50, 0), Q, ONE); this.um.setMatrixAt(i, M); }
    });
    ONE.setScalar(1);
    this.pm.instanceMatrix.needsUpdate = this.um.instanceMatrix.needsUpdate = true; this.pm.geometry.attributes.aW.needsUpdate = true;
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
