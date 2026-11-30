// ============================================================================
//  Métro's set, built once per game: a 10 m piece of double-track box tunnel (rolling ways, guide bars, pillars between the
//  tracks, cable trays, a walkway, an emergency lamp), a station hall (two side platforms, tiled walls tinted by the line's colour,
//  a footbridge over the tracks with stairs down to each platform, signs with the name and the direction, benches, posters, dead
//  tubes, cracked tiles and fallen plaster), the way up to the street (a stair to a steel shutter, open at the way out), the short
//  passage between the halls of a transfer station, MR-73 trains, fallen concrete, cracked sections, flooded track, speed boards,
//  the buffer at the end of a line, and the thing in the dark.
//  A hall is symmetric under a half turn about (x -1.8, z 25), so a train on either track sees the same station ahead: the hall's
//  frame is the same for a ride either way. Hall coordinates: our track at x 0 (heading -z), the other at x -3.6, platforms at
//  x 1.6..6.2 and -9.8..-5.2 (top at y 1.1), walls beyond, the footbridge at z 23..27 (top at y 5), the hall from z -10 to 60.
// ============================================================================
import { LP, THREE } from './ps1.js';

export const LX = -3.6, D = 230, SEG = 10, HX = 18, CEIL = 7.6;
const cv = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
const texOf = (o, rep = true) => { const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const FONT = (w, px) => `${w} ${px}px "Josefin Sans", "Helvetica Neue", Arial, sans-serif`;

// ---------------------------------------------------------------- textures
function concreteTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(19); g.fillStyle = '#8a857c'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 70; k++) { const x = r() * n, y = r() * n, R = 8 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, r() < .65 ? 'rgba(40,36,30,.2)' : 'rgba(255,250,240,.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  for (let k = 0; k < 16; k++) { const x = r() * n, gr = g.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, 'rgba(30,26,22,.25)'); gr.addColorStop(1, 'rgba(30,26,22,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2 + r() * 4, n * (.3 + r() * .6)); }
  g.fillStyle = 'rgba(30,28,24,.35)'; g.fillRect(0, 0, n, 3); g.fillRect(0, 0, 3, n);
  const im = g.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - .5) * 26; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0);
  return texOf(o); }
function tileTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(29), t = 32; g.fillStyle = '#7a766e'; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += t) for (let x = 0; x < n; x += t) { const v = 222 + r() * 26 | 0, gr = g.createLinearGradient(x, y, x + t, y + t); gr.addColorStop(0, `rgb(${v},${v},${v})`); gr.addColorStop(1, `rgb(${v - 30},${v - 30},${v - 28})`); g.fillStyle = gr; g.fillRect(x + 2, y + 2, t - 4, t - 4);
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 4, y + 4, t * .4, 2); if (r() < .1) { g.fillStyle = 'rgba(40,34,26,.35)'; g.fillRect(x + 2, y + 2 + r() * t * .6, t - 4, 4 + r() * 8); } }
  return texOf(o); }
function posterTex() { const o = cv(512, 320), g = o.getContext('2d'), W = 256, H = 160;
  const cell = (i, bg, draw, word, fg) => { const x = (i & 1) * W, y = (i >> 1) * H; g.save(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, W, H); draw(); g.fillStyle = fg; g.font = FONT(700, 26); g.textAlign = 'center'; g.fillText(word, W / 2, H - 18);
    g.fillStyle = 'rgba(30,24,16,.25)'; for (let k = 0; k < 5; k++) g.fillRect(k * 53 % W, 0, 2, H); g.restore(); };
  cell(0, '#1a1a3a', () => { g.fillStyle = '#e8a03a'; g.beginPath(); g.arc(128, 62, 40, 0, 6.2832); g.fill(); g.fillStyle = '#1a1a3a'; g.fillRect(118, 30, 6, 70); g.beginPath(); g.ellipse(112, 100, 16, 10, -.4, 0, 6.2832); g.fill(); }, 'JAZZ', '#f4ead8');
  cell(1, '#e8e2d6', () => { g.fillStyle = '#b83a3a'; g.fillRect(70, 30, 116, 74); g.fillStyle = '#2a4a7a'; g.beginPath(); g.arc(150, 66, 26, 0, 6.2832); g.fill(); g.fillStyle = '#e8b040'; g.fillRect(84, 44, 40, 40); }, 'MUSÉE', '#1a1a22');
  cell(2, '#c86a2a', () => { g.strokeStyle = '#f0d8a0'; g.lineWidth = 18; for (const [x, yy] of [[92, 66], [164, 60]]) { g.beginPath(); g.arc(x, yy, 26, 0, 6.2832); g.stroke(); } }, 'BAGELS', '#fff4e0');
  cell(3, '#16305e', () => { g.strokeStyle = '#e8f0ff'; g.lineWidth = 4; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(128, 64); g.lineTo(128 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); g.stroke(); } }, 'NUIT BLANCHE', '#e8f0ff');
  return texOf(o, false); }
