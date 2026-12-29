// ============================================================================
//  Home life after the ending (2026-12-13, the owner: "after the game is beaten, Mark and Emily LIVE in the flat while you play Miko").
//  Once the ending has been seen (story.js: the progress save's story.end), every time Miko is home the two of them are there, living:
//  each picks something to do, walks to it round the furniture (a grid of the flat's floor, A*, the corners cut), does it from start to
//  finish and picks again. Nothing pops into a hand: a drink is stand up, walk to the kitchen, open the fridge (its door swings), take it,
//  close it, carry it back, sit, drink. Now and then one asks the other ("hey baby, want me to make us tea?" "yes please") and they do it
//  together, then sit and talk, a real back-and-forth. 8% of the times one picks something, the bathroom first: the door shuts, ~23 s,
//  a flush, 2 s and it opens again. What one of them is using (a TV, the piano, the drums, a computer, Mark's book, the balcony chair) is
//  not offered to Miko (home.js asks lockOut), and they always watch the same TV, so she always has the other. X near one of them: they
//  turn to her, pet her or smile, and say something sweet (homelines.js).
//  Runs from story.js's tick (the END.after spot): step() returns true while it has them. Paused out of the flat, in menus, in the dream.
//  Nothing saved: they just carry on their life where it was. window.__mikoHome: the dev API (force an activity, speed up time).
// ============================================================================
import { boxOf, floatAt } from './boxof.js';
import { THREE, S, camera, solidAt, groundAt } from './core.js';
import { APT } from './world.js';
import { HOOK } from './people.js';
import { dog, softFx } from './actors.js';
import { AU, recPlay, recBuf, occIn } from './audio.js';
import { FURN } from './homefurn.js';
import { CLK } from './daytime.js';
import { has as hasMedia } from './media.js';
import { TO_MIKO, ASK, CHAT, TOPICS, MIKO_NAMES, WALK_YES, TREAT, WALK_ASKED, WALK_DOOR, WALK_CLIP, WALK_LATE } from './homelines.js';
import { moveToPose } from './actors.js';
import { BK, FF, offer as barkOffer, barkStep, ffMark } from './homebark.js';/* (2026-12-13, the owner: the secret ask after a bark, a treat or a walk) */

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, rnd = (a, b) => a + Math.random() * (b - a), pick = A => A[Math.floor(Math.random() * A.length)];
const angD = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const turn = (a, b, k) => { const d = angD(a, b); return Math.abs(d) <= k ? b : a + Math.sign(d) * k; };
let HM = null, FA = null, HP = null, HV = null;/* home.js (the TVs), flatact.js (the X choice, the taps), homeplay.js, homevibe.js: loaded late (story.js is in their import tree) */
Promise.all([import('./home.js'), import('./flatact.js'), import('./homeplay.js'), import('./homevibe.js')]).then(([a, b, c, d]) => { HM = a; FA = b; HP = c; HV = d; regTalk(); }).catch(e => console.warn('[homelife]', e));
let WALKF = null, LEASHF = null;/* homewalk.js: the walk, the three of them (2026-12-13, the owner); LEASHF: its lead, clipped on in the hall */
import('./homewalk.js').then(m => { LEASHF = m.leashOn; WALKF = m.makeWalk({ PPL, LIVE, say: (p, t) => say(p, t), log: (w, e) => log(w, e), fillM: th => fillM(th), abortAll: () => abortAll(), hideAll: () => hideAll(), home: () => { try { homeAgain(); } catch (e) { console.warn('[homelife] home again', e); } }, both: () => [PPL.Mark, PPL.Emily] }); }).catch(e => console.warn('[homelife] walk', e));

const FY = () => APT.fy || 0;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _h = new THREE.Vector3();
const W = (u, y, v, o = _v) => APT.group.localToWorld(o.set(u, FY() + y, v));
const mikoL = () => { const [u, v] = APT.toLocal(dog.pos.x, dog.pos.z); return { u, v, y: dog.pos.y - FY() }; };
const LOG = [];/* (tests: what happened when) */
const log = (who, ev) => { const e = { t: +(performance.now() / 1000).toFixed(2), who, ev }; LOG.push(e); if (LOG.length > 300) LOG.shift(); if (LIVE.verbose) console.info('[home]', who, ev); };

// ---------------------------------------------------------------- the floor: a 10 cm grid of where a person can stand (built once, in the flat)
const G = { C: 0.1, NU: 110, NV: 112, ok: null, fy: null, built: false }, G2 = { ok: null };/* G2: the same floor with less room round each person (the gap between the sofa and the coffee table, a chair pulled out): tried when G has no way */
function buildGrid() {
  const { C, NU, NV } = G, t0 = performance.now(); G.ok = new Uint8Array(NU * NV); G2.ok = new Uint8Array(NU * NV); G.fy = new Float32Array(NU * NV); APT.group.updateMatrixWorld(true); const fy0 = FY();
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const u = (i + 0.5) * C, v = (j + 0.5) * C; if (u < 0.3 || u > 10.42 || v < 0.3 || v > 10.85) continue;
    W(u, 0, v, _w); const gy = groundAt(_w.x, _w.z, fy0 + 0.35, 0.05) - fy0; if (!(gy > -0.35 && gy < 0.12)) continue; const y = fy0 + gy;
    G.fy[j * NU + i] = gy; if (solidAt(_w.x, _w.z, y + 0.25, 0.07) || solidAt(_w.x, _w.z, y + 0.9, 0.07) || solidAt(_w.x, _w.z, y + 1.5, 0.07)) continue; G2.ok[j * NU + i] = 1;
    if (solidAt(_w.x, _w.z, y + 0.25, 0.17) || solidAt(_w.x, _w.z, y + 0.9, 0.17) || solidAt(_w.x, _w.z, y + 1.5, 0.17)) continue;
    G.ok[j * NU + i] = 1; }
  G.built = true; G.ms = Math.round(performance.now() - t0); }
const cellOf = (u, v) => { const i = Math.floor(u / G.C), j = Math.floor(v / G.C); return i < 0 || j < 0 || i >= G.NU || j >= G.NV ? -1 : j * G.NU + i; };
let OK = null;/* the grid in use: G.ok, or G2.ok while squeezing */
const freeAt = (u, v) => { const c = cellOf(u, v); return c >= 0 && (OK || G.ok)[c] === 1; };
const floorAt = (u, v) => { const c = cellOf(u, v); return c >= 0 ? G.fy[c] : 0; };
const cu = c => (c % G.NU + 0.5) * G.C, cv = c => (Math.floor(c / G.NU) + 0.5) * G.C;
function nearestFree(u, v, R = 1.3) { if (freeAt(u, v)) return [u, v]; const ok = OK || G.ok, n = Math.ceil(R / G.C), c0 = cellOf(u, v); if (c0 < 0) return null; const i0 = c0 % G.NU, j0 = Math.floor(c0 / G.NU); let best = null, bd = 1e9;
  for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { if (i < 0 || j < 0 || i >= G.NU || j >= G.NV || !ok[j * G.NU + i]) continue; const d = Math.hypot((i + 0.5) * G.C - u, (j + 0.5) * G.C - v); if (d < bd) { bd = d; best = [(i + 0.5) * G.C, (j + 0.5) * G.C]; } }
  return best; }
function lineFree(u0, v0, u1, v1) { const d = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.ceil(d / 0.05)); for (let k = 0; k <= n; k++) if (!freeAt(u0 + (u1 - u0) * k / n, v0 + (v1 - v0) * k / n)) return false; return true; }
/* A* over the grid (8 ways, no corner cutting), then the corners pulled tight (each point to the furthest one it sees straight) */
const AS = { g: null, from: null, seen: null, stamp: 0, hf: [], hi: [] };
/* the way from a to near b: on G; failing that, squeezing (G2) */
function route(a, b) { OK = null; const r = route1(a, nearestFree(b[0], b[1]) || b); if (r) return r; OK = G2.ok; const a2 = nearestFree(a[0], a[1]), b2 = nearestFree(b[0], b[1]); const r2 = a2 && b2 ? route1(a2, b2) : null; if (r2 && Math.hypot(a2[0] - a[0], a2[1] - a[1]) > 0.02) r2.unshift(a2); OK = null; return r2; }
function route1(a, b) {
  const ok = OK || G.ok, N = G.NU * G.NV, s = cellOf(a[0], a[1]), t = cellOf(b[0], b[1]); if (s < 0 || t < 0 || !ok[s] || !ok[t]) return null; if (s === t) return [b];
  if (!AS.g) { AS.g = new Float32Array(N); AS.from = new Int32Array(N); AS.seen = new Uint32Array(N); AS.done = new Uint32Array(N); }
  const st = ++AS.stamp, hf = AS.hf, hi = AS.hi; hf.length = hi.length = 0; const tu = t % G.NU, tv = Math.floor(t / G.NU);
  const H = c => { const dx = Math.abs(c % G.NU - tu), dy = Math.abs(Math.floor(c / G.NU) - tv); return (dx + dy) + (1.4142 - 2) * Math.min(dx, dy); };
  const push = (f, c) => { hf.push(f); hi.push(c); let k = hf.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= hf[k]) break; [hf[p], hf[k]] = [hf[k], hf[p]]; [hi[p], hi[k]] = [hi[k], hi[p]]; k = p; } };
  const pop = () => { const c = hi[0], lf = hf.pop(), li = hi.pop(); if (hf.length) { hf[0] = lf; hi[0] = li; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hf.length && hf[l] < hf[m]) m = l; if (r < hf.length && hf[r] < hf[m]) m = r; if (m === k) break; [hf[m], hf[k]] = [hf[k], hf[m]]; [hi[m], hi[k]] = [hi[k], hi[m]]; k = m; } } return c; };
  AS.g[s] = 0; AS.seen[s] = st; AS.from[s] = -1; push(H(s), s); let found = false, it = 0;
  while (hf.length && it++ < 20000) { const c = pop(); if (AS.done[c] === st) continue; AS.done[c] = st; if (c === t) { found = true; break; } const i = c % G.NU, j = Math.floor(c / G.NU);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= G.NU || nj >= G.NV) continue; const n = nj * G.NU + ni; if (!ok[n] || AS.done[n] === st) continue;
      if (di && dj && (!ok[j * G.NU + ni] || !ok[nj * G.NU + i])) continue; const g = AS.g[c] + (di && dj ? 1.4142 : 1);
      if (AS.seen[n] !== st || g < AS.g[n]) { AS.seen[n] = st; AS.g[n] = g; AS.from[n] = c; push(g + H(n), n); } } }
  if (!found) return null; const cells = []; for (let c = t; c >= 0; c = AS.from[c]) cells.push(c); cells.reverse();
  const pts = cells.map(c => [cu(c), cv(c)]); pts[pts.length - 1] = [b[0], b[1]]; const out = []; let k = 0, cur = [a[0], a[1]];
  while (k < pts.length - 1) { let far = k + 1; for (let m = pts.length - 1; m > k + 1; m--) if (lineFree(cur[0], cur[1], pts[m][0], pts[m][1])) { far = m; break; } out.push(pts[far]); cur = pts[far]; k = far; }
  return out.length ? out : [b]; }

// ---------------------------------------------------------------- where things are (the flat's u, v metres; a: the way a person faces, atan2(du, dv))
const L_ = -PI / 2, R_ = PI / 2;
const SEAT = {
  couchM: { u: 6.5, v: 7.55, a: L_ }, couchE: { u: 6.5, v: 8.82, a: L_ }, cudM: { u: 6.5, v: 7.98, a: L_ }, cudE: { u: 6.5, v: 8.42, a: L_ },
  dineE: { u: 5.2, v: 5.37, a: R_, plate: [5.5, 5.37], fd: 0.12 }, dineM: { u: 6.24, v: 5.37, a: L_, plate: [5.94, 5.37], fd: 0.12 },
  pcM: { u: 8.18, v: 7.65, a: L_, fd: 0.14 }, pcE: { u: 8.18, v: 8.95, a: L_, fd: 0.14 },
  balc: { u: 2.15, v: 9.05, a: L_ }, balc2: { u: 1.05, v: 9.05, a: R_ },
  wc1: { u: 0.62, v: 3.0, a: R_ }, wc2: { u: 9.3, v: 2.95, a: L_ },
  bedEdge: { u: 2.36, v: 6.75, a: R_, y: 0.08 },/* (the mattress sits a little higher than a chair) */
  bedM: { u: 0.85, v: 7.42, a: R_, y: 0.56, bed: 1, side: [1.3, 8.08] }, bedE: { u: 0.85, v: 6.64, a: R_, y: 0.56, bed: 1, side: [1.25, 5.6] } };
const SPOT = { fridge: { u: 4.86, v: 2.86, a: PI }, kettle: { u: 6.2, v: 2.66, a: PI }, counter: { u: 5.55, v: 2.66, a: PI }, sink: { u: 6.5, v: 3.02, a: 0 },
  bar: { u: 4.42, v: 5.85, a: L_ }, martin: { u: 2.62, v: 5.02, a: PI }, standM: { u: 0.98, v: 8.08, a: L_ }, standE: { u: 0.95, v: 5.6, a: -0.89 },
  rail: { u: 2.7, v: 9.75, a: 0 }, dance: { u: 4.6, v: 7.0, a: 0 } };
const BATH = [{ k: 'b1', room: [0.25, 1.97, 0.25, 3.45], wc: 'wc1', inside: [1.5, 1.95], hall: [2.75, 1.92], door: { hinge: [1.99, 1.5], w: 0.84, ax: 'v', open: [-1, 0], shut: [0, 1] } },
  { k: 'b2', room: [7.88, 10.46, 1.6, 4.62], wc: 'wc2', inside: [9.1, 4.15], hall: [9.2, 5.25], door: { hinge: [8.77, 4.6], w: 0.68, ax: 'u', open: [0, -1], shut: [1, 0] } }];
function seatFor(k) { const s = SEAT[k]; return s; }
function pianoSeat() { const P = FURN.piano; if (!P) return null; const [u, v] = P.seat, l = P.look; return { u, v, a: Math.atan2(l[0] - u, l[2] - v), key: 'piano', fd: 0.1 }; }
function drumSeat() { const D = FURN.drums; if (!D) return null; const [u, v] = D.seat, l = D.look; return { u, v, a: Math.atan2(l[0] - u, l[1] - v), key: 'drums', fd: 0.1 }; }
function tankSpot() { const t = FURN.tank; return t ? { u: t[0], v: t[1] + 0.62, a: PI } : null; }
const front = S => S.bed ? S.side : [S.u + Math.sin(S.a) * (S.fd ?? 0.36), S.v + Math.cos(S.a) * (S.fd ?? 0.36)];
/* where a thing is handed to someone sitting there */
const handTo = S => S.bed ? S.side : [S.u + Math.sin(S.a) * 0.72, S.v + Math.cos(S.a) * 0.72];

