// Free skate. One body on wheels: push, pump, pop, flip, grab, grind, balance, bail. Everything else (letters, gaps, goals) listens to it.
import * as THREE from 'three';
import { onRamp, surf, edges, makeRail, nearRail, DX, DZ } from './solid.js';
import { buildRider } from './rider.js';
import { store } from './store.js';
import { pad } from './pad.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), D2R = Math.PI / 180, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), fmt = (n) => Math.round(n).toLocaleString('en-US');
export const FEEL = { push: 8.6, tuck: 11.2, acc: 7.5, roll: 0.16, gGround: 9.2, gAir: 14.5, pop: 4.7, popMax: 6.5, turn: 2.7, spin: 7.4, land: 58 };
const FLIPS = { '': ['Kickflip', 100, 0.42, 0, 0, 1], L: ['Heelflip', 100, 0.42, 0, 0, -1], R: ['Varial flip', 200, 0.5, 0, 0.5, 1], D: ['Pop shove-it', 100, 0.4, 0, 0.5, 0], U: ['Impossible', 250, 0.56, 1, 0, 0], UL: ['360 heelflip', 300, 0.6, 0, -1, -1], UR: ['360 flip', 300, 0.6, 0, 1, 1], DL: ['Hardflip', 250, 0.54, 0.25, 0.5, 1], DR: ['360 shove-it', 250, 0.54, 0, 1, 0] };
const TWICE = { Kickflip: ['Double kickflip', 300], Heelflip: ['Double heelflip', 300], 'Pop shove-it': ['540 shove-it', 350], Impossible: ['Double impossible', 450] };
const GRABS = { '': ['Indy', 100, ['R', 'toe']], L: ['Melon', 120, ['L', 'heel']], R: ['Mute', 120, ['L', 'toe']], U: ['Nosegrab', 120, ['L', 'nose']], D: ['Tailgrab', 120, ['R', 'tail']], UL: ['Japan', 180, ['L', 'toe']], UR: ['Crail', 180, ['R', 'noseR']], DL: ['Stalefish', 180, ['R', 'heel']], DR: ['Rocket', 200, ['B', 'nose', 'noseR']] };
const SPECIAL = { '': ["Director's cut", 2500], L: ['Jump cut', 2800], R: ['Long take', 2800], U: ['Match on action', 3200], D: ['Freeze frame', 3000] };
export const WORD = 'REPLAY';
export const goalsFor = (L) => [{ id: 's1', text: '10,000 points', score: 10000 }, { id: 's2', text: '35,000 points', score: 35000 }, { id: 'c1', text: 'An 8,000 combo', combo: 8000 }, { id: 'let', text: `Collect ${WORD}`, letters: true }, { id: 'tape', text: 'Find the tape', tape: true }, ...(L.gaps.length ? [{ id: 'gap', text: `Gap: ${[...L.gaps].sort((a, b) => b.pts - a.pts)[0].name}`, gap: [...L.gaps].sort((a, b) => b.pts - a.pts)[0].name }] : [])];
const saves = () => store.get('skate', {}) || {};
export const record = (id) => ({ goals: [], gaps: [], score: 0, combo: 0, ...(saves()[id] || {}) });
const keep = (id, r) => { const s = saves(); s[id] = r; store.set('skate', s); };

