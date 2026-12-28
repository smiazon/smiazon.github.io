// NIGHTLINE: a race. Any map, any route, 4 to 12 cars, five red lights, laps, sectors, a flag.
import * as THREE from 'three';
import { G, clamp, fmt, ORD } from './g.js';
import { TRACKS, TRACK_IDS } from './tracks.js';
import { trackRoute } from './track.js';
import { CITY_ROUTES, cityRoute, crewRoute, wayRoute } from './cityroutes.js';
import { PathDriver } from './racer.js';
import { shore } from './net.js';
import { RIVALS, RIVAL_COLORS, GRID_ORDER, LEVELS, FIELDS, WEATHER, TURFS, REP_CALL, writeSave } from './data.js';
import { rivalSkill, rivalLine, settleRace, tonight } from './career.js';
import { makeRacer, spawnPlayer, spawnRival, endSession, drive, dress, playerInput } from './drive.js';
import { camRig } from './camera.js';
import { freshStats, settleTour, stopOf, goalsOf, goalDone, along, goalText, stampsAt } from './tour.js';
import { SKIES } from './weather.js';
import { scatter, guide, bend } from './scatter.js';
import { WAYS, wayOf } from './portplay.js';

export const MAPS = [{ id: 'city', name: 'Port Halcyon', place: 'The city, streets closed off' }, ...TRACK_IDS.map((id) => ({ id, name: TRACKS[id].name, place: TRACKS[id].place }))];
const cache = new Map();
/** the line a race follows */
export function routeOf(c) {
  const key = c.crew ? 'crew.' + c.crew.id : `${c.map}.${c.map === 'city' ? c.route : 0}.${c.rev ? 1 : 0}`; let R = cache.get(key); if (R) return R;
  if (c.map === 'city' || c.crew) return G.world.peek(c.crew ? 'port' : 'city', () => { R = townRoute(c); gripOn(R); cache.set(key, R); return R; });
  R = trackRoute(c.map, c.rev); cache.set(key, R); return R;
}
function townRoute(c) {
  if (c.crew) return WAYS[c.crew.id] ? wayRoute(G.world.city.graph, wayOf(c.crew)) : crewRoute(G.world.city.graph, c.crew);
  const q = CITY_ROUTES[c.route]; return q.way ? wayRoute(G.world.city.graph, q, c.rev) : cityRoute(q.n, q.closed, q.start, c.rev);
}
/** what the road gives, metre by metre */
function gripOn(R) { const car = { pos: { x: 0, y: 0, z: 0 } }; R.gk = new Float32Array(R.n); for (let i = 0; i < R.n; i++) { car.pos.x = R.x[i]; car.pos.y = R.y[i]; car.pos.z = R.z[i]; const t = G.world.track; G.world.track = null; G.world.under(car); G.world.track = t; R.gk[i] = car.ground; } return R; }
export const timeKey = (c) => (c.crew ? 'port.' + c.crew.id : `${c.map === 'city' ? CITY_ROUTES[c.route].id : c.map}.${c.rev ? 'r' : 'f'}`);
export const raceName = (c) => (c.crew ? c.crew.name : c.map === 'city' ? CITY_ROUTES[c.route].name : TRACKS[c.map].name);
export const isLoop = (c) => (c.crew ? wayOf(c.crew).closed : c.map === 'city' ? CITY_ROUTES[c.route].closed : true);