// ---------------------------------------------------------------- the people
const LIVE = { on: false, init: false, fromEnd: false, shown: false, spd: 1, sh: 70, verbose: false, paused: false, t: 0, chat: null };
const mk = who => ({ who, b: null, u: 0, v: 0, y: 0, a: 0, clip: 'idle', rate: 1, reset: false, pitch: 0, look: 0, lookT: 0, seat: null, carry: null, co: null, act: '', next: [], brk: false,
  locks: new Set(), react: 0, reactClip: '', stepT: 0, wait: 0, last: '', vis: false, bag: [], lastLine: '' });
const PPL = { Mark: mk('Mark'), Emily: mk('Emily') };
const other = p => p === PPL.Mark ? PPL.Emily : PPL.Mark;
const CARRY_WALK = { treat: 'walk', cup: 'walkCup', tray: 'walkTray', plate: 'walkTray', two: 'walkTray', gtr: 'gtr', book: 'walk', bottle: 'walkCup' };
const CARRY_IDLE = { treat: 'idle', cup: 'idleCup', tray: 'tray', plate: 'tray', two: 'tray', gtr: 'gtr', book: 'idle', bottle: 'idleCup' };
const walkClip = p => CARRY_WALK[p.carry] || 'walk', idleClip = p => CARRY_IDLE[p.carry] || 'idle';

// ---------------------------------------------------------------- locks: what they're on, kept from Miko (and what Miko's on, kept from them)
const LOCKS = new Map();
const lock = (p, k) => { LOCKS.set(k, p.who); p.locks.add(k); };
const unlock = (p, k) => { if (LOCKS.get(k) === p.who) LOCKS.delete(k); p.locks.delete(k); };
const tvH = () => window.__mikoTV && window.__mikoTV.H;
function mikoOn(k) { const H = tvH(), L = mikoL();
  if (k === 'tv' || k === 'tv2') return !!(S.tvFocus && H && (H.tv === 2) === (k === 'tv2'));
  if (k === 'piano' || k === 'drums') return !!(HP && HP.PLAY.on === k);
  if (k === 'vibe') return !!(HV && HV.VB.on);
  if (k === 'book') return !!(FA && FA.ACT.on === 'book');
  if (k === 'pc_mark' || k === 'pc_emily') { const s = k === 'pc_mark' ? SEAT.pcM : SEAT.pcE; return !!(FA && FA.ACT.on && Math.hypot(L.u - s.u, L.v - s.v) < 0.9 && L.y > 0.25); }
  return false; }
const free = k => !LOCKS.has(k) && !mikoOn(k);
const inRoom = (r, L) => L.u > r[0] && L.u < r[1] && L.v > r[2] && L.v < r[3];
/* home.js's X choice: what they're using isn't offered (one line there) */
function lockOut(C) { if (!LIVE.on || !LOCKS.size) return; for (let i = C.length - 1; i >= 0; i--) if (LOCKS.has(C[i].k)) C.splice(i, 1); }

// ---------------------------------------------------------------- sounds: soft, each at its own spot, through the flat's walls (audio.js occIn)
const near = (u, v, r = 2.6) => { const L = mikoL(), d = Math.hypot(L.u - u, L.v - v); return 1 / (1 + (d / r) * (d / r)); };
const sOut = () => AU.ctx && AU.on && AU.sfx && AU.noise ? AU.ctx : null;
function rp(type, u, v, vol, o = {}) { if (!sOut()) return false; return recPlay(type, { ...o, vol: vol * near(u, v), dest: occIn(u, v) }); }
function hush(u, v, dt0, dur, type, f0, f1, q, peak, att = 0.02) { const c = sOut(); if (!c) return; const t0 = c.currentTime + dt0, k = near(u, v), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * k), t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(occIn(u, v)); s.start(t0, Math.random() * 2); s.stop(t0 + dur + 0.05); }
function tone(u, v, dt0, f, dur, peak, type = 'sine') { const c = sOut(); if (!c) return; const t0 = c.currentTime + dt0, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * near(u, v)), t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(occIn(u, v)); o.start(t0); o.stop(t0 + dur + 0.05); }
/* (2026-12-21) the flatmates' things on real takes, the made ones only while they load: tea and wine poured, the fridge's door, a door's latch, a cushion,
   a lighter, a joint's drag and the breath out, the oven's bell, a page, a fork on a plate, dough stirred and sprinkled, the kettle (BigSoundBank CC0; latch, cushion and fork Kenney CC0) */
const SND = {
  click: (u, v) => { if (!rp('click', u, v, 0.18, { rate: 0.9 })) tone(u, v, 0, 1800, 0.04, 0.03, 'triangle'); },
  clink: (u, v) => { if (!rp('clink', u, v, 0.22)) { tone(u, v, 0, 2600, 0.25, 0.03); tone(u, v, 0.01, 3900, 0.2, 0.015); } },
  pour: (u, v, d = 1.6, wine) => { if (rp(wine ? 'pourwine' : 'pour', u, v, 0.09, { vary: 0.04 })) return; hush(u, v, 0, d, 'bandpass', 700, 1500, 1.2, 0.05, 0.08); hush(u, v, 0.1, d * 0.9, 'highpass', 3000, 2400, 0.6, 0.012, 0.1); },
  fridgeOpen: (u, v) => { if (rp('fridgeopen', u, v, 0.14)) return; hush(u, v, 0, 0.35, 'lowpass', 300, 140, 0.8, 0.09, 0.01); hush(u, v, 0.05, 0.6, 'highpass', 2500, 1800, 0.5, 0.015, 0.1); },
  fridgeShut: (u, v) => { if (rp('fridgeshut', u, v, 0.16)) return; hush(u, v, 0, 0.25, 'lowpass', 220, 90, 1, 0.14, 0.005); SND.click(u, v); },
  door: (u, v) => { if (!rp('squeak', u, v, 0.05, { rate: 0.8 })) hush(u, v, 0, 0.5, 'bandpass', 500, 380, 3, 0.02, 0.1); },
  latch: (u, v) => { if (rp('latch', u, v, 0.12, { vary: 0.05 })) return; hush(u, v, 0, 0.12, 'lowpass', 900, 300, 1, 0.12, 0.004); SND.click(u, v); },
  flush: (u, v) => { if (!rp('flush', u, v, 0.6)) { hush(u, v, 0, 2.6, 'lowpass', 500, 1300, 0.8, 0.09, 0.15); hush(u, v, 2.4, 3.2, 'highpass', 3200, 2600, 0.6, 0.02, 0.4); } },
  step: (u, v) => { if (!rp('step_soft', u, v, 0.035, { vary: 0.1 })) hush(u, v, 0, 0.07, 'lowpass', 260, 120, 0.7, 0.025, 0.005); },
  sit: (u, v) => { if (!rp('sit', u, v, 0.1, { rate: 0.8, vary: 0.06 })) hush(u, v, 0, 0.4, 'lowpass', 420, 160, 0.7, 0.05, 0.03); },
  lighter: (u, v) => { if (rp('lighter', u, v, 0.12, { vary: 0.04 })) return; if (!rp('click', u, v, 0.25, { rate: 0.72 })) tone(u, v, 0, 3100, 0.03, 0.03, 'triangle'); hush(u, v, 0.06, 0.5, 'highpass', 1400, 1100, 0.7, 0.025, 0.04); },
  puff: (u, v) => { if (rp('drag', u, v, 0.07, { vary: 0.04 })) { rp('exhale', u, v, 0.06, { at: 1.6, vary: 0.04 }); return; } hush(u, v, 0, 1.4, 'bandpass', 900, 1500, 0.8, 0.02, 1.0); hush(u, v, 1.6, 1.4, 'bandpass', 700, 320, 0.6, 0.03, 0.1); },
  ding: (u, v) => { if (rp('ovending', u, v, 0.08, { vary: 0.01 })) return; tone(u, v, 0, 1568, 1.6, 0.05, 'triangle'); tone(u, v, 0.02, 2349, 1.2, 0.02); },
  plate: (u, v) => { if (!rp('clink', u, v, 0.14, { rate: 0.7 })) tone(u, v, 0, 1300, 0.2, 0.03, 'triangle'); },
  page: (u, v) => { if (!rp('page', u, v, 0.08, { vary: 0.06 })) hush(u, v, 0, 0.22, 'bandpass', 2600, 1100, 0.8, 0.04, 0.03); },
  fork: (u, v) => { if (rp('fork', u, v, 0.03, { rate: 1.3, vary: 0.06 })) return; tone(u, v, 0, 3400, 0.06, 0.012, 'triangle'); },
  bowl: (u, v) => { if (rp('stir', u, v, 0.05, { vary: 0.05 })) return; hush(u, v, 0, 1.2, 'bandpass', 600, 900, 2, 0.02, 0.1); },
  sprinkle: (u, v) => { if (rp('sprinkle', u, v, 0.05, { vary: 0.05 })) return; for (let i = 0; i < 6; i++) hush(u, v, i * 0.08, 0.05, 'highpass', 5000, 4800, 1, 0.012, 0.004); } };
/* a running sound (the kettle, the oven's fan): its gain eased; stop() fades it */
function loopSnd(u, v, f0, f1, dur, peak, type = 'bandpass', rec) { const c = sOut(); if (!c) return null; const t0 = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  const rb = rec && recBuf(rec); if (rb) { s.buffer = rb; s.loopStart = 0.06; s.loopEnd = rb.duration - 0.06; type = 'lowpass'; f0 *= 3; f1 = 14000; peak *= 0.6; }/* (a real one, a seamless loop: its low-pass opens as it heats) */ else s.buffer = AU.brown || AU.noise;
  s.loop = true; fl.type = type; fl.Q.value = rb ? 0.5 : 0.9; fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * near(u, v)), t0 + dur * 0.9); s.connect(fl); fl.connect(g); g.connect(occIn(u, v)); s.start(t0, Math.random());
  return { u, v, peak, g, stop() { try { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); s.stop(t + 0.35); } catch (e) {} } }; }
/* the guitar: Luiz Bonfá (the radio's Station 1, audio/station1.*) from the bed, only if this copy has it */
const GTR = { el: null, g: null, src: null };
function gtrMusic(on, u, v) { const f = ['mp3', 'm4a', 'ogg'].map(x => `audio/station1.${x}`).find(x => hasMedia(x));
  if (!on) { if (GTR.el) { GTR.el.pause(); } return; } if (!f || !AU.ctx || !AU.on) return;
  if (!GTR.el) { GTR.el = new Audio(f); GTR.el.loop = true; GTR.el.crossOrigin = 'anonymous'; try { GTR.src = AU.ctx.createMediaElementSource(GTR.el); GTR.g = AU.ctx.createGain(); GTR.src.connect(GTR.g); } catch (e) { GTR.el = null; return; } }
  try { GTR.g.disconnect(); } catch (e) {} GTR.g.connect(occIn(u, v, AU.master)); GTR.u = u; GTR.v = v; GTR.g.gain.value = 0.0001;
  GTR.el.addEventListener('loadedmetadata', () => { try { GTR.el.currentTime = (Date.now() / 1000) % (GTR.el.duration || 3600); } catch (e) {} }, { once: true });
  if (GTR.el.readyState > 0) try { GTR.el.currentTime = (Date.now() / 1000) % (GTR.el.duration || 3600); } catch (e) {}
  GTR.el.play().catch(() => {}); }
function gtrLevel() { if (!GTR.el || GTR.el.paused || !GTR.g) return; const want = LIVE.shown && !LIVE.paused ? 0.42 * near(GTR.u, GTR.v, 3.2) : 0; GTR.g.gain.value += (want - GTR.g.gain.value) * 0.08; }

