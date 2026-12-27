// ============================================================================
//  The kite (2026-12-13, the owner, for the quests: "flies only in open parks, such as the Champ-de-Mars, on a string with wind sway;
//  elsewhere a gentle line"). G lets it up or reels it in. Open sky: outdoors, on a lawn or an open square (world.js mask), with nothing
//  solid around her within a dozen metres. It rides downwind on 18 m of string (core.js WIND), swaying and dipping; the string sags.
//  Leave the open and it comes down by itself.
//  (2026-12-14, the owner: "revamp all tool animations and models"): a diamond kite in four panels (rust and cream, a teal quarter), its two
//  spars in maple, a ribbon tail with three little bows that ripples in the wind; carried folded in her mouth by the spars; flying, a
//  wooden spool in her mouth and the string from it (tools/held.js). Let up: it rises out of her mouth on a gust, the string paying out
//  with a soft whirr; reeled in: it comes down to her. Three draws: the kite, its tail, the string.
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, solidAt, WIND } from '../core.js';
import { AU, recPlay } from '../audio.js';
import { dog } from '../actors.js';
import { maskAt, M } from '../world.js';
import { PAL, Hd, mouthWorld, pulse } from './held.js';

const K = { on: false, g: null, str: null, tail: null, t: 0, len: 0, away: 0, last: 0, p: new THREE.Vector3(), reel: 0 };
const NS = 18, NT = 14;/* (string points, tail points) */
function openSky() { if (S.indoor || S.fly) return false; const x = dog.pos.x, z = dog.pos.z, c = maskAt(x, z); if (c !== M.PARK && c !== M.FREE) return false;
  const y = dog.pos.y + 1.2; for (const r of [3, 7, 12]) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + r; if (solidAt(x + Math.cos(a) * r, z + Math.sin(a) * r, y, 0.2)) return false; } return true; }
/* the kite: four panels, both faces, the spars proud of the front (the cross at 0,0,0; the nose up +y) */
let GEO = null;
export function kiteGeo() { if (GEO) return GEO; const P = [], C = [], c = new THREE.Color(), T = [0, 0.36, 0], Lf = [-0.42, 0, 0], R = [0.42, 0, 0], B = [0, -0.82, 0], O = [0, 0, 0.03];/* (a slight bow: the middle forward) */
  const tri = (a, b, d, hex) => { c.set(hex); for (const [p, q, r] of [[a, b, d], [a, d, b]]) { P.push(...p, ...q, ...r); for (let i = 0; i < 3; i++) C.push(c.r, c.g, c.b); } };
  tri(T, Lf, O, PAL.RUST); tri(T, O, R, PAL.CREAM); tri(Lf, B, O, PAL.CREAM); tri(O, B, R, PAL.TEAL);
  const bar = (a, b, w, hex) => { const g = new THREE.BoxGeometry(w, w, 1).toNonIndexed(); const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); g.scale(1, 1, L);
    g.lookAt(d); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 0.006); const p = g.attributes.position.array; for (let i = 0; i < p.length; i++) P.push(p[i]); c.set(hex); for (let i = 0; i < p.length / 3; i++) C.push(c.r, c.g, c.b); g.dispose(); };
  bar(T, B, 0.012, PAL.MAPLE); bar(Lf, R, 0.012, PAL.MAPLE); bar([0, 0.36, 0], [-0.42, 0, 0], 0.004, PAL.INK); bar([0, 0.36, 0], [0.42, 0, 0], 0.004, PAL.INK); bar([-0.42, 0, 0], [0, -0.82, 0], 0.004, PAL.INK); bar([0.42, 0, 0], [0, -0.82, 0], 0.004, PAL.INK);/* (the edge cord) */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return GEO = g; }
