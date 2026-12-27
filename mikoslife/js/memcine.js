// ============================================================================
//  The memory as a film (2026-12-13, the owner: "make the ghost memories still be cinematic like when you press tab. then make the little
//  tour cinematic video happen after. make it like part of the same cinematic video").
//  At a find, once the celebration is done, the camera leaves Miko: the letterbox comes in and Mark and Emily's memory (story.js) is shot,
//  not watched from behind her. Three shots: over Miko's shoulder, easing in on the two of them; a slow three-quarter arc round them, close;
//  as they fade, the camera rises and tilts up to the place itself and dips to black. Without lifting the bars the place's own short film
//  (discovery.js playFilm, cont) takes over with its title, one cinematic from the first frame to the last. Every shot is pulled in along
//  its own line of sight (camcol.js) so it never sees inside a wall. Holding Enter skips the memory into the tour; any key in the tour
//  skips back to Miko, as before.
// ============================================================================
import { S, camera } from './core.js';
import { heightAt } from './world.js';
import { camClear, camColAt } from './camcol.js';
import { setRadioDuck } from './radio.js';
import { audioQ } from './actors.js';
import { LORE } from './discovery.js';/* (where the place itself stands: the tilt up at the end looks at it) */

const css = document.createElement('style'); css.textContent = `
body.mcine>*:not(#c):not(#mcine):not(#stline):not(#skiphold):not(#dfilm):not(svg):not(script):not(style){opacity:0!important;pointer-events:none!important;transition:opacity .4s}
#mcine{position:fixed;inset:0;z-index:44;pointer-events:none;display:none}#mcine.on{display:block}
#mcine .lb{position:absolute;left:0;right:0;height:13vh;background:#000;transition:transform .9s cubic-bezier(.3,.8,.3,1)}#mcine .lb.t{top:0;transform:translateY(-100%)}#mcine .lb.b{bottom:0;transform:translateY(100%)}
#mcine.in .lb{transform:none}
#mcine .veil{position:absolute;inset:0;background:#000;opacity:0}
#mcine .gr{position:absolute;inset:0;background:radial-gradient(ellipse 80% 72% at 50% 48%,rgba(255,236,214,0) 55%,rgba(40,22,14,.42) 100%);opacity:0;transition:opacity 1.2s}
#mcine.in .gr{opacity:1}
`; document.head.appendChild(css);
let root = null;
function build() { if (root) return; root = document.createElement('div'); root.id = 'mcine'; root.innerHTML = '<div class="gr"></div><div class="lb t"></div><div class="lb b"></div><div class="veil"></div>'; document.body.appendChild(root); }
const ease = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, L3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const R = { on: false, held: false, M: null, p: null, d: null, s1: 2.2, clip: [9, 9, 9], k: -1, sk: 0 };

/* a shot's camera, pulled in toward what it looks at if a wall is in the way (and kept above the ground) */
function clear(P, Lk, i, dt) {
  let dx = P[0] - Lk[0], dy = P[1] - Lk[1], dz = P[2] - Lk[2]; const L = Math.hypot(dx, dy, dz); if (L < 1e-3) return P; dx /= L; dy /= L; dz /= L;
  let t = L; try { t = Math.min(L, camClear(Lk[0], Lk[1], Lk[2], dx, dy, dz, L)); } catch (e) {}
  const want = Math.max(0.6, t - 0.3); R.clip[i] = Math.min(want, R.clip[i] + dt * 1.5);/* (in at once, out slowly: the camera-physics rule) */
  const u = Math.min(L, R.clip[i]); const q = [Lk[0] + dx * u, Lk[1] + dy * u, Lk[2] + dz * u];
  const g = heightAt(q[0], q[2]); if (Number.isFinite(g) && q[1] < g + 0.35) q[1] = g + 0.35; return q; }

