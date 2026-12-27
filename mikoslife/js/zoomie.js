/* THE ZOOMIE AND THE TROT (2026-12-25, the owner's story brief: "joyful greyhound zoomie bursts on long cobblestone straightaways (wind rises, music
   thins to percussion, camera hugs low), balanced by cozy trots inside crowded festival spaces").
   Nothing to press: a gallop held on a straight for a second or so opens up by itself, and a turn, a stop or a crowd lets it go.
     S.zoomK  0..1, read by main.js's follow camera (lower, nearer, a wider lens)
     S.cozyK  0..1, a trot among a crowd: the camera a little closer
     AU.zoom  0..1, the wind bed (audio.js)
   The radio keeps its own song: only what lies under the hats and the snare is let go (dreamsound.js radioThin). Reduce motion: the sound only.
   S.noZoomie: off. */
import { S } from './core.js';
import * as A from './actors.js';
import { AU } from './audio.js';
import { radioThin } from './dreamsound.js';
import { CARNI } from './carnival.js';
import { FEST } from './festival.js';
import { SHOWN } from './people.js';
import { HEAT } from './heat.js';
export const ZM = { k: 0, run: 0, yaw: null, turn: 0, cozy: 0, n: 0, t: 0 };
/* a crowd: the fair, the festival's field, or eight people within eight metres (counted three times a second) */
function crowded(p, dt) {
  if ((ZM.t -= dt) > 0) return ZM.n; ZM.t = 0.33;
  let n = 0; for (const q of SHOWN) { const dx = q.px - p.x, dz = q.pz - p.z; if (dx * dx + dz * dz < 64) n++; }
  return ZM.n = CARNI.k > 0.4 || Math.hypot(p.x - FEST.O[0], p.z - FEST.O[1]) < 40 || n >= 8;
}
const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
export function zoomieTick(dt, started, calm) {
  const d = A.dog; if (!d || !(dt > 0)) return;
  const out = started && !S.noZoomie && !S.indoor && !S.fly && !S.cine && !S.paused && !d.ride, sp = d.speed || 0, thick = crowded(d.pos, dt);
  if (ZM.yaw === null) ZM.yaw = d.yaw;
  const dy = Math.atan2(Math.sin(d.yaw - ZM.yaw), Math.cos(d.yaw - ZM.yaw)); ZM.yaw = d.yaw;
  ZM.turn = ease(ZM.turn, Math.min(6, Math.abs(dy) / dt), 4, dt);/* (radians a second, eased: a nudge round a lamp post doesn't end it) */
  ZM.run = out && sp > 7 && ZM.turn < 1.4 && !thick ? Math.min(4, ZM.run + dt * (HEAT.legs > 0 ? 1.8 : 1))/* (warm legs open up sooner: heat.js) */ : Math.max(0, ZM.run - dt * 4);
  const w = Math.max(0, Math.min(1, (ZM.run - 1.1) / 1.4));
  ZM.k = ease(ZM.k, w, w > ZM.k ? 1.8 : 2.6, dt); if (ZM.k < 0.002) ZM.k = 0;
  ZM.cozy = ease(ZM.cozy, out && thick && sp > 1 && sp < 7 ? 1 : 0, 1.2, dt); if (ZM.cozy < 0.002) ZM.cozy = 0;
  S.zoomK = calm ? 0 : ZM.k; S.cozyK = calm ? 0 : ZM.cozy; AU.zoom = ZM.k;
  radioThin(ZM.k);
}
try { window.__zoomie = ZM; } catch (e) {}
