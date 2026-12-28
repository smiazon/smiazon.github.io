// DEAD SHIFT — game rules: rounds, points, damage, explosives, power-ups, perks, last stand, killcams.
import * as THREE from 'three';
import { Field } from './field.js';
import { WeaponSystem, WEAPONS, DIES, stats } from './weapons.js';
import { ZombieManager, roundHealth, SPECIALS } from './zombies.js';
import { Player } from './player.js';
import { FX } from './fx.js';
import { Toys } from './toys.js';
import { World, PERKS, POWERUPS } from './world.js';
import { ps2, rimUniform } from './ps2.js';
import { Job } from './job.js';
import { Wardrobe } from './bodies.js';
import { KEEPSAKES } from './service.js';

const D2R = Math.PI / 180, _c = new THREE.Color(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion();
const MAX_ALIVE = 24;
const _m1 = new THREE.Vector3();
const NO_BOSS = { reset() {}, update() {}, active: false, burn: 0, z: null };

export function roundCount(r) {
  const t = [6, 8, 13, 18, 24];
  if (r <= 5) return t[r - 1];
  return Math.floor(24 + (r - 5) * 4.5 + Math.pow(r - 5, 2) * 0.25);
}

export class Game {
  /** map: null is the old picture house (map.js); anything else is a map file from maps/ */
  constructor({ audio, input, hud, tex, settings, service, map = null }) {
    this.map = map; this.mapId = map.id;
    this.service = service; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.audio = audio; this.input = input; this.hud = hud; this.tex = tex; this.settings = settings;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06070a);
    this.scene.fog = new THREE.FogExp2(0x14100c, 0.030);
    this.look = { dark: new THREE.Vector3(1, 1, 1), light: new THREE.Vector3(1, 1, 1) }; this.blackout = 0;
    this.baseFov = settings.fov;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, innerWidth / innerHeight, 0.05, map?.sight || 160);
    this.scene.add(this.camera);
    this.level = new Field(this.scene, tex, map); map.build(this.level); this.level.finish(); const Z = this.zones = this.level.zones; this.lookZone = this.level.start;
    this.level.zoneNames = (zs) => zs.map((z) => Z[z]?.name).filter(Boolean).join(' and ').toLowerCase();
    this.fx = new FX(this.scene, this.camera, this.level);
    this.player = new Player(this);
    this.weapons = new WeaponSystem(this);
    this.zombies = new ZombieManager(this);
    if (map.area) this.dressCast();
    this.world = new World(this);
    this.quest = new Job(this, map.job);
    this.boss = NO_BOSS;
    this.muzzle = new THREE.PointLight(0xffb050, 0, 9, 1.5); this.scene.add(this.muzzle);
    // one spare spotlight: your torch when the lamps are out, the Projectionist's beam when they are not
    this.spot = new THREE.SpotLight(0xffe8c0, 0, 30, 0.42, 0.55, 1.1); this.scene.add(this.spot, this.spot.target); this.spotBusy = false;
    // the lamp nearest to you casts real shadows
    this.sun = new THREE.SpotLight(0xffc07a, 0, 18, 1.12, 0.6, 1.0); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.003; this.sun.shadow.normalBias = 0.04; this.sun.shadow.camera.near = 0.4; this.scene.add(this.sun, this.sun.target); this.sunK = 0;
    this.muzzleT = 0;
    this.time = 0;
    this.projectiles = []; this.toys = new Toys(this);
    this.nadeGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.11, 6);
    this.nadeMat = ps2(new THREE.MeshLambertMaterial({ color: 0x3a4a2a }));
    this.shellMat = ps2(new THREE.MeshLambertMaterial({ color: 0xb08a30, emissive: 0x442200 }));
    this.shotSeq = 1; this.shotKills = new Map();
    this.inputEnabled = false;
    this.pendingKillcam = null; this.lastMultiCam = -100;
    this.reset();
  }
  /** a map made of older places: everybody wears what they wore there */
  dressCast() {
    const W = this.zombies.wear, A = this.map.area; if (W.cast) return; const by = {}; for (const a of new Set(Object.values(A).map((q) => q[0]))) { const w = by[a] = new Wardrobe(this.tex, a); for (const [k, v] of Object.entries(w.sets)) W.sets[k] = W.sets[k] || v; }
    W.outfit = (z) => { const [a, o] = A[z] || Object.values(A)[0]; return by[a].outfit(o); };
  }
  /** how far everybody who is still coming has to walk. the ones left far behind, or on another floor, come in again nearer to you */
  gather(dt) {
    this.gatherT = (this.gatherT || 0) - dt; if (this.gatherT > 0) return; this.gatherT = 0.5; const L = this.level, P = this.player.pos; if (L.flowTo) return;
    if (this.zombies.still) return;
    for (const z of this.zombies.list) { if (z.dead || z.outside || z.state === 'rise') { z.lostT = 0; continue; } const d = L.distAt(z.x, z.y, z.z), seen = Math.abs(z.y - P.y) < 5 && Math.hypot(z.x - P.x, z.z - P.z) < 40; z.lostT = d > 62 && !seen ? (z.lostT || 0) + 0.5 : 0; if (z.lostT > 3) { z.lostT = 0; this.zombies.recycle(z); } }
  }
  get night() { return !!this.service?.d.night && this.service.d.endings > 0; }

  /** hand everything back to the graphics card before another map is built */
  dispose() { const seen = new Set(); for (const sc of [this.scene, this.weapons.scene]) sc.traverse((o) => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); for (const k of ['map', 'alphaMap']) m[k]?.dispose(); m.dispose(); } /* a shared picture is sent up again when it is next wanted */ o.shadow?.map?.dispose?.(); if (o.isInstancedMesh) o.dispose(); }); this.scene.clear(); this.weapons.scene.clear(); }

  later(fn, delay) { this.timers.push({ fn, t: delay }); }

  reset() {
    this.timers = [];
    this.zombies.clear(); this.boss.reset(); this.quest.reset(); this.keep = this.service?.keep || 'none'; this.freeDoor = this.keep === 'key'; this.sung = 0; this.won = false;
    this.level.resetState?.();
    this.world.resetState?.();
    this.fx.clear?.(); this.level.revive?.(this);
    for (const p of this.projectiles) this.scene.remove(p.m); this.projectiles = []; this.toys.clear();
    for (const p of this.world.powerups) this.scene.remove(p.grp); this.world.powerups = [];
    this.player.reset();
    const sp = this.level.spawnPoint();
    this.player.spawn(sp.x, sp.z, sp.yaw || 0, sp.y || 0);
    this.weapons.slots = []; this.weapons.lent = null;
    this.weapons.give('kestrel');
    this.weapons.slots[0].reserve = 40;
    this.points = 500; this.bought = 0; this.hud.points(this.points);
    this.power = false;
    this.round = { n: 0, toSpawn: 0, spawned: 0, killed: 0, spawnT: 0, betweenT: 0, active: false, drops: 0, killsSinceDrop: 0, rebuildPts: 0, speedMul: 1, kind: 'normal', plan: [], hold: false };
    this.powerups = { insta: 0, double: 0 };
    this.stats = { kills: 0, headshots: 0, knifeKills: 0, shots: 0, hits: 0, doors: 0, earned: 0, time: 0, specials: 0 };
    this.time = 0; this.creakT = 5;
    this.rebuildT = 0;
    this.pendingKillcam = null; this.lastMultiCam = -100;
    this.lastZone = null;
    this.over = false;
    this.hud.setRound(0);
    this.hud.perks(this.player.perks);
    this.hud.downed(false);
  }

  /** bought: points from the stall, there from the first second */
  start(bought = 0) {
    this.reset();
    if (bought > 0) { this.bought = bought; this.points += bought; this.hud.pourIn(this.points - bought); this.hud.points(this.points, bought); this.later(() => this.audio.buttons(bought), 0.3); }
    this.audio.setHum(false);
    this.betweenRounds(2.5);
    if (this.keep === 'fuse') this.later(() => this.turnOnPower(), 1);
  }

  btnText(a) { return `[${this.input.btn(a)}]`; } // the HUD draws [X] as a key cap

  // ------------------------------------------------------------ points
  addPoints(n) {
    const v = Math.round(n * (this.powerups.double > 0 ? 2 : 1));
    this.points += v; this.stats.earned += v;
    this.hud.points(this.points, v);
  }
  spend(n) {
    if (this.points < n) { this.audio.deny(); this.hud.short(); return false; }
    this.points -= n; this.hud.points(this.points, -n); this.audio.buy(); return true;
  }

  // ------------------------------------------------------------ rounds
  betweenRounds(t) { this.round.active = false; this.round.betweenT = t; }
  startRound() {
    const r = this.round;
    r.n++; r.toSpawn = roundCount(r.n); r.spawned = 0; r.killed = 0; r.spawnT = 1.5; r.active = true; r.drops = 0; r.rebuildPts = 0;
    r.kind = r.n % 6 === 0 && !this.quest.busy ? 'blackout' : 'normal';
    if (r.kind === 'blackout') { r.toSpawn = Math.round(r.toSpawn * 0.7); r.rush = true; }
    this.quest.roundStart(r); if (r.kind === 'blackout') r.rush = true;
    // who is special tonight: a few of each kind, spread through the round
    const e = r.n + (this.night ? 3 : 0); r.plan = [];
    for (const [k, S] of Object.entries(SPECIALS)) if (e >= S.from) { const n = Math.min(Math.ceil(r.toSpawn * S.share), 1 + Math.floor((e - S.from) / 1.5) + (S.cap > 1 ? 1 : 0)); for (let i = 0; i < n; i++) r.plan.push({ k, at: Math.round(r.toSpawn * (0.15 + 0.8 * (i + Math.random()) / n)) }); }
    this.hud.setRound(r.n); this.hud.card(`Round ${r.n}`, r.kind === 'blackout' ? 'Blackout' : '');
    this.audio.roundStart(r.kind === 'blackout');
    if (r.n > 1) this.player.grenades = Math.min(4, this.player.grenades + 2);
    if (r.kind === 'blackout') this.later(() => { this.audio.lampOn(); if (this.service.once('blackout')) this.hud.caption('The lamps are gone and they all run. Follow your torch.', 5); }, 0.6);
  }
  endRound() {
    const r = this.round;
    this.audio.roundEnd(); this.hud.card(`Round ${r.n} done`, `${r.killed} down`, 3); this.quest.roundEnd();
    if (r.kind === 'blackout') { this.addPoints(1000); const P = this.player.pos, f = this.player.forward2d(), q = { x: P.x + f.x * 2, z: P.z + f.z * 2 }; this.level.push(q, 0.5, P.y, 'player'); this.world.spawnPowerup(q.x, q.z, 'ammo', P.y); }
    r.kind = 'normal'; r.dark = false;
    this.betweenRounds(r.n === 1 ? 7 : 9);
  }
  introduce(kind) { this.stats.specials++; if (this.service.once(kind)) this.hud.caption(SPECIALS[kind].tell, 6); }
  spawnInterval() { const n = this.round.n; return Math.max(0.35, 2.2 - n * 0.12); }

  pickSpawnWindow() {
    const L = this.level, P = this.player.pos; if (L.def.reach && L.dist) return this.pickNear();
    const cands = L.spawns.filter((w) => (L.locked ? w.zone === 'c' : L.openZones.has(w.zone)) && !(w.type !== 'window' && Math.hypot(w.x - P.x, w.z - P.z) < 6));
    if (!cands.length) return null;
    const weights = cands.map((w) => { const d = Math.hypot(w.x - P.x, w.z - P.z); return d > (L.def.far || 48) ? 0.02 : 1 / (1 + (d + (w.type === 'window' ? 0 : 4)) / (L.def.near || 9)) ** (L.def.near ? 1.8 : 1); });
    let tot = weights.reduce((a, b) => a + b, 0), r = Math.random() * tot;
    for (let i = 0; i < cands.length; i++) if ((r -= weights[i]) <= 0) return cands[i];
    return cands[0];
  }

  /** on the big map: by how far they would have to walk, so nobody starts behind three floors */
  pickNear() {
    const L = this.level, P = this.player.pos, near = L.def.near, all = []; for (const w of L.spawns) { if (!L.openZones.has(w.zone)) continue; if (w.node === undefined) w.node = L.nodeAt(w.standX, w.y || 0, w.standZ); const d = w.node < 0 ? 1e9 : L.dist[w.node], q = Math.hypot(w.x - P.x, w.z - P.z); if (d > 1e8 || (w.type !== 'window' && q < 6 && Math.abs((w.y || 0) - P.y) < 3)) continue; all.push([w, d + (w.type === 'window' ? 0 : 4)]); }
    all.sort((a, b) => a[1] - b[1]); const c = all.filter((q, i) => i < 3 || q[1] < L.def.far * 1.15); let r = Math.random() * c.reduce((a, q) => a + (q[2] = 1 / (1 + q[1] / near) ** 1.8), 0); for (const q of c) if ((r -= q[2]) <= 0) return q[0]; return c[0]?.[0] || null;
  }

  updateRound(dt) {
    const r = this.round;
    if (r.hold) return; // the last show runs its own crowd
    if (!r.active) {
      r.betweenT -= dt;
      if (r.betweenT <= 0) this.startRound();
      return;
    }
    if (r.spawned < r.toSpawn && this.zombies.alive < MAX_ALIVE) {
      r.spawnT -= dt;
      if (r.spawnT <= 0) {
        const w = this.pickSpawnWindow();
        if (w) {
          let kind = 'dead'; const i = r.plan.findIndex((q) => q.at <= r.spawned && this.zombies.count(q.k) < SPECIALS[q.k].cap + (r.n > 16 ? 1 : 0));
          if (i >= 0) { kind = r.plan[i].k; r.plan.splice(i, 1); }
          this.zombies.spawn(w, r.n, kind); r.spawned++; if (kind !== 'dead') this.introduce(kind);
        }
        r.spawnT = this.spawnInterval() * (0.6 + Math.random() * 0.8);
      }
    }
  }

  // ------------------------------------------------------------ shooting
  newShot() { const id = this.shotSeq++; this.shotKills.set(id, 0); return id; }
  endShot(id) { setTimeout(() => this.shotKills.delete(id), 3000); }

  hitscan(o, d, def, upgraded, shotId, muzzleW, tracer = true, bounce = def.ric || 0, power = 1) {
    const far = def.range || 140, wall = this.level.raycast(o, d, far);
    const beast = this.level.beast, fur = beast?.ray(o, d, wall ? wall.t : far), maxT = fur ?? (wall ? wall.t : far); // Miko stops a bullet and hardly notices
    this.quest.shot(o, d, maxT);
    const hits = this.zombies.raycast(o, d, maxT);
    const pen = 1 + (def.pen || 0);
    let end = o.clone().addScaledVector(d, maxT), stopped = false;
    let factor = power;
    for (let i = 0; i < hits.length && i < pen; i++) {
      const h = hits[i];
      const mult = h.part === 'head' ? def.head : h.part === 'limb' ? 0.8 : 1;
      if (def.burn) this.zombies.ignite(h.z, Math.max(def.dmg * 0.9, roundHealth(this.round.n) * 0.16) / (def.pellets || 1) ** 0.5, shotId);
      this.damageZombie(h.z, def.dmg * mult * factor, h.part, { dir: d, shot: shotId, weapon: def }); if (def.word && !h.z.deflected) this.toys.letter(h.z, h.point, def, shotId); if (def.peg && !h.z.deflected) this.toys.peg(h.z, def, shotId);
      if (h.z.deflected) { this.fx.sparks(h.point, 6, d.clone().negate()); this.audio.clang(h.point, 0.35); end = h.point; stopped = true; break; }
      if (def.stagger && !h.z.dead && h.z.kind === 'dead' && h.z.state === 'move') { h.z.state = 'down'; h.z.st = 0.5; }
      if (def.push && h.z.kind === 'dead') { h.z.kx = d.x * def.push * 0.5; h.z.kz = d.z * def.push * 0.5; }
      this.fx.blood(h.point, h.part === 'head' ? 16 : 8, 2.2, d);
      factor *= 0.7;
      if (i === pen - 1) { end = h.point; stopped = true; }
    }
    if (!stopped && fur) beast.annoy(end.clone());
    else if (!stopped && wall) {
      const n = wall.normal;
      this.fx.hole(end, n);
      this.fx.sparks(end, def.pellets ? 2 : 4, n);
      if (bounce > 0) { const r = d.clone().addScaledVector(n, -2 * d.dot(n)).normalize(); this.hitscan(end.clone().addScaledVector(n, 0.05), r, def, upgraded, shotId, end.clone(), true, bounce - 1, factor * 0.8); }
    }
    if (def.splash) this.explode(end, def.splash.r, def.splash.dmg, shotId, { small: true, noSelf: true });
    if (def.cls === 'FLAME') this.fx.jet(muzzleW, end); else if (def.cls === 'BELL') { if (tracer) this.fx.card('ring', muzzleW.clone().addScaledVector(d, 1.6 + Math.random() * 5), 0.9, 0.22); } else if (tracer) this.fx.tracer(muzzleW, end, upgraded);
  }

  damageZombie(z, dmg, part, src) {
    if (z.dead) return false;
    const killed = this.zombies.damage(z, dmg, part, src);
    if (z.line && !z.deflected && src.weapon) this.toys.share(z, dmg, src); if (!killed && !z.deflected) this.addPoints(10);
    if (killed && src.knife && this.keep === 'punch') this.player.hp = Math.min(this.player.maxHp, this.player.hp + 60);
    this.stats.hits++;
    this.hud.hitmarker(killed, part === 'head', z.deflected);
    if (!z.deflected) this.audio.hitmarker(part === 'head');
    this.audio.flesh({ x: z.x, y: z.y + 1.4, z: z.z }, part === 'head');
    return killed;
  }

  onZombieKilled(z, part, src) {
    const r = this.round;
    r.killed++;
    if (!src.nuke) {
      this.stats.kills++;
      if (part === 'head') this.stats.headshots++;
      if (src.knife) { this.stats.knifeKills++; this.earn('knife'); }
      if (z.kind === 'bruiser') { this.earn('bouncers'); this.addPoints(400); }
      this.addPoints(src.fuse ? 0 : src.knife ? 130 : part === 'head' ? 100 : 60);
    }
    this.quest.onKill(z);
    if (z.kind === 'bruiser' && r.drops < 5) { this.world.spawnPowerup(z.x, z.z, ['ammo', 'insta', 'double'][Math.floor(Math.random() * 3)], z.y); r.drops++; }
    // multi-kill tracking
    if (src.shot && this.shotKills.has(src.shot)) {
      const n = this.shotKills.get(src.shot) + 1; this.shotKills.set(src.shot, n);
      if (n === 4 && this.time - this.lastMultiCam > 25 && !this.pendingKillcam) {
        this.lastMultiCam = this.time;
        this.pendingKillcam = { delay: 0.7, title: 'KILLCAM', subtitle: 'ONE SHOT', accent: '#ffb020', slowmo: 0.45, count: () => this.shotKills.get(src.shot) ?? n };
      }
    }
    // power-up drops
    r.killsSinceDrop++;
    if (!src.nuke && r.drops < 4 && r.killsSinceDrop > 4 && Math.random() < 0.03 + (r.n === 1 && r.killed > 3 && r.drops === 0 ? 0.08 : 0)) {
      const types = Object.keys(POWERUPS);
      let type = types[Math.floor(Math.random() * types.length)];
      if (type === 'nuke' && r.n < 2) type = 'double';
      this.world.spawnPowerup(z.x, z.z, type, z.y); r.drops++; r.killsSinceDrop = 0;
    }
    // round over?
    if (r.spawned >= r.toSpawn && this.zombies.alive === 0 && r.active && !r.hold) {
      this.endRound();
      if (!src.nuke) this.pendingKillcam = { delay: 0.9, title: 'KILLCAM', subtitle: `ROUND ${r.n} FINAL KILL`, accent: '#ff2a2a', slowmo: 0.4 };
    }
  }

  earn(k, n = 1) { for (const id of this.service.add(k, n)) this.hud.caption(`Keepsake earned: ${KEEPSAKES[id].name.toLowerCase()}. ${KEEPSAKES[id].line}`, 6); }
  knifeHit() {
    const z = this.nearestZombieAhead(2.0, 0.45);
    if (!z) return;
    const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
    this.audio.knife(true);
    this.fx.blood(new THREE.Vector3(z.x, z.y + 1.3, z.z), 18, 3, dir);
    this.damageZombie(z, 150 + (this.keep === 'punch' ? roundHealth(this.round.n) * 0.25 : 0), 'body', { knife: true, dir, shot: this.newShot() });
    this.player.shake(0.12);
  }

  nearestZombieAhead(range, minDot) {
    const p = this.player.pos, f = this.player.forward2d();
    let best = null, bd = range;
    for (const z of this.zombies.list) {
      if (z.dead || z.state === 'rise' || z.ghost) continue;
      const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz);
      if (d > bd || Math.abs(z.y - p.y) > 1.8) continue;
      if (d > 0.5 && (dx * f.x + dz * f.z) / d < minDot) continue;
      if (d > 1.2 && !this.level.sight(p.x, p.y + 1.3, p.z, z.x, z.y + 1.2, z.z)) continue;
      bd = d; best = z;
    }
    return best;
  }

  explode(p, r, dmg, shotId, opts = {}) {
    this.quest.blast(p, r); if (!opts.small) this.level.beast?.hear(p, 1);
    if (!opts.small) { this.fx.explosion(p, r); this.audio.explosion(p); }
    else { this.fx.sparks(p, 10, new THREE.Vector3(0, 1, 0)); this.fx.light.position.copy(p); this.fx.light.intensity = 8; this.fx.lightT = 0.1; }
    for (const z of this.zombies.list) {
      if (z.dead) continue;
      const d = Math.hypot(z.x - p.x, z.z - p.z, (z.y + 1) - p.y);
      if (d > r) continue;
      const f = 1 - d / r;
      const dir = new THREE.Vector3(z.x - p.x, 0.5, z.z - p.z).normalize();
      this.damageZombie(z, dmg * (0.35 + 0.65 * f), 'body', { explosive: !opts.small, dir, shot: shotId });
    }
    const pd = this.player.pos.distanceTo(p);
    if (!opts.noSelf && pd < r * 0.55) this.player.hurt(opts.selfDmg ?? 35, null);
    if (!opts.small) { this.player.shake(Math.max(0, 0.6 - pd / (r * 4))); this.input.rumble(1, 1, 300); this.flash = Math.max(this.flash || 0, Math.max(0, 0.35 - pd / 40)); }
  }

  fireChain(o, d, def, upgraded, muzzleW, shotId) {
    const wall = this.level.raycast(o, d, 60);
    const maxT = wall ? wall.t : 60;
    const hits = this.zombies.raycast(o, d, maxT);
    let first = hits[0]?.z;
    if (!first) { // generous cone
      let best = 6 * D2R;
      for (const z of this.zombies.list) {
        if (z.dead || z.state === 'shock') continue;
        const v = new THREE.Vector3(z.x - o.x, z.y + 1.2 - o.y, z.z - o.z); const dist = v.length(); if (dist > 40) continue;
        const ang = v.normalize().angleTo(d);
        if (ang < best && this.level.sight(o.x, o.y, o.z, z.x, z.y + 1.2, z.z)) { best = ang; first = z; }
      }
    }
    const pts = [muzzleW.clone()];
    if (!first) { pts.push(o.clone().addScaledVector(d, maxT)); this.fx.lightning(pts, upgraded); return; }
    const chain = [first]; let cur = first;
    while (chain.length < def.chain) {
      let nb = null, nd = 8;
      for (const z of this.zombies.list) {
        if (z.dead || chain.includes(z) || z.state === 'shock') continue;
        const dd = Math.hypot(z.x - cur.x, z.z - cur.z);
        if (dd < nd && this.level.sight(cur.x, cur.y + 1.2, cur.z, z.x, z.y + 1.2, z.z)) { nd = dd; nb = z; }
      }
      if (!nb) break; chain.push(nb); cur = nb;
    }
    for (const z of chain) {
      pts.push(new THREE.Vector3(z.x, z.y + 1.3, z.z));
      z.state = 'shock'; z.st = 0; z.shockShot = shotId; z.vx = z.vz = 0;
      this.audio.zap({ x: z.x, y: z.y + 1.3, z: z.z });
    }
    this.shotKills.set(shotId, 0);
    this.fx.lightning(pts, upgraded);
    this.stats.hits += chain.length;
    this.hud.hitmarker(true, false);
  }

  launchProjectile(p, d, def, upgraded) {
    if (def.proj.kind && def.proj.kind !== 'moth') { this.toys.launch(p, d, def, upgraded); return; }
    if (def.proj.kind === 'moth') { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fx.pics.moth[0], transparent: true, depthWrite: false })); m.scale.setScalar(0.42); m.position.copy(p); this.scene.add(m); this.projectiles.push({ m, vel: d.clone().multiplyScalar(def.proj.speed), type: 'moth', def, t: Math.random() * 0.3, shot: this.newShot(), up: upgraded }); return; }
    const m = new THREE.Mesh(this.shellGeo || (this.shellGeo = new THREE.CapsuleGeometry(0.04, 0.08, 2, 6).rotateX(Math.PI / 2)), this.shellMat);
    m.position.copy(p);
    this.scene.add(m);
    this.projectiles.push({ m, vel: d.clone().multiplyScalar(def.proj.speed), type: 'shell', def, t: 0, shot: this.newShot(), up: upgraded });
  }
  throwGrenade() {
    const P = this.player; P.grenades--;
    const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
    const m = new THREE.Mesh(this.nadeGeo, this.nadeMat);
    m.position.copy(this.camera.position).addScaledVector(dir, 0.5);
    this.scene.add(m);
    const vel = dir.multiplyScalar(15).add(new THREE.Vector3(0, 3.5, 0)).add(P.vel.clone().multiplyScalar(0.5));
    this.projectiles.push({ m, vel, type: 'nade', t: 0, fuse: 2.4, shot: this.newShot() });
  }
  updateProjectiles(dt) {
    const L = this.level;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]; p.t += dt;
      if (p.type === 'moth') { // they go to whoever is nearest, not in a straight line
        const pr = p.def.proj, at = p.m.position; let best = null, bd = 15; for (const z of this.zombies.list) { if (z.dead || z.ghost) continue; const q = Math.hypot(z.x - at.x, z.y + 1.3 - at.y, z.z - at.z); if (q < bd) { bd = q; best = z; } }
        if (best) _m1.set(best.x - at.x, best.y + 1.3 - at.y, best.z - at.z).normalize().multiplyScalar(pr.speed); else _m1.copy(p.vel).normalize().multiplyScalar(pr.speed); p.vel.lerp(_m1, Math.min(1, dt * 3.4)); _m1.copy(p.vel); _m1.x += Math.sin(p.t * 9 + i) * 2; _m1.y += Math.sin(p.t * 13 + i * 2) * 2; _m1.z += Math.cos(p.t * 8 + i) * 2; const len = _m1.length() * dt; _m1.normalize();
        const wall = L.raycast(at, _m1, len + 0.05); at.addScaledVector(_m1, wall ? 0 : len); if (wall) p.vel.addScaledVector(wall.normal, 5); p.m.material.map = this.fx.pics.moth[[0, 1, 2, 1][Math.floor(p.t * 16) % 4]];
        if ((best && bd < 0.8) || p.t > 6) { this.scene.remove(p.m); p.m.material.dispose(); this.projectiles.splice(i, 1); this.fx.card('zap', at, 1.5, 0.2); this.explode(at.clone(), pr.r, p.t > 6 ? 0 : pr.dmg, p.shot, { small: true, noSelf: true }); setTimeout(() => this.shotKills.delete(p.shot), 3000); } continue;
      }
      const from = p.m.position.clone();
      p.vel.y -= (p.type === 'nade' ? 14 : 4) * dt;
      const step = p.vel.clone().multiplyScalar(dt), len = step.length();
      const dir = step.clone().normalize();
      const hit = len > 0 ? L.raycast(from, dir, len + 0.05) : null;
      if (p.type === 'shell') {
        const zh = this.zombies.raycast(from, dir, len + 0.2)[0];
        p.m.lookAt(from.clone().add(dir));
        const fur = this.level.beast?.ray(from, dir, len + 0.2); if (fur) { const at = from.clone().addScaledVector(dir, fur); this.scene.remove(p.m); this.projectiles.splice(i, 1); this.level.beast.annoy(at); this.explode(at, p.def.proj.r, p.def.proj.dmg, p.shot, { selfDmg: 30 }); setTimeout(() => this.shotKills.delete(p.shot), 3000); continue; }
        if (zh || hit || p.t > 4) {
          const at = zh ? zh.point : hit ? from.addScaledVector(dir, hit.t - 0.1) : from;
          this.scene.remove(p.m); this.projectiles.splice(i, 1);
          const pr = p.def.proj;
          this.explode(at, pr.r, pr.dmg, p.shot, { selfDmg: 30 });
          setTimeout(() => this.shotKills.delete(p.shot), 3000);
          continue;
        }
        p.m.position.add(step);
        if (Math.random() < 0.6) this.fx.big.emit(p.m.position, new THREE.Vector3(0, 0.3, 0), new THREE.Color(0x3a3530), 0.5, -0.5, 1);
      } else {
        if (hit) {
          const n = hit.normal;
          p.m.position.copy(from).addScaledVector(dir, Math.max(0, hit.t - 0.06));
          const vn = p.vel.dot(n);
          p.vel.addScaledVector(n, -1.6 * vn).multiplyScalar(0.55);
          if (Math.abs(vn) > 2) this.audio.bounce(p.m.position);
        } else p.m.position.add(step);
        p.m.rotation.x += dt * 9; p.m.rotation.z += dt * 5;
        if (p.t >= p.fuse) {
          this.scene.remove(p.m); this.projectiles.splice(i, 1);
          const dmg = Math.max(350, roundHealth(this.round.n) * 0.9);
          this.explode(p.m.position.clone().setY(p.m.position.y + 0.2), 5, dmg, p.shot, { selfDmg: 40 });
          setTimeout(() => this.shotKills.delete(p.shot), 3000);
        }
      }
    }
  }

  muzzleLight(p, color) { this.muzzle.position.copy(p); this.muzzle.color.set(color); this.muzzle.intensity = 7; this.muzzleT = 0.05; }

  // ------------------------------------------------------------ aim assist (gamepad)
  aimTargets(maxAng) {
    const o = this.camera.position, f = new THREE.Vector3(); this.camera.getWorldDirection(f);
    let best = null, ba = maxAng;
    for (const z of this.zombies.list) {
      if (z.dead || !z.hb || z.state === 'rise') continue;
      const aim = z.headless ? z.hb.chest : (this.weapons.adsT > 0.5 ? z.hb.chest : z.hb.head);
      const v = aim.clone().sub(o); const d = v.length(); if (d > 35) continue;
      const a = v.normalize().angleTo(f);
      if (a < ba && this.level.sight(o.x, o.y, o.z, aim.x, aim.y, aim.z)) { ba = a; best = { z, v, a, aim }; }
    }
    return best;
  }
  aimAssistFactor() { if (!this.settings.aimAssist) return 1; return this.aimTargets(4.5 * D2R) ? 0.55 : 1; }
  aimAssistPull(dt) {
    if (!this.settings.aimAssist) return [0, 0];
    const ws = this.weapons;
    // ADS snap: while aiming in
    if (ws.adsT > 0 && ws.adsT < 0.95 && this.input.held('ads')) {
      const t = this.aimTargets(9 * D2R);
      if (t) {
        const yaw = Math.atan2(-t.v.x, -t.v.z), pitch = Math.asin(THREE.MathUtils.clamp(t.v.y, -1, 1));
        let dy = yaw - this.player.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        const k = Math.min(1, dt * 14);
        return [dy * k, (pitch - this.player.pitch) * k];
      }
    }
    return [0, 0];
  }

  // ------------------------------------------------------------ perks / power / powerups
  turnOnPower() {
    this.power = true;
    this.audio.powerOn(); this.audio.setHum(true);
    this.hud.message('Power on', 2.6, '#f0c020');
    this.flash = 0.3; this.player.shake(0.3); this.quest.onPower();
  }
  grantPerk(p) {
    if (this.player.downed || this.player.perks.has(p)) return;
    this.player.perks.add(p);
    if (p === 'ironhide') { this.player.maxHp = 250; this.player.hp = 250; }
    this.hud.perks(this.player.perks);
    this.hud.message(PERKS[p].name, 1.6, PERKS[p].css);
  }
  grabPowerup(type) {
    const P = POWERUPS[type];
    this.audio.powerupGrab();
    this.hud.message(P.name, 2.2, P.color);
    if (type === 'ammo') { this.weapons.refill(); this.player.grenades = 4; }
    if (type === 'insta') this.powerups.insta = 30;
    if (type === 'double') this.powerups.double = 30;
    if (type === 'repair') { this.level.repairAll(); this.addPoints(200); this.audio.hammer(this.player.pos); }
    if (type === 'nuke') {
      this.audio.nuke(); this.flash = this.calm ? 0.2 : 0.8; this.player.shake(0.5);
      const list = this.zombies.list.filter((z) => !z.dead && z.kind !== 'boss');
      list.forEach((z, i) => this.later(() => { if (!z.dead) { this.zombies.kill(z, Math.random() < 0.5 ? 'head' : 'body', { nuke: true, explosive: true }); } }, 0.2 + i * 0.06));
      this.addPoints(400);
    }
  }

  // ------------------------------------------------------------ last stand
  playerDown() {
    const P = this.player, W = this.weapons;
    P.downed = true;
    const hadSecond = P.perks.has('secondwind');
    P.perks.clear(); P.maxHp = 100;
    this.hud.perks(P.perks);
    W.saved = { slots: W.slots, cur: W.cur };
    const up = W.slots.find((s) => s.id === 'kestrel' && s.upgraded);
    W.slots = [{ id: 'kestrel', upgraded: up ? up.upgraded : false, mag: up ? 12 : 8, reserve: up ? 60 : 32 }];
    W.switchTo(0, true);
    W.adsT = 0;
    if (hadSecond) { P.secondWindUses++; P.reviveT = 4.5; P.bleedT = 0; }
    else { P.bleedT = 10; P.reviveT = 0; }
    this.audio.hurt();
    this.hud.message(hadSecond ? 'Second wind' : 'You are down', 2, hadSecond ? '#6a9cff' : '#ff5a4a');
  }
  revive() {
    const P = this.player, W = this.weapons;
    P.downed = false; P.hp = P.maxHp; P.lastHit = this.time;
    W.slots = W.saved.slots; W.cur = Math.min(W.saved.cur, W.slots.length - 1);
    W.switchTo(W.cur, true);
    // shove nearby zombies back
    for (const z of this.zombies.list) if (!z.dead && Math.hypot(z.x - P.pos.x, z.z - P.pos.z) < 3) { z.flinch = 1; z.attackCd = 1.5; }
    this.hud.downed(false);
  }
  updateDowned(dt) {
    const P = this.player;
    if (!P.downed) return;
    this.zombies.list.forEach((z) => { if (!z.dead && z.state === 'attack') z.attackCd = 0.5; });
    if (P.reviveT > 0) {
      P.reviveT -= dt;
      this.hud.downed(true, 1 - P.reviveT / 4.5, 'Getting up');
      if (P.reviveT <= 0) this.revive();
    } else {
      P.bleedT -= dt;
      this.hud.downed(true, P.bleedT / 10, 'Bleeding out');
      if (Math.floor(P.bleedT * 1.2) !== Math.floor((P.bleedT + dt) * 1.2)) this.audio.heartbeat();
      if (P.bleedT <= 0) this.gameOver();
    }
  }
  /** you walked out. the shift counts as survived */
  clockOut() {
    if (this.over) return; this.over = true; this.won = true; const full = this.service.found === 6; this.service.d.endings++; if (full) this.service.d.fullEndings++; this.service.save(); this.audio.boss(false); this.hud.downed(false); this.onClockOut?.(full);
  }
  gameOver() {
    if (this.over) return;
    this.over = true;
    this.hud.downed(false);
    this.audio.gameOver();
    this.onGameOver?.();
  }

  /** the first shift teaches by doing: one line, once, at the moment it helps */
  tips(dt) {
    if (this.night || this.boss.active || this.hud.capT > 0 || this.player.downed) return; this.tipT = (this.tipT || 0) - dt; if (this.tipT > 0) return; this.tipT = 0.4;
    const S = this.service, P = this.player.pos, pad = this.input.padUsed, k = (a) => this.btnText(a), say = (id, t, s = 5) => { if (S.d.seen[id]) return false; S.once(id); this.hud.caption(t, s); this.tipT = 4; return true; };
    if (this.time > 0.8 && say('move', pad ? 'Left stick moves, right stick looks' : '[WASD] to move, mouse to look')) return;
    const near = this.zombies.list.filter((z) => !z.dead && z.state !== 'rise' && Math.hypot(z.x - P.x, z.z - P.z) < 13);
    if (near.length && say('aim', pad ? '[LT] takes aim, [LT] again lets go. Heads pay more than bodies' : 'Right click takes aim, right click again lets go. Heads pay more than bodies')) return;
    if (near.some((z) => Math.hypot(z.x - P.x, z.z - P.z) < 2.2) && say('knife', `${k('knife')} for the knife. It pays best of all`)) return;
    if (this.level.windows.some((w) => w.planks < 5 && !w.tearer && Math.hypot(w.x - P.x, w.z - P.z) < 9) && say('board', `Hold ${k('interact')} at a window to board it up`)) return;
    if (this.time > 25 && this.round.n >= 1 && say('run', `${k('sprint')} to run. ${k('crouch')} while running slides`)) return;
    if (this.round.n >= 2 && this.player.grenades > 0 && near.length > 4) say('nade', `${k('grenade')} throws a grenade`);
  }

  // ------------------------------------------------------------ light and air
  /** also runs behind the title screen */
  lighting(dt, t, zone = null) {
    const L = this.level, P = this.camera.position, zn = zone || L.zoneOfPos(P.x, P.z, P.y - 1), Z = this.zones, A = Z[zn]?.look || Z[this.lookZone].look; if (Z[zn]?.look) this.lookZone = zn;
    const dark = this.round.kind === 'blackout' || this.round.dark ? 1 : 0; this.blackout += (dark - this.blackout) * Math.min(1, dt * 1.6); if (Math.abs(dark - this.blackout) < 0.01) this.blackout = dark;
    const k = Math.min(1, dt * 1.8), f = this.scene.fog, B = 1 - this.blackout * 0.66, lit = this.power || zn === L.start ? 1 : 0.86;
    f.color.lerp(_c.setHex(A.fog).multiplyScalar(0.3 + 0.7 * B), k); f.density += (A.den * (1 + this.blackout * 0.7) - f.density) * k; this.scene.background.copy(f.color).multiplyScalar(0.6);
    L.ambient.color.lerp(_c.setHex(A.sky), k); L.ambient.groundColor.lerp(_c.setHex(A.gnd), k); L.ambient.intensity += (A.amb * B * lit - L.ambient.intensity) * k;
    this.look.dark.lerp(_v3.fromArray(A.dark), k); this.look.light.lerp(_v3.fromArray(A.light), k);
    rimUniform.value.copy(L.ambient.color).multiplyScalar(0.85 * (1 - this.blackout * 0.5));
    L.eye = P; L.updateLights(t, dt, this.power, this.blackout); L.updateDecor(t, this.power, dt, this);
    // your own light on the gun
    const near = this.nearestLamp(P), W = this.weapons; if (near) { const d = near.l.position.distanceTo(P), e = Math.min(1, near.l.intensity / 24) * Math.max(0, 1 - d / (near.dist || 16)); W.key.color.lerp(near.l.color, k); W.key.intensity += (0.5 + e * 2.4 - W.key.intensity) * k; _v3.copy(near.l.position).sub(P).normalize().applyQuaternion(_q.copy(this.camera.quaternion).invert()); W.key.position.lerp(_v3, k * 2); }
    W.amb.color.lerp(L.ambient.color, k); W.amb.intensity = 0.55 + L.ambient.intensity * 0.45; W.rim.intensity = 0.5 + B * 0.8;
    // shadows come from the nearest lamp; it hands over in the dark between two
    if (near !== this.sunLamp) { this.sunK = Math.max(0, this.sunK - dt * 5); if (this.sunK === 0) { this.sunLamp = near; if (near) { this.sun.position.copy(near.l.position); this.sun.position.y += 0.35; this.sun.target.position.set(near.l.position.x + 0.01, near.gy || 0, near.l.position.z); this.sun.distance = near.dist ? near.dist * 1.05 : 17; this.sun.shadow.camera.far = this.sun.distance; this.sun.shadow.camera.updateProjectionMatrix(); this.sun.angle = near.wide || 1.12; this.sun.decay = near.l.decay ? Math.min(1, near.l.decay) : 1; this.sun.target.updateMatrixWorld(); this.sun.color.copy(near.l.color); } } } else this.sunK = Math.min(1, this.sunK + dt * 3);
    this.sun.intensity = this.sunLamp ? this.sunLamp.l.intensity * 1.1 * this.sunK : 0;
    // the torch
    if (!this.spotBusy) { const s = this.spot; s.angle = 0.5; s.distance = 34; s.color.setHex(0xffe8c0); s.position.copy(P); s.position.y -= 0.15; this.camera.getWorldDirection(_v3); s.target.position.copy(P).add(_v3); s.target.updateMatrixWorld(); let near = 9; if (this.blackout > 0) { const hit = this.level.raycast(P, _v3, 9); if (hit) near = hit.t; for (const z of this.zombies.list) if (!z.dead) near = Math.min(near, Math.hypot(z.x - P.x, z.z - P.z)); } this.torch = (this.torch ?? 1) + (Math.min(1, 0.16 + near / 9) - (this.torch ?? 1)) * k * 3; s.intensity = this.blackout * 95 * this.torch; }
  }
  nearestLamp(P) { let b = null, bd = 1e9; for (const o of this.level.lights) { if (o.l.intensity < 1 || o.far || (o.slot !== undefined && o.slot < 0)) continue; const d = o.l.position.distanceToSquared(P) * (o === this.sunLamp ? 0.7 : 1); if (d < bd) { bd = d; b = o; } } return b; }

  // ------------------------------------------------------------ main update
  update(dt) {
    const real = dt; if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.12; }
    this.time += dt; this.stats.time += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const tm = this.timers[i]; tm.t -= dt; if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(); } }
    const P = this.player, inp = this.input;
    P.update(dt, inp, this.settings); this.dev?.(dt);
    this.weapons.update(dt, inp, P);
    this.spotBusy = false;
    this.updateRound(dt);
    this.level.live?.(dt, this.time, this); if (this.level.def.reach) { this.level.reach = this.level.def.reach; this.gather(dt); } this.zombies.update(dt); this.level.reach = 0; this.boss.update(dt); this.quest.update(dt, this.time);
    this.updateProjectiles(dt); this.toys.update(dt);
    this.world.update(dt, this.time);
    this.lighting(dt, this.time);
    this.fx.update(dt, real);
    this.updateDowned(dt); this.tips(dt);
    // power-up timers
    for (const k of Object.keys(this.powerups)) this.powerups[k] = Math.max(0, this.powerups[k] - dt);
    // muzzle light
    this.muzzleT -= dt; if (this.muzzleT <= 0) this.muzzle.intensity = 0;
    this.flash = Math.max(0, (this.flash || 0) - dt * 1.5); this.sung = Math.max(0, (this.sung || 0) - dt / 5);
    // camera fov (ADS zoom)
    const def = this.weapons.def;
    const zoom = def ? THREE.MathUtils.lerp(1, def.zoom, this.weapons.adsT) : 1;
    const fov = this.baseFov / zoom * (P.sprinting ? 1.06 : 1);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 18); this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
    // interaction
    let prompt = null;
    this.promptActive = false;
    if (this.inputEnabled && !P.downed) {
      const f = P.forward2d();
      const it = this.world.nearest(P.pos.x, P.pos.z, f.x, f.z, P.pos.y);
      if (it) {
        prompt = it.prompt();
        this.promptActive = true;
        if (it.hold) {
          if (inp.held('interact') && it.win.planks < it.win.max) {
            this.rebuildT += dt * (this.keep === 'hammer' ? 2 : 1);
            if (this.rebuildT > 0.7) {
              this.rebuildT = 0;
              if (this.level.addPlank(it.win)) {
                this.audio.hammer({ x: it.win.innerX, y: it.win.y + 1.5, z: it.win.innerZ });
                this.earn('boards'); if (this.round.rebuildPts < 500) { this.addPoints(this.keep === 'hammer' ? 20 : 10); this.round.rebuildPts += 10; }
              }
            }
          } else this.rebuildT = 0.45;
        } else if (inp.pressed('interact') && it.use) it.use();
      }
    }
    this.hud.prompt(prompt); this.hud.objective(this.boss.active || this.over ? '' : this.quest.objective()); this.hud.boss(this.boss.active ? this.boss.z.hp / this.boss.z.maxHp : 0, this.boss.active && this.boss.open);
    // zone label
    const zn = this.level.zoneOfPos(P.pos.x, P.pos.z, P.pos.y + 0.5);
    if (zn && zn !== this.lastZone && this.zones[zn]) { this.lastZone = zn; this.hud.zone(this.zones[zn].name); }
    let heat = 0; for (const z of this.zombies.list) if (!z.dead && z.state !== 'rise') heat += Math.max(0, 1 - Math.hypot(z.x - P.pos.x, z.z - P.pos.z) / 16) * (z.gait === 'walk' ? 0.09 : 0.16); this.audio.pulse(dt, Math.min(1, heat));
    // ambience
    this.creakT -= dt;
    if (this.creakT <= 0) { this.creakT = 7 + Math.random() * 14; this.audio.creak({ x: P.pos.x + (Math.random() - 0.5) * 20, y: P.pos.y + 3, z: P.pos.z + (Math.random() - 0.5) * 20 }, this.map.area?.[zn]?.[0] || this.mapId); }
    // audio listener
    const fwd = new THREE.Vector3(); this.camera.getWorldDirection(fwd);
    this.audio.listener(this.camera.position, fwd);
    // HUD
    const w = this.weapons.w;
    if (w) { const d = stats(WEAPONS[w.id], w.upgraded); this.hud.ammo(d.name, w.mag, w.reserve, P.grenades, w.mag <= Math.ceil(d.mag * 0.25), DIES[w.upgraded]); }
    else this.hud.ammo('', 0, 0, P.grenades, false);
    const spreadPx = Math.tan(this.weapons.crosshairSpread(P) * D2R) / Math.tan(this.camera.fov * D2R / 2) * (innerHeight / 2);
    this.hud.crosshair(6 + spreadPx, this.weapons.adsT < 0.5 && !P.sprinting && this.weapons.state !== 'drink');
    this.hud.powerups(this.powerups, this.time);
    this.hud.health(P.downed ? 0 : P.hp, P.maxHp); this.hud.update(dt, P.hp / P.maxHp, P.downed);
    if (P.hp < P.maxHp * 0.35 && !P.downed && Math.floor(this.time * 1.4) !== Math.floor((this.time - dt) * 1.4)) this.audio.heartbeat();
  }
}
