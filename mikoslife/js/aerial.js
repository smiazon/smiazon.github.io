/* THE CROOKED AERIAL (2026-12-25, the owner's story brief: "a NEW RADIO STATION unlocked, try to make it like you fix a radio tower on top of a building ...
   and youre like omg wow i got that from a small little mid quest action"). Pistache mentions it as he says goodbye (questdata.js); nothing marks it on the map.
   A low flat roof behind the festival, a ladder up its south wall (X), and on top a home-made mast that leans and crackles. X at it: it sways, X again as it
   stands straight, three times; the nearer to straight, the less static and the more of the tune. Then it stays up, its lamp steady, and the radio has a
   fourth station, never shown on the set before (radio.js: STATIONS 4, audio/station4.m4a, data/radio/pistache_tune.py).
   Straightened = the station is unlocked (radio.js keeps it), so nothing more is saved. S.noAerial: off. window.__aerial for tests */
import { THREE, S, scene, camera, groundAt } from './core.js';
import * as A from './actors.js';
import { AU, recPlay } from './audio.js';
import { prompt } from './carnplay.js';
import { stationUnlocked, unlockStation, tune } from './radio.js';
import { has as hasMedia } from './media.js';
/* the house's south-west wall as the map has it (it runs at 35 degrees), and the blank strip on it between the door and the windows */
const W0 = [-223.3, 747.2], WT = [0.8193, 0.5733], WN = [-0.5733, 0.8193], WS = 11.9, wp = (t, o) => [W0[0] + WT[0] * (WS + t) + WN[0] * o, W0[1] + WT[1] * (WS + t) + WN[1] * o];
const FOOT = wp(0, 1.4), TOP = wp(0, -1.7), MAST = [-206.4, 745.6], ROOF = 13.9;
export const AER = { ok: false, on: false, hit: 0, ph: 0, lean: 1, t: 0, up: false, busy: false, word: '', wordT: 0, crack: 3, FOOT, MAST, TOP };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, fixed = () => stationUnlocked(4);
let G = null, mast = null, lamp = null, lampG = null, y0 = 0, yR = ROOF;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.25, ...o });
/* many boxes and rods into one mesh a material */
export function rods(L, m) { const P = [], N = [], I = []; const B = new THREE.BoxGeometry(1, 1, 1), bp = B.attributes.position, bn = B.attributes.normal, q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (const [p, r, w, w2] of L) { a.set(...p); b.set(...r); d.copy(b).sub(a); const l = d.length(); q.setFromUnitVectors(up, d.normalize()); const k = P.length / 3; a.add(b).multiplyScalar(0.5);
    for (let i = 0; i < bp.count; i++) { v.set(bp.getX(i) * w, bp.getY(i) * l, bp.getZ(i) * (w2 || w)).applyQuaternion(q).add(a); P.push(v.x, v.y, v.z); v.set(bn.getX(i), bn.getY(i), bn.getZ(i)).applyQuaternion(q); N.push(v.x, v.y, v.z); } for (let i = 0; i < B.index.count; i++) I.push(k + B.index.getX(i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); B.dispose(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
export function buildAerial(heightAt) {
  if (G || S.noAerial) return; y0 = heightAt(FOOT[0], FOOT[1]); G = new THREE.Group(); G.name = 'aerial'; const steel = M(0x8b8f92, { metalness: 0.6, roughness: 0.45 }), rust = M(0x7a4a33), red = M(0xb8372c), wood = M(0x7c5a3a, { metalness: 0 });
  /* the ladder: two rails over the parapet, rungs a paw apart, four brackets */
  const L = [], h = yR + 1.0, O = 0.5, at3 = (t, o, y) => { const p = wp(t, o); return [p[0], y, p[1]]; }; for (const s of [-0.24, 0.24]) { L.push([at3(s, O, y0 + 0.35), at3(s, O, h), 0.05]); L.push([at3(s, O, h), at3(s, -0.7, h), 0.05]); L.push([at3(s, -0.7, h), at3(s, -0.7, yR), 0.05]); } for (let y = y0 + 0.6; y < h - 0.1; y += 0.3) L.push([at3(-0.24, O, y), at3(0.24, O, y), 0.032]); for (let y = y0 + 1.4; y < yR; y += 3) for (const s of [-0.24, 0.24]) L.push([at3(s, O, y), at3(s, -0.05, y), 0.04]); G.add(rods(L, steel));
  /* the mast, built upright round its own foot, leaned as one: three legs and lacing, a broom handle on top, the aerial's arms (a coat hanger, spoons) */
  mast = new THREE.Group(); mast.position.set(MAST[0], yR, MAST[1]); const K = [], leg = [0, 1, 2].map(i => [Math.cos(i * 2.094) * 0.3, Math.sin(i * 2.094) * 0.3]); const at = (i, y) => { const k = 1 - y / 4.2 * 0.72; return [leg[i % 3][0] * k, y, leg[i % 3][1] * k]; };
  for (let i = 0; i < 3; i++) { K.push([at(i, 0), at(i, 3.6), 0.045]); for (let y = 0; y < 3.5; y += 0.6) { K.push([at(i, y), at(i + 1, y + 0.6), 0.022]); K.push([at(i, y + 0.6), at(i + 1, y + 0.6), 0.02]); } } mast.add(rods(K, rust));
  mast.add(rods([[[0, 3.3, 0], [0, 5.5, 0], 0.05]], wood)); const E = [[[-0.95, 5.1, 0], [0.95, 5.1, 0], 0.035]]; [0.55, 0.48, 0.42, 0.36, 0.3].forEach((l, i) => E.push([[-0.85 + i * 0.42, 5.1, -l], [-0.85 + i * 0.42, 5.1, l], 0.02])); mast.add(rods(E, steel)); mast.add(rods([[[0, 4.4, 0], [0, 4.62, 0], 0.2, 0.14], [[0.1, 0.35, 0.22], [0.1, 0.85, 0.22], 0.34, 0.2]], red));
  lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b24 })); lamp.position.set(0, 5.56, 0); mast.add(lamp);
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,190,150,1)'); r.addColorStop(0.3, 'rgba(255,90,50,.5)'); r.addColorStop(1, 'rgba(255,50,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); lampG = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lampG.position.copy(lamp.position); lampG.scale.setScalar(1.1); mast.add(lampG); G.add(mast);
  /* on the roof beside it: a milk crate to stand on, a paint tin full of spare spoons */
  G.add(rods([[[MAST[0] + 1.1, yR, MAST[1] + 0.5], [MAST[0] + 1.1, yR + 0.3, MAST[1] + 0.5], 0.42, 0.34]], M(0x2f6f86, { metalness: 0 })), rods([[[MAST[0] + 1.5, yR, MAST[1] - 0.2], [MAST[0] + 1.5, yR + 0.24, MAST[1] - 0.2], 0.2]], steel));
  scene.add(G); G.updateMatrixWorld(true); AER.ok = true; pose(fixed() ? 0 : 1); }
