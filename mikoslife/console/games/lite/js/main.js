// Miko's Life Lite. One flat, one door, and a white that always brings her back to it.
import { DEV, store } from './devsave.js';
import * as THREE from 'three';
import { V, clamp, lerp, ease, smooth, wrapA, col, env, time, Post, voidSky, voidFloor, blobs } from './core.js';
import { Miko } from './miko.js';
import { buildFlat, zones, eyeTo, SPOTS } from './flat.js';
import { glow, unf, dw, nightIn, openAt } from './lines.js';
import { Outside } from './void.js';
import { Thing, Ghost, Bubble } from './things.js';
import { Guest, WHO } from './guests.js';
import { snd } from './sound.js';
import { inp } from './input.js';
import { ui } from './ui.js';
import { Story, ORDER, ZONES } from './story.js';
import { Dev } from './dev.js';

const Q = new URLSearchParams(location.search), MUTE = Q.has('mute'), cv = document.querySelector('#gl'), T3 = V(0, 0, 0), F3 = V(0, 0, 0);
const MOOD = {
  day: ['#eeedf8', '#fbf8fb', 1.05, '#f3f1f8', '#b9b0d8', 0, 0], night: ['#0b0f3a', '#3b3fa8', 1, '#23276e', '#141650', 1, 1], gold: ['#fdf0d8', '#ffdca6', 1.06, '#fdeedd', '#dba98f', 0, 0],
  rose: ['#dcb6ea', '#ffab9c', 1.05, '#f3ccd6', '#a878b4', .06, 0], dusk: ['#3a3f9c', '#b08ad8', 1, '#7470c0', '#3b3a90', .58, .35], dawn: ['#cddcff', '#ffd9c4', 1.08, '#f4e6ee', '#b39ed0', .0, 0]
};
const G = window.__lite = {
  set: { sound: .8, music: .75, camera: .5, quality: matchMedia('(pointer:coarse)').matches ? 'Medium' : 'High', ...store.settings() }, mode: 1, carry: null, acts: new Map(), cy: 0, cp: .28, dist: 2.8, idle: 0, look: 9, free: true, shot: null, shotK: 0, mood: 'day', moodT: 1, playing: false, zoneR: Array(9).fill(0), zoneTo: Array(9).fill(0), rec: [], hints: [],
  hasSave: () => { const s = store.load(); return !!(s && s.v === 1); }
};
const r = G.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: MUTE }); r.info.autoReset = false; r.setPixelRatio(1);
const scene = G.scene = new THREE.Scene(), cam = G.cam = new THREE.PerspectiveCamera(46, 1, .05, 300), under = new THREE.PerspectiveCamera(46, 1, .05, 300); cam.layers.enable(1); const post = G.post = new Post(r), sky = voidSky(), floor = G.floor = voidFloor(post.mirror); scene.add(sky, floor);
const flat = G.flat = buildFlat(post.mirror); scene.add(flat.root); const out = G.out = new Outside(scene), miko = G.miko = new Miko(1.22); scene.add(miko.group); const bl = blobs(40); scene.add(bl);
G.guests = {}; for (const id in WHO) G.guests[id] = new Guest(id, scene, flat); G.things = {}; for (const id of ORDER.slice(0, 7)) G.things[id] = new Thing(id, scene, flat); G.things.slipperB = new Thing('slippers', scene, flat); G.ghost = new Ghost(flat); G.bubble = new Bubble(scene); G.snd = snd; G.ui = ui; G.inp = inp;
G.walks = glow([[V(0, 0, 0), V(0, .01, 0)]], { tint: '#ff9f8f', w: .0042, halo: .022, haloA: .6, dynamic: true, indoor: true, order: 4 }); flat.root.add(G.walks);

