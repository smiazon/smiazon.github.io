// DEAD SHIFT — the faces of the dead: scraps of painted paper stuck on a clay head. Two eyes that never match, a brow, a mouth.
// Each face is painted eight times over (looking left, looking right, a blink, cross, a bite, hurt, gone, a howl) and the frames
// are swapped like a flip book. All the faces on the map are one sheet and one draw.
import * as THREE from 'three';
import { hand } from './pictures.js';

const COLS = 10, ROWS = 8, S = 160, KEY = '#ff00ff'; // the painted iris is this colour on the sheet: it takes the light of the map when it is drawn
export const LEFT = 0, RIGHT = 1, BLINK = 2, CROSS = 3, BITE = 4, HURT = 5, GONE = 6, HOWL = 7;
/** who is who. eye: [size of the round one, size of the long one], brow, mouth, extra. The last four belong to the special ones */
const WHO = [
  { eye: [21, 24], gap: 31, brow: 'heavy', mouth: 1.0, paper: '#efe3c4' }, { eye: [25, 19], gap: 30, brow: 'thin', mouth: 0.8, paper: '#e6dcc8', cheek: '#c8604a' }, { eye: [17, 25], gap: 32, brow: 'one', mouth: 1.2, paper: '#efe3c4', tash: '#3a2a20' },
  { eye: [23, 23], gap: 33, brow: 'worry', mouth: 0.7, paper: '#f2e8d2', tear: '#4a7a90' }, { eye: [19, 21], gap: 28, brow: 'heavy', mouth: 1.3, paper: '#dcd8bc', cheek: '#7a8a50' }, { eye: [26, 20], gap: 32, brow: 'none', mouth: 0.95, paper: '#efe3c4', lash: true },
  { eye: [18, 22], gap: 27, brow: 'heavy', mouth: 0, paper: '#e8d8b0' }, { eye: [20, 26], gap: 32, brow: 'heavy', mouth: 1.4, paper: '#f0c880' }, { eye: [24, 24], gap: 31, brow: 'none', mouth: 0, paper: '#dce8b8' }, { eye: [24, 27], gap: 32, brow: 'worry', mouth: 1.25, paper: '#f6f0ee', lash: true, lips: '#b83a48' },
];
export const FACE = { bruiser: 6, stoker: 7, chemist: 8, soprano: 9 };

