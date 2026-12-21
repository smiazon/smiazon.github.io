// ============================================================================
//  The lantern (2026-12-14, the owner: "change the tool of the laser pointer or also the bubbles, they're useless, find better tools").
//  It takes the bubble wand's place (Sol's gift, the night monster's quest; a save that had the bubbles has this). A small brass lantern
//  carried by its bail, swinging from her mouth as she trots (tools/held.js). G lights it, G again puts it out.
//  Lit: the glass glows warm, a soft halo round it, a pool of warm light on the ground about her that follows her (strong at night, faint by
//  day: dark alleys and the quays at night become places to walk), and in that pool the scent marks only a lantern shows: faint paw
//  prints on the ground leading off toward the nearest place not found yet (explore.js nearestUnfound), as the sniff does, without
//  stopping. At night two or three moths come to it. No real light (a light added to the scene recompiles every lit material): the pool
//  is a ground decal, the halo a sprite; five draws, only while lit.
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, groundAt } from '../core.js';
import { AU, recPlay } from '../audio.js';
import { dog } from '../actors.js';
import { TOD } from '../daytime.js';
import { nearestUnfound } from '../explore.js';
import { SPEC, Hd, onFrame, pulse } from './held.js';

const L = { on: false, k: 0, glass: null, halo: null, pool: null, marks: null, moths: null, t: 0, mt: 0, tgt: null, w: new THREE.Vector3(), n: 12 };
const tex = (fn, s = 128) => { const c = document.createElement('canvas'); c.width = c.height = s; fn(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const radial = (stops) => tex((q, s) => { const g = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); stops.forEach(([o, c]) => g.addColorStop(o, c)); q.fillStyle = g; q.fillRect(0, 0, s, s); });
/* the glass and its glow, on the held model (built with it) */
SPEC.lantern.extra = m => { const gm = new THREE.MeshBasicMaterial({ color: 0x6a5a40, transparent: true, opacity: 0.55, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12), gm); glass.position.y = -0.072; glass.userData.noFig = true; m.add(glass); L.glass = glass;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, 'rgba(255,214,150,0.9)'], [0.25, 'rgba(255,170,90,0.35)'], [1, 'rgba(255,140,60,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.position.y = -0.072; halo.scale.setScalar(0.0001); halo.userData.noFig = true; halo.renderOrder = 6; m.add(halo); L.halo = halo; };
function build() { if (L.pool) return;
  const pm = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,200,130,0.85)'], [0.35, 'rgba(255,170,100,0.38)'], [0.75, 'rgba(240,140,80,0.08)'], [1, 'rgba(240,140,80,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: 0 });
  L.pool = new THREE.Mesh(new THREE.CircleGeometry(2.8, 40).rotateX(-Math.PI / 2), pm); L.pool.renderOrder = 4; L.pool.userData.noFig = true;
  const paw = tex((q, s) => { q.fillStyle = '#fff'; q.filter = 'blur(2px)'; const e = (x, y, rx, ry) => { q.beginPath(); q.ellipse(x * s, y * s, rx * s, ry * s, 0, 0, Math.PI * 2); q.fill(); };
    e(0.5, 0.62, 0.17, 0.14); e(0.3, 0.38, 0.065, 0.085); e(0.43, 0.28, 0.065, 0.085); e(0.57, 0.28, 0.065, 0.085); e(0.7, 0.38, 0.065, 0.085); }, 64);
  const mm = new THREE.MeshBasicMaterial({ map: paw, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, color: 0xffffff });
  L.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.19, 0.19).rotateX(-Math.PI / 2), mm, L.n); L.marks.renderOrder = 5; L.marks.frustumCulled = false; L.marks.userData.noFig = true;
  for (let i = 0; i < L.n; i++) L.marks.setColorAt(i, new THREE.Color(0, 0, 0));
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(15), 3));
  L.moths = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0xfff2dc, size: 0.022, transparent: true, opacity: 0.85, depthWrite: false })); L.moths.frustumCulled = false; L.moths.userData.noFig = true; }

// ---------------------------------------------------------------- sound: the flame taking (a soft breath of air, the glass door's tick), the puff out
function flame(on) { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; if (recPlay(on ? 'lighter' : 'blow', { vol: on ? 0.08 : 0.05, rate: on ? 1 : 1.1, vary: 0.04 })) return;/* (2026-12-21: real first, BigSoundBank CC0: a lighter's flame taking, a breath blowing it out) */ const t = c.currentTime, out = AU.sfx || AU.master || c.destination, n = c.createBufferSource(); n.buffer = AU.noise;
  const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 0.7; b.frequency.setValueAtTime(on ? 1800 : 900, t); b.frequency.exponentialRampToValueAtTime(on ? 700 : 400, t + 0.35); const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2200;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(on ? 0.05 : 0.035, t + (on ? 0.03 : 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); n.connect(b); b.connect(l); l.connect(g); g.connect(out); n.start(t, Math.random() * 2); n.stop(t + 0.5);
  const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = on ? 2400 : 1900; og.gain.setValueAtTime(0.0001, t + 0.02); og.gain.linearRampToValueAtTime(0.012, t + 0.024); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.08); o.connect(og); og.connect(out); o.start(t + 0.02); o.stop(t + 0.1); }

