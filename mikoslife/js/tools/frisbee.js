// ============================================================================
//  The frisbee (2026-12-14, the owner: "change the tool of the laser pointer or also the bubbles, they're useless, find better tools").
//  It takes the laser pointer's place (Tico's gift; a save that had the laser has this). Carried in her mouth by the rim. G: a flick of
//  the head and it sails off ahead of her, spinning, gliding on its lift, curving a little, sinking as it slows. Run after it: near it in
//  the air she leaps by herself and catches it (a soft tock, her tail going); the people close by turn and wave, and the catch is
//  counted, a few in a row a small line. Missed, it lands and slides flat; walk over it to pick it up. Left lying 30 s, it is back in her
//  mouth by itself. Out in the town, parks and squares best; not in the flat. Its model is tools/held.js SPEC.frisbee (one draw), the
//  same geometry in flight.
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, groundAt, solidAt } from '../core.js';
import { AU } from '../audio.js';
import { dog, people, birds } from '../actors.js';
import { meshFor, pulse, mouthWorld, snapIn, onFrame } from './held.js';

const F = { out: false, m: null, p: new THREE.Vector3(), v: new THREE.Vector3(), spin: 0, curve: 0, air: false, t: 0, lie: 0, streak: 0, best: 0, last: 0, rel: 0 };
const _m = new THREE.Vector3();
function mesh() { if (F.m) return F.m; const h = meshFor('frisbee'); F.m = new THREE.Mesh(h.geometry, h.material); F.m.userData.noFig = true; F.m.name = 'frisbee'; return F.m; }
function say(t) { const m = document.getElementById('mode'); if (!m) return; m.textContent = t; m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { m.style.opacity = 0; }, 2000); }

// ---------------------------------------------------------------- sound: the flick's air, the catch, a landing, a little applause
function air(vol = 0.05) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; const t = c.currentTime, n = c.createBufferSource(); n.buffer = AU.noise; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 0.8;
  b.frequency.setValueAtTime(600, t); b.frequency.exponentialRampToValueAtTime(1500, t + 0.25); const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2200; const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); n.connect(b); b.connect(l); l.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(t, Math.random() * 2); n.stop(t + 0.45); }
function tock(vol = 0.08, f = 230) { const c = AU.ctx; if (!c || !AU.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.3, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(lp); lp.connect(g); g.connect(AU.sfx || AU.master || c.destination); o.start(t); o.stop(t + 0.15); }
function claps(n) { const c = AU.ctx; if (!c || !AU.on || !AU.noise || !n) return; const t0 = c.currentTime + 0.25, out = AU.sfx || AU.master || c.destination;/* (a few soft claps from who saw it, far and warm) */
  for (let i = 0; i < Math.min(14, 4 + n * 3); i++) { const t = t0 + Math.random() * 1.2, s = c.createBufferSource(); s.buffer = AU.noise; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900 + Math.random() * 700; b.Q.value = 1.2;
    const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2000; const g = c.createGain(), v = 0.012 + Math.random() * 0.012; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(b); b.connect(l); l.connect(g); g.connect(out); s.start(t, Math.random() * 2); s.stop(t + 0.08); } }

// ---------------------------------------------------------------- the throw, the flight, the catch
function canThrow() { return !S.indoor && !S.fly && !window.__mikoFly && !dog.ride; }
function use() { if (F.out) { if (!F.air && F.lie > 0) { F.lie = 99; } return; }/* (out and lying: G leaves it, it comes back by itself; nothing to do mid-air) */
  if (!canThrow()) { say(S.indoor ? 'Not in the flat' : 'Not here'); return; }
  pulse('frisbee', 0.42); F.rel = 0.17; }/* (the head winds back, then the flick: it leaves at the snap) */
function release() { if (F.out) return; const m = mesh(); mouthWorld(F.p); const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw), sp = 8 + Math.min(3, dog.speed * 0.5);
  F.v.set(fx * sp + fx * dog.speed * 0.4, 2.0, fz * sp + fz * dog.speed * 0.4); F.curve = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.8); F.spin = 0; F.air = true; F.out = true; F.t = 0; F.lie = 0;
  m.rotation.set(0, 0, 0); m.scale.setScalar(1); if (!m.parent) scene.add(m); m.visible = true; air(); F.last = performance.now(); loop(); }
function home(quiet, snap = true) { if (snap) snapIn(); F.out = false; F.air = false; if (F.m) F.m.visible = false; if (!quiet) tock(0.05, 200); }
function caught() { home(true); tock(0.09, 240); F.streak++; F.best = Math.max(F.best, F.streak); dog.happyT = Math.max(dog.happyT || 0, 2.2);
  let n = 0; for (const p of people || []) { if (!p.g || !p.g.visible || p.opts.skate) continue; if (Math.hypot(p.pos.x - dog.pos.x, p.pos.z - dog.pos.z) < 14) { p.lookT = Math.max(p.lookT || 0, 3.4); n++; } }/* (they turn and wave) */
  claps(n); say(F.streak > 2 ? F.streak + ' in a row' : 'Caught'); dispatchEvent(new CustomEvent('miko-catch', { detail: { streak: F.streak } })); }
