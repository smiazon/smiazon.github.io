// Catacombs: under the town, everyone is a skeleton (bones.js). The same half twice, turned about the middle:
// a chapel at each end, a long nave down each side with a loft, a round well in the middle with a gallery, and narrow tunnels that join all of it.
import * as THREE from 'three';
import { kit } from './arenas.js';
import { band, cyl, pane } from './places.js';
import { KIND } from './surf.js';
import { skullGeometry } from './bones.js';
import { fig } from './comic.js';

const TAU = Math.PI * 2, C = (c) => new THREE.Color(c), LEAF = KIND.leaf, H = 24, TOP = 6.4, F = 3.2, LOW = 3;
// ---- what was dug out: [x0, x1, z0, z1, ceiling]. Everything else is rock
const HALF = [
  [15, 22, -20, 20, TOP, 'nave'], [-9, 9, -23, -15, 5, 'chapel'], [9, 15, -20, -17.4, LOW, 'tunnel'], [-15, -9, -20, -17.4, LOW, 'tunnel'], [-1.3, 1.3, -15, -7, LOW, 'tunnel'],
  [1.3, 15, -12.4, -9.8, LOW, 'tunnel'], [-15, -1.3, -12.4, -9.8, LOW, 'tunnel'], [7, 15, -4.6, -2, LOW, 'tunnel'], [9, 11.6, -9.8, -4.6, LOW, 'tunnel'], [9, 13.4, -17.4, -12.4, LOW + 0.4, 'room'], [-13.4, -9, -17.4, -12.4, LOW + 0.4, 'room'],
];
const turn = ([a, b, c, d, ...e]) => [-b, -a, -d, -c, ...e], DUG = [[-7, 7, -7, 7, 9, 'well'], ...HALF, ...HALF.map(turn)], HIGH = [[7, 15, 2, 4.6], [-15, -7, -4.6, -2]]; // the two tunnels upstairs
const xs = [...new Set([-H, H, ...DUG.flatMap((r) => [r[0], r[1]]), ...HIGH.flatMap((r) => [r[0], r[1]])])].sort((a, b) => a - b), zs = [...new Set([-H, H, ...DUG.flatMap((r) => [r[2], r[3]]), ...HIGH.flatMap((r) => [r[2], r[3]])])].sort((a, b) => a - b);
const inn = (L, x, z) => L.find((r) => x > r[0] && x < r[1] && z > r[2] && z < r[3]), mid = (l, i) => (l[i] + l[i + 1]) / 2;
const cell = xs.slice(1).map((_, i) => zs.slice(1).map((__, j) => { const x = mid(xs, i), z = mid(zs, j), d = inn(DUG, x, z); return d ? d : inn(HIGH, x, z) ? 'high' : null; }));

