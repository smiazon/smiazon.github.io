// The crooked half of the Walled City. The letters in map_walled.js give floors, stairs, holes and straight walls. This gives everything that is round, slanted or bent:
// blocks with soft corners, a wedge, a lens, two cisterns, slits between houses, shop fronts that lean into the lane, a round well, and what stands in each room.
// A shape is an outline in metres seen from above with a foot and a head. The same outline is walked into, shot at, lit and drawn.
export const F = 3.2, HEAD = 2.3, S = 0.25; // S: how fine the boxes behind a curve are
const TAU = Math.PI * 2, D2 = Math.PI / 180;
export const SHAPES = [], CARVE = [];

// ---- outlines. A corner is [x, z, how round, how far the next side bows out]. {arc: [cx, cz, r, from, to]} in degrees puts a bend in the line
function runs(P, closed = true) {
  const n = P.length, out = [], arc = (cx, cz, r, a0, a1) => { const m = Math.max(3, Math.ceil(Math.abs(a1 - a0) * Math.max(r, 0.5) / 0.26)), p = []; for (let i = 0; i <= m; i++) { const a = a0 + (a1 - a0) * i / m; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); } return p; };
  const ends = P.map((v, i) => { // where the straight part stops before a corner and starts after it
    if (v.arc) { const [cx, cz, r, a0, a1] = v.arc, p = arc(cx, cz, r, a0 * D2, a1 * D2); return { a: p[0], b: p[p.length - 1], curve: p }; }
    const r = v[2] || 0; if (!r) return { a: v, b: v }; const q = P[(i + n - 1) % n], w = P[(i + 1) % n], pq = q.arc ? null : q, pw = w.arc ? null : w; if (!pq || !pw) return { a: v, b: v };
    const ux = pq[0] - v[0], uz = pq[1] - v[1], lu = Math.hypot(ux, uz), wx = pw[0] - v[0], wz = pw[1] - v[1], lw = Math.hypot(wx, wz), A = [ux / lu, uz / lu], B = [wx / lw, wz / lw], h = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1]))) / 2, t = Math.min(r / Math.tan(h), lu * 0.49, lw * 0.49), R = t * Math.tan(h);
    const m = [A[0] + B[0], A[1] + B[1]], lm = Math.hypot(...m), c = [v[0] + m[0] / lm * R / Math.sin(h), v[1] + m[1] / lm * R / Math.sin(h)], p0 = [v[0] + A[0] * t, v[1] + A[1] * t], p1 = [v[0] + B[0] * t, v[1] + B[1] * t]; let a0 = Math.atan2(p0[1] - c[1], p0[0] - c[0]), a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]); while (a1 - a0 > Math.PI) a1 -= TAU; while (a1 - a0 < -Math.PI) a1 += TAU;
    return { a: p0, b: p1, curve: arc(c[0], c[1], R, a0, a1) };
  });
  for (let i = 0; i < n; i++) {
    const e = ends[i], g = ends[(i + 1) % n], v = P[i]; if (e.curve) out.push({ soft: true, p: e.curve.map((q) => [q[0], q[1]]) }); if (!closed && i === n - 1) break;
    const a = e.b, b = g.a, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; const bow = v.arc ? 0 : v[3] || 0; if (!bow) { out.push({ soft: false, p: [[a[0], a[1]], [b[0], b[1]]] }); continue; }
    const R = (l * l / 4 + bow * bow) / (2 * Math.abs(bow)), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = Math.sign(bow), cx = mx - nx * s * (R - Math.abs(bow)), cz = mz - nz * s * (R - Math.abs(bow)); let a0 = Math.atan2(a[1] - cz, a[0] - cx), a1 = Math.atan2(b[1] - cz, b[0] - cx); while (a1 - a0 > Math.PI) a1 -= TAU; while (a1 - a0 < -Math.PI) a1 += TAU;
    out.push({ soft: true, p: arc(cx, cz, R, a0, a1).map((q) => [q[0], q[1]]) });
  }
  return out;
}
const area = (L) => { let s = 0; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const inside = (L, x, z) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if ((L[i][1] > z) !== (L[j][1] > z) && x < (L[j][0] - L[i][0]) * (z - L[i][1]) / (L[j][1] - L[i][1]) + L[i][0]) c = !c; return c; };
let Q = 1; // the south half is the north one turned about the middle, where it is
/** a shape on storey l, from y0 to y1 above its floor */
const add = (l, P, y0, y1, skin, o = {}) => {
  let R = runs(P).map((q) => ({ soft: q.soft, p: q.p.map(([x, z]) => [x * Q, z * Q]) })), L = R.flatMap((q) => q.p.slice(0, -1)); if (area(L) < 0) { R = R.reverse().map((q) => ({ soft: q.soft, p: q.p.slice().reverse() })); L = R.flatMap((q) => q.p.slice(0, -1)); }
  const xs = L.map((p) => p[0]), zs = L.map((p) => p[1]), sh = { l, runs: R, line: L, y0: l * F + y0, y1: l * F + y1, skin: Array.isArray(skin) ? skin[Q > 0 ? 0 : 1] : skin, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], ...o }; SHAPES.push(sh); return sh;
};
const full = (l, P, skin, o) => add(l, P, 0, F, skin, { full: true, ...o });
const circle = (x, z, r) => [{ arc: [x, z, r, 0, 359.9] }], ring = (x, z, r1, r0, a0, a1) => [{ arc: [x, z, r1, a0, a1] }, { arc: [x, z, r0, a1, a0] }];
const both = (f) => { for (Q of [1, -1]) f(Q > 0 ? 0 : 1); Q = 1; };
// fill the inside corner of a room so its wall turns: at x, z, sx and sz say where the room is
const nook = (l, x, z, sx, sz, r, skin) => { const X = x - sx * 0.12, Z = z - sz * 0.12, R = r + 0.12, cx = X + sx * R, cz = Z + sz * R, a0 = Math.atan2(0, -sx) / D2, a1 = Math.atan2(-sz, 0) / D2; let b = a1; while (b - a0 > 180) b -= 360; while (b - a0 < -180) b += 360; return full(l, [[X, Z], { arc: [cx, cz, R, a0, b] }], skin, { nook: true }); };
/** turn letters into open floor: storey, x0, x1, z0, z1. Two: do the same on the other side */
const carve = (two, ...a) => { CARVE.push(a); if (two) CARVE.push([a[0], -a[2], -a[1], -a[4], -a[3]]); };

