// ============================================================================
//  Pigeon Square (Fanal, PS1 look): Place Jacques-Cartier at dusk, a flock on the cobbles. Pigeons shy away from Miko, so she herds
//  them, a bark scatters them wide, and once in the gold ring by the column they settle. All of them in before the clock runs out.
//  The flock is one instanced mesh; the steering (part flock, part fleeing) is plain arrays, nothing made per frame.
//  The set: a tiered stone fountain, Nelson's Column at the head of the square, stone and brick fronts with lit windows, shop
//  awnings and café terraces, slatted benches, flower planters and lanterns. Pigeons of ellipsoids: a grey body, an iridescent
//  green and violet neck, barred wings, a banded tail, coral feet.
// ============================================================================
import { stage, LP, mikoMesh, THREE } from './ps1.js';

// ---------------------------------------------------------------- textures drawn once in build()
const cv = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
const texOf = (o, rep = true) => { const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// cobbles: soft-edged rounded stones, a fan of rows (no hard 1 px joints: they shimmer at a distance)
function cobbleTex() { const n = 512, o = cv(n, n), g = o.getContext('2d'), r = rng(23); g.fillStyle = '#5a534e'; g.fillRect(0, 0, n, n);
  const rows = 12, rh = n / rows; for (let j = 0; j < rows; j++) { let x = (j & 1) * rh * .5 - rh; while (x < n + rh) { const w = rh * (.85 + r() * .4), cx = x + w / 2, cy = j * rh + rh / 2, v = 125 + r() * 60 | 0, t = r() * 14 - 7;
      for (const ox of [-n, 0, n]) { const gr = g.createRadialGradient(cx + ox - w * .15, cy - rh * .18, 1, cx + ox, cy, w * .62); gr.addColorStop(0, `rgb(${v + 30 + t},${v + 24},${v + 20 - t})`); gr.addColorStop(.7, `rgb(${v + t},${v - 5},${v - 10 - t})`); gr.addColorStop(1, `rgb(${v - 40},${v - 44},${v - 46})`);
        g.fillStyle = gr; g.beginPath(); g.ellipse(cx + ox, cy, w * .44, rh * .4, (r() - .5) * .15, 0, 6.2832); g.fill(); } x += w; } }
  for (let k = 0; k < 18; k++) { const x = r() * n, y = r() * n, R = 30 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, r() < .5 ? 'rgba(20,16,14,.16)' : 'rgba(255,240,220,.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  return texOf(o); }
// a facade, 4 bays by 4 storeys: dressed stone (tinted by the vertex colour) or red brick, framed sash windows; a second canvas lights some panes
function facadeTex(seed, lit, brick) { const P = 64, n = P * 4, a = cv(n, n), e = cv(n, n), g = a.getContext('2d'), h = e.getContext('2d'), r = rng(seed);
  if (brick) { g.fillStyle = '#6a3a2e'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 4) for (let x = (y / 4 & 1) * 5; x < n; x += 10) { const v = r() * 40 | 0; g.fillStyle = `rgb(${160 + v},${84 + v / 2},${66 + v / 3})`; g.fillRect(x + .5, y + .5, 9, 3); } }
  else { g.fillStyle = '#c9c3b8'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 8) for (let x = (y / 8 & 1) * 11; x < n; x += 22) { const v = 190 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x + .5, y + .5, 21, 7); } }
  h.fillStyle = '#000'; h.fillRect(0, 0, n, n);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * P + P * .3, y = j * P + P * .2, w = P * .4, hh = P * .56;
    g.fillStyle = '#efece4'; g.fillRect(x - 4, y - 4, w + 8, hh + 6); g.fillRect(x + w / 2 - 4, y - 8, 8, 6);
    g.fillStyle = '#f6f3ec'; g.fillRect(x - 6, y + hh + 1, w + 12, 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 6, y + hh + 5, w + 12, 2);
    const gl = g.createLinearGradient(0, y, 0, y + hh); gl.addColorStop(0, '#2c3446'); gl.addColorStop(1, '#141822'); g.fillStyle = gl; g.fillRect(x, y, w, hh);
    if (r() < .3) { g.fillStyle = r() < .5 ? '#2f4a3c' : '#2a3a5a'; g.fillRect(x - 13, y - 2, 8, hh + 2); g.fillRect(x + w + 5, y - 2, 8, hh + 2); }
    if (r() < lit) { const lg = h.createLinearGradient(0, y, 0, y + hh); lg.addColorStop(0, '#ffd890'); lg.addColorStop(1, '#e08a3a'); h.fillStyle = lg; h.fillRect(x, y, w, hh); if (r() < .6) { h.fillStyle = 'rgba(90,40,20,.85)'; h.fillRect(x, y, w * (.2 + r() * .2), hh); } }
    for (const c of [g, h]) { c.fillStyle = c === g ? '#ded9cf' : '#000'; c.fillRect(x + w / 2 - 1.2, y, 2.4, hh); c.fillRect(x, y + hh * .45, w, 2.4); c.fillRect(x, y, w, 2); } }
  return { map: texOf(a), emi: texOf(e) }; }
