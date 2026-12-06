// ============================================================================
//  Creative Stage (2026-12-05), an app on Mark's computer (flatpc.js): a small arena where you make your own concert. A bowl, a stage
//  you pick (end, end with a runway, centre), a truss rig of moving heads, washes and beams, and a crowd with light-up wristbands.
//  Pick a colour: a wave runs through the wristbands from the back of the floor and each fixture takes it as the wave reaches it (the
//  bands drive the show). Mix gives every band and fixture its own hue, Pulse sets the bands chasing on a beat with the rig breathing
//  with them, Focus hides the UI and films the show on its own (five slow shots, faded cuts); any key or click comes back.
//  Round 2 (2026-12-06, "more like the real one"): its look and words: the Show Control console (Show, Lights, Crowd tabs; preset tiles;
//  Whole rig Park/Sweep/Fan/Circles and Grand master; the 13 wristband swatches), CONSOLE and FOCUS top right, the BUILD pill and Builder
//  (Position, Catwalk, Screen), wristband modes (glow, Mexican wave, heartbeat, twinkle; jumps, hands up), the angle readout in Focus.
//  Round 3 (2026-12-06, "the arena like the original, the realism the same"): its Bell Centre bowl at its own size (the rink plus 0.9 m;
//  100s 27 rows, the navy 200s, suites with lit windows, 300s and 400s; 24 and 36 sections with stair aisles; LED ribbons over a red band
//  on the tier fronts; tarps behind an end stage; roof trusses, the catwalk, banners, a centre-hung scoreboard), its stage and rig at its
//  own places (a 24 x 13 m LED wall, LX1-3, torms, the upstage floor package, line arrays, the FOH pen 24 m out), and its light: a linear
//  HDR render, beams marched through haze (Henyey-Greenstein forward scatter, soft cores, drifting air), lens flares that glare when
//  looked into, pools where beams land (on the seats too), a lit haze veil, bloom on the brightest channel, ACES at 1.15, one orb per seat.
//  Round 4 (2026-12-06): people in the seats (a sprite each, the orb in a hand), the original's white, pink and blue orbs until a colour
//  is picked, magenta ribbons on the tier fronts, a rounded scoreboard with a clock and score on its faces, video on the screens (pixel
//  programmes on the beat), and show moments: confetti, pyro, lasers, strobes (on the beat, under 3 flashes a second).
//  Light: drawn by the game's own renderer (no second WebGL context) and copied into the window on the GPU (see frame()), 7 scene
//  draws (+ up to 3 for moments) + 8 small post passes, ~60k triangles, a few MB. Built when it opens, all freed when it closes.
//  An idea of the owner's own app (Limitless Media creative-stage), redone small and procedural in our own code.
// ============================================================================
import { THREE, renderer, VIBE } from '../core.js';
import { Q } from '../quality.js';
import { recPlay } from '../audio.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, LW = 960, LH = 540;
const VX = 150, VY = 69, VW = 790, VH = 453;/* the window's body on the desktop (flatpc.js WX, BY + 1, WW, BH - 1) */
const PAL = ['#ff3b30', '#ff7a1a', '#ffc61a', '#f2ff2e', '#7dff3b', '#1fd45f', '#2ee8c8', '#35c8ff', '#2f7bff', '#8a5bff', '#ff3bd4', '#ff6b9d', '#ffffff'];/* (the real app's wristband swatches) */
const SHAPES = ['End', 'Runway', 'Centre'];
// the bowl, as the original's (venue.js ARENA: rows, rises and section counts read off the Bell Centre chart), long axis along z here
const A = 13.85, B = 31.38, R0 = 9.43, DEP = 0.86, KC = 8, AW = 0.55;/* the floor's half sizes and corner radius, the row pitch, arc steps a corner, half an aisle (m) */
const TIERS = (() => { const T = []; let o = 0.9, h = 1.35;
  for (const [rows, rise, n, navy, cont] of [[27, 0.42, 24, 0, 0], [6, 0.58, 24, 1, 0], [10, 0.62, 36, 0, 0], [4, 0.62, 36, 0, 1]]) { if (T.length && !cont) { o += 3; h += 5.7; }
    T.push({ rows, rise, n, navy, cont, o0: o, h0: h }); o += rows * DEP; h += rows * rise; } return T; })();
const TL = TIERS[3], OUT = TL.o0 + TL.rows * DEP, TOPY = TL.h0 - 0.23 + TL.rows * TL.rise, WALLY = 46.5, ROOFY = 45;
const WS = 15, BPM = 118, NH = 24, NB = 52, SHOT_T = 8;/* the wave (m/s), the beat, the beam pools, beams at most, the shot length (s) */
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const lin = h => hex(h).map(v => Math.pow(v, 2.2)), L3 = (c, o) => { for (let i = 0; i < 3; i++) o[i] = Math.pow(Math.max(c[i], 0), 2.2); return o; };/* (all light is linear now) */
const hsv = (h, o = [0, 0, 0], s = 0.85) => { for (let i = 0; i < 3; i++) { const f = ((h + [0, 2 / 3, 1 / 3][i]) % 1 + 1) % 1; o[i] = 1 - s + s * clamp(Math.abs(f * 6 - 3) - 1, 0, 1); } return o; };
const lerp3 = (a, b, k, o) => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
const sdRR = (x, z, a, b, r) => { const qx = Math.abs(x) - (a - r), qz = Math.abs(z) - (b - r); return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; };
const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
const tarpAt = (x, z) => z < -(B - R0) && Math.abs(x) - (A - R0) < -(z + B - R0);/* (the sections behind an end stage: draped black, as its 111-114 on every level) */

// ---------------------------------------------------------------- the state
const CS = { on: false, ok: false, focus: false, shape: 0, sw: 7, mix: false, pulse: false, hue: 0.83, t: 0, beat: 0, pa: 0,
  yaw: 0.62, pitch: 0.3, dist: 66, drag: null, slide: null, shot: 0, shotT: 0, cheerT: 0, cheered: true, fps: 60, ms: 0,
  panel: 'con', tab: 0, look: -1, bm: 1, arms: 0, jump: 0, move: 1, gm: 1, cfg: { pos: 0, cat: 0, scr: 0 }, applT: 0, hits: [],/* (the console's page, the Show tile lit, the bands' mode, the rig's movement and grand master, the builder) */
  mw: [1, 0, 0, 0], bon: 1, ue: 0, je: 0, ph: [0, 1, 0, 0],/* (eased: the bands' mode weights, on, arms up, jump; the rig's movement weights) */
  W: { t: 99, c0: hex(PAL[7]), c1: hex(PAL[7]), m0: 0, m1: 0, p0: 0, p1: 1 }, rig: [0, 0, 0], R: null, RW: 0, RH: 0,
  cf: 99, py: 99, stb: 99, las: false, lae: 0, gc: 433, sc: [68, 64], per: 2, sbS: -1, sbT: 14 };/* (the moments' clocks, the lasers; the scoreboard's game clock, score, period) */

// ---------------------------------------------------------------- shaders: everything in linear light, tone mapped once at the end (post())
const COMMON = `uniform float uTime, uBeat, uPulse, uWT, uM0, uM1, uP0, uP1, uOn, uUp, uJump; uniform vec3 uC0, uC1; uniform vec2 uWO, uFace; uniform vec4 uMW;
vec3 hsv(float h) { vec3 k = clamp(abs(fract(h + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.); return pow(mix(vec3(1.), k, .85), vec3(2.2)); }
vec3 band(vec3 p, float s, out float fl) { float f = uWT * ${WS}. - distance(p.xz, uWO), k = fract(s * 13.7); fl = exp(-f * f * .08) * step(uWT, 9.);
  vec3 m = hsv(p.x * .021 + p.z * .013 + uTime * .05 + s * .06), o = k < .45 ? vec3(1.) : k < .75 ? vec3(1., .06, .42) : vec3(.08, .28, 1.);/* (the original's mix: white, pink, blue) */
  return mix(mix(mix(uC0, m, uM0), o, uP0), mix(mix(uC1, m, uM1), o, uP1), clamp(f / 3. + .5, 0., 1.)); }
float wv(vec3 p) { return pow(.5 + .5 * sin(atan(p.z, p.x) - uTime * 1.7), 5.); }/* (the Mexican wave: one lobe rolling round the bowl) */
float lvl(vec3 p, float s) { float d = distance(p.xz, uFace), tw = step(.88, fract(sin(s * 912.7 + floor(uTime * 7. + s * 5.) * 13.1) * 4375.5));
  return uOn * dot(uMW, vec4(.8 + .2 * sin(uTime * 2.3 + s * 40.), .1 + .9 * wv(p), .2 + .8 * pow(.5 + .5 * sin(uBeat * 6.2832 - d * .16), 2.), .12 + .88 * tw)) + .02; }/* (glow, wave, heartbeat, twinkle) */
float arm(vec3 p, float s) { return max(step(s, .62 + uUp * .39), step(.45, wv(p)) * step(.5, uMW.y)); }
float bob(float s) { return (uPulse * .14 + uJump * .32) * max(0., sin(uBeat * 6.2832 + s * 1.7)); }
`;
// the light on a surface: a dim house hemisphere, the bowl washes off the catwalk, the stage's spill, and the pools where beams land
// (each an ellipse stretched along its throw, lit as much as the surface faces the beam); then the haze: the room sinks into a veil lit
// by the show, bright things push through it (the original's haze pass)
const LIGHT = `uniform vec4 uHit[${NH}]; uniform vec3 uHitC[${NH}], uHitD[${NH}], uRig, uSP, uHazeC, uWash, uAmb, uFl, uFlP; uniform float uFogD;
vec3 pools(vec3 w, vec3 n) { vec3 s = vec3(0.); for (int i = 0; i < ${NH}; i++) { vec3 D = uHitD[i]; vec2 d = w.xz - uHit[i].xy, hd = normalize(D.xz + vec2(1e-5, 0.));
    float al = dot(d, hd), pe = dot(d, vec2(-hd.y, hd.x)), st = min(3.2, 1. / max(.31, abs(D.y))), e = (pe * pe + al * al / (st * st)) / (uHit[i].z * uHit[i].z);
    s += uHitC[i] * exp(-e * 2.2 - abs(w.y - uHit[i].w) * .45) * (.2 + max(dot(n, -D), 0.)); } return s; }
vec3 lit(vec3 alb, vec3 w, vec3 n) { vec3 s = uSP - w; float d2 = dot(s, s); vec3 ws = normalize(vec3(0., 27.5, 0.) - w);
  vec3 fp = uFlP - w; float f2 = dot(fp, fp);
  return alb * (uAmb * (.55 + .45 * n.y) + uWash * max(dot(n, ws), 0.) + uRig * max(dot(n, s * inversesqrt(d2)), 0.) * 90. / (d2 + 60.) + uFl * max(dot(n, fp * inversesqrt(f2)), 0.) * 60. / (f2 + 40.)) + (alb + .015) * pools(w, n); }
vec3 fogged(vec3 c, vec3 w) { float d = distance(w, cameraPosition) * uFogD, f = 1. - exp(-d * d), m = max(c.r, max(c.g, c.b)); return c * (1. - f * mix(.8, .25, clamp(m * .6, 0., 1.))) + uHazeC * f; }
`;
const SOLID_V = `attribute vec3 aCo, aU; attribute float aK; varying vec3 vW, vC, vU; varying float vK;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vC = aCo; vU = aU; vK = aK; gl_Position = projectionMatrix * viewMatrix * w; }`;
// kinds: 0 lit, 1 LED screen, 2 LED strip, 3 lens, 4 floor, 5 seats, 6 suites, 7 treads and risers, 8 the red band, 9 lit + a little of its own,
// 10 the magenta fascia ribbons, 11 strobe cells, 12 the scoreboard's faces (a canvas)
const SOLID_F = COMMON + LIGHT + `uniform float uMR, uRigL, uTarp, uStb; uniform sampler2D uSB; varying vec3 vW, vC, vU; varying float vK;
vec3 nrm(vec3 w) { vec3 n = normalize(cross(dFdx(w), dFdy(w))); return dot(n, cameraPosition - w) < 0. ? -n : n; }
// the video: five programmes on the beat, a new one every 7 s, drawn in 0.4 m pixels (q: a pixel's middle, metres from the screen's)
vec3 vid(vec2 q, vec3 mc) { float T = uTime, pr = mod(floor(T / 7.), 5.), b = pow(.5 + .5 * cos(uBeat * 6.2832), 4.), G = uRigL; vec3 pk = vec3(1., .05, .35) * G;
  if (pr < .5) { float cl = floor(q.x / 1.2), h = (.25 + .75 * abs(sin(cl * 1.7 + T * 2.1) * sin(cl * .37 - T * 1.3))) * (.75 + .25 * b) * 12. - 6.;/* bars */
    return (mix(mc, pk, clamp((q.y + 6.) / 12., 0., 1.)) * step(q.y, h) + G * step(abs(q.y - h - .6), .21)) * step(.17, fract(q.x / 1.2)); }
  if (pr < 1.5) { float r = length(q) * .5 - T * 1.6; return mix(mc, pk, mod(floor(r), 2.)) * step(.35, fract(r)) * (.45 + .55 * b); }/* rings */
  if (pr < 2.5) { float r = length(q) + .2, z = 5. / r + T * 2.5, ch = mod(floor(z) + floor(atan(q.y, q.x) * 2.546), 2.); return mix(mc, vec3(G), .4) * ch * clamp(r / 5., 0., 1.) * 1.3; }/* tunnel */
  if (pr < 3.5) { float v = sin(q.x * .35 + T) + sin(q.y * .5 - T * 1.3) + sin((q.x + q.y) * .25 + T * .7) + sin(length(q) * .5 - T * 1.1); return floor(hsv(v * .12 + T * .03) * 4. + .5) / 4. * G; }/* plasma */
  vec2 h = q / (3.4 * (1. + .14 * b)); h.y += .1; float hd = dot(h, h) - 1., hv = hd * hd * hd - h.x * h.x * h.y * h.y * h.y;/* a heart */
  return hv < 0. ? pk * (1. + b) : mc * .1 * step(.5, fract((q.x + q.y) * .2 + T)); }
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
bool tarp(vec3 w) { return uTarp > .5 && w.z < -${(B - R0).toFixed(2)} && abs(w.x) - ${(A - R0).toFixed(2)} < -(w.z + ${(B - R0).toFixed(2)}); }
void main() { int K = int(vK + .5); vec3 n = nrm(vW), c, mc = mix(uRig, hsv(vW.x * .03 + vW.y * .02 + vW.z * .02 + uTime * .06) * uRigL, uMR);
  float ai = abs(fract(vU.x + .5) - .5); bool isA = ai < vU.z, tp = tarp(vW);
  if (K == 5) { if (isA && !tp) discard; vec3 alb = vC;/* the seats: red plastic, a seat each 0.5 m (filtered far off), the stair aisles cut through */
    if (tp) alb = vec3(.012); else { float g = vU.y * 2., w = fwidth(g), e = min(fract(g), 1. - fract(g)), b = smoothstep(.05 - w, .05 + w, e); b = mix(b, .9, clamp(w * 1.6 - .3, 0., 1.)); alb *= .1 + .9 * b; }
    c = lit(alb, vW, n); }
  else if (K == 7) { vec3 alb = tp ? vec3(.014) : vC * (isA ? 1.35 : 1.) * (.85 + .3 * vn(vW.xz * 1.7 + vW.y)); c = lit(alb, vW, n); }
  else if (K == 4) { float s = vn(vW.xz * .6) * .6 + vn(vW.xz * 3.1) * .4; c = lit(vC * (.75 + .5 * s), vW, n); }/* the floor: concrete, scuffed */
  else if (K == 1) { vec2 u = abs(n.y) > .5 ? vW.xz : abs(length(vW.xz) - 6.2) < .15 && vW.y > 8.5 && vW.y < 13. ? vec2(atan(vW.z, vW.x) * 6.2, vW.y - 10.8) : vec2(abs(n.z) > abs(n.x) ? vW.x : vW.z, vW.y - 8.9);
    vec2 g = fract(u * 5.) - .5, cb = fract(u * 2.);/* the LED screens: the video in big pixels, LED dots, cabinet seams (decks: the floor plan; the drum: round it) */
    float px = .55 + .45 * smoothstep(.5, .2, length(g)), sm = step(.03, cb.x) * step(.03, cb.y); c = vid((floor(u / .4) + .5) * .4, mc) * px * (.35 + .65 * sm) * 2.2 + mc * .02; }
  else if (K == 2) c = mc * (1.1 + .5 * sin((vW.x + vW.z) * 1.3 - uTime * 4.));/* the LED ribbons */
  else if (K == 3) c = mc * 5. + .4;/* the lenses */
  else if (K == 6) { float b = fract(vU.y / 3.2), on = step(.28, h21(vec2(floor(vU.y / 3.2), vC.r * 97.)));/* the suites: bays of warm glass, a few dark */
    float gl = step(.1, b) * step(b, .9) * step(.3, vU.x) * step(vU.x, .86); c = mix(vec3(.004, .003, .003), vec3(1., .7, .42) * (.025 + .05 * vU.x) * on, gl) + lit(vec3(.03), vW, n); }
  else if (K == 8) c = lit(vC, vW, n) + vC * .45;/* the red band under each ribbon */
  else if (K == 9) c = lit(vC, vW, n) + vC * .22;/* roof steel and banners: a little of their own */
  else if (K == 10) c = vec3(1., .02, .28) * (1.15 + .3 * sin((vW.x + vW.z) * .8 - uTime * 2.5)) * uRigL;/* the fascia ribbons: magenta, always */
  else if (K == 11) c = vec3(1., .96, .9) * (.02 + uStb * 60.) + lit(vec3(.04), vW, n);/* strobe cells */
  else if (K == 12) { vec3 tx = pow(texture2D(uSB, vU.xy).rgb, vec3(2.2)); vec2 g = fract(vU.xy * vec2(128., 64.)) - .5;/* the scoreboard: its canvas in LED dots */
    c = tx * mix(.4 + .6 * smoothstep(.5, .2, length(g)), .7, clamp(fwidth(vU.x * 128.) * 1.5 - .4, 0., 1.)) * 2.2 + .004; }
  else c = lit(vC, vW, n);
  gl_FragColor = vec4(fogged(c, vW), 1.); }`;
