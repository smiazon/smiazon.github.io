// DEAD SHIFT — four more things nobody would call a gun: a music box, a bubble pipe, a washing line and a fishing rod.
// toys.js runs them; how they look in the hand is in guns.js
import * as THREE from 'three';
import { shots } from './guns.js';
import { roundHealth } from './zombies.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const LIMP = ['move', 'attack', 'down', 'tear', 'dance', 'cold', 'fuse', 'scream', 'throw'];
const tough = (z) => z.kind === 'boss' || z.kind === 'bruiser', beat = () => Math.floor(performance.now() / 1000 * 12);
const free = (z) => !z.dead && !z.ghost && !z.outside && LIMP.includes(z.state);
const sees = (g, o, z) => g.level.sight(o.x, o.y, o.z, z.x, z.y + (z.crawler ? 0.3 : 1.2), z.z);
export const drawn = (k, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: shots()[k][0], transparent: true, depthWrite: false })); s.scale.setScalar(size); s.renderOrder = 5; s.k = k; return s; };
const flick = (s) => { s.material.map = shots()[s.k][beat() % 3]; };

let _rope; const ropeMat = () => _rope || (_rope = new THREE.MeshLambertMaterial({ color: 0xe8dcbc }));
let _bar; const barGeo = () => _bar || (_bar = new THREE.BoxGeometry(1, 1, 1));
const span = (m, a, b, w) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(w, w, a.distanceTo(b)); m.lookAt(b); };

