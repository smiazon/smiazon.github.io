// ============================================================================
//  DOMO's street door, 650 Rue Wellington (2026-12-06, the owner: "add an entrance to 650 rue wellington ... light up with glass windows
//  to the entrance and if we enter it, it fades to us going to the apartment"). A modern condo lobby entrance on the Wellington wall where
//  the flat's way out lands (world.js APT.door / APT.doorWall): a charcoal portal standing out from the wall, double glass doors between
//  two side lights, a transom, a slim canopy with "650" on its edge and a light strip under it, the lobby lit behind the glass (painted,
//  as every street room is: interiors.js). Brighter at night, with a warm pool on the pavement. Walking at the glass from the sidewalk
//  dips into the flat (main.js walkInHome); leaving the flat puts her back out in front of it. Four draws, built once.
// ============================================================================
import { THREE, S, scene, addObb, addLight, TERR } from './core.js';
import { APT, heightAt } from './world.js';
import { dog } from './actors.js';
import { TOD } from './daytime.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const HW = 1.6, PW = 0.25, PD = 0.55, GZ = 0.3, HT = 3.0, HD = 3.32, DH = 2.3;/* (glazing half-width, portal piers' width and depth, the glass's plane, transom top, header top, doors' height) */
const CW = 2.15, CD = 1.5, CT = 0.24;/* the canopy: half-width, depth, thickness */
const DE = { built: false, x: 0, z: 0, nx: 0, nz: 1, tx: 1, tz: 0, gy: 0, arm: false, cool: 0, lit: null, glow: null, glass: null };
const _c = new THREE.Color(), PF = '700 150px "Josefin Sans", "Helvetica Neue", Arial, sans-serif';
function part(L, w, h, d, x, y, z, col) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); g.deleteAttribute('uv'); _c.set(col); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); L.push(g); }
/* a quad facing +z (or down, dn) on the atlas: u0,v0,u1,v1 in 0-1 of the canvas, v up */
function quad(L, x0, y0, x1, y1, z, u0, v0, u1, v1, dn) {
  const g = new THREE.PlaneGeometry(x1 - x0, dn ? y1 - y0 : y1 - y0); if (dn) g.rotateX(Math.PI / 2);
  if (dn) g.translate((x0 + x1) / 2, z, (y0 + y1) / 2); else g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); L.push(g);
}

