// NIGHTLINE: the garage. A rented unit under the expressway: strip lights, tyres, a bench, a door open on the city.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildCar } from './body.js';
import { lampU } from './paint.js';
import { CARS } from './data.js';

const floorShader = {
  name: 'GarageFloor',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    void main(){ vUv = textureMatrix * vec4(position,1.0); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vW;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p){ return n(p) * 0.5 + n(p * 2.1) * 0.3 + n(p * 4.7) * 0.2; }
    void main(){
      vec2 p = vW.xz; float worn = fb(p * 0.7), fine = fb(p * 6.0), damp = smoothstep(0.42, 0.66, fb(p * 0.35 + 7.0));
      vec2 uv = vUv.xy / vUv.w + (fine - 0.5) * 0.006; float b = mix(0.007, 0.0015, damp); vec3 r = vec3(0.0);
      for (int i = -2; i <= 2; i++) r += texture2D(tDiffuse, uv + vec2(0.0, float(i) * b)).rgb; r /= 5.0;
      float pool = 1.0 / (1.0 + dot(p, p) * 0.035);
      vec3 base = vec3(0.052, 0.054, 0.062) * (0.55 + 0.7 * worn + 0.25 * fine) * (0.35 + 1.1 * pool);
      base *= 1.0 - 0.5 * smoothstep(0.02, 0.0, abs(fract(p.x / 4.5 + 0.5) - 0.5) * 4.5) - 0.5 * smoothstep(0.02, 0.0, abs(fract(p.y / 4.5 + 0.5) - 0.5) * 4.5); // slab joints
      vec2 q = abs(p); float bay = max(step(abs(q.x - 2.4), 0.06) * step(q.y, 3.6), step(abs(p.y + 3.6), 0.06) * step(q.x, 2.46)) * step(0.32, fine);
      base = mix(base, vec3(0.42, 0.34, 0.08) * (0.3 + pool), bay * 0.55);
      base *= 1.0 - 0.45 * smoothstep(1.6, 0.4, length((p - vec2(0.4, 0.6)) * vec2(1.0, 0.45)) ); // shadow under the car
      gl_FragColor = vec4(base * (1.0 - 0.45 * damp) + r * mix(0.16, 0.46, damp), 1.0);
    }`,
};

function wallTex() { // painted block wall, with a darker dado
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#4b505c'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#23303c'; x.fillRect(0, 330, 1024, 182); x.fillStyle = '#b8892e'; x.fillRect(0, 322, 1024, 8);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 17; k++) { const a = Math.random() * 0.1; x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${a * 0.5})`; x.fillRect(k * 64 + (r % 2) * 32 + 1, r * 32 + 1, 62, 30); x.strokeStyle = 'rgba(0,0,0,.35)'; x.strokeRect(k * 64 + (r % 2) * 32, r * 32, 64, 32); }
  for (let k = 0; k < 26; k++) { const px = Math.random() * 1024, g = x.createLinearGradient(0, 0, 0, 200 + Math.random() * 300); g.addColorStop(0, 'rgba(10,8,6,.28)'); g.addColorStop(1, 'rgba(10,8,6,0)'); x.fillStyle = g; x.fillRect(px, 0, 4 + Math.random() * 16, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function cityTex() { // what you see under the roller door
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, '#0c1626'); g.addColorStop(0.7, '#8a4a22'); g.addColorStop(1, '#1a1512'); x.fillStyle = g; x.fillRect(0, 0, 512, 192);
  let px = 0; while (px < 512) { const w = 18 + Math.random() * 40, h = 40 + Math.random() * 110; x.fillStyle = `rgb(${10 + Math.random() * 10 | 0},${12 + Math.random() * 10 | 0},${18 + Math.random() * 12 | 0})`; x.fillRect(px, 150 - h, w, h); for (let a = px + 4; a < px + w - 5; a += 6) for (let b = 156 - h; b < 144; b += 8) if (Math.random() < 0.34) { x.fillStyle = Math.random() < 0.7 ? '#ffd9a0' : '#a8d4ff'; x.globalAlpha = 0.4 + Math.random() * 0.6; x.fillRect(a, b, 3, 4); x.globalAlpha = 1; } px += w + 1; }
  x.fillStyle = '#0c0a16'; x.fillRect(0, 150, 512, 42); for (let k = 0; k < 14; k++) { const a = Math.random() * 512, g2 = x.createLinearGradient(0, 150, 0, 192); g2.addColorStop(0, Math.random() < 0.5 ? 'rgba(255,150,60,.5)' : 'rgba(255,205,130,.5)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(a, 150, 5, 42); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Garage {
  constructor(envMap) {
    this.envMap = envMap; const S = this.scene = new THREE.Scene();
    S.background = new THREE.Color(0x05060a); S.fog = new THREE.Fog(0x0a0c14, 12, 34);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    this.floor = new Reflector(new THREE.PlaneGeometry(26, 22), { shader: floorShader, textureWidth: 512, textureHeight: 512, multisample: 4 });
    this.floor.rotation.x = -Math.PI / 2; S.add(this.floor);
    S.add(new THREE.HemisphereLight(0xaebfe0, 0x3a322c, 1.25));
    const key = new THREE.SpotLight(0xfff1da, 150, 34, 0.95, 0.7, 1.6); key.position.set(3.5, 6.2, 4.5); S.add(key);
    const back = new THREE.PointLight(0xffe2b8, 26, 16, 1.5); back.position.set(5, 4.4, -5.6); S.add(back);
    const cool = new THREE.SpotLight(0xb8d4ff, 70, 30, 0.8, 0.8, 1.6); cool.position.set(-5.5, 5.2, 1); S.add(cool);
    const door = new THREE.PointLight(0xff9a40, 12, 9, 1.6); door.position.set(-3, 0.9, -8.2); S.add(door);

    const wt = wallTex(), wallM = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.92 });
    const plane = (w, h, x, y, z, ry, m) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 11); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; S.add(o); return o; };
    plane(26, 6, 0, 3, -9, 0, wallM); plane(22, 6, -11, 3, 0, Math.PI / 2, wallM); plane(22, 6, 11, 3, 0, -Math.PI / 2, wallM); plane(26, 6, 0, 3, 10, Math.PI, wallM);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 6; S.add(ceil);

    // everything solid, merged by material
    const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);
    const add = (list, c, o = {}) => { const m = new THREE.Mesh(mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.2, ...o })); S.add(m); return m; };
    const steel = [], dark = [], red = [], wood = [], rubber = [], chrome = [];
    for (const x of [-9, -3.3, 3.3, 9]) steel.push(box(0.3, 0.3, 20, x, 5.7, 0)); // roof beams
    for (const z of [-6, 0, 6]) steel.push(box(24, 0.14, 0.14, 0, 5.5, z));
    // roller door, half up, with the city behind it
    const cv = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.4), new THREE.MeshBasicMaterial({ map: cityTex(), color: 0xcccccc })); cv.position.set(-3, 1.2, -8.96); S.add(cv);
    for (let k = 0; k < 9; k++) steel.push(box(6.6, 0.19, 0.08, -3, 2.45 + k * 0.215, -8.9)); for (const x of [-6.42, 0.42]) dark.push(box(0.22, 4.6, 0.3, x, 2.3, -8.86)); dark.push(box(7.1, 0.5, 0.5, -3, 4.6, -8.75));
    // bench and pegboard with tools
    wood.push(box(4.2, 0.1, 0.95, 5.6, 0.98, -8.4)); for (const x of [3.7, 7.5]) for (const z of [-8.75, -8.05]) dark.push(box(0.1, 0.95, 0.1, x, 0.47, z)); wood.push(box(3.8, 0.06, 0.7, 5.6, 0.3, -8.4));
    wood.push(box(4.0, 1.5, 0.05, 5.6, 2.15, -8.94)); for (let k = 0; k < 15; k++) chrome.push(box(0.05 + (k % 3) * 0.02, 0.28 + (k * 7 % 5) * 0.11, 0.05, 3.9 + k * 0.24, 2.55 - (k * 7 % 5) * 0.05, -8.88));
    for (let k = 0; k < 6; k++) (k % 2 ? red : dark).push(box(0.24 + (k % 3) * 0.1, 0.2 + (k * 5 % 4) * 0.07, 0.26, 4.0 + k * 0.6, 1.13 + (k * 5 % 4) * 0.035, -8.45));
    // tool chest
    red.push(box(1.3, 1.15, 0.7, 9.6, 0.72, -5.4, -Math.PI / 2 + 0.1)); for (let k = 0; k < 5; k++) chrome.push(box(1.1, 0.025, 0.03, 9.22, 0.35 + k * 0.2, -5.44, -Math.PI / 2 + 0.1)); dark.push(box(1.34, 0.06, 0.74, 9.6, 1.33, -5.4, -Math.PI / 2 + 0.1));
    // tyres: two stacks, a rack and one leaning on the wall
    const tyre = (x, y, z, lean) => { const g = new THREE.TorusGeometry(0.28, 0.115, 10, 22); if (lean) g.rotateY(Math.PI / 2 * lean).rotateZ(0.18); else g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
    for (let k = 0; k < 4; k++) rubber.push(tyre(-8.6 + (k % 2) * 0.04, 0.13 + k * 0.235, -6.9)); for (let k = 0; k < 3; k++) rubber.push(tyre(-7.7, 0.13 + k * 0.235, -7.5)); rubber.push(tyre(-10.6, 0.4, -4.2, 1));
    for (let r = 0; r < 2; r++) { for (let k = 0; k < 4; k++) rubber.push(tyre(-10.5, 1.75 + r * 1.0, -1.6 + k * 0.62, 1)); steel.push(box(0.5, 0.06, 2.9, -10.55, 1.4 + r, -0.65)); } for (const z of [-2.1, 0.8]) steel.push(box(0.06, 3, 0.06, -10.35, 1.5, z));
    // jack, cans, a trolley board
    red.push(box(0.4, 0.14, 1.1, 5.2, 0.12, -5.6, 0.5)); chrome.push(box(0.05, 0.05, 1.3, 5.75, 0.5, -4.6, 0.5)); for (let k = 0; k < 4; k++) (k % 2 ? steel : red).push(new THREE.CylinderGeometry(0.15, 0.15, 0.36, 14).translate(7.9 + (k % 2) * 0.36, 0.18, -7.1 + (k >> 1) * 0.36));
    add(steel, 0x59606c, { metalness: 0.5 }); add(dark, 0x15171d); add(red, 0xa01f24, { roughness: 0.4 }); add(wood, 0x6b4a2e, { roughness: 0.9 }); add(rubber, 0x101114, { roughness: 0.95 }); add(chrome, 0xb9c2d0, { metalness: 0.9, roughness: 0.25, envMap, envMapIntensity: 1.2 });
    // strip lights
    const strip = [], cage = []; for (const x of [-2.4, 2.4]) for (const z of [-4.2, 0.4, 5]) { strip.push(box(0.12, 0.06, 2.6, x, 5.05, z)); cage.push(box(0.34, 0.07, 2.75, x, 5.12, z)); }
    const sm = new THREE.Mesh(mergeGeometries(strip), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.95, 2.1), fog: false })); S.add(sm); add(cage, 0x2a2e36);
    this.turn = new THREE.Group(); S.add(this.turn);
    this.t = 0; this.cur = null; this.a = 0.6; this.e = 0.13; this.r = 8.4; this.to = { a: 0.6, e: 0.13, r: 8.4 }; this.spin = 1; this.mode = 'home'; this.look = null;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  setCar(id, look) { if (this.id === id && this.cur) return this.setLook(look); if (this.cur) { this.turn.remove(this.cur.root); this.cur.dispose(); } this.id = id; this.cur = buildCar(CARS.find((c) => c.id === id), look, this.envMap, {}); this.turn.add(this.cur.root); this.setLook(look); }
  setLook(l) { const c = this.cur; c.setLook(l); c.body.position.y = 0.04 + c.ride; c.setHead(1.5); for (const f of c.flames) f.visible = false; }
  /** 'home' stands beside the menu, 'free' is yours to turn, the others look at one side of the car */
  view(v) { this.mode = v; const T = { home: [0.62, 0.12, 8.6], turn: [0.62, 0.15, 7.6], free: [0.72, 0.17, 7.2], front: [0.42, 0.12, 6.4], back: [Math.PI - 0.42, 0.16, 6.6], side: [1.5, 0.08, 8.2], wheel: [1.12, 0.04, 5.6], flame: [Math.PI - 0.75, 0.06, 4.6] }[v]; if (this.last === v) return; this.last = v; [this.to.a, this.to.e, this.to.r] = T; this.spin = v === 'home' || v === 'turn' ? 1 : 0; let d = this.a - this.to.a; this.a -= Math.round(d / 6.2832) * 6.2832; }
  drag(dx, dy) { this.spin = 0; this.to.a -= dx * 0.008; this.to.e = Math.max(-0.02, Math.min(0.9, this.to.e + dy * 0.005)); this.a -= dx * 0.004; }
  zoom(d) { this.to.r = Math.max(3.4, Math.min(9.5, this.to.r * (1 + d))); }
  resize(w, h) { this.w = w; this.h = h; this.camera.aspect = w / h; this.floor.getRenderTarget().setSize(Math.max(64, w * 0.6), Math.max(64, h * 0.6)); this.offs = null; }
  update(dt, home) {
    this.t += dt; const wide = this.w / this.h > 1.15, ox = home ? (wide ? -0.17 : 0) : wide ? 0.16 : 0, oy = home ? (wide ? 0.0 : -0.1) : 0.02; if (!this.offs) this.offs = [ox, oy]; this.offs[0] += (ox - this.offs[0]) * Math.min(1, dt * 4); this.offs[1] += (oy - this.offs[1]) * Math.min(1, dt * 4);
    this.camera.setViewOffset(this.w, this.h, this.w * this.offs[0], this.h * this.offs[1], this.w, this.h); this.camera.fov = wide ? 36 : 56; this.camera.updateProjectionMatrix();
    if (this.spin && !this.calm) this.to.a += dt * 0.16; const k = 1 - Math.exp(-dt * 5); this.a += (this.to.a - this.a) * k; this.e += (this.to.e - this.e) * k; this.r += (this.to.r - this.r) * k; const c = Math.cos(this.e), y = 0.62 + Math.sin(this.e) * this.r;
    // the camera goes round, so the light stays where the lamps are. It is kept out of the walls
    const x = Math.sin(this.a) * c * this.r, z = Math.cos(this.a) * c * this.r; this.camera.position.set(x, Math.max(0.28, y), z); this.camera.lookAt(0, this.mode === 'wheel' ? 0.42 : 0.6, 0);
    const fl = this.mode === 'flame'; if (this.cur) for (const f of this.cur.flames) { f.visible = fl; if (fl) f.scale.set(1, 1, 0.8 + Math.sin(this.t * 31) * 0.14 + Math.sin(this.t * 53) * 0.1); }
  }
  /** strip lights slide over the body here, not street lamps */
  lamps() { lampU.uLampD.value.set(0, 1); lampU.uLampC.value.set(0, 0.4); lampU.uLampS.value.set(4.6, 2.4, 5.05, 0.8); lampU.uLampCol.value.setRGB(1, 0.98, 0.94); }
}