let gen = 0; function loop(g = ++gen) { if (!F.out || g !== gen) return; requestAnimationFrame(() => loop(g)); const now = performance.now(), dt = Math.min(0.05, (now - F.last) / 1000); F.last = now; if (!dt) return; step(dt); }
function step(dt) { const m = F.m; F.t += dt;
  if (F.air) { const hs = Math.hypot(F.v.x, F.v.z), lift = Math.min(9.4, 0.135 * hs * hs);/* (lift with the speed: it glides, then sinks as it slows) */
    F.v.y += (lift - 9.8) * dt; F.v.y *= Math.exp(-dt * 0.6); F.v.y = Math.max(F.v.y, hs > 1.5 ? -1.4 : -4);/* (a spinning disc going forward floats down: time to run under it) */ const dr = Math.exp(-dt * 0.32); F.v.x *= dr; F.v.z *= dr;
    const sx = -F.v.z / (hs || 1), sz = F.v.x / (hs || 1); F.v.x += sx * F.curve * dt * Math.min(1, F.t); F.v.z += sz * F.curve * dt * Math.min(1, F.t);/* (the curve, as the spin goes) */
    const nx = F.p.x + F.v.x * dt, nz = F.p.z + F.v.z * dt, ny = F.p.y + F.v.y * dt;
    if (solidAt(nx, nz, ny, 0.1)) { F.v.x *= -0.25; F.v.z *= -0.25; F.v.y = Math.min(F.v.y, 0); tock(0.04, 160); } else { F.p.x = nx; F.p.z = nz; } F.p.y = ny;
    F.spin += dt * 19; m.rotation.set(0, 0, 0); m.rotateY(F.spin); const bank = F.curve * 0.12, pitch = Math.atan2(F.v.y, hs) * 0.4; m.rotation.x = pitch; m.rotation.z = bank;
    // she leaps for it, and catches it near her mouth
    mouthWorld(_m); const d3 = _m.distanceTo(F.p), dx = F.p.x - dog.pos.x, dz = F.p.z - dog.pos.z, dh = Math.hypot(dx, dz), hy = F.p.y - dog.pos.y, ahead = (dx * Math.sin(dog.yaw) + dz * Math.cos(dog.yaw)) / (dh || 1);
    if (dog.grounded) F.leap = false;
    if (F.t > 0.35 && d3 < (F.leap ? 0.62 : 0.46)) { caught(); return; }/* (a generous mouth: a game, not a test; wider mid-leap) */
    const hd = Math.sin(dog.yaw), hz = Math.cos(dog.yaw), close = Math.max(0.5, (dog.speed || 0) - (F.v.x * hd + F.v.z * hz)), tc = Math.min(0.45, Math.max(0.12, (dh - 0.27) / close));
    if (F.t > 0.35 && dog.grounded && !F.leap && ahead > 0.3 && dh < 0.5 + close * 0.45 && hy > 0.6 && hy < 1.9 && F.v.y < 0.5 && !dog.ride) {
      const need = hy + F.v.y * tc - 0.54; if (need > 0.08) { dog.vy = Math.min(6, Math.max(2.4, (need + 7.5 * tc * tc) / tc)); dog.grounded = false; F.leap = true; } }/* (the leap, timed: up to where the disc will be when she gets there, gravity 15 as in actors.js) */
    const gy = groundAt(F.p.x, F.p.z, F.p.y + 0.3, 0.05); if (F.p.y <= gy + 0.012) { F.p.y = gy + 0.012; F.air = false; F.lie = 0.0001; F.streak = 0; F.v.y = 0; tock(0.035, 150); }/* (missed: it lands, the streak is over) */
    for (const b of birds || []) { if (b.kind !== 'pigeon' || b.state !== 'ground' || !b.g || !b.g.visible) continue; if (Math.hypot(b.pos.x - F.p.x, b.pos.z - F.p.z) < 1.5 && F.p.y - b.pos.y < 1) { if (!(b.scare > 0)) b.scare = 0.05 + Math.random() * 0.25; } }/* (pigeons under it lift off) */ }
  else {/* sliding to a stop, flat, then lying there */ const f = Math.exp(-dt * 4); F.v.x *= f; F.v.z *= f; const nx = F.p.x + F.v.x * dt, nz = F.p.z + F.v.z * dt; if (!solidAt(nx, nz, F.p.y + 0.05, 0.1)) { F.p.x = nx; F.p.z = nz; }
    F.p.y = groundAt(F.p.x, F.p.z, F.p.y + 0.3, 0.05) + 0.012; F.spin += dt * 19 * Math.hypot(F.v.x, F.v.z) / 6; m.rotation.set(0, F.spin, 0); F.lie += dt;
    if (Math.hypot(F.p.x - dog.pos.x, F.p.z - dog.pos.z) < 0.42 && Math.abs(F.p.y - dog.pos.y) < 0.5) { home(); return; }/* (walked over: picked up) */
    if (F.lie > 30 || Math.hypot(F.p.x - dog.pos.x, F.p.z - dog.pos.z) > 150 || S.indoor) { home(false, false); return; }/* (left: back by itself, with its toss) */ }
  m.position.copy(F.p); }
setInterval(() => { if (F.out && performance.now() - F.last > 400) loop(); }, 400);/* (a stopped frame chain started again) */
onFrame(dt => { if (F.rel > 0 && (F.rel -= dt) <= 0) { F.rel = 0; release(); } });/* (the flick on the game's own clock, not a timer: it waits through a pause) */
register({ id: 'frisbee', name: 'Frisbee', takes: ['mouth', 'paws'],
  icon: '<ellipse cx="24" cy="26" rx="17" ry="7"/><path d="M7 26c0 4 7.6 7 17 7s17-3 17-7"/><ellipse cx="24" cy="24.6" rx="8" ry="3"/><path d="M33 13c3 1 5 2.6 6 4.5M29 10.5c1.5.3 2.8.8 4 1.4"/>',
  active: () => F.out, use, stop: () => { if (F.out) home(true, false); F.rel = 0; } });
window.__mikoFris = F;/* (tests; tools/held.js: in her mouth unless it's out) */