const FIG_V = COMMON + `attribute vec3 aP; attribute float aS, aArm; varying vec3 vW, vB, vN; varying float vG, vY;
void main() { vec2 f = normalize(uFace - aP.xz + vec2(1e-4, 0.)), r = vec2(f.y, -f.x); float up = arm(aP, aS), sc = .9 + fract(aS * 7.31) * .22; vec3 q = position;
  if (aArm > .5) { if (up < .5) q.y = 2.7 - q.y; else q.x += sin(uTime * 2.2 + aS * 30.) * .12 * (q.y - 1.35); }
  vec3 wr = vec3(.25, up > .5 ? 2.02 : .72, 0.); if (up > .5) wr.x += sin(uTime * 2.2 + aS * 30.) * .12 * .67;
  vec3 w = aP + vec3(r.x * q.x + f.x * q.z, q.y * sc + bob(aS), r.y * q.x + f.y * q.z); float fl; vB = band(aP, aS, fl) * lvl(aP, aS) + fl;
  vN = vec3(r.x * normal.x + f.x * normal.z, normal.y, r.y * normal.x + f.y * normal.z); vG = exp(-dot(q - wr, q - wr) * 40.); vY = q.y; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const FIG_F = COMMON + LIGHT + `varying vec3 vW, vB, vN; varying float vG, vY;