// ---------------------------------------------------------------- the things they handle: the fridge's door, the bathroom doors, mugs, plates, the kettle
const PR = { built: false };
const LM = c => new THREE.MeshLambertMaterial({ color: c });
function buildProps() {
  if (PR.built || !APT.group) return; PR.built = true; const g = APT.group, fy = FY(), grp = new THREE.Group(); grp.name = 'homelife'; g.add(grp); PR.grp = grp;
  const add = (geo, mat, u, y, v, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(u, fy + y, v); m.rotation.y = ry; grp.add(m); return m; };
  /* the fridge's door: a steel leaf on its hinge (u 4.23), swinging out; inside, the cold white light and the shelves */
  { const piv = new THREE.Group(); piv.position.set(4.23, fy + 1.4, 2.31); grp.add(piv); const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.3, 0.05), LM(0xb8bcc2)); leaf.position.set(0.44, 0, 0.025); piv.add(leaf);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.9, 0.026), LM(0xd8dce0)); hd.position.set(0.85, 0, 0.065); piv.add(hd);
    const ins = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.46), LM(0xe8eef2)); ins.position.set(0.44, 0, -0.24); piv.add(ins);/* (the door's shelves, seen as it opens) */
    const c = document.createElement('canvas'); c.width = 64; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#f4f8fa'; x.fillRect(0, 0, 64, 96); x.fillStyle = '#c8d4da'; for (const y of [30, 58, 80]) x.fillRect(0, y, 64, 2);
    x.fillStyle = '#e8a040'; x.fillRect(8, 18, 10, 12); x.fillStyle = '#8ab860'; x.fillRect(26, 46, 16, 12); x.fillStyle = '#f0f0e8'; x.fillRect(46, 14, 9, 16); x.fillStyle = '#c84848'; x.fillRect(12, 68, 20, 12);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const inner = add(new THREE.PlaneGeometry(0.82, 1.24), new THREE.MeshBasicMaterial({ map: tx, color: 0xdde6ea }), 4.67, 1.4, 2.335); inner.visible = false; piv.visible = false;
    PR.fridge = { piv, inner, a: 0, want: 0 }; }
  /* the bathroom doors: white leaves, standing open against the wall till one of them goes in */
  PR.doors = BATH.map(B => { const D = B.door, piv = new THREE.Group(); piv.position.set(D.hinge[0], fy + 1.02, D.hinge[1]); grp.add(piv);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(D.w, 2.04, 0.04), LM(0xf6f3ee)); leaf.position.set(D.w / 2, 0, 0); piv.add(leaf);
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), LM(0xc8a040)); kn.position.set(D.w - 0.07, -0.02, 0.04); piv.add(kn); const kn2 = kn.clone(); kn2.position.z = -0.04; piv.add(kn2);
    const angOf = d => Math.atan2(-d[1], d[0]); const o = { piv, B, a0: angOf(D.open), a1: angOf(D.shut), k: 0, want: 0 }; piv.rotation.y = o.a0; return o; });
  /* the kettle on the cooktop, its little light */
  { const k = add(new THREE.CylinderGeometry(0.075, 0.09, 0.2, 14), LM(0xd8dce0), 6.34, 0.93 + 0.1, 1.98); add(new THREE.BoxGeometry(0.03, 0.14, 0.12), LM(0x1a1a1c), 6.34 + 0.09, 1.06, 1.98);
    PR.kLed = add(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0x401010 }), 6.34 - 0.06, 0.96, 2.06); PR.kettle = k; }
  /* the oven's window glowing while the cookies bake */
  PR.ovenGlow = add(new THREE.PlaneGeometry(0.46, 0.34), new THREE.MeshBasicMaterial({ color: 0xff8a30, transparent: true, opacity: 0.55, toneMapped: false }), 6.04, 0.44, 2.248); PR.ovenGlow.visible = false;
  /* mugs, wine glasses, plates, the cookie tray: little things, shown where they sit (in a hand they're the figure's own drawn cup or tray) */
  const prof = [[0, 0], [0.036, 0], [0.04, 0.005], [0.041, 0.092], [0.037, 0.094], [0.036, 0.012], [0, 0.012]].map(p => new THREE.Vector2(p[0], p[1])), mugG = new THREE.LatheGeometry(prof, 16);
  PR.mug = [LM(0xc8604a), LM(0xe8e2d4)].map(m => { const x = new THREE.Mesh(mugG, m); x.material.side = THREE.DoubleSide; x.visible = false; grp.add(x); return x; });
  const pl = new THREE.CylinderGeometry(0.12, 0.09, 0.018, 20), food = new THREE.SphereGeometry(0.06, 10, 6);
  PR.plate = [0, 1].map(i => { const q = new THREE.Group(); q.add(new THREE.Mesh(pl, LM(0xf4f2ee))); const f = new THREE.Mesh(food, LM(i ? 0xc8803a : 0xd89a4a)); f.scale.set(1, 0.45, 0.8); f.position.y = 0.02; q.add(f);
    const g2 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 5), LM(0x5a9a3a)); g2.position.set(0.05, 0.02, 0.03); q.add(g2); q.userData.food = [f, g2]; q.visible = false; grp.add(q); return q; });
  PR.tray = (() => { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.3), LM(0x2a2a2e))); const ck = new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10);
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(ck, LM(0xc89050)); c.position.set(-0.13 + (i % 3) * 0.13, 0.014, -0.09 + Math.floor(i / 3) * 0.09); q.add(c); } q.visible = false; grp.add(q); return q; })();
  PR.glass = [0, 1].map(() => { const q = new THREE.Group(); const gm = new THREE.MeshLambertMaterial({ color: 0xdde8ee, transparent: true, opacity: 0.45 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.07, 10), gm); b.position.y = 0.13; q.add(b);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 5), gm); s.position.y = 0.05; q.add(s); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.03, 10), LM(0x6a1428)); w.position.y = 0.115; q.add(w); q.visible = false; grp.add(q); return q; });
  /* books: Emily's own on her bedside table (a green cloth cover), and one in a hand while it's carried */
  const bookOf = (col) => { const q = new THREE.Group(); const cv = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.21), LM(col)); q.add(cv); const pg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.2), LM(0xf2ecdc)); pg.position.set(0.006, 0, 0); q.add(pg); return q; };
  PR.ebook = bookOf(0x3a6a4a); PR.ebook.position.set(0.6, fy + 0.62, 5.93); PR.ebook.rotation.y = 0.3; grp.add(PR.ebook);
  PR.hbook = [0x8a2a2a, 0x3a6a4a].map(c => { const q = bookOf(c); q.rotation.z = 0; q.children.forEach(m => m.rotation.x = Math.PI / 2); q.visible = false; grp.add(q); return q; });
  /* (2026-12-13, the owner: the treat, from the kitchen) a little biscuit bone, in a hand while it's carried and held out */
  PR.treat = (() => { const q = new THREE.Group(), m = LM(0xc8925a), k = new THREE.SphereGeometry(0.014, 7, 5); const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 7), m); bar.rotation.z = PI / 2; q.add(bar);
    for (const [x, z] of [[-0.036, -0.01], [-0.036, 0.01], [0.036, -0.01], [0.036, 0.01]]) { const b = new THREE.Mesh(k, m); b.position.set(x, 0, z); q.add(b); } q.visible = false; grp.add(q); return q; })();
  grp.traverse(o => { o.userData.noFig = true; }); }
const putAt = (o, u, y, v) => { o.position.set(u, FY() + y, v); o.visible = true; };
function propsStep(dt) {
  if (!PR.built) return; const F = PR.fridge; F.a += clamp(F.want - F.a, -dt * 2.4, dt * 2.4); F.piv.rotation.y = -F.a * 1.75; F.piv.visible = F.a > 0.01; F.inner.visible = F.a > 0.05;
  for (const d of PR.doors) { d.k += clamp(d.want - d.k, -dt * 1.8, dt * 1.8); const e = d.k * d.k * (3 - 2 * d.k); d.piv.rotation.y = d.a0 + angD(d.a0, d.a1) * e; }
  /* a shut bathroom door holds Miko out (and in): she's eased back from the doorway */
  for (const d of PR.doors) if (d.k > 0.5) { const L = mikoL(), D = d.B.door, inn = inRoom(d.B.room, L); if (L.y > 0.4) continue;
    if (D.ax === 'v') { if (L.v > D.hinge[1] - 0.02 && L.v < D.hinge[1] + D.w + 0.02 && Math.abs(L.u - D.hinge[0]) < 0.32) { const u = inn ? D.hinge[0] - 0.33 : D.hinge[0] + 0.33; W(u, 0, L.v, _w); dog.pos.x = _w.x; dog.pos.z = _w.z; } }
    else if (L.u > D.hinge[0] - 0.02 && L.u < D.hinge[0] + D.w + 0.02 && Math.abs(L.v - D.hinge[1]) < 0.32) { const v = inn ? D.hinge[1] - 0.33 : D.hinge[1] + 0.33; W(L.u, 0, v, _w); dog.pos.x = _w.x; dog.pos.z = _w.z; } }
  if (PR.kLed) PR.kLed.material.color.setHex(LIVE.kettle ? 0xff3020 : 0x401010); }
/* the things on the table where a plate goes: moved aside while they eat, put back after (the mug of tea, the drawing...) */
function tableClear(u, v, on) { const k = `${u},${v}`, M = PR.moved || (PR.moved = {});
  if (on) { if (M[k]) return; M[k] = []; const top = FY() + 0.76; for (const o of APT.group.children) { if (o === PR.grp || !o.position) continue; const p = o.position; if (Math.hypot(p.x - u, p.z - v) < 0.16 && p.y > top - 0.02 && p.y < top + 0.3) { M[k].push([o, p.z]); p.z = Math.max(4.42, p.z - 0.36); } } }/* (along the table, away from the plates' end: never off its edge, v 4.30 to 5.74) */
  else if (M[k]) { for (const [o, z] of M[k]) o.position.z = z; delete M[k]; } }
/* a piece of the flat's merged furniture made to vanish a while (the Martin off its hanger, the top book off Mark's bedside table): the
   triangles wholly inside a box (the flat's u, y, v) collapse, then come back as they were */
const HIDE = {};
function hideBox(key, box, on) { const g = APT.group; if (!g) return; let H = HIDE[key];
  if (!H) { H = HIDE[key] = { parts: [] }; const fy = FY(), [u0, u1, y0, y1, v0, v1] = box; const inB = (x, y, z) => x > u0 && x < u1 && y > fy + y0 && y < fy + y1 && z > v0 && z < v1;
    g.traverse(o => { if (!o.isMesh || o.parent === PR.grp || o.parent && o.parent.parent === PR.grp) return; const geo = o.geometry, pa = geo && geo.attributes.position; if (!pa) return;
      if (!o.matrixAutoUpdate || o.position.lengthSq() > 1e-6 || o.rotation.y || o.scale.x !== 1) { const p = o.position; if (geo.attributes.position.count < 400 && inB(p.x, p.y, p.z)) H.parts.push({ mesh: o }); return; }
      if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox; if (bb.max.x < u0 || bb.min.x > u1 || bb.max.z < v0 || bb.min.z > v1 || bb.max.y < fy + y0 || bb.min.y > fy + y1) return;
      const idx = geo.index, tri = idx ? idx.count / 3 : pa.count / 3, hit = [];
      for (let t = 0; t < tri; t++) { let all = true; for (let k = 0; k < 3; k++) { const i = idx ? idx.getX(t * 3 + k) : t * 3 + k; if (!inB(pa.getX(i), pa.getY(i), pa.getZ(i))) { all = false; break; } } if (all) hit.push(t); }
      if (hit.length) H.parts.push({ geo, idx, hit, keep: hit.map(t => idx ? [idx.getX(t * 3), idx.getX(t * 3 + 1), idx.getX(t * 3 + 2)] : [0, 1, 2].map(k => [pa.getX(t * 3 + k), pa.getY(t * 3 + k), pa.getZ(t * 3 + k)])) }); }); }
  if (H.on === on) return; H.on = on;
  for (const P of H.parts) { if (P.mesh) { P.mesh.visible = !on; continue; } const pa = P.geo.attributes.position;
    P.hit.forEach((t, n) => { const kp = P.keep[n]; if (P.idx) { for (let k = 0; k < 3; k++) P.idx.setX(t * 3 + k, on ? kp[0] : kp[k]); } else for (let k = 0; k < 3; k++) { const s = on ? kp[0] : kp[k]; pa.setXYZ(t * 3 + k, s[0], s[1], s[2]); } });
    if (P.idx) P.idx.needsUpdate = true; else pa.needsUpdate = true; } }
const MARTIN_BOX = [2.36, 2.88, 0.72, 2.02, 4.452, 4.7], BOOK_BOX = [0.46, 0.68, 0.581, 0.62, 7.86, 8.12];

// ---------------------------------------------------------------- the steps every activity is made of (generators: yield a frame, get its dt)
function* hold(p, clip, s, rate = 1) { let t = 0; p.clip = clip; p.rate = rate; while (t < s) { t += yield; p.clip = clip; p.rate = rate; } }
function* face(p, a) { let n = 0; while (Math.abs(angD(p.a, a)) > 0.04 && n++ < 200) { const dt = yield; p.a = turn(p.a, a, dt * 5); if (!p.seat) p.clip = idleClip(p); } p.a = a; }
function* until(p, fn, clip, rate = 1, max = 600) { let t = 0; while (!fn() && t < max) { if (clip) { p.clip = clip; p.rate = rate; } t += yield; } }
/* walking there: the grid's way round everything, slowing for each other and for Miko, a step aside if one of them stands in the way */
const SCOOT = { Mark: ['Scoot over, baby iggy', 'Excuse me, monkey', 'Coming through, little princess'], Emily: ['Excuse me, little princess', 'Scoot, skinny bunny', 'Let me by, baby princess'] };
function* go(p, u, v, o = {}) { p.detour = false;
  if (!G.built) buildGrid(); if (p.seat) yield* standUp(p);
  const s = freeAt(p.u, p.v) ? [p.u, p.v] : nearestFree(p.u, p.v) || [p.u, p.v];
  let path = route(s, [u, v]) || [[u, v]]; const e = path[path.length - 1]; if (Math.hypot(e[0] - u, e[1] - v) > 0.02) path.push([u, v]); if (Math.hypot(s[0] - p.u, s[1] - p.v) > 0.02) path.unshift(s);
  const sp = o.speed || 0.95; let stuck = 0;
  while (path.length) { const dt = yield; if (o.stop && o.stop()) break;/* (a moving goal: Miko) */ const [tu, tv] = path[0], du = tu - p.u, dv = tv - p.v, d = Math.hypot(du, dv); if (d < 0.03) { path.shift(); p.detour = false; continue; }
    const want = Math.atan2(du, dv); p.a = turn(p.a, want, dt * 7); const L = mikoL(), q = other(p), nu = p.u + du / d * 0.45, nv = p.v + dv / d * 0.45;
    const byMiko = Math.hypot(L.u - nu, L.v - nv) < 0.42 && L.y < 0.4, block = byMiko || (!q.seat && Math.hypot(q.u - nu, q.v - nv) < 0.42 && (q.co && q.moving ? p.who === 'Emily' || stuck > 0.4 : true));
    if (block && stuck < 8) { stuck += dt; p.moving = false; p.clip = idleClip(p); p.rate = 1;
      /* round whoever is in the way: a point beside them (the side that's free), then on; Miko in a doorway: a word, then a gentle nudge */
      if (stuck > 0.35 && !p.detour) { const ou = byMiko ? L.u : q.u, ov = byMiko ? L.v : q.v, n = [dv / d, -du / d];
        for (const sd of [1, -1]) { const su = ou + n[0] * 0.62 * sd, sv = ov + n[1] * 0.62 * sd; if (freeAt(su, sv) && lineFree(p.u, p.v, su, sv)) { path.unshift([su, sv]); p.detour = true; stuck = 0; break; } } }
      if (byMiko && stuck > 2.2 && !p.scoot) { p.scoot = true; say(p, pick(SCOOT[p.who])); }
      if (byMiko && stuck > 4.5) { for (const sd of [1, -1]) { const su = L.u + dv / d * 0.45 * sd, sv = L.v - du / d * 0.45 * sd; if (freeAt(su, sv)) { W(su, L.y, sv, _w); dog.pos.x = _w.x; dog.pos.z = _w.z; stuck = 0; p.detour = false; break; } } }
      continue; }
    if (!block) p.scoot = false; stuck = Math.max(0, stuck - dt); const k = Math.abs(angD(p.a, want)) > 1.2 ? 0.25 : 1, step = Math.min(d, sp * k * dt); p.u += du / d * step; p.v += dv / d * step; p.y += (floorAt(p.u, p.v) - p.y) * Math.min(1, dt * 8);
    p.moving = true; p.clip = walkClip(p); p.rate = p.carry === 'gtr' ? 1 : sp * k / 1.15; p.stepT -= dt; if (p.stepT <= 0) { p.stepT = 0.52 / Math.max(0.3, sp * k); SND.step(p.u, p.v); } }
  p.moving = false; p.clip = idleClip(p); if (o.a !== undefined) yield* face(p, o.a); }
