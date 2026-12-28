// DEAD SHIFT — interactive world: wall-buys, blast doors, barricades, power, perk machines,
// the trunk of lost property, the mangle and power-ups. How they look: machines.js
import * as THREE from 'three';
import { ps2 } from './ps2.js';
import { glyphTexture } from './textures.js';
import { wallBoard, bigSwitch, drink, trunk, gone, bird, mangle, pot } from './machines.js';
import { WEAPONS, CRATE_POOL, DIES, buildGun, stats } from './weapons.js';

export const MAX_TONICS = 4; // five machines, four slots
export const PERKS = {
  ironhide: { name: 'Thick soup', cost: 2500, color: 0xd09a30, css: '#c8862a', desc: 'much more health', glyph: 'shield' },
  quickdraw: { name: 'Nimble syrup', cost: 3000, color: 0x7a4488, css: '#8a4a9a', desc: 'reload twice as fast', glyph: 'bolt' },
  twinfire: { name: 'Hot pickles', cost: 2000, color: 0x5a8a34, css: '#4f7a2c', desc: 'fire a third faster', glyph: 'twin' },
  stride: { name: 'Kettle tea', cost: 2000, color: 0x2f8480, css: '#2a7470', desc: 'run forever, slide through them', glyph: 'stride' },
  secondwind: { name: 'Smelling salts', cost: 500, color: 0xc8708a, css: '#b04a68', desc: 'get back up once', glyph: 'wing', nopower: true },
};

export const POWERUPS = {
  ammo: { name: 'Full issue', color: '#7dff5a' },
  insta: { name: 'Deadeye', color: '#ff5a4a' },
  double: { name: 'Double pay', color: '#ffd23a' },
  nuke: { name: 'House lights', color: '#ff9a2a' },
  repair: { name: 'Shutters', color: '#5ad7ff' },
};

