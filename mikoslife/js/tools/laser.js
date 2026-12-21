// ============================================================================
//  The laser pointer (2026-12-13, the owner: "laser pointer", cats and critters react). Its pocket key clicks it on and off.
//  The red dot goes where she looks: ahead of her along the view, further as the camera lifts (mouse up), with the small tremor of a
//  held light. A thin beam from her muzzle, faint, only seen up close. Cats within 12 m turn to it, creep, and pounce when it rests;
//  rats and raccoons chase it in little runs. window.__mikoLaser {on, p} for anything else that wants to look.
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, camera, groundAt } from '../core.js';
import { AU, recPlay } from '../audio.js';
import { dog, cats, critters, birds } from '../actors.js';
import { APT } from '../world.js';
import { camRay, camColReady } from '../camcol.js';

const L = { on: false, p: new THREE.Vector3(), still: 0, prev: new THREE.Vector3(), g: null, t: 0 };
function build() { if (L.g) return L.g; const g = new THREE.Group(); g.userData.noFig = true;
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,240,1)'); gr.addColorStop(0.12, 'rgba(255,60,50,1)'); gr.addColorStop(0.35, 'rgba(255,30,30,.35)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64);
  const tx = new THREE.CanvasTexture(c), dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  dot.scale.setScalar(0.16); dot.renderOrder = 5; g.add(dot); L.dot = dot;
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const beam = new THREE.Line(bg, new THREE.LineBasicMaterial({ color: 0xff4038, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending })); beam.frustumCulled = false; g.add(beam); L.beam = beam;
  return L.g = g; }
function click(f = 2600) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; if (recPlay('penclick', { vol: 0.08, rate: f > 2000 ? 1.08 : 0.94, vary: 0.03 })) return;/* (2026-12-21: a real pen-light's click first, BigSoundBank CC0) */ const t = c.currentTime, n = c.createBufferSource(); n.buffer = AU.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 4;
  const g = c.createGain(); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); n.connect(bp); bp.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(t, Math.random()); n.stop(t + 0.04); }
function on() { build(); scene.add(L.g); L.on = true; click(); loop(); }
function off() { if (!L.on) return; L.on = false; if (L.g) scene.remove(L.g); click(1800); }
const _f = new THREE.Vector3();
let last = 0;
let gen = 0; function loop(g = ++gen) { if (!L.on || g !== gen) return; requestAnimationFrame(() => loop(g)); const now = performance.now(), dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; L.t += dt;
  camera.getWorldDirection(_f); const pitch = Math.asin(Math.max(-1, Math.min(1, -_f.y))), hx = _f.x, hz = _f.z, hl = Math.hypot(hx, hz) || 1;
  const dist = Math.max(0.9, Math.min(16, 1.4 + (0.55 - pitch) * 16));/* (the camera lifts: the dot runs out ahead) */
  const tr = 0.025 + Math.min(0.06, dist * 0.004), x = dog.pos.x + hx / hl * dist + Math.sin(L.t * 7.3) * tr + Math.sin(L.t * 13.1) * tr * 0.5, z = dog.pos.z + hz / hl * dist + Math.cos(L.t * 6.1) * tr;
  let y = groundAt(x, z, dog.pos.y + 1.2, 0.03) + 0.02; L.p.set(x, y, z);
  if (cast()) { L.p.copy(_h); L.p.x += Math.sin(L.t * 7.3) * tr * 0.4; L.p.z += Math.cos(L.t * 6.1) * tr * 0.4; }/* (where the middle of the view meets the town, when it does) */
  const px = L.p.x, py = L.p.y, pz = L.p.z; L.dot.position.copy(L.p); L.dot.scale.setScalar(0.12 + Math.sin(L.t * 30) * 0.008 + Math.min(0.2, L.p.distanceTo(camera.position) * 0.006));
  const a = L.beam.geometry.attributes.position.array, fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw); a[0] = dog.pos.x + fx * 0.3; a[1] = dog.pos.y + 0.5; a[2] = dog.pos.z + fz * 0.3; a[3] = px; a[4] = py; a[5] = pz; L.beam.geometry.attributes.position.needsUpdate = true;
  if (S.indoor !== undefined) L.beam.material.opacity = S.indoor ? 0.22 : 0.12;
  const mv = L.p.distanceTo(L.prev); L.prev.copy(L.p); L.still = mv < 0.02 ? L.still + dt : 0;
  react(dt); }

