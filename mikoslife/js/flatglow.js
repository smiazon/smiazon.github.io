// ============================================================================
//  The flat's corners, lit (2026-12-06, the owner): the Swiss cheese plant on the record shelf made real (big glossy split leaves with
//  their holes, stems from the pot, aerial roots, a moss pole, a glazed pot) and a little smaller, the shelf made longer for a 3D-printed
//  moon lamp beside it (yellow, warm white, orange, slowly shifting), lighting the dark corner by the window; the dining table's candle
//  alive (a swaying, flickering flame and a real light that pools on the table); fairy lights round the drums, dim; the sun lamp moved
//  off desk A to the floor behind the drums, throwing its sun up into the corner, yellow to orange to red and back; and the flat's glow
//  pulled in (less bloom indoors, tighter halos, the kitchen spots a real fitting each, no haze).
//  The new lights are named fixtures in flatlights.js (Moon lamp, Drum lights; Candle and Sun lamp as before), so the switches, the
//  tablet, the scenes and a picked colour all work on them: this module only gives each its own look and its moving colour (its light's
//  own colour c0 and strength i0, read by flatlights.js every frame after FURN.anim). Static parts: one textured mesh (an atlas drawn on a
//  canvas: the leaves alpha-cut). Run from FURN.anim (home, furnished), built the first frame.
// ============================================================================
import { THREE, S, addLight, addHalo, HALOS, TERR, APTU, compMat, clamp } from './core.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { LT } from './flatlights.js';

const PI = Math.PI, TAU = PI * 2, UP = new THREE.Vector3(0, 1, 0);
export const GLOW = { on: false, t: 0, bloomIn: 0.42, haloK: 0.6 };
// ---------------------------------------------------------------- where things are (the flat's frame: u across, y over the floor, v deep)
const SH = { y: 0.98 };/* the record shelf's top (world.js: now 20 cm longer toward the arc lamp, to 5.75) */
const PLANT = { u: 5.4, v: 9.81 }, MOON = { u: 5.635, v: 9.74, r: 0.072 }, CANDLE = { u: 5.72, v: 5.02, y: 0.89 };
const KIT = { u: 9.62, v: 8.62, a: Math.atan2(0.45, 1.0) };/* the drum kit's frame (homefurn.js) */
const kat = (lx, lz) => [KIT.u + lx * Math.cos(KIT.a) + lz * Math.sin(KIT.a), KIT.v - lx * Math.sin(KIT.a) + lz * Math.cos(KIT.a)];
const SUNL = { u: 10.05, v: 9.58, y: 0.16, W: [10.48, 10.02], at: [10.44, 1.9, 9.85] };/* the sun lamp on the floor behind the drums; W: the corner's two walls (u, v: the window wall, so the sun lands on the map wall by it and the ceiling); at: the sun's middle */

// ---------------------------------------------------------------- the atlas: 1024², cells in canvas pixels [x, y, w, h]
const C = { mon: [0, 0, 512, 512], juv: [512, 0, 512, 512], pet: [0, 512, 128, 256], moss: [128, 512, 128, 256], root: [256, 512, 128, 256], wood: [384, 512, 128, 256],
  pot: [512, 512, 256, 256], soil: [768, 512, 256, 256], wax: [0, 768, 128, 256], wick: [128, 768, 128, 256], wire: [256, 768, 128, 256], metal: [384, 768, 128, 256], pot2: [512, 768, 256, 256] };
