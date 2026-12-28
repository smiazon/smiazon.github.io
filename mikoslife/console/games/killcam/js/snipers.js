// Snipers: you against seven, or six against six. They run, peek, strafe, miss, learn and shoot back. Score limit, clock, feed, board, respawns, and the last bullet twice.
import { DEV } from './devsave.js';
import { gunMark } from './hud.js';
import { toySoldier, PLASTIC } from './flat650.js';
import * as THREE from 'three';
import { BOTS, WEAPONS } from './data.js';
import { buildAvatar, thinly } from './models.js';
import { LOOKBOOK } from './people.js';
import { buildNav } from './nav.js';
import { ARENA } from './layouts.js';
import { spinName } from './contracts.js';
import { flipName, flipPoints } from './airwork.js';
import { board } from './callsign.js';
import { createTags } from './tag.js';

const V3 = THREE.Vector3, D2R = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const LEVELS = [
  { name: 'Easy', react: 0.8, settle: 0.75, err: 3.4, floor: 1.35, turn: 3.4, body: 45, cd: 1.7, head: 0.04, speed: 5, fov: 55 },
  { name: 'Normal', react: 0.48, settle: 0.45, err: 2.3, floor: 0.72, turn: 5.2, body: 70, cd: 1.35, head: 0.12, speed: 5.8, fov: 62 },
  { name: 'Hard', react: 0.27, settle: 0.28, err: 1.5, floor: 0.36, turn: 8, body: 100, cd: 1.1, head: 0.28, speed: 6.5, fov: 72 },
];
export const KINDS = { ffa: { name: 'Free for all', limit: 15, time: 300 }, team: { name: 'Teams, 6v6', limit: 75, time: 600 } };
const COLS = ['#ff7a45', '#58c7d8', '#f3c13c', '#d9548e', '#8fcf5b', '#9d7bf0', '#f2efe6'], SIDES = ['#4fc3e8', '#ff6b4a'], TOY = { TEAM: ['#6fbf5c', '#e2b56c'], ffa: PLASTIC.mixed }; let TEAM = SIDES; // in the flat everyone is a moulded toy: green against tan, or a colour each

let glintT = null; // the light off a scope: one picture for everybody
export function buildBot(col, toy = false) {
  const a = thinly(() => buildAvatar(col, { gun: 'mural', look: LOOKBOOK[(buildBot.n = ((buildBot.n ?? -1) + 1) % LOOKBOOK.length)], bake: true, toy })); a.userData.board.removeFromParent();
  if (!glintT) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.18, 'rgba(255,255,255,.9)'); g.addColorStop(0.4, 'rgba(255,240,210,.25)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(0, 31, 64, 2); x.fillRect(31, 0, 2, 64); glintT = new THREE.CanvasTexture(c); }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.position.set(0.1, 1.55, -0.45); gl.visible = false; a.add(gl); a.userData.glint = gl;
  return a;
}
/** stand a bot up at pos. w.open carries pitch and what its legs are doing */
export function poseBot(w, pos, yaw, visible, dt) {
  const m = w.mesh, u = m.userData;
  if (!visible) { // shot: the body goes down where it stood, lies there, then turns to ink
    const f = w.down; if (!f || f.t > 2.7) { m.visible = false; return; }
    f.t += dt; m.visible = true; m.position.set(f.x, f.y + (f.drop ? Math.max(-f.drop, -4.9 * f.t * f.t) : 0) - Math.max(0, f.t - 2.3) * 0.5, f.z); m.rotation.y = f.yaw; u.glint.visible = false; u.fall(f.t, f.dx, f.dz, f.head, f.seed); return;
  }
  if (w.down) { w.down = null; u.rise(); m.position.copy(pos); }
  m.visible = true;
  const mx = pos.x - m.position.x, mz = pos.z - m.position.z, d = Math.min(0.6, Math.hypot(mx, mz)), sp = dt > 0 ? Math.min(9, d / dt) : 0; w.spv = damp(w.spv || 0, sp, 12, dt); const vy = dt > 0 ? (pos.y - m.position.y) / dt : 0;
  const fl = Math.round((w.open || 0) / 10), pitch = (w.open || 0) - fl * 10, c = Math.cos(yaw), s = Math.sin(yaw); if (d > 0.004) { w.dx = (mx * c - mz * s) / d; w.dz = (mx * s + mz * c) / d; }
  m.position.copy(pos); m.rotation.y = yaw; m.scale.setScalar(1); w.ph = (w.ph || 0) + w.spv * dt * 1.55;
  u.pose({ speed: w.spv, phase: w.ph, dx: w.dx ?? 0, dz: w.dz ?? -1, air: !!(fl & 2), vy, slide: false, crouch: fl & 1, board: false, hang: false, pitch, wall: 0, flip: 0, aim: w.spv > 4.6 && !w.foe && Math.abs(pitch) < 0.05 ? 0 : 1 }, Math.max(0.004, dt));
}
/** someone was hit: which way they go down. dir is the way the bullet flew */
export function dropBot(w, dir, head, drop = 0) {
  const yaw = w.yaw ?? w.mesh.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), l = Math.hypot(dir.x, dir.z) || 1; w.mesh.userData.rise(); w.down = { t: 0, x: w.pos.x, y: w.pos.y, z: w.pos.z, yaw, dx: (dir.x * c - dir.z * s) / l, dz: (dir.x * s + dir.z * c) / l, head, drop, seed: (w.i || 0) * 3.1 + (w.d || 0) };
}

