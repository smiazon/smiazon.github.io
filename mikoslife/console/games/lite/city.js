// The Old Port in roads and blocks: one shared look for everything (few colours, dots between them, corners that jump a little), the ground from its map of
// kinds, quay walls, houses, trees, the wheel. All of it from the big game's own map (make_city.py), metres, x east, z south.
import * as THREE from 'three';
export const U = { uSun: { value: new THREE.Vector3(0.5, 0.7, 0.4) }, uSunC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uFar: { value: 900 }, uNight: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(480, 270) }, uEye: { value: new THREE.Vector3() }, uDog: { value: new THREE.Vector4() } };
const VERT = `uniform vec2 uRes; varying vec3 vW; varying vec3 vC; varying vec4 vD; attribute vec3 color; attribute vec4 data;
void main(){ vec4 w = vec4(position,1.);
#ifdef USE_INSTANCING
w = instanceMatrix*w;
#endif
w = modelMatrix*w; vW = w.xyz; vC = color;
#ifdef USE_INSTANCING_COLOR
vC *= instanceColor;
#endif
vD = data; vec4 p = projectionMatrix*viewMatrix*w; if(p.w>0.){ vec2 h = uRes*.5; p.xy = floor(p.xy/p.w*h+.5)/h*p.w; } gl_Position = p; }`;
const HEAD = `precision highp float; precision highp int; uniform vec3 uSun,uSunC,uAmb,uFog,uSky,uEye; uniform float uFar,uNight,uTime; uniform vec4 uDog; varying vec3 vW; varying vec3 vC; varying vec4 vD;
float h2(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.3); }
float bay(vec2 p){ ivec2 q = ivec2(p)&3; int i = q.y*4+q.x; int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i])+.5)/16.-.5; }
vec3 done(vec3 c, float lit){ c *= uAmb+uSunC*lit; return c; }
vec4 fin(vec3 c){ float d = length(vW-uEye), f = smoothstep(uFar*.35,uFar,d); float up = clamp((vW.y-uEye.y)/max(d,1.)*3.,0.,1.); c = mix(c,mix(uFog,uSky,up),f); c = sqrt(clamp(c,0.,1.)); c = floor((c+bay(gl_FragCoord.xy)/20.)*20.+.5)/20.; return vec4(c,1.); }
vec3 nor(){ return normalize(cross(dFdx(vW),dFdy(vW))); }
float shade(vec3 n){ float s = max(0.,dot(n,uSun)); return floor(s*5.+.5)/5.; }
float dogsh(){ float d = length(vW.xz-uDog.xz)/uDog.w; return vW.y<uDog.y+.6 && d<1. ? .55 : 1.; }`;
const sm = (body, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...(o.u || {}) }, vertexShader: VERT.replace(/varying/g, 'out').replace(/attribute/g, 'in'), fragmentShader: HEAD.replace(/varying/g, 'in') + 'out vec4 O;\n' + body, side: o.side ?? THREE.FrontSide });
export const plain = sm(`void main(){ vec3 n = nor(); O = fin(done(vC,shade(n))+vC*vD.x); }`, { side: THREE.DoubleSide });
let C = null, KIND = null, HG = null, ROOF = null, TOP = null;
export const map = () => C;
const inside = (x, z) => x >= C.x0 && z >= C.z0 && x < C.x0 + C.w && z < C.z0 + C.h;
export function kindAt(x, z) { return inside(x, z) ? KIND[(Math.floor(z - C.z0)) * C.w + Math.floor(x - C.x0)] : 4; }
export function landAt(x, z) { const u = Math.min(C.gx - 1.001, Math.max(0, (x - C.x0) / 4)), v = Math.min(C.gz - 1.001, Math.max(0, (z - C.z0) / 4)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * C.gx + i; return ((HG[k] * (1 - a) + HG[k + 1] * a) * (1 - b) + (HG[k + C.gx] * (1 - a) + HG[k + C.gx + 1] * a) * b) * 0.25 - 12; }
const lakeAt = new Map(); // a pond or the canal: a little under its own bank
export function waterAt(x, z) { const k = kindAt(x, z); return k === 4 ? C.water : landAt(x, z) - 1; }
export const wet = (k) => k === 4 || k === 11;
export function roofAt(x, z) { if (!inside(x, z)) return -99; const b = ROOF[(Math.floor(z - C.z0)) * C.w + Math.floor(x - C.x0)]; return b ? TOP[b] : -99; }
/** What she can stand on here, and whether it is water. */
export function floorAt(x, z) { const r = roofAt(x, z); if (r > -90) return r; const k = kindAt(x, z); return wet(k) ? waterAt(x, z) - 0.42 : landAt(x, z); }

export async function load(tick) {
  const [j, b] = await Promise.all([fetch('city.json').then((r) => r.json()), fetch('city.bin').then((r) => r.arrayBuffer())]); C = j; const u = new Uint8Array(b), n = C.gx * C.gz; HG = u.subarray(0, n); KIND = new Uint8Array(C.w * C.h); let o = 0;
  for (let i = n; i < u.length; i += 2) { const k = u[i] >> 4, l = (u[i] & 15) << 8 | u[i + 1]; KIND.fill(k, o, o + l); o += l; } await tick(); return C;
}
const mesh = (P, K, D, mat, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(K || P.length), 3)); g.setAttribute('data', new THREE.BufferAttribute(new Float32Array(D || P.length / 3 * 4), 4)); if (idx) g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m; };
export async function build(scene, tick) {
  /* the ground: a sheet of 4 m squares, painted from the map a metre at a time; where the map says water there is a hole */
  const tex = new THREE.DataTexture(KIND, C.w, C.h, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const GM = sm(`uniform sampler2D uK; uniform vec4 uBox; void main(){ vec2 g = vW.xz-uBox.xy; ivec2 q = ivec2(floor(g)); int k = int(texelFetch(uK,clamp(q,ivec2(0),ivec2(uBox.zw)-1),0).r*255.+.5); if(k==4||k==11) discard;
    float a = h2(floor(vW.xz*2.)), b = h2(floor(vW.xz*.25)+7.), far = smoothstep(160.,40.,length(vW-uEye)); vec3 c = k==1?vec3(.082,.086,.112):k==2?vec3(.42,.385,.33):k==3?vec3(.105,.285,.085):k==5?vec3(.52,.425,.31):k==6?vec3(.40,.31,.20):k==7?vec3(.27,.145,.066):k==8?vec3(.80,.74,.60):k==9?vec3(.14,.145,.17):k==10?vec3(.11,.07,.05):vec3(.30,.265,.225);
    c *= 1.+(a-.5)*(k==3?.34:.12)*far+(b-.5)*.13; if(k==2||k==5||k==0){ vec2 t = fract(vW.xz/2.); if(t.x<.08||t.y<.08) c *= mix(1.,.86,far); } if(k==7){ if(fract(vW.x*1.5)<.12) c *= .7; }
    O = fin(done(c,shade(vec3(0,1,0)*.8+nor()*.2))*dogsh()); }`, { u: { uK: { value: tex }, uBox: { value: new THREE.Vector4(C.x0, C.z0, C.w, C.h) } } });
  const S = 40; for (let cj = 0; cj < C.gz - 1; cj += S) { for (let ci = 0; ci < C.gx - 1; ci += S) { const w = Math.min(S, C.gx - 1 - ci), h = Math.min(S, C.gz - 1 - cj), P = [], I = []; let land = 0; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = C.x0 + (ci + i) * 4, z = C.z0 + (cj + j) * 4; P.push(x, HG[(cj + j) * C.gx + ci + i] * 0.25 - 12, z); if (!wet(kindAt(Math.min(x, C.x0 + C.w - 1), Math.min(z, C.z0 + C.h - 1)))) land++; } if (!land) continue;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } scene.add(mesh(P, null, null, GM, I)); } if (cj % 200 === 0) await tick(); }
  /* the river, and the land beyond the map, which is only a green and grey flat */
  const WM = sm(`void main(){ vec2 g = floor(vW.xz*vec2(1.,2.)); float w = sin(vW.x*.09+uTime*.7+sin(vW.z*.05)*2.)+sin(vW.z*.13-uTime*.5); float s = h2(g+floor(uTime*2.)*3.1); vec3 c = mix(vec3(.018,.095,.235),vec3(.045,.19,.36),floor(w*1.5+2.)/4.); c = done(c,.75); if(s>.985) c += uSunC*.55; O = fin(c); }`);
  const B = 2600, q = mesh([C.x0 - B, C.water, C.z0 - B, C.x0 - B, C.water, C.z0 + C.h + B, C.x0 + C.w + B, C.water, C.z0 - B, C.x0 + C.w + B, C.water, C.z0 + C.h + B], null, null, WM, [0, 1, 2, 2, 1, 3]); scene.add(q);
  /* quay walls, and the canal's own water a metre down: runs of the edge between wet and dry */
  const P = [], K = [], WP = [], wall = (x0, z0, x1, z1, k, flip) => { const a = landAt(x0, z0), b = landAt(x1, z1), lo = k === 4 ? C.water - 0.5 : Math.min(a, b) - 1.6, v = [[x0, a, z0], [x1, b, z1], [x1, lo, z1], [x0, lo, z0]], o = flip ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const i of o) { P.push(...v[i]); K.push(0.30, 0.27, 0.235); } };
  for (let j = 1; j < C.h - 1; j++) { for (const d of [0, 1]) { let st = -1, sk = 0; for (let i = 0; i <= C.w; i++) { const a = i < C.w ? KIND[(j - 1 + d) * C.w + i] : 0, b = i < C.w ? KIND[(j - d) * C.w + i] : 0, on = i < C.w && wet(b) && !wet(a) ? b : 0; if (on !== sk || (on && i - st >= 8)) { if (sk) wall(C.x0 + st, C.z0 + j, C.x0 + i, C.z0 + j, sk, !d); st = i; sk = on; } } } if (j % 700 === 0) await tick(); }
  for (let i = 1; i < C.w - 1; i++) for (const d of [0, 1]) { let st = -1, sk = 0; for (let j = 0; j <= C.h; j++) { const a = j < C.h ? KIND[j * C.w + i - 1 + d] : 0, b = j < C.h ? KIND[j * C.w + i - d] : 0, on = j < C.h && wet(b) && !wet(a) ? b : 0; if (on !== sk || (on && j - st >= 8)) { if (sk) wall(C.x0 + i, C.z0 + st, C.x0 + i, C.z0 + j, sk, !!d); st = j; sk = on; } } }
  scene.add(mesh(P, K, null, sm(`void main(){ vec3 c = vC; float r = floor(vW.y*1.6); if(fract(vW.y*1.6)<.12) c *= .7; c *= .9+.2*h2(vec2(r,floor((vW.x+vW.z)*.6+mod(r,2.)*.5))); O = fin(done(c,shade(nor()))); }`, { side: THREE.DoubleSide }))); await tick();
  for (let j = 0; j < C.h; j += 1) { let st = -1; for (let i = 0; i <= C.w; i++) { const on = i < C.w && KIND[j * C.w + i] === 11; if (on && st < 0) st = i; if ((!on || i - st >= 24) && st >= 0) { const x0 = C.x0 + st, x1 = C.x0 + i, z = C.z0 + j, a = landAt(x0, z) - 1, b = landAt(x1, z) - 1, c = landAt(x0, z + 1) - 1, d = landAt(x1, z + 1) - 1; WP.push(x0, a, z, x0, c, z + 1, x1, b, z, x1, b, z, x0, c, z + 1, x1, d, z + 1); st = on ? i : -1; } } }
  scene.add(mesh(WP, null, null, WM)); await tick();
  /* houses: walls from the map's outlines, windows from the shader, one mesh for each piece of town */
  const HM = sm(`void main(){ vec3 n = nor(), c = vC; float lit = shade(n), glow = 0.; if(vD.w>.5){ vec2 g = vec2(vD.x/3.,vD.y/3.4), f = fract(g), id = floor(g); float near = smoothstep(260.,90.,length(vW-uEye)); bool win = f.x>.28&&f.x<.72&&f.y>.24&&f.y<.80&&id.y>.5; if(vD.y>0.&&vD.y<3.4){ c *= .72; if(f.x>.12&&f.x<.88&&f.y<.78&&vD.z>.4){ c = vec3(.06,.07,.1); } }
      if(win){ float r = h2(id+vD.z*91.); c = mix(c*.55,vec3(.05,.075,.13),.4+.6*near); if(r<uNight*.42) glow = 1.; } else if(id.y>.5) c *= .94+.12*h2(floor(vec2(vD.x*1.5,vD.y*2.5))); }
    vec3 o = done(c,lit); if(glow>.5) o = vec3(.95,.62,.20); O = fin(o); }`, { side: THREE.DoubleSide });
  const COL = [[[0.36, 0.33, 0.29], [0.42, 0.35, 0.26], [0.30, 0.105, 0.062], [0.38, 0.17, 0.10], [0.25, 0.25, 0.26], [0.46, 0.41, 0.33], [0.30, 0.13, 0.09], [0.21, 0.23, 0.27]], [[0.46, 0.42, 0.35], [0.40, 0.38, 0.34]], [[0.36, 0.345, 0.32]], [[0.30, 0.20, 0.13], [0.33, 0.31, 0.29], [0.26, 0.11, 0.07]]];
  ROOF = new Uint16Array(C.w * C.h); TOP = [0]; const tiles = new Map(), L = [...C.b.map((b, n) => [b[0] / 2, b[1], b[2].map((v) => v / 2), n]), [44, 3, C.silo.map((v) => v / 2), 9001]];
  for (const [h, t, p, n] of L) {
    const N = p.length / 2; let cx = 0, cz = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < N; i++) { cx += p[i * 2]; cz += p[i * 2 + 1]; const y = landAt(p[i * 2], p[i * 2 + 1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } cx /= N; cz /= N; const top = (lo + hi) / 2 + h, key = `${Math.floor(cx / 240)},${Math.floor(cz / 240)}`; if (!tiles.has(key)) tiles.set(key, { P: [], K: [], D: [] }); const T = tiles.get(key), set = COL[t], c = n === 9001 ? [0.44, 0.42, 0.38] : set[(n * 7 + 3) % set.length], sd = ((n * 37) % 101) / 101, dk = c.map((v) => v * 0.55 + 0.04); let run = 0;
    for (let i = 0; i < N; i++) { const a = i * 2, b = ((i + 1) % N) * 2, x0 = p[a], z0 = p[a + 1], x1 = p[b], z1 = p[b + 1], l = Math.hypot(x1 - x0, z1 - z0); for (const [x, y, z, u] of [[x0, lo - 2, z0, run], [x1, lo - 2, z1, run + l], [x1, top, z1, run + l], [x0, lo - 2, z0, run], [x1, top, z1, run + l], [x0, top, z0, run]]) { T.P.push(x, y, z); T.K.push(...c); T.D.push(u, y - lo, sd, n === 9001 ? 0 : 1); } run += l; }
    const V = []; for (let i = 0; i < N; i++) V.push(new THREE.Vector2(p[i * 2], p[i * 2 + 1])); for (const f of THREE.ShapeUtils.triangulateShape(V.slice(), [])) for (const i of f) { T.P.push(V[i].x, top, V[i].y); T.K.push(...dk); T.D.push(0, 0, 0, 0); }
    TOP.push(top); const id = TOP.length - 1; let z0 = 1e9, z1 = -1e9; for (const v of V) { z0 = Math.min(z0, v.y); z1 = Math.max(z1, v.y); } for (let z = Math.max(0, Math.floor(z0 - C.z0)); z <= Math.min(C.h - 1, z1 - C.z0); z++) { const zz = C.z0 + z + 0.5, X = []; for (let i = 0; i < N; i++) { const a = V[i], b = V[(i + 1) % N]; if ((a.y > zz) !== (b.y > zz)) X.push(a.x + ((b.x - a.x) * (zz - a.y)) / (b.y - a.y)); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.round(X[i] - C.x0)); x < Math.min(C.w, Math.round(X[i + 1] - C.x0)); x++) { const k = z * C.w + x; if (!ROOF[k] || TOP[ROOF[k]] < top) ROOF[k] = id; } }
  }
  let n = 0; for (const T of tiles.values()) { scene.add(mesh(T.P, T.K, T.D, HM)); if (++n % 30 === 0) await tick(); }
  /* trees: a post and two cubes */
  const box = (P, K, x, y, z, a, b, c, k) => { for (const f of [[0, 1, 1], [0, -1, 1], [1, 1, 1], [1, -1, 1], [2, 1, 1], [2, -1, 1]]) { const [ax, s] = f, u = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [p, q] of u) { const v = ax === 0 ? [s, p, q] : ax === 1 ? [p, s, q] : [p, q, s]; P.push(x + v[0] * a, y + v[1] * b, z + v[2] * c); K.push(...k); } } };
  const TP = [], TK = []; box(TP, TK, 0, 1.4, 0, 0.18, 1.4, 0.18, [0.16, 0.085, 0.045]); box(TP, TK, 0, 4.0, 0, 1.75, 1.35, 1.75, [0.075, 0.24, 0.065]); box(TP, TK, 0.2, 5.8, 0.1, 1.05, 0.85, 1.05, [0.12, 0.33, 0.08]); const TR = new Map(); for (const [x, z] of C.t) { if (wet(kindAt(x, z)) || roofAt(x, z) > -90) continue; const k = `${Math.floor(x / 300)},${Math.floor(z / 300)}`; if (!TR.has(k)) TR.set(k, []); TR.get(k).push([x, z]); }
  const TG = mesh(TP, TK, null, plain).geometry, m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3(); for (const T of TR.values()) { const I = new THREE.InstancedMesh(TG, plain, T.length); T.forEach(([x, z], i) => { const r = Math.abs(Math.sin(x * 12.9 + z * 78.2)); m4.compose(v.set(x, landAt(x, z), z), qq.setFromAxisAngle(up, r * 6), s3.setScalar(0.8 + r * 0.6)); I.setMatrixAt(i, m4); }); I.computeBoundingSphere(); scene.add(I); } await tick();
  /* the wheel on its pier */
  const w = new THREE.Group(), WX = 620.6, WZ = -430, WY = landAt(WX, WZ) + 31; { const p = [], k = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, y = Math.cos(a) * 27, z = Math.sin(a) * 27; box(p, k, 0, y, z, 0.35, 0.35, 0.35, [0.8, 0.78, 0.74]); } const M = mesh(p, k, null, plain); w.add(M);
    const seg = (p, k, y0, z0, y1, z1, t, c, x = 0) => { const dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dy, dz), ny = (-dz / l) * t, nz = (dy / l) * t; for (const X of [x - t, x + t]) for (const [a, b] of [[[y0 + ny, z0 + nz], [y1 + ny, z1 + nz]], [[y1 - ny, z1 - nz], [y0 - ny, z0 - nz]]]) { const o = a === undefined ? 0 : [y0, z0]; p.push(X, ...a, X, ...b, X, a[0] - 2 * ny * (a[0] === y0 + ny ? 1 : -1), a[1] - 2 * nz * (a[1] === z0 + nz ? 1 : -1)); k.push(...c, ...c, ...c); } };
    const p2 = [], k2 = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, b = ((i + 1) / 28) * 6.2832; seg(p2, k2, Math.cos(a) * 27, Math.sin(a) * 27, Math.cos(b) * 27, Math.sin(b) * 27, 0.3, [0.85, 0.83, 0.8]); if (i % 2 === 0) seg(p2, k2, 0, 0, Math.cos(a) * 27, Math.sin(a) * 27, 0.12, [0.7, 0.7, 0.72]); } w.add(mesh(p2, k2, null, plain)); w.cabs = []; for (let i = 0; i < 14; i++) { const p3 = [], k3 = []; box(p3, k3, 0, -1.6, 0, 1.3, 1.2, 1.1, i % 2 ? [0.62, 0.10, 0.06] : [0.75, 0.42, 0.08]); const c = mesh(p3, k3, null, plain); c.matrixAutoUpdate = true; w.add(c); w.cabs.push(c); }
    const p4 = [], k4 = []; for (const x of [-3, 3]) for (const s of [-1, 1]) seg(p4, k4, 0, 0, -31, s * 13, 0.55, [0.75, 0.73, 0.7], x); box(p4, k4, 0, 0, 0, 3.4, 0.9, 0.9, [0.62, 0.10, 0.06]); const leg = mesh(p4, k4, null, plain); leg.matrixAutoUpdate = true; leg.position.set(WX, WY, WZ); scene.add(leg); } w.position.set(WX, WY, WZ); w.turn = (t) => { w.rotation.x = t * 0.06; w.cabs.forEach((c, i) => { const a = (i / 14) * 6.2832; c.position.set(0, Math.cos(a) * 27, Math.sin(a) * 27); c.rotation.x = -t * 0.06; }); }; w.children[0].matrixAutoUpdate = w.children[1].matrixAutoUpdate = true; scene.add(w);
  return { wheel: w, box, mesh };
}
