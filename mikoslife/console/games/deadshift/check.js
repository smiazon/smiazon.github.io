// DEAD SHIFT — checks for the newer maps, never loaded by the game itself. In the console of a muted tab:
//   const C = await import('./check.js'); C.doors(__t); C.stuck(__t); C.hunt(__t, 12); C.walk(__t, 200)
// doors: whatever order the doors are opened in, can every way in that is live reach the start?
export function doors(T) {
  const L = T.game.level, all = Object.values(L.doors), seen = new Set(), bad = {}, q = [[]]; let states = 0; if (all.length > 14) return manyDoors(T);
  while (q.length) {
    const set = q.shift(), key = [...set].sort((a, b) => a - b).join(); if (seen.has(key)) continue; seen.add(key); states++;
    const Z = new Set([L.start]); for (const id of set) for (const z of L.doors[id].zones) Z.add(z); for (const d of all) d.open = set.includes(d.id);
    const s = L.spawnPoint(); L.computeFlow(s.x, s.y, s.z);
    for (const w of L.spawns) if (Z.has(w.zone)) { const d = w.type === 'window' ? L.distAt(w.innerX - w.dx * 0.9, w.y, w.innerZ - w.dz * 0.9) : L.distAt(w.standX, w.y, w.standZ); if (d > 1e8) (bad[`${w.type} ${w.x},${w.z} ${w.zone}`] ??= []).push(key); }
    for (const d of all) if (!d.open && (!d.needs || Z.has(d.needs)) && d.zones.some((z) => Z.has(z))) q.push([...set, d.id]);
  }
  for (const d of all) d.open = false; return { states, spawns: L.spawns.length, bad, noZone: [...L.spawns, ...L.objects].filter((w) => !w.zone).map((w) => [w.type, w.x, w.z]) };
}
/** the same question where there are too many doors to try every order one by one. With every door shut the map falls apart into islands: if each part lies
 * on one island, and every door only names parts of the islands it joins, then no order can wake a part you can't reach. A few whole orders are then really walked */
