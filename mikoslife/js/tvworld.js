// ============================================================================
//  MIKO'S LIFE MINI, a game on the Fanal console (catalog.js: mini, by Tuque Rouge): the inner Old Port and the Cité Multimédia, small.
//  The buildings are the game's own map (the real footprints, the known heights, the rest in lots), the ground is the map's own
//  1 m mask painted into a texture (asphalt with kerbs and lane marks, paving, grass, water that catches the light), street lamps along
//  the real roads, round trees in the parks, Miko herself. It renders through gfx.js's modern look: lit, shadowed, fogged, glowing.
//  Walk the streets (arrows, Shift runs), T changes the time of day (dusk, night, day), M the music (a lo-fi loop from sfx.js). Its
//  title screen is the town itself, Miko wandering on her own under a slow flight (attract).
//  It needs the town's map (world.js), so it only runs in the flat, not in the harness.
// ============================================================================
import { maskAt, M, AUDIT, streetAt, APT, ROADS } from './world.js';
import { stage } from './tv/gfx.js';
import { LP, mikoMesh, THREE } from './tv/ps1.js';

const X0 = -150, X1 = 560, Z0 = 150, Z1 = 780, C = 2, GW = (X1 - X0) / C, GH = (Z1 - Z0) / C, PI = Math.PI, W1 = X1 - X0, H1 = Z1 - Z0;
const blocked = (x, z) => { if (x < X0 + 2 || x > X1 - 2 || z < Z0 + 2 || z > Z1 - 2) return true; const k = maskAt(x, z); return k === M.BLD || k === M.WATER || k === M.TRENCH; };
const TIMES = {
  DUSK: { name: 'Dusk', top: '#1a1636', hor: '#d27a6a', fog: '#7a5068', fn: 80, ff: 380, sun: [-0.62, 0.2, 0.62], sc: '#ffae6a', si: 2.0, hs: '#9a86b8', hg: '#3a2a30', hi: 0.75, win: 0xf0b060, lamps: 1, stars: 0.4, disc: '#ffb070', exp: 0.95 },
  NIGHT: { name: 'Night', top: '#03040c', hor: '#1c2448', fog: '#151b36', fn: 60, ff: 320, sun: [0.35, 0.75, -0.4], sc: '#9ab0ff', si: 0.7, hs: '#40508a', hg: '#10121c', hi: 0.55, win: 0xf0b060, lamps: 1, stars: 1, disc: '#f4f0dc', exp: 1.15 },
  DAY: { name: 'Day', top: '#3070c8', hor: '#d4e6f4', fog: '#b4cce2', fn: 140, ff: 520, sun: [0.42, 0.82, 0.38], sc: '#fff2dc', si: 2.7, hs: '#c4daf2', hg: '#6a6458', hi: 1.1, win: 0x2c3a4a, lamps: 0, stars: 0, disc: '#fff8e0', exp: 1.0 },
};
const TN = Object.keys(TIMES);
// the music: a slow, swung lo-fi loop (Dm9 · G13 · Cmaj9 · Am9)
const SONG = { bpm: 84, swing: 0.22, vol: 0.55, lp: 3200, chords: [[38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [33, 55, 60, 64, 67]],
  bass: 'x......x..x.....', bassV: 0.11, arp: 'x.x.x.x.x.x.x.x.', arpV: 0.022, lead: [0, -1, 2, -1, 1, -1, 3, 2, -1, -1, 4, -1, 2, -1, 1, -1], leadV: 0.035, pad: 0.006,
  drums: { k: 'x........x......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' } };

export function mini(K) { const { c, LW, LH, clamp } = K;
  const hash = n => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  let S = null, dog = null, winM = null, lampG = null, starP = null, sunD = null, sunG = null, T = TIMES.DUSK;
  const st = { x: 0, z: 0, yaw: 0, spd: 0, ph: 0, auto: 0, turnTo: undefined, cd: 9, orb: 0, music: true, street: '', stT: 0, lab: '', labT: 0, cx: 0, cy: 60, cz: 0, fov: 60 };
  // the dev build's hooks (flatpc.js: Mark's computer runs this game as "Miko's Life (dev)"); all off on the TV, where it plays as it always has
  const dev = { on: false, speed: 1, fly: false, size: 1, grav: 1, y: 0, vy: 0, fogK: 1, tick: null };
  const edge = (x, z) => x < X0 + 2 || x > X1 - 2 || z < Z0 + 2 || z > Z1 - 2;

  function build() { const t0 = performance.now();
    S = stage({ look: 'modern', fov: 60, far: 900, fog: 0x7a5068, fogN: 80, fogF: 380, amb: 0.4, shadow: { size: 60, dist: 30, map: 2048 }, bloom: 0.75, th: 0.7 }); const sc = S.scene;
    // ---- the map, sampled once at 2 m (buildings, walking) and painted at 1 m into the ground (twice over, so the lane marks are sharp)
    const K2 = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) K2[j * GW + i] = maskAt(X0 + (i + 0.5) * C, Z0 + (j + 0.5) * C);
    const gc = document.createElement('canvas'); gc.width = W1; gc.height = H1; const gx = gc.getContext('2d'), im = gx.createImageData(W1, H1), d = im.data;
    const rc = document.createElement('canvas'); rc.width = W1; rc.height = H1; const rx = rc.getContext('2d'), rim = rx.createImageData(W1, H1), rd = rim.data;
    const GC = { [M.ROAD]: [56, 58, 66], [M.WALK]: [150, 142, 128], [M.PARK]: [66, 104, 54], [M.WATER]: [26, 52, 88], [M.BLD]: [70, 66, 70], [M.TRENCH]: [40, 40, 44], [M.BRIDGE]: [120, 120, 128], [M.RES]: [112, 104, 92] };
    const MK = new Uint8Array(W1 * H1); for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) MK[j * W1 + i] = maskAt(X0 + i + 0.5, Z0 + j + 0.5);
    for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) { const k = MK[j * W1 + i], col = GC[k] || [108, 100, 90], o = (j * W1 + i) * 4, n = (hash(i * 9176 + j * 31) - 0.5) * 14;
      let r = col[0] + n, g = col[1] + n, b = col[2] + n, ro = 235;
      if (k === M.ROAD) { ro = 200; if (i > 0 && j > 0 && i < W1 - 1 && j < H1 - 1) { const e = MK[j * W1 + i + 1] !== k || MK[j * W1 + i - 1] !== k || MK[(j + 1) * W1 + i] !== k || MK[(j - 1) * W1 + i] !== k; if (e) { r += 60; g += 58; b += 54; } } }/* a kerb along every road edge */
      else if (k === M.WALK) { if ((i >> 1) + (j >> 1) & 1) { r -= 9; g -= 9; b -= 8; } }/* paving */
      else if (k === M.PARK) { const v = (hash(i * 31 + j * 7919) - 0.5) * 24; r += v * 0.6; g += v; b += v * 0.4; }
      else if (k === M.WATER) { ro = 40; const w = Math.sin(i * 0.31 + j * 0.13) * 6; r += w; g += w; b += w * 1.4; }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; rd[o] = rd[o + 1] = rd[o + 2] = ro; rd[o + 3] = 255; }
    gx.putImageData(im, 0, 0); rx.putImageData(rim, 0, 0);
    const g2 = document.createElement('canvas'); g2.width = W1 * 2; g2.height = H1 * 2; const x2 = g2.getContext('2d'); x2.imageSmoothingEnabled = true; x2.drawImage(gc, 0, 0, W1 * 2, H1 * 2);
    x2.lineCap = 'butt'; for (const r of ROADS) { if (!r.seg || !r.veh || !(r.w > 6.5)) continue; x2.strokeStyle = 'rgba(236,230,210,.55)'; x2.lineWidth = 0.32; x2.setLineDash([3, 4]); x2.beginPath();/* the lane marks, dashed down the middle */
      for (const s of r.seg) { x2.moveTo((s.ax - X0) * 2, (s.az - Z0) * 2); x2.lineTo((s.ax + s.tx * s.l - X0) * 2, (s.az + s.tz * s.l - Z0) * 2); } x2.stroke(); } x2.setLineDash([]);
    const gtex = new THREE.CanvasTexture(g2); gtex.colorSpace = THREE.SRGBColorSpace; gtex.anisotropy = 8; const rtex = new THREE.CanvasTexture(rc); rtex.anisotropy = 4;
    // a fine grain tiled over it (every 3 m), so close up the ground is a surface and not a blur
    const dc = document.createElement('canvas'); dc.width = dc.height = 128; const dx = dc.getContext('2d'); { const s0 = document.createElement('canvas'); s0.width = s0.height = 16; const sx = s0.getContext('2d'); for (let i = 0; i < 256; i++) { const v = 100 + hash(i * 77) * 56 | 0; sx.fillStyle = `rgb(${v},${v},${v})`; sx.fillRect(i % 16, i / 16 | 0, 1, 1); }
      dx.imageSmoothingEnabled = true; dx.drawImage(s0, 0, 0, 128, 128); const di = dx.getImageData(0, 0, 128, 128), dd = di.data; for (let i = 0; i < dd.length; i += 4) { const v = (hash(i + 5) - 0.5) * 40; dd[i] += v; dd[i + 1] += v; dd[i + 2] += v; } dx.putImageData(di, 0, 0); }
    const dtex = new THREE.CanvasTexture(dc); dtex.wrapS = dtex.wrapT = THREE.RepeatWrapping; dtex.anisotropy = 4;
    const gm = S.mat({ map: gtex, rough: 1 }); gm.roughnessMap = rtex; gm.onBeforeCompile = sh => { sh.uniforms.tDet = { value: dtex }; sh.uniforms.uRep = { value: new THREE.Vector2(W1 / 3, H1 / 3) };
      sh.fragmentShader = 'uniform sampler2D tDet; uniform vec2 uRep;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), texture2D(tDet, vMapUv * uRep).rgb * 2.0, 0.5);'); };
    const pg = new THREE.PlaneGeometry(W1, H1).rotateX(-PI / 2); { const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); }/* (canvas row j is z = Z0 + j) */
    const ground = new THREE.Mesh(pg, gm); ground.position.set((X0 + X1) / 2, 0, (Z0 + Z1) / 2); ground.userData.noShadow = true; sc.add(ground); gtex.flipY = false; rtex.flipY = false;
    // ---- building heights: blocks of touching cells, each known building at its real height, the rest in ~24 m lots
    const lab = new Int32Array(GW * GH).fill(-1); let nl = 0;
    for (let s = 0; s < K2.length; s++) { if (K2[s] !== M.BLD || lab[s] >= 0) continue; const q = [s]; lab[s] = nl; while (q.length) { const cc = q.pop(), i = cc % GW, j = (cc / GW) | 0;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= GW || jj >= GH) continue; const tt = jj * GW + ii; if (K2[tt] === M.BLD && lab[tt] < 0) { lab[tt] = nl; q.push(tt); } } } nl++; }
    const HC = new Float32Array(GW * GH);
    const pip = (p, x, z) => { let cc = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const [xa, za] = p[a], [xb, zb] = p[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) cc = !cc; } return cc; };
    for (const b of AUDIT.BLD || []) { if (!(b.h > 0) || !b.p || b.cx < X0 || b.cx > X1 || b.cz < Z0 || b.cz > Z1) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let j = Math.max(0, (z0 - Z0) / C | 0); j <= Math.min(GH - 1, (z1 - Z0) / C | 0); j++) for (let i = Math.max(0, (x0 - X0) / C | 0); i <= Math.min(GW - 1, (x1 - X0) / C | 0); i++) { const k = j * GW + i; if (lab[k] >= 0 && pip(b.p, X0 + (i + 0.5) * C, Z0 + (j + 0.5) * C)) HC[k] = Math.min(60, b.h); } }
    for (let k = 0; k < HC.length; k++) if (lab[k] >= 0 && !HC[k]) { const i = k % GW, j = (k / GW) | 0; HC[k] = 7 + Math.floor(hash(lab[k] * 131 + (i / 12 | 0) * 7919 + (j / 12 | 0) * 104729) * 5) * 3; }
    // ---- buildings: lit faces with real normals, a darker shopfront storey, a parapet, windows on every wall (lit ones glow)
    const PAL = [0xc4a888, 0xa86a5a, 0xd2c4a8, 0x8e929c, 0xb8805c, 0xdacab0, 0xa08c78, 0x7e6e66, 0x9aa2a0].map(h => new THREE.Color(h));
    const P = [], N = [], CO = [], WL = [], WD = [], WDN = [], col = new THREE.Color(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
    const quad = (a, b, cc, dd, cl, k) => { _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(dd[0] - a[0], dd[1] - a[1], dd[2] - a[2]); _n.crossVectors(_a, _b).normalize();
      for (const v of [a, b, cc, a, cc, dd]) { const f = v[1] < 0.3 ? 0.72 : 1; P.push(v[0], v[1], v[2]); N.push(_n.x, _n.y, _n.z); CO.push(cl.r * k * f, cl.g * k * f, cl.b * k * f); } };
    const box = (x0, z0, x1, z1, h, cl, seed) => { const roof = col.clone().copy(cl).lerp(new THREE.Color(0x5a5660), 0.55), shop = cl.clone().multiplyScalar(0.62), sh = Math.min(3.6, h - 1);
      quad([x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0], roof, 1);
      const F = [[[x0, z0], [x1, z0], [0, -1]], [[x1, z0], [x1, z1], [1, 0]], [[x1, z1], [x0, z1], [0, 1]], [[x0, z1], [x0, z0], [-1, 0]]];
      F.forEach(([a, b, n], fi) => { quad([a[0], 0, a[1]], [a[0], sh, a[1]], [b[0], sh, b[1]], [b[0], 0, b[1]], shop, 1); quad([a[0], sh, a[1]], [a[0], h, a[1]], [b[0], h, b[1]], [b[0], sh, b[1]], cl, 1);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nw = Math.floor(L / 3.2); if (nw < 1 || h < 5) return; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
        for (let w = 0; w < nw; w++) { const s = (w + 0.5) * L / nw, px = a[0] + tx * s + n[0] * 0.06, pz = a[1] + tz * s + n[1] * 0.06;
          for (let y = 5.2; y < h - 1.4; y += 3.3) { const lit = hash(seed * 7 + w * 131 + (y * 10 | 0) * 17 + fi * 997) < 0.34, arr = lit ? WL : WD, hw = 0.55, hh = 0.8;
            const p1 = [px - tx * hw, y - hh, pz - tz * hw], p2 = [px + tx * hw, y - hh, pz + tz * hw], p3 = [px + tx * hw, y + hh, pz + tz * hw], p4 = [px - tx * hw, y + hh, pz - tz * hw]; for (const v of [p1, p3, p2, p1, p4, p3]) { arr.push(v[0], v[1], v[2]); if (!lit) WDN.push(n[0], 0, n[1]); } }
          if (hash(seed * 3 + w * 17 + fi) < 0.5) { const p1 = [px - tx * 1.1, 0.4, pz - tz * 1.1], p2 = [px + tx * 1.1, 0.4, pz + tz * 1.1], p3 = [px + tx * 1.1, 2.6, pz + tz * 1.1], p4 = [px - tx * 1.1, 2.6, pz - tz * 1.1]; for (const v of [p1, p3, p2, p1, p4, p3]) WL.push(v[0], v[1], v[2]); } } });/* the shop windows */
      const r = col.clone().copy(cl).multiplyScalar(0.62), e = 0.4;
      quad([x0, h, z0], [x0, h + e, z0], [x1, h + e, z0], [x1, h, z0], r, 1); quad([x1, h, z0], [x1, h + e, z0], [x1, h + e, z1], [x1, h, z1], r, 1); quad([x1, h, z1], [x1, h + e, z1], [x0, h + e, z1], [x0, h, z1], r, 1); quad([x0, h, z1], [x0, h + e, z1], [x0, h + e, z0], [x0, h, z0], r, 1); };
    const open = new Map();
    for (let j = 0; j <= GH; j++) { const runs = new Map();
      if (j < GH) for (let i = 0; i < GW;) { const l = lab[j * GW + i]; if (l < 0) { i++; continue; } const h = HC[j * GW + i]; let e = i; while (e + 1 < GW && lab[j * GW + e + 1] === l && HC[j * GW + e + 1] === h) e++; runs.set(`${i},${e},${l},${h}`, { i0: i, i1: e, l, h, j0: j }); i = e + 1; }
      for (const [k, r] of open) { if (runs.has(k)) { runs.get(k).j0 = r.j0; continue; } const cl = col.copy(PAL[Math.floor(hash(r.l * 31 + r.h) * PAL.length)]).clone();
        box(X0 + r.i0 * C, Z0 + r.j0 * C, X0 + (r.i1 + 1) * C, Z0 + j * C, r.h, cl, r.l * 13 + r.i0 + r.j0 * 3); }
      open.clear(); for (const [k, r] of runs) open.set(k, r); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3));
    sc.add(new THREE.Mesh(bg, S.mat({ vc: true, rough: 0.9 })));
    const geoOf = (arr, nr) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); if (nr) g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); return g; };
    winM = S.mat({ color: 0xffd890, lit: 0 }); const wl = new THREE.Mesh(geoOf(WL), winM); sc.add(wl);
    const wd = new THREE.Mesh(geoOf(WD, WDN), S.mat({ color: 0x1e2634, rough: 0.25, metal: 0.4 })); wd.userData.noShadow = true; sc.add(wd);
    // ---- round trees in the parks, lamps along the real roads (a post, a glowing head, a pool of light)
    const tb = LP({ jitter: 0.05 }), LEAF = [0x3e7a3a, 0x4f8c40, 0x356a34, 0x5a8a3a]; let nt = 0;
    for (let j = 1; j < GH - 1; j += 3) for (let i = 1; i < GW - 1; i += 3) { if (K2[j * GW + i] !== M.PARK || hash(i * 31 + j * 7919) > 0.5 || nt > 1800) continue; nt++;
      const x = X0 + (i + 0.5) * C + (hash(i + j) - 0.5) * 2, z = Z0 + (j + 0.5) * C + (hash(i * j + 3) - 0.5) * 2, s = 0.8 + hash(i * 3 + j) * 0.6, lc = LEAF[(i + j) % 4];
      tb.cyl(x, 0, z, 0.16 * s, 2.4 * s, 0x5a3e2a, 6, 0.7).sph(x, 3.1 * s, z, 3.0 * s, 2.5 * s, 3.0 * s, lc, 0, hash(i) * 3, 0, 1).sph(x + 0.5 * s, 4.2 * s, z - 0.3 * s, 2.0 * s, 1.8 * s, 2.0 * s, lc, 0, 0, 0, 1); }
    if (!tb.empty) sc.add(tb.mesh(S.mat({ vc: true, rough: 0.95 })));
    const pole = LP({ jitter: 0 }), head = LP({ jitter: 0 }), pool = LP({ jitter: 0 }); pool.uvs = 1 / 10;
    for (const r of ROADS) { if (!r.seg || !(r.w > 3)) continue; let acc = 11, side = 1;
      for (const g of r.seg) { for (let s = acc; s < g.l; s += 24) { side = -side; const off = r.w / 2 + 0.9, x = g.ax + g.tx * s - g.tz * off * side, z = g.az + g.tz * s + g.tx * off * side;
          if (x < X0 + 4 || x > X1 - 4 || z < Z0 + 4 || z > Z1 - 4 || blocked(x, z)) continue; pole.cyl(x, 0, z, 0.09, 4.4, 0x22232a, 6).cyl(x, 4.3, z, 0.22, 0.12, 0x22232a, 8);
          head.sph(x, 4.62, z, 0.36, 0.42, 0.36, 0xffe6b0, 0, 0, 0, 1); pool.quad(x, 0.04, z, 10, 10, 0xffcc80); } acc = (acc - g.l % 24 + 24) % 24; } }
    lampG = new THREE.Group(); sc.add(lampG); if (!pole.empty) { sc.add(pole.mesh(S.mat({ vc: true, rough: 0.5, metal: 0.5 }))); lampG.add(head.mesh(S.mat({ vc: true, lit: 0 })));
      const gl = document.createElement('canvas'); gl.width = gl.height = 64; { const x = gl.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
      const pt = new THREE.CanvasTexture(gl); pt.colorSpace = THREE.SRGBColorSpace; lampG.add(pool.mesh(S.mat({ vc: true, map: pt, add: true, opacity: 0.4, lit: 0 }))); }
    // ---- the sky: stars, and a sun (or moon) that keeps its place in the sky as the camera moves
    { const sp = []; for (let i = 0; i < 500; i++) { const a = hash(i * 3) * PI * 2, e = 0.08 + hash(i * 7) * 1.3; sp.push(Math.cos(a) * Math.cos(e) * 600, Math.sin(e) * 600, Math.sin(a) * Math.cos(e) * 600); }
      starP = new THREE.Points(geoOf(sp), new THREE.PointsMaterial({ color: S.lin(0xe8e6f4), size: K.hd ? 2.2 : 1.4, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); sc.add(starP); }
    sunD = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); sc.add(sunD);
    { const gl = document.createElement('canvas'); gl.width = gl.height = 64; const x = gl.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(gl); t.colorSpace = THREE.SRGBColorSpace; sunG = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sc.add(sunG); }
    // ---- Miko
    dog = mikoMesh(S.mat({ vc: true, rough: 0.75 })); dog.scale.setScalar(1.25); sc.add(dog);
    let sx = 145, sz = 690; if (APT.door) { sx = APT.door[0]; sz = APT.door[1]; } for (let r = 0; r < 30 && blocked(sx, sz); r++) { sx += Math.cos(r) * r * 0.5; sz += Math.sin(r) * r * 0.5; } st.x = sx; st.z = sz;
    { let bst = 0, bl = -1; for (let a = 0; a < 8; a++) { const y = a * PI / 4; let dd = 0; while (dd < 60 && !probe(y, dd + 1)) dd++; if (dd > bl) { bl = dd; bst = y; } } st.yaw = bst; }/* start facing down the street */
    st.cx = st.x; st.cz = st.z - 60; setTime(T === TIMES.DUSK ? 'DUSK' : TN.find(k => TIMES[k] === T)); console.log('mini: built in', Math.round(performance.now() - t0), 'ms'); }
  const probe = (yaw, d) => blocked(st.x + Math.sin(yaw) * d, st.z + Math.cos(yaw) * d);
  function setTime(name) { T = TIMES[name]; if (!S) return; apply(T, name === 'NIGHT'); }
  // the dev build's hour: any time of day, blended between the three (night, dusk at both ends of the day, day)
  const HOURS = [[0, 'NIGHT'], [5, 'NIGHT'], [6.5, 'DUSK'], [8, 'DAY'], [17, 'DAY'], [19.5, 'DUSK'], [21, 'NIGHT'], [24, 'NIGHT']], _c1 = new THREE.Color(), _c2 = new THREE.Color();
  const mixC = (a, b, k) => '#' + _c1.set(a).lerp(_c2.set(b), k).getHexString(), mixN = (a, b, k) => a + (b - a) * k;
  function setHour(h) { h = ((h % 24) + 24) % 24; let i = 0; while (i < HOURS.length - 2 && h >= HOURS[i + 1][0]) i++; const [h0, a] = HOURS[i], [h1, b] = HOURS[i + 1], A = TIMES[a], B = TIMES[b], k = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
    const X = {}; for (const key of Object.keys(A)) { const u = A[key], v = B[key]; X[key] = key === 'name' ? u : typeof u === 'string' ? mixC(u, v, k) : typeof u === 'number' ? (key === 'win' ? _c1.setHex(u).lerp(_c2.setHex(v), k).getHex() : mixN(u, v, k)) : Array.isArray(u) ? u.map((q, j) => mixN(q, v[j], k)) : u; }
    X.lamps = h < 7.2 || h > 18.6 ? 1 : 0; T = k < 0.5 ? A : B; if (S) apply(X, h < 5.5 || h > 20.5); }
  function apply(T, night) { S.setSky(T.top, T.hor, T.fog); S.fog.near = T.fn * dev.fogK; S.fog.far = T.ff * dev.fogK; S.setLight(T.sun); S.sun.color.copy(S.lin(T.sc)); S.sun.intensity = T.si;
    S.hemi.color.copy(S.lin(T.hs)); S.hemi.groundColor.copy(S.lin(T.hg)); S.hemi.intensity = T.hi; S.opts.exposure = T.exp; winM.color.copy(S.lin(T.win)); lampG.visible = !!T.lamps; starP.material.opacity = T.stars; starP.visible = T.stars > 0;
    sunD.material.color.copy(S.lin(T.disc)); sunG.material.color.copy(S.lin(T.disc)).multiplyScalar(night ? 0.35 : 0.8); }

  // ---- walking (or wandering on her own), the camera behind her (or flying round the town, for the title)
  function walk(dt, mine) { let fw = 0, tr = 0; const D = mine && dev.on, sz = D ? dev.size : 1, bl = D && (dev.fly || blocked(st.x, st.z)) ? edge : blocked;/* (flying, or set down inside a building: only the map's edge holds her) */
    if (mine) { fw = (K.H('ArrowUp') || K.H('KeyW') ? 1 : 0) - (K.H('ArrowDown') || K.H('KeyS') ? 0.6 : 0); tr = -K.hx(); }
    else { fw = 0.75; st.auto -= dt; if (probe(st.yaw, 4.5)) { const l = !probe(st.yaw + PI / 2, 5), r = !probe(st.yaw - PI / 2, 5); st.turnTo = st.yaw + (l && (!r || Math.random() < 0.5) ? PI / 2 : r ? -PI / 2 : PI); }
      else if (st.auto < 0) { st.auto = 4 + Math.random() * 6; const l = !probe(st.yaw + PI / 2, 6), r = !probe(st.yaw - PI / 2, 6); if ((l || r) && Math.random() < 0.4) st.turnTo = st.yaw + (l && (!r || Math.random() < 0.5) ? PI / 2 : -PI / 2); }
      if (st.turnTo !== undefined) { const d = Math.atan2(Math.sin(st.turnTo - st.yaw), Math.cos(st.turnTo - st.yaw)); tr = Math.sign(d) * Math.min(1, Math.abs(d) * 2); if (Math.abs(d) < 0.03) st.turnTo = undefined; if (Math.abs(d) > 0.6) fw = 0.15; } }
    const run = mine && (K.H('ShiftLeft') || K.H('ShiftRight')); st.yaw += tr * 2.6 * dt; st.spd += (fw * (run ? 16 : 8.5) * (D ? Math.sqrt(sz) * (dev.fly ? 1.8 : 1) : 1) - st.spd) * Math.min(1, dt * 5);
    const nx = st.x + Math.sin(st.yaw) * st.spd * dt, nz = st.z + Math.cos(st.yaw) * st.spd * dt;
    if (!bl(nx, nz)) { st.x = nx; st.z = nz; } else if (!bl(nx, st.z)) st.x = nx; else if (!bl(st.x, nz)) st.z = nz; else st.spd = 0;
    if (D) { if (dev.fly) { dev.vy = 0; dev.y = clamp(dev.y + ((K.H('Space') ? 1 : 0) - (K.H('KeyZ') ? 1 : 0)) * 9 * dt, 0, 140); }/* (dev: flying, Space up, Z down; or a jump under the gravity of the day) */
      else { if (K.H('Space') && dev.y < 0.01 && dev.vy <= 0) dev.vy = 6.2 * Math.sqrt(sz); dev.vy -= 9.8 * dev.grav * dt; if (!dev.grav) dev.vy *= Math.exp(-dt * 0.8); dev.y += dev.vy * dt; if (dev.y < 0) { dev.y = 0; dev.vy = 0; } } }
    st.ph += Math.abs(st.spd) * dt * 1.4; const sw = Math.min(1, Math.abs(st.spd) / 3) * (D && dev.y > 0.05 ? 0.3 : 1); dog.gait(st.ph * PI * 2, sw);
    dog.position.set(st.x, Math.abs(Math.sin(st.ph * PI * 2)) * 0.06 * sw * sz + (D ? dev.y : 0), st.z); dog.rotation.y = st.yaw;
    const cam = S.cam;
    if (mine) { const hy = D ? dev.y : 0, hi = hy > 26; let cd = 8.5 * sz; while (!hi && cd > 2 * sz && blocked(st.x - Math.sin(st.yaw) * cd, st.z - Math.cos(st.yaw) * cd)) cd -= 0.5 * sz;/* the camera stays out of the buildings, */
      st.cd += (cd - st.cd) * Math.min(1, dt * (cd < st.cd ? 8 : 2));/* pulling in quickly and easing back out */ const k = 1 - Math.exp(-dt * 4);
      st.cx += (st.x - Math.sin(st.yaw) * st.cd - st.cx) * k; st.cz += (st.z - Math.cos(st.yaw) * st.cd - st.cz) * k; st.cy += (hy + (3.6 + st.spd * 0.06 / Math.sqrt(sz)) * sz - st.cy) * k;
      if (!hi) { const dx = st.cx - st.x, dz = st.cz - st.z, L = Math.hypot(dx, dz); for (let u = 0.5; u <= L; u += 0.5) if (blocked(st.x + dx * u / L, st.z + dz * u / L)) { const v = Math.max(0, u - 0.6) / L; st.cx = st.x + dx * v; st.cz = st.z + dz * v; break; } }/* a wall between her and the camera: it comes in at once */
      cam.position.set(st.cx, st.cy, st.cz); st.fov += (58 + Math.max(0, st.spd - 8.5 * (D ? Math.sqrt(sz) : 1)) * 0.8 - st.fov) * Math.min(1, dt * 3); cam.fov = st.fov; cam.updateProjectionMatrix();
      cam.lookAt(st.x + Math.sin(st.yaw) * 5 * sz, hy + 1.4 * sz, st.z + Math.cos(st.yaw) * 5 * sz); }
    else { st.orb += dt * 0.05; const tx = st.x + Math.sin(st.orb) * 95, tz = st.z + Math.cos(st.orb) * 95, k = Math.min(1, dt * 1.2);/* high enough to clear the roofs */
      st.cx += (tx - st.cx) * k; st.cz += (tz - st.cz) * k; st.cy += (72 - st.cy) * k; cam.position.set(st.cx, st.cy, st.cz); cam.fov = 55; cam.updateProjectionMatrix(); cam.lookAt(st.x, 4, st.z); }
    // the sky follows the camera: the stars round it, the sun far off in its own direction, facing it
    starP.position.copy(cam.position); sunD.position.copy(cam.position).addScaledVector(S.light, 520); sunD.lookAt(cam.position); sunG.position.copy(sunD.position); sunG.quaternion.copy(sunD.quaternion);
    if ((st.stT -= dt) < 0) { st.stT = 0.5; try { st.street = streetAt(st.x, st.z) || ''; } catch (e) { st.street = ''; } } }

  function label(s) { st.lab = s; st.labT = 1.4; }
  Object.defineProperties(dev, Object.getOwnPropertyDescriptors({ setHour, blocked, edge, B: [X0, X1, Z0, Z1], get st() { return st; }, get dog() { return dog; }, get S() { return S; },
    teleport(x, z) { for (let r = 0; r < 60 && blocked(x, z); r++) { x += Math.cos(r * 2.4) * r * 0.4; z += Math.sin(r * 2.4) * r * 0.4; } st.x = x; st.z = z; st.spd = 0; dev.y = 0; dev.vy = 0;
      st.cx = x - Math.sin(st.yaw) * 8.5 * dev.size; st.cz = z - Math.cos(st.yaw) * 8.5 * dev.size; st.cy = 3.6 * dev.size; st.stT = 0; } }));/* (descriptors: the getters stay getters) */
  return { noScore: true, score: 0, lives: -1, dev, get _dbg() { return { st, dog, S }; },/* (for tests) */
    init() { if (!S) build(); this.score = 0; st.cy = 20; K.sfx.preload(['shared/shoe']); },
    press(code) { if (code === 'KeyT') { setTime(TN[(TN.indexOf(TN.find(k => TIMES[k] === T)) + 1) % TN.length]); label(T.name); K.SFX.move(); }
      else if (code === 'KeyM') { st.music = !st.music; label(st.music ? 'Music on' : 'Music off'); K.SFX.move(); } },
    step(dt) { if (dev.on) dt *= dev.speed; walk(dt, true); if (dev.on && dev.tick) dev.tick(dt); if (st.music) K.sfx.music.play(SONG); else K.sfx.music.stop(); st.labT -= dt;
      const stepNow = (st.ph * 2 | 0); if (stepNow !== st.lastStep) { st.lastStep = stepNow; if (Math.abs(st.spd) > 1) K.sfx.play('shared/shoe', { vol: .1, rate: K.R(.95, 1.08), fb: () => K.sfx.step(0.018, true) }); } },/* (steps on concrete: BigSoundBank, CC0; the music is the sequencer's, on real instruments once they're decoded) */
    draw() { S.draw(K);
      if (st.street) { c.font = 'italic 400 9px Fraunces, Georgia, serif'; const w = c.measureText(st.street).width + 18; c.beginPath(); c.roundRect(12, LH - 30, w, 17, 8.5); c.fillStyle = 'rgba(10,12,28,.62)'; c.fill(); c.strokeStyle = 'rgba(243,234,216,.16)'; c.lineWidth = .5; c.stroke(); K.serif(st.street, 21, LH - 18.5, 9, K.CREAM); }
      if (st.labT > 0) { c.globalAlpha = clamp(st.labT * 2, 0, 1); K.serif(st.lab, LW / 2, 34, 14, K.CREAM, 1); c.globalAlpha = 1; } },
    attract(dt) { if (!S) build(); walk(dt, false); S.draw(K); },
    exit() { K.sfx.music.stop(); if (S) { S.free(); S = null; dog = winM = lampG = starP = sunD = sunG = null; } } };
}
