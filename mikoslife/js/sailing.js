// ============================================================================
//  Boats under way on the St. Lawrence: yachts and sailboats (sails up) cruising
//  slow loops in the open river off the Old Port — navigation lights, a masthead
//  light, lit cabins, a foaming wake and bow wave, gentle pitch and roll.
// ============================================================================
import { THREE, scene, glowTex, PI, TAU, PSys } from './core.js';
import { maskAt, M, waterYAt, WATER_Y } from './world.js';
import { boatKits, loadKenneyBoats, kenneyFor, windowLit } from './boats.js';

const V3 = THREE.Vector3;
let boats = null, T = 0;
const wakeTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 900; i++) { const v = Math.random(); const y = Math.random() * 256; const spread = 6 + y / 256 * 26; x.fillStyle = `rgba(255,255,255,${(1 - y / 256) * 0.5 * v})`; x.fillRect(32 + (Math.random() - 0.5) * spread * 2, y, 2, 3); }
  return new THREE.CanvasTexture(c); })();
/* the boats' lights (red, green, white, masthead, the soft glow round each): points in one set, one draw for the whole fleet (a sprite each was 35 draws in any view of the river) */
const navP = new PSys(64, glowTex, true), _w = new V3();
const spr = (c, s, o = 1) => ({ p: new V3(), c: new THREE.Color(c), s, o });

