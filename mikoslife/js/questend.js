// ============================================================================
//  The way home, with the friends (2026-12-28). Every place found, the city lights her a ribbon (walkhome.js). With the mitten at her collar
//  a second line runs beside it, thin and blue: her own wool. The friends she helped stand along it, each with a bit of it round the neck.
//  She comes by, they fall in, one after another: some run ahead of her, some at her side, so she is in the middle of them and the player sees them.
//  At the door they sit down left and right of it. The picture steps back for a breath: seven small animals and a lit window. Then she barks.
//  And the last page of the sketchbook: drawn on the couch (story.js calls couchArt), Emily's hand, warm.
//  quests.js runs S.questEnd each frame; nothing at all happens here before that evening.
// ============================================================================
import { S, solidAt } from './core.js';
import { APT, heightAt } from './world.js';
import { dog } from './actors.js';
import { NAV } from './nav.js';
import { makeRibbon } from './ribbon.js';
import { FRIENDS, setMode, place, hop } from './questnpc.js';
import { questById } from './questdata.js';
import { snap, clearView } from './questplay.js';
import { show, think } from './questart.js';
import { sfx } from './audio.js';

const Q = () => window.__mikoQuests, SIX = ['q_remi', 'q_colette', 'q_pique', 'q_pistache', 'q_sol', 'q_lin'];
export const HM = { on: false, L: [], n: 0, shown: false };
let RB = null, rib = null, key = null;
function thread(dt, on) { const R = NAV.route; if (!on || !R || R.length < 2 || NAV.rIn) { if (rib) rib.visible = false; key = null; return; } RB = RB || makeRibbon({ name: 'woolThread', a: [0.2, 0.36, 0.62], b: [0.38, 0.56, 0.82] }); rib = RB.get(); rib.visible = true;
  if (R !== key) { key = R; RB.lay(R.map(([x, z], i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = 0.55 * Math.sin(i * 0.9); return [x - (b[1] - a[1]) / l * o, z + (b[0] - a[0]) / l * o]; }), 0.16); }
  const u = RB.u(); u.uT.value = S.time; u.uK.value = 1; u.uS.value = RB.near(dog.pos.x, dog.pos.z); u.uD.value = S.dayK ?? 0; u.uN.value = 0; }
/* the friends, spread along the street she will take, a step to the side of it */
function line(R) { const who = SIX.filter(id => Q().isDone(id)).map(id => questById(id).npc).filter(id => FRIENDS.get(id)); let L = 0; const C = [0]; for (let i = 1; i < R.length; i++) C.push(L += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1])); const n = who.length;
  HM.L = who.map((id, k) => { const d = Math.min(L - 8, 14 + (L - 26) * (k + 0.6) / (n + 0.4)); let i = 1; while (i < R.length - 1 && C[i] < d) i++; const u = (d - C[i - 1]) / (C[i] - C[i - 1] || 1), dx = R[i][0] - R[i - 1][0], dz = R[i][1] - R[i - 1][1], l = Math.hypot(dx, dz) || 1, sd = k % 2 ? 1.5 : -1.5, [x, z] = snap(R[i - 1][0] + dx * u - dz / l * sd, R[i - 1][1] + dz * u + dx / l * sd); place(id, x, z); setMode(id, 'wait', { tgt: [x, z] }); return { id, x, z, with: false }; }); HM.n = 0; }
/* (2026-12-28) the way changed (she took another street, or the first line was drawn before the town's grid was read): whoever has not joined yet
   and is off the new one waits further along it instead */
let reT = 0; const off = (R, x, z) => { let b = 1e9; for (let i = 1; i < R.length; i++) { const ax = R[i - 1][0], az = R[i - 1][1], dx = R[i][0] - ax, dz = R[i][1] - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(ax + dx * u - x, az + dz * u - z)); } return b; };
function realign(R, dt) { if ((reT -= dt) > 0) return; reT = 1; const left = HM.L.filter(f => !f.with), lost = left.filter(f => off(R, f.x, f.z) > 7 && Math.hypot(f.x - dog.pos.x, f.z - dog.pos.z) > 9); if (!lost.length) return; let L = 0; for (let i = 1; i < R.length; i++) L += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (L < 24) return;
  left.forEach((f, k) => { if (!lost.includes(f)) return; const q = along(R, 12 + (L - 20) * (k + 0.5) / left.length, k % 2 ? 1.5 : -1.5), [x, z] = snap(q[0], q[1]); f.x = x; f.z = z; setMode(f.id, 'wait', { tgt: [x, z], speed: 5 }); }); }
