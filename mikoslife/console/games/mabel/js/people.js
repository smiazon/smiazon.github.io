// Mabel and Theo. One skeleton each: hip, spine, neck, two shoulders, elbows, wrists, hips, knees, ankles. Bones never stretch. A pose is a list of
// numbers, Actor moves between poses on twelves, breathes, blinks and looks at things. Three rules hold every drawing together:
//  1 an elbow falls down and away from the body, a knee goes the way she faces (or up), never the other way
//  2 the arm on the far side goes behind the body, the near one in front, a hand at the face in front of the face, any other hand behind the head
//  3 everything on a face sits on one map (faceMap): turn the head and eyes, nose, mouth and cheeks go round it together and stay inside it
import { B, K, c, n, h, seed, blob, poly, rib, line, ell, dot, box, brush, at, lerp, clamp, mix, tint, smooth } from './brush.js';
// leg: hip to floor. head: hip to the middle of the head
export const DIM = {
  m: { leg: 150, up: 13, th: 76, sh: 78, tor: 105, neck: 17, chin: 38, a1: 51, a2: 49, sw: 26, hip: 13, arm: [23, 21, 21], limb: 19, foot: 1, wrist: 4 },
  t: { leg: 208, th: 98, sh: 99, tor: 138, neck: 24, chin: 40, a1: 80, a2: 76, sw: 32, hip: 14, arm: [27, 24, 21], limb: 25, foot: 1.3, wrist: 7 } };
export const LEG = { m: DIM.m.leg, t: DIM.t.leg }, HEADY = { m: -(105 + 17 + 38), t: -(138 + 24 + 40) };
// ax ay, bx by: where the hands want to be, from the hip. at or below the hip they simply hang. fa*, fb*: the feet. sit 0..1: on a seat
export const BASE = { lean: 0, bend: 0, tilt: 0, turn: .35, hx: 0, hy: 0, ax: -30, ay: 14, bx: 30, by: 14, fax: -13, fay: 150, fbx: 13, fby: 150, sit: 0, gx: 0, gy: 0, lid: .86, brow: 0, m: .1, o: 0, blush: 0, ha: 0, hb: 0, nod: 0, neckx: 0 };
export const STAND = { m: {}, t: { ax: -40, ay: 44, bx: 40, by: 44, fax: -16, fay: 208, fbx: 16, fby: 208 } };
export const WEAR = { m: { top: K.gold, topD: K.goldD, under: K.cream, leg: '#8a5a63', skirt: '#4d4b66', skirtD: '#2f2d42', shoe: '#6d4333', skin: K.skinM, skinD: K.skinMd, hair: K.hairM, hairL: '#5d5c86' }, t: { top: K.blue, topD: K.blueD, under: K.blueD, leg: '#5b5361', shoe: '#3a3038', skin: K.skinT, skinD: K.skinTd, hair: K.hairT, hairL: '#5e4a4c' } };

// ---- hands, far -------------------------------------------------------------------------------------------------------------
// two halves, so that a thing can go between the palm and the fingers. x,y is the middle of the palm, the wrist is behind it
export function smallHand(x, y, ang, s, skin, skinD, held) {
  const sy = Math.cos(ang) < 0 ? -s : s;
  at(x, y, ang, s, () => {
    if (held) { blob([-11, -7, 0, -9, 8, -8, 11, 0, 8, 8, 0, 9, -11, 7], skin, skinD, 1.3, .3); return; }
    rib([-3, -4, 5, -12, 12, -13], [8, 7.5, 5.5], skin, skinD, 1.2, .3); blob([-11, -6.5, 1, -8, 11, -7, 19, -4, 20, 2, 14, 6.5, 2, 8, -11, 6.5], skin, skinD, 1.3, .35); line([9, .5, 17, .5], skinD, 1, .2);
  }, sy);
}
function grip(x, y, ang, s, skin, skinD) { const sy = Math.cos(ang) < 0 ? -s : s; at(x, y, ang, s, () => { for (let i = 0; i < 3; i++) rib([9 - i * 6, 7.5, 9.5 - i * 6, -1.5], [6.8, 6.2], skin, skinD, 1.1, .2); }, sy); }

// ---- faces -----------------------------------------------------------------------------------------------------------------
// u: round the head in radians, 0 is the nose. v: down the face in px. out: how far it stands off the skull. keep: half its width, so it never leaves the face
const YAW = .82, F = { x: 0, y: 0, k: 1, on: true };
const faceMap = (turn, R, up) => (u, v, out = 0, keep = 0) => { const a = turn * YAW + u; F.k = Math.cos(a); F.on = F.k > .3 && Math.abs(a) < 1.5; F.x = Math.sin(a) * (R + out); if (keep) { const e = R - 2.5 - keep * Math.max(.3, F.k); F.x = clamp(F.x, -e, e); } F.y = v + up; return F; };
function eye(x, y, rx, ry, f, o) {
  const l = clamp(f.lid), ink = o.ink; if (l < .17 || (f.m > .33 && l < .42)) { const up = f.m > .55 ? -1 : 1; line([x - rx, y + 2 - up, x - rx * .4, y + 2 + up * ry * .36, x + rx * .4, y + 2 + up * ry * .36, x + rx, y + 2 - up], ink, 2.5, .2); return; }
  const top = y - ry + (1 - l) * ry * 1.35, g = B.g; g.save(); g.beginPath(); g.rect(x - rx - 3, top, rx * 2 + 6, ry * 2 + 6); g.clip(); ell(x, y, rx, ry, '#fdf8ec', null); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.clip();
  const ix = x + clamp(f.gx, -1.1, 1.1) * rx * .42, iy = y + clamp(f.gy, -1.1, 1.1) * ry * .3 + ry * .06; ell(ix, iy, rx * o.iris, ry * o.iris * 1.04, o.col, null); dot(ix - rx * .16, iy - ry * .3, Math.max(1.3, rx * .24), '#ffffff', .95); g.restore();
  const s = clamp((top - (y - ry)) / ry, 0, 1.4), e = Math.sqrt(Math.max(.12, 1 - (1 - s) ** 2)); line([x - rx * Math.max(.72, e) - .8, top + ry * .42 * (1 - s * .7), x - rx * .5, top + ry * .08, x + rx * .5, top + ry * .08, x + rx * Math.max(.72, e) + .8, top + ry * .42 * (1 - s * .7)], ink, o.lw, .2);
  if (o.lash) line([x + o.lash * rx * .95, top + ry * .36, x + o.lash * (rx + 3.6), top + ry * .1], ink, 1.9, .2);
}
function mouth(x, y, w, f, dark, lip) {
  if (f.o > .08) { const o = f.o * w * .85, q = f.m * 2.4; blob([x - w * .72, y - q, x, y - o * .3, x + w * .72, y - q, x + w * .5, y + o * .75, x, y + o * 1.1, x - w * .5, y + o * .75], dark, null, 0, .25); if (f.o > .4) ell(x, y + o * .68, w * .34, o * .3, lip, null); return; }
  const q = clamp(f.m + .12, -1, 1); line([x - w, y - q * w * .46, x - w * .5, y + q * w * .16, x + w * .5, y + q * w * .16, x + w, y - q * w * .46], dark, 2.4, .12);
}
const soft = (x, y, rx, ry, col, a) => { const g = B.g; g.save(); g.globalAlpha *= a; ell(x, y, rx, ry, col, null); g.restore(); };
const brow = (q, x, y, w, b, col, t) => rib([x - q * w, y + b * 4.2, x, y - 1.6 + b * .6, x + q * w, y + .6 - b * 2.6], [t, t * 1.15, t * .6], col, null, 0, .2);

