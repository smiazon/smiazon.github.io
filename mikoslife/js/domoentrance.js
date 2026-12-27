// ============================================================================
//  DOMO's street door, 650 Rue Wellington. Round 1 (2026-12-06): a lobby entrance on the Wellington wall where the flat's way out lands.
//  Round 2 (the owner: "make the front entrance of DOMO more obvious and make the door open too so we can enter. make it seem like there's
//  stuff behind the door"): a charcoal portal with a lit reveal, a canopy with "650" and the building's name on its edge, a lit plaque, a
//  doormat and two planters; sliding glass doors that part as Miko comes up and close after her; and behind them a real lobby cut into the
//  building (its walls clipped away in the lobby's box, its footprint notched so she can walk in): stone floor, a rug, the concierge's desk
//  with its lamp, the mailboxes, a bench, a tall plant, a lift with its lit call button and its cabin. A few steps from the lift she's
//  taken up (the lift doors close as the dip starts: main.js walkInHome); coming down she steps out of it into the lobby, the street doors
//  part as she comes. The lobby is lit in its vertex colours (baked from its own lamps), so it reads as lit by day and by night.
//  About ten draws, only near.
// ============================================================================
import { THREE, S, scene, addObb, addLight, TERR, queryCols, renderer, world as coreWorld } from './core.js';
import { APT, heightAt } from './world.js';
import { dog } from './actors.js';
import { TOD } from './daytime.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* the frame: u along the wall, v out of it (0 = the wall's face), y up from the sidewalk */
const GW = 1.9, PW = 0.3, PD = 0.75, DZ = 0.45, SZ = 0.56, DH = 2.45, HT = 3.1, HD = 3.5;/* (glazing half-width, piers' width and depth, the doors' plane, the side lights', the doors' height, transom top, header top) */
const CW = 2.65, CD = 2.0, CT = 0.28;/* the canopy */
const LD = 6.4, LH = 3.1, EX = -0.6, EW = 0.6, VF = 0.42;/* the lobby: depth, height; the lift's centre and half-width; the cut's front (past the shopfront's piers, short of the doors) */
const DE = { built: false, x: 0, z: 0, nx: 0, nz: 1, tx: 1, tz: 0, gy: 0, ry: 0, a: 0, ea: 1, ew: 1, arm: true, lit: null, inl: null, glow: null, leaves: [], lifts: [], dcol: null, out: false };
const _c = new THREE.Color(), PF = '"Josefin Sans", "Helvetica Neue", Arial, sans-serif';
const sm = t => t * t * (3 - 2 * t);
const OLD = /[?&]lobbyold/.test(location.search);/* (the lobby as it was before its dressing, 2026-12-12: for comparing) */
/* geometry: everything merged non-indexed, uv gone, a colour per vertex */
function put(L, g, col) { if (g.attributes.uv && !g.userData.uv) g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); if (col !== undefined) { _c.set(col); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); } L.push(g); return g; }
const box = (L, w, h, d, x, y, z, col) => put(L, new THREE.BoxGeometry(w, h, d).translate(x, y, z), col);
const merge = L => { const g = mergeGeometries(L); L.forEach(x => x.dispose()); return g; };
/* the lobby's light, baked into its vertex colours: a warm fill and its lamps (u, y, v, strength, rgb) */
const LAMPS = [[0, 2.95, -1.3, 1.0, [1, 0.86, 0.66]], [0, 2.95, -3.2, 1.0, [1, 0.86, 0.66]], [0, 2.95, -5.0, 1.0, [1, 0.86, 0.66]], [-1.55, 1.45, -2.75, 0.7, [1, 0.74, 0.46]], [EX, 1.3, -6.9, 0.8, [1, 0.9, 0.72]], [1.3, 2.6, -5.6, 0.35, [1, 0.8, 0.6]], [0.1, 2.5, -3.4, OLD ? 0 : 0.45, [1, 0.84, 0.6]]];
function bake(g, col, amb = 0.5) {
  _c.set(col); const p = g.attributes.position, n = g.attributes.normal, N = p.count, c = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); let r = amb, gg = amb * 0.94, b = amb * 0.86;
    for (const [lx, ly, lz, s, k] of LAMPS) { const dx = lx - x, dy = ly - y, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1, f = Math.max(0, (nx * dx + ny * dy + nz * dz) / d) * s * 2.2 / (1 + 0.5 * d2); r += f * k[0]; gg += f * k[1]; b += f * k[2]; }
    c[i * 3] = Math.min(1.25, _c.r * r); c[i * 3 + 1] = Math.min(1.25, _c.g * gg); c[i * 3 + 2] = Math.min(1.25, _c.b * b); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/* the lobby's floor follows the ground under it (it rises ~0.4 m to the back here): FL(u, v), its height over the sidewalk */
let FL = () => 0;
const ibox = (L, w, h, d, x, y, z, col, amb) => { let g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / 0.5)), Math.max(1, Math.round(h / 0.5)), Math.max(1, Math.round(d / 0.5))).translate(x, y + FL(x, z), z); g.deleteAttribute('uv'); g = g.toNonIndexed(); L.push(bake(g, col, amb)); };
/* a lobby surface: a plane w×h in cells, turned (rx, ry), at (x, y, z); tiles: each cell a touch lighter or darker */
function iplane(L, w, h, cw, rx, ry, x, y, z, col, tile, amb) { let g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / cw)), Math.max(1, Math.round(h / cw))); g.deleteAttribute('uv'); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); if (rx === -Math.PI / 2) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + FL(p.getX(i), p.getZ(i))); } g = g.toNonIndexed(); bake(g, col, amb);
  if (tile) { const c = g.attributes.color.array; for (let t = 0; t < c.length / 18; t++) { const k = 1 + tile * (((t * 7919) % 13) / 13 - 0.5); for (let j = 0; j < 18; j++) c[t * 18 + j] *= k; } } L.push(g); }
/* a lit quad on the atlas (u0,v0 to u1,v1, v up), facing +z, or turned */
function aquad(L, w, h, x, y, z, uv, ry, col = 0xffffff) { const g = new THREE.PlaneGeometry(w, h); if (ry) g.rotateY(ry); g.translate(x, y, z); const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) ? uv[2] : uv[0], a.getY(i) ? uv[3] : uv[1]); g.userData.uv = 1; put(L, g, col); }
const WH = [0.45, 0.80, 0.49, 0.84];/* (the atlas's warm white patch) */
const lbox = (L, w, h, d, x, y, z, col) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y + (z < -0.3 && y < 2.5 ? FL(x, z) : 0), z); const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, 0.47, 0.82); g.userData.uv = 1; put(L, g, col); };

/* the atlas: the canopy's plate (1024×180: "650", a rule, DOMO), the wall plaque (256×384), a warm white patch */
function paintAtlas() {
  const C = document.createElement('canvas'); C.width = C.height = 1024; const g = C.getContext('2d');
  const draw = () => {
    g.fillStyle = '#1e1f22'; g.fillRect(0, 0, 1024, 180); g.fillStyle = '#f6efe2'; g.textBaseline = 'middle';
    g.font = `700 130px ${PF}`; g.textAlign = 'right'; g.fillText('650', 470, 98); g.fillRect(510, 40, 5, 100);
    g.font = `400 92px ${PF}`; g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = '18px'; g.fillText('DOMO', 556, 98); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.fillStyle = '#25262a'; g.fillRect(0, 200, 256, 384); g.strokeStyle = '#c9a774'; g.lineWidth = 6; g.strokeRect(14, 214, 228, 356); g.fillStyle = '#fff4e0'; g.textAlign = 'center';
    g.font = `700 112px ${PF}`; g.fillText('650', 128, 330); g.fillStyle = '#c9a774'; g.fillRect(58, 396, 140, 4); g.fillStyle = '#f6efe2'; g.font = `400 40px ${PF}`; if ('letterSpacing' in g) g.letterSpacing = '8px'; g.fillText('DOMO', 134, 452); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = `400 24px ${PF}`; g.fillStyle = '#d8cfc0'; g.fillText('rue Wellington', 128, 516);
    g.fillStyle = '#fff1d6'; g.fillRect(440, 140, 100, 100);
    paintSigns(g);
  }; draw();
  const T = new THREE.CanvasTexture(C); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4;
  if (document.fonts) Promise.all([document.fonts.load(`700 130px ${PF}`), document.fonts.load(`400 92px ${PF}`)]).then(() => { draw(); T.needsUpdate = true; }).catch(() => {});
  return T;
}
const PLATE = [0, 1 - 180 / 1024, 1, 1], PLAQ = [0, 1 - 584 / 1024, 0.25, 1 - 200 / 1024];
function poolTex() { const C = document.createElement('canvas'); C.width = C.height = 128; const g = C.getContext('2d'); const gr = g.createRadialGradient(64, 30, 4, 64, 56, 70); gr.addColorStop(0, 'rgba(255,206,150,1)'); gr.addColorStop(0.45, 'rgba(255,186,120,0.5)'); gr.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(C); }

