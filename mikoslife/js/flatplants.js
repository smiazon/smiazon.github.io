// ============================================================================
//  The flat's plants, kept (2026-12-05, the owner: "water plants, the plants grow"). Two of the pothos homefurn.js builds are kept (by the salt lamp, and on the stool left of the piano; KEEP):
//  X by it waters it (a little can drawn in white floats over the pot, tips, drawn drops fall on it; then a few drawn stars and a soft jingle). Watered, it grows a stage the next game
//  day (four stages: its leaves a tenth bigger each, and three new ones up out of the soil each), as long as it was watered in the
//  day and a half before; left dry more than two days its leaves droop and yellow, more each day to the fourth. Saved in miko.plants
//  (progress: a new game starts them all small and fresh). Runs from homefurn.js's FURN.anim (home, furnished).
// ============================================================================
import { THREE, S, solidAt, camera } from './core.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { dog } from './actors.js';
import { AU, occIn, recSeq, MBOX } from './audio.js';
import { CLK } from './daytime.js';
import { addInteraction, goTo } from './flatact.js';
import { onWipe } from './save.js';
import { dropPickLines } from './pickline.js';
import './flatglow.js';/* the moon lamp and the monstera, the candle, the drum corner, the flat's glow */

const KEY = 'miko.plants', MAX = 3;
const PS = { on: false, st: [], base: [], col: [], tick: 0, pour: null, ok: new Set() };/* st: per plant [stage, last watered (game day), last grew (game day, -1 never)] */
const now = () => CLK.day + CLK.h / 24;
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 1 && Array.isArray(d.p) ? d.p : []; } catch (e) { return []; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, p: PS.st.map(s => [s[0], +s[1].toFixed(3), +s[2].toFixed(3)]) })); } catch (e) {} };
onWipe.push(() => { const t = now(); PS.st = PS.st.map(() => [0, t, -1]); if (PS.on) for (let i = 0; i < PS.st.length; i++) show(i); });

const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _p = new THREE.Vector3(), _t = new THREE.Vector3(), _k = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _c = new THREE.Color(), DRY = new THREE.Color(0x9a9038);
/* (2026-12-05, the owner: "i only wanna be able to water two plants the one next to the salt lamp and the one on the floor on the left of the
   piano": those two are kept (X waters them, they grow and droop); every other plant stays as it was built, fresh, no prompt) */
const KEEP = [[5.72, 3.98], [8.45, 6.12]], FRESH = [0, 0, -1];
const wilt = s => Math.min(1, Math.max(0, (now() - s[1] - 2) / 2));
/* a leaf as it stands now: its own size times f, and drooping (its tip turned down about its base) by w */
function pose(M, f, w, out) { out.copy(M).multiply(_m.makeScale(f, f, f)); if (w < 0.01) return out; _p.setFromMatrixPosition(M); _t.setFromMatrixColumn(M, 1).normalize(); _k.crossVectors(_t, UP);
  if (_k.lengthSq() < 1e-6) return out; _k.normalize(); _r.makeRotationAxis(_k, -0.55 * w); _q.copy(_p).applyMatrix4(_r); _r.setPosition(_p.x - _q.x, _p.y - _q.y, _p.z - _q.z); return out.premultiply(_r); }
function show(i) { const P = FURN.plants[i], im = FURN.leaves, s = PS.ok.has(i) ? PS.st[i] : FRESH; if (!P || !s || !im) return; const f = 1 + 0.1 * s[0], w = s === FRESH ? 0 : wilt(s), M = new THREE.Matrix4();
  for (let j = P.i0; j < P.i1; j++) { im.setMatrixAt(j, pose(PS.base[j], f, w, M)); im.setColorAt(j, _c.copy(PS.col[j]).lerp(DRY, 0.5 * w).multiplyScalar(1 - 0.15 * w)); }
  for (const e of P.ex) { if (s[0] >= e.t) im.setMatrixAt(e.i, pose(e.m, 0.75 + 0.25 * f, w, M)); else im.setMatrixAt(e.i, M.makeScale(0, 0, 0)); im.setColorAt(e.i, _c.copy(PS.col[e.i]).lerp(DRY, 0.5 * w).multiplyScalar(1 - 0.15 * w)); }
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; P.w = s[1]; }