function build() {
  const k = kit(H, [0, 20, 0]), { box, span, ramp, slab, post, part } = k, S = 'stone', W = 'ply';
  // rock, in as few pieces as it goes. The tops step up and down where nobody sees, so no bot thinks it is a floor
  const used = cell.map((c) => c.map(() => false)); let n = 0;
  for (let i = 0; i < cell.length; i++) for (let j = 0; j < cell[i].length; j++) { if (cell[i][j] || used[i][j]) continue; let b = j; while (b + 1 < cell[i].length && !cell[i][b + 1] && !used[i][b + 1]) b++; let a = i; const row = (q) => { for (let t = j; t <= b; t++) if (cell[q][t] || used[q][t]) return false; return true; }; while (a + 1 < cell.length && row(a + 1)) a++; for (let q = i; q <= a; q++) for (let t = j; t <= b; t++) used[q][t] = true; span(xs[i], xs[a + 1], zs[j], zs[b + 1], 0, TOP + 0.4 + (n++ % 3) * 1.8, S, 1, 2); }
  DUG.forEach(([a, b, c, d, h, what], i) => { if (what === 'well') return; span(a, b, c, d, h, what === 'nave' ? h + 0.3 : TOP + 0.6 + (i % 3) * 1.7, S, what === 'nave' || what === 'chapel' ? 0 : 1, 2); });
  for (const [a, b, c, d] of HIGH) { span(a, b, c, d, 0, F, S, 0, 2); span(a, b, c, d, F + 2.7, TOP + 2.2, S, 1, 2); }
  for (const [a, b, c, d] of [[-7.4, 7.4, -7.4, -7], [-7.4, 7.4, 7, 7.4], [-7.4, -7, -7, 7], [7, 7.4, -7, 7]]) span(a, b, c, d, TOP, 9, S, 1, 2); slab(-7.4, 7.4, -7.4, 7.4, 9.3, S, 1, [-2, 2, -2, 2]); span(-2, 2, -2, 2, 9.02, 9.1, 'metal', 3, 1);
  for (const q of [1, -1]) {
    const b = (x, z, w, d, h, y = 0, kind = S, c = 0, f = 0) => box(x * q, z * q, w, d, h, y, kind, c, f), u = (x, z, w, d, h, dir, y, kind, c, t) => ramp(x * q, z * q, w, d, h, q > 0 ? dir : (dir + 2) % 4, y, kind, c, t), fl = (x0, x1, z0, z1, y) => (q > 0 ? slab(x0, x1, z0, z1, y, W, 4, null, 0.26) : slab(-x1, -x0, -z1, -z0, y, W, 4, null, 0.26));
    // the well: a gallery all round, a stair up each side
    fl(4.8, 7, -7, 7, F); fl(-4.8, 4.8, -7, -4.8, F); fl(3, 4.8, -4.8, -3.2, F); u(3.9, 0, 1.8, 6.4, F, 3, 0, W, 4, 0.25);
    b(4.86, 1.4, 0.12, 6.6, 0.95, F, 'board', 4); b(-0.95, -4.86, 7.7, 0.12, 0.95, F, 'board', 4); for (const [x, z] of [[4.9, 4.9], [4.9, -4.9]]) b(x, z, 0.34, 0.34, F - 0.26, 0, W, 4);
    // the nave: a loft along the far wall, a bridge to it, pillars, stone boxes nobody opens
    fl(19.6, 22, -11, 11, F); u(20.8, -14.2, 2.4, 6.4, F, 1, 0, W, 4, 0.25); u(20.8, 14.2, 2.4, 6.4, F, 3, 0, W, 4, 0.25); fl(15, 19.6, 2, 4.6, F); for (const z of [-7, -1.2, 7.9]) b(19.66, z, 0.12, z < -2 ? 5.4 : 4.6, 0.95, F, 'board', 4); for (const z of [2.06, 4.54]) b(17.3, z, 4.5, 0.12, 0.95, F, 'board', 4);
    for (const z of [-9, -3, 9]) b(18.9, z, 1, 1, TOP, 0, S, 0); b(16.4, -14.6, 1.1, 2.3, 1, 0, S, 2); b(17.4, -6, 2.3, 1.1, 1, 0, S, 2); b(16, 0.2, 1.1, 2.3, 1, 0, S, 2); b(17.6, 8.6, 1.1, 2.3, 1, 0, S, 2); b(16.6, 14.4, 2.3, 1.1, 1, 0, S, 2); b(21, -1, 1.2, 1.2, 1.2, 0, W, 4); b(20.9, 6.5, 1.2, 1.8, 1.1, 0, W, 4);
    // the chapel: a stone screen before the way in, benches, the table at the end
    b(0, -17.4, 3.4, 0.5, 2.3, 0, S, 0); b(0, -22, 3, 0.9, 1, 0, S, 2); for (const x of [-5.4, 5.4]) { b(x, -19.2, 3.2, 0.6, 0.6, 0, W, 4); b(x, -21.2, 3.2, 0.6, 0.6, 0, W, 4); b(x * 1.35, -16.2, 0.9, 0.9, 5, 0, S, 0); }
    // the small rooms: one box in the middle, and you can go round it
    b(11.2, -15, 1, 2, 1, 0, S, 2); b(-11.2, -15, 1, 2, 1, 0, S, 2);
    const N = q > 0 ? 'North' : 'South', E = q > 0 ? 'East' : 'West'; post(`${E} loft`, 20.8 * q, F, -6 * q); post(`${E} loft, far end`, 20.8 * q, F, 9 * q); post(`${E} bridge`, 16.4 * q, F, 3.3 * q); post(`${N} gallery`, 0, F, -5.9 * q); post(`${E} gallery`, 5.9 * q, F, 1 * q); post(`${N} chapel`, 4 * q, 0, -16.4 * q); post(`${E} nave end`, 17 * q, 0, -18.6 * q);
    part(`${E} nave, middle`, 16.6 * q, 0, 3 * q); part('Small room', 12.6 * q, 0, -16.4 * q); part('Other small room', -12.6 * q, 0, -13.2 * q); part('Cross tunnel', 6 * q, 0, -11.1 * q); part('Side tunnel', 13 * q, 0, -3.3 * q); part('Link', 10.3 * q, 0, -7 * q); part('Upstairs tunnel', 11 * q, F, 3.3 * q); part('Middle', 0, 0, -3.4 * q); part('Behind the table', 7.6 * q, 0, -22 * q);
  }
  box(0, 0, 2.2, 2.2, 9, 0, S, 0, 1); // the pillar of skulls, drawn below
  const side = (s) => [[-7, -20.2], [-2.6, -20], [2.6, -20], [7, -20.2], [-3.4, -22], [3.4, -22]].map(([x, z]) => [x * s, 0, z * s]);
  return k.done({ bones: true, spawns: [side(1), side(-1)] });
}

