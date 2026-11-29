// ============================================================================
//  Calèche (Fanal, PS1 look): a horse carriage through the cobbled grid of the old town at night. Pick up the fare at the gold
//  light, drive them to the teal one; every fare buys time, the clock never stops. Bumping a wall costs speed. Arrows drive.
//  The set: greystone houses with framed windows (a facade texture, its lit panes glow), cornices, steep tin roofs, dormers and
//  doors; a spoked carriage with a folding hood and lanterns; a horse of ellipsoids that walks. The cobbles are drawn here, soft
//  edged and laid on whole tiles, so they stay still at a distance (the shared 1 px joints and per-texel grain shimmered).
// ============================================================================
import { stage, LP, psGlowTex, THREE } from './ps1.js';

// ---------------------------------------------------------------- textures drawn once in build()
const cv = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
const texOf = (o, rep = true) => { const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// cobbles: a 4 m tile, rounded stones with soft shading and warm-grey mortar (no hard 1 px lines, no per-texel noise)
function cobbleTex() { const n = 512, o = cv(n, n), g = o.getContext('2d'), r = rng(11); g.fillStyle = '#5d5650'; g.fillRect(0, 0, n, n);
  const rows = 12, rh = n / rows; for (let j = 0; j < rows; j++) { let x = (j & 1) * rh * .5 - rh; while (x < n + rh) { const w = rh * (.85 + r() * .4), cx = x + w / 2, cy = j * rh + rh / 2, v = 120 + r() * 60 | 0, t = r() * 14 - 7;
      for (const ox of [-n, 0, n]) { const gr = g.createRadialGradient(cx + ox - w * .15, cy - rh * .18, 1, cx + ox, cy, w * .62); gr.addColorStop(0, `rgb(${v + 30 + t},${v + 26},${v + 18 - t})`); gr.addColorStop(.7, `rgb(${v + t},${v - 4},${v - 12 - t})`); gr.addColorStop(1, `rgb(${v - 40},${v - 44},${v - 48})`);
        g.fillStyle = gr; g.beginPath(); g.ellipse(cx + ox, cy, w * .44, rh * .4, (r() - .5) * .15, 0, 6.2832); g.fill(); } x += w; } }
  for (let k = 0; k < 18; k++) { const x = r() * n, y = r() * n, R = 30 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, r() < .5 ? 'rgba(20,16,14,.16)' : 'rgba(255,240,220,.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }/* (wear and wet patches break the repeat) */
  return texOf(o); }
// flagstones for the pavements: big slabs, soft joints
function flagTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(5); g.fillStyle = '#6a645c'; g.fillRect(0, 0, n, n);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = i * n / 3 + (j & 1) * n / 6, y = j * n / 4, v = 150 + r() * 40 | 0; for (const ox of [-n, 0]) { g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x + ox + 3, y + 3, n / 3 - 6, n / 4 - 6); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + ox + 3, y + 3, n / 3 - 6, 4); } }
  return texOf(o); }
// a facade: 4 bays by 4 storeys of framed sash windows on dressed stone; a second canvas lights some panes (the emissive map)
function facadeTex(seed, lit) { const P = 64, n = P * 4, a = cv(n, n), e = cv(n, n), g = a.getContext('2d'), h = e.getContext('2d'), r = rng(seed);
  g.fillStyle = '#c9c3b8'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 8) { for (let x = (y / 8 & 1) * 11; x < n; x += 22) { const v = 190 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x + .5, y + .5, 21, 7); } }
  h.fillStyle = '#000'; h.fillRect(0, 0, n, n);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * P + P * .3, y = j * P + P * .2, w = P * .4, hh = P * .56;
    g.fillStyle = '#efece4'; g.fillRect(x - 4, y - 4, w + 8, hh + 6); g.fillRect(x + w / 2 - 4, y - 8, 8, 6);/* surround, keystone */
    g.fillStyle = '#f6f3ec'; g.fillRect(x - 6, y + hh + 1, w + 12, 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 6, y + hh + 5, w + 12, 2);/* sill */
    const gl = g.createLinearGradient(0, y, 0, y + hh); gl.addColorStop(0, '#2c3446'); gl.addColorStop(1, '#141822'); g.fillStyle = gl; g.fillRect(x, y, w, hh);
    if (r() < .35) { g.fillStyle = r() < .5 ? '#2f4a3c' : '#5a2a26'; g.fillRect(x - 13, y - 2, 8, hh + 2); g.fillRect(x + w + 5, y - 2, 8, hh + 2); }/* shutters */
    const on = r() < lit; if (on) { const lg = h.createLinearGradient(0, y, 0, y + hh); lg.addColorStop(0, '#ffd890'); lg.addColorStop(1, '#e08a3a'); h.fillStyle = lg; h.fillRect(x, y, w, hh); if (r() < .6) { h.fillStyle = 'rgba(90,40,20,.85)'; h.fillRect(x, y, w * (.2 + r() * .2), hh); } }
    for (const c of [g, h]) { c.fillStyle = c === g ? '#ded9cf' : '#000'; c.fillRect(x + w / 2 - 1.2, y, 2.4, hh); c.fillRect(x, y + hh * .45, w, 2.4); c.fillRect(x, y, w, 2); } }
  return { map: texOf(a), emi: texOf(e) }; }
