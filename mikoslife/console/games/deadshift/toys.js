// DEAD SHIFT — the guns that don't shoot bullets: gumballs, records, snow globes, a jack in the box, a carpet sweeper, a glove on a
// spring and a typewriter that spells. What each one does once it has left your hands. (How they look in the hand: guns.js)
import * as THREE from 'three';
import { ps2 } from './ps2.js';
import { roundHealth } from './zombies.js';
import { MORE, drawn } from './toybox.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const GUM = [0xd8483a, 0xe8b03c, 0x4a9a8c, 0xe88aa0, 0xf0e4c4], ICE = [0.62, 0.95, 1.55], PINK = [1.5, 0.62, 0.86];
const stuck = (z) => z.dead || z.ghost || z.state === 'aloft' || z.state === 'rise' && z.y < z.gy - 0.8;
const tough = (z) => z.kind === 'boss' || z.kind === 'bruiser';

/** the shapes and paints, made once and used by every map after that */
let _k; function kit() {
  if (_k) return _k; const L = (c, kind, o = {}) => ps2(new THREE.MeshPhongMaterial({ color: c, shininess: 30, specular: 0x4a4a44, ...o }), false, { kind });
  const M = { red: L(0xc23a2c, 'card'), cream: L(0xe8dcbc, 'card'), teal: L(0x2f7a78, 'card'), wood: L(0x8a5a30, 'wood'), black: L(0x1c1a1e, 'clay', { shininess: 80, specular: 0x9a9aa0 }), skin: L(0xe0aa84, 'clay'), fluff: L(0x8a847c, 'felt'), snow: L(0xf2f4f4, 'felt'), brass: L(0xd8a848, 'tin'), glass: new THREE.MeshPhongMaterial({ color: 0xbfe4f0, transparent: true, opacity: 0.34, shininess: 120, specular: 0xffffff, depthWrite: false }) };
  _k = { M, gum: GUM.map((c) => L(c, 'clay', { shininess: 90, specular: 0xbababa })), ball: new THREE.SphereGeometry(0.062, 14, 10), one: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 16, 12), cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cone: new THREE.ConeGeometry(1, 1, 14), tor: new THREE.TorusGeometry(1, 0.16, 6, 20) }; return _k;
}
const put = (g, geo, mat, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const MAKE = {
  bubble: () => drawn('bubble', 0.2),
  gum: (k) => new THREE.Mesh(k.ball, k.gum[Math.floor(Math.random() * k.gum.length)]),
  disc: (k) => { const g = new THREE.Group(); put(g, k.cyl, k.M.black, 0, 0, 0, 0.17, 0.012, 0.17); put(g, k.cyl, k.M.red, 0, 0, 0, 0.06, 0.016, 0.06); put(g, k.one, k.M.cream, 0.035, 0.009, 0, 0.03, 0.002, 0.012); return g; },
  globe: (k) => { const g = new THREE.Group(); put(g, k.sph, k.M.glass, 0, 0.05, 0, 0.1).renderOrder = 4; put(g, k.cyl, k.M.wood, 0, -0.05, 0, 0.075, 0.05, 0.075); put(g, k.sph, k.M.snow, 0, -0.01, 0, 0.075, 0.03, 0.075); put(g, k.one, k.M.red, 0, 0.035, 0, 0.05, 0.045, 0.045); put(g, k.cone, k.M.snow, 0, 0.08, 0, 0.045, 0.04, 0.045, 0, 0.785, 0); return g; },
  fluff: (k) => { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.1 : 0; put(g, k.sph, k.M.fluff, Math.cos(a) * r, Math.sin(a * 1.7) * r, Math.sin(a) * r, 0.12 + (i % 3) * 0.02); } put(g, k.one, k.M.red, 0.12, 0.1, 0.04, 0.05, 0.05, 0.012, 0.4, 0.6, 0.2); return g; },
  jack: (k) => { const g = new THREE.Group(), M = k.M, S = 0.3; put(g, k.one, M.teal, 0, S / 2, 0, S, S, S); for (const [x, z, r] of [[0, S / 2, 0], [0, -S / 2, 0], [S / 2, 0, 1.571], [-S / 2, 0, 1.571]]) put(g, k.one, M.cream, x, S / 2, z, 0.17, 0.17, 0.012, 0, r, 0.785); for (const x of [-1, 1]) for (const z of [-1, 1]) put(g, k.one, M.red, x * S / 2, S / 2, z * S / 2, 0.03, S + 0.01, 0.03);
    const crank = g.crank = new THREE.Group(); crank.position.set(S / 2 + 0.02, S / 2, 0); put(crank, k.cyl, M.brass, 0.02, 0, 0, 0.012, 0.05, 0.012, 0, 0, 1.571); put(crank, k.one, M.brass, 0.045, 0.04, 0, 0.014, 0.09, 0.014); put(crank, k.sph, M.red, 0.07, 0.08, 0, 0.026); g.add(crank);
    const lid = g.lid = new THREE.Group(); lid.position.set(0, S, -S / 2); put(lid, k.one, M.red, 0, 0.012, S / 2, S + 0.03, 0.026, S + 0.03); g.add(lid);
    const doll = g.doll = new THREE.Group(); doll.position.set(0, S * 0.5, 0); for (let i = 0; i < 6; i++) put(doll, k.tor, M.brass, 0, i * 0.055, 0, 0.055, 0.055, 0.055, 1.571); const h = g.head = new THREE.Group(); h.position.y = 0.4; put(h, k.sph, M.skin, 0, 0, 0, 0.1); put(h, k.cone, M.red, 0, 0.14, 0, 0.07, 0.18, 0.07); put(h, k.sph, M.cream, 0, 0.23, 0, 0.028); put(h, k.tor, M.cream, 0, -0.09, 0, 0.085, 0.085, 0.16, 1.571);
    for (const s of [-1, 1]) put(h, k.cyl, M.black, s * 0.038, 0.02, 0.092, 0.019, 0.012, 0.019, 1.571); put(h, k.one, M.red, 0, -0.04, 0.094, 0.06, 0.007, 0.01); doll.add(h); doll.visible = false; g.add(doll); return g; },
};

