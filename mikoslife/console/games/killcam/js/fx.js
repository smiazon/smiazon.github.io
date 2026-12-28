// Paint, sparks, tracers and brass. Everything is pooled and instanced; the yard keeps the paint you spill on it.
import * as THREE from 'three';
import { yardFlash } from './muzzle.js';
import { splatSheet } from './art.js';
import { plates, fig } from './comic.js';
import { rayFace, rayRamp } from './solid.js';

const V3 = THREE.Vector3, R = Math.random;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(), _p = new V3(), _z = new V3(0, 0, 1), _c = new THREE.Color();

export function createFx(scene) {
  const g = new THREE.Group(); scene.add(g);

  // ---- shards and drops
  const NS = 420, bits = [];
  const shardMat = fig(new THREE.MeshStandardMaterial({ roughness: 0.6 })), dropMat = fig(new THREE.MeshStandardMaterial({ roughness: 0.6 }));
  const mk = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.frustumCulled = false; im.count = n; for (let i = 0; i < n; i++) im.setMatrixAt(i, _m.makeScale(0, 0, 0)); g.add(im); return im; };
  const shards = mk(new THREE.TetrahedronGeometry(0.17).scale(1, 1, 0.5), shardMat, NS); shards.castShadow = true;
  const drops = mk(new THREE.SphereGeometry(0.06, 7, 5), dropMat, NS);
  const glowM = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const sparks = mk(new THREE.BoxGeometry(0.02, 0.02, 0.3), glowM, 200);
  const dust = mk(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.3, depthWrite: false, roughness: 1 }), 160);
  const pools = { shard: [shards, NS, 0], drop: [drops, NS, 0], spark: [sparks, 200, 0], dust: [dust, 160, 0] };
  function bit(type, pos, vel, col, life, size = 1, o = {}) {
    const P = pools[type], i = P[2]; P[2] = (P[2] + 1) % P[1];
    const old = P.live || (P.live = []);
    old[i] = { type, i, p: pos.clone(), v: vel, r: new V3(R() * 6, R() * 6, R() * 6), w: new V3((R() - 0.5) * 16, (R() - 0.5) * 16, (R() - 0.5) * 16), life, max: life, size, col: col.clone(), ...o };
    P[0].setColorAt(i, col); P[0].instanceColor.needsUpdate = true;
  }

  // ---- splats: painted onto whatever they hit, oldest goes first
  const ND = 110, sheet = new THREE.CanvasTexture(splatSheet()); sheet.anisotropy = 4;
  const dGeo = new THREE.PlaneGeometry(1, 1); dGeo.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(ND * 2), 2));
  const dMat = new THREE.MeshStandardMaterial({ alphaMap: sheet, transparent: true, roughness: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  dMat.onBeforeCompile = (s) => { plates(s, dMat); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec2 cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vAlphaMapUv = (uv + cell) * .5;'); };
  const decals = new THREE.InstancedMesh(dGeo, dMat, ND); decals.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ND * 3), 3); decals.frustumCulled = false; decals.receiveShadow = true; g.add(decals);
  let di = 0;
  function splat(pos, n, size, col, box) {
    // keep it on the face it landed on
    if (box) for (const a of ['x', 'y', 'z']) if (Math.abs(n[a]) < 0.5) size = Math.min(size, 2.1 * Math.max(0.12, Math.min(pos[a] - box.min[a], box.max[a] - pos[a])) + 0.1);
    if (size < 0.18) return;
    _q.setFromUnitVectors(_z, n); if (n.y > 0.5) _q.multiply(new THREE.Quaternion().setFromAxisAngle(_z, R() * 6.28));
    _m.compose(_p.copy(pos).addScaledVector(n, 0.012 + (di % 9) * 0.0012), _q, _s.set(size, size, 1));
    decals.setMatrixAt(di, _m); decals.instanceMatrix.needsUpdate = true; decals.setColorAt(di, col); decals.instanceColor.needsUpdate = true;
    const c = dGeo.attributes.cell; c.setXY(di, R() > 0.5 ? 1 : 0, R() > 0.5 ? 1 : 0); c.needsUpdate = true;
    di = (di + 1) % ND;
  }

  // ---- tracers: a hot core and a wide faint trail
  const tg = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), tr = [];
  for (let i = 0; i < 14; i++) { const a = new THREE.Mesh(tg, glowM.clone()), b = new THREE.Mesh(tg, glowM.clone()); a.visible = b.visible = false; g.add(a, b); tr.push({ a, b, life: 0 }); }
  let ti = 0;
  function tracer(from, to, col, life = 0.4, w = 1) {
    const t = tr[ti]; ti = (ti + 1) % tr.length; t.life = t.max = life; t.w = w;
    const d = from.distanceTo(to); for (const m of [t.a, t.b]) { m.position.copy(from); m.lookAt(to); m.scale.set(1, 1, d); m.visible = true; }
    t.d = d; t.a.material.color.copy(col).lerp(_c.set('#fff'), 0.6).multiplyScalar(2.4); t.b.material.color.copy(col);
  }

  // ---- fire from a barrel, drawn
  const fires = yardFlash(g);

  // ---- rings of light
  const rings = []; const rg = new THREE.RingGeometry(0.86, 1, 40);
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(rg, glowM.clone()); m.material.side = THREE.DoubleSide; m.visible = false; g.add(m); rings.push({ m, life: 0 }); }
  let ri = 0;
  function ring(pos, normal, col, size, life = 0.4) { const r = rings[ri]; ri = (ri + 1) % rings.length; r.life = r.max = life; r.size = size; r.m.visible = true; r.m.position.copy(pos); r.m.quaternion.setFromUnitVectors(_z, normal); r.m.material.color.copy(col); }

  const props = [];
  const cast = (o, d, boxes) => { let best = null, bt = 7; for (const b of boxes) { if (b.bound || b.soft) continue; const t = b.ramp ? rayRamp(o, d, b, bt) : rayFace(o, d, b); if (t && t.t < bt) { bt = t.t; best = t; best.box = b.ramp ? null : b; } } return best; };

  return {
    group: g, splat, tracer, ring, bit, eye: null, flame: (p, d, k) => fires.fire(p, d, k), fires,
    // a target bursts: shell pieces, wet paint, and the paint ends up on the walls behind it
    burst(pos, dir, col, col2, boxes, big = 1) {
      const white = _c.set('#f4efe4').clone();
      for (let i = 0; i < 26 * big; i++) bit('shard', _p.copy(pos).add(_s.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.9 * big)), new V3((R() - 0.5) * 9 + dir.x * 4, 2 + R() * 6 + dir.y * 3, (R() - 0.5) * 9 + dir.z * 4), i % 4 === 0 ? col : i % 4 === 1 ? col2 : white, 1.3 + R() * 0.9, 0.7 + R() * 1.3 * big);
      for (let i = 0; i < 46 * big; i++) bit('drop', pos, new V3((R() - 0.5) * 11 + dir.x * 7, R() * 7 - 1 + dir.y * 4, (R() - 0.5) * 11 + dir.z * 7), i % 3 ? col : col2, 1.5, 0.6 + R() * 1.9, { wet: true });
      ring(pos, _p.copy(dir).negate().normalize().clone(), col, 2.6 * big, 0.36);
      for (let i = 0; i < 7; i++) { const d = new V3(dir.x + (R() - 0.5) * 1.3, dir.y + (R() - 0.6) * 1.1, dir.z + (R() - 0.5) * 1.3).normalize(), h = cast(pos, d, boxes); if (h) splat(_p.copy(pos).addScaledVector(d, h.t), h.n, (1.1 + R() * 2.2) * big * (1 - h.t / 11), i % 3 ? col : col2, h.box); }
      const f = cast(pos, new V3(0, -1, 0), boxes); if (f) splat(_p.copy(pos).setY(pos.y - f.t), f.n, 1.6 + R(), col, f.box);
    },
    // a person is hit: ink, thrown the way the bullet went, and a little of their colour in it
    ink(pos, dir, col, boxes, big = 1) {
      const k = _c.set('#0b0910').clone(); for (let i = 0; i < 64 * big; i++) { const a = 0.35 + R() * 1.2; bit('drop', pos, new V3(dir.x * 8 * a + (R() - 0.5) * 4, dir.y * 5 * a + R() * 3.4 - 0.4, dir.z * 8 * a + (R() - 0.5) * 4), i % 4 ? k : col, 1.4, 0.18 + R() * R() * 0.95, { wet: true, long: 1 }); }
      for (let i = 0; i < 6; i++) { const w = i ? 0.7 : 0.05, d = new V3(dir.x + (R() - 0.5) * w, dir.y + (R() - 0.65) * w, dir.z + (R() - 0.5) * w).normalize(), h = cast(pos, d, boxes); if (h) splat(_p.copy(pos).addScaledVector(d, h.t), h.n, (0.8 + R() * 1.9) * big * (1 - h.t / 11), i % 4 === 3 ? col : k, h.box); }
      const f = cast(pos, new V3(0, -1, 0), boxes); if (f) splat(_p.copy(pos).setY(pos.y - f.t), f.n, 1.5 + R() * 0.6, k, f.box);
    },
    chips(pos, n, col, count = 9) { for (let i = 0; i < count; i++) bit('shard', pos, new V3(n.x * 3 + (R() - 0.5) * 4, n.y * 3 + R() * 3, n.z * 3 + (R() - 0.5) * 4), col, 0.7 + R() * 0.4, 0.22 + R() * 0.3); for (let i = 0; i < 4; i++) bit('dust', pos, new V3(n.x + (R() - 0.5), n.y + R(), n.z + (R() - 0.5)), col, 0.6 + R() * 0.3, 0.7 + R()); },
    sparks(pos, d, col, count = 12) { for (let i = 0; i < count; i++) bit('spark', pos, new V3(d.x * 9 + (R() - 0.5) * 10, d.y * 9 + (R() - 0.3) * 9, d.z * 9 + (R() - 0.5) * 10), col, 0.25 + R() * 0.3, 1); },
    puff(pos, col, n = 7) { for (let i = 0; i < n; i++) bit('dust', pos, new V3((R() - 0.5) * 2.6, R() * 1.4, (R() - 0.5) * 2.6), col, 0.45 + R() * 0.35, 0.6 + R() * 0.8); },
    prop(mesh, v, w, life) { g.add(mesh); props.push({ mesh, v, w, life }); },
    clearPaint() { for (let i = 0; i < ND; i++) decals.setMatrixAt(i, _m.makeScale(0, 0, 0)); decals.instanceMatrix.needsUpdate = true; },
    clear() { for (const k in pools) { pools[k].live = []; for (let i = 0; i < pools[k][1]; i++) pools[k][0].setMatrixAt(i, _m.makeScale(0, 0, 0)); pools[k][0].instanceMatrix.needsUpdate = true; } tr.forEach((t) => { t.life = 0; t.a.visible = t.b.visible = false; }); rings.forEach((r) => { r.life = 0; r.m.visible = false; }); props.splice(0).forEach((p) => g.remove(p.mesh)); },
    update(dt, groundAt) { if (this.eye) fires.step(dt, this.eye());
      for (const k in pools) {
        const P = pools[k]; if (!P.live) continue; let dirty = false;
        for (let i = 0; i < P[1]; i++) {
          const b = P.live[i]; if (!b) continue; dirty = true;
          b.life -= dt;
          if (b.life <= 0) { P.live[i] = null; P[0].setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
          if (k === 'dust') { b.v.multiplyScalar(1 - 2.6 * dt); b.p.addScaledVector(b.v, dt); const f = b.life / b.max; _m.compose(b.p, _q.identity(), _s.setScalar(b.size * (1.7 - f) * Math.min(1, f * 3))); P[0].setMatrixAt(i, _m); continue; }
          b.v.y -= 21 * dt; b.p.addScaledVector(b.v, dt);
          const gy = groundAt(b.p);
          if (b.p.y < gy + 0.05) {
            if (b.wet) { if (R() < 0.13) splat(_p.set(b.p.x, gy, b.p.z), new V3(0, 1, 0), 0.24 + R() * 0.5, b.col, null); P.live[i] = null; P[0].setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
            b.p.y = gy + 0.05; b.v.y *= -0.34; b.v.x *= 0.62; b.v.z *= 0.62; b.w.multiplyScalar(0.5);
          }
          const f = Math.min(1, b.life / 0.3) * b.size;
          if (k === 'spark') { _q.setFromUnitVectors(_z, _p.copy(b.v).normalize()); _m.compose(b.p, _q, _s.set(f, f, f)); }
          else if (k === 'drop') { const sp = Math.min(2.6, b.v.length() * 0.14); _q.setFromUnitVectors(_z, _p.copy(b.v).normalize()); _m.compose(b.p, _q, _s.set(f, f, f * (1 + sp * (b.long ? 2.4 : 1)))); }
          else { b.r.addScaledVector(b.w, dt); _m.compose(b.p, _q.setFromEuler(_e.set(b.r.x, b.r.y, b.r.z)), _s.setScalar(f)); }
          P[0].setMatrixAt(i, _m);
        }
        if (dirty) P[0].instanceMatrix.needsUpdate = true;
      }
      for (const t of tr) if (t.life > 0) { t.life -= dt; const f = Math.max(0, t.life / t.max); t.a.scale.set(0.012 * t.w * f, 0.012 * t.w * f, t.d); t.b.scale.set(0.05 * t.w * (1.6 - f), 0.05 * t.w * (1.6 - f), t.d); t.a.material.opacity = f; t.b.material.opacity = f * 0.22; if (t.life <= 0) t.a.visible = t.b.visible = false; }
      for (const r of rings) if (r.life > 0) { r.life -= dt; const f = 1 - Math.max(0, r.life / r.max); r.m.scale.setScalar(r.size * (0.2 + 0.8 * (1 - (1 - f) * (1 - f)))); r.m.material.opacity = (1 - f) * 0.85; if (r.life <= 0) r.m.visible = false; }
      for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; p.v.y -= 20 * dt; p.mesh.position.addScaledVector(p.v, dt); p.mesh.rotation.x += p.w.x * dt; p.mesh.rotation.y += p.w.y * dt; p.mesh.rotation.z += p.w.z * dt; const gy = groundAt(p.mesh.position) + 0.06; if (p.mesh.position.y < gy) { p.mesh.position.y = gy; p.v.y *= -0.35; p.v.x *= 0.6; p.v.z *= 0.6; p.w.multiplyScalar(0.5); } p.life -= dt; if (p.life < 0.25) p.mesh.scale.setScalar(Math.max(0.001, p.life / 0.25)); if (p.life <= 0) { g.remove(p.mesh); props.splice(i, 1); } }
    },
  };
}

export { rayFace } from './solid.js';