const W = (u, v) => [DE.x + DE.tx * u + DE.nx * v, DE.z + DE.tz * u + DE.nz * v];
const LOC = (x, z) => { const dx = x - DE.x, dz = z - DE.z; return [dx * DE.tx + dz * DE.tz, dx * DE.nx + dz * DE.nz]; };
/* inside the lobby's floor (with the doorway): where the building is open to her */
const inLobby = (x, z, m = 0) => { const [u, v] = LOC(x, z); return Math.abs(u) < GW - 0.02 + m && v > -LD + 0.02 - m && v < PD + 0.4; };

export function buildDomoEntrance() {
  if (DE.built || !APT.door) return; DE.built = true;
  const dy = APT.doorYaw || 0, ix = -Math.sin(dy), iz = -Math.cos(dy);/* (into the building: doorYaw looks out to the street) */
  const Wl = APT.doorWall; let wx, wz, nx = -ix, nz = -iz;
  if (Wl && Wl.t < 9) { wx = Wl.x; wz = Wl.z; nx = Wl.nx; nz = Wl.nz; } else { wx = APT.door[0] + ix * 2.2; wz = APT.door[1] + iz * 2.2; }
  const tx = nz, tz = -nx; Object.assign(DE, { x: wx, z: wz, nx, nz, tx, tz, ry: Math.atan2(nx, nz) });
  const gy = heightAt(...W(0, 1.4)); DE.gy = gy; FL = (u, v) => Math.min(0.8, Math.max(0, heightAt(...W(u, Math.min(0, v))) - gy)); DE.FL = FL;
  const grp = new THREE.Group(); grp.name = 'domoEntrance'; grp.position.set(wx, gy, wz); grp.rotation.y = DE.ry; DE.grp = grp;
  const A = paintAtlas();
  // ---- outside: the portal, its header, the canopy, the threshold, the doormat, the planters, the side lights' frames, the plaque's body
  const X = [], CH = 0x2a2b2e, MU = 0x18191b, ST = 0xa49e94, SS = 0xb0b2b5, CON = 0x8d8a84;
  for (const s of [-1, 1]) box(X, PW, HD, PD, s * (GW + PW / 2), HD / 2, PD / 2, CH);
  box(X, 2 * GW, HD - HT, PD, 0, (HT + HD) / 2, PD / 2, CH);
  box(X, 2 * CW, CT, CD, 0, HD + CT / 2, CD / 2, CH);
  box(X, 2 * (GW + PW) + 0.2, 0.06, PD + 0.5, 0, -0.01, (PD + 0.5) / 2, ST);/* (the stone threshold) */
  box(X, 1.6, 0.025, 0.95, 0, 0.03, PD + 0.62, 0x2c2a28); box(X, 1.5, 0.03, 0.85, 0, 0.032, PD + 0.62, 0x4a3a2c);/* (the doormat, its border) */
  for (const s of [-1, 1]) { box(X, 0.06, DH, 0.08, s * 0.95, DH / 2, SZ, MU); box(X, 0.06, HT, 0.08, s * (GW - 0.03), HT / 2, SZ, MU);/* (the side lights' posts) */
    box(X, 0.95, 0.05, 0.1, s * (GW - 0.475), 0.025, SZ, MU);
    // the planters: a low concrete trough each side, a clipped box hedge and three grasses in it
    const px = s * (GW + PW + 0.55); box(X, 0.8, 0.55, 0.55, px, 0.275, 0.3, CON); box(X, 0.72, 0.06, 0.47, px, 0.53, 0.3, 0x3a2a1e);
    box(X, 0.66, 0.36, 0.4, px, 0.74, 0.3, 0x355a32); box(X, 0.5, 0.2, 0.3, px, 0.98, 0.3, 0x3f6a3a); }
  box(X, 2 * GW, 0.1, 0.12, 0, DH + 0.05, SZ, MU); box(X, 2 * GW, 0.06, 0.12, 0, HT - 0.03, SZ, MU);/* (the transom bar, its head) */
  box(X, 0.34, 0.5, 0.05, GW + PW + 0.55, 1.62, 0.025, 0x1c1d20);/* (the plaque's back, over the right planter) */
  const xm = new THREE.Mesh(merge(X), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 })); xm.name = 'domoFront'; grp.add(xm);
  // ---- the lit: the plate on the canopy, the plaque, the reveal round the doorway, the strip and downlights under the canopy, and the lobby's own lamps
  const E = [];
  aquad(E, 2.3, 0.4, 0, HD + CT / 2, CD + 0.005, PLATE);
  aquad(E, 0.3, 0.45, GW + PW + 0.55, 1.62, 0.052, PLAQ);
  for (const s of [-1, 1]) lbox(E, 0.025, HT - 0.05, 0.12, s * (GW - 0.013), HT / 2, 0.68, 0xffe2b8);/* (the reveal: a line of light down the piers' inner faces and under the header, outside the glass) */
  lbox(E, 2 * GW, 0.025, 0.12, 0, HT - 0.013, 0.68, 0xffe2b8);
  lbox(E, 2 * CW - 0.3, 0.02, 0.08, 0, HD - 0.01, CD - 0.18, 0xfff0d4);
  for (const u of [-1.2, 0, 1.2]) lbox(E, 0.16, 0.02, 0.16, u, HD - 0.01, CD * 0.55, 0xfff4e0);
  if (OLD) for (const [u, , v] of LAMPS.slice(0, 3)) lbox(E, 0.2, 0.02, 0.2, u, LH - 0.01, v, 0xfff6e6);
  lbox(E, 2 * GW - 0.6, 0.02, 0.06, 0, LH - 0.01, -0.5, 0xffe6c4);/* (a slot of light over the doors, inside) */
  lbox(E, 0.07, 0.12, 0.02, EX + EW + 0.32, 1.12, -LD + 0.012, 0xfff0c8); lbox(E, 0.05, 0.05, 0.01, EX + EW + 0.32, 1.12, -LD + 0.024, 0xff9a40);/* (the call button, lit) */
  if (OLD) lbox(E, 0.5, 0.06, 0.02, EX, 2.42, -LD + 0.012, 0xffb860);/* (the floor lamp over the lift: the floor indicator now, dressLobby) */
  lbox(E, 0.26, 0.22, 0.26, -1.55, 1.28, -2.75, 0xffd8a0);/* (the desk lamp's shade) */
  // the cabin: lit, a mirror at its back
  lbox(E, 2 * EW, 2.2, 0.02, EX, 1.1, -LD - 1.35, 0xcfc6b6); lbox(E, 0.02, 2.2, 1.35, EX - EW, 1.1, -LD - 0.675, 0xb89a74); lbox(E, 0.02, 2.2, 1.35, EX + EW, 1.1, -LD - 0.675, 0xb89a74);
  lbox(E, 2 * EW, 0.02, 1.35, EX, 0.01, -LD - 0.675, 0x7a6a58); lbox(E, 2 * EW, 0.02, 1.35, EX, 2.2, -LD - 0.675, 0xfff2dc);
  const lm = new THREE.MeshBasicMaterial({ map: A, vertexColors: true, toneMapped: false });
  const em = new THREE.Mesh(merge(E), lm); em.name = 'domoLit'; grp.add(em); DE.lit = lm;
  // ---- the lobby: floor, rug, walls, ceiling, the desk, the mailboxes, the bench, the plant, the lift's surround
  const I = [], MID = -LD / 2;
  iplane(I, 2 * GW, LD, 0.6, -Math.PI / 2, 0, 0, 0.0, MID, OLD ? 0xd2c4ad : 0x3e3b37, OLD ? 0.08 : 0.03);/* (the floor: under the terrazzo tiles it's their dark border and joints, dressLobby) */
  if (OLD) iplane(I, 1.5, 3.6, 0.5, -Math.PI / 2, 0, 0.1, 0.012, -3.4, 0x3b4a44, 0.0);/* (the rug) */
  iplane(I, LD, LH, 0.6, 0, Math.PI / 2, -GW, LH / 2, MID, 0x7d5636, 0, 0.42);/* (left: walnut) */
  iplane(I, LD, LH, 0.6, 0, -Math.PI / 2, GW, LH / 2, MID, 0xe0d5c2, 0, 0.5);/* (right: pale stone) */
  iplane(I, 2 * GW, LD, 0.8, Math.PI / 2, 0, 0, LH, MID, 0xeee4d2, 0, 0.55);/* (the ceiling) */
  { const B = 0x6a5a4a;/* the back wall, round the lift's opening */
    iplane(I, GW + EX - EW, LH, 0.6, 0, 0, (-GW + EX - EW) / 2, LH / 2, -LD, B, 0, 0.45); iplane(I, GW - EX - EW, LH, 0.6, 0, 0, (GW + EX + EW) / 2, LH / 2, -LD, B, 0, 0.45);
    { const f = FL(EX, -LD); iplane(I, 2 * EW, LH - 2.2 - f, 0.6, 0, 0, EX, 2.2 + f + (LH - 2.2 - f) / 2, -LD, B, 0, 0.45); }
    for (const s of [-1, 1]) ibox(I, 0.06, 2.26, 0.06, EX + s * (EW + 0.03), 1.13, -LD + 0.03, 0xb8b2a8);/* (the lift's steel jambs) */
    ibox(I, 2 * EW + 0.12, 0.06, 0.06, EX, 2.23, -LD + 0.03, 0xb8b2a8); ibox(I, 0.16, 0.3, 0.02, EX + EW + 0.32, 1.12, -LD + 0.01, 0xa8a49c); }
  for (const s of [-1, 1]) iplane(I, 0.02, LH, 1, 0, 0, s * (GW - 0.01), LH / 2, -0.01, 0x2a2b2e);/* (the corners at the glass) */
  // the concierge's desk against the left wall: walnut front, a stone top, a monitor, a lamp; its stool
  ibox(I, 0.7, 1.02, 1.7, -GW + 0.4, 0.51, -2.75, 0x6b4428); ibox(I, 0.8, 0.05, 1.8, -GW + 0.42, 1.045, -2.75, 0xe6ddd0); ibox(I, 0.04, 0.32, 0.5, -GW + 0.35, 1.25, -2.5, 0x222326);
  ibox(I, 0.03, 0.22, 0.03, -1.55, 1.15, -2.75, 0xc8a050);
  // the mailboxes on the right wall: a bronze bank of little doors
  ibox(I, 0.08, 1.2, 1.8, GW - 0.04, 1.15, -1.7, 0x6e5634); if (OLD) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) ibox(I, 0.02, 0.25, 0.26, GW - 0.085, 0.67 + j * 0.3, -2.45 + i * 0.3, 0x8a6c40, 0.55);
  // the bench, the plant
  if (OLD) { ibox(I, 0.45, 0.06, 1.3, GW - 0.27, 0.45, -4.1, 0x7a5232); for (const z of [-4.6, -3.6]) ibox(I, 0.4, 0.42, 0.06, GW - 0.27, 0.21, z, 0x2a2b2e); }
  if (OLD) ibox(I, 0.5, 0.6, 0.5, 1.4, 0.3, -5.8, 0x2e2a28); if (OLD) for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.18 + (k % 3) * 0.06; ibox(I, 0.22, 0.75 + (k % 2) * 0.3, 0.22, 1.4 + Math.cos(a) * r, 1.0 + (k % 3) * 0.2, -5.8 + Math.sin(a) * r, k % 2 ? 0x3f6a3a : 0x2f5530, 0.6); }
  // a big picture on the left wall past the desk
  if (OLD) { ibox(I, 0.04, 1.0, 1.4, -GW + 0.02, 1.75, -4.9, 0x1e1e20); ibox(I, 0.02, 0.86, 1.26, -GW + 0.05, 1.75, -4.9, 0xb86a40, 0.7); }
  const im = new THREE.MeshBasicMaterial({ vertexColors: true }); const imesh = new THREE.Mesh(merge(I), im); imesh.name = 'domoLobby'; grp.add(imesh); DE.inl = im; DE.inner = [];
  // ---- the glass: the side lights and the transom (fixed); the two leaves slide behind the side lights
  const gm = new THREE.MeshPhongMaterial({ color: 0xa6bcc6, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.12, depthWrite: false });
  const G = []; for (const s of [-1, 1]) G.push(new THREE.PlaneGeometry(GW - 0.95, DH).translate(s * (GW + 0.95) / 2, DH / 2, SZ)); G.push(new THREE.PlaneGeometry(2 * GW, HT - DH).translate(0, (HT + DH) / 2, SZ));
  G.forEach(g => g.deleteAttribute('uv')); const gl = new THREE.Mesh(mergeGeometries(G), gm); gl.name = 'domoGlass'; gl.renderOrder = 1; grp.add(gl); DE.glass = gm;
  const fm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 });
  for (const s of [-1, 1]) { const F = []; const w = 0.95;/* a leaf: its thin frame, a kick rail, a long pull */
    box(F, 0.05, DH, 0.05, s * 0.025, DH / 2, 0, MU); box(F, 0.05, DH, 0.05, s * (w - 0.025), DH / 2, 0, MU); box(F, w, 0.05, 0.05, s * w / 2, DH - 0.025, 0, MU); box(F, w, 0.14, 0.05, s * w / 2, 0.07, 0, SS);
    box(F, 0.03, 1.1, 0.03, s * 0.14, 1.2, 0.06, SS); box(F, 0.03, 1.1, 0.03, s * 0.14, 1.2, -0.06, SS);
    const lg = new THREE.Group(); lg.position.set(0, 0, DZ); lg.add(new THREE.Mesh(merge(F), fm)); const pg = new THREE.PlaneGeometry(w - 0.1, DH - 0.2).translate(s * w / 2, DH / 2 + 0.05, 0); pg.deleteAttribute('uv'); const pm = new THREE.Mesh(pg, gm); pm.renderOrder = 1; lg.add(pm); grp.add(lg); DE.leaves.push([lg, s]); }
  { const lfm = new THREE.MeshBasicMaterial({ vertexColors: true });/* the lift's two steel doors, sliding apart into the wall */
    for (const s of [-1, 1]) { const F = []; ibox(F, EW, 2.2, 0.04, s * EW / 2, 1.1, 0, 0xc4c0b8, 0.55); ibox(F, 0.01, 2.2, 0.045, s * 0.004, 1.1, 0, 0x6a6660, 0.5); const m = new THREE.Mesh(merge(F), lfm); const g = new THREE.Group(); g.position.set(EX, 0, -LD - 0.04); g.add(m);/* (its boxes already stand on the floor: ibox) */ grp.add(g); DE.lifts.push([g, s]); } }
  // the warm pool on the sidewalk
  const pm = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.2), pm); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.04, PD + 2.0); pl.renderOrder = 2; grp.add(pl); DE.glow = pm;
  grp.traverse(o => { o.userData.noFig = true; }); grp.updateMatrixWorld(true); scene.add(grp);
  // ---- colliders (absolute heights): the piers, the side lights, the doors (open only while they're open), the lobby's walls and its furniture
  const ry = DE.ry, ob = (u, v, hu, hv, top) => { const [cx, cz] = W(u, v); return addObb(cx, cz, hu, hv, ry, gy + top + FL(u, v), gy - 1); };
  TERR.anchor = 0; DE.ob = ob;
  for (const s of [-1, 1]) { ob(s * (GW + PW / 2), PD / 2, PW / 2, PD / 2, HD); ob(s * (GW + 0.95) / 2, SZ, (GW - 0.95) / 2, 0.06, HT); ob(s * (GW + PW + 0.55), 0.3, 0.4, 0.28, 0.6);/* (and the planters) */
    ob(s * (GW + 0.15), -LD / 2, 0.15, LD / 2, LH); }
  DE.dcol = ob(0, DZ, 0.95, 0.08, DH);
  ob(0, -LD - 0.15, GW, 0.15, LH);/* (the back wall, the lift too: she's taken up before it) */
  ob(-GW + 0.4, -2.75, 0.38, 0.88, 1.06); ob(GW - 0.27, OLD ? -4.1 : -4.25, 0.23, 0.66, 0.5); ob(1.4, -5.8, 0.3, 0.3, 1.6); ob(GW - 0.05, -1.7, 0.08, 0.92, 1.8);
  { const [lx, lz] = W(0, CD - 0.4); const L1 = addLight(lx, gy + HD - 0.2, lz, 0xffc890, 1.6, 8); L1.p = 2; }/* (the canopy's light: off by day) */
  { const [lx, lz] = W(0, -1.0); const L2 = addLight(lx, gy + 2.6, lz, 0xffd0a0, 1.4, 9); L2.p = 1; }/* (the lobby's, spilling out of the doors) */
  TERR.anchor = null;
  // ---- the building opens here: its walls drawn in the lobby's box are clipped away, its footprint notched, the drawn-wall stop and the "never into a building" rule let her in
  openBuilding(gy);
  // ---- the flat's way out: on the sidewalk in front of the doors (main.js leaveHome; domoOut puts her in the lobby instead)
  const out = W(0, PD + 0.9); APT.doorYaw = DE.ry; APT.door = [out[0] - nx * 1.4, out[1] - nz * 1.4];
  console.info('[domo] street door and lobby on Rue Wellington at', Math.round(wx), Math.round(wz), 'ground', gy.toFixed(2), Wl ? 'wall ' + Wl.t.toFixed(1) + ' m in' : 'no wall found', 'clipped', DE.clipN, 'folded', DE.shN, 'notched', DE.notchN, 'scan', DE.scanMs, 'ms');
}