void main() { vec3 c = lit(vec3(.03, .03, .035) * (.6 + .4 * smoothstep(0., 1.7, vY)), vW, normalize(vN)) + vB * vG * .2; gl_FragColor = vec4(fogged(c, vW), 1.); }`;
// the wristbands and the seat orbs: one point each, kept to their true size far off (energy held, so the bowl doesn't turn to paint)
const BAND_V = COMMON + `attribute float aS; uniform float uPx, uFogD; varying vec3 vC;
void main() { vec2 f = normalize(uFace - position.xz + vec2(1e-4, 0.)), r = vec2(f.y, -f.x); float up = arm(position, aS), sc = .9 + fract(aS * 7.31) * .22;
  vec3 q = vec3(.25, up > .5 ? 2.02 : .72, .06); if (up > .5) q.x += sin(uTime * 2.2 + aS * 30.) * .12 * .67;
  vec3 w = position + vec3(r.x * q.x + f.x * q.z, q.y * sc + bob(aS), r.y * q.x + f.y * q.z); float fl; vec4 mv = viewMatrix * vec4(w, 1.);
  float s = uPx * .2 / -mv.z, ps = clamp(s, 1.7, 24.), d = -mv.z * uFogD; vC = (band(position, aS, fl) * lvl(position, aS) * 3.4 + fl * 2.) * min(1., s * s / (ps * ps) * 1.6) * exp(-d * d * .6) * smoothstep(1.5, 6., -mv.z);
  gl_Position = projectionMatrix * mv; gl_PointSize = ps; }`;
const BAND_F = `varying vec3 vC; void main() { vec2 p = gl_PointCoord * 2. - 1.; float r2 = dot(p, p); if (r2 > 1.) discard; gl_FragColor = vec4(vC * (exp(-r2 * 4.) * 1.3 + exp(-r2 * 14.)), 1.); }`;
// the people in the seats: a quad each turned to the camera, the silhouette drawn in it (body, head, the arm up to its orb when raised),
// their shirts and skin from their seed, lit as the room is; the orb's light on the hand
const SEAT_V = COMMON + `attribute vec3 aP; attribute float aS; varying vec3 vW, vB, vSh, vSk; varying vec2 vQ, vT; varying float vUp, vF;
void main() { vec3 tc = cameraPosition - aP; vec2 cx = normalize(vec2(tc.z, -tc.x) + vec2(1e-4, 0.)), f = normalize(uFace - aP.xz + vec2(1e-4, 0.)), r = vec2(f.y, -f.x);
  float up = arm(aP, aS), sc = .9 + fract(aS * 7.31) * .22, bb = bob(aS), by = aP.y + .24 + bb; vec3 q = vec3(.25, up > .5 ? 2.02 : .72, .06); if (up > .5) q.x += sin(uTime * 2.2 + aS * 30.) * .12 * .67;
  vec3 o = aP + vec3(r.x * q.x + f.x * q.z, q.y * sc + bb, r.y * q.x + f.y * q.z); vT = vec2(dot(o.xz - aP.xz, cx), o.y - by);
  float hw = max(.3, abs(vT.x) + .09), H = up > .5 ? vT.y + .1 : 1.; vQ = vec2(position.x * hw, position.y * H);
  vec3 w = vec3(aP.x + cx.x * vQ.x, by + vQ.y, aP.z + cx.y * vQ.x); float fl; vB = band(aP, aS, fl) * lvl(aP, aS) + fl; vUp = up; vF = dot(normalize(tc.xz + vec2(1e-4, 0.)), f);
  float h1 = fract(aS * 31.7), h2 = fract(aS * 57.3); vSh = h1 < .25 ? vec3(.02) : h1 < .4 ? vec3(.12, .012, .02) : h1 < .55 ? vec3(.015, .03, .09) : h1 < .7 ? vec3(.2, .2, .22) : h1 < .85 ? vec3(.03, .05, .03) : vec3(.15, .06, .01);
  vSh *= 1.6; vSk = mix(vec3(.04, .015, .006), vec3(.6, .33, .2), h2); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const SEAT_F = LIGHT + `varying vec3 vW, vB, vSh, vSk; varying vec2 vQ, vT; varying float vUp, vF;
float sb(vec2 p, vec2 b, float r) { vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
void main() { vec2 q = vQ; float tor = sb(q - vec2(0., .3), vec2(.19, .3), .09), hd = length((q - vec2(0., .74)) * vec2(1., .88)) - .115, am = 9.;
  if (vUp > .5) am = seg(q, vec2(sign(vT.x) * .15, .52), vT) - .045;
  if (min(min(tor, hd), am) > 0.) discard;
  vec3 alb = tor < 0. ? vSh : hd < 0. ? (vF > -.2 ? vSk : vec3(.02, .015, .01)) : vSk, h = normalize(vec3(cameraPosition.x - vW.x, 0., cameraPosition.z - vW.z) + vec3(1e-4, 0., 0.));
  vec3 c = lit(alb, vW, normalize(h + vec3(0., .6, 0.))) + vB * exp(-dot(q - vT, q - vT) * 30.) * .3; gl_FragColor = vec4(fogged(c, vW), 1.); }`;
// the moments. Confetti: flakes fired from cannons at the deck's edge, slowed by the air, fluttering down over 20 s, lit by the room,
// glinting as they turn (one opaque point each). Pyro: gerbs, sparks thrown up for 2.4 s (additive). Lasers: thin ribbons a couple of
// pixels wide at any distance, turned to the camera (additive; the room's depth cuts them off where they land)
const CONF_V = LIGHT + `attribute float aE; uniform float uCf, uPx; uniform vec3 uCP[4], uCV[4]; varying vec3 vC; varying float vA, vSq;
void main() { vec3 s = position; float t = uCf - s.x * .3; if (t < 0. || t > 26.) { gl_Position = vec4(0., 0., 2., 1.); gl_PointSize = 0.; return; }
  int e = int(aE + .5); vec3 V = uCV[e] + (s - .5) * vec3(8., 7., 8.), P0 = uCP[e]; float k = 1.4, vt = .7 + s.z * .7, ek = (1. - exp(-k * t)) / k;
  vec3 p = vec3(P0.x + V.x * ek, P0.y - vt * t + (V.y + vt) * ek, P0.z + V.z * ek); float ph = t * (2.5 + s.y * 3.) + s.x * 40., sw = min(t * .4, 1.);
  p.x += sin(ph) * .4 * sw; p.z += cos(ph * .8 + s.z * 6.) * .4 * sw; float gd = step(p.y, .05); p.y = max(p.y, .05);
  float fl = mix(cos(ph * 2.3 + s.z * 9.), .3 + .7 * fract(s.y * 13.), gd), h = fract(s.y * 17.31);
  vec3 alb = h < .25 ? vec3(1., .55, .08) : h < .45 ? vec3(1., .04, .35) : h < .65 ? vec3(.05, .6, 1.) : h < .85 ? vec3(.9) : vec3(.5, .52, .6);
  vec3 c = alb * (uAmb * 5. + uWash * 2. + uRig * .3 + pools(p, vec3(0., 1., 0.))) * (.25 + .75 * abs(fl)) + alb * (pow(abs(fl), 24.) * 1.2 + .06);
  vec4 mv = viewMatrix * vec4(p, 1.); vC = fogged(c, p); vA = ph * .7; vSq = max(abs(fl), .15); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * .13 / -mv.z, 1.5, 16.); }`;
const CONF_F = `varying vec3 vC; varying float vA, vSq; void main() { vec2 p = gl_PointCoord * 2. - 1., r = vec2(cos(vA) * p.x - sin(vA) * p.y, sin(vA) * p.x + cos(vA) * p.y);
  if (abs(r.x) > .95 || abs(r.y) > .55 * vSq) discard; gl_FragColor = vec4(vC, 1.); }`;
const PYRO_V = `attribute float aE; uniform float uPy, uPx, uFogD; uniform vec3 uYP[6]; varying vec3 vC;
void main() { vec3 s = position; float P = .85, age = mod(uPy + s.x * P, P), t0 = uPy - age; if (t0 < 0. || t0 > 2.4) { gl_Position = vec4(0., 0., 2., 1.); gl_PointSize = 0.; return; }
  vec3 v = vec3((s.y - .5) * 2.4, 10. + s.z * 5., (fract(s.y * 7.7) - .5) * 2.4), p = uYP[int(aE + .5)] + v * age - vec3(0., 4.9 * age * age, 0.);
  float lf = 1. - age / P; vec4 mv = viewMatrix * vec4(p, 1.); float sz = uPx * .1 / -mv.z, ps = clamp(sz, 2., 9.), d = -mv.z * uFogD;
  vC = vec3(8., 4., 1.2) * lf * lf * min(1., sz * sz / (ps * ps) * 1.5) * exp(-d * d * .5) * (1. + 2. * step(age, .08)); gl_Position = projectionMatrix * mv; gl_PointSize = ps; }`;
const PYRO_F = `varying vec3 vC; void main() { vec2 p = gl_PointCoord * 2. - 1.; float r2 = dot(p, p); if (r2 > 1.) discard; gl_FragColor = vec4(vC * exp(-r2 * 3.), 1.); }`;
const LAS_V = `attribute vec3 aA, aB, aLc; uniform float uPx; varying vec3 vC; varying vec2 vL;
void main() { vec3 p = mix(aA, aB, position.x), tc = cameraPosition - p, sd = normalize(cross(aB - aA, tc) + vec3(0., 1e-5, 0.)); p += sd * max(.008, length(tc) * 1.6 / uPx) * position.y;
  vL = position.xy; vC = aLc; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const LAS_F = `varying vec3 vC; varying vec2 vL; void main() { gl_FragColor = vec4(vC * exp(-vL.y * vL.y * 4.) * exp(-vL.x * 1.4), 1.); }`;
const NL = 8;
// the beams: the cone is only a hull; each pixel finds where its ray enters and leaves the cone and marches the span through haze
// (rewritten after the original's rigfx.js: a collimated falloff, Beer-Lambert on the way, a Henyey-Greenstein forward lobe so a beam
// blinds looked into and fades from behind, a hot gaussian core in a faint shoulder, drifting noise in the air, cores clipping to white)
const BEAM_V = `attribute vec3 aO, aD, aCl; attribute float aR, aKd; varying vec3 vW, vO, vDr, vCl; varying float vL, vR, vKd;
void main() { float L = max(length(aD), .01); vec3 d = aD / L, t = normalize(abs(d.y) < .99 ? cross(d, vec3(0., 1., 0.)) : vec3(1., 0., 0.)), b = cross(t, d);
  vec3 w = aO + d * position.y * L + (t * position.x + b * position.z) * aR * 1.08; vW = w; vO = aO; vDr = d; vL = L; vR = aR; vCl = aCl; vKd = aKd;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const BEAM_F = `uniform float uTime, uHz; uniform sampler2D uNoise; varying vec3 vW, vO, vDr, vCl; varying float vL, vR, vKd;
float hg(float c, float g) { float g2 = g * g; return (1. - g2) / max(pow(1. + g2 - 2. * g * c, 1.5), 1e-3) * .25; }
float nz(vec2 p) { return texture2D(uNoise, p).r; }
void main() { float coreT = vKd < .5 ? 5. : vKd < 1.5 ? 2.2 : 9., g = vKd < .5 ? .55 : vKd < 1.5 ? .42 : .66, dens = vKd < .5 ? 1. : vKd < 1.5 ? .5 : 1.4;
  vec3 ro = cameraPosition, rd = normalize(vW - ro); float k = vR / max(vL, 1e-4), c2 = 1. / (1. + k * k); vec3 co = ro - vO;
  float dv = dot(rd, vDr), cv = dot(co, vDr), A = dv * dv - c2; if (abs(A) < 1e-5) discard;
  float Bq = 2. * (dv * cv - dot(rd, co) * c2), C = cv * cv - dot(co, co) * c2, ds = Bq * Bq - 4. * A * C; if (ds < 0.) discard;
  float sq = sqrt(ds), t0 = (-Bq - sq) / (2. * A), t1 = (-Bq + sq) / (2. * A); if (t0 > t1) { float tt = t0; t0 = t1; t1 = tt; }
  t0 = max(t0, 1.2); if (t1 <= t0) discard; t1 = min(t1, t0 + min(vL * 1.6, 15.));
  const int ST = 8; float dt = (t1 - t0) / float(ST), t = t0 + dt * nz(gl_FragCoord.xy / 64.), ph = hg(-dot(rd, vDr), g), tr = 1., sg = uHz * dens; vec3 acc = vec3(0.);
  for (int i = 0; i < ST; i++) { vec3 p = ro + rd * t, ap = p - vO; float d = dot(ap, vDr);
    if (d > .02 && d < vL && p.y > .02) { float rr = length(ap - vDr * d) / max(k * d, 1e-4);
      if (rr < 1.) { float rad = exp(-rr * rr * coreT) + .08 * (1. - rr * rr), du = d / vL, n = nz(p.xz * .05 + vec2(uTime * .01, uTime * .006)) * nz(p.xy * .11 - vec2(uTime * .014, 0.));
        float ad = sg * (.35 + 1.55 * n), s = ad * rad / (.35 + 2.2 * du * du) * exp(-sg * 1.6 * d); acc += vCl * (s * ph * tr * dt); tr *= exp(-ad * .55 * dt); } }
    t += dt; }
  float lm = dot(acc, vec3(.3333)); acc = mix(acc, vec3(lm), clamp(lm * .22 - .05, 0., .55)) * 48.; float pk = max(acc.r, max(acc.g, acc.b)); acc *= 1. / (1. + .16 * pk);
  if (acc.r + acc.g + acc.b < .003) discard; gl_FragColor = vec4(acc, 1.); }`;
// the lens flares: a dot from the side, wide open looked into (its glare term), one point per fixture
const FLR_V = `attribute float aSz; attribute vec3 aCl; uniform float uPx; varying vec3 vC;
void main() { vec4 mv = viewMatrix * vec4(position, 1.); vC = aCl; gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * aSz / -mv.z, 1., 160.); }`;
const FLR_F = `varying vec3 vC; void main() { vec2 p = gl_PointCoord * 2. - 1.; float r2 = dot(p, p); if (r2 > 1.) discard; gl_FragColor = vec4(vC * (exp(-r2 * 16.) * 1.4 + exp(-r2 * 4.) * .3) * (1. - r2), 1.); }`;
// the post: a bright pass on the brightest channel (every hue blooms alike, NaNs scrubbed), four mips down and back up, then bloom
// added, ACES filmic at the original's exposure, sRGB and a hair of dither
const QV = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const DOWN_F = `uniform sampler2D tS; uniform vec2 uTx; uniform float uThr; varying vec2 vUv;
vec3 ok(vec3 c) { return vec3(c.r >= 0. && c.r <= 256. ? c.r : 0., c.g >= 0. && c.g <= 256. ? c.g : 0., c.b >= 0. && c.b <= 256. ? c.b : 0.); }
void main() { vec3 c = (ok(texture2D(tS, vUv + uTx * vec2(-1., -1.)).rgb) + ok(texture2D(tS, vUv + uTx * vec2(1., -1.)).rgb) + ok(texture2D(tS, vUv + uTx * vec2(-1., 1.)).rgb) + ok(texture2D(tS, vUv + uTx).rgb)) * .25;
  if (uThr > 0.) { float m = max(c.r, max(c.g, c.b)), s = clamp(m - uThr + .25, 0., .5); s = s * s * 2.; c *= max(s, m - uThr) / max(m, 1e-4); } gl_FragColor = vec4(c, 1.); }`;
const UP_F = `uniform sampler2D tS; uniform vec2 uTx; uniform float uK; varying vec2 vUv;
void main() { vec3 c = texture2D(tS, vUv + uTx * vec2(-1., 0.)).rgb + texture2D(tS, vUv + uTx * vec2(1., 0.)).rgb + texture2D(tS, vUv + uTx * vec2(0., -1.)).rgb + texture2D(tS, vUv + uTx * vec2(0., 1.)).rgb; gl_FragColor = vec4(c * .25 * uK, 1.); }`;
const COMP_F = `uniform sampler2D tS, tB; uniform float uBS, uExp; varying vec2 vUv;
vec3 aces(vec3 c) { const mat3 I = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), O = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602);
  c = I * (c * uExp / .6); c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(O * c, 0., 1.); }
void main() { vec3 c = aces(texture2D(tS, vUv).rgb + texture2D(tB, vUv).rgb * uBS); c = mix(1.055 * pow(c, vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308)));
  gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.); }`;

// ---------------------------------------------------------------- geometry: a soup of coloured quads (a vertex may carry [section, metres along, half an aisle])
function Soup() { const P = [], C = [], K = [], U = [];
  const S = { P, C, K, U,
    tri(a, b, c, col, k) { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); U.push(v[3] || 0, v[4] || 0, v[5] || 0); C.push(col[0], col[1], col[2]); K.push(k); } return S; },
    quad(a, b, c, d, col, k) { S.tri(a, b, c, col, k); S.tri(a, c, d, col, k); return S; },
    box(x0, y0, z0, x1, y1, z1, col, k = 0) { const q = S.quad; q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, k); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, k);
      q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k); q([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col, k);
      q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, k); q([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], col, k); return S; },
    prism(cx, cz, r, y0, y1, n, col, k, side = true, top = true) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, pa = [cx + Math.sin(a) * r, cz + Math.cos(a) * r], pb = [cx + Math.sin(b) * r, cz + Math.cos(b) * r];
        if (side) S.quad([pa[0], y0, pa[1]], [pb[0], y0, pb[1]], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]], col, k); if (top) S.tri([cx, y1, cz], [pa[0], y1, pa[1]], [pb[0], y1, pb[1]], col, k); } return S; },
    // a truss: four chords and a zigzag of lacing, from (x0, z0) to (x1, z1) at y (its bottom chord), section s
    truss(x0, z0, x1, z1, y, s, col, k = 0) { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, px = -uz * s / 2, pz = ux * s / 2, t = 0.03;
      for (const [a, b] of [[-1, 0], [1, 0], [-1, s], [1, s]]) S.box(Math.min(x0, x1) + a * px - t, y + b - t, Math.min(z0, z1) + a * pz - t, Math.max(x0, x1) + a * px + t, y + b + t, Math.max(z0, z1) + a * pz + t, col, k);
      for (let i = 0, n = Math.max(2, Math.round(L / s)); i < n; i++) { const u0 = i / n * L, u1 = (i + 1) / n * L; for (const a of [-1, 1]) { const ax = x0 + a * px, az = z0 + a * pz, lo = i % 2 ? 0 : s, hi = s - lo;
          S.quad([ax + ux * u0, y + lo - t, az + uz * u0], [ax + ux * u1, y + hi - t, az + uz * u1], [ax + ux * u1, y + hi + t, az + uz * u1], [ax + ux * u0, y + lo + t, az + uz * u0], col, k); } } return S; },
    band(...a) { return band(S, ...a); },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aCo', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.computeBoundingSphere(); return g; } };
  return S; }