function init() { const im = FURN.leaves; if (!im || !FURN.plants.length || !APT.group) return false; PS.on = true;
  PS.ok = new Set(KEEP.map(([u, v]) => { let b = -1, bd = 0.8; FURN.plants.forEach((P, i) => { const d = Math.hypot(P.u - u, P.v - v); if (d < bd) { bd = d; b = i; } }); return b; }).filter(i => i >= 0));
  for (let j = 0; j < im.count; j++) { const M = new THREE.Matrix4(); im.getMatrixAt(j, M); PS.base[j] = M; const c = new THREE.Color(); if (im.instanceColor) im.getColorAt(j, c); PS.col[j] = c; }
  const sv = load(), t = now(); PS.st = FURN.plants.map((P, i) => { const s = sv[i]; return Array.isArray(s) && s.length === 3 && s.every(isFinite) ? [Math.min(MAX, Math.max(0, s[0] | 0)), Math.min(t, s[1]), Math.min(t, s[2])] : [0, t, -1]; });
  if (sv.length !== PS.st.length) save();/* (a fresh start, or plants added: written once) */
  FURN.plants.forEach((P, i) => { show(i); if (!PS.ok.has(i)) return; addInteraction({ k: 'plant' + i, label: 'X water the plant', r: 0.72, size: Math.max(0.3, P.r * 3.2), p: [P.u, P.y + P.h + 0.06, P.v],
    near: L => { const top = P.y + P.h; if (top < L.y - 0.35 || top > L.y + 1.45) return null; const d = Math.max(0, Math.hypot(L.u - P.u, L.v - P.v) - P.r); if (d >= 0.72) return null;
      const hy = Math.min(2.4, Math.max(1.75, top + 0.3)); for (let k = 1; k < 5; k++) { const f = k / 5 * (1 - P.r / (d + P.r)), q = APT.group.localToWorld(_w.set(L.u + (P.u - L.u) * f, APT.fy + hy, L.v + (P.v - L.v) * f)); if (solidAt(q.x, q.z, q.y, 0)) return null; }/* (never through a wall: tested up over the furniture, whose colliders stop by 1.6 m) */
      return d; },/* (in reach: from the floor up to a desk's shelf, or from up on something) */
    use: () => water(i) }); });
  return true; }

