// ============================================================================
//  A guitar in the street that never plays the same thing twice (2026-12-28). The strings are real ones (audio/free/guitar, FreePats, CC0, the flat's
//  Martin); what is played is worked out as it goes: one of a few simple chord walks, a finger pattern, a tempo, now and then a little tune on top,
//  a slow last chord. Two to four bars, then it rests (streetsound.js says when).
// ============================================================================
import { AU } from './audio.js';
import { camera } from './core.js';
import * as THREE from 'three';

const NOTES = [[40, 0], [43, 0], [45, 27], [47, 0], [50, 0], [52, 0], [55, 0], [57, 10], [59, 9], [62, 8], [64, 0], [67, 0], [69, 0], [71, 13], [74, 10]], TK = {};
let asked = false;
function warm() { if (asked || !AU.ctx) return; asked = true; for (const [m] of NOTES) fetch(`audio/free/guitar/ac_${m}.m4a`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => AU.ctx.decodeAudioData(b)).then(b => { TK[m] = b; }).catch(() => {}); }
const near = m => { let b = null; for (const q of NOTES) if (TK[q[0]] && (!b || Math.abs(q[0] - m) < Math.abs(b[0] - m))) b = q; return b; };
/* chords as the hand holds them, low to high */
const C = { Em: [40, 52, 55, 59, 64], G: [43, 50, 55, 59, 67], D: [50, 57, 62, 66], C: [48, 55, 60, 64], Am: [45, 52, 57, 60, 64], A: [45, 52, 57, 61, 64], F: [41, 53, 57, 60, 65], Dm: [50, 57, 62, 65], E: [40, 52, 56, 59, 64], Bm: [47, 54, 59, 62, 66], Cmaj7: [48, 55, 59, 64], Am7: [45, 52, 55, 60, 64], D7: [50, 57, 60, 66] };
const WALKS = [['Am', 'F', 'C', 'G'], ['C', 'G', 'Am', 'F'], ['Em', 'C', 'G', 'D'], ['G', 'Em', 'C', 'D'], ['Dm', 'G', 'C', 'Am'], ['C', 'Am', 'Dm', 'G'], ['D', 'A', 'Bm', 'G'], ['G', 'D', 'Em', 'C'], ['Am7', 'D7', 'G', 'Cmaj7'], ['Am', 'Dm', 'E', 'Am'], ['Cmaj7', 'Am7', 'Dm', 'G'], ['Em', 'Am', 'D', 'G']];
const PICKS = [[0, 2, 3, 2, 1, 2, 3, 2], [0, 1, 2, 3, 4, 3, 2, 1], [0, 3, 2, 3, 1, 3, 2, 3], [0, -1, 2, 3, 1, -1, 3, 2], [0, 2, 1, 3, -1, 2, 4, 3], [0, 2, 4, 2, 3, 2], [0, 1, 3, 2, 3, 1]];
const pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a);
let last = -1; const _f = new THREE.Vector3();
export function playStreetGuitar(x, z, o = {}) {
  if (AU.dry || !AU.ctx || !AU.on) return false; warm(); if (Object.keys(TK).length < 10) return false;/* (the first time only fetches the strings) */
  const c = AU.ctx, d = Math.hypot(x - camera.position.x, z - camera.position.z), reach = o.reach || 40, v = Math.max(0, 1 - d / reach); if (v <= 0) return false; camera.getWorldDirection(_f);
  const g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); g.gain.value = v * (o.vol ?? 1) * 0.2 * AU.vol.sfx; p.pan.value = Math.max(-0.8, Math.min(0.8, ((x - camera.position.x) * -_f.z + (z - camera.position.z) * _f.x) / (d + 0.1))); w.gain.value = 0.22; g.connect(p); p.connect(AU.sfx); if (AU.rev) { g.connect(w); w.connect(AU.rev); }
  let i; do i = Math.random() * WALKS.length | 0; while (i === last); last = i; const W = WALKS[i], P = pick(PICKS), up = pick([0, 0, 2, -2, 3]), beat = 60 / rnd(74, 112), e = beat / 2, bars = Math.random() < 0.35 ? 2 : 4, sing = Math.random() < 0.55, s0 = Math.random() * 4 | 0; let t = c.currentTime + 0.06;
  const note = (m, at, vel) => { const q = near(m + up); if (!q) return; const s = c.createBufferSource(), k = c.createGain(); s.buffer = TK[q[0]]; s.detune.value = (m + up - q[0]) * 100 - q[1] + rnd(-4, 4); k.gain.setValueAtTime(vel, at); k.gain.setTargetAtTime(0, at + 1.5, 0.5); s.connect(k); k.connect(g); s.start(Math.max(c.currentTime, at + rnd(-0.008, 0.012))); s.stop(at + 3.4); };
  for (let b = 0; b < bars; b++) { const H = C[W[(b + s0) % 4]]; for (let j = 0; j < P.length; j++) { const n = P[j]; if (n < 0) continue; note(H[Math.min(n, H.length - 1)], t + j * e, n === 0 ? 0.95 : rnd(0.5, 0.75)); }
    if (sing) for (let j = 0; j < 3; j++) if (Math.random() < 0.6) note(H[H.length - 1] + pick([0, 0, 2, 3, 5, 7]), t + (j * 2 + 1) * e, rnd(0.6, 0.85)); t += P.length * e; }
  const E = C[W[s0 % 4]]; E.forEach((m, j) => note(m, t + j * 0.045, 0.8)); setTimeout(() => { try { g.disconnect(); p.disconnect(); w.disconnect(); } catch (e) {} }, (t - c.currentTime + 4) * 1000); return true; }
if (typeof window !== 'undefined') window.__streetGuitar = { play: playStreetGuitar, warm, TK };
