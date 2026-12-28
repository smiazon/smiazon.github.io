// DEAD SHIFT — how the picture is made. The whole game is a stop-motion film shot on miniature sets: card, painted wood, felt,
// tin and plasticine under one warm lamp and a cold fill. Two halves:
//   ps2(material, viewmodel, {kind})  gives any lit material a hand-made surface (brush strokes, raw card edges, thumb marks)
//   PS2Pipeline                       is the camera: contact shadows, halation, grain, a shallow lens, one grade a map
// (The names are from an older look. Picture: Tape still shows that one.)
import * as THREE from 'three';

export const snapUniform = { value: new THREE.Vector2(1e5, 1e5) };
export const snapUniformVM = { value: new THREE.Vector2(1e5, 1e5) };
export const rimUniform = { value: new THREE.Color(0x3a4450) }; // a thin edge of light so bodies read against the dark
export const boilUniform = { value: 0 };                        // steps twelve times a second: clay is never quite the same twice
const patched = new WeakSet();

/** one small picture holds everything a hand leaves behind. r: brush strokes, g: paper, b: thumb prints (a height), a: where paint chips */
let _hand; function handTex() {
  if (_hand) return _hand; const N = 256, D = new Uint8Array(N * N * 4), H = new Float32Array(4096); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4096; i++) H[i] = R();
  const vn = (u, v, px, py, k) => { u *= px; v *= py; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (x, y) => H[(((x % px) + px) % px * 61 + ((y % py) + py) % py * 167 + k * 911) & 4095]; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  const P = []; for (let i = 0; i < 13; i++) P.push([R(), R(), 0.075 + R() * 0.05, R() * 6.28, 0.7 + R() * 0.25]); const sat = (v) => Math.max(0, Math.min(255, v * 255)) | 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, o = (y * N + x) * 4, wob = v + (vn(u, v, 3, 3, 1) - 0.5) * 0.05, run = vn(u, v, 2, 7, 2);
    D[o] = sat(0.5 + (vn(u, wob, 3, 64, 3) - 0.5) * 0.7 * (0.4 + run) + (vn(u, wob, 6, 128, 4) - 0.5) * 0.35 + (run - 0.5) * 0.4);
    D[o + 1] = sat(vn(u, v, 6, 6, 5) * 0.45 + vn(u, v, 23, 23, 6) * 0.3 + vn(u, v, 90, 90, 7) * 0.25);
    let h = 0.5 + (vn(u, v, 7, 7, 8) - 0.5) * 0.5; for (const [cx, cy, r, a, sq] of P) { let dx = u - cx, dy = v - cy; dx -= Math.round(dx); dy -= Math.round(dy); const X = (dx * Math.cos(a) + dy * Math.sin(a)) / (r * sq), Y = (-dx * Math.sin(a) + dy * Math.cos(a)) / r, d = Math.hypot(X, Y); if (d < 1) { const w = 1 - d * d; h = h * (1 - w) + (0.36 + 0.13 * Math.sin((Math.hypot(X * 1.15, Y + 0.55 + X * X * 0.35)) * 30)) * w; } }
    D[o + 2] = sat(h); D[o + 3] = sat(vn(u, v, 9, 9, 9) * 0.5 + vn(u, v, 31, 31, 10) * 0.35 + vn(u, v, 100, 100, 11) * 0.15);
  }
  _hand = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); _hand.wrapS = _hand.wrapT = THREE.RepeatWrapping; _hand.magFilter = THREE.LinearFilter; _hand.minFilter = THREE.LinearMipmapLinearFilter; _hand.generateMipmaps = true; _hand.anisotropy = 4; _hand.needsUpdate = true; return _hand;
}

