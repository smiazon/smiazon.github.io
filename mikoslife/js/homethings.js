// ============================================================================
//  Miko's own things, each with its place in the flat (2026-12-26, the owner's story brief: "as for the other items we can place them around the
//  house to use ... recorder or synth we can use"). What Miko has earned and isn't carrying in a pocket waits where it lives: the recorder on the
//  record shelf, the synth on the black desk, the telescope and the lantern on the balcony table, the skateboard against the wall by the front door.
//  X there plays it, looks through it, lights it; the board goes into a pocket. In a pocket, it's gone from its place.
// ============================================================================
import { THREE, S } from './core.js';
import { APT } from './world.js';
import { addInteraction, goTo } from './flatact.js';
import { INV, has, isActive, useItem, equip } from './inventory.js';
import { meshFor } from './tools/held.js';

const H = Math.PI / 2;
/* p: u, y, v; r: how it lies; st: where Miko stands for it; say: the prompt */
const T = [
  { id: 'recorder', p: [5.42, 0.997, 9.6], r: [0.02, 0.18, H], st: [4.92, 9.22], say: 'play the recorder', size: 0.28 },
  { id: 'synth', p: [7.74, 0.768, 8.62], r: [-H, 0, H], st: [8.2, 8.62], say: 'play the synth', size: 0.22 },
  { id: 'telescope', p: [1.52, 0.75, 9.29], r: [0, 0.12, 0], st: [1.55, 9.62], say: 'look through the telescope', size: 0.26 },
  { id: 'lantern', p: [1.86, 0.862, 8.74], r: [0, 0.5, 0], s: 1.25, st: [2.1, 9.45], say: 'light the lantern', size: 0.24 },
  { id: 'skateboard', p: [3.95, 0.288, 0.31], r: [-(H + 0.2), 0, 0], st: [3.95, 0.72], say: 'take the skateboard', size: 0.6, take: true }];/* (the camera stays round Miko's neck, instantcam.js; Mark's desk bare, as the owner had it) */
const home = d => has(d.id) && !INV.slot.includes(d.id) && !isActive(d.id);
let made = false; function build() { made = true; const g = new THREE.Group(); g.name = 'homethings'; APT.group.add(g);
  for (const d of T) { const src = meshFor(d.id); if (!src) { made = false; continue; } d.m = src.isMesh ? new THREE.Mesh(src.geometry, src.material) : src.clone();
    d.m.traverse(o => { o.userData.noFig = true; }); d.m.visible = true; const b = new THREE.Group(); b.add(d.m); d.m.position.set(0, 0, 0); d.m.rotation.set(...d.r); d.m.scale.setScalar(d.s || 1); b.position.set(d.p[0], APT.fy + d.p[1], d.p[2]); g.add(b); d.g = b; } if (!made) APT.group.remove(g); }
export function updateThings() { if (!S.indoor) return; if (!made) { if (!APT.group || !T.some(home)) return; build(); if (!made) return; } for (const d of T) { const o = d.g || d.m; if (o) o.visible = home(d); } }
for (const d of T) addInteraction({ k: 'home_' + d.id, label: 'X ' + d.say, r: 0.85, p: d.p, size: d.size, hi: false, ok: L => L.y < 0.35 && home(d), near: L => Math.hypot(L.u - d.st[0], L.v - d.st[1]),
  use: () => { goTo(d.st, [d.p[0], d.p[2]]); if (d.take) equip(d.id, INV.slot[1] && !INV.slot[0] ? 0 : 1); else setTimeout(() => useItem(d.id), 380); } });
try { window.__homethings = T; } catch (e) {}/* (for tests) */
