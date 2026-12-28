// NIGHTLINE: where you are. The city and the four circuits take turns; everything that asks "what is under me" asks here.
import * as THREE from 'three';
import { City, RW, HWY_Z, HW, TUN0, TUN1 } from './city.js';
import { hillH, coverAt, zoneAt, Z, STYLE, usePlan } from './net.js';
import { Port } from './port.js';
import { P as PORTPLAN } from './portplan.js';
import { G } from './g.js';
import { Colony, wallPaint } from './grow.js';
import { Traffic } from './traffic.js';
import { Street } from './street.js';
import { Track } from './track.js';
import { Weather } from './weather.js';
import { skyShader } from './shaders.js';
import { lampU } from './paint.js';

/** light for shiny things: what a car body mirrors when nothing else does */
function makeEnv(renderer, top, hor, cols, k = 1) {
  const s = new THREE.Scene(), c3 = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(',')})`; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ float y = normalize(vP).y; vec3 c = mix(${c3(hor)}, ${c3(top)}, smoothstep(-0.05, 0.5, y)); c = mix(vec3(0.03), c, smoothstep(-0.25, 0.0, y)); gl_FragColor = vec4(c, 1.0); }` })));
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 + rnd() * 9, 0.4 + rnd() * 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % cols.length]).multiplyScalar((1 + rnd() * 3) * k), side: THREE.DoubleSide })), a = rnd() * Math.PI * 2; m.position.set(Math.cos(a) * 32, -2 + rnd() * 16, Math.sin(a) * 32); m.lookAt(0, m.position.y, 0); s.add(m); }
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[0]).multiplyScalar(5) })); m.position.set(-30 + i * 12, 22, 0); m.rotation.x = Math.PI / 2; s.add(m); }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

