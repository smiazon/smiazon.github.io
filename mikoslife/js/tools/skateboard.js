// ============================================================================
//  The skateboard (2026-12-13, the owner, for the quests: "Miko rides faster on streets and pavement and steps off on grass, stairs and
//  water"). Its use (G) steps her on or off. On it, her pace is half again (actors.js dog.spdK) and she glides to a stop; the town's mask
//  says what's under her (world.js maskAt): roads, pavements, bridges and squares roll; grass, water and the flat don't, and a step of more
//  than a kerb (stairs) takes her off.
//  (2026-12-14, the owner: "skateboard sound is horrible and model is bad, there should be no walking sound while skating, make it very
//  asmr friendly and aesthetic"):
//  - The board: a cruiser, 62 cm, a shaped deck with kick tails both ends and a little concave, grip on top, maple plies at the edge, a
//    painted underside (teal, a cream band, rust at the tails), two trucks (baseplate, bushings, hanger), four rounded cream wheels that
//    turn with the ground she covers. Three draws: the deck and trucks, and each axle's pair of wheels (shared geometry).
//  - Miko on it: no stride and no steps (actors.js/miko.js dog.skate): front paws forward, hind ones back, a soft crouch, head up; she
//    and the board lean into a turn; now and then a hind paw goes down to the street and pushes. On: the board drops ahead with a soft
//    knock and she hops on. Off: she hops down and it flips back up into her mouth (tools/held.js).
//  - Its sound: tools/skatesound.js (a warm roll that opens with speed, cobbles as a soft rumble, ticks over the joints, a scuff for a push).
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, groundAt } from '../core.js';
import { AU, recPlay, recBuf } from '../audio.js';
import { dog, D } from '../actors.js';
import { maskAt, surfaceAt, onPathDeck, M } from '../world.js';
import { kit, MAT, PAL, onFrame } from './held.js';
import { makeRoll } from './skatesound.js';

const DECK_H = 0.055, WR = 0.027, AX = 0.2;/* deck bottom over the ground, wheel radius, the axles from the middle */
const K = { on: false, k: 0, g: null, wheels: [], snd: null, y: 0, last: 0, push: 0, pushT: 9, pv: 0, lean: 0, d: 0, seamAt: 1.5, sT: 0, hop: 0, drop: 0, tm: 0 };
const rolls = () => { if (S.indoor) return false; const c = maskAt(dog.pos.x, dog.pos.z); return c === M.ROAD || c === M.WALK || c === M.BRIDGE || c === M.FREE || c === M.TRENCH || onPathDeck(dog.pos.x, dog.pos.z, dog.pos.y); };/* (2026-12-28: and the footbridges' decks, whatever lies under them) */