function size() { const w = innerWidth, h = innerHeight, q = G.set.quality, dpr = Math.min(devicePixelRatio || 1, 2); let k = q === 'Low' ? .75 : q === 'Medium' ? 1 : dpr; const cap = q === 'Low' ? 1.0e6 : q === 'Medium' ? 1.9e6 : 3.4e6; k = Math.min(k, Math.sqrt(cap / (w * h))) * G.soft; const W = Math.max(64, Math.round(w * k)), H = Math.max(64, Math.round(h * k)), s = q === 'Low' ? 0 : q === 'Medium' || k > 1.4 ? 2 : 4; if (post.main.samples !== s) { post.main.samples = s; post.main.dispose(); } r.setSize(W, H, false); post.size(W, H); for (const m of [floor, flat.floor]) m.material.uniforms.res.value.set(W, H); G.W = W; G.H = H; G.aspect = w / h; cam.aspect = w / h; cam.updateProjectionMatrix(); G.stale = true; }
/** A slow machine gets a slightly softer picture, never a slow game. It tries the sharp one again now and then. */
const pace = { ema: 12, slow: 0, good: 0, tries: 0, rest: 3 }; G.soft = 1;
const steady = (d) => { if (d > .12 || document.hidden) { pace.rest = 1.5; return; } if ((pace.rest -= d) > 0) return; pace.ema = lerp(pace.ema, d * 1000, .05); if (pace.ema > 18.6) { pace.good = 0; if ((pace.slow += d) > 1.4 && G.soft > .56) { G.soft *= .86; pace.slow = 0; pace.rest = .8; pace.ema = 14; size(); } } else { pace.slow = 0; if (G.soft < 1 && pace.tries < 4 && (pace.good += d) > 40) { G.soft = Math.min(1, G.soft / .86); pace.good = 0; pace.tries++; pace.rest = .8; size(); } } };
addEventListener('resize', size);

// ---- where the flat is, and what is around it ----
G.placeFlat = (side) => { const inside = Object.values(G.guests).filter((g) => g.on && g.where === 'in').map((g) => [g, flat.toUV(g.pos), g.path.map((p) => flat.toUV(p))]); out.side = side; flat.place(out.pos.x, out.pos.z, side > 0 ? 0 : Math.PI); unf.value.x = out.pos.x; unf.value.y = out.pos.z; nightIn.value = side > 0 ? 0 : 1; dw.value.z = side; for (const [g, uv, path] of inside) { const p = flat.uv(...uv); g.pos.x = p.x; g.pos.z = p.z; g.path = path.map((q) => flat.uv(...q)); } };
G.moodTo = (name, secs = 1.4) => { if (G.mood === name && G.moodT >= 1) return; const e = env; G.from = [e.top.value.clone(), e.hor.value.clone(), e.flo.value.clone(), e.shade.value.clone(), e.night.value, sky.material.uniforms.stars.value]; G.mood = name; G.moodT = 0; G.moodS = secs; };
const moods = (dt) => { if (G.moodT >= 1 || !G.from) return; G.moodT = Math.min(1, G.moodT + dt / Math.max(.01, G.moodS)); const k = smooth(0, 1, G.moodT), m = MOOD[G.mood], f = G.from, e = env; e.top.value.copy(f[0]).lerp(col(m[0]), k); e.hor.value.copy(f[1]).lerp(col(m[1]).multiplyScalar(m[2]), k); e.flo.value.copy(f[2]).lerp(col(m[3]), k); e.shade.value.copy(f[3]).lerp(col(m[4]), k); e.night.value = lerp(f[4], m[5], k); sky.material.uniforms.stars.value = lerp(f[5], m[6], k); };
G.outMood = 'day';
G.enter = (side) => { G.mode = side > 0 ? 1 : 2; G.placeFlat(side); G.moodTo(side > 0 ? (G.inMood || 'day') : 'night', 1.3); G.unfTo = 19; snd.key('piano', 63, .2, 0, null); if (G.rec.length > 6 && G.story) G.story.keepWalk(G.rec); G.rec = []; if (G.on.enter) G.on.enter(G.mode); };
G.leave = () => { G.mode = 0; G.unfTo = 0; G.moodTo(G.outMood, 1.2); G.rec = [[0, 0]]; G.recAt = miko.pos.clone(); G.rec0 = miko.pos.clone(); if (G.on.leave) G.on.leave(); }; G.on = {};
out.cb.lost = () => { snd.lost(); }; out.cb.back = (n, dx, dz) => { G.placeFlat(out.side); snd.back(); for (const g of Object.values(G.guests)) if (g.on && g.where === 'out' && g.anchor !== false) { g.pos.x += dx; g.pos.z += dz; g.path.forEach((p) => { p.x += dx; p.z += dz; }); } for (const t of Object.values(G.things)) if (t.state === 'out' && t.anchor) { t.pos.x += dx; t.pos.z += dz; } if (G.on.back) G.on.back(n, dx, dz); G.story?.save(); };
/** Miko in a place: plan metres, which flat, which way. */
G.put = (u, v, yaw = 0, mode = 1, pose = 'stand') => { G.mode = mode; G.placeFlat(mode === 2 ? -1 : 1); const p = flat.uv(u, v); miko.pos.set(p.x, 0, p.z); miko.y = 0; miko.yaw = yaw + flat.ry; miko.v = 0; miko.pose = pose; miko.cur = null; miko.cur = structuredClone(miko.stand); unf.value.z = mode ? 19 : 0; G.unfTo = mode ? 19 : 0; G.moodTo(mode === 2 ? 'night' : mode ? (G.inMood || 'day') : G.outMood, .01); moods(1); out.open = out.wantOpen = 0; out.u.a.value = mode ? 0 : 1; G.cy = miko.yaw + Math.PI + .5; G.ref = null; G.snapCam = true; };
G.cine = (pos, at, fov = 40, rate = 1.2) => { if (!pos) { G.shot = null; return; } G.shot = { pos: pos.clone(), at: at.clone(), fov, rate }; if (G.shotK < .02) { G.sPos = null; } };