/* into a seat and out of it: stand at its front, turn, sit (the rise played backwards), or for the bed climb up onto it */
function* sitDown(p, S, clip = 'sit') { if (p.seat === S) { p.clip = clip; p.rate = 1; return; } const f = front(S); yield* go(p, f[0], f[1], { a: S.bed ? Math.atan2(S.u - f[0], S.v - f[1]) : S.a }); if (S.alt && Math.hypot(mikoL().u - S.u, mikoL().v - S.v) < 0.35) S = S.alt;
  if (S.bed) { const u0 = p.u, v0 = p.v, a0 = p.a; p.reset = true; let t = 0; const T = 1.4; while (t < T) { t += yield; const k = Math.min(1, t / T), e = k * k * (3 - 2 * k); p.u = u0 + (S.u - u0) * e; p.v = v0 + (S.v - v0) * e; p.y = S.y * Math.min(1, k * 1.6); p.a = a0 + angD(a0, S.a) * e; p.clip = 'riseG'; p.rate = -1; } }
  else { p.u = S.u; p.v = S.v; p.y = S.y || 0; p.a = S.a; p.reset = true; yield* hold(p, 'rise', 1.05, -1); }
  p.seat = S; p.clip = clip; p.rate = 1; SND.sit(p.u, p.v); }
function* standUp(p) { const S = p.seat; if (!S) return; p.brk = false;
  if (S.bed) { const f = S.side, u0 = p.u, v0 = p.v; p.reset = true; let t = 0; const T = 1.3; while (t < T) { t += yield; const k = Math.min(1, t / T), e = k * k * (3 - 2 * k); p.u = u0 + (f[0] - u0) * e; p.v = v0 + (f[1] - v0) * e; p.y = S.y * Math.max(0, 1 - k * 1.5); p.clip = 'riseG'; p.rate = 1; } p.y = 0; }
  else { p.reset = true; yield* hold(p, 'rise', 1.05, 1); const f = front(S); p.u = f[0]; p.v = f[1]; p.y = 0; }
  p.seat = null; p.clip = idleClip(p); }
const getUp = function* (p) { if (p.seat) yield* standUp(p); };

// ---------------------------------------------------------------- talk: lines in a bubble over the speaker (the town's .talk look), and the two of them talking
const BUB = { els: { Mark: null, Emily: null }, q: [] };
function bubbleEl(who) { let d = BUB.els[who]; if (!d) { d = BUB.els[who] = document.createElement('div'); d.className = 'talk homesay'; d.innerHTML = '<b class="who"></b><span class="say"></span>'; d.firstChild.textContent = who; document.body.appendChild(d); d._t = 0; d._life = 0; } return d; }
function say(p, txt, life) { const d = bubbleEl(p.who); d.lastChild.textContent = txt; d._t = 0; d._life = life || clamp(2.4 + txt.length * 0.055, 2.6, 6.5); p.talkT = Math.min(d._life, 2.2); log(p.who, 'says: ' + txt); }
function bubbles(dt) { const hide = !LIVE.shown || S.tvFocus || document.body.classList.contains('tvfocus') || document.body.classList.contains('storyend') || document.body.classList.contains('pausemenu') || S.menuOpen;
  for (const who in BUB.els) { const d = BUB.els[who]; if (!d) continue; d._t += dt; const p = PPL[who]; if (hide || d._t > d._life || !p.vis) { d.style.opacity = 0; continue; }
    if (p.b && p.b.slot >= 0 && p.b.hand) { p.b.hand(2, _h); _h.y += 0.32; } else W(p.u, p.y + 1.9, p.v, _h); const far = _h.distanceTo(camera.position); _h.project(camera);
    if (_h.z > 1 || far > (WALKF && WALKF.on() ? 45 : 14)) { d.style.opacity = 0; continue; } const x = (_h.x * 0.5 + 0.5) * innerWidth, y = (-_h.y * 0.5 + 0.5) * innerHeight, hw = boxOf(d, 240, 50).w / 2 + 12;
    const a = Math.min(1, d._t / 0.3, (d._life - d._t) / 0.5); d.style.opacity = a; floatAt(d, clamp(x, hw, innerWidth - hw), Math.max(80, y), ` scale(${(0.92 + 0.08 * Math.min(1, d._t / 0.3)).toFixed(3)})`); } }
/* a thread of small talk while they sit together: every 5-9 s the next line, the speaker talking, the other nodding or laughing */
/* (2026-12-13, the owner: more to talk about) the next conversation: the moment's own (tea, TV...) or, as often, a topic one of them brings up.
   Each pool is a shuffled bag: nothing comes round again till the rest of its pool has been said; a topic that comes back takes its next wording */
const BAGS = {}, TOPN = {};
function fromBag(k, list) { let b = BAGS[k]; if (!b || !b.length) { b = BAGS[k] = list.map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } } return b.pop(); }
export const mikoName = () => pick(MIKO_NAMES);
export const fillM = th => th.map(([w, t]) => [w, t.replace(/\{m\}/g, () => mikoName())]);/* ({m}: a pet name for her, a fresh one each line) */
function nextThread(kind) { if (Math.random() < 0.5) { const tp = TOPICS[fromBag('topics', TOPICS)], n = TOPN[tp.k] = (TOPN[tp.k] || 0) + 1, th = fillM(tp.v[(n - 1) % tp.v.length]); if (tp.walk) th.walk = true; return th; }
  const T = CHAT[kind] || CHAT.tv; return fillM(T[fromBag('c_' + kind, T)]); }
function chatStart(kind) { LIVE.chat = { th: nextThread(kind), i: 0, t: rnd(1.5, 3), kind, n: 0 }; }
function chatStep(dt) { const C = LIVE.chat; if (!C) return; C.t -= dt; if (C.t > 0) return;
  if (C.i >= C.th.length) {
    /* "should we walk her together?" ... "maybe later": half the time Emily wins, and they go (homewalk.js) */
    const roll = C.th.walk && !C.th.yes ? Math.random() : 1; if (C.th.walk && !C.th.yes) log('both', 'walk asked: ' + (roll < 0.5 ? 'they go' : 'later'));
    if (roll < 0.5 && WALKF && WALKF.can()) { const y = fillM(pick(WALK_YES)); y.yes = true; y.go = true; C.th = y; C.i = 0; C.t = 1.6; return; }
    if (C.th.go) { LIVE.chat = null; WALKF.start(); return; }
    C.n++; if (C.n > 3) { LIVE.chat = null; return; } C.th = nextThread(C.kind); C.i = 0; C.t = rnd(9, 16); return; }
  const [who, txt] = C.th[C.i++]; say(PPL[who], txt); C.t = clamp(2.2 + txt.length * 0.06, 2.6, 5) + rnd(0.6, 1.6); }
const chatStop = () => { LIVE.chat = null; };
/* the seated clip while talking: talking when it's their line, else what they're doing */
const talking = p => p.talkT > 0;
function* sitWith(p, base, s, alt) { let t = 0; while (t < s) { const dt = yield; t += dt; p.clip = talking(p) ? (base === 'sitSip' || base === 'sitEat' ? 'sitTalk' : base.startsWith('grass') ? 'grassTalk' : 'sitTalk') : alt && (t % 9) > 6.5 ? alt : base; p.rate = 1; } }

/* Miko comes to one of them (X): they turn to her, pet her when she's close (standing) or reach to her (sitting), smile, and say something sweet */
function talkTo(who) { const p = PPL[who]; if (!p.vis) return; const L = mikoL(), d = Math.hypot(L.u - p.u, L.v - p.v); let line;
  if (!p.bag.length) { p.bag = TO_MIKO[who].slice(); for (let i = p.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p.bag[i], p.bag[j]] = [p.bag[j], p.bag[i]]; } if (p.bag[p.bag.length - 1] === p.lastLine) p.bag.unshift(p.bag.pop()); }
  line = p.bag.pop(); p.lastLine = line; say(p, line);
  const inBed = p.seat && p.seat.bed, sat = !!p.seat; p.react = 3.2; p.reactClip = inBed ? 'grassWave' : sat ? (d < 0.95 ? 'sitFeed' : pick(['sitWave', 'sitLaugh'])) : p.carry ? idleClip(p) : (d < 1.0 ? 'pat' : pick(['wave', 'laugh']));
  p.lookA = Math.atan2(L.u - p.u, L.v - p.v); dog.happyT = Math.max(dog.happyT || 0, 2.5); log(who, 'talked to by Miko'); }
function regTalk() { if (!FA) return; for (const who of ['Mark', 'Emily']) FA.addInteraction({ k: 'talk_' + who, label: 'X talk to ' + who, r: 1.35, size: 0.55, hi: false,
  ok: () => LIVE.on && LIVE.shown && PPL[who].vis && !(PPL[who].bath),
  near: L => { const p = PPL[who]; return Math.hypot(L.u - p.u, L.v - p.v) + (L.y > p.y + 0.9 ? 0.6 : 0); },
  p: () => { const p = PPL[who]; return [p.u, p.y + (p.seat ? (p.seat.bed ? 0.75 : 1.05) : 1.45), p.v]; }, use: () => talkTo(who) }); }

// ---------------------------------------------------------------- the TVs: theirs is never the one Miko is watching
function tvPick() { if (free('tv')) return 'tv'; if (free('tv2')) return 'tv2'; return null; }
function tvOnFor(p, k, ch) { const H = tvH(); if (!HM || !H) return; const n = k === 'tv2' ? 2 : 1, T = window.__mikoTV.TVS[n - 1]; p.tvWas = p.tvWas || {}; p.tvWas[k] = T.on;
  const m = document.getElementById('mode'), op = m && m.style.opacity; HM.tvSet(n, true, ch); if (m) { clearTimeout(HM.__t); m.style.opacity = op || 0; } }
function tvOffFor(p, k) { if (!HM || !p.tvWas || p.tvWas[k] === undefined) return; const n = k === 'tv2' ? 2 : 1, was = p.tvWas[k]; delete p.tvWas[k]; if (was || S.tvFocus) return; HM.tvSet(n, false); }
const consoleCh = () => { const C = window.__mikoTV && window.__mikoTV.CH; return C ? C.findIndex(c => c.con) : -1; };

// ---------------------------------------------------------------- activities: solo
const A = {};
/* the bathroom: the free one (Miko not in it, the other not in it), in, the door shut, ~23 s, the flush, 2 s, out */
A.bathroom = function* (p) { const L = mikoL(); const opts = BATH.filter(B => !inRoom(B.room, L) && !LOCKS.has('bath_' + B.k)); if (!opts.length) return;
  opts.sort((a, b) => Math.hypot(a.inside[0] - p.u, a.inside[1] - p.v) - Math.hypot(b.inside[0] - p.u, b.inside[1] - p.v)); const B = opts[0], D = PR.doors[BATH.indexOf(B)]; lock(p, 'bath_' + B.k);
  try { yield* go(p, B.inside[0], B.inside[1]); p.bath = B.k; D.want = 1; SND.door(B.inside[0], B.inside[1]); log(p.who, 'bathroom door closing (' + B.k + ')'); yield* hold(p, 'idle', 0.6); SND.latch(B.inside[0], B.inside[1]); const t0 = LIVE.t;
    const S = SEAT[B.wc]; yield* sitDown(p, S); yield* hold(p, 'sit', Math.max(4, 23 - (LIVE.t - t0) - 1.05 - 0.5)); yield* standUp(p); yield* hold(p, 'idle', Math.max(0.1, 23 - (LIVE.t - t0)));
    const fu = B.k === 'b1' ? 0.52 : 9.4, fv = B.k === 'b1' ? 3.0 : 2.95; SND.flush(fu, fv); const tf = LIVE.t; log(p.who, 'flush (' + B.k + ', ' + (tf - t0).toFixed(1) + ' s after the door shut)');
    yield* go(p, B.inside[0], B.inside[1]); yield* hold(p, 'idle', Math.max(0.1, 2 - (LIVE.t - tf))); D.want = 0; SND.door(B.inside[0], B.inside[1]); log(p.who, 'door opens (' + (LIVE.t - tf).toFixed(1) + ' s after the flush)');
    p.bath = null; yield* go(p, B.hall[0], B.hall[1]); }
  finally { D.want = 0; p.bath = null; unlock(p, 'bath_' + B.k); } };
/* a drink from the fridge: up, to the kitchen, the door open, take it, the door shut, back to where they were, sit, drink, the empty to the sink */
A.fridge = function* (p) { const back = p.seat || pick([SEAT[p.who === 'Mark' ? 'couchM' : 'couchE']]), F = SPOT.fridge;
  try { yield* go(p, F.u, F.v, { a: F.a }); log(p.who, 'fridge: opening'); PR.fridge.want = 1; SND.fridgeOpen(4.67, 2.4); yield* hold(p, 'idle', 0.9); yield* hold(p, 'lift', 1.0); p.carry = 'bottle'; SND.clink(4.67, 2.5);
    yield* hold(p, 'idleCup', 0.6); PR.fridge.want = 0; yield* hold(p, 'idleCup', 0.5); SND.fridgeShut(4.67, 2.4); log(p.who, 'fridge: shut, carrying it back');
    yield* sitDown(p, back, 'sitSip'); p.carry = null; yield* sitWith(p, 'sitSip', rnd(20, 40), 'sit'); p.carry = 'bottle'; yield* go(p, SPOT.sink.u, SPOT.sink.v, { a: 0 }); yield* hold(p, 'idleCup', 0.8); p.carry = null; SND.clink(6.5, 3.5); }
  finally { PR.fridge.want = 0; p.carry = null; } };
