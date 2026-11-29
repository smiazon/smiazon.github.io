// ============================================================================
//  Métro (Fanal, PS1 look): from the cab of a métro train under the old town. UP for power, DOWN for the brake, nothing to coast.
//  Stop with the front at the yellow board: the closer, the more it scores, and on time is a bonus. Past the board, over the
//  limit, or through a red signal costs a life. Stations along the line: Square-Victoria, Place-d'Armes, Champ-de-Mars...
//  The set: a double-track concrete box tunnel with a row of pillars between the tracks, rubber-tyre track (rolling ways,
//  guide bars, rails on ties), cable trays and wall lamps; stations with glazed tile walls, a yellow platform edge, benches,
//  posters, ceiling lights and the station's name on the walls. Now and then a blue MR-73 comes the other way on the left track.
// ============================================================================
import { stage, LP, THREE } from './ps1.js';

const cv = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
const texOf = (o, rep = true) => { const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// poured concrete: a 4 m tile of panels with soft seams, stains and drips
function concreteTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(19); g.fillStyle = '#8a857c'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 60; k++) { const x = r() * n, y = r() * n, R = 8 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, r() < .6 ? 'rgba(40,36,30,.18)' : 'rgba(255,250,240,.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  for (let k = 0; k < 14; k++) { const x = r() * n, gr = g.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, 'rgba(30,26,22,.2)'); gr.addColorStop(1, 'rgba(30,26,22,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2 + r() * 4, n * (.3 + r() * .6)); }
  g.fillStyle = 'rgba(30,28,24,.35)'; g.fillRect(0, 0, n, 3); g.fillRect(0, 0, 3, n); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(3, 3, n, 2);
  return texOf(o); }
// glazed tiles: small squares with soft grout and a little shine (tinted by the vertex colour)
function tileTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(29), t = 32; g.fillStyle = '#9a968e'; g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += t) for (let x = 0; x < n; x += t) { const v = 222 + r() * 26 | 0, gr = g.createLinearGradient(x, y, x + t, y + t); gr.addColorStop(0, `rgb(${v},${v},${v})`); gr.addColorStop(1, `rgb(${v - 26},${v - 26},${v - 24})`); g.fillStyle = gr; g.fillRect(x + 2, y + 2, t - 4, t - 4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 4, y + 4, t * .4, 2); }
  return texOf(o); }
// the station's name, as on its walls: white on a dark blue band, the métro's arrow in a circle at the start
function drawSign(sg, name) { const g = sg.c.getContext('2d'), w = sg.c.width, h = sg.c.height; g.fillStyle = '#16305e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8eef8'; g.fillRect(0, 4, w, 3); g.fillRect(0, h - 7, w, 3);
  g.beginPath(); g.arc(h * .62, h / 2, h * .32, 0, 6.2832); g.fill(); g.fillStyle = '#16305e'; g.beginPath(); g.moveTo(h * .62, h * .74); g.lineTo(h * .44, h * .44); g.lineTo(h * .56, h * .44); g.lineTo(h * .56, h * .27); g.lineTo(h * .68, h * .27); g.lineTo(h * .68, h * .44); g.lineTo(h * .8, h * .44); g.closePath(); g.fill();
  g.fillStyle = '#ffffff'; g.font = `600 ${h * .5 | 0}px "Josefin Sans", "Helvetica Neue", Arial, sans-serif`; g.textBaseline = 'middle'; g.fillText(name, h * 1.15, h * .54, w - h * 1.3); sg.t.needsUpdate = true; sg.name = name; }
