// ============================================================================
//  The flat's old toys (2026-12-26, the owner's story brief: "Cut physics/toy items (frisbee, soccer ball, kite) stay inside the apartment as
//  lived-in set-dressing Miko can sniff or nudge at home before leaving and after returning"). The ball rolls off whatever nose or paw meets
//  it, off walls and furniture; the frisbee slides and spins on the boards. (2026-12-26, the owner: "remove the kite")
//  They stay where she leaves them while the game is open. World frame; core.js solidAt / groundAt know the flat's walls and furniture.
// ============================================================================
import { THREE, S, solidAt, groundAt, damp, clamp } from './core.js';
import { APT } from './world.js';
import { dog } from './actors.js';
import { FURN } from './homefurn.js';
import { addInteraction, goTo } from './flatact.js';
import { recPlay } from './audio.js';
import { pulse, meshFor } from './tools/held.js';

const AT = { ball: [4.35, 6.35], fris: [4.62, 9.15] };
const RB = 0.11, _w = new THREE.Vector3(), _ax = new THREE.Vector3(), T = { ready: false, ball: null, fris: null, last: 0 };
const world = (u, y, v) => APT.group.localToWorld(new THREE.Vector3(u, APT.fy + y, v)), local = p => { _w.copy(p); APT.group.worldToLocal(_w); return _w; };
const shade = r => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.26, depthWrite: false })); m.userData.noFig = true; return m; };
function build() { const B = window.__mikoBall; if (T.ready || !APT.group || !FURN.built || !B || !B.mesh) return; T.ready = true; const G = T.g = new THREE.Group(); G.name = 'flattoys'; APT.group.parent.add(G);
  const src = B.mesh(), b = T.ball = { m: new THREE.Mesh(src.geometry, src.material), p: world(AT.ball[0], RB, AT.ball[1]), v: new THREE.Vector3(), sh: shade(RB) }; b.m.userData.noFig = true; b.home = b.p.clone(); G.add(b.m, b.sh);
  const h = meshFor('frisbee'), f = T.fris = { m: new THREE.Mesh(h.geometry, h.material), p: world(AT.fris[0], 0.012, AT.fris[1]), v: new THREE.Vector3(), spin: 0.6, w: 0 }; f.m.userData.noFig = true; f.home = f.p.clone(); G.add(f.m);
  for (const m of [b.m, f.m]) m.castShadow = false; }
const snd = (n, vol, rate = 1) => recPlay(n, { vol, rate, vary: 0.06 });
/* a thing on the floor: walls and furniture turn it back, soft where it is slow. e: how much comes back */
function slide(o, r, e, dt, y) { const v = o.v, nx = o.p.x + v.x * dt, nz = o.p.z + v.z * dt; let hit = 0;
  if (solidAt(nx, o.p.z, o.p.y + y, r)) { hit = Math.max(hit, Math.abs(v.x)); v.x *= -e; } else o.p.x = nx; if (solidAt(o.p.x, nz, o.p.y + y, r)) { hit = Math.max(hit, Math.abs(v.z)); v.z *= -e; } else o.p.z = nz; return hit; }
/* her paws and chest against it */
function push(o, reach, k) { const dx = o.p.x - dog.pos.x, dz = o.p.z - dog.pos.z, d = Math.hypot(dx, dz); if (d > reach || Math.abs(o.p.y - dog.pos.y) > 0.4 || !(dog.speed > 0.12)) return 0; const ux = dx / (d || 1), uz = dz / (d || 1), sp = Math.max(dog.speed, 0.4) * k;
  if (!solidAt(dog.pos.x + ux * reach, dog.pos.z + uz * reach, o.p.y + 0.05, 0.06)) { o.p.x = dog.pos.x + ux * reach; o.p.z = dog.pos.z + uz * reach; } o.v.x = ux * sp + Math.sin(dog.yaw) * sp * 0.4; o.v.z = uz * sp + Math.cos(dog.yaw) * sp * 0.4; return sp; }
