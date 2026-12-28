// NIGHTLINE: a handle for tests. Steps and draws by hand, drives by itself, takes pictures. Does nothing unless it is called.
import { Vector3 as V3, Matrix4 as M4 } from 'three';
import { G } from './g.js';
import { PathDriver } from './racer.js';
import { camRig } from './camera.js';
import { AIDriver } from './ai.js';
import { RIVALS } from './data.js';
import { startRace, updateRace, routeOf } from './race.js';
import { startFree, updateFree } from './free.js';
import { ui } from './ui.js';
import { shore } from './net.js';
export function hook() {
  const t = {
    G, ui, startRace, startFree, routeOf,
    go(s, a) { G.manual = true; G.setState(s, a); },
    key(c) { G.input.edges.add(c); G.frame(1 / 60); G.input.edges.clear(); G.input.keys.clear(); },
    step(ms, dt = 1 / 60) { G.manual = true; for (let k = 0; k < ms / 1000 / dt; k++) G.frame(dt); },
    /** let the computer hold the wheel */
    pilot(pace = 0.95) { let d = null, of = null; G.pilot = () => { const s = G.session, me = s.me; if (of !== s) { of = s; if (s.mode === 'race') d = new PathDriver(me.car, s.R, RIVALS.nils, pace, G.world.wx.wet); else { d = new AIDriver(me.car, RIVALS.nils, G.world.city.graph); d.goal = G.police._randomGoal(); d.field = G.world.city.graph.distField(d.goal); G.police._place({ car: { place() {} }, ai: d }, 0, 0, 0, 9999); d.prev = -1; d.next = G.world.city.graph.nearestNode(me.car.pos.x, me.car.pos.z); d.prevPos = { x: me.car.pos.x, z: me.car.pos.z - 50 }; } }
      if (s.mode === 'race') { if (s.phase !== 'racing') return { throttle: 0, brake: 0, steer: 0 }; if (me.sc) { const q = me.sc; if (!q.pd) q.pd = new PathDriver(me.car, q.R, RIVALS.nils, pace, G.world.wx.wet); const f = q.R.find(me.car.pos.x, me.car.pos.z, q.pd.hint, {}); const j = q.pd.update(1 / 60, { cars: [], me: { car: me.car, s: f.s, d: f.d }, player: null, traffic: G.world.traffic }); if (q.pd.respawn) { q.pd.respawn = false; me.resp = (me.resp || 0) + 1; const p = q.R.at(f.s); me.car.place(p.x, p.z, p.yaw, G.world.here, p.y + 1.2); } return j; } const i = d.update(1 / 60, { cars: s.racers, me, player: null, traffic: G.world.track ? null : G.world.traffic }); if (d.respawn) { d.respawn = false; me.resp = (me.resp || 0) + 1; const p = s.R.at(me.s); me.car.place(p.x, p.z, p.yaw, G.world.here, p.y + 1.2); } return i; } const n = G.world.city.graph.nodes[d.goal]; if (Math.hypot(n.x - me.car.pos.x, n.z - me.car.pos.z) < 30) { d.goal = G.police._randomGoal(); d.field = G.world.city.graph.distField(d.goal); } return d.update(1 / 60, { player: null, traffic: G.world.traffic, gapToPlayer: 0 }); }; },
    /** a whole race without drawing it, then who came where */
    run(cfg, max = 900) { G.manual = G.fast = true; if (!G.pilot) t.pilot(); startRace(cfg); const s = G.session; let k = 0; while (s.racers.some((r) => !r.fin) && k < max * 60) { k++; updateRace(1 / 60, true); } G.fast = false; return { name: s.name, rev: cfg.rev, sec: Math.round(k / 60), laps: s.laps, all: s.racers.map((r) => `${r.rival ? r.rival.id : 'YOU'} ${r.fin ? r.fin.toFixed(1) : 'DNF ' + Math.round(r.prog)} laps ${r.laps.length}${r.resp ? ' resets ' + r.resp : ''}`), you: s.me.place, state: G.state }; },
    /** street starts: many times over, drive everybody to the first checkpoint. Who got there when, who did not */
    async starts(cfg, from = 1, count = 20) {
      if (!G.pilot) t.pilot(); const o = { n: 0, none: 0, late: 0, resets: 0, bump: 0, wall: 0, wet: 0, len: 0, gap: [], first: [], bad: [] }, hit = [];
      for (let k = from; k < from + count; k++) { G.manual = G.fast = true; startRace({ ...cfg, seed: k * 7919 }); const s = G.session; o.n++; if (!s.meet) { o.none++; continue; } const L = s.meet.spots.map((q) => q.len); o.len = Math.max(o.len, Math.max(...L) / Math.min(...L) - 1);
        s.racers.forEach((r, i) => { const p = r.car.pos; for (const q of s.racers.slice(i + 1)) if (q.car.pos.distanceTo(p) < 5.2) o.bump++; if (G.world.city.collideCircle(p.x, p.z, p.y + 0.3, 1.2, hit)) o.wall++; if (shore(p.x, p.z) < 3) o.wet++; });
        s.pt = 99; const at = new Map(); let f = 0; while (f < 60 * 50 && at.size < s.racers.length) { updateRace(1 / 60, true); if (s.phase === 'lights') s.pt = 99; if (s.phase !== 'racing' && s.phase !== 'finished') continue; f++; for (const r of s.racers) if (!r.sc && !at.has(r)) at.set(r, s.time); }
        const T = [...at.values()].sort((a, b) => a - b); if (T.length) { o.first.push(T[0]); o.gap.push(T[T.length - 1] - T[0]); } for (const r of s.racers) { if (!at.has(r)) { o.late++; if (o.bad.length < 8) o.bad.push(`${k} ${r.name} ${s.meet.spots[r.slot].kind} left ${Math.round(r.sc.left)} at ${Math.round(r.car.pos.x)},${Math.round(r.car.pos.z)}`); } if (r.resp) o.resets += r.resp; } await new Promise((r) => setTimeout(r)); }
      G.fast = false; const mid = (a) => +(a.slice().sort((x, y) => x - y)[a.length >> 1] || 0).toFixed(1); o.first = mid(o.first); o.gap = [mid(o.gap), +Math.max(0, ...o.gap).toFixed(1)]; o.len = +(o.len * 100).toFixed(1); return o; },
    /** time passes, nothing is drawn */
    skip(sec) { G.manual = G.fast = true; for (let k = 0; k < sec * 60; k++) { if (!G.session) break; if (G.session.mode === 'race') updateRace(1 / 60, false); else updateFree(1 / 60); } G.fast = false; },
    /** what one frame costs, with the graphics card made to finish it */
    cost(n = 40) { const gl = G.renderer.getContext(), px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), I = G.renderer.info; I.autoReset = false; I.reset(); G.manual = true; G.frame(1 / 60); const c = [I.render.calls, I.render.triangles]; I.autoReset = true; fin(); const t0 = performance.now(); let js = 0; for (let k = 0; k < n; k++) { const a = performance.now(); G.frame(1 / 60); js += performance.now() - a; } fin(); return { ms: +((performance.now() - t0) / n).toFixed(1), js: +(js / n).toFixed(1), calls: c[0], tri: c[1], pr: G.renderer.getPixelRatio() }; },
    steps(n, ms = 33) { for (let i = 0; i < n; i++) t.step(ms); },
    /** many small pictures on one sheet. Each view is a function that puts the camera somewhere and draws */
    async sheet(id, views, cols = 6, w = 320) {
      const h = Math.round(w * 9 / 16), c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(views.length / cols) * h; const x = c.getContext('2d'); let k = 0;
      for (const v of views) { v(); const X = (k % cols) * w, Y = Math.floor(k / cols) * h; x.drawImage(G.renderer.domElement, X, Y, w, h); x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.fillText(String(k), X + 5, Y + 17); k++; }
      const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82)); return (await fetch('/__intro_frame?i=' + id, { method: 'POST', body: b })).status + ' ' + c.width + 'x' + c.height;
    },
    /** what a driver sees, anywhere along a route: eye(cfg).at(metres) is a view for sheet() */
    eye(cfg) {
      const D = G.dev; G.manual = true; D.free = false; startRace({ laps: 1, field: 3, level: 0, sky: 'dry', rev: false, route: 0, ...cfg }); G.state = 'drive'; const s = G.session, R = s.R, P = s.me.car; s.phase = 'wait'; G.pilot = () => ({ throttle: 0, brake: 1, steer: 0 }); D.free = true;
      return { R, at: (d, side = 0) => () => { const p = R.at(d, 0); P.place(p.x, p.z, p.yaw, G.world.here, p.y + 1.2); P.vel.set(0, 0, 0); D.pos.set(p.x, p.y + 2.1, p.z); D.yaw = Math.atan2(p.tx, p.tz) + side; D.pitch = 0.03; for (let k = 0; k < 3; k++) G.frame(1 / 60); } };
    },
    spot: (x, y, z, yaw, pitch = 0) => () => { const D = G.dev, P = G.session.player; D.free = true; D.pos.set(x, y, z); D.yaw = yaw; D.pitch = pitch; P.pos.set(x, P.pos.y, z); for (let k = 0; k < 3; k++) G.frame(1 / 60); },
    async shot(i) { G.manual = true; const a = G.renderer.domElement, h = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 1280; c.height = Math.round(1280 * a.height / a.width); const x = c.getContext('2d'); x.drawImage(a, 0, 0, c.width, c.height); x.drawImage(h, 0, 0, c.width, c.height); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); return (await fetch('/__intro_frame?i=' + i, { method: 'POST', body: b })).status; },
    /** put the car on the road nearest to a place and take a picture. back: face the other way */
    async look(i, x, z, back = false, y = 0, sp = 0, ms = 1200) {
      const W = G.world, g = W.city.graph, q = g.nearestOnRoad(x, z, y), k = (q.e.q === 4 ? -1 : 1) * (back ? -1 : 1), o = q.e.hw * 0.36 * k, A = g.nodes[q.a], B = g.nodes[q.b], yaw = Math.atan2(q.ax, q.az) + (back ? Math.PI : 0), P = G.session.player;
      P.place(q.x - q.az * o, q.z + q.ax * o, yaw, W.city, q.e.deck ? A.y + (B.y - A.y) * q.t : 1.2); P.vel.set(Math.sin(yaw) * sp, 0, Math.cos(yaw) * sp); camRig.reset(P); W.traffic.spawnAround(P.pos.x, P.pos.z, 18, 300); W.street.reset(P.pos.x, P.pos.z); G.pilot = () => ({ throttle: sp ? 0.7 : 0, brake: 0, steer: 0 });
      t.step(100); W.wx.update(20, G.camera.position, P.vel, 0, 20); W.wx.update(1, G.camera.position, P.vel, 0, 20); t.step(ms); return t.shot(i);
    },
    /** what stands inside the walls of a circuit, floats above the ground or sinks into it */
    audit() {
      const T = G.world.track, R = T.R, out = {}, v = new V3(), M = new M4(), lowest = {}; let k = 0; T.group.updateMatrixWorld(true);
      T.group.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position || o.isInstancedMesh === undefined && o.geometry.instanceCount) return; const id = `${k++}${o.isInstancedMesh ? 'i' : ''}:${o.material.color ? o.material.color.getHexString() : o.material.type}`, p = o.geometry.attributes.position, n = o.isInstancedMesh ? o.count : 1; if (o.geometry.isInstancedBufferGeometry || p.count * n > 3e6) return;
        for (let i = 0; i < n; i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); let lo = 1e9, lx = 0, lz = 0; for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j).applyMatrix4(M); const h = v.y - T.land(v.x, v.z); if (h < lo) { lo = h; lx = v.x; lz = v.z; } if (h < 0.35 || h > 4.6) continue; const f = T.near(v.x, v.z); if (f.far < T.wall[f.d > 0 ? 1 : 0][f.i] - 1) { const q = out[id] || (out[id] = { n: 0, s: new Set() }); q.n++; q.s.add(Math.round(f.s / 10) * 10); } } if (o.isInstancedMesh && lo > 0.6 && lo < 1e8) { const f = lowest[id] || (lowest[id] = { n: 0, of: n, up: 0 }); f.n++; f.up = Math.max(f.up, +lo.toFixed(1)); } } });
      for (const q in out) out[q] = `${out[q].n} at ${[...out[q].s].sort((a, b) => a - b).slice(0, 14).join(' ')}`; return { road: out, up: lowest };
    },
    free(n = 60) { for (let k = 0; k < n; k++) updateFree(1 / 60); }, live() { G.manual = false; },
  };
  window.__t = t;
}
