// MARROW SPRING: who lives on the tower. Eight neighbours, one line each. They come to the photograph if you met them.
import { inkOf, skull, PAPER as P } from './scenery.js';

const TAU = Math.PI * 2, A = [1, 1, 0, 0.25], A0 = [1, 1, 0, 0], AB = [1, 1, 1, 1], B = [0, 0.1, 1, 1];
const eye = (c, x, y, d, r, look = 0) => { c.ball(x, y, d, r, r * 1.1, r * 0.6, P, 9, 6); c.ball(x + look * r * 0.3, y, d + r * 0.5, r * 0.45, r * 0.5, r * 0.3, AB, 7, 5); };
const LOOK = {
  snail(c) { // wears a skull for a shell
    c.tube([[-0.9, 0.12, 0, 0.05], [-0.4, 0.16, 0, 0.17], [0.4, 0.18, 0, 0.19], [0.85, 0.42, 0, 0.16], [0.95, 0.72, 0, 0.13]], 8, A); skull(c, -0.12, 0.92, 0, 0.58, P, AB, 11);
    for (const s of [-1, 1]) { c.tube([[0.93, 0.76, s * 0.08, 0.035], [1.08 + s * 0.08, 1.2, s * 0.12, 0.03]], 5, A); eye(c, 1.08 + s * 0.08, 1.24, s * 0.12 + 0.03, 0.1, -1); }
  },
  thread(c) { // a long worm that holds the town up
    const pts = []; for (let i = 0; i <= 26; i++) { const u = i / 26; pts.push([Math.sin(u * 7) * 0.32 * (1 - u * 0.5), 0.7 + u * 7, 0, 0.17 - u * 0.05]); } pts.unshift([0.5, 0.95, 0.1, 0.2], [0.3, 0.62, 0.05, 0.19]); for (let i = 0; i + 1 < pts.length; i++) c.tube([pts[i], pts[i + 1]], 8, i % 2 ? A0 : P, i === 0); eye(c, 0.62, 1.06, 0.2, 0.12, 0.6); eye(c, 0.4, 1.12, 0.22, 0.12, 0.6);
  },
  aunt(c) { // a cap with short legs and a handbag
    for (const s of [-1, 1]) c.tube([[s * 0.2, 0, 0, 0.09], [s * 0.17, 0.4, 0, 0.08]], 6, B); c.ball(0, 0.72, 0, 0.36, 0.42, 0.34, P, 11, 7); c.ball(0, 1.0, 0, 0.82, 0.62, 0.7, (i) => (i < 2 ? A0 : A), 14, 7, 0, 0.52); for (const [x, y] of [[-0.4, 1.36], [0.15, 1.52], [0.5, 1.28]]) c.ball(x, y, 0.32, 0.11, 0.08, 0.1, P, 7, 4); eye(c, -0.13, 0.78, 0.3, 0.09); eye(c, 0.15, 0.78, 0.3, 0.09); c.box(-0.06, 0.08, 0.56, 0.6, 0.32, 0.36, AB);
    c.box(0.42, 0.78, 0.22, 0.48, -0.05, 0.12, AB); c.tube([[0.45, 0.48, 0.04, 0.025], [0.6, 0.72, 0.04, 0.025], [0.75, 0.48, 0.04, 0.025]], 4, AB, false);
  },
  mole(c) { // half out of its hole, too many eyes
    c.ball(0, 0.05, 0, 0.95, 0.24, 0.7, [0.6, 0.9, 0.4, 0.8], 11, 5); c.ball(0, 0.62, 0, 0.5, 0.68, 0.45, AB, 12, 8); c.ball(0, 0.62, 0.4, 0.17, 0.13, 0.2, A0, 8, 5); for (const [x, y, r] of [[-0.2, 0.9, 0.1], [0.05, 1.02, 0.08], [0.24, 0.88, 0.1], [-0.05, 0.82, 0.06], [0.12, 1.16, 0.05]]) eye(c, x, y, 0.38, r); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) c.tube([[s * 0.5, 0.36, 0.25, 0.07], [s * (0.68 + i * 0.07), 0.24 - i * 0.03, 0.42 - i * 0.12, 0.02]], 5, P);
  },
  sheep(c) { // a cloud on a string, or a sheep
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; c.ball(Math.cos(a) * 0.62, 1.7 + Math.sin(a) * 0.36, Math.sin(a * 2) * 0.2, 0.36, 0.33, 0.36, [0.5, 0.95, 0, 0.12], 8, 6); } c.ball(0, 1.7, 0, 0.62, 0.42, 0.42, P, 10, 6); c.ball(0.86, 1.72, 0.2, 0.24, 0.3, 0.22, AB, 9, 6); eye(c, 0.8, 1.78, 0.38, 0.07); eye(c, 0.96, 1.78, 0.37, 0.07); for (const x of [-0.4, -0.15, 0.2, 0.42]) c.tube([[x, 1.35, 0.1, 0.05], [x + 0.05, 0.98, 0.1, 0.045]], 5, AB); c.tube([[0.2, 1.35, 0, 0.025], [0.05, 0.7, 0, 0.025], [0.12, 0, 0, 0.025]], 4, AB, false);
  },
  fisher(c) { // a bird with a rod, waiting for hats
    for (const s of [-1, 1]) c.tube([[s * 0.13, 0, 0, 0.04], [s * 0.1, 0.62, 0, 0.04]], 5, A0); c.ball(0, 0.98, 0, 0.42, 0.52, 0.38, AB, 11, 7); c.ball(0.06, 1.62, 0.02, 0.27, 0.26, 0.25, AB, 9, 6); c.tube([[0.2, 1.6, 0.1, 0.12], [0.72, 1.5, 0.12, 0.02]], 6, A0); eye(c, 0.12, 1.7, 0.21, 0.09, 1); c.ball(-0.02, 1.95, 0, 0.36, 0.07, 0.34, A, 11, 4); c.tube([[-0.02, 1.95, 0, 0.21], [-0.02, 2.24, 0, 0.17]], 9, A); c.tube([[0.3, 0.9, 0.3, 0.04], [1.3, 2.3, 0.4, 0.03], [2.1, 2.7, 0.4, 0.018]], 5, P, false); c.tube([[2.1, 2.7, 0.4, 0.014], [2.12, 0.5, 0.4, 0.014]], 4, P, false); c.tube([[2.12, 0.5, 0.4, 0.03], [2.22, 0.32, 0.4, 0.03], [2.06, 0.3, 0.4, 0.02]], 4, A0, false);
  },
  tooth(c) { // one proud icicle
    c.tube([[0, 0, 0, 0.52], [0.05, 0.7, 0, 0.42], [-0.04, 1.5, 0, 0.2], [0.05, 2.1, 0, 0.02]], 6, [0, 0.42, 0, 0.15]); eye(c, -0.13, 0.82, 0.35, 0.1); eye(c, 0.15, 0.84, 0.35, 0.1); c.box(-0.08, 0.1, 0.56, 0.6, 0.38, 0.44, AB); c.tube([[-0.5, 0.42, 0.1, 0.1], [0, 0.34, 0.44, 0.1], [0.5, 0.42, 0.1, 0.1]], 6, A0, false); c.box(0.2, 0.36, 0.0, 0.4, 0.42, 0.5, A0);
  },
  porter(c) { // a lamp for a head, very good posture
    c.tube([[0, 0, 0, 0.34], [0, 1.5, 0, 0.2]], 9, A); for (let i = 0; i < 4; i++) c.ball(0, 0.35 + i * 0.32, 0.3 - i * 0.03, 0.045, 0.045, 0.04, P, 6, 4); c.box(-0.3, 0.3, 1.62, 2.24, -0.28, 0.28, P); for (const x of [-0.3, 0.26]) c.box(x, x + 0.05, 1.6, 2.26, 0.25, 0.32, A0); c.box(-0.36, 0.36, 1.54, 1.62, -0.32, 0.34, A0); c.slab([[-0.46, 2.24], [0.46, 2.24], [0, 2.7]], -0.36, 0.38, A0); for (const s of [-1, 1]) c.ball(s * 0.1, 1.94, 0.3, 0.045, 0.07, 0.03, AB, 7, 5); c.tube([[0.26, 1.2, 0.1, 0.07], [0.62, 0.9, 0.25, 0.06], [0.66, 1.3, 0.3, 0.05]], 6, A0); c.box(0.5, 0.86, 1.3, 1.36, 0.1, 0.5, P);
  },
};
const SPOT = { snail: [3.55, 0, 0.9, 0.85], mole: [6.75, 0, 0.9, 0.85], aunt: [8.2, 0, 0.8, 0.9], porter: [2.95, 0, -1.3, 1], tooth: [4.3, 0, -1.4, 1.15], fisher: [7.35, 0, -1.4, 1], sheep: [8.5, 1.7, -1.2, 0.9] }; // where they stand for the photograph
const MOVES = { snail: [0.03, 1.4], thread: [0.02, 1.1], aunt: [0.05, 3.1], mole: [0.06, 2.2], sheep: [0.05, 1.2], fisher: [0.03, 1.7], tooth: [0.02, 0.9], porter: [0.012, 0.8] };