let _s = 7; const rn = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
function atlas() { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const q = cv.getContext('2d');
  const fill = (r, c) => { q.fillStyle = c; q.fillRect(r[0], r[1], r[2], r[3]); };
  const speck = (r, n, cols, s0, s1) => { for (let k = 0; k < n; k++) { q.fillStyle = cols[k % cols.length]; const s = s0 + rn() * (s1 - s0); q.fillRect(r[0] + rn() * (r[2] - s), r[1] + rn() * (r[3] - s), s, s * (0.5 + rn())); } };
  // the Monstera deliciosa leaf: a heart, the petiole into its sinus near the bottom, the tip at the top; split from the edge in toward the
  // midrib between its veins, a row of holes along the midrib, the veins paler, the blade glossy (a sheen down one side)
  const leaf = (r, adult) => { const [X, Y, W, H] = r, P = (x, y) => [X + W * (0.5 + x), Y + H * (1 - y)];/* x: -0.5..0.5 across, y: 0 bottom .. 1 top */
    const path = () => { q.beginPath(); const p = (x, y) => P(x, y); q.moveTo(...p(0, 0.13));
      q.bezierCurveTo(...p(0.1, 0.0), ...p(0.36, 0.0), ...p(0.45, 0.2)); q.bezierCurveTo(...p(0.52, 0.42), ...p(0.44, 0.74), ...p(0.2, 0.9)); q.bezierCurveTo(...p(0.1, 0.96), ...p(0.04, 0.985), ...p(0.0, 0.99));
      q.bezierCurveTo(...p(-0.05, 0.98), ...p(-0.12, 0.95), ...p(-0.21, 0.89)); q.bezierCurveTo(...p(-0.45, 0.73), ...p(-0.52, 0.42), ...p(-0.45, 0.2)); q.bezierCurveTo(...p(-0.36, 0.0), ...p(-0.1, 0.0), ...p(0, 0.13)); q.closePath(); };
    q.save(); path(); q.clip();
    const gr = q.createLinearGradient(X, Y, X + W, Y + H); gr.addColorStop(0, adult ? '#2f6e2c' : '#5a9a3e'); gr.addColorStop(0.5, adult ? '#255a22' : '#4a8a34'); gr.addColorStop(1, adult ? '#1c4a1c' : '#3c7a2c'); q.fillStyle = gr; q.fillRect(X, Y, W, H);
    for (let k = 0; k < 260; k++) { q.fillStyle = rn() < 0.5 ? 'rgba(255,255,220,.035)' : 'rgba(0,30,0,.05)'; const [x, y] = P(rn() - 0.5, rn()); q.beginPath(); q.ellipse(x, y, 4 + rn() * 14, 2 + rn() * 6, rn() * PI, 0, TAU); q.fill(); }
    const sh = q.createLinearGradient(...P(-0.4, 0.5), ...P(0.4, 0.6)); sh.addColorStop(0, 'rgba(255,255,230,.16)'); sh.addColorStop(0.45, 'rgba(255,255,230,.02)'); sh.addColorStop(1, 'rgba(0,0,0,.12)'); q.fillStyle = sh; q.fillRect(X, Y, W, H);/* (the gloss) */
    // the veins: the midrib, and a lateral vein a side every ~11 %, sweeping up to the edge
    const NV = adult ? 8 : 5, vein = (s, k) => { const y0 = 0.15 + k * (0.78 / NV), a = 0.5 + k * 0.06, L = 0.62; return [[0, y0], [s * 0.18, y0 + 0.07 + 0.01 * k], [s * L * Math.cos(a) * 0.95, y0 + L * Math.sin(a) * 0.8]]; };
    q.lineCap = 'round'; q.strokeStyle = 'rgba(214,236,150,.55)'; q.lineWidth = W * 0.014; q.beginPath(); q.moveTo(...P(0, 0.12)); q.quadraticCurveTo(...P(0.01, 0.55), ...P(0, 0.99)); q.stroke();
    q.lineWidth = W * 0.006; q.strokeStyle = 'rgba(200,230,140,.38)';
    for (const s of [-1, 1]) for (let k = 0; k < NV; k++) { const [a0, a1, a2] = vein(s, k); q.beginPath(); q.moveTo(...P(...a0)); q.quadraticCurveTo(...P(...a1), ...P(...a2)); q.stroke(); }
    q.restore();
    if (adult) { q.save(); q.globalCompositeOperation = 'destination-out';/* the splits and the holes: cut out (alpha 0) */
      for (const s of [-1, 1]) for (let k = 0; k < NV - 1; k++) { const [b0, , b2] = vein(s, k), [c0, , c2] = vein(s, k + 1), m = 0.5;/* between two veins, from out past the edge in */
        const ex = (b2[0] + c2[0]) / 2 * 1.4, ey = (b2[1] + c2[1]) / 2 * 1.02 + 0.03, f = 0.52 + 0.08 * Math.sin(k * 2.3 + s), ix = ex * (1 - f) * 0.75, iy = (b0[1] + c0[1]) / 2 + (ey - (b0[1] + c0[1]) / 2) * (f * 0.75), w = 0.014 + 0.006 * (k % 2);
        if (k === 0 && rn() < 0.5) continue;
        q.beginPath(); q.moveTo(...P(ex - s * 0.01, ey + w * 2.2)); q.quadraticCurveTo(...P((ex + ix) / 2, (ey + iy) / 2 + w), ...P(ix, iy)); q.quadraticCurveTo(...P((ex + ix) / 2, (ey + iy) / 2 - w * 0.4), ...P(ex + s * 0.01, ey - w * 2.2)); q.closePath(); q.fill();
        if (k > 0 && k < NV - 2) { const hx = s * (0.07 + 0.02 * (k % 2)), hy = (b0[1] + c0[1]) / 2 + 0.06, [px, py] = P(hx, hy); q.beginPath(); q.ellipse(px, py, W * (0.018 + 0.006 * (k % 3)), W * 0.009, -s * 0.9, 0, TAU); q.fill(); }/* the inner holes */ }
      q.restore(); } };
  leaf(C.mon, true); leaf(C.juv, false);
  const stripe = (r, c0, c1, n) => { fill(r, c0); for (let k = 0; k < n; k++) { q.fillStyle = c1; q.globalAlpha = 0.15 + rn() * 0.3; q.fillRect(r[0] + rn() * r[2], r[1], 1 + rn() * 3, r[3]); } q.globalAlpha = 1; };
  stripe(C.pet, '#4c8236', '#8ab85a', 30);/* the petioles: green, a fine paler line or two */
  fill(C.moss, '#4a4a2a'); speck(C.moss, 1600, ['#6a8a34', '#4a6a28', '#9aaa58', '#3a2a1c', '#7a6040', '#587a30'], 1.5, 5);/* the moss pole */
  stripe(C.root, '#6a4a2c', '#a8845a', 24);
  { const r = C.wood; fill(r, '#b88a58'); for (let k = 0; k < 60; k++) { q.strokeStyle = `rgba(${rn() < 0.5 ? '90,56,24' : '220,180,120'},${0.15 + rn() * 0.2})`; q.lineWidth = 0.6 + rn() * 1.6; q.beginPath(); const x = r[0] + rn() * r[2]; q.moveTo(x, r[1]); q.bezierCurveTo(x + 6, r[1] + r[3] * 0.3, x - 6, r[1] + r[3] * 0.7, x + 3, r[1] + r[3]); q.stroke(); } }
  // the pot: a speckled oatmeal glaze, thrown rings, a darker band of glaze pooled at the rim (the cell's top), the raw foot at the bottom
  { const r = C.pot, [X, Y, W, H] = r, gr = q.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, '#6a5a48'); gr.addColorStop(0.1, '#8a6a4a'); gr.addColorStop(0.16, '#e6dccb'); gr.addColorStop(0.85, '#d8ccb8'); gr.addColorStop(0.9, '#b49a7a'); gr.addColorStop(1, '#a08060'); q.fillStyle = gr; q.fillRect(X, Y, W, H);
    for (let k = 0; k < 18; k++) { q.fillStyle = `rgba(${rn() < 0.5 ? '255,255,255' : '90,70,50'},.07)`; q.fillRect(X, Y + H * (0.18 + rn() * 0.66), W, 1 + rn() * 2); } speck(r, 700, ['rgba(70,50,35,.55)', 'rgba(120,90,60,.4)'], 1, 2.4); }
  { const r = C.pot2, [X, Y, W, H] = r, gr = q.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, '#20302a'); gr.addColorStop(0.5, '#2c4a3c'); gr.addColorStop(1, '#1c2a24'); q.fillStyle = gr; q.fillRect(X, Y, W, H); speck(r, 300, ['rgba(255,255,255,.08)'], 1, 2); }
  fill(C.soil, '#2e2018'); speck(C.soil, 1400, ['#3e2c20', '#1e140e', '#5a4030', '#e8e4dc', '#6a4a30'], 1.5, 5);/* the soil, a bit of bark, white perlite */
  { const r = C.wax, [X, Y, W, H] = r, gr = q.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, '#fff6e2'); gr.addColorStop(0.3, '#f6ead0'); gr.addColorStop(1, '#ecdcbc'); q.fillStyle = gr; q.fillRect(X, Y, W, H); speck(r, 120, ['rgba(255,255,255,.25)', 'rgba(200,170,120,.08)'], 2, 8); }
  fill(C.wick, '#141010'); fill(C.wire, '#1e2a1e'); { const r = C.metal, gr = q.createLinearGradient(r[0], 0, r[0] + r[2], 0); gr.addColorStop(0, '#2a2a2e'); gr.addColorStop(0.5, '#6a6a70'); gr.addColorStop(1, '#2a2a2e'); q.fillStyle = gr; q.fillRect(...r); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const uvR = c => { const i = 4 / 1024; return [c[0] / 1024 + i, 1 - (c[1] + c[3]) / 1024 + i, c[2] / 1024 - 2 * i, c[3] / 1024 - 2 * i]; };/* a cell as uv [x0, y0, w, h], inset against bleeding */

// ---------------------------------------------------------------- building: pieces (a geometry, its matrix, a tint, a cell, a sway weight) merged
const PS = [];
function piece(geo, m, cell, tint = 0xffffff, sw = 0) { PS.push({ geo, m, cell, tint, sw }); }
function merge(list) { let n = 0; const gs = list.map(p => { const q = (p.geo.index ? p.geo.toNonIndexed() : p.geo.clone()); q.applyMatrix4(p.m); n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), Cc = new Float32Array(n * 3), W = new Float32Array(n), c = new THREE.Color(); let o = 0;
  gs.forEach((q, i) => { const p = list[i], k = q.attributes.position.count, r = uvR(C[p.cell]), uv = q.attributes.uv; c.set(p.tint); P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3);
    for (let j = 0; j < k; j++) { const a = uv ? uv.getX(j) : 0.5, b = uv ? uv.getY(j) : 0.5; U[(o + j) * 2] = r[0] + clamp(a, 0, 1) * r[2]; U[(o + j) * 2 + 1] = r[1] + clamp(b, 0, 1) * r[3]; c.toArray(Cc, (o + j) * 3); W[o + j] = typeof p.sw === 'function' ? p.sw(q.attributes.position, j) : p.sw; }
    o += k; q.dispose(); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setAttribute('aSw', new THREE.BufferAttribute(W, 1)); g.computeBoundingSphere(); return g; }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Color(), _c2 = new THREE.Color();
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true), TUBE12 = new THREE.CylinderGeometry(1, 1, 1, 12, 1, false), BALL = new THREE.SphereGeometry(1, 10, 7);
/* a rod from a to b (flat-frame points with y over the floor), radius r */
function rod(a, b, r, cell, tint, sw = 0, geo = TUBE) { const FY = APT.fy; _a.set(a[0], FY + a[1], a[2]); _b.set(b[0], FY + b[1], b[2]); _d.subVectors(_b, _a); const L = _d.length() || 1e-4; _q.setFromUnitVectors(UP, _d.normalize());
  piece(geo, new THREE.Matrix4().compose(_a.clone().add(_b).multiplyScalar(0.5), _q.clone(), new THREE.Vector3(r, L, r)), cell, tint, sw); }
const M = (u, y, v, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(u, APT.fy + y, v), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

// a monstera leaf: a plane bent into a blade (its tip falling, its halves curving down from the midrib, a ripple at the edge), its sinus
// (the cell's x .5, y .13) at the end of its petiole; dir: the way the blade reaches, s its length
function leafGeo(s, droop, ripple) { const g = new THREE.PlaneGeometry(1, 1, 8, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 0.5 - 0.13; p.setXYZ(i, x * s, y * s, s * (-droop * Math.max(0, y) ** 2 - 0.16 * x * x + ripple * Math.sin(x * 26 + y * 9) * Math.abs(x) * 0.5)); }
  g.computeVertexNormals(); return g; }
function leaf(base, dir, elev, s, opt = {}) { const FY = APT.fy, Y = new THREE.Vector3(Math.sin(dir) * Math.cos(elev), Math.sin(elev), Math.cos(dir) * Math.cos(elev)).normalize(), X = new THREE.Vector3().crossVectors(Y, UP).normalize();
  if (opt.roll) X.applyAxisAngle(Y, opt.roll); const Z = new THREE.Vector3().crossVectors(X, Y); const m = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(base[0], FY + base[1], base[2]);
  const sw = opt.sw ?? 1; piece(leafGeo(s, opt.droop ?? 0.35, opt.ripple ?? 0.03), m, opt.juv ? 'juv' : 'mon', opt.tint ?? 0xffffff, (pa, j) => sw * clamp(Math.hypot(pa.getX(j) - PLANT.u, pa.getZ(j) - PLANT.v) * 4, 0, 1)); }

function buildPlant() { const { u, v } = PLANT, y0 = SH.y, FY = APT.fy;
  // the pot: thrown on a wheel (a lathe), a belly, a rolled lip, a foot; soil in it
  const prof = [[0.0, 0], [0.05, 0], [0.056, 0.006], [0.064, 0.03], [0.071, 0.07], [0.073, 0.1], [0.077, 0.108], [0.079, 0.116], [0.076, 0.121], [0.07, 0.118], [0.067, 0.104]].map(([r, h]) => new THREE.Vector2(r, h));
  const pot = new THREE.LatheGeometry(prof, 32); { const uv = pot.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); }
  piece(pot, M(u, y0, v, 1, 1, 1), 'pot'); piece(new THREE.CircleGeometry(0.067, 24).rotateX(-PI / 2), M(u, y0 + 0.1, v, 1, 1, 1), 'soil');
  // the moss pole: up out of the soil, leaning a touch back; its ties
  const pb = [u + 0.005, y0 + 0.05, v + 0.018], pt = [u + 0.012, y0 + 0.64, v + 0.035]; rod(pb, pt, 0.017, 'moss', 0xffffff, 0, TUBE12);
  for (const h of [0.2, 0.42]) rod([pb[0], pb[1] + h - 0.004, pb[2]], [pb[0], pb[1] + h + 0.004, pb[2]], 0.0185, 'root', 0xd8c8a8);
  const node = h => [pb[0] + (pt[0] - pb[0]) * h / 0.59, pb[1] + h, pb[2] + (pt[2] - pb[2]) * h / 0.59 - 0.018];
  // the leaves: [its node up the pole, the way it reaches (0: +v, the window; PI: the room), its stem's reach, the blade's lift, its size, juvenile]
  /* (the moon lamp stands on the +u side: no leaf low over it; the blades hang from their stems' ends, faces out to the room, as a real one's do) */
  const LV = [[0.05, PI + 0.45, 0.16, -0.75, 0.2, 0], [0.1, PI + 0.1, 0.18, -0.6, 0.22, 0], [0.17, -PI / 2 - 0.35, 0.17, -0.5, 0.2, 0], [0.27, PI + 0.15, 0.16, -0.35, 0.21, 0],
    [0.37, -PI / 2 + 0.5, 0.14, -0.25, 0.18, 0], [0.46, PI / 2 + 0.75, 0.15, -0.3, 0.17, 0], [0.54, PI - 0.45, 0.1, -0.05, 0.15, 0], [0.03, PI - 1.5, 0.08, -0.2, 0.085, 1], [0.6, 0.25, 0.05, 1.0, 0.08, 1]];
  LV.forEach(([h, a, pl, el, s, juv], k) => { const n = node(h), du = Math.sin(a), dv = Math.cos(a), sw = clamp(pl * 5, 0.3, 1);
    /* the petiole: up off the pole, arching out (a curve, 5 pieces), its blade off the end */
    const c1 = [n[0] + du * pl * 0.25, n[1] + pl * 0.7, n[2] + dv * pl * 0.25], e = [n[0] + du * pl, n[1] + pl * 0.55, n[2] + dv * pl], B = t => [0, 1, 2].map(q => (1 - t) * (1 - t) * n[q] + 2 * t * (1 - t) * c1[q] + t * t * e[q]);
    let p = n; for (let j = 1; j <= 5; j++) { const q = B(j / 5); rod(p, q, 0.0042 - j * 0.0002, 'pet', 0xffffff, sw * j / 5); p = q; }
    leaf(e, a, el, s, { juv, droop: juv ? 0.12 : 0.18 + 0.08 * (k % 3), roll: Math.sin(k * 2.7) * 0.3, tint: [0xffffff, 0xeef6e6, 0xf6fff0][k % 3], sw }); });
  // the aerial roots: brown cords from the nodes, out and down over the rim into the soil
  for (const [h, a, L] of [[0.24, PI - 0.8, 0.3], [0.38, -PI / 2 - 0.6, 0.38]]) { let p = node(h); const pts = []; for (let k = 1; k <= 6; k++) { const t = k / 6; pts.push([node(h)[0] + Math.sin(a) * 0.06 * Math.sin(t * PI * 0.9), node(h)[1] - L * t * (h > 0.3 ? 1 : 0.8), node(h)[2] + Math.cos(a) * 0.06 * Math.sin(t * PI * 0.9)]); }
    for (const q of pts) { if (q[1] < y0 + 0.105) q[1] = y0 + 0.105; rod(p, q, 0.0035, 'root', 0xffffff); p = q; } }
  // the moon lamp's stand: a turned wooden foot and a cup the moon sits in
  const ft = new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.052, 0.006], [0.048, 0.016], [0.03, 0.02], [0.026, 0.03], [0.034, 0.036], [0.033, 0.04], [0.02, 0.034]].map(([r, h]) => new THREE.Vector2(r, h)), 28);
  piece(ft, M(MOON.u, y0, MOON.v, 1, 1, 1), 'wood'); }

