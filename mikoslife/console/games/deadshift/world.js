// DEAD SHIFT — interactive world: wall-buys, blast doors, barricades, power, perk machines,
// the Relic Crate (mystery box), the Reforger (upgrade machine) and power-ups.
import * as THREE from 'three';
import { ps2 } from './ps2.js';
import { signTexture, chalkTexture, glyphTexture } from './textures.js';
import { WEAPONS, CRATE_POOL, DIES, buildGun, stats } from './weapons.js';
import { Batch, airMat } from './decor.js';

export const MAX_TONICS = 4; // five machines, four slots
export const PERKS = {
  ironhide: { name: 'Ironhide tonic', cost: 2500, color: 0xc0201a, css: '#d8261c', desc: 'much more health', glyph: 'shield' },
  quickdraw: { name: 'Quickdraw soda', cost: 3000, color: 0x20a040, css: '#2fc153', desc: 'reload twice as fast', glyph: 'bolt' },
  twinfire: { name: 'Twin fire stout', cost: 2000, color: 0xd08010, css: '#f0a020', desc: 'fire a third faster', glyph: 'twin' },
  stride: { name: 'Marathon tea', cost: 2000, color: 0x189aa0, css: '#22b8bc', desc: 'run forever, slide through them', glyph: 'stride' },
  secondwind: { name: 'Second wind elixir', cost: 500, color: 0x2060d0, css: '#3a7cff', desc: 'get back up once', glyph: 'wing', nopower: true },
};

export const POWERUPS = {
  ammo: { name: 'Full issue', color: '#7dff5a' },
  insta: { name: 'Deadeye', color: '#ff5a4a' },
  double: { name: 'Double pay', color: '#ffd23a' },
  nuke: { name: 'House lights', color: '#ff9a2a' },
  repair: { name: 'Shutters', color: '#5ad7ff' },
};