function cam(c, dt) {
  const M = R.M; if (!M || !M.on && !R.held) return; const d = R.d, f = [M.fx, M.fz], r = [M.rx, M.rz], y = M.y;
  const C = [M.x, y + 1.15, M.z], t = M.t, T = Math.max(2.5, M.T), out = M.out >= 0 ? M.out : -1, fade = M.fade || 1.3;
  const br = Math.sin(t * 0.9) * 0.025, bs = Math.cos(t * 0.7) * 0.02;/* (a breath of handheld) */
  let P, Lk, fov = 44, k = 0;
  if (t < R.s1 && out < 0) {/* 1: over Miko's shoulder, easing in on the two of them */
    const e = ease(Math.min(1, t / R.s1));
    P = L3([d.x - f[0] * 2.1 + r[0] * 0.75, d.y + 1.05, d.z - f[1] * 2.1 + r[1] * 0.75], [d.x - f[0] * 1.35 + r[0] * 0.55, d.y + 0.85, d.z - f[1] * 1.35 + r[1] * 0.55], e);
    Lk = [C[0], C[1] - 0.05, C[2]]; fov = lerp(46, 40, e); k = 0;
  } else if (R.s1 < 1.5) {/* 2, a find's three seconds (2026-12-26): low and a step back, all three of them in, the place behind; 3: up to it */
    const u = Math.min(1, (t - R.s1) / Math.max(1, T - R.s1 + fade)), a = lerp(0.42, 0.12, ease(u)), sit = M.m && M.m.pose === 'sit', rad = lerp(sit ? 3.4 : 4.1, sit ? 3.1 : 3.8, u), ly = y + (sit ? 0.62 : 0.98);
    P = [C[0] + (-f[0] * Math.cos(a) + r[0] * Math.sin(a)) * rad, y + (sit ? 0.75 : 0.85), C[2] + (-f[1] * Math.cos(a) + r[1] * Math.sin(a)) * rad]; Lk = [C[0], ly, C[2]]; fov = 45; k = 1;
    if (out >= 0) { const v = ease(Math.min(1, out / fade)), lo = LORE[R.p.id], pl = lo && lo.at ? { x: lo.at[0], z: lo.at[1] } : R.p, py = heightAt(pl.x, pl.z); P = [P[0], P[1] + v * 0.8, P[2]]; Lk = L3(Lk, [pl.x, (Number.isFinite(py) ? py : y) + (lo && lo.h ? lo.h * 0.6 : 5), pl.z], v * 0.35); fov = lerp(45, 50, v); }
  } else {/* 2: a slow three-quarter arc round them, close; 3 (as they fade): rising, tilting up to the place */
    const u = Math.min(1, (t - R.s1) / Math.max(1, T - R.s1 + fade)), a = lerp(0.85, 0.35, ease(u)), rad = lerp(3.3, 2.9, u);
    const ox = -f[0] * Math.cos(a) + r[0] * Math.sin(a), oz = -f[1] * Math.cos(a) + r[1] * Math.sin(a);
    P = [C[0] + ox * rad, y + lerp(1.45, 1.3, u), C[2] + oz * rad]; Lk = [C[0], C[1], C[2]]; fov = 40; k = 1;
    if (out >= 0) { const v = ease(Math.min(1, out / fade)), lo = LORE[R.p.id], pl = lo && lo.at ? { x: lo.at[0], z: lo.at[1] } : R.p, py = heightAt(pl.x, pl.z); const tgt = [pl.x, (Number.isFinite(py) ? py : y) + (lo && lo.h ? lo.h * 0.6 : 5), pl.z];
      P = [P[0] - f[0] * v * 1.2, P[1] + v * 1.6, P[2] - f[1] * v * 1.2]; Lk = L3(Lk, tgt, v * 0.6); fov = lerp(40, 48, v); } }
  if (k !== R.k) { R.k = k; R.clip[k] = 9; }/* (a cut: this shot finds its own room) */
  P = clear([P[0] + br, P[1] + bs, P[2]], Lk, k, Math.min(0.05, dt || 0.016));
  c.position.set(P[0], P[1], P[2]); c.lookAt(Lk[0], Lk[1], Lk[2]); c.fov = fov; c.updateProjectionMatrix();
  /* the dip: black over the last half second of the fade, so the tour can open on its own first shot */
  const veil = root.querySelector('.veil'); veil.style.opacity = out >= 0 ? Math.min(1, Math.max(0, (out - (fade - 0.5)) / 0.45)).toFixed(3) : (t < 0.35 ? (1 - t / 0.35).toFixed(3) : '0'); }

