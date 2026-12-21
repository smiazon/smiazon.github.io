// ============================================================================
//  Métro (Fanal, modern look, horror): 3 a.m., after the big shake. The whole STM network is dark and shut, and the one person
//  still under is the night-shift mechanic in the cab of a train at a random station. The walkie-talkie tells it in a few lines;
//  a later call names the station whose stairs held. Drive there through the dark: UP power, DOWN brake. Fallen concrete across
//  the track (hit it fast and that's the end), cracked sections and flooded track behind a 30 board (too fast and the roof
//  comes down ahead, or the water trips the power), dead lamps, sounds in the dark, and something on the tracks now and then.
//  Change lines at Berri-UQAM, Lionel-Groulx, Jean-Talon or Snowdon, or turn back: E (or SPACE) gets out at a platform; walk with
//  the arrows, over the footbridge to another platform or another line's hall, and E boards the train waiting there. At the way
//  out the shutter is up: walk up the stairs into the night. Stand still too long, in a tunnel or on foot, and it finds you.
//  M shows the worn network diagram. Files: g_metro_net.js (the lines, the map), g_metro_world.js (the set).
// ============================================================================
import { stage, THREE } from './ps1.js';
import { LINES, ST, stAt, term, pickTrip, mapCanvas } from './g_metro_net.js';
import { buildWorld, drawName, drawDir, LX, D, HX } from './g_metro_world.js';

const VMAX = 22, ACC = 2.8, BRK = 4.2, SLOW = 8.6, NSEG = 26;
const comp = (F, G) => ({ x: F.x + F.s * G.x, z: F.z + F.s * G.z, s: F.s * G.s });
const place = (o, F, x, y, z) => { o.position.set(F.x + F.s * x, y, F.z + F.s * z); o.rotation.set(0, F.s > 0 ? 0 : Math.PI, 0); o.visible = true; };
const toL = (F, wx, wz, out) => { out.x = (wx - F.x) * F.s; out.z = (wz - F.z) * F.s; return out; };
const MXr = r => ({ ...r, x0: LX - r.x1, x1: LX - r.x0, z0: 50 - r.z1, z1: 50 - r.z0, a0: r.a0 != null ? 50 - r.a0 : null, a1: r.a1 != null ? 50 - r.a1 : null });
// the walkable floor of a hall, in hall coordinates (the platform side by our track; the other is its half-turn twin)
const HALLR = [{ x0: 1.75, x1: 4.2, z0: -9, z1: 59, y: 1.1 }, { x0: 4.2, x1: 6.0, z0: -9, z1: 11, y: 1.1 }, { x0: 4.2, x1: 6.0, z0: 23, z1: 59, y: 1.1 },
  { x0: 4.2, x1: 6.0, z0: 11, z1: 23.4, y: 1.1, ax: 'z', a0: 11, a1: 23, y1: 5.0 }];
const RADIO = ['Control to night crew. Drop the repairs.', 'That was a big one. Every line is down.', "Gates are shut till five. You're the only one under.", "Hold on. We're looking for a way up."];