/* a glass of wine from the bar cart */
A.wine = function* (p) { const S = SEAT[p.who === 'Mark' ? 'couchM' : 'couchE'], B = SPOT.bar;
  yield* go(p, B.u, B.v, { a: B.a }); yield* hold(p, 'lift', 0.8); SND.clink(3.9, 5.85); yield* hold(p, 'idleCup', 0.6); SND.pour(3.9, 5.85, 1.8, 1); yield* hold(p, 'sip', 1.8); p.carry = 'cup';
  try { yield* sitDown(p, S, 'sitSip'); p.carry = null; yield* sitWith(p, 'sitSip', rnd(30, 50), 'sit'); p.carry = 'cup'; yield* go(p, SPOT.sink.u, SPOT.sink.v, { a: 0 }); yield* hold(p, 'idleCup', 0.8); SND.clink(6.5, 3.5); } finally { p.carry = null; } };
/* tea for one: the kettle (~30 s), a mug, the couch */
function* brew(p, n) { const K = SPOT.kettle; yield* go(p, K.u, K.v, { a: K.a }); yield* hold(p, 'lift', 0.7); SND.click(6.34, 1.98); LIVE.kettle = true; log(p.who, 'kettle on');
  const ls = loopSnd(6.34, 1.98, 180, 900, 26, 0.05, 'bandpass', 'kettle'); let t = 0; const T = 30; try { while (t < T) { const s = rnd(3, 6); yield* hold(p, t > 12 && t < 18 ? 'idlePhone' : pick(['idle', 'idle', 'look', 'hips']), Math.min(s, T - t)); t += s; } }
  finally { if (ls) ls.stop(); LIVE.kettle = false; } SND.click(6.34, 1.98); log(p.who, 'kettle clicked off, pouring');
  for (let i = 0; i < n; i++) putAt(PR.mug[i], 6.0 - i * 0.12, 0.92, 1.98); SND.clink(6.0, 1.98); yield* hold(p, 'lift', 0.8); SND.pour(6.0, 1.98, 2.2); yield* hold(p, 'idleCup', 2.2); yield* hold(p, 'wipe', 1.2);
  for (const m of PR.mug) m.visible = false; p.carry = n > 1 ? 'two' : 'cup'; }
A.tea = function* (p) { try { yield* brew(p, 1); const S = SEAT[p.who === 'Mark' ? 'couchM' : 'couchE']; yield* sitDown(p, S, 'sitSip'); p.carry = null; yield* sitWith(p, 'sitSip', rnd(30, 50), 'sit');
  p.carry = 'cup'; yield* go(p, SPOT.sink.u, SPOT.sink.v, { a: 0 }); yield* hold(p, 'idleCup', 0.8); SND.clink(6.5, 3.5); } finally { p.carry = null; for (const m of PR.mug) m.visible = false; } };
/* a meal at the table: the plate from the counter, the table cleared where it goes, eaten, then the plate to the sink and washed */
function* meal(p, chair, i) { const C = SPOT.counter, S = SEAT[chair], [pu, pv] = S.plate, plate = PR.plate[i];
  yield* go(p, C.u + (i ? 0.45 : 0), C.v, { a: C.a }); yield* hold(p, 'wipe', 3); putAt(plate, C.u + (i ? 0.45 : 0), 0.92, 1.95); SND.plate(C.u, 1.95); yield* hold(p, 'tray', 0.6);
  plate.visible = false; p.carry = 'plate'; yield* go(p, S.u - Math.sin(S.a) * 0.12, S.v + 0.5); yield* face(p, Math.atan2(pu - p.u, pv - p.v));
  tableClear(pu, pv, true); putAt(plate, pu, 0.765, pv); for (const q of plate.userData.food) q.scale.set(1, 0.45, 0.8); SND.plate(pu, pv); p.carry = null; log(p.who, 'plate on the table');
  yield* sitDown(p, S, 'sitEat'); let t = 0; const T = rnd(35, 55); while (t < T) { const dt = yield; t += dt; p.clip = talking(p) ? 'sitTalk' : 'sitEat'; const k = 1 - 0.85 * t / T; for (const q of plate.userData.food) q.scale.setScalar(Math.max(0.05, k) * 0.7); if (Math.random() < dt * 0.25) SND.fork(pu, pv); }
  for (const q of plate.userData.food) q.visible = false; yield* standUp(p); yield* hold(p, 'lift', 0.6); plate.visible = false; p.carry = 'plate'; tableClear(pu, pv, false);
  yield* go(p, SPOT.sink.u + (i ? 0.3 : 0), SPOT.sink.v, { a: 0 }); putAt(plate, 6.5, 0.86, 3.68); p.carry = null; SND.plate(6.5, 3.68);
  const FL = window.__mikoFlat, on = FL && FL.RUN && FL.RUN.taps.tapK; if (FL && !on) FL.tap(0); yield* hold(p, 'wipe', 4); if (FL && !on && FL.RUN.taps.tapK) FL.tap(0); plate.visible = false; for (const q of plate.userData.food) q.visible = true; log(p.who, 'plate washed'); }
A.meal = function* (p) { const i = p.who === 'Mark' ? 1 : 0; try { yield* meal(p, p.who === 'Mark' ? 'dineM' : 'dineE', i); } finally { const S = SEAT[p.who === 'Mark' ? 'dineM' : 'dineE']; tableClear(S.plate[0], S.plate[1], false); PR.plate[i].visible = false; p.carry = null; } };
/* the computer, the phone, the TV alone, the fish, the piano, the drums */
A.pc = function* (p) { const k = p.who === 'Mark' ? 'pc_mark' : 'pc_emily'; if (!free(k)) return; lock(p, k); try { yield* sitDown(p, SEAT[p.who === 'Mark' ? 'pcM' : 'pcE']); p.brk = true; yield* sitWith(p, 'sitLean', rnd(50, 110), 'sitNod'); } finally { unlock(p, k); p.brk = false; } };
A.phone = function* (p) { yield* sitDown(p, SEAT[p.who === 'Mark' ? 'couchM' : 'couchE'], 'sitPhone'); p.brk = true; try { yield* sitWith(p, 'sitPhone', rnd(30, 60), 'sitLaugh'); } finally { p.brk = false; } };
A.tvSolo = function* (p) { const k = tvPick(); if (!k) return; lock(p, k); try { if (k === 'tv') yield* sitDown(p, SEAT[p.who === 'Mark' ? 'couchM' : 'couchE']); else yield* sitDown(p, SEAT[p.who === 'Mark' ? 'bedM' : 'bedE'], 'sitG');
  tvOnFor(p, k); p.brk = true; yield* sitWith(p, k === 'tv' ? 'sit' : 'sitG', rnd(50, 100), k === 'tv' ? 'sitLaugh' : 'grassLaugh'); } finally { tvOffFor(p, k); unlock(p, k); p.brk = false; } };
A.games = function* (p) { if (!free('tv')) return; lock(p, 'tv'); try { yield* sitDown(p, SEAT[p.who === 'Mark' ? 'couchM' : 'couchE'], 'sitPhone'); tvOnFor(p, 'tv', Math.max(0, consoleCh())); p.brk = true; yield* sitWith(p, 'sitPhone', rnd(50, 90), 'sitLaugh'); } finally { tvOffFor(p, 'tv'); unlock(p, 'tv'); p.brk = false; } };
A.fish = function* (p) { const T = tankSpot(); if (!T) return; yield* go(p, T.u, T.v, { a: T.a }); yield* hold(p, 'lift', 1.2); SND.sprinkle(T.u, T.v - 0.5); yield* hold(p, 'idle', 6); yield* hold(p, 'look', 5); };
A.piano = function* (p) { const S = pianoSeat(); if (!S || !free('piano')) return; lock(p, 'piano'); try { yield* sitDown(p, S, 'piano'); p.brk = true; yield* playPiano(p, rnd(40, 80)); } finally { unlock(p, 'piano'); p.brk = false; } };
A.drums = function* (p) { const S = drumSeat(); if (!S || !free('drums')) return; lock(p, 'drums'); try { yield* sitDown(p, S, 'djembe'); p.brk = true; yield* playDrums(p, rnd(30, 60)); } finally { unlock(p, 'drums'); p.brk = false; } };
const PNOTE = [[48, 'piano_c3'], [55, 'piano_g3'], [60, 'piano_c4'], [67, 'piano_g4'], [72, 'piano_c5'], [79, 'piano_g5'], [84, 'piano_c6']];
function pnote(m, vol, u, v) { let b = PNOTE[0]; for (const q of PNOTE) if (Math.abs(q[0] - m) < Math.abs(b[0] - m)) b = q; rp(b[1], u, v, vol, { rate: Math.pow(2, (m - b[0]) / 12), vary: 0 }); }
function* playPiano(p, s) { const P = FURN.piano, prog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], mel = [72, 74, 76, 79, 81, 79, 76, 74]; let t = 0, beat = 0, nb = 0;
  while (t < s) { const dt = yield; t += dt; nb -= dt; p.clip = 'piano'; p.rate = 1; if (nb > 0) continue; nb = 0.48; const ch = prog[Math.floor(beat / 8) % 4];
    if (beat % 8 === 0) for (const m of ch) pnote(m - 12, 0.11, p.u, p.v); if (beat % 2 === 0 || Math.random() < 0.3) pnote(pick(mel) - (Math.random() < 0.3 ? 12 : 0), 0.13, p.u, p.v);
    if (P && P.press) { const i = Math.floor(Math.random() * 20); P.press(false, i, true); setTimeout(() => P.press(false, i, false), 300); } beat++; } }