// ======== the ground
carve(1, 0, -15, -5, -8, -5); carve(1, 0, 8, 15, -8, -3); carve(1, 0, -3, 6, -8, -5); carve(1, 0, 11, 15, -15, -10);
both(() => {
  full(0, [[-15, -8, 1.2, 0.3], [-10.4, -8, 0.4], [-11.3, -5, 0.4], [-15, -5, 1.2]], ['jade', 'rust']); full(0, [[-8.6, -8, 0.4], [-5, -8, 1.3], [-5, -5, 1.3], [-9.5, -5, 0.35]], ['boards', 'lilac']);
  full(0, [[8, -8, 1.9], [15, -8, 1.4], [15, -2.95], [8, -2.95, 0, 0.45]], ['ochre', 'zinc']); full(0, [[1.1, -6.5, 0.42], [6, -8, 0.5], [6, -5, 0.5]], ['cherry', 'sea']);
  full(0, [[11, -15, 1.3], [15, -15, 1.3, 0.4], [15, -10, 1.3], [11, -10, 1.3]], ['bone', 'boards']);
  // the bird seller: a round counter you can get into, a round roof on four posts
  add(0, ring(-1.4, -6.5, 1.5, 1.18, 130, 410), 0, 1, ['cherry', 'jade'], { top: '#e8dcc0', kiosk: 1 }); for (const a of [150, 215, 325, 390]) add(0, circle(-1.4 + 1.34 * Math.cos(a * D2), -6.5 + 1.34 * Math.sin(a * D2), 0.07), 1, 2.3, 'iron'); add(0, circle(-1.4, -6.5, 1.78), 2.3, 2.55, ['cherry', 'jade'], { roof: 1 });
});
// ======== one up
carve(1, 1, -3, 3, -15, -10); carve(1, 1, -3, 3, -8, -5); carve(1, 1, 5, 11, -8, -5); carve(1, 1, 13, 15, -8, -3); carve(1, 1, -12, -5, -8, -5);
both((q) => {
  // the lock shop: a round room in the north, six sides in the south. You go in through a round hole
  const N = q ? [[1.75, -13.55], [1.05, -14.4], [-1.05, -14.4], [-1.75, -13.55]] : [{ arc: [0, -12.5, 2.05, -30.5, -149.5] }], M = q ? [[-1.75, -11.45], [-1.05, -10.6], [1.05, -10.6], [1.75, -11.45]] : [{ arc: [0, -12.5, 2.05, 149.5, 30.5] }];
  full(1, [[-3, -13.55], [-3, -15, 1.6], [3, -15, 1.6], [3, -13.55], ...N], ['cherry', 'sea']); full(1, [[3, -11.45], [3, -10, 1.6], [-3, -10, 1.6], [-3, -11.45], ...M], ['cherry', 'sea']);
  for (const s of [-1, 1]) add(1, [[s * 1.7, -13.55], [s * 3, -13.55], [s * 3, -11.45], [s * 1.7, -11.45]], HEAD, F, ['cherry', 'sea']);
  full(1, [[-3, -6.5, 0, 1.5], [3, -6.5, 0, 1.5]], ['tileblue', 'ochre']); full(1, [[6.2, -8, 0.5], [11, -8, 0.7], [9.8, -5, 0.5], [5, -5, 0.7]], ['zinc', 'jade']); full(1, [[13, -8, 0.98], [15, -8, 0.98], [15, -3, 0.98], [13, -3, 0.98]], ['rust', 'bone']);
  // the tea bar: a horseshoe with a blind back
  full(1, [[-9.6, -8], [-10.5, -8, 0], { arc: [-10.5, -6.5, 1.5, -90, -270] }, [-9.6, -5], [-9.6, -5.5], { arc: [-10.5, -6.5, 1, 90, 270] }, [-9.6, -7.5]], ['boards', 'cherry']);
  add(1, [[-9.6, -8], { arc: [-6.5, -6.5, 1.5, -90, 60] }, { arc: [-6.5, -6.5, 1.05, 60, -90] }, [-9.6, -7.55]], 0, 1, ['boards', 'cherry'], { top: '#d8c8a0', bar: 1 }); add(1, [[-9.7, -8.15], { arc: [-6.4, -6.5, 1.65, -90, 90] }, [-9.7, -4.85]], 2.35, 2.55, ['boards', 'cherry'], { roof: 1 }); for (const a of [-60, 0, 55]) add(1, circle(-6.5 + 1.3 * Math.cos(a * D2), -6.5 + 1.3 * Math.sin(a * D2), 0.06), 1, 2.35, 'iron');
});
// ======== two up
carve(1, 2, -15, -9, -8, -5); carve(1, 2, -7, -1, -8, -5); carve(1, 2, 1, 7, -8, -5); carve(1, 2, 9, 14, -8, -5); carve(1, 2, 11, 14, -5, -3);
both(() => {
  full(2, [[-15, -6.5, 0.25], [-13.4, -8, 0.25], [-10.6, -8, 0.25], [-9, -6.5, 0.25], [-10.6, -5, 0.25], [-13.4, -5, 0.25]], ['lilac', 'boards']);
  for (const [x, z, r] of [[2.45, -6.62, 1.42], [5.5, -6.38, 1.46]]) full(2, circle(x, z, r), ['zinc', 'rust'], { tank: 1 }); // the cisterns
  full(2, [[9, -8, 1.3], [14.12, -8], [14.12, -2.95], [11, -2.95, 0.3], [11, -5, 0.7], [9, -5, 0.9]], ['rose', 'tileblue']);
  // the night stall: a crescent wall at its back, a counter bent the other way
  full(2, [{ arc: [-4, -5.2, 2.8, 212, 328] }, { arc: [-4, -4.5, 2.72, 318, 222] }], ['ochre', 'lilac']); add(2, ring(-4, -7.9, 2.95, 2.55, 48, 132), 0, 1, ['ochre', 'lilac'], { top: '#f0e0b8', bar: 1 }); for (const a of [52, 128]) add(2, circle(-4 + 2.75 * Math.cos(a * D2), -7.9 + 2.75 * Math.sin(a * D2), 0.06), 1, 2.4, 'iron'); add(2, [{ arc: [-4, -6.5, 2.2, 0, 359.9] }], 2.4, 2.58, ['ochre', 'lilac'], { roof: 1, squash: 0.8 });
});
// ======== shop fronts that lean into the long lanes, one side at a time, so no lane is straight for long. Overhead, cages people built onto their windows
const bay = (l, x, z, side, len, skin, d = 0.5) => { const h = len / 2, w = 0.12, P = side === 0 ? [[x - w, z - h], [x, z - h, 0, d], [x, z + h], [x - w, z + h]] : side === 2 ? [[x + w, z + h], [x, z + h, 0, d], [x, z - h], [x + w, z - h]] : side === 1 ? [[x + h, z - w], [x + h, z, 0, d], [x - h, z], [x - h, z - w]] : [[x - h, z + w], [x - h, z, 0, d], [x + h, z], [x + h, z + w]]; return full(l, P, skin, { bay: 1, front: 1 }); };
const eave = (l, x0, x1, z0, z1) => add(l, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 2.24, 2.86, 'wire', { eave: 1 });
both(() => {
  bay(0, -9, -17.05, 1, 3.4, ['sea', 'ochre']); bay(0, 8.2, -17.05, 1, 3, ['cherry', 'jade']); bay(0, 17.05, -7.6, 2, 3.4, ['jade', 'cherry']); bay(0, -17.05, -6.6, 0, 3, ['ochre', 'rose']);
  bay(1, -7.4, -17.05, 1, 3.4, ['rose', 'zinc']); bay(1, 11.4, -17.05, 1, 3, ['tileblue', 'cherry']); bay(1, 17.05, -10.4, 2, 3.2, ['boards', 'lilac']); bay(1, 17.05, -4.4, 2, 2.6, ['cherry', 'sea']);
  bay(2, -3, -17.05, 1, 3, ['zinc', 'jade']); bay(2, 5.4, -17.05, 1, 3.4, ['jade', 'rose']); bay(2, 12.6, -17.05, 1, 2.8, ['ochre', 'boards']); bay(2, -17.05, -5.4, 0, 3, ['cherry', 'tileblue']);
  for (const [l, L] of [[0, [[-13.6, -12, -17.1, -16.3], [-6, -4.4, -15.7, -15], [5, 6.4, -15.7, -15], [11, 12.6, -17.1, -16.4], [16.3, 17.1, -13.6, -12], [-4.6, -3.4, -10, -9.3], [9.4, 10.8, -8.7, -8], [-13.6, -12.2, -4.9, -4.2]]], [1, [[-13, -11.6, -17.1, -16.4], [-4.8, -3.4, -15.7, -15], [5.6, 7, -17.1, -16.4], [14, 15.4, -15.7, -15], [16.3, 17.1, -7.6, -6.4], [-5, -3.8, -10, -9.3], [6.4, 7.8, -10, -9.3], [-11, -9.6, -3.8, -3]]], [2, [[-6.4, -5, -15.7, -15], [0.6, 2, -17.1, -16.4], [8.4, 9.8, -15.7, -15], [-17.1, -16.4, -9.6, -8.4], [-13, -11.6, -10, -9.3], [-1.6, -0.2, -10, -9.3], [2.6, 4, -10, -9.3], [-13.6, -12.4, -3.8, -3], [6.2, 7.6, -3.8, -3]]]]) for (const e of L) eave(l, ...e);
});
// ======== the well is round: the corners of the floor grow into it, and the rail follows
both(() => { for (let l = 1; l < 4; l++) for (const s of [1, -1]) { const c = [s, -1], a0 = s > 0 ? 0 : 180, a1 = s > 0 ? -90 : 270; add(l, [[s * 3.02, -3.02], { arc: [c[0], c[1], 2.02, a0, a1] }], -0.25, 0, 'slab', { floor: 1 }); add(l, ring(c[0], c[1], 2.06, 1.99, a0, a1), 0, 0.95, 'rail', { rail: 1 }); } });

