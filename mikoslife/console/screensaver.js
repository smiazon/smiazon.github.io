// LIMITLESS screensaver: a very slow glide over an endless sea of clouds, under the real sky of the hour.
// Night brings stars, the moon in its real phase and the odd shooting star; dawn and dusk paint the sea;
// by day a pale sun, now and then a far flock of birds. The console's endless band floats far off, and the
// box art of games you have played drifts past like slow paper lanterns. A small clock wanders the corners.
//
//   const saver = new Screensaver(renderer, { container, covers: () => [canvas…], clock: () => '03:12' });
//   saver.start(); saver.update(dt, time); saver.render(); saver.resize(w, h); saver.stop(); saver.dispose();
//
// Everything is procedural; the shared renderer's state is restored after each render().
// For testing only: opts.hour (a number or a function returning 0–24) overrides the local time,
// and saver.moonAge (days, 0–29.5) set before start() overrides today's moon phase.
import * as THREE from 'three';
import { bandGeometry } from './band.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const sgn = () => (Math.random() < 0.5 ? -1 : 1);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

const BAND = 82, BAND_DIST = 1500, SEA = 36000, FOV = 50, CAM_Y = 210;
const MAX_LANTERNS = 4, MAX_ORBS = 6, MAX_BIRDS = 16;
const FOG = `float fogF(float dist){ return 1.0 - exp(-pow(dist / 4200.0, 2.0) - dist * 0.0001); }`;

// ------------------------------------------------------------------ shader chunks
const NOISE = /* glsl */`
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y); }
// fbm that fades out octaves finer than a pixel (fw = pixel footprint in noise units),
// so distant clouds stay calm instead of sparkling
float fbm(vec2 p, float fw, int oct){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 7; i++){
    if (i >= oct) break;
    float k = 1.0 - smoothstep(0.2, 0.6, fw);
    v += a * (k > 0.0 ? mix(0.5, vnoise(p), k) : 0.5);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(1.7, 9.2); fw *= 2.0; a *= 0.5;
  }
  return v;
}`;

// the sky's colour in a direction, without sun disc, moon or stars; the cloud sea fogs toward this
const SKY = /* glsl */`
uniform vec3 uZen, uHor, uGlowCol, uSunDir, uMoonDir, uMoonGlow;
uniform float uGlowAmt;
vec3 skyBase(vec3 d){
  float y = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHor, uZen, pow(y, 0.5));
  vec2 hz = normalize(d.xz + vec2(1e-5, 0.0)), sz = normalize(uSunDir.xz + vec2(1e-5, 0.0));
  float az = dot(hz, sz) * 0.5 + 0.5;
  col = mix(col, uGlowCol, uGlowAmt * pow(az, 3.0) * exp(-y * 5.5) * 0.8);   // warm band along the horizon under the sun
  float sd = max(dot(normalize(vec3(d.x, y, d.z)), uSunDir), 0.0);
  col += uGlowCol * uGlowAmt * (pow(sd, 7.0) * 0.22 + pow(sd, 60.0) * 0.35);  // aureole
  float md = max(dot(normalize(vec3(d.x, y, d.z)), uMoonDir), 0.0);
  col += uMoonGlow * (pow(md, 14.0) * 0.22 + pow(md, 260.0) * 0.4);
  return col;
}`;

