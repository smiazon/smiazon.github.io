// ============================================================================
//  Home, played: the keyboard and the drum kit in the studio. X at either sits Miko at it (home.js), and then the computer's keys are
//  the instrument: at the keyboard A S D F G H J K L ; are the white keys up from middle C and W E T Y U O P the black ones between
//  (they go down as they're held); at the kit Space is the kick, J the snare, H and U the hi-hat shut and open, F G K the toms, Y the
//  crash, L the ride (the heads flash, the cymbals rock). X again, C, or walking off (the arrows; at the kit W A S D too) leaves.
//  Both are recordings when this copy has them (audio/free/sfx: an upright piano sampled every fifth, VSCO 2 CE, the notes between pitched
//  from the nearest; a jazz kit, Virtuosity Drums, shared with the Fanal in audio/tv/shared; all CC0), synthesized on the spot otherwise, into the game's own sfx bus, so the sound
//  switch and the master volume hold.
// ============================================================================
import { S, THREE, damp } from './core.js';
import { APT } from './world.js';
import { dog, moveToPose } from './actors.js';
import { playPaws, strike, mikoPlay } from './miko.js';/* (2026-12-26: her paws on the keys and the drums) */
import { AU, recBuf } from './audio.js';
import { FURN } from './homefurn.js';

export const PLAY = { on: null, t: 0, from: null };
export const PLAY_HINT = { piano: 'a s d f g h j k l ; white keys · w e t y u o p black keys · c leave', drums: 'space kick · j snare · h u hat · f g k toms · y crash · l ride · c leave' };/* (X leaves too) */
const WHITE = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], W_MIDI = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
const BLACK = ['KeyW', 'KeyE', 'KeyT', 'KeyY', 'KeyU', 'KeyO', 'KeyP'], B_MIDI = [61, 63, 66, 68, 70, 73, 75];
const DRUM = { Space: 'kick', KeyJ: 'snare', KeyH: 'hat', KeyU: 'open', KeyF: 'tom1', KeyG: 'tom2', KeyK: 'tom3', KeyY: 'crash', KeyL: 'ride' };

// ---------------------------------------------------------------- the sound: one small bus into the sfx bus, a little of it to the room's reverb
let bus = null;
function out() { const c = AU.ctx; if (!c || !AU.on) return null;
  if (!bus || bus.context !== c) { bus = c.createGain(); bus.gain.value = 0.7; bus.connect(AU.sfx || AU.master || c.destination); if (AU.rev) { const w = c.createGain(); w.gain.value = 0.16; bus.connect(w); w.connect(AU.rev); } }
  return bus; }
// the keys: a soft electric piano (a triangle with two partials over it, the brightness falling as it rings), held while the key is
const held = {};
const PIANO = [['c3', 48], ['g3', 55], ['c4', 60], ['g4', 67], ['c5', 72], ['g5', 79], ['c6', 84]];
function sampled(code, midi, o) { let best = null; for (const p of PIANO) if (!best || Math.abs(p[1] - midi) < Math.abs(best[1] - midi)) best = p;
  const b = recBuf('piano_' + best[0]); if (!b) { for (const p of PIANO) recBuf('piano_' + p[0]); return false; }/* (all of them start loading at the first key) */
  const c = AU.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = Math.pow(2, (midi - best[1]) / 12); g.gain.value = 0.42; s.connect(g); g.connect(o); s.start(t);
  held[code] = { g, os: [s] }; return true; }
function noteOn(code, midi) { noteOff(code); const o = out(); if (!o) return; if (sampled(code, midi, o)) return; const c = AU.ctx, t = c.currentTime, f = 440 * Math.pow(2, (midi - 69) / 12), g = c.createGain(), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(f * 3, t + 0.9);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.006); g.gain.exponentialRampToValueAtTime(0.11, t + 0.5); g.gain.exponentialRampToValueAtTime(0.02, t + 3.2);
  const os = [['triangle', 1, 1], ['sine', 2, 0.35], ['sine', 3.01, 0.12]].map(([ty, m, a]) => { const x = c.createOscillator(), xg = c.createGain(); x.type = ty; x.frequency.value = f * m; xg.gain.value = a; x.connect(xg); xg.connect(lp); x.start(t); x.stop(t + 3.4); return x; });
  lp.connect(g); g.connect(o); held[code] = { g, os }; }
function noteOff(code) { const h = held[code]; if (!h) return; delete held[code]; const c = AU.ctx, t = c.currentTime;
  try { h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(Math.max(0.0001, h.g.gain.value), t); h.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); for (const x of h.os) x.stop(t + 0.25); } catch (e) {} }