export function startRace(cfg) {
  endSession(); const W = G.world, save = G.save, crew = cfg.crew || null; if (crew) cfg = { ...cfg, map: 'port' }; W.go(cfg.map); if (cfg.map !== 'city' && cfg.rev && !crew) W.go(cfg.map, true);
  const R = routeOf(cfg), T = W.track && W.track.T, loop = R.closed, laps = loop ? (crew ? crew.laps || 1 : cfg.laps) : 1;
  const nt = crew ? raceNight(crew, tonight(save.nights)) : { sky: cfg.sky === 'track' ? (T ? T.sky : 'drizzle') : cfg.sky, hour: T ? T.hour : ['dusk', 'midnight', 'late'][cfg.route % 3] };
  if (cfg.hour) nt.hour = cfg.hour; const tour = cfg.tour ? stopOf(cfg.tour) : null, dawn = nt.hour === 'dawn'; W.sky.material.uniforms.uSun.value = dawn ? 0.75 : 0;
  W.wx.drift = false; W.wx.set(nt.sky, nt.hour, true, T ? (dawn ? { ...SKIES.dawn, far: T.mood.far, disc: 0 } : T.mood) : null); W.city.setRamps(false); const wet = WEATHER[nt.sky].wet;
  const cast = tour ? [tour.host, ...GRID_ORDER.filter((q) => q !== tour.host)] : GRID_ORDER, ids = crew ? crew.rivals : cast.slice(0, (loop ? FIELDS[cfg.field] : Math.min(8, FIELDS[cfg.field])) - 1), n = ids.length + 1, level = LEVELS[cfg.level ?? 1];
  // in the streets there is no grid: everybody comes from somewhere else. The same places when you race again
  if (cfg.map === 'city' || crew) cfg = { ...cfg, seed: cfg.seed ?? (Math.random() * 2 ** 31) | 0 }; const M = !W.track ? scatter(W.city, R, n, cfg.seed) : null;
  // checkpoints behind the place where everybody comes together do not count
  if (M && !loop) { const g = R.gates.filter((q) => q.s > M.s + 40); if (g.length) R.gates = g; }
  // you start in the back half: overtaking is the fun of it
  const mySlot = n <= 2 ? n - 1 : Math.floor(n * 0.62), racers = []; let k = 0;
  const pose = (q) => { const p = loop ? R.at(-(9 + q * 8), (q % 2 ? -1 : 1) * R.w[0] * 0.21) : R.at((n - q) * 8, (q % 2 ? -1 : 1) * R.w[0] * 0.21); return p; };
  for (let q = 0; q < n; q++) {
    const p = M ? M.spots[q] : pose(q); if (q === mySlot) { const r = spawnPlayer(p.x, p.z, p.yaw, p.y + 1.2); racers.push(r); r.slot = q; continue; }
    const id = ids[k++], r = spawnRival(id, p.x, p.z, p.yaw, p.y + 1.2), rv = RIVALS[id]; r.slot = q; r.car.wetGrip = 1 - 0.13 * wet;
    const pace = crew ? 0.97 * rivalSkill(save, crew, id) : level.pace * (0.95 + rv.skill * 0.055) * (tour && id === tour.host ? 1.012 : 1); r.ai = new PathDriver(r.car, R, rv, pace, wet); if (M) r.pace = pace; racers.push(r);
  }
  if (M) for (const r of racers) { const q = M.spots[r.slot]; r.sc = { R: q.R, sJ: q.len, ai: r.ai ? new PathDriver(r.car, gripOn(q.R), r.rival, r.pace, wet) : null, s: 0, f: {}, left: q.len }; }
  const me = racers.find((r) => r.isPlayer); for (const r of racers) { r.car.frozen = true; r.f = {}; r.hint = -1; r.last = null; r.prog = 0; r.lap = 0; r.laps = []; r.t0 = 0; r.best = null; r.s = 0; r.d = 0; r.gi = 0; r.on = !M; if (!r.sc) place(r, R); else { r.f = { i: M.i, s: M.s, d: 0, far: 0 }; r.prog = M.rel - r.sc.left; r.s = -1e9; } }
  const key = timeKey(cfg), rec = save.times[key] || {};
  const s = G.session = { mode: 'race', cfg, crew, R, laps, racers, drivers: racers, me, player: me.car, t: 0, time: 0, phase: 'intro', pt: 0, lit: 0, hold: 0.5 + Math.random() * 1.1, order: 0, drift: 0, wrong: 0, key, rec, band: crew ? [0.05, 0.045, 0.04, 0.03, 0.025][crew.tier] : level.band, name: raceName(cfg), talkT: 6, sec: [], secBest: rec.sec || [], secT: 0, missed: false, lastPos: me.slot + 1, meet: M, run0: 0, guideT: 0 };
  if (M) { s.guide = guide(W.city.graph, M, me.car.pos); s.shots = sweep(s); s.lastPos = 1; } s.introLen = M ? s.shots.length * 0.95 + 1.9 : 3.4; order(s); s.lastPos = me.pos; s.end = () => W.city.setRamps(true);
  if (!W.track) { const p = M || pose(0); W.traffic.few = crew ? 0.7 : 0.4; W.traffic.keepClear = { x: p.x, z: p.z }; W.traffic.setVisible(true); W.traffic.spawnAround(p.x, p.z, 150, 460); if (M) for (const c of W.traffic.cars) for (let k = 0; k < 9 && c.mode !== 'off' && c.mode !== 'away' && M.spots.some((q) => (q.x - c.pos.x) ** 2 + (q.z - c.pos.z) ** 2 < 900); k++) { if (k < 8) W.traffic._respawn(c, p.x, p.z, 150, 460, true); else { c.mode = 'away'; c.wait = 6; c.pos.y = -80; c.vis.copy(c.pos); c.vel.set(0, 0, 0); } } W.street.reset(p.x, p.z); } else W.track.setLights(0);
  s.end = () => { W.city.setRamps(true); G.beacons[0].visible = false; }; camRig.reset(me.car); camRig.mode = save.opts.cam || 0; G.setState('drive'); if (crew && crew.host) G.hud.say(RIVALS[crew.host].short, rivalLine(save, crew.host), RIVAL_COLORS[crew.host]); else if (crew) G.hud.banner(fmt(crew.target), 'Time to beat'); else if (tour) G.hud.say(RIVALS[tour.host].short, stampsAt(save, tour.id).some(Boolean) ? RIVALS[tour.host].again : RIVALS[tour.host].meet, RIVAL_COLORS[tour.host]);
  s.st = freshStats(); s.tour = tour; s.goals = goalsOf(cfg); s.goalWas = s.goals && s.goals.map(() => false); s.close = () => { s.st.close++; G.hud.pop('Close', '#fff'); }; s.slid = (t) => G.hud.pop(`Slide ${t.toFixed(1)} s`, '#fff');
}
/** a couple of races always have their own weather */
export function raceNight(r, n) { return r.id === 'crown' ? { sky: 'rain', hour: 'midnight' } : n; }

