/* THE WARM CORNER BEHIND THE FAIR (2026-12-25, the owner's story brief: "carnival generators ... and stray-dog huddles offer brief comfort surges against
   the river wind"). An old towed generator behind the popcorn stand, its cables running off to the stalls, a blanket somebody left; from dusk to morning,
   and all day in the cold, three strays and a cat asleep against its warm side. Near them the wind lets go (heat.js HEAT.add). They open an eye for Miko;
   a bark gets one of them up. Built by fairmore.js's keep-out (WARM.at), drawn within 90 m. S.noWarm: off. window.__warm for tests */
import { THREE, S, VIBE, scene, camera, addObb, addLight, TERR } from './core.js';
import * as A from './actors.js';
import { AU, recBuf } from './audio.js';
import { WARMAT } from './fairplan.js';
import { Body, seeded, PEOPLE } from './people.js';
import { HEAT } from './heat.js';
import { TOD } from './daytime.js';
import { rods } from './aerial.js';
export const WARM = { at: WARMAT, ok: false, k: 0, dogs: [], hum: null };
const [GX, GZ] = WARM.at, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let G = null, y0 = 0, t = 0;
export function buildWarm(heightAt) { if (G || S.noWarm) return; y0 = heightAt(GX, GZ); G = new THREE.Group(); G.name = 'fairgenerator'; G.position.set(GX, y0, GZ);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.2, ...o }), box = (x, y, z, w, h, d) => [[x, y, z], [x, y + h, z], w, d];
  /* the housing, its frame, the louvres on both long sides, the control door with its dials, the exhaust with a flap, two wheels, the tow bar on its jack */
  G.add(rods([box(0, 0.42, 0, 2.5, 1.12, 1.15), box(0, 1.54, 0, 2.56, 0.07, 1.21)], M(0xe0a32c)));
  const K = [box(0, 0.32, 0, 2.6, 0.1, 1.2), box(0.86, 0.78, 0.585, 0.56, 0.62, 0.03), [[-0.95, 1.6, -0.2], [-0.95, 2.25, -0.2], 0.1], [[-0.95, 2.25, -0.2], [-1.12, 2.34, -0.2], 0.12, 0.13], [[-1.25, 0.38, 0], [-2.15, 0.42, 0], 0.09], [[-2.1, 0, 0], [-2.1, 0.62, 0], 0.07]];
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) K.push([[-1.05, 0.62 + i * 0.12, s * 0.58], [0.42, 0.62 + i * 0.12, s * 0.58], 0.05, 0.035]); G.add(rods(K, M(0x26282b)));
  const wh = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 18).rotateX(Math.PI / 2), wm = M(0x17181a, { roughness: 0.9, metalness: 0 }); for (const s of [-1, 1]) { const w = new THREE.Mesh(wh, wm); w.position.set(0.35, 0.3, s * 0.68); w.castShadow = true; G.add(w); }
  G.add(rods([box(0.74, 1.12, 0.605, 0.14, 0.14, 0.02), box(0.95, 1.12, 0.605, 0.14, 0.14, 0.02), box(0.85, 0.9, 0.605, 0.3, 0.08, 0.02)], new THREE.MeshStandardMaterial({ color: 0xf6e7bd, emissive: 0xffc36a, emissiveIntensity: 0.9 })));
  G.add(rods([box(1.75, 0, -0.15, 0.5, 0.78, 0.5)], M(0x2f5f8a)), rods([box(-0.15, 0.012, 1.32, 2.3, 0.035, 1.25), box(-0.55, 0.04, 1.2, 1.1, 0.03, 0.8)], M(0x6e3a3c, { metalness: 0, roughness: 1 })));
  /* the cables: along the grass to the backs of the two stalls and the ride */
  const cab = M(0x141414, { roughness: 0.85, metalness: 0 }); for (const [ex, ez, sag] of [[-3.4, -2.2, 0.5], [3.6, -2.0, -0.6], [2.6, 4.6, 0.8]]) { const P = []; for (let i = 0; i <= 10; i++) { const u = i / 10, x = 1.1 + (ex - 1.1) * u, z = -0.55 + (ez + 0.55) * u + Math.sin(u * Math.PI * 2) * sag; P.push(new THREE.Vector3(x, (i ? heightAt(GX + x, GZ + z) - y0 + 0.03 : 0.5), z)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 28, 0.028, 5), cab); m.receiveShadow = true; G.add(m); }
  scene.add(G); G.updateMatrixWorld(true); const an = TERR.anchor; TERR.anchor = 0;/* (heights here are already the real ground's) */ addObb(GX, GZ, 1.3, 0.62, 0, y0 + 1.6, y0 - 1); addObb(GX + 1.75, GZ - 0.15, 0.25, 0.25, 0, y0 + 0.78, y0 - 1);
  try { WARM.light = addLight(GX + 0.2, y0 + 1.25, GZ + 1.3, 0xffa45a, 5, 6.5); } catch (e) {} TERR.anchor = an;
  HEAT.add(GX, GZ + 1.1, 2.7);
  /* who sleeps here: kit, offset, heading, size, coat, belly, the cat on top where it's warmest */
  for (const [kit, x, y, z, yaw, s, c, b, seed] of [['dogF', -0.78, 0.07, 1.25, 1.75, 1, 0x6b4a32, 0xc9a883, 11], ['dogP', 0.02, 0.07, 1.42, -1.2, 0.95, 0xc8b49a, 0xf2e8d8, 29], ['dogLow', 0.62, 0.07, 1.12, 2.5, 1, 0x3a3634, 0xb9a58c, 47], ['cat', 0.4, 1.61, 0.1, 0.5, 1, 0xd08a48, 0xf3e6d2, 63]])
    WARM.dogs.push({ b: new Body(seeded(seed), { kit, scarf: false, s, look: { a: [0, 0, c], b: [b, 0, 0] } }), kit, x, y, z, yaw, up: 0, ph: seed });
  WARM.ok = true; }