// ---- hands and nose ----
G.act = (id, o) => { if (o) G.acts.set(id, o); else G.acts.delete(id); };
G.take = (t) => { G.carry = t; t.state = 'carried'; snd.take(); miko.joy = .6; G.act('take:' + t.id); };
const near = () => { let b = null, m = 1e9; for (const a of G.acts.values()) { const p = typeof a.pos === 'function' ? a.pos() : a.pos; if (!p || (a.when && !a.when())) continue; const d = Math.hypot(p.x - miko.pos.x, p.z - miko.pos.z) - (a.bias || 0); if (d < (a.r || 1.1) && d < m) { m = d; b = a; } } return b; };
const wishes = () => { if (inp.take('dev') && DEV.on) G.dev.toggle(); if (ui.open) return; if (inp.take('pause')) { ui.show('pause', false); return; } if (!G.playing || !G.free) { inp.take('use'); inp.take('sniff'); inp.take('sit'); inp.take('hop'); return; }
  G.near = near(); if (inp.take('use')) { if (G.near) { G.near.fn(); G.idle = 0; } else miko.rollTo = miko.rollTo ? 0 : .32 * (Math.random() < .5 ? -1 : 1), G.rollT = 1.6; }
  if (inp.take('sniff')) { snd.sniff(); G.sniffT = 1.1; if (G.on.sniff) G.on.sniff(); } if (inp.take('sit')) { miko.pose = miko.pose === 'sit' ? 'lie' : miko.pose === 'lie' ? 'sleep' : miko.pose === 'sleep' ? 'stand' : 'sit'; if (miko.pose === 'sleep') snd.play('sigh_1', { vol: .3, rate: 1.2 }); G.used = { ...G.used, sit: 1 }; } if (inp.take('hop') && miko.y - G.gy < .02) { miko.vy = 2.55; miko.air = 1; miko.pose = 'stand'; } };

