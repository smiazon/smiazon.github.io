// Fire from the barrel, drawn in ink: four pictures held for a twentieth of a second each, whatever the frame rate.
// Seen from behind the gun it is a burst, seen from the side it is a tongue along the barrel.
import * as THREE from 'three';

const C = 256, FR = 4, ROWS = 6, HOLD = 0.052, V3 = THREE.Vector3;
const INK = '#0c0a12', RED = '#e8371e', OR = '#ff8a1f', YE = '#ffd23a', HOT = '#fffbe6', SM = ['#c9c4d4', '#8e889c'];
let tex = null;

function sheet() {
  if (tex) return tex; const cv = document.createElement('canvas'); cv.width = C * FR; cv.height = C * ROWS; const x = cv.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round';
  let s = 7; const R = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffff) / 0xffff); };
  // a closed flame edge: tips and valleys, every side bent the same way so it seems to turn
  const edge = (P, k, bend, cx, cy) => { x.beginPath(); const at = (q) => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]; const n = P.length; let a = at(P[0]); x.moveTo(...a); for (let i = 1; i <= n; i++) { const b = at(P[i % n]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1]; x.quadraticCurveTo(mx - dy * bend, my + dx * bend, ...b); a = b; } x.closePath(); };
  const layers = (P, bend, cx, cy, ks) => { edge(P, 1, bend, cx, cy); x.strokeStyle = INK; x.lineWidth = 13; x.stroke(); for (const [k, col] of ks) { edge(P, k, bend, cx, cy); x.fillStyle = col; x.fill(); } };
  const star = (cx, cy, n, r0, r1, turn, side = 0) => { const P = []; for (let i = 0; i < n * 2; i++) { const a = turn + i / (n * 2) * Math.PI * 2, tip = i % 2 === 0; let r = tip ? r1 * R(0.72, 1) : r0 * R(0.8, 1.15); if (tip && side) r *= 0.66 + side * Math.pow(Math.abs(Math.cos(a)), 3); P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; };
  const puff = (cx, cy, r) => { x.beginPath(); const n = 6, t = R(0, 6); for (let i = 0; i < n; i++) { const a = t + i / n * 6.283, q = r * R(0.42, 0.6); x.moveTo(cx + Math.cos(a) * r * 0.55 + q, cy + Math.sin(a) * r * 0.55); x.arc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, q, 0, 6.283); } x.strokeStyle = INK; x.lineWidth = 11; x.stroke(); x.fillStyle = SM[0]; x.fill(); x.save(); x.clip(); x.fillStyle = SM[1]; x.beginPath(); x.arc(cx + r * 0.35, cy + r * 0.45, r * 0.85, 0, 6.283); x.fill(); x.restore(); };
  const lick = (cx, cy, a, l, w, hot = true) => { const c = Math.cos(a), q = Math.sin(a), p = (u, v) => [cx + c * u - q * v, cy + q * u + c * v]; for (const [k, col] of [[0, INK], [1, RED], [0.72, OR], ...(hot ? [[0.42, YE]] : [])]) { const L = l * (k || 1), W = w * (k || 1); x.beginPath(); x.moveTo(...p(L, 0)); x.quadraticCurveTo(...p(L * 0.35, W * 1.15), ...p(-L * 0.18, W * 0.5)); x.quadraticCurveTo(...p(-L * 0.42, 0), ...p(-L * 0.18, -W * 0.5)); x.quadraticCurveTo(...p(L * 0.3, -W * 0.9), ...p(L, 0)); x.closePath(); if (!k) { x.strokeStyle = INK; x.lineWidth = 11; x.stroke(); } else { x.fillStyle = col; x.fill(); } } };
  const cell = (r, f, fn) => { x.save(); x.beginPath(); x.rect(f * C, r * C, C, C); x.clip(); x.translate(f * C, r * C); fn(); x.restore(); };
  for (let v = 0; v < 3; v++) { const side = [0.42, 0, 0.34][v], n = [8, 10, 7][v], t = R(0, 6);
    cell(v, 0, () => { layers(star(128, 128, n, 34, 92, t, side), 0.05, 128, 128, [[1, RED], [0.84, OR], [0.62, YE], [0.4, HOT]]); });
    cell(v, 1, () => { layers(star(128, 128, n + 1, 46, 112, t + 0.3, side), 0.12, 128, 128, [[1, RED], [0.86, OR], [0.6, YE], [0.3, HOT]]); for (let i = 0; i < 5; i++) { const a = R(0, 6.28), r = R(96, 112); lick(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, a, R(9, 14), 6, false); } });
    cell(v, 2, () => { const m = n - 1; for (let i = 0; i < 3; i++) puff(128 + R(-34, 34), 128 + R(-30, 30), R(17, 26)); for (let i = 0; i < m; i++) { const a = t + 0.55 + i / m * 6.283 + R(-0.12, 0.12), r = R(56, 72) * (side ? 0.8 + 0.3 * Math.abs(Math.cos(a)) : 1); lick(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, a + 0.25, R(26, 42), R(13, 19), i % 2 === 0); } });
    cell(v, 3, () => { for (let i = 0; i < 4; i++) { const a = t + i * 1.5, r = R(22, 44); puff(128 + Math.cos(a) * r, 108 + Math.sin(a) * r * 0.8, R(9, 17)); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(0, 0.9), r = R(66, 96); lick(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, a, R(7, 11), 5, false); } });
    // the same from the side: the barrel ends at the left edge, in the middle. A bunch of tongues with one ink line round them all
    const bunch = (L) => { for (const [k, col] of [[0, INK], [1, RED], [0.76, OR], [0.52, YE], [0.27, HOT]]) for (const [a, l, w, h] of L) { if (k && k < 0.5 && !h) continue; const c = Math.cos(a), q = Math.sin(a), g = k || 1, at = (u, y) => [10 + c * u - q * y, 128 + q * u + c * y], E = l * (k && k < 1 ? k * 0.98 : 1), W = w * g; x.beginPath(); x.moveTo(...at(0, -W * 0.34)); x.bezierCurveTo(...at(E * 0.22, -W * 1.1), ...at(E * 0.55, -W * 0.95), ...at(E, 0)); x.bezierCurveTo(...at(E * 0.62, W * 0.55), ...at(E * 0.3, W * 1.15), ...at(0, W * 0.34)); x.closePath(); if (!k) { x.strokeStyle = INK; x.lineWidth = 13; x.stroke(); } else { x.fillStyle = col; x.fill(); } } };
    cell(v + 3, 0, () => bunch([[-0.52, 74, 17, 0], [0.5, 80, 17, 0], [R(-0.05, 0.05), 150, 34, 1]]));
    cell(v + 3, 1, () => { bunch([[-0.62, 96, 19, 0], [0.6, 102, 19, 0], [-0.27, 158, 24, 1], [0.25, 166, 25, 1], [R(-0.04, 0.04), 232, 36, 1]]); for (let i = 0; i < 3; i++) lick(R(150, 228), 128 + (i % 2 ? 1 : -1) * R(48, 78), (i % 2 ? 0.5 : -0.5), R(9, 14), 6, false); });
    cell(v + 3, 2, () => { puff(34, 128, 20); for (let i = 0; i < 5; i++) lick(70 + i * 34, 128 + R(-24, 24) * (1 + i * 0.2), R(-0.3, 0.3), R(22, 34) - i * 2, R(11, 16), i < 2); });
    cell(v + 3, 3, () => { for (let i = 0; i < 6; i++) puff(26 + i * 32, 122 + R(-20, 14), R(8, 16)); });
  }
  tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}