/* the building around the lobby: every material drawn in its box gets six clip planes (intersection: only inside the box is cut); the
   footprint's polygon collider gets a notch the lobby's shape; Miko's walk rules are told the lobby is open floor */
function openBuilding(gy) {
  const P = [], c0 = new THREE.Vector3(), add = (nx, ny, nz, px, py, pz) => { const n = new THREE.Vector3(nx, ny, nz); P.push(new THREE.Plane(n, -n.dot(c0.set(px, py, pz)))); };
  const [ox, oz] = W(0, 0), t = [DE.tx, DE.tz], n = [DE.nx, DE.nz], at = (u, v) => W(u, v);
  { const [x, z] = at(GW + 0.03, 0); add(t[0], 0, t[1], x, 0, z); } { const [x, z] = at(-GW - 0.03, 0); add(-t[0], 0, -t[1], x, 0, z); }
  { const [x, z] = at(0, VF); add(n[0], 0, n[1], x, 0, z); } { const [x, z] = at(0, -LD - 1.6); add(-n[0], 0, -n[1], x, 0, z); }
  add(0, 1, 0, ox, gy + LH + 0.02, oz); add(0, -1, 0, ox, gy - 0.25, oz);
  DE.planes = P; DE.mats = new Set(); DE.seen = new WeakSet(); DE.shN = 0; renderer.localClippingEnabled = true; const t0 = performance.now(); clipScan(); DE.scanMs = Math.round(performance.now() - t0);
  // the footprint: a notch in the polygon collider round the lobby
  DE.notchN = 0; const [qx, qz] = W(0, -2);
  for (const c of queryCols(qx, qz, 0.1)) { if (!c.poly) continue; const Pp = c.poly; let best = -1, bd = 1e9;
    for (let i = 0; i < Pp.length; i++) { const a = Pp[i], b = Pp[(i + 1) % Pp.length], [ua, va] = LOC(a[0], a[1]), [ub, vb] = LOC(b[0], b[1]); if (Math.max(ua, ub) < -GW || Math.min(ua, ub) > GW) continue; const vm = Math.abs((va + vb) / 2); if (vm < bd && Math.abs(va - vb) < 1.5) { bd = vm; best = i; } }
    if (best < 0 || bd > 2.5) continue; const a = Pp[best], b = Pp[(best + 1) % Pp.length], [ua] = LOC(a[0], a[1]), [ub] = LOC(b[0], b[1]), s = ub > ua ? 1 : -1;
    const edgeAt = u => { const [ua2, va] = LOC(a[0], a[1]), [ub2, vb] = LOC(b[0], b[1]); const k = (u - ua2) / (ub2 - ua2 || 1); return W(u, va + (vb - va) * k + 0.3); };
    const ins = [edgeAt(-s * (GW + 0.02)), W(-s * (GW + 0.02), -LD - 0.02), W(s * (GW + 0.02), -LD - 0.02), edgeAt(s * (GW + 0.02))];
    Pp.splice(best + 1, 0, ...ins); DE.notchN++; }
  // her walk: the lobby is floor (the drawn-wall stop and the "never into a building" rule leave it be); its own walls are colliders
  const wk = coreWorld.walkable; coreWorld.walkable = (x, z, ox2, oz2, y) => (!S.indoor && inLobby(x, z) && (y === undefined || Math.abs(y - DE.gy) < 1)) ? true : wk(x, z, ox2, oz2, y);
  const nh = coreWorld.noseHit; if (nh) coreWorld.noseHit = (x, y, z, fx, fz, len) => inLobby(x, z, 0.8) ? null : nh(x, y, z, fx, fz, len);
  const bb = coreWorld.bodyBlocked; if (bb) coreWorld.bodyBlocked = (x, y, z, dx, dz, r) => (inLobby(x, z, 0.3) && inLobby(x + dx, z + dz, 0.3)) ? false : bb(x, y, z, dx, dz, r);
}