// ---- a wall of old bones, painted once: long bones end on, and a row of skulls. Dark on purpose, so nobody alive (or not) is lost in front of it
function ossuary() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#160c12'; x.fillRect(0, 0, 1024, 512); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const knob = (a, b, q) => { const v = 0.75 + r() * 0.4; x.fillStyle = `rgb(${96 * v | 0},${66 * v | 0},${54 * v | 0})`; for (const d of [-0.42, 0.42]) { x.beginPath(); x.ellipse(a + d * q, b, q * 0.55, q * 0.62, 0, 0, TAU); x.fill(); } x.fillStyle = `rgba(190,140,104,${0.2 + r() * 0.2})`; for (const d of [-0.5, 0.34]) { x.beginPath(); x.ellipse(a + d * q, b - q * 0.18, q * 0.24, q * 0.26, 0, 0, TAU); x.fill(); } };
  const skull = (a, b, q) => { const v = 0.85 + r() * 0.3; x.fillStyle = `rgb(${186 * v | 0},${138 * v | 0},${104 * v | 0})`; x.beginPath(); x.ellipse(a, b, q, q * 0.95, 0, 0, TAU); x.fill(); x.fillRect(a - q * 0.5, b + q * 0.5, q, q * 0.72); x.fillStyle = 'rgba(255,226,176,.55)'; x.beginPath(); x.ellipse(a - q * 0.2, b - q * 0.45, q * 0.5, q * 0.28, -0.3, 0, TAU); x.fill(); x.fillStyle = '#12090f'; for (const d of [-0.4, 0.4]) { x.beginPath(); x.ellipse(a + d * q, b + q * 0.12, q * 0.27, q * 0.3, d * 0.4, 0, TAU); x.fill(); } x.beginPath(); x.moveTo(a, b + q * 0.4); x.lineTo(a - q * 0.12, b + q * 0.62); x.lineTo(a + q * 0.12, b + q * 0.62); x.fill(); for (let i = -2; i <= 2; i++) x.fillRect(a + i * q * 0.18 - 1, b + q * 0.86, 2, q * 0.34); };
  for (let j = 0; j < 14; j++) { if (j === 5 || j === 6 || j === 12 || j === 13) continue; for (let i = 0; i < 27; i++) knob((i + (j % 2) * 0.5) * 38 + 6, j * 36.6 + 18, 15 + r() * 2); } for (const y of [212, 468]) for (let i = 0; i < 16; i++) skull(i * 64 + 32, y, 29);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function walls() { // every face where rock meets air: [x0, z0, x1, z1, nx, nz, room]
  const out = [], at = (i, j) => (cell[i] && cell[i][j]) || null, isRock = (v) => !v || v === 'high';
  for (let i = 0; i < cell.length; i++) for (let j = 0; j < cell[0].length; j++) { const me = at(i, j); if (isRock(me)) continue; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!isRock(at(i + di, j + dj))) continue; const x = di > 0 ? xs[i + 1] : xs[i], z = dj > 0 ? zs[j + 1] : zs[j]; out.push(di ? [x, zs[j], x, zs[j + 1], -di, 0, me[5]] : [xs[i], z, xs[i + 1], z, 0, -dj, me[5]]); } }
  return out;
}

