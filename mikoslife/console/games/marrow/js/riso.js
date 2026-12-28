// MARROW SPRING: the printing press. The world is drawn as two ink plates (red channel = bright drum, green = dark drum),
// then printed on paper: a dot screen for each drum at its own angle, a little out of register, with grain and worn spots.
import * as THREE from 'three';

const COMMON = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

// ---- shared by every printed thing
export const U = {
  uL: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uFocus: { value: new THREE.Vector4(0, 0, 0.3, 1) }, uWind: { value: 0 },
};
const SHADE = `
uniform vec3 uL; uniform sampler2D uSh; uniform mat4 uShM; varying vec3 vW; varying vec3 vN;
float lit(){ vec3 n = normalize(gl_FrontFacing ? vN : -vN); float l = smoothstep(.02, .5, dot(n, uL)); if (l <= 0.) return 0.;
  vec4 q = uShM * vec4(vW + n * .06, 1.); vec3 p = q.xyz / q.w * .5 + .5; if (p.x < .01 || p.x > .99 || p.y < .01 || p.y > .99) return l;
  float s = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1) - .5, float(i >> 1) - .5) * .0016; s += step(p.z - .0016, texture2D(uSh, p.xy + o).r); } return l * s * .25; }`;
const WORLD_V = `
attribute vec4 ink; attribute vec2 kind; uniform float uT, uWind; varying vec4 vInk; varying float vKind; varying vec3 vW; varying vec3 vN;
void main(){ vInk = ink; vKind = kind.x; vec3 p = position; if (kind.y > 0.) { float a = uT * 1.3 + p.x * .35 + p.y * .12; p.x += sin(a) * kind.y * (1. + uWind); p.z += cos(a * .8) * kind.y * .6; }
  if (kind.x > 2.5) p += normal * sin(uT * 7. + p.x * 2.4 + p.z * 2.4) * .14; vW = (modelMatrix * vec4(p, 1.)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`;
export const worldMat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uAdd: { value: new THREE.Vector4(0, 0, 0, 0) } }, vertexShader: WORLD_V, fragmentShader: `
varying vec4 vInk; varying float vKind; uniform vec4 uFocus, uAdd; ${SHADE}
void main(){ if (vKind > 1.5 && vKind < 2.5) { vec2 q = gl_FragCoord.xy / uFocus.w, d = q - uFocus.xy; float r = smoothstep(uFocus.z * .55, uFocus.z, length(d)); vec2 g = fract(gl_FragCoord.xy / 9.) - .5; if (length(g) > r * .78) discard; }
  float s = lit(); vec2 k = mix(vInk.yw, vInk.xz, s); k = mix(k, uAdd.xy, uAdd.z); gl_FragColor = vec4(k, vKind > 1.5 && vKind < 2.5 ? 1. : 0., 1.); }` });

