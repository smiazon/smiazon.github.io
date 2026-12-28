// What the hands do, in the words of the match: a direction on the grass and a few actions. Turned with the camera, so up is always away.
import { Input, PAD } from '../core/input.js';
const K = { pass: ['KeyJ', 'Mouse0'], shoot: ['KeyK', 'Mouse2'], lob: ['KeyI'], through: ['KeyL'], switch: ['KeyE', 'Tab'], fin: ['KeyQ'], chip: ['KeyR'], mod: ['Space', 'AltLeft'], sprint: ['ShiftLeft', 'ShiftRight'] };
const P = { pass: PAD.A, shoot: PAD.B, lob: PAD.X, through: PAD.Y, switch: PAD.LB, fin: PAD.RB, chip: PAD.LS, mod: PAD.LT, sprint: PAD.RT };
const out = { x: 0, z: 0, sx: 0, sz: 0, sprint: false, mod: false, fin: false, chip: false, bot: null, hit(k) { if (this.bot) return !!this.bot.hits?.[k]; return K[k].some((c) => Input.hit(c)) || Input.padHit(P[k]); }, down(k) { if (this.bot) return !!this.bot.held?.[k]; return K[k].some((c) => Input.down(c)) || Input.pad(P[k]); } };
/** fx, fz: which way the camera looks along the grass */
export function read(fx = 0, fz = -1) {
  const d = (c) => (Input.down(c) ? 1 : 0), a = Input.axes(), dz = (v) => (Math.abs(v) < 0.18 ? 0 : v); let x = d('KeyD') - d('KeyA') + (Input.pad(PAD.RIGHT) ? 1 : 0) - (Input.pad(PAD.LEFT) ? 1 : 0), y = d('KeyS') - d('KeyW') + (Input.pad(PAD.DOWN) ? 1 : 0) - (Input.pad(PAD.UP) ? 1 : 0); let l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (!l) { x = dz(a[0]); y = dz(a[1]); }
  let sx = d('ArrowRight') - d('ArrowLeft'), sy = d('ArrowDown') - d('ArrowUp'); l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; } if (!l) { sx = dz(a[2]); sy = dz(a[3]); }
  if (out.bot) { out.x = out.bot.x || 0; out.z = out.bot.z || 0; out.sx = out.bot.sx || 0; out.sz = out.bot.sz || 0; for (const k of ['sprint', 'mod', 'fin', 'chip']) out[k] = !!out.bot.held?.[k]; return out; }
  out.x = -fz * x - fx * y; out.z = fx * x - fz * y; out.sx = -fz * sx - fx * sy; out.sz = fx * sx - fz * sy; for (const k of ['sprint', 'mod', 'fin', 'chip']) out[k] = out.down(k); return out;
}
export const controls = out;
/** what to print on a key cap */
export const CAP = (k) => (Input.device === 'pad' ? { pass: 'A', shoot: 'B', lob: 'X', through: 'Y', switch: 'LB', fin: 'RB', chip: 'LS', mod: 'LT', sprint: 'RT', move: 'L', skill: 'R', ok: 'A', back: 'B', start: 'START', next: 'RB', prev: 'LB', x: 'X', y: 'Y' } : { pass: 'J', shoot: 'K', lob: 'I', through: 'L', switch: 'E', fin: 'Q', chip: 'R', mod: 'SPACE', sprint: 'SHIFT', move: 'WASD', skill: 'ARROWS', ok: 'ENTER', back: 'ESC', start: 'ESC', next: 'E', prev: 'Q', x: 'X', y: 'F' })[k] || k;