// ======== the rooms. None of them twice
// noodles, north west: no front wall at all, a bar that bows out into the lane, one round stove behind it
carve(0, 0, -15, -7, -11, -10); carve(0, 0, -14, -12, -14, -13);
add(0, ring(-11.2, -13.4, 3.15, 2.62, 36, 144), 0, 1.05, 'cherry', { top: '#f0dcae', bar: 1 }); add(0, circle(-11.2, -12.75, 0.72), 0, 0.9, 'iron', { stove: 1 }); nook(0, -17, -14, 1, 1, 0.95, 'cherry'); for (const x of [-14.9, -7.1]) add(0, circle(x, -10.5, 0.13), 0, F, 'cherry');
// ice, north east: one long barrel of a room, ends rounded off
carve(0, 0, -1, 1, -14, -13); nook(0, -2, -14, 1, 1, 1.55, 'frost'); nook(0, -2, -11, 1, -1, 1.0, 'frost'); nook(0, 8, -11, -1, -1, 0.95, 'frost'); add(0, [[0.2, -13.95, 0.1], [2.2, -13.95, 0.1], [2.0, -13.05, 0.1], [0.5, -13.2, 0.1]], 0, 1.15, 'ice', { ice: 1 }); add(0, [[2.6, -11.75, 0.08], [3.5, -11.9, 0.08], [3.6, -11.05, 0.08], [2.7, -11.05, 0.08]], 0, 0.8, 'ice', { ice: 1 });
// teeth, south west: the far end is half a circle, the chair stands in it
carve(0, 0, -1, 1, 13, 14); nook(0, 2, 11, -1, 1, 1.5, 'mint'); nook(0, 2, 14, -1, -1, 1.5, 'mint'); add(0, circle(0.55, 12.5, 0.36), 0, 0.6, 'iron', { chair: 1 }); add(0, ring(-3.6, 14.2, 1.5, 1.4, 186, 262), 0, 1.9, 'glass', { screen: 1 });
// fish, south east: tables set like the teeth of a saw, a tank with a belly along the back
carve(0, 0, 7, 15, 10, 11); carve(0, 0, 12, 14, 13, 14); for (const x of [8, 10.4, 12.8]) add(0, [[x - 0.35, 10.35, 0.08], [x + 1.15, 11.2, 0.08], [x + 0.85, 11.75, 0.08], [x - 0.65, 10.9, 0.08]], 0, 0.86, 'steel', { fish: 1 }); add(0, [[8.8, 14.1], [14.2, 14.1, 0, 0], [14.2, 13.75, 0, -0.42], [8.8, 13.75]], 0, 1.65, 'aqua', { aqua: 1 });
// barber, west: a corridor with a bowed wall of mirrors
add(0, [[-12.9, 2.1], [-12.9, 1.98, 0, 0.42], [-8.6, 1.98], [-8.6, 2.1]], 0, F, 'cream', { mirror: 1, full: true });
// post, east: the boxes stand on a slant
add(0, [[7, -2.1], [13, -2.1], [13, -1.28, 0.1], [12.2, -1.28, 0.2]], 0, F, 'ochre', { post: 1, full: true });
// paper flowers, upstairs north west: a bow window that hangs over the lane, round tables like lily pads
carve(0, 1, -10, -6, -11, -10); carve(0, 1, -12, -11, -14, -13); add(1, ring(-8, -11.7, 2.35, 2.2, 38, 142), 0, 0.85, 'rose', { top: '#fff0f0', bay: 1 }); for (const [x, z, r] of [[-12.5, -13.35, 0.52], [-8.0, -11.6, 0.6], [-10.4, -13.5, 0.36]]) add(1, circle(x, z, r), 0.68, 0.78, 'rose', { lily: 1 }), add(1, circle(x, z, 0.07), 0, 0.68, 'iron');
// tailor, north east: a long table across the corner of the room
carve(0, 1, 12, 13, -14, -13); add(1, [[8.3, -11.55, 0.12], [8.75, -11.05, 0.12], [11.05, -13.1, 0.12], [10.6, -13.6, 0.12]], 0.74, 0.84, 'boards', { cutting: 1, top: '#c8b894' }); for (const [x, z] of [[8.7, -11.45], [10.65, -13.2]]) add(1, circle(x, z, 0.09), 0, 0.74, 'iron');
// shoes, south east: racks from both sides, you go in and out between them
carve(0, 1, 11, 12, 13, 14); add(1, [[7.88, 10.9], [8.12, 10.9], [8.12, 12.05, 0.12], [7.88, 12.05, 0.12]], 0, 1.85, 'boards', { rack: 1 }); add(1, [[9.88, 14.1], [10.12, 14.1], [10.12, 12.95, 0.12], [9.88, 12.95, 0.12]], 0, 1.85, 'boards', { rack: 1 }); add(1, [[13.88, 10.9], [14.1, 10.9], [14.1, 12.0], [13.4, 10.9]], 0, 1.4, 'boards', { rack: 1 });
// herbs, south west: a hundred little drawers in a wall that turns with you, a counter like a bean
carve(0, 1, -13, -12, 13, 14); add(1, [[-14.1, 14.1], [-14.1, 13.6, 0, 0], [-13.9, 13.6, 0, 0.38], [-9.6, 14.02], [-9.6, 14.1]], 0, 2.5, 'drawers', { drawers: 1 }); nook(1, -6, 11, -1, 1, 0.9, 'drawers'); add(1, [[-9.7, 12.15, 0.3, 0.12], [-8.0, 12.15, 0.3], [-8.0, 12.72, 0.28], [-9.7, 12.72, 0.28]], 0, 1.02, 'boards', { top: '#e0c890', bar: 1 });
// mahjong, top north west: a low stage with a curved front, two round tables, one big one small
for (const x of [-12, -8, -4]) carve(0, 2, x, x + 1, -14, -13); add(2, [[-13.9, -14.1], [-3.9, -14.1], [-3.9, -13.2, 0.6, 0], [-8.9, -12.2, 2, 0], [-13.9, -13.2, 0.6]], 0, 0.14, 'mat', { stage: 1 }); for (const [x, z, r] of [[-10.9, -13.2, 0.62], [-6.2, -13.35, 0.5]]) add(2, circle(x, z, r), 0.7, 0.8, 'felt', { mah: 1 }), add(2, circle(x, z, 0.12), 0.1, 0.7, 'boards');
nook(2, -2, -11, -1, -1, 0.9, 'jade');
// the cage homes, top north east: bunks behind wire, never two in line
carve(0, 2, 4, 5, -12, -11); carve(0, 2, 10, 11, -12, -11); for (const [x0, x1, z0, z1] of [[5.06, 6.94, -11.94, -10.9], [11.06, 13.4, -14.1, -13.06]]) add(2, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, 2.2, 'cage', { cage: 1 });
// washing, top south west: two round tubs, and drums in the wall
carve(0, 2, -5, -4, 11, 12); carve(0, 2, -11, -10, 11, 12); for (const x of [-6, -8]) add(2, ring(x, 12.5, 0.58, 0.46, 0, 359.9), 0, 0.72, 'tileblue', { tub: 1, solid: [x, 12.5, 0.58] }); nook(2, -14, 14, 1, -1, 0.95, 'tileblue');
// clocks, top south east: the room ends in one enormous face
for (const x of [3, 7, 11]) carve(0, 2, x, x + 1, 13, 14); nook(2, 14, 11, -1, 1, 0.9, 'cream'); nook(2, 2, 11, 1, 1, 0.9, 'cream'); add(2, [[5.9, 13.4, 0.15], [7.4, 13.0, 0.15], [7.6, 13.5, 0.15], [6.1, 13.9, 0.15]], 0, 0.85, 'boards', { bench: 1, top: '#c8a878' });

