// ============================================================================
//  The flat's front door (2026-12-05, the owner: "i want an actual door to be there. and when i walk towards the exit, it actually opens.
//  easily"). A real door in the front doorway (u 2.4-3.35 on the entry wall, the dark landing beyond): its casing and linings, and the
//  leaf, deep green as the doorway always was, two raised panels a side, a brass lever both sides and a spy hole. It swings out onto the
//  landing (away from her, never into her path) as she walks at it, a soft spring of half a second; it waits open while she's near and
//  closes behind her once she's gone (in from the street: it's open as she comes in, and shuts after her). While the opening still holds
//  her in (onboard.js: the glasses, the radio) it stays shut. main.js lets her out once she's in its frame. Two draws, built once.
// ============================================================================
import { THREE, S } from './core.js';
import { APT } from './world.js';
import { dog } from './actors.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const U0 = 2.4, U1 = 3.35, W = U1 - U0, HD = 2.08, OPEN = 1.72;/* (the opening, the leaf's height, how far it swings: ~99°) */
const DR = { built: false, piv: null, a: 0, v: 0, ind: true };
const _c = new THREE.Color();
function part(L, w, h, d, x, y, z, col) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); _c.set(col); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); L.push(g); }
function cyl(L, r, h, x, y, z, col, axis) { const g = new THREE.CylinderGeometry(r, r, h, 10); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); g.deleteAttribute('uv'); _c.set(col); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); L.push(g); }
const merged = L => { for (const g of L) if (g.attributes.uv) g.deleteAttribute('uv'); const g = mergeGeometries(L); L.forEach(x => x.dispose()); return g; };

export function buildDoor() {
  if (DR.built || !APT.group) return; DR.built = true;
  const FY = APT.fy || 0, mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 }), TRIM = 0xe8e2d8, GREEN = 0x1f4a3a, GREEN2 = 0x163a2d, BRASS = 0xc8a040;
  // the frame: linings round the opening through the wall's thickness (v 0-0.25), a casing on the room side, a brass sill
  const F = [];
  for (const u of [U0 + 0.01, U1 - 0.01]) part(F, 0.02, 2.1, 0.25, u, 1.05, 0.125, TRIM);
  part(F, W, 0.02, 0.25, (U0 + U1) / 2, 2.09, 0.125, TRIM);
  for (const u of [U0 - 0.035, U1 + 0.035]) part(F, 0.07, 2.16, 0.02, u, 1.08, 0.26, TRIM);
  part(F, W + 0.14, 0.07, 0.02, (U0 + U1) / 2, 2.135, 0.26, TRIM);
  part(F, W - 0.02, 0.012, 0.22, (U0 + U1) / 2, 0.006, 0.12, 0xa8843c);
  part(F, 0.015, HD, 0.02, U1 - 0.02, HD / 2, 0.056, TRIM);/* (the stop the leaf closes against) */
  const fm = new THREE.Mesh(merged(F), mat); fm.position.y = FY; fm.name = 'flatdoorframe'; APT.group.add(fm);
  // the leaf, hinged at the doorway's left post on the landing side, its face along +x from the hinge, 4.4 cm thick
  const L = [], T = 0.044, lw = W - 0.035;
  part(L, lw, HD, T, lw / 2, HD / 2, T / 2, GREEN);
  for (const z of [-0.004, T + 0.004]) for (const [y, h] of [[0.52, 0.72], [1.47, 0.86]]) part(L, lw - 0.24, h, 0.008, lw / 2, y, z, GREEN2);/* the panels, both faces */
  for (const z of [-0.03, T + 0.03]) { cyl(L, 0.011, 0.05, lw - 0.075, 1.0, z > 0 ? T + 0.015 : -0.015, BRASS, 'z'); part(L, 0.12, 0.018, 0.018, lw - 0.115, 1.0, z, BRASS); part(L, 0.035, 0.16, 0.008, lw - 0.075, 0.98, z > 0 ? T + 0.004 : -0.004, BRASS); }/* the levers and their plates */
  cyl(L, 0.008, T + 0.012, lw / 2, 1.52, T / 2, 0x101010, 'z');/* the spy hole */
  for (const y of [0.25, 1.05, 1.85]) cyl(L, 0.008, 0.07, 0.004, y, T / 2, BRASS);/* the hinges */
  const leaf = new THREE.Mesh(merged(L), mat); leaf.name = 'flatdoorleaf';
  const piv = new THREE.Group(); piv.position.set(U0 + 0.02, FY, 0.0); piv.add(leaf); APT.group.add(piv); DR.piv = piv;
  S.flatDoor = true;
}
/* every frame (onboard.js updateIntro): open while she walks at it or stands in it, unless held; a spring to its angle */
export function updateDoor(dt, held) {
  if (!DR.built) { if (APT.group && APT.toLocal) buildDoor(); else return; }
  const ind = !!S.indoor;
  if (ind && !DR.ind) { DR.a = OPEN; DR.v = 0; }/* (in from the street: she came through it, it's open behind her) */
  DR.ind = ind; if (!ind) return;
  const d = dog;
  const [lu, lv] = APT.toLocal(d.pos.x, d.pos.z), cu = Math.max(U0 + 0.15, Math.min(U1 - 0.15, lu)), dist = Math.hypot(lu - cu, lv - 0.1);
  const f = APT.toLocal(d.pos.x + Math.sin(d.yaw), d.pos.z + Math.cos(d.yaw)), hu = f[0] - lu, hv = f[1] - lv, at = (hu * (cu - lu) + hv * (0.1 - lv)) / Math.max(0.05, dist);
  const want = S.doorWant !== undefined ?/* (story.js's ending opens and shuts it: S.doorWant) */ (S.doorWant ? OPEN : 0) : !held && (dist < 0.45 || (dist < 1.0 + Math.min(0.25, d.speed * 0.06) && at > 0.45 && d.speed > 0.15)) ? OPEN : 0;/* (2026-12-12, the owner: it opened when she was still far-ish: ~60% of the old 1.7 m, a touch more at a run so she never meets it shut) */
  const k = want ? 38 : 22;/* (swung open briskly, closed a little gentler) */
  DR.v += (k * (want - DR.a) - 2 * Math.sqrt(k) * 0.95 * DR.v) * Math.min(dt, 0.05); DR.a += DR.v * Math.min(dt, 0.05);
  if (DR.a < 0) { DR.a = 0; DR.v = Math.max(0, DR.v) * -0.2; }/* (shut: against its stop, a small settle) */
  DR.piv.rotation.y = DR.a;
}
export const doorAngle = () => DR.a;
window.__mikoDoor = DR;