function buildCandle() { const { u, v, y } = CANDLE;/* (the pillar candle itself is world.js's: 0.77-0.89 up, r 0.045) */
  piece(new THREE.TorusGeometry(0.039, 0.006, 6, 28).rotateX(PI / 2), M(u, y + 0.0005, v, 1, 1, 1), 'wax', 0xfffaf0);/* the rim the melt left */
  piece(new THREE.CircleGeometry(0.035, 24).rotateX(-PI / 2), M(u, y + 0.0015, v, 1, 1, 1), 'wax', 0xf4e2b8);/* the pool of molten wax */
  for (const [a, l] of [[0.6, 0.035], [2.7, 0.055], [4.4, 0.022]]) { const cu = u + Math.sin(a) * 0.0455, cv = v + Math.cos(a) * 0.0455; piece(BALL, M(cu, y - l / 2, cv, 0.006, l / 2 + 0.004, 0.006), 'wax', 0xfff4e0); piece(BALL, M(cu, y - l - 0.002, cv, 0.0075, 0.0075, 0.0075), 'wax', 0xfff4e0); }/* drips */
  rod([u, y, v], [u + 0.001, y + 0.008, v], 0.0012, 'wick', 0xffffff); rod([u + 0.001, y + 0.008, v], [u + 0.003, y + 0.012, v + 0.001], 0.0011, 'wick', 0xffffff); }

