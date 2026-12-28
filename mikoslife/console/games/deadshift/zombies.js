// DEAD SHIFT — the audience: flow-field AI, barricade tearing, gibs, and four of them who change how you move.
import * as THREE from 'three';
import { Wardrobe, Feet } from './bodies.js';
import { Buttons, newEyes } from './faces.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), TWOS = 1 / 12;

export function roundHealth(r) { return r < 10 ? 150 + 100 * (r - 1) : Math.round(950 * Math.pow(1.1, r - 9)); }

/** The specials. hp: times the round's health. from: first round. cap: how many at once. tell: the one line you get the first time. */
export const SPECIALS = {
  chemist: { name: 'Chemist', hp: 1.3, from: 4, cap: 2, share: 0.07, speed: 2.2, tell: 'Chemists throw acid. Keep off the green.' },
  stoker: { name: 'Stoker', hp: 1.7, from: 5, cap: 3, share: 0.08, speed: 3.0, tell: 'Stokers blow up. Shoot them in a crowd, not next to you.' },
  bruiser: { name: 'Bouncer', hp: 6, from: 7, cap: 1, share: 0.035, speed: 1.9, tell: 'The Bouncer charges in a line. Step aside, then hit the lamp on his back.' },
  soprano: { name: 'Soprano', hp: 1.4, from: 9, cap: 1, share: 0.03, speed: 1.5, tell: 'The Soprano drives the others mad. Quiet her first.' },
};

