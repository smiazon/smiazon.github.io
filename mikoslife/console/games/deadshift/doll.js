// DEAD SHIFT — what the dead are made of: a sheet of cloths and painted clay, one material that wears all of it, and Clay, the
// hands that press a doll together (lofts, tubes, balls, buttons) into one mesh hung on a few joints.
import * as THREE from 'three';
import { ps2 } from './ps2.js';

// ------------------------------------------------------------------ the sheet: 256 x 256 pictures, one on top of the other
/** r: how much of the second colour, g: light and dark, b: how high it stands, a: blush (faces) */
export const L = { CLAY: 0, WEAVE: 1, TWEED: 2, DOTS: 3, PLAID: 4, STRIPE: 5, DENIM: 6, KNIT: 7, FELT: 8, YARN: 9, STRANDS: 10, CORD: 11, SPRIG: 12, LEATHER: 13, WOOD: 14, TORT: 15, PEARL: 16, FACE: 17 };
export const FACES = 7, LAYERS = L.FACE + FACES;
const N = 256, FW = 0.46, FH = 0.5; // a face is painted on a card this big (metres) and pressed on from the front
export const faceUV = (x, y) => [x / FW + 0.5, y / FH + 0.5];

let _tex;
export function clothTex() {
  if (_tex) return _tex; let s = 90210; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, H = new Float32Array(4096); for (let i = 0; i < 4096; i++) H[i] = R();
  const D = new Uint8Array(N * N * 4 * LAYERS), T = Math.PI * 2, { sin, cos, abs, floor, max, min, hypot } = Math, sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const vn = (u, v, p, k) => { u *= p; v *= p; const i = floor(u), j = floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (x, y) => H[(((x % p) + p) % p * 61 + ((y % p) + p) % p * 167 + k * 911) & 4095]; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  const thread = (u, v, n) => { const a = u * n, b = v * n, o = (floor(a) + floor(b)) & 1, x = abs(a % 1 - 0.5) * 2, y = abs(b % 1 - 0.5) * 2; return o ? (1 - x * x) * (0.75 + 0.25 * y) : (1 - y * y) * (0.75 + 0.25 * x); }; // over one, under one
  const spots = []; for (let i = 0; i < 9; i++) spots.push([R(), R(), R() * T, 0.8 + R() * 0.4]);
  const paint = {
    [L.CLAY]: (u, v) => { const n = vn(u, v, 6, 1), m = vn(u, v, 28, 2); return [0, 0.42 + n * 0.1 + m * 0.06, n * 0.6 + m * 0.3]; },
    [L.WEAVE]: (u, v) => { const t = thread(u, v, 32), w = vn(u, v, 9, 3); return [sm(0.6, 0.95, w) * 0.5, 0.36 + t * 0.16 + w * 0.05, t]; },
    [L.TWEED]: (u, v) => { const c = u * 8, k = floor(c) & 1 ? 1 - c % 1 : c % 1, d = ((v * 20 + k * 2.4) % 1 + 1) % 1, t = sm(0.12, 0.3, d) * sm(0.88, 0.66, d), f = vn(u, v, 80, 4); return [t * 0.8 + (f > 0.86 ? 0.5 : 0), 0.38 + f * 0.2, t * 0.7 + f * 0.3]; },
    [L.DOTS]: (u, v) => { let d = 9; for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) { let a = u - x, b = v - y; a -= Math.round(a); b -= Math.round(b); d = min(d, hypot(a, b * 1.06)); } const t = thread(u, v, 40); return [sm(0.155, 0.135, d + (vn(u, v, 40, 5) - 0.5) * 0.02), 0.4 + t * 0.12, t * 0.6 + sm(0.16, 0.13, d) * 0.4]; },
    [L.PLAID]: (u, v) => { const b = (x) => max(sm(0.06, 0.08, x) * sm(0.34, 0.32, x) * 0.5, sm(0.6, 0.61, x) * sm(0.66, 0.65, x) * 0.8, sm(0.78, 0.79, x) * sm(0.81, 0.8, x)), t = thread(u, v, 40), o = (floor(u * 40) + floor(v * 40)) & 1; return [min(1, (b(u) + b(v)) * (o ? 0.85 : 0.65)), 0.4 + t * 0.14, t]; },
    [L.STRIPE]: (u, v) => { const x = u * 3 % 1, t = thread(u, v, 40); return [max(sm(0.1, 0.14, x) * sm(0.46, 0.42, x), sm(0.62, 0.65, x) * sm(0.72, 0.69, x) * 0.7), 0.4 + t * 0.14, t]; },
    [L.DENIM]: (u, v) => { const d = ((u * 40 + v * 40) % 1 + 1) % 1, t = abs(d - 0.5) * 2, w = vn(u, v, 7, 6), f = vn(u, v, 60, 7); return [t * 0.3 + sm(0.45, 0.95, w) * 0.16 + (f > 0.85 ? 0.12 : 0), 0.36 + f * 0.14, t]; },
    [L.KNIT]: (u, v) => { const c = u * 12, r = v * 14, k = c % 1, a = k < 0.5 ? k * 2 : (1 - k) * 2, d = ((r + a * 0.8) % 1 + 1) % 1, h = (1 - (d * 2 - 1) ** 2) * (0.35 + 0.65 * sin(min(1, a * 1.15) * Math.PI)); return [0, 0.26 + h * 0.26, h]; },
    [L.FELT]: (u, v) => { const a = vn(u, v, 70, 8), b = vn(u, v, 14, 9); return [a > 0.84 ? 0.5 : 0, 0.38 + a * 0.12 + b * 0.1, a * 0.6 + b * 0.4]; },
    [L.YARN]: (u, v) => { const d = ((u * 2 + v * 4) % 1 + 1) % 1, h = 1 - (d * 2 - 1) ** 2, f = vn(u, v, 60, 10); return [f * 0.5 * h, 0.2 + h * 0.3 + f * 0.06, h]; },
    [L.STRANDS]: (u, v) => { const c = u * 9 + sin(v * T) * 0.12, k = floor(c), x = c - k, h = 1 - (x * 2 - 1) ** 2, d = ((x + v * 8 + H[(k % 9 + 9) % 9] * 3) % 1 + 1) % 1, p = 1 - (d * 2 - 1) ** 2, f = vn(u, v, 60, 10); return [f * 0.4 + H[40 + (k % 9 + 9) % 9] * 0.35, 0.14 + h * (0.22 + p * 0.14) + f * 0.04, h * 0.75 + p * 0.25]; },
    [L.CORD]: (u, v) => { const x = u * 14 % 1, h = 1 - (x * 2 - 1) ** 2, f = vn(u, v, 50, 11); return [sm(0.7, 1, f) * 0.3, 0.22 + h * 0.26 + f * 0.06, h]; },
    [L.SPRIG]: (u, v) => { let m = 0; for (const [x, y, a, k] of spots) { let p = u - x, q = v - y; p -= Math.round(p); q -= Math.round(q); const X = (p * cos(a) + q * sin(a)) / k, Y = (q * cos(a) - p * sin(a)) / k; for (const [cx, cy, r] of [[0.03, 0, 0.022], [-0.015, 0.026, 0.022], [-0.015, -0.026, 0.022]]) m = max(m, sm(r, r * 0.7, hypot(X - cx, Y - cy))); if (X < -0.02 && X > -0.09) m = max(m, sm(0.009, 0.005, abs(Y - X * X * 2)) * 0.8); } const t = thread(u, v, 40); return [m, 0.4 + t * 0.12, t * 0.7 + m * 0.3]; },
    [L.LEATHER]: (u, v) => { const a = vn(u, v, 34, 12), b = vn(u, v, 11, 13); return [sm(0.6, 1, b) * 0.35, 0.36 + a * 0.16 + b * 0.05, a]; },
    [L.WOOD]: (u, v) => { const g = v * 9 + vn(u, v, 3, 14) * 1.4 + sin(u * T) * 0.3, d = abs((g % 1 + 1) % 1 - 0.5) * 2, f = vn(u, v * 1, 50, 15); return [d * d * 0.42 + f * 0.1, 0.4 + f * 0.14, 1 - d]; },
    [L.TORT]: (u, v) => { const a = vn(u, v, 5, 16) * 0.65 + vn(u, v, 11, 17) * 0.35; return [sm(0.36, 0.68, a), 0.42 + a * 0.12, 0.5]; },
    [L.PEARL]: (u, v) => { const a = sin((u + v * 0.6 + vn(u, v, 4, 18) * 0.5) * T * 2) * 0.5 + 0.5, b = vn(u, v, 7, 19); return [a * 0.6 + b * 0.3, 0.42 + b * 0.14, 0.5]; },
  };
  for (const k in paint) { const f = paint[k], o0 = k * N * N * 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = f((x + 0.5) / N, (y + 0.5) / N), o = o0 + (y * N + x) * 4; D[o] = max(0, min(255, p[0] * 255)); D[o + 1] = max(0, min(255, p[1] * 255)); D[o + 2] = max(0, min(255, p[2] * 255)); } }
  // painted faces: only blush, freckles, age and thumb marks. the brows, the nose and the mouth are clay
  const FACE = [{ blush: 0.45, freckles: 40 }, { blush: 0.6 }, { blush: 0.25, lines: 1, stain: 1 }, { blush: 0.38, cracks: 3 }, { blush: 0.12, hollow: 1, cracks: 2, stain: 1 }, { blush: 0.5, freckles: 22, moles: 2 }, { blush: 0.3, lines: 1, cracks: 1, stain: 1 }];
  FACE.forEach((F, i) => {
    const mix = new Float32Array(N * N), sh = new Float32Array(N * N).fill(0.47), hi = new Float32Array(N * N).fill(0.5), bl = new Float32Array(N * N), at = (x, y) => [(x / FW + 0.5) * N, (y / FH + 0.5) * N], px = N / FW;
    const dab = (A, x, y, rx, ry, v, edge = 1) => { const [cx, cy] = at(x, y), X = rx * px, Y = ry * px; for (let q = floor(cy - Y - 1); q <= cy + Y + 1; q++) for (let p = floor(cx - X - 1); p <= cx + X + 1; p++) if (p >= 0 && q >= 0 && p < N && q < N) { const d = hypot((p + 0.5 - cx) / X, (q + 0.5 - cy) / Y); if (d < 1) A[q * N + p] += v * (edge ? (1 - d * d) ** 1.5 : sm(1, 0.6, d)); } };
    const line = (A, pts, w, v) => { for (let k = 1; k < pts.length; k++) { const [a, b] = pts[k - 1], [c, d] = pts[k], n = Math.ceil(hypot(c - a, d - b) / w * 2); for (let j = 0; j <= n; j++) dab(A, a + (c - a) * j / n, b + (d - b) * j / n, w, w, v * 0.5, 0); } };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, o = y * N + x, n = vn(u, v, 5, 20 + i), m = vn(u, v, 24, 30 + i); const X = (u - 0.5) * FW, Y = (v - 0.5) * FH, edge = sm(0.75, 1.05, hypot(X / 0.17, Y / 0.215)); sh[o] += (n - 0.5) * 0.12 + (m - 0.5) * 0.05 - edge * (0.05 + n * 0.09) - (F.stain ? sm(0.55, 0.8, vn(u, v, 4, 40 + i)) * 0.13 : 0); hi[o] += (n - 0.5) * 0.35 + (m - 0.5) * 0.12; }
    // where clay throws a shadow on itself: beside and under the nose, under the lip
    for (const k of [-1, 1]) { dab(sh, k * 0.023, -0.034, 0.012, 0.02, -0.12); dab(sh, k * 0.019, 0.012, 0.011, 0.045, -0.07); dab(sh, k * 0.0085, -0.0445, 0.0046, 0.0036, -0.3); } dab(sh, 0, -0.052, 0.026, 0.01, -0.12); dab(sh, 0, -0.024, 0.013, 0.016, 0.06); dab(sh, 0, -0.131, 0.036, 0.013, -0.13);
    for (const k of [-1, 1]) { for (let j = 0; j < 3; j++) dab(bl, k * (0.098 + R() * 0.014), -0.05 + (R() - 0.5) * 0.014, 0.05, 0.036, F.blush * 0.34); dab(sh, k * 0.07, 0.035, 0.082, 0.078, F.hollow ? -0.2 : -0.1); if (F.hollow) dab(sh, k * 0.095, -0.08, 0.04, 0.05, -0.12); }
    dab(bl, 0, -0.028, 0.026, 0.022, F.blush * 0.6); dab(bl, 0, -0.168, 0.034, 0.022, F.blush * 0.3); // the end of the nose, the chin
    for (let j = 0; j < (F.freckles || 0); j++) { const k = j % 2 ? 1 : -1; dab(mix, k * (0.035 + R() * 0.095), -0.02 - R() * 0.055, 0.0021 + R() * 0.0016, 0.0021 + R() * 0.0016, 0.35 + R() * 0.35, 0); } for (let j = 0; j < 7 && F.freckles; j++) dab(mix, (R() - 0.5) * 0.05, -0.005 - R() * 0.03, 0.0024, 0.0024, 0.4, 0);
    for (let j = 0; j < (F.moles || 0); j++) dab(mix, (R() - 0.5) * 0.24, -0.1 + R() * 0.24, 0.0042, 0.0042, 0.8, 0);
    if (F.lines) for (const k of [-1, 1]) { const W = (pts, w) => { line(sh, pts, w, -0.1); line(hi, pts, w * 1.4, -0.22); }; W([[k * 0.03, -0.045], [k * 0.048, -0.07], [k * 0.055, -0.1]], 0.0035); W([[k * 0.03, -0.035], [k * 0.07, -0.046], [k * 0.11, -0.032]], 0.003); W([[0, 0.135], [k * 0.05, 0.139], [k * 0.09, 0.13]], 0.003); W([[0, 0.155], [k * 0.05, 0.16], [k * 0.08, 0.152]], 0.003); }
    for (let j = 0; j < (F.cracks || 0); j++) { let x = [0.1, -0.11, 0.03][j], y = [0.17, -0.02, -0.19][j], a = [-2.0, -1.2, 1.7][j]; const P = [[x, y]]; for (let q = 0; q < 6; q++) { a += (R() - 0.5) * 1.5; P.push([x += cos(a) * 0.017, y += sin(a) * 0.017]); } line(sh, P, 0.0026, -0.34); line(hi, P, 0.004, -0.4); }
    const o0 = (L.FACE + i) * N * N * 4, B = (v) => max(0, min(255, v * 255)); for (let k = 0; k < N * N; k++) { D[o0 + k * 4] = B(mix[k]); D[o0 + k * 4 + 1] = B(sh[k]); D[o0 + k * 4 + 2] = B(hi[k]); D[o0 + k * 4 + 3] = B(bl[k]); }
  });
  _tex = new THREE.DataArrayTexture(D, N, N, LAYERS); _tex.wrapS = _tex.wrapT = THREE.RepeatWrapping; _tex.magFilter = THREE.LinearFilter; _tex.minFilter = THREE.LinearMipmapLinearFilter; _tex.generateMipmaps = true; _tex.anisotropy = 4; _tex.needsUpdate = true; return _tex;
}

