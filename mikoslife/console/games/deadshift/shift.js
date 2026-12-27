// DEAD SHIFT — what every shift has, whatever the building: things you can use, one line of help, and the overtime clock
// (a bet you make with yourself about the next round).
import * as THREE from 'three';
import { Batch } from './decor.js';
import { ps2 } from './ps2.js';
import { signTexture } from './textures.js';
import { PERKS } from './world.js';

export const BRASS = 0xb08a3c;
const OVERTIME = [
  { id: 'rush', name: 'Rush hour', risk: 'they all run', pay: '1500 points' },
  { id: 'dark', name: 'Lights out', risk: 'no lamps for a round', pay: 'a free tonic' },
  { id: 'crowd', name: 'Full house', risk: 'half as many again', pay: 'full ammo and 1000 points' },
  { id: 'bare', name: 'Short staffed', risk: 'the boards come off', pay: 'half price at the Reforger' },
];

export class Shift {
  constructor(game) {
    this.game = game; this.world = game.world; this.L = game.level; this.grp = new THREE.Group(); game.scene.add(this.grp);
    this.mats = { m: ps2(new THREE.MeshPhongMaterial({ map: game.tex.neutral, vertexColors: true, shininess: 40, specular: 0x666055 })), g: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  }
  group(o, y = 0) { const g = new THREE.Group(); g.position.set(o.x, y, o.z); g.rotation.y = o.yaw; this.grp.add(g); return g; }
  batch(g, fn) { const b = new Batch(); fn(b); b.build(g, this.mats); g.traverse((m) => { m.matrixAutoUpdate = true; if (m.isMesh) m.castShadow = true; }); }
  use(o, item, r = 1.7) { return this.world.add({ y: o.y || 0, x: o.x + o.face.x * 0.9, z: o.z + o.face.z * 0.9, ax: o.x, az: o.z, r, ...item }); }
  key() { return this.game.btnText('interact'); }

  buildPunch(o) { // the time clock
    const g = this.group(o, (o.y || 0) + 1.5), me = this;
    this.batch(g, (b) => { b.box('m', 0, 0, 0.1, 0.42, 0.62, 0.2, 0x3e4a42); b.box('m', 0, 0.16, 0.21, 0.32, 0.22, 0.02, 0xe0d8bc); b.box('m', 0, 0.2, 0.225, 0.016, 0.1, 0.01, 0x1a140c); b.box('m', 0.03, 0.155, 0.225, 0.07, 0.014, 0.01, 0x1a140c); b.box('m', 0, -0.12, 0.21, 0.2, 0.03, 0.03, 0x0c0c0a); b.box('m', 0.2, -0.16, 0.26, 0.06, 0.06, 0.16, BRASS); b.box('m', 0.62, 0, 0.04, 0.44, 0.7, 0.05, 0x4a3420); for (let i = 0; i < 12; i++) b.box('m', 0.48 + (i % 3) * 0.14, 0.24 - Math.floor(i / 3) * 0.16, 0.08, 0.1, 0.12, 0.012, i % 5 ? 0xd8c890 : 0xb0a070, [0, 0, (i % 3 - 1) * 0.04]); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.24), new THREE.MeshBasicMaterial({ map: signTexture([{ text: 'OVERTIME', size: 20, color: '#ffb860' }], { w: 96, h: 26, bg: '#1a120c', border: '#6a4a20' }) })); s.position.set(0.3, 0.52, 0.06); g.add(s);
    this.use(o, { type: 'overtime', y: o.y || 0, prompt: () => { const c = me.card, r = me.game.round; if (r.n < 2 || me.busy) return null; if (me.next) return `Punched in: ${me.next.name.toLowerCase()}, next round`; return `${me.key()} Work overtime. ${c.name}: ${c.risk}. Pays ${c.pay}`; },
      use: () => { if (me.next || me.game.round.n < 2) return; me.next = me.card; me.game.audio.bolt(); me.game.audio.buy(); me.game.hud.message('Overtime', 2, '#ffb860'); } });
  }
  clearBets() { this.next = null; this.active = null; this.half = false; this.cardI = Math.floor(Math.random() * 4); }
  get card() { return OVERTIME[this.cardI % 4]; }
  say(t, sec = 5) { this.game.hud.caption(t, sec); }

  clockIn(r) {
    this.active = this.next; this.next = null; r.rush = false; r.dark = false; const a = this.active?.id, g = this.game;
    if (a === 'rush') r.rush = true; if (a === 'dark') r.dark = true; if (a === 'crowd') r.toSpawn = Math.round(r.toSpawn * 1.5);
    if (a === 'bare') for (const w of this.L.windows) while (w.planks > 0) this.L.removePlank(w);
    if (this.active) g.later(() => this.say(`Overtime. ${this.active?.name}: ${this.active?.risk}.`, 4), 1.2);
    if (r.n === 3 && g.keep === 'stub') g.later(() => this.freeTonic(), 1);
  }
  freeTonic() { const g = this.game, left = Object.keys(PERKS).filter((p) => !g.player.perks.has(p)); if (left.length && g.player.perks.size < 4 && !g.player.downed) g.grantPerk(left[Math.floor(Math.random() * left.length)]); else g.addPoints(1500); }
  roundEnd() {
    const g = this.game, a = this.active; this.active = null; this.cardI++; if (!a) return;
    if (a.id === 'rush') g.addPoints(1500); if (a.id === 'dark') this.freeTonic(); if (a.id === 'crowd') { g.weapons.refill(); g.addPoints(1000); } if (a.id === 'bare') { this.half = true; this.L.repairAll(); }
    g.service.add('overtime'); g.audio.chime(3); this.say(`Overtime paid: ${a.pay}.`, 4);
  }

}
