// ============================================================================
//  The 'retro' look (gfx.js picks it per game) and the low-poly kit every 3D game on Fanal builds with. Parts:
//  - psMat: an unlit-or-Gouraud material with per-vertex fog. The PS1 wobble (vertices snapped to the picture's pixel grid) and warp
//    (textures mapped affinely) made the ground swim behind Miko, so both are off unless a game asks for them: stage({ wobble: true });
//  - the post pass: 15-bit colour with a 4×4 ordered dither, read from a low render target and drawn nearest;
//  - LP: a tiny builder (boxes, prisms, cones, quads, smooth spheres) merged into one vertex-coloured mesh, and a few textures (64 px for
//    the retro look, 256 px with grain for the modern one); mikoMesh: Miko, low-poly or smooth to match the material she gets.
//  stage() lives in gfx.js now (re-exported here, so the games' imports keep working).
// ============================================================================
import * as THREE from 'three';
export const PSLOOK = { look: 'retro' };/* (gfx.js sets it as a stage is made: psTex draws for that look) */

const VS = `uniform vec2 uRes; uniform vec3 uColor, uLight; uniform float uAmb, uLit, uFogN, uFogF, uSnap, uAff;
varying vec3 vCol; varying vec3 vUv; varying float vFog;
void main(){ vec4 lp = vec4(position, 1.0); vec3 n = normal;
#ifdef USE_INSTANCING
  lp = instanceMatrix * lp; n = mat3(instanceMatrix) * n;
#endif
  vec4 mv = modelViewMatrix * lp, p = projectionMatrix * mv; vec2 h = uRes * 0.5;
  if (uSnap > 0.5) p.xy = floor(p.xy / p.w * h + 0.5) / h * p.w;
  gl_Position = p; vec3 c = uColor;
#ifdef USE_COLOR
  c *= color;
#endif
#ifdef USE_INSTANCING_COLOR
  c *= instanceColor;
#endif
  float l = 1.0; if (uLit > 0.0) { float d = max(dot(normalize(mat3(modelMatrix) * n), uLight), 0.0); l = mix(1.0, uAmb + (1.0 - uAmb) * d, uLit); } vCol = c * l;
  vUv = uAff > 0.5 ? vec3(uv * p.w, p.w) : vec3(uv, 1.0); vFog = smoothstep(uFogN, uFogF, -mv.z); }`;
const FS = `uniform sampler2D uMap; uniform float uUseMap, uOpacity, uCut, uAdd; uniform vec3 uFogC; varying vec3 vCol; varying vec3 vUv; varying float vFog;
void main(){ vec3 c = vCol; float a = uOpacity; if (uUseMap > 0.5) { vec4 t = texture2D(uMap, vUv.xy / vUv.z); if (t.a < uCut) discard; c *= t.rgb; a *= t.a; }
  gl_FragColor = vec4(uAdd > 0.5 ? c * (1.0 - vFog) : mix(c, uFogC, vFog), a); }`;

// one set of shared uniforms per picture (resolution, light, fog), handed to every material of that game
export function psEnv(w, h, o = {}) { return { uRes: { value: new THREE.Vector2(w, h) }, uLight: { value: new THREE.Vector3(...(o.light || [0.4, 0.8, 0.45])).normalize() }, uAmb: { value: o.amb ?? 0.45 },
  uFogN: { value: o.fogN ?? 30 }, uFogF: { value: o.fogF ?? 90 }, uFogC: { value: new THREE.Color(o.fog ?? 0x0a0d1c) }, uSnap: { value: o.wobble ? 1 : 0 }, uAff: { value: o.wobble ? 1 : 0 } }; }