// the bowl's plan: the rounded rectangle offset outward by o. Each point carries f, its place round the ring measured on the ring 12 m
// out and phased so a section sits square on the middle of each long side (the original's aisle rule: equal arcs mid-bowl, so the
// corners get their share), and m, the metres along its own ring
const FT = 4 * (A - R0) + 4 * (B - R0) + (R0 + 12) * TAU;
function ring(o, k = KC) { const a = A - R0, b = B - R0, L = []; let f = b, m = 0;
  for (let s = 0; s < 4; s++) { const sx = s === 0 || s === 3 ? 1 : -1, sz = s < 2 ? 1 : -1;
    for (let j = 0; j <= k; j++) { if (j) { f += (R0 + 12) * PI / 2 / k; m += (R0 + o) * PI / 2 / k; } else if (s) { const st = s % 2 ? 2 * a : 2 * b; f += st; m += st; }
      const t = (s + j / k) * PI / 2; L.push({ x: sx * a + Math.cos(t) * (R0 + o), z: sz * b + Math.sin(t) * (R0 + o), f: f / FT, m }); } }
  L.push({ ...L[0], f: (f + 2 * b) / FT, m: m + 2 * b }); return L; }
// a band round the bowl from (oA, yA) to (oB, yB); n: the level's section count (aisles), -1: the slot carries 0..1 up the band instead
function band(S, oA, yA, oB, yB, col, k, n = 0, oM = oA) { const a = ring(oA), b = ring(oB), m = ring(oM), aw = n > 0 ? AW * n / FT : 0;
  const v = (p, y, i, up) => [p.x, y, p.z, n > 0 ? m[i].f * n - 0.5 : n < 0 ? up : 0, m[i].m, aw];
  for (let i = 0; i < a.length - 1; i++) S.quad(v(a[i], yA, i, 0), v(a[i + 1], yA, i + 1, 0), v(b[i + 1], yB, i + 1, 1), v(b[i], yB, i, 1), col, k); return S; }
function buildBowl() { const S = Soup(), CON = lin('#8a8884'), CON2 = lin('#6f6d6a'), DK = lin('#141519'), DK2 = lin('#0c0d10'), RED = lin('#a8102a'), STEEL = lin('#a9afb9');
  const REDS = ['#c8102e', '#bb0c26', '#d21a36', '#b00a22'].map(lin), NAVY = ['#1b2340', '#161d36', '#212a4a', '#141b31'].map(lin);
  const L0 = ring(0); for (let i = 0; i < L0.length - 1; i++) S.tri([0, 0, 0], [L0[i + 1].x, 0, L0[i + 1].z], [L0[i].x, 0, L0[i].z], lin('#3d3d40'), 4);/* the floor */
  S.band(0, 0, 0, 1.12, DK, 0);/* the 100s' front wall */
  TIERS.forEach((T, ti) => { const pal = T.navy ? NAVY : REDS;
    for (let r = 0; r < T.rows; r++) { const y = T.h0 - 0.23 + r * T.rise, o = T.o0 + r * DEP, c = pal[(r * 3 + ti) % 4], sm = o + 0.45;/* a row: tread, riser, seat pans, seat backs */
      S.band(ti || r ? o : 0, y, o + DEP, y, CON, 7, T.n, sm).band(o + DEP, y, o + DEP, y + T.rise, CON2, 7, T.n, sm);
      S.band(o + 0.16, y + 0.44, o + 0.6, y + 0.41, c, 5, T.n, sm).band(o + 0.6, y + 0.41, o + 0.72, y + 0.96, c, 5, T.n, sm); }
    const N = TIERS[ti + 1]; if (!N || N.cont) return;/* the gap above it: a walkway, the suites' glass, their roof, the next tier's front (a red band, the LED ribbon) */
    const oe = T.o0 + T.rows * DEP, ye = T.h0 - 0.23 + T.rows * T.rise, oN = N.o0;
    S.band(oe, ye, oe + 1, ye, CON2, 0).band(oe + 1, ye, oe + 1, ye + 3.4, [ti * 0.37, 0, 0], 6, -1).band(oe + 1, ye + 3.4, oN, ye + 3.4, DK, 0);
    S.band(oN, ye + 3.4, oN, ye + 4.45, CON2, 0).band(oN - 0.02, ye + 4.45, oN - 0.02, ye + 4.75, RED, 8).band(oN - 0.02, ye + 4.75, oN - 0.02, ye + 5.6, DK, 10).band(oN, ye + 5.6, oN, ye + 5.7, CON2, 0); });
  S.band(OUT, TOPY, OUT, ROOFY, DK2, 0);/* the back wall, the roof's lid */
  const LT = ring(OUT); for (let i = 0; i < LT.length - 1; i++) S.tri([0, ROOFY, 0], [LT[i].x, ROOFY, LT[i].z], [LT[i + 1].x, ROOFY, LT[i + 1].z], lin('#16171b'), 0);
  const hx = z => A - R0 + Math.sqrt(Math.max(0, (R0 + OUT) ** 2 - Math.max(0, Math.abs(z) - (B - R0)) ** 2)) - 0.5;/* the roof steel: primaries across, two runs along */
  for (let z = -42; z <= 42; z += 14) S.truss(-hx(z), z, hx(z), z, ROOFY - 4.5, 2.4, STEEL, 9);
  for (const x of [-14, 14]) S.truss(x, -70, x, 70, ROOFY - 5.4, 1.6, STEEL, 9);
  for (const x of [-6.5, 6.5]) { S.box(x - 0.6, 28.92, -21, x + 0.6, 29, 21, STEEL, 9).box(x - 0.62, 29.5, -21, x - 0.58, 29.56, 21, STEEL, 9).box(x + 0.58, 29.5, -21, x + 0.62, 29.56, 21, STEEL, 9); }/* the catwalk at 29 */
  for (const z of [-16, -9, 0, 9, 16]) S.box(-6.5, 28.92, z - 0.6, 6.5, 29, z + 0.6, STEEL, 9);
  for (const [x, z] of [[-6.5, -9], [6.5, -9], [-6.5, 9], [6.5, 9], [0, 0], [0, -16], [0, 16]]) S.box(x - 0.25, 28.4, z - 0.25, x + 0.25, 28.92, z + 0.25, DK).box(x - 0.18, 28.36, z - 0.18, x + 0.18, 28.4, z + 0.18, lin('#fff1dc'), 8);
  ['#1b2a52', '#1b2a52', '#7a1020', '#1b2a52', '#1b2a52'].forEach((c, i) => { const x = -12 + i * 6, z = B + 22;/* the banners at the far end */
    S.box(x - 1.2, 32.8, z - 0.03, x + 1.2, 36.5, z + 0.03, lin(c), 9).box(x - 1.2, 33.1, z - 0.04, x + 1.2, 33.4, z + 0.04, lin('#c8a24a'), 9).box(x - 0.02, 36.5, z - 0.02, x + 0.02, ROOFY - 4.5, z + 0.02, DK); });
  const J0 = 19.6, J1 = 23.4, NJ = 48, GOLDL = lin('#c8a24a');/* the scoreboard, flown out: a rounded drum, its faces one canvas (clock, score; 4 times round), gold rings, a ring of LEDs under it, its cables */
  const sq = (i, s) => { const a = i / NJ * TAU, c = Math.cos(a), si = Math.sin(a); return [Math.sign(c) * Math.sqrt(Math.abs(c)) * 4.8 * s, Math.sign(si) * Math.sqrt(Math.abs(si)) * 3.6 * s]; };
  const loop = (s0, y0, s1, y1, col, k, uv) => { for (let i = 0; i < NJ; i++) { const a = sq(i, s0), b = sq(i + 1, s0), c = sq(i + 1, s1), d = sq(i, s1), u0 = uv ? 4.5 - 4 * i / NJ : 0, u1 = uv ? 4.5 - 4 * (i + 1) / NJ : 0;
      S.quad([a[0], y0, a[1], u0, 0], [b[0], y0, b[1], u1, 0], [c[0], y1, c[1], u1, 1], [d[0], y1, d[1], u0, 1], col, k); } };
  loop(1, J0, 1, J1, DK, 12, true); loop(1, J1, 1.03, J1, GOLDL, 9); loop(1.03, J1, 1.03, J1 + 0.3, GOLDL, 9); loop(1.03, J1 + 0.3, 0.9, J1 + 0.7, DK2, 0); loop(0.9, J1 + 0.7, 0, J1 + 0.7, DK2, 0);
  loop(1.03, J0 - 0.3, 1.03, J0, GOLDL, 9); loop(1, J0, 1.03, J0, GOLDL, 9); loop(1.03, J0 - 0.3, 0.72, J0 - 0.3, DK2, 0); loop(0.72, J0 - 1.5, 0.72, J0 - 0.3, DK, 2); loop(0.72, J0 - 1.5, 0, J0 - 1.5, DK2, 0);
  for (const [x, z] of [[-3.6, -2.6], [3.6, -2.6], [-3.6, 2.6], [3.6, 2.6]]) S.box(x - 0.02, J1 + 0.7, z - 0.02, x + 0.02, ROOFY - 4.5, z + 0.02, DK);
  const PEN = lin('#5b5d66'), fz = 24;/* the FOH pen out on the floor: chamfered barricade, two desks, their screens */
  const pen = [[-4, fz - 2.3], [-3.3, fz - 3], [3.3, fz - 3], [4, fz - 2.3], [4, fz + 2.3], [3.3, fz + 3], [-3.3, fz + 3], [-4, fz + 2.3]];
  for (let i = 0; i < 8; i++) { const p = pen[i], q = pen[(i + 1) % 8]; if (i === 6) continue; S.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 1.1, q[1]], [p[0], 1.1, p[1]], PEN, 0); }
  S.box(-2.6, 0, fz - 1.6, 2.6, 0.95, fz - 0.6, DK).box(-2.6, 0, fz + 0.5, 2.6, 1.05, fz + 1.5, DK);
  for (const x of [-1.8, -0.6, 0.6, 1.8]) S.quad([x - 0.4, 0.97, fz - 1.62], [x + 0.4, 0.97, fz - 1.62], [x + 0.4, 1.4, fz - 1.75], [x - 0.4, 1.4, fz - 1.75], DK, 1);
  return S.geo(); }