// ---------------------------------------------------------------- watering (2026-12-05, the owner: "a hand drawn white border of a 2d water can watering
// the plant, then a little sparkle jingle once its done. make it cute and simple and not loud", "float above the plant"): a little can drawn
// in a wobbly white line, no fill, floats over the pot bobbing, tips, a few drawn drops fall onto the soil, it fades; then a few drawn stars
// twinkle over the leaves and a soft jingle. Drawn over the picture (an SVG over the canvas), so it reads the same in every look
const wcss = document.createElement('style'); wcss.textContent = `
#wcan{position:fixed;left:0;top:0;width:100px;height:100px;pointer-events:none;z-index:5;opacity:0;will-change:transform,opacity;filter:drop-shadow(0 0 1.4px rgba(20,18,15,.65))}
#wcan svg{width:100%;height:100%;overflow:visible}#wcan path,#wcan circle{fill:none;stroke:#fff;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
#wcan .dr{fill:rgba(255,255,255,.9);stroke-width:1.4}#wcan .st{fill:rgba(255,255,255,.95);stroke-width:1.2}
body.tvfocus #wcan,body.menuon #wcan,body.pausemenu #wcan{visibility:hidden}`; document.head.appendChild(wcss);
const WC = document.createElement('div'); WC.id = 'wcan';
WC.innerHTML = `<svg viewBox="0 0 100 100"><defs><filter id="wcwob" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter></defs>
<g filter="url(#wcwob)"><g class="cb"><path d="M52 46 L80 46 Q82 46 82 49 L79 72 Q78 75 75 75 L57 75 Q54 75 53 72 L50 49 Q50 46 52 46 Z"/><path d="M55 46 Q66 26 77 46"/><path d="M52 58 L36 44"/><path d="M33 40 L39 48 M31 43 L37 41"/><path d="M58 53 Q66 51 72 54" style="stroke-width:1.4;opacity:.7"/></g>
<g class="dd"></g><g class="ss"></g></g></svg>`;
document.body.appendChild(WC);
const CB = WC.querySelector('.cb'), DD = WC.querySelector('.dd'), SS = WC.querySelector('.ss'), TB = WC.querySelector('feTurbulence'), NS = 'http://www.w3.org/2000/svg';
const mk = (g, d, c) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('class', c); g.appendChild(e); return e; };
const DROPS = Array.from({ length: 5 }, () => mk(DD, 'M0 -3 Q2.2 0.5 0 2.4 Q-2.2 0.5 0 -3 Z', 'dr')), STARS = Array.from({ length: 5 }, () => mk(SS, 'M0 -8.5 Q1.2 -1.2 8.5 0 Q1.2 1.2 0 8.5 Q-1.2 1.2 -8.5 0 Q-1.2 -1.2 0 -8.5 Z', 'st'));
const SPOT = [[30, 62, 0], [48, 54, 0.22], [64, 66, 0.4], [40, 78, 0.55], [58, 44, 0.7]];/* (where the stars come, and when) */
function pourSnd(P) { const c = AU.ctx; if (!c || !AU.on || !AU.noise || !AU.sfx) return; const t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; fl.type = 'bandpass'; fl.frequency.value = 1900; fl.Q.value = 0.8; g.gain.setValueAtTime(0.0001, t + 0.55); g.gain.exponentialRampToValueAtTime(0.018, t + 0.8); g.gain.setValueAtTime(0.018, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  s.connect(fl); fl.connect(g); g.connect(occIn(P.u, P.v)); s.start(t + 0.05, Math.random() * 2); s.stop(t + 1.9); }/* (a soft trickle, under everything) */
/* the jingle: four soft high notes, rising, quiet, through the room's walls */
function chime(P) { const c = AU.ctx; if (!c || !AU.on || !AU.sfx) return; const t = c.currentTime, dst = occIn(P.u, P.v);
  if (recSeq([[MBOX.c5, 0, 1, 2], [MBOX.ds5, 0.075, 0.9, 2], [MBOX.f5, 0.15, 0.85, 2], [MBOX.g5, 0.225, 0.8, 2]], { vol: 0.022, dest: dst })) return;/* (2026-12-21: a real music box an octave up, BigSoundBank CC0; the tones below while it loads) */
  [1568, 1976, 2349, 3136].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t0 = t + i * 0.075; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime((0.009 - i * 0.0012) * 1.5, t0 + 0.01)/* (2026-12-12, the owner: slightly louder) */; g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6); o.connect(g); g.connect(dst); o.start(t0); o.stop(t0 + 0.65); }); }
function water(i) { const P = FURN.plants[i], s = PS.st[i]; if (!P || !s || PS.pour) return; goTo(null, [P.u, P.v]);
  const t = now(); s[1] = t; if (s[2] < 0) s[2] = t; save(); show(i); dropPickLines();/* (fresh at once: no droop) */
  PS.pour = { i, t: 0, chimed: false };/* (2026-12-05, the owner: no trickle: it read as white noise; only the jingle at the end) */ dog.happyT = Math.max(dog.happyT || 0, 1.2); }
