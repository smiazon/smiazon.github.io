// ============================================================================
//  STEPS ON WATER (2026-12-27, the owner: "stepping on water causes ripples or things like that depending on the movement even from npcs")
//  While the ground is wet every foot that comes down leaves rings: small and quick on the wet stone, wide and slow in a puddle (the same
//  puddles the wet picture draws, core.js wetMat: its noise is worked out again here). A walk makes small ones, a run wide ones with drops
//  thrown forward, a landing the widest. Miko, the people, the dogs, the horses; the ducks and gulls on the river leave theirs behind them.
//  One instanced draw, only while there are rings to show.
// ============================================================================
import { THREE, scene, camera, S, WET_U } from './core.js';
import { Q } from './quality.js';
import { FSET } from './chars2d.js';
import { maskAt, surfaceAt, waterYAt, M } from './world.js';
import { dog, spawn } from './actors.js';

const N = Q.low ? 60 : 180, REACH = Q.low ? 16 : 30, fr = Math.fround, fl = Math.floor;
export const RIP = { on: true, n: 0, made: 0, force: null, mesh: null };

/* the puddles as the shader has them (single precision, or the noise comes out another) */
const fract = v => fr(v - fl(v));
function h21(x, y) { let a = fract(fr(x * fr(443.897))), b = fract(fr(y * fr(441.423))); const d = fr(fr(a * fr(b + fr(19.19))) + fr(b * fr(a + fr(19.19)))); a = fr(a + d); b = fr(b + d); return fract(fr(fr(a + b) * a)); }
function vn(x, y) { const i = fl(x), j = fl(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = h21(i, j), b = h21(i + 1, j), c = h21(i, j + 1), d = h21(i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function puddleAt(x, z, wet = WET_U.value) { const pn = vn(x * 0.3, z * 0.3) * 0.6 + vn(x * 1.1 + 7, z * 1.1 + 7) * 0.4; return ss(0.66 - 0.1 * wet, 0.72 - 0.1 * wet, pn) * ss(0.35, 0.8, wet); }

let mesh = null, A = null, B = null, head = 0; const R = [];
function build() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); B = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP', A); g.setAttribute('aT', B); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uD: { value: 1 } },
    vertexShader: 'attribute vec4 aP;attribute vec2 aT;varying vec2 vQ;varying vec2 vT;void main(){vQ=position.xz;vT=aT;gl_Position=projectionMatrix*modelViewMatrix*vec4(aP.xyz+position*aP.w,1.0);}',
    /* two rings, the second a little behind the first, thinning as they widen; the light side of each ring toward the far shore, the dark one near */
    fragmentShader: 'uniform float uD;varying vec2 vQ;varying vec2 vT;float ring(float r,float at,float w){float a=(r-at)/w;return exp(-a*a);}void main(){float r=length(vQ);if(r>1.0)discard;float t=vT.x,e=1.0-(1.0-t)*(1.0-t),px=fwidth(r),w=max(0.05*(1.25-t),px*1.1);' +
      'float a=ring(r,e*0.94,w)+0.6*ring(r,e*0.58,w)*step(0.12,t)+0.35*ring(r,e*0.3,w)*step(0.3,t);float d=ring(r,e*0.94-w*2.0,w*1.3)*smoothstep(0.08,0.35,t);float k=(1.0-t)*(1.0-t*0.3)*vT.y;float al=clamp((a+d*0.5)*k*1.5,0.0,1.0);if(al<0.004)discard;gl_FragColor=vec4(mix(vec3(0.12,0.16,0.2),vec3(0.86,0.92,0.97)*uD,a/(a+d*0.6+1e-3)),al*0.9);}' });
  mesh = RIP.mesh = new THREE.Mesh(g, m); mesh.name = 'step-ripples'; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 2; mesh.matrixAutoUpdate = false; mesh.userData = { noTiny: true, noOcc: true, noSun: true, freeAll: false }; scene.add(mesh);
  for (let i = 0; i < N; i++) R.push({ x: 0, y: 0, z: 0, s: 0, t: 1, life: 1, k: 0 }); }

/* a ring at a place: s how wide it grows (metres), k how strong */
export function ripple(x, y, z, s, k = 0.7, life = 0.85 + s * 1.1) { if (!mesh) build(); const q = R[head]; head = (head + 1) % N; q.x = x; q.y = y; q.z = z; q.s = s; q.k = k; q.t = 0; q.life = life; RIP.made++; }
function drops(x, y, z, vx, vz, n, up) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.2 + Math.random() * 0.5; spawn({ type: 'splashp', x, y: y + 0.02, z, vx: vx * 0.35 + Math.cos(a) * r, vy: up * (0.6 + Math.random() * 0.6), vz: vz * 0.35 + Math.sin(a) * r, life: 0.42, t: 0, g: y }); } }
/* a foot down at (x,z), the body moving at v; size: how heavy it is (a person 1, a dog 0.5) */
export function step(x, y, z, vx, vz, size = 1, near = 9) {
  const wet = RIP.force ?? WET_U.value; if (wet < 0.3) return false; const sf = surfaceAt(x, z); if (sf !== 'hard' && sf !== 'stone' && sf !== 'wood') return false;
  const v = Math.hypot(vx, vz), p = sf === 'wood' ? 0 : puddleAt(x, z, wet), run = ss(1.8, 4.5, v), w = size * (0.27 + 0.24 * run + p * (0.3 + 0.45 * run)); ripple(x, y + 0.012, z, w, (0.5 + 0.4 * p + 0.15 * run) * ss(0.3, 0.6, wet));
  if (near < 14 && (p > 0.4 && v > 0.9 || run > 0.5)) drops(x, y, z, vx, vz, Math.round((1 + 5 * run + 2 * p) * size), 0.55 + 0.9 * run); return true; }

