// ============================================================================
//  Silo No. 5 (Fanal, modern look, first-person horror): Grain Elevator No. 5 at Pointe-du-Moulin, empty since 1994, the red FARINE
//  FIVE ROSES letters on its roof. Seen through Miko's eyes, the night watchman's torch in her mouth. She wakes in the top gallery by
//  his note from 1958: the grain was fumigated, the gas did not stay in the grain, and something made of flour dust lives in the bins
//  now, la Farineuse. Four floors down (the gallery, the conveyors, the scales, the ground floor) and out the big door onto the Lachine
//  Canal. Arrows or WASD: up and down walk, left and right turn; Shift runs while the breath lasts; Space puts the torch out or on;
//  standing still in the dark, or still beside machinery, hides her.
//  The dread is staged floor by floor: the gallery only sounds wrong (steps that are not hers, a chair that moves behind her); on the
//  conveyors a shape stands at the far end and is gone when the light reaches it, others at the edge of the light, flour prints
//  following her; on the scale floor something keeps pace behind her and the needles climb; on the ground floor the lamps die and she hunts.
//  Built once on the first init (or the title's live picture), freed on exit. One scene: a shared shell (floor, ceiling, the windows
//  over downtown), one group per floor, and the outside (the quay, the canal, the silo and its sign) for the title and the ending.
// ============================================================================
import { stage, LP, mikoMesh, THREE } from './ps1.js';
import { cityCanvas } from './g_silo_city.js';

const RX = 36, RZ = 7, CEIL = 5, TAU = Math.PI * 2, EYE = .92;
const SIGN = 'Armand, gardien de nuit';
const NOTES = [
  { f: 0, x: 5.6, z: 1.4, date: '3 novembre 1958', lines: ['They fumigated bin 12 again today.', 'The company men say the gas', 'stays in the grain.', 'It did not stay in the grain.', 'Take my torch. Go down, floor by floor,', 'to the big door on the canal.', 'Do not run.'] },
  { f: 1, x: 7.5, z: -5.2, date: '9 novembre 1958', lines: ['It rose out of bin 9 like flour', 'off a sifter. A shape, tall as a man.', 'The men call her la Farineuse.', 'She drifts toward warmth and sound.', 'Put the light out. Stand still.', 'She passes.'] },
  { f: 1, x: 27, z: 0.2, date: '11 novembre 1958', lines: ['A French architect once put elevators', 'like ours in a book. He called them', 'the first fruits of a new age.', 'He never spent a night in one.'] },
  { f: 2, x: 18, z: -5.2, date: '14 novembre 1958', lines: ['The hopper scales read forty tonnes', 'with nothing in them.', 'When she is near, the needles move.', 'Watch the dials.'] },
  { f: 2, x: 22, z: 5.6, date: '16 novembre 1958', lines: ['They poured concrete over bin 12.', 'At night I hear her in there,', 'moving the flour around', 'like someone sweeping.'] },
  { f: 3, x: 12.5, z: 0.8, date: '21 novembre 1958', lines: ['The ships come up the Lachine Canal', 'from the lakes, and the grain leaves', 'here for the sea.', 'She never goes outside. The cold, I think.', 'The big door opens from inside. Go.'] },
];
const FLOORS = [
  { fr: 'La galerie', en: 'TOP GALLERY', elev: 1, start: [2.4, -0.6, Math.PI / 2], hatch: [33.4, 4.4], her: 'none' },
  { fr: 'Les convoyeurs', en: 'BIN FLOOR', elev: .72, start: [33.2, 4.6, -Math.PI / 2], hatch: [2.6, -5.4], her: 'glimpse', stand: [8.4, 0.1] },
  { fr: 'Les balances', en: 'SCALE FLOOR', elev: .45, start: [3.2, -4.6, Math.PI / 2], hatch: [33.8, 5.2], her: 'stalk' },
  { fr: 'Le rez-de-chaussée', en: 'GROUND FLOOR', elev: 0, start: [33.4, 4.6, -Math.PI / 2], hatch: null, her: 'hunt', ent: { ds: 1.3, hs: 2.9, path: [[4, 0.5], [12, 4.8], [20, 0.6], [26, 4.6], [20, -0.6], [12, -0.6], [5, -1.4]] } },
];

// ---------------------------------------------------------------- shaders: the dust in the torch, the beam, la Farineuse, snow
const MOTE_VS = `attribute vec4 aS; uniform vec3 uC, uTP, uTD; uniform float uT, uScale, uTorch, uWin; varying float vB;
void main(){ vec3 box = vec3(14.0, 4.8, 14.0); vec3 p = aS.xyz * box + vec3(sin(uT * 0.13 + aS.w * 40.0) * 0.4, -uT * (0.02 + aS.w * 0.05), uT * 0.06);
  p.xz = mod(p.xz - uC.xz + box.xz * 0.5, box.xz) - box.xz * 0.5 + uC.xz; p.y = mod(p.y, 4.8) + 0.05;
  vec3 d = p - uTP; float dl = max(length(d), 0.001); float cone = smoothstep(0.88, 0.97, dot(d / dl, uTD)) * uTorch * clamp(1.0 - dl / 10.0, 0.0, 1.0);
  float win = uWin * (1.0 - smoothstep(-6.0, -1.0, p.z)) * smoothstep(0.6, 1.4, p.y);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.0, (0.016 + aS.w * 0.03) * uScale / -mv.z);
  vB = (0.02 + cone * 1.6 + win * 0.14) * smoothstep(0.25, 0.9, -mv.z); }`;
