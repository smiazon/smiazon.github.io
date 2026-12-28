// LIMITLESS — the place the console lives in: still black water at night, a moon behind slow cloud, a far shore, the endless
// chrome band hanging over the horizon, and the games standing on the water in one row. Everything answers the player with ripples.
// The shore has one small light for every trophy earned, so it fills in over the years.
//
// How a frame is made: the sky all round (for reflections) → the clouds you can see → mist, in slices of depth → the mirror under
// the water → the scene itself, in light rather than in screen colours → glow → exposure, film curve and grain.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bandGeometry } from './band.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
const hash1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export const CASE = { w: 1.36, h: 1.9, d: 0.17 };
const FOV = 30, RIPPLES = 10, SHORE_RANGE = 0.8, BAND = { segments: 320, crown: 0.34 };
const LIGHTS = 4, BOXES = 12;                                     // lights that move, and the most cases that can stand in the mist
const MIST = { cols: 4, rows: 4, near: 2.5, far: 64, size: 24000 };            // depth slices of the mist, side by side in one picture
const SLICES = MIST.cols * MIST.rows;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ------------------------------------------------------------------ shader chunks
export const NOISE = /* glsl */`
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }`;
// the sky without its detail, in screen colours: the trophy room lights its stone with this
export const SKY = /* glsl */`
uniform vec3 uZen, uHor, uLight, uBandDir;
uniform float uGlow;
vec3 skyBase(vec3 d){
  float y = max(d.y, 0.0);
  vec3 c = mix(uZen, uHor * 0.62, exp(-y * 5.5));
  c += uHor * exp(-y * 26.0) * 0.55;
  float a = max(dot(normalize(d), uBandDir), 0.0);
  c += uLight * uGlow * (pow(a, 34.0) * 0.055 + pow(a, 260.0) * 0.10);
  return c;
}`;

// from light to screen: everything below the shoulder keeps its colour, what is brighter rolls off toward white like film
const FILM = /* glsl */`
vec3 film(vec3 c){
  c = max(c, 0.0); float p = max(c.r, max(c.g, c.b)); const float a = 0.50;
  if (p > a) { float q = 1.0 - (1.0 - a) * (1.0 - a) / (p + 1.0 - 2.0 * a), g = 1.0 / (0.16 * (p - q) + 1.0); c = mix(vec3(q), c * q / p, g); }
  c = mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, 12.92 * c, vec3(lessThanEqual(c, vec3(0.0031308))));
  return mix(c, c * c * (3.0 - 2.0 * c), 0.22);
}`;
// shared by everything drawn in the world. Colours here are light, not screen colours: uZenL, uHorL and uLitL are the theme's three
const LIGHT = /* glsl */`
#define PI 3.14159265
uniform vec3 uZenL, uHorL, uLitL, uMoonDir, uMoonCol, uCam;
uniform vec4 uProj, uGlim[${LIGHTS}];   // uProj: focal x, focal y, lens shift x, lens shift y. uGlim: where a moving light is, and how strong
uniform vec3 uGlimCol;
uniform sampler2D uSkyMap, uFog, uWaves;
uniform vec2 uPx, uTile;
uniform float uTime, uDirect, uBright, uVeil, uMist;
${FILM}
vec2 skyUV(vec3 d){ return vec2(atan(d.x, -d.z) / (2.0 * PI) + 0.5, sqrt(clamp(abs(d.y), 0.0, 1.0)) * 0.992 + 0.004); }
// light is kept squeezed below one until the last step, so that bright edges stay smooth
vec3 squeeze(vec3 c){ c = max(c, 0.0); return c / (1.0 + max(c.r, max(c.g, c.b))); }
vec3 unsqueeze(vec3 c){ return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.02); }
vec4 put(vec3 c, float a){ return vec4(uDirect > 0.5 ? film(c * uBright * (1.0 - uVeil)) : squeeze(c), a); }
vec4 slice(vec2 uv, float k){ vec2 h = 0.5 / uTile; return textureLod(uFog, (vec2(mod(k, ${MIST.cols}.0), floor(k / ${MIST.cols}.0)) + clamp(uv, h, 1.0 - h)) / vec2(${MIST.cols}.0, ${MIST.rows}.0), 0.0); }
/** The mist between the eye and a distance t: rgb is the light it adds, a is how much of what lies behind still gets through. */
vec4 mistAt(vec2 uv, float t){
  float x = log(max(t, ${MIST.near.toFixed(1)}) / ${MIST.near.toFixed(1)}) * ${(SLICES / Math.log(MIST.far / MIST.near)).toFixed(4)} - 1.0, i = floor(x);
  vec4 b = slice(uv, clamp(i + 1.0, 0.0, ${SLICES - 1}.0)), a = i < 0.0 ? vec4(0.0, 0.0, 0.0, 1.0) : slice(uv, min(i, ${SLICES - 1}.0));
  vec4 m = mix(a, b, clamp(x - i, 0.0, 1.0)); return mix(vec4(0.0, 0.0, 0.0, 1.0), m, uMist);
}`;

const QUAD_VERT = `varying vec2 vNdc; void main(){ vNdc = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }`;

// ---- the sky: thin cloud drifting under a moon. rgb is its light; a is how much of a star or the moon still shows through
const HEAVEN = /* glsl */`
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; } return s; }
vec4 heaven(vec3 d){
  float y = max(d.y, 0.0);
  vec3 c = mix(uZenL * 0.8, uHorL * 0.36, exp(-y * 5.0)) + uHorL * 1.25 * exp(-y * 15.0);
  c += uHorL * (2.2 * exp(-y * 4.0) + 3.5 * exp(-y * 13.0)) * smoothstep(-0.25, 0.9, d.z);   // paler behind the eye: only the chrome ever sees it
  float mu = max(dot(d, uMoonDir), 0.0);
  vec3 halo = uMoonCol * (0.012 * pow(mu, 10.0) + 0.050 * pow(mu, 130.0) + 0.24 * pow(mu, 2200.0));
  vec2 p = d.xz / (y + 0.20) * 0.92 + vec2(uTime * 0.0100, uTime * 0.0045);
  vec2 w = vec2(vnoise(p * 1.1 + 1.7) + 0.5 * vnoise(p * 2.3 + 4.0), vnoise(p * 1.1 + 9.2) + 0.5 * vnoise(p * 2.3 + 7.7)) - 0.75;
  p += w * 0.80; vec2 to = uMoonDir.xz / (uMoonDir.y + 0.20) - d.xz / (y + 0.20); to *= 0.22 / (length(to) + 0.30);
  float n = fbm(p), n2 = fbm(p + to), cov = smoothstep(0.38, 0.64, n) * (1.0 - 0.60 * pow(mu, 260.0)), lit = clamp((n - n2) * 4.6 + 0.42, 0.0, 1.0);
  float near = pow(mu, 26.0);
  vec3 cloud = c * (0.22 + 0.55 * lit) + uMoonCol * (0.0045 + 0.050 * near) * lit * lit + halo * (0.25 + 1.5 * lit) * exp(-cov * 1.5);
  c = mix(c + halo * 0.72, cloud, cov * smoothstep(0.0, 0.20, y + 0.03));
  return vec4(c, exp(-cov * 3.4));
}`;
const SKYMAP_FRAG = /* glsl */`
varying vec2 vNdc;
${LIGHT}
${NOISE}
${HEAVEN}
void main(){ vec2 u = vNdc * 0.5 + 0.5; float az = (u.x - 0.5) * 2.0 * PI, y = clamp((u.y - 0.004) / 0.992, 0.0, 1.0); y *= y; float k = sqrt(max(0.0, 1.0 - y * y)); gl_FragColor = heaven(vec3(sin(az) * k, y, -cos(az) * k)); }`;
const CLOUD_FRAG = /* glsl */`
uniform mat3 uRay; varying vec2 vNdc;
${LIGHT}
${NOISE}
${HEAVEN}
void main(){ vec3 d = uRay * normalize(vec3((vNdc - uProj.zw) / uProj.xy, -1.0)); if (d.y < -0.03) { gl_FragColor = vec4(0.0); return; } d.y = max(d.y, 0.0); gl_FragColor = heaven(normalize(d)); }`;

// ---- small waves, made once and then only read: rg slope, b slope squared (so that far away, ripples too small to see still stretch the light), a height
const WAVES_FRAG = /* glsl */`
varying vec2 vNdc;
${NOISE}
vec2 grad(vec2 c){ float a = hash12(c + 17.3) * 6.2831853; return vec2(cos(a), sin(a)); }
float pn(vec2 p, float per){ vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(grad(mod(i, per)), f), b = dot(grad(mod(i + vec2(1, 0), per)), f - vec2(1, 0)), c = dot(grad(mod(i + vec2(0, 1), per)), f - vec2(0, 1)), d = dot(grad(mod(i + 1.0, per)), f - 1.0);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
float H(vec2 u){ float s = 0.0, a = 1.0, f = 6.0; for (int i = 0; i < 5; i++) { s += a * pn(u * f, f); a *= 0.46; f *= 2.0; } return s; }
void main(){ vec2 u = vNdc * 0.5 + 0.5; const float e = 1.0 / 512.0; vec2 g = vec2(H(u + vec2(e, 0)) - H(u - vec2(e, 0)), H(u + vec2(0, e)) - H(u - vec2(0, e))) / (2.0 * e) * 0.155; gl_FragColor = vec4(g, dot(g, g), H(u)); }`;