export class ZombieManager {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.list = [];
    this.nextId = 1;
    this.wear = new Wardrobe(game.tex, game.mapId); this.feet = new Feet(game.scene); this.buttons = new Buttons(game.scene); this.beat = 0; this.tick = true;
    this.wear.ready(); { const w = this.wear.dress('usher'); w.root.visible = false; w.root.position.y = -90; game.scene.add(w.root); w.mesh.fresh = false; } // one that never comes out, so the graphics card has the clay ready before the first one does
    this.flowTimer = 0;
    this.rage = 0; // seconds left of the Soprano's scream
    this.globs = []; this.pools = [];
    this.globGeo = new THREE.SphereGeometry(0.12, 6, 5); this.globMat = new THREE.MeshBasicMaterial({ color: 0x9dff4a });
    const pc = document.createElement('canvas'); pc.width = pc.height = 48; const px = pc.getContext('2d');
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = Math.random() * 15; px.fillStyle = `rgba(${70 + Math.random() * 60},${170 + Math.random() * 85},40,${0.25 + Math.random() * 0.35})`; px.beginPath(); px.arc(24 + Math.cos(a) * d, 24 + Math.sin(a) * d, 2 + Math.random() * 7, 0, 7); px.fill(); }
    const pt = new THREE.CanvasTexture(pc); pt.magFilter = THREE.NearestFilter;
    this.poolMat = new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    this.poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  }

  get alive() { let n = 0; for (const z of this.list) if (!z.dead) n++; return n; }
  count(kind) { let n = 0; for (const z of this.list) if (!z.dead && z.kind === kind) n++; return n; }

  build(z, zone) {
    z.parts = z.kind === 'boss' ? this.wear.boss() : this.wear.dress(z.kind === 'dead' ? this.wear.outfit(zone) : z.kind);
    const s = { bruiser: 1.32, soprano: 1.08, boss: 1.62 }[z.kind] || 0.93 + Math.random() * 0.14;
    z.scale = s; const w = z.kind === 'soprano' ? 0.88 : z.kind === 'stoker' ? 1.12 : 1;
    z.parts.root.scale.set(s * w, s * (z.kind === 'dead' ? 0.95 + Math.random() * 0.1 : 1), s * w);
    z.eyes = newEyes(z.kind); if (z.kind === 'dead') this.shape(z);
    this.scene.add(z.parts.root); z.parts.mesh.fresh = false;
  }
  /** no two alike: beanpoles, barrels, long arms, a head on one side, an arm left somewhere */
  shape(z) {
    const p = z.parts, R = Math.random, t = R(), v = (a, b) => a + R() * (b - a); let fat = v(0.92, 1.1), tall = v(0.96, 1.04), arm = v(0.95, 1.08), head = v(0.96, 1.08);
    if (t < 0.16) { fat = v(0.76, 0.84); tall = v(1.1, 1.2); arm = v(1.15, 1.3); head = 0.94; } else if (t < 0.32) { fat = v(1.25, 1.45); tall = v(0.9, 0.97); arm = 0.98; } else if (t < 0.42) { fat = v(0.95, 1.1); tall = v(0.82, 0.88); head = 1.16; arm = 1.12; }
    p.root.scale.y *= tall; for (const g of [p.torso.children[0], p.hips.children[0]]) g.scale.set(fat, 1, 0.5 + fat * 0.5); for (const a of [p.armL, p.armR]) { a.sh.position.x *= 0.45 + fat * 0.55; a.sh.scale.set(0.8 + fat * 0.2, arm, 0.8 + fat * 0.2); } for (const l of [p.legL, p.legR]) { l.hp.position.x *= fat; l.cloth.scale.set(fat, 1, 0.5 + fat * 0.5); } p.head.scale.setScalar(head / Math.max(0.9, tall));
    z.hunch = R() < 0.4 ? v(0.12, 0.38) : 0; z.tilt = R() < 0.45 ? v(-0.55, 0.55) : 0; z.fat = fat; const lost = R() < 0.1 ? (R() < 0.5 ? 1 : 2) : 0; if (lost) (lost === 1 ? p.armL : p.armR).el.visible = false;
    if (R() < 0.36) z.reach = lost ? 3 - lost : R() < 0.62 ? 3 : R() < 0.5 ? 1 : 2; // a third of them walk with their arms out to you. 1 left, 2 right, 3 both
  }

  spawn(win, r, kind = 'dead') {
    const S = SPECIALS[kind], g = this.game, hp = Math.round(roundHealth(r) * (S?.hp ?? 1) * (g.night ? 1.35 : 1));
    const z = {
      id: this.nextId++, kind, hp, maxHp: hp, dead: false, state: 'rise', st: 0,
      x: win.spawnX + (Math.random() - 0.5) * 1.2, z: win.spawnZ + (Math.random() - 0.5) * 1.2, y: win.y || 0, gy: win.y || 0, yaw: 0, vx: 0, vz: 0,
      phase: Math.random() * 10, groanT: 1 + Math.random() * 4, attackCd: 0, win: null, crawler: false, flinch: 0, flinchDir: 0,
      headless: false, stuckT: 0, lastD: 1e9, farT: 0, armsUp: 0.8 + Math.random() * 0.4, legDmg: 0, special: 2 + Math.random() * 2, burn: 0, lurch: Math.random() * 0.5,
    };
    const e = r + (g.night ? 4 : 0), runFrac = e < 3 ? 0 : Math.min(0.9, (e - 2) * 0.16), sprintFrac = e < 7 ? 0 : Math.min(0.65, (e - 6) * 0.1);
    const roll = Math.random();
    z.gait = roll < sprintFrac ? 'sprint' : roll < runFrac ? 'run' : 'walk';
    if (g.round.rush && z.gait === 'walk') z.gait = 'run';
    if (S) z.gait = kind === 'stoker' ? 'run' : 'walk';
    z.speed = S ? S.speed * (0.95 + Math.random() * 0.1) : { walk: 1.05, run: 3.1, sprint: 4.6 }[z.gait] * (0.9 + Math.random() * 0.2);
    z.dmg = kind === 'bruiser' ? 70 : 50;
    this.enter(z, win); this.build(z, win.zone);
    z.parts.root.position.set(z.x, z.gy - 1.8, z.z);
    if (kind === 'dead' && (r >= 15 || g.round.kind === 'blackout')) z.parts.eyes.forEach((q) => (q.material = this.wear.eyes.red));
    this.list.push(z);
    return z;
  }
  /** how it gets in: up from the ground, through a boarded window, out of a hole, or down from above */
  enter(z, win) {
    z.gy = win.y || 0; z.path = undefined; z.pathT = 0; z.fall = null; z.vy = 0;
    if (win.type === 'window') { z.state = 'rise'; z.outside = !!this.game.level.buildNav; z.win = z.outside ? win : null; z.y = z.gy - 1.8; }
    else if (win.type === 'ground') { z.state = 'rise'; z.y = z.gy - 1.8; }
    else { z.state = 'hop'; z.way = win; z.hop = { x0: win.x, y0: win.my, z0: win.z, x1: win.standX + (Math.random() - 0.5) * 0.6, y1: win.y || 0, z1: win.standZ + (Math.random() - 0.5) * 0.6, dur: 0.75 + Math.sqrt(Math.max(0, win.my - (win.y || 0)) / 8), squeeze: true }; z.x = win.x; z.z = win.z; z.y = win.my; z.yaw = Math.atan2(win.dx, win.dz); }
    z.st = 0;
  }
  /** the Projectionist steps out of the screen */
  spawnBoss(x, z0, hp) {
    const z = { id: this.nextId++, kind: 'boss', hp, maxHp: hp, dead: false, state: 'boss', st: 0, x, z: z0, y: 0, yaw: 0, vx: 0, vz: 0, phase: 0, groanT: 1e9, attackCd: 0, flinch: 0, flinchDir: 0, headless: false, gait: 'walk', speed: 1.5, dmg: 60, special: 1, burn: 0, armor: 1 };
    this.build(z); z.parts.root.position.set(x, 0, z0); this.list.push(z); return z;
  }

  makeCrawler(z) {
    if (z.crawler || z.dead || z.kind !== 'dead') return;
    z.crawler = true; z.gait = 'crawl'; z.speed = 0.85;
    z.parts.legL.hp.visible = false; z.parts.legR.hp.visible = false;
    this.game.fx.blood(_v.set(z.x, z.y + 0.6, z.z), 30, 2);
    for (const s of [-1, 1]) this.game.fx.gib(new THREE.Vector3(z.x + s * 0.12, z.y + 0.5, z.z), this.piece(z, 'thigh'), 3);
    if (z.state === 'attack') z.state = 'move';
  }
  piece(z, part) { const m = new THREE.Mesh(z.parts.set.part(part), z.parts.set.mat); m.scale.setScalar(z.scale || 1); (part === 'head' ? z.parts.head : part === 'fore' ? z.parts.armL.el : z.parts.hips).getWorldQuaternion(m.quaternion); if (part === 'head' && z.eyes) m.userData = { eyes: z.eyes, seats: z.parts.set.seats }; return m; }

  // ------------------------------------------------------------ damage
  /** returns true if killed */
  damage(z, amount, part, src = {}) {
    if (z.dead) return false;
    const g = this.game;
    z.deflected = false;
    if (z.kind === 'boss') { amount = g.boss?.filter(z, amount, part, src) ?? amount; }
    else if (g.powerups.insta) amount = Math.max(amount, z.kind === 'bruiser' ? z.maxHp * 0.34 : z.hp + 1);
    if (z.kind === 'bruiser' && !g.powerups.insta && z.state !== 'stun' && !src.shock && !src.burn) {
      // the plate takes it unless you are behind him
      const d = src.dir, front = d ? -(d.x * Math.sin(z.yaw) + d.z * Math.cos(z.yaw)) : 1;
      if (front > 0.25) { amount *= part === 'head' ? 0.45 : part === 'limb' ? 0.7 : 0.12; z.deflected = part === 'body'; }
      else if (part === 'body') amount *= 2.2;
    }
    if (z.state === 'cold') { amount *= 3.2; src = { ...src, shatter: true }; }
    z.hp -= amount;
    const heavy = z.kind === 'boss' || z.kind === 'bruiser';
    z.flinch = heavy ? Math.min(0.25, z.flinch + 0.05) : Math.min(1, z.flinch + (part === 'head' ? 0.7 : 0.4) * Math.min(1, 0.35 + amount / z.maxHp * 2));
    if (src.dir && !heavy && !src.burn) { const k = Math.min(5.5, 1 + amount / z.maxHp * 7) * (part === 'limb' ? 0.5 : 1); z.kx = (z.kx || 0) * 0.4 + src.dir.x * k; z.kz = (z.kz || 0) * 0.4 + src.dir.z * k; } // a shot moves them
    if (src.dir) z.flinchDir = Math.atan2(src.dir.x, src.dir.z) - z.yaw;
    if (z.kind === 'soprano' && z.state === 'scream' && z.st < 1.1 && amount > z.maxHp * 0.08) { z.state = 'move'; z.st = 0; z.special = 5; }
    if (z.hp <= 0) { this.kill(z, part, src); return true; }
    if (z.kind === 'dead' && z.state === 'move' && !z.crawler && !src.burn && part !== 'limb' && amount > z.maxHp * 0.42 && (z.reelT || 0) < g.time) { z.state = 'down'; z.st = 0.7; z.reelT = g.time + 1.6; } // a big one sits them back
    if (part === 'limb') { z.legDmg += amount; if (z.legDmg > z.maxHp * 0.55 && z.state === 'move') this.makeCrawler(z); }
    if (src.explosive && Math.random() < 0.45 && z.state !== 'climb') this.makeCrawler(z);
    return false;
  }

  kill(z, part, src = {}) {
    if (z.dead) return;
    z.dead = true; z.state = 'dead'; z.st = 0;
    const p = z.parts, g = this.game;
    const dir = src.dir ? src.dir.clone().setY(0).normalize() : new THREE.Vector3(Math.sin(z.yaw), 0, Math.cos(z.yaw)).negate();
    if (z.kind === 'boss') { g.boss?.died(z); g.onZombieKilled(z, part, src); return; }
    // which way they go down: thrown by the shot, or folding where they stand
    const fold = !src.explosive && !z.crawler && part !== 'head' && Math.random() < 0.35;
    if (src.flat) z.flat = 0.001; if (src.eat) z.eaten = 0.001; if (src.shatter && z.kind !== 'stoker') { g.toys.shatter(z); z.remove = true; z.parts.root.visible = false; g.onZombieKilled(z, part, src); return; }
    z.fall = fold ? 'fold' : 'throw'; z.fallAxis = new THREE.Vector3(dir.z, 0, -dir.x); z.fallSpin = (Math.random() - 0.5) * 0.9; z.slide = dir.clone().multiplyScalar(src.explosive ? 3.2 : src.weapon?.cls === 'SHOTGUN' ? 2.6 : 0.8);
    const headPos = this.headPos(z), solid = z.kind === 'bruiser';
    if (!src.flat && !solid && (part === 'head' || (src.explosive && Math.random() < 0.5))) { // pop the head
      z.headless = true; p.head.visible = false;
      g.fx.blood(headPos, 40, 3.5); g.fx.bloodMist(headPos); g.fx.gib(headPos.clone(), this.piece(z, 'head'), 4, dir); g.audio.gib(headPos);
    }
    if (src.explosive && !solid) for (const a of [p.armL, p.armR]) if (Math.random() < 0.6) {
      const wp = a.el.getWorldPosition(new THREE.Vector3()); a.el.visible = false; g.fx.gib(wp, this.piece(z, 'fore'), 6); g.fx.blood(wp, 14, 3);
    }
    if (src.shock) p.eyes.forEach((e) => (e.material = this.wear.eyes.shock));
    if (p.lamp) p.lamp.visible = false;
    if (z.kind === 'chemist') this.addPool(z.x, z.z, 1.5, 6, z.y);
    if (z.kind === 'stoker' && !src.nuke) { const at = new THREE.Vector3(z.x, z.y + 0.9, z.z), shot = src.shot; g.fx.ember(at, 20); g.later(() => { g.explode(at, 4.4, Math.max(500, roundHealth(g.round.n) * 1.6), shot, { selfDmg: 55 }); z.remove = true; }, 0.28); }
    if (z.kind === 'bruiser') { g.fx.sparks(headPos, 14, new THREE.Vector3(0, 1, 0)); g.audio.clang(headPos); }
    if (z.burnDie && src.burn) for (const o of this.list) if (!o.dead && o.kind !== 'boss' && Math.hypot(o.x - z.x, o.z - z.z) < 2.2) this.ignite(o, z.burnDps, src.shot); // fire jumps to the next one
    if (!src.nuke && !src.burn) g.hitStop = Math.max(g.hitStop || 0, part === 'head' ? 0.05 : src.explosive ? 0.07 : 0.022); // the world holds its breath
    g.onZombieKilled(z, part, src);
  }
  ignite(z, dps, shot) { if (z.dead || z.kind === 'boss' && z.armor < 1) return; z.burn = 3.2; z.burnDps = Math.max(z.burnDps || 0, dps); z.burnDie = true; z.burnShot = shot; }

  headPos(z) { z.parts.head.getWorldPosition(_w); return _w.clone(); }

  // ------------------------------------------------------------ ray tests
  /** returns hits sorted by distance: [{z,t,part,point}] */
  raycast(o, d, maxT) {
    const hits = [];
    for (const z of this.list) {
      if (z.dead || z.state === 'rise' && z.y < z.gy - 0.8 || z.ghost) continue;
      const hb = z.hb; if (!hb) continue;
      // broad phase
      _v.set(z.x - o.x, 0, z.z - o.z);
      const along = _v.x * d.x + _v.z * d.z;
      if (along < -1 || along > maxT + 1) continue;
      let best = null;
      if (!z.headless) {
        const t = z.kind === 'boss' ? raySphere(o, d, hb.head, 0.3 * hb.s) : rayCapsule(o, d, hb.head, hb.top, hb.hr);
        if (t !== null) best = { t, part: 'head' };
      }
      const tb = rayCapsule(o, d, hb.hip, hb.chest, hb.br);
      if (tb !== null && (!best || tb < best.t)) best = { t: tb, part: 'body' };
      if (!z.crawler) {
        const tl = rayCapsule(o, d, hb.foot, hb.seat, z.kind === 'boss' ? 0.2 * hb.s : hb.lr);
        if (tl !== null && (!best || tl < best.t)) best = { t: tl, part: 'limb' };
      }
      if (best && best.t <= maxT) { best.z = z; best.point = o.clone().addScaledVector(d, best.t); hits.push(best); }
    }
    hits.sort((a, b) => a.t - b.t);
    return hits;
  }

  // ------------------------------------------------------------ update
  update(dt) {
    const g = this.game, L = g.level, P = g.player;
    this.flowTimer -= dt; this.rage = Math.max(0, this.rage - dt);
    if (this.flowTimer <= 0) { this.flowTimer = 0.25; L.computeFlow(P.pos.x, P.pos.y, P.pos.z); }
    this.updateAcid(dt); this.beat += dt; this.tick = this.beat >= TWOS; if (this.tick) this.beat %= TWOS; // the camera runs at sixty, the puppets are moved twelve times a second
    const px = P.pos.x, pz = P.pos.z;
    const alive = this.list.filter((z) => !z.dead);
    for (const z of [...this.list]) {
      z.st += dt;
      if (z.dead) { this.updateDead(z, dt); continue; }
      z.flinch = Math.max(0, z.flinch - dt * 3); if (z.slowT > 0 && (z.slowT -= dt) <= 0) g.toys.wash(z);
      z.attackCd -= dt; z.special -= dt;
      if (z.burn > 0) { // on fire
        z.burn -= dt; z.burnT = (z.burnT || 0) - dt; if (Math.random() < dt * 30) g.fx.flame(_v.set(z.x + (Math.random() - 0.5) * 0.4, z.y + 0.4 + Math.random() * 1.2, z.z + (Math.random() - 0.5) * 0.4));
        if (z.burnT <= 0) { z.burnT = 0.4; if (this.damage(z, z.burnDps * 0.4, 'body', { burn: true, shot: z.burnShot })) continue; }
      }
      const dy = P.pos.y - z.y, dx = px - z.x, dz = pz - z.z, dist = Math.hypot(dx, dz, Math.abs(dy) > 1.3 ? dy : 0); z.pathT = (z.pathT || 0) - dt;
      // groans
      z.groanT -= dt;
      if (z.groanT <= 0) {
        z.groanT = 2.5 + Math.random() * 5;
        if (dist < 30) g.audio.groan({ x: z.x, y: z.y + 1.6, z: z.z }, z.gait === 'walk' ? 0.6 : 1, z.gait !== 'walk' && Math.random() < 0.4 ? 'scream' : 'walk', z.kind);
      }
      switch (z.state) {
        case 'rise': {
          z.y = Math.min(z.gy, z.gy - 1.8 + z.st * 1.6);
          if (z.st < 0.5) g.fx.dirt(_v.set(z.x, z.gy + 0.05, z.z));
          if (z.y >= z.gy) { z.y = z.gy; z.state = 'move'; z.st = 0; }
          break;
        }
        case 'move': if (!this.act(z, dt, dx, dz, dist)) this.updateMove(z, dt, dx, dz, dist); break;
        case 'tear': this.updateTear(z, dt, dist); break;
        case 'climb': this.updateClimb(z, dt); break;
        case 'hop': this.updateHop(z, dt); break;
        case 'attack': this.updateAttack(z, dt, dist); break;
        case 'boss': g.boss?.think(z, dt, dx, dz, dist); break;
        case 'cold': z.vx = z.vz = 0; if (z.st > z.cold) { z.state = 'move'; z.st = 0; z.pathT = 0; g.toys.wash(z); } break; // inside a snow globe
        case 'aloft': z.vx = z.vz = 0; g.toys.aloft(z, dt); break; // in a bubble, or on a hook
        case 'dance': z.vx = z.vz = 0; g.toys.waltzing(z, dt); break; // somebody wound up the music
        case 'down': if (z.st > 1.5) { z.state = 'move'; z.st = 0; } break; // knocked over
        case 'shock':
          if (z.kind === 'boss' || z.kind === 'bruiser') { if (z.st > 0.7) { z.state = z.kind === 'boss' ? 'boss' : 'move'; z.st = 0; this.damage(z, z.maxHp * (z.kind === 'boss' ? 0.06 : 0.45), 'body', { shock: true, shot: z.shockShot }); } }
          else if (z.st > 0.7) this.damage(z, 1e9, 'body', { shock: true, shot: z.shockShot });
          break;
        default: this.updateSpecial(z, dt, dx, dz, dist);
      }
      if (z.dead) continue;
      // separation
      if (z.state !== 'rise' && z.state !== 'climb' && z.state !== 'hop' && z.state !== 'tear' && z.state !== 'shock' && !z.outside) {
        for (const o of alive) {
          if (o === z || o.dead || o.state === 'climb' || o.state === 'hop' || o.outside || Math.abs(o.y - z.y) > 1.4) continue;
          const sx = z.x - o.x, sz = z.z - o.z, d2 = sx * sx + sz * sz, R = z.kind === 'boss' || o.kind === 'boss' || z.kind === 'bruiser' || o.kind === 'bruiser' ? 1.05 : 0.71;
          if (d2 < R * R && d2 > 1e-6) { const d = Math.sqrt(d2), heavy = z.kind === 'boss' || (z.kind === 'bruiser' && o.kind !== 'boss'), push = (R - d) * (heavy ? 0.06 : 0.5); z.x += sx / d * push; z.z += sz / d * push; }
        }
        // keep off the player
        const near = z.kind === 'boss' ? 1.2 : z.kind === 'bruiser' ? 0.95 : 0.75;
        if (dist < near && dist > 1e-4 && Math.abs(dy) < 1.4) { z.x -= dx / dist * (near - dist); z.z -= dz / dist * (near - dist); }
        const pos = { x: z.x, z: z.z };
        if (z.kx || z.kz) { pos.x += (z.kx || 0) * dt; pos.z += (z.kz || 0) * dt; const k = Math.max(0, 1 - dt * 9); z.kx = Math.abs(z.kx) < 0.05 ? 0 : z.kx * k; z.kz = Math.abs(z.kz) < 0.05 ? 0 : z.kz * k; }
        z.bumped = L.push(pos, z.kind === 'boss' ? 0.55 : z.kind === 'bruiser' ? 0.42 : 0.3, z.y, 'dead');
        z.x = pos.x; z.z = pos.z; const gy = L.groundAt(z.x, z.z, z.y); // and down it goes if it was pushed over an edge
        if (z.y - gy > 0.7) { z.vy = (z.vy || 0) - 16 * dt; z.y = Math.max(gy, z.y + z.vy * dt); } else { z.vy = 0; z.y += (gy - z.y) * Math.min(1, dt * 14); } if (z.y < -25) this.recycle(z);
      }
      // far-away / stuck recycling
      if (z.state === 'move') {
        z.farT = dist > (L.def.far || 34) ? z.farT + dt : 0;
        const cd = z.outside ? 1e9 : L.distAt(z.x, z.y, z.z);
        if (cd < z.lastD - 0.5) { z.lastD = cd; z.stuckT = 0; } else z.stuckT += dt;
        if (!this.still && (z.farT > 12 || (z.stuckT > 14 && dist > (z.kind === 'chemist' || z.kind === 'soprano' ? 20 : 6)))) this.recycle(z);
      }
      this.animate(z, dt, dist);
    }
    // cleanup
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].remove) { this.scene.remove(this.list[i].parts.root); this.list.splice(i, 1); }
    const corpses = this.list.filter((z) => z.dead && z.st < 20 && z.kind !== 'boss');
    if (corpses.length > 16) corpses.slice(0, corpses.length - 16).forEach((z) => (z.st = Math.max(z.st, 9)));
    this.feet.update(this.list); const eye = this.game.camera.position; if (this.tick) this.wear.detail(this.list, eye); this.buttons.update(this.list, this.game.time, eye, this.game.fx.gibs);
  }

  // ------------------------------------------------------------ the specials
  sees(z) { z.losT = (z.losT ?? 0); const P = this.game.player.pos, L = this.game.level; return !z.outside && L.onFloor(z.x, z.z) && Math.abs(P.y - z.y) < 6 && L.sight(z.x, z.y + 1.4, z.z, P.x, P.y + 1.4, P.z); }
  /** returns true when a special decided to do its own thing this frame */
  act(z, dt, dx, dz, dist) {
    const g = this.game, P = g.player;
    if (z.kind === 'dead' || P.downed) return false;
    const L = g.level; if (z.outside || !L.onFloor(z.x, z.z)) return false; const flat = Math.abs(P.pos.y - z.y) < 1;
    const start = (state, cry) => { z.state = state; z.st = 0; z.vx = z.vz = 0; g.audio.cry(cry, { x: z.x, y: z.y + 1.6, z: z.z }); return true; };
    if (z.kind === 'chemist') {
      if (dist > 3 && dist < 17 && z.special <= 0 && this.sees(z)) return start('throw', 'chemist');
      if (dist < 6 && this.sees(z)) { this.step(z, dt, -dx / dist, -dz / dist, z.speed * 0.9, Math.atan2(dx, dz)); return z.bumped ? false : true; } // back away
      if (dist < 11 && this.sees(z)) { const s = z.id % 2 ? 1 : -1; this.step(z, dt, -dz / dist * s, dx / dist * s, z.speed * 0.45, Math.atan2(dx, dz)); return true; }
    }
    if (z.kind === 'bruiser' && flat && dist > 3.5 && dist < 18 && z.special <= 0 && this.sees(z)) { z.cx = dx / dist; z.cz = dz / dist; return start('windup', 'bruiser'); }
    if (z.kind === 'soprano') {
      if (dist < 24 && z.special <= 0 && this.sees(z)) return start('scream', 'inhale');
      if (dist < 8 && this.sees(z)) { this.step(z, dt, -dx / dist, -dz / dist, z.speed * 1.3, Math.atan2(dx, dz)); return z.bumped ? false : true; }
    }
    if (z.kind === 'stoker' && dist < 2.1) return start('fuse', 'fuse');
    return false;
  }
  step(z, dt, nx, nz, spd, yaw) { spd *= 1 - z.flinch * 0.7; z.vx = nx * spd; z.vz = nz * spd; z.x += z.vx * dt; z.z += z.vz * dt; z.yaw = lerpAngle(z.yaw, yaw, Math.min(1, dt * 8)); }

  updateSpecial(z, dt, dx, dz, dist) {
    const g = this.game, P = g.player, here = { x: z.x, y: z.y + 1.5, z: z.z }, face = (k = 8) => { z.yaw = lerpAngle(z.yaw, Math.atan2(dx, dz), Math.min(1, dt * k)); };
    z.vx = z.vz = 0;
    if (z.state === 'throw') {
      face();
      if (z.st > 0.75 && !z.thrown) { // lead the target a little
        z.thrown = true; const T = 0.9, tx = P.pos.x + P.vel.x * 0.45, tz = P.pos.z + P.vel.z * 0.45, y0 = z.y + 1.9;
        const m = new THREE.Mesh(this.globGeo, this.globMat); m.position.set(z.x, y0, z.z); this.scene.add(m);
        this.globs.push({ m, v: new THREE.Vector3((tx - z.x) / T, (P.pos.y - y0 + 0.5 * 12 * T * T) / T, (tz - z.z) / T) }); g.audio.swipe(here);
      }
      if (z.st > 1.2) { z.state = 'move'; z.st = 0; z.thrown = false; z.special = 3.2 + Math.random() * 2; }
    } else if (z.state === 'windup') { // the Bouncer lowers his head
      if (z.st < 0.55) { z.cx = dx / dist; z.cz = dz / dist; } face(10);
      if (Math.random() < dt * 24) g.fx.dirt(_v.set(z.x, z.y + 0.05, z.z));
      if (z.st > 0.95) { z.state = 'charge'; z.st = 0; z.hitDone = false; }
    } else if (z.state === 'charge') {
      const v = 10.5; z.vx = z.cx * v; z.vz = z.cz * v; z.x += z.vx * dt; z.z += z.vz * dt; z.yaw = lerpAngle(z.yaw, Math.atan2(z.cx, z.cz), Math.min(1, dt * 12));
      if (Math.floor(z.st * 7) !== Math.floor((z.st - dt) * 7)) { g.audio.stomp(here); if (dist < 12) P.shake(0.08); }
      if (!z.hitDone && dist < 1.55 && Math.abs(P.pos.y - z.y) < 1.4) { z.hitDone = true; P.hurt(80, z); P.shove(z.cx * 13, z.cz * 13); g.audio.clang(here); }
      for (const o of this.list) if (!o.dead && o !== z && o.kind !== 'boss' && o.state === 'move' && Math.hypot(o.x - z.x, o.z - z.z) < 1.1) { o.state = 'down'; o.st = 0; } // he does not go round them
      const pos = { x: z.x + z.cx * 0.35, z: z.z + z.cz * 0.35 }, wall = g.level.push(pos, 0.42, z.y, 'dead');
      if (wall && z.st > 0.12) { z.state = 'stun'; z.st = 0; g.audio.clang(here); g.audio.stomp(here); g.fx.sparks(_v.set(z.x + z.cx * 0.6, z.y + 1.3, z.z + z.cz * 0.6).clone(), 24, new THREE.Vector3(-z.cx, 0.4, -z.cz)); P.shake(Math.max(0, 0.35 - dist * 0.02)); }
      else if (z.st > 1.5) { z.state = 'move'; z.st = 0; z.special = 5 + Math.random() * 3; }
    } else if (z.state === 'stun') { if (z.st > 2.6) { z.state = 'move'; z.st = 0; z.special = 4 + Math.random() * 3; } }
    else if (z.state === 'scream') {
      face();
      if (z.st > 1.1 && !z.sung) { z.sung = true; this.rage = 6; g.audio.cry('soprano', here); g.fx.ring(new THREE.Vector3(z.x, z.y + 1.6, z.z), 0xd8d0ff); P.shake(0.3); g.sung = 1; }
      if (z.st > 2.3) { z.state = 'move'; z.st = 0; z.sung = false; z.special = 9 + Math.random() * 4; }
    } else if (z.state === 'fuse') { // lit
      this.step(z, dt, dx / dist, dz / dist, z.speed * 0.6, Math.atan2(dx, dz));
      if (Math.random() < dt * 40) g.fx.flame(_v.set(z.x, z.y + 1.2, z.z));
      if (z.st > 0.95) this.kill(z, 'body', { fuse: true });
    }
  }
  addPool(x, z, r, life, y = 0) {
    const m = new THREE.Mesh(this.poolGeo, this.poolMat.clone()); m.position.set(x, y + 0.024 + Math.random() * 0.006, z); m.rotation.y = Math.random() * 6; m.renderOrder = 2; this.scene.add(m);
    this.pools.push({ m, x, y, z, r, t: 0, life }); if (this.pools.length > 12) this.pools[0].t = Math.max(this.pools[0].t, this.pools[0].life - 0.5);
  }
  updateAcid(dt) {
    const g = this.game, P = g.player;
    for (let i = this.globs.length - 1; i >= 0; i--) {
      const b = this.globs[i]; b.v.y -= 12 * dt; b.m.position.addScaledVector(b.v, dt);
      if (Math.random() < 0.5) g.fx.glow.emit(b.m.position, _v.set(0, -0.4, 0), GREEN, 0.3, 3);
      const near = b.m.position.distanceTo(_w.set(P.pos.x, P.pos.y + 1, P.pos.z)) < 0.7, wall = g.level.push({ x: b.m.position.x, z: b.m.position.z }, 0.05, b.m.position.y, 'dead', 0, 0.1), floor = g.level.groundAt(b.m.position.x, b.m.position.z, b.m.position.y + 0.3);
      if (near) P.hurt(25, { x: b.m.position.x - b.v.x, z: b.m.position.z - b.v.z });
      if (near || wall || b.m.position.y < floor + 0.08) {
        if (wall) b.m.position.addScaledVector(b.v, -dt * 2);
        this.addPool(b.m.position.x, b.m.position.z, 1.7, 7, Math.max(-20, floor)); g.audio.splash(b.m.position); for (let k = 0; k < 16; k++) g.fx.glow.emit(b.m.position, _v.set((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4), GREEN, 0.5, 8);
        this.scene.remove(b.m); this.globs.splice(i, 1);
      }
    }
    P.inAcid = false;
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const p = this.pools[i]; p.t += dt; const k = Math.min(1, p.t * 4) * Math.min(1, (p.life - p.t) * 1.5);
      p.m.scale.setScalar(Math.max(0.01, p.r * 2.4 * Math.min(1, p.t * 4))); p.m.material.opacity = Math.max(0, k * (0.75 + 0.1 * Math.sin(p.t * 5)));
      if (Math.random() < dt * 5) g.fx.glow.emit(_v.set(p.x + (Math.random() - 0.5) * p.r, p.y + 0.05, p.z + (Math.random() - 0.5) * p.r), _w.set(0, 0.8, 0), GREEN, 0.7, 0);
      if (Math.abs(P.pos.y - p.y) < 0.5 && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < p.r && p.t < p.life - 0.4) { P.inAcid = true; P.acidT = (P.acidT || 0) - dt; if (P.acidT <= 0) { P.acidT = 0.5; P.hurt(12, null, true); } }
      if (p.t >= p.life) { this.scene.remove(p.m); this.pools.splice(i, 1); }
    }
  }

  recycle(z) {
    if (z.kind === 'boss') return;
    const w = this.game.pickSpawnWindow();
    if (!w) return;
    if (z.win && z.win.tearer === z) z.win.tearer = null; z.x = w.spawnX; z.z = w.spawnZ; z.win = null; z.outside = false; this.enter(z, w); z.farT = 0; z.stuckT = 0; z.lastD = 1e9;
  }

  /** over an edge, up a step, out of a pipe: a short arc from one place to the next */
  updateHop(z, dt) {
    const h = z.hop, f = Math.min(1, z.st / h.dur), out = h.squeeze ? Math.min(1, f * 1.6) : f, up = h.y1 > h.y0 ? 0.35 : 0.5;
    z.x = h.x0 + (h.x1 - h.x0) * out; z.z = h.z0 + (h.z1 - h.z0) * out; const k = h.squeeze ? Math.max(0, (f - 0.45) / 0.55) : f; z.y = h.y0 + (h.y1 - h.y0) * (h.y1 > h.y0 ? Math.min(1, k * 1.35) : k * k) + Math.sin(Math.min(1, k) * Math.PI) * up * (h.squeeze ? 0.4 : 1); z.vx = z.vz = 0;
    if (f >= 1) { z.y = h.y1; z.state = 'move'; z.st = 0; z.hop = null; z.pathT = 0; z.lastD = 1e9; if (h.y0 - h.y1 > 1.2) { this.game.audio.thud({ x: z.x, y: z.y, z: z.z }); this.game.fx.dirt(_v.set(z.x, z.y + 0.05, z.z)); } }
  }
  updateMove(z, dt, dx, dz, dist) {
    const g = this.game, L = g.level, P = g.player, lure = L.flowTo;
    let tx, tz, direct = false; const toy = lure ? null : g.toys.call(z);
    if (!z.outside && !lure && dist < 16 && L.onFloor(z.x, z.z)) {
      z.losT = (z.losT ?? 0) - dt;
      if (z.losT <= 0) { z.losT = 0.2; z.los = L.walkLine(z.x, z.y, z.z, P.pos.x, P.pos.y, P.pos.z); }
      direct = z.los && !(z.shy > 0);
    }
    // walking and getting nowhere (a sofa the straight line would step over): take the long way for a bit
    z.shy = (z.shy || 0) - dt; z.nowT = (z.nowT || 0) + dt; if (z.nowT > 0.8) { if (!z.outside && dist > 1.3 && Math.hypot(z.x - (z.wasX ?? 1e9), z.z - (z.wasZ ?? 1e9)) < 0.12) { z.shy = 3; z.pathT = 0; } z.nowT = 0; z.wasX = z.x; z.wasZ = z.z; }
    if (toy) { const a = z.id * 2.4; tx = toy.x + Math.cos(a) * 0.8; tz = toy.z + Math.sin(a) * 0.8; if (Math.hypot(tx - z.x, tz - z.z) < 0.35) { tx = z.x; tz = z.z; z.yaw = lerpAngle(z.yaw, Math.atan2(toy.x - z.x, toy.z - z.z), Math.min(1, dt * 8)); } z.stuckT = 0; }
    else if (direct) { tx = P.pos.x; tz = P.pos.z; }
    else {
      const n = L.route(z);
      if (!n) { if (lure) { tx = lure.x; tz = lure.z; } else { tx = P.pos.x; tz = P.pos.z; } }
      else if (n.win) {
        const w = n.win;
        z.win = w;
        const ox = w.outX, oz = w.outZ, d = Math.hypot(ox - z.x, oz - z.z);
        if (w.planks <= 0 && (!w.climber || w.climber.dead || w.climber.state !== 'climb')) {
          if (d < 0.6) { z.state = 'climb'; z.st = 0; z.cx0 = z.x; z.cz0 = z.z; w.climber = z; return; }
          tx = ox; tz = oz;
        } else if (w.planks > 0) {
          if (!w.tearer || w.tearer.dead || w.tearer.win !== w || w.tearer.state !== 'tear') {
            if (d < 0.5) { z.state = 'tear'; z.st = 0; z.tearT = 0.6; w.tearer = z; return; }
            tx = ox; tz = oz;
          } else { // queue behind
            tx = ox + w.dx * 1.1 + (z.id % 2 ? 0.6 : -0.6) * w.dz; tz = oz + w.dz * 1.1 + (z.id % 2 ? 0.6 : -0.6) * w.dx;
            if (Math.hypot(tx - z.x, tz - z.z) < 0.4) { tx = z.x; tz = z.z; }
          }
        } else { tx = ox + w.dx * 1.0; tz = oz + w.dz * 1.0; }
      } else if (n.hop) { z.state = 'hop'; z.st = 0; z.yaw = Math.atan2(n.x - z.x, n.z - z.z); z.hop = { x0: z.x, y0: z.y, z0: z.z, x1: n.x, y1: n.y, z1: n.z, dur: n.y > z.y ? 0.95 : 0.3 + Math.sqrt(Math.max(0, z.y - n.y) / 7) }; return; }
      else { tx = n.x; tz = n.z; }
    }
    const mx = tx - z.x, mz = tz - z.z, md = Math.hypot(mx, mz);
    // walkers lurch: fast on one foot, nearly still on the other
    const lurch = z.gait === 'walk' && z.kind === 'dead' ? 0.72 + 0.56 * Math.abs(Math.sin(z.phase + z.lurch)) : 1;
    const spd = z.speed * (this.still ? 0 : 1) * (L.def.pace || 1) * (z.slow || 1) * (1 - z.flinch * 0.85) * (g.round.speedMul || 1) * (this.rage > 0 && z.kind === 'dead' ? 1.45 : 1) * lurch;
    if (md > 0.05) {
      const step = Math.min(md, spd * dt);
      z.vx = mx / md * spd; z.vz = mz / md * spd;
      z.x += mx / md * step; z.z += mz / md * step;
      const yaw = Math.atan2(mx, mz);
      z.yaw = lerpAngle(z.yaw, yaw, Math.min(1, dt * 8));
    } else { z.vx = z.vz = 0; }
    // face player when close
    if (dist < 3) z.yaw = lerpAngle(z.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10));
    // attack
    if (z.kind !== 'chemist' && z.kind !== 'soprano' && z.kind !== 'stoker' && dist < (z.crawler ? 1.0 : z.kind === 'bruiser' ? 1.6 : 1.2) && z.attackCd <= 0 && !P.downed && !z.outside && Math.abs(P.pos.y - z.y) < 1.7) {
      z.state = 'attack'; z.st = 0; z.hitDone = false;
      g.audio.swipe({ x: z.x, y: z.y + 1.4, z: z.z });
    }
  }

  updateTear(z, dt, dist) {
    const g = this.game, w = z.win, P = g.player;
    z.x += (w.outX - z.x) * Math.min(1, dt * 6); z.z += (w.outZ - z.z) * Math.min(1, dt * 6);
    z.yaw = lerpAngle(z.yaw, Math.atan2(-w.dx, -w.dz), Math.min(1, dt * 8));
    // swipe at a player standing at the window
    if (dist < 1.9 && z.attackCd <= 0 && !P.downed) { z.state = 'attack'; z.st = 0; z.hitDone = false; z.fromTear = true; g.audio.swipe({ x: z.x, y: z.y + 1.4, z: z.z }); return; }
    z.tearT -= dt;
    if (z.tearT <= 0) {
      if (w.planks > 0) {
        g.level.removePlank(w);
        g.audio.plankRip({ x: w.x, y: 1.5, z: w.z });
        z.tearAnim = 0.5;
        z.tearT = Math.max(0.5, 1.4 - g.round.n * 0.04) * (0.8 + Math.random() * 0.4);
      }
      if (w.planks <= 0) { z.state = 'move'; z.st = 0; w.tearer = null; }
    }
    z.tearAnim = Math.max(0, (z.tearAnim || 0) - dt);
  }

  updateClimb(z, dt) {
    const w = z.win, dur = z.crawler ? 1.6 : 1.2;
    const f = Math.min(1, z.st / dur);
    const ex = w.standX, ez = w.standZ;
    z.x = z.cx0 + (ex - z.cx0) * f; z.z = z.cz0 + (ez - z.cz0) * f;
    z.y = (w.y || 0) + Math.sin(f * Math.PI) * 0.95;
    z.yaw = Math.atan2(-w.dx, -w.dz);
    if (f >= 1) { z.y = w.y || 0; z.outside = false; z.state = 'move'; z.st = 0; w.climber = null; z.win = null; z.lastD = 1e9; }
  }

  updateAttack(z, dt, dist) {
    const g = this.game, P = g.player;
    const dur = z.gait === 'sprint' ? 0.75 : 0.95;
    if (!z.fromTear) {
      const dx = P.pos.x - z.x, dz = P.pos.z - z.z;
      z.yaw = lerpAngle(z.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10));
      if (dist > 0.9 && z.gait !== 'walk') { const s = z.speed * 0.35 * dt; z.x += dx / dist * s; z.z += dz / dist * s; }
    }
    if (z.st > dur * 0.45 && !z.hitDone) {
      z.hitDone = true;
      if (dist < (z.fromTear ? 2.1 : z.kind === 'bruiser' ? 2.1 : 1.6) && !P.downed) g.player.hurt(z.dmg, z);
    }
    if (z.st >= dur) { z.state = z.fromTear && z.win && z.win.planks > 0 ? 'tear' : 'move'; z.st = 0; z.attackCd = 0.45; z.fromTear = false; if (z.state === 'tear') z.tearT = 0.5; else if (z.win) z.win.tearer = null; }
  }

  updateDead(z, dt) {
    const p = z.parts;
    p.shadow.visible = false; p.rig.flash = 0;
    if (z.kind === 'boss') { this.game.boss?.dying(z, dt); return; }
    if (z.remove) return;
    if (z.eaten) { if (this.game.toys.swallow(z, dt)) z.remove = true; return; }
    if (z.flat) { // pressed into the boards, like a thumb on clay
      z.flat = Math.min(1, z.flat + dt * 9); const q = 1 - z.flat * 0.93, s = z.scale || 1, w = 1 + z.flat * 0.55; p.root.position.set(z.x, z.y + 0.02, z.z); p.root.rotation.set(0, z.yaw, 0); p.root.scale.set(s * w, s * q, s * w); if (!z.landed) { z.landed = true; this.game.fx.splat(_v.set(z.x, z.y, z.z)); this.game.audio.gib({ x: z.x, y: z.y + 0.2, z: z.z }); } if (z.st > 7) { p.root.position.y -= (z.st - 7) * 0.1; if (z.st > 9) z.remove = true; } return;
    }
    if (z.st < 0.95) {
      const slow = z.kind === 'bruiser' ? 0.8 : 0.55, f = Math.min(1, z.st / slow), e = f * f, k = Math.sin(Math.min(1, f) * Math.PI);
      if (z.slide) { const L = this.game.level, pos = { x: z.x + z.slide.x * dt, z: z.z + z.slide.z * dt }; if (!z.outside) { L.push(pos, 0.3, z.y, 'dead'); const gy = L.groundAt(pos.x, pos.z, z.y); if (z.y > gy + 0.05) { z.vy = (z.vy || 0) - 16 * dt; z.y = Math.max(gy, z.y + z.vy * dt); } } z.x = pos.x; z.z = pos.z; z.slide.multiplyScalar(Math.max(0, 1 - dt * 5)); }
      if (!this.tick && z.laid) return; z.laid = true;
      p.root.position.set(z.x, z.y, z.z);
   
      if (z.crawler) { // already on the floor: the last of it goes out of the arms
        p.root.rotation.set(0, z.yaw, 0); p.hips.position.y = 0.21 - e * 0.05 + k * 0.05; p.hips.rotation.set(1.3 + e * 0.24, 0, z.fallSpin * e); p.torso.rotation.set(-0.02 - k * 0.2, 0, 0);
        p.neck.rotation.set(-1.1 + e * 0.75, 0.9 * e * Math.sign(z.fallSpin), 0); p.armL.sh.rotation.set(-2.7, 0, 0.2 + e * 0.5); p.armR.sh.rotation.set(-2.7 + e * 1.9, 0, -0.2 - e * 0.5); p.armL.el.rotation.x = -0.3 * (1 - e); p.armR.el.rotation.x = -0.3 - 0.4 * e;
      } else if (z.fall === 'fold') { // knees first, then the face
        const a = Math.min(1, f * 1.8), b = Math.max(0, f * 1.8 - 0.8);
        p.root.rotation.set(0, z.yaw, 0); p.hips.position.y = 0.95 - a * 0.5 - b * 0.32; p.hips.rotation.set(b * 1.45, z.fallSpin * b, 0);
        for (const l of [p.legL, p.legR]) { l.hp.rotation.x = -0.3 * a - b * 0.6; l.kn.rotation.x = 1.9 * a - b * 0.4; }
        p.armL.sh.rotation.set(-0.3 - b * 1.8, 0, 0.3); p.armR.sh.rotation.set(-0.2 - b * 1.2, 0, -0.5); p.neck.rotation.x = 0.4 * a; p.torso.rotation.x = 0.25 * a * (1 - b);
      } else {
        p.root.quaternion.setFromAxisAngle(z.fallAxis, e * Math.PI / 2 * 0.96);
        p.hips.rotation.y = z.yaw + z.fallSpin * e;
        p.root.position.y = z.y + 0.15 * e * z.scale + k * 0.06;
        p.armL.sh.rotation.set(-1.2 - e * 1.4, 0, 0.5 * e); p.armR.sh.rotation.set(-0.8 - e * 1.6, 0, -0.7 * e); p.armL.el.rotation.x = -0.5; p.armR.el.rotation.x = -0.3;
        p.legL.kn.rotation.x = 0.7 * e; p.legR.hp.rotation.x = -0.35 * e; p.legR.kn.rotation.x = 0.4 * e; p.torso.rotation.set(-0.15 * e, 0, 0); p.neck.rotation.set(-0.3 * e, 0.5 * e * Math.sign(z.fallSpin), 0);
      }
      if (f >= 1 && !z.landed) { z.landed = true; this.game.fx.splat(_v.set(z.x + (z.slide?.x || 0), z.y, z.z + (z.slide?.z || 0))); this.game.audio.thud({ x: z.x, y: z.y + 0.2, z: z.z }); }
    } else if (z.st > 8) { p.root.position.y -= dt * 0.35; if (z.st > 11) z.remove = true; }
  }

  // ------------------------------------------------------------ animation
  animate(z, dt, dist) {
    const p = z.parts;
    const speed = Math.hypot(z.vx, z.vz);
    const moving = z.state === 'move' && speed > 0.1;
    const freq = z.gait === 'walk' ? 4.2 : z.gait === 'run' ? 8.5 : z.gait === 'sprint' ? 11 : 3.2;
    if (moving || z.state === 'tear') z.phase += dt * freq * (moving ? 1 : 0.3);
    p.rig.flash = Math.max(0, z.flinch - 0.35);
    if (z.state === 'cold') { p.rig.flash = 0.42; p.root.position.set(z.x + (z.cold - z.st < 0.7 ? Math.sin(z.st * 60) * 0.012 : 0), z.y, z.z); this.boxes(z); return; } // held exactly as they were, and shaking just before it lets go
    // a pose is held until the next beat. fast ones still slide between, or nobody could hit them
    if (!this.tick && z.posed === z.state) { if (speed > 1.6 || z.state === 'hop' || z.state === 'climb' || z.state === 'aloft') { const k = Math.min(1, speed / 3 + (z.state === 'move' ? 0 : 1)), h = z.held; p.root.position.set(h.x + (z.x - h.x) * k, h.y + (z.y - h.y) * k, h.z + (z.z - h.z) * k); this.boxes(z); } return; }
    z.posed = z.state; const H = z.held || (z.held = { x: 0, y: 0, z: 0 }); H.x = z.x; H.y = z.y; H.z = z.z;
    const ph = z.phase, s = Math.sin(ph), c = Math.cos(ph);
    p.root.position.set(z.x, z.y, z.z);
    p.hips.rotation.set(0, 0, 0);
    p.root.rotation.set(0, z.yaw, 0);
    const fl = z.flinch, fd = z.flinchDir || 0;
    if (z.kind === 'boss') { this.game.boss?.pose(z, dt, s, c); this.boxes(z); return; }
    const L = p.legL, R = p.legR, AL = p.armL, AR = p.armR;
    if (z.crawler) {
      p.hips.position.y = 0.21; p.hips.rotation.x = 1.3; // flat on the floor, the clothes dragging behind
      p.torso.rotation.set(-0.02, 0, s * 0.1);
      p.neck.rotation.set(-1.1, 0, 0);
      AL.sh.rotation.set(-2.6 + s * 0.6, 0, 0.2); AR.sh.rotation.set(-2.6 - s * 0.6, 0, -0.2);
      AL.el.rotation.set(-0.3 - Math.max(0, s) * 0.6, 0, 0); AR.el.rotation.set(-0.3 - Math.max(0, -s) * 0.6, 0, 0);
    } else {
      const lean = z.gait === 'walk' ? 0.18 : z.gait === 'run' ? 0.38 : 0.5;
      const amp = z.gait === 'walk' ? 0.45 : 0.85;
      const bob = Math.abs(c) * (z.gait === 'walk' ? 0.04 : 0.08);
      p.hips.position.y = 0.95 - bob + (z.state === 'climb' ? 0 : 0);
      p.hips.rotation.y = s * 0.12;
      p.torso.rotation.set(lean + (z.hunch || 0) + fl * 0.65 * Math.cos(fd), -s * 0.15 + fl * 0.5 * Math.sin(fd), c * 0.08 * (z.gait === 'walk' ? 1.5 : 0.5) - fl * 0.4 * Math.sin(fd));
      p.neck.rotation.set(-lean * 0.6 + Math.sin(ph * 0.5) * 0.1, Math.sin(ph * 0.37) * 0.2, (z.gait === 'walk' ? 0.25 : 0) * Math.sin(z.id) + (z.tilt || 0));
      if (fl) { p.neck.rotation.x += fl * 0.75 * Math.cos(fd); p.neck.rotation.y += fl * 0.5 * Math.sin(fd); } // the face says nothing, so the head has to
      const legA = moving ? amp : 0;
      L.hp.rotation.set(s * legA, 0, 0); R.hp.rotation.set(-s * legA, 0, 0);
      L.kn.rotation.set(Math.max(0, -c) * legA * 1.4 + (moving ? 0.1 : 0.05), 0, 0); R.kn.rotation.set(Math.max(0, c) * legA * 1.4 + (moving ? 0.1 : 0.05), 0, 0);
      if (z.gait === 'walk') {
        const up = -1.25 * z.armsUp;
        AL.sh.rotation.set(up + Math.sin(ph + 1) * 0.15, 0, 0.15); AR.sh.rotation.set(up + Math.sin(ph + 2.5) * 0.15, 0, -0.15);
        AL.el.rotation.set(-0.3, 0, 0); AR.el.rotation.set(-0.2, 0, 0);
      } else {
        AL.sh.rotation.set(-s * 0.9 - 0.3, 0, 0.1); AR.sh.rotation.set(s * 0.9 - 0.3, 0, -0.1);
        AL.el.rotation.set(-1.1, 0, 0); AR.el.rotation.set(-1.1, 0, 0);
      }
      if (fl) { AL.sh.rotation.z -= fl * 0.7; AR.sh.rotation.z += fl * 0.7; AL.sh.rotation.x += fl * 0.4; AR.sh.rotation.x += fl * 0.4; } // thrown open
      if (z.reach && z.kind === 'dead' && z.state === 'move') this.reachOut(z, dist, 1 - fl * 0.8);
      if (z.state === 'climb') {
        const f = Math.min(1, z.st / 1.2);
        L.hp.rotation.x = -1.2 * Math.sin(f * Math.PI); R.hp.rotation.x = -0.6 * Math.sin(f * Math.PI);
        L.kn.rotation.x = 1.6 * Math.sin(f * Math.PI); R.kn.rotation.x = 1.2 * Math.sin(f * Math.PI);
        p.torso.rotation.x = 0.5 * Math.sin(f * Math.PI);
        AL.sh.rotation.x = AR.sh.rotation.x = -1.6;
      }
      if (z.kind === 'bruiser') { p.torso.rotation.x = 0.12; p.neck.rotation.set(0.05, 0, 0); AL.sh.rotation.set(-0.35 - s * 0.3, 0, -0.16); AR.sh.rotation.set(-0.35 + s * 0.3, 0, 0.16); AL.el.rotation.x = AR.el.rotation.x = -0.9; }
      if (z.kind === 'chemist') { p.torso.rotation.x = 0.35; AL.sh.rotation.set(-0.5 + s * 0.2, 0, 0.2); AR.sh.rotation.set(-0.7 - s * 0.2, 0, -0.2); AL.el.rotation.x = AR.el.rotation.x = -1.1; }
      if (z.kind === 'soprano') { p.torso.rotation.set(-0.08, 0, Math.sin(ph * 0.5) * 0.06); p.neck.rotation.set(0.1, Math.sin(ph * 0.3) * 0.5, 0.35); AL.sh.rotation.set(-0.45, 0, 0.22); AR.sh.rotation.set(-0.5, 0, -0.22); AL.el.rotation.x = AR.el.rotation.x = -1.35; } // hands folded, as if about to sing
      if (z.kind === 'stoker' || z.state === 'fuse') { AL.sh.rotation.set(-0.7 + s * 0.6, 0, 0.5); AR.sh.rotation.set(-0.7 - s * 0.6, 0, -0.5); AL.el.rotation.x = AR.el.rotation.x = -1.3; }
      if (z.state === 'throw') { const f = Math.min(1, z.st / 0.75), g = Math.max(0, (z.st - 0.75) / 0.3); AR.sh.rotation.set(-3.0 * f + Math.min(1, g) * 2.2, 0, -0.2); AR.el.rotation.x = -0.9 + Math.min(1, g) * 0.7; p.torso.rotation.x = 0.1 - f * 0.35 + Math.min(1, g) * 0.8; }
      if (z.state === 'windup') { const f = Math.min(1, z.st / 0.6); p.torso.rotation.x = 0.12 + f * 0.6; p.hips.position.y = 0.95 - f * 0.14; L.hp.rotation.x = -0.6 * f + Math.max(0, Math.sin(z.st * 16)) * 0.35; L.kn.rotation.x = 0.9 * f; R.hp.rotation.x = 0.4 * f; R.kn.rotation.x = 0.4 * f; AL.sh.rotation.x = AR.sh.rotation.x = 0.7 * f; }
      if (z.state === 'charge') { const q = z.st * 15, a = Math.sin(q); p.torso.rotation.set(0.75, a * 0.15, 0); p.neck.rotation.x = -0.3; L.hp.rotation.x = a * 1.1; R.hp.rotation.x = -a * 1.1; L.kn.rotation.x = Math.max(0, -Math.cos(q)) * 1.5; R.kn.rotation.x = Math.max(0, Math.cos(q)) * 1.5; AL.sh.rotation.set(-1.2, 0, 0.3); AR.sh.rotation.set(-1.2, 0, -0.3); }
      if (z.state === 'stun') { const w = Math.sin(z.st * 6); p.hips.position.y = 0.55; p.torso.rotation.set(0.55, 0, w * 0.12); p.neck.rotation.set(0.5, 0, w * 0.3); L.hp.rotation.x = -1.4; L.kn.rotation.x = 1.5; R.hp.rotation.x = 0.1; R.kn.rotation.x = 1.6; AL.sh.rotation.set(-0.7, 0, 0.1); AR.sh.rotation.set(-0.2, 0, -0.5); }
      if (z.state === 'scream') { const f = Math.min(1, z.st / 1.1), o = z.st > 1.1; p.torso.rotation.set(o ? 0.35 : -0.35 * f, 0, 0); p.neck.rotation.set(o ? 0.1 : -0.5 * f, 0, o ? Math.sin(z.st * 40) * 0.06 : 0); AL.sh.rotation.set(o ? -0.6 : 0.3 * f, 0, o ? 0.9 : 0.2 + f); AR.sh.rotation.set(o ? -0.6 : 0.3 * f, 0, o ? -0.9 : -0.2 - f); }
      if (z.state === 'down') { const f = z.st < 0.25 ? z.st / 0.25 : z.st > 1 ? Math.max(0, 1 - (z.st - 1) / 0.5) : 1; p.hips.position.y = 0.95 - f * 0.72; p.hips.rotation.x = -f * 1.4; L.hp.rotation.x = -0.6 * f; L.kn.rotation.x = 0.9 * f; AL.sh.rotation.x = AR.sh.rotation.x = -2.6 * f; }
      if (p.lamp) { const l = p.lamp.material.color; if (z.kind === 'bruiser') l.setRGB(1, 0.35 + 0.25 * Math.sin(z.phase + z.st * 6), 0.1); if (z.kind === 'stoker') { const k = z.state === 'fuse' ? 1 + Math.sin(z.st * 17) * 0.6 : 0.7 + 0.25 * Math.sin(z.st * 4); l.setRGB(k, k * 0.42, k * 0.08); p.lamp.scale.setScalar(z.state === 'fuse' ? 1 + z.st * 0.7 : 1); } if (z.kind === 'chemist') p.lamp.scale.y = z.special > 0 ? Math.max(0.2, 1 - z.special / 5) : 1; }
      if (z.state === 'hop') { const f = Math.min(1, z.st / z.hop.dur), k = Math.sin(f * Math.PI), sq = z.hop.squeeze && f < 0.5; p.torso.rotation.x = sq ? 1.2 * (1 - f * 2) + 0.2 : 0.45 * k; AL.sh.rotation.set(sq ? -2.7 : -1.6 - k, 0, 0.3); AR.sh.rotation.set(sq ? -2.5 : -1.4 - k, 0, -0.3); L.hp.rotation.x = -0.9 * k; L.kn.rotation.x = 1.3 * k; R.hp.rotation.x = -0.3 * k; R.kn.rotation.x = 0.9 * k; if (sq) p.hips.position.y = 0.5 + f * 0.9; }
      if (z.state === 'aloft') { const q = z.st * 5 + z.id, a = Math.sin(q), b = Math.cos(q * 0.8), h = z.lift?.kind === 'hook'; p.root.rotation.y = z.yaw + (h ? 0 : z.st * 0.9); p.hips.position.y = 0.95; p.hips.rotation.set(h ? 0.25 : 0.3 + a * 0.25, 0, b * 0.24); p.torso.rotation.set(h ? -0.2 : 0.2, 0, a * 0.15); p.neck.rotation.set(h ? -0.6 : -0.2 + b * 0.2, 0, a * 0.2); AL.sh.rotation.set(-1.5 + a * 0.7, 0, 0.9 + b * 0.3); AR.sh.rotation.set(-1.5 - a * 0.7, 0, -0.9 + b * 0.3); AL.el.rotation.x = AR.el.rotation.x = -0.5; L.hp.rotation.x = -0.5 + a * 0.6; R.hp.rotation.x = -0.5 - a * 0.6; L.kn.rotation.x = 0.8 - a * 0.5; R.kn.rotation.x = 0.8 + a * 0.5; }
      if (z.state === 'dance') { const q = z.st * 6.8 + (z.id % 7), a = Math.sin(q), u = Math.abs(Math.cos(q)), m = z.id % 3; p.root.rotation.y = z.yaw + z.st * (m === 1 ? -2.6 : 2.6) * (m === 2 ? 0 : 1) + (m === 2 ? a * 0.6 : 0); p.hips.position.y = 0.93 + u * 0.09; p.hips.rotation.set(0, 0, a * 0.12); p.torso.rotation.set(0.02, 0, -a * 0.2); p.neck.rotation.set(-0.1, 0, a * 0.32); L.hp.rotation.x = -Math.max(0, a) * 0.8; L.kn.rotation.x = Math.max(0, a) * 1.3; R.hp.rotation.x = -Math.max(0, -a) * 0.8; R.kn.rotation.x = Math.max(0, -a) * 1.3; // each has one step they know
        if (m === 0) { AL.sh.rotation.set(-1.5, 0, 0.9); AR.sh.rotation.set(-1.2, 0, 0.2); AL.el.rotation.x = -0.2; AR.el.rotation.x = -1.3; } else if (m === 1) { AL.sh.rotation.set(-2.9, 0, 0.4 + a * 0.3); AR.sh.rotation.set(-2.9, 0, -0.4 + a * 0.3); AL.el.rotation.x = AR.el.rotation.x = -0.4; } else { AL.sh.rotation.set(-0.6 - a * 0.9, 0, 0.5); AR.sh.rotation.set(-0.6 + a * 0.9, 0, -0.5); AL.el.rotation.x = AR.el.rotation.x = -1.4; } }
      if (z.state === 'rise') { AL.sh.rotation.x = AR.sh.rotation.x = -2.8 + Math.sin(z.st * 8) * 0.3; }
    }
    if (z.state === 'tear') {
      const k = (z.tearAnim || 0) / 0.5;
      AL.sh.rotation.set(-1.6 + k * 0.9, 0, 0.1); AR.sh.rotation.set(-1.6 + k * 1.1, 0, -0.1);
      AL.el.rotation.x = -0.2 - k * 1.2; AR.el.rotation.x = -0.2 - k * 1.0;
      p.torso.rotation.x = 0.3 - k * 0.3;
    }
    if (z.state === 'attack') {
      const dur = z.gait === 'sprint' ? 0.75 : 0.95;
      const f = Math.min(1, z.st / dur);
      const sw = f < 0.4 ? f / 0.4 : 1 - (f - 0.4) / 0.6;
      const arm = z.id % 2 ? AR : AL, off = z.id % 2 ? AL : AR, bite = f < 0.4 ? -sw : sw; // the head goes back, then comes at you
      arm.sh.rotation.set(-2.6 + (f < 0.4 ? -0.3 * sw : 2.4 * (1 - sw)), 0, 0);
      arm.el.rotation.x = -0.5 * sw;
      off.sh.rotation.set(-1.5 - 0.25 * bite, 0, z.id % 2 ? 0.12 : -0.12); off.el.rotation.x = -0.15 - 0.5 * sw;
      p.torso.rotation.x = (z.crawler ? 0 : 0.3) + (f > 0.4 ? 0.4 * sw : -0.2 * sw); p.neck.rotation.x = (z.crawler ? -1.1 : -0.15) + bite * 0.42;
    }
    if (z.state === 'shock') {
      const j = () => (Math.random() - 0.5) * 0.8;
      p.torso.rotation.set(j(), j(), j()); AL.sh.rotation.set(-1.5 + j(), j(), j()); AR.sh.rotation.set(-1.5 + j(), j(), j());
      p.neck.rotation.set(j(), j(), j());
    }
    this.boxes(z);
    p.shadow.visible = z.state !== 'rise';
  }
  /** arms out to wherever you are now, further the nearer you get */
  reachOut(z, dist, hold) {
    const p = z.parts, P = this.game.player, k = 0.62 + 0.38 * Math.max(0, Math.min(1, (9 - dist) / 6.5)); p.torso.updateWorldMatrix(true, false); _d.set(P.pos.x, P.pos.y + (P.eye || 1.6) - 0.3, P.pos.z); p.torso.worldToLocal(_d);
    for (const s of [0, 1]) { if (!(z.reach & (s + 1))) continue; const a = s ? p.armR : p.armL; _v.copy(_d).sub(a.sh.position); _v.x += s ? 0.13 : -0.13; _v.normalize(); if (_v.z < 0.25) { _v.z = 0.25; _v.normalize(); } _w.set(s ? 0.1 : -0.1, -1, 0.45).normalize().lerp(_v, k * hold).normalize(); _w.x += Math.sin(z.phase * 0.9 + s * 2.1) * 0.06; _w.y += Math.sin(z.phase * 1.3 + s * 1.7) * 0.07; a.sh.quaternion.setFromUnitVectors(DOWN, _w.normalize()); a.el.rotation.set(-0.1 - (1 - k) * 0.7 - (1 - hold) * 0.8, 0, 0); }
  }
  boxes(z) { // hitboxes, from the pose
    const p = z.parts; p.root.updateMatrixWorld(true);
    const hb = z.hb || (z.hb = { head: new THREE.Vector3(), chest: new THREE.Vector3(), hip: new THREE.Vector3(), foot: new THREE.Vector3(), top: new THREE.Vector3(), seat: new THREE.Vector3(), s: 1 });
    p.head.getWorldPosition(hb.head);
    p.neck.getWorldPosition(hb.chest); hb.chest.y -= 0.14;
    p.hips.getWorldPosition(hb.hip);
    hb.foot.set(z.x, z.y + 0.1, z.z); hb.seat.copy(hb.hip);
    hb.s = p.root.scale.x * (z.kind === 'boss' ? 1.1 : 1); hb.hr = 0.215 * hb.s * p.head.scale.x; hb.br = z.kind === 'boss' ? 0.25 * hb.s : hb.s * (z.kind === 'bruiser' ? 0.27 : z.kind === 'stoker' ? 0.24 : 0.2 * Math.max(0.95, z.fat || 1)); // the head you see is the head you hit
    if (z.kind !== 'boss') { const q = p.set.size, e = p.head.matrixWorld.elements; hb.lr = hb.s * Math.min(0.27, Math.max(0.17, q.wide * 0.95)); hb.seat.lerp(hb.foot, Math.min(0.5, (hb.lr - 0.16 * hb.s) * 1.6)); hb.top.set(e[4], e[5], e[6]).multiplyScalar(Math.max(0.02, q.top - 0.2)).add(hb.head); } // hats and topknots are head too, a long skirt is leg
  }

  clear() { this.feet.update([]); this.buttons.update([], 0, this.game.camera.position); for (const z of this.list) this.scene.remove(z.parts.root); this.list = []; for (const p of this.pools) this.scene.remove(p.m); this.pools = []; for (const b of this.globs) this.scene.remove(b.m); this.globs = []; this.rage = 0; }
}

