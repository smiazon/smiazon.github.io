// The alphabet. One sheet of 256 characters, the ramps (which character stands for how much light), and the shader code everybody shares.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false; // colours are what is written, everywhere
export const EXTRA = '≈·°†‡§¤×÷¬±«»¶•─│┌┐└┘├┤┬┴┼═║╔╗╚╝╠╣╦╩╬▲▼◆○●◇□■♦♣♠♥☼↑↓←→∞∆∑√∂∫ΩπλßØ¦≡▒░█▀▄◊'; // 128 and up
const CODE = new Map(); for (let i = 32; i < 127; i++) CODE.set(String.fromCharCode(i), i); [...EXTRA].forEach((c, i) => CODE.set(c, 128 + i));
export const code = (c) => CODE.get(c) ?? 63;
// eight steps each, dark to bright
export const RAMP_LIST = { PATH: ' _-~;+<>', GRASS: '.,\'"/|YV', WATER: '  .-~~≈=', SAND: ' ..,:·;°', ROAD: ' ..,-:;=', BRICK: ',-:=]HN#', ROOF: '.-_=~≈^M', WOOD: '.:-|!IHW', CLOTH: '.;=szSZ#', SKIN: '.:coaeG@', HAIR: '\'/|\\zZX%', METAL: '.-/tT+X#', LEAF: '.,:o*&%@', WIN: '.oO0G0O8', BARK: '.:;|!1lI', ROCK: '.,:c?7%#', NULL: ' .:01{}#', PLASTER: ' .\'-:+=H', TILE: '.·:-+=□■', GLASS: ' .\'/:/%H', FUR: '.,;:vwMW', FLOOR: '.-:=+≡#H', COBBLE: '.-:~+=co', DIRT: ' .,~:;"%', BONE: '.-:ixXH#', CAR: '.-:=xXB@', CLOUD: ' ..::~~=', GEM: '.:<>◊◆#@', LINE: '==≡≡≡##H', WALK: ' ..:-==+', KERB: '--===≡≡≡', PAPER: '  ..---=', SNOW: ' .·:*=≈#', DRIFT: '·:-=+*#%' };
export const RAMP = Object.fromEntries(Object.keys(RAMP_LIST).map((k, i) => [k, i]));
const NR = Object.keys(RAMP_LIST).length;

