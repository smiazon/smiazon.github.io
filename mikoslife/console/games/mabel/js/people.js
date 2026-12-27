// Mabel (small, a bell of dark hair, a cardigan too big for her) and Theo (long, a question mark with a cloud on top).
// One rig of curves: a pose is a list of numbers, Actor moves between poses on twelves, breathes, blinks and looks at things.
import { B, K, c, n, h, seed, blob, poly, rib, line, ell, dot, brush, at, lerp, clamp, mix, tint } from './brush.js';
const DIM = { m: { th: 50, sh: 52, tor: 88, neck: 40, a1: 48, a2: 46, sw: 27, hip: 15, limb: 25, leg: 23 }, t: { th: 98, sh: 98, tor: 142, neck: 58, a1: 86, a2: 82, sw: 33, hip: 15, limb: 25, leg: 27 } };
export const BASE = { lean: 0, bend: 0, tilt: 0, turn: .35, hx: 0, hy: 0, ax: -26, ay: 6, bx: 26, by: 6, ea: 1, eb: -1, fax: -15, fay: 113, fbx: 15, fby: 113, ka: 1, kb: 1, gx: 0, gy: 0, lid: .86, brow: 0, m: .1, o: 0, blush: 0, ha: 0, hb: 0, nod: 0, neckx: 0 };
export const STAND = { m: { ax: -36, ay: 20, bx: 36, by: 20 }, t: { ax: -40, ay: 44, bx: 40, by: 44, fax: -18, fay: 208, fbx: 18, fby: 208 } };
export const WEAR = { m: { top: K.gold, topD: K.goldD, under: K.cream, leg: '#4b4a63', shoe: '#7a4a35', skin: K.skinM, skinD: K.skinMd, hair: K.hairM, hairL: '#5d5c86' }, t: { top: K.blue, topD: K.blueD, under: K.blueD, leg: '#5b5361', shoe: '#3a3038', skin: K.skinT, skinD: K.skinTd, hair: K.hairT, hairL: '#5e4a4c' } };

const J = { x: 0, y: 0 };
function ik(ax, ay, hx, hy, l1, l2, e) { let dx = hx - ax, dy = hy - ay, d = Math.hypot(dx, dy) || 1; const m = (l1 + l2) * 1.02, q = d > m ? d / m : 1; l1 *= q; l2 *= q; const a = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), an = Math.atan2(dy, dx) + Math.acos(a) * e; J.x = ax + Math.cos(an) * l1; J.y = ay + Math.sin(an) * l1; return J; }

export function smallHand(x, y, ang, s, skin, skinD, open = 0) {
  at(x, y, ang, s, () => { blob([-7, -8, 5, -9, 17, -7 - open * 3, 23, -2, 21, 5, 12, 9 + open * 2, 0, 9, -7, 7], skin, skinD, 1.3, .4); rib([2, -6, 9, -13 - open * 4, 16, -14 - open * 6], [8, 7, 5], skin, skinD, 1.1, .3); line([11, 1, 21, 1], skinD, 1.1, .3); line([10, 5, 18, 5.5], skinD, 1, .3); });
}

