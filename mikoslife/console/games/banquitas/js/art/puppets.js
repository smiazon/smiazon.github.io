// The drawn people. Every limb, shirt, boot, head and the ball is one flat shape with an ink line, painted by a shader straight from the
// skeleton's points (art/pose), back to front, in ONE draw call for everybody. Nothing is a frame of film, so they can move any way at any size.
//   const F = new Figures(renderer); F.begin(camera); F.man(look, joints, x, y, z, yaw, extra); F.ball(...); F.end();
// Heads come from a sheet baked before the match (bake), or, for one or two stars at a time, from a sharp sheet redrawn as they turn.
import * as THREE from 'three';
import { SPECIES, coatOf, drawHead, shade, INK, useSolid } from './head.js';
import { headImage, tiles, ask, growOn, busy } from './solid.js';
import { J, NJ } from './pose.js';
import { headsFor, body, over, reachSet } from './reach.js';
import { partSheet } from './doodle.js';
import { SHEET as CREST, SLOT, onCrests } from './crests.js';

useSolid(headImage); headsFor(SPECIES);
const MAX = 1500, F = 24, HU = 0.2; // metres in one head unit
const COLS = {}, col = (h) => COLS[h] ?? (COLS[h] = parseInt(h.slice(1), 16));
export const PATTERNS = ['plain', 'stripes', 'thin', 'hoops', 'halves', 'sash', 'sleeves', 'chevron', 'check', 'centre', 'band3', 'fade', 'print'];
export const HEAD_YAWS = 9, MOODS = ['calm', 'shout', 'joy', 'sad'], CELL = 128, SHEET = 4096;

