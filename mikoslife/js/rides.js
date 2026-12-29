// ============================================================================
//  Rides: La Grande Roue. Walk up to the wheel's foot and press X — Miko steps into the cabin at the bottom and goes round once
//  (about two minutes, the whole Old Port below), then steps out where he got on. X again gets off early.
//  On board the view turns cinematic on its own: Miko's eyes from the cabin, out past the wheel's legs on the city side (so no glass,
//  post or spoke is ever in the frame), a slow smoothed look over the Old Port, the river and the city lights, letterbox bars and a soft
//  vignette. Getting off puts back whatever camera the player had.
//  (2026-12-24, the owner: "ride POV of rides, you can move your head around but thats it"): the slow look is only a beginning. The moment the
//  player looks round, the head is theirs for the rest of the turn, and the view stays on that side of the wheel. The head, the prompt line and
//  the carnival's own rides, games and food are carnplay.js, which is called from here, so main.js needs no line of its own for them.
// ============================================================================
import { updateInfo } from './streetinfo.js';
import { updateStPaul } from './stpaul.js';
import { updateAmable } from './amable.js'; import { updateGabriel } from './gabriel.js'; import { updateMakers } from './makers.js'; import { updateMoney } from './money.js'; import { updatePjcLife } from './pjclife.js';
import { updateMcgill } from './mcgill.js'; import { updateHelene } from './helene.js';
import { updateFortif } from './fortif.js'; import { updateYouville } from './youville.js'; import { updateWaterfront } from './waterfront.js'; import { updatePortlife } from './portlife.js';
import { updateGrandQuai } from './grandquai.js';
/* (2026-12-28, one living scene for every street: scenes.js) */let updateScenes = () => {}; import('./scenes.js').then(m => { updateScenes = m.updateScenes; }).catch(e => console.error('[scenes]', e));
import { updatePlayground } from './playground.js';
import { updateStation } from './station.js';
import { S, THREE, damp, smooth, clamp, lerp, solidAt, camera } from './core.js';
import { ANIM, heightAt } from './world.js';
import { dog } from './actors.js';
import { CTL } from './controls.js';
import { prompt, promptRest, HEAD, headOn, headOff, headTick, updateCarnplay } from './carnplay.js';
import { updateGolf } from './minigolf.js';
import { updateCrane } from './cranetower.js';

const R = { on: false, g: null, t: 0, from: null, turn: 0 }, _v = new THREE.Vector3(), PI = Math.PI;
const toast = t => { const m = document.getElementById('mode'); if (!m || !t.trim()) return; m.textContent = t; m.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => m.style.opacity = 0, 2400); };

// the cinema: two bars, a vignette, the name once in the top bar; the rest of the HUD steps back while riding
{ const st = document.createElement('style'); st.textContent =
  '#ridebars>i{position:fixed;left:0;right:0;height:0;background:#04050a;z-index:6;pointer-events:none;transition:height 1.6s cubic-bezier(.4,0,.2,1)}' +
  '#ridebars>i.t{top:0}#ridebars>i.b{bottom:0}body.ridecine #ridebars>i{height:min(9vh,76px)}' +
  '#ridebars>u{position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;transition:opacity 2s;background:radial-gradient(ellipse 75% 70% at 50% 50%,rgba(0,0,0,0) 55%,rgba(4,6,16,.5) 100%)}body.ridecine #ridebars>u{opacity:1}' +
  '#ridebars>b{position:fixed;left:0;right:0;top:0;height:min(9vh,76px);z-index:7;pointer-events:none;display:flex;align-items:center;justify-content:center;font:italic 300 19px/1 var(--mk-serif);letter-spacing:.02em;color:var(--mk-cream);opacity:0;transition:opacity 1.4s}' +
  '#ridebars>b.on{opacity:.9}' +
  '#ridebars>s{position:fixed;inset:0;z-index:5;pointer-events:none;background:#04050a;opacity:0;transition:opacity .8s}#ridebars>s.on{opacity:1}' +
  'body.ridecine #hudstack,body.ridecine #minimap,body.ridecine #street,body.ridecine #hint,body.ridecine #scent,body.ridecine #area,body.ridecine #mode,body.ridecine #prompt,body.ridecine #toast{opacity:0!important;transition:opacity 1s!important}' +
  'body.ridecine #rideprompt{z-index:8}';
  document.head.appendChild(st); }
