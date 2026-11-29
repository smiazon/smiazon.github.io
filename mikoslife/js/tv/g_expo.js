// ============================================================================
//  Expo 67 (Fanal, modern look): the summer of 1967 on the islands, from the minirail. The train runs its loop on its own beam:
//  UP speeds it, DOWN brakes, LEFT RIGHT lean Miko out of the window to catch the tickets and the pavilions' passport stamps.
//  Take a curve too fast and it comes off the beam. Leaning into a curve holds it better. A full lap with all seven stamps,
//  back at the station before the fireworks over La Ronde, wins. The world (track, islands, pavilions) is in g_expo_world.js.
// ============================================================================
import { stage, LP, mikoMesh, psGlowTex, THREE } from './ps1.js';
import { lin } from './gfx.js';
import { makeTrack, trackGeo, Geo, DS, GRIP, carGeo, bake, seg, mergeGeo } from './g_expo_world.js';

const STAMPS = [/* s along the lap (m), side (+1 left, -1 right, 0 on the beam), name, colour, where */
  { s: 238, side: 0, name: 'USA', col: '#2a6ab8', at: 'Dôme' }, { s: 390, side: 1, name: 'URSS', col: '#d8343c', at: 'URSS' }, { s: 610, side: -1, name: 'CANADA', col: '#e8742a', at: 'Katimavik' },
  { s: 760, side: 1, name: 'FRANCE', col: '#3a4ab8', at: 'France' }, { s: 870, side: -1, name: 'QUÉBEC', col: '#1a8aa8', at: 'Québec' }, { s: 1010, side: 1, name: 'LA RONDE', col: '#c83a8a', at: 'La Ronde' },
  { s: 1160, side: -1, name: 'GYROTRON', col: '#e8b030', at: 'Gyrotron' }];
