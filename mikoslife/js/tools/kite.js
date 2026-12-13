// ============================================================================
//  The kite (2026-12-13, the owner, for the quests: "flies only in open parks, such as the Champ-de-Mars, on a string with wind sway;
//  elsewhere a gentle line"). Its pocket key lets it up or reels it in. Open sky: outdoors, on a lawn or an open square (world.js mask),
//  with nothing solid around her within a dozen metres. It rides downwind on 18 m of string (core.js WIND), swaying and dipping; the
//  string sags. Leave the open and it comes down by itself. Two draws: the kite with its tail, and the string.
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, solidAt, WIND } from '../core.js';
import { AU } from '../audio.js';
import { dog } from '../actors.js';
import { maskAt, M } from '../world.js';

const K = { on: false, g: null, str: null, t: 0, len: 0, away: 0, last: 0, p: new THREE.Vector3() };
const NS = 18;/* (string points) */
function openSky() { if (S.indoor || S.fly) return false; const x = dog.pos.x, z = dog.pos.z, c = maskAt(x, z); if (c !== M.PARK && c !== M.FREE) return false;
  const y = dog.pos.y + 1.2; for (const r of [3, 7, 12]) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + r; if (solidAt(x + Math.cos(a) * r, z + Math.sin(a) * r, y, 0.2)) return false; } return true; }
function build() { if (K.g) return; const g = new THREE.Group(), w = 0.9, h = 1.3;
  const geo = new THREE.BufferGeometry(), P = [0, h * 0.62, 0, -w, 0.12, 0, 0, -h * 0.38, 0, 0, h * 0.62, 0, 0, -h * 0.38, 0, w, 0.12, 0];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute([.86, .27, .22, .86, .27, .22, .86, .27, .22, .96, .78, .3, .96, .78, .3, .96, .78, .3], 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true })));
  const tail = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(10 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xf2e9d4 })); tail.frustumCulled = false; g.add(tail); K.tail = tail;
  K.g = g; K.str = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3)), new THREE.LineBasicMaterial({ color: 0xe8e2d4, transparent: true, opacity: 0.7 })); K.str.frustumCulled = false; }
function say(t) { const m = document.getElementById('mode'); if (!m) return; m.textContent = t; m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { m.style.opacity = 0; }, 2200); }
function whoosh() { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; const t = c.currentTime, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = AU.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); n.connect(f); f.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(t); n.stop(t + 0.75); }
function on() { if (!openSky()) { say('Needs open sky'); return; } build(); scene.add(K.g, K.str); K.on = true; K.len = 1; K.away = 0; whoosh(); loop(); }
function off(why) { if (!K.on) return; K.on = false; if (K.g) scene.remove(K.g, K.str); if (why) say(why); }
const hand = new THREE.Vector3(), tmp = new THREE.Vector3();
let gen = 0; function loop(g = ++gen) { if (!K.on || g !== gen) return; requestAnimationFrame(() => loop(g)); const now = performance.now(), dt = Math.min(0.05, (now - (K.last || now)) / 1000); K.last = now; K.t += dt;
  if (openSky()) K.away = 0; else if ((K.away += dt) > 1.5) { off('Needs open sky'); return; }
  K.len = Math.min(18, K.len + dt * 6);/* (it climbs out on the string) */
  const wl = Math.hypot(WIND.x, WIND.z) || 1, wx = WIND.x / wl, wz = WIND.z / wl, t = K.t, s = 0.6 + (WIND.s || 0.5) * 0.5;
  const sway = Math.sin(t * 0.9) * 0.35 + Math.sin(t * 2.3) * 0.12, el = 0.72 + Math.sin(t * 0.6) * 0.1 * s;
  hand.set(dog.pos.x + Math.sin(dog.yaw) * 0.3, dog.pos.y + 0.32, dog.pos.z + Math.cos(dog.yaw) * 0.3);
  const ca = Math.cos(sway), sa = Math.sin(sway), dx = wx * ca - wz * sa, dz = wx * sa + wz * ca;
  K.p.set(hand.x + dx * K.len * Math.cos(el), hand.y + K.len * Math.sin(el), hand.z + dz * K.len * Math.cos(el));
  K.g.position.copy(K.p); K.g.lookAt(hand); K.g.rotateZ(Math.sin(t * 2.7) * 0.3);
  const a = K.str.geometry.attributes.position; for (let i = 0; i < NS; i++) { const u = i / (NS - 1); tmp.lerpVectors(hand, K.p, u); tmp.y -= Math.sin(u * Math.PI) * K.len * 0.06; a.setXYZ(i, tmp.x, tmp.y, tmp.z); } a.needsUpdate = true;
  const ta = K.tail.geometry.attributes.position; for (let i = 0; i < 10; i++) ta.setXYZ(i, Math.sin(t * 4 + i * 0.7) * 0.08 * i / 9, -0.5 - i * 0.24, 0.02 * i); ta.needsUpdate = true; }
setInterval(() => { if (K.on && performance.now() - K.last > 400) loop(); }, 400);/* (a stopped frame chain started again) */
register({ id: 'kite', name: 'Kite', takes: ['paws', 'mouth'],
  icon: '<path d="M24 5 L37 20 L24 35 L11 20 Z"/><path d="M24 5 V35 M11 20 H37"/><path d="M24 35 c-3 3 3 5 0 8"/>',
  active: () => K.on, use: () => K.on ? off() : on(), stop: () => off() });
window.__mikoKite = Object.assign(K, { openSky });/* (tests) */
