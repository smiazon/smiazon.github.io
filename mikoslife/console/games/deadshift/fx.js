// DEAD SHIFT — effects: chunky particles, tracers, decals, gibs, explosions, lightning arcs.
import * as THREE from 'three';
import { ps2 } from './ps2.js';
import { shots } from './guns.js';

class ParticleSystem {
  constructor(scene, max, size, additive = false, map = null) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max);
    this.base = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    this.mat = new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true, transparent: additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive, fog: true });
    if (map) { this.mat.map = map; this.mat.transparent = true; this.mat.depthWrite = false; if (!additive) this.mat.opacity = 0.55; }
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false;
    scene.add(this.pts);
    this.head = 0;
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -999;
  }
  emit(p, v, color, life, grav = 9, drag = 0) {
    const i = this.head; this.head = (this.head + 1) % this.max;
    this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
    this.vel[i * 3] = v.x; this.vel[i * 3 + 1] = v.y; this.vel[i * 3 + 2] = v.z;
    this.base[i * 3] = color.r; this.base[i * 3 + 1] = color.g; this.base[i * 3 + 2] = color.b;
    this.life[i] = life; this.grav[i] = grav; this.drag[i] = drag;
  }
  update(dt, floor = 0) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[i * 3 + 1] = -999; continue; }
      const k = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= k; this.vel[i * 3 + 2] *= k; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k - this.grav[i] * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.pos[i * 3 + 1] < floor + 0.01 && this.pos[i * 3 + 1] > floor - 0.8) { this.pos[i * 3 + 1] = floor + 0.01; this.vel[i * 3] *= 0.3; this.vel[i * 3 + 2] *= 0.3; this.vel[i * 3 + 1] = 0; }
      const f = Math.min(1, this.life[i] * 3);
      this.col[i * 3] = this.base[i * 3] * f; this.col[i * 3 + 1] = this.base[i * 3 + 1] * f; this.col[i * 3 + 2] = this.base[i * 3 + 2] * f;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
}

const C = (h) => new THREE.Color(h);
const TRACERS = 30, LIFE = 0.085, PLAIN = C(0xffd9a0), UPGRADED = C(0xff70b0), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _o = new THREE.Object3D(), GONE = new THREE.Matrix4().makeScale(0, 0, 0);
/** n marks on walls and floors, drawn in one go */
function decals(scene, geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m);
  return { n, m, none() { m.count = 0; }, put(i, o) { while (m.count <= i) m.setMatrixAt(m.count++, GONE); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; } };
}
const BLOOD = [C(0x6a0805), C(0x8a0c08), C(0x4a0503)];