function walk(dt) {
  const p = miko.pos, inside = G.mode > 0, was = V(p.x, 0, p.z), can = G.free && G.playing && !ui.open; let mag = can ? inp.mag : 0; const L = Math.hypot(inp.dx, inp.dy); if (L > .0005) { G.look = 0; } else G.look += dt; const s = .5 + G.set.camera * 1.4; if (can || !G.playing) { G.cy -= inp.dx * s; G.cp = clamp(G.cp + inp.dy * s, -.02, 1.15); } inp.dx = inp.dy = 0;
  if (mag > .12) { const a = Math.atan2(inp.mx, -inp.my); if (G.ref == null || Math.abs(wrapA(a - G.inA)) > .12 || L > .0005) { G.ref = G.cy; G.inA = a; } G.head = wrapA(G.ref + G.inA); G.idle = 0; if (miko.pose !== 'stand') miko.pose = 'stand'; } else { G.ref = null; mag = 0; G.idle += dt; }
  if (G.lead) { const d = Math.hypot(G.lead.x - p.x, G.lead.z - p.z); if (d < (G.lead.r || .12)) { const f = G.lead.then; G.lead = null; if (f) f(); } else { G.head = Math.atan2(G.lead.x - p.x, G.lead.z - p.z); mag = 1; miko.pose = 'stand'; } }
  const top = G.lead ? Math.min(G.lead.v || 1.6, .5 + Math.hypot(G.lead.x - p.x, G.lead.z - p.z) * 3) : inp.run ? (inside ? 4.4 : G.top || 8.3) : mag < .55 ? 1.25 : inside ? 2.3 : 3.1, want = mag ? top * (G.lead ? 1 : clamp(.35 + mag * .75)) : 0; miko.v = lerp(miko.v, want, ease(want > miko.v ? 3.6 : 7, dt)); if (miko.v < .01) miko.v = 0;
  if (mag) { const d = wrapA(G.head - miko.yaw), t = clamp(d * 9, -1, 1) * Math.min(Math.abs(d) / dt, lerp(8.5, 4.2, smooth(2, 7, miko.v))); miko.yaw = wrapA(miko.yaw + t * dt); miko.turn = lerp(miko.turn, t * .35, ease(6, dt)); if (Math.abs(d) > 1.6) miko.v *= 1 - .9 * dt * 4; } else miko.turn = lerp(miko.turn, 0, ease(5, dt));
  const f = miko.fwd; p.x += f.x * miko.v * dt; p.z += f.z * miko.v * dt;
  // walls, and the one way through them
  const W = out.pos, side = out.side, x = p.x - W.x, z0 = (was.z - W.z) * side; if (!inside) { const pass = out.open > .45 && z0 < .05; p.sideZ = was.z - W.z; out.collide(p, .17, pass && !G.shutDoor); delete p.sideZ; const z = (p.z - W.z) * side; if (z > .0 && z0 <= .001 && Math.abs(x) < .475) G.enter(side); }
  else { const l = flat.toLocal(p); flat.collide(l, .17, miko.y, out.open < .45 || !!G.shutDoor); const q = flat.toWorld(l.x, 0, l.z); p.x = q.x; p.z = q.z; if (l.z < -.02) G.leave(); }
  if (Math.hypot(p.x - was.x, p.z - was.z) < miko.v * dt * .35 && miko.v > .4) miko.v *= .8;
  const l = flat.toLocal(p); G.gy = G.mode ? flat.ground(l.x, l.z) : 0; if (miko.air || miko.y > G.gy + .02) { miko.vy -= 9.4 * dt; miko.y += miko.vy * dt; if (miko.y <= G.gy && miko.vy < 0) { miko.y = G.gy; miko.vy = 0; miko.air = 0; snd.step(3, G.mode > 0); } } else { if (G.gy > miko.y + .06 && miko.v > .2 && !miko.air) { miko.vy = 2.3; miko.air = 1; } else miko.y = lerp(miko.y, G.gy, ease(14, dt)); }
  // doors know her
  const dd = Math.hypot(p.x - W.x, p.z - W.z), front = p.z - W.z < 0 ? 1 : -1; if (!G.mode && front !== out.side && out.open < .02) G.placeFlat(front); const ok = front > 0 ? !G.shutFront : !out.locked, o = G.shutDoor ? 0 : G.mode ? (dd < 1.35 && !G.stay ? 1 : dd > 1.7 ? 0 : out.wantOpen) : ok && front === out.side ? (dd < 2.1 ? 1 : dd > 2.5 ? 0 : out.wantOpen) : 0; const guestAt = Object.values(G.guests).some((g) => g.on && g.where === 'both' && Math.hypot(g.pos.x - W.x, g.pos.z - W.z) < 1.1); const w = o || guestAt ? 1 : 0; if (w !== out.wantOpen) { out.wantOpen = w; snd.door(w); } if (!G.mode && front < 0 && out.locked && dd < 1.0 && (G.rat = (G.rat || 0) - dt) < 0) { G.rat = 4; snd.play('latch_2', { vol: .16, rate: 1.25 }); }
  if (!G.mode) { out.head = miko.v > .5 ? miko.yaw : G.cy + Math.PI; if (G.recAt && Math.hypot(p.x - G.recAt.x, p.z - G.recAt.z) > 1.1) { G.recAt = p.clone(); G.rec.push([p.x - G.rec0.x, p.z - G.rec0.z]); if (G.rec.length > 400) G.rec.splice(0, 100); } }
}
miko.stepCb = (i, v) => { if (!G.playing) return; snd.step(v, G.mode > 0); if (!G.mode) { const s = Math.sin(miko.yaw), c = Math.cos(miko.yaw), a = (i < 2 ? .16 : -.24) * miko.K, b = (i % 2 ? -.044 : .044) * miko.K; out.paw(miko.pos.x + s * a + c * b, miko.pos.z + c * a - s * b, miko.yaw, 1); } };