/* the tail: a ribbon of NT points, a bow every few (each point two verts; the bows are wider there) */
function tailMesh() { const n = NT * 2, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const C = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < NT; i++) { c.set(i % 4 === 3 ? PAL.RUST : PAL.CREAM); C.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6); } g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const ix = []; for (let i = 0; i < NT - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; m.userData.noFig = true; return m; }
function build() { if (K.g) return; K.g = new THREE.Mesh(kiteGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); K.g.userData.noFig = true; K.g.frustumCulled = false;
  K.tail = tailMesh(); K.str = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NS * 3), 3)), new THREE.LineBasicMaterial({ color: 0xe8e2d4, transparent: true, opacity: 0.75 })); K.str.frustumCulled = false; K.str.userData.noFig = true; }
/* folded in her mouth (tools/held.js): the same kite, small, by the cross of its spars */
function carry() { const g = new THREE.Group(), m = new THREE.Mesh(kiteGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.scale.set(0.09, 0.24, 0.24); g.add(m); return g; }/* (folded: the wings drawn in along the spine, a slim bundle in her mouth) */
function say(t) { const m = document.getElementById('mode'); if (!m) return; m.textContent = t; m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { m.style.opacity = 0; }, 2200); }
/* a gust as it goes up; the spool's soft whirr paying out (or reeling in) */
function whoosh(up = true) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; const t = c.currentTime, out = AU.sfx || AU.master || c.destination, n = c.createBufferSource(), f = c.createBiquadFilter(), l = c.createBiquadFilter(), g = c.createGain(); n.buffer = AU.noise;
  const real = recPlay('swish', { vol: 0.07, rate: up ? 0.8 : 0.7, vary: 0.04 });/* (2026-12-21: the gust a real swish slowed, BigSoundBank CC0; the spool's ratchet stays as it was) */
  if (real) { for (let i = 0; i < 9; i++) { const o = c.createOscillator(), og = c.createGain(), tt = t + 0.1 + i * 0.075; o.type = 'sine'; o.frequency.value = 380 + (up ? i : 9 - i) * 6; og.gain.setValueAtTime(0.0001, tt); og.gain.linearRampToValueAtTime(0.006, tt + 0.004); og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.04); o.connect(og); og.connect(out); o.start(tt); o.stop(tt + 0.05); } return; } f.type = 'bandpass'; f.Q.value = 0.6;
  f.frequency.setValueAtTime(up ? 400 : 900, t); f.frequency.exponentialRampToValueAtTime(up ? 1100 : 420, t + 0.7); l.type = 'lowpass'; l.frequency.value = 1800;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95); n.connect(f); f.connect(l); l.connect(g); g.connect(out); n.start(t); n.stop(t + 1);
  for (let i = 0; i < 9; i++) { const o = c.createOscillator(), og = c.createGain(), tt = t + 0.1 + i * 0.075; o.type = 'sine'; o.frequency.value = 380 + (up ? i : 9 - i) * 6; og.gain.setValueAtTime(0.0001, tt); og.gain.linearRampToValueAtTime(0.006, tt + 0.004); og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.04); o.connect(og); og.connect(out); o.start(tt); o.stop(tt + 0.05); } }/* (the spool's ratchet, very soft) */
