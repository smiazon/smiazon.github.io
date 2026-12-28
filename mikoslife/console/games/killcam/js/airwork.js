// What your body does before the shot. In the air, one key turns you over: forward, back, or round to either side.
// Shots wait for the end of the turn, so a flip never sends one into the sky. Land too soon and it is a flop.
import * as THREE from 'three';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), bump = (t, a, b) => Math.sin(clamp((t - a) / (b - a)) * Math.PI);
export const FLIPS = {
  front: { name: 'Front flip', v: 200, d: 0.62, axis: 'x', way: -1 }, back: { name: 'Back flip', v: 220, d: 0.66, axis: 'x', way: 1 },
  left: { name: 'Barrel roll', v: 160, d: 0.52, axis: 'z', way: 1 }, right: { name: 'Barrel roll', v: 160, d: 0.52, axis: 'z', way: -1 },
};
const TIMES = ['', '', 'Double ', 'Triple ', 'Four ', 'Five '];
/** what the board calls the flips of one jump, and what they are worth */
export function flipName(l) { const n = l.map((k) => FLIPS[k].name), same = n.every((x) => x === n[0]); if (!same) return 'Flip mix'; const s = (TIMES[Math.min(5, n.length)] || '') + n[0].toLowerCase(); return s[0].toUpperCase() + s.slice(1) + (n.length > 3 ? 's' : ''); }
export const flipPoints = (l) => l.reduce((s, k, i) => s + FLIPS[k].v * (1 + i * 0.5), 0);
const wind = (t) => { const e = t * t * (3 - 2 * t); return e - 0.035 * bump(t, 0, 0.24) + 0.02 * bump(t, 0.84, 1); }; // a small breath back, over, a hair past, still

export function start(p, kind) { p.bf = { kind, t: 0, d: FLIPS[kind].d }; p.bfOut = null; if (p.vel.y < 5) p.vel.y = Math.min(5, p.vel.y + 1.4); }
export const clear = (p) => { p.bf = null; p.bfOut = null; p.flips = []; };
/** how long until your feet touch something, near enough */
export const airLeft = (p, floor) => { const h = Math.max(0, p.pos.y - floor), g = 27; return (p.vel.y + Math.sqrt(Math.max(0, p.vel.y * p.vel.y + 2 * g * h))) / g; };
/** true on the frame a flip is done */
export function step(p, dt, hurry) {
  if (p.bfOut && (p.bfOut.t += dt) >= p.bfOut.d) p.bfOut = null;
  const b = p.bf; if (!b) return false; b.t += (dt / b.d) * (hurry ? 1.5 : 1); if (b.t < 1) return false;
  p.flips.push(b.kind); p.bf = null; return true;
}
/** feet down. 'flop' when you were still upside down */
export function land(p) { const b = p.bf; if (!b) { p.flips = []; return ''; } const k = FLIPS[b.kind], a = wind(b.t); p.bf = null; p.flips = []; p.bfOut = { axis: k.axis, a: (a > 0.5 ? a - 1 : a) * TAU * k.way, t: 0, d: 0.24 }; return b.t < 0.72 ? 'flop' : 'late'; }
/** [axis, how far round] or null */
export function turn(p) { if (p.bf) { const k = FLIPS[p.bf.kind]; return [k.axis, wind(p.bf.t) * TAU * k.way]; } if (p.bfOut) { const u = 1 - p.bfOut.t / p.bfOut.d; return [p.bfOut.axis, p.bfOut.a * u * u]; } return null; }
/** how the gun hangs back in a flip: tips, turns, rolls */
export const tug = (p) => { const b = p.bf; if (!b) return [0, 0, 0]; const k = FLIPS[b.kind], a = (bump(b.t, 0, 0.6) - 0.7 * bump(b.t, 0.55, 1)) * k.way; return k.axis === 'x' ? [-0.34 * a, 0, 0.12 * a] : [0, 0, -0.5 * a]; };
/** the same as one number, for the recording: round the side axis as it is, rolls from 10 up */
export const code = (p) => { const q = turn(p); if (!q) return 0; return q[0] === 'x' ? q[1] : (q[1] < 0 ? -10 : 10) + q[1]; };
const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
export function turnView(cam, p, on) { const q = turn(p); if (!q) return; const a = on ? q[1] : Math.sin(q[1]) * 0.05; if (q[0] === 'x') cam.rotateX(a); else cam.rotateZ(a); if (on) { _v.set(0, 0.26, 0).applyAxisAngle(_v.clone().set(q[0] === 'x' ? 1 : 0, 0, q[0] === 'z' ? 1 : 0), q[1]); _v.y -= 0.26; _v.applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw); cam.position.add(_v); } } // the head goes round the chest, not round itself
/** a figure seen from outside, turned round its middle */
export function tumble(o, c, c2, k) { if (!c) return; const z = Math.abs(c) > 8, near = c2 && z === Math.abs(c2) > 8 && Math.sign(c) === Math.sign(c2), v = near ? c + (c2 - c) * k : c, a = z ? v - Math.sign(c) * 10 : v; _q.setFromAxisAngle(_v.set(z ? 0 : 1, 0, z ? 1 : 0), a); o.quaternion.multiply(_q); o.position.y += 0.98; o.position.sub(_v.set(0, 0.98, 0).applyQuaternion(o.quaternion)); }