// ---- heads ----------------------------------------------------------------------------------------------------------------
function eye(x, y, rx, ry, f, ink, lash, big) {
  const l = clamp(f.lid); if (l < .16) { line([x - rx, y + 1, x, y + ry * .45, x + rx, y + 1], ink, 2.3, .25); return; }
  const o = 1 - l, yo = y + ry * o * .5; ell(x, yo, rx, ry * (1 - o * .75), '#fbf4e6', null); const g = B.g; g.save(); g.beginPath(); g.ellipse(x, yo, rx, ry * (1 - o * .75), 0, 0, 6.2832); g.clip(); dot(x + f.gx * rx * .52, yo + f.gy * ry * .5, Math.min(rx, ry) * .74, '#1f1b22'); if (big) dot(x + f.gx * rx * .52 + 1.4, yo + f.gy * ry * .5 - 1.8, 1.1, '#ffffff', .9); g.restore();
  line([x - rx - .6, yo - ry * (1 - o * .75) * .25, x - rx * .3, yo - ry * (1 - o * .75) - .4, x + rx * .5, yo - ry * (1 - o * .75) * .92, x + rx + 1, yo - ry * .15], ink, 2.5, .25);
  if (lash) line([x + lash * rx, yo - ry * .2, x + lash * (rx + 4), yo - ry * .55], ink, 1.8, .2);
}
function mouth(x, y, w, f, dark, lip) {
  if (f.o > .08) { const o = f.o * w * .8, q = f.m * 4; blob([x - w * .8, y - q * .4, x, y - o * .35 + q * .2, x + w * .8, y - q * .4, x + w * .45, y + o * .7, x, y + o + q * .2, x - w * .45, y + o * .7], dark, null, 0, .3); if (f.o > .5) ell(x, y + o * .55, w * .34, o * .3, lip, null); return; }
  line([x - w, y - f.m * w * .5, x - w * .4, y + f.m * w * .24, x + w * .4, y + f.m * w * .24, x + w, y - f.m * w * .5], dark, 2.2, .25);
}
export function headM(x, y, s, rot, f, w = WEAR.m) {
  at(x, y, rot, s, () => {
    const t = f.turn, a = Math.abs(t), fx = t * 13, sk = w.skin, sd = w.skinD, H = w.hair, L = w.hairL, big = s > 1.6, sw = f.sway || 0;
    // the bell, and behind it nothing: this is her outline from across a street
    blob([-4 - t * 4, -60, 24 - t * 6, -55, 46 - t * 9, -34, 53 - t * 11, -4, 58 - t * 12 + sw, 22, 69 - t * 13 + sw * 1.6, 41, 69 - t * 13 + sw * 1.6, 41, 40 - t * 8 + sw, 47, 0, 46, -40 - t * 8 + sw, 47, -69 - t * 13 + sw * 1.6, 41, -69 - t * 13 + sw * 1.6, 41, -58 - t * 12 + sw, 22, -53 - t * 11, -4, -46 - t * 9, -34, -26 - t * 6, -55], H, '#14131c', 1.6);
    rib([2 - t * 4, -56, 8 - t * 6 + sw * .6, -72, 24 - t * 4 + sw * 1.4, -73], [9, 6, 1.5], H, null, 0, .4); rib([-3 - t * 4, -56, -6 - t * 6 + sw * .5, -67, 3 - t * 4 + sw, -74], [7, 5, 1.2], H, null, 0, .4);
    if (f.back) { for (let i = -3; i < 4; i++) line([i * 9, -54 + Math.abs(i) * 5, i * 15 + 2, -10, i * 17 + sw, 38], L, 1.3, .8); return; }
    if (f.neck !== 0) rib([fx * .3, 30, 0, 62], [21, 24], sd, null, 0, .3);
    const cx = fx + t * 5; blob([fx - 34 + (t < 0 ? t * -2 : 0), -16, fx - 37, 6, cx - 28, 28, cx - 9, 42, cx + 9, 42, cx + 28, 28, fx + 37, 6, fx + 34, -16, fx, -30], sk, sd, 1.5, .4);
    const g = B.g; if (f.blush > .02) { g.globalAlpha = f.blush * .62; if (t > -.6) ell(cx - 21 + t * 3, 20, 10, 6.5, '#e6806a', null); if (t < .6) ell(cx + 21 + t * 3, 20, 10, 6.5, '#e6806a', null); g.globalAlpha = 1; }
    for (let i = 0; i < 6; i++) if (!(i > 2 && t < -.55) && !(i < 3 && t > .55)) dot(cx + (i < 3 ? -21 : 21) + h(i) * 8, 15 + h(i + 9) * 4, 1.1, '#c07a58', .75);
    const nx = fx + t * (12 + 25 * a), ny = 11 + f.gy; if (a < .4) line([nx - 4, ny + 1, nx, ny + 4.5, nx + 4.5, ny + .5], '#b9775a', 2, .3); else { blob([nx - t * 7, ny - 7, nx + t * 3, ny - 3, nx + t * 6.5, ny + 2, nx + t * 2, ny + 6.5, nx - t * 8, ny + 6], sk, null, 0, .3); line([nx - t * 1, ny - 5, nx + t * 6.5, ny + 2, nx + t * 1.5, ny + 6.5, nx - t * 3, ny + 5], '#b9775a', 1.8, .3); }
    const e = 16 * (1 - a * .32), ex = fx + t * 9, ey = 3; const near = t >= 0 ? -1 : 1;
    if (!(a > .82 && near === -1)) eye(ex + e, ey, 6.6 * (near === 1 ? 1 : 1 - a * .4), 7.6, f, '#231f2b', 1, big); if (!(a > .82 && near === 1)) eye(ex - e, ey, 6.6 * (near === -1 ? 1 : 1 - a * .4), 7.6, f, '#231f2b', -1, big);
    const by = -13 - Math.max(0, -f.brow) * 2 + f.brow * 2; for (const q of [-1, 1]) if (!(a > .82 && q === -near)) line([ex + q * e - q * 7, by + f.brow * 4.5, ex + q * e, by - 1, ex + q * e + q * 7, by - f.brow * 3.5 + 1], '#2b2433', 3, .3);
    mouth(cx + t * 6, 28, 8.5, f, '#7d3230', '#d8766a');
    // locks and the fringe she cuts herself
    const li = fx - 31 + Math.max(0, t) * 11, ri = fx + 31 + Math.min(0, t) * 11;
    if (t > -.72) rib([-40 - t * 9 + Math.max(0, t) * 14, -30, li - 6, 2, li - 10 + sw * .6, 26, li - 16 + sw * 1.2, 43], [22 + Math.max(0, t) * 34, 14 + Math.max(0, t) * 18, 17 + Math.max(0, t) * 16, 12], H, null, 0, .4);
    if (t < .72) rib([40 - t * 9 + Math.min(0, t) * 14, -30, ri + 6, 2, ri + 10 + sw * .6, 26, ri + 16 + sw * 1.2, 43], [22 - Math.min(0, t) * 34, 14 - Math.min(0, t) * 18, 17 - Math.min(0, t) * 16, 12], H, null, 0, .4);
    blob([-46 - t * 8, -26, -30 - t * 5, -52, 0 - t * 4, -58, 30 - t * 5, -52, 46 - t * 8, -26, fx + 35, -13, fx + 24, -17, fx + 13, -13.5, fx + 1, -18, fx - 11, -13, fx - 23, -17, fx - 35, -12], H, null, 0, .4);
    for (let i = -2; i < 3; i++) line([i * 9 - t * 4, -52 + Math.abs(i) * 3, i * 13 + fx * .5, -34, i * 15 + fx, -19], L, 1.2, .5); if (t > -.6) line([-49 - t * 10, -22, -55 - t * 12, 8, -61 - t * 13 + sw, 34], L, 1.2, .6); if (t < .6) line([49 - t * 10, -22, 54 - t * 12, 8, 60 - t * 13 + sw, 34], L, 1.2, .6);
  });
}
const CURL = [-31, -30, 17, -20, -47, 19, 1, -55, 21, 22, -47, 18, 33, -29, 15, -8, -38, 18, 12, -36, 18];
export function headT(x, y, s, rot, f, w = WEAR.t) {
  at(x, y, rot, s, () => {
    const t = f.turn, a = Math.abs(t), fx = t * 9, sk = w.skin, sd = w.skinD, H = w.hair, L = w.hairL, big = s > 1.6, sw = f.sway || 0, sg = t < 0 ? -1 : 1;
    for (let i = 0; i < CURL.length; i += 3) ell(CURL[i] - t * 7 + sw * (1 - CURL[i + 1] / 60), CURL[i + 1], CURL[i + 2], CURL[i + 2], H, i < 15 ? '#120c0e' : null, 1.6); ell(-t * 30, -14, 17, 20, H, null); if (a < .4) { ell(-27, -14, 10, 15, H, null); ell(27, -14, 10, 15, H, null); }
    if (f.back) { ell(0, -10, 31, 34, H, null); for (let i = 0; i < 9; i++) { const u = h(i) * 26, v = -26 + h(i + 20) * 24; line([u - 5, v, u, v - 5, u + 5, v, u + 1, v + 4], L, 1.4, .6); } rib([0, 18, 0, 56], [24, 27], sd, null, 0, .3); return; }
    if (f.neck !== 0) rib([-t * 4, 24, -t * 2, 74], [21, 25], sd, null, 0, .3);
    if (a > .12) ell(fx - sg * 26 + t * 1, 4, 6, 9, sk, sd, 1.4); else { ell(-27, 3, 4.5, 8, sk, sd, 1.3); ell(27, 3, 4.5, 8, sk, sd, 1.3); }
    const cx = fx + t * 5; blob([fx - 25, -30, fx - 27, -4, cx - 22, 23, cx - 10, 42, cx + 9, 42, cx + 22, 23, fx + 27, -4, fx + 25, -30, fx, -40], sk, sd, 1.5, .4);
    const g = B.g; g.globalAlpha = .25 + f.blush * .4; if (t > -.6) ell(cx - 14, 17, 8, 5, '#c4603f', null); if (t < .6) ell(cx + 14, 17, 8, 5, '#c4603f', null); g.globalAlpha = 1;
    const e = 13 * (1 - a * .3), ex = fx + t * 7, ey = -4, near = t >= 0 ? -1 : 1;
    if (!(a > .84 && near === -1)) eye(ex + e, ey, 5.8 * (near === 1 ? 1 : 1 - a * .35), 6.4, f, '#160f12', 0, big); if (!(a > .84 && near === 1)) eye(ex - e, ey, 5.8 * (near === -1 ? 1 : 1 - a * .35), 6.4, f, '#160f12', 0, big);
    for (const q of [-1, 1]) if (!(a > .84 && q === -near)) rib([ex + q * e - q * 8, -17 + f.brow * 4.5, ex + q * e, -20 + f.brow, ex + q * e + q * 8, -17.5 - f.brow * 3], [4.5, 5.5, 3], H, null, 0, .3);
    // the nose: his whole profile hangs on it
    const nx = fx + t * (8 + 30 * a), ny = 14; rib([fx + t * 9, -8, fx + t * (10 + 18 * a), 5, nx, ny], [7, 10, 13], sk, null, 0, .3); if (a < .3) line([nx - 5, -2, nx - 6, ny + 1, nx, ny + 5, nx + 6, ny + 1], sd, 2, .3); else line([fx + t * (13 + 6 * a), -9, fx + t * (13 + 22 * a), 5, nx + sg * 6, ny + 1, nx - sg * 1, ny + 7, nx - sg * 8, ny + 6], '#4f2a1c', 2, .3);
    mouth(cx + t * 5, 29, 9.5, f, '#4a1c1c', '#b0584e');
    // wire glasses, always a little down his nose
    const gy = -2; if (!(a > .84 && near === -1)) ell(ex + e + t, gy, 11 * (near === 1 ? 1 : 1 - a * .3), 11, null, '#e8d9a8', 2); if (!(a > .84 && near === 1)) ell(ex - e + t, gy, 11 * (near === -1 ? 1 : 1 - a * .3), 11, null, '#e8d9a8', 2); line([ex - 2 + t, gy - 2, ex + t * 2, gy - 4, ex + 2 + t, gy - 2], '#e8d9a8', 1.8, .2); if (a > .12) line([ex - sg * (e + 10), gy - 2, fx - sg * 25, -1], '#e8d9a8', 1.8, .2);
    ell(fx - 13 + sw * .5, -34, 13, 11, H, null); ell(fx + 9 + sw * .5, -37, 15, 11, H, null); ell(fx + t * 24 + sw * .7, -29, 9, 8, H, null);
    for (let i = 0; i < 8; i++) { const u = h(i + 40) * 28 - t * 5, v = -46 + h(i + 60) * 14; line([u - 5, v + 1, u, v - 4, u + 5, v, u + 1, v + 4], L, 1.3, .5); }
  });
}