export class FX {
  constructor(scene, camera, level) {
    this.level = level; this.floor = 0; // bits land on the floor you stand on
    this.scene = scene; this.camera = camera;
    this.small = new ParticleSystem(scene, 900, 0.05);
    // smoke and mist: soft round puffs instead of squares
    const pc = document.createElement('canvas'); pc.width = pc.height = 16; const px = pc.getContext('2d');
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8, a = Math.max(0, 1 - d) * (0.6 + ((x * 7 + y * 13) % 5) * 0.1); px.fillStyle = `rgba(255,255,255,${Math.min(1, a)})`; px.fillRect(x, y, 1, 1); }
    const soft = new THREE.CanvasTexture(pc); soft.magFilter = THREE.NearestFilter;
    this.big = new ParticleSystem(scene, 260, 0.5, false, soft);
    this.glow = new ParticleSystem(scene, 420, 0.09, true);
    this.fire = new ParticleSystem(scene, 260, 0.34, true, soft);
    this.rings = [];
    // drawings held up for a moment: smoke, stars, flames, a bang. three of each, changed twelve times a second
    this.pics = shots(); this.cards = []; for (let i = 0; i < 36; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.pics.smoke[0], transparent: true, depthWrite: false })); s.visible = false; s.renderOrder = 5; scene.add(s); this.cards.push({ s, t: 0, life: 0, k: 'smoke', size: 1, v: new THREE.Vector3(), grow: 0, o: 1 }); } this.ci = 0;
    // tracers: every live streak is two crossed-over triangles in one mesh, always facing you, always short lived
    this.tracers = []; for (let i = 0; i < TRACERS; i++) this.tracers.push({ on: false, a: new THREE.Vector3(), d: new THREE.Vector3(), t: 0, len: 0, speed: 0, streak: 0, up: false });
    { const g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < TRACERS; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRACERS * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRACERS * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
      this.streaks = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.streaks.frustumCulled = false; this.streaks.visible = false; this.streaks.renderOrder = 5; scene.add(this.streaks); }
    this.ti = 0;
    // decals
    const holeC = document.createElement('canvas'); holeC.width = holeC.height = 8; const hx = holeC.getContext('2d');
    hx.fillStyle = 'rgba(0,0,0,0)'; hx.fillRect(0, 0, 8, 8); hx.fillStyle = '#0a0806'; hx.fillRect(2, 2, 4, 4); hx.fillStyle = 'rgba(20,15,10,0.5)'; hx.fillRect(1, 3, 6, 2); hx.fillRect(3, 1, 2, 6);
    const ht = new THREE.CanvasTexture(holeC); ht.magFilter = THREE.NearestFilter;
    this.holeMat = new THREE.MeshBasicMaterial({ map: ht, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const bc = document.createElement('canvas'); bc.width = bc.height = 64; const bx = bc.getContext('2d');
    for (let i = 0; i < 22; i++) { const a = Math.random() * 6.28, d = Math.pow(Math.random(), 0.7) * 24; bx.fillStyle = `rgba(${58 + Math.random() * 44},${4 + Math.random() * 5},4,${0.55 + Math.random() * 0.35})`; bx.beginPath(); bx.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, Math.max(1, (26 - d) * 0.42 * Math.random() + 1), 0, 7); bx.fill(); }
    for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28; bx.strokeStyle = 'rgba(80,6,4,0.7)'; bx.lineWidth = 1 + Math.random() * 2; bx.beginPath(); bx.moveTo(32 + Math.cos(a) * 9, 32 + Math.sin(a) * 9); bx.lineTo(32 + Math.cos(a) * (18 + Math.random() * 13), 32 + Math.sin(a) * (18 + Math.random() * 13)); bx.stroke(); }
    const bt = new THREE.CanvasTexture(bc); bt.magFilter = THREE.NearestFilter;
    this.bloodMat = new THREE.MeshPhongMaterial({ map: bt, shininess: 60, specular: 0x241414, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    this.hi = 0;
    this.si = 0;
    this.holes = decals(scene, new THREE.PlaneGeometry(0.1, 0.1), this.holeMat, 90); this.splats = decals(scene, new THREE.PlaneGeometry(1, 1), this.bloodMat, 40);
    // gibs
    this.gibs = [];
    // explosions
    const ec = document.createElement('canvas'); ec.width = ec.height = 32; const ex = ec.getContext('2d');
    const gr = ex.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.35, '#ff9a20'); gr.addColorStop(0.7, 'rgba(160,30,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ex.fillStyle = gr; ex.fillRect(0, 0, 32, 32);
    const et = new THREE.CanvasTexture(ec); et.magFilter = THREE.NearestFilter;
    this.fireMat = new THREE.SpriteMaterial({ map: et, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    this.fires = [];
    this.light = new THREE.PointLight(0xffa040, 0, 18, 1.5); scene.add(this.light);
    this.lightT = 0;
    // lightning
    this.arcs = [];
    this.arcMat = new THREE.LineBasicMaterial({ color: 0xa0f0ff, transparent: true, blending: THREE.AdditiveBlending });
    this.tmp = new THREE.Vector3();
  }

  card(k, p, size = 0.5, life = 0.25, { v = null, grow = 0.3, o = 1, rot = Math.random() * 6.28 } = {}) { const c = this.cards[this.ci = (this.ci + 1) % this.cards.length]; c.k = k; c.t = 0; c.life = life; c.size = size; c.grow = grow; c.o = o; v ? c.v.copy(v) : c.v.set(0, 0, 0); c.s.position.copy(p); c.s.material.rotation = rot; c.s.material.map = this.pics[k][0]; c.s.material.opacity = o; c.s.scale.setScalar(size); c.s.visible = true; return c; }
  drawCards(dt) { for (const c of this.cards) if (c.s.visible) { c.t += dt; const k = c.t / c.life; if (k >= 1) { c.s.visible = false; continue; } c.s.position.addScaledVector(c.v, dt); c.s.scale.setScalar(c.size * (1 + c.grow * k)); c.s.material.map = this.pics[c.k][Math.floor(c.t * 12) % 3]; c.s.material.opacity = c.o * (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4); } }
  /** a tongue of paper fire from a to b */
  jet(a, b) { const d = a.distanceTo(b); for (let i = 0; i < 2; i++) { const k = Math.random(); this.tmp.copy(a).lerp(b, k); const c = this.card('flame', this.tmp, 0.18 + k * d * 0.1, 0.2, { grow: 0.8, rot: (Math.random() - 0.5) * 1.2 }); c.v.copy(b).sub(a).multiplyScalar(0.9); c.v.y += 0.6; } if (Math.random() < 0.3) this.ember(b, 2); }
  flame(p) { if (Math.random() < 0.35) { const c = this.card('flame', p, 0.26 + Math.random() * 0.2, 0.3, { grow: 0.4, rot: (Math.random() - 0.5) * 0.7 }); c.v.set(0, 0.8, 0); } this.fire.emit(p, new THREE.Vector3((Math.random() - 0.5) * 0.5, 1 + Math.random() * 1.2, (Math.random() - 0.5) * 0.5), C(Math.random() < 0.6 ? 0xff7a1a : 0xffb040), 0.35 + Math.random() * 0.3, -1, 1); }
  ember(p, n = 10) { for (let i = 0; i < n; i++) this.fire.emit(p, new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3), C(0xff8a2a), 0.4 + Math.random() * 0.3, -1, 2); }
  steam(p, n = 1, v = null) { for (let i = 0; i < n; i++) this.big.emit(p, (v ? v.clone() : new THREE.Vector3()).add(new THREE.Vector3((Math.random() - 0.5) * 1, 0.8 + Math.random(), (Math.random() - 0.5) * 1)), C(0x8a8c8c), 1 + Math.random() * 0.8, -0.8, 1.5); }
  puff(p, dir, n = 1) { if (n > 1) { const c = this.card('smoke', p, 0.3, 0.5, { grow: 1.6, o: 0.7 }); c.v.copy(dir).multiplyScalar(0.8); c.v.y += 0.3; } for (let i = 0; i < n; i++) this.big.emit(p, dir.clone().multiplyScalar(1 + Math.random() * 1.5).add(new THREE.Vector3(0, 0.4, 0)), C(0x3a3834), 0.35 + Math.random() * 0.25, -0.6, 4); }
  /** an expanding ring of sound */
  ring(p, color = 0xffffff, max = 14) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.copy(p); this.scene.add(m); this.rings.push({ m, t: 0, max });
  }

  /** nothing may hang in the air while the game stands still: paused, dead, in a replay */
  hush() { for (const t of this.tracers) t.on = false; this.streaks.visible = false; }
  clear() {
    this.hush(); for (const c of this.cards) c.s.visible = false;
    for (const r of this.rings) this.scene.remove(r.m); this.rings = [];
    for (const g of this.gibs) this.scene.remove(g.m); this.gibs = [];
    this.holes.none(); this.splats.none();
    for (const f of this.fires) this.scene.remove(f.s); this.fires = [];
    for (const a of this.arcs) this.scene.remove(a.l); this.arcs = [];
  }

  blood(p, n = 12, spd = 2.5, dir) {
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * spd, Math.random() * spd * 0.8, (Math.random() - 0.5) * spd);
      if (dir) v.addScaledVector(dir, spd * 0.6);
      this.small.emit(p, v, BLOOD[i % 3], 0.6 + Math.random() * 0.8, 9, 1);
    }
    if (Math.random() < 0.35) this.splat(p);
  }
  bloodMist(p) { for (let i = 0; i < 8; i++) this.big.emit(p, new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random() * 1, (Math.random() - 0.5) * 1.5), BLOOD[1], 0.5 + Math.random() * 0.4, 0.5, 3); }
  dirt(p) { if (Math.random() < 0.5) this.small.emit(p, new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2), C(0x3a3020), 0.7, 9); }
  sparks(p, n, normal) {
    if (n < 8) this.card('pow', this.tmp.copy(p).addScaledVector(normal, 0.05), 0.2 + n * 0.02, 0.09, { grow: 0.2 });
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3).addScaledVector(normal, 2.5);
      this.glow.emit(p, v, C(0xffc060), 0.15 + Math.random() * 0.25, 9, 2);
    }
    for (let i = 0; i < 3; i++) this.big.emit(p, normal.clone().multiplyScalar(0.5 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.5, (Math.random() - 0.5) * 0.6)), C(0x6a665c), 0.35 + Math.random() * 0.4, 0.4, 3);
    for (let i = 0; i < 3; i++) this.small.emit(p, normal.clone().multiplyScalar(1.5 + Math.random()).add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2)), C(0x5a564c), 0.6, 9);
  }
  splat(p) {
    const i = this.si; this.si = (this.si + 1) % this.splats.n; const m = _o;
    const X = p.x + (Math.random() - 0.5), Z = p.z + (Math.random() - 0.5), y = this.level?.buildNav ? this.level.groundAt(X, Z, p.y + 0.3) : 0; if (y < -30 || p.y - y > 4) return;
    m.position.set(X, y + 0.015 + Math.random() * 0.004, Z);
    m.rotation.set(-Math.PI / 2, 0, Math.random() * 6); m.scale.setScalar(0.5 + Math.random() * 1.1); this.splats.put(i, m);
  }
  hole(p, n) {
    const i = this.hi; this.hi = (this.hi + 1) % this.holes.n; const m = _o; m.scale.setScalar(1);
    m.position.copy(p).addScaledVector(n, 0.01);
    m.lookAt(this.tmp.copy(p).add(n)); m.rotation.z = Math.random() * 6; this.holes.put(i, m);
  }
  /** a short bright streak from a to b. Whatever the distance it is over in LIFE seconds: the tail is measured from the clock, never from where the head stopped */
  tracer(a, b, upgraded) {
    const tr = this.tracers[this.ti]; this.ti = (this.ti + 1) % TRACERS; tr.len = a.distanceTo(b); if (!(tr.len > 0.8)) { tr.on = false; return; } // point blank: the flash says it all
    tr.a.copy(a); tr.d.copy(b).sub(a).divideScalar(tr.len); tr.t = 0; tr.streak = Math.min(4.5, tr.len * 0.45); tr.speed = Math.max(240, (tr.len + tr.streak) / LIFE); tr.up = !!upgraded; tr.on = true; this.drawTracers(0);
  }
  drawTracers(dt) {
    let live = 0; const P = this.streaks.geometry.attributes.position, K = this.streaks.geometry.attributes.color, c = this.camera.position;
    for (let i = 0; i < TRACERS; i++) {
      const tr = this.tracers[i], o = i * 12; if (tr.on) { tr.t += dt; if (tr.t * tr.speed - tr.streak >= tr.len || tr.t >= LIFE) tr.on = false; }
      if (!tr.on) { P.array.fill(0, o, o + 12); continue; } live++;
      const head = Math.min(tr.len, tr.t * tr.speed + 0.6), tail = Math.max(0, tr.t * tr.speed - tr.streak), col = tr.up ? UPGRADED : PLAIN;
      for (let e = 0; e < 2; e++) { const q = e ? head : tail; _p.copy(tr.a).addScaledVector(tr.d, q); _s.copy(_p).sub(c); const w = (0.004 + Math.min(40, _s.length()) * 0.0021) * (e ? 1 : 0.35); _s.cross(tr.d); if (_s.lengthSq() < 1e-6) _s.set(tr.d.z, 0, -tr.d.x); _s.normalize().multiplyScalar(w);
        for (let k = 0; k < 2; k++) { const j = o + e * 6 + k * 3, m = k ? 1 : -1; P.array[j] = _p.x + _s.x * m; P.array[j + 1] = _p.y + _s.y * m; P.array[j + 2] = _p.z + _s.z * m; const f = e ? 1.6 : 0.0; K.array[j] = col.r * f; K.array[j + 1] = col.g * f; K.array[j + 2] = col.b * f; } }
    }
    this.streaks.visible = live > 0; P.needsUpdate = K.needsUpdate = true; return live;
  }
  gib(p, mesh, spd = 4, dir) {
    mesh.position.copy(p);
    const v = new THREE.Vector3((Math.random() - 0.5) * spd, 2 + Math.random() * spd * 0.6, (Math.random() - 0.5) * spd);
    if (dir) v.addScaledVector(dir, spd * 0.5);
    this.scene.add(mesh);
    this.gibs.push({ m: mesh, v, av: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10), t: 0 });
    if (this.gibs.length > 24) { const o = this.gibs.shift(); this.scene.remove(o.m); }
  }
  explosion(p, r = 5) {
    for (let i = 0; i < 3; i++) this.card('boom', this.tmp.set(p.x + (i ? Math.random() - 0.5 : 0) * r * 0.5, p.y + 0.5 + Math.random() * 0.8, p.z + (i ? Math.random() - 0.5 : 0) * r * 0.5), r * (0.75 - i * 0.16), 0.3 + i * 0.07, { grow: 0.4 });
    for (let i = 0; i < 5; i++) { const c = this.card('smoke', this.tmp.set(p.x + (Math.random() - 0.5) * r * 0.6, p.y + 0.6, p.z + (Math.random() - 0.5) * r * 0.6), r * 0.2, 0.9 + Math.random() * 0.4, { grow: 1.2, o: 0.8 }); c.v.set(Math.random() - 0.5, 0.9, Math.random() - 0.5); }
    this.ember(p.clone().add(new THREE.Vector3(0, 0.5, 0)), 26);
    for (let i = 0; i < 40; i++) this.glow.emit(p, new THREE.Vector3((Math.random() - 0.5) * 14, Math.random() * 9, (Math.random() - 0.5) * 14), C(0xffa040), 0.4 + Math.random() * 0.5, 12, 1);
    for (let i = 0; i < 18; i++) this.big.emit(p.clone().add(new THREE.Vector3(0, 0.5, 0)), new THREE.Vector3((Math.random() - 0.5) * 4, 1 + Math.random() * 2, (Math.random() - 0.5) * 4), C(0x2a2622), 1.2 + Math.random(), -0.6, 2);
    this.light.position.copy(p).y += 1; this.light.color.set(0xffa040); this.light.intensity = 40; this.lightT = 0.35;
    this.splat(p); this.splat(p);
  }
  lightning(points, upgraded) {
    const pts = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1];
      const segs = Math.max(3, Math.ceil(a.distanceTo(b) / 0.6));
      for (let k = 0; k <= segs; k++) {
        const p = a.clone().lerp(b, k / segs);
        if (k > 0 && k < segs) p.add(new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5));
        pts.push(p);
      }
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const l = new THREE.Line(g, this.arcMat); l.frustumCulled = false; this.scene.add(l);
    this.arcs.push({ l, t: 0, base: pts.map((p) => p.clone()) });
    this.light.position.copy(points[points.length - 1]); this.light.color.set(upgraded ? 0xff60a0 : 0x60d0ff); this.light.intensity = 25; this.lightT = 0.4;
    for (const p of points.slice(1)) for (let i = 0; i < 10; i++) this.glow.emit(p, new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4), C(0x80e0ff), 0.3, 6, 2);
  }

  /** real: seconds on the wall clock. A tracer does not slow down when the world holds its breath */
  update(dt, real = dt) {
    const c = this.camera.position, fl = this.floor = this.level?.buildNav ? this.level.groundAt(c.x, c.z, c.y) : 0; this.small.update(dt, fl); this.big.update(dt, fl); this.glow.update(dt, fl); this.fire.update(dt, fl);
    for (let i = this.rings.length - 1; i >= 0; i--) { const o = this.rings[i]; o.t += dt; const k = o.t / 0.9; o.m.scale.setScalar(0.3 + o.max * k); o.m.material.opacity = Math.max(0, 0.5 * (1 - k)); if (k >= 1) { this.scene.remove(o.m); this.rings.splice(i, 1); } }
    if (this.streaks.visible) this.drawTracers(real); this.drawCards(dt);
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i]; g.t += dt;
      const fy = this.level?.buildNav ? Math.max(-30, this.level.groundAt(g.m.position.x, g.m.position.z, g.m.position.y + 0.3)) + 0.08 : 0.08;
      if (g.m.position.y > fy || g.v.y > 0) {
        g.v.y -= 12 * dt; g.m.position.addScaledVector(g.v, dt);
        g.m.rotation.x += g.av.x * dt; g.m.rotation.y += g.av.y * dt; g.m.rotation.z += g.av.z * dt;
        if (Math.random() < 0.3) this.small.emit(g.m.position, new THREE.Vector3(0, 0, 0), BLOOD[0], 0.4, 6);
        if (g.m.position.y < fy) { g.m.position.y = fy; g.v.y = Math.abs(g.v.y) > 2 ? -g.v.y * 0.3 : 0; g.v.x *= 0.5; g.v.z *= 0.5; g.av.multiplyScalar(0.4); }
      }
      if (g.t > 6) { this.scene.remove(g.m); this.gibs.splice(i, 1); }
    }
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]; f.t += dt;
      const k = Math.max(0, f.t / 0.45);
      f.s.scale.setScalar(Math.max(0.01, f.r * (0.4 + k * 0.8)));
      f.s.material.opacity = Math.max(0, 1 - k);
      if (f.t > 0.45) { this.scene.remove(f.s); this.fires.splice(i, 1); }
    }
    this.lightT -= dt;
    this.light.intensity = this.lightT > 0 ? this.light.intensity * Math.pow(0.0015, dt) : 0;
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i]; a.t += dt;
      const arr = a.l.geometry.attributes.position.array;
      for (let k = 1; k < a.base.length - 1; k++) {
        arr[k * 3] = a.base[k].x + (Math.random() - 0.5) * 0.3; arr[k * 3 + 1] = a.base[k].y + (Math.random() - 0.5) * 0.3; arr[k * 3 + 2] = a.base[k].z + (Math.random() - 0.5) * 0.3;
      }
      a.l.geometry.attributes.position.needsUpdate = true;
      a.l.visible = true;
      if (a.t > 0.45) { this.scene.remove(a.l); a.l.geometry.dispose(); this.arcs.splice(i, 1); }
    }
  }
}