/** where a car is on the route, and how far it has come */
function place(r, R) {
  if (r.sc) { r.prog = r.gone = G.session ? G.session.meet.rel - r.sc.left : r.prog; r.s = -1e9; return; }
  const c = r.car, f = R.find(c.pos.x, c.pos.z, r.ai ? r.ai.hint : r.hint, r.f, 12); if (f.far > 30) R.find(c.pos.x, c.pos.z, -1, f); r.hint = f.i;
  if (r.isPlayer && R.gates.length) { // in the city you could cut a block: corners have to be driven, in order
    const g = R.gates, g1 = g[r.gi], lo = r.gi ? g[r.gi - 1].s : -1e9; let s = f.s; if (R.closed && r.gi === 0 && s > R.L / 2) s -= R.L; r.over = s - g1.s; r.prog = r.lap * R.L + clamp(s, lo, g1.s); r.s = f.s; r.d = f.d; r.last = f.s; return;
  }
  if (R.closed) { if (r.last === null) r.prog = f.s > R.L / 2 ? f.s - R.L : f.s; else { let ds = f.s - r.last; if (ds > R.L / 2) ds -= R.L; else if (ds < -R.L / 2) ds += R.L; if (Math.abs(ds) < 90) r.prog += ds; } } else r.prog = f.s;
  r.last = r.s = f.s; r.d = f.d;
}
function order(s) { const o = s.sorted || (s.sorted = s.racers.slice()); o.sort((a, b) => (a.fin ? a.place : 99) - (b.fin ? b.place : 99) || b.prog - a.prog || a.slot - b.slot); o.forEach((r, i) => (r.pos = i + 1)); }

function lapDone(s, r) {
  const t = s.time - r.t0; r.laps.push(t); r.t0 = s.time; r.lap++; if (!r.best || t < r.best) r.best = t; const end = r.lap >= s.laps;
  if (r === s.me) { closeSector(s); if (s.R.closed) s.st.best = r.best; if (r.lap === 1 && r.pos === 1) s.st.lead = 1; if (s.R.closed) { const was = s.rec.lap; if (!was || t < was) { s.rec.lap = t; s.newLap = true; } s.lapNote = { t, d: was ? t - was : null, at: s.time }; if (!end) { G.audio.play('lap'); G.hud.banner(r.lap + 1 === s.laps ? 'Last lap' : `Lap ${r.lap + 1}`, fmt(t) + (was ? `, ${t < was ? '-' : '+'}${Math.abs(t - was).toFixed(2)}` : ''), 1.8); } } }
  if (end) { r.fin = s.time; r.place = ++s.order; if (r === s.me) finish(s); }
}
function closeSector(s) { const t = s.time - s.secT, k = s.sec.length % 3; s.secT = s.time; const b = s.secBest[k]; s.sec.push({ t, d: b ? t - b : null }); if (!b || t < b) s.secBest[k] = t; s.secNote = { k, t, d: b ? t - b : null, at: s.time }; }

