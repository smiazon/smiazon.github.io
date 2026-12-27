// Where a body can stand and how it gets from one place to the next. One metre grid, as many storeys as there are.
import { onRamp, surf } from './solid.js';
import { ARENA } from './layouts.js';

const N = ARENA * 2, R = 0.36;
export function buildNav({ boxes, ramps }) {
  const X = [], Y = [], Z = [], cell = Array.from({ length: N * N }, () => []), solid = boxes.filter((b) => !b.bound), B = Array.from({ length: N * N }, () => []);
  for (const b of solid) for (let i = Math.max(0, Math.floor(b.min.x - 1 + ARENA)); i <= Math.min(N - 1, Math.floor(b.max.x + 1 + ARENA)); i++) for (let k = Math.max(0, Math.floor(b.min.z - 1 + ARENA)); k <= Math.min(N - 1, Math.floor(b.max.z + 1 + ARENA)); k++) B[i * N + k].push(b);
  const at = (x, z) => Math.max(0, Math.min(N - 1, Math.floor(x + ARENA))) * N + Math.max(0, Math.min(N - 1, Math.floor(z + ARENA)));
  const free = (x, y, z, r = R, step = 0.35) => {
    for (const b of B[at(x, z)]) if (b.max.y > y + step && b.min.y < y + 1.75 && x + r > b.min.x && x - r < b.max.x && z + r > b.min.z && z - r < b.max.z) return false;
    for (const q of ramps) if (onRamp(q, x, z) && surf.y > y + 0.4 && (q.thin ? surf.y - q.thin : q.y0) < y + 1.7) return false;
    return Math.abs(x) < ARENA - 0.4 && Math.abs(z) < ARENA - 0.4;
  };
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    const x = i - ARENA + 0.5, z = k - ARENA + 0.5, hs = [0];
    for (const b of B[i * N + k]) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) hs.push(b.max.y);
    for (const q of ramps) if (onRamp(q, x, z) && surf.s < 1.25) hs.push(surf.y);
    hs.sort((a, b) => a - b);
    hs.forEach((y, j) => { if (j && y - hs[j - 1] < 0.05) return; if (free(x, y, z)) { cell[i * N + k].push(X.length); X.push(x); Y.push(y); Z.push(z); } });
  }
  const link = X.map(() => []);
  for (let a = 0; a < X.length; a++) {
    const i = Math.floor(X[a] + ARENA), k = Math.floor(Z[a] + ARENA);
    for (let di = -1; di < 2; di++) for (let dk = -1; dk < 2; dk++) {
      if (!di && !dk || i + di < 0 || k + dk < 0 || i + di >= N || k + dk >= N) continue; const diag = di && dk;
      for (const b of cell[(i + di) * N + k + dk]) {
        const dy = Y[b] - Y[a], mx = (X[a] + X[b]) / 2, mz = (Z[a] + Z[b]) / 2, L = diag ? 1.414 : 1;
        if (Math.abs(dy) <= (diag ? 1.15 : 0.85) && free(mx, Math.max(Y[a], Y[b]) - 0.1, mz, 0.32, 0.5)) { if (Math.abs(dy) > 0.6 && !ramps.some((q) => onRamp(q, mx, mz) && Math.abs(surf.y - (Y[a] + Y[b]) / 2) < 0.4)) { if (diag) continue; link[a].push([b, L + 1.2, dy > 0 ? 1 : 0]); } else link[a].push([b, L + Math.abs(dy) * 0.4, 0]); }
        else if (!diag && dy < 0 && dy > -5 && free(mx, Y[a], mz, 0.3)) link[a].push([b, L + 0.6 - dy * 0.35, 2]);
        else if (!diag && dy > 0 && dy <= 1.5 && free(X[a], Y[b], Z[a], 0.3)) link[a].push([b, L + 2.4, 1]);
      }
    }
  }
  // keep the largest place you can actually get around in, so nobody is born on a chimney
  const back = X.map(() => []); link.forEach((l, a) => l.forEach(([b]) => back[b].push(a)));
  const flood = (from, g) => { const seen = new Uint8Array(X.length), q = [from]; seen[from] = 1; while (q.length) { const a = q.pop(); for (const e of g[a]) { const b = Array.isArray(e) ? e[0] : e; if (!seen[b]) { seen[b] = 1; q.push(b); } } } return seen; };
  let best = null, bn = 0; for (let t = 0; t < 14; t++) { const s = Math.floor(X.length * (t + 0.5) / 14), f = flood(s, link), r = flood(s, back); let n = 0; for (let a = 0; a < X.length; a++) if (f[a] && r[a]) n++; else f[a] = 0; if (n > bn) { bn = n; best = f; } }
  const ok = best || new Uint8Array(X.length).fill(1), good = []; for (let a = 0; a < X.length; a++) if (ok[a]) good.push(a);
  const near = (x, y, z, reach = 3) => { let bb = -1, bd = 1e9; const i = Math.floor(x + ARENA), k = Math.floor(z + ARENA); for (let r = 0; r <= reach; r++) { for (let di = -r; di <= r; di++) for (let dk = -r; dk <= r; dk++) { if (Math.max(Math.abs(di), Math.abs(dk)) !== r || i + di < 0 || k + dk < 0 || i + di >= N || k + dk >= N) continue; for (const a of cell[(i + di) * N + k + dk]) { if (!ok[a]) continue; const d = Math.hypot(X[a] - x, Z[a] - z) + Math.abs(Y[a] - y) * 2.2; if (d < bd) { bd = d; bb = a; } } } if (bb >= 0 && bd < r + 0.8) break; } return bb; };
  // a star, on arrays that are reused
  const G = new Float32Array(X.length), F = new Float32Array(X.length), P = new Int32Array(X.length), S = new Uint32Array(X.length), K = new Uint8Array(X.length); let run = 0; const heap = [];
  const up = (i) => { while (i > 0) { const p = (i - 1) >> 1; if (F[heap[p]] <= F[heap[i]]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, down = (i) => { for (;;) { let m = i; const l = i * 2 + 1, r = l + 1; if (l < heap.length && F[heap[l]] < F[heap[m]]) m = l; if (r < heap.length && F[heap[r]] < F[heap[m]]) m = r; if (m === i) return; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } };
  const path = (a, b, jitter = 0) => {
    if (a < 0 || b < 0) return null; run++; heap.length = 0; G[a] = 0; F[a] = 0; P[a] = -1; S[a] = run; heap.push(a); let n = 0; const H = (c) => Math.hypot(X[c] - X[b], Z[c] - Z[b]) + Math.abs(Y[c] - Y[b]) * 0.4;
    while (heap.length && n++ < 5200) {
      const c = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; down(0); }
      if (c === b) { const out = []; let q = c; while (q >= 0) { out.push([q, K[q]]); q = P[q]; } return out.reverse(); }
      for (const [d, w, k] of link[c]) { const g = G[c] + w + (jitter ? ((d * 7919) % 97) / 97 * jitter : 0); if (S[d] !== run || g < G[d] - 1e-4) { const nu = S[d] !== run; S[d] = run; G[d] = g; F[d] = g + H(d); P[d] = c; K[d] = k; if (nu || !heap.includes(d)) { heap.push(d); up(heap.length - 1); } else up(heap.indexOf(d)); } }
    }
    return null;
  };
  return { X, Y, Z, link, good, near, path, free, get size() { return good.length; } };
}