export function buildFolk(W, V) {
  const list = W.folk.map((f) => ({ f, m: V.solo((c) => LOOK[f.id](c, inkOf(f.h / 50 + 0.1))), x: f.x / 50, h: f.h / 50, hop: 0 }));
  return {
    list,
    draw(S, dt, t) {
      const photo = S.ending && S.ending.photo;
      for (const q of list) {
        const [k, sp] = MOVES[q.f.id], s = Math.sin(t * sp * 2 + q.x); q.hop = Math.max(0, q.hop - dt * 2);
        if (photo) { const met = S.met.includes(q.f.id); if (!met || q.f.id === 'thread') { q.m.visible = false; continue; } const [x, up, d, z] = SPOT[q.f.id]; V.put(q.m, x, S.ending.h0 + up, d, s * k, z, z * (1 + s * k)); continue; }
        if (!V.near(q.x, q.h, 26)) { q.m.visible = false; continue; }
        const j = Math.sin(q.hop * Math.PI) * 0.4; V.put(q.m, q.x, q.h + Math.max(0, j), -0.95, s * k * (q.f.id === 'thread' ? 1 : 0.6), 1 - s * k * 0.5, 1 + s * k);
      }
    },
    greet(id) { const q = list.find((o) => o.f.id === id); if (q) q.hop = 1; },
  };
}
