// Builds a yard: painted sky, skyline, ground, solids, lamps and everything that sways.
import * as THREE from 'three';
import { press, plates, INK } from './comic.js';
import { LAYOUTS, ARENA, WALL_H, useArena } from './layouts.js';
import { MAPS } from './data.js';
import { KIND, Builder, paintMaterial, floorMaterial, brush } from './surf.js';
import { LOOKS, SKIES, FLOORS, DRESS, paintBands } from './places.js';
import './towns.js';
import { makeRamp, makeRail, floorAt } from './solid.js';
import { parkLayout } from './parks.js';
import { paintSky, painting, graffitiTexture, canvas, rand } from './art.js';

const V3 = THREE.Vector3, C = (c) => new THREE.Color(c), TAU = Math.PI * 2;
const M4 = () => new THREE.Matrix4();
const place = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => M4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));

export const LOOK = {
  starry: {
    pal: ['#5a6da6', '#8a9fd2', '#d9a94e', '#46548c', '#b0814f', '#ffcf72'],
    pal2: ['#46588f', '#a9bbe4', '#efcb84', '#66769f', '#8f6238', '#d98c2c'],
    wall: ['#4c5a88', '#3b4872'], ground: '#1a2340', fog: '#5f78ae', fogNear: 46, fogFar: 250,
    sun: '#d6e0ff', sunI: 2.3, sunDir: [0.55, 0.8, 0.62], sky: '#a3b8ea', earth: '#3f4664', hemi: 0.95, env: 0.75, exposure: 1.12, tint: [0.96, 0.99, 1.07], bloom: 0.75, wet: 0.25, tile: 2,
  },
  crosswalk: {
    pal: ['#e9dcc8', '#c9667a', '#7d6a96', '#dc9a5c', '#b48660', '#ffc36a'],
    pal2: ['#dcb79f', '#a8566c', '#645580', '#efc48a', '#8c6244', '#cf7f2c'],
    wall: ['#86717c', '#6b5a6c'], ground: '#3a2440', fog: '#e59a88', fogNear: 48, fogFar: 260,
    sun: '#ffc490', sunI: 3.7, sunDir: [0.62, 0.46, 0.66], sky: '#d9b3c4', earth: '#6a5a62', hemi: 0.8, env: 0.7, exposure: 1.05, tint: [1.05, 0.99, 0.98], bloom: 0.6, wet: 1, tile: 2.67,
  },
  sunflower: {
    pal: ['#ecca62', '#d98246', '#4d8058', '#a3b56a', '#c09664', '#ffd35c'],
    pal2: ['#f5dea0', '#c2663a', '#3c6a52', '#c8ca86', '#9c7044', '#e09a28'],
    wall: ['#6b8ca0', '#557488'], ground: '#5a7a34', fog: '#b9dcec', fogNear: 60, fogFar: 300,
    sun: '#fff0c4', sunI: 3.7, sunDir: [0.5, 0.95, 0.62], sky: '#b8e0ff', earth: '#7d7a3e', hemi: 1.1, env: 0.75, exposure: 0.88, tint: [1.02, 1.01, 0.96], bloom: 0.4, wet: 0.1, tile: 2,
  },
};