// ---------------------------------------------------------------- the board
let DECK = null, WHEEL = null;
function deckGeo() { const L = 0.31, W = 0.083, T = 0.011, N = 30, Mx = 7, P = [], C = [], col = new THREE.Color();
  const ky = z => { const a = Math.abs(z); return a < 0.19 ? 0 : Math.pow((a - 0.19) / 0.12, 2) * 0.036; };/* the kicks */
  const wd = z => { const a = Math.abs(z); return a < 0.22 ? W : Math.max(0.014, W * Math.sqrt(Math.max(0, 1 - Math.pow((a - 0.22) / 0.092, 2)))); };/* the rounded nose and tail */
  const zs = [...Array(N + 1)].map((_, i) => -L + 0.002 + (2 * L - 0.004) * (0.5 - 0.5 * Math.cos(Math.PI * i / N)));/* (finer at the ends, where it curves) */
  const tri = (a, b, c, hex) => { P.push(...a, ...b, ...c); col.set(hex); for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b); };
  const top = (i, j) => { const z = zs[i], w = wd(z), x = -w + 2 * w * j / Mx; return [x, ky(z) + T + 0.003 * Math.pow(x / W, 2), z]; };
  const bot = (i, j) => { const z = zs[i], w = wd(z), x = -w + 2 * w * j / Mx; return [x, ky(z) + 0.002 * Math.pow(x / W, 2), z]; };
  const under = z => { const a = Math.abs(z); return a < 0.04 ? PAL.CREAM : a > 0.235 ? PAL.RUST : a > 0.215 ? PAL.CREAM : PAL.TEAL; };
  for (let i = 0; i < N; i++) { for (let j = 0; j < Mx; j++) { const a = top(i, j), b = top(i, j + 1), c = top(i + 1, j), d = top(i + 1, j + 1); const g = (j === 0 || j === Mx - 1) ? 0x34322f : PAL.GRIP;
      tri(a, c, b, g); tri(b, c, d, g); const e = bot(i, j), f = bot(i, j + 1), h = bot(i + 1, j), k = bot(i + 1, j + 1), u = under((zs[i] + zs[i + 1]) / 2); tri(e, f, h, u); tri(f, k, h, u); }
    for (const j of [0, Mx]) { const a = top(i, j), b = top(i + 1, j), c = bot(i, j), d = bot(i + 1, j); if (j === 0) { tri(a, c, b, PAL.MAPLE); tri(b, c, d, PAL.MAPLE); } else { tri(a, b, c, PAL.MAPLE); tri(b, d, c, PAL.MAPLE); } } }
  for (const i of [0, N]) for (let j = 0; j < Mx; j++) { const a = top(i, j), b = top(i, j + 1), c = bot(i, j), d = bot(i, j + 1); if (i === 0) { tri(a, b, c, PAL.MAPLE); tri(b, d, c, PAL.MAPLE); } else { tri(a, c, b, PAL.MAPLE); tri(b, c, d, PAL.MAPLE); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
function build() { if (K.g) return K.g; const { STEEL, BRASS, INK, BONE } = PAL, TRUCK = 0x8d939b;
  const trucks = kit(put => { for (const s of [-1, 1]) { const z = s * AX;
      put(new THREE.BoxGeometry(0.046, 0.006, 0.062), TRUCK, 0, -0.003, z);/* the baseplate */
      for (const dx of [-0.016, 0.016]) for (const dz of [-0.022, 0.022]) put(new THREE.CylinderGeometry(0.0028, 0.0028, 0.004, 6), INK, dx, 0.0125, z + dz);/* its bolts, through the grip */
      put(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 10), BRASS, 0, -0.013, z - s * 0.006);/* the bushing */
      put(new THREE.CylinderGeometry(0.0095, 0.0075, 0.1, 10), STEEL, 0, -0.028, z, 0, 0, Math.PI / 2);/* the hanger */
      put(new THREE.CylinderGeometry(0.0028, 0.0028, 0.158, 6), 0xd6dade, 0, -0.028, z, 0, 0, Math.PI / 2); } });/* the axle */
  DECK = mergeTwo(deckGeo(), trucks);
  WHEEL = kit(put => { for (const x of [-0.072, 0.072]) { const pr = [[0.008, -0.011], [0.02, -0.011], [0.025, -0.0085], [WR, -0.003], [WR, 0.003], [0.025, 0.0085], [0.02, 0.011], [0.008, 0.011]].map(([r, y]) => new THREE.Vector2(r, y));
      put(new THREE.LatheGeometry(pr, 18), BONE, x, 0, 0, 0, 0, Math.PI / 2); put(new THREE.CylinderGeometry(0.0095, 0.0095, 0.0232, 12), INK, x, 0, 0, 0, 0, Math.PI / 2); } });/* (a rounded urethane wheel, its dark core) */
  const g = new THREE.Group(); g.name = 'skateboard'; const dm = new THREE.Mesh(DECK, MAT); g.add(dm);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(WHEEL, MAT); w.position.set(0, -0.028, s * AX); g.add(w); K.wheels.push(w); }
  g.traverse(o => { o.userData.noFig = true; }); return K.g = g; }