const TIME = 170;
const SONG = { bpm: 118, swing: .12, lp: 3600, vol: .6, chords: [[41, 57, 60, 64, 69], [38, 57, 60, 62, 65], [43, 55, 58, 62, 65], [36, 55, 58, 60, 64]],
  bass: 'x..x..x.x..x.x..', bassV: .09, arp: '..x...x...x.x...', arpV: .022, arpType: 'triangle', pad: .01, lead: [0, -1, 2, -1, 3, -1, 2, 1, -1, -1, 0, -1, 1, -1, -1, -1], leadV: .028,
  drums: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.xxx.x.x.xxx.x.' } };
const SKY = [[0, 0x2a78c8, 0xf6dcb0, 0xf2d6b0, 0xfff0d8, 1, 1.02], [.45, 0x3a70c0, 0xf8c898, 0xf0c49a, 0xffd8a8, .95, 1.02], [.72, 0x34406e, 0xf08a6a, 0xd88a7a, 0xff9a60, .6, 1.0],
  [.9, 0x141838, 0x5a3a6a, 0x4a3a5a, 0xa08aff, .2, 1.05], [1, 0x070a1e, 0x1c1c40, 0x1a1a34, 0x8890ff, .12, 1.08]];

export function expo(K) { const { c, LW, LH, clamp, lerp, R, RI } = K;
  let S = null, T = null, ready = false, cars = [], dog, stampObj = [], tick, ticks = [], wheel, gond, nightM = [], fw, fwP = [], glowTex = null, dust;
  const o1 = {}, o2 = {}, v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), sc3 = new THREE.Vector3(), col = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();
  const st = { s: 0, v: 0, lean: 0, stress: 0, time: 0, phase: 'play', pt: 0, got: [], lap: 0, clack: 0, label: '', labT: 0, crashV: null, crashP: null, crashR: 0, camP: new THREE.Vector3(), camL: new THREE.Vector3(), fwT: 0, screech: 0, showT: 0 };
  // ---------------------------------------------------------------- textures drawn once
  function stampTex(sp) { const o = document.createElement('canvas'); o.width = o.height = 128; const g = o.getContext('2d'); g.translate(64, 64);
    g.fillStyle = '#f8f2e4'; g.beginPath(); g.arc(0, 0, 60, 0, 6.2832); g.fill(); g.strokeStyle = sp.col; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 52, 0, 6.2832); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 42, 0, 6.2832); g.stroke();
    g.fillStyle = sp.col; g.textAlign = 'center'; g.font = '700 ' + (sp.name.length > 6 ? 15 : 20) + 'px "Josefin Sans", sans-serif'; g.fillText(sp.name, 0, 7); g.font = '600 11px "Josefin Sans", sans-serif'; g.fillText('EXPO 67', 0, -18); g.fillText('MONTRÉAL', 0, 30);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; g.save(); g.rotate(a); g.fillRect(-1.5, -50, 3, 6); g.restore(); }
    const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function signTex(lines, bg, fg, w = 256, h = 64) { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([s, f, y]) => { g.font = f; g.fillText(s, w / 2, y); }); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; return t; }
  // the Expo 67 mark: pairs of figures in a ring, arms raised (Terre des Hommes)
  function logoTex() { const o = document.createElement('canvas'); o.width = 256; o.height = 256; const g = o.getContext('2d'); g.fillStyle = '#f8f4ea'; g.fillRect(0, 0, 256, 256); g.translate(128, 112); g.strokeStyle = '#1a2a6a'; g.lineWidth = 7; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * 6.2832); g.beginPath(); g.moveTo(-10, -30); g.lineTo(0, -52); g.lineTo(10, -30); g.moveTo(0, -52); g.lineTo(0, -74); g.moveTo(-14, -80); g.lineTo(0, -74); g.lineTo(14, -80); g.stroke(); g.restore(); }
    g.fillStyle = '#1a2a6a'; g.font = '700 30px "Josefin Sans", sans-serif'; g.textAlign = 'center'; g.fillText('EXPO 67', 0, 128); const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; return t; }
  // ---------------------------------------------------------------- the world
  function build() { S = stage({ look: 'modern', fog: 0xf2d6b0, sky: 0xf6dcb0, fogN: 120, fogF: 700, far: 1400, fov: 62, amb: .45, light: [-.5, .55, .6], sun: 0xfff0d8, shadow: { size: 46, dist: 30, map: 2048 }, bloom: .7, exposure: 1.02, vignette: .3 });
    const sc = S.scene; T = makeTrack(); glowTex = psGlowTex();
    // water and islands: grassy domes with patches, a beach where they meet the river, rocks along the rest of the shore
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), S.mat({ color: 0x2a6a8e, rough: .18, metal: .15 })); water.userData.noShadow = true; sc.add(water);
    const isl = LP({ jitter: .03 });
    const ISL = [[60, -6, 0, 380, 14, 220, 0x6e9a50], [240, -6, 40, 200, 14, 180, 0x74a052], [300, -6, -60, 160, 14, 220, 0x6e9a50], [150, -6, -170, 320, 14, 150, 0x78a456], [-60, -6, -150, 260, 14, 200, 0x6e9a50],
      [-130, -6, 40, 200, 14, 260, 0x74a052], [-80, -6, 150, 220, 14, 160, 0x6e9a50]];
    const PLZ = [[0, 0, 60, 30], [175, 48, 90, 80], [280, -30, 60, 80], [170, -150, 80, 60], [-10, -165, 70, 50], [-160, 30, 70, 60], [-80, 160, 70, 50]];
    const groundH = (x, z) => { let h = -9; for (const [cx, , cz, a, , cc] of ISL) { const u = (x - cx) / (a / 2), w = (z - cz) / (cc / 2), d = 1 - u * u - w * w; if (d > 0) h = Math.max(h, -6 + 7 * Math.sqrt(d)); }
      for (const [cx, cz, a, cc] of PLZ) { const u = (x - cx) / (a / 2), w = (z - cz) / (cc / 2), d = 1 - u * u - w * w; if (d > 0) h = Math.max(h, -6.6 + 7.1 * Math.sqrt(d)); } return h; };
    for (const [x, y, z, a, b, cc, col2] of ISL) isl.sph(x, y, z, a, b, cc, col2, 0, 0, 0, 3).sph(x, y, z, a * 1.1, b - .4, cc * 1.1, 0xe2d2aa, 0, 0, 0, 3);
    for (const [x, z, a, cc] of PLZ) isl.sph(x, -6.6, z, a, 14.2, cc, 0xd8cdb8, 0, 0, 0, 3);/* plazas */
    for (let i = 0; i < 6; i++) { const x = R(-200, 360), z = R(-250, 180); isl.sph(x, -6.7, z, R(30, 60), 14.2, R(16, 30), 0x3a8aa8, 0, R(0, 3), 0, 2); }/* the canals and ponds */
    const ig = isl.geo(); bake(ig, -1, 1.1, .82, 1.03, .2, .045); bake(ig, 0, 1, 1, 1, .1, .23); sc.add(new THREE.Mesh(ig, S.mat({ vc: true, rough: .95 })));
    const RK = LP({ jitter: .18 }); for (const [cx, , cz, a, , cc] of ISL) { const ra = a / 2 * .485, rb = cc / 2 * .485, n = (2 * Math.PI * Math.sqrt((ra * ra + rb * rb) / 2) / 6.5) | 0;
      for (let k = 0; k < n; k++) { const t = k / n * 6.2832 + R(-.03, .03); if (Math.sin(t * 3 + cx) < -.2) continue;/* a beach there */ const j = R(.97, 1.03), x = cx + Math.cos(t) * ra * j, z = cz + Math.sin(t) * rb * j; if (groundH(x, z) > .5) continue;/* inside another island */
        const s = R(1.2, 2.8); RK.sph(x, R(-.2, .2), z, s, s * R(.5, .8), s * R(.8, 1.2), [0x8a8680, 0x9a948a, 0x7a766e, 0xa8a296][RI(4)], 0, R(0, 3), 0, 1); if (Math.random() < .5) RK.sph(x + R(-1.5, 1.5), 0, z + R(-1.5, 1.5), s * .6, s * .4, s * .6, 0x8e8a82, 0, R(0, 3), 0, 1); } }
    const rkg = RK.geo(); bake(rkg, -.6, 1.2, .5, 1.02); sc.add(new THREE.Mesh(rkg, S.mat({ vc: true, rough: .9 })));
    // the city across the river, the bridge, the mountain
    const far = LP({ jitter: .06 }); for (let x = -500; x < 300; x += R(10, 24)) far.box(x, 0, -560 + R(-30, 30), R(10, 22), R(14, 60) * (Math.abs(x + 150) < 140 ? 2 : 1), R(10, 20), [0x8a96a8, 0x9aa2b0, 0x7a8698][RI(3)]);
    far.sph(-200, -20, -760, 700, 260, 220, 0x50704a); far.box(-160, 0, -540, 14, 120, 14, 0x6a7890);
    for (let x = -80; x < 420; x += 6) far.box(x * .9 + 250, 22, -320 + x * .6, 6.4, 1.2, 3.4, 0x5a7a62, Math.atan2(.6, .9)); for (let x = -80; x < 420; x += 60) far.box(x * .9 + 250, 0, -320 + x * .6, 4, 22, 4, 0x8a8478);
    const fg = far.geo(); bake(fg, 0, 120, .8, 1.05); const fm = new THREE.Mesh(fg, S.mat({ vc: true })); fm.userData.noShadow = true; sc.add(fm);
    const fl = LP({ jitter: 0 }); for (let i = 0; i < 260; i++) fl.box(R(-500, 300), R(4, 70), -545 + R(-20, 10), R(2, 4), 1.2, .4, [0xffd890, 0xffe8c0, 0xc8e0ff][RI(3)]); const flm = fl.mesh(S.mat({ vc: true, lit: 0, transparent: true, opacity: 0 })); flm.userData.noShadow = true; sc.add(flm); nightM.push(flm.material);
    // the track and its pylons: a tapered round column on a footing (a pier cap in the river), a hammerhead under the beam, a bearing
    const tm = new THREE.Mesh(trackGeo(T), S.mat({ vc: true, side: THREE.DoubleSide, rough: .5 })); sc.add(tm);
    const py = LP({ jitter: 0 }); for (let i = 0; i < T.N; i += 9) { const x = T.X[i], z = T.Z[i], top = T.Y[i] - 1.4, ry = Math.atan2(-T.NZ[i], T.NX[i]); if (Math.abs(x - 178) < 26 && Math.abs(z - 48) < 26) continue;
      const gh = groundH(x, z), y0 = Math.max(0, gh) - .3; if (gh < .1) py.cyl(x, -1, z, 1.0, 1.3, 0x6a665e, 16); else py.box(x, y0, z, 1.9, .55, 1.9, 0xb8b4aa, ry).box(x, y0 + .55, z, 1.5, .12, 1.5, 0xc8c4ba, ry);
      py.cyl(x, y0, z, .5, top - .9 - y0, 0xe8e4dc, 16, .8).boxc(x, top - .75, z, 1.3, .3, .76, 0xd8d4cc, ry).boxc(x, top - .35, z, 2.0, .5, 1.0, 0xe8e4dc, ry).boxc(x, top - .05, z, 1.2, .1, .8, 0x5a5a62, ry); }
    const pyg = py.geo(); bake(pyg, 0, 13, .62, 1.03, .14, 1.1); sc.add(new THREE.Mesh(pyg, S.mat({ vc: true, rough: .8 })));
    // ---- pavilions
    const P = LP({ jitter: .02 }), G = Geo(), NL = LP({ jitter: 0 });
    // the station, Place d'Accueil: platforms with their yellow edge, canopies with an orange fascia, the Expo mark on a pylon
    P.box(0, 0, 0, 34, 5.6, 4, 0xe8e4dc); for (const z of [-3.6, 3.6]) { const sz = Math.sign(z); P.box(0, 0, z, 36, 5.4, 3, 0xe8e4dc).box(0, 5.4, z, 36.4, .3, 3.2, 0xe8742a).box(0, 5.7, z - sz * 1.25, 36, .02, .3, 0xf4d040);
      for (let x = -16; x <= 16; x += 8) P.cyl(x, 5.7, z + sz * 1.3, .14, 4.6, 0xf4f0e8, 10).box(x, 10.3, z + sz * 1.3, .5, .2, .5, 0xd8d4cc);
      P.box(0, 10.5, z + sz * .9, 36, .3, 3.6, 0xf4f0e8).cyl(-18.2, 10.65 - 18.2, z - sz * .9, .22, 36.4, 0xe8742a, 12, 1, 0, Math.PI / 2);
      for (let x = -14; x <= 14; x += 7) P.box(x, 5.7, z + sz * .6, 2.2, .45, .5, 0x8a6a4a).box(x, 6.15, z + sz * .8, 2.2, .5, .1, 0x8a6a4a); }
    for (let x = -16; x <= 16; x += 8) for (const z of [-4.9, 4.9]) NL.sph(x, 9.9, z, .7, .5, .7, 0xfff0c8, 0, 0, 0, 2);
    // the United States: Buckminster Fuller's dome, a double layer of struts with their hubs, a skin of flat panels, the minirail through it
    const DC = new THREE.Vector3(178, 15, 48), DR = 30, ico = new THREE.IcosahedronGeometry(1, 4), pa = ico.attributes.position, seen = new Set(), A = new THREE.Vector3(), B = new THREE.Vector3(), DN = LP({ jitter: 0 });
    const near = p => { for (let i = 0; i < T.N; i += 2) { const dx = T.X[i] - p.x, dy = T.Y[i] + 1.5 - p.y, dz = T.Z[i] - p.z; if (dx * dx + dy * dy * 1.6 + dz * dz < 36) return true; } return false; };
    for (let i = 0; i < pa.count; i += 3) for (let k = 0; k < 3; k++) { const a = i + k, b = i + (k + 1) % 3; A.fromBufferAttribute(pa, a); B.fromBufferAttribute(pa, b); const key = [A, B].map(v => v.toArray().map(x => x.toFixed(3)).join(',')).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
      for (const [r, w, cc] of [[DR, .22, 0xf0f0f4], [DR - 1.6, .16, 0xd8dce4]]) { const a3 = A.clone().multiplyScalar(r).add(DC), b3 = B.clone().multiplyScalar(r).add(DC); if (a3.y < 0 && b3.y < 0) continue; if (near(a3) || near(b3)) continue; G.beam(a3, b3, w, cc); } }
    for (let i = 0; i < pa.count; i += 7) { A.fromBufferAttribute(pa, i); const a3 = A.clone().multiplyScalar(DR).add(DC), b3 = A.clone().multiplyScalar(DR - 1.6).add(DC); if (a3.y > 0 && !near(a3)) G.beam(a3, b3, .12, 0xe0e4ea); }
    { const sv = new Set(); for (let i = 0; i < pa.count; i++) { A.fromBufferAttribute(pa, i); const k = A.toArray().map(x => x.toFixed(3)).join(','); if (sv.has(k)) continue; sv.add(k); const a3 = A.clone().multiplyScalar(DR).add(DC); if (a3.y < .5 || near(a3)) continue; DN.ball(a3.x, a3.y, a3.z, .3, 0xf8f8fc); } }
    const skin = new THREE.Mesh(new THREE.IcosahedronGeometry(DR - .8, 3), S.mat({ color: 0xcfe6ff, transparent: true, opacity: .09, side: THREE.DoubleSide, depthWrite: false, rough: .06, metal: .3, flat: true })); skin.position.copy(DC); skin.userData.noShadow = true; sc.add(skin);
    P.cyl(178, 0, 48, 26.6, 1.1, 0xd8d0c0, 48).box(178, 0, 48, 26, 9, 18, 0xe8e0d0).box(178, 9, 48, 30, .4, 22, 0xd8d0c0).box(168, 13, 52, 14, .3, 14, 0xd8d0c0);/* the base ring, the platforms inside */
    for (let k = -12; k <= 12; k += 3) P.box(178 + k, 9.4, 37.2, .08, 1, .08, 0xf4f4f4); P.box(178, 10.4, 37.2, 24, .08, .08, 0xf4f4f4);
    // the Soviet Union: a long glass hall under a roof that sweeps up like a ski jump
    { const x = 352, z = -30; P.box(x, 0, z, 26, 14, 64, 0x2a3a4a).box(x, 0, z, 26.4, 1.4, 64.4, 0xd8d4cc); for (let k = -30; k <= 30; k += 4) P.box(x - 13.3, 1.4, z + k, .3, 12.6, .3, 0xd8d4cc).box(x + 13.3, 1.4, z + k, .3, 12.6, .3, 0xd8d4cc); P.box(x - 13.3, 7.4, z, .2, .2, 64, 0xd8d4cc);
      P.box(x, 20, z + 6, 34, 1.4, 78, 0xf2f2f4, 0, -.24).box(x, 19.4, z + 6, 32, .6, 76, 0x9a9ca4, 0, -.24).box(x - 17.1, 20, z + 6, .3, 1.6, 78.4, 0xd8343c, 0, -.24).box(x + 17.1, 20, z + 6, .3, 1.6, 78.4, 0xd8343c, 0, -.24);
      P.box(x - 14, 0, z + 34, 1.6, 30, 1.6, 0xd8d4cc).box(x + 14, 0, z + 34, 1.6, 30, 1.6, 0xd8d4cc).box(x, 24, z - 32, 6, 4, .4, 0xd8343c); for (let k = 0; k < 4; k++) P.box(x, 0, z - 33 - k * 1.2, 14, 1.2 - k * .3, 1.2, 0xd8d4cc); NL.box(x - 13.5, 2, z, .1, 10, 58, 0xffe0a8); }
    // Canada: Katimavik, the upturned pyramid on four legs, red; the flag by it
    { const x = 168, z = -176; for (const [a, b] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) P.box(x + a, 0, z + b, 2.4, 11, 2.4, 0xd8d4cc); P.cyl(x, 11, z, 12, 13, 0xc8402a, 4, 2.4).cyl(x, 24, z, 28.6, .8, 0xd84a30, 4).cyl(x, 24.8, z, 27.6, .25, 0xe8e0d0, 4).box(x, 0, z, 10, 11, 10, 0x4a5a6a); NL.box(x, 10.6, z, 9, .2, 9, 0xffd8a0);
      P.cyl(x + 24, 0, z + 18, .14, 17, 0xe8e8e8, 8).ball(x + 24, 17.1, z + 18, .22, 0xe8b030).box(x + 24.6, 15.2, z + 18, 1.0, 1.6, .06, 0xd8343c).box(x + 26.1, 15.2, z + 18, 2.0, 1.6, .06, 0xf8f4ee).box(x + 27.6, 15.2, z + 18, 1.0, 1.6, .06, 0xd8343c).box(x + 26.1, 15.7, z + 18, .5, .6, .08, 0xd8343c); }
    // France: a tall pavilion wrapped in white aluminium fins
    { const x = -16, z = -232; P.box(x, 0, z, 30, 26, 30, 0x3a4a6a); for (let k = -15; k <= 15; k += 1.5) { P.box(x + k, 2, z - 15.6, .5, 24, 1.4, 0xf0f0f0).box(x + k, 2, z + 15.6, .5, 24, 1.4, 0xf0f0f0).box(x - 15.6, 2, z + k, 1.4, 24, .5, 0xf0f0f0).box(x + 15.6, 2, z + k, 1.4, 24, .5, 0xf0f0f0); }
      P.box(x, 26, z, 34, 2, 34, 0xf8f8f8).box(x, 28, z, 32, .4, 32, 0xd8d8dc).box(x, 0, z - 17.5, 10, 3.4, 2.6, 0x2a3448).box(x, 3.4, z - 18, 12, .3, 4, 0xf0f0f0); NL.box(x, 4, z - 14.8, 26, 18, .2, 0xffe6b8); }
    // Québec: a cube of dark glass that glows gold at night, a pool in front
    { const x = -102, z = -150; P.box(x, 0, z, 24, 24, 24, 0x1a2430); for (let k = -12; k <= 12; k += 3) P.box(x + k, 0, z - 12.1, .2, 24, .2, 0x6a7a8a).box(x - 12.1, 0, z + k, .2, 24, .2, 0x6a7a8a); for (let y = 6; y < 24; y += 6) P.box(x, y, z - 12.1, 24, .2, .2, 0x6a7a8a).box(x - 12.1, y, z, .2, .2, 24, 0x6a7a8a);
      P.box(x, 24, z, 24.6, .5, 24.6, 0x8a96a2); const gh = Math.max(.2, groundH(x, z - 22)); P.box(x, gh - .1, z - 22, 22, .2, 10, 0xd8d4cc).box(x, gh, z - 22, 20, .12, 8, 0x3a8aa8); NL.box(x, .5, z - 12.2, 23, 23, .1, 0xffc870); NL.box(x - 12.2, .5, z, .1, 23, 23, 0xffb860); }
    // La Ronde: the wheel (it turns: two rims, spokes, ties; its cabins hang level) and the Gyrotron, a white space-frame pyramid
    wheel = new THREE.Group(); const WH = new THREE.Group(); WH.position.set(-196, 22, 32); WH.rotation.y = .5; WH.add(wheel); sc.add(WH);
    { const W = LP({ jitter: 0 }), n = 16, r = 18;
      for (const zz of [-1.3, 1.3]) { for (let k = 0; k < 40; k++) { const a = k / 40 * 6.2832, a2 = (k + 1) / 40 * 6.2832, ri = r * .6; seg(W, Math.cos(a) * r, Math.sin(a) * r, zz, Math.cos(a2) * r, Math.sin(a2) * r, zz, .24, 0xf2f2f2, 6); seg(W, Math.cos(a) * ri, Math.sin(a) * ri, zz, Math.cos(a2) * ri, Math.sin(a2) * ri, zz, .12, 0xe8b030, 5); }
        for (let k = 0; k < n; k++) { const a = (k + .5) / n * 6.2832; seg(W, Math.cos(a) * 1.2, Math.sin(a) * 1.2, zz * .7, Math.cos(a) * r, Math.sin(a) * r, zz, .09, 0xf4f4f4, 5); } }
      for (let k = 0; k < n; k++) { const a = k / n * 6.2832, x = Math.cos(a) * r, y = Math.sin(a) * r, a2 = (k + .5) / n * 6.2832; seg(W, x, y, -1.45, x, y, 1.45, .15, 0xe8b030, 6); seg(W, x, y, -1.3, Math.cos(a2) * r, Math.sin(a2) * r, 1.3, .06, 0xd8d8d8, 4); }
      W.cyl(0, -1.7, 0, 1.3, 3.4, 0xd8d4cc, 16, 1, Math.PI / 2, 0).cyl(0, -2.2, 0, .55, 4.4, 0x8a8a92, 12, 1, Math.PI / 2, 0);
      wheel.add(W.mesh(S.mat({ vc: true, rough: .45, metal: .3 }))); const WL = LP({ jitter: 0 }); for (let k = 0; k < 40; k++) { const a = k / 40 * 6.2832; for (const zz of [-1.6, 1.6]) WL.ball(Math.cos(a) * r, Math.sin(a) * r, zz, .3, [0xff6a8a, 0xffd060, 0x60d0ff][k % 3]); }
      const wl = WL.mesh(S.mat({ vc: true, lit: 0 })); wl.userData.noShadow = true; wheel.add(wl); nightM.push(wl.material);
      const gg = LP({ jitter: 0 }); gg.cyl(0, -1.0, 0, .05, 1.0, 0x9a9aa2, 5).cyl(0, -1.2, 0, .5, .22, 0xffffff, 14, .45).sph(0, -1.9, 0, 1.6, 1.45, 1.45, 0xffffff, 0, 0, 0, 2).cyl(0, -2.79, 0, .38, 1.68, 0x22344a, 14, 1, 0, Math.PI / 2).sph(0, -2.55, 0, 1.1, .35, 1.1, 0xe8e4dc, 0, 0, 0, 1);
      gond = new THREE.InstancedMesh(gg.geo(), S.mat({ vc: true, rough: .35 }), n); gond.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); for (let k = 0; k < n; k++) gond.setColorAt(k, lin([0xd8343c, 0x2a6ab8, 0xe8b030, 0x1a9a8a][k % 4])); gond.frustumCulled = false; WH.add(gond);
      const SU = LP({ jitter: 0 }); for (const zz of [-1, 1]) { for (const sx of [-1, 1]) seg(SU, sx * 9.5, -21.6, zz * 4.2, 0, 0, zz * 2.4, .5, 0xd8d4cc, 10, .8); seg(SU, -6.6, -14, zz * 3.7, 6.6, -14, zz * 3.7, .25, 0xd8d4cc, 8); SU.boxc(0, 0, zz * 2.4, 1.4, 1.4, .8, 0xc8c4bc); }
      SU.box(0, -23, 0, 24, 1.4, 11, 0xd8d4cc).box(0, -21.6, -6.2, 6, .3, 2, 0xc8c4bc); const sug = SU.geo(); bake(sug, -23, 0, .7, 1.02); WH.add(new THREE.Mesh(sug, S.mat({ vc: true, rough: .6, metal: .2 }))); spin(0); }
    { const x = -78, z = 196, h = 32, b = 24, apex = new THREE.Vector3(x, h, z), base = [[-b, -b], [b, -b], [b, b], [-b, b]].map(([a, c2]) => new THREE.Vector3(x + a, 0, z + c2));
      for (let k = 0; k < 4; k++) { const p0 = base[k], p1 = base[(k + 1) % 4]; for (let j = 0; j <= 6; j++) { const f = j / 6, l0 = p0.clone().lerp(apex, f), l1 = p1.clone().lerp(apex, f); G.beam(l0, l1, .5, 0xf4f4f4); if (j < 6) { G.beam(l0, p0.clone().lerp(apex, f + 1 / 6).lerp(p1.clone().lerp(apex, f + 1 / 6), .5), .35, 0xe8e8e8); } } G.beam(p0, apex, .7, 0xffffff); }
      P.box(x, 0, z, 26, 6, 26, 0xd84a7a); NL.box(x, 6, z, 22, .3, 22, 0xff7ab0); }
    // Habitat 67 on its pier, far off (window bands, planters); small kiosks and flags along the paths
    for (let i = 0; i < 26; i++) { const x = -360 + (i % 9) * 7 + RI(2) * 3, y = (i / 9 | 0) * 4.5 + RI(2) * 2, z = -330 + RI(3) * 5; P.box(x, y, z, 7, 3.6, 4.4, 0xe2dacb).box(x, y + 1, z + 2.22, 5.4, 1.6, .06, 0x2a3440).box(x, y + .2, z + 2.6, 5, .5, .8, 0x6a8a4a); }
    for (let i = 0; i < 40; i++) { const k = (i * 37) % T.N, x = T.X[k] + T.NX[k] * R(8, 14) * (i % 2 ? 1 : -1), z = T.Z[k] + T.NZ[k] * R(8, 14) * (i % 2 ? 1 : -1), y = Math.max(0, groundH(x, z)); P.cyl(x, y, z, .08, 9, 0xd8d8d8, 6).box(x + .9, y + 7.4, z, 1.6, 1.1, .05, [0xd8343c, 0x2a6ab8, 0xe8b030, 0x1a9a8a, 0xe8742a][i % 5]); }
    const KSP = []; for (let i = 0; i < 26; i++) { const k = (i * 53 + 11) % T.N, x = T.X[k] + T.NX[k] * R(18, 30), z = T.Z[k] + T.NZ[k] * R(18, 30), y = Math.max(0, groundH(x, z)), cc = [0xe8742a, 0x1a9a8a, 0xd84a7a, 0xe8b030][i % 4]; KSP.push([x, z]);
      P.cyl(x, y, z, 2, 2.6, 0xf4f0e8, 14).box(x, y + .9, z + 1.6, 1.8, .9, .5, 0x2a3440).cone(x, y + 2.6, z, 3, 1.6, cc, 14).cyl(x, y + 2.5, z, 3.02, .2, cc, 14).cyl(x, y + 4.2, z, .1, .8, 0xd8d8d8, 6); NL.ball(x, y + 5.1, z, .35, 0xffe0a0); }
    // a walk beside the line, its lamp posts; trees with round crowns (not on the walk)
    const PW = Geo(), WK = []; for (let i = 0; i < T.N; i++) { const j = (i + 1) % T.N, side = -1, o = 10, w = 1.3, p = (k, l) => { const x = T.X[k] + T.NX[k] * side * (o + l), z = T.Z[k] + T.NZ[k] * side * (o + l); return [x, groundH(x, z) + .07, z]; };
      const a = p(i, -w), b = p(j, -w), c2 = p(j, w), d = p(i, w); WK.push(a, c2); if (Math.min(a[1], b[1], c2[1], d[1]) < .35) continue; PW.quadc(a, b, c2, d, 0xcfc4ae, 0xcfc4ae, 0xc4b8a0, 0xc4b8a0);
      if (i % 12 === 0) { const x = d[0] + T.NX[i] * side * .5, z = d[2] + T.NZ[i] * side * .5, y = d[1] - .07; P.cyl(x, y, z, .18, .45, 0x3a3a40, 10).cyl(x, y + .45, z, .07, 3.9, 0x4a4a52, 8, .7).cyl(x, y + 4.62, z, .26, .07, 0x3a3a40, 14); NL.sph(x, y + 4.4, z, .6, .6, .6, 0xfff0c8, 0, 0, 0, 2); }
      if (i % 5 === 2) P.box(a[0], a[1] - .07, a[2], .5, .45, 1.6, 0x8a6a4a, Math.atan2(T.TX[i], T.TZ[i])); }
    const pwm = new THREE.Mesh(PW.geo(), S.mat({ vc: true, rough: .95, side: THREE.DoubleSide })); pwm.userData.noShadow = true; pwm.receiveShadow = true; sc.add(pwm);
    const TR = LP({ jitter: .08 }); for (let i = 0; i < 260; i++) { const x = R(-260, 420), z = R(-300, 260); if (Math.hypot(x - 178, z - 48) < 36) continue; let ok = true; for (let k = 0; k < T.N; k += 3) if (Math.abs(T.X[k] - x) < 6 && Math.abs(T.Z[k] - z) < 6) { ok = false; break; } if (!ok) continue;
      for (let k = 0; k < WK.length; k += 2) if (Math.abs(WK[k][0] - x) < 4 && Math.abs(WK[k][2] - z) < 4) { ok = false; break; } if (!ok) continue; if (KSP.some(([kx, kz]) => Math.hypot(kx - x, kz - z) < 8)) continue; const y = groundH(x, z); if (y < .3) continue;
      const h = R(2, 3.6), s = R(3, 5), g1 = [0x4e8a3a, 0x5e9a40, 0x3e7a34, 0x6aa048][i % 4], g2 = [0x5e9a40, 0x6aa048, 0x4e8a3a, 0x78ac50][i % 4], a = R(0, 6.28);
      TR.cyl(x, y - .1, z, .22, h + .6, 0x5a3e28, 7, .6).sph(x, y + h + s * .4, z, s, s * .82, s, g1, 0, 0, 0, 1).sph(x + Math.cos(a) * s * .32, y + h + s * .62, z + Math.sin(a) * s * .32, s * .66, s * .58, s * .66, g2, 0, 0, 0, 1).sph(x - Math.cos(a) * s * .3, y + h + s * .3, z - Math.sin(a) * s * .3, s * .58, s * .5, s * .58, g1, 0, 0, 0, 1); }
    const trg = TR.geo(); bake(trg, 1.5, 9, .55, 1.12, .08, .9); sc.add(new THREE.Mesh(trg, S.mat({ vc: true, rough: .9 })));
    const Pg = mergeGeo([P.geo()]); bake(Pg, 0, 28, .78, 1.04, .05, .6); sc.add(new THREE.Mesh(Pg, S.mat({ vc: true, rough: .7 }))); sc.add(new THREE.Mesh(mergeGeo([G.geo(), DN.geo()]), S.mat({ vc: true, side: THREE.DoubleSide, metal: .4, rough: .45 })));
    const nl = NL.mesh(S.mat({ vc: true, lit: 0 })); nl.userData.noShadow = true; sc.add(nl); nightM.push(nl.material);
    // signs: the Expo mark at the station, CCCP on the Soviet roof's prow
    const sg = (tex, w, h, x, y, z, ry) => { const mt = S.mat({ map: tex, lit: 0 }); for (const k of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt); m.position.set(x, y, z); m.rotation.y = ry + k; m.userData.noShadow = true; sc.add(m); } };
    const SP = LP({ jitter: 0 }); sg(logoTex(), 7, 7, -22, 9, -6.5, Math.PI / 2); sg(logoTex(), 7, 7, 22, 9, 6.5, Math.PI / 2); SP.box(-22, 0, -6.5, .4, 5.5, .4, 0xf4f0e8).box(22, 0, 6.5, .4, 5.5, .4, 0xf4f0e8); sg(signTex([['CCCP', '700 40px "Josefin Sans", sans-serif', 34]], '#d8343c', '#f8f0e0'), 12, 3, 352, 25.6, -62.4, Math.PI);
    sg(signTex([['TERRE DES HOMMES', '700 26px "Josefin Sans", sans-serif', 32]], '#f4f0e8', '#1a2a6a', 512, 64), 20, 2.5, 0, 7.6, -7.4, 0); SP.box(-9.6, 0, -7.4, .3, 8.8, .3, 0xf4f0e8).box(9.6, 0, -7.4, .3, 8.8, .3, 0xf4f0e8); sc.add(SP.mesh(S.mat({ vc: true, rough: .6 })));
    // crowds on the plazas: people in two instanced sets (their clothes; skin, hair and legs), each turned its own way
    const N0 = 420, pA = LP({ jitter: 0 }).cyl(0, .72, 0, .17, .64, 0xffffff, 10, 1.25).sph(0, 1.34, 0, .5, .16, .3, 0xffffff).sph(-.26, 1.06, 0, .11, .52, .13, 0xffffff, 0, 0, .1).sph(.26, 1.06, 0, .11, .52, .13, 0xffffff, 0, 0, -.1).geo();
    const pB = LP({ jitter: 0 }).sph(0, 1.6, 0, .28, .32, .28, 0xffffff, 0, 0, 0, 1).sph(0, 1.68, -.02, .3, .2, .3, 0x4a3426, 0, 0, 0, 1).cyl(-.08, 0, 0, .07, .76, 0x3a3e4a, 6).cyl(.08, 0, 0, .07, .76, 0x3a3e4a, 6).sph(-.08, .04, .05, .12, .08, .2, 0x2a2420).sph(.08, .04, .05, .12, .08, .2, 0x2a2420).geo();
    const crowd = new THREE.InstancedMesh(pA, S.mat({ vc: true }), N0), crowdB = new THREE.InstancedMesh(pB, S.mat({ vc: true }), N0); for (const m of [crowd, crowdB]) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N0 * 3), 3); m.frustumCulled = false; sc.add(m); }
    const HOT = [[0, 8], [175, 48], [300, -40], [168, -150], [-16, -205], [-102, -128], [-170, 40], [-78, 160]];
    for (let i = 0; i < N0; i++) { const [hx, hz] = HOT[i % HOT.length], a = R(0, 6.28), r = R(4, 30), x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r; m4.compose(v3.set(x, Math.max(.2, groundH(x, z)), z), q.setFromEuler(e3.set(0, R(0, 6.28), 0)), sc3.set(1, R(.85, 1.1), 1)); crowd.setMatrixAt(i, m4); crowdB.setMatrixAt(i, m4);
      crowd.setColorAt(i, lin([0xd8343c, 0x2a6ab8, 0xe8b030, 0x1a9a8a, 0xf4f0e8, 0xe8742a, 0x8a4ab8, 0x3a3a48][RI(8)])); crowdB.setColorAt(i, lin([0xf0c8a0, 0xe0b48c, 0xb07a50, 0x7a4a2a, 0xf4d4b8][RI(5)])); } e3.set(0, 0, 0);
    // the train: five cars, white with an orange band and a blue roof, long windows with riders behind them, a rounded nose and tail; Miko in the front
    const carM = S.mat({ vc: true, rough: .3, metal: .1 }), glassM = S.mat({ color: 0x9ab8d0, transparent: true, opacity: .3, rough: .05, metal: .6 }), winL = S.mat({ color: 0xffe0a0, lit: 0, transparent: true, opacity: 0 }); nightM.push(winL);
    let sd = 67; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 5; k++) { const g = new THREE.Group(), cg = carGeo(k === 0 ? 'front' : k === 4 ? 'tail' : 'mid', rnd); g.add(new THREE.Mesh(cg.body, carM)); const gm = new THREE.Mesh(cg.glass, glassM); gm.userData.noShadow = true; g.add(gm);
      const wl = new THREE.Mesh(new THREE.BoxGeometry(1.8, .05, k === 0 ? 4.4 : 5), winL); wl.position.set(0, 2.32, k === 0 ? -.4 : 0); wl.userData.noShadow = true; g.add(wl); g.rotation.order = 'YXZ'; sc.add(g); cars.push(g); }
    dog = mikoMesh(S.mat({ vc: true })); dog.scale.setScalar(.75); cars[0].add(dog); dog.position.set(0, .6, 1.6);
    // stamps: a disc with its seal, a glow behind
    for (const sp of STAMPS) { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), S.mat({ map: stampTex(sp), lit: 0, side: THREE.DoubleSide })), gl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), S.mat({ map: glowTex, add: true, opacity: .8, color: sp.col }));
      d.userData.noShadow = gl.userData.noShadow = true; g.add(gl, d); sc.add(g); stampObj.push({ g, d, gl, sp, pos: new THREE.Vector3() }); }
    // tickets: rows along the lanes, instanced
    const tg = LP({ jitter: 0 }).boxc(0, 0, 0, .7, .4, .04, 0xffd060).boxc(0, 0, .025, .5, .06, .01, 0xd8343c).geo(); tick = new THREE.InstancedMesh(tg, S.mat({ vc: true, lit: 0 }), 160); tick.frustumCulled = false; tick.userData.noShadow = true; sc.add(tick);
    ticks.length = 0; let n = 0; for (let s0 = 60; s0 < T.L - 40 && n < 160; s0 += R(40, 70)) { const side = [-1, 0, 1][RI(3)]; if (STAMPS.some(sp => Math.abs(sp.s - s0) < 30)) continue; for (let j = 0; j < 5 && n < 160; j++) { ticks.push({ s: s0 + j * 4, side, on: true, p: new THREE.Vector3() }); n++; } }
    m4.makeScale(0, 0, 0); for (let i = 0; i < 160; i++) tick.setMatrixAt(i, m4);
    // fireworks: one points set
    const FN = 1400; fw = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 2.6, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true }));
    fw.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(FN * 3), 3)); fw.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(FN * 3), 3)); fw.geometry.userData.lin = true; fw.frustumCulled = false; sc.add(fw);
    fwP.length = 0; for (let i = 0; i < FN; i++) fwP.push({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, g: 0, b: 0, L: 1 });
    // sparks off the wheels when the train is pushed in a curve
    dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: .5, map: glowTex, color: lin(0xffc070), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(60 * 3), 3)); dust.frustumCulled = false; sc.add(dust); dust.P = Array.from({ length: 60 }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    ready = true; }
  // La Ronde's wheel turns; its cabins stay level
  function spin(dt) { wheel.rotation.z += dt * .12; const a0 = wheel.rotation.z; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832 + a0; m4.makeTranslation(Math.cos(a) * 18, Math.sin(a) * 18, 0); gond.setMatrixAt(k, m4); } gond.instanceMatrix.needsUpdate = true; }
  // ---------------------------------------------------------------- sky
  let skyKey = -1;
  function setDay(p) { let i = 0; while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++; const A = SKY[i], B = SKY[i + 1], k = clamp((p - A[0]) / (B[0] - A[0]), 0, 1), mix = (a, b) => cA.set(a).lerp(cB.set(b), k).getHex();
    const key = Math.round(p * 160); if (key !== skyKey) { skyKey = key; S.setSky(mix(A[1], B[1]), mix(A[2], B[2]), mix(A[3], B[3])); }
    const sun = lerp(A[5], B[5], k); S.sun.color.copy(lin(mix(A[4], B[4]))); S.sun.intensity = sun * Math.PI * .75; S.hemi.intensity = (.35 + .4 * sun) * Math.PI * .6; S.opts.exposure = lerp(A[6], B[6], k); S.setLight([-.5, .25 + .4 * (1 - p), .6 - p * .4]);
    const night = clamp((p - .55) / .35, 0, 1); for (const m of nightM) { if (m.transparent && m.uniforms) m.uniforms.uOpacity.value = night * .7; else m.uniforms.uColor.value.setRGB(.25 + night * .75, .25 + night * .75, .25 + night * .75); } }
  // ---------------------------------------------------------------- fireworks
  function shell() { const x = R(-260, -110), y = R(70, 120), z = R(40, 220), hue = R(0, 1), n = RI(40) + 60, two = Math.random() < .4; let k = 0;
    for (const p of fwP) { if (p.l > 0) continue; const a = R(0, 6.2832), u = R(-1, 1), sp = R(13, 18) * (two && k % 2 ? .6 : 1), sq = Math.sqrt(1 - u * u); p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * sq * sp; p.vy = u * sp; p.vz = Math.sin(a) * sq * sp;
      col.setHSL(two && k % 2 ? (hue + .5) % 1 : hue, .85, .62); p.r = col.r; p.g = col.g; p.b = col.b; p.l = p.L = R(1.6, 2.6); if (++k >= n) break; }
    K.sfx.play('shared/bdrum', { vol: .28, rate: R(.75, .95), fb: () => { K.sfx.noise(.6, 300, .1, .05, 'lowpass'); K.sfx.kick(.02, .1); } }); }/* (a concert bass drum, far: VCSL, CC0) */
  function stepFw(dt) { const pa = fw.geometry.attributes.position.array, ca = fw.geometry.attributes.color.array; let i = 0;
    for (const p of fwP) { if (p.l > 0) { p.l -= dt; p.vy -= 7 * dt; p.vx *= 1 - dt * .9; p.vy *= 1 - dt * .9; p.vz *= 1 - dt * .9; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      const k = p.l > 0 ? Math.min(1, p.l / p.L * 1.6) * (.7 + .3 * Math.sin(p.l * 30)) : 0; pa[i * 3] = p.x; pa[i * 3 + 1] = p.y; pa[i * 3 + 2] = p.z; ca[i * 3] = p.r * k * 2; ca[i * 3 + 1] = p.g * k * 2; ca[i * 3 + 2] = p.b * k * 2; i++; }
    fw.geometry.attributes.position.needsUpdate = fw.geometry.attributes.color.needsUpdate = true; }
  // ---------------------------------------------------------------- the train along the beam
  function placeCars() { for (let k = 0; k < cars.length; k++) { const g = cars[k]; T.at(st.s - k * 6.1, o1); g.position.set(o1.x, o1.y + .25, o1.z);
      const tilt = st.lean * .05 + (T.K[o1.i] * st.v * st.v / GRIP) * T.TURN[o1.i] * -.06 * (1 + st.stress); g.rotation.set(-Math.asin(clamp(o1.ty, -1, 1)), Math.atan2(o1.tx, o1.tz), tilt + (st.stress > .4 ? Math.sin(K.t * 40 + k) * .02 * st.stress : 0)); } }
  const lanePos = (s, side, out, h = 2.2) => { T.at(s, o2); return out.set(o2.x + o2.nx * side * 2.6, o2.y + h, o2.z + o2.nz * side * 2.6); };
  function safeAhead() { let m = 99; for (let d = 0; d < 70; d += DS) { const vs = T.VS[T.idx(st.s + d)]; if (vs < m) m = vs; } return m; }
  return { overTitle: '',
    init() { if (!ready) build(); K.sfx.preload(['expo/music', 'expo/whoosh', 'expo/stamp', 'expo/engine', 'expo/crash', 'shared/coin', 'shared/bdrum', 'expo/screech', 'expo/clack', 'shared/flex', 'shared/wood', 'vibes']);/* (CC0: an upbeat loop, the pavilions going by, stamps, tickets, the motor, the crash) */ Object.assign(st, { s: 30, v: 12, lean: 0, stress: 0, time: 0, phase: 'play', pt: 0, got: STAMPS.map(() => false), lap: 0, clack: 0, labT: 0, crashR: 0, fwT: 0, screech: 0, showT: 0 }); st.crashV = null;
      for (const tk of ticks) tk.on = true; for (const p of fwP) p.l = 0; this.score = 0; this.overTitle = ''; skyKey = -1; placeCars(); T.at(st.s - 22, o1); st.camP.set(o1.x, o1.y + 8, o1.z); st.camL.set(cars[0].position.x, cars[0].position.y, cars[0].position.z); },
    press(k) { /* held keys are read in step */ },
    step(dt) { K.sfx.music.play('expo/music', { vol: .5, fb: SONG }); st.pt += dt; st.labT -= dt;
      K.sfx.loop('expo/engine', st.phase === 'play' || st.phase === 'home' || st.phase === 'late' ? { vol: .05 + clamp(st.v / 36, 0, 1) * .2, rate: .7 + clamp(st.v / 36, 0, 1) * .75 } : null);/* (the motor under the cars, with the speed) */
      if (st.phase === 'play') { st.time += dt;
        const up = K.H('ArrowUp') || K.H('KeyW'), dn = K.H('ArrowDown') || K.H('KeyS'), lx = -K.hx();
        st.v += (up ? 7 : 0) * dt - (dn ? 14 : 0) * dt - (st.v - 11) * .04 * dt; st.v = clamp(st.v, 5, 36); st.lean = lerp(st.lean, lx, Math.min(1, dt * 9));
        const ps = st.s; st.s += st.v * dt; const i = T.idx(st.s), turn = T.TURN[i], into = turn !== 0 && Math.sign(st.lean) === turn ? Math.abs(st.lean) : 0, vs = T.VS[i] * (1 + .22 * into);
        if (st.v > vs) { st.stress += (st.v / vs - 1) * dt * 3.2; if ((st.screech -= dt) < 0) { st.screech = .12; K.sfx.play('expo/screech', { vol: .1 + st.stress * .3, rate: R(.95, 1.15), gap: .9, fb: () => K.sfx.tone(1900 + R(0, 500), .12, 'sawtooth', .012 + st.stress * .02) }); }/* (a métro's brakes: BigSoundBank, CC0) */ } else st.stress = Math.max(0, st.stress - dt * .7);
        if (st.stress >= 1) { st.phase = 'crash'; st.pt = 0; this.overTitle = 'Derailed'; K.shake = .6; K.sfx.play('expo/crash', { vol: .7, fb: () => { K.sfx.hit(.12); K.sfx.noise(1.2, 500, .14, 0, 'lowpass'); } }); T.at(st.s, o1); st.crashV = new THREE.Vector3(o1.tx * st.v - o1.nx * turn * st.v * .5, 6, o1.tz * st.v - o1.nz * turn * st.v * .5); return; }
        if ((st.clack += st.v * dt) > 18) { st.clack = 0; K.sfx.play('expo/clack', { vol: .3, rate: R(1, 1.25), fb: () => { K.sfx.noise(.04, 1800, .03, 0, 'bandpass', 2); K.sfx.noise(.04, 1600, .025, .07, 'bandpass', 2); } }); }/* (a freight train's wheels on the joints: Extemporalist, CC0) */
        // stamps and tickets: Miko's paw reaches the side she leans to
        const reach = side => side === 0 ? Math.abs(st.lean) < .45 : st.lean * side > .55;
        const sL = ((st.s % T.L) + T.L) % T.L, pL = ((ps % T.L) + T.L) % T.L, crossed = x => (pL <= x && sL > x) || (pL > sL && (x >= pL || x < sL));
        STAMPS.forEach((sp, j) => { if (st.got[j] || !crossed(sp.s)) return; K.sfx.play('expo/whoosh', { vol: .3, rate: R(.9, 1.15), pan: sp.side * -.5 }); if (reach(sp.side)) { st.got[j] = true; this.score += 250; st.label = sp.at; st.labT = 1.6; K.sfx.play('expo/stamp', { vol: .32, fb: () => { K.sfx.chord([72, 76, 79], .5, .04, 0, 'triangle', .01); K.sfx.pluck(84, .6, .05, .12, 'sine'); } }); K.burst(LW / 2, LH * .5, sp.col, 18, 120); }
          else { st.label = 'Missed'; st.labT = 1; K.sfx.play('shared/flex', { vol: .22, rate: .8, fb: () => K.sfx.tone(300, .2, 'triangle', .04, 0, 200) }); } });
        for (const tk of ticks) if (tk.on && crossed(tk.s) && reach(tk.side)) { tk.on = false; this.score += 10; K.sfx.play('shared/coin', { vol: .2, fb: () => K.sfx.coin(.025) }); }
        // the station: a lap; all seven stamps and it's home
        if (Math.floor(st.s / T.L) > st.lap) { st.lap++; for (const tk of ticks) tk.on = true; if (st.got.every(x => x)) { st.phase = 'home'; st.pt = 0; this.overTitle = 'Terre des Hommes'; this.score += Math.round((TIME - st.time) * 10); K.sfx.chordR('vibes', [60, 64, 67, 72], { v: .04, fb: () => K.sfx.chord([60, 64, 67, 72], 2, .04, 0, 'triangle', .02) }); }
          else { st.label = 'Again'; st.labT = 1.6; K.sfx.play('shared/wood', { vol: .2, fb: () => K.sfx.tone(520, .2, 'triangle', .04) }); } }
        if (st.time >= TIME) { st.phase = 'late'; st.pt = 0; this.overTitle = 'Too late'; } }
      else if (st.phase === 'home') { st.v = Math.max(0, st.v - dt * 9); st.s += st.v * dt; if ((st.fwT -= dt) < 0) { st.fwT = R(.25, .6); shell(); } if (st.pt > 9) { st.phase = 'over'; K.end(); } }
      else if (st.phase === 'late') { st.v = Math.max(5, st.v - dt * 6); st.s += st.v * dt; if ((st.fwT -= dt) < 0) { st.fwT = R(.3, .8); shell(); } if (st.pt > 6) { st.phase = 'over'; K.end(); } }
      else if (st.phase === 'crash') { st.crashV.y -= 14 * dt; st.crashR += dt * 2.2; if (st.pt > 3.2) { st.phase = 'over'; K.end(); } }
      if (fw) stepFw(dt);
      // sparks
      const dP = dust.P, da = dust.geometry.attributes.position.array; if (st.phase === 'play' && st.stress > .25) for (let n = 0; n < 3; n++) { const p = dP.find(p => p.l <= 0); if (!p) break; const g = cars[RI(5)].position; p.l = R(.2, .5); p.x = g.x; p.y = g.y - .1; p.z = g.z; p.vx = R(-4, 4); p.vy = R(1, 4); p.vz = R(-4, 4); }
      for (let n = 0; n < dP.length; n++) { const p = dP[n]; if (p.l > 0) { p.l -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } da[n * 3] = p.x; da[n * 3 + 1] = p.l > 0 ? p.y : -999; da[n * 3 + 2] = p.z; } dust.geometry.attributes.position.needsUpdate = true; },
    draw() { const dt = K.dt; this.lastDt = dt; const p0 = clamp(st.time / TIME, 0, 1) * .92, fin = st.phase === 'home' || st.phase === 'late' || (st.phase === 'over' && this.overTitle !== 'Derailed'); if (fin && st.phase !== 'over') st.pFin = p0 + (1 - p0) * clamp(st.pt / 3.5, 0, 1); setDay(fin ? st.pFin : p0);
      if (st.phase === 'crash' || (st.phase === 'over' && this.overTitle === 'Derailed')) { if (st.phase === 'crash') for (let k = 0; k < cars.length; k++) { const g = cars[k], f = Math.max(0, 1 - k * .22); g.position.addScaledVector(st.crashV, dt * f); g.rotation.z += dt * 2 * f * (k % 2 ? 1 : -1); g.rotation.x += dt * f * .8; if (g.position.y < .5) g.position.y = .5; } }
      else placeCars();
      dog.position.x = st.lean * .75; dog.rotation.z = -st.lean * .35; dog.rotation.y = st.lean * .5; dog.gait(K.t * 3, .2);
      spin(dt);
      // stamps face the camera and bob; tickets spin
      for (let j = 0; j < stampObj.length; j++) { const so = stampObj[j]; so.g.visible = !st.got[j]; if (!so.g.visible) continue; lanePos(so.sp.s, so.sp.side, so.pos, 2.8 + Math.sin(K.t * 2 + j) * .25); so.g.position.copy(so.pos); so.g.quaternion.copy(S.cam.quaternion); so.d.rotation.z = Math.sin(K.t * 1.5 + j) * .2; }
      for (let i = 0; i < ticks.length; i++) { const tk = ticks[i]; if (tk.on) { lanePos(tk.s, tk.side, v3, 2.2 + Math.sin(K.t * 3 + i * .7) * .12); m4.compose(v3, q.setFromEuler(e3.set(0, K.t * 2.5 + i, 0)), sc3.set(1, 1, 1)); } else m4.makeScale(0, 0, 0); tick.setMatrixAt(i, m4); } tick.instanceMatrix.needsUpdate = true;
      // the chase camera: behind and above the last car, looking down the beam ahead; up and back for the fireworks
      const end = st.phase === 'home' || st.phase === 'late' || (st.phase === 'over' && this.overTitle !== 'Derailed');
      if (end) { const k = clamp(st.pt / 4, 0, 1); T.at(st.s - 30, o1); v3.set(o1.x - 20 * k, o1.y + 10 + 18 * k, o1.z + 10 * k); v4.set(lerp(cars[0].position.x, -180, k), lerp(cars[0].position.y, 70, k), lerp(cars[0].position.z, 120, k)); }
      else if (st.phase === 'crash' || st.phase === 'over') { v3.copy(st.camP); v4.copy(cars[1].position); }
      else { T.at(st.s - 6.1 * 4 - 14 - st.v * .14, o1); v3.set(o1.x - o1.nx * st.lean * 1.4, o1.y + 7.2 + st.v * .05, o1.z - o1.nz * st.lean * 1.4); T.at(st.s + 24, o2); v4.set(o2.x, o2.y + .6, o2.z); }
      const kk = Math.min(1, dt * (end ? 1.2 : 5)); st.camP.lerp(v3, kk); st.camL.lerp(v4, kk); S.cam.position.copy(st.camP); S.cam.lookAt(st.camL); S.cam.fov = lerp(S.cam.fov, 60 + st.v * .35, Math.min(1, dt * 2)); S.cam.updateProjectionMatrix();
      S.draw(K);
      // HUD
      K.hud(this.score, st.lap && st.phase === 'play' ? 'LAP ' + (st.lap + 1) : 'EXPO 67', -1, K.hs.expo); if (st.phase !== 'play') { this._hudOff = true; }
      if (st.phase === 'play') { const left = Math.max(0, TIME - st.time), mm = (left / 60) | 0, ss = (left | 0) % 60; K.caps('FIREWORKS', LW - 8, 26, 5, 'rgba(243,234,216,.6)', 2, 2); K.txt(mm + ':' + (ss < 10 ? '0' : '') + ss, LW - 8, 37, 9, left < 20 && K.blink(2) ? '#ff8a6a' : '#f3ead8', 2, 700);
      // the passport: seven seals
      const px = 10, py = LH - 22; c.fillStyle = 'rgba(16,24,60,.72)'; c.beginPath(); c.roundRect ? c.roundRect(px - 4, py - 9, 7 * 15 + 6, 22, 5) : c.rect(px - 4, py - 9, 111, 22); c.fill(); K.caps('PASSEPORT', px, py - 2.4, 4.4, 'rgba(243,234,216,.55)', 0, 1);
      STAMPS.forEach((sp, j) => { const x = px + 6 + j * 15, y = py + 6; if (st.got[j]) { K.disc(x, y, 5.4, sp.col); K.disc(x, y, 4, '#f8f2e4'); K.disc(x, y, 2.6, sp.col); } else { c.strokeStyle = 'rgba(243,234,216,.3)'; c.lineWidth = .6; c.beginPath(); c.arc(x, y, 5, 0, 6.2832); c.stroke(); } }); }
      // speed: a dial with the safe speed of the curve ahead marked
      if (st.phase === 'play') { const cx = LW - 34, cy = LH - 12, r = 22, a0 = Math.PI * 1.05, a1 = Math.PI * 1.95, ang = v => a0 + (a1 - a0) * clamp(v / 36, 0, 1), safe = safeAhead();
        c.lineWidth = 3; c.strokeStyle = 'rgba(243,234,216,.18)'; c.beginPath(); c.arc(cx, cy, r, a0, a1); c.stroke(); c.strokeStyle = st.v > safe ? '#ff7a5a' : '#e8b664'; c.beginPath(); c.arc(cx, cy, r, a0, ang(st.v)); c.stroke();
        if (safe < 36) { const a = ang(safe); c.strokeStyle = '#f3ead8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5)); c.lineTo(cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4)); c.stroke(); }
        K.txt(String(Math.round(st.v * 3.6)), cx, cy - 4, 9, '#f3ead8', 1, 700); K.caps('KM/H', cx, cy + 3, 4.4, 'rgba(243,234,216,.55)', 1, 1);
        if (st.stress > .05) { c.fillStyle = 'rgba(243,234,216,.15)'; c.fillRect(cx - 18, cy + 6, 36, 2.4); c.fillStyle = '#ff5a4a'; c.fillRect(cx - 18, cy + 6, 36 * clamp(st.stress, 0, 1), 2.4); }
        if (st.v > safe + 1 && K.blink(3)) K.caps('BRAKE', LW / 2, LH - 14, 7, '#ff9a7a', 1, 3);
        const near = STAMPS.findIndex((sp, j) => !st.got[j] && ((sp.s - (st.s % T.L) + T.L) % T.L) < 90); if (near >= 0) { const sp = STAMPS[near]; K.caps(sp.side === 0 ? 'CENTRE' : sp.side > 0 ? 'LEFT' : 'RIGHT', LW / 2, 32, 6, sp.col === '#1a2a6a' ? '#f3ead8' : '#f3ead8', 1, 3); } }
      if (st.labT > 0) { c.globalAlpha = clamp(st.labT * 2, 0, 1); K.serif(st.label, LW / 2, 58, 15, '#f3ead8', 1); c.globalAlpha = 1; }
      const card = (t1, t2, a) => { if (a <= 0) return; c.globalAlpha = a; const g = c.createLinearGradient(0, 130, 0, 216); g.addColorStop(0, 'rgba(8,10,22,0)'); g.addColorStop(1, 'rgba(8,10,22,.7)'); c.fillStyle = g; c.fillRect(0, 130, LW, 86); K.serif(t1, LW / 2, 184, 19, '#f3ead8', 1); K.serif(t2, LW / 2, 200, 9.5, 'rgba(243,234,216,.85)', 1, 300); c.globalAlpha = 1; };
      if (st.phase === 'home') card('Terre des Hommes', "In 1976 a fire burned the dome's skin. The frame still stands.", clamp((st.pt - 1) * .8, 0, 1));
      if (st.phase === 'late') card('Too late', 'The fireworks went up without you', clamp(st.pt, 0, 1));
      if (st.phase === 'crash') card('Derailed', 'Fifty million visits that summer, and one bad curve', clamp(st.pt - .6, 0, 1));
      if (st.phase === 'over') K.serif(this.overTitle === 'Terre des Hommes' ? "In 1976 a fire burned the dome's skin. The frame still stands." : 'Expo 67 drew fifty million visits', LW / 2, 194, 9.5, '#f3ead8', 1); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!ready) build(); st.phase = 'show'; st.v = 16; st.s += 16 * dt; st.time = TIME * .62; st.lean = 0; st.stress = 0; setDay(.6); placeCars(); spin(dt); dog.gait(0, 0);
      const t = K.t * .07; S.cam.position.set(178 + Math.sin(t) * 70, 30 + Math.sin(t * .7) * 6, 48 + Math.cos(t) * 70); S.cam.lookAt(178, 14, 48); for (const so of stampObj) so.g.visible = false; S.draw(K); },
    exit() { K.sfx.loop('expo/engine', null); if (S) { S.free(); S = null; } ready = false; cars = []; stampObj = []; nightM = []; ticks = []; } }; }