// ------------------------------------------------------------------ the material
export const DATA = 15; // the last matrix of a skeleton carries no joint: its columns are the light in the thread, a seed and the flash of a hit, and a tint for the cloth
const HEAD = 'varying vec3 vA, vB, vTintD, vEye; varying vec4 vC; varying vec2 vTuv; varying float vLay, vShine, vFlash;';
const SHEET = `uniform highp sampler2DArray uCloth; vec4 dsT;\n`;
// a, b: the two colours. c: fuzz, glow, dark corners, how loose it hangs. uv: where on the sheet
const FRAG = `dsT = texture(uCloth, vec3(vTuv, floor(vLay + 0.5))); { vec3 q = mix(vA, vB, dsT.r); q = mix(q, q * vec3(1.02, 0.46, 0.42), dsT.a); q *= mix(vec3(1.0), vTintD, step(0.02, vC.x)); q *= (0.24 + dsT.g * 1.62) * vC.z; diffuseColor.rgb = q / (1.0 + 0.55 * max(q.r, max(q.g, q.b))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.82), vFlash * 0.6); }`;
// they have been down there a while: stains, and dust from the floor up
const DIRT = `{ float st = smoothstep(0.44, 0.78, texture2D(uHand, vRest.xy * vec2(1.3, 1.1) + vec2(vRest.z * 0.9, vRest.z * 0.4) + vGrime.y).a) * vGrime.x, fl = smoothstep(0.62, 0.0, vRest.y) * (0.35 + 0.65 * dsB.a); vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, vec3(l) * vec3(0.62, 0.52, 0.36), st * (0.3 + 0.45 * step(0.02, vC.x)) * (1.0 - vShine * 0.6)); diffuseColor.rgb = mix(c, c * 0.45 + vec3(0.055, 0.042, 0.028), fl * 0.5); }`;
const BUMP = `{ vec2 ux = dFdx(vTuv), uy = dFdy(vTuv); float fade = smoothstep(0.03, 0.004, length(ux) + length(uy)); if (fade > 0.01) { float l = floor(vLay + 0.5), h0 = dsT.b; vec2 dH = vec2(texture(uCloth, vec3(vTuv + ux, l)).b - h0, texture(uCloth, vec3(vTuv + uy, l)).b - h0) * 0.0016 * fade;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float det = dot(sx, R1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dH.x * R1 + dH.y * R2)); } }`;
// a window somewhere up and to the right, and how much light there is to shine with
const SHINE = `{ vec3 V = normalize(vViewPosition), K = normalize(V + vec3(0.25, 0.7, 0.1)); float lit = clamp(dot(outgoingLight, vec3(0.333)) / max(0.02, dot(diffuseColor.rgb, vec3(0.333))), 0.0, 1.6), d = max(0.0, dot(normal, K)), f = 1.0 - max(0.0, dot(normal, V));
  outgoingLight += vShine * (0.10 + lit) * (pow(d, 48.0) * 0.55 + smoothstep(0.80, 0.97, d) * 0.07 + f * f * f * 0.10) * vC.z; outgoingLight += outgoingLight * vC.x * f * f * 0.7; }`;