let sheet = null;
function paint() {
  if (sheet) return sheet; let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, c = document.createElement('canvas'); c.width = COLS * S; c.height = ROWS * S; const x = c.getContext('2d'), H = hand(x, r), INK = H.INK;
  /** a scrap of paper under a thing, torn a little bigger than it needs to be */
  const scrap = (a, b, w, h, col) => { const P = []; for (let i = 0; i < 9; i++) { const q = i / 9 * 6.2832; P.push([a + Math.cos(q) * w * (0.94 + r() * 0.2), b + Math.sin(q) * h * (0.94 + r() * 0.2)]); } H.poly(P, col, 1.6, 'rgba(40,26,18,.75)', 1.4); };
  WHO.forEach((W, i) => { for (let f = 0; f < ROWS; f++) {
    x.save(); x.beginPath(); x.rect(i * S, f * S, S, S); x.clip(); x.translate(i * S, f * S); const cx = 80, ey = 62, my = 122, shut = f === BLINK || f === HURT, look = { [LEFT]: [-0.9, 0.1], [RIGHT]: [0.9, 0.15], [CROSS]: [0, 0.1], [BITE]: [0, -0.1], [GONE]: [0.2, -1.1], [HOWL]: [0, -0.7] }[f] || [0, 0], flip = i % 2 ? 1 : -1;
    for (const k of [-1, 1]) { const round = k === flip, z = W.eye[round ? 0 : 1], a = cx + k * W.gap, b = ey + (round ? 0 : 3) + H.j(2), X = round ? z * 0.95 : z * 1.2, Y = round ? z * 1.05 : z * 0.68; scrap(a, b, X * 1.2, Y * 1.26, W.paper);
      if (shut || (f === GONE && round)) { const up = f === HURT ? 0.4 : -0.1; H.line([[a - X * 0.9, b + (f === HURT ? -Y * 0.4 : 0)], [a, b + Y * (0.34 - up)], [a + X * 0.9, b + (f === HURT ? -Y * 0.3 : 0)]], INK, 5, 1.5); if (f === HURT) H.line([[a - X * 0.8, b + Y * 0.5], [a, b + Y * 0.1], [a + X * 0.8, b + Y * 0.45]], INK, 3.4, 1.5); if (f === GONE) { H.line([[a - X * 0.6, b - Y * 0.6], [a + X * 0.6, b + Y * 0.6]], INK, 4).line([[a + X * 0.6, b - Y * 0.6], [a - X * 0.6, b + Y * 0.6]], INK, 4); } }
      else { const big = f === BITE || f === HOWL ? 1.1 : 1, q = Math.min(X, Y) * big, u = a + look[0] * X * 0.36, v = b + look[1] * Y * 0.3; H.poly([[a - X, b + Y * 0.1], [a - X * 0.5, b - Y * big], [a + X * 0.48, b - Y * 0.92 * big], [a + X * 1.02, b], [a + X * 0.45, b + Y * 0.94], [a - X * 0.5, b + Y * 0.88]], '#fbf4e0', 3, INK, 1.8); H.round(u, v, q * 0.62, q * 0.64, KEY, 0, INK, 1); H.blob([[u - q * 0.14, v - q * 0.5], [u + q * 0.2, v - q * 0.2], [u + q * 0.14, v + q * 0.48], [u - q * 0.22, v + q * 0.3]], INK, 0, INK, 1); x.fillStyle = '#fffaf0'; x.fillRect(u - q * 0.36, v - q * 0.36, q * 0.22, q * 0.2);
        if (f === CROSS || (f < 2 && !round)) H.line([[a - X * 1.1, b - Y * (k > 0 && f === CROSS ? 0.9 : 0.35)], [a, b - Y * 0.5], [a + X * 1.1, b - Y * (k < 0 && f === CROSS ? 0.9 : 0.3)]], INK, 6, 1.4); }
      if (W.lash) for (let n = 0; n < 4; n++) H.line([[a - X * 0.7 + n * X * 0.46, b - Y * 0.86], [a - X * 0.95 + n * X * 0.62, b - Y * 1.36]], INK, 2.6, 1); if (W.tear && round) for (let n = 0; n < 2; n++) H.blob([[a + H.j(3), b + Y + 5 + n * 14], [a + 5, b + Y + 14 + n * 14], [a, b + Y + 18 + n * 14], [a - 5, b + Y + 14 + n * 14]], W.tear, 1.4);
      const by = b - Y - (f === BITE || f === HOWL ? 13 : 7), cross = f === CROSS || f === BITE ? 9 : f === HURT ? -7 : 0; if (W.brow !== 'none' && !(W.brow === 'one' && round)) { const lean = (W.brow === 'worry' ? -7 : 2) + cross, h = W.brow === 'heavy' ? 7 : W.brow === 'one' ? 9 : 4; H.poly([[a - X * 1.05, by + (k < 0 ? 0 : lean) - h * 0.4], [a + X * 1.05, by + (k < 0 ? lean : 0) - h * 0.5], [a + X, by + (k < 0 ? lean : 0) + h * 0.6], [a - X, by + (k < 0 ? 0 : lean) + h * 0.7]], W.tash || '#33241c', 1.6, INK, 1.6); }
      if (W.cheek) { x.globalAlpha = 0.7; H.round(cx + k * 46, 98, 9, 8, W.cheek, 0, INK, 2); x.globalAlpha = 1; } }
    if (W.mouth) { const m = 21 * W.mouth, open = { [CROSS]: 0.45, [BITE]: 1.1, [HURT]: 0.4, [GONE]: 0.3, [HOWL]: 1.25 }[f] || 0, w = f === HOWL ? m * 0.72 : f === HURT ? m * 0.45 : m, a = cx + flip * 3; scrap(a, my, w * 1.24, 11 + open * 17, W.lips ? '#e8a8a4' : W.paper);
      if (open) { const t = my - open * 13, l = my + open * 14; H.poly([[a - w, my - 2], [a - w * 0.4, t], [a + w * 0.9, t + 3], [a + w * 0.8, l - 4], [a - w * 0.5, l]], '#3a0e14', 3, W.lips || INK, 1.8); if (f !== HURT) for (let n = 0; n < 5; n++) { const u = a - w * 0.72 + n * w * 0.35; H.poly([[u - w * 0.13, t + 2], [u + w * 0.13, t + 2 + H.j(2)], [u + H.j(3), t + 7 + open * 6]], '#f4e8c0', 1.2, INK, 1); if (n % 2) H.poly([[u - w * 0.12, l - 3], [u + w * 0.12, l - 3], [u, l - 7 - open * 4]], '#f4e8c0', 1.2, INK, 1); } if (f === GONE) H.blob([[a, my + 1], [a + 8, my + 4], [a + 7, my + 17], [a - 2, my + 15]], '#b8505a', 1.8); }
      else { H.line([[a - w, my + (i % 3 ? 3 : -4)], [a - w * 0.2, my + 2], [a + w, my + (i % 2 ? -5 : 4)]], W.lips || INK, 5, 1.6); for (let n = 0; n < 4; n++) H.line([[a - w * 0.6 + n * w * 0.4, my - 4], [a - w * 0.62 + n * w * 0.4, my + 6]], INK, 2, 1.2); }
      if (W.tash) H.blob([[a, my - 15 - open * 9], [a - 24, my - 11 - open * 8], [a - 30, my - 2 - open * 8], [a - 8, my - 6 - open * 9], [a + 10, my - 6 - open * 9], [a + 30, my - 3 - open * 8], [a + 23, my - 12 - open * 8]], W.tash, 1.8); }
    x.restore(); } });
  sheet = new THREE.CanvasTexture(c); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8; return sheet;
}

