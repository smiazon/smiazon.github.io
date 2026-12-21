// ============================================================================
//  The Deep End (console exclusive, modern look, horror): four liminal mazes, one after the other, each darker and closer than the
//  last: the pool, a flooded locker room, the slide hall, a drained pool at night by torch. You are small; something that was once
//  Miko is not (g_pool_dog.js). Cross each maze to its lit EXIT while it hunts you: it always drifts to about where you are, head
//  hanging; it hears your splashes; it sees you from farther than you see it, snaps its head up and stalks you at the edge of the
//  haze, then charges, freezing and lunging, round corners and over the low walls. SHIFT runs, briefly. SPACE looks back.
//  Lights go out, it shows itself far off and is gone. Caught: its face, the loudest sound in the game, then the same maze again.
//  Sound: its own WebAudio graph (g_pool_snd.js, silent when the console's sound is off). Sets: g_pool_world.js.
// ============================================================================
import { stage, THREE, LP } from './ps1.js';
import { LEVELS, CS, FY, SWIM, buildMaze, buildWorld, floorAt, wallTop, collide, los, bfs, cellOf } from './g_pool_world.js';
import { makeDog } from './g_pool_dog.js';
import { poolSound } from './g_pool_snd.js';

const WALK = 3.0, RUN = 1.85, TURN = 2.5, CATCH = 1.8;
export function pool(K) { const { c, LW, LH, clamp, R } = K;
  let S = null, W = null, M = null, dog = null, me = null, spot = null, spl = null, G = null, scareL = null; const SC = .95, P = poolSound(K);
  const st = { mode: 'play', lv: 0, t: 0, lt: 0, px: 0, pz: 0, py: 0, h: 0, sp: 0, stam: 1, rest: 0, tired: false, bob: 0, stepD: 0, back: 0, toastT: 0, endT: 0, camD: 3.2, roomT: 0,
    threat: 0, heart: 0, breath: 2, whine: 4, drip: 2, buzz: 3, score: 0, deaths: 0, demo: false, spotted: 0, pant: 0, flash: 0,
    bed: false, howl: 20, whisp: 20, quiet: false, quietT: 30, outT: 30, dark: 0, wasDark: false, peekT: 30 };
  const ai = { st: 'roam', chT: 0, sense: 0, sx: 0, sz: 0, stalk: 0, peekT: 0, rx: 0, rz: 0, ryaw: 0, tx: 0, tz: 0, seen: 99, lx: 0, lz: 0, pause: 0, lunge: 0, cool: 0, hitch: 4, grace: 5, wait: 0, goal: -1, think: 0, dist: null, ldx: 0, ldz: 0 };
  const E = { target: new THREE.Vector3(), t: 0, ground: (x, z) => { const w = wallTop(M, x, z); return w > -9 ? w : floorAt(M, x, z); }, step: f => footfall(f) };
  const _o = { x: 0, z: 0 }, _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _col = new THREE.Color();

  // ---------------------------------------------------------------- build (once a game): the stage, the dog, you, the torch, the spray
  function build() { S = stage({ look: 'modern', fog: 0xc4c8cb, sky: 0xd0d4d6, fogN: 2, fogF: 40, fov: 64, far: 140, amb: .9, shadows: false, bloom: .55, th: .85, exposure: 1, vignette: .45 });
    dog = makeDog(S); S.scene.add(dog.root); me = makeMe(); S.scene.add(me);
    spot = new THREE.SpotLight(S.lin(0xfff2dc), 0, 26, .75, .55, 1.1); S.scene.add(spot, spot.target); scareL = new THREE.PointLight(S.lin(0xfff0e4), 0, 9, 1.4); S.scene.add(scareL);
    const g = new THREE.BufferGeometry(), pa = new Float32Array(64 * 3).fill(-50); g.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    spl = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf4f8fa, size: .09, transparent: true, opacity: .85, depthWrite: false })); spl.frustumCulled = false; spl.userData.v = new Float32Array(64 * 3); spl.userData.n = 0; S.scene.add(spl); }
  function makeMe() { const g = new THREE.Group(), m = S.mat({ vc: true, rough: .75 }), B = LP({ jitter: 0 });
    B.box(0, .8, 0, .4, .56, .22, 0xeeeeea).box(0, .76, 0, .41, .1, .23, 0x22222a).box(0, 1.36, 0, .1, .06, .1, 0xe0b89c).sph(0, 1.52, 0, .28, .32, .28, 0xe6c0a2).sph(0, 1.6, -.03, .33, .24, .33, 0x3a261c).sph(0, 1.5, -.1, .3, .34, .16, 0x3a261c);
    g.add(B.mesh(m)); const limb = (x, y, w, h, col, hand) => { const p = new THREE.Group(), L = LP({ jitter: 0 }); L.box(0, -h, 0, w, h, w * 1.1, col); if (hand) L.sph(0, -h - .04, 0, .09, .1, .09, 0xe6c0a2); p.add(L.mesh(m)); p.position.set(x, y, 0); g.add(p); return p; };
    g.userData.limbs = [limb(-.1, .82, .16, .8, 0x22222a), limb(.1, .82, .16, .8, 0x22222a), limb(-.26, 1.32, .1, .52, 0xeeeeea, 1), limb(.26, 1.32, .1, .52, 0xeeeeea, 1)]; return g; }

  // ---------------------------------------------------------------- a maze: its set, its light, you at the start, the dog far off
  function loadLevel(i, again) { const L = LEVELS[i]; if (!again || !W) { if (W) W.dispose(); M = buildMaze(L); W = buildWorld(S, L, M); ai.dist = new Int16Array(M.N * M.N); }
    S.setSky(L.sky, L.sky, L.fog); S.fog.near = L.fogN; S.fog.far = L.fogF; S.hemi.color.copy(S.lin(L.hemi[0])); S.hemi.groundColor.copy(S.lin(L.hemi[1])); S.hemi.intensity = L.hemiI; S.sun.intensity = L.night ? 0 : .5; scareL.intensity = 0; W.grp.visible = true; dog.faceOnly(false); spl.visible = true;
    Object.assign(S.opts, { bloom: L.bloom, exposure: L.exp, vignette: L.night ? .7 : .45 }); spot.intensity = L.night ? 30 : 0;
    Object.assign(st, { lv: i, lt: 0, px: M.cx(M.start[0]), pz: M.cx(M.start[1]), h: 0, sp: 0, stam: 1, tired: false, stepD: 0, camD: 3.2, roomT: 0, threat: 0, endT: 0, toastT: 3.2, spotted: 0, flash: 0 }); st.py = floorAt(M, st.px, st.pz);
    // the dog: a cell well away from you and not by the door
    //  (to the side or behind: never between you and the way out)
    const xd = new Int16Array(M.N * M.N); bfs(M, M.ex, M.exit[1], xd); bfs(M, M.start[0], M.start[1], ai.dist); let mx = 0; for (const d of ai.dist) mx = Math.max(mx, d); const cand = [], xs = xd[M.start[1] * M.N + M.start[0]];
    for (let j = 0; j < M.N; j++) for (let k = 0; k < M.N; k++) { const d = ai.dist[j * M.N + k]; if (M.inn(k, j) && d >= mx * .4 && xd[j * M.N + k] >= xs * .8 && Math.hypot(M.cx(k) - st.px, M.cx(j) - st.pz) > M.n * CS * .52) cand.push([k, j]); }
    if (!cand.length) for (let j = 0; j < M.N; j++) for (let k = 0; k < M.N; k++) { const d = ai.dist[j * M.N + k]; if (M.inn(k, j) && d >= mx * .5 && Math.hypot(M.cx(k) - st.px, M.cx(j) - st.pz) > M.n * CS * .55 && Math.abs(k - M.ex) + Math.abs(j - M.exit[1] - 1) > 2) cand.push([k, j]); }
    const [di, dj] = cand.length ? cand[(Math.random() * cand.length) | 0] : [M.start[0], M.start[1] - M.n + 1];
    dog.place(M.cx(di), M.cx(dj), Math.random() * 6.28, E); dog.scareK = 0; dog.open = .1; dog.vel.set(0, 0, 0);
    Object.assign(ai, { st: 'roam', seen: 99, pause: 0, lunge: 0, cool: 0, hitch: 4, grace: 4 - i * .6, wait: .5, goal: -1, think: 0, sense: 2.5, sx: M.cx(di), sz: M.cx(dj) }); dog.hang = 1;
    Object.assign(st, { howl: R(.3, .8) * L.howl, whisp: R(10, 20), quiet: false, quietT: R(15, 30), outT: L.outs ? R(.4, 1) * L.outs : 1e9, dark: 0, wasDark: false, peekT: R(.5, 1) * L.peek }); W.panels.visible = true; if (W.refl) W.refl.visible = true;
    for (const b of W.bl) { b.vx = b.vz = 0; } if (!st.demo) beds(true); }

  // ---------------------------------------------------------------- sound: its own loud graph (g_pool_snd.js); your steps and the room's small sounds through K.sfx
  function beds(on) { st.bed = !!on; K.sfx.loop('pBuzz', null); if (on && W && !W.L.night) K.sfx.loop('free/buzz', { id: 'pBuzz', vol: .025, xf: .2, fb: { note: 46, type: 'sawtooth', vol: .004, filter: 300 } }); if (on) P.silence(false); }/* (the lights' hum: a real fluorescent buzz, CC0; the made one while it loads) */
  const prox = d => clamp(1 - d / 50, 0, 1);
  const panOf = (x, z) => { const dx = x - st.px, dz = z - st.pz, d = Math.hypot(dx, dz) || 1; return clamp((dx * Math.cos(st.h) + dz * Math.sin(st.h)) / d, -1, 1) * .85; };
  function footfall(f) { if (st.demo || st.mode === 'title') return; const d = Math.hypot(f.x - st.px, f.z - st.pz), p = prox(d), wet = W.L.water && f.y < .1 && f.y > -5;
    P.step(p, panOf(f.x, f.z), wet); if (wet && d < 34) spray(f.x, 0, f.z, 10, 2.4);
    if (p > .65) K.shake = Math.max(K.shake || 0, (p - .65) * 1.1); }
  function ambient(dt) { if ((st.drip -= dt) < 0) { st.drip = R(1.2, 4.5); const f = 1300 + Math.random() * 1500, v = W.L.water ? .03 : .014; K.sfx.play('free/drip', { vol: v * 4, rate: R(.75, 1.2), pan: R(-.8, .8), fb: () => { K.sfx.tone(f, .09, 'sine', v, 0, f * .55); K.sfx.tone(f, .09, 'sine', v * .35, .22, f * .55); } }); }
    if (st.tired && (st.pant -= dt) < 0) { st.pant = .55; K.sfx.play('shared/pant', { vol: .2, rate: R(1.02, 1.12), gap: 2.1, fb: () => K.sfx.noise(.3, 900, .04, 0, 'bandpass', 1.5, 600) }); } }
  function dread(dt) { const d = Math.hypot(dog.pos.x - st.px, dog.pos.z - st.pz), p = prox(d), on = ai.st === 'charge' || ai.st === 'stalk', pan = panOf(dog.pos.x, dog.pos.z), lv = st.lv;
    const thr = Math.max(p * p, ai.st === 'charge' ? .65 + p * .35 : ai.st === 'stalk' ? .4 + p * .4 : 0); st.threat += (thr - st.threat) * Math.min(1, dt * 2.2);
    if ((st.breath -= dt) < 0) { st.breath = on ? R(.9, 1.3) : R(1.9, 2.8); if (ai.st !== 'peek') P.breath(p, pan, ai.st === 'charge'); }
    if ((st.whine -= dt) < 0) { st.whine = R(3, 7) * (on ? .6 : 1); if (p > .1 && ai.st !== 'peek') P.whimper(p, pan); }
    if ((st.howl -= dt) < 0) { st.howl = R(.6, 1.4) * W.L.howl; if (d > 18 && !on) P.howl(pan, 1); }/* (far off, in the hall) */
    if (lv > 1 && (st.whisp -= dt) < 0) { st.whisp = R(14, 30); P.whisper((Math.random() - .5) * 2); }
    if (st.threat > .08 && (st.heart -= dt) < 0) { st.heart = 1.15 - .78 * st.threat; st.beatT = 0; P.heart(st.threat); }
    // the silences: the room drops away now and then, more often deeper in
    if ((st.quietT -= dt) < 0) { if (st.quiet) { st.quiet = false; st.quietT = R(20, 40) / (1 + lv * .6); } else { st.quiet = !on; st.quietT = R(4, 9); } } }
  // ---------------------------------------------------------------- spray (the points: splashes from feet and paws)
  function spray(x, y, z, n, up) { const pa = spl.geometry.attributes.position.array, v = spl.userData.v; for (let k = 0; k < n; k++) { const i = (spl.userData.n++ % 64) * 3, a = Math.random() * 6.28, s = .4 + Math.random() * 1.2;
      pa[i] = x + Math.cos(a) * .2; pa[i + 1] = y + .05; pa[i + 2] = z + Math.sin(a) * .2; v[i] = Math.cos(a) * s; v[i + 1] = up * (.5 + Math.random() * .6); v[i + 2] = Math.sin(a) * s; } }
  function sprayStep(dt) { const pa = spl.geometry.attributes.position.array, v = spl.userData.v; for (let i = 0; i < pa.length; i += 3) { if (pa[i + 1] < -20) continue; v[i + 1] -= 9.8 * dt; pa[i] += v[i] * dt; pa[i + 1] += v[i + 1] * dt; pa[i + 2] += v[i + 2] * dt; if (pa[i + 1] < -.05) pa[i + 1] = -50; }
    spl.geometry.attributes.position.needsUpdate = true; }

  // ---------------------------------------------------------------- you: walk, wade, swim, run while the breath lasts
  function hear(x, z, rad) { if (ai.grace > 0 || (ai.st !== 'roam' && ai.st !== 'hunt')) return; if (Math.hypot(dog.pos.x - x, dog.pos.z - z) < rad) { ai.st = 'hunt'; ai.tx = x; ai.tz = z; ai.goal = -1; ai.wait = 0; } }
  function walk(dt) { const L = W.L, H = K.H, turn = (H('ArrowLeft') || H('KeyA') ? -1 : 0) + (H('ArrowRight') || H('KeyD') ? 1 : 0), fw = (H('ArrowUp') || H('KeyW') ? 1 : 0) - (H('ArrowDown') || H('KeyS') ? .6 : 0), run = H('ShiftLeft') || H('ShiftRight');
    const ty = L.water ? M.type[cellOf(M, st.pz) * M.N + cellOf(M, st.px)] : 0, swim = ty === 2, mult = ty === 0 ? 1 : ty === 1 ? .7 : .5, sprint = run && fw > 0 && !st.tired && !swim;
    if (sprint) { st.stam -= dt / 2.8; st.rest = 0; if (st.stam <= 0) { st.stam = 0; st.tired = true; } } else { st.rest += dt; if (st.rest > .9) st.stam = Math.min(1, st.stam + dt * .2); if (st.tired && st.stam > .4) st.tired = false; }
    st.h += turn * TURN * dt; const want = fw * WALK * mult * (sprint ? RUN : 1); st.sp += (want - st.sp) * Math.min(1, dt * 7);
    collide(M, st.px + Math.sin(st.h) * st.sp * dt, st.pz - Math.cos(st.h) * st.sp * dt, .3, _o); st.px = _o.x; st.pz = _o.z;
    st.py += ((swim ? SWIM : L.water ? FY[ty] : FY[0]) - st.py) * Math.min(1, dt * 7); st.bob += Math.abs(st.sp) * dt * 3.4;
    if ((st.stepD += Math.abs(st.sp) * dt) > (swim ? 1.6 : sprint ? 1.5 : 1.05)) { st.stepD = 0;
      if (ty === 0) { K.sfx.play('shared/shoe', { vol: sprint ? .22 : .11, rate: R(.92, 1.08), fb: () => K.sfx.step(sprint ? .035 : .018) }); hear(st.px, st.pz, sprint ? 13 : 4); }
      else if (swim) { K.sfx.play('pool/swim', { vol: .3, rate: R(.9, 1.08), fb: () => { K.sfx.noise(.45, 650, .035, 0, 'lowpass', .7); K.sfx.noise(.3, 1500, .02, .15, 'bandpass', 1); } }); spray(st.px, 0, st.pz, 5, 1.4); hear(st.px, st.pz, 16); }
      else { K.sfx.play('pool/wade', { vol: sprint ? .36 : .22, rate: R(.92, 1.1), fb: () => K.sfx.noise(.22, 1000 + Math.random() * 500, sprint ? .06 : .035, 0, 'bandpass', .9, 420) }); spray(st.px, 0, st.pz, sprint ? 7 : 4, sprint ? 2.2 : 1.6); hear(st.px, st.pz, sprint ? 21 : 11); } }
    // the door
    const b = W.exitBox; if (st.px > b[0] + .2 && st.px < b[1] - .2 && st.pz < b[2] + CS * .62) { st.mode = 'out'; st.endT = 0; dog.vel.set(0, 0, 0); st.score += Math.max(100, 600 - Math.round(st.lt) * 2); G.score = st.score; beds(false);
      K.sfx.play('pool/exit', { vol: .35, fb: () => K.sfx.chord([57, 64, 69, 76], 2.6, .03, 0, 'sine', .6) }); K.sfx.play('shared/wind', { vol: .3, fb: () => K.sfx.noise(2.4, 900, .03, 0, 'lowpass', .5) }); } }/* (out: a shimmer, the night air) */

  // ---------------------------------------------------------------- it: always drifting to where you are, hearing you, seeing you from far off;
  //  then it stalks you at the edge of the haze, its head locked on, and charges: freezes, lunges, over the low walls, round the corners
  const inMaze = (x, z) => { const lo = M.ox + (M.N - M.n) / 2 * CS + 1, hi = lo + M.n * CS - 2; return x > lo && x < hi && z > lo && z < hi; };
  function think(dt) { const L = W.L, D = dog, dx = st.px - D.pos.x, dz = st.pz - D.pos.z, d = Math.hypot(dx, dz) || .01; ai.grace -= dt;
    if (ai.st === 'peek') { D.vel.multiplyScalar(1 - Math.min(1, dt * 8)); E.target.set(st.px, st.py + 1.5, st.pz); E.alert = true; E.charge = false; E.stalk = false; D.open += (.2 - D.open) * Math.min(1, dt * 4); return; }
    // a sense of you every few seconds, nearer the mark each maze
    if ((ai.sense -= dt) < 0) { ai.sense = Math.max(1.2, R(2.5, 5) - st.lv * .5); const r = 7 - st.lv * 1.5; ai.sx = st.px + R(-r, r); ai.sz = st.pz + R(-r, r); }
    // sight: farther than you can see it, unless its head is turned right away; over anything low enough
    let sees = false; if (ai.grace <= 0 && st.mode === 'play' && d < L.sight) { const fd = (dx * Math.sin(D.hYaw) + dz * Math.cos(D.hYaw)) / d; if (ai.st === 'charge' || ai.st === 'stalk' || fd > -.5 || d < 10) sees = los(M, D.eyes.x, D.eyes.y, D.eyes.z, st.px, st.py + 1.5, st.pz); }
    if (sees) { ai.seen = 0; ai.lx = st.px; ai.lz = st.pz; if (ai.st === 'roam' || ai.st === 'hunt') { ai.st = 'stalk'; ai.stalk = Math.max(.8, R(2, 3.4) - st.lv * .45); ai.pause = .3; ai.wait = 0; if (!st.demo) P.sting(); st.spotted = 1; } } else ai.seen += dt;
    if ((ai.st === 'charge' || ai.st === 'stalk') && ai.seen > 3.5) { ai.st = 'hunt'; ai.tx = ai.lx; ai.tz = ai.lz; }
    const edge = Math.max(8, L.fogF * .8); let gx, gz, v;
    if (ai.st === 'stalk') { gx = st.px; gz = st.pz; v = (d > edge ? 2.7 : d > edge * .7 ? .5 : 0) / L.dog;/* (keeps pace with your walk, no more) */ if (d < edge + 1.5) ai.stalk -= dt; if (ai.stalk <= 0 || d < 7) { ai.st = 'charge'; ai.chT = R(2, 3.2) + st.lv * .3; ai.pause = 0; if (!st.demo) P.snarl(panOf(D.pos.x, D.pos.z)); } }
    else if (ai.st === 'charge') { gx = st.px; gz = st.pz; v = 4.6; if ((ai.chT -= dt) < 0 && d > 8) { ai.st = 'stalk'; ai.stalk = Math.max(1, R(2, 3.4) - st.lv * .4); } }/* (in bursts: then it falls back to watching you) */
    else if (ai.st === 'hunt') { gx = ai.tx; gz = ai.tz; v = 3.4; if (Math.hypot(gx - D.pos.x, gz - D.pos.z) < 1.6) { ai.st = 'roam'; ai.wait = R(.3, 1); ai.sense = 0; } }
    else { gx = ai.sx; gz = ai.sz; v = 1.6 + st.lv * .2; if (Math.hypot(gx - D.pos.x, gz - D.pos.z) < 2.2 && ai.wait <= 0) { ai.wait = R(.5, 1.8); ai.sense = Math.min(ai.sense, ai.wait + .2); } }
    v *= L.dog;
    // the wrong rhythm: dead stops, the freeze before a lunge, the lunge, a short stagger after
    if (ai.pause > 0) { ai.pause -= dt; v = 0; if (ai.pause <= 0 && ai.st === 'charge' && d < 8 && sees) { ai.lunge = .7; ai.ldx = dx / d; ai.ldz = dz / d; if (!st.demo) P.snarl(panOf(D.pos.x, D.pos.z)); } }
    else if (ai.lunge > 0) { ai.lunge -= dt; v = 10 * L.dog; if (ai.lunge <= 0) ai.cool = .9; }
    else if (ai.cool > 0) { ai.cool -= dt; v *= .55; }
    else if (ai.wait > 0) { ai.wait -= dt; v = 0; }
    else { if (ai.st === 'charge' && sees && d < 8.5 && Math.random() < dt * .9) ai.pause = R(.18, .38);
      if ((ai.hitch -= dt) < 0) { ai.hitch = R(3, 7); if (ai.st === 'roam' || ai.st === 'hunt') ai.pause = R(.2, .8); } }
    // the way: straight where nothing stands between (round corners, over low walls once it's after you), else the next cell on the shortest way
    let tx = gx, tz = gz; const di = cellOf(M, D.pos.x), dj = cellOf(M, D.pos.z), gi = cellOf(M, gx), gj = cellOf(M, gz), over = L.wallH < 2.2 && ai.st !== 'roam';
    if (ai.lunge > 0) { tx = D.pos.x + ai.ldx * 4; tz = D.pos.z + ai.ldz * 4; }
    else if ((di !== gi || dj !== gj) && !over && !los(M, D.pos.x, 1.2, D.pos.z, gx, 1.2, gz)) { const gk = gj * M.N + gi; if (gk !== ai.gk || (ai.think -= dt) < 0) { bfs(M, gi, gj, ai.dist); ai.gk = gk; ai.think = .3; }
      const cur = ai.dist[dj * M.N + di]; let best = -1; if (cur > 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (dj + b) * M.N + di + a; if (ai.dist[k] === cur - 1 && passOk(di, dj, a, b)) { best = k; break; } }
      if (best >= 0) { tx = M.cx(best % M.N); tz = M.cx((best / M.N) | 0); } }
    if (ai.lunge <= 0 && wallTop(M, D.pos.x, D.pos.z) > -9) v *= .5;/* (climbing over) */
    if (L.water && M.type[cellOf(M, D.pos.z) * M.N + cellOf(M, D.pos.x)] === 2) v *= .75;/* (wading the deep end) */
    const ch = ai.st === 'charge', ex = tx - D.pos.x, ez = tz - D.pos.z, e = Math.hypot(ex, ez) || 1, stut = ai.lunge > 0 ? 1 : ch ? .6 + .4 * Math.abs(Math.sin(st.t * 6.1 + Math.sin(st.t * 2.3) * 2)) : .72 + .28 * Math.abs(Math.sin(st.t * 2.9 + Math.sin(st.t * 1.3) * 2));
    const k = Math.min(1, dt * (ai.lunge > 0 ? 9 : v === 0 ? 7 : ch ? 5 : 3)); D.vel.x += (ex / e * v * stut - D.vel.x) * k; D.vel.z += (ez / e * v * stut - D.vel.z) * k;
    if (ai.lunge > 0 && wallTop(M, D.pos.x + D.vel.x * .3, D.pos.z + D.vel.z * .3) > 2) { ai.lunge = 0; ai.cool = .6; }/* (a lunge stops at a tall wall) */
    const lo = M.ox + (M.N - M.n) / 2 * CS + 1, hi = lo + M.n * CS - 2; D.pos.x = clamp(D.pos.x, lo, hi); D.pos.z = clamp(D.pos.z, lo, hi);
    // its head: hanging, nosing towards where it thinks you are; up and locked on you once it knows
    const aware = sees || ai.st === 'stalk' || ch || (ai.st === 'hunt' && ai.seen < 6); E.alert = aware; E.charge = ch || ai.lunge > 0; E.stalk = ai.st === 'stalk' && !ch;
    if (aware) E.target.set(st.px, st.py + 1.5, st.pz); else E.target.set(ai.sx, 0, ai.sz);
    D.open += ((ch ? .45 : ai.st === 'stalk' ? .25 : .08) + (ai.lunge > 0 ? .35 : 0) - D.open) * Math.min(1, dt * 4);
    if (st.mode === 'play' && !st.demo && (d < CATCH || Math.hypot(D.neck.x - st.px, D.neck.z - st.pz) < 2)) caught(); }
  const passOk = (i, j, a, b) => { const N = M.N; if (a === 1) return !M.V[j * (N + 1) + i + 1]; if (a === -1) return !M.V[j * (N + 1) + i]; if (b === 1) return !M.H[(j + 1) * N + i]; return !M.H[j * N + i]; };
  function caught() { st.mode = 'scare'; st.endT = 0; S.fog.color.copy(S.lin(0x070505)); S.fog.near = .5; S.fog.far = 5.5; S.scene.background = new THREE.Color(0x050404); scareL.intensity = 7; W.grp.visible = false; dog.faceOnly(true); spl.visible = me.visible = false; st.deaths++; beds(false); P.scare(); K.shake = 1.5; st.flash = 1; dog.vel.set(0, 0, 0); ai.lunge = ai.pause = 0; }
  // a glimpse: far off at the edge of what you can see, standing, looking at you; the lights blink and it is gone
  function peek(dt) { const L = W.L; if (st.demo || st.mode !== 'play') return;
    if (ai.st === 'peek') { if ((ai.peekT -= dt) < 0) { st.dark = Math.max(st.dark, .3); dog.place(ai.rx, ai.rz, ai.ryaw, E); ai.st = 'roam'; ai.sense = 0; P.clunk(); } return; }
    if ((st.peekT -= dt) > 0 || ai.st !== 'roam' || ai.grace > 0) return; st.peekT = R(.7, 1.3) * L.peek;
    const d = Math.hypot(dog.pos.x - st.px, dog.pos.z - st.pz), fd = Math.max(5.5, L.fogF * .85); if (d < fd + 6) return;
    for (let k = 0; k < 14; k++) { const a = st.h + (Math.random() - .5) * 1.1, x = st.px + Math.sin(a) * fd, z = st.pz - Math.cos(a) * fd;
      if (!inMaze(x, z) || wallTop(M, x, z) > -9 || !los(M, st.px, st.py + 1.5, st.pz, x, 3.8, z)) continue;
      ai.rx = dog.pos.x; ai.rz = dog.pos.z; ai.ryaw = dog.yaw; dog.place(x, z, Math.atan2(st.px - x, st.pz - z), E); dog.hang = 0; ai.st = 'peek'; ai.peekT = R(1.4, 2.4); return; } }
  // look back (SPACE) and now and then it is standing right there behind you
  function behind() { if (st.demo || st.mode !== 'play' || ai.st !== 'roam' || ai.grace > 0 || (st.behindT || 0) > st.t || Math.random() > .4) return; const fx = Math.sin(st.h), fz = -Math.cos(st.h);
    for (const r of [6.5, 5, 8]) { const x = st.px - fx * r, z = st.pz - fz * r; if (!inMaze(x, z) || wallTop(M, x, z) > -9 || !los(M, st.px, st.py + 1.5, st.pz, x, 3, z)) continue;
      ai.rx = dog.pos.x; ai.rz = dog.pos.z; ai.ryaw = dog.yaw; dog.place(x, z, Math.atan2(st.px - x, st.pz - z), E); dog.hang = 0; ai.st = 'peek'; ai.peekT = R(.9, 1.5); st.behindT = st.t + R(25, 45); P.breath(1, 0, false); return; } }
  // the lights: out all at once now and then (more often deeper in), back with a clunk
  function lights(dt) { const L = W.L; if (L.outs && st.mode === 'play' && !st.demo && (st.outT -= dt) < 0) { st.outT = R(.6, 1.4) * L.outs; st.dark = R(.5, 1.6) + st.lv * .35; P.clunk(); st.cutAt = Math.random() < .45 ? R(.1, st.dark - .15) : -1; }/* (and sometimes, for a frame or two in the dark, its face) */
    const dk = st.dark > 0 && st.mode === 'play'; if (st.dark > 0) st.dark -= dt;
    if (dk && st.cutAt > 0 && st.dark <= st.cutAt) { st.cutAt = -1; st.cutF = 2; P.cut(); }
    // standing there in a glimpse, the lights stutter round it
    if (ai.st === 'peek' && !dk) { if (Math.random() < dt * 9) { const on = Math.random() > .4; W.panels.visible = on; S.hemi.intensity = L.hemiI * (on ? 1 : .2); } st.flk = true; } else if (st.flk && !dk) { st.flk = false; W.panels.visible = true; S.hemi.intensity = L.hemiI; }
    if (dk !== !!st.wasDark) { st.wasDark = dk; W.panels.visible = !dk; if (W.refl) W.refl.visible = !dk; S.hemi.intensity = L.hemiI * (dk ? .1 : 1); S.opts.exposure = L.exp * (dk ? .45 : 1); if (!dk && st.mode === 'play' && !st.demo) P.clunk(); } }

  // ---------------------------------------------------------------- the world each frame: balls, lights, water, reflections
  function props(dt) { const L = W.L;
    if (W.balls) { W.bl.forEach((b, bi) => { const dx = b.x - st.px, dz = b.z - st.pz, d = Math.hypot(dx, dz); if (d < .75 && st.mode === 'play') { b.vx += dx / (d || 1) * 2.6; b.vz += dz / (d || 1) * 2.6; if (!st.demo && Math.abs(st.sp) > .5 && (b.hit || 0) <= 0) { b.hit = .6; K.sfx.play('pool/ball', { vol: .3, rate: R(.9, 1.1), fb: () => { K.sfx.noise(.12, 700, .04, 0, 'bandpass', 1.2); K.sfx.tone(180, .12, 'sine', .04, 0, 120); } }); hear(b.x, b.z, 10); } }
        b.hit = (b.hit || 0) - dt; b.vx *= 1 - Math.min(1, dt * .9); b.vz *= 1 - Math.min(1, dt * .9); collide(M, b.x + b.vx * dt, b.z + b.vz * dt, .33, _o); if (_o.x !== b.x + b.vx * dt) b.vx *= -.6; if (_o.z !== b.z + b.vz * dt) b.vz *= -.6; b.x = _o.x; b.z = _o.z;
        const fl = floorAt(M, b.x, b.z), wet = L.water && fl < 0; b.spin += Math.hypot(b.vx, b.vz) * dt * 3; const y = (wet ? .14 + Math.sin(st.t * 1.4 + b.ph) * .04 : fl + .33);
        _m.compose(_v.set(b.x, y, b.z), _q.setFromEuler(_e.set(Math.sin(b.ph + st.t * .3) * .3 + b.spin, b.ph, .2)), _s.set(1, 1, 1)); W.balls.setMatrixAt(bi, _m); });
      W.balls.instanceMatrix.needsUpdate = true; }
    let ch = false; for (const k of W.flick) if (Math.random() < dt * (L.night ? 2 : 4)) { W.panelState[k] = W.panelState[k] > .5 ? .06 : (Math.random() < .3 ? 1.6 : 1); W.panels.setColorAt(k, _col.setScalar(W.panelState[k])); ch = true; }
    if (ch) W.panels.instanceColor.needsUpdate = true;
    if (W.water) { const t = W.water.material.map.offset; t.x = (t.x + dt * .018) % 1; t.y = (t.y + dt * .011) % 1; reflect(); }
    W.halo.material.opacity = .45 + Math.sin(st.t * 3) * .08; }
  function reflect() { const cam = S.cam.position, P = W.panelPos, L = W.L, ceil = L.ceil, sz = L.lights.sz, rf = W.refl; let n = 0; if (cam.y < .05) { rf.count = 0; return; }
    for (let k = 0; k < P.length / 2 && n < 160; k++) { const x = P[k * 2], z = P[k * 2 + 1], dd = (x - cam.x) ** 2 + (z - cam.z) ** 2; if (dd > 900 || W.panelState[k] < .2) continue;
      const t = cam.y / (cam.y + ceil), rx = cam.x + (x - cam.x) * t, rz = cam.z + (z - cam.z) * t; if (floorAt(M, rx, rz) > 0 || wallTop(M, rx, rz) > -9) continue;
      const w = Math.sin(st.t * 2 + x * 1.7 + z) * .04; _m.compose(_v.set(rx + w, 0, rz), _q.identity(), _s.set(sz[0] * t * 1.6, 1, sz[1] * t * 1.6 * (1 + Math.min(2, Math.sqrt(dd) / 9)))); rf.setMatrixAt(n, _m);
      rf.setColorAt(n, _col.setScalar(.5 * W.panelState[k] * (1 - Math.sqrt(dd) / 30) ** 2)); n++; }
    rf.count = n; rf.instanceMatrix.needsUpdate = true; if (rf.instanceColor) rf.instanceColor.needsUpdate = true; }

  // ---------------------------------------------------------------- the camera: close behind you, pulled in where a wall stands between (SPACE: in front, looking back)
  function view(dt) { const cam = S.cam, fx = Math.sin(st.h), fz = -Math.cos(st.h), s = K.H('Space') && st.mode === 'play' ? -1 : 1, hy = st.py + 1.45, want = 3.2, wy = Math.max(st.py + 2.05, W.L.water ? .6 : FY[0] + 1.4);
    const wx = st.px - fx * want * s, wz = st.pz - fz * want * s; let free = want;
    for (let k = 1; k <= 14; k++) { const t = k / 12, x = st.px + (wx - st.px) * t, z = st.pz + (wz - st.pz) * t, y = hy + (wy - hy) * t; if (wallTop(M, x, z) > y - .3) { free = want * t - .45; break; } }
    if (s !== st.lastS) { st.camD = free; st.lastS = s; if (s < 0) behind(); } if (free < st.camD) { st.camD = Math.max(.35, free); st.roomT = 0; } else if ((st.roomT += dt) > 1.6) st.camD += (free - st.camD) * Math.min(1, dt * 1.4);
    const k = st.camD / want, b = Math.sin(st.bob) * .03; cam.position.set(st.px - fx * st.camD * s, hy + (wy - hy) * k + b, st.pz - fz * st.camD * s);
    // at night, over the shoulder (so you don't stand in your own torch), unless a wall is there
    const shW = W.L.night ? .55 : 0, sx = cam.position.x - fz * shW, sz = cam.position.z + fx * shW, shOk = shW > 0 && wallTop(M, sx, sz) < cam.position.y - .3 && wallTop(M, st.px - fz * shW, st.pz + fx * shW) < cam.position.y - .3;
    if (!shOk) st.sh = 0; else st.sh = Math.min(shW, (st.sh || 0) + dt * .6); cam.position.x -= fz * st.sh; cam.position.z += fx * st.sh;
    // it close in front: the view lifts to its face
    const ddx = dog.pos.x - st.px, ddz = dog.pos.z - st.pz, dd = Math.hypot(ddx, ddz) || 1, inF = (ddx * fx + ddz * fz) / dd * s, up = st.mode === 'play' && inF > .3 ? clamp((13 - dd) / 9, 0, 1) * inF : 0;
    st.lift = (st.lift || 0) + (up - (st.lift || 0)) * Math.min(1, dt * 3); const ly = hy - .25 + (s < 0 ? .3 : 0);
    if (st.mode === 'scare') cam.position.set(st.px, hy + .1, st.pz);/* (its face, first person) */
    if (st.mode === 'scare') { cam.lookAt(dog.hp.x, Math.min(dog.hp.y, hy + 1), dog.hp.z); } else cam.lookAt(st.px + fx * 6 * s, ly + (Math.min(dog.hp.y, ly + 7) - ly) * st.lift, st.pz + fz * 6 * s);
    // you: hidden when the camera is right at you
    me.visible = st.camD > .8 && st.mode !== 'scare'; me.position.set(st.px, st.py, st.pz); me.rotation.y = Math.PI - st.h; const sw = Math.sin(st.bob) * Math.min(1, Math.abs(st.sp) / 3) * .7, Lm = me.userData.limbs;
    Lm[0].rotation.x = sw; Lm[1].rotation.x = -sw; Lm[2].rotation.x = -sw * .8; Lm[3].rotation.x = sw * .8;
    if (W.L.night) { spot.position.set(st.px + fx * .3 * s + fz * .3, hy + .45, st.pz + fz * .3 * s - fx * .3);/* (held up, ahead of you) */ spot.target.position.set(st.px + fx * 10 * s, hy - 1.3, st.pz + fz * 10 * s); spot.target.updateMatrixWorld(); } }

  // ---------------------------------------------------------------- the round
  const self = {
    overTitle: '', score: 0,
    init() { G = this; if (!S) build(); K.sfx.preload(['free/buzz', 'free/drip', 'shared/pant', 'shared/shoe', 'pool/swim', 'pool/wade', 'pool/exit', 'shared/wind', 'pool/ball', 'pool/crack', 'pool/wet', 'pool/breath', 'pool/snarl', 'pool/whimper', 'pool/howl',
      'silo/stinger', 'expo/screech', 'shared/boom', 'free/tvstatic_1', 'shared/breaker', 'shared/flicker', 'silo/whisper', 'silo/heart_slow', 'silo/heart_fast', 'souterrain/rumble', 'souterrain/air']); const warm = st.demo && W && W.L.id === 'pool'; st.demo = false; st.score = 0; st.deaths = 0; this.score = 0; st.mode = 'play'; st.t = 0; loadLevel(0, warm); },
    attract(dt) { G = this; if (!S) build(); if (!st.demo) { st.demo = true; beds(false); loadLevel(0, !!W && W.L.id === 'pool'); st.mode = 'title'; ai.grace = 1e9; } st.t += dt; E.t = st.t;
      think(dt); dog.update(dt, E); props(dt); sprayStep(dt); const a = st.t * .05, cx = M.cx(M.N >> 1); S.cam.position.set(cx + Math.cos(a) * 15, 7.5, cx + Math.sin(a) * 15); S.cam.lookAt(dog.pos.x, 3, dog.pos.z); me.visible = false; S.draw(K); },
    step(dt) { G = this; st.t += dt; st.lt += dt; E.t = st.t; st.toastT -= dt; st.beatT = (st.beatT ?? 9) + dt; st.flash = Math.max(0, st.flash - dt * 4); st.spotted = Math.max(0, st.spotted - dt);
      if (st.mode === 'play') { walk(dt); if (st.mode === 'play') { think(dt); peek(dt); dread(dt); ambient(dt); } }
      else if (st.mode === 'scare') { st.endT += dt; if (st.endT > SC + .25) { st.mode = 'dead'; st.endT = 0; dog.scareK = 0; } }
      else if (st.mode === 'dead') { st.endT += dt; if (st.endT > 1.6) { st.mode = 'play'; loadLevel(st.lv, true); } }
      else if (st.mode === 'out') { st.endT += dt; st.pz -= dt * 1.2; if (st.endT > 1.8) { if (st.lv < LEVELS.length - 1) { st.mode = 'play'; loadLevel(st.lv + 1); } else { this.overTitle = 'You got out'; this.score = st.score + Math.max(0, 400 - st.deaths * 50); beds(false); P.stop(); K.end(); return; } } }
      lights(dt); P.frame(dt, { out: !st.demo, on: st.bed && st.mode === 'play', threat: st.threat, quiet: st.quiet, lvl: st.lv }); dog.update(dt, E); props(dt); sprayStep(dt); view(dt);
      if (st.cutF > 0 && st.mode === 'play') { st.cutF--; dog.faceOnly(true); dog.scare(S.cam, .7); S.cam.getWorldDirection(_v); scareL.position.copy(S.cam.position).addScaledVector(_v, .5); scareL.position.y -= .7; scareL.intensity = 6; if (st.cutF === 0) st.cutEnd = true; }
      else if (st.cutEnd && st.mode === 'play') { st.cutEnd = false; dog.scareK = 0; dog.faceOnly(false); scareL.intensity = 0; } if (st.mode === 'scare') { dog.scare(S.cam, Math.min(1, st.endT / SC)); S.cam.getWorldDirection(_v); scareL.position.copy(S.cam.position).addScaledVector(_v, .6); scareL.position.y -= .8; } },
    draw() { if (!S) return; if (st.mode === 'dead') { c.fillStyle = '#000'; c.fillRect(0, 0, LW, LH); const a = clamp(st.endT * 2, 0, 1) * clamp((1.6 - st.endT) * 3, 0, 1); c.globalAlpha = a; K.serif('It caught you', LW / 2, LH / 2, 16, '#d8d0c4', 1); c.globalAlpha = 1; return; }
      S.draw(K); const m = st.mode;
      if (m === 'scare') { const k = st.endT; if (k > SC) { c.fillStyle = '#000'; c.fillRect(0, 0, LW, LH); return; }/* the cut to black */
        if (k < .06) { c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(0, 0, LW, LH); } else if (k > .22 && k < .27) { c.fillStyle = 'rgba(255,240,235,.55)'; c.fillRect(0, 0, LW, LH); }
        const g = c.createRadialGradient(LW / 2, LH / 2, LH * .35, LW / 2, LH / 2, LW * .6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${k > .22 ? 60 : 0},0,0,.85)`); c.fillStyle = g; c.fillRect(0, 0, LW, LH); return; }
      dreadFrame();
      if (st.toastT > 0 && m === 'play') { const a = clamp(st.toastT * 1.4, 0, 1) * clamp((3.2 - st.toastT) * 3, 0, 1), L = W.L; c.globalAlpha = a * .5; c.fillStyle = '#000'; c.fillRect(0, 24, LW, 34); c.globalAlpha = a;
        K.caps(`MAZE ${st.lv + 1} OF ${LEVELS.length}`, LW / 2, 33, 5, 'rgba(243,234,216,.75)', 1, 3); K.serif(L.name, LW / 2, 49, 15, '#f3ead8', 1); c.globalAlpha = 1; }
      if (m === 'play' && st.stam < .999) { const w = 54, x = LW / 2 - w / 2, y = LH - 12; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x - 1, y - 1, w + 2, 4); c.fillStyle = st.tired ? '#c84a4a' : 'rgba(243,234,216,.8)'; c.fillRect(x, y, w * st.stam, 2); }
      if (m === 'out') { c.fillStyle = `rgba(250,250,246,${clamp(st.endT / 1.4, 0, 1)})`; c.fillRect(0, 0, LW, LH); } },
    exit() { beds(false); P.stop(); if (W) W.dispose(); W = null; if (S) S.free(); S = null; dog = null; me = null; spot = null; spl = null; M = null; st.demo = false; } };
  // the edges close in as it comes, a red at the rim with the heart
  function dreadFrame() { const t = st.threat, night = W.L.night; if (t < .02 && !night) return; const g = c.createRadialGradient(LW / 2, LH / 2, LH * (.55 - t * .25), LW / 2, LH / 2, LW * .62), beat = Math.max(0, 1 - (st.beatT ?? 9) / .3);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${Math.round(40 + 60 * t * beat)},0,0,${clamp(t * .8 + (night ? .2 : 0), 0, .85)})`); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
    if (t > .5) for (let i = 0; i < (t - .5) * 16; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * .06})`; c.fillRect(0, Math.random() * LH, LW, 1); }
    if (st.spotted > 0) { c.fillStyle = `rgba(255,255,255,${st.spotted * .12})`; c.fillRect(0, 0, LW, LH); } }
  try { window.__poolDbg = { st, ai, get dog() { return dog; }, get M() { return M; }, get W() { return W; }, get S() { return S; }, load: (i) => loadLevel(i) }; } catch (e) { /* no page */ }/* (for tests) */
  return self; }
