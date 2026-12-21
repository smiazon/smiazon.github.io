// ============================================================================
//  Snow Plow (Fanal, PS1 look): a winter night in the old town, the streets under snow. The plow slides on the ice until something
//  stops it (a parked car, the kerb), clearing every tile it crosses. Clear them all within the moves; out of moves costs a life and
//  the street starts over. Each street is made by driving it first (a random run of slides), so every one can be cleared.
//  The set: snow lying in soft pillows, parked cars buried under it, banks along the kerbs, plexes with outside stairs, balconies
//  and snow on every ledge, lamp posts; the city's orange plough with its cab, angled blade, dump body, beacon and headlights.
// ============================================================================
import { stage, LP, psGlowTex, THREE } from './ps1.js';

// ---------------------------------------------------------------- textures drawn once in build()
const cv = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
const texOf = (o, rep = true) => { const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// cobbles under the slush: a 2 m tile of six rows of soft stones, wet and dark
function cobbleTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(41); g.fillStyle = '#3a3a42'; g.fillRect(0, 0, n, n);
  const rows = 6, rh = n / rows; for (let j = 0; j < rows; j++) { let x = (j & 1) * rh * .5 - rh; while (x < n + rh) { const w = rh * (.85 + r() * .4), cx = x + w / 2, cy = j * rh + rh / 2, v = 90 + r() * 40 | 0;
      for (const ox of [-n, 0, n]) { const gr = g.createRadialGradient(cx + ox - w * .15, cy - rh * .18, 1, cx + ox, cy, w * .62); gr.addColorStop(0, `rgb(${v + 40},${v + 42},${v + 50})`); gr.addColorStop(.7, `rgb(${v},${v},${v + 8})`); gr.addColorStop(1, `rgb(${v - 30},${v - 30},${v - 24})`);
        g.fillStyle = gr; g.beginPath(); g.ellipse(cx + ox, cy, w * .44, rh * .4, 0, 0, 6.2832); g.fill(); } x += w; } }
  for (let k = 0; k < 30; k++) { const x = r() * n, y = r() * n, R = 10 + r() * 30, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(230,236,250,.35)'); gr.addColorStop(1, 'rgba(230,236,250,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }/* (slush in the joints) */
  return texOf(o); }
function snowTex() { const n = 128, o = cv(n, n), g = o.getContext('2d'), r = rng(7); g.fillStyle = '#eef2fa'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 40; k++) { const x = r() * n, y = r() * n, R = 6 + r() * 20, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, r() < .5 ? 'rgba(200,214,240,.45)' : 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  return texOf(o); }
// a plex front: a 6 m tile of 3 bays by 2 storeys (2 m bays, 3 m storeys), brick with stone lintels; a second canvas lights some panes
function plexTex(seed) { const n = 384, a = cv(n, n), e = cv(n, n), g = a.getContext('2d'), h = e.getContext('2d'), r = rng(seed), bw = n / 3, sh = n / 2;
  g.fillStyle = '#5a3028'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 5) for (let x = (y / 5 & 1) * 6; x < n; x += 12) { const v = r() * 40 | 0; g.fillStyle = `rgb(${158 + v},${84 + v / 2},${64 + v / 3})`; g.fillRect(x + .5, y + .5, 11, 4); }
  h.fillStyle = '#000'; h.fillRect(0, 0, n, n);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const w = bw * .5, hh = sh * .55, x = i * bw + (bw - w) / 2, y = j * sh + sh * .18;
    g.fillStyle = '#d8d0c0'; g.fillRect(x - 6, y - 10, w + 12, 9); g.fillRect(x - 5, y + hh + 2, w + 10, 6); g.fillStyle = '#efe8dc'; g.fillRect(x - 3, y - 3, w + 6, hh + 5);
    const gl = g.createLinearGradient(0, y, 0, y + hh); gl.addColorStop(0, '#2c3446'); gl.addColorStop(1, '#141822'); g.fillStyle = gl; g.fillRect(x, y, w, hh);
    if (r() < .5) { const lg = h.createLinearGradient(0, y, 0, y + hh); lg.addColorStop(0, '#ffd890'); lg.addColorStop(1, '#e8903a'); h.fillStyle = lg; h.fillRect(x, y, w, hh); }
    for (const c of [g, h]) { c.fillStyle = c === g ? '#e2dccf' : '#000'; c.fillRect(x + w / 2 - 2, y, 4, hh); c.fillRect(x, y + hh * .4, w, 4); } }
  return { map: texOf(a), emi: texOf(e) }; }