const bars = document.createElement('div'); bars.id = 'ridebars'; bars.innerHTML = '<u></u><s></s><i class="t"></i><i class="b"></i><b>La Grande Roue</b>'; document.body.appendChild(bars);
const title = bars.querySelector('b'), fader = bars.querySelector('s');

function wheelBase() { const W = ANIM.ferris; if (!W || !W.wheel || !W.wheel.parent) return null; return W.wheel.parent; }
function near() { const b = wheelBase(); if (!b || S.indoor || S.fly || dog.ride || S.camHold) return false; return Math.hypot(dog.pos.x - b.position.x, dog.pos.z - b.position.z) < 17 && dog.pos.y < b.position.y + 4; }

/* the ride's camera. The eye sits at a seated Miko's height in the cabin, carried 4.6 m out along the axle: past the rim, the spokes and
   the legs (they stand 3.2 m out), so the frame is all view. Going up it looks west over Old Montréal and the downtown towers, panning
   slowly toward the Old Port's piers; over the top the picture dips to black and comes back on the other side, looking east over the river,
   round to the Jacques-Cartier bridge on the way down. It tips down a little more the higher it is, and every turn of it is damped */
const CINE = { el: 0, yaw: 0, pitch: 0, side: 0, fade: 0, in: false, look: new THREE.Vector3() }, SIDE = 4.6;
const _e = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);
function rideCam(cam, dt) {
  const b = wheelBase(); if (!R.on || !b || !R.g) return; CINE.el += dt;
  const half = R.turn * 0.5, want = R.t < half ? 1 : -1;
  if (!CINE.side) CINE.side = want;
  if (CINE.el < 0.7) { fader.classList.add('on'); return; }/* (boarding: a dip to black, then the view from the cabin) */
  let snap = !CINE.in; if (snap) { CINE.in = true; fader.classList.remove('on'); headOn(1.9, 0.9, 1.15); } if (want !== CINE.side && (!HEAD.moved || CINE.fade)) { if (!CINE.fade) fader.classList.add('on'); CINE.fade += dt; if (CINE.fade > 0.85) { CINE.side = want; CINE.fade = 0; snap = true; fader.classList.remove('on'); } }/* (a dip to black over the top) */
  R.g.updateWorldMatrix(true, false); R.g.localToWorld(_e.set(0, -1.95, 0));
  const ry = b.rotation.y, ax = Math.sin(ry) * CINE.side, az = Math.cos(ry) * CINE.side;/* out along the axle: +1 the city (west), -1 the river */
  _e.x += ax * SIDE; _e.z += az * SIDE;
  { const g = heightAt(_e.x, _e.z) + 0.7; if (_e.y < g) _e.y = g; for (let k = 0; k < 24 && solidAt(_e.x, _e.z, _e.y, 0.3); k++) _e.y += 0.25; }/* (never in the ground or a roof) */
  const hf = clamp((_e.y - b.position.y) / 60, 0, 1), hp = CINE.side > 0 ? clamp(R.t / half, 0, 1) : clamp((R.t - half) / half, 0, 1), e = smooth(0, 1, hp);
  const tYaw = (CINE.side > 0 ? (hp < 0.4 ? -0.55 * smooth(0, 0.4, hp) : lerp(-0.55, 0.3, smooth(0.4, 1, hp))) : 0.5 - 1.25 * e) + 0.06 * Math.sin(R.t * 0.07),/* (up: west through the gap between the pavilions, round to the downtown towers, back toward the piers) */ tPitch = -0.04 - 0.2 * hf + 0.012 * Math.sin(R.t * 0.31);
  if (snap) { CINE.yaw = tYaw; CINE.pitch = tPitch; }
  if (!HEAD.moved) { CINE.yaw = damp(CINE.yaw, tYaw, 0.5, dt); CINE.pitch = damp(CINE.pitch, tPitch, 0.7, dt); }/* (the player has looked round: the path is dropped where it was) */
  headTick(dt); const hy = CINE.yaw - HEAD.y, hp2 = clamp(CINE.pitch + HEAD.p, -1.35, 1.2);
  const cy = Math.cos(hy), sy = Math.sin(hy), dx = ax * cy - az * sy, dz = az * cy + ax * sy, cp = Math.cos(hp2);
  CINE.look.set(_e.x + dx * cp * 40, _e.y + Math.sin(hp2) * 40, _e.z + dz * cp * 40);
  _m.lookAt(_e, CINE.look, _up); _q.setFromRotationMatrix(_m);
  cam.position.copy(_e); cam.quaternion.copy(_q);
  cam.fov = damp(cam.fov, HEAD.moved && !CTL.calm ? 62 : 50, 1.5, dt); cam.updateProjectionMatrix(); S.camOutTgt = CINE.look;
}
function cineOn(cam) { CINE.el = 0; CINE.side = 0; CINE.fade = 0; CINE.in = false; S.camOut = rideCam; document.body.classList.add('ridecine');
  title.classList.add('on'); clearTimeout(title.t); title.t = setTimeout(() => title.classList.remove('on'), 5200); }