function manyDoors(T, orders = 14) {
  const L = T.game.level, all = Object.values(L.doors), { from, to } = L.edges, isle = new Int16Array(L.N).fill(-1), next = Array.from({ length: L.N }, () => []), bad = {}; let n = 0; { const fwd = Array.from({ length: L.N }, () => []), S = L.spawnPoint(); for (let i = 0; i < from.length; i++) fwd[from[i]].push(to[i]); const can = flood(L, L.nodeAt(S.x, S.y, S.z), (i) => fwd[i]); /* roofs and wall tops nobody gets to are left out */ for (let i = 0; i < from.length; i++) if (can[from[i]] && can[to[i]]) { next[from[i]].push(to[i]); next[to[i]].push(from[i]); } for (let i = 0; i < L.N; i++) if (!can[i]) isle[i] = -2; }
  for (let i = 0; i < L.N; i++) { if (isle[i] !== -1 || L.doorOf[i]) continue; const q = [i]; isle[i] = n; while (q.length) for (const b of next[q.pop()]) if (isle[b] === -1 && !L.doorOf[b]) { isle[b] = n; q.push(b); } n++; }
  const where = (w) => { const i = w.type === 'window' ? L.nodeAt(w.innerX - w.dx * 0.9, w.y, w.innerZ - w.dz * 0.9) : L.nodeAt(w.standX, w.y, w.standZ); return i < 0 ? -1 : isle[i]; }, of = {}; for (const w of L.spawns) (of[w.zone] ??= new Set()).add(where(w)); for (const [z, S] of Object.entries(of)) if (S.size > 1 || S.has(-1)) bad['part ' + z] = [...S];
  const joins = {}; for (const d of all) { const S = joins[d.id] = new Set(); for (let i = 0; i < L.N; i++) if (L.doorOf[i] === d.id) for (const b of next[i]) if (!L.doorOf[b]) S.add(isle[b]); const big = [...S].filter((k) => isle.reduce((a, v) => a + (v === k), 0) > 8); if (big.length !== 2) bad['door ' + d.id] = { joins: big }; for (const z of d.zones) if (of[z] && ![...of[z]].every((k) => S.has(k))) bad[`door ${d.id} wakes ${z}`] = true; }
  let states = 0; for (let k = 0; k < orders; k++) { const Z = new Set([L.start]); for (const d of all) d.open = false; for (;;) { const c = all.filter((d) => !d.open && d.zones.some((z) => Z.has(z))); if (!c.length) break; const d = c[Math.floor(Math.random() * c.length)]; d.open = true; for (const z of d.zones) Z.add(z); states++; const s = L.spawnPoint(); L.computeFlow(s.x, s.y, s.z); for (const w of L.spawns) if (Z.has(w.zone)) { const e = w.type === 'window' ? L.distAt(w.innerX - w.dx * 0.9, w.y, w.innerZ - w.dz * 0.9) : L.distAt(w.standX, w.y, w.standZ); if (e > 1e8) (bad[`${w.type} ${w.x},${w.z} ${w.zone}`] ??= []).push(d.id); } } }
  for (const d of all) d.open = false; return { states, islands: n, spawns: L.spawns.length, bad, noZone: [...L.spawns, ...L.objects].filter((w) => !w.zone).map((w) => [w.type, w.x, w.z]) };
}
function open(L, on = true) { for (const d of Object.values(L.doors)) { d.open = on; for (const s of d.solids) s.off = on; } }
function flood(L, from, next) { const seen = new Uint8Array(L.N), st = [from]; seen[from] = 1; while (st.length) for (const b of next(st.pop())) if (!seen[b]) { seen[b] = 1; st.push(b); } return seen; }
/** with every door open: can you always get back from anywhere you can get to (your jump, not theirs)? and can they get to you there? */
export function stuck(T) {
  const L = T.game.level, { from, to, kind } = L.edges, out = Array.from({ length: L.N }, () => []), back = Array.from({ length: L.N }, () => []), dOut = Array.from({ length: L.N }, () => []);
  for (let i = 0; i < from.length; i++) { const a = from[i], b = to[i]; dOut[b].push(a); if (kind[i] !== 1 || L.Y[b] - L.Y[a] <= 1.0) { out[a].push(b); back[b].push(a); } }
  const s = L.spawnPoint(), n = L.nodeAt(s.x, s.y, s.z), can = flood(L, n, (i) => out[i]), ret = flood(L, n, (i) => back[i]), dead = flood(L, n, (i) => dOut[i]), lost = [], safe = [];
  let reach = 0; for (let i = 0; i < L.N; i++) { if (!can[i]) continue; reach++; if (!ret[i]) lost.push([+L.X[i].toFixed(1), +L.Y[i].toFixed(1), +L.Z[i].toFixed(1)]); }
  // and the other way round: from the start, the dead must be able to climb wherever you can stand
  const dFwd = Array.from({ length: L.N }, () => []); for (let i = 0; i < from.length; i++) dFwd[from[i]].push(to[i]); const hunt = flood(L, n, (i) => dFwd[i]); for (let i = 0; i < L.N; i++) if (can[i] && !hunt[i]) safe.push([+L.X[i].toFixed(1), +L.Y[i].toFixed(1), +L.Z[i].toFixed(1)]);
  return { nodes: L.N, edges: from.length, reach, lostCount: lost.length, lost: lost.slice(0, 40), safeCount: safe.length, safe: safe.slice(0, 40), deadLost: dead.reduce((a, v, i) => a + (can[i] && !v ? 1 : 0), 0) };
}
/** really spawn one from every way in, with you standing at n places in turn, and see who does not arrive */
export function hunt(T, n = 6, secs = 60, spots = null) {
  const g = T.game, L = g.level, res = []; T.play(); open(L); for (const d of Object.values(L.doors)) for (const z of d.zones) L.openZones.add(z); g.player.hp = g.player.maxHp = 1e9; g.round.betweenT = 1e9; g.round.active = false;
  const S = L.spawnPoint(), first = L.nodeAt(S.x, S.y, S.z); L.computeFlow(S.x, S.y, S.z); const ok = []; { const { from, to, kind } = L.edges, out = Array.from({ length: L.N }, () => []); for (let i = 0; i < from.length; i++) if (kind[i] !== 1 || L.Y[to[i]] - L.Y[from[i]] <= 1.0) out[from[i]].push(to[i]); const can = flood(L, first, (i) => out[i]); for (let i = 0; i < L.N; i++) if (can[i]) ok.push(i); }
  for (let k = 0; k < (spots?.length || n); k++) {
    const at = spots ? spots[k] : (() => { const i = k ? ok[Math.floor((k * 0.61803 % 1) * ok.length)] : first; return [L.X[i], L.Y[i], L.Z[i]]; })(), late = []; let worst = 0;
    for (let b = 0; b < L.spawns.length; b += 20) {
      g.zombies.clear(); const list = L.spawns.slice(b, b + 20).map((w) => { const z = g.zombies.spawn(w, 6, 'dead'); z.speed = 3.2; z.gait = 'run'; z.w = w; z.best = 1e9; return z; }); for (const w of L.windows) while (w.planks) L.removePlank(w);
      const left = new Set(list); let t = 0; while (left.size && t < secs) { t += 1 / 20; g.player.pos.set(...at); g.player.vel.set(0, 0, 0); g.player.hp = 1e9; g.zombies.update(1 / 20); g.time += 1 / 20; for (const z of [...left]) { const d = Math.hypot(z.x - at[0], z.z - at[2], z.y - at[1]); if (d < z.best) z.best = d; if (Math.hypot(z.x - (z.chkX ?? 1e9), z.z - (z.chkZ ?? 1e9)) > 0.8) { z.chkX = z.x; z.chkZ = z.z; z.chkT = t; } if (d < 2.2) { left.delete(z); worst = Math.max(worst, t); g.zombies.list.splice(g.zombies.list.indexOf(z), 1); g.scene.remove(z.parts.root); } } }
      for (const z of left) late.push({ way: `${z.w.type} ${z.w.x},${z.w.z}`, now: [z.x, z.y, z.z].map((v) => +v.toFixed(1)), state: z.state, best: +z.best.toFixed(1), still: +(t - (z.chkT || 0)).toFixed(0) }); /* still: seconds since it last got anywhere. A small number only means a long walk */
    }
    res.push({ at: at.map((v) => +v.toFixed(1)), worst: +worst.toFixed(0), late });
  }
  g.zombies.clear(); return res;
}
/** a drunk with your legs: runs, turns and jumps for a while. where was it when it could not get home any more, or stopped moving? */
export function walk(T, secs = 120, seed = 1) {
  const g = T.game, L = g.level; T.play(); open(L); for (const d of Object.values(L.doors)) for (const z of d.zones) L.openZones.add(z); g.zombies.clear(); g.round.betweenT = 1e9; g.round.active = false; const P = g.player, I = T.input; let r = seed; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, bad = [], zones = {}; P.hp = P.maxHp = 1e9;
  const s = L.spawnPoint(); let still = 0, lx = P.pos.x, lz = P.pos.z, yaw = 0, turn = 0, low = 0;
  const { from, to, kind } = L.edges, back = Array.from({ length: L.N }, () => []); for (let i = 0; i < from.length; i++) if (kind[i] !== 1 || L.Y[to[i]] - L.Y[from[i]] <= 1.0) back[to[i]].push(from[i]); const out = Array.from({ length: L.N }, () => []); for (let i = 0; i < from.length; i++) if (kind[i] !== 1 || L.Y[to[i]] - L.Y[from[i]] <= 1.0) out[from[i]].push(to[i]); const n0 = L.nodeAt(s.x, s.y, s.z), can = flood(L, n0, (i) => out[i]), ret = flood(L, n0, (i) => back[i]);
  for (let t = 0; t < secs; t += 1 / 30) {
    turn -= 1 / 30; if (turn <= 0) { turn = 0.6 + R() * 2.4; if (R() < 0.2) { const q = Math.floor(R() * L.N); if (can[q]) { P.pos.set(L.X[q], L.Y[q] + 0.1, L.Z[q]); P.vel.set(0, 0, 0); } } yaw = R() * 6.28; } P.yaw = yaw; g.inputEnabled = true; I.keys.add('KeyW'); I.keys.add('ShiftLeft'); if (R() < 0.06) I.taps.add('Space'); I.update(1 / 30); P.hp = 1e9; g.zombies.clear(); P.update(1 / 30, I, T.settings);
    const z = L.zoneOfPos(P.pos.x, P.pos.z, P.pos.y + 0.5) || 'OUT'; zones[z] = (zones[z] || 0) + 1; low = Math.min(low, P.pos.y); if (z === 'OUT' && bad.length < 30) bad.push(['out', ...P.pos.toArray().map((v) => +v.toFixed(1))]);
    if (P.onGround && Math.floor(t * 30) % 15 === 0) { const n = L.nodeAt(P.pos.x, P.pos.y, P.pos.z); if (n < 0 || !ret[n]) { if (bad.length < 30) bad.push(['no way home', ...P.pos.toArray().map((v) => +v.toFixed(1))]); const q = L.nodeAt(s.x, s.y, s.z); P.pos.set(L.X[q], L.Y[q], L.Z[q]); } }
  } I.keys.clear(); return { zones, bad, low };
}
/** pictures of a list of [from, to, zone] on one sheet, posted to the test server as frame n */
export async function sheet(T, cams, n, cols = 3, fov = 70) {
  T.step(120); const w = cols > 2 ? 480 : 720, h = w * 9 / 16, cv = document.createElement('canvas'); cv.width = w * cols; cv.height = h * Math.ceil(cams.length / cols); const x = cv.getContext('2d');
  for (let i = 0; i < cams.length; i++) { T.cam(cams[i][0], cams[i][1], cams[i][2], fov); T.draw(); x.drawImage(T.renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h, w, h); }
  const b = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.88)); await fetch(`/__intro_frame?i=${n}`, { method: 'POST', body: b });
}
/** can this thing be used from somewhere you can stand? returns the place, or null */
export function standFor(T, it) {
  const g = T.game, L = g.level, ok = []; for (let i = 0; i < L.N; i++) { const d = Math.hypot(L.X[i] - it.x, L.Z[i] - it.z); if (d < 3.4 && Math.abs(L.Y[i] - (it.y || 0)) < 2.2 && L.dist[i] < 1e8) ok.push([d, i]); }
  for (const [d, i] of ok.sort((a, b) => a[0] - b[0])) { const fx = (it.x - L.X[i]) / (d || 1), fz = (it.z - L.Z[i]) / (d || 1); if (g.world.nearest(L.X[i], L.Z[i], fx, fz, L.Y[i]) === it) return [L.X[i], L.Y[i], L.Z[i]]; } return null;
}
/** everything on the map you can buy or press, and whether a hand can get to it. doors open, power on */
export function hands(T, id) {
  T.play(id); const g = T.game, L = g.level; g.points = 1e6; if (!g.power) g.turnOnPower(); for (const d of Object.values(L.doors)) L.openDoor(d.id); const s = L.spawnPoint(); L.computeFlow(s.x, s.y || 0, s.z);
  const out = { ok: 0, no: [] }; for (const it of g.world.items) { if (!it.prompt?.()) continue; standFor(T, it) ? out.ok++ : out.no.push([it.type, +it.x.toFixed(1), it.y || 0, +it.z.toFixed(1), it.prompt()]); } return out;
}
/** the whole job, step by step, by somebody who cannot die */
export async function job(T, id, onStep = null) {
  T.play(id); const g = T.game, L = g.level, J = g.quest, P = g.player, log = []; g.points = 1e6; g.godMode = true; const run = (s) => { for (let i = 0; i < s * 20; i++) { T.input.update(0.05); g.update(0.05); } };
  for (const d of Object.values(L.doors)) L.openDoor(d.id); let guard = 0;
  while (!g.over && guard++ < 60) {
    const at = J.cur.id; log.push(`${at}: ${J.objective()}`); await onStep?.(at, J); L.computeFlow(P.pos.x, P.pos.y, P.pos.z);
    const s = L.spawnPoint(); L.computeFlow(s.x, s.y || 0, s.z); const it = g.world.items.find((q) => (at === 'power' ? q.type === 'power' : q.type === 'pick') && q.prompt?.() && !/stay/i.test(q.prompt()));
    if (it) { const p = standFor(T, it); if (!p) { log.push(`CANNOT REACH ${it.prompt()} at ${[it.x, it.y, it.z]}`); break; } P.pos.set(...p); P.vel.set(0, 0, 0); log.push('  ' + it.prompt()); it.use(); run(0.5); } else run(5);
  }
  g.godMode = false; return { won: !!g.won, guard, log };
}
/** a line-up in front of a wall: kinds, poses held, from eye height. pose: a state to put them in */
export function lineup(T, kinds, { gap = 1.15, dist = 3.6, gait = 'walk', secs = 0.6 } = {}) {
  const g = T.game; g.zombies.clear(); g.round.betweenT = 1e9; g.round.active = false; g.player.hp = g.player.maxHp = 1e9; const S = g.level.spawnPoint(), P = g.player, y = S.y || 0, yaw = S.yaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw); P.pos.set(S.x, y, S.z); P.yaw = yaw; P.pitch = 0;
  return kinds.map((k, i) => { const o = (i - (kinds.length - 1) / 2) * gap, w = { x: S.x, z: S.z, y, dx: 0, dz: 0, type: 'ground', spawnX: 0, spawnZ: 0, zone: g.level.start }, keep = g.zombies.wear.outfit; if (g.zombies.wear.sets[k] && !['chemist', 'stoker', 'bruiser', 'soprano'].includes(k)) g.zombies.wear.outfit = () => k; const z = g.zombies.spawn(w, 1, ['chemist', 'stoker', 'bruiser', 'soprano'].includes(k) ? k : 'dead'); g.zombies.wear.outfit = keep; Object.assign(z, { x: P.pos.x + fx * dist - fz * o, z: P.pos.z + fz * dist + fx * o, y, gy: y, state: 'move', gait, yaw: Math.atan2(-fx, -fz) + (i % 3 - 1) * 0.25, special: 99, phase: i * 1.3 }); z.vx = 0.8; z.vz = 0; g.zombies.tick = true; g.zombies.animate(z, secs, 4); z.parts.eyes.forEach((e) => (e.scale.setScalar(1))); return z; });
}
/** every gun, plain and with every die: how many streaks are still hanging in the air 0, 50, 150 and 500 ms after a shot, and after a pause, a death and a replay */
export function streaks(T, id, WEAPONS, DIES) {
  T.play(id); T.step(50); const g = T.game, W = g.weapons, P = g.player, S = g.level.spawnPoint(), bad = [], seen = { 0: 0, 50: 0, 150: 0, 500: 0 }, live = () => (g.fx.streaks.visible ? g.fx.tracers.filter((t) => t.on).length : 0), inked = () => { const a = g.fx.streaks.geometry.attributes.position.array; let n = 0; for (let i = 0; i < a.length; i += 12) { let s = 0; for (let k = 3; k < 12; k++) s += Math.abs(a[i + k] - a[i + (k % 3)]); if (s > 1e-6) n++; } return g.fx.streaks.visible ? n : 0; };
  g.zombies.clear(); g.round.betweenT = 1e9; g.round.active = false; g.godMode = true; P.pos.set(S.x, S.y || 0, S.z); P.yaw = S.yaw || 0; P.pitch = 0; let shots = 0;
  const shoot = (gun, die) => { W.slots = []; W.give(gun, die); T.step(700); const w = W.w, def = W.def; if (!def || def.melee) return false; g.fx.hush(); W.fire(def, w, P); shots++; return true; };
  for (const gun of Object.keys(WEAPONS)) for (const die of [false, ...Object.keys(DIES)]) { if (!shoot(gun, die)) continue; let t = 0; for (const at of [0, 50, 150, 500]) { while (t < at) { g.update(0.01, 0); t += 10; } const n = Math.max(live(), inked()); seen[at] += n > 0; if (at >= 150 && n) bad.push([gun, die, at, n]); } }
  const gun = Object.keys(WEAPONS).find((k) => WEAPONS[k].auto), after = {}; // held down on automatic for a second, then let go
  shoot(gun, false); for (let i = 0; i < 60; i++) { W.w.mag = 9; W.fire(W.def, W.w, P); g.update(1 / 60); } after.auto = live(); for (let i = 0; i < 10; i++) g.update(1 / 60); after.autoLetGo = live();
  shoot(gun, false); g.hitStop = 0.4; for (let i = 0; i < 10; i++) g.update(1 / 60); after.slowMotion = live(); return { id, shots, seen, bad, after, live, shoot, gun };
}
/** each gun in the hand, side by side */
export async function guns(T, id, list, n, { cols = 4, w = 420, h = 280, ads = false, die = false, fire = 0 } = {}) {
  T.play(id); T.step(50); const g = T.game, S = g.level.spawnPoint(), c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(list.length / cols) * h; const x = c.getContext('2d'); g.zombies.clear(); g.round.betweenT = 1e9; g.round.active = false; g.player.pos.set(S.x, S.y || 0, S.z); g.player.yaw = S.yaw || 0; g.player.pitch = -0.02; const draws = {};
  for (let i = 0; i < list.length; i++) { g.weapons.slots = []; g.weapons.give(list[i], die); T.input.aim = false; T.step(900); if (ads) { T.input.aim = true; T.step(700); } if (fire) { T.input.mouse.b0 = true; T.step(fire); T.input.mouse.b0 = false; } const R = T.renderer.info; R.autoReset = false; R.reset(); T.draw(); const a = R.render.calls; R.reset(); const v = g.weapons.root.visible; g.weapons.root.visible = false; T.draw(); draws[list[i]] = a - R.render.calls; g.weapons.root.visible = v; R.autoReset = true; T.draw(); const G = T.renderer.domElement, sh = G.width * h / w; x.drawImage(G, 0, (G.height - sh), G.width, sh, (i % cols) * w, Math.floor(i / cols) * h, w, h); }
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86)); await fetch('/__intro_frame?i=' + n, { method: 'POST', body: b }); return draws;
}

