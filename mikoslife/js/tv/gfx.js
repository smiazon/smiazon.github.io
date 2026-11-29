// ============================================================================
//  Fanal's render pipeline for its 3D games: stage({ look, ... }) gives a game a scene, a camera, materials (S.mat) and S.draw(K),
//  which renders into the console's picture. A game picks its look:
//   - 'modern' (the default): smooth lit 3D. Lit materials are MeshStandard (vertex colours, maps mipmapped), unlit ones glow; a sky
//     gradient, soft distance fog, a sun with shadows that follow the camera (snapped to the shadow map's texels, so they never crawl),
//     MSAA, a bloom on everything bright, ACES tone mapping and a faint vignette. Rendered at the console canvas's own resolution:
//     768×432 on the TV in the room, the window's device pixels in HD (X), capped at 2560×1440, with a bigger shadow map in HD.
//   - 'retro': the PS1 look (ps1.js): a low picture (o.w × o.h, 320×180), Gouraud, per-vertex fog, 15-bit colour with an ordered
//     dither, drawn nearest. Its wobble and warp only with { wobble: true }.
//   - 'flat2d': no 3D at all; the game draws with K's canvas helpers (they scale with the console, so they stay crisp in HD).
//  One WebGL renderer at a time, made on a game's first draw and dropped (context and all) by S.free() when the game exits.
//  Options: fog, fogN, fogF, sky, fov, far, amb (0..1 ambient share), light ([x, y, z] towards the sun), sun (colour), shadows
//  (false: none), shadow ({ size, dist, map }: half-width of the shadow box, how far ahead of the camera it sits, the map's size on the TV (×2 in HD)), bloom, exposure, w, h.
//  S.mat(o): vc (vertex colours), color, map, lit (0: unlit, it glows), transparent, opacity, add (additive), side, cut, noFog,
//  rough, metal; on any look. Its .uniforms.uColor / uOpacity work on either look, so a game can tint or fade it the same way.
// ============================================================================
import * as THREE from 'three';
import { psEnv, psMat, psPost, psFree, LP, PSLOOK } from './ps1.js';

export const LOOKS = ['modern', 'retro', 'flat2d'];
const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BRIGHT = `uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv;
void main(){ vec3 s = (texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px).rgb) * 0.25;
  float l = max(max(s.r, s.g), s.b); gl_FragColor = vec4(s * smoothstep(th, th + 0.7, l), 1.0); }`;
const BLUR = `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + dir * 1.385).rgb + texture2D(t, vUv - dir * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + dir * 3.231).rgb + texture2D(t, vUv - dir * 3.231).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }`;
const COMP = `uniform sampler2D tS, tB; uniform float uBloom, uExp, uVig, uT; varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){ vec3 c = (texture2D(tS, vUv).rgb + texture2D(tB, vUv).rgb * uBloom) * uExp; vec2 q = vUv - 0.5; c *= 1.0 - uVig * dot(q, q) * 1.7;
  c = srgb(aces(c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uT) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0); }`;

// ---------------------------------------------------------------- the one renderer
let GR = null;
function renderer(look, w, h) { if (GR && GR.look !== look) GR.dispose(); if (!GR) GR = look === 'retro' ? retroR() : modernR(); GR.size(w, h); return GR; }
function baseR(look) { const canvas = document.createElement('canvas'); canvas.width = 16; canvas.height = 9;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: look === 'retro' ? 'low-power' : 'high-performance', stencil: false }); r.setPixelRatio(1); return { look, canvas, r, w: 0, h: 0 }; }
function retroR() { const R = baseR('retro'); let rt = null, post = null;
  R.size = (w, h) => { if (w === R.w && h === R.h) return; R.w = w; R.h = h; R.r.setSize(w, h, false); if (rt) { rt.dispose(); post.dispose(); }
    rt = new THREE.WebGLRenderTarget(w, h, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true }); post = psPost(rt.texture, true); };
  R.render = (scene, cam, o) => { const r = R.r; r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); post.mat.uniforms.uDither.value = o.dither ? 1 : 0; r.render(post.scene, post.cam); };
  R.dispose = () => { if (rt) { rt.dispose(); post.dispose(); } R.r.dispose(); try { R.r.forceContextLoss(); } catch (e) { /* gone already */ } GR = null; };
  return R; }
