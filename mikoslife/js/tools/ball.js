// ============================================================================
//  The soccer ball (2026-12-13, the owner: "a soccer ball where you can equip and play and drop and kick, and all you need to do is press
//  G to call back your ball and you can see it, but even if you don't, after 30 seconds of not using it while having it equipped, it
//  resets back in your inventory so you never lose it").
//  Its pocket key: in the bag, she drops it at her front paws with a little bounce; out and near, she kicks it (a low pass, or a lofted
//  one while running); out and far, nothing but a look. She dribbles it by walking into it. G calls it back: it rolls, then hops, to her
//  and is pocketed. Thirty seconds untouched and it is back in the bag by itself (a soft pop where it was).
//  Real-ish: gravity, bounces that lose a third, rolling friction, walls (core.js solidAt) turn it back, the ground followed (groundAt).
//  A size 5 ball, 22 cm, its panels drawn on a small canvas (one draw call).
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, groundAt, solidAt } from '../core.js';
import { AU, recPlay } from '../audio.js';
import { dog } from '../actors.js';
import { mouthWorld, onFrame, pawKick } from './held.js';

const RAD = 0.11, IDLE = 30, B = { out: false, m: null, p: new THREE.Vector3(), v: new THREE.Vector3(), touch: 0, call: 0, fade: 0, last: 0, spin: new THREE.Vector3() };
function tex() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#f4f1ea'; q.fillRect(0, 0, 256, 128);
  q.fillStyle = '#1c1b1f'; const pent = (x, y, r) => { q.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; q.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9); } q.closePath(); q.fill(); };
  for (const [x, y] of [[32, 30], [96, 64], [160, 30], [224, 64], [32, 100], [160, 100], [96, 8], [224, 8], [96, 122], [224, 122]]) pent(x, y, 15);
  q.strokeStyle = 'rgba(30,30,34,.35)'; q.lineWidth = 1.5; for (let x = 0; x < 256; x += 32) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 16, 128); q.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function mesh() { if (B.m) return B.m; const m = new THREE.Mesh(new THREE.SphereGeometry(RAD, 20, 14), new THREE.MeshLambertMaterial({ map: tex() })); m.userData.noFig = true; m.name = 'soccerball';
  const sh = new THREE.Mesh(new THREE.CircleGeometry(RAD * 1.1, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.userData.noFig = true; m.userData.sh = sh;
  return B.m = m; }

// ---------------------------------------------------------------- sound: the thump of a kick, a bounce's knock
/* (2026-12-21: real takes first, BigSoundBank CC0: a ball kicked (the hard ones), a ball bouncing (the rest), a pop as it's put away; the made ones while they load) */
function thud(vol, f = 140) { const c = AU.ctx; if (!c || !AU.on) return; if (recPlay(vol >= 0.2 ? 'kick' : 'bounce', { vol: vol * (vol >= 0.2 ? 0.55 : 0.8), rate: f > 220 ? 1.1 : 1, vary: 0.05 })) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.09);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(g); g.connect(AU.sfx || AU.master || c.destination); o.start(t); o.stop(t + 0.16);
  if (AU.noise) { const n = c.createBufferSource(); n.buffer = AU.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; const ng = c.createGain(); ng.gain.setValueAtTime(vol * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); n.connect(bp); bp.connect(ng); ng.connect(AU.sfx || AU.master || c.destination); n.start(t, Math.random()); n.stop(t + 0.06); } }
function pop() { const c = AU.ctx; if (!c || !AU.on) return; if (recPlay('pop', { vol: 0.07, vary: 0.06 })) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1300, t + 0.12);
  g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(AU.sfx || AU.master || c.destination); o.start(t); o.stop(t + 0.22); }

// ---------------------------------------------------------------- out, kicked, called, back
function drop() { const m = mesh(); const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw); mouthWorld(B.p); B.p.x += fx * 0.06; B.p.z += fz * 0.06; B.p.y -= 0.02; B.v.set(fx * 0.9, 0.6, fz * 0.9);/* (2026-12-14: let go from her mouth, tools/held.js) */
  m.scale.setScalar(1); scene.add(m); scene.add(m.userData.sh); B.out = true; B.call = 0; B.fade = 0; B.touch = performance.now(); B.last = 0; loop(); }