// ---- the whole person -------------------------------------------------------------------------------------------------------
export function person(who, p, o = {}) {
  const D = DIM[who], w = o.wear ? { ...WEAR[who], ...o.wear } : WEAR[who], M = who === 'm', br = o.breath || 0;
  seed(M ? 40 : 90); const hx = p.hx, hy = p.hy, sn = Math.sin(p.lean), cs = Math.cos(p.lean), nx = hx + sn * D.tor + p.bend, ny = hy - cs * D.tor - br * 1.6, mx = hx + sn * D.tor * .5 - p.bend * .25, my = hy - cs * D.tor * .5;
  const tw = 1 - Math.abs(p.turn) * .5, sg = p.turn < 0 ? -1 : 1, ax = nx - D.sw * tw, bx = nx + D.sw * tw, sy = ny + (M ? 15 : 20);
  const legs = !o.noLegs, sleeve = (sx, hdx, hdy, e, back) => {
    const X = hx + hdx, Y = hy + hdy; ik(sx, sy, X, Y, D.a1, D.a2, e); const jx = J.x, jy = J.y, an = Math.atan2(Y - jy, X - jx), cx = X - Math.cos(an) * (M ? 2 : 9), cy = Y - Math.sin(an) * (M ? 2 : 9);
    smallHand(X, Y, an + (back ? p.ha : p.hb), M ? .78 : 1.02, w.skin, w.skinD, o.open || 0);
    rib([sx, sy, jx, jy, cx, cy], M ? [D.limb + 6, D.limb + 2, D.limb + 7] : [D.limb + 5, D.limb, D.limb - 2], o.coat || (back ? mix(w.top, w.topD, .45) : w.top), w.topD, 1.7, .5, .3);
    line([cx - Math.cos(an) * 7 - Math.sin(an) * D.limb * .5, cy - Math.sin(an) * 7 + Math.cos(an) * D.limb * .5, cx - Math.cos(an) * 6, cy - Math.sin(an) * 6, cx - Math.cos(an) * 7 + Math.sin(an) * D.limb * .5, cy - Math.sin(an) * 7 - Math.cos(an) * D.limb * .5], w.topD, 1.5, .3);
    if (o.holdB && !back) o.holdB(X, Y, an); if (o.holdA && back) o.holdA(X, Y, an);
  };
  const leg = (sx, fx, fy, k, back) => { const X = hx + fx, Y = hy + fy; ik(sx, hy + 6, X, Y - 8, D.th, D.sh, k * -sg); const col = back ? mix(w.leg, '#1f1c2b', .3) : w.leg; const ft = (p.foot ?? sg) * (M ? 1 : 1.35); blob([X - 9 * ft, Y - 12, X + 6 * ft, Y - 12, X + 20 * ft, Y - 5, X + 23 * ft, Y + 2, X - 10 * ft, Y + 3, X - 12 * ft, Y - 4], w.shoe, '#231a1c', 1.5, .4); rib([sx, hy + 4, J.x, J.y, X, Y - 7], [D.leg + 7, D.leg, D.leg - 7], col, '#2a2738', 1.5); if (M) line([X - 7, Y - 17, X, Y - 16, X + 7, Y - 18], K.cream, 4, .3); };
  const farA = sg > 0; // the arm on the far side goes behind the body
  const arm = (isA, back) => { if (o.noArms) return; if (isA) sleeve(ax, p.ax, p.ay, p.ea, true); else sleeve(bx, p.bx, p.by, p.eb, false); };
  if (o.behind) o.behind(nx, ny);
  if (!o.armsFront) arm(!farA, true);
  if (legs) { const A = () => leg(hx - D.hip * tw, p.fax, p.fay, p.ka, sg > 0), Bq = () => leg(hx + D.hip * tw, p.fbx, p.fby, p.kb, sg < 0); if (sg > 0) { A(); Bq(); } else { Bq(); A(); } }
  const top = o.coat || w.top; if (!o.back) rib([nx + p.neckx * .6, ny - (M ? 16 : 34), nx, ny + 12], M ? [21, 26] : [22, 26], w.skinD, null, 0, .3);
  if (M) {
    const hem = o.coat ? 52 : 26; rib([hx - sn * hem, hy + hem, hx, hy, mx, my, nx, ny + 8], [84 + br * 2, 79 + br * 2, 68 + br * 3, 44], top, w.topD, 2, .5, .16); blob([nx - 13, ny + 1, nx + 13, ny + 1, nx + p.turn * 10 + 2, ny + 26, nx + p.turn * 8 - 3, ny + 25], w.under, null, 0, .4);
    line([nx + p.turn * 9, ny + 24, mx + p.turn * 14, my, hx - sn * hem + p.turn * 13, hy + hem - 3], w.topD, 2, .7); for (let i = 0; i < 3; i++) dot(lerp(mx, hx, i * .5) + p.turn * 14 + 5, lerp(my - 4, hy + 10, i * .5), 2.6, w.topD);
    line([hx - 38, hy + hem - 9, hx, hy + hem - 5, hx + 37, hy + hem - 10], w.topD, 1.4, .7); blob([hx - 30 + p.turn * 4, hy + 2, hx - 12 + p.turn * 4, hy + 3, hx - 13 + p.turn * 4, hy + 18, hx - 29 + p.turn * 4, hy + 17], mix(top, w.topD, .3), w.topD, 1.2);
  } else {
    const hem = o.coat ? 92 : 14; rib([hx - sn * hem, hy + hem, hx, hy, mx, my, nx, ny + 12], [o.coat ? 82 : 58, 56 + br * 2, 66 + br * 3, 56], top, w.topD, 2, .5, .16); rib([nx - 2, ny + 20, nx + p.neckx * .3, ny - 12], [30, 27], o.coat ? w.top : mix(top, w.topD, .35), w.topD, 1.6); for (let i = -1; i < 2; i++) line([nx + i * 7, ny + 12, nx + i * 6.5, ny - 9], w.topD, 1.1, .3);
    if (o.coat) { line([nx, ny + 22, mx + p.turn * 10, my + 10, hx + p.turn * 10, hy + hem - 4], w.topD, 2, .6); } else for (let i = 0; i < 4; i++) { const u = .2 + i * .2; line([lerp(nx, hx, u) - 20, lerp(ny + 20, hy, u) + 3, lerp(nx, hx, u) + 18, lerp(ny + 20, hy, u) + 5], mix(top, '#ffffff', .22), 1.6, 1); } line([hx - 27, hy + hem - 8, hx, hy + hem - 6, hx + 27, hy + hem - 8], w.topD, 1.5, .5);
  }
  if (o.over) o.over(nx, ny, hx, hy);
  const f = p; f.neck = 0; f.sway = o.sway || 0; f.back = o.back; const HX = nx + p.neckx + Math.sin(p.lean + p.tilt) * D.neck * .55, HY = ny - D.neck + p.nod;
  if (o.scarf && M) { rib([nx - 22, ny + 6, nx, ny + 13, nx + 22, ny + 4], [15, 18, 15], o.scarf, null, 0, .5); }
  if (o.armsFront) { (M ? headM : headT)(HX, HY, 1, p.tilt + p.lean * .35, f, w); arm(true); arm(false); }
  else { (M ? headM : headT)(HX, HY, 1, p.tilt + p.lean * .35, f, w); if (o.scarf && !M) rib([nx - 20, ny - 2, nx, ny + 6, nx + 20, ny - 3], [15, 18, 15], o.scarf, null, 0, .5); arm(farA, false); }
  o.head = o.head || {}; o.head.x = HX; o.head.y = HY; return o.head;
}