function shadeY(geo, y0, y1, k0, k1) { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))), k = k0 + (k1 - k0) * t; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return geo; }
const glowMat = (S, map, emi, k = 1.2) => { const m = S.mat({ vc: true, map }); if (m.isMeshStandardMaterial) { m.emissive.set(0xffffff); m.emissiveMap = emi; m.emissiveIntensity = k; } else emi.dispose(); return m; };

export function pigeons(K) { const { c, LW, LH, clamp, lerp, R, SFX, float, burst } = K;
  const NMAX = 30, PW = 26, PD = 17, px = new Float32Array(NMAX), pz = new Float32Array(NMAX), vx = new Float32Array(NMAX), vz = new Float32Array(NMAX), fy = new Float32Array(NMAX), ph = new Float32Array(NMAX), home = new Uint8Array(NMAX);
  let S = null, flock, dog, ringM, n = 0; const st = { x: 0, z: 0, a: 0, sp: 0, ph: 0, time: 0, lv: 0, bark: 0, ring: 0, gx: 0, gz: 0, gr: 4, ban: 0, cool: 0, inN: 0 };
  const dm = new THREE.Object3D(), col = new THREE.Color();
  function build() { S = stage({ fog: 0x2a2440, fogN: 30, fogF: 80, fov: 55, amb: .55, light: [.5, .8, -.3], sky: 0x3a3058 }); const sc = S.scene;
    const g = LP({ jitter: .03 }); g.uvs = 1 / 6;/* 6 m quads, one whole tile each: the setts run on without a seam */ for (let x = -PW - 8; x < PW + 8; x += 6) for (let z = -PD - 8; z < PD + 8; z += 6) g.quad(x + 3, 0, z + 3, 6, 6, 0xc8c0bc); sc.add(g.mesh(S.mat({ vc: true, map: cobbleTex(), rough: .75 })));
    // the fronts: stone and brick, 2 to 4 storeys of 3.9 m bays, cornices, roofs, chimneys; shops with awnings at street level
    const fs = LP({ jitter: .02 }), fb = LP({ jitter: .02 }), trim = LP({ jitter: .03 }), glow = LP({ jitter: 0 }), BC = [0xb8a48a, 0xa89480, 0xc4b498, 0x9a8a82], AW = [[0x8a2a2a, 0xe8e0d0], [0x2a5a3a, 0xe8e0d0], [0x1e3a5a, 0xd8c8a0], [0x6a2a4a, 0xe8d8c0]], BW = 3.9;
    const front = (cx, cz, h, side, k) => { const brick = (k * 7 & 3) === 1, f = brick ? fb : fs, colr = brick ? 0xe0d4cc : BC[k & 3], y0 = 0, w = 7.8, d = 6, fz = cz + side * (d / 2 + .02);
      f.uvs = 1 / (4 * BW); f.quad(cx, h / 2, fz, w, h, colr, 0, side > 0 ? 0 : Math.PI).quad(cx + w / 2 + .02, h / 2, cz, d, h, colr, 0, Math.PI / 2).quad(cx - w / 2 - .02, h / 2, cz, d, h, colr, 0, -Math.PI / 2);
      trim.box(cx, 0, cz, w, h, d, 0x2a2830).box(cx, 0, cz, w + .14, .6, d + .14, 0x5a544c).box(cx, BW - .1, cz, w + .1, .16, d + .1, 0xcfc8ba).box(cx, h - .3, cz, w + .26, .3, d + .26, 0xd6cfc0).box(cx, h, cz, w + .44, .18, d + .44, 0x7a746a);
      trim.boxc(cx, h + .1, cz, w - .2, d * .55, d * .55, [0x6a6e76, 0x4c5a56, 0x484a52][k % 3], 0, Math.PI / 4).box(cx + (k & 1 ? 2.2 : -2.2), h, cz - side * .8, .8, 3.2, .6, 0x7a4234);
      // a shop: a lit window, a door, an awning striped in two colours
      const [a1, a2] = AW[k % AW.length], sy = .05, fzz = fz + side * .04, ry = side > 0 ? 0 : Math.PI;
      glow.quad(cx - .9, 1.45, fzz + side * .01, 3.6, 2.2, 0xffc884, 0, ry); trim.box(cx - .9, 0, fzz, 3.9, .45, .12, 0x3a2a22).box(cx - .9, 2.55, fzz, 3.9, .12, .14, 0x3a2a22).box(cx + 2.1, 0, fzz, 1.2, 2.6, .14, [0x3a1a16, 0x1e2e26, 0x1c2438][k % 3]).box(cx + 2.1, 2.6, fzz, 1.4, .14, .18, 0xd8d0c2);
      for (let s = 0; s < 8; s++) trim.boxc(cx - 2.6 + s * .5 + .25, 3.05 + sy, fz + side * .75, .5, .06, 1.6, s & 1 ? a2 : a1, 0, side * .55);
      trim.boxc(cx - .9, 2.62, fz + side * 1.42, 4, .3, .04, a1); };
    for (let x = -PW - 6, k = 0; x < PW + 6; x += 8, k++) { front(x + 4, -PD - 7, Math.round((8 + (x * 7 & 3) * 2) / BW) * BW, 1, k); front(x + 4, PD + 7, Math.round((9 + (x * 5 & 3) * 2) / BW) * BW, -1, k + 3); }
    const F = facadeTex(7, .4, false), FB = facadeTex(9, .4, true);
    sc.add(new THREE.Mesh(shadeY(fs.geo(), 0, 7, .62, 1.05), glowMat(S, F.map, F.emi)), new THREE.Mesh(shadeY(fb.geo(), 0, 7, .62, 1.05), glowMat(S, FB.map, FB.emi)));
    // the props, one mesh: the fountain, the column, benches, lamp posts, planters, café tables and parasols
    const p = LP({ jitter: .02 }), ST = 0xa49e94, IR = 0x1a1820;
    p.cyl(0, 0, 0, 2.2, .3, 0x6a645c, 28).cyl(0, 0, 0, 2.3, .12, 0x6a645c, 28);/* the basin's floor and foot, then its wall and moulded lip, stone by stone */
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, x = Math.sin(a) * 2.12, z = Math.cos(a) * 2.12; p.box(x, 0, z, .5, .6, .26, 0x8a8478, a).box(x * 1.01, .58, z * 1.01, .52, .1, .36, 0xb0aa9e, a); }
    p
     .cyl(0, .3, 0, .42, .95, ST, 14).cyl(0, 1.2, 0, .45, .3, ST, 14, 2.6).cyl(0, 1.5, 0, 1.2, .1, 0xb0aa9e, 20).cyl(0, 1.58, 0, .24, .6, ST, 12).cyl(0, 2.15, 0, .25, .2, ST, 12, 2.4).cyl(0, 2.35, 0, .62, .07, 0xb0aa9e, 16)/* tiers */
     .sph(0, 2.62, 0, .3, .4, .3, 0xb4ae9e).ball(0, 2.9, 0, .1, 0xc8a050);
    const cz = -PD - 1.8; p.box(0, 0, cz, 3.2, .5, 3.2, 0x8a8478).box(0, .5, cz, 2.4, 2.4, 2.4, ST).box(0, 2.9, cz, 2.7, .3, 2.7, 0xb0aa9e).cyl(0, 3.2, cz, .62, .5, ST, 16).cyl(0, 3.7, cz, .52, 12, 0xbab4a8, 16, .82).cyl(0, 15.7, cz, .75, .35, 0xb0aa9e, 16)/* Nelson's Column */
     .cyl(0, 16.05, cz, .4, .3, ST, 12).cyl(0, 16.35, cz, .22, 1.2, 0x5a6a66, 10, .8).sph(0, 17.7, cz, .3, .34, .3, 0x5a6a66);
    for (let i = 0; i < 6; i++) { const x = -PW + 6 + i * 9.5; for (const z of [-PD + 2, PD - 2]) { const s = Math.sign(z);/* benches: slats on iron ends, the back to the facades */
        for (let k = 0; k < 3; k++) p.box(x, .42, z - s * (.2 - k * .18), 2.6, .06, .14, 0x7a5232); for (let k = 0; k < 2; k++) p.boxc(x, .7 + k * .2, z + s * .3, 2.6, .12, .05, 0x7a5232, 0, -s * .2);
        for (const e of [-1.1, 1.1]) p.box(x + e, 0, z, .08, .42, .6, IR).boxc(x + e, .72, z + s * .3, .08, .7, .06, IR, 0, -s * .2); }
      for (const z of [-PD + 2.6, PD - 2.6]) { const x2 = x - 1.6; p.cyl(x2, 0, z, .16, .4, IR, 8, .7).cyl(x2, .4, z, .06, 2.8, IR, 8).cyl(x2, 3.2, z, .12, .12, IR, 8).cone(x2, 3.85, z, .26, .3, IR, 6).ball(x2, 4.2, z, .06, IR); glow.cyl(x2, 3.3, z, .16, .55, 0xffe2a0, 6, 1.3); } }
    for (let x = -PW + 1; x < PW; x += 6.5) for (const z of [-PD - 3, PD + 3]) { p.box(x, 0, z, 1.4, .6, .7, 0x6a5a4a).box(x, .6, z, 1.5, .08, .8, 0x8a7a68);/* planters */
      for (let k = 0; k < 6; k++) p.sph(x - .5 + (k % 3) * .5, .75, z + (k < 3 ? -.15 : .15), .38, .3, .34, [0xc83a4a, 0xe8b040, 0xd85a8a, 0x3a6a3a][(k + (x | 0)) & 3]); }
    for (const [x, z] of [[-18, -PD - 2.8], [-14, -PD - 2.6], [12, -PD - 2.7], [16, -PD - 2.8]]) { p.cyl(x, 0, z, .3, .05, IR, 10).cyl(x, 0, z, .04, .72, IR, 6).cyl(x, .72, z, .4, .04, 0xd8d0c0, 14);/* café tables */
      for (const a of [0, 2.1, 4.2]) p.box(x + Math.sin(a) * .62, 0, z + Math.cos(a) * .62, .36, .45, .36, 0x3a3a44).box(x + Math.sin(a) * .78, .45, z + Math.cos(a) * .78, .36, .4, .05, 0x3a3a44, a);
      p.cyl(x, .76, z, .025, 1.5, 0xd8d0c0, 6).cone(x, 2.2, z, 1.3, .45, (x | 0) & 2 ? 0xa83a3a : 0x2a5a4a, 10); }
    sc.add(new THREE.Mesh(shadeY(trim.geo(), 0, 5, .78, 1.04), S.mat({ vc: true }))); sc.add(p.mesh(S.mat({ vc: true, rough: .7 }))); sc.add(glow.mesh(S.mat({ vc: true, lit: 0 })));
    const wt = new THREE.Mesh(LP({ jitter: 0 }).cyl(0, .42, 0, 2.02, .04, 0x2e4e7e, 28).cyl(0, 1.6, 0, 1.1, .03, 0x3e5e8e, 20).cyl(0, 2.42, 0, .55, .02, 0x3e5e8e, 14).geo(), S.mat({ vc: true, rough: .08, metal: .3 })); wt.userData.noShadow = true; sc.add(wt);
    ringM = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 48).rotateX(-Math.PI / 2), S.mat({ color: 0xe8b664, lit: 0, side: THREE.DoubleSide })); ringM.position.y = .06; sc.add(ringM);
    // a pigeon (nose +z, about 0.5 long before the flock's scale)
    const pg = LP({ jitter: .02 }), GB = 0xa4a8b6, GD = 0x7a7e8e;
    pg.sph(0, .22, -.02, .25, .22, .44, GB, -.22).sph(0, .25, .12, .22, .22, .22, 0xa8a0aa)/* body, breast */
      .sph(0, .33, .16, .16, .17, .16, 0x3f8a6a, -.3).sph(0, .32, .14, .17, .1, .15, 0x7a4a92, -.3).sph(0, .42, .21, .13, .13, .15, 0x5c6070)/* the neck, green over violet; the head */
      .sph(0, .41, .3, .035, .03, .08, 0x2a2428).sph(0, .43, .28, .04, .03, .04, 0xe8e4e0).sph(.055, .44, .24, .025, .03, .03, 0xe87a2a).sph(-.055, .44, .24, .025, .03, .03, 0xe87a2a);/* beak, cere, eyes */
    for (const s of [-1, 1]) pg.sph(s * .085, .27, -.06, .12, .17, .4, GD, -.15, 0, s * .35).sph(s * .14, .29, -.06, .03, .05, .07, 0x24262c).sph(s * .14, .29, -.14, .03, .05, .07, 0x24262c)/* folded wings, their two bars */
      .sph(s * .06, .24, -.27, .05, .06, .2, 0x4c5060, -.1).cyl(s * .05, 0, .03, .014, .12, 0xd85a5a, 5).sph(s * .05, .01, .07, .05, .02, .08, 0xd85a5a);/* primaries, legs, feet */
    pg.sph(0, .2, -.33, .12, .04, .2, 0x80848f, .2).sph(0, .18, -.42, .12, .04, .06, 0x24262c, .2);/* the tail, its dark band */
    flock = new THREE.InstancedMesh(pg.geo(), S.mat({ vc: true, rough: .6 }), NMAX); flock.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NMAX * 3), 3);
    for (let i = 0; i < NMAX; i++) { const k = R(.72, 1.05); col.setRGB(k, k, k * 1.02); if (Math.random() < .12) col.setRGB(1.25, 1.22, 1.2); else if (Math.random() < .15) col.setRGB(.8, .66, .6); flock.setColorAt(i, col); } flock.frustumCulled = false; sc.add(flock);
    dog = mikoMesh(S.mat({ vc: true })); dog.scale.setScalar(1.7); sc.add(dog); }
  function level() { st.lv++; n = Math.min(NMAX, 6 + st.lv * 3); st.time = 40 + n * 1.5; st.ban = 2.6; st.gr = Math.max(3.2, 5 - st.lv * .3);
    st.gx = R(-PW + 7, PW - 7); st.gz = R(-PD + 5, PD - 5); if (Math.abs(st.gx) < 6 && Math.abs(st.gz) < 6) st.gx += 12;
    for (let i = 0; i < n; i++) { do { px[i] = R(-PW + 2, PW - 2); pz[i] = R(-PD + 2, PD - 2); } while (Math.hypot(px[i] - st.gx, pz[i] - st.gz) < st.gr + 4 || Math.hypot(px[i] - st.x, pz[i] - st.z) < 5); vx[i] = vz[i] = 0; fy[i] = 0; ph[i] = R(0, 6); home[i] = 0; }
    for (let i = n; i < NMAX; i++) { dm.position.set(0, -50, 0); dm.updateMatrix(); flock.setMatrixAt(i, dm.matrix); } }
  return { overTitle: '',
    init() { if (!S) build(); Object.assign(st, { x: 0, z: 9, a: Math.PI, sp: 0, lv: 0, bark: 0, cool: 0 }); this.score = 0; level(); },
    press(k) { if (k === 'Space' && st.cool <= 0) { st.cool = 1.6; st.bark = .5; SFX.bark(); for (let i = 0; i < n; i++) { const d = Math.hypot(px[i] - st.x, pz[i] - st.z); if (d < 9) fy[i] = Math.max(fy[i], 1.2); } } },
    step(dt) { st.ban -= dt; st.cool -= dt; st.bark -= dt; if ((st.time -= dt) <= 0) { st.time = 0; this.overTitle = 'Time'; return K.end(); }
      const ax = K.hx(), az = K.hy(), m = Math.hypot(ax, az); if (m) { st.a = Math.atan2(ax, az); st.sp = lerp(st.sp, 9, Math.min(1, dt * 6)); } else st.sp = lerp(st.sp, 0, Math.min(1, dt * 8));
      st.x = clamp(st.x + Math.sin(st.a) * st.sp * dt, -PW, PW); st.z = clamp(st.z + Math.cos(st.a) * st.sp * dt, -PD, PD); st.ph += st.sp * dt * 2.2; { const cd = Math.hypot(st.x, st.z) + 1e-3; if (cd < 2.5) { st.x *= 2.5 / cd; st.z *= 2.5 / cd; } }/* the fountain */
      let inN = 0; const gr = st.gr;
      for (let i = 0; i < n; i++) { let ax2 = 0, az2 = 0; const dx = px[i] - st.x, dz = pz[i] - st.z, d = Math.hypot(dx, dz) + .01, inside = Math.hypot(px[i] - st.gx, pz[i] - st.gz) < gr - .3;
        const fear = (inside ? 2.6 : 5.5) + (st.bark > 0 ? 6 : 0); if (d < fear) { const k = (fear - d) / fear * (inside ? 14 : 30); ax2 += dx / d * k; az2 += dz / d * k; }
        for (let j = 0; j < n; j++) { if (j === i) continue; const ex = px[i] - px[j], ez = pz[i] - pz[j], e = ex * ex + ez * ez; if (e < .5 && e > 0) { ax2 += ex / e * .6; az2 += ez / e * .6; } }
        if (inside) { ax2 += (st.gx - px[i]) * .8; az2 += (st.gz - pz[i]) * .8; inN++; if (!home[i]) { home[i] = 1; this.score += 10; SFX.move(); } } else { home[i] = 0; ph[i] += dt; ax2 += Math.sin(ph[i] * .7 + i) * 1.2; az2 += Math.cos(ph[i] * .5 + i * 2) * 1.2; }
        vx[i] += ax2 * dt; vz[i] += az2 * dt; const damp = Math.exp(-dt * (inside ? 4 : 2.2)); vx[i] *= damp; vz[i] *= damp; const sp = Math.hypot(vx[i], vz[i]), mx = fy[i] > 0 ? 11 : 6; if (sp > mx) { vx[i] *= mx / sp; vz[i] *= mx / sp; }
        px[i] += vx[i] * dt; pz[i] += vz[i] * dt; if (px[i] < -PW || px[i] > PW) { vx[i] = -vx[i]; px[i] = clamp(px[i], -PW, PW); } if (pz[i] < -PD || pz[i] > PD) { vz[i] = -vz[i]; pz[i] = clamp(pz[i], -PD, PD); }
        fy[i] = Math.max(0, fy[i] - dt * .8); }
      st.inN = inN; if (inN === n) { const p = 50 + Math.ceil(st.time) * 5; this.score += p; SFX.level(); float(LW / 2, 70, 'ALL HOME +' + p); level(); } },
    draw() { for (let i = 0; i < n; i++) { const sp = Math.hypot(vx[i], vz[i]), fly = fy[i] > 0, up = fly ? Math.sin(Math.min(1, fy[i]) * Math.PI) * 2.4 : Math.abs(Math.sin(ph[i] * 9)) * .06 * Math.min(1, sp);
        dm.position.set(px[i], up, pz[i]); dm.rotation.set(fly ? -.25 : Math.sin(ph[i] * 9) * .12 * Math.min(1, sp), sp > .2 ? Math.atan2(vx[i], vz[i]) : dm.rotation.y + Math.sin(K.t * 2 + i) * .02, fly ? Math.sin(K.t * 30 + i) * .2 : 0);/* a head-bob as they walk, a rock as they flap */
        dm.scale.set(2.6, fly ? 2.6 * (1 + Math.sin(K.t * 40 + i) * .12) : 2.6, 2.6); dm.updateMatrix(); flock.setMatrixAt(i, dm.matrix); }
      flock.instanceMatrix.needsUpdate = true; dog.position.set(st.x, 0, st.z); dog.rotation.y = st.a; dog.gait(st.ph, Math.min(1, st.sp / 4)); ringM.position.set(st.gx, .06, st.gz); ringM.scale.setScalar(st.gr * (1 + Math.sin(K.t * 3) * .03));
      S.cam.position.set(lerp(S.cam.position.x || 0, st.x * .7, .08), 19, st.z * .6 + 13); S.cam.lookAt(S.cam.position.x, 0, st.z * .6 - 1.5); S.draw(K);
      K.hud(this.score, 'HOME ' + st.inN + ' / ' + n, -1, K.hs.pigeons); c.fillStyle = 'rgba(243,234,216,.16)'; c.fillRect(8, LH - 10, 120, 3); c.fillStyle = st.time < 10 && K.blink(6) ? '#e8455a' : '#e8b664'; c.fillRect(8, LH - 10, 120 * clamp(st.time / 60, 0, 1), 3);
      K.caps('TIME ' + Math.ceil(st.time), 8, LH - 14, 5.5, 'rgba(243,234,216,.6)', 0, 2); c.fillStyle = 'rgba(243,234,216,.16)'; c.fillRect(LW - 38, LH - 10, 30, 3); c.fillStyle = '#8bbcab'; c.fillRect(LW - 38, LH - 10, 30 * clamp(1 - st.cool / 1.6, 0, 1), 3); K.caps('BARK', LW - 8, LH - 14, 5.5, 'rgba(243,234,216,.6)', 2, 2);
      K.banner('Flock ' + st.lv, st.ban, n + ' PIGEONS'); },
    exit() { if (S) { S.free(); S = null; } } }; }