// the fairy lights round the drums: a dark green wire looped round the kit's far side (not behind the throne), sagging between the stands,
// a warm little bulb every 7 cm (their own mesh, dimmed by the fixture)
const FAIRY = { pts: [] };
function buildFairy() { const N = 90, pts = [];
  for (let k = 0; k <= N; k++) { const t = k / N, th = -0.2 * PI + t * 1.4 * PI, lx = 0.88 * Math.cos(th), lz = 0.2 + 0.62 * Math.sin(th), hook = Math.abs(Math.sin(t * PI * 4)); const [pu, pv] = kat(lx, lz); pts.push([pu, 0.62 + 0.3 * hook + 0.08 * Math.sin(t * 9.1), pv]); }
  for (let k = 0; k < N; k++) rod(pts[k], pts[k + 1], 0.0016, 'wire', 0xffffff);
  for (let k = 0; k < N; k += 2) FAIRY.pts.push(pts[k]); }

// the sun lamp: a little black projector on the floor behind the kit, its head tipped up at the corner
const SUN = { head: null, dir: null, tgt: null };
function buildSunLamp() { const { u, v, y } = SUNL, tgt = SUNL.at, d = new THREE.Vector3(tgt[0] - u, tgt[1] - y, tgt[2] - v).normalize(); SUN.dir = d; SUN.tgt = tgt;
  SUN.head = [u + d.x * 0.075, y + d.y * 0.075, v + d.z * 0.075];
  piece(TUBE12, M(u, 0.012, v, 0.07, 0.024, 0.07), 'metal', 0x606068); rod([u, 0.02, v], [u, y - 0.02, v], 0.008, 'metal', 0x505058);
  rod([u - d.z * 0.04, y - 0.02, v + d.x * 0.04], [u + d.z * 0.04, y - 0.02, v - d.x * 0.04], 0.006, 'metal', 0x505058);/* the yoke */
  rod([u - d.x * 0.05, y - d.y * 0.05, v - d.z * 0.05], [u + d.x * 0.07, y + d.y * 0.07, v + d.z * 0.07], 0.045, 'metal', 0x48484e, 0, TUBE12);
  rod([u + d.x * 0.06, y + d.y * 0.06, v + d.z * 0.06], [u + d.x * 0.075, y + d.y * 0.075, v + d.z * 0.075], 0.049, 'metal', 0xc8a040, 0, TUBE12); }