const MOTE_FS = `uniform vec3 uCol; varying float vB; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.08, r); gl_FragColor = vec4(uCol * vB * a, 1.0); }`;
const BEAM_VS = `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const BEAM_FS = `uniform float uI, uT; uniform vec3 uCol; varying vec2 vUv; varying vec3 vN, vV;
void main(){ float f = pow(abs(dot(vN, vV)), 1.6); float n = 0.82 + 0.18 * sin(vUv.y * 23.0 - uT * 1.7 + vUv.x * 40.0) * sin(vUv.y * 9.0 + uT * 0.6);
  float a = pow(clamp(vUv.y, 0.0, 1.0), 2.4) * f * n * uI; gl_FragColor = vec4(uCol * a, 1.0); }`;
const DUST_VS = `attribute vec4 aS; uniform vec3 uPos, uVel, uTP, uTD; uniform float uT, uScale, uA, uTorch, uReach, uYaw, uSp, uBase; varying float vB, vL;
void main(){ float h = aS.z, ph = aS.x * 6.2832, r1 = aS.y; vec3 p;
  if (aS.w > 0.84) { float side = aS.x > 0.5 ? 1.0 : -1.0, k = fract(aS.x * 7.31); vec3 sh = vec3(side * 0.4, 1.6, 0.0), hand = vec3(side * (0.6 - uReach * 0.32), 0.85 + uReach * 0.6, 0.15 + uReach * 0.95);
    p = mix(sh, hand, k) + (vec3(fract(r1 * 13.1), fract(r1 * 7.7), fract(r1 * 3.3)) - 0.5) * (0.14 + k * 0.12); p.x += sin(uT * 2.0 + k * 5.0 + side) * 0.06 * k; p.y += sin(uT * 1.3 + k * 3.0) * 0.05; }
  else if (h > 0.86) { float b = acos(2.0 * r1 - 1.0), rr = 0.22 * pow(fract(h * 31.7), 0.4); p = vec3(0.0, 1.92 + sin(uT * 0.9) * 0.03, 0.02) + vec3(sin(b) * cos(ph), cos(b) * 1.25, sin(b) * sin(ph)) * rr; }
  else { float q = h / 0.86; float rad = q < 0.4 ? mix(0.95, 0.3, smoothstep(0.0, 0.4, q)) : q < 0.75 ? mix(0.3, 0.42, smoothstep(0.4, 0.75, q)) : mix(0.42, 0.16, smoothstep(0.75, 1.0, q));
    float ang = ph + uT * (0.35 + 0.9 * r1) * (1.0 + (1.0 - q)); float rr = rad * sqrt(0.15 + 0.85 * r1) * (1.0 + 0.18 * sin(uT * 1.7 + ph * 3.0));
    p = vec3(cos(ang) * rr, q * 1.72 + 0.06 * sin(uT * 2.0 + ph), sin(ang) * rr * 0.8); }
  float cy = cos(uYaw), sy = sin(uYaw); p.xz = vec2(p.x * cy + p.z * sy, -p.x * sy + p.z * cy);
  p -= uVel * (0.2 + 0.8 * r1) * (0.4 + (1.0 - h) * 0.6); p += (vec3(fract(r1 * 13.1), fract(h * 7.7) * 0.6, fract(aS.x * 3.3)) - vec3(0.5, 0.1, 0.5)) * uSp * (0.6 + r1 * 1.4); p.y = max(p.y, 0.02);
  vec3 wp = uPos + p; vec3 d = wp - uTP; float dl = max(length(d), 0.001); float cone = smoothstep(0.86, 0.97, dot(d / dl, uTD)) * uTorch / (1.0 + dl * dl * 0.05);
  vec4 mv = modelViewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.5, (0.13 + fract(aS.w * 17.0) * 0.22) * uScale / -mv.z);
  vL = cone + uBase; vB = uA * smoothstep(0.25, 0.8, -mv.z) * (1.0 - clamp(uSp * 0.35, 0.0, 0.9)); }`;
const DUST_FS = `varying float vB, vL; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r); a *= a;
  vec3 col = mix(vec3(0.1, 0.095, 0.09), vec3(1.25, 1.18, 1.05), clamp(vL * 1.6, 0.0, 1.0)); gl_FragColor = vec4(col, a * vB * (0.3 + vL * 0.25)); }`;
const SNOW_VS = `attribute vec4 aS; uniform vec3 uC; uniform float uT, uScale; varying float vB;
void main(){ vec3 box = vec3(60.0, 30.0, 60.0); vec3 p = aS.xyz * box + vec3(sin(uT * 0.5 + aS.w * 30.0) * 0.6 + uT * 0.4, -uT * (0.6 + aS.w * 0.5), 0.0);
  p = mod(p - uC + box * 0.5, box) - box * 0.5 + uC; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, (0.05 + aS.w * 0.05) * uScale / -mv.z); vB = 0.5 * smoothstep(0.5, 2.0, -mv.z) * (1.0 - smoothstep(30.0, 60.0, -mv.z)); }`;
const SHAFT_VS = `attribute float aT; varying float vT; varying vec3 vN, vV; void main(){ vT = aT; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const SHAFT_FS = `uniform float uI; uniform vec3 uCol; varying float vT; varying vec3 vN, vV; void main(){ float f = 0.4 + 0.6 * abs(dot(vN, vV)); gl_FragColor = vec4(uCol * uI * (1.0 - vT * 0.75) * f, 1.0); }`;

export function silo(K) { const { c, LW, LH, clamp, lerp, R, hash } = K, X = K.sfx;
  let S = null, B = null;
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Vector3();
  const P = { x: 0, z: 0, yaw: 0, vyaw: 0, spd: 0, moving: false, run: false, tired: false, stam: 1, still: 0, torch: false, has: false, ph: 0, noise: 0, hidden: false, cover: false, s: 0 };
  const E = { on: false, x: 0, z: 0, vx: 0, vz: 0, mode: 'off', tx: 0, tz: 0, wait: 0, wi: 0, lost: 0, a: 0, sp: 0, base: 0, t: 0, n: 0, seen: 0, hunch: 0, lag: 9, cfg: null, hunt: 0 };
  // her trail (breadcrumbs every 0.6 m: the stalker walks it, the prints are laid on it), the echo of her steps; pooled
  const TR = Array.from({ length: 400 }, () => ({ x: 0, z: 0, s: 0, yaw: 0 })), trail = { n: 0 }, pr = { i: 0, side: 1 }, echo = { n: 0, q: [0, 0, 0, 0], tail: 0 }, _m4 = new THREE.Matrix4(), _qt = new THREE.Quaternion(), _sc = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
  const st = { f: 0, ph: 'play', pt: 0, t: 0, ft: 0, black: 1, white: 0, ban: 0, read: -1, readA: 0, found: [], hint: 0, beat: 0, creak: 4, thud: 9, whis: 0, glimpse: 0, end: '', endT: 0, camK: 0, prox: 0, pass: 0, drip: 2, groan: 6, jolt: 0, flash: 0, moved: 0, lampsOut: -1, scare: 0, pant: 0 };

  // ---------------------------------------------------------------- textures (canvas, drawn once)
  const tex = (w, h, paint, rep = true) => { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'); paint(g, w, h); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const grain = (g, w, h, k = 18) => { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - .5) * k; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0); };
  function concreteTex() { return tex(512, 512, (g, w, h) => { g.fillStyle = '#8c857a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r), dk = Math.random() < .6; gr.addColorStop(0, dk ? 'rgba(40,34,28,.14)' : 'rgba(220,210,190,.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(30,26,20,.22)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,250,240,.08)'; g.fillRect(0, y + 2, w, 1); }/* slipform lifts */
    for (let i = 0; i < 26; i++) { const x = Math.random() * w, y0 = Math.random() * h, l = 60 + Math.random() * 260, gr = g.createLinearGradient(0, y0, 0, y0 + l); gr.addColorStop(0, 'rgba(50,40,30,.28)'); gr.addColorStop(1, 'rgba(50,40,30,0)'); g.fillStyle = gr; g.fillRect(x, y0, 1 + Math.random() * 4, l); }/* water streaks */
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(30,26,22,${Math.random() * .4})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    grain(g, w, h, 20); }); }
  function floorTex() { return tex(512, 512, (g, w, h) => { g.fillStyle = '#5c574f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h, r = 15 + Math.random() * 80, gr = g.createRadialGradient(x, y, 0, x, y, r), fl = Math.random() < .55; gr.addColorStop(0, fl ? 'rgba(232,224,204,.22)' : 'rgba(20,16,12,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }/* flour, oil */
    g.strokeStyle = 'rgba(20,16,12,.45)'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (Math.random() - .5) * 60; y += (Math.random() - .5) * 60; g.lineTo(x, y); } g.stroke(); }/* cracks */
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);/* the slab joints */
    grain(g, w, h, 16); }); }
  function beltTex() { return tex(128, 64, (g, w, h) => { g.fillStyle = '#1c1a18'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = '#2c2924'; g.fillRect(x, 0, 3, h); } g.fillStyle = 'rgba(220,210,190,.12)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }); }
  function dialTex(n) { return tex(256, 256, (g) => { g.fillStyle = '#d8d0bc'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill(); g.strokeStyle = '#2a2420'; g.lineWidth = 8; g.stroke();
    for (let i = 0; i <= 40; i++) { const a = Math.PI * .75 + i / 40 * Math.PI * 1.5, r0 = i % 5 ? 100 : 88; g.strokeStyle = i > 34 ? '#a82a20' : '#2a2420'; g.lineWidth = i % 5 ? 2 : 4; g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); g.stroke();
      if (i % 10 === 0) { g.fillStyle = '#2a2420'; g.font = '700 22px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i), 128 + Math.cos(a) * 68, 128 + Math.sin(a) * 68); } }
    g.fillStyle = '#2a2420'; g.font = '600 14px "Josefin Sans", Inter'; g.textAlign = 'center'; g.fillText('BALANCE No ' + n, 128, 176); g.fillText('TONNES', 128, 196);
    const gr = g.createRadialGradient(90, 80, 0, 128, 128, 130); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(60,40,20,.3)'); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill(); }, false); }
  function textTex(lines, w, h, o = {}) { return tex(w, h, (g) => { if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); } if (o.frame) { g.strokeStyle = o.frame; g.lineWidth = h * .06; g.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length, lh = h / (n + .4);
    lines.forEach((s, i) => { g.font = (o.fonts && o.fonts[i]) || o.font || `800 ${lh * .62}px Inter`; if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = lh * .35; } g.fillStyle = (o.cols && o.cols[i]) || o.col || '#fff'; if (g.letterSpacing !== undefined) g.letterSpacing = (o.ls || 0) + 'px'; g.fillText(s, w / 2, lh * (i + .7)); if (o.glow) { g.shadowBlur = lh * .1; g.fillText(s, w / 2, lh * (i + .7)); } });
    if (o.wear) { for (let i = 0; i < o.wear; i++) { g.clearRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3); } } }, false); }
  const plane = (t, w, h, o = {}) => { const m = S.mat({ map: t, lit: o.lit ?? 1, transparent: !!o.transparent || !!o.add, add: !!o.add, side: o.side, rough: o.rough }); if (o.glow) m.color.setScalar(o.glow); const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); if (o.noShadow) me.userData.noShadow = true; return me; };
  // vertex-colour grime, baked once: darker toward the floor (dust, oil, the damp), a shade under the ceiling, a few streaks by x
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const GIN = (x, y) => (.58 + .42 * sstep(0, 1.5, y)) * (1 - .14 * sstep(4.1, 5, y)) * (.9 + .1 * hash(Math.floor(x * 1.3) + 7));
  const GOUT = (x, y) => (.62 + .38 * sstep(0, 7, y)) * (.88 + .12 * hash(Math.floor(x * .7) + 3));
  const grime = (geo, f) => { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } c.needsUpdate = true; return geo; };
  // a cylinder lying down, centred (axis 'x' or 'z'), and a bevelled box (a slightly smaller box on top: the light catches the edge)
  const hcyl = (lp, x, y, z, r, L, col, n = 12, ax = 'x') => ax === 'x' ? lp.cyl(x, y - L / 2, z, r, L, col, n, 1, 0, Math.PI / 2) : lp.cyl(x, y - L / 2, z, r, L, col, n, 1, Math.PI / 2, 0);
  const bev = (lp, x, y, z, sx, sy, sz, col, e = .04, ry = 0) => { lp.box(x, y, z, sx, sy - e, sz, col, ry); lp.box(x, y + sy - e, z, sx - e * 2, e, sz - e * 2, col, ry); return lp; };
  // a railing: round posts, a round top rail and a knee rail, a toe board (from a to b, along x or z)
  const rail = (lp, x0, z0, x1, z1, col = 0x8a3a2a, h = 1) => { const L = Math.hypot(x1 - x0, z1 - z0), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0) ? 'x' : 'z', n = Math.max(1, Math.round(L / 1.1));
    for (let i = 0; i <= n; i++) { const k = i / n; lp.cyl(lerp(x0, x1, k), 0, lerp(z0, z1, k), .028, h, col, 8); }
    hcyl(lp, (x0 + x1) / 2, h, (z0 + z1) / 2, .03, L, col, 10, ax); hcyl(lp, (x0 + x1) / 2, h * .52, (z0 + z1) / 2, .02, L, col, 8, ax);
    lp.box((x0 + x1) / 2, 0, (z0 + z1) / 2, ax === 'x' ? L : .02, .1, ax === 'x' ? .02 : L, 0x3a3430); return lp; };

  // ---------------------------------------------------------------- the scene
  function build() {
    S = stage({ look: 'modern', fog: 0x07080d, sky: 0x0a0d1a, fogN: 5, fogF: 34, fov: 62, far: 400, amb: .2, light: [.32, .52, -1], sun: 0x8fa6e0, shadows: false, bloom: .75, exposure: 1.15, vignette: .55 });
    const sc = S.scene; B = { floors: [], lights: [], dial: [], needles: [], belts: [], lab: [] };
    const CT = concreteTex(), FT = floorTex();
    const concM = S.mat({ vc: true, map: CT, rough: .92 }), floorM = S.mat({ vc: true, map: FT, rough: .8 }), metalM = S.mat({ vc: true, rough: .55, metal: .35 }), woodM = S.mat({ vc: true, map: woodTex(), rough: .85 });
    const glowM = S.mat({ vc: true, lit: 0 }); glowM.color.setScalar(3.2); const darkM = S.mat({ vc: true, lit: 0 }); const glassM = S.mat({ map: paneTex(), transparent: true, rough: .2, side: THREE.DoubleSide });
    const mk = (lp, m, grp, o = {}) => { if (lp.empty) return null; const me = new THREE.Mesh(o.g ? grime(lp.geo(), o.g) : lp.geo(), m); if (o.noShadow) me.userData.noShadow = true; if (o.noReceive) me.userData.noReceive = true; grp.add(me); return me; };
    B.mats = { concM, floorM, metalM, woodM, glowM, darkM, sackM: S.mat({ vc: true, map: burlapTex(), rough: .95 }) };

    // ---- the shell: slab, ceiling, the long wall of windows (north, over downtown), the bin wall (south), beams
    const shell = new THREE.Group(); sc.add(shell); B.shell = shell;
    const fl = LP({ jitter: .03 }); fl.uvs = 1 / 4; fl.box(RX / 2, -.4, 0, RX + 1, .4, RZ * 2 + 1, 0xb8b0a4); mk(fl, floorM, shell);
    const cn = LP({ jitter: .05 }); cn.uvs = 1 / 3;
    cn.box(RX / 2, CEIL, 0, RX + 1, .5, RZ * 2 + 1, 0x9a9488);
    for (let i = 0; i < 9; i++) { const x0 = i * 4; cn.box(x0 + .4, 0, -RZ - .2, .8, CEIL, .6, 0xa49c90); cn.box(x0 + 2.4, 0, -RZ - .2, 3.2, 1, .6, 0xa49c90); cn.box(x0 + 2.4, 4.2, -RZ - .2, 3.2, .8, .6, 0xa49c90);
      cn.box(x0 + 2.4, .9, -RZ + .17, 3.34, .1, .28, 0xb8b0a2); cn.box(x0 + 2.4, .8, -RZ + .13, 3.2, .1, .2, 0x8c8478);/* the sill and its drip */
      cn.box(x0 + 2.4, 4.06, -RZ + .1, 3.2, .14, .22, 0x948c80); cn.box(x0 + .4, 0, -RZ + .12, .92, .24, .1, 0x7a7468); }/* the lintel's chamfer, the pier's plinth */
    cn.box(RX - .0, 0, -RZ - .2, .8, CEIL, .6, 0xa49c90);
    cn.box(RX / 2, 0, RZ + .25, RX + 1, CEIL, .5, 0x9c968a); for (let x = 2; x < RX; x += 4) { cn.box(x, 0, RZ - .1, .7, CEIL, .3, 0x948e82); cn.box(x, 0, RZ - .27, .84, .26, .1, 0x7c766a); cn.box(x, 4.2, RZ - .3, .74, .8, .2, 0x8e887c); }/* the bin wall, its pilasters, their plinths and haunches */
    cn.box(RX / 2, 0, RZ - .02, RX + 1, .14, .06, 0x6a645a);
    mk(cn, concM, shell, { g: GIN });
    const mt = LP({ jitter: .04 }); for (let x = 2; x < RX; x += 4) { mt.box(x, 4.5, 0, .44, .05, RZ * 2, 0x4a4844); mt.box(x, 4.55, 0, .12, .4, RZ * 2, 0x4a4844); mt.box(x, 4.95, 0, .5, .06, RZ * 2, 0x4a4844);
      for (let z = -RZ + 1; z < RZ; z += 1.5) { mt.box(x + .07, 4.6, z, .02, .3, .05, 0x3a3834); mt.box(x - .07, 4.6, z, .02, .3, .05, 0x3a3834); } }/* I-beams and their stiffeners */
    hcyl(mt, RX / 2, 4.62, RZ - .7, .1, RX + 1, 0x5a4636, 14); hcyl(mt, RX / 2, 4.72, RZ - 1.05, .045, RX + 1, 0x3a3a3c, 8); hcyl(mt, RX / 2, 4.62, -RZ + 1.2, .07, RX + 1, 0x4a4a4c, 12);/* the dust pipe, a conduit, the sprinkler main */
    for (let x = 1; x < RX; x += 3) { mt.box(x, 4.7, RZ - .7, .06, .3, .06, 0x2a2826); mt.box(x, 4.72, -RZ + 1.2, .06, .28, .06, 0x2a2826); hcyl(mt, x, 4.62, RZ - .7, .115, .06, 0x3a2e26, 14); }
    for (let i = 0; i < 9; i++) { const x0 = i * 4 + .8; for (let k = 0; k <= 4; k++) mt.box(x0 + k * .8, 1, -RZ, k % 4 ? .045 : .09, 3.2, k % 4 ? .07 : .1, 0x2a2c30); for (let k = 0; k <= 4; k++) mt.box(x0 + 1.6, 1 + k * .8, -RZ, 3.2, k % 4 ? .045 : .09, k % 4 ? .07 : .1, 0x2a2c30);
      mt.box(x0 + 1.6, 1.82, -RZ + .06, .1, .05, .04, 0x1a1a1c); }/* the steel sash, its frame heavier, a latch */
    mk(mt, metalM, shell, { g: GIN });
    const gl = LP({ jitter: 0 }); for (let i = 0; i < 9; i++) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (hash(i * 31 + a * 7 + b * 3) > .32) gl.quad(i * 4 + .8 + a * .8 + .4, 1 + b * .8 + .4, -RZ + .02, .76, .76, 0xffffff, 0, Math.PI);
    const glm = mk(gl, glassM, shell, { noShadow: true });
    // the light through the windows: a faint shaft from each, sloping down into the room
    { const L = new THREE.Vector3(.32, .52, -1).normalize(), pos = [], nrm = [], tt = []; const down = (x, y) => { const k = y / L.y; return [x - L.x * k, 0.02, -RZ + -(-L.z) * k * 1]; };
      const quad = (a, b, cc, d, ta, tb) => { const u = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...d).sub(new THREE.Vector3(...a)), n = u.cross(v).normalize(); for (const [p, t] of [[a, ta], [b, ta], [cc, tb], [a, ta], [cc, tb], [d, tb]]) { pos.push(...p); nrm.push(n.x, n.y, n.z); tt.push(t); } };
      for (let i = 0; i < 9; i++) { const x0 = i * 4 + .9, x1 = i * 4 + 3.9, yb = 1.05, yt = 4.15, z = -RZ + .05;
        const a = [x0, yt, z], b = [x1, yt, z], cc = [x1, yb, z], d = [x0, yb, z], A = down(x0, yt), Bp = down(x1, yt), C = down(x1, yb), D = down(x0, yb);
        quad(a, b, Bp, A, 0, 1); quad(d, cc, C, D, 0, 1); quad(a, d, D, A, 0, 1); quad(b, cc, C, Bp, 0, 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1));
      B.shaftU = { uI: { value: .022 }, uCol: { value: new THREE.Color(.55, .65, 1) } }; const m = new THREE.ShaderMaterial({ vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS, uniforms: B.shaftU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; shell.add(me); }

    // ---- downtown beyond the windows (and behind the silo outside): one painted arc
    const city = cityCanvas(2048, 640, 5), ct = new THREE.CanvasTexture(city.canvas); ct.colorSpace = THREE.SRGBColorSpace; ct.repeat.x = -1; ct.offset.x = 1; ct.anisotropy = 8;
    const TH0 = Math.PI - 1.3, THL = 2.6, cg = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true, TH0, THL); cg.translate(0, .5, 0);
    const cm = new THREE.MeshBasicMaterial({ map: ct, side: THREE.BackSide, fog: false }); cm.color.setScalar(1.25); const back = new THREE.Mesh(cg, cm); back.userData.noShadow = true; sc.add(back); B.back = back; B.city = city; B.TH = [TH0, THL];
    const bt = tex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(w * .3, 0, w * .4, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, 0, w, h * .02); }, false);
    const beacon = plane(bt, 1, 1, { lit: 0, add: true }); beacon.material.color.set(0.8, 0.85, 1); beacon.geometry.translate(0, .5, 0); B.beaconG = new THREE.Group(); B.beaconG.add(beacon); sc.add(B.beaconG); B.beacon = beacon;
    // the red neon's glow outside, above the windows
    const rt = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,60,50,1)'); gr.addColorStop(.4, 'rgba(255,40,40,.35)'); gr.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
    const neonG = plane(rt, 60, 16, { lit: 0, add: true }); neonG.position.set(RX / 2, 7.5, -RZ - 4); sc.add(neonG); B.neonG = neonG; B.redTex = rt;

    // ---- lights: three emergency lamps and a red exit lamp (moved from floor to floor), the neon outside, the torch
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(S.lin(0xffb468), 0, 15, 1.8); sc.add(l); B.lights.push(l); }
    B.exitL = new THREE.PointLight(S.lin(0xff3a30), 0, 7, 1.6); sc.add(B.exitL);
    B.neonL = new THREE.PointLight(S.lin(0xff3030), 0, 32, 1.4); sc.add(B.neonL);
    S.sun.intensity = 0; S.sun.visible = false; S.hemi.intensity = .28;
    // our own moon-and-city light, its shadow box fixed over the whole room (the stage's follows the camera and leaves the far end unshadowed)
    const sun = new THREE.DirectionalLight(S.lin(0x8fa6e0), 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 3; sc.add(sun, sun.target); B.sun = sun;

    // ---- Miko, the torch in her mouth, its spot, its beam
    B.miko = mikoMesh(S.mat({ vc: true })); sc.add(B.miko);
    const tm = LP({ jitter: 0 }).cyl(0, 0, 0, .05, .32, 0x1a1a1c, 12, 1, Math.PI / 2).cyl(0, 0, .17, .07, .06, 0x3a3a3e, 12, 1, Math.PI / 2);
    B.torchM = tm.mesh(S.mat({ vc: true, rough: .4, metal: .4 })); const lens = new THREE.Mesh(new THREE.CircleGeometry(.06, 16), glowM); lens.position.z = .205; B.torchM.add(lens); B.lens = lens; sc.add(B.torchM);
    const spot = new THREE.SpotLight(S.lin(0xffe6bc), 0, 24, .46, .5, 1.5); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0006; spot.shadow.normalBias = .02; spot.shadow.camera.near = .2; spot.shadow.camera.far = 24;
    sc.add(spot, spot.target); B.spot = spot;
    const bg = new THREE.CylinderGeometry(.04, 2.3, 7.5, 28, 1, true); bg.translate(0, -3.75, 0); bg.rotateX(-Math.PI / 2);
    B.beamU = { uI: { value: .16 }, uT: { value: 0 }, uCol: { value: new THREE.Color(1, .88, .68) } }; const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ vertexShader: BEAM_VS, fragmentShader: BEAM_FS, uniforms: B.beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.frustumCulled = false; beam.userData.noShadow = true; sc.add(beam); B.beam = beam;
    // ---- Miko's view: the top of her snout at the bottom of the picture, the torch held in her mouth, its lens
    { const rig = new THREE.Group(); S.cam.add(rig); B.rig = rig; const sn = LP({ jitter: 0 }), tc = LP({ jitter: 0 });
      sn.sph(0, -.262, -.36, .15, .1, .32, 0xb0602e).sph(0, -.262, -.3, .2, .12, .2, 0xa85a2a).sph(0, -.236, -.515, .06, .042, .045, 0x16100c).sph(-.01, -.221, -.52, .016, .008, .012, 0x9a96a0, 0, 0, 0, 1);
      tc.cyl(0, -.275 - .17, -.43, .042, .34, 0x1a1a1c, 16, 1, Math.PI / 2).cyl(0, -.275 - .035, -.62, .058, .07, 0x3a3a3e, 16, 1, Math.PI / 2).cyl(0, -.275 - .01, -.57, .047, .02, 0x8a8a80, 16, 1, Math.PI / 2);
      const sm = S.mat({ vc: true, rough: .9 }); sm.color.setScalar(.5); const tm2 = S.mat({ vc: true, rough: .35, metal: .5 }); B.snout = sn.mesh(sm); B.rigTorch = tc.mesh(tm2); for (const m of [B.snout, B.rigTorch]) { m.userData.noShadow = true; m.frustumCulled = false; rig.add(m); }
      const ln = new THREE.Mesh(new THREE.CircleGeometry(.05, 18), glowM); ln.rotation.y = Math.PI; ln.position.set(0, -.275, -.656); ln.userData.noShadow = true; B.rigTorch.add(ln); B.rigLens = ln; }
    // ---- flour prints: pale smudges that follow her, laid where she isn't looking (one instanced draw)
    { const pt = tex(64, 128, (g, w, h) => { const blob = (x, y, rx, ry, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x, -y); g.fillStyle = gr; g.fillRect(x - 64, y - 64, 128, 128); g.restore(); };
        blob(32, 80, 15, 34, .8); blob(32, 34, 13, 16, .7); for (let i = 0; i < 5; i++) blob(18 + i * 7, 12 + Math.abs(i - 2) * 3, 4, 6, .6); for (let i = 0; i < 14; i++) blob(32 + (Math.random() - .5) * 40, 20 + Math.random() * 100, 3, 3, .25); }, false);
      const pm = S.mat({ map: pt, transparent: true, rough: 1 }); pm.color.setRGB(1, .97, .9); pm.emissive.setRGB(.035, .034, .03); pm.depthWrite = false; pm.polygonOffset = true; pm.polygonOffsetFactor = -2;
      const pg = new THREE.PlaneGeometry(.24, .46); pg.rotateX(-Math.PI / 2); const im = new THREE.InstancedMesh(pg, pm, 48); im.count = 0; im.frustumCulled = false; im.userData.noShadow = true; sc.add(im); B.prints = im; }
    // ---- dust motes, everywhere, lit by the torch and the windows
    { const N = 900, a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
      B.moteU = { uC: { value: new THREE.Vector3() }, uTP: { value: new THREE.Vector3() }, uTD: { value: new THREE.Vector3(0, 0, 1) }, uT: { value: 0 }, uScale: { value: 400 }, uTorch: { value: 0 }, uWin: { value: 1 }, uCol: { value: new THREE.Color(1, .9, .74) } };
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: MOTE_VS, fragmentShader: MOTE_FS, uniforms: B.moteU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; sc.add(m); B.motes = m; }
    // ---- la Farineuse
    { const N = K.hd ? 1700 : 1100, a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { a[i * 4] = Math.random(); a[i * 4 + 1] = Math.random(); a[i * 4 + 2] = Math.pow(Math.random(), .75); a[i * 4 + 3] = Math.random(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
      B.dustU = { uPos: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uTP: { value: new THREE.Vector3() }, uTD: { value: new THREE.Vector3(0, 0, 1) }, uT: { value: 0 }, uScale: { value: 400 }, uA: { value: 0 }, uTorch: { value: 0 }, uReach: { value: 0 }, uYaw: { value: 0 }, uSp: { value: 0 }, uBase: { value: 0 } };
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: DUST_VS, fragmentShader: DUST_FS, uniforms: B.dustU, transparent: true, depthWrite: false })); m.frustumCulled = false; sc.add(m); B.dust = m;
      // the flour she drags along the floor: a pale, uneven skirt
      const ft = tex(128, 128, (g, w, h) => { for (let i = 0; i < 40; i++) { const x = w / 2 + (Math.random() - .5) * w * .5, y = h / 2 + (Math.random() - .5) * h * .5, r = 10 + Math.random() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }, false);
      const sk = plane(ft, 2.6, 2.6, { lit: 0, add: true, noShadow: true }); sk.rotation.x = -Math.PI / 2; sk.material.depthWrite = false; sc.add(sk); B.skirt = sk; }

    // ---- the floors
    for (let f = 0; f < 4; f++) B.floors.push(buildFloor(f));
    buildOutside();
    sc.traverse(m => { if (m.isMesh && m.material && m.material.isMeshStandardMaterial && !m.material.transparent && !m.userData.noShadow) { m.castShadow = true; m.receiveShadow = true; } });
  }
  // one pane of the steel sash: clean-ish in the middle, a crust of flour and soot in the corners, rain runs, a crack now and then
  function paneTex() { return tex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createRadialGradient(w * .5, h * .55, w * .15, w * .5, h * .5, w * .75); gr.addColorStop(0, 'rgba(150,170,195,.05)'); gr.addColorStop(.7, 'rgba(120,112,96,.22)'); gr.addColorStop(1, 'rgba(70,62,50,.62)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, h, 0, h * .7); lg.addColorStop(0, 'rgba(60,52,40,.55)'); lg.addColorStop(1, 'rgba(60,52,40,0)'); g.fillStyle = lg; g.fillRect(0, h * .7, w, h * .3);
    for (let i = 0; i < 9; i++) { const x = Math.random() * w, l = 20 + Math.random() * 70, y0 = Math.random() * 30; const sg = g.createLinearGradient(0, y0, 0, y0 + l); sg.addColorStop(0, 'rgba(70,60,48,.35)'); sg.addColorStop(1, 'rgba(70,60,48,0)'); g.fillStyle = sg; g.fillRect(x, y0, 1 + Math.random() * 2, l); }
    }, false); }
  // the way down, seen from above: steel treads stepping away into the dark, a stringer each side, a landing's glow far below
  function stairTex() { return tex(128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) { const y = k * 13, a = Math.pow(1 - k / 9, 1.6); g.fillStyle = `rgba(${120 * a | 0},${114 * a | 0},${104 * a | 0},1)`; g.fillRect(14, y, w - 28, 10); g.fillStyle = `rgba(${200 * a | 0},${190 * a | 0},${170 * a | 0},1)`; g.fillRect(14, y, w - 28, 1.5);
      g.fillStyle = `rgba(0,0,0,.5)`; for (let x = 18; x < w - 16; x += 6) g.fillRect(x, y + 3, 3, 5); }
    const sg = g.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, '#4a463e'); sg.addColorStop(1, '#000'); g.fillStyle = sg; g.fillRect(4, 0, 10, h); g.fillRect(w - 14, 0, 10, h);
    const rg = g.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, w * .5); rg.addColorStop(0, 'rgba(255,60,40,.25)'); rg.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); }, false); }
  // burlap for the flour sacks, and the watchman's page (his hand, in pencil)
  function burlapTex() { return tex(128, 128, (g, w, h) => { g.fillStyle = '#cdbf9e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(90,70,40,.18)'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(90,70,40,.14)'; g.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(240,232,214,.3)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 1 + Math.random() * 3); } g.fillStyle = 'rgba(150,40,30,.5)'; g.font = '700 16px Inter'; g.fillText('5 ROSES', 30, 70); grain(g, w, h, 16); }); }
  function noteTex() { return tex(128, 170, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#efe5cc'); gr.addColorStop(1, '#cdbf9c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,30,20,.7)'; g.lineWidth = 1.1; for (let y = 22; y < h - 18; y += 10) { g.beginPath(); let x = 12; g.moveTo(x, y); while (x < w - 14 - Math.random() * 30) { x += 3 + Math.random() * 4; g.lineTo(x, y + (Math.random() - .5) * 2.4); } g.stroke(); }
    g.fillStyle = 'rgba(120,80,40,.18)'; g.beginPath(); g.arc(w * .75, h * .3, 18, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(.5, .5, w - 1, h - 1); g.fillStyle = 'rgba(90,60,30,.15)'; g.fillRect(0, h / 2, w, 1); }, false); }
  function woodTex() { return tex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) { const v = Math.random() * 30 | 0; g.fillStyle = `rgb(${96 + v},${70 + v},${46 + v / 2})`; g.fillRect(0, y, w, 32); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y + 30, w, 2); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(20,10,0,.18)'; g.fillRect(Math.random() * w, y + 4 + Math.random() * 24, 30 + Math.random() * 50, 1); } } grain(g, w, h, 14); }); }

  // one floor: its machines, its lamps, its notes, its way down; OB its obstacles ({x0, z0, x1, z1, h, cover})
  function buildFloor(f) { const F = FLOORS[f], grp = new THREE.Group(); grp.visible = false; S.scene.add(grp); const M = B.mats;
    const cn = LP({ jitter: .05 }), mt = LP({ jitter: .04 }), wd = LP({ jitter: .06 }), gw = LP({ jitter: 0 }), dk = LP({ jitter: 0 }), sk = LP({ jitter: .1 }); cn.uvs = 1 / 3; wd.uvs = 1 / 2; sk.uvs = 1.4;
    // a flour sack: a soft pillow of burlap, its two tied ears
    const sack = (x, y, z, sx, sy, sz, ry = 0) => { sk.sph(x, y + sy * .5, z, sx * 1.06, sy * 1.05, sz * 1.02, 0xe8dcc0, 0, ry, 0); for (const e of [-1, 1]) sk.sph(x + Math.sin(ry) * sz * .5 * e, y + sy * .52, z + Math.cos(ry) * sz * .5 * e, sx * .3, sy * .4, .12, 0xd8ccb0, 0, ry, 0); };
    const OB = [], ob = (x0, z0, x1, z1, h = 2, cover = true) => OB.push({ x0, z0, x1, z1, h, cover });
    const lamps = [];
    // the end walls (the east one has the big door on the ground floor)
    cn.box(RX + .25, 0, 0, .5, CEIL, RZ * 2 + 1, 0x9a9488);
    if (f < 3) cn.box(-.25, 0, 0, .5, CEIL, RZ * 2 + 1, 0x9a9488);
    else { cn.box(-.25, 0, -4.3, .5, CEIL, 6.4, 0x9a9488); cn.box(-.25, 0, 4.3, .5, CEIL, 6.4, 0x9a9488); cn.box(-.25, 3.4, 0, .5, 1.6, 2.2, 0x9a9488); }
    // the way down: a dark opening, its first steps, a rail, a red SORTIE lamp
    if (F.hatch) { const [hx, hz] = F.hatch; const sw = plane(B.stairT || (B.stairT = stairTex()), 1.56, 1.56, { lit: 0, noShadow: true }); sw.rotation.set(-Math.PI / 2, 0, hz > 0 ? Math.PI : 0); sw.position.set(hx, .016, hz); grp.add(sw);
      for (let k = 0; k < 8; k++) { const col = k % 2 ? 0x1a1a18 : 0xd0a828, u = -.75 + k * .2 + .1; mt.box(hx + u, 0, hz - .82, .2, .07, .08, col); mt.box(hx + u, 0, hz + .82, .2, .07, .08, col); mt.box(hx - .82, 0, hz + u, .08, .07, .2, col); mt.box(hx + .82, 0, hz + u, .08, .07, .2, col); }/* the curb, striped */
      rail(mt, hx - .86, hz - .8, hx - .86, hz + .8); rail(mt, hx + .86, hz - .8, hx + .86, hz + .8);
      const sz = hz + (hz > 0 ? -.86 : .86), sg = plane(textTex(['SORTIE'], 256, 96, { bg: '#1a0606', col: '#ff5040', glow: '#ff2010', font: '800 58px Inter', ls: 6 }), .9, .34, { lit: 0, glow: 2.2 }); sg.position.set(hx, 2.4, sz); sg.rotation.y = hz > 0 ? Math.PI : 0; grp.add(sg);
      bev(mt, hx, 2.2, sz + (hz > 0 ? .05 : -.05), 1.0, .4, .08, 0x2a2a2a, .02); mt.box(hx - .3, 2.6, sz + (hz > 0 ? .05 : -.05), .03, CEIL - 2.6, .03, 0x2a2a2a); mt.box(hx + .3, 2.6, sz + (hz > 0 ? .05 : -.05), .03, CEIL - 2.6, .03, 0x2a2a2a); }
    // emergency lamps: caged bulbs on the bin wall
    const lamp = (x, y, z, col = 0xffb468) => { lamps.push([x, y, z, col]); const s = z > 0 ? -1 : 1, zc = z + s * .17; bev(mt, x, y - .22, z + s * .02, .3, .44, .05, 0x2a2a2a, .015); mt.box(x, y + .22, z + s * .02, .05, CEIL - y - .22, .05, 0x3a3a3a); hcyl(mt, x, y + .14, z + s * .1, .03, .16, 0x2a2a2a, 8, 'z');
      mt.cyl(x, y + .1, zc, .09, .06, 0x2a2a2a, 14, .7); gw.sph(x, y, zc, .14, .2, .14, 0xffe0b0); for (let k = 0; k < 6; k++) mt.box(x + Math.cos(k * 1.047) * .1, y - .14, zc + Math.sin(k * 1.047) * .1, .012, .26, .012, 0x1a1a1a); mt.cyl(x, y - .16, zc, .1, .02, 0x1a1a1a, 12); mt.cyl(x, y - .02, zc, .102, .015, 0x1a1a1a, 12); };
    // the stencilled bin numbers and the enamel signs
    const stencil = (s, x, y, z, w = 1, ry = Math.PI) => { const p = plane(textTex([s], 256, 160, { col: 'rgba(20,18,16,.85)', font: '800 120px Inter', wear: 120 }), w, w * .62, { transparent: true, noShadow: true }); p.position.set(x, y, z); p.rotation.y = ry; grp.add(p); };
    const enamel = (lines, x, y, z, w, ry = Math.PI, o = {}) => { const p = plane(textTex(lines, 320, 160, Object.assign({ bg: '#ece4d0', frame: '#a82a20', cols: ['#a82a20', '#2a2420'], fonts: ['800 46px Inter', '700 28px Inter'], wear: 30 }, o)), w, w / 2, { noShadow: true, rough: .4 }); p.position.set(x, y, z); p.rotation.y = ry; grp.add(p); };

    if (f === 0) { // ---------- the top gallery: bin openings in the floor, the tripper on its rails, the watchman's corner
      for (let x = 6; x <= 30; x += 4) { const open = x === 10 || x === 22 || x === 26; cn.box(x, 0, 2.4, 1.8, .22, .25, 0xa8a094); cn.box(x, 0, 4.2, 1.8, .22, .25, 0xa8a094); cn.box(x - .9, 0, 3.3, .25, .22, 1.55, 0xa8a094); cn.box(x + .9, 0, 3.3, .25, .22, 1.55, 0xa8a094);
        if (open) { dk.quad(x, .03, 3.3, 1.55, 1.55, 0x000000); ob(x - 1, 2.2, x + 1, 4.4, .3, false); } else { for (let k = 0; k < 5; k++) wd.box(x, .2, 2.7 + k * .3, 1.6, .06, .26, 0x8a6a4a, (hash(x + k) - .5) * .06); }
        stencil(String(x / 2 + 6), x, 3.2, RZ - .28, .9); }
      mt.box(RX / 2, 0, 5.4, RX, .1, .12, 0x5a5650); mt.box(RX / 2, 0, 6.3, RX, .1, .12, 0x5a5650);/* the tripper's rails */
      // the tripper on its rails: a riveted carriage on four wheels, its housing, the head pulley, the incline, the motor, the spout to the bins
      bev(mt, 14, .2, 5.85, 2.4, .9, 1.3, 0x5a4a3a, .05); for (const x of [13.1, 14.9]) for (const z of [5.4, 6.3]) { hcyl(mt, x, .2, z, .19, .1, 0x2a2826, 18, 'z'); hcyl(mt, x, .2, z, .07, .14, 0x4a4640, 10, 'z'); }
      bev(mt, 14, 1.1, 5.85, 1.6, 1.4, 1.1, 0x6a5a48, .06); for (let y = 1.25; y < 2.5; y += .3) for (let x = 13.3; x < 14.8; x += .25) mt.box(x, y, 5.29, .035, .035, .02, 0x4a3e32);
      mt.box(14, 2.5, 5.85, .5, 1.2, .5, 0x4a4038); hcyl(mt, 14.55, 2.75, 5.85, .3, 1.0, 0x3a3430, 20, 'z'); hcyl(mt, 14.55, 2.75, 5.85, .36, .05, 0x2a2622, 20, 'z');
      mt.boxc(13.55, 2.0, 5.85, 2.1, .08, .9, 0x24221f, 0, 0, .62); hcyl(mt, 15.15, 1.45, 5.3, .22, .55, 0x3a4a3a, 16, 'x'); for (let k = 0; k < 5; k++) hcyl(mt, 15.0 + k * .08, 1.45, 5.3, .25, .02, 0x2a3a2a, 16, 'x');
      hcyl(mt, 15.26, 1.0, 5.85, .2, .03, 0x8a2a20, 18, 'x'); mt.box(15.27, .82, 5.85, .03, .36, .03, 0x8a2a20); mt.cyl(13.2, .3, 5.2, .32, .9, 0x3a3430, 16, .6); ob(12.7, 5.1, 15.3, 6.6, 2.6);
      for (let x = 1; x < RX; x += 2.2) { mt.box(x, 0, 5.4, .08, .5, .08, 0x2a2826); mt.box(x, 0, 6.3, .08, .5, .08, 0x2a2826); }
      for (let x = .6; x < RX; x += 1.1) hcyl(mt, x, .5, 5.85, .05, .96, 0x5a5e62, 10, 'z'); mt.box(RX / 2, .44, 5.37, RX, .12, .04, 0x3a4048); mt.box(RX / 2, .44, 6.33, RX, .12, .04, 0x3a4048);
      mt.box(RX / 2, .55, 5.85, RX, .04, .9, 0x24221f); ob(0, 5.2, 12.7, 6.6, .7); ob(15.3, 5.2, RX, 6.6, .7);/* the gallery belt on its idlers */
      bev(wd, 4.2, .68, 2.2, 1.7, .07, .9, 0x7a5a3a, .02); for (const [a, b] of [[-.78, -.38], [.78, -.38], [-.78, .38], [.78, .38]]) wd.box(4.2 + a, 0, 2.2 + b, .07, .68, .07, 0x5a3a24); wd.box(4.6, .45, 2.2, .7, .22, .8, 0x6a4a30); mt.box(4.6, .53, 1.74, .14, .03, .02, 0x8a7a5a); wd.box(4.2, .3, 2.58, 1.5, .38, .03, 0x5a3a24);
      { const ch = LP({ jitter: .06 }); ch.uvs = 1 / 2; bev(ch, 0, .42, 0, .5, .06, .5, 0x5a3a24, .015); for (const [a, b] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) ch.box(a, 0, b, .045, .42, .045, 0x4a2e1c); ch.box(.22, .48, .25, .045, .55, .045, 0x4a2e1c); ch.box(-.22, .48, .25, .045, .55, .045, 0x4a2e1c); ch.box(0, .8, .25, .5, .14, .03, 0x5a3a24);
        B.chair = new THREE.Mesh(grime(ch.geo(), GIN), M.woodM); B.chair.position.set(3.2, 0, 1.6); grp.add(B.chair); } ob(3.3, 1.7, 5.1, 2.7, .8);/* his desk, his chair (on its own: it moves) */
      bev(mt, 4.7, .75, 2.3, .38, .24, .2, 0x3a2a1c, .03); gw.box(4.62, .83, 2.195, .18, .07, .01, 0xffb060); hcyl(mt, 4.83, .86, 2.195, .025, .03, 0x1a1a1a, 10, 'z'); hcyl(mt, 4.83, .8, 2.195, .025, .03, 0x1a1a1a, 10, 'z'); mt.box(4.7, .99, 2.3, .26, .02, .02, 0x1a1a1a);
      mt.cyl(3.9, .75, 2.2, .07, .26, 0x2a4a3a, 16); mt.cyl(3.9, 1.01, 2.2, .06, .07, 0x8a8a80, 16, .85); mt.cyl(3.98, .75, 2.32, .045, .07, 0x8a8a80, 12, .9);/* a radio, a thermos and its cup */
      for (let i = 0; i < 7; i++) { const x = 8 + (i % 3) * .55, z = -5.8 + (i / 3 | 0) * .7; sack(x, i > 5 ? .4 : 0, z, .5, .4, .7, hash(i) * .3); } ob(7.6, -6.3, 9.8, -4.3, 1);/* flour sacks */
      enamel(['DÉFENSE', 'DE FUMER'], 8, 2.6, RZ - .27, 1.1); enamel(['DANGER', 'FUMIGATION'], 21, 2.2, RZ - .27, 1.1, Math.PI, { bg: '#e8d23a', frame: '#1a1a1a', cols: ['#1a1a1a', '#1a1a1a'] });
      const cal = plane(textTex(['NOVEMBRE', '1958'], 128, 160, { bg: '#e8dcc0', cols: ['#a82a20', '#2a2420'], fonts: ['700 22px Inter', '800 44px Inter'], wear: 40 }), .38, .48, { noShadow: true }); cal.position.set(4.4, 1.9, RZ - .27); cal.rotation.y = Math.PI; grp.add(cal);
      lamp(4, 3.2, RZ - .3); lamp(18, 3.2, RZ - .3); lamp(32, 3.2, RZ - .3);
    }
    if (f === 1) { // ---------- the bin floor: two long belts, the bins' collars, spouts from above, the distributor
      const belt = (z, gap0, gap1) => { for (const [a, b] of [[3, gap0], [gap1, 33]]) { const L = b - a, xm = (a + b) / 2; mt.box(xm, .2, z - .5, L, .12, .08, 0x3a4048); mt.box(xm, .2, z + .5, L, .12, .08, 0x3a4048); mt.box(xm, .75, z - .55, L, .14, .08, 0x46505a); mt.box(xm, .75, z + .55, L, .14, .08, 0x46505a);
          for (let x = a + .3; x < b; x += 1.6) { mt.box(x, 0, z - .5, .08, .9, .08, 0x2e343a); mt.box(x, 0, z + .5, .08, .9, .08, 0x2e343a); mt.box(x, 0, z - .5, .18, .03, .18, 0x24282c); mt.box(x, 0, z + .5, .18, .03, .18, 0x24282c); mt.boxc(x, .45, z, .05, .05, 1.0, 0x2e343a); }
          for (let x = a + .5; x < b - .2; x += .8) hcyl(mt, x, .8, z, .06, 1.0, 0x5a5e62, 12, 'z'); hcyl(mt, a + .25, .3, z, .05, .9, 0x4a4e52, 10, 'z');
          const bt = (B.beltT || (B.beltT = beltTex())).clone(); const bm = new THREE.Mesh(new THREE.PlaneGeometry(L, .9), S.mat({ map: bt, rough: .9 })); bm.material.map.repeat.set(L / 2, 1); bm.rotation.x = -Math.PI / 2; bm.position.set(xm, .86, z); grp.add(bm); B.belts.push(bm);
          ob(a, z - .62, b, z + .62, .95); }
        bev(mt, gap0 - .2, 0, z, .5, 1.1, 1.3, 0x5a3a2a, .04); hcyl(mt, gap0 - .2, .86, z, .34, 1.1, 0x3a3a3a, 20, 'z'); hcyl(mt, gap0 - .2, .86, z, .4, .06, 0x2a2a2a, 20, 'z'); hcyl(mt, gap0 + .25, .55, z - .5, .2, .45, 0x3a4a3a, 16, 'x');
        bev(mt, gap1 + .2, 0, z, .5, 1.1, 1.3, 0x5a3a2a, .04); hcyl(mt, gap1 + .2, .86, z, .3, 1.1, 0x3a3a3a, 20, 'z'); };
      belt(-2.2, 15, 17.4); belt(2.1, 23, 25.4);
      for (let x = 5; x <= 31; x += 4.4) { cn.cyl(x, 0, 5.4, 1.05, .5, 0xa8a094, 32); cn.cyl(x, .5, 5.4, 1.12, .07, 0xb4ac9e, 32); cn.cyl(x, 0, 5.4, 1.12, .1, 0x7a7468, 32); dk.cyl(x, .571, 5.4, .82, .005, 0x050505, 28);
        mt.cyl(x, 1.62, 5.4, .2, .22, 0x4a4640, 14, .62); mt.cyl(x, 1.8, 5.4, .14, 2.8, 0x5a5650, 14); for (const y of [2.4, 3.4, 4.4]) mt.cyl(x, y, 5.4, .19, .06, 0x3a3834, 14); bev(mt, x, 4.6, 5.4, .5, .4, .5, 0x4a4844, .03); mt.box(x + .17, 3.0, 5.4 - .17, .05, .4, .05, 0x8a2a20); ob(x - 1.05, 4.35, x + 1.05, RZ, .6); stencil(String((x - 5) / 4.4 + 7 | 0), x, 2.2, RZ - .28, .8); }
      mt.cyl(19.8, 0, -5.4, .9, 2.6, 0x6a6258, 28); for (const y of [0, .9, 1.8, 2.5]) mt.cyl(19.8, y, -5.4, .95, .1, 0x4a443c, 28); mt.cone(19.8, 2.6, -5.4, .9, .8, 0x5a524a, 28); mt.cyl(19.8, 3.3, -5.4, .22, 1.7, 0x4a4844, 14);
      for (let k = 0; k < 6; k++) { const a = k * 1.047 + .3; mt.cyl(19.8 + Math.cos(a) * 1.25, 2.3, -5.4 + Math.sin(a) * 1.0, .1, 2.7, 0x4a4844, 12); mt.cyl(19.8 + Math.cos(a) * 1.25, 2.25, -5.4 + Math.sin(a) * 1.0, .14, .08, 0x2a2826, 12); }
      bev(mt, 19.8, 1.0, -4.42, .5, .36, .1, 0x2a2a2a, .02); hcyl(mt, 20.25, 1.2, -4.45, .12, .04, 0x8a2a20, 14, 'z'); ob(18.8, -6.4, 20.8, -4.4, 3);/* the distributor */
      enamel(['DÉFENSE', 'DE FUMER'], 12, 2.6, RZ - .27, 1.1); enamel(['BIN', 'No 9'], 13.8, 1.4, RZ - .27, .6, Math.PI, { bg: '#d8d0bc', frame: '#2a2420', cols: ['#2a2420', '#a82a20'] });
      lamp(6, 3.2, RZ - .3); lamp(20, 3.4, RZ - .3); lamp(31, 3.2, RZ - .3);
    }
    if (f === 2) { // ---------- the scale floor: three hopper scales with their dials, garners above, weigh beams
      for (let i = 0; i < 3; i++) { const x = 10 + i * 8; bev(mt, x, 1.2, 0, 3.0, 2.4, 3.0, 0x5c544a, .07); bev(mt, x, 3.6, 0, 3.2, .12, 3.2, 0x4a443c, .03);
        for (const y of [1.25, 3.5]) for (let k = 0; k < 11; k++) { const u = -1.38 + k * .276; mt.box(x + u, y, 1.505, .04, .04, .02, 0x3a342c); mt.box(x + u, y, -1.505, .04, .04, .02, 0x3a342c); mt.box(x + 1.505, y, u, .02, .04, .04, 0x3a342c); mt.box(x - 1.505, y, u, .02, .04, .04, 0x3a342c); }/* rivets */
        for (const u of [-.75, .75]) { mt.box(x + u, 1.2, 1.52, .08, 2.4, .05, 0x4c463e); mt.box(x + u, 1.2, -1.52, .08, 2.4, .05, 0x4c463e); mt.box(x + 1.52, 1.2, u, .05, 2.4, .08, 0x4c463e); mt.box(x - 1.52, 1.2, u, .05, 2.4, .08, 0x4c463e); }/* stiffeners */ for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) mt.box(x + dx, 0, dz, .16, 1.25, .16, 0x3a3630);
        mt.cyl(x, .3, 0, 1.0, .9, 0x4c463e, 4, .25); bev(mt, x, 3.72, 0, 1.8, 1.28, 1.8, 0x7a7266, .05); mt.cyl(x, 3.0, 0, .2, 2.0, 0x4a4440, 14); mt.cyl(x, .18, 0, .26, .14, 0x3a342c, 14);/* the hopper, its legs, its throat, the garner above */
        mt.box(x + 1.7, .9, 1.2, .14, .14, 2.2, 0x2a2826); bev(mt, x + 1.7, 0, 2.1, .3, 1.0, .3, 0x3a3430, .03); mt.box(x + 1.7, 1.0, 2.1, .5, .05, .05, 0x8a7a5a); for (let k = 0; k < 6; k++) mt.box(x + 1.7, .92, .3 + k * .32, .16, .02, .02, 0x8a7a5a); ob(x - 1.6, -1.6, x + 1.9, 2.2, 3.6);
        mt.cyl(x, 2.4 - .06, 1.51, .62, .12, 0x2a2622, 32, 1, Math.PI / 2); mt.cyl(x, 2.4 - .02, 1.47, .7, .04, 0x8a7a5a, 32, 1, Math.PI / 2); const d = plane(dialTex(i + 1), 1.1, 1.1, { noShadow: true, rough: .3 }); d.position.set(x, 2.4, 1.585); grp.add(d); B.dial.push(d);
        const nd = new THREE.Mesh(LP({ jitter: 0 }).box(0, 0, 0, .025, .46, .012, 0x1a1414).box(0, -.08, 0, .06, .06, .014, 0x1a1414).geo(), M.metalM); nd.position.set(x, 2.4, 1.6); grp.add(nd); B.needles.push(nd); }
      for (let x = 4; x < 34; x += 6) { for (const dz of [-.36, 0, .36]) wd.box(x, .14, -6.3 + dz, 1.6, .04, .16, 0x6a4a2a); for (const dx of [-.7, 0, .7]) wd.box(x + dx, 0, -6.3, .1, .14, .9, 0x5a3a24); for (let k = 0; k < 3; k++) for (const dx of [-.36, .36]) sack(x + dx + (hash(x + k) - .5) * .08, .18 + k * .3, -6.3, .68, .3, .8, (hash(x * 3 + k + dx) - .5) * .2); } ob(3, -6.8, 33, -5.85, 1.2, true);
      enamel(['CHARGE MAX', '40 TONNES'], 18, 2.8, RZ - .27, 1.2, Math.PI, { bg: '#d8d0bc', frame: '#2a2420', cols: ['#2a2420', '#a82a20'] }); enamel(['DÉFENSE', 'DE FUMER'], 30, 2.6, RZ - .27, 1.1);
      lamp(7, 3.2, RZ - .3); lamp(16.4, 3.2, -RZ + .45); lamp(29, 3.2, RZ - .3);
    }
    if (f === 3) { // ---------- the ground floor: the rail siding, a boxcar, spouts, sacks, the big door to the canal
      for (let x = .5; x < RX; x += .7) wd.box(x, 0, -3.4, .22, .1, 2.4, 0x4a3a2c); mt.box(RX / 2, .1, -4.1, RX, .14, .08, 0x6a6460); mt.box(RX / 2, .1, -2.7, RX, .14, .08, 0x6a6460);
      const cx = 13, cz = -3.4; mt.box(cx, .9, cz, 12, 3.1, 3.0, 0x6a2a20); mt.box(cx, 4.0, cz, 12.2, .1, 3.1, 0x4a201a); mt.sph(cx, 4.02, cz, 12.1, .3, 3.06, 0x5a241c); mt.box(cx, 4.12, cz, 12, .06, .5, 0x3a1a14);/* the car, its curved roof, the running board */
      for (let x = cx - 5.8; x <= cx + 5.8; x += .6) mt.box(x, .9, cz + 1.51, .05, 3.1, .02, 0x5a2218); mt.box(cx, .9, cz + 1.52, 12, .08, .03, 0x3a1612); mt.box(cx, 3.92, cz + 1.52, 12, .08, .03, 0x3a1612);
      for (let k = 0; k < 8; k++) mt.box(cx + 5.98, 1.1 + k * .35, cz + 1.2, .04, .04, .5, 0xb0a890); mt.box(cx + 5.98, .9, cz + 1.0, .04, 3.1, .04, 0xb0a890); mt.box(cx + 5.98, .9, cz + 1.4, .04, 3.1, .04, 0xb0a890);/* the ladder */
      mt.box(cx, 3.48, cz + 1.56, 4.6, .08, .06, 0x2a2a2a); mt.box(cx, .78, cz + 1.56, 4.6, .08, .06, 0x2a2a2a); for (const x of [cx - 6.15, cx + 6.15]) { mt.box(x, .95, cz, .3, .2, .3, 0x2a2a2a); hcyl(mt, x + Math.sign(x - cx) * .2, 1.05, cz, .1, .25, 0x2a2a2a, 10, 'x'); }/* the door track, the couplers */
      mt.box(cx, .9, cz + 1.53, 2.2, 3.0, .04, 0x5a2218); for (const x of [cx - 4.4, cx + 4.4]) { bev(mt, x, .25, cz, 2.2, .6, 2.6, 0x1a1a1a, .05); for (const dx of [-.6, .6]) for (const s2 of [-1, 1]) { hcyl(mt, x + dx, .42, cz + s2 * 1.22, .42, .1, 0x2a2a2a, 22, 'z'); hcyl(mt, x + dx, .42, cz + s2 * 1.29, .15, .06, 0x4a4a48, 12, 'z'); } mt.box(x, .5, cz + 1.3, 1.5, .1, .06, 0x3a3a38); mt.box(x, .5, cz - 1.3, 1.5, .1, .06, 0x3a3a38); }
      ob(cx - 6.2, cz - 1.6, cx + 6.2, cz + 1.6, 4);
      const cp = plane(textTex(['CANADIAN', 'PACIFIC'], 512, 256, { col: '#efe6d2', font: '800 92px Inter', ls: 4, wear: 160 }), 2.6, 1.3, { transparent: true, noShadow: true }); cp.position.set(cx - 3.2, 2.8, cz + 1.56); grp.add(cp);
      const cn2 = plane(textTex(['CP 271443', 'CAPY 80000'], 512, 256, { col: '#efe6d2', font: '700 60px Inter', wear: 100 }), 1.6, .8, { transparent: true, noShadow: true }); cn2.position.set(cx + 3.6, 1.7, cz + 1.56); grp.add(cn2);
      for (let x = 6; x < 34; x += 6) mt.cyl(x, 2.6, -3.4, .16, 2.4, 0x5a5650, 10);
      const sacks = (x, z, n) => { for (let i = 0; i < n; i++) sack(x + (i % 2) * .62 - .3, .14 + (i / 4 | 0) * .34, z + ((i / 2 | 0) % 2) * .74 - .37, .58, .34, .7, (hash(x * 3 + i) - .5) * .25); for (const dz of [-.6, 0, .6]) wd.box(x, .1, z + dz, 1.4, .04, .3, 0x6a4a2a); for (const dx of [-.62, 0, .62]) wd.box(x + dx, 0, z, .12, .1, 1.6, 0x5a3a24); ob(x - .7, z - .8, x + .7, z + .8, (n / 4 | 0) * .36 + .3); };
      sacks(22, -.6, 12); sacks(27, 3.4, 8); sacks(30, -2.4, 12); sacks(18.5, 2.6, 8); sacks(9, 4.6, 12);
      for (let i = 0; i < 9; i++) cn.sph(5 + hash(i) * 28, 0, -1 + hash(i * 7) * 7, .9 + hash(i * 3), .2, .9 + hash(i * 5), 0xd8c8a0);/* spilled grain */
      // the door: two leaves, a bar, the light under it
      const door = new THREE.Group(); door.position.set(-.05, 0, 0); grp.add(door); B.door = [];
      for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(0, 0, s * 1.1); door.add(piv); const lf = LP({ jitter: .03 }), ir = LP({ jitter: .02 }); lf.uvs = 1 / 2;
        for (let k = 0; k < 6; k++) lf.box(0, 0, -s * (.0917 + k * .1833), .1, 3.4, .178, k % 2 ? 0x5a3a28 : 0x52341f); for (const y of [.35, 1.6, 2.85]) lf.box(.07, y, -s * .55, .05, .18, 1.02, 0x3a2418);
        for (const [y0, y1] of [[.53, 1.6], [1.78, 2.85]]) { const L = Math.hypot(y1 - y0, .9), a = Math.atan2(.9, y1 - y0); lf.boxc(.075, (y0 + y1) / 2, -s * .55, .045, L, .14, 0x3a2418, 0, s * a, 0); }
        for (const y of [.42, 3.0]) { ir.box(.11, y, -s * .5, .02, .07, .9, 0x1c1c1e); ir.cyl(.11, y - .05, -s * .02, .045, .17, 0x1c1c1e, 10); } for (let k = 0; k < 10; k++) ir.ball(.12, .44 + (k % 2) * 2.58, -s * (.15 + (k >> 1) * .17), .018, 0x0e0e10);
        piv.add(lf.mesh(M.woodM), ir.mesh(M.metalM)); B.door.push(piv); }
      mt.box(.05, 1.4, 0, .1, .12, 2.6, 0x2a2a2a); for (const z of [-1.2, 1.2]) { mt.box(.05, 1.34, z, .14, .24, .1, 0x1a1a1a); bev(mt, .02, 0, z * 1.0 + Math.sign(z) * .06, .24, 3.5, .14, 0x3a3a3a, .02); } bev(mt, .02, 3.4, 0, .26, .26, 2.6, 0x3a3a3a, .02);
      const lk = plane(B.redTex, 3, .7, { lit: 0, add: true, noShadow: true }); lk.material.color.set(1.4, .5, .4); lk.rotation.x = -Math.PI / 2; lk.position.set(.4, .02, 0); grp.add(lk); B.leak = lk;
      const sg = plane(textTex(['SORTIE'], 256, 96, { bg: '#1a0606', col: '#ff5040', glow: '#ff2010', font: '800 58px Inter', ls: 6 }), .9, .34, { lit: 0, glow: 2.2 }); sg.position.set(.05, 3.75, 0); sg.rotation.y = Math.PI / 2; grp.add(sg);
      enamel(['ÉLÉVATEUR', 'No 5'], 30, 2.6, RZ - .27, 1.3, Math.PI, { bg: '#1c2a4a', frame: '#e8dcc0', cols: ['#e8dcc0', '#e8b664'] }); enamel(['DÉFENSE', 'DE FUMER'], 6, 2.6, RZ - .27, 1.1);
      lamp(4, 3.2, RZ - .3); lamp(18, 3.2, RZ - .3); lamp(30, 3.2, RZ - .3);
    }
    // the notes, lying where he left them (a pale page with a small glint)
    const notes = []; NOTES.forEach((n, i) => { if (n.f !== f) return; const pg = plane(B.noteT || (B.noteT = noteTex()), .3, .4, { lit: 0, glow: 1.1, noShadow: true }); pg.rotation.set(-Math.PI / 2, 0, .4 + hash(i) * .5); pg.position.set(n.x, .014, n.z); grp.add(pg);
      const fold = plane(B.noteT, .3, .4, { lit: 0, glow: .8, noShadow: true }); fold.rotation.set(-Math.PI / 2 + .25, 0, .4 + hash(i) * .5 + .12); fold.position.set(n.x + .05, .03, n.z - .03); fold.scale.set(.9, .9, 1); grp.add(fold); notes.push(i); });
    for (const [lp, m, o] of [[cn, M.concM, { g: GIN }], [mt, M.metalM, { g: GIN }], [wd, M.woodM, { g: GIN }], [sk, M.sackM, { g: GIN }], [gw, M.glowM, { noShadow: true }], [dk, M.darkM, { noShadow: true }]]) mk2(lp, m, grp, o);
    return { grp, OB, lamps, notes };
  }
  const mk2 = (lp, m, grp, o = {}) => { if (lp.empty) return; const me = new THREE.Mesh(o.g ? grime(lp.geo(), o.g) : lp.geo(), m); if (o.noShadow) me.userData.noShadow = true; grp.add(me); };

  // ---------------------------------------------------------------- outside: the quay, the canal, the silo and its sign, snow
  function buildOutside() { const O = new THREE.Group(); O.visible = false; S.scene.add(O); B.out = O; const M = B.mats;
    const gd = LP({ jitter: .03 }); gd.uvs = 1 / 6; gd.box(30, -.6, -40, 200, .6, 80, 0x8a8478); gd.box(30, -1.6, -.3, 200, 1.6, .6, 0x7a7468); gd.box(30, -.02, -.5, 200, .06, .5, 0x9a948a); mk2(gd, M.floorM, O);
    const cn = LP({ jitter: .05 }); cn.uvs = 1 / 8;
    cn.box(2, 0, -22, 26, 46, 20, 0xb0a898); cn.box(2, 46, -22, 27, .8, 21, 0x8a8478); cn.box(2, 45.2, -22, 26.6, .8, 20.6, 0xc0b8a8); cn.box(-6, 46.8, -26, 6, 4, 6, 0x9a9488); cn.box(-6, 50.8, -26, 6.4, .4, 6.4, 0x8a8478);/* the headhouse, its cornice, the stair tower */
    cn.box(2, 0, -11.8, 26.4, 1.4, .5, 0x8a8478); for (const y of [5.4, 24.6]) cn.box(2, y, -11.85, 26.2, .35, .3, 0xbcb4a4);/* the plinth, the string courses */
    for (let x = -10.6; x < 15; x += 3.2) cn.box(x, 1.4, -11.85, .6, 43.8, .3, 0xb8b0a0);/* pilasters between the window stacks */
    for (let y = 6; y < 44; y += 4.2) for (let x = -9; x < 14; x += 3.2) { cn.box(x, y - 1.35, -11.9, 1.7, .14, .26, 0xc8c0b0); cn.box(x, y + 1.2, -11.93, 1.6, .2, .1, 0x9a9282); }/* sills and lintels */
    for (let i = 0; i < 11; i++) { cn.cyl(20 + i * 6.1, 0, -24, 3.05, 32, 0xb8b0a0, 40); cn.cyl(20 + i * 6.1, 0, -24, 3.12, 1.2, 0x8a8478, 40); } cn.box(50, 32, -24, 64, 3.6, 4.4, 0xa49c90); cn.box(50, 35.6, -24, 64.6, .4, 5, 0x8a8478); cn.box(50, 0, -18.6, 64, 2, 1, 0x9a9488);/* the bins and the gallery on them */
    cn.box(17.6, 32, -24, 5, 3.4, 4, 0xa49c90);/* the gallery's bridge to the headhouse */
    cn.box(-22, 0, -24, 16, 24, 18, 0xa8a090); cn.box(-22, 24, -24, 16.4, .5, 18.4, 0x8a8478); for (let i = 0; i < 4; i++) { cn.cyl(-28 + i * 4.2, 24, -28, 2, 8, 0xa8a090, 24); cn.cyl(-28 + i * 4.2, 32, -28, 2.08, .3, 0x8a8478, 24); }
    cn.box(36, 0, -13.5, 4, 38, 4, 0xb0a898); cn.box(36, 38, -13.5, 5, 3, 5, 0x9a9488); cn.box(36, 41, -13.5, 5.4, .4, 5.4, 0x7a7468);/* a marine tower on the quay */
    mk2(cn, M.concM, O, { g: GOUT });
    const mt = LP({ jitter: .04 }), gw = LP({ jitter: 0 }), dk = LP({ jitter: 0 });
    for (let y = 6; y < 44; y += 4.2) for (let x = -9; x < 14; x += 3.2) { const lit = hash(x * 13 + y * 7) < .1; (lit ? gw : dk).quad(x, y, -11.97, 1.4, 2.4, lit ? 0x3a2a16 : 0x0a0c12, 0); }
    for (let x = 20; x < 82; x += 2.4) dk.quad(x, 33.6, -21.78, 1.2, 1.2, 0x0c0e16, 0);
    dk.quad(4, 1.7, -11.96, 2.4, 3.4, 0x000000, 0); for (let y = 4; y < 36; y += 5) dk.quad(36, y, -11.48, .9, 1.6, 0x0a0c12, 0); dk.quad(17.6, 33.7, -21.98, 3.6, 1.2, 0x0c0e16, 0);
    // the sign's truss and the lamps along the quay
    for (let x = -9; x <= 13; x += 2.2) { mt.box(x, 46.8, -13.4, .14, 7.4, .14, 0x2a2a2e); mt.box(x, 46.8, -15, .1, 7.4, .1, 0x2a2a2e); mt.boxc(x + 1.1, 50.5, -13.4, .06, 3.9, .06, 0x2a2a2e, 0, 0, .52); } mt.box(2, 54, -13.4, 22.4, .14, .14, 0x2a2a2e); mt.box(2, 50.4, -13.4, 22.4, .1, .1, 0x2a2a2e);
    mt.box(2, 49.9, -13.1, 23, .06, .9, 0x2a2a2e); mt.box(2, 49.9, -12.66, 23, .5, .03, 0x2a2a2e);/* the catwalk under the letters */
    mt.boxc(36, 27, -4.3, 1.1, 1.1, 23, 0x4a4a4e, 0, .89, 0); mt.boxc(36, 26.4, -4.3, .2, .2, 23, 0x2a2a2e, 0, .89, 0); mt.box(36, 36, -11.4, .8, 1.2, .3, 0x3a3a3e);/* the marine tower's leg reaching for a ship */
    for (let x = -16; x < 60; x += 14) { mt.cyl(x, 0, -1.4, .07, 4.2, 0x1a1c20, 8); mt.box(x, 4.1, -1.4, .5, .08, .5, 0x1a1c20); gw.sph(x, 3.95, -1.4, .32, .38, .32, 0xffd89a); }
    for (let x = -20; x < 80; x += 7) mt.cyl(x, 0, -.7, .22, .55, 0x1c1c20, 10); for (let x = -30; x < 90; x += 1.8) mt.box(x, 0, -.25, .06, 1.0, .06, 0x2a2c30); mt.box(30, .95, -.25, 120, .06, .08, 0x2a2c30);
    for (let x = -30; x < 90; x += .8) mt.box(x, .0, -6, .14, .04, 1.6, 0x3a3028); mt.box(30, .04, -6.4, 120, .08, .08, 0x5a5650); mt.box(30, .04, -5.6, 120, .08, .08, 0x5a5650);
    mk2(mt, M.metalM, O); mk2(gw, M.glowM, O, { noShadow: true }); mk2(dk, M.darkM, O, { noShadow: true });
    // the letters: FARINE FIVE ROSES, red neon on the roof
    const nt = tex(2048, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 170px Inter'; if (g.letterSpacing !== undefined) g.letterSpacing = '14px';
      const T = 'FARINE FIVE ROSES', y = h / 2 + 8; g.lineJoin = 'round';
      g.shadowColor = '#ff1808'; g.shadowBlur = 48; g.fillStyle = '#e81808'; g.fillText(T, w / 2, y); g.shadowBlur = 16; g.fillStyle = '#ff3a20'; g.fillText(T, w / 2, y);
      g.shadowBlur = 0; g.strokeStyle = 'rgba(120,10,6,.9)'; g.lineWidth = 5; g.strokeText(T, w / 2, y);/* the letter cans' edges */
      g.fillStyle = 'rgba(255,120,96,.9)'; g.fillText(T, w / 2, y - 1); g.strokeStyle = '#ffb09a'; g.lineWidth = 1.6; g.strokeText(T, w / 2, y - 1);/* the tubes, hot along their edges */
    }, false);
    const sign = plane(nt, 24, 3, { lit: 0, add: true, noShadow: true }); sign.material.color.setScalar(1.6); sign.position.set(2, 51.6, -13.3); O.add(sign); B.sign = sign;
    const halo = plane(B.redTex, 34, 9, { lit: 0, add: true, noShadow: true }); halo.material.color.setScalar(.22); halo.position.set(2, 51.6, -13.6); O.add(halo); B.halo = halo;
    // the canal: dark water, the sign and the lamps drawn on it in streaks
    const wm = S.mat({ color: 0x04070c, rough: .12, metal: .4 }); const water = new THREE.Mesh(new THREE.PlaneGeometry(240, 90), wm); water.rotation.x = -Math.PI / 2; water.position.set(30, -1.3, 45); water.userData.noShadow = true; O.add(water);
    const st = tex(64, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { const a = Math.pow(1 - y / h, 1.5) * (.4 + Math.random() * .6); g.fillStyle = `rgba(255,255,255,${a})`; const ww = w * (.2 + Math.random() * .6); g.fillRect(w / 2 - ww / 2, y, ww, 1.5); } });
    st.wrapS = THREE.ClampToEdgeWrapping; B.streak = st; B.streaks = [];
    const streak = (x, w, col, k) => { const p = plane(st, w, 34, { lit: 0, add: true, noShadow: true }); p.material.color.set(col[0] * k, col[1] * k, col[2] * k); p.rotation.x = -Math.PI / 2; p.position.set(x, -1.25, 17); O.add(p); B.streaks.push(p); };
    streak(2, 16, [1, .18, .12], 1.1); for (let x = -16; x < 60; x += 14) streak(x, 1.6, [1, .8, .5], .5);
    // snow
    { const N = 1400, a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
      B.snowU = { uC: { value: new THREE.Vector3() }, uT: { value: 0 }, uScale: { value: 400 }, uCol: { value: new THREE.Color(.9, .92, 1) } };
      const sfs = `uniform vec3 uCol; varying float vB; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uCol * vB * smoothstep(0.5, 0.1, r), 1.0); }`;
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SNOW_VS, fragmentShader: sfs, uniforms: B.snowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; O.add(m); }
  }

  // ---------------------------------------------------------------- modes: inside (one floor) or outside
  function setInside(f) { B.out.visible = false; B.shell.visible = true; B.motes.visible = true; for (let i = 0; i < 4; i++) B.floors[i].grp.visible = i === f;
    const F = FLOORS[f], fl = B.floors[f]; S.fog.near = 5; S.fog.far = 34; S.fog.color.copy(S.lin(0x07080d)); aimSun(RX / 2, 0, 0, [.32, .52, -1], 22, 1.7, 0x8fa6e0); S.hemi.intensity = .34; B.sun.shadow.autoUpdate = false; B.sun.shadow.needsUpdate = true;
    const R = 240, H = 196; B.back.scale.set(R, H, R); B.back.position.set(RX / 2, 1.2 - F.elev * 26 - H * (1 - B.city.horizon), -6);
    B.neonG.visible = true; B.neonG.position.set(RX / 2, 5.6 + F.elev * 1.5, -RZ - 3); B.neonG.scale.set(1, .3, 1); B.neonG.material.color.setScalar(.06 + F.elev * .16); B.neonL.position.set(RX / 2, 6.5, -RZ - 2); B.neonL.userData.base = 1.5 + F.elev * 5; B.neonL.distance = 26;
    B.shaftU.uI.value = .018 + F.elev * .01;
    for (let i = 0; i < 3; i++) { const l = B.lights[i], d = fl.lamps[i]; l.position.set(d[0], d[1] - .1, d[2] + (d[2] > 0 ? -.4 : .4)); l.color.copy(S.lin(d[3])); l.userData.base = 9; l.distance = 15; }
    if (F.hatch) { B.exitL.position.set(F.hatch[0], 1.6, F.hatch[1]); B.exitL.userData.base = 3; } else { B.exitL.position.set(.8, 1.6, 0); B.exitL.userData.base = 4; }
    placeBeacon(); }
  function setOutside() { B.out.visible = true; B.shell.visible = false; B.motes.visible = false; for (const fl of B.floors) fl.grp.visible = false; B.dust.visible = false; B.neonG.visible = false;
    S.fog.near = 40; S.fog.far = 300; S.fog.color.copy(S.lin(0x0c0d1a)); aimSun(6, 0, -6, [-.3, .6, .7], 40, .9, 0x9aa8d8); S.hemi.intensity = .75; B.sun.shadow.autoUpdate = true; if (B.rig) B.rig.visible = false;
    const R = 230, H = 190; B.back.scale.set(R, H, R); B.back.position.set(10, 4 - H * (1 - B.city.horizon), 20);
    B.lights[0].position.set(4, 3, -9); B.lights[0].color.copy(S.lin(0xffb070)); B.lights[0].userData.base = 14; B.lights[0].distance = 16;
    B.lights[1].position.set(2, 48, -10); B.lights[1].color.copy(S.lin(0xff2a20)); B.lights[1].userData.base = 90; B.lights[1].distance = 40;
    B.lights[2].position.set(16, 3.8, -2); B.lights[2].color.copy(S.lin(0xffd89a)); B.lights[2].userData.base = 8; B.lights[2].distance = 14;
    B.exitL.userData.base = 0; B.neonL.position.set(2, 53, -9); B.neonL.userData.base = 60; B.neonL.distance = 30; placeBeacon(); }
  function aimSun(x, y, z, d, size, k, col) { const s = B.sun, c3 = s.shadow.camera; _v.set(...d).normalize(); s.target.position.set(x, y, z); s.position.set(x, y, z).addScaledVector(_v, 60); s.intensity = k; s.color.copy(S.lin(col));
    c3.left = c3.bottom = -size; c3.right = c3.top = size; c3.near = 1; c3.far = 140; c3.updateProjectionMatrix(); s.target.updateMatrixWorld(); s.updateMatrixWorld(); }
  // Place Ville Marie's beacon, standing on the painted tower
  function placeBeacon() { const [fx, fy] = B.city.pvm, th = B.TH[0] + (1 - fx) * B.TH[1], s = B.back.scale, p = B.back.position; const G = B.beaconG; G.position.set(p.x + Math.sin(th) * s.x * .985, p.y + (1 - fy) * s.y, p.z + Math.cos(th) * s.z * .985); G.lookAt(p.x, G.position.y, p.z); B.beacon.scale.set(s.x * .012, s.y * .8, 1); }

  // ---------------------------------------------------------------- play
  function startFloor(f) { st.f = f; st.ft = 0; st.ban = 2.6; const F = FLOORS[f]; P.x = F.start[0]; P.z = F.start[1]; P.yaw = F.start[2]; P.vyaw = 0; P.spd = 0; P.still = 0; P.s = 0; st.read = -1; setInside(f);
    B.aimYaw = P.yaw; Object.assign(E, { on: false, mode: 'off', a: 0, sp: 0, base: 0, vx: 0, vz: 0, t: 0, n: 0, seen: 0, wi: 0, lost: 0, hunt: 0, hunch: 6, wait: F.her === 'stalk' ? 1 : R(6, 9), lag: 9, cfg: F.ent || null });
    B.dust.visible = false; trail.n = 0; crumb(); B.prints.count = 0; pr.i = 0; echo.n = 0; echo.tail = 0; echo.q.fill(0); st.lampsOut = -1; st.scare = 0; st.pass = 0; st.push = 0; st.camK = 0; st.stand = 0; st.echo0 = st.echo1 = st.echo2 = 0; }
  const inBox = (x, z, y, b, m = 0) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && y < b.h + .1;
  function collide() { const r = .36, OB = B.floors[st.f].OB; for (let k = 0; k < 2; k++) for (const b of OB) { if (b.h < .05) continue; const cx = clamp(P.x, b.x0, b.x1), cz = clamp(P.z, b.z0, b.z1), dx = P.x - cx, dz = P.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) { if (d2 > 1e-8) { const d = Math.sqrt(d2), q = (r - d) / d; P.x += dx * q; P.z += dz * q; } else { const l = P.x - b.x0, rr = b.x1 - P.x, t = P.z - b.z0, bo = b.z1 - P.z, m = Math.min(l, rr, t, bo); if (m === l) P.x = b.x0 - r; else if (m === rr) P.x = b.x1 + r; else if (m === t) P.z = b.z0 - r; else P.z = b.z1 + r; } } }
    P.x = clamp(P.x, st.f === 3 && Math.abs(P.z) < 1.2 ? .1 : .4, RX - .4); P.z = clamp(P.z, -RZ + .45, RZ - .45); }
  function nearCover() { for (const b of B.floors[st.f].OB) if (b.cover && b.h > .5 && P.x > b.x0 - .9 && P.x < b.x1 + .9 && P.z > b.z0 - .9 && P.z < b.z1 + .9) return true; return false; }
  const blocked = (x, z) => { if (x < .8 || x > RX - .8 || z < -RZ + .8 || z > RZ - .8) return true; for (const b of B.floors[st.f].OB) if (b.h > .5 && inBox(x, z, 0, b, .3)) return true; return false; };
  // what she can see: a point in front of her eyes (cosine against her heading), a point in the torch's cone (and near enough to be lit)
  const look = (x, z) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1; return (dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / d; };
  const lit = (x, z, far = 15) => { if (!P.has || !P.torch || !B.spD) return false; _q.set(x - B.spP.x, 1.2 - B.spP.y, z - B.spP.z); const d = _q.length(); return d < far && _q.dot(B.spD) / d > .9; };
  function crumb() { if (trail.n >= TR.length) { for (let i = 0; i < TR.length - 100; i++) Object.assign(TR[i], TR[i + 100]); trail.n -= 100; pr.i = Math.max(0, pr.i - 100); } const c = TR[trail.n++]; c.x = P.x; c.z = P.z; c.s = P.s; c.yaw = P.yaw; }
  const atS = s => { for (let i = trail.n - 1; i >= 0; i--) if (TR[i].s <= s) return TR[i]; return TR[0]; };
  // the recordings (CC0, audio/tv/silo and shared): the bins' air, the horror bed, her breath, a heart, doors, metal steps, creaks and thuds
  const REC = ['shared/pant', 'free/drip', 'silo/chair', 'shared/breaker', 'shared/flicker', 'silo/drone', 'silo/breath', 'silo/heart_slow', 'silo/heart_fast', 'silo/stinger', 'silo/door_open', 'silo/door_close', 'silo/step', 'silo/creak', 'silo/thud', 'shared/switch', 'shared/wind', 'silo/blower', 'silo/match', 'silo/whisper', 'silo/whoosh', 'silo/bowed', 'silo/glass', 'shared/chime_d5'];
  const quiet = () => { X.music.stop(); X.loop('silo/drone', null); X.loop('silo/breath', null); };
  function lose(self) { if (st.ph !== 'play') return; st.ph = 'lose'; st.pt = 0; self.overTitle = 'Caught'; st.jolt = 1; E.mode = 'catch'; X.play('silo/stinger', { vol: 1, rate: .85, fb: () => { X.noise(2.4, 2400, .1, 0, 'bandpass', .5, 300); X.tone(220, 2.4, 'sine', .06, 0, 40); } }); quiet(); X.loop('silo_hum', null); }
  function win(self) { st.ph = 'win'; st.pt = 0; self.overTitle = 'Outside'; const bonus = 1000 + Math.max(0, 300 - Math.round(st.t)) * 4; self.score += bonus; X.play('silo/door_open', { vol: .7, rate: .7, fb: () => { X.noise(1.2, 500, .08, 0, 'lowpass'); X.kick(0, .2); } }); quiet(); X.loop('silo_hum', null); X.loop('shared/wind', { vol: .45, xf: 1.2, fb: { noise: true, filter: 900, vol: .03 } }); }
  // a sound placed around her: pan from its bearing (behind is quieter and duller)
  const panOf = (x, z) => { const a = Math.atan2(x - P.x, z - P.z) - P.yaw; return clamp(-Math.sin(a), -1, 1) * .8; };
  const whoosh = (v = .3) => X.play('silo/whoosh', { vol: v, rate: R(.55, .7), gap: .6, fb: () => X.noise(1.4, 1800, .04, 0, 'bandpass', 1, 400) });
  function dissolve(fast) { if (E.mode === 'gone') return; E.mode = 'gone'; E.t = 0; E.a0 = E.a; E.k = fast ? 1.6 : .8; whoosh(fast ? .35 : .18); if (fast) X.play('silo/glass', { vol: .16, rate: R(.8, .95), gap: 2, fb: () => X.noise(1.2, 3000, .02, 0, 'highpass') }); }
  function appear(x, z, mode, base) { E.on = true; B.dust.visible = true; E.x = x; E.z = z; E.vx = E.vz = 0; E.mode = mode; E.t = 0; E.a = 0; E.sp = 0; E.base = base; E.seen = 0; E.n++; }

  const game = { overTitle: '', score: 0,
    init() { if (!S) build(); Object.assign(st, { ended: 0, ph: 'play', pt: 0, t: 0, black: 1, white: 0, found: [], hint: 0, beat: 0, creak: 3, thud: 8, whis: 0, endT: 0, pass: 0, drip: 2, groan: 7, jolt: 0, flash: 0, moved: 0, pant: 0 }); this.score = 0; this.overTitle = '';
      P.has = false; P.torch = false; P.stam = 1; P.tired = false; startFloor(0); st.ban = 0; B.miko.visible = false; B.rig.visible = true; B.chair.position.set(3.2, 0, 1.6); B.chair.rotation.set(0, 0, 0); for (const d of B.door) d.rotation.y = 0;
      X.preload(REC); X.loop('shared/wind', null); X.loop('silo/drone', { vol: .5, xf: 2, fb: { noise: true, filter: 380, vol: .028 } }); X.loop('silo/blower', { id: 'silo_hum', vol: .3, fb: { note: 31, type: 'sine', vol: .022, filter: 220 } }); },
    press(k) { if (st.ph !== 'play') return; if (k === 'Space' && P.has) { P.torch = !P.torch; X.play('shared/switch', { vol: .3, rate: P.torch ? 1 : .85, fb: () => { X.tone(1900, .02, 'square', .025); X.tone(1200, .03, 'square', .02, .03); } }); } },
    step(dt) { st.t += dt; st.ft += dt; st.ban = Math.max(0, st.ban - dt); st.hint = Math.max(0, st.hint - dt); B.time = (B.time || 0) + dt; st.jolt = Math.max(0, st.jolt - dt * 2.5); st.flash = Math.max(0, st.flash - dt * 4);
      if (st.ph === 'play' || st.ph === 'down') X.music.play('silo/music', { vol: .8 });/* (the horror bed; no synth song stands in for it) */
      if (st.ph === 'down') { st.pt += dt; if (st.pt < .7) { st.black = st.pt / .7; if ((st.pt * 7 | 0) !== ((st.pt - dt) * 7 | 0)) X.play('silo/step', { vol: .14, rate: R(.85, .95), fb: () => X.step(.02, true) }); } else if (st.pt < .8) { if (st.f === st.next - 1) { startFloor(st.next); X.play('silo/door_close', { vol: .4, rate: .65 }); } st.black = 1; } else { st.black = Math.max(0, 1 - (st.pt - .8) / .7); if (st.pt > 1.5) st.ph = 'play'; } return; }
      if (st.ph === 'lose') { st.pt += dt; st.white = clamp((st.pt - .35) / 1.1, 0, 1); E.x = lerp(E.x, P.x + Math.sin(P.yaw) * .5, dt * 6); E.z = lerp(E.z, P.z + Math.cos(P.yaw) * .5, dt * 6); E.hunt = 1; E.a = Math.min(1.6, E.a + dt); if (st.pt > 4.2 && !st.ended) { st.ended = 1; K.end(); } return; }
      if (st.ph === 'win') { st.pt += dt; if (st.pt < .9) { for (const d of B.door) d.rotation.y = (d.position.z > 0 ? 1 : -1) * (.18 + st.pt * 1.4); st.black = 0; st.white = st.pt / .9 * .9; P.x = Math.max(.2, P.x - dt * 1.5); }
        else if (!B.out.visible) { setOutside(); st.white = .9; P.x = 4; P.z = -11.2; P.yaw = 0; B.miko.visible = true; E.on = false; B.dust.visible = false; }
        else { st.white = Math.max(0, st.white - dt * .8); P.z = Math.min(-2.6, P.z + dt * 2.6 * clamp(1 - (P.z + 4) / 2, .2, 1)); P.spd = P.z > -2.7 ? 0 : 2.4; P.ph += dt * 9; }
        if (st.pt > 10 && !st.ended) { st.ended = 1; X.loop('shared/wind', null); K.end(); } return; }
      st.ended = 0;
      // the opening: she wakes on the gallery floor
      if (st.black > 0 && st.f === 0 && st.t < 3) st.black = Math.max(0, 1 - st.t / 2); else st.black = Math.max(0, st.black - dt * 2);
      const canMove = !(st.f === 0 && st.t < 1.2), hx = canMove ? K.hx() : 0, hy = canMove ? K.hy() : 0;
      // walking, running (while the breath lasts), turning: brisk, smoothed
      if (P.stam <= 0) P.tired = true; else if (P.stam > .35) P.tired = false;
      P.run = (K.H('ShiftLeft') || K.H('ShiftRight')) && hy < 0 && !P.tired; if (P.run) P.stam = Math.max(0, P.stam - dt / 3.4); else P.stam = Math.min(1, P.stam + dt * (hy === 0 ? .32 : .2));
      P.vyaw = lerp(P.vyaw, -hx * (P.run ? 2.3 : 2.8), 1 - Math.exp(-dt * 12)); P.yaw += P.vyaw * dt;
      const want = hy < 0 ? (P.run ? 5.6 : P.tired ? 2.2 : 3.3) : hy > 0 ? -1.8 : 0; P.spd = lerp(P.spd, want, 1 - Math.exp(-dt * 10));
      const ox = P.x, oz = P.z, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); P.x += fx * P.spd * dt; P.z += fz * P.spd * dt; collide(); P.s += Math.hypot(P.x - ox, P.z - oz); if (P.s - TR[trail.n - 1].s > .6) crumb();
      P.moving = Math.abs(P.spd) > .25 || (Math.abs(P.vyaw) > .3 && canMove); P.still = P.moving ? 0 : P.still + dt;
      const pp = P.ph; P.ph += Math.abs(P.spd) * dt * 2.9; if (Math.floor(pp / Math.PI) !== Math.floor(P.ph / Math.PI) && Math.abs(P.spd) > .3) { X.play('silo/step', { vol: P.run ? .3 : .13, rate: R(.95, 1.1), gap: .12, fb: () => X.step(P.run ? .04 : .016, !P.run) });
        if (echo.n > 0) { echo.n--; echo.tail = 2; const i = echo.q.indexOf(0); if (i >= 0) echo.q[i] = st.t + R(.26, .34); } }
      // the steps that are not hers: a beat behind, and two more after she stops
      if (echo.tail > 0 && echo.n <= 0 && !P.moving && echo.q.every(q => q === 0)) { echo.q[0] = st.t + .45; echo.q[1] = st.t + 1.05; echo.tail = 0; }
      for (let i = 0; i < 4; i++) if (echo.q[i] && st.t >= echo.q[i]) { echo.q[i] = 0; X.play('silo/step', { vol: .1, rate: R(.74, .82), pan: R(-.25, .25), fb: () => X.step(.012, true) }); }
      if (P.stam < .25 && (st.pant -= dt) < 0) { st.pant = .42; X.play('shared/pant', { vol: .16, rate: R(1.02, 1.12), gap: 2.1, fb: () => X.noise(.2, 1300, .018, 0, 'bandpass', 1.4, 900) }); }/* (out of breath: a real man panting, CC0; one take at a time) */
      P.cover = nearCover(); P.hidden = P.still > .8 && (!P.torch || P.cover);
      P.noise = P.hidden ? 0 : P.run ? 13 : Math.abs(P.spd) > .3 ? (P.cover ? 3.4 : 4.6) : 0; P.warm = P.torch ? (P.cover ? 3 : 6.5) : 0;
      // the torch on the floor, the notes, the way down, the door
      if (!P.has && Math.hypot(P.x - 3.6, P.z - .5) < 1.0) { P.has = true; P.torch = true; st.hint = 5; X.play('silo/match', { vol: .35, fb: () => { X.tone(1500, .03, 'square', .03); X.noise(.2, 1200, .03); } }); }
      st.read = -1; for (const i of B.floors[st.f].notes) { const n = NOTES[i]; if (Math.hypot(P.x - n.x, P.z - n.z) < 1.1) { st.read = i; if (!st.found.includes(i)) { st.found.push(i); this.score += 100; X.play('shared/chime_d5', { vol: .2, fb: () => { X.noise(.3, 3200, .04, 0, 'highpass'); X.noise(.2, 2400, .03, .12, 'highpass'); } }); } } }
      st.readA = st.read >= 0 ? Math.min(1, st.readA + dt * 4) : Math.max(0, st.readA - dt * 4);
      const F = FLOORS[st.f]; if (F.hatch && Math.hypot(P.x - F.hatch[0], P.z - F.hatch[1]) < .8) { st.ph = 'down'; st.pt = 0; st.next = st.f + 1; X.play('silo/door_open', { vol: .45, rate: .6, fb: () => { X.noise(.9, 200, .05, 0, 'lowpass'); X.tone(90, .8, 'sawtooth', .012, .2, 60, .2); } }); return; }
      if (st.f === 3 && P.x < .7 && Math.abs(P.z) < 1.2 && hy < 0 && Math.abs(Math.atan2(Math.sin(P.yaw + Math.PI / 2), Math.cos(P.yaw + Math.PI / 2))) < .9) { if (!st.push) X.play('silo/creak', { vol: .4, rate: .5, fb: () => X.noise(1.2, 300, .05, 0, 'bandpass', 2, 160) });/* the big door: heavy, it takes a push */
        st.push = (st.push || 0) + dt; for (const d of B.door) d.rotation.y = (d.position.z > 0 ? 1 : -1) * st.push * .12; if (st.push > 1.5) return win(this); } else if (st.push > 0) { st.push = Math.max(0, st.push - dt * .5); for (const d of B.door) d.rotation.y = (d.position.z > 0 ? 1 : -1) * st.push * .12; }
      director(dt, this); if (st.ph !== 'play') return;
      // the building: drips, far groans of steel, creaks, thuds, her heartbeat when she nears
      if ((st.drip -= dt) < 0) { st.drip = R(1.2, 3.6); const f0 = R(1500, 2600); X.play('free/drip', { vol: .1, rate: R(.75, 1.15), pan: R(-.8, .8), fb: () => { X.tone(f0, .05, 'sine', .016, 0, f0 * .55, .002); X.tone(f0 * .9, .04, 'sine', .006, .16, f0 * .5, .002); X.noise(.04, 4000, .004, 0, 'highpass'); } }); }
      if ((st.groan -= dt) < 0) { st.groan = R(8, 16); X.play('silo/bowed', { vol: .1, rate: R(.32, .45), pan: R(-.9, .9), fb: () => X.tone(R(48, 70), 2.4, 'sawtooth', .008, 0, R(36, 46), .6) }); }
      if ((st.creak -= dt) < 0) { st.creak = R(4, 11); X.play('silo/creak', { vol: .16, rate: R(.6, .9), pan: R(-.8, .8), fb: () => { X.tone(R(60, 110), R(.5, 1.1), 'sawtooth', .01, 0, R(40, 70), .25); X.noise(.6, R(200, 500), .012, .1, 'bandpass', 3); } }); }
      if ((st.thud -= dt) < 0) { st.thud = R(9, 20); X.play('silo/thud', { vol: .26, rate: R(.45, .6), pan: R(-.6, .6), fb: () => { X.kick(0, .1); X.noise(.5, 140, .05, 0, 'lowpass'); } }); }
      const d = E.on && E.a > .05 ? Math.hypot(E.x - P.x, E.z - P.z) : 99; st.prox = E.on ? clamp(1 - (d - 1) / 9, 0, 1) * Math.min(1, E.a * 1.5) * (st.f === 3 ? 1 : .6) : 0;
      if (st.prox > .05 && (st.beat -= dt) < 0) { st.beat = lerp(1.2, .38, st.prox); X.play(st.prox > .55 ? 'silo/heart_fast' : 'silo/heart_slow', { vol: .2 + st.prox * .5, fb: () => { X.tone(58, .14, 'sine', .05 + st.prox * .12); X.tone(52, .12, 'sine', .04 + st.prox * .1, .17); } }); }
      if (st.prox > .35 && (st.whis -= dt) < 0) { st.whis = R(.5, 1.4); X.play('silo/whisper', { vol: .05 + st.prox * .2, rate: R(.85, 1), pan: panOf(E.x, E.z), gap: 1.3, fb: () => X.noise(R(.5, 1.1), R(1600, 3400), .008 + st.prox * .02, 0, 'bandpass', 5, R(700, 1400)) }); }
      X.loop('silo/breath', st.f === 3 && st.prox > .2 ? { vol: .15 + st.prox * .45, xf: 1, fb: { noise: true, filter: 700, vol: .012 } } : null);
      if (E.on && E.mode !== 'gone' && P.hidden && d < 1.3 && !st.pass) { st.pass = 1; whoosh(.3); } if (d > 2.2) st.pass = 0;
      // the machines feel her: the belts creep, the needles climb
      for (const b of B.belts) b.material.map.offset.x -= dt * st.prox * .8;
      B.needles.forEach((n, i) => { const dd = E.on ? Math.hypot(E.x - (10 + i * 8), E.z - 1.6) : 99, k = clamp(1 - dd / 8, 0, 1) * Math.min(1, E.a * 2); n.userData.v = lerp(n.userData.v || 0, k, dt * 3); n.rotation.z = -(-2.36 + .1 + n.userData.v * 4.2 + Math.sin(B.time * 9 + i) * n.userData.v * .12); });
    },
    draw() { if (!S) return; drawScene(); overlay(this); },
    attract(dt) { if (!S) { build(); } if (B.out && !B.out.visible) setOutside(); B.time = (B.time || 0) + dt; const t = B.time;
      B.miko.visible = true; B.rig.visible = false; E.on = false; B.dust.visible = false; P.x = 6; P.z = -2.2; P.yaw = Math.PI; P.spd = 0; P.torch = false; P.has = false;
      S.cam.position.set(14 + Math.sin(t * .05) * 16, 5 + Math.sin(t * .07) * 2, 24 + Math.cos(t * .05) * 4); S.cam.rotation.set(0, 0, 0); _v.set(3, 24, -14); S.cam.lookAt(_v); drawScene(true); },
    exit() { X.loop('silo_hum', null); quiet(); X.loop('shared/wind', null); if (S) { S.free(); S = null; B = null; } },
  };

  // ---------------------------------------------------------------- the director: what the building does to her, floor by floor
  function director(dt, self) { const F = FLOORS[st.f], ft = st.ft;
    // her own figure: in, out, scattering when the light reaches her
    if (E.on) { E.t += dt;
      if (E.mode === 'gone') { E.sp += dt * 2.6 * (E.k || 1); E.a = Math.max(0, E.a0 * (1 - E.t * .9 * (E.k || 1))); if (E.a <= 0) { E.on = false; B.dust.visible = false; E.sp = 0; E.wait = R(5, 9); } }
      else if (E.mode === 'stand' || E.mode === 'stalk') E.a = Math.min(E.mode === 'stand' ? .13 : .45, E.a + dt * .4); }
    if (F.her === 'none') { // ---------- the gallery: nothing to see; her steps answered, a chair moved
      if (P.x > 11 && !st.echo0) { st.echo0 = 1; echo.n = 7; }
      if (P.x > 18 && !st.moved) { const cx = P.x - 6, cz = clamp(P.z, -4, 1.6); if (look(cx, cz) < -.3 && look(3.2, 1.6) < -.2 && !blocked(cx, cz)) { st.moved = 1; B.chair.position.set(cx, 0, cz); B.chair.rotation.set(0, Math.atan2(cx - P.x, cz - P.z), 0); B.sun.shadow.needsUpdate = true;/* (his chair, behind her now, facing her) */
        X.play('silo/creak', { vol: .22, rate: 1.35, pan: panOf(cx, cz), fb: () => X.noise(.7, 420, .05, 0, 'bandpass', 2, 260) }); X.play('silo/chair', { vol: .3, at: .05, pan: panOf(cx, cz), fb: () => X.noise(.6, 380, .03, .05, 'bandpass', 3, 240) }); } } }/* (his chair dragged on the floor, CC0) */
    if (F.her === 'glimpse') { // ---------- the conveyors: a shape at the far end, gone when lit; others at the edge of the light; prints behind
      if (!st.stand && ft > 1.2 && P.x < 30.5) { st.stand = 1; appear(F.stand[0], F.stand[1], 'stand', .05); E.a = 0; }
      if (E.on && E.mode === 'stand') { const d = Math.hypot(E.x - P.x, E.z - P.z); if (lit(E.x, E.z, 12) || d < 6) dissolve(true); else if (look(E.x, E.z) < .2 && E.t > 4 && E.seen) dissolve(false); if (look(E.x, E.z) > .7) E.seen = 1; }
      if (st.stand && !E.on && E.n < 3 && P.moving && (E.wait -= dt) < 0) edge();
      if (ft > 6 && !st.echo1) { st.echo1 = 1; echo.n = 6; }
      prints(); }
    if (F.her === 'edge' || (E.on && E.mode === 'edge')) edgeStep(dt);
    if (F.her === 'stalk') { // ---------- the scale floor: something keeps pace behind her, closer as time goes, gone when she lights it
      if (ft > 2.5 && !E.on && (E.wait -= dt) < 0) { const c = atS(P.s - E.lag); if (P.s > E.lag && look(c.x, c.z) < .1 && !blocked(c.x, c.z)) { appear(c.x, c.z, 'stalk', .03); } else E.wait = .5; }
      if (E.on && E.mode === 'stalk') { E.lag = Math.max(4.2, 9 - ft * .12); const inView = look(E.x, E.z) > .6, d = Math.hypot(E.x - P.x, E.z - P.z);
        if (!inView) { const c = atS(P.s - E.lag); E.vx = lerp(E.vx, (c.x - E.x) * 2, dt * 3); E.vz = lerp(E.vz, (c.z - E.z) * 2, dt * 3); E.x += E.vx * dt; E.z += E.vz * dt; E.seen = 0; }
        else { E.vx = E.vz = 0; E.seen += dt; if (lit(E.x, E.z, 14)) dissolve(true); else if (E.seen > 1.4 || d < 3) dissolve(false); } }
      if (ft > 5 && !st.echo2) { st.echo2 = 1; echo.n = 8; }
      prints(); }
    if (F.her === 'hunt') huntStep(dt, self);
    E.hunt = lerp(E.hunt, E.mode === 'hunt' || E.mode === 'rise' ? 1 : 0, dt * 2); }
  // a figure at the edge of the torch's light, for a moment
  function edge() { const side = Math.random() < .5 ? -1 : 1; for (let k = 0; k < 4; k++) { const a = P.yaw + side * R(.55, .7), r = R(5.5, 8), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (!blocked(x, z)) { appear(x, z, 'edge', .04); E.life = R(.7, 1.1); return; } } E.wait = 1; }
  function edgeStep(dt) { if (!E.on || E.mode !== 'edge') return; E.a = E.t < .2 ? E.t / .2 * .5 : .5; if (E.t > E.life || look(E.x, E.z) > .93) dissolve(lit(E.x, E.z)); }
  // prints, laid on her trail some way back, only where she is not looking
  function prints() { if (st.ft < 4) return; const im = B.prints; while (pr.i < trail.n && im.count < 48) { const c = TR[pr.i]; if (P.s - c.s < 3.2) break; if (look(c.x, c.z) > .3 && Math.hypot(c.x - P.x, c.z - P.z) < 16) break;
      pr.side = -pr.side; const ox = Math.cos(c.yaw) * .16 * pr.side, oz = -Math.sin(c.yaw) * .16 * pr.side; _qt.setFromAxisAngle(_up, c.yaw + Math.PI + (Math.random() - .5) * .2); _v.set(c.x + ox, .012, c.z + oz); _m4.compose(_v, _qt, _sc); im.setMatrixAt(im.count++, _m4); im.instanceMatrix.needsUpdate = true; pr.i++; } }
  // ---------- the ground floor: the lamps go, she is there, then she hunts
  function huntStep(dt, self) { const ft = st.ft;
    if (st.lampsOut < 0 && (P.x < 30 || ft > 12)) { st.lampsOut = 0; st.lo = 0; }
    if (st.lampsOut >= 0 && st.lampsOut < 3 && (st.lo -= dt) < 0) { const order = [0, 1, 2], i = order[st.lampsOut++]; B.lights[i].userData.base = 0; st.lo = .32; X.play('shared/breaker', { vol: .3, rate: R(.9, 1.05), fb: () => X.kick(0, .05) }); X.play('shared/flicker', { vol: .2, at: .04, fb: () => { X.noise(.25, 900, .03, 0, 'bandpass', 2); X.tone(120, .3, 'sawtooth', .01, 0, 50); } });/* (a lamp's breaker, its bulb dying, CC0) */ if (st.lampsOut === 3) st.lo = .5; }
    if (st.lampsOut === 3 && !st.scare && (st.lo -= dt) < 0) { // the one real scare: she rises at the edge of the light
      let placed = false; for (const [a, r] of [[.3, 4.4], [-.3, 4.4], [.5, 3.6], [-.5, 3.6], [0, 5]]) { const x = P.x + Math.sin(P.yaw + a) * r, z = P.z + Math.cos(P.yaw + a) * r; if (!blocked(x, z)) { appear(x, z, 'rise', .18); placed = true; break; } }
      if (!placed) appear(P.x - Math.sin(P.yaw) * 4, P.z - Math.cos(P.yaw) * 4, 'rise', .18);
      st.scare = 1; E.a = .85; E.hunt = 1; E.base = .02; st.jolt = 1; st.flash = 1; X.play('silo/stinger', { vol: .9, fb: () => { X.noise(1.2, 2600, .09, 0, 'bandpass', .6, 400); X.tone(180, 1.2, 'sawtooth', .04, 0, 60); } }); X.play('silo/bowed', { vol: .45, rate: .8 }); }
    if (!E.on) return;
    if (E.mode === 'rise') { E.a = .85; if (E.t > .95) { E.mode = 'hunt'; E.tx = P.x; E.tz = P.z; E.lost = 0; E.base = .08; let bi = 0, bd = 1e9; E.cfg.path.forEach((q, i) => { const dd = Math.hypot(q[0] - E.x, q[1] - E.z); if (dd < bd) { bd = dd; bi = i; } }); E.wi = bi; } return; }
    stepHer(dt); if (Math.hypot(E.x - P.x, E.z - P.z) < .85 && !P.hidden) lose(self); }
  function stepHer(dt) { const C = E.cfg; E.a = Math.min(1, E.a + dt * .5); const d = Math.hypot(E.x - P.x, E.z - P.z);
    const hear = (P.noise > d) || (P.warm > d && !P.hidden);
    if (hear) { if (E.mode !== 'hunt') X.play('silo/bowed', { vol: .4, fb: () => { X.noise(1.0, 600, .05, 0, 'bandpass', 2, 3600); X.tone(110, 1.0, 'sawtooth', .015, 0, 220, .3); } }); E.mode = 'hunt'; E.tx = P.x; E.tz = P.z; E.lost = 0; }
    else if (E.mode === 'hunt') { E.lost += dt; if (Math.hypot(E.x - E.tx, E.z - E.tz) < .5 || E.lost > 4) { E.mode = 'search'; E.wait = 2.6; } }
    else if (E.mode === 'search') { E.wait -= dt; if (E.wait < 0) { E.mode = 'drift'; let bi = 0, bd = 1e9; C.path.forEach((q, i) => { const dd = Math.hypot(q[0] - E.x, q[1] - E.z); if (dd < bd) { bd = dd; bi = i; } }); E.wi = bi; } }
    else if ((E.hunch -= dt) < 0) { E.hunch = R(6, 9); E.mode = 'search'; E.tx = P.x + R(-3, 3); E.tz = clamp(P.z + R(-3, 3), -RZ + 1, RZ - 1); E.wait = 3.5; }/* (a hunch: she drifts toward where Miko is, roughly) */
    let tx, tz, sp; if (E.mode === 'drift') { const q = C.path[E.wi]; tx = q[0]; tz = q[1]; sp = C.ds; if (Math.hypot(tx - E.x, tz - E.z) < .6) E.wi = (E.wi + 1) % C.path.length; }
    else if (E.mode === 'hunt') { tx = E.tx; tz = E.tz; sp = C.hs; } else { tx = E.tx + Math.sin(st.t * 1.3) * .8; tz = E.tz + Math.cos(st.t * 1.1) * .8; sp = 1.3; }
    const dx = tx - E.x, dz = tz - E.z, dd = Math.hypot(dx, dz) || 1, k = 1 - Math.exp(-dt * 2.2); E.vx = lerp(E.vx, dx / dd * sp * Math.min(1, dd * 1.5), k); E.vz = lerp(E.vz, dz / dd * sp * Math.min(1, dd * 1.5), k);
    E.x = clamp(E.x + E.vx * dt, .6, RX - .6); E.z = clamp(E.z + E.vz * dt, -RZ + .6, RZ - .6); }

  function drawScene(attract) { const t = B.time || 0, cv = K.c.canvas, hd = !!K.hd, cap = hd ? 2560 * 1440 : 1280 * 720, kk = Math.min(1, Math.sqrt(cap / (cv.width * cv.height))), ph = Math.max(36, Math.round(cv.height * kk)), scale = ph / (2 * Math.tan(S.cam.fov * Math.PI / 360));
    const out = B.out.visible, cam = S.cam, m = B.miko;
    // Miko herself: only seen outside (the title, the ending)
    if (m.visible) { m.position.set(P.x, 0, P.z); m.rotation.y = P.yaw; m.gait(P.ph, clamp(Math.abs(P.spd) / 2.4, 0, 1)); m.position.y = Math.abs(Math.sin(P.ph)) * .03 * clamp(Math.abs(P.spd) / 2.4, 0, 1); m.scale.set(1, 1, 1); m.rotation.z = 0; m.updateMatrixWorld(); }
    // the camera: her eyes. Waking low and tilted, then a dog's height; a trot's bob, a lean into turns, a jolt when she's there
    if (!attract && out) { const k = clamp((st.pt - 3) / 6, 0, 1), e = k * k * (3 - 2 * k); cam.position.set(lerp(6.2, 17, e), lerp(.9, 6, e), lerp(-1.6, 22, e)); _v.set(lerp(P.x, 2, e), lerp(.7, 30, e), lerp(P.z - 1, -14, e)); cam.rotation.set(0, 0, 0); cam.lookAt(_v); }
    else if (!attract) { const wk = st.f === 0 ? clamp((st.t - .2) / 1.8, 0, 1) : 1, e = wk * wk * (3 - 2 * wk), amp = clamp(Math.abs(P.spd) / 3.3, 0, 1.4), j = st.jolt * st.jolt;
      let yaw = P.yaw, pitch = lerp(-.32, -.035, e) + Math.sin(P.ph * 2) * .01 * amp; const roll = (1 - e) * .55 + Math.sin(P.ph) * .014 * amp - P.vyaw * .016;
      if (st.ph === 'lose') { const a = Math.atan2(E.x - P.x, E.z - P.z); let da = a - P.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); P.yaw += da * Math.min(1, K.dt * 8); yaw = P.yaw; pitch = lerp(pitch, .25, clamp(st.pt * 2, 0, 1)); }
      cam.position.set(P.x + (Math.random() - .5) * j * .06, lerp(.24, EYE, e) + Math.sin(P.ph * 2) * .024 * amp + (Math.random() - .5) * j * .05, P.z + (Math.random() - .5) * j * .06);
      cam.rotation.set(pitch + (Math.random() - .5) * j * .05, yaw + Math.PI + (Math.random() - .5) * j * .06, roll, 'YXZ'); }
    cam.updateMatrixWorld(true);
    // the torch: on the floor where he left it, or in her mouth (its aim lags a little behind her head)
    const T = B.torchM, spot = B.spot, rig = B.rig; rig.visible = !attract && !out; B.rigTorch.visible = P.has;
    let da = P.yaw - (B.aimYaw ?? P.yaw); da = Math.atan2(Math.sin(da), Math.cos(da)); B.aimYaw = P.yaw - da * Math.exp(-K.dt * 11); rig.rotation.set(0, -da * Math.exp(-K.dt * 11), 0);
    const amp2 = clamp(Math.abs(P.spd) / 3.3, 0, 1.4); rig.position.set(Math.sin(P.ph) * .01 * amp2, -Math.abs(Math.cos(P.ph)) * .012 * amp2, 0); rig.updateMatrixWorld(true);
    T.visible = !out && !P.has; if (!P.has) { T.position.set(3.6, .06, .5); T.rotation.set(0, Math.atan2(NOTES[0].x - 3.6, NOTES[0].z - .5), 0, 'YXZ'); T.updateMatrixWorld(); }
    const on = !out && !attract && (!P.has || P.torch) && st.ph !== 'lose';
    const fl = on ? (P.has ? .94 + .06 * Math.sin(t * 31) * Math.sin(t * 7.3) - (st.prox > .4 && hash((t * 20) | 0) < st.prox * .25 ? .7 : 0) : 1) : 0;
    if (P.has) { B.rigLens.getWorldPosition(spot.position); _w.set(0, 0, -1).transformDirection(rig.matrixWorld); } else { spot.position.set(0, 0, .22).applyMatrix4(T.matrixWorld); _w.set(0, 0, 1).transformDirection(T.matrixWorld); }
    spot.target.position.copy(spot.position).addScaledVector(_w, 6); spot.target.updateMatrixWorld(); spot.intensity = 75 * fl; spot.angle = P.has ? .5 : .46;
    if (!B.spP) { B.spP = new THREE.Vector3(); B.spD = new THREE.Vector3(); } B.spP.copy(spot.position); B.spD.copy(_w);
    B.beam.visible = on; B.beam.position.copy(spot.position); B.beam.quaternion.setFromUnitVectors(_q.set(0, 0, 1), _w); B.beamU.uT.value = t; B.beamU.uI.value = (P.has ? .05 : .14) * fl; B.lens.visible = on && !P.has; B.rigLens.visible = on;
    B.moteU.uT.value = t; B.moteU.uC.value.copy(cam.position); B.moteU.uTP.value.copy(spot.position); B.moteU.uTD.value.copy(_w); B.moteU.uTorch.value = fl; B.moteU.uScale.value = scale; B.moteU.uWin.value = FLOORS[st.f].elev * .5 + .5;
    // her
    if (E.on && B.dust.visible) { const U = B.dustU; U.uPos.value.set(E.x, 0, E.z); U.uVel.value.set(E.vx * .5, 0, E.vz * .5); U.uT.value = t; U.uA.value = E.a; U.uTP.value.copy(spot.position); U.uTD.value.copy(_w); U.uTorch.value = fl; U.uScale.value = scale; U.uReach.value = E.hunt || 0; U.uYaw.value = Math.atan2(P.x - E.x, P.z - E.z); U.uSp.value = E.sp; U.uBase.value = E.base; }
    if (B.skirt) { const on2 = E.on && B.dust.visible; B.skirt.visible = on2; if (on2) { B.skirt.position.set(E.x - E.vx * .15, .02, E.z - E.vz * .15); B.skirt.rotation.z = t * .1; const k = (E.a || 0) * (.35 + fl * .5) * (1 - clamp(E.sp * .4, 0, 1)); B.skirt.material.color.setRGB(.5 * k, .48 * k, .44 * k); } }
    B.snowU.uT.value = t; B.snowU.uC.value.copy(cam.position); B.snowU.uScale.value = scale;
    // the lamps flicker (harder when she is near), the neon buzzes, the beacon turns
    for (let i = 0; i < 3; i++) { const l = B.lights[i], b = l.userData.base || 0, n = hash(((t * 9) | 0) * 7 + i * 131), q = st.prox * .5; l.intensity = b * (n < .05 + q ? .08 : n < .1 + q ? .5 : .9 + .1 * Math.sin(t * 13 + i)); }
    const buzz = hash(((t * 14) | 0) * 3) < .04 ? .35 : 1; B.neonL.intensity = (B.neonL.userData.base || 0) * buzz; B.exitL.intensity = (B.exitL.userData.base || 0) * (.85 + .15 * Math.sin(t * 3));
    if (B.sign) { B.sign.material.color.setScalar(1.6 * buzz); B.halo.material.color.setScalar(.22 * buzz); } if (out) { B.streak.offset.y = (t * .05) % 1; B.streak.offset.x = Math.sin(t * .7) * .02; }
    B.beacon.rotation.z = Math.sin(t * .45) * 1.1; B.beacon.material.color.setScalar(.35 + .2 * Math.max(0, Math.cos(t * .9)));
    if (B.leak) B.leak.material.color.set(1.4 * buzz, .5 * buzz, .4 * buzz);
    S.draw(K); }

  // ---------------------------------------------------------------- the picture over the 3D: dust, fades, the note, the hud, the endings
  function overlay(self) { const t = B.time || 0;
    if (st.prox > .05 && st.ph === 'play') { for (let i = 0; i < 46; i++) { const x = (hash(i * 3) * LW + t * (10 + hash(i) * 20)) % LW, y = (hash(i * 7) * LH + Math.sin(t * .7 + i) * 12 + t * 6) % LH; c.globalAlpha = st.prox * .5 * (.4 + hash(i * 11) * .6); K.disc(x, y, .5 + hash(i * 5) * 1.1, '#f4ece0'); } c.globalAlpha = 1;
      const g = c.createRadialGradient(LW / 2, LH / 2, LH * .3, LW / 2, LH / 2, LH * .9); g.addColorStop(0, 'rgba(240,232,216,0)'); g.addColorStop(1, `rgba(240,232,216,${st.prox * .22})`); c.fillStyle = g; c.fillRect(0, 0, LW, LH); }
    if ((P.hidden || P.stam < .3) && st.ph === 'play') { const k = P.hidden ? .55 : (.3 - P.stam) * 1.6 * (.75 + .25 * Math.sin(t * 9)); const g = c.createRadialGradient(LW / 2, LH / 2, LH * .35, LW / 2, LH / 2, LH * .95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); c.fillStyle = g; c.fillRect(0, 0, LW, LH); }
    if (st.flash > 0) { c.fillStyle = `rgba(240,234,222,${st.flash * .35})`; c.fillRect(0, 0, LW, LH); }
    if (st.black > 0) { c.fillStyle = `rgba(0,0,0,${st.black})`; c.fillRect(0, 0, LW, LH); }
    if (st.ph === 'lose') { c.fillStyle = `rgba(242,236,224,${st.white})`; c.fillRect(0, 0, LW, LH); for (let i = 0; i < 80; i++) { c.globalAlpha = st.white * .6; K.disc(hash(i * 13) * LW, (hash(i * 17) * LH + st.pt * (8 + hash(i) * 20)) % LH, .6 + hash(i * 3), '#ffffff'); } c.globalAlpha = 1;
      const a = clamp((st.pt - 1.4) / .8, 0, 1); c.globalAlpha = a; K.serif('La Farineuse.', LW / 2, LH / 2 - 4, 20, '#3a3028', 1); c.globalAlpha = clamp((st.pt - 2.2) / .8, 0, 1); K.serif('White, then nothing. The flour settles.', LW / 2, LH / 2 + 16, 9, '#5a4a3a', 1); c.globalAlpha = 1; return; }
    if (st.ph === 'win') { if (st.white > 0) { c.fillStyle = `rgba(255,246,232,${st.white})`; c.fillRect(0, 0, LW, LH); }
      const a = clamp((st.pt - 3.2) / 1, 0, 1), b = clamp((st.pt - 5) / 1, 0, 1); if (a > 0) { const g = c.createLinearGradient(0, LH - 70, 0, LH); g.addColorStop(0, 'rgba(4,5,12,0)'); g.addColorStop(1, `rgba(4,5,12,${a * .8})`); c.fillStyle = g; c.fillRect(0, LH - 70, LW, 70); }
      c.globalAlpha = a; K.serif('Out by the Lachine Canal.', LW / 2, LH - 38, 15, '#f3ead8', 1); c.globalAlpha = b; K.serif('Silo No. 5 has stood empty since 1994. Some nights its top windows go white.', LW / 2, LH - 22, 7.6, 'rgba(243,234,216,.75)', 1); c.globalAlpha = 1; return; }
    // the note
    if (st.readA > 0 && st.read >= 0) drawNote(NOTES[st.read], st.readA);
    else K.banner(FLOORS[st.f].fr, st.ban, FLOORS[st.f].en);
    // the hud: kept small, in the corners
    K.hud(self.score, FLOORS[st.f].en, -1, K.hs.silo); K.caps('NOTES  ' + st.found.length + ' / ' + NOTES.length, LW - 8, 10.5, 5.5, 'rgba(243,234,216,.6)', 2, 2);
    if (P.stam < .99 || P.run) { K.rect(10, LH - 12, 44, 2, 'rgba(243,234,216,.14)'); K.rect(10, LH - 12, 44 * P.stam, 2, P.tired || P.stam < .25 ? '#e8455a' : 'rgba(243,234,216,.7)'); }
    if (st.f === 3) { const nz = P.noise > 10 ? 3 : P.noise > 4 ? 2 : P.noise > 0 ? 1 : 0; for (let i = 0; i < 3; i++) K.rect(10 + i * 4, LH - 20 - i * 2, 2.4, 4 + i * 2, i < nz ? (nz === 3 ? '#e8455a' : 'rgba(243,234,216,.75)') : 'rgba(243,234,216,.14)'); }
    if (P.hidden && st.f === 3) K.caps('HIDDEN', 26, LH - 15, 5.5, 'rgba(243,234,216,.75)', 0, 2);
    if (st.hint > 0 && st.readA <= 0) { c.globalAlpha = Math.min(1, st.hint); K.caps('SPACE  TORCH', LW / 2, LH - 12, 6, 'rgba(243,234,216,.7)', 1, 2); c.globalAlpha = 1; } }
  function drawNote(n, a) { const lh = 11, w = 210, h = 46 + n.lines.length * lh, x = LW / 2 - w / 2, y = (LH - h) / 2 + 6; c.save(); c.globalAlpha = a; c.translate(LW / 2, LH / 2); c.rotate(-.018); c.translate(-LW / 2, -LH / 2 + (1 - a) * 8);
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x + 3, y + 5, w, h); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#e9dfc6'); g.addColorStop(1, '#d6c8a6'); c.fillStyle = g; c.fillRect(x, y, w, h);
    const st2 = c.createRadialGradient(x + w * .8, y + h * .25, 0, x + w * .8, y + h * .25, 26); st2.addColorStop(0, 'rgba(120,80,40,.18)'); st2.addColorStop(1, 'rgba(120,80,40,0)'); c.fillStyle = st2; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(90,60,30,.12)'; c.fillRect(x, y + h * .5, w, .6); for (let yy = y + 30; yy < y + h - 14; yy += lh) c.fillRect(x + 10, yy + 2.5, w - 20, .3);
    K.caps(n.date, x + 14, y + 17, 5.2, '#8a4a2a', 0, 2); n.lines.forEach((s, i) => K.serif(s, x + 14, y + 31 + i * lh, 8, '#2a2018', 0, 400)); K.serif(SIGN, x + w - 14, y + h - 9, 7, '#6a4228', 2, 400); c.restore(); }

  return game; }
