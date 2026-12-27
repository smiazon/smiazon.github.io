// ============================================================================
//  Cruise ship funnel smoke: puffs rising from the exhausts, lit warm from below.
// ============================================================================
import { THREE, glowTex, PSys } from './core.js';
import { WATER } from './world.js';
import { TOD } from './daytime.js';

let built = false, smoke = null, T = 0;
const ships = [];
const V3 = THREE.Vector3;
function build() {
  built = true;
  smoke = new PSys(900, glowTex, true, 2);/* a faint plume lit from below (the old normal-blended puffs drew as a black disc in the night sky) */
  for (const F of WATER.shipFX || []) {
    const { g } = F;
    g.updateMatrixWorld(true);
    ships.push({ F, fun: new V3(...F.funnel).applyMatrix4(g.matrixWorld), parts: [] });
  }
}
const _c = new THREE.Color();
export function updateShipFX(dt) {
  if (!built) { if (!(WATER.shipFX || []).length) return; build(); }
  T += dt; smoke.begin();
  for (const S of ships) { if (S.F.cab) S.F.cab.emissiveIntensity = 0.06 + 0.95 * Math.min(1, TOD.lampK || 0);/* (cabins lit by night, plain glass by day) */
    // funnel smoke: puffs rise, swell and drift downwind, lit warm from below near the top
    if (S.parts.length < 160 && Math.random() < dt * 22) S.parts.push({ x: S.fun.x + (Math.random() - 0.5) * 3, y: S.fun.y, z: S.fun.z + (Math.random() - 0.5) * 3, vx: 2.5 + Math.random() * 1.5, vy: 5 + Math.random() * 2, vz: 1 + Math.random(), a: 0, s: 5 + Math.random() * 3 });
    for (let i = S.parts.length - 1; i >= 0; i--) { const q = S.parts[i]; q.a += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy *= 1 - dt * 0.25; q.s += dt * 2.0;
      if (q.a > 14) { S.parts.splice(i, 1); continue; }
      const life = q.a / 14, alpha = Math.min(1, q.a * 2) * Math.pow(1 - life, 2) * 0.24, warm = Math.max(0, 1 - q.a * 0.6);/* thin night smoke: it used to swell to an 80 m dark disc hanging in the sky */
      smoke.push(q.x, q.y, q.z, q.s, 0.1 + warm * 0.35, 0.09 + warm * 0.18, 0.1 + warm * 0.04, alpha * 0.6); }
  }
  smoke.end();
}