// four posters in a 2 × 2 atlas: a jazz night, a museum, bagels, a winter night festival
function posterTex() { const o = cv(512, 320), g = o.getContext('2d'), W = 256, H = 160, F = (w, px) => `${w} ${px}px "Josefin Sans", "Helvetica Neue", Arial, sans-serif`;
  const cell = (i, bg, draw, word, fg) => { const x = (i & 1) * W, y = (i >> 1) * H; g.save(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, W, H); draw(); g.fillStyle = fg; g.font = F(700, 26); g.textAlign = 'center'; g.fillText(word, W / 2, H - 18); g.restore(); };
  cell(0, '#1a1a3a', () => { g.fillStyle = '#e8a03a'; g.beginPath(); g.arc(128, 62, 40, 0, 6.2832); g.fill(); g.fillStyle = '#1a1a3a'; g.fillRect(118, 30, 6, 70); g.beginPath(); g.ellipse(112, 100, 16, 10, -.4, 0, 6.2832); g.fill(); }, 'JAZZ', '#f4ead8');
  cell(1, '#e8e2d6', () => { g.fillStyle = '#b83a3a'; g.fillRect(70, 30, 116, 74); g.fillStyle = '#2a4a7a'; g.beginPath(); g.arc(150, 66, 26, 0, 6.2832); g.fill(); g.fillStyle = '#e8b040'; g.fillRect(84, 44, 40, 40); }, 'MUSÉE', '#1a1a22');
  cell(2, '#c86a2a', () => { g.strokeStyle = '#f0d8a0'; g.lineWidth = 18; for (const [x, yy] of [[92, 66], [164, 60]]) { g.beginPath(); g.arc(x, yy, 26, 0, 6.2832); g.stroke(); } }, 'BAGELS', '#fff4e0');
  cell(3, '#16305e', () => { g.strokeStyle = '#e8f0ff'; g.lineWidth = 4; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(128, 64); g.lineTo(128 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); g.stroke(); } for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect((k * 53) % W, (k * 37) % 110, 3, 3); } }, 'NUIT BLANCHE', '#e8f0ff');
  return texOf(o, false); }
function shadeY(geo, y0, y1, k0, k1) { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))), k = k0 + (k1 - k0) * t; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return geo; }