export const MORE = {
  // ------------------------------------------------------------ the music box: they have to, and they are good at it
  waltz(o, f, def, shot) {
    const g = this.game, mouth = g.weapons.muzzleWorld(); g.audio.waltz(null, def.secs, 0.8); let n = 0;
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.16, v = B.copy(f).applyAxisAngle(UP, a).multiplyScalar(4.5 + (i % 3)).clone(); v.y += 0.6 + (i % 2) * 0.5; g.fx.card('note', mouth, 0.2 + (i % 3) * 0.05, 1.1, { v, grow: 0.5, rot: a }); }
    for (const z of g.zombies.list) { if (z.dead || z.ghost) continue; A.set(z.x - o.x, z.y + 1.1 - o.y, z.z - o.z); const d = A.length(); if (d > def.waltz || d > 2 && A.dot(f) / d < 0.55 || !sees(g, o, z)) continue; if (tough(z)) this.hit(z, def.last * 0.5, 'body', A.setY(0).normalize(), def, shot); if (this.dance(z, def.secs + (n % 5) * 0.13, def, shot)) n++; }
  },

  // ------------------------------------------------------------ off the ground: in a bubble, on a hook, or on the way down
  lift(z, o) {
    if (!free(z) || tough(z)) return false; const g = this.game; if (z.state === 'tear' && z.win) z.win.tearer = null; z.fromTear = false; if (z.state === 'cold') this.wash(z);
    z.state = 'aloft'; z.st = 0; z.vx = z.vz = z.kx = z.kz = 0; z.lift = o; o.v = o.v || new THREE.Vector3(); o.seen = new Set([z]); const roof = g.level.raycast(A.set(z.x, z.y + 0.3, z.z), UP, 6); o.top = z.y + Math.max(0.3, Math.min(o.h || 2.6, (roof ? roof.t + 0.3 : 6) - 2.1)); this.up.push({ z, o }); return true;
  },
  aloft(z, dt) {
    const g = this.game, L = g.level, o = z.lift; if (!o) { z.state = 'down'; z.st = 0; return; }
    if (o.kind === 'bubble') { z.y += (o.top - z.y) * Math.min(1, dt * 1.5); z.x += Math.sin(z.st * 1.3 + z.id) * dt * 0.12; if (z.st > o.secs) { this.burst(A.set(z.x, z.y + 1, z.z), 1.3); o.kind = 'fall'; o.v.set(0, 0, 0); } return; }
    if (o.kind !== 'fall') return; o.v.y -= 19 * dt; const n = { x: z.x + o.v.x * dt, z: z.z + o.v.z * dt }, sp = Math.hypot(o.v.x, o.v.z); let stop = false;
    if (sp > 0.2) { const w = L.raycast(A.set(z.x, z.y + 1, z.z), B.set(o.v.x, 0, o.v.z).normalize(), sp * dt + 0.4); if (w) { stop = sp > 6; n.x = z.x; n.z = z.z; o.v.x = o.v.z = 0; } } z.x = n.x; z.z = n.z; z.y += o.v.y * dt; if (sp > 6) this.bowl(z, o, o.v);
    const gy = L.groundAt(z.x, z.z, z.y + 0.6); if (z.y > gy && !stop && z.st < 6) return; z.y = Math.max(z.y, gy); if (!stop) z.y = gy; this.land(z, o);
  },
  /** whoever is in the way of somebody going past quickly */
  bowl(z, o, v) { const g = this.game; for (const q of g.zombies.list) { if (o.seen.has(q) || q.dead || q.ghost || Math.hypot(q.x - z.x, q.z - z.z) > 1.05 || Math.abs(q.y - z.y) > 1.7) continue; o.seen.add(q); const dir = B.set(v.x, 0, v.z).normalize().clone(); this.hit(q, o.bump || o.dmg * 0.5, 'body', dir, o.def, o.shot); g.fx.card('pow', A.set(q.x, q.y + 1.3, q.z), 0.9, 0.2); g.audio.toy('thud', q); if (!q.dead && !tough(q)) { this.floor(q); q.kx = dir.x * 14; q.kz = dir.z * 14; } } },
  land(z, o) {
    const g = this.game; z.lift = null; z.state = 'down'; z.st = 0; const at = A.set(z.x, z.y + 0.2, z.z).clone(); g.audio.toy('thud', at, 1.4); g.fx.card('smoke', at, 0.9, 0.45, { grow: 0.9, o: 0.7 }); g.fx.card('pow', at.clone().setY(z.y + 0.7), 1.3, 0.2);
    this.hit(z, o.end ? Math.max(o.dmg, z.hp + 1) : Math.max(o.dmg, roundHealth(g.round.n) * (o.part || 0.7)), 'body', B.set(o.v.x || Math.sin(z.yaw), 0, o.v.z || Math.cos(z.yaw)).normalize(), o.def, o.shot);
    for (const q of g.zombies.list) { if (q === z || q.dead || q.ghost || Math.hypot(q.x - z.x, q.z - z.z) > (o.r || 1.5) || Math.abs(q.y - z.y) > 1.4) continue; this.hit(q, o.dmg * 0.6, 'body', B.set(q.x - z.x, 0, q.z - z.z).normalize(), o.def, o.shot); if (!q.dead) this.floor(q); }
  },

  // ------------------------------------------------------------ the bubble pipe: blow one, and wait for somebody to walk into it
  bubble(t, i, dt) {
    const g = this.game, m = t.m, pr = t.pr; t.r = Math.min(pr.r, (t.r || 0.1) + dt * 1.3); m.scale.setScalar(t.r * 2 * (1 + Math.sin(t.t * 5 + i) * 0.04)); flick(m); t.vel.multiplyScalar(Math.max(0, 1 - dt * 1.5)); t.vel.y += (0.12 + Math.sin(t.t * 2 + i) * 0.1) * dt * 3;
    const slow = t.vel.length() < 1, floor = g.level.groundAt(m.position.x, m.position.z, m.position.y); if (slow && m.position.y > floor + 1.7) t.vel.y -= dt * 0.9; const r = this.fly(t, dt, 0); if (r?.wall) t.vel.addScaledVector(r.wall.normal, -1.5 * t.vel.dot(r.wall.normal));
    let z = r?.z; if (!z) z = g.zombies.list.find((q) => !q.dead && !q.ghost && !q.outside && q.state !== 'aloft' && Math.hypot(q.x - m.position.x, q.z - m.position.z) < t.r + 0.3 && m.position.y > q.y - 0.1 && m.position.y < q.y + 2.1);
    if (z && z.state !== 'aloft') { const at = m.position.clone(); this.gone(i); if (tough(z)) { this.burst(at, 0.9); this.hit(z, pr.dmg, 'body', B.copy(t.vel).setY(0).normalize(), t.def, t.shot); if (z.kind !== 'boss') { z.slow = 0.5; z.slowT = 2.5; } return; } const s = drawn('bubble', 1); g.scene.add(s); if (!this.lift(z, { kind: 'bubble', s, secs: pr.secs + Math.random() * 0.5, dmg: pr.dmg, part: pr.part, def: t.def, shot: t.shot })) { g.scene.remove(s); this.burst(at, 0.9); return; } g.audio.toy('blub', z); return; }
    if (t.t > 9 || this.list.filter((q) => q.kind === 'bubble').length > 16 && this.list.findIndex((q) => q.kind === 'bubble') === i) { this.burst(m.position.clone(), 0.7); this.gone(i); }
  },
  burst(at, size) { const g = this.game; g.audio.toy('bubpop', at); g.fx.card('burst', at, size, 0.22, { grow: 0.5 }); },

  // ------------------------------------------------------------ the washing line: peg them up. what happens to one of them happens to all of them
  peg(z, def, shot) {
    if (z.dead || z.kind === 'boss' || z.line) return; const g = this.game; let l = this.lines[this.lines.length - 1], last = l?.list[l.list.length - 1]; if (!l || l.done || l.t > 7 || l.list.length >= def.peg || last && Math.hypot(last.x - z.x, last.z - z.z) > 12) { l = { list: [], t: 0, tug: 0.6, def, shot: g.newShot(), spans: [], done: 0 }; this.lines.push(l); }
    l.list.push(z); z.line = l; l.t = 0; g.audio.toy('peg', z); if (l.list.length > 1) { const s = new THREE.Group(); s.a = new THREE.Mesh(barGeo(), ropeMat()); s.b = new THREE.Mesh(barGeo(), ropeMat()); s.add(s.a, s.b); s.wash = [0, 1].map((i) => { const q = drawn('wash' + (l.spans.length * 2 + i) % 3, 0.62); s.add(q); return q; }); g.scene.add(s); l.spans.push(s); } if (l.list.length >= def.peg) l.pull = 0.45;
  },
  share(z, dmg, src) { if (this.sharing) return; this.sharing = true; try { const l = z.line; for (const q of l.list) if (q !== z && !q.dead) this.hit(q, dmg * 0.6, 'body', src.dir || B.set(0, 0, 1), { id: 'line' }, l.shot); } finally { this.sharing = false; } },
  hang(l, dt) {
    const g = this.game, T = beat(); l.t += dt; if (l.pull > 0 && (l.pull -= dt) <= 0) { // the whole line comes in at once
      const live = l.list.filter((z) => !z.dead); let x = 0, zc = 0; for (const z of live) { x += z.x / live.length; zc += z.z / live.length; } this.sharing = true; for (const z of live) { const d = B.set(x - z.x, 0, zc - z.z), k = Math.min(16, d.length() * 5); d.normalize(); z.kx = d.x * k; z.kz = d.z * k; this.floor(z); this.hit(z, Math.max(l.def.snap, roundHealth(g.round.n) * 0.7), 'body', d.clone(), l.def, l.shot); } this.sharing = false; if (live.length) { g.fx.card('pow', A.set(x, live[0].y + 1.2, zc), 2, 0.26); g.audio.toy('yank', live[0]); } l.done = 0.001; }
    if (l.done) l.done += dt; if (l.t > 9 || l.done > 0.5 || l.list.every((z) => z.dead) && l.t > 0.6) { for (const s of l.spans) g.scene.remove(s); for (const z of l.list) if (z.line === l) z.line = null; g.endShot(l.shot); return false; }
    if ((l.tug -= dt) <= 0) { l.tug = 0.5; for (let i = 1; i < l.list.length; i++) { const a = l.list[i - 1], b = l.list[i], d = Math.hypot(b.x - a.x, b.z - a.z); if (a.dead || b.dead || d < 3.4) continue; const x = (b.x - a.x) / d, z = (b.z - a.z) / d; if (!tough(a)) { a.kx = x * 5; a.kz = z * 5; } if (!tough(b)) { b.kx = -x * 5; b.kz = -z * 5; } } } // they never agreed on where to go
    if (T === l.T) return true; l.T = T; const at = (z, v) => v.set(z.x, z.y + (z.dead ? 0.35 : z.crawler ? 0.5 : 1.45), z.z);
    l.spans.forEach((s, i) => { at(l.list[i], A); at(l.list[i + 1], B); const d = A.distanceTo(B); C.copy(A).add(B).multiplyScalar(0.5); C.y -= Math.max(0.05, 0.7 - d * 0.09); span(s.a, A, C, 0.022); span(s.b, C, B, 0.022); s.wash.forEach((q, k) => { q.position.lerpVectors(k ? C : A, k ? B : C, k ? 0.35 : 0.65); q.position.y -= 0.27; q.visible = d > 1; q.material.rotation = Math.sin(T * 0.7 + i + k * 2) * 0.16; }); }); return true;
  },

  // ------------------------------------------------------------ the fishing rod: hold on and swing them about, let go and they fly
  cast(o, f, def, shot) {
    const g = this.game, wall = g.level.raycast(o, f, def.hook), far = wall ? wall.t : def.hook; let best = null, bd = 1e9; for (const z of g.zombies.list) { if (z.dead || z.ghost || z.outside) continue; A.set(z.x - o.x, z.y + (z.crawler ? 0.3 : 1.2) - o.y, z.z - o.z); const t = A.dot(f); if (t < 0.4 || t > far + 0.5) continue; const off = B.copy(A).addScaledVector(f, -t).length(); if (off < 0.6 + t * 0.03 && t + off * 6 < bd && sees(g, o, z)) { bd = t + off * 6; best = z; } }
    this.letGo(); const line = new THREE.Mesh(barGeo(), ropeMat()); g.scene.add(line); this.reel = { line, t: 0, def, shot, z: null, end: B.copy(o).addScaledVector(f, Math.min(far, 14)).clone() }; g.audio.toy('cast'); if (!best) return;
    this.reel.end.set(best.x, best.y + 1.4, best.z); if (tough(best)) { this.hit(best, def.dmg, 'body', f.clone(), def, shot); const P = g.player, d = B.set(best.x - o.x, 0, best.z - o.z).normalize(); P.vel.x += d.x * 9; P.vel.z += d.z * 9; g.audio.toy('reel'); return; } // too heavy. it is you that moves
    if (this.lift(best, { kind: 'hook', dmg: def.dmg, bump: def.dmg, end: true, r: 2.4, def, shot })) { this.reel.z = best; this.reel.v = new THREE.Vector3(); g.audio.toy('reel'); g.input.rumble(0.5, 0.4, 120); }
  },
  fish(dt) {
    const g = this.game, R = this.reel; if (!R) return; R.t += dt; const W = g.weapons, z = R.z, on = z && !z.dead && z.state === 'aloft';
    if (on) {
      W.cool = Math.max(W.cool, 0.2); g.camera.getWorldDirection(B); const eye = g.camera.position, wall = g.level.raycast(eye, B, 4), d = Math.max(1.3, Math.min(3.4, wall ? wall.t - 0.5 : 9)), T = C.copy(eye).addScaledVector(B, d); T.y = Math.max(T.y - 1.15, g.level.groundAt(z.x, z.z, z.y + 0.4) + 0.05); T.y = Math.min(T.y, Math.max(z.lift.top, eye.y - 0.4));
      R.v.addScaledVector(A.set(T.x - z.x, T.y - z.y, T.z - z.z), Math.min(1, dt * 70 * 0.9)).multiplyScalar(Math.max(0, 1 - dt * 8)); const v = R.v.length(); if (v > 26) R.v.multiplyScalar(26 / v); z.x += R.v.x * dt; z.y += R.v.y * dt; z.z += R.v.z * dt; z.yaw += dt * (2 + R.v.x * 0.2); if (Math.hypot(R.v.x, R.v.z) > 4.5) this.bowl(z, z.lift, R.v); if ((R.beat = (R.beat || 0) - dt) < 0) { R.beat = 0.5; z.lift.seen = new Set([z]); }
      if (R.t > 0.18 && (!g.input.held('fire') || !g.inputEnabled || R.t > R.def.hold || W.def?.hook === undefined)) { const o = z.lift; g.camera.getWorldDirection(B); o.kind = 'fall'; o.v.copy(B).multiplyScalar(21).addScaledVector(R.v, 0.4); o.v.y += 3.2; o.seen = new Set([z]); z.st = 0; R.z = null; R.t = 0.3; g.audio.toy('cast'); g.player.shake(0.12); W.kick += 0.06; }
      R.end.set(z.x, z.y + 1.5, z.z);
    } else if (R.t > 0.42) return this.letGo();
    if (R.line) { A.copy(W.muzzleWorld()); if (!on && R.t > 0.2) R.end.lerp(A, Math.min(1, dt * 14)); span(R.line, A, R.end, 0.012); }
  },
  letGo() { const R = this.reel; if (!R) return; this.reel = null; this.game.scene.remove(R.line); if (R.z?.lift?.kind === 'hook') R.z.lift.kind = 'fall'; },

  more(dt) {
    this.fish(dt); this.lines = this.lines.filter((l) => this.hang(l, dt)); const g = this.game;
    this.up = this.up.filter(({ z, o }) => { const on = !z.dead && z.state === 'aloft' && z.lift === o; if (o.s) { if (on && o.kind === 'bubble') { o.s.position.set(z.x, z.y + 0.95, z.z); const k = Math.min(1, z.st * 5); o.s.scale.set(2.35 * k * (1 + Math.sin(z.st * 6) * 0.03), 2.35 * k * (1 - Math.sin(z.st * 6) * 0.03), 1); flick(o.s); } else { g.scene.remove(o.s); if (z.dead && o.kind === 'bubble') this.burst(o.s.position.clone(), 1.3); o.s = null; } } if (!on) z.lift = z.lift === o ? null : z.lift; return on; });
  },
  sweep() { const g = this.game; for (const { z, o } of this.up || []) if (o.s) g.scene.remove(o.s); for (const l of this.lines || []) for (const s of l.spans) g.scene.remove(s); if (this.reel) g.scene.remove(this.reel.line); this.up = []; this.lines = []; this.reel = null; },
};