/** the clay and cloth a doll is made of */
export function dollMat(o = {}) {
  const m = ps2(new THREE.MeshPhongMaterial({ shininess: 18, specular: 0x141311, ...o }), false, { kind: 'clay', rim: true, key: 'doll', rough: '1.0 - vShine * 0.75',
    vert: { head: `attribute vec4 aA, aB, aC; varying vec2 vGrime; ${HEAD}`, body: `vGrime = vec2(0.0); vA = pow(aA.rgb, vec3(2.2)); vB = pow(aB.rgb, vec3(2.2)); vLay = aA.w * 255.0; vShine = aB.w; vC = aC; vTuv = uv; vEye = vec3(1.0); vTintD = vec3(1.0); vFlash = 0.0;
      #ifdef USE_SKINNING
        mat4 dm = getBoneMatrix(${DATA}.0); vEye = dm[0].rgb; vFlash = dm[1].y; vTintD = dm[2].rgb; vGrime = vec2(dm[1].z, dm[1].x * 3.7); float wv = uBoil * 0.55 + dm[1].x;
        transformed += objectNormal * sin(dot(position, vec3(61.0, 47.0, 53.0)) + dm[1].x + uBoil * 2.4) * 0.0014 * (1.0 - vShine); transformed.xz += vec2(sin(wv + position.y * 7.0), cos(wv * 0.8 + position.x * 9.0)) * aC.w * 0.022;
      #endif` },
    frag: { head: SHEET + HEAD + 'varying vec2 vGrime;', color: FRAG + DIRT, normal: BUMP, out: `${SHINE} if (vC.y > 0.05) outgoingLight = mix(outgoingLight, mix(vEye * 1.5, vA * 1.7, step(0.75, vC.y)), 0.9);` } });
  return sheeted(m);
}
/** the same for buttons: many at once, each in its own two colours */
export function buttonMat() {
  const m = ps2(new THREE.MeshPhongMaterial({ shininess: 60, specular: 0x222222 }), false, { kind: 'clay', rim: true, key: 'button', rough: 'vC.x * 0.3',
    vert: { head: `attribute vec4 aA, aB; attribute vec4 iA, iB, iT; attribute vec3 iG; ${HEAD}`, body: `float part = floor(aA.w * 255.0 + 0.5); vec3 a = pow(iA.rgb, vec3(2.2)), b = pow(iB.rgb, vec3(2.2)), t = pow(iT.rgb, vec3(2.2)); vA = part < 0.5 ? a : part < 1.5 ? b : part < 2.5 ? a * 0.05 : t; vB = part < 0.5 ? b : vA; vLay = part < 0.5 ? iA.w : ${L.CLAY}.0; vShine = part < 0.5 ? iB.w : part < 1.5 ? 1.0 : 0.0; if (part > 2.5) { vLay = ${L.YARN}.0; vB = t * 0.8; }
      vC = vec4(part > 2.5 ? 0.3 : 0.0, 0.0, aB.x, 0.0); vTuv = part > 2.5 ? uv : position.xy * 0.42 + iT.w; vEye = iG * step(2.5, part); vTintD = vec3(1.0); vFlash = 0.0;` },
    frag: { head: SHEET + HEAD, color: FRAG, normal: BUMP, out: `${SHINE} outgoingLight += vEye;` } });
  return sheeted(m);
}
function sheeted(m) { const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { sh.uniforms.uCloth = { value: clothTex() }; f(sh, r); }; return m; }