function light(v) { if (v === L.on) return; L.on = v; pulse('lantern', 0.5); flame(v); if (v) { build(); scene.add(L.pool, L.marks, L.moths); L.mt = 0; } }
const _p = new THREE.Vector3(), _o = new THREE.Object3D(), _c = new THREE.Color();
onFrame((dt, t) => { L.k += ((L.on ? 1 : 0) - L.k) * Math.min(1, dt * (L.on ? 5 : 3)); if (L.k < 0.003 && !L.on) { L.k = 0; if (L.pool && L.pool.parent) scene.remove(L.pool, L.marks, L.moths); if (L.halo) L.halo.scale.setScalar(0.0001); if (L.glass) L.glass.material.color.setHex(0x6a5a40); return; }
  L.t += dt; const fl = 0.92 + 0.05 * Math.sin(t * 13.1) + 0.03 * Math.sin(t * 29.7 + 1.3), dark = Math.max(0.15, TOD.lampK || 0, S.indoor ? 0.6 : 0), k = L.k * fl;
  const shown = Hd.key === 'lantern' && Hd.m && Hd.m.visible; if (L.glass) { L.glass.material.color.setRGB(0.42 + 0.58 * k, 0.36 + 0.44 * k, 0.25 + 0.17 * k); L.halo.scale.setScalar(0.0001 + 0.34 * k * (0.6 + 0.4 * dark)); }
  if (!shown || !L.pool) { if (L.pool) L.pool.visible = L.marks.visible = L.moths.visible = false; return; }
  L.pool.visible = L.marks.visible = true; L.halo.updateWorldMatrix(true, false); L.halo.getWorldPosition(L.w);
  const gy = groundAt(L.w.x, L.w.z, L.w.y + 0.05, 0.05); L.pool.position.set(L.w.x, gy + 0.035, L.w.z); L.pool.material.opacity = k * (0.18 + 0.62 * dark); L.pool.scale.setScalar(0.8 + 0.2 * Math.min(1, (L.w.y - gy) / 0.4));
  // the scent marks: toward the nearest place not found, seen only in the light
  if ((L.mt -= dt) <= 0) { L.mt = 0.5; L.tgt = S.indoor ? null : nearestUnfound(dog.pos.x, dog.pos.z); }
  const T = L.tgt; let n = 0; if (T && T.d > 3) { const dx = T.x - dog.pos.x, dz = T.z - dog.pos.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, yaw = Math.atan2(ux, uz);
    const s0 = Math.floor((dog.pos.x * ux + dog.pos.z * uz) / 0.5) * 0.5;/* (pinned to the ground, not to her: they stay put as she walks over them) */
    for (let i = 0; i < L.n; i++) { const along = s0 + 0.6 + i * 0.5 - (dog.pos.x * ux + dog.pos.z * uz), side = (Math.round((s0 + i * 0.5) / 0.5) & 1 ? 1 : -1) * 0.09;
      if (along > d - 1) break; const x = dog.pos.x + ux * along + uz * side, z = dog.pos.z + uz * along - ux * side, y = groundAt(x, z, dog.pos.y + 0.6, 0.05) + 0.03;
      const r = Math.hypot(x - L.w.x, z - L.w.z), a = Math.max(0, 1 - r / (2.5 * L.pool.scale.x)) * k * (0.35 + 0.65 * dark) * Math.min(1, along / 0.8);
      _o.position.set(x, y, z); _o.rotation.set(0, yaw, 0); _o.updateMatrix(); L.marks.setMatrixAt(n, _o.matrix); L.marks.setColorAt(n, _c.setRGB(0.8 * a, 1.35 * a, 1.2 * a)); n++; } }/* (sea-glass green: not the lantern's own colour) */
  L.marks.count = n; L.marks.instanceMatrix.needsUpdate = true; if (L.marks.instanceColor) L.marks.instanceColor.needsUpdate = true;
  // moths, at night
  L.moths.visible = dark > 0.5 && !S.indoor; if (L.moths.visible) { const a = L.moths.geometry.attributes.position; for (let i = 0; i < 5; i++) { const ph = t * (1.7 + i * 0.37) + i * 2.1, r = 0.09 + 0.05 * Math.sin(t * 2.3 + i);
      a.setXYZ(i, L.w.x + Math.cos(ph) * r, L.w.y + 0.02 + Math.sin(ph * 1.6 + i) * 0.05, L.w.z + Math.sin(ph) * r); } a.needsUpdate = true; } });
register({ id: 'lantern', name: 'Lantern', takes: ['mouth'],
  icon: '<path d="M19 12.6c0-3 2.2-5.1 5-5.1s5 2.1 5 5.1"/><path d="M16.6 17.4h14.9l-2.3-4.5H18.8l-2.4 4.7"/><path d="M18.1 17.6c-.3 5.5.2 11 0 16.6M29.9 17.6c.3 5.5-.2 11 0 16.6"/><path d="M15.6 34.2h16.9v3.1H15.5v-3.3"/><path d="M24 22.2c-2 2.4-2.1 5-.1 6.6 2-1.6 2.1-4.2.1-6.6z" fill="currentColor" fill-opacity=".3"/>',/* (drawn in ink, 2026-12-14) */
  active: () => L.on, use: () => light(!L.on), stop: () => light(false) });
window.__mikoLantern = L;/* (tests) */
