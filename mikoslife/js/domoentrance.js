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
/* geometry: everything merged non-indexed, uv gone, a colour per vertex */
function put(L, g, col) { if (g.attributes.uv && !g.userData.uv) g.deleteAttribute('uv'); if (g.index) g = g.toNonIndexed(); if (col !== undefined) { _c.set(col); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); } L.push(g); return g; }
const box = (L, w, h, d, x, y, z, col) => put(L, new THREE.BoxGeometry(w, h, d).translate(x, y, z), col);
const merge = L => { const g = mergeGeometries(L); L.forEach(x => x.dispose()); return g; };
/* the lobby's light, baked into its vertex colours: a warm fill and its lamps (u, y, v, strength, rgb) */
const LAMPS = [[0, 2.95, -1.3, 1.0, [1, 0.86, 0.66]], [0, 2.95, -3.2, 1.0, [1, 0.86, 0.66]], [0, 2.95, -5.0, 1.0, [1, 0.86, 0.66]], [-1.55, 1.45, -2.75, 0.7, [1, 0.74, 0.46]], [EX, 1.3, -6.9, 0.8, [1, 0.9, 0.72]], [1.3, 2.6, -5.6, 0.35, [1, 0.8, 0.6]]];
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
  for (const [u, , v] of LAMPS.slice(0, 3)) lbox(E, 0.2, 0.02, 0.2, u, LH - 0.01, v, 0xfff6e6);
  lbox(E, 2 * GW - 0.6, 0.02, 0.06, 0, LH - 0.01, -0.5, 0xffe6c4);/* (a slot of light over the doors, inside) */
  lbox(E, 0.07, 0.12, 0.02, EX + EW + 0.32, 1.12, -LD + 0.012, 0xfff0c8); lbox(E, 0.05, 0.05, 0.01, EX + EW + 0.32, 1.12, -LD + 0.024, 0xff9a40);/* (the call button, lit) */
  lbox(E, 0.5, 0.06, 0.02, EX, 2.42, -LD + 0.012, 0xffb860);/* (the floor lamp over the lift) */
  lbox(E, 0.26, 0.22, 0.26, -1.55, 1.28, -2.75, 0xffd8a0);/* (the desk lamp's shade) */
  // the cabin: lit, a mirror at its back
  lbox(E, 2 * EW, 2.2, 0.02, EX, 1.1, -LD - 1.35, 0xcfc6b6); lbox(E, 0.02, 2.2, 1.35, EX - EW, 1.1, -LD - 0.675, 0xb89a74); lbox(E, 0.02, 2.2, 1.35, EX + EW, 1.1, -LD - 0.675, 0xb89a74);
  lbox(E, 2 * EW, 0.02, 1.35, EX, 0.01, -LD - 0.675, 0x7a6a58); lbox(E, 2 * EW, 0.02, 1.35, EX, 2.2, -LD - 0.675, 0xfff2dc);
  const lm = new THREE.MeshBasicMaterial({ map: A, vertexColors: true, toneMapped: false });
  const em = new THREE.Mesh(merge(E), lm); em.name = 'domoLit'; grp.add(em); DE.lit = lm;
  // ---- the lobby: floor, rug, walls, ceiling, the desk, the mailboxes, the bench, the plant, the lift's surround
  const I = [], MID = -LD / 2;
  iplane(I, 2 * GW, LD, 0.6, -Math.PI / 2, 0, 0, 0.0, MID, 0xd2c4ad, 0.08);
  iplane(I, 1.5, 3.6, 0.5, -Math.PI / 2, 0, 0.1, 0.012, -3.4, 0x3b4a44, 0.0);/* (the rug) */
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
  ibox(I, 0.08, 1.2, 1.8, GW - 0.04, 1.15, -1.7, 0x6e5634); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) ibox(I, 0.02, 0.25, 0.26, GW - 0.085, 0.67 + j * 0.3, -2.45 + i * 0.3, 0x8a6c40, 0.55);
  // the bench, the plant
  ibox(I, 0.45, 0.06, 1.3, GW - 0.27, 0.45, -4.1, 0x7a5232); for (const z of [-4.6, -3.6]) ibox(I, 0.4, 0.42, 0.06, GW - 0.27, 0.21, z, 0x2a2b2e);
  ibox(I, 0.5, 0.6, 0.5, 1.4, 0.3, -5.8, 0x2e2a28); for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.18 + (k % 3) * 0.06; ibox(I, 0.22, 0.75 + (k % 2) * 0.3, 0.22, 1.4 + Math.cos(a) * r, 1.0 + (k % 3) * 0.2, -5.8 + Math.sin(a) * r, k % 2 ? 0x3f6a3a : 0x2f5530, 0.6); }
  // a big picture on the left wall past the desk
  ibox(I, 0.04, 1.0, 1.4, -GW + 0.02, 1.75, -4.9, 0x1e1e20); ibox(I, 0.02, 0.86, 1.26, -GW + 0.05, 1.75, -4.9, 0xb86a40, 0.7);
  const im = new THREE.MeshBasicMaterial({ vertexColors: true }); const imesh = new THREE.Mesh(merge(I), im); imesh.name = 'domoLobby'; grp.add(imesh); DE.inl = im;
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
  TERR.anchor = 0;
  for (const s of [-1, 1]) { ob(s * (GW + PW / 2), PD / 2, PW / 2, PD / 2, HD); ob(s * (GW + 0.95) / 2, SZ, (GW - 0.95) / 2, 0.06, HT); ob(s * (GW + PW + 0.55), 0.3, 0.4, 0.28, 0.6);/* (and the planters) */
    ob(s * (GW + 0.15), -LD / 2, 0.15, LD / 2, LH); }
  DE.dcol = ob(0, DZ, 0.95, 0.08, DH);
  ob(0, -LD - 0.15, GW, 0.15, LH);/* (the back wall, the lift too: she's taken up before it) */
  ob(-GW + 0.4, -2.75, 0.38, 0.88, 1.06); ob(GW - 0.27, -4.1, 0.23, 0.66, 0.5); ob(1.4, -5.8, 0.3, 0.3, 1.6); ob(GW - 0.05, -1.7, 0.08, 0.92, 1.8);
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
/* out of the flat (main.js leaveHome): in the lobby, stepping out of the lift, turned to the street (not for the opening's first way out) */
export function domoOut() {
  if (!DE.built || S.introOut) return null; const [x, z] = W(EX, -LD + 0.75); DE.ea = 0; DE.closing = false; DE.arm = false; DE.a = 0;
  return [x, heightAt(x, z) + 0.05, z, DE.ry];
}
/* every frame: the hour's light, the street doors and the lift's; true once she walks into the lift (main.js dips her into the flat) */
export function domoStep(dt, ok) {
  if (!DE.built) { if (APT.door && APT.group) buildDomoEntrance(); else return false; }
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