export function headM(x, y, s, rot, f, w = WEAR.m) {
  at(x, y, rot, s, () => {
    const t = clamp(f.turn, -1, 1), yaw = t * YAW, R = 38, sk = w.skin, sd = w.skinD, H = w.hair, L = w.hairL, sw = f.sway || 0, up = clamp(f.gy || 0, -1, 1) * 1.6, map = faceMap(t, R, up), hs = -Math.sin(yaw) * 9, ink = '#2a2430';
    // a round bob: her outline from across a street. everything on her head hangs from it
    rib([hs + 1, -56, hs + 8 + sw * .6, -70, hs + 22 + sw * 1.4, -70], [9, 6, 1.5], H, null, 0, .3);
    blob([hs, -61, hs + 25, -55, hs + 44, -36, hs + 51, -8, hs + 52 + sw * .6, 17, hs + 47 + sw, 38, hs + 34 + sw, 45, hs, 40, hs - 34 + sw, 45, hs - 47 + sw, 38, hs - 52 + sw * .6, 17, hs - 51, -8, hs - 44, -36, hs - 25, -55], H, '#15141d', 1.6, .5);
    if (f.back) { for (let i = -1; i < 2; i++) line([hs + i * 12, -50 + Math.abs(i) * 5, hs + i * 21, -8, hs + i * 23 + sw, 30], L, 1.4, .5); return; }
    if (f.neck !== 0) rib([Math.sin(yaw) * 3, 28, 0, 62], [21, 24], sd, null, 0, .3);
    const ch = Math.sin(yaw) * 5; blob([-35, -20, -38, 4, -34 + ch * .4, 23, -18 + ch, 37, ch, 41, 18 + ch, 37, 34 + ch * .4, 23, 38, 4, 35, -20, 0, -36], sk, sd, 1.5, .3);
    for (const q of [-1, 1]) { map(q * .74, 19, 0, 8); if (F.on) { if (f.blush > .02) soft(F.x, F.y, 9 * F.k, 5.6, '#e6705c', clamp(f.blush) * .55); else soft(F.x, F.y, 8 * F.k, 5, '#e8917a', .22); } for (let i = 0; i < 2; i++) { map(q * (.5 + i * .17), 15.5 + (i & 1) * 2.6, 0, 1); if (F.on) dot(F.x, F.y, 1, '#c98a68', .8); } }
    for (const q of [-1, 1]) { map(q * .41, 6, 0, 7.4); if (F.on) eye(F.x, F.y, 7.6 * (.25 + .75 * F.k), 9.2, f, { ink, col: '#33272c', iris: .74, lw: 2.7, lash: q * (yaw * q > .55 ? 0 : 1) }); }
    if (w.old) for (const q of [-1, 1]) { map(q * .8, 9, 0, 6); if (F.on) { line([F.x, F.y - 4, F.x + q * 6 * F.k, F.y - 7], sd, 1.4, .2); line([F.x + q, F.y, F.x + q * 7 * F.k, F.y], sd, 1.4, .2); } map(q * .5, 21, 0, 6); if (F.on) line([F.x - q * 2, F.y - 2, F.x + q * 2, F.y + 5, F.x + q * 1, F.y + 10], sd, 1.4, .2); }
    if (w.spec) { let a = 0, b = 0; for (const q of [-1, 1]) { map(q * .41, 9, 1.5); const r = 12.6 * (.3 + .7 * Math.max(.2, F.k)); if (Math.abs(yaw + q * .41) < 1.45) ell(F.x, 9 + up, r, 11.6, null, '#c8705c', 2.4); if (q < 0) a = F.x + r; else b = F.x - r; } if (b > a) line([a, 7 + up, (a + b) / 2, 5 + up, b, 7 + up], '#c8705c', 2.2, .2); }
    map(0, 17, 3); const nk = Math.abs(Math.sin(yaw)), ns = t < 0 ? -1 : 1; if (nk < .3) line([F.x - 3.2, F.y, F.x, F.y + 2.4, F.x + 3.2, F.y], '#c07f60', 2, .2); else line([F.x + ns * .6, F.y - 5, F.x + ns * 3.6, F.y + .6, F.x - ns * 2.4, F.y + 2.4], '#c07f60', 2, .2);
    map(0, 27, -7, 8); mouth(F.x + ch * .4, F.y, 7.6 * (.6 + .4 * F.k), f, '#8a3a37', '#d8766a');
    // the hair in front: two sides and the fringe she cuts herself
    for (const q of [-1, 1]) { map(q * 1.1, 0); const far = yaw * q > .46, e = far ? q * R : F.x; blob([e + q * 2, -30, e - q * .5, -8, e + q * 1.2, 12, e + q * 1.5 + sw * .5, 28, e + q * 7 + sw, 41, hs + q * 44 + sw, 41, hs + q * 51 + sw * .6, 17, hs + q * 50, -8, hs + q * 38, -36], H, null, 0, .3); }
    { const P = [hs - 47, -22, hs - 37, -45, hs - 18, -57, hs, -60, hs + 18, -57, hs + 37, -45, hs + 47, -22]; const E = [1.25, -8, .8, -11, .36, -10, .02, -13, -.34, -10, -.8, -11.5, -1.25, -8]; for (let i = 0; i < E.length; i += 2) { const a = clamp(yaw + E[i], -1.45, 1.45); P.push(Math.sin(a) * 39.5, E[i + 1] + up * .5); } blob(P, H, null, 0, .3); }
    line([hs - 14, -52, hs - 22 + ch, -34, Math.sin(clamp(yaw - .6, -1.4, 1.4)) * 38, -15], L, 1.4, .4); line([hs + 12, -53, hs + 17 + ch, -36, Math.sin(clamp(yaw + .45, -1.4, 1.4)) * 38, -16], L, 1.4, .4);
    for (const q of [-1, 1]) { map(q * .43, -6 - Math.max(0, -f.brow) * 2.4 + Math.max(0, f.brow) * 1.4, 0, 6); if (F.on && (Math.abs(f.brow) > .12)) brow(q, F.x, F.y, 6 * (.4 + .6 * F.k), f.brow, mix(H, '#6a5a66', .45), 2.9); }
  });
}
const CURL = [-29, -29, 15, -18, -46, 17, 2, -53, 19, 21, -46, 17, 31, -29, 14, 2, -36, 20];
export function headT(x, y, s, rot, f, w = WEAR.t) {
  at(x, y, rot, s, () => {
    const t = clamp(f.turn, -1, 1), yaw = t * YAW, R = 30, sk = w.skin, sd = w.skinD, H = w.hair, L = w.hairL, sw = f.sway || 0, up = clamp(f.gy || 0, -1, 1) * 1.8, map = faceMap(t, R, up), hs = -Math.sin(yaw) * 8, sg = t < 0 ? -1 : 1, nk = Math.abs(Math.sin(yaw)), wire = '#eadfb8';
    for (let i = 0; i < CURL.length; i += 3) ell(CURL[i] + hs + sw * (1 - CURL[i + 1] / 60) * .7, CURL[i + 1], CURL[i + 2], CURL[i + 2], H, i < 15 ? '#120c0e' : null, 1.6);
    if (f.back) { ell(hs, -12, 31, 33, H, null); rib([0, 16, 0, 40], [23, 25], sd, null, 0, .3); for (let i = 0; i < 5; i++) { const u = h(i) * 22 + hs, v = -28 + h(i + 20) * 20; line([u - 5, v, u, v - 5, u + 5, v, u + 1, v + 4], L, 1.4, .5); } return; }
    ell(hs * 1.7, -15, 23, 22, H, null);
    if (f.neck !== 0) rib([Math.sin(yaw) * 2, 24, 0, 72], [21, 25], sd, null, 0, .3);
    for (const q of [-1, 1]) if (yaw * q > -.12 && yaw * q < .3) { ell(q * (R - .5), 4, 4.6, 8, sk, sd, 1.3); }
    const ch = Math.sin(yaw) * 4; blob([-27, -26, -30, -3, -26 + ch * .3, 19, -13 + ch, 37, ch, 42, 13 + ch, 37, 26 + ch * .3, 19, 30, -3, 27, -26, 0, -38], sk, sd, 1.5, .3);
    if (nk > .12) { map(-sg * 1.32, 4); const ex = F.x; blob([ex + sg * 5, -14, ex + sg * 8, -24, ex - sg * 12, -28, -sg * 33, -16, -sg * 29, -2, ex - sg * 5, 3], H, null, 0, .3); ell(ex, 5, 5.4, 8.4, sk, sd, 1.4); }
    for (const q of [-1, 1]) { map(q * .78, 17, 0, 6); if (F.on) soft(F.x, F.y, 7 * F.k, 4.6, '#d0603c', .2 + clamp(f.blush) * .4); }
    for (const q of [-1, 1]) { map(q * .44, -3, 0, 6); if (F.on) eye(F.x, F.y, 5.6 * (.25 + .75 * F.k), 6.8, f, { ink: '#1a1114', col: '#1f1416', iris: .74, lw: 2.5 }); }
    if (w.old) for (const q of [-1, 1]) { map(q * .84, 2, 0, 6); if (F.on) { line([F.x, F.y - 3, F.x + q * 5 * F.k, F.y - 6], sd, 1.5, .2); line([F.x, F.y + 1, F.x + q * 5 * F.k, F.y + 2], sd, 1.5, .2); } map(q * .5, 20, 0, 6); if (F.on) line([F.x - q * 2, F.y - 3, F.x + q * 2, F.y + 4, F.x, F.y + 9], sd, 1.5, .2); }
    // the nose: his whole profile hangs on it
    { const a = Math.sin(yaw), X0 = a * R * .86, X1 = a * (R + 13 * nk + 4), y0 = -1 + up, y1 = 15 + up; if (nk < .28) line([X0 - 1, y0 + 4, X1 - 4.5, y1, X1, y1 + 3.6, X1 + 4.5, y1], sd, 2.1, .25); else { blob([X0 - sg * 4, y0 - 6, X0 + sg * 2, y0 - 4, X1 - sg * 1, y1 - 7, X1 + sg * 3.5, y1 - 1, X1 + sg * 1, y1 + 4, X1 - sg * 9, y1 + 4], sk, null, 0, .2); line([X0 + sg * 2, y0 - 4, X1 - sg * 1, y1 - 7, X1 + sg * 3.5, y1 - 1, X1 + sg * 1, y1 + 4, X1 - sg * 6, y1 + 3.4], '#4f2a1c', 2, .25); } }
    map(0, 28.5, -4, 8); mouth(F.x + ch * .4, F.y, 8.4 * (.6 + .4 * F.k), f, '#431a19', '#b0584e');
    // wire glasses, always a little down his nose
    if (!f.bare) { let gx0 = 0, gx1 = 0; const gy = -.5 + up; for (const q of [-1, 1]) { map(q * .44, 0, 1.5); const r = 11.4 * (.3 + .7 * Math.max(.2, F.k)); if (Math.abs(yaw + q * .44) < 1.45) ell(F.x, gy, r, 11.4, null, wire, 2.1); if (q < 0) gx0 = F.x + r; else gx1 = F.x - r; } if (gx1 > gx0) line([gx0, gy - 2, (gx0 + gx1) / 2, gy - 4, gx1, gy - 2], wire, 1.9, .2);
    if (nk > .12) { map(-sg * .44, 0, 1.5); const a = F.x - sg * 11.4 * (.3 + .7 * F.k); map(-sg * 1.32, 0); line([a, gy - 2, F.x, 0], wire, 1.8, .2); } }
    ell(-13 + hs * .55 + sw * .4, -34, 13, 10.5, H, null); ell(9 + hs * .3 + sw * .4, -36, 15, 11, H, null); ell(sg * 20 * nk + 2, -30, 11, 8, H, null);
    for (const [u, v, r] of [[-15, -41, 7], [12, -44, 8], [-1, -56, 6]]) line([u - r + hs, v + 1, u + hs, v - r * .7, u + r + hs, v + 1], L, 1.5, .2);
    for (const q of [-1, 1]) { map(q * .46, -17 - Math.max(0, -f.brow) * 2.4 + Math.max(0, f.brow) * 2, 0, 7); if (F.on) brow(q, F.x, F.y, 7 * (.4 + .6 * F.k), f.brow, H, 4.6); }
  });
}