function* playDrums(p, s) { const D = FURN.drums, pat = ['kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'snare', 'hat'], rate = 0.2; let t = 0, i = 0, nb = 0;
  while (t < s) { const dt = yield; t += dt; nb -= dt; p.clip = 'djembe'; p.rate = 1.6; if (nb > 0) continue; nb = rate; let n = pat[i % 8]; if (i % 32 === 31) n = 'crash'; else if (i % 16 === 15) n = pick(['htom', 'ltom']);
    const KK = { kick: ['kick', 0.5], snare: ['snare', 0.4], hat: ['hat', 0.18], crash: ['crash', 0.3], htom: ['htom', 0.35], ltom: ['ltom', 0.35] }[n]; rp('kit_' + KK[0], p.u, p.v, KK[1]);
    if (D && D.hit) D.hit(n === 'htom' ? 'tom1' : n === 'ltom' ? 'tom2' : n, n === 'hat' ? 0.45 : 1); i++; } }
/* Mark: a joint on the balcony chair (the smoke the balcony's own soft puffs) */
function* smokeAt(p, S, s, standing) { SND.lighter(S.u, S.v); let t = 0, nxt = 1.5, out = -1; LIVE.smoke = LIVE.smoke || [];
  while (t < s) { const dt = yield; t += dt; nxt -= dt; const inhale = nxt < 1.4 && nxt > 0; p.clip = talking(p) ? (standing ? 'talk' : 'sitTalk') : standing ? 'smoke' : inhale ? 'sitHair' : 'sit'; p.rate = 1;
    if (nxt <= 0) { nxt = rnd(6, 10); out = 0; SND.puff(S.u, S.v); } if (out >= 0 && out < 1.6) { out += dt; if (Math.random() < 0.7) puffAt(p, 1 - out / 1.6); } else if (Math.random() < dt * 6) puffAt(p, 0.15); } }
A.smoke = function* (p) { if (!free('vibe')) { yield* go(p, SPOT.rail.u, SPOT.rail.v, { a: SPOT.rail.a }); yield* smokeAt(p, SPOT.rail, rnd(30, 50), true); return; }
  lock(p, 'vibe'); try { yield* sitDown(p, SEAT.balc); yield* smokeAt(p, SEAT.balc, rnd(35, 60), false); } finally { unlock(p, 'vibe'); } };
/* Mark: the Martin off the wall, on the edge of the bed, Luiz Bonfá; then back on its hanger */
A.guitar = function* (p) { const M = SPOT.martin; if (LOCKS.has('gmartin')) return; lock(p, 'gmartin');
  try { yield* go(p, M.u, M.v, { a: M.a }); yield* hold(p, 'lift', 0.9); hideBox('martin', MARTIN_BOX, true); p.carry = 'gtr'; log(p.who, 'took the Martin'); yield* hold(p, 'gtr', 0.6, 0.3);
    yield* go(p, front(SEAT.bedEdge)[0], front(SEAT.bedEdge)[1], { a: SEAT.bedEdge.a, speed: 0.6 }); p.carry = null; yield* sitDown(p, SEAT.bedEdge, 'gtrS'); gtrMusic(true, SEAT.bedEdge.u, SEAT.bedEdge.v); log(p.who, 'playing guitar on the bed');
    let t = 0; const T = rnd(60, 110); while (t < T) { t += yield; p.clip = 'gtrS'; p.rate = 0.8; } gtrMusic(false); yield* standUp(p); p.carry = 'gtr'; yield* go(p, M.u, M.v, { a: M.a, speed: 0.6 }); yield* hold(p, 'lift', 0.8); }
  finally { gtrMusic(false); hideBox('martin', MARTIN_BOX, false); p.carry = null; unlock(p, 'gmartin'); } };
/* Mark: his book from his bedside table, read in bed (his side, by the window); only he reads that one, and it goes back after */
A.bookBed = function* (p) { if (!free('book')) return; lock(p, 'book'); const St = SPOT.standM;
  try { yield* go(p, St.u, St.v, { a: St.a }); yield* hold(p, 'lift', 0.8); hideBox('book', BOOK_BOX, true); const bm = bookMesh(); if (bm) bm.visible = false; p.carry = 'book'; SND.page(0.6, 8.0); log(p.who, 'took his book');
    p.carry = null; yield* sitDown(p, SEAT.bedM, 'grassRead'); let t = 0; const T = rnd(60, 120); while (t < T) { const dt = yield; t += dt; p.clip = talking(p) ? 'grassTalk' : 'grassRead'; if (Math.random() < dt / 9) SND.page(p.u, p.v); }
    yield* standUp(p); yield* go(p, St.u, St.v, { a: St.a }); yield* hold(p, 'lift', 0.8); }
  finally { hideBox('book', BOOK_BOX, false); const bm = bookMesh(); if (bm) bm.visible = true; p.carry = null; unlock(p, 'book'); } };
function bookMesh() { let m = null; APT.group.traverse(o => { if (!m && o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters && Math.abs(o.geometry.parameters.width - 0.128) < 1e-3) m = o; }); return m; }
/* Emily: her own book (on her bedside table), on the couch or in bed; a nap in bed */
A.readCouch = function* (p) { const St = SPOT.standE; yield* go(p, St.u, St.v, { a: St.a }); yield* hold(p, 'lift', 0.8); p.carry = 'book'; if (PR.ebook) PR.ebook.visible = false; SND.page(0.6, 5.99);
  try { yield* sitDown(p, SEAT.couchE, 'book'); p.carry = null; let t = 0; const T = rnd(60, 110); while (t < T) { const dt = yield; t += dt; p.clip = talking(p) ? 'sitTalk' : 'book'; if (Math.random() < dt / 10) SND.page(p.u, p.v); }
    yield* standUp(p); p.carry = 'book'; yield* go(p, St.u, St.v, { a: St.a }); yield* hold(p, 'lift', 0.8); } finally { p.carry = null; if (PR.ebook) PR.ebook.visible = true; } };
A.readBed = function* (p) { const St = SPOT.standE; yield* go(p, St.u, St.v, { a: St.a }); yield* hold(p, 'lift', 0.8); if (PR.ebook) PR.ebook.visible = false; SND.page(0.6, 5.99);
  try { yield* sitDown(p, SEAT.bedE, 'grassRead'); let t = 0; const T = rnd(60, 110); while (t < T) { const dt = yield; t += dt; p.clip = talking(p) ? 'grassTalk' : 'grassRead'; if (Math.random() < dt / 10) SND.page(p.u, p.v); }
  yield* standUp(p); yield* go(p, St.u, St.v, { a: St.a }); yield* hold(p, 'lift', 0.8); } finally { if (PR.ebook) PR.ebook.visible = true; } };
/* night: to bed, each on their own side (Mark by the window, Emily the far side), asleep till morning */
const night = () => { const h = CLK.h; return h >= 23.2 || h < 7; };
A.sleep = function* (p) { const S = SEAT[p.who === 'Mark' ? 'bedM' : 'bedE'], wake = 7 + Math.random() * 0.6; yield* sitDown(p, S, 'grassLie'); p.brk = false;
  while (night() || CLK.h < wake) { yield; p.clip = 'grassLie'; } yield* hold(p, 'grassRead', 2); yield* standUp(p); yield* hold(p, 'stretch', 2.5); };
A.nap = function* (p) { yield* sitDown(p, SEAT[p.who === 'Mark' ? 'bedM' : 'bedE'], 'grassLie'); yield* hold(p, 'grassLie', rnd(60, 140)); };
A.cookiesSolo = function* (p) { yield* bake(p, null); };
A.dozeCouch = function* (p) { /* (right after the ending they doze on as story.js left them, a while; then they wake, sit up a moment, and get on with it) */ p.seat = SEAT[p.who === 'Mark' ? 'couchM' : 'couchE']; yield* hold(p, 'doze', rnd(1.5, 4)); yield* hold(p, 'sitStretch', 3); };

// ---------------------------------------------------------------- the secret ask (2026-12-13, the owner): a bark at one of them, G held, a treat or a walk
const fill1 = t => t.replace(/\{m\}/g, () => mikoName());
/* the crunch: the kibble recording a few times over (the flat's bowl, home.js), else small bright noise bursts */
function crunch(u, v) { if (rp('kibble', u, v, 0.2)) { rp('kibble', u, v, 0.16, { at: 0.5 }); rp('kibble', u, v, 0.13, { at: 1.0 }); return; }
  for (let i = 0; i < 9; i++) hush(u, v, i * 0.14 + Math.random() * 0.05, 0.05, 'bandpass', 1900 + Math.random() * 1500, 2600, 1.2, 0.06, 0.004); }
/* Miko eats it from the hand: her own eating pose (miko.js dog.eatT, 'food'), turned to them */
function mikoEats(p) { W(p.u, 0, p.v, _w); dog.mv = null; dog.yaw = Math.atan2(_w.x - dog.pos.x, _w.z - dog.pos.z); dog.eatT = 1.9; dog.eatKind = 'food'; dog.happyT = Math.max(dog.happyT || 0, 4); const L = mikoL(); crunch(L.u, L.v); }
/* the treat: to the kitchen, the cupboard, one biscuit; "Miko come get a treat", toward her; held out low: by them, she eats it; else a nudge now and
   then, and after 25 s it goes back in the pocket and they carry on with what they were doing */
A.treat = function* (p) { const C = SPOT.counter, cu0 = C.u - 0.4; LIVE.treat = { p, ate: false, out: 0 }; log(p.who, 'treat: asked');
  try { say(p, pick(TREAT.yes[p.who])); yield* hold(p, p.seat ? (p.seat.bed ? p.clip : 'sitTalk') : 'talk', 1.3);
    yield* go(p, cu0, C.v, { a: C.a }); yield* hold(p, 'lift', 0.6); SND.latch(cu0, 1.95); yield* hold(p, 'lift', 0.6); p.carry = 'treat'; SND.click(cu0, 1.95); log(p.who, 'treat: in hand');
    let L = mikoL(); yield* face(p, Math.atan2(L.u - p.u, L.v - p.v)); say(p, fill1(pick(TREAT.call))); yield* hold(p, 'idle', 1.0);
    /* toward her, the goal moved along as she goes, 10 s at most */
    let t = 0; while (t < 10) { L = mikoL(); const d = Math.hypot(L.u - p.u, L.v - p.v); if (d < 1.0) break; const k = (d - 0.72) / d, tu = p.u + (L.u - p.u) * k, tv = p.v + (L.v - p.v) * k, t0 = LIVE.t;
      yield* go(p, tu, tv, { stop: () => { const M = mikoL(); return Math.hypot(M.u - tu, M.v - tv) > 1.0 || Math.hypot(M.u - p.u, M.v - p.v) < 0.95 || LIVE.t - t0 > 2.5; } }); t += LIVE.t - t0 + 0.02; }
    /* held out */
    log(p.who, 'treat: held out'); let nud = rnd(5, 7), w = 0;
    while (w < 25) { const dt = yield; w += dt; LIVE.treat.out = w; L = mikoL(); const d = Math.hypot(L.u - p.u, L.v - p.v); p.a = turn(p.a, Math.atan2(L.u - p.u, L.v - p.v), dt * 4);
      p.clip = talking(p) ? 'talk' : d < 2.2 ? 'pat' : 'idle'; p.rate = 1;
      if (d < 1.15 && L.y < 0.45) { LIVE.treat.ate = true; p.clip = 'pat'; mikoEats(p); p.carry = null; log(p.who, 'treat: eaten'); yield* hold(p, 'pat', 1.4); say(p, fill1(pick(TREAT.good))); yield* hold(p, 'idle', 1.6); return; }
      nud -= dt; if (nud <= 0) { nud = rnd(5, 7.5); say(p, fill1(pick(TREAT.nudge))); } }
    say(p, pick(TREAT.none)); log(p.who, 'treat: none'); yield* hold(p, 'shrug', 1.6); p.carry = null; yield* hold(p, 'idle', 0.8); }
  finally { p.carry = null; if (PR.treat) PR.treat.visible = false; LIVE.lastTreat = LIVE.treat; LIVE.treat = null; } };
/* the walk asked for: both to the hall by the front door, Emily calls her over, crouches, the lead clicks on; then out (homewalk.js) */
const HALL = { em: [2.62, 1.12], mk: [3.3, 0.55], miko: [2.98, 1.52] };
function* toDoor(p, j) {
  try { const H = p === PPL.Emily ? HALL.em : HALL.mk; yield* go(p, H[0], H[1]); let L = mikoL(); yield* face(p, Math.atan2(L.u - p.u, L.v - p.v)); j.n++;
    if (p !== PPL.Emily) { yield* until(p, () => j.clipped || j.abort, 'idle', 1, 60); return; }
    yield* until(p, () => j.n >= 2, 'idle', 1, 15); say(p, fill1(pick(WALK_DOOR))); log(p.who, 'walk: at the door');
    let t = 0, nud = 6; while (t < 14) { const dt = yield; t += dt; L = mikoL(); p.a = turn(p.a, Math.atan2(L.u - p.u, L.v - p.v), dt * 4); p.clip = talking(p) ? 'talk' : 'idle';
      if (Math.hypot(L.u - HALL.miko[0], L.v - HALL.miko[1]) < 1.4 && L.y < 0.4) break; nud -= dt; if (nud <= 0) { nud = 6; say(p, fill1(pick(WALK_DOOR))); } }
    /* Miko to Emily's feet (a few steps, or there at once from far off) */
    const m = W(HALL.miko[0], 0, HALL.miko[1], new THREE.Vector3()), e = W(p.u, 0, p.v, new THREE.Vector3()), my = Math.atan2(e.x - m.x, e.z - m.z);
    if (Math.hypot(dog.pos.x - m.x, dog.pos.z - m.z) < 3) moveToPose(m.x, m.y, m.z, my, { d: 0.9, noArc: true }); else { dog.mv = null; dog.pos.set(m.x, m.y + 0.02, m.z); dog.yaw = my; }
    yield* hold(p, 'idle', 1.0); yield* face(p, Math.atan2(HALL.miko[0] - p.u, HALL.miko[1] - p.v)); yield* hold(p, 'pat', 1.1); LIVE.leash = true; SND.latch(HALL.miko[0], HALL.miko[1]); log(p.who, 'walk: lead on');
    say(p, fill1(pick(WALK_CLIP))); dog.happyT = Math.max(dog.happyT || 0, 4); yield* hold(p, 'idle', 1.8); j.clipped = true; LIVE.walkGo = true; }
  finally { if (p === PPL.Emily) { if (!j.clipped) LIVE.leash = false; LIVE.prep = null; } } }
function askWalk(who) { if (!WALKF || !WALKF.can()) { const p = PPL[who]; say(p, pick(WALK_LATE[who])); p.react = 2.2; p.reactClip = p.seat ? 'sitTalk' : 'talk'; return; }
  const j = { n: 0, clipped: false }; LIVE.prep = j; LIVE.chat = null; LIVE.shared = null; const th = fillM(pick(WALK_ASKED)); const first = PPL[th[0][0]];
  for (const p of [PPL.Mark, PPL.Emily]) { p.react = 0; p.next.length = 0; p.last = 'walk'; start(p, 'walkPrep', (function* () { if (p === first) { say(p, th[0][1]); yield* hold(p, p.seat ? 'sitTalk' : 'talk', 1.6); } else { yield* hold(p, p.seat ? 'sit' : 'idle', 1.9); if (th[1]) say(p, th[1][1]); yield* hold(p, p.seat ? 'sitNod' : 'nod', 1.0); } yield* toDoor(p, j); })()); }
  log('both', 'walk: asked by a bark'); }
function askTreat(who) { const p = PPL[who]; const was = p.act; p.react = 0; p.next.length = 0; if (A[was] && was !== 'treat' && was !== 'bathroom' && was !== 'sleep') p.next.push(was);/* (then back to what they were doing) */
  if (LIVE.shared && (LIVE.shared.ask === p || LIVE.shared.ans === p)) chatStop(); p.last = 'treat'; start(p, 'treat', A.treat(p)); }
/* a bark: the nearest of them within 3 m, awake, not in the bathroom, nothing else asked */
let barkWas = 0;
function barkSeen() { const b = dog.barkT || 0, hit = b > barkWas + 0.1; barkWas = b; if (!hit) return; if (LIVE.treat || LIVE.prep || (WALKF && WALKF.on()) || S.cine || S.tvFocus) return;
  const L = mikoL(); let best = null, bd = 3.0; for (const p of [PPL.Mark, PPL.Emily]) { if (!p.vis || p.bath || p.act === 'sleep' || p.act === 'nap') continue; const d = Math.hypot(L.u - p.u, L.v - p.v); if (d < bd) { bd = d; best = p; } }
  if (!best) return; log(best.who, 'barked at'); best.lookA = Math.atan2(L.u - best.u, L.v - best.v); best.react = Math.max(best.react, 1.2); best.reactClip = best.seat ? (best.seat.bed ? 'grassWave' : 'sitWave') : 'wave';
  barkOffer(best.who, (k, w) => { log(w, 'asked: ' + k); if (k === 'treat') askTreat(w); else askWalk(w); }); }
FF.want = () => S.indoor && LIVE.shown && !!(LIVE.treat || LIVE.prep);

// ---------------------------------------------------------------- shared moments: one asks, the other answers, they do it together
const SH = {};
/* who sits where on the couch for a shared thing */
const both = (j, fM, fE) => [j.M, j.E].map(p => p === PPL.Mark ? fM(p) : fE(p));
/* tea: one brews (~30 s), brings two mugs, then both watch the TV that isn't Miko's, talking */
SH.tea = { run(j) { const k = tvPick() || 'tv'; j.tv = k; return [j.ask, j.ans].map(p => p === j.ask ? (function* () { try { yield* brew(p, 2);
    const S = k === 'tv' ? SEAT[p.who === 'Mark' ? 'cudM' : 'cudE'] : SEAT[p.who === 'Mark' ? 'bedM' : 'bedE']; const q = j.ans; yield* until(p, () => q.seat || q.done, idleClip(p), 1, 20);
    const f = handTo(q.seat || S); yield* go(p, f[0], f[1]); yield* face(p, Math.atan2(q.u - p.u, q.v - p.v)); yield* hold(p, 'tray', 0.8); SND.clink(q.u, q.v); j.given = true; p.carry = 'cup'; log(p.who, 'gave the tea');
    yield* sitDown(p, S, S.bed ? 'sitG' : 'sitSip'); p.carry = null; yield* watch(j, p, k, 'tea'); yield* standUp(p); p.carry = 'two'; yield* go(p, SPOT.sink.u, SPOT.sink.v, { a: 0 }); yield* hold(p, 'tray', 0.8); SND.clink(6.5, 3.5); } finally { p.carry = null; } })()
    : (function* () { const S = k === 'tv' ? SEAT[p.who === 'Mark' ? 'cudM' : 'cudE'] : SEAT[p.who === 'Mark' ? 'bedM' : 'bedE']; yield* sitDown(p, S, S.bed ? 'sitG' : 'sit'); if (k) { lock(p, k); tvOnFor(p, k); }
      try { yield* until(p, () => j.given, S.bed ? 'sitG' : 'sit', 1, 90); yield* watch(j, p, k, 'tea'); } finally { tvOffFor(p, k); unlock(p, k); } })()); } };
function* watch(j, p, k, kind) { const bed = p.seat && p.seat.bed, base = kind === 'games' ? 'sitPhone' : kind === 'wine' || kind === 'tea' ? (bed ? 'grassHug' : 'sitSip') : kind === 'cookies' ? (bed ? 'grassEat' : 'sitEat') : kind === 'cuddle' ? (bed ? 'grassHug' : 'sitLean') : kind === 'nap' ? 'grassLie' : bed ? 'sitG' : 'sit';
  j.ready = (j.ready || 0) + 1; yield* until(p, () => j.ready >= 2 || j.abort, base, 1, 40); if (p === j.ask && !j.chatOn) { j.chatOn = true; chatStart(CHAT[kind] ? kind : 'tv'); }
  const T = j.T || (j.T = rnd(70, 120)); let t = 0; while (t < T && !j.abort) { const dt = yield; t += dt; p.clip = talking(p) ? (bed ? 'grassTalk' : 'sitTalk') : (other(p).talkT > 0 && Math.random() < 0.02 ? (bed ? 'grassLaugh' : 'sitLaugh') : base); p.rate = 1; }
  if (p === j.ask) chatStop(); }
/* the simple ones: both to the couch (or the bed), the thing, the talk */
function duo(kind, prep, seats, tvk) { return { run(j) { const k = tvk ? (tvk === 'console' ? (free('tv') ? 'tv' : null) : tvPick()) : null; if (tvk && !k) return null; j.tv = k;
  return [j.ask, j.ans].map(p => (function* () { const S = seats(p, k); try { if (prep) yield* prep(j, p, S); else yield* sitDown(p, S, S.bed ? 'sitG' : 'sit');
    if (k && p === j.ask) { lock(p, k); tvOnFor(p, k, tvk === 'console' ? Math.max(0, consoleCh()) : undefined); } yield* watch(j, p, k, kind); } finally { if (k && p === j.ask) { tvOffFor(p, k); unlock(p, k); } p.carry = null; } })()); } }; }
const couchSeat = (p, k) => k === 'tv2' ? SEAT[p.who === 'Mark' ? 'bedM' : 'bedE'] : SEAT[p.who === 'Mark' ? 'cudM' : 'cudE'];
SH.cuddle = duo('cuddle', null, couchSeat, 'tv');
SH.games = duo('games', null, (p) => SEAT[p.who === 'Mark' ? 'couchM' : 'couchE'], 'console');
SH.nap = duo('nap', function* (j, p, S) { yield* sitDown(p, S, 'grassLie'); }, p => SEAT[p.who === 'Mark' ? 'bedM' : 'bedE'], null);
/* wine: the asker pours two glasses at the bar cart and brings them */
SH.wine = duo('wine', function* (j, p, S) { if (p === j.ask) { const B = SPOT.bar; yield* go(p, B.u, B.v, { a: B.a }); yield* hold(p, 'lift', 0.8); putAt(PR.glass[0], 3.9, 0.86, 5.7); putAt(PR.glass[1], 3.9, 0.86, 5.98); SND.clink(3.9, 5.85);
    SND.pour(3.9, 5.7, 1.6, 1); yield* hold(p, 'idleCup', 1.7); SND.pour(3.9, 5.98, 1.6, 1); yield* hold(p, 'idleCup', 1.7); for (const g of PR.glass) g.visible = false; p.carry = 'two'; const q = j.ans;
    yield* until(p, () => q.seat, 'tray', 1, 20); const f = handTo(q.seat || S); yield* go(p, f[0], f[1]); yield* face(p, Math.atan2(q.u - p.u, q.v - p.v)); yield* hold(p, 'tray', 0.7); SND.clink(q.u, q.v); j.given = true; p.carry = 'cup'; yield* sitDown(p, S, 'sitSip'); p.carry = null; }
  else { yield* sitDown(p, S, 'sit'); yield* until(p, () => j.given, 'sit', 1, 60); } }, couchSeat, 'tv');
/* cookies: both in the kitchen, the dough, the oven (its window glows), a wait together talking, the tray to the coffee table, eaten on the couch */
function* bake(p, j) { const C = SPOT.counter, K = SPOT.kettle, two = !!j, me = !j || p === j.ask;
  if (me) { yield* go(p, C.u, C.v, { a: C.a }); SND.bowl(C.u, 1.95); yield* hold(p, 'wipe', 8); SND.sprinkle(C.u, 1.95); yield* hold(p, 'wipe', 6); }
  else { yield* go(p, C.u - 0.5, C.v + 0.05, { a: C.a }); yield* hold(p, 'wipe', 14); }
  if (me) { yield* go(p, K.u, K.v, { a: K.a }); yield* hold(p, 'scoop', 1.4); SND.click(6.2, 2.25); LIVE.oven = true; PR.ovenGlow.visible = true; log(p.who, 'cookies in the oven'); }
  if (two) { if (me) j.inOven = true; yield* until(p, () => j.inOven, 'idle', 1, 30); }
  if (two && p === j.ask) chatStart('cookies'); let t = 0; const T = 26; while (t < T) { const dt = yield; t += dt; p.clip = talking(p) ? 'talk' : t % 12 > 9 ? 'laugh' : 'idle'; if (two && !me) p.a = turn(p.a, Math.atan2(j.ask.u - p.u, j.ask.v - p.v), dt * 3); }
  if (me) { SND.ding(6.2, 2.25); yield* hold(p, 'scoop', 1.4); PR.ovenGlow.visible = false; LIVE.oven = false; p.carry = 'tray'; log(p.who, 'cookies out'); if (two) j.out = true; }
  else yield* until(p, () => j.out, 'idle', 1, 20);
  const S = SEAT[p.who === 'Mark' ? 'cudM' : 'cudE']; if (me) { yield* go(p, 5.6, 7.0, { a: R_ }); yield* face(p, Math.atan2(5.35 - p.u, 7.7 - p.v)); yield* hold(p, 'tray', 0.7); putAt(PR.tray, 5.42, 0.47, 8.2);/* (the free corner of the coffee table, past the chess board) */ SND.plate(5.38, 7.62); p.carry = null; }
  yield* sitDown(p, S, 'sitEat'); if (two) yield* watch(j, p, null, 'cookies'); else yield* sitWith(p, 'sitEat', rnd(30, 45), 'sit');
  if (me) { yield* standUp(p); yield* go(p, 5.6, 7.0); yield* face(p, Math.atan2(5.35 - p.u, 7.7 - p.v)); yield* hold(p, 'lift', 0.7); PR.tray.visible = false; p.carry = 'tray'; yield* go(p, C.u, C.v, { a: C.a }); yield* hold(p, 'tray', 0.6); p.carry = null; SND.plate(C.u, 1.95); } }
SH.cookies = { run(j) { return [j.ask, j.ans].map(p => (function* () { try { yield* bake(p, j); } finally { if (p === j.ask) { PR.ovenGlow.visible = false; LIVE.oven = false; PR.tray.visible = false; } p.carry = null; } })()); } };
/* the balcony: Mark on the chair, Emily standing at the rail (or the other way round), the joint passed, the city */
SH.smoke = { run(j) { if (!free('vibe')) return null; return [j.ask, j.ans].map(p => (function* () { const chair = p === PPL.Mark; if (chair) lock(p, 'vibe');
  try { if (chair) yield* sitDown(p, SEAT.balc); else yield* go(p, 2.8, 9.7, { a: Math.atan2(SEAT.balc.u - 2.8, SEAT.balc.v - 9.7) });
    j.ready = (j.ready || 0) + 1; yield* until(p, () => j.ready >= 2, chair ? 'sit' : 'idle', 1, 40); if (p === j.ask) chatStart('smoke'); yield* smokeAt(p, chair ? SEAT.balc : { u: p.u, v: p.v }, j.T || (j.T = rnd(50, 80)), !chair); if (p === j.ask) chatStop(); }
  finally { if (chair) unlock(p, 'vibe'); } })()); } };
/* dinner: both plates, the two chairs, eaten together talking, each plate to the sink */
SH.dinner = { run(j) { return [j.ask, j.ans].map(p => (function* () { const i = p === PPL.Mark ? 1 : 0, ch = p === PPL.Mark ? 'dineM' : 'dineE'; if (p === j.ask) LIVE.dinnerChat = setTimeout(() => chatStart('dinner'), 25000 / LIVE.spd);
  try { yield* meal(p, ch, i); } finally { const S = SEAT[ch]; tableClear(S.plate[0], S.plate[1], false); PR.plate[i].visible = false; p.carry = null; clearTimeout(LIVE.dinnerChat); } })()); } };
/* a slow dance in the living room */
SH.dance = { run(j) { return [j.ask, j.ans].map(p => (function* () { const D = SPOT.dance, m = p === PPL.Mark; yield* go(p, D.u, D.v + (m ? -0.28 : 0.28)); yield* face(p, m ? 0 : PI);
  j.ready = (j.ready || 0) + 1; yield* until(p, () => j.ready >= 2, 'idle', 1, 30); if (p === j.ask) chatStart('dance'); let t = 0; const T = j.T || (j.T = rnd(35, 55)); while (t < T) { t += yield; p.clip = talking(p) ? 'talk' : 'dance2'; p.rate = 0.55; }
  if (p === j.ask) chatStop(); })()); } };
const SH_W = { tea: 3, cookies: 2, smoke: 1.6, cuddle: 2.4, wine: 1.6, games: 1.4, dinner: 1.6, dance: 0.8, nap: 0.8 };

// ---------------------------------------------------------------- choosing what to do next
const SOLO = {
  Mark: { smoke: 1.4, piano: 1.4, drums: 1.0, guitar: 1.6, pc: 2.2, tea: 0.8, fish: 0.8, games: 0.7, tvSolo: 1.0, phone: 1.0, fridge: 1.0, wine: 0.6, bookBed: 1.2, meal: 0.7, cookiesSolo: 0.3 },
  Emily: { readCouch: 2.0, cookiesSolo: 0.8, tea: 1.0, pc: 2.2, nap: 0.8, readBed: 1.3, smoke: 0.5, fridge: 1.0, wine: 0.7, meal: 0.7, tvSolo: 0.8, phone: 0.8, fish: 0.3 } };
function choose(p) { if (night() && p.last !== 'sleep') return 'sleep'; const W = SOLO[p.who], keys = Object.keys(W).filter(k => k !== p.last || Object.keys(W).length < 2); let tot = 0; for (const k of keys) tot += W[k]; let r = Math.random() * tot; for (const k of keys) { r -= W[k]; if (r <= 0) return k; } return keys[0]; }
function start(p, name, gen) { if (p.co) { try { p.co.return(); } catch (e) { console.warn('[homelife] stop', e); } } for (const k of [...p.locks]) unlock(p, k); p.co = gen; p.act = name; p.brk = false; p.done = false; log(p.who, 'starts ' + name); try { p.co.next(0); } catch (e) { console.warn('[homelife]', name, e); p.co = null; } }
function startSolo(p, name) { const f = A[name]; if (!f) return false; p.last = name; start(p, name, f(p)); return true; }
/* a shared moment: the asker asks, the other answers, then each their part */
function startShared(name, ask) { const def = SH[name]; if (!def) return false; ask = ask || pick([PPL.Mark, PPL.Emily]); const ans = other(ask), j = { name, ask, ans, M: PPL.Mark, E: PPL.Emily };
  const gens = def.run(j); if (!gens) return false; const qa = pick(ASK[name] || [['Hey love?', 'Yes?']]);
  /* (the ask is said before getting up: whoever is sitting asks from where they are) */
  const wrapAsk = (p, g, first) => (function* () { if (first) { say(p, qa[0]); yield* hold(p, p.seat ? 'sitTalk' : 'talk', 1.8); } else { yield* hold(p, p.seat ? (p.seat.bed ? p.clip : 'sit') : 'idle', 1.9); say(p, qa[1]); yield* hold(p, p.seat ? (p.seat.bed ? p.clip : 'sitNod') : 'nod', 1.1); } yield* g; })();
  LIVE.shared = j; for (const p of [ask, ans]) { p.last = 'shared'; start(p, name, wrapAsk(p, gens[p === ask ? 0 : 1], p === ask)); } log(ask.who, 'asks: ' + name); return true; }
function sim(dt) {
  LIVE.t += dt; LIVE.sh -= dt; chatStep(dt);
  for (const p of [PPL.Mark, PPL.Emily]) { p.talkT = Math.max(0, (p.talkT || 0) - dt);
    if (p.react > 0) { p.react -= dt; p.lookT = 1; continue; }/* (turned to Miko: the activity waits a moment) */
    if (p.co) { let r; try { r = p.co.next(dt); } catch (e) { console.warn('[homelife]', p.who, p.act, e); r = { done: true }; } if (r.done) { log(p.who, 'done ' + p.act); p.co = null; p.done = true; for (const k of [...p.locks]) unlock(p, k); if (LIVE.shared && (LIVE.shared.ask === p || LIVE.shared.ans === p)) { const j = LIVE.shared; if (j.ask.done && j.ans.done || !j.ask.co && !j.ans.co) LIVE.shared = null; } } }
    if (!p.co) { const q = other(p); if (p.next.length) { const n = p.next.shift(); if (!startSolo(p, n)) continue; continue; }
      if (LIVE.sh <= 0 && !LIVE.shared && !night() && (!q.co || q.brk) && !q.bath && !q.carry && !q.react) { LIVE.sh = rnd(110, 220); if (startShared(pickW(SH_W), p)) continue; }
      const n = choose(p); if (Math.random() < 0.08) { p.next.push(n); startSolo(p, 'bathroom'); } else startSolo(p, n); } }
  if (LIVE.walkGo) { LIVE.walkGo = false; if (WALKF) WALKF.start(); else LIVE.leash = false; } }
function pickW(W) { let tot = 0; for (const k in W) tot += W[k]; let r = Math.random() * tot; for (const k in W) { r -= W[k]; if (r <= 0) return k; } return Object.keys(W)[0]; }

// ---------------------------------------------------------------- the smoke: soft puffs from a head (actors.js softFx, as the balcony's)
const SMK = [];
function puffAt(p, k) { if (!p.b || p.b.slot < 0) return; p.b.hand(2, _h); const fx = Math.sin(p.a + APT.group.rotation.y), fz = Math.cos(p.a + APT.group.rotation.y);
  SMK.push({ x: _h.x + fx * 0.08, y: _h.y - 0.04, z: _h.z + fz * 0.08, vx: fx * 0.2 * k + (Math.random() - 0.5) * 0.05, vy: 0.06 + Math.random() * 0.05, vz: fz * 0.2 * k + (Math.random() - 0.5) * 0.05, s0: 0.06, s1: 0.5 + Math.random() * 0.3, a: 0.4 * (0.4 + k * 0.6), t: 0, life: 3.5 + Math.random() * 1.5 });
  if (SMK.length > 160) SMK.shift(); }
function smokeStep(dt) { for (let i = SMK.length - 1; i >= 0; i--) { const q = SMK[i]; q.t += dt; if (q.t > q.life || !S.indoor) { SMK.splice(i, 1); continue; } const k = q.t / q.life, dr = Math.min(1, dt * 0.9);
  q.vx *= 1 - dr * 0.5; q.vz *= 1 - dr * 0.5; q.vy += (0.11 - q.vy) * dr * 0.6; q.x += (q.vx + Math.sin(q.t * 1.7 + i) * 0.015) * dt; q.y += q.vy * dt; q.z += (q.vz + Math.cos(q.t * 1.3 + i) * 0.015) * dt;
  softFx.push(q.x, q.y, q.z, q.s0 + (q.s1 - q.s0) * Math.sqrt(k), 0.78, 0.7, 0.62, q.a * Math.min(1, k * 8) * (1 - k) * (1 - k)); } }

// ---------------------------------------------------------------- every frame (story.js calls step() where the two used to doze after the ending)
function draw(p, dt) { const b = p.b; if (!b || !b.ready) return; if (p.reset) { b.play(p.clip, 0, p.rate, true); p.reset = false; }
  const clip = p.react > 0 && p.reactClip ? p.reactClip : p.clip; b.play(clip, dt, p.react > 0 ? 1 : p.rate); if (b.fl) b.fl.flags = 0;
  const inBed = p.seat && p.seat.bed, flat = inBed && (clip === 'grassLie' || p.act === 'sleep'); let want = 0;
  if (p.react > 0 && p.lookA !== undefined && !flat) want = inBed ? clamp(angD(p.a, p.lookA), -0.55, 0.55) : p.seat ? clamp(angD(p.a, p.lookA), -1.3, 1.3) : angD(p.a, p.lookA);/* (sat up in bed: a little turn of the shoulders, the eyes do the rest) */ 
  /* talking together (2026-12-13, the owner: "make them look at each other"): a turn toward the other, the shoulders when sat, more when standing still; the eyes do the rest */
  let ease = 7; const q0 = other(p);
  if (!(p.react > 0) && !flat && !p.moving && q0.vis && (LIVE.chat || p.talkT > 0 || q0.talkT > 0) && Math.hypot(q0.u - p.u, q0.v - p.v) < 2.6 && !(WALKF && WALKF.on())) {
    const lim = inBed ? 0.5 : p.seat ? 0.8 : 1.1; want = clamp(angD(p.a, Math.atan2(q0.u - p.u, q0.v - p.v)), -lim, lim); ease = 3; }
  p.look += (want - p.look) * Math.min(1, dt * ease);/* (standing, they turn right round to her) */
  /* the eyes (chars2d.js): on Miko while they answer her, on each other while they talk together, else their own (Miko when she's near) */
  b.pull = 0; b.mood = clip === 'grassLie' && (p.act === 'nap' || p.act === 'sleep') && !(p.react > 0) || clip === 'doze' ? 6 : undefined; const q = other(p);
  if (p.react > 0) b.lookAt = (p.eyeM || (p.eyeM = new THREE.Vector3())).set(dog.pos.x, dog.pos.y + 0.3, dog.pos.z); else if (LIVE.chat && LIVE.shared && q.vis && Math.hypot(q.u - p.u, q.v - p.v) < 2.2) { const e = p.eye || (p.eye = new THREE.Vector3()); b.lookAt = W(q.u, q.y + (q.seat ? (q.seat.bed ? 0.75 : 1.15) : 1.55), q.v, e); } else b.lookAt = null;
  W(p.u, p.y, p.v, _w); b.show(_w.x, _w.y, _w.z, p.a + APT.group.rotation.y + p.look, camera.position.distanceTo(_w), 0, 0); if (b.fl) b.fl.flags = 0; p.vis = true;
  /* a book in hand while walking or standing (reading clips draw their own) */
  const hb = PR.hbook && PR.hbook[p.who === 'Mark' ? 0 : 1]; if (hb) { const on = p.carry === 'book' && (clip === 'walk' || clip === 'idle' || clip === 'lift'); hb.visible = on;
    if (on) { b.hand(0, _h); APT.group.worldToLocal(_h); hb.position.copy(_h); hb.rotation.set(0, p.a + p.look, 0); } }
  /* (2026-12-13, the owner) the treat in the hand; Emily's lead on Miko once it's clipped in the hall */
  if (PR.treat && LIVE.treat && LIVE.treat.p === p) { const on = p.carry === 'treat'; PR.treat.visible = on; if (on) { b.hand(0, _h); APT.group.worldToLocal(_h); PR.treat.position.copy(_h); PR.treat.rotation.set(0, p.a + p.look, 0.3); } }
  if (p === PPL.Emily && LEASHF) LEASHF(b, !!LIVE.leash); }
function hideAll() { if (PR.treat) PR.treat.visible = false; for (const p of [PPL.Mark, PPL.Emily]) { if (p.b) { p.b.hide(); p.b.lookAt = null; p.b.mood = undefined; } p.vis = false; } if (PR.hbook) for (const h of PR.hbook) h.visible = false; }
function place(p, S, clip) { p.u = S.u; p.v = S.v; p.y = S.y || 0; p.a = S.a; p.seat = S; p.clip = clip; }
function init() { LIVE.init = true; if (!G.built) buildGrid(); buildProps(); const M = PPL.Mark, E = PPL.Emily;
  if (LIVE.fromEnd) { place(M, SEAT.couchM, 'doze'); place(E, SEAT.couchE, 'doze'); start(M, 'dozeCouch', A.dozeCouch(M)); start(E, 'dozeCouch', A.dozeCouch(E)); LIVE.sh = rnd(60, 100); if (window.__mikoStory && window.__mikoStory.SP) {} }
  else { place(M, SEAT.pcM, 'sitLean'); place(E, SEAT.couchE, 'book'); start(M, 'pc', A.pc(M)); start(E, 'readCouch', (function* () { try { let t = 0; const T = rnd(30, 60); while (t < T) { t += yield; E.clip = talking(E) ? 'sitTalk' : 'book'; } E.carry = 'book'; yield* go(E, SPOT.standE.u, SPOT.standE.v, { a: SPOT.standE.a }); yield* hold(E, 'lift', 0.8); } finally { E.carry = null; } })()); LIVE.sh = rnd(50, 90); }
  LIVE.fromEnd = false; log('both', 'home life begins'); }
addEventListener('miko-ending', () => { LIVE.fromEnd = true; LIVE.init = false; LIVE.dozeT = rnd(30, 50); for (const p of [PPL.Mark, PPL.Emily]) { if (p.co) try { p.co.return(); } catch (e) {} p.co = null; p.seat = null; p.next.length = 0; } LIVE.shared = null; chatStop(); });
/* everything they're doing, stopped (the walk's way out) */
function abortAll() { for (const p of [PPL.Mark, PPL.Emily]) { if (p.co) try { p.co.return(); } catch (e) {} p.co = null; for (const k of [...p.locks]) unlock(p, k); p.seat = null; p.carry = null; p.react = 0; p.next.length = 0; p.done = true; } LIVE.shared = null; chatStop(); gtrMusic(false); }
/* back in from the walk: the two of them just inside the front door, Miko in the hall; then on with their day */
function homeAgain() { const ey = APT.entryYaw || 0, ex = APT.entry ? APT.entry[0] : 0, ez = APT.entry ? APT.entry[1] : 0;/* (ahead of Miko as she comes in, so the camera behind her never starts inside one of them) */
  const at = (f, l) => { const [u, v] = APT.toLocal(ex + Math.sin(ey) * f + Math.cos(ey) * l, ez + Math.cos(ey) * f - Math.sin(ey) * l); return ((OK || G.ok) && nearestFree(u, v, 1.2)) || [u, v]; };
  const ang = Math.atan2(Math.sin(ey - APT.group.rotation.y), Math.cos(ey - APT.group.rotation.y));
  for (const [p, [u, v]] of [[PPL.Emily, at(1.7, -0.45)], [PPL.Mark, at(2.1, 0.5)]]) { p.co = null; p.seat = null; p.carry = null; p.react = 0; p.u = u; p.v = v; p.y = 0; p.a = ang; p.look = 0; p.clip = 'idle'; p.reset = true; p.next.length = 0; p.last = ''; p.vis = false; }
  LIVE.shared = null; chatStop(); LIVE.sh = rnd(80, 140); LIVE.init = true; LIVE.leash = false; LIVE.prep = null; log('both', 'home from the walk'); }
const dreaming = () => { const z = window.__mikoDream; return !!(z && z.st && z.st !== 'idle'); };
/* the two of them lent to a film (2026-12-29, homecoming.js: the opening's): STAGE.on, and STAGE.tick is given every frame, the bodies in PPL. Their walking,
   sitting and the kitchen's things are the ones of their daily life (KIT) */
export const STAGE = { on: false, tick: null, was: false, wait: 0 };
export const KIT = { PPL, SEAT, SPOT, PR, SND, LIVE, W, angD, turn, hold, face, until, go, sitDown, standUp, putAt, loopSnd, propsStep, tableClear, floorAt: (u, v) => floorAt(u, v), abortAll: () => abortAll(), hideAll: () => hideAll() };
function stageStep(dt, END, person) {
  const M = person('Mark'), E = person('Emily'); if (!M || !E || !M.ready || !E.ready) { STAGE.wait += dt; if (STAGE.wait > 12) STAGE.tick(dt, false); return true; }
  STAGE.wait = 0; PPL.Mark.b = M; PPL.Emily.b = E; if (!G.built) buildGrid(); buildProps(); LIVE.on = false; LIVE.shown = false; END.after = true; STAGE.was = true; STAGE.tick(dt, true); if (STAGE.on) propsStep(dt); return true; }
export function step(dt, END, person) {
  if (STAGE.on) return stageStep(dt, END, person); if (STAGE.was) { STAGE.was = false; hideAll(); if (LIVE.init) LIVE.init = false; END.after = false; return false; }
  if (!APT.group || !APT.toLocal) return false; const st = window.__mikoStory, s = st && st.story && st.story(); if (!s || !s.end) return false;
  if (BK.on && (!S.indoor || WALKF && WALKF.on())) barkStep(dt, false);
  if (WALKF && WALKF.on()) { const M = person('Mark'), E = person('Emily'); if (!M || !E || !M.ready || !E.ready) return false; END.after = true; LIVE.on = true; LIVE.shown = true; WALKF.step(dt, M, E); return true; }/* (out on the walk: homewalk.js has them) */
  if (!S.indoor) { if (LIVE.shown) { LIVE.shown = false; pauseOut(); } LIVE.on = false; return false; }/* (out: story.js hides them, END.after) */
  if (LIVE.dozeT > 0 && END.after) { LIVE.dozeT -= dt * LIVE.spd; LIVE.on = false; return false; }/* (just after the ending: story.js's own dozing pose a while) */
  const M = person('Mark'), E = person('Emily'); if (!M || !E || !M.ready || !E.ready) return false; PPL.Mark.b = M; PPL.Emily.b = E; END.after = true; LIVE.on = true;
  if (dreaming()) { if (LIVE.shown) { hideAll(); LIVE.shown = false; pauseOut(); } return true; }
  if (!LIVE.init) init(); LIVE.shown = true; LIVE.paused = S.menuOpen || dt === 0;
  barkSeen(); barkStep(dt, !S.cine && !S.tvFocus && !S.menuOpen); const ff = FF.held && FF.want() ? FF.k : 1; ffMark(ff > 1);/* (G held through a treat or the walk's start: time hurries) */
  const d = dt * LIVE.spd * ff; if (d > 0) { sim(d); propsStep(d); smokeStep(dt); } for (const p of [PPL.Mark, PPL.Emily]) draw(p, d); gtrLevel(); return true; }
function pauseOut() { hideAll(); if (GTR.el) GTR.el.pause(); for (const d of Object.values(BUB.els)) if (d) d.style.opacity = 0; }
/* (the ending replayed, or the bubbles' frame clock): a small hook of its own after the people update */
let lastB = performance.now();
HOOK.ends.push(() => { const now = performance.now(), dt = Math.min(0.05, (now - lastB) / 1000); lastB = now; const st = window.__mikoStory;
  if (st && st.END && st.END.on && LIVE.init) { for (const p of [PPL.Mark, PPL.Emily]) { if (p.co) try { p.co.return(); } catch (e) {} p.co = null; } LIVE.init = false; LIVE.shown = false; gtrMusic(false); chatStop(); }
  if (LIVE.shown && GTR.el && !GTR.el.paused && (!PPL.Mark.co || PPL.Mark.act !== 'guitar')) gtrMusic(false);
  bubbles(S.menuOpen ? 0 : dt); });

// ---------------------------------------------------------------- the dev API (tests): force a thing, speed time up, see the locks and the log
window.__mikoHome = { PPL, LOCKS, LOG, LIVE, G, SEAT, SPOT, BATH, PR, step, walk: () => WALKF ? WALKF.start() : false, walkAsk: () => { const tp = TOPICS.find(t => t.walk); const th = fillM(tp.v[0]); th.walk = true; LIVE.chat = { th, i: 0, t: 0.3, kind: 'tv', n: 3 }; return th.length; },/* (the walk's question asked now: the 50% roll after it) */ walkState: () => WALKF && WALKF.WK, topics: () => ({ BAGS, TOPN }), lockOut, buildGrid, route, nearestFree, hideBox,
  force: (who, act) => { const p = PPL[who]; if (!p) return false; return startSolo(p, act); },
  shared: (name, who) => startShared(name, who ? PPL[who] : undefined),
  speed: k => { LIVE.spd = k || 1; return LIVE.spd; }, treat: who => askTreat(who || 'Emily'), walkAsk2: who => askWalk(who || 'Emily'), bark: BK, ff: FF, talk: who => talkTo(who), say: (who, t) => say(PPL[who], t),
  state: () => ['Mark', 'Emily'].map(w => { const p = PPL[w]; return { who: w, act: p.act, clip: p.clip, u: +p.u.toFixed(2), v: +p.v.toFixed(2), y: +p.y.toFixed(2), seat: !!p.seat, carry: p.carry, locks: [...p.locks] }; }),
  acts: () => ({ solo: Object.keys(A), shared: Object.keys(SH) }) };