function modernR() { const R = baseR('modern'), r = R.r; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
  const sm = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VQ, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  const bright = sm(BRIGHT, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.9 } }), blur = sm(BLUR, { t: { value: null }, dir: { value: new THREE.Vector2() } });
  const comp = sm(COMP, { tS: { value: null }, tB: { value: null }, uBloom: { value: 0.6 }, uExp: { value: 1 }, uVig: { value: 0.35 }, uT: { value: 0 } });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp); quad.frustumCulled = false; qs.add(quad);
  let rtS = null, rtA = null, rtB = null; const pass = (m, dst) => { quad.material = m; r.setRenderTarget(dst); r.render(qs, qc); };
  R.size = (w, h) => { if (w === R.w && h === R.h) return; R.w = w; R.h = h; r.setSize(w, h, false); for (const t of [rtS, rtA, rtB]) if (t) t.dispose();
    rtS = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
    const bw = Math.max(8, w >> 2), bh = Math.max(8, h >> 2); rtA = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false }); rtB = rtA.clone(); };
  R.render = (scene, cam, o) => { r.setRenderTarget(rtS); r.render(scene, cam);
    const bl = o.bloom ?? 0.6; if (bl > 0) { bright.uniforms.t.value = rtS.texture; bright.uniforms.px.value.set(1 / R.w, 1 / R.h); bright.uniforms.th.value = o.th ?? 0.9; pass(bright, rtA);
      for (let i = 0; i < 2; i++) { blur.uniforms.t.value = rtA.texture; blur.uniforms.dir.value.set((1 + i * 1.5) / rtA.width, 0); pass(blur, rtB); blur.uniforms.t.value = rtB.texture; blur.uniforms.dir.value.set(0, (1 + i * 1.5) / rtA.height); pass(blur, rtA); } }
    const u = comp.uniforms; u.tS.value = rtS.texture; u.tB.value = rtA.texture; u.uBloom.value = bl; u.uExp.value = o.exposure ?? 1; u.uVig.value = o.vignette ?? 0.35; u.uT.value = (u.uT.value + 0.37) % 100; pass(comp, null); };
  R.dispose = () => { for (const t of [rtS, rtA, rtB]) if (t) t.dispose(); bright.dispose(); blur.dispose(); comp.dispose(); quad.geometry.dispose(); r.dispose(); try { r.forceContextLoss(); } catch (e) { /* gone already */ } GR = null; };
  return R; }
export const gfxDrop = () => { if (GR) GR.dispose(); };

// ---------------------------------------------------------------- colours: the game runs with three's colour management off (core.js), so a hex is taken as it is;
// the modern look lights in linear space, so its colours (materials, lights, fog, vertex colours) are linearised here, whatever the setting
export function lin(c) { const k = new THREE.Color(c); if (!THREE.ColorManagement.enabled) k.convertSRGBToLinear(); return k; }
const s2l = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
function linGeo(g) { if (THREE.ColorManagement.enabled || !g || g.userData.lin || !g.attributes.color) return; g.userData.lin = true; const a = g.attributes.color.array; for (let i = 0; i < a.length; i++) a[i] = s2l(a[i]); g.attributes.color.needsUpdate = true; }

// ---------------------------------------------------------------- materials
// a game's maps, made for the retro look (nearest), turned up for the modern one: mipmapped, anisotropic
function smoothTex(t) { if (!t || t.userData.gfxSmooth) return t; t.userData.gfxSmooth = true; if (t.minFilter === THREE.NearestFilter && !t.userData.nearest) { t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; }
  t.anisotropy = Math.max(t.anisotropy || 1, 8); t.needsUpdate = true; return t; }