const WALL_SHAPES = {
  stryzh: [[[24, 22], [86, 22], [86, 30], [104, 30], [104, 36], [86, 36], [80, 42], [70, 42], [66, 54], [58, 54], [60, 42], [40, 42], [36, 52], [28, 52], [30, 36], [24, 36]], [[4, 24], [24, 26], [24, 32], [4, 34]]],
  elkhorn: [[[4, 30], [30, 26], [92, 26], [92, 22], [122, 22], [122, 28], [92, 30], [60, 32], [56, 40], [48, 40], [46, 34], [30, 34], [8, 40]]],
  hound: [[[6, 30], [32, 24], [120, 22], [120, 28], [70, 30], [70, 34], [96, 34], [96, 38], [62, 38], [40, 32], [10, 40]]],
  falchion: [[[6, 28], [30, 24], [96, 24], [96, 20], [118, 22], [118, 26], [96, 30], [70, 30], [66, 46], [56, 48], [58, 34], [44, 34], [40, 44], [34, 44], [34, 32], [10, 38]]],
  riveter: [[[14, 24], [70, 24], [70, 28], [102, 28], [102, 34], [70, 36], [62, 40], [58, 54], [48, 54], [50, 40], [14, 40]], [[26, 40], [40, 40], [40, 54], [26, 54]]],
  grenades: [[[40, 18], [56, 18], [62, 26], [62, 48], [34, 48], [34, 26]], [[70, 18], [86, 18], [92, 26], [92, 48], [64, 48], [64, 26]]],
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

  resetState() {
    for (const p of this.powerups) this.scene.remove(p.grp); this.powerups = [];
    const c = this.crate;
    if (c) {
      if (c.display) { c.grp.remove(c.display); c.display = null; }
      c.state = 'idle'; c.t = 0; c.uses = 0; c.offerId = null; this.placeCrate(this.crateSpots.find((s) => s.start));
    }
    const up = this.up;
    if (up) { if (up.display) { up.grp.remove(up.display); up.display = null; } up.state = 'idle'; up.weapon = null; up.hammer.position.y = 2.3; for (const d of Object.values(up.dies)) d.visible = true; }
  }

  build() {
    const g = this.game, L = this.L;
    // ----- doors
    for (const d of Object.values(L.doors)) {
      this.add({
        type: 'door', x: d.x, z: d.z, y: d.y || 0, r: 2.9, hx: d.hx || 0, hz: d.hz || 0, door: d,
        prompt: () => d.open || L.locked || (d.needs && !L.openZones.has(d.needs)) ? null : d.text ? `${g.btnText('interact')} ${d.text}  ${g.freeDoor ? 'free' : d.cost}` : `${g.btnText('interact')} ${d.verb || 'Clear the door to'} the ${L.zoneNames(d.zones.filter((z) => !L.openZones.has(z)).slice(0, 1)) || 'next room'}  ${g.freeDoor ? 'free' : d.cost}`,
        use: () => { if (d.open || L.locked || (d.needs && !L.openZones.has(d.needs))) return; if (g.freeDoor) { g.freeDoor = false; g.audio.buy(); } else if (!g.spend(d.cost)) return; L.openDoor(d.id); g.audio.doorOpen({ x: d.x, y: 1.5, z: d.z }, d.how); g.stats.doors++; g.player.shake(0.15); },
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
      if (o.type === 'wallbuy') this.buildWallbuy(o);
      if (o.type === 'power') this.buildPower(o);
      if (o.type === 'perk') this.buildPerk(o);
      if (o.type === 'crate') this.crateSpots.push(o);
      if (o.type === 'upgrade') this.buildUpgrade(o);
    }
    this.buildCrate();
  }

  // ------------------------------------------------------------ wall-buys
  buildWallbuy(o) {
    const g = this.game;
    const isNade = o.weapon === 'grenades';
    const def = isNade ? null : WEAPONS[o.weapon];
    const cost = isNade ? 250 : def.cost;
    const tex = chalkTexture(WALL_SHAPES[o.weapon], isNade ? `Frags x4  ${cost}` : `${def.name}  ${cost}`);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.06), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xd8d4c8 }));
    m.position.set(o.x + o.face.x * 0.02, (o.y || 0) + 1.55, o.z + o.face.z * 0.02);
    m.rotation.y = o.yaw;
    this.scene.add(m);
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
    const grp = new THREE.Group();
    grp.position.set(o.x, o.y || 0, o.z); grp.rotation.y = o.yaw; this.scene.add(grp);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.3), this.metal); panel.position.set(0, 1.4, 0.15); grp.add(panel);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: signTexture([{ text: o.label || 'MAIN BREAKER', size: 16, color: '#f0c020' }], { bg: '#1a1a14', border: '#f0c020' }) }));
    sign.position.set(0, 2.45, 0.12); grp.add(sign);
    const lever = new THREE.Group(); lever.position.set(0, 1.4, 0.32); grp.add(lever);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.08), ps2(new THREE.MeshLambertMaterial({ color: 0x8a1a10 }))); arm.position.y = 0.3; lever.add(arm);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.1), this.dark); knob.position.y = 0.6; lever.add(knob);
    lever.rotation.x = -0.9;
    this.lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), new THREE.MeshBasicMaterial({ color: 0x400000 }));
    this.lamp.position.set(0.4, 1.95, 0.31); grp.add(this.lamp);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3, 0.06), this.dark); c.position.set(-0.4 + i * 0.12, 3.0, 0.05); grp.add(c); }
    this.lever = lever;
    this.add({
      type: 'power', y: o.y || 0, x: o.x + o.face.x * 0.9, z: o.z + o.face.z * 0.9, ax: o.x, az: o.z, r: 1.7,
      prompt: () => g.power ? null : `${g.btnText('interact')} ${o.verb || 'Throw the breaker'}`,
      use: () => { if (g.power) return; g.turnOnPower(); },
    });
  }
  updatePower(dt) {
    if (!this.lever) return;
    const target = this.game.power ? 0.9 : -0.9;
    this.lever.rotation.x += (target - this.lever.rotation.x) * Math.min(1, dt * 6);
    this.lamp.material.color.set(this.game.power ? 0x30ff40 : 0x500000);
  }

  // ------------------------------------------------------------ perks
  buildPerk(o) {
    const g = this.game, P = PERKS[o.perk];
    const grp = new THREE.Group(); grp.position.set(o.x, o.y || 0, o.z); grp.rotation.y = o.yaw; this.scene.add(grp);
    const col = new THREE.Color(P.color);
    const b = new Batch(), c1 = col.clone().multiplyScalar(0.62).getHex(), c2 = col.clone().multiplyScalar(0.3).getHex(), chrome = 0xc8c4b8;
    b.box('m', 0, 1.15, 0.42, 1.2, 2.3, 0.76, c1, [0, 0, 0], c1); b.box('m', 0, 0.1, 0.45, 1.26, 0.2, 0.86, 0x1c1a18); b.cyl('m', 0, 2.3, 0.42, 0.6, 0.6, 0.76, c1, [Math.PI / 2, 0, 0], 14);
    for (const s of [-1, 1]) { b.box('m', s * 0.58, 1.22, 0.8, 0.06, 2.1, 0.08, chrome); b.box('m', s * 0.6, 1.1, 0.42, 0.03, 1.7, 0.5, c2); } b.add('m', new THREE.TorusGeometry(0.58, 0.035, 5, 14, Math.PI), { p: [0, 2.28, 0.8], c: chrome });
    b.box('m', 0, 0.34, 0.8, 0.62, 0.26, 0.1, 0x0c0b0a); b.box('m', 0, 0.2, 0.88, 0.7, 0.04, 0.2, chrome); b.box('m', 0.42, 0.98, 0.84, 0.1, 0.2, 0.05, chrome); b.box('m', 0.42, 1.0, 0.875, 0.015, 0.07, 0.01, 0x0a0a0a);
    b.build(grp, this.mats); grp.traverse((m) => { if (m.isMesh) { m.matrixAutoUpdate = true; m.castShadow = true; } });
    const words = P.name.split(' '), deep = '#' + col.clone().multiplyScalar(0.12).getHexString();
    const frontTex = signTexture([
      { text: words.slice(0, -1).join(' ').toUpperCase(), size: 34, color: '#fff4dc', y: 30 }, { text: words[words.length - 1].toUpperCase(), size: 21, color: P.css, y: 58 }, { text: `${P.cost}`, size: 28, color: '#ffd98a', y: 182 },
    ], { w: 128, h: 204, bg: deep, border: P.css, pad: 18, noise: 8, draw: (x, w) => { x.save(); x.globalAlpha = 0.16; x.fillStyle = P.css; for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(w / 2, 116); x.arc(w / 2, 116, 70, i * 0.2618, i * 0.2618 + 0.13); x.fill(); } x.restore(); x.fillStyle = deep; x.beginPath(); x.arc(w / 2, 116, 37, 0, 7); x.fill(); x.strokeStyle = P.css; x.lineWidth = 3; x.stroke(); glyph(x, P.glyph, w / 2, 116, 22, P.css); } });
    const frontMat = new THREE.MeshBasicMaterial({ map: frontTex, color: 0x444444 });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.5), frontMat); front.position.set(0, 1.42, 0.805); grp.add(front);
    const topMat = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(0.25) });
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.03, 5, 16, Math.PI), topMat); top.position.set(0, 2.28, 0.82); grp.add(top);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshBasicMaterial({ map: floorGlow(), color: P.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.set(0, 0.03, 1.5); grp.add(halo);
    const item = this.add({
      type: 'perk', y: o.y || 0, perk: o.perk, x: o.x + o.face.x * 1.4, z: o.z + o.face.z * 1.4, ax: o.x, az: o.z, r: 1.6, frontMat, topMat, col, halo, jingleT: 10 + Math.random() * 20,
      prompt: () => {
        if (g.player.perks.has(o.perk) || g.player.downed) return null;
        if (!g.power && !P.nopower) return 'No power';
        if (o.perk === 'secondwind' && g.player.secondWindUses >= 3) return null;
        if (g.player.perks.size >= MAX_TONICS) return 'Four tonics is all you can hold down';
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
      it.frontMat.color.setScalar(on ? 1.0 * flick : 0.25);
      it.topMat.color.copy(it.col).multiplyScalar(on ? 1.2 * flick : 0.2);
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
    const grp = new THREE.Group(); this.scene.add(grp);
    const wood = ps2(new THREE.MeshLambertMaterial({ map: g.tex.crate }));
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.75), wood); base.position.y = 0.3; grp.add(base);
    const bb = new Batch(); for (const x of [-0.8, 0, 0.8]) bb.box('m', x, 0.3, 0, 0.09, 0.64, 0.79, 0x6a5a30); for (const x of [-0.93, 0.93]) bb.box('m', x, 0.36, 0, 0.05, 0.05, 0.3, 0x9a8240); bb.build(grp, this.mats); grp.traverse((m) => { if (m.isMesh) { m.matrixAutoUpdate = true; m.castShadow = true; } });
    const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.37); grp.add(lid);
    const lidM = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.12, 0.78), wood); lidM.position.z = 0.37; lid.add(lidM);
    const sigil = signTexture([{ text: '?', size: 40, color: '#9ff0ff' }], { w: 64, h: 64, bg: 'rgba(0,0,0,0)', noise: false });
    const sigMat = new THREE.MeshBasicMaterial({ map: sigil, transparent: true, color: 0x88ffff, depthWrite: false });
    for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), sigMat); q.position.set(s * 0.5, 0.3, 0.38); grp.add(q); }
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ color: 0x40d0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.62; grp.add(glow);
    // the beacon: a pale beam visible across the map
    const beam = new THREE.Mesh(airTube(0.3, 0.55, 14), airMat(0x5ac8ff));
    beam.position.y = 7; grp.add(beam);
    this.crate = { grp, lid, glow, beam, state: 'idle', t: 0, uses: 0, spot: null, display: null, offer: null, light: new THREE.PointLight(0x60c8ff, 0, 7, 1.5) };
    this.scene.add(this.crate.light);
    // inactive spots get a chalk mark
    for (const s of this.crateSpots) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ map: signTexture([{ text: '?  ?  ?', size: 22, color: 'rgba(160,230,255,0.5)', font: '"Courier New", monospace' }], { w: 128, h: 64, bg: 'rgba(0,0,0,0)', noise: false }), transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(s.x + s.face.x * 0.5, (s.y || 0) + 0.02, s.z + s.face.z * 0.5); m.rotation.z = -s.yaw; this.scene.add(m);
    }
    this.placeCrate(this.crateSpots.find((s) => s.start));
    const c = this.crate;
    this.add({
      type: 'crate', get y() { return c.spot.y || 0; }, get x() { return c.grp.position.x + c.spot.face.x * 0.9; }, get z() { return c.grp.position.z + c.spot.face.z * 0.9; }, get ax() { return c.spot.x; }, get az() { return c.spot.z; }, r: 1.8,
      prompt: () => {
        if (c.state === 'idle') return `${g.btnText('interact')} Open the relic crate  950`;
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
    c.spot = spot;
    c.grp.position.set(spot.x + spot.face.x * 0.45, spot.y || 0, spot.z + spot.face.z * 0.45);
    c.grp.rotation.y = spot.yaw;
    c.light.position.set(c.grp.position.x, (spot.y || 0) + 1.5, c.grp.position.z);
  }
  openCrate() {
    const c = this.crate, g = this.game;
    c.state = 'spin'; c.t = 0; c.uses++;
    g.audio.musicBox(4.2);
    c.doll = c.uses > 3 && Math.random() < 0.18;
    // choose result now (excluding owned)
    const pool = CRATE_POOL.filter(([id]) => !g.weapons.has(id) && !(g.weapons.lent && g.weapons.lent.id === id));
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
      m = new THREE.Group();
      const skin = ps2(new THREE.MeshLambertMaterial({ color: 0xe0c8b0 }));
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.28), skin); m.add(h);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0x000000 })); e.position.set(s * 0.07, 0.04, 0.15); m.add(e); }
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0x600000 })); mouth.position.set(0, -0.08, 0.15); m.add(mouth);
      const dress = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 6), ps2(new THREE.MeshLambertMaterial({ color: 0x5a1020 }))); dress.position.y = -0.36; m.add(dress);
      m.rotation.y = Math.PI;
    } else {
      m = buildGun(id, false).group; m.scale.setScalar(1.6); m.rotation.y = Math.PI / 2;
    }
    m.position.set(0, 0.9, 0);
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
    c.beam.material.opacity = 0.42 + Math.sin(t * 2) * 0.08;
    c.beam.visible = c.state !== 'leave';
    const open = c.state === 'spin' || c.state === 'offer' || c.state === 'doll';
    const lidTarget = open ? -1.9 : 0;
    c.lid.rotation.x += (lidTarget - c.lid.rotation.x) * Math.min(1, dt * 6);
    c.glow.material.opacity = open ? 0.5 + Math.sin(t * 9) * 0.15 : 0;
    c.light.intensity = open ? 5 + Math.sin(t * 13) * 1.5 : 1.2;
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
        if (c.doll) { c.state = 'doll'; c.t = 0; this.showDisplay('doll'); c.display.position.y = 1.3; g.audio.dollLaugh(); }
        else { c.state = 'offer'; c.t = 0; c.offerId = c.result; this.showDisplay(c.result); c.display.position.y = 1.3; g.audio.crateFind(); }
      }
    } else if (c.state === 'offer') {
      if (c.display) { c.display.position.y = 1.3 - (c.t / 10) * 0.6; c.display.rotation.y = Math.PI / 2 + Math.sin(t * 1.5) * 0.25; }
      if (c.t > 10) this.closeCrate();
    } else if (c.state === 'doll') {
      if (c.display) { c.display.rotation.y = Math.PI + Math.sin(t * 20) * 0.3; c.display.position.y = 1.3 + c.t * 0.2; }
      if (c.t > 2.5) { c.state = 'leave'; c.t = 0; if (c.display) { c.grp.remove(c.display); c.display = null; } g.points += 950; g.hud.points(g.points, 950); g.hud.message('The crate has moved', 2.5, '#9ff0ff'); }
    } else if (c.state === 'leave') {
      c.grp.position.y = (c.spot.y || 0) + c.t * c.t * 3;
      c.grp.rotation.y += dt * c.t * 4;
      if (c.t > 2.6) {
        const others = this.crateSpots.filter((s) => s !== c.spot);
        this.placeCrate(others[Math.floor(Math.random() * others.length)]);
        c.uses = 0; c.state = 'idle'; c.t = 0;
      }
    } else if (c.state === 'close') { if (c.t > 0.6) c.state = 'idle'; }
  }

  // ------------------------------------------------------------ upgrade machine (Reforger)
  buildUpgrade(o) {
    const g = this.game;
    const grp = new THREE.Group(); grp.position.set(o.x, o.y || 0, o.z); grp.rotation.y = o.yaw; this.scene.add(grp);
    const b = new Batch(), iron = 0x4a4a4c, dark = 0x2a2a2c;
    b.box('m', 0, 0.42, 0.8, 2.3, 0.84, 1.2, iron); b.box('m', 0, 0.86, 0.8, 2.0, 0.08, 1.1, 0x6a6a68); b.box('m', 0, 0.08, 0.85, 2.5, 0.16, 1.4, dark);
    for (const s of [-1, 1]) { b.box('m', s * 0.95, 1.7, 0.7, 0.32, 2.4, 0.42, iron); b.cyl('m', s * 0.95, 1.8, 0.96, 0.06, 0.06, 1.9, 0xb8b4a8); b.cyl('m', s * 1.25, 1.1, 0.5, 0.16, 0.16, 2.0, 0x6a3420); b.cyl('m', s * 1.25, 2.16, 0.5, 0.05, 0.16, 0.14, 0x6a3420); for (let i = 0; i < 4; i++) b.box('m', s * 1.02, 0.2 + i * 0.18, 1.41, 0.05, 0.05, 0.03, 0xa09a88); }
    b.box('m', 0, 2.95, 0.7, 2.5, 0.42, 0.8, iron); b.cyl('m', 0, 3.4, 0.7, 0.3, 0.26, 0.6, dark, [0, 0, 0], 12); b.box('m', 0, 0.42, 1.41, 1.6, 0.5, 0.04, dark); for (let i = 0; i < 12; i++) b.box('m', -0.72 + i * 0.13, 0.42, 1.435, 0.07, 0.5, 0.01, i % 2 ? 0xc09a24 : 0x14130e, [0, 0, 0.35]);
    b.build(grp, this.mats); grp.traverse((m) => { if (m.isMesh) { m.matrixAutoUpdate = true; m.castShadow = true; } });
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.7), this.metal); hammer.position.set(0, 2.3, 0.8); grp.add(hammer);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x103018 });
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.9), coreMat); core.position.set(0, 0.91, 0.8); grp.add(core);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.36), new THREE.MeshBasicMaterial({ map: signTexture([{ text: 'REFORGER', size: 24, color: '#ffb060' }], { w: 160, h: 32, bg: '#140e0a', border: '#8a5a24' }) }));
    sign.position.set(0, 2.96, 1.12); grp.add(sign);
    const light = new THREE.PointLight(0xff8a3a, 0, 7, 1.5); light.position.set(0, 1.5, 1.5); grp.add(light);
    const up = this.up = { grp, hammer, coreMat, light, state: 'idle', t: 0, weapon: null, display: null, dies: {} };
    // three dies on the bench. walk to the one you want
    const ready = () => g.power && g.weapons.w && !g.player.downed && g.weapons.state === 'idle';
    Object.entries(DIES).forEach(([id, D], i) => {
      const x = (i - 1) * 0.95, d = new THREE.Group(), stand = new Batch(); stand.box('m', 0, 0.4, 0, 0.34, 0.8, 0.34, 0x3a342e); stand.box('m', 0, 0.82, 0, 0.44, 0.06, 0.44, 0x6a6458); stand.build(d, this.mats); d.traverse((m) => { m.matrixAutoUpdate = true; if (m.isMesh) m.castShadow = true; });
      const stamp = new THREE.Group(), sb = new Batch(); sb.cyl('m', 0, 0.06, 0, 0.13, 0.13, 0.12, 0x8a8880, [0, 0, 0], id === 'heavy' ? 4 : id === 'ember' ? 3 : 12); sb.cyl('m', 0, 0.2, 0, 0.05, 0.07, 0.18, 0x5a5852); sb.build(stamp, this.mats); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.025, id === 'heavy' ? 4 : id === 'ember' ? 3 : 12), new THREE.MeshBasicMaterial({ color: D.color })); gl.position.y = 0.05; stamp.add(gl); stamp.traverse((m) => (m.matrixAutoUpdate = true)); stamp.position.y = 0.88; d.add(stamp);
      const label = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.13), new THREE.MeshBasicMaterial({ map: signTexture([{ text: D.name.split(' ')[0].toUpperCase(), size: 15, color: D.css }], { w: 64, h: 20, bg: '#100c0a' }) })); label.position.set(0, 0.62, 0.18); d.add(label);
      d.position.set(x * 1.25, 0, 2.05); grp.add(d); up.dies[id] = stamp;
      const c = Math.cos(o.yaw), s = Math.sin(o.yaw), wx = o.x + x * 1.25 * c + 2.3 * s, wz = o.z - x * 1.25 * s + 2.3 * c;
      const cost = () => (g.quest?.half ? 0.5 : 1) * (g.weapons.w?.upgraded ? 2500 : 5000);
      this.add({
        type: 'upgrade', y: o.y || 0, die: id, x: wx, z: wz, ax: wx - 2.3 * s, az: wz - 2.3 * c, r: 2,
        prompt: () => {
          if (up.state === 'ready') return `${g.btnText('interact')} Take the ${stats(WEAPONS[up.weapon.id], up.die).name}`;
          if (up.state !== 'idle') return null; if (!g.power) return 'No power'; const w = g.weapons.w; if (!w || g.player.downed) return null;
          return w.upgraded === id ? `The ${stats(WEAPONS[w.id], id).name} already carries this die` : `${g.btnText('interact')} ${D.name}: ${D.line}  ${cost()}`;
        },
        use: () => {
          if (!g.power) return;
          if (up.state === 'ready') { const die = up.die; g.weapons.give(up.weapon.id, die); g.audio.buy(); up.state = 'idle'; if (up.display) { up.grp.remove(up.display); up.display = null; } g.weapons.lent = null; for (const q of Object.values(up.dies)) q.visible = true; return; }
          const w = g.weapons.w; if (up.state !== 'idle' || !ready() || w.upgraded === id) return;
          if (!g.spend(cost())) return; if (g.quest) g.quest.half = false;
          up.weapon = g.weapons.takeCurrent(); g.weapons.lent = up.weapon; up.die = id; up.state = 'work'; up.t = 0; stamp.visible = false;
          up.display = buildGun(up.weapon.id, false).group; up.display.scale.setScalar(1.5); up.display.rotation.y = Math.PI / 2; up.display.position.set(0, 1.0, 0.8); grp.add(up.display);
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
      const ph = (up.t * 2.2) % 1;
      up.hammer.position.y = 2.3 - (ph < 0.2 ? ph / 0.2 : 1 - (ph - 0.2) / 0.8) * 1.0;
      if (ph < 0.05 && !up.hit) { up.hit = true; g.fx.sparks(up.grp.localToWorld(new THREE.Vector3(0, 1.1, 1.0)), 20, new THREE.Vector3(0, 1, 0)); }
      if (ph > 0.3) up.hit = false;
      if (up.t > 4) {
        up.state = 'ready'; up.t = 0; up.hammer.position.y = 2.3;
        up.grp.remove(up.display);
        up.display = buildGun(up.weapon.id, up.die).group; up.display.scale.setScalar(1.5); up.display.rotation.y = Math.PI / 2; up.display.position.set(0, 1.1, 0.8); up.grp.add(up.display);
      }
    } else if (up.state === 'ready') {
      if (up.display) { up.display.position.y = 1.1 + Math.sin(t * 3) * 0.05; up.display.position.z = 0.8 + Math.min(1, up.t / 10) * -0.3; }
      if (up.t > 25) { up.state = 'idle'; up.grp.remove(up.display); up.display = null; g.weapons.lent = null; for (const q of Object.values(up.dies)) q.visible = true; g.hud.message('The Reforger kept your weapon', 2.5, '#ff8a5a'); if (!g.weapons.slots.length) g.weapons.give('kestrel'); }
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

  update(dt, t) {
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

const airTube = (r0, r1, h) => { const g = new THREE.CylinderGeometry(r0, r1, h, 24, 1, true), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = g.attributes.position.getY(i) > 0 ? 0.1 : 1; c.set([k, k, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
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