export function updateRace(dt, passive) {
  const s = G.session, me = s.me, P = me.car, W = G.world, R = s.R; s.t += dt; let pin = playerInput();
  // ---- lights ----
  if (s.phase === 'intro') { s.pt += dt; if (s.pt > s.introLen || (!passive && s.pt > 0.3 && (G.input.ok || G.input.throttle > 0.5 || G.pilot))) { s.phase = 'lights'; s.pt = -0.7; s.held = pin.throttle > 0.3; camRig.reset(P); } }
  else if (s.phase === 'lights') {
    const was = s.lit; s.pt += dt; s.lit = clamp(Math.floor(s.pt / 0.8) + 1, 0, 5); if (s.lit !== was && s.lit > 0) { G.audio.play('beep'); if (W.track) W.track.setLights(s.lit); }
    if (pin.throttle > 0.4) { if (s.revAt === undefined) s.revAt = s.pt; } else s.revAt = undefined;
    if (s.pt > 4.0 + s.hold) {
      s.phase = 'racing'; s.lit = 0; s.goT = 1; G.audio.play('go'); if (W.track) W.track.setLights(0, true); for (const r of s.racers) { r.car.frozen = false; if (r.ai) r.car.launchT = 0.6 + Math.random() * 0.8; }
      if (s.revAt !== undefined && s.revAt > 3.2) { P.launchT = 1.6; P.nitro = Math.min(1, P.nitro + 0.15); s.st.start = 1; camRig.kick = 5; G.hud.pop('Perfect start', '#ff3d6e'); }
    }
  } else if (s.phase === 'racing') { s.time += dt; if (s.goT > 0) s.goT -= dt; if (s.time > 4 && W.track && s.lit === 0) { s.lit = -1; W.track.setLights(0, false); } }
  else if (s.phase === 'finished') s.time += dt; // the clock runs on for the others
  if (s.phase !== 'racing' && s.phase !== 'finished') { if (s.phase === 'intro') pin = { ...pin, throttle: 0, brake: 0, nitro: false }; for (const r of s.racers) if (r.ai) r.input = { throttle: s.phase === 'lights' && Math.sin(s.t * 3 + r.slot) > 0.3 ? 1 : 0, brake: 0, steer: 0 }; }
  // ---- rivals ----
  const live = s.phase === 'racing' || s.phase === 'finished', traffic = W.track ? null : W.traffic;
  if (s.phase === 'finished') { if (!me.auto) { me.auto = new PathDriver(P, R, RIVALS.nils, 0.6, W.wx.wet); me.auto.hint = me.hint; } pin = me.auto.update(dt, { cars: s.racers, me, player: null, traffic }); pin.nitro = false; if (!R.closed && me.s > R.L - 30) { pin.throttle = 0; pin.brake = 0.5; } }
  const ctx = s.ctx || (s.ctx = { cars: s.racers }); ctx.player = me; ctx.traffic = traffic;
  if (live) for (const r of s.racers) {
    if (!r.ai) continue; if (r.sc) { approach(s, r, dt, traffic); continue; } ctx.me = r; const gap = me.prog - r.prog; ctx.push = clamp(gap * 0.004, -1, 1) * s.band; r.car.boost = 1 + Math.max(0, ctx.push); r.input = r.ai.update(dt, ctx);
    if (r.fin) { r.input.nitro = false; if (!R.closed && r.s > R.L - 40) { r.input.throttle = 0; r.input.brake = r.car.speed > 3 ? 0.6 : 0; } else if (r.car.speed > 30) { r.input.throttle = 0; } r.ai.respawn = false; }
    r.low = !r.fin && r.f && R.y && R.y[r.f.i] - r.car.pos.y > 3 && r.car.grounded ? (r.low || 0) + dt : 0; // fell off the High Road
    if (r.ai.respawn || r.low > 1) { r.ai.respawn = false; r.low = 0; rescue(s, r, R, r.s); }
  }
  // ---- you, off the road ----
  if (me.sc) comeIn(s, dt, live && s.phase === 'racing', passive); else if (live && s.phase === 'racing') {
    const lost = (!W.track && (P.pos.y < -4 || me.f.far > 60 || (R.y && R.y[me.f.i] - P.pos.y > 3 && P.grounded))); s.lostT = lost ? (s.lostT || 0) + dt : 0; if ((!passive && G.input.reset) || s.lostT > 1.5) { s.lostT = 0; const g = R.gates; back(me, R, 0, g.length && me.over > 20 ? g[me.gi].s - 26 : me.s); camRig.reset(P); me.trails.forEach((t) => t.reset()); G.audio.play('shift'); }
    const i = me.f.i, along = P.vel.x * R.tx[i] + P.vel.z * R.tz[i]; s.wrong = P.speed > 9 && along < -P.speed * 0.5 ? s.wrong + dt : 0; s.missed = R.gates.length > 0 && me.over > 42;
  }
  if (W.track) W.track.progress = clamp((s.phase === 'finished' ? s.laps * R.L : me.prog) / (s.laps * R.L), 0, 1);
  drive(dt, pin);
  // ---- places, laps ----
  for (const r of s.racers) {
    place(r, R); if (!live || r.fin || r.sc) continue; if (!r.on && r.prog >= 0) { r.on = true; r.t0 = s.time; if (r === me) { s.secT = s.time; s.run0 = s.time; } } if (!r.on) continue;
    if (r.isPlayer && R.gates.length) { const g = R.gates[r.gi]; if (Math.hypot(P.pos.x - g.x, P.pos.z - g.z) < g.r && (g.s < R.L - 1 || r.f.s < R.L * 0.2 || r.f.s > R.L - 5 || !R.closed)) { if (++r.gi >= R.gates.length) { r.gi = 0; if (!R.closed) r.prog = R.L; lapDone(s, r); } else G.audio.play('checkpoint', 0.5); place(r, R); } }
    else if (r.prog >= (R.closed ? (r.lap + 1) * R.L : R.L - 4)) lapDone(s, r);
  }
  if (s.phase === 'racing') { const w = clamp(me.prog - me.lap * R.L, 0, R.L * 0.999), m = R.marks ? R.marks.sectors : null, k = m ? (w >= m[1] ? 2 : w >= m[0] ? 1 : 0) : Math.floor(w / R.L * 3); if (R.marks && R.marks.trap !== null) { const q = R.marks.trap, was = s.trapW ?? me.s; if (was < q && me.s >= q && me.s - q < 40) trap(s, P.speed); s.trapW = me.s; } goals(s); if (k > s.sec.length % 3 && s.sec.length < me.lap * 3 + k) closeSector(s); }
  order(s);
  if (s.crew && s.phase === 'racing') { s.talkT -= dt; if (me.pos !== s.lastPos && s.talkT < 0) { const o = s.racers.find((r) => !r.isPlayer && r.pos === s.lastPos); if (o && o.rival.pass && o.car.pos.distanceTo(P.pos) < 45) { s.talkT = 11; G.hud.say(o.rival.short, me.pos < s.lastPos ? o.rival.passed : o.rival.pass, o.color); } } }
  if (live && !me.sc && s.phase === 'racing') for (const r of s.racers) if (r !== me) { if (r.pos < me.pos) r.ahead = true; else if (r.ahead && !r.beaten) { r.beaten = true; s.st.passes++; } }
  if (me.sc) s.lastPos = me.pos; else if (s.phase === 'racing' && me.pos !== s.lastPos) { if (me.pos < s.lastPos && s.time > 3) { G.audio.play('place', 0.6); const o = s.racers.find((r) => !r.isPlayer && r.pos === s.lastPos); if (o && o.car.pos.distanceTo(P.pos) < 40 && (o.passCd || 0) < s.time) { o.passCd = s.time + 8; P.nitro = Math.min(1, P.nitro + 0.08); G.hud.pop(`Past ${o.rival.short}`, '#fff'); } } s.lastPos = me.pos; }
  if (P.ev.landed > 0) { G.audio.play('land', Math.min(1, (P.ev.landImpact || 5) / 14)); camRig.shake = Math.max(camRig.shake, Math.min(0.7, (P.ev.landImpact || 0) * 0.05)); P.ev.landed = 0; }
  if (traffic) traffic.update(dt, P.pos.x, P.pos.z);
  for (const r of s.racers) { dress(r, dt); if (r.isPlayer) { r.model.setHead(3.5); if (r.model.beam) r.model.beam.visible = camRig.mode !== 2 || s.phase === 'intro'; } }
  if (W.track) G.cheer = clamp(0.25 + (s.phase === 'finished' ? 0.75 : 0) + (me.lap + 1 === s.laps ? 0.2 : 0), 0, 1);
}
/** a rival on the way to the first checkpoint, on its own road */
function approach(s, r, dt, traffic) {
  const q = r.sc, c = r.car, f = q.R.find(c.pos.x, c.pos.z, q.ai.hint, q.f, 12), own = { car: c, s: f.s, d: f.d }, L = [own]; q.s = f.s; q.left = Math.max(0, q.sJ - f.s);
  for (const o of s.racers) if (o !== r && Math.abs(o.car.pos.x - c.pos.x) < 42 && Math.abs(o.car.pos.z - c.pos.z) < 42) { const g = q.R.find(o.car.pos.x, o.car.pos.z, -1, {}); if (g.far < 13) L.push({ car: o.car, s: g.s, d: g.d }); }
  r.input = q.ai.update(dt, { cars: L, me: own, player: null, traffic, push: 0 }); if (q.ai.respawn) { q.ai.respawn = false; rescue(s, r, q.R, Math.min(q.s, q.sJ - 30)); }
  if (f.s > q.sJ - 1) { r.sc = null; r.ai.hint = r.hint = s.meet.i; r.last = null; }
}
/** you, on the way there: any road you like */
function comeIn(s, dt, live, passive) {
  const me = s.me, P = me.car, W = G.world, M = s.meet, b = G.beacons[0]; s.wrong = 0; s.missed = false; if ((s.guideT -= dt) <= 0) { s.guideT = 0.25; s.guide = guide(W.city.graph, M, P.pos); me.sc.left = s.guide.len; me.sc.s = me.sc.sJ - s.guide.len; } b.visible = true; b.position.set(M.x, W.city.groundAt(M.x, M.z, 0.5), M.z); if (!live) return;
  const wet = P.pos.y < 1 && P.grounded && W.city.gm.road(P.pos.x, P.pos.z) > 1.2 && shore(P.pos.x, P.pos.z) < -1.2; s.lostT = P.pos.y < -4 || wet ? (s.lostT || 0) + dt : 0; if ((!passive && G.input.reset) || s.lostT > 1.2) { s.lostT = 0; const g = s.guide.P, q = W.city.graph.nearestOnRoad(P.pos.x, P.pos.z, P.pos.y), n = g[2] || g[1], yaw = Math.atan2(n[0] - q.x, n[1] - q.z); P.place(q.x, q.z, yaw, W.city, 1.2); P.vel.set(Math.sin(yaw) * 9, 0, Math.cos(yaw) * 9); camRig.reset(P); me.trails.forEach((t) => t.reset()); G.audio.play('shift'); }
  if (Math.hypot(P.pos.x - M.x, P.pos.z - M.z) < 22) { me.sc = null; me.hint = M.i; me.last = null; b.visible = false; G.audio.play('checkpoint'); }
}
/** who to look at before the lights: three of them, from different corners */
function sweep(s) { const o = [], R = s.racers.filter((r) => !r.isPlayer); while (o.length < Math.min(3, R.length)) { let b = null, v = -1; for (const r of R) { if (o.includes(r)) continue; const d = Math.min(400, ...[s.me, ...o].map((q) => Math.hypot(q.car.pos.x - r.car.pos.x, q.car.pos.z - r.car.pos.z))) + (r.rival.id === (s.cfg.tour ? stopOf(s.cfg.tour).host : '') ? 500 : 0); if (d > v) { v = d; b = r; } } o.push(b); } return o; }
/** the board after the fastest stretch, and the best you have ever shown it */
function trap(s, v) { const mph = G.save.opts.units === 'mph', t = Math.round(v * (mph ? 2.237 : 3.6)), was = s.rec.trap || 0, best = v > was && was > 0; s.st.trap = Math.max(s.st.trap, v); if (v > was) s.rec.trap = v; if (G.world.track.trapBoard) G.world.track.trapBoard(String(t)); G.hud.pop('Speed trap', best ? '#ff3d6e' : '#fff', `${t}${best ? ', your best' : ''}`); }
/** a goal is met the moment you meet it */
function goals(s) { if (!s.goals) return; const mph = G.save.opts.units === 'mph'; s.goals.forEach((g, i) => { if (s.goalWas[i] || g.k === 'win' || !goalDone(g, s.st, mph)) return; s.goalWas[i] = true; G.hud.pop(goalText(g, mph), '#ff3d6e', 'Done'); G.audio.play('checkpoint'); }); }
/** put a car back on the road, rolling */
/** a rival that cannot get on: back on the road, and a little further along each time it happens again in the same place */
function rescue(s, r, R, at) { r.resp = (r.resp || 0) + 1; r.again = s.time - (r.respT ?? -99) < 14 ? (r.again || 0) + 1 : 0; r.respT = s.time; back(r, R, 0, at + r.again * 14); }
function back(r, R, d, s = r.s) { const p = R.at(s, d); r.car.place(p.x, p.z, p.yaw, G.world.here, p.y + 1.2); r.car.vel.set(p.tx * 11, 0, p.tz * 11); r.ghost = false; }