/* what the town draws across the lobby's box (cast through the doorway; meshes not looked at before, so a sign or a shopfront built
   later is caught on the next look): its material gets the lobby's clip planes; a shader material can't be clipped, so its triangles
   whose middles lie in the box are folded away */
const inBox = (x, y, z) => { const [u, v] = LOC(x, z); return Math.abs(u) < GW + 0.03 && v < VF && v > -LD - 1.6 && y > DE.gy - 0.25 && y < DE.gy + LH + 0.02; };
function fold(o) { const g = o.geometry, p = g.attributes.position, ix = g.index, M = o.matrixWorld, q = new THREE.Vector3(), N = ix ? ix.count : p.count, at = k => ix ? ix.getX(k) : k; let n = 0;
  for (let t = 0; t + 2 < N; t += 3) { const a = at(t), b = at(t + 1), c = at(t + 2); q.set(0, 0, 0); for (const k of [a, b, c]) q.add(_v.fromBufferAttribute(p, k)); q.multiplyScalar(1 / 3).applyMatrix4(M);/* (its middle in the box: a sign or a pane across the doorway) */
    if (inBox(q.x, q.y, q.z)) { for (const k of [b, c]) p.setXYZ(k, p.getX(a), p.getY(a), p.getZ(a)); n++; } }
  if (n) { p.needsUpdate = true; DE.shN += n; } }
