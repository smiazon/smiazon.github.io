// ============================================================================
//  Habitat's rules, apart from the picture (no three.js here, so they can be checked alone). A site is a small grid, W wide (x),
//  D deep (z) and H storeys high. A box covers two cells side by side (along x, or along z when turned) and drops onto whatever is
//  under it, so every box rests on the ground or on another box. A box is happy when:
//   - sun: from at least one of its two cells, the line one cell up and one cell towards the sun, again and again, meets no box;
//   - garden: it has a terrace of its own, a free cell beside it at its own storey, open above and resting on a roof (or the lawn on
//     the ground). Two boxes never share one terrace (a matching).
// ============================================================================
export const LEVELS = [
  { W: 4, D: 2, H: 3, N: 3, sun: [0, -1], day: 150 },
  { W: 4, D: 3, H: 3, N: 4, sun: [-1, 0], day: 160 },
  { W: 5, D: 2, H: 3, N: 5, sun: [0, -1], day: 170 },
  { W: 5, D: 3, H: 4, N: 7, sun: [1, 0], day: 200 },
  { W: 6, D: 3, H: 4, N: 9, sun: [0, -1], day: 240 },
];
export function site(L) { const { W, D, H } = L, occ = new Int8Array(W * D * H).fill(-1), boxes = [];
  const id = (x, y, z) => (y * D + z) * W + x, inG = (x, z) => x >= 0 && z >= 0 && x < W && z < D;
  const at = (x, y, z) => (inG(x, z) && y >= 0 && y < H ? occ[id(x, y, z)] : -1);
  const foot = (x, z, rot) => (rot ? [[x, z], [x, z + 1]] : [[x, z], [x + 1, z]]);
  const fits = (x, z, rot) => foot(x, z, rot).every(([a, b]) => inG(a, b));
  // the storey a box would rest on (or -1: off the site or over the crane's reach)
  function drop(x, z, rot) { if (!fits(x, z, rot)) return -1; let y = 0; for (const [a, b] of foot(x, z, rot)) for (let k = H - 1; k >= 0; k--) if (occ[id(a, k, b)] >= 0) { y = Math.max(y, k + 1); break; } return y < H ? y : -1; }
  function place(x, z, rot) { const y = drop(x, z, rot); if (y < 0) return null; const b = { x, z, rot, y, i: boxes.length }; for (const [a, c] of foot(x, z, rot)) occ[id(a, y, c)] = b.i; boxes.push(b); return b; }
  function undo() { const b = boxes.pop(); if (!b) return null; for (const [a, c] of foot(b.x, b.z, b.rot)) occ[id(a, b.y, c)] = -1; return b; }
  function clear() { occ.fill(-1); boxes.length = 0; }
  const cells = b => foot(b.x, b.z, b.rot);
  function sunlit(b) { const [dx, dz] = L.sun; for (const [a, c] of cells(b)) { let ok = true; for (let k = 1; b.y + k < H; k++) if (at(a + dx * k, b.y + k, c + dz * k) >= 0) { ok = false; break; } if (ok) return true; } return false; }
  // the terraces a box could have: [x, z] cells at its storey
  function terr(b) { const out = [], seen = new Set(), own = cells(b);
    for (const [a, c] of own) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, nz = c + dz; if (!inG(nx, nz) || own.some(([p, q]) => p === nx && q === nz)) continue;
      const k = nz * W + nx; if (seen.has(k)) continue; seen.add(k);
      if (at(nx, b.y, nz) >= 0 || at(nx, b.y + 1, nz) >= 0) continue; if (b.y > 0 && at(nx, b.y - 1, nz) < 0) continue; out.push(b.y * W * D + k); } return out; }
  // who gets which terrace: a maximum matching (Kuhn), so the answer never depends on the order boxes were placed in
  function solve() { const n = boxes.length, T = boxes.map(terr), owner = new Map(), mt = new Array(n).fill(-1), sun = boxes.map(sunlit);
    const tryB = (i, vis) => { for (const t of T[i]) { if (vis.has(t)) continue; vis.add(t); const o = owner.get(t); if (o === undefined || tryB(o, vis)) { owner.set(t, i); mt[i] = t; return true; } } return false; };
    for (let i = 0; i < n; i++) tryB(i, new Set());
    let ok = 0; const happy = boxes.map((b, i) => { const h = sun[i] && mt[i] >= 0; if (h) ok++; return h; });
    return { sun, garden: mt.map(t => (t < 0 ? null : { y: (t / (W * D)) | 0, x: t % W, z: ((t % (W * D)) / W) | 0 })), happy, ok, won: n === L.N && ok === n }; }
  return { L, W, D, H, occ, boxes, at, drop, place, undo, clear, cells, sunlit, terr, solve, fits }; }
