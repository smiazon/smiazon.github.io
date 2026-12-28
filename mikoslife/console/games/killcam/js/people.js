// People: real bodies in cut cloth, one skinned mesh each, posed by hand every frame.
// Bodies come from the Blender Studio human base meshes (CC0). See data/blender/killcam_people.py.
import * as THREE from 'three';
import { fig } from './comic.js';
import { drawnHand } from './drawn.js';

const V3 = THREE.Vector3, Qn = THREE.Quaternion, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const url = (f) => new URL(`../art/${f}`, import.meta.url);
const [info, bin] = await Promise.all([fetch(url('people.json')).then((r) => r.json()), fetch(url('people.bin')).then((r) => r.arrayBuffer())]);
export const BODIES = info.bodies, JOINTS = info.joints;
const JN = info.joints, ZN = info.zones, PAR = { spine: 'hips', chest: 'spine', head: 'chest', uaR: 'chest', faR: 'uaR', haR: 'faR', uaL: 'chest', faL: 'uaL', haL: 'faL', thR: 'hips', shR: 'thR', ftR: 'shR', thL: 'hips', shL: 'thL', ftL: 'shL' }, DN = new V3(0, -1, 0);

// ---- who wears what. Zones left out fall back to BASE
const BASE = { skin: '#c98f68', top: '#c8452c', trim: '#efe4cc', legs: '#23242c', boot: '#17171c', glove: '#1b1b21', gear: '#2c2e38', strap: '#121217', head: '#1d1f29', glass: '#ffb02e', hair: '#1d1310', white: '#f4efe4', ink: '#0b0b10', metal: '#a9afba' };
export const LOOKBOOK = [
  { body: 'm', p: 'face pants boots gloves hoodie hoodup vest kneepads', c: { skin: '#b87a55', trim: '#efe4cc' } },
  { body: 'm', p: 'face pants boots gloves shirt vest helmet kneepads holster', c: { skin: '#e8b48e', gear: '#3a3d49', legs: '#2c2e38' } },
  { body: 'f', p: 'face pants boots gloves tee arms ponytail buzz cap rig', c: { skin: '#f0c3a0', hair: '#5a2a18', legs: '#34343c' } },
  { body: 'm', p: 'face pants boots gloves jacket collar beanie pack', c: { skin: '#c98f68', trim: '#d9d2c2', legs: '#1b1c23' } },
  { body: 'm', p: 'face pants boots gloves jacket collar hoodup pack', c: { skin: '#efc6a4', trim: '#2a2a33' } },
  { body: 'f', p: 'face pants boots gloves shirt vest hair ponytail headset kneepads', c: { skin: '#8a5638', hair: '#0f0b0a', legs: '#2a2b33' } },
  { body: 'm', p: 'face pants boots gloves tee arms vest hair gogglesup', c: { skin: '#7a4a33', trim: '#f4efe4', hair: '#120d0b' } },
];
export const YOU = { body: 'm', p: 'face pants boots hands hoodie hooddown capback headset rig', c: { skin: '#b98262', head: '#f3b63c', trim: '#f4efe4', white: '#f4efe4' } };