// cracks: dark forked lines, a few spalled patches, on transparent
function crackTex(seed) { const w = 512, h = 128, o = cv(w, h), g = o.getContext('2d'), r = rng(seed);
  const fork = (x, y, a, len, wd) => { g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < len; i++) { a += (r() - .5) * .9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); if (r() < .08 && wd > .8) { g.stroke(); fork(x, y, a + (r() < .5 ? 1 : -1) * (.6 + r() * .6), len * .5 | 0, wd * .6); g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  for (let k = 0; k < 4; k++) { const x = r() * w, y = r() * h; const gr = g.createRadialGradient(x, y, 0, x, y, 30); gr.addColorStop(0, 'rgba(70,62,52,.55)'); gr.addColorStop(1, 'rgba(70,62,52,0)'); g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60); }
  g.strokeStyle = 'rgba(10,8,6,.92)'; g.lineCap = 'round'; for (let k = 0; k < 5; k++) fork(r() * w, r() * h, r() * 6.28, 30 + r() * 40, 2.6);
  return texOf(o, false); }
function boardTex() { const o = cv(128, 128), g = o.getContext('2d'); g.fillStyle = '#f2c200'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#111'; g.lineWidth = 8; g.strokeRect(8, 8, 112, 112);
  g.fillStyle = '#111'; g.font = FONT(700, 64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('30', 64, 70); return texOf(o, false); }
function sortieTex() { const o = cv(256, 64), g = o.getContext('2d'); g.fillStyle = '#0c6a3a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#e8fff0'; g.font = FONT(700, 34); g.textBaseline = 'middle'; g.fillText('SORTIE', 70, 36);
  g.beginPath(); g.moveTo(16, 32); g.lineTo(40, 14); g.lineTo(40, 24); g.lineTo(56, 24); g.lineTo(56, 40); g.lineTo(40, 40); g.lineTo(40, 50); g.closePath(); g.fill(); return texOf(o, false); }
function skyTex() { const o = cv(64, 128), g = o.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#0a1430'); gr.addColorStop(.6, '#30385a'); gr.addColorStop(1, '#c87a4a'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); return texOf(o, false); }
export function glowTex() { const o = cv(64, 64), g = o.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return texOf(o, false); }

// the round métro arrow, drawn: a disc with an arrow pointing down
function arrowMark(g, x, y, r, fg, bg) { g.fillStyle = fg; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.fillStyle = bg; g.beginPath();
  g.moveTo(x, y + r * .7); g.lineTo(x - r * .55, y + r * .1); g.lineTo(x - r * .2, y + r * .1); g.lineTo(x - r * .2, y - r * .62); g.lineTo(x + r * .2, y - r * .62); g.lineTo(x + r * .2, y + r * .1); g.lineTo(x + r * .55, y + r * .1); g.closePath(); g.fill(); }
export function drawName(sg, name, col) { const g = sg.c.getContext('2d'), w = sg.c.width, h = sg.c.height; g.clearRect(0, 0, w, h); g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, h - 8, w, 8);
  arrowMark(g, h * .5, h * .46, h * .3, '#f0f0ee', '#121214'); g.fillStyle = '#f4f4f2'; g.font = FONT(600, h * .5 | 0); g.textBaseline = 'middle'; g.fillText(name, h * 1.0, h * .5, w - h * 1.15); sg.t.needsUpdate = true; }
export function drawDir(sg, num, col, name) { const g = sg.c.getContext('2d'), w = sg.c.width, h = sg.c.height; g.clearRect(0, 0, w, h); g.fillStyle = '#18181c'; g.fillRect(0, 0, w, h);
  g.fillStyle = col; g.beginPath(); g.arc(h * .5, h * .5, h * .32, 0, 6.2832); g.fill(); g.fillStyle = '#111'; g.font = FONT(700, h * .4 | 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), h * .5, h * .54);
  g.textAlign = 'left'; g.fillStyle = '#b8b8b4'; g.font = FONT(600, h * .24 | 0); g.fillText('DIRECTION', h * 1.0, h * .3); g.fillStyle = '#f4f4f2'; g.font = FONT(600, h * .4 | 0); g.fillText(name, h * 1.0, h * .66, w - h * 1.2); sg.t.needsUpdate = true; }