export class Toys {
  constructor(game) { this.game = game; this.list = []; this.flung = []; this.belly = 0; this.up = []; this.lines = []; this.reel = null; }
  clear() { for (const t of this.list) this.game.scene.remove(t.m); this.list = []; this.flung = []; this.belly = 0; this.sweep(); }
  gone(i) { const t = this.list[i]; this.game.scene.remove(t.m); this.list.splice(i, 1); this.game.endShot(t.shot); }

  /** one of the dead is touched by something thrown. true if that was the end of them */
  hit(z, dmg, part, dir, def, shot, extra = {}) {
    const g = this.game; if (z.dead) return false; if (def.burn) g.zombies.ignite(z, Math.max(dmg * 0.5, roundHealth(g.round.n) * 0.16), shot);
    return g.damageZombie(z, dmg, part, { dir: dir.clone(), shot, weapon: def, ...extra });
  }

  launch(p, d, def, up) {
    const pr = def.proj, g = this.game, k = kit(), m = MAKE[pr.kind](k); if (pr.small) m.scale.setScalar(pr.small); m.position.copy(p); g.scene.add(m);
    const lob = { jack: 3.2, globe: 2.4, fluff: 1.2, gum: 0.6 }[pr.kind] || 0, vel = d.clone().multiplyScalar(pr.speed); vel.y += lob;
    const t = { m, kind: pr.kind, vel, def, pr, up, t: 0, left: pr.bounce || 0, seen: new Set(), shot: g.newShot(), back: false, rest: false, w: g.weapons.w }; this.list.push(t);
    if (pr.kind === 'gum' && this.list.length > 26) { const i = this.list.findIndex((q) => q.kind === 'gum'); if (i >= 0) this.gone(i); } return t;
  }