// ------------------------------------------------------------------ what cuts into what
/** builds the map again and writes down every piece that goes into it: its box in the world, its stuff, and the line of the map file that put it there */
export async function pieces(T, id) {
  const { Batch } = await import('./decor.js'), { Kit } = await import('./kit.js'), THREE = await import('three'), rec = [], homes = new Map(), add = Batch.prototype.add, build = Batch.prototype.build, wall = Kit.prototype.wall, floor = Kit.prototype.floor; let deep = 0;
  Batch.prototype.add = function (key, geo, o = {}) {
    const type = geo.type, n0 = (this.g[key] || []).length; geo.computeBoundingBox(); const b = geo.boundingBox.clone(), long = type === 'BufferGeometry' ? spine(geo) : null, r = add.call(this, key, geo, o); if ((this.g[key] || []).length === n0) return r;
    const S = o.s || [1, 1, 1], q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), h = long ? long.h : [(b.max.x - b.min.x) / 2 * Math.abs(S[0]), (b.max.y - b.min.y) / 2 * Math.abs(S[1]), (b.max.z - b.min.z) / 2 * Math.abs(S[2])], c = new THREE.Vector3((b.max.x + b.min.x) / 2 * S[0], (b.max.y + b.min.y) / 2 * S[1], (b.max.z + b.min.z) / 2 * S[2]).applyQuaternion(q).add(new THREE.Vector3(...(o.p || [0, 0, 0])));
    if (long) { q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...long.d)); }
    for (let i = (this.xs || []).length - 1; i >= 0; i--) { const t = new THREE.Vector3(), Q = new THREE.Quaternion(), s = new THREE.Vector3(); this.xs[i].m.decompose(t, Q, s); c.applyMatrix4(this.xs[i].m); q.premultiply(Q); for (let k = 0; k < 3; k++) h[k] *= s.x; } // a thing put somewhere: from its own corner to the place it stands
    const L = Error().stack.split('\n').map((l) => /(maps\/\w+|\/(?:decor|map|world|kit|miko|quest|job|shift))\.js[^:]*:(\d+):(\d+)/.exec(l)).filter(Boolean).filter((m) => !(m[1] === '/decor' && +m[2] < 50) && m[1] !== '/kit'), maps = L.filter((m) => /^maps/.test(m[1]) && !/frame|common/.test(m[1])), out = maps.filter((m) => m[1] !== 'maps/lower').pop() || maps[maps.length - 1] || L[L.length - 1] || L[0], inn = L[0];
    rec.push({ batch: this, key, type, c, q, h, col: o.c, plate: deep > 0, line: out ? `${out[1].replace(/.*\//, '')}:${out[2]}:${out[3]}` : '?', by: inn ? `${inn[1].replace(/.*\//, '')}:${inn[2]}` : '?' }); return r; };
  Batch.prototype.build = function (g, ...a) { homes.set(this, g); return build.call(this, g, ...a); }; Kit.prototype.wall = function (...a) { deep++; try { return wall.apply(this, a); } finally { deep--; } }; Kit.prototype.floor = function (...a) { deep++; try { return floor.apply(this, a); } finally { deep--; } };
  if (T.game.def.id === id) T.loadMap(id === 'flat' ? 'lower' : 'flat'); rec.length = 0; try { T.loadMap(id); T.play(id); } finally { Batch.prototype.add = add; Batch.prototype.build = build; Kit.prototype.wall = wall; Kit.prototype.floor = floor; }
  T.game.scene.updateMatrixWorld(true); const inScene = (g) => { let o = g; while (o.parent) o = o.parent; return o === T.game.scene; };
  const [MW, MD] = T.game.def.size || [84, 90]; return rec.filter((p) => { if (p.c.x < -4 || p.c.z < -4 || p.c.x > MW + 6 || p.c.z > MD + 6) return false; /* the painted backdrop */ const g = homes.get(p.batch); if (g) { if (!inScene(g)) return false; const s = new THREE.Vector3(), q = new THREE.Quaternion(), t = new THREE.Vector3(); g.matrixWorld.decompose(t, q, s); p.c.applyMatrix4(g.matrixWorld); p.q.premultiply(q); p.h = p.h.map((v) => v * s.x); p.moving = g.parent !== T.game.scene || g.position.lengthSq() > 0; } p.batch = undefined; const x = new THREE.Vector3(1, 0, 0).applyQuaternion(p.q), y = new THREE.Vector3(0, 1, 0).applyQuaternion(p.q), z = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q); p.ax = [x, y, z].map((v) => v.toArray()); p.round = /Cyl|Sphere|Cone|Lathe|Torus|^Buffer|Icosa/.test(p.type); p.R = Math.hypot(...p.h); p.lo = [0, 1, 2].map((k) => p.c.getComponent(k) - Math.abs(x.getComponent(k)) * p.h[0] - Math.abs(y.getComponent(k)) * p.h[1] - Math.abs(z.getComponent(k)) * p.h[2]); p.hi = [0, 1, 2].map((k) => 2 * p.c.getComponent(k) - p.lo[k]); p.C = p.c.toArray(); if (p.h[1] > 0.15 && ((p.h[0] > 3 && p.h[2] > 3) || (p.h[1] > 1.5 && Math.max(p.h[0], p.h[2]) > 3 && Math.min(p.h[0], p.h[2]) < 0.8))) p.plate = true; return true; });
}
/** which way a pipe runs, how long and how thick it is */
function spine(g) { const P = g.attributes.position, n = P.count; let far = 0, a = [0, 0, 0]; for (let i = 0; i < n; i++) { const l = Math.hypot(P.getX(i), P.getY(i), P.getZ(i)); if (l > far) { far = l; a = [P.getX(i), P.getY(i), P.getZ(i)]; } } let d = a.map((v) => v / far); for (let k = 0; k < 8; k++) { const s = [0, 0, 0]; for (let i = 0; i < n; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; for (let c = 0; c < 3; c++) s[c] += v[c] * t; } const l = Math.hypot(...s); d = s.map((v) => v / l); } let L = 0, r = 0; for (let i = 0; i < n; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; L = Math.max(L, Math.abs(t)); r = Math.max(r, Math.hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t)); } return { d, h: [r, L, r] }; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** how deep two boxes sit in each other. negative: the gap between them */
function sink(a, b, full = false) {
  const d = [b.C[0] - a.C[0], b.C[1] - a.C[1], b.C[2] - a.C[2]]; let best = 1e9; const ha = a.round && !full ? [a.h[0] * 0.86, a.h[1], a.h[2] * 0.86] : a.h, hb = b.round && !full ? [b.h[0] * 0.86, b.h[1], b.h[2] * 0.86] : b.h;
  const on = (n) => { const l = Math.hypot(...n); if (l < 1e-4) return true; const m = n.map((v) => v / l); let r = 0; for (let k = 0; k < 3; k++) r += ha[k] * Math.abs(dot(a.ax[k], m)) + hb[k] * Math.abs(dot(b.ax[k], m)); best = Math.min(best, r - Math.abs(dot(d, m))); return best > -0.2; };
  for (let k = 0; k < 3; k++) if (!on(a.ax[k]) || !on(b.ax[k])) return best; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const p = a.ax[i], q = b.ax[j]; if (Math.abs(dot(p, q)) > 0.999) continue; if (!on([p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]])) return best; } return best;
}
const SEE_THROUGH = new Set(['add', 'pool', 'glass', 'air', 'g']);
/** overlaps: pieces of two different things sunk into each other. flicker: two faces on one plane, looking the same way, in different paint. sunk: standing part of the way inside a wall. float: touches nothing. through: comes out of the other side of a wall, a floor or a ceiling */
export function overlaps(P, { deep = 0.1 } = {}) {
  const straight = (p) => p.ax.every((a) => Math.max(...a.map(Math.abs)) > 0.9999), lies = (f, o) => f.hi[1] - f.lo[1] < 0.3 && (o.lo[1] >= f.lo[1] - 0.03 || !straight(o)) && o.hi[1] > f.hi[1]; // a rug, a mat: things may stand in it

  const S = P.filter((p) => !SEE_THROUGH.has(p.key)), cell = 4, H = new Map(), r1 = (v) => +v.toFixed(1), where = (p) => p.C.map(r1), pairs = new Set(), out = { pieces: S.length, cut: [], flicker: [], through: [], float: [], twice: [], sunk: [] };
  S.forEach((p, i) => { p.i = i; p.up = i; for (let x = Math.floor((p.lo[0] - 0.06) / cell); x <= Math.floor((p.hi[0] + 0.06) / cell); x++) for (let z = Math.floor((p.lo[2] - 0.06) / cell); z <= Math.floor((p.hi[2] + 0.06) / cell); z++) { const k = x * 1000 + z; (H.get(k) || H.set(k, []).get(k)).push(p); } });
  const root = (p) => { while (S[p.up] !== p) p = S[p.up]; return p; };
  for (const L of H.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a.lo[0] > b.hi[0] + 0.06 || b.lo[0] > a.hi[0] + 0.06 || a.lo[1] > b.hi[1] + 0.06 || b.lo[1] > a.hi[1] + 0.06 || a.lo[2] > b.hi[2] + 0.06 || b.lo[2] > a.hi[2] + 0.06) continue;
    const id = a.i < b.i ? a.i * 1e5 + b.i : b.i * 1e5 + a.i; if (pairs.has(id)) continue; pairs.add(id); const s = sink(a, b); if (s > -0.06 || ((a.round || b.round) && sink(a, b, true) > -0.06)) S[root(a).i].up = root(b).i; if (a.moving && b.moving && a.line === b.line) continue;
    // faces on one plane
    if (straight(a) && straight(b) && !a.round && !b.round && (a.key !== b.key || a.col !== b.col)) for (let k = 0; k < 3; k++) for (const e of ['lo', 'hi']) if (Math.abs(a[e][k] - b[e][k]) < 0.004) { const u = (k + 1) % 3, v = (k + 2) % 3, w = Math.min(a.hi[u], b.hi[u]) - Math.max(a.lo[u], b.lo[u]), h = Math.min(a.hi[v], b.hi[v]) - Math.max(a.lo[v], b.lo[v]); if (w > 0.05 && h > 0.05 && w * h > 0.02 && !(k === 1 && e === 'lo' && a.lo[1] < 0.02)) { const at = [0, 0, 0]; at[k] = a[e][k] + (e === 'hi' ? 0.01 : -0.01); at[u] = (Math.min(a.hi[u], b.hi[u]) + Math.max(a.lo[u], b.lo[u])) / 2; at[v] = (Math.min(a.hi[v], b.hi[v]) + Math.max(a.lo[v], b.lo[v])) / 2; let hid = false; for (const c of L) if (c !== a && c !== b && at[0] > c.lo[0] && at[0] < c.hi[0] && at[1] > c.lo[1] && at[1] < c.hi[1] && at[2] > c.lo[2] && at[2] < c.hi[2]) hid = true; if (!hid) out.flicker.push({ at: at.map(r1), axis: 'xyz'[k] + (e === 'hi' ? '+' : '-'), area: r1(w * h), a: a.line, b: b.line, keys: a.key + '/' + b.key }); } }
    if (a.plate && b.plate) continue;
    if (s > deep) { const small = Math.min(...a.h, ...b.h) < 0.004; if (small || a.key === 'leaf' || b.key === 'leaf' || lies(a, b) || lies(b, a) || (a.round && b.round && a.line === b.line) || /Torus/.test(a.type + b.type)) continue; const same = a.line === b.line;
      if (a.plate || b.plate) { const w = a.plate ? a : b, p = a.plate ? b : a, k = w.h.indexOf(Math.min(...w.h)), axis = w.ax[k], d = dot([p.C[0] - w.C[0], p.C[1] - w.C[1], p.C[2] - w.C[2]], axis), e = p.h[0] * Math.abs(dot(p.ax[0], axis)) + p.h[1] * Math.abs(dot(p.ax[1], axis)) + p.h[2] * Math.abs(dot(p.ax[2], axis)); if (d + e > w.h[k] + 0.05 && d - e < -w.h[k] - 0.05 && !same) out.through.push({ at: where(p), what: p.line, wall: w.line, key: p.key, deep: r1(Math.min(d + e - w.h[k], -(d - e) - w.h[k])) }); else if (!same && s > 0.15 && !(k === 1 && !straight(p)) && Math.max(...p.h) > 0.2) out.sunk.push({ at: where(p), what: p.line, wall: w.line, key: p.key, deep: +s.toFixed(2) }); continue; }
      const va = a.h[0] * a.h[1] * a.h[2], vb = b.h[0] * b.h[1] * b.h[2]; if (!same) out.cut.push({ at: where(va < vb ? a : b), deep: +s.toFixed(2), a: a.line, b: b.line, keys: a.key + '/' + b.key }); else if (s > 0.12 && a.by === b.by && Math.min(va, vb) > 0.004) { const I = [0, 1, 2].reduce((v, k) => v * Math.max(0, Math.min(a.hi[k], b.hi[k]) - Math.max(a.lo[k], b.lo[k])), 1); if (I > 0.3 * 8 * Math.min(va, vb)) out.twice.push({ at: where(a), deep: +s.toFixed(2), a: a.line, by: a.by }); } }
  }
  const G = new Map(); for (const p of S) { const r = root(p); (G.get(r) || G.set(r, []).get(r)).push(p); } for (const g of G.values()) if (g[0].key !== 'leaf' && !g.some((p) => p.plate) && !g.every((p) => p.moving) && g.length < 60) { const y = Math.min(...g.map((p) => p.lo[1])); out.float.push({ at: where(g[0]), low: +y.toFixed(2), n: g.length, line: g[0].line, key: g[0].key }); }
  out.counts = { sunk: out.sunk.length, cut: out.cut.length, twice: out.twice.length, flicker: out.flicker.length, through: out.through.length, float: out.float.length }; return out;
}
/** the same finds, gathered by the lines of the map that make them */
export const byLine = (list, n = 40) => { const m = {}; for (const o of list) { const k = [o.a || o.what || o.line, o.b || o.wall || ''].sort().join(' x '), e = m[k] ||= { n: 0, deep: 0, at: o.at, k: o.keys || o.key }; e.n++; if ((o.deep || o.area || 0) > e.deep) { e.deep = o.deep || o.area; e.at = o.at; } } return Object.entries(m).sort((a, b) => b[1].deep - a[1].deep).slice(0, n).map(([k, e]) => `${k.replace(/^ x /, '')} n${e.n} d${e.deep} @${e.at} ${e.k || ''}`); };

