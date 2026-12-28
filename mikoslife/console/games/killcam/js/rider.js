// The skater you see: one skinned body whose feet stay on the board, whatever the body does above them.
import * as THREE from 'three';
import { buildAvatar, buildBoardVM } from './models.js';
import { fuse } from './bake.js';
import { step, grab } from './people.js';

const V3 = THREE.Vector3, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2;
export function buildRider(accent, wrap) {
  const root = new THREE.Group(), tilt = new THREE.Group(), body = buildAvatar(accent, { wrap }), u = body.userData; root.add(tilt); tilt.add(body);
  u.board.removeFromParent(); u.gunRoot.removeFromParent(); const ank = u.P.ankle, flat = new THREE.Quaternion(), pole = new V3();
  const board = buildBoardVM(accent, wrap); fuse(board); const deck = new THREE.Group(); deck.add(board); tilt.add(deck); board.scale.setScalar(0.9); board.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const [armR, armL] = u.arms, c = {}, w = {}, ap = (k, v, sp, dt) => (c[k] = c[k] === undefined ? v : damp(c[k], v, sp, dt)); let ph = 0;
  // weight: a value on a spring, it goes a little past where it is asked to be and comes back
  const give = (k, to, f, z, dt) => { const q = w[k] || (w[k] = [to, 0]); for (let n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; n--;) { q[1] += (f * f * (to - q[0]) - 2 * z * f * q[1]) * h; q[0] += q[1] * h; } return q[0]; };
  const hold = { nose: [0, 0, -0.42], tail: [0, 0, 0.42], toe: [0.15, 0, 0.04], heel: [-0.15, 0, -0.04], noseR: [0.1, 0, -0.34], tailR: [0.1, 0, 0.34] };
  const v = new V3(), sq = new THREE.Quaternion(), e = new THREE.Euler(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  return {
    root, tilt, deck, body,
    // s: crouch 0..1, tuck (knees up in the air, 0..1), stand 0..1 (one foot down), lean, turn, twist (shoulders ahead of a spin), push 0..1 (phase), wob (balance -1..1), arms 0..1, nose, grab, flip {rx, ry, rz, u, big}, bail 0..1, down 0..1 (flat on the floor), slide -1 0 1, vy, air
    pose(s, dt) {
      ph += dt; const bail = s.bail || 0, flatOut = s.down || 0, st = ap('st', s.stand || 0, 7, dt), pu = s.push > 0 ? ap('pu', 1, 9, dt) : ap('pu', 0, 7, dt), u0 = s.push || 0, dig = pu * Math.sin(clamp(u0 / 0.42, 0, 1) * Math.PI);
      const cr = clamp(give('cr', s.crouch, 17, 0.5, dt), 0, 1.12), tuck = give('tk', s.tuck || 0, 19, 0.62, dt), yaw = ap('yaw', -1.22 + pu * 0.85 + st * 0.5, 9, dt), lean = ap('lean', s.lean || 0, 8, dt), wob = ap('wob', s.wob || 0, 14, dt), nose = ap('nose', s.nose || 0, 26, dt), arms = ap('arms', s.arms || 0, 8, dt), twist = ap('tw', s.twist || 0, 9, dt), sl = ap('sl', s.slide || 0, 10, dt), vy = ap('vy', clamp((s.vy || 0) / 6, -1, 1), 10, dt), air = ap('air', s.air ? 1 : 0, 12, dt), gb = ap('gb', s.grab ? 1 : 0, 15, dt);
      const f = s.flip, fu = f ? f.u : 1, open = f ? Math.sin(Math.min(1, fu * 1.18) * Math.PI) : 0, up = tuck * 0.2 + gb * 0.06; // the board comes up under the body
      deck.position.set(f ? f.big * open * 0.1 : 0, 0.1 + up + (f ? open * (f.big ? 0.5 : -0.05) : 0), 0); deck.rotation.set(nose + (f ? f.rx : 0), f ? f.ry : 0, f ? f.rz : 0, 'YXZ');
      tilt.rotation.z = lean + wob * 0.34;
      const hy = 1.05 - cr * 0.47 - dig * 0.09 - st * 0.02 + up * 0.35;
      u.hips.position.set(-wob * 0.1 - lean * 0.16 + st * 0.07 + pu * 0.04, hy, ap('hz', nose * -0.3 - pu * 0.05 + sl * 0.02, 10, dt) + Math.sin(ph * 2.1) * 0.006);
      e.set(ap('hx', 0.08 + cr * 0.2 + sl * 0.1, 10, dt) * (1 - st), yaw + twist * 0.25, wob * -0.2 + dig * 0.06, 'YXZ'); u.hips.quaternion.setFromEuler(e);
      const breath = Math.sin(ph * 1.9) * 0.014; e.set(ap('sx', -0.26 - cr * 0.62 - gb * 0.42 - pu * 0.16 + st * 0.2, 11, dt) - dig * 0.12 + breath, ap('sy', 0.35 - st * 0.2, 8, dt) + twist * 0.6 + (s.turn || 0) * 0.16, ap('sz', wob * -0.5 - vy * 0.05, 10, dt)); u.spine.quaternion.setFromEuler(e); u.head.rotation.set(0.22 + cr * 0.42 + gb * 0.25 - pu * 0.05, clamp(-yaw * 0.62 + twist * 0.5 + (s.look || 0), -1.1, 1.1), 0);
      const foot = (side, z, k) => {
        const back = k === 1, spread = f && !f.big ? open : 0; // in a flip both feet get out of the way: the front one kicks off the edge, the back one lifts
        v.set(k * 0.02 + (back ? 0.05 : -0.15) * spread * Math.sign(f ? f.rz || f.ry || 1 : 1), 0.128 + ank + up - Math.sin(nose) * z + (f ? open * (f.big ? 0.12 : back ? 0.13 : 0.17) : 0), z * (1 + spread * 0.24));
        let yw = yaw * 0.95, pt = 0; if (back && pu > 0.02) { // the foot that pushes: down in front, back along the ground, up and round again
          const g = u0 < 0.42, q = g ? u0 / 0.42 : (u0 - 0.42) / 0.58, zz = g ? -0.3 + q * 0.86 : 0.56 - ss(0, 1, q) * 0.86, y = g ? ank : ank + Math.sin(q * Math.PI) * 0.2 + 0.02; v.x += (0.2 - v.x) * pu; v.y += (y - v.y) * pu; v.z += (zz - v.z) * pu; yw = yaw * 0.4; pt = pu * (g ? ss(0.6, 1, q) * 0.5 : (1 - q) * 0.6);
        }
        if (back && st > 0.02) { v.x += (0.27 - v.x) * st; v.y += (ank - v.y) * st; v.z += (0.1 - v.z) * st; }
        if (bail) { const kick = (1 - flatOut) * 0.22; v.set(k * (0.15 + Math.sin(ph * 7 + k) * kick * 0.6), ank + 0.06 + (1 - flatOut) * (0.2 + Math.cos(ph * 8.5 + k * 1.4) * 0.16) + flatOut * (back ? 0.2 : 0), flatOut * (back ? -0.16 : 0) + 0.26 * k * (1 - flatOut)); }
        step(u.P, side, v, yw, bail ? 0.5 : pt, 0.5);
      };
      foot('R', 0.23, 1); foot('L', -0.23, -1);
      // hands: the front one leads, the back one answers
      const sway = Math.sin(ph * 2.6) * 0.05, free = (arm, k) => {
        const lead = k < 0, out = (0.22 + arms * 0.98) * (1 - st * 0.75) + wob * k * 0.6 + (lead ? 0.12 : -0.08) * arms + air * vy * 0.34 + Math.abs(twist) * -0.3 + sway * (0.4 + arms) + cr * 0.12, wave = bail * (1 - flatOut);
        let fw = 0.2 + (lead ? 0.24 : -0.2) * arms + twist * k * -0.5 - cr * 0.12; if (pu > 0.02) fw += Math.cos(u0 * TAU) * k * -0.75 * pu; if (wave) fw += Math.sin(ph * 11 + k) * 0.7 * wave;
        e.set(fw, 0, (out + wave * (0.9 + Math.sin(ph * 9 + k * 2) * 0.5) + flatOut * bail * 0.55) * k); arm.j.quaternion.slerp(sq.setFromEuler(e), 1 - Math.exp(-(bail ? 30 : 16) * dt)); arm.k.rotation.x = damp(arm.k.rotation.x, 0.34 + (1 - arms) * 0.3 + pu * 0.35 + cr * 0.2 - st * 0.3, 12, dt); arm.k.rotation.y = arm.k.rotation.z = 0;
      };
      free(armR, 1); free(armL, -1);
      const hand = (n, p) => { v.set(p[0], 0, p[2]).applyQuaternion(deck.quaternion).add(deck.position); v.y += 0.05; grab(u.P, n, v, flat, pole.set(n === 'R' ? 0.7 : -0.7, 0.2, 0.6), gb); };
      if (u.P.handR) { const g0 = s.grab ? s.grab[0] : ''; u.P.handR.userData.pose = g0 === 'R' || g0 === 'B' ? 'fist' : 'open'; u.P.handL.userData.pose = g0 === 'L' || g0 === 'B' ? 'fist' : 'open'; }
      if (s.grab) { const [h, a, b] = s.grab; if (h === 'R' || h === 'B') hand('R', hold[a]); if (h === 'L' || h === 'B') hand('L', hold[b || a]); }
    },
  };
}
