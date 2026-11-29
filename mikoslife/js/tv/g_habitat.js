// ============================================================================
//  Habitat (Fanal, modern look): Moshe Safdie's Habitat 67 on the Cité du Havre pier, one day per site. The crane hands down concrete
//  boxes; drop each one so every flat sees the sun and has a garden of its own on a neighbour's roof (g_habitat_logic.js has the
//  rules). The sun crosses the sky as the day goes; at sunset the crane stops. Happy flats grow their gardens and light their
//  windows. Five sites along the pier, a line of lore between them, the whole thing lit at dusk to finish.
//  Keys: arrows move, R turns, SPACE drops, Z takes the last box back.
// ============================================================================
import { stage, LP, mikoMesh, THREE } from './ps1.js';
import { lin } from './gfx.js';
import { LEVELS, site } from './g_habitat_logic.js';

const CW = 2, CH = 1.25, GAP = 4;
const LORE = [
  ['Expo 67', 'A city of boxes on the pier'],
  ['Moshe Safdie', 'He was 23 when he drew it'],
  ['354 boxes', 'Cast on the pier, lifted by crane'],
  ['Every roof', "A neighbour's garden"],
  ['Habitat 67', 'For everyone a garden'],
];
const DEMO = [[[0, 0, 0], [0, 0, 0], [1, 1, 0]], [[0, 0, 0], [0, 0, 0], [0, 0, 1], [1, 1, 0]], [[0, 0, 0], [0, 0, 0], [0, 0, 1], [1, 1, 0], [2, 0, 0]],
  [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 1], [0, 2, 0], [1, 1, 1], [2, 0, 0]], [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 1], [1, 1, 0], [1, 1, 0], [2, 0, 0], [2, 2, 0], [3, 1, 0]]];/* [x, z, rot] in order */
const SKY = [/* p, top, horizon, fog, sun colour, sun strength, exposure */
  [0, 0x4f86c8, 0xa9cbe8, 0xdbe6ee, 0xfff1dc, 1, 1.0], [.55, 0x3f7cc8, 0xb8d4ec, 0xe4ecf0, 0xfff4e4, 1.05, 1.0], [.8, 0x4a68a8, 0xe9b98a, 0xf2c89a, 0xffc27a, .95, 1.02],
  [.93, 0x2a2c60, 0xd0807a, 0xe09a7a, 0xff9a5a, .6, .95], [1, 0x14163a, 0x5a3c6c, 0x8a5a6a, 0xff8050, .25, .9]];
const SONG = { bpm: 70, swing: .12, lp: 2600, vol: .55, chords: [[48, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]],
  pad: .014, bass: 'x.......x.....x.', bassV: .05, arp: 'x..x..x...x..x..', arpV: .018, arpType: 'sine', lead: [-1, -1, -1, -1, 4, -1, -1, -1, -1, -1, 2, -1, -1, -1, -1, -1], leadV: .02 };

