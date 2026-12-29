// ============================================================================
//  The quests' small activities (2026-12-13, the owner: "make the quest lines have activities ... be creative like helping connect
//  cables back stage ... but make it obvious what to do"). Each is a quest step {t:'play', kind, ...} that quests.js hands here.
//  One line of goal and a count in the tracker (top left), the next thing on the mini map as the objective, a key cap on the thing
//  itself when a key is wanted. Forgiving: a miss is only "almost", nothing fails. One to two minutes each.
//  Kinds
//   carry  {items:[[dx,dz]..], to:[dx,dz], place?:[[dx,dz]..], look, target, goal}  walk into a thing to pick it up, walk it to the ring
//   cables {n, to:[dx,dz], goal}  coloured plugs on the ground, a row of sockets: each plug to the socket of its colour
//   beat   {n, tempo (s), look:'drum'|'star'|'note', goal}  a ring closes on a dot: X as it lands
//   swing  {n, look:'goal'|'stack'|'gust', at:[dx,dz], goal}  an arrow swings over a bar: X while it is in the light
//   scent  {to:[dx,dz], goal}  little warm puffs along the way: walk through them
//   seek   {who, spots:[[dx,dz]..], n, goal}  a friend hides in a bush, the one that rustles: walk up to it
//   photo  {things:[{look, p:[dx,dz], name}], goal}  the thing in the frame, close enough: X (or the polaroid)
//   visit  {spots:[[dx,dz]..], look:'lantern', goal}  go to each and X
//   bark   {goal}  bark (Z)
//   tow    {to:[dx,dz], goal}  the friend runs for once, pulled by the kite: keep up
//   callback {at:[x,z] world, r, goal, label}  far across town one of the town's own dogs (fauna.js): bark, it barks back, trots off, gone
//   reveal {p:[dx,dz], look:'branch', word, goal, label, after}  a thing that scratches and sways: walk up to it and X
//  Every [dx,dz] is from the quest's own start (q.start), moved onto open ground if it falls on a wall.
// ============================================================================
import { boxOf } from './boxof.js';
import { S, THREE, scene, camera, clamp, damp, SPH, BOX, CYL, CONE, world as coreWorld, solidAt, addLight } from './core.js';
import { heightAt, maskAt, M } from './world.js';
import { dog, events, people, say as bubble } from './actors.js';
import { FAUNA } from './fauna.js';/* (2026-12-14, the owner: Pique's last note: one of the town's own dogs) */
import { sfx } from './audio.js';
import { capOf } from './controls.js';
import { Body } from './people.js';

/* (2026-12-28) a shot is kept clear: townspeople who would stand between the camera and who it looks at (or right on them) stay out of the picture till
   the shot is over. A shot calls clearView every frame, so nothing has to be switched off again. One of the quest's own people: body.qown = true */
const VW = { n: 0, t: -1e9, id: 0, ax: 0, az: 0, ux: 0, uz: 1, D: 1, w: 1, deep: 1.7, soft: false, bx: 0, bz: 0 };
/* soft: only while they are in the way, for her own walks (quests.js until) */
export function clearView(c, x, z, w = 1, deep = 3.5, soft = false) { VW.soft = soft; const t = performance.now(), px = c.position.x, pz = c.position.z; if (t - VW.t > 350 || Math.hypot(px - VW.ax, pz - VW.az) > 2.5) VW.id++; VW.t = t; VW.ax = px; VW.az = pz; const dx = x - px, dz = z - pz, D = Math.hypot(dx, dz) || 1; VW.D = D; VW.ux = dx / D; VW.uz = dz / D; VW.w = w; VW.deep = deep; VW.bx = x; VW.bz = z; if (t > VW.n && !soft) { VW.n = t + 400; for (const p of people) if (p.bd && p.bd.qhid === VW.id && p.road && !p.opts.idle && !p.opts.lead) away(p); } }
/* who is out of the picture walks on somewhere else in town, so nobody's shadow or shoulder stays behind (the walkers' own way of starting afresh) */
const away = p => { try { p.respawn(); } catch (e) {} };
/* a place she must reach is not walled in by a knot of strangers: those behind the camera's back move on. Cheap, twice a second */
let stT = 0; export function clearStage(x, z, r = 4.5) { const t = performance.now(); if (t < stT) return; stT = t + 500; const e = camera.matrixWorldInverse.elements; for (const p of people) { if (!p.road || !p.opts || p.opts.idle || p.opts.lead || !p.pos || Math.hypot(p.pos.x - x, p.pos.z - z) > r) continue; const cx = e[0] * p.pos.x + e[4] * (p.pos.y + 1) + e[8] * p.pos.z + e[12], cz = -(e[2] * p.pos.x + e[6] * (p.pos.y + 1) + e[10] * p.pos.z + e[14]); if (cz < 0.6 || Math.abs(cx) > cz * 1.7) away(p); } }
const inView = (x, z, g = 0) => { const dx = x - VW.ax, dz = z - VW.az, d = dx * VW.ux + dz * VW.uz; if (d < -0.8 || d > VW.D + VW.deep) return Math.hypot(x - VW.bx, z - VW.bz) < VW.w * 0.8; return Math.abs(dx * VW.uz - dz * VW.ux) < 0.6 + g + (VW.w + 0.4) * Math.max(0, d) / VW.D; };
/* who is about: the townspeople drawn just now, wherever they come from (society.js, npclife.js, actors.js). Asked for by a game that needs a passer-by */
const SEEN = { t: -1e9, m: new Set() };
export function passers() { const t = performance.now(); if (t - SEEN.t > 600) SEEN.m.clear(); SEEN.t = t; for (const b of SEEN.m) if (t - b.qt > 400) SEEN.m.delete(b); return SEEN.m; }
if (!Body.prototype.qshow) { const sh = Body.prototype.qshow = Body.prototype.show; Body.prototype.show = function (x, y, z, yaw, cd, pitch, roll) { if (performance.now() - SEEN.t < 500) { this.qx = x; this.qy = y; this.qz = z; this.qyaw = yaw; this.qt = performance.now(); SEEN.m.add(this); } const was = this.qhid === VW.id; if (!this.qown && performance.now() - VW.t < 350 && (was ? !VW.soft || inView(x, z, 0.7) : inView(x, z))) { this.qhid = VW.id; return sh.call(this, x, y - 150, z, yaw, cd, pitch, roll); }/* (far under the street and not gone: who carries something for them still finds a hand) */ if (was) this.qhid = 0; return sh.call(this, x, y, z, yaw, cd, pitch, roll); }; }

const kUse = () => 'KeyX';/* (2026-12-28: controls.js hands every key and pad button on as the action's own code: with Use on another key, the missions did not hear it) */
const lUse = () => { try { return capOf('use'); } catch (e) { return 'X'; } };
const lBark = () => { try { return capOf('bark'); } catch (e) { return 'Z'; } };

// ---------------------------------------------------------------- open ground
export const open = (x, z) => { const m = maskAt(x, z); return m !== M.BLD && m !== M.WATER && m !== M.TRENCH && coreWorld.walkable(x, z) && !solidAt(x, z, heightAt(x, z) + 0.35, 0.2); };/* (2026-12-28: nor inside a tent, a fence, a monitor) */
export function snap(x, z, R = 12) { if (open(x, z)) return [x, z]; for (let r = 0.6; r <= R; r += 0.6) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a / 16 * 6.283) * r, pz = z + Math.sin(a / 16 * 6.283) * r; if (open(px, pz)) return [px, pz]; } return [x, z]; }