function clipScan() {
  const gy = DE.gy, [cx, cz] = W(0, -LD / 2), cen = new THREE.Vector3(cx, gy + 1.5, cz), q = new THREE.Vector3(), B = [-GW - 0.03, GW + 0.03, -LD - 1.6, VF, gy - 0.25, gy + LH + 0.02];
  let n = 0;
  scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position || DE.seen.has(o)) return; let p = o; while (p) { if (p === DE.grp) return; p = p.parent; }
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere; if (!bs || !(bs.radius >= 0)) return; const c = bs.center.clone().applyMatrix4(o.matrixWorld); if (c.distanceTo(cen) > bs.radius * 1.05 + 8) return;
    DE.seen.add(o); n++; const P0 = g.attributes.position;
    if (!P0.array || P0.array.length < P0.count * P0.itemSize) { if (o.userData.cull !== undefined) clipMat(o.material); return; }/* (a town batch whose copy was let go: its sphere reaches the box, so its material is cut there) */
    /* one pass over its triangles: any whose extent (in the lobby's frame) overlaps the box */
    const P = g.attributes.position, ix = g.index, N = ix ? ix.count : P.count, M = o.matrixWorld, id = M.equals(_I), A = P.array, st = P.isInterleavedBufferAttribute ? null : P.itemSize;
    const U = new Float32Array(3), V = new Float32Array(3), Y = new Float32Array(3); let hit = false;
    for (let t = 0; t + 2 < N; t += 3) { for (let k = 0; k < 3; k++) { const vi = ix ? ix.getX(t + k) : t + k; if (st === 3) q.set(A[vi * 3], A[vi * 3 + 1], A[vi * 3 + 2]); else q.fromBufferAttribute(P, vi); if (!id) q.applyMatrix4(M); const dx = q.x - DE.x, dz = q.z - DE.z; U[k] = dx * DE.tx + dz * DE.tz; V[k] = dx * DE.nx + dz * DE.nz; Y[k] = q.y; }
      if (Math.max(U[0], U[1], U[2]) < B[0] || Math.min(U[0], U[1], U[2]) > B[1] || Math.max(V[0], V[1], V[2]) < B[2] || Math.min(V[0], V[1], V[2]) > B[3] || Math.max(Y[0], Y[1], Y[2]) < B[4] || Math.min(Y[0], Y[1], Y[2]) > B[5]) continue;
      hit = true; break; }
    if (!hit) return; const m = o.material;
    if ([].concat(m).some(mm => mm && (mm.isShaderMaterial || mm.isRawShaderMaterial))) fold(o); else clipMat(m); });
  DE.clipN = DE.mats.size; return n;
}
const _I = new THREE.Matrix4(), _v = new THREE.Vector3();
function clipMat(m) { for (const mm of [].concat(m)) { if (!mm || mm.isShaderMaterial || mm.isRawShaderMaterial || DE.mats.has(mm)) continue; DE.mats.add(mm); mm.clippingPlanes = DE.planes; mm.clipIntersection = true; mm.needsUpdate = true; } }
/* ---- the lobby's dressing (2026-12-12, the owner: "detail the apartment lobby, use real models"): terrazzo tiles in a dark border, stone
   slabs on the right wall and walnut slats on the left, a dropped soffit with a warm cove and round downlights, a ring pendant over the rug,
   numbered mailboxes, a parcel shelf with boxes, the recycling bin, the bench under a tall mirror, an armchair and a side table, a print,
   the extinguisher's cabinet, the lift's brushed doors and floor indicator, "Sortie" over the doors, the intercom outside, a walk-off mat,
   a bike by the door and real potted plants (assets/props). Built the first time she's near, in three merged meshes and the plants' few. */