const GREEN = new THREE.Color(0x8dff4a);

function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

function raySphere(o, d, c, r) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - cc; if (disc < 0) return null;
  const t = -b - Math.sqrt(disc); return t > 0 ? t : null;
}
// ray vs capsule: closest approach between ray and segment
function rayCapsule(o, d, a, b, r) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const wx = o.x - a.x, wy = o.y - a.y, wz = o.z - a.z;
  const A = d.x * d.x + d.y * d.y + d.z * d.z, B = d.x * ux + d.y * uy + d.z * uz, C = ux * ux + uy * uy + uz * uz;
  const Dd = d.x * wx + d.y * wy + d.z * wz, E = ux * wx + uy * wy + uz * wz;
  const den = A * C - B * B;
  let s, t;
  if (den < 1e-8) { t = 0; s = B > C ? Dd / B : E / C; }
  else { t = (B * E - C * Dd) / den; s = (A * E - B * Dd) / den; }
  s = Math.max(0, Math.min(1, s));
  t = Math.max(0, (B * s - Dd) / A);
  const px = o.x + d.x * t - (a.x + ux * s), py = o.y + d.y * t - (a.y + uy * s), pz = o.z + d.z * t - (a.z + uz * s);
  const dist2 = px * px + py * py + pz * pz;
  if (dist2 > r * r) return null;
  return Math.max(0, t - Math.sqrt(r * r - dist2));
}