const geos = new Map(), col = new THREE.Color();
function geometry(body, list) {
  const key = `${body} ${list}`; if (geos.has(key)) return geos.get(key);
  const P = info.bodies[body].parts, names = list.split(' '), L = names.map((n) => P[n]); let nv = 0, ni = 0; for (const [, a, b] of L) { nv += a; ni += b; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), zone = new Uint8Array(nv), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, q = 0;
  for (const [at, a, b] of L) {
    const h = new Int16Array(bin, at, a * 10), u = new Uint8Array(bin, at, a * 20), g = new Int8Array(bin, at, a * 20), I = new Uint16Array(bin.slice(at + a * 20, at + a * 20 + b * 2));
    for (let i = 0; i < a; i++) { const j = v + i, o = i * 20; for (let k = 0; k < 3; k++) { pos[j * 3 + k] = h[i * 10 + k] / 10000; nor[j * 4 + k] = g[o + 8 + k]; } zone[j] = u[o + 11]; for (let k = 0; k < 4; k++) { si[j * 4 + k] = u[o + 12 + k]; sw[j * 4 + k] = u[o + 16 + k]; } }
    for (let i = 0; i < b; i++) idx[q + i] = I[i] + v; v += a; q += b;
  }
  const r = { zone, n: nv, position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 4, true), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true), index: new THREE.BufferAttribute(idx, 1) }; geos.set(key, r); return r;
}
/** a person: { root, J (joints by name), mesh, len, foot } */
export function buildPerson(look, tint = {}, material = null, flat = false) { // flat: the hands are drawings, the rest is the model
  const B = info.bodies[look.body], G = geometry(look.body, flat ? look.p.split(' ').filter((n) => n !== 'gloves' && n !== 'hands').join(' ') : look.p), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, G[k]); g.setIndex(G.index);
  const C = { ...BASE, ...look.c, ...tint }, pal = ZN.map((z) => { col.set(C[z]); return [col.r, col.g, col.b]; }), c = new Float32Array(G.n * 3); for (let i = 0; i < G.n; i++) { const p = pal[G.zone[i]]; c[i * 3] = p[0]; c[i * 3 + 1] = p[1]; c[i * 3 + 2] = p[2]; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  // joints: at zero turn a limb hangs straight down, whatever the body did when it was modelled
  const P = {}, Q = {}, J = {}, at = (n) => new V3(...B.joints[n]); for (const n of Object.keys(B.joints)) P[n] = at(n); const hz = P.hips.z;
  for (const n of JN) Q[n] = new Qn(); for (const s of 'RL') { Q[`ua${s}`].setFromUnitVectors(DN, P[`fa${s}`].clone().sub(P[`ua${s}`]).normalize()); Q[`fa${s}`].setFromUnitVectors(DN, P[`ha${s}`].clone().sub(P[`fa${s}`]).normalize()); Q[`ha${s}`].copy(Q[`fa${s}`]); Q[`th${s}`].setFromUnitVectors(DN, P[`sh${s}`].clone().sub(P[`th${s}`]).normalize()); Q[`sh${s}`].setFromUnitVectors(DN, P[`ft${s}`].clone().sub(P[`sh${s}`]).normalize()); const t = P[`toe${s}`].clone().sub(P[`ft${s}`]); Q[`ft${s}`].setFromAxisAngle(new V3(0, 1, 0), Math.atan2(-t.x, -t.z)); }
  const root = new THREE.Group(), bones = [], inv = []; for (const n of JN) { const b = new THREE.Bone(); b.name = n; J[n] = b; bones.push(b); inv.push(new THREE.Matrix4().compose(P[n], Q[n], new V3(1, 1, 1)).invert()); }
  for (const n of JN) { const p = PAR[n]; if (!p) { root.add(J[n]); J[n].position.set(0, P[n].y, 0); } else { J[p].add(J[n]); J[n].position.copy(P[n]).sub(P[p]).applyQuaternion(Q[p].clone().invert()); } }
  const m = new THREE.SkinnedMesh(g, material || fig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }))); root.add(m); m.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); m.castShadow = !material; m.frustumCulled = false;
  const d = (a, b) => P[a].distanceTo(P[b]), out = { root, J }; if (flat) { for (const s of 'RL') { const h = drawnHand({ skin: look.p.includes('gloves') ? C.glove : C.skin, pose: s === 'R' ? 'index' : 'fist', wrist: new V3(0, 0.02, 0), centre: new V3(0, -0.062, 0), flip: s === 'L', size: 1.12, near: 0.02 }); J[`ha${s}`].add(h); out[`hand${s}`] = h; } }
  return Object.assign(out, { root, J, mesh: m, hipY: P.hips.y, ankle: P.ftR.y, len: { arm: [d('uaR', 'faR'), d('faR', 'haR')], leg: [d('thR', 'shR'), d('shR', 'ftR')] }, hz });
}