// ---------------------------------------------------------------- the glowing bits: the moon, the flame, the sun's projection, the bulbs
const U = { t: { value: 0 } };
function moonTex() { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const q = cv.getContext('2d'); q.fillStyle = '#c8c8c8'; q.fillRect(0, 0, 512, 256);
  const wrap = (x, y, f) => { for (const dx of [-512, 0, 512]) f(x + dx, y); };
  for (let k = 0; k < 9; k++) { const x = rn() * 512, y = 60 + rn() * 140, r = 30 + rn() * 60; wrap(x, y, (X, Y) => { const g = q.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(90,90,90,.55)'); g.addColorStop(1, 'rgba(90,90,90,0)'); q.fillStyle = g; q.fillRect(X - r, Y - r, 2 * r, 2 * r); }); }/* the seas */
  for (let k = 0; k < 2600; k++) { q.fillStyle = rn() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'; q.fillRect(rn() * 512, rn() * 256, 1 + rn() * 2, 1 + rn() * 2); }/* the print's grain */
  for (let k = 0; k < 150; k++) { const x = rn() * 512, y = 20 + rn() * 216, r = 2 + rn() * rn() * 22; wrap(x, y, (X, Y) => { q.fillStyle = 'rgba(70,70,70,.5)'; q.beginPath(); q.arc(X, Y, r, 0, TAU); q.fill(); q.fillStyle = 'rgba(235,235,235,.55)'; q.beginPath(); q.arc(X - r * 0.15, Y - r * 0.15, r * 0.8, 0, TAU); q.fill(); q.fillStyle = 'rgba(160,160,160,.7)'; q.beginPath(); q.arc(X + r * 0.05, Y + r * 0.08, r * 0.62, 0, TAU); q.fill(); }); }/* the craters: a dark rim, a bright wall, the floor */
  for (let y = 0; y < 256; y += 3) { q.fillStyle = 'rgba(0,0,0,.035)'; q.fillRect(0, y, 512, 1); }/* (the printer's layer lines) */
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; }
const MOONCOL = `vec3 moonCol(float t,float y,float x){float s=0.5+0.5*sin(t*0.21+y*1.6+x*1.1),s2=0.5+0.5*sin(t*0.13+1.7-y*1.2);
  return mix(mix(vec3(1.0,0.93,0.8),vec3(1.0,0.76,0.3),s),vec3(1.0,0.48,0.14),s2*0.7*smoothstep(-1.0,0.6,-y)+0.12);}`;
function moonColJS(t, out) { const s = 0.5 + 0.5 * Math.sin(t * 0.21), s2 = 0.5 + 0.5 * Math.sin(t * 0.13 + 1.7), k = s2 * 0.7 * 0.684 + 0.12;
  _c2.setRGB(1, 0.93 + (0.76 - 0.93) * s, 0.8 + (0.3 - 0.8) * s); return out.setRGB(1, _c2.g + (0.48 - _c2.g) * k, _c2.b + (0.14 - _c2.b) * k); }
/* the sun's colour: yellow to orange to red and back, a smooth loop; p 0 yellow, .5 orange, 1 red */
const SUNCOL = `vec3 sunCol(float p){p=clamp(p,0.0,1.0);return p<0.5?mix(vec3(1.0,0.8,0.22),vec3(1.0,0.5,0.1),p*2.0):mix(vec3(1.0,0.5,0.1),vec3(0.95,0.16,0.08),p*2.0-1.0);}`;
const sunP = t => 0.5 - 0.5 * Math.cos(t * TAU / 46);
function sunColJS(p, out) { p = clamp(p, 0, 1); return p < 0.5 ? out.setRGB(1, 0.8 - 0.3 * p * 2, 0.22 - 0.12 * p * 2) : out.setRGB(1 - 0.05 * (p * 2 - 1), 0.5 - 0.34 * (p * 2 - 1), 0.1 - 0.02 * (p * 2 - 1)); }
const MK = {};
function buildGlows() { const g = APT.group, FY = APT.fy, no = o => { o.userData.noFx = true; return o; };
  // the moon: a sphere lit from inside, its craters and the print's layer lines in the light, its warm colour moving over it
  MK.moonU = { uT: U.t, tM: { value: moonTex() }, uOn: { value: 1 }, uTc: { value: new THREE.Color(1, 1, 1) }, uTa: { value: 0 } };
  MK.moon = no(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ uniforms: MK.moonU,
    vertexShader: 'varying vec3 vN;varying vec2 vUv;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform sampler2D tM;uniform float uT,uOn,uTa;uniform vec3 uTc;varying vec3 vN;varying vec2 vUv;varying vec3 vP;${MOONCOL}
      void main(){float m=texture2D(tM,vUv*vec2(2.0,1.0)).r;vec3 c=mix(moonCol(uT,vP.y,vP.x),uTc,uTa);float rim=1.0-abs(normalize(vN).z);
        vec3 glow=c*(0.75+0.75*m)*(1.0+0.25*rim)*1.25;vec3 off=vec3(0.62,0.6,0.56)*(0.5+0.5*m)*0.2;gl_FragColor=vec4(mix(off,glow*(0.55+0.5*uOn),clamp(uOn*1.6,0.0,1.0)),1.0);}` })));
  MK.moon.position.set(MOON.u, FY + SH.y + 0.04 + MOON.r - 0.006, MOON.v); MK.moon.scale.setScalar(MOON.r); MK.moon.rotation.set(0.3, 1.1, 0.15); g.add(MK.moon);
  // the candle's flame: a quad that always faces the view, a teardrop drawn in it (blue at the root, a white core, orange round it, the
  // tip swaying and stretching), a small tight glow round it
  MK.flU = { uT: U.t, uSw: { value: 0 }, uFh: { value: 1 }, uF: { value: 1 }, uOn: { value: 1 }, uTc: { value: new THREE.Color(1, 1, 1) }, uTa: { value: 0 } };
  MK.flame = no(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: MK.flU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vQ;void main(){vQ=uv;vec4 c=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);c.xy+=vec2((uv.x-0.5)*0.07,(uv.y-0.25)*0.11);gl_Position=projectionMatrix*c;}',
    fragmentShader: `uniform float uT,uSw,uFh,uF,uOn,uTa;uniform vec3 uTc;varying vec2 vQ;
      void main(){vec2 p=vec2((vQ.x-0.5)*0.07,(vQ.y-0.25)*0.11);float Hf=0.032*uFh,yn=p.y/Hf;
        float x=p.x-uSw*0.006*yn*yn-0.0008*sin(uT*9.0+yn*5.0)*yn;float w=0.0072*pow(clamp(yn+0.08,0.0,1.0),0.45)*pow(clamp(1.0-yn,0.0,1.0),0.7);float d=abs(x)/max(w,1e-4);
        float ins=(yn>-0.08&&yn<1.0)?smoothstep(1.0,0.55,d):0.0;float core=smoothstep(0.7,0.0,d)*smoothstep(0.8,0.25,yn)*smoothstep(-0.02,0.15,yn);
        vec3 o=mix(vec3(1.0,0.42,0.07),vec3(1.0,0.68,0.24),clamp(yn,0.0,1.0));o=mix(o,uTc,uTa*0.6);
        vec3 col=o*ins*0.95+vec3(1.0,0.92,0.72)*core*0.85;col+=vec3(0.12,0.22,0.9)*smoothstep(0.22,0.0,yn)*smoothstep(-0.08,0.04,yn)*smoothstep(1.0,0.3,d)*0.4;
        float r=length(vec2(p.x,p.y-Hf*0.4));col+=mix(vec3(1.0,0.58,0.22),uTc,uTa*0.6)*(exp(-r*r/0.00018)*0.16+exp(-r*r/0.0012)*0.05);
        gl_FragColor=vec4(col*uF*uOn,1.0);}` })));
  MK.waxU = { uF: MK.flU.uF, uOn: MK.flU.uOn };
  MK.wax = no(new THREE.Mesh(new THREE.CylinderGeometry(0.0458, 0.0458, 0.1, 24, 1, true), new THREE.ShaderMaterial({ uniforms: MK.waxU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vY;void main(){vY=position.y/0.1+0.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform float uF,uOn;varying float vY;void main(){gl_FragColor=vec4(vec3(1.0,0.6,0.28)*pow(vY,2.4)*0.42*uF*uOn,1.0);}' })));/* the wax lit through from the flame, its top glowing */
  MK.wax.position.set(CANDLE.u, FY + CANDLE.y - 0.05, CANDLE.v); MK.wax.renderOrder = 2; g.add(MK.wax);
  MK.flame.position.set(CANDLE.u + 0.002, FY + CANDLE.y + 0.011, CANDLE.v); MK.flame.frustumCulled = false; MK.flame.renderOrder = 3; g.add(MK.flame);
  // the sun's projection: the wall by the window and the ceiling over it each drawn with the light that lands there from the lamp
  // (a disc with a soft rim and a halo, warm in the middle, redder to the edge), added over the paint
  const [WU, WV] = SUNL.W, R = 1.6, pl = [], add = (geo, mm) => { const q = geo.clone(); q.applyMatrix4(mm); pl.push(q); };
  add(new THREE.PlaneGeometry(R, 2.75), new THREE.Matrix4().compose(new THREE.Vector3(WU - 0.004, FY + 1.375, WV - R / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -PI / 2, 0)), new THREE.Vector3(1, 1, 1)));
  add(new THREE.PlaneGeometry(0.56, 2.75), new THREE.Matrix4().compose(new THREE.Vector3(WU - 0.28, FY + 1.375, WV - 0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PI, 0)), new THREE.Vector3(1, 1, 1)));/* (the window wall's bit of plaster by the corner) */
  add(new THREE.PlaneGeometry(R, R), new THREE.Matrix4().compose(new THREE.Vector3(WU - R / 2, FY + 2.745, WV - R / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1)));
  const pg = new THREE.BufferGeometry(), cat = k => { let n = 0; for (const q of pl) n += q.attributes[k].array.length; const a = new Float32Array(n); let o = 0; for (const q of pl) { const s = q.index ? q.toNonIndexed() : q; a.set(s.attributes[k].array, o); o += s.attributes[k].array.length; } return a; };
  for (const q of pl) { const s = q.toNonIndexed(); q.copy(s); } pg.setAttribute('position', new THREE.BufferAttribute(cat('position'), 3)); pg.setAttribute('normal', new THREE.BufferAttribute(cat('normal'), 3));
  const H = SUN.head; MK.sunU = { uT: U.t, uL: { value: new THREE.Vector3(H[0], FY + H[1], H[2]) }, uD: { value: SUN.dir.clone() }, uA: { value: 0.2 }, uC: { value: new THREE.Vector3(WU - 0.004, FY + 1.9, WV - 0.004) }, uW: { value: new THREE.Vector2(WU - 0.004, WV - 0.004) }, uP: { value: 0 }, uOn: { value: 1 }, uTc: { value: new THREE.Color(1, 1, 1) }, uTa: { value: 0 } };
  MK.sun = no(new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: MK.sunU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform vec3 uL,uD,uTc,uC;uniform vec2 uW;uniform float uA,uP,uOn,uTa;varying vec3 vP;varying vec3 vN;${SUNCOL}
      /* (one projection for the fold: a projector 2 m out from the corner along its bisector, tipped up a little, its cone 40 cm across where it
         meets the corner; each wall takes what its own plane cuts of the same cone, so the disc bends round the corner whole, a touch longer on
         the wall it meets more slantwise; each piece trimmed at the corner line, so nothing doubles or gaps there) */
      void main(){if(vP.x>uW.x+0.0005||vP.z>uW.y+0.0005)discard;vec3 ax=normalize(vec3(0.6,0.28,0.75)),O=uC-ax*2.0,r=vP-O;float D=length(r);r/=D;
        float k=acos(clamp(dot(r,ax),-1.0,1.0))/atan(0.4/2.0);float lam=max(dot(normalize(vN),-r),0.0);
        float disc=smoothstep(1.0,0.93,k),halo=exp(-max(k-0.95,0.0)*2.6)*0.32*smoothstep(3.5,1.0,k);
        vec3 c=mix(sunCol(uP*0.75),sunCol(min(1.0,uP+0.35)),smoothstep(0.15,1.0,k));c=mix(c,uTc,uTa);
        float fall=0.8;gl_FragColor=vec4(c*(disc*1.25+halo*1.4)*(0.4+0.6*lam)*fall*uOn,1.0);}` })));
  MK.sun.renderOrder = 2; g.add(MK.sun);
  MK.lens = no(new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), new THREE.MeshBasicMaterial({ color: 0xffc040, toneMapped: false })));
  MK.lens.position.set(H[0] + SUN.dir.x * 0.002, FY + H[1] + SUN.dir.y * 0.002, H[2] + SUN.dir.z * 0.002); MK.lens.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), SUN.dir); g.add(MK.lens);
  // a faint beam through the air from the lens to the corner
  { const L = Math.hypot(SUN.tgt[0] - H[0], SUN.tgt[1] - H[1], SUN.tgt[2] - H[2]) - 0.1, bg = new THREE.CylinderGeometry(0.34, 0.035, L, 24, 1, true).translate(0, L / 2, 0);
    MK.beam = no(new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xff8a20, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })));
    MK.beam.position.set(H[0], FY + H[1], H[2]); MK.beam.quaternion.setFromUnitVectors(UP, SUN.dir); MK.beam.renderOrder = 2; g.add(MK.beam); }
  // the drum lights' bulbs: tiny warm beads, not bright
  { const n = FAIRY.pts.length, im = no(new THREE.InstancedMesh(new THREE.SphereGeometry(0.0055, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n));
    FAIRY.pts.forEach((p, i) => { im.setMatrixAt(i, _m.makeTranslation(p[0], FY + p[1] - 0.004, p[2])); im.setColorAt(i, _c.setRGB(1, 0.62 + 0.08 * Math.sin(i * 1.7), 0.28)); }); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); g.add(im); MK.bulbs = im; MK.bulbC = MK.bulbs.material.color; } }