  update(dt) {
    const g = this.game, L = g.level;
    for (let i = this.flung.length - 1; i >= 0; i--) { // whoever was punched knocks over whoever they land on
      const f = this.flung[i], z = f.z; f.t -= dt; for (const o of g.zombies.list) if (o !== z && !stuck(o) && !f.seen.has(o) && Math.hypot(o.x - z.x, o.z - z.z) < 0.95 && Math.abs(o.y - z.y) < 1.2) { f.seen.add(o); this.hit(o, f.dmg, 'body', f.dir, f.def, f.shot); if (!o.dead && o.kind === 'dead') { this.floor(o); o.kx = f.dir.x * 16; o.kz = f.dir.z * 16; } g.fx.card('pow', A.set(o.x, o.y + 1.3, o.z), 0.8, 0.2); g.audio.toy('thud', o); }
      if (f.t <= 0) this.flung.splice(i, 1);
    }
    for (let i = this.list.length - 1; i >= 0; i--) { const t = this.list[i]; t.t += dt; this[t.kind](t, i, dt, L); }
    this.more(dt);
  }
  /** one step through the air. returns what it met: { z } or { wall } */
  fly(t, dt, grav) {
    const g = this.game, from = A.copy(t.m.position); t.vel.y -= grav * dt; const len = t.vel.length() * dt; if (len < 1e-5) return null; const dir = D.copy(t.vel).normalize();
    const wall = g.level.raycast(from, dir, len + 0.08), hits = g.zombies.raycast(from, dir, wall ? wall.t : len + 0.08), h = hits.find((q) => !t.seen.has(q.z));
    if (h) return { z: h.z, part: h.part, point: h.point }; if (wall) { t.m.position.copy(from).addScaledVector(dir, Math.max(0, wall.t - 0.07)); return { wall }; }
    t.m.position.addScaledVector(dir, len); return null;
  }
  floor(z) { if (z.kind === 'dead' && !z.crawler && ['move', 'attack', 'down', 'tear'].includes(z.state)) { z.state = 'down'; z.st = 0; } }

  // ------------------------------------------------------------ gumballs: off the walls, off the dead, and it sticks
  gum(t, i, dt) {
    const g = this.game, r = this.fly(t, dt, 11); t.m.rotation.x += dt * 9; if (t.t > 5) return this.gone(i); if (!r) return;
    if (r.z) {
      const z = r.z, k = 1 + 0.18 * (t.pr.bounce - t.left); t.seen.clear(); t.seen.add(z); this.hit(z, t.pr.dmg * k * (r.part === 'head' ? 2 : 1), r.part, B.copy(t.vel).normalize(), t.def, t.shot); this.gummed(z); g.fx.blood(r.point, 5, 2, B); // the more it has bounced the harder it hits
      if (t.left-- <= 0) return this.gone(i); let best = null, bd = 7; for (const o of g.zombies.list) { if (o === z || stuck(o)) continue; const d = Math.hypot(o.x - z.x, o.z - z.z); if (d < bd && L_sight(g, r.point, o)) { bd = d; best = o; } }
      t.m.position.copy(r.point).addScaledVector(B, -0.12); if (best) t.vel.set(best.x - r.point.x, best.y + 1.25 - r.point.y + bd * bd * 0.014, best.z - r.point.z).normalize().multiplyScalar(t.pr.speed * 0.8); else { t.vel.multiplyScalar(-0.5); t.vel.y += 3; t.vel.x += (Math.random() - 0.5) * 5; t.vel.z += (Math.random() - 0.5) * 5; }
    } else { const n = r.wall.normal; if (t.left-- <= 0) { g.fx.puff(t.m.position, n, 1); return this.gone(i); } t.vel.addScaledVector(n, -1.82 * t.vel.dot(n)); t.seen.clear(); g.audio.toy('tock', t.m.position); }
  }
  gummed(z) { if (z.kind === 'boss' || z.state === 'cold') return; this.paint(z, PINK); z.slow = z.kind === 'bruiser' ? 0.6 : 0.34; z.slowT = 4; }
  paint(z, c) { const r = z.parts.rig; if (!r?.tint) return; if (!z.tint0) z.tint0 = r.tint.clone(); r.tint.copy(z.tint0); r.tint.r *= c[0]; r.tint.g *= c[1]; r.tint.b *= c[2]; }
  wash(z) { z.slow = 1; z.slowT = 0; if (z.tint0) { z.parts.rig.tint.copy(z.tint0); z.tint0 = null; } }