// lit: Gouraud from the env's light (0 = flat colour, for lamps, windows, the sky)
export function psMat(env, o = {}) { const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, vertexColors: !!o.vc, transparent: !!o.transparent, depthWrite: o.depthWrite ?? !o.transparent, side: o.side ?? THREE.FrontSide,
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { ...env, uColor: { value: new THREE.Color(o.color ?? 0xffffff) }, uLit: { value: o.lit ?? 1 }, uMap: { value: o.map || null }, uUseMap: { value: o.map ? 1 : 0 }, uOpacity: { value: o.opacity ?? 1 }, uCut: { value: o.cut ?? (o.transparent ? 0.004 : 0.5) }, uAdd: { value: o.add ? 1 : 0 } } });
  if (o.noFog) m.uniforms.uFogF = { value: 1e9 }, m.uniforms.uFogN = { value: 1e9 - 1 }; return m; }

// ---------------------------------------------------------------- the post pass: dither + 15-bit colour (out: sRGB for a canvas, linear for a render target)
const PVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const PFS = `uniform sampler2D tSrc; uniform float uOut, uDither, uLv; varying vec2 vUv;
float bayer(vec2 p){ int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0)), i = x + y * 4;
  int m[16]; m[0]=0;m[1]=8;m[2]=2;m[3]=10;m[4]=12;m[5]=4;m[6]=14;m[7]=6;m[8]=3;m[9]=11;m[10]=1;m[11]=9;m[12]=15;m[13]=7;m[14]=13;m[15]=5;
  for (int k = 0; k < 16; k++) if (k == i) return float(m[k]) / 16.0; return 0.0; }
void main(){ vec3 c = pow(max(texture2D(tSrc, vUv).rgb, 0.0), vec3(1.0 / 2.2)); float b = (bayer(gl_FragCoord.xy) - 0.47) * uDither;
  c = clamp(floor(c * uLv + 0.5 + b) / uLv, 0.0, 1.0); gl_FragColor = vec4(uOut > 0.5 ? c : pow(c, vec3(2.2)), 1.0); }`;
export function psPost(src, toCanvas) { const mat = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, depthTest: false, depthWrite: false,
    uniforms: { tSrc: { value: src }, uOut: { value: toCanvas ? 1 : 0 }, uDither: { value: 1 }, uLv: { value: 31 } } });
  const scene = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; scene.add(q);
  return { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat, dispose() { q.geometry.dispose(); mat.dispose(); } }; }

// ---------------------------------------------------------------- a small renderer of its own for a 3D game: made on start, gone on exit
let PR = null;
export function psRenderer(w = 320, h = 180) {
  if (PR && PR.w === w && PR.h === h) return PR; if (PR) PR.dispose();
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power', stencil: false }); r.setPixelRatio(1); r.setSize(w, h, false);
  const rt = new THREE.WebGLRenderTarget(w, h, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true }), post = psPost(rt.texture, true);
  PR = { w, h, canvas, r, rt, post, dither: true,
    render(scene, cam) { r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); post.mat.uniforms.uDither.value = this.dither ? 1 : 0; r.render(post.scene, post.cam); },
    dispose() { rt.dispose(); post.dispose(); r.dispose(); try { r.forceContextLoss(); } catch (e) { /* gone already */ } PR = null; } };
  return PR; }
export const psDrop = () => { if (PR) PR.dispose(); };
// free a game's scene (geometries, materials, textures)
export function psFree(root) { const seen = new Set(); root.traverse(o => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
  const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { if (seen.has(m)) continue; seen.add(m); const tx = [m.map, m.roughnessMap, m.normalMap, m.emissiveMap, m.alphaMap, m.uniforms && m.uniforms.uMap && m.uniforms.uMap.value];
      for (const t of tx) if (t && t.isTexture && !seen.has(t)) { seen.add(t); t.dispose(); } m.dispose(); } }); }

