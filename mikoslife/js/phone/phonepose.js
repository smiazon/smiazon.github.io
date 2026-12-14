// ============================================================================
//  Miko using the smiphone (2026-12-14, the owner: "make the animation of miko using it"). While the phone is up she sits up with it held
//  between her front paws, head bowed to it (the same sit and paws-up as the radio's, actors.js dog.phoneWant), a small paw tap on each key
//  or touch, an ear twitch at each of its sounds. It blends in and out with dog.radio (eased there); walking is untouched (she only sits
//  when still). The phone itself: a dark slab with a lit screen, made the first time, two small meshes, hidden when not in use.
//    PP.tap (a key or a touch: phone.js), PP.ear (a sound: phone.js blip, gamekit.js sfx)      phonePose(dog, D, dt, t): actors.js, after poseMiko
// ============================================================================
import { THREE, S } from '../core.js';

export const PP = { tap: 0, side: 0, ear: 0, eside: 0, k: 0 };
try { window.__mikoPhonePose = PP; } catch (e) { }
export function tap() { PP.tap = 1; PP.side ^= 1; }

let held = null;
function make(D) { const knee = D.legs && D.legs[0] && D.legs[0].knee; if (!knee) return null;
  const g = new THREE.Group(); g.position.set(-0.026, -0.15, 0.022); g.userData.sc = 1.25; knee.add(g);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.068, 0.006), new THREE.MeshLambertMaterial({ color: 0x1b1b22, emissive: 0x060608 }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.031, 0.058), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.62, 0.95) }));
  scr.position.z = 0.0032; g.add(body, scr);  g.traverse(o => { o.userData.noFig = true; }); g.visible = false; held = { g, scr }; return held; }

export function phonePose(dog, D, dt, t) {
  dog.phoneWant = !!S.phone;/* (read by actors.js next frame: the sit, the paws up, the head bowed) */
  const k = dog.phoneWant ? dog.radio || 0 : 0; PP.k = k;
  if (!held) { if (!dog.phoneWant) return; if (!make(D)) return; }
  const g = held.g; g.visible = k > 0.25; if (!g.visible) { PP.tap = PP.ear = 0; return; }
  if (D.radioHeld) g.quaternion.copy(D.radioHeld.quaternion);/* (turned as the radio is: its face to her) */
  g.scale.setScalar(g.userData.sc * Math.min(1, Math.max(0.01, (k - 0.25) / 0.5)));
  // a paw tap: one forepaw flicks down and back, the other the next time (the phone rides on the first leg's knee: the paw joint only)
  if (PP.tap > 0) { PP.tap = Math.max(0, PP.tap - dt / 0.16); const L = D.legs[PP.side ? 1 : 0], a = Math.sin(Math.PI * (1 - PP.tap)) * 0.6 * k; if (L) { L.paw.rotation.x += a; L.ank.rotation.x += a * 0.4; } }
  // an ear twitch at a sound: one flap flicks up and settles
  if (PP.ear > 0) { if (PP.ear === 1) PP.eside ^= 1; PP.ear = Math.max(0, PP.ear - dt / 0.3); const e = D.ears && D.ears[PP.eside]; const f = e && e.userData.flap; if (f) { const a = Math.sin(Math.PI * (1 - PP.ear)) * k; f.rotation.x += 0.35 * a; f.rotation.z += 0.2 * a * e.userData.s; } }
  // the screen glows a little brighter as she taps
  held.scr.material.color.setRGB(1.25 + PP.tap * 0.3, 0.62 + PP.tap * 0.2, 0.95 + PP.tap * 0.2);
}