// ---------------------------------------------------------------- props (a handful of shapes each, gone when the activity ends)
const MC = new Map(); const lam = c => { if (!MC.has(c)) MC.set(c, new THREE.MeshLambertMaterial({ color: c })); return MC.get(c); };
const BC = new Map(); const bas = (c, o = 1) => { const k = c + ':' + o; if (!BC.has(k)) BC.set(k, new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 })); return BC.get(k); };
function ratBody(d) { P(d, SPH, 0x6f655e, 0, 0.12, 0, 0.13, 0.11, 0.2); P(d, SPH, 0x7d736b, 0, 0.17, 0.2, 0.085, 0.08, 0.1); P(d, SPH, 0xc98078, 0, 0.155, 0.3, 0.018, 0.018, 0.018); for (const e of [-1, 1]) { P(d, SPH, 0xb07a72, e * 0.065, 0.25, 0.17, 0.035, 0.04, 0.014); P(d, BOX, 0x1d1a18, e * 0.036, 0.185, 0.277, 0.026, 0.007, 0.006); P(d, BOX, 0xe8e2da, e * 0.07, 0.15, 0.29, 0.07, 0.003, 0.003, 0, 0, e * 0.15); } }
function P(g, geo, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, typeof m === 'number' ? lam(m) : m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); g.add(o); return o; }
const RING = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), BEAM = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0);
const TOR = new THREE.TorusGeometry(1, 0.28, 6, 14).rotateX(Math.PI / 2), WEDGE = new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, 0, Math.PI / 3);
const LOOK = {
  balloon(g, c = 0xe8423a) { P(g, SPH, bas(c), 0, 1.25, 0, 0.26, 0.32, 0.26); P(g, CYL, 0xf3ead8, 0, 0.75, 0, 0.006, 0.7, 0.006); g.userData.float = 1; },
  pole(g) { P(g, CYL, 0xf3ead8, 0, 1.2, 0, 0.05, 2.4, 0.05); P(g, SPH, bas(0xffc23a), 0, 2.45, 0, 0.12, 0.12, 0.12); for (let i = 0; i < 6; i++) P(g, CONE, [0xe8423a, 0x3aa0e8, 0xffc23a][i % 3], Math.cos(i) * 0.5, 1.9 - i * 0.12, Math.sin(i) * 0.5, 0.08, 0.16, 0.02, Math.PI, i, 0); },
  post(g) { P(g, CYL, 0xf3f0ea, 0, 0.6, 0, 0.06, 1.2, 0.06); P(g, CYL, 0xd8423a, 0, 0.9, 0, 0.065, 0.14, 0.065); P(g, CYL, 0xd8423a, 0, 0.5, 0, 0.065, 0.14, 0.065); },
  crate(g) { P(g, BOX, 0x9a6a3c, 0, 0.3, 0, 0.6, 0.6, 0.6); P(g, BOX, 0x7a5030, 0, 0.3, 0.301, 0.6, 0.08, 0.01); },
  slice(g) { P(g, WEDGE, 0xe2b26a, 0, 0.1, 0, 0.3, 0.1, 0.3); P(g, WEDGE, 0xb8343a, 0, 0.16, 0, 0.27, 0.03, 0.27); },
  pie(g) { P(g, BOX, 0x8a6a4a, 0, 0.42, 0, 0.9, 0.84, 0.6); P(g, CYL, 0xe2b26a, 0, 0.9, 0, 0.36, 0.1, 0.36); P(g, CYL, 0xb8343a, 0, 0.96, 0, 0.3, 0.02, 0.3); },
  box(g) { P(g, BOX, 0xc49a62, 0, 0.3, 0, 0.9, 0.6, 0.7); for (const s of [-1, 1]) { const h = P(g, SPH, 0x8a8a90, s * 0.2, 0.66, 0.1, 0.13, 0.12, 0.12); P(g, SPH, 0x2a2626, s * 0.2, 0.68, 0.2, 0.1, 0.03, 0.04); P(g, CONE, 0x8a8a90, s * 0.2 - 0.08, 0.8, 0.06, 0.04, 0.08, 0.03); P(g, CONE, 0x8a8a90, s * 0.2 + 0.08, 0.8, 0.06, 0.04, 0.08, 0.03); h.userData.bob = s; } },
  stick(g) { P(g, CYL, 0xb08a5a, 0, 0.08, 0, 0.025, 1.1, 0.025, 0, 0, Math.PI / 2); },
  paper(g) { P(g, BOX, 0xe8423a, 0, 0.06, 0, 0.7, 0.02, 0.5, 0, 0.4, 0); },
  string(g) { P(g, CYL, 0xf3ead8, 0, 0.1, 0, 0.12, 0.16, 0.12); },
  flower(g) { P(g, CYL, 0x4f8a3a, 0, 0.3, 0, 0.02, 0.6, 0.02); for (let i = 0; i < 5; i++) P(g, SPH, 0xf08ab4, Math.cos(i * 1.256) * 0.09, 0.62, Math.sin(i * 1.256) * 0.09, 0.07, 0.03, 0.07); P(g, SPH, bas(0xffd23a), 0, 0.63, 0, 0.05, 0.04, 0.05); },
  cat(g) { P(g, SPH, 0xe08a3a, 0, 0.18, 0, 0.32, 0.18, 0.24); const h = P(g, SPH, 0xe08a3a, 0.24, 0.24, 0.08, 0.13, 0.12, 0.12); for (const s of [-1, 1]) P(g, CONE, 0xe08a3a, 0.26, 0.37, 0.08 + s * 0.07, 0.04, 0.08, 0.03); P(g, TOR, 0xe08a3a, -0.05, 0.08, 0, 0.3, 0.3, 0.3); h.userData.breath = 1; },
  nest(g) { P(g, TOR, 0x7a5a3a, 0, 0.12, 0, 0.36, 0.4, 0.36); P(g, SPH, 0xf6f2e8, 0, 0.18, 0, 0.12, 0.15, 0.12); },
  lantern(g) { P(g, CYL, 0x3a3430, 0, 0.5, 0, 0.03, 1.0, 0.03); P(g, CYL, 0x3a3430, 0, 1.02, 0, 0.12, 0.04, 0.12); g.userData.glow = P(g, SPH, bas(0xffcf6a), 0, 1.18, 0, 0.12, 0.15, 0.12); P(g, CONE, 0x3a3430, 0, 1.38, 0, 0.14, 0.12, 0.14); },
  bush(g) { P(g, SPH, 0x3f7a3c, 0, 0.45, 0, 0.6, 0.5, 0.6); P(g, SPH, 0x4a8a44, 0.35, 0.35, 0.2, 0.42, 0.38, 0.42); P(g, SPH, 0x36703a, -0.3, 0.38, -0.15, 0.45, 0.4, 0.45); },
  ball(g) { P(g, SPH, 0xf6f2ea, 0, 0.16, 0, 0.16, 0.16, 0.16); P(g, SPH, 0x1f1d1a, 0, 0.2, 0.12, 0.06, 0.06, 0.05); },
  kite(g) { const d = new THREE.Group(); g.add(d); P(d, BOX, 0xe8423a, 0, 0, 0, 0.7, 0.7, 0.02, 0, 0, Math.PI / 4); P(d, BOX, 0xffc23a, 0, 0, 0.012, 0.5, 0.02, 0.01); P(d, BOX, 0xffc23a, 0, 0, 0.012, 0.02, 0.98, 0.01); g.userData.kite = d; },
  socket(g, c) { P(g, BOX, 0x5a5a60, 0, 0.4, 0, 0.7, 0.8, 0.45); P(g, BOX, c, 0, 0.82, 0, 0.74, 0.06, 0.49); g.userData.light = P(g, SPH, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5 }), 0, 1.0, 0, 0.22, 0.22, 0.22); g.userData.light.material.userData.own = true; P(g, CYL, 0x0e0e10, 0, 0.5, 0.23, 0.1, 0.02, 0.1, Math.PI / 2); },
  plug(g, c) { P(g, BOX, c, 0, 0.18, 0, 0.32, 0.32, 0.46); P(g, BOX, 0xc0c0c4, 0, 0.18, 0.28, 0.07, 0.07, 0.14); P(g, SPH, bas(c), 0, 0.42, 0, 0.1, 0.1, 0.1); },
  none() {},
  /* the monster in Sol's wall: an old rat in a stone hollow, one half of a blue blanket over him, the other half laid flat for somebody */
  /* the old rat under his blanket, the other half of it kept free. The blue at the edge is what Miko adds. rat2 is Marguerite, straight from work: a baker's cap, flour */
  rat(g) { const d = new THREE.Group(); d.position.set(-0.2, 0, 0.1); g.add(d); ratBody(d); P(d, SPH, 0x7d3a24, 0, 0.13, -0.07, 0.17, 0.135, 0.21);
    P(g, BOX, 0x7d3a24, 0.3, 0.02, 0.05, 0.5, 0.03, 0.46); for (let i = 0; i < 4; i++) P(g, BOX, 0xc9a870, 0.3, 0.038, -0.11 + i * 0.11, 0.5, 0.004, 0.018); P(g, SPH, 0xd8d0bd, 0.3, 0.06, -0.16, 0.13, 0.045, 0.08); P(g, SPH, 0xd8d0bd, -0.2, 0.05, -0.2, 0.13, 0.045, 0.07);
    const m = new THREE.Group(); m.visible = false; g.add(m); g.userData.more = m; P(m, BOX, 0x1d4590, 0.02, 0.024, 0.35, 1.06, 0.034, 0.16); P(m, BOX, 0xe9dcc0, 0.02, 0.043, 0.35, 1.06, 0.004, 0.03); },
  rat2(g) { const d = new THREE.Group(); g.add(d); ratBody(d); P(d, SPH, 0xd9d2c4, 0, 0.1, 0.06, 0.12, 0.085, 0.15); P(d, CYL, 0xf0ebdf, 0, 0.27, 0.17, 0.05, 0.05, 0.05); P(d, SPH, 0xf0ebdf, 0, 0.315, 0.165, 0.075, 0.045, 0.07); },
  branch(g) { P(g, CYL, 0x5a4030, 0, 1.1, 0, 0.09, 2.2, 0.09); const a = new THREE.Group(); a.position.set(0, 2.0, 0); g.add(a); P(a, CYL, 0x5a4030, 0.7, 0, 0, 0.04, 1.5, 0.04, 0, 0, Math.PI / 2 - 0.25); P(a, CYL, 0x5a4030, 1.2, 0.2, 0.1, 0.02, 0.6, 0.02, 0.3, 0, 0.6);
    for (let i = 0; i < 6; i++) P(a, SPH, [0x3f7a3c, 0x4a8a44, 0x36703a][i % 3], 0.4 + i * 0.22, 0.12 + Math.sin(i * 2.1) * 0.12, Math.cos(i * 1.7) * 0.15, 0.2, 0.15, 0.2); P(g, SPH, 0x3f7a3c, 0, 2.25, 0, 0.5, 0.4, 0.5); g.userData.arm = a; },
  /* Colette's nest up on the roof: twigs, a grey chick with his eyes shut, three photos stood up in front of him */
  nest(g) { for (let i = 0; i < 46; i++) { const a = i * 2.399, r = 0.2 + (i % 4) * 0.022, c = P(g, CYL, [0x7a5c3e, 0x8f6f4c, 0x6a4e35, 0xa08660][i % 4], Math.cos(a) * r, 0.03 + (i % 5) * 0.026, Math.sin(a) * r, 0.007, 0.2 + (i % 3) * 0.05, 0.007); c.rotation.set(Math.PI / 2 - 0.12 + (i % 3) * 0.1, 0, a + 0.35, 'XYZ'); c.quaternion.setFromEuler(new THREE.Euler(0, -a + 0.3 * ((i % 3) - 1), Math.PI / 2 - 0.15 * ((i % 4) - 1))); c.rotateY(1.57); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(a) + 0.25 * ((i % 3) - 1), 0.12 * ((i % 5) - 2), Math.cos(a)).normalize()); }
    P(g, CYL, 0x5f4a36, 0, 0.035, 0, 0.2, 0.05, 0.2); const k = new THREE.Group(); k.position.set(0, 0.07, 0); k.rotation.y = Math.PI;/* (the pictures are behind him) */ g.add(k); g.userData.chick = k;
    P(k, SPH, 0x747987, 0, 0.07, 0, 0.085, 0.08, 0.09); P(k, SPH, 0x848996, 0, 0.165, 0.035, 0.058, 0.055, 0.056); const bk = P(k, SPH, 0xc9713c, 0, 0.155, 0.1, 0.018, 0.015, 0.032); bk.rotation.x = 0.2; for (const e of [-1, 1]) { P(k, SPH, 0x646977, e * 0.075, 0.075, -0.005, 0.02, 0.05, 0.06); const l = P(k, BOX, 0x1d1a20, e * 0.047, 0.172, 0.064, 0.008, 0.006, 0.028); l.rotation.y = -e * 0.5; }
    for (let i = 0; i < 9; i++) P(k, SPH, 0xf0dfa8, Math.sin(i * 2.4) * 0.05, 0.2 + (i % 3) * 0.008, 0.02 + Math.cos(i * 2.4) * 0.03, 0.004, 0.016, 0.004);/* (the last of his down) */
    [[-0.27, 0.36, 0xe58ab0, 0.35], [0, 0.42, 0xd63a2e, 0], [0.27, 0.36, 0xe8862c, -0.35]].forEach(([x, z, c, ry], i) => { const f = new THREE.Group(); f.position.set(x, 0.092, z); f.rotation.set(-0.28, ry + Math.PI, 0, 'YXZ'); g.add(f); P(f, BOX, 0xf6f2e8, 0, 0, 0, 0.15, 0.18, 0.006); P(f, BOX, [0x8fb87e, 0x9cc4dc, 0x8a8f98][i], 0, 0.014, 0.004, 0.125, 0.125, 0.004); if (i === 2) { P(f, SPH, c, 0, 0, 0.007, 0.034, 0.03, 0.003); for (const e of [-1, 1]) P(f, SPH, c, e * 0.02, 0.03, 0.007, 0.011, 0.018, 0.003); } else P(f, SPH, c, 0, 0.022, 0.007, 0.036, i ? 0.044 : 0.036, 0.003); }); },
  spool(g) { P(g, CYL, 0x2a2a2e, 0, 0.45, 0, 0.45, 0.9, 0.45); P(g, CYL, 0x1a1a1c, 0, 0.92, 0, 0.5, 0.04, 0.5); },
};
/* a ring on the ground and a soft light standing up out of it: where to go, seen from far */
function beacon(g, col, r = 1.1) { const own = o => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: o, depthWrite: false }); m.userData.own = true; return m; };
  const ring = P(g, RING, own(0.75), 0, 0.05, 0, r, 1, r); const bm = P(g, BEAM, own(0.14), 0, 0, 0, r * 0.8, 3.2, r * 0.8); ring.renderOrder = bm.renderOrder = 2; return { ring, bm }; }