// the kit: each voice a tone that drops, a burst of filtered noise, or a stack of square partials for the metal
const env = (c, t, a, d, o) => { const g = c.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(o); return g; };
const tone = (c, t, type, f0, f1, d, a, o) => { const x = c.createOscillator(); x.type = type; x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f1, t + d * 0.7); x.connect(env(c, t, a, d, o)); x.start(t); x.stop(t + d + 0.03); };
const hiss = (c, t, type, f, q, d, a, o) => { if (!AU.noise) return null; const n = c.createBufferSource(), fl = c.createBiquadFilter(), g = env(c, t, a, d, o); n.buffer = AU.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q; n.connect(fl); fl.connect(g); n.start(t, Math.random() * 2); n.stop(t + d + 0.03); return g; };
const metal = (c, t, f0, d, a, hp, o) => { const g = env(c, t, a, d, o), h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; h.connect(g); for (const r of [2, 3, 4.16, 5.43, 6.79, 8.21]) { const x = c.createOscillator(); x.type = 'square'; x.frequency.value = f0 * r; x.connect(h); x.start(t); x.stop(t + d + 0.03); } return g; };
let openHat = [];
const KIT = { kick: ['kick', 1, 0.8], snare: ['snare', 1, 0.6], hat: ['hat', 1, 0.4], open: ['open', 1, 0.4], tom1: ['htom', 1, 0.6], tom2: ['ltom', 1, 0.6], tom3: ['ltom', 0.8, 0.65], crash: ['crash', 1, 0.45], ride: ['ride', 1, 0.45] };/* (the floor tom: the low one pitched down) */
function kit(n, o) { const [k, rate, v] = KIT[n], b = recBuf('kit_' + k); if (!b) { for (const q in KIT) recBuf('kit_' + KIT[q][0]); return false; }
  const c = AU.ctx, t = c.currentTime;
  if (n === 'hat' || n === 'open') { for (const g of openHat) try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); } catch (e) {} openHat = []; }/* (shut: the open one stops ringing) */
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.02); g.gain.value = v * (0.9 + Math.random() * 0.1); s.connect(g); g.connect(o); s.start(t); if (n === 'open') openHat = [g]; return true; }
function drum(n) { const D = FURN.drums; if (D) D.hit(n === 'open' ? 'hat' : n, n === 'hat' ? 0.45 : 1); const o = out(); if (!o) return; if (kit(n, o)) return; const c = AU.ctx, t = c.currentTime;
  if (n === 'kick') { tone(c, t, 'sine', 150, 42, 0.34, 0.9, o); hiss(c, t, 'lowpass', 900, 0.5, 0.03, 0.25, o); }
  else if (n === 'snare') { tone(c, t, 'triangle', 210, 150, 0.13, 0.4, o); hiss(c, t, 'highpass', 1400, 0.6, 0.2, 0.4, o); }
  else if (n === 'hat' || n === 'open') { for (const g of openHat) try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); } catch (e) {}/* (shut: the open one stops ringing) */
    const d = n === 'hat' ? 0.06 : 0.45, a = metal(c, t, 540, d, 0.045, 7000, o), b = hiss(c, t, 'highpass', 8000, 0.7, d, 0.16, o); openHat = n === 'open' ? [a, b].filter(Boolean) : []; }
  else if (n === 'crash') { metal(c, t, 330, 1.5, 0.05, 5000, o); hiss(c, t, 'highpass', 5500, 0.6, 1.4, 0.2, o); }
  else if (n === 'ride') { metal(c, t, 410, 0.9, 0.045, 6500, o); hiss(c, t, 'bandpass', 6500, 2, 0.4, 0.07, o); }
  else { const f = { tom1: 190, tom2: 135, tom3: 100 }[n]; tone(c, t, 'sine', f, f * 0.62, 0.34, 0.6, o); hiss(c, t, 'lowpass', 700, 0.5, 0.04, 0.14, o); } }

// ---------------------------------------------------------------- in and out
const _p = new THREE.Vector3(), _t = new THREE.Vector3();
/* in (2026-12-01): she steps up onto the bench or the throne and turns to the keys in 0.3-0.6 s (actors.js moveToPose: a climb, the front paws
   first), and sits once there; the keys play from the start. C or X: back down where she came from, the same way */
export function startPlay(kind) { const I = FURN[kind]; if (!I || !APT.group) return; const g = APT.group, p = g.localToWorld(_p.set(I.seat[0], APT.fy + I.y, I.seat[1]));
  const q = g.localToWorld(_t.set(I.look[0], 0, I.look[kind === 'piano' ? 2 : 1])); PLAY.from = dog.pos.distanceTo(p) < 1.6 ? [dog.pos.clone(), dog.yaw] : null; moveToPose(p.x, p.y, p.z, Math.atan2(q.x - p.x, q.z - p.z)); dog.sitReq = true; if (kind === 'piano') for (const p of PIANO) recBuf('piano_' + p[0]); else for (const q in KIT) recBuf('kit_' + KIT[q][0]);/* (decoded while she sits down) */ PLAY.on = kind; PLAY.t = 0; S.camOverride = playCam;
  if (kind === 'piano') playPaws(true, flatW(FURN.piano.key(false, 3)), flatW(FURN.piano.key(false, 6))); else playPaws(true); }