// the stage: deck, screens, trusses, PA and the fixtures' bodies; its fixtures (k: 0 spot, 1 wash, 2 beam; up: on the deck), where the crowd can't stand,
// how high the deck is under a point (for the beams' landings)
function buildStage(shape, scr) { const S = Soup(), DECK = lin('#1c1c21'), BLK = lin('#0b0b0e'), TR = lin('#2e3136'), PA = lin('#0e0e11'), BAR = lin('#8a8d96'), FX = [];
  const fx = (x, y, z, k, yaw, tilt, up = false) => { FX.push({ p: [x, y, z], k, yaw, tilt, up, i: FX.length });
    S.box(x - 0.17, y - (up ? 0 : 0.42), z - 0.17, x + 0.17, y + (up ? 0.36 : 0), z + 0.17, PA).box(x - 0.11, up ? y + 0.36 : y - 0.48, z - 0.11, x + 0.11, up ? y + 0.4 : y - 0.42, z + 0.11, PA, 3); };
  const bar = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / L * 0.02, nz = -(x1 - x0) / L * 0.02;/* a barricade run: rails and a mesh face */
    for (const [y0, y1] of [[0, 0.06], [0.5, 0.55], [1.05, 1.12]]) S.quad([x0 + nx, y0, z0 + nz], [x1 + nx, y0, z1 + nz], [x1 + nx, y1, z1 + nz], [x0 + nx, y1, z0 + nz], BAR, 0);
    S.quad([x0, 0.06, z0], [x1, 0.06, z1], [x1, 1.05, z1], [x0, 1.05, z0], lin('#26272c'), 0); };
  const arc = (cx, cz, r, n, a0 = 0, a1 = TAU) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; bar(cx + Math.sin(a) * r, cz + Math.cos(a) * r, cx + Math.sin(b) * r, cz + Math.cos(b) * r); } };
  let face = [0, -26], sp = [0, 9, -26], tgt = [0, 5, -9], foot, top, cn, gb, flp;/* (cn: the confetti cannons [x, y, z, vx, vy, vz]; gb: the gerbs; flp: where the pyro lights from) */
  if (shape < 2) { const DY = 2, FZ = -20, R = ring(-0.35).filter(p => p.z < -(B - R0) + 0.01), dk = [[-(A - 0.35), FZ], ...R.filter(p => p.x <= 0).sort((p, q) => q.z - p.z || p.x - q.x).map(p => [p.x, p.z])];/* the deck hugs the end wall */
    const half = dk.concat(dk.slice().reverse().map(([x, z]) => [-x, z])); for (let i = 0; i < half.length - 1; i++) { const p = half[i], q = half[i + 1]; S.tri([0, DY, -26], [p[0], DY, p[1]], [q[0], DY, q[1]], DECK, 0); }
    S.quad([-(A - 0.35), 0, FZ], [A - 0.35, 0, FZ], [A - 0.35, DY, FZ], [-(A - 0.35), DY, FZ], BLK, 0).box(-(A - 0.35), 1.72, FZ - 0.02, A - 0.35, 1.84, FZ + 0.02, BLK, 2);
    if (!scr) S.quad([-12, 2.4, -29.5], [12, 2.4, -29.5], [12, 15.4, -29.5], [-12, 15.4, -29.5], BLK, 1).box(-12.1, 2.3, -30.4, 12.1, 15.5, -29.56, BLK)/* the LED wall, 24 x 13 m, in its frame */
      .box(-12.45, 2.05, -29.85, -12.1, 15.75, -29.4, PA).box(12.1, 2.05, -29.85, 12.45, 15.75, -29.4, PA).box(-12.45, 15.4, -29.85, 12.45, 15.75, -29.4, PA).box(-12.45, 2.05, -29.85, 12.45, 2.4, -29.4, PA);
    else { const cy = 8.9, z = -29.5, n = 40; S.box(-0.3, 2, -29.9, 0.3, cy - 6, -29.6, TR);/* or a round screen with a lit rim */
      for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = [Math.sin(a), Math.cos(a)], q = [Math.sin(b), Math.cos(b)];
        S.tri([0, cy, z], [p[0] * 6.4, cy + p[1] * 6.4, z], [q[0] * 6.4, cy + q[1] * 6.4, z], BLK, 1).quad([p[0] * 6.4, cy + p[1] * 6.4, z + 0.02], [q[0] * 6.4, cy + q[1] * 6.4, z + 0.02], [q[0] * 6.65, cy + q[1] * 6.65, z + 0.02], [p[0] * 6.65, cy + p[1] * 6.65, z + 0.02], BLK, 2); } }
    S.truss(-12.6, -29.6, 12.6, -29.6, 15.6, 0.52, TR).truss(-13, -27.8, 13, -27.8, 16.8, 0.52, TR).truss(-13, -24.4, 13, -24.4, 16.2, 0.52, TR).truss(-14, -20.8, 14, -20.8, 15.4, 0.52, TR);/* the video header, LX1-3 */
    for (const s of [-1, 1]) { S.box(s * 14.2 - 0.26, 6.4, -21.26, s * 14.2 + 0.26, 15.4, -20.74, TR);/* the torms, the main hangs, the outfills */
      for (let i = 0; i < 12; i++) { const y = 13.2 - i * 0.72, lean = Math.max(0, i - 5) * 0.07; S.box(s * 13.4 - 0.65, y - 0.68, -19.9 + lean, s * 13.4 + 0.65, y, -19.0 + lean, PA); }
      for (let i = 0; i < 9; i++) { const y = 12.8 - i * 0.72; S.box(s * 18.3 - 0.55, y - 0.68, -17.5, s * 18.3 + 0.55, y, -16.7, PA); }
      for (const [x, z, y0] of [[s * 13.4, -19.4, 13.2], [s * 18.3, -17.1, 12.8], [s * 12.6, -24.4, 16.7], [s * 12.6, -27.8, 17.3], [s * 12, -29.6, 16.1]]) S.box(x - 0.02, y0, z - 0.02, x + 0.02, ROOFY - 4.5, z + 0.02, TR); }
    for (let i = 0; i < 7; i++) fx(-12 + i * 4, 16.35, -27.8, 0, 0, 0.52);
    for (let i = 0; i < 6; i++) fx(-11 + i * 4.4, 16.35, -28.9, 2, 0, 0.34);
    for (let i = 0; i < 6; i++) fx(-10 + i * 4, 15.75, -24.4, 0, 0, 0.46);
    for (let i = 0; i < 6; i++) fx(-11 + i * 4.4, 15.75, -23.3, 1, 0, 0.5);
    for (let i = 0; i < 6; i++) fx(-12.5 + i * 5, 14.95, -20.8, 1, 0, 0.38);
    for (let i = 0; i < 6; i++) fx(-11 + i * 4.4, 14.95, -21.9, 2, 0, 0.3);
    for (let i = 0; i < 5; i++) S.box(-10.3 + i * 5, 14.95, -20.98, -9.7 + i * 5, 15.3, -20.62, PA, 11);/* strobes on LX3 and the upstage deck */
    for (const x of [-9, -4.5, 4.5, 9]) S.box(x - 0.3, DY, -26.3, x + 0.3, DY + 0.3, -25.9, PA, 11);
    cn = [[-9, -2, 21, 9], [-3.5, -0.8, 23, 10], [3.5, 0.8, 23, 10], [9, 2, 21, 9]].map(([x, vx, vy, vz]) => [x, DY + 0.1, FZ - 0.4, vx, vy, vz]); gb = [-11, -7, -3, 3, 7, 11].map(x => [x, DY, FZ - 0.3]); flp = [0, 5, FZ + 2];
    for (let i = 0; i < 8; i++) fx(-10 + i * 20 / 7, DY + 0.1, -28, 2, (i - 3.5) * 0.09, 0.32, true);
    for (let x = -12.5; x < 12.5; x += 1.2) bar(x, -18.7, Math.min(x + 1.2, 12.5), -18.7);/* the barricade 1.3 m off the deck, chamfered */
    bar(-12.5, -18.7, -13.5, -19.7); bar(12.5, -18.7, 13.5, -19.7);
    foot = (x, z) => z < -18.4; top = (x, z) => z < FZ ? DY : 0;
    if (shape === 1) { const CW = 1.4, cz0 = -17.4, cz1 = -3.4, BR = 3.5;/* the runway: a ramp down to 1.5 m, 14 m of catwalk, a 7 m B-stage */
      S.quad([-CW, DY, FZ], [CW, DY, FZ], [CW, 1.5, cz0], [-CW, 1.5, cz0], DECK, 0).box(-CW, 0, cz0, CW, 1.5, cz1, DECK).prism(0, cz1, BR, 0, 1.5, 28, BLK, 0, true, false).prism(0, cz1, BR - 0.15, 1.5, 1.52, 28, DECK, 1, false, true);
      S.prism(0, cz1, BR + 0.02, 1.3, 1.46, 28, BLK, 2, true, false).box(-CW - 0.02, 1.3, cz0, -CW + 0.02, 1.46, cz1, BLK, 2).box(CW - 0.02, 1.3, cz0, CW + 0.02, 1.46, cz1, BLK, 2);
      for (const s of [-1, 1]) for (let z = -18.7; z < cz1 - 3.9; z += 1.2) bar(s * 2.7, z, s * 2.7, Math.min(z + 1.2, cz1 - 3.9)); arc(0, cz1, BR + 1.3, 22, PI + 0.65, TAU + PI - 0.65);
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; fx(Math.sin(a) * 3.1, 1.6, cz1 + Math.cos(a) * 3.1, 2, a, 0.3, true); }
      foot = (x, z) => z < -18.4 || (Math.abs(x) < 3 && z < cz1) || Math.hypot(x, z - cz1) < BR + 1.6;
      top = (x, z) => z < FZ ? DY : Math.abs(x) < CW && z < cz1 ? (z < cz0 ? DY - (z - FZ) / 2.6 * 0.5 : 1.5) : Math.hypot(x, z - cz1) < BR ? 1.5 : 0; } }
  else { const CR = 8.4, DY = 1.8;/* in the middle: a round LED deck, a drum screen and a square truss over it */
    S.prism(0, 0, CR, 0, DY, 40, BLK, 0, true, false).prism(0, 0, CR - 0.1, DY, DY, 40, DECK, 1, false, true).prism(0, 0, CR + 0.02, DY - 0.2, DY - 0.05, 40, BLK, 2, true, false); arc(0, 0, CR + 1.3, 44);
    for (let s = 0; s < 4; s++) { const a = s * PI / 2, c = Math.cos(a), si = Math.sin(a); S.truss(9.5 * si - 9.8 * c, 9.5 * c + 9.8 * si, 9.5 * si + 9.8 * c, 9.5 * c - 9.8 * si, 16.6, 0.52, TR); }
    S.prism(0, 0, 6.2, 9, 12.6, 28, BLK, 1, true, false).prism(0, 0, 6.24, 12.6, 12.85, 28, BLK, 2, true, false).prism(0, 0, 6.24, 8.75, 9, 28, BLK, 2, true, false);
    for (const [x, z] of [[-9.5, -9.5], [9.5, -9.5], [-9.5, 9.5], [9.5, 9.5], [0, 6.2], [0, -6.2]]) S.box(x - 0.02, Math.abs(x) > 1 ? 17.1 : 12.85, z - 0.02, x + 0.02, ROOFY - 4.5, z + 0.02, TR);
    for (let s = 0; s < 4; s++) for (let i = 0; i < 3; i++) { const u = -6 + i * 6, a = s * PI / 2, x = Math.round(Math.sin(a)) * 9.5 + Math.round(Math.cos(a)) * u, z = Math.round(Math.cos(a)) * 9.5 - Math.round(Math.sin(a)) * u; fx(x, 16.15, z, 0, Math.atan2(x, z), 0.6); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, r = 9.5 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); fx(Math.sin(a) * r, 16.15, Math.cos(a) * r, i % 2 ? 2 : 1, a, i % 2 ? 0.42 : 0.5); }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; fx(Math.sin(a) * 7.6, DY, Math.cos(a) * 7.6, 2, a, 0.3, true); }
    for (const [x, z] of [[-9.5, -9.5], [9.5, -9.5], [-9.5, 9.5], [9.5, 9.5]]) S.box(x - 0.3, 16.15, z - 0.3, x + 0.3, 16.5, z + 0.3, PA, 11);/* strobes at the truss's corners */
    cn = [0, 1, 2, 3].map(i => { const a = (i + 0.5) / 4 * TAU; return [Math.sin(a) * 7.8, DY + 0.1, Math.cos(a) * 7.8, Math.sin(a) * 8, 22, Math.cos(a) * 8]; });
    gb = [0, 1, 2, 3, 4, 5].map(i => [Math.sin(i / 6 * TAU) * 8, DY, Math.cos(i / 6 * TAU) * 8]); flp = [0, 5, 0];
    face = [0, 0]; sp = [0, 9, 0]; tgt = [0, 4, 0]; foot = (x, z) => Math.hypot(x, z) < CR + 1.6; top = (x, z) => Math.hypot(x, z) < CR ? DY : 0; }
  return { geo: S.geo(), FX, face, sp, tgt, foot, top, cn, gb, flp, deck: shape === 2 ? 1.8 : 2 }; }
// the crowd: the floor (standing, round the stage) with bodies, and an orb on every seat that's sold (as the original's), one seed each
function buildCrowd(st) { const P = [], Sd = [], g = Q.low ? 1.9 : 1.15; let n = 0;
  for (let z = -B + 1.5; z < B - 1.2; z += g) for (let x = -A + 1.2; x < A - 1.2; x += g) { n++; const jx = x + (hash(n * 3) - 0.5) * g * 0.6, jz = z + (hash(n * 7 + 1) - 0.5) * g * 0.6;
    if (sdRR(jx, jz, A, B, R0) > -1.1 || st.foot(jx, jz) || (Math.abs(jx) < 4.8 && Math.abs(jz - 24) < 3.8) || (jz > 18 && hash(n * 13) < 0.3)) continue; P.push(jx, 0, jz); Sd.push(hash(n * 11 + 5)); }
  const nf = Sd.length, O = [], OS = [], pitch = Q.low ? 1.1 : 0.5;
  TIERS.forEach(T => { const aw = AW * T.n / FT;
    for (let r = 0; r < T.rows; r++) { const L = ring(T.o0 + r * DEP + 0.42, 16), y = T.h0 - 0.23 + r * T.rise + 0.2;
      for (let i = 0; i < L.length - 1; i++) { const p = L[i], q = L[i + 1], d = Math.hypot(q.x - p.x, q.z - p.z);
        for (let s = pitch / 2; s < d; s += pitch) { n++; const u = s / d, x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, sc = (p.f + (q.f - p.f) * u) * T.n - 0.5;
          if (Math.abs(sc - Math.round(sc)) < aw * 1.3 || hash(n * 17) > 0.94 || (st.shape < 2 && tarpAt(x, z))) continue; O.push(x, y, z); OS.push(hash(n * 11 + 5)); } } } });
  return { P: new Float32Array(P), S: new Float32Array(Sd), n: nf, O: new Float32Array(P.concat(O)), OS: new Float32Array(Sd.concat(OS)) }; }
// one figure, facing +z: legs, body, head, and the arm with the band (aArm: raised, or down at the side)
function figure() { const P = [], N = [], AR = [];
  const box = (x0, y0, z0, x1, y1, z1, arm) => { const f = (a, b, c, d, n) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); AR.push(arm); } };
    f([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]); f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); f([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]);
    f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]); f([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]); };
  box(-0.17, 0, -0.1, 0.17, 0.86, 0.1, 0); box(-0.22, 0.86, -0.12, 0.22, 1.42, 0.12, 0); box(-0.1, 1.46, -0.1, 0.1, 1.7, 0.1, 0); box(0.2, 1.32, -0.045, 0.3, 2.05, 0.045, 1);
  return { P: new Float32Array(P), N: new Float32Array(N), AR: new Float32Array(AR) }; }
