// NIGHTLINE: police. Patrols that notice you, a chase that grows, and ways to lose it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Car } from './car.js';
import { buildCar } from './body.js';
import { AIDriver } from './ai.js';
import { COP } from './data.js';

const COPPER = { skill: 0.98, aggro: 0, nitroLove: 0, line: 0.6 };
const UNITS = [3, 2, 3, 4, 5, 6]; // cars on you at each heat level

export class Police {
  constructor(scene, city, envMap, beamMat) {
    this.scene = scene; this.city = city; this.graph = city.graph; this.env = envMap; this.beamMat = beamMat;
    this.units = []; this.blocks = []; this.spikes = null; this.pool = []; this.heli = null;
    this.heat = 0; this.hide = 0; this.bust = 0; this.seen = false; this.state = 'calm'; this.t = 0;
    this.last = new THREE.Vector3(); this.blockT = 14; this.fields = new Map(); this.losT = 0; this.active = false; this.ev = []; this.grace = 0; this.near = 1e9;
  }
  _make() {
    const model = this.pool.pop() || buildCar(COP, { paint: '#f2f2ee', paint2: '#0b0c10', tone: 2, finish: 0, wheel: 5, rimCol: '#2a2c30', glow: '', tint: 2, plate: 'PHPD ' + (10 + Math.floor(Math.random() * 80)), number: String(10 + Math.floor(Math.random() * 80)), numCol: '#12236b' }, this.env, { layer: 1, beams: this.beamMat }); this.scene.add(model.root);
    const car = new Car(COP, model);
    return { car, model, trails: [], cop: true, lastRear: [null, null], see: false, ram: 0, flash: Math.random() };
  }
  start(n, px, pz) {
    this.stop(); this.active = true;
    for (let i = 0; i < n; i++) this._add(px, pz, 150, 420);
  }
  stop() {
    for (const u of [...this.units, ...this.blocks]) this._drop(u); if (this.heli) this.heli.on = false; this._heliHide();
    this.units = []; this.blocks = []; this.heat = 0; this.hide = 0; this.bust = 0; this.state = 'calm'; this.active = false; this.ev = [];
    if (this.spikes) { this.scene.remove(this.spikes.mesh); this.spikes = null; }
  }
  _drop(u) { this.scene.remove(u.model.root); this.pool.push(u.model); }
  field(id) { let f = this.fields.get(id); if (!f) { f = this.graph.distField(id); this.fields.set(id, f); } return f; }
  _add(px, pz, minD, maxD, ahead) {
    const u = this._make();
    u.ai = new AIDriver(u.car, COPPER, this.graph);
    this._place(u, px, pz, minD, maxD, ahead);
    this.units.push(u); return u;
  }
  _place(u, px, pz, minD, maxD, dir) {
    this.px = px; this.pz = pz; const E = this.graph.edges, N = this.graph.nodes;
    for (let k = 0; k < 160; k++) {
      const [a0, b0] = E[Math.floor(Math.random() * E.length)], [a, b] = Math.random() < 0.5 ? [a0, b0] : [b0, a0];
      const A = N[a], Bn = N[b], len = Math.hypot(Bn.x - A.x, Bn.z - A.z), t = 0.2 + Math.random() * 0.6, e = this.graph.edge(a, b), o = e.hw * 0.36; if (e.deck && k < 120) continue;
      const fx = (Bn.x - A.x) / len, fz = (Bn.z - A.z) / len, x = A.x + fx * len * t - fz * o, z = A.z + fz * len * t + fx * o, d = Math.hypot(x - px, z - pz);
      if (d < minD || d > maxD) continue;
      if (dir && k < 110 && ((x - px) * dir[0] + (z - pz) * dir[1]) / d < 0.3) continue;
      return this._on(u, a, b, t);
    }
    // few roads round here, like the island: the one that comes closest to the distance asked for
    let best = null, v = 1e9; for (const [a, b] of E) { const e = this.graph.edge(a, b); if (e.deck) continue; const d = Math.hypot((N[a].x + N[b].x) / 2 - px, (N[a].z + N[b].z) / 2 - pz), q = d < minD ? (minD - d) * 3 : d - maxD; if (q < v) { v = q; best = [a, b]; } } if (best) this._on(u, best[0], best[1], 0.5);
  }
  _on(u, a, b, t) {
    const N = this.graph.nodes, A = N[a], Bn = N[b], e = this.graph.edge(a, b), len = Math.hypot(Bn.x - A.x, Bn.z - A.z), fx = (Bn.x - A.x) / len, fz = (Bn.z - A.z) / len, o = e.hw * 0.36;
    u.car.place(A.x + fx * len * t - fz * o, A.z + fz * len * t + fx * o, Math.atan2(fx, fz), this.city, e.deck ? A.y + (Bn.y - A.y) * t : 0);
    u.ai.next = b; u.ai.prev = a; u.ai.prevPos = A; u.goal = this._randomGoal(); u.ai.field = this.field(u.goal); u.see = false;
  }
  _randomGoal(x = this.px, z = this.pz) { const all = this.graph.nodes.filter((d) => !d.bend && d.j >= 0), l = x === undefined ? all : all.filter((d) => Math.hypot(d.x - x, d.z - z) < 640), n = l.length > 3 ? l : all; return n[Math.floor(Math.random() * n.length)].id; }
  /** clear line of sight between two points at eye height */
  sees(a, b, range) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d > range) return false;
    const n = Math.ceil(d / 5);
    for (let i = 1; i < n; i++) if (this.city.pointBlocked(a.x + dx * i / n, a.z + dz * i / n, Math.max(a.y, b.y) + 1.3)) return false;
    return true;
  }
  /** something a patrol would act on, if one can see it */
  provoke(amount, P) {
    if (!this.active || this.grace > 0) return;
    if (this.state !== 'calm') { if (this.seen) this.heat = Math.min(5, this.heat + amount * 0.5); return; }
    if (this.units.some((u) => this.sees(u.car.pos, P.pos, 75))) this.begin(1 + amount * 0.4, P);
  }
  begin(heat, P) {
    if (this.grace > 0) return;
    this.active = true;
    if (this.state === 'calm') { this.ev.push('spotted'); this.blockT = 12; }
    this.heat = Math.max(this.heat, Math.min(5, heat)); this.state = 'chase'; this.hide = 0; this.bust = 0; this.last.copy(P.pos);
  }
  /** returns nothing; pushes 'spotted' | 'lost' | 'busted' | 'heat' | 'block' | 'spikes' into this.ev */
  update(dt, P, dark, traffic) {
    if (!this.active || this.state === 'arrest') return;
    this.px = P.pos.x; this.pz = P.pos.z; this.t += dt; if (this.grace > 0) this.grace -= dt;
    const spd = P.speed, range = (dark ? 42 : 100) * (this.fogK || 1);
    // who can see you (10 times a second)
    this.losT -= dt;
    if (this.losT <= 0) {
      this.losT = 0.1; this.seen = false; this.near = 1e9;
      for (const u of this.units) {
        const d = u.car.pos.distanceTo(P.pos);
        u.see = this.sees(u.car.pos, P.pos, this.state === 'calm' ? 70 : range);
        if (u.see) this.seen = true;
        if (d < this.near) { this.near = d; this.nearest = u; }
      }
      if (this.heli && this.heli.on && this.heli.lock > 0.5) this.seen = true;
      if (this.state === 'calm' && this.seen && spd > 37) { this.begin(1, P); }
      if (this.seen) this.last.copy(P.pos);
    }
    if (this.state === 'chase') {
      const before = Math.floor(this.heat);
      if (this.seen) { this.hide = Math.max(0, this.hide - dt * 1.5); this.heat = Math.min(5, this.heat + dt * 0.022); }
      else {
        const need = 6 + this.heat * 2.2;
        this.hide += dt / need;
        if (this.hide >= 1) { this.ev.push('lost'); this.finalHeat = this.heat; this._calm(P); return; }
      }
      if (Math.floor(this.heat) > before) this.ev.push('heat');
      // pinned: slow with a cruiser on you
      if (spd < 3.5 && this.near < 9 && P.grounded) { this.bust += dt / 3; if (this.bust >= 1) { this.ev.push('busted'); this.finalHeat = this.heat; this.state = 'arrest'; return; } }
      else this.bust = Math.max(0, this.bust - dt * 0.8);
      const want = UNITS[Math.min(5, Math.floor(this.heat))];
      if (this.units.length < want) { const v = spd > 5 ? [P.vel.x / spd, P.vel.z / spd] : null; this._add(P.pos.x, P.pos.z, 130, 240, v); }
      if (this.heat >= 3) this._roadblock(dt, P);
      if (this.heat >= 4 && !(this.heli && this.heli.on)) this._heliCall(P);
    }
    this._heliFly(dt, P);
    for (const u of this.units) this._drive(u, dt, P, traffic);
    // roadblock cars and spikes behind you go away
    for (let i = this.blocks.length - 1; i >= 0; i--) { const b = this.blocks[i]; b.car.syncModel(dt); this._lights(b, true); if (b.car.pos.distanceTo(P.pos) > 260 || this.state === 'calm') { this._drop(b); this.blocks.splice(i, 1); } }
    if (this.spikes) {
      const s = this.spikes, dx = P.pos.x - s.x, dz = P.pos.z - s.z, along = dx * s.fx + dz * s.fz, side = dx * -s.fz + dz * s.fx;
      if (Math.abs(along) < 1.4 && Math.abs(side - s.o) < 2.6 && P.grounded && P.flat <= 0) { P.flat = 9; this.ev.push('spikes'); }
      if (Math.hypot(dx, dz) > 260 || this.state === 'calm') { this.scene.remove(s.mesh); this.spikes = null; }
    }
  }
  _calm() {
    this.grace = 7; this.state = 'calm'; this.heat = 0; this.hide = 0; this.bust = 0; this.seen = false;
    if (this.heli) this.heli.on = false; while (this.units.length > 3) { this._drop(this.units.pop()); }
    for (const u of this.units) { u.goal = this._randomGoal(); u.ai.field = this.field(u.goal); }
  }
  _drive(u, dt, P, traffic) {
    const c = u.car, d = Math.hypot(P.pos.x - c.pos.x, P.pos.z - c.pos.z);
    if (d > 460 || c.pos.y < -5) { const spd = P.speed; this._place(u, P.pos.x, P.pos.z, this.state === 'chase' ? 130 : 200, this.state === 'chase' ? 260 : 420, this.state === 'chase' && spd > 5 ? [P.vel.x / spd, P.vel.z / spd] : null); }
    const chase = this.state === 'chase';
    this._lights(u, chase);
    const tgt = chase ? this.last : null;
    if (chase) { const n = this.graph.nearestNode(tgt.x, tgt.z, tgt.y); if (n !== u.goal) { u.goal = n; u.ai.field = this.field(n); } }
    else if (u.ai.next === u.goal && Math.hypot(this.graph.nodes[u.goal].x - c.pos.x, this.graph.nodes[u.goal].z - c.pos.z) < 30) { u.goal = this._randomGoal(); u.ai.field = this.field(u.goal); }
    let inp;
    if (chase && u.see && d < 85) {
      // straight at where you will be; each unit takes a slightly different spot around you
      const i = this.units.indexOf(u), lead = Math.min(1.1, d / (c.speed + 14));
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), slot = [[0, -1.5], [2.4, 1.5], [-2.4, 1.5], [0, 6], [2.6, -2]][i % 5];
      const k = Math.min(1, d / 30);
      const tx = P.pos.x + P.vel.x * lead + (fx * slot[1] - fz * slot[0]) * (1 - k * 0.5), tz = P.pos.z + P.vel.z * lead + (fz * slot[1] + fx * slot[0]) * (1 - k * 0.5);
      const cf = Math.sin(c.yaw), cz = Math.cos(c.yaw), dx = tx - c.pos.x, dz = tz - c.pos.z, ang = Math.atan2(dx * -cz + dz * cf, dx * cf + dz * cz);
      // hold station around you; now and then one commits to a shove, but nobody pushes a stopped car down the road
      u.ramT = (u.ramT ?? 3 + Math.random() * 4) - dt; if (u.ramT < -0.9) u.ramT = 4 + Math.random() * 5 - this.heat * 0.6;
      const ram = u.ramT < 0 && P.speed > 14 && d < 24, over = c.speed > P.speed * 1.02 + Math.max(0, d - 5.2) * 0.85 + (ram ? 7 : 0);
      inp = { throttle: over ? 0 : 1, brake: (over && c.speed > P.speed + 1.5) || (over && P.speed < 6 && c.speed > 0.6) || (Math.abs(ang) > 1.2 && c.speed > 16) ? 0.8 : 0, steer: Math.max(-1, Math.min(1, ang * 2.2)), handbrake: Math.abs(ang) > 1.6 && c.speed > 13, nitro: d > 45 && this.heat > 2.5, analog: true };
      if (c.speed < 2 && d > 10) { u.stuck = (u.stuck || 0) + dt; } else if (c.speed > 5) u.stuck = 0;
      if (u.stuck > 1.3) u.back = 1; if (u.stuck > 1.3) u.stuck = 0;
      if (u.back > 0) { u.back -= dt; inp = { throttle: 0, brake: 1, steer: -inp.steer, handbrake: false, nitro: false, analog: true }; }
      u.ai.rerouteT = 0;
    } else {
      inp = u.ai.update(dt, { player: null, traffic, gapToPlayer: 0 });
      if (!chase && c.speed > 13) { inp.throttle = 0; if (c.speed > 16) inp.brake = 0.4; }
      if (u.ai.respawn) { u.ai.respawn = false; this._place(u, P.pos.x, P.pos.z, 140, 300); }
    }
    c.rubber = chase ? 0.92 + Math.min(5, this.heat) * 0.045 : 0.9;
    c.nitro = 1;
    u.input = inp;
  }
  /** slow alternating roof lights: under two changes a second, never a strobe */
  _lights(u, on) {
    const k = on ? 0.5 + 0.5 * Math.sin((this.t + u.flash) * 6.28 * 1.1) : 0;
    u.model.bar.red.color.setRGB(on ? 0.4 + 5 * k : 0.12, 0, 0); u.model.bar.blue.color.setRGB(0, on ? 0.3 * (1 - k) : 0, on ? 0.4 + 6 * (1 - k) : 0.16);
    u.k = k;
  }
  _roadblock(dt, P) {
    this.blockT -= dt;
    if (this.blockT > 0 || this.blocks.length || P.speed < 14 || !this.seen) return;
    this.blockT = 22 - this.heat * 2;
    const vx = P.vel.x / P.speed, vz = P.vel.z / P.speed;
    // follow the road you are on, two junctions ahead
    const q = this.graph.nearestOnRoad(P.pos.x, P.pos.z, P.pos.y), N = this.graph.nodes;
    const fwd = (vx * q.ax + vz * q.az) > 0; let a = fwd ? q.a : q.b, b = fwd ? q.b : q.a;
    for (let k = 0; k < 14; k++) {
      const A = N[a], Bn = N[b], L = Math.hypot(Bn.x - A.x, Bn.z - A.z), fx = (Bn.x - A.x) / L, fz = (Bn.z - A.z) / L;
      const x = A.x + fx * L * 0.55, z = A.z + fz * L * 0.55, d = Math.hypot(x - P.pos.x, z - P.pos.z);
      if (d > 120 && d < 300 && q.e.hw > 6 && !q.e.deck) {
        const gap = Math.random() < 0.5 ? -1 : 1;
        for (const o of [-1.0 * gap, -6.4 * gap]) {
          const u = this._make(); u.car.place(x - fz * o, z + fx * o, Math.atan2(fx, fz) + Math.PI / 2 + (Math.random() - 0.5) * 0.4, this.city); u.car.mass = 2.4; u.block = true; this.blocks.push(u);
        }
        if (this.heat >= 4 && !this.spikes) this._spike(x + fx * 5, z + fz * 5, fx, fz, 5.4 * gap);
        this.ev.push('block'); return;
      }
      let best = -1, bd = 0.6; for (const e of this.graph.adj[b]) { const t = N[e.to], dd = Math.hypot(t.x - Bn.x, t.z - Bn.z), dot = ((t.x - Bn.x) * fx + (t.z - Bn.z) * fz) / dd; if (dot > bd) { bd = dot; best = e.to; } }
      if (best < 0) return; a = b; b = best;
    }
  }
  _spike(x, z, fx, fz, o) {
    const g = new THREE.BoxGeometry(5, 0.05, 0.5), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, 0.2) }));
    const px = x - fz * o, pz = z + fx * o; m.position.set(px, this.city.groundAt(px, pz, 1) + 0.04, pz); m.rotation.y = Math.atan2(fx, fz); this.scene.add(m);
    this.spikes = { x, z, fx, fz, o, mesh: m };
  }
  // ---------- helicopter: a searchlight that lags behind you. Stay out of the pool, or go where it cannot look ----------
  _heliBuild() {
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), G = new THREE.Group();
    const cab = new THREE.SphereGeometry(1.35, 14, 10).scale(0.85, 0.85, 1.5), body = mergeGeometries([cab, box(0.34, 0.4, 5, 0, 0.35, -3.6), box(0.1, 1.5, 0.8, 0, 1.0, -6), box(1.9, 0.08, 0.5, 0, 0.4, -5.6), box(0.09, 0.09, 3.6, -0.95, -1.5, 0.1), box(0.09, 0.09, 3.6, 0.95, -1.5, 0.1), box(0.07, 0.7, 0.07, -0.95, -1.1, 0.9), box(0.07, 0.7, 0.07, 0.95, -1.1, 0.9), box(0.3, 0.5, 0.3, 0, 1.3, 0)].map((g) => g.toNonIndexed()));
    G.add(new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: 0x1b2233, roughness: 0.35, metalness: 0.5, envMap: this.env, envMapIntensity: 1 })));
    const rotor = new THREE.Mesh(mergeGeometries([box(11, 0.04, 0.26, 0, 1.62, 0), box(0.26, 0.04, 11, 0, 1.62, 0)]), new THREE.MeshBasicMaterial({ color: 0x14161c })); const disc = new THREE.Mesh(new THREE.CircleGeometry(5.5, 32).rotateX(-Math.PI / 2).translate(0, 1.6, 0), new THREE.MeshBasicMaterial({ color: 0x9aa4b8, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false })); G.add(rotor, disc);
    const nav = [0xff1010, 0x1040ff].map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(5) })); m.position.set(i ? -0.9 : 0.9, -0.5, 0.3); G.add(m); return m; });
    // the beam: a cone from the lamp to the road, and the pool it makes there
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 1, 1, 28, 1, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = -position.y; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z)); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying float vY; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * e * (0.3 * (1.0 - vY) + 0.04), 1.0); }' })); cone.layers.set(1); cone.frustumCulled = false;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vP; void main(){ float r = length(vP); gl_FragColor = vec4(vec3(0.75, 0.86, 1.0) * (0.24 * smoothstep(1.0, 0.72, r) + 0.12 * smoothstep(0.8, 0.0, r)), 1.0); }' })); pool.renderOrder = 8; pool.layers.set(1);
    return { on: false, root: G, rotor, nav, cone, pool, pos: new THREE.Vector3(), vel: new THREE.Vector3(), aim: new THREE.Vector3(), lock: 0, a: 0 };
  }
  _heliCall(P) { const h = this.heli || (this.heli = this._heliBuild()); h.on = true; h.pos.set(P.pos.x + 220, 95, P.pos.z - 160); h.aim.copy(P.pos).add(new THREE.Vector3(30, 0, 30)); h.lock = 0; this.scene.add(h.root, h.cone, h.pool); this.ev.push('heli'); }
  _heliHide() { const h = this.heli; if (h) this.scene.remove(h.root, h.cone, h.pool); }
  _heliFly(dt, P) {
    const h = this.heli; if (!h || !h.root.parent) return; const roof = this.hidden && this.hidden(P.pos); h.a += dt * 0.22;
    const R = h.on ? 34 : 500, tx = (h.on ? P.pos.x : h.pos.x + 200) + Math.cos(h.a) * R, tz = (h.on ? P.pos.z : h.pos.z) + Math.sin(h.a) * R, ty = P.pos.y + (h.on ? 46 : 120), k = dt * 1.1;
    const vx = (tx - h.pos.x) * 0.9, vz = (tz - h.pos.z) * 0.9, vl = Math.hypot(vx, vz), m = Math.min(1, 62 / (vl || 1)); h.vel.x += (vx * m - h.vel.x) * k; h.vel.z += (vz * m - h.vel.z) * k; h.pos.x += h.vel.x * dt; h.pos.z += h.vel.z * dt; h.pos.y += (ty - h.pos.y) * dt * 0.6;
    // the light chases where you are, never quite there when you turn
    const t = roof || !h.on ? 0 : Math.min(1, dt * 1.35); h.aim.x += (P.pos.x + P.vel.x * 0.55 - h.aim.x) * t; h.aim.z += (P.pos.z + P.vel.z * 0.55 - h.aim.z) * t; h.aim.y = this.city.groundAt(h.aim.x, h.aim.z, 1); if (roof) { h.aim.x += Math.sin(this.t * 0.7) * dt * 9; h.aim.z += Math.cos(this.t * 0.5) * dt * 9; }
    const inPool = !roof && h.on && Math.hypot(h.aim.x - P.pos.x, h.aim.z - P.pos.z) < 13; h.lock = Math.max(0, Math.min(1, h.lock + (inPool ? dt * 1.6 : -dt * 0.9)));
    h.root.position.copy(h.pos); const yaw = Math.atan2(h.aim.x - h.pos.x, h.aim.z - h.pos.z); h.root.rotation.set(Math.min(0.3, Math.hypot(h.vel.x, h.vel.z) * 0.006), yaw, 0, 'YXZ'); h.rotor.rotation.y += dt * 33; const bl = this.t % 1.4 < 0.12; h.nav[0].visible = bl; h.nav[1].visible = !bl && this.t % 1.4 > 0.7 && this.t % 1.4 < 0.82;
    const d = h.aim.distanceTo(h.pos); h.cone.position.copy(h.pos); h.cone.position.y -= 1; h.cone.quaternion.setFromUnitVectors(DOWN, TMP.copy(h.aim).sub(h.pos).normalize()); h.cone.scale.set(11, d, 11); h.pool.position.set(h.aim.x, h.aim.y + 0.12, h.aim.z); h.pool.scale.set(11, 1, 11);
    if (!h.on && h.pos.y > 100) this._heliHide();
  }
}
const DOWN = new THREE.Vector3(0, -1, 0), TMP = new THREE.Vector3();