// ---- two bones reach for a point in the parent's space; the pole is where the elbow or knee goes
const _t = new V3(), _d = new V3(), _p = new V3(), _y = new V3(), _z = new V3(), _x = new V3(), _m = new THREE.Matrix4();
export function reach(limb, tx, ty, tz, a, b, px, py, pz, bend) {
  _t.set(tx, ty, tz).sub(limb.j.position); let D = _t.length(); const mx = (a + b) * 0.998; if (D > mx) D = mx; if (D < 0.12) D = 0.12; _d.copy(_t).normalize(); _p.set(px, py, pz).addScaledVector(_d, -(px * _d.x + py * _d.y + pz * _d.z)).normalize();
  const al = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), ga = Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1));
  _y.copy(_d).multiplyScalar(Math.cos(al)).addScaledVector(_p, Math.sin(al)); _z.copy(_p).multiplyScalar(Math.cos(al)).addScaledVector(_d, -Math.sin(al)).multiplyScalar(-bend); _y.negate(); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); limb.j.quaternion.setFromRotationMatrix(_m); limb.k.rotation.set(-(Math.PI - ga) * bend, 0, 0);
}
const e = new THREE.Euler(), qa = new Qn(), qb = new Qn(), qc = new Qn(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v1 = new V3(), v2 = new V3(), YUP = new V3(0, 1, 0);
const local = (o, top, out) => { out.identity(); while (o && o !== top) { o.updateMatrix(); out.premultiply(o.matrix); o = o.parent; } return out; };
/** wrist to a place and a turn given in root space */
export function grab(P, side, pos, quat, pole, w = 1) {
  const j = P.J[`ua${side}`], k = P.J[`fa${side}`], h = P.J[`ha${side}`], ch = P.J.chest, [a, b] = P.len.arm, lj = w < 1 ? j.quaternion.clone() : null, lk = w < 1 ? k.quaternion.clone() : null, lh = w < 1 ? h.quaternion.clone() : null;
  local(ch, P.root, m1); m2.copy(m1).invert(); v1.copy(pos).applyMatrix4(m2); v2.copy(pole).transformDirection(m2); reach({ j, k }, v1.x, v1.y, v1.z, a, b, v2.x, v2.y, v2.z, -1);
  // half the turn of the wrist happens in the forearm
  qa.setFromRotationMatrix(m1).multiply(j.quaternion).multiply(k.quaternion).invert().multiply(quat); qb.set(0, qa.y, 0, qa.w); if (qb.lengthSq() < 1e-6) qb.set(0, 0, 0, 1); qb.normalize(); let an = 2 * Math.atan2(qb.y, qb.w); if (an > Math.PI) an -= TAU; if (an < -Math.PI) an += TAU; qc.setFromAxisAngle(YUP, an * 0.55); k.quaternion.multiply(qc); h.quaternion.copy(qc.invert()).multiply(qa);
  if (w < 1) { j.quaternion.slerp(lj, 1 - w); k.quaternion.slerp(lk, 1 - w); h.quaternion.slerp(lh, 1 - w); }
}
/** ankle to a place in root space. pitch: toes down is positive */
export function step(P, side, pos, yaw, pitch, out = 0.16) {
  const j = P.J[`th${side}`], k = P.J[`sh${side}`], f = P.J[`ft${side}`], hp = P.J.hips, [a, b] = P.len.leg; hp.updateMatrix(); m2.copy(hp.matrix).invert(); v1.copy(pos).applyMatrix4(m2); v2.set((side === 'R' ? out : -out) - Math.sin(yaw), 0, -Math.cos(yaw)).transformDirection(m2);
  reach({ j, k }, v1.x, v1.y, v1.z, a, b, v2.x, v2.y, v2.z, 1); qa.copy(hp.quaternion).multiply(j.quaternion).multiply(k.quaternion).invert(); e.set(-pitch, yaw, 0, 'YXZ'); f.quaternion.copy(qa).multiply(qb.setFromEuler(e));
}

// how a hand sits on a gun: turn of the palm, then where the wrist is from the grip
const Rr = new Qn().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.5, 0, 0, 'YXZ')), Rl = new Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 1, 0), new V3(0, 0, 1), new V3(1, 0, 0))); Rl.premultiply(new Qn().setFromEuler(new THREE.Euler(0, -0.62, 0)));
const GR = new V3(0.012, -0.095, 0.075), GL = new V3(-0.012, -0.055, -0.44), wr = new V3(), aimQ = new Qn(), hq = new Qn(), hp = new V3(), pole = new V3(), foot = new V3();

