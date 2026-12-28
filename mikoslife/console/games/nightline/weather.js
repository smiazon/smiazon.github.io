// NIGHTLINE: weather and time of night. One place that decides how wet, how foggy, what colour the sky is, and how much grip is left.
import * as THREE from 'three';
import { WEATHER } from './data.js';
import { zoneAt, coverAt, Z } from './net.js';

const C = (h) => new THREE.Color(h);
// sky colours are linear values used by the sky shader; fog follows the horizon so distance and sky meet
export const SKIES = {
  dusk:     { top: [0.012, 0.02, 0.055], mid: [0.05, 0.045, 0.095], hor: [0.55, 0.19, 0.09], fog: [0.058, 0.032, 0.036], hemi: 1.4, hemiC: 0x8078ac, moon: 0.5, stars: 0.25, glow: 1.2, exp: 1.18 },
  midnight: { top: [0.004, 0.006, 0.02], mid: [0.016, 0.024, 0.052], hor: [0.13, 0.085, 0.09], fog: [0.02, 0.02, 0.031], hemi: 1.0, hemiC: 0x4a5aa0, moon: 1, stars: 1, glow: 1, exp: 1.15 },
  late:     { top: [0.004, 0.011, 0.02], mid: [0.012, 0.035, 0.055], hor: [0.045, 0.1, 0.12], fog: [0.012, 0.024, 0.032], hemi: 1.05, hemiC: 0x3f7a8c, moon: 0.7, stars: 0.6, glow: 0.8, exp: 1.12 },
  dawn:     { top: [0.05, 0.1, 0.26], mid: [0.32, 0.26, 0.38], hor: [1.15, 0.52, 0.28], fog: [0.24, 0.15, 0.16], hemi: 3.0, hemiC: 0xc8a8c0, moon: 0.1, stars: 0, glow: 0.3, exp: 1.05 },
};

// what each place does to the weather: fog, how wet the ground gets, snow for rain, and a colour in the air
const HERE = { [Z.hoshi]: [1.0, 1.1, 0, [1.12, 0.9, 1.12]], [Z.belle]: [1.15, 0.8, 0, [1.18, 1.0, 0.84]], [Z.fog]: [6.6, 1.0, 0, [0.95, 1.16, 1.06]], [Z.jin]: [0.95, 1.15, 0, [0.85, 0.98, 1.28]], [Z.givre]: [1.7, 0.55, 1, [1.12, 1.16, 1.3]], [Z.fork]: [0.7, 0.25, 0, [1.3, 0.92, 0.72]], [Z.desert]: [0.75, 0.12, 0, [1.34, 0.9, 0.7]], [Z.forest]: [1.5, 0.8, 0, [0.86, 1.05, 0.9]], [Z.coast]: [1.05, 0.8, 0, [0.95, 1.02, 1.15]], [Z.snow]: [2.3, 0.4, 1, [1.12, 1.18, 1.34]], [Z.moor]: [2.0, 0.9, 0, [0.95, 1.04, 1.08]] }, PLAIN = [1, 1, 0, [1, 1, 1]];