// ---------------------------------------------------------------- LP: a low-poly builder, everything merged into one vertex-coloured geometry
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color();
const NI = g => g.index ? g.toNonIndexed() : g;/* (polyhedra come non-indexed already: no warning) */
const BASE = { box: NI(new THREE.BoxGeometry(1, 1, 1)), boxs: NI(new THREE.BoxGeometry(1, 1, 1, 3, 3, 3)), cyl: {}, cone: {}, quad: NI(new THREE.PlaneGeometry(1, 1)), ico: NI(new THREE.IcosahedronGeometry(0.5, 0)),
  sph: [1, 2, 3].map(d => NI(new THREE.IcosahedronGeometry(0.5, d))) };
const cylOf = (n, top) => { const k = n + ':' + top, M = top ? BASE.cyl : BASE.cone; return M[k] || (M[k] = NI(new THREE.CylinderGeometry(top ? 0.5 * top : 0, 0.5, 1, n, 1))); };
export function LP(o = {}) { const P = [], N = [], C = [], U = [], JT = o.jitter ?? 0.06;
  const add = (g, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, shade = 1) => { _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); _n.getNormalMatrix(_m); _c.set(col);
    const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv; const tv = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { tv.fromBufferAttribute(p, i).applyMatrix4(_m); P.push(tv.x, tv.y, tv.z); tv.fromBufferAttribute(nn, i).applyMatrix3(_n).normalize(); N.push(tv.x, tv.y, tv.z);
      const k = shade * (1 - Math.random() * JT); C.push(_c.r * k, _c.g * k, _c.b * k); U.push(uv ? uv.getX(i) * Math.max(sx, sz) * api.uvs : 0, uv ? uv.getY(i) * Math.max(sy, g === BASE.quad ? sz : 0) * api.uvs : 0); } return api; };
  const api = { uvs: 1,/* texture repeats per unit */
    box: (x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) => add(BASE.box, x, y + sy / 2, z, sx, sy, sz, col, rx, ry, rz),/* sits on y */
    boxc: (x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) => add(BASE.box, x, y, z, sx, sy, sz, col, rx, ry, rz),/* centred on y */
    boxs: (x, y, z, sx, sy, sz, col, ry = 0) => add(BASE.boxs, x, y + sy / 2, z, sx, sy, sz, col, 0, ry, 0),/* subdivided, for big walls: the warp stays a wobble */
    cyl: (x, y, z, r, h, col, n = 6, top = 1, rx = 0, rz = 0) => add(cylOf(n, top), x, y + h / 2, z, r * 2, h, r * 2, col, rx, 0, rz),
    cone: (x, y, z, r, h, col, n = 6) => add(cylOf(n, 0), x, y + h / 2, z, r * 2, h, r * 2, col),
    ball: (x, y, z, r, col) => add(BASE.ico, x, y, z, r * 2, r * 2, r * 2, col),
    sph: (x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, d = 2) => add(BASE.sph[d - 1], x, y, z, sx, sy, sz, col, rx, ry, rz),/* a smooth ellipsoid, centred (sizes are diameters) */
    quad: (x, y, z, sx, sz, col, rx = -Math.PI / 2, ry = 0) => add(BASE.quad, x, y, z, sx, sz, 1, col, rx, ry),
    get empty() { return P.length === 0; },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeBoundingSphere(); return g; },
    mesh(mat) { return new THREE.Mesh(this.geo(), mat); } };
  return api; }

