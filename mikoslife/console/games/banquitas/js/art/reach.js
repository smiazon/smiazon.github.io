// Arms that know where the body is. After a pose has put the arms somewhere, reach() pushes elbows, forearms and hands out of the head, the
// muzzle, the shirt, the legs and the other arm, and keeps the bones their length. over() says, for the painter, what is in front of what.
import { J } from './pose.js';
/** half the width of a head at the cheeks, how far it reaches in front of its middle and behind, in centimetres, measured from the drawings (sim/headsize.js) */
const H = 'horse17.29.23 raccoon21.24.19 heron13.40.26 moose17.32.18 otter20.19.17 pug21.18.17 seal17.18.17 pigeon16.26.16 fox19.30.18 frog21.19.15 bull23.25.18 goat15.25.17 owl21.21.18 rat21.28.16 bear21.24.19 lynx19.18.17 skunk19.24.18 beaver20.19.17 crow16.32.16 hare17.18.17 turtle15.21.16 pelican13.42.14 cat19.17.17 porcupine22.23.20 sheep22.21.25 croc15.39.18 goose12.26.14 pig19.21.16 elephant24.26.16 giraffe13.25.16 wolf21.28.18 sturgeon17.33.19 hippo15.27.16 samoyed22.24.20 husky18.25.18 corgi17.24.18 shiba18.23.18 golden24.25.18 labrador23.25.16 dachshund22.31.16 poodle26.29.16 beagle24.25.16 dalmatian22.26.16 bulldog20.18.16 frenchie18.18.16 chihuahua17.22.16 greyhound12.33.16 iggy13.35.16 shepherd17.27.17 collie20.26.19 rottweiler22.24.16 doberman13.30.16 schnauzer16.26.17 westie21.23.20 yorkie20.22.19 basset22.27.16 newfie25.23.19 stbernard24.24.18 bernese24.24.18 boxer22.19.16 cocker25.25.18 bichon25.22.27 chow27.21.20 jackrussell16.25.16 afghan22.32.17 lion26.20.16 tiger19.20.16 leopard18.20.16 cheetah16.20.16 panther18.20.16 siamese18.18.16 persian22.19.19 panda20.22.18 polar18.26.18 redpanda20.22.18 koala26.22.18 sloth20.22.18 wombat20.22.18 redbear19.23.17 deer16.27.17 caribou15.27.17 zebra15.27.22 cow17.26.17 donkey16.27.17 llama15.25.19 camel14.27.17 rhino16.30.16 bison21.27.19 ram16.27.17 boar17.29.18 gazelle15.26.17 tapir15.30.16 mouse23.23.16 squirrel18.22.17 chipmunk19.22.16 hedgehog24.26.27 hamster21.20.17 guineapig24.21.18 lop25.20.17 mole17.30.16 badger18.27.17 ferret17.22.17 meerkat15.26.16 possum16.29.17 capybara16.24.16 bat16.20.17 armadillo14.30.18 anteater13.41.17 chinchilla20.20.18 kangaroo14.29.16 aardvark13.35.16 hyena17.25.17 coyote17.29.18 monkey25.18.16 gorilla18.18.17 silverback19.20.20 chimp24.19.16 mandrill21.27.18 baboon25.26.18 spidermonkey14.18.16 gibbon16.18.17 proboscis16.27.17 albino24.18.17 snowmonkey23.18.18 howler18.18.18 colobus24.18.17 goldmonkey25.18.20 capuchin20.18.16 squirrelmonkey19.17.16 cottontop19.18.17 liontamarin25.18.19 emperor17.21.16 marmoset27.18.17 orangutan24.18.19 lemur17.26.17 penguin16.23.16 duck15.26.16 rooster16.23.16 chick18.20.17 eagle15.23.16 parrot16.23.16 cockatoo16.23.16 toucan16.35.16 flamingo12.23.16 puffin16.23.16 turkey17.23.18 peacock17.23.18 ostrich13.26.16 swan12.26.16 gull16.26.16 robin16.22.16 bluejay16.23.16 walrus18.22.16 dolphin17.30.16 orca17.18.16 beluga17.19.16 shark17.25.16 octopus17.14.19 axolotl25.16.15 chameleon18.20.16 gecko18.20.15 platypus17.30.17 manatee17.20.16';
const HEADS = Object.fromEntries(H.split(' ').map((s) => { const m = s.match(/^([a-z]+)(\d+)\.(\d+)\.(\d+)$/); return [m[1], [m[2] / 100, m[3] / 100, m[4] / 100]]; })), DEF = [0.19, 0.24, 0.17];
export const headsFor = (SP) => { for (const k in SP) SP[k].hd = HEADS[k] || SP[k].hd || DEF; };
/** on: solve at all. head: heads drawn bigger than life (the party) */
export const reachSet = { on: true, head: 1 };
const HAND = 0.115, { sqrt, abs, min, max } = Math;