export function makeAtlas(renderer) {
  const P = 64, c = document.createElement('canvas'); c.width = c.height = P * 16; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `700 ${P * 0.86}px Menlo, "DejaVu Sans Mono", Consolas, monospace`;
  for (const [ch, k] of CODE) { const x = (k % 16 + 0.5) * P, y = (k >> 4) * P; g.save(); g.beginPath(); g.rect((k % 16) * P + 1, y + 1, P - 2, P - 2); g.clip(); g.fillText(ch, x, y + P * 0.77); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}
export function rampTex() { const d = new Uint8Array(8 * NR); Object.values(RAMP_LIST).forEach((r, i) => [...r].forEach((c, j) => { d[i * 8 + j] = code(c); })); const t = new THREE.DataTexture(d, 8, NR, THREE.RedIntegerFormat, THREE.UnsignedByteType); t.internalFormat = 'R8UI'; t.needsUpdate = true; return t; }

export const NL = 20, NRIP = 12, NG = 64; // lights near the camera, rings on the ground, roofs that can lift
export const U = {
  uTime: { value: 0 }, uAtlas: { value: null }, uRamps: { value: null }, uSun: { value: new THREE.Vector3(0.5, 0.7, 0.3) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0.3, 0.3, 0.4) }, uBg: { value: new THREE.Color('#121218') }, uFog: { value: new THREE.Vector2(60, 190) },
  uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 1 }, uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uLN: { value: 0 },
  uRip: { value: Array.from({ length: NRIP }, () => new THREE.Vector4(0, 0, -99, 0)) }, uWho: { value: new THREE.Vector4(0, 0, 0, 1) }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uHoleD: { value: 0 }, uSlice: { value: new THREE.Vector4(0, 1, 0, 1e4) }, uRes: { value: new THREE.Vector2(1280, 720) },
  uLift: { value: new Float32Array(NG) }, uReveal: { value: new THREE.Vector4(0, 0, 9999, 0) }, uWind: { value: new THREE.Vector4(1, 0.3, 1, 0) }, uGlitch: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uNear: { value: 0 }, uCut: { value: new THREE.Vector4() }, uCutS: { value: new THREE.Vector4() }, uCutY: { value: new THREE.Vector3() }, uCutR: { value: new THREE.Vector2(1, 0) }, uOpen: { value: -1 },
  uSide: { value: 0 }, uPl: { value: new THREE.Vector3(0, 0, 9999) }, // which world: 1 the real one. plain beyond this far from a point
};
/** the two worlds lie far apart. Only one is ever there */
export const GONE = 'uniform float uSide; bool gone(vec2 p) { bool r = p.x > 700.0; return uSide > 0.5 ? !r : r; }';
/** what every glyph's vertex shader starts with */
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp usampler2D;
uniform float uTime, uNear, uHoleD, uGlitch, uNight, uWet, uShadowOn; uniform usampler2D uRamps; uniform vec3 uSun, uSunC, uAmb, uBg; uniform vec2 uFog, uRes; uniform sampler2D uShadow; uniform mat4 uShadowM;
uniform vec4 uLP[${NL}], uLC[${NL}], uRip[${NRIP}], uWho, uHole, uReveal, uWind; uniform int uLN;
out vec2 vUv; out vec4 vC; flat out float vGlow; uniform vec3 uPl; bool gFree = false;
${GONE}
uint pcg(uint v) { uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float h1(uint v) { return float(pcg(v) & 0xffffffu) / 16777215.0; }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); uvec2 u = uvec2(ivec2(i) + 40000); uint a = u.x + u.y * 65537u; return mix(mix(h1(a), h1(a + 1u), f.x), mix(h1(a + 65537u), h1(a + 65538u), f.x), f.y); }
float shade(vec3 P, vec3 N) { if (uShadowOn < 0.5) return 1.0; vec4 q = uShadowM * vec4(P + N * 0.09, 1.0); vec3 s = q.xyz * 0.5 + 0.5; vec2 sb = min(s.xy, 1.0 - s.xy); float rim = smoothstep(0.004, 0.09, min(sb.x, sb.y)); if (rim <= 0.0) return 1.0; vec2 e = 0.75 / vec2(textureSize(uShadow, 0)); float a = 0.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2.0 - 1.0; a += step(s.z - 0.0012, textureLod(uShadow, s.xy + o * e, 0.0).r); } return mix(1.0, a * 0.25, rim); }
vec3 light(vec3 P, vec3 N) {
  float d = clamp(dot(N, uSun) * 0.8 + 0.2, 0.0, 1.0), s = shade(P, N); vec3 L = uAmb * (0.72 + 0.28 * N.y) + uSunC * d * s;
  for (int i = 0; i < uLN; i++) { vec3 v = uLP[i].xyz - P; float q = dot(v, v), r = uLP[i].w; float a = clamp(1.0 - q / (r * r), 0.0, 1.0); if (a <= 0.0) continue; a *= a; L += uLC[i].rgb * a * (0.45 + 0.55 * clamp(dot(N, v) / sqrt(q + 0.01) + 0.25, 0.0, 1.0)); }
  float m = max(L.r, max(L.g, L.b)); if (m > 0.8) L *= (0.8 + (m - 0.8) / (1.0 + (m - 0.8) * 1.5)) / m; return L;
}
uint pickRamp(uint r, float lum) { return texelFetch(uRamps, ivec2(int(clamp(lum * 7.99, 0.0, 7.0)), int(r)), 0).r; }
vec3 tone(vec3 base, vec3 L) { return base * (0.15 + L * 1.0); }
/** rings that run over the ground: how high, how bright */
vec2 ripple(vec2 p) { float y = 0.0, b = 0.0; for (int i = 0; i < ${NRIP}; i++) { float t = uTime - uRip[i].z; if (t < 0.0 || t > 2.4) continue; float k = uRip[i].w, d = distance(p, uRip[i].xy), R = t * (3.2 + 5.0 * min(k, 3.0)), w = 0.35 + 0.25 * k, u = (d - R) / w; if (abs(u) > 1.0) continue; float f = (1.0 - u * u) * exp(-t * (3.0 / (0.6 + k * 0.5))) * min(1.0, k); y += f * 0.32 * min(1.6, 0.4 + k * 0.4); b += f; } return vec2(y, b); }
/** the world is typed in: how far a letter still has to fall */
float typed(vec2 p, float h, out float mess) { float d = distance(p, uReveal.xy) + h * 5.0, u = (uReveal.z - d) / 7.0; mess = 0.0; if (u >= 1.0) return 1.0; if (u <= 0.0) return 0.0; mess = 1.0 - u; return u; }
uniform vec4 uSlice; /** houses between the eye and you stand only so high */
bool sliced(vec3 w) { return w.y > uSlice.w && dot(w.xz, uSlice.xy) > uSlice.z; }
uniform vec4 uCut, uCutS; uniform vec3 uCutY; uniform vec2 uCutR; bool cutaway(vec3 w) { if (uCutY.y <= 0.0 || w.y < uCutY.x + mix(4.5, 0.9, uCutY.y)) return false; vec2 p = vec2(w.x * uCutR.x - w.z * uCutR.y, w.x * uCutR.y + w.z * uCutR.x); if (p.x < uCut.x - 1.4 || p.y < uCut.y - 1.4 || p.x > uCut.z + 1.4 || p.y > uCut.w + 1.4) return false; if (uCutY.z > 0.5) { vec2 e = cameraPosition.xz - uWho.xy; if (dot(w.xz - uWho.xy, e) > -0.5 * length(e)) return true; } return (uCutS.x > 0.5 && p.x < uCut.x + 0.4) || (uCutS.y > 0.5 && p.y < uCut.y + 0.4) || (uCutS.z > 0.5 && p.x > uCut.z - 0.4) || (uCutS.w > 0.5 && p.y > uCut.w - 0.4); }
bool hole(vec4 c, float y) { if (uHole.w <= 0.0 || y < uHole.z) return false; vec2 s = (c.xy / c.w) * vec2(uRes.x / uRes.y, 1.0) - uHole.xy; return c.w < uHoleD && dot(s, s) < uHole.w * uHole.w; }
/** put a letter on the screen. s: size in metres. back: metres toward the eye, against hiding in its own wall */
void put(vec4 view, vec2 q, float s, uint ch, vec3 col, float a, float glow, float back) { float z = -view.z; if (!gFree) { vec3 wp = transpose(mat3(viewMatrix)) * view.xyz + cameraPosition; if (gone(wp.xz)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vC = vec4(0.0); vGlow = 0.0; return; } if (uSide > 0.5) { float d = distance(wp.xz, uPl.xy) - uPl.z, w = exp(-d * d * 0.09); col += w * vec3(0.25, 0.75, 0.6) * (0.4 + col); s *= 1.0 + w * 0.5; } } view.xy += q * s; float nearer = clamp((z - back) / z, 0.5, 1.0); vec4 c = projectionMatrix * view; vec4 c2 = projectionMatrix * vec4(view.xy, view.z + back, 1.0); c.z = c2.z / c2.w * c.w; gl_Position = c; vUv = (vec2(float(ch & 15u), float(ch >> 4u)) + vec2(q.x + 0.5, 0.5 - q.y)) / 16.0; float f = smoothstep(uFog.x, uFog.y, z); vC = vec4(col, a * (1.0 - f) * (back > 2.9 ? 1.0 : smoothstep(uNear * 0.6, uNear, z))); vGlow = glow; }
void nope() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vC = vec4(0.0); vGlow = 0.0; }
`;
export const FRAG = /* glsl */`
precision highp float; uniform sampler2D uAtlas; in vec2 vUv; in vec4 vC; flat in float vGlow; out vec4 o;
void main() { float a = texture(uAtlas, vUv, -0.7).r; a = clamp((a - 0.12) * 1.45, 0.0, 1.0); if (a * vC.a < 0.01) discard; o = vec4(vC.rgb * a * vC.a, a * vC.a * (1.0 - min(1.0, vGlow) * 0.35)); }
`;
export const QUAD = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
export function glyphMat(vs, uniforms = {}) { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: COMMON + vs, fragmentShader: FRAG, uniforms: { ...U, ...uniforms }, transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true }); return m; }
/** the black bodies that hide what is behind them */
export const OCC_FRAG = /* glsl */`precision highp float; uniform vec3 uBg; uniform vec4 uSlice, uHole; uniform float uHoleD, uPass, uNear; uniform vec2 uRes, uFog; in vec3 vP; in float vW; out vec4 o;
${GONE}
#ifdef CUT
flat in vec2 vO; uniform vec4 uCut, uCutS; uniform vec3 uCutY; uniform vec2 uCutR; uniform vec4 uWho; bool cutaway(vec3 w) { if (uCutY.y <= 0.0 || w.y < uCutY.x + mix(4.5, 0.9, uCutY.y)) return false; vec2 p = vec2(w.x * uCutR.x - w.z * uCutR.y, w.x * uCutR.y + w.z * uCutR.x); if (p.x < uCut.x - 1.4 || p.y < uCut.y - 1.4 || p.x > uCut.z + 1.4 || p.y > uCut.w + 1.4) return false; if (uCutY.z > 0.5) { vec2 e = cameraPosition.xz - uWho.xy; if (dot(w.xz - uWho.xy, e) > -0.5 * length(e)) return true; } return (uCutS.x > 0.5 && p.x < uCut.x + 0.4) || (uCutS.y > 0.5 && p.y < uCut.y + 0.4) || (uCutS.z > 0.5 && p.x > uCut.z - 0.4) || (uCutS.w > 0.5 && p.y > uCut.w - 0.4); }
#endif
void main() { if (gone(vP.xz)) discard;
#ifdef CUT
if (uPass < 0.5 && (vP.y > vO.x || vO.y < 0.98 || cutaway(vP))) discard;
#endif
 if (uPass < 0.5 && (vW < uNear * 0.95 || vP.y > uSlice.w && dot(vP.xz, uSlice.xy) > uSlice.z)) discard; if (uPass < 0.5 && uHole.w > 0.0 && vP.y > uHole.z && vW < uHoleD) { vec2 s = (gl_FragCoord.xy / uRes * 2.0 - 1.0) * vec2(uRes.x / uRes.y, 1.0) - uHole.xy; if (dot(s, s) < uHole.w * uHole.w) discard; } o = vec4(uBg, 1.0); }`;
U.uPass = { value: 0 };
export const occMat = (vs, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; precision highp int; uniform float uTime; uniform vec4 uReveal; out vec3 vP; out float vW;\n' + vs, fragmentShader: OCC_FRAG, uniforms: { ...U, ...uniforms }, side: THREE.DoubleSide, ...o });