function mergeTwo(a, b) { const n = a.attributes.position.count + b.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of [a, b]) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; }
/* the board in her mouth (tools/held.js): the same geometry, its own little group */
function carry() { build(); const g = new THREE.Group(); g.add(new THREE.Mesh(DECK, MAT)); for (const s of [-1, 1]) { const w = new THREE.Mesh(WHEEL, MAT); w.position.set(0, -0.028, s * AX); g.add(w); } return g; }

// ---------------------------------------------------------------- the sound (skatesound.js) and the two knocks
function knock(vol = 0.06, f = 150) { const c = AU.ctx; if (!c || !AU.on) return; if (recPlay('skateknock', { vol: vol * 1.1, rate: f / 150, vary: 0.04 })) return;/* (2026-12-21: a real deck set down first, from a skate park, BigSoundBank CC0, low-passed) */ const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; o.type = 'sine';
  o.frequency.setValueAtTime(f * 1.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(lp); lp.connect(g); g.connect(AU.sfx || AU.master || c.destination); o.start(t); o.stop(t + 0.2); }
function voice() { const c = AU.ctx; if (!c || !AU.on) return null; const rb = recBuf('skateroll'); if (!K.snd) K.snd = makeRoll(c, AU.sfx || AU.master || c.destination, rb); else if (rb) K.snd.useRoll(rb); return K.snd; }/* (2026-12-21: the real roll, skatesound.js; null the first time while it loads, swapped in when ready) */
function say(t) { const m = document.getElementById('mode'); if (!m) return; m.textContent = t; m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { m.style.opacity = 0; }, 2000); }

// ---------------------------------------------------------------- on, off, each frame
function on() { if (!rolls()) { say(S.indoor ? 'Not in the flat' : 'Needs pavement'); return; } build(); if (!K.g.parent) scene.add(K.g); K.g.visible = true; K.on = true; K.y = dog.pos.y; K.drop = 1; K.hop = 0; K.pushT = 9; K.d = 0;
  dog.spdK = 1.5; dog.skate = { k: 0, push: 0, h: DECK_H + 0.012 }; voice(); }