// where a beam lands: the floor, the deck, a tread of the bowl, the walkway or suite front in a gap, the roof
function groundAt(x, z, st) { const o = sdRR(x, z, A, B, R0); if (o < 0) return st.top(x, z); if (o > OUT) return ROOFY;
  for (let i = 0; i < 4; i++) { const T = TIERS[i], e = T.o0 + T.rows * DEP; if (o < T.o0) { if (!i) return 1.12; const P = TIERS[i - 1], ye = P.h0 - 0.23 + P.rows * P.rise; return o < T.o0 - 2 ? ye : ye + 5.7; }
    if (o < e) return T.h0 - 0.23 + Math.floor((o - T.o0) / DEP) * T.rise + ((o - T.o0) % DEP > 0.6 ? 0.9 : 0.4); }
  return TOPY; }

// ---------------------------------------------------------------- building and freeing
function noiseTex() { const N = 64, G = 8, d = new Uint8Array(N * N * 4), lat = []; for (let i = 0; i < G * G; i++) lat.push(hash(i * 7 + 3));/* (tiling value noise for the haze) */
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const gx = x / N * G, gy = y / N * G, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, L = (a, b) => lat[(b % G) * G + (a % G)];
    const v = (L(ix, iy) * (1 - fx) + L(ix + 1, iy) * fx) * (1 - fy) + (L(ix, iy + 1) * (1 - fx) + L(ix + 1, iy + 1) * fx) * fy, o = (y * N + x) * 4; d[o] = d[o + 1] = d[o + 2] = v * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
function uni() { const H = [], HC = [], HD = []; for (let i = 0; i < NH; i++) { H.push(new THREE.Vector4(0, 0, 1, 0)); HC.push(new THREE.Vector3()); HD.push(new THREE.Vector3(0, -1, 0)); }
  const v3 = () => ({ value: new THREE.Vector3() });
  return { uTime: { value: 0 }, uBeat: { value: 0 }, uPulse: { value: 0 }, uWT: { value: 99 }, uM0: { value: 0 }, uM1: { value: 0 }, uC0: v3(), uC1: v3(),
    uWO: { value: new THREE.Vector2(0, B - 1) }, uFace: { value: new THREE.Vector2(0, -26) }, uHit: { value: H }, uHitC: { value: HC }, uHitD: { value: HD }, uRig: v3(), uHazeC: v3(), uWash: v3(), uAmb: v3(),
    uSP: v3(), uMR: { value: 0 }, uRigL: { value: 1 }, uTarp: { value: 1 }, uPx: { value: 400 }, uFogD: { value: 0.0095 }, uHz: { value: 0.11 }, uNoise: { value: null },
    uOn: { value: 1 }, uUp: { value: 0 }, uJump: { value: 0 }, uMW: { value: new THREE.Vector4(1, 0, 0, 0) }, uP0: { value: 0 }, uP1: { value: 1 }, uSB: { value: null },
    uCf: { value: 99 }, uPy: { value: 99 }, uStb: { value: 0 }, uFl: v3(), uFlP: v3(), uCP: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uCV: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uYP: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()) } }; }
function build() { const U = uni(), sc = new THREE.Scene(), mat = (v, f, o = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, side: THREE.DoubleSide, ...o });
  const add = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }; U.uNoise.value = noiseTex();
  const R = CS.R = { U, sc, cam: new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 420), mS: mat(SOLID_V, SOLID_F), mF: mat(FIG_V, FIG_F), mB: mat(BAND_V, BAND_F, add), mL: mat(BEAM_V, BEAM_F, { ...add, side: THREE.BackSide }), mR: mat(FLR_V, FLR_F, add) };
  R.bowl = new THREE.Mesh(buildBowl(), R.mS); sc.add(R.bowl);
  const fg = figure(); R.fig = fg;
  const bg = new THREE.InstancedBufferGeometry(), cone = new THREE.CylinderGeometry(1, 0.04, 1, 12, 1, true).translate(0, 0.5, 0); bg.setIndex(cone.index); bg.setAttribute('position', cone.attributes.position);
  R.bA = { aO: new Float32Array(NB * 3), aD: new Float32Array(NB * 3), aCl: new Float32Array(NB * 3), aR: new Float32Array(NB), aKd: new Float32Array(NB) };
  for (const k of ['aO', 'aD', 'aCl']) bg.setAttribute(k, new THREE.InstancedBufferAttribute(R.bA[k], 3).setUsage(THREE.DynamicDrawUsage));
  for (const k of ['aR', 'aKd']) bg.setAttribute(k, new THREE.InstancedBufferAttribute(R.bA[k], 1).setUsage(THREE.DynamicDrawUsage));
  R.beams = new THREE.Mesh(bg, R.mL); R.beams.frustumCulled = false; R.beams.renderOrder = 2; sc.add(R.beams); R.cone = cone;
  const fl = new THREE.BufferGeometry(); R.fA = { position: new Float32Array(NB * 3), aCl: new Float32Array(NB * 3), aSz: new Float32Array(NB) };
  for (const k in R.fA) fl.setAttribute(k, new THREE.BufferAttribute(R.fA[k], k === 'aSz' ? 1 : 3).setUsage(THREE.DynamicDrawUsage));
  R.flares = new THREE.Points(fl, R.mR); R.flares.frustumCulled = false; R.flares.renderOrder = 3; sc.add(R.flares);
  // the seated people's material (their geometry comes with the crowd), the moments, the scoreboard's canvas
  R.mP = mat(SEAT_V, SEAT_F); R.mC = mat(CONF_V, CONF_F); R.mY = mat(PYRO_V, PYRO_F, add); R.mZ = mat(LAS_V, LAS_F, add);
  const pts = (n, ne) => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), e = new Float32Array(n); for (let i = 0; i < n * 3; i++) p[i] = hash(i * 13 + 7); for (let i = 0; i < n; i++) e[i] = i % ne;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 1)); return g; };
  R.conf = new THREE.Points(pts(Q.low ? 800 : 2400, 4), R.mC); R.pyro = new THREE.Points(pts(Q.low ? 500 : 1500, 6), R.mY); R.pyro.renderOrder = 3;
  const lg = new THREE.InstancedBufferGeometry(); lg.setIndex([0, 1, 2, 0, 2, 3]); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  R.lA = { aA: new Float32Array(NL * 3), aB: new Float32Array(NL * 3), aLc: new Float32Array(NL * 3) }; for (const k in R.lA) lg.setAttribute(k, new THREE.InstancedBufferAttribute(R.lA[k], 3).setUsage(THREE.DynamicDrawUsage));
  lg.instanceCount = NL; R.las = new THREE.Mesh(lg, R.mZ); R.las.renderOrder = 2;
  for (const o of [R.conf, R.pyro, R.las]) { o.frustumCulled = false; o.visible = false; sc.add(o); }
  R.sbc = document.createElement('canvas'); R.sbc.width = 512; R.sbc.height = 256; R.sbx = R.sbc.getContext('2d'); R.sbt = new THREE.CanvasTexture(R.sbc); R.sbt.wrapS = THREE.RepeatWrapping; R.sbt.anisotropy = 4; U.uSB.value = R.sbt; CS.sbS = -1;
  // the post: an HDR target (multisampled), the bloom's mips, the passes' quad; an 8-bit target only for the read-back path
  const hf = { type: THREE.HalfFloatType, depthBuffer: false }, pm = (f, o = {}) => new THREE.ShaderMaterial({ uniforms: { tS: { value: null }, tB: { value: null }, uTx: { value: new THREE.Vector2() }, uThr: { value: 0 }, uK: { value: 1 }, uBS: { value: 0.46 }, uExp: { value: 1.15 } }, vertexShader: QV, fragmentShader: f, depthTest: false, depthWrite: false, ...o });
  R.hdr = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: true, samples: Q.low ? 0 : 4 }); R.mip = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(8, 8, hf));
  R.rt = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false }); R.pD = pm(DOWN_F); R.pU = pm(UP_F, { blending: THREE.AdditiveBlending, transparent: true }); R.pC = pm(COMP_F);
  R.qs = new THREE.Scene(); R.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); R.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), R.pD); R.quad.frustumCulled = false; R.qs.add(R.quad);
  setShape(CS.shape); }
function setShape(i) { const R = CS.R; CS.shape = i; CS.cfg.pos = i === 2 ? 1 : 0; if (i < 2) CS.cfg.cat = i; if (R.stage) { R.sc.remove(R.stage, R.crowd, R.bands); R.stage.geometry.dispose(); R.crowd.geometry.dispose(); R.bands.geometry.dispose(); }
  const st = R.st = buildStage(i, CS.cfg.scr); st.shape = i; R.stage = new THREE.Mesh(st.geo, R.mS); R.sc.add(R.stage);
  const cr = buildCrowd(st), fg = R.fig, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(fg.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(fg.N, 3)); g.setAttribute('aArm', new THREE.BufferAttribute(fg.AR, 1));
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(cr.P, 3)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(cr.S, 1)); g.instanceCount = cr.n;
  R.crowd = new THREE.Mesh(g, R.mF); R.crowd.frustumCulled = false; R.sc.add(R.crowd);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(cr.O, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(cr.OS, 1));
  R.bands = new THREE.Points(pg, R.mB); R.bands.frustumCulled = false; R.bands.renderOrder = 1; R.sc.add(R.bands); R.n = cr.OS.length;
  if (R.seat) { R.sc.remove(R.seat); R.seat.geometry.dispose(); }/* the people in the seats, one per orb past the floor's */
  const sg = new THREE.InstancedBufferGeometry(); sg.setIndex([0, 1, 2, 0, 2, 3]); sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  sg.setAttribute('aP', new THREE.InstancedBufferAttribute(cr.O.slice(cr.n * 3), 3)); sg.setAttribute('aS', new THREE.InstancedBufferAttribute(cr.OS.slice(cr.n), 1)); sg.instanceCount = cr.OS.length - cr.n;
  R.seat = new THREE.Mesh(sg, R.mP); R.seat.frustumCulled = false; R.sc.add(R.seat);
  st.cn.forEach((c, j) => { R.U.uCP.value[j].set(c[0], c[1], c[2]); R.U.uCV.value[j].set(c[3], c[4], c[5]); }); st.gb.forEach((g, j) => R.U.uYP.value[j].set(...g)); R.U.uFlP.value.set(...st.flp);
  const U = R.U; U.uFace.value.set(st.face[0], st.face[1]); U.uSP.value.set(...st.sp); U.uTarp.value = i < 2 ? 1 : 0; R.beams.geometry.instanceCount = st.FX.length; R.flares.geometry.setDrawRange(0, st.FX.length);
}
function free() { const R = CS.R; if (!R) return; const gl = renderer.getContext();
  if (CS.fence) { gl.deleteSync(CS.fence); CS.fence = null; } if (CS.pbo) { gl.deleteBuffer(CS.pbo); CS.pbo = null; } CS.pend = false;
  for (const o of [R.bowl, R.stage, R.crowd, R.bands, R.beams, R.flares, R.quad, R.seat, R.conf, R.pyro, R.las]) if (o) o.geometry.dispose(); R.cone.dispose();
  for (const m of [R.mS, R.mF, R.mB, R.mL, R.mR, R.pD, R.pU, R.pC, R.mP, R.mC, R.mY, R.mZ]) if (m) m.dispose();
  for (const t of [R.hdr, R.rt, ...R.mip]) t.dispose(); R.U.uNoise.value.dispose(); if (R.sbt) R.sbt.dispose();
  CS.R = null; CS.cv = CS.cx = CS.img = CS.u8 = null; CS.RW = CS.RH = 0; CS.ok = false; }

// ---------------------------------------------------------------- colour: the wave starts at the back of the floor (picked colours stay sRGB here, made linear on the way to the GPU)
const _a = [0, 0, 0], _b = [0, 0, 0], _c = [0, 0, 0], _l = [0, 0, 0];
function colOf(m, c, h, o) { return m ? hsv(h, o) : (o[0] = c[0], o[1] = c[1], o[2] = c[2], o); }
const waveK = (x, z) => clamp((CS.W.t * WS - Math.hypot(x, z - (B - 1))) / 3 + 0.5, 0, 1);
function setColour(rgb, mix, live, pal = 0) { const W = CS.W; if (live && W.t * WS > 140) { W.c0 = W.c1 = rgb; W.p0 = W.p1 = pal; return; } if (!live) { W.c0 = W.c1; W.m0 = W.m1; W.p0 = W.p1; W.t = 0; CS.cheered = false; } W.c1 = rgb; W.m1 = mix ? 1 : 0; W.p1 = pal; }/* (pal: the original's orb mix, until a colour is picked) */
const pickSw = i => { CS.sw = i; CS.mix = false; CS.look = -1; setColour(hex(PAL[i]), false); };
const pickHue = (h, live) => { CS.hue = clamp(h, 0, 1); CS.sw = -1; CS.mix = false; CS.look = -1; setColour(hsv(CS.hue, [0, 0, 0], 1), false, live); };
const pickMix = on => { CS.mix = on ?? !CS.mix; setColour(CS.sw >= 0 ? hex(PAL[CS.sw]) : hsv(CS.hue, [0, 0, 0], 1), CS.mix); };