  // ------------------------------------------------------------ records: out, round, and home to your hand
  disc(t, i, dt) {
    const g = this.game, P = g.player, m = t.m; m.rotation.y += dt * 26; m.rotation.z = Math.sin(t.t * 7) * 0.12;
    if (t.back) { B.copy(g.camera.position); B.y -= 0.25; B.sub(m.position); const d = B.length(); if (d < 0.7) { const w = t.w, W = g.weapons; if (w && W.slots.includes(w) && !t.extra) { const max = t.def.mag; if (w.mag < max && !(W.state === 'reload' && W.w === w)) w.mag++; else w.reserve++; g.audio.toy('catch'); g.input.rumble(0.3, 0.2, 60); } return this.gone(i); } t.vel.lerp(B.normalize().multiplyScalar(t.pr.speed * 1.15), Math.min(1, dt * 7)); }
    else if (t.t > 0.62) { t.back = true; t.seen.clear(); }
    const r = this.fly(t, dt, 0); if (t.t > 4) return this.gone(i); if (!r) return;
    if (r.z) { const z = r.z, neck = z.hb && !z.headless && Math.abs(r.point.y - z.hb.head.y) < 0.34, part = r.part === 'head' || neck ? 'head' : r.part; t.seen.add(z); B.copy(t.vel).normalize(); this.hit(z, t.pr.dmg * (part === 'head' ? 2.4 : 1), part, B, t.def, t.shot); g.fx.blood(r.point, 10, 2.4, B); if (z.deflected) { g.audio.clang(r.point, 0.3); t.back = true; } } // straight through
    else if (t.back) { g.fx.sparks(m.position, 6, r.wall.normal); g.audio.toy('crack', m.position); this.gone(i); } // it hit something on the way home
    else { t.vel.addScaledVector(r.wall.normal, -2 * t.vel.dot(r.wall.normal)); t.back = true; t.seen.clear(); g.fx.sparks(m.position, 3, r.wall.normal); g.audio.toy('tock', m.position); }
  }

