// NIGHTLINE: free drive. The open city, its traffic, the crews at their start lines, and police who notice what you do.
import * as THREE from 'three';
import { G, clamp } from './g.js';
import { B, N, RW, HWY_Z, HW, DOCK_X, regionName, turfOf } from './city.js';
import { AIDriver } from './ai.js';
import { lightFor, hasLight } from './street.js';
import { RACES, RIVALS, RIVAL_COLORS, TURFS, REP_CALL, writeSave } from './data.js';
import { winCount, raceUnlocked, nextGoal, tonight, cutsFound } from './career.js';
import { spawnPlayer, spawnRival, dropRacer, endSession, drive, dress, playerInput } from './drive.js';

import { camRig } from './camera.js';
import { startRace } from './race.js';
import { beaconShader } from './shaders.js';


const DIRS = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0], NE: [Math.SQRT1_2, Math.SQRT1_2] };
const markerGeo = new THREE.CylinderGeometry(2.4, 2.4, 70, 20, 1, true).translate(0, 35, 0);
const fields = new Map();
const field = (id) => { let f = fields.get(id); if (!f) fields.set(id, (f = G.world.city.graph.distField(id))); return f; };
const cityOf = () => G.world.city;
export const startSpot = (race) => { const n = cityOf().graph.node(race.start.node[0], race.start.node[1]), [dx, dz] = DIRS[race.start.dir]; return { x: n.x - dx * 16 + dz * 3.4, z: n.z - dz * 16 - dx * 3.4, yaw: Math.atan2(dx, dz) }; };