const dress = {
  far() {},
  near(o) {
    const B = o.near, g0 = o.group, box = (x, y, z, w, h, d, a, b = a, kind = LEAF, ry = 0) => B.box(x, y, z, w, h, d, C(a), C(b), kind, (x * 0.37 + z * 0.61) % 5 + 5, ry), skulls = [], sk = (x, y, z, ry, s = 1) => skulls.push([x, y, z, ry, s]), flames = [];
    const candle = (x, y, z, h = 0.2) => { cyl(o, B, x, y + h / 2, z, 0.035, 0.04, h, '#f4e2ba', '#c9a878', 7); flames.push([x, y + h + 0.07, z]); };
    // the walls of bones: the long walls, the chapels and the well. The tunnels stay plain, with one skull on a shelf now and then
    const pos = [], nor = [], uv = [], id = [], quad = (x0, z0, x1, z1, nx, nz, y0, y1) => { const n = pos.length / 3, e = 0.03, l = Math.hypot(x1 - x0, z1 - z0), u0 = (nx ? z0 : x0) / 3.4; for (const [a, y] of [[0, y0], [1, y0], [1, y1], [0, y1]]) { pos.push(x0 + (x1 - x0) * a + nx * e, y, z0 + (z1 - z0) * a + nz * e); nor.push(nx, 0, nz); uv.push(u0 + a * l / 3.4, y / 1.7); } const f = nx > 0 || nz < 0; id.push(...(f ? [n, n + 2, n + 1, n, n + 3, n + 2] : [n, n + 1, n + 2, n, n + 2, n + 3])); };
    let sh = 0; for (const [x0, z0, x1, z1, nx, nz, w] of walls()) { const l = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, up = HIGH.some((h) => (nx ? mz > h[2] && mz < h[3] : false) && Math.abs(mx) < 15.1); if (w === 'nave' && !up) { quad(x0, z0, x1, z1, nx, nz, 0, 3.4); box(mx + nx * 0.08, 3.46, mz + nz * 0.08, nx ? 0.3 : l, 0.14, nz ? 0.3 : l, '#c89878', '#906858', KIND.stone); } else if (w === 'chapel') { quad(x0, z0, x1, z1, nx, nz, 0, 2.55); box(mx + nx * 0.08, 2.62, mz + nz * 0.08, nx ? 0.3 : l, 0.14, nz ? 0.3 : l, '#c89878', '#906858', KIND.stone); } else if (w === 'well' && !up) { quad(x0, z0, x1, z1, nx, nz, F, F + 2.55); }
      else if (w === 'tunnel' && l > 2.4) { const t = 0.5, X = x0 + (x1 - x0) * t, Z = z0 + (z1 - z0) * t; box(X + nx * 0.1, 2.12, Z + nz * 0.1, nx ? 0.24 : 0.7, 0.07, nz ? 0.24 : 0.7, '#c89878', '#906858', KIND.stone); if (sh++ % 2) sk(X + nx * 0.12, 2.26, Z + nz * 0.12, Math.atan2(-nx, -nz) , 1.15); else for (const d of [-0.18, 0.02, 0.2]) candle(X + nx * 0.12 + (nz ? d : 0), 2.155, Z + nz * 0.12 + (nx ? d : 0), 0.14 + Math.abs(d) * 0.5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: ossuary(), roughness: 0.95, side: THREE.DoubleSide })); m.receiveShadow = true; g0.add(m);
    // ribs of stone over the naves, the tunnels and the chapels
    const arch = (x, y, z, R, t, alongX, a = '#d0a080', b = '#9a7060') => { const q = new THREE.TorusGeometry(R, t, 5, 16, Math.PI); if (alongX) q.rotateY(Math.PI / 2); B.geo(q, o.place(x, y, z), [1, 1, 1], C(a), C(b), KIND.stone, 1.3); q.dispose(); };
    for (const s of [1, -1]) { for (const z of [-15, -9, -3, 9, 15]) arch(18.5 * s, 2.9, z * s, 3.46, 0.2, false); for (const x of [-6.1, 0, 6.1]) arch(x, 3, -19 * s, 3.95, 0.2, true); for (const x of [4.4, 7.6, 13.6]) { arch(x * s, 1.78, -11.1 * s, 1.24, 0.1, true); arch(-x * s, 1.78, -11.1 * s, 1.24, 0.1, true); } for (const z of [-13.7, -8.4]) arch(0, 1.78, z * s, 1.24, 0.1, false); for (const x of [8.2, 13.2]) arch(x * s, 1.78, -3.3 * s, 1.24, 0.1, true); for (const x of [10, 14]) for (const t of [1, -1]) arch(x * s * t, 1.78, -18.7 * s, 1.24, 0.1, true); }
    // the pillar: ring on ring of skulls, all looking out, with a ledge every few rows
    for (let j = 0; j < 24; j++) { const y = 0.3 + j * 0.265, n = 15; if (y > 6.2) break; if (j % 6 === 5) { cyl(o, B, 0, y, 0, 1.22, 1.22, 0.12, '#d0a080', '#9a7060', 24, KIND.stone); continue; } for (let i = 0; i < n; i++) { const a = (i + (j % 2) / 2) / n * TAU; sk(Math.sin(a) * 1.0, y, Math.cos(a) * 1.0, a + Math.PI, 1.42); } } cyl(o, B, 0, 4.5, 0, 0.92, 0.92, 9, '#4a2f36', '#2c1a24', 20, KIND.stone); cyl(o, B, 0, 0.09, 0, 1.36, 1.46, 0.18, '#d0a080', '#9a7060', 24, KIND.stone); cyl(o, B, 0, 7.4, 0, 1.5, 1.05, 1.9, '#d0a080', '#9a7060', 20, KIND.stone);
    // the light that comes down the well, and the bars over it
    for (let i = -3; i <= 3; i++) { box(i * 0.55, 9.06, 0, 0.07, 0.07, 4, '#2a2230'); box(0, 9.06, i * 0.55, 4, 0.07, 0.07, '#2a2230'); }
    { const q = new THREE.CylinderGeometry(2, 3.4, 9, 24, 1, true).translate(0, 4.5, 0), beam = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float h; varying vec3 n, v; void main(){ h = position.y / 9.; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); v = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float h; varying vec3 n, v; void main(){ float f = pow(abs(dot(normalize(n), normalize(v))), 1.6); gl_FragColor = vec4(vec3(.45, .72, .8) * f * smoothstep(0., 1., h) * .3, 1.); }' })); beam.renderOrder = 4; g0.add(beam); }
    for (const s of [1, -1]) {
      // a crown of bones and candles over each chapel, turning a little
      const ring = new THREE.Group(), rm = new THREE.MeshStandardMaterial({ color: '#d9c69c', roughness: 0.9 }), t = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 6, 26).rotateX(Math.PI / 2), rm); ring.add(t); const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 5).translate(0, 0.75, 0), rm); ring.add(rope); const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 7, 6).scale(0.7, 1.5, 0.7), new THREE.MeshBasicMaterial({ color: C('#ffc860').multiplyScalar(3) }), 8), M = new THREE.Matrix4(), st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 7), rm, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; st.setMatrixAt(i, M.makeTranslation(Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.95)); fl.setMatrixAt(i, M.makeTranslation(Math.cos(a) * 0.95, 0.29, Math.sin(a) * 0.95)); } ring.add(st, fl); ring.position.set(0, 3.5, -19.6 * s); g0.add(ring); o.anim.push((T) => { ring.rotation.set(Math.sin(T * 0.7) * 0.05, T * 0.05, Math.cos(T * 0.55) * 0.05); });
      o.lampAt(0, 3.3, -19.4 * s, '#ffb45a', 40, 15); o.lampAt(17 * s, 2.7, -9 * s, '#ff9a48', 34, 14); o.lampAt(17 * s, 2.7, 9 * s, '#ff9a48', 34, 14);
      // the table: books, candles, three skulls that were somebody
      for (const [x, h] of [[-1.3, 0.34], [-1.05, 0.2], [1.1, 0.26], [1.34, 0.4]]) candle(x * s, 1, -22 * s, h); sk(0, 1.13, -21.95 * s, s > 0 ? Math.PI : 0, 1.15); sk(-0.42 * s, 1.1, -22.05 * s, (s > 0 ? Math.PI : 0) + 0.4); sk(0.42 * s, 1.1, -22.05 * s, (s > 0 ? Math.PI : 0) - 0.4);
      for (const x of [-7.29, 7.29]) for (const h of [0.6, 2.4, 4.4]) box(x, h, -16.2 * s, 1.08, 0.12, 1.08, '#d0a080', '#9a7060', KIND.stone);
      for (const z of [-9, -3, 9]) { for (const h of [0.2, 3, 6.2]) box(18.9 * s, h, z * s, 1.2, 0.2, 1.2, '#d0a080', '#9a7060', KIND.stone); for (const d of [-1, 1]) { box((18.9 - 0.62) * s, 2.02, z * s, 0.22, 0.06, 0.6, '#c89878'); void d; } for (const d of [-0.16, 0.12]) candle((18.9 - 0.64) * s, 2.05, (z + d) * s, 0.16 + d * 0.3); }
      for (const [x, z, w, d] of [[16.4, -14.6, 1.1, 2.3], [17.4, -6, 2.3, 1.1], [16, 0.2, 1.1, 2.3], [17.6, 8.6, 1.1, 2.3], [16.6, 14.4, 2.3, 1.1], [11.2, -15, 1, 2], [-11.2, -15, 1, 2]]) { box(x * s, 1.03, z * s, w + 0.16, 0.12, d + 0.16, '#f0cca0', '#c89878', KIND.stone); box(x * s, 1.1, z * s, w * 0.6, 0.06, d * 0.7, '#d0a080', '#9a7060', KIND.stone); sk(x * s, 1.22, (z + (d > w ? 0.6 : 0)) * s, Math.atan2(-x * s, -z * s) + 0.6); }
      for (const z of [-10, -5, 0, 6.4, 10.4]) sk(19.68 * s, F + 1.03, z * s, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.95); for (const x of [-4.2, -1.5, 1.4]) sk(x * s, F + 1.03, -4.87 * s, s > 0 ? Math.PI : 0, 0.95);
      const f = s > 0 ? 0 : Math.PI; o.word('LAST ONE OUT, MIND THE CANDLES', 6.4, 0, 4.1, -22.9 * s, f, '#ffdca0'); o.word('QUIET PLEASE', 2.8, 0, 1.9, -17.66 * s, f + Math.PI, '#2a1620'); o.word(s > 0 ? 'EAST' : 'WEST', 1.6, 21.94 * s, 4.6, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, '#ffdca0');
    }
    o.lampAt(0, 5.6, 2.4, '#9ad8e6', 40, 15);
    // every loose skull is one draw
    const im = new THREE.InstancedMesh(skullGeometry(), fig(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })), skulls.length), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.3), v = new THREE.Vector3(), e = new THREE.Vector3(), M = new THREE.Matrix4(); skulls.forEach(([x, y, z, ry, s], i) => im.setMatrixAt(i, M.compose(v.set(x, y, z), q.setFromAxisAngle(Y, ry).multiply(tip), e.setScalar(s)))); im.receiveShadow = true; g0.add(im);
    // and every flame, each with its own temper
    const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 7, 6).scale(0.62, 1.6, 0.62), new THREE.MeshBasicMaterial({ color: C('#ffc860').multiplyScalar(3) }), flames.length); let was = -1; o.anim.push((T) => { const n = Math.floor(T * 12); if (n === was) return; was = n; flames.forEach(([x, y, z], i) => { const k = 0.85 + 0.25 * Math.sin(n * 1.7 + i * 2.3) * Math.sin(n * 0.61 + i); fm.setMatrixAt(i, M.compose(v.set(x + Math.sin(n + i) * 0.004, y, z), q.identity(), e.set(1, k, 1))); }); fm.instanceMatrix.needsUpdate = true; }); fm.frustumCulled = false; g0.add(fm); void pane;
  },
};

