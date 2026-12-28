// ============================================================================
//  The record player on the shelf by the window (2026-12-27, the owner: "make the vinyl record player more detailed. in the aparment in mikos life").
//  A walnut plinth on rubber feet, a brushed top plate, a heavy platter with its strobe dots, a record turning at 33, an S-shaped arm with its
//  weight, its rest and its lift, the pitch slider, the buttons and the smoked lid standing open. Three draws: the body, what turns, the lid.
//  Its own frame: x along the shelf, z toward the window, the front at -z.
// ============================================================================
import { THREE } from './core.js';
import { mergeParts } from './boats.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI, TAU = PI * 2, lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)), rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(lin);
const WALNUT = 0x7a4a2c, ALU = 0xc3c6ca, DARK = 0x1c1d20, STEEL = 0xdadde2, RUB = 0x121214, PX = -0.045, PZ = 0.005, R = 0.142, AX = 0.142, AZ = 0.098;/* PX PZ the spindle, AX AZ the arm's pivot */
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function body() {
  const L = [], P = (g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const k = rgb(c), n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set(k, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); L.push({ g, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)) }); return g; };
  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r), cyl = (a, b, h, n = 40) => new THREE.CylinderGeometry(a, b, h, n), lathe = (p, n = 72) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n);
  /* the feet, the plinth in walnut with its grain, a shadow gap, the plate */
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P(cyl(0.018, 0.021, 0.014), RUB, sx * 0.168, 0.007, sz * 0.128); P(cyl(0.0185, 0.0185, 0.005), STEEL, sx * 0.168, 0.0155, sz * 0.128); }
  { const g = P(box(0.4, 0.05, 0.32, 0.006), WALNUT, 0, 0.043, 0), p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.2 * Math.sin(p.getY(i) * 420 + Math.sin(p.getX(i) * 19) * 2.2); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
    for (let i = 0; i < 7; i++) P(new THREE.BoxGeometry(0.386, 0.0011 + (i % 3) * 0.0005, 0.0006), i % 2 ? 0x5a3520 : 0x94603c, 0.0, 0.025 + i * 0.0056 + Math.sin(i * 5) * 0.001, -0.1602); }
  P(box(0.392, 0.003, 0.312, 0.001), DARK, 0, 0.0692, 0); P(box(0.394, 0.006, 0.314, 0.0025), ALU, 0, 0.0735, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P(cyl(0.004, 0.004, 0.0016, 18), STEEL, sx * 0.187, 0.0772, sz * 0.147); P(new THREE.BoxGeometry(0.0055, 0.0004, 0.0009), DARK, sx * 0.187, 0.0782, sz * 0.147, 0, 0.6 * sx + sz, 0); }
  P(new THREE.TorusGeometry(R + 0.0065, 0.0016, 8, 96), 0x8d9197, PX, 0.0768, PZ, PI / 2);/* the ring it sits in */
  /* the arm: base, collar, post, gimbal, the S of the tube, the shell, the cartridge, the weight with its marks */
  P(lathe([[0, 0], [0.035, 0], [0.036, 0.003], [0.033, 0.008], [0.026, 0.009], [0.0255, 0.018], [0.018, 0.02], [0, 0.02]]), STEEL, AX, 0.0765, AZ); P(cyl(0.0265, 0.0265, 0.0035), DARK, AX, 0.0875, AZ); for (let i = 0; i < 20; i++) P(new THREE.BoxGeometry(0.0006, 0.0008, i % 5 ? 0.003 : 0.006), 0xf2f2ee, AX + Math.sin(i / 20 * TAU) * 0.0225, 0.0896, AZ + Math.cos(i / 20 * TAU) * 0.0225, 0, i / 20 * TAU);
  const arm = 0.108; P(cyl(0.0085, 0.0095, 0.018, 28), DARK, AX, 0.1, AZ); for (const s of [-1, 1]) { P(box(0.004, 0.022, 0.012, 0.0015), STEEL, AX + s * 0.0125, arm, AZ); P(cyl(0.003, 0.003, 0.004, 14), 0xc9a24a, AX + s * 0.0155, arm, AZ, 0, 0, PI / 2); } P(box(0.022, 0.012, 0.016, 0.003), DARK, AX, arm, AZ);
  /* the needle rests where the record has played a while: aim the arm there */
  const nx = PX + 0.072, nz = PZ - 0.062, dx = nx - AX, dz = nz - AZ, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, sx = -uz, sz = ux, at = (d, o, y) => new THREE.Vector3(AX + ux * d + sx * o, y, AZ + uz * d + sz * o);
  const curve = new THREE.CatmullRomCurve3([at(0.006, 0, arm), at(0.05, 0.0, arm), at(0.09, 0.011, arm - 0.001), at(0.13, 0.013, arm - 0.003), at(len - 0.045, 0.003, arm - 0.006), at(len - 0.022, 0, arm - 0.008)]); P(new THREE.TubeGeometry(curve, 60, 0.0032, 12), STEEL);
  const ya = Math.atan2(-ux, -uz), sh = at(len - 0.008, 0, arm - 0.0095); P(cyl(0.0052, 0.0052, 0.012, 22), DARK, ...at(len - 0.026, 0, arm - 0.0083).toArray(), PI / 2, ya, 0); P(box(0.0145, 0.0035, 0.032, 0.0015), DARK, sh.x, sh.y, sh.z, 0, ya); P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(len - 0.004, 0.006, sh.y), at(len + 0.002, 0.014, sh.y + 0.001), at(len + 0.008, 0.02, sh.y + 0.005)]), 14, 0.0012, 8), STEEL);
  P(box(0.0125, 0.0095, 0.019, 0.0015), 0xc8402f, sh.x, sh.y - 0.0065, sh.z, 0, ya); P(new THREE.ConeGeometry(0.0014, 0.0055, 8), 0xf0e6c8, ...at(len, 0, sh.y - 0.0128).toArray(), PI); for (const [o, c] of [[-0.004, 0xd23a3a], [-0.0014, 0xf0f0f0], [0.0014, 0x3aa35a], [0.004, 0x3a6ad2]]) P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(len - 0.021, o, sh.y - 0.004), at(len - 0.0235, o * 1.1, sh.y - 0.0075), at(len - 0.025, o * 0.6, sh.y - 0.003)]), 8, 0.0005, 5), c);
  P(cyl(0.0034, 0.0034, 0.05, 14), STEEL, ...at(-0.028, 0, arm).toArray(), PI / 2, ya, 0); P(lathe([[0, -0.013], [0.0135, -0.013], [0.0145, -0.011], [0.0145, 0.011], [0.0135, 0.013], [0, 0.013]], 40), 0x6a6d73, ...at(-0.038, 0, arm).toArray(), PI / 2, ya, 0); P(cyl(0.0149, 0.0149, 0.005, 40), DARK, ...at(-0.026, 0, arm).toArray(), PI / 2, ya, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = at(-0.026, Math.sin(a) * 0.015, arm + Math.cos(a) * 0.015); P(new THREE.BoxGeometry(0.0007, 0.0007, 0.0046), 0xf4f4f0, q.x, q.y, q.z, 0, ya); }
  /* its rest, the lift and its lever, the little dial against the skate */
  { const q = at(0.105, 0.052, 0); P(cyl(0.0032, 0.0042, 0.026, 16), STEEL, q.x, 0.089, q.z); P(new THREE.TorusGeometry(0.0052, 0.0014, 8, 18, PI * 1.3), DARK, q.x, 0.1065, q.z, 0, ya, PI * 0.85); }
  P(cyl(0.003, 0.003, 0.016, 14), STEEL, AX + 0.029, 0.088, AZ - 0.031); P(box(0.003, 0.003, 0.03, 0.001), STEEL, AX + 0.029, 0.0965, AZ - 0.043, 0.18); P(cyl(0.0075, 0.0075, 0.006, 30), DARK, AX + 0.034, 0.0795, AZ + 0.024); P(new THREE.BoxGeometry(0.0008, 0.0006, 0.006), 0xf4f4f0, AX + 0.034, 0.0828, AZ + 0.022);
  /* the front: start and stop, 33 and 45, the speed's slot with its marks and its knob, the lamp that lights the dots, the 45 hole piece */
  P(box(0.031, 0.006, 0.024, 0.002), DARK, -0.17, 0.0785, -0.13); P(box(0.027, 0.005, 0.02, 0.0018), 0xe4e6ea, -0.17, 0.0815, -0.13); for (const [x, c] of [[-0.142, 0xe4e6ea], [-0.126, 0x9a9da3]]) { P(box(0.0125, 0.004, 0.009, 0.0012), DARK, x, 0.0775, -0.1375); P(box(0.0105, 0.0045, 0.007, 0.001), c, x, 0.0793, -0.1375); }
  P(cyl(0.0095, 0.0105, 0.016, 28), DARK, -0.178, 0.0845, -0.092); P(cyl(0.0068, 0.0068, 0.001, 24), 0xff5a3a, -0.178, 0.0928, -0.092);
  P(box(0.024, 0.0014, 0.112, 0.0006), DARK, 0.172, 0.0771, -0.075); P(box(0.0032, 0.0008, 0.098, 0.0003), 0x050506, 0.172, 0.0782, -0.075); for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) P(new THREE.BoxGeometry(i % 6 ? 0.0035 : 0.006, 0.0004, 0.0006), 0xe8e8e4, 0.172 + s * 0.0072, 0.078, -0.12 + i * 0.0075); P(box(0.017, 0.007, 0.009, 0.0016), STEEL, 0.172, 0.0815, -0.068); P(new THREE.BoxGeometry(0.0145, 0.0004, 0.0009), 0xc8402f, 0.172, 0.0852, -0.068); P(new THREE.SphereGeometry(0.0016, 10, 8), 0x58e08a, 0.186, 0.0785, -0.075);
  P(lathe([[0.0035, 0], [0.019, 0], [0.019, 0.003], [0.008, 0.009], [0.0035, 0.009], [0.0035, 0]], 44), STEEL, 0.125, 0.0765, -0.128);
  /* the lid's two hinges */
  for (const s of [-1, 1]) { P(box(0.03, 0.018, 0.014, 0.003), DARK, s * 0.13, 0.077, 0.158); P(cyl(0.0045, 0.0045, 0.034, 18), STEEL, s * 0.13, 0.084, 0.162, 0, 0, PI / 2); }
  for (const s of [0, 1]) P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.08 + s * 0.012, 0.045, 0.16], [0.085 + s * 0.013, 0.04, 0.185], [0.1 + s * 0.02, 0.008, 0.188], [0.17 + s * 0.01, 0.003, 0.186]].map(q => new THREE.Vector3(...q))), 24, 0.0018, 7), s ? 0xb03030 : 0x202022);/* its two wires */
  return mergeParts(L);
}
/* what turns: the platter with its four rows of dots, the slip mat's edge, the record, its grooves and its label, the spindle */
function turning() {
  const N = 1024, top = tex(N, N, (x, w) => { const m = w / 2; x.fillStyle = '#d5d8dc'; x.fillRect(0, 0, w, w); x.translate(m, m); const k = m / R, disc = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, r * k, 0, TAU); x.fill(); };
    disc(0.1385, '#26262a'); disc(0.1375, '#0c0c0e'); for (let r = 0.1355; r > 0.0545; r -= 0.00042) { x.strokeStyle = `rgba(255,255,255,${0.025 + 0.05 * Math.abs(Math.sin(r * 5200) * Math.sin(r * 910))})`; x.lineWidth = 0.6; x.beginPath(); x.arc(0, 0, r * k, 0, TAU); x.stroke(); } for (const r of [0.1185, 0.101, 0.0865, 0.0715]) { x.strokeStyle = '#050506'; x.lineWidth = 3.4; x.beginPath(); x.arc(0, 0, r * k, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 0.8; x.beginPath(); x.arc(0, 0, r * k + 2.2, 0, TAU); x.stroke(); }
    /* the light lying across the grooves, turned with it only a little: soft enough to pass */const g = x.createConicGradient(0.3, 0, 0); for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, `rgba(255,255,255,${i % 4 === 2 ? 0.1 : 0})`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 0.1355 * k, 0, TAU); x.arc(0, 0, 0.0545 * k, 0, TAU, true); x.fill();
    disc(0.0505, '#e9b33a'); x.fillStyle = '#c8402f'; x.beginPath(); x.arc(0, 0, 0.0505 * k, 0, PI); x.fill(); x.strokeStyle = '#f7ecd0'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 0.046 * k, 0, TAU); x.stroke();
    /* a small paw, and lines of a track list too small to read */x.fillStyle = '#3a1c14'; x.beginPath(); x.ellipse(0, -0.024 * k, 34, 27, 0, 0, TAU); x.fill(); for (const [a, b] of [[-40, -29], [-15, -46], [15, -46], [40, -29]]) { x.beginPath(); x.ellipse(a, -0.024 * k + b, 11, 15, a * 0.012, 0, TAU); x.fill(); } x.fillStyle = '#f7ecd0'; for (let i = 0; i < 5; i++) x.fillRect(-60 + i * 5, 0.017 * k + i * 17, 120 - i * 10, 5);
    disc(0.0042, '#f4f4f2'); });
  const G = new THREE.Group(), side = tex(1024, 32, (x, w, h) => { x.fillStyle = '#aeb2b8'; x.fillRect(0, 0, w, h); x.fillStyle = '#25262a'; [[6, 90], [14, 84], [22, 96], [29, 78]].forEach(([y, n]) => { for (let i = 0; i < n; i++) x.fillRect(i / n * w, y - 2, w / n * 0.52, 4); }); });
  const mt = o => new THREE.MeshPhongMaterial({ shininess: 60, specular: 0x3a3a3a, emissive: 0xffffff, emissiveIntensity: 0.12, ...o }), disc = new THREE.Mesh(new THREE.CircleGeometry(R, 96).rotateX(-PI / 2), mt({ map: top, emissiveMap: top })); disc.position.y = 0.0145;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.003, 0.0145, 96, 1, true), mt({ map: side, emissiveMap: side })); rim.position.y = 0.00725; const pin = new THREE.Mesh(new THREE.CapsuleGeometry(0.0033, 0.011, 4, 14), mt({ color: 0xe0e3e8 })); pin.position.y = 0.0195; G.add(disc, rim, pin); return { G, disc };
}
export function deck(group, u, y, v) {
  const g = new THREE.Group(); g.name = 'flatdeck'; g.position.set(u, y, v);
  const b = new THREE.Mesh(body(), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0x4a4a4a })); b.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.12;'); }; b.material.customProgramCacheKey = () => 'flatdeck'; g.add(b);
  const T = turning(); T.G.position.set(PX, 0.0768, PZ); g.add(T.G); const base = new THREE.Matrix4(), rot = new THREE.Matrix4(); let ok = false;
  T.disc.onBeforeRender = () => { if (!ok) { base.copy(T.disc.matrixWorld); T.disc.matrixAutoUpdate = T.disc.matrixWorldAutoUpdate = false; ok = true; } T.disc.matrixWorld.multiplyMatrices(base, rot.makeRotationY(-performance.now() / 1000 * TAU * 33.333 / 60 % TAU)); };
  /* the lid: smoked, standing open */
  const lid = new THREE.Group(), clear = new THREE.MeshPhongMaterial({ color: 0x3a4048, transparent: true, opacity: 0.2, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false }), W = 0.392, D = 0.312, H = 0.055, pl = [[W, 0.003, D, 0, H, -D / 2], [W, H, 0.003, 0, H / 2, -D], [W, H, 0.003, 0, H / 2, 0], [0.003, H, D, -W / 2, H / 2, -D / 2], [0.003, H, D, W / 2, H / 2, -D / 2]].map(([a, c, d, x, q, z]) => ({ g: new THREE.BoxGeometry(a, c, d), m: new THREE.Matrix4().makeTranslation(x, q, z) }));
  for (const p of pl) { const n = p.g.attributes.position.count; p.g.deleteAttribute('uv'); p.g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); } const lm = new THREE.Mesh(mergeParts(pl), clear); lm.renderOrder = 2; lid.add(lm); lid.position.set(0, 0.079, 0.16); lid.rotation.x = 1.2; g.add(lid);
  group.add(g); g.updateMatrixWorld(true); return g;
}