const LAST = new WeakMap(); let gr = true, vy = 0, air = 0, mx = 0, mz = 0, md = 0, ms = 1;
export function updateRipplesOf(dt) { if (!RIP.on) return; const cx = camera.position.x, cz = camera.position.z, wet = RIP.force ?? WET_U.value;
  if (dt > 0 && !S.indoor && !S.fly) {
    /* Miko: a ring every step (her pairs of paws), a wide one when she lands */
    const p = dog.pos, vx = (p.x - mx) / dt, vz = (p.z - mz) / dt, v = Math.hypot(vx, vz); mx = p.x; mz = p.z;
    if (wet >= 0.3 && !dog.ride && v < 30) { if (dog.grounded) { if (!gr && air > 0.12) { const pu = puddleAt(p.x, p.z, wet), w = 0.45 + Math.min(1, -vy * 0.08) * 0.5 + pu * 0.4; if (surfaceAt(p.x, p.z) !== 'soil') { ripple(p.x, p.y + 0.012, p.z, w, 0.85); ripple(p.x, p.y + 0.012, p.z, w * 0.6, 0.6); drops(p.x, p.y, p.z, vx, vz, 10, 1.4); } } air = 0;
        md += v * dt; const st = v < 1.9 ? 0.26 : v < 5.2 ? 0.45 : 0.8; if (md > st) { md = 0; ms = -ms; const l = v || 1, ox = vz / l * 0.07 * ms, oz = -vx / l * 0.07 * ms, f = ms > 0 ? 0.24 : -0.2; step(p.x + ox + vx / l * f, p.y, p.z + oz + vz / l * f, vx, vz, 0.55, 0); } }
      else { air += dt; vy = dog.vy; } gr = dog.grounded; }
    /* everyone else in reach, by the way they cover: a step each stride and a half's half */
    const F = FSET; if (F) { const P = F.A.iP.array; for (let i = 0; i < F.n; i++) { const b = F.own[i]; if (!b || b.slot !== i) continue; const o = i * 4, x = P[o], y = P[o + 1], z = P[o + 2], dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz; if (d2 > REACH * REACH) continue;
      let q = LAST.get(b); if (!q) { q = { x, z, d: 0, s: 1, w: Math.random() }; LAST.set(b, q); continue; } const ux = (x - q.x) / dt, uz = (z - q.z) / dt, v = Math.hypot(ux, uz); q.x = x; q.z = z; if (v > 14) { q.d = 0; continue; }
      const K = b.h && b.h.kit; if (!K) continue;
      if (maskAt(x, z) === M.WATER) { const wy = waterYAt(x, z); if (y - wy > -0.3 && y - wy < 0.12) { q.w -= dt * (0.35 + Math.min(2.2, v * 3)); if (q.w < 0) { q.w = 1; ripple(x, wy + 0.03, z, 0.35 + Math.min(0.6, v * 0.8), 0.5, 1.6); } } continue; }/* (afloat: slow rings, closer together the faster it paddles) */
      if (wet < 0.3 || v < 0.15) continue; q.d += v * dt; const h = P[o + 3], st = K.human ? (v < 2.1 ? 0.56 : 0.95) * h : (K.stride || 0.5) * 0.5; if (q.d < st) continue; q.d = 0; q.s = -q.s; const l = v || 1, sd = K.human ? 0.09 : 0.06; step(x + uz / l * sd * q.s, y, z - ux / l * sd * q.s, ux, uz, K.human ? 1 : Math.min(1.3, 0.35 + st * 0.6), Math.sqrt(d2)); } } }
  if (!mesh) return; let n = 0; const a = A.array, c = B.array; for (const q of R) { if (q.t >= 1) continue; q.t += dt / q.life; if (q.t >= 1) continue; const o = n * 4; a[o] = q.x; a[o + 1] = q.y; a[o + 2] = q.z; a[o + 3] = q.s; c[n * 2] = q.t; c[n * 2 + 1] = q.k; n++; }
  RIP.n = n; mesh.visible = n > 0 && !S.indoor; mesh.geometry.instanceCount = n; if (n) { mesh.material.uniforms.uD.value = 0.45 + 0.55 * (S.dayK ?? 1); for (const t of [A, B]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * t.itemSize); t.needsUpdate = true; } } }