// ------------------------------------------------------------------ cracks
/** fill the floor with your body, then with one 1.7 times as wide. What only the thin one gets into is a crack. Steps, jumps (1.05 m) and drops included */
export function cracks(T, { r = 0.36, wide = 0.61, g = 0.25, jump = 1.05, who = 'player' } = {}) {
  const L = T.game.level; if (!L._near) { return { id: L.id, cracks: 0, note: 'laid out in blocks of 2 m, no gap can be narrower' }; }
  const W = Math.ceil(L.W / g), D = Math.ceil(L.D / g), was = Object.values(L.doors).map((d) => d.solids.map((s) => s.off)); for (const d of Object.values(L.doors)) for (const s of d.solids) s.off = true; const S = L.spawnPoint(), p = { x: 0, z: 0 };
  const free = (x, z, y, R) => { p.x = x; p.z = z; L.push(p, R, y + 0.01, who); return Math.hypot(p.x - x, p.z - z) < 0.012 && L.headAt(x, z, y) - y >= 1.5; };
  const fill = (R) => { const seen = new Map(), key = (cx, cz, y) => (cz * W + cx) * 512 + Math.round((y + 8) * 8), q = [], put = (cx, cz, y) => { const k = key(cx, cz, y); if (seen.has(k)) return; seen.set(k, [cx, cz, y]); q.push([cx, cz, y]); }; let sx = Math.floor(S.x / g), sz = Math.floor(S.z / g); put(sx, sz, L.groundAt(S.x, S.z, (S.y || 0) + 0.3));
    while (q.length) { const [cx, cz, y] = q.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, nz = cz + dz, x = (nx + 0.5) * g, z = (nz + 0.5) * g; if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue; const lv = new Set([L.groundAt(x, z, y), L.groundAt(x, z, y, jump)]); for (const t of lv) { if (t < -30 || !free(x, z, t, R)) continue; if (t < y - 0.6 && !free(x, z, y, R)) continue; put(nx, nz, t); }
      for (let k = 2; k <= 4; k++) { const X = (cx + dx * k + 0.5) * g, Z = (cz + dz * k + 0.5) * g, t = L.groundAt(X, Z, y, jump); if (t > y + 0.55 && free(X, Z, t, R) && free((cx + dx * (k - 1) + 0.5) * g, (cz + dz * (k - 1) + 0.5) * g, t, R)) { put(cx + dx * k, cz + dz * k, t); break; } } } } return seen; };
  const thin = fill(r), fat = fill(wide), near = new Map(); for (const [cx, cz, y] of fat.values()) { const k = cz * W + cx; (near.get(k) || near.set(k, []).get(k)).push(y); } const rad = (wide - r) * 1.415 + g, n = Math.ceil(rad / g), left = [];
  for (const [cx, cz, y] of thin.values()) { let ok = false; for (let dz = -n; dz <= n && !ok; dz++) for (let dx = -n; dx <= n && !ok; dx++) { if (Math.hypot(dx, dz) * g > rad) continue; const Y = near.get((cz + dz) * W + cx + dx); if (Y && Y.some((v) => Math.abs(v - y) < 0.9)) ok = true; } if (!ok) left.push([cx, cz, y]); }
  const at = new Map(left.map((c, i) => [c[1] * W + c[0] + ':' + Math.round(c[2] * 2), i])), done = new Set(), spots = []; left.forEach((c, i) => { if (done.has(i)) return; const q = [i], G = []; done.add(i); while (q.length) { const k = q.pop(), [x, z, y] = left[k]; G.push(left[k]); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const e of [-1, 0, 1]) { const o = at.get((z + dz) * W + x + dx + ':' + (Math.round(y * 2) + e)); if (o !== undefined && !done.has(o)) { done.add(o); q.push(o); } } } spots.push(G); });
  Object.values(L.doors).forEach((d, i) => d.solids.forEach((s, j) => (s.off = was[i][j]))); const list = spots.filter((G) => G.length >= 2).map((G) => { const m = [0, 1, 2].map((k) => G.reduce((a, c) => a + c[k], 0) / G.length), X = G.map((c) => c[0] * g), Z = G.map((c) => c[1] * g); return { at: [+((m[0] + 0.5) * g).toFixed(1), +m[2].toFixed(1), +((m[1] + 0.5) * g).toFixed(1)], cells: G.length, box: [Math.min(...X), Math.min(...Z), Math.max(...X) + g, Math.max(...Z) + g].map((v) => +v.toFixed(1)) }; }).sort((a, b) => b.cells - a.cells);
  return { thin: thin.size, fat: fat.size, cracks: list.length, cells: left.length, list };
}
/** both tests on a list of maps. returns { id: { counts, cracks, ...lines } } */
export async function audit(T, ids = ['flat', 'lower'], n = 30) {
  const out = {}; for (const id of ids) { const o = overlaps(await pieces(T, id)), c = cracks(T), B = (l) => byLine(l, n).map((s) => s.replaceAll(id + ':', '')); if (id === 'orpheum') { o.float = []; o.counts.float = 'not measured'; } out[id] = { counts: o.counts, sunk: B(o.sunk), cut: B(o.cut), through: B(o.through), twice: B(o.twice), flicker: B(o.flicker), float: B(o.float), cracks: c.cracks, where: (c.list || []).map((q) => [q.at.join(), q.cells, q.box.join()].join(' ')) }; } return out;
}
/** a floor plan as a picture: solids (darker is taller), where you can stand, ways in, things to use. y: which floor */
export async function plan(T, id, n, { y = 0, s = 13 } = {}) {
  T.play(id); const L = T.game.level; for (const d of Object.values(L.doors)) L.openDoor(d.id); const [W, D] = L.def.size, cv = document.createElement('canvas'); cv.width = W * s; cv.height = D * s; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height);
  x.fillStyle = '#bfe8c8'; for (let i = 0; i < L.N; i++) if (Math.abs(L.Y[i] - y) < 1.4) x.fillRect((L.X[i] - 0.5) * s, (L.Z[i] - 0.5) * s, s, s);
  for (const o of L.solids) { if (o.y1 < y + 0.1 || o.y0 > y + 1.7 || (o.x1 - o.x0) * (o.z1 - o.z0) > 2500) continue; const h = Math.min(1, (o.y1 - y) / 3); x.fillStyle = `rgba(${o.k === 2 ? '200,120,0' : '30,40,70'},${0.2 + h * 0.55})`; if (o.k === 1) { x.beginPath(); x.arc((o.x0 + o.x1) / 2 * s, (o.z0 + o.z1) / 2 * s, (o.x1 - o.x0) / 2 * s, 0, 7); x.fill(); } else x.fillRect(o.x0 * s, o.z0 * s, Math.max(1, (o.x1 - o.x0) * s), Math.max(1, (o.z1 - o.z0) * s)); }
  x.fillStyle = '#d02020'; for (const q of L.spawns || L.ways || []) x.fillRect((q.x - 0.3) * s, (q.z - 0.3) * s, 0.6 * s, 0.6 * s); x.fillStyle = '#0050ff'; x.font = '10px sans-serif'; for (const it of T.game.world.items) if (Math.abs((it.y || 0) - y) < 2.5) x.fillText(it.type, it.x * s, it.z * s);
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.fillStyle = '#000'; for (let i = 0; i < W; i += 10) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, D * s); x.stroke(); x.fillText(i, i * s + 2, 10); } for (let i = 0; i < D; i += 10) { x.beginPath(); x.moveTo(0, i * s); x.lineTo(W * s, i * s); x.stroke(); x.fillText(i, 2, i * s + 10); }
  const b = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.85)); await fetch(`/__intro_frame?i=${n}`, { method: 'POST', body: b });
}