export function startFree(at, opts = {}) {
  endSession(); const W = G.world, save = G.save; W.go('city'); fields.clear(); W.city.setRamps(true); const fresh = !save.taught.done, sp = at || (fresh ? { x: 5 * B + 3.2, z: 1.3 * B, yaw: Math.PI } : { x: 6 * B + 3.2, z: 2 * B + 30, yaw: 0 }), nt = tonight(save.nights); W.wx.set(nt.sky, nt.hour, true); W.wx.drift = !fresh;
  const me = spawnPlayer(sp.x, sp.z, sp.yaw), s = G.session = { mode: 'free', me, player: me.car, racers: [me], drivers: [me], cops: true, roam: [], parked: [], t: 0, drift: 0, roll: 0, rollT: 0, rollRep: {}, routeT: 0, route: null, dark: false, coach: fresh ? 0 : -1, coachT: 0, name: 'Free drive', runT: 0, off: {} };
  s.offence = (kind, k, n = 1) => offence(s, kind, k, n); s.slid = (t) => { const v = earn(s, t * 6); G.hud.pop(`Slide ${t.toFixed(1)} s`, '#fff', '+' + v); G.police.provoke(0.3, me.car); }; s.close = () => { G.hud.pop('Close', '#fff', '+' + earn(s, 6)); G.police.provoke(0.1, me.car); };
  s.end = () => { settle(s); for (const p of s.parked) { dropRacer(p.racer); G.scene.remove(p.marker); p.marker.material.dispose(); } G.scene.remove(...(s.officers || [])); };
  for (const race of RACES) if (race.host && raceUnlocked(save, race)) park(s, race);
  pickGoal(s);
  if (!fresh) { const pool = Object.keys(RIVALS).filter((id) => id !== 'sable' && !s.parked.some((p) => p.race.host === id && !p.won)).sort(() => Math.random() - 0.5).slice(0, 3); for (const id of pool) { const r = spawnRival(id, 0, 0, 0); r.ai = new AIDriver(r.car, { ...RIVALS[id], aggro: 0.2 }, W.city.graph); roamTo(s, r); r.roam = true; s.roam.push(r); s.racers.push(r); } }
  W.traffic.setVisible(true); W.traffic.spawnAround(sp.x, sp.z, 60, 400); W.street.reset(sp.x, sp.z); G.police.start(fresh ? 1 : 3, sp.x, sp.z); G.police.grace = fresh ? 25 : 4; camRig.reset(me.car); camRig.mode = save.opts.cam || 0; G.setState('drive');
  if (opts.chase) { G.police._add(sp.x, sp.z, 70, 160); G.police.grace = 0; G.police.begin(2.2, me.car); G.hud.banner('Someone called it in', '', 2.6); }
}
function park(s, race) {
  const rv = RIVALS[race.host], g = startSpot(race), r = spawnRival(race.host, g.x, g.z, g.yaw); r.car.frozen = true; const boss = race.duel || race.id === 'crown', won = !!G.save.wins[race.id], color = won ? '#8a93a3' : RIVAL_COLORS[race.host];
  const mk = new THREE.Mesh(markerGeo, new THREE.ShaderMaterial({ ...beaconShader, uniforms: { uTime: cityOf().timeUniform, uColor: { value: new THREE.Color(color) }, uAlpha: { value: won ? 0.3 : 0.8 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); mk.position.set(g.x, cityOf().groundAt(g.x, g.z, 0), g.z); G.scene.add(mk); r.model.root.visible = false;
  s.parked.push({ race, racer: r, x: g.x, z: g.z, marker: mk, boss, won, color, name: rv.short });
}
function roamTo(s, r) { const P = s.player.pos; G.police._place(r.ghostU || (r.ghostU = { car: r.car, ai: r.ai }), P.x, P.z, 110, 330); r.goal = r.ghostU.goal; r.ai.field = field(r.goal); }
function pickGoal(s) { const g = nextGoal(G.save, s.player.pos, startSpot); s.goal = g ? s.parked.find((p) => p.race === g) || null : null; }

// ---------- rep: what the streets think of you. You hold it while they chase you, it lands when they are gone ----------
function earn(s, v, x = s.player.pos.x, z = s.player.pos.z) { v = Math.round(v * (1 + 0.5 * Math.floor(G.police.heat))); s.roll += v; s.rollT = 2.6; const t = turfOf(x, z); s.rollRep[t] = (s.rollRep[t] || 0) + v; return v; }
function bank(s, k = 1) { if (!s.roll) return; for (const [t, v] of Object.entries(s.rollRep)) addRep(s, t, Math.round(v * k)); s.roll = 0; s.rollRep = {}; writeSave(G.save); }
function settle(s) { if (G.police.state === 'calm') bank(s); s.roll = 0; s.rollRep = {}; writeSave(G.save); }
function addRep(s, t, v) {
  const save = G.save, was = save.rep[t] || 0, boss = TURFS[t].boss; save.rep[t] = was + v; if (was >= REP_CALL || save.rep[t] < REP_CALL || save.wins['duel_' + boss] || save.called[boss]) return; save.called[boss] = true; const rv = RIVALS[boss], race = RACES.find((r) => r.duel === boss);
  if (G.session === s && !s.parked.some((p) => p.race === race)) { G.hud.banner(rv.name, 'wants to race you', 3.4); G.hud.say(rv.short, rv.call, RIVAL_COLORS[boss]); G.audio.play('unlock'); park(s, race); pickGoal(s); }
}
function offence(s, kind, k, n) { const p = G.police, P = s.player; if (kind === 'cop') { p.begin(p.heat + 0.25 + k * 0.02, P); return; } if (kind === 'smash') earn(s, 2 * n); p.provoke(k, P); }

// ---------- red lights ----------
function lightsRun(s) { const P = s.player, i = Math.round(P.pos.x / B), j = Math.round(P.pos.z / B), dx = P.pos.x - i * B, dz = P.pos.z - j * B, inside = Math.abs(dx) < RW && Math.abs(dz) < RW; if (!inside) { s.inJ = null; return; } const k = i + ',' + j; if (s.inJ === k) return; s.inJ = k; if (!hasLight(i, j) || P.speed < 8) return; const ns = Math.abs(P.vel.z) > Math.abs(P.vel.x); if (lightFor(i, j, ns, G.world.street.t) === 0) { const was = G.police.state; G.police.provoke(0.5, P); if (was === 'calm' && G.police.state === 'chase') s.why = 'Red light'; } }

// ---------- back roads and jumps: finding them pays, and they stay on your map ----------
function cuts(s) {
  const P = s.player, save = G.save, c0 = s.cut; if (c0) { const c = c0.c, a = c.alongX ? P.pos.x : P.pos.z; if (P.pos.x >= c.x0 && P.pos.x <= c.x1 && P.pos.z >= c.z0 && P.pos.z <= c.z1) return; s.cut = null; if (Math.abs(a - c0.from) < (c.alongX ? c.x1 - c.x0 : c.z1 - c.z0) * 0.8) return; if (!save.cuts[c.id]) { save.cuts[c.id] = 1; const n = cutsFound(save), all = cityOf().cuts.length; earn(s, 40); writeSave(save); G.audio.play('checkpoint'); G.hud.pop(c.name, '#fff', `${n} of ${all}`); } P.nitro = Math.min(1, P.nitro + 0.08); return; }
  for (const c of cityOf().cuts) if (P.pos.x > c.x0 && P.pos.x < c.x1 && P.pos.z > c.z0 && P.pos.z < c.z1) { s.cut = { c, from: c.alongX ? P.pos.x : P.pos.z }; return; }
}
function landed(s) {
  const P = s.player, save = G.save, t = P.ev.landed; P.ev.landed = 0; G.audio.play('land', Math.min(1, (P.ev.landImpact || 5) / 14)); camRig.shake = Math.max(camRig.shake, Math.min(0.8, (P.ev.landImpact || 0) * 0.05)); if (t < 0.6) return; const d = Math.round(P.ev.landedDist); let k = -1, bd = 14; cityOf().ramps.forEach((r, i) => { const q = Math.hypot(r.x - P.airStart.x, r.z - P.airStart.z); if (q < bd) { bd = q; k = i; } });
  const rec = k >= 0 && d >= 12 && d > (save.jumps[k] || 0); if (rec) { save.jumps[k] = d; writeSave(save); } G.hud.pop(rec ? 'Best jump here' : 'Air', '#fff', `${d} m  +${earn(s, 6 + t * 12 + (rec ? 25 : 0))}`); P.nitro = Math.min(1, P.nitro + Math.min(0.3, t * 0.12)); G.police.provoke(0.3, P); if (t > 1.25 && G.police.state !== 'chase') G.queueEpic({ title: 'AIRTIME', subtitle: `${d} m, ${regionName(P.pos.x, P.pos.z)}`, accent: '#e8912a', slowmo: 0.35, lastSeconds: Math.min(4, t + 1.4), cooldown: 60 }, 0.45);
}

// ---------- dares: first one to the light ----------
function startDare(s, r) { const P = s.player, g = cityOf().graph, f = field(g.nearestNode(P.pos.x, P.pos.z)), vx = Math.sin(P.yaw), vz = Math.cos(P.yaw), c = g.nodes.filter((n) => n.j >= 0 && f[n.id] > 420 && f[n.id] < 720).map((n) => ({ n, k: ((n.x - P.pos.x) * vx + (n.z - P.pos.z) * vz) / Math.hypot(n.x - P.pos.x, n.z - P.pos.z) + Math.random() * 0.4 })).sort((a, b) => b.k - a.k)[0]; if (!c) return; s.dare = { r, node: c.n.id, t: 0, x: c.n.x, z: c.n.z }; r.ai.field = field(c.n.id); r.ai.skill = r.rival.skill; r.car.nitro = 0.6; G.hud.say(r.rival.short, 'First to the light.', r.color); G.audio.play('go'); s.routeT = 0; }
function dareTick(s, dt) {
  const d = s.dare; if (!d) return; d.t += dt; const P = s.player, me = Math.hypot(P.pos.x - d.x, P.pos.z - d.z), it = Math.hypot(d.r.car.pos.x - d.x, d.r.car.pos.z - d.z); if (me > 15 && it > 15 && d.t < 80) return; const id = d.r.rival.id, m = (G.save.record[id] = G.save.record[id] || { w: 0, l: 0 });
  if (me <= 15) { m.w++; G.hud.pop('You were first', '#e8912a', '+' + earn(s, 70)); G.audio.play('lap'); if (d.r.rival.passed) G.hud.say(d.r.rival.short, d.r.rival.passed, d.r.color); } else { m.l++; G.hud.pop(d.r.rival.short + ' was first', '#fff'); G.audio.play('back'); } d.r.dareCd = 25; s.dare = null; s.routeT = 0; writeSave(G.save);
}

// ---------- first drive: one line at a time, gone once you have done it ----------
const COACH = [{ key: ['W', 'RT'], text: 'Drive', done: (P) => P.speed > 12 }, { key: ['Space', 'X'], text: 'Slide', done: (P, s) => s.drift > 0.5, wait: 14 }, { key: ['Shift', 'A'], text: 'Nitro', done: (P) => P.nitroOn, wait: 12 }, { key: ['M', 'D-pad up'], text: 'Next song', wait: 5 }];
function coach(s, dt) { if (s.coach < 0) return null; const c = COACH[s.coach]; if (!c) { s.coach = -1; G.save.taught.done = true; writeSave(G.save); return null; } s.coachT += dt; if ((c.done && s.coachT > 0.9 && c.done(s.player, s)) || (c.wait && s.coachT > c.wait)) { s.coach++; s.coachT = -0.6; return null; } return s.coachT < 0 ? null : { key: c.key[G.input.lastDevice === 'pad' ? 1 : 0], text: c.text }; }

function computeRoute(pos, target) { const g = cityOf().graph, f = field(target), q = g.nearestOnRoad(pos.x, pos.z), way = (id) => Math.hypot(g.nodes[id].x - q.x, g.nodes[id].z - q.z) + f[id]; let cur = way(q.a) < way(q.b) ? q.a : q.b; const pts = [[pos.x, pos.z], [q.x, q.z]]; let n = 0; while (cur >= 0 && n++ < 40) { pts.push([g.nodes[cur].x, g.nodes[cur].z]); if (cur === target) break; let nx = -1, nv = 1e12; for (const e of g.adj[cur]) if (e.d + f[e.to] < nv) { nv = e.d + f[e.to]; nx = e.to; } cur = nx; } return pts; }

export function updateFree(dt) {
  const s = G.session, me = s.me, P = me.car, W = G.world, pol = G.police, inp = G.input, save = G.save; s.t += dt; if (s.arrest) return arrest(s, dt);
  let pin = playerInput(); const chase = pol.state === 'chase';
  // over the edge of the city: back on the nearest road without being asked
  { const q = P.pos, out = q.x < -15 || q.x > DOCK_X + 6 || q.z > N * B + 15 || q.z < HWY_Z - HW - 8; s.outT = out && P.grounded ? (s.outT || 0) + dt : out && q.y < -1 ? 9 : 0; if (s.outT > 1.1 || (inp.reset && !chase)) { s.outT = 0; const r = W.city.graph.nearestOnRoad(q.x, q.z); let yaw = Math.atan2(r.ax, r.az), k = 1; if (Math.cos(yaw - P.yaw) < 0) { yaw += Math.PI; k = -1; } P.place(r.x - r.az * 3.2 * k, r.z + r.ax * 3.2 * k, yaw, W.city); camRig.reset(P); me.trails.forEach((t) => t.reset()); } }
  if (inp.flash) { if (chase) { s.dark = !s.dark; G.audio.play('shift'); } else if (!s.prompt || !s.prompt.act) { s.flashT = 0.5; G.audio.horn(me); } } if (s.dark && !chase) s.dark = false; s.flashT = (s.flashT || 0) - dt;
  if (inp.horn) G.audio.horn(me);
  for (const r of s.roam) {
    const dare = s.dare && s.dare.r === r; r.dareCd = (r.dareCd || 0) - dt; const g = W.city.graph.nodes[r.goal]; if (!dare && (r.was || Math.hypot(g.x - r.car.pos.x, g.z - r.car.pos.z) < 30)) { r.was = false; r.goal = pol._randomGoal(); r.ai.field = field(r.goal); } if (dare) r.was = true; if (!dare && r.car.pos.distanceTo(P.pos) > 480) roamTo(s, r);
    r.input = r.ai.update(dt, { player: dare ? P : null, traffic: W.traffic, gapToPlayer: 0, band: 0.08, playerNitro: P.nitroOn }); if (!dare) { r.input.nitro = false; if (r.car.speed > 21) r.input.throttle = 0; } if (r.ai.respawn) { r.ai.respawn = false; roamTo(s, r); }
  }
  pol.fogK = 1 / Math.sqrt(W.wx.fog); pol.update(dt, P, s.dark, W.traffic); drive(dt, pin); lightsRun(s); cuts(s); if (P.ev.landed > 0) landed(s);
  if (s.bigHit > 27 && !chase) G.queueEpic({ title: 'WRECKED', subtitle: `${Math.round(s.bigHit * 3.6)} km/h, ${regionName(P.pos.x, P.pos.z)}`, accent: '#e8912a', slowmo: 0.35, lastSeconds: 2.6, cooldown: 90 }, 0.7);
  if (chase) s.runT += dt;
  for (const e of pol.ev.splice(0)) {
    if (e === 'spotted') { s.runT = 0; s.top = 0; G.audio.play('spotted'); G.hud.banner('Police', s.why || (P.speed > 37 ? 'Speeding' : 'Dangerous driving'), 1.8); s.why = null; s.dare = null; s.routeT = 0; }
    else if (e === 'lost') { const h = Math.floor(pol.finalHeat); save.escapes++; earn(s, 20 * h); const v = s.roll; bank(s, 1 + 0.25 * h); G.hud.banner('You lost them', v ? '+' + Math.round(v * (1 + 0.25 * h)) + ' rep' : '', 2.8); G.audio.play('lap'); }
    else if (e === 'busted') { beginArrest(s); return; }
    else if (e === 'block') { G.hud.pop('Roadblock ahead', '#fff'); G.audio.play('spotted', 0.5); } else if (e === 'heli') { G.hud.banner('Helicopter', 'Stay out of the light', 2.4); } else if (e === 'spikes') { G.hud.pop('Flat tyre', '#fff'); G.audio.play('crash', 0.5); }
  }
  s.top = Math.max(s.top || 0, pol.heat); if (chase && pol.seen && P.speed > 15) { s.roll += dt * 3 * Math.floor(pol.heat); } if (!chase) { s.rollT -= dt; if (s.rollT < 0 && s.roll > 0) bank(s); } dareTick(s, dt);
  // ---- who is waiting here ----
  s.prompt = null; const L = inp.lastDevice === 'pad' ? 'Y' : 'E';
  for (const p of s.parked) { const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z), v = d < 320; p.racer.model.root.visible = v; if (v) p.racer.car.syncModel(dt, W.city); if (d < 20) { if (chase) { s.prompt = { text: 'Lose the police first' }; continue; } s.prompt = { key: L, text: `Race ${p.name}`, sub: p.race.name, act: true }; if (inp.act) { G.audio.play('ok'); const race = p.race; G.fade(() => startRace({ map: 'city', route: 0, rev: false, laps: race.laps || 1, field: 0, level: 1, sky: 'track', crew: race })); return; } } }
  if (!s.prompt && !chase && !s.dare) for (const r of s.roam) if (r.car.pos.distanceTo(P.pos) < 26 && r.dareCd < 0) { s.prompt = { key: L, text: `Dare ${r.rival.short}`, act: true }; if (inp.act) { startDare(s, r); break; } }
  { const c = coach(s, dt); if (c && !s.prompt) s.prompt = c; }
  W.traffic.update(dt, P.pos.x, P.pos.z); s.routeT -= dt; if (s.routeT <= 0) { s.routeT = 0.3; s.route = s.dare ? computeRoute(P.pos, s.dare.node) : null; }
  const b = G.beacons[0]; b.visible = !!s.dare; if (s.dare) { b.position.set(s.dare.x, W.city.groundAt(s.dare.x, s.dare.z, 0), s.dare.z); b.userData.mat.uniforms.uColor.value.set(s.dare.r.color); b.userData.ring.material.color.set(s.dare.r.color).multiplyScalar(2); }
  for (const r of s.racers) dress(r, dt); for (const u of pol.units) dress(u, dt);
  P.model.setHead(s.flashT > 0 ? 9 : s.dark ? 0.12 : 3.5); P.model.beam.visible = !s.dark && camRig.mode !== 2; for (const r of s.roam) if (r.rival.style === 'dark') { const lit = r.car.pos.distanceTo(P.pos) < 30; r.model.setHead(lit ? 3 : 0.3); r.model.beam.visible = lit; }
}

// ---------- arrested ----------
function officer() {
  const m = (g, c) => new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: c, emissiveIntensity: 0.14 })), o = new THREE.Group(), navy = 0x2b3a5e, leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.86, 0); const q = m(new THREE.CapsuleGeometry(0.085, 0.66, 3, 8).translate(0, -0.42, 0), 0x12161f), f = m(new THREE.BoxGeometry(0.13, 0.09, 0.28).translate(0, -0.82, 0.05), 0x08090b); p.add(q, f); o.add(p); return p; };
  o.legs = [leg(-0.1), leg(0.1)]; o.add(m(new THREE.CapsuleGeometry(0.19, 0.42, 4, 10).scale(1.15, 1, 0.78).translate(0, 1.2, 0), navy), m(new THREE.CylinderGeometry(0.235, 0.235, 0.07, 14).scale(1, 1, 0.8).translate(0, 0.92, 0), 0x08090b), m(new THREE.SphereGeometry(0.115, 14, 10).translate(0, 1.7, 0), 0xc99a78), m(new THREE.CylinderGeometry(0.15, 0.125, 0.08, 16).translate(0, 1.79, 0), navy), m(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 16).translate(0, 1.755, 0.07), 0x08090b), m(new THREE.BoxGeometry(0.3, 0.05, 0.02).translate(0, 1.32, 0.165), 0xc8ccd4));
  const arm = (x, up) => { const p = new THREE.Group(); p.position.set(x, 1.42, 0); p.add(m(new THREE.CapsuleGeometry(0.06, 0.5, 3, 8).translate(0, -0.27, 0), navy), m(new THREE.SphereGeometry(0.055, 8, 6).translate(0, -0.58, 0), 0xc99a78)); p.rotation.x = up; o.add(p); return p; }; o.arms = [arm(-0.27, 0), arm(0.27, -1.35)];
  const t = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.4, 16, 1, true).translate(0, -1.7, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a2a26, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); t.position.set(0.27, 1.36, 0.6); t.layers.set(1); o.add(t); return o;
}
function beginArrest(s) {
  const P = s.player, U = G.police.units.slice().sort((a, b) => a.car.pos.distanceToSquared(P.pos) - b.car.pos.distanceToSquared(P.pos)); s.arrest = { t: 0, units: U, heat: Math.floor(G.police.finalHeat), run: s.runT, lost: Math.round(s.roll) }; s.roll = 0; s.rollRep = {}; G.save.busts = (G.save.busts || 0) + 1; writeSave(G.save); P.frozen = true; P.vel.set(0, 0, 0); for (const u of U) { u.input = null; } G.audio.play('lose'); G.audio.arrest(); s.prompt = null; s.dark = false; P.model.setHead(1.2);
  s.officers = [0, 1].map((k) => { const o = officer(), u = U[k] || U[0], a = P.yaw + (k ? -1 : 1) * Math.PI / 2; o.from = new THREE.Vector3(u.car.pos.x + Math.cos(u.car.yaw) * 1.4, 0, u.car.pos.z - Math.sin(u.car.yaw) * 1.4); o.to = new THREE.Vector3(P.pos.x + Math.sin(a) * 1.9 + Math.sin(P.yaw) * 0.3, 0, P.pos.z + Math.cos(a) * 1.9 + Math.cos(P.yaw) * 0.3); if (o.from.distanceTo(o.to) < 2.2) o.from.lerp(P.pos, -1.4); G.scene.add(o); return o; });
}
/** from in front of the car, low, with their lights behind it. On whichever side is open */
export function arrestCam() {
  const s = G.session, A = s.arrest, P = s.player, city = cityOf(), cam = G.camera, k = Math.min(1, A.t / 7), pos = (sd, V) => { const a = P.yaw + sd * (0.62 - k * 0.3), r = 7.4 + k * 0.8; return V.set(P.pos.x + Math.sin(a) * r, P.pos.y + 1.25 + k * 0.9, P.pos.z + Math.cos(a) * r); };
  if (!A.side) { let best = -1; for (const sd of [1, -1, 5, -5]) { pos(sd, tv); let q = 0; for (let i = 1; i <= 8; i++) if (!city.pointBlocked(P.pos.x + (tv.x - P.pos.x) * i / 7, P.pos.z + (tv.z - P.pos.z) * i / 7, P.pos.y + 1.5)) q++; for (const u of A.units) if (Math.hypot(u.car.pos.x - tv.x, u.car.pos.z - tv.z) < 3.6) q -= 4; if (q > best) { best = q; A.side = sd; } } }
  pos(A.side, cam.position); cam.lookAt(P.pos.x, P.pos.y + 0.95, P.pos.z); cam.fov = 42; cam.updateProjectionMatrix();
}
const tv = new THREE.Vector3();
function arrest(s, dt) {
  const A = s.arrest, P = s.player, city = cityOf(); A.t += dt; G.police.t += dt; for (const u of A.units) { u.car.vel.multiplyScalar(1 - Math.min(1, dt * 5)); G.police._lights(u, true); u.car.input = { throttle: 0, brake: 1, steer: 0 }; u.car.brakeLight = true; u.car.syncModel(dt, city); } P.syncModel(dt, city);
  s.officers.forEach((o, k) => { const t = clamp((A.t - 0.5 - k * 0.3) / 2.6, 0, 1), w = t > 0 && t < 1 ? 1 : 0; o.position.lerpVectors(o.from, o.to, t); o.position.y = city.groundAt(o.position.x, o.position.z, P.pos.y + 0.5); const tx = t < 1 ? o.to.x : P.pos.x, tz = t < 1 ? o.to.z : P.pos.z; o.rotation.y = Math.atan2(tx - o.position.x, tz - o.position.z); const q = Math.sin(A.t * 8 + k); o.legs[0].rotation.x = q * 0.55 * w; o.legs[1].rotation.x = -q * 0.55 * w; o.arms[0].rotation.x = -q * 0.4 * w; o.position.y += Math.abs(q) * 0.03 * w; o.arms[1].rotation.x = -1.35 + Math.sin(A.t * 1.3 + k) * 0.06; });
  G.world.traffic.update(dt, P.pos.x, P.pos.z); if ((A.t > 1.2 && (G.input.ok || G.input.back)) || A.t > 7.5) { if (!A.out) { A.out = true; G.fade(() => { endSession(); G.setState('home'); }); } }
}

