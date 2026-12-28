// Streaks: what you get for staying up. None of them kills anyone for you. They show, warn, fool, mend or shine, and the last one ends the match.
import * as THREE from 'three';
import { DEV } from './devsave.js';
import { STREAKS, PERKS, powers } from './loadout.js';
import { buildBird, poseBird } from './flock.js';
import { buildBot, poseBot, dropBot } from './snipers.js';
import { looseMiko } from './flat650.js';
import { fig } from './comic.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const std = (c, o = {}) => fig(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o }));

// ---- walking along the floor plan, for Miko and the copies
function walker(nav, floor) {
  const W = { pos: new V3(), path: null, i: 0, go(to) { const a = nav.near(W.pos.x, W.pos.y, W.pos.z), n = nav.near(to.x, to.y, to.z, 5); if (a < 0 || n < 0) return false; const p = nav.path(a, n, 1.2); if (!p || p.length < 2) return false; W.path = p; W.i = 1; return true; },
    step(d) { // d metres on along the way. Heights are eased, so a jump reads as a hop
      while (d > 0 && W.path) { const n = W.path[W.i][0], dx = nav.X[n] - W.pos.x, dz = nav.Z[n] - W.pos.z, l = Math.hypot(dx, dz); if (l <= d) { W.pos.set(nav.X[n], W.pos.y + (nav.Y[n] - W.pos.y) * 0.7, nav.Z[n]); d -= l; if (++W.i >= W.path.length) W.path = null; } else { W.pos.x += dx / l * d; W.pos.z += dz / l * d; const ty = nav.Y[n]; W.pos.y += (ty - W.pos.y) * Math.min(1, d / l); d = 0; } }
    } };
  void floor; return W;
}

// ---- Miko, off the lead: she leaves a trail of points and walks along it, so every paw lands where the one before did
function createMiko(nav) {
  const R = 1.3, LEAD = 0.75, lead = walker(nav), pts = [], S = { s: 0, w: 0, kind: 'walk', u: 0, d: 1e9, k: 0, P: 0 }; let sp = 0, still = 0;
  const seek = (s) => { let a = 0, b = pts.length - 1; if (b < 1) return [pts[0] || [0, 0, 0, 0], pts[0] || [0, 0, 0, 0], 0]; s = clamp(s, pts[0][3], pts[b][3]); while (b - a > 1) { const m = (a + b) >> 1; if (pts[m][3] <= s) a = m; else b = m; } const l = pts[b][3] - pts[a][3]; return [pts[a], pts[b], l > 1e-5 ? (s - pts[a][3]) / l : 0]; };
  const dog = looseMiko({ R, at: () => S, along: (s, o) => { const [a, b, k] = seek(s); o[0] = a[0] + (b[0] - a[0]) * k; o[1] = a[2] + (b[2] - a[2]) * k; return o; }, bed: (s) => { const [a, b, k] = seek(s); return a[1] + (b[1] - a[1]) * k; } });
  const push = () => { const p = lead.pos, l = pts[pts.length - 1], d = l ? Math.hypot(p.x - l[0], p.z - l[2]) : 0; if (!l || d > 0.08) { pts.push([p.x, p.y, p.z, l ? l[3] + d : 0]); if (pts.length > 700) pts.splice(0, 200); } };
  return { group: dog.group, lead, S, get pos() { return dog.group.position; },
    put(p, yaw) { pts.length = 0; lead.path = null; for (let i = 14; i >= 0; i--) { const d = i * 0.1; lead.pos.set(p.x + Math.sin(yaw) * d, p.y, p.z + Math.cos(yaw) * d); push(); } S.s = pts[pts.length - 1][3] - LEAD; sp = 0; still = 0; S.k = 0; S.P = 0; },
    update(dt, t, want, sitting) {
      const top = lead.path ? want : 0; sp = damp(sp, top, 7, dt); if (lead.path) { lead.step(sp * dt); push(); } const end = pts[pts.length - 1][3] - LEAD * (lead.path ? 1 : 0.6), gap = end - S.s, v = Math.min(sp + 0.4, Math.max(0, gap) * 9); S.s += Math.min(gap, v * dt); if (gap < 0) S.s = end;
      S.w = damp(S.w, clamp(v / 1.4, 0, 1), 9, dt); S.P = (S.P + Math.min(4.4, v / (0.34 * R)) * dt) % 1; still = v < 0.15 ? still + dt : 0;
      const sit = sitting && still > 0.15; if (sit) S.kind = 'sit'; else if (still > 0.3 && S.kind !== 'sit') S.kind = 'look'; S.k = damp(S.k, sit || (still > 0.3 && S.kind === 'look') ? 1 : 0, 6, dt); if (S.k < 0.02 && still === 0) S.kind = 'walk'; S.u = still; S.d = 6;
      dog.update(t);
    } };
}

