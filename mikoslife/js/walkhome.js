/* THE WALK HOME (2026-12-25, the owner's story brief, part 9). Every place found, Miko still out: the city signals, one wide ribbon of scent runs along the
   real streets to the front door, and at the door the sound strips down to paws and river wind, then keys, a pause, a sigh, and one prompt.
     HW.k      0..1, the signal: the fair's lights go dark a breath and come on together (carnlights.js reads HW.fair), the concert sinks to a warm hum
               (festival.js reads HW.hum), the flat's window lights, the animals say one thing (gossip.js reads HW.on)
     the ribbon  nav.js's own route (its walking grid: sidewalks, crossings, paths), so it never cuts through a wall. From the air it widens
     the door  within 7 m of the street door, or flying up to the lit window: HW.ph 'door'. A bark or a wag opens it; story.js then plays the ending at once
   Going home by the home key skips all this and the ending still plays. window.__walkhome.force(true) shows it on any save, writing nothing. S.noWalkHome: off. */
import { makeRibbon } from './ribbon.js';
import { THREE, S, TODS, scene, camera, APTP, printLook as pale } from './core.js';
import { APT, heightAt, maskAt, M } from './world.js';
import * as A from './actors.js';
import { AU, duck, recPlay } from './audio.js';
import { NAV } from './nav.js';
import { keyLabel, keyOf } from './controls.js';
export const HW = { on: false, k: 0, t: 0, fair: 1, hum: 0, wind: 0, ph: '', pt: 0, forced: false, opened: false, force: v => { HW.forced = v; if (!v) HW.opened = false; } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));

/* ------------------------------------------------ the ribbon (ribbon.js) */
const RB = makeRibbon({ name: 'homeRibbon', a: [1, 0.36, 0.10], b: [1, 0.62, 0.24] }); let rib = null, key = null, half0 = 0, layT = 0;
function ribbonStep(dt, t) { const R = NAV.route, d = A.dog.pos, up = Math.max(0, d.y - heightAt(d.x, d.z)), half = 1.25 + clamp(up - 3, 0, 60) * 0.05; layT -= dt;
  const show = HW.k > 0.01 && R && R.length > 1 && !NAV.rIn; rib = RB.get(); rib.visible = !!show; if (!show) { key = null; return; }
  if (R !== key || (Math.abs(half - half0) > 0.35 && layT < 0)) { key = R; half0 = half; layT = 0.5; RB.lay(R, half); }
  const u = RB.u(); u.uT.value = t; u.uK.value = HW.k * (HW.ph === 'door' ? Math.max(0.25, 1 - HW.pt / 3) : 1); u.uS.value = RB.near(d.x, d.z); u.uD.value = S.dayK ?? 0; u.uN.value = pale() ? 1 : 0; }

/* ------------------------------------------------ the lit window */
let win = null; const WP = new THREE.Vector3();
function windowLight(t) { if (!win) { if (!APTP.g || !(APTP.hw > 0)) return; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,196,1)'); r.addColorStop(0.16, 'rgba(255,196,112,.75)'); r.addColorStop(0.5, 'rgba(255,150,66,.2)'); r.addColorStop(1, 'rgba(255,130,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; win = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); win.name = 'homeWindow'; win.userData.noOcc = true; scene.add(win);
    /* the glazing's middle, a metre out into the open air over Rue King (the flat's own metres: u along the façade 0 to 10.8, v out, the glass at 10.3) */
    const u = 5.4, v = 11.5; WP.set(APTP.ox + u * APTP.cR + v * APTP.sR, APTP.fy + 1.6, APTP.oz - u * APTP.sR + v * APTP.cR); }
  const d = camera.position.distanceTo(WP); win.visible = HW.k > 0.01 && !S.indoor; win.position.copy(WP); win.scale.setScalar(Math.max(6, d * 0.14) * (0.96 + 0.04 * Math.sin(t * 1.3))); const far = clamp((d - 14) / 16, 0, 1); win.material.depthTest = far < 0.5; win.material.opacity = HW.k * (far < 0.5 ? 0.95 : 0.6); }/* (from afar it shines softly over the roofs in between) */