export function habitat(K) { const { c, LW, LH, clamp, lerp, R } = K;
  let S = null, boxI, winI, plantI, ghost, ghostM, ghostW, cranes = [], hook, cable, mark, markM, sparkle, gulls = [], dog, water, ready = false;
  const sites = [], TOT = LEVELS.reduce((a, L) => a + L.N, 0), BASE = []; { let b = 0; for (const L of LEVELS) { BASE.push(b); b += L.N; } }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), sc3 = new THREE.Vector3(), col = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();
  const GLASS = lin(0x2c3c52), WARM = lin(0xffc878).multiplyScalar(2.4), ANIM = Array.from({ length: TOT }, () => ({ k: 0, w: 0, drop: 0, g: null }));
  const st = { lv: 0, cx: 0, cz: 0, rot: 0, p: 0, phase: 'play', pt: 0, card: 0, pred: null, predKey: '', skyT: 0, dogX: 0, dogT: 0, end: 0, camX: 0, ok: 0, full: 0, shown: 0 };
  // ---------------------------------------------------------------- textures
  // board-formed concrete: the planks of the formwork left in it (each a shade apart, a seam between), the tie holes in rows, rain stains
  function concreteTex() { const o = document.createElement('canvas'); o.width = o.height = 256; const g = o.getContext('2d'); g.fillStyle = '#d8d1c4'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) { const v = (Math.random() - .5) * 14; g.fillStyle = `rgba(${v > 0 ? '255,250,240' : '60,52,44'},${Math.abs(v) / 60})`; g.fillRect(0, y, 256, 32);
      for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(90,80,66,.07)'; g.fillRect(Math.random() * 256, y + 2 + Math.random() * 28, 20 + Math.random() * 70, 1); } g.fillStyle = 'rgba(70,62,52,.22)'; g.fillRect(0, y, 256, 1.2); g.fillStyle = 'rgba(255,252,245,.18)'; g.fillRect(0, y + 1.2, 256, 1); }
    for (let y = 16; y < 256; y += 64) for (let x = 20; x < 256; x += 64) { g.fillStyle = 'rgba(60,54,46,.35)'; g.beginPath(); g.arc(x, y, 2.2, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x - 2, y + 2.2, 4, .8); }
    const im = g.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - .5) * 16; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0);
    for (let i = 0; i < 14; i++) { const x = Math.random() * 256, y0 = Math.random() * 120, l = 40 + Math.random() * 130, gr = g.createLinearGradient(0, y0, 0, y0 + l); gr.addColorStop(0, 'rgba(80,72,62,.16)'); gr.addColorStop(1, 'rgba(80,72,62,0)'); g.fillStyle = gr; g.fillRect(x, y0, 2 + Math.random() * 5, l); }
    const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
  // a tower's face: three floors of glass in bands, spandrels between, mullions; the vertex colour tints it
  function facadeTex() { const o = document.createElement('canvas'); o.width = o.height = 128; const g = o.getContext('2d'); g.fillStyle = '#e6e2da'; g.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 3; r++) { const y = r * 42.67 + 10, gr = g.createLinearGradient(0, y, 0, y + 25); gr.addColorStop(0, '#5a6a80'); gr.addColorStop(1, '#3a4658'); g.fillStyle = gr; g.fillRect(0, y, 128, 25);
      for (let x = 0; x < 128; x += 16) { g.fillStyle = '#c8ccd2'; g.fillRect(x, y, 2, 25); } g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y, 128, 1); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y + 25, 128, 2); }
    const im = g.getImageData(0, 0, 128, 128), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - .5) * 10; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  function glintTex() { const o = document.createElement('canvas'); o.width = o.height = 256; const g = o.getContext('2d'); for (let i = 0; i < 260; i++) { const a = Math.random() * .5 + .2; g.fillStyle = `rgba(255,245,225,${a})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 7, 1); }
    const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
  // ---------------------------------------------------------------- the scene
  function build() { S = stage({ look: 'modern', fog: 0xdbe6ee, sky: 0xa9cbe8, fogN: 120, fogF: 900, far: 1600, fov: 46, amb: .42, light: [0, 1.25, -2], sun: 0xfff1dc, shadow: { size: 22, dist: 20, map: 2048 }, bloom: .45, exposure: 1, vignette: .3 });
    const sc = new THREE.Group(); sc.scale.x = -1; S.scene.add(sc);/* mirrored, so the grid's x runs to the right on screen with the river behind */ let ox = 0; sites.length = 0;
    for (let i = 0; i < LEVELS.length; i++) { const L = LEVELS[i]; sites.push({ L, s: site(L), ox, oz: i % 2 ? 1 : -1 }); ox += L.W * CW + GAP; }
    const midX = (ox - GAP) / 2;
    // the pier: lawn, paths, the podium of each site with its grid, trees, lamp posts
    const g = LP({ jitter: .03 }); g.box(midX, -1.2, 1, ox + 60, 1.2, 30, 0x7a9a5a).box(midX, -1.2, -15.5, ox + 60, 1.25, 3, 0xb8b2a6).box(midX, -1.6, -17.2, ox + 60, .6, .5, 0x8a867e);
    for (let x = -20; x < ox + 20; x += 6) g.box(x, -.02, -12.6, 5.6, .04, 1.4, 0xc8c0b0);
    const grid = LP({ jitter: 0 });
    for (const s of sites) { const w = s.L.W * CW, d = s.L.D * CW; g.box(s.ox + w / 2, 0, s.oz + d / 2, w + 1.6, .08, d + 1.6, 0xbdb5a6).box(s.ox + w / 2, 0, s.oz - 1.6, w + 3, .03, 1.4, 0xa8a090);
      for (let x = 0; x <= s.L.W; x++) grid.box(s.ox + x * CW, .08, s.oz + d / 2, .04, .015, d, 0x6a6458); for (let z = 0; z <= s.L.D; z++) grid.box(s.ox + w / 2, .08, s.oz + z * CW, w, .015, .04, 0x6a6458); }
    for (let i = 0; i < 70; i++) { const x = R(-24, ox + 24), z = R(-2, 14); if (sites.some(s => x > s.ox - 1.5 && x < s.ox + s.L.W * CW + 3.5 && z < s.oz + s.L.D * CW + 4)) continue;
      const h = R(.8, 1.4), w = R(.9, 1.4); g.cyl(x, 0, z, .07, h, 0x5a4434, 6).sph(x, h + w * .4, z, w, w * R(.9, 1.2), w, [0x4e7e3a, 0x5e8a40, 0x6a9248, 0x8a9a3e][i % 4]); }
    for (let x = -18; x < ox + 18; x += 9) g.cyl(x, 0, -13.6, .05, 2.2, 0x3a3a40, 6).boxc(x, 2.3, -13.6, .4, .1, .16, 0x3a3a40);
    // across the river: the Old Port, downtown's towers (tiers, cornices, crowns, a grid of windows), its landmarks, the mountain and its cross; the bridge to the east
    const city = LP({ jitter: .08 }), twr = LP({ jitter: .05 }), lit = LP({ jitter: 0 }); twr.uvs = 1 / 9.6;
    const CC = [0x9aa0a8, 0x8a8e98, 0xb0aaa0, 0x7a8494, 0xa8b0b8, 0xc4bcae, 0x8a96a8];
    const litOn = (x, y0, h, z, w) => { const bays = Math.max(2, Math.round(w / 1.6)); for (let y = y0 + 1.1; y < y0 + h - 1.6; y += 3.2) for (let b = 0; b < bays; b++) if (Math.random() < .2) lit.box(x - w / 2 + (b + .5) * w / bays, y, z - .12, w / bays * .78, 1.25, .2, 0xffd9a0); };
    const tower = (x, z, w, d, h, col, o = {}) => { twr.box(x, 0, z, w, h, d, col); litOn(x, 0, h, z - d / 2, w); let top = h, tw = w, td = d;
      if (o.set) { city.box(x, h, z, w + .4, .6, d + .4, 0xd8d4cc); tw = w * .7; td = d * .7; const h2 = h * o.set; twr.box(x, h, z, tw, h2, td, col); litOn(x, h, h2, z - td / 2, tw); top = h + h2; }
      city.box(x, top, z, tw + .5, .7, td + .5, 0xd8d4cc);/* the cornice */
      if (o.crown === 'mech') city.box(x, top + .7, z, tw * .55, 2.6, td * .55, 0x6a6e76);
      else if (o.crown === 'mast') city.box(x, top + .7, z, tw * .4, 1.6, td * .4, 0x6a6e76).cyl(x, top + 2.3, z, .2, 10, 0x9a9ea6, 6);
      else if (o.crown === 'fins') for (let k = -2; k <= 2; k++) city.box(x + k * tw / 5, top + .7, z - td / 2 + .3, .45, 3.4, .45, 0xe8e4dc);
      return top; };
    for (let x = -260; x < 330; x += R(7, 16)) { if (Math.abs(x - 30) < 100 && Math.abs(x - 30) > 8 && Math.random() < .25) continue; const z = R(290, 360), near = Math.abs(x - 30) < 90, h = R(10, 30) * (near ? 2.2 : 1), w = R(7, 14), d = R(7, 14), cc = CC[Math.floor(Math.random() * CC.length)];
      const r = Math.random(); tower(x, z, w, d, h, cc, { set: near && h > 34 && r < .45 ? R(.15, .35) : 0, crown: r < .3 ? 'mech' : r < .45 ? 'mast' : r < .55 && near ? 'fins' : '' }); }
    // the landmarks: Place Ville Marie's cross (its beacon on top), 1000 de La Gauchetière's copper pyramid, 1250 René-Lévesque's crown, the dark Tour de la Bourse, the Sun Life's stone
    twr.box(30, 0, 330, 12, 64, 12, 0x6a7890).box(30, 0, 330, 30, 64, 4, 0x6a7890).box(30, 0, 330, 4, 64, 30, 0x6a7890); litOn(30, 0, 64, 315, 4); litOn(30, 0, 64, 328, 30);
    city.box(30, 64, 330, 30.6, .8, 4.6, 0xd0d4da).box(30, 64, 330, 4.6, .8, 30.6, 0xd0d4da).box(30, 64.8, 330, 6, 2.4, 6, 0x5a6270).cyl(30, 67.2, 330, .9, 1.6, 0xe8ecf4, 10);
    twr.box(-6, 0, 346, 14, 66, 14, 0x8a9098, Math.PI / 4); city.box(-6, 66, 346, 14.6, 1.2, 14.6, 0x7a8a86, Math.PI / 4).cone(-6, 67.2, 346, 10.2, 11, 0x4a9a88, 4).cyl(-6, 78, 346, .15, 4, 0xbff0e0, 4);
    tower(62, 352, 13, 13, 52, 0x8a8a86, { set: .22, crown: '' }); city.box(62, 63.4, 352, 6, 4, 6, 0xe8ecf0).box(62, 67.4, 352, 3, 3, 3, 0xe8ecf0).cone(62, 70.4, 352, 1.8, 3, 0xd8dce4, 4);
    tower(-46, 324, 14, 14, 54, 0x3a3e46, { crown: 'mech' }); for (const dx of [-6.6, 6.6]) for (const dz of [-6.6, 6.6]) city.box(-46 + dx, 0, 324 + dz, 1.4, 54.4, 1.4, 0x52565e);
    city.box(96, 0, 318, 34, 24, 20, 0xc8b898).box(96, 24, 318, 35, 1.2, 21, 0xd8c8a8).box(96, 25.2, 318, 24, 8, 14, 0xc0b090).box(96, 33.2, 318, 25, .8, 15, 0xd8c8a8).box(96, 34, 318, 10, 4, 8, 0xb8a888);
    for (let x = 81; x <= 111; x += 2.5) city.box(x, 3, 307.9, .8, 20, .4, 0xb0a080);/* its columns */ for (let y = 4; y < 23; y += 3.2) for (let x = 82.2; x < 110; x += 2.5) lit.box(x, y, 307.7, 1.2, 1.4, .2, 0xffd9a0);
    for (let x = -120; x < 200; x += 5) city.box(x, 0, 250 + Math.sin(x * .3) * 3, R(3, 4.5), R(5, 9), 5, 0xb8a088);/* the old town's stone fronts */
    city.box(-40, 0, 200, 4, 22, 4, 0xc0b8a8).cone(-40, 22, 200, 2.6, 5, 0x4a6a60);/* the clock tower */
    city.sph(20, -10, 640, 560, 210, 200, 0x3c5a3a).sph(-140, -6, 660, 340, 140, 160, 0x45603e);/* the mountain */ city.box(30, 88, 600, 2, 26, 2, 0xe8e4dc).box(30, 104, 600, 11, 2, 2, 0xe8e4dc);
    for (let z = -160; z < 300; z += 5) city.box(330, 14, z, 3.2, 1, 5.2, 0x5a7a62);/* the bridge deck */ for (let z = -150; z < 300; z += 40) city.box(330, -2, z, 3, 16, 3, 0x8a8478);
    for (let z = -40; z < 160; z += 5) { const h = 4 + Math.sin((z + 40) / 200 * Math.PI) * 14; city.box(328.6, 15, z + 2.5, .4, h, .4, 0x5a7a62).box(331.4, 15, z + 2.5, .4, h, .4, 0x5a7a62).box(328.6, 15 + h, z + 2.5, .4, .4, 5.2, 0x5a7a62).box(331.4, 15 + h, z + 2.5, .4, .4, 5.2, 0x5a7a62); }
    sc.add(g.mesh(S.mat({ vc: true, rough: .95 }))); const gr = grid.mesh(S.mat({ vc: true, transparent: true, opacity: .5 })); gr.userData.noShadow = true; sc.add(gr);
    const cm = city.mesh(S.mat({ vc: true, rough: .9 })); cm.userData.noShadow = true; sc.add(cm);
    const tm = twr.mesh(S.mat({ vc: true, map: facadeTex(), rough: .55, metal: .15 })); tm.userData.noShadow = true; sc.add(tm);
    const lm = lit.mesh(S.mat({ vc: true, lit: 0, transparent: true, opacity: 0 })); lm.userData.noShadow = true; sc.add(lm); S.cityLit = lm;
    // the river, and its glints
    water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2400).rotateX(-Math.PI / 2), S.mat({ color: 0x2f5e7e, rough: .25, metal: .1 })); water.position.set(midX, -1.1, 200); water.userData.noShadow = true; sc.add(water);
    sparkle = new THREE.Mesh(new THREE.PlaneGeometry(600, 300).rotateX(-Math.PI / 2), S.mat({ map: glintTex(), add: true, opacity: .45, color: 0xffe8c8 })); sparkle.material.map.repeat.set(10, 5); sparkle.position.set(midX, -1.05, 80); sc.add(sparkle);
    // clouds, gulls
    const cl = LP({ jitter: .02 }); for (let i = 0; i < 14; i++) { const x = R(-400, 500), y = R(90, 160), z = R(400, 900); for (let k = 0; k < 4; k++) cl.sph(x + k * R(12, 20), y + R(-2, 4), z + R(-8, 8), R(30, 60), R(10, 18), R(20, 36), 0xffffff); }
    const clm = cl.mesh(S.mat({ vc: true, lit: 0, transparent: true, opacity: .8, noFog: true })); clm.userData.noShadow = true; sc.add(clm); S.clouds = clm;
    const gg = LP({ jitter: 0 }).box(-.35, 0, 0, .7, .04, .18, 0xf4f4f0, 0, 0, .3).box(.35, 0, 0, .7, .04, .18, 0xf4f4f0, 0, 0, -.3).geo(), gm = S.mat({ vc: true });
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(gg, gm); m.userData.noShadow = true; sc.add(m); gulls.push({ m, r: R(8, 20), a: R(0, 6.28), y: R(10, 18), s: R(.15, .3) * (i % 2 ? 1 : -1), cx: R(0, ox) }); }
    // the boxes: concrete (instanced), their windows (unlit, lit from inside when the flat is happy), their gardens
    const bx = LP({ jitter: .02 }); bx.uvs = .5; const BL = 2 * CW - .08, BH = CH - .04, BD = CW - .08;
    bx.box(0, 0, 0, BL, BH, BD, 0xffffff).box(0, 0, 0, BL + .04, .1, BD + .04, 0xc8c0b2).box(0, BH - .02, 0, BL + .03, .12, BD + .03, 0xeee8dc);
    for (const sx of [-1, 1]) bx.box(sx * (BL / 2 + .02), .18, 0, .06, .86, 1.3, 0x7a746a); for (const sz of [-1, 1]) for (const x of [-.95, .95]) bx.box(x, .3, sz * (BD / 2 + .02), 1.22, .66, .05, 0x7a746a);
    bx.box(BL / 2 - .5, BH, BD / 2 - .4, .5, .18, .5, 0xb8b0a2); bx.box(BL / 2 - .5, BH + .18, BD / 2 - .4, .56, .04, .56, 0x9a9284);/* a vent, its cap */
    bx.box(0, BH - .14, 0, BL + .07, .04, BD + .07, 0xa8a092);/* the drip under the roof slab */
    for (const sz of [-1, 1]) for (const x of [-.95, .95]) { const z = sz * (BD / 2 + .04); bx.box(x - .6, .28, z, .1, .72, .1, 0xe4ddd0).box(x + .6, .28, z, .1, .72, .1, 0xe4ddd0).box(x, .9, z, 1.3, .1, .1, 0xe4ddd0).box(x, .28, z + sz * .04, 1.4, .08, .18, 0xf0eadf);/* the deep frame, the sill */
      for (const u of [-.19, .19]) bx.box(x + u, .36, z + sz * .05, .04, .54, .04, 0x34363a); bx.box(x, .74, z + sz * .05, 1.1, .035, .04, 0x34363a); }/* mullions and a transom */
    for (const sx of [-1, 1]) { const x = sx * (BL / 2 + .04); bx.box(x, .2, -.66, .1, .9, .1, 0xe4ddd0).box(x, .2, .66, .1, .9, .1, 0xe4ddd0).box(x, .98, 0, .1, .08, 1.42, 0xe4ddd0).box(x + sx * .04, .16, 0, .18, .08, 1.46, 0xf0eadf);
      for (const u of [-.2, .2]) bx.box(x + sx * .05, .24, u, .04, .74, .04, 0x34363a); bx.box(x + sx * .05, .8, 0, .04, .035, 1.18, 0x34363a); }
    const wn = LP({ jitter: 0 }); for (const sx of [-1, 1]) wn.box(sx * (BL / 2 + .05), .24, 0, .03, .74, 1.18, 0xffffff); for (const sz of [-1, 1]) for (const x of [-.95, .95]) wn.box(x, .36, sz * (BD / 2 + .05), 1.1, .54, .03, 0xffffff);
    const bxg = bx.geo(); { const p = bxg.attributes.position, c = bxg.attributes.color; for (let i = 0; i < p.count; i++) { const k = .84 + .16 * clamp(p.getY(i) / .8, 0, 1); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }/* weathering: darker toward its foot */
    boxI = new THREE.InstancedMesh(bxg, S.mat({ vc: true, map: concreteTex(), rough: .88 }), TOT); boxI.frustumCulled = false; sc.add(boxI);
    winI = new THREE.InstancedMesh(wn.geo(), S.mat({ vc: true, lit: 0 }), TOT); winI.frustumCulled = false; winI.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TOT * 3), 3); winI.userData.noShadow = true; sc.add(winI);
    const pl = LP({ jitter: .06 }); pl.box(0, 0, 0, 1.86, .05, 1.86, 0xc4a884); for (let k = -2; k <= 2; k++) { pl.box(k * .37, .05, 0, .02, .005, 1.8, 0x8a7458); pl.box(0, .05, k * .37, 1.8, .005, .02, 0x8a7458); }/* the terrace's tiles */
    for (const [x, z, w, d] of [[0, .86, 1.9, .16], [0, -.86, 1.9, .16], [.86, 0, .16, 1.9]]) { pl.box(x, 0, z, w, .3, d, 0xc8c0b2); pl.box(x, .3, z, w + .02, .03, d + .02, 0xd8d0c2); pl.box(x, .27, z, Math.max(.06, w - .08), .04, Math.max(.06, d - .08), 0x3a2a1c); }/* the planters, their soil */
    for (let k = 0; k < 7; k++) pl.sph(-.8 + k * .27, .36, .88, .32, .24, .26, [0x4f8a3a, 0x62a044, 0x4a7e36][k % 3]).sph(-.8 + k * .27 + .1, .26, .99, .16, .22, .08, 0x3e7a34);/* hedge, spilling over */
    for (let k = 0; k < 6; k++) pl.sph(.88, .36, -.7 + k * .28, .26, .24, .3, [0x62a044, 0x4f8a3a][k % 2]); for (let k = 0; k < 5; k++) pl.sph(-.7 + k * .3, .4, -.86, .12, .12, .12, [0xe06a8a, 0xf0c040, 0xf4f0e8, 0xe8803a, 0xb070d0][k]);
    pl.cyl(-.55, 0, -.45, .045, .8, 0x6a4a30, 8).sph(-.55, 1.0, -.45, .66, .62, .66, 0x3e7a34, 0, 0, 0, 2).sph(-.42, 1.22, -.36, .4, .36, .4, 0x4f8a3a, 0, 0, 0, 2)/* a little tree */
      .cyl(.25, 0, -.1, .02, 1.05, 0x5a5a5a, 6).cone(.25, .92, -.1, .58, .26, 0xe0703a, 12).ball(.25, 1.2, -.1, .03, 0xf4f0e8)/* the parasol */
      .cyl(.25, 0, -.1, .2, .36, 0xf4f0e8, 14, .9).box(-.05, 0, .3, .24, .24, .24, 0xf4f0e8).box(-.05, .24, .41, .24, .22, .03, 0xf4f0e8).box(.55, 0, .3, .24, .24, .24, 0xf4f0e8).box(.55, .24, .41, .24, .22, .03, 0xf4f0e8);/* its table, two chairs */
    plantI = new THREE.InstancedMesh(pl.geo(), S.mat({ vc: true, rough: .9 }), TOT); plantI.frustumCulled = false; sc.add(plantI);
    m4.makeScale(0, 0, 0); for (let i = 0; i < TOT; i++) { boxI.setMatrixAt(i, m4); winI.setMatrixAt(i, m4); plantI.setMatrixAt(i, m4); winI.setColorAt(i, GLASS); }
    ghostM = S.mat({ color: 0xffffff, lit: 0, transparent: true, opacity: .32 }); ghost = new THREE.Mesh(bx.geo(), ghostM); ghost.userData.noShadow = true; sc.add(ghost);
    ghostW = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(BL, BH, BD)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 })); ghostW.geometry.translate(0, BH / 2, 0); sc.add(ghostW);
    markM = S.mat({ color: 0xffe0a0, lit: 0, transparent: true, opacity: .35 }); mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), markM); mark.userData.noShadow = true; sc.add(mark);
    // a tower crane per site; the current one swings its jib over the box it holds
    const YEL = 0xe8b830, mastM = S.mat({ vc: true, metal: .3, rough: .6 }), jibM = S.mat({ vc: true });
    for (const s of sites) { const mast = LP({ jitter: 0 }), x = s.ox + s.L.W * CW + 2, z = s.oz + s.L.D * CW + 2, h = s.L.H * CH + 5; mast.box(x, 0, z, 1.4, .4, 1.4, 0x6a6a6a);
      for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) mast.box(x + a * .6, 0, z + b * .6, .06, h, .06, YEL); for (let y = .5; y < h; y += .8) { mast.box(x, y, z - .24, .48, .035, .035, YEL).box(x, y, z + .24, .48, .035, .035, YEL).box(x - .24, y, z, .035, .035, .48, YEL).box(x + .24, y, z, .035, .035, .48, YEL); }
      const jib = LP({ jitter: 0 }); jib.box(7, 0, 0, 16, .28, .28, YEL).box(-2.5, 0, 0, 5, .24, .4, YEL).box(-4.2, -.5, 0, 1, .9, .9, 0x6a6a6a).box(0, .1, 0, .5, 1.6, .5, YEL).box(.3, -.5, 0, .8, .7, .7, 0x3a4a5a)
        .box(0, 2.4, 0, .1, .1, .1, 0xff4030); for (let k = 0; k < 15; k++) jib.box(k + .5, .28, 0, .03, .03, .3, 0xc89820, 0, 0, .6);
      const j = new THREE.Group(), all = new THREE.Group(); j.add(jib.mesh(jibM)); j.position.set(x, h, z); j.rotation.y = Math.PI * .8; all.add(mast.mesh(mastM), j); sc.add(all); cranes.push({ all, j, x, z, h, ry: Math.PI * .8, d: 6 }); }
    hook = new THREE.Mesh(LP({ jitter: 0 }).box(0, 0, 0, .5, .3, .3, 0x3a3a3a).box(-.8, -.2, 0, 1.8, .06, .06, 0x2a2a2a).geo(), S.mat({ vc: true, metal: .5, rough: .4 })); sc.add(hook);
    cable = new THREE.Mesh(new THREE.BoxGeometry(.04, 1, .04).translate(0, -.5, 0), S.mat({ color: 0x222222 })); cable.userData.noShadow = true; sc.add(cable);
    dog = mikoMesh(S.mat({ vc: true })); dog.scale.setScalar(.55); sc.add(dog);
    ready = true; }
  // ---------------------------------------------------------------- placing the instances
  const gi = (li, bi) => BASE[li] + bi;
  function boxMatrix(si, b, yOff, out) { const s = sites[si], x = s.ox + (b.x + (b.rot ? .5 : 1)) * CW, z = s.oz + (b.z + (b.rot ? 1 : .5)) * CW, y = b.y * CH + yOff; q.setFromEuler(e3.set(0, b.rot ? Math.PI / 2 : 0, 0)); return out.compose(v3.set(x, y, z), q, sc3.set(1, 1, 1)); }
  function syncSite(si) { const s = sites[si], r = s.s.solve(); s.res = r;
    for (let i = 0; i < s.L.N; i++) { const a = ANIM[gi(si, i)], b = s.s.boxes[i]; a.g = b ? r.garden[i] : null; a.happy = b ? r.happy[i] : false; if (!b) { a.k = 0; a.w = 0; a.drop = 0; } } return r; }
  function hideAll() { m4.makeScale(0, 0, 0); for (let i = 0; i < TOT; i++) { boxI.setMatrixAt(i, m4); winI.setMatrixAt(i, m4); plantI.setMatrixAt(i, m4); const a = ANIM[i]; a.k = a.w = a.drop = 0; a.g = null; a.happy = false; } }
  function updInst(dt, lightsOn) { for (let si = 0; si < sites.length; si++) { const s = sites[si];
      for (let i = 0; i < s.L.N; i++) { const idx = gi(si, i), a = ANIM[idx], b = s.s.boxes[i];
        if (!b) { m4.makeScale(0, 0, 0); boxI.setMatrixAt(idx, m4); winI.setMatrixAt(idx, m4); plantI.setMatrixAt(idx, m4); continue; }
        a.drop = Math.max(0, a.drop - dt * 2.6); const yo = a.drop * a.drop * 7; boxMatrix(si, b, yo, m4); boxI.setMatrixAt(idx, m4); winI.setMatrixAt(idx, m4);
        a.k = clamp(a.k + (a.happy && a.g ? dt * 1.4 : -dt * 3), 0, 1); a.w = clamp(a.w + ((a.happy || lightsOn > .5) && lightsOn > 0 ? dt * .9 : -dt * 2), 0, 1);
        if (a.g && a.k > 0) { const k = a.k * a.k * (3 - 2 * a.k); m4.compose(v3.set(s.ox + (a.g.x + .5) * CW, a.g.y * CH, s.oz + (a.g.z + .5) * CW), q.identity(), sc3.set(.6 + .4 * k, Math.max(.001, k), .6 + .4 * k)); } else m4.makeScale(0, 0, 0); plantI.setMatrixAt(idx, m4);
        const flick = a.w * (.92 + .08 * Math.sin(K.t * 3 + idx * 1.7)) * (.6 + .4 * lightsOn); col.copy(GLASS).lerp(WARM, flick); winI.setColorAt(idx, col); } }
    boxI.instanceMatrix.needsUpdate = winI.instanceMatrix.needsUpdate = plantI.instanceMatrix.needsUpdate = true; winI.instanceColor.needsUpdate = true; }
  // ---------------------------------------------------------------- the day: sky, sun and shadows
  let skyKey = -1;
  function setDay(p, L) { let i = 0; while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++; const A = SKY[i], B = SKY[i + 1], k = clamp((p - A[0]) / (B[0] - A[0]), 0, 1);
    const mix = (a, b) => cA.set(a).lerp(cB.set(b), k).getHex(); const top = mix(A[1], B[1]), hor = mix(A[2], B[2]), fog = mix(A[3], B[3]);
    const key = Math.round(p * 200); if (key !== skyKey) { skyKey = key; S.setSky(top, hor, fog); }
    S.sun.color.copy(lin(mix(A[4], B[4]))); S.sun.intensity = lerp(A[5], B[5], k) * Math.PI * .75; S.hemi.intensity = (.55 + .25 * lerp(A[5], B[5], k)) * Math.PI * .5; S.opts.exposure = lerp(A[6], B[6], k);
    const [dx, dz] = L.sun, az = (p - .5) * .5, ca = Math.cos(az), sa = Math.sin(az); S.setLight([-(dx * ca - dz * sa) * CW, CH * (1.05 - Math.max(0, p - .85) * 1.6), (dx * sa + dz * ca) * CW]);
    S.cityLit.material.opacity = clamp((p - .78) * 5, 0, 1); S.clouds.material.uniforms.uColor.value.set(mix(0xffffff, 0xffd0b0)); sparkle.material.uniforms.uColor.value.set(mix(A[4], B[4])); }
  // ---------------------------------------------------------------- input and rules
  const cur = () => sites[st.lv];
  function clampCur() { const L = cur().L; st.cx = clamp(st.cx, 0, L.W - (st.rot ? 1 : 2)); st.cz = clamp(st.cz, 0, L.D - (st.rot ? 2 : 1)); }
  function predict() { const key = st.lv + ':' + st.cx + ':' + st.cz + ':' + st.rot + ':' + cur().s.boxes.length; if (key === st.predKey) return st.pred; st.predKey = key; const s = cur().s;
    const before = s.solve().ok, b = s.place(st.cx, st.cz, st.rot); if (!b) return (st.pred = { y: -1 }); const r = s.solve(), i = s.boxes.length - 1; s.undo();
    return (st.pred = { y: b.y, sun: r.sun[i], garden: !!r.garden[i], lose: r.ok < before + (r.happy[i] ? 1 : 0) }); }
  function placeBox(self) { const s = cur(); if (s.s.boxes.length >= s.L.N) { K.sfx.note('marimba', 57, { v: .04, fb: () => K.sfx.tone(220, .12, 'triangle', .04) }); return; }
    const b = s.s.place(st.cx, st.cz, st.rot); if (!b) { K.sfx.play('shared/marimba_f1', { vol: .14, fb: () => K.sfx.tone(180, .16, 'triangle', .05, 0, 140) }); K.shake = .1; return; }
    const a = ANIM[gi(st.lv, b.i)]; a.drop = 1; a.k = 0; a.w = 0; st.predKey = ''; const before = s.res ? s.res.ok : 0, r = syncSite(st.lv);
    K.sfx.play('habitat/place', { vol: .55, rate: R(.75, .95), at: .3, fb: () => { K.sfx.noise(.25, 300, .12, .3, 'lowpass'); K.sfx.kick(.3, .18); } }); if (r.ok > before) [0, 4, 7, 11].slice(0, 1 + Math.min(3, r.ok - before)).forEach((n, k) => K.sfx.note('kalimba', 72 + n + (r.ok % 3) * 2 - 12, { v: .045, at: .45 + k * .09, fb: () => K.sfx.pluck(72 + n + (r.ok % 3) * 2, .9, .04, .45 + k * .09, 'sine') }));
    if (r.won) { st.phase = 'done'; st.pt = 0; self.score += s.L.N * 100 + Math.round((1 - st.p) * s.L.day) * 3; K.sfx.chordR('vibes', [60, 64, 67, 72], { v: .03, at: .5, fb: () => K.sfx.chord([60, 64, 67, 72], 2.4, .03, .5, 'sine', .3) }); K.sfx.chordR('glock', [72, 76, 79, 84, 88], { v: .03, at: .7, arp: .12, fb: () => [72, 76, 79, 84, 88].forEach((n, k) => K.sfx.pluck(n, .8, .035, .7 + k * .12, 'sine')) }); }
    else if (s.s.boxes.length === s.L.N) K.sfx.note('marimba', 64, { v: .035, at: .5, fb: () => K.sfx.tone(330, .3, 'sine', .03, .5, 300) }); }
  function undoBox() { const s = cur(); if (!s.s.boxes.length) return; s.s.undo(); st.predKey = ''; syncSite(st.lv); K.sfx.play('shared/wood', { vol: .18, rate: .8, fb: () => K.sfx.tone(520, .1, 'sine', .04, 0, 380) }); }
  function nextSite(self) { st.lv++; if (st.lv >= sites.length) { st.phase = 'end'; st.pt = 0; self.overTitle = 'Habitat 67'; return; }
    st.phase = 'card'; st.pt = 0; st.p = 0; st.cx = 0; st.cz = 0; st.rot = 0; st.predKey = ''; syncSite(st.lv); }
  // ---------------------------------------------------------------- camera
  function camFor(si, out, look, t) { const s = sites[si], cx = s.ox + s.L.W * CW / 2, cz = s.oz + s.L.D * CW / 2, d = 10.5 + s.L.W * 1.15;
    out.set(-(cx - d * .38 + Math.sin(t * .1) * .5), 3.2 + s.L.H * 1.45, cz - d); look.set(-(cx + .4), s.L.H * CH * .42, cz + 1); }
  const camP = new THREE.Vector3(), camL = new THREE.Vector3(), tP = new THREE.Vector3(), tL = new THREE.Vector3();
  function proj(x, y, z) { v3.set(-x, y, z).project(S.cam); return v3.z < 1 ? [(v3.x + 1) / 2 * LW, (1 - v3.y) / 2 * LH] : null; }
  // ---------------------------------------------------------------- 2D bits
  function sunIcon(x, y, on, r = 3.2) { const col = on ? '#f2b640' : 'rgba(243,234,216,.28)'; if (on) K.glow(x, y, r * 3.2, .5); c.strokeStyle = col; c.lineWidth = .8; c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); c.lineTo(x + Math.cos(a) * r * 1.85, y + Math.sin(a) * r * 1.85); } c.stroke(); K.disc(x, y, r, col); }
  function leafIcon(x, y, on, r = 3.4) { c.fillStyle = on ? '#7ac25a' : 'rgba(243,234,216,.28)'; c.beginPath(); c.ellipse(x, y, r * .6, r, .7, 0, 6.2832); c.fill(); c.strokeStyle = on ? '#3a6a2a' : 'rgba(0,0,0,.3)'; c.lineWidth = .5; c.beginPath(); c.moveTo(x - r * .55, y + r * .6); c.lineTo(x + r * .5, y - r * .6); c.stroke(); }
  function card(title, line, sub, a) { if (a <= 0) return; c.globalAlpha = a; const g = c.createLinearGradient(0, 120, 0, 216); g.addColorStop(0, 'rgba(8,10,22,0)'); g.addColorStop(.5, 'rgba(8,10,22,.55)'); g.addColorStop(1, 'rgba(8,10,22,.7)'); c.fillStyle = g; c.fillRect(0, 120, LW, 96);
    if (sub) K.caps(sub, LW / 2, 166, 6, '#e8b664', 1, 2); K.serif(title, LW / 2, 186, 20, '#f3ead8', 1); K.serif(line, LW / 2, 202, 10, 'rgba(243,234,216,.8)', 1, 300); c.globalAlpha = 1; }
  function showcase() { for (let i = 0; i < sites.length; i++) { const s = sites[i]; s.s.clear(); for (const [x, z, r] of DEMO[i]) s.s.place(x, z, r); syncSite(i); for (let k = 0; k < s.L.N; k++) { const a = ANIM[gi(i, k)]; a.k = 1; a.w = 1; a.drop = 0; } } }
  function placeCrane(dt, tx, tz, ty, active) { for (let i = 0; i < cranes.length; i++) { const cr = cranes[i], on = active && i === st.lv; cr.all.visible = st.show ? false : i >= st.lv && st.phase !== 'end';
      if (on) { const dx = tx - cr.x, dz = tz - cr.z, want = Math.atan2(-dz, dx); let d = want - cr.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); cr.ry += d * Math.min(1, dt * 5); cr.d = lerp(cr.d, clamp(Math.hypot(dx, dz), 2, 15.5), Math.min(1, dt * 5)); }
      cr.j.rotation.y = cr.ry; if (on) { const hx = cr.x + Math.cos(cr.ry) * cr.d, hz = cr.z - Math.sin(cr.ry) * cr.d, top = cr.h - .3, hy = Math.min(top - .5, ty);
        hook.position.set(hx, hy, hz); hook.rotation.y = st.rot ? Math.PI / 2 : 0; cable.position.set(hx, top, hz); cable.scale.y = Math.max(.1, top - hy); } } }
  // ---------------------------------------------------------------- the frame
  function render(dt, play) { const s = cur() || sites[sites.length - 1], L = s.L;
    for (const gl of gulls) { gl.a += gl.s * dt; gl.m.position.set(gl.cx + Math.cos(gl.a) * gl.r, gl.y + Math.sin(gl.a * 3) * .6, 6 + Math.sin(gl.a) * gl.r); gl.m.rotation.set(0, -gl.a + (gl.s > 0 ? 0 : Math.PI), Math.sin(K.t * 6 + gl.r) * .3); }
    sparkle.material.map.offset.set((K.t * .004) % 1, (K.t * .011) % 1); water.position.y = -1.1 + Math.sin(K.t * .7) * .03;
    const showG = play && st.phase === 'play' && s.s.boxes.length < L.N; ghost.visible = ghostW.visible = mark.visible = hook.visible = cable.visible = showG;
    if (showG) { const pr = predict(), ok = pr.y >= 0, b = { x: st.cx, z: st.cz, rot: st.rot, y: Math.max(0, pr.y) };
      boxMatrix(st.lv, b, .02 + Math.sin(K.t * 3) * .03, m4); m4.decompose(ghost.position, ghost.quaternion, ghost.scale); ghostW.position.copy(ghost.position); ghostW.quaternion.copy(ghost.quaternion);
      const happy = ok && pr.sun && pr.garden; ghostM.uniforms.uColor.value.set(!ok ? 0xff6050 : happy ? 0xfff0c8 : 0xffb070); ghostM.uniforms.uOpacity.value = .22 + .1 * Math.sin(K.t * 4);
      ghostW.material.color.copy(lin(!ok ? 0xff6050 : happy ? 0xfff4d8 : 0xffc080));
      mark.position.set(ghost.position.x, .1, ghost.position.z); mark.rotation.y = st.rot ? Math.PI / 2 : 0; mark.scale.set(2 * CW - .2, 1, CW - .2); markM.uniforms.uColor.value.set(happy ? 0xfff0b0 : 0xffb070);
      placeCrane(dt, ghost.position.x, ghost.position.z, ghost.position.y + CH + 1.6, true); }
    else placeCrane(dt, 0, 0, 0, false);
    // Miko trots along the pier to the site being built and sits facing it
    const tx = s.ox + L.W * CW + 1.4; st.dogX = st.dogX || tx; const mv = clamp(tx - st.dogX, -dt * 5, dt * 5); st.dogX += mv; st.dogT += dt * (Math.abs(mv) > .001 ? 12 : 0);
    dog.position.set(st.dogX, 0, s.oz - 1.6); dog.rotation.y = Math.abs(mv) > .001 ? Math.PI / 2 * Math.sign(mv) : lerp(dog.rotation.y, -.7, Math.min(1, dt * 3)); dog.gait(st.dogT, Math.abs(mv) > .001 ? 1 : 0);
    S.draw(K); }
  return { overTitle: '',
    init() { if (!ready) build(); K.sfx.preload(['habitat/music', 'habitat/place', 'habitat/ratchet', 'shared/claves', 'shared/wood', 'shared/marimba_f1', 'marimba', 'kalimba', 'vibes', 'harp', 'glock']);/* (CC0: a calm loop, concrete set down) */ for (const s of sites) s.s.clear(); hideAll(); for (let i = 0; i < sites.length; i++) syncSite(i);
      Object.assign(st, { show: false, won: false, lv: 0, cx: 0, cz: 0, rot: 0, p: 0, phase: 'card', pt: 0, pred: null, predKey: '', dogX: sites[0].ox - 6, end: 0, ok: 0 }); this.score = 0; this.overTitle = '';
      camFor(0, camP, camL, 0); camP.x -= 10; camP.y += 4; skyKey = -1; },
    press(k) { if (st.phase === 'card' && st.pt > .6 && (k === 'Space')) { st.phase = 'play'; return; }
      if (st.phase !== 'play') return; const s = cur();
      if (k === 'ArrowLeft' || k === 'KeyA') st.cx--; else if (k === 'ArrowRight' || k === 'KeyD') st.cx++; else if (k === 'ArrowUp' || k === 'KeyW') st.cz++; else if (k === 'ArrowDown' || k === 'KeyS') st.cz--;
      else if (k === 'KeyR') { st.rot ^= 1; K.sfx.play('habitat/ratchet', { vol: .2, fb: () => K.sfx.tone(700, .05, 'sine', .03) }); } else if (k === 'Space') return placeBox(this); else if (k === 'KeyZ' || k === 'KeyU') return undoBox(); else return;
      const ox = st.cx, oz = st.cz; clampCur(); if (k !== 'KeyR') K.sfx.play('shared/claves', { vol: .1, rate: ox === st.cx && oz === st.cz ? 1.4 : 1, fb: () => K.sfx.tone(ox === st.cx && oz === st.cz ? 1300 : 900, .03, 'sine', .02) }); if (s) { /* moved */ } },
    step(dt) { K.sfx.music.play('habitat/music', { vol: .6, fb: SONG }); st.pt += dt; const s = cur();
      if (st.phase === 'card') { if (st.pt > 5.5) st.phase = 'play'; }
      else if (st.phase === 'play') { st.p += dt / s.L.day; if (st.p >= 1) { st.p = 1; st.phase = 'lost'; st.pt = 0; this.overTitle = 'Nightfall'; K.sfx.chordR('harp', [45, 52, 57, 60], { v: .035, arp: .06, fb: () => K.sfx.chord([45, 52, 57, 60], 3, .03, 0, 'sine', .4) }); } }
      else if (st.phase === 'done') { st.p = Math.min(1, st.p + dt * .02); if (st.pt > 2.6) nextSite(this); }
      else if (st.phase === 'lost') { if (st.pt > 3.6) { st.phase = 'over'; st.line = 'The crane rests until morning'; K.end(); } }
      else if (st.phase === 'end') { st.p = Math.min(.985, st.p + dt * .09); if (st.pt > 7.5) { st.phase = 'over'; st.won = true; st.line = 'Habitat 67, still lived in'; K.end(); } } },
    draw() { const dt = K.dt, play = true, si = Math.min(st.lv, sites.length - 1), end = st.phase === 'end' || (st.phase === 'over' && st.won);
      setDay(end ? Math.max(st.p, .9) : st.p, sites[si].L); updInst(dt, end ? 1 : clamp((st.p - .8) * 6, 0, 1) * (st.phase === 'lost' ? .4 : 1));
      if (end) { const a = st.pt * .07, mid = (sites[sites.length - 1].ox + sites[sites.length - 1].L.W * CW) / 2; tP.set(-(mid - 30 + Math.sin(a) * 8), 13 - st.pt * .3, -30 - st.pt * 1.2); tL.set(-mid, 3, 2); }
      else camFor(si, tP, tL, K.t); const kk = Math.min(1, dt * (end ? .9 : 2.2)); camP.lerp(tP, kk); camL.lerp(tL, kk); S.cam.position.copy(camP); S.cam.lookAt(camL);
      render(dt, play);
      const s = sites[si], L = s.L;
      // the boxes that want something: a dim sun or leaf over them
      if (st.phase === 'play' || st.phase === 'done') for (let i = 0; i < s.s.boxes.length; i++) { const b = s.s.boxes[i], r = s.res; if (!r || r.happy[i]) continue; const a = ANIM[gi(si, i)]; if (a.drop > .05) continue;
        const p = proj(s.ox + (b.x + (b.rot ? .5 : 1)) * CW, (b.y + 1) * CH + .5, s.oz + (b.z + (b.rot ? 1 : .5)) * CW); if (!p) continue; const bob = Math.sin(K.t * 3 + i) * 1;
        c.fillStyle = 'rgba(8,10,22,.5)'; c.beginPath(); c.roundRect ? c.roundRect(p[0] - 10, p[1] - 6 + bob, 20, 12, 6) : c.rect(p[0] - 10, p[1] - 6 + bob, 20, 12); c.fill(); sunIcon(p[0] - 4.5, p[1] + bob, r.sun[i], 2.2); leafIcon(p[0] + 4.5, p[1] + bob, !!r.garden[i], 2.6); }
      if (st.phase === 'play' && s.s.boxes.length < L.N) { const pr = predict(); const p = proj(ghost.position.x, ghost.position.y + CH + .7, ghost.position.z);
        if (p && pr.y >= 0) { c.fillStyle = 'rgba(8,10,22,.55)'; c.beginPath(); c.roundRect ? c.roundRect(p[0] - 13, p[1] - 8, 26, 16, 8) : c.rect(p[0] - 13, p[1] - 8, 26, 16); c.fill(); sunIcon(p[0] - 6, p[1], pr.sun, 2.8); leafIcon(p[0] + 6, p[1], pr.garden, 3.2);
          if (pr.lose) { K.caps('SHADE', p[0], p[1] - 11, 5, '#ff9a7a', 1, 1); } } else if (p) K.caps('TOO HIGH', p[0], p[1], 5.5, '#ff9a7a', 1, 1); }
      // HUD: score, the day, the boxes still on the crane, the sun's arc
      K.hud(this.score, 'DAY ' + (si + 1) + ' / ' + sites.length, -1, K.hs.habitat);
      if (st.phase !== 'end') { const n = L.N, left = n - s.s.boxes.length, x0 = 10; K.caps('BOXES', x0, LH - 18, 5, 'rgba(243,234,216,.6)', 0, 2);
        for (let i = 0; i < n; i++) { const on = i < left; c.fillStyle = on ? '#e2dacb' : 'rgba(243,234,216,.16)'; c.fillRect(x0 + i * 9, LH - 13, 7.4, 4); if (on) { c.fillStyle = 'rgba(40,50,70,.6)'; c.fillRect(x0 + i * 9 + 1, LH - 12, 2, 1.6); c.fillRect(x0 + i * 9 + 4.4, LH - 12, 2, 1.6); } }
        const ok = s.res ? s.res.ok : 0; K.caps(ok + ' / ' + n, x0 + n * 9 + 6, LH - 9.5, 6, ok === n ? '#e8b664' : 'rgba(243,234,216,.7)', 0, 1);
        const cx = LW - 26, cy = LH - 8, rr = 16; c.strokeStyle = 'rgba(243,234,216,.25)'; c.lineWidth = .8; c.beginPath(); c.arc(cx, cy, rr, Math.PI, 0); c.stroke();
        c.strokeStyle = st.p > .8 ? '#f08a5a' : '#e8b664'; c.beginPath(); c.arc(cx, cy, rr, Math.PI, Math.PI + Math.PI * st.p); c.stroke(); const a = Math.PI + Math.PI * st.p; sunIcon(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, true, 2);
        if (st.phase === 'play' && s.s.boxes.length === n && !s.res.won && K.blink(2)) K.caps('Z  UNDO', LW / 2, LH - 10, 6, '#f3ead8', 1, 2); }
      if (st.phase === 'card') { const a = Math.min(1, st.pt * 2, (5.5 - st.pt) * 2), l = LORE[si]; card(l[0], l[1], 'DAY ' + (si + 1), a); }
      if (st.phase === 'done') { const a = Math.min(1, st.pt * 3, (2.6 - st.pt) * 3); c.globalAlpha = clamp(a, 0, 1); K.serif('Every flat in the sun', LW / 2, 44, 13, '#f3ead8', 1); c.globalAlpha = 1; }
      if (st.phase === 'lost') card('Nightfall', 'The crane rests until morning', '', Math.min(1, st.pt * 2));
      if (st.phase === 'end') card('Habitat 67', 'For everyone a garden', 'CITÉ DU HAVRE', Math.min(1, st.pt * .8));
      if (st.phase === 'over') K.serif(st.line, LW / 2, 194, 11, '#f3ead8', 1); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!ready) build(); st.show = true; if (!this._show) { this._show = true; showcase(); st.p = .82; skyKey = -1; }
      const t = K.t * .05, mid = (sites[sites.length - 1].ox + sites[sites.length - 1].L.W * CW) / 2; S.cam.position.set(-(mid + 6 + Math.sin(t) * 26), 6.5, -24 + Math.cos(t) * 4); S.cam.lookAt(-(mid + 10), 3.2, 4);
      setDay(.82, LEVELS[0]); updInst(dt, 1); st.lv = 0; render(dt, false); },
    exit() { if (S) { S.free(); S = null; } ready = false; cranes = []; gulls = []; this._show = false; } }; }