export function createStreaks(g) {
  const { scene, world, fx, audio, player, match: M, cls, profile, popup, callout, feedRaw, hud, esc } = g, nav = M.nav, root = new THREE.Group(); scene.add(root);
  const keys = [...cls.streaks].sort((a, b) => STREAKS[a].n - STREAKS[b].n).concat('nuke'), base = powers(cls.perks), cost = (k) => Math.max(2, STREAKS[k].n - (k === 'nuke' ? 0 : base.cheap)), team = g.opts.kind === 'team';
  const ready = Object.fromEntries(keys.map((k) => [k, 0])), T = { uav: 0, uav2: 0, sniff: 0, copy: 0, flock: 0, aura: 0, theirs: 0 }, LONG = { uav: 30, uav2: 30, sniff: 30, copy: 25, flock: 35, aura: 30, theirs: 20 }, got = new Set();
  let boxed = false, armed = false, sweep = 0, theirSweep = 0, theirCd = 20, n = 0, rew = null;
  const foe = (w) => !team || w.team !== 0, live = () => M.bots.filter((w) => w.alive && foe(w)), col = new THREE.Color(g.accent);
  const mix = () => g.setPowers(powers(boxed ? Object.keys(PERKS) : cls.perks, T.aura > 0)); // one more jump from Spring stays one, however many perks you hold

  // ---- things made once, before the match starts, so that calling one never costs a frame
  const has = (k) => DEV.on || keys.includes(k), miko = has('sniff') ? createMiko(nav) : null; if (miko) { miko.group.visible = false; root.add(miko.group); }
  const pinM = new THREE.SpriteMaterial({ map: pinMap(), depthTest: false, depthWrite: false, transparent: true, fog: false }), pins = M.bots.map(() => { const s = new THREE.Sprite(pinM); s.visible = false; s.renderOrder = 20; root.add(s); return s; });
  const copies = has('copy') ? [0, 1].map((i) => { const w = { decoy: true, me: false, i: 90 + i, name: profile.name, team: 0, col: g.accent, mesh: buildBot(g.accent), pos: new V3(0, -50, 0), vel: new V3(), alive: false, hp: 1, safe: 0, open: 0, yaw: 0, streak: 0, k: 0, d: 0, walk: walker(nav) }; const ink = std('#17111f', { roughness: 0.4 }); w.mesh.traverse((o) => { if (o.userData.card) o.visible = false; else if (o.isMesh && !o.material.transparent) o.material = ink; }); w.mesh.visible = false; root.add(w.mesh); w.parts = M.partsFor(w); return w; }) : [];
  M.decoys = copies;
  const birds = has('flock') ? [0, 1, 2, 3, 4].map((i) => { const m = buildBird('watcher', g.accent, '#f4eee2'); m.visible = false; root.add(m); return { m, from: new V3(), to: new V3(), t: 0, yaw: 0, home: 0, ph: i * 1.7, pole: 1 }; }) : [];
  const crate = has('box') ? buildCrate(g.accent) : null; if (crate) { crate.group.visible = false; root.add(crate.group); } let drop = null;
  const halo = has('aura') ? auraRing() : null; if (halo) { halo.visible = false; root.add(halo); }
  function perches() { const L = (world.layout.posts || []).map((p) => nav.near(p[0], p[1], p[2])).filter((a) => a >= 0), pool = [...L, ...Array.from({ length: 60 }, () => nav.good[Math.random() * nav.good.length | 0])], o = []; const f = live(); while (o.length < 5 && pool.length) { let best = 0, bs = -1e9; pool.forEach((a, i) => { let s = nav.Y[a] * 1.6, d = 30; for (const q of o) d = Math.min(d, Math.hypot(nav.X[q] - nav.X[a], nav.Z[q] - nav.Z[a])); s += d; for (const w of f) if (Math.hypot(w.pos.x - nav.X[a], w.pos.z - nav.Z[a]) < 20) s += 5; if (s > bs) { bs = s; best = i; } }); o.push(pool.splice(best, 1)[0]); } return o.map((a) => new V3(nav.X[a], nav.Y[a], nav.Z[a])); }

  const say = (t, sub) => { callout(t); if (sub) popup(sub); };
  const DO = {
    uav() { T.uav = 30; sweep = 0; audio.play('sweep'); say('UAV up'); },
    uav2() { T.uav2 = 30; audio.play('sweep'); say('Advanced UAV'); },
    sniff() { T.sniff = 30; const y = player.yaw; miko.put(new V3(player.pos.x + Math.cos(y) * 0.7, player.pos.y, player.pos.z - Math.sin(y) * 0.7), y); miko.group.visible = true; miko.next = 0; audio.play('whistle'); say('Miko, find'); },
    box() { const y = player.yaw; let a = -1; for (const d of [5, 3.5, 2, 0]) { a = nav.near(player.pos.x - Math.sin(y) * d, player.pos.y, player.pos.z - Math.cos(y) * d, 2); if (a >= 0) break; } const p = a >= 0 ? new V3(nav.X[a], nav.Y[a], nav.Z[a]) : player.pos.clone(); drop = { p, t: 0, open: 0 }; crate.group.visible = true; crate.shut(); audio.play('plane'); say('Care package'); },
    copy() { T.copy = 25; copies.forEach((w, i) => { const s = i ? 1 : -1, y = player.yaw; w.pos.set(player.pos.x + Math.cos(y) * 0.8 * s, player.pos.y, player.pos.z - Math.sin(y) * 0.8 * s); w.walk.pos.copy(w.pos); w.walk.path = null; w.yaw = y; w.alive = true; w.hp = 1; w.down = null; w.next = i * 0.2; w.mesh.position.copy(w.pos); w.mesh.visible = true; M.place(w); fx.puff(w.pos.clone().setY(w.pos.y + 1), col, 8); }); audio.play('split'); say('Double take'); },
    flock() { T.flock = 35; const P = perches(); birds.forEach((b, i) => { const p = P[i % P.length]; b.pole = 1.5; b.to.set(p.x, p.y + 2, p.z); b.from.set(p.x + (Math.random() - 0.5) * 24, p.y + 26 + i * 3, p.z + (Math.random() - 0.5) * 24); b.t = -i * 0.16; b.home = Math.atan2(p.x, p.z); b.yaw = b.home; b.m.visible = false; }); audio.play('flock'); say('Flock'); },
    rewind() { armed = true; audio.play('killcam'); say('Rewind', 'Ready'); },
    aura() { T.aura = 30; mix(); g.aura(true); audio.play('aura'); say('Aura'); },
    nuke() { g.nuke(); },
  };
  function call(k) { if (!ready[k] || !M.live || M.count > 0 || player.dead || rew) return false; if ((k === 'rewind' && armed) || (T[k] > 0) || (k === 'box' && drop)) { audio.play('m_no'); return false; } ready[k]--; DO[k](); return true; }

  /** your kills in a row went up to c */
  function earn(c) { n = c; for (const k of keys) if (c === cost(k)) { if (got.has(k)) continue; got.add(k); ready[k]++; audio.play(k === 'nuke' ? 'nukeready' : 'earned', { k: keys.indexOf(k) }); popup(`${STREAKS[k].name}. ${g.keyFor(keys.indexOf(k))}`); } }
  function lost() { n = 0; got.clear(); if (boxed || T.aura > 0) { boxed = false; T.aura = 0; g.aura(false); mix(); } }
  /** the shot that would have ended you. True: it did not */
  function saves(by, frames) { if (!armed || rew) return false; const f = frames.filter((q) => q.t > g.now() - 3 && !q.dead); if (f.length < 10) return false; armed = false; rew = { f, t: 0, d: 0.75, by }; audio.play('rewind'); g.tape(true); if (by && by.alive) by.markT = g.now() + 5; callout('Rewind'); return true; }

  // ---- others earn them too. Yours help you, theirs send them your way
  function bot(w) { if (w.streak !== 3 || !M.live) return; if (team && w.team === 0) { if (T.uav < 6) { T.uav = 18; sweep = 0; feedRaw(`<b style="color:#8ee05c">${esc(w.name)}</b><span class="x">UAV</span>`, false); } } else if (T.theirs <= 0 && theirCd <= 0) { T.theirs = 20; theirCd = 55; theirSweep = 0.6; audio.play('warn'); callout('Their UAV'); } }

  const _p = new V3(), out = { x: 0, z: 0, yaw: 0, dir: false, a: 1 };
  /** where the small map may show a foe, or null */
  function shows(w, now) { if (!w.alive) return null; out.a = 1; out.dir = false; if (T.uav2 > 0) { out.x = w.pos.x; out.z = w.pos.z; out.yaw = w.yaw; out.dir = true; return out; } if (w.markT > now || (g.powers().ears && w.pos.distanceTo(player.pos) < g.powers().ears)) { out.x = w.pos.x; out.z = w.pos.z; return out; } if (T.uav > 0 && w.ping) { out.x = w.ping.x; out.z = w.ping.z; out.a = clamp(1.25 - (now - w.ping.t) / 2.2, 0.15, 1); return out; } return null; }
  const S = { keys, ready, T, LONG, cost, earn, lost, saves, bot, shows, call: (i) => { const k = keys[i]; return k ? call(k) : false; }, get armed() { return armed; }, get boxed() { return boxed; }, get n() { return n; }, get sweep() { return sweep; }, get rewinding() { return !!rew; }, powers: base, decoys: copies, miko, birds, get drop() { return drop; }, crate,
    hit(w, by, dir) { w.alive = false; dropBot(w, dir, false); fx.ink(w.parts[1].pos.clone(), dir, col, g.boxes, 1.2); by.markT = g.now() + 9; audio.play('pop'); popup(`${esc(by.name)} fell for it`, 25); if (!copies.some((q) => q.alive)) T.copy = Math.min(T.copy, 2.6); },
    give(k) { if (ready[k] !== undefined) ready[k]++; }, start: (k) => DO[k](),
    update(dt) {
      const now = g.now(); theirCd -= dt; for (const k in T) if (T[k] > 0) { T[k] -= dt; if (T[k] <= 0) { T[k] = 0; ended(k); } }
      if (rew) { rew.t += dt / rew.d; const u = clamp(rew.t, 0, 1), f = rew.f[Math.max(0, Math.round((rew.f.length - 1) * (1 - u * u * (3 - 2 * u))))]; player.pos.set(f.x, f.y + f.cr * 0.4 + 0.02, f.z); player.vel.set(0, 0, 0); player.yaw = f.yaw; player.pitch = f.pitch; player.wallRun = player.hang = player.mantle = player.grind = null; if (u >= 1) { rew = null; g.tape(false); } }
      if (T.uav > 0) { sweep += dt; if (sweep >= 2.2) { sweep = 0; audio.play('blip'); for (const w of M.bots) if (w.alive && foe(w)) w.ping = { x: w.pos.x, z: w.pos.z, t: now }; } }
      if (T.theirs > 0) { theirSweep += dt; if (theirSweep >= 2.4) { theirSweep = 0; if (!g.powers().ghost && !player.dead) for (const w of M.bots) if (w.alive && foe(w) && !w.vis && Math.random() < 0.32) { w.lastSeen.copy(player.pos); if (!w.foe) { w.foe = M.you; w.lostT = 0.6; if (w.act === 'search') w.act = 'roam'; w.wait = Math.min(w.wait, 0.1); } } } }
      if (T.sniff > 0) sniff(dt, now); if (T.copy > 0) run(dt); if (T.flock > 0) flock(dt, now); if (drop) box(dt); if (halo && T.aura > 0) { halo.visible = !player.dead; halo.position.set(player.pos.x, player.pos.y + 0.03, player.pos.z); halo.rotation.z += dt * 0.6; halo.material.opacity = Math.min(1, T.aura) * 0.3; }
      let k = 0; for (const w of M.bots) { const s = pins[k++], on = w.alive && w.markT > now; s.visible = on; if (on) { const d = w.pos.distanceTo(player.pos); s.position.set(w.pos.x, w.pos.y + 2.15 + d * 0.012, w.pos.z); s.scale.setScalar(0.24 + d * 0.021); } }
    },
    dispose() { scene.remove(root); root.traverse((o) => { if (o.isMesh && o.geometry.dispose && !o.isSkinnedMesh) o.geometry.dispose(); }); g.aura(false); g.tape(false); },
  };
  function ended(k) { if (k === 'aura') { g.aura(false); mix(); if (halo) halo.visible = false; } if (k === 'sniff') { fx.puff(miko.pos.clone().setY(miko.pos.y + 0.4), new THREE.Color('#e8c39a'), 9); miko.group.visible = false; } if (k === 'copy') copies.forEach((w) => { if (w.alive) fx.puff(w.pos.clone().setY(w.pos.y + 1), col, 10); w.alive = false; w.mesh.visible = false; w.down = null; }); if (k === 'flock') birds.forEach((b) => { if (b.m.visible) fx.puff(b.m.position.clone(), col, 5); b.m.visible = false; }); }

  function sniff(dt, now) {
    const f = live(); let best = null, bd = 1e9; for (const w of f) { const d = w.pos.distanceTo(player.pos); if (d < bd) { bd = d; best = w; } } miko.next -= dt; const P = miko.pos, far = Math.hypot(P.x - player.pos.x, P.z - player.pos.z), at = best ? best.pos.distanceTo(P) : 99, seen = best && g.losClear(_p.set(P.x, P.y + 0.7, P.z), best.parts[1].pos, 0.3);
    const wait = far > 11 || (best && at < 9 && seen); if (miko.next <= 0) { miko.next = 0.5; if (far > 26) { miko.put(player.pos, player.yaw); } if (wait) miko.lead.path = null; else if (best) miko.lead.go(best.pos); }
    miko.update(dt, now, far < 3.5 ? 9.5 : 6.4, wait); if (best && (at < 16 || bd < 16) && (seen || at < 7)) { if (!(best.markT > now)) audio.play('bark'); best.markT = now + 2.5; }
  }
  function run(dt) { for (const w of copies) { if (!w.alive) { if (w.down) poseBot(w, w.pos, w.yaw, false, dt); continue; } w.next -= dt; if (!w.walk.path && w.next <= 0) { w.next = 0.6; const f = live(), b = f[Math.random() * f.length | 0]; if (b) w.walk.go(b.pos); } const ox = w.pos.x, oz = w.pos.z; w.walk.step(7.4 * dt); w.pos.x = w.walk.pos.x; w.pos.z = w.walk.pos.z; w.pos.y = damp(w.pos.y, w.walk.pos.y, 16, dt); const dx = w.pos.x - ox, dz = w.pos.z - oz; w.vel.set(dx / dt, 0, dz / dt); if (Math.hypot(dx, dz) > 1e-3) w.yaw += ang(w.yaw, Math.atan2(-dx, -dz)) * (1 - Math.exp(-9 * dt)); M.place(w); poseBot(w, w.pos, w.yaw, true, dt); } }
  function flock(dt, now) { const f = live(); for (const b of birds) { b.t += dt / 1.7; if (b.t < 0) continue; b.m.visible = true; const u = clamp(b.t, 0, 1), e = 1 - Math.pow(1 - u, 3), fly = u < 1 ? 1 : damp(b.fly ?? 1, 0, 7, dt); b.fly = fly; b.m.position.lerpVectors(b.from, b.to, e); let look = b.home + Math.sin(now * 0.7 + b.ph) * 1.5, see = null, bd = 28; for (const w of f) { const d = w.pos.distanceTo(b.to); if (d < bd && u >= 1 && (w.birdT ?? 0) <= now) { if (g.losClear(b.to, w.parts[1].pos, 0.4)) { bd = d; see = w; } } } if (see) { see.markT = Math.max(see.markT || 0, now + 1.4); look = Math.atan2(-(see.pos.x - b.to.x), -(see.pos.z - b.to.z)); } b.yaw += ang(b.yaw, look) * (1 - Math.exp(-(see ? 9 : 2.5) * dt)); b.m.rotation.y = b.yaw; b.sus = damp(b.sus || 0, see ? 1 : 0, 8, dt); poseBird(b.m.userData, now + b.ph, fly, b.pole, b.sus); const q = b.m.userData; if (q.coneMat) { q.coneMat.uniforms.t.value = now; q.coneMat.uniforms.a.value = (1 - fly) * (0.12 + b.sus * 0.4); } } }
  function box(dt) { const D = drop, G = crate.group; D.t += dt; const u = clamp(D.t / 2, 0, 1), h = 24 * (1 - u) * (1 - u * 0.4); G.position.set(D.p.x, D.p.y + h, D.p.z); G.rotation.y = 0.5 + (1 - u) * 1.4; crate.fall(1 - u, D.t); if (u >= 1 && !D.down) { D.down = true; audio.play('thump'); fx.puff(D.p.clone().setY(D.p.y + 0.2), new THREE.Color('#e9dcc0'), 14); g.shake(0.4); }
    if (D.down && !D.open && !player.dead && Math.hypot(player.pos.x - D.p.x, player.pos.z - D.p.z) < 1.5 && Math.abs(player.pos.y - D.p.y) < 2) { D.open = 0.001; boxed = true; mix(); audio.play('unbox'); say('Every perk'); for (let i = 0; i < 34; i++) fx.bit(i % 3 ? 'shard' : 'drop', _p.copy(D.p).setY(D.p.y + 0.7), new V3((Math.random() - 0.5) * 7, 4 + Math.random() * 6, (Math.random() - 0.5) * 7), new THREE.Color(['#ffd35c', '#ff7ab0', '#6fd3ff', '#9be36b'][i % 4]), 1.6, 0.5 + Math.random() * 0.6); }
    if (D.open) { D.open += dt; crate.open(clamp(D.open * 3, 0, 1)); if (D.open > 5) { G.scale.setScalar(clamp(6 - D.open, 0.001, 1)); if (D.open > 6) { G.visible = false; G.scale.setScalar(1); drop = null; } } } }
  mix(); return S;
}