export function createSkate({ onEnd, onPause, onEdit, toast }) {
  let W = null, L = null, opts = null, R = null, rider = null, rails = [], letters = [], tape = null, fx, audio, camera, post, time = 0, left = 120, score = 0, done = false, live = false, bank = 0, marker = null, goals = [], rec = null, paused = false;
  const p = { pos: new V3(), prev: new V3(), d: new V3(0, 0, -1), n: new V3(0, 1, 0), v: 0, vel: new V3(), st: 'ground', fw: new V3(0, 0, -1), up: new V3(0, 1, 0), t: 0, spin: 0, spinV: 0, crouch: 0, charge: 0, flip: null, grab: null, vert: null, g: null, man: null, bal: 0, balV: 0, wall: null, bail: 0, fakie: false, lean: 0, push: 0, ramp: null, launch: new V3(), airT: 0, landT: 9, special: 0, spOn: null, safe: new V3(), safeYaw: 0, grindBuf: 0, revBuf: 0, popBuf: 0, over: false, coyote: 0, lipT: 9, manBuf: 0 };
  const combo = { list: [], base: 0, n: 0, used: new Map(), hold: 0 }; let stale = new Map();
  const keys = {}, hit = {}; let held = { x: 0, y: 0 };
  const el = Object.fromEntries(['time', 'score', 'spec', 'combo', 'bal', 'let', 'goal', 'pop', 'keys'].map((k) => [k, document.querySelector(`#s-${k}`)])), root = document.querySelector('#skate-hud'), cache = {}, set = (k, v) => { if (cache[k] !== v) { cache[k] = v; el[k].innerHTML = v; } };
  const HOT = new THREE.Color('#ffd27a').multiplyScalar(3), DUST = new THREE.Color('#e8e0ea');

  // ---- the ground
  const S = { y: -1e9, n: new V3(0, 1, 0), r: null };
  function under(x, y, z) { S.y = -1e9; S.r = null; S.n.copy(UP); for (const b of W.boxes) if (!b.bound && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y <= y && b.max.y > S.y) S.y = b.max.y; for (const r of W.ramps) if (y > r.min.y - 0.1 && onRamp(r, x, z) && surf.y <= y && surf.y >= S.y - 1e-3) { S.y = surf.y; S.r = r; S.n.set(surf.nx, surf.ny, surf.nz); } return S; }
  const N = new V3(), climb = { ux: 0, uz: 0 };
  // out of walls; leaves the normal in N
  // (up: the way a curved ramp climbs. The wall behind its coping may be right at your wheels)
  function walls(q, lip, up) {
    let any = false; const r = 0.26, L = up && up.ux > 0.6 ? -0.14 : r, R2 = up && up.ux < -0.6 ? -0.14 : r, T = up && up.uz > 0.6 ? -0.14 : r, B = up && up.uz < -0.6 ? -0.14 : r;
    for (const b of W.boxes) {
      if (b.max.y <= q.y + 0.3 || b.min.y >= q.y + 1.5 || b.max.y <= lip) continue; if (q.x <= b.min.x - L || q.x >= b.max.x + R2 || q.z <= b.min.z - T || q.z >= b.max.z + B) continue;
      const a = q.x - (b.min.x - L), c = b.max.x + R2 - q.x, e = q.z - (b.min.z - T), f = b.max.z + B - q.z, m = Math.min(a, c, e, f); N.set(0, 0, 0); if (m === a) { q.x -= a; N.x = -1; } else if (m === c) { q.x += c; N.x = 1; } else if (m === e) { q.z -= e; N.z = -1; } else { q.z += f; N.z = 1; } any = true;
    }
    for (const r2 of W.ramps) if (r2.max.y > q.y + 0.3 && r2 !== p.ramp && onRamp(r2, q.x, q.z) && surf.y > q.y + 0.34 && q.y + 1.5 > (r2.thin ? surf.y - r2.thin : r2.y0)) { const a = q.x - r2.min.x, c = r2.max.x - q.x, e = q.z - r2.min.z, f = r2.max.z - q.z, m = Math.min(a, c, e, f); N.set(0, 0, 0); if (m === a) { q.x = r2.min.x - 0.01; N.x = -1; } else if (m === c) { q.x = r2.max.x + 0.01; N.x = 1; } else if (m === e) { q.z = r2.min.z - 0.01; N.z = -1; } else { q.z = r2.max.z + 0.01; N.z = 1; } any = true; }
    return any;
  }
  function buildRails() {
    const l = W.rails.map((r) => ({ ...r, kind: 'rail' })), add = (a, k) => { const r = makeRail(a); r.kind = k; if (r.len > 0.3) l.push(r); };
    for (const b of W.boxes) { if (!b.solid || !['stone', 'ply', 'plaster', 'tile', 'snow', 'metal', 'brick'].includes(b.kind)) continue; const [x, z, w, d, h, y0] = b.solid, top = y0 + h; if (top > 7 || w * d > 1400) continue;
      for (const e of edges(x, z, w, d, top)) { const mx = (e[0] + e[3]) / 2, mz = (e[2] + e[5]) / 2, ox = Math.sign(mx - x) * (Math.abs(mx - x) > 0.01 ? 1 : 0), oz = Math.sign(mz - z) * (Math.abs(mz - z) > 0.01 ? 1 : 0); if (Math.abs(mx) > 31 || Math.abs(mz) > 31) continue; under(mx + ox * 0.25, top + 0.9, mz + oz * 0.25); const drop = top - S.y; if (drop < 0.24 || drop > 3) continue; under(mx - ox * 0.15, top + 0.9, mz - oz * 0.15); if (S.y > top + 0.05) continue; add(e, 'edge'); } }
    for (const r of W.ramps) { const y = r.max.y; if (r.type === 'quarter') { const ux = DX[r.dir], uz = DZ[r.dir], lx = r.x + ux * r.L / 2, lz = r.z + uz * r.L / 2, hw = (r.dir % 2 ? r.w : r.d) / 2; add([lx - uz * hw, y, lz + ux * hw, lx + uz * hw, y, lz - ux * hw], 'lip'); } else if (r.type === 'bowl') { const sx = r.cx === r.min.x ? 1 : -1, sz = r.cz === r.min.z ? 1 : -1; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI / 2, b = (i + 1) / 6 * Math.PI / 2; add([r.cx + sx * Math.cos(a) * r.L, y, r.cz + sz * Math.sin(a) * r.L, r.cx + sx * Math.cos(b) * r.L, y, r.cz + sz * Math.sin(b) * r.L], 'lip'); } } }
    return l;
  }

  // ---- the combo
  function trick(name, pts, quiet) { const u = combo.used.get(name) || 0, s = stale.get(name) || 0, v = Math.round(pts * [1, 0.75, 0.5, 0.25, 0.1][Math.min(4, u + (s >> 1))]); combo.used.set(name, u + 1); stale.set(name, s + 1); combo.list.push(name); combo.base += v; combo.n++; if (!quiet) audio.play('tick', { p: 1 + Math.min(12, combo.n) * 0.07 }); combo.hold = 0; draw(); return v; }
  const more = (v) => { combo.base += v; };
  function landCombo() {
    if (!combo.n) return; const pts = Math.round(combo.base * combo.n); score += pts; p.special = Math.min(1, p.special + pts / 9000); rec.combo = Math.max(rec.combo, pts); pop(`+${fmt(pts)}`, pts > 4000 ? 'big' : ''); audio.play(pts > 4000 ? 'done' : 'bank', { k: Math.min(6, pts / 1500 | 0) }); if (pts > 4000) post.u.punch.value = 1;
    check('combo', pts); check('score', score); clearCombo();
  }
  function clearCombo(lost) { if (lost && combo.n) { pop('Lost it', 'bad'); } combo.list = []; combo.base = 0; combo.n = 0; combo.used.clear(); combo.hold = 0; draw(); }
  function pop(t, c = '') { const e = document.createElement('div'); e.className = c; e.textContent = t; el.pop.appendChild(e); while (el.pop.children.length > 3) el.pop.firstChild.remove(); setTimeout(() => e.remove(), 1700); }
  function check(kind, v) { for (const g of goals) { if (rec.goals.includes(g.id)) continue; const ok = kind === 'score' ? g.score && v >= g.score && opts.timed : kind === 'combo' ? g.combo && v >= g.combo : kind === 'letters' ? g.letters : kind === 'tape' ? g.tape : g.gap === v && kind === 'gap'; if (!ok) continue; rec.goals.push(g.id); keep(opts.id, rec); toast('Goal', g.text); audio.play('star', { k: rec.goals.length }); drawGoals(); } }
  function gaps(from, to, air) { const box = (b, q) => q.x > b[0] && q.x < b[2] && q.z > b[1] && q.z < b[3] && q.y > (b[4] ?? -9) - 0.01 && q.y < (b[5] ?? 99); for (const g of L.gaps) { if ((g.air || 0) > air) continue; if ((box(g.a, from) && box(g.b, to)) || (g.both && box(g.b, from) && box(g.a, to))) { trick(g.name, g.pts); pop(g.name, 'gap'); if (!rec.gaps.includes(g.name)) { rec.gaps.push(g.name); keep(opts.id, rec); } check('gap', g.name); audio.play('stinger'); return; } } }

  // ---- moves
  const dirKey = () => (held.y > 0.5 ? 'U' : held.y < -0.5 ? 'D' : '') + (held.x < -0.5 ? 'L' : held.x > 0.5 ? 'R' : '');
  function toAir(v, vert) { p.st = 'air'; p.t = 0; p.airT = 0; p.vel.copy(v); p.fw.copy(p.d); p.up.copy(p.n); p.spin = 0; p.spinV = 0; p.vert = vert || null; p.launch.copy(p.pos); p.over = false; p.man = null; p.flip = null; p.grab = null; p.spOn = null; p.flips = 0; audio.roll(0); }
  function ollie() {
    const k = clamp(p.charge / 0.35, 0, 1), up = FEEL.pop + (FEEL.popMax - FEEL.pop) * k; p.charge = 0; audio.play('pop'); fx.puff(p.pos.clone().addScaledVector(p.n, 0.05), DUST, 4); p.popT = 0.26; p.olT = 0;
    if (p.st === 'grind') { const g = p.g; offGrind(); p.vel.y = Math.max(p.vel.y, 0) + up * 0.86; void g; return; }
    if (p.st === 'wall') { const w = p.wall; p.vel.copy(w.dir).multiplyScalar(w.v).addScaledVector(w.n, 4.2); p.vel.y = 5.4; p.d.copy(w.dir); p.n.copy(UP); trick('Wallie', 150); toAir(p.vel.clone()); return; }
    const vel = p.d.clone().multiplyScalar(p.v).addScaledVector(p.n, up); if (p.n.y < 0.75) { vel.copy(p.d).multiplyScalar(p.v + 0.6).addScaledVector(UP, up * 0.45).addScaledVector(p.n, 0.5); }
    const lip = p.ramp && p.ramp.type !== 'bank' && p.n.y < 0.6 && p.d.y > 0.5 ? lipOf() : null; if (combo.n === 0 || p.man) trick('Ollie', 25, true); toAir(vel, lip); p.d.y > 0.2 && 0;
  }
  const lipOf = () => { const r = p.ramp; onRamp(r, p.pos.x, p.pos.z, 0.05); return { ux: surf.ux, uz: surf.uz, y: r.max.y, r }; };
  function flip(again) {
    if (p.st !== 'air' || p.spOn) return; if (p.grab) return; const k = dirKey();
    if (p.special >= 1 && (keys.KeyK || keys.mr || pad.held.b)) { special(); return; }
    if (p.flip) { if (again && p.flip.t < p.flip.d * 0.75 && TWICE[p.flip.name]) { const [n, v] = TWICE[p.flip.name]; const i = combo.list.lastIndexOf(p.flip.name); if (i >= 0) { combo.list[i] = n; combo.base += v - 100; } p.flip.name = n; p.flip.k = 2; p.flip.d *= 1.5; audio.play('flip'); draw(); } return; }
    const [name, pts, d, rx, ry, rz] = FLIPS[k] || FLIPS['']; p.flip = { name, t: 0, d, rx, ry, rz, k: 1 }; trick(name, pts); audio.play('flip');
  }
  function special() { const [name, pts] = SPECIAL[dirKey()[0] || ''] || SPECIAL['']; p.spOn = { t: 0, d: 0.82, name }; p.flip = null; p.grab = null; trick(name, pts); p.special = 0; ctrl.slow = 0.45; audio.play('whoosh'); audio.play('trick', { k: 4 }); pop(name, 'gap'); }
  function grab() { if (p.st !== 'air' || p.flip || p.spOn || p.grab) return; const [name, pts, how] = GRABS[dirKey()] || GRABS['']; if (p.special >= 1 && (keys.KeyJ || keys.ml || pad.held.x)) { special(); return; } p.grab = { name, how, t: 0 }; trick(name, pts); audio.play('grab'); }
  // auto: nobody asked, but you are coming down along a rail or an edge
  function tryGrind(auto) {
    if (p.st !== 'air' || p.vel.y > (auto ? 1 : 4.6) || p.airT < (auto ? 0.16 : 0.05)) return false; if (auto && (p.vert || p.spOn || p.grab || p.railCd > 0 || (p.flip && p.flip.t < p.flip.d * 0.62))) return false; let best = null, bd = 1e9;
    for (const r of rails) { const [s, side, up] = nearRail(r, p.pos.x, p.pos.y, p.pos.z); if (auto ? r.kind === 'lip' || side > (r.kind === 'rail' ? 0.62 : 0.3) || up < -0.3 || up > 0.42 : side > 0.85 || up < -0.55 || up > 0.75) continue; const al = p.vel.x * r.dir.x + p.vel.z * r.dir.z; if ((r === p.lastR || (p.lastR && r.kind === p.lastR.kind && p.lastR.kind !== 'rail')) && p.railCd > 0) continue; if (Math.abs(al) > 0.5 && (al > 0 ? r.len - s : s) < 0.35) continue; const sp = Math.hypot(p.vel.x, p.vel.z); if (r.kind !== 'lip' && Math.abs(al) < sp * (auto ? (r.kind === 'rail' ? 0.72 : 0.93) : 0.25)) continue; const d = side + Math.abs(up) * 0.5 - (r.kind === 'rail' ? 0.25 : 0); if (d < bd) { bd = d; best = { r, s, al }; } }
    if (!best) return false; const { r, s } = best; let dir = Math.sign(best.al) || 1; const fa = Math.abs(p.fw.x * r.dir.x + p.fw.z * r.dir.z); if (r.kind === 'lip' && Math.abs(best.al) < 1) dir = Math.sign(p.fw.x * r.dir.x + p.fw.z * r.dir.z) || 1;
    const k = dirKey(), name = fa < 0.6 ? (k.includes('U') ? 'Noseslide' : k.includes('D') ? 'Tailslide' : 'Boardslide') : k === 'U' ? 'Nosegrind' : k === 'D' ? '5-0' : k.includes('U') ? 'Crooked grind' : k.includes('D') ? 'Smith grind' : '50-50';
    endAir(true); if (p.vert === null) gaps(p.launch, p.pos, p.airT); p.st = 'grind'; p.g = { r, s, dir, v: clamp(Math.max(Math.abs(best.al), 5.4, p.v * 0.7), 5.4, 12), name, slide: fa < 0.6 ? Math.sign(p.fw.x * -r.dir.z + p.fw.z * r.dir.x) || 1 : 0, t: 0 }; p.g.in = null; if (r.kind === 'lip') for (const q of [1, -1]) { under(p.pos.x - r.dir.z * q * 0.5, r.a.y + 0.1, p.pos.z + r.dir.x * q * 0.5); if (S.r && S.y < r.a.y - 0.15) p.g.in = new V3(-r.dir.z * q, 0, r.dir.x * q); } p.bal = (Math.random() - 0.5) * 0.2; p.balV = 0; trick(name, 100); audio.play('grindin'); sparks(9); p.vert = null; p.grindBuf = 0; return true;
  }
  function offGrind() { const g = p.g; p.lastR = g.r; p.railCd = 0.45; const sg = g.dir * g.v; p.pos.y += 0.05; p.d.set(g.r.dir.x * g.dir, 0, g.r.dir.z * g.dir).normalize(); p.n.copy(UP); p.v = g.v; toAir(new V3(g.r.dir.x * sg, Math.max(0.6, g.r.dir.y * sg), g.r.dir.z * sg)); if (g.r.kind === 'lip') { onto(g.r); } audio.grind(0); }
  // leaving a lip grind: tip back in to the curve
  function onto(r) { for (const s of [1, -1]) { const x = p.pos.x - r.dir.z * s * 0.4, z = p.pos.z + r.dir.x * s * 0.4; under(x, p.pos.y + 0.1, z); if (S.r && S.r.type !== 'bank' && S.y < p.pos.y - 0.2) { p.pos.x = p.pos.x - r.dir.z * s * 0.1; p.pos.z = p.pos.z + r.dir.x * s * 0.1; p.vert = { ux: r.dir.z * s, uz: -r.dir.x * s, y: S.r.max.y, r: S.r }; p.vel.x *= 0.4; p.vel.z *= 0.4; return; } } }
  function endAir(rail) {
    const k = Math.round(Math.abs(p.spin) / Math.PI); if (k > 0) { const deg = k * 180; combo.base += 100 * k * k * 0.5 + 50; combo.list.push(`${deg}`); if (k > 1) combo.n++; draw(); } if (p.flip && p.flip.t < p.flip.d * 0.58) return 'flip'; if (p.spOn && p.spOn.t < p.spOn.d * 0.7) return 'flip'; if (p.grab && !rail && p.grab.held) return 'grab'; p.flip = null; p.grab = null; p.spOn = null; return null;
  }
  function bail(why) { if (p.st === 'bail') return; p.st = 'bail'; p.bail = 0.001; p.g = null; p.man = null; p.wall = null; audio.grind(0); audio.roll(0); audio.play('bail'); fx.puff(p.pos.clone().add(new V3(0, 0.3, 0)), DUST, 12); p.special *= 0.4; clearCombo(true); if (p.vel.lengthSq() < 1) p.vel.copy(p.d).multiplyScalar(p.v); p.tum = Math.sign(Math.random() - 0.5); post.u.punch.value = 0.7; void why; shake = 0.5; }
  let shake = 0;
  function land() {
    // S holds the surface
    const n = S.n.clone(), vn = p.vel.dot(n), t = p.vel.clone().addScaledVector(n, -vn), sp = t.length(); const bad = endAir(false); p.pos.y = S.y; p.ramp = S.r;
    const fw = p.fw.clone().addScaledVector(n, -p.fw.dot(n)); if (fw.lengthSq() < 1e-3) fw.copy(t); fw.normalize(); const dir = sp > 0.6 ? t.clone().divideScalar(sp) : fw.clone(), a = Math.acos(clamp(fw.dot(dir), -1, 1)) / D2R, off = Math.min(a, 180 - a);
    if (bad || vn < -14.5 || (off > FEEL.land && sp > 2.5)) { p.n.copy(n); bail(bad || 'land'); return; }
    if (a > 90) p.fakie = !p.fakie; p.d.copy(dir); p.n.copy(n); p.v = Math.min(14.5, sp * (1 - off / 260)); p.st = 'ground'; p.landT = 0; p.crouch = clamp(-vn / 9, 0.3, 1); const wasV = p.vert; p.vert = null; audio.play('catch'); if (vn < -5) { fx.puff(p.pos.clone().addScaledVector(n, 0.05), DUST, 6); shake = Math.min(0.25, -vn * 0.02); }
    gaps(p.launch, p.pos, p.airT); p.fromVert = !!wasV || n.y < 0.8; if (combo.n) combo.hold = p.fromVert ? 0.55 : 0.32; if (p.revBuf > 0) revert(); if (p.manBuf > 0) manual(); if (n.y > 0.95) { p.safe.copy(p.pos); p.safeYaw = Math.atan2(-p.d.x, -p.d.z); }
  }
  function revert() { if (p.st !== 'ground' || p.landT > 0.4 || !p.fromVert) return; p.fromVert = false; p.revT = 0.3; p.fakie = !p.fakie; p.revBuf = 0; if (combo.n) { trick('Revert', 100); combo.hold = 0.8; } audio.play('scuff'); fx.puff(p.pos.clone(), DUST, 5); }
  function manual() { if (p.st !== 'ground' || p.man || p.v < 1.4) return; p.manBuf = 0; const nose = held.y > 0.4; p.man = { t: 0, nose, name: nose ? 'Nose manual' : 'Manual' }; p.bal = 0.12 * (Math.random() < 0.5 ? -1 : 1); p.balV = 0; trick(p.man.name, 60); }
  function balance(dt, inp, hard) { const early = clamp(((p.g || p.man || { t: 9 }).t - 0.7) / 1.2, 0, 1); p.balV += (p.bal * 3.6 * hard + (Math.random() - 0.5) * 5 + Math.sin(time * 2.1) * 0.7) * dt * (0.15 + 0.85 * early); p.balV += inp * 8.4 * dt; p.balV *= Math.exp(-2.6 * dt); p.bal += p.balV * dt; return Math.abs(p.bal) > 1; }

  const _s = new V3(); function sparks(n) { for (let i = 0; i < n; i++) fx.bit('spark', p.pos, _s.set(-p.d.x * 4 + (Math.random() - 0.5) * 3.4, 0.6 + Math.random() * 2.8, -p.d.z * 4 + (Math.random() - 0.5) * 3.4).clone(), HOT, 0.22 + Math.random() * 0.25, 0.32); }
  // nobody stays inside a solid: up if the top is near, or back to the last safe place
  let inT = 0; function free(h) {
    if (p.st === 'bail') { inT = 0; return; } let hit = null; for (const b of W.boxes) if (p.pos.x > b.min.x + 0.1 && p.pos.x < b.max.x - 0.1 && p.pos.z > b.min.z + 0.1 && p.pos.z < b.max.z - 0.1 && p.pos.y < b.max.y - 0.35 && p.pos.y + 0.8 > b.min.y && !b.bound) { hit = b; break; }
    if (!hit) { inT = 0; return; } inT += h; if (inT < 0.12) return; inT = 0; if (hit.max.y - p.pos.y < 1.2) { p.pos.y = hit.max.y + 0.02; return; } reset();
  }
  // ---- one small step
  const _a = new V3(), _b = new V3();
  function step(h) {
    if (p.st === 'ground') {
      const tuck = keys.Space || pad.held.a, turn = held.x, up = held.y > 0.3 && !p.man, down = held.y < -0.3 && !p.man; if (tuck) p.charge += h;
      // steer around the surface normal
      if (Math.abs(turn) > 0.1) { const rate = FEEL.turn * (1.1 - clamp(p.v / 26, 0, 0.45)) * (down ? 1.7 : 1) * (p.man ? 0.55 : 1); p.d.applyAxisAngle(p.n, -turn * rate * h); }
      const g = -FEEL.gGround * p.d.y; p.v += g * h; if (tuck && p.d.y < -0.15) p.v += 3.2 * h; // pump
      const flat = p.n.y > 0.9; if (up && flat && p.v < FEEL.push) p.v = Math.min(FEEL.push, p.v + FEEL.acc * h * (1 - (p.v / FEEL.push) * 0.55)); else if (tuck && flat && p.v > 3 && p.v < FEEL.tuck) p.v += 1.5 * h; if (down) p.v -= 11 * h * Math.sign(p.v);
      p.v -= (FEEL.roll + p.v * 0.012 + (p.man ? 0.25 : 0)) * h; if (p.v < 0) { if (p.n.y < 0.985 && !down) { p.v = -p.v; p.d.negate(); p.fakie = !p.fakie; } else p.v = 0; }
      if (p.man) { p.man.t += h; more(105 * h); if (balance(h, clamp(held.y, -1, 1) * -1 * (p.man.nose ? -1 : 1) || 0, 1 + p.man.t * 0.16) || p.v < 0.7) { if (p.bal > 0 || p.v < 0.7) { p.man = null; combo.hold = 0.12; } else bail('manual'); } }
      const px = p.pos.x, pz = p.pos.z, py = p.pos.y; p.pos.addScaledVector(p.d, p.v * h);
      const cr = p.ramp && p.ramp.type !== 'bank' && p.n.y < 0.9 && onRamp(p.ramp, px, pz, 0.05); if (cr) { climb.ux = surf.ux; climb.uz = surf.uz; }
      if (walls(p.pos, p.ramp && p.ramp.type !== 'bank' ? p.ramp.max.y + 0.05 : -9, cr ? climb : null)) { const k = p.d.dot(N); if (k < 0) { if (k < -0.75 && p.v > 5.5) { audio.play('bump'); if (p.v > 9.2) { p.vel.copy(p.d).multiplyScalar(-p.v * 0.3); bail('wall'); return; } } p.d.addScaledVector(N, -k * (k < -0.75 ? 1.9 : 1.02)); p.d.addScaledVector(p.n, -p.d.dot(p.n)); if (p.d.lengthSq() < 0.01) p.d.copy(N); p.d.normalize(); p.v *= k < -0.75 ? 0.45 : 1 + k * 0.4; } }
      under(p.pos.x, p.pos.y + 0.3 + p.v * h * 1.2, p.pos.z); const stick = 0.05 + p.v * h * 1.3, away = p.v * p.d.dot(S.n);
      const curved = S.r && S.r.type !== 'bank', drop = p.n.y > 0.95 && curved && S.n.y < 0.75 && p.v < 7.6 && S.y < p.pos.y + 0.05;
      if (drop) { onRamp(S.r, p.pos.x, p.pos.z); if (p.d.x * surf.ux + p.d.z * surf.uz < -0.25) { p.pos.x -= surf.ux * 0.12; p.pos.z -= surf.uz * 0.12; under(p.pos.x, p.pos.y + 0.1, p.pos.z); p.pos.y = S.y; p.n.copy(S.n); p.ramp = S.r; p.d.addScaledVector(p.n, -p.d.dot(p.n)).normalize(); p.v = Math.max(p.v, 2.4); return; } }
      if (S.y < p.pos.y - stick || away > 2.1) {
        const steep = p.n.y < 0.62 && p.ramp && p.ramp.type !== 'bank' && p.d.y > 0.35, lip = steep ? lipOf() : null; const v = p.d.clone().multiplyScalar(p.v); if (S.y > p.pos.y) p.pos.y = S.y; if (tuck && steep) v.y += 0.4; p.coyote = 0.12; const ch = p.charge; toAir(v, lip); p.charge = ch; if (lip) { p.pos.x -= lip.ux * 0.07; p.pos.z -= lip.uz * 0.07; }
        if (Math.hypot(px - p.pos.x, pz - p.pos.z) < 1e-6) p.pos.y = py; return;
      }
      p.pos.y = S.y; p.ramp = S.r; if (p.n.distanceToSquared(S.n) > 1e-8) { if (p.d.dot(S.n) < -0.72) { p.v *= 0.35; } p.n.copy(S.n); p.d.addScaledVector(p.n, -p.d.dot(p.n)).normalize(); }
      return;
    }
    if (p.st === 'air') {
      p.airT += h; p.vel.y -= FEEL.gAir * h * (Math.abs(p.vel.y) < 1.4 ? 0.8 : 1);
      if (p.vert) { const V = p.vert, o = p.vel.x * V.ux + p.vel.z * V.uz, want = p.over ? 2.6 : -0.3; p.vel.x += V.ux * (want - o); p.vel.z += V.uz * (want - o); }
      const sp = held.x * FEEL.spin * (keys.Space || pad.held.a ? 1.12 : 1); p.spinV = damp(p.spinV, sp, Math.abs(held.x) > 0.1 ? 7 : 3.2, h); p.spin += p.spinV * h; p.fw.applyAxisAngle(p.up, -p.spinV * h);
      _a.copy(p.pos); p.pos.addScaledVector(p.vel, h);
      const V2 = p.vert && onRamp(p.vert.r, p.pos.x - p.vert.ux * 0.3, p.pos.z - p.vert.uz * 0.3, 0.12) ? p.vert : null; // (past the end of the ramp its deck is a wall again)
      if (walls(p.pos, V2 ? V2.y + 0.05 : -9, V2)) { const k = p.vel.dot(N); if (k < 0) { if (p.grindBuf > 0 && Math.abs(k) < 8 && p.vel.y > -6 && Math.hypot(p.vel.x, p.vel.z) > 3) { wallride(); return; } p.vel.addScaledVector(N, -k * 1.25); if (-k > 7.5) { bail('wall'); return; } } }
      for (const k of ['x', 'z']) if (Math.abs(p.pos[k]) > 31.75) { p.pos[k] = Math.sign(p.pos[k]) * (Math.abs(p.pos[k]) > 31.98 ? 31.6 : Math.abs(p.pos[k])); if (p.vel[k] * p.pos[k] > 0) p.vel[k] *= -0.3; }
      if (p.pos.y < -3) { reset(); return; }
      under(p.pos.x, Math.max(_a.y, p.pos.y) + 0.05, p.pos.z);
      // the board leans to meet what is coming
      if (p.vel.y < 1.5) { const rise = p.pos.y - S.y; if (S.y > -100 && rise < 4) { _b.copy(p.up).lerp(S.n, 1 - Math.exp(-(rise < 1.4 ? 9 : 4) * h)).normalize(); p.up.copy(_b); } } else if (p.vert) { _b.set(-p.vert.ux, 0.35, -p.vert.uz).normalize(); p.up.lerp(_b, 1 - Math.exp(-3 * h)).normalize(); } else p.up.lerp(UP, 1 - Math.exp(-4 * h)).normalize(); p.fw.addScaledVector(p.up, -p.fw.dot(p.up)).normalize();
      if (p.grindBuf > 0 ? tryGrind() : tryGrind(true)) return;
      // let go of the turn and the board squares itself up for the ground
      if (!p.vert && p.vel.y < 0 && Math.abs(held.x) < 0.3 && S.y > -100 && p.pos.y - S.y < -p.vel.y * 0.3 + 0.2) { const hx = p.vel.x, hz = p.vel.z; if (hx * hx + hz * hz > 1) { const w = Math.atan2(hx, hz) - Math.atan2(p.fw.x, p.fw.z), a = Math.atan2(Math.sin(w), Math.cos(w)), to = Math.abs(a) > Math.PI / 2 ? a - Math.sign(a) * Math.PI : a, q = to * (1 - Math.exp(-11 * h)); p.fw.applyAxisAngle(p.up, q); p.spin -= q; p.spinV *= Math.exp(-9 * h); } }
      if (S.y >= p.pos.y - 0.001 && p.vel.dot(S.n) < 0.2) land();
      return;
    }
    if (p.st === 'grind') {
      const g = p.g, r = g.r; g.t += h; g.v = clamp(g.v - 0.5 * h - r.dir.y * g.dir * 9 * h, 4.2, 14); g.s += g.dir * g.v * h; more(165 * h); if (keys.Space || pad.held.a) p.charge += h;
      if (balance(h, held.x, 1 + g.t * 0.2)) { p.vel.set(r.dir.x * g.dir * g.v * 0.6, 1, r.dir.z * g.dir * g.v * 0.6); bail('grind'); return; }
      if (g.s < 0 || g.s > r.len) { // is there more of it round the corner?
        const end = g.s < 0 ? r.a : r.b, dx = r.dir.x * g.dir, dz = r.dir.z * g.dir; let nx = null; for (const q of rails) if (q !== r && q.kind === r.kind) for (const [e, dir] of [[q.a, 1], [q.b, -1]]) if (e.distanceToSquared(end) < 0.12 && (q.dir.x * dx + q.dir.z * dz) * dir > 0.72) nx = { q, dir }; if (nx) { g.r = nx.q; g.dir = nx.dir; g.s = nx.dir > 0 ? 0.01 : nx.q.len - 0.01; } else { p.pos.copy(end); offGrind(); return; }
      }
      p.pos.copy(g.r.a).addScaledVector(g.r.dir, g.s); p.d.set(g.r.dir.x * g.dir, g.r.dir.y * g.dir, g.r.dir.z * g.dir); p.n.copy(UP); p.v = g.v; return;
    }
    if (p.st === 'wall') { const w = p.wall; w.t += h; w.v = Math.max(3, w.v - 2.4 * h); w.vy -= 7.5 * h; p.pos.addScaledVector(w.dir, w.v * h); p.pos.y += w.vy * h; more(150 * h); _a.copy(p.pos).addScaledVector(w.n, -0.3); const on = W.boxes.some((b) => b.max.y > _a.y + 0.3 && b.min.y < _a.y + 0.5 && _a.x > b.min.x - 0.08 && _a.x < b.max.x + 0.08 && _a.z > b.min.z - 0.08 && _a.z < b.max.z + 0.08); _b.copy(p.pos); const hit = walls(p.pos, -9) && N.dot(w.n) < 0.9 && _b.distanceToSquared(p.pos) > 1e-4; under(p.pos.x, p.pos.y + 0.1, p.pos.z); if (hit || w.t > 1.1 || !on || S.y >= p.pos.y - 0.05) { p.d.copy(w.dir); p.n.copy(UP); toAir(w.dir.clone().multiplyScalar(w.v).addScaledVector(w.n, 1.6).setY(w.vy)); } return; }
    if (p.st === 'bail') { p.bail += h; p.vel.y -= 17 * h; p.vel.x *= Math.exp(-1.6 * h); p.vel.z *= Math.exp(-1.6 * h); p.pos.addScaledVector(p.vel, h); walls(p.pos, -9); under(p.pos.x, p.pos.y + 0.5, p.pos.z); if (p.pos.y < S.y) { p.pos.y = S.y; if (p.vel.y < -3) audio.play('land'); p.vel.y = Math.abs(p.vel.y) > 3 ? -p.vel.y * 0.25 : 0; if (S.n.y < 0.98) p.vel.addScaledVector(S.n, 6 * h); } if (p.bail > 1.25) reset(); }
  }
  function wallride() { const n = N.clone(), dir = p.vel.clone().setY(0); dir.addScaledVector(n, -dir.dot(n)); if (dir.lengthSq() < 0.5) dir.copy(p.fw).setY(0).addScaledVector(n, -p.fw.dot(n)); dir.normalize(); endAir(true); p.st = 'wall'; p.vert = null; p.wall = { n, dir, v: Math.max(5, Math.hypot(p.vel.x, p.vel.z) * 0.9), vy: clamp(p.vel.y, 0.8, 3), t: 0 }; p.grindBuf = 0; trick('Wallride', 200); audio.play('scuff'); }
  function reset(hard) { // back on your feet where you last stood safely, unless that spot is worse
    const q = hard && marker ? marker : { p: p.safe, y: p.safeYaw }; p.pos.copy(q.p); p.pos.y += 0.02; under(p.pos.x, p.pos.y + 0.5, p.pos.z); p.pos.y = S.y; p.d.set(-Math.sin(q.y), 0, -Math.cos(q.y)); if (!hard) { _a.set(-p.pos.x, 0, -p.pos.z).normalize(); if (_a.dot(p.d) < 0) p.d.copy(_a); } p.fw.copy(p.d); p.n.copy(UP); p.up.copy(UP); p.v = 0; p.vel.set(0, 0, 0); p.st = 'ground'; p.bail = 0; p.flip = p.grab = p.spOn = p.man = p.g = p.vert = p.wall = null; p.ramp = null; p.fakie = false; p.charge = 0; p.spin = 0; cam.yaw = Math.atan2(-p.d.x, -p.d.z); audio.play('board');
  }

  // ---- hands on keys
  const press = {
    Space() {}, flip: () => flip(!!p.flip), grab: () => grab(), grind: () => { p.grindBuf = 0.4; if (p.st === 'air') tryGrind(); }, man: () => { p.manBuf = 0.3; if (p.st === 'ground') { if (p.man) { p.man = null; combo.hold = 0.2; } else manual(); } }, rev: () => { p.revBuf = 0.25; revert(); },
    up: () => { if (p.st === 'air' && p.vert && p.airT > 0.12) p.over = true; }, mark: () => { if (p.st === 'ground' && !opts.timed) { marker = { p: p.pos.clone(), y: Math.atan2(-p.d.x, -p.d.z) }; toast('Marked', 'R brings you back here'); } }, back: () => { if (p.st !== 'bail') { clearCombo(true); reset(true); } },
  };
  function release() { if (done || paused) return; if (p.st === 'ground' || p.st === 'grind' || p.st === 'wall') ollie(); else if (p.st === 'air' && p.airT < 0.14 && p.coyote > 0 && p.charge > 0) { p.vel.y += p.vert ? 2.1 : FEEL.pop + (FEEL.popMax - FEEL.pop) * clamp(p.charge / 0.45, 0, 1) - Math.max(0, p.vel.y) * 0.5; p.coyote = 0; p.popT = 0.2; audio.play('pop'); } p.charge = 0; }
  const down = (e) => {
    if (!live || paused || (e.target.closest && e.target.closest('input'))) return; const k = e.code; if (k === 'Escape' || k === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); pause(); return; }
    if (opts.own && k === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); onEdit(); return; }
    if (e.repeat || keys[k]) return; pad.active = false; keys[k] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k)) e.preventDefault();
    if (k === 'KeyJ') press.flip(); if (k === 'KeyK') press.grab(); if (k === 'KeyL' || k === 'KeyF') press.grind(); if (k === 'ShiftLeft' || k === 'ShiftRight') press.man(); if (k === 'KeyE') press.rev(); if (k === 'KeyW' || k === 'ArrowUp') press.up(); if (k === 'KeyT') press.mark(); if (k === 'KeyR') press.back();
  }, upk = (e) => { const was = keys[e.code]; keys[e.code] = false; if (e.code === 'Space' && was && live) release(); }, md = (e) => { if (!live || paused) return; if (e.button === 0) { keys.ml = true; press.flip(); } if (e.button === 2) { keys.mr = true; press.grab(); } }, mu = (e) => { if (e.button === 0) keys.ml = false; if (e.button === 2) keys.mr = false; }, blur = () => { if (live && !paused && !done) pause(); };
  function pads() { if (!live || paused) return; if (pad.hit.start) { pause(); return; } if (pad.up.a) release(); if (pad.hit.x) press.flip(); if (pad.hit.b) press.grab(); if (pad.hit.y) press.grind(); if (pad.hit.lt || pad.hit.lb) press.man(); if (pad.hit.rb || pad.hit.rt) press.rev(); if (pad.hit.back) press.back(); if (pad.my > 0.6 && !(hit.my > 0.6)) press.up(); hit.my = pad.my; }
  function pause() { if (paused || done) return; paused = true; for (const k in keys) keys[k] = false; audio.roll(0); audio.grind(0); audio.setMode('pause'); onPause(); }

  // ---- camera: behind where you are going, above where you came from
  const cam = { yaw: 0, p: new V3(), look: new V3(), first: true };
  function film(dt) {
    const mv = p.st === 'ground' ? p.d : p.st === 'grind' ? p.d : p.st === 'wall' ? p.wall.dir : p.vel, h = Math.hypot(mv.x, mv.z), V = p.st === 'air' && p.vert, steep = (p.st === 'ground' && p.n.y < 0.72) || V;
    if (!steep && h > 0.25 && p.st !== 'bail' && (p.st !== 'air' || p.airT < 0.1 || Math.hypot(p.vel.x, p.vel.z) > 3)) { const y = Math.atan2(-mv.x, -mv.z), d = Math.atan2(Math.sin(y - cam.yaw), Math.cos(y - cam.yaw)); cam.yaw += d * (1 - Math.exp(-(p.st === 'grind' ? 3 : 4.2) * dt)); }
    if (V) { const y = Math.atan2(-V.ux, -V.uz), d = Math.atan2(Math.sin(y - cam.yaw), Math.cos(y - cam.yaw)); cam.yaw += d * (1 - Math.exp(-1.6 * dt)); }
    cam.yaw -= pad.lx * dt * 2.4; const k = V || steep ? 1 : 0; cam.k = damp(cam.k || 0, k, 2.4, dt); const dist = 4.5 + p.v * 0.09 + cam.k * 1.5, up = 1.95 + cam.k * 1.2; _a.set(p.pos.x + Math.sin(cam.yaw) * dist, p.pos.y + up, p.pos.z + Math.cos(cam.yaw) * dist); _b.set(p.pos.x, p.pos.y + 1.05 - cam.k * 0.35, p.pos.z);
    // keep the wall out of the way
    const o = _b.clone(), d = _a.clone().sub(o), l = d.length(); d.divideScalar(l); let t = l; for (const b of W.boxes) { if (b.bound) continue; const inv = ray(o, d, b); if (inv < t) t = inv; } _a.copy(o).addScaledVector(d, Math.max(0.9, t - 0.3)); under(_a.x, _a.y + 3, _a.z); if (S.r && _a.y < S.y + 0.4) _a.y = S.y + 0.4;
    const f = cam.first ? 1 : 1 - Math.exp(-(t < l - 0.2 ? 14 : 8.5) * dt); cam.p.lerp(_a, f); cam.look.lerp(_b, cam.first ? 1 : 1 - Math.exp(-13 * dt)); cam.first = false; camera.position.copy(cam.p); shake = damp(shake, 0, 6, dt); if (settings.motion && shake > 0.01) { camera.position.x += (Math.random() - 0.5) * shake * 0.2; camera.position.y += (Math.random() - 0.5) * shake * 0.2; } camera.up.copy(UP); camera.lookAt(cam.look); camera.fov = damp(camera.fov, 58 + p.v * 0.9 + (p.st === 'air' ? 3 : 0), 5, dt); camera.updateProjectionMatrix();
  }
  function ray(o, d, b) { let a = 0, c = 1e9; for (const k of ['x', 'y', 'z']) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < b.min[k] || o[k] > b.max[k]) return 1e9; continue; } let q = (b.min[k] - o[k]) / d[k], w = (b.max[k] - o[k]) / d[k]; if (q > w) { const s = q; q = w; w = s; } if (q > a) a = q; if (w < c) c = w; if (c < a) return 1e9; } return a <= 0 ? 1e9 : a; }
  let settings = { motion: true };

  // ---- what you see on the glass
  function draw() { const l = combo.list, t = l.length > 7 ? ['…', ...l.slice(-7)] : l; set('combo', combo.n ? `<b>${t.join(' + ')}</b><span>${fmt(combo.base)}<i>×</i>${combo.n}</span>` : ''); }
  function drawGoals() { if (opts.own) { set('goal', ''); return; } const n = goals.filter((g) => rec.goals.includes(g.id)).length, g = goals.find((q) => !rec.goals.includes(q.id)); set('goal', `<li>${g ? g.text : 'Every goal done'}</li><li class="n">${n} of ${goals.length}</li>`); }
  function hudf() {
    set('score', fmt(score)); if (opts.timed) { const t = Math.max(0, Math.ceil(left)); set('time', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); el.time.classList.toggle('hot', t <= 10); } else set('time', opts.own ? opts.name : 'Session');
    el.spec.style.setProperty('--k', p.special.toFixed(3)); el.spec.classList.toggle('full', p.special >= 1); if (combo.n && (p.st === 'grind' || p.man)) { const b = `${fmt(combo.base)}`; if (cache.cb !== b) { cache.cb = b; draw(); } }
    const bal = p.st === 'grind' || p.man; el.bal.classList.toggle('on', !!bal); if (bal) { el.bal.classList.toggle('v', !!p.man); el.bal.style.setProperty('--b', p.bal.toFixed(3)); }
    const s = letters.length ? [...WORD].map((c, i) => `<i class="${letters[i].got ? 'on' : ''}">${c}</i>`).join('') : ''; set('let', s);
  }

  // ---- things to find
  function letterMesh(ch, col) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.font = 'italic 900 220px "SF Pro Display", -apple-system, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 34; x.strokeStyle = '#14121f'; x.strokeText(ch, 124, 138); x.fillStyle = '#fff6e2'; x.fillText(ch, 124, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3 })), m2 = m.clone(), r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.67, 40), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2), side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); m2.rotation.y = Math.PI; g.add(m, m2, r); return g; }
  const extra = new THREE.Group();
  const ctrl = {
    slow: 0,
    use(o) { opts = o; },
    enter(c, again) {
      const cam0 = again && !cam.first ? { ...cam, p: cam.p.clone(), look: cam.look.clone() } : null; void cam0;
      W = c.world; L = W.layout; R = c; fx = c.fx; audio = c.audio; camera = c.camera; post = c.post; settings = c.settings; if (rider) rider.root.removeFromParent();
      rider = buildRider(`#${c.palette.color(0, 0.72, 0.6).getHexString()}`, c.profile.wrap || 'plain'); c.scene.add(rider.root); extra.clear(); c.scene.add(extra); rails = buildRails(); goals = opts.own ? [] : goalsFor(L); rec = record(opts.id);
      letters = (L.letters || []).map(([x, y, z], i) => { const m = letterMesh(WORD[i], W.pal[5]); m.position.set(x, y, z); extra.add(m); return { m, got: false, y }; }); tape = null;
      if (L.tape && !rec.goals.includes('tape')) { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.12), new THREE.MeshStandardMaterial({ color: '#1b1b26', roughness: 0.4 })), l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.13), new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffcf72', emissiveIntensity: 0.6 })); l.position.y = 0.06; g.add(b, l); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 14).rotateX(Math.PI / 2), l.material); w.position.set(s * 0.16, -0.08, 0); g.add(w); } g.position.set(...L.tape); extra.add(g); tape = g; }
      const [sx, sz, yaw, sy] = L.start; under(sx, sy ? sy + 1 : 9, sz); p.safe.set(sx, S.y, sz); p.safeYaw = yaw; marker = { p: p.safe.clone(), y: yaw }; score = 0; left = 120; done = false; paused = false; time = 0; p.special = 0; stale = new Map(); clearCombo(); el.pop.innerHTML = ''; for (const k in cache) delete cache[k]; reset(true); cam.first = true; camera.fov = 60; drawGoals(); root.classList.add('active'); root.classList.toggle('own', !!opts.own); live = true; audio.setMode('skate'); hudf(); film(0.016);
    },
    leave() { live = false; paused = false; root.classList.remove('active'); if (rider) { rider.root.removeFromParent(); rider = null; } extra.removeFromParent(); audio.roll(0); audio.grind(0); },
    pause, resume() { paused = false; audio.setMode('skate'); }, get paused() { return paused; }, get live() { return live; },
    finish() { done = true; landCombo(); rec.score = Math.max(rec.score, opts.timed ? score : 0); keep(opts.id, rec); live = false; audio.roll(0); audio.grind(0); root.classList.remove('active'); onEnd({ skate: true, id: opts.id, own: opts.own, name: opts.name, timed: opts.timed, score: Math.round(score), best: rec.score, combo: rec.combo, goals: goals.map((g) => ({ text: g.text, ok: rec.goals.includes(g.id) })), letters: letters.filter((l) => l.got).length }); },
    frame(dt) {
      if (!W || !rider) return; if (paused) { film(0.0001); return; } pads(); const real = dt; if (ctrl.slow > 0) dt *= ctrl.slow; time += dt; held.x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) || pad.mx; held.y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) || pad.my; if (!live) { held.x = held.y = 0; }
      for (const k of ['railCd', 'grindBuf', 'revBuf', 'manBuf', 'coyote', 'popT', 'revT']) p[k] = Math.max(0, (p[k] || 0) - dt); p.landT += dt; if ((keys.KeyL || keys.KeyF || pad.held.y) && p.st === 'air') p.grindBuf = Math.max(p.grindBuf, 0.05);
      const n = Math.max(1, Math.ceil(dt / 0.0056)); for (let i = 0; i < n; i++) step(dt / n); free(dt);
      if (p.flip) { p.flip.t += dt; if (p.flip.t >= p.flip.d) { p.flip = null; audio.play('board'); } } if (p.grab) { p.grab.t += dt; const on = keys.KeyK || keys.mr || pad.held.b; p.grab.held = on; if (on) more(130 * dt); else if (p.grab.t > 0.16) p.grab = null; } if (p.spOn) { p.spOn.t += dt; if (p.spOn.t >= p.spOn.d) { p.spOn = null; ctrl.slow = 0; audio.play('catch'); } } else ctrl.slow = 0;
      if (p.st === 'ground' && combo.n && !p.man) { combo.hold -= dt; if (combo.hold <= 0 && p.landT > 0.08) landCombo(); }
      if (opts.timed && live) { const was = left; left -= real; if (left < 10 && left > 0 && Math.ceil(left) !== Math.ceil(was)) audio.play('tick', { p: 1 + (10 - left) * 0.05 }); if (left <= 0 && (!combo.n || left < -14)) { ctrl.finish(); return; } }
      for (const [i, l] of letters.entries()) if (!l.got) { l.m.rotation.y = time * 1.7 + i; l.m.position.y = l.y + Math.sin(time * 2 + i) * 0.1; if (Math.hypot(l.m.position.x - p.pos.x, l.m.position.z - p.pos.z) < 1.15 && Math.abs(l.y - p.pos.y - 0.8) < 1.5) { l.got = true; l.m.visible = false; score += 250; fx.ring(l.m.position.clone(), UP, W.pal[5], 1.6, 0.5); audio.play('letter', { k: letters.filter((q) => q.got).length }); if (letters.every((q) => q.got)) check('letters'); } }
      if (tape && tape.visible) { tape.rotation.y = time * 1.5; if (tape.position.distanceTo(_a.set(p.pos.x, p.pos.y + 0.7, p.pos.z)) < 1.4) { tape.visible = false; fx.ring(tape.position.clone(), UP, W.pal[5], 2, 0.6); audio.play('stinger'); check('tape'); } }
      show(dt); film(dt); hudf();
    },
    p, combo, keys, press, release, get rails() { return rails; }, get score() { return score; }, set left(v) { left = v; }, get goalList() { return goals.map((g) => [g.text, rec.goals.includes(g.id)]); }, get left() { return left; }, reset, under: (x, y, z) => ({ ...under(x, y, z) }), get opts() { return opts; }, rider: () => rider, setHeld: null,
  };
  // put the body where the physics says it is
  const bx = new V3(), by = new V3(), bz = new V3(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(); let vis = new THREE.Quaternion();
  function show(dt) {
    const air = p.st === 'air', g = p.st === 'grind' ? p.g : null; by.copy(air ? p.up : p.st === 'wall' ? p.wall.n : p.n); if (p.st === 'wall') by.lerp(UP, 0.18).normalize(); bz.copy(air ? p.fw : p.st === 'wall' ? p.wall.dir : p.d); if (p.fakie && !air) bz.negate(); if (g) { by.addScaledVector(p.d, -by.dot(p.d)); if (g.in) by.addScaledVector(g.in, 0.3); by.normalize(); } if (g && g.slide) bz.applyAxisAngle(by, g.slide * Math.PI / 2); if (p.revT > 0) bz.applyAxisAngle(by, (p.revT / 0.3) * Math.PI); bz.negate(); bx.crossVectors(by, bz).normalize(); bz.crossVectors(bx, by); mtx.makeBasis(bx, by, bz); q.setFromRotationMatrix(mtx);
    if (air && p.airT < 0.02 || cam.first) vis.copy(q); vis.slerp(q, 1 - Math.exp(-(air ? 30 : 20) * dt)); const r = rider; r.root.position.copy(p.pos); if (g) { r.root.position.y += g.slide ? 0.0 : 0.02; if (g.in) r.root.position.addScaledVector(g.in, 0.06); } r.root.quaternion.copy(vis);
    const on = p.st === 'ground', tuck = keys.Space || pad.held.a, push = on && held.y > 0.3 && p.v < FEEL.push * 0.96 && !p.man && p.n.y > 0.9 && !tuck; p.push = push || (p.push > 0.02 && on && !tuck && p.v > 0.5) ? (p.push + dt * (1.05 + p.v * 0.05)) % 1 || 0.001 : 0; if (!push && p.push < 0.06) p.push = 0; p.crouch = damp(p.crouch, tuck ? 0.95 : 0, p.landT < 0.4 ? 5 : 11, dt); p.lean = damp(p.lean, on ? held.x * -clamp(p.v / 9, 0, 1) * 0.36 : 0, 7, dt);
    let f = null; if (p.flip) { const u = clamp(p.flip.t / p.flip.d, 0, 1), e = clamp((u - 0.06) / 0.78, 0, 1), k = p.flip.k; f = { rx: p.flip.rx * e * TAU * k, ry: p.flip.ry * e * TAU * k, rz: p.flip.rz * e * TAU * k, u, big: 0 }; } else if (p.spOn) { const u = p.spOn.t / p.spOn.d, e = u * u * (3 - 2 * u); f = { rx: e * TAU * 2, ry: e * TAU * 3, rz: 0, u, big: 1 }; }
    // an ollie: the nose snaps up, the front foot drags it level, and it tips forward a touch on the way down
    p.olT = air ? (p.olT ?? 9) + dt : 9; const o = p.olT, pop = !air || p.vert ? 0 : o < 0.07 ? o / 0.07 * 0.66 : o < 0.24 ? 0.66 - (o - 0.07) / 0.17 * 0.66 : o < 0.62 ? -0.16 * Math.sin((o - 0.24) / 0.38 * Math.PI) : 0, nose = p.man ? (p.man.nose ? -0.3 : 0.3) - p.bal * 0.1 : g ? (g.name === '5-0' || g.name === 'Tailslide' ? 0.24 : g.name === 'Nosegrind' || g.name === 'Noseslide' ? -0.24 : 0) : pop;
    const vy = air ? p.vel.y : 0, high = air ? clamp(1 - Math.abs(vy - 0.6) / 5.2, 0, 1) : 0, hum = Math.sin(time * 9.3) * 0.05 + Math.sin(time * 5.1) * 0.04, still = on && p.v < 0.35 && !tuck && held.y < 0.3 && p.n.y > 0.97, land = on ? clamp(1 - p.landT / 0.3, 0, 1) * 0.35 : 0;
    r.pose({ crouch: p.st === 'bail' ? 0.4 : p.grab ? 0.92 : air ? 0.22 + high * 0.55 + (p.flip ? 0.1 : 0) : g ? 0.42 + hum * 0.4 : p.man ? 0.35 : still ? 0 : clamp(0.16 + p.crouch * 0.8 + land + clamp(p.v / 14, 0, 0.8) * 0.18 + Math.abs(p.lean) * 0.5, 0, 1.05), tuck: air ? (p.grab ? 1 : high * 0.85) : 0, stand: still ? 1 : 0, air, vy, lean: p.lean, turn: on ? -held.x : 0, twist: air ? clamp(-p.spinV * 0.16, -1, 1) : on && tuck ? held.x * 0.7 : 0, push: p.push, wob: g ? p.bal + hum : p.man ? p.bal * 0.35 + hum * 0.5 : 0, arms: g || p.man ? 0.95 : air ? 0.6 + high * 0.3 : p.st === 'wall' ? 0.8 : still ? 0 : 0.14 + p.v * 0.03 + Math.abs(p.lean) * 1.3 - p.crouch * 0.1, nose, grab: p.grab ? p.grab.how : null, flip: f, slide: g ? g.slide : 0, bail: p.st === 'bail' ? 1 : 0, down: p.st === 'bail' ? clamp((p.bail - 0.42) * 3.2, 0, 1) : 0, look: on ? -held.x * 0.3 : 0 }, Math.max(0.001, dt));
    // a fall: over the front, on to the side, and flat
    if (p.st === 'bail') { const u = clamp(p.bail / 0.55, 0, 1), e = u * u * (3 - 2 * u); r.body.position.set(0, 0.42 * Math.sin(u * Math.PI) + e * 0.15, -e * 0.5); r.body.rotation.set(-e * 1.5, 0, p.tum * Math.sin(u * Math.PI) * 0.5); r.deck.position.set(p.tum * Math.min(p.bail, 0.9) * 2.2, 0.1 + Math.abs(Math.sin(p.bail * 5)) * 0.5 * Math.max(0, 1 - p.bail * 1.2), -p.bail * 1.2); const z = Math.min(p.bail, 0.8); r.deck.rotation.set(0, z * 4, z / 0.8 * TAU * 2); } else { r.body.position.set(0, 0, 0); r.body.rotation.set(0, 0, 0); }
    audio.roll(on ? clamp(p.v / 10, 0, 1.2) : 0); audio.grind(g ? 1 : 0, g && g.r.kind !== 'rail' ? 1 : 0); if (g && Math.random() < dt * 50) sparks(2); if (on && p.v > 4 && Math.random() < dt * p.v * 0.35) fx.puff(p.pos.clone().addScaledVector(p.d, -0.4), DUST, 1);
  }
  window.addEventListener('keydown', down); window.addEventListener('keyup', upk); window.addEventListener('mousedown', md); window.addEventListener('mouseup', mu); window.addEventListener('blur', blur);
  return ctrl;
}