const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: sheet() }, f: { value: new THREE.Vector2() }, lift: { value: o.lift || 1.12 } }, depthTest: o.depth !== false,
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 f; uniform float lift; void main(){ vec4 c = texture2D(t, vec2((f.x + v.x) / ${FR}., 1. - (f.y + 1. - v.y) / ${ROWS}.)); if (c.a < .5) discard; float hot = smoothstep(.35, 1., c.r); gl_FragColor = vec4(c.rgb * mix(1., lift, hot), 1.); }` });

// in your hands: drawn over the gun, facing you
export function handFlash(scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), null); m.visible = false; m.renderOrder = 6; m.frustumCulled = false; scene.add(m); let t = 9, row = 0;
  return { mesh: m, fire(k = 1) { m.material = m.material && m.material.uniforms ? m.material : mat({ depth: false }); t = 0; let r = row; while (r === row) r = (Math.random() * 3) | 0; row = r; m.scale.setScalar(0.62 * k * (0.9 + Math.random() * 0.2)); m.scale.x *= Math.random() < 0.5 ? -1 : 1; m.rotation.z = (Math.random() - 0.5) * 0.5; },
    step(dt, shown) { if (t > HOLD * FR) { m.visible = false; return false; } m.material.uniforms.f.value.set(Math.min(FR - 1, (t / HOLD) | 0), row); t += dt; m.visible = !!shown; return m.visible; } };
}
// out in the yard: everybody else's
export function yardFlash(scene, n = 10) {
  const g = new THREE.Group(); g.name = 'fire'; scene.add(g); const geo = new THREE.PlaneGeometry(1, 1), along = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), L = []; let i = 0; const X = new V3(), Y = new V3(), Z = new V3(), M = new THREE.Matrix4();
  const make = () => { const a = new THREE.Mesh(along, mat({ lift: 1.3 })), b = new THREE.Mesh(geo, mat({ lift: 1.3 })); for (const q of [a, b]) { q.visible = false; q.frustumCulled = false; q.matrixAutoUpdate = false; g.add(q); } return { a, b, t: 9, p: new V3(), d: new V3(), k: 1, row: 0, roll: 0 }; };
  return { group: g, fire(p, d, k = 1) { const o = L[i % n] || (L[i % n] = make()); i++; o.t = 0; o.p.copy(p); o.d.copy(d).normalize(); o.k = k * (0.9 + Math.random() * 0.25); o.row = (Math.random() * 3) | 0; o.roll = Math.random() < 0.5 ? -1 : 1; },
    step(dt, eye) { for (const o of L) { if (o.t > HOLD * FR) { o.a.visible = o.b.visible = false; continue; } const f = Math.min(FR - 1, (o.t / HOLD) | 0); o.t += dt; o.a.material.uniforms.f.value.set(f, o.row + 3); o.b.material.uniforms.f.value.set(f, o.row);
      Z.subVectors(eye, o.p); const far = Z.length(), s = o.k * Math.min(2.4, 0.95 + far * 0.018); Z.normalize(); const face = Math.abs(Z.dot(o.d)); X.copy(o.d); Y.crossVectors(Z, X); if (Y.lengthSq() < 1e-4) Y.set(0, 1, 0); Y.normalize(); Z.crossVectors(X, Y); M.makeBasis(X.clone().multiplyScalar(s), Y.clone().multiplyScalar(s * 0.9 * o.roll), Z); o.a.matrix.copy(M).setPosition(o.p); o.a.visible = face < 0.94;
      Z.subVectors(eye, o.p).normalize(); X.set(Z.z, 0, -Z.x).normalize(); Y.crossVectors(Z, X); const q = s * (0.35 + 0.55 * face); M.makeBasis(X.clone().multiplyScalar(q * o.roll), Y.clone().multiplyScalar(q), Z); o.b.matrix.copy(M).setPosition(X.copy(o.p).addScaledVector(Z, 0.05)); o.b.visible = face > 0.35; } },
    get busy() { return L.some((o) => o.t <= HOLD * FR); } };
}
export const _sheet = () => sheet().image;