// ---- the crate: planks, a band in your colour, a paw on the lid, a cloth over it on the way down and a light where it lands
function buildCrate(accent) {
  const group = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group(), cloth = new THREE.Group(); group.add(body, cloth); body.add(lid); const wood = std('#d9a662'), dark = std('#7c5230'), acc = std(accent), put = (o, w, h, d, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; o.add(q); return q; };
  put(body, 0.94, 0.62, 0.94, wood, 0, 0.33); for (const s of [-1, 1]) { put(body, 1, 0.68, 0.1, dark, 0, 0.34, s * 0.46); put(body, 0.1, 0.68, 1, dark, s * 0.46, 0.34, 0); put(body, 0.985, 0.13, 0.985, acc, 0, 0.36, 0); } put(body, 0.8, 0.02, 0.8, std('#fff0b8', { emissive: '#ffd35c', emissiveIntensity: 1.6 }), 0, 0.645);
  lid.position.set(0, 0.68, 0.5); put(lid, 1.04, 0.09, 1.04, wood, 0, 0.045, -0.5); put(lid, 0.16, 0.1, 1.06, acc, 0, 0.05, -0.5); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#1a1320'; for (const [a, b, r] of [[64, 80, 26], [30, 52, 12], [52, 32, 13], [78, 32, 13], [99, 52, 12]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const paw = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), std('#ffffff', { map: t, alphaTest: 0.5 })); paw.rotation.x = -Math.PI / 2; paw.position.set(0, 0.106, -0.5); lid.add(paw);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 7, 0, Math.PI * 2, 0, Math.PI * 0.42), std('#f6ecd6', { side: THREE.DoubleSide })), rib = new THREE.Mesh(new THREE.SphereGeometry(1.715, 16, 7, 0, Math.PI / 4, 0, Math.PI * 0.42), std(accent, { side: THREE.DoubleSide })); dome.position.y = 2.2; for (let i = 0; i < 4; i++) { const r = rib.clone(); r.position.y = 2.2; r.rotation.y = i * Math.PI / 2; cloth.add(r); } cloth.add(dome); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.35, 5), dark); l.position.set(Math.cos(a) * 1.0, 1.65, Math.sin(a) * 1.0); l.rotation.set(Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42); cloth.add(l); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 26, 14, 1, true).translate(0, 13, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(accent) }, a: { value: 0.3 } }, vertexShader: 'varying float h; void main(){ h = position.y / 26.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h; uniform vec3 c; uniform float a; void main(){ gl_FragColor = vec4(c, a * pow(1. - h, 2.4)); }' })); beam.frustumCulled = false; group.add(beam);
  return { group, shut() { lid.rotation.x = 0; cloth.visible = true; beam.visible = true; group.scale.setScalar(1); }, fall(h, t) { cloth.visible = h > 0.01; cloth.scale.set(1, clamp(h * 6, 0.05, 1), 1); body.rotation.z = Math.sin(t * 3) * 0.12 * h; beam.position.y = -group.position.y + group.position.y; beam.material.uniforms.a.value = 0.22 + 0.06 * Math.sin(t * 5); }, open(u) { lid.rotation.x = 2.1 * u * (2 - u); beam.material.uniforms.a.value *= 1 - u * 0.4; if (u >= 1) beam.visible = false; } };
}
let pinT = null; function pinMap() { if (pinT) return pinT; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.lineJoin = 'round'; x.beginPath(); x.moveTo(48, 80); x.lineTo(20, 30); x.lineTo(48, 42); x.lineTo(76, 30); x.closePath(); x.lineWidth = 12; x.strokeStyle = '#0d0a14'; x.stroke(); x.fillStyle = '#ff5a48'; x.fill(); pinT = new THREE.CanvasTexture(c); pinT.colorSpace = THREE.SRGBColorSpace; return pinT; }
function auraRing() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), q = x.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(255,244,200,0)'); q.addColorStop(0.55, 'rgba(255,232,160,.5)'); q.addColorStop(0.62, 'rgba(255,255,240,.95)'); q.addColorStop(0.7, 'rgba(255,214,120,.4)'); q.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 128, a, a + 0.2); x.fill(); } const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffe9ae' })); m.rotation.x = -Math.PI / 2; return m; }
