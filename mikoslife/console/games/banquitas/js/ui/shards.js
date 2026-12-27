// Behind the menus: the thirty two pieces of a ball. On the first screen they drift, find each other, close into a ball that spins, and
// burst again. The moment you go somewhere else they burst and hang still, and then nothing here costs anything.
import * as THREE from 'three';
const N = 32, UP = new THREE.Vector3(0, 0, 1), CH = 0.68, SZ = 0.8, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), io = (u) => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }, out = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -9 * Math.max(0, u)));
/** the ball: 12 dark pieces with five sides and 20 light ones with six. Each is written down round its own middle, facing up */
function ball() {
  const g = (1 + Math.sqrt(5)) / 2, V = []; for (const s of [-1, 1]) for (const t of [-1, 1]) V.push([0, s, t * g], [s, t * g, 0], [t * g, 0, s]); const P = V.map((v) => new THREE.Vector3(...v)), near = (a, b) => Math.abs(a.distanceTo(b) - 2) < 0.01, cut = (a, b) => a.clone().lerp(b, 1 / 3), F = [];
  P.forEach((a) => F.push({ n: a.clone().normalize(), p: P.filter((b) => near(a, b)).map((b) => cut(a, b)), dark: 1 })); for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (near(P[i], P[j]) && near(P[j], P[k]) && near(P[i], P[k])) { const T = [P[i], P[j], P[k]], p = []; for (const a of T) for (const b of T) if (a !== b) p.push(cut(a, b)); F.push({ n: P[i].clone().add(P[j]).add(P[k]).normalize(), p, dark: 0 }); }
  const R = F[0].p[0].length(); return F.map((f) => { const q = new THREE.Quaternion().setFromUnitVectors(UP, f.n), qi = q.clone().invert(), p = f.p.map((v) => v.clone().divideScalar(R).applyQuaternion(qi)).sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)); return { n: f.n, q, p, dark: f.dark }; });
}
function piece(f) { // a domed lid with a soft edge, and under it a blue crystal with its point in the middle of the ball
  const pos = [], nor = [], col = [], n = f.p.length, S = 6; const tri = (a, b, c, k, na, nb, nc) => { const m = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(); for (const [v, w] of [[a, na], [b, nb], [c, nc]]) { pos.push(v.x, v.y, v.z - CH); const q = w || m; nor.push(q.x, q.y, q.z); col.push(k); } };
  const lid = f.dark ? 1 : 0, at = (e, t, r, h) => { const a = f.p[e % n], b = f.p[(e + 1) % n]; const v = a.clone().lerp(b, t), z = v.z; v.x *= r; v.y *= r; const l = Math.hypot(v.x, v.y), H = Math.sqrt(Math.max(0, 1 - l * l)); v.z = h === undefined ? H : z * 0 + H * h; return v; };
  const ring = [[0, 1.012], [0.45, 1.012], [0.8, 1.008], [0.9, 1.0], [0.955, 0.982], [0.975, 0.955], [0.975, 0.84]], nn = (v, i) => { const s = v.clone().normalize(), o = new THREE.Vector3(v.x, v.y, 0).normalize(), k = [0, 0, 0.05, 0.3, 0.75, 1, 1][i]; return s.multiplyScalar(1 - k).addScaledVector(o, k).normalize(); };
  for (let e = 0; e < n; e++) for (let s = 0; s < S; s++) for (let i = 1; i < ring.length; i++) { const [r0, h0] = ring[i - 1], [r1, h1] = ring[i], a = at(e, s / S, r0, h0), b = at(e, (s + 1) / S, r0, h0), c = at(e, (s + 1) / S, r1, h1), d = at(e, s / S, r1, h1); if (i > 1) tri(a, c, b, lid, nn(a, i - 1), nn(c, i), nn(b, i - 1)); tri(a, d, c, lid, nn(a, i - 1), nn(d, i), nn(c, i)); }
  const tip = new THREE.Vector3(0, 0, 0.06); for (let e = 0; e < n; e++) { const a = at(e, 0, 0.9, 0.84), b = at(e, 1, 0.9, 0.84), c = at(e, 0, 0.975, 0.84), d = at(e, 1, 0.975, 0.84); tri(a, tip, b, 2); tri(c, a, b, lid); tri(c, b, d, lid); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(col, 1)); return g;
}
const VS = 'attribute float kind; varying float vK; varying vec3 vN, vP; void main() { vK = kind; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FS = `varying float vK; varying vec3 vN, vP; uniform vec3 uFar; void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 e = normalize(cameraPosition - vP); float k = dot(n, normalize(vec3(-0.35, 0.8, 0.55))) * 0.5 + 0.5, r = max(dot(reflect(-e, n), normalize(vec3(-0.45, 0.75, 0.6))), 0.0), f = pow(1.0 - max(dot(n, e), 0.0), 3.0); vec3 c;
  if (vK < 0.5) c = mix(vec3(0.50, 0.57, 0.64), vec3(0.955, 0.965, 0.975), smoothstep(0.12, 0.82, k)) + smoothstep(0.93, 0.965, r) * 0.05; else if (vK < 1.5) c = mix(vec3(0.075, 0.095, 0.125), vec3(0.40, 0.42, 0.46), k * k) + smoothstep(0.955, 0.985, r) * 0.22 + f * 0.12; else c = mix(vec3(0.07, 0.29, 0.70), vec3(0.68, 0.80, 0.98), smoothstep(0.1, 0.95, k)) + pow(r, 18.0) * 0.18 + f * vec3(0.05, 0.08, 0.12);
  float a = clamp((-vP.z - 0.6) / 7.5, 0.0, 0.62); gl_FragColor = vec4(mix(c, uFar, a), 1.0); }`;
export class Shards {
  constructor(renderer, parent) {
    this.r = renderer; this.cv = document.createElement('canvas'); this.cv.className = 'shd'; parent.prepend(this.cv); this.g = this.cv.getContext('2d'); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 60); this.cam.position.set(0, 0, 7.4); const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uFar: { value: new THREE.Vector3(0.90, 0.92, 0.94) } }, side: THREE.DoubleSide, toneMapped: false }); const F = ball(), G = [piece(F.find((f) => f.dark)), piece(F.find((f) => !f.dark))];
    // pieces of one kind share a shape: turned round their own axis until the corners meet
    const ref = [F.find((f) => !f.dark), F.find((f) => f.dark)]; this.p = F.map((f, i) => { const r = ref[f.dark], tw = Math.atan2(f.p[0].y, f.p[0].x) - Math.atan2(r.p[0].y, r.p[0].x), q = f.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, tw)), mesh = new THREE.Mesh(G[f.dark ? 0 : 1], m); mesh.scale.setScalar(SZ); this.scene.add(mesh); return { i, m: mesh, n: f.n, q, a: new THREE.Vector3(), qa: new THREE.Quaternion(), d: new THREE.Vector3(), ax: new THREE.Vector3(), w: 0, late: 0, s: 1 }; });
    this.root = new THREE.Vector3(-0.3, -0.2, 0); this.B = new THREE.Quaternion(); this.tq = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.spin = 0; this.ph = 'drift'; this.t = 0; this.len = 1.6; this.live = false; this.still = true; this.T = 0; this.deal(); for (const p of this.p) { p.a.copy(p.d); p.qa.random(); p.m.position.copy(p.d); p.m.quaternion.copy(p.qa); }
  }
  /** a new place in the air for every piece, spread over the whole picture and never two on one spot */
  deal() { const G = this.spots ||= []; G.length = 0; const asp = this.cam.aspect; for (const p of this.p) { let best = null, bs = -1; for (let k = 0; k < 9; k++) { const z = 1.7 - Math.pow(Math.random(), 0.8) * 7.2, h = (7.4 - z) * 0.268, x = (Math.random() * 2 - 1) * h * asp * 1.02, y = (Math.random() * 2 - 1) * h * 1.02, u = x / h, w = y / h; let s = 9; for (const q of G) s = Math.min(s, Math.hypot(q[0] - u, q[1] - w)); if (z > 0.2 && Math.abs(u) < 0.9) s *= 0.4; if (s > bs) { bs = s; best = [u, w, x, y, z]; } } G.push(best); p.d.set(best[2], best[3], best[4]); p.ax.randomDirection(); p.w = 0.25 + Math.random() * 0.5; p.late = Math.random(); } }
  keep() { for (const p of this.p) { p.a.copy(p.m.position); p.qa.copy(p.m.quaternion); } }
  go(ph, len) { this.keep(); this.ph = ph; this.t = 0; this.len = len; }
  burst(len) { this.deal(); this.go('burst', len); this.hit = 1; }
  /** on: the first screen is up */
  want(on) { if (on === this.live) return; this.live = on; this.still = false; if (on) this.go('drift', 1.5); else this.burst(0.95); }
  tick(dt) {
    if (this.still) return; dt = Math.min(dt, 0.05); this.T += dt; this.t += dt; const t = this.t, ph = this.ph, q = this.tq, v = this.v;
    this.spin += dt * (ph === 'ball' ? 0.9 + 3.2 * Math.pow(t / this.len, 3) : ph === 'fuse' ? 0.9 : 0.4); this.B.setFromEuler(this.eu ||= new THREE.Euler()); this.eu.set(0.35 + 0.12 * Math.sin(this.T * 0.6), this.spin, 0.18); this.B.setFromEuler(this.eu);
    for (const p of this.p) {
      const m = p.m; if (ph === 'drift') { m.quaternion.premultiply(q.setFromAxisAngle(p.ax, p.w * dt)); const s = Math.min(1, t), k = this.T * 0.5 + p.i; m.position.set(p.a.x + Math.sin(k) * 0.1 * s, p.a.y + Math.sin(k * 1.3 + 1) * 0.12 * s, p.a.z); }
      else if (ph === 'burst') { const e = out(t / this.len); m.position.copy(p.a).lerp(p.d, e); m.quaternion.copy(p.qa).premultiply(q.setFromAxisAngle(p.ax, (2.2 + p.w * 5) * e)); }
      else { const e = ph === 'ball' ? 1 : io((t - p.late * 1.1) / (this.len - 1.1)), pop = ph === 'ball' ? 1 - 0.07 * Math.exp(-t * 5) * Math.cos(t * 16) - 0.1 * Math.pow(clamp((t - this.len + 0.42) / 0.42, 0, 1), 2) : 1 + 0.35 * (1 - e); v.copy(p.n).multiplyScalar(CH * SZ * pop).applyQuaternion(this.B); if (ph === 'fuse') { const w = (1 - e) * 1.5, c = Math.cos(w), s = Math.sin(w), x = v.x; v.x = x * c - v.y * s; v.y = x * s + v.y * c; } v.add(this.root); m.position.copy(p.a).lerp(v, e); q.copy(this.B).multiply(p.q); m.quaternion.copy(p.qa).slerp(q, e); }
    }
    if (t >= this.len) { if (ph === 'burst') { if (this.live) this.go('drift', 2.6); else this.still = true; } else if (ph === 'drift') this.go('fuse', 2.7); else if (ph === 'fuse') this.go('ball', 3.4); else this.burst(1.5); }
    this.draw();
  }
  draw() {
    const R = this.r, cv = this.cv, cw = R.domElement.width, ch = R.domElement.height; if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } this.cam.aspect = cw / ch; this.root.x = -0.17 * cw / ch; this.cam.updateProjectionMatrix(); R.setRenderTarget(null); R.setClearColor(0x000000, 0); R.autoClear = true; R.render(this.scene, this.cam); this.g.clearRect(0, 0, cw, ch); this.g.drawImage(R.domElement, 0, 0);
  }
}