function finish(s) {
  const run = s.time - s.run0, me = s.me, save = G.save, c = s.crew; s.phase = 'finished'; s.finT = 0; const R = s.R, total = s.laps * R.L, mine = s.time;
  // everybody still driving is timed by what they have left at the speed they have held
  for (const r of s.racers) r.est = r.fin || mine + Math.max(0.05, total - r.prog) / Math.max(18, (r.prog + 60) / Math.max(1, mine)); const rows = s.racers.slice().sort((a, b) => a.est - b.est);
  const rec = s.rec; rec.sec = s.secBest; const raceKey = R.closed ? 'race' + s.laps : 'lap', was = rec[raceKey]; if (!was || run < was) { rec[raceKey] = run; s.newRace = !!was; } if (!rec.pos || me.place < rec.pos) rec.pos = me.place; save.times[s.key] = rec;
  let won = me.place === 1, res = null; if (c) { const trial = c.type === 'trial', tw = trial && run <= c.target; won = trial ? tw : won; res = settleRace(save, c, { place: trial ? 1 : me.place, time: trial ? run : mine, trialWon: tw }); if (c.turf && (save.rep[c.turf] || 0) >= REP_CALL && !save.wins['duel_' + TURFS[c.turf].boss] && !save.called[TURFS[c.turf].boss]) { save.called[TURFS[c.turf].boss] = true; res.called = TURFS[c.turf].boss; } } else if (won) save.totalWins = (save.totalWins || 0) + 1;
  s.st.win = won ? 1 : 0; const tour = settleTour(save, s.cfg, s.st, save.opts.units === 'mph');
  writeSave(save); s.results = { rows, won, time: s.racers.length === 1 ? run : mine, run, res, was, tour };
  const go = async () => {
    if (won) { await new Promise((q) => setTimeout(q, 450)); if (G.session !== s) return; await G.epic({ title: 'WIN', subtitle: `${s.name}, ${fmt(mine)}`, accent: '#ff3d6e', slowmo: 0.35, lastSeconds: 2.6 }); G.audio.play('win'); } else G.audio.play('lose');
    if (s.tour) G.hud.say(RIVALS[s.tour.host].short, won ? RIVALS[s.tour.host].lose : RIVALS[s.tour.host].win, RIVAL_COLORS[s.tour.host]); if (c && c.host) G.hud.say(RIVALS[c.host].short, won ? RIVALS[c.host].lose : RIVALS[c.host].win, RIVAL_COLORS[c.host]); else G.hud.banner(ORD[me.place], fmt(mine), 2);
    setTimeout(() => { if (G.session === s && G.state === 'drive') G.setState('results'); }, G.fast ? 50 : 1900);
  }; go();
}