// ------------------------------------------------------------------ is everything you use easy to see and easy to reach?
/** one line per thing you can buy, press or open. It must have clear floor in front, stand in nothing, cover nothing, hang on something. what: what is wrong, empty is good */
const SIZE = { wallbuy: [1.3, 0.3, 1.0], power: [1.5, 0.6, 1.5], perk: [1.5, 1.0, 1.7], crate: [2.0, 1.0, 1.6], upgrade: [2.7, 1.2, 2.4] };
export function place(T, id = null) {
  if (id) T.play(id); const L = T.game.level, bad = [], O = L.objects, box = (o) => { const [w, d, f] = SIZE[o.type] || [1, 0.6, 1.2], X = Math.abs(o.face.x) > 0.5; return { w, d, f, X, foot: X ? [Math.min(o.x, o.x + o.face.x * d), o.z - w / 2, Math.max(o.x, o.x + o.face.x * d), o.z + w / 2] : [o.x - w / 2, Math.min(o.z, o.z + o.face.z * d), o.x + w / 2, Math.max(o.z, o.z + o.face.z * d)] }; };
  const seen = new Set(), wall = (x, y, z) => L.solids.some((s) => !s.off && !s.item && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && y > s.y0 && y < s.y1);
  const hits = (x, z, y, R) => { const p = { x, z }; L.push(p, R, y + 0.02, 'player'); return Math.hypot(p.x - x, p.z - z) > 0.02; };
  const own = O.filter((o) => SIZE[o.type]); for (const o of own) {
    const B = box(o), say = (m) => bad.push(`${o.type}${o.perk || o.weapon ? ' ' + (o.perk || o.weapon) : ''} ${o.x},${o.z}: ${m}`), y = o.y || 0;
    // a body can stand all along the front, and walk away from it
    const sx = -o.face.z, sz = o.face.x; for (const s of [-0.35, 0, 0.35]) for (const q of [0.45, 1.0, B.f]) { const x = o.x + o.face.x * (B.d + q) + sx * s * B.w, z = o.z + o.face.z * (B.d + q) + sz * s * B.w; if (Math.abs(L.groundAt(x, z, y + 0.3, 0.4) - y) > 0.65) say(`no floor in front at ${x.toFixed(1)},${z.toFixed(1)}`); else if (hits(x, z, y, 0.3)) say(`something in front at ${x.toFixed(1)},${z.toFixed(1)}`); }
    // there is a wall behind it, all the way across
    for (const s of [-0.4, 0.4]) for (const h of o.type === 'wallbuy' ? [1.23, 1.93] : [0.63, 1.67]) if (!wall(o.x - o.face.x * 0.18 + sx * s * B.w, y + h, o.z - o.face.z * 0.18 + sz * s * B.w)) say(`no wall behind at height ${h}`);
    // furniture of the map in its place
    for (const s of L.solids) { if (s.off || s.item || s.y1 < y + 0.12 || s.y0 > y + 2) continue; const [a, b, c, d] = B.foot; const u = Math.min(c - 0.06, s.x1) - Math.max(a + 0.06, s.x0), v = Math.min(d - 0.06, s.z1) - Math.max(b + 0.06, s.z0); if (u > 0.05 && v > 0.05) say(`stands in a piece at ${((s.x0 + s.x1) / 2).toFixed(1)},${((s.z0 + s.z1) / 2).toFixed(1)}`); }
    // not on top of a neighbour, a way in or a door
    for (const k of own) { if (k === o || Math.abs((k.y || 0) - y) > 2.5) continue; const q = [k, o].sort((a, b) => a.x - b.x || a.z - b.z).map((e) => `${e.x},${e.z}`).join(); if (seen.has(q)) continue; const C = box(k), u = Math.min(B.foot[2], C.foot[2]) - Math.max(B.foot[0], C.foot[0]), v = Math.min(B.foot[3], C.foot[3]) - Math.max(B.foot[1], C.foot[1]); if (u > -0.3 && v > -0.3) { seen.add(q); say(`too near ${k.type} ${k.x},${k.z}`); } }
    for (const w of L.windows || []) if (Math.abs((w.y || 0) - y) < 2 && Math.hypot(w.x - o.x, w.z - o.z) < 1.1 + B.w / 2) say(`covers the window at ${w.x},${w.z}`);
    for (const d of Object.values(L.doors)) if (Math.hypot(d.x - o.x, d.z - o.z) < 2 + B.w / 2 && Math.abs((d.y || 0) - y) < 2) say(`covers door ${d.id}`);
    for (const w of L.spawns) if (w.type !== 'window' && Math.abs(w.y - y) < 2 && Math.hypot(w.standX - o.x, w.standZ - o.z) < 1.2 + B.w / 2 && Math.hypot(w.x - o.x, w.z - o.z) < 1.4 + B.w / 2) say(`on top of the ${w.type} at ${w.x},${w.z}`);
  }
  const reach = hands(T, L.id); for (const n of reach.no) bad.push('cannot be reached: ' + n.join(' ')); return { things: own.length, reached: reach.ok, bad };
}
/** everything a map needs, in one go */
export async function all(T, id, { full = false } = {}) { const t = performance.now(); T.play(id); const L = T.game.level, o = { load: Math.round(performance.now() - t), nodes: L.N, solids: L.solids.length, sheet: L.kit?.sheet?.full, spawns: L.spawns.length }; const d = doors(T); o.doors = { states: d.states, bad: Object.keys(d.bad), noZone: d.noZone }; const s = stuck(T); o.stuck = { reach: s.reach, lost: s.lostCount, lostAt: s.lost.slice(0, 12), safe: s.safeCount, safeAt: s.safe.slice(0, 12), deadLost: s.deadLost }; o.place = place(T, id); if (full) { const c = cracks(T); o.cracks = c.list?.slice(0, 14); o.job = await job(T, id); } return o; }

