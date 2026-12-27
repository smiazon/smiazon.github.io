// NIGHTLINE: living graffiti. Eight small paintings on one canvas, each a creature: strands that copy themselves, cells that divide, a brush that branches.
// They paint themselves, sit there a while, and flake off the way they came. Stepped 14 times a second, whatever the game runs at.
import * as THREE from 'three';
import { COMMON } from './shaders.js';
import { LIT } from './ground.js';
import { hillH, mulberry } from './net.js';
export const FPS = 14, S = 256, NX = 4, NY = 2;
const INK = '#141016', PAL = [['#ff4a1c', '#f2c419', '#efe8d8'], ['#2fd0c0', '#ff5a9a', '#efe8d8'], ['#f2c419', '#3a5fe0', '#efe8d8'], ['#7ad11a', '#8a4ad8', '#efe8d8'], ['#ff5a9a', '#ff9a2a', '#fff2c0'], ['#efe8d8', '#d9422f', '#2fa0d0'], ['#9a7aff', '#2fd06a', '#efe8d8'], ['#ff7a3a', '#2f6fd0', '#efe8d8']];
const T2 = Math.PI * 2;

class Creature {
  constructor(x, ox, oy, k) { this.x = x; this.ox = ox; this.oy = oy; this.k = k; this.n = k; this.r = mulberry(77 + k * 13); this.reset(); for (let q = 0; q < k * 21; q++) this.step(); }
  reset() { this.n++; this.kind = this.n % 3; this.c = PAL[(this.n * 3 + this.k) % PAL.length]; this.t = 0; this.mode = 'grow'; this.trail = []; this.clear(); const r = this.r;
    if (this.kind === 1) this.cells = [{ x: 128 + r() * 20 - 10, y: 132, r: 21, age: 0, c: 0, a: r() * 6 }]; else { const a = r() * T2; this.tips = [0, Math.PI].slice(0, this.kind === 0 ? 2 : 1 + Math.floor(r() * 2)).map((o) => ({ x: 128, y: 128, a: a + o, ph: o ? Math.PI : 0, len: 0, gen: 0, turn: 0, w: 1 })); } }
  clear() { this.x.save(); this.x.setTransform(1, 0, 0, 1, 0, 0); this.x.clearRect(this.ox, this.oy, S, S); this.x.restore(); }
  step() {
    const x = this.x; this.t++; x.save(); x.setTransform(1, 0, 0, 1, this.ox, this.oy); x.beginPath(); x.rect(0, 0, S, S); x.clip(); x.lineCap = x.lineJoin = 'round';
    if (this.mode === 'rest') { if (this.t > 16) { x.restore(); this.reset(); return; } }
    else if (this.kind === 1) this._cells(x); else if (this.mode === 'grow') this._strands(x); else if (this.mode === 'hold') { if (this.t > 46) { this.mode = 'die'; this.t = 0; } } else this._flake(x);
    x.restore();
  }
  _under(x, f) { x.globalCompositeOperation = 'destination-over'; f(); x.globalCompositeOperation = 'source-over'; }
  _strands(x) {
    const r = this.r, [A, B, C] = this.c, born = []; let live = 0;
    for (const p of this.tips) {
      if (p.done) continue; live++;
      for (let q = 0; q < 2; q++) {
        p.turn += (r() - 0.5) * 0.09; p.turn *= 0.93; const m = 44, tx = p.x < m ? 1 : p.x > S - m ? -1 : 0, ty = p.y < m ? 1 : p.y > S - m ? -1 : 0; if (tx || ty) { const d = Math.atan2(ty, tx) - p.a; p.a += Math.atan2(Math.sin(d), Math.cos(d)) * 0.16; } p.a += p.turn;
        const ds = 2.1, nx = -Math.sin(p.a), ny = Math.cos(p.a), amp = this.kind === 0 ? 11 * p.w : 0; p.x += Math.cos(p.a) * ds; p.y += Math.sin(p.a) * ds; p.len += ds; p.ph += 0.2;
        const s1 = Math.sin(p.ph) * amp, u = [p.x + nx * s1, p.y + ny * s1], v = [p.x - nx * s1, p.y - ny * s1]; this.trail.push([p.x, p.y]);
        if (this.kind === 0) { // two strands and the rungs between them
          if (p.u) { const w = 4.6 * p.w + 1, front = Math.cos(p.ph) > 0, one = (a, b, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }; if (front) { one(p.v, v, B); one(p.u, u, A); } else { one(p.u, u, A); one(p.v, v, B); } this._under(x, () => { x.strokeStyle = INK; x.lineWidth = w + 5; x.beginPath(); x.moveTo(...p.u); x.lineTo(...u); x.moveTo(...p.v); x.lineTo(...v); x.stroke(); }); }
          p.rung = (p.rung || 0) + 1; if (p.rung % 4 === 0 && Math.abs(s1) > 4) this._under(x, () => { x.strokeStyle = C; x.lineWidth = 2.6; x.beginPath(); x.moveTo(...u); x.lineTo(...v); x.stroke(); x.strokeStyle = INK; x.lineWidth = 6.5; x.stroke(); });
        } else if (p.u) { // a fat brush with a light along one side
          const w = 15 * p.w; x.strokeStyle = p.gen % 2 ? B : A; x.lineWidth = w; x.beginPath(); x.moveTo(...p.u); x.lineTo(...u); x.stroke(); x.strokeStyle = C; x.lineWidth = w * 0.18; x.beginPath(); x.moveTo(p.u[0] + nx * w * 0.24, p.u[1] + ny * w * 0.24); x.lineTo(u[0] + nx * w * 0.24, u[1] + ny * w * 0.24); x.stroke(); this._under(x, () => { x.strokeStyle = INK; x.lineWidth = w + 7; x.beginPath(); x.moveTo(...p.u); x.lineTo(...u); x.stroke(); });
        }
        p.u = u; p.v = v;
      }
      if (r() < 0.16) { x.fillStyle = r() < 0.5 ? A : B; const a = r() * T2, d = 12 + r() * 20; x.beginPath(); x.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0.8 + r() * 1.8, 0, T2); x.fill(); }
      if (p.len > 52 - p.gen * 7 + r() * 16) { if (p.gen < 3) { const o = 0.45 + r() * 0.35; born.push({ ...p, a: p.a + o, len: 0, gen: p.gen + 1, w: p.w * 0.84, turn: 0.02 }); p.a -= o; p.len = 0; p.gen++; p.w *= 0.84; p.turn = -0.02; } else { p.done = true; x.fillStyle = this.kind ? C : A; x.beginPath(); x.arc(p.x, p.y, this.kind ? 6 : 4.4, 0, T2); x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); if (this.kind) { x.fillStyle = INK; x.beginPath(); x.arc(p.x + 1.5, p.y - 1, 2.4, 0, T2); x.fill(); } } }
    }
    this.tips.push(...born); if (!live) { this.mode = 'hold'; this.t = 0; }
  }
  _flake(x) { // paint comes off in the order it went on
    const T = this.trail, n = Math.ceil(T.length / 60), r = this.r, from = (this.t - 1) * n; x.globalCompositeOperation = 'destination-out'; for (let k = Math.max(0, from - n * 9); k < from + n; k++) { const p = T[k]; if (!p || r() < 0.55) continue; x.globalAlpha = 0.3 + r() * 0.5; x.beginPath(); x.arc(p[0] + (r() - 0.5) * 26, p[1] + (r() - 0.5) * 26 + 2, 3 + r() * 8, 0, T2); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; if (this.t > 72) { x.clearRect(0, 0, S, S); this.mode = 'rest'; this.t = 0; }
  }
  _cells(x) {
    const L = this.cells, r = this.r, [A, B, C] = this.c, col = [A, B]; x.clearRect(0, 0, S, S);
    if (this.mode === 'grow') { const full = L.length >= 26; for (const c of [...L]) { c.age++; if (c.pop) continue; c.r = Math.min(c.max || 21, c.r + 0.35); if (!c.div && c.age > 13 + (c.x * 7 % 9) && !full && L.length < 26) { const a = c.a + 1.3 + r() * 0.6, m = Math.max(9.5, (c.max || 21) * 0.86), d = { x: c.x + Math.cos(a) * 3, y: c.y + Math.sin(a) * 3, r: c.r * 0.82, age: -2, c: r() < 0.2 ? 1 - c.c : c.c, a, max: m }; c.x -= Math.cos(a) * 3; c.y -= Math.sin(a) * 3; c.r *= 0.82; c.max = m; c.age = 0; c.a = a; c.mate = d; d.mate = c; c.tie = d.tie = 10; L.push(d); } } if (full) { this.hold = (this.hold || 0) + 1; if (this.hold > 40) { this.mode = 'die'; this.hold = 0; } } }
    else { this.hold++; for (const c of L) { if (!c.pop && r() < 0.035 + this.hold * 0.0012) c.pop = 1; if (c.pop) c.pop++; } if (L.every((c) => c.pop > 16)) { x.clearRect(0, 0, S, S); this.mode = 'rest'; this.t = 0; return; } }
    for (let q = 0; q < 3; q++) for (let i = 0; i < L.length; i++) { const a = L[i]; a.x += (128 - a.x) * 0.004; a.y += (128 - a.y) * 0.004; for (let j = i + 1; j < L.length; j++) { const b = L[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, w = (a.r + b.r) * 0.92; if (d < w) { const k = (w - d) / d * 0.16; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } } a.x = Math.max(a.r + 8, Math.min(S - a.r - 8, a.x)); a.y = Math.max(a.r + 8, Math.min(S - a.r - 14, a.y)); }
    const wb = (c) => Math.sin(this.t * 0.9 + c.a * 3) * 0.7, blob = (c, o) => { x.beginPath(); x.ellipse(c.x, c.y, Math.max(1, c.r + o + wb(c)), Math.max(1, c.r + o - wb(c)), c.a, 0, T2); x.fill(); }, on = L.filter((c) => !c.pop);
    x.strokeStyle = x.fillStyle = INK; for (const c of on) { blob(c, 4); if (c.tie > 0 && c.mate && !c.mate.pop) { x.lineWidth = c.r * 1.5 + 8; x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.mate.x, c.mate.y); x.stroke(); } }
    for (const c of on) { x.fillStyle = x.strokeStyle = col[c.c]; blob(c, 0); if (c.tie > 0 && c.mate && !c.mate.pop) { x.lineWidth = c.r * (0.3 + c.tie * 0.11); x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.mate.x, c.mate.y); x.stroke(); c.tie -= 0.5; } }
    for (const c of on) { x.strokeStyle = C; x.lineWidth = 2.4; x.beginPath(); x.arc(c.x, c.y, c.r * 0.72, c.a, c.a + 1.1); x.stroke(); x.fillStyle = C; x.beginPath(); x.arc(c.x, c.y, c.r * 0.36, 0, T2); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; const h = c.r * 0.2, e = Math.cos(c.a), f = Math.sin(c.a); x.beginPath(); x.moveTo(c.x - e * h - f * h, c.y - f * h + e * h); x.quadraticCurveTo(c.x, c.y, c.x + e * h - f * h, c.y + f * h + e * h); x.moveTo(c.x - e * h + f * h, c.y - f * h - e * h); x.quadraticCurveTo(c.x, c.y, c.x + e * h + f * h, c.y + f * h - e * h); x.stroke(); }
    for (const c of L) if (c.pop && c.pop < 17) { const k = 1 - c.pop / 17; x.globalAlpha = k; x.strokeStyle = col[c.c]; x.lineWidth = 3 * k + 0.5; x.setLineDash([4, 5]); x.beginPath(); x.arc(c.x, c.y, c.r + c.pop * 0.35, 0, T2); x.stroke(); x.setLineDash([]); x.beginPath(); x.moveTo(c.x, c.y + c.r * 0.5); x.lineTo(c.x, c.y + c.r * 0.5 + c.pop * 1.6); x.stroke(); x.globalAlpha = 1; }
  }
}
export class Colony {
  constructor() { const c = (this.canvas = document.createElement('canvas')); c.width = S * NX; c.height = S * NY; const x = (this.ctx = c.getContext('2d')); this.list = []; for (let k = 0; k < NX * NY; k++) this.list.push(new Creature(x, (k % NX) * S, Math.floor(k / NX) * S, k)); this.acc = 0; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; }
  update(dt) { this.acc += dt; if (this.acc < 1 / FPS) return false; this.acc = Math.min(this.acc - 1 / FPS, 1 / FPS); for (const c of this.list) c.step(); this.tex.needsUpdate = true; return true; }
  /** one painting into a menu canvas */
  draw(x, k, px, py, w, rot = 0, flip = 1) { x.save(); x.translate(px, py); x.rotate(rot); x.scale(flip, 1); x.drawImage(this.canvas, (k % NX) * S, Math.floor(k / NX) * S, S, S, -w / 2, -w / 2, w, w); x.restore(); }
}
/** small paintings on walls that face a street, low down, never on a front door. One draw for the lot */
export function wallPaint(city, colony, U) {
  const r = mulberry(4242), P = [], N = [], T = [], I = [], gm = city.gm, near = new Map(); let n = 0;
  const put = (x, y, z, nx, nz, w) => { const key = Math.floor(x / 14) * 4096 + Math.floor(z / 14); if (near.has(key) || n >= 3200) return false; near.set(key, 1); const tx = nz, tz = -nx, a = (r() - 0.5) * 0.5, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, k = Math.floor(r() * NX * NY), u0 = (k % NX) / NX, v0 = 1 - (Math.floor(k / NX) + 1) / NY, f = r() < 0.5; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = i * c - j * s, h = i * s + j * c; P.push(x + tx * q + nx * 0.07, y + h, z + tz * q + nz * 0.07); N.push(nx, 0, nz); T.push(u0 + ((f ? -i : i) * 0.5 + 0.5) / NX, v0 + (j * 0.5 + 0.5) / NY); } const b = n * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3); n++; return true; };
  const faces = (b, ch) => { const tx = b.tx, tz = b.tz, hw = b.w / 2, hd = b.d / 2; for (const [nx, nz, half, wide, front] of [[tx, tz, hw, b.d, 0], [-tx, -tz, hw, b.d, 0], [b.nx, b.nz, hd, b.w, 1], [-b.nx, -b.nz, hd, b.w, 0]]) { if (r() > (front ? ch * 0.35 : ch) || wide < 4) continue; const o = (r() - 0.5) * (wide - 4), w = 2.0 + r() * 2.2, x = b.x + nx * half + nz * o, z = b.z + nz * half - nx * o, rd = gm.road(x + nx * 1.6, z + nz * 1.6); if (rd < 0.6 || rd > 11) continue; const y = hillH(x, z); if (Math.abs(y - (b.base || 0)) > 2.2 || b.h < 4 || city.pointBlocked(x + nx * 1.2, z + nz * 1.2, y + 1.2)) continue; put(x, (b.base || 0) + (front ? Math.min(b.h - w * 0.5, 4.9 + r() * 1.2) : w * 0.5 + 0.35 + r() * 0.9), z, nx, nz, w); } };
  for (const b of city.quarters.hs) if ((b.base || 0) < 60) faces(b, 0.75);
  for (const b of city.instances) if (b.h > 4 && b.base < 25) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; faces({ x, z, nx: 0, nz: 1, tx: 1, tz: 0, w: b.x1 - b.x0, d: b.z1 - b.z0, h: b.h, base: b.base }, 0.5); }
  for (const p of city.quarters.pillarAt || []) for (const s of [-1, 1]) if (r() < 0.6) put(p.x + p.nx * p.r * s, 1.7, p.z + p.nz * p.r * s, p.nx * s, p.nz * s, 1.6);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'NightlineGrow', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...U, tGrow: { value: colony.tex } },
    vertexShader: 'varying vec2 vU; varying vec3 vW, vN; void main(){ vU = uv; vN = normal; vW = position; gl_Position = distance(position.xz, cameraPosition.xz) > 170.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tGrow; varying vec2 vU; varying vec3 vW, vN; uniform vec3 uFogColor, uSky; uniform float uFogDensity; ${COMMON} ${LIT}
      void main(){ vec4 c = texture2D(tGrow, vU); float d = distance(cameraPosition, vW); float a = c.a * 0.92 * smoothstep(165.0, 120.0, d); if (a < 0.02) discard; vec3 l = uSky * 1.5 + 0.05 + lampAt(vW.xz + vN.xz * 1.5) * 0.5; gl_FragColor = vec4(applyFog(c.rgb / max(c.a, 0.001) * min(l, vec3(1.1)), d, uFogColor, uFogDensity), a); }` }));
  m.frustumCulled = false; m.renderOrder = 7; m.userData.n = n; m.userData.at = P; return m;
}