/** the shot before the lights: along the grid, low */
const A = new THREE.Vector3();
export function introCam(dt) {
  if (G.session.meet) return streetCam();
  const s = G.session, R = s.R, k = Math.min(1, s.pt / 3.4), e = k * k * (3 - 2 * k), n = s.racers.length, s0 = R.closed ? 14 - e * (n * 8 + 6) * 0.8 : (n * 8 + 16) - e * n * 6.5, p = R.at(s0, R.w[0] * (0.42 - e * 0.1)), cam = G.camera, y = G.world.here.groundAt(p.x, p.z, 5);
  cam.position.set(p.x, y + 1.0 + e * 1.4, p.z); const q = s.me.car.pos; A.set(q.x, q.y + 0.6, q.z); const m = R.at(s0 - 14, 0); A.lerp(new THREE.Vector3(m.x, y + 0.7, m.z), 1 - e * 0.8); cam.lookAt(A); cam.fov = 44; cam.updateProjectionMatrix();
}

/** somebody waiting, somebody else waiting, then down to you */
const B = new THREE.Vector3();
function streetCam() {
  const s = G.session, C = G.world.city, cam = G.camera, k = Math.floor(s.pt / 0.95), r = s.shots[k], t = r ? s.pt / 0.95 - k : clamp((s.pt - s.shots.length * 0.95) / 1.7, 0, 1), c = (r || s.me).car, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), y = c.pos.y; s.look = r || null;
  if (r) { const sd = k % 2 ? 1 : -1; let d = 5.6; for (let q = 0; q < 6; q++) { const g = q % 2 ? -sd : sd, a = (0.55 - t * 0.14) * g; cam.position.set(c.pos.x + (fx * Math.cos(a) - fz * Math.sin(a)) * d, y + 0.75 + t * 0.2, c.pos.z + (fz * Math.cos(a) + fx * Math.sin(a)) * d); if (!C.pointBlocked(cam.position.x, cam.position.z, cam.position.y)) break; if (q % 2) d -= 1; } cam.lookAt(B.set(c.pos.x, y + 0.75, c.pos.z)); cam.fov = 42; }
  else { const e = 1 - (1 - t) ** 3, u = 1 - e; let h = 2.2 + u * 30; const d = 6.4 + u * 9; while (h > 3 && C.pointBlocked(c.pos.x - fx * d, c.pos.z - fz * d, y + h)) h -= 2; cam.position.set(c.pos.x - fx * d, y + h, c.pos.z - fz * d); cam.lookAt(B.set(c.pos.x + fx * 4, y + 1, c.pos.z + fz * 4)); cam.fov = 58; }
  cam.updateProjectionMatrix();
}