function eye(dt) {
  const p = miko.pos, inside = G.mode > 0; G.dist = lerp(G.dist, (inside ? 2.7 : 3.5) + smooth(4, 8, miko.v) * .9 + (G.carry === G.things.picture ? .3 : 0), ease(2, dt));
  if (G.look > 1.3 && !G.shot) { const d = wrapA(miko.yaw + Math.PI - G.cy); if (miko.v > .6) { const lim = inside ? .55 : .62; if (Math.abs(d) > lim) G.cy += (d - Math.sign(d) * lim) * ease(inside ? .85 : .55, dt); G.cp = lerp(G.cp, inside ? .30 : .16, ease(.8, dt)); } else if (G.idle > 5 && G.playing) { const e = wrapA(miko.yaw + .62 * (G.idleS || (G.idleS = d > 0 ? -1 : 1)) - G.cy); G.cy += e * ease(.22, dt); G.cp = lerp(G.cp, inside ? .20 : .10, ease(.3, dt)); } } if (G.idle < .1) G.idleS = 0;
  const h = .47 * miko.K + miko.y, tx = p.x, ty = h + .06, tz = p.z; if (!G.tg || G.snapCam) G.tg = V(tx, ty, tz); const k = ease(G.snapCam ? 999 : 11, dt); G.tg.x = lerp(G.tg.x, tx, k); G.tg.y = lerp(G.tg.y, ty, ease(6, dt)); G.tg.z = lerp(G.tg.z, tz, k); G.snapCam = false; const cp = Math.cos(G.cp); let d = G.dist;
  let want = d; if (!inside && !G.shot && !G.lead && !DEV.fly) { // stay on her side of the paper wall: come in close at once, and slide round it when that is too close
    const W = out.pos, s = p.z < W.z ? -1 : 1, my = (p.z - W.z) * s, dz = Math.cos(G.cy) * s * cp; if (my + dz * d < .35 && dz < -.02) { const m = (my - .35) / -dz, hx = p.x - W.x + Math.sin(G.cy) * cp * m; if (Math.abs(hx) < 2.7 && m < d) { want = Math.max(m, 1.25); if (m < 1.25 || G.look > 1.3) { const c = clamp((.4 - my) / (d * cp), -1, 1), sg = Math.sin(G.cy) >= 0 ? 1 : -1, to = Math.atan2(sg * Math.sqrt(1 - c * c), c * s); G.cy += wrapA(to - G.cy) * ease(m < 1.25 ? 4.5 : 1.2, dt); } } } }
  G.near_ = Math.min(want, lerp(G.near_ ?? d, want, ease(1.6, dt))); d = G.near_;
  T3.set(G.tg.x + Math.sin(G.cy) * cp * d, Math.max(.16, G.tg.y + Math.sin(G.cp) * d + .10), G.tg.z + Math.cos(G.cy) * cp * d); F3.copy(G.tg); let fov = 46 + smooth(5, 8.3, miko.v) * 6; if (G.aspect < 1) fov = 62;
  G.shotK = lerp(G.shotK, G.shot ? 1 : 0, ease(G.shot ? G.shot.rate : 1.6, dt)); if (G.shot) { if (!G.sPos) { G.sPos = G.shot.pos.clone(); G.sAt = G.shot.at.clone(); G.sFov = G.shot.fov; } const q = ease(G.shot.rate, dt); G.sPos.lerp(G.shot.pos, q); G.sAt.lerp(G.shot.at, q); G.sFov = lerp(G.sFov, G.shot.fov, q); } else if (G.shotK < .003) { G.shotK = 0; G.sPos = null; }
  if (G.sPos && G.shotK) { const q = smooth(0, 1, G.shotK); T3.lerp(G.sPos, q); F3.lerp(G.sAt, q); fov = lerp(fov, G.sFov, q); }
  if (DEV.fly) { const s = (inp.run ? 14 : 4) * dt, c = Math.cos(G.cp); cam.position.x += (-Math.sin(G.cy) * c * inp.my + Math.cos(G.cy) * inp.mx) * s; cam.position.y = Math.max(.1, cam.position.y - Math.sin(G.cp) * inp.my * s); cam.position.z += (-Math.cos(G.cy) * c * inp.my - Math.sin(G.cy) * inp.mx) * s; cam.lookAt(cam.position.x - Math.sin(G.cy) * c, cam.position.y - Math.sin(G.cp), cam.position.z - Math.cos(G.cy) * c); }
  else { cam.position.copy(T3); cam.lookAt(F3); } if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); if (G.shotK > .5 || DEV.fly) eyeTo.value.set(0, -900, 0); else eyeTo.value.set(p.x, miko.y + .42 * miko.K, p.z);
}