const pose = k => { AER.lean = k; mast.rotation.z = k * 0.36; mast.rotation.x = k * 0.1; };
/* what comes through while it sways: the game's radio static, and the tune under it */
let sta = null, mus = null;
function air(k, near) { const on = AU.on && near > 0, mix = window.__mikoMix && window.__mikoMix.mixRadio !== undefined ? window.__mikoMix.mixRadio : 1; if (on && !sta && hasMedia('audio/station4.m4a')) { sta = new Audio('audio/free/sfx/radiostatic.m4a'); mus = new Audio('audio/station4.m4a'); sta.loop = mus.loop = true; sta.volume = mus.volume = 0; mus.currentTime = 14; sta.play().catch(() => {}); mus.play().catch(() => {}); }
  if (!sta) return; const q = clamp(1 - Math.abs(k) * 1.6, 0, 1); sta.volume = clamp(near * mix * (0.05 + 0.3 * (1 - q)), 0, 1); mus.volume = clamp(near * mix * q * q * 0.6, 0, 1); if (!on) { sta.pause(); mus.pause(); sta.src = mus.src = ''; sta = mus = null; } }
let veil = null; function dip(fn) { if (AER.busy) return; AER.busy = true; if (!veil) { veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:opacity .32s'; document.body.appendChild(veil); } veil.style.opacity = 1; for (let i = 0; i < 4; i++) recPlay('step_wood', { at: i * 0.13, vol: 0.5, rate: 1.25 }); setTimeout(() => { fn(); S.camSnap = true; setTimeout(() => { veil.style.opacity = 0; AER.busy = false; }, 160); }, 380); }
const go = (x, y, z, yaw) => { const d = A.dog; d.mv = null; d.pos.set(x, y + 0.05, z); d.vy = 0; d.speed = 0; d.yaw = yaw; };
const can = () => document.body.classList.contains('playing') && !S.indoor && !S.fly && !S.mikoFly && !S.cine && !S.menuOpen && !AER.busy && !A.dog.ride && !document.body.classList.contains('pausemenu') && !(window.__mikoBusy && window.__mikoBusy());
const topIn = () => { const p = wp(0, -2.0); return [p[0], yR, p[1]]; };
let cand = '';
function look() { const p = A.dog.pos; if (p.y > yR - 1) { if (!fixed() && Math.hypot(p.x - MAST[0], p.z - MAST[1]) < 2) return 'mast'; if (Math.hypot(p.x - TOP[0], p.z - TOP[1]) < 1.5) return 'down'; return ''; } return Math.hypot(p.x - FOOT[0], p.z - FOOT[1]) < 1.5 ? 'up' : ''; }
function press() { if (AER.on) { const off = Math.abs(AER.lean); if (off < 0.2) { AER.hit++; AER.word = ['', 'There. Hold it', 'Again. Nearly', ''][AER.hit]; AER.wordT = 1.4; recPlay('latch', { vol: 0.5, rate: 1.1 }); A.dog.happyT = 1; if (AER.hit >= 3) win(); } else { AER.word = 'It slips'; AER.wordT = 1; recPlay('crackle', { vol: 0.6 }); } return; }
  if (cand === 'up') dip(() => go(...topIn(), Math.atan2(MAST[0] - TOP[0], MAST[1] - TOP[1]))); else if (cand === 'down') dip(() => go(FOOT[0], y0, FOOT[1], Math.atan2(WN[0], WN[1]))); else if (cand === 'mast') { AER.on = true; AER.hit = 0; AER.ph = 0; AER.t = 0; } }
function win() { AER.on = false; AER.wonT = 0; unlockStation(4); air(1, 0); tune(4); A.dog.happyT = 5; AER.word = 'Pistache FM, 106.3'; AER.wordT = 6; recPlay('shimmer', { vol: 0.5, wet: 0.2 }); }
addEventListener('keydown', e => { if (e.code !== 'KeyX' || e.repeat || !AER.ok || !(AER.on || cand && can())) return; press(); e.preventDefault(); e.stopImmediatePropagation(); }, true);
export function aerialTick(dt) {
  if (!AER.ok) return; const p = A.dog.pos, d = Math.hypot(p.x - MAST[0], p.z - MAST[1]), done = fixed(); AER.t += dt; if (!AER.on && Math.hypot(camera.position.x - MAST[0], camera.position.z - MAST[1]) > 260) { cand = ''; return; }
  if (AER.on) { if (d > 3 || p.y < yR - 1 || S.indoor || S.fly) { AER.on = false; pose(1); air(1, 0); } else { const w = 1.5 + AER.hit * 0.55; AER.ph += dt * w; pose(Math.cos(AER.ph) * (1 - AER.hit * 0.14)); air(AER.lean, 1); } }
  else { const to = done ? 0 : 1 + Math.sin(AER.t * 1.7) * 0.05; pose(AER.lean + (to - AER.lean) * Math.min(1, dt * 3)); if (!done && d < 34 && (AER.crack -= dt) < 0) { AER.crack = 3 + Math.random() * 6; recPlay('crackle', { vol: 0.5 * (1 - d / 40), wet: 0.1 }); } }
  const b = done ? 1 : (Math.sin(AER.t * 9) > 0.3 && Math.sin(AER.t * 2.3) > -0.2 ? 0.7 : 0.08); lamp.material.color.setRGB(0.25 + 0.75 * b, 0.05 + 0.2 * b, 0.04 + 0.1 * b); lampG.material.opacity = b;
  AER.wordT -= dt; cand = can() && !AER.on ? look() : '';
  if (AER.wordT > 0 && AER.word) prompt(AER.word); else if (AER.on) prompt('<b>X</b>when it stands straight'); else if (cand) prompt('<b>X</b>' + { up: 'climb', down: 'climb down', mast: 'straighten it' }[cand]); }
try { window.__aerial = AER; AER.press = press; } catch (e) {}
