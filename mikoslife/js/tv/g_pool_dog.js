// ============================================================================
//  The Deep End's dog (g_pool.js): Miko gone wrong. A greyhound far taller than you, starved to skin over bone: a sickly grey-pink
//  hide (a generated texture: mottling, veins, sores, the last tufts of fur, dirt) with her fawn faint in patches, an old scar down
//  her flank and one over an eye; ribs, spine knobs, shoulder blades, pelvis and hip bones standing out. Legs, neck and tail are
//  tubes of skin rebuilt every frame through their joints, ending in knuckled paws with long claws. A long skull, the brow bone and
//  cheekbones showing, small sunk yellowed eyes that only glint; a jaw too long, lips pulled back off wet gums, too many teeth.
//  It moves wrong: out of step, some lifts far too high, dead still for a moment mid-stride, a knee now and then bending backwards,
//  the head turning almost all the way round and tilting over, the jaw twitching; crawling low and fast when it comes, sunk behind
//  the walls with only its head over them while it watches.
//  makeDog(S) → { root, pos, vel, yaw, head, hp, neck, eyes, open, hang, update(dt, E), scare(cam, k), place(x, z, yaw, E), faceOnly };
//  E = { target, ground(x, z), step(foot, i), t, alert, charge, stalk }. Draws: torso, skin tubes, paws, skull, its wet mouth, jaw, wet jaw, glints.
// ============================================================================
import { THREE, LP } from './ps1.js';