// a loop that stays on the water (≥ 14 m from any quay), close to the Old Port piers
function findLoop() {
  for (let tries = 0; tries < 400; tries++) {
    // close in along the Old Port piers: loops in the basins' mouths and just off the pier heads
    const cx = 560 + Math.random() * 520, cz = -1050 + Math.random() * 1150, a = 45 + Math.random() * 90, b = 25 + Math.random() * 55, rot = Math.random() * PI;
    let ok = true;
    for (let i = 0; i < 40 && ok; i++) { const t = i / 40 * TAU, ex = Math.cos(t) * a, ez = Math.sin(t) * b; const x = cx + ex * Math.cos(rot) - ez * Math.sin(rot), z = cz + ex * Math.sin(rot) + ez * Math.cos(rot);
      if (waterYAt(x, z) !== WATER_Y) { ok = false; break; }
      for (const [dx, dz] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]]) if (maskAt(x + dx, z + dz) !== M.WATER) { ok = false; break; } }
    if (ok) return { cx, cz, a, b, rot };
  }
  return null;
}
function sails(kit, L) {
  // mainsail + genoa as thin double-sided triangles (local frame: bow +Z, mast at the kit's mast position)
  const mh = (kit.mast || 13) * 0.95, g = new THREE.BufferGeometry();
  const mz = 0.8; // mast a little forward of midships
  const v = [0, 1.6, mz, 0, mh, mz, 0, 1.9, mz - L * 0.42,   0, 1.4, mz + 0.3, 0, mh * 0.9, mz + 0.2, 0, 1.0, L * 0.47];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xf2eee4, emissive: 0x2a2a30, side: THREE.DoubleSide }));
  return m;
}
function makeBoat(kind) {
  const K = boatKits()[kind], len = kind === 'run' ? 8 : kind.startsWith('sail') ? 12 : 14 + Math.random() * 6, s = len / K.L;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(K.body, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x15171c })));
  g.add(new THREE.Mesh(K.glow, new THREE.MeshBasicMaterial({ vertexColors: true })));
  const sail = kind.startsWith('sail');
  if (sail) { const sm = sails(K, K.L); g.add(sm); g.userData.sail = sm; }
  // navigation lights: red port, green starboard, white stern; masthead / steaming light
  const half = K.L * 0.17;
  const r = spr(0xff2a20, 1.1); r.p.set(half, 1.6, K.L * 0.32);
  const gr = spr(0x30ff60, 1.1); gr.p.set(-half, 1.6, K.L * 0.32);
  const w = spr(0xffffff, 1.0); w.p.set(0, 1.5, -K.L * 0.48);
  const top = spr(0xfff4e0, 1.4); top.p.set(0, sail ? (K.mast || 13) : 4.2, sail ? 0.8 : 1);
  const glow = spr(0xffd8a0, K.L * 0.9, 0.18); glow.p.set(0, 2.5, 0); const lights = [r, gr, w, top, glow];
  g.scale.setScalar(s); scene.add(g);
  // the real Kenney boat replaces the built hull, glow and sails (lights and wake stay)
  loadKenneyBoats().then(KB => { if (!KB) return; const n = kenneyFor(kind, Math.random() * 1000, Math.random() * 1000, KB); if (!n) return; const k = KB[n];
    for (const c of g.children) if (c.isMesh) c.visible = false;
    const m = new THREE.Mesh(k.geo, k.mat); m.scale.setScalar(len / k.L / s); g.add(m);
    if (k.glow) { const w = new THREE.Mesh(k.glow, windowLit()); w.scale.copy(m.scale); g.add(w); } });
  // wake (world space, follows behind) + bow wave
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.7, len * 4), new THREE.MeshBasicMaterial({ map: wakeTex, transparent: true, depthWrite: false, opacity: 0.75 }));
  wake.rotation.x = -PI / 2; scene.add(wake);
  return { g, wake, len, kind, sail, lights, s, loop: null, t: Math.random() * TAU, dir: Math.random() < 0.5 ? 1 : -1, speed: sail ? 3 + Math.random() * 1.5 : kind === 'run' ? 9 + Math.random() * 3 : 5 + Math.random() * 3, ph: Math.random() * 10 };
}
export function updateSailing(dt) {
  if (!boats) {
    boats = [];
    for (const kind of ['yacht', 'sail', 'yacht2', 'sail2', 'run', 'sail', 'yacht']) { const loop = findLoop(); if (!loop) continue; const b = makeBoat(kind); b.loop = loop; boats.push(b); }
    console.info('[sailing] boats under way:', boats.length);
  }
  T += dt; navP.begin();
  for (const b of boats) {
    const { cx, cz, a, b: bb, rot } = b.loop;
    const circ = TAU * Math.sqrt((a * a + bb * bb) / 2);
    b.t += b.dir * b.speed * dt / circ * TAU;
    const P = t => { const ex = Math.cos(t) * a, ez = Math.sin(t) * bb; return [cx + ex * Math.cos(rot) - ez * Math.sin(rot), cz + ex * Math.sin(rot) + ez * Math.cos(rot)]; };
    const [x, z] = P(b.t), [x2, z2] = P(b.t + b.dir * 0.01);
    const hd = Math.atan2(x2 - x, z2 - z), y = WATER_Y + 0.05 + Math.sin(T * 1.3 + b.ph) * 0.12;
    b.g.position.set(x, y, z);
    // heel: sailboats lean away from the turn, powerboats pitch bow-up with speed
    const turn = b.dir * (b.sail ? 0.14 : 0.05);
    b.g.rotation.set((b.sail ? 0 : -0.04) + Math.sin(T * 1.1 + b.ph) * 0.025, hd, turn + Math.sin(T * 0.9 + b.ph) * 0.03, 'YXZ');
    b.wake.position.set(x - Math.sin(hd) * b.len * 2.2, WATER_Y + 0.08, z - Math.cos(hd) * b.len * 2.2); b.wake.rotation.set(-PI / 2, 0, hd + PI);
    b.wake.material.opacity = Math.min(0.85, b.speed / 10 + 0.25);
    b.g.updateMatrixWorld(); for (const L of b.lights) { _w.copy(L.p).applyMatrix4(b.g.matrixWorld); navP.push(_w.x, _w.y, _w.z, L.s * b.s, L.c.r, L.c.g, L.c.b, L.o); }
  }
  navP.end();
}
export const sailingBoats = () => boats;