// ---------------------------------------------------------------- the lights: real ones, made here, then found or handed to their fixtures
const LS = {};
function light(id, u, y, v, col, i, r, halo, ha) { const w = APT.group.localToWorld(new THREE.Vector3(u, APT.fy + y, v)); TERR.anchor = 0; const L = addLight(w.x, w.y, w.z, col, i, r); L.apt = true;
  const h = halo ? addHalo(w.x, w.y, w.z, 0.5, halo, ha) : null; TERR.anchor = null; LS[id] = { L, h, u, y, v, i, col: new THREE.Color(col), done: false }; return L; }
/* (flatlights.js finds a fixture's lights by where they stand, when it builds; if it built before these were made, they're handed over here) */
function attach() { if (!LT.built) return; for (const id in LS) { const s = LS[id]; if (s.done) continue; const F = LT.byId[id]; s.done = true; if (!F) continue;
  let e = F.lights.find(l => l.L === s.L); if (!e) { e = { L: s.L, i0: s.i, c0: s.col.clone(), u: s.u, y: s.y, v: s.v }; F.lights.push(e); }
  if (s.h && !F.halos.some(x => x.h === s.h)) F.halos.push({ h: s.h, a0: s.h.a, c0: new THREE.Color(s.h.r, s.h.g, s.h.b) }); s.e = e; s.F = F; s.hx = F.halos.find(x => x.h === s.h); } }

