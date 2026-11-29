// ============================================================================
//  Quai Skate (Fanal, PS1 look): Miko on a board down the old quay at night, warehouses and the river beside. SPACE ollies; in the
//  air an arrow is a trick (left kickflip, right heelflip, up shove-it, down grab), each one finished before landing or it's a bail.
//  Land on a ledge or a rail and she grinds it. Tricks in one line multiply; the line banks once she rolls a moment on the ground.
//  The set: granite pavers and a coped quay edge, a railing of slim round posts with caps and a round top rail, brick and stone
//  warehouses (framed windows that glow, loading doors, cornices, parapets), lanterns on arms; ledges with steel coping, round
//  rails on posts, cones with a band; a board with a kicked nose and tail, trucks and wheels.
// ============================================================================
import { stage, LP, mikoMesh, THREE } from './ps1.js';

// ---------------------------------------------------------------- textures drawn once in build()
const cv = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
const texOf = (o, rep = true) => { const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// granite pavers: a 6 m tile of 3 × 4 slabs, soft joints and speckle in large flecks (nothing a texel wide)
function paverTex() { const n = 512, o = cv(n, n), g = o.getContext('2d'), r = rng(31); g.fillStyle = '#4e4a46'; g.fillRect(0, 0, n, n);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const w = n / 3, h = n / 4, x = i * w + (j & 1) * w / 2, y = j * h, v = 150 + r() * 36 | 0;
    for (const ox of [-n, 0]) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgb(${v + 12},${v + 8},${v + 2})`); gr.addColorStop(1, `rgb(${v - 14},${v - 18},${v - 22})`); g.fillStyle = gr; g.fillRect(x + ox + 4, y + 4, w - 8, h - 8);
      for (let k = 0; k < 40; k++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(x + ox + 6 + r() * (w - 16), y + 6 + r() * (h - 16), 3 + r() * 4, 3 + r() * 4); } } }
  return texOf(o); }
// a facade, 4 bays by 4 storeys: brick or dressed stone, framed windows; a second canvas lights some panes
function facadeTex(seed, lit, brick) { const P = 64, n = P * 4, a = cv(n, n), e = cv(n, n), g = a.getContext('2d'), h = e.getContext('2d'), r = rng(seed);
  if (brick) { g.fillStyle = '#5a3028'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 4) for (let x = (y / 4 & 1) * 5; x < n; x += 10) { const v = r() * 40 | 0; g.fillStyle = `rgb(${150 + v},${78 + v / 2},${60 + v / 3})`; g.fillRect(x + .5, y + .5, 9, 3); } }
  else { g.fillStyle = '#c9c3b8'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 8) for (let x = (y / 8 & 1) * 11; x < n; x += 22) { const v = 190 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x + .5, y + .5, 21, 7); } }
  h.fillStyle = '#000'; h.fillRect(0, 0, n, n);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * P + P * .28, y = j * P + P * .18, w = P * .44, hh = P * .6;
    g.fillStyle = brick ? '#c8c0b0' : '#efece4'; g.beginPath(); g.ellipse(x + w / 2, y + 4, w / 2 + 4, 8, 0, Math.PI, 0); g.fill(); g.fillRect(x - 4, y + 4, w + 8, hh - 2);/* an arched head */
    g.fillStyle = '#e4e0d6'; g.fillRect(x - 6, y + hh + 1, w + 12, 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 6, y + hh + 5, w + 12, 2);
    const gl = g.createLinearGradient(0, y, 0, y + hh); gl.addColorStop(0, '#2c3446'); gl.addColorStop(1, '#141822'); g.fillStyle = gl; g.beginPath(); g.ellipse(x + w / 2, y + 4, w / 2, 6, 0, Math.PI, 0); g.fill(); g.fillRect(x, y + 4, w, hh - 4);
    if (r() < lit) { const lg = h.createLinearGradient(0, y, 0, y + hh); lg.addColorStop(0, '#ffd890'); lg.addColorStop(1, '#e08a3a'); h.fillStyle = lg; h.beginPath(); h.ellipse(x + w / 2, y + 4, w / 2, 6, 0, Math.PI, 0); h.fill(); h.fillRect(x, y + 4, w, hh - 4); }
    for (const c of [g, h]) { c.fillStyle = c === g ? '#d6d0c4' : '#000'; for (let k = 1; k < 3; k++) c.fillRect(x + w * k / 3 - 1, y, 2, hh); for (let k = 1; k < 4; k++) c.fillRect(x, y + hh * k / 4, w, 2); } }
  return { map: texOf(a), emi: texOf(e) }; }
function waterTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(3); g.fillStyle = '#16264a'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 70; k++) { const x = r() * n, y = r() * n, w = 20 + r() * 50; g.fillStyle = r() < .6 ? 'rgba(90,120,190,.22)' : 'rgba(4,10,30,.35)'; g.beginPath(); g.ellipse(x, y, w / 2, 1.6 + r() * 2, 0, 0, 6.2832); g.fill(); }
  return texOf(o); }
function shadeY(geo, y0, y1, k0, k1) { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))), k = k0 + (k1 - k0) * t; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return geo; }
const glowMat = (S, map, emi, k = 1.2) => { const m = S.mat({ vc: true, map }); if (m.isMeshStandardMaterial) { m.emissive.set(0xffffff); m.emissiveMap = emi; m.emissiveIntensity = k; } else emi.dispose(); return m; };

export function skate(K) { const { c, LW, LH, clamp, lerp, R, RI, SFX, float, burst } = K;
  const NO = 12, OB = Array.from({ length: NO }, () => ({ on: false, k: 0, x0: 0, x1: 0, h: 0, m: null })), TOPS = [.6, 1.1, 0, .7], TR = ['KICKFLIP', 'HEELFLIP', 'SHOVE-IT', 'GRAB'], TP = [100, 100, 150, 80];
  let S = null, rider, board, dog, segs = [], meshes = [[], [], [], []];
  const st = { x: 0, y: 0, vy: 0, v: 0, next: 0, air: false, grind: -1, trick: -1, tt: 0, rot: 0, roll: 0, line: 0, mult: 0, inv: 0, lives: 3, lab: '', labT: 0, sparkT: 0 };
  function build() { S = stage({ fog: 0x0a0c24, fogN: 16, fogF: 52, fov: 58, amb: .5, light: [-.3, .9, .5] }); const sc = S.scene;
    const g = LP({ jitter: .03 }); g.uvs = 1 / 6; for (let x = 0; x < 60; x += 6) for (let z = -6; z < 6; z += 6) g.quad(x + 3, 0, z + 3, 6, 6, 0xa49c94); const gm = S.mat({ vc: true, map: paverTex(), rough: .7 }), gg = g.geo();
    // warehouses: 14.6 m fronts of 4 bays, two or three storeys; brick and stone by turns
    const fb = LP({ jitter: .02 }), fs = LP({ jitter: .02 }), t = LP({ jitter: .03 }), gl = LP({ jitter: 0 }), BW = 3.65;
    for (let x = 0, k = 0; x < 60; x += 15, k++) { const brick = !(k & 1), h = BW * (brick ? 2 : 3), cx = x + 7.5, fz = -8, f = brick ? fb : fs, col = brick ? 0xe8dcd4 : 0x9a8e80;
      f.uvs = 1 / (4 * BW); f.quad(cx, h / 2, fz + .02, 14.6, h, col, 0, 0);
      t.box(cx, 0, -11, 14.6, h, 6, 0x2a2228).box(cx, 0, fz + .05, 14.8, .7, .2, 0x4a4440).box(cx, BW - .08, fz + .06, 14.8, .16, .16, 0xb8b0a2).box(cx, h - .1, -11, 15, .3, 6.3, 0xb0a898).box(cx, h + .2, -11, 15.2, .5, 6.5, 0x3a3440).box(cx, h + .7, fz + .05, 15.2, .14, .25, 0x5a5450);/* core, plinth, string course, cornice, parapet */
      for (let i = 0; i < 4; i++) { const dx = x + .2 + (i + .5) * BW; t.box(dx, h + .2, fz - .2, .5, .9, .5, 0x3a3440).box(dx, h + 1.1, fz - .2, .62, .1, .62, 0x5a5450); }/* parapet piers */
      for (const i of [1, 2]) { const dx = x + .2 + (i + .5) * BW; t.box(dx, 0, fz + .06, 2.6, 3.1, .14, 0xcfc8ba).box(dx, .05, fz + .12, 2.2, 2.85, .1, brick ? 0x2a4a3a : 0x6a2a24);/* loading doors: frame, planks, braces */
        for (let s = -1; s <= 1; s++) t.box(dx + s * .73, .05, fz + .18, .05, 2.85, .04, 0x1a1a1a); t.boxc(dx, 1.5, fz + .19, 2.1, .1, .04, 0x1a1a1a, 0, 0, .9).boxc(dx, 1.5, fz + .19, 2.1, .1, .04, 0x1a1a1a, 0, 0, -.9); gl.quad(dx, 2.98, fz + .2, 2.1, .1, 0xffb860, 0, 0); }
      if (!brick) t.box(cx, 2.2 * BW, fz + .1, 5, .6, .1, 0x1a1a22);/* a painted sign board */ }
    const F1 = facadeTex(13, .35, true), F2 = facadeTex(17, .35, false), fbm = glowMat(S, F1.map, F1.emi), fsm = glowMat(S, F2.map, F2.emi), fbg = shadeY(fb.geo(), 0, 6, .6, 1.05), fsg = shadeY(fs.geo(), 0, 6, .6, 1.05);
    // the quay: its coped edge and stone face; the railing of slim round posts with caps and a round top rail; lanterns on arms
    const IR = 0x24222a; t.box(30, -.7, 6.15, 60, .7, .5, 0x5a564e).box(30, 0, 6.05, 60, .06, .6, 0x8e8a80);
    for (let x = 0; x < 60; x += 3) t.cyl(x, 0, 5.6, .075, .1, IR, 10).cyl(x, .1, 5.6, .035, .9, IR, 10).ball(x, 1.03, 5.6, .06, 0x3a3842);
    t.cyl(30, 1 - 30, 5.6, .04, 60, 0x3a3842, 10, 1, 0, Math.PI / 2).cyl(30, .5 - 30, 5.6, .022, 60, 0x2a2830, 8, 1, 0, Math.PI / 2);
    for (let x = 5; x < 60; x += 15) { t.cyl(x, 0, -6.4, .16, .4, IR, 10, .7).cyl(x, .4, -6.4, .07, 3.6, IR, 10).box(x, 3.9, -6.4, .06, .06, 1.1, IR).cone(x, 4.55, -5.95, .26, .3, IR, 6); gl.cyl(x, 4.0, -5.95, .17, .55, 0xffe2a0, 6, 1.3); }
    const tg = shadeY(t.geo(), 0, 5, .8, 1.05), tm = S.mat({ vc: true, rough: .6 }), glg = gl.geo(), glm = S.mat({ vc: true, lit: 0 });
    const wt = LP({ jitter: 0 }); wt.uvs = 1 / 10; for (let x = 0; x < 60; x += 10) wt.quad(x + 5, -.6, 12, 10, 12, 0x9aa8c8); const wtg = wt.geo(), wtm = S.mat({ vc: true, map: waterTex(), lit: 0 });
    for (let k = 0; k < 3; k++) { const s = new THREE.Group(); s.add(new THREE.Mesh(gg, gm), new THREE.Mesh(fbg, fbm), new THREE.Mesh(fsg, fsm), new THREE.Mesh(tg, tm), new THREE.Mesh(glg, glm), new THREE.Mesh(wtg, wtm)); sc.add(s); segs.push(s); }
    const moon = new THREE.Mesh(LP().ball(0, 0, 0, 3, 0xf4f0dc).geo(), S.mat({ vc: true, lit: 0, noFog: true })); moon.position.set(40, 22, -40); sc.add(moon); segs.moon = moon;
    // the obstacles (stretched along x to their length): a ledge with steel coping; a round rail (its posts are kept unstretched in draw()); a gap; a cone
    const mk = [LP({ jitter: .03 }).box(0, 0, 0, 1, .08, 1.7, 0x5a564e).box(0, .08, 0, 1, .48, 1.6, 0x8a8478).box(0, .55, 0, 1.01, .06, 1.64, 0xb4b0aa).box(0, .54, .8, 1.02, .07, .05, 0xc8ccd4).box(0, .54, -.8, 1.02, .07, .05, 0xc8ccd4),
      LP({ jitter: 0 }).cyl(.5, 1.06 - .5, 0, .045, 1, 0xc0c4cc, 12, 1, 0, Math.PI / 2),
      LP({ jitter: 0 }).quad(.5, .03, 0, 1, 3.4, 0x14263e).box(0, 0, 0, .1, .05, 3.4, 0xe8b664).box(1, 0, 0, .1, .05, 3.4, 0xe8b664), LP({ jitter: 0 }).cone(.25, .06, 0, .28, .66, 0xf07a2a, 14).cyl(.25, .3, 0, .17, .1, 0xf4f0e8, 14, .8).box(.25, 0, 0, .62, .06, .62, 0x2a2428)];
    const post = LP({ jitter: 0 }).cyl(0, 0, 0, .12, .03, 0x3a3a44, 10).cyl(0, .03, 0, .04, 1.0, 0x4a4a54, 10).geo();
    for (let k = 0; k < 4; k++) { const geo = mk[k].geo(), m = S.mat({ vc: true, lit: k === 2 ? 0 : 1, rough: k === 1 ? .3 : .7, metal: k === 1 ? .6 : 0 }); for (let i = 0; i < NO; i++) { let me = new THREE.Mesh(geo, m);
        if (k === 1) { const gr = new THREE.Group(); gr.add(me); for (const px of [.08, .92]) { const p = new THREE.Mesh(post, m); p.position.x = px; gr.add(p); } me = gr; me.posts = gr.children.slice(1); }
        me.visible = false; sc.add(me); meshes[k].push(me); } }
    // the board: a deck with a kicked nose and tail, grip on top, a painted underside; two trucks, four wheels
    const bd = LP({ jitter: 0 }); bd.box(0, .03, 0, .3, .03, .76, 0x2a1e1a).box(0, .06, 0, .29, .006, .74, 0x1a1a1e).boxc(0, .1, .47, .3, .03, .24, 0x2a1e1a, 0, -.38).boxc(0, .1, -.47, .3, .03, .24, 0x2a1e1a, 0, .38)
      .sph(0, .14, .58, .3, .03, .1, 0x2a1e1a, -.38).sph(0, .14, -.58, .3, .03, .1, 0x2a1e1a, .38).box(0, .026, 0, .3, .004, .7, 0xd8343c);
    for (const z of [.3, -.3]) { bd.box(0, .0, z, .1, .03, .14, 0x9a9ca4).cyl(0, -.04 - .12, z, .025, .24, 0xb4b8c0, 8, 1, 0, Math.PI / 2); for (const x of [-.14, .14]) bd.cyl(x, -.05 - .025, z, .052, .05, 0xf0e8d0, 12, 1, 0, Math.PI / 2); }
    rider = new THREE.Group(); board = new THREE.Group(); board.add(new THREE.Mesh(bd.geo(), S.mat({ vc: true, rough: .5 }))); board.position.y = .1;
    dog = mikoMesh(S.mat({ vc: true })); dog.position.y = .2; rider.add(board, dog); rider.rotation.y = Math.PI / 2; sc.add(rider); }
  function spawn() { const r = Math.random(), k = r < .32 ? 0 : r < .58 ? 1 : r < .8 ? 2 : 3; for (const o of OB) if (!o.on) { o.on = true; o.k = k; o.x0 = st.next; o.x1 = st.next + (k === 0 ? R(3, 6) : k === 1 ? R(4, 8) : k === 2 ? R(2.6, 3.6) : .5); o.h = TOPS[k];
      o.m = meshes[k][OB.indexOf(o)]; o.m.visible = true; o.m.position.set(o.x0, 0, 0); o.m.scale.set(k === 3 ? 1 : o.x1 - o.x0, 1, 1); if (k === 0) o.m.position.x = (o.x0 + o.x1) / 2; break; }
    st.next += R(12, 20) + st.v * .4; }
  const surf = x => { for (const o of OB) if (o.on && (o.k === 0 || o.k === 1) && x >= o.x0 && x <= o.x1) return o; return null; };
  const gapAt = x => { for (const o of OB) if (o.on && o.k === 2 && x > o.x0 + .3 && x < o.x1 - .3) return true; return false; };
  function bail(self, why) { if (st.inv > 0) return; st.lives--; self.lives = st.lives; st.inv = 1.6; st.line = 0; st.mult = 0; st.trick = -1; st.rot = 0; st.grind = -1; st.y = 0; st.vy = 0; st.air = false; K.shake = .4; SFX.hit(); burst(LW * .38, LH * .6, '#f3ead8', 14, 100); st.lab = why; st.labT = 1.2;
    for (const o of OB) if (o.on && o.x0 < st.x + 8 && o.x1 > st.x - 2) { o.on = false; o.m.visible = false; } if (st.lives <= 0) { self.overTitle = 'Bail'; K.end(); } }
  function bank(self) { if (st.line > 0) { const p = st.line * Math.max(1, st.mult); self.score += p; float(LW * .4, 90, '+' + p + (st.mult > 1 ? ' x' + st.mult : '')); SFX.gold(); } st.line = 0; st.mult = 0; }
  return { overTitle: '',
    init() { if (!S) build(); for (const o of OB) { o.on = false; if (o.m) o.m.visible = false; } Object.assign(st, { x: 0, y: 0, vy: 0, v: 9, next: 20, air: false, grind: -1, trick: -1, tt: 0, rot: 0, roll: 0, line: 0, mult: 0, inv: 0, lives: 3, labT: 0 }); this.score = 0; this.lives = 3; },
    press(k) { if (k === 'Space' && (!st.air || st.grind >= 0)) { st.vy = st.grind >= 0 ? 6.4 : 7.4; st.air = true; st.grind = -1; SFX.jump(); return; }
      if (st.air && st.grind < 0 && st.trick < 0) { const t = k === 'ArrowLeft' || k === 'KeyA' ? 0 : k === 'ArrowRight' || k === 'KeyD' ? 1 : k === 'ArrowUp' || k === 'KeyW' ? 2 : k === 'ArrowDown' || k === 'KeyS' ? 3 : -1; if (t >= 0) { st.trick = t; st.tt = 0; SFX.move(); } } },
    step(dt) { st.inv = Math.max(0, st.inv - dt); st.labT -= dt; st.v = Math.min(17, 9 + st.x * .005); const px = st.x; st.x += st.v * dt; while (st.next < st.x + 60) spawn();
      for (const o of OB) if (o.on && o.x1 < st.x - 12) { o.on = false; o.m.visible = false; }
      if (st.trick >= 0) { st.tt += dt / .42; if (st.tt >= 1) { st.line += TP[st.trick]; st.mult++; st.lab = TR[st.trick]; st.labT = 1; st.trick = -1; st.tt = 0; SFX.bone(); } }
      if (st.grind >= 0) { const o = OB[st.grind]; st.line += dt * 60; if ((st.sparkT -= dt) < 0) { st.sparkT = .05; SFX.reel(); burst(LW * .38, LH * .62, '#ffd27a', 2, 50); }
        if (!o.on || st.x > o.x1) { st.grind = -1; st.air = true; st.vy = 1; } else st.y = o.h; }
      else if (st.air) { const py = st.y; st.vy -= 20 * dt; st.y += st.vy * dt; const o = surf(st.x);
        if (o && st.vy < 0 && py >= o.h - .08 && st.y <= o.h) { if (st.trick >= 0) return bail(this, 'BAIL'); st.y = o.h; st.vy = 0; st.grind = OB.indexOf(o); st.lab = o.k ? 'RAIL GRIND' : 'LEDGE GRIND'; st.labT = 1; st.mult++; SFX.land(); }
        else if (st.y <= 0) { if (gapAt(st.x)) return bail(this, 'SPLASH'); if (st.trick >= 0) return bail(this, 'BAIL'); st.y = 0; st.vy = 0; st.air = false; st.roll = 0; SFX.land(); } }
      else { st.roll += dt; if (st.roll > .8 && st.line > 0) bank(this); if (gapAt(st.x)) return bail(this, 'SPLASH');
        for (const o of OB) if (o.on && o.k !== 2 && px <= o.x0 + .05 && st.x >= o.x0 - .1) return bail(this, 'BAIL'); }
      if (st.air && st.grind < 0) for (const o of OB) if (o.on && o.k !== 2 && st.y < o.h - .15 && px <= o.x0 + .05 && st.x >= o.x0 - .1) return bail(this, 'BAIL'); },
    draw() { for (let k = 0; k < 3; k++) segs[k].position.x = (Math.floor(st.x / 60) + k - 1) * 60; segs.moon.position.x = st.x + 40;
      for (const m of meshes[1]) if (m.visible) for (const p of m.posts) p.scale.x = 1 / m.scale.x;/* the rail's posts keep their round */
      rider.position.set(st.x, st.y, 0); const tk = st.trick >= 0 ? st.tt : 0; board.rotation.set(0, 0, 0); if (st.trick === 0) board.rotation.z = tk * Math.PI * 2; else if (st.trick === 1) board.rotation.z = -tk * Math.PI * 2; else if (st.trick === 2) board.rotation.y = tk * Math.PI * 2;
      dog.position.y = .2 + (st.trick === 3 ? -.15 : st.air ? .05 : 0); dog.scale.set(1, st.trick === 3 ? .8 : 1, 1); dog.gait(0, 0); rider.visible = !(st.inv > 0 && K.blink(14)); rider.rotation.x = st.grind >= 0 ? Math.sin(K.t * 30) * .03 : 0;
      S.cam.position.set(st.x - 5, 3.2 + st.y * .3, 7.5); S.cam.lookAt(st.x + 4, 1 + st.y * .3, 0); S.draw(K);
      if (st.labT > 0) { c.globalAlpha = clamp(st.labT * 2, 0, 1); K.serif(st.lab.charAt(0) + st.lab.slice(1).toLowerCase(), LW * .5, 52, 15, '#f3ead8', 1); c.globalAlpha = 1; }
      if (st.line > 0) K.caps((st.line | 0) + (st.mult > 1 ? '  X' + st.mult : ''), LW * .5, 66, 7, '#e8b664', 1, 2);
      this.lives = st.lives; K.hud(this.score, 'QUAI DE LA COMMUNE', st.lives, K.hs.skate); },
    exit() { if (S) { S.free(); S = null; segs = []; meshes = [[], [], [], []]; } } }; }