// ---------------------------------------------------------------- every frame while it's open: the show, the camera, one render
// Focus films five of the original's own angles (its , . presets, in its names), each drifting slowly; st.c is where the stage stands
const SHOTS = [(u, s) => s.shape < 2 ? [[-7 + 14 * u, 2.5, 7], [-2 + 4 * u, 7.5, -29]] : [[-6 + 12 * u, 2.5, 21], [0, 5, 0]],
  (u, s) => s.shape < 2 ? [[-5 + 10 * u, 3.8, -21.6], [-6 + 12 * u, 4, 30]] : [[-3 + 6 * u, 3.6, 7.6], [-8 + 16 * u, 6, 40]],
  (u, s) => [[25.5, 7.6, -6 + 12 * u], [0, 4, s.shape < 2 ? -16 : 0]],
  (u, s) => { const a = 0.82 - 0.22 * u; return [[Math.sin(a) * 58, 27.8, Math.cos(a) * 58], [0, 2, s.shape < 2 ? -8 : 0]]; },
  (u, s) => [[37.5, 14.6, -8 + 16 * u], [0, 2, s.shape < 2 ? -10 : 0]]];
const ease = u => u * u * (3 - 2 * u);
const cue = s => { if (s === 0) CS.cf = 0; else if (s === 2) CS.py = 0; else if (s === 4) CS.stb = 0; };/* (Focus fires the moments on its cuts: confetti, pyro, strobes; lasers through shots 2 and 4) */
const moment = i => { if (i === 0) CS.cf = 0; else if (i === 1) CS.py = 0; else if (i === 2) CS.las = !CS.las; else CS.stb = 0; };
const momOn = i => [CS.cf < 3, CS.py < 2.6, CS.las, CS.stb < 6][i];
// the scoreboard's canvas: the game clock, home and away, the period (drawn again as the second turns)
function sbDraw() { const R = CS.R, c = R.sbx, m = Math.max(0, Math.ceil(CS.gc)), s = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  c.fillStyle = '#020203'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#d9a640'; c.lineWidth = 4; rr(c, 6, 6, 500, 244, 18); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#ffb21a'; c.font = '800 96px Inter, sans-serif'; c.fillText(s, 256, 82); c.font = '700 26px Inter, sans-serif'; c.fillStyle = '#d8dce6'; c.fillText('HOME', 92, 150); c.fillText('AWAY', 420, 150); c.fillText('PER', 256, 165);
  c.font = '800 70px Inter, sans-serif'; c.fillStyle = '#ffffff'; c.fillText(String(CS.sc[0]), 92, 205); c.fillText(String(CS.sc[1]), 420, 205); c.fillStyle = '#ffb21a'; c.font = '800 44px Inter, sans-serif'; c.fillText(String(CS.per), 256, 207);
  R.sbt.needsUpdate = true; }
function camera(dt) { const R = CS.R, st = R.st, cam = R.cam;
  if (CS.focus) { CS.shotT += dt; if (CS.shotT > SHOT_T) { CS.shotT = 0; CS.shot = (CS.shot + 1) % SHOTS.length; cue(CS.shot); }
    const [p, t] = SHOTS[CS.shot](ease(CS.shotT / SHOT_T), st), hx = Math.sin(CS.t * 0.7) * 0.05, hy = Math.sin(CS.t * 0.53 + 1) * 0.04;
    cam.position.set(p[0] + hx, p[1] + hy, p[2]); cam.lookAt(t[0], t[1], t[2]); cam.fov = 56; }
  else { const T = st.tgt, cp = Math.cos(CS.pitch); cam.position.set(T[0] + Math.sin(CS.yaw) * cp * CS.dist, T[1] + Math.sin(CS.pitch) * CS.dist, T[2] + Math.cos(CS.yaw) * cp * CS.dist); for (let i = 0; i < 30 && (sdRR(cam.position.x, cam.position.z, A, B, R0) > OUT - 3 || cam.position.y > ROOFY - 4 || cam.position.y < groundAt(cam.position.x, cam.position.z, st) + 4); i++) cam.position.lerp(_T.set(T[0], T[1], T[2]), 0.06);/* (kept inside the room) */
    cam.lookAt(T[0], T[1], T[2]); cam.fov = 50; } }
const _T = new THREE.Vector3();
function show(dt) { const R = CS.R, U = R.U, W = CS.W, st = R.st, FX = st.FX, t = CS.t, cam = R.cam.position;
  W.t = Math.min(W.t + dt, 99); CS.beat += dt * BPM / 60; const e = Math.min(1, dt * 3);
  CS.cf = Math.min(CS.cf + dt, 99); CS.py = Math.min(CS.py + dt, 99); CS.stb = Math.min(CS.stb + dt, 99); U.uCf.value = CS.cf; U.uPy.value = CS.py; R.conf.visible = CS.cf < 27; R.pyro.visible = CS.py < 3.3;
  CS.gc -= dt; if (CS.gc <= 0) { CS.gc = 720; CS.per = CS.per % 4 + 1; } CS.sbT -= dt; if (CS.sbT <= 0) { CS.sbT = 14 + Math.random() * 20; CS.sc[Math.random() < 0.5 ? 0 : 1] += Math.random() < 0.3 ? 3 : 2; CS.sbS = -1; }
  if (Math.ceil(CS.gc) !== CS.sbS) { CS.sbS = Math.ceil(CS.gc); sbDraw(); }
  const pt = CS.pulse ? 1 : CS.focus ? 0.5 : 0; CS.pa += (pt - CS.pa) * e;
  for (let i = 0; i < 4; i++) { CS.mw[i] += ((CS.bm === i + 1 ? 1 : 0) - CS.mw[i]) * e; CS.ph[i] += (((CS.focus && !CS.move ? 1 : CS.move) === i ? 1 : 0) - CS.ph[i]) * e; }
  CS.bon += ((CS.bm ? 1 : 0) - CS.bon) * e; CS.ue += (CS.arms - CS.ue) * e; CS.je += (CS.jump - CS.je) * e; CS.gme = (CS.gme ?? CS.gm) + (CS.gm - (CS.gme ?? CS.gm)) * e;
  U.uMW.value.set(...CS.mw); U.uOn.value = CS.bon; U.uUp.value = CS.ue; U.uJump.value = CS.je;
  const rl = (1 - CS.pa * 0.45 * (1 - Math.pow(0.5 + 0.5 * Math.cos(CS.beat * TAU), 2))) * CS.gme, ks = waveK(st.sp[0], st.sp[2]), gm = clamp(CS.gme, 0, 1);
  L3(lerp3(colOf(W.m0, W.c0, t * 0.05, _a), colOf(W.m1, W.c1, t * 0.05, _b), ks, _c), _l); U.uRig.value.set(_l[0] * rl, _l[1] * rl, _l[2] * rl); U.uMR.value = W.m0 + (W.m1 - W.m0) * ks; U.uRigL.value = rl;
  const sf = CS.stb < 6 ? Math.exp(-(((CS.beat % 1) + 1) % 1) * 12) * Math.max(gm, 0.3) : 0, pf = CS.py < 2.6 ? (0.75 + 0.25 * Math.sin(t * 41) * Math.sin(t * 17)) * Math.min(1, CS.py * 10) * Math.min(1, (2.6 - CS.py) * 2.5) : 0;/* (strobes: a flash on each beat, ~2 a second; the gerbs' flicker) */
  U.uStb.value = sf; U.uFl.value.set(5 * pf, 2.4 * pf, 0.7 * pf);
  U.uHazeC.value.set(0.01 + 0.055 * _l[0] * gm + 0.03 * sf + 0.02 * pf, 0.01 + 0.055 * _l[1] * gm + 0.03 * sf + 0.01 * pf, 0.013 + 0.055 * _l[2] * gm + 0.03 * sf); U.uWash.value.set(0.12 * gm, 0.1 * gm, 0.07 * gm); U.uAmb.value.set(0.03 + 0.2 * sf, 0.034 + 0.2 * sf, 0.05 + 0.2 * sf);/* (the veil lit by the show, the bowl washes, the house) */
  if (ks > 0.5 && !CS.cheered) { CS.cheered = true; if (CS.cheerT <= 0) { CS.cheerT = 3; try { recPlay('cheer', { vol: 0.12 }); } catch (e) {} } } CS.cheerT -= dt;/* (the rig takes it: a soft cheer) */
  U.uTime.value = t; U.uBeat.value = CS.beat; U.uPulse.value = CS.pa; U.uWT.value = W.t; U.uM0.value = W.m0; U.uM1.value = W.m1; U.uC0.value.set(...L3(W.c0, _a)); U.uC1.value.set(...L3(W.c1, _b)); U.uP0.value = W.p0; U.uP1.value = W.p1;
  // the lasers: a fan from the upstage deck over the floor (or turning out from under the drum), every other one green
  CS.lae += ((CS.las || (CS.focus && CS.shot % 2 === 1) ? 1 : 0) - CS.lae) * Math.min(1, dt * 6); R.las.visible = CS.lae > 0.01;
  if (R.las.visible) { const LA = R.lA, rg = U.uRig.value, li = 7 * CS.lae * Math.max(gm, 0.2); for (let i = 0; i < NL; i++) { const u = (i + 0.5) / NL - 0.5; let o, yaw, pit;
      if (st.shape < 2) { yaw = u * 1.5 + Math.sin(t * 0.9) * 0.45 * (i % 2 ? 1 : -1); pit = 0.06 + 0.08 * Math.sin(t * 1.3 + i); o = [u * 14, st.deck + 0.3, -27]; }
      else { yaw = i / NL * TAU + t * 0.6; pit = -0.02 + 0.08 * Math.sin(t * 1.1 + i); o = [Math.sin(yaw) * 6.3, 8.7, Math.cos(yaw) * 6.3]; }
      const cp = Math.cos(pit); LA.aA.set(o, i * 3); LA.aB.set([o[0] + Math.sin(yaw) * cp * 95, o[1] + Math.sin(pit) * 95, o[2] + Math.cos(yaw) * cp * 95], i * 3);
      const gr = i % 2 ? [0.03, 1, 0.08] : [rg.x / Math.max(rl, 0.05), rg.y / Math.max(rl, 0.05), rg.z / Math.max(rl, 0.05)]; LA.aLc.set([gr[0] * li, gr[1] * li, gr[2] * li], i * 3); }
    for (const k in LA) R.las.geometry.attributes[k].needsUpdate = true; }
  // the fixtures: each its own colour (as the wave reaches it), moving as the console says (Park, Sweep, Fan, Circles: blended as they
  // change), each throw ending where it meets the room; there a pool, at the lens a flare that opens up when the camera looks into it
  const sp = 0.45 + CS.pa * 0.5, A1 = R.bA, F1 = R.fA, P = CS.ph, hits = [];
  for (const f of FX) { const i = f.i, k = waveK(f.p[0], f.p[2]), sd = (i % 8) / 7 - 0.5; let pn, tl;
    const sw = Math.sin(t * sp), fan = Math.sin(t * sp * 0.6), cA = t * sp * 1.3 + i * 0.7;/* (sweep: all as one; fan: open and close from the centre; circles: each round its own) */
    if (f.up) { pn = f.yaw + P[1] * 0.45 * sw + P[2] * sd * 0.9 * fan + P[3] * 0.35 * Math.sin(cA); tl = 0.12 + f.tilt * (0.5 + 0.5 * (P[0] + (1 - P[0]) * Math.sin(t * sp * 0.6 + i + P[3] * Math.cos(cA)))); }
    else if (f.k === 1) { pn = f.yaw + (1 - P[0]) * 0.12 * Math.sin(t * 0.3 + i); tl = f.tilt + (1 - P[0]) * 0.05 * Math.sin(t * 0.4 + i); }
    else { pn = f.yaw + P[1] * 0.55 * sw + P[2] * sd * 1.3 * fan + P[3] * 0.4 * Math.sin(cA); tl = f.tilt + P[1] * 0.22 * Math.sin(t * sp * 0.73) + P[2] * 0.1 * fan + P[3] * 0.2 * Math.cos(cA); }
    const s = Math.sin(tl), dx = s * Math.sin(pn), dz = s * Math.cos(pn), dy = f.up ? Math.cos(tl) : -Math.cos(tl), mx = f.k === 0 ? 46 : f.k === 1 ? 40 : 62;
    let L = mx, a = 0.5; for (; a < mx; a += 1.5) if (f.p[1] + dy * a < groundAt(f.p[0] + dx * a, f.p[2] + dz * a, st)) break;/* (march to the room, then halve in) */
    if (a < mx) { let lo = Math.max(0.3, a - 1.5), hi = a; for (let j = 0; j < 5; j++) { const m = (lo + hi) / 2; if (f.p[1] + dy * m < groundAt(f.p[0] + dx * m, f.p[2] + dz * m, st)) hi = m; else lo = m; } L = hi; }
    const rad = (f.k === 0 ? 0.062 : f.k === 1 ? 0.115 : 0.032) * L, it = (f.k === 0 ? 1 : f.k === 1 ? 0.5 : 1.5) * rl;
    L3(lerp3(colOf(W.m0, W.c0, i * 0.13 + t * 0.05, _a), colOf(W.m1, W.c1, i * 0.13 + t * 0.05, _b), k, _c), _l);
    A1.aO[i * 3] = f.p[0] + dx * 0.42; A1.aO[i * 3 + 1] = f.p[1] + dy * 0.42; A1.aO[i * 3 + 2] = f.p[2] + dz * 0.42; A1.aD[i * 3] = dx * L; A1.aD[i * 3 + 1] = dy * L; A1.aD[i * 3 + 2] = dz * L;
    A1.aR[i] = rad; A1.aKd[i] = f.k; A1.aCl[i * 3] = _l[0] * it; A1.aCl[i * 3 + 1] = _l[1] * it; A1.aCl[i * 3 + 2] = _l[2] * it;
    const lx = f.p[0] + dx * 0.46, ly = f.p[1] + dy * 0.46, lz = f.p[2] + dz * 0.46, gx = cam.x - lx, gy = cam.y - ly, gz = cam.z - lz, gl = Math.hypot(gx, gy, gz) || 1;
    const g4 = Math.max(0, (gx * dx + gy * dy + gz * dz) / gl) ** 4, prox = clamp((gl - 2) / 6, 0.15, 1), fi = (1.32 + rl * 0.9) * (0.75 + 1.5 * g4) * prox * Math.min(1, rl * 1.5);
    F1.position[i * 3] = lx; F1.position[i * 3 + 1] = ly; F1.position[i * 3 + 2] = lz; F1.aSz[i] = (0.12 + rl * (f.k === 2 ? 0.26 : 0.17)) * (1 + 3.2 * g4) * (0.4 + 0.6 * prox) * 2;
    F1.aCl[i * 3] = _l[0] * fi; F1.aCl[i * 3 + 1] = _l[1] * fi; F1.aCl[i * 3 + 2] = _l[2] * fi;
    if (L < mx && f.p[1] + dy * L < ROOFY - 1) hits.push([f.k === 1 ? 0 : f.k === 0 ? 1 : 2, f.p[0] + dx * L, f.p[2] + dz * L, rad * 1.3 + 0.3, f.p[1] + dy * L, dx, dy, dz, _l[0] * it, _l[1] * it, _l[2] * it]); }
  hits.sort((p, q) => p[0] - q[0]); let h = 0;
  for (const p of hits) { if (h >= NH) break; const pk = p[0] === 0 ? 3.5 : p[0] === 1 ? 5 : 3;/* (washes first, then spots, then beams: the pools that read) */
    U.uHit.value[h].set(p[1], p[2], p[3], p[4]); U.uHitD.value[h].set(p[5], p[6], p[7]); U.uHitC.value[h].set(p[8] * pk, p[9] * pk, p[10] * pk); h++; }
  for (; h < NH; h++) U.uHitC.value[h].set(0, 0, 0);
  for (const k of ['aO', 'aD', 'aCl', 'aR', 'aKd']) R.beams.geometry.attributes[k].needsUpdate = true; for (const k in F1) R.flares.geometry.attributes[k].needsUpdate = true; }