/** the same black patches the ground shader draws in Mont-Givre */
const h12 = (x, y) => { const f = (v) => v - Math.floor(v); let a = f(x * 0.1031), b = f(y * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return f((a + b) * c); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h12(i, j) * (1 - u) + h12(i + 1, j) * u) * (1 - v) + (h12(i, j + 1) * (1 - u) + h12(i + 1, j + 1) * u) * v; };
const ice = (x, z) => { let a = 0.5, s = 0, p = x * 0.07 + 21, q = z * 0.07 + 21; for (let i = 0; i < 4; i++) { s += a * vn(p, q); p *= 2.03; q *= 2.03; a *= 0.5; } return s > 0.66; };
export class World {
  constructor(scene, renderer, hemi, moon) { this.scene = scene; this.renderer = renderer; this.hemi = hemi; this.moon = moon; this.envs = {}; this.track = null; this.where = 'city'; this.t = 0; this._o = []; }
  build() {
    this.cityG = new THREE.Group(); this.scene.add(this.cityG); this.copG = new THREE.Group(); this.scene.add(this.copG);
    const city = this.halc = new City(this.cityG); this.at = { city, traffic: null, street: null };
    this.envs.city = makeEnv(this.renderer, [0.01, 0.018, 0.05], [0.16, 0.09, 0.08], [0xffa040, 0x9ad0ff, 0xffd080, 0xff5a70, 0xffffff, 0x5ac8e8]);
  }
  build2() {
    this.at.traffic = new Traffic(this.cityG, this.city, this.envs.city, 46); this.at.street = new Street(this.cityG, this.city); this.homeAt = this.at; this.colony = new Colony(); this.paint = wallPaint(this.city, this.colony, this.city.litU); this.cityG.add(this.paint);
    const cv = () => ({ value: new THREE.Color() }), nv = (v) => ({ value: v }), c = this.city;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), new THREE.ShaderMaterial({ ...skyShader, uniforms: { uTime: c.timeUniform, uFarK: { value: 1 }, uHaze: { value: 0 }, uFogColor: c.fogUniforms.uFogColor, uTop: cv(), uMid: cv(), uHor: cv(), uStars: nv(1), uMoonA: nv(1), uGlow: nv(1), uCloud: nv(0.4), uSun: nv(0), uFar: nv(0) }, side: THREE.BackSide, depthWrite: false }));
    this.sky.frustumCulled = false; this.scene.add(this.sky); c.ground.renderOrder = 5; this.sky.renderOrder = 10; // the costliest surfaces go last, so nothing hidden is worked out
    this.wx = new Weather(this.scene, c, this.sky, this.hemi, this.moon, this.renderer);
  }
  /** the city you are in, with its own cars and people. The Old Port is built the first time somebody wants to go there, or bit by bit while the menu is up */
  get city() { return this.at.city; }
  get traffic() { return this.at.traffic; }
  get street() { return this.at.street; }
  prep(ms = 1e9) {
    if (this.portAt) return true; const t = performance.now(); if (!this.port) { this.portG = new THREE.Group(); this.portG.visible = false; this.scene.add(this.portG); this.port = new Port(this.portG, this.halc); if (this.size) this.port.setReflectionSize(...this.size); }
    if (!this.port.work(ms)) return false; const c = this.port; c.group.visible = true; usePlan(PORTPLAN); const T = new Traffic(this.portG, c, this.envs.city, 40), S = new Street(this.portG, c); S.cam = this.cam; T.setVisible(true); if (this.size) c.setReflectionSize(...this.size); this.portAt = { city: c, traffic: T, street: S }; if (this.at !== this.portAt) usePlan(this.where === 'port' ? PORTPLAN : null); this.prepMs = (this.prepMs || 0) + performance.now() - t; return true;
  }
  _to(A) { if (this.at === A) return; this.at = A; const p = A === this.portAt; if (this.port) this.port.on = p; usePlan(p ? PORTPLAN : null); const c = A.city, q = G.police; if (q) { q.stop(); q.city = c; q.graph = c.graph; q.fields = new Map(); } if (G.hud) { G.hud.mm = p ? c.map : this.homeMap; G.hud.region = null; } }
  /** ask one town a question while standing in the other */
  peek(id, f) { if (id === 'port') this.prep(); const to = id === 'port' ? this.portAt : this.homeAt, was = this.at, wh = this.where; if (was === to) return f(); this.at = to; this.where = id; usePlan(id === 'port' ? PORTPLAN : null); try { return f(); } finally { this.at = was; this.where = wh; usePlan(was === this.portAt ? PORTPLAN : null); } }
  get here() { return this.track || this.city; }
  get env() { return this.envs[this.where] || this.envs.city; }
  get U() { return this.track ? this.track.U : this.city.groundU; }
  /** 'city' or a circuit; builds it if it is not the one standing */
  go(id, reverse = false) {
    const town = id === 'city' || id === 'port', key = town ? id : id + (reverse ? '-' : ''); if (this.key === key) return; if (this.track) { this.track.dispose(); this.track = null; }
    if (id === 'port') this.prep(); this._to(id === 'port' ? this.portAt : this.homeAt); this.key = key; this.where = id; this.cityG.visible = id === 'city'; if (this.portG) this.portG.visible = id === 'port';
    if (!town) {
      const T0 = performance.now(); if (!this.envs[id]) { const T = TR(id), l = new THREE.Color(...T.dress.lamp).getHex(); this.envs[id] = makeEnv(this.renderer, T.mood.mid, T.mood.hor.map((v) => v * 0.6), [l, l, 0xffffff, new THREE.Color(T.dress.kerb[1]).getHex()], 0.8); }
      this.track = new Track(this.scene, id, reverse, { env: this.envs[id] }); this.size && this.track.setReflectionSize(...this.size); this.track.U.uReflect.value = this.city.groundU.uReflect.value; this.buildMs = performance.now() - T0;
    }
    this.wx.sinks = this.track ? [this.track.U] : [this.halc.groundU];
  }
  setReflectionSize(w, h) { this.size = [w, h]; this.halc.setReflectionSize(w, h); if (this.port) this.port.setReflectionSize(w, h); if (this.track) this.track.setReflectionSize(w, h); }
  roofed(p) { return this.where === 'port' ? this.port.passageAt(p.x, p.z, p.y) : this.track ? this.track.inTunnel(p.x, p.z) : p.z < HWY_Z + HW && p.x > TUN0 && p.x < TUN1; }
  /** what the tyres are on */
  under(car, wet) { if (!this.track) {
      const c = this.city, x = car.pos.x, z = car.pos.z; if (this.where === 'port') { const r = c.gm.road(x, z), st = c.gm.styleAt(x, z); car.drag = 0; if (r > 0.6) { const q = x > 860 && x < 1130 && z > 60 && z < 1330 && r > 4.3 && r < 30 && PORTPLAN.shore(x, z) > 7 ? Z.park : c.groundZ(x, z); car.ground = q === Z.park ? 0.72 : 0.94; car.drag = q === Z.park && r > 4 ? 0.9 : 0; car.kind = q === Z.park ? 'dirt' : 'pave'; } else if (st === STYLE.sett) { car.ground = 0.95; car.kind = 'cobble'; } else { car.ground = 1; car.kind = 'road'; } return; }
      if (car.pos.y > 5 && z > 1262 && car.pos.y > hillH(x, z) + 3) { car.ground = 1.04; car.drag = 0; car.kind = 'road'; return; }
      const r = c.gm.road(x, z), st = c.gm.styleAt(x, z), snow = coverAt(x, z);
      if (r > 0.8 && !(x > 0 && x < 1000 && z > -95 && z < 975)) { const q = zoneAt(x, z), town = q < 8; car.ground = town ? 0.94 : q === Z.desert ? 0.7 : q === Z.snow || snow > 0.5 ? 0.6 : 0.68; car.drag = town ? 0 : r > 5 ? 2.4 : 1.3; car.kind = town ? 'pave' : snow > 0.5 ? 'snow' : 'dirt'; return; }
      car.drag = 0; if (st === STYLE.snow) { car.ground = ice(x, z) ? 0.6 : 0.8; car.kind = 'snow'; } else if (st === STYLE.paris) { car.ground = 0.95; car.kind = 'cobble'; } else if (st === STYLE.desert) { car.ground = 0.93; car.kind = 'dust'; } else { car.ground = snow > 0.6 ? 0.88 : 1; car.kind = 'road'; } return; } const s = this.track.surface(car.pos.x, car.pos.z); car.ground = s.grip; car.drag = s.drag; car.kind = s.kind; }
  /** the street lamps that slide over every bonnet */
  lamps(p) {
    const S = lampU.uLampS.value, D = lampU.uLampD.value, C = lampU.uLampC.value, col = lampU.uLampCol.value;
    if (this.track) { const T = this.track, f = T.near(p.x, p.z, this._f || (this._f = {})), i = f.i, R = T.R, k = Math.round(f.s / T.pole), q = R.at(k * T.pole), tun = T.inTunnel(p.x, p.z); D.set(R.tx[i], R.tz[i]); C.set(q.x, q.z); S.set(tun ? 7 : T.pole, tun ? 3.4 : R.w[i] / 2 + 1, tun ? 5.4 : T.T.style === 'desert' ? 17 : 9, tun ? 0.8 : 1); if (tun) col.setRGB(1, 0.45, 0.12); else col.setRGB(...T.T.dress.lamp); return; }
    if (this.where === 'port' || !(p.x > -14 && p.x < 1000 && p.z > -95 && p.z < 975)) { const q = this.city.graph.nearestOnRoad(p.x, p.z, p.y), e = q.e, k = e.lamp === 0 || e.deck ? 0 : 1; D.set(q.ax, q.az); const A = this.city.graph.nodes[q.a]; C.set(A.x + q.ax * 14, A.z + q.az * 14); S.set(28, e.hw - 0.8, 6, k); const c = QLAMP[e.q] || QLAMP.x; col.setRGB(c[0], c[1], c[2]); return; }
    const q = this.city.graph.nearestOnRoad(p.x, p.z), hw = p.z < -RW - 2; if (!q) return; D.set(Math.abs(q.ax), Math.abs(q.az)); C.set(Math.abs(q.ax) > 0.9 ? 20 : q.x, Math.abs(q.ax) > 0.9 ? q.z : 20); S.set(40, hw ? 6 : RW - 2.5, 8.2, Math.abs(q.ax * q.az) > 0.2 ? 0 : 1); const dc = Math.max(Math.abs(p.x - 480), Math.abs(p.z - 480)), a = THREE.MathUtils.smoothstep(dc, 170, 240), b = THREE.MathUtils.smoothstep(p.x, 690, 740); col.setRGB(0.72 + 0.28 * a, 0.86 - 0.2 * a, 1.05 - 0.69 * a).lerp(HARB, b);
  }
  update(dt, x, z, cars, cheer) { this.t += dt; this.colony.update(dt); this.city.update(this.t, this.cam); if (this.track) this.track.update(dt, cheer); else if (cars) { this.street.update(dt, x, z, cars, this.wx); this.traffic.lightTime = this.street.t; } }
  /** circuits draw their own mirror by hand, before the picture */
  mirrors(camera) { if (this.where === 'port') { if (this.port.groundU.uReflect.value > 0) this.port.reflect(this.renderer, this.scene, camera); return; } if (this.track && this.track.U.uReflect.value > 0) this.track.mirror.render(this.renderer, this.scene, camera, this.track.land); }
}
const QLAMP = { [Z.hoshi]: [0.75, 1.0, 0.9], [Z.belle]: [1.2, 0.8, 0.42], [Z.fog]: [1.1, 0.7, 0.34], [Z.jin]: [0.62, 0.82, 1.25], [Z.givre]: [1.1, 0.78, 0.5], [Z.fork]: [1.2, 0.68, 0.28], x: [1, 0.72, 0.42] }, HARB = new THREE.Color(1, 0.5, 0.16);
import { TRACKS } from './tracks.js';
const TR = (id) => TRACKS[id];
