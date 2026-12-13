// ============================================================================
//  The skateboard (2026-12-13, the owner, for the quests: "Miko rides faster on streets and pavement and steps off on grass, stairs and
//  water. A little board under her and a rolling sound"). Its pocket key steps her on or off. On it, her pace is half again (actors.js
//  dog.spdK); the town's mask says what's under her (world.js maskAt): roads, pavements, bridges and squares roll; grass, water and the flat
//  don't, and a step up or down of more than a kerb (stairs) pops her off. Off it, the board is tucked away; she can step on again anywhere
//  it rolls. One merged mesh (deck, trucks, four wheels), a rolling hiss that follows the speed.
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene } from '../core.js';
import { AU } from '../audio.js';
import { dog } from '../actors.js';
import { maskAt, M } from '../world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const K = { on: false, m: null, snd: null, y: 0, t: 0, last: 0 };
const rolls = () => { if (S.indoor) return false; const c = maskAt(dog.pos.x, dog.pos.z); return c === M.ROAD || c === M.WALK || c === M.BRIDGE || c === M.FREE || c === M.TRENCH; };
function build() { if (K.m) return K.m; const parts = [], col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), C = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); parts.push(g); };
  col(new THREE.BoxGeometry(0.19, 0.014, 0.78).translate(0, 0.052, 0), 0x2f6f8f);/* the deck, painted */
  col(new THREE.BoxGeometry(0.192, 0.004, 0.72).translate(0, 0.061, 0), 0x1b1b1e);/* its grip tape */
  for (const z of [-0.27, 0.27]) { col(new THREE.BoxGeometry(0.13, 0.016, 0.03).translate(0, 0.037, z), 0xb8bcc4);/* the trucks */
    for (const x of [-0.085, 0.085]) col(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 10).rotateZ(Math.PI / 2).translate(x, 0.026, z), 0xf2e9d4); }/* the wheels */
  const g = mergeGeometries(parts); parts.forEach(p => p.dispose()); K.m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); K.m.userData.noFig = true; K.m.name = 'skateboard'; return K.m; }
function sound(v) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; if (!K.snd) { const n = c.createBufferSource(); n.buffer = AU.noise; n.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.8;
    const g = c.createGain(); g.gain.value = 0; n.connect(bp); bp.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(); K.snd = { n, g, bp }; }
  const t = c.currentTime; K.snd.g.gain.setTargetAtTime(v ? Math.min(0.09, 0.012 + dog.speed * 0.012) : 0, t, 0.08); K.snd.bp.frequency.setTargetAtTime(260 + dog.speed * 40, t, 0.1); }
function clack() { const c = AU.ctx; if (!c || !AU.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.06);
  g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g); g.connect(AU.sfx || AU.master || c.destination); o.start(t); o.stop(t + 0.1); }
function say(t) { const m = document.getElementById('mode'); if (!m) return; m.textContent = t; m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { m.style.opacity = 0; }, 2000); }
function on() { if (!rolls()) { say(S.indoor ? 'Not in the flat' : 'Needs pavement'); return; } build(); scene.add(K.m); K.on = true; K.y = dog.pos.y; dog.spdK = 1.5; clack(); loop(); }
function off(why) { if (!K.on) return; K.on = false; dog.spdK = 1; if (K.m) scene.remove(K.m); sound(false); clack(); if (why) say(why); }
let gen = 0; function loop(g = ++gen) { if (!K.on || g !== gen) return; requestAnimationFrame(() => loop(g)); const now = performance.now(), dt = Math.min(0.05, (now - (K.last || now)) / 1000); K.last = now;
  const dy = dog.pos.y - K.y; K.y = dog.pos.y;
  if (!rolls()) { off(S.indoor ? '' : 'Off the board'); return; }/* (grass, water, the flat: she steps off) */
  if (dog.grounded && Math.abs(dy) > 0.13 && dt > 0) { off('Off the board'); return; }/* (stairs: a step more than a kerb) */
  K.t += dt * dog.speed; const m = K.m; m.position.set(dog.pos.x, (dog.ry ?? dog.pos.y) - 0.01, dog.pos.z); m.rotation.set(0, dog.yaw, Math.sin(K.t * 2.2) * 0.04 * Math.min(1, dog.speed / 3)); sound(dog.grounded && dog.speed > 0.3); }
setInterval(() => { if (K.on && performance.now() - K.last > 400) loop(); }, 400);/* (a stopped frame chain started again) */
register({ id: 'skateboard', name: 'Skateboard', takes: ['paws', 'feet'],
  icon: '<path d="M6 20c2 4 4 5 8 5h20c4 0 6-1 8-5"/><circle cx="15" cy="31" r="3"/><circle cx="33" cy="31" r="3"/>',
  active: () => K.on, use: () => K.on ? off() : on(), stop: () => off() });
window.__mikoSkate = K;/* (tests) */