/* a lamp of the story's own: one of the town's lights (the same few the street lamps share, so nothing new to draw), on whatever the hour, out when the kit goes */
const LAMPS = [];
function lampAt(x, y, z, col, i, r) { let q = LAMPS.find(o => !o.on && Math.abs(o.rx - x) < 30 && Math.abs(o.rz - z) < 30); if (!q) { const L = addLight(x, y, z, col, 0, r); L.p = 2; L.th = -1; LAMPS.push(q = { L, rx: x, rz: z }); }
  q.on = true; q.L.color.set(col); q.L.r = r; q.L.i = i; q.L.x = x; q.L.y = y; q.L.z = z; q.put = (a, b, c) => { q.L.x = a; q.L.y = b; q.L.z = c; }; q.off = () => { q.on = false; q.L.i = 0; }; return q; }
class Kit {/* what one activity put in the world, cleared at its end */
  constructor(ctx) { this.ctx = ctx; this.root = new THREE.Group(); this.root.name = 'questplay'; scene.add(this.root); this.geos = []; this.els = []; this.lamps = []; }
  lamp(x, y, z, col = 0xffd9a0, i = 4, r = 12) { const q = lampAt(x, y, z, col, i, r); this.lamps.push(q); return q; }
  at(p) { const q = this.ctx.q.start; return snap(q[0] + p[0], q[1] + p[1]); }
  prop(look, x, z, arg) { const g = new THREE.Group(); (LOOK[look] || LOOK.crate)(g, arg); g.position.set(x, heightAt(x, z), z); this.root.add(g); return g; }
  line(n = 12, col = 0x1f1f22) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col })); l.frustumCulled = false; this.root.add(l); this.geos.push(geo, l.material); return l; }
  el(cls, html) { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.appendChild(d); this.els.push(d); return d; }
  ui() { for (const d of this.els) d.remove(); this.els = []; PL.want = null; PL.x = false; prompt(null); }
  done() { this.ui(); for (const q of this.lamps) q.off(); this.lamps = []; if (!this.root) return; scene.remove(this.root); this.root.traverse(o => { if (o.material && o.material.userData.own) o.material.dispose(); }); for (const g of this.geos) g.dispose(); this.root = null; }
}
/* the thing in her mouth: just over her nose */
function carryAt(g, dt) { const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw); g.position.x = damp(g.position.x, dog.pos.x + fx * 0.42, 18, dt); g.position.z = damp(g.position.z, dog.pos.z + fz * 0.42, 18, dt); g.position.y = damp(g.position.y, dog.pos.y + 0.32, 18, dt); g.rotation.y = dog.yaw; }
const dist = (x, z) => Math.hypot(dog.pos.x - x, dog.pos.z - z);

