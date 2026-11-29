// ============================================================================
//  Verglas 98 (Fanal, modern look): January 1998, the great ice storm. The power is out across the city; Place Jacques-Cartier is
//  glazed in clear ice that glitters in Miko's lantern. She carries firewood, one bundle at a time, from the pile by the brazier to the
//  neighbours' doors before their stoves go out (each home's warmth drains; a candle in the window shows who needs wood). The ground is
//  slippery (she slides), ice falls from the cornices (a shadow on the ground warns first) and snapped wires lie sparking on the square.
//  Survive until dawn; the score is the deliveries and the neighbours kept warm. Lose three falls, or four homes, and the night is lost.
//  Details: Nelson's Column and City Hall at the head of the square, army trucks on Notre-Dame, a generator humming behind one lit
//  window, frozen branches clinking, blue-green flashes of transformers on the skyline, breath fog, freezing rain.
// ============================================================================
import { stage, LP, psTex, psGlowTex, mikoMesh, THREE } from './ps1.js';

const NIGHT = 170, PI = Math.PI;
const HOMES = [[-1, -18, 'Gagnon', 0x6a2424], [-1, -4, 'Tremblay', 0x1f3a2e], [-1, 9, 'Côté', 0x22304e], [-1, 21, 'Lavoie', 0x5a3a1c],
  [1, -22, 'Bouchard', 0x23324a], [1, -10, 'Nguyen', 0x6a2424], [1, 14, 'Pelletier', 0x2a4030], [1, 24, 'Roy', 0x4a2a3a]];
const LORE = [[6, 'Day three without power'], [32, '1.4 million homes in Québec are dark'], [58, 'Up to 100 mm of ice on the lines'],
  [84, 'The army is on the streets'], [110, 'Neighbours take each other in'], [136, 'The coldest hour is before dawn']];
const SONG = { bpm: 56, swing: 0, vol: .45, lp: 1600, pad: .011, chords: [[45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 55, 59, 64]],
  arp: 'x.....x.....x...', arpV: .014, arpType: 'sine', bass: 'x...............', bassV: .05 };
// the glitter: points on the ice that catch the lantern (brighter near it), each with its own twinkle
const GV = `attribute float aPh; uniform float uT, uPx; uniform vec3 uTorch; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = distance(position, uTorch);
  float near = 1.0 / (1.0 + d * d * 0.09); float tw = pow(max(0.0, sin(uT * (1.5 + fract(aPh * 7.13) * 4.0) + aPh * 40.0)), 10.0);
  float fog = 1.0 - smoothstep(16.0, 48.0, -mv.z); vA = (0.05 + near * 2.2) * (0.2 + tw * 1.8) * fog;
  gl_PointSize = uPx * (1.0 + tw * 2.6 + near * 1.2) * clamp(9.0 / -mv.z, 0.35, 2.5); }`;
const GF = `varying float vA; void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; float core = max(0.0, 1.0 - r); core *= core;
  float x = max(0.0, 1.0 - abs(p.x) * 16.0) * max(0.0, 1.0 - abs(p.y) * 2.0) + max(0.0, 1.0 - abs(p.y) * 16.0) * max(0.0, 1.0 - abs(p.x) * 2.0);
  gl_FragColor = vec4(vec3(0.75, 0.88, 1.0) * (core + x * 0.7) * vA, 1.0); }`;