export class World {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.L = game.level;
    this.items = [];
    this.powerups = [];
    this.crateSpots = [];
    this.metal = ps2(new THREE.MeshPhongMaterial({ map: game.tex.metal, shininess: 36, specular: 0x55555a }));
    this.mats = { m: ps2(new THREE.MeshPhongMaterial({ map: game.tex.neutral, vertexColors: true, shininess: 44, specular: 0x66625a })), g: new THREE.MeshBasicMaterial({ vertexColors: true }) };
    this.dark = ps2(new THREE.MeshLambertMaterial({ color: 0x1c1c1c }));
    this.build();
  }

  add(item) { this.items.push(item); return item; }
  softGlow() { return floorGlow(); }

  resetState() {
    for (const p of this.powerups) this.scene.remove(p.grp); this.powerups = [];
    const c = this.crate;
    if (c) {
      if (c.display) { c.grp.remove(c.display); c.display = null; }
      c.state = 'idle'; c.t = 0; c.uses = 0; c.offerId = null; this.placeCrate(this.crateSpots.find((s) => s.start));
    }
    const up = this.up;
    if (up) { if (up.display) { up.grp.remove(up.display); up.display = null; } up.state = 'idle'; up.weapon = null; up.lo.rotation.x = up.hi.rotation.x = 0; for (const d of Object.values(up.dies)) d.visible = true; }
  }

  build() {
    const g = this.game, L = this.L;
    // ----- doors
    for (const d of Object.values(L.doors)) {
      this.add({
        type: 'door', x: d.x, z: d.z, y: d.y || 0, r: 2.9, hx: d.hx || 0, hz: d.hz || 0, door: d,
        prompt: () => d.open || d.hidden || L.locked || (d.needs && !L.openZones.has(d.needs)) ? null : d.text ? `${g.btnText('interact')} ${d.text}${d.cost ? `  ${g.freeDoor ? 'free' : d.cost}` : ''}` : `${g.btnText('interact')} ${d.verb || 'Clear the door to'} the ${L.zoneNames(d.zones.filter((z) => !L.openZones.has(z)).slice(0, 1)) || 'next room'}  ${g.freeDoor ? 'free' : d.cost}`,
        use: () => { if (d.open || d.hidden || L.locked || (d.needs && !L.openZones.has(d.needs))) return; if (!d.cost); else if (g.freeDoor) { g.freeDoor = false; g.audio.buy(); } else if (!g.spend(d.cost)) return; L.openDoor(d.id); g.audio.doorOpen({ x: d.x, y: (d.y || 0) + 1.5, z: d.z }, d.how); g.stats.doors++; g.player.shake(0.15); },
      });
    }
    // ----- windows
    for (const w of L.windows) {
      this.add({
        type: 'window', x: w.standX, z: w.standZ, y: w.y, r: 1.9, win: w, hold: true,
        prompt: () => w.planks < w.max ? `Hold ${g.btnText('interact')} Board it up` : null,
      });
    }
    // ----- objects
    for (const o of L.objects) {
      const had = this.scene.children.length; if (o.type === 'wallbuy') this.buildWallbuy(o);
      if (o.type === 'power') this.buildPower(o);
      if (o.type === 'perk') this.buildPerk(o);
      if (o.type === 'crate') this.crateSpots.push(o);
      if (o.type === 'upgrade') this.buildUpgrade(o);
      if (L.def.reach || L.def.sight) (this.far = this.far || []).push({ o, list: this.scene.children.slice(had).filter((q) => !q.isLight) });
    }
    this.buildCrate();
  }

  // ------------------------------------------------------------ wall-buys
  buildWallbuy(o) {
    const g = this.game;
    const isNade = o.weapon === 'grenades';
    const def = isNade ? null : WEAPONS[o.weapon];
    const cost = isNade ? 250 : def.cost;
    wallBoard(this, o, isNade ? 'Four frags' : def.name, cost);
    this.add({
      type: 'wallbuy', y: o.y || 0, weapon: o.weapon, x: o.x + o.face.x * 0.8, z: o.z + o.face.z * 0.8, ax: o.x, az: o.z, r: 1.6,
      prompt: () => {
        if (isNade) return g.player.grenades >= 4 ? null : `${g.btnText('interact')} Frag grenades  ${cost}`;
        const has = g.weapons.has(o.weapon);
        if (has) { const ac = has.upgraded ? 4500 : Math.round(cost / 2); return `${g.btnText('interact')} Ammo for the ${stats(def, has.upgraded).name}  ${ac}`; }
        return `${g.btnText('interact')} ${def.name}  ${cost}`;
      },
      use: () => {
        if (isNade) { if (g.player.grenades < 4 && g.spend(cost)) { g.player.grenades = 4; g.audio.buy(); } return; }
        const has = g.weapons.has(o.weapon);
        if (has) {
          const d2 = stats(def, has.upgraded);
          if (has.reserve >= d2.reserve && has.mag >= d2.mag) return g.audio.deny();
          if (!g.spend(has.upgraded ? 4500 : Math.round(cost / 2))) return;
          has.reserve = d2.reserve; g.audio.buy(); return;
        }
        if (!g.spend(cost)) return;
        g.weapons.give(o.weapon, false); g.audio.buy();
      },
    });
  }

  // ------------------------------------------------------------ power
  buildPower(o) {
    const g = this.game;
    { const q = bigSwitch(this, o); this.lever = q.lever; this.lamp = q.lamp; }
    this.add({
      type: 'power', y: o.y || 0, x: o.x + o.face.x * 0.9, z: o.z + o.face.z * 0.9, ax: o.x, az: o.z, r: 1.7,
      prompt: () => g.power ? null : `${g.btnText('interact')} ${o.verb || 'Throw the breaker'}`,
      use: () => { if (g.power) return; g.turnOnPower(); },
    });
  }
  updatePower(dt) {
    if (!this.lever) return;
    const target = this.game.power ? 0.02 : 1.1;
    this.lever.rotation.x += (target - this.lever.rotation.x) * Math.min(1, dt * 6);
    this.lamp.material.color.set(this.game.power ? 0x30ff40 : 0x500000);
  }

  // ------------------------------------------------------------ perks
  buildPerk(o) {
    const g = this.game, P = PERKS[o.perk];
    const q = drink(this, o, P), grp = q.grp, col = new THREE.Color(0xffc870);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshBasicMaterial({ map: floorGlow(), color: P.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.set(0, 0.03, 1.5); grp.add(halo);
    const item = this.add({
      type: 'perk', y: o.y || 0, perk: o.perk, x: o.x + o.face.x * 1.4, z: o.z + o.face.z * 1.4, ax: o.x, az: o.z, r: 1.6, frontMats: q.mats, topMat: q.top, col, halo, jingleT: 10 + Math.random() * 20,
      prompt: () => {
        if (g.player.perks.has(o.perk) || g.player.downed) return null;
        if (!g.power && !P.nopower) return 'No power';
        if (o.perk === 'secondwind' && g.player.secondWindUses >= 3) return null;
        if (g.player.perks.size >= MAX_TONICS) return 'Four is all you can hold down';
        return `${g.btnText('interact')} ${P.name}: ${P.desc}  ${P.cost}`;
      },
      use: () => {
        if (g.player.perks.has(o.perk) || (!g.power && !P.nopower) || g.weapons.state === 'drink') return;
        if ((o.perk === 'secondwind' && g.player.secondWindUses >= 3) || g.player.perks.size >= MAX_TONICS) return;
        if (!g.spend(P.cost)) return;
        g.audio.drink(); g.later(() => g.audio.jingle(o.perk), 1.3);
        g.weapons.startDrink(P.color);
        g.later(() => g.grantPerk(o.perk), 1.8);
      },
    });
    item.grp = grp;
  }
  updatePerks(dt, t) {
    const g = this.game;
    for (const it of this.items) {
      if (it.type !== 'perk') continue;
      const on = (g.power && !(g.blackout > 0.5)) || PERKS[it.perk].nopower;
      const flick = on && Math.sin(t * 5 + it.x) * Math.sin(t * 1.7 + it.z) > 0.93 ? 0.5 : 1;
      it.halo.material.opacity = on ? 0.22 * flick : 0;
      for (const m of it.frontMats) m.color.setScalar(on ? 0.95 * flick : 0.34);
      it.topMat.color.copy(it.col).multiplyScalar(on ? 1.3 * flick : 0.12);
      if (on) {
        it.jingleT -= dt;
        const d = Math.hypot(g.player.pos.x - it.x, g.player.pos.z - it.z);
        if (it.jingleT <= 0) { it.jingleT = 40 + Math.random() * 40; if (d < 10) g.audio.jingle(it.perk); }
      }
    }
  }

  // ------------------------------------------------------------ crate
  buildCrate() {
    const g = this.game;
    const { grp, lid, glow, beam } = trunk(this);
    this.crate = { grp, lid, glow, beam, state: 'idle', t: 0, uses: 0, spot: null, display: null, offer: null, light: new THREE.PointLight(0xffa850, 0, 8, 1.5) };
    this.scene.add(this.crate.light); this.crateNotes = this.crateSpots.map((s) => gone(this, s)); // where it stood last time
    this.placeCrate(this.crateSpots.find((s) => s.start));
    const c = this.crate;
    this.add({
      type: 'crate', get y() { return c.spot.y || 0; }, get x() { return c.grp.position.x + c.spot.face.x * 0.9; }, get z() { return c.grp.position.z + c.spot.face.z * 0.9; }, get ax() { return c.spot.x; }, get az() { return c.spot.z; }, r: 1.8,
      prompt: () => {
        if (c.state === 'idle') return `${g.btnText('interact')} Look through lost property  950`;
        if (c.state === 'offer' && c.offerId) return `${g.btnText('interact')} Take ${WEAPONS[c.offerId].name}`;
        return null;
      },
      use: () => {
        if (c.state === 'idle') { if (!g.spend(950)) return; this.openCrate(); }
        else if (c.state === 'offer' && c.offerId) { g.weapons.give(c.offerId, false); g.audio.buy(); this.closeCrate(); }
      },
    });
  }
  placeCrate(spot) {
    const c = this.crate;
    c.spot = spot; (this.crateNotes || []).forEach((m, i) => { m.visible = this.crateSpots[i] !== spot; });
    c.grp.position.set(spot.x + spot.face.x * 0.45, spot.y || 0, spot.z + spot.face.z * 0.45);
    c.grp.rotation.y = spot.yaw;
    c.light.position.set(c.grp.position.x, (spot.y || 0) + 2.4, c.grp.position.z + spot.face.z * 0.8); c.light.position.x += spot.face.x * 0.8; c.grp.scale.setScalar(1);
  }
  openCrate() {
    const c = this.crate, g = this.game;
    c.state = 'spin'; c.t = 0; c.uses++;
    g.audio.musicBox(4.2);
    c.doll = c.uses > 3 && Math.random() < 0.18;
    // choose result now (excluding owned)
    const pool = [...CRATE_POOL, ...(g.service?.d.seen.musicbox ? [['musicbox', 5]] : [])].filter(([id]) => !g.weapons.has(id) && !(g.weapons.lent && g.weapons.lent.id === id));
    let tot = pool.reduce((a, b) => a + b[1], 0), r = Math.random() * tot;
    c.result = pool[0][0];
    for (const [id, w] of pool) { if ((r -= w) <= 0) { c.result = id; break; } }
    c.cycleT = 0;
  }
  showDisplay(id) {
    const c = this.crate;
    if (c.display) c.grp.remove(c.display);
    let m;
    if (id === 'doll') {
      m = bird(this);
    } else {
      m = buildGun(id, false).group; m.scale.setScalar(1.6); m.rotation.y = Math.PI / 2;
    }
    m.position.set(0, 0.9, 0.3);
    c.display = m; c.grp.add(m);
  }
  closeCrate() {
    const c = this.crate;
    c.state = 'close'; c.t = 0; c.offerId = null;
    if (c.display) { c.grp.remove(c.display); c.display = null; }
  }
  updateCrate(dt, t) {
    const c = this.crate, g = this.game;
    c.t += dt;
    c.beam.rotation.z = Math.sin(t * 0.9) * 0.05; c.beam.position.y = Math.sin(t * 1.4) * 0.06;
    const open = c.state === 'spin' || c.state === 'offer' || c.state === 'doll';
    const lidTarget = open ? -1.95 : 0;
    c.lid.rotation.y += (lidTarget - c.lid.rotation.y) * Math.min(1, dt * 6);
    c.glow.material.opacity = open ? 0.5 + Math.sin(t * 9) * 0.15 : 0;
    c.light.intensity = open ? 5 + Math.sin(t * 13) * 1.5 : 2.6;
    if (c.state === 'spin') {
      c.cycleT -= dt;
      const f = c.t / 4.2;
      if (c.cycleT <= 0) {
        c.cycleT = 0.06 + f * f * 0.3;
        const ids = Object.keys(WEAPONS).filter((x) => x !== 'kestrel');
        this.showDisplay(ids[Math.floor(Math.random() * ids.length)]);
      }
      if (c.display) c.display.position.y = 0.7 + f * 0.6;
      if (c.t >= 4.2) {
        if (c.doll) { c.state = 'doll'; c.t = 0; this.showDisplay('doll'); c.display.position.y = 1.3; g.audio.flutter(); }
        else { c.state = 'offer'; c.t = 0; c.offerId = c.result; this.showDisplay(c.result); c.display.position.y = 1.3; g.audio.crateFind(); }
      }
    } else if (c.state === 'offer') {
      if (c.display) { c.display.position.y = 1.3 - (c.t / 10) * 0.6; c.display.rotation.y = Math.PI / 2 + Math.sin(t * 1.5) * 0.25; }
      if (c.t > 10) this.closeCrate();
    } else if (c.state === 'doll') {
      if (c.display) { const f = Math.sin(Math.floor(t * 12) * 1.3) * 0.8; for (const w of c.display.children) w.rotation.z = w.userData.s * f; c.display.position.set(Math.sin(c.t * 3) * 0.4, 1.3 + c.t * 0.9, 0.4 + c.t * 0.8); c.display.rotation.y = Math.sin(c.t * 2) * 0.8; }
      if (c.t > 2.5) { c.state = 'leave'; c.t = 0; if (c.display) { c.grp.remove(c.display); c.display = null; } g.points += 950; g.hud.points(g.points, 950); g.hud.message('Only a paper bird. The lantern takes the trunk away', 3, '#ffc070'); }
    } else if (c.state === 'leave') {
      c.grp.position.y = (c.spot.y || 0) + c.t * c.t * 0.9; c.grp.rotation.z = Math.sin(c.t * 5) * 0.09; c.grp.scale.setScalar(Math.max(0.05, 1 - Math.max(0, c.t - 1.4) / 1.2));
      if (c.t > 2.6) {
        const others = this.crateSpots.filter((s) => s !== c.spot);
        c.grp.rotation.z = 0; this.placeCrate(others[Math.floor(Math.random() * others.length)] || c.spot);
        c.uses = 0; c.state = 'idle'; c.t = 0;
      }
    } else if (c.state === 'close') { if (c.t > 0.6) c.state = 'idle'; }
  }

  // ------------------------------------------------------------ upgrade machine (Reforger)
  buildUpgrade(o) {
    const g = this.game;
    const q = mangle(this, o), grp = q.grp, light = q.light;
    const up = this.up = { ...q, coreMat: q.core, state: 'idle', t: 0, weapon: null, display: null, dies: {} };
    // three pots of dye. walk to the one you want
    const ready = () => g.power && g.weapons.w && !g.player.downed && g.weapons.state === 'idle';
    Object.entries(DIES).forEach(([id, D], i) => {
      const x = (i - 1) * 0.95, { d, p: stamp } = pot(this, D, i);
      d.position.set(x * 1.25, 0, 2.05); grp.add(d); up.dies[id] = stamp;
      const c = Math.cos(o.yaw), s = Math.sin(o.yaw), wx = o.x + x * 1.25 * c + 2.3 * s, wz = o.z - x * 1.25 * s + 2.3 * c;
      const cost = () => (g.quest?.half ? 0.5 : 1) * (g.weapons.w?.upgraded ? 2500 : 5000);
      this.add({
        type: 'upgrade', y: o.y || 0, die: id, x: wx, z: wz, ax: wx - 2.3 * s, az: wz - 2.3 * c, r: 2,
        prompt: () => {
          if (up.state === 'ready') return `${g.btnText('interact')} Take the ${stats(WEAPONS[up.weapon.id], up.die).name}`;
          if (up.state !== 'idle') return null; if (!g.power) return 'No power'; const w = g.weapons.w; if (!w || g.player.downed) return null;
          return w.upgraded === id ? `The ${stats(WEAPONS[w.id], id).name} already has this dye` : `${g.btnText('interact')} ${D.name}: ${D.line}  ${cost()}`;
        },
        use: () => {
          if (!g.power) return;
          if (up.state === 'ready') { const die = up.die; g.weapons.give(up.weapon.id, die); g.audio.buy(); up.state = 'idle'; if (up.display) { up.grp.remove(up.display); up.display = null; } g.weapons.lent = null; for (const q of Object.values(up.dies)) q.visible = true; return; }
          const w = g.weapons.w; if (up.state !== 'idle' || !ready() || w.upgraded === id) return;
          if (!g.spend(cost())) return; if (g.quest) g.quest.half = false;
          up.weapon = g.weapons.takeCurrent(); g.weapons.lent = up.weapon; up.die = id; up.state = 'work'; up.t = 0; stamp.visible = false;
          up.display = buildGun(up.weapon.id, false).group; up.display.scale.setScalar(1.5); up.display.rotation.y = Math.PI / 2; up.display.position.set(0, 1.26, -0.1); grp.add(up.display);
          light.color.set(D.color); g.audio.upgradeMachine();
        },
      });
    });
  }
  updateUpgrade(dt, t) {
    const up = this.up, g = this.game; if (!up) return;
    up.t += dt;
    up.coreMat.color.set(g.power ? (up.state === 'work' ? DIES[up.die].color : 0xff7a20) : 0x20120a);
    up.light.intensity = g.power ? (up.state === 'work' ? 5 + Math.sin(t * 9) * 2 : 1.8) : 0;
    if (up.state === 'work') {
      const k = Math.min(1, up.t / 3.6); up.lo.rotation.x += dt * 2.6; up.hi.rotation.x -= dt * 2.6; up.wheel.rotation.x -= dt * 2.6; up.display.position.z = -0.1 + k * 1.3; up.display.position.y = 1.26 + Math.sin(up.t * 22) * 0.008; up.hi.position.y = 1.5 + Math.sin(k * Math.PI) * 0.06;
      if ((up.hit = (up.hit || 0) - dt) <= 0) { up.hit = 0.28; g.fx.steam(up.grp.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.3, 1.0)), 2); g.fx.sparks(up.grp.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.28, 0.95)), 9, new THREE.Vector3(0, 1, 0)); }
      if (up.t > 4) {
        up.state = 'ready'; up.t = 0; up.hi.position.y = 1.5;
        up.grp.remove(up.display);
        up.display = buildGun(up.weapon.id, up.die).group; up.display.scale.setScalar(1.5); up.display.rotation.y = Math.PI / 2; up.display.position.set(0, 1.1, 1.2); up.grp.add(up.display);
      }
    } else if (up.state === 'ready') {
      if (up.display) { up.display.position.y = 1.1 + Math.sin(t * 3) * 0.05; up.display.position.z = 1.2; }
      if (up.t > 25) { up.state = 'idle'; up.grp.remove(up.display); up.display = null; g.weapons.lent = null; for (const q of Object.values(up.dies)) q.visible = true; g.hud.message('The mangle kept your gun', 2.5, '#ff8a5a'); if (!g.weapons.slots.length) g.weapons.give('kestrel'); }
    }
  }

  // ------------------------------------------------------------ power-ups
  spawnPowerup(x, z, type, y = 0) {
    const g = this.game;
    const tex = glyphTexture((ctx, s) => drawPowerGlyph(ctx, s, type));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.setScalar(0.9);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0x60ff80, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    halo.scale.setScalar(1.9);
    const grp = new THREE.Group(); grp.add(halo, sp); grp.position.set(x, y + 1.0, z);
    this.scene.add(grp);
    this.powerups.push({ grp, type, t: 0, x, y, z });
    g.audio.powerupSpawn({ x, y: y + 1, z });
  }
  updatePowerups(dt, t) {
    const g = this.game, P = g.player;
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i]; p.t += dt;
      p.grp.position.y = p.y + 1.0 + Math.sin(t * 3 + i) * 0.12;
      p.grp.children[0].material.rotation = t;
      p.grp.visible = p.t < 20 || Math.sin(p.t * (p.t > 26 ? 15 : 8)) > -0.2;
      const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
      if (d < 1.3 && Math.abs(P.pos.y - p.y) < 2 && !P.downed) { this.scene.remove(p.grp); this.powerups.splice(i, 1); g.grabPowerup(p.type); continue; }
      if (p.t > 30) { this.scene.remove(p.grp); this.powerups.splice(i, 1); }
    }
  }

  /** what stands behind a wall is not drawn. a few are looked at each frame, from where you are and from where you will be in a moment */
  look(dt) {
    const L = this.far, P = this.game.camera.position, V = this.game.player.vel, d = this._d || (this._d = new THREE.Vector3()), e = this._e || (this._e = new THREE.Vector3());
    for (let n = 0; n < 5; n++) {
      const f = L[this.lk = ((this.lk || 0) + 1) % L.length], o = f.o, y = o.y || 0, fx = o.face?.x || 0, fz = o.face?.z || 0; let see = Math.hypot(o.x - P.x, o.z - P.z) < 9;
      for (let k = 0; k < 16 && !see; k++) {
        e.copy(P); if (k & 8) e.addScaledVector(V, 0.3); const s = k & 1 ? 1.1 : -1.1, u = k & 4 ? 1.1 : 0.35; d.set(o.x + fx * u + fz * s, y + (k & 2 ? 2.6 : 0.5), o.z + fz * u + fx * s).sub(e);
        const far = d.length(); d.divideScalar(far); see = !this.L.raycast(e, d, far - 0.05, 9);
      }
      if (see) f.last = 0; else f.last = (f.last || 0) + dt * L.length / 5; const v = f.last < 0.4; if (v !== f.on) { f.on = v; for (const m of f.list) m.visible = v; }
    }
  }
  update(dt, t) {
    if (this.L.def.sight && this.far) this.look(dt);
    this.updatePower(dt); this.updatePerks(dt, t); this.updateCrate(dt, t); this.updateUpgrade(dt, t); this.updatePowerups(dt, t);
  }

  /** nearest usable interactable in front of the player */
  nearest(px, pz, fx, fz, py = 0) {
    let best = null, bd = 1e9;
    for (const it of this.items) {
      if (Math.abs((it.y || 0) - py) > 1.9) continue;
      const cx = it.hx ? Math.max(-it.hx, Math.min(it.hx, px - it.x)) : 0, cz = it.hz ? Math.max(-it.hz, Math.min(it.hz, pz - it.z)) : 0, dx = it.x + cx - px, dz = it.z + cz - pz, d = Math.hypot(dx, dz);
      if (d > it.r) continue;
      // you look at the thing, not at the spot in front of it: right up against a wall that spot is behind you
      const w = it.half ? Math.max(-it.half, Math.min(it.half, px - it.ax)) : 0; // a doorway is wide: any part of it will do
      const lx = (it.ax ?? it.x + cx) + w - px, lz = (it.az ?? it.z + cz) - pz, l = Math.hypot(lx, lz);
      const facing = d < 0.6 || l < 0.6 ? 1 : (lx * fx + lz * fz) / l;
      if (facing < 0.1) continue;
      const score = d - facing * 1.6;
      if (score < bd && it.prompt()) { bd = score; best = it; }
    }
    return best;
  }
}