// ---------------------------------------------------------------- the page: a key cap over a thing, the meters, the frame
const css = document.createElement('style'); css.textContent = `
#qprompt{position:fixed;left:0;top:0;z-index:6;pointer-events:none;opacity:0;transition:opacity .25s;font:600 12px/1 Inter,sans-serif;letter-spacing:.08em;color:#1f1d1a;background:#efebe2;padding:6px 10px 6px 6px;border-radius:3px;box-shadow:0 3px 10px rgba(0,0,0,.25);white-space:nowrap;text-transform:uppercase}
#qprompt b{display:inline-block;min-width:16px;padding:2px 4px;margin-right:7px;border:1.5px solid #1f1d1a;border-radius:3px;text-align:center}
.qmeter{position:fixed;left:50%;bottom:18vh;z-index:7;transform:translateX(-50%);pointer-events:none;font:600 11px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1f1d1a;text-align:center}
.qmeter .pad{background:rgba(239,235,226,.94);padding:14px 18px 12px;border-radius:4px;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.qmeter .ring{position:relative;width:92px;height:92px;margin:0 auto 10px}
.qmeter .ring i{position:absolute;left:50%;top:50%;border-radius:50%;transform:translate(-50%,-50%)}
.qmeter .ring .dot{width:30px;height:30px;background:var(--qc,#ffb547);box-shadow:0 0 0 2px #1f1d1a}
.qmeter .ring .cl{width:30px;height:30px;border:2.5px solid #1f1d1a}
.qmeter .bar{position:relative;width:260px;height:16px;margin:2px auto 10px;background:#d9d3c6;border:1.5px solid #1f1d1a;border-radius:9px;overflow:hidden}
.qmeter .bar .z{position:absolute;top:0;bottom:0;background:var(--qc,#ffb547)}
.qmeter .bar .m{position:absolute;top:-2px;bottom:-2px;width:4px;margin-left:-2px;background:#1f1d1a}
.qmeter b{display:inline-block;min-width:16px;padding:2px 4px;margin-right:7px;border:1.5px solid #1f1d1a;border-radius:3px}
.qmeter.hit .pad{animation:qhit .35s}.qmeter.miss .pad{animation:qmiss .35s}
@keyframes qhit{0%{transform:scale(1)}40%{transform:scale(1.06)}100%{transform:scale(1)}}
@keyframes qmiss{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.qframe{position:fixed;left:50%;top:46%;width:min(42vw,420px);height:min(30vw,300px);transform:translate(-50%,-50%);z-index:6;pointer-events:none}
.qframe i{position:absolute;width:34px;height:34px;border:3px solid rgba(239,235,226,.8);transition:border-color .2s}
.qframe i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}.qframe i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}
.qframe i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}.qframe i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}
.qframe.ok i{border-color:var(--qc,#7fd6c2)}
.qframe .k{position:absolute;left:50%;bottom:-34px;transform:translateX(-50%);font:600 11px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#1f1d1a;background:#efebe2;padding:6px 10px 6px 6px;border-radius:3px;opacity:0;transition:opacity .2s;white-space:nowrap}
.qframe.ok .k{opacity:1}.qframe .k b{display:inline-block;min-width:16px;padding:2px 4px;margin-right:7px;border:1.5px solid #1f1d1a;border-radius:3px;text-align:center}
.qflash{position:fixed;inset:0;z-index:8;background:#fff;opacity:0;pointer-events:none;transition:opacity .5s}
body.qcine #qprompt,body.qcine .qmeter,body.qcine .qframe{opacity:0!important}
html.touch :is(#qprompt,.qmeter .pad,.qframe .k)>b{display:none!important}html.touch #qprompt{padding-left:10px}
body.qplay #dhint{opacity:0!important}
/* joining stars on a phone: the sky takes the taps, only Join (or Done) and Menu stay up over it */
html.touch body:has(.qsky.draw) #tc{z-index:5}html.touch body:has(.qsky.draw) #tc *{visibility:hidden;pointer-events:none!important}html.touch body:has(.qsky.draw) #tc :is(.b-act,[data-k=Escape]:not(.back)){visibility:visible;pointer-events:auto!important}
`; document.head.appendChild(css);
const promptEl = document.createElement('div'); promptEl.id = 'qprompt'; document.body.appendChild(promptEl);
const _v = new THREE.Vector3();
/* a key cap and a word over a spot in the world (null: none) */
function prompt(o) { if (!o) { promptEl.style.opacity = 0; return; } _v.set(o.x, o.y, o.z).project(camera); if (_v.z > 1 || Math.abs(_v.x) > 1 || Math.abs(_v.y) > 1) { promptEl.style.opacity = 0; return; }
  const h = `<b>${o.key}</b>${o.word}`; if (promptEl._h !== h) { promptEl._h = h; promptEl.innerHTML = h; }
  promptEl.style.transform = `translate(${((_v.x * 0.5 + 0.5) * innerWidth - boxOf(promptEl, 160, 40).w / 2).toFixed(0)}px,${((-_v.y * 0.5 + 0.5) * innerHeight - 40).toFixed(0)}px)`; promptEl.style.opacity = 1; }
function bump(el, ok) { el.classList.remove('hit', 'miss'); void el.offsetWidth; el.classList.add(ok ? 'hit' : 'miss'); }

