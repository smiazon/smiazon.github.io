// The ground is not stored anywhere: a net of letters follows the eye, every one looks up what is under it and what light falls there.
import * as THREE from 'three';
import { QUAD, glyphMat, occMat, RAMP } from './glyph.js';
import { WU, PUD } from './water.js';
import { N, HALF, SEA, kindUniforms, mapTextures, H } from '../world/map.js';
const C = 236, R = 104, RINGS = 6, S0 = 0.125, ASP = 2.35;
const VS = PUD + /* glsl */`
uniform sampler2D uH; uniform usampler2D uKind; uniform vec3 uKA[16], uKB[16]; uniform int uKR[16]; uniform vec2 uKS[16]; uniform vec4 uFrame; uniform float uTurn; uniform vec2 uCen;
float ht(vec2 p) { return textureLod(uH, (p + ${HALF}.5) / ${N + 1}.0, 0.0).r; }
uniform vec3 uWhoC[3]; vec2 wuv(vec2 p) { return (p - uWO.xy) * uWO.z; }
/** what stands in still water: sky, clouds, every lamp upside down */
vec3 mirror(vec3 P, vec3 n, out float s) { vec3 V = normalize(cameraPosition - P), r = reflect(-V, n); vec2 cu = r.xz / max(r.y, 0.2); float cl = vn(cu * 3.0 + uTime * 0.05) * 0.6 + vn(cu * 8.0 - uTime * 0.04) * 0.4, fr = 0.32 + 0.68 * pow(1.0 - max(dot(n, V), 0.0), 2.0); vec3 c = (uAmb * (1.5 + cl * 0.9) + uSunC * (0.12 + 0.2 * cl)) * vec3(0.6, 0.86, 1.25) * (0.75 + fr); float q = pow(max(dot(r, uSun), 0.0), 140.0); c += uSunC * q * 2.2; { vec2 to = uWho.xy - P.xz; float rl = dot(r.xz, r.xz) + 1e-4, tt = dot(to, r.xz) / rl; if (tt > 0.0 && uWho.w > 0.5) { float d = length(P.xz + r.xz * tt - uWho.xy), yy = P.y + r.y * tt - uWho.z, w = yy < 0.85 ? 0.2 : yy < 1.45 ? 0.27 : 0.15; float m = (1.0 - smoothstep(w, w + 0.05, d)) * step(-0.1, yy) * (1.0 - smoothstep(1.72, 1.84, yy)); c = mix(c, (yy < 0.85 ? uWhoC[0] : yy < 1.45 ? uWhoC[1] : uWhoC[2]) * (uAmb * 1.4 + uSunC * 0.75), m * 0.92); } } for (int i = 0; i < uLN; i++) { vec3 t = uLP[i].xyz - P; float d2 = dot(t, t), w = uLP[i].w; if (d2 > w * w * 2.6) continue; vec3 l = t / sqrt(d2); float a = max(dot(normalize(vec3(r.x, r.y * 0.6, r.z)), normalize(vec3(l.x, l.y * 0.6, l.z))), 0.0); c += uLC[i].rgb * (pow(a, 60.0) * 1.3 + pow(a, 9.0) * 0.16) * (1.0 - sqrt(d2) / (w * 1.62)); q += pow(a, 60.0); } s = q; return c; }
void main() {
  int id = gl_InstanceID, ring = id / ${C * R}, k = id % ${C * R}; int cx = k % ${C}, cy = k / ${C}; float s = ${S0} * exp2(float(ring)); vec2 cell = vec2(s, s * ${ASP}); uint idh = pcg(uint(id));
  vec2 fr = h1(idh) < uTurn ? uFrame.zw : uFrame.xy; vec2 cf = vec2(uCen.x * fr.x + uCen.y * fr.y, -uCen.x * fr.y + uCen.y * fr.x);
  ivec2 ij = ivec2(floor(cf / cell)) + ivec2(cx - ${C / 2}, cy - ${R / 2}); vec2 uv = (vec2(ij) + 0.5) * cell;
  if (ring > 0) { vec2 cl = cell * 0.5, lo = (floor(cf / cl) - vec2(${C / 2}.0, ${R / 2}.0)) * cl; vec2 hi = lo + vec2(${C}.0, ${R}.0) * cl; if (uv.x > lo.x && uv.x < hi.x && uv.y > lo.y && uv.y < hi.y) { nope(); return; } }
  uvec2 uh = uvec2(ij + 100000); uint sd = pcg(uh.x + pcg(uh.y + uint(ring) * 7919u)); float r1 = h1(sd), r2 = h1(sd + 1u), r3 = h1(sd + 2u);
  vec2 p = vec2(uv.x * fr.x - uv.y * fr.y, uv.x * fr.y + uv.y * fr.x);
  vec4 v0 = viewMatrix * vec4(p.x, 4.0, p.y, 1.0); if (v0.z > 12.0) { nope(); return; }
  float mess, t = typed(p, 0.0, mess); if (t <= 0.0) { nope(); return; }
  vec2 e = vec2(0.6, 0.0); bool gn = gone(p); float h = gn ? -6.0 : ht(p); gFree = gn; gPl = gn ? 0.0 : 1.01; bool wet = h < ${SEA.toFixed(1)} || abs(p.x) > ${HALF - 1}.0 || abs(p.y) > ${HALF - 1}.0; vec2 jp = p + (vec2(r1, r2) - 0.5) * min(0.8, 0.45 + s); ivec2 kt = ivec2(clamp((jp + ${HALF}.0) * 2.0, vec2(0.0), vec2(799.0))); int kd = wet ? 0 : int(texelFetch(uKind, kt, 0).r);
  vec2 ks = uKS[kd]; float size = s * 1.62 * ks.x, y; vec3 Nn; float extra = 0.0; uint ch; vec3 base; float big = vn(p * 0.11), fine = vn(p * 0.9);
  vec2 rp = ripple(p);
  vec2 wq = wuv(p); float win = uWO.w * smoothstep(0.0, 0.06, min(min(wq.x, 1.0 - wq.x), min(wq.y, 1.0 - wq.y))); vec4 wa = vec4(0.0), wb = vec4(0.0); vec2 wg = vec2(0.0);
  if (win > 0.0) { wa = textureLod(uWA, wq, 0.0) * win; if (wa.b > 0.02) { wb = textureLod(uWB, wq, 0.0) * win; float e2 = 1.4 / 320.0; wg = vec2(textureLod(uWA, wq + vec2(e2, 0.0), 0.0).r - textureLod(uWA, wq - vec2(e2, 0.0), 0.0).r, textureLod(uWA, wq + vec2(0.0, e2), 0.0).r - textureLod(uWA, wq - vec2(0.0, e2), 0.0).r) / 0.28 * win; } }
  if (wet) {
    float dep = clamp((${SEA.toFixed(1)} - h) / 3.2, 0.0, 1.0), far = smoothstep(150.0, 230.0, length(p)); if (abs(p.x) > ${HALF - 1}.0 || abs(p.y) > ${HALF - 1}.0) dep = 1.0;
    float a = p.x * 0.33 + p.y * 0.21 + uTime * 0.9, b = p.x * -0.17 + p.y * 0.52 - uTime * 1.15, w = sin(a) * 0.5 + sin(b) * 0.35 + sin(p.x * 1.1 + p.y * 0.7 + uTime * 2.1) * 0.22; y = w * (0.05 + 0.16 * dep) + rp.x + wa.r * 1.25; float sh = sin(dep * 26.0 - uTime * 1.5 + big * 6.0); float foam = smoothstep(0.75, 1.0, sh) * (1.0 - smoothstep(0.06, 0.34, dep));
    Nn = normalize(vec3(-cos(a) * 0.3 - wg.x * 1.6, 1.0, -cos(b) * 0.3 - wg.y * 1.6)); foam = max(foam, clamp(wb.z * 1.1 - r3 * 0.35, 0.0, 1.0)); p += wb.xy * 0.1 * r2; vec3 L = light(vec3(p.x, y, p.y), Nn); float gl = pow(clamp(w * 0.7 + wa.r * 5.0 + length(wg) * 0.5 + 0.42 + (r3 - 0.5) * 0.35, 0.0, 1.0), 3.0); float lum = clamp(dot(L, vec3(0.3)) * (0.35 + 0.6 * gl) + foam * 0.7 + rp.y * 0.5 - 0.05, 0.0, 1.0); ch = pickRamp(uint(uKR[0]), lum); base = mix(uKB[0], uKA[0], dep) * (0.62 + gl * 0.8) + foam * vec3(0.55, 0.6, 0.6); base = tone(base, L) + uSunC * gl * gl * 0.2 + rp.y * 0.25; vec4 view = viewMatrix * vec4(p.x, y, p.y, 1.0); put(view, position.xy, size, ch, base, 0.55 + 0.45 * gl + foam, 0.0, 0.1); return;
  }
  float pd = 0.0; if (kd >= 2 && kd <= 9 && s < 0.9) { vec2 g = vec2(ht(p + vec2(0.5, 0.0)) - ht(p - vec2(0.5, 0.0)), ht(p + vec2(0.0, 0.5)) - ht(p - vec2(0.0, 0.5))); if (dot(g, g) < 0.03) pd = pud(p, kd); }
  if (pd > 0.03) { // a puddle
    vec3 rg = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); float edge = 1.0 - smoothstep(0.05, 0.3, pd), foam = clamp(wb.z * 1.15 - r3 * 0.4, 0.0, 1.0); y = h + max(wa.r * 1.15, -0.02) + size * 0.16; Nn = normalize(vec3(-wg.x * 1.5 + (fine - 0.5) * 0.02, 1.0, -wg.y * 1.5)); float sp; vec3 P = vec3(p.x, h, p.y), c = mirror(P, Nn, sp), L2 = light(P, vec3(0.0, 1.0, 0.0)); float sl = dot(wg, rg.xz), fw = dot(wg, vec2(-rg.z, rg.x)), am = abs(sl) + abs(fw);
    float lm = dot(c, vec3(0.4)) * 1.15 + wa.r * 4.0 + (r1 - 0.5) * 0.12 + min(sp, 1.0) * 0.5; ch = pickRamp(${RAMP.WATER}u, 0.36 + lm * 0.55); if (am > 0.09) ch = abs(sl) > abs(fw) * 1.5 ? (sl > 0.0 ? 47u : 92u) : (fw > 0.0 ? 126u : 61u); c *= 1.0 + clamp((sl + fw) * 2.6, -0.6, 2.4); c += max(wa.r, 0.0) * 7.0 * vec3(0.55, 0.75, 0.95) * (0.25 + dot(L2, vec3(0.33)));
    if (edge > 0.0) { c = mix(c, base * 0.0 + uKA[kd] * 0.5 * (0.3 + L2 * 0.7), edge * 0.7); if (edge > 0.6 && am < 0.09) ch = r1 < 0.5 ? 46u : 58u; } if (foam > 0.12) { c = mix(c, vec3(0.82, 0.93, 1.0) * (0.25 + L2 * 0.9), foam); ch = r1 < 0.33 ? 111u : r1 < 0.66 ? 130u : 46u; } p += wb.xy * 0.12 * r2; if (mess > 0.0) y += mess * mess * 5.0 * (0.4 + r1);
    vec4 view = viewMatrix * vec4(p.x, y, p.y, 1.0); put(view, position.xy, size * (1.0 + foam * 0.12), ch, c, 1.0 - mess * 0.5, min(1.0, sp) * 0.6, 0.16 + size * 0.3); return;
  }
  Nn = normalize(vec3(ht(p - e.xy) - ht(p + e.xy), 1.2, ht(p - e.yx) - ht(p + e.yx)));
  bool gr = kd == 1 || kd == 11; if (ks.y > 0.0) { p += (vec2(r2, r3) - 0.5) * vec2(s * ${ASP}, s * ${ASP}) * ks.y; h = ht(p); } y = h + size * 0.22 + rp.x;
  base = mix(uKA[kd], uKB[kd], clamp(big * 1.5 - 0.25 + (r1 - 0.5) * 0.35, 0.0, 1.0)); vec3 L = light(vec3(p.x, h, p.y), Nn); float lum = dot(L, vec3(0.31, 0.36, 0.31));
  // light picks the letter, the stone under it argues a little
  float st = lum * 0.72 + (r1 - 0.5) * 0.3 + (fine - 0.5) * 0.34 + rp.y * 0.55;
  if (gr) { // grass leans: the wind goes over it in long waves, and it makes room for whoever walks
    float g = vn(p * 0.09 - uWind.xy * uTime * 0.55) , lean = (g - 0.45) * 2.6 * uWind.z + (r2 - 0.5) * 0.9 + 0.25; vec2 aw = p - uWho.xy; float dd = dot(aw, aw), push = exp(-dd * 1.6) * uWho.w; vec2 sd2 = push * aw / sqrt(dd + 0.02); vec3 rgt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); p += sd2 * 0.35; lean += dot(sd2, rgt.xz) * 4.0;
    ch = lean < -0.35 ? 92u : lean < 0.3 ? 124u : 47u; if (r3 < 0.16) ch = r3 < 0.05 ? 34u : r3 < 0.1 ? 39u : 44u; if (r3 > 0.992 && ring < 3) { ch = r1 < 0.5 ? 42u : 128u + 2u; base = r1 < 0.34 ? vec3(0.98, 0.8, 0.35) : r1 < 0.7 ? vec3(0.95, 0.62, 0.75) : vec3(0.85, 0.85, 1.0); } st = lum * 0.8 + g * 0.35; base *= 0.62 + 0.5 * r2 + g * 0.28; p += vec2(viewMatrix[0][0], viewMatrix[2][0]) * lean * size * 0.12; y += size * 0.12;
  } else if (kd == 14) { vec2 q = floor(p / 1.5); float b = h1(pcg(uint(int(q.x) + 900) + uint(int(q.y) + 900) * 977u) + uint(uTime * 2.2)); base = mix(vec3(1.0, 0.25, 0.65), b < 0.33 ? vec3(0.2, 0.75, 1.0) : b < 0.66 ? vec3(1.0, 0.8, 0.2) : vec3(0.6, 0.3, 1.0), step(0.2, b)); L = vec3(0.6 + b * 0.9); ch = pickRamp(uint(uKR[kd]), 0.3 + b * 0.7); }
  else if (kd == 10) { float pulse = smoothstep(0.93, 1.0, sin(length(p - vec2(-5.0, -158.0)) * 0.35 - uTime * 1.1 + fine)); st += pulse * 0.5 + step(0.985, h1(sd + uint(uTime * 3.0))) * 0.7; base += pulse * vec3(0.5, 0.0, 0.25); L += pulse * 0.4; ch = pickRamp(uint(uKR[kd]), st); }
  else ch = pickRamp(uint(uKR[kd]), st);
  if (uWet > 0.0 && !gr) { base *= 1.0 - uWet * 0.28; st += 0.06 * uWet; if (fract(uTime * 0.9 + r1 * 7.0) < 0.05 * uWet) { ch = 39u; base += 0.2; } }
  if (wa.a > 0.03) { float w = smoothstep(0.03, 0.55, wa.a), sp; vec3 m = mirror(vec3(p.x, h, p.y), normalize(vec3((r2 - 0.5) * 0.12, 1.0, (r3 - 0.5) * 0.12)), sp); if (gr) { base = mix(base, base * 0.7 + vec3(0.1, 0.2, 0.28), w * 0.6); } else { base = mix(base, base * 0.3 + m * 1.3 + vec3(0.05, 0.12, 0.2), w); st = mix(st, 0.62 + r1 * 0.25, w); ch = wa.a > 0.32 ? (r1 < 0.4 ? 61u : r1 < 0.75 ? 126u : 111u) : ch; } }
  vec3 col = tone(base, L) * (0.8 + 0.35 * clamp(st, 0.0, 1.2)) + rp.y * vec3(0.22, 0.2, 0.3); if (mess > 0.0) { ch = 33u + (pcg(sd + uint(uTime * 18.0)) % 90u); y += mess * mess * 5.0 * (0.4 + r1); col = mix(col, vec3(0.75, 0.95, 0.85), mess * 0.8); }
  vec4 view = viewMatrix * vec4(p.x, y, p.y, 1.0); put(view, position.xy, size, ch, col, 1.0 - mess * 0.5, 0.0, 0.16 + size * 0.3);
}`;
export class Ground {
  constructor(R_) {
    const { texH, texK } = mapTextures(), g = QUAD(); g.instanceCount = C * R * RINGS; this.u = { uH: { value: texH }, uKind: { value: texK }, uFrame: { value: new THREE.Vector4(1, 0, 1, 0) }, uTurn: { value: 0 }, uCen: { value: new THREE.Vector2() }, ...WU, ...kindUniforms() }; const m = new THREE.Mesh(g, glyphMat(VS, this.u)); m.frustumCulled = false; m.renderOrder = 1; R_.gl.add(m); this.yaw = 0; this.to = 0; this.t = 1; this.still = 0; this.texK = texK;
    // the black earth
    const T = 40, om = this.om = occMat('void main() { vP = position; vec4 c = projectionMatrix * viewMatrix * vec4(position, 1.0); gl_Position = c; vW = c.w; }'); for (let cz = 0; cz < N / T; cz++) for (let cx = 0; cx < N / T; cx++) { const P = new Float32Array((T + 1) * (T + 1) * 3), I = []; let q = 0; for (let j = 0; j <= T; j++) for (let i = 0; i <= T; i++) { const x = cx * T + i - HALF, z = cz * T + j - HALF; P[q++] = x; P[q++] = H(x, z) - 0.05; P[q++] = z; if (i < T && j < T) { const a = j * (T + 1) + i; I.push(a, a + T + 1, a + 1, a + 1, a + T + 1, a + T + 2); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setIndex(I); b.computeBoundingSphere(); const o = new THREE.Mesh(b, om); R_.occ.add(o); }
  }
  /** the rows lie straight in front of you: turn the head and the page is set again */
  update(dt, x, z, yaw) { this.u.uCen.value.set(x, z); const F = this.u.uFrame.value, d = (a, b) => { let q = (b - a) % (Math.PI * 2); if (q > Math.PI) q -= Math.PI * 2; if (q < -Math.PI) q += Math.PI * 2; return q; }; const mv = Math.abs(d(this.ly ?? yaw, yaw)) / Math.max(dt, 1e-3); this.ly = yaw; this.still = mv < 0.03 ? this.still + dt : 0; if (this.t < 1) { this.t = Math.min(1, this.t + dt * 3.2); if (this.t >= 1) { this.yaw = this.to; } } else { const off = Math.abs(d(this.yaw, yaw)); if (off > 0.5 || (off > 0.008 && this.still > 0.1)) { this.to = yaw; this.t = 0; } } F.set(Math.cos(this.yaw), -Math.sin(this.yaw), Math.cos(this.to), -Math.sin(this.to)); this.u.uTurn.value = this.t < 1 ? this.t : 0; if (this.t >= 1) F.set(Math.cos(this.yaw), -Math.sin(this.yaw), Math.cos(this.yaw), -Math.sin(this.yaw)); }
  repaint() { this.texK.needsUpdate = true; }
}
