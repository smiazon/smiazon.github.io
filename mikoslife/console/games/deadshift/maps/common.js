// DEAD SHIFT — what the newer maps all need: doors that lift, ways in, and a steady hand of chance.
import * as THREE from 'three';
import { shade } from '../kit.js';
import { C } from '../pieces.js';

export const rng = (s) => (a = 0, c = 1) => a + (s = (s * 16807) % 2147483647) / 2147483647 * (c - a);
export const hole = (c) => [c - 1.05, c + 1.05, 0.7, 2.5];
export const gate = (c, w = 4, h = 3.3, y = 0) => [c - w / 2, c + w / 2, y, y + h];
/** a plank door with a bar across it, or a gate of bars. roll(id, cost, zones, axis, x, z, width, colour, { y, h, bars }) */
export function doorMaker(F, K, after) {
  return (id, cost, zs, axis, x, z, w, c, { h = 3.4, y = 0, bars = false, ...extra } = {}) => {
    const X = axis === 'x', at = (o, d = 0) => (X ? [o, d] : [d, o]), box = X ? [x - w / 2, z - 0.35, x + w / 2, z + 0.35] : [x - 0.35, z - w / 2, x + 0.35, z + w / 2]; K.layer('all');
    const G = K.part((p) => { const n = bars ? Math.round(w / 0.24) : 6; for (let i = 0; i < n; i++) { const [a, b] = at(-w / 2 + (i + 0.5) * w / n), q = shade(c, 0.85 + (i * 7 % 4) * 0.1); if (bars) { p.pipe('metal', [[a, 0, b], [a, h, b]], 0.035, q, 6); p.add('metal', new THREE.ConeGeometry(0.06, 0.2, 6), { p: [a, h * 0.62 + (i % 2) * 0.12, b], c: C.brass }); } else p.box('crates', a, h / 2, b, X ? w / n - 0.02 : 0.16, h, X ? 0.16 : w / n - 0.02, q); }
      for (const q of bars ? [0.3, h * 0.5, h - 0.2] : [0.5, h - 0.6]) p.box('metal', 0, q, 0, X ? w : 0.2, 0.12, X ? 0.2 : w, C.iron); if (!bars) p.box('oak', 0, h / 2, 0, X ? w * 1.02 : 0.22, 0.2, X ? 0.22 : w * 1.02, C.dark, [X ? 0 : 0.6, 0, X ? 0.6 : 0]);
      for (const s of [-1, 1]) p.add('metal', new THREE.TorusGeometry(0.2, 0.035, 6, 14), { p: X ? [0.1, 1.25, s * 0.16] : [s * 0.16, 1.25, 0.1], r: [0, X ? 0 : Math.PI / 2, 0], c: C.brass }); }, x, y, z);
    after(); F.door(id, cost, zs, x, z, [[...box, y - 0.5, y + h + 0.2]], G, { how: 'lift', hx: X ? w / 2 - 0.8 : 0, hz: X ? 0 : w / 2 - 0.8, h, y, verb: 'Open the way to', ...extra });
  };
}
/** a dark hole in a wall with its cover hanging off. list of [x, z, facing] */
export function vents(F, K, list, y, zone, name = 'grille') { for (const [x, z, f, h = y + 2.4] of list) { const d = F.constructor.face(f), a = Math.atan2(d.x, d.z); F.way('hole', x, z, f, { my: h, y, zone: zone(x, z) }); K.quad('lam', x + d.x * 0.03, h + 0.5, z + d.z * 0.03, 1.5, 1.3, 0x06060a, [0, a, 0]); K.pic(name, x + d.x * 0.5 + d.z * 0.75, h - 0.1, z + d.z * 0.5 + d.x * 0.75, 1.4, 1.1, a + 0.9, { rx: 0.3 }); } }
/** a small canvas to paint on */
export function painted(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