export function warmTick(dt, open) { if (!WARM.ok) return; t += dt; const cx = camera.position.x, cz = camera.position.z, dc = Math.hypot(cx - GX, cz - GZ), p = A.dog.pos, cold = S.weather === 'snow' || VIBE.wx === 'snow' || VIBE.wx === 'winter' || (S.rainAmt || 0) > 0.05, home = cold || TOD.h > 19.5 || TOD.h < 8;
  G.visible = dc < 95; const dm = Math.hypot(p.x - GX, p.z - GZ - 1.1), show = home && dc < 90 && !S.indoor && S.npcs !== false && !S.cine; WARM.k = show ? 1 : 0;
  if (A.dog.barkT > 0 && dm < 9) WARM.dogs.forEach((d, i) => { if (d.kit !== 'cat') d.up = Math.max(d.up, 6 + i * 1.7); });
  for (const d of WARM.dogs) { if (!show) { d.b.hide(); continue; } if (!d.b.ready) continue; d.up = Math.max(0, d.up - dt);
    const eye = dm < 3.2 && Math.sin(t * 0.7 + d.ph) > 0.2, br = 1 + Math.sin(t * 1.5 + d.ph) * 0.012; d.b.mood = d.up ? 'happy' : eye ? 'love' : 'asleep'; d.b.play(d.up > 1 ? 'sit' : d.kit === 'cat' ? 'loaf' : 'curl', dt); const s0 = d.s0 || (d.s0 = d.b.s); d.b.s = s0 * br; d.b.show(GX + d.x, y0 + d.y, GZ + d.z, d.yaw, dc); }
  if (show && dc < 30) A.shadowAt(GX - 0.1, y0 + 0.05, GZ + 1.3, 2, 1, 0);
  /* its engine: a low recorded hum, only while the fair runs and someone is near */
  const v = AU.on && AU.ctx && dc < 16 && !S.indoor ? (1 - dc / 16) ** 1.6 * 0.8 : 0;
  if (v && !WARM.hum) { const b = recBuf('fridgehum'); if (b) { const s = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = b.duration - 0.06; s.playbackRate.value = 0.62; g.gain.value = 0; s.connect(g); g.connect(AU.sfx); s.start(); WARM.hum = { s, g }; } }
  if (WARM.hum && Math.abs(v - (WARM.hv || 0)) > 0.01) { WARM.hv = v; WARM.hum.g.gain.setTargetAtTime(v * AU.vol.sfx, AU.ctx.currentTime, 0.3); } if (WARM.hum && !v) { const h = WARM.hum; WARM.hum = null; WARM.hv = 0; h.g.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.2); h.s.stop(AU.ctx.currentTime + 1); } }
try { window.__warm = WARM; } catch (e) {}