// the body, read from the points: the shirt is a plate with round edges, the head a post with a muzzle, the legs are posts
const M = { ux: 0, uy: 0, uz: 0, lx: 0, ly: 0, lz: 0, fx: 0, fy: 0, fz: 0, h: 0, w0: 0, w1: 0, r: 0, px: 0, py: 0, pz: 0, hx: 0, hy: 0, hz: 0, hux: 0, huy: 0, huz: 0, hfx: 0, hfy: 0, hfz: 0, hw: 0, hf: 0, hb: 0, G: 1 };
export function body(o, S) {
  const B = 0.82 + (S.build || 1) * 0.18, G = 0.72 + (S.build || 1) * 0.28, at = (j) => j * 3, p = 0, n = at(J.neck), a = at(J.shL), b = at(J.shR); M.G = G; M.px = o[p]; M.py = o[p + 1]; M.pz = o[p + 2];
  let x = o[n] - M.px, y = o[n + 1] - M.py, z = o[n + 2] - M.pz, l = sqrt(x * x + y * y + z * z); M.h = l; M.ux = x / l; M.uy = y / l; M.uz = z / l; x = o[a] - o[b]; y = o[a + 1] - o[b + 1]; z = o[a + 2] - o[b + 2]; l = sqrt(x * x + y * y + z * z); M.lx = x / l; M.ly = y / l; M.lz = z / l;
  M.fx = M.ly * M.uz - M.lz * M.uy; M.fy = M.lz * M.ux - M.lx * M.uz; M.fz = M.lx * M.uy - M.ly * M.ux; M.w0 = 0.105 * B; M.w1 = 0.195 * B * 0.76; M.r = 0.084 * G + max(0, (S.build || 1) - 0.98) * 0.09;
  const hd = S.hd || DEF, k = reachSet.head, e = at(J.head), u = at(J.up); x = o[u] - o[e]; y = o[u + 1] - o[e + 1]; z = o[u + 2] - o[e + 2]; l = sqrt(x * x + y * y + z * z) || 1; M.hux = x / l; M.huy = y / l; M.huz = z / l; const nk = (S.neck || 0) * 0.24 + (k - 1) * 0.06; M.hx = o[e] + M.hux * nk; M.hy = o[e + 1] + M.huy * nk; M.hz = o[e + 2] + M.huz * nk;
  x = M.ly * M.huz - M.lz * M.huy; y = M.lz * M.hux - M.lx * M.huz; z = M.lx * M.huy - M.ly * M.hux; l = sqrt(x * x + y * y + z * z) || 1; M.hfx = x / l; M.hfy = y / l; M.hfz = z / l; M.hw = hd[0] * k; M.hf = hd[1] * k; M.hb = hd[2] * k; return M;
}