/* the look's ray: the walls by camcol.js's grid, the ground (kerbs, steps, tops) marched out to it; in the flat, a ray against the flat */
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _v = new THREE.Vector3(), _h = new THREE.Vector3(), RC = new THREE.Raycaster(); let cf = 0, chit = false;
function cast() { if (S.indoor && (cf++ & 1)) return chit; camera.getWorldPosition(_o); camera.getWorldDirection(_d); let tMax = 40; chit = false;
  if (S.indoor) { if (!APT.group) return false; RC.set(_o, _d); RC.near = 0.3; RC.far = 14; RC.camera = camera;/* (2026-12-14: the flat's sprites need it, or every frame threw and the dot never moved) */ const h = RC.intersectObject(APT.group, true).find(i => i.object.visible && !i.object.userData.noFig);
    if (!h) return false; _h.copy(h.point).addScaledVector(_d, -0.03); return chit = true; }
  if (camColReady()) tMax = Math.min(tMax, camRay(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, tMax));
  let t0 = 0.4, st = 0.2; for (let t = t0; t <= tMax; t += st) { _v.copy(_o).addScaledVector(_d, t);
    if (_v.y <= groundAt(_v.x, _v.z, _v.y + 0.02, 0.02)) { let a = t0, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; _v.copy(_o).addScaledVector(_d, m); if (_v.y <= groundAt(_v.x, _v.z, _v.y + 0.02, 0.02)) b = m; else a = m; }
      _h.copy(_o).addScaledVector(_d, b); _h.y = groundAt(_h.x, _h.z, _h.y + 0.05, 0.02) + 0.02; return chit = true; }
    t0 = t; st = Math.min(1, 0.2 + t * 0.03); }
  if (tMax < 40) { _h.copy(_o).addScaledVector(_d, tMax - 0.03); return chit = true; } return false; }

/* who sees it: cats watch, creep and pounce; rats and raccoons give chase */
function react(dt) {
  for (const c of cats || []) { const g = c.g; if (!g || !g.visible || c.jumpT > 0) continue; const dx = L.p.x - g.position.x, dz = L.p.z - g.position.z, d = Math.hypot(dx, dz); if (d > 12 || Math.abs(L.p.y - g.position.y) > 2.5) continue;
    const want = Math.atan2(dx, dz); let a = want - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 5); c.hissT = 0;
    if (d > 0.4 && d < 4 && L.still > 0.35 && Math.random() < dt * 1.5) { c.from = g.position.clone(); c.to = new THREE.Vector3(L.p.x, L.p.y - 0.02, L.p.z); c.jumpT = 0.9; L.still = -1.5; }/* (it rested: pounce) */
    else if (d > 1.2 && d < 8) { const s = Math.min(d - 1, 1.1 * dt); g.position.x += dx / d * s; g.position.z += dz / d * s; } }
  for (const r of critters || []) { if (!r.g || !r.g.visible || r.state === 'flee') continue; const d = Math.hypot(L.p.x - r.pos.x, L.p.z - r.pos.z); if (d > 9) continue;
    if (r.state !== 'wander' || r.timer < 0.3) { r.state = 'wander'; r.timer = 1.6; } r.target.set(L.p.x, 0, L.p.z); }
  for (const b of birds || []) { if (b.kind !== 'pigeon' || b.state !== 'ground' || !b.g || !b.g.visible) continue; const dx = L.p.x - b.pos.x, dz = L.p.z - b.pos.z, d = Math.hypot(dx, dz);
    if (d > 9 || d < 0.15) continue; b.yaw = Math.atan2(dx, dz); b.hop = true; b.timer = Math.max(b.timer, 0.5); b.home.set(L.p.x, b.home.y, L.p.z); const s = Math.min(d, 0.9 * dt); b.pos.x += dx / d * s; b.pos.z += dz / d * s; }/* (pigeons hop over to peck at it) */
}

register({ id: 'laser', name: 'Laser pointer', takes: ['paws'],
  icon: '<path d="M8.8 30.2l19.9-7.3M10.7 35.4l20-7.3M8.8 30.2c-1.7.7-2.5 2.3-1.9 3.5s2 2.3 3.8 1.7M28.7 22.9c1.6-.6 3.2.3 3.6 1.4s-.1 3.1-1.6 3.7"/><path d="M14.6 31.6l2-.8"/><path d="M33.6 21.6l6.4-2.4"/><path d="M39.8 19.1Q39.5 18.4 39.8 17.7Q40.0 17.1 40.7 16.8Q41.3 16.4 42.0 16.5Q42.7 16.7 43.1 17.3Q43.6 17.8 43.4 18.5Q43.5 19.3 43.0 19.8Q42.4 20.3 41.7 20.3Q41.0 20.4 40.5 19.8Q39.8 19.5 39.7 18.8"/>',/* (drawn in ink, 2026-12-14) */
  active: () => L.on, use: () => L.on ? off() : on(), stop: off });
window.__mikoLaser = L;
/* (2026-12-13: a frame chain that stopped, a skipped frame, a hidden tab: started again, the old chain retired by its generation) */
setInterval(() => { if (L.on && performance.now() - last > 400) loop(); }, 400);