// ======== boxes behind the shapes, for feet and bullets
const grid = (sh) => { const [x0, x1, z0, z1] = sh.box, a = Math.floor(x0 / S), b = Math.ceil(x1 / S), c = Math.floor(z0 / S), d = Math.ceil(z1 / S), w = b - a, h = d - c, m = new Uint8Array(w * h); for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) { const X = (a + i + 0.5) * S, Z = (c + k + 0.5) * S; m[k * w + i] = (sh.solid ? Math.hypot(X - sh.solid[0], Z - sh.solid[1]) < sh.solid[2] : inside(sh.line, X, Z)) ? 1 : 0; } return { a, c, w, h, m }; };
export const BOXES = []; // [x0, x1, z0, z1, y0, y1, shape]
for (const sh of SHAPES) {
  const [x0, x1, z0, z1] = sh.box; if (sh.squash) continue; if (x1 - x0 < 0.4 && z1 - z0 < 0.4 || (sh.line.length === 4 && sh.runs.every((q) => !q.soft && (Math.abs(q.p[0][0] - q.p[1][0]) < 0.02 || Math.abs(q.p[0][1] - q.p[1][1]) < 0.02)))) { const k = x1 - x0 < 0.4 && z1 - z0 < 0.4 ? 0.88 : 1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; BOXES.push([cx - (x1 - x0) / 2 * k, cx + (x1 - x0) / 2 * k, cz - (z1 - z0) / 2 * k, cz + (z1 - z0) / 2 * k, sh.y0, sh.y1, sh]); continue; }
  if (sh.rail || (sh.runs.length > 1 && sh.runs[0].soft && Math.min(x1 - x0, z1 - z0) > 0.5 && (sh.screen || sh.bay))) { // thin and bent: a row of small boxes along the middle
    const R = sh.runs[0].p, R2 = sh.runs.find((q, i) => i && q.soft).p.slice().reverse(); for (let i = 0; i < R.length - 1; i++) { const t = i / (R.length - 1), t2 = (i + 1) / (R.length - 1), at = (k) => { const f = k * (R2.length - 1), j = Math.min(R2.length - 2, Math.floor(f)), u = f - j; return [R2[j][0] + (R2[j + 1][0] - R2[j][0]) * u, R2[j][1] + (R2[j + 1][1] - R2[j][1]) * u]; }, q = [R[i], R[i + 1], at(t), at(t2)]; BOXES.push([Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1])), sh.y0, sh.y1, sh]); } continue;
  }
  const { a, c, w, h, m } = grid(sh), u = m.slice();
  for (;;) { // the biggest box that still fits, again and again
    let best = 0, B = null; for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) { if (!u[k * w + i] || (i && u[k * w + i - 1] && k && u[(k - 1) * w + i] && u[(k - 1) * w + i - 1])) continue; let i1 = i; while (i1 + 1 < w && u[k * w + i1 + 1]) i1++; let lim = i1; for (let k1 = k; k1 < h; k1++) { let e = i - 1; while (e + 1 <= lim && u[k1 * w + e + 1]) e++; if (e < i) break; lim = e; const s = (lim - i + 1) * (k1 - k + 1); if (s > best) { best = s; B = [i, lim, k, k1]; } } }
    if (!B || best < 1) break; for (let k = B[2]; k <= B[3]; k++) for (let i = B[0]; i <= B[1]; i++) u[k * w + i] = 0; BOXES.push([(a + B[0]) * S, (a + B[1] + 1) * S, (c + B[2]) * S, (c + B[3] + 1) * S, sh.y0, sh.y1, sh]); if (best < 2) break;
  }
}
// is this point inside a shape
const BY = SHAPES.filter((q) => !q.rail && q.box[1] - q.box[0] > 0.45);
export const solidAt = (x, y, z) => { for (const q of BY) if (y > q.y0 && y < q.y1 && x > q.box[0] && x < q.box[1] && z > q.box[2] && z < q.box[3] && inside(q.line, x, z)) return true; return false; };
// the sixteen rooms: storey, x0, x1, z0, z1. They bring their own walls
export const ROOMS = [[0, -17, -6, -14, -11], [0, -2, 8, -14, -11], [0, -8, 2, 11, 14], [0, 6, 17, 11, 14], [0, -14, -6, 0, 2], [0, 6, 14, -2, 0], [1, -14, -6, -14, -11], [1, -2, 2, -14, -11], [1, 6, 14, -14, -11], [1, 6, 14, 11, 14], [1, -2, 2, 11, 14], [1, -14, -6, 11, 14], [2, -14, -2, -14, -11], [2, 2, 14, -14, -11], [2, -14, -2, 11, 14], [2, 2, 14, 11, 14]];
export const inRoom = (l, x, z) => ROOMS.some((q) => q[0] === l && x > q[1] && x < q[2] && z > q[3] && z < q[4]);
