// ============================================================================
//  Fireworks from La Ronde (Île Sainte-Hélène), bursting over the Jacques-Cartier
//  bridge every 10 seconds — seen from far away, heard a moment later.
// ============================================================================
import { THREE, scene, uTime, glowTex, VIBE, Q, OVL, OVU, OV_LENS } from './core.js';

/* THE SHOW'S OWN COLOURS OVER EVERY LOOK (2026-12-06, the owner: "for the coldplay concert colors of lighting and wristbands and fire works and
   confetti, we keep the colors actually visible instead of slapping a filter on it"): a light (sparks, beams, lasers, wristbands, confetti) moves
   out of the scene into core.js OVL, drawn after the look straight onto the screen in its own colours; its material is the same, with three
   lines more: each pixel checked against the scene's depth (a wall or the stage still hides it), set where dog vision's lens puts its spot, and
   a point kept at its size on screen (it was sized for the smaller scene picture). The stage, the crowd and the town stay in the look */
export function toOvl(o) {
  if (o.parent) o.parent.remove(o); OVL.add(o); const m = o.material, pb = m.onBeforeCompile, pt = !!o.isPoints;
  m.onBeforeCompile = (sh, r) => { if (pb) pb.call(m, sh, r); Object.assign(sh.uniforms, { tD: OVU.tD, res: OVU.res, sp: OVU.sp, lens: OVU.lens });
    const end = s => s.lastIndexOf('}'), at = s => s.indexOf('{', s.indexOf('void main')) + 1, vs = sh.vertexShader, fs = sh.fragmentShader;
    sh.vertexShader = OV_LENS + 'uniform vec2 res;\n' + vs.slice(0, end(vs)) + (pt ? 'gl_PointSize*=res.y*sp.y;' : '') + 'if(lens>0.5&&gl_Position.w>0.0){vec2 s=gl_Position.xy/gl_Position.w*0.5+0.5;gl_Position.xy=(lensI(s)*2.0-1.0)*gl_Position.w;}\n' + vs.slice(end(vs));
    sh.fragmentShader = OV_LENS + 'uniform sampler2D tD;uniform vec2 res;\n' + fs.slice(0, at(fs)) + 'if(gl_FragCoord.z>texture2D(tD,lensU(gl_FragCoord.xy/res)).r+0.00002)discard;\n' + fs.slice(at(fs)); };
  m.customProgramCacheKey = () => 'ovl' + (pt ? 1 : 0) + (pb ? pb.toString() : ''); m.needsUpdate = true; return o; }
/* (a light with nothing to draw sits out: OVL is skipped whole when nothing in it is shown) */
export function psOvl(ps) { toOvl(ps.pts); ps.pts.visible = false; const e = ps.end; ps.end = function () { e.call(this); this.pts.visible = this.n > 0; }; return ps; }

import { BRIDGE } from './world.js';
import { sfx, AU } from './audio.js';
import { emit as sigEmit } from './signals.js';/* (2026-12-23, Step 4 signals, the owner: "Everything listens to the same shared signals, so one event ripples through the whole district.") the fireworks' summer Saturdays start and end */

