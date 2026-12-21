// ============================================================================
//  The phone games' small kit (2026-12-14, the owner: "in the smiphone make more games"). What Treat Rain, Sniff Trail, Pigeon Dash,
//  Fetch and Sun Nap share: their own little synth sounds (through the game's sfx bus, silent with the sound off; each one also makes
//  Miko's ears twitch, phonepose.js), the score and best at the top, the end card, a best kept in the phone's settings, and Miko drawn
//  in code from the side and from above. Nothing here is allocated per frame but the odd gradient.
// ============================================================================
import { AU, recPlay, recSeq, MBOX } from '../audio.js';
import { PP } from './phonepose.js';

export const FONT = (w, px) => `${w} ${Math.round(px)}px Inter, "Helvetica Neue", Arial, sans-serif`;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const R = (a, b) => a + Math.random() * (b - a);

// ---- sounds: a few plain tones and a puff of noise, our own
export function sfx(kind) { PP.ear = 1; const c = AU.ctx; if (!c || !AU.on || !AU.sfx || c.state !== 'running') return; const t = c.currentTime;
  const tone = (f0, f1, d, v, at = 0, type = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d);
    g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(v, t + at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(g); g.connect(AU.sfx); o.start(t + at); o.stop(t + at + d + 0.03); };
  const puff = (d, f, v, at = 0) => { const nb = AU.noise; if (!nb) return; const n = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); n.buffer = nb; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(v, t + at + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); n.connect(fl); fl.connect(g); g.connect(AU.sfx); n.start(t + at, Math.random()); n.stop(t + at + d + 0.03); };
  /* (2026-12-21: real takes first, the made ones while they load or where there is none (yuck): BigSoundBank CC0 and Kenney CC0, the music box's notes for the
     little tunes; the game's own takes for her bark, steps, jump and the pigeons) */
  const M = MBOX, rp = (n, vol, o = {}) => recPlay(n, { vol, vary: 0.05, ...o }), sq = (L, vol) => recSeq(L, { vol, wet: 0.2 });
  const real = { catch: () => rp('kibble', 0.12), gold: () => sq([[M.c5, 0, 1, 2], [M.ds5, 0.05, 0.9, 2], [M.f5, 0.1, 0.85, 2], [M.g5, 0.15, 0.8, 2]], 0.03),
    jump: () => rp('jump', 0.3), land: () => rp('land', 0.08), coo: () => rp('coo', 0.1), step: () => rp('step', 0.8, { vary: 0.08 }),
    sniff: () => rp('nose', 0.09, { rate: 1.05 }) && (rp('nose', 0.08, { at: 0.1 }), rp('nose', 0.07, { at: 0.2, rate: 0.95 }), true),
    find: () => sq([[M.c5, 0], [M.ds5, 0.08], [M.g5, 0.16]], 0.05), throw: () => rp('swish', 0.06, { rate: 1.1 }), thud: () => rp('kick', 0.12),
    bark: () => rp('bark', 0.16, { rate: 1.22 }), warm: () => rp('warm', 0.05), hum: () => rp('vacuum', 0.04),
    over: () => sq([[M.g5, 0], [M.ds5, 0.14], [M.c5, 0.28]], 0.05), best: () => sq([[M.c5, 0], [M.ds5, 0.07], [M.f5, 0.14], [M.g5, 0.21], [M.gs4, 0.28, 1, 2]], 0.05) }[kind];
  if (kind !== 'yuck' && (real ? real() : rp('tap', 0.05))) return;
  switch (kind) {
    case 'catch': tone(660, 990, 0.08, 0.05); tone(990, 1320, 0.1, 0.03, 0.05); break;
    case 'gold': for (let i = 0; i < 4; i++) tone(880 * Math.pow(1.26, i), 880 * Math.pow(1.26, i), 0.12, 0.03, i * 0.05); break;
    case 'yuck': tone(220, 140, 0.25, 0.06, 0, 'triangle'); tone(233, 150, 0.25, 0.03, 0.02, 'square'); break;
    case 'jump': tone(380, 760, 0.12, 0.04, 0, 'triangle'); break;
    case 'land': puff(0.06, 500, 0.05); break;
    case 'coo': tone(520, 440, 0.12, 0.03); tone(470, 400, 0.16, 0.03, 0.14); break;
    case 'step': tone(300, 280, 0.03, 0.02, 0, 'triangle'); break;
    case 'sniff': puff(0.07, 2600, 0.05); puff(0.07, 2900, 0.05, 0.1); puff(0.09, 2400, 0.05, 0.2); break;
    case 'find': tone(523, 523, 0.1, 0.04); tone(659, 659, 0.1, 0.04, 0.08); tone(784, 784, 0.2, 0.04, 0.16); break;
    case 'throw': puff(0.22, 1200, 0.06); tone(300, 900, 0.18, 0.02, 0, 'triangle'); break;
    case 'thud': tone(140, 70, 0.14, 0.07, 0, 'triangle'); puff(0.08, 300, 0.04); break;
    case 'bark': tone(560, 300, 0.09, 0.06, 0, 'sawtooth'); tone(520, 280, 0.08, 0.05, 0.13, 'sawtooth'); break;
    case 'warm': tone(392, 392, 0.3, 0.02); tone(494, 494, 0.3, 0.015, 0.05); break;
    case 'hum': tone(110, 120, 0.3, 0.03, 0, 'sawtooth'); break;
    case 'over': tone(523, 262, 0.5, 0.04, 0, 'triangle'); break;
    case 'best': for (let i = 0; i < 5; i++) tone(523 * Math.pow(1.19, i), 523 * Math.pow(1.19, i), 0.16, 0.035, i * 0.07); break;
    default: tone(2300, 2200, 0.025, 0.018, 0, 'triangle'); } }