// ------------------------------------------------------------------ the hands
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
export const dark = (c, k) => { const f = (n) => Math.max(0, Math.min(255, Math.round((c >> n & 255) * k))); return f(16) << 16 | f(8) << 8 | f(0); };
/** some stuff: a colour, the cloth it is, the second colour in it */
export const stuff = (c, l = L.WEAVE, c2 = dark(c, 0.72), o = {}) => ({ c, c2, l, shine: 0, fuzz: l >= L.WEAVE && l <= L.SPRIG ? 0.5 : 0, glow: 0, ...o });
export const clay = (c, o) => stuff(c, L.CLAY, c, o), tin = (c, o) => stuff(c, L.CLAY, c, { shine: 0.8, ...o }), glow = (c) => stuff(c, L.CLAY, c, { glow: 1 }); // glow 1: its own colour, 0.5: the light of the eyes
/** how big one picture of each cloth is, in metres */
const TILE = { [L.CLAY]: 0.3, [L.WEAVE]: 0.16, [L.TWEED]: 0.13, [L.DOTS]: 0.062, [L.PLAID]: 0.1, [L.STRIPE]: 0.075, [L.DENIM]: 0.12, [L.KNIT]: 0.11, [L.FELT]: 0.2, [L.YARN]: 0.05, [L.STRANDS]: 0.14, [L.CORD]: 0.1, [L.SPRIG]: 0.17, [L.LEATHER]: 0.12, [L.WOOD]: 0.1, [L.TORT]: 0.1, [L.PEARL]: 0.1 };

