// ============================================================================
//  Creative Stage (2026-12-05), an app on Mark's computer (flatpc.js): a small arena where you make your own concert. A bowl, a stage
//  you pick (end, end with a runway, centre), a truss rig of moving heads, washes and floor beams, and a crowd with light-up wristbands.
//  Pick a colour: a wave runs through the wristbands from the back of the floor and each fixture takes it as the wave reaches it (the
//  bands drive the show). Mix gives every band and fixture its own hue, Pulse sets the bands chasing on a beat with the rig breathing
//  with them, Focus hides the UI and films the show on its own (five slow shots, faded cuts); any key or click comes back.
//  Round 2 (2026-12-06, "more like the real one"): its look and words: the Show Control console (Show, Lights, Crowd tabs; preset tiles;
//  Whole rig Park/Sweep/Fan/Circles and Grand master; the 13 wristband swatches), CONSOLE and FOCUS top right, the BUILD pill and Builder
//  (Position, Catwalk, Screen), red seats, LED fascia rings, lit suites, one big LED wall or a round screen, outfill PA, the FOH pen,
//  wristband modes (glow, Mexican wave, heartbeat, twinkle; jumps, hands up) and the angle readout in Focus. Still one colour runs all.
//  Light: drawn by the game's own renderer (no second WebGL context) and copied into the window on the GPU (see frame()), 5 draws,
//  ~100k triangles, a few MB. Built when it opens, all freed when it closes.
//  An idea of the owner's own app (Limitless Media creative-stage: the bowl, the stage, the orb crowd), done small and procedural.
// ============================================================================
import { THREE, renderer, VIBE } from '../core.js';
import { Q } from '../quality.js';
import { recPlay } from '../audio.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, LW = 960, LH = 540;
const VX = 150, VY = 69, VW = 790, VH = 453;/* the window's body on the desktop (flatpc.js WX, BY + 1, WW, BH - 1) */
const PAL = ['#ff3b30', '#ff7a1a', '#ffc61a', '#f2ff2e', '#7dff3b', '#1fd45f', '#2ee8c8', '#35c8ff', '#2f7bff', '#8a5bff', '#ff3bd4', '#ff6b9d', '#ffffff'];/* (the real app's wristband swatches) */
const SHAPES = ['End', 'Runway', 'Centre'];
const A = 22, B = 32, R0 = 10, NR = 14, TREAD = 0.95, RISE = 0.52, H0 = 1.3, HTOP = H0 + NR * RISE;/* the bowl: the floor's half sizes and corner radius, its rows */
const WS = 15, BPM = 118, NH = 24, NB = 32, BG = 0x07080d, SHOT_T = 8;/* the wave (m/s), the beat, the beam pools, beams at most, the shot length (s) */
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const hsv = (h, o = [0, 0, 0], s = 0.85) => { for (let i = 0; i < 3; i++) { const f = ((h + [0, 2 / 3, 1 / 3][i]) % 1 + 1) % 1; o[i] = 1 - s + s * clamp(Math.abs(f * 6 - 3) - 1, 0, 1); } return o; };
const lerp3 = (a, b, k, o) => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
const sdRR = (x, z, a, b, r) => { const qx = Math.abs(x) - (a - r), qz = Math.abs(z) - (b - r); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; };
const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the state
const CS = { on: false, ok: false, focus: false, shape: 0, sw: 7, mix: false, pulse: false, hue: 0.83, t: 0, beat: 0, pa: 0,
  yaw: 0.55, pitch: 0.3, dist: 50, drag: null, slide: null, shot: 0, shotT: 0, cheerT: 0, cheered: true, fps: 60, ms: 0,
  panel: 'con', tab: 0, look: -1, bm: 1, arms: 0, jump: 0, move: 1, gm: 1, cfg: { pos: 0, cat: 0, scr: 0 }, applT: 0, hits: [],/* (the console's page, the Show tile lit, the bands' mode, the rig's movement and grand master, the builder) */
  mw: [1, 0, 0, 0], bon: 1, ue: 0, je: 0, ph: [0, 1, 0, 0],/* (eased: the bands' mode weights, on, arms up, jump; the rig's movement weights) */
  W: { t: 99, c0: hex(PAL[7]), c1: hex(PAL[7]), m0: 0, m1: 0 }, rig: [0, 0, 0], R: null, RW: 0, RH: 0 };

