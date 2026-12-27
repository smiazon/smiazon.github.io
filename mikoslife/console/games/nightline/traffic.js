// NIGHTLINE: civilian traffic and parked cars (instanced, knockable). Traffic obeys the lights; you do not have to.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plainShell } from './body.js';
import { SHAPES as CARSHAPES } from './shapes.js';
import { lightFor } from './street.js';
import { Z } from './net.js';
const laneOf = (e) => (e.hw > 11 ? e.hw * 0.5 : e.hw * 0.356) * (e.q === Z.fog ? -1 : 1), pace = (e) => (e.hwy || e.deck ? 22 : e.wild ? 16 : e.q === Z.hoshi && e.hw < 7 ? 7 : e.q === Z.givre ? 9 : e.q === Z.fork ? 14 : 11);

function colored(geo, r, g, b) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  const n = geo.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.deleteAttribute('uv');
  return geo;
}
function wheelsGeo(L, W, r, zf, zr) {
  const out = [];
  for (const z of [zf, zr]) for (const s of [-1, 1]) {
    out.push(colored(new THREE.CylinderGeometry(r, r, 0.24, 16).rotateZ(Math.PI / 2).translate(s * (W / 2 - 0.15), r, z), 0.02, 0.02, 0.022));
    out.push(colored(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.26, 10).rotateZ(Math.PI / 2).translate(s * (W / 2 - 0.15), r, z), 0.3, 0.31, 0.34));
  }
  return out;
}
// everyday shapes, built with the same body builder as the hero cars
const SHAPES = [CARSHAPES.saloon, CARSHAPES.hatch, CARSHAPES.van, { ...CARSHAPES.saloon, taxi: true }];
const SHELLS = new Map(); const shellOf = (S) => { let s = SHELLS.get(S.taxi ? 0 : S); if (!s) SHELLS.set(S.taxi ? 0 : S, (s = plainShell(S))); return s; };
function bodyGeo(S) {
  const s = shellOf(S), p = [colored(s.paint.clone(), 1, 1, 1), colored(s.glass.clone(), 0.02, 0.024, 0.032), colored(s.dark.clone(), 0.03, 0.03, 0.034), ...wheelsGeo(S.L, S.W, S.wheelR, S.zf, S.zr)];
  if (S.taxi) p.push(colored(new THREE.BoxGeometry(0.78, 0.05, 0.32).translate(0, S.roof + 0.02, -0.3), 0.03, 0.03, 0.034));
  return mergeGeometries(p.map(bare));
}
function lights(S) {
  const s = shellOf(S), p = [colored(s.head.clone(), 1, 0.9, 0.74), colored(s.tail.clone(), 0.5, 0.01, 0.01)];
  if (S.taxi) p.push(colored(new THREE.BoxGeometry(0.7, 0.2, 0.26).translate(0, S.roof + 0.13, -0.3), 1, 0.62, 0.12));
  return mergeGeometries(p.map(bare));
}
function bare(g) { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }

const COLORS = [0x8a8f99, 0x2b3a55, 0x6b1a1a, 0xc8c8c4, 0x1a1a1e, 0x40553a, 0x9a6a2a, 0x36455e, 0x6a4a34, 0x2a5a62, 0x8a8a7a, 0x2a2c30];