let nx = 0, ny = 0, nz = 0; // the way out, after a test
/** how deep a ball of radius r at x,y,z is in the shirt. side: which way out when it sits right in the middle */
function inShirt(x, y, z, r, side) {
  x -= M.px; y -= M.py; z -= M.pz; const a = x * M.lx + y * M.ly + z * M.lz, b = x * M.ux + y * M.uy + z * M.uz, c = x * M.fx + y * M.fy + z * M.fz, v = min(1, max(-0.08, b / M.h)), w = M.w0 + (M.w1 - M.w0) * max(0, v), ca = min(w, max(-w, a)), cb = v * M.h; let da = a - ca, db = b - cb, dc = c; const R = M.r + r, l = sqrt(da * da + db * db + dc * dc); if (l >= R) return 0;
  if (l < 0.045) { const k = (0.045 - l) / 0.045; dc += side * 0.06 * k; } const q = sqrt(da * da + db * db + dc * dc) || 1; da /= q; db /= q; dc /= q; nx = da * M.lx + db * M.ux + dc * M.fx; ny = da * M.ly + db * M.uy + dc * M.fy; nz = da * M.lz + db * M.uz + dc * M.fz; return R - l;
}
/** a post from a to b. lean: a small push outward for something right on the middle line */
function inPost(x, y, z, r, ax, ay, az, bx, by, bz, R, lx, ly, lz) {
  const ex = bx - ax, ey = by - ay, ez = bz - az, t = min(1, max(0, ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / (ex * ex + ey * ey + ez * ez || 1))); let dx = x - ax - ex * t, dy = y - ay - ey * t, dz = z - az - ez * t; const l = sqrt(dx * dx + dy * dy + dz * dz), K = R + r; if (l >= K) return 0; const s = 0.35 * (1 - l / K) * K; dx += lx * s; dy += ly * s; dz += lz * s; const q = sqrt(dx * dx + dy * dy + dz * dz) || 1; nx = dx / q; ny = dy / q; nz = dz / q; return K - l;
}
const inHead = (x, y, z, r, s) => { const lx = M.lx * s + M.hfx * 0.5, ly = M.ly * s + M.hfy * 0.5, lz = M.lz * s + M.hfz * 0.5, u0 = -0.07 * reachSet.head, u1 = 0.09 * reachSet.head; let d = inPost(x, y, z, r, M.hx + M.hux * u0, M.hy + M.huy * u0, M.hz + M.huz * u0, M.hx + M.hux * u1, M.hy + M.huy * u1, M.hz + M.huz * u1, M.hw * 0.96, lx, ly, lz); const m = M.hf - 0.075; if (m > M.hw * 0.6) { const X = nx, Y = ny, Z = nz, e = inPost(x, y, z, r, M.hx, M.hy, M.hz, M.hx + M.hfx * m, M.hy + M.hfy * m, M.hz + M.hfz * m, 0.075, M.lx * s, M.ly * s, M.lz * s); if (e > d) d = e; else { nx = X; ny = Y; nz = Z; } } return d; };
const inLeg = (o, h, x, y, z, r, s) => { const a = h * 3, b = a + 3, c = a + 6; let d = inPost(x, y, z, r, o[a] + (o[b] - o[a]) * 0.12, o[a + 1] + (o[b + 1] - o[a + 1]) * 0.12, o[a + 2] + (o[b + 2] - o[a + 2]) * 0.12, o[b], o[b + 1], o[b + 2], 0.092 * M.G, M.lx * s + M.fx * 0.4, M.ly * s + M.fy * 0.4, M.lz * s + M.fz * 0.4); const X = nx, Y = ny, Z = nz, e = inPost(x, y, z, r, o[b], o[b + 1], o[b + 2], o[c], o[c + 1], o[c + 2], 0.066 * M.G, M.lx * s, M.ly * s, M.lz * s); if (e > d) return e; nx = X; ny = Y; nz = Z; return d; };