const N = Math.round(7000 * Q.sparks);/* (low: fewer sparks, quality.js) */
const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), base = new Float32Array(N * 3);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
const mat = new THREE.PointsMaterial({ size: 30, map: glowTex, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; toOvl(pts); pts.visible = false;/* (over the look, in its own colours: toOvl) */
let head = 0, timer = 3, queue = [], live = 1, SHOW = -1;/* (live: sparks alive last frame; with none and nothing climbing, the 7000-spark loop and its upload are skipped) */
const shells = [];
const PAL = [[1, 0.78, 0.35], [1, 0.3, 0.25], [1, 1, 0.95], [0.4, 1, 0.55], [0.75, 0.45, 1], [1, 0.55, 0.9], [0.45, 0.8, 1]];
for (let i = 0; i < N; i++) { life[i] = 0; pos[i * 3 + 1] = -9999; }

function spawn(x, y, z, vx, vy, vz, c, t) {
  const i = head; head = (head + 1) % N; live++;
  pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
  base[i * 3] = c[0]; base[i * 3 + 1] = c[1]; base[i * 3 + 2] = c[2]; life[i] = t; max[i] = t;
}
function burst(x, y, z) {
  const c1 = PAL[Math.floor(Math.random() * PAL.length)], c2 = Math.random() < 0.4 ? PAL[Math.floor(Math.random() * PAL.length)] : c1;
  const big = SHOW > 0 ? 1.5 : 1, n = Math.round((160 + Math.floor(Math.random() * 90)) * Q.sparks * big), sp = (135 + Math.random() * 70) * (SHOW > 1 ? 1.25 : 1), ring = Math.random() < 0.25;/* (a show night: fuller bursts, the finale wider) */
  for (let k = 0; k < n; k++) {
    let dx, dy, dz;
    if (ring) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dy = (Math.random() - 0.5) * 0.15; dz = Math.sin(a); }
    else { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u); dx = r * Math.cos(a); dy = u; dz = r * Math.sin(a); }
    const s = sp * (0.85 + Math.random() * 0.3);
    spawn(x, y, z, dx * s, dy * s, dz * s, k % 3 ? c1 : c2, 2.6 + Math.random() * 1.6);
  }
  // (silent: the owner found the distant boom annoying, so the bursts only light the sky)
}
export function updateFireworks(dt) {
  const L = BRIDGE.fw, A = BRIDGE.fwAt;
  if (!L) return;
  timer -= dt;
  if (timer <= 0) {
    /* the real calendar (wow.js, WOW.cal): only on the festival's summer Saturday nights, 22:00 to 22:30, late June to early August, fuller and
       faster, the last minutes a finale; -1 with the calendar off (every 10 s, as before), 0 not tonight */
    const W = window.__mikoWOW, cal = W && W.on && W.cal && W.fwShow ? W.fwShow() : -1; if ((cal > 0) !== (SHOW > 0)) { const a = BRIDGE.fwAt; sigEmit('event', { x: a ? a[0] : undefined, z: a ? a[1] : undefined, id: 'fireworks', on: cal > 0, loud: 1, range: 3000, src: 'fireworks' }); } SHOW = cal;/* (Step 4 signals: the show starts, the show ends) */
    timer = cal > 1 ? 1.8 : cal > 0 ? 4.5 : 10;
    const n = VIBE.day || cal === 0 ? 0 : cal > 1 ? 6 + Math.floor(Math.random() * 5) : cal > 0 ? 4 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * 3);/* (fireworks only at night: the sunny looks launch none) */
    for (let k = 0; k < n; k++) queue.push(k * (0.25 + Math.random() * 0.5));
  }
  for (let q = queue.length - 1; q >= 0; q--) {
    queue[q] -= dt;
    if (queue[q] <= 0) {
      queue.splice(q, 1);
      // aim above the bridge's main span, launched from La Ronde
      // steep, nearly vertical climbs from La Ronde, leaning only a little toward the bridge
      const lx = L[0] + (Math.random() - 0.5) * 60, lz = L[2] + (Math.random() - 0.5) * 60;
      const tx = lx + ((A ? A[0] : L[0]) - lx) * 0.22 + (Math.random() - 0.5) * 110, tz = lz + ((A ? A[1] : L[2]) - lz) * 0.22 + (Math.random() - 0.5) * 110;
      shells.push({ x: lx, y: L[1] + 4, z: lz, tx, tz, ty: 420 + Math.random() * 220, t: 0, T: 3.0 + Math.random() * 0.9 });
    }
  }
  for (let s = shells.length - 1; s >= 0; s--) {
    const sh = shells[s]; sh.t += dt; const k = Math.min(1, sh.t / sh.T), e = 1 - (1 - k) * (1 - k);
    const x = sh.x + (sh.tx - sh.x) * k, y = sh.y + (sh.ty - sh.y) * e, z = sh.z + (sh.tz - sh.z) * k;
    spawn(x, y, z, (Math.random() - 0.5) * 2, -4, (Math.random() - 0.5) * 2, [0.3, 0.22, 0.12], 0.5);
    if (k >= 1) { burst(x, y, z); shells.splice(s, 1); }
  }
  pts.visible = live > 0 || shells.length > 0;
  if (!live && !shells.length) return;
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (life[i] <= 0) continue;
    n++;
    life[i] -= dt;
    const o = i * 3;
    vel[o] *= 1 - dt * 1.1; vel[o + 1] = vel[o + 1] * (1 - dt * 1.1) - 9.8 * dt * 0.8; vel[o + 2] *= 1 - dt * 1.1;
    pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt;
    const f = Math.max(0, life[i] / max[i]), tw = 0.75 + 0.25 * Math.sin((life[i] + i) * 40);
    const a = Math.pow(f, 1.5) * 3.2 * tw;
    col[o] = base[o] * a; col[o + 1] = base[o + 1] * a; col[o + 2] = base[o + 2] * a;
    if (life[i] <= 0) pos[o + 1] = -9999;
  }
  live = n;
  geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
}