function cineOff() { headOff(); if (S.camOut === rideCam) { S.camOut = null; S.camOutTgt = null; S.camSnap = true; } document.body.classList.remove('ridecine'); title.classList.remove('on');
  fader.style.transition = 'none'; fader.classList.add('on'); void fader.offsetWidth; fader.style.transition = ''; fader.classList.remove('on'); }/* (and back from black behind Miko) */

function board() { const W = ANIM.ferris, b = wheelBase(); let best = null, by = 1e9;
  for (const g of W.gond) { g.updateWorldMatrix(true, false); g.localToWorld(_v.set(0, -2.6, 0)); if (_v.y < by) { by = _v.y; best = g; } }/* the cabin at the bottom */
  R.on = true; R.g = best; R.t = 0; R.from = [dog.pos.x, dog.pos.y, dog.pos.z, dog.yaw]; window.__rideFrom = R.from.slice(0, 3);/* (a save mid-ride puts Miko back where he got on) */ R.turn = 2 * PI / 0.05 + 3;/* one turn of the wheel */
  dog.ride = () => { R.g.updateWorldMatrix(true, false); R.g.localToWorld(_v.set(0, -2.62, 0)); return { x: _v.x, y: _v.y, z: _v.z, yaw: b.rotation.y + PI / 2 }; };
  if (!S.camOut) cineOn(camera); else toast('La Grande Roue'); }
function leave() { cineOff(); R.on = false; dog.ride = null; window.__rideFrom = null; dog.sitReq = false; dog.vy = 0; if (R.from) { dog.pos.set(R.from[0], R.from[1] + 0.2, R.from[2]); dog.yaw = R.from[3]; } toast(' '); }

addEventListener('keydown', e => {
  if ((e.code !== 'KeyX' && !(e.code === 'KeyC' && R.on)) || e.repeat || !document.body.classList.contains('playing') || S.indoor || S.menuOpen) return;/* (X or C gets off; ESC is the menu) */
  if (R.on) { leave(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (near()) { board(); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);

export function updateRides(dt) {
  if (R.on) { R.t += dt; if (R.t > R.turn || S.indoor) leave(); }
  if (R.on) prompt('<b>C</b> get off', R.t > 6 ? 0.5 : 0.92); else if (near()) prompt('<b>X</b> ride the Grande Roue');
  updateCarnplay(dt); updateGolf(dt); updateCrane(dt); updateGrandQuai(dt); updatePlayground(dt); updateStation(dt); updateInfo(dt); updateStPaul(dt); updateAmable(dt); updatePjcLife(dt); updateGabriel(dt); updateMakers(dt); updateMoney(dt); updateMcgill(dt); updateHelene(dt); updateFortif(dt); updateYouville(dt); updateWaterfront(dt); updatePortlife(dt); updateScenes(dt); promptRest();
}