const VERT = `
in vec4 i0; in vec4 i1; in vec4 i2; in vec4 i3; in vec4 i4; in vec4 i5; // anchor+kind | a b | c d | radii + turn | colours | cuts + extra
out vec2 vP; flat out vec4 v1, v2, v3, v4, v5; flat out float vK;
void main() {
  float r = max(max(i3.x, i3.y), i3.z) + 0.06; vec2 lo, hi; vK = i0.w;
  if (i0.w > 1.5 && i0.w < 2.5) { lo = i1.xy - vec2(i2.w); hi = i1.xy + vec2(i2.w); }
  else { lo = min(min(i1.xy, i1.zw), min(i2.xy, i2.zw)) - r; hi = max(max(i1.xy, i1.zw), max(i2.xy, i2.zw)) + r; if (i0.w > 4.5 && i0.w < 5.5 || i0.w > 7.5 && i0.w < 8.5) { lo = i1.xy - r; hi = i1.xy + r; } }
  vP = mix(lo, hi, position.xy); v1 = i1; v2 = i2; v3 = i3; v4 = i4; v5 = i5;
  gl_Position = projectionMatrix * vec4(i0.x + vP.x, i0.y + vP.y, i0.z, 1.0); if (i0.w < 5.5 || i0.w > 7.5) { vec4 q = projectionMatrix * vec4(0.0, 0.0, min(i0.z + 0.42, -0.6), 1.0); if (i0.z < -1.2) gl_Position.z = q.z / q.w * gl_Position.w; } // everybody a step nearer in depth only, so the grass never cuts a boot
}`;
const FRAG = `
precision highp float; precision highp sampler2D;
in vec2 vP; flat in vec4 v1, v2, v3, v4, v5; flat in float vK; out vec4 o;
uniform sampler2D uHeads, uHi, uNum, uParts, uCrest; uniform vec3 uTint; uniform vec4 uRim; uniform float uLine, uFlash;
vec3 rgb(float c) { return vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; }
const vec3 INKC = vec3(0.106, 0.094, 0.133);
float cap(vec2 p, vec2 a, vec2 b, float ra, float rb, out float t) { vec2 q = p - a, d = b - a; float l = max(dot(d, d), 1e-6); t = clamp(dot(q, d) / l, 0.0, 1.0); float k = (ra - rb) / sqrt(l); // lean toward the thick end
  vec2 n = q - d * t; float t2 = clamp(t - length(n) * k / sqrt(l), 0.0, 1.0); t = t2; return length(q - d * t2) - mix(ra, rb, t2); }
float cloth(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 d = b - a; float l = max(length(d), 1e-4); d /= l; vec2 q = p - a; float y = dot(q, d), x = abs(dot(q, vec2(-d.y, d.x))), w = mix(ra, rb, clamp(y / l, 0.0, 1.0)); float s = max(x - w, y - l); float c = length(q) - ra; return y < 0.0 ? c : max(s, -y - ra); }
float quad(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) { vec2 v[4] = vec2[4](a, b, c, d); float m = dot(p - v[0], p - v[0]), s = 1.0; for (int i = 0, j = 3; i < 4; j = i, i++) { vec2 e = v[j] - v[i], w = p - v[i], q = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-6), 0.0, 1.0); m = min(m, dot(q, q)); bvec3 g = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x); if (all(g) || all(not(g))) s = -s; } return s * sqrt(m); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
void main() {
  float px = length(vec2(dFdx(vP.x), dFdy(vP.x))), lw = max(uLine, px * 0.95), d = 1.0, sh = 0.0; vec3 c = vec3(1.0); float hem = 0.0, rr = 0.06, fz = 0.0; vec3 own = vec3(0.0); float ln = 1.0; vec2 off = vec2(0.42, -0.3);
  #define AA(x) clamp(0.5 - (x) / px, 0.0, 1.0)
  if (vK > 8.5) { // something flat with four corners: paper, cloth, a kite. v5.x: 1 the second colour on one side of the diagonal, 2 in the lower half
    d = quad(vP, v1.xy, v1.zw, v2.xy, v2.zw) - v3.x; float a = AA(d - lw * 0.5); if (a < 0.01) discard; c = rgb(v4.x); vec2 e = v2.xy - v1.xy; if (v5.x > 1.5) { vec2 m = (v1.xy + v2.zw) * 0.5, k = (v1.zw + v2.xy) * 0.5 - m; if (k.x * (vP.y - m.y) - k.y * (vP.x - m.x) < 0.0) c = rgb(v4.y); } else if (v5.x > 0.5 && e.x * (vP.y - v1.y) - e.y * (vP.x - v1.x) < 0.0) c = rgb(v4.y);
    c = mix(c * 0.86, INKC, 1.0 - AA(d + lw * 0.7)) ; c *= 1.0 + v5.y; o = vec4(c * uTint * a, a); return; }
  if (vK > 7.5) { // a drawn hand or boot: flat, no light on it. v1 middle and which way is down in the drawing, v2 half its size and its cell
    vec2 q = vP - v1.xy, dn = v1.zw, rt = vec2(-dn.y, dn.x), t = vec2(dot(q, rt) / v2.x, dot(q, dn) / v2.y); if (abs(t.x) > 0.99 || abs(t.y) > 0.99) discard; t = t * 0.5 + 0.5; vec4 m = texture(uParts, vec2((v2.z + t.x) / 8.0, 1.0 - (v2.w + t.y) / 2.0), -0.6); if (m.a < 0.03) discard; m.rgb /= m.a;
    float k = max(1.0 - m.b, 0.02), two = clamp(m.r / k, 0.0, 1.0), lt = clamp(m.g / k / 0.6, 0.45, 1.55); vec3 base = mix(rgb(v4.x), rgb(v4.y), two); base = lt < 1.0 ? base * mix(vec3(0.7, 0.62, 0.8), vec3(1.0), (lt - 0.45) / 0.55) : mix(base, vec3(1.0, 0.98, 0.92), (lt - 1.0) * 0.9); o = vec4(mix(base, INKC, smoothstep(0.25, 0.75, m.b)) * uTint * m.a, m.a); return; }
  if (vK < 0.5) { // a limb of three points, three colours along it
    float t1, t2, a = cap(vP, v1.xy, v1.zw, v3.x, v3.y, t1), b = cap(vP, v1.zw, v2.xy, v3.y, v3.z, t2); d = min(a, b); float s = a < b ? t1 * 0.5 : 0.5 + t2 * 0.5; rr = a < b ? mix(v3.x, v3.y, t1) : mix(v3.y, v3.z, t2); fz = 1.0;
    c = s < v5.x ? rgb(v4.x) : s < v5.y ? rgb(v4.y) : rgb(v4.z); float l1 = length(v1.zw - v1.xy) + length(v2.xy - v1.zw); if (v5.w > 0.5) hem = max(AA(abs(s - v5.x) * l1 - lw * 0.55), AA(abs(s - v5.y) * l1 - lw * 0.55));
    vec2 q = vP + off * v3.y; sh = AA(min(cap(q, v1.xy, v1.zw, v3.x, v3.y, t1), cap(q, v1.zw, v2.xy, v3.y, v3.z, t2)));
  } else if (vK < 1.5) { // the shirt
    rr = 0.17;
    vec2 H = (v2.xy + v2.zw) * 0.5, S = (v1.xy + v1.zw) * 0.5, ax = S - H; float h = max(length(ax), 0.05); ax /= h; vec2 sd = vec2(ax.y, -ax.x); float r = v3.x;
    d = quad(vP, v1.xy, v1.zw, v2.xy, v2.zw) - r; d = smin(d, length(vP - S - ax * 0.035) - r * 1.15, 0.12); vec2 bl = H + ax * h * 0.34 + sd * v3.z; d = smin(d, length(vP - bl) - v3.y, 0.16); { float hy = dot(vP - H, ax) + 0.05; d = max(d, -hy); hem = max(hem, AA(abs(hy - 0.026) - lw * 0.3) * 0.45); }
    vec2 q = vP - H; float v = dot(q, ax) / h, w = mix(length(v2.xy - v2.zw), length(v1.xy - v1.zw), clamp(v, 0.0, 1.0)) * 0.5 + r, u = clamp((dot(q, sd) - v3.z * 0.5) / w, -0.999, 0.999), an = asin(u), be = an - v3.w; // the angle round the body: 0 is the chest
    own = normalize(vec3(sd * u * 0.92 + ax * (smoothstep(0.62, 1.12, v) * 0.75 - smoothstep(0.25, -0.1, v) * 0.22), sqrt(max(0.05, 1.0 - u * u * 0.9)))); float A = floor(v5.x + 0.5), k = 0.0, edge = 0.0; float hv = v * 1.0;
    if (A < 0.5) k = 0.0; else if (A < 1.5) k = step(0.0, sin(be * 5.0 + 1.5708)); else if (A < 2.5) k = step(0.72, sin(be * 9.0 + 1.5708)); else if (A < 3.5) k = step(0.0, sin(hv * 14.0)); else if (A < 4.5) k = step(0.0, sin(be)); else if (A < 5.5) { float bb = atan(sin(be), cos(be)); k = step(abs((hv - 0.5) - bb * 0.42), 0.13); } else if (A < 6.5) k = 0.0; else if (A < 7.5) { float bb = abs(atan(sin(be), cos(be))); bb = min(bb, 3.1416 - bb); k = step(abs(hv - 0.52 - bb * 0.35), 0.1); } else if (A < 8.5) k = step(0.0, sin(be * 5.0) * sin(hv * 16.0)); else if (A < 10.5) { float bb = abs(atan(sin(be), cos(be))); bb = min(bb, 3.1416 - bb); k = step(bb, 0.3); if (A > 9.5) edge = step(bb, 0.44) - k; } else if (A < 11.5) k = smoothstep(0.8, 0.02, v); else k = step(0.42, sin(be * 9.0 + hv * 15.0) * sin(be * 9.0 - hv * 15.0));
    c = mix(mix(rgb(v4.x), rgb(v4.y), k), rgb(v4.z), edge); { float cl = length(vP - S - ax * (0.035 + r * 1.05)) - r * 0.92; if (cl < 0.0) c = rgb(v4.w); hem = max(hem, AA(abs(cl) - lw * 0.35) * 0.7); }
    float bk = atan(sin(be - 3.14159), cos(be - 3.14159)), nn = floor(v5.y + 0.5); vec2 nu = vec2(bk * w / 0.36 + 0.5, (v * h - h * 0.36) / 0.36); float fr = atan(sin(be + 0.42), cos(be + 0.42)); vec2 nf = vec2(fr * w / 0.13 + 0.5, (v * h - h * 0.62) / 0.13);
    if (nn > 0.5) { vec2 cell = vec2(mod(nn, 10.0), 9.0 - floor(nn / 10.0)); if (nu.x > 0.0 && nu.x < 1.0 && nu.y > 0.0 && nu.y < 1.0) c = mix(c, rgb(v4.z), textureLod(uNum, (cell + nu) / 10.0, clamp(log2(px * 710.0), 0.0, 5.0)).a); if (nf.x > 0.0 && nf.x < 1.0 && nf.y > 0.0 && nf.y < 1.0) c = mix(c, rgb(v4.z), textureLod(uNum, (cell + nf) / 10.0, clamp(log2(px * 1970.0), 0.0, 5.0)).a); }
    float cr = atan(sin(be - 0.42), cos(be - 0.42)); if (v5.z > 0.5) { vec2 cu = vec2(cr * w, v * h - h * 0.74) / 0.118 + 0.5; if (cu.x > 0.0 && cu.x < 1.0 && cu.y > 0.0 && cu.y < 1.0) { vec4 m = textureLod(uCrest, vec2((mod(v5.z, 4.0) + cu.x) / 4.0, 1.0 - (floor(v5.z / 4.0) + 1.0 - cu.y) / 4.0), clamp(log2(px * 2170.0) - 0.4, 0.0, 4.0)); c = c * (1.0 - m.a) + m.rgb; } }
    else c = mix(c, rgb(v4.w), AA(length(vec2(cr * w, v * h - h * 0.75)) - 0.034));
    vec2 q2 = vP + vec2(0.055, -0.02); sh = AA(min(quad(q2, v1.xy, v1.zw, v2.xy, v2.zw) - r, length(q2 - S - ax * 0.03) - r * 1.4));
  } else if (vK < 2.5) { // a head from the sheet
    vec2 q = vP - v1.xy, up = v1.zw; vec2 rt = vec2(up.y, -up.x) * v5.z; vec2 uv = vec2(dot(q, rt), dot(q, up)); uv = uv * 0.5 + 0.5; if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard; vec2 st = v3.xy + uv * v3.zw;
    vec4 t = v5.w > 0.5 ? texture(uHi, st) : texture(uHeads, st, -0.45); if (t.a < 0.02) discard; vec3 cc = t.rgb / max(t.a, 0.001); o = vec4(mix(cc * uTint, vec3(1.0), uFlash * 0.0) * t.a, t.a); return;
  } else if (vK < 3.5) { d = cloth(vP, v1.xy, v1.zw, v3.x, v3.y); { vec2 ax = normalize(v1.zw - v1.xy + vec2(1e-5)), sd = vec2(-ax.y, ax.x); float yy = dot(vP - v1.xy, ax), l0 = max(length(v1.zw - v1.xy), 1e-4), u = clamp(dot(vP - v1.xy, sd) / mix(v3.x, v3.y, clamp(yy / l0, 0.0, 1.0)), -0.98, 0.98); own = normalize(vec3(sd * u - ax * smoothstep(v3.x, -v3.x, yy) * 0.6, sqrt(1.0 - u * u))); ln = v5.x > 0.5 ? smoothstep(0.1 * v3.x, 1.5 * v3.x, yy) : 1.0; } c = rgb(v4.x); float l = length(v1.zw - v1.xy), y = dot(vP - v1.xy, (v1.zw - v1.xy) / max(l, 1e-4)); if (l - y < 0.032) { c = rgb(v4.y); hem = AA(abs(l - y - 0.032) - lw * 0.4) * 0.6; } vec2 q = vP + off * v3.y; sh = AA(cloth(q, v1.xy, v1.zw, v3.x, v3.y));
  } else if (vK < 4.5) { float t; d = cap(vP, v1.xy, v1.zw, v3.x, v3.y, t); rr = mix(v3.x, v3.y, t); c = rgb(v4.x); if (v5.x > 0.0 && vP.y < min(v1.y, v1.w) - v5.x) c = rgb(v4.y); vec2 q = vP + off * v3.x; sh = AA(cap(q, v1.xy, v1.zw, v3.x, v3.y, t));
  } else if (vK < 5.5) { // the ball
    rr = v3.x; vec2 q = (vP - v1.xy) / v3.x; float l = dot(q, q); d = (sqrt(l) - 1.0) * v3.x; vec3 n = vec3(q, sqrt(max(0.0, 1.0 - l))); vec4 qt = v2; n = n + 2.0 * cross(qt.xyz, cross(qt.xyz, n) + qt.w * n); vec3 m = abs(n); const float g = 0.850651, s = 0.525731; float a = max(max(m.y * g + m.x * s, m.z * g + m.y * s), m.x * g + m.z * s); c = mix(rgb(v4.x), rgb(v4.y), AA((0.925 - a) * v3.x)); sh = AA(length(vP - v1.xy + vec2(0.3, -0.34) * v3.x) - v3.x); 
  } else if (vK < 6.5) { float t1, t2; d = min(min(cap(vP, v1.zw, v2.xy, v3.y, v3.z, t2), min(cap(vP, v1.xy, v4.xy, v3.x, v3.x * 1.25, t1), cap(vP, v4.xy, v1.zw, v3.x * 1.25, v3.y * 0.8, t1))), min(cap(vP, v2.zw, v4.zw, v3.x, v3.x * 1.25, t1), cap(vP, v4.zw, v1.zw, v3.x * 1.25, v3.y * 0.8, t1))); float a = clamp(0.5 - d / max(px * 1.2, v5.y), 0.0, 1.0) * v5.x; o = vec4(vec3(0.03, 0.05, 0.09) * a, a); return;
  } else { vec2 q = vP - v1.xy; float s = v3.x; q.y += s * 0.3; float t = max(abs(q.x) * 0.866 + (-q.y) * 0.5 - s * 0.35, q.y - s * 0.6); t = max(abs(q.x) * 0.9 - (q.y + s) * 0.5, q.y - s * 0.45); d = t; c = rgb(v4.x); }
  if (vK > 6.5) { float a = AA(d - lw); if (a < 0.01) discard; c = mix(c, INKC, 1.0 - AA(d)); o = vec4(c * uTint * a, a); return; }
  // round it: how deep inside the edge a point is says which way the surface looks there
  float a = AA(d); vec2 gr = vec2(dFdx(d), dFdy(d)) / px; if (a < 0.01) discard; float e = clamp(-d / rr, 0.0, 1.0), k1 = 1.0 - e; vec3 n = own.z > 0.0 ? own : normalize(vec3(gr * k1, sqrt(max(0.02, 1.0 - k1 * k1))));
  if (vK > 0.5 && vK < 3.6 && px < 0.02) { float w1 = sin(vP.x * 34.0 + vP.y * 21.0 + sin(vP.y * 17.0) * 1.6), w2 = sin(vP.x * -23.0 + vP.y * 41.0 + sin(vP.x * 19.0) * 1.3); n = normalize(n + vec3(w1 * 0.10, w2 * 0.10, 0.0) * smoothstep(0.02, 0.004, px)); }
  float key = dot(n, normalize(vec3(-0.46, 0.6, 0.66))), lit = 0.6 + 0.62 * smoothstep(-0.3, 0.9, key), f = 1.0 - n.z; if (fz > 0.5) c = mix(c, sqrt(c), 0.28); c *= lit; c *= mix(vec3(0.92, 0.94, 1.08), vec3(1.04, 1.01, 0.96), smoothstep(-0.2, 0.7, key));
  c += (vec3(0.26, 0.34, 0.5) * max(0.0, dot(n, normalize(vec3(-0.92, 0.25, -0.1)))) + vec3(0.46, 0.42, 0.36) * max(0.0, dot(n, normalize(vec3(0.92, 0.35, -0.1))))) * f * f * (0.3 + c); if (vK > 3.5) c += pow(max(0.0, dot(n, normalize(vec3(-0.26, 0.36, 0.9)))), vK > 4.5 ? 30.0 : 44.0) * 0.32;
  if (fz > 0.5 && px < 0.012) { float g1 = fract(sin(dot(floor(vP * 190.0), vec2(12.9898, 78.233))) * 43758.5453); c *= 0.93 + 0.12 * g1; }
  c = mix(c, c * 0.42, hem * 0.75); c *= mix(own.z > 0.0 ? 1.0 - 0.26 * ln : 0.58, 1.0, smoothstep(0.0, max(uLine, px * 1.6), -d)); o = vec4(c * uTint * a, a);
}`;