export function metro(K) { const { c, LW, LH, clamp, R } = K;
  let S = null, W = null, mapC = null, spot = null, pts = [];
  const pool = { seg: [], hall: [], train: [], gap: [], door: [], deb: [], crack: [], water: [], board: [], end: [] };
  const free = { hall: [], train: [], gap: [], door: [], deb: [], crack: [], water: [], board: [] };
  const HZ = [], _v = { x: 0, z: 0 }, _w = new THREE.Vector3();
  let run = null, L = null, mine = null, G = null;
  const st = { mode: 'cab', t: 0, p: 0, v: 0, pOff: 0, idle: 0, foot: 0, px: 0, pz: 0, py: 1.1, h: 0, bob: 0, stepT: 0, passed: 0, kPass: 0, exit: '', start: '', known: false,
    toast: '', toastT: 0, toastC: '#f3ead8', map: 0, autoMap: 0, endT: 0, endK: '', shock: 0, shockT: 0, flick: 0, figT: 0, fig: null, r7: false, r9: false, prompt: '', board: null, dustA: .35, demo: false, lever: 0, runs: 0, sfxT: 0 };
  const radio = { q: [], cur: null, n: 0, hold: 0, gap: 0 };
  const say = s => radio.q.push(s);

  // ---------------------------------------------------------------- build (first init or the title's live picture)
  function build() { S = stage({ look: 'modern', fog: 0x000000, sky: 0x000000, fogN: 8, fogF: 115, fov: 66, far: 260, amb: .08, light: [.2, 1, .2], shadows: false, bloom: .9, exposure: 1.15, vignette: .6 });
    S.sun.intensity = 0; S.hemi.intensity = .35; W = buildWorld(S); const sc = S.scene;
    spot = new THREE.SpotLight(S.lin(0xfff0d8), 0, 130, .5, .6, 1.25); S.cam.add(spot, spot.target);
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(S.lin(0xff9a48), 0, 15, 1.8); sc.add(l); pts.push(l); }
    for (let i = 0; i < NSEG; i++) pool.seg.push(W.seg());
    for (let i = 0; i < 4; i++) free.hall.push(W.hall()); for (let i = 0; i < 6; i++) free.train.push(W.train());
    for (let i = 0; i < 2; i++) { free.gap.push(W.gap()); free.door.push(W.door()); free.crack.push(W.crackZ()); free.water.push(W.water()); pool.end.push(W.end()); }
    for (let i = 0; i < 4; i++) { free.deb.push(W.debris()); free.board.push(W.board()); }
    mine = free.train.pop(); mapC = mapCanvas(800, 512); }
  const take = k => { const o = free[k].pop(); return o || null; }, give = (k, o) => { if (!o) return; o.visible = false; free[k].push(o); };

  // ---------------------------------------------------------------- a ride: a line, a station, a way, a frame (p 0 at that station's mark)
  function startRun(li, i0, dir, F) { const n = LINES[li].st.length; run = { li, i0, dir, F, kEnd: dir > 0 ? n - 1 - i0 : i0, back: !LINES[li].st[i0 - dir] }; st.p = 0; st.v = 0; st.kPass = 0; st.runs++; genHazards(); }
  const idxAt = k => run.i0 + run.dir * k, nameAt = k => stAt(run.li, idxAt(k));
  function genHazards() { for (const h of HZ) dropObj(h); HZ.length = 0; const first = st.runs === 1;
    for (let k = 0; k < run.kEnd; k++) { const a = k * D + 10, b = (k + 1) * D - 60, calm = first && k === 0; let z0 = -1, z1 = -1;
      if (calm) { HZ.push({ t: 'deb', p: a + 115 }); continue; }
      const r = Math.random(); if (r < .24 || r > .78) { z0 = a + 45 + Math.random() * 45; z1 = z0 + 40; const t = r < .24 ? 'crack' : 'water'; HZ.push({ t, p: z0 }, { t: 'board', p: z0 - 32 }); }
      if (Math.random() < .5) { let p = a + 70 + Math.random() * (b - a - 80); if (p > z0 - 40 && p < z1 + 12) p = z1 + 16; if (p < b - 6) HZ.push({ t: 'deb', p }); }
      if (Math.random() < .4) HZ.push({ t: 'cut', p: a + Math.random() * 50, len: 70 });
      if (Math.random() < .3) HZ.push({ t: 'fig', p: a + 50 + Math.random() * 70, side: Math.random() < .4 }); } }
  function dropObj(h) { if (!h.o) return; const k = h.t === 'deb' ? 'deb' : h.t; if (free[k]) give(k, h.o); h.o = null; }

  // ---------------------------------------------------------------- a station as it is laid out around the train: the halls, their trains, the passages, the way up
  function layout(k) { const idx = idxAt(k), name = nameAt(k), F = comp(run.F, { x: 0, z: -k * D, s: 1 }); const Lo = { k, F, name, halls: [], trains: [], gaps: [], doors: [], rects: [] };
    hall(Lo, F, run.li, idx, run.dir, true); let j = 1; for (const [li, i] of ST[name].on) if (li !== run.li) { hall(Lo, comp(F, { x: HX * j, z: 0, s: 1 }), li, i, 1, false); j++; }
    const n = Lo.halls.length; for (let i = 0; i < n - 1; i++) { const g = take('gap'); if (g) { place(g, Lo.halls[i].F, 0, 0, 0); Lo.gaps.push(g); } }
    const d = take('door'); if (d) { place(d, Lo.halls[n - 1].F, 0, 0, 0); Lo.doors.push(d); }
    place(W.sortie, F, 0, 0, 0);
    Lo.rects.push({ F, x0: -9.65, x1: 6.05 + HX * (n - 1), z0: 23.4, z1: 26.6, y: 5 }, { F, x0: -12, x1: -9.6, z0: 23.4, z1: 26.6, y: 5 });
    Lo.open = st.known && name === st.exit; Lo.rects.push({ F, x0: Lo.open ? -20 : -19.3, x1: -12, z0: 23.4, z1: 26.6, y: 5, ax: 'x', a0: -12, a1: -20, y1: 9 }); if (Lo.open) Lo.rects.push({ F, x0: -25.6, x1: -20, z0: 23.4, z1: 26.6, y: 9 });
    return Lo; }
  function hall(Lo, F, li, idx, dirA, base) { const o = take('hall'); if (!o) return; place(o, F, 0, 0, 0); const col = LINES[li].col, nm = stAt(li, idx);
    o.tileMat.uniforms.uColor.value.set(col); drawName(o.signs.nm, nm, col); drawDir(o.signs.dr, LINES[li].n, col, term(li, dirA)); drawDir(o.signs.dl, LINES[li].n, col, term(li, -dirA));
    Lo.halls.push({ o, F, li }); for (const r of HALLR) Lo.rects.push({ F, ...r }, { F, ...MXr(r) });
    const st2 = LINES[li].st; if (!base && st2[idx + dirA]) parked(Lo, F, li, idx, dirA); if (st2[idx - dirA]) parked(Lo, comp(F, { x: LX, z: 50, s: -1 }), li, idx, -dirA); }
  function parked(Lo, F, li, idx, dir) { const o = take('train'); if (!o) return; place(o, F, 0, 0, 0); o.children[1].material = W.mats.win; Lo.trains.push({ o, F, li, idx, dir }); }
  function unlayout() { if (!L) return; for (const h of L.halls) give('hall', h.o); for (const t of L.trains) give('train', t.o); for (const g of L.gaps) give('gap', g); for (const d of L.doors) give('door', d); W.sortie.visible = false; L = null; }

  // ---------------------------------------------------------------- the world around p each frame: tunnel pieces, the station near, hazards' props, lamps
  function sync(pRef) { const kc = Math.max(0, Math.ceil((pRef - 40) / D)), want = kc <= run.kEnd && pRef > kc * D - 170 ? kc : -1;
    if ((st.mode === 'cab' || st.mode === 'attract' || st.mode === 'crash' || (st.mode === 'dying' && st.endK === 'cab')) && (L ? L.k : -1) !== want) { unlayout(); if (want >= 0) L = layout(want); }
    const pMax = run.kEnd * D + 70, pMin = run.back ? -70 : -1e9, j0 = Math.floor((pRef - 70) / 10);
    for (let i = 0; i < NSEG; i++) { const j = j0 + i, g = pool.seg[i], p0 = j * 10, kk = Math.round((p0 + 25) / D), inSt = kk >= 0 && kk <= run.kEnd && p0 >= kk * D - 60 && p0 < kk * D + 10;
      if (inSt || p0 < pMin || p0 >= pMax) { g.visible = false; continue; } place(g, run.F, 0, 0, -p0); g.userData.p0 = p0; g.lamp.visible = !cutAt(p0 + 5) && st.flick <= 0; }
    // the ends of the line
    const e0 = pool.end[0], e1 = pool.end[1]; if (pMax - pRef < 160) place(e0, run.F, 0, 0, -pMax); else e0.visible = false; if (run.back && pRef < 100) place(e1, comp(run.F, { x: LX, z: 70, s: -1 }), 0, 0, 0); else e1.visible = false;
    for (const h of HZ) { const near = h.p > pRef - 60 && h.p < pRef + 230 && !h.gone;
      if (!near || h.t === 'cut' || h.t === 'fig') { if (h.o) dropObj(h); continue; }
      if (!h.o) { h.o = take(h.t === 'deb' ? 'deb' : h.t); if (!h.o) continue; } place(h.o, run.F, 0, 0, -h.p); if (h.t === 'deb' && h.hit) { h.o.scale.y = Math.max(.35, 1 - h.hit * .6); } else h.o.scale.y = 1; }
    for (const z of free.crack) z.visible = false; for (const z of HZ) if (z.t === 'crack' && z.o) z.o.spark.visible = Math.random() < .25; }
  const cutAt = p => { for (const h of HZ) if (h.t === 'cut' && p > h.p && p < h.p + h.len) return true; return false; };

  // ---------------------------------------------------------------- lights: the beam (headlights or a torch) and the four nearest emergency lamps
  const cand = []; function lights() { const cam = S.cam.position; cand.length = 0;
    for (const g of pool.seg) if (g.visible && g.lamp.visible) { const F = run.F, q = g.lampP; cand.push(F.x + F.s * q.x, q.y, F.z + F.s * (q.z - g.userData.p0)); }
    if (L) for (const h of L.halls) for (const [x, y, z] of W.hallLamps) { const F = h.F; cand.push(F.x + F.s * x, y, F.z + F.s * z); }
    const used = [-1, -1, -1, -1]; for (let n = 0; n < 4; n++) { let bi = -1, bd = 900; for (let i = 0; i < cand.length; i += 3) { if (used.includes(i)) continue; const d = (cand[i] - cam.x) ** 2 + (cand[i + 1] - cam.y) ** 2 + (cand[i + 2] - cam.z) ** 2; if (d < bd) { bd = d; bi = i; } }
      used[n] = bi; const l = pts[n]; if (bi < 0) { l.intensity = 0; continue; } l.position.set(cand[bi], cand[bi + 1], cand[bi + 2]); l.intensity = (st.flick > 0 ? (Math.random() < .5 ? 0 : 1.2) : 3.6) * (st.mode === 'foot' ? 1.4 : 1); }
    const open = L && L.open; W.sortie.shutter.visible = !open; W.sortie.sky.visible = !!open; W.sortie.snow.visible = !!open; W.sortie.light.intensity = open ? 5 : 0; }

  // ---------------------------------------------------------------- the camera, the beam and the props each frame
  function view(dt) { const cam = S.cam;
    if (st.mode === 'foot' || (st.mode === 'dying' && st.endK === 'foot') || (st.mode === 'won')) { const y = st.py + 1.62 + Math.sin(st.bob) * .035, f = st.h;
      cam.position.set(st.px, y, st.pz); cam.rotation.set(0, 0, 0); cam.lookAt(st.px + Math.sin(f) * 10, y - .35, st.pz - Math.cos(f) * 10);
      spot.position.set(.22, -.3, 0); spot.target.position.set(0, -.5, -10); spot.angle = .5; spot.penumbra = .75; spot.distance = 32; spot.decay = 1.0; spot.intensity = st.pOff > 0 ? 0 : 9 * flk();
      if (mine.visible === false && st.mode === 'foot') mine.visible = true; }
    else { const F = run.F, v = st.v, sway = Math.sin(st.p * .31) * .035 * Math.min(1, v / 8), bump = Math.sin(st.p * 1.9) * .012 * Math.min(1, v / 5), sh = st.shock > 0 ? (Math.random() - .5) * .08 * st.shock : 0;
      cam.position.set(F.x + F.s * (.3 + sway), 2.45 + bump + sh, F.z + F.s * (-st.p - .2)); cam.rotation.set(0, 0, 0); cam.lookAt(F.x + F.s * (sway * 4 + .2), 1.75 + sh, F.z + F.s * (-st.p - 40));
      spot.position.set(-.3, -1.35, -.3); spot.target.position.set(-.3, -1.6, -30); spot.angle = .72; spot.penumbra = .9; spot.distance = 135; spot.decay = 1.25; spot.intensity = st.pOff > 0 ? 0 : 300 * flk(); mine.visible = false; }
    // dust: drifts toward the camera with the train, more after a shake
    const pa = W.dust.geometry.attributes.position, a = pa.array, mv = (st.mode === 'cab' || st.mode === 'attract' ? st.v : 0) * dt;
    for (let i = 0; i < a.length; i += 3) { a[i + 2] += mv + dt * .2; a[i + 1] -= dt * (.05 + st.shock * .6); if (a[i + 2] > -1) a[i + 2] -= 38; if (a[i + 1] < -2) a[i + 1] += 4; } pa.needsUpdate = true;
    W.dust.material.opacity = Math.min(.9, st.dustA + st.shock * .5);
    if (W.sortie.snow.visible) { const s = W.sortie.snow.geometry.attributes.position, b = s.array; for (let i = 0; i < b.length; i += 3) { b[i + 1] -= dt * 1.1; b[i] += Math.sin(st.t + i) * dt * .2; if (b[i + 1] < 5) b[i + 1] += 7; } s.needsUpdate = true; }
    W.ripple.offset.y += dt * .05; W.mats.tube.color.setScalar(Math.random() < .04 ? 0 : (Math.sin(st.t * 31) > .7 ? .25 : 1) * (st.flick > 0 ? 0 : 1)); W.mats.emg.color.setScalar(st.flick > 0 ? (Math.random() < .5 ? .1 : .8) : 1); }
  const flk = () => st.flick > 0 ? (Math.random() < .55 ? 0 : .6) : 1;

  // ---------------------------------------------------------------- sounds (the synth when the files aren't here; silent when the TV is)
  /* (2026-12-21: real recordings, BigSoundBank CC0 and the Fanal's own, audio/tv/CREDITS.md; the made sounds while they load) */
  const crackle = () => K.sfx.play('metro/squelch', { vol: .2, rate: R(.97, 1.03), fb: () => { K.sfx.noise(.22, 2400, .03, 0, 'bandpass', 1.4); K.sfx.tone(1250, .05, 'square', .012, .02); } });/* (the walkie's key-up) */
  const sting = () => K.sfx.play('silo/stinger', { vol: .7, rate: R(.82, .9), fb: () => { K.sfx.tone(49, 1.6, 'sawtooth', .045, 0, 44, .02); K.sfx.tone(52, 1.6, 'sawtooth', .035, 0, 46, .02); K.sfx.noise(1.2, 260, .05, 0, 'lowpass', .7); } });
  const rumble = () => K.sfx.play('souterrain/rumble', { vol: .7, fb: () => K.sfx.noise(2.4, 90, .14, 0, 'lowpass', .7) });
  const knock = () => K.sfx.play('metro/knock', { vol: .5, fb: () => { for (let i = 0; i < 3; i++) K.sfx.tone(72, .14, 'triangle', .12, i * .34, 50); } });/* (three knocks on the cab) */
  function ambient(dt) { if ((st.sfxT -= dt) > 0) return; st.sfxT = R(2.5, 6); const r = Math.random();
    if (r < .35) K.sfx.play('free/drip', { vol: .1, rate: R(.8, 1.15), pan: R(-.7, .7), fb: () => K.sfx.tone(1700 + Math.random() * 900, .05, 'sine', .012) });/* (a drip) */
    else if (r < .55) K.sfx.play('metro/groan', { vol: .3, rate: R(.85, 1.05), pan: R(-.6, .6), fb: () => K.sfx.tone(85, 2.4, 'sawtooth', .012, 0, 58, .9) });/* (metal far off) */
    else if (r < .7) K.sfx.play('silo/whoosh', { vol: .1, rate: R(.5, .65), fb: () => K.sfx.noise(.6, 600, .02, 0, 'bandpass', 3, 300) });/* (a breath of air down the tunnel) */
    else if (r < .8 && st.passed > 1) { const pn = R(-.8, .8); for (let i = 0; i < 4; i++) K.sfx.play('shared/shoe', { vol: .06, rate: R(.78, .88), at: i * .42, pan: pn, fb: () => K.sfx.step(.012, true) }); } }/* (steps, somewhere) */

  // ---------------------------------------------------------------- the game
  function reset() { if (!S) build(); unlayout(); for (const h of HZ) dropObj(h); HZ.length = 0; W.figure.visible = false; st.fig = null;
    const tr = pickTrip(); Object.assign(st, { mode: 'cab', t: 0, v: 0, pOff: 0, idle: 0, foot: 0, passed: 0, exit: tr.exit, start: tr.start, known: false, toast: tr.start, toastT: 3, toastC: '#f3ead8', map: 0, autoMap: 0, endT: 0, endK: '',
      shock: 0, shockT: R(40, 60), flick: 0, figT: 0, r7: false, r9: false, prompt: '', board: null, dustA: .35, demo: false, lever: 0, runs: 0, sfxT: 3, steps: 0 });
    const on = ST[tr.start].on, [li, i0] = on[Math.random() * on.length | 0]; let dir = Math.random() < .5 ? 1 : -1; if (!LINES[li].st[i0 + dir]) dir = -dir;
    startRun(li, i0, dir, { x: 0, z: 0, s: 1 }); radio.q.length = 0; radio.cur = null; radio.gap = 1.4; if (radio.st) { radio.st = false; K.sfx.loop('mRadio', null); } for (const s of RADIO) say(s); }

  function stopZone() { const k = Math.round(st.p / D), zn = k * D - st.p; return k >= 0 && k <= run.kEnd && zn >= -6 && zn <= 50 ? k : -1; }
  function getOut() { const F = comp(run.F, { x: 0, z: -st.p, s: 1 }); place(mine, F, 0, 0, 0); mine.userData.F = F; st.mode = 'foot'; st.foot = 0;
    st.px = F.x + F.s * 2.5; st.pz = F.z + F.s * 1.6; st.py = 1.1; st.h = (F.s > 0 ? 0 : Math.PI) + Math.PI * .62; K.sfx.play('metro/door_out', { vol: .3, fb: () => K.sfx.noise(.25, 700, .04, 0, 'bandpass', 1.2) }); K.sfx.loop('metro/hum', { vol: .03, rate: .7 }); }
  function board(t) { if (t === mine) { st.mode = 'cab'; st.idle = 0; return; }
    // another train: the station's layout stays as it is (it's k 0 of the new ride); the old train waits at its platform
    const Lo = L, T = Lo.trains.find(x => x.o === t); Lo.trains = Lo.trains.filter(x => x !== T); Lo.trains.push({ o: mine, F: mine.userData.F }); mine = t;
    startRun(T.li, T.idx, T.dir, T.F); Lo.k = 0; L = Lo; st.mode = 'cab'; st.idle = 0; st.foot = 0; K.sfx.play('metro/door_board', { vol: .3, fb: () => { K.sfx.noise(.3, 900, .04, 0, 'bandpass', 1.2); K.sfx.tone(660, .2, 'sine', .03, .1); } }); }
  function crash() { if (st.mode !== 'cab') return; st.mode = 'crash'; st.endT = 0; st.endK = 'crash'; st.v = 0; K.shake = 1.4; K.sfx.play('expo/crash', { vol: .7, fb: () => K.sfx.hit(.2) }); K.sfx.play('shared/crack', { vol: .6 }); G.overTitle = 'Derailed in the dark'; }
  function caught(where) { if (st.mode === 'dying') return; st.endK = where; st.mode = 'dying'; st.endT = 0; st.v = 0; st.grab = where === 'foot' ? behind([1.7, 1.3, 1.0]) : null; st.h0 = st.h; sting(); G.overTitle = "You weren't alone"; }
  function finish() { K.sfx.loop('metro/hum', null); K.sfx.loop('mDark', null); K.sfx.loop('mAir', null); K.sfx.loop('mRadio', null); radio.st = false; G.score = st.passed * 10 + (st.endK === 'won' ? Math.max(100, 900 - Math.round(st.t)) : 0); K.end(); }
  function shock() { st.shock = 1.6; st.flick = 1.4; K.shake = .9; rumble(); st.dustA = .7;
    if (st.mode === 'cab' && st.v > 3) { const p = st.p + Math.max(70, st.v + st.v * st.v / (2 * BRK) + 30), k = Math.round(p / D); if (!(p > k * D - 70 && p < k * D + 20) && p < run.kEnd * D + 50) HZ.push({ t: 'deb', p }); } }

  // walking: the floor under a point (the closest to the feet), or null
  function floorAt(x, z, y0) { if (!L) return null; let best = null, bd = .6; for (const r of L.rects) { toL(r.F, x, z, _v); if (_v.x < r.x0 || _v.x > r.x1 || _v.z < r.z0 || _v.z > r.z1) continue;
      const y = r.ax ? r.y + (r.y1 - r.y) * clamp(((r.ax === 'z' ? _v.z : _v.x) - r.a0) / (r.a1 - r.a0), 0, 1) : r.y, d = Math.abs(y - y0); if (d < bd) { bd = d; best = y; } } return best; }
  function walk(dt) { const turn = (K.H('ArrowLeft') || K.H('KeyA') ? -1 : 0) + (K.H('ArrowRight') || K.H('KeyD') ? 1 : 0), mv = (K.H('ArrowUp') || K.H('KeyW') ? 1 : 0) - (K.H('ArrowDown') || K.H('KeyS') ? .6 : 0), run2 = K.H('ShiftLeft') || K.H('ShiftRight');
    st.h += turn * 2.1 * dt; const sp = mv * (run2 ? 5.2 : 3.3) * dt; if (sp) { const nx = st.px + Math.sin(st.h) * sp, nz = st.pz - Math.cos(st.h) * sp; let y = floorAt(nx, nz, st.py);
      if (y != null) { st.px = nx; st.pz = nz; st.py = y; } else if ((y = floorAt(nx, st.pz, st.py)) != null) { st.px = nx; st.py = y; } else if ((y = floorAt(st.px, nz, st.py)) != null) { st.pz = nz; st.py = y; }
      st.bob += Math.abs(sp) * 2.4; if ((st.stepT -= Math.abs(sp)) < 0) { st.stepT = run2 ? 1.5 : 1.1; K.sfx.play('shared/shoe', { vol: run2 ? .2 : .14, rate: R(.92, 1.06), fb: () => K.sfx.step(.03) }); } }
    // a train's cab door within reach
    st.board = null; st.prompt = ''; if (L) for (const t of [...L.trains.map(x => x.o), mine]) { const F = t === mine ? mine.userData.F : L.trains.find(x => x.o === t).F; if (!F) continue;
      const dx = F.x + F.s * 2.3 - st.px, dz = F.z + F.s * 1.5 - st.pz; if (dx * dx + dz * dz < 4.8 && Math.abs(st.py - 1.1) < .2) { st.board = t; st.prompt = 'board'; } }
    if (L && L.open) { toL(L.F, st.px, st.pz, _v); if (_v.x < -21.5 && st.py > 8.5) { st.mode = 'won'; st.endK = 'won'; st.endT = 0; G.overTitle = 'Up into the night'; K.sfx.play('shared/wind', { vol: .5, fb: () => K.sfx.noise(3, 500, .05, 0, 'lowpass', .5) }); } } }

  // the thing: on the track ahead, at the side, behind you on a platform; gone when the light finds it
  function figAt(x, y, z, face) { const f = W.figure; f.position.set(x, y, z); f.rotation.set(0, face, 0); f.visible = true; }
  function things(dt) { const f = W.figure, cam = S.cam.position;
    if (st.fig) { const g = st.fig; g.t += dt;
      if (g.k === 'ahead') { const d = g.p - st.p; if ((d < 36 || g.t > 2.8) && !g.fl) { g.fl = true; st.flick = .7; sting(); } if (g.fl && st.flick < .45) { f.visible = false; st.fig = null; } }
      else if (g.k === 'side') { if (st.p > g.p + 4) { f.visible = false; st.fig = null; } }
      else if (g.k === 'foot') { const dx = f.position.x - cam.x, dz = f.position.z - cam.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, -dz), off = Math.abs(((a - st.h + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
        if (off < .3 && d < 26) g.lit = (g.lit || 0) + dt; if (g.lit > .35 || g.t > 7) { if (!g.fl) { g.fl = true; st.flick = .5; if (g.lit) sting(); } } if (g.fl && st.flick < .3) { f.visible = false; st.fig = null; } }
      else if (g.k === 'idle') { g.p -= dt * 1.2; const F = run.F; f.position.set(F.x + F.s * 0, 0, F.z + F.s * -g.p); } }
    if (st.mode === 'cab' && !st.fig) for (const h of HZ) if (h.t === 'fig' && !h.done && st.p > h.p - (h.side ? 70 : 100)) { h.done = true; const F = run.F;
      if (h.side) { figAt(F.x + F.s * 2.75, .9, F.z + F.s * -h.p, F.s > 0 ? 0 : Math.PI); st.fig = { k: 'side', p: h.p, t: 0 }; }
      else { figAt(F.x, 0, F.z + F.s * -h.p, F.s > 0 ? 0 : Math.PI); st.fig = { k: 'ahead', p: h.p, t: 0 }; } K.sfx.play('shared/boom', { vol: .45, rate: .8, fb: () => K.sfx.tone(41, 2, 'sine', .05, 0, 38, .5) }); break; } }
  // a place on the same floor behind the player, as far round as it can be
  function behind(ds) { for (const d of ds) for (let k = 0; k < 9; k++) { const a = st.h + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .28, x = st.px + Math.sin(a) * d, z = st.pz - Math.cos(a) * d, y = floorAt(x, z, st.py); if (y != null) return [x, y, z]; } return null; }
  function foot(dt) { st.foot += dt; if (st.foot > 34 && st.foot - dt <= 34) { const pn = R(-.6, .6); for (let i = 0; i < 5; i++) K.sfx.play('shared/shoe', { vol: .07, rate: R(.78, .86), at: i * .4, pan: pn, fb: () => K.sfx.step(.014, true) }); }/* (steps behind, not hers) */
    for (const [T, ds] of [[44, [15, 12, 9]], [57, [8, 6, 4.5]]]) if (st.foot > T && st.foot - dt <= T && !st.fig) { const q = behind(ds); if (q) { figAt(q[0], q[1], q[2], Math.atan2(st.px - q[0], st.pz - q[2])); st.fig = { k: 'foot', t: 0 }; K.sfx.play('silo/thud', { vol: .3, rate: R(.5, .6), fb: () => K.sfx.kick(0, .12) }); } }
    if (st.foot > 52 && (st.hb = (st.hb || 0) - dt) < 0) { st.hb = st.foot > 62 ? .5 : .85; K.sfx.play(st.foot > 62 ? 'silo/heart_fast' : 'silo/heart_slow', { vol: .4, fb: () => { K.sfx.kick(0, .09); K.sfx.kick(.16, .06); } }); }
    if (st.foot > 70) caught('foot'); }

  const this_ = {
    overTitle: '', score: 0,
    init() { G = this; reset(); K.sfx.loop('souterrain/rumble', { id: 'mDark', vol: .16, rate: .8, xf: 1.2, fb: { note: 29, type: 'sine', vol: .035, filter: 200 } }); K.sfx.loop('souterrain/air', { id: 'mAir', vol: .1, fb: { noise: true, filter: 380, vol: .012 } });/* (the dark and the air: real beds, the made drones while they load) */
      K.sfx.preload(['metro/squelch', 'metro/knock', 'metro/groan', 'metro/door_out', 'metro/door_board', 'metro/rubble', 'metro/bigsplash', 'metro/water', 'silo/stinger', 'silo/whoosh', 'silo/thud', 'silo/heart_slow', 'silo/heart_fast', 'shared/shoe', 'shared/wind', 'shared/boom', 'shared/breaker', 'free/drip']); K.sfx.preload(['metro/hum', 'metro/depart', 'souterrain/rumble', 'souterrain/brake', 'expo/crash', 'shared/crack']); this.score = 0; },
    attract(dt) { G = this; if (!S) build(); if (!st.demo) { reset(); st.demo = true; st.mode = 'attract'; radio.q.length = 0; st.toastT = 0; for (const h of HZ) if (h.t !== 'crack' && h.t !== 'water' && h.t !== 'board') h.gone = true; st.p = 30; }
      st.t += dt; st.v = 9; st.p += st.v * dt; if (st.p > run.kEnd * D - 30) st.p = 30; sync(st.p); view(dt); lights(); S.draw(K); },
    step(dt) { G = this; st.t += dt; st.toastT -= dt; st.flick -= dt; st.shock = Math.max(0, st.shock - dt); st.dustA += (.35 - st.dustA) * dt * .3; st.autoMap -= dt;
      // the radio: one line at a time, typed, then held
      if (radio.cur) { const done = radio.n >= radio.cur.length; radio.n += dt * 34; if (K.sfx.has('free/radiostatic')) { if (!done !== !!radio.st) { radio.st = !done; if (done) K.sfx.loop('mRadio', null); else K.sfx.loop('free/radiostatic', { id: 'mRadio', vol: .05, xf: .5 }); } }/* (the walkie's hiss under the words: real radio static) */
        else if ((radio.n | 0) % 3 === 0 && !done && Math.random() < .3) K.sfx.noise(.02, 3200, .006); if (done && (radio.hold += dt) > 2.4) { radio.cur = null; radio.gap = .7; } }
      else if (radio.q.length && (radio.gap -= dt) <= 0) { radio.cur = radio.q.shift(); radio.n = 0; radio.hold = 0; crackle(); if (radio.cur.indexOf(st.exit) >= 0 && st.known !== true) { st.known = true; st.autoMap = 4; if (L && L.name === st.exit) { const k = L.k; if (st.mode !== 'foot') { unlayout(); L = layout(k); } else L.open = true; } } }
      if (!st.known && !radio.cur && !radio.q.length && st.t > 6) { radio.gap = 5; say(`Night crew. ${st.exit} is open. The stairs held.`); say(`Get to ${st.exit}. Mind the tunnels.`); st.known = 'soon'; }
      if (st.known === true && !st.r7 && (st.passed >= 3 || st.t > 120)) { st.r7 = true; say('Cameras show someone on the tracks near you.'); say('We have nobody else down there.'); for (let k = 0; k < run.kEnd; k++) if (Math.random() < .35) HZ.push({ t: 'fig', p: k * D + 60 + Math.random() * 60, side: Math.random() < .5 }); }
      if ((st.shockT -= dt) <= 0 && (st.mode === 'cab' || st.mode === 'foot')) { st.shockT = R(45, 75); shock(); }
      ambient(dt);
      if (st.mode === 'cab') { const up = K.H('ArrowUp') || K.H('KeyW'), dn = K.H('ArrowDown') || K.H('KeyS'), v0 = st.v; st.pOff -= dt;
        const a = up && !dn && st.pOff <= 0 ? ACC * (1 - st.v / (VMAX + 1)) : dn ? -BRK : -(.12 + .002 * st.v * st.v); st.v = clamp(st.v + a * dt, 0, VMAX); st.p += st.v * dt; st.lever += ((up && !dn ? 1 : dn ? -1 : 0) - st.lever) * Math.min(1, dt * 10);
        if (v0 === 0 && st.v > 0 && stopZone() >= 0) K.sfx.play('metro/depart', { vol: .3, gap: 8 }); if (dn && st.v > 6) K.sfx.play('souterrain/brake', { vol: .2, gap: 4 });
        K.sfx.loop('metro/hum', { vol: .07 + .3 * Math.min(1, st.v / VMAX), rate: .75 + .4 * Math.min(1.2, st.v / VMAX), fb: { note: 33, type: 'sawtooth', vol: .008 + .02 * st.v / VMAX, filter: 300 } });
        // stations passed, the names as they come
        const kn = Math.floor((st.p + 60) / D); if (kn > st.kPass && kn <= run.kEnd) { st.kPass = kn; const nm = nameAt(kn); st.toast = nm; st.toastT = 2.6; st.toastC = st.known === true && nm === st.exit ? '#e8b664' : '#f3ead8'; if (kn >= 1) st.passed++;
          if (st.known === true && nm === st.exit && !st.r9) { st.r9 = true; say('We see your lamp. Keep coming.'); } }
        // the track: fallen concrete, cracks, water, the end
        for (const h of HZ) { if (h.gone) continue;
          if (h.t === 'deb' && !h.hit && st.p >= h.p - 2.2) { if (st.v > SLOW) return crash(); h.hit = 1; st.v = Math.min(st.v, 1.4); K.shake = .5; K.sfx.play('shared/crack', { vol: .5 }); K.sfx.play('metro/rubble', { vol: .55, fb: () => K.sfx.noise(1.2, 400, .06, 0, 'lowpass', .8) }); }
          if (h.t === 'deb' && h.hit && st.p > h.p + 2) { h.gone = true; dropObj(h); }
          if (h.t === 'deb' && h.hit && st.p >= h.p - 2.2 && st.p < h.p + 2) st.v = Math.min(st.v, 1.6);
          if (h.t === 'crack' && !h.fell && st.p > h.p && st.p < h.p + 40 && st.v > SLOW) { h.fell = true; const p = st.p + 24 + st.v * .9; HZ.push({ t: 'deb', p }); K.shake = .6; rumble(); st.dustA = .8; }
          if (h.t === 'water' && !h.trip && st.p > h.p && st.p < h.p + 40) { if (st.v > SLOW) { h.trip = true; st.pOff = 4.5; st.flick = .5; K.shake = .4; K.sfx.play('metro/bigsplash', { vol: .55, fb: () => K.sfx.noise(1.4, 1200, .08, 0, 'bandpass', .6) }); K.sfx.play('shared/breaker', { vol: .4, at: .12, fb: () => K.sfx.tone(120, .3, 'square', .04, .1, 40) }); }/* (the water trips the power) */ else if (st.v > 1 && (st.sw = (st.sw || 0) - dt) < 0) { st.sw = .5; K.sfx.play('metro/water', { vol: .16, rate: R(.9, 1.05), gap: 2.3, fb: () => K.sfx.noise(.4, 700, .02, 0, 'bandpass', 1) }); } } }
        const pEnd = run.kEnd * D + 69; if (st.p >= pEnd) { if (st.v > SLOW) return crash(); st.p = pEnd; st.v = 0; K.shake = .3; }
        // standing still in a tunnel: knocks, then something in the light, coming
        if (st.v < .3 && stopZone() < 0) { st.idle += dt; if (st.idle > 12 && st.idle - dt <= 12) knock(); if (st.idle > 22 && !st.fig) { st.fig = { k: 'idle', p: st.p + 30, t: 0 }; figAt(0, 0, 0, run.F.s > 0 ? 0 : Math.PI); sting(); } if (st.idle > 36) caught('cab'); }
        else { st.idle = 0; if (st.fig && st.fig.k === 'idle') { st.flick = .4; W.figure.visible = false; st.fig = null; } }
        st.prompt = st.v < .05 && stopZone() >= 0 ? 'out' : ''; things(dt); }
      else if (st.mode === 'foot') { walk(dt); if (st.mode === 'foot') { foot(dt); things(dt); } }
      else if (st.mode === 'crash') { st.endT += dt; if (st.endT > 1.6) return finish(); }
      else if (st.mode === 'dying') { st.endT += dt; const f = W.figure, cam = S.cam, g = st.grab;
        if (g) { const want = Math.atan2(g[0] - st.px, -(g[2] - st.pz)); let d = ((want - st.h0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; st.h = st.h0 + d * Math.min(1, st.endT * 4); figAt(g[0], g[1], g[2], Math.atan2(st.px - g[0], st.pz - g[2])); }
        else { cam.getWorldDirection(_w); f.position.set(cam.position.x + _w.x * 1.5, st.endK === 'foot' ? st.py : .55, cam.position.z + _w.z * 1.5); f.rotation.set(0, Math.atan2(-_w.x, -_w.z), 0); f.visible = true; }
        f.visible = st.endT > .2; st.flick = st.endT < 1 ? .2 : 0; if (st.endT > 1.9) return finish(); }
      else if (st.mode === 'won') { st.endT += dt; st.py = Math.min(st.py + dt * .6, 9.6); st.px += Math.sin(st.h) * dt * .8; st.pz -= Math.cos(st.h) * dt * .8; if (st.endT > 2.4) return finish(); }
      if (st.mode !== 'foot' && st.mode !== 'won' && !(st.mode === 'dying' && st.endK === 'foot')) sync(st.p); else if (L) sync(-(toL(run.F, st.px, st.pz, _v).z));
      view(dt); lights(); },
    press(k) { if (k === 'KeyM') { st.map = st.map ? 0 : 1; st.autoMap = 0; return; }
      if (k !== 'KeyE' && k !== 'Space') return;
      if (st.mode === 'cab' && st.prompt === 'out') getOut(); else if (st.mode === 'foot' && st.board) board(st.board); },
    draw() { if (!S) return; S.draw(K); const m = st.mode, cab = m === 'cab' || m === 'crash' || (m === 'dying' && st.endK === 'cab');
      if (cab) cabFrame(); else vignette();
      if (st.toastT > 0 && m !== 'dying') { c.globalAlpha = clamp(st.toastT * 1.5, 0, 1) * clamp((3 - st.toastT) * 3, 0, 1); K.serif(st.toast, LW / 2, 34, 15, st.toastC, 1); c.globalAlpha = 1; }
      if (st.map || st.autoMap > 0) bigMap(st.map ? 1 : clamp(st.autoMap, 0, 1));
      if (radio.cur && m !== 'dying') { const s = radio.cur.slice(0, radio.n | 0), y = cab ? 156 : 196; c.globalAlpha = .55; c.fillStyle = '#000'; c.fillRect(0, y - 9, LW, 13); c.globalAlpha = 1;
        K.disc(LW / 2 - 118, y - 2.6, 1.6, K.blink(3) ? '#e8455a' : '#6a2a30'); K.txt(s, LW / 2 - 112, y, 6.6, '#ece6d6', 0, 500); }
      const mapUp = st.map || st.autoMap > 0;
      if (m === 'foot' && st.prompt && !mapUp) keyHint('E', st.prompt, LW / 2, 182);
      if (cab && st.prompt && m === 'cab' && !mapUp) keyHint('E', st.prompt, LW / 2, 142);
      // endings: the crash goes white then black; it, black; the way out, the cold blue of the street
      if (m === 'crash') { const k = st.endT; c.fillStyle = k < .15 ? `rgba(255,250,240,${1 - k / .15})` : `rgba(0,0,0,${clamp((k - .2) * 1.2, 0, 1)})`; c.fillRect(0, 0, LW, LH); }
      if (m === 'dying') { c.fillStyle = `rgba(0,0,0,${clamp((st.endT - 1.2) * 2, 0, 1)})`; c.fillRect(0, 0, LW, LH); }
      if (m === 'won') { c.fillStyle = `rgba(200,214,240,${clamp(st.endT / 2.4, 0, .7)})`; c.fillRect(0, 0, LW, LH); }
    },
    exit() { if (S) { S.free(); S = null; W = null; } for (const k in pool) pool[k] = []; for (const k in free) free[k] = []; pts = []; spot = null; L = null; run = null; mine = null; HZ.length = 0; st.demo = false; } };

  // ---------------------------------------------------------------- the picture around the 3D: the cab, the dashboard, the diagram
  const CRACK = [[300, 18, 318, 30, 330, 27, 352, 44], [318, 30, 316, 52, 326, 70], [318, 30, 296, 40, 284, 38], [330, 27, 344, 14]];
  function cabFrame() { const g = c;
    g.fillStyle = '#08090c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(30, 0); g.lineTo(15, 170); g.lineTo(0, 170); g.fill(); g.beginPath(); g.moveTo(LW, 0); g.lineTo(LW - 30, 0); g.lineTo(LW - 15, 170); g.lineTo(LW, 170); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = .6; g.beginPath(); g.moveTo(30, 0); g.lineTo(15, 170); g.moveTo(LW - 30, 0); g.lineTo(LW - 15, 170); g.stroke();
    const tv = g.createLinearGradient(0, 0, 0, 14); tv.addColorStop(0, '#060608'); tv.addColorStop(1, 'rgba(6,6,8,.6)'); g.fillStyle = tv; g.fillRect(0, 0, LW, 14);
    g.strokeStyle = 'rgba(220,230,240,.22)'; g.lineWidth = .35; for (const q of CRACK) { g.beginPath(); g.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.stroke(); }
    const db = g.createLinearGradient(0, 166, 0, LH); db.addColorStop(0, '#1a1b21'); db.addColorStop(1, '#09090c'); g.fillStyle = db; g.beginPath(); g.moveTo(0, 164); g.lineTo(LW, 164); g.lineTo(LW, LH); g.lineTo(0, LH); g.fill();
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 164, LW, .6);
    // the diagram, taped to the dash
    g.save(); g.translate(46, 190); g.rotate(-.035); g.globalAlpha = .92; g.drawImage(mapC, -36, -23, 72, 46); g.globalAlpha = 1; marks(-36, -23, 72, 46, .9); g.fillStyle = 'rgba(232,222,186,.55)'; g.fillRect(-40, -25, 10, 4); g.fillRect(28, 18, 11, 4); g.restore();
    // speed
    const kmh = st.v * 3.6, cx = 122, cy = 207; g.fillStyle = '#0c0d10'; g.beginPath(); g.arc(cx, cy, 27, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(243,234,216,.18)'; g.lineWidth = .6; g.stroke();
    for (let s = 0; s <= 80; s += 10) { const a = Math.PI + s / 80 * Math.PI; g.strokeStyle = s === 30 ? '#e8b664' : 'rgba(243,234,216,.5)'; g.lineWidth = s % 20 ? .4 : .8; g.beginPath(); g.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24); g.lineTo(cx + Math.cos(a) * 20.5, cy + Math.sin(a) * 20.5); g.stroke(); }
    const an = Math.PI + clamp(kmh / 80, 0, 1) * Math.PI; g.strokeStyle = '#e8455a'; g.lineWidth = .9; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * 22, cy + Math.sin(an) * 22); g.stroke(); K.disc(cx, cy, 1.8, '#2a2a30');
    K.txt(String(Math.round(kmh)), cx, cy - 6, 8, '#f3ead8', 1, 700); K.caps('KM/H', cx, cy + 6, 3.6, 'rgba(243,234,216,.45)', 1, 2);
    // the lever
    g.fillStyle = '#050506'; g.fillRect(159, 174, 5, 38); for (let i = 0; i < 5; i++) g.fillRect(156, 176 + i * 8.5, 11, .5); const ly = 193 - st.lever * 15; g.fillStyle = '#3a3c44'; g.fillRect(155, ly - 2.5, 13, 5); g.fillStyle = st.lever > .3 ? '#8bbcab' : st.lever < -.3 ? '#e8455a' : '#6a6e7a'; g.fillRect(155, ly - .4, 13, .8);
    // the display: next station, the way, the time
    g.fillStyle = '#030303'; g.fillRect(180, 173, 112, 34); g.strokeStyle = 'rgba(255,255,255,.08)'; g.strokeRect(180, 173, 112, 34);
    const nxt = nameAt(Math.max(0, Math.min(run.kEnd, Math.ceil((st.p - 6) / D)))) || '';
    fitTxt(nxt, 185, 185, 7, '#ffb347', 100); K.caps(term(run.li, run.dir), 185, 195, 4.4, 'rgba(255,179,71,.6)', 0, 2); K.disc(287, 192, 2.6, LINES[run.li].col);
    const mn = 7 + Math.floor(st.t / 60); K.txt('03:' + (mn < 10 ? '0' : '') + mn, 287, 185, 6.4, '#ffb347', 2, 600);
    if (st.pOff > 0) { K.disc(190, 202, 1.6, K.blink(6) ? '#e8455a' : '#3a1a1a'); K.caps('POWER', 194, 203.5, 3.8, 'rgba(232,69,90,.8)', 0, 2); }
    // the walkie
    g.fillStyle = '#0e0f12'; g.fillRect(302, 172, 70, 38); for (let i = 0; i < 9; i++) { g.fillStyle = '#050506'; g.fillRect(308, 177 + i * 3.6, 40, 1.6); } K.disc(360, 182, 2.2, radio.cur ? (K.blink(5) ? '#e8455a' : '#7a2a2a') : '#2a1416'); K.disc(360, 198, 5, '#18191d'); }
  function vignette() { const g = c, r = g.createRadialGradient(LW / 2, LH / 2, LH * .3, LW / 2, LH / 2, LW * .62); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = r; g.fillRect(0, 0, LW, LH); }
  function fitTxt(s, x, y, size, col, w) { let z = size; c.font = `600 ${z}px Inter, "Helvetica Neue", Arial, sans-serif`; while (z > 4 && c.measureText(s).width > w) { z -= .5; c.font = `600 ${z}px Inter, "Helvetica Neue", Arial, sans-serif`; } K.txt(s, x, y, z, col, 0, 600); }
  function keyHint(k, w, x, y) { c.font = '600 6px "Josefin Sans", "Gill Sans", sans-serif'; const tw = c.measureText(w.toUpperCase()).width + 2, bw = 9, all = bw + 5 + tw; const x0 = x - all / 2;
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x0 - 5, y - 8, all + 10, 12); c.strokeStyle = 'rgba(243,234,216,.6)'; c.lineWidth = .5; c.strokeRect(x0, y - 6.5, bw, 9); K.caps(k, x0 + bw / 2 + .3, y, 5.5, '#f3ead8', 1, 0); K.caps(w, x0 + bw + 5, y, 5.5, 'rgba(243,234,216,.8)', 0, 2); }
  // where you are: between two stations on the ride, or at the station you're walking
  function youXY() { if (st.mode === 'foot' && L) { const s = ST[L.name]; return [s.x, s.y]; } const k0 = clamp(Math.floor(st.p / D), 0, run.kEnd), f = clamp(st.p / D - k0, 0, 1), a = ST[nameAt(k0)], b = ST[nameAt(Math.min(run.kEnd, k0 + 1))] || a;
    return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f]; }
  function marks(x, y, w, h, s) { const [yx, yy] = youXY(), kx = w / 100, ky = h / 64;
    if (st.known === true && ST[st.exit]) { const e = ST[st.exit], r = (1.6 + Math.sin(st.t * 5) * .5) * s * 1.4; c.strokeStyle = '#d8283a'; c.lineWidth = .7 * s; c.beginPath(); c.arc(x + e.x * kx, y + e.y * ky, r, 0, 6.2832); c.stroke(); }
    K.disc(x + yx * kx, y + yy * ky, (1.2 + (K.blink(2) ? .5 : 0)) * s, '#111'); K.disc(x + yx * kx, y + yy * ky, .7 * s, '#fff6e0'); }
  function bigMap(a) { c.globalAlpha = a * .7; c.fillStyle = '#000'; c.fillRect(0, 0, LW, LH); c.globalAlpha = a; const w = 300, h = 192, x = (LW - w) / 2, y = 10;
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 12; c.drawImage(mapC, x, y, w, h); c.restore(); marks(x, y, w, h, 2.4);
    const lab = (nm, col, px, py) => K.caps(nm, clamp(x + px * 3, x + 34, x + w - 34), clamp(y + py * 3, y + 8, y + h - 4), 4.2, col, 1, 1);
    for (const L2 of LINES) { const s = L2.st; for (const [a, b] of [[s[0], s[1]], [s[s.length - 1], s[s.length - 2]]]) { if (a[0] === st.exit && st.known === true) continue; const dx = a[1] - b[1], dy = a[2] - b[2], k = 4.5 / Math.hypot(dx, dy); lab(a[0], 'rgba(30,26,22,.75)', a[1] + dx * k, a[2] + dy * k + 1.2); } }
    const [yx, yy] = youXY(); lab(st.mode === 'foot' && L ? L.name : nameAt(clamp(Math.round(st.p / D), 0, run.kEnd)), '#111', yx, yy - 2.2);
    if (st.known === true && ST[st.exit]) { const e = ST[st.exit]; lab(st.exit, '#b01828', e.x, e.y + 3.6); } c.globalAlpha = 1; }
  try { window.__metroDbg = { st, HZ, get run() { return run; }, get L() { return L; }, get S() { return S; }, free, radio }; } catch (e) { /* no page */ }/* (for tests) */
  return this_; }