function on() { if (!openSky()) { say('Needs open sky'); return; } build(); scene.add(K.g, K.tail, K.str); K.on = true; K.len = 0.3; K.away = 0; K.reel = 0; pulse('kite', 0.5); whoosh(true); loop(); }
function off(why) { if (!K.on) return; K.on = false; K.reel = 1; whoosh(false); if (why) say(why); }/* (reeled in: it comes down to her, then it's folded away) */
const hand = new THREE.Vector3(), tmp = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), _f = new THREE.Vector3();
let gen = 0; function loop(g = ++gen) { if (!(K.on || K.reel > 0) || g !== gen) return; requestAnimationFrame(() => loop(g)); const now = performance.now(), dt = Math.min(0.05, (now - (K.last || now)) / 1000); K.last = now; K.t += dt;
  if (K.on) { if (openSky()) K.away = 0; else if ((K.away += dt) > 1.5) { off('Needs open sky'); } }
  if (K.on) K.len = Math.min(18, K.len + dt * (K.len < 3 ? 4 : 6)); else { K.len = Math.max(0, K.len - dt * 14); if (K.len <= 0.35) { K.reel = 0; scene.remove(K.g, K.tail, K.str); return; } }
  const wl = Math.hypot(WIND.x, WIND.z) || 1, wx = WIND.x / wl, wz = WIND.z / wl, t = K.t, s = 0.6 + (WIND.s || 0.5) * 0.5;
  const sway = Math.sin(t * 0.9) * 0.35 + Math.sin(t * 2.3) * 0.12, el = Math.min(1, K.len / 6) * (0.72 + Math.sin(t * 0.6) * 0.1 * s);
  if (Hd.key === 'spool' && Hd.m && Hd.m.visible) { Hd.m.updateWorldMatrix(true, false); Hd.m.getWorldPosition(hand); } else mouthWorld(hand);
  const ca = Math.cos(sway), sa = Math.sin(sway), dx = wx * ca - wz * sa, dz = wx * sa + wz * ca;
  K.p.set(hand.x + dx * K.len * Math.cos(el), hand.y + K.len * Math.sin(el) + 0.1, hand.z + dz * K.len * Math.cos(el));
  K.g.position.copy(K.p); K.g.lookAt(hand); K.g.rotateX(-0.5); K.g.rotateZ(Math.sin(t * 2.7) * 0.28);/* (the face to the string, tipped back on the wind, rocking) */
  K.g.updateMatrixWorld(); const a = K.str.geometry.attributes.position; for (let i = 0; i < NS; i++) { const u = i / (NS - 1); tmp.lerpVectors(hand, K.p, u); tmp.y -= Math.sin(u * Math.PI) * K.len * 0.05; a.setXYZ(i, tmp.x, tmp.y, tmp.z); } a.needsUpdate = true;
  // the tail: from the kite's bottom point, streaming downwind and down, a ripple running along it
  tmp.set(0, -0.82, 0).applyMatrix4(K.g.matrixWorld); _f.set(-wx, 0, -wz); up.set(0, 1, 0); side.crossVectors(up, _f).normalize();
  const ta = K.tail.geometry.attributes.position; for (let i = 0; i < NT; i++) { const u = i / (NT - 1), L = u * 2.2, wv = Math.sin(t * 5 - i * 0.8) * 0.12 * u, w = (i % 4 === 3 ? 0.07 : 0.022);
    const x = tmp.x + _f.x * -L * 0.75 + side.x * wv, y = tmp.y - L * 0.6 + Math.sin(t * 3 - i * 0.6) * 0.05 * u, z = tmp.z + _f.z * -L * 0.75 + side.z * wv;
    ta.setXYZ(i * 2, x - side.x * w, y, z - side.z * w); ta.setXYZ(i * 2 + 1, x + side.x * w, y, z + side.z * w); } ta.needsUpdate = true; K.tail.geometry.computeVertexNormals(); }
setInterval(() => { if ((K.on || K.reel > 0) && performance.now() - K.last > 400) loop(); }, 400);/* (a stopped frame chain started again) */
register({ id: 'kite', name: 'Kite', takes: ['paws', 'mouth'],
  icon: '<path d="M24.4 5.2L36.2 17.1 24 37.2 11.8 17.2l12.9-12.4"/><path d="M24 6.2c-.3 10.2.2 20.3 0 30.6M12.6 17.3c7.6-.4 15.3.3 23-.3"/><path d="M24 37.2c-3 2.5 3 4 0 6.5"/><path d="M21 40.4l-2.1 1.3 2.1 1.2M27 40.4l2.1 1.3-2.1 1.2"/>',/* (drawn in ink, 2026-12-14) */
  active: () => K.on, use: () => K.on ? off() : on(), stop: () => off() });
window.__mikoKite = Object.assign(K, { openSky, carry });/* (tests; tools/held.js: the folded kite and the spool) */