/* story.js playMemory: the memory has its spot (MEM) and Miko sits; the film takes the camera */
export function cineStart(MEM, p, d) {
  if (R.on || S.cine || S.camOut || S.indoor || !d) return false; build();
  clearTimeout(R.sk);/* (2026-12-25: a second memory straight after the first, the last place's: the first one's safety timer would close this film) */
  try { camColAt(MEM.x, MEM.y + 1, MEM.z); } catch (e) {}
  Object.assign(R, { on: true, held: false, M: MEM, p, d: d.pos, s1: MEM.sc && MEM.T < 3.2 ? 1.25/* (2026-12-26: a three second flash) */ : Math.min(2.4, Math.max(1.6, MEM.T * 0.42)), clip: [9, 9, 9], k: -1 });
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  S.cine = true; S.camOut = cam; document.body.classList.add('mcine'); root.classList.add('on'); root.querySelector('.veil').style.opacity = '0.6';
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('in'))); try { setRadioDuck(0.45); } catch (e) {}
  return true; }
/* (2026-12-26) the flash itself: the shutter, a warm pop of light over the picture, a knock in the pad or the phone in the hand */
export function cineFlash() { if (!root) return; let f = root.querySelector('.pop'); if (!f) { f = document.createElement('div'); f.className = 'pop'; f.style.cssText = 'position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,#fffaf0,#ffdfae 70%,#ffc98a);opacity:0;mix-blend-mode:screen'; root.appendChild(f); }
  f.style.transition = 'none'; f.style.opacity = '.92'; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .55s ease-out'; f.style.opacity = '0'; }));
  audioQ.push(['shutter']); try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: 140, strongMagnitude: 0.35, weakMagnitude: 0.6 }).catch(() => {}); if (document.documentElement.classList.contains('touch') && navigator.vibrate) navigator.vibrate(35); } catch (e) {} }
/* story.js memEnd: the memory is done; the screen is black. Hold the bars and the black till the tour takes over (or let go) */
export function cineHold() { if (!R.on) return false; R.on = false; R.held = true; S.camOut = null; S.cine = false; root.querySelector('.veil').style.opacity = '1';
  clearTimeout(R.sk); R.sk = setTimeout(() => cineRelease(false), 1500); return true; }/* (a safety: never stuck on black) */
export const cineHeld = () => R.held;
/* the tour has its first frame up (cont): drop ours under it at once. No tour: the black lifts back onto Miko and the bars slide out */
export function cineRelease(toFilm) { clearTimeout(R.sk); if (!root || !R.held && !R.on) return; const was = R.on; R.on = false; R.held = false; if (was) { S.camOut = null; S.cine = false; }
  document.body.classList.remove('mcine');
  if (toFilm) { root.classList.remove('on', 'in'); root.querySelector('.veil').style.opacity = '0'; return; }
  S.camSnap = true; try { setRadioDuck(1); } catch (e) {} const v = root.querySelector('.veil'); v.style.transition = 'opacity .5s'; requestAnimationFrame(() => { v.style.opacity = '0'; });
  root.classList.remove('in'); setTimeout(() => { if (R.on || R.held) return; root.classList.remove('on'); v.style.transition = ''; }, 950);
  if (window.__mikoLock) window.__mikoLock(); }
window.__mikoMemCine = { R, cineStart, cineHold, cineRelease };/* (tests) */