// ------------------------------------------------------------------ speed
/** what a frame costs, all over the map: n places spread over the floor, the longest view of eight from each, power on, every door open, 24 of the dead round you. calls: draw calls of one frame. ms: one step and one draw, with the picture really finished */
export function speed(T, id, n = 24, { dead = 24, from = 0 } = {}) {
  T.play(id); const g = T.game, L = g.level, P = g.player, R = T.renderer, gl = R.getContext(), px = new Uint8Array(4), out = []; for (const d of Object.values(L.doors)) L.openDoor(d.id); if (!g.power) g.turnOnPower(); g.godMode = true; g.round.betweenT = 1e9; g.round.active = false; const S = L.spawnPoint(); L.computeFlow(S.x, S.y || 0, S.z); const ok = []; for (let i = 0; i < L.N; i++) if (L.dist[i] < 1e8) ok.push(i);
  for (let k = from; k < from + n; k++) {
    const i = ok[Math.floor((k * 0.61803 % 1) * ok.length)], at = [L.X[i], L.Y[i], L.Z[i]]; g.zombies.clear(); P.pos.set(...at); P.vel.set(0, 0, 0); let far = -1, yaw = 0; for (let q = 0; q < 8; q++) { const a = q * 0.785, h = L.raycast({ x: at[0], y: at[1] + 1.6, z: at[2] }, { x: -Math.sin(a), y: 0, z: -Math.cos(a) }, 80), t = h ? h.t : 80; if (t > far) { far = t; yaw = a; } } P.yaw = yaw; P.pitch = 0;
    const near = ok.filter((j) => { const d = Math.hypot(L.X[j] - at[0], L.Z[j] - at[2]); return d > 3 && d < 14 && Math.abs(L.Y[j] - at[1]) < 2 && ((L.X[j] - at[0]) * -Math.sin(yaw) + (L.Z[j] - at[2]) * -Math.cos(yaw)) / d > 0.5; }); for (let q = 0; q < dead && near.length; q++) { const j = near[Math.floor((q * 0.618 % 1) * near.length)], z = g.zombies.spawn({ type: 'ground', x: L.X[j], z: L.Z[j], y: L.Y[j], dx: 0, dz: 0, spawnX: L.X[j], spawnZ: L.Z[j], zone: L.zoneN[j] }, 4, 'dead'); Object.assign(z, { x: L.X[j], z: L.Z[j], y: L.Y[j], gy: L.Y[j], state: 'move' }); }
    for (let q = 0; q < 14; q++) { P.pos.set(...at); P.yaw = yaw; g.update(1 / 30); } T.draw(); R.info.autoReset = false; R.info.reset(); T.draw(); const calls = R.info.render.calls, tris = R.info.render.triangles; R.info.autoReset = true; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ts = []; let cpu = 0; for (let q = 0; q < 12; q++) { const t0 = performance.now(); P.pos.set(...at); P.yaw = yaw; g.update(1 / 60); T.draw(); cpu += performance.now() - t0; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); out.push({ at: at.map((v) => +v.toFixed(0)), zone: L.zoneN[i], calls, ktri: Math.round(tris / 1000), ms: +ts[6].toFixed(1), cpu: +(cpu / 12).toFixed(1) });
  } g.zombies.clear(); g.godMode = false; const s = (f) => { const v = out.map((o) => o[f]).sort((a, b) => a - b); return { mid: v[v.length >> 1], p90: v[Math.floor(v.length * 0.9)], max: v[v.length - 1] }; }; return { id, size: [innerWidth, innerHeight], calls: s('calls'), ms: s('ms'), cpu: s('cpu'), ktri: s('ktri'), out };
}