/* the atlas: the lobby seen through the glass (768×720, top left), the canopy's number plate (768×170 under it), a warm white patch */
function paintAtlas() {
  const C = document.createElement('canvas'); C.width = C.height = 1024; const g = C.getContext('2d');
  const W = 768, H = 720, vx = 384, vy = 720 - 1.45 * 240, s = 0.42;/* (a one-point room 6 m deep, seen from a dog's-eye-and-a-bit 1.45 m) */
  const bx0 = vx - s * 384, bx1 = vx + s * 384, by0 = vy - s * (3.0 - 1.45) * 240, by1 = vy + s * 1.45 * 240;
  const poly = (P, f) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = f; g.fill(); };
  const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  // ceiling: warm white plaster, a row of downlights going back
  let gr = g.createLinearGradient(0, 0, 0, by0); gr.addColorStop(0, '#d9cbb4'); gr.addColorStop(1, '#efe2c8'); poly([[0, 0], [W, 0], [bx1, by0], [bx0, by0]], gr);
  // floor: pale stone, polished, the light pooled down its middle
  gr = g.createLinearGradient(0, H, 0, by1); gr.addColorStop(0, '#b9a88e'); gr.addColorStop(1, '#d8c6a6'); poly([[0, H], [W, H], [bx1, by1], [bx0, by1]], gr);
  g.strokeStyle = 'rgba(90,70,50,0.22)'; g.lineWidth = 1.5; for (let i = -6; i <= 6; i++) { const x = vx + i * 110; g.beginPath(); g.moveTo(x, H); g.lineTo(vx + i * 110 * s, by1); g.stroke(); }
  for (const t of [0.18, 0.4, 0.62, 0.8]) { const y = H + (by1 - H) * t; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  gr = g.createRadialGradient(vx, by1 + 120, 10, vx, by1 + 120, 300); gr.addColorStop(0, 'rgba(255,236,200,0.55)'); gr.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = gr; g.fillRect(0, by1, W, H - by1);
  // left wall: walnut slats, the mailboxes in bronze
  gr = g.createLinearGradient(0, 0, bx0, 0); gr.addColorStop(0, '#5a3a22'); gr.addColorStop(1, '#8a5c36'); poly([[0, 0], [bx0, by0], [bx0, by1], [0, H]], gr);
  g.strokeStyle = 'rgba(40,24,12,0.45)'; g.lineWidth = 2; for (let t = 0.06; t < 1; t += 0.07) { const a = lerpP([0, 0], [bx0, by0], t), b = lerpP([0, H], [bx0, by1], t); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  { const t0 = 0.3, t1 = 0.75; const q = (t, h) => { const a = lerpP([0, 0], [bx0, by0], t), b = lerpP([0, H], [bx0, by1], t); return lerpP(a, b, h); };
    poly([q(t0, 0.36), q(t1, 0.36), q(t1, 0.66), q(t0, 0.66)], '#6e5a3a'); g.strokeStyle = 'rgba(30,22,12,0.8)'; g.lineWidth = 1.5;
    for (let i = 0; i <= 6; i++) { const t = t0 + (t1 - t0) * i / 6, a = q(t, 0.36), b = q(t, 0.66); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (let j = 0; j <= 4; j++) { const h = 0.36 + 0.3 * j / 4, a = q(t0, h), b = q(t1, h); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } }
  // right wall: light stone, a bench and a tall plant
  gr = g.createLinearGradient(W, 0, bx1, 0); gr.addColorStop(0, '#cfc3b0'); gr.addColorStop(1, '#e6dac4'); poly([[W, 0], [bx1, by0], [bx1, by1], [W, H]], gr);
  g.strokeStyle = 'rgba(120,100,80,0.18)'; g.lineWidth = 1; for (const t of [0.33, 0.66]) { const a = lerpP([W, 0], [W, H], t), b = lerpP([bx1, by0], [bx1, by1], t); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  poly([[W - 20, H - 150], [bx1 + 40, by1 - 52], [bx1 + 40, by1 - 30], [W - 20, H - 105]], '#3a3430');
  { const px = W - 70, py = H - 70; g.fillStyle = '#2e2a28'; g.fillRect(px - 32, py - 70, 64, 70); for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (i / 25 - 0.5) * 2.2, r = 90 + (i * 37 % 60); g.strokeStyle = i % 2 ? '#3f6a3a' : '#2f5530'; g.lineWidth = 9; g.beginPath(); g.moveTo(px, py - 66); g.quadraticCurveTo(px + Math.cos(a) * r * 0.5, py - 66 + Math.sin(a) * r * 0.7, px + Math.cos(a) * r, py - 66 + Math.sin(a) * r); g.stroke(); } }
  // the back wall: dark stone, the two lifts with their lit frames, a warm wash from above
  gr = g.createLinearGradient(0, by0, 0, by1); gr.addColorStop(0, '#6b5a48'); gr.addColorStop(1, '#4a3d30'); g.fillStyle = gr; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  gr = g.createRadialGradient(vx, by0, 5, vx, by0, 220); gr.addColorStop(0, 'rgba(255,214,160,0.5)'); gr.addColorStop(1, 'rgba(255,214,160,0)'); g.fillStyle = gr; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  for (const cx of [vx - 70, vx + 70]) { const w = 92, h = (by1 - by0) * 0.68, y = by1 - h; g.fillStyle = '#ffe2b0'; g.fillRect(cx - w / 2 - 5, y - 5, w + 10, h + 5); gr = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); gr.addColorStop(0, '#8d8f92'); gr.addColorStop(0.5, '#c9cbcd'); gr.addColorStop(1, '#8a8c8f'); g.fillStyle = gr; g.fillRect(cx - w / 2, y, w, h); g.fillStyle = 'rgba(40,40,44,0.7)'; g.fillRect(cx - 1, y, 2, h); g.fillStyle = '#fff4d8'; g.fillRect(cx - 4, y - 18, 8, 6); }
  // the downlights, near to far, and their soft cones
  for (const [t, xo] of [[0.12, -1], [0.12, 1], [0.45, -1], [0.45, 1], [0.75, -1], [0.75, 1]]) { const a = lerpP([vx + xo * 230, 0], [vx + xo * 230 * s, by0], t), r = 16 * (1 - t * 0.7);
    gr = g.createRadialGradient(a[0], a[1], 1, a[0], a[1], r * 5); gr.addColorStop(0, 'rgba(255,245,220,0.9)'); gr.addColorStop(0.25, 'rgba(255,230,190,0.35)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.fillRect(a[0] - r * 5, a[1] - r * 5, r * 10, r * 10); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(a[0], a[1], r, r * 0.4, 0, 0, Math.PI * 2); g.fill(); }
  // a vignette: the glass's edges darker
  gr = g.createRadialGradient(vx, vy, 120, vx, vy, 560); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,12,6,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.restore();
  // the number plate: "650" in brushed white on charcoal (768×170 at y 736); again once the font is in
  const plate = () => { g.fillStyle = '#232427'; g.fillRect(0, 736, 768, 170); g.fillStyle = '#f4efe6'; g.font = PF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('650', 384, 736 + 94); }; plate();
  // warm white for the light strip and the downlights under the canopy
  g.fillStyle = '#fff1d6'; g.fillRect(800, 0, 200, 200);
  const T = new THREE.CanvasTexture(C); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4;
  if (document.fonts && !document.fonts.check(PF)) document.fonts.load(PF).then(() => { plate(); T.needsUpdate = true; }).catch(() => {}); return T;
}
/* a soft round pool for the pavement */
function poolTex() { const C = document.createElement('canvas'); C.width = C.height = 128; const g = C.getContext('2d'); const gr = g.createRadialGradient(64, 40, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,140,1)'); gr.addColorStop(0.5, 'rgba(255,180,110,0.45)'); gr.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(C); }

export function buildDomoEntrance() {
  if (DE.built || !APT.door) return; DE.built = true;
  const dy = APT.doorYaw || 0, ix = -Math.sin(dy), iz = -Math.cos(dy);/* (into the building: doorYaw looks out to the street) */
  const Wl = APT.doorWall; let wx, wz, nx = -ix, nz = -iz;
  if (Wl && Wl.t < 9) { wx = Wl.x; wz = Wl.z; nx = Wl.nx; nz = Wl.nz; } else { wx = APT.door[0] + ix * 2.2; wz = APT.door[1] + iz * 2.2; }/* (no wall found close: the old reckoning) */
  wx += nx * 0.18; wz += nz * 0.18;/* (proud of the wall's face and of the shopfront skin drawn on it, 13 cm out) */
  const tx = nz, tz = -nx, gy = heightAt(wx + nx * 1.2, wz + nz * 1.2);
  Object.assign(DE, { x: wx, z: wz, nx, nz, tx, tz, gy });
  const grp = new THREE.Group(); grp.name = 'domoEntrance'; grp.position.set(wx, gy, wz); grp.rotation.y = Math.atan2(nx, nz);
  // the solid parts: portal piers and header (charcoal metal), the stone threshold, the mullions and door rails (bronze-black), pulls, the canopy
  const L = [], CH = 0x2b2c2f, MU = 0x1c1d1f, ST = 0x9c968c, SS = 0xa9abae;
  for (const s of [-1, 1]) part(L, PW, HD + 0.08, PD, s * (HW + PW / 2), (HD - 0.08) / 2, PD / 2, CH);
  part(L, 2 * HW, HD - HT, PD, 0, (HT + HD) / 2, PD / 2, CH);
  part(L, 2 * (HW + PW) + 0.1, 0.08, PD + 0.45, 0, -0.04 + 0.02, (PD + 0.45) / 2, ST);/* (the threshold slab, a step's lip on the sidewalk) */
  part(L, 2 * HW, 0.02, GZ, 0, 0.01, GZ / 2, 0x7a746c);/* (the floor inside the glass, to the lobby) */
  for (const x of [-0.9, 0.9]) part(L, 0.06, HT, 0.09, x, HT / 2, GZ, MU);
  for (const x of [-HW + 0.03, HW - 0.03]) part(L, 0.06, HT, 0.09, x, HT / 2, GZ, MU);
  part(L, 2 * HW, 0.08, 0.1, 0, DH + 0.04, GZ, MU); part(L, 2 * HW, 0.05, 0.1, 0, HT - 0.025, GZ, MU); part(L, 2 * HW, 0.05, 0.1, 0, 0.025, GZ, MU);
  for (const s of [-1, 1]) { part(L, 0.05, DH, 0.07, s * 0.035, DH / 2, GZ, MU); part(L, 0.86, 0.16, 0.07, s * 0.45, 0.13, GZ, SS);/* (the leaves' meeting stiles, their kick plates) */
    part(L, 0.03, 1.1, 0.03, s * 0.17, 1.25, GZ + 0.11, SS); for (const y of [0.78, 1.72]) part(L, 0.02, 0.02, 0.07, s * 0.17, y, GZ + 0.07, SS); }/* (long pulls, standing off the glass) */
  part(L, 2 * CW, CT, CD, 0, HD + CT / 2, CD / 2, CH);/* the canopy slab */
  for (const s of [-1, 1]) part(L, 0.04, 0.04, CD - 0.1, s * (CW - 0.4), HD + CT + 0.02, CD / 2, MU);/* (its two tie rods' stubs over it) */
  const sm = new THREE.Mesh(mergeGeometries(L), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 })); L.forEach(g => g.dispose()); sm.name = 'domoEntranceFrame'; grp.add(sm);
  // the lit: the lobby behind the glass, "650" on the canopy's edge, the light strip and two downlights under it (one atlas, one draw)
  const E = [], A = paintAtlas(), cu = 800 / 1024, cv = 1 - 200 / 1024;
  quad(E, -HW, 0, HW, HT, 0.03, 0, 1 - 720 / 1024, 768 / 1024, 1);
  quad(E, -0.62, HD + 0.035, 0.62, HD + CT - 0.035, CD + 0.004, 0, 1 - 906 / 1024, 768 / 1024, 1 - 736 / 1024);
  quad(E, -CW + 0.15, CD - 0.22, CW - 0.15, CD - 0.14, HD - 0.004, cu, cv, 1000 / 1024, 1, true);
  for (const x of [-0.75, 0.75]) quad(E, x - 0.07, 0.75, x + 0.07, 0.89, HD - 0.004, cu, cv, 1000 / 1024, 1, true);
  const lm = new THREE.MeshBasicMaterial({ map: A, color: 0xffffff, toneMapped: false, side: THREE.DoubleSide });
  const lit = new THREE.Mesh(mergeGeometries(E), lm); E.forEach(g => g.dispose()); lit.name = 'domoEntranceLit'; grp.add(lit); DE.lit = lm;
  // the glass: one sheet over the doors, side lights and transom, a faint blue-grey with a little sky in it
  const gm = new THREE.MeshPhongMaterial({ color: 0x9db4bf, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.16, depthWrite: false });
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW, HT), gm); gl.position.set(0, HT / 2, GZ); grp.add(gl); DE.glass = gm;
  // the pool of warm light on the pavement (night)
  const pm = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), pm); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.03, PD + 1.75); pl.renderOrder = 2; grp.add(pl); DE.glow = pm;
  grp.traverse(o => { o.userData.noFig = true; }); grp.updateMatrixWorld(true); scene.add(grp); DE.grp = grp;
  // she can't walk through the glass or the piers: the way in is the walk at it (domoStep)
  const ry = Math.atan2(nx, nz), W = (u, v) => [wx + tx * u + nx * v, wz + tz * u + nz * v];
  TERR.anchor = 0;
  { const [cx, cz] = W(0, GZ / 2 + 0.02); addObb(cx, cz, HW, GZ / 2 + 0.03, ry, gy + HD, gy - 1); }
  for (const s of [-1, 1]) { const [cx, cz] = W(s * (HW + PW / 2), PD / 2); addObb(cx, cz, PW / 2, PD / 2, ry, gy + HD, gy - 1); }
  { const [lx, lz] = W(0, CD - 0.3); const Lg = addLight(lx, gy + HD - 0.3, lz, 0xffc890, 1.1, 7); Lg.p = 2; }/* (the canopy's light on whoever's under it: off by day) */
  TERR.anchor = null;
  // the flat's way out lands here: in front of these doors, a step out from the glass (main.js leaveHome puts her 1.4 m on from APT.door, along doorYaw)
  const out = W(0, 1.35);/* (outside the walk-in zone: she won't turn straight back in) */
  APT.doorYaw = Math.atan2(nx, nz); APT.door = [out[0] - nx * 1.4, out[1] - nz * 1.4];
  console.info('[domo] street door on Rue Wellington at', Math.round(wx), Math.round(wz), 'ground', gy.toFixed(2), Wl ? 'wall ' + Wl.t.toFixed(1) + ' m in' : 'no wall found', 'out at', out.map(v => +v.toFixed(1)));
}