/** numbers 0 to 99, ten by ten */
function numberSheet() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = 102.4;
  for (let n = 1; n < 100; n++) { g.save(); g.translate((n % 10 + 0.5) * s, (Math.floor(n / 10) + 0.54) * s); g.scale(n > 9 ? 0.92 : 1.05, 1.0); g.font = '700 104px "DIN Condensed", "Arial Narrow", Impact, sans-serif'; g.fillText(String(n), 0, 6); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
}
const TAILS = { // back, up at the middle, back, up at the tip, three radii, colours (a b c), cuts
  long: [0.12, -0.12, 0.1, -0.55, 0.05, 0.075, 0.03, 'c', 'c', 'c', 0, 0], ring: [0.26, 0.02, 0.34, 0.34, 0.055, 0.085, 0.05, 'a', 'c', 'a', 0.42, 0.66], bird: [0.1, -0.08, 0.2, -0.3, 0.08, 0.1, 0.05, 'a', 'a', 'c', 0, 0.8], bush: [0.24, -0.06, 0.42, 0.16, 0.05, 0.12, 0.03, 'a', 'a', 'b', 0, 0.78],
  thin: [0.24, -0.2, 0.52, -0.1, 0.026, 0.02, 0.01, 'b', 'b', 'b', 0, 0], flat: [0.14, -0.24, 0.24, -0.5, 0.055, 0.12, 0.12, 'c', 'c', 'c', 0, 0], skunk: [0.24, 0.16, 0.16, 0.6, 0.07, 0.14, 0.1, 'a', 'b', 'b', 0.2, 1], puff: [0.05, 0.02, 0.08, 0.03, 0.06, 0.085, 0.07, 'b', 'b', 'b', 0, 0],
  croc: [0.28, -0.28, 0.66, -0.52, 0.12, 0.085, 0.02, 'a', 'a', 'c', 0, 0.75], curl: [0.06, 0.06, 0.09, 0.14, 0.03, 0.035, 0.03, 'a', 'a', 'a', 0, 0], cat: [0.26, -0.12, 0.34, 0.38, 0.032, 0.03, 0.03, 'a', 'a', 'c', 0, 0.8], fish: [0.16, -0.16, 0.3, -0.42, 0.06, 0.035, 0.11, 'a', 'c', 'c', 0.3, 1],
  grab: [0.2, -0.13, 0.4, -0.1, 0.036, 0.034, 0.032, 'a', 'a', 'a', 0, 0, [0.58, 0.02, 0.6, 0.24, 0.5, 0.36, 0.38, 0.3]], hang: [0.26, -0.18, 0.44, -0.62, 0.028, 0.03, 0.03, 'a', 'a', 'c', 0, 0.9], plume: [0.26, -0.16, 0.42, -0.6, 0.03, 0.05, 0.085, 'a', 'c', 'c', 0.45, 1], // the monkeys': one that holds on, one that hangs, a white brush
  thick: [0.2, -0.22, 0.48, -0.36, 0.08, 0.06, 0.025, 'a', 'a', 'a', 0, 0], tuft: [0.1, -0.2, 0.13, -0.5, 0.022, 0.018, 0.05, 'a', 'a', 'c', 0, 0.82], stub: [0.04, 0.02, 0.07, 0.05, 0.05, 0.055, 0.04, 'a', 'a', 'a', 0, 0], flip: [0.12, -0.12, 0.26, -0.2, 0.06, 0.05, 0.08, 'a', 'c', 'c', 0.4, 1],
};
const SH = new Float64Array(12), SQ6 = new Float64Array(18);
const STILL = { x: 0.3, y: 0.2, z: 0.1, w: 0.927 }, VX = new Float64Array(NJ), VY = new Float64Array(NJ), VD = new Float64Array(NJ), T3 = new Float64Array(6);

