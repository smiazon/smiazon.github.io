// ============================================================================
//  The Big O (Fanal, modern look): a winter night at the Olympic Stadium. The ring around it has frozen; Miko skates it while the
//  synth plays. A path of light runs ahead on the ice with a bead on every beat: stay on it and each bead plays a note and scores,
//  a long run of them raises the multiplier, the beads on its curves count double. Cracks cross the ice: SPACE jumps them. The
//  leaning tower lights up, band by band, as the score climbs; light it all before the song ends. Arrows steer.
// ============================================================================
import { stage, LP, mikoMesh, psGlowTex, psTex, THREE } from './ps1.js';
import { lin } from './gfx.js';

const RC = 72, HW = 13.4, V = 13, BPM = 100, BEAT = 60 / BPM, TIME = 118, TARGET = 4800, NB = 28;
const LORE = ['1976. The Summer Games came to Montréal', 'They called it the Big O, for the ring of its roof', 'The tower and the roof came eleven years late',
  'The Big Owe: the debt was paid off in 2006', 'Its tower leans 45 degrees, the tallest of its kind'];
const SONG = { bpm: BPM, swing: 0, lp: 3000, vol: .6, chords: [[45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]],
  pad: .016, bass: 'x.x.x.x.x.x.x.x.', bassV: .07, arp: 'x.xx.xx.x.xx.xx.', arpV: .012, arpType: 'sawtooth', drums: { k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' } };

export function bigo(K) { const { c, LW, LH, clamp, lerp, R, RI } = K;
  let S = null, ready = false, dog, skates, rib, ribG, trail, trailG, beads, cracks = [], bands, snow, refl, flood = [], towerTop, roofGlow;
  const KEYS = [], KS = 12;/* the path's lateral keys every KS m */
  const st = { s: 0, x: 0, h: 0, air: 0, lives: 3, chain: 0, mult: 1, time: 0, phase: 'play', pt: 0, bead: 0, lab: '', labT: 0, off: 0, lit: 0, lore: -1, loreT: 0, cam: new THREE.Vector3(), look: new THREE.Vector3(), roll: 0, crackI: 0, bump: 0, hist: [] };
  const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc3 = new THREE.Vector3(), col = new THREE.Color();
  // ---------------------------------------------------------------- the path: smooth lateral keys (Catmull-Rom), a new one each run
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function makePath() { KEYS.length = 0; let x = 0; for (let i = 0; i < 220; i++) { const mode = (i / 10 | 0) % 4; let nx;
      if (i < 3) nx = 0; else if (mode === 0) nx = (i % 2 ? 1 : -1) * (4 + rnd() * 4); else if (mode === 1) nx = clamp(x + (rnd() - .5) * 9, -9, 9); else if (mode === 2) nx = Math.sin(i * .9) * 8.5; else nx = (i % 4 < 2 ? 1 : -1) * 7 * rnd() + (rnd() - .5) * 3;
      x = clamp(nx, -9.5, 9.5); KEYS.push(x); } }
  const pathX = s => { const f = Math.max(0, s) / KS, i = f | 0, t = f - i, p0 = KEYS[Math.max(0, i - 1)] || 0, p1 = KEYS[i] || 0, p2 = KEYS[i + 1] || 0, p3 = KEYS[i + 2] || 0;
    return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); };
  const curveAt = s => Math.abs(pathX(s + 2) - 2 * pathX(s) + pathX(s - 2));
  // the ring: s along it, x across (+ outward)
  const ring = (s, x, y, out) => { const a = s / RC, r = RC + x; return out.set(Math.cos(a) * r, y, Math.sin(a) * r); };
  const CR = []; function makeCracks() { CR.length = 0; for (let s = 150; s < V * TIME + 60; s += 70 + rnd() * 60) CR.push({ s, hit: false }); }
  // ---------------------------------------------------------------- textures
  function iceTex() { const o = document.createElement('canvas'); o.width = o.height = 512; const g = o.getContext('2d'); g.fillStyle = '#c8dcec'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(255,255,255,${.05 + Math.random() * .12})`; g.lineWidth = .5 + Math.random(); g.beginPath(); const x = Math.random() * 512, y = Math.random() * 512, a = Math.random() * 6.28, l = 20 + Math.random() * 120; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .4) * l * .5, y + Math.sin(a + .4) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(160,190,215,${Math.random() * .12})`; g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 60, 8 + Math.random() * 20, Math.random() * 3, 0, 6.28); g.fill(); }
    const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
  function roofTex() { const o = document.createElement('canvas'); o.width = o.height = 256; const g = o.getContext('2d'); g.fillStyle = '#e8dccc'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,100,80,.25)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(i / 26 * 6.28) * 200, 128 + Math.sin(i / 26 * 6.28) * 200); g.stroke(); } for (let r = 30; r < 180; r += 26) { g.beginPath(); g.arc(128, 128, r, 0, 6.28); g.stroke(); }
    const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; return t; }
  // board-marked concrete: the planks' seams and tone, tie holes, streaks of melt down the face, a grain
  function concTex() { const o = document.createElement('canvas'); o.width = o.height = 256; const g = o.getContext('2d'); let sd = 76; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 256; y += 16) { const v = 206 + rn() * 26 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(0, y, 256, 16); g.fillStyle = 'rgba(50,46,42,.3)'; g.fillRect(0, y, 256, 1); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, y + 1, 256, 1);
      for (let x = (y / 16 % 2) * 48 + rn() * 20; x < 256; x += 96) { g.fillStyle = 'rgba(50,46,42,.2)'; g.fillRect(x, y, 1, 16); } }
    for (let y = 8; y < 256; y += 32) for (let x = 16; x < 256; x += 32) { g.fillStyle = 'rgba(40,36,34,.45)'; g.beginPath(); g.arc(x, y, 1.4, 0, 6.2832); g.fill(); }
    for (let i = 0; i < 30; i++) { const x = rn() * 256, w = 2 + rn() * 6, h = 50 + rn() * 206, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(60,56,52,${.06 + rn() * .1})`); gr.addColorStop(1, 'rgba(60,56,52,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, h); }
    const im = g.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (rn() - .5) * 26; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  // a mesh builder for swept shapes: chamfered sections along a path (flat shaded, uv along the length), colours from a shade function
  function MB() { const P = [], N = [], C = [], U = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
    const tri = (p1, p2, p3, c1, c2, c3, u1, u2, u3, ref) => { a.set(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]); b.set(p3[0] - p1[0], p3[1] - p1[1], p3[2] - p1[2]); n.crossVectors(a, b).normalize();
      if (n.x * (p1[0] - ref[0]) + n.y * (p1[1] - ref[1]) + n.z * (p1[2] - ref[2]) < 0) { n.negate(); [p2, p3] = [p3, p2]; [c2, c3] = [c3, c2]; [u2, u3] = [u3, u2]; }
      for (const [p, c, u] of [[p1, c1, u1], [p2, c2, u2], [p3, c3, u3]]) { P.push(p[0], p[1], p[2]); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); U.push(u[0], u[1]); } };
    const sweep = (pts, Sv, Uv, hw, hd, col, shade, ch = .25) => { const R = pts.map((p, i) => { const w = hw[i], d = hd[i], c = Math.min(ch, w * .4, d * .4), s = Sv[i], u = Uv[i];
        return [[w - c, d], [w, d - c], [w, -d + c], [w - c, -d], [-w + c, -d], [-w, -d + c], [-w, d - c], [-w + c, d]].map(([x, y]) => [p[0] + s[0] * x + u[0] * y, p[1] + s[1] * x + u[1] * y, p[2] + s[2] * x + u[2] * y]); });
      let L = 0; const V = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); V.push(L); }
      const W = [0, .5, 1.5, 2, 2.5, 3, 4, 4.5, 5];
      for (let i = 0; i < R.length - 1; i++) { const ref = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, (pts[i][2] + pts[i + 1][2]) / 2];
        for (let k = 0; k < 8; k++) { const k2 = (k + 1) % 8, A = R[i][k], B = R[i + 1][k], Cc = R[i + 1][k2], D = R[i][k2], u0 = W[k] / 2.5, u1 = W[k + 1] / 2.5, v0 = V[i] / 5, v1 = V[i + 1] / 5;
          tri(A, B, Cc, shade(A, col), shade(B, col), shade(Cc, col), [u0, v0], [u0, v1], [u1, v1], ref); tri(A, Cc, D, shade(A, col), shade(Cc, col), shade(D, col), [u0, v0], [u1, v1], [u1, v0], ref); } }
      for (const [i, j] of [[0, 1], [R.length - 1, R.length - 2]]) { const ce = pts[i], dv = [ce[0] - pts[j][0], ce[1] - pts[j][1], ce[2] - pts[j][2]], ref = [ce[0] - dv[0], ce[1] - dv[1], ce[2] - dv[2]];
        for (let k = 0; k < 8; k++) tri(ce, R[i][k], R[i][(k + 1) % 8], shade(ce, col), shade(R[i][k], col), shade(R[i][(k + 1) % 8], col), [0, 0], [1, 0], [0, 1], ref); } };
    return { sweep, geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeBoundingSphere(); return g; } }; }
  // one geometry from several (with their uvs); light baked into vertex colours (darker low, lighter high)
  function mergeGeo(list) { const out = { position: [3, []], normal: [3, []], color: [3, []], uv: [2, []] }; for (const g of list) { for (const k in out) { const at = g.attributes[k]; if (at) for (let i = 0; i < at.array.length; i++) out[k][1].push(at.array[i]); else for (let i = 0; i < g.attributes.position.count * out[k][0]; i++) out[k][1].push(0); } g.dispose(); }
    const g = new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k][1], out[k][0])); g.computeBoundingSphere(); return g; }
  function bake(g, y0, y1, lo, hi) { const p = g.attributes.position.array, c = g.attributes.color.array; for (let i = 0; i < p.length; i += 3) { const k = lo + (hi - lo) * clamp((p[i + 1] - y0) / (y1 - y0), 0, 1); c[i] *= k; c[i + 1] *= k; c[i + 2] *= k; } return g; }
  // ---------------------------------------------------------------- the world
  function build() { S = stage({ look: 'modern', fog: 0x0c1430, sky: 0x1a2450, fogN: 90, fogF: 520, far: 1200, fov: 60, amb: .38, light: [.35, .9, .2], sun: 0x9ab0e8, shadow: { size: 34, dist: 18, map: 1024 }, bloom: 1.0, exposure: 1.1, vignette: .42 });
    const sc = S.scene, glow = psGlowTex(); S.sun.intensity *= .55; S.hemi.intensity *= .6;
    // the snowy ground, the ice ring, the boards on both edges
    const snowT = psTex('snow'); snowT.repeat.set(160, 160); const gnd = new THREE.Mesh(new THREE.CircleGeometry(900, 64).rotateX(-Math.PI / 2), S.mat({ color: 0x4a5878, map: snowT, rough: .95 })); gnd.position.y = -.05; sc.add(gnd);
    const ice = new THREE.Mesh(new THREE.RingGeometry(RC - HW - .6, RC + HW + .6, 160, 1).rotateX(-Math.PI / 2), S.mat({ map: iceTex(), color: 0x5a7090, rough: .16, metal: .5 })); ice.material.map.repeat.set(8, 8); ice.position.y = .02; sc.add(ice);
    const B = LP({ jitter: .02 }); for (let i = 0; i < 160; i++) { const a = i / 160 * 6.2832, a2 = (i + 1) / 160 * 6.2832, mid = (a + a2) / 2;
      for (const [r, cc] of [[RC - HW - .8, 0xf2f4f8], [RC + HW + .8, 0xf2f4f8]]) { const len = r * (a2 - a) + .05; B.box(Math.cos(mid) * r, 0, Math.sin(mid) * r, .2, 1.0, len, cc, -mid).box(Math.cos(mid) * r, .9, Math.sin(mid) * r, .26, .12, len, i % 2 ? 0xd8343c : 0x2a5ab8, -mid); }
      if (i % 4 === 0) for (const r of [RC - HW - 3, RC + HW + 3]) B.sph(Math.cos(mid) * r, 0, Math.sin(mid) * r, R(2, 3.4), R(.6, 1.1), R(5, 8), 0xf4f8ff, 0, -mid); }
    // the stadium: 34 concrete consoles (each a swept, chamfered rib, deep at the foot, slimmer as it curves in), the shell between them in
    // board-marked concrete, the technical ring on top, the roof membrane, a lit bowl inside
    const conc = concTex(), MBs = MB(), ST = LP({ jitter: .03 }), NR = 34; ST.uvs = 1 / 6; ST.cyl(0, 0, 0, 50, 4, 0xb8b4ac, 48).cyl(0, 4, 0, 46, 1, 0x8a8680, 48);
    const shade = (p, col) => { const a = Math.atan2(p[2], p[0]), k = (.6 + .42 * clamp(p[1] / 34, 0, 1)) * (1 - .1 * (.5 + .5 * Math.sin(a * 211 + p[1] * .3)) * (1 - clamp(p[1] / 20, 0, 1))); return col.clone().multiplyScalar(k); };
    const RCOL = new THREE.Color(0xd8d2c6), TCOL = new THREE.Color(0xd0cabe), DCOL = new THREE.Color(0x3a4458);
    const ribR = f => 52 - Math.sin(f * 1.4) * 17, ribY = f => Math.sin(f * 1.5) * 30 + f * 4;
    for (let i = 0; i < NR; i++) { const a = i / NR * 6.2832, ca = Math.cos(a), sa = Math.sin(a), s = [-sa, 0, ca], pts = [], Sv = [], Uv = [], hw = [], hd = [];
      for (let k = 0; k <= 16; k++) { const f = -.03 + k / 16 * 1.03, r = ribR(f), y = ribY(f), r2 = ribR(f + .01), y2 = ribY(f + .01); let tx = (r2 - r) * ca, ty = y2 - y, tz = (r2 - r) * sa; const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
        const u = [s[1] * tz - s[2] * ty, s[2] * tx - s[0] * tz, s[0] * ty - s[1] * tx]; pts.push([ca * (r + .9 * (1 - f)), y, sa * (r + .9 * (1 - f))]); Sv.push(s); Uv.push(u); hw.push(1.75 - .9 * f); hd.push(2.3 - 1.6 * Math.pow(Math.max(0, f), .7)); }
      MBs.sweep(pts, Sv, Uv, hw, hd, RCOL, shade, .3);
      ST.boxc(ca * 54.6, 1.6, sa * 54.6, 5.6, 3.2, 3.9, 0xccc6ba, -a).boxc(ca * 53.2, 3.6, sa * 53.2, 3, 1.4, 3.5, 0xd2ccc0, -a);/* the foot */ }
    const stg = ST.geo(); bake(stg, 0, 6, .7, 1); sc.add(new THREE.Mesh(stg, S.mat({ vc: true, map: conc, rough: .85 })));
    const prof = []; for (let k = 0; k <= 14; k++) { const f = k / 14; prof.push(new THREE.Vector2(51 - Math.sin(f * 1.4) * 17, Math.sin(f * 1.5) * 30 + f * 4)); } const sht = conc.clone(); sht.needsUpdate = true; sht.repeat.set(NR, 3);
    const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, NR * 4), S.mat({ map: sht, color: 0x9a968e, rough: .88, side: THREE.DoubleSide })); sc.add(shell);
    // the concourses: dark glass bands between the consoles, lit bays
    const BD = LP({ jitter: 0 }); for (const f of [.2, .4]) { const r = 51.15 - Math.sin(f * 1.4) * 17, y = ribY(f); for (let i = 0; i < NR; i++) { const a = (i + .5) / NR * 6.2832; BD.boxc(Math.cos(a) * r, y, Math.sin(a) * r, .3, 1.1, 2 * r * Math.sin(Math.PI / NR) - 2.6 + f * 2, 0x1c2232, -a); } }
    sc.add(BD.mesh(S.mat({ vc: true, rough: .2, metal: .5 })));
    const WL2 = LP({ jitter: 0 }); for (let i = 0; i < NR; i++) { const a = (i + .5) / NR * 6.2832; for (let k = 1; k < 4; k++) { const f = k / 7, r = 51.6 - Math.sin(f * 1.4) * 17, y = Math.sin(f * 1.5) * 30 + f * 4; WL2.boxc(Math.cos(a) * r, y, Math.sin(a) * r, .2, 1.4, 1.8, 0xffcf8a, -a); } } const wl2 = WL2.mesh(S.mat({ vc: true, lit: 0 })); wl2.userData.noShadow = true; sc.add(wl2);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(36, 1.5, 10, 96).rotateX(Math.PI / 2), S.mat({ color: 0xc8c2b6, map: sht, rough: .85 })); ring2.position.y = 33.2; sc.add(ring2);
    const roof = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, 6.2832, 0, Math.PI / 2), S.mat({ map: roofTex(), color: 0xf0e2cc, rough: .7, side: THREE.DoubleSide })); roof.scale.set(37, 8, 37); roof.position.y = 30; sc.add(roof);
    roofGlow = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, 6.2832, 0, Math.PI / 2), S.mat({ color: 0xffa860, add: true, opacity: .0, side: THREE.BackSide })); roofGlow.scale.set(37.4, 8.4, 37.4); roofGlow.position.y = 30; roofGlow.userData.noShadow = true; sc.add(roofGlow);
    const UL = LP({ jitter: 0 }); for (let i = 0; i < NR; i++) { const a = (i + .5) / NR * 6.2832; UL.boxc(Math.cos(a) * 50.5, 4.4, Math.sin(a) * 50.5, .6, .4, 1.6, 0xffd8a0, -a); } const ul = UL.mesh(S.mat({ vc: true, lit: 0 })); ul.userData.noShadow = true; sc.add(ul);
    // the uplights' glow on the ribs: soft additive cones
    const ug = LP({ jitter: 0 }); for (let i = 0; i < NR; i++) { const a = (i + .5) / NR * 6.2832; ug.cyl(Math.cos(a) * 50, 4.5, Math.sin(a) * 50, 2.4, 16, 0xffc890, 8, .2); } const ugm = ug.mesh(S.mat({ vc: true, add: true, opacity: .08 })); ugm.userData.noShadow = true; sc.add(ugm);
    // the tower: leaning 45 degrees over the stadium, its back a straight line, its belly a curve (thick at the foot, slim at the top), the funicular
    // on its back, the observatory at the top, cables down to the roof; its bands light up as you score
    const TW = LP({ jitter: .02 }), base = new THREE.Vector3(-58, 0, -12), dir = new THREE.Vector3(.72, .72, .1).normalize(), len = 96, sideV = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), upV = new THREE.Vector3().crossVectors(sideV, dir).normalize();
    const thick = f => 7.5 + 22 * Math.pow(Math.max(0, 1 - f), 1.5), wid = f => 7.2 - 2.6 * f, topAt = (f, out) => out.copy(base).addScaledVector(dir, f * len).addScaledVector(upV, 3);
    const axisAt = (f, out) => topAt(f, out).addScaledVector(upV, -thick(f) / 2), tilt = Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), yaw = -Math.atan2(dir.z, dir.x);
    { const pts = [], Sv = [], Uv = [], hw = [], hd = []; for (let k = 0; k <= 24; k++) { const f = -.05 + k / 24 * 1.05; axisAt(f, v3); pts.push(v3.toArray()); Sv.push(sideV.toArray()); Uv.push(upV.toArray()); hw.push(wid(f)); hd.push(thick(f) / 2); } MBs.sweep(pts, Sv, Uv, hw, hd, TCOL, shade, .9);
      for (const o of [-1, 1]) { const p2 = [], h2 = [], d2 = []; for (let k = 0; k <= 12; k++) { const f = .02 + k / 12 * .94; topAt(f, v3).addScaledVector(upV, .2).addScaledVector(sideV, o * 1.7); p2.push(v3.toArray()); h2.push(.1); d2.push(.18); } MBs.sweep(p2, Sv.slice(0, 13), Uv.slice(0, 13), h2, d2, new THREE.Color(0x8a8e98), (p, c) => c, .04); }
      const pc = []; for (const f of [.33, .365]) { topAt(f, v3).addScaledVector(upV, 1.4); pc.push(v3.toArray()); } MBs.sweep(pc, Sv.slice(0, 2), Uv.slice(0, 2), [1.5, 1.5], [1.1, 1.1], DCOL, (p, c) => c, .3);
      for (let k = 0; k < 9; k++) { const f = .1 + k * .09; for (const o of [-1, 1]) { axisAt(f, v3).addScaledVector(sideV, o * wid(f) * 1.003); TW.boxc(v3.x, v3.y, v3.z, 2.2, .7, .1, 0x2a3448, yaw, 0, tilt); } } }
    TW.box(-58, 0, -12, 26, 6, 20, 0xb8b2a6).box(-58, 6, -12, 27, .5, 21, 0xa8a296).box(-58, 1, -1.9, 18, 3, .2, 0x2a3448); axisAt(1, v3); TW.boxc(v3.x, v3.y + 2, v3.z, 12, 6, 10, 0x2a3448, yaw, 0, 0).boxc(v3.x, v3.y + 5.2, v3.z, 12.6, .5, 10.6, 0xc8c2b6, yaw, 0, 0);
    const twg = mergeGeo([TW.geo(), MBs.geo()]); sc.add(new THREE.Mesh(twg, S.mat({ vc: true, map: conc, rough: .8 })));
    towerTop = new THREE.Mesh(LP({ jitter: 0 }).boxc(0, 0, 0, 12.2, 2.6, 10.2, 0xffffff).geo(), S.mat({ color: 0x8ab0ff, lit: 0 })); towerTop.position.set(v3.x, v3.y + 2.4, v3.z); towerTop.rotation.y = yaw; towerTop.userData.noShadow = true; sc.add(towerTop);
    const th = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([v3.x, v3.y + 3, v3.z], 3)), new THREE.PointsMaterial({ size: 30, map: glow, color: lin(0xb8d0ff), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .3 })); sc.add(th); towerTop.halo = th;
    const cab = []; for (let k = 0; k < 14; k++) { const f = .55 + k * .028; topAt(f, v3).addScaledVector(upV, -thick(f)); const a = -.6 + k * .09; cab.push(v3.x, v3.y, v3.z, Math.cos(a) * 30, 33, Math.sin(a) * 30); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3)); sc.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: lin(0x8a90a0) })));
    bands = new THREE.InstancedMesh(LP({ jitter: 0 }).boxc(0, 0, 0, 1, 1, 1, 0xffffff).geo(), S.mat({ vc: true, lit: 0 }), NB); bands.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3); bands.userData.noShadow = true; bands.frustumCulled = false;
    for (let i = 0; i < NB; i++) { const f = .06 + i / NB * .88; topAt(f, v3).addScaledVector(upV, .1); m4.compose(v3, q.setFromEuler(new THREE.Euler(0, yaw, tilt)), sc3.set(1.1, .3, wid(f) * 1.6)); bands.setMatrixAt(i, m4); bands.setColorAt(i, lin(0x202838)); }
    sc.add(bands);
    // the city: downtown's lights to the west, the mountain and its cross, the Biodôme's shell by the stadium
    const CT = LP({ jitter: .1 }), CL = LP({ jitter: 0 }); for (let i = 0; i < 90; i++) { const a = -2.4 + R(-.5, .5), r = R(380, 520), x = Math.cos(a) * r, z = Math.sin(a) * r, h = R(20, 90), w = R(12, 26); CT.box(x, 0, z, w, h, w, 0x1a2036, -a);
      for (let y = 6; y < h - 4; y += 6) if (rnd() < .5) CL.box(x + R(-w / 3, w / 3), y, z + R(-w / 3, w / 3), R(2, 6), 1.6, R(2, 6), [0xffd890, 0xffe8c0, 0xb8d8ff][RI(3)], -a); }
    CT.sph(-420, -40, -380, 500, 200, 260, 0x141a30); CL.box(-360, 98, -300, 3, 30, 3, 0xe8f0ff).box(-360, 116, -300, 16, 3, 3, 0xe8f0ff);
    CT.sph(30, 0, 150, 70, 22, 50, 0xb8c0d0, 0, .3); for (let k = -3; k <= 3; k++) CT.box(30 + k * 9, 0, 150, 1.4, 14 - Math.abs(k) * 2, 40, 0xd8dce4, .3);
    for (let i = 0; i < 70; i++) { const a = R(0, 6.28), r = R(RC + HW + 10, RC + HW + 70), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x - 30, z - 150) < 70 || Math.hypot(x + 58, z + 12) < 24) continue; const h = R(5, 9); CT.cyl(x, 0, z, .3, h * .3, 0x3a2a22, 5).cone(x, h * .25, z, h * .32, h, 0x1e3a34, 7).cone(x, h * .55, z, h * .2, h * .5, 0xe8eef8, 7); }
    const ctm = CT.mesh(S.mat({ vc: true })); sc.add(ctm); const clm = CL.mesh(S.mat({ vc: true, lit: 0 })); clm.userData.noShadow = true; sc.add(clm);
    // floodlights on tall masts round the outer edge, and their pools on the ice
    const FL = LP({ jitter: 0 }), FH = LP({ jitter: 0 }); for (let i = 0; i < 12; i++) { const a = (i + .25) / 12 * 6.2832, r = RC + HW + 4.5, x = Math.cos(a) * r, z = Math.sin(a) * r; FL.cyl(x, 0, z, .7, .5, 0x6a6a72, 12).cyl(x, .5, z, .32, 17.4, 0x3a3a44, 12, .55).boxc(x, 17.6, z, 3.8, .14, 1.3, 0x2a2a32, -a + Math.PI / 2).boxc(x, 18.4, z, 3.6, 1.8, .2, 0x22222a, -a + Math.PI / 2);
      for (let k = 0; k < 5; k++) FL.boxc(x, 9 + k * 1.6, z, .5, .06, .06, 0x5a5a62, -a); FH.boxc(x, 18.4, z, 3.2, 1.4, .6, 0xfff4e0, -a + Math.PI / 2); flood.push({ x, z, a }); }
    sc.add(FL.mesh(S.mat({ vc: true, metal: .4, rough: .5 }))); const fh = FH.mesh(S.mat({ vc: true, lit: 0 })); fh.userData.noShadow = true; sc.add(fh);
    // people out in the cold along the boards: puffy coats, tuques and scarves, a few children; three instanced sets (coats, knits, the rest)
    { const NP = 150, pA = LP({ jitter: 0 }).cyl(0, .42, 0, .27, .5, 0xffffff, 12, .86).cyl(0, .86, 0, .24, .5, 0xffffff, 12, .92).sph(0, 1.32, 0, .56, .24, .42, 0xffffff, 0, 0, 0, 1).sph(-.29, 1.02, 0, .15, .56, .17, 0xffffff, 0, 0, .12, 1).sph(.29, 1.02, 0, .15, .56, .17, 0xffffff, 0, 0, -.12, 1).geo();
      const pB = LP({ jitter: 0 }).cyl(0, 1.66, 0, .17, .2, 0xffffff, 12, .7).sph(0, 1.88, 0, .12, .12, .12, 0xf4f0e8, 0, 0, 0, 1).cyl(0, 1.38, 0, .19, .13, 0xffffff, 12).sph(.06, 1.2, .2, .12, .3, .05, 0xffffff, 0, 0, 0, 1).geo();
      const pC = LP({ jitter: 0 }).sph(0, 1.57, 0, .3, .33, .3, 0xffffff, 0, 0, 0, 1).cyl(-.1, 0, 0, .08, .44, 0x2a2e3a, 6).cyl(.1, 0, 0, .08, .44, 0x2a2e3a, 6).sph(-.1, .06, .05, .17, .14, .26, 0x2a2420, 0, 0, 0, 1).sph(.1, .06, .05, .17, .14, .26, 0x2a2420, 0, 0, 0, 1).geo();
      const ms = [pA, pB, pC].map(g => { const m = new THREE.InstancedMesh(g, S.mat({ vc: true, rough: .9 }), NP); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3); m.frustumCulled = false; sc.add(m); return m; });
      const COAT = [0x2a3a6a, 0x8a2a2a, 0x2a2a32, 0x3a5a3a, 0x6a4a8a, 0xc87a2a, 0x1a6a7a, 0x5a5a62], KNIT = [0xd8343c, 0xf4f0e8, 0xe8b030, 0x2a6ab8, 0x1a9a8a, 0xff6a8a], SKIN = [0xf0c8a0, 0xe0b48c, 0xb07a50, 0x7a4a2a];
      for (let i = 0; i < NP; i++) { const near = flood[i % 12], out = i % 5 !== 0, a = Math.atan2(near.z, near.x) + R(-.12, .12) + (i % 3 ? 0 : R(-.25, .25)), r = out ? RC + HW + R(2.2, 9) : RC - HW - R(2.2, 6), x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.hypot(x + 58, z + 12) < 18 || Math.hypot(x - 30, z - 150) < 40) { m4.makeScale(0, 0, 0); } else { const k = Math.random() < .18 ? R(.62, .75) : R(.92, 1.06), fa = out ? Math.atan2(-Math.cos(a), -Math.sin(a)) : Math.atan2(Math.cos(a), Math.sin(a)); m4.compose(v3.set(x, 0, z), q.setFromEuler(new THREE.Euler(0, fa + R(-.6, .6), 0)), sc3.set(k, k, k)); }
        for (const m of ms) m.setMatrixAt(i, m4); ms[0].setColorAt(i, lin(COAT[RI(COAT.length)])); ms[1].setColorAt(i, lin(KNIT[RI(KNIT.length)])); ms[2].setColorAt(i, lin(SKIN[RI(SKIN.length)])); } }
    refl = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), S.mat({ map: glow, add: true, opacity: .22, color: 0xffe8c8 }), 12 + NB); refl.frustumCulled = false; refl.userData.noShadow = true;
    flood.forEach((f, i) => { const r = RC + HW - 4; m4.compose(v3.set(Math.cos(f.a) * r, .06, Math.sin(f.a) * r), q.setFromEuler(new THREE.Euler(0, -f.a, 0)), sc3.set(16, 1, 30)); refl.setMatrixAt(i, m4); });
    for (let i = 0; i < NB; i++) { m4.makeScale(0, 0, 0); refl.setMatrixAt(12 + i, m4); } sc.add(refl);
    const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(flood.flatMap(f => [f.x, 18.4, f.z]), 3)), new THREE.PointsMaterial({ size: 14, map: glow, color: lin(0xfff0d8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 })); sc.add(halo);
    // stars
    const sp = []; for (let i = 0; i < 700; i++) { const a = R(0, 6.28), e = R(.08, 1.4), r = 800; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    sc.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.PointsMaterial({ size: 1.6, color: lin(0xdce4ff), sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })));
    // the path of light: a ribbon rebuilt ahead of Miko each frame; the beats' beads; her trail; the cracks
    const RS = 110; ribG = new THREE.BufferGeometry(); ribG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RS * 3 * 3), 3)); ribG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(RS * 3 * 3), 3)); ribG.userData.lin = true;
    const ix = []; for (let i = 0; i < RS - 1; i++) { const a = i * 3; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } ribG.setIndex(ix); rib = new THREE.Mesh(ribG, S.mat({ vc: true, add: true, side: THREE.DoubleSide })); rib.frustumCulled = false; rib.userData.noShadow = true; sc.add(rib); rib.N = RS;
    const TS = 70; trailG = new THREE.BufferGeometry(); trailG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TS * 2 * 3), 3)); trailG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TS * 2 * 3), 3)); trailG.userData.lin = true;
    const tx = []; for (let i = 0; i < TS - 1; i++) { const a = i * 2; tx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailG.setIndex(tx); trail = new THREE.Mesh(trailG, S.mat({ vc: true, add: true, side: THREE.DoubleSide })); trail.frustumCulled = false; trail.userData.noShadow = true; sc.add(trail); trail.N = TS;
    beads = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 2.2, map: glow, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    beads.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3)); beads.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(24 * 3), 3)); beads.geometry.userData.lin = true; beads.frustumCulled = false; sc.add(beads);
    const cgeo = (() => { const P = [], Cc = []; let z = 0; for (let x = -HW - .5; x < HW + .5; x += .7) { const z2 = (Math.random() - .5) * 1.4, w = .12 + Math.random() * .1; P.push(RC + x, .05, z - w, RC + x, .05, z + w, RC + x + .7, .05, z2 + w, RC + x, .05, z - w, RC + x + .7, .05, z2 + w, RC + x + .7, .05, z2 - w); z = z2; for (let k = 0; k < 6; k++) Cc.push(.02, .05, .1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); return g; })();
    const cglow = new THREE.PlaneGeometry(HW * 2 + 2, 4).rotateX(-Math.PI / 2).translate(RC, .04, 0);
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), a = new THREE.Mesh(cgeo, S.mat({ vc: true, lit: 0 })), b = new THREE.Mesh(cglow, S.mat({ map: glow, add: true, opacity: .7, color: 0x4ab8ff })); a.userData.noShadow = b.userData.noShadow = true; g.add(b, a); g.visible = false; sc.add(g); cracks.push(g); }
    // snow drifting down round the camera
    const SN = 500, sn = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { sn[i * 3] = R(-40, 40); sn[i * 3 + 1] = R(0, 30); sn[i * 3 + 2] = R(-40, 40); }
    snow = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sn, 3)), new THREE.PointsMaterial({ size: .22, map: glow, color: lin(0xe8f0ff), transparent: true, depthWrite: false, opacity: .9 })); snow.frustumCulled = false; sc.add(snow);
    // Miko, on skates
    dog = new THREE.Group(); const mk = mikoMesh(S.mat({ vc: true })); dog.add(mk); dog.mk = mk; skates = LP({ jitter: 0 }); for (const [x, z] of [[-.13, .3], [.13, .3], [-.13, -.32], [.13, -.32]]) skates.box(x, -.02, z, .06, .06, .34, 0xd8dce8).box(x, .03, z, .12, .05, .2, 0x2a2a34);
    const sk = skates.mesh(S.mat({ vc: true, metal: .8, rough: .2 })); dog.add(sk); dog.scale.setScalar(1.1); sc.add(dog);
    ready = true; }
  // ---------------------------------------------------------------- per frame bits
  const BCOL = [lin(0x40e0ff), lin(0xff4ab8), lin(0xffd060)];
  function drawRibbon() { const pa = ribG.attributes.position.array, ca = ribG.attributes.color.array, N = rib.N, s0 = st.s - 6, beatPh = (st.time / BEAT) % 1, pulse = 1 + .5 * Math.pow(1 - beatPh, 3);
    for (let i = 0; i < N; i++) { const s = s0 + i * 1.0, x = pathX(s), w = .95 + curveAt(s) * 1.2, a = s / RC, ca2 = Math.cos(a), sa = Math.sin(a), f = i / (N - 1);
      const fade = Math.min(1, i / 8) * Math.pow(1 - f, 1.3) * pulse * (st.phase === 'play' || st.phase === 'show' ? 1 : .3); col.copy(BCOL[0]).lerp(BCOL[1], .5 + .5 * Math.sin(s * .03 + st.time * .5));
      for (let k = 0; k < 3; k++) { const r = RC + x + (k - 1) * w, j = (i * 3 + k) * 3, e = k === 1 ? fade * 1.1 : 0; pa[j] = ca2 * r; pa[j + 1] = .045; pa[j + 2] = sa * r; ca[j] = col.r * e; ca[j + 1] = col.g * e; ca[j + 2] = col.b * e; } }
    ribG.attributes.position.needsUpdate = ribG.attributes.color.needsUpdate = true;
    // beads: one per beat ahead
    const bp = beads.geometry.attributes.position.array, bc = beads.geometry.attributes.color.array; for (let i = 0; i < 24; i++) { const n = st.bead + i, s = n * V * BEAT + V * BEAT, x = pathX(s), j = i * 3; ring(s, x, .5 + .1 * Math.sin(st.time * 6 + n), v3);
      bp[j] = v3.x; bp[j + 1] = v3.y; bp[j + 2] = v3.z; const cv = curveAt(s) > .35, k = (s < st.s - .5 ? 0 : 1) * Math.min(1, (st.s + 90 - s) / 30) * (st.phase === 'play' || st.phase === 'show' ? 1 : 0); const cc = cv ? BCOL[2] : BCOL[0]; bc[j] = cc.r * k * 2; bc[j + 1] = cc.g * k * 2; bc[j + 2] = cc.b * k * 2; }
    beads.geometry.attributes.position.needsUpdate = beads.geometry.attributes.color.needsUpdate = true; }
  function drawTrail() { const H = st.hist, pa = trailG.attributes.position.array, ca = trailG.attributes.color.array, N = trail.N;
    for (let i = 0; i < N; i++) { const p = H[Math.max(0, H.length - 1 - i)] || [st.s, st.x, 0], a = p[0] / RC, k = (1 - i / N) * .22 * (p[2] ? 0 : 1); for (let e = 0; e < 2; e++) { const r = RC + p[1] + (e ? .12 : -.12), j = (i * 2 + e) * 3; pa[j] = Math.cos(a) * r; pa[j + 1] = .04; pa[j + 2] = Math.sin(a) * r; ca[j] = .7 * k; ca[j + 1] = .85 * k; ca[j + 2] = k; } }
    trailG.attributes.position.needsUpdate = trailG.attributes.color.needsUpdate = true; }
  function towerLights(lit) { const n = lit * NB; for (let i = 0; i < NB; i++) { const k = clamp(n - i, 0, 1), fl = k > 0 && k < 1 ? .7 + .3 * Math.sin(st.time * 20) : 1; col.copy(lin(0x202838)).lerp(lin(i % 2 ? 0xffd890 : 0xfff2d8).multiplyScalar(2.2), k * fl); bands.setColorAt(i, col); }
    bands.instanceColor.needsUpdate = true; towerTop.material.uniforms.uColor.value.setRGB(.3 + lit * 1.6, .4 + lit * 1.4, .7 + lit); towerTop.halo.material.opacity = .25 + lit * .75; towerTop.halo.material.size = 24 + lit * 50; roofGlow.material.uniforms.uOpacity.value = .05 + lit * .2; }
  function placeDog(dt) { ring(st.s, st.x, st.air > 0 ? Math.sin((1 - st.air / .6) * Math.PI) * 1.4 : 0, dog.position); const a = st.s / RC; st.roll = lerp(st.roll, st.h * .5, Math.min(1, dt * 6));
    const tx = -Math.sin(a), tz = Math.cos(a), ox = Math.cos(a), oz = Math.sin(a), hx = tx * Math.cos(st.h) + ox * Math.sin(st.h), hz = tz * Math.cos(st.h) + oz * Math.sin(st.h);
    dog.rotation.order = 'YXZ'; dog.rotation.set(0, Math.atan2(hx, hz), -st.roll); const stride = st.time * 6.5; dog.mk.gait(stride, st.air > 0 ? 0 : .7); dog.mk.rotation.z = Math.sin(stride) * .08; dog.mk.position.y = st.air > 0 ? 0 : Math.abs(Math.sin(stride)) * .05; }
  function camera(dt, k = 5) { const a = (st.s - 7.5) / RC; ring(st.s - 8, st.x * .55, 3.6, v3); st.cam.lerp(v3, Math.min(1, dt * k)); ring(st.s + 14, pathX(st.s + 14) * .4 + st.x * .3, .6, v3); st.look.lerp(v3, Math.min(1, dt * k)); S.cam.position.copy(st.cam); S.cam.lookAt(st.look); void a; }
  function moveSnow(dt) { const p = snow.geometry.attributes.position.array, cx = S.cam.position.x, cz = S.cam.position.z; for (let i = 0; i < p.length; i += 3) { p[i + 1] -= dt * (1.2 + (i % 7) * .1); p[i] += Math.sin(st.time + i) * dt * .3; if (p[i + 1] < 0) { p[i + 1] = 30; p[i] = cx + R(-40, 40); p[i + 2] = cz + R(-40, 40); } }
    snow.geometry.attributes.position.needsUpdate = true; }
  function placeCracks() { let k = 0; for (const cr of CR) { if (cr.s < st.s - 10 || cr.s > st.s + 110 || k >= cracks.length) continue; const g = cracks[k++]; g.visible = true; g.rotation.y = -cr.s / RC; g.children[1].material.uniforms.uColor.value.set(cr.hit ? 0xff6a5a : 0x4ab8ff); }
    for (; k < cracks.length; k++) cracks[k].visible = false; }
  function stumble(self, why) { st.lives--; self.lives = st.lives; st.chain = 0; st.mult = 1; K.shake = .45; K.sfx.play('bigo/cymbal', { vol: .3, rate: R(.9, 1.05), fb: () => K.sfx.hit(.1) }); K.sfx.play('bigo/scrape', { vol: .5, rate: .8, fb: () => K.sfx.noise(.4, 3000, .08, 0, 'highpass') }); st.lab = why; st.labT = 1.2; K.burst(LW / 2, LH * .66, '#cfe8ff', 16, 90);
    if (st.lives <= 0) { st.phase = 'fall'; st.pt = 0; self.overTitle = 'Down on the ice'; } }
  return { overTitle: '',
    init() { if (!ready) build(); seed = 1 + RI(99999); makePath(); makeCracks(); Object.assign(st, { s: 0, x: 0, h: 0, air: 0, lives: 3, chain: 0, mult: 1, time: 0, phase: 'play', pt: 0, bead: 0, labT: 0, off: 0, lit: 0, lore: 0, loreT: 0, roll: 0, bump: 0 }); st.hist.length = 0;
      K.sfx.preload(['bigo/swish', 'bigo/scrape', 'shared/coin', 'bigo/cymbal', 'bigo/chain', 'tbell']);/* (CC0: skate swishes and scrapes; the synthwave streams) */ this.score = 0; this.lives = 3; this.overTitle = ''; ring(-8, 0, 3.6, st.cam); ring(14, 0, .6, st.look); towerLights(0); },
    press(k) { if (st.phase === 'play' && k === 'Space' && st.air <= 0) { st.air = .6; K.sfx.play('bigo/swish', { vol: .4, rate: .75, fb: () => K.sfx.tone(520, .12, 'sine', .04, 0, 900) }); } },
    step(dt) { K.sfx.music.play('bigo/music', { vol: .7, fb: SONG }); const rec = K.sfx.has('bigo/music'); st.pt += dt; st.labT -= dt; st.loreT += dt;
      if (st.phase === 'play') { st.time += dt; const hx = K.hx(); st.h = clamp(st.h + (-hx) * 2.4 * dt, -.85, .85); if (!hx) st.h *= 1 - dt * 1.6;
        const ps = st.s; st.s += V * Math.cos(st.h) * dt; st.x += V * Math.sin(st.h) * dt; if (Math.abs(st.x) > HW - .8) { st.x = Math.sign(st.x) * (HW - .8); st.h *= -.4; if (st.bump <= 0) { K.sfx.play('bigo/scrape', { vol: .3, rate: R(.9, 1.1), fb: () => K.sfx.noise(.15, 400, .08, 0, 'lowpass') }); st.bump = .4; } } st.bump -= dt;
        if (st.air > 0) { st.air -= dt; if (st.air <= 0) { const h = K.sfx.play('bigo/scrape', { vol: .22, rate: 1.4, fb: () => K.sfx.noise(.08, 2500, .05, 0, 'highpass') }); if (h) h.stop(.35); } }
        st.hist.push([st.s, st.x, st.air > 0 ? 1 : 0]); if (st.hist.length > 80) st.hist.shift();
        // beads: one per beat, passed when Miko crosses its line
        const bs = n => n * V * BEAT + V * BEAT; while (bs(st.bead) <= st.s) { const s = bs(st.bead), on = Math.abs(st.x - pathX(s)) < 1.5 + curveAt(s) * .8, cv = curveAt(s) > .35, bar = Math.floor(st.time / (BEAT * 4)) % 4, ch = SONG.chords[bar];
            if (on) { st.chain++; st.mult = Math.min(8, 1 + (st.chain / 6 | 0)); const p = 10 * st.mult * (cv ? 2 : 1); this.score += p; const note = () => K.sfx.pluck(ch[1 + st.chain % 4] + 12 + (cv ? 12 : 0), .35, .035, 0, 'triangle');
              if (rec) K.sfx.play('bigo/swish', { vol: cv ? .26 : .14, rate: cv ? .8 : R(1, 1.2), pan: R(-.3, .3), fb: note }); else note();/* (the beads are notes of the synth song; under the recording, strides) */ if (cv) { st.lab = 'Carve'; st.labT = .5; }
              if (st.chain % 6 === 0 && st.mult > 1) { st.lab = 'x' + st.mult; st.labT = .9; if (rec) K.sfx.play('shared/coin', { vol: .14, rate: .8 }); else K.sfx.chord([ch[1] + 24, ch[2] + 24, ch[3] + 24], .6, .02, 0, 'sine', .01); } }
            else if (st.chain > 0) { st.chain = 0; st.mult = 1; K.sfx.play('bigo/chain', { vol: .25, rate: R(.95, 1.1), fb: () => K.sfx.tone(200, .15, 'sine', .03, 0, 150) }); }/* (a heavy chain let fall: BigSoundBank, CC0) */
            st.bead++; }
        for (const cr of CR) if (!cr.hit && ps < cr.s && st.s >= cr.s) { if (st.air > 0) { this.score += 30 * st.mult; st.lab = 'Over'; st.labT = .7; K.sfx.play('shared/coin', { vol: .2, fb: () => K.sfx.coin(.03) }); } else { cr.hit = true; stumble(this, 'Crack'); } }
        const lit = clamp(this.score / TARGET, 0, 1); if (lit > st.lit + .001) { const was = Math.floor(st.lit * NB), now = Math.floor(lit * NB); if (now > was) K.sfx.note('tbell', [60, 62, 64, 65, 67, 69, 71, 72][now % 8], { v: .02, fb: () => K.sfx.tone(880 + now * 30, .12, 'sine', .02) }); } st.lit = lit;
        if (st.lit >= 1) { st.phase = 'win'; st.pt = 0; this.overTitle = 'The tower is lit'; K.sfx.chordR('tbell', [57, 64, 69, 72], { v: .03, arp: .05, fb: () => K.sfx.chord([57, 64, 69, 72, 76], 3, .035, 0, 'sine', .3) }); }
        else if (st.time >= TIME) { st.phase = 'late'; st.pt = 0; this.overTitle = 'The Big Owe'; }
        if (st.loreT > 22) { st.loreT = 0; st.lore = (st.lore + 1) % LORE.length; } }
      else if (st.phase === 'win' || st.phase === 'late' || st.phase === 'fall') { st.s += V * Math.max(0, 1 - st.pt * .4) * dt; if (st.pt > (st.phase === 'win' ? 8 : 5)) { st.phase = 'over'; K.end(); } } },
    draw() { const dt = K.dt; drawRibbon(); drawTrail(); placeCracks(); placeDog(dt); moveSnow(dt); towerLights(st.phase === 'win' || (st.phase === 'over' && this.overTitle === 'The tower is lit') ? 1 : st.lit);
      const fin = st.phase !== 'play'; if (fin && st.phase !== 'show') { const k = clamp(st.pt / 4, 0, 1), a = st.s / RC; v3.set(Math.cos(a) * (RC + 30 + 40 * k), 6 + 26 * k, Math.sin(a) * (RC + 30 + 40 * k)); st.cam.lerp(v3, Math.min(1, dt * 1.2)); st.look.lerp(v3.set(-10, 30 + 20 * k, -5), Math.min(1, dt * 1.2)); S.cam.position.copy(st.cam); S.cam.lookAt(st.look); }
      else camera(dt);
      S.draw(K);
      if (st.phase === 'play') { K.hud(this.score, st.mult > 1 ? 'X' + st.mult : 'THE BIG O', st.lives, K.hs.bigo);
        const left = Math.max(0, TIME - st.time); K.caps('TIME', LW - 8, 26, 5, 'rgba(243,234,216,.6)', 2, 2); K.txt(((left / 60) | 0) + ':' + ((left | 0) % 60 < 10 ? '0' : '') + ((left | 0) % 60), LW - 8, 37, 9, left < 15 && K.blink(2) ? '#ff8a6a' : '#f3ead8', 2, 700);
        // the tower meter: bands lit so far
        const x0 = 10, y0 = 30; K.caps('TOWER', x0, y0 - 4, 5, 'rgba(243,234,216,.6)', 0, 2); for (let i = 0; i < NB; i++) { const on = i < st.lit * NB; c.fillStyle = on ? (i % 2 ? '#ffd890' : '#fff2d8') : 'rgba(243,234,216,.14)'; c.fillRect(x0 + i * 2.4, y0, 1.6, 4); }
        if (st.chain > 0) { const k = (st.chain % 6) / 6; c.fillStyle = 'rgba(243,234,216,.14)'; c.fillRect(LW / 2 - 20, 22, 40, 1.6); c.fillStyle = '#ff4ab8'; c.fillRect(LW / 2 - 20, 22, 40 * k, 1.6); }
        const l = LORE[st.lore], la = clamp(Math.min(st.loreT, 7 - st.loreT), 0, 1); if (la > 0) { c.globalAlpha = la * .85; K.serif(l, LW / 2, LH - 10, 8.5, '#f3ead8', 1, 300); c.globalAlpha = 1; }
        const nc = CR.find(cr => !cr.hit && cr.s > st.s && cr.s - st.s < 28); if (nc && st.air <= 0 && K.blink(4)) K.caps('SPACE', LW / 2, LH * .4, 7, '#9ad8ff', 1, 3); }
      if (st.labT > 0) { c.globalAlpha = clamp(st.labT * 3, 0, 1); K.serif(st.lab, LW / 2, 62, 15, st.lab === 'Crack' ? '#ff9a8a' : '#f3ead8', 1); c.globalAlpha = 1; }
      const card = (t1, t2, a) => { if (a <= 0) return; c.globalAlpha = a; const g = c.createLinearGradient(0, 130, 0, 216); g.addColorStop(0, 'rgba(4,6,18,0)'); g.addColorStop(1, 'rgba(4,6,18,.75)'); c.fillStyle = g; c.fillRect(0, 130, LW, 86); K.serif(t1, LW / 2, 184, 19, '#f3ead8', 1); K.serif(t2, LW / 2, 200, 9.5, 'rgba(243,234,216,.85)', 1, 300); c.globalAlpha = 1; };
      if (st.phase === 'win') card('The tower is lit', 'The debt was paid off in 2006. Tonight it shines.', clamp(st.pt - 1, 0, 1));
      if (st.phase === 'late') card('The Big Owe', 'Thirty years to pay it off. Try again', clamp(st.pt - .5, 0, 1));
      if (st.phase === 'fall') card('Down on the ice', 'Even Olympians fall', clamp(st.pt - .5, 0, 1));
      if (st.phase === 'over') K.serif(this.overTitle === 'The tower is lit' ? 'Paid off in 2006. Lit tonight.' : 'Montréal, 1976', LW / 2, 194, 10, '#f3ead8', 1); },
    attract(dt) { this._attract0(dt); },
    _attract0(dt) { if (!ready) build(); if (st.phase !== 'show') { seed = 7; makePath(); makeCracks(); st.phase = 'show'; st.s = 0; st.x = 0; st.time = 0; st.hist.length = 0; st.lore = 0; st.loreT = 0; } st.time += dt; st.loreT += dt;
      st.s += V * dt; const want = pathX(st.s + 3); st.h = clamp((want - st.x) * .5, -.6, .6); st.x += V * Math.sin(st.h) * dt; st.hist.push([st.s, st.x, 0]); if (st.hist.length > 80) st.hist.shift();
      drawRibbon(); drawTrail(); placeCracks(); placeDog(dt); moveSnow(dt); towerLights(.5 + .5 * Math.sin(st.time * .4)); const a = st.s / RC + .3; S.cam.position.set(Math.cos(a) * (RC + 9), 7, Math.sin(a) * (RC + 9)); S.cam.lookAt(dog.position.x * .6, 18, dog.position.z * .6); S.draw(K);
      if (st.loreT > 6) { st.loreT = 0; st.lore = (st.lore + 1) % LORE.length; } const la = clamp(Math.min(st.loreT * 2, (6 - st.loreT) * 2), 0, 1); c.globalAlpha = la * .9; K.serif(LORE[st.lore], LW - 14, LH - 14, 8.5, '#f3ead8', 2, 300); c.globalAlpha = 1; },
    exit() { if (S) { S.free(); S = null; } ready = false; cracks = []; flood = []; st.phase = 'play'; } }; }
