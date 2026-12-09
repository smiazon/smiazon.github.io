// ============================================================================
//  The Deep End's dog (g_pool.js): Miko gone wrong. A greyhound three times a person's height, her fawn washed out to a pale, sick
//  colour, her cream muzzle, a rag of her navy sweater still on her back and her teal collar on a neck far too long; ribs, spine
//  and hip bones through the skin, blank white eyes. Four spider legs, each a hip, a knee high above the back, a long shin and a
//  claw-toed foot, set by two-bone IK on feet that plant and lift on their own clock (out of step, some lifts far too high, a
//  twitch when she stands); the head floats level whatever the body does and turns to you like an owl's, now and then tilting.
//  makeDog(S) → { root, pos, vel, yaw, head, update(dt, E), scare(cam, k) }; E = { target, ground(x, z), wet(x, z), step(foot, i), t }.
//  Draws: the torso, two instanced sets (bones, joints), the skull, the jaw, the eyes.
// ============================================================================
import { THREE, LP } from './ps1.js';

const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const K2 = new THREE.Color(), _t0 = new THREE.Vector3(), FAWN = 0xb2a79c, PALE = 0xd4cdc4, DARK = 0x6e5a4e, NAVY = 0x262e48, RED = 0xb4323a;
const lerpT = (a, b, t) => a + (b - a) * t, ang = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
// a profile through the body, rear (u -1) to chest (u 1): half-width, half-height, centre height
const PROF = [[-1, .5, .55, .1], [-.6, .46, .5, .14], [-.2, .28, .34, .34], [.3, .5, .72, -.04], [.7, .55, .86, -.1], [1, .5, .7, .06]];
const prof = u => { for (let k = 1; k < PROF.length; k++) if (u <= PROF[k][0]) { const a = PROF[k - 1], b = PROF[k], t = (u - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); return [lerpT(a[1], b[1], s), lerpT(a[2], b[2], s), lerpT(a[3], b[3], s)]; } return PROF[PROF.length - 1].slice(1); };
function torsoGeo() { const g = new THREE.SphereGeometry(1, 40, 24); g.rotateX(Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(), HL = 2.6, WK = 1.3;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = p.getZ(i), [rw, rh, cy] = prof(u);
    const rib = u > -.05 && u < .86 && y < .7 ? Math.pow(Math.max(0, Math.cos(u * 15 * Math.PI)), 5) : 0, sp = y > .8 ? Math.pow(Math.max(0, Math.cos(u * 26 * Math.PI)), 4) : 0, hip = Math.max(0, 1 - Math.hypot(u + .62, (Math.abs(x) - .75) * 2, (y - .5) * 2) * 2.2);
    const kr = 1 + rib * .1 + hip * .18; p.setXYZ(i, x * rw * kr * WK, (y * rh * kr + cy + sp * .08) * WK, u * HL);
    // the colour: pale fawn, the back darker, cream under the chest, shadow between the ribs; the rag of sweater on the back
    k.set(FAWN).lerp(K2.set(y > .45 ? DARK : y < -.25 && u > -.3 ? PALE : FAWN), y > .45 ? (y - .45) * .9 : y < -.25 && u > -.3 ? .8 : 0);
    if (u > -.05 && u < .86 && y < .7) k.multiplyScalar(.62 + rib * .42); if (sp) k.multiplyScalar(1 + sp * .2);
    const rag = .12 * Math.sin(u * 37 + x * 9) + .08 * Math.sin(u * 83 - x * 21); if (u > .02 && u < .56 && y > -.05 + rag) { k.set(Math.abs(u - .3) < .04 ? RED : NAVY).multiplyScalar(.75 + .25 * Math.sin(u * 50 + x * 13)); if (y < .1 + rag) k.multiplyScalar(.7); }
    c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
// a bone: a tapered tube from y 0 (thick) to y 1, pale at the joints
function segGeo() { const g = new THREE.CylinderGeometry(.68, 1, 1, 8, 3); g.translate(0, .5, 0); const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); k.set(FAWN).lerp(K2.set(PALE), Math.abs(y - .5) * 1.2).multiplyScalar(.9 + (p.getX(i) > 0 ? .08 : 0)); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
function jointGeo() { const g = new THREE.SphereGeometry(1, 10, 8), n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(FAWN).lerp(new THREE.Color(PALE), .4); for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }

export function makeDog(S) { const root = new THREE.Group(), mat = S.mat({ vc: true, rough: .78 }), body = new THREE.Group(); root.add(body);
  const torso = new THREE.Mesh(torsoGeo(), mat); body.add(torso);
  const bones = new THREE.InstancedMesh(segGeo(), mat, 32), joints = new THREE.InstancedMesh(jointGeo(), mat, 16); bones.frustumCulled = joints.frustumCulled = false; root.add(bones, joints);
  // the head: forward +z, the cranium's centre at the origin; the jaw on a pivot under it; the eyes their own glowing mesh
  const H = LP({ jitter: 0 }), head = new THREE.Group(); root.add(head);
  H.sph(0, 0, 0, .68, .62, .84, FAWN).sph(0, .13, .22, .6, .22, .4, FAWN).sph(0, -.06, .64, .34, .34, 1.24, PALE).sph(0, .02, .5, .2, .12, .7, FAWN)/* cranium, brow, the long cream muzzle, its fawn bridge */
    .sph(-.19, .05, .32, .17, .14, .13, 0x3a2a22).sph(.19, .05, .32, .17, .14, .13, 0x3a2a22).sph(0, -.02, 1.24, .19, .15, .14, 0x16100c)/* the sockets, the nose */
    .sph(-.2, .22, -.32, .1, .07, .42, 0x6e5040, .5, .5, .3).sph(.2, .22, -.32, .1, .07, .42, 0x6e5040, .5, -.5, -.3)/* rose ears, folded back */
    .sph(0, -.5, -.36, .08, .11, .04, 0xc8a050);/* the collar's tag */
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; H.sph(Math.cos(a) * .25, -.2 + Math.sin(a) * .25, -.42, .12, .12, .1, 0x2a9c90); }/* the teal collar, worn thin */
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) H.cyl(s * (.13 - k * .008), -.36, .32 + k * .12, .028, .16, 0xf0e8d4, 4, 0, Math.PI);/* teeth hanging under the lip */
  head.add(H.mesh(mat));
  const jaw = new THREE.Group(); jaw.position.set(0, -.15, .08); head.add(jaw); const J = LP({ jitter: 0 });
  J.sph(0, -.05, .55, .28, .14, 1.06, PALE).sph(0, .02, .55, .22, .05, .96, 0x5a1a20); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) J.cone(s * (.11 - k * .007), 0, .2 + k * .12, .024, .13, 0xf0e8d4, 4);
  jaw.add(J.mesh(mat));
  const eyeM = S.mat({ lit: 0, color: 0xffffff }); eyeM.color.setRGB(2.4, 2.4, 2.3); const EG = LP({ jitter: 0 }); EG.sph(-.2, .055, .35, .15, .13, .12, 0xffffff).sph(.2, .055, .35, .15, .13, .12, 0xffffff); head.add(EG.mesh(eyeM));
  head.scale.setScalar(1.25);
  // the legs: hip and rest spot of the foot in the body's frame (x right, z forward), the side, front or rear
  const LEGS = [[-.5, -.15, 1.75, -2.4, 3.1], [.5, -.15, 1.75, 2.4, 3.1], [-.48, -.05, -1.95, -2.3, -2.9], [.48, -.05, -1.95, 2.3, -2.9]].map(([hx, hy, hz, fx, fz], i) => ({ hip: new THREE.Vector3(hx, hy, hz), rest: new THREE.Vector3(fx, 0, fz), side: Math.sign(hx), front: i < 2,
    f: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), sw: -1, dur: .4, h: 1, stride: 1.6, cool: i * .2, cur: new THREE.Vector3() }));
  const A = 2.9, B = 3.1, ANK = .8, BH = 3.6;
  const D = { root, body, head, jaw, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, by: BH, pitch: 0, roll: 0, hy: 0, hYaw: 0, hPitch: 0, tilt: 0, tiltT: 3, tiltW: 0, open: .1, scareK: 0, legs: LEGS,
    hp: new THREE.Vector3(), neck: new THREE.Vector3(), eyes: new THREE.Vector3(), placed: false };
  let nb = 0, nj = 0; const seg = (a, b, r) => { _d.subVectors(b, a); const l = _d.length(); if (l < 1e-4) return; _q.setFromUnitVectors(UP, _d.divideScalar(l)); _m.compose(a, _q, _s.set(r, l, r)); bones.setMatrixAt(nb++, _m); };
  const ball = (a, r) => { _m.compose(a, _q.identity(), _s.set(r, r, r)); joints.setMatrixAt(nj++, _m); };
  const toW = (v, out) => out.copy(v).applyMatrix4(body.matrixWorld);
  const rest = (L, out) => { const c = Math.cos(D.yaw), s = Math.sin(D.yaw); out.set(D.pos.x + L.rest.x * c + L.rest.z * s, 0, D.pos.z - L.rest.x * s + L.rest.z * c); return out; };
  // place it all at once (a new maze): feet planted round the body
  D.place = (x, z, yaw, E) => { D.pos.set(x, 0, z); D.yaw = yaw; D.vel.set(0, 0, 0); for (const L of LEGS) { rest(L, L.f); L.f.y = E.ground(L.f.x, L.f.z); L.cur.copy(L.f); L.sw = -1; } D.hy = 0; D.placed = false; };
  D.update = (dt, E) => { const sp = Math.hypot(D.vel.x, D.vel.z);
    if (sp > .05) { const want = Math.atan2(D.vel.x, D.vel.z); D.yaw += ang(want - D.yaw) * Math.min(1, dt * (sp > 3 ? 4 : 2.2)); }
    D.pos.x += D.vel.x * dt; D.pos.z += D.vel.z * dt;
    // the feet: each on its own clock; a planted foot lifts when its rest spot has run too far from it
    let swing = 0; for (const L of LEGS) if (L.sw >= 0) swing++;
    const fwdX = sp > .05 ? D.vel.x / sp : Math.sin(D.yaw), fwdZ = sp > .05 ? D.vel.z / sp : Math.cos(D.yaw);
    LEGS.forEach((L, i) => { if (L.sw >= 0) { L.sw += dt / L.dur; const k = Math.min(1, L.sw), e = k * k * (3 - 2 * k); L.cur.lerpVectors(L.from, L.to, e); L.cur.y += Math.sin(Math.PI * Math.min(1, k * 1.15)) * L.h;
        if (k >= 1) { L.sw = -1; L.f.copy(L.to); L.cur.copy(L.f); L.cool = .05 + Math.random() * .22; E.step(L.f, i); } return; }
      L.cool -= dt; rest(L, _a); _a.x += fwdX * Math.min(sp, 6) * .42; _a.z += fwdZ * Math.min(sp, 6) * .42; const d = Math.hypot(_a.x - L.f.x, _a.z - L.f.z);
      const twitch = sp < .1 && Math.random() < dt * .12, far = d > 4.4;
      if ((d > L.stride && swing < 2 && L.cool <= 0) || far || (twitch && swing === 0)) { swing++; L.from.copy(L.f); L.to.set(_a.x + fwdX * L.stride * .35, 0, _a.z + fwdZ * L.stride * .35); L.to.y = E.ground(L.to.x, L.to.z);
        L.dur = (.3 + Math.random() * .3) / Math.max(.8, Math.min(2.2, sp / 2.4)); L.h = twitch ? 1.6 + Math.random() : .7 + Math.random() * (Math.random() < .2 ? 2.2 : .9); L.stride = 1.2 + Math.random() * 1.5; L.sw = 0; } });
    // the body: over its feet, sagging while legs swing, pitched with the ground, a shiver
    let fy = 0, ry = 0; for (let i = 0; i < 4; i++) { const y = LEGS[i].sw >= 0 ? LEGS[i].from.y : LEGS[i].f.y; if (i < 2) fy += y / 2; else ry += y / 2; }
    const wantY = (fy + ry) / 2 + BH - swing * .12 + Math.sin(E.t * 1.3) * .08; D.by += (wantY - D.by) * Math.min(1, dt * 5); D.pitch += ((ry - fy) / 3.4 - D.pitch) * Math.min(1, dt * 4);
    D.roll = Math.sin(E.t * 2.3) * .03 + (LEGS[0].sw >= 0 || LEGS[2].sw >= 0 ? .05 : 0) - (LEGS[1].sw >= 0 || LEGS[3].sw >= 0 ? .05 : 0);
    body.position.set(D.pos.x, D.by + (Math.random() - .5) * .015, D.pos.z); body.rotation.set(D.pitch, D.yaw, D.roll, 'YXZ'); body.updateMatrixWorld(true);
    nb = 0; nj = 0;
    // the legs: the knee high and out (a pole up and to the side), the ankle above the foot, three long toes
    for (const L of LEGS) { const hip = toW(L.hip, _a), foot = L.cur, side = _p.set(Math.cos(D.yaw) * L.side, 0, -Math.sin(D.yaw) * L.side);
      _b.set(foot.x - side.x * .25, foot.y + ANK, foot.z - side.z * .25); // the ankle
      _d.subVectors(_b, hip); let d = _d.length(); const dir = _d.divideScalar(d || 1); d = Math.max(Math.abs(A - B) + .05, Math.min(A + B - .05, d)); const al = (A * A - B * B + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A * A - al * al));
      _c.copy(side).multiplyScalar(.8).addScaledVector(UP, 1.3).add(_s.set(Math.sin(D.yaw), 0, Math.cos(D.yaw)).multiplyScalar(L.front ? .5 : -.5)); _c.addScaledVector(dir, -_c.dot(dir)).normalize();
      const knee = _c.multiplyScalar(h).addScaledVector(dir, al).add(hip), ank = _b.copy(hip).addScaledVector(dir, d);
      seg(hip, knee, .12); seg(knee, ank, .085); seg(ank, foot, .055); ball(hip, .24); ball(knee, .13); ball(ank, .085);
      const fa = Math.atan2(side.x * .6 + Math.sin(D.yaw) * (L.front ? .8 : -.3), side.z * .6 + Math.cos(D.yaw) * (L.front ? .8 : -.3));
      for (let t = -1; t <= 1; t++) { const a = fa + t * .38; _d.set(foot.x + Math.sin(a) * .7, foot.y - .02, foot.z + Math.cos(a) * .7); seg(foot, _d, .035); } }
    // the neck to a head that keeps its own level, turned to the target; the tail hanging between the hind legs
    const N0 = toW(_p.set(0, .75, 2.45), D.neck), fx = Math.sin(D.yaw), fz = Math.cos(D.yaw);
    if (D.scareK > 0) { /* (scare() put the head) */ }
    else { _a.set(N0.x + fx * 2.1, 0, N0.z + fz * 2.1); const ty = N0.y + 1.5 + Math.sin(E.t * .9) * .1; if (!D.placed) { D.hp.set(_a.x, ty, _a.z); D.hy = ty; D.placed = true; }
      D.hp.x += (_a.x - D.hp.x) * Math.min(1, dt * 6); D.hp.z += (_a.z - D.hp.z) * Math.min(1, dt * 6); D.hy += (ty - D.hy) * Math.min(1, dt * 1.6); D.hp.y = D.hy;
      const T = E.target; let wy = D.yaw, wp = 0; if (T) { wy = Math.atan2(T.x - D.hp.x, T.z - D.hp.z); wp = Math.atan2(D.hp.y - T.y, Math.hypot(T.x - D.hp.x, T.z - D.hp.z)); const rel = ang(wy - D.yaw); if (Math.abs(rel) > 2.3) wy = D.yaw + Math.sign(rel) * 2.3; }
      D.hYaw += ang(wy - D.hYaw) * Math.min(1, dt * 7); D.hPitch += (Math.max(-.6, Math.min(.9, wp)) - D.hPitch) * Math.min(1, dt * 5);
      if ((D.tiltT -= dt) < 0) { D.tiltT = 4 + Math.random() * 6; D.tiltW = Math.random() < .6 ? (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .3) : 0; }
      D.tilt += (D.tiltW - D.tilt) * Math.min(1, dt * (Math.abs(D.tiltW) > 0 ? 9 : 3));
      head.position.copy(D.hp); head.rotation.set(D.hPitch, D.hYaw, D.tilt, 'YXZ'); }
    jaw.rotation.x = D.open + Math.sin(E.t * 9) * .02; head.updateMatrixWorld(true);
    const HB = _b.set(0, -.05, -.55).applyMatrix4(head.matrixWorld), mid = _c.addVectors(N0, HB).multiplyScalar(.5).addScaledVector(UP, .45);
    seg(N0, mid, .3); seg(mid, HB, .2); ball(mid, .22); ball(N0, .36);
    const t0 = toW(_a.set(0, .3, -2.6), _t0), sw = Math.sin(E.t * 1.7) * .25; const t1 = _a.set(t0.x - fx * .5 + fz * sw * .3, t0.y - 1, t0.z - fz * .5 - fx * sw * .3);
    seg(t0, t1, .1); const t2 = _b.set(t1.x - fx * .1 - fz * sw, t1.y - 1.2, t1.z - fz * .1 + fx * sw); seg(t1, t2, .07); const t3 = _c.set(t2.x + fx * .4, t2.y - .3, t2.z + fz * .4); seg(t2, t3, .045);
    D.eyes.set(0, .055, .4).applyMatrix4(head.matrixWorld);
    _m.makeScale(0, 0, 0); while (nb < 32) bones.setMatrixAt(nb++, _m); while (nj < 16) joints.setMatrixAt(nj++, _m); bones.instanceMatrix.needsUpdate = joints.instanceMatrix.needsUpdate = true; };
  // the jump scare: the head at the camera, the jaw wide, shaking
  D.scare = (cam, k) => { D.scareK = k; cam.getWorldDirection(_p); const q = Math.min(1, k * 4), dist = 3.7 - q * 1.2, j = (1 - k * .4);
    head.position.copy(cam.position).addScaledVector(_p, dist); head.position.y += .25 - q * .2 + (Math.random() - .5) * .07 * j; head.position.x += (Math.random() - .5) * .08 * j; head.position.z += (Math.random() - .5) * .08 * j;
    head.lookAt(cam.position); head.rotateY(.5 - q * .15); head.rotateZ(.45 + (Math.random() - .5) * .16); head.rotateX(-.12); D.open = Math.min(1, .3 + k * 4); head.updateMatrixWorld(true); };
  return D; }