export function updateToys(dt) { if (!S.indoor) return; if (!T.ready) { build(); if (!T.ready) return; } dt = Math.min(dt, 0.05); T.last += dt; const b = T.ball, f = T.fris;
  { const out = window.__mikoBall && window.__mikoBall.out; b.m.visible = b.sh.visible = !out;/* (a quest or a test has it out: only one ball) */
    b.v.y -= 9.8 * dt; const hit = slide(b, RB * 0.8, 0.5, dt, RB); if (hit > 0.7 && T.last > 0.2) { snd('bounce', Math.min(0.09, hit * 0.035), 1.05); T.last = 0; }
    b.p.y += b.v.y * dt; const g = groundAt(b.p.x, b.p.z, b.p.y + 0.12, RB * 0.4); if (b.p.y <= g + RB) { b.p.y = g + RB; if (b.v.y < -1.1) snd('bounce', Math.min(0.12, -b.v.y * 0.03)); b.v.y = b.v.y < -0.7 ? -b.v.y * 0.55 : 0; const q = Math.exp(-dt * 0.95); b.v.x *= q; b.v.z *= q; }
    if (push(b, 0.31, 1.35) > 1.4 && T.last > 0.3) { snd('bounce', 0.05, 1.15); T.last = 0; }
    const sp = Math.hypot(b.v.x, b.v.z); if (sp < 0.03) b.v.x = b.v.z = 0; else b.m.rotateOnWorldAxis(_ax.set(b.v.z, 0, -b.v.x).normalize(), sp * dt / RB); if (b.p.y < APT.group.position.y + APT.fy - 0.5) { b.p.copy(b.home); b.v.set(0, 0, 0); }
    b.m.position.copy(b.p); b.sh.position.set(b.p.x, g + 0.006, b.p.z); b.sh.scale.setScalar(clamp(1 - (b.p.y - RB - g) * 1.4, 0.3, 1)); }
  { const hit = slide(f, 0.11, 0.35, dt, 0.03); if (hit > 0.5) snd('tock', 0.05); if (push(f, 0.24, 1.0) > 0.5 && Math.abs(f.w) < 1) f.w = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3); const q = Math.exp(-dt * 3.2); f.v.x *= q; f.v.z *= q; f.w *= Math.exp(-dt * 1.9); f.spin += f.w * dt;
    f.p.y = groundAt(f.p.x, f.p.z, f.p.y + 0.12, 0.04) + 0.012; f.m.position.copy(f.p); f.m.rotation.set(0, f.spin, 0); }
 }
/* X: a nose under it, on purpose */
const nose = (o, sp, up) => { const a = dog.yaw; o.v.set(Math.sin(a) * sp, up, Math.cos(a) * sp); };
const near = o => L => { if (!T.ready || L.y > 0.35) return null; const p = local(T[o].p); return Math.hypot(L.u - p.x, L.v - p.z); }, spot = (o, y) => () => { const p = local(T[o].p); return [p.x, y, p.z]; };
const face = o => { const p = local(T[o].p); goTo(null, [p.x, p.z]); };
addInteraction({ k: 'toyball', label: 'X nudge the ball', r: 0.75, size: 0.26, hi: false, p: spot('ball', RB), near: near('ball'), use: () => { face('ball'); pulse('ball', 0.4); setTimeout(() => { nose(T.ball, 2.5, 0.7); snd('bounce', 0.09, 1.1); }, 230); dog.happyT = Math.max(dog.happyT || 0, 1.6); } });
addInteraction({ k: 'toyfris', label: 'X flip the frisbee', r: 0.65, size: 0.3, hi: false, p: spot('fris', 0.03), near: near('fris'), use: () => { face('fris'); pulse('ball', 0.4); setTimeout(() => { nose(T.fris, 1.7, 0); T.fris.w = 13; snd('tock', 0.07); }, 230); dog.happyT = Math.max(dog.happyT || 0, 1.2); } });
try { window.__toys = T; T.AT = AT; } catch (e) {}/* (for tests) */