/** in the flat, a body is a moulded toy */
export const toyed = (body, col) => { const t = TOY.TEAM.indexOf(col); return toySoldier(body, col, t < 0 ? null : t); };
export function createSnipers(g) {
  const { opts, fx, audio, player, targets, boxes, ramps, world, profile } = g, L = LEVELS[opts.level ?? 1], K = KINDS[opts.kind] || KINDS.ffa, limit = opts.limit || K.limit, team = opts.kind === 'team';
  const nav = buildNav({ boxes, ramps }), roster = createSnipers.roster(opts), posts = (world.layout.posts || []).map((p) => nav.near(p[0], p[1], p[2])).filter((a) => a >= 0);
  const you = { me: true, i: -1, name: profile.name, team: 0, col: '#ffffff', k: 0, d: 0, hp: 100, hitT: -9, alive: true, safe: 0, streak: 0 };
  const bots = targets.map((w, i) => Object.assign(w, { bot: i, me: false, ...roster[i], k: 0, d: 0, hp: 100, alive: false, respawn: 0.1 + i * 0.12, vel: new V3(), pitch: 0, path: null, pi: 0, act: 'roam', foe: null, seeT: 0, lastSeen: new V3(), lostT: 9, cd: rnd(0.5, 1.5), mag: 5, scanT: i * 0.02, dodge: 1, dodgeT: 0, errY: 0, errP: 0, vy: 0, air: false, wait: 0, glare: 0, open: 0, streak: 0 }));
  const all = [you, ...bots], PW = () => g.powers(), SK = () => g.streaks(), foes = (a, b) => a !== b && (!team || a.team !== b.team);
  const partsFor = (w) => [['head', 0.2, 'bot'], ['chest', 0.34, 'bot'], ['legs', 0.32, 'bot'], ['legs', 0.26, 'bot']].map(([part, r]) => ({ owner: w, part, r, pos: new V3(), kind: 'bot', col: w.col, i: w.i, mate: null }));
  const place = (w) => { const c = (Math.round(w.open / 10) & 1) ? 0.4 : 0, s = Math.sin(w.yaw), k = Math.cos(w.yaw); [1.63 - c, 1.24 - c, 0.72 - c * 0.5, 0.28].forEach((y, i) => w.parts[i].pos.set(w.pos.x - s * (i === 0 ? 0.05 : 0), w.pos.y + y, w.pos.z - k * (i === 0 ? 0.05 : 0))); }; for (const w of bots) w.parts = partsFor(w);
  const tags = createTags(bots), M = { live: true, hurt: 0, bots, you, nav, place, partsFor, decoys: [], tags }, score = [0, 0]; let first = false, over = null, deadT = 0, killer = null, lastFinal = null, showB = false, shown = '';
  const el = { score: document.querySelector('#m-score'), board: document.querySelector('#m-board'), dead: document.querySelector('#m-dead'), dmg: document.querySelector('#m-dmg'), count: document.querySelector('#m-count') };
  el.dmg.innerHTML = '<i></i><i></i><i></i><i></i>'; let di = 0; const arcs = [...el.dmg.children].map((e) => ({ e, t: 0, x: 0, z: 0 }));
  el.board.classList.remove('on'); el.dead.classList.remove('on');

  const eye = (a) => (a.me ? g.eyeOf() : new V3(a.pos.x, a.pos.y + ((Math.round(a.open / 10) & 1) ? 1.18 : 1.58), a.pos.z)), at = (a) => (a.me ? player.pos : a.pos), chest = (a) => (a.me ? new V3(player.pos.x, player.pos.y + 1.2 - player.crouch, player.pos.z) : a.parts[1].pos), alive = (a) => (a.me ? !player.dead : a.alive);
  const cloth = (a, b) => { if (!world.cloths.length) return false; const d = b.clone().sub(a), l = d.length(); d.divideScalar(l); return world.cloths.some((c) => { const f = g.rayFace(a, d, c); return f && f.t < l; }); };
  const sees = (a, b) => { if (g.now() < M.quiet && !a.me && at(a).distanceTo(at(b)) > 5) return false; const p = eye(a), q = chest(b); if (!g.losClear(p, q, 0.25)) { q.y += 0.4; if (!g.losClear(p, q, 0.25)) return false; } return !cloth(p, q); };

  // ---- coming back
  function spot(a) {
    let best = -1, bs = -1e9;
    for (let i = 0; i < 26; i++) { const n = nav.good[Math.floor(Math.random() * nav.good.length)], p = new V3(nav.X[n], nav.Y[n], nav.Z[n]); let s = Math.random() * 6, near = 1e9; for (const b of all) if (foes(a, b) && alive(b)) { const d = at(b).distanceTo(p); near = Math.min(near, d); if (d < 34 && g.losClear(new V3(p.x, p.y + 1.5, p.z), eye(b))) s -= 22; } s += Math.min(24, near); if (team) for (const b of all) if (b !== a && b.team === a.team && alive(b)) s += Math.max(0, 6 - at(b).distanceTo(p) * 0.2); if (s > bs) { bs = s; best = n; } }
    return new V3(nav.X[best], nav.Y[best], nav.Z[best]);
  }
  // ---- the opening: both sides start at the very back, and nobody moves until the count is over
  const COUNT = 5.2; let lastN = 9; M.count = COUNT; M.quiet = 0;
  function ends() { // the two far ends of the place: given by the map, or the pair of back lines that are furthest apart and see least of each other
    const S = world.layout.spawns, V = (n) => new V3(nav.X[n], nav.Y[n], nav.Z[n]); if (S) return S.map((l) => l.map((q) => V(nav.near(q[0], q[1], q[2], 4))));
    let best = null, bs = -1e9; const low = nav.good.filter((n) => nav.Y[n] < 1.4);
    for (const [ax, az] of [[1, 0], [0, 1], [0.707, 0.707], [0.707, -0.707]]) {
      const v = low.map((n) => [nav.X[n] * ax + nav.Z[n] * az, n]).sort((p, q) => p[0] - q[0]), cut = Math.max(30, v.length * 0.07 | 0), pick = (l) => { const o = []; let t = 400; while (o.length < 8 && t--) { const n = l[Math.random() * l.length | 0][1], p = V(n), gapTo = t > 200 ? 3.4 : t > 80 ? 2 : 1; if (o.every((q) => q.distanceTo(p) > gapTo)) o.push(p); } return o; }; const A = pick(v.slice(0, cut)), B = pick(v.slice(-cut)); if (A.length < 5 || B.length < 5) continue;
      let s = 0; for (const a of A) for (const b of B) { s += a.distanceTo(b) / 16; if (g.losClear(new V3(a.x, a.y + 1.5, a.z), new V3(b.x, b.y + 1.5, b.z))) s -= 1.4; } s /= A.length * B.length / 16; if (s > bs) { bs = s; best = [A, B]; }
    } return best || [[spot(you)], [spot(you)]];
  }
  function around() { // everyone for themselves: eight places along the outer edge, as far from each other as they go, out of each other's sight
    const low = nav.good, fx = Math.max(...low.map((n) => Math.abs(nav.X[n]))), fz = Math.max(...low.map((n) => Math.abs(nav.Z[n]))), rim = low.filter((n) => Math.max(Math.abs(nav.X[n]) / fx, Math.abs(nav.Z[n]) / fz) > 0.72).map((n) => new V3(nav.X[n], nav.Y[n], nav.Z[n])), o = [rim[Math.random() * rim.length | 0]], up = (p) => new V3(p.x, p.y + 1.5, p.z);
    while (o.length < 8) { let best = null, bs = -1e9; for (let t = 0; t < 110; t++) { const p = rim[Math.random() * rim.length | 0]; let d = 1e9, see = 0; for (const q of o) d = Math.min(d, q.distanceTo(p)); if (d > 11) for (const q of o) if (g.losClear(up(p), up(q))) see++; const v = Math.min(d, world.layout.spawns ? 42 : 24) * 2 - see * 4 - (d < 12 ? 40 : 0); if (v > bs) { bs = v; best = p; } } o.push(best); } return o;
  }
  function opening() {
    if (!team) { const o = around(), set = (p) => ({ p, yaw: Math.atan2(p.x, p.z) }); spawnYou(); let q = set(o[0]); player.pos.copy(q.p); player.pos.y += 0.02; player.yaw = q.yaw; bots.forEach((w, i) => { spawnBot(w); q = set(o[i + 1]); w.pos.copy(q.p); w.home.copy(q.p); w.yaw = q.yaw; w.mesh.position.copy(q.p); place(w); }); hold(); return; }
    const E = ends(), flip = Math.random() < 0.5 ? 1 : 0, n = [0, 0], mid = E.map((l) => l.reduce((a, p) => a.add(p), new V3()).divideScalar(l.length)), put = (a, side) => { const k = side ^ flip, l = E[k], p = l[n[side]++ % l.length], to = mid[1 - k]; return { p, yaw: Math.atan2(p.x - to.x, p.z - to.z) }; };
    spawnYou(); let q = put(you, 0); player.pos.copy(q.p); player.pos.y += 0.02; player.yaw = q.yaw; bots.forEach((w, i) => { spawnBot(w); q = put(w, team ? w.team : (i + 1) % 2); w.pos.copy(q.p); w.home.copy(q.p); w.yaw = q.yaw; w.mesh.position.copy(q.p); place(w); });
    hold();
  }
  function hold() { g.hud.root.classList.add('wait'); el.count.classList.add('on'); el.count.innerHTML = '<span>Match starts in</span><b></b>'; }
  function counting(dt) {
    if (M.calm) M.count = 0; M.count -= dt; const n = Math.ceil(Math.min(5, M.count)); if (n !== lastN && n > 0) { lastN = n; const b = el.count.querySelector('b'); if (b) { b.textContent = n; b.className = ''; void b.offsetWidth; b.className = 'tk'; } audio.play('m_count'); }
    if (M.count <= 0) { M.count = 0; el.count.classList.remove('on'); g.hud.root.classList.remove('wait'); M.quiet = g.now() + 8.5; if (!M.calm) { audio.play('m_go'); g.callout('Go'); } for (const w of bots) w.safe = g.now(); }
    for (const w of bots) poseBot(w, w.pos, w.yaw, true, dt);
  }
  const inward = (p) => Math.atan2(p.x + rnd(-6, 6), p.z + rnd(-6, 6));
  function spawnBot(w) { const p = spot(w); w.pos.copy(p); w.home.copy(p); w.vel.set(0, 0, 0); w.vy = 0; w.air = false; w.yaw = inward(p); w.pitch = 0; w.hp = 100; w.alive = true; w.foe = null; w.seeT = 0; w.lostT = 9; w.path = null; w.act = 'roam'; w.mag = 5; w.cd = rnd(0.4, 1); w.safe = g.now() + 1; w.open = 0; w.mesh.position.copy(p); place(w); fx.puff(new V3(p.x, p.y + 1, p.z), new THREE.Color(w.col), 6); }
  function spawnYou() {
    const p = spot(you); player.dead = false; player.pos.copy(p); player.pos.y += 0.02; player.vel.set(0, 0, 0); player.yaw = inward(p); player.pitch = 0; Object.assign(player, { ground: true, hang: null, mantle: null, wallRun: null, grind: null, slideT: 0, airSpin: 0, ramp: null, slope: 0 }); player.board.active = false; you.hp = 100; you.alive = true; you.safe = g.now() + 1.2; you.streak = 0; M.hurt = 0; g.refill(); el.dead.classList.remove('on'); g.hud.root.classList.remove('down'); audio.play('spawn');
  }

  // ---- scoring
  const lead = () => (team ? Math.max(...score) : Math.max(...all.map((a) => a.k)));
  function credit(a, v, info) {
    a.k++; v.d++; a.streak = (a.streak || 0) + 1; v.streak = 0; if (team) score[a.team]++;
    g.feedRaw(`<b style="color:color-mix(in srgb, ${team ? TEAM[a.team] : a.me ? 'var(--a1)' : a.col} 60%, #fff)">${g.esc(a.name)}</b>${gunMark(info.gun)}<b style="color:color-mix(in srgb, ${team ? TEAM[v.team] : v.me ? 'var(--a1)' : v.col} 60%, #fff)">${g.esc(v.name)}</b>${info.tag ? `<span class="x">${info.tag}</span>` : ''}`, a.me || v.me);
    if (a.me) dispatchEvent(new CustomEvent('kc:kill', { detail: v.name }));
    if (!first) { first = true; if (a.me) g.popup('First one', 50); }
    if (a.me) SK().earn(a.streak); else SK().bot(a);
    const top = team ? score[a.team] : a.k; lastFinal = { a, v, info, t: g.now() };
    if (M.live && top >= limit) finish(a, v, info);
    render();
  }
  function finish(a, v, info) {
    M.live = false; over = 'limit'; g.slowmo(0.5); audio.play('done');
    g.keep({ killT: info.killT, shotT: info.shotT, at: g.now() + 0.9, title: info.title || 'Final kill', sub: `${a.name}${info.dist ? ` · ${Math.round(info.dist)} m` : ''}`, score: 1e6, ki: v.i, by: a.i, thrown: !!info.thrown, final: true });
  }
  function timeUp() {
    M.live = false; over = 'time'; audio.play('done'); g.callout('Time');
    const f = lastFinal; if (f && g.now() - f.t < 4.2) g.later(0.5, () => g.keep({ killT: f.info.killT, shotT: f.info.shotT, at: g.now(), title: f.info.title || 'Final kill', sub: `${f.a.name}${f.info.dist ? ` · ${Math.round(f.info.dist)} m` : ''}`, score: 1e6, ki: f.v.i, by: f.a.i, thrown: !!f.info.thrown, final: true })); else g.later(1.4, () => g.end());
  }

  const high = (w) => Math.max(0, w.pos.y - g.floorAt(boxes, ramps, w.pos.x, w.pos.y + 0.4, w.pos.z)); // in the air when it happened: the body still lands
  // ---- you hit someone
  let kt = [];
  M.hitboxes = () => { const l = []; for (const w of bots) if (w.alive && foes(you, w)) l.push(...w.parts); return l; };
  M.hit = (part, shot, dist, dir) => {
    const w = part.owner; if (!w.alive || g.now() < w.safe) return; const def = WEAPONS[shot.weapon], head = part.part === 'head';
    const dmg = def.sniper ? (head ? 150 : part.part === 'chest' || shot.n > 1 ? 105 : 72) : def.thrown ? 105 : head ? 60 : 34; w.hp -= dmg;
    // being shot at is information
    if (!w.foe || w.lostT > 0.5) { w.foe = you; w.lastSeen.copy(player.pos); w.lostT = 0.2; }
    if (!def.sniper && !def.thrown && w.hp > 0) { if (!(w.tagT > g.now())) { audio.play('tag'); g.popup('Tagged', 25); you.pts = (you.pts || 0) + 25; } M.tags.mark(w, g.now()); }
    if (w.hp > 0) { g.hitmarker(false); audio.play('hit'); fx.puff(part.pos, new THREE.Color(w.col), 5); return; }
    const spin = shot.air ? shot.spin : 0, tags = [], add = (n, v) => tags.push([n, v]);
    const flips = shot.flips, stunt = spin >= 165 || !!flips; if (flips) add(flipName(flips), Math.round(flipPoints(flips) / 20) * 10); if (shot.play) add(shot.play, 60); if (spin >= 165) add(spinName(spin), Math.round(spin / 90) * 45); if (head) add('Headshot', 50); if (def.sniper && !shot.scoped) add('No scope', 75); else if (def.sniper && shot.scopeTime < 0.5) add('Quickscope', 25); if (def.thrown) add(def.name, 50); if (shot.through) add('Through the boards', 75); if (shot.bank) add('Off the brass', 100); if (shot.ricochet) add('Bounce', 75); if (shot.n > 1) add(`${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][Math.min(6, shot.n)]} with one bullet`, 100 * (shot.n - 1)); if (shot.slide) add('Sliding', 40); if (shot.wallRun) add('Wall ride', 50); if (dist > 38) add(`${Math.round(dist)} m`, 50);
    tags.sort((a, b) => b[1] - a[1]); w.alive = false; w.respawn = 3; dropBot(w, dir, head, high(w)); rattle(w); const now = g.now(); fx.ink(part.pos, dir.clone().normalize(), new THREE.Color(w.col), boxes, head ? 1.35 : 1); g.killEvents.push({ t: now, i: w.i, pos: part.pos.clone(), dir: dir.clone().normalize(), kind: 'bot' });
    kt = kt.filter((t) => now - t < 4.5); kt.push(now); const n = kt.length, pts = 100 + tags.reduce((q, x) => q + x[1], 0) + (n > 1 ? n * 25 : 0); you.pts = (you.pts || 0) + pts; g.hitmarker(true); audio.play('kill', { streak: n });
    if (stunt) { audio.play('trick', { k: Math.min(5, (spin / 180 | 0) + (flips ? flips.length : 0)) }); g.slowmo(0.14); } g.popup(tags.slice(0, 3).map((x) => x[0]).join(' · '), pts, stunt || n > 2); if (n >= 2) g.callout(['', '', 'Double', 'Triple', 'Four', 'Hit a five'][Math.min(5, n)]);
    const info = { gun: def.name, tag: tags[0] ? tags[0][0] : '', killT: now, shotT: shot.t, dist, thrown: !def.sniper, title: stunt ? `${[flips ? flipName(flips) : '', spin >= 165 ? spinName(spin) : ''].filter(Boolean).join(' ')} ${def.sniper ? (shot.scoped ? 'quickscope' : 'no scope') : def.name.toLowerCase()}` : head ? 'Headshot' : tags[0] ? tags[0][0] : 'Final kill' };
    const st = profile.stats || (profile.stats = {}); st.bots = (st.bots || 0) + 1; credit(you, w, info);
    if (M.live && pts > 180) g.best({ killT: now, shotT: shot.t, title: info.title, sub: `${def.name} · ${Math.round(dist)} m`, score: pts, ki: w.i, by: -1, thrown: info.thrown });
  };

  // ---- they shoot
  function sphere(o, d, c, r) { const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, b = x * d.x + y * d.y + z * d.z, h = b * b - (x * x + y * y + z * z - r * r); if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t >= 0 ? t : Infinity; }
  const _c = new V3();
  function shoot(w) {
    const o = eye(w), d = new V3(0, 0, -1).applyEuler(new THREE.Euler(w.pitch, w.yaw, 0, 'YXZ')); let t = 120, pass = 1, hit = null, part = '';
    const list = []; for (const b of boxes) { if (b.bound) continue; const f = g.rayFace(o, d, b); if (f) list.push([f.t, b, f]); } for (const r of ramps) { const f = g.rayRamp(o, d, r, 120); if (f) list.push([f.t, r, f]); } list.sort((a, b) => a[0] - b[0]); let stop = null; for (const q of list) { if (q[1].pass && pass > 0) { pass--; continue; } t = q[0]; stop = q; break; }
    if (foes(w, you) && !player.dead && g.now() > you.safe) { const cr = player.crouch; for (const [y, r, n] of [[1.6, 0.17, 'head'], [1.22, 0.31, 'chest'], [0.78, 0.3, 'legs'], [0.34, 0.27, 'legs']]) { _c.set(player.pos.x, player.pos.y + Math.max(0.2, y - cr), player.pos.z); const q = sphere(o, d, _c, r); if (q < t) { t = q; hit = you; part = n; } } }
    for (const b of bots) if (b !== w && b.alive && foes(w, b) && g.now() > b.safe) for (const p of b.parts) { const q = sphere(o, d, p.pos, p.r); if (q < t) { t = q; hit = b; part = p.part; } }
    for (const b of M.decoys) if (b.alive && foes(w, b)) for (const p of b.parts) { const q = sphere(o, d, p.pos, p.r); if (q < t) { t = q; hit = b; part = p.part; } }
    const end = o.clone().addScaledVector(d, t), right = new V3(Math.cos(w.yaw), 0, -Math.sin(w.yaw)), from = o.clone().addScaledVector(right, 0.12).addScaledVector(d, 0.9).add(new V3(0, -0.22, 0)); w.shotAt = g.now(); w.mag--; w.cd = L.cd * rnd(0.9, 1.35); w.errT = 0; if (w.mag <= 0) { w.mag = 5; w.cd = 2.1; }
    fx.tracer(from, end, new THREE.Color(team ? TEAM[w.team] : w.col), 0.45, 1); fx.flame(from.clone().addScaledVector(d, 0.35), d); const ev = { t: g.now(), path: [from, end.clone()], w: 'mural', bot: w.i }; g.shots.push(ev);
    const dy = o.distanceTo(player.pos), ax = o.x - player.pos.x, az = o.z - player.pos.z, pan = clamp((ax * Math.cos(player.yaw) - az * Math.sin(player.yaw)) / Math.max(4, dy), -1, 1); audio.play('shot_far', { v: clamp(1.15 - dy / 70, 0.12, 1), pan, d: dy });
    if (!hit && stop) fx.chips(end, stop[2].n, world.pal[0], 5);
    if (foes(w, you) && hit !== you && !player.dead) { const e = g.eyeOf().sub(o), al = e.dot(d); if (al > 2 && al < t + 2) { const miss = e.addScaledVector(d, -al).length(); if (miss < 1.7) { audio.play('whiz', { pan }); if (miss < 0.7) g.shake(0.35); } } }
    if (hit && hit.decoy) { w.foe = null; w.vis = false; SK().hit(hit, w, d); return; }
    if (!hit) return; const head = part === 'head', dmg = hit.me ? L.body * (head ? 1.7 : part === 'legs' ? 0.7 : 1) / PW().tough : head ? 150 : part === 'chest' ? 75 : 50; hit.hp -= hit.me && DEV.god ? 0 : dmg; const now = g.now(), info = { gun: 'Mural .50', tag: head ? 'Headshot' : '', killT: now, shotT: now, dist: t, title: head ? 'Headshot' : 'Final kill' };
    if (hit.me) { you.hitT = now; if (PW().calm) g.shake(0.25); else { g.shake(0.9); g.dropScope(); } audio.play('hurt'); const a = arcs[di++ % 4]; a.t = 1.3; a.x = o.x; a.z = o.z; if (hit.hp <= 0) { if (SK().saves(w, g.frames())) { hit.hp = 100; you.safe = now + 2.2; } else die(w, d, info, end); } }
    else { if (!hit.foe) { hit.foe = w; hit.lastSeen.copy(w.pos); hit.lostT = 0.2; } if (hit.hp <= 0) { hit.alive = false; hit.respawn = 3; dropBot(hit, d, head, high(hit)); rattle(hit); fx.ink(end, d, new THREE.Color(hit.col), boxes, 1); g.killEvents.push({ t: now, i: hit.i, pos: hit.parts[1].pos.clone(), dir: d.clone(), kind: 'bot' }); w.foe = null; credit(w, hit, info); } }
  }
  const lastView = { yaw: 0, p: new V3() };
  /** a skeleton comes apart: heard from where it stood */
  const rattle = (w) => { if (!w.mesh.userData.wreck) return; const x = w.pos.x - player.pos.x, z = w.pos.z - player.pos.z, far = Math.hypot(x, z) || 1; if (far < 40) audio.play('bones', { far, pan: (x * Math.cos(player.yaw) - z * Math.sin(player.yaw)) / far * 0.8 }); };
  function die(w, d, info, p) {
    you.alive = false; player.dead = true; killer = w; deadT = 2.6; kt = []; const st = profile.stats || (profile.stats = {}); st.deaths = (st.deaths || 0) + 1; lastView.p.copy(player.pos); lastView.yaw = player.yaw; fx.burst(p, d, new THREE.Color('#ffe9c4'), world.pal[1], boxes, 1); g.killEvents.push({ t: g.now(), i: -1, pos: chest(you).clone(), dir: d.clone(), kind: 'bot' }); audio.play('down'); g.hud.root.classList.add('down');
    el.dead.innerHTML = `<b style="color:${team ? TEAM[w.team] : w.col}">${g.esc(w.name)}</b><span>${info.tag ? `${info.tag}, ` : ''}${Math.round(info.dist)} m</span>`; el.dead.classList.add('on'); SK().lost(); credit(w, you, info);
    if (M.live) g.deathcam({ killT: info.killT, shotT: info.shotT, at: g.now() + 0.36, title: w.name, sub: `${info.gun}. ${Math.round(info.dist)} m${info.tag ? `. ${info.tag}` : ''}`, score: 0, ki: -1, by: w.i, quick: true });
  }
  /** the look through their eyes is over: back in, at once */
  M.back = () => { for (const w of bots) { if (w.alive) { w.down = null; w.mesh.userData.rise(); } else if (!w.down) w.mesh.visible = false; } if (player.dead && M.live) { deadT = 0; spawnYou(); } };
  M.heard = (p, hush) => { if (hush || M.calm) return; for (const w of bots) if (w.alive && foes(you, w) && !w.foe && !w.vis && w.pos.distanceTo(p) < 55 && Math.random() < 0.3) { w.foe = you; w.lostT = 0.6; w.lastSeen.copy(p); w.wait = Math.min(w.wait, 0.3); } };
  M.win = (why) => { M.live = false; over = why; const r = all.filter((a) => a !== you); void r; if (team) score[0] = Math.max(score[0], score[1] + 1); M.nuked = true; };
  M.skipDeath = () => { if (player.dead && deadT < 1.8) deadT = 0; };
  // from where you fell, looking at who did it
  M.deathCam = (cam, dt) => { const k = killer && killer.alive ? killer.pos : killer ? killer.home : player.pos, a = Math.atan2(k.x - lastView.p.x, k.z - lastView.p.z), u = 1 - Math.max(0, deadT) / 2.6, want = lastView.p.clone().add(new V3(-Math.sin(a) * (1 + u * 1.6), 1.5 + u * 1.1, -Math.cos(a) * (1 + u * 1.6))), o = lastView.p.clone().add(new V3(0, 1.4, 0)), d = want.clone().sub(o), l = d.length(); d.divideScalar(l); let t = l; for (const b of boxes) { if (b.bound) continue; const f = g.rayFace(o, d, b); if (f && f.t < t) t = f.t; } cam.position.copy(o).addScaledVector(d, Math.max(0.1, t - 0.25)); cam.lookAt(k.x, k.y + 1.3, k.z); cam.fov = damp(cam.fov, 58 - u * 16, 5, dt); cam.updateProjectionMatrix(); };

  // ---- they think
  const node = (w) => nav.near(w.pos.x, w.pos.y, w.pos.z);
  function goTo(w, n, act) { const a = node(w); if (a < 0 || n < 0) return false; const p = nav.path(a, n, 1.2); if (!p || p.length < 2) return false; w.path = p; w.pi = 1; w.act = act; w.goal = n; return true; }
  function roam(w) {
    let n; const r = Math.random();
    if (r < 0.45 && posts.length) n = posts[Math.floor(Math.random() * posts.length)]; else if (r < 0.75) { const f = all.filter((b) => foes(w, b) && alive(b)); const b = f[Math.floor(Math.random() * f.length)]; const p = b ? at(b) : w.pos; n = nav.near(clamp(p.x + rnd(-9, 9), 2 - ARENA, ARENA - 2), p.y, clamp(p.z + rnd(-9, 9), 2 - ARENA, ARENA - 2), 6); } else n = nav.good[Math.floor(Math.random() * nav.good.length)];
    if (!goTo(w, n, 'roam')) w.wait = 0.4;
  }
  function hide(w) { // somewhere close they cannot see
    const from = w.foe ? eye(w.foe) : w.lastSeen, a = node(w); if (a < 0) return false; let best = -1, bd = 1e9; const seen = new Set([a]); let ring = [a];
    for (let s = 0; s < 6 && best < 0; s++) { const next = []; for (const n of ring) for (const [m, , k] of nav.link[n]) { if (seen.has(m) || k === 2 && nav.Y[n] - nav.Y[m] > 2) continue; seen.add(m); next.push(m); if (seen.size % 2) continue; const p = new V3(nav.X[m], nav.Y[m] + 1.4, nav.Z[m]); if (!g.losClear(from, p)) { const d = p.distanceTo(w.pos); if (d < bd) { bd = d; best = m; } } } ring = next; if (seen.size > 160) break; }
    if (best < 0) return false; w.peek = a; return goTo(w, best, 'hide');
  }
  function think(w, dt) {
    const now = g.now(), P = w.pos; w.cd -= dt; w.wait -= dt; w.scanT -= dt;
    if (w.scanT <= 0) { // look around a few times a second, not every frame
      w.scanT = 0.11 + Math.random() * 0.05; let best = null, bs = 1e9;
      for (let i = -M.decoys.length; i < all.length; i++) { const b = i < 0 ? M.decoys[-1 - i] : all[i]; if (M.calm || !foes(w, b) || !alive(b) || now < b.safe) continue; const q = at(b), d = q.distanceTo(P); if (d > 90) continue; const yaw = Math.atan2(-(q.x - P.x), -(q.z - P.z)); if (Math.abs(ang(w.yaw, yaw)) > L.fov * D2R * (b.me && PW().quiet ? 0.72 : 1) && d > (b.me && PW().quiet ? 3 : 5) && w.foe !== b) continue; if (!sees(w, b)) continue; const s = d - (b === w.foe ? 14 : 0); if (s < bs) { bs = s; best = b; } }
      if (best) { if (best !== w.foe) { w.foe = best; w.seeT = 0; w.errT = 0; } w.lostT = 0; w.lastSeen.copy(at(best)); w.vis = true; } else w.vis = false;
    }
    if (w.foe && !alive(w.foe)) { w.foe = null; w.vis = false; }
    if (w.vis) w.seeT += dt; else { w.lostT += dt; if (w.lostT > 0.5) w.seeT = Math.max(0, w.seeT - dt); }
    let wx = 0, wz = 0, sp = L.speed * (now < M.quiet && !w.foe ? 0.72 : 1), crouch = false; const slowTo = w.foe === you ? 1 + PW().quiet * 0.4 + PW().hide * 0.7 : 1, react = L.react * slowTo, fighting = w.foe && w.vis && w.seeT > react;
    // legs
    if (w.path && !(fighting && w.act === 'roam')) {
      const [n, k] = w.path[w.pi], tx = nav.X[n], tz = nav.Z[n], ty = nav.Y[n], dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
      if (k === 1 && !w.air && ty - P.y > 0.36 && d < 1.3) { w.vy = Math.sqrt(2 * 20 * (ty - P.y + 0.45)); w.air = true; }
      if (d < 0.32 && (w.air || Math.abs(P.y - ty) > 0.9)) { if (!w.air && ty > P.y) { w.path = null; w.wait = 0; } } // over it, but still on the way down
      else if (d < 0.32) { w.pi++; if (w.pi >= w.path.length) { w.path = null; if (w.act === 'hide') w.wait = rnd(0.4, 1.2); else if (w.act === 'roam') w.wait = posts.includes(w.goal) ? rnd(1.2, 4) : rnd(0, 0.7); } } else { wx = dx / d; wz = dz / d; }
      if (w.air) sp = Math.min(sp, 4.4);
    } else if (fighting) {
      // step from side to side, never the same length twice, and never off an edge
      w.path = null; w.act = 'fight'; w.dodgeT -= dt; if (w.dodgeT <= 0) { w.dodgeT = rnd(0.35, 1.25); w.dodge = Math.random() < 0.22 ? 0 : Math.random() < 0.5 ? 1 : -1; w.low = Math.random() < 0.2; }
      const q = at(w.foe), dx = q.x - P.x, dz = q.z - P.z, l = Math.hypot(dx, dz) || 1; wx = -dz / l * w.dodge; wz = dx / l * w.dodge; if (l < 7) { wx -= dx / l * 0.6; wz -= dz / l * 0.6; } sp = w.cd < 0.35 ? 2.4 : 3.9; crouch = w.low && l > 12;
    } else if (w.wait <= 0) {
      if (w.act === 'hide' && w.peek !== undefined) { if (!goTo(w, w.peek, 'roam')) roam(w); w.peek = undefined; } else if (w.foe && w.lostT < 5 && w.act !== 'search') { if (!goTo(w, nav.near(w.lastSeen.x, w.lastSeen.y, w.lastSeen.z, 5), 'search')) roam(w); } else { if (w.lostT > 4) w.foe = null; roam(w); }
    }
    w.vel.x = damp(w.vel.x, wx * sp, 9, dt); w.vel.z = damp(w.vel.z, wz * sp, 9, dt); const nx = P.x + w.vel.x * dt, nz = P.z + w.vel.z * dt, here = g.floorAt(boxes, ramps, P.x, P.y + 0.6, P.z), fl = g.floorAt(boxes, ramps, nx, P.y + (w.air ? 0.12 : 0.62), nz);
    if (w.act === 'fight' && !w.air) { if (Math.abs(fl - here) < 0.6 && nav.free(nx, fl + 0.02, nz, 0.36, 0.4)) { P.x = nx; P.z = nz; } else { w.dodge *= -1; w.dodgeT = rnd(0.4, 0.9); w.vel.multiplyScalar(0); } } else { const st = w.air ? 0.12 : 0.62, was = nav.free(P.x, P.y, P.z, 0.2, st), go = (x, z) => { if (was && !nav.free(x, P.y, z, 0.2, st)) return false; P.x = clamp(x, 0.5 - ARENA, ARENA - 0.5); P.z = clamp(z, 0.5 - ARENA, ARENA - 0.5); return true; }; if (!go(nx, nz) && !go(nx, P.z) && !go(P.x, nz)) w.vel.multiplyScalar(0.5); }
    const f2 = g.floorAt(boxes, ramps, P.x, P.y + (w.air ? 0.12 : 0.62), P.z); if (w.air || f2 < P.y - 0.5) { w.air = true; w.vy -= 20 * dt; P.y += w.vy * dt; if (P.y <= f2 && w.vy <= 0) { P.y = f2; w.air = false; w.vy = 0; } } else { P.y = damp(P.y, f2, 22, dt); w.vy = 0; }
    w.inT = nav.free(P.x, P.y, P.z, 0.12, 0.5) ? 0 : (w.inT || 0) + dt; if (w.inT > 0.2) { const n = node(w); if (n >= 0) { P.set(nav.X[n], nav.Y[n], nav.Z[n]); w.vy = 0; w.air = false; w.path = null; w.inT = 0; } } // never inside a wall
    // nobody walks through anybody: a step aside, to the right, round whoever is in the way
    for (const o of all) { if (o === w || !alive(o)) continue; const q = at(o), R = o.me ? 1.25 : 0.95; if (Math.abs(q.y - P.y) > 1.7) continue; let ox = P.x - q.x, oz = P.z - q.z, l = Math.hypot(ox, oz); if (l >= R) continue; if (l < 0.01) { ox = Math.cos(w.i); oz = Math.sin(w.i); l = 1; } ox /= l; oz /= l; const k = Math.min(R - l, 5.5 * dt); for (const [ax, az] of [[ox - oz * 0.6, oz + ox * 0.6], [ox, oz], [ox + oz, oz - ox]]) { const x = P.x + ax * k, z = P.z + az * k; if (nav.free(x, P.y, z, 0.24, 0.62)) { P.x = x; P.z = z; break; } } }
    // stuck is stuck: pick somewhere else
    w.stT = (w.stT || 0) + dt; if (w.stT > 1.6) { if (w.path && w.stP && w.stP.distanceTo(P) < 0.5) { w.path = null; w.wait = 0; w.act = 'roam'; } w.stP = P.clone(); w.stT = 0; }
    // eyes and hands. The hand shakes most just after it finds you, and more if you will not stand still
    let ty = w.yaw, tp = 0;
    if (w.foe && (w.vis || w.lostT < 1.2)) {
      const e = eye(w), q = w.vis ? (w.aimHead ? eye(w.foe) : chest(w.foe)) : w.lastSeen.clone().setY(w.lastSeen.y + 1.3), l = q.distanceTo(e); w.errT = (w.errT || 0) + dt; if (!w.errS || w.errT < dt * 1.5) { const a = Math.random() * 6.28; w.errS = [Math.cos(a), Math.sin(a) * 0.7]; w.aimHead = Math.random() < L.head; }
      const v = w.foe.me ? Math.hypot(player.vel.x, player.vel.z) + (player.ground ? 0 : 3.5) : w.foe.vel.length(), er = (L.floor + (L.err - L.floor) * Math.exp(-Math.max(0, w.seeT - react) / L.settle)) * (w.foe.me ? 1 + PW().hide * 1.8 : 1) * (1 + v * 0.07) * (1 + Math.max(0, 9 - l) * 0.05) * D2R;
      ty = Math.atan2(-(q.x - e.x), -(q.z - e.z)) + w.errS[0] * er + Math.sin(now * 2.3 + w.i) * er * 0.25; tp = Math.asin(clamp((q.y - e.y) / l, -1, 1)) + w.errS[1] * er;
    } else if (w.vel.lengthSq() > 1) ty = Math.atan2(-w.vel.x, -w.vel.z) + Math.sin(now * 0.9 + w.i * 2) * 0.5; else ty = w.yaw + Math.sin(now * 0.7 + w.i) * dt * 1.2;
    const dyaw = ang(w.yaw, ty), mt = (w.foe && w.seeT > L.react * 0.4 ? L.turn : 3.4) * dt; w.yaw += clamp(dyaw * (1 - Math.exp(-13 * dt)), -mt, mt); w.pitch += clamp((tp - w.pitch) * (1 - Math.exp(-12 * dt)), -mt, mt);
    const ready = fighting && w.seeT > react + 0.22 && !w.air, on = ready && Math.abs(ang(w.yaw, ty)) < 0.012 + 0.2 / Math.max(6, w.pos.distanceTo(at(w.foe))) && Math.abs(tp - w.pitch) < 0.03; w.glare = damp(w.glare, ready && w.foe === you && w.cd < 0.5 ? 1 : 0, 9, dt);
    if (on && w.cd <= 0 && M.live) { shoot(w); if (Math.random() < 0.5) hide(w); }
    w.open = w.pitch + (crouch ? 10 : 0) + (w.air ? 20 : 0); w.strafe = w.vel.x * -Math.sin(w.yaw) + w.vel.z * -Math.cos(w.yaw) < -0.5 ? -1 : 1;
    const gl = w.mesh.userData.glint; gl.visible = w.glare > 0.05; if (gl.visible) gl.scale.setScalar(w.glare * (0.5 + w.pos.distanceTo(player.pos) * 0.045) * (0.85 + Math.random() * 0.3));
    place(w); poseBot(w, P, w.yaw, true, dt);
  }

  // ---- what you see of it
  const mm = (l) => [...l].sort((a, b) => b.k - a.k || a.d - b.d);
  function render() {
    const l = mm(all), r = l[0] === you ? l[1] : l[0], A = team ? score[0] : you.k, B = team ? score[1] : r.k, w = A > B ? ['w', 'Winning'] : A < B ? ['l', 'Losing'] : ['t', 'Tied'];
    const s = `<div class="st ${w[0]}">${w[1]}</div><div class="rw"><b>${A}</b><i style="--k:${Math.min(1, A / limit)};--c:#8ed64a"></i></div><div class="rw"><b>${B}</b><i style="--k:${Math.min(1, B / limit)};--c:#e2503e"></i>${team ? '' : `<small>${g.esc(r.name)}</small>`}</div>`; if (s !== shown) { shown = s; el.score.innerHTML = s; }
    if (showB) drawBoard();
  }
  function drawBoard() { el.board.innerHTML = `<header><b>${world.map.name}</b><span>${K.name}. First to ${limit}</span></header>${board(profile, mm(all).map((a) => ({ name: a.name, k: a.k, d: a.d, me: a.me, team: a.team, out: !alive(a) })), { teams: team, score })}`; }
  M.board = (on) => { if (on === showB) return; showB = on; el.board.classList.toggle('on', on); if (on) drawBoard(); };
  M.update = (dt) => {
    if (M.count > 0) { counting(dt); return; }
    const now = g.now(); if (now < M.quiet) { const l = g.shots[g.shots.length - 1]; if (l && l.bot === undefined) M.quiet = 0; }
    SK().update(dt); tags.update(now);
    for (const w of bots) { if (!w.alive) { if (w.down) poseBot(w, w.pos, w.yaw, false, dt); w.respawn -= dt; if (w.respawn <= 0 && M.live) spawnBot(w); continue; } if (DEV.still) { poseBot(w, w.pos, w.yaw, false, dt); continue; } think(w, dt); }
    if (player.dead) { deadT -= dt; if (deadT <= 0 && M.live) spawnYou(); }
    else if (now - you.hitT > 3.6 / PW().heal && you.hp < 100) you.hp = Math.min(100, you.hp + 42 * PW().heal * dt);
    if (player.pos.y < -1.5 && !player.dead) spawnYou();
    M.hurt = damp(M.hurt, player.dead ? 0.95 : clamp(1 - you.hp / 100, 0, 1), 8, dt);
    for (const a of arcs) if (a.t > 0) { a.t -= dt; const y = Math.atan2(-(a.x - player.pos.x), -(a.z - player.pos.z)); a.e.style.transform = `rotate(${(-ang(player.yaw, y) / D2R).toFixed(1)}deg)`; a.e.style.opacity = clamp(a.t, 0, 1).toFixed(2); }
    if (M.live && g.left() <= 0) timeUp();
  };
  M.result = () => { const l = mm(all); if (M.nuked && !team) { l.splice(l.indexOf(you), 1); l.unshift(you); } const won = M.nuked || (team ? score[0] > score[1] : l[0] === you), draw = team ? score[0] === score[1] : false; return { map: opts.map, kind: opts.kind, level: opts.level, won, draw, place: l.indexOf(you) + 1, rows: l.map((a) => ({ name: a.name, k: a.k, d: a.d, me: !!a.me, team: a.team, col: team ? TEAM[a.team] : a.col })), teams: team ? [...score] : null, kills: you.k, deaths: you.d, score: you.pts || 0, limit, over, nuke: !!M.nuked }; };
  // the film of a moment: when a bot fired it, the bot becomes the one you follow and you stand in its place
  M.clip = (pk, frames, shots, kills) => {
    tags.off();
    const by = pk.by ?? -1, base = { shotT: pk.shotT, killT: pk.killT, title: pk.title, sub: pk.sub, score: pk.score, mapId: world.id, kinds: bots.map(() => 'bot'), cols: bots.map((w) => (team ? TEAM[w.team] : w.col)), boss: false, word: pk.final ? 'FINAL KILLCAM' : 'KILLCAM', by, quick: !!pk.quick };
    if (by < 0) return { ...base, frames, shots: shots.map((s) => ({ ...s })), kills: kills.filter((k) => k.i >= 0), ki: pk.ki, thrown: pk.thrown, guns: g.slots().map((s) => s.id), wrap: g.wrap() };
    const o = by * 6, flags = (f) => f.pitch + (f.cr > 0.3 ? 10 : 0) + (f.air ? 20 : 0), cols = [...base.cols]; cols[by] = '#ffe9c4'; let last = null;
    const fr = frames.map((f) => { const wt = f.wt.slice(), b = f.wt; const fl = Math.round(b[o + 5] / 10), n = { t: f.t, aim: 1, x: b[o], y: b[o + 1], z: b[o + 2], yaw: b[o + 3], pitch: b[o + 5] - fl * 10, vy: 0, sp: 0, cr: 0, w: 0, sc: 0, b: 0, air: fl & 2 ? 1 : 0, sl: 0, h: 0, wr: 0, fl: 0, wt, boss: null, pr: f.pr }; wt[o] = f.x; wt[o + 1] = f.y; wt[o + 2] = f.z; wt[o + 3] = f.yaw; wt[o + 4] = f.dead ? 0 : 1; wt[o + 5] = flags(f); n.au = f.au; if (last && f.t > last.t) n.sp = Math.min(9, Math.hypot(n.x - last.x, n.z - last.z) / (f.t - last.t)); last = n; return n; });
    const w = bots[by]; return { ...base, cols, who: w.name, col: team ? TEAM[w.team] : w.col, frames: fr, shots: shots.map((s) => ({ ...s })), kills: kills.filter((k) => k.i !== by).map((k) => (k.i === -1 ? { ...k, i: by } : k)), ki: pk.ki === -1 ? by : pk.ki, thrown: false, guns: ['mural'], wrap: 'plain' };
  };
  M.dispose = () => { tags.off(); el.count.classList.remove('on'); g.hud.root.classList.remove('wait'); el.board.classList.remove('on'); el.dead.classList.remove('on'); el.dmg.innerHTML = ''; g.hud.root.classList.remove('down'); };
  M.send = (w, n) => goTo(w, n, 'sent');
  Object.assign(M, { spawnYou, spawnBot, shoot, die, node, score, all, setScore: (n) => { if (team) score[0] = n; else you.k = n; render(); } });
  render(); bots.forEach((w) => { w.mesh.visible = false; }); opening();
  return M;
}
createSnipers.roster = (o) => { const team = o.kind === 'team', toy = o.map === 'flat', COL = toy ? TOY.ffa : COLS, l = BOTS.slice(0, team ? 11 : 7); TEAM = toy ? TOY.TEAM : SIDES; return l.map((b, i) => { const t = team ? (i < 5 ? 0 : 1) : 0; return { name: b.name, team: team ? t : i + 1, col: team ? TEAM[t] : COL[i] }; }); };