export function verglas(K) { const { c, LW, LH, clamp, lerp, R, SFX, float } = K;
  let S = null, B = null;
  const st = { score: 0, title: '', x: 0, z: 3, vx: 0, vz: 0, a: PI, carry: false, lives: 3, inv: 0, t: 0, clock: 0, del: 0, lost: 0, spawn: 2, ban: 0, over: 0, overK: '', step: 0, puff: 0,
    clink: 1, flash: 0, flashT: 9, truck: -1, truckT: 6, hurtT: 0, skid: 0, msg: '', msgT: 0, dawn: 0, gen: false, cx: 0, cz: 12, end: 0 };
  const homes = HOMES.map(([s, z, name, col]) => ({ s, z, name, col, warm: 1, lost: false, rate: 1, win: null, flame: null, fx: s * 7.25 }));
  const HZ = Array.from({ length: 7 }, () => ({ st: 0, x: 0, z: 0, t: 0, T: 1.4, y: 0, vy: 0, sh: null, ice: null }));
  const WI = [{ z: -26, s: -1, at: .2 }, { z: -6.6, s: 1, at: .42 }, { z: 17.6, s: -1, at: .64 }].map(w => ({ ...w, down: false, pts: [], ph: 0, over: null, ground: null, hang: null, cr: 0 }));
  const SH = Array.from({ length: 90 }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0 }));
  const EM = Array.from({ length: 26 }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  const SP = Array.from({ length: 60 }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  const DROP = Array.from({ length: 4 }, () => ({ on: false, x: 0, z: 0, a: 0, m: null }));
  const PUFF = Array.from({ length: 10 }, () => ({ l: 0, x: 0, y: 0, z: 0 }));
  const RAIN = Array.from({ length: 110 }, (_, i) => [K.hash(i * 3 + 1) * LW, K.hash(i * 7 + 2) * LH, .5 + K.hash(i * 5 + 3) * .9]);
  const COL = [{ x: 0, z: 2.2, r: 1.25 }, { x: 1.9, z: 3.6, r: .45 }, { x: 0, z: -29, r: 2.0 }, { x: 6.55, z: 5.4, r: .6 }];/* the pile, the brazier, the column, the generator (+ trees, posts, poles below) */
  const v3 = new THREE.Vector3(), dm = new THREE.Object3D(), hide = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------------------------------------------------------------- building the square (once)
  function build() { COL.length = 4;
    S = stage({ look: 'modern', fog: 0x0b1224, sky: 0x1a2644, fogN: 16, fogF: 80, fov: 55, far: 420, amb: .3, light: [-.35, .85, .3], sun: 0x9ab0e0,
      shadow: { size: 15, dist: 7, map: 1024 }, bloom: .85, th: .75, exposure: 1.3, vignette: .45 });
    const sc = S.scene; S.hemi.intensity = .55; S.hemi.color.copy(S.lin(0x7088b8)); S.hemi.groundColor.copy(S.lin(0x20222e)); S.sun.intensity = .8;
    let sd = 1998; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rn() * (b - a);
    let sd2 = 67; const r2 = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647, rq = (a, b) => a + r2() * (b - a);/* (details: the layout keeps its own sequence) */
    const M = { stone: S.mat({ vc: true, map: psTex('stone'), rough: .5 }), ice: S.mat({ vc: true, rough: .07, metal: .25 }), wood: S.mat({ vc: true, rough: .6 }),
      ground: S.mat({ vc: true, map: psTex('cobble'), rough: .45, metal: 0 }), glow: S.mat({ vc: true, lit: 0 }), slick: S.mat({ vc: true, rough: .1, metal: .25 }), brick: S.mat({ vc: true, map: psTex('brick'), rough: .5 }) };
    const cwin = LP({ jitter: .2 }), stone = LP({ jitter: .04 }), ice = LP({ jitter: .05 }), wood = LP({ jitter: .08 }), ground = LP({ jitter: .03 }), glow = LP({ jitter: 0 }), slick = LP({ jitter: 0 }), brick = LP({ jitter: .05 });
    stone.uvs = 1 / 2; ground.uvs = 1 / 1.6; brick.uvs = 1 / 2.5; const GP = [], gp = (x, y, z) => { GP.push(x, y, z); };
    const ICE = 0xd6e8f8, GLASS = 0x0a0e16, SNOW = 0xe4ecf6, SG = [];
    // a round piece from A to B (tapers towards B); an icicle hanging from (x, y, z)
    const seg = (b, ax, ay, az, bx, by, bz, r, col, n = 5, top = .7) => { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1e-3, ux = dx / L, uy = dy / L, uz = dz / L;
      const rz = -Math.asin(clamp(ux, -1, 1)), cz = Math.cos(rz) || 1e-3, rx = Math.atan2(uz / cz, uy / cz); b.cyl((ax + bx) / 2, (ay + by) / 2 - L / 2, (az + bz) / 2, r, L, col, n, top, rx, rz); };
    const icicle = (x, y, z, h, r = .035) => { ice.cyl(x, y - h, z, r, h, ICE, 5, .04, PI, 0); if (rn() < .5) gp(x, y - h * .8, z); };
    // the ground: the square's cobbles, its sidewalks, Notre-Dame, de la Commune, black ice, snowbanks
    ground.quad(0, 0, -1, 16.2, 66, 0x9a9aa8); for (const s of [-1, 1]) { ground.box(s * 7.5, 0, -1, 1.1, .12, 66, 0xb0b0bc); }
    ground.quad(0, .005, -40, 140, 14, 0x34363e); ground.quad(0, .005, 37, 140, 14, 0x3a3c46);
    for (let x = -60; x < 60; x += 3) { stone.box(x, 0, -33.4, 2.9, .16, .5, 0xa8a49a); stone.box(x, 0, -46.6, 2.9, .16, .5, 0xa8a49a); }
    for (let i = 0; i < 40; i++) { const x = rr(-30, 30); if (Math.abs(x) < 3) continue; ice.sph(x, .05, -33 + rr(-.4, .4), rr(1.2, 2.6), rr(.5, 1.1), rr(.9, 1.6), SNOW, 0, rr(0, 3), 0, 2); }
    for (let i = 0; i < 26; i++) { const s = rn() < .5 ? -1 : 1, z = rr(-30, 28); if (homes.some(h => h.s === s && Math.abs(h.z - z) < 2.6) || Math.abs(z - 3) < 3) continue; ice.sph(s * rr(6.9, 7.6), .05, z, rr(.6, 1.2), rr(.25, .6), rr(1, 2.2), SNOW, 0, rr(0, 3), 0, 2); }
    const BLACK = [[-3, -14, 2.4, 1.5], [3.2, 9, 2.2, 1.7], [-2.2, 19, 2.6, 1.3], [2.6, -23, 2, 1.4], [-4.5, 3, 1.5, 1.1]]; B = { black: BLACK };
    for (const [x, z, a, b] of BLACK) { slick.sph(x, 0, z, a * 2, .03, b * 2, 0x8aa2c0, 0, 0, 0, 3); slick.sph(x, .004, z, a * 1.5, .03, b * 1.5, 0xa8c0dc, 0, 0, 0, 3); for (let k = 0; k < 10; k++) gp(x + rr(-a, a) * .8, .03, z + rr(-b, b) * .8); }
    for (let k = 0; k < 520; k++) gp(rr(-7.8, 7.8), .02, rr(-32, 30));
    // the facades, both sides: greystone and limestone houses, three or four storeys, mansards, dormers, cornices hung with icicles
    const STONES = [0x8c8478, 0x9a8f80, 0xa89c86, 0x8a8a86, 0x7e766e, 0xb0a48e];
    for (const s of [-1, 1]) { let z = -33.5; const fx = d => s * (8 - d);
      while (z < 31) { const w = Math.min(32 - z, rr(6.5, 10.5)), z0 = z, z1 = z + w, zc = (z0 + z1) / 2; z = z1;
        const n = 3 + (rn() < .45 ? 1 : 0), g = 4.2, fh = 3.2, H = g + (n - 1) * fh + .7, col = STONES[(rn() * STONES.length) | 0], lite = 0xc4bcaa, isBrick = rn() < .2;
        (isBrick ? brick : stone).boxs(s * 11, 0, zc, 6, H, w - .06, isBrick ? 0xa8786a : col);
        stone.box(fx(.08), 0, zc, .16, .6, w - .06, 0x6e6a64); for (let k = 0; k < n; k++) stone.box(fx(.1), (k ? g + (k - 1) * fh : g) - .1, zc, .2, .2, w - .06, lite);
        stone.box(fx(.06), 0, z0 + .1, .12, H, .3, lite); stone.box(fx(.06), 0, z1 - .1, .12, H, .3, lite);/* quoins */
        const m = Math.max(1, Math.floor((w - 1) / 2.1)), sh = rn() < .35, bal = rn() < .4 ? 1 + ((rn() * (n - 1)) | 0) : -1;
        for (let k = 1; k < n; k++) { const y = g + (k - 1) * fh + .75;
          for (let i = 0; i < m; i++) { const wz = z0 + (i + .5) * w / m; if (rn() < .13) { cwin.box(fx(.03), y, wz, .06, 1.75, 1.0, rn() < .5 ? 0x5a2c0e : 0x3a1a08); cwin.box(fx(.06), y + .05, wz - .2, .02, .1, .04, 0xffd890); } else ice.box(fx(.03), y, wz, .06, 1.75, 1.0, GLASS); wood.box(fx(.05), y, wz, .04, 1.75, .05, 0x2a2420); wood.box(fx(.05), y + .9, wz, .04, .05, 1.0, 0x2a2420);
            stone.box(fx(.1), y + 1.75, wz, .2, .28, 1.32, lite); for (const o of [-.58, .58]) stone.box(fx(.08), y - .02, wz + o, .16, 1.8, .14, lite); stone.box(fx(.15), y + 1.7, wz, .24, .4, .24, lite); ice.box(fx(.13), y + 2.03, wz, .26, .04, 1.36, ICE);
            if (r2() < .55) { const L = rq(.3, 1.3), oz = rq(-.4, .4); ice.box(fx(.012), y - .14 - L, wz + oz, .025, L, rq(.05, .1), 0xbcd2e8); ice.box(fx(.012), y - .14 - L * .6, wz + oz + .1, .02, L * .6, .05, 0xd0e2f2); } stone.box(fx(.11), y - .14, wz, .22, .14, 1.26, lite); for (const o of [-.42, 0, .42]) icicle(fx(.18), y - .14, wz + o + rr(-.08, .08), rr(.08, .42), .028);
            if (sh) for (const o of [-.75, .75]) wood.box(fx(.05), y, wz + o, .05, 1.75, .44, 0x24382e);
            if (rn() < .3) gp(fx(.05), y + rr(.2, 1.6), wz + rr(-.4, .4)); }
          if (k === bal) { stone.box(fx(.5), y - .45, zc, 1.0, .14, Math.min(w - 1, 4.2), lite); for (let q = -2; q <= 2; q += .3) { if (Math.abs(q) > Math.min(w - 1, 4.2) / 2) continue; ice.box(fx(.92), y - .31, zc + q, .04, .9, .04, 0x2a3038); }
            ice.box(fx(.92), y + .55, zc, .07, .07, Math.min(w - 1, 4.2), 0xbad0e4); for (let q = -2; q < 2; q += .26) if (Math.abs(q) < Math.min(w - 1, 4.2) / 2) icicle(fx(.92), y + .55, zc + q, rr(.1, .5), .025); for (let q = -2; q < 2; q += .3) if (Math.abs(q) < Math.min(w - 1, 4.2) / 2) icicle(fx(.98), y - .45, zc + q, rr(.15, .7)); } }
        // the ground floor: shop fronts (dark: no power), awnings, except where a neighbour's door is
        const hasDoor = h => h.s === s && h.z > z0 - .5 && h.z < z1 + .5;
        for (let i = 0; i < m; i++) { const wz = z0 + (i + .5) * w / m; if (homes.some(h => hasDoor(h) && Math.abs(h.z - wz) < 3.2) || (s === 1 && Math.abs(wz - 3) < 3)) continue;
          ice.box(fx(.03), .6, wz, .06, 2.6, Math.min(1.7, w / m - .4), GLASS); wood.box(fx(.07), .45, wz, .12, .15, Math.min(1.9, w / m - .2), 0x2a2018); wood.box(fx(.07), 3.2, wz, .12, .15, Math.min(1.9, w / m - .2), 0x2a2018); gp(fx(.05), rr(.8, 3), wz); }
        const hasAw = rn() < .5 && !homes.some(hasDoor) && !(s === 1 && z0 < 4 && z1 > 2);
        if (!hasAw && !homes.some(hasDoor) && !(s === 1 && z0 < 4 && z1 > 2) && r2() < .8) { const sw = Math.min(w - 1.6, 4.6); SG.push([fx(.13), 3.68, zc, sw, .5, s, (r2() * 8) | 0]); stone.box(fx(.06), 3.38, zc, .12, .6, sw + .2, 0x3a3430); for (let q = -sw / 2; q < sw / 2; q += .2) icicle(fx(.14), 3.38, zc + q, rq(.08, .35), .022); }
        if (hasAw) { const aw = [0x5a1e22, 0x1e3a2c, 0x2a2a44][(rn() * 3) | 0]; wood.boxc(fx(.62), 3.75, zc, 1.3, .07, w - 1.2, aw, 0, 0, s * .38); for (let q = z0 + .8; q < z1 - .8; q += .2) icicle(fx(1.22), 3.53, q, rr(.15, .8), .03); }
        // cornice, mansard, dormers, chimneys
        stone.box(fx(.26), H - .55, zc, .52, .42, w - .02, lite); ice.box(fx(.27), H - .14, zc, .56, .05, w - .02, ICE); for (let q = z0 + .45; q < z1 - .3; q += .9) stone.box(fx(.2), H - .98, q, .34, .44, .16, lite); for (let q = z0 + .2; q < z1 - .1; q += .3) stone.box(fx(.07), H - .66, q, .1, .11, .12, lite); stone.box(fx(.16), H - .9, zc, .32, .2, w - .02, lite);
        for (let q = z0 + .12; q < z1 - .1; q += rr(.14, .3)) icicle(fx(.5), H - .55, q, rn() < .15 ? rr(.8, 1.6) : rr(.12, .7), rr(.025, .05));
        ice.box(s * 8.95, H - .15, zc, .26, 3.0, w - .1, 0x56627a, 0, 0, -s * .42); ice.box(s * 11.6, H + 2.55, zc, 5.4, .3, w - .1, SNOW);
        for (let q = z0 + 1.3; q < z1 - 1; q += 2.6) { stone.box(s * 8.85, H + .35, q, .9, 1.35, 1.0, lite); ice.box(fx(-.38), H + .55, q, .04, .8, .56, GLASS); ice.box(s * 8.85, H + 1.7, q, 1.0, .14, 1.2, SNOW); for (let o = -.5; o <= .5; o += .2) icicle(s * 8.33, H + 1.7, q + o, rr(.1, .45), .025); }
        brick.box(s * 12.6, H + 2.2, z0 + .9, .8, 1.7, 1.1, 0x9a6a58); ice.box(s * 12.6, H + 3.9, z0 + .9, .9, .16, 1.2, SNOW); }
    }
    // the shop signs, painted on boards (dark shops: no power); one atlas
    { const o = document.createElement('canvas'); o.width = 1024; o.height = 512; const g = o.getContext('2d'), NM = [['Café Vieux-Port', '#2a1a14', '#e8c890', 'italic 600 54px Georgia, serif'], ['GALERIE', '#1a2430', '#d8c8a0', '700 60px "Josefin Sans", sans-serif'],
        ['Crêperie', '#3a1418', '#f0d8b0', 'italic 600 64px Georgia, serif'], ['ANTIQUITÉS', '#1c2a20', '#d8b464', '700 52px "Josefin Sans", sans-serif'], ['Fourrures', '#18181c', '#e8e0d0', 'italic 600 62px Georgia, serif'],
        ['BOULANGERIE', '#3a2a14', '#f4e4c0', '700 46px "Josefin Sans", sans-serif'], ['Tabagie', '#2a1430', '#e8c8e0', 'italic 600 64px Georgia, serif'], ['LIBRAIRIE', '#14283a', '#e8d8b0', '700 54px "Josefin Sans", sans-serif']];
      NM.forEach(([t, bg, fg, f], i) => { const x = (i % 2) * 512, y = (i >> 1) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.globalAlpha = .6; g.lineWidth = 3; g.strokeRect(x + 10, y + 10, 492, 108); g.globalAlpha = 1;
        g.fillStyle = fg; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 66); g.fillStyle = 'rgba(200,225,250,.18)'; g.fillRect(x, y, 512, 14); });
      const tex = new THREE.CanvasTexture(o); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const P = [], U = [], N = [];
      for (const [x, y, z, w, h, s, i] of SG) { const u0 = (i % 2) * .5, u1 = u0 + .5, v1 = 1 - (i >> 1) * .25, v0 = v1 - .25, za = z - s * w / 2, zb = z + s * w / 2;
        const q = [[x, y - h / 2, za, u0, v0], [x, y - h / 2, zb, u1, v0], [x, y + h / 2, zb, u1, v1], [x, y + h / 2, za, u0, v1]]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(q[k][0], q[k][1], q[k][2]); U.push(q[k][3], q[k][4]); N.push(-s, 0, 0); } }
      const sgG = new THREE.BufferGeometry(); sgG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sgG.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); sgG.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      const sgm = new THREE.Mesh(sgG, S.mat({ map: tex, rough: .45, color: 0xb8bcc8, side: THREE.DoubleSide })); sgm.userData.noShadow = true; sc.add(sgm); }
    // the neighbours' doors: a painted door in a stone surround, a step, a ground-floor window with its own light (stove, candle, dark)
    const winG = new THREE.PlaneGeometry(1.0, 1.5), flG = LP({ jitter: 0 }).sph(0, 0, 0, .06, .13, .06, 0xffffff, 0, 0, 0, 2).geo(), flM = S.mat({ color: 0xffffff, lit: 0 }); B.flM = flM;
    for (const h of homes) { const s = h.s, fx = d => s * (8 - d), z = h.z, wz = z + 1.75;
      wood.box(fx(.04), .15, z, .08, 2.45, 1.15, h.col); for (const o of [-.6, .6]) wood.box(fx(.07), .15, z + o, .1, 2.5, .08, 0x1a1612); wood.box(fx(.07), 2.6, z, .1, .08, 1.28, 0x1a1612); stone.box(fx(.09), 2.05, z + .95, .04, .16, .22, 0x2a3a5a);
      if (h.name.length % 2) { for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; wood.ball(fx(.12), 1.95 + Math.sin(a) * .2, z + Math.cos(a) * .2, .07, k % 2 ? 0x1e4a2a : 0x2a5a32); } wood.box(fx(.13), 1.7, z, .04, .14, .12, 0xb8202a); ice.box(fx(.13), 2.17, z, .05, .03, .4, SNOW); }
      wood.box(fx(.55), .16, z + .62, .3, .1, .04, 0x1a1a1a); wood.box(fx(.07), .5, z, .03, .8, .8, h.col); wood.box(fx(.07), 1.5, z, .03, .8, .8, h.col); ice.ball(fx(.1), 1.25, z - .4, .05, 0xd8b060);
      stone.box(fx(.11), 0, z - .74, .22, 2.95, .3, 0xc8c0ae); stone.box(fx(.11), 0, z + .74, .22, 2.95, .3, 0xc8c0ae); stone.box(fx(.15), 2.92, z, .3, .32, 1.9, 0xc8c0ae); ice.box(fx(.03), 2.62, z, .05, .28, 1.0, GLASS);
      for (let o = -.85; o <= .85; o += .17) icicle(fx(.29), 2.92, z + o, rr(.1, .55), .03);
      stone.box(fx(.42), 0, z, .84, .16, 1.7, 0xb8b2a4); ice.box(fx(.42), .16, z, .84, .02, 1.7, 0xd0e0f0); gp(fx(.4), .2, z + .3); gp(fx(.5), .2, z - .4);
      stone.box(fx(.11), .62, wz, .22, .12, 1.26, 0xc8c0ae); stone.box(fx(.1), 2.3, wz, .2, .22, 1.3, 0xc8c0ae); wood.box(fx(.05), .7, wz, .04, 1.55, .05, 0x2a2420); wood.box(fx(.05), 1.45, wz, .04, .05, 1.0, 0x2a2420);
      for (const o of [-.4, 0, .4]) icicle(fx(.2), .62, wz + o, rr(.08, .3), .025);
      const wm = S.mat({ color: 0x000000, lit: 0 }); h.win = new THREE.Mesh(winG, wm); h.win.position.set(fx(.035), 1.45, wz); h.win.rotation.y = -s * PI / 2; h.win.userData.noShadow = true; sc.add(h.win);
      glow.cyl(fx(.1), .68, wz - .2, .03, .14, 0xf0e8d8, 8); h.flame = new THREE.Mesh(flG, flM); h.flame.position.set(fx(.1), .9, wz - .2); h.flame.userData.noShadow = true; sc.add(h.flame); }
    // the generator house: two bright windows, the sign, the generator on the sidewalk, its cable
    { const fx = d => 8 - d; for (const wz of [1.4, 4.6]) { glow.box(fx(.03), .7, wz, .05, 2.2, 1.5, 0xffffff); glow.box(fx(.06), .7, wz + (wz < 3 ? .25 : -.3), .02, 1.0, .5, 0x5a4636).sph(fx(.06), 1.88, wz + (wz < 3 ? .25 : -.3), .02, .3, .24, 0x5a4636); wood.box(fx(.06), .6, wz, .1, .12, 1.7, 0x2a2018); wood.box(fx(.06), 2.9, wz, .1, .12, 1.7, 0x2a2018); wood.box(fx(.06), .6, wz, .06, 2.4, .06, 0x2a2018); }
      wood.box(fx(.04), .15, 3, .08, 2.45, 1.1, 0x3a2418); stone.box(fx(.11), 0, 2.2, .22, 2.95, .3, 0xc8c0ae); stone.box(fx(.11), 0, 3.8, .22, 2.95, .3, 0xc8c0ae);
      wood.box(6.55, 0, 5.4, 1.0, .08, .66, 0x2a2a2a).box(6.36, .08, 5.4, .48, .46, .5, 0x34363a).box(6.83, .1, 5.4, .4, .4, .44, 0xc8a038).box(6.83, .3, 5.4, .42, .04, .46, 0x8a6a20).box(6.1, .22, 5.4, .04, .3, .36, 0x22262a);
      wood.sph(6.55, .72, 5.4, .92, .32, .58, 0xd8b040).ball(6.38, .89, 5.52, .05, 0x2a2a2a); for (const [ox, oz] of [[-.48, -.31], [.48, -.31], [-.48, .31], [.48, .31]]) wood.cyl(6.55 + ox, .08, 5.4 + oz, .025, .62, 0x2a2a2e, 6); wood.box(6.55, .68, 5.09, 1.0, .04, .04, 0x2a2a2e).box(6.55, .68, 5.71, 1.0, .04, .04, 0x2a2a2e);
      wood.cyl(6.3, .7, 5.6, .05, .5, 0x3a3a3a, 8).cyl(6.3, 1.2, 5.6, .08, .04, 0x2a2a2a, 8).cyl(6.75, .05, 5.15, .14, .5, 0x1a1a1a, 8, 1, 0, PI / 2); glow.box(6.07, .32, 5.3, .02, .04, .04, 0x60ff80).box(6.07, .32, 5.42, .02, .04, .04, 0xffa030); ice.sph(6.55, .89, 5.4, .66, .07, .38, SNOW, 0, 0, 0, 1);
      for (let k = 0; k < 6; k++) wood.box(lerp(6.6, 7.9, k / 5), .02, lerp(5.2, 4.2, k / 5), .26, .04, .05, 0x111111, .6); B.gen = new THREE.Vector3(6.55, .9, 5.4); }
    // signs (painted, in-world)
    { const o = document.createElement('canvas'); o.width = 1024; o.height = 512; const g = o.getContext('2d');
      const panel = (x, y, w, h, bg, fg, lines, font, sz, rot = 0) => { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.fillStyle = bg; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
        lines.forEach((l, i) => { g.font = font.replace('$', sz[i] || sz[0]); g.fillText(l, 0, (i - (lines.length - 1) / 2) * (sz[i] || sz[0]) * 1.1); }); g.restore(); };
      panel(0, 0, 1024, 128, '#1d3a2c', '#d8b464', ['Le Jardin Nelson'], 'italic 600 $px Georgia, serif', [76]); g.strokeStyle = '#d8b464'; g.lineWidth = 4; g.strokeRect(10, 10, 1004, 108);
      panel(0, 128, 512, 384, '#b08a5a', '#1a1410', ['BOIS', 'servez-vous', 'un à la fois'], '700 $px "Marker Felt", "Comic Sans MS", sans-serif', [120, 64, 52], -.04);
      panel(512, 128, 512, 384, '#f0ead8', '#2a2020', ['Entrez', 'il fait chaud', 'soupe'], 'italic 600 $px Georgia, serif', [100, 66, 60]);
      const tex = new THREE.CanvasTexture(o); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const sm = S.mat({ map: tex, rough: .4 });
      const mk = (u0, v0, u1, v1, w, h) => { const g2 = new THREE.PlaneGeometry(w, h), uv = g2.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v0 : v1); return new THREE.Mesh(g2, sm); };
      const a = mk(0, 1, 1, .75, 5, .62); a.position.set(-7.88, 3.55, -11.2); a.rotation.y = PI / 2; sc.add(a);
      const b = mk(0, .75, .5, 0, .9, .68); b.position.set(-.15, .62, 3.16); b.rotation.set(-.1, 0, .05); sc.add(b);
      const d = mk(.5, .75, 1, 0, 1.0, .75); d.position.set(7.9, 3.1, 3); d.rotation.y = -PI / 2; sc.add(d); }
    // the woodpile under a blue tarp, the brazier
    for (let row = 0; row < 4; row++) for (let i = 0; i < 7 - row; i++) { const x = -.9 + (i + row * .5) * .29, y = .14 + row * .25;
      wood.cyl(x, y - .85, 2.2, .14, 1.7, 0x5a3c24, 7, 1, PI / 2, 0); wood.cyl(x, y - .005, 3.052, .125, .01, 0xc89a66, 7, 1, PI / 2, 0); }
    ice.box(0, 1.02, 2.2, 2.5, .04, 1.95, 0x2a5aa8, 0, 0, .06); ice.box(-1.2, .45, 2.2, .04, .62, 1.95, 0x2a5aa8, 0, 0, -.2); for (let q = -.9; q < .9; q += .16) icicle(1.25, 1.1, 2.2 + q, rr(.1, .4), .03);
    for (let k = 0; k < 20; k++) gp(rr(-1.2, 1.2), 1.12, rr(1.3, 3.1));
    wood.cyl(.75, 0, 3.35, .24, .45, 0x5a3c24, 12).cyl(.75, .45, 3.35, .235, .012, 0xc8a070, 12); seg(wood, .7, .45, 3.35, .95, .98, 3.5, .025, 0x8a6a40, 6); wood.box(.95, .95, 3.5, .2, .1, .04, 0x5a5e66, .5);
    for (let k = 0; k < 5; k++) wood.box(rq(.4, 1.1), 0, rq(3.55, 3.85), .12, .09, .32, k % 2 ? 0xc89a66 : 0x6a4a2c, rq(0, 3)); for (const x of [-.6, .6]) wood.box(x, 1.03, 2.2, .03, .03, 2.0, 0xd8c8a0).box(x, .2, 3.18, .03, .85, .03, 0xd8c8a0);
    wood.box(1.9, 0, 3.6, .9, .12, .3, 0x6a3a2a).box(1.9, 0, 3.6, .3, .12, .9, 0x5e3426).cyl(1.9, .12, 3.6, .38, .88, 0x3a3230, 18).cyl(1.9, .97, 3.6, .4, .04, 0x241e1c, 18); for (const y of [.36, .68]) wood.cyl(1.9, y, 3.6, .392, .05, 0x2a2422, 18);
    for (let k = 0; k < 7; k++) { const a = rq(0, 6.28); wood.box(1.9 + Math.cos(a) * .382, rq(.18, .8), 3.6 + Math.sin(a) * .382, .02, rq(.08, .22), rq(.1, .2), [0x7a3a1a, 0x6a2e14, 0x8a4a22][k % 3], -a); } for (const k of [-1, 0, 1]) wood.box(1.9, 1.0, 3.6 + k * .15, .84, .025, .025, 0x1a1a1a);
    glow.cyl(1.9, .99, 3.6, .33, .02, 0xff9030, 12); for (let k = 0; k < 12; k++) glow.box(1.9 + Math.cos(k * .8) * .385, k % 2 ? .52 : .82, 3.6 + Math.sin(k * .8) * .385, .06, .07, .06, 0xff7020);
    B.fire = new THREE.Group(); const fg = LP({ jitter: 0 }).cone(0, 0, 0, .22, .7, 0xffffff, 7).cone(.12, 0, .06, .14, .45, 0xffffff, 6).cone(-.1, 0, -.05, .13, .5, 0xffffff, 6).geo(); B.fireM = S.mat({ color: 0xffffff, lit: 0 });
    B.flames = [0, 1].map(i => { const f = new THREE.Mesh(fg, B.fireM); f.userData.noShadow = true; f.rotation.y = i * 1.3; B.fire.add(f); return f; }); B.fire.position.set(1.9, 1.0, 3.6); sc.add(B.fire);
    // Nelson's Column (1809), the oldest monument in Montréal, glazed
    stone.box(0, 0, -29, 3.6, .5, 3.6, 0x9a9488); stone.box(0, .5, -29, 2.5, 3.2, 2.5, 0xa8a090); stone.box(0, 3.7, -29, 2.8, .35, 2.8, 0xb4ac9a); stone.cyl(0, 4, -29, .62, 1, 0xa8a090, 16);
    stone.cyl(0, 5, -29, .5, 11, 0xb0a898, 16, .86); stone.box(0, 16, -29, 1.4, .45, 1.4, 0xb4ac9a); stone.cyl(0, 16.45, -29, .4, .9, 0x6a6a6a, 10);
    stone.sph(0, 17.9, -29, .5, 1.5, .5, 0x5a5a5e); stone.ball(0, 18.8, -29, .2, 0x5a5a5e); stone.box(0, 17.4, -28.8, .9, .1, .1, 0x5a5a5e, 0, 0, .3);
    for (let a = 0; a < 6.28; a += .2) { icicle(Math.cos(a) * 1.55, 3.7, -29 + Math.sin(a) * 1.55, rr(.15, .7)); icicle(Math.cos(a) * .75, 16, -29 + Math.sin(a) * .75, rr(.2, 1.2)); }
    for (let a = 0; a < 6.28; a += .26) { ice.box(Math.cos(a) * 2.2, 0, -29 + Math.sin(a) * 2.2, .05, 1.0, .05, 0x22282e); gp(Math.cos(a) * 2.2, rr(.3, 1), -29 + Math.sin(a) * 2.2); } ice.cyl(0, .95, -29, 2.2, .05, 0x2a3038, 32, 1);
    for (let y = 5; y < 16; y += .6) gp(rr(-.5, .5), y, -29 + .5);
    // City Hall (Hôtel de Ville) across Notre-Dame, dark: a Second Empire front, its tower and mansards
    stone.box(0, 0, -55, 46, 15, 8, 0x8d877c); stone.box(0, 0, -53.5, 13, 19, 10, 0x958f84); for (const x of [-19, 19]) stone.box(x, 0, -53.5, 8, 17, 10, 0x958f84);
    stone.box(0, 19, -53.5, 6.4, 7, 6.4, 0x958f84); ice.cone(0, 26, -53.5, 4.6, 6, 0x56627a, 4); ice.cyl(0, 32, -53.5, .08, 4, 0x222222, 4);
    for (const [x, w, top] of [[-11, 14, 15], [11, 14, 15], [0, 13, 19], [-19, 8, 17], [19, 8, 17]]) ice.box(x, top, -50.8 - (w === 13 || w === 8 ? 0 : 1.5), w, 2.6, .3, 0x56627a, 0, -.45);
    for (let y = 2; y < 14; y += 3.6) for (let x = -21.5; x <= 21.5; x += 2) { if (Math.abs(x) < 6.5 && y > 1) { ice.box(x, y, -48.45, 1.0, 2.2, .05, GLASS); continue; } ice.box(x, y, -50.97 + (Math.abs(Math.abs(x) - 19) < 4 ? 1.5 : 0), 1.0, 2.2, .05, GLASS); }
    for (let x = -5; x <= 5; x += 2) stone.cyl(x, 0, -48.3, .3, 6, 0xb8b0a0, 10); stone.box(0, 0, -47.4, 14, .4, 2.5, 0xa8a090);
    // the skyline beyond, dark (towers, Mount Royal), red lights on the tallest; the flash plane behind
    const far = LP({ jitter: .1 }); for (let i = 0; i < 46; i++) { const x = rr(-160, 160), z = rr(-170, -240), h = rr(14, 70) * (Math.abs(x) < 60 ? 1.4 : .8); far.box(x, 0, z, rr(8, 22), h, rr(8, 18), 0x0c1222); }
    far.sph(-60, -10, -330, 380, 120, 120, 0x0e1526); B.far = new THREE.Mesh(far.geo(), S.mat({ vc: true, lit: 0, noFog: true })); sc.add(B.far);
    const red = LP({ jitter: 0 }); for (let i = 0; i < 9; i++) red.ball(rr(-90, 90), rr(55, 95), rr(-175, -235), .7, 0xffffff); B.redM = S.mat({ vc: true, lit: 0, noFog: true }); sc.add(new THREE.Mesh(red.geo(), B.redM));
    B.flashM = S.mat({ color: 0x000000, lit: 0, add: true, noFog: true }); const fp = new THREE.Mesh(new THREE.PlaneGeometry(700, 140), B.flashM); fp.position.set(0, 20, -260); sc.add(fp);
    // trees in their planters (iced to the twig), lamp posts (dark), utility poles
    const tree = (x, z, sd2) => { stone.box(x, 0, z, 1.4, .5, 1.4, 0x8a8478); ice.box(x, .5, z, 1.3, .08, 1.3, SNOW); seg(wood, x, .5, z, x + .1, 2.6, z, .13, 0x2a2218, 6, .7); COL.push({ x, z, r: .8 });
      const br = (ax, ay, az, dx, dy, dz, L, r, d) => { const bx = ax + dx * L, by = ay + dy * L, bz = az + dz * L; seg(ice, ax, ay, az, bx, by, bz, r, 0xb4c8dc, 5, .65); gp(bx, by, bz); gp((ax + bx) / 2, (ay + by) / 2 + r, (az + bz) / 2);
        if (d < 3 && r > .03) for (let k = 0; k < (d ? 2 : 4); k++) { const a = rn() * 6.28 + sd2, sp = .5 + rn() * .5; let nx = dx + Math.cos(a) * sp, ny = dy + .25 + rn() * .3 - (d > 1 ? .45 : 0), nz = dz + Math.sin(a) * sp; const l = Math.hypot(nx, ny, nz); br(bx, by, bz, nx / l, ny / l, nz / l, L * .66, r * .62, d + 1); }
        else if (r > .02) icicle(bx, by, bz, rr(.05, .25), .015); };
      br(x + .1, 2.5, z, 0, 1, 0, 1.4, .1, 0); };
    tree(-6.0, -11, 1); tree(6.0, -15.5, 2); tree(-6.0, 15, 3); tree(6.0, 19.2, 4);
    for (const [x, z] of [[-4, -25], [4, -13], [-4, 13], [4, 26]]) { wood.cyl(x, 0, z, .18, .16, 0x1a2420, 12).cyl(x, .16, z, .13, .44, 0x1a2420, 12, .62).cyl(x, .6, z, .07, 3.05, 0x1a2420, 8, .85).cyl(x, 1.3, z, .09, .07, 0x26302a, 10).cyl(x, 3.6, z, .1, .08, 0x26302a, 10).cyl(x, 3.68, z, .11, .12, 0x1a2420, 8, 1.6);
      ice.box(x, 3.8, z, .38, .5, .38, 0x1a1e24); for (const [ox, oz] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) wood.box(x + ox, 3.8, z + oz, .035, .5, .035, 0x1a2420); ice.cone(x, 4.3, z, .32, .3, 0x1a2420, 4); wood.ball(x, 4.66, z, .05, 0x1a2420);
      ice.cyl(x + .025, .6, z + .015, .085, 3.0, 0xc4d8ee, 8, .8).cone(x, 4.28, z, .37, .36, ICE, 4).box(x, 3.76, z, .42, .05, .42, ICE); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; icicle(x + Math.cos(a) * .3, 4.3, z + Math.sin(a) * .3, rq(.1, .5), .022); if (k % 2) icicle(x + Math.cos(a) * .21, 3.78, z + Math.sin(a) * .21, rq(.08, .35), .02); }
      for (const [ox, oz] of [[-.2, 0], [.2, 0], [0, -.2], [0, .2]]) icicle(x + ox, 3.8, z + oz, rr(.1, .4), .025); gp(x, 2, z + .07); COL.push({ x, z, r: .3 }); }
    for (const w of WI) for (const s of [-1, 1]) { const x = s * 6.85; wood.cyl(x, 0, w.z, .13, 8.2, 0x3a2a1c, 7, .8); wood.box(x, 7.4, w.z, .12, .12, 1.8, 0x3a2a1c); for (const o of [-.7, .7]) ice.cyl(x, 7.52, w.z + o, .05, .14, 0x6a8a7a, 6);
      icicle(x, 7.4, w.z - .3, .5); icicle(x, 7.4, w.z + .4, .35); COL.push({ x, z: w.z, r: .3 }); }
    // neighbours out in it: long parkas, tuques, a fur hat, scarves, mittens, boots; a line for soup at the lit house, people and soldiers on Notre-Dame
    const person = (x, z, ry, coat, hat, o = {}) => { const c = Math.cos(ry), sn = Math.sin(ry), P = (lx, lz) => [x + c * lx + sn * lz, z - sn * lx + c * lz], k = o.k || 1, sk = o.skin || 0xe8bc96, sc2 = o.scarf || 0xb82a2a, at = (lx, y, lz) => { const [px, pz] = P(lx * k, lz * k); return [px, y * k, pz]; };
      for (const s2 of [-1, 1]) { let [px, y, pz] = at(s2 * .1, .06, .05); wood.sph(px, y, pz, .17 * k, .13 * k, .28 * k, 0x2a2018, 0, ry, 0, 1); [px, y, pz] = at(s2 * .1, .08, 0); wood.cyl(px, y, pz, .075 * k, .5 * k, 0x23252c, 7); }
      let [px, y, pz] = at(0, .45, 0); wood.cyl(px, y, pz, .28 * k, .72 * k, coat, 12, .82); [px, y, pz] = at(0, 1.27, 0); wood.sph(px, y, pz, .58 * k, .36 * k, .42 * k, coat, 0, ry, 0, 2);
      for (const s2 of [-1, 1]) { const fw = o.reach ? .16 : .06; [px, y, pz] = at(s2 * .3, 1.0, fw); wood.sph(px, y, pz, .15 * k, .55 * k, .17 * k, coat, o.reach ? -.5 : 0, ry, s2 * -.12, 1); [px, y, pz] = at(s2 * .31, .74, fw * 2.2); wood.ball(px, y, pz, .07 * k, o.mitt || 0x3a2a24); }
      [px, y, pz] = at(0, 1.36, 0); wood.cyl(px, y, pz, .17 * k, .12 * k, sc2, 12); [px, y, pz] = at(.08, 1.1, .17); wood.box(px, y, pz, .1 * k, .28 * k, .04 * k, sc2, ry);
      [px, y, pz] = at(0, 1.58, 0); wood.sph(px, y, pz, .27 * k, .3 * k, .27 * k, sk, 0, ry, 0, 1);
      if (hat === 'tuque') { [px, y, pz] = at(0, 1.63, 0); wood.cyl(px, y, pz, .145 * k, .2 * k, o.hc || 0xd8343c, 12, .6); [px, y, pz] = at(0, 1.85, 0); wood.ball(px, y, pz, .055 * k, 0xf4f0e8); [px, y, pz] = at(0, 1.62, 0); wood.cyl(px, y, pz, .15 * k, .05 * k, 0xf4f0e8, 12); }
      else if (hat === 'fur') { [px, y, pz] = at(0, 1.7, 0); wood.sph(px, y, pz, .36 * k, .24 * k, .36 * k, 0x5a3e28, 0, ry, 0, 1); for (const s2 of [-1, 1]) { [px, y, pz] = at(s2 * .15, 1.55, 0); wood.sph(px, y, pz, .08 * k, .2 * k, .16 * k, 0x5a3e28, 0, ry, 0, 1); } }
      else if (hat === 'helmet') { [px, y, pz] = at(0, 1.68, 0); wood.sph(px, y, pz, .36 * k, .2 * k, .4 * k, 0x3a4228, 0, ry, 0, 1); [px, y, pz] = at(0, 1.62, 0); wood.cyl(px, y, pz, .19 * k, .03 * k, 0x3a4228, 12); }
      [px, y, pz] = at(0, 1.72, 0); ice.sph(px, y + (hat === 'fur' ? .1 : hat === 'helmet' ? .04 : .12) * k, pz, .2 * k, .04 * k, .2 * k, SNOW, 0, 0, 0, 1); };
    person(7.5, 1.95, PI / 2, 0x2a3a5a, 'tuque', { hc: 0x2a6ab8, scarf: 0xe8b030 }); person(7.42, 1.2, PI / 2 + .25, 0x6a2a2a, 'fur', { skin: 0xd0a07a }); person(7.55, .55, PI / 2 + .1, 0x3a4a3a, 'tuque', { k: .7, hc: 0xd8343c, scarf: 0x2a6ab8, mitt: 0xd8343c });
    person(-3.6, -45.7, .3, 0x4a3a5a, 'tuque', { hc: 0x1a9a8a }); person(-4.4, -45.5, -.2, 0x7a5a3a, 'fur', { skin: 0xb07a50, scarf: 0x6a2a6a }); person(-11, -34.4, PI / 2, 0x2a2a32, 'tuque', { hc: 0xe8b030, reach: 1 }); wood.box(-10.1, .05, -34.4, 1.1, .08, .45, 0x8a2a20).box(-9.6, .13, -34.4, .06, .14, .45, 0x8a2a20);
    person(9.6, -34.3, -PI / 2, 0x4a5236, 'helmet', { scarf: 0x3a4228, mitt: 0x2a2a20 }); person(14.5, -45.6, 0, 0x4a5236, 'helmet', { scarf: 0x3a4228, mitt: 0x2a2a20 });
    // light baked into the walls: grime low, the upper storeys catching the sky; a little on the wood and the ice
    const bake = (g, y0, y1, lo, hi, n = 0) => { const p = g.attributes.position.array, cc = g.attributes.color.array; for (let i = 0; i < p.length; i += 3) { const h = clamp((p[i + 1] - y0) / (y1 - y0), 0, 1); let k = lo + (hi - lo) * Math.sqrt(h);
        if (n) k *= 1 - n * (.5 + .5 * Math.sin(p[i + 2] * 2.7 + Math.sin(p[i] * 1.3) * 2)) * (1 - h * .7); cc[i] *= k; cc[i + 1] *= k; cc[i + 2] *= k; } return g; };
    B.cwM = S.mat({ vc: true, lit: 0 }); sc.add(cwin.mesh(B.cwM), new THREE.Mesh(bake(stone.geo(), 0, 15, .62, 1.04, .14), M.stone), new THREE.Mesh(bake(ice.geo(), 0, 15, .8, 1.05), M.ice), new THREE.Mesh(bake(wood.geo(), 0, 4, .72, 1.03), M.wood), ground.mesh(M.ground), glow.mesh(M.glow), slick.mesh(M.slick), new THREE.Mesh(bake(brick.geo(), 0, 15, .62, 1.04, .14), M.brick));
    // the wires: overhead (iced, sagging) until they snap; then a cable on the ground, its live end sparking
    for (const w of WI) { const o = LP({ jitter: 0 }); for (const dz of [-.7, .7]) { let px = -6.85, py = 7.55; for (let k = 1; k <= 12; k++) { const u = k / 12, x = lerp(-6.85, 6.85, u), y = 7.55 - Math.sin(u * PI) * 1.1;
          seg(o, px, py, w.z + dz, x, y, w.z + dz, .055, 0xc8dcee, 5, 1); if (k < 12) { o.cyl(x, y - .3, w.z + dz, .022, .3, ICE, 5, .05, PI, 0); gp(x, y - .3, w.z + dz); } px = x; py = y; } }
      w.over = o.mesh(M.ice); sc.add(w.over);
      const g2 = LP({ jitter: 0 }), s = w.s, x0 = s * 6.75; w.pts = []; for (let k = 0; k <= 9; k++) { const u = k / 9; w.pts.push([lerp(x0, -s * 1.2, u), w.z + Math.sin(u * 5 + w.z) * .55 + u * .8]); }
      for (let k = 0; k < 9; k++) seg(g2, w.pts[k][0], .05, w.pts[k][1], w.pts[k + 1][0], .05, w.pts[k + 1][1], .045, 0x16181e, 5, 1);
      seg(g2, s * 6.85, 7.4, w.z - .7, x0, .05, w.z, .045, 0x16181e, 5, 1); w.ground = g2.mesh(M.wood); w.ground.visible = false; sc.add(w.ground); }
    // the glitter
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(GP, 3)); const ph = new Float32Array(GP.length / 3); for (let i = 0; i < ph.length; i++) ph[i] = rn() * 100; gg.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    B.gU = { uT: { value: 0 }, uPx: { value: 1 }, uTorch: { value: new THREE.Vector3() } };
    const gm = new THREE.ShaderMaterial({ vertexShader: GV, fragmentShader: GF, uniforms: B.gU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const pts = new THREE.Points(gg, gm); pts.frustumCulled = false; sc.add(pts);
    // Miko, her lantern, the bundle she carries; the dropped bundles; the lights
    B.miko = mikoMesh(S.mat({ vc: true })); sc.add(B.miko); const bun = LP({ jitter: .1 }); for (const [y, z] of [[0, -.09], [0, .09], [.15, 0]]) bun.cyl(0, y - .42, z, .085, .84, 0x6a4628, 7, 1, 0, PI / 2);
    bun.cyl(-.15, -.01, 0, .2, .05, 0x8a2a20, 8, 1, 0, PI / 2).cyl(.15, -.01, 0, .2, .05, 0x8a2a20, 8, 1, 0, PI / 2); const bg = bun.geo(), bm = S.mat({ vc: true, rough: .7 });
    B.carry = new THREE.Mesh(bg, bm); B.carry.position.set(0, .62, 1.0); B.miko.add(B.carry); for (const d of DROP) { d.m = new THREE.Mesh(bg, bm); d.m.visible = false; sc.add(d.m); }
    const lan = new THREE.Mesh(LP({ jitter: 0 }).box(0, -.08, 0, .1, .14, .1, 0xffffff).geo(), B.lanM = S.mat({ color: 0xffffff, lit: 0 })); lan.position.set(0, .48, .44); lan.userData.noShadow = true; B.miko.add(lan);
    B.torch = new THREE.PointLight(S.lin(0xffc070), 9, 11, 1.6); sc.add(B.torch); B.fireL = new THREE.PointLight(S.lin(0xff8030), 14, 13, 1.7); B.fireL.position.set(1.9, 1.8, 3.6); sc.add(B.fireL);
    B.genL = new THREE.PointLight(S.lin(0xd8e8ff), 10, 10, 1.6); B.genL.position.set(6.2, 1.8, 3); sc.add(B.genL); B.sparkL = new THREE.PointLight(S.lin(0x9ad0ff), 0, 9, 1.6); sc.add(B.sparkL);
    // falling ice: a soft shadow on the ground, then the chunk; the shards
    const shG = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), shT = psGlowTex(), chG = LP({ jitter: .1 }).ball(0, 0, 0, .35, 0xd8ecff).ball(.15, -.2, .05, .22, 0xc8e0f8).cyl(0, -.9, 0, .06, .7, 0xd8ecff, 5, .05).geo();
    for (const h of HZ) { h.sh = new THREE.Mesh(shG, S.mat({ color: 0x000000, map: shT, lit: 0, transparent: true, opacity: 0, depthWrite: false })); h.sh.renderOrder = 2; h.sh.visible = false; sc.add(h.sh);
      h.ice = new THREE.Mesh(chG, M.ice); h.ice.visible = false; sc.add(h.ice); }
    B.shards = new THREE.InstancedMesh(LP({ jitter: 0 }).ball(0, 0, 0, .05, 0xe0f0ff).geo(), M.ice, SH.length); B.shards.frustumCulled = false; sc.add(B.shards);
    B.embers = new THREE.InstancedMesh(new THREE.BoxGeometry(.04, .04, .04), B.emM = S.mat({ color: 0xffffff, add: true }), EM.length); B.embers.frustumCulled = false; sc.add(B.embers); B.emM.color.setRGB(4, 1.6, .4);
    B.sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .035, .1), B.spM = S.mat({ color: 0xffffff, add: true }), SP.length); B.sparks.frustumCulled = false; sc.add(B.sparks); B.spM.color.setRGB(3, 4, 6);
    // the army truck on Notre-Dame: cab, canvas back, headlights and their beams
    B.truck = new THREE.Group(); const tk = LP({ jitter: .05 }), OL = 0x4a5236; tk.box(0, .45, 0, 6.4, .22, 1.3, 0x22261c).box(1.75, .72, 0, 1.3, 1.25, 2.2, OL).box(1.75, 1.97, 0, 1.25, .08, 2.12, OL).box(2.78, .72, 0, .8, .78, 1.9, OL).box(2.78, 1.5, 0, .76, .05, 1.84, 0x424a30)
      .box(3.19, .82, 0, .04, .6, 1.2, 0x1a1c16).box(3.25, .45, 0, .2, .22, 2.3, 0x2a2a24); for (let k = 0; k < 5; k++) tk.box(3.22, .88 + k * .1, 0, .02, .03, 1.1, 0x3a3e30);
      for (const z of [-.5, .5]) tk.box(2.41, 1.1, z, .04, .55, .86, GLASS); tk.box(2.42, 1.08, 0, .06, .6, .1, OL); for (const z of [-1.105, 1.105]) tk.box(1.85, 1.3, z, .8, .45, .02, GLASS); for (const z of [-1, 1]) tk.box(2.55, 1.02, z, 1.0, .06, .42, OL).box(-1.4, 1.02, z * 1.12, 3.0, .05, .22, OL);
      tk.box(-1.3, .67, 0, 4.0, .75, 2.35, 0x4e5438).box(-1.3, 1.42, 0, 4.0, .95, 2.3, 0x5a5e44).sph(-1.3, 2.36, 0, 4.0, .6, 2.32, 0x5a5e44); for (let k = 0; k < 5; k++) for (const z of [-1.17, 1.17]) tk.box(-3.1 + k * .9, 1.42, z, .06, .95, .03, 0x4a4e38);
      tk.box(1.75, 2.05, 0, 1.2, .1, 2.0, SNOW).sph(-1.3, 2.58, 0, 3.6, .2, 1.7, SNOW).box(2.78, 1.52, 0, .7, .06, 1.7, SNOW); tk.box(1.75, 1.05, 1.112, .3, .2, .02, 0xf4f0e8).box(1.67, 1.05, 1.114, .08, .2, .02, 0xd8202a).box(1.83, 1.05, 1.114, .08, .2, .02, 0xd8202a);
      for (const z of [-1, 1]) tk.box(-3.32, .6, z * .9, .04, .12, .2, 0x8a1a1a); tk.cyl(.85, .5, 1.2, .42, .2, 0x16161a, 14, 1, PI / 2, 0);
      for (const x of [2.45, -.6, -2.4]) for (const z of [-1.1, 1.1]) { tk.cyl(x, .45 - .16, z, .45, .32, 0x16161a, 16, 1, PI / 2, 0); tk.cyl(x, .45 - .17, z + Math.sign(z) * .005, .2, .34, 0x3a4028, 10, 1, PI / 2, 0); }
    B.truck.add(tk.mesh(M.wood)); const hl = LP({ jitter: 0 }).box(3.22, .95, -.75, .05, .2, .26, 0xffffff).box(3.22, .95, .75, .05, .2, .26, 0xffffff).geo(), hlm = S.mat({ color: 0xffffff, lit: 0 }); hlm.color.setRGB(3, 2.8, 2.3); B.truck.add(new THREE.Mesh(hl, hlm));
    const beamM = S.mat({ color: 0xffffff, add: true, transparent: true, opacity: .03, side: THREE.DoubleSide }), bgeo = new THREE.ConeGeometry(2.2, 12, 14, 1, true).translate(0, -6, 0).rotateZ(PI / 2);
    for (const z of [-.8, .8]) { const b2 = new THREE.Mesh(bgeo, beamM); b2.position.set(3.25, 1.05, z * .94); b2.userData.noShadow = true; B.truck.add(b2); } B.truckL = new THREE.PointLight(S.lin(0xfff0d0), 0, 16, 1.4); sc.add(B.truckL); B.truck.visible = false; sc.add(B.truck);
    for (const m of [B.truck, B.miko]) m.traverse(o => { if (o.material && o.material.transparent) o.userData.noShadow = true; });
  }

  // ---------------------------------------------------------------- the round
  function reset() { Object.assign(st, { x: 0, z: 4.6, vx: 0, vz: 0, a: PI, carry: false, lives: 3, inv: 0, t: 0, clock: 0, del: 0, lost: 0, spawn: 3, ban: 2.6, over: 0, overK: '', puff: .5, flash: 0, flashT: 7, truck: -1, truckT: 5, hurtT: 0, msg: '', msgT: 0, dawn: 0, end: 0, cx: 0, cz: 13 });
    for (const h of homes) { h.warm = R(.42, .85); h.lost = false; h.rate = 1 / R(70, 100); } for (const h of HZ) { h.st = 0; if (h.sh) { h.sh.visible = h.ice.visible = false; } }
    for (const w of WI) { w.down = false; w.cr = 0; if (w.over) { w.over.visible = true; w.ground.visible = false; } } for (const p of [...SH, ...EM, ...SP, ...PUFF]) p.l = 0; for (const d of DROP) { d.on = false; if (d.m) d.m.visible = false; } }
  const sfx = K.sfx;
  function hurt(why) { if (st.inv > 0 || st.over) return; st.lives--; st.inv = 1.8; st.hurtT = .7; K.shake = .35; SFX.hit(); if (st.carry) { st.carry = false; drop(st.x + Math.sin(st.a) * .6, st.z + Math.cos(st.a) * .6); }
    const k = Math.hypot(st.vx, st.vz) || 1; st.vx = -st.vx / k * 2; st.vz = -st.vz / k * 2; say(why); if (st.lives <= 0) finish(false, 'falls'); }
  function drop(x, z) { for (const d of DROP) if (!d.on) { d.on = true; d.x = clamp(x, -7.4, 7.4); d.z = clamp(z, -30, 28.6); d.a = R(0, 3); return; } }
  const say = s => { st.msg = s; st.msgT = 3.2; };
  function finish(win, why) { if (st.over) return; st.over = win ? 1 : 2; st.overK = why; st.end = win ? 4.2 : 2.4; st.title = win ? 'Dawn' : why === 'cold' ? 'The stoves went out' : 'Too many falls'; sfx.loop('vwind', null); sfx.loop('vgen', null); sfx.music.stop();
    if (win) { const warm = homes.filter(h => !h.lost).length, b = warm * 100; st.score += b; float(LW / 2, 92, warm + ' HOMES WARM  +' + b); SFX.level(); sfx.chordR('vbow', [45, 52, 57], { v: .035, fb: () => sfx.chord([57, 64, 69, 73, 76], 3.5, .03, 0, 'sine', .6) }); } }
  function press(k) { if (k !== 'Space' || st.over) return;
    if (st.carry) { let best = null, bd = 2.1; for (const h of homes) { if (h.lost) continue; const d = Math.hypot(st.x - h.fx, st.z - h.z); if (d < bd) { bd = d; best = h; } }
      if (best && best.warm < .97) { best.warm = 1; st.carry = false; st.del++; st.score += 10; float(LW / 2, 84, best.name + '  +10'); sfx.chordR('vibes', [64, 67, 71], { v: .03, fb: () => sfx.chord([64, 67, 71], .9, .035, 0, 'sine', .02) }); sfx.play('verglas/thud', { vol: .3, rate: 1.1, fb: () => sfx.tone(180, .12, 'triangle', .06) }); return; }
      st.carry = false; drop(st.x + Math.sin(st.a) * .7, st.z + Math.cos(st.a) * .7); sfx.play('verglas/thud', { vol: .4, fb: () => sfx.tone(120, .14, 'triangle', .07) }); return; }
    for (const d of DROP) if (d.on && Math.hypot(st.x - d.x, st.z - d.z) < 1.3) { d.on = false; st.carry = true; sfx.play('verglas/thud', { vol: .22, rate: 1.35, fb: () => { sfx.tone(150, .1, 'triangle', .07); sfx.tone(220, .08, 'triangle', .05, .07); } }); return; }
    if (Math.hypot(st.x, st.z - 2.2) < 2.5) { st.carry = true; sfx.play('verglas/chop', { vol: .4, rate: K.R(.95, 1.1), fb: () => { sfx.tone(140, .1, 'triangle', .07); sfx.tone(210, .08, 'triangle', .05, .07); sfx.noise(.12, 600, .04); } }); return; }
    SFX.bark(); }
  function spawnIce() { for (const h of HZ) if (!h.st) { let x, z; const r = Math.random();
      if (r < .62) { x = st.x + st.vx * .9 + R(-2.2, 2.2); z = st.z + st.vz * .9 + R(-2.4, 1.6); }
      else if (r < .85) { const s = Math.random() < .5 ? -1 : 1; x = s * R(5.4, 7.4); z = R(-30, 28); }
      else { const w = COL[4 + ((Math.random() * (COL.length - 4)) | 0)]; x = w.x + R(-1.2, 1.2); z = w.z + R(-1.2, 1.2); }
      h.x = clamp(x, -7.5, 7.5); h.z = clamp(z, -30.5, 29); h.st = 1; h.t = 0; h.T = R(1.25, 1.6) - st.clock * .25; h.sh.visible = true; sfx.play('shared/crack', { vol: .1, rate: R(1.3, 1.7), fb: () => sfx.noise(.25, R(900, 1500), .02, 0, 'bandpass', 3) }); return; } }/* (ice cracking: BigSoundBank, CC0) */
  function shatter(x, z) { K.shake = Math.max(K.shake, .12); const d = Math.hypot(st.x - x, st.z - z);
    sfx.play('verglas/shatter', { vol: .55 * clamp(1.3 - d / 14, .25, 1), rate: R(.9, 1.12), pan: clamp((x - st.x) / 8, -.7, .7), fb: () => { sfx.noise(.35, 3200, .09, 0, 'highpass', .7); for (let i = 0; i < 4; i++) sfx.tone(R(2400, 4800), R(.1, .3), 'sine', .02, i * .03); } });
    let n = 16; for (const p of SH) if (p.l <= 0 && n-- > 0) { const a = R(0, 6.28), v = R(1, 3.4); p.l = R(.5, 1.1); p.x = x; p.y = .2; p.z = z; p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = R(1.5, 4); p.r = R(.5, 1.4); }
    if (Math.hypot(st.x - x, st.z - z) < .95) hurt('Ice from the cornice'); }

  const game = { get overTitle() { return st.title; }, set overTitle(v) { st.title = v; }, get score() { return st.score; }, set score(v) { st.score = v; }, get lives() { return st.lives; }, set lives(v) { },
    init() { if (!S) build(); reset(); st.score = 0; sfx.preload(['verglas/music', 'verglas/shatter', 'verglas/chop', 'verglas/thud', 'verglas/gen', 'shared/wind', 'shared/ice', 'shared/crack', 'shared/thunder', 'shared/truck', 'verglas/skid', 'verglas/tink', 'verglas/arc', 'vbow', 'vibes']);/* (CC0: a snowfall piano, the wind, ice and wood) */
      sfx.music.play('verglas/music', { vol: .6, fb: SONG }); sfx.loop('shared/wind', { id: 'vwind', vol: .32, xf: 1.2, fb: { noise: true, filter: 420, vol: .022 } }); },
    press,
    step(dt) { st.t += dt; st.ban -= dt; st.msgT -= dt; st.inv = Math.max(0, st.inv - dt); st.hurtT = Math.max(0, st.hurtT - dt); B.gU.uT.value += dt;
      for (const p of SH) if (p.l > 0) { p.l -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .03) { p.y = .03; p.vy *= -.3; p.vx *= .6; p.vz *= .6; } }
      for (const p of SP) if (p.l > 0) { p.l -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .03) { p.y = .03; p.vy *= -.4; } }
      for (const p of PUFF) if (p.l > 0) { p.l -= dt; p.y += .35 * dt; p.x += .12 * dt; }
      if (!st.over) sfx.music.play('verglas/music', { vol: .6, fb: SONG });
      if (st.over) { if ((st.end -= dt) <= 0) return K.end(); if (st.over === 1) st.dawn = Math.min(1, st.dawn + dt * .5); return; }
      st.clock = Math.min(1, st.t / NIGHT); if (st.clock >= 1) return finish(true, 'dawn');
      // homes cool (colder towards dawn)
      const cold = .85 + st.clock * .55; for (const h of homes) { if (h.lost) continue; h.warm -= h.rate * cold * dt; if (h.warm <= 0) { h.warm = 0; h.lost = true; st.lost++; say('The ' + h.name + ' family left for the shelter'); sfx.chordR('vbow', [50, 53, 57], { v: .03, fb: () => sfx.chord([50, 53, 57], 1.6, .03, 0, 'triangle', .1) }); if (st.lost >= 4) return finish(false, 'cold'); } }
      // Miko on the ice: she pushes, she slides
      let ix = K.hx(), iz = K.hy(); const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; } const hurtK = st.hurtT > 0 ? 0 : 1;
      let slick = 1; for (const [x, z, a, b] of B.black) { const u = (st.x - x) / a, v = (st.z - z) / b; if (u * u + v * v < 1) slick = .25; }
      const acc = (st.carry ? 7.5 : 9.5) * (slick < 1 ? .55 : 1) * hurtK; st.vx += ix * acc * dt; st.vz += iz * acc * dt;
      const fr = Math.exp(-(il ? 1.1 : 1.6) * slick * dt); st.vx *= fr; st.vz *= fr; const sp = Math.hypot(st.vx, st.vz), top = st.carry ? 3.9 : 4.8; if (sp > top) { st.vx *= top / sp; st.vz *= top / sp; }
      if (il && sp > 2.2 && (st.vx * ix + st.vz * iz) / sp < -.3) { st.skid += dt; if (st.skid > .12) { st.skid = 0; sfx.play('verglas/skid', { vol: .14, rate: R(.8, 1), gap: .6, fb: () => sfx.noise(.18, 700, .03, 0, 'bandpass', 1.5) }); } }
      st.x += st.vx * dt; st.z += st.vz * dt;
      if (Math.abs(st.x) > 7.55) { st.x = Math.sign(st.x) * 7.55; st.vx *= -.35; } if (st.z < -30.8) { st.z = -30.8; st.vz *= -.35; } if (st.z > 28.8) { st.z = 28.8; st.vz *= -.35; }
      for (const o of COL) { const dx = st.x - o.x, dz = st.z - o.z, d = Math.hypot(dx, dz), r = o.r + .35; if (d < r && d > 1e-4) { st.x = o.x + dx / d * r; st.z = o.z + dz / d * r; const vn = (st.vx * dx + st.vz * dz) / d; if (vn < 0) { st.vx -= dx / d * vn * 1.3; st.vz -= dz / d * vn * 1.3; } } }
      if (sp > .25 && il) { const ta = Math.atan2(st.vx + ix * .5, st.vz + iz * .5); let da = ta - st.a; da = Math.atan2(Math.sin(da), Math.cos(da)); st.a += da * Math.min(1, dt * 9); }
      st.step += sp * dt * (il ? 2.2 : .4); if (st.step > 1) { st.step = 0; sfx.play('shared/ice', { vol: .13, rate: R(.95, 1.1), gap: .24, fb: () => sfx.step(.012, true) }); if (Math.random() < .3) sfx.play('verglas/tink', { vol: .05, rate: R(1.1, 1.5), fb: () => sfx.tone(R(2600, 3600), .05, 'sine', .006) }); }
      // breath, clinks, the brazier, the generator's hum when near
      if ((st.puff -= dt) <= 0) { st.puff = R(.9, 1.3); for (const p of PUFF) if (p.l <= 0) { p.l = 1.3; p.x = st.x + Math.sin(st.a) * .95; p.y = .8; p.z = st.z + Math.cos(st.a) * .95; break; } }
      if ((st.clink -= dt) <= 0) { st.clink = R(.25, 1.4); const n = 1 + ((Math.random() * 3) | 0); for (let i = 0; i < n; i++) { const at = i * R(.04, .12); sfx.play('verglas/tink', { vol: .06, rate: R(.9, 1.6), pan: R(-.6, .6), at, fb: () => sfx.tone(R(2200, 4200), R(.2, .5), 'sine', .009, at) }); } }/* (ice in a glass: BigSoundBank, CC0) */
      for (const p of EM) if (p.l > 0) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx += R(-1, 1) * dt; } else if (Math.random() < dt * 9) { p.l = R(.8, 1.6); p.x = 1.9 + R(-.2, .2); p.y = 1.1; p.z = 3.6 + R(-.2, .2); p.vx = R(-.2, .2); p.vy = R(.8, 1.6); p.vz = R(-.2, .2); }
      const gd = Math.hypot(st.x - 6.5, st.z - 4); if (gd < 7 && !st.gen) { st.gen = true; sfx.loop('verglas/gen', { id: 'vgen', vol: .22, xf: .4, fb: { note: 31, type: 'sawtooth', vol: .014, filter: 240 } }); } else if (gd > 8.5 && st.gen) { st.gen = false; sfx.loop('vgen', null); }
      // ice from the cornices: faster towards dawn
      if ((st.spawn -= dt) <= 0) { st.spawn = lerp(2.6, 1.05, st.clock) * R(.7, 1.25); spawnIce(); }
      for (const h of HZ) { if (h.st === 1) { h.t += dt; if (h.t >= h.T) { h.st = 2; h.y = 11; h.vy = -4; h.ice.visible = true; } }
        else if (h.st === 2) { h.vy -= 26 * dt; h.y += h.vy * dt; if (h.y <= .2) { h.st = 0; h.ice.visible = false; h.sh.visible = false; shatter(h.x, h.z); } } }
      // the wires snap one by one; a snapped one lies sparking, on and off
      for (const w of WI) { if (!w.down) { if (st.clock >= w.at) { w.down = true; w.ph = 0; w.over.visible = false; w.ground.visible = true; st.flash = 1.2; K.shake = .3; sfx.play('verglas/arc', { vol: .45, fb: () => { sfx.noise(.5, 2000, .1); sfx.tone(60, .9, 'sawtooth', .05, 0, 40); } }); say('A line came down'); }/* (welding arcs: BigSoundBank, CC0) */ continue; }
        w.ph = (w.ph + dt) % 3.2; const on = w.ph < 1.3, warn = w.ph > 2.8; const e = w.pts[w.pts.length - 1];
        if (on || warn) { w.cr -= dt; if (w.cr <= 0) { w.cr = on ? R(.03, .09) : R(.1, .2); sfx.play('verglas/arc', { vol: on ? .14 : .05, rate: R(.9, 1.3), gap: .9, fb: () => sfx.noise(.06, R(3000, 6000), on ? .04 : .015, 0, 'highpass', .8) });
            let n = on ? 4 : 1; for (const p of SP) if (p.l <= 0 && n-- > 0) { p.l = R(.2, .6); p.x = e[0]; p.y = .1; p.z = e[1]; const a = R(0, 6.28), v = R(1, 4); p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = R(1, 3.5); } } }
        if (on) for (let k = 0; k < w.pts.length - 1; k++) { const [ax, az] = w.pts[k], [bx, bz] = w.pts[k + 1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez, u = clamp(((st.x - ax) * ex + (st.z - az) * ez) / L2, 0, 1);
          if (Math.hypot(st.x - ax - ex * u, st.z - az - ez * u) < .55) { hurt('A live wire'); break; } } }
      // the sky flashes blue-green: transformers blowing out across the city
      st.flash = Math.max(0, st.flash - dt * 1.6); if ((st.flashT -= dt) <= 0) { st.flashT = R(9, 18); st.flash = 1; sfx.play('shared/thunder', { vol: .45, rate: R(.85, 1.05), at: .4, fb: () => sfx.noise(1.6, 110, .07, .4, 'lowpass', .7) }); }/* (thunder: BigSoundBank, CC0) */
      // army trucks on Notre-Dame
      if (st.truck < 0) { if ((st.truckT -= dt) <= 0) { st.truck = 0; const h = sfx.play('shared/truck', { vol: .3, rate: .85, fb: () => { sfx.noise(5, 90, .05, 0, 'lowpass', 1); sfx.tone(48, 5, 'sawtooth', .03, 0, 44); } }); if (h) setTimeout(() => h.stop(1.5), 3800); } } else { st.truck += dt; if (st.truck > 10) { st.truck = -1; st.truckT = R(22, 32); } }
      // the bundles Miko drops; the warnings for homes nearly out
      if (st.ban <= 0 && Math.random() < dt * .1) { const h = homes.find(x => !x.lost && x.warm < .18); if (h && st.msgT < 0) say('The ' + h.name + ' stove is nearly out'); } },
    draw() { if (!S) return; drawScene(); hud(); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!S) { build(); reset(); } st.t += dt * .3; B.gU.uT.value += dt; st.truckT = 99; st.dawn = 0;
      for (const p of EM) if (p.l > 0) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } else if (Math.random() < dt * 9) { p.l = R(.8, 1.6); p.x = 1.9; p.y = 1.1; p.z = 3.6; p.vx = R(-.2, .2); p.vy = R(.8, 1.6); p.vz = R(-.2, .2); }
      st.x = 1.2; st.z = 5.2; st.a = 2.6; st.vx = st.vz = 0; const k = (K.t * .03) % 1; st.cx = Math.sin(K.t * .1) * 1.5 + 2; st.cz = lerp(16, -2, .5 + .5 * Math.sin(K.t * .08)); drawScene(true); rainFx(); },
    exit() { sfx.loop('vwind', null); sfx.loop('vgen', null); sfx.music.stop(); st.gen = false; if (S) { S.free(); S = null; B = null; } for (const h of homes) { h.win = h.flame = null; } for (const h of HZ) h.sh = h.ice = null; for (const w of WI) w.over = w.ground = null; for (const d of DROP) d.m = null; } };

  // ---------------------------------------------------------------- the picture
  function drawScene(attract = false) { const t = K.t, dawn = st.dawn;
    // Miko
    const m = B.miko; m.position.set(st.x, Math.abs(st.x) > 6.95 ? .12 : 0, st.z); m.rotation.y = st.a; const sp = Math.hypot(st.vx, st.vz); m.gait(t * 11, Math.min(1, sp / 3) * (Math.abs(K.hx()) + Math.abs(K.hy()) ? 1 : .25));
    m.rotation.z = st.hurtT > 0 ? Math.sin(st.hurtT * 20) * .25 : 0; m.visible = !(st.inv > 0 && ((t * 14) | 0) % 2 && !attract); B.carry.visible = st.carry;
    B.lanM.color.setRGB(5, 3.4, 1.6); B.torch.position.set(st.x + Math.sin(st.a) * .4, 1.5, st.z + Math.cos(st.a) * .4); B.torch.intensity = 9 * (1 - dawn * .6) * (.95 + Math.sin(t * 13) * .03);
    B.gU.uTorch.value.copy(B.torch.position); B.gU.uPx.value = K.c.canvas.height / 432;
    for (const d of DROP) { d.m.visible = d.on; if (d.on) { d.m.position.set(d.x, .1, d.z); d.m.rotation.set(0, d.a, 0); } }
    // fire, homes, generator
    const fl = .8 + Math.sin(t * 17) * .12 + Math.sin(t * 31) * .08; B.fireM.color.setRGB(4.5 * fl, 1.8 * fl, .45); B.flames[0].scale.set(1, fl * 1.2, 1); B.flames[1].scale.set(.8, (1.6 - fl) * 1.1, .8); B.fireL.intensity = 14 * fl;
    for (let i = 0; i < EM.length; i++) { const p = EM[i]; if (p.l > 0) { dm.position.set(p.x, p.y, p.z); dm.rotation.set(p.l * 3, p.l * 2, 0); dm.scale.setScalar(Math.min(1, p.l)); dm.updateMatrix(); B.embers.setMatrixAt(i, dm.matrix); } else B.embers.setMatrixAt(i, hide); } B.embers.instanceMatrix.needsUpdate = true;
    for (const h of homes) { const wm = h.win.material, cf = .75 + Math.sin(t * 9 + h.z) * .15 + Math.sin(t * 23 + h.z * 3) * .1;
      if (h.lost) { wm.color.setRGB(.004, .006, .012); h.flame.visible = false; }
      else if (h.warm < .55) { const lo = h.warm < .2 ? (.5 + .5 * Math.sin(t * 8)) : 1; wm.color.setRGB(.05 * cf * lo, .025 * cf * lo, .01); h.flame.visible = true; }
      else { const k = .25 + h.warm * .35; wm.color.setRGB(k * 1.1 * cf, k * .45 * cf, k * .12); h.flame.visible = false; } }
    B.flM.color.setRGB(5 * fl, 2.6 * fl, .8); const cw = 2.4 + Math.sin(t * 7) * .15 + Math.sin(t * 19) * .1; B.cwM.color.setRGB(cw, cw, cw); B.genL.intensity = 10 + Math.sin(t * 50) * .4;
    // hazards, shards, sparks, wires
    for (const h of HZ) { if (h.st === 1) { const k = h.t / h.T; h.sh.position.set(h.x, .03, h.z); h.sh.scale.setScalar(.35 + k * .75); h.sh.material.opacity = .25 + k * .6; }
      if (h.st === 2) { h.sh.material.opacity = .9; h.ice.position.set(h.x, h.y, h.z); h.ice.rotation.y = h.y; } }
    for (let i = 0; i < SH.length; i++) { const p = SH[i]; if (p.l > 0) { dm.position.set(p.x, p.y, p.z); dm.rotation.set(p.l * 9, p.l * 7, 0); dm.scale.set(p.r, p.r * .6, p.r * 1.3); dm.updateMatrix(); B.shards.setMatrixAt(i, dm.matrix); } else B.shards.setMatrixAt(i, hide); } B.shards.instanceMatrix.needsUpdate = true;
    let spk = 0; for (let i = 0; i < SP.length; i++) { const p = SP[i]; if (p.l > 0) { spk++; dm.position.set(p.x, p.y, p.z); dm.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); dm.scale.setScalar(1); dm.updateMatrix(); B.sparks.setMatrixAt(i, dm.matrix); } else B.sparks.setMatrixAt(i, hide); } B.sparks.instanceMatrix.needsUpdate = true;
    let lw = null; for (const w of WI) if (w.down && w.ph < 1.3) lw = w; if (lw) { const e = lw.pts[lw.pts.length - 1]; B.sparkL.position.set(e[0], .6, e[1]); B.sparkL.intensity = (spk ? 8 : 0) * (.4 + Math.random() * .8); } else B.sparkL.intensity = 0;
    // the truck
    if (st.truck >= 0) { B.truck.visible = true; const x = -42 + st.truck * 8.4; B.truck.position.set(x, 0, -39.5); B.truckL.position.set(x + 5, 1.6, -38); B.truckL.intensity = 30; } else { B.truck.visible = false; B.truckL.intensity = 0; }
    // the sky: flashes, the red lights, dawn
    const f = st.flash; B.flashM.color.setRGB(f * .25, f * 1.1, f * .9); S.fog.color.copy(S.lin(0x0b1224)).lerp(S.lin(0x2a6070), f * .35); B.redM.color.setRGB(((t * .8) % 1) < .5 ? 3 : .4, 0, 0);
    S.hemi.intensity = .55 + f * .5 + dawn * .9;
    if (dawn > 0) { S.fog.color.lerp(S.lin(0x6a6a88), dawn * .7); const k2 = (dawn * 6 | 0); if (k2 !== B.skyK) { B.skyK = k2; const q = k2 / 6; S.setSky(lerpHex(0x0d1530, 0x3a4a78, q), lerpHex(0x1a2644, 0xc08a90, q), lerpHex(0x0b1224, 0x6a6a88, q)); } }
    else if (B.skyK) { B.skyK = 0; S.setSky(0x0d1530, 0x1a2644, 0x0b1224); }
    // the camera: behind and above, easing after her; looking north to the column and City Hall
    if (!attract) { st.cx = lerp(st.cx, st.x * .5, Math.min(1, K.dt * 3)); st.cz = lerp(st.cz, st.z + 7.6, Math.min(1, K.dt * 3)); }
    const up = st.over === 1 ? (1 - st.end / 4.2) * 4 : 0; S.cam.position.set(st.cx, 4.7 + up + (attract ? 1.5 : 0), st.cz + up * .4); S.cam.lookAt(st.cx * 1.4, 1.2 + up * .45 + (attract ? .8 : 0), st.cz - 13.6 - up * 3);
    S.draw(K); }
  const _ca = new THREE.Color(), _cb = new THREE.Color(); function lerpHex(a, b, k) { return _ca.set(a).lerp(_cb.set(b), k).getHex(); }
  function proj(x, y, z, out) { v3.set(x, y, z).project(S.cam); out[0] = (v3.x * .5 + .5) * LW; out[1] = (-v3.y * .5 + .5) * LH; out[2] = v3.z; return out; }
  const P2 = [0, 0, 0]; let frost = null;
  function rainFx() { c.strokeStyle = 'rgba(200,220,255,.22)'; c.lineWidth = .5; c.beginPath(); for (const r of RAIN) { const y = (r[1] + K.t * 260 * r[2]) % (LH + 20) - 10, x = (r[0] - y * .18 + LW) % LW; c.moveTo(x, y); c.lineTo(x - 1.6 * r[2], y + 8 * r[2]); } c.stroke();
    if (!frost) { frost = c.createRadialGradient(LW / 2, LH / 2, LH * .45, LW / 2, LH / 2, LW * .62); frost.addColorStop(0, 'rgba(200,225,255,0)'); frost.addColorStop(1, 'rgba(200,225,255,.13)'); } c.fillStyle = frost; c.fillRect(0, 0, LW, LH); }
  function hud() { const t = K.t;
    // breath fog
    for (const p of PUFF) if (p.l > 0) { proj(p.x, p.y, p.z, P2); if (P2[2] < 1) { const k = p.l / 1.3; K.glow(P2[0], P2[1], 4 + (1 - k) * 9, k * .35, 1); } }
    // warmth over each door (names when near), and a mark at the bottom for a home behind the camera that is nearly out
    for (const h of homes) { proj(h.s * 7.7, 3.35, h.z, P2); const on = P2[2] < 1 && P2[0] > -10 && P2[0] < LW + 10 && P2[1] > 16 && P2[1] < LH;
      if (on) { const x = P2[0], y = P2[1], d = Math.hypot(st.x - h.fx, st.z - h.z), w = 16;
        if (h.lost) { K.caps('SHELTER', x, y, 4.2, 'rgba(243,234,216,.35)', 1, 1); continue; }
        const col = h.warm < .2 ? (K.blink(4) ? '#ff5a4a' : '#8a2a22') : h.warm < .45 ? '#f0903a' : '#e8b664'; K.rect(x - w / 2 - .5, y - .5, w + 1, 3, 'rgba(8,10,22,.7)'); K.rect(x - w / 2, y, w * h.warm, 2, col);
        if (d < 5.5) K.caps(h.name, x, y - 3, 4.4, d < 2.1 ? '#f3ead8' : 'rgba(243,234,216,.6)', 1, 1); }
      else if (!h.lost && h.warm < .3 && !st.over) { const x = clamp(LW / 2 + h.s * 120 + (h.z - st.z) * 2, 20, LW - 20), y = LH - 24; c.globalAlpha = K.blink(3) ? 1 : .5;
        c.fillStyle = '#f0903a'; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.lineTo(x, y + 5); c.fill(); K.caps(h.name, x, y - 3, 4.4, '#f0903a', 1, 1); c.globalAlpha = 1; } }
    rainFx();
    // the head-up line, the prompt, the lore
    { const hm = 22 * 60 + st.clock * (8.75 * 60), hh = ((hm / 60) | 0) % 24, mm = (hm | 0) % 60; K.hud(st.score, (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm, st.lives, K.hs.verglas); }
    const warm = homes.filter(h => !h.lost).length; if (!st.over) K.caps(warm + ' / 8 WARM', 8, LH - 8, 5.5, 'rgba(243,234,216,.75)', 0, 2); if (st.carry && !st.over) K.caps('WOOD', LW - 8, LH - 8, 5.5, '#e8b664', 2, 2);
    if (!st.over) { let pr = ''; if (st.carry) { for (const h of homes) if (!h.lost && Math.hypot(st.x - h.fx, st.z - h.z) < 2.1) pr = 'SPACE  GIVE'; } else if (Math.hypot(st.x, st.z - 2.2) < 2.5 || DROP.some(d => d.on && Math.hypot(st.x - d.x, st.z - d.z) < 1.3)) pr = 'SPACE  TAKE';
      if (pr) K.caps(pr, LW / 2, LH - 8, 5.5, '#f3ead8', 1, 2); }
    let lore = ''; if (!st.over) for (const [at, s] of LORE) if (st.t > at && st.t < at + 6) { lore = s; c.globalAlpha = clamp(Math.min(st.t - at, at + 6 - st.t), 0, 1); }
    if (st.msgT > 0 && !st.over) { c.globalAlpha = clamp(st.msgT, 0, 1); K.serif(st.msg, LW / 2, 34, 9, '#f3ead8', 1); c.globalAlpha = 1; }
    else if (lore) { K.serif(lore, LW / 2, 34, 9, 'rgba(243,234,216,.8)', 1); } c.globalAlpha = 1;
    K.banner('Place Jacques-Cartier', st.ban, 'JANUARY 1998');
    if (st.over) { const line = st.over === 1 ? 'Neighbours took each other in. Some homes stayed dark for weeks.' : st.overK === 'cold' ? '1.4 million homes in Québec lost power that January.' : 'About a thousand steel pylons fell under the ice that week.';
      const a = clamp(((st.over === 1 ? 4.2 : 2.4) - st.end) * 1.2, 0, 1); c.globalAlpha = a; c.fillStyle = 'rgba(6,8,18,.55)'; c.fillRect(0, LH - 40, LW, 30); K.serif(line, LW / 2, LH - 21, 8.5, '#f3ead8', 1); c.globalAlpha = 1;
      if (st.over === 1 && st.end > 0) K.banner('Dawn', Math.min(2.2, 4.2 - st.end + .3), 'THE NIGHT IS OVER'); } }
  return game; }