function floor(x, { P, k, N, r }) {
  x.fillStyle = '#241620'; x.fillRect(0, 0, N, N);
  for (const [a, b, c, d, , what] of DUG) { x.save(); x.beginPath(); x.rect(P(a), P(c), (b - a) * k, (d - c) * k); x.clip(); x.fillStyle = what === 'chapel' ? '#e8bc8c' : what === 'well' ? '#c4a08c' : what === 'tunnel' ? '#9a7868' : '#cc9c78'; x.fillRect(P(a), P(c), (b - a) * k, (d - c) * k); const s = what === 'nave' ? 1.5 : 0.9; x.fillStyle = 'rgba(40,26,52,.44)'; for (let i = a, n = 0; i < b; i += s, n++) for (let j = c, m = 0; j < d; j += s, m++) { if (what === 'chapel' ? (n + m) % 2 : r() < 0.3) x.fillRect(P(i), P(j), s * k, s * k); } x.strokeStyle = 'rgba(40,18,28,.5)'; x.lineWidth = k * 0.035; for (let i = a; i < b; i += s) { x.beginPath(); x.moveTo(P(i), P(c)); x.lineTo(P(i), P(d)); x.stroke(); } for (let j = c; j < d; j += s) { x.beginPath(); x.moveTo(P(a), P(j)); x.lineTo(P(b), P(j)); x.stroke(); } x.restore(); }
  // pools of candle light, brightest under the lamps
  for (const q of [1, -1]) for (const [a, b, l] of [[0, -19.6, 3.4], [18, -9, 2.6], [18, -3, 2.2], [18, 9, 2.6], [11.2, -15, 1.8], [-11.2, -15, 1.8], [5, -11.1, 1.3], [-9.6, -11.1, 1.3], [13, -3.3, 1.2]]) { const g = x.createRadialGradient(P(a * q), P(b * q), 0, P(a * q), P(b * q), l * k); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(0.55, 'rgba(255,226,170,.6)'); g.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = g; x.fillRect(P(a * q - l), P(b * q - l), l * 2 * k, l * 2 * k); }
  // it gets dark along the foot of every wall
  for (const [x0, z0, x1, z1, nx, nz] of walls()) { const g = x.createLinearGradient(P(x0), P(z0), P(x0 + nx * 1.1), P(z0 + nz * 1.1)); g.addColorStop(0, 'rgba(16,6,14,.75)'); g.addColorStop(1, 'rgba(16,6,14,0)'); x.fillStyle = g; x.fillRect(Math.min(P(x0), P(x0 + nx * 1.1)), Math.min(P(z0), P(z0 + nz * 1.1)), nx ? 1.1 * k : (x1 - x0) * k, nz ? 1.1 * k : (z1 - z0) * k); }
  const g = x.createRadialGradient(P(0), P(0), k, P(0), P(0), 4.4 * k); g.addColorStop(0, 'rgba(190,232,236,.6)'); g.addColorStop(1, 'rgba(190,232,236,0)'); x.fillStyle = g; x.fillRect(P(-5), P(-5), 10 * k, 10 * k); x.strokeStyle = 'rgba(40,18,28,.7)'; x.lineWidth = k * 0.12; for (const q of [2.1, 2.9]) { x.beginPath(); x.arc(P(0), P(0), q * k, 0, TAU); x.stroke(); }
}