// instanced things: iInk = bright, dark when lit, bright, dark in shade. iLen stretches a bone between its two knobs
const INST_V = `
attribute vec4 iInk; attribute float iLen; uniform float uFat; varying vec4 vInk; varying vec3 vW; varying vec3 vN;
void main(){ vInk = iInk; vec3 p = position; p.y += sign(p.y) * iLen * .5; p += normal * uFat; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
export function instMat(mode, fat = 0) { // print: adds the dark ink over what is there. knock: takes it away. flat: covers.
  const o = { uniforms: { ...U, uFat: { value: fat }, uK: { value: new THREE.Vector2(0, 0) } }, vertexShader: INST_V, side: fat ? THREE.BackSide : THREE.DoubleSide };
  if (mode === 'flat') return new THREE.ShaderMaterial({ ...o, fragmentShader: `varying vec4 vInk; ${SHADE} void main(){ gl_FragColor = vec4(mix(vInk.zw, vInk.xy, lit()), 0., 1.); }` });
  return new THREE.ShaderMaterial({ ...o, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendEquation: mode === 'print' ? THREE.MaxEquation : THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, fragmentShader: `uniform vec2 uK; void main(){ gl_FragColor = vec4(uK, ${mode === 'print' ? '0., 0.' : '1., 1.'}); }` });
}
const DEPTH_F = 'void main(){ gl_FragColor = vec4(1.); }';
const depthWorld = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: WORLD_V, fragmentShader: DEPTH_F });
const depthInst = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uFat: { value: 0 } }, vertexShader: INST_V, fragmentShader: DEPTH_F });

const QUAD_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export const PAPER = [0.957, 0.933, 0.878];
const lin = (c) => new THREE.Vector3(...c);
export const hexv = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

export class Press {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true })); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = true; this.cam = new THREE.PerspectiveCamera(20, 1, 8, 420); this.casters = []; this.quality = 1;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.sh = new THREE.WebGLRenderTarget(1536, 1536, { depthTexture: new THREE.DepthTexture(1536, 1536), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); U.uSh.value = this.sh.depthTexture;
    this.sun = new THREE.OrthographicCamera(-19, 19, 19, -19, 1, 90);
    // the sky: dots, a paper sun, stars. lo and hi are the two sheets that meet at the cut
    this.sky = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: U.uT, uAsp: { value: 1 }, uSun: { value: new THREE.Vector3(0.3, 0.2, 0.3) }, uLo: { value: new THREE.Vector4() }, uHi: { value: new THREE.Vector4() }, uCut: { value: new THREE.Vector3(0, 1, 9) }, uStar: { value: new THREE.Vector2(0, 0) }, uPan: { value: new THREE.Vector2() }, uRays: { value: 0 } }, vertexShader: QUAD_V, fragmentShader: `
      varying vec2 vUv; uniform float uAsp, uT, uRays; uniform vec3 uSun, uCut; uniform vec4 uLo, uHi; uniform vec2 uStar, uPan; ${COMMON}
      void main(){ vec2 p = (vUv * 2. - 1.) * vec2(uAsp, 1.); float up = step(0., dot(vUv * 2. - 1., uCut.xy) - uCut.z); vec4 k = mix(uLo, uHi, up); vec2 t = mix(k.zw, k.xy, smoothstep(0., 1., vUv.y)); // xy = tones at the top, zw = at the foot
        vec2 q = p - uSun.xy; float d = length(q); if (uRays > 0.) { float a = atan(q.y, q.x); t.x *= 1. - uRays * step(.0, sin(a * 18. + uT * .05)) * smoothstep(uSun.z * 3.6, uSun.z, d); } t = mix(vec2(0.), t, step(uSun.z, d));
        float st = mix(uStar.x, uStar.y, up); if (st > 0.) { vec2 g = p * 9. + uPan * 3., c = floor(g); float h = hash(c); vec2 o = vec2(hash(c + 7.), hash(c + 3.)) * .7 + .15; float r = .03 + .07 * hash(c + 9.); if (h < st && length(fract(g) - o) < r) t = vec2(0.); }
        gl_FragColor = vec4(t, 0., 1.); }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sky); q.frustumCulled = false; q.renderOrder = -10; this.scene.add(q);
    this.ui = document.createElement('canvas'); this.uiTex = new THREE.CanvasTexture(this.ui); this.uiTex.premultiplyAlpha = false; this.uiTex.generateMipmaps = false; this.uiTex.minFilter = THREE.LinearFilter; this.uiTex.colorSpace = THREE.NoColorSpace;
    this.post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tS: { value: this.rt.texture }, tU: { value: this.uiTex }, uRes: { value: new THREE.Vector2() }, uPitch: { value: 7 }, uMis: { value: new THREE.Vector2(3, -2) }, uPan: { value: new THREE.Vector2() }, uSeed: { value: 0 }, uCut: this.sky.uniforms.uCut, uPaper: { value: lin(PAPER) }, uAlo: { value: new THREE.Vector3() }, uBlo: { value: new THREE.Vector3() }, uAhi: { value: new THREE.Vector3() }, uBhi: { value: new THREE.Vector3() }, uFade: { value: 0 } }, vertexShader: QUAD_V, fragmentShader: `
      varying vec2 vUv; uniform sampler2D tS, tU; uniform vec2 uRes, uMis, uPan; uniform vec3 uPaper, uAlo, uBlo, uAhi, uBhi, uCut; uniform float uPitch, uSeed, uFade; ${COMMON}
      float dots(vec2 p, float a, float tone){ float c = cos(a), s = sin(a); p = mat2(c, -s, s, c) * p * 6.2831853 / uPitch; float k = .5 + .25 * (cos(p.x) + cos(p.y)), e = 1.5 / uPitch; return tone > .975 ? 1. : tone < .02 ? 0. : smoothstep(k - e, k + e, tone * (1. + 2. * e) - e); }
      void main(){ vec2 px = vUv * uRes; float u = uPitch / 7.;
        vec2 w = vec2(vnoise(px * .035 / u + uSeed), vnoise(px * .035 / u + 40. + uSeed)) - .5; w += (vec2(vnoise(px * .16 / u + 9.), vnoise(px * .16 / u + 70.)) - .5) * .5; w *= 2.1 * u;
        vec2 ua = vUv + (uMis + w) / uRes, ub = vUv - w.yx / uRes; vec4 a = texture2D(tS, ua), b = texture2D(tS, ub), A = texture2D(tU, vUv + (uMis * .4 + w * .5) / uRes), B = texture2D(tU, vUv - w.yx * .5 / uRes);
        float ta = mix(a.r, A.r, step(.5, A.a)), tb = mix(b.g, B.g, step(.5, B.a)); vec2 pan = uPan * uRes.y;
        if (A.a > .5) ta = step(.5, ta); if (B.a > .5) tb = step(.5, tb);
        float ca = dots(px + pan, .26, ta), cb = dots(px + pan, 1.31, tb);
        // worn ink: soft cloudiness, and specks where the paper never took it
        float m = vnoise(px * .012 / u) * .6 + vnoise(px * .05 / u) * .4, g1 = hash(floor(px / u * .9) + 1.), g2 = hash(floor(px / u * .9) + 31.); float worn = smoothstep(.35, .9, vnoise(px * .022 / u + 11.));
        ca *= 1. - .1 * m - .8 * step(.9925 - .012 * worn, g1); cb *= 1. - .08 * m - .75 * step(.991 - .016 * worn, g2);
        float side = dot(vUv * 2. - 1., uCut.xy) - uCut.z + (vnoise(px * .03 / u + 5.) - .5) * .012; float up = step(0., side);
        float gap = step(abs(side), .006) * (1. - step(.5, max(A.a, B.a))); // the border between two inks never cuts through words
        ca *= 1. - gap; cb *= 1. - gap;
        vec3 ia = mix(uAlo, uAhi, up), ib = mix(uBlo, uBhi, up), c = uPaper * (1. - .035 * (hash(px) - .5) - .03 * (vnoise(px * .4 / u) - .5));
        c *= mix(vec3(1.), ia, ca); c *= mix(vec3(1.), ib, cb); c = mix(c, uPaper, uFade * step(hash(floor(px / uPitch / 1.5)), uFade * 1.05)); gl_FragColor = vec4(c, 1.); }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera(); this._d = new THREE.Vector3(); this.resize();
  }
  resize(w = innerWidth, h = innerHeight) {
    let d = Math.min(2, devicePixelRatio || 1); d = Math.min(d, Math.sqrt(2.9e6 / (w * h))); this.r.setPixelRatio(1); this.r.setSize(Math.round(w * d), Math.round(h * d), false); this.W = Math.round(w * d); this.H = Math.round(h * d); this.d = d; this.w = w; this.h = h;
    const k = Math.min(1, Math.sqrt(1.9e6 * this.quality / (this.W * this.H))); this.rt.setSize(Math.round(this.W * k), Math.round(this.H * k)); this.k = k; this.post.uniforms.uRes.value.set(this.W, this.H); this.post.uniforms.uPitch.value = Math.max(5.2, this.H / 118);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.sky.uniforms.uAsp.value = w / h; this.ui.width = this.W; this.ui.height = this.H; this.uiTex.dispose(); this.uiTex.needsUpdate = true; this.uiDirty = true;
  }
  draw(focus, right, out) { // focus: where you are. right and out: the frame of the path there, the light turns with it
    const r = this.r, L = U.uL.value; L.set(0, 0.86, 0).addScaledVector(right, -0.42).addScaledVector(out, 0.62).normalize(); const s = this.sun; s.position.copy(focus).addScaledVector(L, 42); s.up.set(0, 1, 0); s.lookAt(focus); s.updateMatrixWorld(); s.updateProjectionMatrix(); U.uShM.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
    r.info.reset(); const ch = this.scene.children; for (let i = 0; i < ch.length; i++) { const c = ch[i]; c.userData.v = c.visible; if (!c.userData.cast) c.visible = false; else { c.userData.m = c.material; c.material = c.isInstancedMesh ? depthInst : depthWorld; } }
    r.setRenderTarget(this.sh); r.clear(); r.render(this.scene, s); for (let i = 0; i < ch.length; i++) { const c = ch[i]; c.visible = c.userData.v; if (c.userData.cast) c.material = c.userData.m; }
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(null); if (this.uiDirty) { this.uiTex.needsUpdate = true; this.uiDirty = false; } r.render(this.qs, this.qc);
  }
}