// ---- mist. First pass: how thick it is in every slice, and the light that reaches it. Second pass: added up from the eye outward
const MIST_FRAG = /* glsl */`
uniform mat3 uRay, uRayP; uniform vec3 uCamP; uniform vec4 uProjP, uBox[${BOXES}]; uniform vec2 uBoxR[${BOXES}];   // uBox: x, z, how high it stands, how present
uniform vec4 uRip[${RIPPLES}];
uniform int uRipN, uBoxN; uniform sampler2D uWas; uniform float uKeep, uSeed, uAir;
${LIGHT}
${NOISE}
float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(h13(i), h13(i + e.yxx), f.x), mix(h13(i + e.xyx), h13(i + e.yyx), f.x), f.y), mix(mix(h13(i + e.xxy), h13(i + e.yxy), f.x), mix(h13(i + e.xyy), h13(i + e.yyy), f.x), f.y), f.z); }
float atSlice(float k){ return ${MIST.near.toFixed(1)} * pow(${(MIST.far / MIST.near).toFixed(1)}, k / ${SLICES}.0); }
float open(vec3 p, vec3 l, float far){ // how much of a light gets past the cases
  float s = 1.0; if (uBoxN == 0 || dot(p.xz, p.xz) > 260.0) return s;
  for (int i = 0; i < ${BOXES}; i++) { if (i >= uBoxN) break; vec4 B = uBox[i]; vec2 r = uBoxR[i];
    vec3 q = p - vec3(B.x, B.z * 0.5, B.y), d = l; q.xz = vec2(q.x * r.x - q.z * r.y, q.x * r.y + q.z * r.x); d.xz = vec2(d.x * r.x - d.z * r.y, d.x * r.y + d.z * r.x);
    vec3 m = 1.0 / (d + vec3(equal(d, vec3(0.0))) * 1e-5), n = m * q, k = abs(m) * vec3(${(CASE.w / 2).toFixed(3)}, B.z * 0.5, ${(CASE.d / 2).toFixed(3)}), a = -n - k, b = -n + k;
    float tn = max(max(a.x, a.y), a.z), tf = min(min(b.x, b.y), b.z); if (tn < tf && tf > 0.0 && tn < far) s *= 1.0 - 0.92 * B.w; }
  return s;
}
void main(){
  vec2 cell = floor(gl_FragCoord.xy / uTile), uv = gl_FragCoord.xy / uTile - cell; float k = cell.x + cell.y * ${MIST.cols}.0;
  vec3 rd = uRay * normalize(vec3((uv * 2.0 - 1.0 - uProj.zw) / uProj.xy, -1.0));
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uSeed * 0.61803399);
  vec3 p = uCam + rd * atSlice(k + j), mid = uCam + rd * atSlice(k + 0.5);
  if (uCam.y + rd.y * atSlice(k) < -0.2) { gl_FragColor = vec4(0.0); return; }   // under the water: nobody looks there
  // how thick: a sheet lying on the water, low and torn here, tall toward the far shore, drifting with the air
  float y = max(p.y, 0.0), d = length(p.xz - uCam.xz), away = smoothstep(5.0, 44.0, d), h = mix(0.19, 1.15, away);
  float rho = 0.0, torn;
  if (y < h * 6.0) {
  vec3 q = vec3(p.x, 0.0, p.z) * mix(0.46, 0.15, away) + vec3(uAir * 0.055, 0.0, uAir * 0.020); q.y = y * mix(1.7, 0.42, away) - uAir * 0.030;
  q.xz += (vec2(n3(q * 0.9 + 3.1), n3(q * 0.9 + 17.7)) - 0.5) * 1.7;
  float n = n3(q) * 0.50 + n3(q * 2.1 + 5.3) * 0.29 + n3(q * 4.4 + 9.1 - vec3(0.0, uAir * 0.05, 0.0)) * 0.21;
  torn = smoothstep(0.38, 0.73, n + 0.08 * away); rho = exp(-y / (h * (0.35 + 1.0 * torn))) * (0.04 + 0.96 * torn) * mix(0.70, 0.034, away) * smoothstep(1.5, 6.0, d);
  for (int i = 0; i < ${BOXES}; i++) { if (i >= uBoxN) break; vec4 B = uBox[i]; vec2 v = p.xz - B.xy, r = uBoxR[i]; v = vec2(v.x * r.x - v.y * r.y, v.x * r.y + v.y * r.x);
    float g = length(max(abs(v) - vec2(${(CASE.w / 2).toFixed(3)}, ${(CASE.d / 2).toFixed(3)}), 0.0)); rho *= 1.0 - B.w * (0.80 * exp(-g * g * 14.0) - 0.55 * exp(-(g - 0.50) * (g - 0.50) * 14.0)); }   // it draws back from what stands in it
  for (int i = 0; i < ${RIPPLES}; i++) { if (i >= uRipN) break; vec4 R = uRip[i]; float x = length(p.xz - R.xy) - R.z * 0.85, e = min(1.0, R.w) * exp(-R.z * 0.45); rho *= max(0.0, 1.0 + e * (1.3 * exp(-x * x * 6.0) - 0.9 * smoothstep(0.1, -0.5, x))); }   // and every ring pushes it outward
  }
  bool thick = rho > 0.004; rho += 0.0016;
  // the light in it: the sky's own, the moon from behind, and whatever is moving along the band
  float mu = dot(rd, uMoonDir), ph = 0.10 + 0.62 * pow(max(mu, 0.0), 7.0) + 1.0 * pow(max(mu, 0.0), 60.0);
  vec3 L = uHorL * 0.62 + uZenL * 0.7 + uMoonCol * 0.13 * ph * (thick ? open(p, uMoonDir, 1e3) : 1.0);
  L += uBox[0].w * (vec3(0.80, 0.92, 1.0) * 0.028 + uHorL * 0.3) * exp(-dot(p.xz - vec2(0.0, 0.6), p.xz - vec2(0.0, 0.6)) * 0.035);
  for (int i = 0; i < ${LIGHTS}; i++) { vec4 G = uGlim[i]; if (G.w <= 0.0) continue; vec3 v = G.xyz - p; float r2 = dot(v, v), r = sqrt(r2); L += uGlimCol * G.w * 0.70 / (r2 + 0.26) * (thick && i < 3 ? open(p, v / r, r) : 1.0); }
  vec4 now = vec4(L * rho, rho);
  // the same place a moment ago, so that many thin samples become one smooth one
  vec3 o = (mid - uCamP) * uRayP; float t = length(o); vec2 u = (o.xy / max(-o.z, 1e-3) * uProjP.xy + uProjP.zw) * 0.5 + 0.5;
  float x = log(t / ${MIST.near.toFixed(1)}) * ${(SLICES / Math.log(MIST.far / MIST.near)).toFixed(4)} - 0.5, i = floor(x); vec2 hh = 0.5 / uTile;
  if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0 && o.z < 0.0) {
    u = clamp(u, hh, 1.0 - hh); float a = clamp(i, 0.0, ${SLICES - 1}.0), b = clamp(i + 1.0, 0.0, ${SLICES - 1}.0); vec2 S = vec2(${MIST.cols}.0, ${MIST.rows}.0);
    vec4 was = mix(textureLod(uWas, (vec2(mod(a, S.x), floor(a / S.x)) + u) / S, 0.0), textureLod(uWas, (vec2(mod(b, S.x), floor(b / S.x)) + u) / S, 0.0), clamp(x - i, 0.0, 1.0));
    now = mix(now, was, uKeep);
  }
  gl_FragColor = now;
}`;
const GATHER_FRAG = /* glsl */`
uniform sampler2D uHaze; uniform vec2 uTile;
float atSlice(float k){ return ${MIST.near.toFixed(1)} * pow(${(MIST.far / MIST.near).toFixed(1)}, k / ${SLICES}.0); }
void main(){
  vec2 cell = floor(gl_FragCoord.xy / uTile), in1 = gl_FragCoord.xy - cell * uTile; int k = int(cell.x + cell.y * ${MIST.cols}.0 + 0.5);
  vec3 S = vec3(0.0); float T = 1.0, a = atSlice(0.0);
  for (int i = 0; i < ${SLICES}; i++) { if (i > k) break; float b = atSlice(float(i + 1)); vec4 m = texelFetch(uHaze, ivec2(vec2(i % ${MIST.cols}, i / ${MIST.cols}) * uTile + in1), 0);
    float e = exp(-m.a * (b - a)); S += T * m.rgb / max(m.a, 1e-5) * (1.0 - e); T *= e; a = b; }
  gl_FragColor = vec4(S, T);
}`;

// ---- what you see where nothing stands: the sky with its moon, stars and far shore above the line, the water below it
const SHORE = /* glsl */`
float ridge(float az){ return 0.0058 + 0.034 * vnoise(vec2(az * 7.0 + 3.7, 1.5)) * vnoise(vec2(az * 2.1 + 9.1, 4.0)) + 0.0030 * vnoise(vec2(az * 46.0, 8.0)); }
float hills(float az){ return 0.0150 + 0.052 * vnoise(vec2(az * 3.1 + 21.7, 6.5)) * vnoise(vec2(az * 1.3 + 2.1, 9.0)); }`;
const WORLD_FRAG = /* glsl */`
uniform sampler2D uRefl, uReflZ, uShore, uClouds; uniform float uFar;
uniform vec4 uRip[${RIPPLES}];
uniform mat3 uRay;                      // which way the eye is turned: straight ahead on the menus, anywhere from the trophy room
uniform float uReflOn, uCalm, uStars; uniform int uRipN; uniform vec2 uDepth; uniform vec4 uHush; uniform float uHushK;
varying vec2 vNdc;
${LIGHT}
${NOISE}
${SHORE}
vec3 mistCol(vec3 d){ float m = max(dot(normalize(vec3(d.x, 0.02, d.z)), normalize(vec3(uMoonDir.x, 0.02, uMoonDir.z))), 0.0); return uHorL * 0.44 + uMoonCol * (0.004 + 0.050 * pow(m, 34.0)); }
vec3 above(vec3 d, vec2 uv){
  float az = atan(d.x, -d.z), y = max(d.y, 0.0), fw = fwidth(d.y) + 1e-5;
  vec4 cl = texture2D(uClouds, uv); vec3 c = cl.rgb;
  // the moon, half hidden
  vec3 mr = normalize(cross(uMoonDir, vec3(0, 1, 0))), mt = cross(mr, uMoonDir); vec2 m = vec2(dot(d, mr), dot(d, mt)) / 0.0112; float r = length(m);
  if (r < 4.0 && dot(d, uMoonDir) > 0.0) { float w = fw / 0.0112 + 0.05, sea = mix(0.40, 1.0, smoothstep(0.28, 0.66, vnoise(m * 1.6 + 3.3) * 0.55 + vnoise(m * 3.7 + 1.0) * 0.28 + vnoise(m * 9.0) * 0.17));
    c += uMoonCol * mix(cl.a, 1.0, 0.25) * (2.1 * vec3(1.12, 1.0, 0.86) * sea * smoothstep(1.0 + w, 1.0 - w, r) * (1.0 - 0.34 * r * r * step(r, 1.0)) + 0.14 * exp(-max(r - 1.0, 0.0) * 1.5)); }
  // a few stars where the cloud is thin
  vec2 g = vec2(az, y) * 78.0, id = floor(g), f = fract(g) - 0.5; float h = hash12(id);
  if (h > 0.90) { vec2 o = (vec2(hash12(id + 7.7), hash12(id + 3.1)) - 0.5) * 0.7; float s = max(0.018 + 0.020 * fract(h * 91.7), fw * 60.0), tw = 0.75 + 0.25 * sin(uTime * (0.7 + 2.0 * fract(h * 37.0)) + h * 900.0);
    c += mix(vec3(0.70, 0.82, 1.0), vec3(1.0, 0.86, 0.70), fract(h * 713.0)) * uStars * tw * exp(-dot(f - o, f - o) / (s * s)) * (0.05 + 0.75 * pow(fract(h * 53.1), 4.0)) * smoothstep(0.05, 0.24, y) * cl.a * cl.a; }
  // the far shore, soft as it would be through a lens that is focused on the row: pale hills, then the near bank
  if (y > 0.11) return c;
  vec3 mc = mistCol(d); float soft = fw + 0.0009;
  c = mix(c, mix(uHorL * 0.17, c, 0.30), smoothstep(hills(az) + soft * 1.6, hills(az) - soft * 1.6, d.y));
  c = mix(c, uHorL * 0.052 + uZenL * 0.2, smoothstep(ridge(az) + soft, ridge(az) - soft, d.y) * 0.95);
  // mist standing against it, higher in some places than in others, with the lights of the shore caught in it
  float n = vnoise(vec2(az * 9.0 + uTime * 0.010, 3.0 + uTime * 0.006)) * 0.6 + vnoise(vec2(az * 26.0 - uTime * 0.014, 7.0)) * 0.4, k = mix(420.0, 95.0, n * n);
  vec3 lamp = textureLod(uShore, vec2(az / ${(SHORE_RANGE * 2).toFixed(2)} + 0.5, 0.25), 0.0).rgb * uFar;
  c = mix(c, mc + lamp * 0.05 * exp(-y * 150.0), exp(-y * k) * 0.80);
  c += lamp * lamp * exp(-abs(d.y - 0.0045) * 300.0) * 0.075;
  return c;
}
float glint(vec3 l, vec3 v, vec2 g, float s2){ vec3 h = normalize(l + v); vec2 s = -h.xz / max(h.y, 0.05) - g; float c = max(dot(h, v), 0.0); return exp(-dot(s, s) / (2.0 * s2)) / (2.0 * PI * s2) * (0.02 + 0.98 * pow(1.0 - c, 5.0)) / (4.0 * max(v.y, 0.07)); }
void main(){
  vec3 rd = uRay * normalize(vec3((vNdc - uProj.zw) / uProj.xy, -1.0)), col; vec2 uv = vNdc * 0.5 + 0.5;
  float t = uCam.y / max(-rd.y, 1e-4); vec2 p = uCam.xz + rd.xz * t, dx = dFdx(p), dy = dFdy(p);
  if (rd.y > 0.0) { col = above(rd, uv); t = 1e3; }
  else {
    // still water: a long swell, two sizes of ripple between patches of glass, and rings from everything that touches it
    float air = uTime * mix(1.0, 0.35, uCalm), near = 1.0 / (1.0 + t * t * 0.0030);
    mat2 R1 = mat2(0.94, 0.34, -0.34, 0.94), R2 = mat2(0.80, -0.60, 0.60, 0.80);
    vec2 s0 = vec2(0.030, 0.052), s1 = vec2(0.105, 0.175), s2 = vec2(0.36, 0.52);   // crests lie across the view, as they do when the air comes toward you
    vec4 w0 = textureGrad(uWaves, p * s0 + vec2(0.004, 0.0060) * air, dx * s0, dy * s0), w1 = textureGrad(uWaves, R1 * (p * s1) + vec2(-0.005, 0.0105) * air, R1 * (dx * s1), R1 * (dy * s1)), w2 = textureGrad(uWaves, R2 * (p * s2) + vec2(0.012, 0.022) * air, R2 * (dx * s2), R2 * (dy * s2));
    float breeze = 0.22 + 0.78 * smoothstep(0.30, 0.78, vnoise(p * vec2(0.13, 0.24) + air * 0.016)), a1 = 0.016 * breeze, a2 = 0.015 * breeze;
    vec2 g = w0.rg * 0.011 + (w1.rg * R1) * a1 + (w2.rg * R2) * a2;
    float var = max(w0.b - dot(w0.rg, w0.rg), 0.0) * 0.00012 + max(w1.b - dot(w1.rg, w1.rg), 0.0) * a1 * a1 + max(w2.b - dot(w2.rg, w2.rg), 0.0) * a2 * a2;
    float ring = 0.0;
    for (int i = 0; i < ${RIPPLES}; i++) {
      if (i >= uRipN) break;
      vec4 R = uRip[i]; vec2 v = p - R.xy; float d = length(v) + 1e-3, x = d - R.z * 0.85, w = 0.16 + 0.2 * R.z;
      float k = 21.0 / (1.0 + R.z * 0.42), env = R.w * exp(-x * x / (w * w)) * exp(-R.z * 0.62) / (1.0 + d * 0.35);
      g += v / d * cos(x * k) * env * 0.15; ring += env * max(0.0, sin(x * k + 0.6));
    }
    g *= mix(1.0, 0.8, uCalm);
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = -rd, r = reflect(rd, n); r.y = abs(r.y) + 0.002;
    float F = 0.022 + 0.978 * pow(1.0 - clamp(dot(v, n), 0.03, 1.0), 4.6);
    // the sky in it
    float az = atan(r.x, -r.z); vec3 sky = textureLod(uSkyMap, skyUV(r), clamp(1.0 + 60.0 * sqrt(var), 1.0, 4.0)).rgb;
    float bank = 0.030 + 0.6 * sqrt(var); sky = mix(sky, uHorL * 0.07, smoothstep(bank, bank * 0.25, r.y) * 0.72);
    vec3 lamp = textureLod(uShore, vec2(az / ${(SHORE_RANGE * 2).toFixed(2)} + 0.5, 0.75), 0.0).rgb * uFar;
    sky += lamp * exp(-r.y * 13.0) * (0.10 + 0.55 * smoothstep(0.25, 0.8, vnoise(vec2(az * 46.0, p.y * 1.2 + air * 0.25)) * 0.6 + 0.4 * w1.a + 0.2));
    col = uZenL * 0.10 * (1.0 - F) + sky * F;
    // the moon's road, and the same from every light that moves
    col += uMoonCol * 0.0030 * glint(uMoonDir, v, g, 0.00030 + var * 1.2);
    for (int i = 0; i < ${LIGHTS}; i++) { vec4 G = uGlim[i]; if (G.w <= 0.0) continue; vec3 l = G.xyz - vec3(p.x, 0.0, p.y); float d2 = dot(l, l); col += uGlimCol * G.w * 0.0085 * glint(l / sqrt(d2), v, g, 0.0016 + var) / (0.3 + d2 * 0.09); }
    // what stands on the water. How far a ripple moves its image depends on how high up the object that part of the image is
    if (uReflOn > 0.0) {
      vec3 e = vec3(r.x, -r.y, r.z) * uRay; vec3 e0 = vec3(rd.x, rd.y, rd.z) * uRay; vec2 off = ((e.xy / max(-e.z, 0.05)) - (e0.xy / max(-e0.z, 0.05))) * uProj.xy * 0.5;
      off *= vec2(0.75, 1.0); float len = length(vec3((vNdc - uProj.zw) / uProj.xy, 1.0));
      float za = texture2D(uReflZ, uv).r, zb = texture2D(uReflZ, clamp(uv + off * 0.45, 0.001, 0.999)).r, z = min(za, zb), D = z >= 1.0 ? 60.0 : uDepth.y / (z * 2.0 - 1.0 + uDepth.x) * len, z2 = max(za, zb), D2 = z2 >= 1.0 ? 60.0 : uDepth.y / (z2 * 2.0 - 1.0 + uDepth.x) * len;
      float s = clamp(1.0 - t * 0.5 * (1.0 / max(D, t) + 1.0 / max(D2, t)), 0.0, 1.0), up = uCam.y * max(D / t - 1.0, 0.0), blur = (0.0026 + 0.034 * sqrt(var + 0.00006)) * s;
      vec2 o = off * s; float lod = clamp(log2(blur / uPx.y * 0.32), 0.0, 3.5); vec2 q = vec2(blur * 0.45, blur);
      vec4 m = textureLod(uRefl, uv + o, lod) * 0.30 + textureLod(uRefl, uv + o + q * vec2(0.3, 1.0), lod) * 0.20 + textureLod(uRefl, uv + o - q * vec2(0.3, 1.0), lod) * 0.20 + textureLod(uRefl, uv + o * 1.2 + q * vec2(-0.6, 2.1), lod) * 0.15 + textureLod(uRefl, uv + o * 0.8 - q * vec2(-0.6, 2.1), lod) * 0.15;
      float k = (0.20 + 0.80 * F) * (z < 1.0 && D < 17.0 ? mix(1.0, 0.10, smoothstep(0.05, 1.35, up)) : 1.0) * uReflOn;
      col = col * (1.0 - m.a * (0.35 + 0.65 * k)) + unsqueeze(m.rgb / max(m.a, 1e-3)) * m.a * k;
    }
    col += (uMoonCol * 0.020 + uHorL * 0.5 + uGlimCol * 0.02) * ring * (0.12 + F);
    if (uHushK > 0.0) { vec2 h = (vNdc - uHush.xy) / uHush.zw; h *= h; col *= 1.0 - uHushK * exp(-dot(h, h)); }   // the water is quieter behind the name, so that it can be read
    col = mix(col, mistCol(rd), exp(rd.y * 230.0) * 0.80);   // the same mist, on this side of the horizon
  }
  vec4 f = mistAt(uv, t); col = col * f.a + f.rgb;
  gl_FragColor = put(col, 1.0);
}`;
// the shore's lights, out of focus: small soft discs
const LAMP_VERT = /* glsl */`
attribute vec4 aLamp; uniform float uScale, uFar, uTime; varying vec3 vC;   // colour and size; where it is, is a direction
uniform vec3 uCam;
void main(){ vC = aLamp.rgb * uFar * (0.86 + 0.14 * sin(uTime * (0.4 + fract(position.x * 91.0)) + position.x * 700.0)); gl_Position = projectionMatrix * viewMatrix * vec4(vec3(uCam.x, 0.0, uCam.z) + position * 80.0 + vec3(0.0, uCam.y, 0.0), 1.0); gl_Position.z = gl_Position.w * 0.99999; gl_PointSize = max(3.0, aLamp.w * 0.0036 * uScale); }`;
const LAMP_FRAG = /* glsl */`
varying vec3 vC;
${LIGHT}
void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r) + 0.05; float a = smoothstep(1.0, 0.72 - w, r) * (0.80 + 0.20 * smoothstep(0.35, 0.80, r)); if (a < 0.004) discard; gl_FragColor = put(vC * vC * 3.2, a * 0.95); }`;