const NOISE = `
float dsHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float dsNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(dsHash(i), dsHash(i+vec2(1.0,0.0)), f.x), mix(dsHash(i+vec2(0.0,1.0)), dsHash(i+vec2(1.0,1.0)), f.x), f.y); }
`;
const f3 = (v) => v.toFixed(4);
/** what each stuff does to its paint. s: pictures a metre, stroke, paper, edge: how wide the raw edge is (metres), core: its colour, bump, wrap: how softly light goes round it, sheen: fuzz */
const STUFF = {
  card: { s: 0.34, stroke: 0.34, paper: 0.18, edge: 0.03, core: [0.80, 0.70, 0.54], keep: 0.42, bump: 0.35, wrap: 0.12 },
  wood: { s: 0.3, stroke: 0.55, paper: 0.10, edge: 0.034, core: [0.80, 0.58, 0.34], keep: 0.5, bump: 0.5, wrap: 0.05 },
  felt: { s: 1.1, stroke: 0.06, paper: 0.42, edge: 0, bump: 0.8, wrap: 0.35, sheen: 0.5 },
  tin: { s: 0.5, stroke: 0.22, paper: 0.10, edge: 0.03, core: [0.62, 0.62, 0.60], keep: 0.2, bump: 0.15, wrap: 0, chip: 1 },
  clay: { s: 1.9, stroke: 0, paper: 0.2, edge: 0, bump: 0.7, wrap: 0.3, thumb: 1 },
};
const VM = 0.055; // what you hold is that much smaller than a room, and so are the marks on it

/** Give a lit material its hand-made surface.
 * kind: card (the default), wood, felt, tin, clay. surface: 'floor' | 'wall' | 'ceil' also breaks up picture repeats and lays slow grime. wet: puddles. rim: an edge of light. rough: a sum in the shader's own language, how much of the thumb marks stay (0 is polished) */