  // ------------------------------------------------------------ snow globes: everybody holds very still
  globe(t, i, dt) {
    t.m.rotation.x += dt * 7; t.m.rotation.z += dt * 3; const g = this.game, r = this.fly(t, dt, 12); if (!r && t.t < 5) return; const at = (r?.point || t.m.position).clone(), pr = t.pr; this.gone(i);
    g.audio.toy('glass', at); g.fx.card('smoke', at, pr.r * 0.42, 0.7, { grow: 0.8, o: 0.65 }); for (let k = 0; k < 12; k++) { const a = k * 0.5236, v = B.set(Math.cos(a) * 3.4, 0.5 + (k % 3) * 0.8, Math.sin(a) * 3.4); g.fx.card('flake', A.copy(at).addScaledVector(v, 0.12), 0.22 + (k % 3) * 0.07, 0.9 + (k % 4) * 0.12, { v, grow: 0.2 }); }
    for (const z of g.zombies.list) { if (stuck(z) || Math.hypot(z.x - at.x, z.z - at.z, z.y + 1 - at.y) > pr.r) continue; this.hit(z, pr.dmg, 'body', B.set(z.x - at.x, 0, z.z - at.z).normalize(), t.def, t.shot); if (!z.dead) this.freeze(z, pr.cold); }
  }
  freeze(z, secs) {
    if (z.kind === 'boss') return; if (z.kind === 'bruiser' || !['move', 'attack', 'down', 'tear', 'cold', 'fuse', 'scream', 'throw'].includes(z.state)) { this.paint(z, ICE); z.slow = 0.4; z.slowT = secs * 0.8; return; }
    if (z.state === 'tear' && z.win) z.win.tearer = null; z.fromTear = false; this.paint(z, ICE); z.state = 'cold'; z.st = 0; z.cold = secs; z.vx = z.vz = 0; z.slow = 1; z.slowT = 0;
  }
  /** they hear the tune and there is nothing to be done about it. def: whose hands wound it (null: the big box), and then the last note finishes them */
  dance(z, secs, def, shot) {
    if (stuck(z) || z.outside) return false; if (tough(z) || !['move', 'attack', 'down', 'tear', 'dance', 'fuse', 'scream', 'throw'].includes(z.state)) { if (z.kind !== 'boss') { z.slow = 0.45; z.slowT = secs * 0.7; } return false; }
    if (z.state === 'tear' && z.win) z.win.tearer = null; z.fromTear = false; if (z.crawler) { z.slow = 0.2; z.slowT = secs; return false; } if (z.state !== 'dance') { z.state = 'dance'; z.st = 0; } z.danceT = z.st + secs; z.danceDef = def; z.danceShot = shot; z.slow = 1; z.slowT = 0; return true;
  }
  waltzing(z, dt) {
    const g = this.game; if (Math.random() < dt * 1.4) g.fx.card('note', A.set(z.x + (Math.random() - 0.5) * 0.6, z.y + 1.9, z.z), 0.26, 0.9, { v: B.set((Math.random() - 0.5) * 0.6, 0.9, 0).clone(), grow: 0.1 }); if (z.st < z.danceT) return;
    z.state = 'move'; z.st = 0; z.pathT = 0; const d = z.danceDef; z.danceDef = null; if (!d) return; const at = A.set(z.x, z.y + 1.1, z.z).clone(); g.fx.card('pow', at, 1.1, 0.22); z.tune = true; this.hit(z, Math.max(d.last, roundHealth(g.round.n) * (d.last > 1000 ? 1.4 : 0.8)), 'body', B.set(0, 0, 1), d, z.danceShot, { shatter: true });
  }
  /** what is left of somebody who was hit while frozen */
  shatter(z) { const g = this.game, W = g.zombies, c = A.set(z.x, z.y + 1.1, z.z).clone(); for (const p of z.headless ? ['fore', 'thigh'] : ['head', 'fore', 'thigh']) g.fx.gib(c.clone().add(B.set((Math.random() - 0.5) * 0.4, Math.random() * 0.6, (Math.random() - 0.5) * 0.4)), W.piece(z, p), 4); for (let k = 0; k < 7; k++) g.fx.card(z.tune ? 'note' : 'flake', B.copy(c).add(D.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 0.7)), 0.3, 0.6, { v: D.multiplyScalar(3).clone(), grow: 0.2 }); g.audio.toy(z.tune ? 'peg' : 'glass', c, 0.6); }

  // ------------------------------------------------------------ jack in the box: they all want to see
  jack(t, i, dt) {
    const g = this.game, m = t.m, pr = t.pr;
    if (!t.rest) { m.rotation.x += dt * 5 * (t.vel.length() / pr.speed); const n = t.vel.clone(), r = this.fly(t, dt, 15); if (r?.z) { t.seen.add(r.z); this.floor(r.z); t.vel.multiplyScalar(0.3); }
      if (r?.wall) { const w = r.wall.normal; if (w.y > 0.6 && Math.abs(n.y) < 4.5 || t.t > 3) { t.rest = true; t.t = 0; m.position.y = g.level.groundAt(m.position.x, m.position.z, m.position.y + 0.1); m.rotation.set(0, Math.atan2(g.player.pos.x - m.position.x, g.player.pos.z - m.position.z), 0); g.audio.toy('box', m.position, pr.lure); } else { t.vel.addScaledVector(w, -1.45 * n.dot(w)).multiplyScalar(0.62); g.audio.toy('tock', m.position); } } return; }
    const T = Math.floor(t.t * 12) / 12, left = pr.lure - t.t; m.crank.rotation.x = -T * 7; const s = pr.small || 1; m.scale.set(s, s * (1 + Math.sin(T * 13) * 0.05 * (left < 0.8 ? 2 : 1)), s);
    if (left < 0.3) { const k = Math.min(1, (0.3 - left) / 0.14); m.doll.visible = true; m.lid.rotation.x = -2.2 * k; m.doll.scale.set(1, 0.25 + k * 1.1 + Math.sin(T * 30) * 0.1, 1); m.head.scale.y = 1 / m.doll.scale.y; if (!t.sprung) { t.sprung = true; g.audio.toy('spring', m.position); } }
    if (left <= 0) { const at = m.position.clone(); at.y += 0.6; const { def, up, shot } = t; this.gone(i); g.explode(at, pr.r, Math.max(pr.dmg, roundHealth(g.round.n) * (pr.small ? 0.6 : 1.3) * Math.min(1.8, pr.dmg / 900 + 0.3)), shot, { selfDmg: 25 });
      if (up && !pr.small) for (let k = 0; k < 3; k++) { const a = k * 2.094 + Math.random(), q = this.launch(at, B.set(Math.cos(a), 0.7, Math.sin(a)).normalize(), { ...def, proj: { ...pr, small: 0.62, speed: 5, lure: 1.3 + k * 0.35, r: pr.r * 0.7, dmg: pr.dmg * 0.55 } }, up); q.w = null; } }
  }
  /** is there a box playing near enough to go and look at? */
  call(z) {
    if (!this.list.length || z.kind !== 'dead' || z.outside) return null; let best = null, bd = 14; for (const t of this.list) if (t.kind === 'jack' && t.rest) { const p = t.m.position, d = Math.hypot(p.x - z.x, p.z - z.z); if (d < bd && Math.abs(p.y - z.y) < 1.6) { bd = d; best = t; } } if (!best) return z.toy = null;
    if (z.toy !== best || (z.toyT -= 0.02) < 0) { z.toy = best; z.toyT = 0.4; const p = best.m.position; z.toyOk = this.game.level.walkLine(z.x, z.y, z.z, p.x, p.y, p.z); } return z.toyOk ? best.m.position : null;
  }

  // ------------------------------------------------------------ the carpet sweeper
  suck(o, f, def, mouth, shot) {
    const g = this.game, near = 2.7; g.audio.toy('vac'); if (Math.random() < 0.8) { A.copy(o).addScaledVector(f, 3 + Math.random() * 5); A.x += (Math.random() - 0.5) * 1.6; A.y += (Math.random() - 0.5) * 1.2; A.z += (Math.random() - 0.5) * 1.6; g.fx.card('smoke', A, 0.24, 0.32, { v: B.copy(mouth).sub(A).multiplyScalar(2.9), grow: -0.7, o: 0.55 }); }
    for (const z of [...g.zombies.list]) {
      if (stuck(z) || z.state === 'climb' || z.state === 'hop') continue; A.set(z.x - o.x, z.y + (z.crawler ? 0.3 : 1.2) - o.y, z.z - o.z); const d = A.length(); if (d > def.range || A.dot(f) / d < (d < near ? 0.72 : 0.9) || !L_sight(g, o, z)) continue;
      const heavy = tough(z); B.set(-A.x, 0, -A.z).normalize(); if (!heavy) { const k = d < 1.7 ? 0 : def.suck * (1.15 - d / def.range * 0.5); z.kx = B.x * k; z.kz = B.z * k; z.attackCd = Math.max(z.attackCd, 0.3); if (z.state === 'attack') { z.state = 'move'; z.st = 0; } if (z.state === 'cold') z.st = Math.max(0, z.st - 0.05); }
      if (d < near + (heavy ? 1 : 0)) { const dead = this.hit(z, heavy ? def.dmg : Math.max(def.dmg, roundHealth(g.round.n) * 0.13), 'body', B, def, shot, { eat: !heavy }); if (!heavy && !dead) { z.kx = B.x * 2; z.kz = B.z * 2; } if (dead && !heavy) { this.belly++; g.audio.toy('gulp'); g.weapons.gulp = 1; if (this.belly >= def.full) this.spit(o, f, def, mouth); } }
    }
  }
  /** the bag is full. it all comes out again at once */
  spit(o, f, def, mouth) { const g = this.game; this.belly = 0; const t = this.launch(mouth, f, { ...def, proj: { kind: 'fluff', speed: 19, r: def.upg ? 4.4 : 4.4, dmg: Math.max(700, roundHealth(g.round.n) * 1.5) * (def.dmg > 100 ? 1.8 : 1) } }, false); t.w = null; g.audio.toy('spit'); g.player.shake(0.2); g.weapons.kick += 0.1; }
  fluff(t, i, dt) {
    t.m.rotation.x += dt * 8; t.m.rotation.y += dt * 5; if (Math.random() < 0.5) this.game.fx.card('smoke', t.m.position, 0.25, 0.4, { grow: 0.8, o: 0.5 }); const r = this.fly(t, dt, 6); if (!r && t.t < 4) return; const at = (r?.point || t.m.position).clone(), g = this.game, { pr, shot } = t; this.gone(i);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; g.fx.card('smoke', at, pr.r * 0.3, 0.7 + (k % 3) * 0.1, { v: B.set(Math.cos(a) * 3.4, 0.6 + (k % 2), Math.sin(a) * 3.4).clone(), grow: 1, o: 0.75 }); } g.audio.toy('thud', at, 1.6); g.explode(at, pr.r, pr.dmg, shot, { small: true, noSelf: true }); for (const z of g.zombies.list) if (!stuck(z) && Math.hypot(z.x - at.x, z.z - at.z) < pr.r) this.floor(z);
  }
  /** where the dead go: into the nozzle, smaller and smaller. true when there is nothing left */
  swallow(z, dt) {
    z.eaten = Math.min(1, z.eaten + dt * 3.2); const k = z.eaten, g = this.game, r = z.parts.root, W = g.weapons; if (W.def?.suck && W.shown) B.copy(W.muzzleWorld()); else { g.camera.getWorldDirection(B); B.multiplyScalar(0.8).add(g.camera.position); B.y -= 0.3; }
    const s = (z.scale || 1) * (1 - k) ** 1.4 + 0.004; r.scale.set(s, s * (1 + Math.sin(k * 3.14) * 0.7), s); r.position.set(z.x + (B.x - z.x) * k * k, z.y + (B.y - z.y) * k * k, z.z + (B.z - z.z) * k * k); r.rotation.set(k * 2.2, z.yaw + k * 5, 0); return k >= 1;
  }

  // ------------------------------------------------------------ the glove
  punch(o, f, def, shot) {
    const g = this.game, wall = g.level.raycast(o, f, def.punch), far = wall ? wall.t : def.punch, got = []; g.audio.toy('spring');
    for (const z of g.zombies.list) { if (stuck(z) || z.state === 'climb') continue; A.set(z.x - o.x, z.y + (z.crawler ? 0.3 : 1.25) - o.y, z.z - o.z); const t = A.dot(f); if (t < 0 || t > far + 0.3) continue; if (B.copy(A).addScaledVector(f, -t).length() < 0.72 && L_sight(g, o, z)) got.push([t, z]); }
    got.sort((a, b) => a[0] - b[0]); const flat = D.set(f.x, 0, f.z).normalize().clone(), reach = got.length ? got[Math.min(got.length, 3) - 1][0] : far; g.later(() => g.weapons.shown?.reach && (g.weapons.punchFar = Math.min(1, reach / def.punch)), 0);
    for (const [, z] of got.slice(0, 3)) {
      const dead = this.hit(z, def.dmg, 'body', flat, def, shot); g.fx.card('pow', A.set(z.x, z.y + 1.3, z.z), 1.3, 0.24); g.audio.toy('thud', z, 1.3);
      if (dead) { z.fall = 'throw'; z.slide = flat.clone().multiplyScalar(16); } else if (!tough(z)) { this.floor(z); z.kx = flat.x * 34; z.kz = flat.z * 34; } this.flung.push({ z, t: 0.55, dir: flat, dmg: def.dmg * 0.55, def, shot, seen: new Set(got.map((q) => q[1])) });
    }
    if (got.length) { g.player.shake(0.1); g.input.rumble(0.8, 0.5, 90); } else if (wall) { A.copy(o).addScaledVector(f, wall.t - 0.05); g.fx.card('smoke', A, 0.5, 0.35, { grow: 1, o: 0.7 }); g.audio.toy('thud', A); }
  }

  // ------------------------------------------------------------ the typewriter: D, E, A, D
  letter(z, p, def, shot) {
    const g = this.game, i = z.word || 0; g.fx.card('DEAD'[i], A.copy(p).setY(p.y + 0.35), 0.5, 0.5, { v: B.set((i - 1.5) * 0.5, 1.1, 0).clone(), grow: 0.25, rot: (Math.random() - 0.5) * 0.4 }); z.word = i + 1; if (z.word < 4) return;
    z.word = 0; g.audio.toy('ding', p); const at = A.set(z.x, z.y + 1.2, z.z).clone(); g.fx.card('pow', at, 2.4, 0.26); g.explode(at, 2.5, Math.max(def.word, roundHealth(g.round.n) * 0.7), shot, { small: true, noSelf: true });
  }
}
Object.assign(Toys.prototype, MORE);
function L_sight(g, o, z) { return g.level.sight(o.x, o.y, o.z, z.x, z.y + (z.crawler ? 0.3 : 1.2), z.z); }