/** the nearest points of two bones: s and t along them, and how far apart */
let cs = 0, ct = 0;
function near(o1, a, b, k1, o2, c, d, k2) { // a->b stretched by k1 past b, c->d by k2
  const ux = (o1[b] - o1[a]) * k1, uy = (o1[b + 1] - o1[a + 1]) * k1, uz = (o1[b + 2] - o1[a + 2]) * k1, vx = (o2[d] - o2[c]) * k2, vy = (o2[d + 1] - o2[c + 1]) * k2, vz = (o2[d + 2] - o2[c + 2]) * k2, wx = o1[a] - o2[c], wy = o1[a + 1] - o2[c + 1], wz = o1[a + 2] - o2[c + 2], A = ux * ux + uy * uy + uz * uz, E = vx * vx + vy * vy + vz * vz, F = vx * wx + vy * wy + vz * wz, C = ux * wx + uy * wy + uz * wz, B = ux * vx + uy * vy + uz * vz, D = A * E - B * B; let s = D > 1e-7 ? min(1, max(0, (B * F - C * E) / D)) : 0.5, t = (B * s + F) / E; if (t < 0) { t = 0; s = min(1, max(0, -C / A)); } else if (t > 1) { t = 1; s = min(1, max(0, (B - C) / A)); } cs = s * k1; ct = t * k2; nx = wx + ux * s - vx * t; ny = wy + uy * s - vy * t; nz = wz + uz * s - vz * t; return sqrt(nx * nx + ny * ny + nz * nz);
}
// points along one arm: weight of the elbow, weight of the wrist, radius, may it touch the shirt / head / legs
const PTS = [[0.62, 0, 0.05, 1], [1, 0, 0.046, 1], [0.68, 0.32, 0.044, 1], [0.34, 0.66, 0.04, 1], [0, 1, 0.044, 0], [-HAND / 0.29, 1 + HAND / 0.29, 0.052, 0]];
const move = (o, e, we, wh, d) => { const k = d / (we * we + wh * wh); o[e] += nx * k * we; o[e + 1] += ny * k * we; o[e + 2] += nz * k * we; o[e + 3] += nx * k * wh; o[e + 4] += ny * k * wh; o[e + 5] += nz * k * wh; };
const len = (o, a, b, L) => { const x = o[b] - o[a], y = o[b + 1] - o[a + 1], z = o[b + 2] - o[a + 2], k = L / (sqrt(x * x + y * y + z * z) || 1); o[b] = o[a] + x * k; o[b + 1] = o[a + 1] + y * k; o[b + 2] = o[a + 2] + z * k; };
// hands that rest somewhere: left elbow, left wrist, right elbow, right wrist, from the hips: to his left, up, forward
const REST = [[[0.27, 0.27, 0.13], [0.03, 0.335, 0.235], [-0.27, 0.25, 0.12], [-0.03, 0.265, 0.165]], [[0.42, 0.2, -0.03], [0.235, 0.0, 0.05], [-0.42, 0.2, -0.03], [-0.235, 0.0, 0.05]]];
export function place(o, S, n, k) {
  const T = S.tall || 1, G = body(o, S).G, L = REST[n]; [J.elL, J.haL, J.elR, J.haR].forEach((j, i) => { const h = j * 3, x = L[i][0] * (0.55 + G * 0.45), y = L[i][1] * T + (n ? 0 : (i < 2 ? 0.9 : -0.7) * k * (1 - k)), z = L[i][2] * G + (n ? 0 : M.r - 0.084 * G + (i < 2 ? 0.5 : 0.12) * k * (1 - k)); o[h] += (M.px + M.lx * x + M.ux * y + M.fx * z - o[h]) * k; o[h + 1] += (M.py + M.ly * x + M.uy * y + M.fy * z - o[h + 1]) * k; o[h + 2] += (M.pz + M.lz * x + M.uz * y + M.fz * z - o[h + 2]) * k; });
}
const side = [1, 1];
export function reach(o, S) {
  if (!reachSet.on) return; const T = S.tall || 1, a = 0.28 * T, b = 0.29 * T, G = body(o, S).G; for (let q = 0; q < 2; q++) { const h = (q ? J.haR : J.haL) * 3, z = (o[h] - M.px) * M.fx + (o[h + 1] - M.py) * M.fy + (o[h + 2] - M.pz) * M.fz; side[q] = z < -0.015 ? -1 : 1; }
  const near2 = sqrt(a * a + b * b - 2 * a * b * 0.8);
  for (let it = 0; it < 18; it++) {
    let worst = 0; for (let q = 0; q < 2; q++) { const s = q ? -1 : 1, sh = (q ? J.shR : J.shL) * 3, e = sh + 3, h = sh + 6;
      for (const [we, wh, r, up] of PTS) { const X = () => wh || we === 1 ? o[e] * we + o[h] * wh : o[sh] + (o[e] - o[sh]) * we, Y = () => wh || we === 1 ? o[e + 1] * we + o[h + 1] * wh : o[sh + 1] + (o[e + 1] - o[sh + 1]) * we, Z = () => wh || we === 1 ? o[e + 2] * we + o[h + 2] * wh : o[sh + 2] + (o[e + 2] - o[sh + 2]) * we, R = r * G;
        let d = inShirt(X(), Y(), Z(), we === 0.62 ? R - 0.02 : R, side[q]); if (d > 0) { move(o, e, we, wh, d); worst = max(worst, d); } d = inHead(X(), Y(), Z(), we === 0.62 ? R - 0.02 : R, s); if (d > 0) { move(o, e, we, wh, d); worst = max(worst, d); }
        if (wh) for (const l of [J.hiL, J.hiR]) { d = inLeg(o, l, X(), Y(), Z(), R, l === J.hiL ? 1 : -1); if (d > 0) { move(o, e, we, wh, d * 0.9); worst = max(worst, d); } } } }
    // one arm and the other: forearm and hand against forearm and hand, and against the upper arm
    const L = J.elL * 3, Q = J.elR * 3, k = 1 + HAND / b, R = 0.092 * G; let l = near(o, L, L + 3, k, o, Q, Q + 3, k); if (l < R) { const f = (nx * M.fx + ny * M.fy + nz * M.fz) >= 0 ? 1 : -1; if (l < 0.03) { nx += M.fx * f * 0.03; ny += M.fy * f * 0.03; nz += M.fz * f * 0.03; } const m = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= m; ny /= m; nz /= m; const d = (R - l) / 2, s1 = cs, t1 = ct; worst = max(worst, d * 2); move(o, L, 1 - s1, s1, d); nx = -nx; ny = -ny; nz = -nz; move(o, Q, 1 - t1, t1, d); }
    for (let q = 0; q < 2; q++) { const e = q ? Q : L, u = q ? L : Q; l = near(o, e, e + 3, k, o, u - 3, u, 1); if (l < R) { const m = l || 1; nx /= m; ny /= m; nz /= m; if (l < 1e-4) { nx = M.fx; ny = M.fy; nz = M.fz; } worst = max(worst, R - l); move(o, e, 1 - cs, cs, R - l); } }
    for (let q = 0; q < 2; q++) { const sh = (q ? J.shR : J.shL) * 3; len(o, sh, sh + 3, a); { const x = o[sh + 6] - o[sh], y = o[sh + 7] - o[sh + 1], z = o[sh + 8] - o[sh + 2], l = sqrt(x * x + y * y + z * z) || 1; if (l < near2) { const f = (near2 - l) / l; o[sh + 6] += x * f; o[sh + 7] += y * f; o[sh + 8] += z * f; } } len(o, sh + 3, sh + 6, b); }
    if (worst < 0.004) break;
  }
}
/** for the tests: the deepest any part of the arms is in the shirt, the head, the legs and the other arm, in metres */
export function depths(o, S) {
  body(o, S); const G = M.G, r = [0, 0, 0, 0], N = 9; for (let q = 0; q < 2; q++) { const sh = (q ? J.shR : J.shL) * 3, e = sh + 3, h = sh + 6; const k = 1 + HAND / 0.29; for (let i = 0; i <= N; i++) { const t = i / N * k, x = o[e] + (o[h] - o[e]) * t, y = o[e + 1] + (o[h + 1] - o[e + 1]) * t, z = o[e + 2] + (o[h + 2] - o[e + 2]) * t, R = 0.042 * G; r[0] = max(r[0], inShirt(x, y, z, R, 1)); r[1] = max(r[1], inHead(x, y, z, R, 1)); r[2] = max(r[2], inLeg(o, J.hiL, x, y, z, R, 1), inLeg(o, J.hiR, x, y, z, R, 1)); } }
  const L = J.elL * 3, Q = J.elR * 3, k = 1 + HAND / 0.29, R = 0.088 * G; r[3] = max(0, R - near(o, L, L + 3, k, o, Q, Q + 3, k), R - near(o, L, L + 3, k, o, Q - 3, Q, 1), R - near(o, Q, Q + 3, k, o, L - 3, L, 1)); return r;
}