function home(quiet) { if (!B.m) return; scene.remove(B.m); scene.remove(B.m.userData.sh); B.out = false; B.call = 0; B.fade = 0; if (!quiet) pop(); }
const dist = () => Math.hypot(B.p.x - dog.pos.x, B.p.z - dog.pos.z);
function kick() { B.kick = 1; setTimeout(kickNow, 110); }/* (the paw swings, then the ball goes) */
function kickNow() { const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw), run = dog.speed > 3, sp = run ? 9 : 6.2; B.v.set(fx * sp + B.v.x * 0.2, run ? 3.4 : 1.2, fz * sp + B.v.z * 0.2); B.touch = performance.now(); thud(run ? 0.32 : 0.24); }
function callBack() { if (!B.out) return; B.call = 0.0001; B.touch = performance.now(); B.from = B.p.clone(); B.callT = Math.min(1.4, 0.5 + dist() * 0.05); }
let last = 0;
let gen = 0; function loop(g = ++gen) { if (!B.out || g !== gen) return; requestAnimationFrame(() => loop(g)); const now = performance.now(), dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (!dt) return; step(dt, now); }
function step(dt, now) { const m = B.m;
  if (B.call > 0) {/* called: it comes home in a few low hops */ B.call += dt / B.callT; const k = Math.min(1, B.call), e = k * k * (3 - 2 * k), tx = dog.pos.x, tz = dog.pos.z;
    B.p.x = B.from.x + (tx - B.from.x) * e; B.p.z = B.from.z + (tz - B.from.z) * e; B.p.y = B.from.y + (dog.pos.y + 0.3 - B.from.y) * e + Math.abs(Math.sin(k * Math.PI * 3)) * 0.35 * (1 - k);
    m.rotation.x += dt * 14; if (k >= 1) { home(); window.__mikoBallHome && window.__mikoBallHome(); } place(); return; }
  if (S.indoor !== B.indoor && B.indoor !== undefined) { home(true); B.indoor = S.indoor; return; } B.indoor = S.indoor;
  B.v.y -= 9.8 * dt; const nx = B.p.x + B.v.x * dt, nz = B.p.z + B.v.z * dt, ny = B.p.y + B.v.y * dt;
  if (solidAt(nx, B.p.z, ny + RAD, RAD * 0.8)) { B.v.x *= -0.55; if (Math.abs(B.v.x) > 1) thud(0.08, 240); } else B.p.x = nx;
  if (solidAt(B.p.x, nz, ny + RAD, RAD * 0.8)) { B.v.z *= -0.55; if (Math.abs(B.v.z) > 1) thud(0.08, 240); } else B.p.z = nz;
  const g = groundAt(B.p.x, B.p.z, B.p.y + 0.3, RAD * 0.5); B.p.y = ny;
  if (B.p.y <= g + RAD) { B.p.y = g + RAD; if (B.v.y < -1.2) thud(Math.min(0.18, -B.v.y * 0.03), 200); B.v.y = B.v.y < -0.6 ? -B.v.y * 0.62 : 0; const f = Math.exp(-dt * 1.1); B.v.x *= f; B.v.z *= f; }
  else { const f = Math.exp(-dt * 0.08); B.v.x *= f; B.v.z *= f; }
  if (B.p.y < g - 2) { B.p.y = g + 0.5; B.v.set(0, 0, 0); }
  // she walks into it: a dribble, the ball a step ahead
  const dx = B.p.x - dog.pos.x, dz = B.p.z - dog.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.32 && Math.abs(B.p.y - dog.pos.y) < 0.6) { const ux = dx / (d || 1), uz = dz / (d || 1), sp = Math.max(dog.speed || 0, 0.6) * 1.25;
    B.p.x = dog.pos.x + ux * 0.32; B.p.z = dog.pos.z + uz * 0.32; B.v.x = ux * sp + Math.sin(dog.yaw) * sp * 0.3; B.v.z = uz * sp + Math.cos(dog.yaw) * sp * 0.3; B.touch = now; if (sp > 1.2 && now - B.last > 260) { thud(0.07, 260); B.last = now; } }
  // rolling: it turns with the ground it covers
  const hs = Math.hypot(B.v.x, B.v.z); if (hs > 0.01) { const ax = new THREE.Vector3(B.v.z, 0, -B.v.x).normalize(); m.rotateOnWorldAxis(ax, hs * dt / RAD); }
  // 30 s untouched: back in the bag
  if (now - B.touch > IDLE * 1000 || d > 120) { B.fade += dt * 3; m.scale.setScalar(Math.max(0.01, 1 - B.fade)); if (B.fade >= 1) home(); }
  place(); }
function place() { const m = B.m; m.position.copy(B.p); const sh = m.userData.sh, g = groundAt(B.p.x, B.p.z, B.p.y, 0.05); sh.position.set(B.p.x, g + 0.012, B.p.z); const h = Math.max(0, B.p.y - RAD - g);
  sh.material.opacity = 0.28 * Math.max(0, 1 - h * 0.8) * (m.scale.x); }

/* (2026-12-13, the owner: G is the tools' key now: inventory.js act() kicks it when it's at her paws, calls it back from afar) */
register({ id: 'ball', name: 'Soccer ball', takes: ['feet'],
  icon: '<path d="M31.5 9.3Q37.0 12.4 39.0 18.4Q41.4 24.3 38.3 29.9Q36.6 36.0 31.0 38.9Q25.1 41.4 19.1 39.3Q13.0 37.5 10.5 31.7Q6.7 26.5 7.9 20.3Q9.6 14.2 15.0 10.8Q20.1 7.0 26.2 8.6Q32.6 8.9 36.8 13.6"/><path d="M24 17.3l6 4.4-2.2 6.9h-7.5l-2.2-6.9z"/><path d="M24 17.3V8.4M30 21.7l8.3-2.9M27.8 28.6l4.8 7.2M20.3 28.6l-4.8 7.2M18 21.7l-8.4-3"/>',/* (drawn in ink, 2026-12-14) */
  active: () => B.out, near: () => B.out && B.call <= 0 && dist() < 1.3,
  use: () => { if (!B.out) { drop(); thud(0.1, 180); return; } if (B.call > 0) return; if (dist() < 1.3) kick(); else callBack(); },
  stop: () => { if (B.out && B.call <= 0) callBack(); } });
window.__mikoBall = Object.assign(B, { mesh });/* (for tests; tools/held.js: the ball in her mouth, the same mesh's geometry) */
/* (2026-12-14, the owner: "revamp all tool animations") the kick: a fore paw swung through it */
onFrame((dt, t, add) => { if (!(B.kick > 0)) return; B.kick = Math.max(0, B.kick - dt / 0.32); pawKick(add, 1 - B.kick); });
/* (2026-12-13: a frame chain that stopped, a skipped frame, a hidden tab: started again, the old chain retired by its generation) */
setInterval(() => { if (B.out && performance.now() - last > 400) loop(); }, 400);
