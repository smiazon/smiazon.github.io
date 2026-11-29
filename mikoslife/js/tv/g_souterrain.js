// ============================================================================
//  La Ville Souterraine (Fanal, modern look, stealth): Montréal's underground city after closing time. Miko slipped in through the
//  Guimard entrance at Square-Victoria (a gift from Paris in 1966) and has to reach Place-d'Armes. Three corridors: the station's
//  concourse with its escalator still running, the Ruelle des Fortifications with three slabs of the Berlin Wall and a fountain, and
//  the passage under the Palais des congrès and its coloured glass. Night guards walk set rounds with their torches; their cones are
//  what sees. Pillars, kiosks, shop fronts and the wall slabs block them; a lit shop window makes Miko easier to spot; running is
//  heard. Caught: the corridor starts over. A stopwatch runs the whole way; the score is what is left of 3000 after it.
//  Arrows walk, Shift runs. Built on the first init (or the title's live picture), freed on exit.
// ============================================================================
import { stage, LP, mikoMesh, THREE } from './ps1.js';
import { cityCanvas } from './g_silo_city.js';

const W2 = 5, WH = 3.6, TAU = Math.PI * 2;
const RANGE = 7.2, COS = Math.cos(.42);
const LV = [
  { name: 'Square-Victoria', L: 46, start: [1.6, 1.2], exit: 1.0,
    guards: [{ path: [[14, .6], [31, .6]], pause: 1.6 }, { path: [[40, -2.6], [40, 3.2]], pause: 2.4, spd: .9 }] },
  { name: 'Ruelle des Fortifications', L: 50, start: [1.4, 0], exit: -1.0,
    guards: [{ path: [[13, 3.6], [25, 3.6], [25, -2.4], [13, -2.4]], pause: .8 }, { path: [[30, -3.6], [44, -3.6]], pause: 1.8 }, { path: [[37, 3.4], [37, -1.2]], pause: 2.2, spd: .8 }] },
  { name: "Place-d'Armes", L: 52, start: [1.4, 0], exit: 0,
    guards: [{ path: [[10, -3.2], [10, 3.6]], pause: 1.4, spd: 1.1 }, { path: [[20, 3.4], [34, 3.4], [34, -1.6], [20, -1.6]], pause: .6 }, { path: [[44, -3.4], [44, 3.6], [47, 3.6], [47, -3.4]], pause: 1.0, spd: 1.2 }] },
];
const LORE = [
  [{ x: 2, z: 0, s: 'A Guimard entrance, a gift from Paris in 1966.' }, { x: 9, z: -3, s: 'The escalator runs all night. Nobody rides it.' }, { x: 24, z: -3.4, s: 'RÉSO: the underground city, under the downtown towers.' }],
  [{ x: 3, z: 0, s: 'This lane follows the old city wall, torn down two centuries ago.' }, { x: 19, z: 1.4, s: 'Three slabs of the Berlin Wall, here since 1992.' }, { x: 9, z: -3, s: 'Musiciens du métro. This spot is his tonight.' }, { x: 33, z: 0, s: 'A sea goddess keeps the fountain.' }],
  [{ x: 4, z: -2, s: 'The coloured glass of the Palais des congrès.' }, { x: 27, z: -3, s: 'The floor gets polished every night, whoever walks it.' }, { x: 49, z: 0, s: "Place-d'Armes. The stairs go up to the square." }],
];

