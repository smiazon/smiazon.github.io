// ============================================================================
//  A double-deck airliner on approach, passing over the city and Mount Royal
//  every 90 s: lit cabin windows on both decks, four engines, gear down,
//  red/green navigation lights, double-flash wingtip strobes, red beacons,
//  landing lights blazing ahead and the tail lit by its logo floodlights.
// ============================================================================
import { THREE, scene, glowTex, PI } from './core.js';
import { mergeParts } from './boats.js';
import { CROSS } from './world.js';

const V3 = THREE.Vector3;
const PERIOD = 90, SPEED = 78, SCALE = 2.5, BANK = 0.42;// ~24° bank in a steady turn
// route: a wide banking turn swung *behind* Mount Royal as seen from the Old Port — the arc's nearest point sits ~600 m
// beyond the cross, the ends curve away toward the north-west and south-west horizon
const O = new V3(300, 0, -300);
let K = null, Wv = null, Pv = null, R = 950, TH = 1.25, LEN = 0;
function route() {
  const cross = new V3(CROSS.x, 0, CROSS.z), u = new V3().subVectors(cross, O).setY(0).normalize();
  K = cross.clone().addScaledVector(u, 600 + R);   // turn centre, further out
  Wv = u.clone().negate();                          // from the centre back toward the city
  Pv = new V3(-Wv.z, 0, Wv.x);                      // along the arc
  LEN = 2 * TH * R;
}
const at = (th, out) => out.copy(K).addScaledVector(Wv, R * Math.cos(th)).addScaledVector(Pv, R * Math.sin(th));
let plane = null, t = 20, lights = null;