// ---------------------------------------------------------------- textures, drawn once per game (repeating): 64 px and nearest for the retro look, 256 px with
// a grain over them and mipmapped for the modern one (gfx.js turns their filtering up)
export function psTex(kind) { const S = PSLOOK.look === 'modern' ? 4 : 1, o = document.createElement('canvas'); o.width = o.height = 64 * S; const g = o.getContext('2d'); g.scale(S, S); let s = 7; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (kind === 'cobble') { f(0, 0, 64, 64, '#6e6a70'); for (let y = 0; y < 64; y += 8) for (let x = (y / 8 & 1) * 5; x < 70; x += 10) { const v = 150 + rn() * 50 | 0; f(x + 1, y + 1, 8, 6, `rgb(${v},${v - 6},${v - 14})`); f(x + 1, y + 6, 8, 1, 'rgba(0,0,0,.25)'); if (S > 1) f(x + 1, y + 1, 8, .5, 'rgba(255,255,255,.18)'); } }
  else if (kind === 'brick') { f(0, 0, 64, 64, '#5a3a32'); for (let y = 0; y < 64; y += 6) for (let x = (y / 6 & 1) * 6; x < 70; x += 12) { const v = rn() * 40 | 0; f(x + 1, y + 1, 10, 4, `rgb(${170 + v},${92 + v / 2},${70 + v / 3})`); if (S > 1) { f(x + 1, y + 1, 10, .5, 'rgba(255,255,255,.14)'); f(x + 1, y + 4.5, 10, .5, 'rgba(0,0,0,.22)'); } } }
  else if (kind === 'stone') { f(0, 0, 64, 64, '#8a8478'); for (let y = 0; y < 64; y += 16) for (let x = (y / 16 & 1) * 12; x < 70; x += 24) { const v = 180 + rn() * 40 | 0; f(x + 1, y + 1, 22, 14, `rgb(${v},${v - 8},${v - 22})`); if (S > 1) { f(x + 1, y + 1, 22, .5, 'rgba(255,255,255,.16)'); f(x + 1, y + 14.5, 22, .5, 'rgba(0,0,0,.2)'); } } }
  else if (kind === 'wood') { for (let y = 0; y < 64; y += 8) { const v = rn() * 30 | 0; f(0, y, 64, 8, `rgb(${120 + v},${80 + v},${48 + v / 2})`); f(0, y + 7, 64, 1, 'rgba(0,0,0,.35)'); for (let k = 0; k < 3; k++) f(rn() * 60, y + 2 + rn() * 4, 6, 1, 'rgba(0,0,0,.15)'); } }
  else if (kind === 'snow') { f(0, 0, 64, 64, '#e8eef8'); for (let k = 0; k < 90; k++) f(rn() * 64, rn() * 64, 2, 1, rn() < .5 ? '#ffffff' : '#c8d4e8'); }
  else if (kind === 'water') { f(0, 0, 64, 64, '#2a4a7a'); for (let k = 0; k < 40; k++) f(rn() * 64, rn() * 64, 6 + rn() * 8, 1, rn() < .5 ? '#4a6aa0' : '#1c365e'); }
  else if (kind === 'window') { f(0, 0, 64, 64, '#3a3442'); for (let y = 6; y < 64; y += 20) for (let x = 6; x < 64; x += 16) { const lit = rn() < .45; f(x, y, 8, 12, lit ? '#ffd890' : '#1a2036'); f(x + 3.5, y, 1, 12, '#2a2232'); if (S > 1) { f(x - .5, y + 12, 9, 1, 'rgba(255,255,255,.2)'); f(x, y + 5.5, 8, .5, '#2a2232'); } } }
  if (S > 1 && kind !== 'window') { const n = 64 * S, im = g.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (rn() - .5) * 22; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0); }/* a grain, so close up it reads as a material */
  const t = new THREE.CanvasTexture(o); if (S > 1) { t.anisotropy = 8; } else { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }

export { stage } from './gfx.js';
export { THREE };

