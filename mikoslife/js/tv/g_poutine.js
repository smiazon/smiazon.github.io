// ============================================================================
//  Poutine Tower (Fanal, PS1 look): late at a casse-croûte, a poutine built layer by layer: fries, curds, gravy, again. Each layer
//  sweeps over the stack; SPACE drops it, and whatever hangs over the edge falls away. Drop it dead on and nothing is lost (three in
//  a row and the layer grows back a little). Miss the stack entirely and it's over.
//  The set (kept low-poly): each layer is a unit block of its own stuff, scaled to its cut: fries laid crosswise, lumpy curds,
//  gravy with drips over the edges. A red-and-white paper boat on a steel counter, a fork, ketchup, salt and a napkin box; a menu
//  board and two neon glows. The camera sits close, so the stack fills the picture.
// ============================================================================
import { stage, LP, psTex, psGlowTex, THREE } from './ps1.js';

const pixTex = (w, h, paint, rep) => { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'); paint(g, w, h); const t = new THREE.CanvasTexture(o); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };

export function poutine(K) { const { c, LW, LH, clamp, lerp, R, SFX, float } = K;
  const NL = 26, LH3 = .5, COLS = [0xe8c060, 0xf4f0e0, 0x7a4a20], NAMES = ['FRIES', 'CURDS', 'GRAVY'];
  let S = null, pool = [], fall = [], mats = [], geos = []; const L = Array.from({ length: 400 }, () => ({ x: 0, z: 0, w: 0, d: 0 }));
  const st = { n: 0, ax: 0, dir: 1, sw: 0, sp: 0, cur: null, camY: 0, perfect: 0, lab: '', labT: 0, labC: '', drop: 0 };
  // the three layers, each a unit block (x, z in -.5..5, y in -.5..5) that place() stretches to the layer's cut
  function layers() { const f = LP({ jitter: .1 }), FC = [0xe8c060, 0xf0d078, 0xd8a840, 0xe0b050];
    f.boxc(0, -.05, 0, .92, .8, .92, 0xc89a40);/* a core, so no light shows through */
    for (let k = 0; k < 12; k++) { const t = -.455 + k * .083; f.boxc(t, -.27, 0, .07, .2, 1.0, FC[k & 3]).boxc(0, .0, t + .02, 1.0, .2, .07, FC[(k + 1) & 3]).boxc(t + .03, .28, R(-.12, .12), .065, .18, R(.7, .96), FC[(k + 2) & 3], R(-.25, .25)); }
    const cd = LP({ jitter: .1 }); cd.boxc(0, -.1, 0, .94, .7, .94, 0xe8e2d0);
    for (let k = 0; k < 22; k++) { const x = R(-.4, .4), z = R(-.4, .4); cd.ball(x, R(-.1, .32), z, R(.14, .2), k % 4 ? 0xf6f2e4 : 0xe8dcb4); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cd.ball(Math.sin(a) * .44, R(-.35, .2), Math.cos(a) * .44, R(.12, .17), 0xf2ecd8); }/* curds on the sides too */
    const gv = LP({ jitter: .08 }); gv.boxc(0, -.1, 0, 1.0, .8, 1.0, 0x6a3a14).boxc(0, .34, 0, .96, .12, .96, 0x8a5222);
    for (let k = 0; k < 10; k++) gv.sph(R(-.35, .35), .4, R(-.35, .35), R(.15, .3), .06, R(.15, .3), 0xb07a3a);/* a sheen */
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = Math.max(-.5, Math.min(.5, Math.sin(a) * .7)), z = Math.max(-.5, Math.min(.5, Math.cos(a) * .7)); gv.sph(x, R(-.55, -.2), z, .14, R(.4, .7), .14, 0x5a3010); }/* drips over the edge */
    return [f.geo(), cd.geo(), gv.geo()]; }
  function build() { S = stage({ look: 'retro', fog: 0x1c1028, fogN: 14, fogF: 40, fov: 50, amb: .55, light: [.5, .9, .6], sky: 0x1c1028 }); const sc = S.scene;
    const room = LP(); room.uvs = 1 / 4; room.boxs(0, -6, -12, 40, 40, 1, 0x8a5a4a).boxs(-12, -6, 0, 1, 40, 26, 0x7a4a3a); sc.add(room.mesh(S.mat({ vc: true, map: psTex('brick') }))); const fl = LP(); fl.uvs = 1 / 3; for (let x = -20; x < 20; x += 5) for (let z = -12; z < 14; z += 5) fl.quad(x + 2.5, -5, z + 2.5, 5, 5, 0x5a5a6a); sc.add(fl.mesh(S.mat({ vc: true, map: psTex('stone') })));
    // the counter: a steel top with a rolled edge, a red front with chrome trim; the boat; the fixings
    const t = LP(); t.box(0, -1.2, 0, 14, .5, 8, 0xb8b8c0).box(0, -.72, 4, 14.1, .1, .14, 0xd8d8e0).box(0, -5, 0, 13, 3.8, 7, 0x8a2a2a).box(0, -2.2, 3.52, 13.1, .1, .04, 0xd8d8e0).box(0, -4, 3.52, 13.1, .1, .04, 0xd8d8e0);
    t.box(0, -.7, 0, 3.6, .1, 3.6, 0xf4f2ee);/* the boat's floor, and its four flared sides (a check printed on them) */
    for (const [x, z] of [[0, 1.85], [0, -1.85], [1.85, 0], [-1.85, 0]]) for (let k = 0; k < 6; k++) { const u = -1.5 + k * .6 + .3, cc = k & 1 ? 0xf4f2ee : 0xc83a3a;
      if (x) t.boxc(x, -.42, u, .06, .55, .6, cc, 0, 0, x > 0 ? -.25 : .25); else t.boxc(u, -.42, z, .6, .55, .06, cc, 0, z > 0 ? .25 : -.25); }
    t.box(0, -.6, 0, 3.4, .28, 3.4, 0xd8a848); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; t.boxc(Math.sin(a) * 1.5, -.3, Math.cos(a) * 1.5, .14, .14, .8, k & 1 ? 0xe8c060 : 0xd8a840, a + R(-.4, .4), R(-.5, .5)); }/* fries heaped in the boat, a few sticking out */
    t.cyl(-4.2, -.7, 1.2, .32, 1.5, 0xc82a1a, 8).cyl(-4.2, .8, 1.2, .2, .3, 0xe8e0d0, 8, .6);/* ketchup */ t.cyl(-3.4, -.7, 1.9, .2, .5, 0xe8eef4, 8).cyl(-3.4, -.2, 1.9, .2, .15, 0xb8b8c0, 8);/* salt */
    t.box(3.9, -.7, -1, 1.2, .9, .8, 0xb8b8c0).box(3.9, .2, -1, .6, .2, .05, 0xf4f2ee);/* napkins */ t.box(2.6, -.68, 2.4, .12, .04, 1.4, 0xd8c8a0, .5).box(2.95, -.68, 3.0, .3, .04, .4, 0xd8c8a0, .5);/* a wooden fork */
    sc.add(t.mesh(S.mat({ vc: true })));
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.6), S.mat({ lit: 0, map: pixTex(160, 72, (g, w, h) => { g.fillStyle = '#1a1414'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a060'; g.strokeRect(1.5, 1.5, w - 3, h - 3);
      g.font = '700 13px Georgia, serif'; g.textBaseline = 'middle'; g.fillStyle = '#f4e8c8'; [['POUTINE', '9.50'], ['FRITES', '4.75'], ['HOT-DOG', '2.50'], ['CAFÉ', '1.75']].forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 8, 12 + i * 16); g.textAlign = 'right'; g.fillText(b, w - 8, 12 + i * 16); }); }) }));
    menu.position.set(-11.4, 3.2, -2); menu.rotation.y = Math.PI / 2; sc.add(menu);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 3), S.mat({ color: 0xff5a8a, lit: 0, transparent: true, add: true, map: psGlowTex(), opacity: .5 })); sign.position.set(-5, 6, -8.4); sc.add(sign);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.4), S.mat({ color: 0x5ad8ff, lit: 0, transparent: true, add: true, map: psGlowTex(), opacity: .4 })); s2.position.set(6, 9, -8.4); sc.add(s2);
    geos = layers(); mats = COLS.map(() => S.mat({ vc: true })); for (let i = 0; i < NL; i++) { const m = new THREE.Mesh(geos[0], mats[0]); m.visible = false; sc.add(m); pool.push(m); }
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(geos[0], mats[0]); m.visible = false; sc.add(m); fall.push({ m, vy: 0, vr: 0, l: 0 }); } }
  const layerY = i => -.35 + i * LH3 + LH3 / 2;
  function place(i) { const m = pool[i % NL], l = L[i]; m.visible = true; m.material = mats[i % 3]; m.geometry = geos[i % 3]; m.position.set(l.x, layerY(i), l.z); m.scale.set(l.w, LH3, l.d); m.rotation.set(0, 0, 0); }
  function next() { const i = st.n, top = L[i - 1]; const l = L[i]; l.w = top.w; l.d = top.d; l.x = top.x; l.z = top.z; st.ax = i & 1 ? 1 : 0; st.dir = 1; st.sw = -1; st.sp = 1.1 + Math.min(1.6, i * .045); place(i); }
  function chip(x, z, w, d, i, side) { for (const f of fall) if (f.l <= 0) { f.l = 1.6; f.m.visible = true; f.m.material = mats[i % 3]; f.m.geometry = geos[i % 3]; f.m.position.set(x, layerY(i), z); f.m.scale.set(w, LH3, d); f.m.rotation.set(0, 0, 0); f.vy = 0; f.vr = side * R(1.5, 3); f.ax = st.ax; return; } }
  return { overTitle: '',
    init() { if (!S) build(); K.sfx.preload(['glock', 'shared/plop']); for (const m of pool) m.visible = false; for (const f of fall) { f.l = 0; f.m.visible = false; } Object.assign(L[0], { x: 0, z: 0, w: 3, d: 3 }); st.n = 1; place(0); st.camY = 0; st.perfect = 0; st.labT = 0; st.drop = 0; this.score = 0; next(); },
    press(k) { if (k !== 'Space' || st.drop > 0) return; const i = st.n, l = L[i], t = L[i - 1], ax = st.ax, p = ax ? 'z' : 'x', s = ax ? 'd' : 'w', off = l[p] - t[p], ov = l[s] - Math.abs(off);
      if (ov <= 0) { chip(l.x, l.z, l.w, l.d, i, Math.sign(off)); pool[i % NL].visible = false; SFX.hit(); K.shake = .4; this.overTitle = 'It toppled'; st.drop = 1; return; }
      if (Math.abs(off) < .07) { l[p] = t[p]; st.perfect++; this.score += 2 + st.perfect; st.lab = 'Perfect'; st.labC = '#e8b664'; st.labT = .7; { const pn = st.perfect; K.sfx.note('glock', 72 + 2 * Math.min(12, pn), { v: .05, fb: () => K.tone(523 * Math.pow(1.122, Math.min(12, pn)), .14, 'triangle', .06) }); }/* (rising up a real glockenspiel) */ if (st.perfect >= 3) { l[s] = Math.min(3, l[s] + .2); } }
      else { st.perfect = 0; const cut = Math.abs(off), sign = Math.sign(off), keepC = (l[p] + t[p]) / 2; const cx = ax ? l.x : l[p] + sign * (ov / 2), cz = ax ? l[p] + sign * (ov / 2) : l.z;
        if (ax) chip(l.x, cz, l.w, cut, i, sign); else chip(cx, l.z, cut, l.d, i, sign); l[p] = keepC; l[s] = ov; this.score += 1; SFX.land(); K.sfx.play('shared/plop', { vol: .16, rate: 1 + Math.min(.4, i * .01), fb: () => K.tone(300 + i * 10, .06, 'square', .03) }); }
      place(i); st.n++; if (st.n % 10 === 0) { SFX.level(); float(LW / 2, 70, NAMES[st.n % 3] + ' ' + st.n); } next(); },
    step(dt) { st.labT -= dt; if (st.drop > 0) { if ((st.drop -= dt) <= 0) K.end(); }
      else { const i = st.n, l = L[i], t = L[i - 1]; st.sw += st.dir * st.sp * dt; if (st.sw > 1) { st.sw = 1; st.dir = -1; } if (st.sw < -1) { st.sw = -1; st.dir = 1; } const amp = 3.4; if (st.ax) l.z = t.z + st.sw * amp; else l.x = t.x + st.sw * amp; place(i); }
      for (const f of fall) { if (f.l <= 0) continue; f.l -= dt; f.vy -= 14 * dt; f.m.position.y += f.vy * dt; if (f.ax) f.m.rotation.x += f.vr * dt; else f.m.rotation.z -= f.vr * dt; if (f.l <= 0) f.m.visible = false; }
      st.camY = lerp(st.camY, layerY(st.n), Math.min(1, dt * 3)); },
    draw() { S.cam.position.set(4.3, st.camY + 3.3, 5.7); S.cam.lookAt(0, st.camY - .55, 0); S.draw(K);/* close in: the stack fills the picture, the sweep still in frame */
      if (st.labT > 0) { c.globalAlpha = clamp(st.labT * 2.5, 0, 1); K.serif(st.lab, LW / 2, 64, 16, st.labC, 1); c.globalAlpha = 1; }
      K.serif(String(st.n - 1), LW - 20, 52, 26, 'rgba(243,234,216,.85)', 2); K.caps(NAMES[st.n % 3], LW - 20, 62, 5.5, 'rgba(243,234,216,.55)', 2, 2);
      K.hud(this.score, st.perfect > 1 ? st.perfect + ' PERFECT' : 'CASSE-CROÛTE', -1, K.hs.poutine); },
    exit() { if (S) { S.free(); for (const g of geos) g.dispose(); S = null; pool = []; fall = []; mats = []; geos = []; } } }; }