function off(why) { if (!K.on) return; K.on = false; dog.spdK = 1; K.hop = 1; if (K.snd) { K.snd.stop(); const s = K.snd; K.snd = null; setTimeout(() => s.dispose(), 400); } knock(0.05, 130); if (why) say(why); }
onFrame((dt, t, add) => { if (!K.on && K.k <= 0) return; const now = performance.now(); K.last = now; if (!dt) return; const m = K.g;
  if (K.on) { const dy = dog.pos.y - K.y; K.y = dog.pos.y;
    if (!rolls()) { off(S.indoor ? '' : 'Off the board'); }/* (grass, water, the flat: she steps off) */
    else if (dog.grounded && Math.abs(dy) > 0.13) off('Off the board'); }/* (stairs: a step more than a kerb) */
  K.k = K.on ? Math.min(1, K.k + dt / 0.28) : Math.max(0, K.k - dt / 0.24);
  const sk = dog.skate || (dog.skate = { k: 0, push: 0, h: DECK_H + 0.012 }); sk.k = K.k;
  if (K.k <= 0 && !K.on) { m.visible = false; dog.skate = null; return; }
  const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw), base = D.root.position.y, gy = groundAt(dog.pos.x, dog.pos.z, dog.pos.y + 0.1, 0.05);
  // the board: dropped ahead first, under her as she hops on (and left there as she hops down)
  if (K.drop > 0) { K.drop = Math.max(0, K.drop - dt / 0.22); if (K.drop === 0) knock(0.07, 160); }
  const lean = K.on ? Math.max(-0.22, Math.min(0.22, -(dog.yawV || 0) * 0.055 * Math.min(1, dog.speed / 2.5))) : 0; K.lean += (lean - K.lean) * Math.min(1, dt * 6);
  m.position.set(dog.pos.x - fx * 0.06, Math.max(gy, base - 0.02) + DECK_H + K.drop * K.drop * 0.16, dog.pos.z - fz * 0.06); m.rotation.set(0, dog.yaw, 0); m.rotateZ(K.lean * 0.8);
  for (const w of K.wheels) w.rotation.x += dog.speed * dt / WR;
  // her: up on the deck (a little hop on, a hop down), leaning with it
  const hopA = K.on ? Math.sin(Math.PI * Math.min(1, K.k)) * 0.06 : Math.sin(Math.PI * K.k) * 0.07;
  add(D.root.position, 'y', (DECK_H + 0.012) * Math.min(1, K.k * 1.1) + hopA); add(D.root.rotation, 'z', K.lean);
  if (!K.on) return;
  // a push now and then: when she speeds up, and every few seconds cruising
  const dv = (dog.speed - K.pv) / dt; K.pv = dog.speed; K.pushT += dt;
  if (sk.push > 0) { const was = sk.push; sk.push = Math.min(1, sk.push + dt / 0.6); if (was < 0.35 && sk.push >= 0.35) { const v = voice(); v && v.push(); } if (sk.push >= 1) sk.push = 0; }
  else if (dog.grounded && K.k >= 1 && ((dv > 0.6 && K.pushT > 0.9 && dog.speed < 5.5) || (dog.speed > 1.2 && dv > -0.05 && K.pushT > 4.5))) { sk.push = 0.001; K.pushT = 0; }
  // the sound: the roll, ten times a second; a tick at each joint
  const v = voice(); if (v) { const surf = dog.grounded ? surfaceAt(dog.pos.x, dog.pos.z, dog.pos.y) : 'air'; K.sT -= dt; if (K.sT <= 0) { K.sT = 0.1; v.set(dog.grounded ? dog.speed : 0, surf); }
    K.d += dog.speed * dt; if (K.d >= K.seamAt && dog.grounded) { const step = surf === 'wood' ? 0.6 : surf === 'stone' ? 7 : surf === 'soft' ? 99 : 1.5; K.d = 0; K.seamAt = step * (0.85 + Math.random() * 0.3); v.seam(); } } });
/* (no frame chain of its own: tools/held.js runs it inside the dog's frame, actors.js) */
register({ id: 'skateboard', name: 'Skateboard', takes: ['paws', 'feet'],
  icon: '<path d="M4.8 21.8c1.6 0 2.6 1.7 4.7 1.7h29c2.1 0 3.1-1.7 4.7-1.7"/><path d="M14 27.2v-3.5M34 27.2v-3.5"/><path d="M15.9 28.1Q16.9 28.8 17.2 30.0Q17.4 31.2 16.8 32.3Q16.2 33.3 14.9 33.5Q13.8 34.1 12.7 33.6Q11.5 33.1 11.0 31.9Q10.5 30.8 11.1 29.7Q11.3 28.4 12.3 27.8Q13.4 27.2 14.6 27.4Q15.8 27.7 16.5 28.7"/><path d="M37.0 29.7Q37.5 30.9 37.0 32.0Q36.4 33.1 35.2 33.5Q34.1 34.1 33.0 33.6Q31.8 33.3 31.1 32.2Q30.6 31.1 30.9 29.9Q31.1 28.7 32.2 28.0Q33.1 27.2 34.4 27.3Q35.6 27.5 36.3 28.5Q37.2 29.4 37.1 30.6"/><path d="M19 21.4c3.4.2 6.7-.2 10 0"/>',/* (drawn in ink, 2026-12-14) */
  active: () => K.on, use: () => K.on ? off() : on(), stop: () => off() });
window.__mikoSkate = Object.assign(K, { carry, build });/* (tests; tools/held.js: the board in her mouth) */