// everything solid is drawn twice: once as it is, once mirrored into the water. uSide is -1 in the mirror
const OBJ_VERT = /* glsl */`
attribute vec2 run;
varying vec3 vW, vN; varying vec2 vUv, vRun;
void main(){ vUv = uv; vRun = run; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const OBJ_HEAD = /* glsl */`
uniform float uSide;
varying vec3 vW, vN; varying vec2 vUv, vRun;
${LIGHT}
${NOISE}
void frame(out vec3 W, out vec3 N, out vec3 V){
  W = vW; W.y *= uSide; N = normalize(vN); N.y *= uSide;
  vec3 c = cameraPosition; c.y *= uSide; V = normalize(c - W);
}
vec3 haze(vec3 col, vec3 W){ if (uSide < 0.0) return col; vec4 f = mistAt(gl_FragCoord.xy * uPx, length(W - uCam)); return col * f.a + f.rgb; }
/** What a mirror sees in a direction: the real sky, a clean line of mist at the horizon with the shore on it, and the water below, with the moon's road. */
vec3 around(vec3 R, float rough){
  float y = R.y, ay = abs(y), w = fwidth(y) * 0.75 + 0.003 + rough * 0.014; vec2 h = normalize(R.xz + 1e-4);
  vec4 s = textureLod(uSkyMap, skyUV(R), 1.4 + rough + 2.6 * exp(-ay * 9.0)); vec3 c = s.rgb * 1.6;
  float ang = sqrt(max(0.0, 2.0 - 2.0 * dot(R, uMoonDir))), ms = 0.026 + rough * 0.030; c += uMoonCol * s.a * 2.6 * smoothstep(ms * 1.35, ms * 0.65, ang) / (1.0 + rough * 1.6);
  // moonlit cloud high behind the eye, a paler sky toward the line
  float high = smoothstep(0.16, 0.50, y) * smoothstep(1.02, 0.62, y) * smoothstep(-0.55, 0.55, R.z + 0.25 * R.x); c += (uMoonCol * 0.115 + uHorL * 1.1) * high * (0.70 + 0.6 * s.a);
  c += (uHorL * 3.0 + uMoonCol * 0.05) * exp(-ay * 10.0) + (uHorL * 4.0 + uMoonCol * 0.10) * exp(-ay * 34.0);
  float land = 0.020 + 0.040 * vnoise(h * 1.7 + 7.0) * vnoise(h * 3.1 + 2.0);
  float F = 0.05 + 0.95 * pow(1.0 - ay, 5.5), road = pow(max(dot(h, normalize(uMoonDir.xz)), 0.0), 300.0 / (1.0 + rough * 3.0));
  vec3 low = c * F * 0.55 + uZenL * 0.10 + uHorL * 0.25 * ay * ay + uMoonCol * 0.32 * road * exp(-ay * 5.0) * smoothstep(0.02, 0.10, ay);
  c = mix(c, uHorL * 0.09, smoothstep(land + w, land - w, y));
  c = mix(c, low, smoothstep(w, -w, y + 0.004)); return mix(vec3(dot(c, vec3(0.24, 0.62, 0.14))), c, 0.62) * vec3(1.02, 1.0, 0.985);   // silver keeps less colour than what it reflects
}
/** The moving lights as a polished surface shows them: a tight core and a wide soft skirt. */
vec3 gleam(vec3 W, vec3 R, float tight){ vec3 c = vec3(0.0); for (int i = 0; i < ${LIGHTS}; i++) { vec4 G = uGlim[i]; if (G.w <= 0.0) continue; vec3 l = G.xyz - W; float d2 = dot(l, l), a = max(dot(R, l / sqrt(d2 + 1e-4)), 0.0); c += uGlimCol * G.w * (pow(a, tight) + 0.10 * pow(a, tight * 0.12)) / (0.35 + d2); } return c; }`;
const BAND_FRAG = /* glsl */`
uniform float uAlpha, uRunner, uEmit, uRed, uFlat;
${OBJ_HEAD}
float comet(float x){ return (pow(x, 11.0) + 0.16 * pow(x, 3.0)) * smoothstep(1.0, 0.972, x); }
void main(){
  vec3 W, N, V; frame(W, N, V);
  if (dot(N, V) < 0.0) N = -N;
  // polished, but made by hand and touched since: long shallow waves in the metal, hair-fine scratches along it, a few dull patches
  float ac = abs(vUv.y - 0.5), al = vUv.x * 2.0 * PI; vec2 q = vec2(cos(al), sin(al));   // the same on both sides and at both ends, so the twist leaves no seam
  vec4 wave = textureLod(uWaves, q * 0.11 + ac * vec2(0.17, 0.12), 5.5), dull = texture2D(uWaves, q * 0.55 + ac * vec2(0.9, 0.6));
  float hair = vnoise(vec2(ac * 420.0, q.x * 7.0 + q.y * 3.0)) - 0.5;
  N = normalize(N + 0.030 * vec3(wave.r, wave.g, wave.a) + hair * 0.0010 * vec3(0.4, 1.0, 0.2));
  vec3 R = reflect(-V, N); float ndv = clamp(dot(N, V), 0.0, 1.0), F = 0.62 + 0.38 * pow(1.0 - ndv, 5.0), rough = 0.10 + 1.1 * smoothstep(0.05, 0.50, dull.a) + 0.4 * abs(hair);
  vec3 col = around(R, rough) * 2.0 * F * vec3(0.965, 0.985, 1.0);
  float s = max(dot(R, uMoonDir), 0.0); col += uMoonCol * (0.050 * pow(s, 22.0) + 0.16 * pow(s, 170.0)) * (0.75 + 0.5 * (hair + 0.5));
  col *= mix(0.72, 1.45, smoothstep(0.03, 0.26, dot(col, vec3(0.3, 0.6, 0.1))));   // polish: the pale parts paler, the dark parts darker
  col *= 1.0 - 0.66 * uFlat;                                          // lying down it would mirror only the pale line of the horizon, and look white
  col += gleam(W, R, 90.0) * 0.75 * F;
  // the light that never stops going round its one edge: a thin line let into the rim, and what it throws on the metal beside it
  float x = fract(vRun.x - uRunner), tail = comet(x) + 0.55 * comet(fract(x + 0.5)), line = smoothstep(0.50, 0.94, vRun.y), by = exp(-max(0.5 - ac, 0.0) * 21.0) * (1.0 - line);
  col = mix(col, col * vec3(1.7, 0.34, 0.28) + vec3(0.010, 0.0, 0.0), uRed);
  col += uGlimCol * (line * (0.075 + 6.0 * tail) + by * (0.006 + 0.60 * tail)) * uEmit;
  gl_FragColor = put(haze(col, W), uAlpha);
}`;
const CASE_FRAG = /* glsl */`
uniform sampler2D uArt;
uniform float uLit, uArtOn, uFar, uAlpha;
${OBJ_HEAD}
void main(){
  vec3 W, N, V; frame(W, N, V);
  if (W.y < (uSide < 0.0 ? -0.03 : 0.0)) discard;                     // the part under water is out of sight; its image goes a little further, so no sky shows between the two
  vec3 R = reflect(-V, N);
  float ndv = clamp(dot(N, V), 0.0, 1.0), F = 0.040 + 0.96 * pow(1.0 - ndv, 5.0);
  vec3 art = uArtOn > 0.5 ? texture2D(uArt, vUv, uFar * 2.0).rgb : vec3(0.0052, 0.0058, 0.0070);   // farther back is a little out of focus
  // one soft key, high on the left and in front, that falls off down the case; the night fills the rest
  vec3 K = vec3(-2.6, 4.6, 6.4) - W; float d2 = dot(K, K), key = max(dot(N, K / sqrt(d2)), 0.0) * 70.0 / d2;
  float fall = mix(0.52, 1.05, smoothstep(-0.15, 1.75, W.y));
  vec3 lit = (vec3(0.10) + uHorL * 1.7 + vec3(0.97, 0.985, 1.0) * 0.98 * key) * fall + uMoonCol * 0.55 * max(dot(N, uMoonDir), 0.0);
  vec3 Rv = vec3(R.x, R.y, -abs(R.z)), shine = vec3(0.0);
  for (int i = 0; i < ${LIGHTS}; i++) { vec4 G = uGlim[i]; vec3 l = G.xyz - W; float r2 = dot(l, l) + 1e-4; l /= sqrt(r2); float a = max(dot(Rv, l), 0.0); a *= a; a *= a; a *= a; a *= a;   // the band's light as it goes by
    lit += uGlimCol * G.w * 1.5 * max(dot(N, l) * 0.75 + 0.25, 0.0) / (1.0 + r2 * 0.30); shine += uGlimCol * G.w * (a * a + 0.10 * a) / (0.35 + r2); }
  vec3 col = art * lit;
  // clear plastic sleeve: the night in it, a tall soft window that slides over as the case turns, the band's light, and a thin bright rim
  float wx = R.x * 0.9 + R.y * 0.22, win = smoothstep(0.27, 0.44, -wx) * (1.0 - smoothstep(0.47, 0.70, -wx)) * smoothstep(-0.40, 0.25, R.y) * step(0.0, R.z);
  col += vec3(0.80, 0.88, 1.0) * win * (0.012 + 0.10 * F);
  vec4 sk = textureLod(uSkyMap, skyUV(R), 3.0); col += (sk.rgb * 3.0 + (uMoonCol * 0.20 + uHorL * 2.0) * smoothstep(0.16, 0.50, R.y) * smoothstep(1.02, 0.62, R.y) * smoothstep(-0.3, 0.6, R.z)) * F * mix(0.40, 1.0, smoothstep(-0.22, 0.26, R.y));
  float s = max(dot(R, uMoonDir), 0.0); col += uMoonCol * (0.30 * pow(s, 20.0) + 1.4 * pow(s, 200.0)) * (F + 0.10);
  col += shine * (F + 0.03) * 1.5;
  col *= mix(0.17, 1.0, min(uLit, 1.0)) * max(1.0, uLit);
  col = mix(col, uHorL * 0.16, uFar * 0.55);
  col += (uMoonCol * 0.010 + uGlimCol * 0.012) * smoothstep(0.030, 0.0, W.y) * uLit;             // a thin bright line where it meets the water
  gl_FragColor = put(haze(col, W), uAlpha);
}`;
// where a case meets the water it takes the sky's light away from it
const SHADE_FRAG = /* glsl */`
uniform float uRise;
${OBJ_HEAD}
void main(){ vec2 q = max(abs(vUv) - vec2(${(CASE.w / 2 - 0.02).toFixed(3)}, ${(CASE.d / 2 - 0.02).toFixed(3)}), 0.0); float g = length(q), a = (0.62 * exp(-g * 9.0) + 0.30 * exp(-g * 2.6)) * smoothstep(0.62, 0.30, g) * uRise;
  a *= mistAt(gl_FragCoord.xy * uPx, length(vW - uCam)).a; if (a < 0.003) discard; gl_FragColor = put(uZenL * 0.06, a); }`;
const MARK_FRAG = /* glsl */`
uniform float uReveal, uAlpha, uThin;
${OBJ_HEAD}
void main(){
  vec3 W, N, V; frame(W, N, V);
  float x = uReveal * 1.35 - 0.12, on = smoothstep(x + 0.02, x - 0.06, vUv.x), lead = exp(-pow((vUv.x - x + 0.03) / 0.040, 2.0)) * step(uReveal, 0.999);
  if (on * uAlpha < 0.004) discard;
  vec4 wave = textureLod(uWaves, W.xy * 0.33, 3.0); N = normalize(N + 0.016 * vec3(wave.r, wave.g, 0.0));
  vec3 R = reflect(-V, N); float ndv = clamp(dot(N, V), 0.0, 1.0), F = 0.64 + 0.36 * pow(1.0 - ndv, 5.0);
  vec3 col = around(R, 0.25) * 3.6 * F * vec3(0.98, 1.0, 1.02) + gleam(W, R, 46.0) * 2.2 * F;
  // a tall strip light behind the eye, the way a photographer would light it: one clean bright line along every letter, and a soft one opposite
  float strip = smoothstep(0.20, 0.27, R.y) * smoothstep(0.62, 0.50, R.y) * smoothstep(-0.25, 0.25, R.z), side = smoothstep(0.42, 0.56, -R.x) * smoothstep(0.92, 0.74, -R.x) * smoothstep(-0.35, 0.10, R.z);
  col += (vec3(0.92, 0.97, 1.05) * 1.25 + uLitL * 0.15) * max(strip, side * 0.75) * uThin + uLitL * lead * 3.0;
  if (uSide < 0.0) col *= 0.42;                                        // its image must not compete with it
  gl_FragColor = put(haze(col, W), on * uAlpha);
}`;
const FX_VERT = /* glsl */`
attribute vec4 aCol; attribute vec3 aFx;   // aFx: size in world units, turn, kind
uniform float uScale;
varying vec4 vCol; varying vec2 vFx; varying vec3 vW;
void main(){ vCol = aCol; vFx = aFx.yz; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; gl_PointSize = max(1.5, aFx.x * uScale / -mv.z); }`;
const FX_FRAG = /* glsl */`
uniform float uSide; varying vec4 vCol; varying vec2 vFx; varying vec3 vW;
${LIGHT}
void main(){
  vec2 p = gl_PointCoord - 0.5; float c = cos(vFx.x), s = sin(vFx.x); p = mat2(c, -s, s, c) * p;
  float a, hot = 0.75;
  if (vFx.y < 0.5) { float r = length(p) * 2.0; a = exp(-r * r * 5.0) - 0.007; hot = 1.4 + 6.0 * smoothstep(0.35, 0.0, r); }                       // spark
  else if (vFx.y < 1.5) { p *= 2.0; float w = 0.42 * sqrt(max(0.0, 1.0 - p.x * p.x)) * (1.0 - 0.35 * p.x); a = smoothstep(0.05, -0.05, abs(p.y) - w) * (1.0 - 0.35 * smoothstep(0.05, 0.0, abs(p.y))); }  // leaf
  else { vec2 q = abs(p) - vec2(0.18, 0.36); a = smoothstep(0.05, -0.05, max(q.x, q.y)); }             // paper
  if (uSide > 0.0) a *= mistAt(gl_FragCoord.xy * uPx, length(vW - uCam)).a;
  if (a <= 0.003) discard;
  gl_FragColor = put(pow(vCol.rgb, vec3(2.2)) * hot, vCol.a * a);
}`;

// ---- the last steps: glow, then the picture
const DOWN_FRAG = /* glsl */`
uniform sampler2D uSrc; uniform vec2 uStep; uniform float uFirst; varying vec2 vNdc;
vec3 get(vec2 u){ vec3 c = texture2D(uSrc, u).rgb; if (uFirst > 0.5) c = c / max(1.0 - max(c.r, max(c.g, c.b)), 0.02); return c; }
void main(){ vec2 u = vNdc * 0.5 + 0.5; vec3 a = get(u + uStep * vec2(-1, -1)), b = get(u + uStep * vec2(1, -1)), c = get(u + uStep * vec2(-1, 1)), d = get(u + uStep * vec2(1, 1));
  if (uFirst > 0.5) { vec4 w = 1.0 / (1.0 + vec4(max(a.r, a.g), max(b.r, b.g), max(c.r, c.g), max(d.r, d.g))); gl_FragColor = vec4((a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.0)), 1.0); }   // one hot pixel must not flicker
  else gl_FragColor = vec4((a + b + c + d) * 0.125 + get(u) * 0.5, 1.0); }`;
const UP_FRAG = /* glsl */`
uniform sampler2D uSrc, uAdd; uniform vec2 uStep; uniform float uMix; varying vec2 vNdc;
void main(){ vec2 u = vNdc * 0.5 + 0.5, s = uStep; vec3 c = texture2D(uSrc, u).rgb * 4.0;
  c += (texture2D(uSrc, u + vec2(s.x, 0)).rgb + texture2D(uSrc, u - vec2(s.x, 0)).rgb + texture2D(uSrc, u + vec2(0, s.y)).rgb + texture2D(uSrc, u - vec2(0, s.y)).rgb) * 2.0;
  c += texture2D(uSrc, u + s).rgb + texture2D(uSrc, u - s).rgb + texture2D(uSrc, u + vec2(s.x, -s.y)).rgb + texture2D(uSrc, u + vec2(-s.x, s.y)).rgb;
  gl_FragColor = vec4(mix(texture2D(uAdd, u).rgb, c / 16.0, uMix), 1.0); }`;
const LAST_FRAG = /* glsl */`
uniform sampler2D uHdr, uGlowTex; uniform float uBright, uVeil, uTime, uCalm; varying vec2 vNdc;
${NOISE}
${FILM}
void main(){
  vec3 c = texelFetch(uHdr, ivec2(gl_FragCoord.xy), 0).rgb; c /= max(1.0 - max(c.r, max(c.g, c.b)), 0.02);
  vec3 b = texture2D(uGlowTex, vNdc * 0.5 + 0.5).rgb; c = mix(c, b, 0.085) + b * 0.035;
  float r = length(vNdc * vec2(0.88, 0.95)); c *= mix(1.0, 0.40, smoothstep(0.45, 1.62, r));   // the lens is darker toward its corners
  c = film(c * uBright * (1.0 - uVeil)); c = max(mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.10), 0.0);
  vec2 g = gl_FragCoord.xy + floor(uTime * 24.0) * (1.0 - uCalm) * vec2(37.0, 71.0); float n = hash12(g) + hash12(g + 91.7) - 1.0;
  float l = dot(c, vec3(0.3, 0.59, 0.11)); gl_FragColor = vec4(c + n * mix(0.0060, 0.0115, smoothstep(0.0, 0.25, l) * smoothstep(1.0, 0.5, l)), 1.0);   // grain, which also keeps the gradients from banding
}`;

// ------------------------------------------------------------------ the wordmark: round bars of metal, all of one weight
/** Writes LIMITLESS as centre lines. y points down, the letters are h tall. Returns { lines: [[x, y, tx, ty], …], width }. */
function wordmark(h, gap = 0.62) {
  const lines = []; let L = null, o = 0; const r = h * 0.24;
  const put = (x, y, tx, ty) => L.push([o + x, y, tx, ty]), move = (x, y) => { lines.push((L = [])); L.at = [x, y]; };
  const line = (x, y) => { const [a, b] = L.at, d = Math.hypot(x - a, y - b); if (d > 1e-6) { const tx = (x - a) / d, ty = (y - b) / d; put(a, b, tx, ty); put(x, y, tx, ty); } L.at = [x, y]; };
  const arc = (cx, cy, q, a0, a1) => { const n = 14, s = Math.sign(a1 - a0); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; put(cx + q * Math.cos(a), cy + q * Math.sin(a), -Math.sin(a) * s, Math.cos(a) * s); } L.at = [cx + q * Math.cos(a1), cy + q * Math.sin(a1)]; };
  const P = Math.PI, glyph = {
    L: () => { const w = h * 0.46; move(0, 0); line(0, h - r); arc(r, h - r, r, P, P / 2); line(w, h); return w; },
    I: () => { move(0, 0); line(0, h); return 0; },
    M: () => { const a = h * 0.21; move(0, h); line(0, a); arc(a, a, a, P, 2 * P); line(2 * a, h); move(2 * a, a + 0.001); arc(3 * a, a, a, P, 2 * P); line(4 * a, h); return 4 * a; },
    T: () => { const w = h * 0.56; move(0, 0); line(w, 0); move(w / 2, 0); line(w / 2, h); return w; },
    E: () => { const w = h * 0.48; move(w, 0); line(r, 0); arc(r, r, r, -P / 2, -P); line(0, h - r); arc(r, h - r, r, P, P / 2); line(w, h); move(0, h / 2); line(w * 0.86, h / 2); return w; },
    S: () => { const w = h * 0.54, q = h * 0.25; move(w, 0); line(q, 0); arc(q, q, q, -P / 2, -1.5 * P); line(w - q, h / 2); arc(w - q, h - q, q, -P / 2, P / 2); line(0, h); return w; }, // two half turns that flow into each other
  };
  for (const c of 'LIMITLESS') o += glyph[c]() + h * gap;
  return { lines, width: o - h * gap };
}
function markGeometry(h, bar) {
  const { lines, width } = wordmark(h), SEG = 18, CAP = 5, P = [], N = [], T = [], I = [];
  for (const L of lines) {
    const rings = [], cap = (p, s) => { for (let k = 1; k <= CAP; k++) { const a = (k / CAP) * (Math.PI / 2); rings.push([p[0] + p[2] * s * bar * Math.sin(a), p[1] + p[3] * s * bar * Math.sin(a), p[2], p[3], bar * Math.cos(a), s * Math.sin(a)]); } };
    const from = rings.length; cap(L[0], -1); rings.splice(from, CAP, ...rings.slice(from).reverse()); for (const p of L) rings.push([...p, bar, 0]); cap(L[L.length - 1], 1);
    const base = P.length / 3;
    for (const [x, y, tx, ty, q, lean] of rings) for (let j = 0; j <= SEG; j++) {
      const a = (j / SEG) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.sqrt(1 - lean * lean), nx = -ty * c * k + tx * lean, ny = tx * c * k + ty * lean;
      P.push(x - ty * c * q - width / 2, h - (y + tx * c * q), s * q * 0.85); N.push(nx, -ny, s * k); T.push(x / width, 1 - y / h);
    }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < SEG; j++) { const p = base + i * (SEG + 1) + j, n = p + SEG + 1; I.push(p, n, p + 1, n, n + 1, p + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('run', new THREE.BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I);
  return g;
}


function caseGeometry() {
  const { w, h, d } = CASE, shell = new RoundedBoxGeometry(w, h, d, 3, 0.03);
  const inset = 0.022, front = new THREE.PlaneGeometry(w - inset * 2, h - inset * 2), spine = new THREE.PlaneGeometry(d - 0.03, h - inset * 2);
  front.translate(0, 0, d / 2 + 0.0015); spine.rotateY(-Math.PI / 2); spine.translate(-w / 2 - 0.0015, 0, 0);
  const uv = (g, a, b) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, a + (b - a) * u.getX(i)); };
  uv(front, 0, 600 / 668); uv(spine, 604 / 668, 1);
  const art = new THREE.BufferGeometry(); // front and spine in one mesh
  for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2]]) art.setAttribute(name, new THREE.Float32BufferAttribute([...front.attributes[name].array, ...spine.attributes[name].array], n));
  art.setIndex([...front.index.array, ...[...spine.index.array].map((i) => i + 4)]);
  for (const g of [shell, art]) { g.translate(0, h / 2, 0); g.setAttribute('run', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
  return { shell, art };
}

// ------------------------------------------------------------------ where things rest on each screen
// cam: position, horizon: how far above the middle of the screen the waterline sits (-1..1), band: place, size and how far it has unrolled
// moon: how much of the moon there is. With the lights off it is gone
const VIEWS = {
  off: { cam: [0, 1.25, 8.05], horizon: 0.0, band: [0, 2.3, -12], size: 1.7, glow: 0, emit: 0, bright: 0.34, moon: 0.8, cases: 0 },
  boot: { cam: [0, 1.25, 8.05], horizon: 0.0, band: [0, 2.35, -12], size: 1.75, glow: 1, emit: 1, bright: 1, moon: 1, cases: 0 },
  home: { cam: [0, 1.25, 8.05], horizon: 0.17, band: [3.3, 3.62, -11], size: 1.14, glow: 0.85, emit: 0.9, bright: 1, moon: 1, cases: 1 },
  page: { cam: [0, 1.7, 8.05], horizon: -0.12, band: [2.55, 2.05, -5.2], size: 1.6, glow: 0.95, emit: 1, bright: 0.92, moon: 0.85, cases: 0, words: 1 },
  type: { cam: [0, 1.7, 8.05], horizon: -0.12, band: [4.75, 2.05, -5.2], size: 1.6, glow: 0.5, emit: 0.6, bright: 0.8, moon: 0.8, cases: 0, words: 1 },
  lamp: { cam: [0, 1.25, 8.05], horizon: -0.18, band: [0, 2.25, -8], size: 1.35, glow: 1.5, emit: 2.1, bright: 0.62, moon: 0.05, cases: 0 },
  open: { cam: [0, 1.7, 8.05], horizon: 0.17, band: [0.9, 0.055, -21], size: 7.2, glow: 0.25, emit: 1.5, bright: 0.95, moon: 1, cases: 0 },
  room: { cam: [0, 1.7, 8.05], horizon: 0, band: [0, 3.5, -17], size: 1.28, glow: 0.3, emit: 1.1, bright: 1, moon: 1, cases: 0 }, // as seen from the trophy room
  dive: { cam: [0, 0.9, 6.4], horizon: 0.02, band: [3.3, 3.62, -13], size: 1.14, glow: 0.25, emit: 0.3, bright: 0.55, moon: 0.8, cases: 1 },
};

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.maxRatio = Math.min(devicePixelRatio || 1, 1.5); this.ratio = this.maxRatio;
    this.renderer.setPixelRatio(this.ratio); this.renderer.autoClear = false;
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    this.scene = new THREE.Scene();
    this.time = 0; this.view = 'off'; this.sel = 0; this.items = []; this.shown = []; this.ripT = 0; this.bootT = -1; this.diveT = -1; this.pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const V = VIEWS.off;
    this.now = { cam: new THREE.Vector3(...V.cam), horizon: V.horizon, band: new THREE.Vector3(...V.band), size: V.size, glow: 0, emit: 0, bright: 0, cases: 0, open: 0, veil: 0, red: 0, runner: 0, mark: 0, markA: 0, dim: 0, moon: V.moon };
    this.spinQ = new THREE.Quaternion(); this.turn = 0.5; this.turnRate = 0.09;
    const v = (x) => ({ value: x }), many = (n, f) => Array.from({ length: n }, f), four = () => new THREE.Vector4(0, 0, 0, 0);
    const U = (this.U = {
      uZen: v(new THREE.Color()), uHor: v(new THREE.Color()), uLight: v(new THREE.Color()), uBandDir: v(new THREE.Vector3(0, 0, -1)), uGlow: v(0), // the theme in screen colours, for the trophy room
      uZenL: v(new THREE.Color()), uHorL: v(new THREE.Color()), uLitL: v(new THREE.Color()), uMoonDir: v(new THREE.Vector3(-0.2, 0.19, -0.96).normalize()), uMoonCol: v(new THREE.Color()), uGlim: v(many(LIGHTS, four)), uGlimCol: v(new THREE.Color()),
      uTime: v(0), uBright: v(0), uVeil: v(0), uSide: v(1), uDirect: v(0), uCam: v(new THREE.Vector3()), uProj: v(four()), uPx: v(new THREE.Vector2()), uScale: v(1), uDepth: v(new THREE.Vector2()),
      uRip: v(many(RIPPLES, four)), uRipN: v(0), uHush: v(four()), uHushK: v(0), uRefl: v(null), uReflZ: v(null), uReflOn: v(0), uShore: v(null), uFar: v(1), uCalm: v(0), uStars: v(1), uRay: v(new THREE.Matrix3()),
      uSkyMap: v(null), uClouds: v(null), uWaves: v(null), uFog: v(null), uMist: v(1), uTile: v(new THREE.Vector2(1, 1)), uBox: v(many(BOXES, four)), uBoxN: v(0), uBoxR: v(many(BOXES, () => new THREE.Vector2(1, 0))),
      uHaze: v(null), uWas: v(null), uKeep: v(0), uSeed: v(0), uAir: v(0), uCamP: v(new THREE.Vector3()), uProjP: v(four()), uRayP: v(new THREE.Matrix3()), uHdr: v(null), uGlowTex: v(null),
    });
    this.want = { zen: new THREE.Color(), hor: new THREE.Color(), light: new THREE.Color() };
    const obj = (frag, extra, o = {}) => new THREE.ShaderMaterial({ vertexShader: OBJ_VERT, fragmentShader: frag, uniforms: { ...U, ...extra }, ...o });

    // the pictures a frame is made of. All of them hold light, not colour, so they need more than eight bits
    const L = THREE.LinearFilter, pic = (o) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: L, magFilter: L, ...o });
    this.skyMap = pic({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping }); this.skyMap.setSize(1024, 192);
    this.waves = pic({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()) }); this.waves.setSize(512, 512);
    this.clouds = pic(); this.haze = [pic(), pic()]; this.fog = pic();
    this.target = pic({ depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.target.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.hdr = pic({ depthBuffer: true, samples: 4, resolveDepthBuffer: false, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.down = many(5, () => pic()); this.up = many(4, () => pic());
    U.uSkyMap.value = this.skyMap.texture; U.uWaves.value = this.waves.texture; U.uClouds.value = this.clouds.texture; U.uFog.value = this.fog.texture; U.uRefl.value = this.target.texture; U.uReflZ.value = this.target.depthTexture; U.uHdr.value = this.hdr.texture; U.uGlowTex.value = this.up[0].texture;
    // full-screen steps
    this.flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.flat.frustumCulled = false; this.flatScene = new THREE.Scene(); this.flatScene.add(this.flat); this.flatCam = new THREE.Camera();
    const step = (frag, extra) => new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: frag, uniforms: { ...U, ...extra }, depthTest: false, depthWrite: false }), tex = () => ({ uSrc: v(null), uAdd: v(null), uStep: v(new THREE.Vector2()), uFirst: v(0), uMix: v(0) });
    this.steps = { waves: step(WAVES_FRAG), sky: step(SKYMAP_FRAG), clouds: step(CLOUD_FRAG), mist: step(MIST_FRAG), gather: step(GATHER_FRAG), last: step(LAST_FRAG), down: this.down.map(() => step(DOWN_FRAG, tex())), up: this.up.map(() => step(UP_FRAG, tex())) };

    // sky and water: one full-screen picture, drawn where nothing stands
    const quad = new THREE.Mesh(this.flat.geometry, new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: WORLD_FRAG, uniforms: U, depthWrite: false }));
    quad.frustumCulled = false; quad.renderOrder = 10; quad.layers.set(1); /* layer 1 has no mirror image */ this.scene.add(quad); this.quad = quad;
    this.shoreCanvas = document.createElement('canvas'); this.shoreCanvas.width = 2048; this.shoreCanvas.height = 4;
    this.shoreTex = new THREE.CanvasTexture(this.shoreCanvas); this.shoreTex.generateMipmaps = false; this.shoreTex.minFilter = THREE.LinearFilter; U.uShore.value = this.shoreTex;
    this.lamps = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, uniforms: U, transparent: true, depthWrite: false })); this.lamps.frustumCulled = false; this.lamps.renderOrder = 11; this.lamps.layers.set(1); this.scene.add(this.lamps);
    this.setShore([]);

    this.world = new THREE.Group(); this.scene.add(this.world); // flipped over the waterline for the mirror pass
    // the band
    this.bandU = { uAlpha: v(1), uRunner: v(0), uEmit: v(0), uRed: v(0), uFlat: v(0) };
    this.band = new THREE.Mesh(bandGeometry({ ...BAND, open: 0 }), obj(BAND_FRAG, this.bandU)); this.band.frustumCulled = false; this.world.add(this.band);
    this.openDrawn = 0;
    // the wordmark stands on the water while the console wakes
    this.markU = { uReveal: v(0), uAlpha: v(0), uThin: v(1) }; this.markW = wordmark(0.41).width;
    this.mark = new THREE.Mesh(markGeometry(0.41, 0.0315), obj(MARK_FRAG, this.markU, { transparent: true })); this.mark.position.set(0, 0.045, -1.2); this.mark.visible = false; this.mark.renderOrder = 14; this.mark.frustumCulled = false; this.world.add(this.mark);
    // afterglow particles: they live in the scene, so the water reflects them too
    const n = (this.fxMax = 48), fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); fg.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); fg.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    fg.setDrawRange(0, 0);
    this.fx = new THREE.Points(fg, new THREE.ShaderMaterial({ vertexShader: FX_VERT, fragmentShader: FX_FRAG, uniforms: U, transparent: true, depthWrite: false })); this.fx.frustumCulled = false; this.fx.renderOrder = 15; this.world.add(this.fx);
    this.parts = []; this.glowId = ''; this.glowK = 0;
    this.caseGeo = caseGeometry(); this.objMat = obj;
    this.shadeGeo = new THREE.PlaneGeometry(CASE.w + 1.2, CASE.d + 1.2).rotateX(-Math.PI / 2); { const u = this.shadeGeo.attributes.uv, p = this.shadeGeo.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); this.shadeGeo.setAttribute('run', new THREE.BufferAttribute(new Float32Array(u.count * 2), 2)); }
    this.v = new THREE.Vector3(); this.w3 = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.frameN = 0; this.fresh = true;
    // slow machines: draw fewer pixels rather than fewer frames
    this.slow = 0; this.fast = 0;
  }

  // ---------------------------------------------------------------- what the console tells it
  setTheme(sky, snap) {
    this.want.zen.setRGB(...sky[0]); this.want.hor.setRGB(...sky[1]); this.want.light.setRGB(...sky[2]);
    if (snap) { this.U.uZen.value.copy(this.want.zen); this.U.uHor.value.copy(this.want.hor); this.U.uLight.value.copy(this.want.light); this.fresh = true; }
  }
  /** One light on the far shore per trophy earned. lights: [{ seed, color: [r,g,b], size }] */
  setShore(lights) {
    const g = this.shoreCanvas.getContext('2d', { willReadFrequently: true }), W = 2048;
    const row = (sigma) => {
      const px = new Float32Array(W * 3);
      for (const l of lights) {
        const x = (0.10 + 0.80 * l.seed) * W, s = sigma * (l.size || 1);
        for (let i = Math.max(0, Math.floor(x - s * 4)); i < Math.min(W, x + s * 4); i++) { const e = Math.exp(-((i - x) ** 2) / (s * s)); for (let c = 0; c < 3; c++) px[i * 3 + c] += l.color[c] * e; }
      }
      return px;
    };
    const near = row(13), far = row(3.6), im = g.createImageData(W, 4);
    for (let y = 0; y < 4; y++) for (let x = 0; x < W; x++) { const src = y < 2 ? far : near, o = (y * W + x) * 4; for (let c = 0; c < 3; c++) im.data[o + c] = Math.min(255, src[x * 3 + c] * 255); im.data[o + 3] = 255; }
    g.putImageData(im, 0, 0); this.shoreTex.needsUpdate = true;   // one row is what the water draws out into streaks, the other is the glow in the mist
    const at = [], what = []; for (const l of lights) { const az = (0.10 + 0.80 * l.seed - 0.5) * SHORE_RANGE * 2; at.push(Math.sin(az), 0.0042 + 0.0016 * hash1(l.seed * 977), -Math.cos(az)); what.push(...l.color, 0.7 + 0.45 * (l.size || 1)); }
    const p = this.lamps.geometry; p.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); p.setAttribute('aLamp', new THREE.Float32BufferAttribute(what, 4)); this.lamps.visible = at.length > 0;
  }
  /** Adds one game case. art: a 668×840 canvas, front then spine. */
  addCase(id, art) {
    const t = new THREE.CanvasTexture(art); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const u = { uArt: { value: t }, uLit: { value: 0 }, uFar: { value: 0 }, uAlpha: { value: 1 } };
    const group = new THREE.Group();
    const shell = new THREE.Mesh(this.caseGeo.shell, this.objMat(CASE_FRAG, { ...u, uArtOn: { value: 0 } })), front = new THREE.Mesh(this.caseGeo.art, this.objMat(CASE_FRAG, { ...u, uArtOn: { value: 1 } }));
    const rise = { value: 0 }, shade = new THREE.Mesh(this.shadeGeo, this.objMat(SHADE_FRAG, { uRise: rise }, { transparent: true, depthWrite: false })); shade.renderOrder = 12; shade.layers.set(1);
    group.add(shell, front); this.world.add(group, shade);
    const it = { id, group, u, shade, rise, x: 0, y: -2.3, z: 0, ry: 0, lit: 0, far: 0, delay: 0, since: 0, placed: false };
    this.items.push(it); return it;
  }
  /** Which cases stand in the row, in order, and which one is in front. */
  setRow(ids, sel, quiet) {
    const row = ids.map((id) => this.items.find((it) => it.id === id)).filter(Boolean);
    const was = this.shown[this.sel];
    this.shown = row; this.sel = clamp(sel, 0, Math.max(0, row.length - 1));
    if (!quiet && row[this.sel] && row[this.sel] !== was && this.now.cases > 0.5) { const it = row[this.sel]; it.since = this.time; this.ripple(this.x0(), 0, 0.75); }
  }
  setView(name) {
    if (name === this.view) return;
    const was = this.view; this.view = name; this.viewT = this.time; this.cut = calm.matches; // reduced motion: a new place is simply there
    if (name === 'home' && VIEWS[was].cases === 0) this.shown.forEach((it) => { it.y = Math.min(it.y, -2.3); it.placed = false; });
    if (name === 'open') this.ripple(0.9, -6, 0.5);
  }
  /** The waking of the console: a light falls into the water, the band gathers itself up out of it. */
  boot(late) {
    this.view = 'boot'; this.bootT = 0; this.late = late; this.now.open = 1; this.fell = false; this.markOut = false; this.turn = 0;
    this.now.band.set(0, 0.05, -12); this.now.size = 3.4; this.now.emit = 0; this.now.glow = 0;
  }
  endBoot() {
    this.bootT = -1; this.markOut = true;
    if (this.ratio < this.maxRatio) { this.ratio = this.maxRatio; this.trial = null; this.slow = 0; this.avg = 16; this.resize(this.w, this.h); } // starting up is uneven on any machine: what it cost in sharpness is given back once
  }
  dive() { if (!calm.matches) this.view = 'dive'; this.diveT = 0; } // reduced motion: it only goes dark
  surface() { this.view = 'home'; this.diveT = -1; this.now.veil = 1; this.now.bright = 0.2; const it = this.shown[this.sel]; this.shown.forEach((c) => { c.y = c === it && !calm.matches ? -2.2 : 0; }); if (it) it.up = false; }
  setAfterglow(id, k) { if (id !== this.glowId) this.parts.length = 0; this.glowId = id; this.glowK = k; }

  ripple(x, z, amp = 1) { const R = this.U.uRip.value, r = R.find((q) => q.w <= 0) || R.reduce((a, b) => (b.z > a.z ? b : a)); r.set(x, z, 0, amp * (calm.matches ? 0.45 : 1)); }
  /** A ripple where the pointer touches the water (screen pixels). */
  touch(px, py, amp = 0.5) {
    const p = this.U.uProj.value, nx = (px / innerWidth) * 2 - 1, ny = 1 - (py / innerHeight) * 2, dy = (ny - p.w) / p.y;
    if (dy > -0.03) return false;
    const t = this.camera.position.y / -dy; this.ripple(this.camera.position.x + ((nx - p.z) / p.x) * t, this.camera.position.z - t, amp); return true;
  }
  /** The left edge of the front case at rest, in CSS pixels: the words line up with it. */
  captionX() { const f = 1 / Math.tan((FOV * Math.PI) / 360); return (((this.x0() - CASE.w / 2 + 0.02) * f) / this.aspect / VIEWS.home.cam[2] * 0.5 + 0.5) * this.w; }
  x0() { return lerp(0, -1.12, smooth(0.95, 1.4, this.aspect)); }

  resize(w = innerWidth, h = innerHeight) {
    this.w = w; this.h = h; this.aspect = w / Math.max(1, h);
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
    const W = Math.round(w * this.ratio), H = Math.round(h * this.ratio);
    this.target.setSize(Math.max(2, W >> 1), Math.max(2, H >> 1)); this.hdr.setSize(Math.max(2, W), Math.max(2, H)); this.clouds.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2));
    let a = Math.max(2, W >> 2), b = Math.max(2, H >> 2); for (let i = 0; i < this.down.length; i++) { this.down[i].setSize(a, b); if (this.up[i]) this.up[i].setSize(a, b); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
    const k = Math.sqrt(MIST.size * clamp(this.aspect, 0.4, 3)), tw = Math.round(k), th = Math.round(MIST.size / k); if (this.U.uTile.value.x !== tw || this.U.uTile.value.y !== th) { this.U.uTile.value.set(tw, th); for (const t of [...this.haze, this.fog]) t.setSize(tw * MIST.cols, th * MIST.rows); this.fresh = true; }
    this.U.uPx.value.set(1 / W, 1 / H); this.U.uScale.value = H / (2 * Math.tan((FOV * Math.PI) / 360));
  }

  /** Where a case is on screen, in CSS pixels, or null while it is out of sight. */
  rect(id) {
    const it = this.items.find((x) => x.id === id);
    if (!it || !this.shown.includes(it) || it.y < -1.2) return null;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const sx of [-1, 1]) for (const sy of [0, 1]) {
      this.v.set((sx * CASE.w) / 2, sy * CASE.h, CASE.d / 2).applyEuler(it.group.rotation).add(it.group.position).project(this.camera);
      const x = (this.v.x * 0.5 + 0.5) * this.w, y = (0.5 - this.v.y * 0.5) * this.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    this.time += dt;
    const t = this.time, N = this.now, V = VIEWS[this.view], quiet = calm.matches, U = this.U;
    const wide = smooth(0.7, 1.35, this.aspect);
    U.uTime.value = t; U.uCalm.value = quiet ? 1 : 0;
    const cut = this.cut, kc = cut ? 1 : damp(2.6, dt), kl = damp(1.8, dt); this.cut = false;
    U.uZen.value.lerp(this.want.zen, kl); U.uHor.value.lerp(this.want.hor, kl); U.uLight.value.lerp(this.want.light, kl);

    let glow = V.glow, emit = V.emit, bright = V.bright, open = this.view === 'open' ? 1 : 0, size = V.size * (V.words ? lerp(0.62, 1, wide) : 1), cases = V.cases, veil = 0, kb = cut ? 1 : damp(1.5, dt), horizon = V.horizon;
    const bp = this.v.set(V.band[0] * (V.band[0] > 1 ? lerp(0.18, 1, wide) : 1), V.band[1] + (this.view === 'home' || this.view === 'dive' ? (1 - wide) * 0.35 : V.words ? (1 - wide) * 1.05 : 0), V.band[2]);
    const low = V.words ? smooth(560, 420, this.h) * wide : 0; if (low) { bp.x = lerp(bp.x, 6.9, low); bp.y += 0.25 * low; size *= 1 - 0.25 * low; } // a phone on its side: out of the way of the words
    if (V.words) bp.x *= wide; // on an upright screen the band floats above the words, not behind them
    // waking up: 0–1.1 s the light falls, then the band lies on the water as a line and rolls itself up
    if (this.bootT >= 0 && quiet) { // reduced motion: nothing falls, unrolls or rises. The band and the name are in their places and the light comes up on them
      const B = (this.bootT += dt) * (this.late ? 0.72 : 1); kb = 1; this.drop = -1;
      emit = glow = smooth(0.3, 1.8, B); bright = lerp(0.34, 1, emit); N.mark = 1; N.markA = smooth(0.8, 1.9, B);
    } else if (this.bootT >= 0) {
      const b = (this.bootT += dt), s = this.late ? 0.72 : 1, B = b * s;
      if (!this.fell && B > 1.05) { this.fell = true; for (let i = 0; i < 3; i++) this.ripple(0, -3.2, 1.7 - i * 0.4); }
      open = 1 - smooth(1.7, 4.4, B); emit = smooth(1.0, 2.1, B) * (1.6 - 0.6 * smooth(3.4, 5, B)); glow = smooth(1.05, 3.6, B); bright = 0.34 + 0.66 * smooth(1.0, 3.0, B);
      const lift = smooth(1.9, 4.9, B); bp.set(0, lerp(0.05, V.band[1], lift), lerp(-12, V.band[2], lift)); size = lerp(3.4, V.size, smooth(1.7, 4.4, B)); kb = damp(9, dt);
      N.mark = smooth(2.7, 4.6, B); N.markA = smooth(2.6, 3.0, B);
      this.drop = B < 1.1 ? B / 1.05 : -1;
    } else { this.drop = -1; N.markA += (0 - N.markA) * damp(this.markOut ? 3.2 : 8, dt); if (N.markA < 0.004) N.markA = 0; }
    if (this.diveT >= 0) { this.diveT += dt; veil = (quiet ? smooth(0, 0.25, this.diveT) : smooth(0.75, 1.5, this.diveT)) * 0.86; }
    if (cut) { N.cases = cases; N.markA = 0; N.bright = Math.min(N.bright, 0.45); }
    N.open += (open - N.open) * (this.bootT >= 0 || cut ? 1 : damp(open > N.open ? 0.28 : quiet ? 40 : 3.4, dt)); if (Math.abs(open - N.open) < 0.004) N.open = open;
    N.cam.lerp(this.v2 ? this.v2.set(...V.cam) : (this.v2 = new THREE.Vector3(...V.cam)), kc);
    N.horizon += (horizon - N.horizon) * kc; N.band.lerp(bp, kb); N.size += (size - N.size) * kb; N.glow += (glow - N.glow) * damp(1.6, dt); N.emit += (emit - N.emit) * damp(this.bootT >= 0 ? 8 : 1.8, dt); N.moon += (V.moon * (V.words ? lerp(0.42, 1, wide) : 1) - N.moon) * (cut ? 1 : damp(1.3, dt));
    N.bright += (bright - N.bright) * damp(this.bootT >= 0 ? 6 : 2.6, dt); N.cases += (cases - N.cases) * damp(4, dt); N.veil += (veil - N.veil) * damp(this.view === 'home' ? 3.2 : 14, dt);

    U.uFar.value += ((V.words ? 0.38 : 1) - U.uFar.value) * damp(2, dt); // the shore lights step back behind words

    // camera: a fixed lens that shifts instead of tilting, so the cases stay upright. It drifts slowly from side to side, and the pointer leans it a
    // little, always held on the row: the case in front stays where it is and everything behind it slides
    const P = this.pointer; P.sx += (P.x - P.sx) * damp(2, dt); P.sy += (P.y - P.sy) * damp(2, dt);
    const drift = quiet ? 0 : 1, cam = this.camera;
    cam.position.set(N.cam.x + (P.sx * 0.22 + Math.sin(t * 0.071) * 0.20 + Math.sin(t * 0.043 + 1.0) * 0.12) * drift, N.cam.y + (-P.sy * 0.05 + Math.sin(t * 0.13) * 0.025) * drift, N.cam.z);
    const f = 1 / Math.tan((FOV * Math.PI) / 360), e = cam.projectionMatrix.elements;
    cam.aspect = this.aspect; cam.updateProjectionMatrix(); const hold = (cam.position.x - N.cam.x) * f / this.aspect / N.cam.z; e[8] = -hold; e[9] = -N.horizon; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    U.uProj.value.set(f / this.aspect, f, hold, N.horizon); U.uCam.value.copy(cam.position); U.uAir.value += dt * (quiet ? 0.3 : 1);

    // the band turns slowly; opened, it lies along the water toward the horizon
    if (Math.abs(N.open - this.openDrawn) > 0.0005 || (N.open === 0 && this.openDrawn !== 0)) { this.openDrawn = N.open; bandGeometry({ ...BAND, crown: BAND.crown * (1 - N.open), open: N.open, into: this.band.geometry }); }
    this.turn += dt * (quiet ? 0 : this.turnRate) * (1 - N.open);
    const lie = smooth(0.35, 1, N.open), hop = this.glowId === 'marrow' && !quiet ? this.glowK * Math.abs(Math.sin(t * 2.1)) : 0;
    this.e.set(-0.10 + 0.07 * Math.sin(t * 0.17), 0.30 + 0.85 * Math.sin(this.turn), 0.05 * Math.sin(t * 0.11)); this.band.quaternion.setFromEuler(this.e);
    if (lie > 0) { this.e.set(0, this.bootT >= 0 ? 0 : -Math.PI / 2 + 0.05, 0); this.q.setFromEuler(this.e); this.band.quaternion.slerp(this.q, lie); }
    this.band.position.copy(N.band); this.band.position.y += (0.05 * Math.sin(t * 0.31) + hop * 0.32) * (1 - lie);
    if (hop && this.hopUp && Math.sin(t * 2.1) * this.hopS < 0) this.ripple(N.band.x, N.band.z, 0.9 * this.glowK); this.hopS = Math.sin(t * 2.1); this.hopUp = hop > 0;
    const sq = 1 - hop * 0.05; this.band.scale.set(N.size / sq, N.size * sq, N.size);
    N.runner = (N.runner + dt * (quiet ? 0.02 : 0.055)) % 1; this.bandU.uRunner.value = N.runner; this.bandU.uEmit.value = N.emit; this.bandU.uFlat.value = N.open;
    const red = this.glowId === 'silo5' ? this.redFlicker(t) * this.glowK : 0; N.red += (red - N.red) * damp(10, dt); this.bandU.uRed.value = N.red;
    U.uBandDir.value.copy(this.band.position).sub(cam.position).normalize(); U.uGlow.value = N.glow * (1 - 0.75 * N.open);

    this.lights(N);
    this.markU.uReveal.value = N.mark; this.markU.uAlpha.value = N.markA; this.mark.visible = N.markA > 0.003;
    const fit = Math.min(1, this.aspect / 1.25); this.mark.scale.setScalar(fit); this.markU.uThin.value = 1 + 0.9 * (1 - fit);
    U.uHushK.value = 0.72 * N.markA * N.mark; if (N.markA > 0) { const d = N.cam.z - this.mark.position.z; U.uHush.value.set(0, (this.mark.position.y + 0.20 * fit - cam.position.y) * f / d + N.horizon, (this.markW * 0.60 * fit * f) / this.aspect / d, (0.42 * fit * f) / d); }

    this.cases(dt, t, quiet, cut);
    this.particles(dt, t);
    { const R = U.uRip.value; for (const r of R) if (r.w > 0) { r.z += dt; if (r.z > 7) r.w = 0; } R.sort((a, b) => (b.w > 0) - (a.w > 0)); U.uRipN.value = R.filter((r) => r.w > 0).length; } // the ones still moving come first
    U.uBright.value = Math.pow(N.bright, 1.8); // these two were judged by eye on the screen, so they are bent to match
    const veiled = this.glowId === 'killcam' && !quiet && t % 9.5 < 0.13 ? Math.max(N.veil, 0.4 * this.glowK) : N.veil; U.uVeil.value = 1 - (1 - veiled) * (1 - veiled); // after KILLCAM, one slow shutter blink every ten seconds
    U.uKeep.value = this.fresh || cut ? 0 : Math.exp(-dt * 7.5);
  }
  /** What lights the scene: the theme's three colours as light, the moon, and the glow that travels along the band, wherever on the lake it is just now. */
  lights(N) {
    const U = this.U, M = U.uMoonCol.value, G = U.uGlim.value, rim = this.band.geometry.userData.rim, P = this.band.geometry.attributes.position.array;
    U.uZenL.value.copy(U.uZen.value).convertSRGBToLinear(); const H = U.uHorL.value.copy(U.uHor.value).convertSRGBToLinear(); U.uLitL.value.copy(U.uLight.value).convertSRGBToLinear();
    const top = Math.max(H.r, H.g, H.b, 1e-4); M.setRGB(lerp(0.66, H.r / top, 0.42), lerp(0.83, H.g / top, 0.42), lerp(1, H.b / top, 0.42)).multiplyScalar(N.moon);
    const az = -0.56 * Math.atan(0.268 * this.aspect), el = 0.187; U.uMoonDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    U.uGlimCol.value.copy(U.uLitL.value).lerp(this.red ||= new THREE.Color(1, 0.10, 0.06), N.red);
    this.band.updateMatrix();
    const at = (g, run, power) => { // a point on the band's one edge: 0 to 1 is all the way round, which is twice round the band
      const u = (((run % 1) + 1) % 1) * 2, side = u < 1 ? rim.plus : rim.minus, x = (u % 1) * rim.N, i = Math.min(rim.N - 1, Math.floor(x)), k = x - i, a = (i * rim.row + side) * 3, b = a + rim.row * 3, w = this.w3;
      w.set(lerp(P[a], P[b], k), lerp(P[a + 1], P[b + 1], k), lerp(P[a + 2], P[b + 2], k)).applyMatrix4(this.band.matrix); g.set(w.x, Math.max(w.y, 0.02), w.z, power);
    };
    const e = N.emit;
    if (this.drop >= 0) { G[0].set(0, this.late ? 3.6 * this.drop * this.drop : 3.8 * (1 - this.drop * this.drop), -3.2, 0.9); G[1].w = G[2].w = G[3].w = 0; }
    else { at(G[0], N.runner - 0.015, e); at(G[1], N.runner - 0.07, e * 0.42); at(G[2], N.runner - 0.515, e * 0.55); G[3].set(this.band.position.x, Math.max(0.1, this.band.position.y), this.band.position.z, e * 0.22); }
  }
  redFlicker(t) { const s = Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) + Math.sin(t * 0.37 + 2); return smooth(1.2, 2.2, s); }

  cases(dt, t, quiet, cut) {
    const N = this.now, x0 = this.x0(), tall = 1 - smooth(0.7, 1.2, this.aspect), up = N.cases > 0.35 && VIEWS[this.view].cases; let nb = 0;
    for (const it of this.items) {
      const i = this.shown.indexOf(it), on = i >= 0 && up, d = i - this.sel, a = Math.abs(d), s = Math.sign(d);
      let x = x0, z = 0, ry = 0, lit = 1, far = 0, y = on ? 0 : -2.35;
      if (d) { const first = lerp(1.78, 1.50, tall); x = x0 + s * (first + (a - 1) * 1.22); z = -0.95 - (a - 1) * 1.25; ry = -s * 0.42; lit = 0.38 - 0.05 * Math.min(3, a - 1); far = clamp(0.07 + 0.11 * a, 0, 0.66); }
      else if (i >= 0) { ry = quiet ? 0.24 : 0.06 + 0.36 * Math.sin((t - it.since) * 0.42 + 0.35); y += on ? 0.012 * Math.sin(t * 0.9) : 0; }
      if (this.dimRow && !d) lit = 0.55;
      if (this.diveT >= 0 && !quiet) {
        if (d) { y = -2.35; lit = 0; } else { const p = this.diveT; ry = 0; y = -2.35 * smooth(0.34, 1.15, p); x = x0 * (1 - smooth(0, 0.9, p)); lit = 1.1; if (p > 0.5 && !this.sank) { this.sank = true; this.ripple(x0 * 0.4, 0, 1.6); } }
      } else this.sank = false;
      if (i < 0 && it.y < -2.2 && !up) { it.group.visible = false; }
      const wasUnder = it.y < -0.08;
      if (!it.placed) { it.x = x; it.z = z; it.ry = ry; it.lit = lit; it.far = far; it.placed = true; it.delay = up ? 0.05 + a * 0.09 : 0; }
      if (cut) it.delay = 0;
      if (it.delay > 0) { it.delay -= dt; } else {
        const kx = cut ? 1 : damp(quiet ? 14 : 6.5, dt), ky = cut || (this.diveT >= 0 && !d) ? 1 : damp(on ? (quiet ? 12 : 3.6) : 5, dt);
        it.x += (x - it.x) * kx; it.z += (z - it.z) * kx; it.ry += (ry - it.ry) * damp(5, dt); it.y += (y - it.y) * ky; it.lit += (lit - it.lit) * damp(6, dt); it.far += (far - it.far) * kx;
      }
      if (on && wasUnder && it.y >= -0.9 && !it.up) { it.up = true; if (!cut) this.ripple(it.x, it.z, d ? 0.35 : 0.9); }
      if (!on && it.y < -1) it.up = false;
      it.group.visible = it.y > -2 && (i >= 0 || it.y > -2); it.group.position.set(it.x, it.y, it.z); it.group.rotation.set(0, it.ry, 0);
      it.u.uLit.value = it.lit; it.u.uFar.value = it.far; it.group.renderOrder = 0;
      const top = it.group.visible ? it.y + CASE.h : 0, there = smooth(0.02, 0.6, top); it.rise.value = there; it.shade.visible = there > 0; it.shade.position.set(it.x, 0.004, it.z); it.shade.rotation.y = it.ry;
      if (there > 0 && nb < BOXES) { this.U.uBox.value[nb].set(it.x, it.z, top, there); this.U.uBoxR.value[nb++].set(Math.cos(it.ry), Math.sin(it.ry)); }
    }
    this.U.uBoxN.value = nb; if (!nb) this.U.uBox.value[0].w = 0;
    // the front case keeps the water moving a little
    if (up && !quiet && this.diveT < 0 && t > this.ripT) { this.ripT = t + 3.6; this.ripple(x0, 0, 0.16); }
  }

  // ---------------------------------------------------------------- afterglow: what the last game left behind, in the air and on the water
  particles(dt, t) {
    const id = this.glowId, k = this.glowK, S = this.parts, r = Math.random, kinds = SPARKS[id];
    if (this.drop >= 0) { // the falling light of the boot
      const y = this.late ? 3.6 * this.drop * this.drop : 3.8 * (1 - this.drop * this.drop); S.length = 0; S.push({ x: 0, y, z: -3.2, s: 0.34, a: 1, c: [1, 0.95, 0.86], kind: 0, r: 0 }, { x: 0, y, z: -3.2, s: 1.3, a: 0.25, c: this.U.uLight.value.toArray(), kind: 0, r: 0 });
    } else {
      if (this.wasDrop) S.length = 0;
      if (kinds && k > 0 && !calm.matches) { if (S.length < kinds.max && r() < kinds.rate * dt) S.push(kinds.spawn(r)); }
      for (let i = S.length - 1; i >= 0; i--) { const p = S[i]; p.age = (p.age || 0) + dt; if (!kinds || k <= 0 || !kinds.step(p, dt, t, this)) S.splice(i, 1); }
    }
    this.wasDrop = this.drop >= 0;
    const g = this.fx.geometry, P = g.attributes.position, C = g.attributes.aCol, F = g.attributes.aFx, n = Math.min(S.length, this.fxMax);
    for (let i = 0; i < n; i++) { const p = S[i]; P.setXYZ(i, p.x, p.y, p.z); C.setXYZW(i, p.c[0], p.c[1], p.c[2], p.a * (this.drop >= 0 ? 1 : k * smooth(0, 1.2, p.age || 0))); F.setXYZ(i, p.s, p.r, p.kind); }
    g.setDrawRange(0, n); this.fx.visible = n > 0; if (n) P.needsUpdate = C.needsUpdate = F.needsUpdate = true;
  }

  /** One full-screen step into a picture (or onto the screen). */
  step(m, to) { this.flat.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.flatScene, this.flatCam); }
  /** Everything the scene needs to know before it is drawn: the sky, the clouds in view, the mist, and the mirror under the water. */
  before(cam) {
    const r = this.renderer, U = this.U, S = this.steps, e = cam.projectionMatrix.elements;
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; U.uDirect.value = 0; U.uDepth.value.set(e[10], e[14]);
    if (!this.waved) { this.waved = true; this.step(S.waves, this.waves); }
    if (this.fresh || this.frameN % 4 === 0) this.step(S.sky, this.skyMap); // it changes slowly, and is only ever seen in reflections
    this.step(S.clouds, this.clouds);
    this.haze.reverse(); U.uWas.value = this.haze[1].texture; U.uHaze.value = this.haze[0].texture; U.uSeed.value = this.frameN++ % 64; if (this.fresh) U.uKeep.value = 0;
    this.step(S.mist, this.haze[0]); this.step(S.gather, this.fog); this.fresh = false;
    U.uCamP.value.copy(U.uCam.value); U.uProjP.value.copy(U.uProj.value); U.uRayP.value.copy(U.uRay.value);
    // the mirror: everything above the water, flipped
    r.setRenderTarget(this.target); r.setClearColor(0x000000, 0); r.clear(); cam.layers.set(0);
    U.uSide.value = -1; this.world.scale.y = -1; this.world.updateMatrixWorld(true); r.render(this.scene, cam);
    U.uSide.value = 1; this.world.scale.y = 1; this.world.updateMatrixWorld(true); U.uReflOn.value = 1; cam.layers.enable(1);
  }
  render() {
    const r = this.renderer, S = this.steps;
    this.before(this.camera);
    r.setRenderTarget(this.hdr); r.clear(); r.render(this.scene, this.camera);
    // glow: smaller and smaller, softer and softer, then back up again
    let from = this.hdr; this.down.forEach((to, i) => { const u = S.down[i].uniforms; u.uSrc.value = from.texture; u.uStep.value.set(1 / from.width, 1 / from.height); u.uFirst.value = i ? 0 : 1; this.step(S.down[i], to); from = to; });
    for (let i = this.up.length - 1; i >= 0; i--) { const u = S.up[i].uniforms; u.uSrc.value = from.texture; u.uAdd.value = this.down[i].texture; u.uStep.value.set(1 / from.width, 1 / from.height); u.uMix.value = 0.58; this.step(S.up[i], this.up[i]); from = this.up[i]; }
    r.setRenderTarget(null); r.clear(); this.step(S.last, null);
    r.outputColorSpace = THREE.SRGBColorSpace;
  }
  /** The same lake seen through the opening of the trophy room: drawn behind whatever is already on screen. lift: how far that floor is above the water. */
  behind(eye, lift) {
    const r = this.renderer, U = this.U, c = (this.eye ||= new THREE.PerspectiveCamera()), m = eye.projectionMatrix.elements;
    c.projectionMatrix.copy(eye.projectionMatrix); c.projectionMatrixInverse.copy(eye.projectionMatrixInverse); c.position.copy(eye.position); c.position.y += lift; c.quaternion.copy(eye.quaternion); c.updateMatrixWorld();
    for (const it of this.items) it.group.visible = it.shade.visible = false; this.mark.visible = this.fx.visible = false;
    U.uProj.value.set(m[0], m[5], 0, 0); U.uCam.value.copy(c.position); U.uRay.value.setFromMatrix4(c.matrixWorld); U.uBandDir.value.copy(this.band.position).sub(c.position).normalize();
    this.before(c); U.uDirect.value = 1; r.setRenderTarget(null); r.render(this.scene, c);
    U.uDirect.value = 0; U.uRay.value.identity(); r.outputColorSpace = THREE.SRGBColorSpace;
  }
  /** While a game runs none of this is needed. It is all made again the next time a frame is drawn. */
  free() { for (const t of [this.hdr, this.target, this.clouds, this.fog, ...this.haze, ...this.down, ...this.up]) t.dispose(); this.fresh = true; }
  /** Keeps the frame rate by changing how many pixels are drawn. ms: the length of the last frame. */
  pace(ms) {
    if (ms > 200) return;
    this.avg = (this.avg || 16) * 0.95 + ms * 0.05;
    if (this.trial) { // did drawing less help? if the screen itself is the limit, give the sharpness back and stop trying
      if (++this.trial.n < 90) return;
      if (this.avg > this.trial.avg * 0.9) { this.ratio = this.trial.ratio; this.resize(this.w, this.h); this.settled = true; } this.trial = null; return;
    }
    if (!this.settled && this.avg > 19.5 && this.ratio > 0.6) { if (++this.slow > 60) { this.slow = 0; this.trial = { n: 0, avg: this.avg, ratio: this.ratio }; this.ratio = Math.max(0.6, this.ratio * 0.78); this.resize(this.w, this.h); } } else this.slow = 0;
  }
  warm() {
    const r = this.renderer, S = this.steps; r.outputColorSpace = THREE.LinearSRGBColorSpace;
    try { this.camera.layers.enable(1); r.setRenderTarget(this.hdr); r.compile(this.scene, this.camera); for (const m of [S.waves, S.sky, S.clouds, S.mist, S.gather, S.down[0], S.up[0], S.last]) { this.flat.material = m; r.compile(this.flatScene, this.flatCam); } } catch (e) { /* only a warm-up */ }
    r.setRenderTarget(null);
  }
}

const pick = (r, a) => a[(r() * a.length) | 0];
const SPARKS = {
  quickglass: { rate: 5, max: 44, // gold drops fall and ring the water
    spawn: (r) => ({ x: -5 + r() * 10, y: 3.4 + r(), z: -5 + r() * 6, vy: -1.1 - r() * 0.9, s: 0.05 + r() * 0.04, r: 0, a: 0.95, kind: 0, c: pick(r, [[1, 0.75, 0.32], [1, 0.88, 0.6], [0.62, 0.86, 1]]) }),
    step: (p, dt, t, w) => { p.y += p.vy * dt; if (p.y <= 0.02) { w.ripple(p.x, p.z, 0.26); return false; } return true; } },
  codescape: { rate: 7, max: 60, // green and gold letters' light falls and rings the water
    spawn: (r) => ({ x: -5 + r() * 10, y: 3.4 + r(), z: -5 + r() * 6, vy: -0.7 - r() * 0.8, s: 0.05 + r() * 0.05, r: 0, a: 0.9, kind: 2, c: pick(r, [[0.56, 1, 0.88], [1, 0.88, 0.54], [0.78, 0.72, 1]]) }),
    step: (p, dt, t, w) => { p.y += p.vy * dt; if (p.y <= 0.02) { w.ripple(p.x, p.z, 0.22); return false; } return true; } },
  mabel: { rate: 0.9, max: 11, // leaves come down and settle on the water
    spawn: (r) => ({ x: -4.5 + r() * 5, y: 2.6 + r() * 1.2, z: -2.5 + r() * 2.5, vx: 0.22 + r() * 0.2, vy: -0.16 - r() * 0.1, r: r() * 6.3, vr: (r() - 0.5) * 1.6, s: 0.10 + r() * 0.05, ph: r() * 6.3, a: 0.85, kind: 1, c: pick(r, [[0.85, 0.64, 0.25], [0.72, 0.39, 0.18], [0.56, 0.68, 0.29], [0.91, 0.76, 0.35]]) }),
    step: (p, dt, t, w) => { p.ph += dt * 1.6; if (p.y > 0.015) { p.x += (p.vx + Math.sin(p.ph) * 0.3) * dt; p.y += (p.vy + Math.cos(p.ph) * 0.07) * dt; p.r += p.vr * dt; if (p.y <= 0.015) { p.y = 0.014; p.rest = 0; w.ripple(p.x, p.z, 0.3); } return p.x < 6; } p.rest += dt; p.x += 0.02 * dt; p.a = 0.85 * (1 - smooth(9, 14, p.rest)); return p.rest < 14; } },
  deadshift: { rate: 3, max: 30, // embers rise off the water
    spawn: (r) => ({ x: -4.5 + r() * 9, y: 0.02, z: -5 + r() * 5.5, vy: 0.14 + r() * 0.24, ph: r() * 6.3, life: 6 + r() * 6, s: 0.08 + r() * 0.09, a: 0.9, r: 0, kind: 0, c: pick(r, [[1, 0.48, 0.16], [1, 0.7, 0.28], [1, 0.35, 0.12]]) }),
    step: (p, dt) => { p.y += p.vy * dt; p.ph += dt * 1.7; p.x += Math.sin(p.ph) * 0.10 * dt; p.a = (0.62 + 0.3 * Math.sin(p.ph * 3.1)) * (1 - smooth(p.life * 0.55, p.life, p.age)); return p.age < p.life; } },
  nightline: { rate: 0.9, max: 9, // cars on the far shore road
    spawn: (r) => { const d = r() < 0.5 ? 1 : -1, i = pick(r, [0, 1]); return { d, x: -d * 34, y: 0.34, z: -56, v: 5 + r() * 5, s: i ? 0.42 : 0.52, a: 0.95, r: 0, kind: 0, c: d > 0 ? [1, 0.22, 0.2] : [0.95, 0.95, 0.8] }; },
    step: (p, dt) => { p.x += p.d * p.v * dt; p.a = 0.95 * smooth(34, 26, Math.abs(p.x)); return Math.abs(p.x) < 35; } },
  banquitas: { rate: 1.1, max: 16, // the last of the confetti
    spawn: (r) => ({ x: -5 + r() * 10, y: 3.6, z: -3.5 + r() * 4, vy: -0.22 - r() * 0.2, ph: r() * 6.3, r: r() * 6.3, s: 0.075, a: 0.9, kind: 2, c: pick(r, [[1, 0.24, 0.32], [1, 1, 1], [0.24, 0.8, 1], [1, 0.3, 0.8]]) }),
    step: (p, dt, t, w) => { p.ph += dt * 2.4; if (p.y > 0.01) { p.y += p.vy * dt; p.x += Math.sin(p.ph) * 0.18 * dt; p.r += dt * 1.5; if (p.y <= 0.01) { p.rest = 0; w.ripple(p.x, p.z, 0.12); } return true; } p.rest += dt; p.a = 0.9 * (1 - smooth(4, 8, p.rest)); return p.rest < 8; } },
};
