// NIGHTLINE: everything small that never moves (trees, stairs, railings, roofs, landmarks) is poured into a few big meshes,
// one per patch of city, painted per corner. One shader, one draw a patch, and patches far away or behind you are skipped.
import * as THREE from 'three';
import { COMMON } from './shaders.js';
import { LIT } from './ground.js';

const M = new THREE.Matrix4(), NM = new THREE.Matrix3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
/** a shape ready to be stamped: parts are [geometry, colour, glow] */
export function proto(parts) {
  let nv = 0, ni = 0; const gs = parts.map(([g, c, k = 0]) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals(); C.set(c); return [g, C.r, C.g, C.b, k]; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 4), idx = new Uint32Array(ni); let v = 0, i = 0;
  for (const [g, r, gg, b, k] of gs) { const p = g.attributes.position, n = g.attributes.normal, x = g.index; for (let q = 0; q < p.count; q++) { pos.set([p.getX(q), p.getY(q), p.getZ(q)], (v + q) * 3); nor.set([n.getX(q), n.getY(q), n.getZ(q)], (v + q) * 3); col.set([r, gg, b, k], (v + q) * 4); } const c = x ? x.count : p.count; for (let q = 0; q < c; q++) idx[i + q] = v + (x ? x.getX(q) : q); v += p.count; i += c; }
  return { pos, nor, col, idx, nv, ni };
}
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const cyl = (a, b, h, n = 8, x = 0, y = 0, z = 0, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open).translate(x, y, z);
export const cone = (r, h, n = 7, x = 0, y = 0, z = 0) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
/** a bar from a to b */
export function bar(a, b, t = 0.2) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), g = new THREE.BoxGeometry(t, l, t); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l))); return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); }
/** a rounded lump, not quite even */
export function lump(r, x, y, z, sy = 0.85, seed = 1, det = 1) { const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), f = 0.9 + 0.17 * Math.sin(a * 3.1 / r + seed) * Math.cos(b * 2.7 / r + seed * 2.3) + 0.07 * Math.sin(c * 5 / r + seed); p.setXYZ(i, a * f, b * f * sy, c * f); } g.computeVertexNormals(); return g.translate(x, y, z); }