// ---- the air down there: a slow breath, water, a few notes on old bones a long way off
function sound(ac, out) {
  const sr = ac.sampleRate, noise = ac.createBuffer(1, sr * 4, sr), d = noise.getChannelData(0); let lp = 0; for (let i = 0; i < d.length; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.02; d[i] = lp * 5; } for (let i = 0; i < 4000; i++) d[d.length - 4000 + i] = d[d.length - 4000 + i] * (1 - i / 4000) + d[i] * (i / 4000);
  const ir = ac.createBuffer(2, sr * 3.4, sr); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / q.length; l += ((Math.random() * 2 - 1) - l) * (0.6 - 0.5 * t); q[i] = l * Math.pow(1 - t, 2.6); } } const rev = ac.createConvolver(); rev.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.5; rev.connect(wet).connect(out);
  const wind = ac.createBufferSource(); wind.buffer = noise; wind.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 210; f.Q.value = 1.2; const wg = ac.createGain(); wg.gain.value = 0.05; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.025; lfo.connect(lg).connect(wg.gain); wind.connect(f).connect(wg).connect(out); wind.start(); lfo.start();
  const note = (t, hz, v, pan) => { const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(rev); const dry = ac.createGain(); dry.gain.value = 0.18; p.connect(dry).connect(out); for (const [k, a, l] of [[1, 1, 0.5], [3.93, 0.3, 0.14], [9.2, 0.1, 0.05]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + l); o.connect(g).connect(p); o.start(t); o.stop(t + l + 0.05); } };
  const drip = (t) => { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(), h = 900 + Math.random() * 900; p.pan.value = Math.random() * 1.6 - 0.8; o.frequency.setValueAtTime(h, t); o.frequency.exponentialRampToValueAtTime(h * 1.9, t + 0.05); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g).connect(p).connect(rev); o.start(t); o.stop(t + 0.12); };
  const SC = [220, 261.6, 293.7, 329.6, 392, 440, 523.3]; let at = ac.currentTime + 2, dr = ac.currentTime + 0.6; const id = setInterval(() => { const t = ac.currentTime; while (dr < t + 0.6) { drip(dr); dr += 0.7 + Math.random() * 3; } while (at < t + 0.6) { let q = at, i = 2 + Math.floor(Math.random() * 3); const n = 4 + Math.floor(Math.random() * 4), pan = Math.random() * 1.2 - 0.6; for (let j = 0; j < n; j++) { note(q, SC[i], 0.04 * (0.7 + Math.random() * 0.4), pan); i = Math.max(0, Math.min(6, i + [-2, -1, 1, 1, 2][Math.floor(Math.random() * 5)])); q += [0.24, 0.24, 0.48, 0.36][j % 4]; } at = q + 5 + Math.random() * 7; } }, 250);
  return { stop() { clearInterval(id); wind.stop(); lfo.stop(); } };
}