export function raceHud() {
  const s = G.session, me = s.me, P = me.car, R = s.R, st = { mode: 'race', name: s.name, route: R, laps: s.laps, lap: Math.min(s.laps, me.lap + 1), pos: me.pos, total: s.racers.length, time: s.racers.length === 1 ? (me.on ? (me.fin || s.time) - s.run0 : 0) : me.fin || s.time, lapTime: me.fin ? me.laps[me.laps.length - 1] : me.on ? s.time - me.t0 : 0, lit: s.phase === 'lights' ? s.lit : 0, lights: s.phase === 'lights', go: s.goT > 0 && s.phase === 'racing' ? s.goT : 0, intro: s.phase === 'intro' ? s.pt : 0, best: s.rec.lap, target: s.crew && s.crew.target, wrong: s.wrong > 0.9, missed: s.missed, done: s.phase === 'finished', solo: s.racers.length === 1 };
  if (s.goals) { const mph = G.save.opts.units === 'mph'; if (st.intro) st.goalList = s.goals.map((g) => goalText(g, mph)); else if (!st.done && !st.lights) st.goals = s.goals.map((g, i) => ({ ok: g.k === 'win' ? me.pos === 1 : s.goalWas[i], along: along(g, s.st) })); } st.tow2 = s.towZone === 2;
  if (s.secNote && s.time - s.secNote.at < 3.2) st.sector = s.secNote;
  st.cars = s.racers; const so = s.sorted, i = me.pos - 1, avg = Math.max(12, P.speed); if (so[i - 1]) st.ahead = { r: so[i - 1], gap: (so[i - 1].prog - me.prog) / avg }; if (so[i + 1]) st.behind = { r: so[i + 1], gap: (me.prog - so[i + 1].prog) / avg };
  if (s.meet && (me.sc || st.intro)) { st.meet = s.meet; st.guide = s.guide; st.look = s.look && { name: s.look.rival.short, color: s.look.color }; if (me.sc && s.phase === 'racing') { st.turn = bend(s.guide.P); if (st.turn && st.turn.d > 170) st.turn = null; } }
  // the next corner, in the city: which way
  else if (R.gates.length && !st.done) { const g = R.gates[me.gi], j = g.i, a = R.id(j - 9), b = R.id(j + 9), t = R.tx[a] * R.tz[b] - R.tz[a] * R.tx[b], d = Math.max(0, (g.s - (me.gi === 0 && me.s > R.L / 2 && R.closed ? me.s - R.L : me.s))); if (Math.abs(t) > 0.3 && d < 190) st.turn = { right: t > 0, d, sharp: Math.abs(t) > 0.85 }; st.gate = g; }
  return st;
}