const _m = new THREE.Matrix4(), _o = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Faces {
  constructor(scene, n = 48) {
    const map = paint(), g = new THREE.PlaneGeometry(0.31, 0.31, 6, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, -x * x * 2.6 - Math.max(0, y - 0.03) ** 2 * 2.2); } g.computeVertexNormals(); // bent round the head like a label on a jar
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('aCell', this.cell); g.setAttribute('aTint', this.tint);
    const m = new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, alphaTest: 0.35, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell; attribute vec3 aTint; varying vec3 vTint;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (vMapUv * 0.985 + 0.0075 + aCell) * vec2(${(1 / COLS).toFixed(6)}, ${(1 / ROWS).toFixed(6)}); vEmissiveMapUv = vMapUv; vTint = aTint;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <opaque_fragment>', 'float iris = smoothstep(0.15, 0.6, min(diffuseColor.r, diffuseColor.b) - diffuseColor.g); outgoingLight = mix(outgoingLight, vTint * 1.35, iris);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'faces1';
    this.n = n; this.m = new THREE.InstancedMesh(g, m, n); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m);
  }
  /** which painting to hold up now */
  static frame(z, t, d) { if (z.dead) return GONE; if (z.flinch > 0.3) return HURT; if (z.state === 'attack') return BITE; if (z.state === 'rise' || z.state === 'climb') return HOWL; const k = t + z.id * 1.37; if (z.state === 'tear') return Math.floor(k * 3) % 2 ? CROSS : BITE; if (d < 4.5) return Math.floor(k * 3.2) % 3 ? CROSS : HOWL; if (k % 3.7 < 0.16) return BLINK; return Math.floor(k * 0.8) % 5 === 4 ? HOWL : Math.floor(k * 0.55) % 2 ? LEFT : RIGHT; }
  update(list, t, cam) {
    let k = 0; const C = this.cell.array, I = this.tint.array; for (const z of list) { const p = z.parts; if (k >= this.n || z.kind === 'boss' || z.headless || !p.root.visible || !p.head.visible) continue;
      const d = Math.hypot(z.x - cam.x, z.z - cam.z), who = FACE[z.kind] ?? (z.face ??= (z.id * 7) % 6), f = Faces.frame(z, t, d), far = 1 + Math.min(0.55, Math.max(0, d - 6) * 0.03); // a little bigger from across the room, so you can still count them
      p.head.updateWorldMatrix(true, false); _o.compose(_p.set(0, -0.022, 0.168 + (p.set.eyeZ - 0.152)), _q.setFromEuler(_e.set(0, 0, Math.sin(Math.floor(t * 6) * 2.1 + z.id) * 0.035)), _s.setScalar(far)); this.m.setMatrixAt(k, _m.multiplyMatrices(p.head.matrixWorld, _o));
      C[k * 2] = who; C[k * 2 + 1] = ROWS - 1 - f; const c = p.eyes[0]?.material.color; I[k * 3] = c?.r ?? 1; I[k * 3 + 1] = c?.g ?? 0.7; I[k * 3 + 2] = c?.b ?? 0.3; k++; }
    this.m.count = k; this.m.instanceMatrix.needsUpdate = this.cell.needsUpdate = this.tint.needsUpdate = true;
  }
}