const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const _t0 = new THREE.Vector3(), _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3(), _h0 = new THREE.Vector3(), _h1 = new THREE.Vector3(), _h2 = new THREE.Vector3(), _h3 = new THREE.Vector3(), _e = new THREE.Euler();
const SKIN = 0xb4a29e, FAWN = 0x9c8068, CREAM = 0xc8bab2, SCAR = 0xd8aca4, WET = 0x48181a, RAG = 0x5e5a54, GUM = 0x3c1416, MOUTH = 0x24100f, TOOTH = 0xe2d8bc, CLAW = 0x2e2824, SOCK = 0x302824;
const K1 = new THREE.Color(), K2 = new THREE.Color();
const lerpT = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t), ang = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
const tab = (T, t) => { if (t <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (t <= T[k][0]) { const a = T[k - 1], b = T[k]; return lerpT(a[1], b[1], sm((t - a[0]) / (b[0] - a[0]))); } return T[T.length - 1][1]; };
const bump = (a, b, c) => { const d = Math.max(0, 1 - Math.hypot(a, b, c)); return d * d; };
const noise = (x, y, z) => Math.sin(x * 3.1 + y * 1.7) * Math.sin(z * 2.3 - x * 1.3) + .5 * Math.sin(y * 4.7 + z * 3.9);
let SEED = 7; const rnd = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647;
// the hide: a texture over the painted colours: mottled grey and raw pink, veins, sores, tufts of what fur is left, dirt (tileable)
let SKT = null; function skinTex() { if (SKT) return SKT; const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); SEED = 11;
  g.fillStyle = '#e4dcd8'; g.fillRect(0, 0, N, N); const wrap = f => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) f(ox, oy); };
  const blot = (x, y, r, c, a) => wrap((ox, oy) => { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, c.replace('A', a)); gr.addColorStop(1, c.replace('A', 0)); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); });
  for (let i = 0; i < 160; i++) blot(rnd() * N, rnd() * N, 10 + rnd() * 50, rnd() < .5 ? 'rgba(214,160,160,A)' : 'rgba(150,150,148,A)', .25 + rnd() * .3);/* mottling */
  for (let i = 0; i < 40; i++) blot(rnd() * N, rnd() * N, 30 + rnd() * 70, 'rgba(96,78,58,A)', .18 + rnd() * .2);/* dirt */
  g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.28; const w = .8 + rnd() * 1.8; g.strokeStyle = `rgba(110,96,140,${.35 + rnd() * .3})`;/* veins */
    for (let k = 0; k < 40; k++) { const nx = x + Math.cos(a) * 6, ny = y + Math.sin(a) * 6; wrap((ox, oy) => { g.lineWidth = w * (1 - k / 50); g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(nx + ox, ny + oy); g.stroke(); }); x = nx; y = ny; a += (rnd() - .5) * .9; if (rnd() < .06) { const sx = x, sy = y; let b = a + (rnd() < .5 ? 1 : -1) * .9; for (let m = 0; m < 10; m++) { const qx = x + Math.cos(b) * 5, qy = y + Math.sin(b) * 5; g.lineWidth = w * .5; g.beginPath(); g.moveTo(x, y); g.lineTo(qx, qy); g.stroke(); x = qx; y = qy; b += (rnd() - .5) * .8; } x = sx; y = sy; } } }
  for (let i = 0; i < 18; i++) { const x = rnd() * N, y = rnd() * N, r = 4 + rnd() * 11; blot(x, y, r * 2.2, 'rgba(200,120,110,A)', .5); blot(x, y, r, 'rgba(60,14,12,A)', .95); blot(x - r * .2, y - r * .2, r * .35, 'rgba(150,140,90,A)', .6); }/* sores */
  for (let i = 0; i < 70; i++) { const x = rnd() * N, y = rnd() * N, a = rnd() * 6.28; g.strokeStyle = `rgba(84,76,70,${.5 + rnd() * .4})`; g.lineWidth = 1; for (let k = 0; k < 14; k++) { const b = a + (rnd() - .5) * .6, l = 4 + rnd() * 9, px = x + (rnd() - .5) * 10, py = y + (rnd() - .5) * 10; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); g.stroke(); } }/* tufts */
  g.fillStyle = '#e4dcd8'; g.fillRect(0, 0, 3, 3);/* (texel 0,0: plain, for parts without uvs) */
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return SKT = t; }
const uvScale = (g, a, b) => { const uv = g.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); return g; };
const paint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { f(p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = K1.r; c[i * 3 + 1] = K1.g; c[i * 3 + 2] = K1.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
// merge non-indexed position / normal / colour
function merge(gs) { let n = 0; const ng = gs.map(g => { g = g.index ? g.toNonIndexed() : g; n += g.attributes.position.count; return g; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of ng) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeBoundingSphere(); return g; }

// ---------------------------------------------------------------- the torso: a profile from rump (u -1) to chest (u 1): half-width, half-height, centre height
const PROF = [[-1, .4, .44, .2], [-.68, .46, .5, .18], [-.3, .24, .3, .4], [.1, .4, .66, .04], [.5, .48, .96, -.22], [.84, .44, .72, -.04], [1, .34, .5, .12]];
const prof = u => { for (let k = 1; k < PROF.length; k++) if (u <= PROF[k][0]) { const a = PROF[k - 1], b = PROF[k], s = sm((u - a[0]) / (b[0] - a[0])); return [lerpT(a[1], b[1], s), lerpT(a[2], b[2], s), lerpT(a[3], b[3], s)]; } return PROF[PROF.length - 1].slice(1); };
function torsoGeo() { const g = new THREE.SphereGeometry(1, 56, 32); g.rotateX(Math.PI / 2); const p = g.attributes.position, HL = 2.6, WK = 1.3, sh = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = p.getZ(i), [rw, rh, cy] = prof(u), ax = Math.abs(x);
    const ribZ = u > -.12 && u < .8 && y < .72 && y > -.8, rib = ribZ ? Math.pow(Math.max(0, Math.cos(u * 17 * Math.PI)), 6) : 0, sp = y > .84 ? Math.pow(Math.max(0, Math.cos(u * 26 * Math.PI)), 8) * (y - .84) * 6.25 : 0;
    const hip = bump((u + .7) * 3, (ax - .78) * 3, (y - .52) * 3), blade = bump((u - .56) * 2.6, (ax - .62) * 3, (y - .62) * 3), crest = bump((u + .78) * 4, (ax - .42) * 4, (y - .8) * 4), kr = 1 + rib * .11 + hip * .5 + blade * .24 + crest * .3;
    p.setXYZ(i, x * rw * kr * WK, (y * rh * kr + cy + sp * .2) * WK, u * HL); sh[i] = (ribZ ? (rib < .25 ? .6 : 1.08) : 1) * (1 + hip * .25 + blade * .15 + sp * .3) * (y < -.6 ? .84 : 1); }
  paint(g, (X, Y, Z, i) => { const u = Z / 2.6, nz = noise(X, Y, Z); K1.set(SKIN);
    if (Y > .3) K1.lerp(K2.set(FAWN), .38 * sm(Math.min(1, (Y - .3) * 1.4)) * (nz > -.2 ? 1 : .3));/* the fawn saddle, faint and broken */
    if (Y < -.1 && u > -.05) K1.lerp(K2.set(CREAM), .55);/* the cream chest */
    const rag = .14 * Math.sin(u * 37 + X * 7) + .1 * Math.sin(u * 83 - X * 17); if (u > .05 && u < .5 && Y > .55 + rag) K1.lerp(K2.set(RAG), .8 + .2 * Math.sin(u * 61));/* what's left of the sweater */
    if (Math.abs(Y - .35 - Z * .12) < .035 && X > 0 && u > .1 && u < .6) K1.lerp(K2.set(SCAR), .85);/* an old scar down her flank */
    K1.multiplyScalar(sh[i] * (.94 + nz * .04)); });
  g.computeVertexNormals(); return uvScale(g, 3, 4); }

// ---------------------------------------------------------------- the skin tubes: rings through Catmull-Rom points, the radius eased between them; rebuilt each frame
function tubes(defs) { let nv = 0; for (const d of defs) { d.off = nv; nv += d.n * d.s; }
  const g = new THREE.BufferGeometry(), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = [];
  for (const d of defs) { for (let i = 0; i < d.n - 1; i++) for (let j = 0; j < d.s; j++) { const a = d.off + i * d.s + j, b = d.off + i * d.s + (j + 1) % d.s; I.push(a, b, a + d.s, b, b + d.s, a + d.s); }
    for (let i = 0; i < d.n; i++) for (let j = 0; j < d.s; j++) { d.col(i / (d.n - 1), j / d.s); const k = (d.off + i * d.s + j) * 3; C[k] = K1.r; C[k + 1] = K1.g; C[k + 2] = K1.b; } }
  g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const UV = new Float32Array(nv * 2); for (const d of defs) for (let i = 0; i < d.n; i++) for (let j = 0; j < d.s; j++) { const k = (d.off + i * d.s + j) * 2; UV[k] = j / d.s; UV[k + 1] = i / (d.n - 1) * (d.uvL || 3); } g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  const cen = Array.from({ length: 48 }, () => new THREE.Vector3()), rad = new Float32Array(48), T = new THREE.Vector3(), Nr = new THREE.Vector3(), B = new THREE.Vector3(), v = new THREE.Vector3();
  g.userData.set = (d, pts, rs) => { const n = d.n, m = pts.length;
    for (let i = 0; i < n; i++) { const u = i / (n - 1) * (m - 1), k = Math.min(m - 2, Math.floor(u)), f = u - k, p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(m - 1, k + 2)], f2 = f * f, f3 = f2 * f;
      cen[i].set(.5 * (2 * p1.x + (-p0.x + p2.x) * f + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * f2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * f3),
        .5 * (2 * p1.y + (-p0.y + p2.y) * f + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * f2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * f3),
        .5 * (2 * p1.z + (-p0.z + p2.z) * f + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * f2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * f3)); rad[i] = lerpT(rs[k], rs[k + 1], sm(f)); }
    for (let i = 0; i < n; i++) { T.subVectors(cen[Math.min(n - 1, i + 1)], cen[Math.max(0, i - 1)]).normalize();
      if (i === 0) { Nr.crossVectors(T, Math.abs(T.y) < .9 ? UP : v.set(1, 0, 0)).normalize(); } else { Nr.addScaledVector(T, -Nr.dot(T)).normalize(); }
      B.crossVectors(T, Nr); for (let j = 0; j < d.s; j++) { const a = j / d.s * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = (d.off + i * d.s + j) * 3;
        v.copy(Nr).multiplyScalar(ca).addScaledVector(B, sa); N[k] = v.x; N[k + 1] = v.y; N[k + 2] = v.z; P[k] = cen[i].x + v.x * rad[i]; P[k + 1] = cen[i].y + v.y * rad[i]; P[k + 2] = cen[i].z + v.z * rad[i]; } } };
  g.userData.done = () => { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  return g; }

// ---------------------------------------------------------------- the head: a long narrow skull (forward +z, cranium centre at 0), its jaw on a pivot
const SW = [[0, .19], [.14, .29], [.34, .26], [.5, .165], [.74, .11], [.94, .075], [1, .035]], SH = [[0, .22], [.14, .29], [.34, .24], [.5, .17], [.74, .13], [.94, .1], [1, .05]], SY = [[0, .03], [.34, .03], [.5, -.02], [1, -.07]];
const Z0 = -.45, ZL = 1.95, zAt = t => Z0 + t * ZL;
export const EYE = [.19, .085, zAt(.36)];
function skullGeo() { const g = new THREE.SphereGeometry(1, 40, 26); g.rotateX(Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = (p.getZ(i) + 1) / 2, w = tab(SW, t), h = tab(SH, t), cy = tab(SY, t);
    let yy = y * h * (y < 0 && t > .38 ? .55 : 1) + cy, xx = x * w; const brow = bump((t - .31) * 6, (Math.abs(xx) - .14) * 6, (yy - .17) * 7); yy += brow * .1; xx *= 1 + brow * .18;/* the brow bone */
    const cheek = bump((t - .42) * 5, (Math.abs(xx) - w * .9) * 6, (yy + .02) * 8), temple = bump((t - .2) * 6, (Math.abs(xx) - .2) * 5, (yy - .05) * 6); xx *= 1 + cheek * .3 - temple * .16;/* cheekbones out, temples sunk */
    const ex = Math.abs(xx) - EYE[0], sock = bump(ex * 7, (yy - EYE[1]) * 8, (zAt(t) - EYE[2]) * 6); xx *= 1 - sock * .22; p.setXYZ(i, xx, yy, zAt(t)); }
  paint(g, (X, Y, Z) => { const t = (Z - Z0) / ZL, nz = noise(X * 3, Y * 3, Z * 3); K1.set(SKIN); if (Y > .12 && t < .5) K1.lerp(K2.set(FAWN), .45 * (nz > -.3 ? 1 : .4));
    if (t > .42) K1.lerp(K2.set(CREAM), .6); const sock = bump((Math.abs(X) - EYE[0]) * 7, (Y - EYE[1]) * 7, (Z - EYE[2]) * 5); K1.lerp(K2.set(SOCK), Math.min(1, sock * 2.2));
    if (t > .93 && Y > -.1) K1.set(0x161210); const lip = tab(SY, t) - tab(SH, t) * .42; if (t > .36 && Y < lip + .05) K1.set(Y < lip ? WET : GUM);/* the lips pulled back off the gums */
    if (Math.abs(Z - EYE[2] - .1 + X * 1.6) < .03 && X > 0 && Y > 0) K1.lerp(K2.set(SCAR), .9);/* the scar over one eye */
    if (Y > .1 && Math.abs(X) < .12) K1.multiplyScalar(1.08); else if (cheekSh(X, Y, t)) K1.multiplyScalar(.7); K1.multiplyScalar(.96 + nz * .04); });
  g.computeVertexNormals(); uvScale(g, 2, 2);
  // small folded ears laid back, small sunk eyes (yellowed, a dark iris); in the wet mesh: the gums and too many teeth, uneven, crowded, crooked
  const L = LP({ jitter: 0 }), W = LP({ jitter: 0 }); SEED = 23; for (const s of [-1, 1]) { L.sph(s * .14, .23, -.24, .11, .04, .26, 0x6e5a50, .1, s * .3, s * .25).sph(s * .16, .22, -.34, .08, .035, .15, 0x5a4840, .05, s * .4, s * .3);
    L.sph(s * (EYE[0] - .03), EYE[1], EYE[2], .095, .062, .085, 0xb4a884).sph(s * (EYE[0] - .01), EYE[1], EYE[2] + .025, .05, .048, .035, 0x140c08);
    W.sph(s * tab(SW, .66) * .86, tab(SY, .66) - tab(SH, .66) * .5, zAt(.66), .07, .1, ZL * .62, GUM);
    for (let k = 0; k < 15; k++) { const t = .4 + k * .039 + rnd() * .012, z = zAt(t), w = tab(SW, t) * (.84 + rnd() * .08), y = tab(SY, t) - tab(SH, t) * .5, len = k === 6 ? .2 : .03 + rnd() * rnd() * .14; W.cyl(s * w, y - len, z, .012 + rnd() * .016, len, k % 4 === 3 ? 0xb8a880 : TOOTH, 5, 0, Math.PI + (rnd() - .5) * .5, (rnd() - .5) * .5); } }
  W.sph(0, tab(SY, .7) - tab(SH, .7) * .45, zAt(.7), .26, .07, ZL * .5, GUM);
  return [merge([g, L.geo()]), W.geo()]; }
const cheekSh = (X, Y, t) => t > .36 && t < .55 && Y < -.02 && Y > -.12 && Math.abs(X) > .12;
function jawGeo() { const g = new THREE.SphereGeometry(1, 28, 16); g.rotateX(Math.PI / 2); const p = g.attributes.position, JW = [[0, .16], [.4, .12], [.8, .075], [1, .04]], JH = [[0, .085], [.5, .06], [1, .04]];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = (p.getZ(i) + 1) / 2; p.setXYZ(i, x * tab(JW, t), y * tab(JH, t) * (y > 0 ? .5 : 1), t * JL); }
  paint(g, (X, Y, Z) => { K1.set(Y > .01 ? MOUTH : CREAM); if (Y > -.015 && Math.abs(X) > tab(JW, Z / JL) * .62) K1.set(WET); if (Y < -.02) K1.multiplyScalar(.8); }); g.computeVertexNormals(); uvScale(g, 1, 2);
  const W = LP({ jitter: 0 }); SEED = 41; for (const s of [-1, 1]) { W.sph(s * .08, .02, JL * .55, .05, .06, JL * .8, GUM); for (let k = 0; k < 16; k++) { const t = .22 + k * .047 + rnd() * .01, z = t * JL, w = tab(JW, t) * (.8 + rnd() * .1), len = k === 6 ? .17 : .025 + rnd() * rnd() * .12; W.cyl(s * w, .015, z, .011 + rnd() * .015, len, k % 5 === 2 ? 0xb8a880 : TOOTH, 5, 0, (rnd() - .5) * .5, (rnd() - .5) * .5); } }
  W.sph(0, .012, JL * .46, .14, .03, JL * .58, 0x5a2228);/* the tongue */
  return [g, W.geo()]; }
const JL = 1.55;
// a paw: knuckles, pads, long dark claws (toes forward +z, the foot point at its heel)
function pawGeo() { const L = LP({ jitter: 0 }); L.sph(0, .07, .08, .26, .14, .3, SKIN);
  for (let k = 0; k < 4; k++) { const x = (k - 1.5) * .065, z = .2 + (k === 1 || k === 2 ? .05 : 0); L.sph(x, .1, z, .075, .12, .1, 0xc4bcb2).sph(x, .05, z + .06, .065, .07, .09, 0xa89e94).cyl(x, -.07, z + .12, .018, .26, CLAW, 5, 0, Math.PI / 2 + .45); }
  const g = L.geo(); g.scale(1.5, 1.5, 1.5); return g; }

export function makeDog(S) { const root = new THREE.Group(), mat = S.mat({ vc: true, rough: .62, map: skinTex() }), wet = S.mat({ vc: true, rough: .3 }), body = new THREE.Group(); root.add(body); body.scale.set(.8, .92, 1.08);/* (starved thinner, drawn out longer) */
  const torso = new THREE.Mesh(torsoGeo(), mat); body.add(torso);
  // the tubes: four legs, the neck, the tail
  const legCol = (t, a) => { K1.set(SKIN); if (t < .42) K1.lerp(K2.set(FAWN), .28 * (Math.sin(a * 6.28 * 2 + t * 9) > 0 ? 1 : .4)); if (t > .86) K1.lerp(K2.set(0x857a70), (t - .86) * 5); K1.multiplyScalar(1 - .16 * bump((t - .5) * 18, 0, 0) - .1 * bump((t - .8) * 20, 0, 0)); };
  const defs = [0, 1, 2, 3].map(() => ({ n: 36, s: 10, col: legCol, uvL: 5 })).concat([{ n: 26, s: 12, col: (t) => { K1.set(SKIN).lerp(K2.set(FAWN), .22 * Math.max(0, Math.sin(t * 9))); } }, { n: 16, s: 7, col: () => { K1.set(SKIN).multiplyScalar(.94); } }]);
  const tg = tubes(defs), skin = new THREE.Mesh(tg, mat); skin.frustumCulled = false; root.add(skin);
  const paws = new THREE.InstancedMesh(pawGeo(), mat, 4); paws.frustumCulled = false; root.add(paws);
  const head = new THREE.Group(); root.add(head); const [sk, skW] = skullGeo(); head.add(new THREE.Mesh(sk, mat), new THREE.Mesh(skW, wet));
  const jaw = new THREE.Group(); jaw.position.set(0, tab(SY, .3) - tab(SH, .3) * .55, zAt(.26)); head.add(jaw); const [jg, jW] = jawGeo(); jaw.add(new THREE.Mesh(jg, mat), new THREE.Mesh(jW, wet));
  const eyeM = S.mat({ lit: 0, color: 0xffffff, noFog: true });/* (the eyes show through the dark and the haze) */ eyeM.color.setRGB(5, 4.8, 4.2); const EG = LP({ jitter: 0 }); for (const s of [-1, 1]) EG.sph(s * (EYE[0] - .006), EYE[1] + .012, EYE[2] + .036, .018, .018, .012, 0xffffff); head.add(new THREE.Mesh(EG.geo(), eyeM));/* (just the glint off wet eyes) */
  head.scale.setScalar(1.25);
  // the legs: hip and rest spot of the foot in the body's frame (x out, z forward), the side, front or rear
  const LEGS = [[-.5, -.15, 1.75, -2.4, 3.1], [.5, -.15, 1.75, 2.4, 3.1], [-.48, -.05, -1.95, -2.3, -2.9], [.48, -.05, -1.95, 2.3, -2.9]].map(([hx, hy, hz, fx, fz], i) => ({ hip: new THREE.Vector3(hx, hy, hz), hin: new THREE.Vector3(hx * .3, hy + .3, hz), rest: new THREE.Vector3(fx, 0, fz), side: Math.sign(hx), front: i < 2,
    f: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), inv: 0, sw: -1, dur: .4, h: 1, stride: 1.6, cool: i * .2, cur: new THREE.Vector3(), P: Array.from({ length: 7 }, () => new THREE.Vector3()) }));
  const A = 3.4, B = 3.6, ANK = .8, BH = 4.3, LR = [.42, .3, .12, .15, .065, .1, .075], NP = Array.from({ length: 5 }, () => new THREE.Vector3()), NR = [.6, .38, .2, .17, .15], TP = Array.from({ length: 5 }, () => new THREE.Vector3()), TR = [.22, .13, .08, .05, .025];
  const D = { root, body, head, jaw, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, by: BH, pitch: 0, roll: 0, hy: 0, hYaw: 0, hPitch: 0, tilt: 0, tiltT: 3, tiltW: 0, hang: 1, jy: 0, jt: 0, jr: 0, still: 0, stillT: 4, jj: 0, low: 0, open: .12, scareK: 0, legs: LEGS,
    hp: new THREE.Vector3(), neck: new THREE.Vector3(), eyes: new THREE.Vector3(), placed: false };
  const toW = (v, out) => out.copy(v).applyMatrix4(body.matrixWorld);
  const rest = (L, out) => { const c = Math.cos(D.yaw), s = Math.sin(D.yaw); out.set(D.pos.x + L.rest.x * c + L.rest.z * s, 0, D.pos.z - L.rest.x * s + L.rest.z * c); return out; };
  // place it all at once (a new maze): feet planted round the body
  D.place = (x, z, yaw, E) => { D.pos.set(x, 0, z); D.yaw = yaw; D.vel.set(0, 0, 0); for (const L of LEGS) { rest(L, L.f); L.f.y = E.ground(L.f.x, L.f.z); L.cur.copy(L.f); L.sw = -1; } D.hy = 0; D.placed = false; };
  D.update = (dt, E) => { const sp = Math.hypot(D.vel.x, D.vel.z);
    // dead still now and then, all of it, mid-step: it keeps going underneath and jumps on when it moves again
    if (!(D.scareK > 0) && (D.stillT -= dt) < 0) { D.stillT = 2.5 + Math.random() * 7; D.still = .2 + Math.random() * (E.charge ? .3 : .8); }
    if (D.still > 0 && !(D.scareK > 0)) { D.still -= dt; D.pos.x += D.vel.x * dt; D.pos.z += D.vel.z * dt; return; }
    if (sp > .05) { const want = Math.atan2(D.vel.x, D.vel.z); D.yaw += ang(want - D.yaw) * Math.min(1, dt * (sp > 3 ? 4 : 2.2)); }
    D.pos.x += D.vel.x * dt; D.pos.z += D.vel.z * dt;
    // the feet: each on its own clock; a planted foot lifts when its rest spot has run too far from it
    let swing = 0; for (const L of LEGS) if (L.sw >= 0) swing++;
    const fwdX = sp > .05 ? D.vel.x / sp : Math.sin(D.yaw), fwdZ = sp > .05 ? D.vel.z / sp : Math.cos(D.yaw);
    LEGS.forEach((L, i) => { if (L.sw >= 0) { L.sw += dt / L.dur; const k = Math.min(1, L.sw), e = k * k * (3 - 2 * k); L.cur.lerpVectors(L.from, L.to, e); L.cur.y += Math.sin(Math.PI * Math.min(1, k * 1.15)) * L.h;
        if (k >= 1) { L.sw = -1; L.f.copy(L.to); L.cur.copy(L.f); L.cool = .05 + Math.random() * .22; E.step(L.f, i); } return; }
      L.cool -= dt; rest(L, _a); _a.x += fwdX * Math.min(sp, 6) * .42; _a.z += fwdZ * Math.min(sp, 6) * .42; const d = Math.hypot(_a.x - L.f.x, _a.z - L.f.z);
      const twitch = sp < .1 && Math.random() < dt * .35, far = d > 4.4;
      if ((d > L.stride && swing < 2 && L.cool <= 0) || far || (twitch && swing === 0)) { swing++; L.from.copy(L.f); L.to.set(_a.x + fwdX * L.stride * .35, 0, _a.z + fwdZ * L.stride * .35); L.to.y = E.ground(L.to.x, L.to.z);
        L.dur = (E.charge ? .14 + Math.random() * .3 : .3 + Math.random() * .3) / Math.max(.8, Math.min(2.4, sp / 2.4)); L.h = twitch ? 1.6 + Math.random() : .7 + Math.random() * (Math.random() < .2 ? 2.2 : .9); L.stride = 1.2 + Math.random() * 1.5; L.sw = 0; } });
    // the body: over its feet, sagging while legs swing, pitched with the ground, a shiver
    let fy = 0, ry = 0; for (let i = 0; i < 4; i++) { const y = LEGS[i].sw >= 0 ? LEGS[i].from.y : LEGS[i].f.y; if (i < 2) fy += y / 2; else ry += y / 2; }
    D.low += ((E.charge ? 1.9 : E.stalk ? 2.3 : 0) - D.low) * Math.min(1, dt * 3); const wantY = (fy + ry) / 2 + BH - D.low - swing * .12 + Math.sin(E.t * 1.3) * .08;/* (crawling low and fast at you; sunk behind the walls while it watches) */ D.by += (wantY - D.by) * Math.min(1, dt * 5); D.pitch += ((ry - fy) / 3.4 - D.pitch) * Math.min(1, dt * 4);
    D.roll = Math.sin(E.t * 2.3) * .03 + (LEGS[0].sw >= 0 || LEGS[2].sw >= 0 ? .05 : 0) - (LEGS[1].sw >= 0 || LEGS[3].sw >= 0 ? .05 : 0);
    body.position.set(D.pos.x, D.by + (Math.random() - .5) * .015, D.pos.z); body.rotation.set(D.pitch, D.yaw, D.roll, 'YXZ'); body.updateMatrixWorld(true);
    // the legs: the knee high and out (a pole up and to the side), the ankle above the foot; skin through them, a paw at the end
    LEGS.forEach((L, li) => { const hip = toW(L.hip, _a), foot = L.cur, side = _p.set(Math.cos(D.yaw) * L.side, 0, -Math.sin(D.yaw) * L.side);
      _b.set(foot.x - side.x * .25, foot.y + ANK, foot.z - side.z * .25);
      _d.subVectors(_b, hip); let d = _d.length(); const dir = _d.divideScalar(d || 1); d = Math.max(Math.abs(A - B) + .05, Math.min(A + B - .05, d)); const al = (A * A - B * B + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A * A - al * al));
      if (L.inv > 0) L.inv -= dt; else if (Math.random() < dt * .05) L.inv = .8 + Math.random() * 2.2;/* now and then a knee bends the wrong way */
      if (L.inv > 0) _c.copy(side).multiplyScalar(.3).addScaledVector(UP, -1.2).add(_s.set(Math.sin(D.yaw), 0, Math.cos(D.yaw)).multiplyScalar(L.front ? -.9 : .9));
      else _c.copy(side).multiplyScalar(.8).addScaledVector(UP, 1.3).add(_s.set(Math.sin(D.yaw), 0, Math.cos(D.yaw)).multiplyScalar(L.front ? .5 : -.5)); _c.addScaledVector(dir, -_c.dot(dir)).normalize();
      const P = L.P; toW(L.hin, P[0]); P[1].copy(hip); P[3].copy(_c).multiplyScalar(h).addScaledVector(dir, al).add(hip); P[5].copy(hip).addScaledVector(dir, d); P[2].lerpVectors(P[1], P[3], .5); P[4].lerpVectors(P[3], P[5], .5); P[6].set(foot.x, foot.y + .12, foot.z);
      tg.userData.set(defs[li], P, LR);
      const fa = Math.atan2(side.x * .6 + Math.sin(D.yaw) * (L.front ? .8 : -.3), side.z * .6 + Math.cos(D.yaw) * (L.front ? .8 : -.3));
      _m.compose(_s.set(foot.x, foot.y, foot.z), _q.setFromEuler(_e.set(0, fa, 0)), _d.set(1, 1, 1)); paws.setMatrixAt(li, _m); });
    paws.instanceMatrix.needsUpdate = true;
    // the neck to a head that keeps its own level, turned to the target; the tail hanging between the hind legs
    const N0 = toW(_p.set(0, .75, 2.45), D.neck), fx = Math.sin(D.yaw), fz = Math.cos(D.yaw);
    // the head: hanging low while it roams, snapped up the moment it knows; twitching (more when it runs at you)
    const al = E.alert ? 1 : 0; D.hang += ((1 - al) - D.hang) * Math.min(1, dt * (al ? 14 : .7));
    if ((D.jt -= dt) < 0) { D.jt = E.charge ? .08 + Math.random() * .25 : sp < .1 ? .3 + Math.random() * 1.6 : .8 + Math.random() * 2; D.jy = (Math.random() - .5) * (E.charge ? .6 : .4); D.jr = (Math.random() - .5) * (E.charge ? .7 : .5); }
    D.jy *= 1 - Math.min(1, dt * 10); D.jr *= 1 - Math.min(1, dt * 8);
    if (!(D.scareK > 0)) { _a.set(N0.x + fx * (2.1 - D.hang * .5), 0, N0.z + fz * (2.1 - D.hang * .5)); const ty = N0.y + .7 - D.hang * 2 - (E.charge ? 1.2 : 0) + (E.stalk ? 2.1 : 0) + Math.sin(E.t * .9) * .1;/* (low and forward when it comes) */ if (!D.placed) { D.hp.set(_a.x, ty, _a.z); D.hy = ty; D.placed = true; }
      D.hp.x += (_a.x - D.hp.x) * Math.min(1, dt * 6); D.hp.z += (_a.z - D.hp.z) * Math.min(1, dt * 6); D.hy += (ty - D.hy) * Math.min(1, dt * (al ? 16 : 1.2)); D.hp.y = D.hy;
      const T = E.target; let wy = D.yaw, wp = 0; if (T) { wy = Math.atan2(T.x - D.hp.x, T.z - D.hp.z); wp = Math.atan2(D.hp.y - T.y, Math.hypot(T.x - D.hp.x, T.z - D.hp.z)); const rel = ang(wy - D.yaw); if (Math.abs(rel) > 2.95) wy = D.yaw + Math.sign(rel) * 2.95; }/* (round almost backwards, an owl's turn) */
      D.hYaw += ang(wy - D.hYaw) * Math.min(1, dt * (al ? 14 : 5)); D.hPitch += (Math.max(-.6, Math.min(1.1, wp + D.hang * .55)) - D.hPitch) * Math.min(1, dt * (al ? 12 : 4));
      if ((D.tiltT -= dt) < 0) { D.tiltT = 4 + Math.random() * 6; D.tiltW = Math.random() < .6 ? (Math.random() < .5 ? -1 : 1) * (Math.random() < .25 ? 1.3 + Math.random() * .5 : .35 + Math.random() * .3) : 0; }
      D.tilt += (D.tiltW - D.tilt) * Math.min(1, dt * (Math.abs(D.tiltW) > 0 ? 9 : 3));
      head.position.copy(D.hp); head.rotation.set(D.hPitch, D.hYaw + D.jy, D.tilt + D.jr, 'YXZ'); }
    if (Math.random() < dt * (E.charge ? 6 : 1.6)) D.jj = (Math.random() < .5 ? .25 : -.06) * (.5 + Math.random()); D.jj *= 1 - Math.min(1, dt * 14);
    jaw.rotation.x = Math.max(0, D.open + D.jj + Math.sin(E.t * 9) * .02);/* (the jaw twitching) */ head.updateMatrixWorld(true);
    toW(_h0.set(0, .35, 1.95), NP[0]); NP[1].copy(N0); _h3.set(0, -.08, -.35).applyMatrix4(head.matrixWorld); NP[3].copy(_h3); NP[2].addVectors(N0, _h3).multiplyScalar(.5).addScaledVector(UP, .45); NP[4].set(0, -.02, -.05).applyMatrix4(head.matrixWorld);
    if (D.scareK > 0) { NP[2].lerpVectors(N0, _h3, .5); }/* (stretched out to the face at the camera) */
    tg.userData.set(defs[4], NP, NR);
    const sw = Math.sin(E.t * 1.7) * .25; toW(_t0.set(0, .25, -2.35), TP[0]); toW(_t1.set(0, .25, -2.7), TP[1]); TP[2].set(TP[1].x - fx * .5 + fz * sw * .3, TP[1].y - 1, TP[1].z - fz * .5 - fx * sw * .3);
    TP[3].set(TP[2].x - fx * .1 - fz * sw, TP[2].y - 1.2, TP[2].z - fz * .1 + fx * sw); TP[4].set(TP[3].x + fx * .4, TP[3].y - .3, TP[3].z + fz * .4); tg.userData.set(defs[5], TP, TR); tg.userData.done();
    D.eyes.set(0, EYE[1], EYE[2]).applyMatrix4(head.matrixWorld); };
  D.faceOnly = on => { body.visible = skin.visible = paws.visible = !on; };/* (the scare: the face alone, out of the dark) */
  // the jump scare: the head lunging at the camera out of the dark, three-quarters on so the long skull reads, the jaw opening, shaking
  D.scare = (cam, k) => { D.scareK = k; cam.getWorldDirection(_p); const q = Math.min(1, k * 4.2), dist = 3.4 - sm(q) * 2.05, j = 1 - k * .3;
    head.position.copy(cam.position).addScaledVector(_p, dist); head.position.y += .1 + (Math.random() - .5) * .09 * j; head.position.x += (Math.random() - .5) * .1 * j; head.position.z += (Math.random() - .5) * .1 * j;
    head.lookAt(cam.position); head.rotateY(.55 + (Math.random() - .5) * .08); head.rotateZ(.16 + (Math.random() - .5) * .16); head.rotateX(-.06); D.open = Math.min(1, .2 + k * 4) + (Math.random() - .5) * .08; head.updateMatrixWorld(true); };
  return D; }
