// DEAD SHIFT — the job under the job: the phone, five clocks, three valves, one tank, the sixth reel, the last show.
// Also the six hidden reels and the overtime clock (a bet you make with yourself about the next round).
import * as THREE from 'three';
import { Batch } from './decor.js';
import { ps2 } from '../ps2.js';
import { paint, signTexture } from '../textures.js';
import { REELS } from '../service.js';
import { Shift } from '../shift.js';

const BRASS = 0xb08a3c, STEP = { WAIT: 0, PHONE: 1, CLOCKS: 2, VALVES: 3, SAFE: 4, TANK: 5, LENS: 6, SHOW: 7, BOSS: 8, EXIT: 9, STAYED: 10 };
export { STEP };

const REEL_SPOTS = [ // [layout cell x, z, height, offset x, z] tucked where nobody sweeps
  [23, 30, 0.12, 0.6, 0.6], [16, 19, 0.12, -0.6, 0.55], [31, 4, 0.12, 0.6, -0.55], [10, 28, 0.12, 0.55, 0.6], [35, 28, 0.12, 0.6, 0.6], [26, 27, 0.12, 0, -0.72],
];
export class Quest extends Shift {
  constructor(game) {
    super(game);
    this.clocks = []; this.valves = []; this.reels = [];
    for (const o of this.L.objects) { if (o.type === 'phone') this.buildPhone(o); if (o.type === 'clock') this.buildClock(o); if (o.type === 'valve') this.buildValve(o); if (o.type === 'safe') this.buildSafe(o); if (o.type === 'console') this.buildConsole(o); }
    this.buildTank(); this.buildReels(); this.buildPunch({ x: 48.6, z: 42, face: { x: 0, z: 1 }, yaw: 0 }); this.buildExit();
    this.reset();
  }
  buildPhone(o) {
    const g = this.group(o, 1.45), me = this;
    this.batch(g, (b) => { b.box('m', 0, 0, 0.09, 0.34, 0.5, 0.16, 0x1a1412); b.box('m', 0, -0.05, 0.18, 0.22, 0.22, 0.03, 0x2a2420); for (let i = 0; i < 9; i++) b.box('m', Math.cos(i * 0.7) * 0.07, -0.05 + Math.sin(i * 0.7) * 0.07, 0.2, 0.024, 0.024, 0.012, 0xc8b890); for (const s of [-1, 1]) { b.cyl('m', s * 0.09, 0.3, 0.1, 0.05, 0.05, 0.05, BRASS); b.box('m', s * 0.13, 0.17, 0.16, 0.03, 0.04, 0.1, BRASS); } });
    const h = this.handset = new THREE.Group(); this.batch(h, (b) => { b.box('m', 0, 0, 0, 0.34, 0.045, 0.05, 0x141010); for (const s of [-1, 1]) b.cyl('m', s * 0.15, -0.03, 0, 0.055, 0.045, 0.07, 0x141010); }); h.position.set(0, 0.2, 0.23); g.add(h);
    this.phone = { g, x: o.x, z: o.z };
    this.use(o, { type: 'phone', prompt: () => (me.step === STEP.PHONE ? `${me.key()} Answer the phone` : null), use: () => { if (me.step !== STEP.PHONE) return; me.go(STEP.CLOCKS); me.talk = 5; me.game.audio.cry('phone'); me.say('"Stop the clocks. All five. The film only plays when they stop."', 7); } });
  }
  buildClock(o) {
    const h = { a: 2.75, b: 2.55, c: 3.0, d: 2.5, e: 2.9 }[o.zone] || 2.6, g = this.group(o, h);
    const face = paint(48, 48, (x) => { x.clearRect(0, 0, 48, 48); x.fillStyle = '#e8e0c4'; x.beginPath(); x.arc(24, 24, 22, 0, 7); x.fill(); x.strokeStyle = '#1a140c'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i * 0.5236; x.beginPath(); x.moveTo(24 + Math.cos(a) * 17, 24 + Math.sin(a) * 17); x.lineTo(24 + Math.cos(a) * 20, 24 + Math.sin(a) * 20); x.stroke(); } }, 0);
    this.batch(g, (b) => { b.add('m', new THREE.CylinderGeometry(0.36, 0.38, 0.12, 14), { p: [0, 0, 0.06], r: [Math.PI / 2, 0, 0], c: 0x3a2414 }); b.add('m', new THREE.TorusGeometry(0.34, 0.025, 5, 18), { p: [0, 0, 0.12], c: BRASS }); });
    const mat = new THREE.MeshBasicMaterial({ map: face, transparent: true, color: 0x8a8478 }), f = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18), mat); f.position.z = 0.125; g.add(f);
    const hand = (w, l) => { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.01), new THREE.MeshBasicMaterial({ color: 0x14100a })); m.position.y = l / 2 - 0.02; p.add(m); p.position.z = 0.14; g.add(p); return p; };
    this.clocks.push({ g, mat, hr: hand(0.035, 0.17), mn: hand(0.022, 0.26), pos: new THREE.Vector3(o.x + o.face.x * 0.12, h, o.z + o.face.z * 0.12), stopped: false, off: o.n * 1.7, tick: o.n * 0.2 });
  }
  buildValve(o) {
    const g = this.group(o, 1.45), me = this, i = o.n, V = { open: 0, g, x: o.x, z: o.z, face: o.face };
    this.batch(g, (b) => { b.cyl('m', 0, 0, 0.18, 0.12, 0.12, 0.3, 0x5a3022, [Math.PI / 2, 0, 0], 10); b.box('m', 0, 0, 0.04, 0.5, 0.5, 0.08, 0x3a342e); });
    const w = V.wheel = new THREE.Group(); this.batch(w, (b) => { b.add('m', new THREE.TorusGeometry(0.27, 0.032, 6, 18), { c: 0xb0241a }); for (let k = 0; k < 4; k++) b.box('m', 0, 0, 0, 0.5, 0.035, 0.03, 0x8a1c14, [0, 0, k * 0.785]); b.cyl('m', 0, 0, 0.01, 0.06, 0.06, 0.08, BRASS, [Math.PI / 2, 0, 0]); }); w.position.z = 0.36; g.add(w);
    const lamp = V.lamp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.05), new THREE.MeshBasicMaterial({ color: 0x301008 })); lamp.position.set(0, 0.42, 0.1); g.add(lamp);
    const bar = V.bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, 0.02), new THREE.MeshBasicMaterial({ color: 0xffb040 })); bar.position.set(0, -0.36, 0.1); bar.visible = false; g.add(bar);
    this.valves.push(V);
    this.use(o, { type: 'valve', prompt: () => (me.step === STEP.VALVES && V.open <= 0 ? `${me.key()} Open the valve` : null), use: () => { V.open = 38; me.game.audio.steam({ x: o.x, y: 1.5, z: o.z }); me.game.audio.bolt(); if (me.valves.every((v) => v.open > 0)) { me.go(STEP.SAFE); for (const v of me.valves) v.open = 1e9; me.game.player.shake(0.4); me.game.audio.stomp({ x: o.x, y: 1, z: o.z }); me.say('Somewhere in the hall, a lock lets go.', 4); } } });
  }
  buildSafe(o) {
    const g = this.group(o, 0), me = this;
    this.batch(g, (b) => { b.box('m', 0, 0.95, 0.06, 1.1, 1.3, 0.12, 0x2c2e2a); b.box('m', 0, 0.95, 0.12, 0.86, 1.06, 0.02, 0x0a0a08); b.box('m', 0, 0.62, 0.3, 0.8, 0.05, 0.4, 0x3a3c38); });
    const d = this.safeDoor = new THREE.Group(); this.batch(d, (b) => { b.box('m', 0.45, 0, 0.05, 0.94, 1.14, 0.12, 0x5c6058); b.box('m', 0.45, 0, 0.12, 0.76, 0.94, 0.02, 0x4a4e48); b.cyl('m', 0.45, 0.08, 0.16, 0.13, 0.13, 0.06, BRASS, [Math.PI / 2, 0, 0], 14); for (let k = 0; k < 3; k++) b.box('m', 0.45, -0.22, 0.16, 0.36, 0.03, 0.03, 0x9a9c94, [0, 0, k * 1.047]); }); d.position.set(-0.45, 0.95, 0.12); g.add(d);
    this.can = this.reelCan(1.3); this.can.position.set(0, 0.74, 0.28); g.add(this.can);
    this.use(o, { type: 'safe', prompt: () => (me.step === STEP.SAFE ? `${me.key()} Take the last reel` : null), use: () => { me.can.visible = false; me.game.audio.powerupGrab(); me.go(STEP.TANK); me.say('The can is warm. The label says: needs a lens. See tank two.', 6); } });
  }
  reelCan(s = 1) { const g = new THREE.Group(); this.batch(g, (b) => { b.cyl('m', 0, 0, 0, 0.17, 0.17, 0.07, 0x9a9c94, [0, 0, 0], 16); b.cyl('m', 0, 0.04, 0, 0.175, 0.175, 0.02, 0xb8bab0, [0, 0, 0], 16); b.box('m', 0, 0.053, 0, 0.18, 0.004, 0.09, 0xd8c890); b.box('g', 0, 0.056, 0, 0.1, 0.004, 0.02, 0x9a2018); }); g.scale.setScalar(s); return g; }
  buildConsole(o) {
    const g = this.group(o, 0), me = this;
    this.batch(g, (b) => { b.box('m', 0, 0.5, 0.35, 1.3, 1.0, 0.6, 0x3a3430); b.box('m', 0, 1.02, 0.35, 1.4, 0.06, 0.7, BRASS); b.box('m', 0, 1.3, 0.3, 0.34, 0.42, 0.6, 0x4c5048); b.cyl('m', 0, 1.3, 0.66, 0.09, 0.07, 0.14, 0x141412, [Math.PI / 2, 0, 0], 12); b.box('m', 0, 1.3, 0.72, 0.03, 0.03, 0.02, 0x000000); for (const s of [-1, 1]) { b.cyl('m', s * 0.0, 1.72, 0.3 + s * 0.2, 0.2, 0.2, 0.04, 0x7a7c74, [0, 0, Math.PI / 2], 14); } b.box('m', 0.5, 1.12, 0.35, 0.2, 0.14, 0.3, 0x2a2420); });
    this.consoleLamp = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ color: 0x141210 })); this.consoleLamp.position.set(0, 1.3, 0.74); g.add(this.consoleLamp);
    this.use(o, { type: 'console', prompt: () => (me.step === STEP.SHOW ? `${me.key()} Run the last reel. The doors will lock` : me.step > STEP.CLOCKS && me.step < STEP.SHOW ? 'A projector, wired to the big screen. No reel, no lens' : null), use: () => { if (me.step !== STEP.SHOW) return; me.go(STEP.BOSS); me.startShow(); } }, 1.9);
  }
  buildTank() {
    const me = this, t = this.L.decor.tanks.find((q) => q.quest); this.tank = t; this.lens = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshPhongMaterial({ color: 0xbfe6ff, emissive: 0x2a6a8a, shininess: 120, specular: 0xffffff })); this.lens.scale.z = 0.5; this.lens.position.set(t.x - 1.35, 0.7, t.z); this.lens.visible = false; this.grp.add(this.lens);
    this.world.add({ type: 'lens', x: t.x - 1.35, z: t.z, r: 1.6, prompt: () => (me.step === STEP.LENS ? `${me.key()} Take the lens` : null), use: () => { me.lens.visible = false; me.game.audio.powerupGrab(); me.go(STEP.SHOW); me.say('You have the reel and the lens. The projector is in the theater.', 5); } });
  }
  buildReels() {
    REEL_SPOTS.forEach(([cx, cz, y, ox, oz], i) => {
      const c = this.reelCan(1), me = this, x = (cx + 3) * 2 + 1 + ox, z = cz * 2 + 1 + oz; c.position.set(x, y, z); c.rotation.set(0.25, i * 1.3, 0.1); this.grp.add(c); this.reels.push(c);
      this.world.add({ type: 'reel', x, z, r: 1.5, prompt: () => (c.visible ? `${me.key()} Pick up the film can` : null), use: () => { c.visible = false; me.game.service.d.reels[i] = true; me.game.service.save(); me.game.addPoints(250); me.game.audio.projectorTick(3); me.say(REELS[i], 8); me.game.hud.message(`Reels ${me.game.service.found} of 6`, 2.4, '#e8dcb4'); } });
    });
  }
  buildExit() { // the stage door, left of the Reforger and out of its reach. behind it: the street, early
    const o = { x: 36.2, z: 8, face: { x: 0, z: 1 }, yaw: 0 }, g = this.exit = this.group(o), me = this, wood = 0x4a2614; g.visible = false;
    const street = paint(80, 84, (x, w, h) => {
      const s = x.createLinearGradient(0, 0, 0, 58); s.addColorStop(0, '#6f8fae'); s.addColorStop(0.55, '#d9b9a0'); s.addColorStop(1, '#ffdf9e'); x.fillStyle = s; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff3c8'; x.beginPath(); x.arc(50, 52, 8, 0, 7); x.fill();
      x.fillStyle = '#8c7468'; for (const [a, t, b] of [[0, 34, 15], [15, 41, 12], [60, 37, 20]]) x.fillRect(a, t, b, 24); x.fillStyle = '#5a4640'; for (const [a, t, b] of [[0, 43, 9], [9, 47, 13], [69, 42, 11], [58, 49, 11]]) x.fillRect(a, t, b, 16); // the other side of the street
      x.fillStyle = '#ffd890'; for (const [a, t] of [[3, 47], [73, 46], [12, 51], [62, 53]]) x.fillRect(a, t, 2, 3);
      const r = x.createLinearGradient(0, 58, 0, h); r.addColorStop(0, '#b89474'); r.addColorStop(1, '#574a48'); x.fillStyle = r; x.fillRect(0, 58, w, h - 58); x.fillStyle = 'rgba(255,232,176,0.75)'; for (let i = 0; i < 8; i++) x.fillRect(50 - 5 - i * 0.7 + (i % 3) * 2, 59 + i * 3, 10 + i * 1.2, 1.4); // wet road, low sun
      x.fillStyle = '#2c2422'; x.fillRect(25, 25, 2, 40); x.fillRect(25, 25, 9, 2); x.fillRect(31, 27, 4, 2); x.fillRect(23, 63, 6, 3); // a lamp, already off
    }, 8);
    const view = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.94), this.exitMat = new THREE.MeshBasicMaterial({ map: street, fog: false })); view.position.set(0, 1.28, 0.05); g.add(view);
    const parts = new THREE.Group(); this.batch(parts, (b) => {
      for (const s of [-1, 1]) { b.box('m', s * 0.91, 1.28, 0.1, 0.12, 1.98, 0.2, BRASS); const a = s * 0.42, w = 0.82, cx = s * (0.97 + Math.cos(a) * w / 2), cz = 0.12 + Math.abs(Math.sin(a)) * w / 2, r = [0, -a, 0]; b.box('m', cx, 1.26, cz, w, 1.86, 0.06, wood, r); for (const y of [0.88, 1.68]) b.box('m', cx, y, cz + 0.035, w * 0.66, 0.58, 0.02, 0x2e160c, r); b.box('m', s * (0.97 + Math.cos(a) * w * 0.8), 1.24, 0.12 + Math.abs(Math.sin(a)) * w * 0.8 + 0.08, 0.32, 0.05, 0.05, BRASS, r); }
      b.box('m', 0, 2.27, 0.17, 1.94, 0.1, 0.34, BRASS); b.box('m', 0, 0.18, 0.6, 2.0, 0.36, 1.1, 0x4a2a16); b.box('m', 0, 0.08, 1.3, 2.0, 0.16, 0.4, 0x3c2010); for (const [y, z] of [[0.365, 1.13], [0.17, 1.48]]) b.box('m', 0, y, z, 2.0, 0.02, 0.05, BRASS);
    }); g.add(parts);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.48), new THREE.MeshBasicMaterial({ map: signTexture([{ text: 'EXIT', size: 29, color: '#ffe6b0' }], { w: 96, h: 32, bg: '#6a1410', border: '#d8a850' }), fog: false })); sign.position.set(0, 2.52, 0.37); g.add(sign);
    // morning on the boards: a spill of light you can see from the back row
    const q = new THREE.PlaneGeometry(2, 5, 10, 8).rotateX(-Math.PI / 2), P = q.attributes.position, col = []; // u across, v away from the door
    for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = (P.getZ(i) + 2.5) / 5, e = (1 - u * u) * (1 - v) * (1 - v) * Math.min(1, 0.6 + v * 3) * 0.62; P.setXYZ(i, u * (1 + v * 1.1), 0, 1.5 + v * 5); col.push(e, e * 0.7, e * 0.4); } q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const spill = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); spill.position.y = 0.025; g.add(spill);
    this.use(o, { type: 'exit', half: 0.8, prompt: () => (me.step === STEP.EXIT ? `${me.key()} Clock out` : null), use: () => { if (me.step === STEP.EXIT) me.game.clockOut(); } }, 2.6);
  }

  // ------------------------------------------------------------ flow
  reset() {
    this.step = STEP.WAIT; this.ringT = 3; this.clearBets(); this.talk = 0; this.stayT = 0;
    for (const c of this.clocks) { c.stopped = false; c.mat.color.set(0x8a8478); }
    for (const v of this.valves) v.open = 0; if (this.can) this.can.visible = true; if (this.safeDoor) this.safeDoor.rotation.y = 0; if (this.lens) this.lens.visible = false; if (this.exit) this.exit.visible = false;
    this.L.decor.reset(); this.reels.forEach((c, i) => (c.visible = !this.game.service?.d.reels[i]));
  }
  go(s) { this.step = s; }
  get busy() { return this.step >= STEP.BOSS && this.step < STEP.STAYED; }

  /** the one line in the corner: what would help next */
  objective() {
    const g = this.game, open = this.L.openZones, S = this.step;
    if (g.night && S < STEP.BOSS) return '';
    if (!g.power) return g.stats.doors === 0 && open.size === 1 ? 'Clear a door. Points come from the dead' : open.has('d') ? 'Throw the breaker in the laboratory' : 'Find a way to the laboratory';
    if (S === STEP.PHONE) return 'Answer the phone in the lobby';
    if (S === STEP.CLOCKS) return `Stop the clocks  ${this.clocks.filter((c) => c.stopped).length}/5`;
    if (S === STEP.VALVES) return open.has('e') ? `Open three valves at once  ${this.valves.filter((v) => v.open > 0).length}/3` : 'Get into the boiler hall';
    if (S === STEP.SAFE) return 'Open the safe in the boiler hall';
    if (S === STEP.TANK) return `Let them bleed by tank two  ${Math.round(this.tank.fill * 12)}/12`;
    if (S === STEP.LENS) return 'Take the lens';
    if (S === STEP.SHOW) return 'Load the projector in the theater';
    if (S === STEP.EXIT) return 'Clock out by the lit door, or stay';
    return '';
  }
  onPower() { this.go(STEP.PHONE); this.ringT = 2.5; }
  /** a shot passed through: did it stop a clock? */
  shot(o, d, maxT) {
    if (this.step !== STEP.CLOCKS) return;
    for (const c of this.clocks) { if (c.stopped) continue; const v = c.pos.clone().sub(o), t = v.dot(d); if (t < 0 || t > maxT + 0.5) continue; if (v.addScaledVector(d, -t).length() < 0.42) this.stopClock(c); }
  }
  blast(p, r) { if (this.step === STEP.CLOCKS) for (const c of this.clocks) if (!c.stopped && c.pos.distanceTo(p) < r) this.stopClock(c); }
  stopClock(c) {
    c.stopped = true; c.mat.color.set(0xffd890); const g = this.game, n = this.clocks.filter((q) => q.stopped).length; g.audio.chime(n); g.fx.sparks(c.pos.clone(), 14, new THREE.Vector3(0, 0.4, 0)); g.addPoints(100);
    if (n === 5) { this.go(STEP.VALVES); g.later(() => { g.audio.cry('phone'); this.say('"6:06. Good. Now the boilers. Three valves, all open at the same time."', 7); }, 1.4); }
  }
  onKill(z) {
    const t = this.tank; if (this.step !== STEP.TANK || z.kind === 'boss') return;
    if (Math.hypot(z.x - t.x, z.z - t.z) > 9 || this.L.zoneOfPos(z.x, z.z) !== 'd') return;
    const g = this.game, a = new THREE.Vector3(z.x, 1, z.z), b = new THREE.Vector3(t.x, 1.5, t.z); for (let i = 0; i < 14; i++) g.fx.small.emit(a.clone().lerp(b, i / 14), b.clone().sub(a).multiplyScalar(0.6), new THREE.Color(0x8a0c08), 0.8, 0);
    t.fill = Math.min(1, t.fill + 1 / 12); g.audio.splash(b);
    if (t.fill >= 1) { this.go(STEP.LENS); g.later(() => { t.broken = true; t.liquid.visible = t.body.visible = false; this.lens.visible = true; g.audio.glass(b); g.fx.blood(b, 60, 5); for (let i = 0; i < 6; i++) g.fx.splat(b); const w = this.L.windows.find((q) => q.zone === 'd'), m = g.zombies.spawn(w, g.round.n, 'bruiser'); m.x = t.x - 2; m.z = t.z; m.y = 0; m.state = 'move'; g.introduce('bruiser'); this.say('It was not water in there.', 4); }, 0.9); }
  }
  startShow() {
    const g = this.game; this.say('"Everybody sit down."', 3); g.audio.cry('phone'); g.round.hold = true; this.L.lockdown(true); g.audio.stomp({ x: 42, y: 1, z: 22 });
    g.later(() => g.boss.begin(), 1.6);
    g.boss.after = () => { this.go(STEP.EXIT); this.exit.visible = true; this.L.lockdown(false); g.round.hold = false; this.L.decor.mode = 'white'; g.weapons.refill(); g.addPoints(3000); g.audio.chime(5); this.say('The doors are open. Clock out, or stay for the late show.', 7); g.pendingKillcam = { delay: 0.6, title: 'KILLCAM', subtitle: 'THE LAST SHOW', accent: '#ffe2b0', slowmo: 0.4 }; if (g.round.active && g.round.spawned >= g.round.toSpawn && g.zombies.alive === 0) g.endRound(); };
  }

  roundStart(r) {
    if (this.step === STEP.EXIT) { this.stayT++; if (this.stayT > 1) { this.go(STEP.STAYED); this.exit.visible = false; this.L.decor.mode = 'reel'; } }
    this.clockIn(r);
  }

  update(dt, t) {
    const g = this.game, P = g.player.pos, near = (o, r) => Math.hypot(P.x - o.x, P.z - o.z) < r;
    if (this.step === STEP.PHONE) { this.ringT -= dt; if (this.ringT <= 0) { this.ringT = 3.6; g.audio.ring(this.phone); } const k = this.ringT > 2 ? Math.sin(t * 60) * 0.012 : 0; this.handset.position.x = k; this.handset.rotation.z = k * 4; }
    else { this.talk = Math.max(0, this.talk - dt); this.handset.position.x += ((this.talk > 0 ? 0.25 : 0) - this.handset.position.x) * Math.min(1, dt * 6); }
    for (const c of this.clocks) {
      const tt = c.stopped ? 0 : t * 0.9 + c.off, set = (h, v) => { h.rotation.z = -v; };
      if (c.stopped) { c.mn.rotation.z += (-0.628 - c.mn.rotation.z) * Math.min(1, dt * 5); c.hr.rotation.z += (-3.194 - c.hr.rotation.z) * Math.min(1, dt * 5); } else { set(c.mn, (tt % 6.283)); set(c.hr, (tt / 12) % 6.283); }
      if (!c.stopped && g.power && this.step <= STEP.CLOCKS && near(c.pos, 11)) { c.tick -= dt; if (c.tick <= 0) { c.tick = 0.5; g.audio.tick(c.pos, this.step === STEP.CLOCKS ? 0.5 : 0.16); } }
    }
    for (const v of this.valves) {
      const was = v.open; v.open = Math.max(0, v.open - dt); if (was > 0 && v.open === 0 && this.step === STEP.VALVES) g.audio.deny();
      v.wheel.rotation.z += ((v.open > 0 ? -5 : 0) - v.wheel.rotation.z) * Math.min(1, dt * 2.4); v.lamp.material.color.set(v.open > 0 ? 0x60ff80 : this.step === STEP.VALVES ? 0xff5030 : 0x301008);
      v.bar.visible = v.open > 0 && v.open < 1000; if (v.bar.visible) v.bar.scale.x = v.open / 38;
      if (v.open > 0 && Math.random() < dt * 14) g.fx.steam(new THREE.Vector3(v.x + v.face.x * 0.4, 1.9, v.z + v.face.z * 0.4), 1, new THREE.Vector3(v.face.x * 1.6, 0.4, v.face.z * 1.6));
    }
    if (this.safeDoor) this.safeDoor.rotation.y += ((this.step >= STEP.SAFE ? -1.9 : 0) - this.safeDoor.rotation.y) * Math.min(1, dt * 2.5);
    this.consoleLamp.material.color.setHex(this.step >= STEP.BOSS ? 0xfff4d0 : this.step === STEP.SHOW ? 0xffb040 : 0x141210);
    if (this.lens.visible) { this.lens.position.y = 0.8 + Math.sin(t * 2) * 0.08; this.lens.rotation.y = t; }
    if (this.exit.visible) this.exitMat.color.setScalar(0.78 + Math.sin(t * 1.1) * 0.04);
  }
}
