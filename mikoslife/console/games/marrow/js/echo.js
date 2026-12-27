// MARROW SPRING: the echo. Where you were a moment ago, set hard for nine seconds.
// Rising or standing: it becomes a step at the height your echo has right now. Falling fast: it gets under you and catches you.
import { ECHO_DELAY } from './player.js';

export const falling = (p) => p.state === 'air' && p.vy > 820;
export function plantEcho(W, p, now) {
  if (falling(p)) {
    let dy = Math.min(300, Math.max(130, p.vy * 0.2)); // just ahead of the feet, unless there is ground sooner
    const x = p.tipX + p.vx * (dy / p.vy);
    for (let k = 30; k < dy + 40; k += 14) if (W.contact(x, p.tipY + k, 8, null, true)) return null;
    const c = W.addCrystal(x, p.tipY + dy, { x, y: p.tipY + dy - 72, th: 0, len: 72 }, now, 84); c.save = true; c.life = c.maxLife = 3.5; return c;
  }
  const g = p.ghostAt(ECHO_DELAY, {}); if (!g) return null;
  return W.addCrystal(g.tx, g.ty + 56, g, now);
}