// a vertical light falloff baked into a geometry's colours (grime at the foot of the walls)
function shadeY(geo, y0, y1, k0, k1) { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))), k = k0 + (k1 - k0) * t; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return geo; }

// ---------------------------------------------------------------- a person: shoes, legs, a coat, arms, a scarf, a head and a hat
function person(b, x, z, o) { const { coat, legs = 0x22222a, skin = 0xe8c0a0, hat = 0x1a1a22, scarf = 0x8a2a2a, kind = 0 } = o;
  for (const s of [-1, 1]) b.sph(x + s * .09, .05, z + .04, .11, .1, .24, 0x141210).cyl(x + s * .09, .05, z, .065, .78, legs, 8);
  b.cyl(x, .7, z, .24, .55, coat, 12, .78).cyl(x, .76, z, .25, .14, coat, 12, .95).sph(x, 1.3, z, .46, .22, .3, coat);/* coat skirt, waist, shoulders */
  for (const s of [-1, 1]) b.sph(x + s * .25, 1.05, z + .02, .12, .5, .14, coat, 0, 0, s * .12).sph(x + s * .28, .8, z + .04, .09, .1, .09, skin);
  b.cyl(x, 1.36, z, .13, .1, scarf, 10).sph(x, 1.58, z + .01, .25, .29, .26, skin).sph(x, 1.6, z + .12, .04, .05, .04, skin);
  for (const s of [-1, 1]) b.sph(x + s * .06, 1.62, z + .12, .025, .03, .02, 0x1a1414);
  if (kind === 0) b.cyl(x, 1.7, z, .2, .04, hat, 12).cyl(x, 1.72, z, .13, .26, hat, 12);/* a top hat */
  else if (kind === 1) b.sph(x, 1.7, z - .01, .28, .2, .28, hat).sph(x, 1.82, z - .02, .1, .1, .1, 0xf0ece4);/* a tuque */
  else b.sph(x, 1.69, z - .02, .27, .2, .29, hat); }/* a hat, short hair */