// ---- the whole person -------------------------------------------------------------------------------------------------------
const J = { x: 0, y: 0 }, Kn = { x: 0, y: 0 };
// two bones from a to h. pick: which way the joint goes, a number to beat for each side. keep: what it did last time, so it does not flicker
function bend(ax, ay, hx, hy, l1, l2, pick, st, key) {
  const dx = hx - ax, dy = hy - ay, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 2, l1 + l2 - .01), a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), b = Math.atan2(dy, dx); let best = 1, bs = -1e9;
  for (const e of [1, -1]) { const x = ax + Math.cos(b + a * e) * l1, y = ay + Math.sin(b + a * e) * l1, v = pick(x, y) + (st && st[key] === e ? 7 : 0); if (v > bs) { bs = v; best = e; J.x = x; J.y = y; } } if (st) st[key] = best; return J;
}
const limb = (sx, sy, jx, jy, ex, ey, w, fill, ln, lw = 1.7) => { const a = jx - sx, b = jy - sy, p = ex - jx, q = ey - jy; if ((a * p + b * q) / ((Math.hypot(a, b) * Math.hypot(p, q)) || 1) < .45) { // folded: two pieces, one skin
  const i = B.i; for (let k = 0; k < 2; k++) { const z = k ? 2.2 : 0; B.i = i; rib([sx, sy, jx, jy], [w[0] - z, w[1] - z], fill, k ? null : ln, lw, .3, k ? .2 : .5); rib([jx, jy, ex, ey], [w[1] - z, w[2] - z], fill, k ? null : ln, lw, .3, k ? .1 : .5); } return; }
  rib([sx, sy, lerp(sx, jx, .72), lerp(sy, jy, .72), lerp(jx, ex, .28), lerp(jy, ey, .28), ex, ey], [w[0], w[1], w[1], w[2]], fill, ln, lw, .4, .5); };