const T_END = 3.1, sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function updPour(dt) { const R = PS.pour; if (!R) { if (WC.style.opacity !== '0') WC.style.opacity = 0; return; } const P = FURN.plants[R.i]; R.t += dt; const t = R.t;
  if (t > T_END || !S.indoor) { PS.pour = null; WC.style.opacity = 0; return; }
  const w = APT.group.localToWorld(_w.set(P.u, APT.fy + P.y + P.h, P.v)); dog.hearT = Math.max(dog.hearT || 0, 0.2); dog.hearX = w.x; dog.hearZ = w.z;/* (her head to it) */
  // where: just over the plant, in the view; its size from the distance (about 30 cm across)
  _q.copy(w).project(camera); if (_q.z > 1) { WC.style.opacity = 0; return; }
  const cw = camera.position.distanceTo(w), px = innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360), S0 = Math.max(56, Math.min(190, 0.34 / Math.max(0.3, cw) * px)), bob = Math.sin(t * 3.1) * 0.03;
  const x = (_q.x * 0.5 + 0.5) * innerWidth, y = (0.5 - _q.y * 0.5) * innerHeight;
  WC.style.width = WC.style.height = S0.toFixed(0) + 'px'; WC.style.transform = `translate(${(x - S0 * 0.3).toFixed(1)}px,${(y - S0 * (1.02 + bob)).toFixed(1)}px)`;/* (the can's spout over the soil, the drops landing on the plant's top) */
  WC.style.opacity = (Math.min(1, t / 0.3) * (t < 1.9 ? 1 : 1)).toFixed(3);
  if (((t * 8) | 0) !== R.boil) { R.boil = (t * 8) | 0; TB.setAttribute('seed', String(1 + (R.boil % 9))); }/* (the line boils, as the focus line does) */
  // the can: in, a bob, tipped to pour, back, gone
  const tip = sm(0.35, 0.7, t) * (1 - sm(1.55, 1.85, t)), ca = 1 - sm(1.85, 2.15, t);
  CB.setAttribute('transform', `rotate(${(-38 * tip).toFixed(1)} 66 60)`); CB.style.opacity = ca.toFixed(3);
  // the drops: from the rose, falling onto the plant while it pours
  const a = -38 * tip * Math.PI / 180, ox = 34 - 66, oy = 43 - 60, sx = 66 + ox * Math.cos(a) - oy * Math.sin(a), sy = 60 + ox * Math.sin(a) + oy * Math.cos(a);
  DROPS.forEach((d, k) => { const ph = ((t - 0.6) * 1.9 + k / DROPS.length) % 1, on = t > 0.6 && t < 1.75 + ph * 0.3 && tip > 0.6; if (!on) { d.style.opacity = 0; return; }
    d.setAttribute('transform', `translate(${(sx - 3 - ph * 6 + (k % 2) * 3).toFixed(1)} ${(sy + 4 + ph * 50).toFixed(1)})`); d.style.opacity = (Math.min(1, ph * 5) * (1 - sm(0.75, 1, ph))).toFixed(2); });
  // then the sparkle: drawn stars over the leaves, each a little blink, and the jingle
  if (t > 1.95 && !R.chimed) { R.chimed = true; chime(P); }
  STARS.forEach((e, k) => { const [sx2, sy2, d0] = SPOT[k], kk = (t - 1.95 - d0 * 0.6) / 0.7; if (kk <= 0 || kk >= 1) { e.style.opacity = 0; return; }
    const sc = Math.sin(Math.PI * kk) * (0.75 + 0.25 * Math.sin(t * 26 + k)); e.setAttribute('transform', `translate(${sx2} ${(sy2 + 30 - kk * 10).toFixed(1)}) scale(${(sc * (k % 2 ? 0.7 : 1)).toFixed(3)}) rotate(${(kk * 40).toFixed(0)})`); e.style.opacity = Math.min(1, sc * 1.4).toFixed(2); }); }

// ---------------------------------------------------------------- the days: a plant watered lately grows a stage once a day has passed since it last did
FURN.anim.push(dt => { if (!PS.on && !init()) return; updPour(dt); if ((PS.tick -= dt) > 0) return; PS.tick = 1;
  const t = now(); let ch = false, re = false;
  PS.st.forEach((s, i) => { if (!PS.ok.has(i)) return; const P = FURN.plants[i], w = wilt(s); if (s[0] < MAX && s[2] >= 0 && t - s[1] < 1.5 && t - s[2] >= 1) { s[0]++; s[2] = t; ch = re = true; P.wk = w; show(i); }
    else if (Math.abs(w - (P.wk ?? -1)) > 0.02) { re = re || P.wk !== undefined; P.wk = w; show(i); } });/* (the droop is worked out from the day: nothing to save) */
  if (ch) save(); if (re) dropPickLines(); });
try { window.__mikoPlants = PS; } catch (e) {}