/* her paws on the keys and the drums (miko.js). The flat's u, y, v (y over its floor for the keys, the group's own for the kit); the drums out of a paw's reach are struck toward */
function flatW(p, abs) { return p ? APT.group.localToWorld(new THREE.Vector3(p[0], abs ? p[1] : APT.fy + p[1], p[2])) : null; }
function pawOn(p) { const w = flatW(p); if (w) strike(w); }
function drumPaw(n) { if (n === 'kick') { mikoPlay.beat = Math.min(1.3, mikoPlay.beat + 0.7); return; }/* (a hind foot's: the nod only) */ const D = FURN.drums, a = D && D.where(n === 'open' ? 'hat' : n); if (!a) return; const w = flatW(a, true), p = dog.pos, dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, 0.27); w.set(p.x + dx / d * r, Math.min(w.y, p.y + 0.36), p.z + dz / d * r); strike(w, { v: n === 'crash' ? 1.2 : n === 'hat' ? 0.6 : 1 }); }
export function stopPlay(back) { if (!PLAY.on) return; playPaws(false); if (back && PLAY.from) { const [f, a] = PLAY.from; dog.sitReq = false; moveToPose(f.x, f.y, f.z, Math.atan2(f.x - dog.pos.x, f.z - dog.pos.z)); }/* (back down, the way she came, round the keys) */ for (const k in held) noteOff(k); if (FURN.piano) for (let i = 0; i < 10; i++) { FURN.piano.press(false, i, false); FURN.piano.press(true, i, false); } PLAY.on = null; if (S.camOverride === playCam) S.camOverride = null; }
// the camera: over Miko's shoulder at the keys, close enough to see them go down; behind and above the throne at the kit
function playCam(cam, dt) { const g = APT.group, FY = APT.fy, k = 1 - Math.exp(-dt * 4);
  if (PLAY.on === 'piano') { const P = FURN.piano; g.localToWorld(_p.set(P.seat[0] - 0.62, FY + 1.68, P.seat[1] - 0.16)); g.localToWorld(_t.set(P.look[0], FY + P.look[1] - 0.04, P.look[2])); }
  else { const D = FURN.drums, sa = Math.sin(D.a), ca = Math.cos(D.a); g.localToWorld(_p.set(D.seat[0] - sa * 1.25 + ca * 0.35, FY + 1.75, D.seat[1] - ca * 1.25 - sa * 0.35)); g.localToWorld(_t.set(D.look[0], FY + 0.72, D.look[1])); }
  cam.position.lerp(_p, k); cam.lookAt(_t); cam.fov = damp(cam.fov, 46, 4, dt); cam.updateProjectionMatrix(); }

// ---------------------------------------------------------------- keys (home.js calls this first while PLAY.on; true: the key was ours, nothing else gets it)
export function playKey(e, down) { const c = e.code;
  if (!down) { const w = WHITE.indexOf(c), b = BLACK.indexOf(c); if (PLAY.on === 'piano' && (w >= 0 || b >= 0)) { noteOff(c); FURN.piano.press(b >= 0, b >= 0 ? b : w, false); } return false; }
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (c === 'KeyX' || c === 'KeyC') { if (!e.repeat) stopPlay(true); return true; }
  if (/^Arrow|^Shift/.test(c) || c === 'KeyN' || c === 'Escape' || (PLAY.on === 'drums' && /^Key[WASD]$/.test(c))) return false;/* walking off is the game's own; N is still the sound switch; ESC the menu */
  if (e.repeat) return true;
  if (PLAY.on === 'piano') { const w = WHITE.indexOf(c), b = BLACK.indexOf(c); if (w >= 0 || b >= 0) { pawOn(FURN.piano.key(b >= 0, b >= 0 ? b : w)); noteOn(c, b >= 0 ? B_MIDI[b] : W_MIDI[w]); FURN.piano.press(b >= 0, b >= 0 ? b : w, true); dog.happyT = Math.max(dog.happyT || 0, 0.5); } }
  else if (DRUM[c]) { drumPaw(DRUM[c]); drum(DRUM[c]); dog.happyT = Math.max(dog.happyT || 0, 0.5); }
  return true; }

// ---------------------------------------------------------------- every frame (home.js): she got up, or left the flat
export function updatePlay(dt, L, indoor) { if (!PLAY.on) return; PLAY.t += dt; const I = FURN[PLAY.on];
  if (!indoor || !L || (PLAY.t > 0.3 && !dog.mv && (dog.speed > 0.15 || Math.hypot(L.u - I.seat[0], L.v - I.seat[1]) > 0.3 || L.y < I.y - 0.2))) stopPlay(); }