export function person(who, p, o = {}) {
  const D = DIM[who], w = o.wear ? { ...WEAR[who], ...o.wear } : WEAR[who], M = who === 'm', br = o.breath || 0, st = o.st || (o.st = {}); seed(M ? 40 : 90);
  const sg = p.turn < 0 ? -1 : 1, ta = Math.min(1, Math.abs(p.turn)), cw = Math.cos(ta * 1.12), wd = lerp(1, .84, ta), sit = clamp(p.sit || 0), hx = p.hx, hy0 = p.hy, flo = sit > .3 ? 0 : clamp((100 - Math.max(p.fay, p.fby)) / 60), rise = (D.up || 0) * (1 - sit) * (1 - flo), hy = hy0 - rise; // she stands a little taller than the numbers say
  if (sit > .5) st.seat = st.seat || sg; else if (sit < .3) st.seat = 0; const ls = st.seat || sg; // sitting down, only the top half turns round
  // a hand that is asked for more than an arm: she leans first
  let lean = p.lean; { const X = p.ax < 0 ? 0 : 0; for (const [tx, ty, sx] of [[p.ax, p.ay, -D.sw * cw], [p.bx, p.by, D.sw * cw]]) { const dx = tx + hx - (hx + Math.sin(p.lean) * D.tor + sx), dy = ty + rise + D.tor * .86, e = Math.hypot(dx, dy) - (D.a1 + D.a2); if (e > 0) lean += clamp(e / D.tor * Math.sign(dx) * .8, -.2, .2); } }
  const sn = Math.sin(lean), cs = Math.cos(lean), T = D.tor + br * 1.4, nx = hx + sn * T + p.bend, ny = hy - cs * T, mx = hx + sn * T * .5 - p.bend * .3, my = hy - cs * T * .5;
  // a point on the back: u 0 hip, 1 neck, v to the side
  const sp = (u, v) => { const a = u < 0 ? hx + sn * T * u : (1 - u) * (1 - u) * hx + 2 * u * (1 - u) * (2 * mx - (hx + nx) / 2) + u * u * nx, b = u < 0 ? hy - cs * T * u : (1 - u) * (1 - u) * hy + 2 * u * (1 - u) * (2 * my - (hy + ny) / 2) + u * u * ny; return [a + cs * v, b + sn * v]; };
  const top = o.coat || w.top, topD = o.coat ? mix(o.coat, '#1d1a2c', .42) : w.topD, longCoat = !!o.coat;

  // ---- legs
  const leg = (q, fx, fy) => {
    const sx = hx + q * D.hip * lerp(1, .55, ta), sy = hy - 2, qs = smooth(clamp(ta * 1.5)); let X = hx + fx, Y = hy0 + fy - 9; { const dx = X - sx, dy = Y - sy, d = Math.hypot(dx, dy), m = (D.th + D.sh) * .998; if (d > m) { const e = Math.min(d, m * 1.03) / d; X = sx + dx * e; Y = sy + dy * e; } }
    const dir = ta > .22 ? ls : q; const midx = (sx + X) / 2, midy = (sy + Y) / 2; bend(sx, sy, X, Y, D.th, D.sh, (x, y) => (x - midx) * dir + (midy - y) * 1.5, st, 'k' + q); let kx = J.x, ky = J.y;
    if (sit > .01) { const Kx = sx + lerp(q * 9, ls * D.th * .92, qs) + (q * ls > 0 ? -3 : 3) * ls * qs, Ky = sy + lerp(30, 3, qs), fX = Kx + lerp(q * 1, ls * 5 + (q * ls > 0 ? 9 : -5) * ls, qs), fY = Ky + D.sh - (M ? 9 : 2); kx = lerp(kx, Kx, sit); ky = lerp(ky, Ky, sit); X = lerp(X, fX, sit); Y = lerp(Y, fY, sit); }
    return { q, sx, sy, kx, ky, X, Y };
  };
  const LA = leg(-1, p.fax, p.fay), LB = leg(1, p.fbx, p.fby), order = ls > 0 ? [LB, LA] : [LA, LB];
  const drawLeg = (l, far) => {
    const col = far ? mix(w.leg, '#231f30', .25) : w.leg, W = D.limb, ft = D.foot, k = lerp(.62, 1, clamp(ta * 1.8)) * (ta > .22 ? ls : l.q), Y = l.Y + 9;
    limb(l.sx, l.sy, l.kx, l.ky, l.X, l.Y, [W + (M ? 3 : 6), W, W - (M ? 5 : 6)], col, mix(w.leg, '#1c1826', .55), 1.5); if (M) { rib([l.X, l.Y - 15, l.X, l.Y + 1], [18, 17], w.shoe, '#231a1c', 1.5, .3, .1); line([l.X - 7, l.Y - 13, l.X + 7, l.Y - 14], mix(w.shoe, '#ffffff', .2), 1.4, .3); }
    if (sit > .5 && ta < .6 && (!M || longCoat)) { const q = Math.min(1, (.6 - ta) * 5); B.g.globalAlpha = q; ell(l.kx, l.ky + 1, W * .56, W * .46, col, null); line([l.kx - W * .52, l.ky + 3, l.kx, l.ky - W * .46, l.kx + W * .52, l.ky + 3], mix(w.leg, '#1c1826', .55), 1.5); B.g.globalAlpha = 1; }
    blob([l.X - 9 * ft * Math.sign(k), Y - 12, l.X + 5 * ft * k, Y - 13, l.X + 15 * ft * k, Y - 7, l.X + 21 * ft * k, Y - 1, l.X + 19 * ft * k, Y + 2, l.X - 9 * ft * Math.sign(k), Y + 2], w.shoe, '#231a1c', 1.5, .3);
  };
  // cloth over both thighs, drawn as one piece: the outlines first, then the paint over the inner lines
  const lap = (u, w0, w1, col, D2) => { for (let pass = 0; pass < 2; pass++) { for (const l of order) { const ex = lerp(l.sx, l.kx, u), ey = lerp(l.sy, l.ky, u); rib([lerp(l.sx, hx, .5), l.sy - 6, lerp(l.sx, ex, .5), lerp(l.sy, ey, .5), ex, ey], [w0, (w0 + w1) / 2, w1], col, pass ? null : D2, 1.9, pass ? 0 : .4, .16); } if (pass) { const a = LA, b = LB; poly([a.sx, a.sy, b.sx, b.sy, lerp(b.sx, b.kx, u), lerp(b.sy, b.ky, u), lerp(a.sx, a.kx, u), lerp(a.sy, a.ky, u)], col, null, 0, 0); } } };

  // ---- arms
  const arm = (isA) => {
    const q = isA ? -1 : 1, near = q * sg < 0, [sx0, sy] = sp(.86, q * (D.sw - 5) * cw), reach = D.a1 + D.a2; let tx = hx + (isA ? p.ax : p.bx), ty = hy0 + (isA ? p.ay : p.by), sx = sx0;
    const lo = (isA ? p.ay : p.by), hang = smooth(clamp((lo + 22) / 24)) * smooth(clamp((Math.abs(isA ? p.ax : p.bx) - 8) / 10)) * smooth(clamp((78 - Math.abs(isA ? p.ax : p.bx)) / 16)) * (o.noHang || o.work ? 0 : 1);
    if (hang > 0) { const fx = isA ? p.fax : p.fbx, sw = sit > .5 ? 0 : clamp(-(fx - q * 14) * .42, -30, 30), HX = sx + q * 5 * cw + sw - lean * 14 + (sit > .5 ? sg * 44 * ta + q * 4 : 0), HY = sy + reach * (sit > .5 ? lerp(.97, .8, ta) : .992) - Math.abs(sw) * .16; tx = lerp(tx, HX, hang); ty = lerp(ty, HY, hang); }
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); if (d > reach * .985) { const e = Math.min(9, d - reach * .985); sx += dx / d * e; dx = tx - sx; dy = ty - sy; d = Math.hypot(dx, dy); if (d > reach * .985) { tx = sx + dx / d * reach * .985; ty = sy + dy / d * reach * .985; } }
    const back = ta > .45 ? -sg : q, fs = Math.min(lerp(.7, 1, smooth(d / reach / .85)), lerp(Math.max(.55, Math.hypot(d / 2, M ? 15 : 19) / (reach / 2)), 1, smooth((ta - .35) / .3))); bend(sx, sy, tx, ty, D.a1 * fs, D.a2 * fs, (x, y) => (y - sy) * 1 + (x - sx) * back * .62, st, isA ? 'a' : 'b');
    return { isA, near, sx, sy, jx: J.x, jy: J.y, X: tx, Y: ty, an: Math.atan2(ty - J.y, tx - J.x), hang };
  };
  const drawArm = (a, part = 0) => { // part 1: only from the elbow on, for a far hand that comes round the front
    const s = M ? .84 : 1.02, col = a.near || ta < .45 ? top : mix(top, topD, .4), worn = a.isA ? o.gloveA : o.gloveB, held = a.isA ? o.holdA : o.holdB, wx = a.X - Math.cos(a.an) * D.wrist, wy = a.Y - Math.sin(a.an) * D.wrist, an = a.an + (a.isA ? p.ha : p.hb), hxx = a.X + Math.cos(a.an) * 5, hyy = a.Y + Math.sin(a.an) * 5;
    if (worn) worn(hxx, hyy, an); else smallHand(hxx, hyy, an, s, w.skin, w.skinD, !!held); if (held) { held(hxx, hyy, an); grip(hxx, hyy, an, s, w.skin, w.skinD); }
    if (part && !o.short) limb(a.jx, a.jy, lerp(a.jx, wx, .4), lerp(a.jy, wy, .4), lerp(a.jx, wx, .7), lerp(a.jy, wy, .7), D.arm, col, topD); if (o.short) { const A3 = D.arm.map((v) => v * .8), ex = lerp(a.sx, a.jx, .72), ey = lerp(a.sy, a.jy, .72); limb(a.sx, a.sy, a.jx, a.jy, a.X - Math.cos(a.an) * 4, a.Y - Math.sin(a.an) * 4, A3, w.skin, w.skinD); rib([a.sx, a.sy, lerp(a.sx, ex, .5), lerp(a.sy, ey, .5), ex, ey], [D.arm[0], D.arm[0] * 1.03, D.arm[0] * 1.06], col, topD, 1.7, .4, .12); } else limb(part ? a.jx : a.sx, part ? a.jy : a.sy, part ? lerp(a.jx, wx, .3) : a.jx, part ? lerp(a.jy, wy, .3) : a.jy, wx, wy, D.arm, col, topD);
    if (!o.short) { const cx = wx - Math.cos(a.an) * 6, cy = wy - Math.sin(a.an) * 6, r = D.arm[2] * .5; line([cx - Math.sin(a.an) * r, cy + Math.cos(a.an) * r, cx + Math.cos(a.an) * 1.5, cy + Math.sin(a.an) * 1.5, cx + Math.sin(a.an) * r, cy - Math.cos(a.an) * r], topD, 1.4, .2); }
    if (!part && (a.near || ta < .45)) { const r = D.arm[0] * .5; at(a.sx, a.sy, 0, 1, () => { const g = B.g; g.beginPath(); g.ellipse(-(a.isA ? -1 : 1) * r * .42 * cw, 0, r * .95, r * 1.02, 0, 0, 6.2832); g.fillStyle = c(col); g.fill(); }); } // the seam of the shoulder is cloth, not a line
  };

  // ---- the order of things
  const NTx = nx + Math.sin(lean * .5 + p.tilt * .5) * D.neck + p.neckx * .5, NTy = ny - D.neck + p.nod * .5, rot = p.tilt + lean * .35, HX = NTx + Math.sin(rot) * D.chin + p.neckx * .5, HY = NTy - Math.cos(rot) * D.chin + p.nod * .5;
  const A = arm(true), Bm = arm(false), arms = [A, Bm], face = (a) => Math.hypot(a.X - HX, (a.Y - HY - 14)) < (M ? 44 : 40) && a.Y > HY - 14 && !o.noFace, over = (a) => { const [cx] = sp(clamp((hy - a.Y) / T), 0); return a.hang < .5 && a.Y < hy + 6 && (a.X - cx) * sg < D.sw * 1.05 && (a.X - cx) * sg > -D.sw * .7 && a.Y > ny + 4; }, side = ta >= .45, far = arms.find((a) => !a.near), nearA = arms.find((a) => a.near);
  if (o.work) { drawArm(A); drawArm(Bm); } else if (!o.noArms && side) drawArm(far);
  if (!o.noLegs) { drawLeg(order[0], true); drawLeg(order[1], false); }
  if (!o.noLegs || M) { if (M && !longCoat) { const va = Math.min(LA.ky - LA.sy, LB.ky - LB.sy); if (va > 40) { const u = 1, xa = lerp(LA.sx, LA.kx, u), xb = lerp(LB.sx, LB.kx, u), y = hy + 88, cx = (xa + xb) / 2, r = Math.max(34 * wd, Math.abs(xb - xa) / 2 + 17); blob([hx - 29 * wd, hy - 8, hx + 29 * wd, hy - 8, lerp(hx, cx, .5) + r * .97, hy + 36, cx + r, y - 3, cx + r - 5, y, cx, y + 3, cx - r + 5, y, cx - r, y - 3, lerp(hx, cx, .5) - r * .97, hy + 36], w.skirt, w.skirtD, 1.9, .4); } else { dot(hx, hy - 4, 25 * wd, w.skirt); lap(1, 50 * wd, 42, w.skirt, w.skirtD); } } else if (longCoat && (sit > .3 || flo > .5)) { if (flo > .5) { const fy = hy + Math.max(p.fay, p.fby) + 1; blob([hx - sg * 34, hy - 26, hx - sg * 46, fy - 12, hx - sg * 62, fy - 1, hx - sg * 20, fy + 3, hx + sg * 34, fy + 1, hx + sg * 62, fy - 8, hx + sg * 40, hy - 12], mix(top, topD, .3), topD, 1.8); line([hx - sg * 24, hy - 4, hx - sg * 30, fy - 12, hx - sg * 46, fy - 3], topD, 1.7, .4); line([hx - sg * 6, hy + 2, hx - sg * 8, fy - 3], topD, 1.7, .4); } lap(.8, 52 * wd, M ? 44 : 40, top, topD); } }
  rib([nx, ny + 12, NTx, NTy, lerp(NTx, HX, .4), lerp(NTy, HY, .4)], M ? [21, 19, 19] : [25, 23, 22], M ? w.skinD : o.short ? mix(w.skin, w.skinD, .4) : longCoat ? w.top : mix(w.top, w.topD, .3), M || o.short ? null : w.topD, 1.6, .3);
  { // the body, one closed line from collar to hem and back
    const hem = longCoat ? (M ? -.5 : -.62) * (1 - Math.max(sit * .82, flo * .84)) : M ? -.1 : -.07, P = [], C = M ? [[1.02, 9], [.965, 18], [.86, 26.5], [.6, 28], [.25, 31], [hem * .5, 34], [hem, longCoat ? 44 : 36]] : [[1.02, 12], [.965, 24], [.87, 33.5], [.6, 32], [.25, 29.5], [hem * .5, longCoat ? 32 : 29], [hem, longCoat ? 38 : 29.5]];
    const f = (u, v, q) => { const k = u > .8 ? lerp(1, cw, .55) : wd, [a, b] = sp(u, q * (v + (u < .8 && u > .3 ? br * .8 : 0)) * k); P.push(a, b); }; for (const [u, v] of C) f(u, v, 1); { const [u, v] = C[C.length - 1]; f(u - .012, v - 5, 1); f(u - (longCoat ? .03 : .022), 0, 1); f(u - .012, v - 5, -1); } for (let i = C.length - 1; i >= 0; i--) f(C[i][0], C[i][1], -1); blob(P, top, topD, 2, .4);
    const fx = Math.sin(p.turn * 1.1) * 26 * wd; // the middle of the front, going round with her
    if (!o.back) { const ln = (L, col, lwd, wob = .4) => { const q = []; for (let i = 0; i < L.length; i += 2) q.push(...sp(L[i], L[i + 1])); line(q, col, lwd, wob); };
      if (M) { const col = w.under, N0 = fx * .5; if (!longCoat) { for (const q of [-1, 1]) { const Q = []; for (const [u, v] of [[1.03, q * 3], [1.0, q * 11 * wd], [.93, q * 15 * wd], [.895, q * 7]]) Q.push(...sp(u, clamp(v + N0, -17 * wd, 17 * wd))); blob(Q, col, '#b5a88c', 1.3, .3); } } ln([longCoat ? 1 : .9, N0, .5, fx, hem + .02, fx * 1.05], topD, 1.8); for (let i = 0; i < 3; i++) { const [a, b] = sp(.72 - i * .27, fx + 6); dot(a, b, 2.5, topD); } }
      else { if (longCoat) { ln([.98, fx * .4, .5, fx, hem + .02, fx * 1.05], topD, 1.8); ln([.99, fx * .4 - 12, .86, fx * .7 - 2], topD, 1.8); ln([.99, fx * .4 + 12, .86, fx * .7 + 2], topD, 1.8); } else if (!o.short) for (const u of [.68, .4]) ln([u, -22 * wd, u - .015, 0, u, 22 * wd], mix(top, '#ffffff', .22), 1.7, .5); } }
    if (!longCoat) { const q = []; for (const v of [-1, 0, 1]) q.push(...sp(hem + (M ? .085 : .06) - (v ? 0 : .01), v * (M ? 34 : 27) * wd)); line(q, topD, 1.4, .4); }
    if (!M && !o.short) { const a = [nx, ny + 6, lerp(nx, NTx, .72), lerp(ny, NTy, .72)]; rib([a[0], a[1], a[2], a[3]], [29, 26], longCoat ? w.top : mix(w.top, w.topD, .22), w.topD, 1.5, .3, .3); }
  }
  if (o.lanyard) { const a = sp(.97, -9), b = sp(.97, 9), q = sp(.4, Math.sin(p.turn * 1.1) * 22), q2 = [q[0] + 1, q[1] + 4]; line([a[0], a[1], q[0], q[1]], '#8a5a63', 2.6, .3); line([b[0], b[1], q[0], q[1]], '#8a5a63', 2.6, .3); at(q2[0], q2[1], lean * .5, 1, () => { box(-11, 0, 22, 29, '#f3ecd8', '#6d6250', 1.5, 2); dot(0, 9, 4.4, '#8a8078'); line([-6, 20, 6, 20], '#8a8078', 1.6, .2); }); }
  if (o.scarf) rib([nx - 21 * wd, ny + 1, nx, ny + 7, nx + 21 * wd, ny + 1], [14, 18, 14], o.scarf, mix(o.scarf, '#5a4030', .4), 1.4, .4);
  const mine = (a) => !o.noArms && !o.work && (a.near || !side || over(a)), part = (a) => side && !a.near ? 1 : 0; for (const a of [far, nearA]) if (mine(a) && !face(a)) drawArm(a, part(a));
  const f = p; f.neck = 0; f.sway = o.sway || 0; f.back = o.back; (M ? headM : headT)(HX, HY, M ? .9 : 1, rot, f, w);
  for (const a of [far, nearA]) if (!o.noArms && !o.work && face(a)) drawArm(a, part(a) && !over(a) ? 1 : part(a));
  o.head = o.head || {}; o.head.x = HX; o.head.y = HY; o.hands = o.hands || [{}, {}]; o.hands[0].x = A.X; o.hands[0].y = A.Y; o.hands[1].x = Bm.X; o.hands[1].y = Bm.Y; return o.head;
}

