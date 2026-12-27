// LIMITLESS — the endless band, the console's own mark: a ribbon with half a twist, so it has one side and one edge.
// It hangs over the water on the menus, floats over the clouds in the screensaver and stands on a shelf in the trophy room.
// `open` 0 is the closed band; at 1 it has unrolled into a straight strip lying flat.
// `crown` rounds the two faces a little in how they catch the light (their shape stays flat), which is what polished metal wants.
import * as THREE from 'three';

/** Fills (or refills) a geometry with the band. The closed band is centred on the origin and faces +z. */
export function bandGeometry({ R = 1, width = 0.62, thick = 0.07, open = 0, wave = 0.13, crown = 0, segments = 200, into = null } = {}) {
  const CAP = 5, prof = []; // cross-section: two flat faces joined by round edges; [across, up, nAcross, nUp, edge, side]
  const a = width / 2 - thick / 2, b = thick / 2;
  for (const sd of [1, -1]) {
    const lean = Math.sin(crown * 0.5), rise = Math.cos(crown * 0.5);
    prof.push([-a * sd * 0.5, b * sd, -sd * lean, sd * rise, 0, -sd], [a * sd * 0.5, b * sd, sd * lean, sd * rise, 0, sd]);
    for (let i = 0; i <= CAP; i++) { // the round edge on the +a side, then on the -a side
      const t = Math.PI / 2 - (i / CAP) * Math.PI, c = Math.cos(t), s = Math.sin(t), u = t * (1 - crown / (Math.PI / 2));
      prof.push([sd * (a + b * c), sd * b * s, sd * Math.cos(u), sd * Math.sin(u), Math.pow(Math.max(0, c), 0.7), sd]);
    }
  }
  const M = prof.length, N = segments, count = (N + 1) * (M + 1);
  const fresh = !into || into.attributes.position.count !== count;
  const geo = into || new THREE.BufferGeometry();
  if (fresh) {
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    geo.setAttribute('run', new THREE.BufferAttribute(new Float32Array(count * 2), 2)); // x: how far round the single edge, y: how much this point belongs to it
    const idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j, q = p + M + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
    geo.setIndex(idx);
  }
  const P = geo.attributes.position.array, Q = geo.attributes.normal.array, U = geo.attributes.uv.array, E = geo.attributes.run.array;
  const k = 1 - open, T = new THREE.Vector3(), n = new THREE.Vector3(), B = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const s = (i / N) * Math.PI * 2 - Math.PI, ks = k * s;
    const px = k > 1e-4 ? Math.sin(ks) / k : s, py = (k > 1e-4 ? (1 - Math.cos(ks)) / k : 0) - k, pz = wave * k * Math.sin(2 * s);
    T.set(Math.cos(ks), Math.sin(ks), 2 * wave * k * Math.cos(2 * s)).normalize();
    n.set(-Math.sin(ks), Math.cos(ks), 0); B.crossVectors(T, n).normalize(); n.crossVectors(B, T);
    const th = Math.PI / 2 + (s / 2) * k, ct = Math.cos(th), st = Math.sin(th);
    w.copy(n).multiplyScalar(ct).addScaledVector(B, st); up.copy(n).multiplyScalar(st).addScaledVector(B, -ct);
    for (let j = 0; j <= M; j++) {
      const c = prof[j % M], v = i * (M + 1) + j;
      P[v * 3] = (px + (w.x * c[0] + up.x * c[1])) * R; P[v * 3 + 1] = (py + (w.y * c[0] + up.y * c[1])) * R; P[v * 3 + 2] = (pz + (w.z * c[0] + up.z * c[1])) * R;
      Q[v * 3] = w.x * c[2] + up.x * c[3]; Q[v * 3 + 1] = w.y * c[2] + up.y * c[3]; Q[v * 3 + 2] = w.z * c[2] + up.z * c[3];
      U[v * 2] = i / N; U[v * 2 + 1] = c[0] / width + 0.5;
      E[v * 2] = (i / N + (c[5] > 0 ? 0 : 1)) / 2; E[v * 2 + 1] = c[4];
    }
  }
  geo.userData.rim = { N, row: M + 1, plus: 4, minus: 4 + CAP + 3 }; // where the middle of the edge is in the vertex list, on either side
  for (const name of ['position', 'normal', 'uv', 'run']) geo.attributes[name].needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

/** The band as a flat line drawing, for the tab icon and small marks. */
export const bandSvg = (color = 'currentColor') => `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 9.2C6 4.6 18 4.6 19.8 9.2c1.7 4.6-3.4 9.6-7.8 9.6S2.5 13.8 4.2 9.2Z"/><path d="M8.3 10.7c1.3-2 6.1-2 7.4 0 1.1 2-1.5 4.3-3.7 4.3s-4.8-2.3-3.7-4.3Z"/><path d="M4.2 9.2l4.1 1.5M19.8 9.2l-4.1 1.5"/></svg>`;