let _fg;
function floorGlow() { if (_fg) return _fg; _fg = glyphTexture((x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }); return _fg; }
let _halo;
function haloTex() {
  if (_halo) return _halo;
  _halo = glyphTexture((x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(120,255,140,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
  return _halo;
}

export function glyph(x, kind, cx, cy, r, color) {
  x.fillStyle = color; x.strokeStyle = color; x.lineWidth = 3;
  x.beginPath();
  if (kind === 'shield') { x.moveTo(cx - r, cy - r); x.lineTo(cx + r, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r * 1.2); x.lineTo(cx - r, cy); x.closePath(); x.fill(); }
  else if (kind === 'bolt') { x.moveTo(cx + 2, cy - r); x.lineTo(cx - r * 0.6, cy + 2); x.lineTo(cx, cy + 2); x.lineTo(cx - 3, cy + r); x.lineTo(cx + r * 0.6, cy - 3); x.lineTo(cx, cy - 3); x.closePath(); x.fill(); }
  else if (kind === 'twin') { x.fillRect(cx - r * 0.7, cy - r, r * 0.5, r * 2); x.fillRect(cx + r * 0.2, cy - r, r * 0.5, r * 2); }
  else if (kind === 'stride') { for (const o of [-0.55, 0.25]) { x.beginPath(); x.moveTo(cx + r * (o - 0.3), cy - r * 0.8); x.lineTo(cx + r * (o + 0.5), cy); x.lineTo(cx + r * (o - 0.3), cy + r * 0.8); x.lineTo(cx + r * (o + 0.0), cy + r * 0.8); x.lineTo(cx + r * (o + 0.8), cy); x.lineTo(cx + r * (o + 0.0), cy - r * 0.8); x.closePath(); x.fill(); } }
  else if (kind === 'wing') { x.moveTo(cx - r, cy + r * 0.5); x.quadraticCurveTo(cx - r * 0.2, cy - r * 1.2, cx + r, cy - r); x.quadraticCurveTo(cx + r * 0.2, cy - r * 0.1, cx + r * 0.6, cy + r * 0.1); x.quadraticCurveTo(cx, cy + r * 0.2, cx - r, cy + r * 0.5); x.fill(); }
}

function drawPowerGlyph(x, s, type) {
  const c = POWERUPS[type].color;
  x.clearRect(0, 0, s, s);
  x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = 6;
  const draw = (fill) => {
    x.fillStyle = fill; x.strokeStyle = fill;
    if (type === 'ammo') { for (let i = 0; i < 3; i++) { x.fillRect(16 + i * 12, 24, 8, 26); x.beginPath(); x.moveTo(16 + i * 12, 24); x.lineTo(20 + i * 12, 14); x.lineTo(24 + i * 12, 24); x.fill(); } }
    if (type === 'insta') { x.beginPath(); x.arc(32, 28, 16, 0, 7); x.fill(); x.fillRect(22, 38, 20, 12); x.fillStyle = '#000'; x.fillRect(23, 24, 7, 7); x.fillRect(34, 24, 7, 7); x.fillRect(29, 44, 2, 6); x.fillRect(34, 44, 2, 6); }
    if (type === 'double') { x.font = '900 30px Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('x2', 32, 33); }
    if (type === 'nuke') { x.beginPath(); x.arc(32, 32, 6, 0, 7); x.fill(); for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(32, 32); x.arc(32, 32, 22, i * 2.094 - 0.5, i * 2.094 + 0.5); x.closePath(); x.fill(); } }
    if (type === 'repair') { x.fillRect(29, 22, 6, 32); x.fillRect(18, 12, 28, 12); }
  };
  x.save(); x.translate(2, 2); draw('rgba(0,0,0,0.8)'); x.restore();
  draw(c);
}