// ---- the top line: the score big in the middle, the best small at the right; and the end card
export function hud(c, W, H, sc, best, left) { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = FONT(300, W * 0.09); c.fillText(String(sc), W / 2, H * 0.06);
  c.font = FONT(400, W * 0.04); c.globalAlpha = 0.65; c.textAlign = 'right'; c.fillText('Best ' + best, W * 0.94, H * 0.075); if (left) c.fillText(left, W * 0.94, H * 0.075 + W * 0.055);/* (under the best: the back key sits top left) */ c.globalAlpha = 1; }
export function card(c, W, H, sc, line, k = 1) { c.fillStyle = `rgba(10,8,30,${0.55 * k})`; c.fillRect(0, 0, W, H); c.globalAlpha = k; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = FONT(200, W * 0.13); c.fillText(String(sc), W / 2, H * 0.42); c.font = FONT(400, W * 0.045); if (line) c.fillText(line, W / 2, H * 0.52); c.globalAlpha = 0.6 * k; c.fillText('Tap to play', W / 2, H * 0.6); c.globalAlpha = 1; }
export function title(c, W, H, name, how) { c.fillStyle = 'rgba(10,8,30,.45)'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = FONT(200, W * 0.11); c.fillText(name, W / 2, H * 0.4); c.font = FONT(400, W * 0.042); c.globalAlpha = 0.75; c.fillText(how, W / 2, H * 0.5); c.globalAlpha = 0.6; c.fillText('Tap to play', W / 2, H * 0.58); c.globalAlpha = 1; }
// a best, kept with the phone's settings; true when it's a new one
export function keepBest(P, id, sc) { const b = P.SET.best[id] || 0; if (sc > b) { P.SET.best[id] = sc; P.saveSet(); return true; } return false; }