// ---------------------------------------------------------------- the flat's glow, pulled in (2026-12-06, the owner: "too bloomy ... make it look real")
/* the bloom: the compositor's own strength (set from the look in core.js resize()) is kept, and scaled down while the camera's in the flat */
{ const u = compMat.uniforms.bloom; let v = u.value; Object.defineProperty(u, 'value', { get() { return S.indoor && APTU.aptOn.value > 0 && !S.vibeOut ? v * GLOW.bloomIn : v; }, set(x) { v = x; }, configurable: true }); }
function tighten() { if (GLOW.tight || !LT.built) return; GLOW.tight = true;
  for (const F of LT.fx) for (const h of F.halos) { h.a0 *= GLOW.haloK; h.h.size *= 0.7; }/* the halos round the lamps: smaller, fainter */
  APT.group.traverse(o => { const m = o.material; if (o.isPoints && m && m.isPointsMaterial && !o.userData.gTight) { o.userData.gTight = 1; m.size *= 0.65; } }); }/* (homefurn.js's halo points) */

// ---------------------------------------------------------------- build, then every frame
const CK = { g: 0, gT: 3 };
function build() { const g = APT.group, FY = APT.fy; if (!g) return false; GLOW.on = true; const t0 = performance.now();
  buildPlant(); buildCandle(); buildFairy(); buildSunLamp();
  const mat = new THREE.MeshPhongMaterial({ map: atlas(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5, shininess: 46, specular: 0x262626, emissive: 0x0c0a08 });
  mat.onBeforeCompile = sh => { sh.uniforms.uT = U.t; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSw;uniform float uT;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{float ph=position.x*7.0+position.z*5.0;transformed.x+=sin(uT*1.1+ph)*0.006*aSw;transformed.z+=sin(uT*0.83+ph*1.3)*0.004*aSw;transformed.y+=sin(uT*1.7+ph*0.7)*0.003*aSw;}'); };
  mat.customProgramCacheKey = () => 'aptglowatlas';
  const mesh = new THREE.Mesh(merge(PS), mat); mesh.userData.noFx = true; g.add(mesh); PS.length = 0; MK.mesh = mesh;
  buildGlows();
  // the lights: the moon's warm pool on the shelf, the wall and the window corner; the candle's on the table; the sun's in the corner; the drum lights' faint one
  light('livM', MOON.u, SH.y + 0.11, MOON.v - 0.03, 0xffc070, 0.85, 3.0, '#ffcf8a', 0.22);
  light('stuS', SUN.tgt[0] - SUN.dir.x * 0.5, SUN.tgt[1] - SUN.dir.y * 0.5, SUN.tgt[2] - SUN.dir.z * 0.5, 0xffa030, 0.8, 2.8);
  { const [pu, pv] = kat(0, 0.25); light('stuK', pu, 0.8, pv, 0xffa860, 0.18, 1.6).p = 0; }
  LS.stuK.L.dk = 1.6;
  console.info('[glow] the record corner, the candle, the drum corner:', Math.round(performance.now() - t0), 'ms'); return true; }
const nz = t => Math.sin(t * 1.7) * 0.5 + Math.sin(t * 2.9 + 1.3) * 0.3 + Math.sin(t * 5.3 + 0.4) * 0.2;
function update(dt) { dt = Math.min(dt, 0.05); const t = (U.t.value += dt); attach(); tighten();
  const fx = id => LT.byId && LT.byId[id], cur = F => F ? F.cur : 1, ta = (F, u) => { if (!F) return; u.uTc.value.copy(F.tc); u.uTa.value = F.tA; };
  // the moon: its colour moves through yellow, warm white and orange; the light follows it (a picked colour wins, flatlights.js)
  { const F = fx('livM'), s = LS.livM; MK.moonU.uOn.value = cur(F); ta(F, MK.moonU); if (s && s.e) { moonColJS(t, s.e.c0); if (s.hx) s.hx.c0.copy(s.e.c0); } }
  // the candle: a soft flicker, now and then a breath of air (the flame leans and dips), the light and its glow with it
  { const F = fx('dinK'); if ((CK.gT -= dt) < 0) { CK.g = 0.6 + Math.random() * 0.6; CK.gT = 4 + Math.random() * 9; CK.gs = Math.random() < 0.5 ? -1 : 1; } CK.g = Math.max(0, CK.g - dt * 0.9);
    const gu = Math.min(1, CK.g), f = 1 + 0.045 * Math.sin(t * 11.3) + 0.035 * Math.sin(t * 17.9 + 2) + 0.05 * nz(t * 1.3) - 0.18 * gu * (0.5 + 0.5 * Math.sin(t * 23));
    MK.flU.uF.value = f; MK.flU.uSw.value = 0.25 * nz(t * 0.9) + gu * CK.gs * (0.8 + 0.4 * Math.sin(t * 13)); MK.flU.uFh.value = 1 + 0.08 * nz(t * 2.1 + 3) - 0.12 * gu; MK.flU.uOn.value = cur(F); ta(F, MK.flU);
    if (F) { if (!CK.base) { CK.base = F.lights.map(l => { l.L.r = Math.max(l.L.r, 2.8); l.L.p = 2; return 1.0; }); CK.ha = F.halos.map(h => h.a0); } F.lights.forEach((l, i) => l.i0 = CK.base[i] * f); F.halos.forEach((h, i) => h.a0 = CK.ha[i] * (0.8 + 0.2 * f)); } }
  // the sun: yellow, orange, red, orange, yellow; the disc warm in the middle and redder to its rim
  { const F = fx('stuS'), p = sunP(t), s = LS.stuS; MK.sunU.uP.value = p; MK.sunU.uOn.value = cur(F); ta(F, MK.sunU); MK.beam.material.opacity = 0.03 * cur(F);
    sunColJS(p * 0.75 + 0.1, _c); if (s && s.e) s.e.c0.copy(_c); if (F && F.tA > 0) _c.lerp(F.tc, F.tA); MK.lens.material.color.copy(_c).multiplyScalar(0.25 + 0.75 * cur(F)); MK.beam.material.color.copy(_c); }
  // the drum lights: a gentle twinkle, never bright
  { const F = fx('stuK'), k = cur(F); _c.setRGB(1, 0.9, 0.75); if (F && F.tA > 0) _c.lerp(F.tc, F.tA); MK.bulbC.copy(_c).multiplyScalar(0.08 + 0.55 * k * (0.92 + 0.08 * Math.sin(t * 1.3))); } }
FURN.anim.push(dt => { if (!GLOW.on && !build()) return; update(dt); });
try { window.__mikoGlow = { GLOW, MK, LS }; } catch (e) {}