export class Traffic {
  constructor(scene, city, envMap, count = 44, parked = 26) {
    this.city = city; this.graph = city.graph; this.cars = []; this.time = 0;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.42, envMap, envMapIntensity: 1.15, side: THREE.DoubleSide });
    const lmat = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(3.2, 3.2, 3.2) });
    const all = count + parked, share = [0.42, 0.28, 0.16]; const ns = share.map((k) => Math.round(all * k)); ns.push(all - ns[0] - ns[1] - ns[2]);
    this.meshes = SHAPES.map((S, i) => ({ body: new THREE.InstancedMesh(bodyGeo(S), mat, ns[i]), light: new THREE.InstancedMesh(lights(S), lmat, ns[i]), n: ns[i], L: S.L }));
    const col = new THREE.Color();
    this.meshes.forEach((m, t) => {
      m.body.frustumCulled = m.light.frustumCulled = false;
      scene.add(m.body, m.light);
      for (let i = 0; i < m.n; i++) {
        m.body.setColorAt(i, t === 3 ? col.setHex(0xe0a010) : col.setHex(COLORS[Math.floor(Math.random() * COLORS.length)]).multiplyScalar(0.8));
        this.cars.push({ type: t, idx: i, home: t !== 3 && this.cars.filter((c) => c.home).length < parked && i % 2 === 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, yawRate: 0, mass: t === 2 ? 1.8 : t === 1 ? 1.0 : 1.2, a: 0, b: 0, t: 0, speed: 12, cruise: 12, mode: 'drive', knockT: 0, nmCd: 0, vis: new THREE.Vector3(), visYaw: 0 });
      }
    });
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.one = new THREE.Vector3(1, 1, 1); this.up = new THREE.Vector3(0, 1, 0);
    this.enabled = true; this.few = 1; this.keepClear = null;
  }
  spawnAround(px, pz, minD = 60, maxD = 380) {
    for (const c of this.cars) this._respawn(c, px, pz, minD, maxD, true);
  }
  _respawn(c, px, pz, minD, maxD, any = false) {
    const E = this.graph.edges; c.off = c.idx % 10 >= this.few * 10; if (c.off) { c.mode = 'off'; c.pos.set(px, -80, pz); c.vis.copy(c.pos); c.vel.set(0, 0, 0); return; }
    if (c.home) return this._park(c, px, pz, minD, maxD);
    for (let tries = 0; tries < 70; tries++) {
      const [a0, b0] = E[Math.floor(Math.random() * E.length)];
      const [a, b] = Math.random() < 0.5 ? [a0, b0] : [b0, a0];
      const A = this.graph.nodes[a], Bn = this.graph.nodes[b];
      const len = Math.hypot(Bn.x - A.x, Bn.z - A.z);
      const t = Math.random() * len;
      const x = A.x + (Bn.x - A.x) * t / len, z = A.z + (Bn.z - A.z) * t / len;
      const d = Math.hypot(x - px, z - pz);
      if (d < minD || d > maxD || (this.keepClear && Math.hypot(x - this.keepClear.x, z - this.keepClear.z) < 150) || (this.graph.edge(a, b).wild && Math.random() < 0.4)) continue;
      c.a = a; c.b = b; c.t = t; c.mode = 'drive';
      c.cruise = pace(this.graph.edge(a, b)) + Math.random() * 5; c.speed = c.cruise;
      this._placeOnEdge(c); c.vis.copy(c.pos); c.visYaw = c.yaw;
      return;
    }
    c.mode = 'away'; c.wait = 1 + Math.random() * 2; c.pos.set(px, -80, pz); c.vis.copy(c.pos); c.vel.set(0, 0, 0); // no road free near here: try again in a moment
  }
  /** leave a car at the kerb, clear of junctions, ramps and other parked cars */
  _park(c, px, pz, minD, maxD) {
    const E = this.graph.edges, N = this.graph.nodes;
    for (let k = 0; k < 90; k++) {
      const [a, b] = E[Math.floor(Math.random() * E.length)], A = N[a], Bn = N[b], e = this.graph.edge(a, b); if (e.hwy || e.deck || e.wild || e.round || e.hw < 6.4) continue;
      const len = e.d, m = e.old ? 24 : 15; if (len < m * 2) continue; const s = m + Math.random() * (len - m * 2), fx = (Bn.x - A.x) / len, fz = (Bn.z - A.z) / len, o = (Math.random() < 0.5 ? -1 : 1) * (e.hw - 1.05);
      const x = A.x + fx * s - fz * o, z = A.z + fz * s + fx * o, d = Math.hypot(x - px, z - pz);
      if (d < minD || d > maxD || (this.keepClear && Math.hypot(x - this.keepClear.x, z - this.keepClear.z) < 150)) continue;
      if (this.city.ramps.some((r) => Math.hypot(r.x - x, r.z - z) < 13) || this.cars.some((q) => q !== c && q.mode !== 'drive' && Math.hypot(q.pos.x - x, q.pos.z - z) < 7)) continue;
      c.mode = 'parked'; c.speed = 0; c.yawRate = 0; c.vel.set(0, 0, 0); c.a = c.b = -1; c.yaw = Math.atan2(fx, fz) + (o < 0 ? Math.PI : 0) + (Math.random() - 0.5) * 0.06;
      c.pos.set(x, this.city.groundAt(x, z, 0.5), z); c.vis.copy(c.pos); c.visYaw = c.yaw; return;
    }
    c.mode = 'parked'; c.pos.set(px, -60, pz); c.vis.copy(c.pos); c.vel.set(0, 0, 0);
  }
  _placeOnEdge(c) {
    const A = this.graph.nodes[c.a], Bn = this.graph.nodes[c.b];
    const dx = Bn.x - A.x, dz = Bn.z - A.z, len = Math.hypot(dx, dz);
    const fx = dx / len, fz = dz / len;
    const e = this.graph.edge(c.a, c.b), lane = laneOf(e); c.e = e;
    c.len = len;
    c.pos.set(A.x + fx * c.t - fz * lane, 0, A.z + fz * c.t + fx * lane);
    c.pos.y = this.city.groundAt(c.pos.x, c.pos.z, e.deck ? A.y + (Bn.y - A.y) * c.t / len + 0.4 : 0.5);
    c.yaw = Math.atan2(fx, fz);
    c.vel.set(fx * c.speed, 0, fz * c.speed);
  }
  update(dt, px, pz) {
    if (!this.enabled) return;
    this.time += dt;
    for (const c of this.cars) {
      c.nmCd -= dt; if (c.mode === 'away') { if ((c.wait -= dt) < 0) this._respawn(c, px, pz, 150, 380); continue; }
      if (c.mode === 'drive') {
        // keep distance to car ahead on same edge
        let want = c.cruise;
        for (const o of this.cars) {
          if (o === c || o.mode !== 'drive' || o.a !== c.a || o.b !== c.b) continue;
          const gap = o.t - c.t;
          if (gap > 0 && gap < 16) want = Math.min(want, Math.max(0, (gap - 7) * 1.1), o.speed + 3);
        }
        // slow before turning
        const nb = this.graph.nodes[c.b]; if (c.len - c.t < 14 && nb.deg > 2) want = Math.min(want, 9);
        // red light: roll up to the line and wait
        const stop = c.len - (nb.old ? 14 : c.e.hw + 5.5);
        if (nb.light && c.t < stop + 2 && c.t > stop - 26) { const A = this.graph.nodes[c.a], s = lightFor(nb, (nb.x - A.x) / c.len, (nb.z - A.z) / c.len, this.lightTime ?? this.time); if (s === 0 || (s === 1 && c.t < stop - 6)) want = Math.min(want, Math.max(0, (stop - c.t) * 0.95)); }
        c.speed += (want - c.speed) * Math.min(1, dt * (want < c.speed ? 4 : 1.5));
        c.t += c.speed * dt;
        if (c.t >= c.len) {
          const opts = this.graph.adj[c.b].filter((e) => e.to !== c.a);
          const pick = opts.length ? opts[Math.floor(Math.random() * opts.length)].to : c.a;
          c.a = c.b; c.b = pick; c.t = 0;
          c.cruise = pace(this.graph.edge(c.a, pick)) + Math.random() * 5;
        }
        this._placeOnEdge(c);
        c.vis.lerp(c.pos, Math.min(1, dt * 5));
        let dy = c.yaw - c.visYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        c.visYaw += dy * Math.min(1, dt * 5);
      } else if (c.mode === 'knocked') {
        // knocked: free sliding body
        c.knockT += dt;
        const sp = Math.hypot(c.vel.x, c.vel.z);
        if (sp > 0.01) { const k = Math.max(0, sp - 7 * dt) / sp; c.vel.x *= k; c.vel.z *= k; }
        c.yawRate *= 1 - Math.min(1, dt * 2);
        c.pos.x += c.vel.x * dt; c.pos.z += c.vel.z * dt;
        c.yaw += c.yawRate * dt;
        const contacts = this._ct || (this._ct = []);
        const n = this.city.collideCircle(c.pos.x, c.pos.z, c.pos.y, 1.2, contacts);
        for (let i = 0; i < n; i++) { const k = contacts[i]; c.pos.x += k.nx * k.pen; c.pos.z += k.nz * k.pen; const vn = c.vel.x * k.nx + c.vel.z * k.nz; if (vn < 0) { c.vel.x -= 1.3 * vn * k.nx; c.vel.z -= 1.3 * vn * k.nz; } }
        c.pos.y = this.city.groundAt(c.pos.x, c.pos.z, c.pos.y + 0.5);
        c.vis.copy(c.pos); c.visYaw = c.yaw;
        if (c.knockT > 5 && sp < 2) this._respawn(c, px, pz, 140, 380);
      }
      const d = Math.hypot(c.pos.x - px, c.pos.z - pz);
      if (d > 460 && !c.off) this._respawn(c, px, pz, 160, 380);
    }
    // write instances
    for (const c of this.cars) {
      const m = this.meshes[c.type];
      this.q.setFromAxisAngle(this.up, c.visYaw);
      this.m4.compose(c.vis, this.q, this.one);
      m.body.setMatrixAt(c.idx, this.m4);
      if (c.mode === 'parked') this.m4.makeScale(0, 0, 0); // engine off, lights off
      m.light.setMatrixAt(c.idx, this.m4);
    }
    for (const m of this.meshes) { m.body.instanceMatrix.needsUpdate = true; m.light.instanceMatrix.needsUpdate = true; }
  }
  /** called when a racer touches this traffic car */
  knock(c) { if (c.mode !== 'knocked') { c.mode = 'knocked'; c.knockT = 0; } }
  /** collision proxy: in drive mode the body uses its kinematic pos */
  setVisible(v) { this.enabled = v; for (const m of this.meshes) { m.body.visible = v; m.light.visible = v; } }
}
