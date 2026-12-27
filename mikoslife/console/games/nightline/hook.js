// NIGHTLINE: a handle for tests. Steps and draws by hand, drives by itself, takes pictures. Does nothing unless it is called.
import { G } from './g.js';
import { PathDriver } from './racer.js';
import { camRig } from './camera.js';
import { AIDriver } from './ai.js';
import { RIVALS } from './data.js';
import { startRace, updateRace, routeOf } from './race.js';
import { startFree, updateFree } from './free.js';
import { ui } from './ui.js';
export function hook() {
  const t = {
    G, ui, startRace, startFree, routeOf,
    go(s, a) { G.manual = true; G.setState(s, a); },
    key(c) { G.input.edges.add(c); G.frame(1 / 60); G.input.edges.clear(); G.input.keys.clear(); },
    step(ms, dt = 1 / 60) { G.manual = true; for (let k = 0; k < ms / 1000 / dt; k++) G.frame(dt); },
    /** let the computer hold the wheel */
    pilot(pace = 0.95) { let d = null, of = null; G.pilot = () => { const s = G.session, me = s.me; if (of !== s) { of = s; if (s.mode === 'race') d = new PathDriver(me.car, s.R, RIVALS.nils, pace, G.world.wx.wet); else { d = new AIDriver(me.car, RIVALS.nils, G.world.city.graph); d.goal = G.police._randomGoal(); d.field = G.world.city.graph.distField(d.goal); G.police._place({ car: { place() {} }, ai: d }, 0, 0, 0, 9999); d.prev = -1; d.next = G.world.city.graph.nearestNode(me.car.pos.x, me.car.pos.z); d.prevPos = { x: me.car.pos.x, z: me.car.pos.z - 50 }; } }
      if (s.mode === 'race') { if (s.phase !== 'racing') return { throttle: 0, brake: 0, steer: 0 }; const i = d.update(1 / 60, { cars: s.racers, me, player: null, traffic: G.world.track ? null : G.world.traffic }); if (d.respawn) { d.respawn = false; me.resp = (me.resp || 0) + 1; const p = s.R.at(me.s); me.car.place(p.x, p.z, p.yaw, G.world.here, p.y + 1.2); } return i; } const n = G.world.city.graph.nodes[d.goal]; if (Math.hypot(n.x - me.car.pos.x, n.z - me.car.pos.z) < 30) { d.goal = G.police._randomGoal(); d.field = G.world.city.graph.distField(d.goal); } return d.update(1 / 60, { player: null, traffic: G.world.traffic, gapToPlayer: 0 }); }; },
    /** a whole race without drawing it, then who came where */
    run(cfg, max = 900) { G.manual = G.fast = true; if (!G.pilot) t.pilot(); startRace(cfg); const s = G.session; let k = 0; while (s.racers.some((r) => !r.fin) && k < max * 60) { k++; updateRace(1 / 60, true); } G.fast = false; return { name: s.name, rev: cfg.rev, sec: Math.round(k / 60), laps: s.laps, all: s.racers.map((r) => `${r.rival ? r.rival.id : 'YOU'} ${r.fin ? r.fin.toFixed(1) : 'DNF ' + Math.round(r.prog)} laps ${r.laps.length}${r.resp ? ' resets ' + r.resp : ''}`), you: s.me.place, state: G.state }; },
    /** time passes, nothing is drawn */
    skip(sec) { G.manual = G.fast = true; for (let k = 0; k < sec * 60; k++) { if (!G.session) break; if (G.session.mode === 'race') updateRace(1 / 60, false); else updateFree(1 / 60); } G.fast = false; },
    /** what one frame costs, with the graphics card made to finish it */
    cost(n = 40) { const gl = G.renderer.getContext(), px = new Uint8Array(4), fin = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), I = G.renderer.info; I.autoReset = false; I.reset(); G.manual = true; G.frame(1 / 60); const c = [I.render.calls, I.render.triangles]; I.autoReset = true; fin(); const t0 = performance.now(); let js = 0; for (let k = 0; k < n; k++) { const a = performance.now(); G.frame(1 / 60); js += performance.now() - a; } fin(); return { ms: +((performance.now() - t0) / n).toFixed(1), js: +(js / n).toFixed(1), calls: c[0], tri: c[1], pr: G.renderer.getPixelRatio() }; },
    async shot(i) { G.manual = true; const a = G.renderer.domElement, h = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 1280; c.height = Math.round(1280 * a.height / a.width); const x = c.getContext('2d'); x.drawImage(a, 0, 0, c.width, c.height); x.drawImage(h, 0, 0, c.width, c.height); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); return (await fetch('/__intro_frame?i=' + i, { method: 'POST', body: b })).status; },
    /** put the car on the road nearest to a place and take a picture. back: face the other way */
    async look(i, x, z, back = false, y = 0, sp = 0, ms = 1200) {
      const W = G.world, g = W.city.graph, q = g.nearestOnRoad(x, z, y), k = (q.e.q === 4 ? -1 : 1) * (back ? -1 : 1), o = q.e.hw * 0.36 * k, A = g.nodes[q.a], B = g.nodes[q.b], yaw = Math.atan2(q.ax, q.az) + (back ? Math.PI : 0), P = G.session.player;
      P.place(q.x - q.az * o, q.z + q.ax * o, yaw, W.city, q.e.deck ? A.y + (B.y - A.y) * q.t : 1.2); P.vel.set(Math.sin(yaw) * sp, 0, Math.cos(yaw) * sp); camRig.reset(P); W.traffic.spawnAround(P.pos.x, P.pos.z, 18, 300); W.street.reset(P.pos.x, P.pos.z); G.pilot = () => ({ throttle: sp ? 0.7 : 0, brake: 0, steer: 0 });
      t.step(100); W.wx.update(20, G.camera.position, P.vel, 0, 20); W.wx.update(1, G.camera.position, P.vel, 0, 20); t.step(ms); return t.shot(i);
    },
    free(n = 60) { for (let k = 0; k < n; k++) updateFree(1 / 60); }, live() { G.manual = false; },
  };
  window.__t = t;
}
