// ============================================================================
//  Bubbles (2026-12-13, the owner, for the quests: "blow bubbles that drift and pop; nearby dogs and kids chase them"). Its pocket key
//  blows a puff of a dozen from the wand; they drift on the wind (core.js WIND), rise and sink a little, shimmer, and pop after a few
//  seconds or when something touches them, Miko included. Who comes: cats bat at them, rats and raccoons run under them, pigeons hop
//  over, and people close by stop to watch (actors.js lookT). One Points draw for all of them.
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE, scene, WIND } from '../core.js';
import { AU, recPlay } from '../audio.js';
import { dog, cats, critters, birds, people } from '../actors.js';

const N = 48, B = [], K = { pts: null, last: 0, puffs: 0 };
const pos = new Float32Array(N * 3), sz = new Float32Array(N), al = new Float32Array(N);
function build() { if (K.pts) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('al', new THREE.BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: 'attribute float sz;attribute float al;varying float vA;varying float vH;uniform float uT;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=sz*900./max(.5,-mv.z);vA=al;vH=fract(position.x*.7+position.y*.3+uT*.15);}',
    fragmentShader: 'varying float vA;varying float vH;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float rim=smoothstep(.62,.95,r)*(1.-smoothstep(.95,1.,r));vec3 c=.6+.4*cos(6.283*(vH+r*.6+vec3(0.,.33,.67)));float hi=smoothstep(.3,0.,length(p-vec2(-.35,.4)));gl_FragColor=vec4(mix(c,vec3(1.),hi),(rim*.75+hi*.8+.05)*vA);}' });
  K.pts = new THREE.Points(g, m); K.pts.frustumCulled = false; K.pts.renderOrder = 5; }
function pop(b) { b.life = 0; const c = AU.ctx; if (!c || !AU.on || Math.random() > 0.5) return; if (recPlay('pop', { vol: 0.035, rate: 1.25, vary: 0.12 })) return;/* (2026-12-21: a real little pop first, BigSoundBank CC0) */ const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1800 + Math.random() * 900, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.04);
  g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g); g.connect(AU.sfx || AU.master || c.destination); o.start(t); o.stop(t + 0.06); }
function blow() { build(); if (!K.pts.parent) scene.add(K.pts); const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw);
  for (let i = 0; i < 12; i++) { if (B.length >= N) B.shift(); const s = 0.05 + Math.random() * 0.07;
    B.push({ x: dog.pos.x + fx * 0.45, y: dog.pos.y + 0.45, z: dog.pos.z + fz * 0.45, vx: fx * (0.6 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.5, vy: 0.15 + Math.random() * 0.35, vz: fz * (0.6 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.5, s, age: -i * 0.05, life: 3 + Math.random() * 4, ph: Math.random() * 6 }); }
  K.puffs++; const c = AU.ctx; if (c && AU.on && AU.noise && !recPlay('blow', { vol: 0.06, vary: 0.05 })) {/* (2026-12-21: a real breath through the wand first, BigSoundBank CC0) */ const t = c.currentTime, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = AU.noise; f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); n.connect(f); f.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(t); n.stop(t + 0.55); }
  loop(); }
function clear() { B.length = 0; if (K.pts && K.pts.parent) scene.remove(K.pts); }
const near = (x, z, r) => { let best = null, bd = r; for (const b of B) { if (b.age < 0) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } } return best; };
function react(dt) {
  for (const c of cats || []) { const g = c.g; if (!g || !g.visible || c.jumpT > 0) continue; const b = near(g.position.x, g.position.z, 7); if (!b) continue; const dx = b.x - g.position.x, dz = b.z - g.position.z, d = Math.hypot(dx, dz);
    g.rotation.y = Math.atan2(dx, dz); c.hissT = 0; if (d > 0.35) { const s = Math.min(d, 1.6 * dt); g.position.x += dx / d * s; g.position.z += dz / d * s; } if (d < 0.4 && b.y - g.position.y < 0.9) pop(b); }/* (it bats them) */
  for (const r of critters || []) { if (!r.g || !r.g.visible || r.state === 'flee') continue; const b = near(r.pos.x, r.pos.z, 6); if (!b) continue; if (r.state !== 'wander' || r.timer < 0.3) { r.state = 'wander'; r.timer = 1.2; } r.target.set(b.x, 0, b.z); }
  for (const p of birds || []) { if (p.kind !== 'pigeon' || p.state !== 'ground' || !p.g || !p.g.visible) continue; const b = near(p.pos.x, p.pos.z, 5); if (!b) continue; p.yaw = Math.atan2(b.x - p.pos.x, b.z - p.pos.z); p.hop = true; p.timer = Math.max(p.timer, 0.5); }
  if (Math.random() < dt * 2) for (const p of people || []) { if (!p.g || !p.g.visible || p.opts.skate) continue; if (Math.hypot(p.pos.x - dog.pos.x, p.pos.z - dog.pos.z) < 7) p.lookT = Math.max(p.lookT || 0, 2.5); }/* (passers-by stop to watch) */ }