// the retro materials' uniforms, on a built-in material: uColor is its colour, uOpacity its opacity
function shim(m) { const C = { set: v => m.color.copy(lin(v)), setHex: v => m.color.copy(lin(v)), setRGB: (r, g, b) => m.color.copy(lin(new THREE.Color().setRGB(r, g, b))), copy: v => m.color.copy(v) };
  m.uniforms = { uColor: { value: C }, uOpacity: { get value() { return m.opacity; }, set value(v) { m.opacity = v; } }, uMap: { value: m.map } }; return m; }
function modernMat(o) { const side = o.side ?? THREE.FrontSide, transparent = !!o.transparent || !!o.add, map = o.map ? smoothTex(o.map) : null;
  const base = { color: lin(o.color ?? 0xffffff), map, vertexColors: !!o.vc, side, transparent, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? !transparent, alphaTest: o.cut ?? (map && !transparent ? 0.5 : 0) };
  if (o.add) return shim(new THREE.MeshBasicMaterial({ ...base, blending: THREE.AdditiveBlending, fog: false, alphaTest: 0 }));
  if (o.lit === 0) return shim(new THREE.MeshBasicMaterial({ ...base, fog: !o.noFog }));
  return shim(new THREE.MeshStandardMaterial({ ...base, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, fog: !o.noFog, flatShading: !!o.flat })); }