export class Clay {
  /** q: how fine. detail(): is this one worth its small things */
  constructor(q = 1) { this.q = q; this.P = []; this.N = []; this.U = []; this.A = []; this.B = []; this.C = []; this.J = []; this.W = []; this.I = []; this.bone = 0; this.at = null; }
  get fine() { return this.q > 0.8; }
  n(k, least = 3) { return Math.max(least, Math.round(k * this.q)); }
  /** which joints hold a place: a number, or a function (x, y, z) => [joint, weight, joint, weight, ...] */
  on(bone, at = null) { this.bone = bone; this.at = !at ? null : at.isMatrix4 ? at.clone() : new THREE.Matrix4().makeTranslation(...at); return this; }
  vert(x, y, z, u, v, st, ao, loose) {
    if (this.at) { _v.set(x, y, z).applyMatrix4(this.at); x = _v.x; y = _v.y; z = _v.z; } this.P.push(x, y, z); this.N.push(0, 0, 0); this.U.push(u, v);
    const c = st.c, d = st.c2; this.A.push(c >> 16 & 255, c >> 8 & 255, c & 255, st.l); this.B.push(d >> 16 & 255, d >> 8 & 255, d & 255, st.shine * 255); this.C.push(st.fuzz * 255, st.glow * 255, Math.max(0, Math.min(1, ao)) * 255, loose * 255);
    const w = typeof this.bone === 'function' ? this.bone(x, y, z) : null; const j = [0, 0, 0, 0], k = [0, 0, 0, 0]; if (w) { let s = 0, i = 0; for (let a = 0; a < w.length && i < 4; a += 2) if (w[a + 1] > 0.004) { j[i] = w[a]; k[i++] = w[a + 1]; s += w[a + 1]; } let left = 255; for (let a = i - 1; a > 0; a--) { k[a] = Math.round(k[a] / s * 255); left -= k[a]; } k[0] = left; } else { j[0] = this.bone; k[0] = 255; }
    this.J.push(...j); this.W.push(...k); return this.P.length / 3 - 1;
  }
  /** a sheet of nu x nv squares. f(u, v, o) sets o.x, o.y, o.z and, if it likes, o.s, o.t (place on the cloth), o.ao, o.loose. The outside is where u runs right and v runs up. both: a lining on the back */
  grid(nu, nv, st, f, { flip = false, flat = false, both = null } = {}) {
    if (both) this.grid(nu, nv, both, (u, v, o) => { f(u, v, o); o.ao *= 0.8; }, { flip: !flip });
    const o = {}, base = this.P.length / 3, i0 = this.I.length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { o.ao = 1; o.loose = 0; o.s = i / nu; o.t = j / nv; f(i / nu, j / nv, o); this.vert(o.x, o.y, o.z, o.s, o.t, st, o.ao, o.loose); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) this.I.push(a, c, b, b, c, d); else this.I.push(a, b, c, b, d, c); }
    return this.smooth(base, i0, flat);
  }
  /** round off everything from here on: corners in the same place share a direction */
  smooth(base, i0, flat = false) {
    const P = this.P, N = this.N, I = this.I, m = new Map(); if (flat) { const o = []; for (let i = i0; i < I.length; i++) { const k = I[i], n = P.length / 3; for (const [A, w] of [[P, 3], [N, 3], [this.U, 2], [this.A, 4], [this.B, 4], [this.C, 4], [this.J, 4], [this.W, 4]]) for (let q = 0; q < w; q++) A.push(A[k * w + q]); o.push(n); } I.length = i0; for (const k of o) I.push(k); }
    const key = (i) => Math.round(P[i * 3] * 4000) + 20000 + (Math.round(P[i * 3 + 1] * 4000) + 20000) * 40001 + (Math.round(P[i * 3 + 2] * 4000) + 20000) * 1600080001;
    for (let t = i0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (flat) { for (const q of [a, b, c]) { N[q] = x; N[q + 1] = y; N[q + 2] = z; } continue; } for (let q = 0; q < 3; q++) { const k = key(I[t + q]); let n = m.get(k); if (!n) m.set(k, n = [0, 0, 0]); n[0] += x; n[1] += y; n[2] += z; } }
    for (let i = base; i < P.length / 3; i++) { const n = flat ? [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]] : m.get(key(i)) || [0, 1, 0], l = Math.hypot(...n) || 1; N[i * 3] = n[0] / l; N[i * 3 + 1] = n[1] / l; N[i * 3 + 2] = n[2] / l; } return this;
  }
  /** cloth or clay round a middle line. rings from the bottom up: [y, half width, half depth, x, z, dark]. arc: from, to (0 is the front). fold: how deep and how many folds at the hem (bottom) */
  loft(st, rings, seg, { arc = null, fold = 0, folds = 7, loose = 0, lining = null, sub = 1, bulge = null, seed = 0 } = {}) {
    const T = TILE[st.l] || 0.15, n = rings.length - 1, nv = Math.max(n, Math.round(n * sub)), a0 = arc ? arc[0] : -Math.PI, a1 = arc ? arc[1] : Math.PI, mid = rings[n >> 1], around = Math.PI * (mid[1] + mid[2]), k = arc ? around / T : Math.max(1, Math.round(around / T)), y0 = rings[0][0], y1 = rings[n][0], sg = this.n(seg, 5);
    const at = (v) => { const f = v * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, A = rings[i], B = rings[i + 1], o = []; for (let q = 0; q < 6; q++) { const d = q === 5 ? 1 : 0; o.push((A[q] ?? d) * (1 - t) + (B[q] ?? d) * t); } return o; };
    return this.grid(sg, nv, st, (u, v, o) => { const [y, rx, rz, x, z, ao] = at(v), a = a0 + (a1 - a0) * u, w = fold ? 1 + fold * (1 - v) * Math.cos(a * folds + seed) : 1, b = bulge ? bulge(a, y) : 0; o.x = x + Math.sin(a) * (rx * w + b); o.z = z + Math.cos(a) * (rz * w + b); o.y = y; o.s = (a / (2 * Math.PI) + 0.5) * k; o.t = (y - y0) / T; o.ao = ao * (fold ? 0.93 + 0.12 * Math.cos(a * folds + seed) * (1 - v) : 1); o.loose = loose * (1 - v) * (1 - v); }, { both: lining, flip: y1 < y0 });
  }
  /** a rope, a finger, a strand: points [x, y, z, radius], sides */
  tube(st, pts, sides = 6, { cap = true, loose = 0, flat = 1, len = null } = {}) {
    const n = pts.length - 1, P = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), F = [], T0 = new THREE.Vector3(); let Nn = null; sides = this.n(sides, 3); const T = TILE[st.l] || 0.15; let d = 0; const D = P.map((p, i) => (d += i ? p.distanceTo(P[i - 1]) : 0));
    for (let i = 0; i <= n; i++) { const t = new THREE.Vector3().subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize(); if (!Nn) { Nn = new THREE.Vector3(Math.abs(t.z) < 0.9 ? 0 : 1, 0, Math.abs(t.z) < 0.9 ? 1 : 0); } Nn.addScaledVector(t, -Nn.dot(t)); if (Nn.lengthSq() < 1e-6) Nn.set(1, 0, 0).addScaledVector(t, -t.x); Nn.normalize(); F.push([Nn.clone(), new THREE.Vector3().crossVectors(t, Nn), t]); }
    const e = cap ? 1 : 0, rows = n + e * 2, k = Math.max(1, st.l === L.YARN ? 1 : Math.round(2 * Math.PI * pts[n >> 1][3] / T)); // both ends are drawn in to a point
    return this.grid(sides, rows, st, (u, v, o) => { const r = Math.round(v * rows), i = Math.max(0, Math.min(n, r - e)), end = cap && (r === 0 || r === rows), p = P[i], [N1, B1, t] = F[i], a = u * Math.PI * 2, R = end ? 0 : pts[i][3]; T0.copy(p).addScaledVector(N1, Math.cos(a) * R * flat).addScaledVector(B1, Math.sin(a) * R); if (end) T0.addScaledVector(t, (r ? 1 : -1) * pts[i][3] * 0.55); o.x = T0.x; o.y = T0.y; o.z = T0.z; o.s = u * k; o.t = D[i] / T; o.ao = pts[i][4] ?? 1; o.loose = loose * v * v; });
  }
  /** a ball, pushed about. bend(p) may move every point of it */
  ball(st, x, y, z, r, sx = 1, sy = 1, sz = 1, seg = 10, { bend = null, rot = null, ao = null, loose = 0 } = {}) {
    const T = TILE[st.l] || 0.15, k = Math.max(1, Math.round(2 * Math.PI * r * (sx + sz) / 2 / T)), p = _s, sg = this.n(seg, 5); if (rot) _q.setFromEuler(_e.set(...rot));
    return this.grid(sg, Math.max(3, Math.round(sg * 0.62)), st, (u, v, o) => { const a = (u - 0.5) * Math.PI * 2, b = (v - 0.5) * Math.PI, c = Math.cos(b); p.set(Math.sin(a) * c * r * sx, Math.sin(b) * r * sy, Math.cos(a) * c * r * sz); if (rot) p.applyQuaternion(_q); bend?.(p); o.x = p.x + x; o.y = p.y + y; o.z = p.z + z; o.s = (u - 0.5) * k; o.t = b * r * sy / T; if (ao) o.ao = ao(p); o.loose = loose; });
  }
  box(st, x, y, z, sx, sy, sz, rot) {
    const T = TILE[st.l] || 0.15; if (rot) _q.setFromEuler(_e.set(...rot)); const p = _s, i0 = this.I.length, base = this.P.length / 3, V = [];
    for (const [a, b, c] of [[0, 1, 2], [2, 1, 0], [0, 2, 1]]) for (const s of [-1, 1]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 0, 0], S = [sx / 2, sy / 2, sz / 2]; q[a] = u * S[a]; q[b] = v * S[b]; q[c] = s * S[c]; p.set(...q); if (rot) p.applyQuaternion(_q); V.push([p.x + x, p.y + y, p.z + z, u * S[a] / T, v * S[b] / T, a === 0 && b === 1 ? s > 0 : a === 2 ? s < 0 ? false : true : s > 0, c, s]); }
    V.forEach((q) => this.vert(q[0], q[1], q[2], q[3], q[4], st, 1, 0)); _v.set(x, y, z); if (this.at) _v.applyMatrix4(this.at); const cx = _v.x, cy = _v.y, cz = _v.z, P = this.P;
    for (let f = 0; f < 6; f++) { const a = base + f * 4, i = a * 3, j = i + 3, k = i + 6, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2], out = (uy * vz - uz * vy) * (P[i] - cx) + (uz * vx - ux * vz) * (P[i + 1] - cy) + (ux * vy - uy * vx) * (P[i + 2] - cz); if (out > 0) this.I.push(a, a + 1, a + 2, a, a + 2, a + 3); else this.I.push(a, a + 2, a + 1, a, a + 3, a + 2); }
    return this.smooth(base, i0, true);
  }
  /** turned on a lathe: outline [radius, height] from the bottom up, standing on a place and looking some way */
  turn(st, outline, seg, { p = [0, 0, 0], dir = null, rot = null, s = 1 } = {}) {
    if (dir) _q.setFromUnitVectors(_n.set(0, 1, 0), _s.set(...dir).normalize()); else _q.setFromEuler(_e.set(...(rot || [0, 0, 0]))); const q = _q.clone(), w = new THREE.Vector3(), n = outline.length - 1, T = TILE[st.l] || 0.15;
    return this.grid(this.n(seg, 5), n, st, (u, v, o) => { const [r, h, ao] = outline[Math.round(v * n)], a = (u - 0.5) * Math.PI * 2; w.set(Math.sin(a) * r * s, h * s, Math.cos(a) * r * s).applyQuaternion(q); o.x = w.x + p[0]; o.y = w.y + p[1]; o.z = w.z + p[2]; o.s = u * Math.max(1, Math.round(Math.PI * 2 * outline[n >> 1][0] * s / T)); o.t = h * s / T; o.ao = ao ?? 1; });
  }
  ring(st, x, y, z, R, r, { rot = [0, 0, 0], sx = 1, sy = 1, seg = 14, sides = 5 } = {}) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), w = new THREE.Vector3(); return this.grid(this.n(seg, 6), this.n(sides, 3), st, (u, v, o) => { const a = u * Math.PI * 2, b = -v * Math.PI * 2; w.set(Math.cos(a) * (R * sx + r * Math.cos(b)), Math.sin(a) * (R * sy + r * Math.cos(b)), r * Math.sin(b)).applyQuaternion(q); o.x = x + w.x; o.y = y + w.y; o.z = z + w.z; }, { flip: true }); }
  /** wire: two strands twisted together */
  wire(st, pts, rad = 0.008) { const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n = pts.length * 3; for (const o of this.fine ? [0, Math.PI] : [0]) { const w = []; for (let i = 0; i <= n; i++) { const f = i / n, a = f * pts.length * 4 + o, q = cv.getPoint(f); w.push([q.x + Math.cos(a) * rad, q.y, q.z + Math.sin(a) * rad, rad * 0.8]); } this.tube(st, w, 4); } return this; }
  /** one stitch from a to b, humped up a little off the cloth. n: which way is out */
  stitch(st, a, b, n = [0, 0, 1], r = 0.0032, up = 0.004) { const p = [[...a, r], [(a[0] + b[0]) / 2 + n[0] * up, (a[1] + b[1]) / 2 + n[1] * up, (a[2] + b[2]) / 2 + n[2] * up, r], [...b, r]]; return this.tube(st, p, 4, { cap: false }); }
  /** a button sewn on the clothes. holes: two or four */
  button(st, p, dir, r, thread = clay(0xe8dcc0), holes = 2) {
    if (!this.fine) return this.turn(st, [[1, 0], [1, 0.25], [0.001, 0.3]], 7, { p, dir, s: r }); this.turn(st, [[0.94, 0, 0.6], [1.02, 0.12], [0.92, 0.3], [0.72, 0.2, 0.75], [0.001, 0.17, 0.9]], 12, { p, dir, s: r });
    _q.setFromUnitVectors(_n.set(0, 1, 0), _s.set(...dir).normalize()); const q = _q.clone(), w = new THREE.Vector3(), at = (x, y, h) => { w.set(x * r, h * r, y * r).applyQuaternion(q); return [w.x + p[0], w.y + p[1], w.z + p[2]]; }; for (const y of holes > 2 ? [-0.24, 0.24] : [0]) this.stitch(thread, at(-0.32, y, 0.15), at(0.32, y, 0.15), dir, r * 0.1, r * 0.16); return this;
  }
  /** the finished thing */
  geo() {
    const g = new THREE.BufferGeometry(), n = this.P.length / 3; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); const nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(this.N[i * 3 + k] * 127);
    const ib = new THREE.InterleavedBuffer(nn, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.U), 2));
    for (const [k, A] of [['aA', this.A], ['aB', this.B], ['aC', this.C]]) g.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(A), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.J), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(this.W), 4, true));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1)); return g;
  }
}