export function freeHud() {
  const s = G.session, P = s.player, pol = G.police, chase = pol.state === 'chase', st = { mode: 'free', region: regionName(P.pos.x, P.pos.z), prompt: s.prompt, roll: Math.round(s.roll), cuts: cityOf().cuts, found: G.save.cuts, parked: s.parked, goal: s.dare || (chase ? null : s.goal), goalColor: s.dare ? s.dare.r.color : s.goal && s.goal.color, route: s.route, racers: s.racers, units: pol.units, chase, dark: s.dark, arrest: s.arrest };
  if (chase) { const u = pol.nearest || pol.units[0]; st.heat = pol.heat; st.seen = pol.seen; st.hide = pol.hide; st.bust = pol.bust; st.near = pol.near; if (u) st.bear = Math.atan2(u.car.pos.x - P.pos.x, u.car.pos.z - P.pos.z) - Math.atan2(-G.camera.matrixWorld.elements[8], -G.camera.matrixWorld.elements[10]); if (pol.heli && pol.heli.on) st.heli = pol.heli; }
  else { let d = 1e9; for (const u of pol.units) d = Math.min(d, u.car.pos.distanceTo(P.pos)); if (d < 150) st.patrol = d; }
  if (s.dare) st.dare = s.dare; return st;
}