export function metro(K) { const { c, LW, LH, clamp, lerp, R, RI, SFX, float } = K;
  const ST = ['Square-Victoria', "Place-d'Armes", 'Champ-de-Mars', 'Berri-UQAM', 'Beaudry', 'Papineau', 'Frontenac', 'Préfontaine', 'Joliette', 'Pie-IX', 'Viau'], SEG = 40, NS = 9, VMAX = 20, LX = -3.6;/* (the other track) */
  let S = null, segs = [], stA, stB, sig, sigM, ot, otZ = 0, otWait = 6;
  const st = { p: 0, v: 0, a: 0, mark: 0, len: 0, t0: 0, time: 0, si: 0, mode: 'run', doors: 0, over: 0, lives: 3, sigP: -1, sigT: 0, lv: 1, lab: '', labT: 0, labC: '' };
  // the rubber-tyre track: rolling ways, steel rails inside them, guide bars outside, ties
  const track = (b, x, z0, len) => { for (const s of [-1, 1]) b.box(x + s * .72, 0, z0 - len / 2, .3, .14, len, 0x6a6a72).box(x + s * .6, 0, z0 - len / 2, .07, .17, len, 0x9a9aa6).box(x + s * 1.35, 0, z0 - len / 2, .1, .34, len, 0x5a5a62);
    for (let z = z0; z > z0 - len; z -= 1.2) b.box(x, -.02, z, 3, .1, .28, 0x4a4844); };
  function station(sc, tiles, conc, posters) { const g = new THREE.Group(), b = LP({ jitter: .02 }), w = LP({ jitter: .02 }), m = LP({ jitter: .02 }), d = LP({ jitter: 0 }); b.uvs = 1 / 4; w.uvs = 1 / 1.6;
    b.box(4.2, 0, -28, 3.4, 1.1, 80, 0xa8a49c).box(LX - 3.8, 0, -28, 3.4, 1.1, 80, 0xa8a49c).box(-1.6, 5.6, -28, 16.4, .4, 80, 0x4a4a54).box(-1.6, -.1, -28, 16, .1, 80, 0x3a3834);/* platforms, ceiling, the bed */
    w.boxs(6.4, 0, -28, .6, 6, 80, 0xd8803a).boxs(LX - 5.8, 0, -28, .6, 6, 80, 0x4a7ac8);/* tiled walls: orange on our side, blue across */
    for (const [x, s] of [[2.5, 1], [LX - 2.1, -1]]) m.box(x + s * .16, 1.1, -28, .3, .02, 80, 0xf0c020).box(x + s * .02, .98, -28, .06, .14, 80, 0xe8e4dc);/* the yellow edge, the white coping */
    m.box(6.08, 0, -28, .1, .25, 80, 0x3a3634).box(LX - 5.48, 0, -28, .1, .25, 80, 0x3a3634);/* skirting */
    track(m, 0, 12, 80); track(m, LX, 12, 80);
    for (let z = 4; z > -66; z -= 10) for (const [x, s] of [[5.7, 1], [LX - 5.1, -1]]) { m.box(x, 1.1, z, .45, .42, 1.8, 0x6a4a32).box(x + s * .2, 1.52, z, .06, .45, 1.8, 0x6a4a32);/* benches */
      for (const e of [-.8, .8]) m.box(x, 1.1, z + e, .4, .4, .08, 0x2a2a30); }
    const pst = LP({ jitter: 0 }); for (let z = -1; z > -66; z -= 20) for (const [xw, sd] of [[6.1, -1], [LX - 5.5, 1]]) { pst.quad(xw + sd * .05, 2.7, z, 2.6, 1.6, 0xe8e4dc, 0, sd * Math.PI / 2); m.box(xw + sd * .02, 1.86, z, .04, 1.7, 2.75, 0x2a2a30); }/* posters in frames */
    const pg = pst.geo(), pu = pg.attributes.uv; for (let i = 0; i < pu.count; i++) { const q = (i / 6 | 0) % 4, u0 = pu.getX(i) > 1 ? 1 : 0, v0 = pu.getY(i) > .8 ? 1 : 0; pu.setXY(i, ((q & 1) + u0) / 2, (1 - (q >> 1) + v0) / 2); }/* (each poster its cell of the atlas) */
    for (let z = 8; z > -70; z -= 8) for (const x of [3.4, LX - 3.4]) d.boxc(x, 5.32, z, 1.4, .12, .5, 0xfff6e0);/* ceiling lights */
    g.add(new THREE.Mesh(pg, S.mat({ vc: true, lit: 0, map: posters })), new THREE.Mesh(b.geo(), S.mat({ vc: true, map: conc })), new THREE.Mesh(shadeY(w.geo(), 0, 3, .7, 1.05), S.mat({ vc: true, map: tiles, rough: .35 })), new THREE.Mesh(m.geo(), S.mat({ vc: true, rough: .6 })), new THREE.Mesh(d.geo(), S.mat({ vc: true, lit: 0 })));
    // the name on the walls, one canvas for the station, redrawn when it becomes another
    const sg = { c: cv(512, 64), name: '' }; sg.t = texOf(sg.c, false); const nm = LP({ jitter: 0 });
    for (let z = 6; z > -66; z -= 18) { nm.quad(6.08, 3.75, z - 9, 6, .75, 0xffffff, 0, -Math.PI / 2); nm.quad(LX - 5.48, 3.75, z - 9, 6, .75, 0xffffff, 0, Math.PI / 2); }
    g.add(new THREE.Mesh(nm.geo(), S.mat({ vc: true, lit: 0, map: sg.t }))); g.sign = sg;
    const mk = LP({ jitter: 0 }); mk.box(3.6, 1.1, 0, .08, 1.6, .8, 0x1a1a1a).boxc(3.6, 2.5, 0, .1, .7, .7, 0xffd020).boxc(3.58, 2.5, 0, .1, .25, .72, 0x1a1a1a); g.add(mk.mesh(S.mat({ vc: true })));/* the stopping board */
    sc.add(g); return g; }
  // an MR-73 set of three cars, nose +z: blue body, a rounded roof, a white band, doors, lit windows; headlights and tail lamps apart
  function train(sc) { const g = new THREE.Group(), b = LP({ jitter: .01 }), win = LP({ jitter: 0 }), lt = LP({ jitter: 0 }), BL = 0x2a64b8, WH = 0xe8ecf0, CL = 17.2;
    for (let k = 0; k < 3; k++) { const z0 = -k * (CL + .6) - CL / 2;
      b.box(0, .35, z0, 2.5, 2.25, CL, BL).box(0, .3, z0, 2.3, .2, CL - .4, 0x2a2a30).box(0, 1.5, z0, 2.54, .22, CL, WH);/* body, skirt, band */
      for (let a = -1.2; a <= 1.21; a += .4) b.boxc(Math.sin(a) * 1.25, 2.4 + Math.cos(a) * .75, z0, .55, .1, CL, 0xc8ccd4, 0, 0, -a);/* the rounded roof */
      for (const s of [-1, 1]) { for (let dk = 0; dk < 4; dk++) { const dz = z0 - CL / 2 + 2.2 + dk * 4.25; b.box(s * 1.26, .45, dz, .04, 2.1, 1.3, 0x4a5a6a); win.quad(s * 1.29, 1.95, dz, .9, .7, 0xfff4d8, 0, s * Math.PI / 2); }
        for (let wk = 0; wk < 3; wk++) win.quad(s * 1.28, 2.05, z0 - CL / 2 + 4.3 + wk * 4.25, 2.6, .8, 0xfff0d0, 0, s * Math.PI / 2); } }
    b.sph(0, 1.6, 0, 2.5, 2.5, .9, BL).box(0, .35, -.3, 2.5, .6, .6, 0x2a2a30);/* the rounded nose */ win.quad(0, 2.25, .44, 1.9, .6, 0x2a3a50, 0, 0); lt.quad(0, 2.62, .43, 1.2, .2, 0xffffff, 0, 0);/* windscreen, destination */
    for (const s of [-1, 1]) lt.sph(s * .82, 1.0, .38, .26, .26, .1, 0xfff6e0);
    g.add(new THREE.Mesh(b.geo(), S.mat({ vc: true, rough: .35, metal: .2 })), new THREE.Mesh(win.geo(), S.mat({ vc: true, lit: 0 })), new THREE.Mesh(lt.geo(), S.mat({ vc: true, lit: 0, noFog: true }))); g.position.x = LX; g.visible = false; sc.add(g); return g; }
  function build() { S = stage({ fog: 0x050508, fogN: 30, fogF: 160, fov: 64, amb: .55, light: [.2, .9, .3], sky: 0x050508, far: 260 }); const sc = S.scene;
    const conc = concreteTex(), tiles = tileTex(), t = LP({ jitter: .03 }); t.uvs = 1 / 4; const W = 3.2, Hh = 5.2, CX = (W + LX - 3.2) / 2, WD = W - (LX - 3.2);
    for (let z = 0; z > -SEG; z -= 8) { t.quad(CX, .0, z - 4, WD, 8, 0x5a5650).quad(W, Hh / 2, z - 4, 8, Hh, 0x8a857c, 0, -Math.PI / 2).quad(LX - 3.2, Hh / 2, z - 4, 8, Hh, 0x7a766e, 0, Math.PI / 2).quad(CX, Hh, z - 4, WD, 8, 0x5e5a54, Math.PI / 2); }
    const tm = S.mat({ vc: true, map: conc, side: THREE.DoubleSide }), tg = shadeY(t.geo(), 0, 4, .55, 1.0);
    const r = LP({ jitter: .03 }); track(r, 0, 0, SEG); track(r, LX, 0, SEG); for (let z = -2.5; z > -SEG; z -= 5) r.box(LX / 2, 0, z, .5, Hh, .5, 0x6a665e).box(LX / 2, 0, z, .6, .3, .6, 0x4a4842);/* pillars between the tracks */
    r.box(3.05, 3.7, -SEG / 2, .2, .06, SEG, 0x2a2a2e).box(3.05, 3.95, -SEG / 2, .2, .06, SEG, 0x2a2a2e).box(3.1, 3.76, -SEG / 2, .1, .18, SEG, 0x1a1a1e).box(LX - 3.05, 3.7, -SEG / 2, .2, .06, SEG, 0x2a2a2e);/* cable trays */
    r.box(2.6, 0, -SEG / 2, .45, .9, SEG, 0x6a665e);/* the walkway */ const rg = r.geo(), rm = S.mat({ vc: true, rough: .7 });
    const l = LP({ jitter: 0 }); l.boxc(3.08, 3.2, -5, .12, .3, .9, 0xfff2c0).boxc(3.08, 3.2, -25, .12, .3, .9, 0xfff2c0).boxc(LX - 3.08, 3.2, -15, .12, .3, .9, 0xfff2c0).boxc(LX - 3.08, 3.2, -35, .12, .3, .9, 0xfff2c0); const lg = l.geo(), lm = S.mat({ vc: true, lit: 0 });
    for (let k = 0; k < NS; k++) { const g = new THREE.Group(); g.add(new THREE.Mesh(tg, tm), new THREE.Mesh(rg, rm), new THREE.Mesh(lg, lm)); sc.add(g); segs.push(g); }
    const posters = posterTex(); stA = station(sc, tiles, conc, posters); stB = station(sc, tiles, conc, posters); ot = train(sc);
    sigM = S.mat({ color: 0xff3020, lit: 0, noFog: true }); sig = new THREE.Group();
    sig.add(new THREE.Mesh(LP({ jitter: 0 }).cyl(2.5, 0, 0, .07, 2.5, 0x1a1a1a, 8).box(2.5, 2.4, 0, .44, .9, .3, 0x1a1a1a).boxc(2.5, 2.98, .24, .4, .04, .22, 0x1a1a1a).boxc(2.5, 2.6, .17, .2, .2, .04, 0x302020).geo(), rm), new THREE.Mesh(LP({ jitter: 0 }).boxc(2.5, 2.88, .16, .24, .24, .05, 0xffffff).geo(), sigM)); sc.add(sig); }
  function signs() { for (const [g, i] of [[stA, st.si - 1], [stB, st.si]]) { const n = ST[((i % ST.length) + ST.length) % ST.length]; if (g.sign.name !== n) drawSign(g.sign, n); } }
  function leg() { st.si++; st.prev = st.mark; st.mark = Math.round((st.prev + R(300, 480) + Math.min(250, st.lv * 30) - 12) / SEG) * SEG + 12; st.len = st.mark - st.p; st.t0 = st.time; st.target = st.len / 14 + 10; stA.position.z = -st.prev; stB.position.z = -st.mark;/* (stations sit on whole tunnel segments, which step aside for them) */
    st.sigP = st.lv > 1 && Math.random() < .65 ? st.p + st.len * R(.35, .6) : -1; st.sigT = st.time + R(10, 22); sig.visible = st.sigP > 0; if (st.sigP > 0) sig.position.z = -st.sigP; st.mode = 'run'; signs(); }
  return { overTitle: '',
    init() { if (!S) build(); Object.assign(st, { p: 12, mark: 12, v: 0, time: 0, si: RI(4), mode: 'run', over: 0, lives: 3, lv: 1, labT: 0 }); this.score = 0; this.lives = 3; leg(); st.lab = ST[st.si % ST.length]; st.labC = '#f3ead8'; st.labT = 2.4; otWait = R(4, 9); ot.visible = false; K.sfx.preload(['metro/hum', 'metro/depart']); },
    step(dt) { st.time += dt; st.labT -= dt; const red = st.sigP > 0 && st.time < st.sigT; sigM.uniforms.uColor.value.set(red ? 0xff3020 : 0x30e080);
      if (st.mode === 'doors') { if ((st.doors -= dt) <= 0) { if (st.si % 3 === 0) { st.lv++; SFX.level(); } leg(); st.lab = ST[st.si % ST.length]; st.labC = '#f3ead8'; st.labT = 2; } return; }
      const up = K.H('ArrowUp') || K.H('KeyW'), dn = K.H('ArrowDown') || K.H('KeyS'); st.a = up && !dn ? 1.5 - st.v * .03 : dn ? -2.4 : -.12; st.v = Math.max(0, st.v + st.a * dt); st.p += st.v * dt;
      if (K.sfx.has('metro/hum')) K.sfx.loop('metro/hum', { vol: .08 + .32 * Math.min(1, st.v / VMAX), rate: .8 + .35 * Math.min(1.2, st.v / VMAX) });/* (an old rubber-tyred métro, inside: BigSoundBank, CC0) */
      else if (up && (st.hum = (st.hum || 0) - dt) < 0) { st.hum = .09; K.tone(90 + st.v * 12, .1, 'sawtooth', .012); }
      if (st.v > VMAX + 1.5) { if ((st.over += dt) > 1.2) return this.fault('OVER THE LIMIT'); } else st.over = Math.max(0, st.over - dt);
      if (red && st.p > st.sigP) { st.sigT = st.time; return this.fault('RED SIGNAL'); }
      if (st.p > st.mark + 7) { st.p = st.mark; return this.fault('PAST THE BOARD', true); }
      if (st.v === 0 && !up && Math.abs(st.p - st.mark) <= 6) { const err = Math.abs(st.p - st.mark), el = st.time - st.t0, p = Math.max(10, Math.round(150 - err * 22)) + Math.max(0, Math.round((st.target - el) * 4));
        this.score += p; SFX.gold(); float(LW / 2, 92, '+' + p); st.lab = err < .6 ? 'On the mark' : err < 2 ? 'Close' : 'Stopped'; st.labC = err < .6 ? '#e8b664' : '#f3ead8'; st.labT = 1.6; st.mode = 'doors'; st.doors = 2.4; K.sfx.loop('metro/hum', { vol: .05, rate: .8 }); K.sfx.play('metro/depart', { vol: .4, fb: () => { K.tone(660, .2, 'sine', .05); K.tone(550, .3, 'sine', .05, .22); } }); } },/* (the MR-73 leaving the platform: Calvin411, CC BY-SA 4.0) */
    fault(why, atStation) { st.lives--; this.lives = st.lives; st.v = 0; K.shake = .4; SFX.hit(); st.lab = why.charAt(0) + why.slice(1).toLowerCase(); st.labC = '#e8455a'; st.labT = 1.6; st.over = 0;
      if (st.lives <= 0) { this.overTitle = 'Out of service'; K.sfx.loop('metro/hum', null); return K.end(); } if (atStation) { st.mode = 'doors'; st.doors = 2.4; } },
    draw() { const base = Math.floor(st.p / SEG); for (let k = 0; k < NS; k++) { const z0 = -(base + k - 1) * SEG; segs[k].position.z = z0; segs[k].visible = !(Math.abs(z0 - (12 - st.mark)) < 1 || Math.abs(z0 - (12 - st.mark - SEG)) < 1 || Math.abs(z0 - (12 - st.prev)) < 1 || Math.abs(z0 - (12 - st.prev - SEG)) < 1); }
      // the other way: a train comes down the left track now and then, out of the dark and past
      const dtv = Math.min(.05, K.dt || 0); if (ot.visible) { otZ += 24 * dtv; ot.position.z = otZ; if (otZ > -st.p + 70) { ot.visible = false; otWait = R(10, 22); } } else if ((otWait -= dtv) <= 0) { otZ = -st.p - 280; ot.visible = true; ot.position.z = otZ; }
      const sway = Math.sin(st.p * .35) * .03 * Math.min(1, st.v / 8); S.cam.position.set(sway, 1.9 + Math.sin(st.p * 1.7) * .01 * Math.min(1, st.v / 5), -st.p); S.cam.lookAt(sway * 4, 1.6, -st.p - 30); S.draw(K);
      c.fillStyle = '#0c0c12'; c.fillRect(0, 0, 18, LH); c.fillRect(LW - 18, 0, 18, LH); c.fillRect(0, LH - 40, LW, 40); c.fillStyle = '#1a1a24'; c.fillRect(0, LH - 40, LW, 2);
      const kmh = st.v * 3.6, over = kmh > 72; K.serif(String(Math.round(kmh)), 70, LH - 13, 18, over && K.blink(8) ? '#e8455a' : '#f3ead8', 2); K.caps('KM/H', 74, LH - 13, 5.5, 'rgba(243,234,216,.55)', 0, 2);
      c.fillStyle = 'rgba(243,234,216,.14)'; c.fillRect(30, LH - 30, 60, 2.5); c.fillStyle = over ? '#e8455a' : '#8bbcab'; c.fillRect(30, LH - 30, 60 * clamp(kmh / 90, 0, 1), 2.5); c.fillStyle = '#e8b664'; c.fillRect(30 + 60 * .8, LH - 32, 1, 6.5);
      const d = st.mark - st.p; K.caps(st.mode === 'doors' ? 'DOORS' : (d > 0 ? Math.round(d) + ' M' : 'BACK UP'), LW / 2, LH - 22, 7, d < 40 ? '#e8b664' : 'rgba(243,234,216,.75)', 1, 2); K.caps(ST[st.si % ST.length], LW / 2, LH - 11, 5.5, 'rgba(243,234,216,.5)', 1, 2);
      const el = st.time - st.t0, late = el > st.target; K.caps((late ? '+' : '') + Math.abs(Math.round(st.target - el)) + ' S', LW - 30, LH - 13, 7, late ? '#e8455a' : 'rgba(243,234,216,.75)', 2, 2);
      if (st.sigP > 0 && st.time < st.sigT && st.sigP > st.p) { K.disc(LW - 40, LH - 28, 2.6, '#ff3020'); K.caps('SIGNAL', LW - 46, LH - 26, 5, 'rgba(243,234,216,.55)', 2, 2); }
      if (st.labT > 0) { c.globalAlpha = clamp(st.labT * 2, 0, 1); K.serif(st.lab, LW / 2, 64, 17, st.labC, 1); c.globalAlpha = 1; }
      K.hud(this.score, 'LINE ' + st.lv, st.lives, K.hs.metro); },
    exit() { if (S) { S.free(); S = null; segs = []; } } }; }
