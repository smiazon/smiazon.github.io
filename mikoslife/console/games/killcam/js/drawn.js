// The parts drawn by hand: the hands, nothing else. Flat ink drawings laid on the model, each one drawn three times and shown in turn, slower than everything else.
// The gun runs at sixty pictures a second. These run at sixteen, and the line itself changes at eight.
import * as THREE from 'three';
import { fig } from './comic.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), INKC = '#120d18';
export const HANDS = 16, LINE = 8; // pictures a second
const now = () => performance.now() / 1000;
const rnd = (s) => { let a = s * 7919 + 13; return () => { a = (a * 16807 + 11) % 2147483647; return (a / 2147483647) * 2 - 1; }; };
const css = (c) => `#${c.getHexString()}`, tone = (hex, k) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); return css(c.setHSL(h.h + (k < 0 ? -0.02 : 0.01), clamp(h.s * (k < 0 ? 1.08 : 1), 0, 1), clamp(h.l * (1 + k), 0, 1))); };
const sheet = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// a line through points, a little different every time
function trace(x, pts, R, w = 1.6, close = false) { const p = pts.map(([a, b]) => [a + R() * w, b + R() * w]); x.beginPath(); if (p.length < 3) { x.moveTo(...p[0]); x.lineTo(...p[1]); return; } const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (close) { x.moveTo(...m(p[p.length - 1], p[0])); p.forEach((q, i) => x.quadraticCurveTo(...q, ...m(q, p[(i + 1) % p.length]))); x.closePath(); } else { x.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) x.quadraticCurveTo(...p[i], ...(i === p.length - 2 ? p[i + 1] : m(p[i], p[i + 1]))); } }
const oval = (cx, cy, rx, ry, n = 10, tilt = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, u = Math.cos(a) * rx * 1.03, v = Math.sin(a) * ry * 1.03; return [cx + u * Math.cos(tilt) - v * Math.sin(tilt), cy + u * Math.sin(tilt) + v * Math.cos(tilt)]; });