const KEYS = Object.keys(BASE), eo = (t) => 1 - Math.pow(1 - t, 3), io = (t) => t * t * (3 - 2 * t), eb = (t) => { const q = t - 1; return 1 + 2 * q * q * q + 1 * q * q; };
export class Actor {
  constructor(who, x, y, s = 1, pose = {}) { this.who = who; this.x = x; this.y = y; this.s = s; this.cur = { ...BASE, ...STAND[who], ...pose }; this.from = { ...this.cur }; this.dst = { ...this.cur }; this.u = 1; this.d = 1; this.o = {}; this.clock = Math.abs(h(x | 0)) * 9; this.acc = 0; this.blink = 2; this.shown = { ...this.cur }; this.sway = 0; this.vx = 0; this.lx = x; this.sx = x; this.sy = y; this.br = 1; this.ease = eo; this.talk = 0; }
  // move to a pose: only the numbers given change
  to(p, d = .6, ease) { for (const k of KEYS) { this.from[k] = this.cur[k]; if (p[k] !== undefined) this.dst[k] = p[k]; } this.u = 0; this.d = Math.max(.01, d); this.ease = ease === 'over' ? eb : ease === 'lin' ? (t) => t : d > .7 ? io : eo; return this; }
  set(p) { for (const k of KEYS) if (p[k] !== undefined) this.cur[k] = this.dst[k] = this.from[k] = p[k]; this.u = 1; return this; }
  get still() { return this.u >= 1; }
  // where the head is, in the scene. words hang from here
  get hx() { return this.sx + (this.o.head ? this.o.head.x : 0) * this.s; }
  get hy() { return this.sy + (this.o.head ? this.o.head.y : HEADY[this.who]) * this.s; }
  update(dt) {
    this.clock += dt; if (this.u < 1) { this.u = Math.min(1, this.u + dt / this.d); const e = this.ease(this.u); for (const k of KEYS) this.cur[k] = lerp(this.from[k], this.dst[k], e); }
    this.acc += dt; if (this.acc < 1 / 13) return; const st = this.acc; this.acc = 0; const s = this.shown; for (const k of KEYS) s[k] = this.cur[k];
    this.vx = lerp(this.vx, (this.x - this.lx) / st, .5); this.lx = this.x; this.sx = this.x; this.sy = this.y; this.sway = lerp(this.sway, clamp(-this.vx * .025 - this.cur.tilt * 7, -7, 7), .4);
    this.o.breath = Math.sin(this.clock * 1.9 * this.br) * .5 + .5; s.nod += Math.sin(this.clock * 1.9 * this.br - .6) * .8; s.tilt += Math.sin(this.clock * .7) * .012; if (this.talk > 0) { this.talk -= st; s.o = Math.max(s.o, .22 + .26 * Math.abs(Math.sin(this.clock * 9))); }
    this.blink -= st; if (this.blink < 0) { s.lid = Math.min(s.lid, .05); if (this.blink < -.13) this.blink = 2 + 3.4 * Math.abs(h(this.clock * 10 | 0)); }
  }
  draw(o) { const q = o ? Object.assign(this.o, o) : this.o; q.sway = this.sway; at(this.sx, this.sy, 0, this.s, () => person(this.who, this.shown, q)); }
}