function livery() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#123a7a'; x.fillRect(0, 0, 512, 512);
  const g = x.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.2)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.fillStyle = '#f2c230'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 70 : 165; x.lineTo(256 + Math.cos(a) * r, 230 + Math.sin(a) * r); } x.fill();
  x.fillStyle = '#ffffff'; x.font = 'bold 74px Georgia, serif'; x.textAlign = 'center'; x.fillText('MIKO', 256, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildPlane() {
  const body = [], glow = [];
  const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 16), SP = new THREE.SphereGeometry(1, 12, 8);
  const put = (L, g, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => { const e = new THREE.Euler(rx, ry, rz); L.push({ g, m: new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(e), new V3(sx, sy, sz)), c }); };
  // fuselage (nose toward +Z): lathe profile, double-deck oval section, upswept tail cone
  const prof = []; const FL = 72;
  for (let i = 0; i <= 40; i++) { const u = i / 40; let r;
    if (u < 0.1) r = 3.6 * Math.sqrt(1 - Math.pow(1 - u / 0.1, 2)); else if (u < 0.78) r = 3.6; else r = 3.6 * (1 - Math.pow((u - 0.78) / 0.22, 1.6) * 0.86);
    prof.push(new THREE.Vector2(Math.max(0.05, r), (u - 0.5) * FL)); }
  const fus = new THREE.LatheGeometry(prof.reverse(), 28).rotateX(PI / 2).scale(1, 1.18, 1);
  { const p = fus.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < -FL * 0.28) p.setY(i, p.getY(i) + Math.pow((-FL * 0.28 - z) / (FL * 0.22), 2) * 2.4); } fus.computeVertexNormals(); }
  body.push({ g: fus, c: 0xf2f3f5 });
  put(body, BX, 0, -3.1, 4, 4.6, 1.4, 34, 0x1c3f86);                                   // belly / cheatline band
  put(body, BX, 0, -3.6, 2, 6.8, 1.6, 26, 0xd8dade);                                   // wing-to-body fairing
  // cabin windows: two decks each side, warm and lit; dark cockpit glazing
  for (const sd of [-1, 1]) for (const [y, n] of [[0.7, 62], [-1.9, 70]]) for (let i = 0; i < n; i++) {
    const z = 25 - i * (y > 0 ? 0.78 : 0.72); if (z < -26) continue;
    if (Math.random() < 0.9) put(glow, BX, sd * 3.62, y, z, 0.05, 0.42, 0.3, 0xffe2b0);
  }
  for (const sd of [-1, 1]) put(body, BX, sd * 1.15, 1.4, 34.1, 1.5, 0.55, 0.9, 0x141a24, -0.5, sd * 0.4, 0);
  for (const sd of [-1, 1]) for (const z of [21, 9, -4, -17]) put(body, BX, sd * 3.66, -0.9, z, 0.04, 2.2, 1.1, 0xc8ccd2); // doors
  // wings: swept, tapered, slight dihedral; fences at the tips; flap track fairings
  const wing = (span, root, tip, sweep, th, y, z, c) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(span, -sweep); s.lineTo(span, -sweep - tip); s.lineTo(0, -root); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.rotateX(PI / 2); return g; };
  for (const sd of [-1, 1]) {
    const w = wing(38, 17, 4.2, 20, 0.9).scale(sd, 1, 1).rotateZ(sd * 0.09).translate(sd * 2.4, -2.2, 10); body.push({ g: w, c: 0xe6e8ec });
    put(body, BX, sd * 40.2, -0.6, -12.5, 0.25, 3.6, 4.4, 0x1c3f86);                   // wingtip fence
    for (const f of [9, 17, 25]) { const le = 10 - 20 * (f - 2.4) / 38, ch = 17 - 12.8 * (f - 2.4) / 38; put(body, CY, sd * f, -2.9 + f * 0.09, le - ch - 1.2, 0.45, 5, 0.45, 0xd0d3d8, PI / 2, 0, 0); }
    // two engines a side: pylon, nacelle with dark intake and bright fan disc, exhaust cone
    for (const [ex, ez] of [[13.5, 4.5], [25.5, -2.5]]) { const ey = -4.6 + ex * 0.09 * 0.25;
      put(body, BX, sd * ex, ey + 1.6, ez + 1, 0.8, 1.8, 6.5, 0xd8dade);
      put(body, CY, sd * ex, ey, ez, 1.65, 7.2, 1.65, 0xeef0f2, PI / 2);
      put(body, CY, sd * ex, ey, ez + 3.62, 1.45, 0.1, 1.45, 0x1a1c20, PI / 2);
      put(body, new THREE.ConeGeometry(1, 1, 12), sd * ex, ey, ez - 4.4, 0.9, 1.8, 0.9, 0x6a6e74, -PI / 2);
      put(body, CY, sd * ex, ey, ez + 1.6, 1.68, 1.2, 1.68, 0x1c3f86, PI / 2); }
  }
  // tail: horizontal stabilisers + the fin carrying the livery (separate textured mesh)
  for (const sd of [-1, 1]) body.push({ g: wing(14, 9, 3.2, 7, 0.5).scale(sd, 1, 1).rotateZ(sd * 0.1).translate(sd * 1.2, 1.8, -24), c: 0xe6e8ec });
  const finS = new THREE.Shape(); finS.moveTo(0, 0); finS.lineTo(-11, 0); finS.lineTo(-17.5, 13.5); finS.lineTo(-13.5, 13.5); finS.closePath();
  const fin = new THREE.ExtrudeGeometry(finS, { depth: 0.7, bevelEnabled: false }).rotateY(-PI / 2).translate(0.35, 3.4, -20);
  { const p = fin.attributes.position, uv = fin.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (-20 - p.getZ(i)) / 17.5, (p.getY(i) - 3.4) / 13.5); }
  // landing gear (down, on approach): nose leg + four main bogies
  put(body, CY, 0, -5.2, 26, 0.18, 2.6, 0.18, 0x9aa0a8); for (const sd of [-1, 1]) put(body, CY, sd * 0.35, -6.6, 26, 0.5, 0.35, 0.5, 0x151515, 0, 0, PI / 2);
  for (const [gx, gz] of [[-5.5, 0], [5.5, 0], [-2, -4], [2, -4]]) { put(body, CY, gx, -5.4, gz, 0.22, 3.0, 0.22, 0x9aa0a8); put(body, BX, gx, -7, gz, 1.2, 0.3, 4.4, 0x3a3e44);
    for (const wz of [-1.5, 0, 1.5]) for (const wx of [-0.5, 0.5]) put(body, CY, gx + wx, -7.3, gz + wz, 0.62, 0.4, 0.62, 0x151515, 0, 0, PI / 2); }
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2e38, fog: false, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(mergeParts(body), mat));
  g.add(new THREE.Mesh(mergeParts(glow), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  g.add(new THREE.Mesh(fin, new THREE.MeshLambertMaterial({ map: livery(), emissive: 0x303540, fog: false, side: THREE.DoubleSide })));
  // lights
  const spr = (c, s, x, y, z, o = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.set(s, s, s); m.position.set(x, y, z); g.add(m); return m; };
  lights = {
    navL: spr(0xff2a20, 9, -40.5, -0.4, -12.6), navR: spr(0x30ff60, 9, 40.5, -0.4, -12.6), tail: spr(0xffffff, 6, 0, 2.4, -36.5),
    strobeL: spr(0xffffff, 26, -40.6, -0.2, -13.4, 0), strobeR: spr(0xffffff, 26, 40.6, -0.2, -13.4, 0), strobeT: spr(0xffffff, 18, 0, 2.6, -36.8, 0),
    beaconT: spr(0xff2a10, 12, 0, 4.6, 6, 0), beaconB: spr(0xff2a10, 12, 0, -5.2, -2, 0),
    land: [spr(0xfff6e0, 22, -4.5, -3.4, 13.5), spr(0xfff6e0, 22, 4.5, -3.4, 13.5), spr(0xfff2d8, 36, 0, -4, 40, 0.2), spr(0xfff6e0, 12, 0, -5.4, 26.5)],
    logo: spr(0xffe8c0, 26, 0, 9, -30, 0.25),
  };
  g.visible = false; scene.add(g); return g;
}
const _p = new V3(), _q = new V3(), _f = new V3(), _in = new V3(), _up = new V3(), _x = new V3(), _m = new THREE.Matrix4();
export function updatePlane(dt) {
  if (!plane) { plane = buildPlane(); plane.scale.setScalar(SCALE); route(); }
  t += dt; const T = t % PERIOD, d = T * SPEED;
  if (d > LEN) { plane.visible = false; return; }
  plane.visible = true;
  const th = -TH + d / R, s = th / TH;
  at(th, _p); at(th + 0.01, _q);
  // high at the ends, lowest as it passes behind the summit — just clearing the ridge line from the city
  const alt = CROSS.top + 210 + 140 * s * s;
  plane.position.set(_p.x, alt, _p.z);
  _f.subVectors(_q, _p).setY(0).normalize();
  _in.subVectors(K, _p).setY(0).normalize();                                      // toward the turn centre
  _up.set(0, Math.cos(BANK), 0).addScaledVector(_in, Math.sin(BANK)).normalize();  // lift tilted into the turn
  _x.crossVectors(_up, _f).normalize(); _up.crossVectors(_f, _x);
  _m.makeBasis(_x, _up, _f); plane.quaternion.setFromRotationMatrix(_m);
  // light rhythm: strobes double-flash every 1.3 s, beacons pulse each second
  const k = t % 1.3, f = (k < 0.06 || (k > 0.16 && k < 0.22)) ? 1 : 0;
  lights.strobeL.material.opacity = lights.strobeR.material.opacity = f; lights.strobeT.material.opacity = f * 0.8;
  lights.beaconT.material.opacity = Math.max(0, Math.sin(t * PI * 2)) ** 6; lights.beaconB.material.opacity = Math.max(0, Math.sin(t * PI * 2 + PI)) ** 6;
}