export class Weather {
  constructor(scene, city, sky, hemi, moon, renderer) {
    this.city = city; this.sky = sky; this.hemi = hemi; this.moon = moon; this.renderer = renderer; this.scene = scene;
    this.kind = 'drizzle'; this.hour = 'midnight'; this.wet = 0.5; this.rain = 0.3; this.fog = 1; this.t = 0; this.drift = false;
    this.cur = JSON.parse(JSON.stringify(SKIES.midnight));
    this.sinks = [city.groundU]; this.mood = null; this.to = SKIES.midnight; this.hemiCol = C(SKIES.midnight.hemiC);
    this._rainMesh();
    this.set('drizzle', 'midnight', true);
  }
  _rainMesh() {
    const n = 2600, g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random();
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.rainU = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uA: { value: 0 }, uTint: { value: new THREE.Color(0.5, 0.58, 0.78) }, uFall: { value: new THREE.Vector3() }, uSnow: { value: 0 } }; this.lc = [1, 1, 0, [1, 1, 1]]; this.fogNow = 1;
    const m = new THREE.ShaderMaterial({ uniforms: this.rainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aS; uniform float uT, uSnow; uniform vec3 uCam, uVel, uFall; varying float vA; varying vec2 vP;
        void main(){
          vec3 box = vec3(46.0, 22.0, 46.0);
          vec3 fall = mix(vec3(1.5, -26.0 - aS.w * 8.0, 0.8), vec3(1.2 + sin(uT * 1.3 + aS.w * 40.0) * 1.4, -2.6 - aS.w * 1.6, 0.8 + cos(uT + aS.w * 30.0)), uSnow);
          vec3 p = aS.xyz * box + uFall * (0.85 + aS.w * 0.3) + uSnow * vec3(sin(uT * 1.1 + aS.w * 40.0), 0.0, cos(uT * 0.9 + aS.x * 30.0)) * 0.7;
          p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam;
          vec3 rel = fall - uVel; vec3 dir = normalize(rel); float len = clamp(length(rel) * 0.022, 0.5, 2.1); len = mix(len, 0.07 + length(rel) * 0.006, uSnow);
          vec3 view = normalize(p - uCam); vec3 side = normalize(cross(dir, view));
          float d = distance(p, uCam);
          vec3 q = p + side * position.x * (mix(0.006, 0.03, uSnow) + d * 0.00055 * (1.0 + uSnow)) - dir * position.y * len;
          vA = smoothstep(1.2, 4.0, d) * smoothstep(23.0, 12.0, d); vP = position.xy;
          gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
        }`,
      fragmentShader: `uniform float uA; uniform vec3 uTint; varying float vA; varying vec2 vP;
        void main(){ float a = vA * uA * (1.0 - abs(vP.x)) * smoothstep(0.0, 0.3, vP.y) * smoothstep(1.0, 0.6, vP.y); gl_FragColor = vec4(uTint * a, 1.0); }` });
    this.rainM = new THREE.Mesh(g, m); this.rainM.frustumCulled = false; this.rainM.layers.set(1); this.rainM.renderOrder = 20; this.scene.add(this.rainM);
  }
  set(kind, hour, now = false, mood = null) { // mood: a circuit brings its own sky
    if (kind) this.kind = kind; if (hour) this.hour = hour; this.mood = mood;
    this.to = mood || SKIES[this.hour]; if (now || mood) { this.farT = mood ? mood.far : 0; this.sky.material.uniforms.uFar.value = this.farT; }
    if (now) { const w = WEATHER[this.kind]; this.wet = w.wet; this.rain = w.rain; this.fog = w.fog; this.cur = JSON.parse(JSON.stringify(this.to)); this.hemiCol.set(this.to.hemiC); }
    this.next = 100 + Math.random() * 90;
  }
  /** dt seconds, cam: where to draw rain, vel: how fast the camera moves, inside: 0..1 under a roof */
  update(dt, cam, vel, inside = 0, rate = 1) {
    this.t += dt;
    if (this.drift) { this.next -= dt; if (this.next < 0) { const o = { dry: ['drizzle', 'fog', 'dry'], drizzle: ['rain', 'dry', 'rain'], rain: ['drizzle', 'drizzle'], fog: ['dry', 'drizzle'] }[this.kind]; this.set(o[Math.floor(Math.random() * o.length)]); this.changed = true; } }
    const w = WEATHER[this.kind], k = 1 - Math.exp(-dt * 0.12 * rate), kr = 1 - Math.exp(-dt * 0.35 * rate);
    this.rain += (w.rain - this.rain) * kr; this.fog += (w.fog - this.fog) * k;
    this.wet += (w.wet - this.wet) * (w.wet > this.wet ? k : k * 0.6);
    const c = this.cur, T = this.to, ks = 1 - Math.exp(-dt * 0.5 * rate);
    for (const n of ['top', 'mid', 'hor', 'fog']) for (let i = 0; i < 3; i++) c[n][i] += (T[n][i] - c[n][i]) * ks;
    for (const n of ['hemi', 'moon', 'stars', 'glow', 'exp']) c[n] += (T[n] - c[n]) * ks;
    this.hemiCol.lerp(C(T.hemiC), ks);
    // the place you are in bends all of it
    { const u = this.sky.material.uniforms, z = zoneAt(cam.x, cam.z), t = this.mood ? this.mood.far : z === Z.fork || z === Z.desert ? 1 : z === Z.forest || z === Z.moor || z === Z.snow || z === Z.givre ? 2 : 0; if (t !== u.uFar.value) { u.uFarK.value -= dt * (rate > 5 ? 9 : 0.8); if (u.uFarK.value <= 0) { u.uFarK.value = 0; u.uFar.value = t; } } else u.uFarK.value = Math.min(1, u.uFarK.value + dt * (rate > 5 ? 9 : 0.8)); u.uHaze.value = this.mood ? 0 : Math.max(0, Math.min(1, (this.fogNow - 1.6) / 4)); }
    const L = this.lc, H = this.mood ? PLAIN : HERE[zoneAt(cam.x, cam.z)] || PLAIN, kl = 1 - Math.exp(-dt * (rate > 5 ? 9 : 0.9)); for (let i = 0; i < 3; i++) { L[i] += (H[i] - L[i]) * kl; L[3][i] += (H[3][i] - L[3][i]) * kl; } if (this.mood || (cam.x > -14 && cam.z > -95 && cam.x < 1000 && cam.z < 975 && !this.wasOut)) { for (let i = 0; i < 3; i++) { L[i] = PLAIN[i]; L[3][i] = 1; } } this.wasOut = !this.mood && zoneAt(cam.x, cam.z) !== Z.iron ? 1 : L[0] > 1.02 || L[0] < 0.98 || L[2] > 0.02;
    const fog = (this.fogNow = this.fog * L[0]), wet = Math.min(1, this.wet * L[1]), sn = L[2] > 0.5 ? 1 : 0; const fallV = this.rainU.uFall.value; fallV.x += dt * 1.5; fallV.y -= dt * (sn ? 3 : 29); fallV.z += dt * 0.8; if (fallV.y < -2200) fallV.y += 2200; this.rainU.uSnow.value = sn;
    const cl = Math.min(1, Math.max(this.rain, (fog - 1) * 0.4)); // cloud cover hides stars and moon
    const u = this.sky.material.uniforms;
    u.uTop.value.setRGB(...c.top); u.uMid.value.setRGB(...c.mid); u.uHor.value.setRGB(c.hor[0] * L[3][0], c.hor[1] * L[3][1], c.hor[2] * L[3][2]);
    u.uStars.value = c.stars * (1 - cl); u.uMoonA.value = this.mood && this.mood.disc === 0 ? 0 : c.moon * (1 - cl * 0.9); u.uGlow.value = c.glow; u.uCloud.value = 0.35 + cl * 0.65;
    const f = this.city.fogUniforms; f.uFogColor.value.setRGB(c.fog[0] * L[3][0], c.fog[1] * L[3][1], c.fog[2] * L[3][2]).multiplyScalar(1 + Math.min(2.4, fog - 1) * 0.35); f.uFogDensity.value = 0.0017 * Math.min(8.6, fog);
    if (this.scene.fog) { this.scene.fog.color.copy(f.uFogColor.value); this.scene.fog.density = f.uFogDensity.value; }
    for (const g of this.sinks) { const own = g !== this.city.groundU; g.uWet.value = own ? 0.12 + this.wet * 0.88 : L[1] < 0.6 ? (0.4 + wet * 0.6) * L[1] : 0.4 + wet * 0.6; g.uRain.value = own ? this.rain : this.rain * (1 - sn) * Math.min(1, L[1]); g.uSky.value.setRGB(...c.mid).multiplyScalar(own ? 4 : 5).addScalar(own ? 0.08 : 0.035); if (own) { g.uFogColor.value.copy(f.uFogColor.value); g.uFogDensity.value = f.uFogDensity.value; } }
    this.hemi.intensity = c.hemi; this.hemi.color.copy(this.hemiCol); this.moon.intensity = c.moon * 0.7;
    this.renderer.toneMappingExposure = c.exp;
    this.rainU.uT.value = this.t; this.rainU.uCam.value.copy(cam); if (vel) this.rainU.uVel.value.lerp(vel, 0.2); else this.rainU.uVel.value.multiplyScalar(0.9);
    this.rainU.uA.value = Math.min(1, (sn ? Math.max(0.55, this.rain) : this.rain * Math.min(1, L[1])) * 1.3) * (sn ? 0.75 : 0.5) * (1 - inside); this.rainM.visible = this.rainU.uA.value > 0.01;
  }
  /** what a driver should know */
  get slick() { return this.wet; }
}