// his mum. the same nose. she has done the buttons up one wrong
export function mum(x, y, s, f = {}) { at(x, y, 0, s, () => { seed(77); const C = '#7d9a86', D = '#4a6354', b = f.breath || 0;
  for (const q of [-1, 1]) { rib([q * 17, -70, q * 18, -8], [23, 19], '#5b4a52', '#2f2630', 1.5, .4, .1); blob([q * 18 - 14, 1, q * 18 - 13, -13, q * 18 + 7, -14, q * 18 + 19, -5, q * 18 + 18, 1], '#b0685a', '#5e2f28', 1.5, .3); dot(q * 18 + 9, -10, 5, '#f3e4c2'); }
  rib([0, -58, 0, -110, 0, -150], [98, 86, 74], '#8a6f8a', '#4f3a50', 1.8, .4, .1); for (let i = 0; i < 9; i++) dot(-34 + (i * 29) % 70, -66 - (i % 3) * 20, 2.6, '#cdb6cc');
  rib([0, -96, 1, -170, 0, -238 - b], [104, 92, 62], C, D, 2, .5, .15); line([3, -232, 5, -98], D, 1.7); for (let i = 0; i < 4; i++) dot(10 + (i % 2) * 3, -212 + i * 32, 4.4, '#f3e4c2'); line([-5, -198, 10, -180], D, 1.4); box(-34, -132, 26, 22, null, D, 1.4, 2);
  headT(f.hx || 0, -294 - b, .9, f.rot || -.04, { ...BASE, turn: -.4, m: .4, neck: 0, ...f }, { ...WEAR.t, hair: '#ded9d8', hairL: '#ffffff' }); poly([-7, -250, 9, -251, 10, -239, -6, -238], '#fbf6ea', '#a59a80', 1.3); // the label is out
  if (f.tea !== 0) { rib([-30, -222, -52, -176, -20, -158], [25, 22, 17], C, D, 1.7, .4, .3); rib([30, -222, 54, -178, 22, -160], [25, 22, 17], C, D, 1.7, .4, .3); f.cup?.(2, -150); ell(-15, -160, 9, 8, WEAR.t.skin, WEAR.t.skinD, 1.4); ell(18, -161, 9, 8, WEAR.t.skin, WEAR.t.skinD, 1.4); } else { rib([-32, -222, -50, -170, -46, -122], [25, 22, 17], C, D, 1.7, .4, .3); rib([32, -222, 50, -170, 46, -122], [25, 22, 17], C, D, 1.7, .4, .3); ell(-46, -114, 9, 9, WEAR.t.skin, WEAR.t.skinD, 1.4); ell(46, -114, 9, 9, WEAR.t.skin, WEAR.t.skinD, 1.4); } }); }

