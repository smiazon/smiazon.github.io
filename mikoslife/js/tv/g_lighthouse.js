// ============================================================================
//  Lighthouse (Fanal, PS1 look): a keeper's night on the St. Lawrence. Boats come in out of the fog headed for the reef; hold the
//  beam on one (LEFT RIGHT turn it) until its lantern turns gold, and it steers for the harbour mouth. SPACE fires a flare that lights
//  a wide arc at once, then has to recharge. A boat that reaches the reef unlit is lost. The fog thickens as the night goes on.
//  The set: a tapered tower with red bands, a gallery and railing, a lantern room with mullions under a domed cap, the keeper's
//  house; rocks and foam on the reef, a plank pier, a moon and its glitter on the swell. The beam is six crossed fans with a
//  soft gradient (bright at the lens, fading along its length and out to its edges), additive, so it reads as light, not a cone.
//  Boats of three kinds (trawler, sloop, tug): shaped hulls with a sheer stripe, decks, cabins with lit windows, masts and lights.
// ============================================================================
import { stage, LP, psGlowTex, THREE } from './ps1.js';

const cv = (w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; return o; };
const texOf = (o, rep = true) => { const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// the beam's light, across its width
function beamTex() { const w = 64, o = cv(w, 4), g = o.getContext('2d'), im = g.createImageData(w, 4), d = im.data;/* across only: a soft bell, a little hot in the middle (the fade along is in the vertex colours) */
  for (let y = 0; y < 4; y++) for (let x = 0; x < w; x++) { const u = (x + .5) / w - .5, k = Math.min(1, Math.exp(-u * u / .07) * .85 + Math.exp(-u * u / .01) * .2) * 255, i = (y * w + x) * 4; d[i] = k; d[i + 1] = k * .92; d[i + 2] = k * .72; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return texOf(o, false); }
function waterTex() { const n = 256, o = cv(n, n), g = o.getContext('2d'), r = rng(9); g.fillStyle = '#0e1e3c'; g.fillRect(0, 0, n, n);
  for (let k = 0; k < 90; k++) { const x = r() * n, y = r() * n, w = 18 + r() * 60; g.fillStyle = r() < .55 ? 'rgba(80,110,170,.2)' : 'rgba(2,6,20,.35)'; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.ellipse(x + ox, y + oy, w / 2, 1.5 + r() * 2.5, 0, 0, 6.2832); g.fill(); } }
  return texOf(o); }

export function lighthouse(K) { const { c, LW, LH, clamp, lerp, R, RI, SFX, float, glow } = K;
  const NB = 8, B = Array.from({ length: NB }, () => ({ on: false, th: 0, r: 0, sp: 0, lit: 0, safe: false, m: null, mat: null, bob: 0 })), RE = 13, TH = 1.32, NEED = 1.1;
  let S = null, beam, beamM, water, lamp, halo; const v3 = new THREE.Vector3();
  const st = { beam: 0, flare: 0, cool: 0, lv: 1, home: 0, lives: 3, spawn: 0, ban: 0 };
  const pos = (th, r, out) => out.set(Math.sin(th) * r, 0, -Math.cos(th) * r);
  function build() { S = stage({ fog: 0x0a1226, fogN: 18, fogF: 75, fov: 56, amb: .4, light: [.2, .7, .7], sky: 0x0a1226 }); const sc = S.scene;
    const w = LP({ jitter: .02 }); w.uvs = 1 / 10; for (let x = -90; x < 90; x += 10) for (let z = -90; z < 20; z += 10) w.quad(x + 5, 0, z + 5, 10, 10, 0x8a98b8); water = w.mesh(S.mat({ vc: true, map: waterTex(), lit: 0 })); water.userData.noShadow = true; sc.add(water);
    // the moon, and its road of glitter on the swell
    const moon = new THREE.Mesh(LP({ jitter: 0 }).sph(0, 0, 0, 5, 5, 5, 0xf4efe0).geo(), S.mat({ vc: true, lit: 0, noFog: true })); moon.position.set(-52, 13, -95); sc.add(moon);
    const gli = new THREE.Mesh(LP({ jitter: 0 }).quad(0, 0, 0, 7, 70, 0x8a96b0).geo(), S.mat({ vc: true, map: psGlowTex(), transparent: true, add: true, opacity: .5, lit: 0, noFog: true })); gli.position.set(-20, .02, -50); gli.rotation.y = -.5; gli.userData.noShadow = true; sc.add(gli);
    // the reef, the point, the pier: rocks of ellipsoids, foam about them
    const r = LP({ jitter: .06 }), RK = [0x2a2830, 0x34303a, 0x26242c];
    for (let a = -1.3; a < TH - .2; a += .07) { const rr = RE + R(-1, 1), x = Math.sin(a) * rr, z = -Math.cos(a) * rr, s = R(.9, 2.1); r.sph(x, .1, z, s, s * R(.5, .9), s * R(.8, 1.2), RK[RI(3)], 0, R(0, 3));
      if (Math.random() < .6) r.sph(x + R(-.8, .8), -.12, z + R(-.8, .8), s * 1.6, .1, s * 1.5, 0xc8d4e8, 0, R(0, 3)); }
    for (let k = 0; k < 40; k++) { const x = R(-5, 5), z = R(-1.5, 6); if (Math.hypot(x, z) < 2.8 || (x > 1 && x < 4.8 && z > 1 && z < 4.2)) continue; r.sph(x, R(-.2, .5), z, R(2, 4), R(1.5, 2.4), R(2, 4), RK[RI(3)], 0, R(0, 3)); }/* the point */
    r.box(0, -.5, 2, 7, 1.6, 6, 0x3a3640).box(-3, -.5, 7, 14, 1.2, 6, 0x2a2830).box(10, -.5, 8, 18, 1.4, 10, 0x34303a);/* the shore under it */
    for (let k = 0; k < 6; k++) { const a = TH + .12, x = Math.sin(a) * (RE - 4 + k * 1.6), z = -Math.cos(a) * (RE - 4 + k * 1.6); r.box(x, .3, z, 1.5, .1, 1.7, 0x6a5440, -a); for (const s of [-1, 1]) r.cyl(x + Math.cos(a) * s * .6, -.6, z + Math.sin(a) * s * .6, .09, 1.05, 0x3a2e26, 6); }/* the pier: planks on piles */
    // the tower: a plinth, a tapered shaft with two red bands, a door and slit windows, the gallery and its rail, the lantern's frame, the cap
    const rad = y => 1.3 - .36 * (y - 1.5) / 5.5, WH = 0xece6d8, RD = 0xb33a36, DK = 0x24222a;
    r.cyl(0, .8, 0, 1.7, .7, 0x8a8478, 20).cyl(0, 1.5, 0, 1.3, 5.5, WH, 24, .72);
    for (const y0 of [2.5, 4.6]) r.cyl(0, y0, 0, rad(y0) + .015, .85, RD, 24, (rad(y0 + .85) + .015) / (rad(y0) + .015));
    r.box(0, 1.5, 1.26, .55, 1.0, .2, 0x3a2a24).sph(0, 2.5, 1.26, .55, .3, .2, 0x3a2a24); for (const y of [3.7, 5.8]) r.box(0, y, rad(y) - .02, .2, .4, .1, 0x1a1c28);
    r.cyl(0, 6.95, 0, 1.3, .16, DK, 24).cyl(0, 6.75, 0, 1.02, .2, DK, 20, 1.25);/* gallery deck, its corbel */
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; r.cyl(Math.sin(a) * 1.22, 7.1, Math.cos(a) * 1.22, .02, .6, DK, 4).boxc(Math.sin(a) * 1.22, 7.7, Math.cos(a) * 1.22, .4, .04, .04, DK, a + Math.PI / 2); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; r.boxc(Math.sin(a) * .7, 7.75, Math.cos(a) * .7, .05, 1.2, .05, DK); }
    r.cyl(0, 7.1, 0, .74, .1, DK, 16).cyl(0, 8.35, 0, .86, .12, DK, 16).cone(0, 8.47, 0, .84, .6, DK, 16).ball(0, 9.1, 0, .1, DK).cyl(0, 9.1, 0, .015, .6, DK, 4);
    // the keeper's house beside it
    r.box(2.9, 1.1, 2.6, 2.4, 1.6, 2.0, 0xd8d2c4).boxc(2.9, 2.7, 2.6, 2.6, 1.45, 1.45, 0x5a2a2a, 0, Math.PI / 4).box(3.6, 2.6, 2.3, .3, 1.0, .3, 0x6a4a3a);
    sc.add(r.mesh(S.mat({ vc: true, rough: .8 })));
    const lm = LP({ jitter: 0 }); lm.cyl(0, 7.2, 0, .68, 1.15, 0xfff2c0, 16).quad(2.5, 1.95, 3.62, .5, .6, 0xffc878, 0, 0).quad(3.3, 1.95, 3.62, .5, .6, 0xffc878, 0, 0);/* the lantern's glass; the keeper's windows */
    lamp = new THREE.Mesh(lm.geo(), S.mat({ vc: true, lit: 0 })); sc.add(lamp);
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: psGlowTex(), color: 0xffe6b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(5); halo.position.set(0, 7.8, 0); sc.add(halo);
    // the beam: six crossed fans, narrow at the lens and wide at the end, the gradient texture on each
    const bg = new THREE.BufferGeometry(), L = 46, w0 = .5, w1 = 7, P = [], U = [], C = [], FS = [[0, .2], [.04, 1], [.25, .8], [.55, .45], [.8, .18], [1, 0]];/* (station along, brightness) */
    for (let f = 0; f < 6; f++) { const a = f * Math.PI / 6, ca = Math.cos(a), sa = Math.sin(a), q = (s, k) => { const t = FS[k][0], w = w0 + (w1 - w0) * t; P.push(s * w * ca, s * w * sa, -L * t); U.push(s < 0 ? 0 : 1, .5); C.push(FS[k][1], FS[k][1], FS[k][1]); };
      for (let k = 0; k < FS.length - 1; k++) { q(-1, k); q(1, k); q(1, k + 1); q(-1, k); q(1, k + 1); q(-1, k + 1); } }
    bg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); bg.computeVertexNormals(); bg.computeBoundingSphere();
    beamM = S.mat({ vc: true, color: 0xffe6a8, lit: 0, transparent: true, add: true, opacity: .16, side: THREE.DoubleSide, map: beamTex() }); beam = new THREE.Mesh(bg, beamM); beam.position.set(0, 7.8, 0); beam.userData.noShadow = true; sc.add(beam);
    // the boats: three kinds of hull, nose +z; the lantern and lit cabin windows apart (their colour tells lit or not)
    const kinds = [0, 1, 2].map(kd => { const h = LP({ jitter: .02 }), l = LP({ jitter: 0 }), HC = [0x7a2a2a, 0x1e3a5a, 0x2a2a30][kd];
      h.sph(0, .02, -.1, 1.5, .8, 3.2, HC).sph(0, .05, .9, 1.1, .75, 1.9, HC).sph(0, .12, -.1, 1.53, .08, 3.24, 0xe8e2d6).sph(0, .14, .9, 1.13, .08, 1.94, 0xe8e2d6)/* hull, bow, sheer stripe */
        .box(0, .3, -.1, 1.0, .08, 2.4, 0x8a6a4a).sph(0, -.15, -1.9, 1.3, .12, 1.2, 0xd8e2f0).sph(.2, -.15, -2.7, .9, .08, 1.4, 0xb8c8e0);/* deck, wake */
      if (kd === 0) { h.box(0, .36, -.5, 1.0, .8, 1.1, 0xe8e2d6).box(0, 1.1, -.5, 1.1, .08, 1.2, 0x3a3a40).cyl(0, .3, .7, .05, 2.2, 0x2a2026, 6).boxc(0, 1.8, .2, .04, .04, 1.4, 0x2a2026, 0, -.6);/* trawler: wheelhouse, mast, boom */
        l.boxc(0, 2.55, .7, .26, .26, .26, 0xffffff).quad(0, .78, .06, .8, .3, 0xffd08a, 0, 0).quad(.51, .78, -.5, .7, .3, 0xffd08a, 0, Math.PI / 2).quad(-.51, .78, -.5, .7, .3, 0xffd08a, 0, -Math.PI / 2); }
      else if (kd === 1) { h.box(0, .36, -.7, .8, .4, 1.0, 0xd8d0c0).cyl(0, .3, .3, .06, 3.6, 0xd8d0c0, 6).sph(0, 1.0, -.4, .14, .14, 1.5, 0xe8e0d0, -.05).boxc(0, .9, -.5, .03, .03, 1.7, 0x6a5a4a);/* sloop: low cabin, tall mast, furled sail on the boom */
        l.boxc(0, 3.95, .3, .2, .2, .2, 0xffffff).quad(.41, .52, -.7, .6, .2, 0xffd08a, 0, Math.PI / 2).quad(-.41, .52, -.7, .6, .2, 0xffd08a, 0, -Math.PI / 2); }
      else { h.box(0, .36, -.2, 1.1, .7, 1.4, 0xb83a2a).box(0, 1.0, -.1, .9, .5, .8, 0xe8e2d6).box(0, 1.5, -.1, 1.0, .06, .9, 0x2a2a30).cyl(0, .9, -.9, .2, .9, 0x1a1a1e, 10).sph(0, -.02, 1.75, .9, .4, .3, 0x1a1a1e);/* tug: house, bridge, funnel, bow fender */
        l.boxc(0, 1.85, -.1, .22, .22, .22, 0xffffff).quad(0, 1.25, .31, .7, .25, 0xffd08a, 0, 0).quad(.46, 1.25, -.1, .6, .25, 0xffd08a, 0, Math.PI / 2).quad(-.46, 1.25, -.1, .6, .25, 0xffd08a, 0, -Math.PI / 2); }
      return [h.geo(), l.geo()]; });
    B.forEach((b, i) => { const [hg, lg] = kinds[i % 3]; b.mat = S.mat({ vc: true, rough: .55 }); b.m = new THREE.Group(); b.m.add(new THREE.Mesh(hg, b.mat)); const ln = new THREE.Mesh(lg, S.mat({ vc: true, color: 0xff7050, lit: 0, noFog: true })); b.m.add(ln); b.lan = ln; b.m.visible = false; sc.add(b.m); }); }
  function spawn() { for (const b of B) if (!b.on) { b.on = true; b.th = R(-1.1, .95); b.r = 62; b.sp = R(2.8, 3.8) + st.lv * .35; b.lit = 0; b.safe = false; b.m.visible = true; b.bob = R(0, 6); b.lan.material.uniforms.uColor.value.set(0xff7050); b.mat.uniforms.uColor.value.set(0xffffff); return; } }
  return { overTitle: '',
    init() { if (!S) build(); for (const b of B) { b.on = false; b.m.visible = false; } Object.assign(st, { beam: 0, flare: 0, cool: 0, lv: 1, home: 0, lives: 3, spawn: 1, ban: 2.6 }); this.score = 0; this.lives = 3; S.env.uFogF.value = 75; },
    press(k) { if (k === 'Space' && st.cool <= 0) { st.cool = 9; st.flare = 1; SFX.gold(); for (const b of B) if (b.on && !b.safe && Math.abs(b.th - st.beam) < .62) b.lit += .8; } },
    step(dt) { st.ban -= dt; st.cool -= dt; st.flare = Math.max(0, st.flare - dt * 1.5); st.beam = clamp(st.beam + K.hx() * 1.25 * dt, -1.3, 1.2);
      let n = 0; for (const b of B) if (b.on) n++; if ((st.spawn -= dt) <= 0 && n < Math.min(NB, 1 + st.lv)) { spawn(); st.spawn = R(3.5, 6) - Math.min(2, st.lv * .25); }
      for (const b of B) { if (!b.on) continue; b.bob += dt;
        if (!b.safe) { if (Math.abs(b.th - st.beam) < .15 + .02 * (60 - b.r) / 60) { b.lit += dt; if ((b.tick = (b.tick || 0) - dt) < 0) { b.tick = .12; K.tone(700 + b.lit * 500, .03, 'sine', .025); } } else b.lit = Math.max(0, b.lit - dt * .3);
          if (b.lit >= NEED) { b.safe = true; SFX.heart(); b.lan.material.uniforms.uColor.value.set(0xffd27a); b.mat.uniforms.uColor.value.set(0xfff0d0); }
          b.r -= b.sp * dt; if (b.r < RE + .5) { b.on = false; b.m.visible = false; st.lives--; this.lives = st.lives; K.shake = .4; SFX.hit(); float(LW / 2, 70, 'ON THE REEF', '#e8455a'); if (st.lives <= 0) { this.overTitle = 'Lost at sea'; return K.end(); } } }
        else { const d = TH - b.th; b.th += clamp(d, -.35 * dt, .35 * dt); b.r -= b.sp * (Math.abs(d) < .1 || b.r > RE + 5 ? 1 : 0) * dt;
          if (b.r < RE - 2) { b.on = false; b.m.visible = false; st.home++; const p = 50 + st.lv * 10; this.score += p; SFX.bone(); float(LW * .8, 70, '+' + p); if (st.home % 6 === 0) { st.lv++; st.ban = 2.6; SFX.level(); S.env.uFogF.value = Math.max(42, 75 - st.lv * 5); } } } } },
    draw() { beam.rotation.y = -st.beam; beamM.uniforms.uOpacity.value = .36 + st.flare * .3; beam.scale.set(1 + st.flare * 3.5, 1 + st.flare * 1.5, 1); water.position.set(Math.sin(K.t * .3) * 1.2, -.2, (K.t * .8) % 10);
      halo.material.opacity = .75 + st.flare * .25 + Math.sin(K.t * 3) * .04; halo.scale.setScalar(5 + st.flare * 4);
      for (const b of B) if (b.on) { pos(b.th, b.r, b.m.position); b.m.position.y = Math.sin(b.bob * 2) * .12; b.m.rotation.set(Math.sin(b.bob * 1.6) * .06, -b.th + (b.safe ? (TH - b.th) * .5 : 0), Math.sin(b.bob * 1.3) * .08); }
      S.cam.position.set(2 + st.beam * 3, 13, 15); S.cam.lookAt(st.beam * 12, 0, -24); S.draw(K);
      for (const b of B) { if (!b.on || b.safe || b.lit <= 0) continue; v3.copy(b.m.position); v3.y += 2.6; v3.project(S.cam); if (v3.z > 1) continue; const x = (v3.x + 1) / 2 * LW, y = (1 - v3.y) / 2 * LH;
        c.strokeStyle = 'rgba(243,234,216,.25)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 6, 0, 6.2832); c.stroke(); c.strokeStyle = '#e8b664'; c.beginPath(); c.arc(x, y, 6, -1.5708, -1.5708 + 6.2832 * clamp(b.lit / NEED, 0, 1)); c.stroke(); }
      K.hud(this.score, 'HOME ' + st.home, st.lives, K.hs.lighthouse); c.fillStyle = 'rgba(243,234,216,.16)'; c.fillRect(LW - 38, LH - 10, 30, 3); c.fillStyle = st.cool <= 0 ? '#e8b664' : 'rgba(232,182,100,.5)'; c.fillRect(LW - 38, LH - 10, 30 * clamp(1 - st.cool / 9, 0, 1), 3);
      K.caps('FLARE', LW - 8, LH - 14, 5.5, 'rgba(243,234,216,.6)', 2, 2); K.banner(st.lv > 1 ? 'Night ' + st.lv : 'Fog on the river', st.ban, st.lv > 1 ? 'THICKER FOG' : ''); },
    exit() { if (S) { S.free(); S = null; } } }; }
