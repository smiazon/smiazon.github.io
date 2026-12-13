// ============================================================================
//  The walk (2026-12-13, the owner: "should we walk her together?"): now and then Emily wins, and Mark, Emily and Miko go out together.
//  Out of DOMO's street door on Rue Wellington, round the Square des Frères-Charon to Rue Marguerite-D'Youville, north to Rue de la Commune
//  and the park by the water (a pause there, looking out), down the park to the Marché des Éclusiers corner, west along Rue McGill, south on
//  Wellington and home: the owner's own loop (data/raw/walk_ref, personal). The way between the corners is the town's own walking grid
//  (nav.js walkRoute: sidewalks and paths), so it never cuts through a wall.
//  Miko is on the lead: she trots at Emily's side, the keys can only nudge her a little (the lead holds her), C looks round. The camera is the
//  film's: a shot ahead as they come out, behind, a tracking shot from the side, a wide one at the water. Long quiet stretches, then a few
//  words: the everyday (homelines.js TOPICS, WALK_SMALL) and each walk its own deeper talk (WALK_DEEP, never the same one twice running).
//  A held Enter or Space skips home. Back inside, life goes on (homelife.js).
//  __mikoHome.walk() forces it.
// ============================================================================
import { THREE, S, camera } from './core.js';
import { APT, heightAt, maskAt, M as MK } from './world.js';
import { dog } from './actors.js';
import { walkRoute, walkGrid, NAV } from './nav.js';
import { TOPICS, WALK_SMALL, WALK_SPOT, WALK_DEEP } from './homelines.js';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, rnd = (a, b) => a + Math.random() * (b - a), pick = A => A[Math.floor(Math.random() * A.length)];
const sm = t => t * t * (3 - 2 * t), angD = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
/* the loop's corners (the game's own street data, data/mapstreets.json), and the shot for the stretch from each */
const WP = [[112, 622, 'side'], [156, 644, 'behind'], [179, 599, 'side'], [251, 482, 'behind', 'commune'], [306, 456, 'behind', 'water'], [296, 560, 'side'], [297, 636, 'behind'],
  [291, 648, 'side', 'mcgill'], [179, 599, 'behind'], [132, 576, 'front'], [112, 622, 'front', 'home']];
const SPEED = 1.3, KEYS_OK = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyC', 'Escape', 'ShiftLeft', 'ShiftRight']);
const WK = { on: false, ph: '', t: 0, P: null, C: null, L: 0, s: 0, tags: [], stopT: 0, stopped: {}, shot: '', shotT: 0, cam: new THREE.Vector3(), look: new THREE.Vector3(), camInit: false,
  talk: null, gap: 0, deep: null, di: 0, small: 0, hold: 0, n: 0, log: [] };
let HL = null, veil = null, ring = null;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _g = new THREE.Vector3();

export function makeWalk(hl) { HL = hl; return { can, start, step, on: () => WK.on, WK }; }
const night = () => { const h = window.__miko && window.__miko.clock ? window.__miko.clock.CLK.h : 12; return h >= 21.5 || h < 7.5; };
function can() { return !WK.on && S.indoor && !S.cine && !S.menuOpen && !S.tvFocus && !night() && !!APT.door && !document.body.classList.contains('pausemenu') && !(window.__mikoDream && window.__mikoDream.st && window.__mikoDream.st !== 'idle'); }