S.questEnd = dt => { const T = Q(); if (!T) return; const on = !!S.homeOn && !S.indoor && T.isDone('q_mitten') && !T.isDone('q_home') && !T.RUN();
  if (!on) { if (HM.on) { HM.on = false; for (const f of HM.L) setMode(f.id, 'home'); HM.L = []; HM.shown = false; if (SH) { SH = null; S.camOut = null; S.camSnap = true; document.body.classList.remove('qhold'); } thread(dt, false); } return; }
  const R = NAV.route; if (!HM.on) { if (!R || R.length < 2 || S.cine || !(window.__walkhome && window.__walkhome.k > 0.3)) return; HM.on = true; line(R); }
  thread(dt, true); const p = dog.pos, W = window.__walkhome; if (R && R.length > 1 && !(W && W.ph === 'door')) realign(R, dt); const door = W && W.ph === 'door', dy = APT.doorYaw || 0, D = APT.door, fx = Math.sin(dy), fz = Math.cos(dy);
  for (const f of HM.L) { const F = FRIENDS.get(f.id); if (!F) continue; if (!f.with) { if (Math.hypot(F.x - p.x, F.z - p.z) < 6.5) { f.with = true; f.k = HM.n++; hop(f.id); sfx('chime', F.x, F.z); think('heart', 1.6); } else if (door && f.k === undefined) { f.with = true; f.k = HM.n++; } continue; }
    if (door) { const sd = f.k % 2 ? 1 : -1, j = f.k >> 1, [x, z] = f.seat || (f.seat = snap(D[0] + fx * (1.3 + j * 0.75) + fz * sd * (1.15 + j * 0.85), D[1] + fz * (1.3 + j * 0.75) - fx * sd * (1.15 + j * 0.85), 3)); setMode(f.id, 'wait', { tgt: [x, z], speed: 4 }); }
    else if (R && R.length > 1) { f.seat = null; const j = f.k >> 1, q = f.k % 2 ? along(R, -0.6 - j * 1.5, f.k % 4 === 1 ? 1.35 : -1.35) : along(R, 3.4 + j * 1.7, j % 2 ? 0.7 : -0.7); if (q) setMode(f.id, 'wait', { tgt: q, speed: Math.max(2.4, Math.min(10, dog.speed * 1.2 + 0.4)) }); if (Math.hypot(F.x - p.x, F.z - p.z) > 45) { const e = along(R, -6, 0); if (e) place(f.id, e[0], e[1]); } } }
  shot(dt, W, door, D, fx, fz); };
/* a place on her way: d metres on from where she is (or back), o to the side. Before the start of it, simply behind her */
function along(R, d, o) { const p = dog.pos; let bi = 1, bu = 0, bd = 1e9; for (let i = 1; i < R.length; i++) { const ax = R[i - 1][0], az = R[i - 1][1], dx = R[i][0] - ax, dz = R[i][1] - az, u = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(ax + dx * u - p.x, az + dz * u - p.z); if (q < bd) { bd = q; bi = i; bu = u; } }
  let i = bi, u = bu, L = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]) || 1, left = d; const dir = () => [(R[i][0] - R[i - 1][0]) / L, (R[i][1] - R[i - 1][1]) / L];
  if (d < 0) { const s = Math.sin(dog.yaw), c = Math.cos(dog.yaw); return [p.x + s * d - c * o, p.z + c * d + s * o]; }
  while (left > (1 - u) * L && i < R.length - 1) { left -= (1 - u) * L; i++; u = 0; L = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]) || 1; } u = Math.min(1, u + left / L); const [hx, hz] = dir(); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u - hz * o, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u + hx * o]; }
/* the breath before the bark: from across the pavement, all of them from behind, the door in the middle. Keys in the lock are heard over it (walkhome.js).
   It stays while she is asked to bark, and while the door opens. Hers to break off: a few steps away and it is back at her shoulder */
let SH = null; function shot(dt, W, door, D, fx, fz) { if (!door || HM.shown || !HM.n) { if (SH) { S.camOut = null; S.camEase = 1.2; SH = null; document.body.classList.remove('qhold'); } if (!door) HM.shown = false; return; }
  if (!SH) { if (W.pt < 0.5 || S.cine || S.camOut || dog.speed > 1.2) return; let r = 6.6; while (r > 3.4 && [0.4, 0.7, 1].some(k => solidAt(D[0] + fx * r * k, D[1] + fz * r * k, heightAt(D[0] + fx * r * k, D[1] + fz * r * k) + 0.8, 0.25))) r -= 0.4; SH = { t: 0, r, x: dog.pos.x, z: dog.pos.z }; document.body.classList.add('qhold');
    S.camOut = (c, d) => { SH && (SH.t += d); const t = SH ? SH.t : 0, e = Math.min(1, t / 6.5), y = heightAt(D[0], D[1]), k = SH ? SH.r : 6; c.position.set(D[0] + fx * (k - 0.5 * e) + fz * 0.5, y + 0.75 + 0.35 * e, D[1] + fz * (k - 0.5 * e) - fx * 0.5); clearView(c, D[0] + fx * 1.4, D[1] + fz * 1.4, 3); c.lookAt(D[0], y + 1.05 + 0.5 * e, D[1]); }; }
  if (W.opened) SH.o = (SH.o || 0) + dt; if (SH.o > 5 || Math.hypot(dog.pos.x - SH.x, dog.pos.z - SH.z) > 1.6) { HM.shown = true; S.camOut = null; S.camEase = 1.4; SH = null; document.body.classList.remove('qhold'); } }

/* the couch, after the last line: the ninth drawing. The story is told: the thread goes back on the needles */
export const hasMitten = () => !!(Q() && Q().isDone('q_mitten'));
export function couchArt() { const T = Q(); if (!T || !hasMitten()) return false; if (!T.QS.done.q_home) { T.QS.done.q_home = 'one'; T.save(); dispatchEvent(new CustomEvent('miko-quest', { detail: 'q_home' })); } show('q_home', 'It was never cold', { hold: 1.8 }); return true; }
window.__mikoWayHome = { HM, couchArt };