// ---- Miko from the side: a small tan dog, red collar, ears up (x, y: her paws on the ground; s: a unit, about her body's half height / 2.4)
export function dogSide(c, x, y, s, face, t, o = {}) { const run = o.run || 0, sq = o.sq || 0, col = '#c8803e', ph = t * (o.rate || 14);
  c.save(); c.translate(x, y); c.scale(face * (1 + sq * 0.4), 1 - sq * 0.4); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
  // legs: a trot when running, standing otherwise
  c.lineWidth = 0.9 * s; for (const [lx, p] of [[-2.2, 0], [-1.4, Math.PI], [1.6, Math.PI * 0.5], [2.4, Math.PI * 1.5]]) { const sw = run ? Math.sin(ph + p) * 1.1 * s * run : 0; c.beginPath(); c.moveTo(lx * s, -2.4 * s); c.lineTo(lx * s + sw, -0.3 * s); c.stroke(); }
  c.beginPath(); c.ellipse(0, -3.4 * s, 3.4 * s, 2.1 * s, 0, 0, 7); c.fill(); c.beginPath(); c.arc(2.9 * s, -5.5 * s, 1.9 * s, 0, 7); c.fill();
  c.beginPath(); c.moveTo(2 * s, -6.9 * s); c.lineTo(2.3 * s, -8.8 * s); c.lineTo(3.2 * s, -7.2 * s); c.moveTo(3.4 * s, -7 * s); c.lineTo(4.2 * s, -8.6 * s); c.lineTo(4.6 * s, -6.6 * s); c.fill();
  c.fillStyle = '#f4e4cc'; c.beginPath(); c.arc(4.3 * s, -5.1 * s, 0.95 * s, 0, 7); c.fill(); c.fillStyle = '#1a1410'; c.beginPath(); c.arc(5.1 * s, -5.3 * s, 0.35 * s, 0, 7); c.fill();
  if (o.sleep) { c.strokeStyle = '#1a1410'; c.lineWidth = 0.3 * s; c.beginPath(); c.moveTo(2.8 * s, -6 * s); c.lineTo(3.6 * s, -6 * s); c.stroke(); } else { c.beginPath(); c.arc(3.3 * s, -6 * s, 0.35 * s, 0, 7); c.fill(); }
  if (o.mouth) { c.fillStyle = '#7a2a2a'; c.beginPath(); c.arc(4.6 * s, -4.4 * s, 0.6 * s, 0, Math.PI); c.fill(); }
  if (o.stick) { c.strokeStyle = '#8a5a2a'; c.lineWidth = 0.6 * s; c.beginPath(); c.moveTo(3.2 * s, -4.5 * s); c.lineTo(7 * s, -4.9 * s); c.stroke(); }
  c.strokeStyle = col; c.lineWidth = 0.9 * s; c.beginPath(); c.moveTo(-3 * s, -4 * s); c.quadraticCurveTo(-5 * s, -6 * s + Math.sin(t * 14) * s, -4.4 * s, -7 * s); c.stroke();
  c.fillStyle = '#d8343c'; c.fillRect(1.1 * s, -4.7 * s, 2.4 * s, 0.7 * s); c.restore(); }
// ---- Miko from above: a tan oval, her head forward, ears out, the tail wagging (r: her half length)
export function dogTop(c, x, y, r, ang, t, o = {}) { c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = '#c8803e'; c.strokeStyle = '#c8803e'; c.lineCap = 'round';
  c.lineWidth = r * 0.2; c.beginPath(); c.moveTo(-r * 0.75, 0); c.lineTo(-r * 1.15, Math.sin(t * (o.sleep ? 2 : 14)) * r * 0.3); c.stroke();
  c.beginPath(); c.ellipse(0, 0, r * 0.8, r * 0.45, 0, 0, 7); c.fill(); c.beginPath(); c.arc(r * 0.78, 0, r * 0.36, 0, 7); c.fill();
  c.beginPath(); c.ellipse(r * 0.7, -r * 0.36, r * 0.12, r * 0.2, -0.5, 0, 7); c.ellipse(r * 0.7, r * 0.36, r * 0.12, r * 0.2, 0.5, 0, 7); c.fill();
  c.fillStyle = '#d8343c'; c.fillRect(r * 0.42, -r * 0.32, r * 0.12, r * 0.64); c.fillStyle = '#1a1410'; c.beginPath(); c.arc(r * 1.12, 0, r * 0.08, 0, 7); c.fill(); c.restore(); }
// a bone, the treat of every game here
export function bone(c, x, y, s, rot = 0, col = '#f4ead4') { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.fillRect(-s, -s * 0.22, s * 2, s * 0.44);
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { c.beginPath(); c.arc(a * s, b * s * 0.28, s * 0.32, 0, 7); c.fill(); } c.restore(); }
// pointer helper: a canvas point in its own pixels
export const at = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
export function listen(cv, h) { const on = Object.entries(h); for (const [k, f] of on) cv.addEventListener(k, f); return () => { for (const [k, f] of on) cv.removeEventListener(k, f); }; }