// the render: the scene into a linear HDR target, the bloom down and up its mips, then tone mapped out, two ways. Usually: out into the corner
// of the game's own canvas and copied straight into a small canvas in the same task (a GPU copy, ~0.1 ms; the game's frame paints over it
// right after). Under a look that holds frames (VIBE.fps: the game may skip its redraw) into a target instead, read back a frame later
// through a pixel buffer and a fence (as the Zoomies self view; ~3-5 ms here)
function pass(m, src, dst, tw, th) { const R = CS.R; R.quad.material = m; m.uniforms.tS.value = src; m.uniforms.uTx.value.set(1 / tw, 1 / th); renderer.setRenderTarget(dst); renderer.render(R.qs, R.qc); }
function post(w, h, dst) { const R = CS.R, M = R.mip, ws = [w >> 1, w >> 2, w >> 3, w >> 4], hs = [h >> 1, h >> 2, h >> 3, h >> 4];
  renderer.autoClear = false; R.pD.uniforms.uThr.value = 1.25; pass(R.pD, R.hdr.texture, M[0], w, h);
  R.pD.uniforms.uThr.value = 0; for (let i = 1; i < 4; i++) pass(R.pD, M[i - 1].texture, M[i], ws[i - 1], hs[i - 1]);
  for (let i = 3; i > 0; i--) { R.pU.uniforms.uK.value = i === 3 ? 0.9 : 0.8; pass(R.pU, M[i].texture, M[i - 1], ws[i], hs[i]); }
  const C = R.pC.uniforms; C.tB.value = M[0].texture; C.uBS.value = (0.38 + 0.12 * (1 - clamp(CS.gme, 0, 1))) * 1.21; R.quad.material = R.pC; C.tS.value = R.hdr.texture;
  if (dst) renderer.setRenderTarget(dst); else { renderer.setRenderTarget(null); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true); } renderer.render(R.qs, R.qc); }
function frame(k, gl) { const R = CS.R, cv = renderer.domElement, gpu = !VIBE.fps;
  if (CS.pend) { const r = gl.clientWaitSync(CS.fence, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(CS.fence); CS.fence = null;
    if (!CS.up) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, CS.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, CS.u8); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); CS.cx.putImageData(CS.img, 0, 0); CS.ok = true; } CS.pend = false; }
  const asp = CS.focus ? 9 / 16 : VH / VW; let w = Math.round(Math.min((CS.focus ? LW : VW) * k, Q.low ? 560 : 960)); if (gpu) w = Math.min(w, cv.width, Math.floor(cv.height / asp)); const h = Math.round(w * asp);
  if (w < 64) return;
  if (w !== CS.RW || h !== CS.RH || gpu !== CS.up) { CS.RW = w; CS.RH = h; CS.up = gpu; if (!CS.cv) CS.cv = document.createElement('canvas'); CS.cv.width = w; CS.cv.height = h; CS.cx = CS.cv.getContext('2d'); CS.ok = false;
    R.hdr.setSize(w, h); R.mip.forEach((m, i) => m.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))));
    if (!gpu) { R.rt.setSize(w, h); CS.img = CS.cx.createImageData(w, h); CS.u8 = new Uint8Array(CS.img.data.buffer); if (!CS.pbo) CS.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, CS.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } }
  const cam = R.cam; cam.aspect = w / h; CS.vo = (CS.vo || 0) + (((CS.focus || !CS.panel) ? 0 : 0.15) - (CS.vo || 0)) * 0.12;/* (a panel open: the frame slides right, the stage clear of it) */
  if (CS.vo > 0.002) cam.setViewOffset(w, h, -CS.vo * w, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R.U.uPx.value = h / (2 * Math.tan(cam.fov * PI / 360));
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(_cc), ca = renderer.getClearAlpha(), vp = renderer.getViewport(_v1), sc = renderer.getScissor(_v2), sct = renderer.getScissorTest();
  renderer.autoClear = true; renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(R.hdr); renderer.render(R.sc, cam);
  if (gpu) { post(w, h, null); CS.cx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); CS.ok = true; }
  else { post(w, h, R.rt); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, CS.pbo); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); CS.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); CS.pend = true; }
  renderer.setRenderTarget(prev); renderer.setViewport(vp); renderer.setScissor(sc); renderer.setScissorTest(sct); renderer.autoClear = ac; renderer.setClearColor(cc, ca); }
const _v1 = new THREE.Vector4(), _v2 = new THREE.Vector4();
const _cc = new THREE.Color();
const SHOT_N = ['Center Floor', 'Downstage', 'Lower Bowl Side', 'Upper Corner', 'Club Level'];/* (the real app's angle names, as its , . readout shows them) */
function setFocus(on) { if (CS.focus === on) return; CS.focus = on; CS.drag = null; CS.slide = null; if (on) { CS.shot = 0; CS.shotT = 0; cue(0); addEventListener('pointerdown', anyClick, true); } else removeEventListener('pointerdown', anyClick, true);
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
const MOMS = ['Confetti', 'Pyro', 'Lasers', 'Strobe'], MOVES = ['Park', 'Sweep', 'Fan', 'Circles'], BROWS = [['Position', 'pos', ['Far', 'Middle']], ['Catwalk', 'cat', ['None', '14 m']], ['Screen', 'scr', ['Wall', 'Circle']]];
const setBm = m => { CS.bm = m; CS.pulse = m === 3; };
function applyLook(i) { const L = LOOKS[i]; if (L.c === 'mix') pickMix(true); else if (L.c >= 0) pickSw(L.c); CS.move = L.mv; setBm(L.bm); CS.jump = L.j ? 1 : 0; CS.arms = 0; CS.gm = L.gm ?? 1; CS.look = i; CS.las = i === 2; if (i === 2) CS.cf = 0; if (i === 4) CS.py = 0; }/* (Party circles: lasers and confetti; Fire: pyro) */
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
  if (CS.tab === 0) { deck(LOOKS, i => CS.look === i, 'look'); const sy = cy;
    ops.push(() => { section(c, x + 10, sy, w - 20, 56, 'Moments', acc); const bw = (w - 40 - 18) / 4;
      MOMS.forEach((m, i) => { const bx = x + 20 + i * (bw + 6), on = momOn(i); press(c, bx, sy + 26, bw, 22, 8, on, acc); say(c, m, bx + bw / 2, sy + 37, 600, 9, on ? lite(acc) : INK, 'center'); reg('mo' + i, bx, sy + 26, bw, 22); }); }); cy += 62; }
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
  else if (id === 'focus') setFocus(true); else if (id.startsWith('mo')) moment(+id[2]); else if (id.startsWith('tab')) CS.tab = +id[3]; else if (id.startsWith('look')) applyLook(+id.slice(4)); else if (id.startsWith('crowd')) crowdTile(+id.slice(5));
  else if (id.startsWith('mv')) { CS.move = +id[2]; CS.look = -1; } else if (id[0] === 'b') setBuild(id.slice(1, 4), +id[4]); }

export const STAGE_APP = {
  name: 'Creative Stage',
  icon(c, x, y, s) { c.fillStyle = '#100c1e'; c.fillRect(x, y, s, s); c.fillStyle = '#4a4660'; c.fillRect(x + s * 0.12, y + s * 0.13, s * 0.76, s * 0.05);
    for (const [col, u] of [['#ff4ab8', 0.3], ['#22d8e8', 0.5], ['#ffd23a', 0.7]]) { c.globalAlpha = 0.6; c.fillStyle = col; c.beginPath(); c.moveTo(x + s * u, y + s * 0.18); c.lineTo(x + s * (u - 0.16), y + s * 0.64); c.lineTo(x + s * (u + 0.16), y + s * 0.64); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = '#2c2644'; c.fillRect(x + s * 0.14, y + s * 0.62, s * 0.72, s * 0.08);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { c.fillStyle = ['#ff4ab8', '#22d8e8', '#ffd23a'][(i + r) % 3]; c.beginPath(); c.arc(x + s * (0.17 + i * 0.11 + r * 0.05), y + s * (0.79 + r * 0.09), s * 0.025, 0, TAU); c.fill(); } },
  open() { if (CS.on) return; CS.on = true; CS.t = 0; CS.focus = false; CS.slide = null; CS.W.t = 0; CS.W.m0 = 0; CS.W.c0 = [0.05, 0.05, 0.08]; CS.W.p0 = 0; CS.W.p1 = 1; CS.las = false; CS.lae = 0; CS.cf = CS.py = CS.stb = 99; CS.cheered = false;/* (the lights come up through the crowd as it opens) */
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
    else if (k === 'ArrowUp' || k === 'ArrowDown') CS.dist = clamp(CS.dist * (k === 'ArrowUp' ? 0.95 : 1.05), 14, 150); },
  back() { if (CS.focus) { setFocus(false); return true; } return false; },
  click(x, y) { if (CS.focus) { setFocus(false); return; } const id = hitAt(x, y); if (id === 'hue' || id === 'gm') { CS.slide = { id, live: false }; slideTo(x); return; } if (id !== null) { act(id); return; }
    if (y > VY && y < VY + VH && x > VX && x < VX + VW) CS.drag = { x, y }; },
  move(x, y) { if (CS.slide) { slideTo(x); return; } const d = CS.drag; if (!d) return; CS.yaw -= (x - d.x) * 0.01; CS.pitch = clamp(CS.pitch + (y - d.y) * 0.008, 0.04, 1.35); d.x = x; d.y = y; },
  up() { CS.drag = null; CS.slide = null; },
  wheel(dy) { if (!CS.focus) CS.dist = clamp(CS.dist * Math.exp(dy * 0.0012), 14, 150); },
  hint: () => CS.focus ? '' : 'drag turn · scroll zoom · tab console · b build · f focus · c close' };
try { window.__mikoStage = { CS, STAGE_APP, groundAt, TIERS, setShape, pickSw, pickMix, pickHue, setFocus, applyLook, crowdTile, setBuild, act, moment }; } catch (e) {}/* (for tests) */
