// ============================================================================
//  Bagel Oven (Fanal, PS1 look): a wood-fired oven on a Mile End night, three boards running from the fire to the baker. The
//  bagels slide down to the beat; LEFT, DOWN or RIGHT as one crosses the brass bar flips it back into the fire. On time is a
//  perfect; late or early, a good; missed ones and wild swings heat the oven, and a full heat gauge burns the batch.
//  The set (kept low-poly): the brick oven with an arch of two-tone voussoirs and a keystone, a steel hood and flue, logs and
//  embers on the hearth, two layers of flame; boards wrapped in burlap between dark rails; peels leaning on the walls, a stack
//  of maple logs, flour sacks, a shelf of sesame bagels; bagels with seeds on them.
// ============================================================================
import { stage, LP, psTex, psGlowTex, THREE } from './ps1.js';

// a small nearest-filtered canvas, for the PS1 picture
const pixTex = (w, h, paint) => { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'); paint(g, w, h); const t = new THREE.CanvasTexture(o); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };

export function bagel(K) { const { c, LW, LH, clamp, lerp, R, RI, SFX, float } = K;
  const NN = 40, NT = Array.from({ length: NN }, () => ({ on: false, t: 0, lane: 0, st: 0, at: 0 })), TRAV = 1.5, ZF = -15, LX = [-1.7, 0, 1.7], PEN = [523, 659, 784, 880, 1047];
  const PAT = [[0, -1, 1, -1, 2, -1, 1, -1], [0, -1, 0, -1, 2, -1, 2, -1], [1, -1, 1, 0, -1, 2, -1, -1], [0, 1, 2, -1, 2, 1, 0, -1], [0, -1, 2, -1, 0, 2, 1, -1], [1, 1, -1, 0, 2, -1, 1, -1], [2, -1, 1, -1, 0, 0, -1, 1], [0, 2, 0, 2, 1, -1, 1, -1]];
  let S = null, dough, fire, fireM, fire2, fire2M, flash = [0, 0, 0], marks = []; const dm = new THREE.Object3D(), col = new THREE.Color();
  const st = { song: 0, bpm: 96, eighth: 0, nextBar: 0, bars: 0, lv: 1, heat: 0, combo: 0, best: 0, ban: 0, lab: '', labT: 0, labC: '' };
  function build() { S = stage({ look: 'retro', fog: 0x1a0c08, fogN: 12, fogF: 30, fov: 55, amb: .5, light: [0, .8, .6], sky: 0x140806 }); const sc = S.scene;
    const o = LP(); o.uvs = 1 / 2; o.boxs(0, 0, ZF - 3.4, 12, 7, 2, 0xa06a50); o.box(-7, 0, -6, 2, 6, 22, 0x7a5040).box(7, 0, -6, 2, 6, 22, 0x7a5040); sc.add(o.mesh(S.mat({ vc: true, map: psTex('brick') })));
    // the oven's mouth: a dark vault, the hearth, logs, an arch of voussoirs, the steel sill, a hood and its flue
    const m = LP(); m.cyl(0, -.1, ZF - 2.4, 3.3, .2, 0x120604, 12, 1, Math.PI / 2).box(0, -.35, ZF - 1.9, 6.6, .35, 1.4, 0x3a1a10);
    for (let a = 0; a <= 10; a++) { const t = Math.PI * a / 10, kc = a === 5 ? 0xc8a070 : a & 1 ? 0x5a2a1a : 0x7a3a24; m.boxc(Math.cos(t) * 3.75, Math.sin(t) * 3.45, ZF - 1.4, a === 5 ? 1.0 : 1.1, a === 5 ? 1.1 : .9, .7, kc, 0, 0, t - Math.PI / 2); }
    m.box(0, -.05, ZF - 1.5, 8, .3, .55, 0x2a2a30).box(0, -.25, ZF - 1.2, 8.2, .2, .2, 0x4a4a52);/* the sill */
    m.box(0, 4.3, ZF - 1.8, 9, .3, 2.2, 0x3a3a42).box(0, 4.6, ZF - 2.1, 7, .9, 1.6, 0x2e2e36).box(0, 5.5, ZF - 2.4, 2.2, 3, 1.2, 0x26262e);/* hood, flue */
    for (const [x, rz] of [[-1.2, .4], [.4, -.3], [1.3, .15]]) m.cyl(x, .1 - .9, ZF - 2.2, .22, 1.8, 0x3a2216, 6, 1, 0, Math.PI / 2 + rz);/* logs in the fire */
    // the boards: burlap over planks, dark rails between the lanes
    for (const x of [-2.55, -.85, .85, 2.55]) m.box(x, 0, -6, .14, .24, 22, 0x2a1810).box(x, .24, -6, .2, .05, 22, 0x4a2a18);
    // peels on the walls, the log stack, flour sacks, a shelf of bagels, a sign
    for (const s of [-1, 1]) { m.cyl(s * 5.6, 0, -4 - s, .07, 5.4, 0x8a5a30, 5, 1, 0, s * .2).box(s * 5.75, 0, -4 - s, 1.0, 1.3, .08, 0x9a6a38, 0, 0, s * .2); }
    for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) { const x = 4.3 + k * .62 + row * .31, y = .3 + row * .55; m.cyl(x, y - .9, -9.5, .3, 1.8, row & 1 ? 0x6a4228 : 0x5a3820, 6, 1, Math.PI / 2).boxc(x, y, -8.58, .42, .42, .04, 0xc8a070); }
    for (const [x, z] of [[-4.6, -9], [-5.2, -7.8], [-4.2, -7.4]]) m.box(x, 0, z, 1.0, .9, .7, 0xe8e0cc).box(x, .9, z, .8, .25, .6, 0xd8d0bc).box(x, .45, z + .36, .6, .3, .02, 0x8a3a2a);
    m.box(-5.6, 2.2, -3, .9, .1, 4, 0x6a4a30).box(5.6, 2.2, -12, .9, .1, 3.5, 0x6a4a30);
    sc.add(m.mesh(S.mat({ vc: true })));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), S.mat({ lit: 0, map: pixTex(128, 32, (g, w, h) => { g.fillStyle = '#1a0c08'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8b664'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#f0d8a0'; g.font = '700 18px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAGELS', w / 2, h / 2 + 1); }) }));
    sign.position.set(0, 5.7, ZF - 1.15); sc.add(sign);
    // the fire: a wide glow and a hot tongue of flame; embers on the hearth
    fireM = S.mat({ color: 0xff7a2a, lit: 0, transparent: true, add: true, map: psGlowTex(), opacity: .9 }); fire = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.5), fireM); fire.position.set(0, 1.6, ZF - 1.6); sc.add(fire);
    fire2M = S.mat({ color: 0xffd060, lit: 0, transparent: true, add: true, map: psGlowTex(), opacity: .8 }); fire2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), fire2M); fire2.position.set(0, 1.1, ZF - 1.9); sc.add(fire2);
    const em = LP(); for (let k = 0; k < 26; k++) em.box(R(-2.8, 2.8), -.05, ZF - 1.9 + R(-.5, .5), R(.12, .3), .08, R(.12, .3), Math.random() < .5 ? 0xff6a1a : 0xffb040, R(0, 3)); sc.add(em.mesh(S.mat({ vc: true, lit: 0 })));
    const b = LP(); b.uvs = 1 / 3; for (let i = 0; i < 3; i++) for (let z = ZF; z < 3; z += 3) b.box(LX[i], 0, z + 1.5, 1.4, .2, 3, 0xd8c09a); b.box(0, -.2, -6, 6.4, .2, 22, 0x3a2418); sc.add(b.mesh(S.mat({ vc: true, map: psTex('wood') })));
    sc.add(new THREE.Mesh(LP().box(0, .22, 0, 5.6, .12, .16, 0xe8b664).geo(), S.mat({ vc: true, lit: 0 })));
    const rg = new THREE.RingGeometry(.5, .62, 16).rotateX(-Math.PI / 2); for (let i = 0; i < 3; i++) { const mk = new THREE.Mesh(rg, S.mat({ color: 0xe8b664, lit: 0, side: THREE.DoubleSide, transparent: true, opacity: .5 })); mk.position.set(LX[i], .24, 0); sc.add(mk); marks.push(mk); }
    // a bagel: a fuller ring, seeds on it (a small nearest texture); a shelf of baked ones
    const seeds = pixTex(32, 32, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let k = 0; k < 46; k++) { g.fillStyle = k % 3 ? '#fff4d8' : '#3a2a22'; g.fillRect((k * 13) % w, (k * 7 + (k >> 2)) % h, 2, 1); } });
    const tor = new THREE.TorusGeometry(.42, .21, 6, 12).rotateX(Math.PI / 2); tor.scale(1, .82, 1);
    dough = new THREE.InstancedMesh(tor, S.mat({ map: seeds }), NN); dough.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NN * 3), 3); dough.frustumCulled = false; sc.add(dough);
    const shelf = new THREE.InstancedMesh(tor, S.mat({ map: seeds }), 12); shelf.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(36), 3);
    for (let k = 0; k < 12; k++) { const right = k >= 6, j = k % 6; dm.position.set((right ? 5.6 : -5.6) + (j & 1 ? .15 : -.15), 2.4 + (j > 3 ? .3 : 0), (right ? -13 : -4.4) + (j >> 1) * .9); dm.rotation.set(R(-.2, .2), R(0, 3), R(-.2, .2)); dm.scale.setScalar(.9); dm.updateMatrix(); shelf.setMatrixAt(k, dm.matrix); col.setRGB(.9, .58 + R(0, .08), .3); shelf.setColorAt(k, col); }
    sc.add(shelf); }
  const beat = () => 60 / st.bpm;
  function bar() { const p = PAT[RI(Math.min(PAT.length, 3 + st.lv))], t0 = st.nextBar, e = beat() / 2, dense = st.lv > 2;
    for (let k = 0; k < 8; k++) { let lane = p[k]; if (lane < 0 && dense && Math.random() < .2 * (st.lv - 2)) lane = RI(3); if (lane < 0) continue; for (const n of NT) if (!n.on) { n.on = true; n.t = t0 + k * e; n.lane = lane; n.st = 0; n.at = 0; break; } }
    st.nextBar += beat() * 4; st.bars++; if (st.bars % 12 === 0) { st.lv++; st.bpm = Math.min(150, st.bpm + 8); st.ban = 2.6; SFX.level(); } }
  function judge(lane) { let best = null, bd = 1; for (const n of NT) if (n.on && n.st === 0 && n.lane === lane) { const d = Math.abs(n.t - st.song); if (d < bd) { bd = d; best = n; } }
    flash[lane] = .15; if (!best || bd > .16) { st.heat = Math.min(100, st.heat + 2); K.sfx.play('shared/wood', { vol: .1, rate: .8, fb: () => K.tone(180, .06, 'triangle', .03) }); return; }
    const per = bd < .06, mult = Math.min(4, 1 + (st.combo / 10 | 0)), p = (per ? 100 : 50) * mult; best.st = 1; best.at = 0; st.combo++; st.best = Math.max(st.best, st.combo); st.heat = Math.max(0, st.heat - 2);
    { const f = PEN[(lane * 2 + st.combo) % 5], m = 12 * Math.log2(f / 440) + 69; K.sfx.note('kalimba', m, { v: .06, fb: () => K.tone(f, .14, 'triangle', .06) }); if (per) K.sfx.note('kalimba', m + 12, { v: .025, at: .02, fb: () => K.tone(f * 2, .1, 'sine', .03, .02) }); } st.lab = per ? 'Perfect' : 'Good'; st.labC = per ? '#e8b664' : '#f3ead8'; st.labT = .5; return p; }
  return { overTitle: '',
    init() { if (!S) build(); for (const n of NT) n.on = false; Object.assign(st, { song: -beat() * 4, bpm: 96, eighth: -8, nextBar: 0, bars: 0, lv: 1, heat: 0, combo: 0, best: 0, ban: 2.6, labT: 0 }); st.song = -60 / 96 * 4; this.score = 0; K.sfx.preload(['shared/kit_kick', 'shared/kit_snare', 'shared/kit_hat', 'shared/wood', 'shared/cajon', 'marimba', 'kalimba']); },
    press(k) { const lane = k === 'ArrowLeft' || k === 'KeyA' ? 0 : k === 'ArrowDown' || k === 'KeyS' || k === 'ArrowUp' || k === 'KeyW' ? 1 : k === 'ArrowRight' || k === 'KeyD' ? 2 : -1; if (lane < 0) return; const p = judge(lane); if (p) this.score += p; },
    step(dt) { st.ban -= dt; st.labT -= dt; for (let i = 0; i < 3; i++) flash[i] = Math.max(0, flash[i] - dt); st.song += dt; while (st.nextBar < st.song + TRAV + beat() * 4) bar();
      const e = beat() / 2; while (st.song >= (st.eighth + 1) * e) { st.eighth++; const k = ((st.eighth % 8) + 8) % 8; if (k % 4 === 0) K.sfx.play('shared/kit_kick', { vol: .38, fb: () => K.tone(70, .16, 'sine', .1, 0, 40) }); if (k % 4 === 2) K.sfx.play('shared/kit_snare', { vol: .18, fb: () => K.hiss(.08, 1800, .05) }); K.sfx.play('shared/kit_hat', { vol: .09, rate: K.R(.98, 1.02), fb: () => K.hiss(.02, 7000, .02) });/* (a real jazz kit: Virtuosity Drums, CC0) */
        if (k === 0) { const f = [131, 147, 110, 98][((st.eighth / 8 | 0) % 4 + 4) % 4]; K.sfx.note('marimba', 12 * Math.log2(f / 440) + 69, { v: .06, fb: () => K.tone(f, beat() * 1.8, 'triangle', .05) }); } }
      for (const n of NT) { if (!n.on) continue; if (n.st === 0 && st.song > n.t + .16) { n.st = 2; n.at = 0; st.combo = 0; st.heat = Math.min(100, st.heat + 12); st.lab = 'Miss'; st.labC = '#e8455a'; st.labT = .5; K.sfx.play('shared/cajon', { vol: .2, rate: .7, fb: () => K.tone(140, .12, 'sawtooth', .03) }); }
        if (n.st) { n.at += dt; if (n.at > .7) n.on = false; } }
      if (st.heat >= 100) { this.overTitle = 'Burnt'; return K.end(); } },
    draw() { let i = 0; for (const n of NT) { if (!n.on) { dm.position.set(0, -50, 0); dm.scale.setScalar(0); dm.updateMatrix(); dough.setMatrixAt(i, dm.matrix); i++; continue; }
        const u = (n.t - st.song) / TRAV; let x = LX[n.lane], y = .35, z = -u * -ZF, s = 1;
        if (n.st === 1) { const a = n.at / .5; z = lerp(0, ZF - .6, Math.min(1, a)); y = .35 + Math.sin(Math.min(1, a) * Math.PI) * 3; s = 1 - Math.max(0, a - .8) * 4; }
        else if (n.st === 2) { y = .35 - n.at * 1.5; x += (n.lane - 1 || 1) * n.at * 3; z = n.at * 2; }
        if (n.st === 0 && u > 1.02) s = 0;
        dm.position.set(x, y, z); dm.rotation.set(n.st === 1 ? n.at * 9 : 0, 0, n.st === 2 ? n.at * 3 : 0); dm.scale.setScalar(Math.max(0, s)); dm.updateMatrix(); dough.setMatrixAt(i, dm.matrix);
        col.setRGB(n.st === 1 ? .95 : .86, n.st === 1 ? .66 : .74, n.st === 1 ? .32 : .55); if (n.st === 2) col.multiplyScalar(.5); dough.setColorAt(i, col); i++; }
      dough.instanceMatrix.needsUpdate = true; dough.instanceColor.needsUpdate = true;
      for (let k = 0; k < 3; k++) { marks[k].material.uniforms.uOpacity.value = .45 + flash[k] * 3.5; marks[k].scale.setScalar(1 + flash[k] * 2); }
      fireM.uniforms.uOpacity.value = .75 + Math.sin(K.t * 13) * .08 + Math.sin(K.t * 7.3) * .07 + st.heat / 400; fireM.uniforms.uColor.value.setRGB(1, .45 + st.heat / 300, .15);
      fire2M.uniforms.uOpacity.value = .55 + Math.sin(K.t * 17) * .12 + st.heat / 300; fire2.scale.set(1 + Math.sin(K.t * 9) * .08, 1 + Math.sin(K.t * 11.3) * .12 + st.heat / 250, 1);/* the flame licks */
      const pulse = Math.max(0, 1 - ((st.song / beat()) % 1 + 1) % 1 * 4) * .06; S.cam.position.set(0, 3.4 + pulse, 4.4); S.cam.lookAt(0, 0, -6.5); S.draw(K);
      if (st.labT > 0) { c.globalAlpha = clamp(st.labT * 3, 0, 1); K.serif(st.lab, LW / 2, 64, 16, st.labC, 1); c.globalAlpha = 1; }
      if (st.combo >= 5) K.caps(st.combo + ' IN A ROW', LW / 2, 78, 6, 'rgba(243,234,216,.75)', 1, 2);
      K.hud(this.score, 'BATCH ' + st.lv + '  ·  ' + st.bpm + ' BPM', -1, K.hs.bagel); c.fillStyle = 'rgba(243,234,216,.16)'; c.fillRect(8, LH - 10, 100, 3); c.fillStyle = st.heat > 70 && K.blink(6) ? '#e8455a' : '#f08a2a'; c.fillRect(8, LH - 10, st.heat, 3);
      K.caps('HEAT', 8, LH - 14, 5.5, 'rgba(243,234,216,.6)', 0, 2); K.banner(st.lv > 1 ? 'Batch ' + st.lv : 'Fire is hot', st.ban, st.lv > 1 ? 'FASTER' : ''); },
    exit() { if (S) { S.free(); S = null; marks = []; } } }; }
