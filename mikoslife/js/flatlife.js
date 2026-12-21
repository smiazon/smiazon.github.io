// ============================================================================
//  The flat, lived in (2026-12-05): small things going on while nobody's home. The fridge hums (its compressor running a while, then
//  resting), the wall clock in the hall ticks (its hands on the game's hour: world.js), the baseboard under the living-room window ticks as
//  it warms on a cold evening, a phone charging from the outlet by Miko's water bowl with its little light breathing, a mug of tea left on the
//  dining table. The plants by the windows sway a little (homefurn.js). Every sound goes in at its own spot through the flat's walls
//  (audio.js occIn) and fades with Miko's distance from it; nothing plays outside the flat or while the audio is suspended. No new lights.
//  updateFlatLife(dt) every frame (onboard.js)
// ============================================================================
import { THREE, S } from './core.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { dog } from './actors.js';
import { AU, occIn, recPlay, recBuf } from './audio.js';
import { TOD, CLK } from './daytime.js';

const FRIDGE = [4.67, 2.45], CLOCK = [3.70, 4.22], HEAT = [5.3, 9.75], PLUG = [3.65, 0.3, 3.34];
const LF = { built: false, led: null, scr: null, hum: null, humOn: true, humT: 25, tick: 0, tock: false, heatT: 6, ledT: 0, scrT: 0, scrK: 0, humV: -1 };
const near = (u, v, r) => { if (!APT.toLocal) return 0; const [a, b] = APT.toLocal(dog.pos.x, dog.pos.z), d = Math.hypot(a - u, b - v); return 1 / (1 + (d / r) * (d / r)); };

// ---------------------------------------------------------------- the things: the charger and the phone, the mug
function build() {
  if (LF.built || !APT.group || !FURN.built) return; LF.built = true; const g = APT.group, FY = APT.fy || 0;
  const L = c => new THREE.MeshLambertMaterial({ color: c }), add = (geo, m, u, y, v, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(u, FY + y, v); o.rotation.y = ry; g.add(o); return o; };
  /* the outlet on the hall wall by the bowls (the wall's face at u 3.635, the room on +u), a white charger in it, its cable down to a phone face up on the floor */
  const [pu, py, pv] = PLUG; add(new THREE.BoxGeometry(0.008, 0.11, 0.07), L(0xf4f2ec), pu, py, pv);
  add(new THREE.BoxGeometry(0.028, 0.045, 0.038), L(0xf8f8f6), pu + 0.018, py - 0.018, pv);
  LF.led = add(new THREE.BoxGeometry(0.003, 0.004, 0.004), new THREE.MeshBasicMaterial({ color: 0x88ffb0, toneMapped: false }), pu + 0.0335, py - 0.004, pv + 0.01);
  { const pts = [[pu + 0.02, py - 0.04, pv], [pu + 0.026, py - 0.16, pv + 0.004], [pu + 0.03, 0.03, pv + 0.01], [pu + 0.04, 0.018, pv + 0.03], [pu + 0.03, 0.018, pv + 0.04]].map(p => new THREE.Vector3(p[0], FY + p[1], p[2]));
    const cab = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0025, 4), L(0xeeeeea)); g.add(cab); }
  add(new THREE.BoxGeometry(0.072, 0.008, 0.15), L(0x1a1a1e), pu + 0.1, 0.018, pv + 0.04, Math.PI / 2 - 0.2);
  LF.scr = add(new THREE.BoxGeometry(0.064, 0.002, 0.138), new THREE.MeshBasicMaterial({ color: 0x0c0d12 }), pu + 0.1, 0.0225, pv + 0.04, Math.PI / 2 - 0.2);/* (dark; now and then a message lights it) */
  /* the mug of tea on the dining table (top 0.76; the candle in its middle at u 5.72, v 5.02), its teabag's tag over the rim */
  const mu = 5.5, mv = 5.38, top = 0.76;
  const prof = [[0, 0], [0.036, 0], [0.04, 0.005], [0.041, 0.092], [0.037, 0.094], [0.036, 0.012], [0, 0.012]].map(p => new THREE.Vector2(p[0], p[1]));
  add(new THREE.LatheGeometry(prof, 22), new THREE.MeshLambertMaterial({ color: 0x5a7a9a, side: THREE.DoubleSide }), mu, top, mv);
  const hd = add(new THREE.TorusGeometry(0.024, 0.006, 6, 14, Math.PI), L(0x5a7a9a), mu + 0.04, top + 0.05, mv, 0); hd.rotation.z = -Math.PI / 2;
  add(new THREE.CircleGeometry(0.035, 18).rotateX(-Math.PI / 2), L(0x8a5a2e), mu, top + 0.078, mv);
  add(new THREE.BoxGeometry(0.0015, 0.05, 0.0015), L(0xe8e0cc), mu - 0.02, top + 0.075, mv - 0.03);
  add(new THREE.BoxGeometry(0.003, 0.028, 0.022), L(0xd8a040), mu - 0.024, top + 0.045, mv - 0.045, 0.3);
}

// ---------------------------------------------------------------- the sounds
/* (2026-12-21: the fridge, the clock and the heater recorded: a fridge's hum, a seamless loop, and its compressor's click; a wall clock's tick; a radiator's
   ticks as it warms. BigSoundBank CC0, audio/free/sfx. The made ones only while they load) */