let seed = 0;
// ---- hands. Drawn with the wrist at the bottom and the fingers up, in two layers: what is behind the thing you hold, and what closes over it
let bony = false; const BONEC = '#efe3c6'; // the same drawings, with a skeleton's hand (bones.js)
const HS = 224, POSES = ['index', 'cradle', 'fist', 'open'], AW = 0.168; // metres across one drawing
// a hand of bones: every finger a few short bones with round ends, the palm four thin ones side by side, the wrist two
function split(L) {
  const out = [], at = (p, t) => { const f = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), u = f - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]; };
  for (const [p, w] of L) {
    if (w > 58) { const a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, ux = (b[0] - a[0]) / l * 17, uy = (b[1] - a[1]) / l * 17; out.push([[[a[0] - ux * 0.2, a[1] - uy * 0.2], [a[0] + ux * 0.2, a[1] + uy * 0.2]], 40, 1]); for (const k of [-24, -8, 8, 24]) out.push([[[a[0] + nx * k * 0.7, a[1] + ny * k * 0.7], [b[0] + nx * k + ux * 0.7, b[1] + ny * k + uy * 0.7]], 12, 0]); }
    else if (w > 40) for (const k of [-11, 11]) out.push([p.map(([a, b]) => [a + k, b]), 17, 0]);
    else { const n = p.length > 2 ? 3 : 2; for (let i = 0; i < n; i++) out.push([[at(p, i / n), at(p, (i + 0.5) / n), at(p, (i + 1) / n)], w * 0.56, 0]); }
  }
  return out;
}
function bonelimbs(x, L, skin, dark, R) {
  for (const [p, w, blob] of split(L)) {
    const q = p.map(([a, b]) => [a + R() * 1.2, b + R() * 1.2]), ends = blob ? [] : [q[0], q[q.length - 1]], go = (c, e, dx = 0) => { x.save(); x.translate(dx, dx); trace(x, q, () => 0); x.lineCap = x.lineJoin = 'round'; x.lineWidth = w + e; x.strokeStyle = c; x.stroke(); x.fillStyle = c; for (const [a, b] of ends) { x.beginPath(); x.arc(a, b, (w * 1.36 + e) / 2, 0, TAU); x.fill(); } x.restore(); };
    go(INKC, 9); go(dark, 0); go(skin, -4.5, -1.6);
  }
}
function limbs(x, L, skin, dark, R, o = 6.5) { // [points, thickness]: one ink edge round all of them
  if (bony) return bonelimbs(x, L, skin, dark, R);
  const S = L.map(([p, w]) => [p.map(([a, b]) => [a + R() * 1.7, b + R() * 1.7]), w + R() * 0.8]), go = ([p, w], c, e) => { trace(x, p, () => 0); x.lineCap = x.lineJoin = 'round'; x.lineWidth = w + e; x.strokeStyle = c; x.stroke(); };
  for (const l of S) go(l, INKC, o * 2); for (const l of S) go(l, dark, 0); x.save(); x.globalCompositeOperation = 'source-atop'; x.translate(-3.5, -3.5); for (const l of S) go(l, skin, -5); x.restore();
}
const crease = (x, p, R, w = 4.2) => { if (bony) return; trace(x, p, R, 1.2); x.lineCap = 'round'; x.lineWidth = w; x.strokeStyle = INKC; x.stroke(); }, nail = (x, a, b, r, c, R) => { if (bony) return; trace(x, oval(a, b, 6, 7.5, 8, r), R, 0.6, true); x.fillStyle = c; x.fill(); x.lineWidth = 2.6; x.strokeStyle = INKC; x.stroke(); };
const HAND = {
  index: { back(x, S, D, N, R) { limbs(x, [[[[26, -2], [44, -24], [34, -46]], 24], [[[16, -4], [24, -36], [12, -58]], 21]], S, D, R); nail(x, 11, -60, -0.3, N, R); },
    front(x, S, D, N, R) { limbs(x, [[[[2, 96], [2, 34]], 47], [[[-6, 26], [16, 20]], 62], [[[22, -2], [34, 8]], 30], [[[26, 14], [35, 24]], 27], [[[24, 32], [31, 40]], 24], [[[-18, 40], [-40, 6], [-27, -30]], 24]], S, D, R); crease(x, [[17, -8], [27, -2], [40, -6]], R); crease(x, [[22, 12], [32, 15], [43, 11]], R); crease(x, [[22, 29], [31, 32], [40, 29]], R); crease(x, [[-22, 30], [-30, 16], [-27, 6]], R, 3.4); nail(x, -28, -32, 0.35, N, R); } },
  cradle: { back(x, S, D, N, R) { limbs(x, [[[[30, 18], [54, -4], [50, -34]], 23], [[[22, 0], [46, -22], [40, -50]], 22]], S, D, R); nail(x, 49, -36, 0.1, N, R); nail(x, 39, -52, 0.1, N, R); }, // over the far side: two tips
    front(x, S, D, N, R) { limbs(x, [[[[-2, 96], [-8, 34]], 48], [[[-14, 26], [-12, -4]], 66], [[[-36, 0], [-44, -34], [-22, -52]], 23], [[[-20, -8], [-26, -50], [-2, -64]], 23], [[[14, 26], [30, -6], [22, -34]], 25]], S, D, R); crease(x, [[-28, 6], [-31, -8], [-30, -20]], R, 3.6); crease(x, [[-8, 2], [-11, -14], [-9, -26]], R, 3.6); crease(x, [[-47, -28], [-40, -33]], R, 3.2); crease(x, [[-29, -44], [-21, -48]], R, 3.2); nail(x, 21, -37, -0.2, N, R); crease(x, [[8, 30], [18, 22], [21, 10]], R, 3.4); } },
  fist: { back(x, S, D, N, R) { limbs(x, [[[[2, 96], [2, 34]], 47], [[[0, 22], [2, -6]], 66]], S, D, R); },
    front(x, S, D, N, R) { limbs(x, [[[[2, 96], [4, 44]], 46], [[[-26, -22], [27, -27]], 24], [[[-28, -2], [30, -5]], 25], [[[-26, 18], [30, 16]], 24], [[[-20, 37], [27, 35]], 21], [[[30, 40], [36, 10], [12, -2]], 24]], S, D, R); crease(x, [[-30, -12], [-4, -13], [10, -13]], R); crease(x, [[-31, 9], [-6, 8], [10, 8]], R); crease(x, [[-26, 28], [-4, 28], [14, 28]], R); nail(x, 9, -3, -1.3, N, R); } },
  open: { back(x, S, D, N, R) { limbs(x, [[[[2, 96], [2, 34]], 47], [[[-2, 26], [4, 4]], 66], [[[-20, 2], [-37, -52]], 21], [[[-4, -4], [-9, -72]], 22], [[[14, -2], [20, -68]], 21], [[[30, 8], [47, -42]], 19], [[[30, 34], [60, 14], [70, -10]], 23]], S, D, R); crease(x, [[-20, 14], [0, 22], [26, 12]], R, 3.4); crease(x, [[-10, 38], [10, 34], [26, 20]], R, 3.4); }, front() {} },
};
const hands = new Map();
function handSheet(skin) {
  if (hands.has(skin)) return hands.get(skin); const c = document.createElement('canvas'); c.width = HS * 6; c.height = HS * 4; const x = c.getContext('2d'), D = tone(skin, -0.3), N = tone(skin, 0.28);
  bony = skin === BONEC; POSES.forEach((p, j) => { for (let k = 0; k < 3; k++) ['back', 'front'].forEach((l, q) => { x.save(); x.beginPath(); x.rect((k * 2 + q) * HS, j * HS, HS, HS); x.clip(); x.translate((k * 2 + q) * HS + HS / 2, j * HS + HS / 2); HAND[p][l](x, skin, D, N, rnd(k * 17 + j * 5 + q + 1)); x.restore(); }); }); bony = false; const t = sheet(c); t.generateMipmaps = true; hands.set(skin, t); return t;
}
let quads = null; function pair() { // two flat pictures, one behind the other. z in the card's own space is toward the eye
  if (quads) return quads; const p = [], n = [], uv = [], id = []; [[-0.034, 0], [0.036, 1]].forEach(([z, q], b) => { for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push((i - 0.5) * AW, (j - 0.5) * AW, z); n.push(0, 0.62, 0.78); uv.push((q + i) / 6, j / 4); } id.push(b * 4, b * 4 + 1, b * 4 + 2, b * 4, b * 4 + 2, b * 4 + 3); });
  quads = new THREE.BufferGeometry(); quads.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); quads.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); quads.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); quads.setIndex(id); return quads;
}
const vR = new V3(), vU = new V3(), vB = new V3(), vP = new V3(), vW = new V3(), vD = new V3(), mV = new THREE.Matrix4();
/** a hand that always faces you. o: skin, pose, wrist() and centre() in the space of its parent, flip, scale, slack: how far the slow drawing may trail, in metres */
export function drawnHand({ skin, pose = 'fist', wrist, centre, flip = false, size = 1, slack = 0.012, near = 0 }) {
  const t = handSheet(skin).clone(), m = new THREE.Mesh(pair(), fig(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }))), H = new V3(), s = seed++ * 0.031; let tick = -1, line = -1, an = 0, hold = false, seen = 0; m.userData.card = true; m.userData.pose = pose; m.userData.hold = () => ({ skin, centre, wrist, flip, size, slack, near }); m.frustumCulled = false; m.castShadow = false; m.matrixAutoUpdate = false; centre = centre.clone(); wrist = wrist.clone(); m.userData.mirror = () => { centre.x *= -1; wrist.x *= -1; flip = !flip; }; m.userData.move = (M) => { centre.applyMatrix4(M); wrist.applyMatrix4(M); flip = false; }; // a palm turned up has its thumb on the other side
  m.onBeforeRender = (r, sc, cam) => {
    const T = now() + s, k = m.parent.matrixWorld.getMaxScaleOnAxis() * size, e = cam.matrixWorld.elements; vR.set(e[0], e[1], e[2]).normalize(); vU.set(e[4], e[5], e[6]).normalize(); vB.set(e[8], e[9], e[10]).normalize(); mV.copy(cam.matrixWorld).invert();
    vP.copy(centre).applyMatrix4(m.parent.matrixWorld); vW.copy(wrist).applyMatrix4(m.parent.matrixWorld); vD.copy(vP).sub(vW); const want = Math.atan2(-vD.dot(vR), vD.dot(vU)); vP.applyMatrix4(mV); // in the eye's space, so it holds still while the view turns
    const q = Math.floor(T * HANDS); if (q !== tick || T - seen > 0.2) { tick = q; H.copy(vP); an = want; hold = true; } seen = T; vP.sub(H); const l = vP.length(), mx = slack * k; if (l > mx) H.addScaledVector(vP, 1 - mx / l); // the drawing waits for its turn, the gun does not
    const c = Math.cos(an), n = Math.sin(an), f = flip ? -1 : 1, w = m.matrixWorld.elements; vP.copy(H).applyMatrix4(cam.matrixWorld); if (near) vP.addScaledVector(vB, near * k);
    for (let i = 0; i < 3; i++) { const R = [vR.x, vR.y, vR.z][i], U = [vU.x, vU.y, vU.z][i], B = [vB.x, vB.y, vB.z][i]; w[i] = (R * c + U * n) * k * f; w[4 + i] = (-R * n + U * c) * k; w[8 + i] = B * k; w[12 + i] = [vP.x, vP.y, vP.z][i]; }
    const g = Math.floor(T * LINE) % 3, j = POSES.indexOf(m.userData.pose), id = g * 8 + j; if (id !== line) { line = id; t.offset.set(g / 3, (3 - j) / 4); } void hold;
  };
  return m;
}

