// NIGHTLINE: where you are. The city and the four circuits take turns; everything that asks "what is under me" asks here.
import * as THREE from 'three';
import { City, B, N, RW, HWY_Z, HW, TUN0, TUN1 } from './city.js';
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

export class World {
  constructor(scene, renderer, hemi, moon) { this.scene = scene; this.renderer = renderer; this.hemi = hemi; this.moon = moon; this.envs = {}; this.track = null; this.where = 'city'; this.t = 0; this._o = []; }
  build() {
    this.cityG = new THREE.Group(); this.scene.add(this.cityG);
    const city = this.city = new City(this.cityG), U = city.groundU; U.uHead.value = Array.from({ length: 8 }, () => new THREE.Vector4()); U.uHeadI.value = new Array(8).fill(0);
    this.envs.city = makeEnv(this.renderer, [0.01, 0.018, 0.05], [0.16, 0.09, 0.08], [0xffa040, 0x9ad0ff, 0xffd080, 0xff5a70, 0xffffff, 0x5ac8e8]);
  }
  build2() {
    this.traffic = new Traffic(this.cityG, this.city, this.envs.city, 46); this.street = new Street(this.cityG, this.city);
    const cv = () => ({ value: new THREE.Color() }), nv = (v) => ({ value: v }), c = this.city;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), new THREE.ShaderMaterial({ ...skyShader, uniforms: { uTime: c.timeUniform, uFogColor: c.fogUniforms.uFogColor, uTop: cv(), uMid: cv(), uHor: cv(), uStars: nv(1), uMoonA: nv(1), uGlow: nv(1), uCloud: nv(0.4), uSun: nv(0), uFar: nv(0) }, side: THREE.BackSide, depthWrite: false }));
    this.sky.frustumCulled = false; this.scene.add(this.sky); c.ground.renderOrder = c.hills.renderOrder = 5; this.sky.renderOrder = 10; // the costliest surfaces go last, so nothing hidden is worked out
    this.wx = new Weather(this.scene, c, this.sky, this.hemi, this.moon, this.renderer);
  }
  get here() { return this.track || this.city; }
  get env() { return this.envs[this.where] || this.envs.city; }
  get U() { return this.track ? this.track.U : this.city.groundU; }
  /** 'city' or a circuit; builds it if it is not the one standing */
  go(id, reverse = false) {
    const key = id === 'city' ? 'city' : id + (reverse ? '-' : ''); if (this.key === key) return; if (this.track) { this.track.dispose(); this.track = null; }
    this.key = key; this.where = id; this.cityG.visible = id === 'city';
    if (id !== 'city') {
      const T0 = performance.now(); if (!this.envs[id]) { const T = TR(id), l = new THREE.Color(...T.dress.lamp).getHex(); this.envs[id] = makeEnv(this.renderer, T.mood.mid, T.mood.hor.map((v) => v * 0.6), [l, l, 0xffffff, new THREE.Color(T.dress.kerb[1]).getHex()], 0.8); }
      this.track = new Track(this.scene, id, reverse, { env: this.envs[id] }); this.size && this.track.setReflectionSize(...this.size); this.track.U.uReflect.value = this.city.groundU.uReflect.value; this.buildMs = performance.now() - T0;
    }
    this.wx.sinks = this.track ? [this.track.U] : [this.city.groundU];
  }
  setReflectionSize(w, h) { this.size = [w, h]; this.city.setReflectionSize(w, h); if (this.track) this.track.setReflectionSize(w, h); }
  roofed(p) { return this.track ? this.track.inTunnel(p.x, p.z) : p.z < HWY_Z + HW && p.x > TUN0 && p.x < TUN1; }
  /** what the tyres are on */
  under(car, wet) { if (!this.track) { car.ground = 1; car.drag = 0; return; } const s = this.track.surface(car.pos.x, car.pos.z); car.ground = s.grip; car.drag = s.drag; car.kind = s.kind; }
  /** the street lamps that slide over every bonnet */
  lamps(p) {
    const S = lampU.uLampS.value, D = lampU.uLampD.value, C = lampU.uLampC.value, col = lampU.uLampCol.value;
    if (this.track) { const T = this.track, f = T.near(p.x, p.z, this._f || (this._f = {})), i = f.i, R = T.R, k = Math.round(f.s / T.pole), q = R.at(k * T.pole), tun = T.inTunnel(p.x, p.z); D.set(R.tx[i], R.tz[i]); C.set(q.x, q.z); S.set(tun ? 7 : T.pole, tun ? 3.4 : R.w[i] / 2 + 1, tun ? 5.4 : T.T.style === 'desert' ? 17 : 9, tun ? 0.8 : 1); if (tun) col.setRGB(1, 0.45, 0.12); else col.setRGB(...T.T.dress.lamp); return; }
    const q = this.city.graph.nearestOnRoad(p.x, p.z), hw = p.z < -RW - 2; if (!q) return; D.set(Math.abs(q.ax), Math.abs(q.az)); C.set(Math.abs(q.ax) > 0.9 ? 20 : q.x, Math.abs(q.ax) > 0.9 ? q.z : 20); S.set(40, hw ? 6 : RW - 2.5, 8.2, Math.abs(q.ax * q.az) > 0.2 ? 0 : 1); const dc = Math.max(Math.abs(p.x - 480), Math.abs(p.z - 480)), a = THREE.MathUtils.smoothstep(dc, 170, 240), b = THREE.MathUtils.smoothstep(p.x, 690, 740); col.setRGB(0.72 + 0.28 * a, 0.86 - 0.2 * a, 1.05 - 0.69 * a).lerp(HARB, b);
  }
  update(dt, x, z, cars, cheer) { this.t += dt; this.city.update(this.t); if (this.track) this.track.update(dt, cheer); else if (cars) { this.street.update(dt, x, z, cars, this.wx); this.traffic.lightTime = this.street.t; } }
  /** circuits draw their own mirror by hand, before the picture */
  mirrors(camera) { if (this.track && this.track.U.uReflect.value > 0) this.track.mirror.render(this.renderer, this.scene, camera, this.track.land); }
}
const HARB = new THREE.Color(1, 0.5, 0.16);
import { TRACKS } from './tracks.js';
const TR = (id) => TRACKS[id];
