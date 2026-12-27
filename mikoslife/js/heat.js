/* BORROWED HEAT (2026-12-25, the owner's story brief: "warm bakeries, carnival generators, sun-baked stone, and stray-dog huddles offer brief
   comfort surges against the river wind").
   No meter and no words: Miko stands still by something warm for a moment, a soft amber comes in at the edges of the picture, the wind lets go, a long
   breath out; and the legs stay warm half a minute, so the next zoomie opens sooner (zoomie.js reads HEAT.legs).
   Warm: a bakery's or a grill's front and the fair's food stalls at any hour; an old stone front looking south or west from three in the afternoon
   to nine, dry and out of the snow (the stone has had the sun). HEAT.add(x, z, r): any other warm thing. S.noHeat: off. */
import { S, VIBE } from './core.js';
import * as A from './actors.js';
import { AU, sfx } from './audio.js';
import { ROOMS } from './rooms.js';
import { CARNI } from './carnival.js';
import { TOD } from './daytime.js';
export const HEAT = { k: 0, still: 0, legs: 0, src: '', sighT: 0, more: [], add: (x, z, r = 2.4) => HEAT.more.push([x, z, r]) };
const C = 8, key = (x, z) => Math.floor(x / C) * 65536 + Math.floor(z / C);
let G = null, n0 = 0, t = 0, near = '', el = null, op = -1;
function grid() { if (G && ROOMS.F.length === n0) return; n0 = ROOMS.F.length; G = new Map(); for (const f of ROOMS.F) { const oven = f.trade === 'bakery' || f.trade === 'grill'; if (!oven && !(f.old === 1 && (f.nz > 0.45 || f.nx < -0.45))) continue; const k = key(f.x, f.z), L = G.get(k); if (L) L.push(f); else G.set(k, [f]); } }
function find(p, winter) {
  for (const h of HEAT.more) if (Math.hypot(p.x - h[0], p.z - h[1]) < h[2]) return 'near';
  if (CARNI.k > 0) for (const s of CARNI.stalls || []) if (s.kind === 'food' && Math.hypot(p.x - s.x, p.z - s.z) < 3.8) return 'stall';
  if (!ROOMS.F.length) return ''; grid();
  const sun = TOD.h > 15 && TOD.h < 21 && !winter && !((S.rainAmt || 0) > 0.05); let stone = '';
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of G.get(key(p.x + i * C, p.z + j * C)) || []) {
    const dx = p.x - f.x, dz = p.z - f.z, o = dx * f.nx + dz * f.nz, u = Math.abs(dx * f.nz - dz * f.nx); if (o < -0.2 || u > f.w / 2 + 0.8 || Math.abs((f.y || 0) - p.y) > 2.5) continue;
    if (f.trade === 'bakery' || f.trade === 'grill') { if (o < 2.4) return f.trade; } else if (sun && o < 1.5) stone = 'stone'; }
  return stone;
}
const winter = () => S.weather === 'snow' || VIBE.wx === 'snow' || VIBE.wx === 'winter';
export function heatTick(dt, started) {
  const d = A.dog; if (!d || !(dt > 0)) return; const on = started && !S.noHeat && !S.indoor && !S.fly && !S.cine && !d.ride;
  HEAT.still = on && (d.speed || 0) < 0.4 ? HEAT.still + dt : 0;
  if ((t -= dt) < 0) { t = 0.3; near = on && HEAT.still > 0 ? find(d.pos, winter()) : ''; }
  const want = near && HEAT.still > 0.8 ? 1 : 0; HEAT.k += (want - HEAT.k) * (1 - Math.exp(-(want ? 1.1 : 0.9) * dt)); if (HEAT.k < 0.003) HEAT.k = 0; if (want) HEAT.src = near;
  HEAT.sighT -= dt; if (want && HEAT.k > 0.6 && HEAT.sighT < 0) { HEAT.sighT = 60; sfx('sigh', d.pos.x, d.pos.z); }
  HEAT.legs = HEAT.k > 0.6 ? 30 : Math.max(0, HEAT.legs - dt); AU.heat = HEAT.k;
  const o = Math.round(HEAT.k * 50) / 50; if (o === op) return; op = o;
  if (!el) { if (!o) return; el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at 50% 62%,rgba(255,170,90,0) 38%,rgba(255,150,64,.17) 74%,rgba(240,112,36,.36) 100%)'; document.body.appendChild(el); }
  el.style.opacity = o; el.style.display = o ? '' : 'none';
}
try { window.__heat = HEAT; } catch (e) {}