export class Figures {
  constructor(renderer) {
    this.renderer = renderer; this.n = 0; this.sheets = new Map(); this.free = 0;
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.arr = new Float32Array(MAX * F); this.buf = new THREE.InstancedInterleavedBuffer(this.arr, F, 1); this.buf.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 6; i++) g.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)); g.instanceCount = 0;
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 8; this.heads = this.tex(this.cv); this.hiCv = document.createElement('canvas'); this.hiCv.width = 2048; this.hiCv.height = 1024; this.hi = this.tex(this.hiCv, false); this.hiKey = []; this.hiWho = []; this.turns = 0;
    this.u = { uHeads: { value: this.heads }, uHi: { value: this.hi }, uNum: { value: numberSheet() }, uParts: { value: this.tex(partSheet(256)) }, uCrest: { value: this.tex(CREST) }, uTint: { value: new THREE.Color(1, 1, 1) }, uRim: { value: new THREE.Vector4(0, 0, 0, 0) }, uLine: { value: 0.017 }, uFlash: { value: 0 } };
    onCrests(() => { this.u.uCrest.value.needsUpdate = true; });
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: true, side: THREE.DoubleSide }); this.mat.depthFunc = THREE.LessEqualDepth;
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.matrixAutoUpdate = false;
    // shadows: the same shapes, before everything that stands
    const g2 = this.sgeo = new THREE.InstancedBufferGeometry(); g2.setAttribute('position', g.attributes.position); g2.setIndex(g.index); this.sarr = new Float32Array(400 * F); this.sbuf = new THREE.InstancedInterleavedBuffer(this.sarr, F, 1); for (let i = 0; i < 6; i++) g2.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(this.sbuf, 4, i * 4)); g2.instanceCount = 0;
    this.smat = this.mat.clone(); this.smat.uniforms = this.u; this.smat.depthTest = false; this.smat.depthWrite = false; this.shadow = new THREE.Mesh(g2, this.smat); this.shadow.frustumCulled = false; this.shadow.renderOrder = 2; this.sn = 0; this.lights = [[0.5, -0.35, 0.3]];
  }
  tex(cv, mip = true) { const t = new THREE.CanvasTexture(cv); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; return t; }
  lookKey(l) { return l.sp + (l.coat || 0) + (l.style || '') + (l.tint || ''); }

  /** draw the heads of everybody who may play, a few at a time. looks: a list, step: called between batches */
  async bake(looks, step) {
    this.sheets.clear(); const need = [...new Map(looks.map((l) => [this.lookKey(l), l])).values()], per = SHEET / CELL; let i = 0; if (this.cv.width !== SHEET) { this.cv.width = this.cv.height = SHEET; } const g = this.cv.getContext('2d'); g.clearRect(0, 0, SHEET, SHEET);
    let t0 = performance.now(); for (const l of need) { const at = {}, T = []; for (let m = 0; m < MOODS.length; m++) for (let y = 0; y < HEAD_YAWS; y++) { if (m && y > 5) { at[m * 16 + y] = at[y]; continue; } if (i >= per * per) { at[m * 16 + y] = at[Math.min(y, 5)] ?? 0; continue; } T.push({ look: l, yaw: y / (HEAD_YAWS - 1) * Math.PI, mood: MOODS[m], x: (i % per) * CELL, y: Math.floor(i / per) * CELL }); at[m * 16 + y] = i++; } tiles(g, T, CELL, 0.2); this.sheets.set(this.lookKey(l), at); if (step && performance.now() - t0 > 12) { await step(this.sheets.size / need.length); t0 = performance.now(); } }
    this.heads.dispose(); this.heads.needsUpdate = true; this.renderer.initTexture?.(this.heads);
  }
  /** a sharp head for somebody the camera is close to: slot 0..7, redrawn only when it turns */
  sharp(slot, look, yaw, mood, pitch) {
    const st = Math.round(yaw / (Math.PI / 24)), who = this.lookKey(look), k = who + st + mood + Math.round(pitch * 8); if (this.hiKey[slot] !== k) { const same = this.hiWho[slot] === who; if (this.sheets.size) { if (!ask(look, mood, true)) return same ? slot : -1; if (this.turns > 1 && same) return slot; } /* still growing, or enough heads turned for one picture: the old one will do for a moment */ this.turns++; this.hiWho[slot] = who; this.hiKey[slot] = k; const g = this.hiCv.getContext('2d'), cx = (slot % 4) * 512, cy = (slot >> 2) * 512; g.clearRect(cx, cy, 512, 512); g.save(); g.beginPath(); g.rect(cx, cy, 512, 512); g.clip(); g.translate(cx + 256, cy + 512 * HCY); drawHead(g, look, st * Math.PI / 24, { s: 256 / HR, pitch: Math.round(pitch * 8) / 8, mood }); g.restore(); this.hi.needsUpdate = true; }
    return slot;
  }
  /** while it loads: the sharp heads of the ones the camera meets first */
  async warm(looks, step) { for (const l of looks) ask(l, 'calm'); for (let i = 0; i < 90 && busy(); i++) { growOn(14); await step?.(1); } }
  /** somebody will be close to the camera soon */
  soon(look, mood) { if (this.sheets.size) ask(look, mood); }
  begin(camera) { this.turns = 0; if (this.sheets.size) growOn(4.5); this.n = this.sn = 0; this.cam = camera; camera.updateMatrixWorld(); this.V = camera.matrixWorldInverse.elements; this.q = this.q || []; this.q.length = 0; const e = camera.matrixWorld.elements; this.cx = e[12]; this.cy = e[13]; this.cz = e[14]; this.ortho = !!camera.isOrthographicCamera; this.fx = e[8]; this.fz = e[10]; }
  /** queue one, painted by depth at end(). o: {kit, num, mood, gk, time, slot, boot, tag} */
  man(look, Jt, x, y, z, yaw, o) { const V = this.V; this.q.push({ d: V[2] * x + V[6] * (y + 0.1) + V[10] * z + V[14], look, Jt, x, y, z, yaw, o }); }
  ball(x, y, z, r, quat, c1, c2, bias = 0) { const V = this.V; this.q.push({ d: V[2] * x + V[6] * y + V[10] * z + V[14] + bias, ball: 1, x, y, z, r, quat, c1, c2, bias }); }
  /** a scarf: three points and how wide. e: a width for each point, for a kite or a paper plane */
  rag(p, q, r, w, c1, c2, bias = 0, e = null) { const V = this.V; this.q.push({ d: V[2] * q[0] + V[6] * q[1] + V[10] * q[2] + V[14] + 0.05 + bias, rag: [p, q, r], w, c1, c2, bias, e }); }
  /** a flat thing with four corners, one after the other. how: 1 two colours along the diagonal, 2 top and bottom. lit: a little lighter or darker */
  flat(a, b, c, d, c1, c2, bias = 0, how = 0, lit = 0, r = 0.006) { const V = this.V, m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4); this.q.push({ d: V[2] * m[0] + V[6] * m[1] + V[10] * m[2] + V[14] + 0.05 + bias, flat: [a, b, c, d], m, c1, c2, bias, how, lit, r }); }
  /** what somebody holds: [three points, how wide, colour, second colour, how much nearer, a width for each point] or {ball, r, c1, c2, near} or {four: corners, c1, c2, near, how, lit} */
  things(L) { for (const t of L) if (t.ball) this.ball(...t.ball, t.r, STILL, t.c1, t.c2 || t.c1, t.near || 0); else if (t.four) this.flat(...t.four, t.c1, t.c2 || t.c1, t.near || 0, t.how || 0, t.lit || 0, t.r); else this.rag(t[0], t[1], t[2], t[3], t[4], t[5] || t[4], t[6] || 0, t[7]); }
  mark(x, y, z, s, c) { const V = this.V; this.q.push({ d: V[2] * x + V[6] * y + V[10] * z + V[14] + 0.3, tri: 1, x, y, z, s, c }); }

  put(kind, ax, ay, bx, by, cx, cy, dx, dy, r1, r2, r3, w, c1, c2, c3, c4, e1, e2, e3, e4) {
    if (this.n >= MAX) return; const a = this.arr, i = this.n++ * F; a[i] = this.ax; a[i + 1] = this.ay; a[i + 2] = this.az; a[i + 3] = kind; a[i + 4] = ax; a[i + 5] = ay; a[i + 6] = bx; a[i + 7] = by; a[i + 8] = cx; a[i + 9] = cy; a[i + 10] = dx; a[i + 11] = dy; a[i + 12] = r1; a[i + 13] = r2; a[i + 14] = r3; a[i + 15] = w; a[i + 16] = c1; a[i + 17] = c2; a[i + 18] = c3; a[i + 19] = c4; a[i + 20] = e1; a[i + 21] = e2; a[i + 22] = e3; a[i + 23] = e4;
  }
  limb(a, b, c, ra, rb, rc, c1, c2, c3, t1, t2, hem) { this.put(0, VX[a], VY[a], VX[b], VY[b], VX[c], VY[c], VX[a], VY[a], ra, rb, rc, 0, c1, c2, c3, 0, t1, t2, 0, hem); }
  end() {
    this.q.sort((a, b) => a.d - b.d); for (const it of this.q) it.ball ? this._ball(it) : it.tri ? this._tri(it) : it.rag ? this._rag(it) : it.flat ? this._flat(it) : this._man(it);
    this.geo.instanceCount = this.n; this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * F); this.buf.needsUpdate = true; this.sgeo.instanceCount = this.sn; this.sbuf.clearUpdateRanges(); this.sbuf.addUpdateRange(0, this.sn * F); this.sbuf.needsUpdate = true;
  }
  _view(x, y, z) { const V = this.V; T3[0] = V[0] * x + V[4] * y + V[8] * z + V[12]; T3[1] = V[1] * x + V[5] * y + V[9] * z + V[13]; T3[2] = V[2] * x + V[6] * y + V[10] * z + V[14]; return T3; }
  /** what the lights throw on the grass: both feet, both knees, the hips and the head, so the shadow is tied to the boots. Q: six points x h z, rf rp rh: how thick */
  _shade(Q, rf, rp, rh, al) {
    for (const [lx, lz, a] of this.lights) { if (this.sn >= 398) return; let n = -1e9, Z = 0; const O = SH; for (let i = 0; i < 6; i++) { const h = Math.max(0, Q[i * 3 + 1]), v = this._view(Q[i * 3] + lx * h, 0.02, Q[i * 3 + 2] + lz * h); if (!i) Z = v[2]; if (v[2] > n) n = v[2]; const k = this.ortho || !i ? 1 : Z / v[2]; O[i * 2] = v[0] * k; O[i * 2 + 1] = v[1] * k; } const fade = this.ortho ? 1 : Math.min(1, (-n - 0.7) / 1.1); if (fade <= 0) continue;
      const s = this.sarr, i = this.sn++ * F; s[i] = O[0]; s[i + 1] = O[1]; s[i + 2] = Z; s[i + 3] = 6; const at = (j, k) => { s[i + j] = O[k * 2] - O[0]; s[i + j + 1] = O[k * 2 + 1] - O[1]; }; s[i + 4] = s[i + 5] = 0; at(6, 4); at(8, 5); at(10, 1); at(16, 2); at(18, 3); s[i + 12] = rf; s[i + 13] = rp; s[i + 14] = rh; s[i + 15] = 0; s[i + 20] = a * al * fade; s[i + 21] = 0.035; }
  }
  _shadow(px, pz, h1, x2, z2, h2, x3, z3, h3, r1, r2, r3, al) { SQ6[0] = SQ6[3] = SQ6[6] = SQ6[9] = px; SQ6[1] = SQ6[4] = SQ6[7] = SQ6[10] = h1; SQ6[2] = SQ6[5] = SQ6[8] = SQ6[11] = pz; SQ6[12] = x2; SQ6[13] = h2; SQ6[14] = z2; SQ6[15] = x3; SQ6[16] = h3; SQ6[17] = z3; this._shade(SQ6, r1, r2, r3, al); }
  _ball(b) { const v = this._view(b.x, b.y, b.z); if (b.bias) { const k = this.ortho ? 1 : (v[2] + b.bias) / v[2]; v[0] *= k; v[1] *= k; v[2] += b.bias; } this.ax = v[0]; this.ay = v[1]; this.az = v[2]; const q = b.quat; const k = this.ortho ? 1 : Math.max(1, -v[2] / 60); this.put(5, 0, 0, 0, 0, q.x, q.y, q.z, q.w, b.r * k, 0, 0, 0, col(b.c1), col(b.c2), 0, 0, 0, 0, 0, 0); if (b.y < 2.2 || b.r > 0.1) this._shadow(b.x, b.z, b.y - b.r, b.x, b.z, b.y, b.x, b.z, b.y + b.r, b.r * 0.9, b.r * 1.05, b.r * 0.9, Math.max(0.35, 1.25 - b.y * 0.12)); }
  _rag(b) { const [p, q, r] = b.rag, v = [...this._view(...q)]; if (b.bias) { const k = this.ortho ? 1 : (v[2] + b.bias) / v[2]; v[0] *= k; v[1] *= k; v[2] += b.bias; } this.ax = v[0]; this.ay = v[1]; this.az = v[2]; const at = (o) => { const u = this._view(...o), k = this.ortho ? 1 : v[2] / u[2]; return [u[0] * k - v[0], u[1] * k - v[1]]; }, a = at(p), c = at(r); this.put(0, a[0], a[1], 0, 0, c[0], c[1], a[0], a[1], b.e ? b.e[0] : b.w * 0.8, b.e ? b.e[1] : b.w, b.e ? b.e[2] : b.w * 1.1, 0, col(b.c1), col(b.c2), col(b.c1), 0, 0.4, 0.7, 0, 0); }
  _flat(b) { const v = [...this._view(...b.m)]; if (b.bias) { const k = this.ortho ? 1 : (v[2] + b.bias) / v[2]; v[0] *= k; v[1] *= k; v[2] += b.bias; } this.ax = v[0]; this.ay = v[1]; this.az = v[2]; const p = b.flat.map((o) => { const u = this._view(...o), k = this.ortho ? 1 : v[2] / u[2]; return [u[0] * k - v[0], u[1] * k - v[1]]; }); this.put(9, ...p[0], ...p[1], ...p[2], ...p[3], b.r, 0, 0, 0, col(b.c1), col(b.c2), 0, 0, b.how, b.lit, 0, 0); }
  _tri(b) { const v = this._view(b.x, b.y, b.z); this.ax = v[0]; this.ay = v[1]; this.az = v[2]; this.put(7, 0, 0, 0, 0, 0, 0, 0, 0, b.s, 0, 0, 0, col(b.c), 0, 0, 0, 0, 0, 0, 0); }
  _man(m) {
    const { look, Jt, x, y, z, o } = m, S = SPECIES[look.sp] || SPECIES.fox, k = look._k || (look._k = coatOf(look)), kit = o.kit, V = this.V, B = 0.82 + S.build * 0.18, G = 0.72 + S.build * 0.28; let v = this._view(x, y + 0.9, z); const X0 = v[0], Y0 = v[1], Z0 = v[2]; this.ax = X0; this.ay = Y0; this.az = v = this._view(x, y + 0.15, z)[2]; const zf = this.az, persp = !this.ortho;
    for (let i = 0; i < NJ; i++) { const p = this._view(x + Jt[i * 3], y + Jt[i * 3 + 1], z + Jt[i * 3 + 2]), s = persp ? zf / p[2] : 1; VX[i] = p[0] * s - X0; VY[i] = p[1] * s - Y0; VD[i] = p[2]; }
    const cam = this.ortho ? Math.atan2(this.fx, this.fz) : Math.atan2(this.cx - x, this.cz - z); let rel = m.yaw - cam; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const fur = col(k.a), hand = o.gk ? col(o.glove || '#f2f2ee') : col(k[S.hand] || (S.hand[0] === '#' ? S.hand : k.a)), sleeve = kit.pattern === 'sleeves' ? col(kit.c2) : col(kit.c1), c1 = col(kit.c1), c2 = col(kit.c2), shorts = col(kit.shorts), socks = col(kit.socks), trim = col(kit.trim || kit.c2), bh = o.boot || '#f4f4f0', boot = col(bh), boot2 = col(parseInt(bh.slice(3, 5), 16) > 150 ? (kit.c1.toLowerCase() === '#ffffff' ? '#e8412c' : parseInt(kit.c1.slice(3, 5), 16) > 200 ? kit.num : kit.c1) : '#f7f3e6');
    const front = Math.cos(rel), dc = VD[J.chest];
    // the tail
    const T = TAILS[S.tail]; const tail = () => { if (!T) return; const bx = -Math.sin(m.yaw), bz = -Math.cos(m.yaw), t = o.time || 0, sw = o.wag ? Math.sin(t * 13) * 0.13 : Math.sin(t * 3 + x) * 0.05, px = x + Jt[J.bum * 3], py = y + Jt[J.bum * 3 + 1], pz = z + Jt[J.bum * 3 + 2], q = (b, u, s) => { const p = this._view(px + bx * b + bz * s, Math.max(0.05, py + u), pz + bz * b - bx * s), f = persp ? zf / p[2] : 1; return [p[0] * f - X0, p[1] * f - Y0]; }; const a = q(0, 0, 0), b = q(T[0], T[1], sw), c = q(T[2], T[3], sw * 2.2); this.put(0, a[0], a[1], b[0], b[1], c[0], c[1], a[0], a[1], T[4], T[5], T[6], 0, col(k[T[7]]), col(k[T[8]]), col(k[T[9]]), 0, T[10], T[11], 0, 0); if (T[12]) { let e = b, f = c; for (let i = 0; i < 8; i += 4) { const w = q(T[12][i], T[12][i + 1], sw * (2.6 + i * 0.2)), v = q(T[12][i + 2], T[12][i + 3], sw * (3 + i * 0.2)), r = T[6] * (i ? 0.88 : 1); this.put(0, f[0], f[1], w[0], w[1], v[0], v[1], e[0], e[1], r, r * 0.94, r * 0.88, 0, col(k[T[7]]), col(k[T[8]]), col(k[T[9]]), 0, 0, 0, 0, 0); e = w; f = v; } } };
    const leg = (L) => { const h = L ? J.hiL : J.hiR, r = 0.068 * G; this.limb(h, h + 1, h + 2, r * 1.15, r, r * 0.78, fur, fur, socks, 0, 0.62, 1);
      { // the boot is a drawing: from the side, or from the front or behind when the toes point at us or away
        const ax = VX[h + 2], ay = VY[h + 2], sx = VX[h + 1] - ax, sy = VY[h + 1] - ay, sl = Math.hypot(sx, sy) || 1e-4, q = (k) => Math.hypot(Jt[(h + k) * 3] - Jt[(h + 2) * 3], Jt[(h + k) * 3 + 1] - Jt[(h + 2) * 3 + 1], Jt[(h + k) * 3 + 2] - Jt[(h + 2) * 3 + 2]) || 0.17, hl = 0.06 * sl / q(1), real = q(3);
        const fx = VX[h + 3] - ax + sx / sl * hl, fy = VY[h + 3] - ay + sy / sl * hl, fl = Math.hypot(fx, fy) || 1e-4, k = fl / real, u = 0.185 * (0.7 + G * 0.3); // along the sole: the heel sits below the ankle
        if (k > 0.5) { let dx = -fy / fl, dy = fx / fl; if (dx * sx + dy * sy > 0) { dx = -dx; dy = -dy; } const mir = -dy * fx + dx * fy > 0 ? 1 : -1, w = u * Math.min(1, 0.45 + k * 0.6) * mir, rx = -dy, ry = dx; this.put(8, ax + rx * w * 0.42 - dx * u * 0.02, ay + ry * w * 0.42 - dy * u * 0.02, dx, dy, w, u, 4 + ((o.num || 0) + (look.coat || 0)) % 3, L ? 0 : 1, u * 1.42, 0, 0, 0, boot, boot2, 0, 0, 0, 0, 0, 0); }
        else { const dx = -sx / sl, dy = -sy / sl; this.put(8, ax + dx * u * 0.1, ay + dy * u * 0.1, dx, dy, u * (L ? 1 : -1), u, 7, VD[h + 3] < VD[h + 2] - 0.02 ? 1 : 0, u * 1.42, 0, 0, 0, boot, boot2, 0, 0, 0, 0, 0, 0); } }
      const kx = VX[h + 1] - VX[h], ky = VY[h + 1] - VY[h]; this.put(3, VX[h], VY[h], VX[h] + kx * 0.72, VY[h] + ky * 0.72, VX[h], VY[h], VX[h], VY[h], 0.092 * G, 0.106 * G, 0, 0, shorts, kit.shorts2 ? col(kit.shorts2) : shorts, 0, 0, 0, 0, 0, 0); };
    // an arm: all of it, or the upper half (1) and the forearm with the hand (2) at two moments, when the body is between them
    const arm = (L, half) => { const h = L ? J.shL : J.shR, r = 0.05 * G, fc = o.gk ? sleeve : fur; const sl = () => { const ex = VX[h + 1] - VX[h], ey = VY[h + 1] - VY[h], f = 0.8; this.put(3, VX[h], VY[h], VX[h] + ex * f, VY[h] + ey * f, VX[h], VY[h], VX[h], VY[h], 0.058 * G, 0.073 * G, 0, 0, sleeve, trim, 0, 0, 1, 0, 0, 0); };
      if (half === 1) { this.put(4, VX[h], VY[h], VX[h + 1], VY[h + 1], 0, 0, 0, 0, r * 1.1, r * 0.95, 0, 0, fc, fc, 0, 0, 0, 0, 0, 0); sl(); return; }
      const fold = !half && VD[h + 2] > (VD[h] + VD[h + 1]) / 2 + 0.05 && Math.hypot(VX[h + 2] - VX[h] * 0.5 - VX[h + 1] * 0.5, VY[h + 2] - VY[h] * 0.5 - VY[h + 1] * 0.5) < 0.24 * G; if (fold) { this.put(4, VX[h], VY[h], VX[h + 1], VY[h + 1], 0, 0, 0, 0, r * 1.1, r * 0.95, 0, 0, fc, fc, 0, 0, 0, 0, 0, 0); sl(); }
      if (half === 2 || fold) this.put(4, VX[h + 1], VY[h + 1], VX[h + 2], VY[h + 2], 0, 0, 0, 0, r * 0.95, r * 0.75, 0, 0, fc, fc, 0, 0, 0, 0, 0, 0); else this.limb(h, h + 1, h + 2, r * 1.1, r * 0.95, r * 0.75, fc, fc, fc, 0, 1, 0);
      const hx = VX[h + 2] - VX[h + 1], hy = VY[h + 2] - VY[h + 1]; { const l = Math.hypot(hx, hy) || 1e-4, dx = hx / l, dy = hy / l, sg = (L ? 1 : -1) * (front >= 0 ? 1 : -1), u = (o.gk ? 0.15 : 0.122) * (0.8 + G * 0.2), up = VY[h + 2] > VY[h] - 0.05, cell = o.gk ? 3 : o.grip ? 2 : up ? 1 : ((o.num || 0) + (L ? 1 : 0)) % 3 === 1 ? 2 : 0; this.put(8, VX[h + 2] + dx * u * 0.62, VY[h + 2] + dy * u * 0.62, dx, dy, u * sg, u, cell, L ? 0 : 1, u * 1.42, 0, 0, 0, hand, o.gk ? trim : hand, 0, 0, 0, 0, 0, 0); }
      if (!half && !fold) sl(); };
    const key = (h) => (VD[h] + VD[h + 1] + VD[h + 2]) / 3, lA = key(J.hiL), rA = key(J.hiR), first = lA < rA;
    const hiKick = (h) => VD[h + 1] > VD[J.pel] + 0.24 && VY[h + 1] > VY[h] - 0.16;
    if (front > 0.05) tail();
    // what each half of each arm is in front of, and so when it is painted: 0 before the legs, 1 before the shirt, 2 before the head, 3 last
    const headBehind = VD[J.head] < dc - 0.1, lateL = hiKick(J.hiL), lateR = hiKick(J.hiR); body(Jt, S); let ex = V[2], ey = V[6], ez = V[10]; if (persp) { ex = this.cx - x; ey = this.cy - y - 1; ez = this.cz - z; const l = Math.hypot(ex, ey, ez); ex /= l; ey /= l; ez /= l; }
    const legOver = (h, a, b, k) => { let s = 0; for (let i = 0; i < 4; i++) { const t = i / 3 * k, px = VX[a] + (VX[b] - VX[a]) * t, py = VY[a] + (VY[b] - VY[a]) * t, d = VD[a] + (VD[b] - VD[a]) * t; for (let j = 0; j < 2; j++) { const qx = VX[h + j], qy = VY[h + j], gx = VX[h + j + 1] - qx, gy = VY[h + j + 1] - qy, u = Math.min(1, Math.max(0, ((px - qx) * gx + (py - qy) * gy) / (gx * gx + gy * gy || 1))), m = Math.hypot(px - qx - gx * u, py - qy - gy * u); s += Math.max(0, 0.17 * G - m) * (d - VD[h + j] - (VD[h + j + 1] - VD[h + j]) * u); } } return s; };
    const when = (h, up) => { const a = h + (up ? 0 : 1), b = a + 1, k = up ? 0.95 : 1.4, t = over(Jt, a * 3, b * 3, k, 0, ex, ey, ez), hd = up ? (headBehind ? 1 : over(Jt, a * 3, b * 3, k, 1, ex, ey, ez) + 0.01) : over(Jt, a * 3, b * 3, k, 1, ex, ey, ez), lg = up ? 0 : legOver(J.hiL, a, b, k) + legOver(J.hiR, a, b, k); return t < 0 ? (headBehind ? (hd > 0 && lg >= 0 ? 1 : 0) : lg > 0.0015 ? 1 : 0) : (lateL || lateR) && lg < -0.002 ? 1 : hd < 0 && !headBehind ? 2 : 3; };
    const uL = when(J.shL, 1), fL = when(J.shL, 0), uR = when(J.shR, 1), fR = when(J.shR, 0), cross = (() => { const a = J.elL, b = J.elR; let bd = 9, s = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const u = i / 4 * 1.4, w = j / 4 * 1.4, d = Math.hypot(VX[a] + (VX[a + 1] - VX[a]) * u - VX[b] - (VX[b + 1] - VX[b]) * w, VY[a] + (VY[a + 1] - VY[a]) * u - VY[b] - (VY[b + 1] - VY[b]) * w); if (d < bd) { bd = d; s = VD[a] + (VD[a + 1] - VD[a]) * u - VD[b] - (VD[b + 1] - VD[b]) * w; } } return s; })();
    const arms = (k) => { const P = (L, u, f) => { if (u === k && f === k) arm(L); else if (u === k) arm(L, 1); else if (f === k) arm(L, 2); }; const l = uL === k || fL === k, r = uR === k || fR === k; if (l && r && fL === k && fR === k) { const U = (L) => { if ((L ? uL : uR) === k) arm(L, 1); }; if (Math.abs(cross) < 0.3 && bdNear()) { const a = cross > 0; U(!a); U(a); arm(!a, 2); arm(a, 2); return; } } if (cross > 0) { if (r) P(false, uR, fR); if (l) P(true, uL, fL); } else { if (l) P(true, uL, fL); if (r) P(false, uR, fR); } };
    const bdNear = () => { const a = J.haL, b = J.haR, a1 = J.elL, b1 = J.elR, x0 = Math.max(Math.min(VX[a], VX[a1]), Math.min(VX[b], VX[b1])), x1 = Math.min(Math.max(VX[a], VX[a1]), Math.max(VX[b], VX[b1])), y0 = Math.max(Math.min(VY[a], VY[a1]), Math.min(VY[b], VY[b1])), y1 = Math.min(Math.max(VY[a], VY[a1]), Math.max(VY[b], VY[b1])); return x1 - x0 > -0.16 && y1 - y0 > -0.16; };
    arms(0); if (first) { if (!lateL) leg(true); if (!lateR) leg(false); } else { if (!lateR) leg(false); if (!lateL) leg(true); }
    // seat of the shorts
    { const px = VX[J.pel], py = VY[J.pel], ux = VX[J.chest] - px, uy = VY[J.chest] - py; this.put(4, VX[J.hiL] + ux * 0.06, VY[J.hiL] + uy * 0.06, VX[J.hiR] + ux * 0.06, VY[J.hiR] + uy * 0.06, 0, 0, 0, 0, 0.072 * G, 0.072 * G, 0, 0, shorts, shorts, 0, 0, 0, 0, 0, 0); this.arr[(this.n - 1) * F + 15] = 0; }
    if (headBehind) this._head(m, rel, S, k);
    else { this.put(4, VX[J.neck] - (VX[J.neck] - VX[J.chest]) * 0.3, VY[J.neck] - (VY[J.neck] - VY[J.chest]) * 0.3, VX[J.head], VY[J.head], 0, 0, 0, 0, 0.066 * G, 0.066 * G, 0, 0, look.sp === 'goose' ? col(k.c) : fur, fur, 0, 0, 0, 0, 0, 0); }
    arms(1);
    // the shirt: shoulders to hips, never crossed
    { let a = J.shL, b = J.shR, c = J.hiR, d = J.hiL; const flip = (VX[a] - VX[b]) * (VX[d] - VX[c]) + (VY[a] - VY[b]) * (VY[d] - VY[c]) < 0; if (flip) { const t = c; c = d; d = t; } const in_ = 0.26, mx = (VX[a] + VX[b]) / 2, my = (VY[a] + VY[b]) / 2, r = 0.078 * G, belly = Math.max(0, S.build - 0.98) * 0.3, bx = Math.sin(rel);
      this.put(1, VX[a] + (mx - VX[a]) * in_, VY[a] + (my - VY[a]) * in_ - 0.02, VX[b] + (mx - VX[b]) * in_, VY[b] + (my - VY[b]) * in_ - 0.02, VX[c] * 0.97 + VX[d] * 0.03 + (VX[J.chest] - VX[J.pel]) * 0.02, VY[c] * 0.97 + VY[d] * 0.03 + (VY[J.chest] - VY[J.pel]) * 0.02, VX[d] * 0.97 + VX[c] * 0.03 + (VX[J.chest] - VX[J.pel]) * 0.02, VY[d] * 0.97 + VY[c] * 0.03 + (VY[J.chest] - VY[J.pel]) * 0.02, r, 0.1 * G + belly * 0.2, belly * 0.3 * bx, rel, c1, c2, col(kit.num), trim, Math.max(0, PATTERNS.indexOf(kit.pattern)), o.num || 0, kit.crest ? SLOT.get(kit.crest) || 0 : 0, 0); }
    if (front <= 0.05) tail(); if (lateL) leg(true); if (lateR) leg(false);
    arms(2); if (!headBehind) this._head(m, rel, S, k); arms(3);
    if (!o.noShadow) { const q = SQ6, L6 = [J.anL, J.anR, J.knL, J.knR, J.pel, J.head]; for (let i = 0; i < 6; i++) { const j = L6[i] * 3; q[i * 3] = x + Jt[j]; q[i * 3 + 1] = y + Jt[j + 1] - (i < 2 ? 0.075 : 0); q[i * 3 + 2] = z + Jt[j + 2]; } this._shade(q, 0.072 * G, 0.17 * G, 0.16, 1); }
  }
  _sharp(m, ay, mood) { const pit = this.ortho ? 0.06 : Math.min(0.7, Math.max(0, Math.asin(Math.max(-1, Math.min(1, (this.cy - m.y - 1.6) / Math.hypot(this.cx - m.x, this.cy - 1.6, this.cz - m.z)))))); return this.sharp(m.o.slot, m.look, ay, mood, pit) >= 0; }
  _head(m, rel, S, k) {
    const { look, o } = m; let ux = VX[J.up] - VX[J.head], uy = VY[J.up] - VY[J.head]; const l = Math.hypot(ux, uy); if (l < 0.12) { ux = ux * 0.4; uy = 0.12; } const L = Math.hypot(ux, uy); ux /= L; uy /= L;
    let hy = rel + (o.look || 0); hy = Math.atan2(Math.sin(hy), Math.cos(hy)); const mir = hy < 0 ? -1 : 1, ay = Math.abs(hy), mood = o.mood || 'calm', nk = (S.neck || 0) * HU * 1.2, sz = HR * HU * (o.headScale || 1);
    const cy = (HCY - 0.5) * 2 * sz, cx = VX[J.head] + ux * (cy + nk), yy = VY[J.head] + uy * (cy + nk); let u0, v0, w, h, sharp = 0;
    if (o.slot !== undefined && this._sharp(m, ay, mood)) { u0 = (o.slot % 4) * 512 / 2048; v0 = 1 - ((o.slot >> 2) + 1) * 0.5; w = 0.25; h = 0.5; sharp = 1; }
    else { const at = this.sheets.get(this.lookKey(look)); if (!at) return; const per = SHEET / CELL, c = at[MOODS.indexOf(mood) * 16 + Math.min(HEAD_YAWS - 1, Math.round(ay / Math.PI * (HEAD_YAWS - 1)))], e = 1.5 / SHEET; u0 = (c % per) / per + e; v0 = 1 - (Math.floor(c / per) + 1) / per + e; w = h = 1 / per - 2 * e; }
    this.put(2, cx, yy, ux / sz, uy / sz, 0, 0, 0, sz * 1.42, u0, v0, w, h, 0, 0, 0, 0, 0, 0, mir, sharp);
  }
}
export const HR = 2.55, HCY = 0.56; // a head's cell: half its width in head units, and how far down its middle sits
export { SPECIES, INK, shade };