// ---------------------------------------------------------------- shaders (all write display colour straight out: no tone mapping, no colour space)
const COMMON = `uniform float uTime, uBeat, uPulse, uWT, uM0, uM1, uOn, uUp, uJump; uniform vec3 uC0, uC1; uniform vec2 uWO, uFace; uniform vec4 uMW;
vec3 hsv(float h) { vec3 k = clamp(abs(fract(h + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.); return mix(vec3(1.), k, .85); }
vec3 band(vec3 p, float s, out float fl) { float f = uWT * ${WS}. - distance(p.xz, uWO); fl = exp(-f * f * .08) * step(uWT, 9.);
  vec3 m = hsv(p.x * .021 + p.z * .013 + uTime * .05 + s * .06); return mix(mix(uC0, m, uM0), mix(uC1, m, uM1), clamp(f / 3. + .5, 0., 1.)); }
float wv(vec3 p) { return pow(.5 + .5 * sin(atan(p.z, p.x) - uTime * 1.7), 5.); }/* (the Mexican wave: one lobe rolling round the bowl) */
float lvl(vec3 p, float s) { float d = distance(p.xz, uFace), tw = step(.88, fract(sin(s * 912.7 + floor(uTime * 7. + s * 5.) * 13.1) * 4375.5));
  return uOn * dot(uMW, vec4(.8 + .2 * sin(uTime * 2.3 + s * 40.), .1 + .9 * wv(p), .2 + .8 * pow(.5 + .5 * sin(uBeat * 6.2832 - d * .16), 2.), .12 + .88 * tw)) + .02; }/* (glow, wave, heartbeat, twinkle) */
float arm(vec3 p, float s) { return max(step(s, .62 + uUp * .39), step(.45, wv(p)) * step(.5, uMW.y)); }
float bob(float s) { return (uPulse * .14 + uJump * .32) * max(0., sin(uBeat * 6.2832 + s * 1.7)); }
`;
const LIGHT = `uniform vec4 uHit[${NH}]; uniform vec3 uHitC[${NH}], uRig, uBg, uSP;
vec3 pools(vec3 w) { vec3 s = vec3(0.); for (int i = 0; i < ${NH}; i++) { vec2 d = w.xz - uHit[i].xy; s += uHitC[i] * exp(-dot(d, d) / (uHit[i].z * uHit[i].z) - abs(w.y - uHit[i].w) * .7); } return s; }
float glow(vec3 w) { float d = distance(w, uSP); return 1. / (1. + d * d * .0035); }
vec3 fogged(vec3 c, vec3 w) { return mix(c, uBg, 1. - exp(-distance(w, cameraPosition) * .007)); }
`;
const SOLID_V = `attribute vec3 aCo; attribute float aK; varying vec3 vW, vC; varying float vK;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vC = aCo; vK = aK; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SOLID_F = COMMON + LIGHT + `uniform float uMR, uRigL, uTarp; varying vec3 vW, vC; varying float vK;
void main() { vec3 c, mc = mix(uRig, hsv(vW.x * .03 + vW.y * .02 + vW.z * .02 + uTime * .06) * uRigL, uMR);
  if (vK > 5.5) { vec2 g = fract(vec2((vW.x + vW.z) * .42, vW.y * .9)); c = vC + vec3(1., .7, .38) * .34 * step(.18, g.x) * step(g.x, .82) * step(.3, g.y) * step(g.y, .8); }/* (the suites' lit windows) */
  else if (vK < .5 || vK > 4.5) { c = vC * (.3 + uRig * 2.4 * glow(vW)) + pools(vW) * (.12 + vC); if (vK > 4.5 && uTarp > .5 && vW.z < -19.5) c *= .3; }/* (seats behind an end stage: tarped) */
  else if (vK < 1.5) { vec2 g = fract(vec2(vW.x + vW.z, vW.y) * 3.) - .5; float px = .5 + .5 * smoothstep(.5, .25, length(g));/* the LED screens */
    float pat = .5 + .5 * sin(vW.x * .45 + vW.z * .45 - uTime * 1.6 + sin(vW.y * .7 + uTime) * 1.5); c = mc * (.2 + pat) * px + mc * .08; }
  else if (vK < 2.5) c = mc * (.65 + .35 * sin((vW.x + vW.z) * 1.3 - uTime * 4.));/* the LED strips */
  else if (vK < 3.5) c = mc * 1.8 + .3;/* the lenses */
  else c = vC * (.25 + uRig * 1.4 * glow(vW)) + pools(vW) * .6;/* the floor */
  gl_FragColor = vec4(fogged(c, vW), 1.); }`;
const FIG_V = COMMON + `attribute vec3 aP; attribute float aS, aArm; varying vec3 vW, vB; varying float vG, vF, vY;
void main() { vec2 f = normalize(uFace - aP.xz + vec2(1e-4, 0.)), r = vec2(f.y, -f.x); float up = arm(aP, aS), sc = .9 + fract(aS * 7.31) * .22; vec3 q = position;
  if (aArm > .5) { if (up < .5) q.y = 2.7 - q.y; else q.x += sin(uTime * 2.2 + aS * 30.) * .12 * (q.y - 1.35); }
  vec3 wr = vec3(.25, up > .5 ? 2.02 : .72, 0.); if (up > .5) wr.x += sin(uTime * 2.2 + aS * 30.) * .12 * .67;
  vec3 w = aP + vec3(r.x * q.x + f.x * q.z, q.y * sc + bob(aS), r.y * q.x + f.y * q.z); float fl; vB = band(aP, aS, fl) * lvl(aP, aS) + fl;
  vG = exp(-dot(q - wr, q - wr) * 9.); vF = normal.z; vY = q.y; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const FIG_F = COMMON + LIGHT + `varying vec3 vW, vB; varying float vG, vF, vY;
void main() { vec3 c = vec3(.045, .05, .065) * (.7 + .3 * smoothstep(0., 1.7, vY)) + uRig * glow(vW) * (.08 + .3 * max(vF, 0.)) * smoothstep(.2, 1.8, vY) + vB * vG * .5 + pools(vW) * .2;
  gl_FragColor = vec4(fogged(c, vW), 1.); }`;
const BAND_V = COMMON + `attribute float aS; uniform float uPx; varying vec3 vC;
void main() { vec2 f = normalize(uFace - position.xz + vec2(1e-4, 0.)), r = vec2(f.y, -f.x); float up = arm(position, aS), sc = .9 + fract(aS * 7.31) * .22;
  vec3 q = vec3(.25, up > .5 ? 2.02 : .72, .06); if (up > .5) q.x += sin(uTime * 2.2 + aS * 30.) * .12 * .67;
  vec3 w = position + vec3(r.x * q.x + f.x * q.z, q.y * sc + bob(aS), r.y * q.x + f.y * q.z); float fl; vC = band(position, aS, fl) * lvl(position, aS) + fl * .9;
  vec4 mv = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = max(2.5, uPx * .38 / -mv.z); }`;
const BAND_F = `varying vec3 vC; void main() { vec2 p = gl_PointCoord * 2. - 1.; float r2 = dot(p, p); if (r2 > 1.) discard; float a = exp(-r2 * 3.5); gl_FragColor = vec4(vC * a * 1.4 + a * a * .2, 1.); }`;
const BEAM_V = `attribute vec3 aO, aD, aCl; attribute float aR; varying vec3 vN, vW, vCl; varying float vY;
void main() { float L = max(length(aD), .01); vec3 d = aD / L, t = normalize(abs(d.y) < .99 ? cross(d, vec3(0., 1., 0.)) : vec3(1., 0., 0.)), b = cross(t, d);
  vec3 w = aO + d * position.y * L + (t * position.x + b * position.z) * aR; vN = t * position.x + b * position.z; vW = w; vY = position.y; vCl = aCl;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const BEAM_F = `varying vec3 vN, vW, vCl; varying float vY;
void main() { float e = abs(dot(normalize(vN), normalize(cameraPosition - vW))); float a = pow(e, 1.6) * pow(1. - vY, 1.2) * smoothstep(0., .04, vY);
  gl_FragColor = vec4(vCl * (a + pow(1. - vY, 40.) * 1.5), 1.); }`;

// ---------------------------------------------------------------- geometry: a soup of coloured quads and boxes (kind: 0 solid, 1 screen, 2 strip, 3 lens, 4 floor, 5 seats)
function Soup() { const P = [], C = [], K = [];
  const S = { P, C, K,
    tri(a, b, c, col, k) { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); C.push(col[0], col[1], col[2]); K.push(k); } return S; },
    quad(a, b, c, d, col, k) { S.tri(a, b, c, col, k); S.tri(a, c, d, col, k); return S; },
    box(x0, y0, z0, x1, y1, z1, col, k = 0) { const q = S.quad; q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, k);
      q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k); q([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col, k);
      q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, k); q([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], col, k); return S; },
    prism(cx, cz, r, y0, y1, n, col, k, side = true, top = true) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, pa = [cx + Math.sin(a) * r, cz + Math.cos(a) * r], pb = [cx + Math.sin(b) * r, cz + Math.cos(b) * r];
        if (side) S.quad([pa[0], y0, pa[1]], [pb[0], y0, pb[1]], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]], col, k); if (top) S.tri([cx, y1, cz], [pa[0], y1, pa[1]], [pb[0], y1, pb[1]], col, k); } return S; },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aCo', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.computeBoundingSphere(); return g; } };
  return S; }
// the bowl's plan: a rounded rectangle, offset outward by o
function outline(o, k = 6) { const L = [], a = A - R0, b = B - R0; for (const [cx, cz, s] of [[a, b, 0], [-a, b, 1], [-a, -b, 2], [a, -b, 3]]) for (let j = 0; j <= k; j++) { const t = (s + j / k) * PI / 2; L.push([cx + Math.cos(t) * (R0 + o), cz + Math.sin(t) * (R0 + o)]); } return L; }
function buildBowl() { const S = Soup(), F = hex('#141519'), SEAT = [hex('#4a161c'), hex('#3c1218')], WALL = hex('#1a1c26'), DK = hex('#0e0f15');
  const L0 = outline(0), n = L0.length; for (let i = 0; i < n; i++) { const p = L0[i], q = L0[(i + 1) % n]; S.tri([0, 0, 0], [q[0], 0, q[1]], [p[0], 0, p[1]], F, 4); }/* the floor */
  for (let i = 0; i < n; i++) { const p = L0[i], q = L0[(i + 1) % n]; S.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], H0, q[1]], [p[0], H0, p[1]], WALL, 0);/* the front wall, its LED band */
    const c = outline(-0.03), pc = c[i], qc = c[(i + 1) % n]; S.quad([pc[0], H0 - 0.38, pc[1]], [qc[0], H0 - 0.38, qc[1]], [qc[0], H0 - 0.12, qc[1]], [pc[0], H0 - 0.12, pc[1]], WALL, 2); }
  for (let r = 0; r < NR; r++) { const a = outline(r * TREAD), b = outline((r + 1) * TREAD), h = H0 + r * RISE, col = SEAT[r & 1];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; S.quad([a[i][0], h, a[i][1]], [a[j][0], h, a[j][1]], [b[j][0], h, b[j][1]], [b[i][0], h, b[i][1]], col, 5); S.quad([b[i][0], h, b[i][1]], [b[j][0], h, b[j][1]], [b[j][0], h + RISE, b[j][1]], [b[i][0], h + RISE, b[i][1]], col, 5); }
    if (r === 4 || r === 9) { const f = outline((r + 1) * TREAD - 0.03); for (let i = 0; i < n; i++) { const p = f[i], q = f[(i + 1) % n]; S.quad([p[0], h + 0.1, p[1]], [q[0], h + 0.1, q[1]], [q[0], h + RISE - 0.1, q[1]], [p[0], h + RISE - 0.1, p[1]], WALL, 2); } } }/* (the LED fascia rings between the levels) */
  const T = outline(NR * TREAD), T2 = outline(NR * TREAD - 0.03); for (let i = 0; i < n; i++) { const j = (i + 1) % n;/* the back wall, a second LED ring, the suites' dark glass */
    S.quad([T[i][0], HTOP, T[i][1]], [T[j][0], HTOP, T[j][1]], [T[j][0], HTOP + 6, T[j][1]], [T[i][0], HTOP + 6, T[i][1]], WALL, 0);
    S.quad([T2[i][0], HTOP + 1.1, T2[i][1]], [T2[j][0], HTOP + 1.1, T2[j][1]], [T2[j][0], HTOP + 1.6, T2[j][1]], [T2[i][0], HTOP + 1.6, T2[i][1]], WALL, 2);
    S.quad([T2[i][0], HTOP + 2.4, T2[i][1]], [T2[j][0], HTOP + 2.4, T2[j][1]], [T2[j][0], HTOP + 4.2, T2[j][1]], [T2[i][0], HTOP + 4.2, T2[i][1]], DK, 6); }
  S.box(-2.4, 0, 23.2, 2.4, 1.1, 25, hex('#1c1d24'));/* the FOH desk out front, in its barricade pen */
  const PEN = hex('#474952'); S.box(-4.2, 0, 21.2, 4.2, 1.1, 21.3, PEN).box(-4.2, 0, 26.7, 4.2, 1.1, 26.8, PEN).box(-4.2, 0, 21.2, -4.1, 1.1, 26.8, PEN).box(4.1, 0, 21.2, 4.2, 1.1, 26.8, PEN);
  return S.geo(); }
// the stage: deck, screens, truss and the fixtures' bodies; its fixtures (k: 0 spot, 1 wash, 2 floor beam), where the crowd can't stand
function buildStage(shape, scr) { const S = Soup(), DECK = hex('#17181e'), TR = hex('#3a3b44'), BODY = hex('#25262c'), PA = hex('#0e0e12'), BAR = hex('#474952'), FX = [];
  const fx = (x, y, z, k, yaw, tilt) => { FX.push({ p: [x, y, z], k, yaw, tilt, i: FX.length }); const up = k === 2;
    S.box(x - 0.17, y - (up ? 0 : 0.36), z - 0.17, x + 0.17, y + (up ? 0.3 : 0), z + 0.17, BODY); S.box(x - 0.1, up ? y + 0.3 : y - 0.42, z - 0.1, x + 0.1, up ? y + 0.34 : y - 0.36, z + 0.1, BODY, 3); };
  let face = [0, -26], sp = [0, 8, -26], tgt = [0, 3, -8], sf = [0, -20], out = 50, foot;
  if (shape < 2) { S.box(-13, 0, -32, 13, 1.8, -22, DECK).box(-13, 1.52, -22.03, 13, 1.74, -21.97, DECK, 2);
    if (!scr) S.box(-12, 2.4, -31.4, 12, 12.4, -31.1, DECK, 1);/* the LED wall, or a round screen with a lit rim */
    else { const cy = 7.6, z = -31.15, n = 28; S.box(-0.4, 1.8, -31.6, 0.4, cy, -31.3, TR);
      for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = [Math.sin(a), Math.cos(a)], q = [Math.sin(b), Math.cos(b)];
        S.tri([0, cy, z], [p[0] * 5.4, cy + p[1] * 5.4, z], [q[0] * 5.4, cy + q[1] * 5.4, z], DECK, 1).quad([p[0] * 5.4, cy + p[1] * 5.4, z + 0.02], [q[0] * 5.4, cy + q[1] * 5.4, z + 0.02], [q[0] * 5.8, cy + q[1] * 5.8, z + 0.02], [p[0] * 5.8, cy + p[1] * 5.8, z + 0.02], DECK, 2); } }
    for (const s of [-1, 1]) { S.box(s > 0 ? 18.4 : -19.6, 5.6, -26.2, s > 0 ? 19.6 : -18.4, 11.4, -25.2, PA).box(s * 15.2 - 0.3, 0, -23.4, s * 15.2 + 0.3, 11.5, -22.8, TR).box(s * 15.2 - 0.3, 0, -27.8, s * 15.2 + 0.3, 11.5, -27.2, TR);
      S.box(s > 0 ? 16.4 : -17.6, 5.4, -23, s > 0 ? 17.6 : -16.4, 10.6, -21.8, PA); }
    S.box(-15.5, 10.9, -23.4, 15.5, 11.5, -22.8, TR).box(-15.5, 10.9, -27.8, 15.5, 11.5, -27.2, TR).box(-14, 0, -20.6, 14, 1.15, -20.4, BAR);
    for (let i = 0; i < 8; i++) fx(-12 + i * 24 / 7, 10.9, -23.1, 0, 0, 0.5);
    for (let i = 0; i < 6; i++) fx(-10 + i * 4, 10.9, -27.5, 0, 0, 0.22);
    for (const x of [-9, -4, 4, 9]) fx(x, 10.9, -23.1, 1, PI, 0.42);
    for (let i = 0; i < 6; i++) fx(-10 + i * 4, 1.8, -29.8, 2, (i - 2.5) * 0.12, 0.3);
    foot = (x, z) => z < -19.6;
    if (shape === 1) { S.box(-1.8, 0, -22, 1.8, 1.4, 5.5, DECK).box(-1.83, 1.18, -21.97, -1.77, 1.36, 5.5, DECK, 2).box(1.77, 1.18, -21.97, 1.83, 1.36, 5.5, DECK, 2);
      S.prism(0, 9.5, 4.6, 0, 1.4, 14, DECK, 0).prism(0, 9.5, 4.63, 1.18, 1.36, 14, DECK, 2, true, false);
      for (const s of [-1, 1]) S.box(s * 3.3 - 0.1, 0, -20.5, s * 3.3 + 0.1, 1.15, 4.6, BAR); S.prism(0, 9.5, 6.4, 0, 1.15, 16, BAR, 0, true, false);
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; fx(Math.sin(a) * 3.4, 1.4, 9.5 + Math.cos(a) * 3.4, 2, a, 0.35); }
      foot = (x, z) => z < -19.6 || (Math.abs(x) < 3.6 && z < 6) || Math.hypot(x, z - 9.5) < 6.8; } }
  else { S.prism(0, 0, 8, 0, 1.6, 14, DECK, 0).prism(0, 0, 8.03, 1.36, 1.54, 14, DECK, 2, true, false).prism(0, 0, 10.4, 0, 1.15, 18, BAR, 0, true, false);
    for (const [x0, z0, x1, z1] of [[-9.8, -9.8, 9.8, -9.2], [-9.8, 9.2, 9.8, 9.8], [-9.8, -9.8, -9.2, 9.8], [9.2, -9.8, 9.8, 9.8]]) S.box(x0, 12.6, z0, x1, 13.2, z1, TR);
    S.prism(0, 0, 6.2, 8.4, 11.4, 12, DECK, 1, true, false);
    for (let s = 0; s < 4; s++) for (let i = 0; i < 3; i++) { const u = -6 + i * 6, a = s * PI / 2, x = Math.round(Math.sin(a)) * 9.5 + Math.round(Math.cos(a)) * u, z = Math.round(Math.cos(a)) * 9.5 - Math.round(Math.sin(a)) * u; fx(x, 12.6, z, 0, Math.atan2(x, z), 0.55); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx(Math.sin(a) * 9.5 * 0.95, 12.6, Math.cos(a) * 9.5 * 0.95, 1, a + PI, 0.5); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; fx(Math.sin(a) * 6.8, 1.6, Math.cos(a) * 6.8, 2, a, 0.3); }
    face = [0, 0]; sp = [0, 9, 0]; tgt = [0, 2, 0]; sf = [0, 11]; out = 19; foot = (x, z) => Math.hypot(x, z) < 11; }
  return { geo: S.geo(), FX, face, sp, tgt, sf, out, foot, deck: shape === 2 ? 1.6 : 1.8 }; }
// the crowd: the floor (standing, round the stage) and the bowl's rows (where they're open), one seed each
function buildCrowd(st) { const P = [], Sd = [], g = Q.low ? 1.9 : 1.2, bp = Q.low ? 0.2 : 0.5; let n = 0;
  for (let z = -B + 1.5; z < B - 1.2; z += g) for (let x = -A + 1.2; x < A - 1.2; x += g) { n++; const jx = x + (hash(n * 3) - 0.5) * g * 0.6, jz = z + (hash(n * 7 + 1) - 0.5) * g * 0.6;
    if (sdRR(jx, jz, A, B, R0) > -1.1 || st.foot(jx, jz) || (Math.abs(jx) < 4.6 && jz > 20.8 && jz < 27.2) || (jz > 16 && hash(n * 13) < 0.3)) continue; P.push(jx, 0, jz); Sd.push(hash(n * 11 + 5)); }
  for (let r = 0; r < NR; r++) { const L = outline((r + 0.5) * TREAD, 10), y = H0 + r * RISE;
    for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let s = 0.5; s < d; s += 1.0) { n++; const x = p[0] + (q[0] - p[0]) * s / d, z = p[1] + (q[1] - p[1]) * s / d; if (hash(n * 17) > bp || (st.shape < 2 && z < -19.5)) continue; P.push(x, y, z); Sd.push(hash(n * 11 + 5)); } } }
  return { P: new Float32Array(P), S: new Float32Array(Sd), n: Sd.length }; }
// one figure, facing +z: legs, body, head, and the arm with the band (aArm: raised, or down at the side)
function figure() { const P = [], N = [], AR = [];
  const box = (x0, y0, z0, x1, y1, z1, arm) => { const f = (a, b, c, d, n) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); AR.push(arm); } };
    f([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]); f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); f([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]);
    f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); f([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]); };
  box(-0.17, 0, -0.1, 0.17, 0.86, 0.1, 0); box(-0.22, 0.86, -0.12, 0.22, 1.42, 0.12, 0); box(-0.1, 1.46, -0.1, 0.1, 1.7, 0.1, 0); box(0.2, 1.32, -0.045, 0.3, 2.05, 0.045, 1);
  return { P: new Float32Array(P), N: new Float32Array(N), AR: new Float32Array(AR) }; }

// ---------------------------------------------------------------- building and freeing
function uni() { const H = [], HC = []; for (let i = 0; i < NH; i++) { H.push(new THREE.Vector4(0, 0, 1, 0)); HC.push(new THREE.Vector3()); }
  return { uTime: { value: 0 }, uBeat: { value: 0 }, uPulse: { value: 0 }, uWT: { value: 99 }, uM0: { value: 0 }, uM1: { value: 0 }, uC0: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() },
    uWO: { value: new THREE.Vector2(0, 31) }, uFace: { value: new THREE.Vector2(0, -26) }, uHit: { value: H }, uHitC: { value: HC }, uRig: { value: new THREE.Vector3() }, uBg: { value: new THREE.Color(BG) },
    uSP: { value: new THREE.Vector3() }, uMR: { value: 0 }, uRigL: { value: 1 }, uTarp: { value: 1 }, uPx: { value: 400 },
    uOn: { value: 1 }, uUp: { value: 0 }, uJump: { value: 0 }, uMW: { value: new THREE.Vector4(1, 0, 0, 0) } }; }
function build() { const U = uni(), sc = new THREE.Scene(), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, side: THREE.DoubleSide, ...o });
  const add = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
  const R = CS.R = { U, sc, cam: new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 320), mS: mat(SOLID_V, SOLID_F), mF: mat(FIG_V, FIG_F), mB: mat(BAND_V, BAND_F, add), mL: mat(BEAM_V, BEAM_F, add) };
  R.bowl = new THREE.Mesh(buildBowl(), R.mS); sc.add(R.bowl);
  const fg = figure(); R.fig = fg;
  const bg = new THREE.InstancedBufferGeometry(), cone = new THREE.CylinderGeometry(1, 0.04, 1, 12, 1, true).translate(0, 0.5, 0); bg.setIndex(cone.index); bg.setAttribute('position', cone.attributes.position);
  R.bA = { aO: new Float32Array(NB * 3), aD: new Float32Array(NB * 3), aCl: new Float32Array(NB * 3), aR: new Float32Array(NB) };
  for (const k of ['aO', 'aD', 'aCl']) bg.setAttribute(k, new THREE.InstancedBufferAttribute(R.bA[k], 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('aR', new THREE.InstancedBufferAttribute(R.bA.aR, 1).setUsage(THREE.DynamicDrawUsage));
  R.beams = new THREE.Mesh(bg, R.mL); R.beams.frustumCulled = false; R.beams.renderOrder = 2; sc.add(R.beams); R.cone = cone;
  R.rt = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: true }); setShape(CS.shape); }
function setShape(i) { const R = CS.R; CS.shape = i; CS.cfg.pos = i === 2 ? 1 : 0; if (i < 2) CS.cfg.cat = i; if (R.stage) { R.sc.remove(R.stage, R.crowd, R.bands); R.stage.geometry.dispose(); R.crowd.geometry.dispose(); R.bands.geometry.dispose(); }
  const st = R.st = buildStage(i, CS.cfg.scr); st.shape = i; R.stage = new THREE.Mesh(st.geo, R.mS); R.sc.add(R.stage);
  const cr = buildCrowd(st), fg = R.fig, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(fg.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(fg.N, 3)); g.setAttribute('aArm', new THREE.BufferAttribute(fg.AR, 1));
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(cr.P, 3)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(cr.S, 1)); g.instanceCount = cr.n;
  R.crowd = new THREE.Mesh(g, R.mF); R.crowd.frustumCulled = false; R.sc.add(R.crowd);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(cr.P, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(cr.S, 1));
  R.bands = new THREE.Points(pg, R.mB); R.bands.frustumCulled = false; R.bands.renderOrder = 1; R.sc.add(R.bands); R.n = cr.n;
  const U = R.U; U.uFace.value.set(st.face[0], st.face[1]); U.uSP.value.set(...st.sp); U.uTarp.value = i < 2 ? 1 : 0; R.beams.geometry.instanceCount = st.FX.length;
}
function free() { const R = CS.R; if (!R) return; const gl = renderer.getContext();
  if (CS.fence) { gl.deleteSync(CS.fence); CS.fence = null; } if (CS.pbo) { gl.deleteBuffer(CS.pbo); CS.pbo = null; } CS.pend = false;
  for (const o of [R.bowl, R.stage, R.crowd, R.bands, R.beams]) if (o) o.geometry.dispose(); R.cone.dispose(); for (const m of [R.mS, R.mF, R.mB, R.mL]) m.dispose(); R.rt.dispose();
  CS.R = null; CS.cv = CS.cx = CS.img = CS.u8 = null; CS.RW = CS.RH = 0; CS.ok = false; }

// ---------------------------------------------------------------- colour: the wave starts at the back of the floor
const _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0];
function colOf(m, c, h, o) { return m ? hsv(h, o) : (o[0] = c[0], o[1] = c[1], o[2] = c[2], o); }
const waveK = (x, z) => clamp((CS.W.t * WS - Math.hypot(x, z - 31)) / 3 + 0.5, 0, 1);
function setColour(rgb, mix, live) { const W = CS.W; if (live && W.t * WS > 80) { W.c0 = W.c1 = rgb; return; } if (!live) { W.c0 = W.c1; W.m0 = W.m1; W.t = 0; CS.cheered = false; } W.c1 = rgb; W.m1 = mix ? 1 : 0; }
const pickSw = i => { CS.sw = i; CS.mix = false; CS.look = -1; setColour(hex(PAL[i]), false); };
const pickHue = (h, live) => { CS.hue = clamp(h, 0, 1); CS.sw = -1; CS.mix = false; CS.look = -1; setColour(hsv(CS.hue, [0, 0, 0], 1), false, live); };
const pickMix = on => { CS.mix = on ?? !CS.mix; setColour(CS.sw >= 0 ? hex(PAL[CS.sw]) : hsv(CS.hue, [0, 0, 0], 1), CS.mix); };

// ---------------------------------------------------------------- every frame while it's open: the show, the camera, one render
const SHOTS = [u => [[-15 + 30 * u, 2.6, 0.55], [-5 + 10 * u, 3.5, 0]], u => [[0, 6 - 2.4 * u, 0.98 - 0.7 * u], [0, 5, -0.12]], u => [[-3 + 6 * u, 3.6 + u, 1.0], [0, 4.5, 0]], null,
  u => [[-8 + 5 * u, 4.2, -0.04], [-6 + 12 * u, 1.5, 0.7]]];
const ease = u => u * u * (3 - 2 * u);
function camera(dt) { const R = CS.R, st = R.st, cam = R.cam;
  if (CS.focus) { CS.shotT += dt; if (CS.shotT > SHOT_T) { CS.shotT = 0; CS.shot = (CS.shot + 1) % SHOTS.length; }
    const u = ease(CS.shotT / SHOT_T), S = SHOTS[CS.shot], hx = Math.sin(CS.t * 0.7) * 0.05, hy = Math.sin(CS.t * 0.53 + 1) * 0.04;
    if (!S) { const cz = st.shape < 2 ? -6 : 0, a = -0.9 + 1.4 * u; cam.position.set(Math.sin(a) * 40, 24 - 3 * u, cz + Math.cos(a) * 40); cam.lookAt(0, 2, cz); }
    else { const [p, t] = S(u); cam.position.set(st.sf[0] + p[0] + hx, p[1] + hy, st.sf[1] + p[2] * st.out); cam.lookAt(st.sf[0] + t[0], t[1], st.sf[1] + t[2] * st.out); }
    cam.fov = 42; }
  else { const T = st.tgt, cp = Math.cos(CS.pitch); cam.position.set(T[0] + Math.sin(CS.yaw) * cp * CS.dist, T[1] + Math.sin(CS.pitch) * CS.dist, T[2] + Math.cos(CS.yaw) * cp * CS.dist); cam.lookAt(T[0], T[1], T[2]); cam.fov = 50; } }
function show(dt) { const R = CS.R, U = R.U, W = CS.W, st = R.st, FX = st.FX, t = CS.t;
  W.t = Math.min(W.t + dt, 99); CS.beat += dt * BPM / 60; const e = Math.min(1, dt * 3);
  const pt = CS.pulse ? 1 : CS.focus ? 0.5 : 0; CS.pa += (pt - CS.pa) * e;
  for (let i = 0; i < 4; i++) { CS.mw[i] += ((CS.bm === i + 1 ? 1 : 0) - CS.mw[i]) * e; CS.ph[i] += (((CS.focus && !CS.move ? 1 : CS.move) === i ? 1 : 0) - CS.ph[i]) * e; }
  CS.bon += ((CS.bm ? 1 : 0) - CS.bon) * e; CS.ue += (CS.arms - CS.ue) * e; CS.je += (CS.jump - CS.je) * e; CS.gme = (CS.gme ?? CS.gm) + (CS.gm - (CS.gme ?? CS.gm)) * e;
  U.uMW.value.set(...CS.mw); U.uOn.value = CS.bon; U.uUp.value = CS.ue; U.uJump.value = CS.je;
  const rl = (1 - CS.pa * 0.45 * (1 - Math.pow(0.5 + 0.5 * Math.cos(CS.beat * TAU), 2))) * CS.gme, ks = waveK(st.sp[0], st.sp[2]);
  lerp3(colOf(W.m0, W.c0, t * 0.05, _a), colOf(W.m1, W.c1, t * 0.05, _b), ks, _c); U.uRig.value.set(_c[0] * rl, _c[1] * rl, _c[2] * rl); U.uMR.value = W.m0 + (W.m1 - W.m0) * ks; U.uRigL.value = rl;
  if (ks > 0.5 && !CS.cheered) { CS.cheered = true; if (CS.cheerT <= 0) { CS.cheerT = 3; try { recPlay('cheer', { vol: 0.12 }); } catch (e) {} } } CS.cheerT -= dt;/* (the rig takes it: a soft cheer) */
  U.uTime.value = t; U.uBeat.value = CS.beat; U.uPulse.value = CS.pa; U.uWT.value = W.t; U.uM0.value = W.m0; U.uM1.value = W.m1; U.uC0.value.set(...W.c0); U.uC1.value.set(...W.c1);
  // the fixtures: each its own colour (as the wave reaches it), moving as the console says (Park, Sweep, Fan, Circles: blended as
  // they change); the spots and washes leave pools
  const sp = 0.45 + CS.pa * 0.5, A1 = R.bA, P = CS.ph; let h = 0;
  for (const f of FX) { const i = f.i, k = waveK(f.p[0], f.p[2]), sd = (i % 8) / 7 - 0.5; let pn, tl, L, rad, it;
    const sw = Math.sin(t * sp), fan = Math.sin(t * sp * 0.6), cA = t * sp * 1.3 + i * 0.7;/* (sweep: all as one; fan: open and close from the centre; circles: each round its own) */
    if (f.k === 0) { pn = f.yaw + P[1] * 0.55 * sw + P[2] * sd * 1.3 * fan + P[3] * 0.4 * Math.sin(cA); tl = f.tilt + P[1] * 0.22 * Math.sin(t * sp * 0.73) + P[2] * 0.1 * fan + P[3] * 0.2 * Math.cos(cA); }
    else if (f.k === 1) { pn = f.yaw + (1 - P[0]) * 0.12 * Math.sin(t * 0.3 + i); tl = f.tilt + (1 - P[0]) * 0.05 * Math.sin(t * 0.4 + i); }
    else { pn = f.yaw + P[1] * 0.45 * sw + P[2] * sd * 0.9 * fan + P[3] * 0.35 * Math.sin(cA); tl = 0.12 + f.tilt * (0.5 + 0.5 * (P[0] + (1 - P[0]) * Math.sin(t * sp * 0.6 + i + P[3] * Math.cos(cA)))); }
    const s = Math.sin(tl), dx = s * Math.sin(pn), dz = s * Math.cos(pn), dy = f.k === 2 ? Math.cos(tl) : -Math.cos(tl), yh = f.k === 1 ? st.deck : 0;
    L = f.k === 2 ? 26 : Math.min(70, (f.p[1] - yh) / Math.max(0.05, -dy)); rad = f.k === 0 ? 0.065 * L + 0.1 : f.k === 1 ? 0.3 * L : 0.05 * L + 0.08; it = (f.k === 0 ? 0.5 : f.k === 1 ? 0.13 : 0.45) * rl;
    lerp3(colOf(W.m0, W.c0, i * 0.13 + t * 0.05, _a), colOf(W.m1, W.c1, i * 0.13 + t * 0.05, _b), k, _c);
    A1.aO.set(f.p, i * 3); A1.aD[i * 3] = dx * L; A1.aD[i * 3 + 1] = dy * L; A1.aD[i * 3 + 2] = dz * L; A1.aR[i] = rad; A1.aCl[i * 3] = _c[0] * it; A1.aCl[i * 3 + 1] = _c[1] * it; A1.aCl[i * 3 + 2] = _c[2] * it;
    if (f.k < 2 && h < NH) { U.uHit.value[h].set(f.p[0] + dx * L, f.p[2] + dz * L, rad * 1.15, yh); U.uHitC.value[h].set(_c[0] * it * 1.6, _c[1] * it * 1.6, _c[2] * it * 1.6); h++; } }
  for (; h < NH; h++) U.uHitC.value[h].set(0, 0, 0);
  for (const k of ['aO', 'aD', 'aCl', 'aR']) R.beams.geometry.attributes[k].needsUpdate = true; }
// the render, two ways. Usually: drawn into the corner of the game's own canvas and copied straight into a small canvas in the same task
// (a GPU copy, ~0.1 ms; the game's frame paints over it right after). Under a look that holds frames (VIBE.fps: the game may skip its
// redraw) into a target instead, read back a frame later through a pixel buffer and a fence (as the Zoomies self view; ~3-5 ms here)
function frame(k, gl) { const R = CS.R, cv = renderer.domElement, gpu = !VIBE.fps;
  if (CS.pend) { const r = gl.clientWaitSync(CS.fence, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(CS.fence); CS.fence = null;
    if (!CS.up) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, CS.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, CS.u8); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); CS.cx.putImageData(CS.img, 0, 0); CS.ok = true; } CS.pend = false; }
  const asp = CS.focus ? 9 / 16 : VH / VW; let w = Math.round(Math.min((CS.focus ? LW : VW) * k, Q.low ? 560 : 960)); if (gpu) w = Math.min(w, cv.width, Math.floor(cv.height / asp)); const h = Math.round(w * asp);
  if (w < 64) return;
  if (w !== CS.RW || h !== CS.RH || gpu !== CS.up) { CS.RW = w; CS.RH = h; CS.up = gpu; if (!CS.cv) CS.cv = document.createElement('canvas'); CS.cv.width = w; CS.cv.height = h; CS.cx = CS.cv.getContext('2d'); CS.ok = false;
    if (!gpu) { R.rt.setSize(w, h); CS.img = CS.cx.createImageData(w, h); CS.u8 = new Uint8Array(CS.img.data.buffer); if (!CS.pbo) CS.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, CS.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } }
  const cam = R.cam; cam.aspect = w / h; CS.vo = (CS.vo || 0) + (((CS.focus || !CS.panel) ? 0 : 0.15) - (CS.vo || 0)) * 0.12;/* (a panel open: the frame slides right, the stage clear of it) */
  if (CS.vo > 0.002) cam.setViewOffset(w, h, -CS.vo * w, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.U.uPx.value = h / (2 * Math.tan(cam.fov * PI / 360));
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(_cc), ca = renderer.getClearAlpha(); renderer.autoClear = true; renderer.setClearColor(BG, 1);
  if (gpu) { const vp = renderer.getViewport(_v1), sc = renderer.getScissor(_v2), st = renderer.getScissorTest(); renderer.setRenderTarget(null); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
    renderer.render(R.sc, cam); CS.cx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); CS.ok = true; renderer.setViewport(vp); renderer.setScissor(sc); renderer.setScissorTest(st); }
  else { renderer.setRenderTarget(R.rt); renderer.render(R.sc, cam);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, CS.pbo); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); CS.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); CS.pend = true; }
  renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.setClearColor(cc, ca); }
const _v1 = new THREE.Vector4(), _v2 = new THREE.Vector4();
const _cc = new THREE.Color();
const SHOT_N = ['Center Floor', 'Stage Front', 'Lower Bowl', 'Upper Corner', 'Downstage'];/* (the real app's angle names, as its , . readout shows them) */
function setFocus(on) { if (CS.focus === on) return; CS.focus = on; CS.drag = null; CS.slide = null; if (on) { CS.shot = 0; CS.shotT = 0; addEventListener('pointerdown', anyClick, true); } else removeEventListener('pointerdown', anyClick, true);
  const ph = document.querySelector('#pcview .ph'); if (ph) ph.style.visibility = on ? 'hidden' : ''; }
function anyClick(e) { if (!CS.focus) return; e.preventDefault(); e.stopImmediatePropagation(); setFocus(false); }/* (focus: any click comes back, before the desktop sees it) */

// ---------------------------------------------------------------- the window, in the real app's own look: the 3D view fills it, CONSOLE and FOCUS
// top right (its CONSOLE / DIRECTOR pair), the Show Control console floating at the left (tabs icon over label, one accent per page, preset
// tiles, pressable buttons, round swatches, flat sliders), and the BUILD pill bottom left opening the Builder (its gold segment rows)
const TABS = [['Show', '#FFB000', 'play'], ['Lights', '#FF6A3D', 'sun'], ['Crowd', '#FF3EA5', 'crowd']], INK = '#F2F4F8', INK2 = '#A9B1C0', INK3 = '#6C7588', GOLD = '#d9b260';
const LOOKS = [{ n: 'Warm glow', s: 'Gentle wash', g: 'sun', c: 2, mv: 0, bm: 1 }, { n: 'Slow sweep', s: 'Beams glide', g: 'beam', c: -1, mv: 1, bm: 1 },
  { n: 'Party circles', s: 'Everything moving', g: 'circles', c: -1, mv: 3, bm: 3, j: 1 }, { n: 'Ocean blue', s: 'Cool blue sweep', g: 'wave', c: 8, mv: 1, bm: 2 },
  { n: 'Fire', s: 'Red circles', g: 'fire', c: 0, mv: 3, bm: 4 }, { n: 'Rainbow', s: 'Every colour', g: 'rainbow', c: 'mix', mv: 2, bm: 1 },
  { n: 'UV glow', s: 'Pre-show violet', g: 'moon', c: 9, mv: 0, bm: 1 }, { n: 'Lights off', s: 'Everything dark', g: 'off', c: -1, mv: 0, bm: 0, gm: 0.04 }];
const CROWD = [['Wristbands off', 'Dark crowd', 'off'], ['Soft glow', 'Everyone lit, still', 'dot'], ['Mexican wave', 'Rolls round the bowl', 'wave'], ['Rainbow party', 'All colours', 'rainbow'],
  ['Heartbeat', 'Pulse together', 'heart'], ['Twinkle', 'Random sparkle', 'spark'], ['Crowd jumps', 'To the beat', 'up'], ['Hands up', 'Arms raised', 'hand']];
const MOVES = ['Park', 'Sweep', 'Fan', 'Circles'], BROWS = [['Position', 'pos', ['Far', 'Middle']], ['Catwalk', 'cat', ['None', '14 m']], ['Screen', 'scr', ['Wall', 'Circle']]];
const setBm = m => { CS.bm = m; CS.pulse = m === 3; };
function applyLook(i) { const L = LOOKS[i]; if (L.c === 'mix') pickMix(true); else if (L.c >= 0) pickSw(L.c); CS.move = L.mv; setBm(L.bm); CS.jump = L.j ? 1 : 0; CS.arms = 0; CS.gm = L.gm ?? 1; CS.look = i; }
const crowdOn = i => [CS.bm === 0, CS.bm === 1 && !CS.mix, CS.bm === 2, CS.mix, CS.bm === 3, CS.bm === 4, CS.jump > 0, CS.arms > 0][i];
function crowdTile(i) { CS.look = -1; if (i === 3) { pickMix(); if (!CS.bm) setBm(1); return; } if (i === 6) { CS.jump = CS.jump ? 0 : 1; return; } if (i === 7) { CS.arms = CS.arms ? 0 : 1; return; }
  if (i === 1 && CS.mix) pickMix(false); setBm(i === 4 && CS.bm === 3 ? 1 : [0, 1, 2, 0, 3, 4][i]); }
function setBuild(k, v) { if (CS.cfg[k] === v) return; CS.cfg[k] = v; CS.applT = 0.32; setShape(CS.cfg.pos ? 2 : CS.cfg.cat ? 1 : 0); }

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
const lite = h => { const v = hex(h); return `rgb(${v.map(u => (u * 0.85 + 0.15) * 255 | 0).join(',')})`; };/* (its color-mix(accent 85%, #fff)) */
function font(c, w, px, sp) { c.font = `${w} ${px}px Inter, sans-serif`; c.letterSpacing = (sp || 0) + 'px'; }
function say(c, s, x, y, w, px, col, al = 'left', sp = 0, caps = false) { font(c, w, px, sp); c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(caps ? s.toUpperCase() : s, x + (al === 'center' ? sp / 2 : 0), y); c.letterSpacing = '0px'; }
function wid(c, s, w, px, sp = 0, caps = false) { font(c, w, px, sp); const m = c.measureText(caps ? s.toUpperCase() : s).width; c.letterSpacing = '0px'; return m; }
const reg = (id, x, y, w, h) => CS.hits.push([id, x, y, w, h]), SL = {};
function hueGrad(c, x0, x1) { const G = c.createLinearGradient(x0, 0, x1, 0), o = [0, 0, 0]; for (let i = 0; i <= 12; i++) { hsv(i / 12, o, 1); G.addColorStop(i / 12, `rgb(${o[0] * 255 | 0},${o[1] * 255 | 0},${o[2] * 255 | 0})`); } return G; }
function blit(c, x, y, w, h, sx, sy, sw, sh) { c.imageSmoothingEnabled = true; if (CS.up) { c.drawImage(CS.cv, sx, sy, sw, sh, x, y, w, h); return; } c.save(); c.translate(x, y + h); c.scale(1, -1); c.drawImage(CS.cv, sx, CS.RH - sy - sh, sw, sh, 0, 0, w, h); c.restore(); }/* (read back: upside down) */
// its pressable: a dark lip under a faint raised face with a lit top edge; on, it takes the page colour
function press(c, x, y, w, h, r, on, acc) { c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, x, y + 2, w, h, r); c.fill(); c.fillStyle = '#0e1017'; rr(c, x, y, w, h, r); c.fill();
  if (on) { c.save(); c.shadowColor = rgba(acc, 0.35); c.shadowBlur = 12; c.fillStyle = rgba(acc, 0.2); rr(c, x, y, w, h, r); c.fill(); c.restore(); c.strokeStyle = rgba(acc, 0.55); c.lineWidth = 1; rr(c, x + 0.5, y + 0.5, w - 1, h - 1, r); c.stroke(); }
  else { const G = c.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, 'rgba(255,255,255,.075)'); G.addColorStop(1, 'rgba(255,255,255,.03)'); c.fillStyle = G; rr(c, x, y, w, h, r); c.fill(); c.fillStyle = 'rgba(255,255,255,.075)'; c.fillRect(x + r, y, w - 2 * r, 1); } }
function glyph(c, g, x, y, col) { c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = 1.3; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (g === 'play' || g === 'beam') { if (g === 'play') { c.moveTo(x - 3, y - 5); c.lineTo(x - 3, y + 5); c.lineTo(x + 5, y); } else { c.moveTo(x, y - 6); c.lineTo(x + 5, y + 5); c.lineTo(x - 5, y + 5); } c.closePath(); }
  else if (g === 'sun') { c.arc(x, y, 2.6, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * PI / 4; c.moveTo(x + Math.cos(a) * 4.4, y + Math.sin(a) * 4.4); c.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); } }
  else if (g === 'crowd') { c.arc(x - 3, y - 2.5, 2, 0, TAU); c.moveTo(x + 5, y - 2.5); c.arc(x + 3, y - 2.5, 2, 0, TAU); c.moveTo(x - 6.5, y + 5.5); c.quadraticCurveTo(x - 3, y - 0.5, x + 0.5, y + 5.5); c.moveTo(x - 0.5, y + 5.5); c.quadraticCurveTo(x + 3, y - 0.5, x + 6.5, y + 5.5); }
  else if (g === 'circles') { c.arc(x, y - 1.5, 3.6, 0, TAU); c.moveTo(x - 6, y + 2.5); c.quadraticCurveTo(x, y + 8.5, x + 6, y + 2.5); }
  else if (g === 'wave') { c.moveTo(x - 6, y); for (let i = 1; i <= 12; i++) c.lineTo(x - 6 + i, y - Math.sin(i / 12 * TAU) * 3); }
  else if (g === 'fire') { c.moveTo(x, y + 6); c.bezierCurveTo(x + 6, y + 6, x + 5, y - 1, x + 1, y - 6); c.bezierCurveTo(x + 1, y - 2, x - 2, y - 2, x - 2, y - 4); c.bezierCurveTo(x - 6, y, x - 5, y + 6, x, y + 6); }
  else if (g === 'rainbow') { c.arc(x, y + 4, 6, PI, 0); c.moveTo(x - 3, y + 4); c.arc(x, y + 4, 3, PI, 0); }
  else if (g === 'off') { c.arc(x, y + 0.5, 5, -PI * 0.3, PI * 1.3); c.moveTo(x, y - 6); c.lineTo(x, y - 0.5); }
  else if (g === 'moon') { c.arc(x, y, 5, PI * 0.3, PI * 1.7); c.arc(x + 2.6, y, 3.8, PI * 1.45, PI * 0.55, true); c.closePath(); }
  else if (g === 'dot') { c.arc(x, y, 1.8, 0, TAU); c.fill(); }
  else if (g === 'heart') { c.moveTo(x, y + 5); c.bezierCurveTo(x - 7, y, x - 4, y - 6, x, y - 2); c.bezierCurveTo(x + 4, y - 6, x + 7, y, x, y + 5); }
  else if (g === 'spark') { for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 3.4 : 5.6; c.moveTo(x + Math.cos(a) * 1.6, y + Math.sin(a) * 1.6); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } }
  else if (g === 'up') { c.moveTo(x, y + 6); c.lineTo(x, y - 5); c.moveTo(x - 4, y - 1); c.lineTo(x, y - 5); c.lineTo(x + 4, y - 1); }
  else if (g === 'hand') { c.roundRect ? c.roundRect(x - 4, y - 1, 8, 7, 2.5) : c.rect(x - 4, y - 1, 8, 7); for (const u of [-2.4, 0, 2.4]) { c.moveTo(x + u, y - 1); c.lineTo(x + u, y - 5.5); } }
  else if (g === 'hex') { for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 4.6, y + Math.sin(a) * 4.6); } c.closePath(); c.fill(); }
  c.stroke(); c.restore(); }
function tile(c, id, x, y, w, h, name, sub, g, on, acc) { press(c, x, y, w, h, 10, on, acc);
  c.fillStyle = on ? acc : rgba(acc, 0.14); rr(c, x + 6, y + (h - 24) / 2, 24, 24, 7); c.fill(); if (!on) { c.strokeStyle = rgba(acc, 0.22); c.lineWidth = 1; c.stroke(); }
  glyph(c, g, x + 18, y + h / 2, on ? '#0C0E14' : acc); say(c, name, x + 36, y + h / 2 - 5.5, 700, 9.5, INK); say(c, sub, x + 36, y + h / 2 + 6.5, 400, 7.5, INK3); reg(id, x, y, w, h); }
function section(c, x, y, w, h, title, acc) { c.fillStyle = 'rgba(255,255,255,.03)'; rr(c, x, y, w, h, 11); c.fill(); c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 1; rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 11); c.stroke();
  c.save(); c.shadowColor = acc; c.shadowBlur = 6; c.fillStyle = acc; rr(c, x + 10, y + 11.5, 5, 5, 1.5); c.fill(); c.restore(); say(c, title, x + 21, y + 14.5, 700, 7.5, INK2, 'left', 1.1, true); }
function slider(c, id, label, x, y, w, v, acc, hue) { say(c, label, x, y, 600, 7.5, INK2, 'left', 0.6, true); const tx = x + 74, tw = w - 80, mx = tx + v * tw, on = CS.slide && CS.slide.id === id;
  if (hue) { c.fillStyle = hueGrad(c, tx, tx + tw); rr(c, tx, y - 3, tw, 6, 3); c.fill(); } else { c.fillStyle = 'rgba(0,0,0,.5)'; rr(c, tx, y - 3, tw, 6, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.075)'; c.fillRect(tx + 3, y + 2.5, tw - 6, 0.6); }
  c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, mx - 6, y - 4.5, 12, 12, 4); c.fill(); if (on) { c.save(); c.shadowColor = acc; c.shadowBlur = 10; c.fillStyle = acc; rr(c, mx - 6.5, y - 6.5, 13, 13, 4); c.fill(); c.restore(); }
  else { const G = c.createLinearGradient(0, y - 6, 0, y + 6); G.addColorStop(0, '#F6F7FA'); G.addColorStop(1, '#C9CED9'); c.fillStyle = G; rr(c, mx - 6, y - 6, 12, 12, 4); c.fill(); }
  SL[id] = [tx, tw]; reg(id, tx - 7, y - 9, tw + 14, 18); }
function swatches(c, x, y, acc) { PAL.forEach((col, i) => { const cx = x + 10 + (i % 8) * 25, cy = y + 10 + (i >> 3) * 25, on = !CS.mix && CS.sw === i;
    if (on) { c.save(); c.shadowColor = acc; c.shadowBlur = 9; c.strokeStyle = acc; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 12.5, 0, TAU); c.stroke(); c.restore(); }
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(cx, cy + 1.5, 9, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 9, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; c.stroke(); reg(i, cx - 12, cy - 12, 24, 24); }); }
function closeX(c, id, x, y, col, bg) { if (bg) { c.fillStyle = bg; rr(c, x, y, 20, 20, 6); c.fill(); } c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 7, y + 7); c.lineTo(x + 13, y + 13); c.moveTo(x + 13, y + 7); c.lineTo(x + 7, y + 13); c.stroke(); reg(id, x - 2, y - 2, 24, 24); }
function consolePanel(c) { const x = VX + 10, y = VY + 48, w = 250, acc = TABS[CS.tab][1], ops = []; let cy = y + 86;
  const deck = (list, on, pre) => { const tw = (w - 26) / 2, y0 = cy; list.forEach((L, i) => { const tx = x + 10 + (i % 2) * (tw + 6), ty = y0 + (i >> 1) * 39; ops.push(() => tile(c, pre + i, tx, ty, tw, 34, L.n || L[0], L.s || L[1], L.g || L[2], on(i), acc)); }); cy += Math.ceil(list.length / 2) * 39 + 3; };
  if (CS.tab === 0) deck(LOOKS, i => CS.look === i, 'look');
  else if (CS.tab === 1) { const sy = cy, sy2 = cy + 88;
    ops.push(() => { section(c, x + 10, sy, w - 20, 82, 'Whole rig', acc); let bx = x + 20; MOVES.forEach((m, i) => { const bw = wid(c, m, 600, 9) + 18, on = CS.move === i; press(c, bx, sy + 26, bw, 22, 8, on, acc); say(c, m, bx + bw / 2, sy + 37, 600, 9, on ? lite(acc) : INK, 'center'); reg('mv' + i, bx, sy + 26, bw, 22); bx += bw + 6; });
      slider(c, 'gm', 'Grand master', x + 20, sy + 65, w - 40, CS.gm, acc); });
    ops.push(() => { section(c, x + 10, sy2, w - 20, 104, 'Color', acc); swatches(c, x + 17, sy2 + 23, acc); slider(c, 'hue', 'Custom', x + 20, sy2 + 87, w - 40, CS.hue, acc, true); }); cy += 88 + 110; }
  else { deck(CROWD, crowdOn, 'crowd'); const sy = cy; ops.push(() => { section(c, x + 10, sy, w - 20, 76, 'Wristbands', acc); swatches(c, x + 17, sy + 23, acc); }); cy += 82; }
  const h = cy - y + 6;
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 26; c.shadowOffsetY = 10; c.fillStyle = 'rgba(12,14,20,.95)'; rr(c, x, y, w, h, 16); c.fill(); c.restore();
  let G = c.createLinearGradient(0, y, 0, y + 90); G.addColorStop(0, 'rgba(255,255,255,.035)'); G.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = G; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; rr(c, x - 0.5, y - 0.5, w + 1, h + 1, 16.5); c.stroke(); c.fillStyle = 'rgba(255,255,255,.075)'; c.fillRect(x + 16, y, w - 32, 1);
  G = c.createLinearGradient(x + 18, 0, x + w - 18, 0); G.addColorStop(0, rgba(acc, 0)); G.addColorStop(0.5, acc); G.addColorStop(1, rgba(acc, 0)); c.save(); c.shadowColor = acc; c.shadowBlur = 10; c.fillStyle = G; c.fillRect(x + 18, y, w - 36, 1.5); c.restore();/* (its power light) */
  say(c, 'Show control', x + 16, y + 20, 700, 10.5, INK, 'left', 0.9, true); closeX(c, 'conx', x + w - 30, y + 10, INK2, 'rgba(255,255,255,.055)');
  c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, x + 10, y + 36, w - 20, 44, 12); c.fill(); c.fillStyle = 'rgba(255,255,255,.075)'; c.fillRect(x + 22, y + 79, w - 44, 0.6);
  const tb = (w - 28 - 8) / 3; TABS.forEach(([n, a, g], i) => { const tx = x + 14 + i * (tb + 4), ty = y + 40, on = CS.tab === i;
    if (on) { c.save(); c.shadowColor = rgba(a, 0.18); c.shadowBlur = 12; c.fillStyle = rgba(a, 0.13); rr(c, tx, ty, tb, 36, 9); c.fill(); c.restore(); c.fillStyle = a; c.fillRect(tx + 8, ty + 34, tb - 16, 2); }
    glyph(c, g, tx + tb / 2, ty + 12, on ? a : INK3); say(c, n, tx + tb / 2, ty + 27, 700, 7, on ? a : INK3, 'center', 0.9, true); reg('tab' + i, tx, ty, tb, 36); });
  for (const f of ops) f(); }
function builder(c) { const w = 236, rh = 46, h = 40 + BROWS.length * rh + 6, x = VX + 10, y = VY + VH - 48 - h;
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.fillStyle = 'rgba(13,13,17,.92)'; rr(c, x, y, w, h, 12); c.fill(); c.restore();
  c.strokeStyle = rgba(GOLD, CS.applT > 0 ? 0.9 : 0.3); c.lineWidth = 1; rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 12); c.stroke();/* (its gold handshake as the room changes) */
  glyph(c, 'hex', x + 17, y + 17, GOLD); say(c, 'Builder', x + 27, y + 17.5, 800, 8.5, GOLD, 'left', 1.5, true); closeX(c, 'bldx', x + w - 28, y + 7, '#8a877e');
  c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x, y + 33, w, 1);
  BROWS.forEach(([label, k, opts], r) => { const ry = y + 40 + r * rh, off = k !== 'pos' && CS.cfg.pos === 1, n = opts.length, sw = (w - 28 - 5 * (n - 1)) / n; c.globalAlpha = off ? 0.32 : 1;
    say(c, label, x + 14, ry + 7, 700, 7.5, '#97917f', 'left', 1.2, true); if (off) { const lw = wid(c, label, 700, 7.5, 1.2, true); c.strokeStyle = 'rgba(242,238,226,.2)'; rr(c, x + 20 + lw, ry + 2, 26, 10, 3); c.stroke(); say(c, 'Auto', x + 33 + lw, ry + 7.5, 700, 6, 'rgba(242,238,226,.45)', 'center', 0.7, true); }
    opts.forEach((o, j) => { const bx = x + 14 + j * (sw + 5), by = ry + 16, sel = off ? k === 'cat' && j === 0 : CS.cfg[k] === j;/* (locked by a middle stage: no catwalk, its own drum screen) */
      if (sel) { const G = c.createLinearGradient(0, by, 0, by + 22); G.addColorStop(0, '#e7c37a'); G.addColorStop(1, '#cfa452'); c.save(); c.shadowColor = 'rgba(217,178,96,.3)'; c.shadowBlur = 10; c.shadowOffsetY = 2; c.fillStyle = G; rr(c, bx, by, sw, 22, 8); c.fill(); c.restore(); }
      else { c.fillStyle = 'rgba(255,255,255,.045)'; rr(c, bx, by, sw, 22, 8); c.fill(); c.strokeStyle = 'rgba(255,255,255,.08)'; rr(c, bx + 0.5, by + 0.5, sw - 1, 21, 8); c.stroke(); }
      say(c, o, bx + sw / 2, by + 11.5, sel ? 800 : 600, 9, sel ? '#191307' : '#cfcabb', 'center'); if (!off) reg('b' + k + j, bx, by, sw, 22); });
    c.globalAlpha = 1; }); }
function topBar(c) { const G = c.createLinearGradient(0, VY, 0, VY + 52); G.addColorStop(0, 'rgba(8,9,13,.85)'); G.addColorStop(0.7, 'rgba(8,9,13,.5)'); G.addColorStop(1, 'rgba(8,9,13,0)'); c.fillStyle = G; c.fillRect(VX, VY, VW, 52);
  let x = VX + VW - 12; const y = VY + 11, acc = '#FFB000';
  for (const [id, s] of [['focus', 'Focus'], ['conbtn', 'Console']]) { const w = wid(c, s, 700, 8.5, 1.2, true) + 30, on = id === 'conbtn' && CS.panel === 'con'; x -= w;
    c.fillStyle = '#05060A'; rr(c, x, y + 3, w, 26, 9); c.fill(); const B = c.createLinearGradient(0, y, 0, y + 26); B.addColorStop(0, '#1B1F2A'); B.addColorStop(1, '#0F121A'); c.fillStyle = B; rr(c, x, y, w, 26, 9); c.fill(); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + 9, y, w - 18, 1);
    if (on) { c.save(); c.shadowColor = rgba(acc, 0.5); c.shadowBlur = 14; c.fillStyle = acc; c.fillRect(x + 7, y + 24, w - 14, 2); c.restore(); }
    say(c, s, x + w / 2, y + 13.5, 700, 8.5, on ? acc : INK, 'center', 1.2, true); reg(id, x, y, w, 26); x -= 8; }
  const on = CS.panel === 'build', fy = VY + VH - 38, fw = wid(c, 'Build', 700, 8.5, 1.4, true) + 62, fx = VX + 10, col = on ? '#17130a' : '#e9d9ac';/* the BUILD pill */
  c.fillStyle = on ? GOLD : 'rgba(16,16,20,.82)'; rr(c, fx, fy, fw, 26, 13); c.fill(); c.strokeStyle = on ? GOLD : rgba(GOLD, 0.45); c.lineWidth = 1; rr(c, fx + 0.5, fy + 0.5, fw - 1, 25, 13); c.stroke();
  glyph(c, 'hex', fx + 16, fy + 13, col); say(c, 'Build', fx + 27, fy + 13.5, 700, 8.5, col, 'left', 1.4, true);
  c.globalAlpha = 0.55; c.strokeStyle = col; rr(c, fx + fw - 22, fy + 6.5, 13, 13, 3); c.stroke(); say(c, 'B', fx + fw - 15.5, fy + 13.5, 600, 7.5, col, 'center'); c.globalAlpha = 1; reg('fab', fx, fy, fw, 26); }
function hitAt(x, y) { for (let i = CS.hits.length - 1; i >= 0; i--) { const [id, hx, hy, w, h] = CS.hits[i]; if (x >= hx && x <= hx + w && y >= hy && y <= hy + h) return id; } return null; }
function slideTo(x) { const s = CS.slide, [tx, tw] = SL[s.id], v = clamp((x - tx) / tw, 0, 1); if (s.id === 'hue') pickHue(v, s.live); else { CS.gm = v; CS.look = -1; } s.live = true; }
function act(id) { if (typeof id === 'number') { pickSw(id); return; }
  if (id === 'conbtn') CS.panel = CS.panel === 'con' ? null : 'con'; else if (id === 'fab') CS.panel = CS.panel === 'build' ? null : 'build'; else if (id === 'conx' || id === 'bldx') CS.panel = null;
  else if (id === 'focus') setFocus(true); else if (id.startsWith('tab')) CS.tab = +id[3]; else if (id.startsWith('look')) applyLook(+id.slice(4)); else if (id.startsWith('crowd')) crowdTile(+id.slice(5));
  else if (id.startsWith('mv')) { CS.move = +id[2]; CS.look = -1; } else if (id[0] === 'b') setBuild(id.slice(1, 4), +id[4]); }

export const STAGE_APP = {
  name: 'Creative Stage',
  icon(c, x, y, s) { c.fillStyle = '#100c1e'; c.fillRect(x, y, s, s); c.fillStyle = '#4a4660'; c.fillRect(x + s * 0.12, y + s * 0.13, s * 0.76, s * 0.05);
    for (const [col, u] of [['#ff4ab8', 0.3], ['#22d8e8', 0.5], ['#ffd23a', 0.7]]) { c.globalAlpha = 0.6; c.fillStyle = col; c.beginPath(); c.moveTo(x + s * u, y + s * 0.18); c.lineTo(x + s * (u - 0.16), y + s * 0.64); c.lineTo(x + s * (u + 0.16), y + s * 0.64); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = '#2c2644'; c.fillRect(x + s * 0.14, y + s * 0.62, s * 0.72, s * 0.08);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { c.fillStyle = ['#ff4ab8', '#22d8e8', '#ffd23a'][(i + r) % 3]; c.beginPath(); c.arc(x + s * (0.17 + i * 0.11 + r * 0.05), y + s * (0.79 + r * 0.09), s * 0.025, 0, TAU); c.fill(); } },
  open() { if (CS.on) return; CS.on = true; CS.t = 0; CS.focus = false; CS.slide = null; CS.W.t = 0; CS.W.m0 = 0; CS.W.c0 = [0.05, 0.05, 0.08]; CS.cheered = false;/* (the lights come up through the crowd as it opens) */
    try { build(); } catch (e) { console.error('creative stage:', e); CS.on = false; free(); } },
  close() { if (!CS.on) return; setFocus(false); CS.on = false; free(); },
  update(dt, k) { if (!CS.on || !CS.R) return; const t0 = performance.now(); dt = Math.min(dt, 0.1); CS.t += dt; CS.applT = Math.max(0, CS.applT - dt); CS.fps = CS.fps * 0.95 + 0.05 / Math.max(dt, 1e-3);
    show(dt); camera(dt); try { frame(k, renderer.getContext()); } catch (e) { console.error('creative stage:', e); this.close(); } CS.ms = CS.ms * 0.9 + (performance.now() - t0) * 0.1; },
  draw(c) { if (!CS.on) return; CS.hits.length = 0;
    if (CS.focus) { c.fillStyle = '#000'; c.fillRect(0, 0, LW, LH); if (CS.ok) blit(c, 0, 0, LW, LH, 0, 0, CS.RW, CS.RH);
      const f = Math.min(CS.shotT, SHOT_T - CS.shotT); if (f < 0.45) { c.fillStyle = `rgba(0,0,0,${1 - f / 0.45})`; c.fillRect(0, 0, LW, LH); }
      const n = `${CS.shot + 1}/${SHOTS.length}`, nm = SHOT_N[CS.shot], wn = wid(c, n, 300, 9, 1.4), wm = wid(c, nm, 300, 9, 3, true), x0 = (LW - wn - 10 - wm) / 2;/* (its angle readout: bright on the cut, then faint) */
      c.globalAlpha = clamp(CS.shotT / 0.45, 0, 1) * (CS.shotT < 2.6 ? 1 : 0.34); say(c, n, x0, LH - 22, 300, 9, '#c49632', 'left', 1.4); say(c, nm, x0 + wn + 10, LH - 22, 300, 9, 'rgba(240,236,225,.85)', 'left', 3, true); c.globalAlpha = 1; return; }
    c.fillStyle = '#07080d'; c.fillRect(VX, VY, VW, VH); if (CS.ok) blit(c, VX, VY, VW, VH, 0, 0, CS.RW, CS.RH);
    c.save(); c.beginPath(); c.rect(VX, VY, VW, VH); c.clip(); topBar(c); if (CS.panel === 'con') consolePanel(c); else if (CS.panel === 'build') builder(c); c.restore(); },
  key(e) { const k = e.code; if (CS.focus) { setFocus(false); return; } if (e.repeat && k !== 'ArrowUp' && k !== 'ArrowDown') return;
    if (k === 'KeyS') setShape((CS.shape + 1) % SHAPES.length); else if (k === 'ArrowRight' || k === 'ArrowLeft') pickSw(((CS.sw < 0 ? 0 : CS.sw) + (k === 'ArrowRight' ? 1 : PAL.length - 1)) % PAL.length);
    else if (k === 'KeyM') { pickMix(); CS.look = -1; } else if (k === 'KeyP') { setBm(CS.bm === 3 ? 1 : 3); CS.look = -1; } else if (k === 'KeyF' || k === 'Enter' || k === 'Space') setFocus(true);
    else if (k === 'KeyB') act('fab'); else if (k === 'Tab') { e.preventDefault?.(); act('conbtn'); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') CS.dist = clamp(CS.dist * (k === 'ArrowUp' ? 0.95 : 1.05), 14, 95); },
  back() { if (CS.focus) { setFocus(false); return true; } return false; },
  click(x, y) { if (CS.focus) { setFocus(false); return; } const id = hitAt(x, y); if (id === 'hue' || id === 'gm') { CS.slide = { id, live: false }; slideTo(x); return; } if (id !== null) { act(id); return; }
    if (y > VY && y < VY + VH && x > VX && x < VX + VW) CS.drag = { x, y }; },
  move(x, y) { if (CS.slide) { slideTo(x); return; } const d = CS.drag; if (!d) return; CS.yaw -= (x - d.x) * 0.01; CS.pitch = clamp(CS.pitch + (y - d.y) * 0.008, 0.04, 1.35); d.x = x; d.y = y; },
  up() { CS.drag = null; CS.slide = null; },
  wheel(dy) { if (!CS.focus) CS.dist = clamp(CS.dist * Math.exp(dy * 0.0012), 14, 95); },
  hint: () => CS.focus ? '' : 'drag turn · scroll zoom · tab console · b build · f focus · c close' };
try { window.__mikoStage = { CS, STAGE_APP, setShape, pickSw, pickMix, pickHue, setFocus, applyLook, crowdTile, setBuild, act }; } catch (e) {}/* (for tests) */
