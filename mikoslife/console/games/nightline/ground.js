// NIGHTLINE: the ground of the whole city. The road plan is baked once into three small pictures (how far to the kerb, what it is made of,
// how the lamps fall on it) and one shader paints tarmac, cobbles, snow, sand, grass and water from them. Cost does not grow with the city.
import * as THREE from 'three';
import { COMMON } from './shaders.js';
import { INK_GLSL, INK_ROAD, INK_L } from './inkglsl.js';
import { MAP, Z, STYLE, groundZone, coverAt, shore, riverX, RIVER_W, RIVER_TOP, SEA_X, B, HW, TUN0, TUN1 } from './net.js';

const K = 1.25, K2 = 2.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const half = THREE.DataUtils.toHalfFloat;
/** metres from a junction, folded there and back on long roads: the small numbers of a texture stay exact and the paint never stops */
const fold = (v) => { if (v < 250) return v; const u = (v - 250) % 480; return u < 240 ? 250 - u : u - 230; };
export class GroundMap {
  constructor(net, slow = false) { const it = this.work(net); if (slow) this.it = it; else while (!it.next().done); }
  *work(net) { let c0 = 0;
    this.net = net; const W = this.w = Math.round(MAP.w / K), H = this.h = Math.round(MAP.h / K), n = W * H, r = this.r = new Float32Array(n).fill(40), lat = new Float32Array(n).fill(40), al = new Float32Array(n).fill(40), W2 = this.w2 = Math.round(MAP.w / K2), H2 = this.h2 = Math.round(MAP.h / K2), z = this.zone = new Uint8Array(W2 * H2 * 4), hw = new Float32Array(n); this.style = new Uint8Array(n); const flag = new Uint8Array(n); const N = net.nodes;
    for (const e of net.E) {
      if (++c0 % 25 === 0) yield; if (e.deck) continue; const A = N[e.a], C = N[e.b], dx = (C.x - A.x) / e.d, dz = (C.z - A.z) / e.d, m = 30; const cw = e.q !== Z.fork && !e.wild && !e.hwy && !e.round && !e.nocw ? 1 : 0, st = e.st + 1;
      const i0 = clamp(Math.floor((Math.min(A.x, C.x) - m - MAP.x) / K), 0, W - 1), i1 = clamp(Math.ceil((Math.max(A.x, C.x) + m - MAP.x) / K), 0, W - 1), j0 = clamp(Math.floor((Math.min(A.z, C.z) - m - MAP.z) / K), 0, H - 1), j1 = clamp(Math.ceil((Math.max(A.z, C.z) + m - MAP.z) / K), 0, H - 1);
      for (let j = j0; j <= j1; j++) { const pz = MAP.z + (j + 0.5) * K - A.z; for (let i = i0; i <= i1; i++) {
        const px = MAP.x + (i + 0.5) * K - A.x, t = px * dx + pz * dz, l = -px * dz + pz * dx, o = t < 0 ? -t : t > e.d ? t - e.d : 0, d = o ? Math.hypot(l, o) : Math.abs(l), q = d - e.hw, k = j * W + i; if (q >= r[k]) continue;
        r[k] = q; lat[k] = l; hw[k] = e.hw; al[k] = Math.min(e.sa + t, e.sb + e.d - t); this.style[k] = st; flag[k] = cw;
      } }
    }
    // kerbs go round corners: inside the wedge between two roads the two edges melt together
    for (const nd of N) { if (++c0 % 40 === 0) yield;
      const L = net.adj[nd.id].filter((a) => !a.e.deck).map((a) => { const o = N[a.to], w = Math.atan2(o.z - nd.z, o.x - nd.x); return { w, x: Math.cos(w), z: Math.sin(w), hw: a.e.hw }; }).sort((a, b) => a.w - b.w); if (nd.disc) this._stamp(nd, nd.disc + 2, (d) => d - nd.disc, r); if (L.length < 3) continue;
      const m = 34, i0 = Math.max(0, Math.floor((nd.x - m - MAP.x) / K)), i1 = Math.min(W - 1, Math.ceil((nd.x + m - MAP.x) / K)), j0 = Math.max(0, Math.floor((nd.z - m - MAP.z) / K)), j1 = Math.min(H - 1, Math.ceil((nd.z + m - MAP.z) / K));
      for (let q = 0; q < L.length; q++) { const a = L[q], b = L[(q + 1) % L.length]; let g = b.w - a.w; if (g <= 0) g += Math.PI * 2; if (g > 2.5 || g < 0.25) continue; const k = Math.min(9, (a.hw + b.hw) * 0.5);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = MAP.x + (i + 0.5) * K - nd.x, pz = MAP.z + (j + 0.5) * K - nd.z; const ca = a.x * pz - a.z * px, cb = px * b.z - pz * b.x; if (ca < 0 || cb < 0) continue; const ra = ca - a.hw, rb = cb - b.hw, h = Math.max(0, 1 - Math.abs(ra - rb) / k), v = Math.min(ra, rb) - h * h * k * 0.25, id = j * W + i; if (v < r[id]) r[id] = v; } }
    }
    yield;
    // where two roads meet at a sharp angle their crossings would bend into each other: no paint on the seam
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const k = j * W + i; if (r[k] > 1 || al[k] > 4.2) continue; for (const q of [k + 1, k + W]) if (Math.abs(lat[k] - lat[q]) > 2.2 && al[q] < 4.6) al[k] = al[q] = 0; }
    yield; const data = new Uint16Array(n * 4); for (let j = 0, k = 0; j < H; j++) { if (j % 160 === 159) yield; const pz = MAP.z + (j + 0.5) * K; for (let i = 0; i < W; i++, k++) { const o = k * 4; data[o] = half(clamp(lat[k], -60, 60)); data[o + 1] = half(clamp(r[k], -20, 60)); data[o + 2] = half(clamp(fold(al[k]), -30, 260)); data[o + 3] = half(hw[k]); } }
    this.tRoad = this._tex(data, W, H, THREE.HalfFloatType, THREE.LinearFilter);
    for (let j = 0; j < H2; j++) { if (j % 24 === 0) yield; for (let i = 0; i < W2; i++) { const x = MAP.x + (i + 0.5) * K2, y = MAP.z + (j + 0.5) * K2, k = (j * W2 + i) * 4, q = Math.min(H - 1, j * 2) * W + Math.min(W - 1, i * 2); z[k] = groundZone(x, y); z[k + 1] = this.style[q]; z[k + 2] = flag[q] * 255; z[k + 3] = Math.round(coverAt(x, y) * 127 + 128); } }
    this.tZone = this._tex(z, W2, H2, THREE.UnsignedByteType, THREE.NearestFilter); this.tCover = null;
    this.lightF = new Float32Array(W2 * H2 * 3);
  }
  _stamp(c, m, f, r) { const { w: W, h: H } = this; for (let j = Math.max(0, Math.floor((c.z - m - MAP.z) / K)); j <= Math.min(H - 1, (c.z + m - MAP.z) / K); j++) for (let i = Math.max(0, Math.floor((c.x - m - MAP.x) / K)); i <= Math.min(W - 1, (c.x + m - MAP.x) / K); i++) { const v = f(Math.hypot(MAP.x + (i + 0.5) * K - c.x, MAP.z + (j + 0.5) * K - c.z)), k = j * W + i; if (v < r[k]) r[k] = v; } }
  _tex(d, w, h, type, f) { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, type); t.minFilter = t.magFilter = f; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true; return t; }
  /** metres to the nearest kerb, negative on the road */
  road(x, z) { const { w: W, h: H, r } = this, u = clamp((x - MAP.x) / K - 0.5, 0, W - 1.001), v = clamp((z - MAP.z) / K - 0.5, 0, H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i; return (r[k] * (1 - a) + r[k + 1] * a) * (1 - b) + (r[k + W] * (1 - a) + r[k + W + 1] * a) * b; }
  styleAt(x, z) { const { w: W, h: H } = this; return this.style[clamp(Math.floor((z - MAP.z) / K), 0, H - 1) * W + clamp(Math.floor((x - MAP.x) / K), 0, W - 1)] - 1; }
  /** a pool of light on the ground */
  lamp(x, z, R, c, k = 1) { const { w2: W, h2: H, lightF: L } = this, m = R * 2.1, s = 1 / (R * R); for (let j = Math.max(0, Math.floor((z - m - MAP.z) / K2)); j <= Math.min(H - 1, (z + m - MAP.z) / K2); j++) for (let i = Math.max(0, Math.floor((x - m - MAP.x) / K2)); i <= Math.min(W - 1, (x + m - MAP.x) / K2); i++) { const dx = MAP.x + (i + 0.5) * K2 - x, dz = MAP.z + (j + 0.5) * K2 - z, a = Math.exp(-(dx * dx + dz * dz) * s) * k, o = (j * W + i) * 3; if (a < 0.004) continue; L[o] += c[0] * a; L[o + 1] += c[1] * a; L[o + 2] += c[2] * a; } }
  bakeLight() { const n = this.w2 * this.h2, d = new Uint8Array(n * 4), L = this.lightF; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.min(255, Math.sqrt(L[i * 3 + c] / 5) * 255); d[i * 4 + 3] = 255; } this.lightF = null; this.lightB = d; this.tLight = this._tex(d, this.w2, this.h2, THREE.UnsignedByteType, THREE.LinearFilter); return this.tLight; }
  uniforms() { return { tRoad: { value: this.tRoad }, tZone: { value: this.tZone }, tLight: { value: this.tLight }, uMap: { value: new THREE.Vector4(MAP.x, MAP.z, 1 / MAP.w, 1 / MAP.h) } }; }
}