/** the whole figure. s: speed, phase, dx dz (which way it goes, in its own space), air, vy, slide, crouch, board, hang, pitch, wall, flip, aim 0..1, kick 0..1 */
export function poser(P, gunRoot, G) {
  const cur = {}, J = P.J, root = P.root, ap = (k, v, dt, sp = 14) => (cur[k] = cur[k] === undefined || dt >= 1 ? v : cur[k] + (v - cur[k]) * (1 - Math.exp(-sp * dt))), S = P.hipY / 0.94; let T = Math.random() * 9;
  const legLen = P.len.leg[0] + P.len.leg[1];
  return (s, dt = 1) => {
    T += Math.min(dt, 0.1); if (P.handR) { const op = s.hang || s.air && s.board; P.handR.userData.pose = op ? 'open' : 'index'; P.handL.userData.pose = op || s.board ? 'open' : 'fist'; } const free = s.air || s.board || s.slide || s.hang, mv = free ? 0 : Math.min(1, s.speed / 2.2), run = free ? 0 : ss(2, 6.5, s.speed), cr = ap('cr', s.crouch ? 1 : 0, dt, 12), dx = ap('dx', s.dx ?? 0, dt, 10), dz = ap('dz', s.dz ?? -1, dt, 10), aim = ap('aim', s.board || s.hang ? 0 : s.aim ?? 1, dt, 11), br = Math.sin(T * 1.9) * (1 - mv);
    const ph = s.phase, A = (0.2 + 0.3 * run) * Math.min(1, s.speed / 3) * (1 - cr * 0.3), side = Math.min(1, Math.abs(dx)), fwd = -dz;
    // hips: they drop into each step and turn into the way it goes
    let hy = P.hipY - 0.035 - 0.06 * run - cr * 0.36 * S + br * 0.004 + Math.cos(ph * 2) * -0.028 * mv, lean = -0.05 - 0.2 * run * fwd - cr * 0.14, stance = -0.42 * (1 - run * 0.6), roll = -dx * 0.1 * run, hx = 0;
    if (s.air) { hy = P.hipY - 0.06; lean = s.vy < -3 ? 0.02 : -0.2; stance = -0.2; } if (s.slide) { hy = 0.36; lean = 0.62; stance = -0.3; } if (s.board) { hy = P.hipY - 0.1; lean = -0.22; stance = -1.05; } if (s.hang) { hy = P.hipY - 0.04; lean = 0; stance = 0; } if (s.wall) roll = s.wall * 0.42;
    const yaw = ap('yaw', stance - clamp(Math.atan2(dx, Math.max(0.35, Math.abs(dz))) * 0.5, -0.7, 0.7) * Math.sign(dz <= 0.2 ? 1 : -1) * mv, dt, 9);
    J.hips.position.set(hx + Math.sin(ph) * 0.018 * mv, ap('hy', hy, dt, 16), s.slide ? 0.1 : 0); e.set(ap('hl', lean * 0.35, dt, 10), yaw, ap('roll', roll, dt, 9) + Math.sin(ph) * 0.05 * mv, 'YXZ'); J.hips.quaternion.setFromEuler(e);
    const sl = ap('lean', lean, dt, 10), pt = clamp(s.pitch || 0, -1.2, 1.2), tw = -yaw - 0.3 * aim + Math.sin(ph) * 0.1 * run * (1 - aim);
    e.set(sl * 0.35 + pt * 0.18, tw * 0.45, -cur.roll * 0.5, 'YXZ'); J.spine.quaternion.setFromEuler(e); e.set(sl * 0.35 + pt * 0.22 + br * 0.012, tw * 0.55, -cur.roll * 0.4 - 0.04 * aim, 'YXZ'); J.chest.quaternion.setFromEuler(e);
    // eyes stay on the target
    qa.copy(J.hips.quaternion).multiply(J.spine.quaternion).multiply(J.chest.quaternion).invert(); e.set(pt * 0.85 - 0.05 * aim - 0.12 * (1 - aim), 0.02 * aim, -0.1 * aim, 'YXZ'); J.head.quaternion.copy(qa).multiply(qb.setFromEuler(e)); J.head.quaternion.slerp(qc.identity(), 0.12);
    // feet
    for (const [n, k, o] of [['R', 1, 0], ['L', -1, Math.PI]]) {
      const wide = 0.115 + cr * 0.05, rest = 1 - Math.min(1, mv * 1.4), sx = Math.cos(yaw), sz = -Math.sin(yaw); let x = k * wide * sx + rest * k * 0.03, z = k * wide * sz + rest * (k > 0 ? 0.13 : -0.15) * (1 + cr * 0.5), y = P.ankle, pi = 0, fy = yaw * (k > 0 ? 1.25 : 0.5);
      if (mv > 0 && !free) { const u = (((ph + o) / TAU) % 1 + 1) % 1, st = 0.5 - 0.17 * run; let q; if (u < st) { const t = u / st; q = mix(1, -1, t); pi = mix(-0.28, 0, ss(0, 0.25, t)) + ss(0.55, 1, t) * (0.45 + 0.35 * run); y += ss(0.6, 1, t) * 0.06; } else { const t = (u - st) / (1 - st); q = mix(-1, 1, t * t * (3 - 2 * t)); y += Math.sin(Math.PI * Math.pow(t, 0.75)) * (0.1 + 0.3 * run) * (1 - cr * 0.4) + (1 - t) * 0.06; pi = mix(0.8, -0.28, ss(0, 0.9, t)); } x += dx * q * A * mv; z += dz * q * A * mv; pi *= mv * (fwd >= -0.2 ? 1 : -0.5) * (1 - side * 0.6); y = mix(P.ankle, y, mv); }
      if (s.air) { const f = s.vy < -3; x = k * 0.13; z = k > 0 ? (f ? 0.12 : 0.34) : (f ? -0.16 : -0.3); y = cur.hy - legLen * (f ? 0.92 : k > 0 ? 0.72 : 0.66); pi = f ? 0.25 : 0.7; }
      if (s.slide) { x = k * 0.13; z = k > 0 ? -0.86 : -0.42; y = P.ankle + (k > 0 ? 0.04 : 0.02); pi = k > 0 ? -0.5 : 0.1; }
      if (s.board) { x = 0; z = k > 0 ? 0.27 : -0.27; y = P.ankle + 0.13 + (s.air ? 0.1 : 0); pi = 0; fy = -1.25; }
      if (s.hang) { x = k * 0.1; z = -0.2 + (k > 0 ? 0.05 : -0.05); y = cur.hy - legLen * (k > 0 ? 0.8 : 0.92); pi = 0.6; }
      foot.set(ap(`x${n}`, x, dt, mv ? 40 : 14), Math.max(s.air || s.hang ? -9 : P.ankle * 0.9, ap(`y${n}`, y, dt, mv ? 40 : 14)), ap(`z${n}`, z, dt, mv ? 40 : 14)); step(P, n, foot, ap(`f${n}`, fy, dt, 12), ap(`p${n}`, pi, dt, 30), 0.16 + cr * 0.4);
    }
    // the gun hangs off the right shoulder: up to the eye, or low across the body
    local(J.uaR, root, m1); v1.setFromMatrixPosition(m1); const kick = s.kick || 0, bob = Math.sin(ph * 2) * 0.014 * mv, low = 1 - aim;
    if (s.hang) { gunRoot.visible = false; for (const [n, k] of [['R', 1], ['L', -1]]) { hp.set(k * 0.2, cur.hy + 1.02, -0.2); hq.setFromEuler(e.set(Math.PI, 0, 0)); grab(P, n, hp, hq, pole.set(k * 0.6, 0, -0.5)); } }
    else {
      gunRoot.visible = true; const ca = Math.cos(pt), sa = Math.sin(pt); hp.set(mix(-0.055, -0.13, low), mix(0.055, -0.13, low) + bob, mix(-0.3, -0.2, low) + kick * 0.05); const hy2 = hp.y * ca - hp.z * sa, hz2 = hp.y * sa + hp.z * ca; gunRoot.position.set(v1.x + hp.x, v1.y + hy2, v1.z + hz2);
      e.set(pt * mix(0.5, 1, aim) - 0.42 * low + kick * 0.09, 0.62 * low + Math.sin(ph) * 0.08 * run * low, 0.25 * low, 'YXZ'); gunRoot.quaternion.setFromEuler(e); const sc = G.scale, one = G.one;
      wr.set(0.034, 0.012, 0.062).applyQuaternion(qa.identity()); hp.copy(GR).multiplyScalar(sc).add(wr).applyQuaternion(gunRoot.quaternion).add(gunRoot.position); hq.copy(gunRoot.quaternion).multiply(Rr); grab(P, 'R', hp, hq, pole.set(0.75, -1, 0.35));
      if (one || s.board) { const k = -1; hp.set(-0.42, cur.hy + 0.12 + (s.board ? 0.22 : 0) + Math.sin(ph) * 0.05 * mv, -0.12 - Math.sin(ph) * 0.18 * mv); hq.setFromEuler(e.set(0.4, 0.2, -0.3)); grab(P, 'L', hp, hq, pole.set(-0.8, -0.3, 0.6)); }
      else { hp.copy(GL).multiplyScalar(sc).add(wr.set(-0.045, -0.032, 0.062)).applyQuaternion(gunRoot.quaternion).add(gunRoot.position); hq.copy(gunRoot.quaternion).multiply(Rl); grab(P, 'L', hp, hq, pole.set(-0.5, -1, 0.1)); }
    }
    if (G.board) { G.board.visible = !!s.board; G.board.position.y = 0.1 + (s.air && s.board ? 0.12 : 0); G.board.rotation.z = (s.flip || 0) * TAU; }
  };
}
/** what is left when the strings are cut: t seconds since the hit, pushed along dx dz in its own space, `head` snaps the neck back */
export function fall(P, gunRoot, t, dx, dz, head, seed = 0) {
  if (P.handR) { P.handR.userData.pose = P.handL.userData.pose = 'open'; }
  const J = P.J, r = (n) => { const x = Math.sin(seed * 91.7 + n * 47.3) * 43758.5; return (x - Math.floor(x)) * 2 - 1; }, back = dz >= 0 ? 1 : -1; if (!P.fell) { P.fell = JN.map((n) => J[n].quaternion.clone()); P.fell0 = J.hips.position.clone(); P.gun0 = gunRoot.position.clone(); P.gunQ = gunRoot.quaternion.clone(); }
  const kn = ss(0, 0.3, t), dn = ss(0.12, 0.72, t) ** 1.5, hit = Math.sin(Math.min(1, t / 0.22) * Math.PI) * 0.5, bounce = t > 0.72 ? Math.max(0, Math.sin((t - 0.72) * 14)) * Math.exp(-(t - 0.72) * 9) * 0.05 : 0, ly = 0.135 + bounce;
  const set = (n, x, y, z, w) => { e.set(x, y, z, 'YXZ'); J[n].quaternion.copy(P.fell[JN.indexOf(n)]).slerp(qb.setFromEuler(e), w); };
  J.hips.position.set(P.fell0.x + dx * 0.5 * dn, mix(P.fell0.y - kn * (1 - dn) * 0.2, ly, dn), P.fell0.z + dz * 0.5 * dn);
  // onto the back or the chest, turned a little to one side
  e.set(back * 1.5 * dn, r(1) * 0.5 * dn, r(2) * 0.3 * dn, 'YXZ'); J.hips.quaternion.copy(P.fell[0]).slerp(qb.setFromEuler(e), Math.max(dn, 0.001));
  set('spine', back * (0.12 * hit - 0.06), r(3) * 0.25, 0, kn); set('chest', back * (0.5 * hit - 0.05), r(4) * 0.25, r(5) * 0.12, kn); set('head', back > 0 ? (head ? 0.9 * hit : 0.3 * hit) + 0.1 : -0.35, r(6) * 1.0 * dn, 0, kn);
  const ar = (n, k, i) => { set(`ua${n}`, back > 0 ? 0.35 + r(i) * 0.3 : 2.3 + r(i) * 0.3, r(i + 1) * 0.4, k * (0.75 + r(i + 2) * 0.5), dn); set(`fa${n}`, 0.55 + r(i + 3) * 0.45, 0, 0, dn); set(`ha${n}`, 0.2, 0, 0, dn); }; ar('R', 1, 7); ar('L', -1, 12);
  const lg = (n, k, i) => { const bend = 0.35 + (r(i) + 1) * 0.35; set(`th${n}`, back > 0 ? bend * 0.55 : 0.02, k * -0.3, k * (0.16 + (r(i + 1) + 1) * 0.12), Math.max(kn * 0.6, dn)); set(`sh${n}`, back > 0 ? -bend : -0.12, 0, 0, Math.max(kn * 0.7, dn)); set(`ft${n}`, -0.5, k * -0.4, 0, dn); }; lg('R', 1, 20); lg('L', -1, 24);
  const gt = Math.min(t, 0.62); gunRoot.position.set(P.gun0.x + (0.35 + dx * 0.5) * gt, Math.max(0.05, P.gun0.y + 1.3 * t - 6.5 * t * t), P.gun0.z + (dz * 0.9 - 0.2) * gt); e.set(0.05, 1.1 + r(30), Math.PI / 2, 'YXZ'); gunRoot.quaternion.copy(P.gunQ).slerp(qb.setFromEuler(e), ss(0, 0.6, t));
}
const HL = { R: [Rr, new V3(0.16, -0.3, 0.42)], L: [Rl, new V3(-0.14, -0.3, 0.34)] };
/** a hand and its sleeve, closed round a grip at the origin. For the gun you look down */
// a round fist closed on a grip that stands at the origin: four fingers, a thumb, the back of the hand. index: true leaves one finger on a trigger
function fist(color, how) {
  const index = how === 'index', parts = [], tube = (pts, r, n = 14) => { const c = new THREE.CatmullRomCurve3(pts.map((q) => new V3(...q))); parts.push(new THREE.TubeGeometry(c, n, r, 9)); for (const q of [pts[0], pts[pts.length - 1]]) parts.push(new THREE.SphereGeometry(r, 9, 7).translate(...q)); };
  for (let i = 0; i < 4; i++) { const y = 0.031 - i * 0.0215, r = 0.0118 - i * 0.0007, k = i === 3 ? 0.92 : 1; if (i === 0 && index) tube([[0.034, y, 0.006], [0.031, y + 0.004, -0.03], [0.02, y + 0.004, -0.056], [0.006, y + 0.002, -0.062]], r); else tube([[0.037, y, 0.012], [0.034 * k, y, -0.022], [0.012, y, -0.034 * k], [-0.016, y, -0.03 * k], [-0.031 * k, y, -0.01], [-0.022, y, 0.01]], r); }
  if (how === 'cradle') { parts.length = 0; for (let i = 0; i < 4; i++) { const y = 0.036 - i * 0.024, r = 0.0118 - i * 0.0006, k = i === 3 ? 0.93 : 1; tube([[0.043, y, 0.02], [0.046, y, -0.018], [0.026, y, -0.044 * k], [-0.002, y, -0.05 * k], [-0.026 * k, y, -0.046 * k]], r); } tube([[0.036, 0.03, 0.046], [0.014, 0.05, 0.05], [-0.01, 0.054, 0.049], [-0.026, 0.05, 0.047]], 0.0128); }
  if (how === 'open') { parts.length = 0; for (let i = 0; i < 4; i++) { const y = 0.036 - i * 0.024, r = 0.0116 - i * 0.0007, f = 1 - Math.abs(i - 1.3) * 0.08, q = (1.2 - i) * 0.006; tube([[0.037, y, 0.012], [0.043, y + q * 0.4, -0.022 * f], [0.034, y + q, -0.054 * f], [0.012, y + q * 1.5, -0.074 * f]], r); } tube([[0.03, 0.022, 0.044], [0.018, 0.052, 0.04], [0.0, 0.07, 0.026], [-0.016, 0.078, 0.008]], 0.0126); }
  else if (how !== 'cradle') tube([[0.03, 0.022, 0.044], [0.012, 0.043, 0.036], [-0.012, 0.048, 0.016], [-0.026, 0.044, -0.004]], 0.0128);
  parts.push(new THREE.SphereGeometry(1, 14, 10).scale(0.021, 0.047, 0.034).translate(0.035, 0.001, 0.026), new THREE.SphereGeometry(1, 12, 9).scale(0.023, 0.03, 0.03).translate(0.034, 0.01, 0.05));
  const pos = [], nor = [], c = [], col = new THREE.Color(color); for (let g of parts) { g = g.toNonIndexed(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } for (let i = 0; i < pos.length; i += 3) c.push(col.r, col.g, col.b);
  return { pos, nor, c };
}
export function gunHand(side, tint, grip) {
  const B = info.bodies.m, G = geometry('m', 'vmarms'), at = (n) => new V3(...B.joints[n + side]), W = at('ha'), E = at('fa'), dir = W.clone().sub(E), len = dir.length(), Q0 = new Qn().setFromUnitVectors(DN, dir.normalize()), [Hq, el] = HL[side], C = { ...BASE, ...YOU.c, ...tint };
  const wrist = new V3(side === 'R' ? 0.034 : -0.045, side === 'R' ? 0.012 : -0.032, 0.062), D = el.clone().normalize(), fa = new Qn().setFromUnitVectors(DN, D.clone().negate()), tw = fa.clone().invert().multiply(Hq), y = new Qn(0, tw.y, 0, tw.w).normalize(); fa.multiply(y);
  const one = new V3(1, 1, 1), Mh = new THREE.Matrix4().compose(wrist, Hq, one).multiply(new THREE.Matrix4().compose(W, Q0, one).invert()), Mf = new THREE.Matrix4().compose(wrist.clone().addScaledVector(D, len), fa, one).multiply(new THREE.Matrix4().compose(E, Q0, one).invert());
  const jh = JN.indexOf('ha' + side), map = new Map(), handW = [], pos = [], nor = [], c = [], idx = [], a = new V3(), b = new V3(), P = G.position.array, N = G.normal.array, si = G.skinIndex.array, sw = G.skinWeight.array, I = G.index.array;
  const put = (i) => { if (map.has(i)) return map.get(i); let w = 0; for (let k = 0; k < 4; k++) if (si[i * 4 + k] === jh) w += sw[i * 4 + k] / 255; a.fromArray(P, i * 3); b.copy(a).applyMatrix4(Mh).multiplyScalar(w).add(a.applyMatrix4(Mf).multiplyScalar(1 - w)); pos.push(b.x, b.y, b.z); a.fromArray(N, i * 4).normalize(); b.copy(a).transformDirection(w > 0.5 ? Mh : Mf); nor.push(b.x, b.y, b.z); col.set(C[ZN[G.zone[i]]]); c.push(col.r, col.g, col.b); handW.push(w); map.set(i, pos.length / 3 - 1); return pos.length / 3 - 1; };
  const s = side === 'R' ? 1 : -1; for (let i = 0; i < I.length; i += 3) if (!grip && P[I[i] * 3] * s > 0) { const t = [put(I[i]), put(I[i + 1]), put(I[i + 2])]; if (t.every((k) => handW[k] > 0.35)) idx.push(...t); } // only the hand: the arm is drawn by body.js
  const mt = fig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })), make = (q, nn, cc, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); if (ix) g.setIndex(ix); return new THREE.Mesh(g, mt); };
  if (grip) { const o = new THREE.Group(), card = (pose) => { const m = drawnHand({ skin: C.skin, pose, wrist: new V3(0.037, 0.003, 0.072), centre: pose === 'cradle' ? new V3(0.0, 0.002, -0.03) : new V3(0.006, 0.004, -0.004), size: pose === 'cradle' ? 1.6 : pose === 'grip' ? 1.3 : 1.22, near: pose === 'cradle' ? 0.05 : 0.006 }); o.add(m); return m; }; o.userData = { side, wrist: [0.037, 0.003, 0.072] }; card(grip); if (grip === 'fist') card('open').visible = false; return o; }
  const o = new THREE.Group(); o.userData = { side, wrist: grip ? [0.037, 0.003, 0.072] : wrist.toArray() };
  if (!grip) o.add(make(pos, nor, c, idx)); else { const F = fist(C.skin, grip); o.add(make(F.pos, F.nor, F.c, null)); if (grip === 'fist') { const H = fist(C.skin, 'open'), m = make(H.pos, H.nor, H.c, null); m.visible = false; o.add(m); } } return o;
}
export const rise = (P) => { P.fell = null; };