function domeMaterial(tex, time) { // the sky is printed too: four flat plates, dots where one turns into the next
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { map: { value: tex }, uBrush: { value: brush() }, t: time, uAir: { value: new THREE.Color() }, ...INK },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D map, uBrush; uniform float t, uHat; uniform vec3 uInk, uMid, uKey, uPap, uAir;
      void main(){
        vec2 q = vUv * vec2(9., 2.2); vec3 b = texture2D(uBrush, q + vec2(t * .0016, 0.)).rgb;
        vec2 uv = vUv + (b.gb - .5) * vec2(.004, .012); uv.y = min(uv.y, .995);
        vec3 c = texture2D(map, uv).rgb; float l = dot(c, vec3(.3, .6, .1)) + (b.r - .5) * .05;
        vec2 g = vec2(gl_FragCoord.x + gl_FragCoord.y, gl_FragCoord.x - gl_FragCoord.y) / (7. * uHat) * 3.1416; float dots = (cos(g.x) * cos(g.y)) * .06; l += dots;
        vec3 dk = mix(uInk, uMid, .45); float w = fwidth(l) * .6 + .002;
        vec3 o = mix(dk, uMid, smoothstep(.2 - w, .2 + w, l)); o = mix(o, uAir, smoothstep(.47 - w, .47 + w, l)); o = mix(o, mix(uAir, uPap, .75), smoothstep(.74 - w, .74 + w, l)); o = mix(o, uPap * 1.08, smoothstep(.93 - w, .93 + w, l));
        gl_FragColor = vec4(o, 1.);
      }`,
  });
}

function floorCanvas(id, look, solids, ramps = []) {
  const N = 2048, c = canvas(N, N), x = c.getContext('2d'), r = rand(5), k = N / (ARENA * 2), P = (v) => (v + ARENA) * k;
  const text = (s, px, py, size, col, rot = 0) => { x.save(); x.translate(P(px), P(py)); x.rotate(rot); x.font = `900 italic ${size * k}px "SF Pro Display", -apple-system, "Helvetica Neue", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, 0, 0); x.restore(); };
  if (FLOORS[id]) FLOORS[id](x, { P, k, N, r, text });
  else if (id === 'starry') {
    x.fillStyle = '#5b6282'; x.fillRect(0, 0, N, N);
    // the wind carries on across the ground
    x.lineCap = 'round';
    for (const [cx, cy, n, col] of [[0, 0, 26, '#e7b34a'], [-15, 17, 13, '#7f9bee'], [17, -17, 13, '#7f9bee'], [19, 18, 9, '#e7b34a'], [-20, -17, 9, '#a9bcf5']]) {
      for (let arm = 0; arm < 3; arm++) { x.beginPath(); for (let t = 0.8; t < n; t += 0.1) { const rr = t * 0.62; x.lineTo(P(cx + Math.cos(t * 0.55 + arm * 2.1) * rr), P(cy + Math.sin(t * 0.55 + arm * 2.1) * rr)); } x.strokeStyle = col; x.globalAlpha = 0.34 - arm * 0.06; x.lineWidth = k * (0.32 - arm * 0.07); x.stroke(); }
    }
    x.globalAlpha = 1;
    text('KILLCAM', 0, 26.5, 3, 'rgba(255,255,255,.16)');
  } else if (id === 'crosswalk') {
    x.fillStyle = '#a0959a'; x.fillRect(0, 0, N, N);                 // pavement
    x.fillStyle = '#5c555f'; x.fillRect(P(-7), 0, 14 * k, N); x.fillRect(0, P(-7), N, 14 * k); // the two streets
    x.fillStyle = '#e8d9c4'; for (const s of [-7.2, 7]) { x.fillRect(P(s), 0, 0.2 * k, N); x.fillRect(0, P(s), N, 0.2 * k); }
    x.fillStyle = '#5c555f'; x.fillRect(P(-7.3), P(-7), 14.6 * k, 14 * k); x.fillRect(P(-7), P(-7.3), 14 * k, 14.6 * k);
    x.fillStyle = 'rgba(255,240,218,.95)';
    for (let i = -6; i <= 5; i += 1.7) { x.fillRect(P(i), P(-11.4), 0.95 * k, 3.6 * k); x.fillRect(P(i), P(7.8), 0.95 * k, 3.6 * k); x.fillRect(P(-11.4), P(i), 3.6 * k, 0.95 * k); x.fillRect(P(7.8), P(i), 3.6 * k, 0.95 * k); }
    x.fillStyle = 'rgba(255,196,96,.85)';
    for (let i = 13; i < 32; i += 3) { x.fillRect(P(-0.1), P(i), 0.2 * k, 1.6 * k); x.fillRect(P(-0.1), P(-i - 1.6), 0.2 * k, 1.6 * k); x.fillRect(P(i), P(-0.1), 1.6 * k, 0.2 * k); x.fillRect(P(-i - 1.6), P(-0.1), 1.6 * k, 0.2 * k); }
    text('SLOW', 3.5, 20, 2.1, 'rgba(255,240,218,.5)'); text('LOOK UP', -20, 0.6, 1.5, 'rgba(255,240,218,.5)', Math.PI / 2);
    for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(22,16,28,.35)'; x.lineWidth = k * 0.22; const a = r() * 20 - 10, b = r() * 50 - 25; x.beginPath(); x.arc(P(a + 14 * (r() > 0.5 ? 1 : -1)), P(b * 0.3), 14 * k * (0.8 + r() * 0.5), r() * 3, r() * 3 + 0.8); x.stroke(); }
  } else {
    x.fillStyle = '#8a8562'; x.fillRect(0, 0, N, N);
    // a flower head laid out across the bottom of the pit
    for (let i = 0; i < 21; i++) { const a = (i / 21) * TAU; x.save(); x.translate(P(0), P(0)); x.rotate(a); x.fillStyle = i % 2 ? '#c9a248' : '#d6b768'; x.beginPath(); x.ellipse(13.4 * k, 0, 6 * k, 1.75 * k, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(120,70,20,.4)'; x.lineWidth = 0.1 * k; x.beginPath(); x.moveTo(8.4 * k, 0); x.lineTo(18 * k, 0); x.stroke(); x.restore(); }
    x.fillStyle = '#7a4a26'; x.beginPath(); x.arc(P(0), P(0), 8.8 * k, 0, TAU); x.fill();
    for (let i = 0; i < 420; i++) { const d = Math.sqrt(i / 420) * 8.4, a = i * 2.39996; x.fillStyle = i % 3 ? '#a0693a' : '#4c2a14'; x.beginPath(); x.arc(P(Math.cos(a) * d), P(Math.sin(a) * d), 0.2 * k, 0, TAU); x.fill(); }
  }
  // stains and scuffs
  for (let i = 0; i < 420; i++) { const s = 0.2 + r() * r() * 2.6; x.fillStyle = r() > 0.4 ? `rgba(10,8,24,${0.02 + r() * 0.05})` : `rgba(255,255,255,${0.015 + r() * 0.03})`; x.beginPath(); x.ellipse(r() * N, r() * N, s * k, s * k * (0.3 + r() * 0.7), r() * 3, 0, TAU); x.fill(); }
  // shade where things meet the ground
  x.save(); x.shadowColor = 'rgba(4,4,18,.8)'; x.fillStyle = '#05050f'; const off = N * 3; x.shadowOffsetX = off;
  for (const [bx, bz, w, d, h, y0 = 0] of solids) if (y0 < 0.1) { x.shadowBlur = k * Math.min(2, 0.5 + h * 0.35); x.fillRect(P(bx - w / 2) - off, P(bz - d / 2), w * k, d * k); }
  for (const [bx, bz, w, d, h, , , y0 = 0] of ramps) if (y0 < 0.1) { x.shadowBlur = k * Math.min(1.4, 0.4 + h * 0.3); x.fillRect(P(bx - w / 2) - off, P(bz - d / 2), w * k, d * k); }
  x.shadowBlur = k * 2.4; if (look.wallH !== 1.15) for (const [a, b, w, h] of [[-0.5, -0.5, ARENA * 2 + 1, 0.6], [-0.5, ARENA * 2 - 0.1, ARENA * 2 + 1, 0.6], [-0.5, -0.5, 0.6, ARENA * 2 + 1], [ARENA * 2 - 0.1, -0.5, 0.6, ARENA * 2 + 1]]) x.fillRect(a * k - off, b * k, w * k, h * k);
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// a sign that lights itself
function neon(text, col, w, h) {
  const c = canvas(512, Math.round(512 * h / w)), x = c.getContext('2d');
  let fs = c.height * 0.62; const f = () => { x.font = `800 italic ${fs}px "SF Pro Rounded", "SF Pro Display", -apple-system, sans-serif`; }; f();
  const tw = x.measureText(text).width; if (tw > 440) { fs *= 440 / tw; f(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.shadowColor = col; x.shadowBlur = 26; x.strokeStyle = col; x.lineWidth = fs * 0.12; x.strokeText(text, 256, c.height / 2);
  x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = fs * 0.045; x.strokeText(text, 256, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.FrontSide }); m.color.setScalar(1.7);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

export function buildWorld(id, { renderer, time, low = false, park = null }) {
  useArena(id); const big = ARENA / 32;
  const map = MAPS.find((m) => m.id === id), theme = id === 'lot' ? park.theme : id, L = id === 'lot' ? parkLayout(park) : LAYOUTS[id], K = LOOK[theme] || LOOKS[theme], plate = press(theme, K), old = !!LOOK[id], r = rand(17 + id.length);
  const WH = K.wallH || WALL_H;
  const group = new THREE.Group(), boxes = [], anim = [], glowMats = [];
  const paint = paintMaterial(time), wave = { value: 0.2 };
  const near = new Builder(), farB = new Builder(), lids = new Builder(); // lids: ceilings, which throw no shadow so rooms stay lit

  // ---- sky and light
  const skyTex = new THREE.CanvasTexture(paintSky(theme, SKIES[theme], paintBands)); skyTex.wrapS = THREE.RepeatWrapping; skyTex.anisotropy = 4; skyTex.colorSpace = THREE.NoColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 72, 30, 0, TAU, 0, Math.PI * 95 / 180), domeMaterial(skyTex, time));
  dome.material.uniforms.uAir.value.set(plate.air); dome.renderOrder = -10; group.add(dome);
  const under = new THREE.Mesh(new THREE.CircleGeometry(418, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(plate.mid), fog: true }));
  under.position.y = -(K.drop || 1.2); group.add(under);
  const fog = new THREE.Fog(C(plate.air), K.fogNear * 0.9, K.fogFar);

  const envScene = new THREE.Scene();
  const ed = new THREE.Mesh(dome.geometry, dome.material); envScene.add(ed);
  const eg = new THREE.Mesh(new THREE.CircleGeometry(300, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(K.earth).multiplyScalar(0.6) })); eg.position.y = -2; envScene.add(eg);
  const pm = new THREE.PMREMGenerator(renderer); const envRT = pm.fromScene(envScene, 0.02, 0.1, 500); pm.dispose();

  const hemi = new THREE.HemisphereLight(C(K.sky), C(K.earth), K.hemi); group.add(hemi);
  const sun = new THREE.DirectionalLight(K.sun, K.sunI);
  const sd = new V3(...K.sunDir).normalize();
  if (!old) { const f = Math.hypot(sd.x, sd.z), az = 0.88 - (K.turn || 0); sd.set(Math.cos(az) * f, sd.y, Math.sin(az) * f); } // the light comes from where the sun is painted
  sun.position.copy(sd).multiplyScalar(60 * Math.max(1, big)); sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -44 * big, right: 44 * big, top: 40 * Math.max(1, big), bottom: -40 * Math.max(1, big), near: 1, far: 130 * Math.max(1, big) });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2.4;
  group.add(sun);
  dome.rotation.y = K.turn || 0;

  // ---- ground
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2, ARENA * 2).rotateX(-Math.PI / 2), floorMaterial(floorCanvas(id, K, L.solids, L.ramps), { wet: K.wet, tile: K.tile }));
  if (L.slope) { const p = floor.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, L.slope.at(p.getZ(i))); floor.geometry.computeVertexNormals(); }
  floor.receiveShadow = true; group.add(floor);
  boxes.push({ min: new V3(-ARENA - 5, -5, -ARENA - 5), max: new V3(ARENA + 5, 0, ARENA + 5), kind: 'ground' });

  // ---- walls
  const w1 = C(K.wall[0]), w2 = C(K.wall[1]);
  const wall = (x, z, w, d, i) => {
    near.box(x, WH / 2, z, w, WH, d, w1, w2, KIND.wall, i * 1.7 + 0.3);
    near.box(x, WH + 0.12, z, w + 0.3, 0.24, d + 0.3, w2, w1, KIND.plaster, i + 0.5);
    boxes.push({ min: new V3(x - w / 2, 0, z - d / 2), max: new V3(x + w / 2, WH, z + d / 2), kind: 'wall' });
  };
  wall(0, -ARENA - 0.5, ARENA * 2 + 2, 1, 1); wall(0, ARENA + 0.5, ARENA * 2 + 2, 1, 2); wall(-ARENA - 0.5, 0, 1, ARENA * 2, 3); wall(ARENA + 0.5, 0, 1, ARENA * 2, 4);
  const A = ARENA;
  for (const [a, b, c, d] of [[-A - 6, -A - 6, -A, A + 6], [A, -A - 6, A + 6, A + 6], [-A - 6, -A - 6, A + 6, -A], [-A - 6, A, A + 6, A + 6]]) boxes.push({ min: new V3(a, 0, b), max: new V3(c, 60, d), kind: 'bound', bound: true });

  // ---- solids
  const pal = K.pal.map(C), pal2 = K.pal2.map(C);
  const cloths = [];
  L.solids.forEach(([x, z, w, d, h, y0 = 0, kind = 'plaster', ci = 0, hid = 0], i) => {
    const bend = hid === 3, how = bend ? 1 : hid; // 3: one of the small boxes behind a round wall
    if (kind === 'cloth') { cloths.push({ min: new V3(x - w / 2, y0, z - d / 2), max: new V3(x + w / 2, y0 + h, z + d / 2), kind, soft: true, w, d, h, x, y: y0, z, col: pal[ci] }); return; }
    if (how !== 1) (how === 2 ? lids : near).box(x, y0 + h / 2, z, w, h, d, pal[ci], pal2[ci], KIND[kind], i * 0.37 + 0.11);
    boxes.push({ min: new V3(x - w / 2, y0, z - d / 2), max: new V3(x + w / 2, y0 + h, z + d / 2), kind, pass: kind === 'board', bank: kind === 'brass', bend, solid: [x, z, w, d, h, y0] });
    if (kind === 'board' && how !== 1) { // posts behind the boards
      const flat = h < 0.5; if (!flat) for (const s of [-0.5, 0.5]) near.box(x + (w > d ? s * (w - 0.3) : 0), y0 + h / 2 - 0.05, z + (d > w ? s * (d - 0.3) : 0), w > d ? 0.12 : w + 0.14, h - 0.1, d > w ? 0.12 : d + 0.14, pal2[ci], pal[ci], KIND.board, i + s);
    }
    if (kind === 'brass' && y0 < 0.1) { near.box(x, 0.08, z, w > 1 ? w + 0.3 : 1, 0.16, d > 1 ? d + 0.3 : 1, C('#23232e'), C('#30303c'), KIND.metal, i); }
    if (old && y0 > 4 && kind === 'metal' && h < 1) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { // cables that hold the floating slabs up
      const g = new THREE.CylinderGeometry(0.022, 0.022, 26, 5); near.geo(g, place(x + sx * (w / 2 - 0.2), y0 + h + 13, z + sz * (d / 2 - 0.2)), [0.03, 13, 0.03], C('#15151f'), C('#15151f'), KIND.leaf, 1); g.dispose();
    }
  });

  // ---- ramps and rails
  const ramps = (L.ramps || []).map(makeRamp), rails = (L.rails || []).map(makeRail);
  ramps.forEach((q, i) => L.ramps[i][11] || near.ramp(q, pal[q.ci], pal2[q.ci], KIND[q.kind], i * 0.53 + 0.2, [pal[0], pal2[0], KIND[q.kind]]));
  for (const q of ramps) if (q.hid === 2) q.hid = 0; // 2: drawn by the dressing, but walked on like any other
  rails.forEach((q) => near.rail(q, (p) => floorAt(boxes, ramps, p.x, p.y - 0.02, p.z), C('#dfe5f0'), C('#8b93a6')));
  // ---- washing: it moves, it hides you, and that is all it does
  let clothM = null;
  if (cloths.length) {
    const pos = [], col = [], uv = [], ax = [], idx = []; let n = 0;
    for (const c of cloths) { const alongX = c.w > c.d, W = alongX ? c.w : c.d, NX = Math.max(6, Math.round(W * 3)), NY = 7; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX, v = j / NY, a = (u - 0.5) * W; pos.push(c.x + (alongX ? a : 0), c.y + c.h * (1 - v), c.z + (alongX ? 0 : a)); const k = Math.floor(u * Math.max(1, Math.round(W / 1.7))) % 2 ? 0.86 : 1; col.push(c.col.r * k, c.col.g * k, c.col.b * k); uv.push(u * W, v); ax.push(alongX ? 0 : 1, c.x * 0.7 + c.z); if (i < NX && j < NY) { const o = n + j * (NX + 1) + i; idx.push(o, o + NX + 1, o + 1, o + 1, o + NX + 1, o + NX + 2); } } n += (NX + 1) * (NY + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('cuv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ax', new THREE.Float32BufferAttribute(ax, 2)); g.setIndex(idx); g.computeVertexNormals();
    clothM = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95 });
    clothM.onBeforeCompile = (s) => { plates(s); s.uniforms.uTime = time; s.uniforms.uWave = wave; s.uniforms.uBrush = { value: brush() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec2 cuv, ax; uniform float uTime, uWave; varying vec2 vC; varying float vS;').replace('#include <begin_vertex>', 'vec3 transformed = position; vC = cuv; float k = cuv.y * cuv.y, w = sin(cuv.x * 2.3 + ax.y - uTime * 2.6) + .5 * sin(cuv.x * 5.1 - uTime * 4.1 + ax.y * 2.); vS = w; float q = w * (.07 + uWave * .34) * k + k * uWave * .3; if (ax.x < .5) transformed.z += q; else transformed.x += q; transformed.y += abs(q) * .3 * k;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform sampler2D uBrush; varying vec2 vC; varying float vS;').replace('#include <color_fragment>', '#include <color_fragment>\n float b = texture2D(uBrush, vC * vec2(.3, .12)).r; diffuseColor.rgb *= (.78 + b * .4) * (.9 + vS * .09 * vC.y); diffuseColor.rgb *= 1. - .18 * smoothstep(.05, 0., vC.y) - .14 * smoothstep(.95, .97, vC.y);'); };
    const m = new THREE.Mesh(g, clothM); m.castShadow = m.receiveShadow = true; group.add(m);
  }

  // ---- pictures and lettering
  const pic = (canvasEl, w, h, x, y, z, ry, lit = 0) => {
    const t = new THREE.CanvasTexture(canvasEl); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveMap: lit ? t : null, emissiveIntensity: lit }));
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; group.add(m); return m;
  };
  const framed = (w, h, x, y, z) => { // a hoarding taller than the wall, on two legs
    near.box(x, y, z - 0.22, w + 0.7, h + 0.7, 0.35, C('#2a2433'), C('#3b3248'), KIND.plaster, 3.3);
    for (const s of [-1, 1]) near.box(x + s * w * 0.36, (y - h / 2) / 2, z - 0.26, 0.4, y - h / 2, 0.3, C('#2a2433'), C('#3b3248'), KIND.metal, 3.1);
    pic(painting(id), w, h, x, y, z, 0, 0.12);
  };
  if (old) framed(19.6, 11, id === 'starry' ? 0 : id === 'crosswalk' ? 0 : -14, id === 'starry' ? 6.8 : 10.6, -ARENA + (id === 'starry' ? 0.45 : -0.6));
  const tag = (s, hue, w, x, y, z, ry, sd) => pic(graffitiTexture(s, hue, 1024, 512, sd), w, w / 2, x, y, z, ry);
  if (id === 'starry') { tag('KILLCAM', 40, 13, -A + 0.03, 3.6, 0, Math.PI / 2, 1); tag('HIT A FIVE', 330, 13, A - 0.03, 3.5, -4, -Math.PI / 2, 2); tag('SIDE A', 190, 11, 4, 3.5, A - 0.03, Math.PI, 3); tag('LOUDER', 20, 5, -9.98 - 2.03, 2, 13, -Math.PI / 2, 4); }
  if (id === 'crosswalk') { tag('LOOK UP', 45, 9, -11.97, 2.6, -24.4, Math.PI / 2, 5); tag('SIDE B', 200, 7, 12.96, 2.8, 21.5, -Math.PI / 2, 6); tag('LATE', 20, 8, A - 0.03, 3.6, 16.5, -Math.PI / 2, 8); tag('NO SCOPE', 170, 9, 18, 3.2, A - 0.03 - 0, Math.PI, 7); }
  if (id === 'sunflower') { tag('SIDE C', 200, 6, -21.97, 1.9, 6, Math.PI / 2, 9); tag('BLOOM', 320, 6.5, 21.97, 1.9, -9, -Math.PI / 2, 10); tag('FULL SUN', 30, 9, A - 0.03, 5.2, -6, -Math.PI / 2, 11); }

  // ---- lamps: a few real lights, the rest only look it
  const lampAt = (x, y, z, col, i, dist) => { if (low) return; const l = new THREE.PointLight(col, i, dist, 1.8); l.position.set(x, y, z); group.add(l); };
  const bulbGeo = new THREE.SphereGeometry(0.1, 8, 6), bulbs = [];
  const string = (a, b, sag, n) => {
    const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new V3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t)); }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#0c0d18' })));
    pts.slice(1, -1).forEach((p) => bulbs.push([p.x, p.y - 0.13, p.z]));
  };

  // ---- past the wall
  const farCol = (a, b) => [C(a), C(b)];
  const cone = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg, 6);
  if (id === 'starry') {
    for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + r() * 0.3, d = 150 + r() * 90, s = 50 + r() * 50; const g = new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2); farB.geo(g, place(Math.cos(a) * d, -3, Math.sin(a) * d, 0, r() * 3, 0, s, 12 + r() * 22, s), [1, 1, 1], ...farCol('#1c2c68', '#2b3f88'), KIND.leaf, i * 0.7); g.dispose(); }
    for (let i = 0; i < 64; i++) { const a = r() * TAU, d = 48 + r() * 78, w = 5 + r() * 6, h = 5 + r() * 9, dd = 5 + r() * 5, x = Math.cos(a) * d, z = Math.sin(a) * d, ry = r() * 3; farB.box(x, h / 2 - 1, z, w, h, dd, C('#3a4c96'), C('#2a3878').lerp(C('#ffffff'), 0.12), KIND.house, r() * 9, ry); const g = new THREE.ConeGeometry(Math.hypot(w, dd) * 0.52, 2 + r() * 3, 4, 1).rotateY(Math.PI / 4); farB.geo(g, place(x, h - 1 + 1.4, z, 0, ry, 0, w / Math.hypot(w, dd) * 1.35, 1, dd / Math.hypot(w, dd) * 1.35), [1, 1, 1], ...farCol('#1b2352', '#5a3f52'), KIND.leaf, r()); g.dispose(); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 40 + r() * 46, h = 9 + r() * 14; for (let k = 0; k < 4; k++) { const g = new THREE.ConeGeometry((1.7 - k * 0.32) * (h / 13), h * 0.5, 7, 3); farB.geo(g, place(Math.cos(a) * d + (r() - 0.5) * 0.5, h * (0.22 + k * 0.19), Math.sin(a) * d + (r() - 0.5) * 0.5, (r() - 0.5) * 0.12, r() * 6, (r() - 0.5) * 0.12), [1, 1, 1], ...farCol('#0f2438', '#1d4046'), KIND.leaf, r() * 5); g.dispose(); } }
    for (const [x0, z0, x1, z1] of [[-32, -20, 0, -1.8], [0, 1.8, 32, 20], [-32, 18, -1.8, 0], [1.8, 0, 32, -18], [-20, 32, -12, 8], [20, -32, 12, -8]]) string([x0, 9, z0], [x1, Math.hypot(x1, z1) < 3 ? 9.4 : 7.6, z1], 1.4, 14);
    for (const [x, z] of [[-32, -20], [32, 20], [-32, 18], [32, -18], [-20, 32], [20, -32]]) near.box(x * 0.995, 4.6, z * 0.995, 0.18, 9.2, 0.18, C('#1a1c2e'), C('#26283c'), KIND.metal, 2);
    near.box(0, 7.9, 0, 0.14, 3.2, 0.14, C('#1a1c2e'), C('#26283c'), KIND.metal, 2.2);
    lampAt(0, 9.6, 0, '#ffc46a', 60, 26); lampAt(-19, 7, 13, '#ffb75a', 40, 20); lampAt(19, 7, -13, '#ffb75a', 40, 20);
  }
  if (id === 'crosswalk') {
    for (let i = 0; i < 92; i++) { const a = r() * TAU, d = 52 + r() * r() * 150, w = 10 + r() * 12, h = 14 + r() * 30 + d * 0.16, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 9 || Math.abs(z) < 9) continue; const ry = Math.round(r() * 3) * (Math.PI / 2); farB.box(x, h / 2 - 1, z, w, h, 10 + r() * 10, C(['#a05a78', '#7d4a74', '#c4708a', '#e09a80'][i % 4]), C(['#7a3f66', '#5b3862', '#a4587c', '#c77c74'][i % 4]).lerp(C('#fff'), 0.1), KIND.tower, r() * 9, ry); if (r() > 0.55) farB.box(x, h + 0.6, z, w * 0.4, 3, 4, C('#5b3862'), C('#7a4a74'), KIND.leaf, r()); }
    // facades: lit windows and awnings on the near buildings
    const winMat = new THREE.MeshStandardMaterial({ color: '#241a30', roughness: 0.18, emissive: '#ffbe6a', emissiveIntensity: 1 }), dark = new THREE.MeshStandardMaterial({ color: '#2a2238', roughness: 0.12, metalness: 0.2 });
    const wins = [[], []], win = (x, y, z, ry, w = 1.1, h = 1.5) => { wins[r() > 0.5 ? 0 : 1].push(place(x, y, z, 0, ry, 0, w, h, 1)); near.box(x, y - h / 2 - 0.08, z, ry % Math.PI === 0 ? w + 0.3 : 0.24, 0.14, ry % Math.PI === 0 ? 0.24 : w + 0.3, C('#e8d6c4'), C('#cbb3a8'), KIND.plaster, r()); };
    for (let i = 0; i < 5; i++) { if (i !== 1) win(-26.4 + i * 3.3, 3.3, -11.98, 0); win(13.6 + i * 3, 5.1, -12.98, 0); if (i < 4) win(14.6 + i * 3.4, 4.3, 13.98, Math.PI); if (i < 4) win(-25.4 + i * 3.4, 2.7, 12.98, Math.PI, 1.1, 1.3); }
    for (let i = 0; i < 3; i++) { win(-11.98, 3.3, -13.4 - i * 2.6, Math.PI / 2, 1, 1.4); win(11.98, 4.9, -15 - i * 3, -Math.PI / 2, 1, 1.4); win(-12.98, 2.7, 20.4 + i * 2.4, Math.PI / 2, 1, 1.2); win(12.98, 4.3, 16 + i * 2.8, -Math.PI / 2, 1, 1.4); }
    wins.forEach((l, k) => { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), k ? dark : winMat, l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); group.add(im); });
    const sign = (t, c, w, h, x, y, z, ry) => { const s = neon(t, c, w, h); s.position.set(x, y, z); s.rotation.y = ry; group.add(s); };
    sign('OPEN LATE', '#ff5a8a', 5, 1.3, -20, 4.0, -11.6, 0); sign('RECORDS', '#5ad7ff', 5, 1.4, 20, 2.3, -12.9, 0); sign('NOODLES', '#ffb13a', 4.4, 1.2, 20, 4.9 - 2.9, 13.9, Math.PI); sign('ROOMS', '#ff5a8a', 1.6 * 2, 1, -12.9, 1.2, 22.5, Math.PI / 2);
    // bus and van trim
    const glass = new THREE.MeshStandardMaterial({ color: '#1d2233', roughness: 0.08, metalness: 0.4 });
    const pane = (x, y, z, w, h, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); };
    for (let i = 0; i < 5; i++) { pane(1.94, 2.1, -9.6 - i * 1.7, 1.4, 1, -Math.PI / 2); pane(4.86, 2.1, -9.6 - i * 1.7, 1.4, 1, Math.PI / 2); } pane(3.4, 2, -8.49, 2.4, 1.3, 0); pane(-13.49, 1.4, 3.2, 1.9, 0.9, Math.PI / 2); pane(-14.6, 1.5, 4.36, 1.2, 0.8, 0); pane(-14.6, 1.5, 2.04, 1.2, 0.8, Math.PI);
    const wheel = new THREE.CylinderGeometry(0.45, 0.45, 0.24, 16).rotateZ(Math.PI / 2);
    for (const [x, z] of [[1.95, -10.2], [4.85, -10.2], [1.95, -15.8], [4.85, -15.8]]) near.geo(wheel, place(x, 0.45, z), [1, 1, 1], ...farCol('#15131b', '#26232e'), KIND.leaf, 1);
    for (const [x, z] of [[-14.4, 2.05], [-14.4, 4.35], [-17.6, 2.05], [-17.6, 4.35], [14, -4.2], [17, -4.2], [14, -2.2], [17, -2.2]]) near.geo(wheel, place(x, 0.4, z, 0, Math.PI / 2), [1, 1, 1], ...farCol('#15131b', '#26232e'), KIND.leaf, 1);
    // street lamps and the lights over the island
    for (const [x, z, s] of [[-8, 26, 1], [8, 26, -1], [-8, -26.2, 1], [28, 8.2, 0], [-28.6, -8, 0]]) { near.box(x, 3, z, 0.16, 6, 0.16, C('#2a2236'), C('#3b3048'), KIND.metal, 2); near.box(x + s * 0.8, 6, z, 1.8, 0.12, 0.3, C('#2a2236'), C('#3b3048'), KIND.metal, 2); bulbs.push([x + s * 1.4, 5.86, z]); bulbs.push([x + s * 1.1, 5.86, z]); }
    const lights = []; string([-32, 9.4, 0], [32, 9.4, 0], 1.2, 1);
    near.box(0, 7, 0, 0.7, 2, 0.7, C('#26202e'), C('#1a1620'), KIND.metal, 1);
    for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: '#000' })); const a = f * Math.PI / 2; m.position.set(Math.sin(a) * 0.36, 7.6 - k * 0.6, Math.cos(a) * 0.36); m.rotation.y = a; group.add(m); lights.push({ m, k, f }); }
    const cols = [C('#ff3b3b').multiplyScalar(2.6), C('#ffb02e').multiplyScalar(2.6), C('#38ff8e').multiplyScalar(2.2)], off = C('#1a1418');
    anim.push((t) => { const p = t % 16; for (const l of lights) { const q = (p + (l.f % 2) * 8) % 16, on = q < 6.5 ? 2 : q < 8 ? 1 : 0; l.m.material.color.copy(l.k === on ? cols[l.k] : off); } });
    lampAt(-20, 3.6, -10.4, '#ff6a94', 26, 13); lampAt(20, 2.6, -11.4, '#62d5ff', 24, 13); lampAt(0, 5.4, 0, '#ffc27a', 34, 18);
  }
  if (id === 'sunflower') {
    for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU + r() * 0.3, d = 130 + r() * 110, s = 48 + r() * 60; const g = new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2); farB.geo(g, place(Math.cos(a) * d, -3, Math.sin(a) * d, 0, r() * 3, 0, s, 9 + r() * 20, s), [1, 1, 1], ...farCol(['#7fa63e', '#c9ae3c', '#4f8a44'][i % 3], ['#a9bf4c', '#e6c64e', '#6da252'][i % 3]), KIND.leaf, i * 0.7); g.dispose(); }
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 62 + r() * 60, w = 6 + r() * 6, h = 5 + r() * 5, x = Math.cos(a) * d, z = Math.sin(a) * d, ry = r() * 3; farB.box(x, h / 2 - 1, z, w, h, 6, C('#f2e4c8'), C('#d9b98e').lerp(C('#000'), 0.3), KIND.house, r() * 9, ry); const g = new THREE.ConeGeometry(6, 3.4, 4, 1).rotateY(Math.PI / 4); farB.geo(g, place(x, h + 0.6, z, 0, ry, 0, w / 7.4, 1, 0.86), [1, 1, 1], ...farCol('#c4562e', '#a03e28'), KIND.leaf, r()); g.dispose(); }
    // sunflowers taller than houses
    const petal = new THREE.SphereGeometry(1, 8, 6), disc = new THREE.CylinderGeometry(1, 1.1, 0.5, 20).rotateX(Math.PI / 2), pI = [], heads = [];
    const flower = (x, z, h, s, ry) => {
      const g = cone(0.1 * s, 0.17 * s, h, 7); near.geo(g, place(x, h / 2, z, 0.03, 0, 0.03), [1, 1, 1], ...farCol('#4c8a34', '#2f6a2c'), KIND.leaf, r()); g.dispose();
      for (let k = 0; k < 3; k++) { const a = r() * 6; near.geo(petal, place(x + Math.cos(a) * s * 0.8, h * (0.3 + k * 0.2), z + Math.sin(a) * s * 0.8, 0.5, -a, 0.3, s * 0.9, s * 0.05, s * 0.36), [1, 1, 1], ...farCol('#5d9c3c', '#3c7a30'), KIND.leaf, r()); }
      const hm = place(x, h, z, 0.28, ry, 0, s, s, s); near.geo(disc, hm, [1, 1, 1], ...farCol('#5a3014', '#33190a'), KIND.leaf, r());
      for (let ring = 0; ring < 2; ring++) for (let p = 0; p < 15; p++) { const a = (p / 15) * TAU + ring * 0.21, k = 1.72 - ring * 0.22; near.geo(petal, hm.clone().multiply(place(Math.cos(a) * k, Math.sin(a) * k, 0.02 + ring * 0.14, 0, 0, a, 0.72, 0.26, 0.06)), [1, 1, 1], ...farCol(ring ? '#ffd23e' : '#f0a321', ring ? '#ffe27a' : '#e58718'), KIND.leaf, r()); }
    };
    for (const [x, z, h, s] of [[-30.4, -30.4, 10.5, 1.9], [30.2, -30.2, 9.6, 1.7], [30.3, 30.2, 10.8, 1.8], [-30.3, 30.4, 9.2, 1.6], [14, -30.8, 8.6, 1.3], [-20, 30.8, 8.2, 1.2]]) flower(x, z, h, s, Math.atan2(-x, -z));
    for (let i = 0; i < 15; i++) { const a = r() * TAU, d = 38 + r() * 14; flower(Math.cos(a) * d * 1.05, Math.sin(a) * d * 1.05, 10 + r() * 5, 1.6 + r() * 1.1, Math.atan2(-Math.cos(a), -Math.sin(a)) + (r() - 0.5) * 0.8); }
    petal.dispose(); disc.dispose(); void pI; void heads;
    lampAt(0, 5.4, 6, '#ffd98a', 12, 14);
  }

  // ---- the newer places dress themselves
  const panes = {};
  if (DRESS[theme]) {
    const word = (s, w, x, y, z, ry, col, bg) => { const c = canvas(1024, Math.round(1024 / Math.max(3.2, s.length * 0.62))), q = c.getContext('2d'); if (bg) { q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height); } let fs = c.height * (bg ? 0.62 : 0.86); const f = () => { q.font = `700 ${fs}px "Avenir Next Condensed", "Arial Narrow", sans-serif`; }; f(); const tw = q.measureText(s).width, mw = 1024 * (bg ? 0.86 : 0.98); if (tw > mw) { fs *= mw / tw; f(); } q.fillStyle = col; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, 512, c.height * 0.53); return pic(c, w, w * c.height / 1024, x, y, z, ry, 0.12); };
    const o = { L, word, near, farB, place, r, pal, pal2, group, anim, panes, bulbs, string, lampAt, theme, wire: new THREE.LineBasicMaterial({ color: '#3a3038' }), tag: (s, hue, w, x, y, z, ry, sd2) => tag(s, hue, w, x, y, z, ry, sd2), sign: (t, c, w, h, x, y, z, ry) => { const s = neon(t, c, w, h); s.position.set(x, y, z); s.rotation.y = ry; group.add(s); } };
    if (L.open) for (const [x, z, w, d, h, y = 0, kind, ci = 0, how = 0] of L.solids) { // loose crates get a frame of battens, loose blocks a cap
      if (how || w < 1 || d < 1 || w > 3.2 || d > 3.2 || h < 0.7 || h > 2.4) continue; const a = pal[ci], b = pal2[ci];
      if (kind === 'stone' || kind === 'plaster') { near.box(x, y + h - 0.09, z, w + 0.12, 0.14, d + 0.12, a, b, KIND[kind], 1.3); near.box(x, y + 0.08, z, w + 0.1, 0.16, d + 0.1, a, b, KIND[kind], 1.7); continue; }
      if (kind !== 'ply') continue; const t = 0.14, e = 0.035;
      for (const v of [y + t / 2, y + h - t / 2 + 0.005]) { for (const s of [-1, 1]) { near.box(x, v, z + s * (d / 2), w + e * 2, t, e * 2, b, a, KIND.leaf, 1); near.box(x + s * (w / 2), v, z, e * 2, t, d + e * 2, b, a, KIND.leaf, 1); } }
      for (const p of [-1, 1]) for (const s of [-1, 1]) { near.box(x + p * (w / 2 - t / 2), y + h / 2, z + s * (d / 2), t, h, e * 1.8, b, a, KIND.leaf, 1); near.box(x + p * (w / 2), y + h / 2, z + s * (d / 2 - t / 2), e * 1.8, h, t, b, a, KIND.leaf, 1); }
      for (let q = 1; q < 4; q++) for (const s of [-1, 1]) { near.box(x, y + h * q / 4, z + s * (d / 2), w, 0.025, 0.02, b, b, KIND.leaf, 1); near.box(x + s * (w / 2), y + h * q / 4, z, 0.02, 0.025, d, b, b, KIND.leaf, 1); }
    }
    DRESS[theme].far(o); if (id !== 'lot') DRESS[theme].near(o);
    for (const [x, y, z] of L.lights || []) { near.box(x, y + 2.8, z, 0.14, 5.6, 0.14, C('#23253a'), C('#3a3c54'), KIND.leaf, 1); near.box(x, y + 5.6, z, 1.2, 0.12, 0.3, C('#23253a'), C('#3a3c54'), KIND.leaf, 1); bulbs.push([x - 0.4, y + 5.48, z], [x + 0.4, y + 5.48, z]); if (group.userData.lamps === undefined) group.userData.lamps = 0; if (group.userData.lamps++ < 6) lampAt(x, y + 5, z, '#ffd9a0', 34, 16); }
    for (const [x, y, z] of L.cones || []) { const g = new THREE.ConeGeometry(0.16, 0.6, 14); near.geo(g, place(x, y + 0.33, z), [1, 1, 1], C('#ff6a2b'), C('#fff0dc'), KIND.leaf, 1); g.dispose(); near.box(x, y + 0.03, z, 0.4, 0.05, 0.4, C('#ff6a2b'), C('#d84c14'), KIND.leaf, 1); const b = new THREE.CylinderGeometry(0.105, 0.12, 0.1, 14); near.geo(b, place(x, y + 0.34, z), [1, 1, 1], C('#fff4e4'), C('#fff'), KIND.leaf, 1); b.dispose(); }
    for (const k in panes) { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: C(k.slice(0, 7)).multiplyScalar(+k.slice(7)) }), panes[k].length); panes[k].forEach((m, i) => im.setMatrixAt(i, m)); group.add(im); }
  }

  // ---- the far perches: one tall thing to stand a target on, in the style of the place
  for (const [i, [x, y, z]] of L.far.entries()) {
    const ry = Math.atan2(-x, -z);
    if (id === 'starry') { const g = new THREE.CylinderGeometry(3.4, 3.4, 5, 14); farB.geo(g, place(x, y - 4.4, z), [3.4, 2.5, 3.4], ...farCol('#8a4d3f', '#5b3340'), KIND.leaf, i); g.dispose(); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) farB.box(x + a * 2, (y - 7) / 2, z + b * 2, 0.4, y - 7, 0.4, C('#26304e'), C('#1a2240'), KIND.leaf, i); farB.box(x, y - 1.8, z, 7.6, 0.3, 7.6, C('#26304e'), C('#3a4568'), KIND.leaf, i); }
    else if (id === 'tide') { const g = new THREE.CylinderGeometry(1.8, 3.2, y - 2, 14); farB.geo(g, place(x, (y - 2) / 2, z), [3, y / 2, 3], ...farCol(i % 2 ? '#f6ecd6' : '#e27b5c', '#c65a46'), KIND.leaf, i); g.dispose(); for (let k = 0; k < 3; k++) { const b = new THREE.CylinderGeometry(2.1 + k * 0.4, 2.2 + k * 0.4, 2.4, 14); farB.geo(b, place(x, y - 6 - k * 6, z), [1, 1, 1], ...farCol('#c65a46', '#8f3b42'), KIND.leaf, i); b.dispose(); } farB.box(x, y - 1.8, z, 5.4, 0.4, 5.4, C('#2f2a3c'), C('#4a4054'), KIND.leaf, i); }
    else if (id === 'snow') { farB.box(x, (y - 2) / 2, z, 1.4, y - 2, 1.4, C('#3a4674'), C('#59669a'), KIND.leaf, i); farB.box(x, y - 2, z, 8, 0.5, 3, C('#d5ddf8'), C('#59669a'), KIND.leaf, i, ry); farB.box(x, 4, z, 9, 8, 9, C('#8a4a48'), C('#58688f'), KIND.house, i * 3, ry); }
    else if (id === 'crosswalk') farB.box(x, (y - 1.8) / 2, z, 13, y - 1.8, 13, C('#c4708a'), C('#93506e'), KIND.tower, i * 3.1, ry);
    else {
      const g = new THREE.CylinderGeometry(2.6, 4.4, y - 2, 12, 5); farB.geo(g, place(x, (y - 2) / 2, z), [1, 1, 1], ...farCol('#f6ecd6', '#e2cfa8'), KIND.leaf, i); g.dispose(); farB.box(x, y - 1.9, z, 6.4, 0.4, 6.4, C('#9a4a2c'), C('#7a3522'), KIND.leaf, i);
      const mill = new THREE.Group(); mill.position.set(x, y - 7, z).addScaledVector(new V3(-x, 0, -z).normalize(), 4.4); mill.rotation.y = ry;
      for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 9, 0.12), new THREE.MeshStandardMaterial({ color: '#c4562e', roughness: 0.9 })); b.position.y = 5.2; const h = new THREE.Group(); h.rotation.z = k * Math.PI / 2; h.add(b); mill.add(h); }
      group.add(mill); anim.push((t) => { mill.rotation.z = t * 0.35 + i; });
    }
  }

  const solid = near.build(paint); solid.castShadow = solid.receiveShadow = true; group.add(solid);
  if (lids.n) { const m = lids.build(paint); m.receiveShadow = true; m.name = 'lids'; group.add(m); }
  const dist = farB.build(paint); group.add(dist);

  if (bulbs.length) {
    const m = new THREE.MeshBasicMaterial({ color: C(id === 'crosswalk' ? '#ffcf90' : theme === 'ring' ? '#ffe2f4' : theme === 'depot' || theme === 'silo' ? '#ffb765' : '#ffd37a').multiplyScalar(3.2) });
    const im = new THREE.InstancedMesh(bulbGeo, m, bulbs.length);
    bulbs.forEach((p, i) => im.setMatrixAt(i, M4().makeTranslation(...p))); group.add(im);
  }

  // ---- flags show the wind
  const flags = [], flagGeo = new THREE.PlaneGeometry(1.9, 1, 14, 5).translate(0.95, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({ color: pal[id === 'crosswalk' ? 1 : 2], side: THREE.DoubleSide, roughness: 0.85 });
  flagMat.onBeforeCompile = (s) => { plates(s); s.uniforms.uTime = time; s.uniforms.uWave = wave; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n uniform float uTime, uWave;').replace('#include <begin_vertex>', 'vec3 transformed = position; float k = position.x / 1.9; transformed.z += sin(position.x * 4.2 - uTime * (3. + uWave * 9.)) * .2 * k * (.3 + uWave); transformed.y -= k * k * (1. - min(1., uWave * 1.6)) * 1.3; transformed.x *= .55 + .45 * min(1., uWave * 1.8);'); };
  for (const [x, y, z] of K.flags || { starry: [[-31.6, 10.4, -31.6], [31.6, 10.4, 31.6], [-6, 8.6, -27], [14, 7.6, -13]], crosswalk: [[-26.6, 10, -26], [25.4, 9.4, 25], [0, 8.8, -31.6]], sunflower: [[-26, 9.8, -26], [31.4, 10.6, 0], [-31.4, 10.6, 12]] }[id]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 6), new THREE.MeshStandardMaterial({ color: '#d8d8e4', roughness: 0.4, metalness: 0.6 })); p.position.set(x, y - 1.4, z); p.castShadow = true; group.add(p);
    const f = new THREE.Mesh(flagGeo, flagMat); f.position.set(x, y, z); f.castShadow = true; group.add(f); flags.push(f);
  }

  // ---- something always in the air: fireflies, dust in the light, petals
  const mo = K.motes || { col: { starry: '#ffd678', crosswalk: '#ffc49a', sunflower: '#ffcf3e' }[id], big: { starry: 34, crosswalk: 20, sunflower: 60 }[id], petal: id === 'sunflower' }, solidMote = mo.petal || mo.fall;
  const N = low ? 60 : mo.fall ? 520 : 190, pos = new Float32Array(N * 3), sdA = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * ARENA * 2; pos[i * 3 + 1] = r() * 12; pos[i * 3 + 2] = (r() - 0.5) * ARENA * 2; sdA[i] = r() * 100; }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); mg.setAttribute('sd', new THREE.BufferAttribute(sdA, 1));
  const windU = { value: new THREE.Vector2() };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: solidMote ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { t: time, w: windU, c: { value: C(mo.col) }, big: { value: mo.big } },
    vertexShader: `attribute float sd; uniform float t, big; uniform vec2 w; varying float vA; varying float vR;
      void main(){ vec3 p = position; p.xz += w * t * .35 + vec2(sin(t * .3 + sd), cos(t * .24 + sd * 1.7)) * 1.6; p.y += sin(t * .5 + sd) * .8 - t * ${mo.fall ? '(.8 + fract(sd) * .7)' : '.22'}; p.xz = mod(p.xz + ${ARENA}., ${ARENA * 2}.) - ${ARENA}.; p.y = mod(p.y, 12.);
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = big / max(1.2, -v.z); vA = (.55 + .45 * sin(t * 1.4 + sd * 9.)) * smoothstep(0., 1., p.y) * smoothstep(1.2, 3., -v.z); vR = sd + t * 1.5; }`,
    fragmentShader: `uniform vec3 c; varying float vA, vR; void main(){ vec2 p = gl_PointCoord - .5; ${mo.fall ? 'float a = smoothstep(.5, .25, length(p)); gl_FragColor = vec4(c, a * .85 * min(1., vA * 2.4));' : mo.petal ? 'float s = sin(vR), k = cos(vR); p = mat2(k, -s, s, k) * p; p.y *= 2.6; float a = smoothstep(.5, .42, length(p)); gl_FragColor = vec4(c, a * min(1., vA * 1.4));' : 'float a = smoothstep(.5, .0, length(p)); gl_FragColor = vec4(c * 1.6, a * a * vA);'} }`,
  }));
  motes.frustumCulled = false; group.add(motes);

  return {
    id, map, look: K, layout: L, group, boxes, ramps, rails, cloths, theme, fog, env: envRT.texture, sun, sunDir: sd, pal, pal2, mesh: solid,
    // x, z in metres per second; the flags and everything loose lean with it
    setWind(x, z) { const s = Math.hypot(x, z); wave.value = Math.min(1, s / 9); windU.value.set(x, z); flags.forEach((f) => { f.rotation.y = s > 0.1 ? Math.atan2(-z, x) : 0.6; }); },
    update(t) { for (const f of anim) f(t); },
    dispose() { envRT.dispose(); group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } } if (o.isInstancedMesh) o.dispose(); if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose(); }); skyTex.dispose(); void glowMats; },
  };
}