const KEYS = Object.keys(BASE), eo = (t) => 1 - Math.pow(1 - t, 3), eb = (t) => { const q = t - 1; return 1 + 2.2 * q * q * q + 1.2 * q * q; };
export class Actor {
  constructor(who, x, y, s = 1, pose = {}) { this.who = who; this.x = x; this.y = y; this.s = s; this.cur = { ...BASE, ...STAND[who], ...pose }; this.from = { ...this.cur }; this.dst = { ...this.cur }; this.u = 1; this.d = 1; this.o = {}; this.clock = Math.abs(h(x | 0)) * 9; this.acc = 0; this.blink = 2; this.shown = { ...this.cur }; this.sway = 0; this.vx = 0; this.lx = x; this.sx = x; this.sy = y; this.br = 1; this.ease = eo; }
  // move to a pose: only the numbers given change
  to(p, d = .6, ease) { for (const k of KEYS) { this.from[k] = this.cur[k]; if (p[k] !== undefined) this.dst[k] = p[k]; } this.u = 0; this.d = Math.max(.01, d); this.ease = ease === 'over' ? eb : ease === 'lin' ? (t) => t : eo; return this; }
  set(p) { for (const k of KEYS) if (p[k] !== undefined) this.cur[k] = this.dst[k] = this.from[k] = p[k]; this.u = 1; return this; }
  get still() { return this.u >= 1; }
  update(dt) {
    this.clock += dt; if (this.u < 1) { this.u = Math.min(1, this.u + dt / this.d); const e = this.ease(this.u); for (const k of KEYS) this.cur[k] = lerp(this.from[k], this.dst[k], e); }
    this.acc += dt; if (this.acc < 1 / 13) return; const st = this.acc; this.acc = 0; const s = this.shown; for (const k of KEYS) s[k] = this.cur[k];
    this.vx = lerp(this.vx, (this.x - this.lx) / st, .5); this.lx = this.x; this.sx = this.x; this.sy = this.y; this.sway = lerp(this.sway, clamp(-this.vx * .03 - this.cur.tilt * 9, -9, 9), .4);
    this.o.breath = Math.sin(this.clock * 1.9 * this.br) * .5 + .5; s.nod += Math.sin(this.clock * 1.9 * this.br - .6) * .8; s.tilt += Math.sin(this.clock * .7) * .012;
    this.blink -= st; if (this.blink < 0) { s.lid = Math.min(s.lid, .05); if (this.blink < -.13) this.blink = 1.6 + 3.4 * Math.abs(h(this.clock * 10 | 0)); }
  }
  draw(o) { const q = o ? Object.assign(this.o, o) : this.o; q.sway = this.sway; at(this.sx, this.sy, 0, this.s, () => person(this.who, this.shown, q)); }
}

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
    const c1 = o.sleeve || w.top; rib([0, -10, 0, 40, 0, 190], who === 'm' ? [62, 66, 88] : [54, 58, 70], c1, w.topD, 2.2, .6, .1); for (let i = -3; i < 4; i++) line([i * 8.5, -6, i * 8.6, 16], w.topD, 1.3, .4); line([-30, 21, 0, 24, 30, 20], w.topD, 1.7, .5);
  });
}
