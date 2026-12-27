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
  const [armR, armL] = u.arms, c = {}, ap = (k, v, sp, dt) => (c[k] = c[k] === undefined ? v : damp(c[k], v, sp, dt)); let ph = 0;
  const hold = { nose: [0, 0, -0.42], tail: [0, 0, 0.42], toe: [-0.13, 0, 0.05], heel: [0.13, 0, 0.05], noseR: [0.1, 0, -0.34], tailR: [0.1, 0, 0.34] };
  const v = new V3(), hq = new THREE.Quaternion(), sq = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    root, tilt, deck, body,
    // s: crouch 0..1, air, lean, push 0..1 (phase), wob (balance -1..1), arms 0..1, nose (manual pitch), grab, flip {rx, ry, rz, lift}, bail 0..1, fakie, look
    pose(s, dt) {
      const bail = s.bail || 0, cr = ap('cr', s.crouch, 13, dt), hy = 1.03 - cr * 0.46 - (s.push > 0 ? 0.06 : 0), yaw = ap('yaw', (s.push > 0 ? -0.35 : -1.22) * (s.fakie ? -1 : 1), 9, dt), lean = ap('lean', s.lean || 0, 8, dt), wob = ap('wob', s.wob || 0, 14, dt), nose = ap('nose', s.nose || 0, 12, dt), arms = ap('arms', s.arms || 0, 9, dt);
      const f = s.flip; deck.position.set(0, 0.1 + (f ? f.lift : 0), 0); deck.rotation.set(nose + (f ? f.rx : 0), f ? f.ry : 0, f ? f.rz : 0, 'YXZ');
      tilt.rotation.z = lean + wob * 0.34;
      u.hips.position.set(-wob * 0.1, hy, ap('hz', nose * -0.35 + (s.grab ? 0.02 : 0), 10, dt)); e.set(ap('hx', 0.08 + cr * 0.2, 10, dt), yaw, wob * -0.2, 'YXZ'); u.hips.quaternion.setFromEuler(e); hq.copy(u.hips.quaternion).invert();
      e.set(ap('sx', -0.28 - cr * 0.72 - (s.grab ? 0.35 : 0), 10, dt), ap('sy', 0.35 * (s.fakie ? -1 : 1), 8, dt), ap('sz', wob * -0.5, 10, dt)); u.spine.quaternion.setFromEuler(e); u.head.rotation.set(0.25 + cr * 0.5, -yaw * 0.62 + (s.look || 0), 0);
      // feet: on the deck, unless one is pushing or the board is spinning under them
      ph += dt * 7.4; const foot = (side, z, k) => {
        v.set(k * 0.02, 0.128 + ank + deck.position.y - 0.1 - (f ? f.lift * 0.72 : 0) - Math.sin(nose) * z + (f ? 0.1 + Math.abs(f.lift) * 0.5 : 0), z);
        if (s.push > 0 && k === (s.fakie ? -1 : 1)) { const a = s.push * TAU; v.set(0.2 * k, 0.1 + Math.max(0, -Math.sin(a)) * 0.24, 0.02 + Math.cos(a) * 0.42); }
        if (bail) v.set(k * (0.2 + Math.sin(ph + k) * 0.16), 0.32 + Math.cos(ph * 1.2 + k) * 0.2, 0.3 * k + Math.sin(ph) * 0.2);
        step(u.P, side, v, s.push > 0 && k === (s.fakie ? -1 : 1) ? yaw * 0.4 : yaw * 0.95, bail ? 0.5 : 0, 0.5);
      };
      const sd = s.fakie ? -1 : 1; foot('R', 0.23 * sd, 1); foot('L', -0.23 * sd, -1);
      // hands
      sq.copy(u.spine.quaternion).invert(); const swing = Math.sin(ph * 0.5) * 0.05 + (s.air ? Math.sin(ph * 1.3) * 0.08 : 0);
      const free = (arm, k) => { const up = 0.35 + arms * 1.0 + wob * k * 0.55 + (bail ? 1 + Math.sin(ph * 1.7 + k) * 0.7 : 0) + swing; e.set(0.25 + (s.push > 0 ? Math.sin(s.push * TAU) * k * 0.7 : 0), 0, up * k); arm.j.quaternion.setFromEuler(e); arm.k.rotation.set(0.5 + arms * 0.1, 0, 0); };
      const hand = (n, p) => { v.set(p[0], p[1] + deck.position.y + 0.09, p[2]); grab(u.P, n, v, flat, pole.set(n === 'R' ? 0.7 : -0.7, 0.2, 0.6)); };
      free(armR, 1); free(armL, -1); if (s.grab) { const [h, a, b] = s.grab; if (h === 'R' || h === 'B') hand('R', hold[a]); if (h === 'L' || h === 'B') hand('L', hold[b || a]); }
    },
  };
}