// ---- your own arm. Hand, wrist, cuff and sleeve are one drawing on one flat sheet, with one ink line round all of it.
// The sheet always faces you, bends softly past the cuff, and runs on until it leaves the screen
const PX = AW / HS, SL = 1248, SW = 208, CUT = 58; // metres to a pixel, how long and how wide the sleeve is drawn, and where on the hand's own picture the cuff begins
const sleeves = new Map();
// a skeleton's arm: two bones from the wrist, then what is left of a sleeve
function boneRow(x, C, R) {
  const D = tone(C.skin, -0.3), T = tone(C.top, -0.3), J = (n) => R() * n, A = 250;
  for (const [k, w, c] of [[-1, 17, D], [1, 21, C.skin]]) { const p = [[-14, k * 11], [120, k * (15 + J(1))], [A + 120, k * 13]]; for (const [col, e, o] of [[INKC, 11, 0], [D, 0, 0], [c, -5, -2]]) { x.save(); x.translate(0, o); trace(x, p, () => 0); x.lineCap = 'round'; x.lineWidth = w + e; x.strokeStyle = col; x.stroke(); x.fillStyle = col; for (const u of [6]) { x.beginPath(); x.ellipse(u, k * 12, 19 + e / 2, 14 + e / 2, 0, 0, TAU); x.fill(); } x.restore(); } trace(x, [[46, k * 14], [84, k * 15.5]], R, 1); x.lineWidth = 2.6; x.strokeStyle = INKC; x.stroke(); }
  const w = (u) => 50 + 26 * (1 - Math.exp(-(u - A) / 420)), top = [], bot = [], rag = []; for (let u = A; u <= SL + 40; u += 46) { top.push([u, -w(u) + J(2)]); bot.unshift([u, w(u) + J(2)]); } const n = 7; for (let i = 1; i < n; i++) rag.push([A + (i % 2 ? 34 : -14) + J(8), w(A) * (1 - 2 * i / n)]);
  const path = () => { x.beginPath(); [...top, ...bot, ...rag].forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }; path(); x.lineWidth = 13; x.lineJoin = 'round'; x.strokeStyle = INKC; x.stroke(); x.fillStyle = C.top; x.fill(); x.save(); x.clip(); x.fillStyle = T; x.beginPath(); x.moveTo(A - 30, 26); for (let u = A; u <= SL + 40; u += 60) x.lineTo(u, w(u) * 0.5 + J(2)); x.lineTo(SL + 40, 130); x.lineTo(A - 30, 130); x.fill(); x.restore();
  for (const [u, l, k] of [[A + 60, 30, -1], [A + 110, 26, 1], [A + 200, 40, -1], [A + 330, 34, 1], [A + 500, 40, -1]]) { const h = w(u) - 7; trace(x, [[u, k * h], [u + 9, k * (h - l * 0.5)], [u + 4, k * (h - l)]], R, 1.6); x.lineCap = 'round'; x.lineWidth = 4.2; x.strokeStyle = INKC; x.stroke(); }
}
function sleeveRow(x, C, R) { // along x from the cuff outward, its middle on y = 0
  if (C.skin === BONEC) return boneRow(x, C, R);
  const w = (u) => 40 + 34 * (1 - Math.exp(-u / 420)), D = tone(C.top, -0.3), T = tone(C.trim, -0.16), J = (n) => R() * n;
  const edge = []; for (let u = 34; u <= SL + 40; u += 46) edge.push([u, w(u) + J(2.2) + 2.4 * Math.sin(u * 0.05)]); const body = [[30, -36], ...edge.map(([u, h]) => [u, -h]), ...edge.slice().reverse().map(([u, h]) => [u, h + J(1.5)]), [30, 36]];
  const shape = (p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }, ink = (n) => { x.lineWidth = n; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = INKC; x.stroke(); };
  shape(body); ink(13); x.fillStyle = C.top; x.fill(); x.save(); x.clip(); x.fillStyle = D; x.beginPath(); x.moveTo(20, 22 + J(2)); for (let u = 60; u <= SL + 40; u += 60) x.lineTo(u, w(u) * 0.5 + 5 * Math.sin(u * 0.031) + J(2)); x.lineTo(SL + 40, 130); x.lineTo(20, 130); x.fill(); x.restore(); // the shaded side
  for (const [u, l, k] of [[62, 30, -1], [84, 22, 1], [150, 34, -1], [214, 26, 1], [300, 40, -1], [410, 34, 1], [560, 44, -1], [760, 40, 1]]) { const h = w(u) - 7; trace(x, [[u, k * h], [u + 9, k * (h - l * 0.5)], [u + 4, k * (h - l)]], R, 1.6); ink(4.2); } // folds
  const cuff = [[2, -37 + J(1.5)], [-3, 0], [2, 37 + J(1.5)], [40, 41], [43, 0], [40, -41]]; x.beginPath(); x.moveTo(...cuff[0]); x.quadraticCurveTo(cuff[1][0] - 5, 0, ...cuff[2]); x.lineTo(...cuff[3]); x.quadraticCurveTo(cuff[4][0] - 9, 0, ...cuff[5]); x.closePath(); ink(13); x.fillStyle = C.trim; x.fill(); x.save(); x.clip(); x.fillStyle = T; x.fillRect(-10, 16, 70, 40); x.restore(); for (const [u, k] of [[14, 1], [27, 1]]) { trace(x, [[u, -30], [u - 5, 0], [u, 30]], R, 0.8); ink(2); }
}
function armSheet(C) { // the hands on top, three sleeves under them
  const key = `${C.skin} ${C.top} ${C.trim}`; if (sleeves.has(key)) return sleeves.get(key); const c = document.createElement('canvas'), h = handSheet(C.skin).image; c.width = HS * 6; c.height = HS * 4 + SW * 3; const x = c.getContext('2d'); x.drawImage(h, 0, 0);
  for (let k = 0; k < 3; k++) { x.save(); x.beginPath(); x.rect(0, HS * 4 + k * SW, c.width, SW); x.clip(); x.translate(14, HS * 4 + k * SW + SW / 2); sleeveRow(x, C, rnd(k * 23 + 5)); x.restore(); } const t = sheet(c); t.generateMipmaps = true; sleeves.set(key, t); return t;
}
const STUB = { index: 1, cradle: 1, fist: 1, open: 0 }, N = 22, vA = new V3(), vE = new V3();
/** one arm for one hand of your gun. hand: the group gunHand made. place(E, S): elbow and shoulder in the eye's space, called every frame once the gun has moved */
export function drawnArm(hand, C) {
  const cards = hand.children.filter((m) => m.userData.card), q = cards[0].userData.hold(), H0 = HS * 4 + SW * 3, W0 = HS * 6, g = new THREE.BufferGeometry(), nv = 8 + (N + 1) * 2, pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), nor = new Float32Array(nv * 3), id = [0, 1, 2, 0, 2, 3]; for (let i = 0; i < N; i++) { const a = 8 + i * 2; id.push(a, a + 3, a + 1, a, a + 2, a + 3); } id.push(4, 5, 6, 4, 6, 7);
  for (let i = 0; i < nv; i++) { nor[i * 3 + 1] = 0.62; nor[i * 3 + 2] = 0.78; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(id);
  const m = new THREE.Mesh(g, fig(new THREE.MeshStandardMaterial({ map: armSheet({ ...C, skin: q.skin }), alphaTest: 0.5, roughness: 0.95, side: THREE.DoubleSide }))); m.frustumCulled = false; for (const c of cards) c.material.visible = false;
  let face = 1; const Hh = new V3(), P = new V3(), W = new V3(), s = seed++ * 0.031; let tick = -1, seen = 0, an = 0, dir = 0, len = 1;
  m.userData.place = (E, S) => {
    const card = cards.find((c) => c.visible) || cards[0], o = card.userData.hold(), M = hand.matrixWorld, k = M.getMaxScaleOnAxis() * o.size, T = now() + s, f = o.flip ? -1 : 1, pose = card.userData.pose, stub = STUB[pose];
    P.copy(o.centre).applyMatrix4(M); W.copy(o.wrist).applyMatrix4(M); const want = Math.atan2(-(P.x - W.x), P.y - W.y), n = Math.floor(T * HANDS), fresh = n !== tick || T - seen > 0.2; if (fresh) { tick = n; Hh.copy(P); an = want; } seen = T; vA.copy(P).sub(Hh); const l = vA.length(), mx = o.slack * k; if (l > mx) Hh.addScaledVector(vA, 1 - mx / l);
    const z = Math.min(-0.06, Hh.z + (o.near + 0.036) * k), sc = z / Math.min(-0.06, Hh.z), X = Hh.x * sc, Y = Hh.y * sc, K = k * sc, c = Math.cos(an), d = Math.sin(an); // everything is laid out on one sheet, then the far layer is pushed back along the line of sight so it still meets the near one
    const put = (i, a, b, zz) => { const r = zz / z; pos[i * 3] = a * r; pos[i * 3 + 1] = b * r; pos[i * 3 + 2] = zz; }, back = z - 0.07 * k;
    const gr = Math.floor(T * LINE) % 3, j = POSES.indexOf(pose); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], i) => { const u = (a - 0.5) * AW * K * f, v = (b - 0.5) * AW * K, x = X + u * c - v * d, y = Y + u * d + v * c; put(i, x, y, back); put(4 + i, x, y, z); const V = 1 - ((j + 1 - b) * HS) / H0; uv[i * 2] = ((gr * 2 + a) * HS) / W0; uv[i * 2 + 1] = V; uv[(4 + i) * 2] = ((gr * 2 + 1 + a) * HS) / W0; uv[(4 + i) * 2 + 1] = V; });
    if (f !== face) { face = f; for (let i = 0; i < 8; i++) { nor[i * 3 + 1] = 0.62 * f; nor[i * 3 + 2] = 0.78 * f; } g.attributes.normal.needsUpdate = true; } // turned over, the light still falls on this side
    // the sleeve: out of the wrist the way the hand points, then round to the elbow
    const m0 = PX * K, wx = X + CUT * m0 * d, wy = Y - CUT * m0 * c, tx = d, ty = -c; if (fresh) { const ez = Math.min(E.z, -0.12), e1 = z / ez; vE.set(E.x * e1 - wx, E.y * e1 - wy, 0); const el = vE.length(); vA.set(S.x - wx, S.y - wy, 0).normalize(); if (el < 0.12) vE.addScaledVector(vA, 0.12); vE.normalize().addScaledVector(vA, 0.25); dir = Math.atan2(vE.x, -vE.y); len = SL * m0; }
    let a0 = Math.atan2(tx, -ty), turn = Math.atan2(Math.sin(dir - a0), Math.cos(dir - a0)); let x = wx, y = wy, px = 0; const zs = (stub ? z : back) + 0.0012;
    for (let i = 0; i <= N; i++) { const u = i / N, at = u < 0.7 ? u / 0.7 * 330 : 330 + (u - 0.7) / 0.3 * (SL - 330 - 20), t = clamp((at - 34) / 230, 0, 1), an2 = a0 + turn * t * t * (3 - 2 * t), st = (at - px) * m0; px = at; x += Math.sin(an2) * st; y -= Math.cos(an2) * st; const nx = Math.cos(an2), ny = Math.sin(an2), h = SW / 2 * m0; put(8 + i * 2, x - nx * h, y - ny * h, zs); put(9 + i * 2, x + nx * h, y + ny * h, zs); const U = (14 + at - (i ? 0 : 12)) / W0, V = 1 - (HS * 4 + gr * SW) / H0; uv[(8 + i * 2) * 2] = uv[(9 + i * 2) * 2] = U; uv[(8 + i * 2) * 2 + 1] = V; uv[(9 + i * 2) * 2 + 1] = V - SW / H0; if (!i) { const b = 12 * m0; for (const q2 of [8, 9]) { pos[q2 * 3] -= Math.sin(an2) * b * (zs / z); pos[q2 * 3 + 1] += Math.cos(an2) * b * (zs / z); } } }
    g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true;
  };
  return m;
}