/** the painter's question, for the bone a->b: is it in front of (> 0) or behind (< 0) the shirt, the head, a leg? v: the way to the eye. 0 when they do not meet on the picture. Call body() first */
const ell = (x, y, z, vx, vy, vz) => { const v = sqrt(vx * vx + vy * vy + vz * vz) || 1, t = (x * vx + y * vy + z * vz) / v, d = sqrt(max(0, x * x + y * y + z * z - t * t)); return max(0, 1.4 - d) * t; };
export function over(o, a, b, stretch, what, vx, vy, vz) {
  let s = 0; for (let i = 0; i < 4; i++) { const t = (what === 0 && stretch < 1 ? 0.45 : 0) + i / 3 * (what === 0 && stretch < 1 ? 0.55 : stretch), x = o[a] + (o[b] - o[a]) * t, y = o[a + 1] + (o[b + 1] - o[a + 1]) * t, z = o[a + 2] + (o[b + 2] - o[a + 2]) * t;
    if (what === 0) { const X = x - M.px - M.ux * M.h * 0.5, Y = y - M.py - M.uy * M.h * 0.5, Z = z - M.pz - M.uz * M.h * 0.5, w = M.w1 + M.r, h = M.h * 0.5 + M.r, d = M.r * 1.1; s += ell((X * M.lx + Y * M.ly + Z * M.lz) / w, (X * M.ux + Y * M.uy + Z * M.uz) / h, (X * M.fx + Y * M.fy + Z * M.fz) / d, (vx * M.lx + vy * M.ly + vz * M.lz) / w, (vx * M.ux + vy * M.uy + vz * M.uz) / h, (vx * M.fx + vy * M.fy + vz * M.fz) / d) + 0.16; }
    else { const m = (M.hf - M.hb) / 2, X = x - M.hx - M.hfx * m, Y = y - M.hy - M.hfy * m, Z = z - M.hz - M.hfz * m, w = M.hw, h = M.hw + 0.08, d = (M.hf + M.hb) / 2; s += ell((X * M.lx + Y * M.ly + Z * M.lz) / w, (X * M.hux + Y * M.huy + Z * M.huz) / h, (X * M.hfx + Y * M.hfy + Z * M.hfz) / d, (vx * M.lx + vy * M.ly + vz * M.lz) / w, (vx * M.hux + vy * M.huy + vz * M.huz) / h, (vx * M.hfx + vy * M.hfy + vz * M.hfz) / d); } }
  return s;
}