/* ------------------------------------------------ the door: keys, a pause, a sigh, then one prompt */
const css = document.createElement('style'); css.textContent = `#hwask{position:fixed;left:0;right:0;bottom:15vh;z-index:46;text-align:center;pointer-events:none;opacity:0;transition:opacity .9s;font:italic 400 min(6vw,30px)/1.2 var(--ek-serif,Georgia,serif);color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.75),0 2px 18px rgba(10,10,14,.6)}
#hwask.on{opacity:1}#hwask b{font:600 11px/1 var(--mk-caps,'Josefin Sans',sans-serif);letter-spacing:.18em;margin-right:.7em;color:#ffcf8a}#hwask span{margin:0 1.1em;filter:url(#mkink)}
body.pausemenu #hwask{opacity:0}`; document.head.appendChild(css);
const ask = document.createElement('div'); ask.id = 'hwask'; document.body.appendChild(ask);
const jingle = () => { recPlay('keys', { vol: 0.8, wet: 0.12 }); recPlay('keylock', { at: 1.5, vol: 0.7, wet: 0.1 }); };/* (2026-12-26: real keys in a hand, then in the lock) */
let sitWas = false;
function door(dt, open) { const d = A.dog, dy = APT.doorYaw || 0, x = APT.door[0] + Math.sin(dy) * 1.4, z = APT.door[1] + Math.cos(dy) * 1.4, air = !!S.mikoFly;
  const near = Math.hypot(d.pos.x - x, d.pos.z - z) < 7 && d.pos.y - heightAt(x, z) < 6 || air && win && d.pos.distanceTo(WP) < 11, far = Math.hypot(d.pos.x - x, d.pos.z - z) > 12 && !(win && d.pos.distanceTo(WP) < 16);
  if (HW.ph !== 'door') { S.doorAsk = false; ask.classList.remove('on'); if (near && !S.cine) { HW.ph = 'door'; HW.pt = 0; HW.beat = 0; } return; }
  if (far) { S.doorAsk = false; HW.ph = ''; ask.classList.remove('on'); return; }
  const p = HW.pt; HW.pt += dt; const at = v => p < v && HW.pt >= v; duck(0.22, 0.4);/* (held down as long as she's at the door: the street, the music and the radio) */
  if (at(1.2)) jingle(); if (at(6.0)) recPlay('exhale', { vol: 0.8, rate: 0.96, wet: 0.1 });
  if (at(7.2)) { ask.innerHTML = `<span><b>${keyLabel(keyOf('bark'))}</b>Bark</span><span><b>${keyLabel(keyOf('sit'))}</b>Wag</span>`; ask.classList.add('on'); d.happyT = Math.max(d.happyT, 1); sitWas = d.sitReq; S.doorWag = false; }
  if (HW.pt > 7.2 && !HW.opened) { const wag = S.doorWag || d.sitReq !== sitWas; if (d.barkT > 0/* (events.bark is already cleared when the story runs) */ || wag) { HW.opened = true; HW.ot = 0; d.happyT = 5; ask.classList.remove('on'); recPlay('latch', { vol: 0.8, wet: 0.1 }); recPlay('door', { at: 0.25, vol: 0.8, wet: 0.1 }); } }
  S.doorAsk = HW.pt > 7.2 && !HW.opened;/* (main.js: Sit is the wag now, in the air too) */
  if (HW.opened) { const o = HW.ot; HW.ot += dt; if (o < 0.9 && HW.ot >= 0.9) open(); } }

const out = () => { S.homeOn = HW.on; S.homeFair = HW.fair; S.homeHum = HW.hum; AU.hwind = HW.wind; };/* (read by carnival.js, festival.js, gossip.js, audio.js) */
/* each frame (story.js homeward): on = every place found and Miko out in town; open() lets her in */
export function walkHome(dt, on, open) {
  on = (on || HW.forced) && !S.noWalkHome && !S.indoor && !!APT.door; const hold = S.cine || S.menuOpen || document.body.classList.contains('discovering');
  if (!on) { S.doorAsk = false; if (HW.k === 0 && !HW.on) return; HW.on = false; HW.ph = ''; HW.t = 0; HW.k = S.indoor ? 0 : ease(HW.k, 0, 2, dt); if (HW.k < 0.004) HW.k = 0; HW.fair = 1; HW.hum = HW.k; HW.wind = 0; out(); ask.classList.remove('on'); if (rib) rib.visible = rib.visible && HW.k > 0; if (win) win.visible = win.visible && HW.k > 0; if (S.indoor) HW.opened = false; return; }
  HW.on = true; if (hold && HW.t === 0) return;/* (the celebration and the memory first) */
  HW.t += dt; HW.fair = HW.t < 1.1 ? Math.max(0, 1 - HW.t * 3) : HW.t < 1.9 ? 0 : 1 + 0.6 * Math.exp(-(HW.t - 1.9) * 0.8);
  HW.k = ease(HW.k, HW.t > 1.9 ? 1 : 0, 0.9, dt); HW.hum = HW.k; HW.wind = ease(HW.wind, HW.ph === 'door' ? 1 : 0, 1.2, dt);
  out(); ribbonStep(dt, S.time); windowLight(S.time); door(dt, open); }
try { window.__walkhome = HW; } catch (e) {}