// ---- hands, close ----------------------------------------------------------------------------------------------------------
// fingers point up from the wrist at (0,0). curl 0 open .. 1 closed, spread, thumb out
const FB = [-25, -92, -13, 66, 15, -9, -99, -4, 78, 16, 8, -96, 4, 72, 15.5, 23, -84, 14, 54, 13.5];
export function hand(x, y, ang, s, who, o = {}) { tint(who === 'm' ? 'mabel' : 'theo', x, y, 240 * s, () => paintHand(x, y, ang, s, who, o)); }
function paintHand(x, y, ang, s, who, o) {
  const w = WEAR[who], sk = w.skin, sd = w.skinD, cu = o.curl || 0, sp = o.spread ?? 1, fl = o.flip ? -1 : 1, slim = who === 't' ? 1.13 : 1, th = o.thumb ?? .5, ln = who === 't' ? '#4f2a1c' : '#b9775a';
  at(x, y, ang, s * fl, () => {
    const F = (i, over) => { const q = i * 5, bx = FB[q], by = FB[q + 1] * slim, a = FB[q + 2] * .022 * sp, l = FB[q + 3] * slim, wd = FB[q + 4], k = cu * (o.point && i === 0 ? .06 : 1) * (o.pts ? o.pts[i] : 1); const mx = bx + Math.sin(a) * l * .5, my = by - Math.cos(a) * l * .5 * (1 - k * .45), tx = bx + Math.sin(a) * l * (1 - k * .45), ty = by - Math.cos(a) * l * (1 - k * 1.05); rib([bx, by + 12, mx, my, tx, ty], [wd + 1.5, wd, wd - 3], sk, ln, 1.7, .4); if (k < .5 && !o.palm) ell(tx, ty + 1, 3.6, 4.8, mix(sk, '#ffffff', .35), null); else if (k > .5) line([mx - 5, my - 3, mx + 5, my - 3], ln, 1.2, .3); };
    if (!o.noThumb && !o.thumbFront) rib([-24, -28, -44 - th * 8, -52, -50 - th * 16, -76 - th * 4], [24, 18, 13], sk, ln, 1.7, .4);
    for (let i = 3; i >= 0; i--) F(i); blob([-24, 4, -30, -34, -33, -78 * slim, -28, -99 * slim, 0, -106 * slim, 27, -94 * slim, 31, -70 * slim, 24, -30, 21, 4], sk, null, 0, .5); line([31, -70 * slim, 24, -30, 21, 2], ln, 1.8, .5); line([-33, -78 * slim, -30, -34, -24, 2], ln, 1.6, .5);
    if (o.palm) { line([-22, -72, 0, -62, 24, -74], ln, 1.6, .5); line([-24, -60, -6, -44, -8, -20], ln, 1.6, .5); } else for (let i = 0; i < 4; i++) line([FB[i * 5] - 4, FB[i * 5 + 1] * slim + 9, FB[i * 5] + 4, FB[i * 5 + 1] * slim + 8], ln, 1.2, .4);
    if (o.thumbFront) rib([-22, -24, -28 + th * 14, -58, -10 + th * 30, -82], [24, 19, 14], sk, ln, 1.7, .4);
    const c1 = o.bareArm ? sk : o.sleeve || w.top; rib([0, -10, 0, 40, 0, (o.len ?? 980) * .3 + 4, 0, o.len ?? 980], who === 'm' ? [62, 66, 88, o.len ? 66 : 118] : [54, 58, 70, o.len ? 58 : 104].map((v) => o.bareArm ? v * .82 : v), c1, o.bareArm ? ln : w.topD, 2.2, .6, .1); if (!o.bareArm) { for (let i = -3; i < 4; i++) line([i * 8.5, -6, i * 8.6, 16], w.topD, 1.3, .4); line([-30, 21, 0, 24, 30, 20], w.topD, 1.7, .5); } else line([-14, 2, 0, 5, 13, 1], ln, 1.3, .4);
  });
}