export class Baker {
  constructor(cell = 260, rel = false) { this.cell = cell; this.rel = rel; this.map = new Map(); this.n = 0; }
  put(pr, x, y, z, yaw = 0, s = 1, tint = 1, sy = s, sz = s) { const k = Math.floor(x / this.cell) * 1000 + Math.floor(z / this.cell); let l = this.map.get(k); if (!l) this.map.set(k, (l = { nv: 0, ni: 0, a: [] })); l.nv += pr.nv; l.ni += pr.ni; l.a.push([pr, x, y, z, yaw, s, sy, sz, tint]); this.n++; }
  build(group, mat, far = 620) { const it = this.work(group, mat, far); let r; while (!(r = it.next()).done); return r.value; }
  *work(group, mat, far = 620) {
    this.meshes = [];
    for (const l of this.map.values()) { yield;
      const pos = new Float32Array(l.nv * 3), nor = new Int8Array(l.nv * 4), col = new Uint8Array(l.nv * 4), idx = new Uint32Array(l.ni), gy = this.rel ? new Float32Array(l.nv) : null; let v = 0, i = 0;
      for (const [p, x, y, z, yaw, s, sy, sz, t] of l.a) {
        const c = Math.cos(yaw), w = Math.sin(yaw), tr = Array.isArray(t) ? t : null, tk = tr ? 1 : t; if (gy) gy.fill(y, v, v + p.nv);
        for (let q = 0; q < p.nv; q++) { const a = p.pos[q * 3] * s, b = p.pos[q * 3 + 1] * sy, d = p.pos[q * 3 + 2] * sz, o = (v + q) * 3, e = (v + q) * 4; pos[o] = x + a * c + d * w; pos[o + 1] = y + b; pos[o + 2] = z - a * w + d * c; const n = p.nor[q * 3], m = p.nor[q * 3 + 2]; nor[e] = (n * c + m * w) * 127; nor[e + 1] = p.nor[q * 3 + 1] * 127; nor[e + 2] = (-n * w + m * c) * 127; const g = p.col[q * 4 + 3]; for (let h = 0; h < 3; h++) col[e + h] = Math.min(255, Math.sqrt(Math.min(1, p.col[q * 4 + h] * (tr ? tr[h] : tk))) * 255); col[e + 3] = Math.min(255, g * 25); }
        for (let q = 0; q < p.ni; q++) idx[i + q] = p.idx[q] + v; v += p.nv; i += p.ni;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); if (gy) g.setAttribute('aG', new THREE.BufferAttribute(gy, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData.far = far; group.add(m); this.meshes.push(m); l.a = null;
    }
    this.map = null; return this.meshes;
  }
}
/** rel: heights count from the ground the thing stands on, and a glow of 10.2 means leaves */
export const propMaterial = (U, rel = false) => new THREE.ShaderMaterial({ name: rel ? 'NightlinePortProps' : 'NightlineProps', side: THREE.DoubleSide, uniforms: U, defines: rel ? { REL: 1 } : {},
  vertexShader: /* glsl */`attribute vec4 aCol; varying vec3 vW, vN; varying vec4 vC; varying float vH;
    #ifdef REL
    attribute float aG; varying float vG;
    #endif
    uniform vec4 uHead[8]; uniform float uHeadI[8];
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal.xyz; vC = vec4(aCol.rgb * aCol.rgb, aCol.a * 10.2);
      float h = 0.0; for (int i = 0; i < 4; i++) { if (uHeadI[i] <= 0.0) continue; vec2 v = w.xz - uHead[i].xy, d = uHead[i].zw; float a = dot(v, d), l = length(v - d * a); h += smoothstep(a * 0.4 + 2.0, a * 0.1, l) * smoothstep(65.0, 6.0, a) * step(1.0, a) * uHeadI[i]; } 
      #ifdef REL
      vG = w.y - aG; vH = min(h, 1.5) * smoothstep(5.0, 0.5, vG);
      #else
      vH = min(h, 1.5) * smoothstep(5.0, 0.5, w.y);
      #endif
     
      gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`varying vec3 vW, vN; varying vec4 vC; varying float vH; uniform vec3 uFogColor, uSky;
    #ifdef REL
    varying float vG;
    #define HH vG
    #else
    #define HH vW.y
    #endif
    uniform float uFogDensity; uniform vec4 uSiren;
    ${COMMON} ${LIT}
    void main(){ float gl = vC.a, dq = length(cameraPosition - vW); vec3 n = normalize(vN), tint = vC.rgb;
      #ifdef REL
      if (vC.a > 10.0) { // leaves: small clumps, ragged where the crown ends, darker inside
        gl = 0.0; vec2 q = vW.xz + vec2(vW.y * 0.83, -vW.y * 0.71); float a = vnoise(q * 1.9), b = vnoise(vW.zy * 5.3 + vW.x * 3.1), c = vnoise(vec2(vW.x * 9.0 + vW.y * 4.0, vW.z * 9.0 - vW.y * 7.0)), f = abs(dot(n, normalize(cameraPosition - vW))), nr = smoothstep(90.0, 20.0, dq);
        float m = a * 0.5 + mix(0.5, b, 0.4 + 0.6 * nr) * 0.32 + mix(0.5, c, nr) * 0.18; if (dq < 160.0 && f < 0.55 && m < 0.66 - f * 0.75) discard;
        tint *= m < 0.4 ? 0.42 : m < 0.52 ? 0.78 : m < 0.62 ? 1.08 : 1.5; tint *= 0.62 + 0.38 * smoothstep(3.2, 6.6, vG); n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.55)); }
      #endif
      if (!gl_FrontFacing) n = -n; vec3 l = uSky * (0.9 + 0.7 * n.y) + lampAt(vW.xz + n.xz * 1.5) * exp(-max(HH - 5.0, 0.0) / 6.0) * (0.42 + 0.3 * abs(n.x) + 0.3 * n.y) + vec3(0.85, 0.9, 1.0) * vH * 1.1;
      if (uSiren.w > 0.0) { float sd = length(vW.xz - uSiren.xy); l += mix(vec3(0.1, 0.25, 2.2), vec3(2.2, 0.12, 0.08), uSiren.z) * exp(-sd * sd / 260.0) * uSiren.w * 0.5; }
      vec3 c = tint * l + tint * gl; gl_FragColor = vec4(applyFog(c, dq, uFogColor, uFogDensity), 1.0); }` });