export function caleche(K) { const { c, LW, LH, clamp, lerp, R, RI, SFX, float } = K;
  const N = 6, P = 24, HW = 4, WMAX = N * P;/* blocks of 16 between streets 8 wide; streets on multiples of 24 */
  let S = null, car, horse, head, wheels = [], legs = [], knees = [], pin, pinM, fare, fares = [], ring;
  const st = { x: 0, z: 0, a: 0, v: 0, ph: 0, time: 0, lv: 0, state: 0, tx: 0, tz: 0, bump: 0, ban: 0, hoof: 0, cam: new THREE.Vector3(), look: new THREE.Vector3() };
  function build() { S = stage({ fog: 0x0c1030, fogN: 18, fogF: 66, fov: 62, amb: .5, light: [-.4, .9, .3] }); const sc = S.scene;
    const ground = LP({ jitter: .03 }); ground.uvs = 1 / 4;/* 8 m quads on whole 4 m tiles: the cobbles run on without a seam */ for (let x = -20; x < WMAX + 20; x += 8) for (let z = -20; z < WMAX + 20; z += 8) ground.quad(x + 4, 0, z + 4, 8, 8, 0xb4aca6);
    sc.add(ground.mesh(S.mat({ vc: true, map: cobbleTex(), rough: .7 })));
    // the blocks: pavements with kerbs, then houses of 2 to 4 storeys, 3.7 m bays
    const walk = LP({ jitter: .02 }), kerb = LP({ jitter: .03 }), fac = LP({ jitter: .02 }), trim = LP({ jitter: .04 }), glow = LP({ jitter: 0 }); walk.uvs = 1 / 4;
    const BC = [0xb0a494, 0x9e8e80, 0xbab0a0, 0x8e8a8c, 0xa8907a, 0x9a968e], ROOF = [0x7c8088, 0x5e7a70, 0x4c4e58, 0x8a8c90], DOOR = [0x3a1a16, 0x1e2e26, 0x1c2438, 0x4a2a18], BW = 3.7, FT = 4 * BW;
    const house = (cx, cz, w, d, outer) => { const fl = 2 + RI(3), h = fl * BW, y0 = .25, top = y0 + h, col = BC[RI(BC.length)];
      fac.uvs = 1 / FT; fac.quad(cx, y0 + h / 2, cz + d / 2 + .02, w, h, col, 0, 0).quad(cx, y0 + h / 2, cz - d / 2 - .02, w, h, col, 0, Math.PI).quad(cx + w / 2 + .02, y0 + h / 2, cz, d, h, col, 0, Math.PI / 2).quad(cx - w / 2 - .02, y0 + h / 2, cz, d, h, col, 0, -Math.PI / 2);
      trim.box(cx, y0, cz, w, h, d, 0x2a2830).box(cx, y0, cz, w + .14, .7, d + .14, 0x5e5850).box(cx, y0 + BW - .12, cz, w + .1, .16, d + .1, 0xcfc8ba)/* core, plinth, string course */
        .box(cx, top - .3, cz, w + .26, .3, d + .26, 0xd6cfc0).box(cx, top, cz, w + .5, .2, d + .5, 0x8a8478);/* cornice */
      const along = w >= d, L = along ? w : d, D = along ? d : w, rf = ROOF[RI(ROOF.length)], s = D * .8 / Math.SQRT2;/* the roof: a 45° prism on the long axis, eaves short of the cornice */
      trim.boxc(cx, top + .2, cz, along ? L - .2 : s, along ? s : s, along ? s : L - .2, rf, 0, along ? Math.PI / 4 : 0, along ? 0 : Math.PI / 4).boxc(cx, top + .2 + D * .4, cz, along ? L - .2 : .12, .1, along ? .12 : L - .2, 0x3a3a40);
      for (const e of [-1, 1]) { const ex = along ? cx + e * (L / 2 - .9) : cx, ez = along ? cz : cz + e * (L / 2 - .9); const ch = 3.5 + Math.random() * .6; if (Math.random() < .75) trim.box(ex, top, ez, .9, ch, .6, 0x7a4234).box(ex, top + ch, ez, 1.05, .14, .75, 0x4a4040); }/* chimneys */
      for (const e of [-1, 1]) for (let k = 0; k < (L > 10 ? 2 : 1); k++) { if (Math.random() < .3) continue; const t = L > 10 ? (k ? .25 : -.25) * L : 0, dx = along ? t : e * D * .3, dz = along ? e * D * .3 : t, x = cx + dx, z = cz + dz;/* dormers */
        trim.box(x, top + .2, z, along ? 1 : 1.1, 1.3, along ? 1.1 : 1, 0xd8d0c2).boxc(x, top + 1.6, z, along ? 1.2 : .9, .9, along ? .9 : 1.2, rf, 0, along ? Math.PI / 4 : 0, along ? 0 : Math.PI / 4);
        if (Math.random() < .5) glow.quad(along ? x : x + e * .56, top + .9, along ? z + e * .56 : z, .5, .7, 0xffc878, 0, along ? (e > 0 ? 0 : Math.PI) : (e > 0 ? Math.PI / 2 : -Math.PI / 2)); }
      for (const [nx, nz, fw] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]]) { if (!outer(nx, nz)) continue; const bays = Math.max(1, Math.round(fw / BW)), k = RI(bays), off = -fw / 2 + (k + .5) * (fw / bays), ry = nz ? (nz > 0 ? 0 : Math.PI) : (nx > 0 ? Math.PI / 2 : -Math.PI / 2);
        const fx = cx + (nx ? nx * (w / 2 + .05) : off * (nz || 1)), fz = cz + (nz ? nz * (d / 2 + .05) : -off * nx), sx = nz ? 1.5 : .16, sz = nz ? .16 : 1.5;/* a door on a street side: frame, door, transom, step */
        trim.box(fx, y0, fz, sx, 2.9, sz, 0xb4ac9e, 0).box(fx + nx * .05, y0, fz + nz * .05, nz ? 1.1 : .14, 2.25, nz ? .14 : 1.1, DOOR[RI(DOOR.length)]).box(fx + nx * .25, 0, fz + nz * .25, nz ? 1.7 : .5, .3, nz ? .5 : 1.7, 0x8a847a);
        glow.quad(fx + nx * .1, y0 + 2.55, fz + nz * .1, 1, .36, 0xffc070, 0, ry); } };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x0 = i * P + HW, z0 = j * P + HW; kerb.box(x0 + 8, 0, z0 + 8, 16, .22, 16, 0x9a958c); walk.box(x0 + 8, 0, z0 + 8, 15.6, .25, 15.6, 0x9a948a);
      const half = Math.random() < .5; for (let k = 0; k < (half ? 2 : 4); k++) { const w = half ? 15 : 7.4, d = 7.4, cx = x0 + .5 + (half ? 7.5 : (k & 1) * 7.6 + 3.7), cz = z0 + .5 + (half ? k * 7.6 + 3.7 : (k >> 1) * 7.6 + 3.7);
        house(cx, cz, w, d, (nx, nz) => nx ? Math.abs(cx + nx * w / 2 - (x0 + 8)) > 7 : Math.abs(cz + nz * d / 2 - (z0 + 8)) > 7); } }
    sc.add(kerb.mesh(S.mat({ vc: true }))); sc.add(walk.mesh(S.mat({ vc: true, map: flagTex() })));
    const F = facadeTex(3, .42), fm = S.mat({ vc: true, map: F.map }); if (fm.isMeshStandardMaterial) { fm.emissive.set(0xffffff); fm.emissiveMap = F.emi; fm.emissiveIntensity = 1.25; } else F.emi.dispose();
    sc.add(new THREE.Mesh(shadeY(fac.geo(), 0, 7, .62, 1.05), fm)); sc.add(new THREE.Mesh(shadeY(trim.geo(), 0, 6, .75, 1.05), S.mat({ vc: true })));
    // gas lamps: a fluted post on a base, a lantern with a cap and a finial; its glass glows
    const lamp = LP({ jitter: 0 }), pools = LP(); pools.uvs = 1 / 9;/* (the glow once across each pool) */ for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = i * P + HW + .4, z = j * P + HW + .4;
      lamp.cyl(x, 0, z, .16, .5, 0x16151c, 8, .7).cyl(x, .5, z, .06, 2.9, 0x1c1a22, 8).cyl(x, 3.3, z, .12, .12, 0x16151c, 8).cyl(x, 3.42, z, .14, .1, 0x16151c, 6, 1.4).cone(x, 4, z, .27, .3, 0x16151c, 6).ball(x, 4.36, z, .06, 0x16151c);
      for (const s of [-1, 1]) lamp.box(x + s * .17, 3.5, z, .025, .52, .025, 0x16151c).box(x, 3.5, z + s * .17, .025, .52, .025, 0x16151c);
      glow.cyl(x, 3.5, z, .17, .5, 0xffe2a0, 6, 1.3); pools.quad(x, .05, z, 9, 9, 0xffcc80); }
    sc.add(lamp.mesh(S.mat({ vc: true, rough: .5, metal: .3 }))); sc.add(glow.mesh(S.mat({ vc: true, lit: 0 }))); sc.add(pools.mesh(S.mat({ vc: true, map: psGlowTex(), transparent: true, add: true, opacity: .35, lit: 0 })));
    // the carriage: a black lacquered tub on springs, a red buttoned seat under a folding hood, the driver's box with two lanterns, red spoked wheels
    car = new THREE.Group(); const cb = LP({ jitter: .015 }), BK = 0x18171c, RD = 0x7a1a22, WD = 0x3a2418;
    cb.box(0, .5, -.6, .16, .12, 2.6, WD).boxc(0, .62, -1.2, 1.8, .08, .08, 0x1a1a1a).boxc(0, .48, 0, 1.8, .08, .08, 0x1a1a1a);/* perch, axles */
    for (const s of [-1, 1]) cb.sph(s * .55, .68, -1.2, .1, .12, .9, 0x26242a).sph(s * .5, .58, 0, .1, .1, .7, 0x26242a);/* leaf springs */
    cb.sph(0, .86, -.85, 1.42, .62, 1.9, BK).box(0, .8, -.85, 1.38, .5, 1.6, BK).box(0, 1.28, -.85, 1.44, .06, 1.66, 0x2a272e);/* the tub, its rim */
    for (const s of [-1, 1]) cb.box(s * .7, .98, -.85, .02, .05, 1.5, 0xa02a30).box(s * .7, .74, -.85, .02, .04, 1.3, 0xa02a30);/* pinstripes */
    cb.box(0, 1.1, -1.05, 1.24, .22, .72, RD).sph(0, 1.62, -1.42, 1.24, .74, .24, RD);/* the seat, its back */
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 2; j++) cb.sph(i * .22, 1.45 + j * .2, -1.3, .04, .04, .03, 0x4a0e14);/* the buttons */
    { const C = [1.3, -.78], r = .95; for (let k = 0; k < 7; k++) { const t = Math.PI / 2 - k * .21, y = C[0] + r * Math.cos(t), z = C[1] - r * Math.sin(t); cb.boxc(0, y, z, 1.5, .05, r * .23, 0x221f26, 0, -t); if (k % 2 === 0) cb.boxc(0, y + .01, z, 1.54, .07, .05, 0x111014, 0, -t); } }/* the hood, its bows */
    cb.box(0, .82, .55, 1.2, .38, .62, BK).box(0, 1.2, .55, 1.12, .14, .58, RD).box(0, 1.34, .3, 1.12, .32, .08, RD).boxc(0, .78, 1.02, 1.1, .05, .5, WD, 0, -.5);/* the driver's box, cushion, back, footboard */
    for (const s of [-1, 1]) cb.box(s * .66, 1.2, .82, .05, .3, .05, 0x1a1a1a).cone(s * .66, 1.79, .82, .14, .16, 0x1a1a1a, 6).ball(s * .66, 1.97, .82, .03, 0xc8a050)/* lantern posts and caps */
      .box(s * .42, .92, 2.15, .07, .07, 2.9, WD, 0, -.06).sph(s * .58, .62, -.1, .16, .5, .9, BK, .3);/* shafts, a mudguard */
    cb.box(0, .45, -1.85, .5, .05, .25, 0x2a2a2a);/* the step */
    car.add(cb.mesh(S.mat({ vc: true, rough: .35, metal: .1 }))); const lan = LP({ jitter: 0 }); for (const s of [-1, 1]) lan.boxc(s * .66, 1.66, .82, .15, .22, .15, 0xffc870); car.add(lan.mesh(S.mat({ vc: true, lit: 0 })));
    const wheel = r => { const w = LP({ jitter: 0 }), n = 16; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; w.boxc(0, r * Math.cos(a), r * Math.sin(a), .08, .07, r * .42, 0x16151a, 0, a).boxc(0, (r - .06) * Math.cos(a), (r - .06) * Math.sin(a), .07, .06, r * .4, 0x9a2226, 0, a); }
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; w.boxc(0, r * .48 * Math.cos(a), r * .48 * Math.sin(a), .035, r * .92, .035, 0xb02a2e, 0, a); }
      return w.cyl(0, -.09, 0, .11, .18, 0x9a2226, 10, 1, 0, Math.PI / 2).cyl(0, -.12, 0, .05, .24, 0xc8a050, 8, 1, 0, Math.PI / 2).geo(); };
    const wgR = wheel(.6), wgF = wheel(.46), wm = S.mat({ vc: true, rough: .4 });
    for (const [x, z, r] of [[-.86, -1.2, .6], [.86, -1.2, .6], [-.86, 0, .46], [.86, 0, .46]]) { const w = new THREE.Mesh(r > .5 ? wgR : wgF, wm); w.position.set(x, r, z); car.add(w); wheels.push(w); }
    // the horse: a white draught horse of ellipsoids (barrel, chest, rump), a red blanket, harness and collar; neck and head nod; legs walk
    horse = new THREE.Group(); const HC = 0xe8e2d6, HS = 0xcfc6b8, MN = 0x8a8078, LT = 0x2a1a14, hb = LP({ jitter: .02 });
    hb.sph(0, 1.38, 0, .64, .72, 1.5, HC).sph(0, 1.42, .58, .6, .7, .66, HC).sph(0, 1.46, -.6, .66, .7, .7, HC).sph(0, 1.2, -.02, .5, .3, 1.1, HS);/* barrel, chest, rump, belly */
    for (const s of [-1, 1]) hb.sph(s * .2, 1.2, .62, .26, .55, .36, HC).sph(s * .22, 1.3, -.66, .3, .66, .5, HC);/* shoulders, haunches */
    hb.sph(0, 1.2, -1.06, .16, .7, .2, MN, -.3).sph(0, 1.58, -.98, .2, .2, .2, MN);/* the tail */
    hb.box(0, 1.7, -.05, .7, .05, .6, 0x8a2a2a).box(0, 1.74, -.05, .3, .06, .5, LT).box(0, 1.0, -.05, .66, .04, .1, LT);/* blanket, saddle pad, girth */
    for (const s of [-1, 1]) hb.box(s * .33, 1.32, -.3, .03, .06, 1.4, LT).box(s * .3, 1.38, -.9, .03, .38, .06, LT);/* traces, breeching */
    horse.add(hb.mesh(S.mat({ vc: true, rough: .65 })));
    const nh = LP({ jitter: .02 }); nh.sph(0, .32, .26, .46, 1.02, .58, HC, .75).sph(0, .8, .74, .3, .34, .72, HC, .95).sph(0, .52, .92, .24, .25, .32, 0xa89c94, .95).sph(0, .42, 1.0, .12, .07, .08, 0x3a3030, .95)/* neck, head, muzzle, nostrils */
      .sph(.08, 1.12, .55, .07, .2, .07, HC, -.25).sph(-.08, 1.12, .55, .07, .2, .07, HC, -.25).sph(.14, .9, .74, .05, .06, .05, 0x141010).sph(-.14, .9, .74, .05, .06, .05, 0x141010);/* ears, eyes */
    for (let k = 0; k < 9; k++) nh.sph(0, 1.04 - k * .11, .44 - k * .09, .12, .3, .2, MN, .75);/* the mane */
    nh.sph(0, -.02, .12, .64, .64, .32, LT, .7).sph(0, .02, .14, .54, .56, .26, 0xb8892a, .7)/* the collar, its brass hame */
      .boxc(0, .76, .74, .32, .04, .5, LT, 0, .95).boxc(0, .56, .9, .27, .04, .04, LT).sph(0, 1.12, .6, .14, .18, .14, 0xc0283a);/* bridle, noseband, a red plume */
    head = nh.mesh(S.mat({ vc: true, rough: .65 })); head.position.set(0, 1.48, .64); horse.add(head);
    const lgU = LP({ jitter: .02 }).sph(0, -.22, 0, .22, .5, .26, HC).cyl(0, -.6, 0, .07, .42, HC, 8).sph(0, -.6, 0, .12, .12, .13, HS).geo(), lgL = LP({ jitter: .02 }).cyl(0, -.5, 0, .065, .5, HS, 8).cyl(0, -.5, 0, .1, .14, 0xf2eee6, 8, .7).cyl(0, -.58, 0, .095, .1, 0x2a2420, 8).geo();
    const hm = S.mat({ vc: true, rough: .65 }); for (const [x, z] of [[-.2, .6], [.2, .6], [-.2, -.62], [.2, -.62]]) { const l = new THREE.Mesh(lgU, hm), k = new THREE.Mesh(lgL, hm); l.position.set(x, 1.18, z); k.position.y = -.6; l.add(k); horse.add(l); legs.push(l); knees.push(k); }
    horse.position.set(0, 0, 3.0); car.add(horse); sc.add(car);
    // the fare's light: a column of light and a ring on the cobbles
    pinM = S.mat({ color: 0xffd27a, lit: 0, transparent: true, add: true, opacity: .55 }); pin = new THREE.Mesh(LP().cyl(0, 0, 0, .9, 9, 0xffffff, 8, 1).geo(), pinM); sc.add(pin);
    ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 32).rotateX(-Math.PI / 2), S.mat({ color: 0xffd27a, lit: 0, side: THREE.DoubleSide })); ring.position.y = .08; sc.add(ring);
    fare = new THREE.Group(); const pm = S.mat({ vc: true });
    for (const o of [{ coat: 0x2a3a5a, hat: 0x141418, kind: 0, scarf: 0xc8a040 }, { coat: 0x7a2a2a, legs: 0x2a2a34, hat: 0x2a5a8a, kind: 1, scarf: 0xe8e0d0, skin: 0xc8946a }, { coat: 0x6a5a3a, legs: 0x1a1a1a, hat: 0x3a2a22, kind: 2, scarf: 0x2a6a5a, skin: 0x8a5a3a }]) {
      const b = LP({ jitter: .02 }); person(b, 0, 0, o); const m = b.mesh(pm); fare.add(m); fares.push(m); }
    sc.add(fare); }
  const blockAt = (x, z) => { const u = ((x % P) + P) % P, w = ((z % P) + P) % P; return x > 0 && z > 0 && x < WMAX && z < WMAX && u > HW && u < P - HW && w > HW && w < P - HW; };
  function spot() { for (let k = 0; k < 40; k++) { const along = R(6, WMAX - 6), line = RI(N + 1) * P, alongX = Math.random() < .5, x = alongX ? along : line, z = alongX ? line : along;
      if (Math.hypot(x - st.x, z - st.z) > 50) return [x, z]; } return [RI(N + 1) * P, RI(N + 1) * P]; }
  function newFare(pick) { const [x, z] = spot(); st.tx = x; st.tz = z; st.state = pick ? 0 : 1; pin.position.set(x, 0, z); ring.position.set(x, .08, z); const col = pick ? 0xffd27a : 0x6ad8c8; pinM.uniforms.uColor.value.set(col); ring.material.uniforms.uColor.value.set(col); fare.visible = pick; fare.position.set(x + 1.2, 0, z);
    fares.forEach((m, i) => m.visible = i === st.lv % fares.length); }
  return { overTitle: '',
    init() { if (!S) build(); Object.assign(st, { x: P * 3, z: 2, a: 0, v: 0, time: 45, lv: 0, bump: 0, ban: 2.6 }); this.score = 0; newFare(true); st.cam.set(st.x, 6, st.z - 10); K.sfx.preload(['shared/hoof']); },
    step(dt) { st.ban -= dt; st.bump = Math.max(0, st.bump - dt); if ((st.time -= dt) <= 0) { st.time = 0; this.overTitle = 'Out of time'; return K.end(); }
      const ay = -K.hy(), ax = K.hx(), top = 13; st.v += (ay > 0 ? 7 : ay < 0 ? -12 : -2.2 * Math.sign(st.v)) * dt; st.v = clamp(st.v, -3, top); if (!ay && Math.abs(st.v) < .2) st.v = 0;
      st.a -= ax * dt * clamp(Math.abs(st.v) / 4, 0, 1) * 1.9 * Math.sign(st.v || 1);
      const nx = st.x + Math.sin(st.a) * st.v * dt, nz = st.z + Math.cos(st.a) * st.v * dt, fx = nx + Math.sin(st.a) * 3.4, fz = nz + Math.cos(st.a) * 3.4;
      if (blockAt(nx, nz) || blockAt(fx, fz) || nx < -3 || nz < -3 || nx > WMAX + 3 || nz > WMAX + 3 || fx < -3.5 || fz < -3.5 || fx > WMAX + 3.5 || fz > WMAX + 3.5) {
        if (Math.abs(st.v) > 4 && st.bump <= 0) { st.bump = .6; K.shake = .3; SFX.hit(); st.time = Math.max(0, st.time - 2); float(LW / 2, 70, '-2 S', '#e8455a'); } st.v *= -.25; }
      else { st.x = nx; st.z = nz; }
      st.ph += st.v * dt * 1.6; if (Math.abs(st.v) > 1 && (st.hoof -= dt * Math.abs(st.v) / 6) < 0) { st.hoof = .5; K.sfx.play('shared/hoof', { vol: .22, rate: (st.ph & 1 ? .95 : 1.05) * K.R(.97, 1.03), fb: () => K.tone(st.ph & 1 ? 520 : 600, .03, 'triangle', .025) }); }/* (a horse walking: BigSoundBank, CC0) */
      if (Math.hypot(st.x + Math.sin(st.a) * 1.5 - st.tx, st.z + Math.cos(st.a) * 1.5 - st.tz) < 3.2 && Math.abs(st.v) < 9) {
        if (st.state === 0) { SFX.bone(); newFare(false); float(LW / 2, 60, 'ALL ABOARD', '#ffd27a'); }
        else { st.lv++; const p = 50 + Math.round(st.time); this.score += p; st.time = Math.min(99, st.time + Math.max(10, 22 - st.lv)); SFX.gold(); float(LW / 2, 60, '+' + p); if (st.lv % 4 === 0) { st.ban = 2.6; SFX.level(); } newFare(true); } } },
    draw() { car.position.set(st.x, 0, st.z); car.rotation.y = st.a; for (const w of wheels) w.rotation.x = st.ph * (w.position.y > .5 ? 1 : 1.3);
      // a four-beat walk: left hind, left fore, right hind, right fore; the lower leg folds as the leg swings forward
      const k = clamp(Math.abs(st.v) / 3, 0, 1), q = st.ph * 2.2, PH = [.25, .75, 0, .5]; legs.forEach((l, i) => { const f = q + PH[i] * Math.PI * 2; l.rotation.x = -Math.sin(f) * .42 * k; knees[i].rotation.x = Math.max(0, Math.cos(f)) * .9 * k * (i < 2 ? 1 : -.6); });
      horse.position.y = Math.sin(q * 2) * .025 * k; head.rotation.x = Math.sin(q * 2 + 1) * .06 * k - .05; pin.rotation.y += .01; ring.scale.setScalar(1 + Math.sin(K.t * 4) * .08);
      fare.rotation.y = Math.atan2(st.x - fare.position.x, st.z - fare.position.z); fare.position.y = Math.abs(Math.sin(K.t * 3)) * .04;/* the fare turns to watch the carriage come */
      const dt = Math.min(1, K.dt * 4 || .1), sa = Math.sin(st.a), ca = Math.cos(st.a); st.cam.x = lerp(st.cam.x, st.x - sa * 9, dt); st.cam.z = lerp(st.cam.z, st.z - ca * 9, dt); st.cam.y = lerp(st.cam.y, 5.5, dt);
      S.cam.position.copy(st.cam); st.look.set(st.x + sa * 4, 1.2, st.z + ca * 4); S.cam.lookAt(st.look); S.draw(K);
      // the compass: where the light is, from the driver's seat
      const dx = st.tx - st.x, dz = st.tz - st.z, rel = Math.atan2(dx, dz) - st.a, d = Math.hypot(dx, dz);
      c.save(); c.translate(LW / 2, 34); c.rotate(-rel); c.fillStyle = st.state ? '#6ad8c8' : '#ffd27a'; c.beginPath(); c.moveTo(0, -9); c.lineTo(5.5, 5); c.lineTo(0, 2); c.lineTo(-5.5, 5); c.closePath(); c.fill(); c.restore();
      K.caps((d | 0) + ' M', LW / 2, 50, 5.5, 'rgba(243,234,216,.7)', 1, 2);
      K.hud(this.score, st.state ? 'DROP OFF' : 'PICK UP', -1, K.hs.caleche); c.fillStyle = 'rgba(243,234,216,.16)'; c.fillRect(8, LH - 10, 120, 3); c.fillStyle = st.time < 10 && K.blink(6) ? '#e8455a' : '#e8b664'; c.fillRect(8, LH - 10, 120 * clamp(st.time / 60, 0, 1), 3);
      K.caps('TIME ' + Math.ceil(st.time), 8, LH - 14, 5.5, 'rgba(243,234,216,.6)', 0, 2); K.caps('FARES ' + st.lv, LW - 8, LH - 8, 5.5, 'rgba(243,234,216,.6)', 2, 2);
      K.banner(st.lv ? 'Busy night' : 'Rue Saint-Paul', st.ban, st.lv ? 'MORE FARES' : ''); },
    exit() { if (S) { S.free(); S = null; wheels = []; legs = []; knees = []; fares = []; } } }; }