let gen = 0; function loop(g = ++gen) { if (g !== gen) return; if (!B.length) { clear(); return; } requestAnimationFrame(() => loop(g)); const now = performance.now(), dt = Math.min(0.05, (now - (K.last || now)) / 1000); K.last = now;
  const wx = WIND.x * 0.35, wz = WIND.z * 0.35; K.pts.material.uniforms.uT.value += dt; let n = 0;
  for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; b.age += dt; if (b.age < 0) continue; if (b.age > b.life || b.life === 0) { if (b.life) pop(b); B.splice(i, 1); continue; }
    b.vx += (wx - b.vx) * dt * 0.8; b.vz += (wz - b.vz) * dt * 0.8; b.vy += (Math.sin(b.age * 1.7 + b.ph) * 0.12 - 0.04 - b.vy * 0.5) * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (Math.hypot(b.x - dog.pos.x, b.z - dog.pos.z) < 0.28 && Math.abs(b.y - dog.pos.y - 0.4) < 0.3 && b.age > 0.6) { pop(b); B.splice(i, 1); continue; } }
  for (const b of B) { if (b.age < 0) continue; pos[n * 3] = b.x; pos[n * 3 + 1] = b.y + Math.sin(b.age * 2.1 + b.ph) * 0.03; pos[n * 3 + 2] = b.z; sz[n] = b.s * Math.min(1, b.age * 6); al[n] = Math.min(1, (b.life - b.age) * 2); n++; }
  const G = K.pts.geometry; G.setDrawRange(0, n); G.attributes.position.needsUpdate = G.attributes.sz.needsUpdate = G.attributes.al.needsUpdate = true; react(dt); }
setInterval(() => { if (B.length && performance.now() - K.last > 400) loop(); }, 400);/* (a stopped frame chain started again) */
register({ id: 'bubbles', name: 'Bubbles', takes: ['mouth', 'paws'],
  icon: '<path d="M26.3 21.9Q27.8 25.2 26.4 28.5Q25.7 32.0 22.6 33.7Q19.6 35.7 16.1 35.1Q12.6 34.2 10.9 31.1Q8.5 28.4 9.1 24.9Q9.4 21.3 12.0 18.9Q14.9 16.7 18.4 17.3Q22.0 17.0 24.4 19.7Q27.0 22.1 27.3 25.7"/><path d="M37.9 16.2Q37.5 18.5 35.5 19.6Q33.8 21.3 31.5 21.1Q29.1 20.9 27.6 19.1Q26.0 17.4 26.2 15.1Q25.9 12.8 27.3 11.0Q28.9 9.2 31.3 9.0Q33.6 8.7 35.3 10.2Q37.4 11.4 38.0 13.6Q38.5 15.9 37.3 17.9"/><path d="M36.6 35.9Q35.6 37.0 34.0 37.0Q32.5 37.1 31.3 36.1Q30.2 35.0 30.1 33.5Q29.8 32.0 30.7 30.8Q31.5 29.4 33.0 29.0Q34.5 28.7 35.8 29.5Q37.2 30.1 37.7 31.6Q38.3 33.0 37.9 34.4Q37.3 35.9 35.8 36.4"/><path d="M13.6 23.4c.8-1.7 2.3-2.8 4.2-3.1"/><path d="M30 13.2c.5-.8 1.3-1.3 2.2-1.4"/>',/* (drawn in ink, 2026-12-14) */
  active: () => B.length > 0, use: () => blow(), stop: () => clear() });
window.__mikoBubbles = Object.assign(K, { B });/* (tests) */