/* every frame, out on the street: the lights follow the hour; true once she walks at the glass (main.js dips her into the flat) */
export function domoStep(dt, ok) {
  if (!DE.built) { if (APT.door && APT.group) buildDomoEntrance(); else return false; }
  const n = TOD.lampK || 0;
  DE.lit.color.setScalar(1 + 0.15 * n); DE.glow.opacity = 0.5 * n; DE.glass.opacity = 0.11 - 0.05 * n;/* (by day the glass holds the sky; at night the lobby shows through) */
  if (S.indoor) { DE.arm = false; DE.cool = 1.2; return false; }
  if (DE.cool > 0) { DE.cool -= dt; return false; }
  const dx = dog.pos.x - DE.x, dz = dog.pos.z - DE.z, lu = dx * DE.tx + dz * DE.tz, lv = dx * DE.nx + dz * DE.nz;
  const inZone = Math.abs(lu) < 1.0 && lv > 0.2 && lv < 1.25 && Math.abs(dog.pos.y - DE.gy) < 1.2;
  if (!inZone) { DE.arm = true; return false; }
  if (!ok || !DE.arm || dog.speed < 0.2) return false;
  const at = -(Math.sin(dog.yaw) * DE.nx + Math.cos(dog.yaw) * DE.nz);/* (heading at the glass, not along the wall) */
  if (at < 0.5) return false;
  DE.arm = false; return true;
}
window.__mikoDomo = DE;