function humStart(c) {
  const rb = recBuf('fridgehum'); if (rb) { const src = c.createBufferSource(); src.buffer = rb; src.loop = true; src.loopStart = 0.06; src.loopEnd = rb.duration - 0.06; const k = c.createGain(); k.gain.value = 0.35;
    const g = c.createGain(); g.gain.value = 0; src.connect(k); k.connect(g); g.connect(occIn(FRIDGE[0], FRIDGE[1])); src.start(0, 0.06 + Math.random() * 8); LF.hum = { g, nodes: [src], real: 1 }; return; }
  const src = c.createBufferSource(); src.buffer = AU.brown; src.loop = true; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
  const o = c.createOscillator(); o.frequency.value = 120; const og = c.createGain(); og.gain.value = 0.18; const o2 = c.createOscillator(); o2.frequency.value = 240; const og2 = c.createGain(); og2.gain.value = 0.04;
  const g = c.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(g); o.connect(og); og.connect(g); o2.connect(og2); og2.connect(g);
  g.connect(occIn(FRIDGE[0], FRIDGE[1])); src.start(0, Math.random() * 3); o.start(); o2.start(); LF.hum = { g, nodes: [src, o, o2] };
}
function humStop() { const h = LF.hum; if (!h) return; LF.hum = null; LF.humV = -1; try { for (const n of h.nodes) n.stop(); h.g.disconnect(); } catch (e) {} }
function click(c, u, v, f, peak, d = 0.03) {
  const t = c.currentTime + 0.01, n = c.createBufferSource(); n.buffer = AU.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 5;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  n.connect(bp); bp.connect(g); g.connect(occIn(u, v)); n.start(t, Math.random() * 2); n.stop(t + d + 0.02);
}
function ping(c, u, v, f, peak) { if (recPlay('heater', { vol: peak * 1.6, rate: f / 2400, vary: 0.04, dest: occIn(u, v) })) return;
  const t = c.currentTime + 0.01, o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g); g.connect(occIn(u, v)); o.start(t); o.stop(t + 0.1); click(c, u, v, 1500, peak * 0.8, 0.02);
}

export function updateFlatLife(dt) {
  if (!S.indoor) { if (LF.hum) humStop(); return; }
  if (!LF.built) build();
  // the charger's light: breathing slow, green (full) ; the phone lights for a message now and then, then dims
  if (LF.led) { LF.ledT += dt; const k = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(LF.ledT * 1.3)); LF.led.material.color.setRGB(0.3 * k, 1.0 * k, 0.55 * k);
    LF.scrT -= dt; if (LF.scrT <= 0) { LF.scrT = 40 + Math.random() * 70; LF.scrK = 4; } if (LF.scrK > 0) { LF.scrK -= dt; const s = Math.max(0, Math.min(1, LF.scrK)) * Math.min(1, (4 - LF.scrK) * 4); LF.scr.material.color.setRGB(0.05 + 0.5 * s, 0.055 + 0.55 * s, 0.07 + 0.6 * s); } }
  const c = AU.ctx; if (!c || !AU.on || c.state !== 'running' || !AU.brown || !APT.toLocal) return;
  // the fridge: on a while (25-50 s), off a while (15-35 s), the hum easing in and out
  if (LF.hum && !LF.hum.real && !LF.humOn && LF.hum.g.gain.value < 0.001 && recBuf('fridgehum')) humStop();/* (the recording's in: swap the made hum for it, while the fridge rests) */
  if (!LF.hum) humStart(c); LF.humT -= dt; if (LF.humT <= 0) { LF.humOn = !LF.humOn; LF.humT = LF.humOn ? 25 + Math.random() * 25 : 15 + Math.random() * 20; if (!LF.humOn && !recPlay('fridgeclick', { vol: 0.06 * near(...FRIDGE, 1.6), dest: occIn(FRIDGE[0], FRIDGE[1]), vary: 0.04 })) click(c, FRIDGE[0], FRIDGE[1], 900, 0.05 * near(...FRIDGE, 1.6), 0.08); }
  { const v = +(LF.humOn ? 0.09 * near(...FRIDGE, 1.6) : 0).toFixed(3); if (v !== LF.humV) { LF.humV = v; const g = LF.hum.g.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + (LF.humOn ? 1.5 : 2.5)); } }
  // the clock: tick, tock, once a second, heard from a few metres
  LF.tick -= dt; if (LF.tick <= 0) { LF.tick += 1; if (LF.tick < 0) LF.tick = 1; const a = near(...CLOCK, 1.3); if (a > 0.04) { LF.tock = !LF.tock; if (!recPlay('ticktock', { vol: 0.05 * a, rate: LF.tock ? 0.94 : 1, vary: 0.01, dest: occIn(CLOCK[0], CLOCK[1]) })) click(c, CLOCK[0], CLOCK[1], LF.tock ? 2700 : 3300, 0.06 * a); } }
  // the baseboard heater on a cold evening (after sunset, or before it's up): a tick, sometimes two, as the metal warms
  const cold = TOD.dayK < 0.5 || CLK.h < 8 || CLK.h > 17; LF.heatT -= dt;
  if (LF.heatT <= 0) { LF.heatT = 5 + Math.random() * 14; if (cold) { const a = near(...HEAT, 1.8); if (a > 0.03) { ping(c, HEAT[0], HEAT[1], 2100 + Math.random() * 700, 0.035 * a); if (Math.random() < 0.4) setTimeout(() => { if (S.indoor && AU.ctx && AU.ctx.state === 'running') ping(AU.ctx, HEAT[0], HEAT[1], 1900 + Math.random() * 600, 0.025 * a); }, 140 + Math.random() * 300); } } }
}
try { window.__mikoFlatLife = LF; } catch (e) {}