const O = new THREE.Object3D();
function frame(dt) {
  time.value += dt; const camF = cam.getWorldDirection(F3).clone(); walk(DEV.fly ? 0 : dt); if (G.story && G.playing) G.story.update(dt); moods(dt); unf.value.z = G.mode ? lerp(unf.value.z, G.unfTo, ease(1.9, dt)) : lerp(unf.value.z, 0, ease(5.5, dt)); if (!G.mode && unf.value.z < .06) unf.value.z = 0;
  out.update(dt, miko.pos, cam.position, G.mode > 0); G.zoneR.forEach((v, i) => { G.zoneR[i] = lerp(v, G.zoneTo[i], ease(.9, dt)); const c = ZONES[i]; if (c) { const q = flat.uv(c[0], c[1]); zones.value[i].set(q.x, q.z, G.zoneR[i]); } });
  if (G.rollT > 0 && (G.rollT -= dt) <= 0) miko.rollTo = 0; if (G.sniffT > 0) { G.sniffT -= dt; if (miko.v < .3) miko.pose = G.sniffT > 0 ? 'sniff' : 'stand'; }
  if (!G.gaze && G.idle > 1) { let b = null, m = 3.2; for (const g of Object.values(G.guests)) if (g.on && g.here > .5 && !g.b.want.shut) { const d = Math.hypot(g.pos.x - miko.pos.x, g.pos.z - miko.pos.z); if (d < m) { m = d; b = g; } } miko.look = b ? V(b.pos.x, b.pos.y + b.H * .8, b.pos.z) : G.idle > 6.5 && miko.pose !== 'sleep' ? cam.position : null; } else miko.look = G.gaze || null;
  eye(dt); miko.animate(dt); miko.draw(cam.position); const seen = G.mode ? 1 : 1; miko.u.alpha.value = G.mikoA ?? seen; const inn = openAt(flat.uv(5, 6), cam.position);
  G.ghost.update(dt, cam.position); G.bubble.update(dt, cam.position); let n = 0; const sh = (x, z, a, b, ry = 0) => { if (n >= 40) return; O.position.set(x, .0052, z); O.rotation.set(0, ry, 0); O.scale.set(a, 1, b); O.updateMatrix(); bl.setMatrixAt(n++, O.matrix); }; const mk = miko.K * (1 - clamp(miko.y * .6, 0, .5)), long = miko.pose === 'sit' && miko.v < .3 ? .7 : .98; if (miko.y < .06 || !G.gy) sh(miko.pos.x, miko.pos.z, .36 * mk, long * mk, miko.yaw);
  for (const t of Object.values(G.things)) { t.update(dt, miko, t.state === 'home' ? (G.mode ? 1 : openAt(t.home(), cam.position)) : 1); if (t.group.visible && t.state === 'out' && t.pos.y < .6 && t.id !== 'picture') sh(t.pos.x, t.pos.z, .34, .34); }
  for (const g of Object.values(G.guests)) { g.update(dt, cam.position, camF, miko.pos, G.mode); if (g.b.group.visible && g.b.u.alpha.value > .3 && g.b.want.fill > .5 && !g.lift) sh(g.pos.x, g.pos.z, g.H * .52, g.H * .34); } bl.count = n; bl.instanceMatrix.needsUpdate = true; void inn;
  // the music comes from the door
  const dx = out.pos.x - cam.position.x, dz = out.pos.z - cam.position.z, d = Math.hypot(dx, dz) || 1; snd.far = G.mode ? 0 : smooth(1.5, 34, d); snd.pan = G.mode ? 0 : (dx * -camF.z + dz * camF.x) / d; snd.night = env.night.value; snd.update(dt);
  // words
  const a = G.free && G.playing && !ui.open ? G.near : null, H = G.playing && !ui.open && G.free ? [...G.hints] : []; if (a && a.word) H.unshift(['use', a.word]); ui.say(H); ui.frame(); document.body.classList.toggle('dark', env.night.value > .5);
}
function draw() {
  sky.position.copy(cam.position); floor.position.set(cam.position.x, 0, cam.position.z); r.info.reset(); const p = cam.position; under.fov = cam.fov; under.aspect = cam.aspect; under.updateProjectionMatrix(); cam.getWorldDirection(F3); under.position.set(p.x, -p.y, p.z); under.lookAt(p.x + F3.x, -p.y - F3.y, p.z + F3.z); under.layers.set(0); flat.root.visible = unf.value.z > .02 || (dw.value.w > .001);
  if (G.set.quality !== 'Low' || (G.fn & 1)) { r.setRenderTarget(post.mirror); r.clear(); r.render(scene, under); } r.setRenderTarget(post.main); r.clear(); r.render(scene, cam); post.finish(null); for (const g of Object.values(G.guests)) g.after();
}
/** Step the game by hand: n frames of dt, then one picture. */
G.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { inp.read(dt); wishes(); frame(dt); if (i < n - 1) for (const g of Object.values(G.guests)) g.after(); } draw(); };
let last = 0; G.fn = 0; const ms = []; G.ms = ms;
function loop(t) { requestAnimationFrame(loop); if (G.manual) return; let dt = Math.min(.05, (t - last) / 1000 || .016); steady((t - last) / 1000 || .016); last = t; const t0 = performance.now(); inp.read(dt); wishes(); if (ui.open === 'pause' || (ui.open === 'settings' && G.playing)) { ui.say([]); ui.frame(); if (G.stale) { G.stale = false; draw(); } return; } if (DEV.on) dt *= DEV.rate; frame(dt || 1e-6); draw(); G.fn++; ms.push(performance.now() - t0); if (ms.length > 120) ms.shift(); if (DEV.on && DEV.numbers && G.fn % 15 === 0) { G.fps = lerp(G.fps || 60, 1000 / Math.max(1, t - (G.lt || t - 250)) * 15, .6); G.lt = t; ui.num.classList.remove('off'); ui.num.textContent = `${Math.round(G.fps)} fps\n${(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1)} ms\n${r.info.render.calls} calls\n${Math.round(r.info.render.triangles / 1000)}k tris\n${G.W} x ${G.H}`; } else if (!DEV.numbers) ui.num.classList.add('off'); }