const CONE_VS = `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const CONE_FS = `uniform float uI, uT; uniform vec3 uCol; varying vec2 vUv; varying vec3 vN, vV;
void main(){ float f = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.3); float y = clamp(vUv.y, 0.0, 1.0); float a = pow(y, 1.8) * f * uI * (0.85 + 0.15 * sin(y * 30.0 - uT * 2.0)); gl_FragColor = vec4(uCol * a, 1.0); }`;
const SNOW_VS = `attribute vec4 aS; uniform vec3 uC; uniform float uT, uScale; varying float vB;
void main(){ vec3 box = vec3(40.0, 24.0, 40.0); vec3 p = aS.xyz * box + vec3(sin(uT * 0.5 + aS.w * 30.0) * 0.6 + uT * 0.3, -uT * (0.6 + aS.w * 0.5), 0.0);
  p = mod(p - uC + box * 0.5, box) - box * 0.5 + uC; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, (0.05 + aS.w * 0.05) * uScale / -mv.z); vB = 0.5 * smoothstep(0.5, 2.0, -mv.z) * (1.0 - smoothstep(25.0, 40.0, -mv.z)); }`;
const SNOW_FS = `varying float vB; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.9, 0.92, 1.0) * vB * smoothstep(0.5, 0.1, r), 1.0); }`;

export function souterrain(K) { const { c, LW, LH, clamp, lerp, R, hash } = K, X = K.sfx;
  let S = null, B = null;
  const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Vector3();
  const P = { x: 0, z: 0, vx: 0, vz: 0, yaw: Math.PI / 2, ph: 0, run: false, lit: 0 };
  const G = [];/* guards */
  const st = { lv: 0, ph: 'play', pt: 0, t: 0, lt: 0, black: 1, ban: 0, caught: 0, who: -1, lore: -1, loreA: 0, seenLore: {}, hum: 0, train: 6, ended: 0, warn: 0 };

  // ---------------------------------------------------------------- textures
  const tex = (w, h, paint, rep = true) => { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'); paint(g, w, h); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const grain = (g, w, h, k = 14) => { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - .5) * k; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0); };
  const floorTex = () => tex(512, 512, (g, w, h) => { const T = 256; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#8e8a84' : '#a8a298'; g.fillRect(x * T, y * T, T, T);
      for (let i = 0; i < 900; i++) { const v = Math.random(); g.fillStyle = v < .5 ? 'rgba(40,36,32,.35)' : v < .8 ? 'rgba(240,236,228,.35)' : 'rgba(120,90,70,.3)'; g.fillRect(x * T + Math.random() * T, y * T + Math.random() * T, 1 + Math.random() * 2.5, 1 + Math.random() * 2.5); } }
    g.fillStyle = 'rgba(30,28,26,.6)'; g.fillRect(0, 0, w, 2); g.fillRect(0, T, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(T, 0, 2, h); grain(g, w, h, 8); });
  const tileTex = () => tex(256, 256, (g, w, h) => { g.fillStyle = '#5a5650'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 200 + Math.random() * 30 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 20})`; g.fillRect(x + 1.5, y + 1.5, 29, 29); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 2, y + 2, 27, 2); } grain(g, w, h, 10); });
  const stoneTex = () => tex(512, 512, (g, w, h) => { g.fillStyle = '#4a463e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = (y / 64 & 1) * 64; x < w + 64; x += 128) { const v = 150 + Math.random() * 40 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.fillRect(x - 64 + 3, y + 3, 122, 58); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 64 + 3, y + 55, 122, 6); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x - 64 + 3, y + 3, 122, 4); } grain(g, w, h, 22); });
  const shutterTex = (grille) => tex(128, 128, (g, w, h) => { if (!grille) { for (let y = 0; y < h; y += 8) { g.fillStyle = '#7c7e80'; g.fillRect(0, y, w, 8); g.fillStyle = '#9a9c9e'; g.fillRect(0, y, w, 2); g.fillStyle = '#4a4c4e'; g.fillRect(0, y + 7, w, 1); } grain(g, w, h, 12); }
    else { g.clearRect(0, 0, w, h); g.strokeStyle = '#8a8c90'; g.lineWidth = 3; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) { g.fillStyle = '#8a8c90'; g.fillRect(x + 6, y, 3, 16); } } });
  const graffitiTex = () => tex(256, 512, (g, w, h) => { g.fillStyle = '#c8c4b8'; g.fillRect(0, 0, w, h); const C = ['#e83a3a', '#f0c020', '#2a8ae0', '#30b060', '#f07ab0', '#7a4ae0', '#111111', '#ff8a20'];
    for (let i = 0; i < 26; i++) { g.fillStyle = C[i % C.length]; g.globalAlpha = .85; g.beginPath(); const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 60; g.ellipse(x, y, r, r * (.4 + Math.random()), Math.random() * 3, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.lineWidth = 7; for (let i = 0; i < 9; i++) { g.strokeStyle = C[(i * 3) % C.length]; g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); for (let k = 0; k < 4; k++) g.quadraticCurveTo(Math.random() * w, Math.random() * h, Math.random() * w, Math.random() * h); g.stroke(); }
    g.fillStyle = '#ffffff'; g.font = '800 54px Inter'; g.save(); g.translate(40, 300); g.rotate(-.3); g.fillText('FREI', 0, 0); g.restore(); g.fillStyle = '#111'; g.font = '700 30px Inter'; g.fillText('1989', 120, 120);
    g.fillStyle = 'rgba(200,196,184,.0)'; grain(g, w, h, 26); }, false);
  // the shop interiors, one atlas of 4×2 rooms (lit), and the signs, one atlas of 2×10 strips
  const SHOPS = [['Café', 'cafe'], ['Pharmacie', 'pharm'], ['Librairie', 'books'], ['Fleuriste', 'flowers'], ['Chaussures', 'shoes'], ['Bijouterie', 'jewel'], ['Dépanneur', 'dep'], ['Boulangerie', 'bread']];
  function interiorAtlas() { return tex(1024, 512, (g) => { SHOPS.forEach(([n, k], i) => { const x0 = (i % 4) * 256, y0 = (i / 4 | 0) * 256; g.save(); g.beginPath(); g.rect(x0, y0, 256, 256); g.clip();
      const warm = k === 'cafe' || k === 'bread' || k === 'books' || k === 'jewel'; const gr = g.createLinearGradient(0, y0, 0, y0 + 256); gr.addColorStop(0, warm ? '#f6d8a0' : '#e6f0ff'); gr.addColorStop(1, warm ? '#8a5a30' : '#6a7a8a'); g.fillStyle = gr; g.fillRect(x0, y0, 256, 256);
      const rr = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x0 + x, y0 + y, w, h); };
      if (k === 'cafe') { rr(0, 170, 256, 86, '#5a3a24'); for (let j = 0; j < 4; j++) { rr(20 + j * 60, 120, 40, 6, '#3a2418'); rr(36 + j * 60, 126, 6, 50, '#3a2418'); for (let q = 0; q < 2; q++) { rr(18 + j * 60 + q * 22, 96 - q * 4, 18, 4, '#2a1a10'); rr(18 + j * 60 + q * 22, 96, 3, 26, '#2a1a10'); } } rr(10, 30, 236, 8, '#2a1a10'); for (let j = 0; j < 10; j++) rr(16 + j * 23, 14, 12, 16, ['#e8e0d0', '#c84a3a', '#3a6a8a'][j % 3]); }
      else if (k === 'pharm') { for (let s = 0; s < 4; s++) { rr(10, 40 + s * 48, 236, 5, '#ffffff'); for (let j = 0; j < 22; j++) rr(12 + j * 10.5, 22 + s * 48, 8, 18, ['#ffffff', '#4ab0e0', '#e85a6a', '#6ad08a', '#f0e070'][(j + s) % 5]); } }
      else if (k === 'books') { for (let s = 0; s < 5; s++) { rr(6, 46 + s * 44, 244, 6, '#3a2414'); for (let j = 0, x = 8; x < 244; j++) { const bw = 5 + Math.random() * 7; rr(x, 14 + s * 44 + Math.random() * 6, bw, 32, ['#a83a2a', '#2a4a7a', '#e8d8b0', '#3a6a4a', '#d8a030', '#6a3a6a'][(Math.random() * 6) | 0]); x += bw + 1; } } }
      else if (k === 'flowers') { rr(0, 180, 256, 76, '#3a4a2a'); for (let j = 0; j < 70; j++) { const x = Math.random() * 256, y = 90 + Math.random() * 110; g.fillStyle = ['#e83a5a', '#f0d040', '#f6f0ff', '#e870c0', '#ff8a30'][j % 5]; g.beginPath(); g.arc(x0 + x, y0 + y, 5 + Math.random() * 6, 0, TAU); g.fill(); } for (let j = 0; j < 6; j++) rr(10 + j * 42, 190, 30, 40, '#5a3a2a'); }
      else if (k === 'shoes') { for (let s = 0; s < 4; s++) { rr(8, 60 + s * 50, 240, 4, '#d8d8d8'); for (let j = 0; j < 7; j++) { rr(16 + j * 33, 46 + s * 50, 22, 12, ['#2a2a2a', '#8a3a2a', '#d8c8a8', '#3a4a8a'][(j + s) % 4]); rr(16 + j * 33, 40 + s * 50, 8, 8, ['#2a2a2a', '#8a3a2a', '#d8c8a8', '#3a4a8a'][(j + s) % 4]); } } }
      else if (k === 'jewel') { rr(0, 150, 256, 106, '#1a1420'); for (let j = 0; j < 5; j++) { rr(16 + j * 48, 110, 34, 40, '#2a2030'); for (let q = 0; q < 6; q++) { g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(x0 + 22 + j * 48 + Math.random() * 22, y0 + 120 + Math.random() * 20, 1.6, 0, TAU); g.fill(); } } }
      else if (k === 'dep') { for (let s = 0; s < 5; s++) { rr(4, 44 + s * 42, 248, 4, '#d8d8d8'); for (let j = 0; j < 30; j++) rr(6 + j * 8.2, 24 + s * 42, 7, 20, ['#e83a3a', '#2a7ae0', '#f0d020', '#30a060', '#f0f0f0', '#ff8a20'][(j * 7 + s) % 6]); } rr(150, 10, 90, 22, '#e8c020'); }
      else if (k === 'bread') { rr(0, 160, 256, 96, '#6a4a2a'); for (let s = 0; s < 3; s++) { rr(10, 60 + s * 40, 236, 5, '#4a3020'); for (let j = 0; j < 9; j++) { g.fillStyle = ['#c88a4a', '#b0703a', '#d8a060'][j % 3]; g.beginPath(); g.ellipse(x0 + 24 + j * 26, y0 + 50 + s * 40, 11, 7, 0, 0, TAU); g.fill(); } } }
      const vg = g.createRadialGradient(x0 + 128, y0 + 90, 20, x0 + 128, y0 + 128, 190); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = vg; g.fillRect(x0, y0, 256, 256); g.restore(); }); }, false); }
  const SIGNS = ['Café Viger', 'Pharmacie', 'Librairie', 'Fleuriste', 'Chaussures', 'Bijouterie', 'Dépanneur', 'Boulangerie', 'Nettoyeur', 'Tabagie', 'Fromagerie', 'Opticien', 'Papeterie', 'Comptoir', 'Lunetterie', 'Banque'];
  const SFONT = ['italic 500 54px Fraunces, Georgia', '600 44px "Josefin Sans", Inter', 'italic 400 54px Fraunces, Georgia', '600 50px Fredoka, Inter', '700 44px Inter', 'italic 300 56px Fraunces, Georgia', '800 46px Inter', '600 48px Fredoka, Inter'];
  const SCOL = [['#1a1410', '#f0c070'], ['#0c3a20', '#e8fff0'], ['#1a1a24', '#f3ead8'], ['#2a1424', '#ffb0d0'], ['#101418', '#e0e8ff'], ['#140e08', '#e8c88a'], ['#7a1414', '#ffffff'], ['#3a2410', '#ffd8a0']];
  function signAtlas() { return tex(1024, 1024, (g) => { SIGNS.forEach((s, i) => { const x0 = (i % 2) * 512, y0 = (i / 2 | 0) * 102, [bg, fg] = SCOL[i % SCOL.length]; g.fillStyle = bg; g.fillRect(x0, y0, 512, 102); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.strokeRect(x0 + 4, y0 + 4, 504, 94);
      g.font = SFONT[i % SFONT.length]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = fg; g.shadowBlur = 14; g.fillStyle = fg; g.fillText(s, x0 + 256, y0 + 54); g.shadowBlur = 0; }); }, false); }
  const textTex = (lines, w, h, o = {}) => tex(w, h, (g) => { if (o.bg) { g.fillStyle = o.bg; if (o.round) { g.beginPath(); g.roundRect(0, 0, w, h, h * .18); g.fill(); } else g.fillRect(0, 0, w, h); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length, lh = h / (n + .3); lines.forEach((s, i) => { g.font = (o.fonts && o.fonts[i]) || o.font || `800 ${lh * .6}px Inter`; if (g.letterSpacing !== undefined) g.letterSpacing = (o.ls || 0) + 'px'; if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = lh * .3; } g.fillStyle = (o.cols && o.cols[i]) || o.col || '#fff'; g.fillText(s, w / 2, lh * (i + .65)); }); if (o.paint) o.paint(g, w, h); }, false);
  const plane = (t, w, h, o = {}) => { const m = S.mat({ map: t, lit: o.lit ?? 1, transparent: !!o.transparent || !!o.add, add: !!o.add, side: o.side, rough: o.rough, cut: o.cut }); if (o.glow) m.color.setScalar(o.glow); const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); if (o.noShadow) me.userData.noShadow = true; return me; };
  // an atlas batch: quads with their own uv rectangles, merged into one mesh
  function QB() { const P = [], N = [], U = [], C = [];
    return { add(x, y, z, w, h, ry, u0, v0, u1, v1, col = [1, 1, 1], up = false) { const cy = Math.cos(ry), sy = Math.sin(ry), hw = w / 2, hh = h / 2;
        const pts = up ? [[-hw, 0, hh], [hw, 0, hh], [hw, 0, -hh], [-hw, 0, -hh]] : [[-hw, -hh, 0], [hw, -hh, 0], [hw, hh, 0], [-hw, hh, 0]], uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        const nn = up ? [0, 1, 0] : [sy, 0, cy]; for (const k of [0, 1, 2, 0, 2, 3]) { const [px, py, pz] = pts[k]; P.push(x + px * cy + pz * sy, y + py, z - px * sy + pz * cy); N.push(...nn); U.push(...uv[k]); C.push(...col); } },
      mesh(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return new THREE.Mesh(g, m); }, get empty() { return P.length === 0; } }; }
  const glowTex = () => tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
  const streakTex = () => tex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.15, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(4, 0, w - 8, h); }, false);

  // a cylinder lying down (centred, along x or z), a bevelled box (a smaller box on top catches the light)
  const hcyl = (lp, x, y, z, r, L, col, n = 12, ax = 'x') => ax === 'x' ? lp.cyl(x, y - L / 2, z, r, L, col, n, 1, 0, Math.PI / 2) : lp.cyl(x, y - L / 2, z, r, L, col, n, 1, Math.PI / 2, 0);
  const bev = (lp, x, y, z, sx, sy, sz, col, e = .04, ry = 0) => { lp.box(x, y, z, sx, sy - e, sz, col, ry); lp.box(x, y + sy - e, z, sx - e * 2, e, sz - e * 2, col, ry); return lp; };
  // vertex-colour grime: darker at the foot of things (scuffs, the mop's line), a little toward the top
  const grime = (geo, f) => { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } c.needsUpdate = true; return geo; };
  const GFOOT = (x, y) => .7 + .3 * clamp(y / 1.2, 0, 1);
  // ---------------------------------------------------------------- build
  function build() {
    S = stage({ look: 'modern', fog: 0x05060a, sky: 0x05060a, fogN: 16, fogF: 40, fov: 44, far: 600, amb: .3, light: [.2, 1, .35], sun: 0xb0c0e0, shadows: false, bloom: .8, exposure: 1.1, vignette: .5 });
    const sc = S.scene; B = { lv: [], mats: {} };
    S.sun.intensity = .25; S.hemi.intensity = .45;
    const M = B.mats; M.floor = S.mat({ vc: true, map: floorTex(), rough: .22, metal: .1 }); M.tile = S.mat({ vc: true, map: tileTex(), rough: .5 }); M.stone = S.mat({ vc: true, map: stoneTex(), rough: .9 });
    M.paint = S.mat({ vc: true, rough: .7 }); M.metal = S.mat({ vc: true, rough: .35, metal: .5 }); M.glow = S.mat({ vc: true, lit: 0 }); M.glow.color.setScalar(2.6); M.dark = S.mat({ vc: true, lit: 0 });
    M.glass = S.mat({ color: 0xa8c0d8, transparent: true, opacity: .14, rough: .05, side: THREE.DoubleSide });
    M.shut = S.mat({ vc: true, map: shutterTex(false), rough: .45, metal: .4 }); M.grille = S.mat({ vc: true, map: shutterTex(true), rough: .45, metal: .4, cut: .5, side: THREE.DoubleSide });
    M.inside = S.mat({ vc: true, map: interiorAtlas(), lit: 0 }); M.inside.color.setScalar(1.25); M.signs = S.mat({ vc: true, map: signAtlas(), lit: 0 }); M.signs.color.setScalar(1.6);
    B.glowT = glowTex(); B.streakT = streakTex(); M.pool = S.mat({ vc: true, map: B.glowT, add: true }); M.streak = S.mat({ vc: true, map: B.streakT, add: true });
    M.graf = S.mat({ map: graffitiTex(), lit: 0 }); M.graf.color.setScalar(.42);
    // Miko
    B.miko = mikoMesh(S.mat({ vc: true })); sc.add(B.miko);
    // the guards: a body, two legs, an arm with a torch, a spot and a visible cone
    for (let i = 0; i < 3; i++) G.push(makeGuard());
    // lights for the brightest windows of a corridor (moved per corridor)
    B.pts = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(S.lin(0xffd0a0), 0, 9, 1.6); sc.add(l); B.pts.push(l); }
    for (let i = 0; i < 3; i++) B.lv.push(buildLevel(i));
    buildOutside();
    sc.traverse(m => { if (m.isMesh && m.material && m.material.isMeshStandardMaterial && !m.material.transparent && !m.userData.noShadow) { m.castShadow = true; m.receiveShadow = true; } });
  }
  // a night guard: navy uniform jacket and trousers, a cap with its visor and badge, a face, a radio on the belt; the legs and the torch arm swing
  function makeGuard() { const g = new THREE.Group(), M = B.mats, body = LP({ jitter: .02 }), NV = 0x1c2433, NV2 = 0x161c28, SK = 0xc89a78;
    body.sph(0, 1.16, 0, .5, .66, .32, NV).sph(0, 1.42, 0, .56, .2, .32, NV).sph(-.27, 1.42, 0, .2, .2, .22, NV).sph(.27, 1.42, 0, .2, .2, .22, NV)/* torso, shoulders */
      .cyl(0, .82, 0, .23, .14, 0x0c0e12, 16).box(-.17, .86, .2, .1, .1, .03, 0xb0a070)/* the belt, its buckle */.box(.18, .78, .12, .1, .2, .08, 0x0c0c0e).cyl(.2, .98, .12, .008, .14, 0x0c0c0e, 6)/* the radio, its aerial */
      .box(0, 1.0, .155, .02, .5, .01, 0x0c0e14).box(-.15, 1.28, .16, .1, .12, .02, 0xd8b040).box(.15, 1.3, .16, .12, .03, .01, 0x9ab0d0)/* the zip, the badge, the name bar */
      .cyl(0, 1.5, .01, .07, .1, SK, 12).cyl(0, 1.52, .01, .12, .05, 0x9ab0d0, 14)/* the neck, the collar */
      .sph(0, 1.69, 0, .22, .27, .24, SK).sph(0, 1.67, .12, .05, .06, .05, 0xb88a68).sph(-.11, 1.68, 0, .05, .08, .04, 0xb88a68).sph(.11, 1.68, 0, .05, .08, .04, 0xb88a68)/* head, nose, ears */
      .sph(-.05, 1.72, .11, .025, .02, .01, 0x1a1410).sph(.05, 1.72, .11, .025, .02, .01, 0x1a1410)/* eyes */
      .cyl(0, 1.77, 0, .14, .12, NV2, 16).cyl(0, 1.885, 0, .15, .02, 0x0c0e12, 16).sph(0, 1.79, .14, .24, .03, .16, 0x0c0e12).box(0, 1.82, .14, .05, .05, .01, 0xd8b040)/* the cap, its crown, visor and badge */
      .cyl(-.32, .98, 0, .065, .42, NV, 10).sph(-.32, .95, .01, .1, .11, .1, SK);/* the free arm and hand */
    g.add(body.mesh(M.paint)); const leg = LP({ jitter: 0 }).cyl(0, -.86, 0, .085, .86, NV2, 10).sph(0, -.84, .05, .13, .1, .26, 0x0a0a0c).geo(), legs = [];
    for (const x of [-.12, .12]) { const m = new THREE.Mesh(leg, M.paint); m.position.set(x, .9, 0); g.add(m); legs.push(m); }
    const arm = new THREE.Group(); arm.position.set(.3, 1.42, 0); g.add(arm); const al = LP({ jitter: 0 }); al.sph(0, -.06, .1, .13, .14, .26, NV); al.cyl(0, -.24, .24, .055, .32, NV, 10, 1, Math.PI / 2); al.sph(0, -.06, .42, .1, .1, .12, SK);
    al.cyl(0, -.15, .5, .045, .26, 0x1a1a1a, 12, 1, Math.PI / 2).cyl(0, -.055, .6, .062, .07, 0x2a2a2e, 14, 1, Math.PI / 2); arm.add(new THREE.Mesh(al.geo(), M.paint));
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.05, 12), M.glow); lens.position.set(0, -.02, .64); arm.add(lens);
    const spot = new THREE.SpotLight(S.lin(0xfff0d0), 0, 12, .44, .45, 1.2); spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.bias = -.001; spot.shadow.camera.near = .3; spot.shadow.camera.far = 12; S.scene.add(spot, spot.target);
    const cg = new THREE.CylinderGeometry(.05, 3.2, RANGE, 28, 1, true); cg.translate(0, -RANGE / 2, 0); cg.rotateX(-Math.PI / 2); const cu = { uI: { value: .2 }, uT: { value: 0 }, uCol: { value: new THREE.Color(1, .92, .74) } };
    const cone = new THREE.Mesh(cg, new THREE.ShaderMaterial({ vertexShader: CONE_VS, fragmentShader: CONE_FS, uniforms: cu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); cone.frustumCulled = false; S.scene.add(cone);
    g.visible = false; S.scene.add(g); return { g, legs, arm, spot, cone, cu, on: false, x: 0, z: 0, yaw: 0, look: 0, wi: 0, wait: 0, seen: 0, inv: 0, ix: 0, iz: 0, ph: 0, cfg: null }; }

  // ---- one corridor: floor, the far wall of shops (or stone, or glass), the low near wall, pillars, kiosks, its own things; OB the obstacles
  function buildLevel(n) { const D = LV[n], L = D.L, grp = new THREE.Group(); grp.visible = false; S.scene.add(grp); const M = B.mats;
    const fl = LP({ jitter: .02 }), tl = LP({ jitter: .03 }), pt = LP({ jitter: .04 }), mt = LP({ jitter: .03 }), gw = LP({ jitter: 0 }), dk = LP({ jitter: 0 }), st = LP({ jitter: .03 }), sh = LP({ jitter: .02 }), gr = LP({ jitter: .02 });
    fl.uvs = 1 / 1.6; tl.uvs = 1 / 1.2; st.uvs = 1 / 3; sh.uvs = 1 / 1.2; gr.uvs = 1 / 1.2;
    const ins = QB(), sig = QB(), pools = QB(), strk = QB(); const OB = [], ob = (x0, z0, x1, z1, h = 2) => OB.push({ x0, z0, x1, z1, h }); const lights = [], litPools = []; let sigN = 0;
    fl.quad(L / 2, 0, 0, L + 8, W2 * 2 + 2, 0xffffff);
    // the near wall, low (a cutaway), its cap, planters and benches; the two ends
    tl.box(L / 2, 0, W2 + .35, L + 8, .9, .5, 0xd8d0c0); mt.box(L / 2, .9, W2 + .35, L + 8, .06, .56, 0x2a2a2e);
    for (let x = 6; x < L - 3; x += 11) { bev(tl, x, 0, W2 - .3, 2.2, .55, .7, 0xb8b0a0, .03); mt.box(x, .55, W2 - .3, 2.26, .04, .76, 0x2a2a2e); pt.box(x, .5, W2 - .3, 2.0, .06, .5, 0x2a1e16);
      for (let k = 0; k < 9; k++) { const h = hash(n * 50 + x + k); pt.sph(x - .95 + k * .24, .66 + h * .22, W2 - .3 + (hash(k * 7 + x) - .5) * .2, .34 + h * .2, .42 + h * .3, .34, [0x2a5a32, 0x346a3a, 0x24502c][k % 3]); } for (let k = 0; k < 5; k++) pt.sph(x - .8 + hash(k + x * 3) * 1.6, .9 + hash(k * 9) * .2, W2 - .42, .07, .07, .07, [0xe8c040, 0xf0f0e8, 0xe86a8a][k % 3]); ob(x - 1.1, W2 - .65, x + 1.1, W2 + .1, .9); }
    for (let x = 11.5; x < L - 3; x += 11) { for (let k = 0; k < 4; k++) mt.box(x, .42, W2 - .48 + k * .12, 1.8, .045, .09, 0x9a7a52); for (let k = 0; k < 3; k++) mt.boxc(x, .7 + k * .11, W2 - .06, 1.8, .07, .03, 0x9a7a52, 0, -.15, 0);
      for (const dx of [-.8, .8]) { mt.box(x + dx, 0, W2 - .3, .06, .42, .44, 0x2a2a2e); mt.box(x + dx, .42, W2 - .08, .06, .48, .05, 0x2a2a2e); mt.box(x + dx, 0, W2 - .3, .12, .02, .48, 0x1a1a1e); } ob(x - .9, W2 - .55, x + .9, W2, .5); }
    tl.box(-.3, 0, 0, .6, .9, W2 * 2 + 1, 0xd8d0c0); tl.box(L + .3, 0, 0, .6, WH, W2 * 2 + 1, 0xd8d0c0);
    // the far wall's top band (a soffit) and the pillars down the middle
    mt.box(L / 2, WH - .5, -W2 + .1, L + 8, .5, .9, 0x24262c);
    const pil = []; for (let x = 8; x < L - 4; x += 8) { const z = (n === 1 ? 2.2 : 1.6) * (x / 8 % 2 ? 1 : -1) * 0 + (n === 2 ? 1.2 : .6); if (n === 1 && x > 14 && x < 26) continue; tl.box(x, 0, z, .7, WH, .7, 0xe0d8c8); bev(mt, x, 0, z, .78, .16, .78, 0x3a3a3e, .03); mt.box(x, WH - .34, z, .78, .1, .78, 0x3a3a3e); for (const y of [1.2, 2.4]) mt.box(x, y, z, .712, .02, .712, 0x8a8478); ob(x - .35, z - .35, x + .35, z + .35, 3); pil.push([x, z]); }
    // shops along the far wall: lit, shuttered, or lit behind a grille
    const shop = (x0, w, k, mode) => { const xm = x0 + w / 2, zf = -W2; tl.box(x0 + .12, 0, zf + .18, .24, WH - .5, .36, 0x4a4a50); tl.box(x0 + w - .12, 0, zf + .18, .24, WH - .5, .36, 0x4a4a50); mt.box(xm, 2.45, zf + .2, w, .08, .4, 0x2a2a30);
      const iw = w - .5, i = k % 8, u0 = (i % 4) * .25, v1 = 1 - (i / 4 | 0) * .5; if (mode !== 'shut') { ins.add(xm, 1.25, zf - .05, iw, 2.3, 0, u0 + .01, v1 - .5 + .01, u0 + .24, v1 - .01, mode === 'grille' ? [.7, .7, .7] : [1, 1, 1]); }
      else dk.quad(xm, 1.25, zf - .05, iw, 2.3, 0x0a0a0e, 0);
      const si = (sigN++ + n * 5) % SIGNS.length, su = (si % 2) * .5, sv = 1 - (si / 2 | 0) * .0996; sig.add(xm, 2.85, zf + .41, Math.min(w - .4, 2.6), .5, 0, su + .005, sv - .0996 + .004, su + .495, sv - .004, mode === 'shut' ? [.35, .35, .35] : [1, 1, 1]);
      if (mode === 'shut') { sh.box(xm, 0, zf + .05, iw, 2.4, .06, 0xb0b0b4); mt.box(xm, 2.36, zf + .1, iw + .04, .1, .14, 0x5a5a60); mt.box(xm, 0, zf + .1, .3, .04, .06, 0x2a2a2a); } else if (mode === 'grille') { gr.box(xm, 0, zf + .3, iw, 2.4, .02, 0xb0b0b4); mt.box(xm, 2.36, zf + .3, iw + .04, .1, .12, 0x5a5a60); } else { mt.box(xm, 0, zf + .02, iw, .25, .1, 0x2a2a30); }
      if (mode !== 'shut') { const dxm = xm + iw / 2 - .55; for (const u of [xm - iw / 2 + .04, xm - iw / 6, dxm - .45, dxm + .45]) mt.box(u, .25, zf + .03, .05, 2.05, .06, 0x2a2a30); mt.box(xm, 2.05, zf + .03, iw, .05, .06, 0x2a2a30); mt.box(dxm, 1.0, zf + .08, .7, .04, .04, 0x8a8a90); }
      const sw = Math.min(w - .4, 2.6); bev(mt, xm, 2.57, zf + .3, sw + .14, .56, .2, 0x1a1a1e, .02);
      if (mode !== 'shut') { const col = i === 1 || i === 4 ? [.55, .62, .75] : [.85, .6, .35]; pools.add(xm, .02, zf + 1.4, iw * 1.4, 2.6, 0, 0, 0, 1, 1, col, true); strk.add(xm, .025, zf + 1.6, iw * .9, 2.6, 0, 0, 0, 1, 1, col.map(v => v * .5), true); litPools.push([xm, zf + 1.3, iw * .6 + .4]); lights.push([xm, 1.4, zf + 1.1, col]); } };
    // the corridor's character
    if (n === 0) { // Square-Victoria: the stairs down from the Guimard entrance, the escalator, a news kiosk, the way on
      for (let k = 0; k < 8; k++) tl.box(-1.6 - k * .35, 0, -.2 + 0, .36, .2 + k * .2, 2.8, 0xc8c0b0); mt.box(-.1, 0, -1.65, .06, 1, .06, 0x2a5a3a); mt.box(-.1, 0, 1.25, .06, 1, .06, 0x2a5a3a);
      [[3, 3.6, 'shut'], [6.8, 3.2, 'lit', 0]].forEach(([x, w, m, k]) => shop(x, w, k ?? 8, m));
      // the escalator up to the mezzanine, running
      const ex = 11, ez = -3.6; for (const s of [-1, 1]) { bev(mt, ex + 3, 0, ez + s * .7, 7.4, 1.0, .12, 0x2a2a30, .02); gw.box(ex + 3, .96, ez + s * .7, 7.4, .03, .1, 0x3a3a40); hcyl(mt, ex + 3, 1.06, ez + s * .7, .05, 7.4, 0x0c0c0e, 12, 'x'); hcyl(mt, ex - .05, .5, ez + s * .7, .5, .12, 0x2a2a30, 20, 'z'); hcyl(mt, ex - .05, .5, ez + s * .7, .55, .1, 0x0c0c0e, 20, 'z'); }
      mt.box(ex - .3, 0, ez, .5, .03, 1.3, 0xb8a040); for (let k = 0; k < 10; k++) mt.box(ex - .5 + k * .05, .03, ez, .02, .01, 1.2, 0x8a8a90);
      tl.box(ex + 6.8, 0, ez, 1.2, WH, 2.2, 0xcac2b2); dk.quad(ex + 6.15, 2.0, ez, 1.3, 2.4, 0x0c0c12, 0, -Math.PI / 2);
      const est = tex(64, 64, (g, w, h) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = '#5a5a60'; g.fillRect(0, y, w, 3); g.fillStyle = '#e8c020'; g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 4) { g.fillStyle = '#3a3a40'; g.fillRect(x, y + 4, 2, 11); } } });
      est.repeat.set(1, 7); const es = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 7.6), S.mat({ map: est, rough: .4, metal: .5 })); es.position.set(ex + 3, .9, ez); es.rotation.set(-Math.PI / 2, 0, Math.PI / 2); es.rotateX(.32); grp.add(es); B.escT = est;
      ob(ex - .5, ez - .8, ex + 7.4, ez + .8, 1.2);
      [[18.5, 3.4, 'grille', 2], [22.2, 3.2, 'shut'], [25.7, 3.8, 'lit', 6], [29.8, 3.4, 'shut'], [33.5, 3.6, 'lit', 4], [37.4, 3.2, 'grille', 5], [41, 3.6, 'shut']].forEach(([x, w, m, k]) => shop(x, w, k ?? (x | 0), m));
      // a news kiosk, shuttered, and a ticket machine
      bev(mt, 26, 0, 1.2, 2.4, 2.1, 1.5, 0x3a6a9a, .04); sh.box(26, .2, 1.96, 2.2, 1.6, .02, 0xb0b0b4); bev(mt, 26, 2.1, 1.2, 2.6, .12, 1.7, 0x1a2a3a, .03); for (let k = 0; k < 8; k++) mt.boxc(26 - 1.225 + k * .35, 2.02, 2.12, .35, .03, .36, k % 2 ? 0xe8e0d0 : 0x2a5a8a, 0, .45, 0); mt.box(26, 0, 1.2, 2.5, .08, 1.6, 0x1a1a1e);
      for (let k = 0; k < 4; k++) pt.box(24.4 + k * .06, 0, 1.4 + k * .1, .4, .18 + k * .03, .3, 0xe8e4d8, k * .2); ob(24.8, .45, 27.2, 1.95, 2.2);
      bev(mt, 5.5, 0, -4.2, .8, 1.7, .5, 0x3a5a8a, .05); mt.box(5.5, 1.0, -3.95, .6, .55, .02, 0x1a1a1e); gw.box(5.5, 1.06, -3.935, .5, .42, .02, 0x6ab0e0); for (let k = 0; k < 9; k++) mt.box(5.34 + (k % 3) * .08, .72 + (k / 3 | 0) * .07, -3.94, .05, .045, .02, 0xd8d8d8); gw.box(5.66, .74, -3.94, .1, .03, .02, 0x40e060); mt.box(5.5, .3, -3.93, .4, .14, .04, 0x1a1a1e); ob(5.1, -4.5, 5.9, -3.9, 1.7);
    }
    if (n === 1) { // the Ruelle des Fortifications: old stone fronts, a glass roof's moonlight on the floor, the Berlin Wall, the fountain, a busker asleep
      st.box(L / 2, 0, -W2 - .35, L + 8, WH, .5, 0xd0c8b8); for (let x = 2; x < L; x += 5.5) { const lit = hash(x * 3) < .5; st.box(x, 0, -W2 + .05, .5, WH - .5, .3, 0xc8c0b0); (lit ? gw : dk).quad(x + 2.7, 1.4, -W2 - .08, 2.2, 2.0, lit ? 0x4a3018 : 0x0c0c10, 0); mt.box(x + 2.7, .3, -W2 - .05, 2.4, .1, .2, 0x3a3630); mt.box(x + 2.7, .4, -W2 - .06, .06, 2.0, .06, 0x2a2420); mt.box(x + 2.7, 1.4, -W2 - .06, 2.2, .06, .06, 0x2a2420); for (const q of [-1, 1]) mt.box(x + 2.7 + q * .55, .4, -W2 - .06, .04, 2.0, .04, 0x2a2420);
        gw.cyl(x + 2.7, 2.4, -W2 - .1, 1.1, .02, lit ? 0x6a4a28 : 0x141418, 12, 1, Math.PI / 2); if (lit) { pools.add(x + 2.7, .02, -W2 + 1.2, 3.2, 2.4, 0, 0, 0, 1, 1, [.7, .5, .3], true); litPools.push([x + 2.7, -W2 + 1.1, 1.6]); lights.push([x + 2.7, 1.4, -W2 + 1.0, [.85, .6, .35]]); } }
      // the moon through the glass roof, laid on the floor
      const lat = tex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(150,170,230,.5)'; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) g.fillRect(x * 128 + 8, y * 128 + 8, 112, 112); }); lat.repeat.set(L / 3, 3);
      const lm = new THREE.Mesh(new THREE.PlaneGeometry(L, 8), S.mat({ map: lat, add: true })); lm.material.color.setScalar(.12); lm.rotation.set(-Math.PI / 2, 0, -.12); lm.position.set(L / 2, .015, -.4); lm.userData.noShadow = true; grp.add(lm);
      // three slabs of the Berlin Wall
      for (let k = 0; k < 3; k++) { const x = 17.6 + k * 1.24; st.box(x, 0, .2, 1.2, .3, 1.4, 0x9a968c); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 3.3), M.graf); p.position.set(x, 1.95, .62); M.graf.map.repeat.set(1, 1); grp.add(p); st.box(x, .3, .4, 1.2, 3.3, .4, 0xb8b4a8); st.box(x, 3.6, .4, 1.3, .14, .5, 0xa8a49a); }
      ob(16.9, -.5, 21.6, .9, 3.6); const pl = plane(textTex(['MUR DE BERLIN', '1961 · 1989'], 256, 96, { bg: '#2a2a2e', cols: ['#e8dcc0', '#a8a090'], fonts: ['600 28px "Josefin Sans"', '500 24px Inter'], ls: 3 }), .7, .26, { noShadow: true }); pl.position.set(21.95, 1.1, 1.0); pl.rotation.y = .5; grp.add(pl);
      // the fountain and its sea goddess
      const fx = 33, fz = -.6; st.cyl(fx, 0, fz, 2.0, .55, 0xbab2a2, 28); dk.cyl(fx, .5, fz, 1.8, .02, 0x10202a, 28); st.cyl(fx, 0, fz, .45, 1.3, 0xa8a090, 12); st.cyl(fx, 1.3, fz, .7, .14, 0xa8a090, 16);
      st.sph(fx, 2.05, fz, .32, 1.2, .3, 0x5a7a6a, .1).sph(fx, 2.75, fz + .02, .22, .26, .22, 0x5a7a6a).sph(fx + .25, 2.35, fz, .1, .5, .1, 0x5a7a6a, 0, 0, -.8).sph(fx - .1, 1.6, fz + .1, .5, .3, .4, 0x5a7a6a);
      const wt = new THREE.Mesh(new THREE.CircleGeometry(1.78, 28), S.mat({ color: 0x2a4a5a, rough: .05, metal: .6, transparent: true, opacity: .8 })); wt.rotation.x = -Math.PI / 2; wt.position.set(fx, .54, fz); grp.add(wt); B.water = wt; ob(fx - 2, fz - 2, fx + 2, fz + 2, .6);
      pools.add(fx, .03, fz, 6, 6, 0, 0, 0, 1, 1, [.25, .4, .5], true); lights.push([fx, 2.6, fz + 1.2, [.5, .7, .9]]);
      // the busker asleep against the wall, his case open
      const bx = 9.5, bz = -W2 + .7; pt.box(bx, 0, bz, .62, .12, .56, 0x4a2a24).sph(bx, .3, bz, .6, .4, .5, 0x3a3a48).sph(bx, .74, bz - .05, .52, .66, .42, 0x6a3a2a).sph(bx, .62, bz + .05, .5, .1, .4, 0x2a1a14)/* the folded blanket, his seat, his coat and belt */
        .sph(bx + .06, 1.14, bz + .02, .26, .29, .26, 0xb08a68, 0, 0, .5).sph(bx + .1, 1.06, bz + .1, .2, .16, .14, 0x5a4a3a, 0, 0, .5).cyl(bx + .03, 1.2, bz + .02, .15, .16, 0x8a2a2a, 14, .7).sph(bx + .03, 1.38, bz + .02, .08, .08, .08, 0xe8e0d0)/* head, beard, tuque, pompom */
        .sph(bx + .2, .5, bz + .36, .22, .18, .58, 0x3a3a48).sph(bx - .2, .5, bz + .36, .22, .18, .58, 0x3a3a48).sph(bx + .2, .44, bz + .7, .16, .14, .26, 0x1a1414).sph(bx - .2, .44, bz + .7, .16, .14, .26, 0x1a1414)/* legs, boots */
        .sph(bx + .28, .74, bz + .2, .14, .14, .14, 0xb08a68).sph(bx - .26, .72, bz + .18, .14, .14, .14, 0xb08a68);/* his hands in his lap */
      pt.sph(bx - .72, .5, bz + .1, .46, .62, .16, 0x9a6a32, 0, 0, .3).sph(bx - .78, .74, bz + .1, .34, .42, .15, 0x9a6a32, 0, 0, .3).cyl(bx - .74, .6, bz + .19, .07, .01, 0x1a1008, 14, 1, Math.PI / 2).box(bx - .6, .85, bz + .1, .07, .78, .04, 0x3a2414, 0, 0, .3).box(bx - .43, 1.55, bz + .1, .09, .16, .05, 0x2a1a10, 0, 0, .3);
      mt.box(bx + 1.2, 0, bz + .5, 1.1, .12, .42, 0x1a1a1e); pt.box(bx + 1.2, .02, bz + .5, 1.0, .1, .36, 0x8a2a3a); for (let k = 0; k < 9; k++) gw.cyl(bx + .8 + hash(k) * .8, .13, bz + .38 + hash(k * 3) * .24, .03, .01, 0xffe0a0, 8);
      ob(bx - 1.1, bz - .5, bx + 1.8, bz + .8, 1.2); const ly = plane(textTex(['MUSICIENS', 'DU MÉTRO'], 160, 128, { bg: '#1a2a5a', cols: ['#ffffff', '#ffffff'], fonts: ['700 26px "Josefin Sans"', '700 26px "Josefin Sans"'], paint: (g) => { g.strokeStyle = '#f0c040'; g.lineWidth = 4; g.beginPath(); g.arc(80, 100, 14, Math.PI, 0); g.stroke(); } }), .5, .4, { noShadow: true }); ly.position.set(bx, 2.0, -W2 + .02); grp.add(ly);
    }
    if (n === 2) { // under the Palais des congrès: the coloured glass, the cleaner and the polisher, the way up to Place-d'Armes
      tl.box(L / 2, 0, -W2 - .3, L + 8, WH, .4, 0xc8c0b0); const COL = [0xe8507a, 0xf0d040, 0x50c070, 0x4a80e0, 0xf08a30, 0xa050d0];
      for (let x = 1; x < 22; x += 1.1) for (let y = 0; y < 3; y++) { const k = (hash(x * 7 + y * 13) * 6) | 0; gw.quad(x + .55, .5 + y * 1.0, -W2 - .08, 1.0, .9, COL[k], 0); }
      for (let x = 1; x <= 23; x += 1.1) mt.box(x, 0, -W2 - .05, .06, WH - .5, .08, 0x1a1a1e); for (let y = 0; y <= 3; y++) mt.box(12, .05 + y * 1.0, -W2 - .05, 22, .05, .08, 0x1a1a1e);
      for (let x = 1.6; x < 22; x += 2.2) { const k = (hash(x * 5) * 6) | 0, col = new THREE.Color(COL[k]); pools.add(x + .6, .02, -W2 + 1.8, 2.0, 3.2, -.25, 0, 0, 1, 1, [col.r * .5, col.g * .5, col.b * .5], true); }
      lights.push([6, 1.6, -W2 + 1, [1, .4, .6]]); lights.push([16, 1.6, -W2 + 1, [.4, .7, 1]]);
      [[24, 3.4, 'grille', 7], [27.8, 3.2, 'shut'], [31.4, 3.8, 'lit', 3], [35.6, 3.4, 'shut'], [39.4, 3.2, 'lit', 1], [43, 3.6, 'shut']].forEach(([x, w, m, k]) => shop(x, w, k ?? 10, m));
      // the wet floor sign
      const ws = plane(textTex(['ATTENTION', 'PLANCHER', 'MOUILLÉ'], 128, 160, { bg: '#f0c818', cols: ['#1a1a1a', '#1a1a1a', '#1a1a1a'], fonts: ['800 22px Inter', '700 20px Inter', '700 20px Inter'] }), .42, .56, { noShadow: true, side: THREE.DoubleSide }); ws.position.set(26.4, .32, 2.2); ws.rotation.set(-.25, -.3, 0); grp.add(ws);
      // the way up: stairs to the square
      for (let k = 0; k < 9; k++) tl.box(L + .9 + k * .35, 0, 0, .36, .2 + k * .2, 3.2, 0xc8c0b0);
    }
    // the exit: a lit archway with a RÉSO sign and the métro's arrow
    const exz = D.exit; dk.quad(L - .02, 1.3, exz, 2.6, 2.6, 0x000000, 0, -Math.PI / 2); if (n < 2) gw.quad(L - .04, 1.3, exz, 2.2, 2.2, 0x3a4a6a, 0, -Math.PI / 2);
    const reso = plane(textTex(['RÉSO'], 256, 96, { bg: '#1c3aa0', round: true, col: '#ffffff', font: '800 62px Inter', ls: 4, paint: (g) => { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(214, 34); g.lineTo(238, 48); g.lineTo(214, 62); g.fill(); } }), 1.0, .38, { lit: 0, glow: 1.4, noShadow: true });
    reso.position.set(L - 1.4, 3.0, -W2 + .58); grp.add(reso);
    const dest = plane(textTex([n === 0 ? 'Centre de commerce mondial' : n === 1 ? "Place-d'Armes" : "Sortie Place-d'Armes"], 512, 64, { bg: '#10183a', col: '#ffffff', font: '600 34px "Josefin Sans", Inter', ls: 2 }), 2.2, .28, { lit: 0, glow: 1.2, noShadow: true }); dest.position.set(L - 3.2, 2.66, -W2 + .58); grp.add(dest);
    const met = plane(textTex([''], 128, 128, { paint: (g) => { g.fillStyle = '#1c3aa0'; g.beginPath(); g.arc(64, 64, 60, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 102); g.lineTo(98, 52); g.lineTo(76, 52); g.lineTo(76, 24); g.lineTo(52, 24); g.lineTo(52, 52); g.lineTo(30, 52); g.closePath(); g.fill(); } }), .5, .5, { lit: 0, glow: 1.5, transparent: true, noShadow: true });
    met.position.set(n === 0 ? 1.6 : L - 5, 2.9, -W2 + .58); grp.add(met);
    const reso2 = reso.clone(); reso2.position.set(L * .45, 2.5, -1.8); grp.add(reso2); mt.box(L * .45, 2.69, -1.8, .03, 1.0, .03, 0x2a2a2e);
    // ceiling lights at night: a few pools down the middle
    for (let x = 4; x < L; x += 7) pools.add(x, .018, 1.2, 4.4, 3.2, 0, 0, 0, 1, 1, [.16, .18, .22], true);
    // merge
    const add = (lp, m, o = {}) => { if (lp.empty) return; const me = new THREE.Mesh(o.g ? grime(lp.geo(), o.g) : lp.geo(), m); if (o.ns) me.userData.noShadow = true; grp.add(me); return me; };
    add(fl, M.floor); add(tl, M.tile, { g: GFOOT }); add(pt, M.paint, { g: GFOOT }); add(mt, M.metal, { g: GFOOT }); add(gw, M.glow, { ns: 1 }); add(dk, M.dark, { ns: 1 }); add(st, M.stone, { g: GFOOT }); add(sh, M.shut); add(gr, M.grille, { ns: 1 });
    for (const [q, m] of [[ins, M.inside], [sig, M.signs], [pools, M.pool], [strk, M.streak]]) if (!q.empty) { const me = q.mesh(m); me.userData.noShadow = true; grp.add(me); }
    return { grp, OB, lights, litPools, pil }; }

  // ---------------------------------------------------------------- outside: the Guimard entrance (title) and Place d'Armes (the ending)
  function buildOutside() { const M = B.mats, sc = S.scene;
    const city = cityCanvas(2048, 640, 9), ct = new THREE.CanvasTexture(city.canvas); ct.colorSpace = THREE.SRGBColorSpace; ct.repeat.x = -1; ct.offset.x = 1;
    const cg = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true, Math.PI - 1.4, 2.8); cg.translate(0, .5, 0); const cm = new THREE.MeshBasicMaterial({ map: ct, side: THREE.BackSide, fog: false }); cm.color.setScalar(1.2);
    B.back = new THREE.Mesh(cg, cm); B.back.userData.noShadow = true; B.back.visible = false; sc.add(B.back); B.city = city;
    // -- the Guimard at Square-Victoria: the stair well, its balustrade, the two stems, the amber lamps and the METROPOLITAIN sign
    const O = new THREE.Group(); O.visible = false; sc.add(O); B.gui = O; const green = 0x2e5240;
    const gd = LP({ jitter: .03 }); gd.uvs = 1 / 2; gd.box(0, -.4, -6, 60, .4, 60, 0x8a8a86); dk_(gd); const gm = gd.mesh(M.floor); O.add(gm);
    const ir = LP({ jitter: .02 }); const hw = 1.25, l0 = -1.2, l1 = 4; for (let k = 0; k < 10; k++) ir.box(0, -.2 - k * .3, l0 + .5 + k * .35, hw * 2 - .1, .3, .35, 0x9a948a);
    for (const s of [-1, 1]) { ir.box(s * hw, 0, (l0 + l1) / 2, .06, .95, l1 - l0, green); ir.box(s * hw, .95, (l0 + l1) / 2, .1, .06, l1 - l0, green); for (let z = l0; z <= l1; z += .5) ir.box(s * hw, 0, z, .08, 1.0, .08, green); }
    ir.box(0, 0, l1, hw * 2, .95, .06, green); ir.box(0, .95, l1, hw * 2 + .1, .06, .1, green);
    O.add(ir.mesh(S.mat({ vc: true, rough: .5, metal: .3 })));
    const pan = tex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#3a6a50'; g.lineWidth = 7; g.lineCap = 'round'; for (let k = 0; k < 4; k++) { const x = 32 + k * 64; g.beginPath(); g.moveTo(x, h); g.bezierCurveTo(x - 30, 70, x + 30, 40, x, 12); g.stroke(); g.beginPath(); g.moveTo(x, h); g.bezierCurveTo(x + 26, 80, x - 20, 50, x + 18, 24); g.stroke(); g.beginPath(); g.arc(x, 14, 9, 0, TAU); g.stroke(); } });
    pan.repeat.set(1, 1); const pm = S.mat({ map: pan, cut: .4, side: THREE.DoubleSide, rough: .5, metal: .3 }); for (const s of [-1, 1]) for (let z = l0; z < l1 - .1; z += 1.04) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .7), pm); p.position.set(s * hw, .5, z + .52); p.rotation.y = Math.PI / 2; O.add(p); }
    { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .7), pm); p.position.set(0, .5, l1); O.add(p); }
    const stemM = S.mat({ color: green, rough: .45, metal: .35 }); B.lampG = [];
    for (const s of [-1, 1]) { const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(s * hw, 0, l0), new THREE.Vector3(s * hw * 1.02, 1.6, l0 - .05), new THREE.Vector3(s * hw * .98, 3.0, l0 - .1), new THREE.Vector3(s * hw * .8, 3.75, l0 - .12), new THREE.Vector3(s * hw * .55, 3.85, l0 - .1)]);
      O.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .055, 8), stemM)); const lmp = new THREE.Mesh(new THREE.SphereGeometry(.17, 16, 12), S.mat({ color: 0xffa040, lit: 0 })); lmp.material.color.set(3.2, 1.2, .3); lmp.scale.set(.85, 1.25, .85); lmp.position.set(s * hw * .52, 3.68, l0 - .1); O.add(lmp); B.lampG.push(lmp); }
    const sg = plane(textTex(['METROPOLITAIN'], 512, 96, { bg: '#24402c', col: '#f0d878', font: 'italic 600 58px Fraunces, Georgia', ls: 3 }), 2.1, .38, { rough: .5 }); sg.position.set(0, 3.05, l0 - .08); O.add(sg);
    const sgb = sg.clone(); sgb.rotation.y = Math.PI; sgb.position.z = l0 - .12; O.add(sgb);
    const fr = LP({ jitter: 0 }); fr.box(0, 2.82, l0 - .1, 2.3, .06, .08, green).box(0, 3.26, l0 - .1, 2.3, .06, .08, green); O.add(fr.mesh(stemM));
    // the square: bare trees, lamps, the Tour de la Bourse's dark mass
    const tr = LP({ jitter: .05 }); for (let i = 0; i < 9; i++) { const x = -14 + (i % 5) * 7 + hash(i) * 2, z = -8 - (i / 5 | 0) * 7; tr.cyl(x, 0, z, .14, 3.2, 0x2a2420, 6); for (let k = 0; k < 6; k++) tr.cyl(x + Math.cos(k) * .5, 2.6 + k * .2, z + Math.sin(k) * .5, .04, 1.8, 0x2a2420, 4, .4, Math.cos(k) * .5, Math.sin(k) * .5); }
    for (const [x, z] of [[-5, 2], [6, -1], [-9, -12], [9, -14]]) { tr.cyl(x, 0, z, .06, 3.6, 0x1a1a1e, 8); }
    tr.box(14, 0, 44, 14, 80, 14, 0x16161c); for (const dx of [-6.6, 6.6]) tr.box(14 + dx, 0, 36.9, .9, 80.4, .6, 0x22222a); for (let y = 5; y < 80; y += 6) tr.box(14, y, 36.95, 14, .25, .3, 0x1c1c24); O.add(tr.mesh(M.paint));/* the Tour de la Bourse: corner piers, a band every few floors */
    const lg = LP({ jitter: 0 }); for (const [x, z] of [[-5, 2], [6, -1], [-9, -12], [9, -14]]) lg.sph(x, 3.7, z, .34, .4, .34, 0xffe0a8); for (let y = 6; y < 78; y += 3) for (let x = 8; x < 20; x += 1.6) lg.quad(x, y, 36.9, .8, 1.4, hash(x * 9 + y * 3) < .16 ? 0xffd890 : 0x0c1018, 0, Math.PI); O.add(lg.mesh(M.glow));
    // -- Place d'Armes: Notre-Dame's front (James O'Donnell, 1829), floodlit: two square towers, three pointed portals, three niches,
    //    a rose, an arcaded parapet; the towers in four stages with their lancets, corner buttresses and pinnacles. The square and its monument
    const A = new THREE.Group(); A.visible = false; sc.add(A); B.arm = A;
    const ag = LP({ jitter: .03 }); ag.uvs = 1 / 2; ag.box(0, -.4, -10, 80, .4, 60, 0x9a968e); for (let x = -36; x < 40; x += 4) ag.box(x, -.38, -10, .06, .4, 60, 0x7a766e); A.add(ag.mesh(M.floor));
    const bs = LP({ jitter: .03 }); bs.uvs = 1 / 3; const bz = -26, ST = 0xd8c8a8, ST2 = 0xc4b494, ST3 = 0xe6d8bc, CW = 15, TX = 11.6, TW = 8.2, TH = 44, fz = bz + 4;/* fz: the centre's face */
    const MG = (() => { const P = [], N = [], C = [], U = [], _mm = new THREE.Matrix4(), _cc = new THREE.Color(), _p = new THREE.Vector3();
      return { add(geo, x, y, z, col, ry = 0, sc2 = 1) { const g2 = geo.index ? geo.toNonIndexed() : geo, p = g2.attributes.position; _mm.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sc2, sc2, sc2)); _cc.set(col);
          for (let i = 0; i < p.count; i++) { _p.fromBufferAttribute(p, i); U.push(_p.x * .3, _p.y * .3); _p.applyMatrix4(_mm); P.push(_p.x, _p.y, _p.z); N.push(Math.sin(ry), 0, Math.cos(ry)); C.push(_cc.r, _cc.g, _cc.b); } if (g2 !== geo) g2.dispose(); },
        mesh(m) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g2.computeBoundingSphere(); return new THREE.Mesh(g2, m); } }; })();
    const AG = {}, archG = (w, h) => { const k = w.toFixed(2) + ':' + h.toFixed(2); if (AG[k]) return AG[k]; const hs = Math.max(0, h - w * .866), sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, hs);
      sh.absarc(-w / 2, hs, w, 0, Math.PI / 3, false); sh.absarc(w / 2, hs, w, Math.PI * 2 / 3, Math.PI, false); sh.lineTo(-w / 2, 0); return (AG[k] = new THREE.ShapeGeometry(sh, 8)); };
    const NB = new THREE.Group(); NB.scale.setScalar(.8); NB.position.z = bz * (1 - .8); A.add(NB);/* the front, scaled about its own foot so the towers fit the last picture */
    // the stone: centre block, towers, buttresses, bands, steps
    bs.box(0, 0, bz, CW, 28, 8, ST); bs.box(0, 27.6, bz, CW + .6, .7, 8.6, ST2);
    for (let k = 0; k < 4; k++) bs.box(0, -.0 + k * .0, fz + 3.6 - k * .7, CW + 4 + (3 - k) * 2, .3 * (k + 1), 1.4 + k * .0, ST2);/* the steps up to the portals */
    for (const s2 of [-1, 1]) { const tx = s2 * TX; bs.box(tx, 0, bz, TW, TH, TW + .6, ST);
      for (const y of [9.6, 21.8, 33.6]) bs.box(tx, y, bz, TW + .5, .55, TW + 1.1, ST2);/* the stage bands */ bs.box(tx, TH - .2, bz, TW + .8, .7, TW + 1.4, ST2);
      for (const q of [-1, 1]) { const bx2 = tx + q * (TW / 2 - .1); bs.box(bx2, 0, fz + .45, 1.0, 12, 1.0, ST3); bs.box(bx2, 12, fz + .35, .85, 14, .85, ST3); bs.box(bx2, 26, fz + .25, .7, TH - 26, .7, ST3);/* stepped corner buttresses */
        bs.cyl(bx2, TH + .5, fz + .25, .42, 3.2, ST3, 8); bs.cone(bx2, TH + 3.7, fz + .25, .46, 2.6, ST2, 8); bs.cyl(bx2, TH + .5, bz - TW / 2 + .2, .42, 3.2, ST3, 8); bs.cone(bx2, TH + 3.7, bz - TW / 2 + .2, .46, 2.6, ST2, 8); }/* their octagonal pinnacles */
      for (let k = 0; k < 7; k++) bs.box(tx - TW / 2 + .6 + k * 1.17, TH + .5, fz + .35, .6, .8, .5, ST2);/* the crenels */ }
    for (const q of [-1, 1]) { bs.box(q * (CW / 2 - .3), 0, fz + .3, .9, 28.5, .8, ST3); }/* the centre's own buttresses */
    for (let k = 0; k < 9; k++) { const x = -CW / 2 + 1 + k * (CW - 2) / 8; bs.cyl(x, 28.3, fz + .2, .16, 1.3, ST3, 6); bs.cone(x, 29.6, fz + .2, .2, .8, ST2, 6); }/* the parapet's pinnacles */
    bs.box(0, 9.4, fz + .15, CW, .5, .5, ST2); bs.box(0, 16.4, fz + .1, CW, .35, .4, ST2);/* the bands over the portals and the niches */
    // the pointed shapes: portal and lancet mouldings in pale stone (on the face), their openings set in front (dark, or lit from inside)
    const moulds = [], opens = [];/* [x, y, z, w, h, colour] */
    const portal = (x, w, h) => { moulds.push([x, 1.2, fz + .03, w + .7, h + .55, ST3]); opens.push([x, 1.2, fz + .06, w, h, 0x4a2c16]); };
    portal(-4.6, 3.0, 8.0); portal(0, 3.4, 8.6); portal(4.6, 3.0, 8.0);
    for (const x of [-4.4, 0, 4.4]) { moulds.push([x, 10.6, fz + .03, 1.7, 4.6, ST2]); opens.push([x, 10.7, fz + .06, 1.4, 4.2, 0x1c1a20]); }/* the niches */
    for (const s2 of [-1, 1]) { const tx = s2 * TX, zf2 = bz + (TW + .6) / 2;
      moulds.push([tx, 2.2, zf2 + .03, 2.4, 6.4, ST3]); opens.push([tx, 2.3, zf2 + .06, 1.9, 6.0, 0x3a2410]);/* stage one: a door, warm */
      for (const q of [-1, 1]) { moulds.push([tx + q * 1.25, 12, zf2 + .03, 1.7, 8.4, ST3]); opens.push([tx + q * 1.25, 12.1, zf2 + .06, 1.3, 8.0, q > 0 ? 0xffb860 : 0x3a5aa0]); }/* stage two: two lancets, lit */
      for (const q of [-1, 1]) { moulds.push([tx + q * 1.25, 23.6, zf2 + .03, 1.7, 8.6, ST3]); opens.push([tx + q * 1.25, 23.7, zf2 + .06, 1.3, 8.2, 0x18161c]); }/* stage three */
      for (const q of [-1, 1]) { moulds.push([tx + q * 1.25, 35.2, zf2 + .03, 1.8, 7.4, ST3]); opens.push([tx + q * 1.25, 35.3, zf2 + .06, 1.4, 7.0, 0x101014]); } }/* the belfry */
    for (const x of [-5.2, 5.2]) { moulds.push([x, 17.8, fz + .03, 1.4, 7.6, ST3]); opens.push([x, 17.9, fz + .06, 1.1, 7.2, 0x3a5aa0]); }/* the centre's side lancets, blue inside */
    moulds.forEach(([x, y, z, w, h, col]) => MG.add(archG(w, h), x, y, z, col)); NB.add(MG.mesh(M.stone));
    const MO = (() => { const P2 = [], N2 = [], C2 = [], U2 = [], _p = new THREE.Vector3(), _c = new THREE.Color();
      return { add(geo, x, y, z, col) { const g2 = geo.index ? geo.toNonIndexed() : geo, p = g2.attributes.position; _c.set(col); for (let i = 0; i < p.count; i++) { _p.fromBufferAttribute(p, i); U2.push(_p.x * .3, _p.y * .3); P2.push(_p.x + x, _p.y + y, _p.z + z); N2.push(0, 0, 1); C2.push(_c.r, _c.g, _c.b); } },
        mesh(m) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(C2, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g2.computeBoundingSphere(); return new THREE.Mesh(g2, m); } }; })();
    opens.forEach(([x, y, z, w, h, col]) => MO.add(archG(w, h), x, y, z, col)); const om = MO.mesh(M.glow); om.material = S.mat({ vc: true, lit: 0 }); om.material.color.setScalar(1.5); om.userData.noShadow = true; NB.add(om);
    // tracery and louvres over the openings, doors in the portals, the statues in their niches
    const tr2 = LP({ jitter: 0 }); for (const s2 of [-1, 1]) { const tx = s2 * TX, zf2 = bz + (TW + .6) / 2 + .1; for (const q of [-1, 1]) { for (const y0 of [12.1, 23.7]) { tr2.box(tx + q * 1.25, y0, zf2, .07, 6.6, .05, 0x4a4238); tr2.box(tx + q * 1.25, y0 + 3.2, zf2, 1.3, .07, .05, 0x4a4238); } for (let k = 0; k < 9; k++) tr2.box(tx + q * 1.25, 35.6 + k * .62, zf2, 1.4, .1, .06, 0x2a2620); } }
    for (const x of [-4.6, 0, 4.6]) { tr2.box(x, 1.2, fz + .09, .05, 5.4, .03, 0x2a1a10); for (const q of [-1, 1]) tr2.box(x + q * .5, 3.6, fz + .1, .05, .5, .04, 0xb08a40); }
    for (const x of [-4.4, 0, 4.4]) tr2.box(x, 10.7, fz + .1, .9, .3, .5, ST2).sph(x, 12.6, fz + .3, .6, 2.8, .45, 0xe8dcc4).sph(x, 14.3, fz + .3, .36, .42, .36, 0xe8dcc4);/* plinths and figures */
    NB.add(tr2.mesh(M.paint));
    // the rose: tracery in a ring of stone, coloured glass lit from inside
    const rt = tex(256, 256, (g, w, h) => { const cx = w / 2, cy = h / 2; g.clearRect(0, 0, w, h); const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 126); gr.addColorStop(0, '#ffd890'); gr.addColorStop(.35, '#3a68c8'); gr.addColorStop(.7, '#c83a5a'); gr.addColorStop(1, '#2a3a90'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 124, 0, TAU); g.fill();
      for (let i = 0; i < 60; i++) { g.fillStyle = ['rgba(255,220,120,.5)', 'rgba(60,110,230,.5)', 'rgba(220,60,90,.45)', 'rgba(80,200,140,.35)'][i % 4]; const a = Math.random() * TAU, r = 20 + Math.random() * 100; g.fillRect(cx + Math.cos(a) * r - 4, cy + Math.sin(a) * r - 4, 8, 8); }
      g.strokeStyle = '#3a3228'; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 122, 0, TAU); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 30, 0, TAU); g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); g.lineTo(cx + Math.cos(a) * 122, cy + Math.sin(a) * 122); g.stroke(); g.beginPath(); g.arc(cx + Math.cos(a + .26) * 88, cy + Math.sin(a + .26) * 88, 18, 0, TAU); g.stroke(); }
      g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 66, 0, TAU); g.stroke(); }, false);
    const rose = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), S.mat({ map: rt, lit: 0, transparent: true })); rose.material.color.setScalar(1.6); rose.position.set(0, 21.4, fz + .1); rose.userData.noShadow = true; NB.add(rose);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.55, 3.15, 40), S.mat({ color: 0xe6d8bc, rough: .9 })); ring.position.set(0, 21.4, fz + .06); NB.add(ring);
    // the parapet's arcade: a row of small pointed blind arches under the top
    const ar = LP({ jitter: 0 }); for (let k = 0; k < 12; k++) ar.box(-CW / 2 + .9 + k * (CW - 1.8) / 11, 25.4, fz + .08, .12, 2.0, .2, ST3); ar.box(0, 25.2, fz + .1, CW - 1.2, .2, .26, ST3); ar.box(0, 27.3, fz + .1, CW - 1.2, .25, .3, ST3); NB.add(ar.mesh(M.stone));
    NB.add(bs.mesh(M.stone));
    // the nave behind, under its roof
    const rf = LP({ jitter: .02 }); rf.box(0, 0, bz - 24, CW + 6, 24, 40, 0xbcae92); rf.boxc(0, 27, bz - 24, CW + 7, .6, 40, 0x3a4a48, 0, 0, 0); rf.boxc(-5, 28.6, bz - 24, 12, .5, 40, 0x46564e, 0, 0, .5); rf.boxc(5, 28.6, bz - 24, 12, .5, 40, 0x46564e, 0, 0, -.5); NB.add(rf.mesh(M.paint));
    // Maisonneuve's monument: a stepped pedestal, four figures at its corners, the founder with his flag
    const mn = LP({ jitter: .02 }); bev(mn, -9, 0, -8, 4.2, .4, 4.2, 0xa8a090, .05); bev(mn, -9, .4, -8, 3.4, .5, 3.4, 0xb0a898, .05); bev(mn, -9, .9, -8, 2.2, 3.0, 2.2, 0x9a9488, .08); bev(mn, -9, 3.9, -8, 2.6, .35, 2.6, 0xa8a090, .05);
    for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) mn.sph(-9 + dx, 1.4, -8 + dz, .5, 1.1, .5, 0x3a4a40).sph(-9 + dx, 2.1, -8 + dz, .26, .3, .26, 0x3a4a40);
    mn.sph(-9, 5.2, -8, .8, 2.2, .7, 0x3a4a40).sph(-9, 6.55, -8, .42, .5, .42, 0x3a4a40).cyl(-9, 6.7, -8, .3, .14, 0x3a4a40, 12, .7).box(-8.5, 5.4, -8, .1, 2.6, .1, 0x3a4a40, 0, 0, -.35).sph(-8.0, 7.4, -8.05, .9, .7, .08, 0x3a4a40, 0, 0, -.3);
    A.add(mn.mesh(M.paint));
    const al = LP({ jitter: 0 }); for (const [x, z] of [[-8, 0], [8, 0], [-8, -12], [8, -12]]) { al.cyl(x, 0, z, .18, .5, 0x1a1a1e, 12).cyl(x, .5, z, .07, 3.2, 0x1a1a1e, 10).cyl(x, 3.7, z, .2, .08, 0x1a1a1e, 12).cone(x, 4.15, z, .26, .3, 0x1a1a1e, 8); for (let k = 0; k < 4; k++) al.box(x + Math.cos(k * 1.57 + .78) * .19, 3.78, z + Math.sin(k * 1.57 + .78) * .19, .03, .38, .03, 0x1a1a1e); } A.add(al.mesh(M.metal));
    const ag2 = LP({ jitter: 0 }); for (const [x, z] of [[-8, 0], [8, 0], [-8, -12], [8, -12]]) ag2.sph(x, 3.97, z, .3, .38, .3, 0xffe0a8); A.add(ag2.mesh(M.glow));
    // a métro entrance's rail where Miko comes up
    const me = LP({ jitter: 0 }); me.box(-1.3, 0, 4, .06, 1, 3, 0x6a6a70).box(1.3, 0, 4, .06, 1, 3, 0x6a6a70).box(0, 0, 5.5, 2.6, 1, .06, 0x6a6a70); dk_(me); A.add(me.mesh(M.metal));
    { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.9), M.dark); d.rotation.x = -Math.PI / 2; d.position.set(0, .01, 4); A.add(d); }
    // snow
    const N = 1200, a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(a, 4));
    B.snowU = { uC: { value: new THREE.Vector3() }, uT: { value: 0 }, uScale: { value: 400 } }; B.snow = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SNOW_VS, fragmentShader: SNOW_FS, uniforms: B.snowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); B.snow.frustumCulled = false; B.snow.visible = false; sc.add(B.snow);
  }
  function dk_() { /* (a marker: nothing to add) */ }

  // ---------------------------------------------------------------- modes
  function setLevel(n) { st.lv = n; for (let i = 0; i < 3; i++) B.lv[i].grp.visible = i === n; B.gui.visible = B.arm.visible = B.back.visible = B.snow.visible = false; B.miko.visible = true;
    S.fog.near = 16; S.fog.far = 40; S.fog.color.copy(S.lin(0x05060a)); S.hemi.intensity = .45; S.sun.intensity = .25; S.setLight([.2, 1, .35]);
    const lv = B.lv[n]; const Ls = lv.lights.slice().sort((a, b) => (b[3][0] + b[3][1]) - (a[3][0] + a[3][1])); for (let i = 0; i < 4; i++) { const l = B.pts[i], d = Ls[i]; if (d) { l.position.set(d[0], d[1], d[2]); l.color.setRGB(d[3][0], d[3][1], d[3][2]); l.intensity = 7; } else l.intensity = 0; }
    resetLevel(); st.ban = 2.6; st.lore = -1; }
  function resetLevel() { const D = LV[st.lv]; P.x = D.start[0]; P.z = D.start[1]; P.vx = P.vz = 0; P.yaw = Math.PI / 2;
    G.forEach((g, i) => { const c3 = D.guards[i]; g.on = !!c3; g.g.visible = g.on; g.cone.visible = g.on; g.spot.intensity = 0; if (!c3) return; g.cfg = c3; g.x = c3.path[0][0]; g.z = c3.path[0][1]; g.wi = 1 % c3.path.length; g.wait = 0; g.seen = 0; g.inv = 0; const q = c3.path[g.wi]; g.yaw = Math.atan2(q[0] - g.x, q[1] - g.z); g.look = 0; });
    st.camK = 0; }
  function setOutside(which) { for (const l of B.lv) l.grp.visible = false; B.gui.visible = which === 'gui'; B.arm.visible = which === 'arm'; B.back.visible = true; B.snow.visible = true; G.forEach(g => { g.g.visible = g.cone.visible = false; g.spot.intensity = 0; }); B.pts.forEach(l => l.intensity = 0);
    S.fog.near = 30; S.fog.far = 260; S.fog.color.copy(S.lin(0x0a0c18)); S.hemi.intensity = .7; S.sun.intensity = .5; S.setLight([-.4, .7, .6]);
    const R = 200, H = 165; B.back.scale.set(R, H, R); B.back.position.set(0, -.3 - H * (1 - B.city.horizon) + 2, which === 'gui' ? -10 : 6); B.back.rotation.y = which === 'gui' ? Math.PI : 0;
    if (which === 'arm') { B.pts[0].position.set(0, 6, -16); B.pts[0].color.setRGB(1, .8, .55); B.pts[0].intensity = 160; B.pts[0].distance = 30; B.pts[1].position.set(-10, 8, -18); B.pts[1].color.setRGB(1, .8, .55); B.pts[1].intensity = 120; B.pts[1].distance = 34; B.pts[2].position.set(10, 8, -18); B.pts[2].color.setRGB(1, .8, .55); B.pts[2].intensity = 120; B.pts[2].distance = 34; }
    else { B.pts[0].position.set(0, 3.5, -1.6); B.pts[0].color.setRGB(1, .55, .2); B.pts[0].intensity = 6; B.pts[0].distance = 9; B.pts[1].position.set(6, 3.5, -1); B.pts[1].color.setRGB(1, .85, .6); B.pts[1].intensity = 5; B.pts[1].distance = 10; } }

  // ---------------------------------------------------------------- play
  const blocked = (x0, z0, x1, z1) => { const OB = B.lv[st.lv].OB; for (let s = 1; s < 12; s++) { const q = s / 12, x = lerp(x0, x1, q), z = lerp(z0, z1, q); for (const b of OB) if (b.h > .7 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true; } return false; };
  function collide() { const r = .34, OB = B.lv[st.lv].OB; for (let k = 0; k < 2; k++) for (const b of OB) { const cx = clamp(P.x, b.x0, b.x1), cz = clamp(P.z, b.z0, b.z1), dx = P.x - cx, dz = P.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) { if (d2 > 1e-8) { const d = Math.sqrt(d2), q = (r - d) / d; P.x += dx * q; P.z += dz * q; } else { const l = P.x - b.x0, rr = b.x1 - P.x, t = P.z - b.z0, bo = b.z1 - P.z, m = Math.min(l, rr, t, bo); if (m === l) P.x = b.x0 - r; else if (m === rr) P.x = b.x1 + r; else if (m === t) P.z = b.z0 - r; else P.z = b.z1 + r; } } }
    P.x = clamp(P.x, .45, LV[st.lv].L - .2); P.z = clamp(P.z, -W2 + .5, W2 - .45); }
  function caught(self, gi) { st.ph = 'caught'; st.pt = 0; st.who = gi; st.caught++; const g = G[gi]; g.yaw = Math.atan2(P.x - g.x, P.z - g.z); X.play('souterrain/alarm', { vol: .32, fb: () => { X.tone(520, .12, 'square', .06); X.tone(390, .2, 'square', .06, .12); X.noise(.3, 2000, .05); } }); K.shake = .3; }
  function stepGuards(dt, self) { const D = LV[st.lv], lv = B.lv[st.lv]; let lit = 0; for (const p of lv.litPools) if (Math.hypot(P.x - p[0], P.z - p[1]) < p[2]) lit = 1; P.lit = lerp(P.lit, lit, dt * 6);
    const loud = P.run && Math.hypot(P.vx, P.vz) > 1; let warn = 0;
    G.forEach((g, gi) => { if (!g.on) return; const C = g.cfg, spd = (C.spd || 1.25);
      // the round: walk to the next point, stop, sweep, walk on (an alarm sends them to look)
      if (g.inv > 0) { g.inv -= dt; const ty = Math.atan2(g.ix - g.x, g.iz - g.z); g.yaw = turn(g.yaw, ty, dt * 3); g.look = Math.sin(st.t * 2.4) * .35; g.moving = false; }
      else if (g.wait > 0) { g.wait -= dt; g.look = Math.sin((C.pause - g.wait) * 2.2) * .7; g.moving = false; if (g.wait <= 0) { g.wi = (g.wi + 1) % C.path.length; } }
      else { const q = C.path[g.wi], dx = q[0] - g.x, dz = q[1] - g.z, d = Math.hypot(dx, dz); const ty = Math.atan2(dx, dz); g.yaw = turn(g.yaw, ty, dt * 4); g.look = lerp(g.look, Math.sin(st.t * .9 + gi) * .12, dt * 2);
        if (d < .1) { g.wait = C.pause; g.moving = false; } else { const k = Math.min(1, d / (spd * dt)); g.x += dx / d * spd * dt * Math.min(1, k); g.z += dz / d * spd * dt * Math.min(1, k); g.ph += dt * spd * 5.5; g.moving = true; } }
      // what the torch sees
      const ya = g.yaw + g.look, fx = Math.sin(ya), fz = Math.cos(ya), dx = P.x - g.x, dz = P.z - g.z, d = Math.hypot(dx, dz) || .001, cs = (dx * fx + dz * fz) / d;
      const rng = RANGE * (1 + P.lit * .45), cw = COS - P.lit * .08; let see = d < rng && cs > cw && !blocked(g.x, g.z, P.x, P.z);
      if (d < 1.0) see = true; if (loud && d < 5.5 && g.inv <= 0 && !see) { g.inv = 2.2; g.ix = P.x; g.iz = P.z; X.play('souterrain/brake', { vol: .3, gap: 1.5, fb: () => X.tone(700, .06, 'triangle', .04) }); }
      g.seen = see ? g.seen + dt * lerp(4.5, 1.6, d / rng) * (1 + P.lit * .5) : Math.max(0, g.seen - dt * .6); warn = Math.max(warn, g.seen); if (g.seen >= 1) caught(self, gi); });
    st.warn = warn; }
  const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + clamp(d, -k, k); };

  const game = { overTitle: '', score: 0,
    init() { if (!S) build(); Object.assign(st, { ph: 'play', pt: 0, t: 0, lt: 0, black: 1, caught: 0, seenLore: {}, hum: 0, train: 6, ended: 0, warn: 0 }); this.score = 0; this.overTitle = ''; setLevel(0);
      X.preload(['souterrain/music', 'souterrain/step', 'souterrain/alarm', 'souterrain/hum', 'souterrain/air', 'souterrain/brake', 'souterrain/rumble', 'vibes', 'glock']);/* (CC0 recordings: the spy loop, steps on tile, the alarm, the machines' hum) */
      X.loop('souterrain/air', { id: 'sout_air', vol: .3, fb: { noise: true, filter: 260, vol: .022 } });/* (real air: a ventilation fan, BigSoundBank, CC0) */ X.loop('souterrain/hum', { id: 'sout_hum', vol: .16, xf: 1.5, fb: { note: 35, type: 'sine', vol: .012, filter: 300 } }); },
    step(dt) { B.time = (B.time || 0) + dt; st.ban = Math.max(0, st.ban - dt); if (st.ph !== 'win') X.music.play('souterrain/music', { vol: .55 });
      if (st.ph === 'next') { st.pt += dt; st.black = Math.min(1, st.pt / .6); if (st.pt > .7 && st.lv === st.to - 1) { setLevel(st.to); } if (st.pt > .7) { st.black = Math.max(0, 1 - (st.pt - .7) / .6); if (st.pt > 1.3) st.ph = 'play'; } st.t += dt; return; }
      if (st.ph === 'caught') { st.pt += dt; st.t += dt; const g = G[st.who]; g.seen = 1; if (st.pt > 1.4) st.black = Math.min(1, (st.pt - 1.4) / .4); if (st.pt > 1.9) { resetLevel(); st.ph = 'back'; st.pt = 0; } return; }
      if (st.ph === 'back') { st.pt += dt; st.t += dt; st.black = Math.max(0, 1 - st.pt / .5); if (st.pt > .5) st.ph = 'play'; return; }
      if (st.ph === 'win') { st.pt += dt; st.black = st.pt < .6 ? st.pt / .6 : Math.max(0, 1 - (st.pt - .7) / .8); if (st.pt > .65 && !B.arm.visible) { setOutside('arm'); P.x = 0; P.z = 3.6; P.yaw = Math.PI; }
        if (B.arm.visible) { P.z = Math.max(-1.6, P.z - dt * 1.6); P.ph += dt * 8; } if (st.pt > 10 && !st.ended) { st.ended = 1; X.loop('sout_air', null); K.end(); } return; }
      st.t += dt; st.lt += dt; st.black = Math.max(0, st.black - dt * 2);
      // Miko: arrows walk, Shift runs (loud)
      const hx = K.hx(), hy = K.hy(); P.run = K.H('ShiftLeft') || K.H('ShiftRight'); const sp = P.run ? 4.3 : 2.5, l = Math.hypot(hx, hy) || 1, k = 1 - Math.exp(-dt * 10);
      P.vx = lerp(P.vx, hx / l * sp, k); P.vz = lerp(P.vz, hy / l * sp, k); P.x += P.vx * dt; P.z += P.vz * dt; collide();
      const v = Math.hypot(P.vx, P.vz); if (v > .3) P.yaw = turn(P.yaw, Math.atan2(P.vx, P.vz), dt * 10); const pp = P.ph; P.ph += v * dt * 3.6; if (Math.floor(pp / Math.PI) !== Math.floor(P.ph / Math.PI) && v > .3) X.play('souterrain/step', { vol: P.run ? .28 : .09, rate: R(.9, 1.1), gap: .15, fb: () => X.step(P.run ? .03 : .008, !P.run) });
      stepGuards(dt, this); if (st.ph !== 'play') return;
      // the lore lines
      let lo = -1; LORE[st.lv].forEach((q, i) => { if (Math.hypot(P.x - q.x, P.z - q.z) < 2.4) lo = i; }); if (lo >= 0) st.lore = lo; st.loreA = lo >= 0 ? Math.min(1, st.loreA + dt * 3) : Math.max(0, st.loreA - dt * 2);
      // sounds: the escalator, the trains below, the polisher
      if ((st.train -= dt) < 0) { st.train = R(14, 26); X.play('souterrain/rumble', { vol: .45, rate: R(.85, 1), fb: () => { X.noise(3.5, 90, .07, 0, 'lowpass', .7, 160); X.tone(48, 3.5, 'sawtooth', .02, 0, 40, 1); } }); K.shake = .08; }
      const D = LV[st.lv]; if (P.x > D.L - .6 && Math.abs(P.z - D.exit) < 1.4) { if (st.lv < 2) { st.ph = 'next'; st.pt = 0; st.to = st.lv + 1; X.chordR('vibes', [76, 81], { v: .04, arp: .1, fb: () => { X.tone(660, .1, 'triangle', .04); X.tone(880, .14, 'triangle', .04, .1); } }); } else win(this); } },
    draw() { if (!S) return; drawScene(); overlay(this); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!S) build(); if (!B.gui.visible) setOutside('gui'); B.time = (B.time || 0) + dt; const t = B.time; P.x = -1.9; P.z = -2.4; P.yaw = Math.PI * 1.2; P.vx = P.vz = 0;
      S.cam.position.set(Math.sin(t * .06) * 2.5 - 1, 1.9 + Math.sin(t * .1) * .3, -13 + Math.cos(t * .06) * 2); _v.set(3.4, 2.6, 0); S.cam.lookAt(_v); drawScene(true); },
    exit() { X.loop('sout_air', null); X.loop('sout_hum', null); X.drone('sout_esc', null); X.music.stop(); if (S) { S.free(); S = null; B = null; G.length = 0; } },
  };
  function win(self) { st.ph = 'win'; st.pt = 0; self.overTitle = "Place d'Armes"; self.score = Math.max(100, 3000 - Math.round(st.t * 10)); X.music.stop(); X.loop('sout_hum', null); X.drone('sout_esc', null); X.chordR('glock', [72, 76, 79, 84], { v: .035, arp: .14, fb: () => [523, 659, 784, 1047].forEach((f, i) => X.tone(f, .5, 'triangle', .035, i * .14)) }); }

  function drawScene(attract) { const t = B.time || 0, cv = K.c.canvas, hd = !!K.hd, cap = hd ? 2560 * 1440 : 1280 * 720, kk = Math.min(1, Math.sqrt(cap / (cv.width * cv.height))), ph = Math.max(36, Math.round(cv.height * kk)), scale = ph / (2 * Math.tan(S.cam.fov * Math.PI / 360));
    const m = B.miko, v = Math.hypot(P.vx, P.vz), out = B.gui.visible || B.arm.visible; m.position.set(P.x, 0, P.z); m.rotation.y = P.yaw; const gk = out && st.ph === 'win' ? 1 : clamp(v / 2.5, 0, 1); m.gait(P.ph, gk); m.position.y = Math.abs(Math.sin(P.ph)) * .03 * gk;
    if (out && attract) { m.gait(0, 0); m.position.y = 0; }
    // guards
    G.forEach(g => { if (!g.on || out) return; g.g.position.set(g.x, 0, g.z); g.g.rotation.y = g.yaw; const sw = g.moving ? Math.sin(g.ph) * .5 : 0; g.legs[0].rotation.x = sw; g.legs[1].rotation.x = -sw; g.g.position.y = g.moving ? Math.abs(Math.sin(g.ph)) * .04 : 0;
      g.arm.rotation.set(.12, g.look, 0); g.g.updateMatrixWorld(); _v.set(0, -.02, .7).applyMatrix4(g.arm.matrixWorld); _w.set(0, 0, 1).transformDirection(g.arm.matrixWorld);
      if (st.ph === 'caught' && G[st.who] === g) { _w.set(P.x - _v.x, .5 - _v.y, P.z - _v.z).normalize(); }
      g.spot.position.copy(_v); g.spot.target.position.copy(_v).addScaledVector(_w, 5); g.spot.target.updateMatrixWorld(); g.spot.intensity = 46 * (.94 + .06 * Math.sin(t * 23 + g.x));
      g.cone.position.copy(_v); g.cone.quaternion.setFromUnitVectors(_q.set(0, 0, 1), _w); g.cu.uT.value = t; g.cu.uI.value = .13 + g.seen * .22; g.cu.uCol.value.setRGB(1, .92 - g.seen * .45, .74 - g.seen * .5); });
    if (B.escT) B.escT.offset.y = (t * .35) % 1; if (B.water) B.water.material.opacity = .72 + .08 * Math.sin(t * 2);
    if (B.lampG) B.lampG.forEach((l, i) => l.material.color.setRGB(3.2 * (.92 + .08 * Math.sin(t * 7 + i * 2)), 1.2, .3));
    B.snowU.uT.value = t; B.snowU.uC.value.copy(S.cam.position); B.snowU.uScale.value = scale;
    // the camera: high, behind, looking down the corridor's width
    if (!attract) { const c3 = S.cam.position; if (out) { const k = clamp((st.pt - 1.2) / 7, 0, 1), e = k * k * (3 - 2 * k); c3.set(lerp(2.2, 3, e), lerp(1.2, 2.6, e), lerp(1.4, 32, e)); _v.set(lerp(P.x, 0, e), lerp(.6, 19, e), lerp(P.z - 1, -24, e)); S.cam.lookAt(_v); }
      else { const L = LV[st.lv].L; _v.set(clamp(P.x, 5, L - 5), 10.5, P.z * .35 + 8.4); c3.lerp(_v, st.camK ? 1 - Math.exp(-K.dt * 5) : 1); st.camK = 1; _w.set(c3.x, 0, c3.z - 8.4 - 1.4); S.cam.lookAt(_w); } }
    S.draw(K); }

  // ---------------------------------------------------------------- 2D: the guards' suspicion, the lore lines, the hud, the endings
  const _p = new THREE.Vector3();
  function overlay(self) { const t = B.time || 0, out = B.gui.visible || B.arm.visible;
    if (!out) { G.forEach((g, gi) => { if (!g.on || g.seen <= .02) return; _p.set(g.x, 2.3, g.z).project(S.cam); const x = (_p.x * .5 + .5) * LW, y = (-_p.y * .5 + .5) * LH; const a = clamp(g.seen, 0, 1);
        c.globalAlpha = .9; c.strokeStyle = 'rgba(243,234,216,.25)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.stroke(); c.strokeStyle = a > .6 ? '#e8455a' : '#e8b664'; c.beginPath(); c.arc(x, y, 5, -Math.PI / 2, -Math.PI / 2 + a * TAU); c.stroke(); c.globalAlpha = 1;
        if (st.ph === 'caught' && st.who === gi) K.serif('Hé !', x, y - 10, 13, '#f3ead8', 1); }); }
    if (st.ph === 'play' && P.lit > .5 && !out) { K.caps('LIT', 10, LH - 12, 5.5, 'rgba(232,182,100,.85)', 0, 2); }
    if (st.black > 0) { c.fillStyle = `rgba(0,0,0,${st.black})`; c.fillRect(0, 0, LW, LH); }
    if (st.ph === 'win') { const a = clamp((st.pt - 3.4) / 1, 0, 1), b = clamp((st.pt - 5.2) / 1, 0, 1); if (a > 0) { const g = c.createLinearGradient(0, LH - 70, 0, LH); g.addColorStop(0, 'rgba(4,5,12,0)'); g.addColorStop(1, `rgba(4,5,12,${a * .8})`); c.fillStyle = g; c.fillRect(0, LH - 70, LW, 70); }
      c.globalAlpha = a; K.serif("Place d'Armes, the first snow.", LW / 2, LH - 38, 15, '#f3ead8', 1); c.globalAlpha = b; K.serif('Below, 33 km of tunnels wait for the morning crowd.', LW / 2, LH - 22, 8, 'rgba(243,234,216,.75)', 1); c.globalAlpha = 1; return; }
    if (st.loreA > 0 && st.lore >= 0) { c.globalAlpha = st.loreA; const s = LORE[st.lv][st.lore].s; K.serif(s, LW / 2, LH - 14, 8.5, 'rgba(243,234,216,.85)', 1); c.globalAlpha = 1; }
    K.banner(LV[st.lv].name, st.ban, 'CORRIDOR ' + (st.lv + 1) + ' / 3');
    const s = st.t, mm = (s / 60) | 0, ss = s - mm * 60;/* its own bar, in the console's style (caught and time in place of score and lives) */
    c.fillStyle = 'rgba(8,10,22,.55)'; c.fillRect(0, 0, LW, 15); K.caps(LV[st.lv].name.toUpperCase(), LW / 2, 10.5, 6, '#f3ead8', 1, 2); K.caps('CAUGHT', 8, 10.5, 5.5, 'rgba(243,234,216,.6)', 0, 2); K.txt(String(st.caught), 46, 10.5, 8, '#f3ead8', 0, 700);
    K.caps('TIME', LW - 52, 10.5, 5.5, 'rgba(243,234,216,.6)', 2, 2); K.txt(mm + ':' + (ss < 10 ? '0' : '') + ss.toFixed(1), LW - 8, 10.5, 8, '#f3ead8', 2, 700); }

  return game; }
