// What a skill move leaves in the air: a drawn ribbon behind the ball and another behind the foot, and a ring on the grass that opens and goes.
// One colour for every number of stars, all of them for Miko's own. Two draws, and none when nobody is showing off.
import * as THREE from 'three';
export const TIER = [[1, 1, 1], [1, 0.97, 0.86], [0.42, 0.95, 0.66], [0.3, 0.76, 1], [0.78, 0.45, 1], [1, 0.76, 0.16], [1, 0.45, 0.72]];
const BOW = [[1, 0.36, 0.5], [1, 0.72, 0.2], [0.5, 0.95, 0.45], [0.3, 0.78, 1], [0.76, 0.48, 1]], N = 64, S = 4, M = 6, LIFE = 0.62;
const bow = (t) => { const k = ((t % 5) + 5) % 5, i = k | 0, f = k - i, a = BOW[i], b = BOW[(i + 1) % 5]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
const BL = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const dyn = (g, n, k, c) => { const a = new THREE.BufferAttribute(new Float32Array(c * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
export class Flair {
  constructor(scene) {
    this.t = 0; this.n = 0; this.L = Array.from({ length: S }, () => []); const g = this.g = new THREE.BufferGeometry(); this.p = dyn(g, 'position', 3, S * N * 2); this.c = dyn(g, 'aC', 4, S * N * 2); const ix = []; for (let s = 0; s < S; s++) for (let i = 0; i < N - 1; i++) { const a = (s * N + i) * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(ix); const v = new Float32Array(S * N * 2); for (let i = 0; i < v.length; i++) v[i] = i % 2 ? 1 : -1; g.setAttribute('aV', new THREE.BufferAttribute(v, 1));
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...BL, vertexShader: 'attribute vec4 aC; attribute float aV; varying vec4 vC; varying float vV; void main() { vC = aC; vV = aV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec4 vC; varying float vV; void main() { float e = abs(vV), a = vC.a * smoothstep(1.0, 0.9, e); if (a < 0.01) discard; vec3 c = mix(vC.rgb, vec3(1.0, 0.99, 0.95), smoothstep(0.42, 0.1, e) * 0.75); c = mix(c, vC.rgb * 0.24, smoothstep(0.66, 0.8, e) * 0.9); gl_FragColor = vec4(c * a, a * 0.96); }` })); this.m.frustumCulled = false; this.m.renderOrder = 21; this.m.visible = false;
    const q = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); b.rotateX(-Math.PI / 2); q.setAttribute('position', b.attributes.position); q.setIndex(b.index); const at = (n, k) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(M * k), k); x.setUsage(THREE.DynamicDrawUsage); q.setAttribute(n, x); return x; }; this.rp = at('iP', 4); this.rc = at('iC', 4); q.instanceCount = 0; this.q = q; this.R = Array.from({ length: M }, () => ({ l: 0 })); this.ri = 0;
    this.r = new THREE.Mesh(q, new THREE.ShaderMaterial({ ...BL, vertexShader: 'attribute vec4 iP; attribute vec4 iC; varying vec4 vC; varying vec2 vU; void main() { vC = iC; vU = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(iP.x + position.x * iP.w, 0.035, iP.z + position.z * iP.w, 1.0); }',
      fragmentShader: `varying vec4 vC; varying vec2 vU; void main() { float d = length(vU), u = vC.a, w = 0.16 * (1.0 - u) + 0.015, r = 0.66; float ring = smoothstep(w, w * 0.6, abs(d - r)), ink = smoothstep(w + 0.05, w + 0.02, abs(d - r)); float a = atan(vU.y, vU.x) * 12.0 / 6.28318, k = abs(fract(a) - 0.5); float ray = smoothstep(0.17, 0.11, k * (0.6 + d)) * step(0.8, d) * smoothstep(0.98, 0.94, d) * step(0.12, u); float o = max(ink, ray) * (1.0 - u * u); if (o < 0.01) discard; vec3 c = mix(vC.rgb * 0.24, mix(vC.rgb, vec3(1.0), 0.25), max(ring, ray)); gl_FragColor = vec4(c * o, o * 0.94); }` })); this.r.frustumCulled = false; this.r.renderOrder = 3; this.r.visible = false; scene.add(this.r, this.m);
  }
  dispose() { for (const m of [this.m, this.r]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
  clear() { for (const l of this.L) l.length = 0; for (const r of this.R) r.l = 0; }
  /** a point of ribbon s, now. w: how wide */
  add(s, x, y, z, tier, w = 1) { const l = this.L[s], e = l[l.length - 1]; if (e && e.t === this.t) return; const far = e ? Math.hypot(x - e.x, y - e.y, z - e.z) : 0; if (e && far < 0.015 && this.t - e.t < 0.03) return; l.push({ x, y, z, t: this.t, c: tier > 5 ? bow(this.t * 9) : TIER[tier] || TIER[1], w, cut: !e || far > 3 || this.t - e.t > 0.12 }); if (l.length > N) l.shift(); }
  /** a ring on the grass */
  ring(x, z, tier, size = 1.6, life = 0.45) { const r = this.R[this.ri = (this.ri + 1) % M]; r.x = x; r.z = z; r.s = size; r.l = r.l0 = life; r.c = tier > 5 ? bow(this.t * 7) : TIER[tier] || TIER[1]; }
  update(dt, cam) {
    this.t += dt; const P = this.p.array, C = this.c.array, cp = cam.position; let any = false;
    for (let s = 0; s < S; s++) {
      const l = this.L[s]; while (l.length && this.t - l[0].t > LIFE) l.shift(); const n = l.length, far = n ? Math.min(2.1, Math.max(0.6, Math.hypot(cp.x - l[n - 1].x, cp.y, cp.z - l[n - 1].z) * Math.tan(cam.fov * 0.00873) / 6)) : 1; if (n > 1) any = true;
      for (let i = 0; i < N; i++) {
        const o = (s * N + i) * 2, q = l[Math.min(i, n - 1)]; if (n < 2 || i >= n) { const x = n ? q.x : 0, y = n ? q.y : -9, z = n ? q.z : 0; for (const k of [0, 1]) { P[(o + k) * 3] = x; P[(o + k) * 3 + 1] = y; P[(o + k) * 3 + 2] = z; C[(o + k) * 4 + 3] = 0; } continue; }
        const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)], tx = (q.cut ? b.x - q.x : b.cut && b !== q ? q.x - a.x : b.x - a.x), ty = (q.cut ? b.y - q.y : b.cut && b !== q ? q.y - a.y : b.y - a.y), tz = (q.cut ? b.z - q.z : b.cut && b !== q ? q.z - a.z : b.z - a.z), vx = cp.x - q.x, vy = cp.y - q.y, vz = cp.z - q.z; let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const h = Math.hypot(sx, sy, sz) || 1, u = (this.t - q.t) / LIFE, hide = q.cut || (b.cut && b !== q), w = 0.13 * far * q.w * Math.pow(1 - u, 0.75) * Math.min(1, (n - 1 - i) * 0.4 + 0.25) / h * (hide ? 0 : 1); sx *= w; sy *= w; sz *= w;
        for (const k of [0, 1]) { const e = k ? 1 : -1, j = (o + k) * 3, m = (o + k) * 4; P[j] = q.x + sx * e; P[j + 1] = Math.max(0.05, q.y + sy * e); P[j + 2] = q.z + sz * e; C[m] = q.c[0]; C[m + 1] = q.c[1]; C[m + 2] = q.c[2]; C[m + 3] = hide ? 0 : Math.min(1, (1 - u) * 1.7); }
      }
    }
    this.m.visible = any; if (any) this.p.needsUpdate = this.c.needsUpdate = true;
    let n = 0; for (const r of this.R) { if (r.l <= 0 || (r.l -= dt) <= 0) continue; const u = 1 - r.l / r.l0, e = 1 - (1 - u) ** 3, A = this.rp.array, B = this.rc.array; A[n * 4] = r.x; A[n * 4 + 2] = r.z; A[n * 4 + 3] = r.s * (0.25 + 0.75 * e); B[n * 4] = r.c[0]; B[n * 4 + 1] = r.c[1]; B[n * 4 + 2] = r.c[2]; B[n * 4 + 3] = u; n++; }
    this.q.instanceCount = n; this.r.visible = n > 0; if (n) this.rp.needsUpdate = this.rc.needsUpdate = true;
  }
}