// ---------------------------------------------------------------- the way: the corners joined along the walking grid
function build() {
  const dy = APT.doorYaw || 0, [dx, dz] = APT.door, s0 = [dx + Math.sin(dy) * 2.4, dz + Math.cos(dy) * 2.4];
  const P = [s0], tags = [{ i: 0, shot: 'front', spot: null }]; let prev = s0; const keepEnd = NAV.end;
  for (const [x, z, shot, spot] of WP) {
    let r = null; NAV.end = null; try { r = walkRoute(prev[0], prev[1], x, z); } catch (e) { r = null; }
    const end = r && NAV.end ? [NAV.end[0], NAV.end[1]] : [x, z]; if (!r) r = [prev, end];
    const pts = r.slice(1, -1).concat([end]).filter(q => { const m = maskAt(q[0], q[1]); return m !== MK.BLD && m !== MK.WATER; });
    tags.push({ i: P.length, shot, spot }); for (const q of pts) P.push(q); prev = P[P.length - 1]; }
  NAV.end = keepEnd;
  /* home: the last stretch ends a step along from where they came out, by the door */
  const e = [s0[0] + Math.cos(dy) * 1.4, s0[1] - Math.sin(dy) * 1.4]; P.push(e);
  /* the same point twice (a corner the grid snapped onto) would make a zero stretch: out */
  const Q = [P[0]], map = [0]; for (let i = 1; i < P.length; i++) { if (Math.hypot(P[i][0] - Q[Q.length - 1][0], P[i][1] - Q[Q.length - 1][1]) > 0.25) Q.push(P[i]); map[i] = Q.length - 1; }
  const C = [0]; for (let i = 1; i < Q.length; i++) C.push(C[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  WK.P = Q; WK.C = C; WK.L = C[C.length - 1]; WK.tags = tags.map(t => ({ ...t, s: C[map[Math.min(t.i, map.length - 1)] || 0] })).sort((a, b) => a.s - b.s);
  return WK.L > 50; }
/* a point along the way at s, and its heading (smoothed over a couple of metres) */
function at(s, out) { const P = WK.P, C = WK.C; s = clamp(s, 0, WK.L); let i = 1; while (i < C.length - 1 && C[i] < s) i++; const k = (s - C[i - 1]) / Math.max(1e-6, C[i] - C[i - 1]);
  out[0] = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; out[1] = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k; return out; }
const _p0 = [0, 0], _p1 = [0, 0], _p2 = [0, 0];
function head(s) { at(s - 1.5, _p1); at(s + 1.5, _p2); return Math.atan2(_p2[0] - _p1[0], _p2[1] - _p1[1]); }
const tagAt = s => { let t = WK.tags[0]; for (const q of WK.tags) if (q.s <= s + 0.01) t = q; return t; };

// ---------------------------------------------------------------- start and end: a fade to black either way
function veilEl() { if (veil) return veil; veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:46;transition:opacity .9s ease'; document.body.appendChild(veil);
  ring = document.createElement('div'); ring.style.cssText = 'position:fixed;right:max(4vw,22px);bottom:max(4vh,22px);z-index:47;width:34px;height:34px;pointer-events:none;opacity:0;transition:opacity .2s';
  ring.innerHTML = '<svg viewBox="0 0 40 40" style="width:100%;height:100%;transform:rotate(-90deg)"><circle cx="20" cy="20" r="16" pathLength="1" style="fill:none;stroke:rgba(247,244,236,.25);stroke-width:2.5"/><circle class="f" cx="20" cy="20" r="16" pathLength="1" style="fill:none;stroke:#f7f4ec;stroke-width:2.5;stroke-dasharray:1;stroke-dashoffset:1;stroke-linecap:round"/></svg>';
  document.body.appendChild(ring); return veil; }
const fade = (a, s = 0.9) => { const v = veilEl(); v.style.transition = `opacity ${s}s ease`; v.style.opacity = String(a); };
const SKIPK = ['Enter', 'NumpadEnter', 'Space'];
function keyGate(e) { if (!WK.on) return false; if (SKIPK.includes(e.code)) { if (!e.repeat && WK.ph === 'walk') WK.hold = WK.hold || 0.0001; return true; } return !KEYS_OK.has(e.code); }
addEventListener('keyup', e => { if (SKIPK.includes(e.code)) { WK.hold = 0; if (ring) ring.style.opacity = 0; } }, true);

function start() { if (WK.on || !APT.door) return false; Object.assign(WK, { on: true, ph: 'out', t: 0, hold: 0, stopped: {}, talk: null, gap: rnd(6, 10), small: 0, di: 0, shot: '', camInit: false, n: (WK.n || 0) + 1 });
  /* this walk's deeper talk: the next of the sets, never the last one again (kept as a count: miko.walks) */
  let k = 0; try { k = +(localStorage.getItem('miko.walks') || 0); } catch (e) {} WK.deep = WALK_DEEP[k % WALK_DEEP.length]; WK.k = k;
  HL.abortAll(); fade(1, 0.9); HL.log('both', 'the walk: out'); return true; }
function goOut() {
  S.cine = true; S.keyGate = keyGate; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  if (S.indoor && window.__miko && window.__miko.dbg) window.__miko.dbg.leaveHome();
  WK.ph = 'grid'; WK.t = 0; }
/* at black, out on the street: the town's walking grid read (a few seconds after coming out), then the way */
function wayOut() {
  if (!build()) { HL.log('both', 'the walk: no way found'); WK.ph = 'in'; WK.t = 0; return; }
  WK.s = 0; at(0.8, _p0); const y = head(0.8); for (const p of HL.both()) { p.wu = 0; p.wa = y; } const d = dogAnchor(0.8, _pb); dog.mv = null; dog.vy = 0; dog.pos.set(d[0], heightAt(d[0], d[1]) + 0.05, d[1]); dog.yaw = y;
  S.camOut = camFn; WK.ph = 'walk'; WK.t = 0; fade(0, 1.6); HL.log('both', 'the walk: ' + WK.L.toFixed(0) + ' m, ' + WK.P.length + ' points'); }
function finish() { WK.ph = 'in'; WK.t = 0; WK.hold = 0; if (ring) ring.style.opacity = 0; fade(1, 0.9); }
function goIn() { if (!S.indoor && window.__miko && window.__miko.dbg) window.__miko.dbg.walkIn(); WK.ph = 'wait'; WK.t = 0; }
function done() { S.camOut = null; S.auto = null; if (S.keyGate === keyGate) S.keyGate = null; S.cine = false; WK.on = false; WK.ph = ''; const E = HL.PPL.Emily.b; if (E) { E.prop = E._propWas; E.leash = null; }
  try { localStorage.setItem('miko.walks', String((WK.k || 0) + 1)); } catch (e) {} HL.home(); fade(0, 1.4); HL.log('both', 'the walk: home'); }

// ---------------------------------------------------------------- every frame while it's on (homelife.js step hands over)
const LEASH = { slot: 0, px: 0, pz: 0, hand(k, out) { const f = 0.3; return out.set(dog.pos.x + Math.sin(dog.yaw) * f, dog.pos.y + 0.36, dog.pos.z + Math.cos(dog.yaw) * f); } };
const _pa = [0, 0], _pb = [0, 0];
function dogAnchor(s, out) { const y = head(s + 1.2); at(s + 1.2, out); out[0] += Math.cos(y) * 0.95; out[1] -= Math.sin(y) * 0.95; return out; }/* (a step ahead, on Emily's outer side) */
export function step(dt, Mb, Eb) {
  const paused = S.menuOpen || document.body.classList.contains('pausemenu'); if (paused) dt = 0; WK.t += dt;
  const PP = HL.PPL; PP.Mark.b = Mb; PP.Emily.b = Eb;
  if (WK.ph === 'out') { if (WK.t > 1.0) goOut(); HL.hideAll(); return; }
  if (WK.ph === 'grid') { if (walkGrid() || WK.t > 25) wayOut(); if (WK.ph === 'grid') { HL.hideAll(); return; } }
  if (WK.ph === 'wait') { if (S.indoor && WK.t > 0.4) done(); else if (WK.t > 6) done(); HL.hideAll(); return; }
  if (WK.ph === 'in') { if (WK.t > 1.0) goIn(); drawAll(0); return; }
  if (WK.ph !== 'walk') return;
  /* the skip: Enter or Space held 0.6 s */
  if (WK.hold > 0) { WK.hold += dt; if (ring) { ring.style.opacity = 1; ring.querySelector('.f').style.strokeDashoffset = String(1 - Math.min(1, WK.hold / 0.6)); } if (WK.hold > 0.6) { finish(); return; } }
  /* along the way; a pause at the water (and a moment by the door at the end) */
  const tg = tagAt(WK.s); if (tg.spot && !WK.stopped[tg.spot] && WK.s >= tg.s) { WK.stopped[tg.spot] = true; if (tg.spot === 'water') { WK.stopT = rnd(20, 26); WK.spot = 'water'; } spotLine(tg.spot); }
  let v = SPEED; if (WK.stopT > 0) { WK.stopT -= dt; v = 0; } WK.s = Math.min(WK.L, WK.s + v * dt);
  if (WK.s >= WK.L - 0.05) { WK.endT = (WK.endT || 0) + dt; if (WK.endT > 3.2) { WK.endT = 0; finish(); } }
  talkStep(dt); drawAll(dt, v); leashMiko(dt, v);
  /* C: the game's own camera a while, to look round (the mouse); let go and the film's comes back */
  const keys = window.__miko && window.__miko.keys, look = !!(keys && keys.KeyC); if (look && S.camOut === camFn) S.camOut = null; else if (!look && S.camOut !== camFn) { S.camOut = camFn; WK.camInit = false; } }
function drawAll(dt, v = 0) {
  const PP = HL.PPL, s = WK.s; at(s, _p0); const y = head(s), cy = Math.cos(y), sy = Math.sin(y), water = WK.stopT > 0;
  const look = water ? waterYaw() : y;
  [['Mark', -0.42], ['Emily', 0.42]].forEach(([who, off]) => { const p = PP[who], b = p.b; if (!b || !b.ready) return;
    const x = _p0[0] + cy * off, z = _p0[1] - sy * off; p.wa = p.wa === undefined ? look : p.wa + angD(p.wa, look) * Math.min(1, dt * 4);
    const talking = p.talkT > 0; let clip = v > 0 ? (who === 'Emily' ? 'walkLeash' : 'walk') : (talking ? 'talk' : 'idle');
    if (who === 'Emily') { if (b._propWas === undefined) b._propWas = b.prop; b.prop = 'leash'; b.leash = LEASH; LEASH.px = dog.pos.x; LEASH.pz = dog.pos.z; }
    b.play(clip, dt, v > 0 ? v / 1.15 : 1); b.pull = 0; b.mood = undefined;
    const q = PP[who === 'Mark' ? 'Emily' : 'Mark']; b.lookAt = WK.talk && q.b && q.b.slot >= 0 ? q.b.hand(2, p.eye || (p.eye = new THREE.Vector3())) : null;
    _g.set(x, heightAt(x, z), z); b.show(_g.x, _g.y, _g.z, p.wa, camera.position.distanceTo(_g), 0, 0); if (b.fl) b.fl.flags = 0; p.vis = true; p.wx = x; p.wz = z; }); }
/* which way the water is from where they stand: the side of the path that's river */
function waterYaw() { const y = head(WK.s); for (const sd of [1, -1]) { const a = y + sd * Math.PI / 2; if (maskAt(_p0[0] + Math.sin(a) * 25, _p0[1] + Math.cos(a) * 25) === MK.WATER) return a; } return y + Math.PI / 2; }
/* Miko: walked toward her place at Emily's side; the keys can take her a little way, the lead brings her back */
function leashMiko(dt, v) { const A = dogAnchor(WK.s, _pa), dx = A[0] - dog.pos.x, dz = A[1] - dog.pos.z, d = Math.hypot(dx, dz);
  const vx = dx * 1.4 + (v > 0 ? Math.sin(head(WK.s)) * v : 0), vz = dz * 1.4 + (v > 0 ? Math.cos(head(WK.s)) * v : 0), sp = Math.hypot(vx, vz);
  S.auto = sp > 0.15 ? () => ({ dx: vx / sp, dz: vz / sp, mag: clamp(sp / 3.2, 0.12, 1) }) : () => ({ dx: 0, dz: 0, mag: 0 });
  if (d > 1.7) { const k = (d - 1.7) / d; dog.pos.x += dx * k; dog.pos.z += dz * k; dog.pos.y = Math.max(dog.pos.y, heightAt(dog.pos.x, dog.pos.z)); } }

// ---------------------------------------------------------------- talk: a few words, then a long quiet
function spotLine(k) { const L = WALK_SPOT[k]; if (L) begin(HL.fillM(pick(L)), true); }
function begin(th, now) { if (WK.talk && !now) return; WK.talk = { th, i: 0, t: now ? 0.8 : 0 }; }
function talkStep(dt) {
  if (!WK.talk) { WK.gap -= dt; if (WK.gap > 0 || WK.ph !== 'walk') return; WK.small++;
    /* every other time something deeper (this walk's own, in order), else the everyday */
    let th; if (WK.small % 2 === 0 && WK.di < WK.deep.length) th = HL.fillM(WK.deep[WK.di++]);
    else if (Math.random() < 0.5) th = HL.fillM(pick(WALK_SMALL)); else { const tp = pick(TOPICS.filter(t => !t.walk)); th = HL.fillM(pick(tp.v)); }
    begin(th); return; }
  const T = WK.talk; T.t -= dt; if (T.t > 0) return;
  if (T.i >= T.th.length) { WK.talk = null; WK.gap = rnd(28, 55); return; }/* (long quiet stretches: just walking) */
  const [who, txt] = T.th[T.i++]; HL.say(HL.PPL[who], txt); T.t = clamp(2.2 + txt.length * 0.06, 2.6, 5) + rnd(0.7, 1.6); }

// ---------------------------------------------------------------- the camera: the film's, a few kinds of shot; C looks round (the game's own camera)
function clearTo(gx, gy, gz, c) { /* from the group out to the wanted spot, stopped short of a wall */ const n = 12; let ok = 0;
  for (let i = 1; i <= n; i++) { const k = i / n, x = gx + (c.x - gx) * k, z = gz + (c.z - gz) * k, y = gy + (c.y - gy) * k; if (maskAt(x, z) === MK.BLD || heightAt(x, z) > y - 0.4) break; ok = k; }
  c.set(gx + (c.x - gx) * ok, gy + (c.y - gy) * ok, gz + (c.z - gz) * ok); return ok; }
function shotFor() { const tg = tagAt(WK.s); if (WK.stopT > 0) return 'wide'; if (WK.s < 14) return 'front'; if (WK.L - WK.s < 16) return 'home';
  /* within a long stretch, now and then from behind for a while */
  const k = Math.floor((WK.s - tg.s) / 26); return tg.shot !== 'behind' && k % 3 === 2 ? 'behind' : tg.shot; }
function camFn(cam, dt) {
  at(WK.s, _p0); const y = head(WK.s), fx = Math.sin(y), fz = Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y), gx = _p0[0], gz = _p0[1], gy = heightAt(gx, gz);
  const shot = shotFor(); if (shot !== WK.shot) { WK.shot = shot; WK.camInit = false; WK.side = 0; WK.wide = null; }
  const c = _a, l = _b;
  if (shot === 'front' || shot === 'home') { c.set(gx + fx * 5.5 - rx * 1.2, gy + 1.45, gz + fz * 5.5 - rz * 1.2); l.set(gx, gy + 1.0, gz); }
  else if (shot === 'behind') { c.set(gx - fx * 4.8 + rx * 0.9, gy + 2.1, gz - fz * 4.8 + rz * 0.9); l.set(gx + fx * 3, gy + 0.8, gz + fz * 3); }
  else if (shot === 'side') { if (!WK.side) { WK.side = 1; for (const sd of [-1, 1]) { const x = gx + rx * 5 * sd, z = gz + rz * 5 * sd; if (maskAt(x, z) !== MK.BLD) { WK.side = sd; break; } } }
    c.set(gx + rx * 5 * WK.side + fx * 0.6, gy + 1.35, gz + rz * 5 * WK.side + fz * 0.6); l.set(gx + fx * 0.6, gy + 1.0, gz + fz * 0.6); }
  else { /* wide, at the water: back from them on the land side, the three of them small against the river */
    const a = waterYaw(), wx = Math.sin(a), wz = Math.cos(a); if (!WK.wide) WK.wide = 0; WK.wide += dt * 0.12;/* (a slow drift sideways) */
    c.set(gx - wx * 7.5 + wz * (1.6 + WK.wide), gy + 2.3, gz - wz * 7.5 - wx * (1.6 + WK.wide)); l.set(gx + wx * 14, gy + 0.9, gz + wz * 14); }
  clearTo(gx, gy + 1.2, gz, c);
  if (!WK.camInit) { WK.cam.copy(c); WK.look.copy(l); WK.camInit = true; } else { const k = Math.min(1, dt * 2.2); WK.cam.lerp(c, k); WK.look.lerp(l, Math.min(1, dt * 3)); }
  cam.position.copy(WK.cam); cam.lookAt(WK.look); cam.fov = shot === 'wide' ? 52 : 46; cam.near = 0.1; cam.updateProjectionMatrix(); return true; }
window.__mikoWalk = WK;