export default {
  layout: build(), sound, music: 0.4, floor, dress,
  press: ['#0a0812', '#403c62', '#c67c46', '#ffe0a8', '#2fae9a', '#2a2848'],
  look: { wallH: 6, flags: [], fogNear: 30, fogFar: 120, pal: ['#c49a80', '#8a6a66', '#e0b48c', '#5a4a58', '#a87850', '#ffcf72'], pal2: ['#947064', '#5c444a', '#b48a68', '#3a2e3c', '#7a5438', '#d98c2c'], wall: ['#5a3c42', '#3c2630'], ground: '#2a1a24', fog: '#2a2848', sun: '#ffd6a8', sunI: 2.3, sunDir: [0.3, 0.9, 0.24], turn: 0.4, sky: '#a8a0c0', earth: '#6a504c', hemi: 1.0, env: 0.5, exposure: 0.95, tint: [1.03, 1, 0.98], bloom: 0.8, wet: 0.35, tile: 1.8, motes: { col: '#ffd8a0', big: 13 } },
  sky: { grad: [[0, '#0a1026'], [0.6, '#1c3252'], [1, '#4a6a84']], sun: [0.36, 0.3, 120, '#eafcff', 'rgba(150,220,235,.45)'], stars: 60, bands: band(20, '80,120,150', '14,24,48', 0.4, 0.8, 200, 520, 24), flow: (x, y) => Math.sin(x * TAU * 3 + y * 5) * 0.2 },
};