const AR = (x0, y0, x1, y1) => [(x0 + 2) / 1024, 1 - (y1 - 2) / 1024, (x1 - 2) / 1024, 1 - (y0 + 2) / 1024];
/* the street atlas's signs (paintAtlas): "Sortie", the lift's floor indicator, the intercom's face */
function paintSigns(g) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#0f7a3c'; g.fillRect(560, 260, 440, 120); g.fillStyle = '#f4fff6'; g.font = `700 74px ${PF}`; if ('letterSpacing' in g) g.letterSpacing = '6px'; g.fillText('SORTIE', 800, 324); if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.fillStyle = '#111214'; g.fillRect(560, 400, 200, 80); g.fillStyle = '#ffb040'; g.font = `600 52px ${PF}`; g.fillText('RC', 680, 444);
  g.beginPath(); g.moveTo(600, 458); g.lineTo(624, 422); g.lineTo(648, 458); g.closePath(); g.fill();
  g.fillStyle = '#2c2e31'; g.fillRect(800, 400, 100, 180); g.fillStyle = '#9fd2e8'; g.fillRect(814, 414, 72, 44); g.fillStyle = '#1c2a33'; g.fillRect(820, 420, 60, 32);
  g.fillStyle = '#c9ccd0'; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { g.beginPath(); g.arc(824 + c * 26, 484 + r * 22, 7, 0, 7); g.fill(); }
  g.fillStyle = '#5a5e63'; for (let k = 0; k < 9; k++) g.fillRect(830 + (k % 3) * 8, 566 + Math.floor(k / 3) * 4, 3, 2);
}
const SORT = AR(560, 260, 1000, 380), FLR = AR(560, 400, 760, 480), ICOM = AR(800, 400, 900, 580);
/* the lobby's own atlas: terrazzo, pale stone, the mailboxes' bank, the rug, the mirror, the print, brushed steel, the mat, a label */
function lobbyAtlas() {
  const C = document.createElement('canvas'); C.width = C.height = 1024; const g = C.getContext('2d'); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#e4ddd0'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { const r = rnd(), c = r < 0.4 ? '#a8a197' : r < 0.6 ? '#5d5953' : r < 0.75 ? '#c9b9a0' : r < 0.87 ? '#b07a5a' : r < 0.95 ? '#8a9a8c' : '#f4f1ea'; g.fillStyle = c; const s = 1 + rnd() * (rnd() < 0.1 ? 7 : 3); g.save(); g.translate(rnd() * 512, rnd() * 512); g.rotate(rnd() * 3); g.fillRect(-s / 2, -s / 3, s, s * (0.4 + rnd() * 0.5)); g.restore(); }
  { const gr = g.createLinearGradient(512, 0, 1024, 512); gr.addColorStop(0, '#e9e1d4'); gr.addColorStop(1, '#ddd3c4'); g.fillStyle = gr; g.fillRect(512, 0, 512, 512);
    g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${120 + rnd() * 40},${112 + rnd() * 30},${100 + rnd() * 30},${0.08 + rnd() * 0.18})`; g.lineWidth = 0.6 + rnd() * 2.4; g.beginPath(); let x = 512 + rnd() * 512, y = rnd() * 80; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { const nx = x + (rnd() - 0.35) * 170, ny = y + 60 + rnd() * 90; g.quadraticCurveTo(x + (rnd() - 0.5) * 120, (y + ny) / 2, nx, ny); x = nx; y = ny; } g.stroke(); } }
  g.fillStyle = '#5c4630'; g.fillRect(0, 512, 384, 256);/* the mailboxes: 6 by 4 bronze doors, a number and a lock each */
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = 4 + c * 63.3, y = 516 + r * 62.5, gr = g.createLinearGradient(x, y, x + 60, y + 58); gr.addColorStop(0, '#9c7c4c'); gr.addColorStop(0.5, '#87683c'); gr.addColorStop(1, '#a3845a'); g.fillStyle = gr; g.fillRect(x, y, 59, 58);
    g.fillStyle = '#2a2018'; g.fillRect(x + 8, y + 8, 30, 11); g.fillStyle = '#f2e6cf'; g.font = `600 10px ${PF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String((5 - r) * 100 + c + 1), x + 23, y + 14);
    g.fillStyle = '#3a2c1c'; g.beginPath(); g.arc(x + 47, y + 40, 4, 0, 7); g.fill(); g.fillStyle = '#d8c59c'; g.fillRect(x + 46, y + 37, 2, 6); }
  g.fillStyle = '#26343a'; g.fillRect(384, 512, 256, 256); g.strokeStyle = '#c9b48c'; g.lineWidth = 5; g.strokeRect(398, 526, 228, 228); g.strokeStyle = '#7d8f86'; g.lineWidth = 2; g.strokeRect(410, 538, 204, 204);/* the rug */
  for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? 'rgba(201,180,140,0.55)' : 'rgba(125,143,134,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(420, 560 + k * 32); g.lineTo(512, 548 + k * 32 + 16); g.lineTo(604, 560 + k * 32); g.stroke(); }
  { const gr = g.createLinearGradient(640, 512, 768, 768); gr.addColorStop(0, '#d9dee0'); gr.addColorStop(0.45, '#9aa4a8'); gr.addColorStop(0.7, '#b9b1a4'); gr.addColorStop(1, '#6d675f'); g.fillStyle = gr; g.fillRect(640, 512, 128, 256);/* the mirror: a soft room in it */
    g.fillStyle = 'rgba(255,248,232,0.35)'; g.fillRect(660, 512, 10, 256); g.fillRect(676, 512, 4, 256); g.fillStyle = 'rgba(70,52,36,0.35)'; g.fillRect(724, 600, 44, 168); g.fillStyle = 'rgba(255,236,200,0.5)'; g.fillRect(700, 530, 30, 6); }
  g.fillStyle = '#efe9de'; g.fillRect(768, 512, 256, 256); g.fillStyle = '#c4643c'; g.beginPath(); g.arc(860, 630, 58, 0, 7); g.fill();/* the print: a terracotta sun, a blue hill, a line */
  g.fillStyle = '#2e4a6a'; g.beginPath(); g.moveTo(790, 740); g.quadraticCurveTo(900, 610, 1004, 700); g.lineTo(1004, 740); g.closePath(); g.fill(); g.fillStyle = '#d9b45a'; g.fillRect(930, 560, 46, 46); g.strokeStyle = '#1d1d1f'; g.lineWidth = 3; g.beginPath(); g.moveTo(800, 560); g.lineTo(990, 680); g.stroke();
  g.fillStyle = '#b8b5af'; g.fillRect(0, 768, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(60,60,60,0.12)'; g.fillRect(rnd() * 256, 768, 1, 256); }/* brushed steel, vertical grain */
  g.fillStyle = '#2b2b2a'; g.fillRect(256, 768, 256, 256); g.fillStyle = '#3c3b39'; for (let y = 776; y < 1016; y += 10) g.fillRect(264, y, 240, 4);/* the walk-off mat */
  g.fillStyle = '#b2202a'; g.fillRect(512, 768, 256, 64); g.fillStyle = '#fff'; g.font = `700 34px ${PF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXTINCTEUR', 640, 802);
  g.fillStyle = '#ffffff'; g.fillRect(992, 992, 32, 32);
  const T = new THREE.CanvasTexture(C); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4;
  for (const [f, x] of [['terrazzo', 0], ['stone', 512]]) { const im = new Image(); im.onload = () => { g.drawImage(im, x, 0, 512, 512); T.needsUpdate = true; }; im.src = 'assets/props/lobby/' + f + '.jpg'; }/* (the real CC0 photos, ambientCG: the painted ones stay if they're missing) */
  return T;
}
const TER = [0, 0, 512, 512], STN = [512, 0, 1024, 512], MBX = AR(0, 512, 384, 768), RUG = AR(384, 512, 640, 768), MIR = AR(640, 512, 768, 768), PRT = AR(768, 512, 1024, 768), STL = AR(0, 768, 256, 1024), MAT = AR(256, 768, 512, 1024), EXT = AR(512, 768, 768, 832), WHT = AR(992, 992, 1024, 1024);
/* a textured lobby quad: w×h turned (rx, ry) at (x, y, z), its atlas rect R; on the floor it follows FL, on a wall it rises with it; lit by bake */
function tq(L, w, h, rx, ry, x, y, z, R, col = 0xffffff, amb = 0.5, seg = 1) { let g = new THREE.PlaneGeometry(w, h, seg, seg); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); const p = g.attributes.position, a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, R[0] + (R[2] - R[0]) * a.getX(i), R[1] + (R[3] - R[1]) * a.getY(i));
  if (rx === -Math.PI / 2) for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + FL(p.getX(i), p.getZ(i))); else g.translate(0, FL(x, z), 0);
  g = g.toNonIndexed(); L.push(bake(g, col, amb)); }
/* a box all over one atlas rect (brushed steel), lit by bake */
function tbox(L, w, h, d, x, y, z, R, col = 0xffffff, amb = 0.5) { let g = new THREE.BoxGeometry(w, h, d).translate(x, y + FL(x, z), z); const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, R[0] + (R[2] - R[0]) * a.getX(i), R[1] + (R[3] - R[1]) * a.getY(i)); g = g.toNonIndexed(); L.push(bake(g, col, amb)); }
/* any shape, untextured, standing on the lobby's floor at (x, y, z), lit by bake */
function igeo(L, g, x, y, z, col, amb) { g.translate(x, y + FL(x, z), z); g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); L.push(bake(g, col, amb)); }
/* a lit shape (the downlights' discs, the pendant's ring) on the street atlas's white */
function lgeo(L, g, col) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, 0.47, 0.82); g.userData.uv = 1; put(L, g, col); }

function dressLobby() {
  DE.dressed = true; TERR.anchor = 0; const t0 = performance.now(), D = [], T = [], E = [], grp = DE.grp, H = Math.PI / 2;
  const ALT = {}, al = (k, L) => ((ALT[k] = ALT[k] || { D: [], E: [] })[L]);/* (the stand-ins for the real models: built, but only drawn when their model doesn't load) */
  // ---- the floor: terrazzo tiles inside a dark border (the shell's floor shows between them as joints); a walk-off mat inside the doors; the rug
  { const nu = 5, nv = 8, u0 = -GW + 0.2, v0 = -0.1, tw = (2 * GW - 0.4) / nu, th = (LD - 0.3) / nv;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = (i * 5 + j * 3) % 4, R = AR(TER[0] + (k % 2) * 256, TER[1] + (k >> 1) * 256, TER[0] + (k % 2) * 256 + 256, TER[1] + (k >> 1) * 256 + 256);
      tq(T, tw - 0.012, th - 0.012, -H, 0, u0 + (i + 0.5) * tw, 0.004, v0 - (j + 0.5) * th, R, 0xffffff, 0.5, 2); } }
  tq(T, 1.9, 0.9, -H, 0, 0, 0.03, -0.55, MAT, 0xffffff, 0.55, 4);
  tq(T, 1.5, 2.9, -H, 0, 0.1, 0.035, -3.45, RUG, 0xffffff, 0.5, 8);/* (fine enough to follow the floor's rise over the tiles) */
  // ---- the walls: pale stone slabs on the right (joints between), walnut slats on the left, a steel base
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const k = (i + j * 2) % 3, R = AR(STN[0] + k * 160, STN[1] + j * 150, STN[0] + k * 160 + 190, STN[1] + j * 150 + 200);
    tq(T, LD / 5 - 0.01, 1.03, 0, -H, GW - 0.004, 0.53 + j * 1.04, -(i + 0.5) * LD / 5, R, 0xffffff, 0.5, 2); }
  for (let v = -0.12; v > -LD + 0.06; v -= 0.09) ibox(D, 0.035, LH - 0.24, 0.045, -GW + 0.02, (LH - 0.24) / 2, v, ((v * 100) | 0) % 3 ? 0x6e4a2c : 0x80583a, 0.42);
  ibox(D, 0.012, 0.07, LD, GW - 0.01, 0.035, -LD / 2, 0x3a3b3e);
  // ---- the ceiling: a dropped soffit along both long walls with a warm cove on its inner edge; round downlights; the pendant's ring
  for (const s of [-1, 1]) { ibox(D, 0.34, 0.2, LD, s * (GW - 0.17), LH - 0.1 - FL(s * GW, -LD / 2), -LD / 2, 0xe8dfcf, 0.55); lbox(E, 0.02, 0.025, LD - 0.1, s * (GW - 0.35), LH - 0.19, -LD / 2, 0xffd9a0); }
  for (const u of [-0.75, 0.85]) for (const v of [-1.1, -2.6, -4.3, -5.6]) { lgeo(E, new THREE.CircleGeometry(0.085, 14).rotateX(H).translate(u, LH - 0.006, v), 0xfff4e2); lgeo(E, new THREE.RingGeometry(0.085, 0.105, 14).rotateX(H).translate(u, LH - 0.005, v), 0x8a8780); }
  lgeo(al('pendant', 'E'), new THREE.TorusGeometry(0.42, 0.028, 6, 36).rotateX(H).translate(0.1, 2.55, -3.45), 0xfff0d4);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; ibox(al('pendant', 'D'), 0.008, LH - 2.55, 0.008, 0.1 + Math.cos(a) * 0.42, (LH + 2.55) / 2 - FL(0.1, -3.45), -3.45 + Math.sin(a) * 0.42, 0x1c1c1e, 0.6); }
  igeo(al('pendant', 'D'), new THREE.CylinderGeometry(0.08, 0.08, 0.02, 14), 0.1, LH - 0.01 - FL(0.1, -3.45), -3.45, 0x2a2a2c, 0.6);
  // ---- "Sortie" over the street doors, inside; the intercom on the right pier outside
  ibox(D, 0.6, 0.2, 0.06, 0, 2.78 - FL(0, -0.3), -0.3, 0xf2f0ea, 0.7); ibox(D, 0.015, LH - 2.88, 0.015, 0, (LH + 2.88) / 2 - FL(0, -0.3), -0.3, 0x9a9a9a, 0.6);
  aquad(E, 0.55, 0.15, 0, 2.78, -0.335, SORT, Math.PI);
  aquad(E, 0.18, 0.324, GW + PW / 2, 1.35, PD + 0.006, ICOM);
  // ---- the lift: brushed doors (its two leaves), a steel portal, the floor indicator over it, the call buttons' up arrow
  for (const s of [-1, 1]) tbox(T, 0.1, 2.3, 0.08, EX + s * (EW + 0.05), 1.15, -LD + 0.04, STL, 0xffffff, 0.6);
  tbox(T, 2 * EW + 0.3, 0.1, 0.08, EX, 2.31, -LD + 0.04, STL, 0xffffff, 0.6);
  ibox(D, 0.4, 0.16, 0.03, EX, 2.55, -LD + 0.015, 0x1a1b1d); aquad(E, 0.3, 0.12, EX, 2.55 + FL(EX, -LD), -LD + 0.032, FLR);
  for (const [g, s] of DE.lifts) { g.remove(g.children[0]); const F = []; tbox(F, EW, 2.2, 0.04, s * EW / 2, 1.1, 0, STL, 0xffffff, 0.62); tbox(F, 0.01, 2.2, 0.045, s * 0.004, 1.1, 0, STL, 0x6a6660, 0.5); g.add(new THREE.Mesh(merge(F), DE.tmat || (DE.tmat = new THREE.MeshBasicMaterial({ map: lobbyAtlas(), vertexColors: true })))); DE.tmat.userData.noSign = 1; }
  // ---- the mailboxes' numbered doors; under them the blue recycling bin
  tq(T, 1.8, 1.2, 0, -H, GW - 0.085, 1.15, -1.7, MBX, 0xffffff, 0.55);
  ibox(D, 0.34, 0.52, 0.42, GW - 0.27, 0.26, -2.3, 0x1f5fa8, 0.5); ibox(D, 0.36, 0.04, 0.44, GW - 0.27, 0.54, -2.3, 0x1a4f8c, 0.5); ibox(D, 0.005, 0.12, 0.12, GW - 0.442, 0.3, -2.3, 0xe8eef4, 0.7);
  // ---- the parcel shelf: a black steel frame, three shelves, a few boxes on them
  { const u = GW - 0.24, v = -3.05; for (const a of [-0.34, 0.34]) for (const b of [-0.19, 0.19]) ibox(D, 0.025, 1.5, 0.025, u + b, 0.75, v + a, 0x1e1f21);
    for (const y of [0.12, 0.6, 1.08, 1.48]) ibox(D, 0.4, 0.025, 0.7, u, y, v, 0x2a2b2d);
    const BX = [[0.12, 0.3, 0.22, 0.26, -0.18, 0xb38a5c], [0.12, 0.28, 0.18, 0.2, 0.15, 0xa67e50], [0.6, 0.34, 0.2, 0.3, -0.12, 0xbf9868], [0.6, 0.2, 0.14, 0.24, 0.2, 0xe9e5dc], [1.08, 0.26, 0.16, 0.36, 0.05, 0xae8656], [0.12, 0.32, 0.12, 0.24, 0.0, 0x9c7448]];
    for (const [y, w, h, d, dv, c] of BX) { const P = al('parcel', 'D'); ibox(P, w, h, d, u - 0.02, y + 0.013 + h / 2, v + dv, c, 0.55); ibox(P, w + 0.004, 0.004, 0.05, u - 0.02, y + 0.015 + h, v + dv, 0xd6c49a, 0.6); }
    DE.ob(u, v, 0.21, 0.36, 1.5); }
  // ---- the bench under a tall mirror in a brass frame
  { const v = -4.25; ibox(D, 0.42, 0.34, 1.3, GW - 0.27, 0.21, v, 0x6b4428); ibox(D, 0.44, 0.08, 1.28, GW - 0.27, 0.42, v, 0x4f5d66, 0.5); ibox(D, 0.36, 0.04, 1.2, GW - 0.27, 0.02, v, 0x1e1f21);
    ibox(D, 0.04, 1.5, 0.9, GW - 0.025, 1.68, v, 0x9a7a44, 0.55); tq(T, 0.8, 1.4, 0, -H, GW - 0.048, 1.68, v, MIR, 0xffffff, 0.75); }
  // ---- the armchair (cognac leather, walnut legs) and a round side table with a lamp-lit vase; the print over them
  { const u = -GW + 0.5, v = -4.35, L = 0x8a5a36, C = al('armchair', 'D'); ibox(C, 0.62, 0.16, 0.7, u + 0.04, 0.36, v, L, 0.5); ibox(C, 0.16, 0.5, 0.74, u - 0.27, 0.62, v, 0x7c5030, 0.5);
    for (const s of [-1, 1]) ibox(C, 0.62, 0.2, 0.1, u + 0.02, 0.52, v + s * 0.36, 0x7c5030, 0.5); for (const a of [-1, 1]) for (const b of [-1, 1]) ibox(C, 0.04, 0.28, 0.04, u + a * 0.26, 0.14, v + b * 0.3, 0x3a2616);
    ibox(C, 0.5, 0.06, 0.6, u + 0.06, 0.47, v, 0x9a6a42, 0.55); DE.ob(u, v, 0.36, 0.42, 0.8);
    const tu = -GW + 0.42, tv = -5.25, B = al('side_table', 'D'); igeo(B, new THREE.CylinderGeometry(0.24, 0.24, 0.03, 16), tu, 0.56, tv, 0x6b4428, 0.55); igeo(B, new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), tu, 0.28, tv, 0x1e1f21); igeo(B, new THREE.CylinderGeometry(0.16, 0.16, 0.02, 14), tu, 0.01, tv, 0x1e1f21);
    igeo(al('vase', 'D'), new THREE.CylinderGeometry(0.05, 0.07, 0.24, 10), tu + 0.06, 0.695, tv - 0.05, 0xd8d0c2, 0.6); ibox(B, 0.16, 0.03, 0.22, tu - 0.06, 0.59, tv + 0.06, 0x2e4a6a, 0.55); DE.ob(tu, tv, 0.25, 0.25, 0.6);
    ibox(D, 0.03, 1.12, 0.92, -GW + 0.075, 1.72, v, 0x1c1c1e); tq(T, 0.76, 0.98, 0, H, -GW + 0.092, 1.72, v, PRT, 0xffffff, 0.62); }
  // ---- the extinguisher's cabinet on the back wall, left of the lift: a white box, a red one inside, its label over it
  { const u = -1.5, v = -LD, X = al('extinguisher', 'D'); for (const s of [-1, 1]) ibox(D, 0.03, 0.78, 0.3, u + s * 0.215, 1.15, v + 0.15, 0xeeeae2, 0.55); for (const y of [0.775, 1.525]) ibox(D, 0.46, 0.03, 0.3, u, y, v + 0.15, 0xeeeae2, 0.55); ibox(D, 0.4, 0.72, 0.02, u, 1.15, v + 0.012, 0x6a1418, 0.5);/* (a deep box, open: the real extinguisher stands in it) */
    igeo(X, new THREE.CylinderGeometry(0.075, 0.075, 0.44, 12), u, 1.04, v + 0.16, 0xc0202a, 0.6); igeo(X, new THREE.CylinderGeometry(0.03, 0.04, 0.08, 8), u, 1.3, v + 0.16, 0x1e1f21); ibox(X, 0.1, 0.02, 0.03, u + 0.03, 1.35, v + 0.16, 0x1e1f21);
    tq(T, 0.32, 0.08, 0, 0, u, 1.64, v + 0.012, EXT, 0xffffff, 0.65); }
  // ---- the desk: a fluted walnut front, a tray of letters
  for (let v = -1.95; v > -3.56; v -= 0.07) ibox(D, 0.025, 0.96, 0.035, -GW + 0.765, 0.49, v, ((v * 100) | 0) % 2 ? 0x5c3a22 : 0x6e4630, 0.42);
  ibox(D, 0.22, 0.03, 0.3, -GW + 0.4, 1.085, -3.2, 0x1e1f21); ibox(D, 0.2, 0.02, 0.26, -GW + 0.4, 1.105, -3.2, 0xf2ede2, 0.65);
  const tmat = DE.tmat || (DE.tmat = new THREE.MeshBasicMaterial({ map: lobbyAtlas(), vertexColors: true })); tmat.userData.noSign = 1;/* (the whole lobby on one picture: core.js signNote) */
  const dm = new THREE.Mesh(merge(D), DE.inl), tm = new THREE.Mesh(merge(T), tmat), em = new THREE.Mesh(merge(E), DE.lit); dm.name = 'domoDress'; tm.name = 'domoDressT'; em.name = 'domoDressLit';
  for (const m of [dm, tm, em]) { m.userData.noFig = true; grp.add(m); DE.inner.push(m); }
  // ---- colliders round the bike and the plants (bench, desk, mailboxes and the back plant already have theirs)
  DE.ob(-GW + 0.28, -1.0, 0.22, 0.88, 0.9); DE.ob(GW - 0.5, -0.4, 0.3, 0.3, 1.2); DE.ob(GW - 0.27, -2.3, 0.2, 0.23, 0.6); TERR.anchor = null;
  // ---- the real models, baked like the rest, every copy of a material merged: assets/props (two potted plants, a bike by the door) and
  //      assets/props/lobby (CC0, Poly Haven, 2026-12-12: the armchair, the side table and its vase, the pendant, the extinguisher, three
  //      parcels, a calathea on the desk, the clock over it); a lobby model that doesn't load leaves its stand-in (ALT) drawn instead
  const PL = [['potted_plant', 1.3, -5.8, 0.4, 1.5], ['potted_plant', GW - 0.5, -0.4, 2.1, 1.25], ['bicycle', -GW + 0.28, -1.0, 0.0, 1.0],
    ['lobby/armchair', -GW + 0.5, -4.35, H, 1], ['lobby/side_table', -GW + 0.42, -5.25, 0.3, 1], ['lobby/vase', -GW + 0.46, -5.3, 0, 0.75, 0.55],
    ['lobby/pendant', 0.1, -3.45, 0, 1, LH - 0.95, 1], ['lobby/extinguisher', -1.5, -LD + 0.17, 0, 0.85, 0.79], ['lobby/calathea', -GW + 0.42, -2.0, 0.6, 1.1, 1.07], ['lobby/wall_clock', -GW + 0.072, -2.75, H, 1, 2.15],
    ['lobby/parcel', GW - 0.26, -2.93, 0, 0.8, 0.133], ['lobby/parcel', GW - 0.26, -3.2, 0.2, 0.62, 0.613], ['lobby/parcel', GW - 0.26, -2.95, -0.25, 0.55, 1.093]];
  const tmp = ALT; import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => { const ld = new GLTFLoader(), by = {}, G = new Map(), bad = new Set();
    for (const [k] of PL) by[k] = by[k] || ld.loadAsync('assets/props/' + k + '.glb?v=7').catch(e => { bad.add(k); return null; });
    return Promise.all(PL.map(async ([k, u, v, ry, s, y = 0, noFL]) => { const gl = await by[k]; if (!gl) return; gl.scene.updateMatrixWorld(true); const M = new THREE.Matrix4().compose(new THREE.Vector3(u, y + (noFL ? 0 : FL(u, v)), v), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
      gl.scene.traverse(o => { if (!o.isMesh) return; const m = o.material, cut = m.alphaTest > 0 || /leaf|leaves|plant|calathea/i.test(m.name || '') && !/pot$/i.test(m.name || ''), glow = /glass|globe/i.test(m.name || ''); let g = o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(M); if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals();
        if (glow) { g.deleteAttribute('uv'); bake(g, 0xffffff, 1.3); }/* (the pendant's glass: lit from inside) */
        else { const col = m.map ? (cut ? 0xf2fff0 : 0xffffff) : /FF5722/i.test(m.name || '') ? 0x2a6a74 : m.color.getHex(); bake(g, col, 0.55); if (!m.map) g.deleteAttribute('uv'); }
        const key = k + '|' + (m.name || '') + (glow ? '|glow' : ''); let e = G.get(key); if (!e) G.set(key, e = { L: [], m, cut, glow, k }); e.L.push(g); }); }))
      .then(() => { for (const e of G.values()) { const { m, cut, glow, k } = e, mm = glow ? new THREE.MeshBasicMaterial({ color: 0xfff0d8, vertexColors: true, toneMapped: false }) : new THREE.MeshBasicMaterial({ map: m.map || null, vertexColors: true, alphaTest: cut ? 0.45 : 0, side: cut ? THREE.DoubleSide : THREE.FrontSide }); if (mm.map) mm.map.colorSpace = THREE.SRGBColorSpace;
          const me = new THREE.Mesh(e.L.length > 1 ? merge(e.L) : e.L[0], mm); me.name = 'domoProp_' + k; me.userData.noFig = true; me.visible = DE.inner[0].visible; grp.add(me); me.updateMatrixWorld(true); DE.inner.push(me); }
        for (const [k, a] of Object.entries(tmp)) { if (!bad.has('lobby/' + k)) { a.D.concat(a.E).forEach(g => g.dispose()); continue; }/* (its model's here: the stand-in goes) */
          for (const [L, mat] of [[a.D, DE.inl], [a.E, DE.lit]]) if (L.length) { const me = new THREE.Mesh(merge(L), mat); me.name = 'domoAlt_' + k; me.userData.noFig = true; me.visible = DE.inner[0].visible; grp.add(me); me.updateMatrixWorld(true); DE.inner.push(me); } }
        if (bad.size) console.warn('[domo] lobby models missing, stand-ins drawn:', [...bad].join(', ')); });
  }).catch(e => console.warn('[domo] lobby props', e));
  console.info('[domo] lobby dressed in', Math.round(performance.now() - t0), 'ms');
}
/* out of the flat (main.js leaveHome): in the lobby, stepping out of the lift, turned to the street (not for the opening's first way out) */
export function domoOut() {
  if (!DE.built || S.introOut) return null; const [x, z] = W(EX, -LD + 0.75); DE.ea = 0; DE.closing = false; DE.arm = false; DE.a = 0;
  return [x, heightAt(x, z) + 0.05, z, DE.ry];
}
/* every frame: the hour's light, the street doors and the lift's; true once she walks into the lift (main.js dips her into the flat) */
export function domoStep(dt, ok) {
  if (!DE.built) { if (APT.door && APT.group) buildDomoEntrance(); else return false; }
  { const dd = Math.hypot(dog.pos.x - DE.x, dog.pos.z - DE.z), on = !S.indoor && dd < 60; if (on && !DE.dressed && !OLD) try { dressLobby(); } catch (e) { console.warn('[domo] lobby dressing', e); TERR.anchor = null; } for (const m of DE.inner) m.visible = on; }/* (the lobby's dressing: built the first time she's near, hidden when she's not; its shell stays, the wall is cut there) */
  if ((DE.scanT = (DE.scanT || 0) - dt) < 0) { DE.scanT = 3; if (!S.indoor && Math.hypot(dog.pos.x - DE.x, dog.pos.z - DE.z) < 70) clipScan(); }/* (anything built near since) */
  const nk = TOD.lampK || 0; DE.lit.color.setScalar(1 + 0.15 * nk); DE.glow.opacity = 0.12 + 0.78 * nk; DE.glass.opacity = 0.12 - 0.05 * nk;
  const [u, v] = LOC(dog.pos.x, dog.pos.z), near = !S.indoor && Math.abs(dog.pos.y - DE.gy) < 1.5;
  // the street doors: apart while she's within a few steps of them, either side; the doorway shut to her while they're not
  const want = near && Math.abs(u) < 2.6 && v > -2.6 && v < 3.2 ? 1 : 0;
  DE.a += Math.sign(want - DE.a) * Math.min(Math.abs(want - DE.a), dt * (want ? 2.4 : 1.6)); const e = sm(DE.a);
  for (const [g, s] of DE.leaves) g.position.x = s * 0.9 * e;
  if (DE.dcol) DE.dcol.top = DE.gy + (DE.a > 0.8 ? -5 : DH);
  // the lift: open and lit, waiting; shut as she's taken up; open again as she steps out of it
  if (S.indoor) { DE.ea = 0; DE.ew = 1; DE.arm = false; } else if (!DE.closing) DE.ea = Math.min(1, DE.ea + dt * 1.1);
  if (DE.closing) { DE.ea = Math.max(0, DE.ea - dt * 1.8); if (DE.ea <= 0) DE.closing = false; }
  const le = sm(DE.ea); for (const [g, s] of DE.lifts) g.position.x = EX + s * (EW - 0.04) * le;
  if (S.indoor || !near) return false;
  const inZ = v < -LD + 1.5 && Math.abs(u - EX) < 0.9;
  if (!inZ) { if (v > -LD + 2.0) DE.arm = true; return false; }
  if (!ok || !DE.arm || dog.speed < 0.15) return false;
  const at = -(Math.sin(dog.yaw) * DE.nx + Math.cos(dog.yaw) * DE.nz); if (at < 0.4) return false;
  DE.arm = false; DE.closing = true; return true;
}
window.__mikoDomo = DE;