// ---- the frame around it ----
G.setting = (k, v) => { G.set[k] = v; store.keep(G.set); if (k === 'quality') { G.soft = 1; pace.tries = 0; size(); } snd.apply({ sound: MUTE ? 0 : G.set.sound, music: MUTE ? 0 : G.set.music }); };
G.devMode = (v) => { DEV.set(v); if (!v) { DEV.fly = false; DEV.rate = 1; DEV.numbers = false; G.dev.toggle(false); if (G.playing) G.play(false); } };
G.play = (fresh) => { if (!MUTE) snd.start(); G.playing = true; ui.close(); inp.lock(); G.free = true; G.cine(null); G.shotK = 0; G.story.begin(fresh); };
G.toTitle = () => { G.story.save(); ui.open = null; ui.stack.length = 0; G.playing = false; G.story.title(); ui.show('title', false); };
G.moment = (title, subtitle) => { try { parent.postMessage({ type: 'limitless:moment', game: 'lite', title, subtitle }, '*'); } catch { /* on its own page */ } };
size(); inp.quiet = MUTE; inp.init(cv); ui.init(G); G.dev = new Dev(G); inp.onUnlock = () => { if (G.playing && !ui.open && !(DEV.on && G.dev.open)) ui.show('pause', false); }; G.setting('sound', G.set.sound); addEventListener('pointerdown', () => { if (!MUTE) snd.start(); }); addEventListener('keydown', () => { if (!MUTE) snd.start(); }); document.addEventListener('visibilitychange', () => { snd.rest(document.hidden); if (document.hidden) G.story?.save(); });
miko.stand = structuredClone(miko.cur); G.story = new Story(G); G.story.title(); ui.show('title', false); G.SPOTS = SPOTS; G.DEV = DEV; G.env = env; G.time = time; G.V = V; requestAnimationFrame(loop);