// ---------------------------------------------------------------- Miko (red fawn, navy sweater with a red stripe, red tuque, teal collar and a brass tag): a group, nose
// along +z, feet at 0, hips at x ±0.13, z ±0.3. Smooth ellipsoids on a lit modern material, the same shapes coarser (and jittered) on the
// retro one. Head, tail and each leg (hip and knee) are their own parts: .gait(phase, amount) walks her (legs in diagonal pairs, knees
// folding on the swing, a bob, a nod) and wags the tail, faster when she's still
export function mikoMesh(mat) { const retro = !!mat.isShaderMaterial, d = retro ? 1 : 2, J = retro ? 0.05 : 0, F = 0xc8703a, FL = 0xd88a52, D = 0x9a5228, CR = 0xf0d8b8, NV = 0x1c274c, INK = 0x16100c;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const T = LP({ jitter: J });
  T.sph(0, 0.55, 0.2, 0.4, 0.44, 0.5, F, 0, 0, 0, d).sph(0, 0.55, -0.06, 0.37, 0.38, 0.8, F, 0, 0, 0, d).sph(0, 0.57, -0.32, 0.38, 0.4, 0.42, F, 0, 0, 0, d)/* chest, barrel, rump */
   .sph(0, 0.44, 0.06, 0.26, 0.16, 0.5, FL, 0, 0, 0, d)/* the paler belly */
   .sph(0, 0.565, -0.01, 0.43, 0.455, 0.66, NV, 0, 0, 0, d).sph(0, 0.575, 0.0, 0.435, 0.44, 0.08, 0xd8343c, 0, 0, 0, d).sph(0, 0.575, 0.07, 0.433, 0.438, 0.03, 0xf4efe6, 0, 0, 0, d).sph(0, 0.575, -0.07, 0.433, 0.438, 0.03, 0xf4efe6, 0, 0, 0, d)/* the sweater, its stripe */
   .sph(0, 0.565, 0.3, 0.39, 0.42, 0.07, 0x2a3866, 0, 0, 0, d).sph(0, 0.565, -0.32, 0.37, 0.4, 0.07, 0x2a3866, 0, 0, 0, d)/* its ribbed edges */
   .sph(0, 0.72, 0.36, 0.25, 0.36, 0.27, F, -0.55, 0, 0, d)/* the neck */
   .cyl(0, 0.63, 0.39, 0.145, 0.07, 0x2fc4b2, retro ? 8 : 18, 1, 0.75).cyl(0, 0.585, 0.5, 0.035, 0.014, 0xe8b664, retro ? 6 : 12, 1, Math.PI / 2);/* collar, tag */
  body.add(T.mesh(mat));
  // the head: a pivot at the cranium's centre, so it can nod
  const H = LP({ jitter: J }); H.sph(0, 0.02, 0, 0.34, 0.31, 0.34, F, 0, 0, 0, d).sph(-0.09, -0.05, 0.08, 0.17, 0.18, 0.2, F, 0, 0, 0, d).sph(0.09, -0.05, 0.08, 0.17, 0.18, 0.2, F, 0, 0, 0, d)/* cranium, cheeks */
   .sph(0, -0.01, 0.15, 0.15, 0.12, 0.22, F, 0.2, 0, 0, d).sph(0, -0.065, 0.21, 0.19, 0.14, 0.25, CR, 0, 0, 0, d).sph(0, -0.11, 0.2, 0.13, 0.06, 0.18, 0xe8c8a4, 0, 0, 0, d)/* stop, muzzle, chin */
   .sph(0, -0.018, 0.335, 0.09, 0.066, 0.062, INK, 0, 0, 0, d).sph(-0.016, 0.004, 0.36, 0.028, 0.014, 0.016, 0x9a96a0, 0, 0, 0, 1)/* the nose and its shine */
   .sph(0, -0.105, 0.29, 0.07, 0.012, 0.05, 0x5a2a22, 0, 0, 0, 1);/* the mouth line */
  for (const s of [-1, 1]) H.sph(s * 0.088, 0.06, 0.145, 0.072, 0.078, 0.05, INK, 0, s * 0.35, 0, d).sph(s * 0.088 - 0.012, 0.082, 0.168, 0.024, 0.024, 0.014, 0xffffff, 0, s * 0.35, 0, 1)/* eyes and their catchlights */
    .sph(s * 0.17, 0.08, -0.01, 0.09, 0.1, 0.12, D, 0, 0, 0, d).sph(s * 0.19, -0.05, 0.0, 0.08, 0.28, 0.17, 0x7a3a1c, 0.1, 0, s * 0.22, d);/* the ears, dropping */
  H.sph(0, 0.19, -0.03, 0.35, 0.34, 0.35, 0xd8343c, -0.15, 0, 0, d)/* the tuque: a knit dome, two ribs, a folded brim, a pompom */
   .sph(0, 0.245, -0.04, 0.33, 0.02, 0.33, 0xb02430, -0.15, 0, 0, d).sph(0, 0.29, -0.05, 0.28, 0.02, 0.28, 0xb02430, -0.15, 0, 0, d)
   .cyl(0, 0.12, -0.02, 0.18, 0.07, 0xf4efe6, retro ? 10 : 22, 1, -0.15).sph(0, 0.37, -0.09, 0.13, 0.12, 0.13, 0xf4efe6, 0, 0, 0, d).sph(0.03, 0.395, -0.07, 0.08, 0.07, 0.08, 0xffffff, 0, 0, 0, 1);
  const head = H.mesh(mat); head.position.set(0, 0.8, 0.52); body.add(head);
  // the tail, from its root: three segments curling up, a pale tip
  const TL = LP({ jitter: J }); { let y = 0, z = 0; for (let i = 0; i < 6; i++) { const e = 0.35 + i * 0.2, r = 0.085 - i * 0.008; y += Math.sin(e) * 0.05; z -= Math.cos(e) * 0.05; TL.sph(0, y, z, r * 2, r * 2, 0.2, i > 3 ? FL : F, e, 0, 0, d); } }
  const tail = TL.mesh(mat); tail.position.set(0, 0.68, -0.48); body.add(tail);
  // legs: a hip (upper leg, a thigh on the hind ones) and a knee (lower leg, a pale paw)
  const up = [0, 1].map(h => { const L = LP({ jitter: J }); L.cyl(0, -0.24, 0, 0.068, 0.26, F, retro ? 6 : 12); if (h) L.sph(0, -0.06, -0.01, 0.16, 0.28, 0.22, F, 0, 0, 0, d); else L.sph(0, -0.04, 0.01, 0.13, 0.2, 0.16, F, 0, 0, 0, d); return L.geo(); });
  const lo = LP({ jitter: J }).cyl(0, -0.19, 0, 0.052, 0.2, D, retro ? 6 : 12).sph(0, -0.2, 0.035, 0.12, 0.075, 0.16, CR, 0, 0, 0, d).sph(0, -0.17, 0.0, 0.11, 0.07, 0.11, CR, 0, 0, 0, d).geo(), legs = [], knees = [];
  for (const [x, z, h] of [[-0.13, 0.3, 0], [0.13, 0.3, 0], [-0.13, -0.3, 1], [0.13, -0.3, 1]]) { const m = new THREE.Mesh(up[h], mat); m.position.set(x, 0.455, z); const k = new THREE.Mesh(lo, mat); k.position.y = -0.24; m.add(k); body.add(m); legs.push(m); knees.push(k); }
  g.legs = legs; g.head = head; g.tail = tail; g.body = body;
  g.gait = (ph, k) => { for (let i = 0; i < 4; i++) { const o = ph + (i === 0 || i === 3 ? 0 : Math.PI), sw = Math.sin(o), lift = Math.max(0, Math.cos(o));
      legs[i].rotation.x = sw * 0.6 * k; knees[i].rotation.x = (i < 2 ? 1 : -1) * lift * 0.75 * k; }
    body.position.y = Math.abs(Math.sin(ph)) * 0.022 * k; head.rotation.x = Math.sin(ph * 2) * 0.05 * k; head.rotation.z = 0;
    const now = performance.now() / 1000; tail.rotation.y = Math.sin(now * (k > 0.2 ? 7 : 11)) * (k > 0.2 ? 0.25 : 0.42); tail.rotation.x = -0.1 * k; };
  g.gait(0, 0); return g; }
export function psGlowTex() { const o = document.createElement('canvas'); o.width = o.height = 64; const g = o.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; return t; }