// planar UVs from the world (so neighbouring houses show different windows): faces along x take u from x, the rest from z
function worldUV(geo, L) { const p = geo.attributes.position, nn = geo.attributes.normal, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(nn.getZ(i)) > .5; u.setXY(i, (ax ? p.getX(i) * Math.sign(nn.getZ(i)) : -p.getZ(i) * Math.sign(nn.getX(i))) / L, p.getY(i) / L); } return geo; }

export function plow(K) { const { c, LW, LH, clamp, lerp, R, RI, SFX, float, rect } = K;
  const MW = 12, MH = 9, T = 2, G = new Uint8Array(MW * MH), G0 = new Uint8Array(MW * MH), SP = Array.from({ length: 40 }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })), FL = Array.from({ length: 60 }, (_, i) => [K.hash(i * 3) * LW, K.hash(i * 7) * LH, .4 + K.hash(i) * .8]);
  let S = null, snow, spray, truck, beacon, walls = null, wallM, cars = null, roadM, glowM, edge = null; let W = 7, H = 6;
  const st = { i: 0, j: 0, si: 0, sj: 0, x: 0, z: 0, tx: 0, tz: 0, dx: 0, dz: 0, moving: false, moves: 0, par: 0, left: 0, lv: 0, lives: 3, ban: 0, a: 0, done: 0 };
  const dm = new THREE.Object3D(); const wx = i => (i - W / 2 + .5) * T, wz = j => (j - H / 2 + .5) * T;
  function build() { S = stage({ fog: 0x1a2440, fogN: 26, fogF: 60, fov: 50, amb: .55, light: [.3, .9, .4], sky: 0x1a2440 });
    const sn = LP({ jitter: .02 }); sn.uvs = 1 / 2; sn.box(0, 0, 0, T * .98, .16, T * .98, 0xdfe6f4).sph(0, .14, 0, T * 1.04, .38, T * 1.04, 0xffffff).sph(-.3, .26, .2, .9, .22, .8, 0xffffff).sph(.35, .24, -.3, .8, .2, .9, 0xf4f8ff);/* a pillow of snow */
    snow = new THREE.InstancedMesh(sn.geo(), S.mat({ vc: true, map: snowTex(), rough: .9 }), MW * MH); snow.frustumCulled = false; S.scene.add(snow);
    spray = new THREE.InstancedMesh(LP().sph(0, 0, 0, .18, .16, .18, 0xffffff, 0, 0, 0, 1).geo(), S.mat({ vc: true, lit: 0 }), SP.length); spray.frustumCulled = false; S.scene.add(spray);
    // the plough: chassis, an orange cab with glass, a dump body with the salt spreader, the angled blade, six wheels; beacon and headlights apart
    const OR = 0xf08a1a, DK = 0x1a1a1e, GL = 0x1c2a40, b = LP({ jitter: .015 }); truck = new THREE.Group();
    b.box(0, -.08, -.1, .9, .2, 1.9, DK).box(0, .1, .45, 1.1, .45, .5, OR).box(0, .1, .1, 1.18, .95, .55, OR).box(0, 1.03, .1, 1.1, .06, .5, 0xd87410)/* chassis, hood, cab, roof */
     .box(0, .48, .36, 1.12, .42, .3, GL).box(0, .5, .1, 1.2, .38, .44, GL).box(0, .1, .71, .9, .3, .04, 0x2a2a2e)/* windscreen, side glass, grille */
     .box(0, .12, -.75, 1.2, .7, 1.05, 0xe8a020).box(0, .82, -.75, 1.24, .06, 1.09, 0xc07818).box(0, .1, -1.3, .8, .3, .1, 0x3a3a40)/* dump body, its rim, the spreader */
     .cyl(.5, .7, -.12, .05, .6, 0x3a3a40, 8).boxc(.66, .7, .32, .04, .2, .12, DK).boxc(-.66, .7, .32, .04, .2, .12, DK);/* exhaust stack, mirrors */
    for (let k = 0; k < 4; k++) b.boxc(0, -.12 + k * .14, .96 - Math.sin(k * .45) * .1, 1.95, .15, .07, k ? OR : 0x9a9ca4, 0, .5 - k * .32, 0);/* the blade: a curved mouldboard, a steel edge */
    b.boxc(0, -.1, .82, .5, .08, .3, DK, 0, .2).boxc(0, .02, .84, .1, .1, .32, DK);
    for (const [x, z, r] of [[-.52, .45, .26], [.52, .45, .26], [-.5, -.55, .26], [.5, -.55, .26], [-.5, -.98, .26], [.5, -.98, .26]]) b.cyl(x, -.25 + r - .1, z, r, .2, 0x141416, 12, 1, 0, Math.PI / 2).cyl(x * 1.12, -.25 + r - .1, z, .12, .2, 0x8a8c92, 8, 1, 0, Math.PI / 2);
    truck.add(new THREE.Mesh(b.geo(), S.mat({ vc: true, rough: .45 })));
    const hl = LP({ jitter: 0 }); for (const s of [-1, 1]) hl.boxc(s * .42, .18, .72, .16, .1, .04, 0xfff4d8).boxc(s * .55, -.08, -1.36, .1, .08, .03, 0xff3020); glowM = S.mat({ vc: true, lit: 0 }); truck.add(new THREE.Mesh(hl.geo(), glowM));
    beacon = new THREE.Mesh(LP({ jitter: 0 }).cyl(0, 1.06, .1, .1, .14, 0xffffff, 10).geo(), S.mat({ color: 0xff8a2a, lit: 0 })); truck.add(beacon);
    const beam = new THREE.Mesh(LP({ jitter: 0 }).quad(0, .12, 2.4, 2.4, 3.6, 0xfff0c8).geo(), S.mat({ vc: true, map: psGlowTex(), transparent: true, add: true, opacity: .45, lit: 0 })); beam.userData.noShadow = true; truck.add(beam);
    S.scene.add(truck); const F = plexTex(5); wallM = S.mat({ vc: true, map: F.map }); if (wallM.isMeshStandardMaterial) { wallM.emissive.set(0xffffff); wallM.emissiveMap = F.emi; wallM.emissiveIntensity = 1.2; } else F.emi.dispose();
    cars = S.mat({ vc: true, rough: .5 }); roadM = S.mat({ vc: true, map: cobbleTex(), rough: .35 }); }
  function layout() { const n = W * H, slide = (i, j, d, mark) => { const di = [1, -1, 0, 0][d], dj = [0, 0, 1, -1][d]; let k = 0; while (true) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H || G0[nj * W + ni] === 2) break; i = ni; j = nj; k++; if (mark) G0[j * W + i] = G0[j * W + i] === 2 ? 2 : 1; } return [i, j, k]; };
    for (let tries = 0; tries < 200; tries++) { G0.fill(0); for (let k = 0; k < n; k++) if (Math.random() < .13 + Math.min(.08, st.lv * .01)) G0[k] = 2; let i, j; do { i = RI(W); j = RI(H); } while (G0[j * W + i] === 2);
      st.si = i; st.sj = j; const want = 5 + Math.min(10, st.lv * 2); let used = 0, last = -1;
      for (let s = 0; s < want * 3 && used < want; s++) { const d = RI(4); if ((d ^ 1) === last) continue; const [ni, nj, k] = slide(i, j, d, false); if (!k) continue; slide(i, j, d, true); i = ni; j = nj; used++; last = d; }
      G0[st.sj * W + st.si] = 0; let cnt = 0; for (let k = 0; k < n; k++) if (G0[k] === 1) cnt++; if (cnt >= 6 + st.lv * 2 && used >= Math.min(want, 4)) { st.par = used; return; } }
    st.par = 6; }
  function place() { for (let k = 0; k < W * H; k++) G[k] = G0[k]; st.i = st.si; st.j = st.sj; st.x = st.tx = wx(st.i); st.z = st.tz = wz(st.j); st.moving = false; st.moves = 0; st.left = 0;
    for (let k = 0; k < MW * MH; k++) { const on = k < W * H && G[k] === 1; if (on) st.left++; dm.position.set(on ? wx(k % W) : 0, on ? 0 : -50, on ? wz(k / W | 0) : 0); dm.rotation.set(0, on ? (k * 7 & 3) * Math.PI / 2 : 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); snow.setMatrixAt(k, dm.matrix); }
    snow.instanceMatrix.needsUpdate = true; }
  // a parked car under the snow, long along its own z, turned by r (0 or a quarter)
  function car(b, x, z, col, r) { const cs = Math.cos(r), sn = Math.sin(r), P = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs], q = r ? 1 : 0;
    const bx = (lx, y, lz, sx, sy, sz, cc) => { const [px, pz] = P(lx, lz); b.box(px, y, pz, sx, sy, sz, cc, r); }, sp = (lx, y, lz, sx, sy, sz, cc) => { const [px, pz] = P(lx, lz); b.sph(px, y, pz, sx, sy, sz, cc, 0, r); };
    bx(0, .12, 0, 1.1, .42, 1.8, col); bx(0, .5, -.12, 1.0, .1, 1.05, col); bx(0, .6, -.12, .96, .3, .95, 0x1c2434); bx(0, .9, -.12, .98, .06, .92, col);/* body, waist, glass, roof */
    bx(0, .14, .91, 1.12, .14, .06, 0x8a8c92); bx(0, .14, -.91, 1.12, .14, .06, 0x8a8c92);/* bumpers */
    for (const s of [-1, 1]) { const [hx, hz] = P(s * .36, .92), [tx, tz] = P(s * .38, -.92); b.boxc(hx, .3, hz, .2, .08, .03, 0xe8e0c8, r).boxc(tx, .3, tz, .2, .08, .03, 0x8a1a1a, r);
      for (const e of [-.6, .6]) { const [wxx, wzz] = P(s * .5, e); b.cyl(wxx, .2 - .1, wzz, .2, .2, 0x141416, 10, 1, q ? Math.PI / 2 : 0, q ? 0 : Math.PI / 2); } }
    sp(0, .98, -.12, 1.08, .34, 1.0, 0xf4f8ff); sp(0, .6, .62, 1.06, .22, .56, 0xeef2fa); sp(0, .6, -.82, 1.04, .2, .3, 0xeef2fa); sp(.1, .2, 1.0, .9, .3, .3, 0xe8eef8); }/* the snow on its roof, hood and trunk; a drift at the nose */
  function street() { st.lv++; W = Math.min(MW, 6 + (st.lv + 1 >> 1)); H = Math.min(MH, 5 + (st.lv >> 1)); layout(); st.ban = 2.6;
    if (walls) { S.scene.remove(walls, edge); walls.geometry.dispose(); for (const m of edge.children) m.geometry.dispose(); }
    const b = LP({ jitter: .02 }), CC = [0x8a2a2a, 0x2a4a8a, 0x3a3a44, 0xd8d0c0, 0x2a6a4a]; for (let k = 0; k < W * H; k++) if (G0[k] === 2) car(b, wx(k % W), wz(k / W | 0), CC[RI(CC.length)], Math.random() < .5 ? 0 : Math.PI / 2);
    // the kerbs and pavements round the street, banks of ploughed snow on them, lamp posts on the north side
    const SN = 0xf2f6ff; for (let i = -1; i <= W; i++) for (const j of [-1, H]) { b.box(wx(i), 0, wz(j), T, .3, T, 0x8a8478); b.sph(wx(i) + R(-.3, .3), .3, wz(j) + (j < 0 ? -.3 : .3), T * 1.1, R(.5, .9), T * .8, SN); }
    for (let j = 0; j < H; j++) for (const i of [-1, W]) { b.box(wx(i), 0, wz(j), T, .3, T, 0x8a8478); b.sph(wx(i) + (i < 0 ? -.3 : .3), .3, wz(j) + R(-.3, .3), T * .8, R(.5, .9), T * 1.1, SN); }
    for (let i = -1; i <= W; i += 3) { const x = wx(i) + .6, z = wz(-1); b.cyl(x, .3, z, .12, .3, 0x1a1820, 8, .7).cyl(x, .6, z, .05, 2.6, 0x1a1820, 8).box(x, 3.15, z + .2, .04, .04, .5, 0x1a1820).cone(x, 3.48, z + .45, .2, .2, 0x1a1820, 6).sph(x, 3.66, z + .45, .3, .1, .3, SN); }
    walls = b.mesh(cars); S.scene.add(walls);
    // plexes: brick fronts of three storeys, cornices and parapets heavy with snow, balconies, the outside stairs, a door each
    const e = LP({ jitter: .02 }), tr = LP({ jitter: .03 }), gl = LP({ jitter: 0 }), BC = [0xe8dcd4, 0xd8c8b8, 0xf0e4da, 0xc8beb8], RAIL = 0x1a1a22;
    const plex = (cx, cz, w, d, h, nx, nz, k) => { const col = BC[k & 3], fx = cx + nx * d / 2, fz = cz + nz * d / 2, ry = nz ? (nz > 0 ? 0 : Math.PI) : (nx > 0 ? Math.PI / 2 : -Math.PI / 2), along = !nz, ww = w;
      const bx = (u, y, o, su, sy, so, cc) => tr.box(fx + (along ? nx * o : u), y, fz + (along ? u : nz * o), along ? so : su, sy, along ? su : so, cc);/* u along the front, o out of it */
      e.quad(fx + nx * .02, h / 2, fz + nz * .02, ww, h, col, 0, ry); tr.box(cx, 0, cz, along ? d : w, h, along ? w : d, 0x2a2228);
      bx(0, h - .35, .1, ww + .1, .35, .3, 0x6a5a4e); bx(0, h, .1, ww + .2, .16, .4, 0xf4f8ff); bx(0, h + .02, -d / 2 + .1, ww, .5, d, 0xf0f4fc);/* cornice, snow on it, snow on the roof */
      const su = (k & 1 ? 1 : -1) * ww * .25;
      for (const fl of [1, 2]) { const y = fl * 3; bx(0, y - .1, .55, ww, .1, 1.1, 0x6a6a72); bx(0, y, .55, ww, .08, 1.1, 0xf4f8ff); bx(0, y + .9, 1.08, ww, .05, .05, RAIL); for (let s = -4; s <= 4; s++) bx(s * ww / 9, y, 1.08, .03, .9, .03, RAIL); }/* balconies */
      // the stair: a run of treads climbing beside the front, to the first balcony
      for (let s = 0; s < 10; s++) { const t = s / 9, u = -su * 1.6 + su * 1.8 * t, y = .2 + t * 2.75; bx(u, y, 1.3, .3, .06, .9, 0x2a2a30); bx(u, y + .06, 1.3, .3, .04, .9, 0xf4f8ff); }
      bx(su, 0, .06, .9, 2.2, .1, [0x3a1a16, 0x1e2e26, 0x1c2438][k % 3]); const [gx, gz] = [fx + (along ? nx * .14 : su), fz + (along ? su : nz * .14)]; gl.quad(gx, 2.35, gz, .8, .25, 0xffc070, 0, ry); };
    for (let i = -2, k = 0; i <= W + 1; i += 2, k++) plex(wx(i) + T / 2, wz(-2) - 1, T * 2, 3, 9, 0, 1, k);
    for (let j = -1, k = 1; j <= H; j += 2, k++) { plex(wx(-2) - 1, wz(j) + T / 2, T * 2, 3, 9, 1, 0, k + 1); plex(wx(W + 1) + 1, wz(j) + T / 2, T * 2, 3, 9, -1, 0, k + 2); }
    const rd = LP({ jitter: .04 }); rd.uvs = 1 / 2; for (let i = -1; i <= W; i++) for (let j = -1; j <= H; j++) rd.quad(wx(i), .01, wz(j), T, T, 0x8a8a98); edge = new THREE.Group();
    edge.add(new THREE.Mesh(worldUV(e.geo(), 6), wallM), tr.mesh(cars), gl.mesh(glowM), rd.mesh(roadM)); S.scene.add(edge); place(); }
  function go(d) { if (st.moving || st.done > 0) return; const di = [1, -1, 0, 0][d], dj = [0, 0, 1, -1][d]; let i = st.i, j = st.j; while (true) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H || G[nj * W + ni] === 2) break; i = ni; j = nj; }
    if (i === st.i && j === st.j) { SFX.land(); return; } st.dx = di; st.dz = dj; st.i = i; st.j = j; st.tx = wx(i); st.tz = wz(j); st.moving = true; st.moves++; st.a = Math.atan2(di, dj); SFX.move(); }
  return { overTitle: '',
    init() { if (!S) build(); K.sfx.preload(['shared/snow']); st.lv = 0; st.lives = 3; this.lives = 3; this.score = 0; st.done = 0; street(); },
    press(k) { const d = k === 'ArrowRight' || k === 'KeyD' ? 0 : k === 'ArrowLeft' || k === 'KeyA' ? 1 : k === 'ArrowDown' || k === 'KeyS' ? 2 : k === 'ArrowUp' || k === 'KeyW' ? 3 : k === 'Space' ? 9 : -1;
      if (d === 9) { if (!st.moving && st.done <= 0) { place(); SFX.back(); } } else if (d >= 0) go(d); },
    step(dt) { st.ban -= dt; for (const p of SP) if (p.l > 0) { p.l -= dt; p.x += p.vx * dt; p.vy -= 9 * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      if (st.done > 0) { if ((st.done -= dt) <= 0) street(); return; }
      if (st.moving) { const sp = 16 * dt, ex = st.tx - st.x, ez = st.tz - st.z, d = Math.hypot(ex, ez); if (d <= sp) { st.x = st.tx; st.z = st.tz; st.moving = false; K.shake = .08; SFX.land(); } else { st.x += ex / d * sp; st.z += ez / d * sp; }
        const ci = Math.round(st.x / T + W / 2 - .5), cj = Math.round(st.z / T + H / 2 - .5), k = cj * W + ci;
        if (ci >= 0 && cj >= 0 && ci < W && cj < H && G[k] === 1) { G[k] = 0; st.left--; this.score += 5; dm.position.set(0, -50, 0); dm.updateMatrix(); snow.setMatrixAt(k, dm.matrix); snow.instanceMatrix.needsUpdate = true; K.sfx.play('shared/snow', { vol: .14, rate: R(.9, 1.12), gap: .05, fb: () => K.tone(300 + RI(200), .05, 'triangle', .02) });/* (the blade through a drift: real snow, CC0) */
          for (let n = 0; n < 5; n++) for (const p of SP) if (p.l <= 0) { p.l = R(.4, .8); p.x = wx(ci) + st.dx * .9; p.y = .4; p.z = wz(cj) + st.dz * .9; p.vx = -st.dz * R(-4, 4) + st.dx * R(1, 3); p.vy = R(2, 4); p.vz = st.dx * R(-4, 4) + st.dz * R(1, 3); break; } }
        if (!st.moving) { if (st.left <= 0) { const p = 100 + Math.max(0, st.par + 3 - st.moves) * 25 + st.lv * 20; this.score += p; float(LW / 2, 70, 'CLEAR +' + p); SFX.level(); st.done = 1.6; }
          else if (st.moves >= st.par + 3) { st.lives--; this.lives = st.lives; K.shake = .3; SFX.hit(); float(LW / 2, 70, 'OUT OF MOVES', '#e8455a'); if (st.lives <= 0) { this.overTitle = 'Snowed in'; return K.end(); } place(); } } } },
    draw() { truck.position.set(st.x, .25, st.z); const da = st.a - truck.rotation.y; truck.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, (K.dt || .016) * 14);
      const fl = (K.t * 2.2) % 1; beacon.material.uniforms.uColor.value.setRGB(1, fl < .5 ? .55 : .25, fl < .5 ? .15 : .05); beacon.rotation.y = K.t * 8;/* the beacon flashes */
      for (let n = 0; n < SP.length; n++) { const p = SP[n]; dm.position.set(p.x, p.l > 0 ? p.y : -50, p.z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(p.l > 0 ? .6 + p.l : 1); dm.updateMatrix(); spray.setMatrixAt(n, dm.matrix); } spray.instanceMatrix.needsUpdate = true;
      const span = Math.max(W, H * 1.6) * T; S.cam.position.set(Math.sin(K.t * .2) * .6, span * .95, span * .62 + 2); S.cam.lookAt(0, 0, .6); S.draw(K);
      c.fillStyle = 'rgba(255,255,255,.75)'; for (const f of FL) { const y = (f[1] + K.t * 18 * f[2]) % LH, x = (f[0] + Math.sin(K.t + f[1]) * 6) % LW; c.fillRect(x, y, f[2] * 1.4, f[2] * 1.4); }
      K.hud(this.score, 'MOVES ' + st.moves + ' / ' + (st.par + 3), st.lives, K.hs.plow); K.caps(st.left + ' TO CLEAR', LW - 8, LH - 8, 5.5, 'rgba(243,234,216,.7)', 2, 2); K.caps('STREET ' + st.lv, 8, LH - 8, 5.5, 'rgba(243,234,216,.7)', 0, 2);
      K.banner('Street ' + st.lv, st.ban, st.lv > 1 ? 'MORE CARS' : ''); },
    exit() { if (S) { S.free(); S = null; walls = edge = null; } } }; }