/** light on anything that stands in the city */
export const LIT = /* glsl */`
  uniform sampler2D tLight; uniform vec4 uMap;
  vec3 lampAt(vec2 p){ vec3 c = texture2D(tLight, (p - uMap.xy) * uMap.zw).rgb; return c * c * 5.0; }
`;
const f1 = (v) => Number(v).toFixed(4);
const WATER = /* glsl */`
  #ifdef PORT
  uniform sampler2D tShore; float shoreD(vec2 p){ return (texture2D(tShore, (p - uMap.xy) * uMap.zw).r - 0.5) * 60.0; }
  #else
  float shoreD(vec2 p){ float z = min(p.y, ${f1(RIVER_TOP)}); float rx = -158.0 + 20.0 * sin(z * 0.006) + 8.0 * sin(z * 0.017);
  float d = length(vec2(p.x - rx, max(0.0, p.y - ${f1(RIVER_TOP)}))) - ${f1(RIVER_W)} * (1.0 + 0.5 * smoothstep(${f1(RIVER_TOP - 130)}, ${f1(RIVER_TOP)}, p.y)); return min(d, ${f1(SEA_X)} - p.x); }
  #endif
`;

/** kind: 'mirror' the flat ground with its wet picture, 'land' hills laid over it, 'deck' the road in the sky, 'port' the hills and quays of the Old Port with a mirror that tilts along */
export const groundShader = (kind) => ({
  name: 'NightlineGround',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tRoad: { value: null }, tZone: { value: null }, tLight: { value: null }, uMap: { value: null }, uTime: { value: 0 }, uFogColor: { value: null }, uFogDensity: { value: 0.0019 }, uHead: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uHeadI: { value: new Array(8).fill(0) }, uReflect: { value: 1 }, uWet: { value: 0.7 }, uRain: { value: 0.3 }, uSky: { value: null }, uSiren: { value: null }, uSnowy: { value: 0 }, uScr: { value: new THREE.Vector2(1e6, 1e6) }, uDots: { value: Array.from({ length: 4 }, () => new THREE.Vector3(1e6, 1e6, 1)) } },
  vertexShader: /* glsl */`
    ${kind === 'deck' ? 'attribute vec3 aD; varying vec3 vD;' : 'uniform mat4 textureMatrix; varying vec4 vRefl;'} varying vec3 vWorld;
    void main(){ ${kind === 'deck' ? 'vD = aD;' : 'vRefl = textureMatrix * vec4(position, 1.0);'} vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    ${kind === 'mirror' || kind === 'port' ? '#define REFLECT 1\n' : ''}${kind === 'port' ? '#define PORT 1\n' : ''}${kind === 'deck' ? '#define DECK 1\n' : ''}
    uniform sampler2D tDiffuse, tRoad, tZone; uniform float uTime, uFogDensity, uReflect, uWet, uRain; uniform vec3 uFogColor, uSky; uniform vec4 uSiren, uHead[8]; uniform float uHeadI[8]; uniform vec2 uScr; uniform vec3 uDots[4];
    varying vec3 vWorld;
    #ifdef DECK
    varying vec3 vD;
    #else
    varying vec4 vRefl;
    #endif
    ${COMMON} ${LIT} ${WATER} ${INK_GLSL}
    float ln(float d, float a, float b, float w){ return smoothstep(a - w, a + w, d) * (1.0 - smoothstep(b - w, b + w, d)); }
    // how tarmac really breaks: a seam that follows the lane for a while, and short crooked cracks across it
    float cracks(float x, float y, float hw){
      float li = floor(x / 3.1), se = floor(y / 21.0), w = (vnoise(vec2(y * 0.8, li * 5.0 + 3.0)) - 0.5) * 0.45 + (vnoise(vec2(y * 4.3, li + 9.0)) - 0.5) * 0.15;
      float a = 0.7 * smoothstep(0.045, 0.012, abs(x - (li + 0.5) * 3.1 + w)) * step(0.72, hash12(vec2(se, li + 4.0)));
      float ci = floor(y / 9.0), h = hash12(vec2(ci, 7.0)), c = (h - 0.5) * 4.6 + (vnoise(vec2(x * 1.4, ci * 3.0)) - 0.5) * 0.8 + (vnoise(vec2(x * 5.5, ci)) - 0.5) * 0.2;
      float b = smoothstep(0.05, 0.015, abs(y - (ci + 0.5) * 9.0 - c)) * step(0.5, hash12(vec2(ci, 2.0))) * step(abs(x - (h - 0.5) * hw), 1.2 + 2.0 * hash12(vec2(ci, 5.0)));
      return max(a, b);
    }
    void main(){
      vec2 p = vWorld.xz; float t = uTime, dist = length(cameraPosition - vWorld);
      vec2 uv = (p - uMap.xy) * uMap.zw;
      #ifdef DECK
      float lat = vD.x, hw = vD.y, sJ = vD.z, r = abs(lat) - hw; float st = 4.0, zone = 5.0, flag = 0.0, cover = 0.0, water = 0.0, wd = 99.0;
      #else
      vec4 R = texture2D(tRoad, uv); float lat = R.x, r = R.y, sJ = R.z, hw = R.w;
      float n0 = vnoise(p * 0.21), n00 = vnoise(p * 0.21 + 40.0); vec4 Q = texture2D(tZone, uv), Q2 = texture2D(tZone, (p + (vec2(n0, n00) - 0.5) * 22.0 - uMap.xy) * uMap.zw);
      float zone = floor(Q2.r * 255.0 + 0.5), z0 = floor(Q.r * 255.0 + 0.5), st = floor(Q.g * 255.0 + 0.5) - 1.0, flag = Q.b, cover = (Q2.a - 0.50196) * 2.008; if (z0 > 12.5 || z0 < 1.5) zone = z0;
      #ifdef PORT
      zone = z0; float lawn = (texture2D(tShore, uv).g - 0.5) * 16.0; if (p.x > 860.0 && p.x < 1130.0 && p.y > 60.0 && p.y < 1330.0) lawn = min(lawn, max(max(4.3 - r, r - 30.0), 7.0 - shoreD(p))); if (p.x < 1130.0) { if (lawn < 0.0) zone = 13.0; else if (z0 > 12.5) zone = 3.0; }
      #endif
     
      float wd = shoreD(p), water = (1.0 - step(r, 1.4)) * step(wd, 0.0);
      #ifdef PORT
      if (water > 0.5) discard;
      #endif
      #endif
      float w1 = fwidth(r) * 0.7 + 0.004, road = 1.0 - smoothstep(-w1, w1, r), lw = fwidth(lat) * 0.6 + 0.004; if (lw > 1.5) lw = 0.02; float al = abs(lat);
      if (abs(dFdx(lat)) + abs(dFdy(lat)) > 1.8 * (length(dFdx(p)) + length(dFdy(p)))) al = 50.0; // the seam between two roads that meet at a sharp angle: no centre line there
      if (uInk.z > 0.0 && inkEdge(gl_FragCoord.xy) < 0.0) { // printed: every street is the pink road
        vec3 q = ${INK_L[0]}; if (water > 0.5) q = vnoise(vec2(p.x * 0.02 + t * 0.1, p.y * 0.16 + t * 0.25)) > 0.78 ? ${INK_L[2]} : ${INK_L[1]}; else if (r < 0.0) q = r > -0.4 ? ${INK_L[4]} : al < hw * 0.05 && fract(sJ / 11.0) < 0.46 && sJ > 4.0 ? ${INK_L[4]} : ${INK_ROAD}; else if (r < 4.0 && zone < 7.5) q = ${INK_L[1]}; else if (cover > 0.5) q = ${INK_L[3]};
        gl_FragColor = vec4(q, 1.0); return;
      }
      float n1 = fbm(p * 0.35), n2 = vnoise(p * 2.7), n3 = vnoise(p * 9.0) * smoothstep(50.0, 8.0, dist);
      bool city = zone < 7.5 || zone > 12.5;
      // ---------- what is beside the road ----------
      vec3 col = vec3(0.05, 0.05, 0.055) * (0.8 + 0.4 * n1); float rough = 1.0, wetK = 0.45;
      if (zone < 1.5) {} else if (zone < 2.5) col = vec3(0.06, 0.058, 0.066) * (0.8 + 0.4 * n1);
      else if (zone < 3.5) { vec2 g = fract(p * 0.7); col = vec3(0.13, 0.115, 0.092) * (0.75 + 0.4 * n1) * (1.0 - 0.18 * step(0.93, max(g.x, g.y))); }
      else if (zone < 4.5) { vec2 g = fract(vec2(p.x * 0.9 + 0.5 * floor(p.y * 1.4), p.y * 1.4)); col = vec3(0.075, 0.08, 0.074) * (0.7 + 0.5 * n1) * (1.0 - 0.3 * step(0.93, max(g.x, g.y))); }
      else if (zone < 5.5) { vec2 g = fract(p * 0.25); col = vec3(0.07, 0.078, 0.095) * (0.85 + 0.25 * n1) * (1.0 - 0.35 * step(0.985, max(g.x, g.y))); }
      else if (zone < 6.5) col = vec3(0.09, 0.09, 0.1) * (0.8 + 0.4 * n1);
      else if (zone < 7.5) col = mix(vec3(0.115, 0.066, 0.038), vec3(0.16, 0.1, 0.06), n1) * (0.8 + 0.4 * n3 + 0.2 * n2);
      else if (zone < 8.5) col = mix(vec3(0.15, 0.078, 0.042), vec3(0.23, 0.14, 0.085), smoothstep(0.3, 0.7, fbm(p * 0.05))) * (0.75 + 0.3 * n1 + 0.25 * n3) * (0.92 + 0.08 * sin((p.x + p.y * 0.5 + n1 * 9.0) * 2.4));
      else if (zone < 9.5) col = mix(vec3(0.012, 0.03, 0.014), vec3(0.045, 0.034, 0.018), smoothstep(0.35, 0.7, fbm(p * 0.13))) * (0.7 + 0.5 * n1 + 0.3 * n3);
      else if (zone < 10.5) col = mix(vec3(0.045, 0.06, 0.028), vec3(0.09, 0.082, 0.045), smoothstep(0.3, 0.7, fbm(p * 0.09))) * (0.8 + 0.4 * n1 + 0.2 * n3);
      else if (zone < 11.5) col = vec3(0.05, 0.06, 0.05);
      else if (zone < 12.5) col = mix(vec3(0.026, 0.042, 0.02), vec3(0.058, 0.042, 0.05), smoothstep(0.42, 0.62, fbm(p * 0.07 + 3.0))) * (0.8 + 0.4 * n1 + 0.3 * n3);
      else if (zone < 13.5) col = mix(vec3(0.012, 0.035, 0.016), vec3(0.02, 0.05, 0.02), n1);
      else if (zone < 14.5) col = vec3(0.036, 0.039, 0.047) * (0.75 + 0.5 * n1);
      else if (zone < 15.5) col = mix(vec3(0.035, 0.04, 0.03), vec3(0.05, 0.045, 0.04), n1);
      else { col = vec3(0.045, 0.045, 0.05) * (0.8 + 0.4 * n1); wetK = 0.75; col = mix(col, vec3(0.5, 0.35, 0.02), ln(abs(p.x - 997.0), 0.0, 0.25, 0.02)); }
      if (!city && zone < 12.5 && wd < 14.0) col = mix(vec3(0.2, 0.17, 0.12) * (0.7 + 0.4 * n1), col, smoothstep(5.0, 14.0, wd + n1 * 5.0));
      #ifdef PORT
      // one kind of paving in the whole old town: big slabs, warmer by the houses and greyer by the water, no hard borders
      if (zone < 12.5) { vec2 g = fract(p * 0.25); col = mix(vec3(0.074, 0.077, 0.082), vec3(0.108, 0.098, 0.082), smoothstep(0.3, 0.7, vnoise(p * 0.007 + 4.0))) * (0.82 + 0.32 * n1) * (1.0 - 0.32 * step(0.985, max(g.x, g.y))); }
      if (zone > 12.5 && zone < 13.5) { col = mix(vec3(0.018, 0.034, 0.014), vec3(0.034, 0.05, 0.02), n1) * (0.8 + 0.35 * n3 + 0.12 * step(0.5, fract((p.x * 0.8 + p.y * 0.6) / 3.2))); vec2 lc = floor(p * 2.6); float lh = hash12(lc); vec2 lf = fract(p * 2.6) - 0.5 - (vec2(hash12(lc + 3.0), hash12(lc + 9.0)) - 0.5) * 0.5; col = mix(col, lh > 0.985 ? vec3(0.2, 0.06, 0.02) : vec3(0.2, 0.12, 0.03), step(0.955, lh) * step(dot(lf, lf), 0.05) * smoothstep(45.0, 12.0, dist)); wetK = 0.04; }
      if (p.x < 1130.0) col = mix(col, vec3(0.12, 0.115, 0.1), ln(abs(lawn), 0.0, 0.16, 0.03));
      #endif
      // pavement and kerb
      if (city) {
        float sw = (1.0 - smoothstep(4.0, 4.05, r)) * step(0.0, r);
        #ifdef PORT
        sw *= step(0.0, lawn);
        #endif
        vec2 tile = fract(p / (zone > 1.5 && zone < 2.5 ? 0.9 : 2.0)); float seam = step(0.94, max(tile.x, tile.y)) * smoothstep(70.0, 20.0, dist);
        vec3 swc =
        #ifdef PORT
        zone < 12.5 ? vec3(0.138, 0.127, 0.108) :
        #endif
        zone > 2.5 && zone < 3.5 ? vec3(0.15, 0.135, 0.112) : zone > 6.5 && zone < 7.5 ? vec3(0.12, 0.1, 0.082) : zone > 4.5 && zone < 5.5 ? vec3(0.085, 0.095, 0.115) : vec3(0.075, 0.075, 0.08);
        col = mix(col, swc * (0.85 + 0.3 * n1) - seam * 0.02, sw); col = mix(col, vec3(0.13), ln(r, 0.0, 0.34, w1));
        if (zone > 1.5 && zone < 2.5) col = mix(col, vec3(0.3, 0.23, 0.03), ln(r, 1.0, 1.3, w1) * step(0.4, fract((p.x + p.y) * 1.6)) * smoothstep(80.0, 30.0, dist)); // the bumpy yellow strip
      }
      // ---------- tarmac ----------
      float paint = 0.0, yellow = 0.0, ice = 0.0; vec3 pc = vec3(0.3);
      if (road > 0.001) {
        vec3 a = vec3(0.028, 0.03, 0.036) * (0.75 + 0.5 * n1) + n2 * 0.006;
        a *= mix(1.45, 0.85, uWet); a *= 1.0 - 0.3 * step(0.8, vnoise(floor(p / vec2(5.0, 11.0)) * 3.7));
        a *= 1.0 - 0.16 * smoothstep(0.55, 0.0, min(abs(al - 1.6), abs(al - 3.2)));
        vec2 mc = floor(p / 20.0), mo = (mc + 0.5) * 20.0 + (vec2(hash12(mc), hash12(mc + 7.0)) - 0.5) * 12.0; if (city && hash12(mc + 3.0) > 0.45) a = mix(a, vec3(0.05) * (0.6 + 0.4 * step(0.5, fract((p.x + p.y) * 3.0))), smoothstep(0.5, 0.46, length(p - mo)));
        float in1 = step(3.8, sJ), D = sJ, mid = hw * 0.5; rough = 0.9; wetK = 1.0;
        if (st < 0.5) { yellow += ln(al, 0.12, 0.3, lw) * in1; paint += (ln(al, mid - 0.1, mid + 0.1, lw) * step(0.5, fract(D / 9.0)) + ln(r, -0.7, -0.5, w1)) * in1; }
        else if (st < 1.5) { // Hoshimachi: a white shoulder line, a green strip for walking, writing on the road
          paint += ln(r, -1.25, -1.1, w1) * step(0.2, sJ); a = mix(a, vec3(0.018, 0.1, 0.06), step(-1.1, r) * step(hw, 6.0) * step(0.4, vnoise(p * 1.7)) * 0.7); if (hw > 7.5) paint += ln(al, 0.0, 0.09, lw) * step(0.4, fract(D / 7.0)) * in1;
          float bx = step(sJ, 0.9) * step(0.35, sJ) * step(0.0, lat); paint += bx * step(r, -1.2); }
        else if (st < 2.5) { // Belrive: cobbles laid in fans
          vec2 q = p * 0.62; q.x += 0.5 * floor(q.y); vec2 f = fract(q) - vec2(0.5, 0.0); float rr = length(f * vec2(1.0, 0.95)), ring = floor(rr * 7.0), an = atan(f.x, f.y + 0.001) * (3.0 + ring * 2.0); vec2 cb = vec2(fract(rr * 7.0), fract(an)); float gap = max(step(0.86, cb.x), step(0.88, cb.y)) * smoothstep(45.0, 8.0, dist);
          a = mix(vec3(0.062, 0.058, 0.056), vec3(0.088, 0.08, 0.07), hash12(vec2(ring, floor(an)) + floor(q))) * (0.7 + 0.45 * n1) * (1.0 - 0.6 * gap); wetK = 0.85; paint += ln(r, -0.2, 0.0, w1) * 0.35; }
        else if (st < 3.5) { // Fogmarket: two yellow lines at the kerb, white dashes, zigzags before a crossing
          yellow += (ln(r, -0.42, -0.32, w1) + ln(r, -0.68, -0.58, w1)) * step(1.0, sJ); float zz = step(sJ, 15.0) * step(4.4, sJ); paint += ln(al, 0.0, 0.09, lw) * step(0.35, fract(D / 5.0)) * step(4.0, sJ) * (1.0 - zz); paint += zz * (ln(abs(lat + 0.0) + 0.28 * abs(fract(D / 2.0) - 0.5) * 2.0, 0.1, 0.24, lw) + ln(abs(r + 1.3) + 0.28 * abs(fract(D / 2.0) - 0.5) * 2.0, 0.1, 0.24, lw)); }
        else if (st < 4.5) { // Jinwan and the High Road: smooth, bright, many lanes
          a *= 0.86; float k3 = hw / 3.0; yellow += ln(al, 0.14, 0.32, lw) * in1; paint += (ln(al, k3 - 0.09, k3 + 0.09, lw) + ln(al, k3 * 2.0 - 0.09, k3 * 2.0 + 0.09, lw)) * step(0.45, fract(D / 10.0)) * in1 + ln(r, -0.6, -0.4, w1) * in1; }
        else if (st < 5.5) { // Mont-Givre: packed snow, two black tracks each way, patches of ice
          float tr = min(min(abs(al - 1.7), abs(al - 3.5)), al > 5.0 ? abs(al - 5.6) : 9.0), tk = smoothstep(0.75, 0.3, tr + (n2 - 0.5) * 0.35) * smoothstep(-0.8, -1.8, r); if (sJ < 1.0) tk = smoothstep(0.35, 0.6, n1); vec3 sn = vec3(0.42, 0.46, 0.55) * (0.7 + 0.45 * n1) + n3 * 0.05; ice = smoothstep(0.62, 0.72, fbm(p * 0.07 + 21.0)); a = mix(sn, a * 1.6, tk * 0.85); a = mix(a, vec3(0.1, 0.16, 0.22), ice * 0.8); wetK = mix(0.25, 1.0, max(ice, tk * 0.6)); }
        else if (st < 6.5) { yellow += ln(al, 0.0, 0.13, lw) * step(0.42, fract(D / 12.0)) * in1; paint += ln(r, -0.8, -0.62, w1) * 0.7; a *= 1.5; a = mix(a, vec3(0.2, 0.125, 0.075) * (0.7 + 0.5 * n1), smoothstep(-2.6, 0.3, r + (fbm(p * 0.22) - 0.5) * 6.0) * 0.9); }
        else if (st < 7.5) { paint += ln(r, -0.5, -0.36, w1) + ln(al, 0.0, 0.1, lw) * step(0.5, fract(D / 8.0)); a = mix(a, vec3(0.03, 0.028, 0.014), smoothstep(-1.6, 0.0, r + (n1 - 0.5) * 3.0) * 0.8); }
        else if (st < 8.5) { a = vec3(0.07, 0.068, 0.062) * (0.75 + 0.4 * n1) * (1.0 - 0.5 * ln(fract(D / 7.0) * 7.0, 0.0, 0.1, 0.02)); paint += ln(r, -0.55, -0.4, w1); yellow += ln(al, 0.1, 0.24, lw); }
        else if (st < 9.5) { yellow += ln(al, 0.15, 0.35, lw); paint += (ln(al, 3.9, 4.1, lw) + ln(al, 7.9, 8.1, lw)) * step(0.45, fract(p.x / 12.0)) + ln(r, -0.8, -0.6, w1); }
        else if (st < 10.5) { a *= 1.35; float k3 = hw > 11.0 ? hw / 3.6 : hw * 0.5; yellow += (hw > 11.0 ? ln(al, 1.7, 1.86, lw) + ln(al, 0.0, 1.7, lw) * step(0.82, fract((lat + D) / 3.0)) * 0.6 : ln(al, 0.1, 0.26, lw)) * in1; paint += (ln(al, k3 * 1.55 - 0.09, k3 * 1.55 + 0.09, lw) + (hw > 11.0 ? ln(al, k3 * 2.5 - 0.09, k3 * 2.5 + 0.09, lw) : 0.0)) * step(0.5, fract(D / 11.0)) * in1 + ln(r, -0.8, -0.62, w1) * in1; }
        else if (st > 12.5) { // plain Montréal asphalt, patched every spring. A yellow line only where there is room for two
          vec2 pt2 = floor(p / vec2(3.7, 6.1)); a *= 0.92 + 0.34 * step(0.86, hash12(pt2 + 5.0)); a *= 1.0 - 0.6 * cracks(lat, D, hw) * in1 * smoothstep(55.0, 14.0, dist);
          if (hw > 5.3) yellow += ln(al, 0.0, 0.12, lw) * step(0.42, fract(D / 9.0)) * in1; if (hw > 6.55) paint += ln(r, -0.62, -0.48, w1) * in1; else paint += ln(r, -2.15, -2.05, w1) * step(fract(D / 6.2), 0.12) * step(9.0, sJ) + step(fract(D / 6.2) * 6.2, 0.1) * step(-2.1, r) * step(9.0, sJ) * step(hw, 6.3); }
        else if (st > 11.5) { // granite setts in rows across the street, worn smooth down the middle, a gutter of long slabs
          vec2 gp = mat2(0.906, 0.423, -0.423, 0.906) * p; bool inJ = sJ < 0.6; float v2 = (inJ ? gp.y : sJ) * 3.4, ro = floor(v2); vec2 q2 = vec2((inJ ? gp.x : lat) * 2.3 + 0.5 * mod(ro, 2.0) + 0.2 * hash12(vec2(ro, 3.0)), v2), f2 = fract(q2); float gt = step(-0.95, r), hs2 = hash12(floor(q2) + 0.5), fade = smoothstep(48.0, 9.0, dist);
          if (gt > 0.5 && !inJ) { f2 = fract(vec2(lat, sJ * 0.8)); hs2 = hash12(vec2(floor(sJ * 0.8), sign(lat))); } float gap = max(step(0.9, f2.x), step(0.88, f2.y)) * fade; a = mix(vec3(0.05, 0.051, 0.056), vec3(0.092, 0.088, 0.084), mix(0.5, hs2, 0.4 + 0.6 * fade)) * (0.68 + 0.5 * n1) * (1.0 - 0.62 * gap) * (1.0 + 0.18 * gt); wetK = 0.92; }
        else { paint += ln(r, -0.45, -0.33, w1) * step(0.25, vnoise(p * 0.7)) + ln(al, 0.0, 0.1, lw) * step(0.6, fract(D / 10.0)); a *= 1.15; }
        // where people cross
        if (flag > 0.5) { float bar = st > 2.5 && st < 3.5 ? 1.7 : 1.3; float cw = step(0.6, sJ) * step(sJ, 3.6) * step(r, -0.9) * smoothstep(0.5 - lw / bar, 0.5 + lw / bar, abs(fract(lat / bar) - 0.5) * 2.0); if (st > 4.5 && st < 5.5) cw *= step(0.5, n1); paint += cw; }
        vec2 sc = p - uScr; if (max(abs(sc.x), abs(sc.y)) < 9.5 && sJ < 0.5) { vec2 d2 = vec2(sc.x + sc.y, sc.x - sc.y) * 0.7071; float a1 = step(abs(d2.x), 1.7) * step(0.5, fract(d2.y / 1.1)), a2 = step(abs(d2.y), 1.7) * step(0.5, fract(d2.x / 1.1)); paint += max(a1, a2); }
        for (int i = 0; i < 4; i++) { float d3 = length(p - uDots[i].xy); paint += smoothstep(uDots[i].z + 0.03, uDots[i].z - 0.03, d3) + ln(d3, uDots[i].z + 3.6, uDots[i].z + 3.8, 0.03) * step(0.5, fract(atan(p.y - uDots[i].y, p.x - uDots[i].x) * 2.5)); }
        float wear = 0.55 + 0.45 * smoothstep(0.25, 0.6, vnoise(p * 0.9)); paint = min(1.0, paint) * wear * road; yellow = min(1.0, yellow) * wear * road;
        a = mix(a, vec3(0.3), paint * 0.82); a = mix(a, vec3(0.38, 0.25, 0.03), yellow * 0.85); col = mix(col, a, road);
      }
      // snow and sand lie over everything but the driven part
      #ifndef DECK
      if (cover > 0.02) { float s2 = smoothstep(0.25, 0.75, cover + (n1 - 0.5) * 0.8) * (1.0 - road); col = mix(col, vec3(0.4, 0.45, 0.56) * (0.72 + 0.45 * n1) + step(0.985, hash12(floor(p * 14.0))) * smoothstep(26.0, 6.0, dist) * 0.5, s2); wetK = mix(wetK, 0.03, s2); if (st < 4.5 || st > 5.5) col = mix(col, vec3(0.36, 0.4, 0.5), road * cover * smoothstep(-2.5, 0.0, r + (n1 - 0.5) * 3.0)); }
      if (cover < -0.02) { float s3 = smoothstep(0.3, 0.8, -cover + (n1 - 0.5)) * smoothstep(-0.4, 1.5, r); col = mix(col, vec3(0.2, 0.125, 0.075) * (0.7 + 0.5 * n1 + 0.2 * n3), s3 * (zone > 7.5 ? 0.6 : 1.0)); wetK *= 1.0 + cover * 0.95; }
      #endif
      // ---------- wet ----------
      float pud = smoothstep(0.66 - 0.16 * uWet, 0.8 - 0.14 * uWet, fbm(p * 0.045 + 7.3)) * wetK * (0.3 + 0.7 * road); pud = max(pud, road * uWet * 0.8 * smoothstep(-1.6, 0.0, r) * step(0.0, sJ) * wetK); pud = max(pud, ice * road * 0.85);
      #ifdef PORT
      pud *= 0.2 + 0.8 * road;
      #endif
     
      float ring = 0.0; vec2 rdir = vec2(0.0);
      if (uRain > 0.02 && dist < 60.0) for (int k = 0; k < 2; k++) { vec2 rp = p * (k == 0 ? 1.5 : 2.3) + float(k) * 5.3, ri = floor(rp), rf = fract(rp) - 0.5; float ph = hash12(ri + float(k) * 11.0), rt = fract(t * (1.1 + 0.3 * float(k)) + ph); rf += (vec2(hash12(ri + 1.7), hash12(ri + 4.1)) - 0.5) * 0.4; float r1 = (1.0 - rt) * smoothstep(0.06, 0.0, abs(length(rf) - rt * 0.42)) * step(ph, uRain * 0.95 + 0.05); ring += r1; rdir += rf * r1; }
      vec2 distort = vec2(vnoise(p * 1.3 + t * 0.2) - 0.5, vnoise(p * 1.1 - t * 0.17) - 0.5) * 0.006 * (1.0 - pud * 0.6) + rdir * 0.045 * (0.35 + 0.65 * pud);
      if (water > 0.5) { col = vec3(0.004, 0.01, 0.018); distort = vec2(vnoise(p * 0.12 + vec2(t * 0.15, 0.0)) - 0.5, vnoise(p * 0.08 + vec2(0.0, t * 0.11)) - 0.5) * 0.04 + (vnoise(p * 0.9 + t * 0.6) - 0.5) * 0.012; pud = 1.0; wetK = 1.0; float fo = smoothstep(-5.0, 0.0, wd + 2.0 * sin(t * 0.6 + p.y * 0.05 + n1 * 5.0)) * step(0.5, vnoise(p * 1.4 + t * 0.4)); col += vec3(0.2, 0.22, 0.25) * fo * 0.7; if (cover > 0.5) { col = mix(col, vec3(0.3, 0.36, 0.44), smoothstep(0.4, 0.6, n1)); } }
      // ---------- light ----------
      vec3 lm = lampAt(p); vec3 light = uSky * (cover > 0.2 ? 1.0 + cover * 0.5 : zone > 7.5 && zone < 12.5 ? 2.3 : 1.0) + lm;
      #ifndef PORT
      float hz = abs(p.y + ${f1(B)}), inTun = step(hz, ${f1(HW)}) * step(${f1(TUN0)}, p.x) * step(p.x, ${f1(TUN1)}) * step(vWorld.y, 1.0);
      if (hz < ${f1(HW)} && inTun < 0.5 && p.x > -60.0) { float lx = floor(p.x / 40.0 + 0.5) * 40.0, lz = -80.0 + sign(p.y + 80.0) * 9.0, d = length(vec2(p.x - lx, p.y - lz)); light += vec3(0.7, 0.8, 1.0) * exp(-d * d / 70.0) * 2.0; }
      if (inTun > 0.5) { light = vec3(0.02) + vec3(1.0, 0.45, 0.1) * (0.55 + 0.45 * cos(p.x * 0.7854)) * (1.0 - smoothstep(4.0, 12.0, hz)) * 1.5 + vec3(0.25, 0.1, 0.03); }
      #endif
      #ifdef DECK
      light = uSky * 1.2 + (vec3(0.35, 0.55, 1.0) * exp(-(hw - al) * 0.7) * 1.5 + vec3(0.5, 0.45, 0.8) * 0.6);
      #endif
      float hs = 0.0;
      for (int i = 0; i < 8; i++) { if (uHeadI[i] <= 0.0) continue; vec2 v = p - uHead[i].xy, dir = uHead[i].zw; float al2 = dot(v, dir); if (al2 < -1.0 || al2 > 72.0) continue; float la = length(v - dir * al2); hs += smoothstep(al2 * 0.32 + 1.6, al2 * 0.08, la) * smoothstep(70.0, 4.0, al2) * smoothstep(-1.0, 3.0, al2) * uHeadI[i] * 2.4; } if (hs > 2.2) hs = 2.2 + 0.9 * (1.0 - exp(-(hs - 2.2) / 1.6)); // many cars in one place do not bleach the road
      light += vec3(0.85, 0.9, 1.0) * 2.6 * (1.0 - exp(-hs / 2.6)) * (cover > 0.3 ? 0.55 : 1.0);
      if (uSiren.w > 0.0) { float sd = length(p - uSiren.xy); light += mix(vec3(0.1, 0.25, 2.2), vec3(2.2, 0.12, 0.08), uSiren.z) * exp(-sd * sd / 260.0) * uSiren.w; }
      vec3 lit = col * light;
      #ifdef REFLECT
      vec3 V = normalize(cameraPosition - vWorld); float fres = 0.08 + 0.92 * pow(1.0 - max(V.y, 0.0), 4.0);
      float dry = 0.25 + 0.75 * smoothstep(0.0, 0.4, uWet), amt = mix(0.1 + 0.3 * uWet, 0.95, pud) * mix(1.0, 0.45, max(paint, yellow)) * (0.35 + 0.65 * road + water) * fres * max(wetK, water) * (water > 0.5 ? 1.0 : dry); amt *= 1.0 - (city ? ln(r, 0.0, 0.34, w1) : 0.0);
      if (amt > 0.004) { vec2 u2 = vRefl.xy / vRefl.w + distort; float sp = mix(0.02 - 0.008 * uWet, 0.003, pud); vec3 q = texture2D(tDiffuse, u2 + vec2(0.0, -2.0 * sp)).rgb * 0.12 + texture2D(tDiffuse, u2 + vec2(0.0, -sp)).rgb * 0.22 + texture2D(tDiffuse, u2).rgb * 0.32 + texture2D(tDiffuse, u2 + vec2(0.0, sp)).rgb * 0.22 + texture2D(tDiffuse, u2 + vec2(0.0, 2.0 * sp)).rgb * 0.12; lit = lit * (1.0 - amt * 0.5) + q * amt * uReflect; }
      #endif
      lit += vec3(0.5, 0.6, 0.8) * ring * (0.4 + pud) * 0.035 * wetK;
      gl_FragColor = vec4(applyFog(lit, dist, uFogColor, uFogDensity), 1.0);
    }`,
});