// ---------------------------------------------------------------- the stage
const _v = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
function skyTex(top, mid, low) { const o = document.createElement('canvas'); o.width = 2; o.height = 256; const g = o.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, low); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; return t; }
const hex = c => '#' + new THREE.Color(c).getHexString();
export function stage(o = {}) { const look = LOOKS.includes(o.look) ? o.look : 'modern'; PSLOOK.look = look;
  if (look === 'flat2d') return { look, THREE, draw() {}, free() {} };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(o.fov || 60, 16 / 9, 0.1, o.far || 200); scene.add(cam);
  const fog = new THREE.Color(o.fog ?? 0x0a0d1c), sky = new THREE.Color(o.sky ?? o.fog ?? 0x0a0d1c);/* (as given: the sky's a texture, the fog is linearised below) */
  if (look === 'retro') { const w = o.w || 320, h = o.h || 180, env = psEnv(w, h, o); scene.background = sky; PSLOOK.look = 'retro';
    return { look, env, scene, cam, THREE, LP, mat: x => psMat(env, x),
      draw(K) { const R = renderer('retro', w, h); R.render(scene, cam, { dither: !!K.cfg.dither }); K.c.imageSmoothingEnabled = false; K.c.drawImage(R.canvas, 0, 0, K.LW, K.LH); },
      free() { psFree(scene); gfxDrop(); } }; }
  // modern: a sky gradient (darker overhead, the fog's colour at the horizon), fog, a sky-and-ground light and a sun
  const top = sky.clone().multiplyScalar(0.45); scene.background = skyTex(hex(top), hex(sky), hex(fog)); scene.fog = new THREE.Fog(lin(fog), o.fogN ?? 30, o.fogF ?? 90);
  const amb = o.amb ?? 0.45, ld = _v.set(...(o.light || [0.4, 0.8, 0.45])).normalize().clone(), skyL = new THREE.Color(1, 1, 1).lerp(fog.clone().multiplyScalar(2.2), 0.3);
  const hemi = new THREE.HemisphereLight(lin(skyL), lin(skyL.clone().multiplyScalar(0.42)), amb * Math.PI * 1.15), sun = new THREE.DirectionalLight(lin(o.sun ?? 0xfff0dc), (1 - amb) * Math.PI * 1.3);
  scene.add(hemi, sun, sun.target); const sh = Object.assign({ size: 16, dist: 9 }, o.shadow), useSh = o.shadows !== false; sun.castShadow = useSh;
  if (useSh) { const c = sun.shadow.camera; c.left = c.bottom = -sh.size; c.right = c.top = sh.size; c.near = 0.5; c.far = 160; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; c.updateProjectionMatrix(); }
  // the sun's own frame, for snapping the shadow box to its texels
  _u.set(0, 1, 0); if (Math.abs(ld.y) > 0.98) _u.set(0, 0, 1); const sR = new THREE.Vector3().crossVectors(_u, ld).normalize(), sU = new THREE.Vector3().crossVectors(ld, sR).normalize();
  let frame = 0, mapN = 0;
  const S = { look, scene, cam, THREE, LP, hemi, sun, fog: scene.fog, light: ld, opts: o, hd: false,
    mat: x => modernMat(x),
    // the retro env's uniforms that games touch, on the modern scene (fog distances and colour)
    env: { uFogN: { get value() { return scene.fog.near; }, set value(v) { scene.fog.near = v; } }, uFogF: { get value() { return scene.fog.far; }, set value(v) { scene.fog.far = v; } },
      uFogC: { value: { set: v => scene.fog.color.copy(lin(v)), copy: v => scene.fog.color.copy(v) } } },
    // a new sky (top, horizon) and fog colour, e.g. for a change of time
    setLight(d) { ld.set(...d).normalize(); _u.set(0, 1, 0); if (Math.abs(ld.y) > 0.98) _u.set(0, 0, 1); sR.crossVectors(_u, ld).normalize(); sU.crossVectors(ld, sR).normalize(); },/* the sun moved */
    setSky(t, m, f) { if (scene.background && scene.background.dispose) scene.background.dispose(); scene.background = skyTex(hex(t), hex(m), hex(f)); scene.fog.color.copy(lin(f)); },
    lin,/* a colour for a light or a material, linear */
    draw(K) { const cv = K.c.canvas, hd = !!K.hd, cap = hd ? 2560 * 1440 : 1280 * 720, k = Math.min(1, Math.sqrt(cap / (cv.width * cv.height))), w = Math.max(64, Math.round(cv.width * k)), h = Math.max(36, Math.round(cv.height * k));
      const R = renderer('modern', w, h); this.hd = hd;
      if (useSh) { const n = (sh.map || 1024) * (hd ? 2 : 1); if (n !== mapN) { mapN = n; sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
        if ((frame++ % 30) === 0) scene.traverse(m => { if (m.geometry) linGeo(m.geometry); if (m.isMesh && m.material && m.material.isMeshStandardMaterial && !m.material.transparent && !m.userData.noShadow) { m.castShadow = true; m.receiveShadow = !m.userData.noReceive; } });
        cam.getWorldDirection(_f); const f = _f.multiplyScalar(sh.dist).add(cam.position), tx = (sh.size * 2) / n;/* the box ahead of the camera, its centre on whole texels of the sun's frame */
        const a = Math.round(f.dot(sR) / tx) * tx, b = Math.round(f.dot(sU) / tx) * tx, d = f.dot(ld); f.copy(sR).multiplyScalar(a).addScaledVector(sU, b).addScaledVector(ld, d);
        sun.target.position.copy(f); sun.position.copy(f).addScaledVector(ld, 60); sun.target.updateMatrixWorld(); }
      else { if ((frame++ % 30) === 0) scene.traverse(m => { if (m.geometry) linGeo(m.geometry); }); sun.target.position.copy(cam.position); sun.position.copy(cam.position).addScaledVector(ld, 60); }
      R.render(scene, cam, o); K.c.imageSmoothingEnabled = true; K.c.imageSmoothingQuality = 'high'; K.c.drawImage(R.canvas, 0, 0, K.LW, K.LH); K.c.imageSmoothingEnabled = false; },
    free() { if (scene.background && scene.background.dispose) scene.background.dispose(); if (sun.shadow.map) sun.shadow.map.dispose(); psFree(scene); gfxDrop(); } };
  return S; }
export { THREE, LP };