// ---------------------------------------------------------------- keys: X while an activity wants it (before the game's own)
export const PL = { want: null, x: false, on: false, held: false };
addEventListener('keydown', e => { if (!PL.want || e.repeat || S.menuOpen) return; if (e.code === kUse() || (PL.want === 'any' && (e.code === 'Space' || e.code === 'Enter'))) { PL.x = true; PL.held = true; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('keyup', e => { if (e.code === kUse() || e.code === 'Space' || e.code === 'Enter') PL.held = false; }, true); addEventListener('blur', () => { PL.held = false; });
const pressed = () => { const k = PL.x; PL.x = false; return k; };
/* on a phone the action button is that key, in the step's own word (touch.js) */
window.__qTouch = () => { if (!PL.on || !PL.want || PL.want === 'bark') return null; const up = +promptEl.style.opacity > 0 && promptEl.querySelector('b'), at = [...document.querySelectorAll('#qprompt2,.qmeter .pad,.qframe .k')].pop() || (up && up.textContent !== lBark() ? promptEl : null);
  const w = at ? [...at.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : ''; return [kUse(), w || 'Wait']; };/* (no label up: not yet) */

// ---------------------------------------------------------------- the runner
export async function play(s, ctx) { const K = new Kit(ctx); PL.on = true; ctx.col = ctx.col || '#ffb547';
  try { await (KINDS[s.kind] || KINDS.bark)(s, ctx, K); await ctx.sleep(s.after0 ?? 0.6);/* (the full count stays a moment) */ }
  finally { if (s.keep && ctx.kept) { K.ui(); ctx.kept.push(K); } else K.done(); PL.on = false; ctx.goal('', 0, 0); clearObjQuiet(ctx); } }/* (keep: the stack stays up till the quest ends) */
/* the objective follows the next thing (only set again when it changes: a new one means a new route) */
function objTo(ctx, x, z, label) { const k = x.toFixed(1) + ',' + z.toFixed(1) + label; if (ctx._ok === k) return; ctx._ok = k; ctx.obj(x, z, label); }
let lastT = 0; const dtNow = () => { const t = S.time, d = clamp(t - (lastT || t), 0, 0.1); lastT = t; return d; };

const KINDS = {
  // ---- a small still scene, stood there till the quest ends (with keep)
  async scene(s, ctx, K) { const g = K.prop(s.look, s.x, s.z); if (s.up) g.position.y = s.up; g.rotation.y = s.face || 0; const k = g.userData.chick; if (k) { const t0 = S.time; k.children[0].onBeforeRender = () => { const t = S.time - t0; k.rotation.z = 0.05 * Math.sin(t * 1.1); k.rotation.x = 0.06 * Math.max(0, Math.sin(t * 0.6)); k.position.y = 0.07 + 0.003 * Math.sin(t * 5); }; } },
  // ---- walk into a thing to pick it up, walk it to the ring
  async carry(s, ctx, K) { const [tx, tz] = K.at(s.to); if (s.target) K.prop(s.target, tx, tz); if (s.pie) { const [px, pz] = K.at(s.pie); K.prop('pie', px, pz); }/* (Rémi's pie, the slices beside it) */ const B = beacon(K.prop('none', tx, tz), ctx.col, 1.3);
    const items = s.items.map((p, i) => { const [x, z] = K.at(p), look = Array.isArray(s.look) ? s.look[i % s.look.length] : s.look; const g = K.prop(look, x, z, s.colours && s.colours[i]); return { g, x, z, done: false, y0: g.position.y }; });
    let held = null, n = 0; const N = items.length; ctx.goal(s.goal, 0, N); lastT = 0;
    await ctx.until(() => { const dt = dtNow(), T = S.time;
      for (const it of items) if (!it.done && it !== held) { it.g.position.y = it.y0 + 0.08 + Math.sin(T * 3 + it.x) * 0.06; it.g.rotation.y += dt * 0.8; }
      B.ring.scale.setScalar(1.3 * (1 + 0.06 * Math.sin(T * 4))); B.bm.material.opacity = held ? 0.22 : 0.1;
      if (held) { carryAt(held.g, dt); objTo(ctx, tx, tz, s.toLabel || 'Bring it here');
        if (dist(tx, tz) < 2.2) { held.done = true; n++; const pl = s.place && s.place[n - 1]; let px = tx, pz = tz; if (pl) [px, pz] = K.at(pl); else { const a = n * 2.1; px += Math.cos(a) * 0.55; pz += Math.sin(a) * 0.55; }
          held.g.position.set(px, heightAt(px, pz), pz); held.g.rotation.y = n; held = null; sfx('chime'); ctx.goal(s.goal, n, N); if (ctx.hop) ctx.hop(); } }
      else { let best = null, bd = 1e9; for (const it of items) if (!it.done) { const d = dist(it.x, it.z); if (d < bd) { bd = d; best = it; } }
        if (best) { objTo(ctx, best.x, best.z, s.itemLabel || 'Pick it up'); if (bd < 1.5) { held = best; sfx('clink'); } } }
      return n >= N; }); },

  // ---- backstage: each coloured plug to the socket of its colour
  async cables(s, ctx, K) { const COLS = [[0x2f6bff, 'blue'], [0xffd21a, 'yellow'], [0xf6f4ee, 'white'], [0x1c1a20, 'black']].slice(0, s.n || 4)/* (colours a dog tells apart: Miko's own eyes see no red or green) */, N = COLS.length;
    const [ox, oz] = K.at(s.to), ang = s.ang || 0, ax = Math.cos(ang), az = -Math.sin(ang);
    const order = [2, 0, 3, 1].filter(i => i < N);/* (the sockets not in the plugs' order: a little thinking) */
    const socks = order.map((ci, k) => { const off = (k - (N - 1) / 2) * 2.4, [x, z] = snap(ox + ax * off, oz + az * off); const g = K.prop('socket', x, z, COLS[ci][0]); g.rotation.y = ang; return { ci, x, z, g, on: false }; });
    const spool = (() => { const [x, z] = snap(ox - az * 3, oz + ax * 3); return { g: K.prop('spool', x, z), x, z }; })();
    const plugs = COLS.map(([c], ci) => { const p = s.plugs && s.plugs[ci] || [Math.cos(ci * 1.7 + 0.6) * 7, Math.sin(ci * 1.7 + 0.6) * 7]; const [x, z] = K.at(p); const g = K.prop('plug', x, z, c); const l = K.line(12, c === 0x1c1a20 ? 0x3a3840 : c);
      return { ci, x, z, g, l, done: false }; });
    for (const sk of socks) beacon(sk.g, '#' + COLS[sk.ci][0].toString(16).padStart(6, '0'), 0.7);
    let held = null, n = 0, wrongT = 0; ctx.goal(s.goal, 0, N); lastT = 0;
    const lay = p => { const a = p.l.geometry.attributes.position, sx = spool.x, sz = spool.z, sy = heightAt(sx, sz) + 0.6, ex = p.g.position.x, ez = p.g.position.z, ey = p.g.position.y + 0.12;
      for (let i = 0; i < 12; i++) { const t = i / 11, x = sx + (ex - sx) * t, z = sz + (ez - sz) * t, gy = heightAt(x, z) + 0.03; a.setXYZ(i, x, Math.max(gy, sy + (ey - sy) * t - Math.sin(t * Math.PI) * 0.8), z); } a.needsUpdate = true; };
    await ctx.until(() => { const dt = dtNow(), T = S.time; wrongT -= dt;
      for (const p of plugs) { if (p === held) carryAt(p.g, dt); else if (!p.done) p.g.position.y = heightAt(p.x, p.z) + 0.04 + Math.abs(Math.sin(T * 3 + p.ci)) * 0.12; lay(p); }
      for (const sk of socks) sk.g.userData.light.material.opacity = sk.on ? 1 : held && held.ci === sk.ci ? 0.55 + 0.4 * Math.sin(T * 8) : 0.35;
      if (held) { const sk = socks.find(o => o.ci === held.ci); objTo(ctx, sk.x, sk.z, 'The ' + COLS[held.ci][1] + ' socket');
        for (const o of socks) { if (o.on || dist(o.x, o.z) > 1.3) continue;
          if (o.ci === held.ci) { o.on = true; held.done = true; held.g.position.set(o.x, heightAt(o.x, o.z) + 0.55, o.z); held.g.rotation.set(-Math.PI / 2, 0, 0); held = null; n++; sfx('chime'); ctx.goal(s.goal, n, N); ctx.toast('Click'); }
          else if (wrongT <= 0) { wrongT = 2; ctx.toast('That one is ' + COLS[o.ci][1]); sfx('clack'); } break; } }
      else { let best = null, bd = 1e9; for (const p of plugs) if (!p.done) { const d = dist(p.x, p.z); if (d < bd) { bd = d; best = p; } }
        if (best) { objTo(ctx, best.x, best.z, 'A loose plug'); if (bd < 1.5) { held = best; sfx('clink'); ctx.toast('The ' + COLS[best.ci][1] + ' plug'); } } }
      return n >= N; }); },

  // ---- a ring closes on a dot: X as it lands
  async beat(s, ctx, K) { const N = s.n || 6, P = s.tempo || 1.0, word = s.word || 'On the beat'; const m = K.el('qmeter', `<div class="pad"><div class="ring"><i class="dot"></i><i class="cl"></i></div><b>${lUse()}</b>${word}</div>`); m.style.setProperty('--qc', ctx.col);
    const cl = m.querySelector('.cl'), dot = m.querySelector('.dot'); let n = 0, t0 = S.time + 0.6, lastB = -1, hitB = -9; PL.want = 'any'; ctx.goal(s.goal, 0, N); clearObjQuiet(ctx);
    await ctx.until(() => { const t = S.time - t0; if (t < 0) { cl.style.opacity = 0; return false; } cl.style.opacity = 1; const ph = (t % P) / P, b = Math.floor(t / P);
      const sc = 1 + 2.1 * (1 - ph); cl.style.width = cl.style.height = (30 * sc).toFixed(1) + 'px'; dot.style.transform = `translate(-50%,-50%) scale(${(1 + 0.25 * Math.max(0, 1 - ph * 6)).toFixed(3)})`;
      if (b !== lastB) { lastB = b; try { sfx(s.look === 'star' ? 'chimes' : 'clack'); } catch (e) {} }
      if (pressed()) { const off = Math.min(ph, 1 - ph) * P, nb = ph < 0.5 ? b : b + 1; if (nb === hitB) return false;/* (one count a beat) */ if (off < 0.2) { hitB = nb; n++; bump(m, true); sfx('clink'); ctx.goal(s.goal, n, N); if (ctx.hop) ctx.hop(); } else { bump(m, false); ctx.toast('Almost'); } }
      return n >= N; }); },

  // ---- an arrow swings over a bar: X while it is in the light
  async swing(s, ctx, K) { const N = s.n || 3, word = s.word || 'Now'; const m = K.el('qmeter', `<div class="pad"><div class="bar"><i class="z"></i><i class="m"></i></div><b>${lUse()}</b>${word}</div>`); m.style.setProperty('--qc', ctx.col);
    const zEl = m.querySelector('.z'), mk = m.querySelector('.m'); let n = 0, zc = 0.5, zw = s.width || 0.3, ph = 0, sp = s.speed || 0.9, cool = 0;/* (slow and wide: about a second each way across, the light a third of the bar) */ PL.want = 'any'; ctx.goal(s.goal, 0, N); clearObjQuiet(ctx);
    const [ax, az] = K.at(s.at || [0, 0]); const look = s.look; let stack = [], ball = null, kite = null, kl = null, ballT = -1, ballFrom = null, ballTo = null, kh = 1.5;
    if (look === 'stack') { const b = K.prop('crate', ax, az); stack.push(b); beacon(b, ctx.col, 1.1); }
    if (look === 'goal') { ball = K.prop('ball', dog.pos.x, dog.pos.z); }
    if (look === 'gust') { kite = K.prop('kite', dog.pos.x, dog.pos.z); kl = K.line(10, 0xf3ead8); }
    const place = () => { zc = 0.2 + Math.random() * 0.6; zEl.style.left = ((zc - zw / 2) * 100).toFixed(1) + '%'; zEl.style.width = (zw * 100).toFixed(1) + '%'; }; place(); lastT = 0;
    await ctx.until(() => { const dt = dtNow(), T = S.time; cool -= dt; ph += dt * sp; const u = 0.5 + 0.5 * Math.sin(ph * Math.PI); mk.style.left = (u * 100).toFixed(1) + '%';
      if (ball && ballT < 0) { ball.position.set(dog.pos.x + Math.sin(dog.yaw) * 0.6, heightAt(dog.pos.x, dog.pos.z), dog.pos.z + Math.cos(dog.yaw) * 0.6); }
      if (ball && ballT >= 0) { ballT += dt / 0.7; const k = Math.min(1, ballT); ball.position.set(ballFrom[0] + (ballTo[0] - ballFrom[0]) * k, heightAt(ballFrom[0], ballFrom[1]) + Math.sin(k * Math.PI) * 0.9, ballFrom[1] + (ballTo[1] - ballFrom[1]) * k); if (ballT > 1.6) ballT = -1; }
      if (kite) { const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw); kh = damp(kh, 1.5 + n * 2.6, 2, dt); const kx = dog.pos.x - fx * (2 + n * 1.5) + Math.sin(T * 1.3) * 0.5, kz = dog.pos.z - fz * (2 + n * 1.5), ky = dog.pos.y + kh + Math.sin(T * 2) * 0.2;
        kite.position.set(kx, ky, kz); kite.userData.kite.rotation.z = Math.sin(T * 2.2) * 0.25; kite.lookAt(dog.pos.x, ky, dog.pos.z); const a = kl.geometry.attributes.position;
        for (let i = 0; i < 10; i++) { const t = i / 9; a.setXYZ(i, dog.pos.x + (kx - dog.pos.x) * t, dog.pos.y + 0.35 + (ky - dog.pos.y - 0.35) * t - Math.sin(t * Math.PI) * 0.4, dog.pos.z + (kz - dog.pos.z) * t); } a.needsUpdate = true; }
      if (n >= N) { PL.x = false; m.style.opacity = 0; }/* (done: no more counting while the last ball flies) */
      else if (cool <= 0 && pressed()) { cool = 0.45; const hit = Math.abs(u - zc) < zw / 2 + 0.04;
        if (hit) { n++; bump(m, true); sfx('chime'); ctx.goal(s.goal, n, N); place(); sp *= 1.05;
          if (look === 'stack') { const top = stack[stack.length - 1]; const c = K.prop('crate', ax + (Math.random() - 0.5) * 0.12, az + (Math.random() - 0.5) * 0.12); c.position.y = top.position.y + 0.6; c.rotation.y = Math.random() * 0.4 - 0.2; stack.push(c); }
          if (look === 'goal') { ballFrom = [ball.position.x, ball.position.z]; const [gx, gz] = K.at(s.goalAt || [0, 7]); ballTo = [gx + (Math.random() - 0.5) * 1.6, gz]; ballT = 0; sfx('clack'); ctx.toast(s.hitWords ? s.hitWords[(n - 1) % s.hitWords.length] : 'Yes'); if (ctx.dive) ctx.dive(ballTo); }
          if (look === 'gust') { sfx('flap'); ctx.toast('Up'); } }
        else { bump(m, false); ctx.toast(s.missWord || 'Almost'); sfx('clack');
          if (look === 'stack') { const top = stack[stack.length - 1]; top.rotation.z = 0.15; setTimeout(() => { top.rotation.z = 0; }, 300); }
          if (look === 'goal' && ballT < 0) { ballFrom = [ball.position.x, ball.position.z]; const [gx, gz] = K.at(s.goalAt || [0, 7]); ballTo = [gx + (Math.random() < 0.5 ? -3.5 : 3.5), gz + 1]; ballT = 0; } } }
      return n >= N && ballT < 0; });
  },

  // ---- a scent: warm puffs along the way, walk through them
  async scent(s, ctx, K) { const [tx, tz] = K.at(s.to); let R = ctx.route(dog.pos.x, dog.pos.z, tx, tz); if (!R || R.length < 2) R = [[dog.pos.x, dog.pos.z], [tx, tz]];
    const pts = []; let acc = 2.5; for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], L = Math.hypot(bx - ax, bz - az); while (acc < L) { pts.push([ax + (bx - ax) * acc / L, az + (bz - az) * acc / L]); acc += 3.2; } acc -= L; } pts.push([tx, tz]);
    const SH = 6, M0 = bas(0xffb86a, 0.7), puffs = []; for (let i = 0; i < SH; i++) { const o = P(K.root, SPH, M0.clone(), 0, -99, 0, 0.18, 0.18, 0.18); o.renderOrder = 3; K.geos.push(o.material); puffs.push(o); }
    const N = pts.length; let k = 0; ctx.goal(s.goal, 0, N); lastT = 0;
    await ctx.until(() => { const T = S.time;
      for (let j = k; j < Math.min(N, k + 4); j++) if (dist(pts[j][0], pts[j][1]) < 2.4) { k = j + 1; sfx('sniff'); ctx.goal(s.goal, k, N); }
      for (let i = 0; i < SH; i++) { const j = k + i, o = puffs[i]; if (j >= N) { o.visible = false; continue; } o.visible = true; const [x, z] = pts[j]; o.position.set(x, heightAt(x, z) + 0.35 + Math.sin(T * 2.4 + j) * 0.12, z); const sc = 0.16 + 0.05 * Math.sin(T * 5 + j); o.scale.setScalar(sc * (1 - i * 0.08)); o.material.opacity = (0.85 - i * 0.12) * (0.75 + 0.25 * Math.sin(T * 4 + j)); }
      if (k < N) objTo(ctx, pts[Math.min(N - 1, k + 3)][0], pts[Math.min(N - 1, k + 3)][1], 'The smell');
      return k >= N; }); },

  // ---- hide and seek: the bush that rustles
  async seek(s, ctx, K) { const bushes = s.spots.map(p => { const [x, z] = K.at(p); return { x, z, g: K.prop('bush', x, z) }; }); const N = s.n || 3, f = ctx.friend(s.who);
    let n = 0, cur = 1 % bushes.length, shake = 0, nextT = S.time + 1.5, emptyT = 0, lastE = null; ctx.goal(s.goal, 0, N); clearObjQuiet(ctx);
    const hide = () => { const b = bushes[cur]; if (f) { ctx.place(s.who, b.x, b.z); f.hide = true; ctx.setMode(s.who, 'wait', { tgt: [b.x, b.z] }); } };
    hide(); lastT = 0;
    try { await ctx.until(() => { const dt = dtNow(), T = S.time; emptyT -= dt; const b = bushes[cur];
        if (T > nextT) { nextT = T + 2.6 + Math.random(); shake = 0.6; sfx('rustle', b.x, b.z); }
        shake = Math.max(0, shake - dt); b.g.rotation.z = Math.sin(T * 40) * 0.08 * shake / 0.6; b.g.scale.y = 1 + Math.sin(T * 30) * 0.05 * shake / 0.6;
        if (dist(b.x, b.z) < 2.0) { n++; ctx.goal(s.goal, n, N); sfx('squeak', b.x, b.z);
          if (n >= N) { if (f) { f.hide = false; ctx.place(s.who, b.x + 0.8, b.z + 0.8); ctx.hop && ctx.hop(s.who); } return true; }
          ctx.toast(s.runWords ? s.runWords[(n - 1) % s.runWords.length] : 'It ran'); let nx = cur, nd = -1; bushes.forEach((o, j) => { const dd = dist(o.x, o.z) + Math.random() * 2; if (j !== cur && dd > nd) { nd = dd; nx = j; } }); cur = nx;/* (off to a far bush) */ hide(); nextT = T + 0.8; }
        else for (const o of bushes) if (o !== b && dist(o.x, o.z) < 1.8 && emptyT <= 0 && lastE !== o) { emptyT = 2.5; lastE = o; ctx.toast('Empty'); o.g.rotation.z = 0.05; }
        if (lastE && dist(lastE.x, lastE.z) > 3) lastE = null;
        return false; }); }
    finally { if (f) f.hide = false; } },

  // ---- a photo: the thing in the frame and close: X
  async photo(s, ctx, K) { const things = s.things.map(t => { const [x, z] = K.at(t.p); const g = K.prop(t.look, x, z); return Object.assign({ x, z, g, done: false }, t); });
    const fr = K.el('qframe', `<i></i><i></i><i></i><i></i><div class="k"><b>${lUse()}</b>Snap</div>`); fr.style.setProperty('--qc', ctx.col); const fl = K.el('qflash', '');
    let n = 0, i = 0, snapReq = false; const N = things.length; PL.want = 'use'; let off = null; try { off = window.__mikoInv && window.__mikoInv.onUse('camera', () => { snapReq = true; }); } catch (e) {}
    const say = () => ctx.goal(s.goal + ' ' + things[i].name, n, N); say(); lastT = 0;
    try { await ctx.until(() => { const T = S.time, t = things[i]; objTo(ctx, t.x, t.z, t.name.charAt(0).toUpperCase() + t.name.slice(1));
        for (const o of things) { const h = o.g.children.find(c => c.userData.breath); if (h) h.scale.y = 0.12 * (1 + 0.05 * Math.sin(T * 2)); if (o.look === 'balloon') o.g.position.y = heightAt(o.x, o.z) + 0.25 + Math.sin(T * 1.4) * 0.12; }
        _v.set(t.x, heightAt(t.x, t.z) + (t.look === 'balloon' ? 1.5 : 0.4), t.z).project(camera); const d = dist(t.x, t.z), inF = _v.z < 1 && Math.abs(_v.x) < 0.5 && Math.abs(_v.y + 0.05) < 0.6 && d < 16;/* (forgiving: near the middle is enough) */
        fr.classList.toggle('ok', inF); const p = pressed() || snapReq; snapReq = false;
        if (p) { fl.style.transition = 'none'; fl.style.opacity = 0.85; void fl.offsetWidth; fl.style.transition = 'opacity .5s'; fl.style.opacity = 0; sfx('shutter');
          if (inF) { t.done = true; n++; sfx('chime'); ctx.toast(t.after || 'Got it'); if (n >= N) return true; i++; say(); }
          else ctx.toast(d >= 16 ? 'Closer' : 'Not in the frame'); }
        return false; }); }
    finally { if (off) off(); } },

  // ---- go to each and X
  async visit(s, ctx, K) { const sp = s.spots.map(p => { const [x, z] = K.at(p); const g = K.prop(s.look || 'lantern', x, z); return { x, z, g, on: true }; }); const N = sp.length; let n = 0; PL.want = 'use'; ctx.goal(s.goal, 0, N); lastT = 0;
    await ctx.until(() => { const T = S.time; let best = null, bd = 1e9; for (const o of sp) { if (o.g.userData.glow) o.g.userData.glow.visible = o.on; if (!o.on) continue; const d = dist(o.x, o.z); if (d < bd) { bd = d; best = o; } }
      if (!best) return true; objTo(ctx, best.x, best.z, s.spotLabel || 'A lantern');
      if (bd < 2.2) { prompt({ x: best.x, y: heightAt(best.x, best.z) + 1.7, z: best.z, key: lUse(), word: s.word || 'Blow' }); if (pressed()) { best.on = false; n++; sfx('wish'); ctx.goal(s.goal, n, N); } } else { prompt(null); PL.x = false; }
      return n >= N; }); },

  // ---- bark
  async bark(s, ctx, K) { ctx.goal(s.goal || 'Bark', 0, 0); clearObjQuiet(ctx); const m = K.el('qmeter', `<div class="pad"><b>${lBark()}</b>${s.word || 'Bark'}</div>`); m.style.setProperty('--qc', ctx.col);
    await ctx.until(() => !!events.bark); },

  // ---- far across town: one of the town's dogs. Bark, it barks back and trots off (2026-12-14, the owner: Pique's last note)
  async callback(s, ctx, K) { const [x, z] = snap(s.at[0], s.at[1], 14), R = s.r || 14; let d = null, st = 'go', t = 0, barkP = dog.barkT, farT = 0;
    ctx.goal(s.goal, 0, 0); objTo(ctx, x, z, s.label || 'A dog'); lastT = 0;
    try { await ctx.until(() => { const dt = dtNow(), dm = dist(x, z), barked = events.bark || dog.barkT > barkP + 1e-3; barkP = dog.barkT;
        if (!d) { if (dm < 150) d = holdDog(x, z); if (!d) return false; }
        if (!d.held) return true;/* (let go: out of sight already) */
        const H = d.q, dd = dist(d.pos.x, d.pos.z), y = d.pos.y + (d.top || 0.6) + 0.9;
        if (st === 'go') { if (dd < 18) prompt({ x: d.pos.x, y, z: d.pos.z, key: lBark(), word: s.word || 'Bark' }); else prompt(null);
          if (barked) { if (dd < R) { st = 'hear'; H.st = 'hear'; t = 0.8; prompt(null); } else if (dd < 45 && farT <= 0) { farT = 3; ctx.toast('Closer'); } } farT -= dt; }
        else if (st === 'hear') { t -= dt; if (t <= 0) { d.jawT = 0.8; sfx('bark', d.pos.x, d.pos.z, { pitch: 0.74 }); ctx.toast(s.after || 'It barked back'); ctx.clearObj(); ctx._ok = null; st = 'turn'; t = 1.6; } }
        else if (st === 'turn') { t -= dt; if (t <= 0) { const ax = d.pos.x - dog.pos.x, az = d.pos.z - dog.pos.z, al = Math.hypot(ax, az) || 1, [gx, gz] = snap(d.pos.x + ax / al * 45, d.pos.z + az / al * 45, 14);
            let Rt = null; try { Rt = ctx.route(d.pos.x, d.pos.z, gx, gz); } catch (e) {} H.run = Rt && Rt.length > 1 ? Rt.slice(1) : [[gx, gz]]; H.ri = 0; H.st = 'off'; st = 'off'; t = 2.4; } }
        else if (st === 'off') { t -= dt; if (t <= 0) return true; }/* (it is on its way: Pique is waiting) */
        return false; }); }
    finally { if (d && d.held && (!d.q || d.q.st !== 'off')) letGo(d); } },

  // ---- a thing that scratches and sways: walk up to it, X (2026-12-14, the owner: Sol's monster is a branch)
  async reveal(s, ctx, K) { const [x, z] = K.at(s.p), g = K.prop(s.look || 'branch', x, z); g.rotation.y = s.rot || 0; let nextT = S.time + 1; PL.want = 'use'; ctx.goal(s.goal, 0, 0); lastT = 0;
    await ctx.until(() => { const T = S.time, a = g.userData.arm; if (a) a.rotation.z = Math.sin(T * 1.3) * 0.16 + Math.sin(T * 3.3) * 0.05;
      if (T > nextT) { nextT = T + 2 + Math.random() * 1.6; sfx('rustle', x, z); } objTo(ctx, x, z, s.label || 'The scratching');
      if (dist(x, z) < 2.8) { prompt({ x, y: heightAt(x, z) + 2.6, z, key: lUse(), word: s.word || 'Look' }); if (pressed()) { prompt(null); ctx.toast(s.after || 'Just a branch'); sfx('rustle', x, z); return true; } }
      else { prompt(null); PL.x = false; }
      return false; }); },

  // ---- the friend runs, pulled by its kite: keep up
  async tow(s, ctx, K) { const f = ctx.friend(ctx.q.npc); if (!f) return; const [tx, tz] = K.at(s.to), kite = K.prop('kite', f.x, f.z), kl = K.line(10, 0xf3ead8); beacon(K.prop('none', tx, tz), ctx.col, 1.4);
    ctx.goal(s.goal, 0, 0); lastT = 0; const L0 = Math.hypot(tx - f.x, tz - f.z) || 1;
    await ctx.until(() => { const dt = dtNow(), T = S.time, d = Math.hypot(tx - f.x, tz - f.z), wait = dist(f.x, f.z) > 9 && dist(tx, tz) > d;/* (he waits only for her when she's behind him) */
      ctx.setMode(ctx.q.npc, 'wait', { tgt: wait ? [f.x, f.z] : [tx, tz], speed: s.speed || 2.6 }); objTo(ctx, tx, tz, s.toLabel || 'Keep up');
      const kx = f.x + (tx - f.x) / (d || 1) * 3, kz = f.z + (tz - f.z) / (d || 1) * 3, ky = f.y + 5 + Math.sin(T * 1.7) * 0.4; kite.position.set(kx, ky, kz); kite.userData.kite.rotation.z = Math.sin(T * 2.4) * 0.3; kite.lookAt(f.x, ky, f.z);
      const a = kl.geometry.attributes.position; for (let i = 0; i < 10; i++) { const t = i / 9; a.setXYZ(i, f.x + (kx - f.x) * t, f.y + 0.4 + (ky - f.y - 0.4) * t - Math.sin(t * Math.PI) * 0.6, f.z + (kz - f.z) * t); } a.needsUpdate = true;
      ctx.goal(s.goal, Math.round((1 - d / L0) * 10), 10); return d < 1.2; }); },
};
/* (2026-12-14, the owner: Pique's last note) one of the town's own dogs held at a spot far across town: fauna.js skips its own walk and
   respawn while d.held is set and calls it each frame instead. It sits, looks up when she comes, barks back once, trots off down the
   street and is let go (gone, back to the town's pool) once out of sight */
const _dv = new THREE.Vector3();
const seen = (x, y, z) => { _dv.set(x, y, z).project(camera); return _dv.z < 1 && Math.abs(_dv.x) < 1.1 && Math.abs(_dv.y) < 1.1; };
function letGo(d) { if (!d) return; d.held = null; d.road = null; d.spd = 0; d.state = 'walk'; d.pos.set(1e5, 0, 1e5); d.retryT = 6; }
function holdDog(x, z) { const free = FAUNA.dogs.filter(o => !o.held && !o.lead && !o.pack.length), pool = free.length ? free : FAUNA.dogs.filter(o => !o.held && !o.pack.length);
  pool.sort((a, b) => (a.shown ? 1 : 0) - (b.shown ? 1 : 0)); const d = pool[0]; if (!d) return null;
  const H = { st: 'sit', run: null, ri: 0, t: 0 }; d.q = H; d.pos.set(x, heightAt(x, z), z); d.spd = 0; d.state = 'sit'; d.timer = 99; d.yaw = Math.atan2(dog.pos.x - x, dog.pos.z - z);
  d.held = (d, dt, dm) => { const toM = Math.atan2(dog.pos.x - d.pos.x, dog.pos.z - d.pos.z);
    if (H.st === 'sit') { d.state = dm < 20 ? 'greet' : 'sit'; d.gsit = true; d.spd = 0; if (dm < 20) d.yaw += angD(d.yaw, toM) * Math.min(1, dt * 3); }
    else if (H.st === 'hear') { d.state = 'greet'; d.gsit = false; d.spd = 0; d.yaw += angD(d.yaw, toM) * Math.min(1, dt * 5); }
    else if (H.st === 'off') { const R = H.run; d.state = 'walk'; d.timer = 99; d.spd = damp(d.spd, 2.6, 3, dt);
      if (R && H.ri < R.length) { const [tx, tz] = R[H.ri], ex = tx - d.pos.x, ez = tz - d.pos.z, ed = Math.hypot(ex, ez); if (ed < 0.6) H.ri++; else { d.yaw += angD(d.yaw, Math.atan2(ex, ez)) * Math.min(1, dt * 6); d.pos.x += Math.sin(d.yaw) * d.spd * dt; d.pos.z += Math.cos(d.yaw) * d.spd * dt; } }
      else { d.spd = 0; d.state = 'sniff'; }
      if ((dm > 26 && !seen(d.pos.x, d.pos.y + 0.4, d.pos.z)) || dm > 70) letGo(d); } };/* (gone once out of sight) */
  return d; }
const angD = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function clearObjQuiet(ctx) { ctx._ok = null; ctx.clearObj(); }
window.__mikoPlay = { PL, KINDS, snap, open };
/* (2026-12-28) what the story quests' own games use (questgames.js) */
export { KINDS, Kit, LOOK, prompt, pressed, beacon, P, bas, lam, dist, objTo, dtNow, lUse, lBark, carryAt, angD };