// vertex shade by height (darker low down)
function shadeY(geo, y0, y1, k0, k1) { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))), k = k0 + (k1 - k0) * t; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return geo; }
// the rubber-tyre track: rolling ways, steel rails, guide bars, ties
function track(b, x, z0, len) { for (const s of [-1, 1]) b.box(x + s * .72, 0, z0 - len / 2, .3, .14, len, 0x5e5e64).box(x + s * .6, 0, z0 - len / 2, .07, .17, len, 0x8a8a94).box(x + s * 1.35, 0, z0 - len / 2, .1, .34, len, 0x4e4e56);
  for (let z = z0 - .6; z > z0 - len; z -= 1.2) b.box(x, -.02, z, 3, .1, .28, 0x3e3c38); }
// a piece and its half-turn twin about (x -1.8, z 25): the hall's symmetry
const MX = x => LX - x, MZ = z => 50 - z;
function both(b, m, x, y, z, ...a) { b[m](x, y, z, ...a); const r = a.slice(); if (r.length >= 5) r[4] = (r[4] || 0) + Math.PI; else { while (r.length < 4) r.push(m === 'quad' ? -Math.PI / 2 : undefined); r[4] = Math.PI; } b[m](MX(x), y, MZ(z), ...r); return b; }

export function buildWorld(S) { const W = {}, sc = S.scene, mat = o => S.mat(o);
  const conc = concreteTex(), tiles = tileTex(), posters = posterTex(), crk = [crackTex(5), crackTex(17)], board = boardTex(), glow = glowTex();
  W.tex = { glow }; W.mats = {};
  const mConc = mat({ vc: true, map: conc, rough: .92 }), mEm = mat({ vc: true, lit: 0 }), mMisc = mat({ vc: true, rough: .6, metal: .15 });
  const mTube = mat({ color: 0xfff6e0, lit: 0 }); W.mats.tube = mTube;
  const mEmg = mat({ vc: true, lit: 0 }); W.mats.emg = mEmg;/* the emergency lamps: dimmed in a power cut */
  // ---------------------------------------------------------------- the tunnel: two 10 m pieces (lamp right, lamp left)
  const TW = 3.2, TH = 5.2, TL = LX - 3.2, TC = (TW + TL) / 2, TWD = TW - TL;
  const segGeo = side => { const t = LP({ jitter: .04 }); t.uvs = 1 / 4;
    t.quad(TC, 0, -5, TWD, 10, 0x4e4a44).quad(TW, TH / 2, -5, 10, TH, 0x86817a, 0, -Math.PI / 2).quad(TL, TH / 2, -5, 10, TH, 0x7a766e, 0, Math.PI / 2).quad(TC, TH, -5, TWD, 10, 0x5a5650, Math.PI / 2);
    t.box(TW - .1, 0, -.3, .3, TH, .6, 0x6e6a62).box(TL + .1, 0, -.3, .3, TH, .6, 0x6e6a62).box(TC, TH - .3, -.3, TWD, .3, .6, 0x6e6a62);/* a rib every 10 m */
    track(t, 0, 0, 10); track(t, LX, 0, 10);
    for (const z of [-2.5, -7.5]) t.box(LX / 2, 0, z, .5, TH, .5, 0x6a665e).box(LX / 2, 0, z, .62, .3, .62, 0x46443e);
    t.box(TW - .15, 3.7, -5, .2, .06, 10, 0x2a2a2e).box(TW - .15, 3.95, -5, .2, .06, 10, 0x2a2a2e).box(TW - .1, 3.76, -5, .1, .18, 10, 0x1a1a1e).box(TL + .15, 3.7, -5, .2, .06, 10, 0x2a2a2e);
    t.box(TL + .18, 2.5, -5, .12, .12, 10, 0x3a3a3e).box(TL + .18, 2.75, -5, .1, .1, 10, 0x6a3a2a);/* conduits on the left */
    t.box(2.6, 0, -5, .45, .9, 10, 0x6a665e);/* the walkway */
    t.box(side > 0 ? TW - .08 : TL + .08, 2.9, -5, .1, .5, .4, 0x2a2a2a);/* the lamp's box */
    return shadeY(t.geo(), 0, 4, .5, 1.0); };
  const lampGeo = side => LP({ jitter: 0 }).boxc(side > 0 ? TW - .14 : TL + .14, 3.3, -5, .06, .12, .2, 0xe08a30).geo();
  W.segGeo = [segGeo(1), segGeo(-1)]; W.lampGeo = [lampGeo(1), lampGeo(-1)];
  W.seg = () => { const g = new THREE.Group(), i = W._si = ((W._si || 0) + 1) & 1; g.add(new THREE.Mesh(W.segGeo[i], mConc)); const l = new THREE.Mesh(W.lampGeo[i], mEmg); g.add(l); g.lamp = l; g.lampP = new THREE.Vector3(i ? TL + .4 : TW - .4, 3.4, -5); g.side = i; sc.add(g); return g; };

  // ---------------------------------------------------------------- the station hall: shared geometry, a tile material and signs each
  const H = {}; { const b = LP({ jitter: .03 }); b.uvs = 1 / 4;
    both(b, 'box', 3.9, 0, 25, 4.6, 1.1, 70, 0x9a968e);/* platforms */
    b.box(-1.8, -.1, 25, 6.8, .1, 70, 0x3a3834).box(-1.8, CEIL, 25, 16.8, .4, 70, 0x4a4a52);/* the bed, the ceiling */
    both(b, 'box', 4.9, 0, -10.2, 3.4, CEIL, .4, 0x6a665e); both(b, 'box', -8.5, 0, -10.2, 3.4, CEIL, .4, 0x6a665e); both(b, 'box', -1.8, TH, -10.2, 10, CEIL - TH, .4, 0x6a665e);/* the portals */
    b.box(-1.8, 4.6, 25, 16, .4, 4, 0x8a867e);/* the footbridge */
    for (let i = 0; i < 12; i++) both(b, 'box', 5.2, 1.1, 11.5 + i, 2.0, (i + 1) * .325, 1.0, 0x8e8a82);/* stairs, solid */
    both(b, 'box', -2.8, 5.0, 23.05, 14, 1.0, .12, 0x7e7a72);/* the bridge's parapets (open where the stairs arrive) */
    b.box(-1.8, 4.2, 25, 15.8, .4, .3, 0x5a5650);/* its beam */
    H.conc = shadeY(b.geo(), 0, 6, .7, 1.0); }
  { const w = LP({ jitter: .03 }); w.uvs = 1 / 1.6;
    both(w, 'boxs', 6.4, 1.1, 6.5, .4, CEIL - 1.1, 33, 0xffffff); both(w, 'boxs', 6.4, 1.1, 43.5, .4, CEIL - 1.1, 33, 0xffffff); both(w, 'box', 6.4, 1.1, 25, .4, 3.9, 4, 0xffffff);
    both(w, 'box', 6.4, 5.0, 23.0, 1.2, 2.6, .1, 0xffffff);/* the passage's jambs */
    H.tiles = shadeY(w.geo(), 1, 6, .62, 1.05); }
  { const m = LP({ jitter: .02 });
    both(m, 'box', 1.75, 1.1, 25, .3, .02, 70, 0xf0c020); both(m, 'box', 1.62, .98, 25, .06, .14, 70, 0xe8e4dc);/* the yellow edge, the white coping */
    both(m, 'box', 6.15, 1.1, 25, .1, .25, 70, 0x2a2826);/* skirting */
    track(m, 0, 60, 70); track(m, LX, 60, 70);
    for (const z of [-2, 4, 30, 38, 46, 54]) { both(m, 'box', 5.6, 1.1, z, .45, .42, 1.8, 0x5a3e2a); both(m, 'box', 5.82, 1.52, z, .06, .45, 1.8, 0x5a3e2a); for (const e of [-.8, .8]) both(m, 'box', 5.6, 1.1, z + e, .4, .4, .08, 0x222228); }
    for (const z of [0, 34, 50]) { m.cyl(5.75, 1.1, z + 2.6, .25, .8, 0x3a4a3a, 8); m.cyl(MX(5.75), 1.1, MZ(z + 2.6), .25, .8, 0x3a4a3a, 8); }/* bins */
    for (let i = 0; i < 12; i++) both(m, 'box', 4.22, 1.1 + (i + 1) * .325 + .9, 11.5 + i, .05, .05, 1.02, 0x9a9aa2);/* the stair rail, a step at a time */
    for (let i = 0; i < 12; i += 3) both(m, 'box', 4.22, 1.1 + (i + 1) * .325, 11.5 + i, .05, .9, .05, 0x9a9aa2);
    for (let x = -9.4; x < 4.2; x += 1.6) both(m, 'box', x, 5.0, 23.05, .05, 1.1, .05, 0x9a9aa2); both(m, 'box', -2.6, 6.08, 23.05, 13.6, .06, .08, 0xb0b0b8);
    for (let z = -6; z < 58; z += 8) for (const x of [2.8, -6.4]) m.box(x, CEIL - .35, z, .35, .1, 2.4, 0x3a3a3e);/* the dead tube fittings */
    const r = rng(41); for (let k = 0; k < 10; k++) { const x = 2.4 + r() * 3.4, z = -6 + r() * 62; if (z > 9 && z < 26) continue; both(m, 'box', x, 1.1, z, .3 + r() * .5, .04 + r() * .08, .3 + r() * .5, r() < .5 ? 0xb8b4ac : 0x6a665e, r() * 3); }/* fallen plaster */
    H.misc = m.geo(); }
  { const e = LP({ jitter: 0 }); for (let z = -4; z < 58; z += 12) both(e, 'boxc', 6.15, 6.9, z, .08, .18, .32, 0xffa040);/* emergency lamps */
    both(e, 'boxc', 6.15, 7.15, 25, .08, .22, 1.2, 0x18e070);/* exit marks over the passages */
    H.em = e.geo(); H.lamps = []; for (let z = -4; z < 58; z += 12) H.lamps.push([5.6, 6.6, z], [MX(5.6), 6.6, MZ(z)]); }
  { const t = LP({ jitter: 0 }); for (const z of [-6, 34]) t.boxc(2.8, CEIL - .42, z, .18, .05, 2.2, 0xffffff); for (const z of [18]) t.boxc(-6.4, CEIL - .42, z, .18, .05, 2.2, 0xffffff); H.tube = t.geo(); }
  { const p = LP({ jitter: 0 }); for (const z of [7, 45]) both(p, 'quad', 6.17, 2.7, z, 2.6, 1.6, 0xd8d4cc, 0, -Math.PI / 2);
    const g = p.geo(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const q = (i / 6 | 0) % 4, u0 = u.getX(i) > .5 * 2.6 ? 1 : 0, v0 = u.getY(i) > .8 ? 1 : 0; u.setXY(i, ((q & 1) + u0) / 2, (1 - (q >> 1) + v0) / 2); } H.post = g; }
  { const c = LP({ jitter: 0 }); both(c, 'quad', 6.17, 4.4, 30, 8, 2, 0xffffff, 0, -Math.PI / 2); both(c, 'quad', 6.17, 2.2, 52, 6, 1.5, 0xffffff, 0, -Math.PI / 2); c.quad(-1.8, CEIL - .01, 12, 8, 2, 0xffffff, Math.PI / 2);
    const g = c.geo(), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) > .01 ? 1 : 0, u.getY(i) > .01 ? 1 : 0); H.crack = g; }
  const unitUV = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) > .001 ? 1 : 0, u.getY(i) > .001 ? 1 : 0); return g; };
  { const n = LP({ jitter: 0 }); for (const z of [-2, 15, 35, 52]) both(n, 'quad', 6.18, 3.6, z, 6, .75, 0xffffff, 0, -Math.PI / 2); H.name = unitUV(n.geo()); }
  { const a = LP({ jitter: 0 }); a.quad(3.9, 3.75, 8, 3.6, .6, 0xffffff, 0, 0).quad(3.9, 3.75, 7.96, 3.6, .6, 0xffffff, 0, Math.PI); a.box(3.0, 4.05, 7.98, .03, CEIL - 4.05, .03, 0x2a2a2e).box(4.8, 4.05, 7.98, .03, CEIL - 4.05, .03, 0x2a2a2e); H.dirR = unitUV(a.geo());
    const b2 = LP({ jitter: 0 }); b2.quad(MX(3.9), 3.75, MZ(8), 3.6, .6, 0xffffff, 0, Math.PI).quad(MX(3.9), 3.75, MZ(7.96), 3.6, .6, 0xffffff, 0, 0); b2.box(MX(3.0), 4.05, MZ(7.98), .03, CEIL - 4.05, .03, 0x2a2a2e).box(MX(4.8), 4.05, MZ(7.98), .03, CEIL - 4.05, .03, 0x2a2a2e); H.dirL = unitUV(b2.geo()); }
  const mPost = mat({ vc: true, map: posters, rough: .5 });
  W.hall = () => { const g = new THREE.Group(), tm = mat({ vc: true, map: tiles, rough: .3, color: 0xffffff });
    const sign = (w, h) => { const s = { c: cv(w, h) }; s.t = texOf(s.c, false); return s; }, nm = sign(512, 64), dr = sign(512, 80), dl = sign(512, 80);
    g.add(new THREE.Mesh(H.conc, mConc), new THREE.Mesh(H.tiles, tm), new THREE.Mesh(H.misc, mMisc), new THREE.Mesh(H.em, mEmg), new THREE.Mesh(H.tube, mTube), new THREE.Mesh(H.post, mPost));
    const ck = new THREE.Mesh(H.crack, mat({ map: crk[W._hc = ((W._hc || 0) + 1) & 1], transparent: true, depthWrite: false, rough: .9 })); ck.renderOrder = 1; g.add(ck);
    const tx = (geo, s) => { const m = new THREE.Mesh(geo, mat({ map: s.t, rough: .9 })); g.add(m); return m; }; tx(H.name, nm); tx(H.dirR, dr); tx(H.dirL, dl);
    g.tileMat = tm; g.signs = { nm, dr, dl }; g.visible = false; sc.add(g); return g; };
  W.hallLamps = H.lamps;

  // ---------------------------------------------------------------- the way up (on the hall's -x side), a passage between halls, a closed door
  { const b = LP({ jitter: .03 }); b.uvs = 1 / 4;
    b.box(-11.1, 4.6, 25, 1.8, .4, 4, 0x8a867e); for (let i = 0; i < 8; i++) b.box(-12.5 - i, 4.6, 25, 1.0, .4 + (i + 1) * .5, 4, 0x8e8a82); b.box(-23, 8.6, 25, 6, .4, 4, 0x8a867e);
    for (let i = 0; i < 8; i++) for (const z of [23.25, 26.75]) b.box(-12.5 - i, 5.0 + (i + 1) * .5 + .9, z, 1.02, .05, .05, 0x9a9aa2);
    b.box(-12.0, CEIL, 25, 3.6, .4, 4.8, 0x4a4a52); for (let i = 0; i < 6; i++) b.box(-15 - i * 2, CEIL + .5 + i * 1.0, 25, 2.1, .4, 4.8, 0x4a4a52); b.box(-24, 11.8, 25, 4, .4, 4.8, 0x4a4a52);
    const w = LP({ jitter: .03 }); w.uvs = 1 / 1.6; for (const z of [22.8, 27.2]) w.boxs(-17.1, 4.6, z, 13.8, 7.6, .4, 0xd8d4cc); w.box(-26.2, 8.6, 25, .4, 4, 4.8, 0x2a2a30);
    const sh = LP({ jitter: 0 }); for (let z = 23.2; z < 27; z += .25) sh.box(-19.6, 5.0 + 4, z, .06, 3.2, .06, 0x5a5a62); for (let y = 9.2; y < 12.4; y += .5) sh.box(-19.6, y, 25, .08, .05, 4, 0x5a5a62); sh.box(-19.6, 11.6, 25, .3, .6, 4.2, 0x3a3a40);
    const so = LP({ jitter: 0 }); so.quad(-10.15, 6.85, 25, 2.4, .6, 0xffffff, 0, Math.PI / 2);
    const sk = LP({ jitter: 0 }); sk.quad(-25.9, 10.4, 25, 4, 3.4, 0xffffff, 0, Math.PI / 2);
    const g = new THREE.Group(); g.add(new THREE.Mesh(b.geo(), mConc)); const tw = new THREE.Mesh(shadeY(w.geo(), 5, 12, .7, 1), mat({ vc: true, map: tiles, rough: .3, color: 0xb8b4ac })); g.add(tw);
    g.shutter = new THREE.Mesh(sh.geo(), mMisc); g.add(g.shutter); g.add(new THREE.Mesh(unitUV(so.geo()), mat({ map: sortieTex(), lit: 0 })));
    g.sky = new THREE.Mesh(unitUV(sk.geo()), mat({ map: skyTex(), lit: 0, noFog: true })); g.add(g.sky);
    g.light = new THREE.PointLight(S.lin(0xa8b8e8), 0, 20, 1.3); g.light.position.set(-25.2, 11.2, 25); g.add(g.light);
    // snow falling down the stairwell, at the way out
    const N = 220, pos = new Float32Array(N * 3), r = rng(9); for (let i = 0; i < N; i++) { pos[i * 3] = -25 + r() * 12; pos[i * 3 + 1] = 5 + r() * 7; pos[i * 3 + 2] = 23.2 + r() * 3.6; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.snow = new THREE.Points(pg, new THREE.PointsMaterial({ size: .07, map: glow, color: S.lin(0xe8eeff), transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(g.snow); g.visible = false; sc.add(g); W.sortie = g; }
  { const b = LP({ jitter: .03 }); b.uvs = 1 / 4; b.box(7.2, 4.6, 25, 1.4, .4, 4, 0x8a867e).box(7.2, CEIL, 25, 1.4, .4, 4.8, 0x4a4a52).box(7.2, 5.0, 22.8, 1.4, CEIL - 5, .4, 0xb8b4ac).box(7.2, 5.0, 27.2, 1.4, CEIL - 5, .4, 0xb8b4ac);
    const geo = b.geo(); W.gap = () => { const m = new THREE.Mesh(geo, mConc); m.visible = false; sc.add(m); return m; }; }
  { const b = LP({ jitter: 0 }); b.box(6.72, 5.0, 25, .1, CEIL - 5, 4, 0x3a3e44).box(6.66, 6.1, 25.6, .06, .06, .3, 0x9a9aa2); const geo = b.geo(); W.door = () => { const m = new THREE.Mesh(geo, mMisc); m.visible = false; sc.add(m); return m; }; }

  // ---------------------------------------------------------------- an MR-73 of three cars, nose at z 0 heading -z (so the cars run back along +z)
  { const b = LP({ jitter: .01 }), win = LP({ jitter: 0 }), lt = LP({ jitter: 0 }), BL = 0x2a64b8, WH = 0xe8ecf0, CL = 17.2;
    for (let k = 0; k < 3; k++) { const z0 = k * (CL + .6) + CL / 2;
      b.box(0, .35, z0, 2.5, 2.25, CL, BL).box(0, .3, z0, 2.3, .2, CL - .4, 0x2a2a30).box(0, 1.5, z0, 2.54, .22, CL, WH);
      for (let a = -1.2; a <= 1.21; a += .4) b.boxc(Math.sin(a) * 1.25, 2.4 + Math.cos(a) * .75, z0, .55, .1, CL, 0xc8ccd4, 0, 0, -a);
      for (const s of [-1, 1]) { for (let dk = 0; dk < 4; dk++) { const dz = z0 - CL / 2 + 2.2 + dk * 4.25; b.box(s * 1.26, .45, dz, .04, 2.1, 1.3, 0x4a5a6a); win.quad(s * 1.29, 1.95, dz, .9, .7, 0xfff4d8, 0, s * Math.PI / 2); }
        for (let wk = 0; wk < 3; wk++) win.quad(s * 1.28, 2.05, z0 - CL / 2 + 4.3 + wk * 4.25, 2.6, .8, 0xfff0d0, 0, s * Math.PI / 2); } }
    b.sph(0, 1.6, 0, 2.5, 2.5, .9, BL).box(0, .35, .3, 2.5, .6, .6, 0x2a2a30); win.quad(0, 2.25, -.44, 1.9, .6, 0x2a3a50, 0, Math.PI); lt.quad(0, 2.62, -.43, 1.2, .2, 0xffd890, 0, Math.PI);
    for (const s of [-1, 1]) lt.sph(s * .82, 1.0, -.38, .26, .26, .1, 0xfff6e0);
    const bg = b.geo(), wg = win.geo(), lg = lt.geo(), mB = mat({ vc: true, rough: .35, metal: .2 }); W.mats.win = mat({ vc: true, lit: 0, color: 0x1e1b16 }); const mL = mat({ vc: true, lit: 0 });
    W.train = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(bg, mB), new THREE.Mesh(wg, W.mats.win), new THREE.Mesh(lg, mL)); g.visible = false; sc.add(g); return g; }; }

  // ---------------------------------------------------------------- fallen concrete across our track (three shapes), centred on x 0
  W.debrisGeo = [0, 1, 2].map(v => { const b = LP({ jitter: .12 }), r = rng(100 + v * 13); b.uvs = 1 / 2;
    for (let k = 0; k < 9 + v * 3; k++) { const x = (r() - .5) * 3.6, s = .5 + r() * (v === 2 ? 1.4 : 1.0); b.box(x, -.05, (r() - .5) * 2.4, s * (1 + r()), s * (.7 + r() * .7), s * (1 + r()), r() < .7 ? 0xa8a398 : 0x7a756e, r() * 3, (r() - .5) * .6, (r() - .5) * .6); }
    b.box(v - 1, .2, .4, 4.2, .35, 2.2, 0xa8a398, .2 + v, 0, .32 + v * .1);/* a slab, tilted */
    for (let k = 0; k < 5; k++) b.boxc((r() - .5) * 2.6, .6 + r() * .8, (r() - .5) * 1.6, .04, .04, 1.6 + r(), 0x6a3a2a, r() * 3, r() - .5, r() - .5);/* rebar */
    b.box(0, -.05, 0, 4.6, .25, 3.6, 0x5a5650);/* the dust it brought down */ return b.geo(); });
  W.debris = () => { const m = new THREE.Mesh(W.debrisGeo[(W._di = ((W._di || 0) + 1) % 3)], mConc); m.visible = false; sc.add(m); return m; };
  // a cracked stretch, 40 m from z 0 to -40: cracks on the walls and roof, spalled chunks on the walkway, a cable hanging, sparking
  { const c = LP({ jitter: 0 }); for (let z = -4; z > -40; z -= 9) { c.quad(TW - .03, 2.6 + (z % 2), z, 9, 2.2, 0xffffff, 0, -Math.PI / 2); c.quad(TL + .03, 3, z - 4, 9, 2.2, 0xffffff, 0, Math.PI / 2); c.quad(TC, TH - .03, z - 2, 9, 2.4, 0xffffff, Math.PI / 2); }
    const cg = unitUV(c.geo()), r = rng(77), b = LP({ jitter: .1 }); for (let k = 0; k < 18; k++) b.box(2.3 + r() * .5, .9, -r() * 40, .2 + r() * .4, .1 + r() * .3, .2 + r() * .4, 0x8a857c, r() * 3);
    for (let k = 0; k < 7; k++) b.box(TL + .4 + r() * .6, 0, -r() * 40, .3 + r() * .5, .2 + r() * .3, .3 + r() * .5, 0x7a756e, r() * 3);
    b.boxc(2.7, 3.2, -18, .04, 1.6, .04, 0x1a1a1a, 0, .3, .2).boxc(2.5, 2.4, -18.3, .04, 1.0, .04, 0x1a1a1a, 0, -.4, .5);
    const bg = b.geo(); W.crackZ = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(cg, mat({ map: crk[0], transparent: true, depthWrite: false, rough: .9 })), new THREE.Mesh(bg, mConc));
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(.6, .6), mat({ map: glow, add: true, color: 0xffb060 })); sp.position.set(2.45, 1.95, -18.4); g.add(sp); g.spark = sp; g.visible = false; sc.add(g); return g; }; }
  // flooded track, 40 m from z 0 to -40
  { const rip = cv(128, 128), g = rip.getContext('2d'), r = rng(3); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 120; k++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.2)'; g.fillRect(r() * 128, r() * 128, 10 + r() * 30, 1 + r() * 2); }
    const rt = texOf(rip); rt.repeat.set(3, 12); W.ripple = rt; const geo = new THREE.PlaneGeometry(TWD - .1, 40); geo.rotateX(-Math.PI / 2); geo.translate(TC, .24, -20);
    W.water = () => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: S.lin(0x3a5058), map: rt, metalness: .15, roughness: .06, transparent: true, opacity: .82, depthWrite: false })); m.renderOrder = 2; m.visible = false; sc.add(m); return m; }; }
  // a speed board (30) on a post by our track, facing the driver
  { const p = LP({ jitter: 0 }).box(1.9, 0, 0, .08, 2.2, .08, 0x2a2a2a).box(1.9, 2.0, .05, .7, .7, .04, 0x111111), f = LP({ jitter: 0 }).quad(1.9, 2.35, .1, .62, .62, 0xffffff, 0, 0);
    const pg = p.geo(), fg = unitUV(f.geo()), fm = mat({ map: board, rough: .95 }); W.board = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(pg, mMisc), new THREE.Mesh(fg, fm)); g.visible = false; sc.add(g); return g; }; }
  // the end of the line: a concrete wall, a buffer, two red lamps
  { const b = LP({ jitter: .03 }); b.uvs = 1 / 4; b.box(TC, 0, -.2, TWD, TH, .4, 0x6a665e); for (const x of [0, LX]) b.box(x, .4, .8, 2.4, .6, .6, 0xc8a020).box(x - .9, 0, 1.2, .3, 1.0, .3, 0x3a3a3a).box(x + .9, 0, 1.2, .3, 1.0, .3, 0x3a3a3a);
    const e = LP({ jitter: 0 }); for (const x of [-.8, .8, LX - .8, LX + .8]) e.boxc(x, 1.6, .05, .25, .25, .08, 0xff2a20);
    const bg = b.geo(), eg = e.geo(); W.end = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(bg, mConc), new THREE.Mesh(eg, mEm)); g.visible = false; sc.add(g); return g; }; }
  // the thing in the dark: tall, thin, too still; two pale points where eyes would be
  { const b = LP({ jitter: 0 }), K = 0x030304;
    b.sph(0, 2.02, 0, .26, .34, .28, K).cyl(0, 1.72, 0, .06, .2, K, 8).sph(0, 1.42, 0, .5, .62, .26, K).sph(0, 1.0, 0, .36, .5, .2, K);
    for (const s of [-1, 1]) { b.cyl(s * .12, 0, 0, .06, .85, K, 6).cyl(s * .1, .8, 0, .075, .3, K, 6); b.boxc(s * .3, 1.0, .02, .07, 1.25, .07, K, 0, 0, s * .06); b.boxc(s * .36, .36, .06, .05, .2, .05, K, 0, .3, 0); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(b.geo(), mat({ vc: true, lit: 0 })));
    const em = mat({ map: glow, add: true, color: 0xd8e0e8 }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(.045, .03), em); e.position.set(s * .07, 2.05, .15); g.add(e); }
    g.visible = false; sc.add(g); W.figure = g; }
  // dust in the beam: points in front of the camera
  { const N = 260, pos = new Float32Array(N * 3), r = rng(31); for (let i = 0; i < N; i++) { pos[i * 3] = (r() - .5) * 7; pos[i * 3 + 1] = (r() - .5) * 4; pos[i * 3 + 2] = -1 - r() * 38; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); W.dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: .05, map: glow, color: S.lin(0xfff0d8), transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
    W.dust.frustumCulled = false; S.cam.add(W.dust); }
  return W; }