export function ps2(mat, vm = false, opts = {}) {
  if (patched.has(mat)) return mat;
  patched.add(mat);
  const surf = opts.surface || '', kind = opts.kind || 'card', K = STUFF[kind], z = vm ? VM : 1, S = K.s / z;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSnap = vm ? snapUniformVM : snapUniform; sh.uniforms.uHand = { value: handTex() }; sh.uniforms.uBoil = boilUniform; if (opts.rim) sh.uniforms.uRim = rimUniform;
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', `uniform vec2 uSnap; uniform float uBoil; attribute vec3 aBox, aHalf; varying vec3 vBx, vHf, vRest, vRN;\n${opts.vert?.head || ''}\n${surf ? 'varying vec3 vDsW;\n' : ''}void main() { vBx = aBox; vHf = aHalf; vRest = position; vRN = normal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${opts.vert?.body || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        if (uSnap.x < 9e4) { vec4 p = gl_Position; vec2 ndc = p.xy / p.w; ndc = floor(ndc * uSnap + 0.5) / uSnap; gl_Position.xy = ndc * p.w; }
        ${surf ? 'vDsW = (modelMatrix * vec4(transformed, 1.0)).xyz;' : ''}`);
    let F = sh.fragmentShader
      .replace('void main() {', `uniform sampler2D uHand; uniform float uBoil; ${opts.rim ? 'uniform vec3 uRim;' : ''} varying vec3 vBx, vHf, vRest, vRN; vec2 dsP; vec4 dsA, dsB;\n${opts.frag?.head || ''}\n${surf ? `varying vec3 vDsW;\nfloat dsWet;\n${NOISE}` : ''}\nvoid main() { { vec3 a = abs(vRN); dsP = (a.y > 0.6 ? vRest.xz : a.x > a.z ? vRest.zy : vRest.xy) * ${f3(S)}; ${opts.alongY ? 'dsP = dsP.yx;' : ''} ${kind === 'clay' ? 'dsP += floor(fract(uBoil * vec2(0.37, 0.61)) * 4.0) * 0.004;' : ''} dsA = texture2D(uHand, dsP); dsB = texture2D(uHand, dsP * 4.3 + 0.37); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${opts.frag?.color || ''}
        diffuseColor.rgb *= (1.0 + (dsA.r * 0.6 + dsB.r * 0.4 - 0.5) * ${f3(K.stroke)} * 2.0) * (1.0 + (dsA.g * 0.5 + dsB.g * 0.5 - 0.5) * ${f3(K.paper)} * 2.0${opts.rough ? ` * (${opts.rough})` : ''});
        ${K.edge && !opts.noEdge ? `{ vec3 h = vHf; if (h.x + h.y + h.z > 0.0) { vec3 d = h - abs(vBx); float a = min(d.x, min(d.y, d.z)), c = max(d.x, max(d.y, d.z)), e = d.x + d.y + d.z - a - c, w = ${f3(K.edge * z)} * (0.35 + 1.3 * dsB.a); float raw = 1.0 - smoothstep(w * 0.55, w, e); ${K.chip ? `raw *= smoothstep(0.42, 0.56, dsA.a + 0.1);` : 'raw *= 0.55 + 0.45 * smoothstep(0.3, 0.6, dsA.a);'}
          vec3 core = mix(vec3(${K.core.map(f3).join()}), diffuseColor.rgb * 1.7, ${f3(K.keep)}); diffuseColor.rgb = mix(diffuseColor.rgb, core, raw * 0.85); } }` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 dx = dFdx(dsP), dy = dFdy(dsP); float k = ${f3(K.bump * 0.02 * z / Math.max(0.3, K.s))} * smoothstep(0.22, 0.02, length(dx) + length(dy))${opts.rough ? ` * (${opts.rough})` : ''}; vec4 m = ${kind === 'clay' ? 'vec4(0.0, 0.85, 0.12, 0.0)' : kind === 'felt' ? 'vec4(0.0, 1.0, 0.0, 0.0)' : 'vec4(0.6, 0.5, 0.0, 0.0)'};
          float h0 = dot(dsA, m); vec2 dH = vec2(dot(texture2D(uHand, dsP + dx), m) - h0, dot(texture2D(uHand, dsP + dy), m) - h0) * k;
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float det = dot(sx, R1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dH.x * R1 + dH.y * R2)); }
        ${opts.frag?.normal || ''}`);
    const wrap = K.wrap; if (wrap) for (const n of ['lights_lambert_pars_fragment', 'lights_phong_pars_fragment']) if (F.includes(`#include <${n}>`)) F = F.replace(`#include <${n}>`, THREE.ShaderChunk[n].replace('saturate( dot( geometryNormal, directLight.direction ) )', `saturate( ( dot( geometryNormal, directLight.direction ) + ${f3(wrap)} ) / ${f3(1 + wrap)} )`));
    F = F.replace('#include <opaque_fragment>', `${K.sheen ? `{ float e = 1.0 - max(0.0, dot(normal, normalize(vViewPosition))); outgoingLight += outgoingLight * e * e * ${f3(K.sheen)} * (0.6 + dsB.g); }` : ''}
      ${opts.rim ? `{ vec3 N = normalize(normal); float e = 1.0 - max(0.0, dot(N, normalize(vViewPosition))); outgoingLight += uRim * (e * e * e * 1.5 + 0.10) * (0.6 + 0.4 * N.y) * (0.12 + diffuseColor.rgb * 1.7); }` : ''}
      ${opts.frag?.out || ''}\n#include <opaque_fragment>`);
    if (surf) {
      const off = surf === 'wall'
        ? 'vec2 cell = floor(vMapUv); vec2 o = vec2(floor(dsHash(vec2(cell.x, floor(vDsW.x*0.13) + floor(vDsW.z*0.13)*7.0)) * 4.0) * 0.25, 0.0);'
        : 'vec2 cell = floor(vMapUv); vec2 o = floor(vec2(dsHash(cell), dsHash(cell + 17.0)) * 2.0) * 0.5;';
      F = F
        .replace('#include <map_fragment>', `
          ${off}
          vec4 sampledDiffuseColor = textureGrad(map, vMapUv + o, dFdx(vMapUv), dFdy(vMapUv));
          diffuseColor *= sampledDiffuseColor;
          vec2 gp = ${surf === 'wall' ? 'vec2(vDsW.x + vDsW.z, vDsW.y * 1.7)' : 'vDsW.xz'};
          float g1 = dsNoise(gp * 0.21 + 3.0), g2 = dsNoise(gp * 0.9), g3 = dsNoise(gp * 3.1);
          float grime = smoothstep(0.35, 0.95, g1 * 0.62 + g2 * 0.3 + g3 * 0.16);
          diffuseColor.rgb *= mix(vec3(1.10), ${surf === 'wall' ? 'vec3(0.62, 0.56, 0.50)' : 'vec3(0.60, 0.56, 0.52)'}, grime);
          dsWet = ${opts.wet ? `smoothstep(${(0.62 - opts.wet * 0.2).toFixed(2)}, ${(0.72 - opts.wet * 0.2).toFixed(2)}, g1 * 0.7 + g2 * 0.4)` : '0.0'};
          diffuseColor.rgb *= 1.0 - dsWet * 0.45;`)
        .replace('#include <specularmap_fragment>', `float specularStrength = ${opts.wet ? '0.10 + dsWet * 1.0' : '0.06'};`);
    } else if (kind === 'tin') F = F.replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength *= 0.45 + dsB.r * 0.9;');
    sh.fragmentShader = F;
  };
  mat.customProgramCacheKey = () => ['ds', surf, kind, vm ? 1 : 0, opts.wet || 0, opts.rim ? 'rim' : '', opts.noEdge ? 'n' : '', opts.alongY ? 'y' : '', opts.key || ''].join();
  return mat;
}