const VERT_WORLD = /* glsl */`
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

// ---- the sea of clouds: one huge plane under the camera, a world-space billowy height field lit by the sky
const SEA_FRAG = /* glsl */`
uniform float uTime;
uniform vec2 uOrigin;
uniform vec3 uLightDir, uLightCol, uAmb;
uniform vec4 uShadow;
varying vec3 vW;
${NOISE}
${SKY}
${FOG}
// cumulus puffs: the (softly blended) highest of the domes standing in the neighbouring cells; returns height and its gradient
vec3 puffs(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec3 o = vec3(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), c = i + g;
    vec2 r = g + 0.15 + 0.7 * hash22(c) - f;
    float rad = 0.5 + 0.6 * hash12(c + 7.31);
    float s = rad * rad - dot(r, r);
    if (s <= 0.0) continue;
    float hh = sqrt(s);
    float m = max(0.32 - abs(o.x - hh), 0.0) / 0.32;
    float wa = o.x > hh ? 1.0 - 0.5 * m : 0.5 * m;
    o = vec3(max(o.x, hh) + m * m * 0.08, o.yz * wa + (r / max(hh, 0.25)) * (1.0 - wa));
  }
  return o;
}
// the cloud tops: big puffs with smaller puffs on them; each scale fades to its mean once finer than a pixel
const mat2 PM = mat2(1.84, 1.38, -1.38, 1.84);
vec3 seaH(vec2 q, float fw){
  float k0 = 1.0 - smoothstep(0.25, 0.7, fw), k1 = 1.0 - smoothstep(0.25, 0.7, fw * 2.3);
  vec3 a = vec3(0.62, 0.0, 0.0), b = a;
  if (k0 > 0.0) a = mix(a, puffs(q), k0);
  if (k1 > 0.0) b = mix(b, puffs(PM * q + vec2(5.2, 1.7)), k1);
  return vec3(0.55 * a.x + 0.36 * b.x, 0.55 * a.yz + 0.36 * (b.yz * PM));
}
void main(){
  vec3 toP = vW - cameraPosition; float dist = length(toP); vec3 rd = toP / dist;
  vec2 p = (vW.xz + uOrigin) * 0.0085 + uTime * vec2(0.0042, 0.0016);
  float fw = max(length(dFdx(p)), length(dFdy(p)));
  vec2 w = vec2(fbm(p * 0.21 + vec2(4.1, 1.3) + uTime * vec2(-0.0011, 0.0008), fw * 0.21, 3),
                fbm(p * 0.21 + vec2(9.7, 5.2) - uTime * vec2(0.0007, 0.0012), fw * 0.21, 2));
  vec2 q = p + (w - 0.5) * 1.5;
  q += (vec2(vnoise(q * 0.9 + 3.3), vnoise(q * 0.9 + 7.7)) - 0.5) * 0.55 * (1.0 - smoothstep(0.4, 1.2, fw * 0.9));   // bend the cells
  float mass = 0.3 + 0.7 * smoothstep(0.24, 0.46, w.x);              // where the sea thins, its floor shows
  vec3 H = seaH(q, fw);
  float detail = fbm(mat2(4.1, -3.0, 3.0, 4.1) * q + vec2(2.7, 8.1), fw * 5.1, 3);
  float h = H.x * mass;
  vec2 G = H.yz * mass * 0.55;                                         // flattened domes
  vec3 n = normalize(vec3(-G.x, 1.0, -G.y));
  float ndl = dot(n, uLightDir);
  float diff = clamp((ndl + 0.2) / 1.2, 0.0, 1.0) * smoothstep(-0.15, 0.03, uLightDir.y);  // wrapped: clouds scatter light
  float ao = smoothstep(0.2, 0.85, H.x) * (0.8 + 0.2 * mass) * (0.85 + 0.3 * detail);
  float sh = 1.0 - uShadow.w * (1.0 - smoothstep(uShadow.z * 0.4, uShadow.z * 1.3, length(vW.xz - uShadow.xy)));
  vec3 col = uAmb * (0.21 + 0.31 * ao) * (0.7 + 0.3 * n.y) + uLightCol * diff * sh * (0.34 + 0.36 * ao);
  float fs = pow(max(dot(rd, uLightDir), 0.0), 6.0);                   // silver lining when looking into the light
  float rim = clamp(length(G) * 1.3, 0.0, 1.0) * (1.0 - 0.5 * ao);
  col += uLightCol * fs * (0.12 + 0.6 * rim) * smoothstep(-0.12, 0.04, uLightDir.y);
  vec3 fc = skyBase(normalize(vec3(rd.x, 0.0, rd.z)));
  col = mix(col, fc, fogF(dist));
  float cover = smoothstep(0.1, 0.24, h);
  if (cover < 0.999) {
    float tl = (cameraPosition.y + 120.0) / max(-rd.y, 0.003);
    vec2 pl = (cameraPosition.xz + rd.xz * tl + uOrigin) * 0.0075 + vec2(13.1, 7.7) + uTime * vec2(0.0030, 0.0011);
    float dl = fbm(pl, fw * 1.2 * tl / dist, 4);
    vec3 lowc = uAmb * (0.16 + 0.24 * dl) + uLightCol * 0.06 * dl;   // down in the shade of the sea
    col = mix(mix(lowc, fc, fogF(dist) * 0.92), col, cover);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

// ---- the sky dome: drawn last among opaque things at max depth, so it only shades what the sea leaves
const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main(){ vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 8000.0, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`;
const SKY_FRAG = /* glsl */`
uniform float uTime, uStars, uCirrus, uMoonVis, uSunVis;
uniform vec3 uSunDisc, uCirrusCol, uShA, uShB, uCamR, uCamU, uCamF;
uniform vec2 uMoonPhase, uSh;
varying vec3 vDir;
// where a direction lands on the image plane: sun and moon are drawn there, so they stay round anywhere on screen
vec2 toPlane(vec3 v){ return vec2(dot(v, uCamR), dot(v, uCamU)) / max(dot(v, uCamF), 1e-3); }
${NOISE}
${SKY}
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = skyBase(vec3(d.x, max(y, 0.0), d.z));
  float above = smoothstep(-0.01, 0.05, y);
  // derivatives up front, in uniform control flow
  vec2 cp = d.xz / (max(y, 0.0) + 0.1);
  vec2 cs = vec2(cp.x * 0.55 + cp.y * 0.25, cp.y * 1.9 - cp.x * 0.5) * 0.9 + uTime * vec2(0.004, 0.0015);
  float fwc = max(length(dFdx(cs)), length(dFdy(cs)));
  float fws = length(fwidth(d)) * 90.0;
  vec2 sp = toPlane(d);
  float front = step(0.05, dot(d, uCamF));
  vec2 muv = (sp - toPlane(uMoonDir)) / 0.032;
  float mr = length(muv), fwm = fwidth(mr) + 1e-4;
  vec3 mwn = normalize(vec3(0.45, 0.62, -0.64)), a1 = normalize(cross(mwn, vec3(0.0, 1.0, 0.0))), a2 = cross(mwn, a1);
  vec2 mp = vec2(dot(d, a1), dot(d, a2)) * 5.0;
  float fwmw = max(length(dFdx(mp)), length(dFdy(mp)));
  float sdist = length(sp - toPlane(uSunDir)), sfw = fwidth(sdist) + 1e-5;
  // sun disc (it sets into the cloud sea, which is drawn over the sky)
  col = mix(col, uSunDisc, (1.0 - smoothstep(0.024 - sfw, 0.024 + sfw, sdist)) * uSunVis * above * front * step(0.05, dot(uSunDir, uCamF)));
  // moon, in tonight's real phase
  float moonMask = 0.0;
  if (uMoonVis > 0.0 && front > 0.0 && dot(uMoonDir, uCamF) > 0.05 && mr < 1.3) {
    float m = 1.0 - smoothstep(1.0 - fwm * 1.5, 1.0 + fwm * 0.5, mr);
    float r2 = min(dot(muv, muv), 1.0);
    vec3 n = vec3(muv, sqrt(1.0 - r2));
    vec3 L = vec3(uMoonPhase.x * 0.92, uMoonPhase.x * 0.39, uMoonPhase.y);
    float lit = smoothstep(-0.04, 0.10, dot(n, L));
    float mar = fbm(muv * 1.3 + vec2(3.7, 1.9), fwm * 1.3, 4);
    float alb = (0.93 - 0.2 * smoothstep(0.44, 0.64, mar)) * (0.80 + 0.20 * n.z);
    vec3 mcol = mix(col * 0.85 + vec3(0.012, 0.016, 0.03), alb * vec3(0.98, 0.96, 0.90), lit);
    moonMask = m * uMoonVis;
    col = mix(col, mcol, moonMask);
  }
  float starMask = above * (1.0 - moonMask);
  // milky way and stars (a jittered grid on the faces of a cube around the camera)
  if (uStars > 0.0) {
    float band = exp(-pow(dot(d, mwn) / 0.17, 2.0));
    col += vec3(0.55, 0.62, 0.85) * band * smoothstep(0.40, 0.80, fbm(mp, fwmw, 4)) * 0.07 * uStars * starMask;
    vec3 ad = abs(d); vec2 fuv; float face;
    if (ad.x > ad.y && ad.x > ad.z) { fuv = d.zy / ad.x; face = sign(d.x); }
    else if (ad.y > ad.z) { fuv = d.xz / ad.y; face = 2.0 + sign(d.y); }
    else { fuv = d.xy / ad.z; face = 4.0 + sign(d.z); }
    vec2 g = fuv * 90.0, gid = floor(g), gf = g - gid;
    float h = hash12(gid + face * 413.0);
    if (h > 0.972 - band * 0.025) {
      vec2 rnd = hash22(gid + face * 97.0 + 5.0);
      float r = length(gf - (0.22 + 0.56 * rnd));
      float big = pow(fract(h * 113.7), 7.0);
      float size = mix(0.035, 0.12, big), s = max(size, fws * 0.55);
      float b = (size * size) / (s * s) * exp(-r * r / (s * s));
      float tw = 0.72 + 0.28 * sin(uTime * (1.3 + 2.7 * rnd.x) + rnd.y * 40.0);
      vec3 tint = mix(vec3(1.0, 0.86, 0.74), vec3(0.76, 0.86, 1.0), fract(h * 57.3));
      col += tint * b * tw * (0.6 + 1.6 * big) * uStars * starMask * smoothstep(0.0, 0.2, y);
    }
  }
  // a shooting star now and then
  if (uSh.y > 0.0) {
    vec3 N = normalize(cross(uShA, uShB));
    float span = acos(clamp(dot(uShA, uShB), -1.0, 1.0));
    float perp = dot(d, N), along = atan(dot(d, cross(N, uShA)), dot(d, uShA));
    float head = uSh.x * span, tail = 0.12;
    float w = 0.0009 + fwidth(perp) * 0.7;
    float body = smoothstep(head - tail, head, along) * (1.0 - smoothstep(head, head + 0.004, along));
    body *= body;
    col += vec3(0.88, 0.94, 1.0) * body * exp(-perp * perp / (w * w)) * uSh.y * sqrt(max(sin(3.14159 * uSh.x), 0.0)) * 1.6 * above;
  }
  // high cirrus veils, coloured by the hour
  if (uCirrus > 0.0) {
    float cir = smoothstep(0.52, 0.80, fbm(cs, fwc, 5)) * smoothstep(0.0, 0.3, y) * uCirrus;
    float sd = max(dot(d, uSunDir), 0.0);
    col = mix(col, uCirrusCol * (0.85 + 0.35 * pow(sd, 4.0)), cir);
  }
  col += (hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;   // dither the gradients
  gl_FragColor = vec4(col, 1.0);
}`;

// ---- the console's endless band, far away, lit by the sky, with the light that never stops running round its edge
const BAND_VERT = /* glsl */`
attribute vec2 run; varying vec2 vRun; varying vec3 vN, vW;
void main(){ vRun = run; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BAND_FRAG = /* glsl */`
uniform float uRunner, uEmit;
uniform vec3 uLightDir, uLightCol, uAmb;
varying vec2 vRun; varying vec3 vN, vW;
${SKY}
void main(){
  vec3 toP = vW - cameraPosition; float dist = length(toP); vec3 V = -toP / dist, N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
  vec3 R = reflect(-V, N); float F = 0.12 + 0.88 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  vec3 sky = skyBase(toP / dist);
  vec3 col = vec3(0.20, 0.21, 0.23) * (uAmb * (0.75 + 0.45 * N.y) + uLightCol * max(dot(N, uLightDir), 0.0) * 1.1);
  col += skyBase(vec3(R.x, abs(R.y), R.z)) * F * 0.55 + uLightCol * pow(max(dot(R, uLightDir), 0.0), 22.0) * 0.7;
  col += vec3(0.30, 0.34, 0.42) * (0.20 + 0.30 * max(N.y, 0.0) + 0.22 * max(dot(N, normalize(vec3(-V.z, 0.5, V.x))), 0.0)) * uEmit;   // it glows a little of its own at night
  col = mix(col, sky, 0.26);                                           // a little of the air between
  float x = fract(vRun.x - uRunner), tail = pow(x, 6.0) + 0.55 * pow(fract(x + 0.5), 6.0);
  col += vec3(1.0, 0.90, 0.74) * vRun.y * vRun.y * (0.45 + 2.2 * tail) * uEmit;
  gl_FragColor = vec4(col, 1.0);
}`;

// ---- box art as softly lit paper lanterns
const LANTERN_VERT = /* glsl */`
varying vec2 vUv; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const LANTERN_FRAG = /* glsl */`
uniform sampler2D uMap;
uniform float uAlpha, uGlow;
uniform vec3 uAmb, uLightCol;
varying vec2 vUv; varying vec3 vW;
${SKY}
${FOG}
void main(){
  vec4 t = texture2D(uMap, vec2(vUv.x * 600.0 / 668.0, vUv.y));   // the front of the case, without its spine
  vec2 q = abs(vUv - 0.5) * vec2(420.0, 588.0);
  float rr = length(max(q - vec2(198.0, 282.0), 0.0)) - 12.0;
  float aa = fwidth(rr) + 1e-3;
  float mask = 1.0 - smoothstep(-aa, aa, rr);
  float rim = smoothstep(-30.0, 0.0, rr);
  vec3 warm = vec3(1.0, 0.72, 0.42);
  vec3 lit = min(uAmb * 0.8 + uLightCol * 0.45, vec3(1.05));
  vec3 col = t.rgb * (lit + warm * uGlow * 0.85) + warm * uGlow * rim * 0.35;
  vec3 toP = vW - cameraPosition; float dist = length(toP);
  col = mix(col, skyBase(toP / dist), fogF(dist));
  gl_FragColor = vec4(col, mask * uAlpha);
}`;

// ---- distant birds: billboarded gull silhouettes that flap and glide
const BIRD_VERT = /* glsl */`
attribute float aT, aS, aE;
attribute vec3 aC;
attribute vec2 aPh;
uniform float uTime, uSize, uPx;
varying float vDist;
void main(){
  float glide = smoothstep(-0.3, 0.3, sin(uTime * 0.31 + aPh.x * 2.3));
  float f = sin(uTime * aPh.y + aPh.x) * mix(0.12, 1.0, glide);
  float a1 = 0.16 + 0.62 * f, a2 = -0.34 - 0.5 * f;
  vec2 elbow = 0.5 * vec2(cos(a1), sin(a1));
  vec2 tip = elbow + 0.62 * vec2(cos(a1 + a2), sin(a1 + a2));
  vec2 pt = aT < 0.2 ? vec2(0.0) : (aT < 0.7 ? elbow : tip);
  vec4 mv = viewMatrix * vec4(aC, 1.0);
  float th = max(mix(0.11, 0.025, aT) * uSize, -mv.z * uPx * 1.1);   // never thinner than a pixel
  mv.xy += vec2(pt.x * aS, pt.y) * uSize + vec2(0.0, aE * th * 0.5);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const BIRD_FRAG = /* glsl */`
uniform float uAlpha;
uniform vec3 uBird, uFogC;
varying float vDist;
${FOG}
void main(){ gl_FragColor = vec4(mix(uBird, uFogC, fogF(vDist) * 0.9), uAlpha); }`;

const OVERLAY_VERT = /* glsl */`varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const OVERLAY_FRAG = /* glsl */`
uniform float uFade; varying vec2 vP;
void main(){ float v = smoothstep(0.7, 1.6, length(vP * vec2(1.0, 0.85))) * 0.34; gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - (1.0 - uFade) * (1.0 - v)); }`;

// ------------------------------------------------------------------ the hour's palette, keyed by sun elevation (degrees)
// zenith, horizon, sun-side glow (+amount), sunlight (+intensity), ambient light on clouds, stars, cirrus
const K = (el, zen, hor, glow, ga, light, li, amb, stars, cirrus) => ({ el, zen, hor, glow, ga, light, li, amb, stars, cirrus });
const NIGHT = (el) => K(el, [0.010, 0.020, 0.065], [0.060, 0.095, 0.200], [0.10, 0.13, 0.26], 0, [1, 1, 1], 0, [0.050, 0.078, 0.165], 1, 0.12);
const DAY = (el) => K(el, [0.40, 0.61, 0.88], [0.83, 0.89, 0.95], [1, 0.97, 0.92], 0.25, [1, 0.98, 0.95], 1.1, [0.62, 0.70, 0.82], 0, 0.5);
const DAWN = [NIGHT(-90), NIGHT(-16),
  K(-10, [0.035, 0.060, 0.170], [0.26, 0.25, 0.42], [0.78, 0.45, 0.52], 0.45, [1, 0.6, 0.5], 0, [0.12, 0.13, 0.25], 0.55, 0.45),
  K(-4, [0.11, 0.17, 0.37], [0.86, 0.58, 0.55], [1, 0.58, 0.45], 0.9, [1, 0.55, 0.45], 0.25, [0.30, 0.27, 0.40], 0.1, 0.7),
  K(2, [0.25, 0.40, 0.68], [1, 0.74, 0.60], [1, 0.64, 0.44], 1, [1, 0.70, 0.52], 0.85, [0.48, 0.46, 0.58], 0, 0.7),
  K(10, [0.36, 0.56, 0.84], [0.92, 0.87, 0.82], [1, 0.86, 0.70], 0.5, [1, 0.90, 0.76], 1, [0.58, 0.64, 0.75], 0, 0.6),
  DAY(28), DAY(90)];
const DUSK = [NIGHT(-90), NIGHT(-16),
  K(-10, [0.05, 0.05, 0.17], [0.30, 0.22, 0.42], [0.66, 0.32, 0.46], 0.5, [1, 0.5, 0.4], 0, [0.12, 0.11, 0.25], 0.5, 0.45),
  K(-4, [0.15, 0.12, 0.34], [0.94, 0.50, 0.34], [1, 0.44, 0.26], 1, [1, 0.47, 0.30], 0.25, [0.30, 0.22, 0.36], 0.1, 0.75),
  K(2, [0.24, 0.27, 0.56], [1, 0.63, 0.38], [1, 0.52, 0.24], 1, [1, 0.60, 0.34], 0.85, [0.46, 0.37, 0.50], 0, 0.75),
  K(10, [0.34, 0.50, 0.80], [0.98, 0.83, 0.66], [1, 0.74, 0.45], 0.6, [1, 0.82, 0.60], 1, [0.58, 0.57, 0.67], 0, 0.6),
  DAY(28), DAY(90)];
const MOON_LIGHT = [0.55, 0.65, 0.90];
const RISE = 6.4, SET = 18.9; // a fixed, gentle year: sunrise 06:24, sunset 18:54

function samplePalette(keys, el, out) {
  let i = 0;
  while (i < keys.length - 2 && el > keys[i + 1].el) i++;
  const a = keys[i], b = keys[i + 1], t = smooth(a.el, b.el, el);
  for (const k of ['zen', 'hor', 'glow', 'light', 'amb']) for (let j = 0; j < 3; j++) out[k][j] = a[k][j] + (b[k][j] - a[k][j]) * t;
  for (const k of ['ga', 'li', 'stars', 'cirrus']) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}
function dirFrom(az, el, v) { return v.set(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)); }

function haloTexture() { // a gaussian-like falloff, no visible edge
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 12; i++) { const r = i / 12; g.addColorStop(r, `rgba(255,255,255,${(Math.exp(-r * r * 5.5) * (1 - r)).toFixed(4)})`); }
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function softDiscTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function birdGeometry() {
  const g = new THREE.InstancedBufferGeometry();
  const T = [0, 0.45, 1], aT = [], aS = [], aE = [], idx = [];
  for (const s of [-1, 1]) {
    const base = aT.length;
    for (const t of T) for (const e of [-1, 1]) { aT.push(t); aS.push(s); aE.push(e); }
    for (let k = 0; k < 2; k++) { const a = base + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(aT.length * 3), 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
  g.setAttribute('aE', new THREE.Float32BufferAttribute(aE, 1));
  g.setIndex(idx);
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(MAX_BIRDS * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(MAX_BIRDS * 2), 2));
  g.instanceCount = 0;
  return g;
}

// ------------------------------------------------------------------ the screensaver
export class Screensaver {
  constructor(renderer, opts = {}) {
    this.renderer = renderer;
    this.opts = opts;
    this.container = opts.container || null;
    this.built = false;
    this.running = false;
    this.moonAge = null; // days into the lunar month; null = today's real moon
    this._cc = new THREE.Color();
    this._v = new THREE.Vector3(); this._v2 = new THREE.Vector3(); this._v3 = new THREE.Vector3(); this._base = new THREE.Vector3();
    this._white = new THREE.Color(1, 1, 1);
    this._size = new THREE.Vector2();
  }

  // ---------------------------------------------------------------- public API
  start() {
    if (!this.built) this._build();
    this._reset();
    this.running = true;
  }

  stop() {
    this.running = false;
    if (this.clockEl) { this.clockEl.style.transition = 'none'; this.clockEl.style.opacity = '0'; }
  }

  resize(w, h) {
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    if (this.camera) { this.camera.aspect = this.w / this.h; this.camera.updateProjectionMatrix(); }
  }

  update(dt) {
    if (!this.running) return;
    dt = clamp(dt || 0, 0, 0.1);
    this.t += dt;
    const t = this.t;
    this._sky();
    this._camera(dt);
    this._band(dt);
    this._events(dt);
    this._lanterns(dt);
    this._birds(dt);
    this._shoot(dt);
    this._clock(dt);
    this.U.uTime.value = t;
    this.U.uRunner.value = (t * 0.03) % 1;
    this.overlay.material.uniforms.uFade.value = 1 - smooth(0.15, 2.2, t);
  }

  render() {
    if (!this.built || !this.running) return;
    const r = this.renderer;
    const rt = r.getRenderTarget(), ac = r.autoClear, ca = r.getClearAlpha();
    r.getClearColor(this._cc);
    r.getDrawingBufferSize(this._size);
    this.U.uPx.value = 2 * Math.tan(FOV * DEG / 2) / Math.max(1, this._size.y);
    r.setRenderTarget(null); r.autoClear = true; r.setClearColor(0x000000, 1);
    r.render(this.scene, this.camera);
    r.setRenderTarget(rt); r.autoClear = ac; r.setClearColor(this._cc, ca);
  }

  dispose() {
    this.running = false;
    if (!this.built) return;
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
    });
    for (const L of this.lanterns) if (L.tex) L.tex.dispose();
    this.discTex.dispose(); this.haloTex.dispose();
    if (this.clockEl) this.clockEl.remove();
    this.built = false;
  }

  // ---------------------------------------------------------------- build (once, on first start)
  _build() {
    const r = this.renderer;
    if (!this.w) { r.getSize(this._size); this.w = this._size.x || innerWidth; this.h = this._size.y || innerHeight; }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, this.w / this.h, 1, 40000);
    this.camera.rotation.order = 'YXZ';

    const v3 = () => ({ value: new THREE.Vector3() });
    this.U = {
      uTime: { value: 0 }, uRunner: { value: 0 }, uEmit: { value: 0.3 }, uOrigin: { value: new THREE.Vector2() },
      uZen: v3(), uHor: v3(), uGlowCol: v3(), uGlowAmt: { value: 0 }, uSunDir: v3(), uMoonDir: v3(), uMoonGlow: v3(),
      uLightDir: v3(), uLightCol: v3(), uAmb: v3(), uShadow: { value: new THREE.Vector4() },
      uStars: { value: 0 }, uCirrus: { value: 0 }, uCirrusCol: v3(), uMoonVis: { value: 0 }, uMoonPhase: { value: new THREE.Vector2() },
      uSunVis: { value: 0 }, uSunDisc: v3(), uCamR: v3(), uCamU: v3(), uCamF: v3(), uShA: v3(), uShB: v3(), uSh: { value: new THREE.Vector2() },
      uPx: { value: 0.001 }, uSize: { value: 1.7 }, uBird: v3(), uFogC: v3(), uAlpha: { value: 0 },
    };
    const U = this.U;
    const shared = (keys) => Object.fromEntries(keys.map((k) => [k, U[k]]));
    const SKYU = ['uZen', 'uHor', 'uGlowCol', 'uGlowAmt', 'uSunDir', 'uMoonDir', 'uMoonGlow'];

    // sea of clouds
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(SEA, SEA).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      vertexShader: VERT_WORLD, fragmentShader: SEA_FRAG,
      uniforms: shared(['uTime', 'uOrigin', 'uLightDir', 'uLightCol', 'uAmb', 'uShadow', ...SKYU]),
    }));
    this.sea.frustumCulled = false; this.sea.renderOrder = 0;
    this.scene.add(this.sea);

    // sky dome (after the sea, at max depth: it only shades what the sea leaves open)
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: shared(['uTime', 'uStars', 'uCirrus', 'uCirrusCol', 'uMoonVis', 'uMoonPhase', 'uSunVis', 'uSunDisc', 'uShA', 'uShB', 'uSh', 'uCamR', 'uCamU', 'uCamF', ...SKYU]),
    }));
    this.sky.frustumCulled = false; this.sky.renderOrder = 1;
    this.scene.add(this.sky);

    // the band
    this.band = new THREE.Mesh(bandGeometry({ R: BAND, thick: 0.13, segments: 180 }), new THREE.ShaderMaterial({
      vertexShader: BAND_VERT, fragmentShader: BAND_FRAG, side: THREE.DoubleSide,
      uniforms: shared(['uRunner', 'uEmit', 'uLightDir', 'uLightCol', 'uAmb', ...SKYU]),
    }));
    this.band.renderOrder = 0;
    this.scene.add(this.band);
    this.discTex = softDiscTexture(); this.haloTex = haloTexture();

    // lanterns (box art) and, with no covers, soft orbs
    this.lanterns = [];
    for (let i = 0; i < MAX_LANTERNS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: LANTERN_VERT, fragmentShader: LANTERN_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uMap: { value: null }, uAlpha: { value: 0 }, uGlow: { value: 0 }, ...shared(['uAmb', 'uLightCol', ...SKYU]) },
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 588 / 420), mat);
      mesh.renderOrder = 2;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.haloTex, color: 0xffb070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      halo.renderOrder = 2;
      this.scene.add(mesh, halo);
      this.lanterns.push({ mesh, halo, active: false, tex: null, pos: new THREE.Vector3(), vel: new THREE.Vector3() });
    }
    this.orbs = [];
    for (let i = 0; i < MAX_ORBS; i++) {
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.discTex, transparent: true, depthWrite: false, opacity: 0 }));
      glow.renderOrder = core.renderOrder = 2;
      this.scene.add(glow, core);
      this.orbs.push({ glow, core, active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), col: new THREE.Color() });
    }

    // a far flock of birds
    this.birdMesh = new THREE.Mesh(birdGeometry(), new THREE.ShaderMaterial({
      vertexShader: BIRD_VERT, fragmentShader: BIRD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: shared(['uTime', 'uSize', 'uPx', 'uBird', 'uFogC', 'uAlpha']),
    }));
    this.birdMesh.frustumCulled = false; this.birdMesh.renderOrder = 2;
    this.scene.add(this.birdMesh);

    // fade from black + a soft vignette
    this.overlay = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: OVERLAY_VERT, fragmentShader: OVERLAY_FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uFade: { value: 1 } },
    }));
    this.overlay.frustumCulled = false; this.overlay.renderOrder = 1e6;
    this.scene.add(this.overlay);

    // the clock
    if (this.container) {
      const el = document.createElement('div');
      el.className = 'ss-clock';
      el.style.cssText = 'position:absolute;pointer-events:none;white-space:nowrap;font-size:clamp(24px,2.7vw,40px);letter-spacing:.04em;color:#f2ebdf;font-variant-numeric:tabular-nums;'
        + 'text-shadow:0 0 .5em rgba(4,6,10,.55),0 0 1.4em rgba(4,6,10,.5);opacity:0;transition:opacity 1.6s ease;';
      this.container.appendChild(el);
      this.clockEl = el;
    }

    this.pal = { zen: [0, 0, 0], hor: [0, 0, 0], glow: [0, 0, 0], light: [0, 0, 0], amb: [0, 0, 0], ga: 0, li: 0, stars: 0, cirrus: 0 };
    this.sun = { el: 0, az: 0, dir: new THREE.Vector3() };
    this.moon = { el: 0, az: 0, dir: new THREE.Vector3(), illum: 1 };
    this.pos = new THREE.Vector3();
    this.flock = null;
    this.built = true;

    // compile every program now (lanterns, orbs and birds briefly visible) so the first frames don't hitch
    this._reset();
    this.birdMesh.geometry.instanceCount = 1; this.birdMesh.visible = true;
    for (const o of [...this.lanterns.map((l) => l.mesh), ...this.lanterns.map((l) => l.halo), ...this.orbs.flatMap((o) => [o.glow, o.core])]) o.visible = true;
    this.lanterns[0].mesh.material.uniforms.uMap.value = this.discTex;
    try { r.compile(this.scene, this.camera); } catch (e) { /* compiling lazily on first render is fine too */ }
    this.lanterns[0].mesh.material.uniforms.uMap.value = null;
    this._reset();
  }

  // ---------------------------------------------------------------- a fresh path
  _reset() {
    this.t = 0;
    this.ph = Array.from({ length: 8 }, () => rand(0, TAU));
    this.U.uOrigin.value.set(rand(-6000, 6000), rand(-6000, 6000));   // new clouds every time
    this.pos.set(0, CAM_Y, 0);
    this.moonAgeNow = this.moonAge ?? (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588853 + 29.530588853) % 29.530588853;
    this._sky();
    this.yawOff = sgn() * (this.sun.el > -12 && this.sun.el < 14 ? rand(0.15, 0.5) : rand(0.2, 0.75));
    this.yawBase = this._lightAz() + this.yawOff;
    this.prevYaw = null;
    this.bandBear = sgn() * rand(0.12, 0.34);
    for (const L of this.lanterns) this._killLantern(L);
    for (const o of this.orbs) { o.active = false; o.glow.visible = o.core.visible = false; }
    this.flock = null; this.birdMesh.visible = false; this.birdMesh.geometry.instanceCount = 0;
    this.shot = null; this.U.uSh.value.set(0, 0);
    this.timers = { lantern: rand(5, 9), birds: rand(25, 55), star: rand(10, 28) };
    this._camera(0);
    this._band(0);
    // clock: start in a random corner, show after the fade-in
    this.clk = { corner: Math.floor(Math.random() * 4), prev: -1, state: 'wait', timer: 2.4, tick: 0, text: '' };
    if (this.clockEl) { this.clockEl.style.transition = 'none'; this.clockEl.style.opacity = '0'; this._placeClock(); }
    this.overlay.material.uniforms.uFade.value = 1;
  }

  // ---------------------------------------------------------------- the real sky of the hour
  _hour() {
    const h = this.opts.hour;
    if (typeof h === 'function') { const v = +h(); if (Number.isFinite(v)) return ((v % 24) + 24) % 24; }
    if (typeof h === 'number' && Number.isFinite(h)) return ((h % 24) + 24) % 24;
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  }

  _lightAz() { return this.sun.el > -12 ? this.sun.az : this.moon.az; }

  _sky() {
    const h = this._hour(), U = this.U, P = this.pal;
    const dayLen = SET - RISE;
    let el, az;
    if (h >= RISE && h <= SET) { const k = (h - RISE) / dayLen; el = 62 * Math.sin(Math.PI * k); az = 90 + 180 * k; }
    else { const k = ((((h - SET) % 24) + 24) % 24) / (24 - dayLen); el = -42 * Math.sin(Math.PI * k); az = 270 + 180 * k; }
    this.sun.el = el; this.sun.az = az * DEG;
    dirFrom(this.sun.az, el * DEG, this.sun.dir);
    // the moon keeps to the night side of the sky, low enough to sit in the view
    const mel = el < 0 ? 4 + 14 * smooth(0, 40, -el) : 4 - el * 0.8;
    this.moon.el = mel; this.moon.az = this.sun.az + Math.PI + 12 * DEG;
    dirFrom(this.moon.az, mel * DEG, this.moon.dir);
    // tonight's phase, never thinner than a crescent
    let eps = (this.moonAgeNow / 29.530588853) * TAU;
    eps = clamp(eps, 0.75, TAU - 0.75);
    this.moon.illum = (1 - Math.cos(eps)) / 2;
    U.uMoonPhase.value.set(Math.sin(eps), -Math.cos(eps));

    samplePalette(h < (RISE + SET) / 2 ? DAWN : DUSK, el, P);
    const night = 1 - smooth(-10, -2, el);
    this.night = night; this.day = smooth(-4, 6, el); this.starsVis = P.stars;
    U.uZen.value.fromArray(P.zen); U.uHor.value.fromArray(P.hor); U.uGlowCol.value.fromArray(P.glow); U.uGlowAmt.value = P.ga;
    U.uSunDir.value.copy(this.sun.dir); U.uMoonDir.value.copy(this.moon.dir);
    const moonUp = smooth(-2, 3, mel);
    U.uMoonVis.value = moonUp;
    U.uMoonGlow.value.set(0.30, 0.36, 0.52).multiplyScalar((0.35 + 0.65 * this.moon.illum) * moonUp * smooth(0.05, 0.6, night + 0.3 * (1 - this.day)));
    U.uStars.value = P.stars; U.uCirrus.value = P.cirrus;
    U.uSunVis.value = smooth(-1.5, 0.5, el);
    U.uSunDisc.value.fromArray(P.light).lerp(this._v.set(1, 1, 1), 0.45).multiplyScalar(1.35);
    // one light for the clouds: the sun, or the moon once the sun is well down
    const sunI = P.li * smooth(-7, -3, el);
    const moonI = 0.62 * (0.45 + 0.55 * this.moon.illum) * (1 - smooth(-12, -7, el));
    if (el > -7) { U.uLightDir.value.copy(this.sun.dir); U.uLightCol.value.fromArray(P.light).multiplyScalar(sunI); }
    else { U.uLightDir.value.copy(this.moon.dir); U.uLightCol.value.fromArray(MOON_LIGHT).multiplyScalar(moonI); }
    U.uAmb.value.fromArray(P.amb);
    U.uEmit.value = 0.35 + 0.65 * night;
    const lc = U.uLightCol.value;
    U.uCirrusCol.value.set(
      Math.min(1.1, P.hor[0] * 0.55 + lc.x * 0.5 + P.glow[0] * P.ga * 0.25),
      Math.min(1.1, P.hor[1] * 0.55 + lc.y * 0.5 + P.glow[1] * P.ga * 0.25),
      Math.min(1.1, P.hor[2] * 0.55 + lc.z * 0.5 + P.glow[2] * P.ga * 0.25));
    U.uFogC.value.fromArray(P.hor);
    U.uBird.value.fromArray(P.amb).multiplyScalar(0.22).add(this._v.fromArray(P.zen).multiplyScalar(0.15));
  }

  // ---------------------------------------------------------------- camera: a slow, meandering glide
  _camera(dt) {
    const t = this.t, P = this.ph, cam = this.camera;
    // the heading leans, over minutes, toward the light of the hour (sunset glow, the moon)
    const target = this._lightAz() + this.yawOff;
    this.yawBase += angDiff(target, this.yawBase) * (1 - Math.exp(-dt * 0.008));
    const yaw = this.yawBase + 0.2 * Math.sin(t * 0.0105 + P[0]) + 0.09 * Math.sin(t * 0.027 + P[1]);
    const yawRate = this.prevYaw == null || dt <= 0 ? 0 : angDiff(yaw, this.prevYaw) / dt;
    this.prevYaw = yaw;
    const speed = 5.5 + 1.2 * Math.sin(t * 0.019 + P[2]);
    this.pos.x += Math.sin(yaw) * speed * dt;
    this.pos.z -= Math.cos(yaw) * speed * dt;
    this.pos.y = CAM_Y + 36 * Math.sin(t * 0.017 + P[3]) + 9 * Math.sin(t * 0.043 + P[4]);
    // keep coordinates small: shift the world back to the origin, and the clouds' domain with it
    if (this.pos.x * this.pos.x + this.pos.z * this.pos.z > 3000 * 3000) {
      const sx = this.pos.x, sz = this.pos.z;
      this.pos.x = 0; this.pos.z = 0; this.U.uOrigin.value.x += sx; this.U.uOrigin.value.y += sz;
      for (const L of this.lanterns) if (L.active) { L.pos.x -= sx; L.pos.z -= sz; }
      for (const o of this.orbs) if (o.active) { o.pos.x -= sx; o.pos.z -= sz; }
      if (this.flock) { this.flock.c.x -= sx; this.flock.c.z -= sz; }
    }
    const look = yaw + 0.1 * Math.sin(t * 0.031 + P[5]);
    const pitch = -0.085 + 0.06 * this.night + 0.02 * Math.sin(t * 0.023 + P[6]) - (this.pos.y - CAM_Y) * 0.00025;
    const roll = clamp(-yawRate * 5, -0.04, 0.04) + 0.008 * Math.sin(t * 0.05 + P[7]);
    cam.position.copy(this.pos);
    cam.rotation.set(pitch, -look, roll, 'YXZ');
    cam.updateMatrixWorld();
    const e = cam.matrixWorld.elements;
    this.U.uCamR.value.set(e[0], e[1], e[2]); this.U.uCamU.value.set(e[4], e[5], e[6]); this.U.uCamF.value.set(-e[8], -e[9], -e[10]);
    this.yaw = look;
    this.fwd = this._v2.set(Math.sin(look), 0, -Math.cos(look));
    this.right = this._v3.set(Math.cos(look), 0, Math.sin(look));
    this.sea.position.set(this.pos.x, 0, this.pos.z);
  }

  // ---------------------------------------------------------------- the band, like a far landmark that never comes closer
  _band(dt) {
    const t = this.t, P = this.ph, b = this.band;
    const bear = this.yawBase + this.bandBear + 0.16 * Math.sin(t * 0.004 + P[1]);
    b.position.set(this.pos.x + Math.sin(bear) * BAND_DIST, CAM_Y + 80 + 14 * Math.sin(t * 0.05 + P[2]), this.pos.z - Math.cos(bear) * BAND_DIST);
    b.rotation.set(0.10 * Math.sin(t * 0.031 + P[3]), -bear + 0.95 * Math.sin(t * 0.022 + P[4]), 0.09 * Math.sin(t * 0.017));
    // its soft shadow on the sea when the sun is high enough
    const L = this.U.uLightDir.value, S = this.U.uShadow.value;
    if (L.y > 0.12) { const k = b.position.y / L.y; S.set(b.position.x - L.x * k, b.position.z - L.z * k, BAND * 1.3, 0.4 * smooth(0.12, 0.35, L.y) * this.day); }
    else S.w = 0;
  }

  // ---------------------------------------------------------------- rare moments
  _events(dt) {
    const T = this.timers;
    if ((T.lantern -= dt) <= 0) { this._spawnLantern(); T.lantern = rand(30, 55); }
    if ((T.birds -= dt) <= 0) { if (this.sun.el > -3 && !this.flock) this._spawnBirds(); T.birds = rand(80, 170); }
    if ((T.star -= dt) <= 0) { if (this.starsVis > 0.5 && !this.shot) this._spawnShootingStar(); T.star = rand(25, 75); }
  }

  _spawnLantern() {
    let covers = [];
    try { covers = (this.opts.covers && this.opts.covers()) || []; } catch (e) { covers = []; }
    covers = covers.filter((c) => c && c.width > 0 && c.height > 0);
    const side = sgn();
    const D = rand(270, 340), X = side * rand(30, 75);
    const base = this._base.copy(this.pos).addScaledVector(this.fwd, D).addScaledVector(this.right, X);
    base.y = Math.max(70, this.pos.y + rand(-26, 12));
    const drift = (v) => v.copy(this.right).multiplyScalar(side * rand(0.1, 0.5)).addScaledVector(this.fwd, -rand(1.2, 2.2)).setY(rand(0.15, 0.4));
    if (!covers.length) { // soft glowing orbs instead, a little cluster of them
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const o = this.orbs.find((x) => !x.active); if (!o) break;
        o.active = true; o.age = 0; o.life = rand(85, 110); o.size = rand(5, 9); o.ph = rand(0, TAU);
        o.pos.copy(base).add(this._v.set(rand(-14, 14), rand(-7, 7), rand(-14, 14)));
        drift(o.vel); o.col.setHSL(rand(0, 1) < 0.5 ? rand(0.52, 0.62) : rand(0.04, 0.12), 0.55, 0.72);
        o.glow.visible = o.core.visible = true;
      }
      return;
    }
    const L = this.lanterns.find((x) => !x.active); if (!L) return;
    let c = covers[Math.floor(Math.random() * covers.length)];
    if (covers.length > 1 && c === this.lastCover) c = covers[(covers.indexOf(c) + 1) % covers.length];
    this.lastCover = c;
    if (L.tex) L.tex.dispose();
    L.tex = new THREE.CanvasTexture(c);
    L.tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    L.mesh.material.uniforms.uMap.value = L.tex;
    L.active = true; L.age = 0; L.life = rand(95, 120); L.size = rand(12, 15); L.ph = rand(0, TAU);
    L.pos.copy(base); drift(L.vel);
    L.mesh.visible = L.halo.visible = true;
  }

  _killLantern(L) {
    L.active = false; L.mesh.visible = L.halo.visible = false;
    L.mesh.material.uniforms.uMap.value = null;
    if (L.tex) { L.tex.dispose(); L.tex = null; }
  }

  _lanterns(dt) {
    const cam = this.pos, t = this.t, glow = 0.15 + 0.85 * smooth(0, 0.8, this.night + (1 - this.day) * 0.5);
    for (const L of this.lanterns) {
      if (!L.active) continue;
      L.age += dt; L.pos.addScaledVector(L.vel, dt);
      const along = this._v.copy(L.pos).sub(cam).dot(this.fwd);
      if (along < -40 || L.age > L.life) { this._killLantern(L); continue; }
      const a = smooth(0, 7, L.age) * (1 - smooth(L.life - 8, L.life, L.age)) * smooth(-30, 10, along);
      const m = L.mesh;
      m.position.copy(L.pos); m.position.y += Math.sin(t * 0.4 + L.ph) * 0.8;
      m.scale.setScalar(L.size);
      m.lookAt(this.camera.position);
      m.rotateY(0.32 * Math.sin(t * 0.13 + L.ph));
      m.rotateZ(0.07 * Math.sin(t * 0.21 + L.ph * 1.7));
      const flicker = 0.93 + 0.07 * Math.sin(t * 2.3 + L.ph) * Math.sin(t * 0.7 + L.ph * 3.1);
      m.material.uniforms.uAlpha.value = a;
      m.material.uniforms.uGlow.value = glow * flicker * 0.9;
      L.halo.position.copy(m.position).addScaledVector(this._v.copy(m.position).sub(this.camera.position).normalize(), 1.5);
      L.halo.scale.setScalar(L.size * 3.6);
      L.halo.material.opacity = a * (0.06 + 0.55 * glow) * flicker;
    }
    for (const o of this.orbs) {
      if (!o.active) continue;
      o.age += dt; o.pos.addScaledVector(o.vel, dt);
      const along = this._v.copy(o.pos).sub(cam).dot(this.fwd);
      if (along < -40 || o.age > o.life) { o.active = false; o.glow.visible = o.core.visible = false; continue; }
      const a = smooth(0, 6, o.age) * (1 - smooth(o.life - 8, o.life, o.age)) * smooth(-30, 10, along);
      const pulse = 0.85 + 0.15 * Math.sin(t * 0.9 + o.ph);
      o.glow.position.copy(o.pos); o.glow.position.y += Math.sin(t * 0.35 + o.ph) * 1.2; o.core.position.copy(o.glow.position);
      o.glow.scale.setScalar(o.size * 3.4 * pulse); o.core.scale.setScalar(o.size * 0.9);
      o.glow.material.color.copy(o.col); o.glow.material.opacity = a * (0.35 + 0.55 * glow) * pulse;
      o.core.material.color.copy(o.col).lerp(this._white, 0.6); o.core.material.opacity = a * (0.25 + 0.5 * this.day);
    }
  }

  _spawnBirds() {
    const n = 7 + Math.floor(Math.random() * 7);
    const D = rand(460, 640), side = sgn();
    const halfW = D * Math.tan(FOV * DEG / 2) * this.camera.aspect * 1.15 + 80;
    const c = new THREE.Vector3().copy(this.pos).addScaledVector(this.fwd, D).addScaledVector(this.right, -side * halfW);
    c.y = this.pos.y + rand(-20, 40);
    const dir = new THREE.Vector3().copy(this.right).multiplyScalar(side).addScaledVector(this.fwd, rand(-0.25, 0.2)).normalize();
    const speed = rand(11, 15);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const birds = [];
    for (let i = 0; i < n; i++) {
      const k = Math.ceil(i / 2), s = i % 2 ? 1 : -1;
      birds.push({ off: new THREE.Vector3().addScaledVector(dir, -k * rand(4, 6.5)).addScaledVector(perp, s * k * rand(3, 5)).setY(rand(-2.5, 2.5)), w: rand(0, TAU) });
    }
    const ph = this.birdMesh.geometry.attributes.aPh;
    for (let i = 0; i < n; i++) ph.setXY(i, rand(0, TAU), rand(5.5, 7.5));
    ph.needsUpdate = true;
    this.flock = { c, dir, speed, birds, age: 0, life: (2 * halfW) / speed + 6 };
    this.birdMesh.geometry.instanceCount = n;
    this.birdMesh.visible = true;
  }

  _birds(dt) {
    const F = this.flock;
    if (!F) return;
    F.age += dt;
    if (F.age > F.life) { this.flock = null; this.birdMesh.visible = false; this.birdMesh.geometry.instanceCount = 0; return; }
    F.c.addScaledVector(F.dir, F.speed * dt);
    F.c.y += Math.sin(this.t * 0.2) * 0.6 * dt;
    const aC = this.birdMesh.geometry.attributes.aC, t = this.t;
    F.birds.forEach((b, i) => {
      aC.setXYZ(i, F.c.x + b.off.x + Math.sin(t * 0.37 + b.w) * 1.4, F.c.y + b.off.y + Math.sin(t * 0.53 + b.w * 1.3) * 1.1, F.c.z + b.off.z + Math.cos(t * 0.29 + b.w) * 1.4);
    });
    aC.needsUpdate = true;
    this.U.uAlpha.value = smooth(0, 3, F.age) * (1 - smooth(F.life - 3, F.life, F.age)) * smooth(-4, 2, this.sun.el);
  }

  _spawnShootingStar() {
    const yaw = this.yaw + rand(-0.4, 0.4), el = rand(9, 21) * DEG;
    const A = dirFrom(yaw, el, new THREE.Vector3());
    const B = dirFrom(yaw + sgn() * rand(0.14, 0.3), el - rand(0.04, 0.1), new THREE.Vector3());
    this.U.uShA.value.copy(A); this.U.uShB.value.copy(B);
    this.shot = { p: 0, dur: rand(0.7, 1.25), b: rand(0.65, 1) };
  }

  _shoot(dt) {
    const s = this.shot;
    if (!s) { this.U.uSh.value.set(0, 0); return; }
    s.p += dt / s.dur;
    if (s.p >= 1) { this.shot = null; this.U.uSh.value.set(0, 0); return; }
    this.U.uSh.value.set(s.p, s.b * smooth(0.3, 0.7, this.starsVis));
  }

  // ---------------------------------------------------------------- the clock: wanders between corners so it never burns in
  _placeClock() {
    const s = this.clockEl.style, c = this.clk.corner;
    s.left = c % 2 ? '' : '5.5vw'; s.right = c % 2 ? '5.5vw' : '';
    s.top = c < 2 ? '7vh' : ''; s.bottom = c < 2 ? '' : '7vh';
  }

  _clock(dt) {
    const el = this.clockEl;
    if (!el) return;
    const C = this.clk;
    if ((C.tick -= dt) <= 0) {
      C.tick = 0.25;
      let txt = '';
      try { txt = this.opts.clock ? String(this.opts.clock()) : ''; } catch (e) { txt = ''; }
      if (!txt) { const d = new Date(); txt = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
      if (txt !== C.text) { C.text = txt; el.textContent = txt; }
      const h = this.pal.hor, z = this.pal.zen, light = (h[0] + h[1] + h[2] + z[0] + z[1] + z[2]) / 6 > 0.42; // dark figures on a bright sky, light ones at night
      if (light !== C.light) { C.light = light; el.style.color = light ? '#17202b' : '#f2ebdf'; el.style.textShadow = light ? '0 0 .5em rgba(255,255,255,.55),0 0 1.4em rgba(255,255,255,.5)' : '0 0 .5em rgba(4,6,10,.55),0 0 1.4em rgba(4,6,10,.5)'; }
      const t = this.t;
      el.style.transform = `translate(${(Math.sin(t * 0.021 + this.ph[0]) * 7).toFixed(2)}px, ${(Math.sin(t * 0.017 + this.ph[1]) * 5).toFixed(2)}px)`;
    }
    C.timer -= dt;
    if (C.timer > 0) return;
    if (C.state === 'wait' || C.state === 'moving') { // show it
      el.style.transition = 'opacity 1.6s ease'; el.style.opacity = '0.88';
      C.state = 'shown'; C.timer = rand(45, 75);
    } else if (C.state === 'shown') { // fade out
      el.style.transition = 'opacity 1.6s ease'; el.style.opacity = '0';
      C.state = 'hiding'; C.timer = 2.2;
    } else if (C.state === 'hiding') { // move to another corner while invisible
      const options = [0, 1, 2, 3].filter((c) => c !== C.corner && c !== C.prev);
      C.prev = C.corner; C.corner = options[Math.floor(Math.random() * options.length)];
      this._placeClock();
      C.state = 'moving'; C.timer = 0.6;
    }
  }
}
