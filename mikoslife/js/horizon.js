// ============================================================================
//  The city past the city: what you see from up high (the end credits, flying).
//  · street lights: warm dots along every far street, a fixed 1–3 px whatever the distance, so the far city reads like
//    Montréal from an airliner window at night instead of fading to black (strongest through the Nuit claire glasses)
//  · beyond the far city's data: the land and the river carried on to the horizon, towns as grids of lights, highways
//    as lines of orange, and a low warm glow of light pollution where the ground meets the sky
//  · the camera's far plane opens out only while it is high, so street level keeps its depth precision
// ============================================================================
import { THREE, scene, camera, renderer, S, uTime, VIBE } from './core.js';

const STR = { value: 1 }, SZ = { value: 1 }, PX = { value: 1 };
import { RIVER_GRID } from './rivermask.js';
/* the real river, out past the far city's data (rivermask.js: OSM shorelines on a 100 m grid) */
export const RIVER = { test: (() => { const G = RIVER_GRID, b = Uint8Array.from(atob(G.bits), c => c.charCodeAt(0));
  return (x, z) => { const i = Math.floor((x - G.x0) / G.cell), j = Math.floor((z - G.z0) / G.cell); if (i < 0 || j < 0 || i >= G.n || j >= G.n) return false; const k = j * G.n + i; return !!(b[k >> 3] & (1 << (k & 7))); }; })() };
/* the St. Lawrence and the Rivière des Prairies as they really run (OpenStreetMap water polygons, traced and simplified: data/city3d/river.json,
   game metres): the river is the band between its two shores, the islands are cut back out, all rasterised once into a 40 m grid */
async function riverMask() {
  let R; try { R = await (await fetch('data/city3d/river.json')).json(); } catch (e) { return; }
  const C = 40, X0 = -20000, Z0 = -25000, W = 1000, H = 1050, g = new Uint8Array(W * H);
  const fill = (poly, v) => { const n = poly.length; for (let j = 0; j < H; j++) { const z = Z0 + (j + 0.5) * C, xs = [];
      for (let i = 0, k = n - 1; i < n; k = i++) { const [xa, za] = poly[k], [xb, zb] = poly[i]; if ((za > z) !== (zb > z)) xs.push(xa + (z - za) / (zb - za) * (xb - xa)); }
      xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) { const i0 = Math.max(0, Math.ceil((xs[q] - X0) / C - 0.5)), i1 = Math.min(W - 1, Math.floor((xs[q + 1] - X0) / C - 0.5)); for (let i = i0; i <= i1; i++) g[j * W + i] = v; } } };
  const band = (a, b) => a.concat(b.slice().reverse());/* one shore out, the other back: the water between them */
  fill(band(R.lsl_north_shore, R.south_shore), 1); fill(band(R.riviere_des_prairies.south_bank, R.riviere_des_prairies.north_bank), 1);
  for (const k in R.islands) fill(R.islands[k], 0); for (const o of R.other_islands || []) if (o.ring) fill(o.ring, 0);
  RIVER.test = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i >= 0 && j >= 0 && i < W && j < H && g[j * W + i] === 1; };
}
const rnd = (a, b) => a + (b - a) * Math.random();
const fract = x => x - Math.floor(x);
const h2 = (x, z) => fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453);
/* smooth value noise: towns and dark countryside at a few km */
function vnoise(x, z) { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv; }

// lamp colours: mostly high-pressure sodium, some warm LED, a few cold whites
function lampCol(out, k) { const r = h2(k * 0.37, k * 1.13);
  if (r < 0.68) out.push(1.0, 0.56 + r * 0.1, 0.18); else if (r < 0.9) out.push(1.0, 0.82, 0.55); else out.push(0.78, 0.86, 1.0); }

function lightsMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uStr: STR, uSz: SZ, uPx: PX },
    vertexShader: `attribute vec3 aCol;attribute float aSeed;uniform float uTime,uStr,uSz,uPx;varying vec3 vCol;varying float vA;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);float d=-mv.z;gl_Position=projectionMatrix*mv;
        /* a fixed few pixels at any distance (a lamp never shrinks below one), a touch smaller toward the horizon */
        gl_PointSize=uPx*uSz*mix(1.9,1.15,smoothstep(600.0,14000.0,d))*(0.75+0.5*aSeed);
        /* near: the real lamps take over; far: the haze eats them; and they shimmer a little through the air */
        float tw=0.72+0.28*sin(uTime*(1.3+2.7*aSeed)+aSeed*61.0);
        vA=smoothstep(260.0,700.0,d)*mix(0.45,1.0,smoothstep(900.0,5000.0,d))*(1.0-smoothstep(13000.0,18500.0,d))*exp(-d*d*1.6e-9)*tw*uStr;vCol=aCol;}`,
    fragmentShader: `varying vec3 vCol;varying float vA;void main(){float r=length(gl_PointCoord-0.5);float a=smoothstep(0.5,0.08,r);if(a*vA<0.004)discard;gl_FragColor=vec4(vCol*a*vA,1.0);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
}
function addPoints(pos, col, seed) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  const p = new THREE.Points(g, lightsMaterial()); p.frustumCulled = false; p.renderOrder = 2; scene.add(p); return p;
}

/* built at the end of the far city (world.js buildFarCity): F = { J, Cl, hAt, roads, inside, waterY } */
export async function buildHorizon(F) {
  await riverMask();
  const t0 = performance.now(); const { J, Cl, hAt, roads, inside, waterY } = F; const C = J.cell;
  const dx0 = J.x0, dz0 = J.z0, dx1 = J.x0 + (J.w - 1) * C, dz1 = J.z0 + (J.h - 1) * C;
  const inData = (x, z) => x > dx0 && x < dx1 && z > dz0 && z < dz1;
  /* what the ground is out past the data: the nearest edge cell's (rivers run on outward from where they leave it) */
  const clsAt = (x, z) => { const i = Math.max(0, Math.min(J.w - 1, Math.round((x - dx0) / C))), j = Math.max(0, Math.min(J.h - 1, Math.round((z - dz0) / C))); return Cl[j * J.w + i]; };
  const edgeH = (x, z) => hAt(Math.max(dx0, Math.min(dx1, x)), Math.max(dz0, Math.min(dz1, z)));
  /* water out past the data: the traced river (RIVER, lat/lon outlines of the St. Lawrence and the Rivière des Prairies) when there is one, else whatever the nearest edge cell is */
  const isWater = (x, z) => RIVER.test ? RIVER.test(x, z) : clsAt(x, z) === 2;
  const pos = [], col = [], seed = []; let k = 0;
  const lamp = (x, y, z) => { pos.push(x, y, z); lampCol(col, k); seed.push(h2(x * 0.01, z * 0.01)); k++; };

  // 1 · the far city's own streets: a lamp every 30–40 m (both sides on the big roads), outside the detailed map
  for (const r of roads) { const kind = r[0], w = r[1], br = r[3]; const pts = []; for (let i = 4; i + 1 < r.length; i += 2) pts.push([r[i], r[i + 1]]); if (pts.length < 2) continue;
    const sp = kind <= 1 ? 26 : kind <= 3 ? 32 : 40, both = kind <= 3; let acc = rnd(0, sp);
    const hb0 = br ? hAt(...pts[0]) : 0, hb1 = br ? hAt(...pts[pts.length - 1]) : 0; let tot = 0; for (let i = 0; i + 1 < pts.length; i++) tot += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); let run = 0;
    for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let s = sp - acc; s < L; s += sp) { const x = ax + tx * s, z = az + tz * s; if (inside(x, z)) continue; const y = (br ? hb0 + (hb1 - hb0) * ((run + s) / tot) + 7 : Math.max(hAt(x, z), waterY + 0.5)) + 6;
        for (const sd of both ? [-1, 1] : [1]) lamp(x - tz * sd * (w / 2 + 1.5), y, z + tx * sd * (w / 2 + 1.5)); }
      acc = (acc + L) % sp; run += L; } }
  // 1b · the detailed map's own streets, past the old town: from up high their real lamps are too small to see, and the streets
  //      between the Old Port and the far city read grey. Old Montréal and the Old Port (the playable heart) keep only their real lamps
  if (F.nearRoads) { const SKIPK = /^(sidewalk|crossing|footway|steps|path|cycleway|pedestrian|track|corridor)$/;
    for (const r of F.nearRoads) { if (!r.seg || SKIPK.test(r.k || '')) continue; let acc = rnd(0, 30), side = 1;
      for (const g of r.seg) { const L = Math.hypot(g.bx - g.ax, g.bz - g.az); if (L < 0.5) continue; const tx = (g.bx - g.ax) / L, tz = (g.bz - g.az) / L;
        for (let t = 30 - acc; t < L; t += 30) { const x = g.ax + tx * t, z = g.az + tz * t, zn = F.zoneAt(x, z); if (zn === 'old' || zn === 'port') continue; side = -side;
          const ox = x - tz * side * 6, oz = z + tx * side * 6; lamp(ox, F.heightAt(ox, oz) + 6, oz); }
        acc = (acc + L) % 30; } } }
  const nCity = k;

  // 2 · the ring past the data, out to ~15 km: ground, towns, highways
  const cx = (dx0 + dx1) / 2, cz = (dz0 + dz1) / 2, RX = 16000;
  /* the ground as four strips that start exactly on the far city's edge (a few metres under it, tucked beneath) and run out to the
     horizon in widening rows: nothing of it is ever drawn over the far city's own terrain, so no slab can stick up through it */
  const OUT = [-12, 0, 60, 150, 300, 520, 820, 1250, 1800, 2500, 3400, 4600, 6200, 8200, 10600, 13400, RX];
  const gp = [], gc = [], gi = [];
  const ground = (x, z, ex, ez, dd) => { const water = isWater(x, z); const fade = Math.min(1, Math.max(0, dd) / 3000);
    const y = water ? waterY - 2 : Math.max(waterY + 1, (edgeH(ex, ez) - 1.5) * (1 - fade) + 3 * vnoise(x / 2500, z / 2500) * fade);
    gp.push(x, y, z);
    /* the ground starts in the far terrain's own colour at its edge (world.js buildFarCity: grey, paler up high, parks greener)
       and darkens over the next km into night countryside, so where the data ends shows no seam */
    if (water) gc.push(0.03, 0.04, 0.06); else { const ye = edgeH(ex, ez), ce = clsAt(ex, ez), sn = 0.55 + 0.25 * Math.min(1, Math.max(0, (ye - 5) / 120)), hi = Math.min(1, Math.max(0, (ye - 25) / 195));
      let cc = ce === 1 ? [0.2 * sn + 0.08, 0.28 * sn + 0.1, 0.22 * sn + 0.08] : [0.22 + sn * 0.18, 0.23 + sn * 0.18, 0.26 + sn * 0.2]; cc = cc.map((v, q) => v + ([0.78, 0.8, 0.86][q] - v) * hi * (ce === 1 ? 0.55 : 0.8));
      const dk = Math.min(1, Math.max(0, dd) / 1100), nv = 0.75 + 0.5 * vnoise(x / 900, z / 900), night = [0.07 * nv, 0.075 * nv, 0.09 * nv];/* (dark fields and woods, not a pale sheet) */ gc.push(...cc.map((v, q) => v + (night[q] - v) * dk)); } };
  /* one strip: along = the edge's direction (sampled every ~120 m), out = away from the data */
  const strip = (a0, a1, edge, sgn, horiz) => { const nA = Math.max(2, Math.ceil((a1 - a0) / 120)), base = gp.length / 3;
    for (let r = 0; r < OUT.length; r++) for (let q = 0; q <= nA; q++) { const a = a0 + (a1 - a0) * q / nA, o = edge + sgn * OUT[r];
      const x = horiz ? a : o, z = horiz ? o : a; const ex = Math.max(dx0, Math.min(dx1, x)), ez = Math.max(dz0, Math.min(dz1, z));
      ground(x, z, ex, ez, Math.max(Math.abs(x - ex), Math.abs(z - ez))); }
    for (let r = 0; r < OUT.length - 1; r++) for (let q = 0; q < nA; q++) { const A = base + r * (nA + 1) + q, B = A + 1, C2 = A + nA + 1, D2 = C2 + 1; if (sgn > 0 === horiz) gi.push(A, B, C2, B, D2, C2); else gi.push(A, C2, B, B, C2, D2); } };
  strip(cz - RX, cz + RX, dx0, -1, false); strip(cz - RX, cz + RX, dx1, 1, false);/* west and east: the full height, corners included */
  strip(dx0 + 12, dx1 - 12, dz0, -1, true); strip(dx0 + 12, dx1 - 12, dz1, 1, true);/* north and south: between them */
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); g.setIndex(gi); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
      float fogF=1.0-exp(-0.00000004*vFogDepth*vFogDepth);/* (the far terrain's own haze: where the data ends and this begins there is no seam) */gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogF);
    #endif`); };
    const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = -1; scene.add(mesh); }

  // towns: Montréal's street grid (turned like the island's), dense next to the data, thinning into countryside with clusters
  const th = -0.6, ca = Math.cos(th), sa = Math.sin(th), BL = 130, SPC = 38;
  const urban = (x, z) => { const dd = Math.max(Math.abs(x - cx) - (dx1 - dx0) / 2, Math.abs(z - cz) - (dz1 - dz0) / 2, 0); const n = vnoise(x / 2200 + 7.3, z / 2200 - 3.1), n2 = vnoise(x / 700, z / 700);
    return Math.max(0, Math.min(1, 1.05 - dd / 9000) * (0.35 + 0.9 * n) - 0.18 + 0.25 * (n2 - 0.5)); };
  const BUDGET = 260000; let nRing = 0;
  for (let gz = cz - RX; gz < cz + RX && nRing < BUDGET; gz += 400) for (let gx = cx - RX; gx < cx + RX && nRing < BUDGET; gx += 400) {
    const mx = gx + 200, mz = gz + 200; if (inData(mx, mz) && inData(gx, gz) && inData(gx + 400, gz + 400)) continue;
    const u0 = urban(mx, mz); if (u0 < 0.04) continue;
    /* the cell in grid space: walk every street line that crosses it (lines on a global lattice, so streets run on across cells) */
    const cs = [[gx, gz], [gx + 400, gz], [gx, gz + 400], [gx + 400, gz + 400]].map(([x, z]) => [x * ca + z * sa, -x * sa + z * ca]);
    const u0r = Math.min(...cs.map(c => c[0])), u1r = Math.max(...cs.map(c => c[0])), v0r = Math.min(...cs.map(c => c[1])), v1r = Math.max(...cs.map(c => c[1]));
    for (const axis of [0, 1]) { const a0 = axis ? v0r : u0r, a1 = axis ? v1r : u1r, b0 = axis ? u0r : v0r, b1 = axis ? u1r : v1r;
      for (let L = Math.ceil(a0 / BL) * BL; L < a1; L += BL) { if (h2(L * 0.013, axis * 7.7) > 0.86) continue;/* (a few dark streets: parks, rail, a cemetery) */
        for (let m = Math.ceil(b0 / SPC) * SPC; m < b1; m += SPC) { const uu = axis ? m : L, vv = axis ? L : m; const x = uu * ca - vv * sa, z = uu * sa + vv * ca;
          if (x < gx || x >= gx + 400 || z < gz || z >= gz + 400 || inData(x, z)) continue;
          if (h2(x * 0.071, z * 0.053) > urban(x, z)) continue; if (isWater(x, z)) continue;
          const fade = Math.min(1, Math.max(Math.abs(x - cx) - (dx1 - dx0) / 2, Math.abs(z - cz) - (dz1 - dz0) / 2, 0) / 3000);
          lamp(x + rnd(-3, 3), edgeH(x, z) * (1 - fade) + 7, z + rnd(-3, 3)); nRing++; } } } }

  // highways: long gentle lines of orange running out from the island
  for (let h = 0; h < 9; h++) { let a = h / 9 * Math.PI * 2 + 0.3 + rnd(-0.12, 0.12); let x = cx + Math.cos(a) * 3600, z = cz + Math.sin(a) * 3000;
    for (let s = 0; s < 12500; s += 24) { a += Math.sin(s / 2100 + h) * 0.0016; x += Math.cos(a) * 24; z += Math.sin(a) * 24; if (inData(x, z)) continue; if (isWater(x, z)) continue;
      const nx2 = -Math.sin(a), nz2 = Math.cos(a), fade = Math.min(1, Math.max(Math.abs(x - cx) - (dx1 - dx0) / 2, Math.abs(z - cz) - (dz1 - dz0) / 2, 0) / 3000), y = edgeH(x, z) * (1 - fade) + 8;
      for (const sd of [-1, 1]) { pos.push(x + nx2 * sd * 14, y, z + nz2 * sd * 14); col.push(1.0, 0.5, 0.14); seed.push(h2(s, h)); k++; } } }

  HZ.pts = addPoints(pos, col, seed);

  // the glow of the towns on the low sky, all the way round: brightest at the ground line, gone a few degrees up
  { const R = 15800, seg = 96, HS = [-40, 120, 320, 620, 1050, 1600], FALL = [1, 0.8, 0.5, 0.26, 0.1, 0], base = [0.12, 0.07, 0.03], p = [], c = [], ix = [], nr = HS.length;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, w = 0.7 + 0.3 * vnoise(i * 0.35, 1.7);
      for (let r = 0; r < nr; r++) { p.push(x, HS[r], z); c.push(base[0] * w * FALL[r], base[1] * w * FALL[r], base[2] * w * FALL[r]); }
      if (i < seg) for (let r = 0; r < nr - 1; r++) { const b = i * nr + r; ix.push(b, b + nr, b + 1, b + 1, b + nr, b + nr + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const glow = new THREE.Mesh(g, m); glow.frustumCulled = false; glow.renderOrder = -2; glow.visible = false; scene.add(glow); HZ.glow = glow; }
  console.info('[horizon]', nCity, 'far street lamps ·', nRing, 'town lamps ·', k - nCity - nRing, 'highway lamps ·', Math.round(performance.now() - t0), 'ms');
}

/* each frame: open the far plane while the camera is high, and set how bright the far lights are for the current look */
const HZ = { high: false, glow: null, pts: null };
export function updateHorizon() {
  const y = camera.position.y, high = HZ.high ? y > 45 : y > 70;
  if (high !== HZ.high) { HZ.high = high; camera.far = high ? 19000 : 5200; camera.near = high ? 0.6 : 0.05; camera.updateProjectionMatrix(); }
  const day = VIBE.day ? 1 : 0, nuit = (S.pal === 2) ? 1 : 0;/* (the Nuit claire glasses: the airliner-window night, the far lights at their brightest) */
  const want = day ? 0.08 : nuit ? 1.2 : 0.8; STR.value += (want - STR.value) * 0.08; SZ.value = nuit ? 1.35 : 1.0; PX.value = renderer.getPixelRatio();
  if (HZ.pts) HZ.pts.visible = !day && (HZ.high || nuit);/* (at street level the buildings hide them: only worth drawing up high, or through the Nuit claire glasses) */
  if (HZ.glow) HZ.glow.visible = !day && HZ.high;/* (only from up high, where the horizon is the town's glow and not a skyline) */
}