/** where a point sits inside its own block, so the shader knows how far the nearest raw edge is. Call before the shape is moved. s: its scale */
export function edges(g, type, s = [1, 1, 1], on = true) {
  const P = g.attributes.position, n = P.count, a = new Float32Array(n * 3), h = new Float32Array(n * 3);
  if (on && type === 'box') { g.computeBoundingBox(); const b = g.boundingBox, H = [(b.max.x - b.min.x) / 2 * s[0], (b.max.y - b.min.y) / 2 * s[1], (b.max.z - b.min.z) / 2 * s[2]], C = [(b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2]; for (let i = 0; i < n; i++) { a[i * 3] = (P.getX(i) - C[0]) * s[0]; a[i * 3 + 1] = (P.getY(i) - C[1]) * s[1]; a[i * 3 + 2] = (P.getZ(i) - C[2]) * s[2]; h.set(H, i * 3); } }
  else if (on && type === 'cyl') { g.computeBoundingBox(); const b = g.boundingBox, H = (b.max.y - b.min.y) / 2 * s[1]; for (let i = 0; i < n; i++) { const y = P.getY(i), r = Math.hypot(P.getX(i), P.getZ(i)); let R = 0; const N = g.attributes.normal; if (Math.abs(N.getY(i)) > 0.9) { a[i * 3] = r < 1e-5 ? 0 : 1; R = 1; } else { a[i * 3] = R = 1; } const q = Math.max(b.max.x, 1e-4) * s[0]; a[i * 3] *= q; h[i * 3] = q * R; a[i * 3 + 1] = (y - (b.max.y + b.min.y) / 2) * s[1]; h[i * 3 + 1] = H; h[i * 3 + 2] = 999; } }
  g.setAttribute('aBox', new THREE.BufferAttribute(a, 3)); g.setAttribute('aHalf', new THREE.BufferAttribute(h, 3)); return g;
}

const postVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// bright pass + wide blur, at a quarter of the internal size
const bloomFrag = `
precision highp float;
uniform sampler2D tScene; uniform vec2 uDir; uniform float uPick; varying vec2 vUv;
vec3 pick(vec2 uv){ vec3 c = min(texture2D(tScene, uv).rgb, vec3(4.0)); if (uPick > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.42, 1.1, l); } return c; }
void main(){
  vec3 c = pick(vUv) * 0.2270;
  c += (pick(vUv + uDir * 1.384) + pick(vUv - uDir * 1.384)) * 0.3162;
  c += (pick(vUv + uDir * 3.230) + pick(vUv - uDir * 3.230)) * 0.0703;
  gl_FragColor = vec4(c, 1.0);
}`;

const DEPTH = `
uniform sampler2D tDepth; uniform vec2 uClip, uTan;
float lin(float r, vec2 k){ float z = r * 2.0 - 1.0; return 2.0 * k.x * k.y / (k.y + k.x - z * (k.y - k.x)); }
`;
// soft contact shadows: how much of the half ball over a point is taken up by its neighbours. what you hold is drawn into the first twentieth of the depth range and left out
const aoFrag = `
precision highp float; ${DEPTH} uniform vec2 uRes; varying vec2 vUv;
vec3 at(vec2 uv){ float r = texture2D(tDepth, uv).x; float z = r < 0.05 ? 1e4 : lin(r, uClip); return vec3((uv * 2.0 - 1.0) * uTan * z, -z); }
void main(){
  float r = texture2D(tDepth, vUv).x, z = lin(r, uClip); if (r < 0.05 || z > 60.0) { gl_FragColor = vec4(1.0, 999.0, 0.0, 1.0); return; }
  vec3 P = at(vUv), px = at(vUv + vec2(1.0 / uRes.x, 0.0)) - P, mx = P - at(vUv - vec2(1.0 / uRes.x, 0.0)), py = at(vUv + vec2(0.0, 1.0 / uRes.y)) - P, my = P - at(vUv - vec2(0.0, 1.0 / uRes.y));
  vec3 N = normalize(cross(abs(px.z) < abs(mx.z) ? px : mx, abs(py.z) < abs(my.z) ? py : my));
  float R = 0.85, k = min(0.16, R / (z * uTan.y) * 0.5), a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, sum = 0.0;
  for (int i = 0; i < 11; i++) { float f = (float(i) + 0.6) / 11.0, a = a0 + float(i) * 2.399; vec3 v = at(vUv + vec2(cos(a) * uTan.y / uTan.x, sin(a)) * k * f) - P; float d2 = dot(v, v); sum += max(0.0, dot(v, N) - 0.012 * z) / (d2 + 0.03) * step(d2, R * R * 1.6) ; }
  gl_FragColor = vec4(max(0.0, 1.0 - sum * 0.155), z, 0.0, 1.0);
}`;
const aoBlur = `
precision highp float; uniform sampler2D tAO; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec2 c = texture2D(tAO, vUv).xy; float s = c.x, w = 1.0; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tAO, vUv + uDir * float(i)).xy; float k = exp(-abs(q.y - c.y) * 5.0 / (0.3 + c.y * 0.12)) * exp(-float(i * i) * 0.12); s += q.x * k; w += k; } gl_FragColor = vec4(s / w, c.y, 0.0, 1.0); }`;

/** four colours a map, dark to paper: the menus are set in them too */
export const INKS = {
  flat: ['#060b14', '#16384a', '#b08a4a', '#f6e8c4'],
  zone: ['#0a0d12', '#33475a', '#93a3a4', '#f1f0e2'],
  metro: ['#0e0806', '#5a2a18', '#d08a48', '#f6e4bc'],
  bones: ['#08070c', '#2c2438', '#a08a68', '#f0e4c4'],
};
/** the film stock of each place. lift: what the darks lean to, gain: the lights, sat, glow: halation */
export const STOCKS = {
  flat: { lift: [0.012, 0.034, 0.050], gain: [1.05, 1.00, 0.91], sat: 1.10, glow: 0.9 },
  zone: { lift: [0.022, 0.036, 0.050], gain: [1.03, 1.01, 0.95], sat: 1.05, glow: 0.7 },
  metro: { lift: [0.036, 0.026, 0.030], gain: [1.05, 0.99, 0.92], sat: 1.08, glow: 0.95 },
  bones: { lift: [0.018, 0.020, 0.036], gain: [1.04, 0.99, 0.92], sat: 1.02, glow: 1.2 },
};

const postFrag = `
precision highp float; ${DEPTH}
uniform sampler2D tScene, tBloom, tAO; uniform vec2 uRes, uOut;
uniform float uFilm, uDither, uTime, uFlash, uTintAmt, uDesat, uScan, uBloom, uGrain, uExp, uBurn, uFade, uSat, uGlow, uLens;
uniform vec3 uTint, uShadow, uLight, uLift, uGain; // uShadow, uLight: the darks and the lights of the room you are in
varying vec2 vUv;
float bayer(vec2 p){ int i = int(mod(p.x,4.0)) + int(mod(p.y,4.0))*4; float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); for(int k=0;k<16;k++){ if(k==i) return m[k]/16.0 - 0.5; } return 0.0; }
float hash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030) + 0.17); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 97.13); }
vec3 raw(vec2 uv){ return texture2D(tScene, uv).rgb; }
void main(){
  vec2 q = vUv - 0.5; float beat = floor(uTime * 12.0);
  if (uFilm > 0.5) {
    vec2 uv = vUv + (vec2(hash(vec2(beat, 3.0)), hash(vec2(beat, 9.0))) - 0.5) * 0.7 / uOut; // the gate is never perfectly still
    float r = texture2D(tDepth, uv).x; bool vm = r < 0.05; float d = vm ? 0.4 : lin(r, uClip);
    // a macro lens: far things and the rim of the picture go soft, the middle never does
    float soft = uLens * (vm ? 0.0 : smoothstep(16.0, 70.0, d) * 0.9 + smoothstep(0.16, 0.42, dot(q, q)) * 0.8); vec3 c = raw(uv);
    if (soft > 0.06) { vec2 o = vec2(uOut.y / uOut.x, 1.0) * soft * 0.0042; c += raw(uv + o * vec2(0.9, 0.35)) + raw(uv + o * vec2(-0.35, 0.9)) + raw(uv + o * vec2(-0.9, -0.35)) + raw(uv + o * vec2(0.35, -0.9)) + raw(uv + o * vec2(0.5, 0.0)) + raw(uv - o * vec2(0.5, 0.0)); c /= 7.0; }
    float ao = vm ? 1.0 : mix(texture2D(tAO, uv).x, 1.0, smoothstep(24.0, 55.0, d)); c *= mix(vec3(0.16, 0.13, 0.20), vec3(1.0), ao);
    vec3 b = texture2D(tBloom, uv).rgb; float hot = max(b.r, max(b.g, b.b)); c += b * uBloom * 0.5 + vec3(1.0, 0.26, 0.07) * hot * uGlow * 0.30; // light bleeds red through the back of the film
    c *= uExp * (1.0 + (hash(vec2(beat, 1.0)) - 0.5) * 0.02); c = 1.0 - exp(-c * 1.15); c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
    float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c * uShadow, c * uLight, smoothstep(0.05, 0.6, l)); c = c * uGain + uLift * (1.0 - l) * (1.0 - l) * 1.3; c = mix(vec3(l), c, uSat * (1.0 - uDesat * 0.85));
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.28); // a little toe and shoulder
    float vig = 1.0 - smoothstep(0.14, 0.62, dot(q, q)) * 0.42; c *= vig; c = mix(c, uTint, uTintAmt); c = mix(c, vec3(1.0, 0.74, 0.38), uBurn * (0.35 + 0.65 * smoothstep(0.1, 0.6, length(q)))); c += uFlash;
    vec2 gp = floor(vUv * uOut / max(1.0, uOut.y / 900.0)); float g = hash(gp + beat * 17.3) + hash(gp * 0.5 + beat * 5.1) - 1.0; c += g * uGrain * (0.35 + 0.65 * (1.0 - l)) ; c *= uFade;
    gl_FragColor = vec4(c, 1.0); return;
  }
  vec2 px = floor(vUv * uRes), uv = (px + 0.5) / uRes; vec3 c = raw(uv) + texture2D(tBloom, uv).rgb * uBloom; c *= uExp; c = c / (1.0 + max(vec3(0.0), c - 0.55) * 0.62); c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
  float l0 = dot(c, vec3(0.299,0.587,0.114)); c = mix(c * uShadow, c * uLight, smoothstep(0.05, 0.6, l0)); c = (c - 0.5) * 1.07 + 0.505; float vig = 1.0 - (smoothstep(0.12, 0.62, dot(q,q)) * 0.55 + dot(q,q) * 0.35);
  c = mix(vec3(dot(c, vec3(0.299,0.587,0.114))), c, 1.0 - uDesat); c = mix(c, uTint, uTintAmt); c = mix(c, vec3(1.0, 0.72, 0.35), uBurn * (0.35 + 0.65 * smoothstep(0.1, 0.6, length(q)))); c += uFlash;
  c += (hash(px + fract(uTime) * 91.0) - 0.5) * 0.05 * (1.0 - l0 * 0.8); float levels = 31.0; if (uDither > 0.5) c += bayer(px) / levels; c = floor(clamp(c,0.0,1.0) * levels + 0.5) / levels; c *= 1.0 - uScan * 0.09 * mod(px.y, 2.0); c *= vig * uFade;
  gl_FragColor = vec4(c, 1.0);
}`;

export class PS2Pipeline {
  constructor(renderer) {
    this.renderer = renderer; this.height = 0; this.film = true;
    const bOpt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, type: THREE.HalfFloatType }, T = (o = bOpt) => new THREE.WebGLRenderTarget(16, 16, o);
    this.b1 = T(); this.b2 = T(); this.a1 = T(); this.a2 = T(); this.sizes(4);
    const tDepth = { value: this.rt.depthTexture }, uClip = { value: new THREE.Vector2(0.05, 160) }, uTan = { value: new THREE.Vector2(1, 1) }; this.shared = { tDepth, uClip, uTan };
    const M = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: postVert, fragmentShader, depthTest: false, depthWrite: false, uniforms });
    this.bloomMat = M(bloomFrag, { tScene: { value: null }, uDir: { value: new THREE.Vector2() }, uPick: { value: 1 } });
    this.aoMat = M(aoFrag, { tDepth, uClip, uTan, uRes: { value: new THREE.Vector2(16, 16) } }); this.aoBlurMat = M(aoBlur, { tAO: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.post = M(postFrag, {
      tDepth, uClip, uTan, tScene: { value: this.rt.texture }, tBloom: { value: this.b2.texture }, tAO: { value: this.a1.texture }, uRes: { value: new THREE.Vector2(16, 16) }, uOut: { value: new THREE.Vector2(16, 16) }, uFilm: { value: 1 }, uDither: { value: 0 }, uTime: { value: 0 },
      uFlash: { value: 0 }, uTint: { value: new THREE.Vector3(0.6, 0, 0) }, uTintAmt: { value: 0 }, uDesat: { value: 0 }, uScan: { value: 0 }, uBloom: { value: 0.85 }, uGrain: { value: 0.045 }, uShadow: { value: new THREE.Vector3(1, 1, 1) }, uLight: { value: new THREE.Vector3(1, 1, 1) },
      uBurn: { value: 0 }, uExp: { value: 1.95 }, uFade: { value: 1 }, uSat: { value: 1 }, uGlow: { value: 1 }, uLens: { value: 1 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    });
    this.quadScene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false; this.quadScene.add(this.quad); this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.resize();
  }
  /** the picture before it is developed. samples: how smooth its edges are */
  sizes(samples) { if (this.rt && this.rt.samples === samples) return; this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(this.w || 16, this.h || 16, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, type: THREE.HalfFloatType, samples }); this.rt.depthTexture = new THREE.DepthTexture(this.w || 16, this.h || 16, THREE.UnsignedIntType); if (this.post) { this.post.uniforms.tScene.value = this.rt.texture; this.shared.tDepth.value = this.rt.depthTexture; } }
  /** h: how many lines are drawn. 0: as many as the window has, up to 1080 */
  setHeight(h) { this.height = h; this.resize(); }
  setFilm(on) { this.film = !!on; this.post.uniforms.uFilm.value = on ? 1 : 0; this.sizes(on ? 4 : 0); this.rt.texture.magFilter = on ? THREE.LinearFilter : THREE.NearestFilter; this.resize(); }
  setStock(id) { const s = STOCKS[id] || STOCKS.zone, u = this.post.uniforms; u.uLift.value.fromArray(s.lift); u.uGain.value.fromArray(s.gain); u.uSat.value = s.sat; u.uGlow.value = s.glow; }
  resize() {
    const iw = Math.max(2, innerWidth), ih = Math.max(2, innerHeight), h = Math.min(this.height || 1080, this.film ? ih : 9999), w = Math.max(2, Math.round(h * iw / ih)); this.w = w; this.h = h; this.rt.setSize(w, h);
    const bw = Math.max(2, Math.round(w / 4)), bh = Math.max(2, Math.round(h / 4)), aw = Math.max(2, Math.round(w / 2)), ah = Math.max(2, Math.round(h / 2)); this.b1.setSize(bw, bh); this.b2.setSize(bw, bh); this.a1.setSize(aw, ah); this.a2.setSize(aw, ah);
    this.post.uniforms.uRes.value.set(w, h); this.post.uniforms.uOut.value.set(iw, ih); this.aoMat.uniforms.uRes.value.set(aw, ah); this.renderer.setPixelRatio(1); this.renderer.setSize(iw, ih, false);
    if (this.jitterOn) { snapUniform.value.set(w * 0.34, h * 0.34); snapUniformVM.value.set(w * 0.5, h * 0.5); } else { snapUniform.value.set(1e5, 1e5); snapUniformVM.value.set(1e5, 1e5); }
  }
  setJitter(on) { this.jitterOn = !!on; this.resize(); }
  _pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.quadScene, this.quadCam); }
  /** hands every shader over in one go, so the graphics driver works on them side by side instead of one after another while the first picture waits */
  warm(...pairs) {
    const r = this.renderer; r.setRenderTarget(this.rt); for (const [scene, camera] of pairs) r.compile(scene, camera);
    r.setRenderTarget(this.b1); for (const m of [this.bloomMat, this.aoMat, this.aoBlurMat]) { this.quad.material = m; r.compile(this.quadScene, this.quadCam); } r.setRenderTarget(null); this.quad.material = this.post; r.compile(this.quadScene, this.quadCam);
  }
  render(scene, camera, vmScene, vmCamera) {
    const r = this.renderer, u = this.post.uniforms; u.uTime.value = (u.uTime.value + 0.0167) % 100; boilUniform.value = Math.floor(u.uTime.value * 12); u.uClip.value.set(camera.near, camera.far); const t = Math.tan(camera.fov * Math.PI / 360); u.uTan.value.set(t * camera.aspect, t);
    r.setRenderTarget(this.rt); r.autoClear = true; r.render(scene, camera);
    if (vmScene) { r.autoClear = false; const gl = r.getContext(); gl.depthRange(0, 0.05); r.render(vmScene, vmCamera); gl.depthRange(0, 1); r.autoClear = true; }
    const b = this.bloomMat.uniforms, w = this.b1.width, h = this.b1.height;
    b.tScene.value = this.rt.texture; b.uPick.value = 1; b.uDir.value.set(1.6 / w, 0); this._pass(this.bloomMat, this.b1);
    b.tScene.value = this.b1.texture; b.uPick.value = 0; b.uDir.value.set(0, 1.6 / h); this._pass(this.bloomMat, this.b2);
    b.tScene.value = this.b2.texture; b.uDir.value.set(3.2 / w, 0); this._pass(this.bloomMat, this.b1);
    b.tScene.value = this.b1.texture; b.uDir.value.set(0, 3.2 / h); this._pass(this.bloomMat, this.b2);
    if (this.film) { const a = this.aoBlurMat.uniforms; this._pass(this.aoMat, this.a1); a.tAO.value = this.a1.texture; a.uDir.value.set(1 / this.a1.width, 0); this._pass(this.aoBlurMat, this.a2); a.tAO.value = this.a2.texture; a.uDir.value.set(0, 1 / this.a1.height); this._pass(this.aoBlurMat, this.a1); }
    this._pass(this.post, null);
  }
}
/** a beam of light that thins out near the eye, so walking through one never whitens the picture */
export function thin(m) { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vNear;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvNear = -mvPosition.z;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vNear;\nvoid main() {').replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(0.4, 9.0, vNear);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'thin'; return m; }
