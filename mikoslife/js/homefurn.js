// ============================================================================
//  Home, furnished: the two rooms off the living room, the way they really are.
//  Laid out after the owner's photos. Bedroom 1 (behind the TV wall): the bed's head on the outside wall, scooted against the window, a
//  drum-shade lamp on a table either side, the tall ribbed dresser and Miko's green ramp on the other side (walkable: a stair of low
//  colliders under it), the orange globe on the shelf above, the TV high on the opposite wall tilted at the pillows.
//  The studio (the room with the map): along the map wall the white MIDI keyboard on its X stand, Miko's pink blanket bed, the hybrid drum
//  kit facing into the corner; the desks down the living-room wall, a sun lamp throwing its sunset on the wall, pothos everywhere.
//  Also: the balcony (BBQ, folding table and chairs, veggie pots, festoon and LED-ball lights) and the photo of the real fridge door.
//  Built into APT.group the first time Miko is home (never at startup), merged per material like the rest of the flat; the pothos leaves
//  are one InstancedMesh for both rooms.
// ============================================================================
import { has as hasMedia } from './media.js';
import { THREE, PI, TAU, mat, addObb, addLight, TERR, NOFILT } from './core.js';
import { APT } from './world.js';
import { mergeParts } from './boats.js';
import { FL, fabricMat, mergeFab, cushion, pillow, tube, channel, sheetOver } from './fabric.js';/* (2026-12-21, the owner: "boucle texture on the sofa and bed" / "sheen shader on the sofa and bed too") the cloth's weaves and relief */
import { shineList, shineBuild, SH as SHK, WEAR } from './flatprobe.js';/* (2026-12-21, the owner: "microfacet shading on the leather highlights. (maybe the drum chair and office chairs)") the leather's own shine: flatprobe.js */

// the flat's own materials (a copy of world.js's patMat: same shader, same program cache key, so the programs are shared, not recompiled)
const PAT=['diffuseColor.rgb*=0.93+0.1*fb(vLP*5.0)-0.035*fb(vLP*31.0);',
  '{vec3 n=abs(vLN);float al=vLP.x,ac=vLP.z;if(n.x>0.5){al=vLP.z;ac=vLP.y;}else if(n.z>0.5){al=vLP.x;ac=vLP.y;}float w=fb(vec3(al*1.4,ac*24.0,floor(ac*5.0)*3.1));float r=sin(ac*150.0+w*10.0+fb(vec3(al*0.6,ac*3.0,1.0))*6.0);diffuseColor.rgb*=0.84+0.12*w+0.06*smoothstep(-0.2,1.0,r)-0.04*fb(vLP*45.0);}',
  '{float w=fb(vLP*8.0);float t=0.5+0.5*sin(vLP.x*260.0+vLP.y*260.0)*sin(vLP.z*260.0-vLP.y*260.0);diffuseColor.rgb*=0.9+0.09*w+0.035*t;}',
  '{float w=fb(vLP*16.0);diffuseColor.rgb*=0.8+0.32*w;}'];
/* (2026-12-05) the plants by the windows sway a little: the same look as patMat(3), its vertices nudged on one clock (SWAY), more the nearer
   the window wall (v over 7.4: the bedroom's window, the balcony's, the King window), a few millimetres, never the pots (other meshes) */
const SWAY={value:0};
function swayMat(){const m=patMat(3);const ob=m.onBeforeCompile;m.onBeforeCompile=sh=>{ob(sh);sh.uniforms.uSway=SWAY;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uSway;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\n{float wk=smoothstep(7.4,8.6,position.z);float ph=position.x*9.0+position.y*7.0+position.z*5.0;transformed.x+=sin(uSway*1.7+ph)*0.006*wk;transformed.z+=sin(uSway*1.3+ph*1.3)*0.004*wk;transformed.y+=sin(uSway*2.1+ph*0.7)*0.002*wk;}');};
  m.customProgramCacheKey=()=>'aptpat3w';return m;}
function patMat(kind,two){const m=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x0c0a08,side:two?THREE.DoubleSide:THREE.FrontSide});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;varying vec3 vLN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;vLN=normal;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLP;varying vec3 vLN;\nfloat h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\nfloat fb(vec3 p){return 0.5*vn(p)+0.25*vn(p*2.03)+0.125*vn(p*4.01)+0.0625*vn(p*8.02);}')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+PAT[kind]);};
  m.customProgramCacheKey=()=>'aptpat'+kind+(two?'d':'');return m;}

export const FURN = { plants: [], leaves: null, built: false, screen2: null, off: null, bed: [0.33, 2.3, 6.22, 7.84], dog: [9.98, 7.92, 0.3, 0.32], tv2: [3.37, 7.03], tank: null, piano: null, drums: null, anim: [] };/* anim: per-frame updaters (the aquarium, the plasma ball), run by home.js */
export const inBedroom = L => !!L && L.u > 0.2 && L.u < 3.52 && L.v > 4.4 && L.v < 8.4;
export const onBed = L => { const b = FURN.bed; return !!L && L.u > b[0] && L.u < b[1] && L.v > b[2] && L.v < b[3] && L.y > 0.4; };
export const inDogBed = L => { const d = FURN.dog; return !!L && L.y < 0.3 && ((L.u - d[0]) / d[2]) ** 2 + ((L.v - d[1]) / d[3]) ** 2 < 1; };

// shapes shared by everything here
const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 20), CY8 = new THREE.CylinderGeometry(1, 1, 1, 8), SP = new THREE.SphereGeometry(1, 14, 10);
const STEM = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);/* (vine segments: hundreds of them, so five sides and no caps) */
const LEG = new THREE.CylinderGeometry(1, 0.6, 1, 10), POT = new THREE.CylinderGeometry(1, 0.74, 1, 20), SHD = new THREE.CylinderGeometry(0.82, 1, 1, 28, 1, true), CONE = new THREE.CylinderGeometry(0.3, 1, 1, 20, 1, true);
const CYM = new THREE.CylinderGeometry(0.07, 1, 1, 28), DONUT = new THREE.TorusGeometry(1, 0.3, 10, 36), PYR = new THREE.CylinderGeometry(0.22, 1, 1, 4);
// a box with its edges taken off and its normals bent round them, so cushions, mattresses and drawer fronts read soft, not as crates
const RB = new Map();
function rbox(w, h, d, r) { const k = `${w},${h},${d},${r}`; if (RB.has(k)) return RB.get(k);
  const g = new THREE.BoxGeometry(w, h, d, 4, 3, 4), p = g.attributes.position, n = g.attributes.normal, hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), cx = Math.max(-hw, Math.min(hw, x)), cy = Math.max(-hh, Math.min(hh, y)), cz = Math.max(-hd, Math.min(hd, z));
    let dx = x - cx, dy = y - cy, dz = z - cz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; p.setXYZ(i, cx + dx * r, cy + dy * r, cz + dz * r); n.setXYZ(i, dx, dy, dz); }
  RB.set(k, g); return g; }
// a merge that keeps the uv (the label atlas): parts as {g, m}
function mergeUV(L) { let n = 0; const gs = L.map(p => { const q = p.g.index ? p.g.toNonIndexed() : p.g; n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0;
  L.forEach((p, i) => { const q = gs[i], pa = q.attributes.position, na = q.attributes.normal, ua = q.attributes.uv; nm.getNormalMatrix(p.m);
    for (let k = 0; k < pa.count; k++, o++) { v.fromBufferAttribute(pa, k).applyMatrix4(p.m).toArray(P, o * 3); v.fromBufferAttribute(na, k).applyMatrix3(nm).normalize().toArray(N, o * 3); U[o * 2] = ua.getX(k); U[o * 2 + 1] = ua.getY(k); } });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.computeBoundingSphere(); return out; }
// the pothos leaf: a heart, tip along +y (the living room's own shape, a little coarser: there are ~700 of them)
const HEART = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.34, -0.14, 0.62, 0.28, 0.44, 0.6); s.bezierCurveTo(0.32, 0.8, 0.1, 0.94, 0, 1); s.bezierCurveTo(-0.1, 0.94, -0.32, 0.8, -0.44, 0.6); s.bezierCurveTo(-0.62, 0.28, -0.34, -0.14, 0, 0); return new THREE.ShapeGeometry(s, 5); })();

/* (2026-12-21) cloth: its weaves, sheen and relief are fabric.js's now (the canvas weaves that were here: gone). cr: the old dice, still the leaves' */
let _cr = 5; const cr = () => (_cr = (_cr * 16807) % 2147483647) / 2147483647;

export function furnish() {
  if (FURN.built || !APT.group) return; FURN.built = true; const t0 = performance.now();
  const g = APT.group, FY = APT.fy, ROT = g.rotation.y, cR = Math.cos(ROT), sR = Math.sin(ROT), ox = g.position.x, oz = g.position.z;
  const WR = (u, v) => [ox + u * cR + v * sR, oz - u * sR + v * cR];
  const parts = [], woodL = [], fabL = [], dbl = [], plantS = [], lit = [], glw = [], pcl = [], LV = [], BC = [], LN = [], KN = [], TY = [];/* BC LN KN TY: cloth with its weave on (boucle, linen, knit, terry: cloth() below) *//* pcl: glazed porcelain and gloss paint *//* glw: little bulbs, flames, screens at full brightness */
  const add = (L, geo, u, y, v, su, sy, sv, c, ry = 0, rx = 0, rz = 0) => L.push({ g: geo, m: mat(u, FY + y, v, rx, ry, rz, su, sy, sv), c });
  const rod = (L, u0, y0, v0, u1, y1, v1, r, c, geo = CY8) => { const du = u1 - u0, dy = y1 - y0, dv = v1 - v0, l = Math.hypot(du, dy, dv) || 1e-3; add(L, geo, (u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2, r, l, r, c, 0, Math.atan2(dv, dy), -Math.asin(du / l)); };
  // a piece at a local offset (lx to its left, lz forward) from an anchor facing angle a (forward = (sin a, cos a) in u,v)
  const at = (u, v, a, lx, lz) => [u + lx * Math.cos(a) + lz * Math.sin(a), v - lx * Math.sin(a) + lz * Math.cos(a)];
  const P = (L, geo, u, v, a, lx, lz, y, su, sy, sv, c, rx = 0, rz = 0) => { const [pu, pv] = at(u, v, a, lx, lz); add(L, geo, pu, y, pv, su, sy, sv, c, a, rx, rz); };
  // colliders the way the flat's own are: oriented boxes (top/bottom above the floor). Furniture Miko shouldn't stand on is ≥1.05 tall
  // (he jumps 0.77 m and steps 0.24) and ≥1.6 next to the bed, which he does stand on
  const col = (cu, cv, hu, hv, top, bot = -0.02, a = 0) => { const [x, z] = WR(cu, cv); TERR.anchor = 0; addObb(x, z, hu, hv, ROT + a, FY + top, FY + bot); TERR.anchor = null; };
  const lamp = (u, y, v, c, i, r) => { const [x, z] = WR(u, v); TERR.anchor = 0; const L = addLight(x, FY + y, z, c, i, r); L.apt = true; TERR.anchor = null; return L; };
  let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const OAK = 0xc9a072, OAK2 = 0xb48a5a, WAL = 0x6a4630, WAL2 = 0x7d5539, BRASS = 0xc8a040, BLK = 0x18181a, CHR = 0xd0d4d8, TERRA = 0xc0663e;

  // ---------------------------------------------------------------- pothos: golden-pothos greens with yellow-marbled ones mixed in
  const GC = [0x3f7a32, 0x4f8a36, 0x5a9a3a, 0x6aa848, 0x8ab04a, 0x356e2c, 0x9ab852];
  const leaf = (u, y, v, s, yaw, pitch, c, roll = 0) => LV.push(mat(u, FY + y, v, PI / 2 - pitch, yaw, roll, s * 0.9, s, s), c);
  // one trailing vine: along whatever it lies on for `run`, out `reach` over the edge, then falling `drop`; leaves alternating, smaller to the tip
  const vine = (u, y, v, yaw, run, reach, drop, s = 0.06) => { const ca = Math.sin(yaw), cb = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw), len = run + reach + drop, m = Math.max(4, Math.round(len / 0.045)), w0 = rn() * 6; let pp = null;
    for (let j = 0; j <= m; j++) { const t = j / m, d = t * len; let h, yy; if (d < run) { h = d; yy = y; } else { const q = (d - run) / (reach + drop || 1); h = run + reach * Math.sin(Math.min(1, q * 1.6) * PI / 2); yy = y - drop * Math.pow(q, 1.4); }
      const wg = Math.sin(t * 7 + w0) * 0.025 * Math.min(1, t * 3), p = [u + ca * h + sx * wg, yy, v + cb * h + sz * wg]; if (pp) rod(plantS, pp[0], pp[1], pp[2], p[0], p[1], p[2], 0.0035, 0x4f7a36, STEM); pp = p;
      if (j > 0) { const sg = j % 2 ? 1 : -1; leaf(p[0] + sx * sg * 0.012, p[1], p[2] + sz * sg * 0.012, s * (1 - t * 0.45) * (0.8 + 0.4 * rn()), yaw + sg * (0.8 + rn() * 0.5), d < run ? 0.12 : -0.35 - t * 0.7, GC[(j * 3 + (rn() * 3 | 0)) % GC.length], sg * 0.3); } } };
  // a pot of it: the pot, its soil, a crown of leaves on short stems, and the vines ([yaw, run, reach, drop] each)
  const pothos = (u, y, v, r, h, potC, vines, crown = 8, s = 0.06) => { const i0 = LV.length / 2; add(parts, POT, u, y + h / 2, v, r, h, r, potC); add(parts, CY, u, y + h - 0.004, v, r * 1.06, 0.025, r * 1.06, potC); add(parts, CY, u, y + h - 0.012, v, r * 0.93, 0.012, r * 0.93, 0x3a2a1e);
    for (let k = 0; k < crown; k++) { const a = k * 2.399 + u * 3.1, rr = r * (0.2 + 0.6 * ((k * 5) % crown) / crown), hy = y + h + 0.03 + 0.05 * rn(), tu = u + Math.sin(a) * rr, tv = v + Math.cos(a) * rr;
      rod(plantS, u, y + h - 0.01, v, tu, hy, tv, 0.004, 0x4f7a36, STEM); leaf(tu, hy, tv, s * (1 + 0.3 * rn()), a, 0.2 + rn() * 0.5, GC[k % GC.length], Math.sin(k) * 0.3); }
    for (const [yaw, run, reach, drop] of vines) vine(u + Math.sin(yaw) * r * 0.8, y + h + 0.01, v + Math.cos(yaw) * r * 0.8, yaw, run, reach, drop, s);
    /* (2026-12-05) watered, it grows (flatplants.js): its leaves so far (i0..i1), and new ones for later stages, hidden until then, up out of
       the soil round the crown (tier 1-3, three a stage); their own dice, so everything built after keeps its looks */
    const P0 = { u, y, v, r, h, i0, i1: LV.length / 2, ex: [] }; let sx = (Math.floor(u * 997 + v * 131 + y * 71) % 2147483646) + 1; const rx = () => (sx = (sx * 16807) % 2147483647) / 2147483647;
    for (let t = 1; t <= 3; t++) for (let k = 0; k < 3; k++) { const a = rx() * TAU, rr = r * (0.15 + 0.7 * rx()), hy = y + h + 0.03 + (0.03 + 0.03 * t) * rx(), tu = u + Math.sin(a) * rr, tv = v + Math.cos(a) * rr;
      P0.ex.push({ i: LV.length / 2, t, m: mat(tu, FY + hy, tv, PI / 2 - (0.25 + rx() * 0.5), a, Math.sin(k + t) * 0.3, s * 0.9 * (1 + 0.3 * rx()), s * (1 + 0.3 * rx()), s) }); LV.push(new THREE.Matrix4().makeScale(0, 0, 0), GC[(k + t * 2) % GC.length]); }
    FURN.plants.push(P0); };
  // hung from the ceiling on three cords
  const hanger = (u, y, v, vines) => { for (let k = 0; k < 3; k++) { const a = k * TAU / 3; rod(parts, u + Math.sin(a) * 0.09, y + 0.12, v + Math.cos(a) * 0.09, u, 2.72, v, 0.004, 0xe8dcc4); } add(parts, CY, u, 2.735, v, 0.03, 0.03, 0.03, 0xf0ece4);
    pothos(u, y, v, 0.1, 0.13, 0xf2eee6, vines, 7); };
  // a plush: a few rounded parts, button eyes (kind: bear, bunny, elephant, duck)
  const plush = (kind, u, v, y, a, s = 1) => { const p = (geo, lx, ly, lz, sx, sy, sz, c, L = fabL, rx = 0, rz = 0) => P(L, geo, u, v, a, lx * s, lz * s, y + ly * s, sx * s, sy * s, sz * s, c, rx, rz);
    const eyes = (ly, lz, dx, r = 0.011) => { for (const e of [-1, 1]) { p(SP, e * dx, ly, lz, r, r, r * 0.6, 0x141414, parts); p(SP, e * dx + r * 0.3, ly + r * 0.35, lz + r * 0.5, r * 0.3, r * 0.3, r * 0.2, 0xffffff, parts); } };
    if (kind === 'bear') { const B = 0x9a6a42, LT = 0xd8b48a; p(SP, 0, 0.085, 0, 0.075, 0.085, 0.065, B); p(SP, 0, 0.08, 0.03, 0.05, 0.058, 0.04, LT); p(SP, 0, 0.205, 0.01, 0.065, 0.06, 0.058, B);
      for (const e of [-1, 1]) { p(SP, e * 0.048, 0.255, 0, 0.024, 0.024, 0.014, B); p(SP, e * 0.048, 0.255, 0.007, 0.014, 0.014, 0.01, LT); p(SP, e * 0.07, 0.1, 0.02, 0.024, 0.045, 0.024, B, fabL, 0, e * 0.4); p(SP, e * 0.042, 0.03, 0.05, 0.03, 0.028, 0.048, B); p(SP, e * 0.042, 0.03, 0.096, 0.018, 0.018, 0.006, LT); p(SP, e * 0.017, 0.148, 0.052, 0.016, 0.012, 0.01, 0xc83a3a); }
      p(SP, 0, 0.19, 0.055, 0.03, 0.022, 0.022, LT); p(SP, 0, 0.198, 0.076, 0.011, 0.008, 0.007, 0x241a14, parts); eyes(0.218, 0.054, 0.024); }
    else if (kind === 'bunny') { const C = 0xefe6dc, PK = 0xf2b0c0; p(SP, 0, 0.075, 0, 0.062, 0.075, 0.058, C); p(SP, 0, 0.18, 0.005, 0.055, 0.052, 0.05, C);
      for (const e of [-1, 1]) { p(SP, e * 0.024, 0.28, -0.005, 0.017, 0.07, 0.01, C, fabL, 0, -e * 0.15); p(SP, e * 0.024, 0.28, 0.003, 0.009, 0.055, 0.006, PK, fabL, 0, -e * 0.15); p(SP, e * 0.035, 0.02, 0.05, 0.025, 0.02, 0.045, C); p(SP, e * 0.055, 0.1, 0.03, 0.02, 0.038, 0.02, C, fabL, 0, e * 0.3); p(SP, e * 0.03, 0.165, 0.042, 0.012, 0.008, 0.006, 0xf6c6d0); }
      p(SP, 0, 0.176, 0.052, 0.01, 0.007, 0.006, PK); p(SP, 0, 0.06, -0.06, 0.025, 0.025, 0.025, 0xffffff); eyes(0.192, 0.044, 0.022); }
    else if (kind === 'elephant') { const E = 0x9aa8bc; p(SP, 0, 0.075, 0, 0.08, 0.075, 0.07, E); p(SP, 0, 0.17, 0.02, 0.06, 0.058, 0.058, E);
      for (const e of [-1, 1]) { p(SP, e * 0.068, 0.18, 0.005, 0.05, 0.055, 0.012, E, fabL, 0, e * 0.2); p(SP, e * 0.066, 0.178, 0.014, 0.034, 0.04, 0.006, 0xf0c0c8); p(CY, e * 0.045, 0.025, 0.05, 0.022, 0.05, 0.022, E); }
      p(SP, 0, 0.15, 0.072, 0.02, 0.022, 0.02, E); p(SP, 0, 0.12, 0.088, 0.017, 0.02, 0.017, E); p(SP, 0, 0.095, 0.095, 0.015, 0.015, 0.015, E); eyes(0.19, 0.056, 0.028); }
    else { const Y = 0xf2d040; p(SP, 0, 0.04, 0, 0.05, 0.04, 0.065, Y); p(SP, 0, 0.1, 0.03, 0.036, 0.036, 0.036, Y); p(SP, 0, 0.095, 0.067, 0.018, 0.008, 0.02, 0xf08a20); p(SP, 0, 0.06, -0.06, 0.02, 0.014, 0.02, Y, fabL, -0.6); eyes(0.112, 0.054, 0.018, 0.008); } };
  // an additive glow on a wall or in the air: a radial gradient (stops [t, css colour]), never lit, never writing depth
  const glowTex = stops => { const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'), gr = q.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [t, s] of stops) gr.addColorStop(t, s); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glowMat = (map, o = 1) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  // lit from within: a share of a material's own colour added as glow (the aquarium under its hood light, seen across the dark flat)
  const selfLit = (m, k) => { const o = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (o) o(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*' + k.toFixed(2) + ';'); }; m.customProgramCacheKey = () => 'selflit' + k; return m; };
  // a part posed by a quaternion (for things aimed along a direction)
  const addQ = (L, geo, u, y, v, q, sx, sy, sz, c) => L.push({ g: geo, m: new THREE.Matrix4().compose(new THREE.Vector3(u, FY + y, v), q, new THREE.Vector3(sx, sy, sz)), c });
  // glows that read as neon: one additive dot per bulb, gathered into a Points set per size (built at the end)
  const HALO = {}, _hc = new THREE.Color(); const halo = (sz, u, y, v, c) => { const h = HALO[sz] || (HALO[sz] = { p: [], c: [] }); h.p.push(u, FY + y, v); _hc.set(c); h.c.push(_hc.r, _hc.g, _hc.b); };
  const UP = new THREE.Vector3(0, 1, 0), HEMI = new THREE.SphereGeometry(1, 22, 8, 0, TAU, 0, PI / 2), DRUM = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true);

  // ================= BEDROOM 1: u 0.23–3.51 (outside wall → TV wall), v 4.43–8.36 (closet wall → balcony window); door at the top of the right wall
  // As in the owner's photo (from the foot, the window on your left): the bed's head on the outside wall, scooted right up to the window
  // with a bedside table either side; on the other (−v) side the tall ribbed dresser and Miko's ramp; the TV high on the wall opposite,
  // centred on the bed and tilted down at the pillows
  {const BV = 7.03, HB = 0x8e8c92, DUV = 0xeeeef2;
    // the bed: oak base on little feet, the grey upholstered headboard, a grey-sheeted mattress, the white duvet rumpled, two pillows
    add(woodL, rbox(1.98, 0.2, 1.62, 0.03), 1.31, 0.19, BV, 1, 1, 1, OAK); for (const su of [0.38, 2.24]) for (const sv of [-0.74, 0.74]) add(woodL, LEG, su, 0.05, BV + sv, 0.035, 0.1, 0.035, OAK2);
    {const s = new THREE.Shape(); s.moveTo(-0.84, 0); s.lineTo(0.84, 0); s.lineTo(0.84, 0.92); s.lineTo(0.68, 1.08); s.lineTo(-0.68, 1.08); s.lineTo(-0.84, 0.92); s.lineTo(-0.84, 0);/* its top corners cut off, like theirs */
      /* (2026-12-21, the owner: "boucle texture on the sofa and bed" / "displacement mapping on the sofa and bed") the grey
         headboard in boucle, and on its face a channel-tufted panel (fabric.js channel()): six soft channels standing out of it, real relief,
         its top corners cut like the board's (the flat panel seams it had before: gone) */
      add(BC, new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2 }), 0.255, 0.12, BV, 1, 1, 1, HB, PI / 2);
      add(BC, channel(1.6, 1.0, 0.17, 6, 0.035), 0.331, 0.16, BV, 1, 1, 1, HB, PI / 2); }
    add(fabL, rbox(1.9, 0.22, 1.52, 0.06), 1.33, 0.4, BV, 1, 1, 1, 0xb0b0b6);
    add(LN, rbox(0.22, 0.1, 1.66, 0.045), 1.0, 0.53, BV, 1, 1, 1, 0xf6f6f8);/* the top sheet folded back (the duvet and the pillows: the cloth further down) */
    LN.push({ g: tube([[1.097, FY + 0.567, BV - 0.8, 0.7, 0.7, 0], [1.097, FY + 0.567, BV, 0.7, 0.7, 0], [1.097, FY + 0.567, BV + 0.8, 0.7, 0.7, 0]], 0.005, false), m: null, c: 0xa8462a });/* (2026-12-21) its hem piped in rust */
    col(1.31, BV, 0.99, 0.81, 0.56); col(0.28, BV, 0.06, 0.86, 1.6);
    FURN.bed = [0.33, 2.3, BV - 0.81, BV + 0.81];
    // the bedside tables: walnut, a drawer; on each a little lamp, three oak legs splayed under a white drum shade (a real light each)
    const stand = (v, books) => { const u = 0.47, lu = u - 0.04; add(woodL, rbox(0.42, 0.36, 0.44, 0.02), u, 0.37, v, 1, 1, 1, WAL); add(woodL, rbox(0.012, 0.13, 0.38, 0.004), u + 0.212, 0.46, v, 1, 1, 1, WAL2); add(parts, SP, u + 0.225, 0.46, v, 0.014, 0.014, 0.014, BRASS);
      add(parts, BX, u + 0.205, 0.29, v, 0.012, 0.13, 0.38, 0x2a1c14);/* the open cubby below */ for (let k = 0; k < 3; k++) add(parts, BX, u + 0.05, 0.245 + k * 0.022, v + 0.05, 0.22, 0.02, 0.16 - k * 0.02, [0x3a6a8a, 0xd8c8a0, 0x8a2a2a][k]);
      for (const a of [-1, 1]) for (const b of [-1, 1]) rod(woodL, u + a * 0.16, 0.19, v + b * 0.16, u + a * 0.19, 0, v + b * 0.19, 0.014, WAL);
      for (let k = 0; k < 3; k++) { const b = k * TAU / 3 + 0.5; rod(woodL, lu + Math.sin(b) * 0.075, 0.555, v + Math.cos(b) * 0.075, lu + Math.sin(b) * 0.012, 0.8, v + Math.cos(b) * 0.012, 0.007, OAK); }
      add(lit, DRUM, lu, 0.84, v, 0.085, 0.13, 0.085, 0xfff2dc); add(lit, CY, lu, 0.776, v, 0.08, 0.003, 0.08, 0xffc070); add(glw, SP, lu, 0.81, v, 0.022, 0.032, 0.022, 0xffe0a8);
      lamp(lu, 0.84, v, 0xffa860, 0.55, 3.2).k = 2.3;/* (brighter than the flat's other lamps, core.js APTL: a reading pool on the bed) */
      if (books) { for (let k = 0; k < 2; k++) add(parts, BX, u + 0.1, 0.565 + k * 0.03, v - 0.09, 0.15, 0.028, 0.2 - k * 0.03, [0xc84a3a, 0x2a4a6a][k], k * 0.2); } else { add(parts, CY, u + 0.12, 0.6, v + 0.1, 0.03, 0.09, 0.03, 0xdde8ec); add(parts, rbox(0.075, 0.01, 0.15, 0.004), u + 0.11, 0.56, v - 0.1, 1, 1, 1, 0xc4c6cc, 0.3); }
      col(u, v, 0.22, 0.23, 1.6); };
    stand(8.08, true); stand(5.99, false);
    // the curtains: charcoal, gathered at both ends of the window on a black rod (the head end's tucked behind the bedside table)
    rod(parts, 0.26, 2.52, 8.33, 2.62, 2.52, 8.33, 0.01, BLK); for (const [a0, n] of [[0.27, 5], [2.36, 6]]) for (let k = 0; k < n; k++) add(fabL, CY8, a0 + k * 0.042, 1.26, 8.335 - (k % 2) * 0.012, 0.024, 2.5, 0.022, 0x4a4a54);
    // the dresser beyond the right-hand table: tall, pale, its front all vertical ribs, two drawer lines; the plush crowd along the top
    {const u = 0.47, v0 = 4.82, v1 = 5.72, v = (v0 + v1) / 2, w = v1 - v0, H = 1.12, DR = 0xcdbda4, DR2 = 0xbcab90;
      add(woodL, rbox(0.44, H - 0.08, w, 0.015), u, 0.06 + (H - 0.08) / 2, v, 1, 1, 1, DR); add(woodL, rbox(0.46, 0.03, w + 0.02, 0.01), u + 0.005, H - 0.005, v, 1, 1, 1, DR2); add(woodL, BX, u, 0.03, v, 0.4, 0.06, w - 0.04, DR2);
      for (let s = v0 + 0.03; s < v1 - 0.02; s += 0.034) add(woodL, CY8, u + 0.22, 0.58, s, 0.013, H - 0.16, 0.013, DR2);
      for (const y of [0.42, 0.77]) add(parts, BX, u + 0.236, y, v, 0.004, 0.008, w - 0.04, 0x8a7a64);
      const y = H; plush('bear', 0.46, 4.99, y, PI / 2 + 0.25); plush('duck', 0.6, 5.17, y, PI / 2 + 0.5, 0.9); plush('bunny', 0.45, 5.34, y, PI / 2 - 0.08); plush('elephant', 0.45, 5.57, y, PI / 2 - 0.3);
      col(u, v, 0.23, w / 2, 1.6); }
    // the floating shelf over the dresser and the right-hand table: a plant with long upright leaves, a candle — and the orange globe, a
    // little world glowing amber over Miko's ramp (it turns, slowly; no light of its own, just its glow on the wall)
    {const su = 0.335, sy = 1.64, sv = 5.78; add(woodL, rbox(0.2, 0.03, 0.86, 0.008), su, sy, sv, 1, 1, 1, 0x2a2420);
      for (const e of [-1, 1]) { add(parts, BX, 0.24, sy - 0.08, sv + e * 0.3, 0.02, 0.14, 0.02, BLK); rod(parts, 0.24, sy - 0.15, sv + e * 0.3, 0.38, sy - 0.02, sv + e * 0.3, 0.006, BLK); }
      add(parts, POT, su, sy + 0.065, sv - 0.3, 0.06, 0.1, 0.06, 0xece6da); add(parts, CY, su, sy + 0.112, sv - 0.3, 0.055, 0.01, 0.055, 0x3a2a1e);
      for (let k = 0; k < 7; k++) { const yaw = k * 0.9, p = 0.12 + 0.12 * (k % 3); LV.push(mat(su + Math.sin(yaw) * 0.02, FY + sy + 0.11, sv - 0.3 + Math.cos(yaw) * 0.02, -p, yaw, 0, 0.075, 0.3 + 0.1 * (k % 2), 1), GC[k % GC.length]); }
      add(parts, CY, su, sy + 0.05, sv + 0.33, 0.03, 0.07, 0.03, 0xf2ead6); add(glw, SP, su, sy + 0.1, sv + 0.33, 0.007, 0.016, 0.007, 0xffc060);
      {const gu = su + 0.01, gv = sv + 0.04, cy = sy + 0.16; add(parts, CY, gu, sy + 0.023, gv, 0.05, 0.016, 0.05, BRASS); rod(parts, gu, sy + 0.03, gv, gu, cy - 0.08, gv, 0.006, BRASS);
        add(parts, TO_(), gu, cy, gv, 0.108, 0.108, 0.06, BRASS, 0.5, 0, 0.41);/* the meridian ring */
        const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#ff7a1e'); gr.addColorStop(0.5, '#ffc464'); gr.addColorStop(1, '#ff7a1e'); q.fillStyle = gr; q.fillRect(0, 0, 256, 128);
        q.fillStyle = '#c4501a'; for (const [x, y, rx, ry] of [[55, 32, 22, 12], [70, 45, 12, 10], [84, 54, 6, 5], [88, 72, 10, 14], [90, 88, 6, 10], [100, 16, 8, 6], [133, 32, 10, 6], [135, 58, 14, 12], [140, 78, 10, 12], [150, 28, 14, 8], [175, 30, 30, 12], [190, 44, 16, 8], [200, 54, 8, 6], [222, 88, 12, 7], [168, 52, 8, 7]]) { q.beginPath(); q.ellipse(x, y, rx, ry, 0, 0, TAU); q.fill(); }
        q.strokeStyle = 'rgba(255,236,190,.3)'; for (let x = 0; x < 256; x += 32) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, 128); q.stroke(); } for (let y = 16; y < 128; y += 24) { q.beginPath(); q.moveTo(0, y); q.lineTo(256, y); q.stroke(); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const gl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 32, 20), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
        gl.position.set(gu, FY + cy, gv); gl.rotation.order = 'ZYX'; gl.rotation.z = 0.41; gl.onBeforeRender = () => { gl.rotation.y = performance.now() * 0.00012; }; g.add(gl);/* spin about its own tilted axis */
        const ht = glowTex([[0, 'rgba(255,150,60,.75)'], [0.25, 'rgba(255,120,40,.35)'], [0.6, 'rgba(255,100,30,.08)'], [1, 'rgba(255,90,30,0)']]);
        const wh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), glowMat(ht, 0.8)); wh.position.set(0.232, FY + cy + 0.05, gv); wh.rotation.y = PI / 2; wh.renderOrder = 2; g.add(wh);/* its glow on the wall */
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, color: 0xffa050, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.set(0.42, 0.42, 1); sp.position.copy(gl.position); g.add(sp); } }
    // the TV opposite, centred on the bed and high, on a tilting mount angled down at the pillows (it shows whatever the living room's set
    // is showing: home.js); the floating shelf under it, high enough for Miko to walk under
    {const v = BV, y = 1.62, w = 0.98, h = 0.56, t = Math.atan2(y - 0.75, 3.4 - 0.6), uc = 3.42;
      add(parts, BX, 3.5, y, v, 0.012, 0.3, 0.36, 0x2a2a2e); add(parts, BX, 3.47, y, v, 0.07, 0.05, 0.12, 0x2a2a2e);
      add(parts, rbox(0.035, h + 0.03, w + 0.03, 0.008), uc, y, v, 1, 1, 1, 0x141416, 0, 0, t);
      FURN.off = new THREE.MeshBasicMaterial({ color: 0x07080b }); const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), FURN.off); sc.position.set(uc - 0.019 * Math.cos(t), FY + y - 0.019 * Math.sin(t), v); sc.rotation.set(0, -PI / 2, t, 'ZYX'); g.add(sc); FURN.screen2 = sc;
      const du = 3.41, sy = 1.04; add(woodL, rbox(0.2, 0.04, 1.0, 0.01), du, sy, v, 1, 1, 1, OAK); add(parts, rbox(0.12, 0.05, 0.2, 0.01), du + 0.01, sy + 0.045, v - 0.2, 1, 1, 1, 0xf2f2f2); add(glw, BX, du - 0.049, sy + 0.045, v - 0.26, 0.002, 0.006, 0.02, 0x60c0ff);
      add(parts, CY, du, sy + 0.06, v + 0.05, 0.03, 0.08, 0.03, 0xf2ead6); add(glw, SP, du, sy + 0.115, v + 0.05, 0.008, 0.018, 0.008, 0xffc060);
      pothos(du, sy + 0.02, v + 0.34, 0.06, 0.09, 0xe8e4d8, [[-PI / 2, 0.06, 0.06, 0.4], [-PI / 2 + 0.5, 0.05, 0.07, 0.3], [-0.2, 0.08, 0.05, 0.5], [-PI / 2 - 0.4, 0.06, 0.05, 0.22]], 6, 0.055);
      col(du - 0.02, v, 0.13, 0.52, 1.95, sy - 0.04);/* (high off the floor: Miko walks under it) */ FURN.tv2 = [uc - 0.05, v]; }
    // Miko's ramp: green, carpeted, ribbed treads, leaning up the dresser side of the bed from the foot. Under it a stair of ten low colliders,
    // 5 cm apiece (STEP is 24): he walks up it like a slope and steps across onto the duvet at the top
    {const uA = 1.02, uB = 2.27, H = 0.53, v1 = BV - 0.83, v0 = v1 - 0.38, vc = (v0 + v1) / 2, G = 0x6fae58, G2 = 0x568f44, L = Math.hypot(uB - uA, H), th = Math.atan2(H, uB - uA);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(uB - uA, 0); sh.lineTo(0, H); sh.lineTo(0, 0); const WG = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false });
      add(woodL, WG, uA, 0, v0, 1, 1, 1, G2); add(woodL, WG, uA, 0, v1 - 0.025, 1, 1, 1, G2); add(woodL, BX, uA + 0.013, H / 2, vc, 0.025, H, v1 - v0, G2);
      add(fabL, BX, (uA + uB) / 2 + 0.016 * Math.sin(th), H / 2 + 0.016 * Math.cos(th), vc, L, 0.03, v1 - v0, G, 0, 0, -th);
      for (let s = 0.08; s < L - 0.03; s += 0.11) add(parts, BX, uA + s * Math.cos(th) + 0.036 * Math.sin(th), H - s * Math.sin(th) + 0.036 * Math.cos(th), vc, 0.018, 0.012, v1 - v0 - 0.05, G2, 0, 0, -th);
      for (let k = 0; k < 10; k++) { const ua = uB - (k + 1) * (uB - uA) / 10, ub = uB - k * (uB - uA) / 10; col((ua + ub) / 2, vc, (ub - ua) / 2, (v1 - v0) / 2, (k + 1) * H / 10); }
      /* the landing at the top, up against the bedside table: walking on up the ramp ends here, beside the duvet, not off the end */
      add(fabL, rbox(0.33, 0.035, v1 - v0, 0.01), 0.865, H - 0.0, vc, 1, 1, 1, G); add(woodL, BX, 0.865, H / 2 - 0.01, v1 - 0.013, 0.31, H - 0.02, 0.025, G2); add(woodL, BX, 0.865, H / 2 - 0.01, v0 + 0.013, 0.31, H - 0.02, 0.025, G2);
      col(0.86, vc, 0.17, (v1 - v0) / 2, H); }
    // a rug under the foot of the bed: cream, a terracotta band
    add(fabL, BX, 2.35, 0.02, BV, 1.8, 0.008, 1.9, 0xe9e0cc); add(fabL, BX, 2.35, 0.0255, BV, 1.62, 0.003, 1.72, 0xc0663e); add(fabL, BX, 2.35, 0.0275, BV, 1.5, 0.003, 1.6, 0xe4d8c0);/* (clear of the floor's strips, which reach 0.014: no z-fighting) */
    // the closet, seen through its open bifold: a rail of clothes, a shelf of boxes over them
    {rod(parts, 0.32, 1.72, 3.94, 1.98, 1.72, 3.94, 0.012, CHR); add(woodL, rbox(1.72, 0.025, 0.6, 0.006), 1.15, 1.9, 3.94, 1, 1, 1, 0xe8e2d8);
      for (let k = 0; k < 14; k++) { const u = 0.42 + k * 0.11 + rn() * 0.02, hh = 0.55 + rn() * 0.4; add(fabL, rbox(0.035, hh, 0.4, 0.015), u, 1.68 - hh / 2, 3.94, 1, 1, 1, [0x2a3a5a, 0xe8e0d0, 0x8a2a32, 0x3a3a3e, 0xd8b070, 0x6a8a9a, 0xc87a9a][k % 7]); add(parts, BX, u, 1.7, 3.94, 0.01, 0.04, 0.3, 0x8a6a48); }
      for (let k = 0; k < 3; k++) add(parts, rbox(0.4, 0.22, 0.4, 0.01), 0.6 + k * 0.48, 2.03, 3.94, 1, 1, 1, [0xe8dcc4, 0xc8a878, 0xf0ece4][k]); }
  }

  // ================= STUDIO (the map room): u 7.2–10.48, v 5.91–9.97; the doorway from the living room top-left (u 7.2, v 6.0–6.85), the hall
  // to the bath top-middle, the map on the right wall (u 10.48, v 6.6–8.6), the window along the bottom. As in the owner's photos: along the
  // map wall, the white MIDI keyboard on its X stand left of the map, Miko's pink blanket bed, then the drum kit in the window corner facing
  // away (the drummer's back to the room), all on one long black rug; the desks down the living-room wall, the cube shelf by the window
  add(fabL, BX, 9.87, 0.02, 7.92, 1.18, 0.008, 3.86, 0x1c1c20); add(fabL, BX, 9.87, 0.0255, 7.92, 1.14, 0.003, 3.82, 0x232328);
  // --- the 88-key controller, white, keys toward the room and its low end toward the hall: a wheel pair and pads at that end, knobs and faders
  // along the panel behind the keys; on a double-braced X stand; the black bench in front
  {const u = 10.25, v0 = 6.04, v1 = 7.36, vc = (v0 + v1) / 2, Y = 0.74, WH = 0xf0f0ee;
    for (const uu of [10.15, 10.35]) { rod(parts, uu, 0.02, vc - 0.36, uu, Y - 0.03, vc + 0.36, 0.013, BLK); rod(parts, uu, 0.02, vc + 0.36, uu, Y - 0.03, vc - 0.36, 0.013, BLK); }
    for (const e of [-1, 1]) { add(parts, BX, u, 0.02, vc + e * 0.36, 0.34, 0.03, 0.035, BLK); add(parts, BX, u, Y - 0.02, vc + e * 0.36, 0.36, 0.025, 0.03, BLK); }
    add(parts, CY, u, 0.37, vc, 0.022, 0.24, 0.022, BLK, 0, 0, PI / 2);/* the pivot */
    add(parts, rbox(0.34, 0.07, v1 - v0, 0.015), u, Y + 0.035, vc, 1, 1, 1, WH); add(parts, rbox(0.17, 0.03, v1 - v0 - 0.02, 0.01), u + 0.075, Y + 0.08, vc, 1, 1, 1, WH);
    {const kv0 = v0 + 0.2, span = v1 - 0.03 - kv0, kw = span / 52, ku = u - 0.085, K0 = 23, K1 = 33, KD = [], WK = [], BK = [];/* K0..K1: the ten white keys from middle C, and the seven black among them, are the ones that play (homeplay.js): each its own, so it goes down */
      for (const [a, b] of [[0, K0], [K1, 52]]) add(parts, BX, ku, Y + 0.075, kv0 + (a + b) / 2 * kw, 0.15, 0.02, (b - a) * kw, 0xfafaf8); add(parts, BX, ku, Y + 0.0705, kv0 + (K0 + K1) / 2 * kw, 0.15, 0.002, (K1 - K0) * kw, 0x8a8a8a);
      for (let k = 1; k < 52; k++) if (k <= K0 || k >= K1) add(parts, BX, ku, Y + 0.0855, kv0 + k * kw, 0.15, 0.002, 0.0022, 0xb0b0b0);
      for (let i = 0; i < 51; i++) if ('ACDFG'.includes('ABCDEFG'[i % 7])) { if (i >= K0 && i < K1 - 1) BK.push({ p: [ku + 0.025, Y + 0.094, kv0 + (i + 1) * kw], s: [0.095, 0.018, kw * 0.56], c0: 0x1a1a1a, c1: 0xc88a3a, dn: 0.007 }); else add(parts, BX, ku + 0.025, Y + 0.094, kv0 + (i + 1) * kw, 0.095, 0.018, kw * 0.56, 0x141414); }
      for (let i = K0; i < K1; i++) WK.push({ p: [ku, Y + 0.075, kv0 + (i + 0.5) * kw], s: [0.15, 0.02, kw - 0.0022], c0: 0xf4f4f2, c1: 0xffc878, dn: 0.008 });
      {const O = new THREE.Object3D(), ca = new THREE.Color(), cb = new THREE.Color();
        const set = k => { O.position.set(k.p[0], FY + k.p[1] - k.d * k.dn, k.p[2]); O.scale.set(k.s[0], k.s[1], k.s[2]); O.updateMatrix(); k.im.setMatrixAt(k.i, O.matrix); k.im.setColorAt(k.i, ca.set(k.c0).lerp(cb.set(k.c1), k.d * 0.75)); k.im.instanceMatrix.needsUpdate = true; k.im.instanceColor.needsUpdate = true; };
        for (const L of [WK, BK]) { const im = new THREE.InstancedMesh(BX, new THREE.MeshLambertMaterial({ emissive: 0x0c0a08 }), L.length); im.frustumCulled = false; L.forEach((k, i) => { k.im = im; k.i = i; k.d = 0; k.on = false; set(k); KD.push(k); }); g.add(im); }
        FURN.piano = { seat: [9.8, kv0 + (K0 + K1) / 2 * kw], bench: [9.8, vc], y: 0.515, look: [ku, Y + 0.08, kv0 + (K0 + K1) / 2 * kw], press: (black, i, on) => { const k = (black ? BK : WK)[i]; if (k) k.on = on; }, key: (black, i) => { const k = (black ? BK : WK)[i]; return k && [k.p[0] - (black ? 0.02 : 0.045), k.p[1] + k.s[1] / 2, k.p[2]]; } };/* (key: where a paw comes down on it) */
        FURN.anim.push(dt => { for (const k of KD) { const w = k.on ? 1 : 0; if (k.d === w) continue; k.d += (w - k.d) * Math.min(1, dt * (k.on ? 45 : 18)); if (Math.abs(w - k.d) < 0.02) k.d = w; set(k); } }); }
      for (let k = 0; k < 2; k++) add(parts, CY, u - 0.08, Y + 0.08, v0 + 0.06 + k * 0.05, 0.024, 0.014, 0.024, 0x2a2a2e, 0, PI / 2);/* pitch and mod */
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) add(parts, BX, u + 0.02 + r * 0.045, Y + 0.075, v0 + 0.035 + c * 0.04, 0.035, 0.012, 0.032, 0x3a3a3e);/* the pads */
      for (let k = 0; k < 9; k++) { add(parts, CY, u + 0.045, Y + 0.103, kv0 + 0.06 + k * 0.045, 0.011, 0.018, 0.011, 0x2a2a2e); add(parts, BX, u + 0.11, Y + 0.096, kv0 + 0.5 + k * 0.045, 0.06, 0.002, 0.004, 0x2a2a2e); add(parts, BX, u + 0.1 + (k % 3) * 0.01, Y + 0.102, kv0 + 0.5 + k * 0.045, 0.012, 0.01, 0.014, 0x2a2a2e); }
      add(glw, BX, u + 0.075, Y + 0.0955, kv0 - 0.06, 0.05, 0.002, 0.08, 0x8ac8f0);/* the screen */ add(parts, rbox(0.07, 0.025, 0.12, 0.01), u + 0.06, Y + 0.11, v1 - 0.12, 1, 1, 1, 0x2a2a2e, 0.4);/* a USB hub, as in the photo */ }
    col(u + 0.01, vc, 0.2, (v1 - v0) / 2 + 0.01, 0.84);/* (its real top: only reached from the bench) */
    {const bu = 9.8; add(fabL, rbox(0.34, 0.07, 0.92, 0.03), bu, 0.48, vc, 1, 1, 1, 0x1c1c20); add(parts, BX, bu, 0.435, vc, 0.3, 0.02, 0.86, BLK);
      for (const e of [-1, 1]) { rod(parts, bu - 0.13, 0.43, vc + e * 0.38, bu + 0.13, 0.0, vc + e * 0.38, 0.012, BLK); rod(parts, bu + 0.13, 0.43, vc + e * 0.38, bu - 0.13, 0.0, vc + e * 0.38, 0.012, BLK); }
      col(bu, vc, 0.17, 0.47, 0.515); } }/* (the bench is a seat: X at the keys puts Miko on it) */
  // --- the wire wall shelf over the keyboard's low end: a plush, and a pothos spilling down toward the keys
  {const su = 10.37, sy = 1.58, sv = 6.3; add(parts, BX, su, sy, sv, 0.2, 0.012, 0.46, 0x3a3230);
    for (let k = 0; k <= 10; k++) add(parts, BX, su - 0.1, sy + 0.04, sv - 0.23 + k * 0.046, 0.004, 0.08, 0.004, BLK); add(parts, BX, su - 0.1, sy + 0.08, sv, 0.005, 0.005, 0.46, BLK);
    for (let k = 0; k < 6; k++) add(parts, BX, 10.465, sy - 0.12 + k * 0.06, sv, 0.004, 0.004, 0.46, BLK); for (let k = 0; k <= 6; k++) add(parts, BX, 10.465, sy + 0.03, sv - 0.23 + k * 0.077, 0.004, 0.36, 0.004, BLK);/* the grid it hangs on */
    plush('bunny', su, sv - 0.12, sy + 0.006, -PI / 2 + 0.3, 0.95); pothos(su, sy + 0.006, sv + 0.12, 0.055, 0.085, TERRA, [[-PI / 2, 0.08, 0.05, 0.4], [-PI / 2 + 0.5, 0.06, 0.05, 0.28], [-PI / 2 - 0.4, 0.08, 0.04, 0.5], [0, 0.08, 0.03, 0.2]], 7, 0.055); }
  // --- Miko's pink bed, between the keyboard and the drums: an oval bolster bed on the floor, a fat round padded rim all the way round, a soft
  // cushion sunk inside it, piping where the rim meets the base, a knit blanket rolled up on the back of the rim, his bone beside it (X: curl up in it)
  // (it was a thin ring with the cushion poking out through it and a heap of flat blobs piled over the lot: Miko lay on the blobs)
  {const [u, v] = [9.98, 7.92], ru = 0.26, rv = 0.28, BOL = new THREE.TorusGeometry(1, 0.34, 16, 48), PK = 0xf08cb0, PK2 = 0xe27aa0, PK3 = 0xfbc4d6;
    add(BC, CY, u, 0.022, v, ru + 0.075, 0.044, rv + 0.075, PK2);/* the base, on the floor */
    add(BC, BOL, u, 0.105, v, ru, rv, 0.25, PK, 0, PI / 2);/* the bolster: tube ~0.088 round, its top at 0.19 */
    add(parts, TO_(), u, 0.03, v, ru + 0.075, rv + 0.075, 0.12, 0xc85a86, 0, PI / 2);/* the piping round the bottom */
    add(BC, SP, u, 0.058, v, ru - 0.072, 0.05, rv - 0.074, PK3);/* the cushion, puffed, a little below the rim's top */
    for (const [du, dv, sx, sz] of [[0.04, 0.03, 0.1, 0.1], [-0.05, -0.04, 0.09, 0.11], [0.03, -0.06, 0.08, 0.08]]) add(BC, SP, u + du, 0.07, v + dv, sx, 0.035, sz, 0xf8bcd0);/* its soft lumps */
    for (const [du, dv, y, sx, sz, a] of [[ru - 0.01, 0.04, 0.2, 0.055, 0.19, 0.1], [ru - 0.04, -0.13, 0.185, 0.05, 0.07, 0.9]]) add(KN, SP, u + du, y, v + dv, sx, 0.05, sz, 0xf6d6e2, a);/* a knit blanket rolled up on the back of the rim, its end tucked in */
    rod(parts, 9.55, 0.03, 7.55, 9.67, 0.03, 7.6, 0.012, 0xf4efe4); for (const [bu, bv] of [[9.55, 7.55], [9.67, 7.6]]) for (const e of [-1, 1]) add(parts, SP, bu + e * 0.012, 0.032, bv - e * 0.02, 0.016, 0.016, 0.016, 0xf4efe4);
    FURN.dog = [u, v, ru * 1.15, rv * 1.15]; col(u, v, 0.3, 0.32, 0.1); }
  // --- the drum kit in the window corner, right of the map, facing into the corner (the drummer's back to the room), after the owner's
  // references (a stadium hybrid kit): glossy psychedelic-wrapped shells — kick, snare, one rack tom, two floor toms — white coated heads,
  // each with its logo and blue dot; chrome hoops, lugs, rods and claws; gold K-style cymbals (hi-hat, crash, ride) on boom stands with
  // felts and wing nuts; the kick and hi-hat pedals, the round throne; the black nine-pad sample pad on its own stand at the drummer's left.
  // Built in nested frames: KM is the kit's (lx to the drummer's left, lz ahead into the corner, y up from the floor), each drum's own has
  // its axis along +y (batter up). Wrap, heads and cymbals are textured, so they're merged with their UVs into three meshes of their own
  {const tu = 9.62, tv = 8.62, a = Math.atan2(0.45, 1.0), KM = mat(tu, FY, tv, 0, a, 0), _v = new THREE.Vector3();
    let s2 = 5; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;/* (its own dice: the plants after it keep theirs) */
    const F = (M, x, y, z, rx = 0, ry = 0, rz = 0) => M.clone().multiply(mat(x, y, z, rx, ry, rz));/* a child frame */
    const put = (L, M, geo, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0, uv) => L.push({ g: geo, m: M.clone().multiply(mat(x, y, z, rx, ry, rz, sx, sy, sz)), c, uv });
    const seg = (L, M, [x0, y0, z0], [x1, y1, z1], r, c, geo = CY8) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz) || 1e-3; put(L, M, geo, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, r, l, r, c, Math.atan2(dz, dy), 0, -Math.asin(dx / l)); };
    const loc = (M, x, y, z) => _v.set(x, y, z).applyMatrix4(new THREE.Matrix4().copy(KM).invert().multiply(M)).toArray();/* a point of frame M, in KM */
    const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t; };
    // the wrap: seamless round the shell (whole-number frequencies in x), swirled bands through magenta, orange, yellow, green, cyan, blue,
    // violet, then paint flicked over it
    const WRAP = tex(512, 128, (q, w, h) => { const im = q.createImageData(w, h), d = im.data, C = [[255, 34, 140], [255, 110, 18], [255, 214, 24], [40, 200, 70], [20, 196, 236], [50, 70, 240], [160, 40, 220]];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / w * TAU, Y = y / h * 3; let s = 0.5 + 0.5 * Math.sin(X * 2 + Math.sin(Y * 2.1 + X * 3) * 1.6 + Math.sin(X * 5 - Y) * 0.7) + Y * 0.3 + Math.sin(X * 7 + Y * 4) * 0.07;
        s = (s * 1.7 % 1 + 1) % 1 * C.length; const i0 = s | 0, f = s - i0, e = f * f * (3 - 2 * f), c0 = C[i0 % 7], c1 = C[(i0 + 1) % 7], k = (y * w + x) * 4; for (let j = 0; j < 3; j++) d[k + j] = c0[j] + (c1[j] - c0[j]) * e; d[k + 3] = 255; }
      q.putImageData(im, 0, 0); for (let k = 0; k < 46; k++) { const x = 24 + r2() * (w - 48), y = r2() * h, sz = 3 + r2() * 13; q.fillStyle = `hsla(${r2() * 360},100%,${52 + r2() * 26}%,.92)`; q.beginPath(); q.ellipse(x, y, sz, sz * (0.5 + r2() * 0.5), r2() * 3, 0, TAU); q.fill();
        for (let j = 0; j < 5; j++) { const b = r2() * TAU, l = sz * (1.3 + r2() * 1.6); q.beginPath(); q.ellipse(x + Math.sin(b) * l, y + Math.cos(b) * l * 0.6, 1 + r2() * 2.5, 1 + r2() * 2, 0, 0, TAU); q.fill(); } } });/* splashes, each with its flecks */
    // the coated head: off-white with the coating's tooth, a darker collar ring, the maker's little logo and the blue dot
    const HEAD = tex(256, 256, (q, w) => { const r = w / 2; q.fillStyle = '#efeee8'; q.fillRect(0, 0, w, w);
      for (let k = 0; k < 1400; k++) { q.fillStyle = r2() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(170,165,150,.05)'; q.fillRect(r2() * w, r2() * w, 2 + r2() * 3, 2 + r2() * 3); }
      q.strokeStyle = 'rgba(140,135,120,.4)'; q.lineWidth = 7; q.beginPath(); q.arc(r, r, r * 0.92, 0, TAU); q.stroke();
      q.fillStyle = '#1c1c1e'; q.beginPath(); q.arc(r + 50, r + 30, 6, 0, TAU); q.fill(); q.fillRect(r + 22, r + 42, 58, 5); q.fillRect(r + 34, r + 51, 34, 3);/* the logo */
      q.fillStyle = '#2a5ae0'; q.fillRect(r - 74, r - 64, 13, 13);/* the dot */ });
    // the cymbal: polished gold, the bell brighter, the bow's lathing in fine light and dark rings, the big K stamped on the bow
    const CYT = tex(512, 512, (q, w) => { const r = w / 2, gr = q.createRadialGradient(r, r, 0, r, r, r); for (const [t, c] of [[0, '#fff0b8'], [0.2, '#f4d478'], [0.25, '#d2a646'], [0.5, '#e8c262'], [0.8, '#dcb052'], [0.97, '#c8993c'], [1, '#9a7428']]) gr.addColorStop(t, c); q.fillStyle = gr; q.fillRect(0, 0, w, w);
      {const cg = q.createConicGradient(0.3, r, r); for (let k = 0; k <= 8; k++) cg.addColorStop(k / 8, k % 2 ? 'rgba(255,250,215,.28)' : 'rgba(120,80,10,.12)'); q.fillStyle = cg; q.fillRect(0, 0, w, w); }/* the polish catching the light in wedges */
      for (let k = 4; k < r; k += 2.1) { q.strokeStyle = (k / 2.1 | 0) % 2 ? `rgba(255,244,200,${0.12 + 0.08 * Math.sin(k * 0.3)})` : `rgba(80,52,8,${0.12 + 0.06 * Math.sin(k * 0.17)})`; q.lineWidth = 1.1; q.beginPath(); q.arc(r, r, k, 0, TAU); q.stroke(); }
      q.save(); q.translate(r, r + r * 0.56); q.fillStyle = 'rgba(28,18,8,.88)'; q.font = 'bold 74px Georgia, "Times New Roman", serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('K', 0, 0); q.restore(); });
    const shellM = new THREE.MeshPhongMaterial({ map: WRAP, shininess: 110, specular: 0x7a7a7a, emissive: 0xffffff, emissiveMap: WRAP, emissiveIntensity: 0.12 });
    const headM = new THREE.MeshLambertMaterial({ map: HEAD, emissive: 0x1a1a18 }), cymM = new THREE.MeshPhongMaterial({ map: CYT, shininess: 80, specular: 0xa08040, emissive: 0x2a1c06, side: THREE.DoubleSide });
    const SHL = [], HDL = [], CYL = [], DR = {};/* DR: what moves when it's played (homeplay.js): a flash on each head, the cymbals free to rock */
    const SHELL = new THREE.CylinderGeometry(1, 1, 1, 44, 1, true), CIRC = new THREE.CircleGeometry(1, 44), TOR = new THREE.TorusGeometry(1, 0.03, 6, 48), LUG = rbox(0.018, 1, 0.022, 0.006);
    // the cymbal's shape: a ring (planar UVs) bent into a bell and a gently falling bow; its frame's +y is the bell's way
    const CYMG = (() => { const q = new THREE.RingGeometry(0.03, 1, 56, 16), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y);
      p.setXYZ(i, x, r < 0.24 ? 0.03 + 0.065 * Math.sqrt(Math.max(0, 1 - (r / 0.24) ** 2)) : 0.03 * Math.pow(Math.max(0, 1 - (r - 0.24) / 0.76), 1.3), -y); }/* (max: r comes out a hair over 1 at the rim, and a NaN there tore the edge) */ q.computeVertexNormals(); return q; })();
    // a drum in frame M: the wrapped shell, both heads, the chrome hoops (rolled flange and band), n lugs and n rods a side
    const flash = (name, M, r, y, e = 1) => { const m = new THREE.Mesh(CIRC, new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(mat(0, y, 0, -e * PI / 2, 0, 0, r, r, 1)); m.visible = false; m.renderOrder = 4; g.add(m); (DR[name] || (DR[name] = { fl: [], e: 0, t: 0 })).fl.push(m); DR[name].at = [m.matrix.elements[12], m.matrix.elements[13], m.matrix.elements[14]]; };
    const drum = (M, r, h, n, rot = 0, lugH = 0.5) => { put(SHL, M, SHELL, 0, 0, 0, r, h, r, null, 0, rot, 0, [1, 1, rot / TAU, 0]);
      for (const e of [-1, 1]) { put(HDL, M, CIRC, 0, e * (h / 2 + 0.003), 0, r, r, 1, null, -e * PI / 2, rot + e, 0);
        put(pcl, M, TOR, 0, e * (h / 2 + 0.006), 0, r * 1.012, r * 1.012, r * 1.012, CHR, PI / 2); put(pcl, M, SHELL, 0, e * (h / 2 - 0.004), 0, r * 1.006, 0.02, r * 1.006, CHR);
        for (let k = 0; k < n; k++) { const b = (k + 0.5) * TAU / n + rot; put(pcl, M, CY8, Math.sin(b) * (r + 0.016), e * (h / 2 - 0.012), Math.cos(b) * (r + 0.016), 0.0035, 0.03, 0.0035, CHR); } }
      for (let k = 0; k < n; k++) { const b = (k + 0.5) * TAU / n + rot; put(pcl, M, LUG, Math.sin(b) * (r + 0.008), 0, Math.cos(b) * (r + 0.008), 1, h * lugH, 1, CHR, 0, b, 0); } };
    // a stand's tripod base and two-stage tube (memory lock, wing bolt) up to `top`, at (x, z) in KM
    const tripod = (x, z, top, R = 0.17, sp = 0.3) => { for (const b of Array.isArray(sp) ? sp : [sp, sp + TAU / 3, sp + TAU * 2 / 3]) { const fx = x + Math.sin(b) * R, fz = z + Math.cos(b) * R;
        seg(pcl, KM, [x, 0.3, z], [fx, 0.012, fz], 0.0065, CHR); seg(pcl, KM, [x, 0.12, z], [x + Math.sin(b) * R * 0.55, 0.15, z + Math.cos(b) * R * 0.55], 0.0045, CHR); put(parts, KM, SP, fx, 0.012, fz, 0.014, 0.012, 0.014, 0x1a1a1c); }
      put(pcl, KM, CY, x, 0.3, z, 0.017, 0.035, 0.017, CHR); const mid = Math.min(top - 0.08, 0.3 + (top - 0.3) * 0.55); seg(pcl, KM, [x, 0.1, z], [x, mid, z], 0.011, CHR);
      put(parts, KM, CY, x, mid, z, 0.016, 0.03, 0.016, BLK); put(parts, KM, BX, x + 0.02, mid, z, 0.025, 0.01, 0.006, BLK); seg(pcl, KM, [x, mid, z], [x, top, z], 0.008, CHR); };
    // a cymbal at its frame: sleeve, felt under and over the bell, the wing nut on top; spin turns the K round
    const cymbal = (M, R, spin = 0, flip = false, dyn = null) => { if (dyn) { const pv = new THREE.Group(), cm = new THREE.Mesh(CYMG, cymM); pv.matrixAutoUpdate = false; pv.matrix.copy(M); cm.scale.setScalar(R); cm.rotation.y = spin; pv.add(cm); g.add(pv); DR[dyn] = { cy: cm, e: 0, t: 0, at: [M.elements[12], M.elements[13], M.elements[14]], R }; } else put(CYL, M, CYMG, 0, 0, 0, R, R, R, null, flip ? PI : 0, spin, 0); const bt = (flip ? -1 : 1) * 0.0945 * R, s = flip ? -1 : 1;
      if (!flip) { put(parts, M, CY, 0, bt - 0.008, 0, 0.022, 0.012, 0.022, 0xe8e2d4); put(parts, M, CY, 0, bt + 0.008, 0, 0.022, 0.012, 0.022, 0xe8e2d4); seg(pcl, M, [0, -0.05, 0], [0, bt + 0.03, 0], 0.004, CHR);
        put(pcl, M, CY, 0, bt + 0.022, 0, 0.008, 0.012, 0.008, CHR); for (const e of [-1, 1]) put(pcl, M, BX, e * 0.014, bt + 0.024, 0, 0.018, 0.012, 0.003, CHR, 0, 0, -e * 0.3); }
      else put(parts, M, CY, 0, s * 0.002 + bt - 0.006, 0, 0.024, 0.01, 0.024, 0xe8e2d4); };
    // a boom stand: tripod and tube at (x, z), the tilter, the boom out to under the cymbal at frame M, a counterweight behind
    const boom = (x, z, top, M) => { tripod(x, z, top, 0.17); put(parts, KM, SP, x, top + 0.012, z, 0.02, 0.02, 0.02, BLK); const p = loc(M, 0, -0.05, 0), q = [x + (x - p[0]) * 0.22, top + 0.012 + (top + 0.012 - p[1]) * 0.22, z + (z - p[2]) * 0.22];
      seg(pcl, KM, q, p, 0.0075, CHR); put(pcl, KM, CY, q[0], q[1], q[2], 0.022, 0.05, 0.022, CHR); put(parts, KM, CY, p[0], p[1], p[2], 0.011, 0.02, 0.011, BLK); };

    // the kick: 20"×16", its axis along lz; the batter at lz 0.42 toward the throne, the reso head into the corner with its port; black
    // hoops, chrome claws, the spurs; the tom holder on top
    {const R = 0.255, H = 0.4, KK = F(KM, 0, R + 0.02, 0.62, PI / 2);
      put(SHL, KK, SHELL, 0, 0, 0, R, H, R, null, 0, 0.6, 0, [2, 1, 0.1, 0]); for (const e of [-1, 1]) { put(HDL, KK, CIRC, 0, e * (H / 2 + 0.01), 0, R, R, 1, null, -e * PI / 2, PI + e * 0.5, 0);
        put(parts, KK, SHELL, 0, e * (H / 2 + 0.006), 0, R * 1.035, 0.034, R * 1.035, 0x141416); put(parts, KK, CIRC, 0, e * (H / 2 + 0.006), 0, R * 1.035, R * 1.035, 1, 0x141416, -e * PI / 2);
        for (let k = 0; k < 8; k++) { const b = (k + 0.5) * TAU / 8; put(pcl, KK, BX, Math.sin(b) * (R * 1.04), e * (H / 2 + 0.004), Math.cos(b) * (R * 1.04), 0.014, 0.03, 0.01, CHR, 0, b, 0); seg(pcl, KK, [Math.sin(b) * (R + 0.018), e * (H / 2 - 0.004), Math.cos(b) * (R + 0.018)], [Math.sin(b) * (R + 0.018), e * (H / 2 - 0.06), Math.cos(b) * (R + 0.018)], 0.004, CHR); } }
      for (let k = 0; k < 8; k++) { const b = (k + 0.5) * TAU / 8; put(pcl, KK, LUG, Math.sin(b) * (R + 0.009), 0, Math.cos(b) * (R + 0.009), 1, 0.07, 1, CHR, 0, b, 0); }
      put(parts, KK, CIRC, 0.1, H / 2 + 0.012, 0.08, 0.06, 0.06, 1, 0x0c0c0e, -PI / 2);/* the port in the front head */ put(parts, KK, TOR, 0.1, H / 2 + 0.013, 0.08, 0.06, 0.06, 0.06, 0x2a2a2e, PI / 2);
      for (const e of [-1, 1]) { const s0 = [e * (R + 0.02), 0.16, 0.72], s1 = [e * (R + 0.13), 0.01, 0.8]; seg(pcl, KM, s0, s1, 0.008, CHR); put(parts, KM, SP, s1[0], 0.012, s1[2], 0.015, 0.012, 0.015, 0x1a1a1c); put(pcl, KM, CY, s0[0], s0[1], s0[2], 0.018, 0.04, 0.018, CHR, 0, 0, PI / 2); }/* the spurs */
      put(pcl, KM, rbox(0.06, 0.035, 0.09, 0.008), 0, 2 * R + 0.035, 0.6, 1, 1, 1, CHR); for (const e of [-1, 1]) flash('kick', KK, R * 0.96, e * (H / 2 + 0.016), e); }/* the tom holder's block */
    // the kick pedal: footboard heel to the throne, the base plate on the hoop, two posts, the cam and chain, the felt beater on the head
    {const PM = F(KM, -0.02, 0.04, 0.24, 0.17, PI); put(parts, PM, rbox(0.085, 0.012, 0.27, 0.004), 0, 0, 0, 1, 1, 1, 0x2a2a2e); put(pcl, PM, BX, 0, 0.004, 0.11, 0.08, 0.004, 0.05, CHR);
      put(parts, KM, BX, -0.02, 0.006, 0.39, 0.2, 0.012, 0.06, 0x1a1a1c); for (const e of [-1, 1]) seg(pcl, KM, [-0.02 + e * 0.07, 0.01, 0.39], [-0.02 + e * 0.07, 0.19, 0.38], 0.008, CHR);
      seg(pcl, KM, [-0.09, 0.18, 0.38], [0.05, 0.18, 0.38], 0.006, CHR); put(pcl, KM, CY, -0.02, 0.18, 0.37, 0.025, 0.02, 0.025, CHR, 0, 0, PI / 2); seg(parts, KM, [-0.02, 0.085, 0.31], [-0.02, 0.16, 0.355], 0.004, 0x3a3a3e);
      seg(pcl, KM, [-0.02, 0.18, 0.37], [-0.02, 0.33, 0.405], 0.004, CHR); put(fabL, KM, CY, -0.02, 0.335, 0.405, 0.028, 0.035, 0.028, 0xf2f0ea, PI / 2 - 0.2); put(pcl, KM, CY, 0.06, 0.12, 0.38, 0.008, 0.12, 0.008, CHR); }
    // the throne: a round black padded seat on a chrome tube and tripod
    {const x = 0, z = -0.05; tripod(x, z, 0.44, 0.2, 0.8); put(shineList(SHK.LEATHER, WEAR.cap), KM, CY, x, 0.49, z, 0.15, 0.085, 0.15, 0x161618); put(shineList(SHK.LEATHER, WEAR.rim), KM, DONUT, x, 0.49, z, 0.14, 0.14, 0.14, 0x161618, PI / 2);/* (2026-12-21, the owner: "microfacet shading on the leather highlights. (maybe the drum chair and office chairs)") the throne's leather: flatprobe.js */ put(pcl, KM, CY, x, 0.445, z, 0.12, 0.014, 0.12, CHR); }
    // the snare: 14"×5½", ten tube lugs, the strainer and its butt, on a basket stand; the sticks laid across it
    {const x = 0.27, z = 0.28, y = 0.6, H = 0.14, R = 0.178, SN = F(KM, x, y, z, -0.08, 0.3, 0.05); drum(SN, R, H, 10, 0.4, 0.62); flash('snare', SN, R * 0.95, H / 2 + 0.008);
      put(pcl, SN, rbox(0.025, 0.06, 0.03, 0.006), Math.sin(-0.35) * (R + 0.02), 0, Math.cos(-0.35) * (R + 0.02), 1, 1, 1, CHR, 0, -0.35); put(parts, SN, BX, Math.sin(-0.35) * (R + 0.034), 0.01, Math.cos(-0.35) * (R + 0.034), 0.01, 0.03, 0.008, BLK, 0, -0.35);
      put(pcl, SN, rbox(0.022, 0.035, 0.026, 0.006), Math.sin(PI - 0.35) * (R + 0.018), -0.02, Math.cos(PI - 0.35) * (R + 0.018), 1, 1, 1, CHR, 0, PI - 0.35);
      tripod(x, z, y - H / 2 - 0.05, 0.16, [0.4, 2.7, 4.8]);/* (legs clear of the hi-hat's and the pedal) */ for (let k = 0; k < 3; k++) { const b = k * TAU / 3 + 0.2, ex = x + Math.sin(b) * 0.14, ez = z + Math.cos(b) * 0.14; seg(pcl, KM, [x, y - H / 2 - 0.05, z], [ex, y - H / 2 - 0.004, ez], 0.005, CHR); put(parts, KM, SP, ex, y - H / 2 - 0.004, ez, 0.01, 0.008, 0.01, 0x1a1a1c); }
      for (const [dx, b] of [[-0.03, 0.25], [0.03, -0.12]]) { put(woodL, SN, CY, dx, H / 2 + 0.019, 0, 0.0075, 0.4, 0.0075, 0xe2c08a, PI / 2, b); put(woodL, SN, SP, dx + Math.sin(b) * 0.2, H / 2 + 0.019, Math.cos(b) * 0.2, 0.009, 0.009, 0.012, 0xecd2a0, 0, b); } }
    // the rack tom: 12"×8" over the kick, tilted at the throne, on the holder's L-arm
    {const R = 0.155, H = 0.2, RT = F(KM, 0.06, 0.8, 0.5, -0.4, 0.2, -0.12); drum(RT, R, H, 6, 1.1, 0.4); flash('tom1', RT, R * 0.95, H / 2 + 0.008);
      const b0 = [0, 2 * 0.255 + 0.06, 0.6], b1 = [0, 0.66, 0.6], b2 = loc(RT, 0, -0.02, R + 0.03); seg(pcl, KM, b0, b1, 0.0095, CHR); seg(pcl, KM, b1, b2, 0.0085, CHR); put(pcl, KM, SP, b1[0], b1[1], b1[2], 0.016, 0.016, 0.016, CHR);
      put(pcl, RT, rbox(0.04, 0.05, 0.03, 0.008), 0, -0.02, R + 0.02, 1, 1, 1, CHR); }
    // the floor toms: 14"×12" and 16"×14" on the drummer's right, each on three chrome legs with rubber feet
    for (const [x, z, R, H, n, rot] of [[-0.45, 0.32, 0.18, 0.31, 8, 2.1], [-0.7, -0.03, 0.205, 0.36, 8, 4.0]]) { const y = 0.6 - H / 2, FT = F(KM, x, y, z, 0, 0.4, 0); drum(FT, R, H, n, rot, 0.36); flash(x > -0.6 ? 'tom2' : 'tom3', FT, R * 0.95, H / 2 + 0.008);
      for (let k = 0; k < 3; k++) { const b = k * TAU / 3 + rot, p0 = [Math.sin(b) * (R + 0.03), H / 2 - 0.08, Math.cos(b) * (R + 0.03)], p1 = [Math.sin(b) * (R + 0.075), -y + 0.012, Math.cos(b) * (R + 0.075)];
        put(pcl, FT, rbox(0.03, 0.045, 0.03, 0.006), p0[0] - Math.sin(b) * 0.012, p0[1], p0[2] - Math.cos(b) * 0.012, 1, 1, 1, CHR, 0, b); seg(pcl, FT, p0, p1, 0.0065, CHR); put(parts, FT, SP, p1[0], p1[1], p1[2], 0.014, 0.012, 0.014, 0x1a1a1c); } }
    // the hi-hat: 14"s on its stand at the drummer's left, the pull rod and clutch, the footboard heel to the throne
    {const x = 0.47, z = 0.22, y = 0.86; tripod(x, z, y - 0.02, 0.19, [6.1, 1.6, 3.1]);/* (the pedal between two legs, the snare's side left open) */ seg(pcl, KM, [x, y - 0.02, z], [x, y + 0.075, z], 0.0028, CHR);
      cymbal(F(KM, x, y, z, 0, 0.5), 0.178, 0, true); cymbal(F(KM, x, y + 0.024, z, 0, 1.9), 0.178, 0.3, false, 'hat'); put(pcl, KM, CY, x, y + 0.065, z, 0.012, 0.02, 0.012, CHR);
      const yaw = Math.atan2(0 - x, -0.05 - z), HP = F(KM, x + Math.sin(yaw) * 0.19, 0.045, z + Math.cos(yaw) * 0.19, 0.17, yaw); put(parts, HP, rbox(0.08, 0.012, 0.25, 0.004), 0, 0, 0, 1, 1, 1, 0x2a2a2e); put(pcl, HP, BX, 0, 0.004, 0.1, 0.075, 0.004, 0.045, CHR);
      seg(parts, KM, loc(HP, 0, 0.01, -0.12), [x, 0.1, z], 0.004, 0x3a3a3e); }
    // the crash (18") over the rack tom's left, its boom stand back in the corner; the ride (20") over the floor toms on the right
    {const CM = F(KM, 0.3, 1.27, 0.72, -0.32, 0.6, 0.18); cymbal(CM, 0.23, 0.6, false, 'crash'); boom(0.3, 0.98, 1.05, CM);
      const RM = F(KM, -0.45, 1.06, 0.62, -0.24, -0.4, -0.16); cymbal(RM, 0.26, 2.2, false, 'ride'); boom(-0.82, 0.58, 0.86, RM); }
    // the sample pad: the black nine-pad slab on its own stand left of the hi-hat, tilted at the drummer; the pads ringed in red LEDs,
    // the lit screen, knobs and buttons along the edge nearest him
    {const x = 0.42, z = 0.6, y = 0.96, yaw = Math.atan2(-0.02 - x, -0.05 - z), PD = F(KM, x, y, z, 0.5, yaw); tripod(x, z, y - 0.07, 0.15, 2.2);
      put(parts, PD, rbox(0.36, 0.05, 0.28, 0.012), 0, 0, 0, 1, 1, 1, 0x1a1a1d); put(parts, PD, BX, 0, -0.04, 0, 0.12, 0.03, 0.1, BLK); seg(pcl, KM, [x, y - 0.07, z], loc(PD, 0, -0.05, 0), 0.008, CHR);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const px = -0.1 + c * 0.1, pz = -0.105 + r * 0.075; put(glw, PD, BX, px, 0.0255, pz, 0.094, 0.002, 0.07, 0xff2a36); put(parts, PD, rbox(0.088, 0.008, 0.064, 0.003), px, 0.028, pz, 1, 1, 1, 0x2c2c30); }
      put(glw, PD, BX, -0.06, 0.0262, 0.118, 0.08, 0.002, 0.022, 0x8ad0ff); for (let k = 0; k < 4; k++) put(parts, PD, CY, 0.04 + k * 0.03, 0.03, 0.118, 0.008, 0.01, 0.008, 0x3a3a40);
      for (let k = 0; k < 6; k++) put(parts, PD, BX, -0.14 + k * 0.016, 0.027, 0.12, 0.01, 0.004, 0.008, k === 2 ? 0xff5a30 : 0x4a4a50); }
    // merged, each with its texture
    const mergeUV = L => { const gs = L.map(p => { const q = p.g.index ? p.g.toNonIndexed() : p.g.clone(); q.applyMatrix4(p.m); if (p.uv) { const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * p.uv[0] + p.uv[2], u.getY(i) * p.uv[1] + p.uv[3]); } return q; });
      const n = gs.reduce((s, q) => s + q.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
      for (const q of gs) { P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3); U.set(q.attributes.uv.array, o * 2); o += q.attributes.position.count; }
      const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); r.computeBoundingSphere(); return r; };
    for (const [L, m] of [[SHL, shellM], [HDL, headM], [CYL, cymM]]) g.add(new THREE.Mesh(mergeUV(L), m));
    // colliders: one round the drums and the throne, small ones on the stands and the far floor tom
    // (the throne is a seat: X at the kit puts Miko on it; the rest stands too tall to hop onto from there)
    const kc = (lx, lz, hu, hv, top = 1.35) => { const [cu, cv] = at(tu, tv, a, lx, lz); col(cu, cv, hu, hv, top, -0.02, a); };
    kc(0, -0.05, 0.15, 0.15, 0.533); FURN.drums = { seat: at(tu, tv, a, 0, -0.05), y: 0.533, look: at(tu, tv, a, 0, 0.6), a, where: n => DR[n] && DR[n].at, hit: (n, v = 1) => { const d = DR[n]; if (d) { d.e = Math.max(d.e, v); d.t = 0; } } };
    FURN.anim.push(dt => { for (const k in DR) { const d = DR[k]; if (d.e <= 0) continue; d.t += dt; d.e = Math.max(0, d.e - dt * (d.cy ? 0.8 : 5)); if (d.e < 0.01) d.e = 0;
      if (d.cy) { const w = d.e * d.e * 0.15; d.cy.rotation.x = Math.sin(d.t * 17) * w; d.cy.rotation.z = Math.cos(d.t * 13) * w * 0.7; } else for (const m of d.fl) { m.visible = d.e > 0; m.material.opacity = d.e * 0.7; } } });
    kc(-0.06, 0.5, 0.52, 0.36); for (const [lx, lz, r] of [[-0.7, -0.03, 0.24], [0.47, 0.22, 0.14], [0.3, 0.98, 0.13], [-0.82, 0.58, 0.13], [0.42, 0.6, 0.12]]) kc(lx, lz, r, r); }
  // --- more fairy lights, as in the photos: wire swagging corner to corner under the ceiling, the bulbs every colour (the straight strands are world.js's)
  {const FC = [0xff4a6a, 0x4aff8a, 0x4a8aff, 0xffd04a, 0xff8aff, 0xfff4e0];
    for (const [u0, v0, u1, v1, sag] of [[7.25, 6.2, 10.42, 7.4, 0.32], [7.25, 7.6, 10.42, 8.9, 0.38], [7.3, 9.9, 10.4, 6.1, 0.3], [8.0, 9.92, 10.42, 9.2, 0.22]]) { let pp = null; const n = 44;
      for (let k = 0; k <= n; k++) { const t = k / n, p = [u0 + (u1 - u0) * t, 2.7 - sag * 4 * t * (1 - t), v0 + (v1 - v0) * t]; if (pp) rod(parts, pp[0], pp[1], pp[2], p[0], p[1], p[2], 0.003, 0x1a1a1a); pp = p;
        if (k > 0 && k < n) { const c = FC[(k * 7 + Math.round(u0 * 10)) % FC.length]; add(glw, SP, p[0], p[1] - 0.012, p[2], 0.013, 0.013, 0.013, c); halo(0.1, p[0], p[1] - 0.012, p[2], c); } } } }
  // --- the desks down the living-room wall, as in the photos: a rustic one (the gold laptop, a monitor on an arm, the mustard lamp, the sun
  // lamp at its end) and a black one (the big monitor with a song open in the DAW, keyboard, speakers); the black office chair and the white
  // gaming chair, both turned to the desks
  const office = (cu, cv, a, C, head) => { for (let k = 0; k < 5; k++) { const b = k * TAU / 5; rod(parts, cu, 0.07, cv, cu + Math.sin(b) * 0.27, 0.05, cv + Math.cos(b) * 0.27, 0.014, BLK); add(parts, SP, cu + Math.sin(b) * 0.27, 0.025, cv + Math.cos(b) * 0.27, 0.025, 0.025, 0.025, 0x2a2a2e); }
    add(parts, CY, cu, 0.26, cv, 0.025, 0.38, 0.025, CHR); const LS = shineList(SHK.LEATHER, WEAR.seat(0.48, 0.46)), LB = shineList(SHK.LEATHER, WEAR.back(0.44, 0.5)), LA = shineList(SHK.LEATHER, WEAR.arm);/* (2026-12-21, the owner: "microfacet shading on the leather highlights. (maybe the drum chair and office chairs)") the seat, back, headrest and arm pads: flatprobe.js */
    P(LS, rbox(0.48, 0.08, 0.46, 0.035), cu, cv, a, 0, 0.02, 0.48, 1, 1, 1, C); P(LB, rbox(0.44, 0.5, 0.07, 0.035), cu, cv, a, 0, -0.23, 0.8, 1, 1, 1, C, -0.1);
    if (head) { P(shineList(SHK.LEATHER, WEAR.edge(0.8)), rbox(0.28, 0.13, 0.07, 0.035), cu, cv, a, 0, -0.27, 1.17, 1, 1, 1, C, -0.1); P(parts, BX, cu, cv, a, 0, -0.27, 1.07, 0.04, 0.1, 0.02, 0xd8d8dc, -0.1); }
    P(parts, BX, cu, cv, a, 0, -0.21, 0.56, 0.06, 0.12, 0.03, BLK); for (const e of [-1, 1]) { P(LA, BX, cu, cv, a, e * 0.25, 0, 0.66, 0.04, 0.025, 0.26, head ? 0xe8e8ea : BLK); P(parts, BX, cu, cv, a, e * 0.25, -0.02, 0.58, 0.02, 0.16, 0.02, BLK); } col(cu, cv, 0.26, 0.26, 0.52); };/* (a seat: X at a desk sits Miko on it, flatpc.js) */
  const desk = (v0, v1, top) => { const u0 = 7.21, u1 = 7.86, uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; add(woodL, rbox(u1 - u0, 0.035, v1 - v0, 0.01), uc, 0.745, vc, 1, 1, 1, top);
    for (const e of [-1, 1]) { for (const b of [-1, 1]) add(parts, BX, uc + b * ((u1 - u0) / 2 - 0.03), 0.365, vc + e * ((v1 - v0) / 2 - 0.03), 0.035, 0.73, 0.035, BLK); add(parts, BX, uc, 0.06, vc + e * ((v1 - v0) / 2 - 0.03), u1 - u0 - 0.06, 0.03, 0.035, BLK); }
    add(parts, BX, 7.24, 0.68, vc, 0.025, 0.08, v1 - v0 - 0.06, BLK); col(uc, vc, (u1 - u0) / 2, (v1 - v0) / 2, 1.05); };
  desk(7.05, 8.35, 0x7a4e2e); desk(8.4, 9.5, 0x1e1e22);
  {const Y = 0.7625;
    // desk A: the gold laptop open, a monitor on an arm clamped to the back edge, a water glass, the white box under it, a pothos at the end
    {const u = 7.55, v = 7.62, th = 0.25; add(parts, rbox(0.24, 0.014, 0.32, 0.004), u, Y + 0.008, v, 1, 1, 1, 0xd8c070); add(parts, BX, u - 0.01, Y + 0.016, v, 0.09, 0.002, 0.26, 0x2a2a2e);
      add(parts, rbox(0.008, 0.21, 0.32, 0.003), u - 0.12 - Math.sin(th) * 0.105, Y + 0.015 + Math.cos(th) * 0.105, v, 1, 1, 1, 0xd8c070, 0, 0, th); add(lit, BX, u - 0.115 - Math.sin(th) * 0.105, Y + 0.016 + Math.cos(th) * 0.105, v, 0.002, 0.18, 0.29, 0xa0d0f0, 0, 0, th); }
    add(parts, rbox(0.025, 0.33, 0.56, 0.006), 7.28, 1.12, 7.85, 1, 1, 1, BLK); add(lit, BX, 7.294, 1.12, 7.85, 0.002, 0.3, 0.53, 0x30405a); rod(parts, 7.25, Y, 8.22, 7.25, 1.05, 8.22, 0.012, BLK); rod(parts, 7.25, 1.05, 8.22, 7.26, 1.1, 8.0, 0.012, BLK);
    add(parts, CY, 7.68, Y + 0.05, 8.1, 0.032, 0.1, 0.032, 0xc8d8e0);
    add(parts, rbox(0.42, 0.3, 0.45, 0.012), 7.48, 0.17, 7.95, 1, 1, 1, 0xf0f0ee);
    pothos(7.3, Y, 7.13, 0.065, 0.1, TERRA, [[PI, 0.05, 0.06, 0.5], [PI - 0.45, 0.06, 0.05, 0.35], [PI / 2, 0.3, 0.05, 0.35], [PI / 2 + 0.4, 0.22, 0.04, 0.0], [-0.3, 0.14, 0.02, 0.0]], 8);
    // the mustard desk lamp, leaning out over desk A (its light)
    {const bu = 7.3, bv = 8.24; add(parts, CY, bu, Y + 0.011, bv, 0.07, 0.022, 0.07, 0xe0a830); rod(parts, bu, Y + 0.02, bv, 7.34, 1.12, 8.18, 0.01, 0xe0a830); rod(parts, 7.34, 1.12, 8.18, 7.5, 1.1, 8.05, 0.01, 0xe0a830); add(parts, SP, 7.34, 1.12, 8.18, 0.018, 0.018, 0.018, 0x2a2a2e);
      add(dbl, CONE, 7.51, 1.04, 8.04, 0.085, 0.11, 0.085, 0xe0a830); add(lit, SP, 7.51, 1.0, 8.04, 0.03, 0.025, 0.03, 0xfff0c8); lamp(7.51, 0.96, 8.04, 0xffb060, 0.7, 2.8); }
    // desk B: the big monitor (a song open in the DAW), keyboard and mouse, the two speakers, headphones on one, a pothos at the window end
    add(parts, BX, 7.32, Y + 0.006, 8.95, 0.18, 0.012, 0.24, 0x2a2a2e); add(parts, BX, 7.3, 0.88, 8.95, 0.03, 0.22, 0.05, 0x2a2a2e); add(parts, rbox(0.025, 0.35, 0.6, 0.006), 7.28, 1.1, 8.95, 1, 1, 1, BLK);
    {const c = document.createElement('canvas'); c.width = 256; c.height = 144; const q = c.getContext('2d'); q.fillStyle = '#1c1f26'; q.fillRect(0, 0, 256, 144); q.fillStyle = '#2a2e38'; q.fillRect(0, 0, 256, 12); q.fillRect(0, 12, 40, 132);
      const cols = ['#f0a0b8', '#5ac8c0', '#f2c628', '#8a9af0', '#e8784a', '#7ac860']; for (let r = 0; r < 6; r++) { q.fillStyle = cols[r]; q.fillRect(4, 18 + r * 20, 30, 14); for (let x = 44; x < 250;) { const w = 16 + rn() * 46; if (rn() < 0.75) { q.globalAlpha = 0.85; q.fillRect(x, 18 + r * 20, w - 3, 16); q.globalAlpha = 0.5; q.fillStyle = '#000'; for (let k = 0; k < 6; k++) q.fillRect(x + 2 + rn() * (w - 8), 22 + r * 20 + rn() * 8, 3, 2); q.fillStyle = cols[r]; q.globalAlpha = 1; } x += w; } }
      q.fillStyle = '#fff'; q.fillRect(150, 12, 1.5, 132);/* the playhead */ const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.31), new THREE.MeshBasicMaterial({ map: t, color: 0xb8b8b8 })); m.position.set(7.2935, FY + 1.1, 8.95); m.rotation.y = PI / 2; g.add(m); }
    add(parts, rbox(0.14, 0.018, 0.42, 0.005), 7.6, Y + 0.009, 8.95, 1, 1, 1, 0xe8e8ea); for (let r = 0; r < 4; r++) add(parts, BX, 7.65 - r * 0.03, Y + 0.019, 8.95, 0.022, 0.003, 0.38, 0xc8c8cc); add(parts, SP, 7.62, Y + 0.009, 9.25, 0.034, 0.014, 0.022, 0xe8e8ea);
    for (const sv of [8.58, 9.3]) { add(woodL, rbox(0.15, 0.22, 0.13, 0.01), 7.3, 0.87, sv, 1, 1, 1, 0x2a2420); add(parts, CY, 7.376, 0.84, sv, 0.04, 0.004, 0.04, 0x3a3a3e, 0, 0, PI / 2); add(parts, CY, 7.376, 0.93, sv, 0.018, 0.004, 0.018, 0x3a3a3e, 0, 0, PI / 2); }
    add(parts, TO_(), 7.3, 1.04, 9.3, 0.07, 0.07, 0.12, BLK, PI / 2); for (const e of [-1, 1]) add(fabL, rbox(0.03, 0.06, 0.06, 0.02), 7.3, 0.99, 9.3 + e * 0.07, 1, 1, 1, BLK);
    pothos(7.33, Y, 9.43, 0.06, 0.09, 0xe8e4d8, [[PI / 2, 0.36, 0.05, 0.42], [PI / 2 + 0.4, 0.3, 0.05, 0.3], [0, 0.04, 0.05, 0.62], [0.4, 0.05, 0.06, 0.4]], 7, 0.055);
    office(8.18, 7.65, -PI / 2, 0x26282c, false); office(8.18, 8.95, -PI / 2, 0xeeeef0, true); }
  // --- the oak shelf over desk A: books, a record, two pothos spilling down either side of the monitor
  {add(woodL, rbox(0.21, 0.03, 1.1, 0.008), 7.32, 1.5, 7.75, 1, 1, 1, OAK); for (const sv of [7.3, 8.2]) add(parts, BX, 7.23, 1.45, sv, 0.02, 0.1, 0.02, BLK);
    for (let k = 0; k < 6; k++) { const h = 0.2 - ((k * 3) % 4) * 0.02; add(parts, BX, 7.32, 1.515 + h / 2, 7.55 + k * 0.035, 0.16, h, 0.028, [0xc84a3a, 0xe8d8b0, 0x2a4a6a, 0x3a6a3a, 0xd8a040, 0x5a3a5a][k], 0, k === 5 ? -0.3 : 0); }
    add(parts, BX, 7.23, 1.66, 7.95, 0.012, 0.3, 0.3, 0xf2c628); add(parts, CY, 7.238, 1.66, 7.95, 0.06, 0.004, 0.06, 0x1a1a1a, 0, 0, PI / 2);
    pothos(7.33, 1.515, 7.32, 0.065, 0.1, 0x2a2a2e, [[PI / 2, 0.08, 0.06, 0.55], [PI / 2 - 0.6, 0.06, 0.05, 0.42], [PI, 0.08, 0.05, 0.6], [PI / 2 + 0.5, 0.07, 0.05, 0.3]], 8);
    pothos(7.33, 1.515, 8.18, 0.065, 0.1, TERRA, [[PI / 2, 0.08, 0.06, 0.45], [PI / 2 + 0.6, 0.06, 0.05, 0.38], [0, 0.12, 0.05, 0.62], [PI / 2 - 0.4, 0.06, 0.05, 0.26]], 8); }
  // --- the low cube shelf in the window corner: the pink piggy bank and the white globe lamp in its top row, plants on top
  {const u0 = 7.22, u1 = 7.92, v0 = 9.6, v1 = 9.94, uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, H = 0.92, SC = 0xb88a58, SC2 = 0xa47a4a;
    for (const y of [0.04, H / 2, H]) add(woodL, BX, uc, y, vc, u1 - u0, 0.025, v1 - v0, SC); for (const u of [u0 + 0.012, uc, u1 - 0.012]) add(woodL, BX, u, H / 2 + 0.02, vc, 0.025, H - 0.02, v1 - v0, SC2); add(woodL, BX, uc, H / 2 + 0.02, v1 - 0.006, u1 - u0, H - 0.02, 0.012, SC2);
    {const pu = 7.4, py = H / 2 + 0.013, pv = vc - 0.02, PK = 0xf4a4b8; add(parts, SP, pu, py + 0.09, pv, 0.075, 0.068, 0.095, PK); add(parts, CY, pu, py + 0.09, pv - 0.095, 0.03, 0.02, 0.026, 0xf08ca4, 0, PI / 2); for (const e of [-1, 1]) { add(parts, SP, pu + e * 0.012, py + 0.092, pv - 0.106, 0.005, 0.007, 0.003, 0x8a4a5a); add(parts, PYR, pu + e * 0.04, py + 0.16, pv - 0.05, 0.02, 0.03, 0.012, PK); for (const b of [-1, 1]) add(parts, CY, pu + e * 0.04, py + 0.02, pv + b * 0.05, 0.016, 0.04, 0.016, PK); add(parts, SP, pu + e * 0.035, py + 0.115, pv - 0.08, 0.008, 0.008, 0.006, 0x1a1a1a); } add(parts, BX, pu, py + 0.158, pv, 0.03, 0.002, 0.004, 0x5a2a3a);/* the coin slot */ }
    add(woodL, CY, 7.74, H / 2 + 0.03, vc, 0.06, 0.03, 0.06, OAK); add(glw, SP, 7.74, H / 2 + 0.13, vc, 0.085, 0.085, 0.085, 0xfff6ea);
    pothos(7.4, H + 0.013, vc - 0.02, 0.07, 0.1, 0xf2eee6, [[PI, 0.1, 0.06, 0.5], [PI / 2, 0.15, 0.05, 0.4], [PI + 0.6, 0.08, 0.05, 0.3]], 8); pothos(7.78, H + 0.013, vc, 0.06, 0.12, TERRA, [[PI, 0.08, 0.05, 0.35], [PI / 2 + 0.3, 0.12, 0.05, 0.6]], 7);
    col(uc, vc, (u1 - u0) / 2, (v1 - v0) / 2, 1.05); }
  // --- two pothos hanging from the ceiling: over desk A and in front of the window
  hanger(7.62, 2.05, 7.75, [[0, 0, 0.1, 0.55], [1.2, 0, 0.12, 0.4], [2.4, 0, 0.1, 0.62], [3.6, 0, 0.12, 0.35], [4.8, 0, 0.1, 0.5], [5.8, 0, 0.12, 0.42]]);
  hanger(8.75, 2.05, 9.55, [[0.3, 0, 0.1, 0.48], [1.5, 0, 0.12, 0.62], [2.7, 0, 0.1, 0.4], [3.9, 0, 0.12, 0.55], [5.1, 0, 0.1, 0.36]]);
  // --- on the floor: a big one climbing a moss pole by the window beside the drums, a bushy one on a little stand by the hall
  {const u = 9.3, v = 9.77; pothos(u, 0, v, 0.15, 0.3, 0x2a2a2e, [[PI, 0.02, 0.1, 0.28], [-PI / 2 - 0.3, 0.02, 0.1, 0.25], [PI / 2 + 0.6, 0.02, 0.12, 0.27]], 10, 0.08);
    rod(parts, u, 0.28, v, u + 0.02, 1.55, v - 0.02, 0.022, 0x7a5a3a); for (let k = 0; k < 26; k++) { const t = k / 26, y = 0.4 + t * 1.15, a = k * 2.1; leaf(u + Math.sin(a) * 0.04, y, v + Math.cos(a) * 0.04, 0.09 * (1.1 - t * 0.4), a, 0.15 + rn() * 0.4, GC[k % GC.length], Math.sin(k) * 0.3); }
    col(u, v, 0.16, 0.16, 1.05); }
  {const u = 8.45, v = 6.12; for (let k = 0; k < 3; k++) { const b = k * TAU / 3 + 0.4; rod(woodL, u + Math.sin(b) * 0.14, 0, v + Math.cos(b) * 0.14, u + Math.sin(b) * 0.1, 0.33, v + Math.cos(b) * 0.1, 0.013, OAK2); } add(woodL, CY, u, 0.34, v, 0.15, 0.025, 0.15, OAK);
    pothos(u, 0.355, v, 0.11, 0.16, 0x8aa88a, [[PI / 2, 0.02, 0.1, 0.45], [PI / 2 + 0.7, 0.02, 0.1, 0.5], [PI / 2 - 0.6, 0.02, 0.1, 0.38], [-PI / 2, 0.02, 0.08, 0.3], [0.1, 0.02, 0.1, 0.48]], 10, 0.07);
    col(u, v, 0.17, 0.17, 1.05); }
  // --- the sun lamp: moved to the floor behind the drums, its sun up on the corner (2026-12-06, the owner): flatglow.js

  // ================= the fridge door: the owner's own photo of it (assets/home, private) — the magnets, polaroids, tickets and drawings
  if (hasMedia('assets/home/fridge_front.jpg')) {const t = new THREE.TextureLoader().load('assets/home/fridge_front.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.24), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3 })); m.position.set(4.655, FY + 1.4, 2.297); g.add(m); }

  // ================= BALCONY: u 0.14–3.37 (its solid end wall → the living room's door), v 8.57–10.1 (the bedroom window → the glass rail)
  // The red gas grill against the far end, a little folding table and two folding chairs (a candle, an ashtray and a little plant on it),
  // rail planters hung on the outside of the glass rail, festoon lights under the ceiling, LED balls wrapped round the rail and sagging off it
  {const T = 0xa8784a, T2 = 0x8e623a;
    // the BBQ: a red three-burner gas grill, its front to the balcony (+u): a red rounded lid with a silver handle across it and a round
    // thermometer on top, a brushed steel control panel (three round knobs and the igniter), grey fold-out side shelves with little hooks at
    // their ends, a red cabinet between brushed steel corner posts, on a square red base with four casters. No name on it.
    {const u = 0.5, v = 9.25, RD = 0xc8141c, RD2 = 0x8e0c12, ST = 0xc2c6cb, ST2 = 0x8c9096, GR = 0xa4a7ad, K = 0x161618, HALF = new THREE.CylinderGeometry(1, 1, 1, 30, 1, false, -PI / 2, PI);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { add(parts, CY, u + a * 0.19, 0.03, v + b * 0.21, 0.03, 0.022, 0.03, K, 0, 0, PI / 2); add(parts, BX, u + a * 0.19, 0.062, v + b * 0.21, 0.028, 0.03, 0.03, ST2); }/* the casters */
      add(pcl, rbox(0.5, 0.07, 0.54, 0.02), u, 0.11, v, 1, 1, 1, RD);/* the square base */
      add(pcl, BX, u, 0.45, v, 0.3, 0.62, 0.3, RD); add(pcl, BX, u + 0.152, 0.45, v, 0.006, 0.56, 0.22, RD2);/* the cabinet, its door's seam */
      for (const a of [-1, 1]) for (const b of [-1, 1]) add(parts, rbox(0.075, 0.64, 0.1, 0.035), u + a * 0.15, 0.46, v + b * 0.165, 1, 1, 1, ST);/* brushed steel corner posts */
      add(parts, BX, u, 0.82, v, 0.44, 0.15, 0.64, GR);/* the firebox */
      add(parts, rbox(0.04, 0.15, 0.66, 0.015), u + 0.235, 0.825, v, 1, 1, 1, ST, 0, 0, 0.2);/* the control panel, sloped back a little */
      for (const dv of [-0.19, 0, 0.19]) { add(parts, CY, u + 0.255, 0.825, v + dv, 0.042, 0.008, 0.042, ST2, 0, 0, PI / 2 + 0.2); add(parts, CY, u + 0.27, 0.828, v + dv, 0.03, 0.03, 0.03, CHR, 0, 0, PI / 2 + 0.2); add(parts, BX, u + 0.287, 0.83, v + dv, 0.004, 0.032, 0.007, K, 0, 0, 0.2); }/* the knobs */
      add(parts, CY, u + 0.262, 0.815, v + 0.285, 0.013, 0.02, 0.013, K, 0, 0, PI / 2 + 0.2);/* the igniter */
      add(pcl, HALF, u, 0.895, v, 0.24, 0.6, 0.17, RD, 0, -PI / 2); for (const e of [-1, 1]) add(parts, HALF, u, 0.895, v + e * 0.303, 0.246, 0.014, 0.176, GR, 0, -PI / 2);/* the lid, its grey ends */
      add(pcl, BX, u + 0.24, 0.9, v, 0.012, 0.018, 0.6, RD2);/* its lip */
      rod(parts, u + 0.3, 0.985, v - 0.235, u + 0.3, 0.985, v + 0.235, 0.012, CHR); for (const e of [-1, 1]) rod(parts, u + 0.19, 0.99, v + e * 0.215, u + 0.3, 0.985, v + e * 0.215, 0.009, CHR);/* the handle */
      add(parts, CY, u + 0.07, 1.058, v, 0.036, 0.012, 0.036, CHR, 0, 0, -0.32); add(parts, CY, u + 0.072, 1.063, v, 0.027, 0.006, 0.027, 0xe8e6de, 0, 0, -0.32); add(parts, BX, u + 0.074, 1.068, v + 0.006, 0.003, 0.002, 0.018, K, 0, 0.5);/* the thermometer */
      for (const e of [-1, 1]) { const sv = v + e * 0.47; add(parts, rbox(0.4, 0.034, 0.3, 0.012), u + 0.02, 0.86, sv, 1, 1, 1, 0xa2a6ac); add(parts, BX, u + 0.02, 0.835, sv - e * 0.13, 0.36, 0.02, 0.02, ST2);/* the shelves */
        rod(parts, u - 0.12, 0.83, sv + e * 0.16, u + 0.16, 0.83, sv + e * 0.16, 0.006, CHR);/* the hook bar at the end */
        for (const k of [-1, 0, 1]) { const hu = u + 0.02 + k * 0.09; add(parts, TO_(), hu, 0.79, sv + e * 0.17, 0.022, 0.024, 0.06, CHR, PI / 2); add(parts, CY, hu, 0.816, sv + e * 0.165, 0.003, 0.03, 0.003, CHR); } }/* the hooks */
      col(u, v, 0.26, 0.64, 1.07); }
    // the folding table: slatted teak top on crossed legs; a candle in a glass, an ashtray with a stub in it, a little succulent
    {const u = 1.6, v = 9.05, Y = 0.72;
      for (let k = 0; k < 6; k++) add(woodL, BX, u, Y, v - 0.25 + k * 0.1, 0.6, 0.022, 0.085, T); for (const e of [-1, 1]) add(woodL, BX, u + e * 0.27, Y - 0.03, v, 0.03, 0.035, 0.56, T2);
      for (const e of [-1, 1]) { rod(woodL, u + e * 0.25, 0, v - 0.24, u + e * 0.25, Y - 0.03, v + 0.24, 0.016, T2); rod(woodL, u + e * 0.25, 0, v + 0.24, u + e * 0.25, Y - 0.03, v - 0.24, 0.016, T2); }
      add(woodL, CY, u, 0.36, v, 0.012, 0.5, 0.012, T2, 0, 0, PI / 2);
      add(parts, CY, u + 0.1, Y + 0.05, v - 0.12, 0.035, 0.07, 0.035, 0xf2ead6); add(dbl, CY, u + 0.1, Y + 0.06, v - 0.12, 0.042, 0.1, 0.042, 0xd8b890); add(glw, SP, u + 0.1, Y + 0.105, v - 0.12, 0.009, 0.02, 0.009, 0xffc060);
      add(parts, CY, u - 0.12, Y + 0.024, v + 0.12, 0.06, 0.025, 0.06, 0x2e3438); add(parts, CY, u - 0.12, Y + 0.036, v + 0.12, 0.048, 0.003, 0.048, 0x6a6a6a); add(parts, CY, u - 0.09, Y + 0.043, v + 0.12, 0.005, 0.05, 0.005, 0xece4d4, 0.3, 0, 1.35); add(parts, CY, u - 0.067, Y + 0.045, v + 0.115, 0.0055, 0.012, 0.0055, 0xd88a40, 0.3, 0, 1.35);
      add(parts, POT, u - 0.12, Y + 0.05, v - 0.12, 0.05, 0.08, 0.05, TERRA); add(parts, CY, u - 0.12, Y + 0.088, v - 0.12, 0.045, 0.008, 0.045, 0x3a2a1e);
      for (let k = 0; k < 11; k++) { const yaw = k * 2.4, p = k < 5 ? 0.9 : 0.5; LV.push(mat(u - 0.12 + Math.sin(yaw) * 0.012, FY + Y + 0.095, v - 0.12 + Math.cos(yaw) * 0.012, -p, yaw, 0, 0.03, 0.055, 1), k % 2 ? 0x7aa88a : 0x6a9a7a); }
      col(u, v, 0.31, 0.31, 1.05);
      // the radio at its corner (2026-12-01, the owner): a little walnut set, cream face, a cloth grille with brass bars, two ivory knobs, a
      // leather strap and a chrome aerial; the dial is its own small glass, dark off, lit in the station's colour on (homevibe.js: R by the chair)
      {const ru = u + 0.14, rv = v + 0.12, ry = Y + 0.011, H = 0.1, fu = ru + 0.0435;/* its face to the chair */
        add(woodL, rbox(0.085, H, 0.17, 0.012), ru, ry + H / 2, rv, 1, 1, 1, WAL); add(parts, BX, fu, ry + 0.052, rv, 0.003, 0.074, 0.152, 0xe6d9bc);
        add(fabL, BX, fu + 0.002, ry + 0.052, rv - 0.04, 0.003, 0.058, 0.06, 0x3a2c22); for (let k = 0; k < 5; k++) add(parts, BX, fu + 0.004, ry + 0.031 + k * 0.0105, rv - 0.04, 0.002, 0.0028, 0.06, BRASS);/* the grille */
        add(parts, BX, fu + 0.002, ry + 0.066, rv + 0.038, 0.003, 0.034, 0.064, 0x4a3a2a);/* the dial's bezel */ add(parts, BX, fu + 0.0045, ry + 0.066, rv + 0.03, 0.002, 0.026, 0.0024, 0xa8321f);/* its needle */
        for (const dv of [0.018, 0.058]) add(parts, CY, fu + 0.008, ry + 0.027, rv + dv, 0.011, 0.012, 0.011, 0xeee2c4, 0, 0, PI / 2);/* the knobs */
        for (const [a0, a1] of [[[0, H, -0.065], [0, H + 0.032, -0.05]], [[0, H + 0.032, -0.05], [0, H + 0.032, 0.05]], [[0, H + 0.032, 0.05], [0, H, 0.065]]]) rod(parts, ru + a0[0], ry + a0[1], rv + a0[2], ru + a1[0], ry + a1[1], rv + a1[2], 0.0055, 0x2a1a10);/* the strap */
        rod(parts, ru - 0.025, ry + H, rv + 0.07, ru - 0.06, ry + H + 0.19, rv + 0.1, 0.0022, CHR); add(parts, SP, ru - 0.06, ry + H + 0.19, rv + 0.1, 0.005, 0.005, 0.005, CHR);/* the aerial */
        const dm = new THREE.MeshBasicMaterial({ color: 0x2a2218, toneMapped: false }), dl = new THREE.Mesh(BX, dm); dl.position.set(fu + 0.0038, FY + ry + 0.066, rv + 0.038); dl.scale.set(0.002, 0.026, 0.056); g.add(dl);
        FURN.radio = { dial: dm, u: fu + 0.02, y: ry + 0.066, v: rv + 0.038, on: -1 }; } }
    // the folding chairs: teak slats, the crossed side frames, facing each other across the table
    const fold = (cu, cv, a, seat) => { const Rl = (lx0, y0, lz0, lx1, y1, lz1, r) => { const [u0, v0] = at(cu, cv, a, lx0, lz0), [u1, v1] = at(cu, cv, a, lx1, lz1); rod(woodL, u0, y0, v0, u1, y1, v1, r, T2); };
      for (const e of [-1, 1]) { Rl(e * 0.2, 0, 0.2, e * 0.2, 0.9, -0.2, 0.014); Rl(e * 0.17, 0, -0.2, e * 0.17, 0.44, 0.16, 0.013); }
      for (let k = 0; k < 4; k++) P(woodL, BX, cu, cv, a, 0, -0.14 + k * 0.09, 0.45, 0.38, 0.02, 0.075, T);
      for (const [lz, y] of [[-0.11, 0.7], [-0.165, 0.82]]) P(woodL, BX, cu, cv, a, 0, lz, y, 0.42, 0.075, 0.018, T, -0.42);
      if (seat) { col(cu, cv, 0.22, 0.22, 0.46, -0.02, a); const [bu, bv] = at(cu, cv, a, 0, -0.19); col(bu, bv, 0.21, 0.035, 0.92, 0.46, a); } else col(cu, cv, 0.22, 0.22, 1.05, -0.02, a); };
    fold(1.05, 9.05, PI / 2); fold(2.15, 9.05, -PI / 2, true);/* (the one by the door is a seat: X at the table sits Miko on it, homevibe.js) */
    FURN.vibe = { seat: [2.15, 9.05], y: 0.46, table: [1.6, 9.05] };
    // the rail planters, hung on the OUTSIDE of the glass rail on black hooks over its top rail (the owner's reference photo): two long troughs
    // and a round hanging pot, black, tomato vines spilling out over their fronts with the fruit on them, chives, basil and pink begonias in
    // the middle trough. (Their own seeded randoms: the flat's rn() sequence is stepped past them, so nothing after them changes.)
    {let sq = 4321; const rq = () => (sq = (sq * 16807) % 2147483647) / 2147483647, PB = 0x1c1f22, SOIL = 0x2e2018, STEM = 0x46682a, HK = 0x141416, TOM = [0xd8301c, 0xe2401e, 0xc8261a, 0xe8822a, 0xd8301c, 0x9ab846];
      const VG = [0x3e6e2a, 0x4a7e32, 0x557f2e, 0x2f5e22, 0x5a8a36], RV = 10.165, TOP = 1.0;
      const hook = u => { rod(parts, u, TOP - 0.05, RV - 0.008, u, 1.1, RV - 0.008, 0.0045, HK); rod(parts, u, 1.1, RV - 0.008, u, 1.1, 10.088, 0.0045, HK); rod(parts, u, 1.1, 10.088, u, 1.045, 10.088, 0.0045, HK); };/* up the outside of the glass, over the top rail, a little way down the inside */
      const fruit = (u, y, v, n) => { for (let k = 0; k < n; k++) { const a = k * 2.3 + rq(), r = 0.014 + 0.006 * rq(), fu = u + Math.cos(a) * 0.02, fv = v + Math.sin(a) * 0.02, fy = y - 0.02 - k * 0.012;
        rod(parts, u, y, v, fu, fy + r, fv, 0.0025, STEM); add(pcl, SP, fu, fy, fv, r, r * 0.92, r, TOM[(k + (u * 97 | 0)) % TOM.length]); add(parts, CY, fu, fy + r * 0.95, fv, 0.006, 0.004, 0.006, 0x3a6a2a); } };
      const vine = (u, v, len, side) => { let pu = u, py = TOP + 0.03, pv = v; const du = side * (0.04 + 0.06 * rq()), n = 7 + (len * 10 | 0);/* out over the lip and down the front, swaying */
        for (let k = 1; k <= n; k++) { const t = k / n, nu = u + du * t + Math.sin(t * 5 + u * 9) * 0.02, ny = TOP + 0.05 - len * Math.pow(t, 1.3) + 0.04 * Math.sin(t * 3), nv = v + 0.06 + 0.07 * Math.sin(Math.min(1, t * 2.2) * PI / 2) + 0.02 * t;
          rod(parts, pu, py, pv, nu, ny, nv, 0.0038, STEM); pu = nu; py = ny; pv = nv;
          if (k % 2 === 0 || rq() < 0.4) leaf(nu + (rq() - 0.5) * 0.03, ny, nv + 0.01, 0.045 + 0.02 * rq(), rq() * TAU, 0.6 + rq() * 0.7, VG[k % 5], (rq() - 0.5) * 0.8);
          if (k > 2 && k % 4 === 1 && rq() < 0.7) fruit(nu, ny, nv + 0.012, 2 + (rq() * 2 | 0)); } };
      const bush = (u0, u1, v, n) => { for (let k = 0; k < n; k++) { const u = u0 + (u1 - u0) * rq(), y = TOP + 0.02 + 0.2 * rq() * rq() + 0.04, vv = v + (rq() - 0.5) * 0.1; leaf(u, y, vv, 0.05 + 0.025 * rq(), rq() * TAU, 0.3 + rq() * 0.6, VG[k % 5], (rq() - 0.5) * 0.6); if (k % 6 === 0) rod(parts, u, TOP, vv, u + (rq() - 0.5) * 0.04, y, vv, 0.0035, STEM); } };
      const trough = (u0, u1, kind) => { const cu = (u0 + u1) / 2, L = u1 - u0, D = 0.17, H = 0.16, cv = RV + D / 2;
        add(pcl, rbox(L, H, D, 0.02), cu, TOP - H / 2, cv, 1, 1, 1, PB); add(pcl, BX, cu, TOP - 0.004, cv + 0.004, L + 0.02, 0.014, D + 0.028, PB); add(parts, BX, cu, TOP - 0.09, cv + D / 2 + 0.002, L - 0.07, 0.07, 0.004, 0x2a2e33);/* the trough, its lip, the front's panel */
        add(parts, BX, cu, TOP - 0.008, cv, L - 0.03, 0.01, D - 0.03, SOIL); for (const f of [-0.3, 0.3]) hook(cu + f * L);
        if (kind === 'tom') { bush(u0 + 0.03, u1 - 0.03, cv, (L * 70) | 0); for (let k = 0; k < Math.round(L / 0.11); k++) vine(u0 + 0.05 + k * 0.11, cv, 0.25 + 0.3 * rq(), rq() < 0.5 ? -1 : 1); for (const e of [-1, 1]) vine(e < 0 ? u0 + 0.02 : u1 - 0.02, cv - 0.03, 0.3, e); }
        else {/* chives at one end, basil in the middle, begonias at the other */
          for (let k = 0; k < 46; k++) { const u = u0 + 0.04 + 0.14 * rq(), vv = cv + (rq() - 0.5) * 0.11, h = 0.14 + 0.12 * rq(), lu = (rq() - 0.5) * 0.08, lv = 0.03 + (rq() - 0.2) * 0.06; rod(parts, u, TOP, vv, u + lu, TOP + h, vv + lv, 0.0026, k % 3 ? 0x4e8a34 : 0x5e9a3c); }
          for (let k = 0; k < 7; k++) { const u = u0 + 0.06 + 0.1 * rq(), vv = cv + (rq() - 0.5) * 0.08, h = 0.2 + 0.06 * rq(); rod(parts, u, TOP, vv, u, TOP + h, vv, 0.0022, 0x6a8a3a); add(pcl, SP, u, TOP + h + 0.008, vv, 0.011, 0.011, 0.011, 0xb07ac8); }/* chive flowers */
          for (let k = 0; k < 26; k++) { const u = u0 + 0.22 + 0.14 * rq(), vv = cv + (rq() - 0.5) * 0.1, y = TOP + 0.03 + 0.12 * rq(); leaf(u, y, vv, 0.035 + 0.015 * rq(), rq() * TAU, 0.2 + rq() * 0.5, k % 2 ? 0x5aa83a : 0x4e9a32, 0); }/* basil */
          for (let k = 0; k < 22; k++) { const u = u1 - 0.04 - 0.16 * rq(), vv = cv + (rq() - 0.5) * 0.11, y = TOP + 0.03 + 0.08 * rq(); leaf(u, y, vv, 0.045 + 0.015 * rq(), rq() * TAU, 0.2 + rq() * 0.5, k % 2 ? 0x2f5e22 : 0x3e6e2a, 0); }
          for (let k = 0; k < 15; k++) { const u = u1 - 0.04 - 0.16 * rq(), vv = cv + (rq() - 0.5) * 0.11, y = TOP + 0.1 + 0.06 * rq(); for (let f = 0; f < 4; f++) add(pcl, SP, u + Math.cos(f * 1.6) * 0.011, y + (f & 1) * 0.006, vv + Math.sin(f * 1.6) * 0.011, 0.011, 0.007, 0.011, f === 3 ? 0xf0f0e8 : [0xe85a8a, 0xf06a98, 0xd84a78][k % 3]); }/* begonias */
          vine(u1 - 0.06, cv, 0.18, 1); } };
      const pot = (u) => { const r = 0.125, h = 0.21, cv = RV + r + 0.004; add(pcl, POT, u, TOP - h / 2, cv, r, h, r, PB); add(pcl, CY, u, TOP - 0.006, cv, r * 1.07, 0.02, r * 1.07, PB); add(parts, CY, u, TOP - 0.012, cv, r * 0.95, 0.01, r * 0.95, SOIL);
        for (const f of [-1, 1]) hook(u + f * 0.055); bush(u - 0.08, u + 0.08, cv, 30); for (let k = 0; k < 5; k++) vine(u - 0.08 + k * 0.04, cv + 0.02, 0.3 + 0.25 * rq(), k < 2 ? -1 : 1); };
      trough(0.34, 0.92, 'tom'); pot(1.17); trough(1.44, 2.02, 'herb'); trough(2.2, 2.74, 'tom');
      for (let k = 0; k < 362; k++) rn(); }
    // festoon lights under the ceiling: three swags across the balcony, warm bulbs hanging off the wire
    for (const [v0, v1] of [[8.75, 8.8], [9.35, 9.4], [9.95, 9.9]]) { let pp = null; const u0 = 0.2, u1 = 3.3, n = 14;
      for (let k = 0; k <= n; k++) { const t = k / n, p = [u0 + (u1 - u0) * t, 2.68 - 0.56 * t * (1 - t), v0 + (v1 - v0) * t]; if (pp) rod(parts, pp[0], pp[1], pp[2], p[0], p[1], p[2], 0.003, 0x1a1a1a); pp = p;
        if (k > 0 && k < n) { add(parts, CY, p[0], p[1] - 0.02, p[2], 0.008, 0.03, 0.008, 0x1a1a1a); add(glw, SP, p[0], p[1] - 0.055, p[2], 0.022, 0.028, 0.022, 0xffd890); halo(0.16, p[0], p[1] - 0.055, p[2], 0xffb860); } } }
    // LED balls on the rail: the string wraps the black top rail a turn and a half, then sags off it, again and again along its length
    {const rv = 10.12, ry = 1.065, u0 = 0.08, u1 = 2.8, n = 6, seg = (u1 - u0) / n, BC = [0xfff0c8, 0xffd890, 0xfff6e0, 0xffc8a0]; let pp = null, bi = 0;
      const pt = (u, y, v) => { if (pp) rod(parts, pp[0], pp[1], pp[2], u, y, v, 0.0025, 0x2a2a2a); pp = [u, y, v]; };
      for (let s = 0; s < n; s++) { const a0 = u0 + s * seg;
        for (let k = 0; k <= 9; k++) { const th = k / 9 * 3 * PI, uu = a0 + k * 0.012; pt(uu, ry + Math.cos(th) * 0.034, rv - Math.sin(th) * 0.034); if (k % 3 === 1) { add(glw, SP, uu, ry + Math.cos(th) * 0.04, rv - Math.sin(th) * 0.04, 0.016, 0.016, 0.016, BC[bi % 4]); halo(0.08, uu, ry + Math.cos(th) * 0.04, rv - Math.sin(th) * 0.04, BC[bi++ % 4]); } }
        const b0 = a0 + 0.108, b1 = a0 + seg; for (let k = 1; k <= 10; k++) { const t = k / 10, uu = b0 + (b1 - b0) * t, yy = ry - 0.034 - 0.17 * Math.sin(t * PI), vv = rv - 0.045; pt(uu, yy, vv); if (k < 10) { add(glw, SP, uu, yy - 0.014, vv, 0.017, 0.017, 0.017, BC[bi % 4]); halo(0.08, uu, yy - 0.014, vv, BC[bi++ % 4]); } } } }
    lamp(1.6, 1.15, 9.25, 0xffb468, 0.55, 3.2);/* the candle and the lights: the balcony's one light */ }


  // ---------------------------------------------------------------- glows that read as neon: one additive dot per bulb, a Points set per size
  // the studio's straight fairy strands (world.js's, dim 'lit' bulbs): a bright bulb over each and its halo
  for (let s2 = 0; s2 < 4; s2++) for (let k = 0; k <= 26; k++) { const t = k / 26, uu = 7.4 + t * 2.9, vv = 6.4 + s2 * 0.9 + Math.sin(t * 9 + s2) * 0.08, yy = 2.6 - Math.sin(t * PI) * 0.18, c = [0xff4a6a, 0x4aff8a, 0x4a8aff, 0xffd04a, 0xff8aff][(k + s2) % 5];
    add(glw, SP, uu, yy, vv, 0.0145, 0.0145, 0.0145, c); halo(0.1, uu, yy, vv, c); }

  // ================= KITCHEN glow: the three pendants over the peninsula and the strip under the uppers, brighter (world.js turned their lights up)
  for (const u of [5.8, 6.5, 7.2]) { add(glw, SP, u, 1.5, 3.83, 0.072, 0.052, 0.072, 0xffb070); halo(0.42, u, 1.46, 3.83, 0xff9a50); }
  add(glw, BX, 6.43, 1.493, 1.75, 2.5, 0.012, 0.032, 0xffa860); add(glw, BX, 6.2, 1.553, 1.92, 0.2, 0.006, 0.08, 0xffb070);
  // ================= the arc lamp behind the sofa: it never really shone. Now the dome's mouth glows, a soft cone of light falls from it,
  // and a warm light where it should be (world.js's pink one stays as the colour)
  {const u = 5.75, v = 8.75, y = 1.915; add(glw, CY, u, y, v, 0.2, 0.006, 0.2, 0xffd8c0); add(glw, SP, u, y + 0.04, v, 0.05, 0.04, 0.05, 0xfff2e0); halo(0.75, u, y - 0.02, v, 0xffa890);
    const cg = new THREE.CylinderGeometry(0.2, 0.85, 1.5, 28, 1, true).translate(0, -0.75, 0), cone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xff9a80, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.position.set(u, FY + y, v); cone.renderOrder = 2; g.add(cone); lamp(u, 1.7, v, 0xffc0a0, 1.2, 4.8); }
  // ================= the salt lamp on the peninsula, in detail: a faceted pink-orange crystal on a rough walnut block, glowing from a bulb
  // inside (each facet its own shade, brightest low and in the middle), a cord off the back (world.js keeps its light and halo)
  {const u = 5.72, v = 3.98, y0 = 0.945;
    add(woodL, rbox(0.15, 0.055, 0.13, 0.012), u, y0 + 0.028, v, 1, 1, 1, 0x5a3a22);
    rod(parts, u, y0 + 0.01, v - 0.065, u + 0.05, y0 + 0.003, v - 0.25, 0.004, 0x1a1a1a);
    const sg = new THREE.IcosahedronGeometry(1, 2),/* (already non-indexed) */ pa = sg.attributes.position, col = new Float32Array(pa.count * 3), cc = new THREE.Color(), hc = new THREE.Color(0x8a200c), lc = new THREE.Color(0xff7a38), wc = new THREE.Color(0xffe8d0);
    const dsp = (x, y, z) => 0.78 + 0.3 * Math.abs(Math.sin(x * 4.1 + y * 2.3) * Math.cos(z * 3.7 - x * 1.9)) + 0.12 * Math.sin(y * 9 + z * 7);
    for (let k = 0; k < pa.count; k++) { const x = pa.getX(k), y = pa.getY(k), z = pa.getZ(k), f = dsp(Math.round(x * 50) / 50, Math.round(y * 50) / 50, Math.round(z * 50) / 50); pa.setXYZ(k, x * f, y * f * (y > 0 ? 1.15 : 0.8), z * f); }
    for (let k = 0; k < pa.count; k += 3) { const yy = (pa.getY(k) + pa.getY(k + 1) + pa.getY(k + 2)) / 3, r = rn(), t = Math.min(1, Math.max(0, 0.75 - yy * 0.45 + (r - 0.5) * 0.5)); cc.copy(hc).lerp(lc, t); if (r > 0.93) cc.lerp(wc, 0.5);/* a pale vein */ for (let j = 0; j < 3; j++) cc.toArray(col, (k + j) * 3); }
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3)); sg.computeVertexNormals();
    const salt = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); salt.scale.set(0.085, 0.11, 0.075); salt.position.set(u, FY + y0 + 0.15, v); salt.rotation.set(0.15, 0.7, -0.08); g.add(salt);
    halo(0.3, u, y0 + 0.15, v, 0xff7a40); }
  // ================= the toilets, remodelled (world.js keeps their colliders): an elongated bowl turned on a lathe, the tank and its lid,
  // the seat down and the lid up against the tank, chrome flush button and hinges, bolt caps; glazed porcelain
  {const BOWL = new THREE.LatheGeometry([[0.1, 0], [0.096, 0.06], [0.1, 0.16], [0.14, 0.27], [0.175, 0.34], [0.185, 0.38], [0.18, 0.396], [0.155, 0.392], [0.12, 0.33], [0.07, 0.27], [0.03, 0.25], [0, 0.25]].map(p => new THREE.Vector2(p[0], p[1])), 36),
      SEAT = new THREE.TorusGeometry(1, 0.2, 10, 36), W = 0xf8f8f6;
    const toilet = (u, v, a) => { const Q = (L, geo, lx, lz, y, sx, sy, sz, c, rx = 0, rz = 0) => P(L, geo, u, v, a, lx, lz, y, sx, sy, sz, c, rx, rz);
      Q(pcl, rbox(0.4, 0.36, 0.17, 0.025), 0, -0.2, 0.6, 1, 1, 1, W); Q(pcl, rbox(0.42, 0.035, 0.19, 0.012), 0, -0.2, 0.795, 1, 1, 1, W); Q(parts, CY, 0, -0.2, 0.815, 0.022, 0.008, 0.022, CHR);
      Q(pcl, rbox(0.2, 0.36, 0.16, 0.04), 0, -0.1, 0.19, 1, 1, 1, W);
      Q(pcl, BOWL, 0, 0.07, 0, 1, 1, 1.22, W); Q(parts, CY, 0, 0.09, 0.262, 0.075, 0.003, 0.09, 0xa8ccd6);/* the water */
      Q(pcl, SEAT, 0, 0.08, 0.405, 0.155, 0.19, 0.11, W, PI / 2); Q(pcl, CY, 0, -0.1, 0.6, 0.165, 0.014, 0.2, W, PI / 2 - 0.12);/* the lid, up */
      for (const e of [-1, 1]) { Q(parts, CY, e * 0.07, -0.1, 0.42, 0.012, 0.03, 0.012, CHR, 0, PI / 2); Q(pcl, SP, e * 0.1, 0.13, 0.02, 0.018, 0.014, 0.018, W); } };
    toilet(0.52, 3.0, PI / 2); toilet(9.4, 2.95, -PI / 2); }

  // ================= the aquarium: a 2.5-gallon rimless tank left of the kitchen sink (as you stand at it), alive: two rainbow neon tetras
  // schooling mid-water (the line shimmers with the angle), two albino pygmy corys on the sand (they hop, settle in a puff, sift nose-down,
  // now and then dash up for a gulp of air); java fern on the rock, anubias, a stem plant going pink at the tips, all swaying; a nerite on
  // the back glass; a fine stream off the air stone, caustics on the sand and glass, motes in the light, the surface silver from below.
  // X: look at it up close (home.js)
  {const AU0 = 7.28, AV0 = 4.06,/* centred on the clear counter between the utensil crock (6.85) and the kitchen wall (7.75) */ AY = 0.947, TW = 0.3, TD = 0.16, TH = 0.21, x0 = AU0 - TW / 2, x1 = AU0 + TW / 2, z0 = AV0 - TD / 2, z1 = AV0 + TD / 2, gY = AY + 0.006, wy = gY + TH - 0.02;
    FURN.tank = [AU0, AV0, gY + TH / 2]; const tnk = [], nf0 = g.children.length;/* nf0: all the tank adds from here gets a clear twin (the end) *//* tnk: the gravel, the rocks: lit by the hood light whatever the room's doing */
    add(parts, BX, AU0, AY + 0.003, AV0, TW + 0.02, 0.006, TD + 0.02, 0x1a1a1c);/* the leveling mat */
    // the glass (2026-12-06, the owner: "more realistic"): clear face-on, greener and denser the more side-on you see it (the light runs
    // through more of it), and the room laid on it in two soft streaks that slide as you move (a window's reflection); dark when the room is
    const gm = new THREE.MeshLambertMaterial({ color: 0xdcf4ee, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }); gm.customProgramCacheKey = () => 'aqglass';
    gm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '{vec3 vd=normalize(vViewPosition);float fr=pow(1.0-abs(dot(vd,normal)),2.5);vec3 r=reflect(-vd,normal);float s=r.x*0.8+r.y*0.55;float sk=smoothstep(0.09,0.0,abs(s-0.32))*0.8+smoothstep(0.035,0.0,abs(s+0.05))*0.5;outgoingLight*=mix(vec3(1.0),vec3(0.5,0.82,0.72),fr);outgoingLight+=outgoingLight*sk*0.9;diffuseColor.a=min(0.8,diffuseColor.a+0.5*fr+0.22*sk);}\n#include <opaque_fragment>'); };
    {const m = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TD), gm); m.position.set(AU0, FY + gY + TH / 2, AV0); m.renderOrder = 4; g.add(m); }
    for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { add(lit, BX, a, gY + TH / 2, b, 0.004, TH, 0.004, 0xa4d4c8); add(parts, BX, a + (a < AU0 ? 0.0035 : -0.0035), gY + TH / 2, b + (b < AV0 ? 0.0035 : -0.0035), 0.0016, TH - 0.006, 0.0016, 0x50625c); }/* the glass edges, green as thick glass is; the silicone in each corner */
    for (const y of [gY, gY + TH]) { for (const b of [z0, z1]) add(lit, BX, AU0, y, b, TW, 0.0035, 0.0035, 0xa4d4c8); for (const a of [x0, x1]) add(lit, BX, a, y, AV0, 0.0035, 0.0035, TD, 0xa4d4c8); }
    let aq = 77; const ar = () => (aq = (aq * 16807) % 2147483647) / 2147483647;/* (the tank's own dice: all built later keeps its place) */
    // the light in the water, on one clock (uT): caustics on the sand and the back glass; the surface, silver seen from below, rippling over
    // the air stone, a ring where a cory gulps (uR: where, when); the bright line of the meniscus along the glass
    const uT = { value: 0 }, uR = { value: new THREE.Vector4(0, 0, -99, 0) }, SW = TW - 0.006, SD = TD - 0.006, VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
    const CAU = 'float cau(vec2 p,float t){vec2 i=p;float c=1.0;for(int n=0;n<4;n++){float tt=t*(1.0-3.5/float(n+1));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1.0/length(vec2(p.x/(sin(i.x+tt)/0.005),p.y/(cos(i.y+tt)/0.005)));}c/=4.0;c=1.17-pow(c,1.4);return pow(abs(c),8.0);}';
    const wfx = (fs, add = false, side = THREE.FrontSide) => new THREE.ShaderMaterial({ uniforms: { uT, uR }, vertexShader: VS, fragmentShader: 'uniform float uT;uniform vec4 uR;varying vec2 vU;' + CAU + 'void main(){' + fs + '}', transparent: true, depthWrite: false, side, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const caus = (w, h, k, fade) => wfx(`vec2 p=vU*vec2(${w.toFixed(4)},${h.toFixed(4)})*110.0-250.0;float c=cau(p,uT*0.5+23.0)+0.5*cau(p*1.6+7.0,uT*0.7+5.0);gl_FragColor=vec4(vec3(0.6,0.9,1.0)*c*${k}*${fade},1.0);`, true);
    /* the water itself: a soft blue-green that deepens toward the sand and the more of it you look through (side-on), clear near the top;
       the light from the hood falling through it in faint wavering shafts */
    {const WH = wy - gY - 0.004, wv = new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',
        fragmentShader: `uniform float uT;varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){float h=clamp(vP.y/${WH.toFixed(4)}+0.5,0.0,1.0),fr=1.0-abs(dot(normalize(vV),normalize(vN)));vec3 c=mix(vec3(0.04,0.26,0.27),vec3(0.42,0.78,0.76),h*h);float sh=pow(0.5+0.5*sin(vP.x*170.0+vP.z*60.0+sin(uT*0.6+vP.x*40.0)*1.5),6.0)*(0.3+0.7*h);c+=vec3(0.18,0.3,0.28)*sh*0.35;gl_FragColor=vec4(c,mix(0.3,0.09,h)+0.16*fr+0.05*sh);}` });
      const m = new THREE.Mesh(new THREE.BoxGeometry(TW - 0.006, WH, TD - 0.006), wv); m.position.set(AU0, FY + (gY + wy) / 2, AV0); m.renderOrder = 3; g.add(m);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(SW, SD), wfx(`vec2 p=vU*vec2(${SW.toFixed(4)},${SD.toFixed(4)}),a=vec2(${(x1 - 0.03 - AU0 + SW / 2).toFixed(4)},${(SD / 2 - 0.035).toFixed(4)});float w=sin(p.x*260.0+uT*1.7+sin(p.y*170.0-uT*1.1)*1.6)*sin(p.y*240.0-uT*1.3+sin(p.x*140.0+uT)*1.3),da=length(p-a);w+=sin(da*900.0-uT*14.0)*exp(-da*45.0)*0.8;{vec2 b=vec2(${(x1 - 0.022 - AU0 + SW / 2).toFixed(4)},${(SD / 2 + 0.01).toFixed(4)});float db=length(p-b);w+=sin(db*650.0-uT*16.0+sin(p.y*300.0+uT*3.0)*0.7)*exp(-db*26.0)*1.2;}float h=pow(max(0.0,w),5.0),d=length(p-uR.xy),e=uT-uR.z,ring=exp(-pow((d-e*0.07)*600.0,2.0))*max(0.0,1.0-e*0.7);gl_FragColor=vec4(mix(vec3(0.62,0.88,0.9),vec3(1.0),min(1.0,h+ring)),0.2+0.35*h+0.5*ring);`, false, THREE.DoubleSide));
      s.rotation.x = -PI / 2; s.position.set(AU0, FY + wy, AV0); s.renderOrder = 3; g.add(s);
      for (const b of [z1 - 0.0035, z0 + 0.0035]) { const ml = new THREE.Mesh(new THREE.PlaneGeometry(SW, 0.005), wfx(`float s=0.55+0.45*sin(vU.x*${(SW * 520).toFixed(1)}+uT*2.3)*sin(vU.x*${(SW * 190).toFixed(1)}-uT*1.4);float y=1.0-abs(vU.y-0.5)*2.0;gl_FragColor=vec4(0.86,0.97,1.0,y*y*s*0.55);`, false, THREE.DoubleSide)); ml.position.set(AU0, FY + wy - 0.0015, b); ml.renderOrder = 3.4; g.add(ml); }
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(SW, wy - gY - 0.03), caus(SW, wy - gY - 0.03, 0.14, 'smoothstep(0.0,0.35,vU.y)*(1.0-0.45*vU.y)')); bg.position.set(AU0, FY + (gY + 0.03 + wy) / 2, z0 + 0.001); bg.renderOrder = 2; g.add(bg); }
    // gravel: banked up toward the back; a canvas of mixed river gravel (each grain lit from above, its shadow under it), on the slope and
    // on the band seen through the front glass; loose pebbles of every kind on top (tan, slate, rust, white quartz)
    {const gg = new THREE.PlaneGeometry(TW - 0.008, TD - 0.008, 30, 14).rotateX(-PI / 2), p = gg.attributes.position, c = new Float32Array(p.count * 3), cc = new THREE.Color(), GV = [0x4a3a2c, 0x5e5040, 0x2a2622, 0x7a6a56, 0x4e4438, 0x1e1a18];
      for (let k = 0; k < p.count; k++) { const z = p.getZ(k); p.setY(k, 0.018 + 0.022 * (0.5 - z / (TD - 0.008)) + 0.003 * rn()); cc.set(GV[(rn() * 6) | 0]); cc.toArray(c, k * 3); }
      gg.deleteAttribute('color'); gg.computeVertexNormals();
      const gc = document.createElement('canvas'); gc.width = 512; gc.height = 256; const q2 = gc.getContext('2d'); q2.fillStyle = '#3a3024'; q2.fillRect(0, 0, 512, 256);
      const GP = [[38, 22, 34], [30, 12, 40], [32, 14, 30], [28, 18, 46], [210, 6, 26], [24, 30, 40], [36, 10, 50], [20, 40, 34], [200, 4, 46]];
      for (let k = 0; k < 4200; k++) { const x = ar() * 512, y = ar() * 256, r = 1.4 + ar() * ar() * 4.5,/* (2026-12-06: finer, so the bed reads calm) */ e = 0.6 + ar() * 0.4, a = ar() * PI, [h, s, l] = GP[(ar() * GP.length) | 0], ll = l * (0.8 + ar() * 0.4);
        for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 256], [0, -256]]) { const X = x + dx, Y = y + dy; if (X < -12 || X > 524 || Y < -12 || Y > 268) continue;
          q2.fillStyle = 'rgba(8,6,4,.4)'; q2.beginPath(); q2.ellipse(X + r * 0.25, Y + r * 0.3, r, r * e, a, 0, TAU); q2.fill();
          const gr = q2.createRadialGradient(X - r * 0.35, Y - r * 0.35, r * 0.1, X, Y, r); gr.addColorStop(0, `hsl(${h},${s}%,${Math.min(92, ll + 18)}%)`); gr.addColorStop(1, `hsl(${h},${s}%,${ll * 0.7}%)`);
          q2.fillStyle = gr; q2.beginPath(); q2.ellipse(X, Y, r, r * e, a, 0, TAU); q2.fill(); } }
      const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.anisotropy = 4;
      const band = new THREE.PlaneGeometry(TW - 0.008, 0.018), bu = band.attributes.uv; for (let k = 0; k < bu.count; k++) bu.setY(k, bu.getY(k) * 0.24);
      const gmm = selfLit(new THREE.MeshLambertMaterial({ map: gt, emissive: 0x0c0a08 }), 1.0); gmm.customProgramCacheKey = () => 'aqgravel';
      g.add(new THREE.Mesh(mergeUV([{ g: gg, m: mat(AU0, FY + gY, AV0) }, { g: band, m: mat(AU0, FY + gY + 0.009, z1 - 0.0045) }]), gmm));
      {const m = new THREE.Mesh(gg.clone(), caus(TW, TD, 0.2, '1.0')); m.position.set(AU0, FY + gY + 0.0015, AV0); m.renderOrder = 2; g.add(m); }/* caustics, laid on it */
      // a pebble: a lumpy, flattened stone, every one turned and squashed its own way
      const PEB = new THREE.SphereGeometry(1, 9, 7), pp = PEB.attributes.position; for (let k = 0; k < pp.count; k++) { const x = pp.getX(k), y = pp.getY(k), z = pp.getZ(k), f = 0.85 + 0.15 * Math.sin(x * 3.1 + y * 2.3) * Math.cos(z * 2.7 - x); pp.setXYZ(k, x * f, y * f, z * f); } PEB.computeVertexNormals();
      const PC = [0x7a6c5a, 0x5e5448, 0x3a3634, 0x8e8474, 0x9a9488, 0x7a523a, 0x5e625a, 0x8a7860, 0x4a4038];/* (2026-12-06: smaller, quieter; the white ones read as spots) */
      for (let k = 0; k < 46; k++) { const px = x0 + 0.01 + rn() * (TW - 0.02), pz = z0 + 0.01 + rn() * (TD - 0.02), s = (0.003 + rn() * 0.004) * 0.6; add(tnk, PEB, px, gY + 0.02 + 0.022 * (0.5 - (pz - AV0) / TD) + s * 0.35, pz, s * (0.8 + ar() * 0.5), s * (0.45 + ar() * 0.3), s, PC[k % PC.length], rn() * 3, ar() * 0.4, ar() * 0.4); }
      for (let k = 0; k < 90; k++) { const px = x0 + 0.008 + ar() * (TW - 0.016), pz = z0 + 0.008 + ar() * (TD - 0.016), s = 0.0018 + ar() * ar() * 0.004; add(tnk, PEB, px, gY + 0.0195 + 0.022 * (0.5 - (pz - AV0) / TD) + s * 0.3, pz, s * (0.8 + ar() * 0.5), s * (0.5 + ar() * 0.3), s, PC[(ar() * PC.length) | 0], ar() * 6, ar() * 0.5, ar() * 0.5); } }
    // the rocks: dragon stone (ochre clay, cratered, dark in its pits), the big one the java fern grows on and two smaller; a branch of
    // spider wood rising out from behind them (bark dark, the tips pale where it's worn); a moss ball in the front corner
    {const dragon = (seed, det = 3) => { const rg = new THREE.IcosahedronGeometry(1, det), rp = rg.attributes.position, cl = new Float32Array(rp.count * 3), A = new THREE.Color(0x8a6a44), Bc = new THREE.Color(0x5a4a36), Dk = new THREE.Color(0x24180e), cc = new THREE.Color(), v3 = new THREE.Vector3(), pit = [];
        for (let k = 0; k < 14; k++) pit.push([new THREE.Vector3(Math.sin(seed + k * 2.39) * Math.cos(k * 1.7), Math.cos(seed * 1.3 + k * 1.1), Math.sin(k * 2.7 + seed)).normalize(), 0.12 + 0.1 * Math.abs(Math.sin(k * 3.3 + seed))]);
        for (let k = 0; k < rp.count; k++) { v3.fromBufferAttribute(rp, k).normalize(); let f = 0.82 + 0.1 * Math.sin(v3.x * 4.3 + seed) * Math.cos(v3.z * 3.7 - seed) + 0.06 * Math.sin(v3.y * 9 + v3.x * 7 + seed * 2), dk = 0;
          for (const [pv, pr] of pit) { const d = v3.distanceTo(pv); if (d < pr) { const t = 1 - d / pr; f -= 0.12 * t * t; dk = Math.max(dk, t); } }
          if (v3.y < -0.3) f *= 0.9 + 0.1 * (v3.y + 1); rp.setXYZ(k, v3.x * f, v3.y * f * (v3.y < 0 ? 0.7 : 1), v3.z * f);
          cc.copy(A).lerp(Bc, 0.5 + 0.5 * Math.sin(v3.y * 11 + v3.x * 5 + seed)).lerp(Dk, Math.min(1, dk * 1.4)); cc.toArray(cl, k * 3); }
        rg.setAttribute('color', new THREE.BufferAttribute(cl, 3)); rg.computeVertexNormals(); return rg; };
      tnk.push({ g: dragon(1.3), m: mat(x0 + 0.085, FY + gY + 0.05, z0 + 0.05, 0, 0.6, 0, 0.058, 0.046, 0.042), c: null });
      tnk.push({ g: dragon(4.1, 2), m: mat(x0 + 0.15, FY + gY + 0.033, z0 + 0.035, 0, 2.1, 0, 0.028, 0.022, 0.024), c: null });
      tnk.push({ g: dragon(7.7, 2), m: mat(x0 + 0.04, FY + gY + 0.028, z0 + 0.088, 0.2, 1.0, 0, 0.018, 0.013, 0.016), c: null });
      // spider wood: a crooked trunk out of the gravel behind the rock, three limbs off it, each thinner as it goes
      const limb = (pts, r0, r1) => { for (let k = 0; k + 1 < pts.length; k++) { const t = k / (pts.length - 1), [a, b] = [pts[k], pts[k + 1]]; rod(tnk, a[0], a[1], a[2], b[0], b[1], b[2], r0 + (r1 - r0) * t, k % 2 ? 0x4a3222 : 0x5a3e2a, CY8); add(tnk, SP, b[0], b[1], b[2], r0 + (r1 - r0) * (k + 1) / (pts.length - 1), r0 + (r1 - r0) * (k + 1) / (pts.length - 1), r0 + (r1 - r0) * (k + 1) / (pts.length - 1), 0x4e3424); } };
      const B0 = [x0 + 0.115, gY + 0.025, z0 + 0.03], J = [x0 + 0.13, gY + 0.1, z0 + 0.028];
      limb([B0, [x0 + 0.12, gY + 0.06, z0 + 0.024], J], 0.0045, 0.0034);
      limb([J, [x0 + 0.16, gY + 0.13, z0 + 0.022], [x0 + 0.18, gY + 0.165, z0 + 0.03], [x0 + 0.2, gY + 0.18, z0 + 0.026]], 0.003, 0.0012);
      limb([J, [x0 + 0.11, gY + 0.14, z0 + 0.024], [x0 + 0.085, gY + 0.17, z0 + 0.03]], 0.0026, 0.001);
      limb([[x0 + 0.122, gY + 0.07, z0 + 0.025], [x0 + 0.155, gY + 0.085, z0 + 0.04], [x0 + 0.178, gY + 0.088, z0 + 0.05]], 0.0022, 0.0009);
      // the moss ball: green, fuzzy (its surface broken up in two greens)
      {const mb = new THREE.IcosahedronGeometry(1, 2), mp = mb.attributes.position, mc = new Float32Array(mp.count * 3), cc = new THREE.Color();
        for (let k = 0; k < mp.count; k++) { const x = mp.getX(k), y = mp.getY(k), z = mp.getZ(k), f = 1 + 0.08 * Math.sin(x * 13 + y * 7) * Math.cos(z * 11); mp.setXYZ(k, x * f, y * f, z * f); cc.set(0x2e5a1e).lerp(new THREE.Color(0x5a8a2a), 0.5 + 0.5 * Math.sin(x * 17 + z * 13 + y * 5)); cc.toArray(mc, k * 3); }
        mb.setAttribute('color', new THREE.BufferAttribute(mc, 3)); mb.computeVertexNormals(); tnk.push({ g: mb, m: mat(x1 - 0.075, FY + gY + 0.03, z1 - 0.03, 0, 0, 0, 0.011, 0.01, 0.011), c: null }); } }
    // the air stone in the back corner, its airline up the corner and out under the lid
    add(tnk, CY, x1 - 0.03, gY + 0.035, AV0 + 0.035, 0.012, 0.012, 0.012, 0x9a9a9a); rod(parts, x1 - 0.03, gY + 0.04, AV0 + 0.035, x1 - 0.006, gY + 0.05, AV0 + 0.035, 0.0025, 0xd8eef0); rod(parts, x1 - 0.006, gY + 0.05, AV0 + 0.035, x1 - 0.006, gY + TH + 0.02, z0 + 0.01, 0.0025, 0xd8eef0);
    // the lid: clear glass, the slim LED bar on two clips, lit underneath (the tank's own small light)
    {const m = new THREE.Mesh(new THREE.BoxGeometry(TW - 0.01, 0.003, TD - 0.01), gm); m.position.set(AU0, FY + gY + TH + 0.002, AV0); m.renderOrder = 4; g.add(m);
      add(parts, rbox(TW * 0.86, 0.012, 0.045, 0.004), AU0, gY + TH + 0.016, AV0, 1, 1, 1, 0x1e1e22); add(glw, BX, AU0, gY + TH + 0.0095, AV0, TW * 0.8, 0.002, 0.03, 0xeaf6ff); for (const e of [-1, 1]) add(parts, BX, AU0 + e * TW * 0.44, gY + TH + 0.006, AV0, 0.012, 0.022, 0.05, 0x1e1e22);
      // the hood light: the water, the back glass and all that's in it glow of themselves (selfLit, the planes below), so it shows across
      // the dark flat; a real lamp, soft and set above the hood (inside, it burnt out everything next to it), spills on the counter and
      // the wall beside it (p: it keeps its place among the flat's lamps)
      lamp(AU0, gY + TH + 0.28, AV0, 0xbfe8ff, 0.45, 1.7).p = 4;
      const lin = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 128; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 128); for (const [t, k] of [[0, 'rgba(210,244,255,1)'], [0.25, 'rgba(150,226,244,.6)'], [0.7, 'rgba(70,170,200,.25)'], [1, 'rgba(40,120,160,.08)']]) gr.addColorStop(t, k); q.fillStyle = gr; q.fillRect(0, 0, 8, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
      const wh = wy - gY - 0.004, pl = (w, h, o, ro) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat(lin, o)); m.material.side = THREE.DoubleSide; m.renderOrder = ro; g.add(m); return m; };
      pl(TW - 0.008, wh, 0.85, 1.5).position.set(AU0, FY + gY + 0.002 + wh / 2, z0 + 0.0045);/* the back glass */
      /* (2026-12-06, the owner: "a random glass in the middle of the fish tank going across": the two glow sheets of the light shaft stood
         crossed at mid-tank and read as a pane; gone. The back glass and the water's own shafts carry the light) */
      /* the light out through the glass onto the counter: hugging the tank's foot, rippled with its caustics */
      {const PW = TW + 0.5, PD = TD + 0.42, m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), wfx(`vec2 q=(vU-0.5)*vec2(${PW.toFixed(3)},${PD.toFixed(3)});float d=length(max(abs(q)-vec2(${(TW / 2).toFixed(3)},${(TD / 2).toFixed(3)}),0.0)),f=exp(-d*15.0)*(1.0-smoothstep(0.17,0.24,d));vec2 p=q*150.0-250.0;float c=cau(p,uT*0.45+11.0);gl_FragColor=vec4(vec3(0.5,0.84,0.95)*f*(0.42+0.55*min(c,1.5)*exp(-d*6.0)),1.0);`, true)); m.rotation.x = -PI / 2; m.position.set(AU0, FY + AY + 0.0075, AV0); m.renderOrder = 2; g.add(m); } }
    // plants: one instanced set of leaves, each leaf re-posed every frame (swaying about its base; the stem plant's leaves ride its bend)
    const LF = (() => { const s = new THREE.Shape(); s.absellipse(0, 0.5, 0.5, 0.5, 0, TAU, false, 0); return new THREE.ShapeGeometry(s, 10); })(), LS = [];
    const fern = [x0 + 0.085, gY + 0.085, z0 + 0.05]; for (let k = 0; k < 8; k++) LS.push({ p: fern, yaw: k * 0.8 + 0.3, tilt: 0.25 + 0.35 * (k % 3) / 2, w: 0.014 + 0.004 * rn(), l: 0.075 + 0.03 * rn(), c: k % 2 ? 0x2e5a26 : 0x3e6e2e, ph: rn() * 6, amp: 0.1 });
    for (let k = 0; k < 6; k++) { const bp = [x0 + 0.045 + (k % 3) * 0.012, gY + 0.032, z1 - 0.035 + ((k * 5) % 3) * 0.008]; LS.push({ p: bp, yaw: k * 1.1, tilt: 0.75 + 0.2 * rn(), w: 0.003, l: 0.022, c: 0x3a5a2a, ph: rn() * 6, amp: 0.05 }); LS.push({ p: bp, yaw: k * 1.1, tilt: 0.85 + 0.2 * rn(), w: 0.022, l: 0.032, c: 0x24461e, ph: rn() * 6, amp: 0.05, lift: 0.02 }); }/* anubias: a petiole, then the thick round blade on it */
    const STEMS = []; for (let k = 0; k < 4; k++) { const st = { b: [x1 - 0.055 + (k % 2) * 0.022, gY + 0.035, z0 + 0.03 + ((k / 2) | 0) * 0.025], yaw: rn() * TAU, h: 0.13 + 0.035 * rn(), ph: rn() * 6, i0: LS.length };
      LS.push({ stem: st, f: 0, w: 0.0035, l: st.h, c: 0x5a8a3a }); const n = 12; for (let j = 1; j <= n; j++) for (const e of [0, PI]) { const t = j / n; LS.push({ stem: st, f: t, yaw: st.yaw + e + j * PI / 2, tilt: 1.05 - t * 0.35, w: 0.006 + 0.002 * (1 - t), l: 0.011 + 0.004 * (1 - t), c: new THREE.Color(0x5aa03a).lerp(new THREE.Color(0xe06a8a), Math.max(0, t - 0.45) * 1.6).getHex() }); }
      STEMS.push(st); }
    const lm = new THREE.InstancedMesh(LF, selfLit(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x0c160a }), 1.0), LS.length); LS.forEach((q, i) => lm.setColorAt(i, new THREE.Color(q.c))); lm.instanceColor.needsUpdate = true; lm.frustumCulled = false; g.add(lm);
    // (2026-12-06) a carpet of Monte Carlo over the open sand, lush in the middle of each patch and thinning at its edge (tiny round leaves in
    // threes, each tipped its own way), and moss on the stones and up the wood at its forks: all still, merged in with the rocks
    {let cs = 909; const cr2 = () => (cs = (cs * 16807) % 2147483647) / 2147483647, rk = [[x0 + 0.085, z0 + 0.05, 0.07, 0.055], [x0 + 0.15, z0 + 0.035, 0.036, 0.032], [x1 - 0.03, AV0 + 0.035, 0.016, 0.016], [x0 + 0.04, z0 + 0.088, 0.024, 0.022], [x1 - 0.075, z1 - 0.03, 0.016, 0.016], [x0 + 0.057, z1 - 0.027, 0.02, 0.014], [x1 - 0.044, z0 + 0.043, 0.022, 0.022]];
      const okC = (u, v) => u > x0 + 0.006 && u < x1 - 0.006 && v > z0 + 0.006 && v < z1 - 0.006 && rk.every(r => ((u - r[0]) / r[2]) ** 2 + ((v - r[1]) / r[3]) ** 2 > 1), sy = (u, v) => gY + 0.0195 + 0.022 * (0.5 - (v - AV0) / (TD - 0.008)), CG = [0x58a83a, 0x4a9a30, 0x6ab848, 0x3e8a2a, 0x76c050];
      for (const [cu, cv, R, n] of [[AU0 - 0.025, AV0 + 0.025, 0.05, 150], [AU0 + 0.065, AV0 + 0.005, 0.045, 120], [x0 + 0.03, AV0 + 0.035, 0.03, 45], [AU0 + 0.02, z1 - 0.012, 0.03, 60]])
        for (let k = 0; k < n; k++) { const a = cr2() * TAU, r = R * Math.sqrt(cr2()), u = cu + Math.sin(a) * r, v = cv + Math.cos(a) * r; if (!okC(u, v)) continue; const y = sy(u, v) + 0.0022 + 0.0015 * (1 - r / R);
          for (let j = 0; j < 3; j++) { const s = (0.0034 + 0.0016 * cr2()) * (1 - 0.3 * r / R); add(tnk, LF, u, y + 0.0008 * cr2(), v, s, s, s, CG[(cr2() * CG.length) | 0], j * 2.1 + cr2(), -PI / 2 + 0.15 + 0.45 * cr2()); } }
      const MB = new THREE.IcosahedronGeometry(1, 1), MC = [0x2e5a1e, 0x3a6a24, 0x467a2a, 0x2a4e1a];
      const moss = (u, y, v, s, n) => { for (let k = 0; k < n * 3; k++) { const a = cr2() * TAU, r = s * 1.1 * Math.sqrt(cr2()), q = s * (0.16 + 0.16 * cr2()); add(tnk, MB, u + Math.sin(a) * r, y + 0.35 * s * cr2() * (1 - r / s / 1.1), v + Math.cos(a) * r, q, q * (0.6 + 0.5 * cr2()), q, MC[(cr2() * MC.length) | 0], cr2() * TAU); } };/* (a tuft of little lumps: it reads fuzzy) */
      moss(x0 + 0.06, gY + 0.08, z0 + 0.06, 0.012, 7); moss(x0 + 0.11, gY + 0.078, z0 + 0.065, 0.01, 6); moss(x0 + 0.15, gY + 0.049, z0 + 0.045, 0.008, 5); moss(x0 + 0.045, gY + 0.037, z0 + 0.095, 0.007, 4);/* on the stones */
      moss(x0 + 0.13, gY + 0.1, z0 + 0.028, 0.006, 5); moss(x0 + 0.16, gY + 0.13, z0 + 0.024, 0.005, 4); moss(x0 + 0.11, gY + 0.14, z0 + 0.026, 0.0045, 3); moss(x0 + 0.155, gY + 0.085, z0 + 0.042, 0.0045, 3); }/* up the wood */
    g.add(new THREE.Mesh(mergeParts(tnk), selfLit(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 }), 1.0)));
    const O = new THREE.Object3D(); O.rotation.order = 'YXZ'; const sd0 = sd;/* (the old four fish drew 100 numbers: put back after, so all built later stays as it was) */
    const sand = (u, v) => FY + gY + 0.0215 + 0.022 * (0.5 - (v - AV0) / (TD - 0.008));/* a cory's centre, sat on the gravel */
    const RK = [[x0 + 0.085, z0 + 0.05, 0.068, 0.052], [x0 + 0.15, z0 + 0.035, 0.034, 0.03], [x1 - 0.03, AV0 + 0.035, 0.014, 0.014], [x0 + 0.04, z0 + 0.088, 0.022, 0.02], [x1 - 0.075, z1 - 0.03, 0.014, 0.014]];/* the rocks, the air stone */
    const free = (u, v) => u > x0 + 0.018 && u < x1 - 0.018 && v > z0 + 0.02 && v < z1 - 0.014 && RK.every(r => ((u - r[0]) / r[2]) ** 2 + ((v - r[1]) / r[3]) ** 2 > 1);
    // the fish: a merged body, the fins apart (clear), a tail that wags from its own pivot; forward is +z. FIN: base along -z, tip up
    const tri = v => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); return q; };
    const FIN = tri([0, 0, 0, 0, 1, -0.3, 0, 0, -1]), FORK = tri([0, 0, 0, 0, 1, -1, 0, 0.18, -0.62, 0, 0, 0, 0, -0.18, -0.62, 0, -1, -1]);
    // (2026-12-06) a fish's body, one piece: a sphere drawn out deep and thin, full in the belly, blunt at the nose, narrowing to the tail's
    // root (z: tail -1.08, nose +0.88); col(x, y, z) paints it on the sphere before it's shaped
    const fishBody = (H, W, col) => { const q = new THREE.SphereGeometry(1, 18, 12).rotateX(PI / 2), p = q.attributes.position, cl = new Float32Array(p.count * 3), cc = new THREE.Color();
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), t = z < 0 ? 1 + z * 0.62 : 1 - z * z * 0.12; p.setXYZ(k, x * W * t, y * H * t * (y < 0 ? 1.12 : 1), z < 0 ? z * 1.08 : z * 0.88); cc.set(col(x, y, z)).toArray(cl, k * 3); }
      q.setAttribute('color', new THREE.BufferAttribute(cl, 3)); q.computeVertexNormals(); return q; };
    // a sheen that comes up as the side turns from you (scales catching the light), its colour c
    const sheen = (m, c, k) => { const o = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { o(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{float fr=1.0-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=vec3(${c})*fr*fr*${k.toFixed(2)};}`); }; m.customProgramCacheKey = () => ck() + 'sh' + k; return m; };
    const bodyM = sheen(selfLit(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1a1614 }), 0.8), '0.55,0.7,0.8', 0.35), coryM = selfLit(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2c2224 }), 0.7),/* (the albinos lit through, a little) */
      finM = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, emissive: 0x1c2024 }), eyeM = new THREE.MeshBasicMaterial({ vertexColors: true });
    // the neon line: its colour is light it bends, so it runs electric blue to turquoise (a breath of violet) with the angle and the time
    const irM = new THREE.MeshLambertMaterial({ color: 0x0a2440 }); irM.customProgramCacheKey = () => 'neonline';
    irM.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float fr=1.0-abs(dot(normalize(vViewPosition),normal));float h=fr*1.8+uT*0.35+(gl_FragCoord.x+gl_FragCoord.y)*0.003;vec3 c=mix(vec3(0.05,0.35,1.0),vec3(0.0,0.95,0.8),0.5+0.5*sin(h*6.2832));c=mix(c,vec3(0.5,0.3,1.0),0.4*pow(0.5+0.5*sin(h*3.1+1.7),3.0));totalEmissiveRadiance+=c*(0.55+0.7*fr);}'); };
    const part = (L, z) => (geo, x, y, w, sx, sy, sw, c, rx = 0, ry = 0, rz = 0) => L.push({ g: geo, m: mat(x * z, y * z, w * z, rx, ry, rz, sx * z, sy * z, sw * z), c });
    const mk = (L, m, par, ro) => { const o = new THREE.Mesh(mergeParts(L), m); if (ro) o.renderOrder = ro; par.add(o); return o; };
    const kit = (sz, B, Fi, E, St, m, tl, tc) => { const o = mk(B, m, g); mk(Fi, finM, o, 3.5); if (E.length) mk(E, eyeM, o);/* (the eyes now in the body: two draws a fish less) */ if (St) mk(St, irM, o);
      const tail = mk([{ g: FORK, m: mat(0, 0, 0, 0, 0, 0, 1, tl[0] * sz, tl[1] * sz), c: tc }], finM, o, 3.5); tail.position.set(0, tl[2] * sz, tl[3] * sz); return [o, tail]; };
    // two rainbow neon tetras: slim, olive-silver above, the line from the eye to the adipose, red low on the back half, clear fins
    const NB = fishBody(0.36, 0.21, (x, y, z) => y > 0.78 ? 0x5e6a5a : y > 0.3 ? 0x8a9a8a : y > -0.08 ? 0x2a6aa0 : z < 0.15 ? 0xe41c28 : 0xeef4f6);/* olive back, the line, red behind, silver belly */
    const N = [], neon = sz => { const B = [], Fi = [], E = [], St = [], b = part(B, sz), fi = part(Fi, sz), e = b;
      b(NB, 0, 0, 0, 1, 1, 1, null);
      part(St, sz)(SP, 0, 0.06, 0.05, 0.228, 0.085, 0.72, 0xffffff);
      for (const k of [-1, 1]) { e(SP, k * 0.1, 0.08, 0.7, 0.085, 0.09, 0.075, 0x0a0a0c); e(SP, k * 0.165, 0.1, 0.73, 0.03, 0.034, 0.026, 0xe8f6ff); e(SP, k * 0.13, 0.16, 0.7, 0.06, 0.028, 0.05, 0x3a9cff); fi(FIN, k * 0.2, -0.15, 0.42, 1, 0.3, 0.28, 0xeef2f4, 0.3, 0, -k * 1.9); }
      fi(FIN, 0, 0.3, 0.08, 1, 0.38, 0.36, 0xdfe6ea); fi(FIN, 0, -0.28, -0.02, 1, -0.3, 0.55, 0xeadcdc); fi(FIN, 0, 0.3, -0.62, 1, 0.12, 0.12, 0xc8d0d4);/* dorsal, the long anal, adipose */
      const [o, tail] = kit(sz, B, Fi, E, St, bodyM, [0.5, 0.6, 0, -0.9], 0xe8dede);
      const f = { o, tail, p: new THREE.Vector3(AU0 + (rn() - 0.5) * 0.12, FY + gY + 0.1 + rn() * 0.04, AV0 + (rn() - 0.5) * 0.05), vel: new THREE.Vector3(rn() - 0.5, 0, rn() - 0.5).multiplyScalar(0.03), dart: 0, pk: 0, li: -1, tg: new THREE.Vector3(), ph: rn() * 6, yaw: 0, pitch: 0 }; o.position.copy(f.p); N.push(f); };
    neon(0.0088); neon(0.0084);
    // two albino pygmy corys: pale pink, the gills pinker, red eyes high on the head, barbels, the tall dorsal and the little adipose
    const CB = fishBody(0.4, 0.31, (x, y) => y < -0.5 ? 0xfff8f4 : Math.abs(y - 0.25) < 0.08 ? 0xecc0b8 : 0xf4e6e0);
    const C = [], cory = sz => { const B = [], Fi = [], E = [], b = part(B, sz), fi = part(Fi, sz), e = b;
      b(CB, 0, 0.02, -0.12, 1, 1, 0.95, null); b(SP, 0, 0.16, 0.12, 0.3, 0.3, 0.5, 0xf4e6e0); b(SP, 0, 0.0, 0.45, 0.33, 0.4, 0.45, 0xf2d4cc); b(SP, 0, -0.17, 0.74, 0.22, 0.18, 0.26, 0xf6e4dc); b(SP, 0, -0.2, 0.1, 0.3, 0.2, 0.7, 0xfff8f4);/* body, the hump in front of the dorsal, head (blood through the gill plates), the sloped snout, flat belly */
      for (const k of [-1, 1]) { b(SP, k * 0.06, 0.1, -0.12, 0.3, 0.035, 0.72, 0xecc0b8);/* where the two rows of plates meet */
        e(SP, k * 0.25, 0.12, 0.55, 0.075, 0.08, 0.075, 0xff1430); e(SP, k * 0.3, 0.15, 0.58, 0.022, 0.022, 0.02, 0xffffff);
        for (const j of [0, 1]) b(CY8, k * (0.05 + j * 0.07), -0.3, 0.93 - j * 0.06, 0.02, 0.2, 0.02, 0xf4d4cc, -0.9, 0, k * 0.5);/* the barbels */
        fi(FIN, k * 0.26, -0.26, 0.42, 1, 0.42, 0.3, 0xf4e6e0, 0.2, 0, -k * 1.85); fi(FIN, k * 0.15, -0.33, -0.05, 1, 0.25, 0.2, 0xf4e6e0, 0.1, 0, -k * 2.0); }/* pectorals (they prop it on the sand), pelvics */
      fi(FIN, 0, 0.42, 0.2, 1, 0.62, 0.4, 0xf6eae6); fi(FIN, 0, 0.34, -0.6, 1, 0.14, 0.16, 0xf0d8d2); fi(FIN, 0, -0.28, -0.5, 1, -0.18, 0.25, 0xf4e6e0);
      const [o, tail] = kit(sz, B, Fi, E, null, coryM, [0.55, 0.5, 0.05, -0.95], 0xf4e4de);
      const u = AU0 + (C.length ? 0.06 : -0.02), v = AV0 + 0.03, c = { o, tail, p: new THREE.Vector3(u, sand(u, v), v), a: new THREE.Vector3(), tg: new THREE.Vector3(), s: 'sit', t: 1 + rn() * 3, d: 1, hh: 0, gulp: 20 + rn() * 40, pk: 0, ph: rn() * 6, yaw: rn() * TAU, pitch: 0 }; o.position.copy(c.p); C.push(c); };
    cory(0.0075); cory(0.0071);
    const other = c => C[0] === c ? C[1] : C[0];
    const hop = c => { let u, v, n = 0; do { const a = Math.random() * TAU, r = 0.02 + Math.random() * 0.04; u = c.p.x + Math.sin(a) * r; v = c.p.z + Math.cos(a) * r; if (Math.random() < 0.35) { u = (u + other(c).p.x) / 2; v = (v + other(c).p.z) / 2; } } while (!free(u, v) && ++n < 20);/* (they like company) */
      if (n >= 20) { u = AU0; v = AV0 + 0.03; } c.s = 'hop'; c.a.copy(c.p); c.tg.set(u, sand(u, v), v); c.d = c.t = 0.5 + Math.hypot(u - c.p.x, v - c.p.z) * 12; c.hh = 0.006 + Math.random() * 0.01; };
    const land = c => { c.s = Math.random() < 0.5 ? 'sit' : 'sift'; c.t = 1.5 + Math.random() * 4; c.pk = 0.2; puff(c.p.x, sand(c.p.x, c.p.z) - 0.002, c.p.z, 4 + (Math.random() * 3 | 0)); };
    const up = c => { c.s = 'up'; c.gulp = 45 + Math.random() * 60; const o = other(c); if ((o.s === 'sit' || o.s === 'sift') && Math.random() < 0.35) { o.s = 'up'; o.gulp = 45 + Math.random() * 60; } };/* often the other goes too */
    // sand puffs where a cory settles or sifts: a few grains of silt, out and up, and down again
    const PN = 28, pm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshLambertMaterial({ color: 0x8a7a64, transparent: true, opacity: 0.3, depthWrite: false }), PN), PP = []; pm.frustumCulled = false; pm.renderOrder = 3.5; g.add(pm);
    for (let k = 0; k < PN; k++) PP.push({ l: 0, L: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0 });
    let pi = 0; const puff = (x, y, z, n, k = 1) => { for (let j = 0; j < n; j++) { const q = PP[pi++ % PN]; q.l = q.L = 0.8 + Math.random() * 0.8; q.p.set(x, y, z); q.v.set((Math.random() - 0.5) * 0.03 * k, (0.01 + Math.random() * 0.02) * k, (Math.random() - 0.5) * 0.03 * k); q.s = 0.0012 + Math.random() * 0.0012; } };
    // a nerite on the back glass, grazing: zebra-striped shell, the pale foot, two feelers; slow, and it stops a while now and then
    const sn = (() => { const sg = new THREE.SphereGeometry(1, 18, 12), q = sg.attributes.position, cl = new Float32Array(q.count * 3), cc = new THREE.Color(), A = new THREE.Color(0xa08a34), Bk = new THREE.Color(0x15120a);
      for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k) + 0.6, s = Math.sin(Math.atan2(y, x) * 9 + Math.hypot(x, y) * 8); cc.copy(A).lerp(Bk, Math.min(1, Math.max(0, s * 2 + 0.3))); cc.toArray(cl, k * 3); }
      sg.setAttribute('color', new THREE.BufferAttribute(cl, 3)); const L = [{ g: sg, m: mat(0, -0.001, 0.0028, 0, 0, 0, 0.0055, 0.0062, 0.0033), c: null }, { g: SP, m: mat(0, 0.0012, 0.0008, 0, 0, 0, 0.0042, 0.0062, 0.0012), c: 0x8e887c }];
      for (const k of [-1, 1]) L.push({ g: CY8, m: mat(k * 0.0014, 0.0072, 0.0012, 0, 0, -k * 0.45, 0.0003, 0.0032, 0.0003), c: 0x7a746a });
      const o = new THREE.Mesh(mergeParts(L), bodyM); g.add(o); return { o, u: x0 + 0.2, y: gY + 0.11, a: 0.5, sp: 0, t: 2 }; })();
    // a fine, steady stream off the air stone
    // (2026-12-06) and the filter's: its water spilling off the lip in a thin falling sheet, driving fine bubbles down under the surface that
    // drift off into the tank and rise again (the last 18 of the set, o)
    const BN = 58, bm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xf4feff, transparent: true, opacity: 0.8, depthWrite: false }), BN), BB = []; bm.frustumCulled = false; bm.renderOrder = 4; g.add(bm);
    for (let k = 0; k < BN; k++) BB.push(k < 40 ? { y: gY + 0.042 + (k / BN) * (wy - gY - 0.045), s: 0.0007 + rn() * 0.0008, sp: 0.1 + rn() * 0.05, ph: rn() * 6 } : { o: 1, a: rn(), L: 1.2 + rn(), D: 0.03 + rn() * 0.05, zo: (rn() - 0.5) * 0.05, s: 0.0005 + rn() * 0.0006, ph: rn() * 6 });
    {const m = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.017), wfx('float s=0.55+0.45*sin(vU.x*120.0+sin(vU.x*41.0)*2.0);float f=fract(vU.y*2.0+uT*3.2+sin(vU.x*37.0)*0.4);float st=smoothstep(0.0,0.3,f)*smoothstep(1.0,0.6,f),e=smoothstep(0.0,0.14,vU.x)*smoothstep(1.0,0.86,vU.x);gl_FragColor=vec4(0.86,0.96,1.0,(0.16+0.34*st*s)*e);', false, THREE.DoubleSide));
      m.rotation.y = PI / 2; m.position.set(x1 - 0.0195, FY + wy + 0.0065, AV0 - 0.01); m.renderOrder = 3.5; g.add(m); }
    // three cherry shrimp picking over the sand: red, the carapace and five tail segments arching down to the fan, a pale line down the
    // back, long feelers, thin legs; one instanced set. They walk a few cm, stop and pick (bobbing), and walk on
    const SH = [], sp_ = (geo, x, y, z, sx, sy, sz, c, rx = 0) => SH.push({ g: geo, m: mat(x, y, z, rx, 0, 0, sx, sy, sz), c }), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
    const srod = (a, b, r, c) => { _d.subVectors(b, a); const l = _d.length(); SH.push({ g: CY8, m: new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, _d.normalize()), new THREE.Vector3(r, l, r)), c }); };
    sp_(SP, 0, 0.0024, 0.0018, 0.0013, 0.0014, 0.0026, 0xc81c1c); sp_(SP, 0, 0.0037, 0.0012, 0.0005, 0.0002, 0.0014, 0xf0c8b8); srod(_a.set(0, 0.0028, 0.004), _b.set(0, 0.0033, 0.0068), 0.00025, 0xd83030);
    for (let k = 0; k < 5; k++) sp_(SP, 0, 0.0026 - k * k * 0.00011, -0.0008 - k * 0.0014, 0.0012 - k * 0.00012, 0.0013 - k * 0.00013, 0.0009, k % 2 ? 0xc01818 : 0xd42a2a, 0.15 * k);
    sp_(SP, 0, 0.0007, -0.0076, 0.0015, 0.00025, 0.0011, 0xe03a3a, 0.3);
    for (const e of [-1, 1]) { sp_(SP, e * 0.0009, 0.0029, 0.0038, 0.00045, 0.00045, 0.00045, 0x1a0a0a); srod(_a.set(e * 0.0004, 0.003, 0.0045), _b.set(e * 0.003, 0.0055, 0.014), 0.00009, 0xd04040);
      for (let k = 0; k < 5; k++) srod(_a.set(e * 0.0007, 0.0016, 0.003 - k * 0.0011), _b.set(e * 0.0022, 0, 0.0035 - k * 0.0012), 0.00012, 0xd84040); }
    const shM = sheen(selfLit(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x200404 }), 0.6), '1.0,0.55,0.5', 0.3), NS = 3, smI = new THREE.InstancedMesh(mergeParts(SH), shM, NS); smI.frustumCulled = false; g.add(smI);
    const gsy = (u, v) => FY + gY + 0.0195 + 0.022 * (0.5 - (v - AV0) / (TD - 0.008)), SR = [[AU0 + 0.02, AV0 + 0.03], [AU0 + 0.09, AV0 + 0.01], [AU0 - 0.07, AV0 + 0.04]].map(([u, v]) => ({ p: new THREE.Vector3(u, gsy(u, v), v), yaw: rn() * TAU, s: 'pick', t: 1 + rn() * 3, tu: u, tv: v, pitch: 0, ph: rn() * 6 }));
    // motes drifting in the water column, catching the light now and then
    const DN = 70, dp = new Float32Array(DN * 3), dc = new Float32Array(DN * 3), DD = [], dg = new THREE.BufferGeometry();
    for (let k = 0; k < DN; k++) DD.push({ x: x0 + 0.01 + rn() * (TW - 0.02), y: gY + 0.04 + rn() * (wy - gY - 0.05), z: z0 + 0.01 + rn() * (TD - 0.02), ph: rn() * 6, w: 0.3 + rn() });
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3).setUsage(THREE.DynamicDrawUsage)); dg.setAttribute('color', new THREE.BufferAttribute(dc, 3).setUsage(THREE.DynamicDrawUsage));
    {const m = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.0011, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 3.6; g.add(m); }
    sd = sd0; for (let k = 0; k < 100; k++) rn();
    const lo = new THREE.Vector3(x0 + 0.022, FY + gY + 0.065, z0 + 0.02), hi = new THREE.Vector3(x1 - 0.022, FY + wy - 0.02, z1 - 0.018), lo2 = new THREE.Vector3(x0 + 0.012, FY + gY + 0.035, z0 + 0.01), hi2 = new THREE.Vector3(x1 - 0.012, FY + wy - 0.008, z1 - 0.01);
    const cen = new THREE.Vector3(), ali = new THREE.Vector3(), st = new THREE.Vector3(), tv = new THREE.Vector3(), w3 = new THREE.Vector3(), PK = LS.map((q, i) => i).filter(i => !LS[i].stem || LS[i].f > 0.35); let T = 0;/* PK: leaves worth a peck */
    // ribbons of vallisneria along the back glass, up to the surface and laid over along it, and tufts of hairgrass in the front: one
    // instanced set, every blade tapering and swaying in the vertex shader (its own phase from its instance), darker at the foot
    {const BL = new THREE.PlaneGeometry(1, 1, 1, 7).translate(0, 0.5, 0), GB = [], gy = (u, v) => gY + 0.018 + 0.022 * (0.5 - (v - AV0) / (TD - 0.008));
      for (let k = 0; k < 26; k++) { const u = x0 + 0.012 + ar() * 0.24, v = z0 + 0.008 + ar() * 0.022, y = gy(u, v); if (u > x1 - 0.05) continue; GB.push([u, y, v, ar() * TAU, 0.1 * (ar() - 0.5), 0.0035 + ar() * 0.0025, Math.min(wy - y - 0.004, 0.11 + ar() * 0.1), [0x4a7a2a, 0x5a8a34, 0x3e6a26, 0x6a9a3a][k % 4]]); }
      for (const [tu, tv] of [[AU0 - 0.03, z1 - 0.025], [AU0 + 0.02, z1 - 0.02], [AU0 + 0.06, z1 - 0.035], [AU0 - 0.075, z1 - 0.02], [AU0 + 0.1, z1 - 0.022]]) for (let k = 0; k < 9; k++) { const u = tu + (ar() - 0.5) * 0.016, v = tv + (ar() - 0.5) * 0.012; GB.push([u, gy(u, v), v, ar() * TAU, (ar() - 0.5) * 0.7, 0.0011 + ar() * 0.0005, 0.018 + ar() * 0.022, [0x5a9a3a, 0x6aaa44, 0x4a8a30][k % 3]]); }
      const gmt = selfLit(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x0c160a }), 0.9), o0 = gmt.onBeforeCompile;
      gmt.onBeforeCompile = (sh, r) => { o0(sh, r); sh.uniforms.uT = uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float h=position.y,ph=float(gl_InstanceID)*1.37;transformed.x*=1.0-0.7*h;transformed.z+=(sin(uT*0.9+ph)*0.22+sin(uT*2.3+ph*1.7)*0.05)*h*h;transformed.x+=sin(uT*0.7+ph*0.5)*0.06*h*h;vH=h;}');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=0.5+0.65*vH;'); };
      gmt.customProgramCacheKey = () => 'aqgrass';
      const gim = new THREE.InstancedMesh(BL, gmt, GB.length), cc = new THREE.Color(); GB.forEach(([u, y, v, yaw, lean, w, l, c], i) => { O.position.set(u, FY + y, v); O.rotation.set(lean, yaw, 0, 'YXZ'); O.scale.set(w, l, l); O.updateMatrix(); gim.setMatrixAt(i, O.matrix); gim.setColorAt(i, cc.set(c)); });
      gim.instanceMatrix.needsUpdate = gim.instanceColor.needsUpdate = true; gim.frustumCulled = false; g.add(gim); }
    // a school of six ember tetras: little glowing orange fish, one instanced set; their bodies flex and their tails beat in the vertex
    // shader (ap: the beat's phase, aw: how hard, both per fish); each picks its own way through the tank, now and then tagging the lead
    {const EB = [], e = (geo, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => EB.push({ g: geo, m: mat(x, y, z, rx, ry, rz, sx, sy, sz), c });
      e(fishBody(0.33, 0.18, (x, y, z) => y > 0.7 ? 0xe0541a : y < -0.45 ? 0xffa070 : Math.abs(y - 0.2) < 0.1 && z > -0.6 ? 0xffb07a : z < -0.7 ? 0xff4a14 : 0xff6a24), 0, 0, 0, 1, 1, 1, null);
      for (const k of [-1, 1]) { e(SP, k * 0.1, 0.07, 0.68, 0.08, 0.09, 0.07, 0x140806); e(SP, k * 0.16, 0.09, 0.71, 0.028, 0.032, 0.026, 0xfff0e0); e(FIN, k * 0.18, -0.15, 0.4, 1, 0.28, 0.26, 0xffb080, 0.3, 0, -k * 1.9); }
      e(FIN, 0, 0.3, 0.02, 1, 0.42, 0.36, 0xff7a3a); e(FIN, 0, -0.28, -0.1, 1, -0.3, 0.5, 0xff8a4a); e(FORK, 0, 0, -0.85, 1, 0.55, 0.6, 0xff6a2a);
      const eg = mergeParts(EB), NE = 8, aw = new THREE.InstancedBufferAttribute(new Float32Array(NE), 1), ap = new THREE.InstancedBufferAttribute(new Float32Array(NE), 1); eg.setAttribute('aw', aw); eg.setAttribute('ap', ap);
      const emt = selfLit(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1006 }), 0.8), o0 = emt.onBeforeCompile;
      emt.onBeforeCompile = (sh, r) => { o0(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aw;attribute float ap;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float bz=clamp(0.3-position.z,0.0,1.8);transformed.x+=sin(ap-position.z*2.4)*aw*bz*bz*0.35;}'); };
      emt.customProgramCacheKey = () => 'aqember'; sheen(emt, '1.0,0.62,0.3', 0.3);
      const em = new THREE.InstancedMesh(eg, emt, NE); em.frustumCulled = false; g.add(em);
      const lo3 = new THREE.Vector3(x0 + 0.025, FY + gY + 0.06, z0 + 0.022), hi3 = new THREE.Vector3(x1 - 0.03, FY + wy - 0.015, z1 - 0.018), pick = (f, near) => { if (near) f.tg.copy(near).add(w3.set((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.03)); else f.tg.set(lo3.x + Math.random() * (hi3.x - lo3.x), lo3.y + Math.random() * (hi3.y - lo3.y), lo3.z + Math.random() * (hi3.z - lo3.z)); f.tg.clamp(lo3, hi3); f.t = 2 + Math.random() * 5; f.cs = 0.018 + Math.random() * 0.03; };
      const EM = []; for (let k = 0; k < NE; k++) { const f = { p: new THREE.Vector3(AU0 + (ar() - 0.5) * 0.15, FY + gY + 0.09 + ar() * 0.06, AV0 + (ar() - 0.5) * 0.06), vel: new THREE.Vector3(ar() - 0.5, 0, ar() - 0.5).multiplyScalar(0.02), tg: new THREE.Vector3(), t: 0, cs: 0.03, ph: ar() * 6, yaw: 0, pitch: 0, s: 0.0078 + ar() * 0.0015 }; pick(f); EM.push(f); }
      const dv = new THREE.Vector3(), sv = new THREE.Vector3(), cE = new THREE.Vector3(), aE = new THREE.Vector3(), cw = new THREE.Vector3();
      FURN.anim.push(dt => { dt = Math.min(dt, 0.05); cE.set(0, 0, 0); aE.set(0, 0, 0); for (const f of EM) { cE.add(f.p); aE.add(f.vel); } cE.multiplyScalar(1 / NE); aE.multiplyScalar(1 / NE);/* (a school: they keep to the others and swim their way) */
        EM.forEach((f, i) => { f.t -= dt; if (f.t <= 0 || f.p.distanceTo(f.tg) < 0.012) pick(f, i && Math.random() < 0.45 ? EM[0].p : null); if (Math.random() < dt * 0.08) { f.cs = 0.09; f.t = Math.min(f.t, 0.5); }/* a dart */
          dv.copy(f.tg).sub(f.p).normalize().multiplyScalar(f.cs); sv.set(0, 0, 0); for (const o of EM) if (o !== f) { const d = f.p.distanceTo(o.p); if (d < 0.016) sv.addScaledVector(w3.copy(f.p).sub(o.p), (0.016 - d) * 40); } if (i) sv.addScaledVector(cw.copy(cE).sub(f.p), 0.3).addScaledVector(aE, 0.45);
          const ry = (f.p.x - (x0 + 0.1)) / 0.09, rz = (f.p.z - (z0 + 0.05)) / 0.07; if (ry * ry + rz * rz < 1 && f.p.y < FY + gY + 0.11) sv.y += 0.03;/* over the rocks and the wood, not through them */
          f.vel.addScaledVector(dv.add(sv).sub(f.vel), Math.min(1, dt * 2.2)); f.p.addScaledVector(f.vel, dt); f.p.clamp(lo3, hi3); f.cs += (0.025 - f.cs) * dt * 0.8;
          const sp = f.vel.length(), ty = Math.atan2(f.vel.x, f.vel.z), tp = -Math.atan2(f.vel.y, Math.hypot(f.vel.x, f.vel.z)) * 0.6; let d = ty - f.yaw; d -= Math.round(d / TAU) * TAU; f.yaw += d * Math.min(1, dt * 6); f.pitch += (tp - f.pitch) * Math.min(1, dt * 4);
          f.ph += dt * (9 + sp * 320); ap.array[i] = f.ph; aw.array[i] = Math.min(0.55, 0.12 + sp * 5);
          O.position.copy(f.p); O.rotation.set(f.pitch, f.yaw, 0, 'YXZ'); O.scale.setScalar(f.s); O.updateMatrix(); em.setMatrixAt(i, O.matrix); });
        em.instanceMatrix.needsUpdate = ap.needsUpdate = aw.needsUpdate = true; O.scale.setScalar(1); }); }
    FURN.anim.push(dt => { dt = Math.min(dt, 0.05); T += dt; uT.value = T;
      LS.forEach((q, i) => { if (q.stem) { const s = q.stem, bend = Math.sin(T * 0.9 + s.ph) * 0.07 + 0.04, hh = s.h * q.f; const pu = s.b[0] + Math.sin(s.yaw) * Math.sin(bend) * hh, pv = s.b[2] + Math.cos(s.yaw) * Math.sin(bend) * hh, py = s.b[1] + Math.cos(bend) * hh;
          if (q.f === 0) { O.position.set(s.b[0], FY + s.b[1], s.b[2]); O.rotation.set(bend, s.yaw, 0); } else { O.position.set(pu, FY + py, pv); O.rotation.set(q.tilt + Math.sin(T * 1.7 + i) * 0.08, q.yaw, 0); } }
        else { O.position.set(q.p[0], FY + q.p[1] + (q.lift || 0), q.p[2]); O.rotation.set(q.tilt + Math.sin(T * 1.2 + q.ph) * q.amp, q.yaw + Math.sin(T * 0.7 + q.ph) * q.amp * 0.6, 0); }
        O.scale.set(q.w, q.l, 1); O.updateMatrix(); lm.setMatrixAt(i, O.matrix); for (const f of N) if (f.li === i) f.tg.set(0, 0.6, 0).applyMatrix4(O.matrix); }); lm.instanceMatrix.needsUpdate = true;
      // the neons keep together and line up, mid-water, off the glass; now and then one darts, or goes to pick at a leaf (the other tags along)
      cen.copy(N[0].p).add(N[1].p).multiplyScalar(0.5); ali.copy(N[0].vel).add(N[1].vel).multiplyScalar(0.5);
      for (const f of N) { const o = N[0] === f ? N[1] : N[0]; st.set(Math.sin(T * 0.6 + f.ph) * 0.02, Math.sin(T * 0.45 + f.ph * 2) * 0.012, Math.cos(T * 0.5 + f.ph) * 0.02);
        if (f.pk > 0) { f.pk -= dt; tv.copy(f.tg).sub(f.p); const d = tv.length(); tv.multiplyScalar(1 / Math.max(d, 1e-4));
          if (d > 0.014) st.addScaledVector(tv, 0.3).addScaledVector(f.vel, -1);
          else { w3.copy(f.tg).addScaledVector(tv, -(0.0075 + 0.005 * Math.max(0, Math.sin(T * 8 + f.ph)))); f.p.lerp(w3, Math.min(1, dt * 7)); f.vel.copy(tv).multiplyScalar(0.009); st.set(0, 0, 0); }/* nosing in, picking */
          if (f.pk <= 0) f.li = -1; }
        else { st.addScaledVector(tv.copy(cen).sub(f.p), 0.6).addScaledVector(w3.copy(ali).sub(f.vel), 0.5); st.y += (FY + gY + 0.115 + Math.sin(T * 0.2 + f.ph) * 0.025 - f.p.y) * 0.5;
          for (const ax of ['x', 'y', 'z']) { const m = ax === 'y' ? 0.02 : 0.025; if (f.p[ax] < lo[ax] + m) st[ax] += (lo[ax] + m - f.p[ax]) * 6; if (f.p[ax] > hi[ax] - m) st[ax] -= (f.p[ax] - hi[ax] + m) * 6; }
          if (o.pk <= 0 && f.dart <= 0 && Math.random() < dt * 0.05) { f.pk = 1.6 + Math.random() * 2.2; f.li = PK[(Math.random() * PK.length) | 0]; } }
        const dd = f.p.distanceTo(o.p); if (dd < 0.022) st.addScaledVector(tv.copy(f.p).sub(o.p), (0.022 - dd) * 60);
        if (f.pk <= 0 && f.dart <= 0 && Math.random() < dt * 0.1) { f.dart = 0.35; f.vel.add(tv.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.3, Math.random() - 0.5).normalize().multiplyScalar(0.09)); }
        f.dart -= dt; f.vel.addScaledVector(st, dt); const sp = f.vel.length(), cap = f.dart > 0 ? 0.13 : f.pk > 0 ? 0.05 : 0.035; if (sp > cap) f.vel.multiplyScalar(cap / sp); if (sp < 0.006) f.vel.multiplyScalar(0.006 / Math.max(sp, 1e-4));
        f.p.addScaledVector(f.vel, dt); f.p.clamp(lo2, hi2);
        const ty = Math.atan2(f.vel.x, f.vel.z), tp = -Math.atan2(f.vel.y, Math.hypot(f.vel.x, f.vel.z)) * 0.6; let dy = ty - f.yaw; dy -= Math.round(dy / TAU) * TAU; f.yaw += dy * Math.min(1, dt * 8); f.pitch += (tp - f.pitch) * Math.min(1, dt * 5);
        f.o.position.copy(f.p); f.o.rotation.set(f.pitch, f.yaw, Math.sin(f.ph * 0.5) * 0.04, 'YXZ'); f.ph += dt * (8 + sp * 260); f.tail.rotation.y = Math.sin(f.ph) * (0.25 + sp * 6); }
      // the corys: sit, sift nose-down along the sand, hop a few cm and settle in a puff, and now and then dash up for a gulp of air
      for (const c of C) { c.t -= dt; c.gulp -= dt; const gy = sand(c.p.x, c.p.z); let tp = 0.05, tw = 3;
        if (c.s === 'sit' || c.s === 'sift') { const sf = c.s === 'sift';
          if (sf) { const nu = c.p.x + Math.sin(c.yaw) * 0.005 * dt, nv = c.p.z + Math.cos(c.yaw) * 0.005 * dt; if (free(nu, nv)) { c.p.x = nu; c.p.z = nv; } else c.t = 0; c.yaw += Math.sin(T * 1.3 + c.ph) * dt * 0.7; tp = 0.4 + Math.sin(T * 11 + c.ph) * 0.06; tw = 9;
            if ((c.pk -= dt) < 0) { c.pk = 0.3 + Math.random() * 0.6; puff(c.p.x + Math.sin(c.yaw) * 0.007, gy - 0.002, c.p.z + Math.cos(c.yaw) * 0.007, 1 + (Math.random() * 2 | 0), 0.5); } }
          c.p.y += (gy + (sf ? 0.0006 : 0) - c.p.y) * Math.min(1, dt * 6);
          if (c.t <= 0) { if (c.gulp <= 0) up(c); else if (Math.random() < 0.5) hop(c); else { c.s = sf ? 'sit' : 'sift'; c.t = sf ? 1.5 + Math.random() * 4 : 2 + Math.random() * 4; } } }
        else if (c.s === 'hop') { const k = 1 - Math.max(0, c.t) / c.d; c.p.lerpVectors(c.a, c.tg, k * k * (3 - 2 * k)); c.p.y += Math.sin(k * PI) * c.hh; tw = 16; tp = -Math.cos(k * PI) * 0.35; if (c.t <= 0) land(c); }
        else if (c.s === 'up') { tv.set(c.p.x, FY + wy - 0.006, c.p.z).sub(c.p); const d = tv.length(); c.p.addScaledVector(tv, Math.min(1, 0.15 * dt / Math.max(d, 1e-4))); tp = -1.25; tw = 26;
          if (d < 0.002) { c.s = 'top'; c.t = 0.25; uR.value.set(c.p.x - AU0 + SW / 2, SD / 2 - (c.p.z - AV0), T, 0); } }
        else if (c.s === 'top') { tp = -1.3; tw = 20; if (c.t <= 0) { let u, v, n = 0; do { u = c.p.x + (Math.random() - 0.5) * 0.08; v = c.p.z + (Math.random() - 0.5) * 0.05; } while (!free(u, v) && ++n < 20); if (n >= 20) { u = AU0; v = AV0 + 0.03; } c.s = 'down'; c.tg.set(u, sand(u, v), v); } }
        else { tv.copy(c.tg).sub(c.p); const d = tv.length(); c.p.addScaledVector(tv, Math.min(1, 0.045 * dt / Math.max(d, 1e-4))); tp = 0.45; tw = 6; if (d < 0.0015) land(c); }/* sinking back, gliding */
        if ((c.s === 'hop' || c.s === 'down') && Math.hypot(c.tg.x - c.p.x, c.tg.z - c.p.z) > 0.003) { let dy = Math.atan2(c.tg.x - c.p.x, c.tg.z - c.p.z) - c.yaw; dy -= Math.round(dy / TAU) * TAU; c.yaw += dy * Math.min(1, dt * 6); }
        c.pitch += (tp - c.pitch) * Math.min(1, dt * 5); c.ph += dt * tw; c.o.position.copy(c.p); c.o.rotation.set(c.pitch, c.yaw, 0, 'YXZ'); c.tail.rotation.y = Math.sin(c.ph) * (c.s === 'sit' ? 0.08 : 0.35); }
      PP.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.v.multiplyScalar(Math.exp(-dt * 2.5)); q.v.y -= 0.006 * dt; q.p.addScaledVector(q.v, dt); const k = Math.max(0, q.l / q.L); O.position.copy(q.p); O.scale.setScalar(q.s * (0.5 + (1 - k) * 1.5) * Math.min(1, k * 4)); } else O.scale.setScalar(0);
        O.rotation.set(0, 0, 0); O.updateMatrix(); pm.setMatrixAt(i, O.matrix); }); pm.instanceMatrix.needsUpdate = true;
      {const s = sn; s.t -= dt; if (s.t < 0) { s.t = 3 + Math.random() * 8; s.sp = Math.random() < 0.3 ? 0 : 0.0012 + Math.random() * 0.0008; }/* the nerite: turning slowly, back from the edges */
        s.a += Math.sin(T * 0.23 + 1.3) * dt * 0.25; const cu = (AU0 - s.u) / (TW / 2), cy = (gY + 0.1 - s.y) / 0.06; if (Math.abs(cu) > 0.8 || Math.abs(cy) > 0.85) { let da = Math.atan2(-cu, cy) - s.a; da -= Math.round(da / TAU) * TAU; s.a += da * dt * 0.6; }
        s.u -= Math.sin(s.a) * s.sp * dt; s.y += Math.cos(s.a) * s.sp * dt; s.o.position.set(s.u, FY + s.y, z0 + 0.0016); s.o.rotation.set(0, 0, s.a); }
      BB.forEach((b, i) => { if (b.o) { b.a += dt / b.L; if (b.a >= 1) { b.a -= 1; b.D = 0.03 + Math.random() * 0.05; b.zo = (Math.random() - 0.5) * 0.05; b.s = 0.0005 + Math.random() * 0.0006; } const a = b.a, y = wy - 0.004 - b.D * (a < 0.2 ? Math.sin(a / 0.2 * PI / 2) : 1 - (a - 0.2) / 0.8);
          O.position.set(x1 - 0.022 - 0.07 * a + Math.sin(T * 9 + b.ph) * 0.001, FY + y, AV0 - 0.01 + b.zo * (0.4 + a) + Math.cos(T * 7 + b.ph) * 0.001); O.rotation.set(0, 0, 0); O.scale.setScalar(b.s * Math.min(1, a * 30) * Math.min(1, (1 - a) * 30)); O.updateMatrix(); bm.setMatrixAt(i, O.matrix); return; }
        b.y += b.sp * dt; if (b.y > wy - 0.003) { b.y -= wy - 0.003 - gY - 0.042; b.s = 0.0007 + Math.random() * 0.0008; } const h = b.y - gY, w = Math.sin(T * 11 + b.ph + b.y * 90) * (0.0006 + h * 0.012);
        O.position.set(x1 - 0.03 + w, FY + b.y, AV0 + 0.035 + Math.cos(T * 8 + b.ph) * (0.0004 + h * 0.008)); O.rotation.set(0, 0, 0); O.scale.setScalar(b.s * (1 + h * 2.5)); O.updateMatrix(); bm.setMatrixAt(i, O.matrix); }); bm.instanceMatrix.needsUpdate = true;
      SR.forEach((s, i) => { s.t -= dt; let tp = 0;/* the shrimp */
        if (s.s === 'walk') { const du = s.tu - s.p.x, dv = s.tv - s.p.z, d = Math.hypot(du, dv); let dy = Math.atan2(du, dv) - s.yaw; dy -= Math.round(dy / TAU) * TAU; s.yaw += dy * Math.min(1, dt * 3);
          if (d < 0.002 || s.t <= 0) { s.s = 'pick'; s.t = 1.5 + Math.random() * 4; } else { const k = Math.min(d, 0.007 * dt * Math.max(0, Math.cos(dy))); s.p.x += du / d * k; s.p.z += dv / d * k; } tp = 0.05 + Math.sin(T * 14 + s.ph) * 0.03; }
        else { tp = 0.2 + Math.max(0, Math.sin(T * 7 + s.ph)) * 0.12; if (s.t <= 0) { let u, v, n = 0; do { const a = Math.random() * TAU, r = 0.015 + Math.random() * 0.04; u = s.p.x + Math.sin(a) * r; v = s.p.z + Math.cos(a) * r; } while (!free(u, v) && ++n < 20); if (n < 20) { s.tu = u; s.tv = v; s.s = 'walk'; s.t = 12; } else s.t = 1; } }
        s.p.y = gsy(s.p.x, s.p.z); s.pitch += (tp - s.pitch) * Math.min(1, dt * 6); O.position.copy(s.p); O.rotation.set(s.pitch, s.yaw, 0, 'YXZ'); O.scale.setScalar(1.5); O.updateMatrix(); smI.setMatrixAt(i, O.matrix); }); smI.instanceMatrix.needsUpdate = true;
      DD.forEach((d, i) => { d.x += Math.sin(T * 0.13 + d.ph) * 0.002 * dt; d.y += (Math.sin(T * 0.17 + d.ph * 1.3) * 0.0015 - 0.0005) * dt; d.z += Math.cos(T * 0.11 + d.ph) * 0.0015 * dt; if (d.y < gY + 0.04) d.y = wy - 0.008;
        d.x = Math.min(x1 - 0.006, Math.max(x0 + 0.006, d.x)); d.z = Math.min(z1 - 0.006, Math.max(z0 + 0.006, d.z)); dp[i * 3] = d.x; dp[i * 3 + 1] = FY + d.y; dp[i * 3 + 2] = d.z;
        const b = (0.12 + 0.88 * Math.pow(Math.max(0, Math.sin(T * d.w + d.ph * 3)), 14)) * (0.45 + 0.55 * (d.y - gY) / TH); dc[i * 3] = b * 0.85; dc[i * 3 + 1] = b * 0.95; dc[i * 3 + 2] = b; });
      dg.attributes.position.needsUpdate = dg.attributes.color.needsUpdate = true; });
    /* IN ITS OWN COLOURS UNDER EVERY LOOK (2026-12-06, the owner: "i wanna see the aquarium in normal colors even in filters"): all of it (the
       water, the glass, the fish, the plants, the gravel, its light) gets a twin in NOFILT, drawn in the clear pass like the TV and the lava lamp
       and laid over the look's picture where the tank is (the frame and the counter follow the look). The twins share the meshes' geometry and
       their world matrices (and the instanced sets their instances); unlit materials are shared, the lit ones copied (the clear pass has no lamps:
       they light themselves a little more instead). One holder carries them all, its box the tank's, for the view test */
    {const MC = new Map(), twin = m => { let c = MC.get(m); if (c) return c;
        if (m.blending === THREE.AdditiveBlending) { c = m.clone(); if (m.isShaderMaterial) c.uniforms = m.uniforms; c.blending = THREE.CustomBlending; c.blendSrc = THREE.SrcAlphaFactor; c.blendDst = THREE.OneFactor; c.blendSrcAlpha = m.isMeshBasicMaterial ? THREE.OneFactor : THREE.ZeroFactor; c.blendDstAlpha = THREE.OneFactor; }/* (light added
          to what's there, never a sheet of its own: the pool on the counter stays the look's; the glow behind the back glass counts as the tank) */
        else if (!m.isMeshLambertMaterial) c = m; else { c = m.clone(); const ob = m.onBeforeCompile.bind(m), ck = m.customProgramCacheKey.bind(m);
        c.onBeforeCompile = (sh, r) => { ob(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*0.42;'); }; c.customProgramCacheKey = () => ck() + 'nf'; } MC.set(m, c); return c; };
      const hold = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.5, TH + 0.08, TD + 0.42).translate(AU0, FY + gY + TH / 2, AV0), new THREE.MeshBasicMaterial({ visible: false })), TWN = [];
      hold.matrixAutoUpdate = hold.matrixWorldAutoUpdate = false; hold.matrixWorld = g.matrixWorld;
      for (const o0 of g.children.slice(nf0)) o0.traverse(o => { if (!o.material) return; const mt = twin(o.material), t = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, mt, o.count) : o.isPoints ? new THREE.Points(o.geometry, mt) : new THREE.Mesh(o.geometry, mt);
        if (o.isInstancedMesh) { t.instanceMatrix = o.instanceMatrix; t.instanceColor = o.instanceColor; }
        t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.matrixWorld = o.matrixWorld; t.renderOrder = o.renderOrder; t.frustumCulled = false; hold.add(t); TWN.push([o, t]); });
      NOFILT.add(hold); FURN.anim.push(() => { for (const [o, t] of TWN) { t.visible = o.visible; if (o.isInstancedMesh) t.count = o.count; } }); } }

  // ================= guitars on the walls. Each built facing +v (out of a wall that runs along u), body centre at (u, yc), on a wooden hanger
  // under the headstock. Outlines are splines through points (x across, y up the guitar, body centre at 0)
  const tort = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#7a1c10'; q.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 260; k++) { const x = rn() * 256, y = rn() * 256, r = 3 + rn() * 16; q.fillStyle = rn() < 0.6 ? `rgba(30,6,4,${0.25 + rn() * 0.4})` : `rgba(190,70,30,${0.2 + rn() * 0.3})`; q.beginPath(); q.ellipse(x, y, r * 1.6, r, rn() * 3, 0, TAU); q.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t; })();
  const TORT = new THREE.MeshLambertMaterial({ map: tort }), TORT2 = new THREE.MeshLambertMaterial({ map: tort, color: 0x5a3a30 });/* (TORT2: the Martin's darker tortoise) */
  const shp = (pts, sx = 1, sy = 1) => { const s = new THREE.Shape(); s.moveTo(pts[0][0] * sx, pts[0][1] * sy); s.splineThru(pts.slice(1).map(p => new THREE.Vector2(p[0] * sx, p[1] * sy))); return s; };
  const mirror = R => R.concat(R.slice(0, -1).reverse().map(p => [-p[0], p[1]]));
  const OUT = { dread: mirror([[0, -0.252], [0.1, -0.242], [0.17, -0.2], [0.197, -0.12], [0.19, -0.05], [0.15, 0.02], [0.134, 0.06], [0.141, 0.12], [0.144, 0.18], [0.12, 0.234], [0.06, 0.254], [0, 0.257]]).reverse(),
    tele: [[0, -0.215], [0.09, -0.205], [0.15, -0.16], [0.165, -0.08], [0.15, 0.0], [0.13, 0.05], [0.135, 0.1], [0.12, 0.14], [0.08, 0.135], [0.05, 0.15], [0.045, 0.2], [-0.045, 0.2], [-0.075, 0.198], [-0.115, 0.17], [-0.132, 0.11], [-0.125, 0.05], [-0.15, 0.0], [-0.165, -0.08], [-0.15, -0.16], [-0.09, -0.205], [0, -0.215]],
    strat: [[0, -0.225], [0.1, -0.215], [0.16, -0.16], [0.166, -0.08], [0.14, 0.0], [0.13, 0.05], [0.142, 0.11], [0.122, 0.168], [0.094, 0.17], [0.064, 0.12], [0.045, 0.14], [-0.045, 0.14], [-0.062, 0.155], [-0.082, 0.21], [-0.112, 0.214], [-0.142, 0.168], [-0.13, 0.08], [-0.146, 0.0], [-0.17, -0.08], [-0.162, -0.16], [-0.1, -0.215], [0, -0.225]] };
  OUT.pbass = [[0, -0.25], [0.11, -0.24], [0.175, -0.18], [0.18, -0.09], [0.15, -0.01], [0.14, 0.05], [0.16, 0.13], [0.148, 0.2], [0.112, 0.206], [0.08, 0.14], [0.05, 0.15], [-0.05, 0.15], [-0.07, 0.17], [-0.09, 0.25], [-0.126, 0.262], [-0.162, 0.2], [-0.146, 0.09], [-0.16, 0.0], [-0.19, -0.09], [-0.18, -0.18], [-0.11, -0.24], [0, -0.25]];/* the P-bass's long horns */
  const GUARD = { dread: [[0.03, -0.03], [0.1, -0.06], [0.135, -0.02], [0.12, 0.05], [0.075, 0.07], [0.045, 0.03], [0.03, -0.03]],
    tele: [[0.04, 0.2], [0.05, 0.14], [0.085, 0.125], [0.11, 0.08], [0.1, 0.0], [0.06, -0.04], [0.0, -0.05], [-0.06, -0.03], [-0.1, 0.02], [-0.1, 0.1], [-0.07, 0.17], [-0.04, 0.2]],
    strat: [[0.045, 0.14], [0.065, 0.11], [0.1, 0.09], [0.12, 0.02], [0.11, -0.08], [0.07, -0.13], [0.02, -0.12], [-0.03, -0.06], [-0.1, -0.02], [-0.11, 0.06], [-0.09, 0.13], [-0.045, 0.14]],
    pbass: [[0.05, 0.16], [0.08, 0.12], [0.11, 0.08], [0.12, 0.02], [0.09, -0.02], [0.04, -0.01], [0.0, 0.02], [-0.06, 0.03], [-0.12, 0.06], [-0.13, 0.13], [-0.1, 0.19], [-0.05, 0.16]] };
  const guitar = (kind, u, wv, yb, o) => { const ac = kind === 'dread', bass = kind === 'pbass', dep = ac ? 0.11 : 0.042, half = { dread: 0.254, tele: 0.208, strat: 0.22, pbass: 0.245 }[kind], yc = yb + half, v0 = wv + 0.04, top = v0 + dep + (ac ? 0.003 : 0.006);
    const joint = { dread: 0.255, tele: 0.2, strat: 0.14, pbass: 0.16 }[kind], neckL = { dread: 0.43, tele: 0.43, strat: 0.44, pbass: 0.62 }[kind], nut = yc + joint + neckL, ns = bass ? 4 : 6, nw = bass ? 0.042 : 0.044, scale = bass ? 0.864 : ac ? 0.645 : 0.648;
    const BL = ac ? woodL : pcl;
    add(BL, new THREE.ExtrudeGeometry(shp(OUT[kind]), { depth: dep, bevelEnabled: true, bevelThickness: ac ? 0.003 : 0.006, bevelSize: ac ? 0.003 : 0.006, bevelSegments: 2, curveSegments: 6 }), u, yc, v0, 1, 1, 1, o.body);
    if (o.burst) {/* the three-tone sunburst top: dark brown edge, red ring, amber middle */
      const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'), gr = q.createRadialGradient(128, 140, 6, 128, 140, 128); gr.addColorStop(0, '#e8a446'); gr.addColorStop(0.42, '#c8782c'); gr.addColorStop(0.62, '#8a2a14'); gr.addColorStop(0.82, '#3a160a'); gr.addColorStop(1, '#1c0a04'); q.fillStyle = gr; q.fillRect(0, 0, 256, 256);
      q.globalAlpha = 0.08; q.strokeStyle = '#2a1206'; for (let x = 0; x < 256; x += 3) { q.beginPath(); q.moveTo(x + rn() * 2, 0); q.lineTo(x + rn() * 4, 256); q.stroke(); }/* the grain under it */
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(2.6, 1.95); t.offset.set(0.5, 0.48);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shp(OUT[kind]), 6), new THREE.MeshPhongMaterial({ map: t, shininess: 70, specular: 0x444444 })); m.position.set(u, FY + yc, top + 0.0005); g.add(m); }
    {const m = new THREE.Mesh(new THREE.ShapeGeometry(shp(GUARD[kind]), 6), ac ? TORT2 : TORT); m.position.set(u, FY + yc, top + 0.0015); g.add(m); }
    // the neck, the fretboard and frets (dots on the electrics), the headstock with its tuners
    add(woodL, rbox(nw, neckL + 0.02, 0.022, 0.008), u, nut - neckL / 2 - 0.01, top - 0.007, 1, 1, 1, o.neck);
    const fbEnd = yc + joint - (ac ? 0.13 : 0.03); add(woodL, BX, u, (nut + fbEnd) / 2, top + 0.0065, nw, nut - fbEnd, 0.005, o.board);
    for (let n = 1; n <= (bass ? 20 : 20); n++) { const y = nut - scale * (1 - Math.pow(2, -n / 12)); if (y < fbEnd) break; add(parts, BX, u, y, top + 0.0095, nw, 0.0018, 0.0015, 0xc8c8c0); if ([3, 5, 7, 9, 15, 17].includes(n)) add(parts, CY, u, y + 0.012, top + 0.0092, 0.0028, 0.0012, 0.0028, o.dot, 0, PI / 2); if (n === 12) for (const e of [-1, 1]) add(parts, CY, u + e * 0.01, y + 0.012, top + 0.0092, 0.0028, 0.0012, 0.0028, o.dot, 0, PI / 2); }
    add(parts, BX, u, nut, top + 0.009, nw, 0.005, 0.006, 0xece4d0);/* the nut */
    const hy = nut + 0.09; if (ac) { add(woodL, rbox(0.085, 0.18, 0.016, 0.01), u, hy, top - 0.008, 1, 1, 1, o.head); for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { add(parts, CY, u + e * 0.026, hy - 0.05 + k * 0.045, top + 0.006, 0.005, 0.012, 0.005, CHR, 0, PI / 2); add(parts, rbox(0.02, 0.014, 0.006, 0.003), u + e * 0.055, hy - 0.05 + k * 0.045, top - 0.008, 1, 1, 1, CHR); } add(lit, BX, u, hy + 0.07, top + 0.0005, 0.04, 0.008, 0.001, 0xd8c890); }
    else { const hw = bass ? 0.085 : kind === 'strat' ? 0.08 : 0.065, hl = bass ? 0.21 : 0.18, sh = kind === 'tele' ? 0.008 : 0.016; add(woodL, rbox(hw, hl, 0.014, 0.012), u + sh, nut + hl / 2, top - 0.006, 1, 1, 1, o.neck);
      for (let k = 0; k < ns; k++) { const y = nut + 0.03 + k * (hl - 0.05) / (ns - 1); add(parts, CY, u - hw / 2 + sh + 0.016, y, top + 0.004, bass ? 0.006 : 0.004, 0.014, bass ? 0.006 : 0.004, CHR, 0, PI / 2); add(parts, rbox(bass ? 0.03 : 0.018, bass ? 0.02 : 0.012, 0.005, 0.003), u - hw / 2 + sh - 0.012, y, top - 0.006, 1, 1, 1, CHR); } add(lit, BX, u + sh + 0.012, nut + hl * 0.62, top + 0.002, 0.012, 0.04, 0.001, 0x1a1a1a); }
    // the bridge, pickups, knobs; the strings
    const by = yc - (ac ? 0.12 : bass ? 0.16 : 0.15);
    if (ac) { add(parts, CY, u, yc + 0.07, top + 0.0004, 0.05, 0.001, 0.05, 0x0c0806, 0, PI / 2); add(lit, CY, u, yc + 0.07, top + 0.0003, 0.058, 0.001, 0.058, 0x6a4a30, 0, PI / 2); add(woodL, rbox(0.15, 0.03, 0.008, 0.003), u, by, top + 0.004, 1, 1, 1, o.board); add(parts, BX, u, by + 0.006, top + 0.009, 0.07, 0.003, 0.003, 0xf0ead8); for (let k = 0; k < 6; k++) add(parts, SP, u - 0.025 + k * 0.01, by - 0.006, top + 0.009, 0.0025, 0.0025, 0.0025, 0xf0ead8); }
    else { add(parts, rbox(bass ? 0.075 : 0.07, 0.04, 0.008, 0.002), u, by, top + 0.004, 1, 1, 1, CHR);
      const pk = (y, w, c, slant = 0) => add(parts, rbox(w, 0.018, 0.008, 0.004), u, y, top + 0.005, 1, 1, 1, c, 0, 0, slant);
      if (kind === 'strat') { pk(yc + 0.07, 0.07, 0xf0eee6); pk(yc + 0.01, 0.07, 0xf0eee6); pk(by + 0.04, 0.07, 0xf0eee6, 0.12); for (let k = 0; k < 3; k++) add(parts, CY, u + 0.06 + k * 0.022, by + 0.02 - k * 0.03, top + 0.008, 0.008, 0.012, 0.008, 0xf0eee6, 0, PI / 2); add(parts, BX, u + 0.04, by + 0.04, top + 0.006, 0.004, 0.022, 0.004, 0xf0eee6, 0, 0, 0.5); }
      else if (kind === 'tele') { add(parts, rbox(0.05, 0.022, 0.008, 0.008), u, yc + 0.12, top + 0.005, 1, 1, 1, CHR); add(parts, rbox(0.085, 0.1, 0.004, 0.006), u, by + 0.01, top + 0.002, 1, 1, 1, CHR); pk(by + 0.035, 0.065, 0x1a1a1a, 0.15); add(parts, rbox(0.025, 0.12, 0.004, 0.008), u + 0.1, yc - 0.1, top + 0.001, 1, 1, 1, CHR, 0, 0, 0.35); for (let k = 0; k < 2; k++) add(parts, CY, u + 0.11 - k * 0.02, yc - 0.12 + k * 0.045, top + 0.008, 0.009, 0.014, 0.009, CHR, 0, PI / 2); }
      else { add(parts, rbox(0.04, 0.02, 0.009, 0.004), u - 0.015, yc + 0.035, top + 0.005, 1, 1, 1, 0x141414); add(parts, rbox(0.04, 0.02, 0.009, 0.004), u + 0.017, yc + 0.012, top + 0.005, 1, 1, 1, 0x141414); add(parts, rbox(0.03, 0.12, 0.004, 0.008), u + 0.1, yc - 0.1, top + 0.001, 1, 1, 1, CHR, 0, 0, 0.35); for (let k = 0; k < 2; k++) add(parts, CY, u + 0.11 - k * 0.022, yc - 0.12 + k * 0.05, top + 0.008, 0.01, 0.014, 0.01, 0x141414, 0, PI / 2); } }
    for (let k = 0; k < ns; k++) { const f = (k / (ns - 1) - 0.5), sb = ac ? 0.052 : bass ? 0.056 : 0.052, sn = nw * 0.8; rod(parts, u + f * sb, by + 0.004, top + 0.011, u + f * sn, nut, top + 0.011, bass ? 0.0011 : 0.0007, 0xd8d6cc); }
    // the hanger: a walnut plate on the wall, a short arm, the padded yoke the headstock rests in
    add(woodL, rbox(0.05, 0.12, 0.015, 0.006), u, nut - 0.02, wv + 0.0075, 1, 1, 1, WAL); rod(parts, u, nut - 0.03, wv + 0.012, u, nut - 0.03, top - 0.012, 0.005, BLK); for (const e of [-1, 1]) rod(parts, u + e * 0.032, nut - 0.03, top - 0.012, u + e * 0.032, nut - 0.012, top + 0.01, 0.005, BLK); };
  // bedroom: on the wall by the closet, opposite the bed's side: the Martin D-15 (all mahogany, satin) and the sunburst P-bass
  guitar('dread', 2.62, 4.43, 0.78, { body: 0x5a2c18, neck: 0x5a2c18, board: 0x2a1810, head: 0x3a1c10, dot: 0xe8e0d0 });
  guitar('pbass', 3.18, 4.43, 0.74, { body: 0x24120a, burst: true, neck: 0xd8b070, board: 0x2a1810, dot: 0xe8e0d0 });
  // studio: on the wall at the keyboard's low end: the black Telecaster and the red Strat, both with red tortoise guards
  guitar('tele', 9.86, 5.91, 0.98, { body: 0x101012, neck: 0xd8b070, board: 0xd0a868, dot: 0x1a1a1a });
  guitar('strat', 10.24, 5.91, 0.98, { body: 0xb8141a, neck: 0xd8b070, board: 0x3a2014, dot: 0xe8e0d0 });
  // --- the yellow tweed-style jazz combo on the floor under them, a cable curling off it to the Strat
  {const u = 9.86, v = 6.06, W = 0.42, H = 0.4, D = 0.24, Y = 0xe2b83a;
    add(fabL, rbox(W, H, D, 0.03), u, H / 2 + 0.02, v, 1, 1, 1, Y); for (const e of [-1, 1]) for (const f of [-1, 1]) add(parts, BX, u + e * (W / 2 - 0.015), 0.02 + H / 2 + f * (H / 2 - 0.015), v + D / 2 - 0.01, 0.03, 0.03, 0.02, 0x2a1a10);/* the corners */
    add(fabL, BX, u, 0.19, v + D / 2 + 0.002, W - 0.06, 0.26, 0.004, 0x6a4a2a); for (let k = -6; k <= 6; k++) add(parts, BX, u + k * 0.026, 0.19, v + D / 2 + 0.005, 0.004, 0.25, 0.002, 0x8a6a40, 0, 0, 0.6);/* the grille cloth */
    add(parts, BX, u, H + 0.005, v - 0.04, W - 0.04, 0.006, 0.09, CHR); for (let k = 0; k < 6; k++) add(parts, CY, u - 0.15 + k * 0.05, H + 0.02, v - 0.04, 0.011, 0.02, 0.011, 0xf0e6c8); add(glw, SP, u + 0.17, H + 0.012, v - 0.04, 0.007, 0.007, 0.007, 0xff3020);
    add(parts, rbox(0.14, 0.02, 0.03, 0.01), u, H + 0.035, v + 0.02, 1, 1, 1, 0x2a1a10); add(lit, BX, u - 0.12, 0.33, v + D / 2 + 0.006, 0.07, 0.015, 0.001, 0xf2e6c0);/* the handle, the script plate */
    {let pp = [u + 0.14, H + 0.02, v - 0.07]; for (let k = 1; k <= 10; k++) { const t = k / 10, p = [u + 0.14 + 0.24 * t, 0.03 + (H - 0.01) * (1 - t) * (1 - t), v - 0.07 - 0.05 * Math.sin(t * PI)]; rod(parts, ...pp, ...p, 0.004, 0x141414); pp = p; } }
    col(u, v, W / 2, D / 2, H + 0.02); }
  // --- the plasma ball on desk A: a glass globe, the electrode glowing, purple-blue-red tendrils crawling out to the glass (re-drawn every frame)
  {const u = 7.72, v = 7.92, Y = 0.7625, R = 0.085, cy = Y + 0.07 + R;
    add(parts, CY, u, Y + 0.03, v, 0.06, 0.06, 0.06, 0x141416); add(parts, CY, u, Y + 0.062, v, 0.045, 0.006, 0.045, CHR); add(glw, BX, u, Y + 0.03, v + 0.0605, 0.012, 0.006, 0.002, 0x80a0ff);
    const gb = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), new THREE.MeshBasicMaterial({ color: 0x8a6aff, transparent: true, opacity: 0.08, depthWrite: false })); gb.position.set(u, FY + cy, v); g.add(gb);
    add(glw, SP, u, cy, v, 0.013, 0.013, 0.013, 0xffd0ff); halo(0.12, u, cy, v, 0xb050ff);
    const NT = 9, SEG = 12, pos = new Float32Array(NT * SEG * 2 * 3), cl = new Float32Array(NT * SEG * 2 * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const ln = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ln.position.copy(gb.position); ln.frustumCulled = false; g.add(ln);
    const tips = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.03, map: glowTex([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]), color: 0xff70d0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); const tp = new Float32Array(NT * 3); tips.geometry.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tips.position.copy(gb.position); tips.frustumCulled = false; g.add(tips);
    const TD = []; for (let k = 0; k < NT; k++) TD.push({ a: rn() * TAU, b: Math.acos(rn() * 1.6 - 0.6), sa: (rn() - 0.5) * 0.8, sb: (rn() - 0.5) * 0.6, ph: rn() * 9 });
    const ca = new THREE.Color(0x5a3aff), cb = new THREE.Color(0xc040ff), cr = new THREE.Color(0xff3060), cc = new THREE.Color(); let T = 0;
    FURN.anim.push(dt => { T += Math.min(dt, 0.05); let o = 0;
      TD.forEach((d, k) => { d.a += d.sa * 0.016 + Math.sin(T * 1.3 + d.ph) * 0.01; d.b = Math.min(2.6, Math.max(0.15, d.b + d.sb * 0.01 + Math.sin(T * 0.9 + d.ph * 2) * 0.008)); const ex = Math.sin(d.b) * Math.cos(d.a), ey = Math.cos(d.b), ez = Math.sin(d.b) * Math.sin(d.a); let px = 0, py = 0, pz = 0;
        for (let s = 1; s <= SEG; s++) { const t = s / SEG, r = R * 0.15 + (R * 0.97 - R * 0.15) * t, j = s < SEG ? 0.006 * Math.sin(T * 23 + s * 2.7 + d.ph * 5) : 0, nx = ex * r + j, ny = ey * r + j * 0.7, nz = ez * r - j * 0.6;
          pos[o] = px; pos[o + 1] = py; pos[o + 2] = pz; pos[o + 3] = nx; pos[o + 4] = ny; pos[o + 5] = nz; const t0 = (s - 1) / SEG; cc.copy(ca).lerp(cb, Math.min(1, t0 * 1.6)); if (t0 > 0.6) cc.lerp(cr, (t0 - 0.6) * 2.5); cc.toArray(cl, o); cc.copy(ca).lerp(cb, Math.min(1, t * 1.6)); if (t > 0.6) cc.lerp(cr, (t - 0.6) * 2.5); cc.toArray(cl, o + 3); o += 6; px = nx; py = ny; pz = nz; }
        tp[k * 3] = px; tp[k * 3 + 1] = py; tp[k * 3 + 2] = pz; });
      lg.attributes.position.needsUpdate = true; lg.attributes.color.needsUpdate = true; tips.geometry.attributes.position.needsUpdate = true; }); }

  // ================= more pothos, all round the flat: on the kitchen uppers and the fridge, the laundry shelf, both bathrooms, the closet,
  // trailing off the peninsula's end, and hanging in the living room and the bedroom
  pothos(5.45, 2.315, 1.82, 0.06, 0.1, 0xf2eee6, [[0, 0.12, 0.05, 0.5], [0.5, 0.1, 0.05, 0.35], [-0.6, 0.15, 0.04, 0.2], [PI / 2, 0.2, 0.04, 0]], 7, 0.055);
  pothos(7.1, 2.315, 1.82, 0.06, 0.1, TERRA, [[0, 0.12, 0.05, 0.6], [-0.4, 0.12, 0.05, 0.4], [0.6, 0.1, 0.05, 0.25]], 7, 0.055);
  pothos(4.36, 2.1, 1.85, 0.065, 0.1, 0x2a2a2e, [[-PI / 2, 0.12, 0.04, 0.7], [-PI / 2 + 0.4, 0.1, 0.05, 0.5], [0.3, 0.2, 0.03, 0.1]], 8);
  pothos(5.38, 1.515, 0.42, 0.05, 0.08, 0xe8e4d8, [[0, 0.1, 0.04, 0.45], [PI / 2, 0.05, 0.04, 0.3]], 6, 0.05);
  pothos(0.3, 1.9, 2.32, 0.045, 0.08, 0xf2eee6, [[PI / 2, 0.05, 0.05, 0.45], [PI / 2 + 0.5, 0.04, 0.05, 0.3]], 6, 0.05);
  pothos(10.3, 0.895, 4.25, 0.05, 0.08, TERRA, [[-PI / 2, 0.1, 0.04, 0.3], [0, 0.04, 0.03, 0.15]], 6, 0.05);
  pothos(1.56, 2.14, 3.94, 0.06, 0.1, 0xe8e4d8, [[0, 0.15, 0.05, 0.45], [0.5, 0.12, 0.04, 0.3], [-0.5, 0.12, 0.05, 0.5]], 7, 0.055);
  pothos(5.47, 0.945, 4.15, 0.055, 0.09, 0x8aa88a, [[0, 0.1, 0.05, 0.26], [-PI / 2, 0.08, 0.04, 0.6], [-PI / 2 + 0.5, 0.1, 0.04, 0.2]], 7, 0.055);/* (the dining table's under it now: one vine just reaching its top, the other kept clear of its edge) */
  hanger(4.25, 2.0, 9.45, [[0, 0, 0.1, 0.5], [1.3, 0, 0.12, 0.42], [2.5, 0, 0.1, 0.6], [3.8, 0, 0.12, 0.38], [5.0, 0, 0.1, 0.52]]);
  hanger(4.3, 2.05, 5.0, [[0.4, 0, 0.1, 0.45], [1.6, 0, 0.12, 0.55], [2.9, 0, 0.1, 0.38], [4.2, 0, 0.12, 0.5]]);
  hanger(2.95, 2.0, 8.0, [[0.2, 0, 0.1, 0.5], [1.4, 0, 0.12, 0.4], [2.6, 0, 0.1, 0.58], [3.9, 0, 0.12, 0.42], [5.2, 0, 0.1, 0.35]]);

  // ================= the bathrooms, made cosy: warm fairy lights round each mirror and along a shelf, candles, rolled and hung towels,
  // a round rug, a laundry basket, a framed print, soap and a pump bottle, toothbrushes in the cup, a snake plant, rubber ducks and
  // foam in the tub. All of it small and still: merged into the flat's own lists, one soft lamp a room
  {const WARM = 0xffd9a0, WIRE = 0x3a3028, CREAM = 0xf2ead8, PINK = 0xe8a8a8, SAGE = 0x9ab89a, MUST = 0xd8a848, BLUE = 0x7a9ab0;
    const bulb = (u, y, v, c = WARM) => { add(glw, SP, u, y, v, 0.01, 0.012, 0.01, c); halo(0.09, u, y, v, c); };
    // a string along a line, sagging a little between its ends, a bulb every `step`
    const string = (u0, y0, v0, u1, y1, v1, step = 0.07, sag = 0.012) => { const n = Math.max(2, Math.round(Math.hypot(u1 - u0, y1 - y0, v1 - v0) / step)); let pp = null;
      for (let k = 0; k <= n; k++) { const t = k / n, q = [u0 + (u1 - u0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), v0 + (v1 - v0) * t]; if (pp) rod(parts, pp[0], pp[1], pp[2], q[0], q[1], q[2], 0.002, WIRE); pp = q; if (k > 0 && k < n || n < 4) bulb(q[0], q[1] - 0.009, q[2]); } };
    // round a mirror on a u-wall (u: just in front of the glass)
    const mirrorLights = (u, v0, v1, y0, y1) => { string(u, y1, v0, u, y1, v1, 0.075, 0.004); string(u, y0, v0, u, y0, v1, 0.075, 0.004); string(u, y0, v0, u, y1, v0, 0.075, 0); string(u, y0, v1, u, y1, v1, 0.075, 0); for (const [y, v] of [[y0, v0], [y0, v1], [y1, v0], [y1, v1]]) bulb(u, y, v); };
    const candle = (u, y, v, r, h, c = CREAM) => { add(parts, CY, u, y + h / 2, v, r, h, r, c); add(parts, CY8, u, y + h + 0.004, v, 0.0012, 0.008, 0.0012, 0x2a2420); add(glw, SP, u, y + h + 0.016, v, 0.0045, 0.011, 0.0045, 0xffc060); halo(0.12, u, y + h + 0.016, v, 0xffa040); };
    const glassCandle = (u, y, v) => { add(pcl, CY, u, y + 0.035, v, 0.028, 0.07, 0.028, 0xd8b890); add(parts, CY, u, y + 0.066, v, 0.024, 0.004, 0.024, 0xf6e8c8); add(glw, SP, u, y + 0.082, v, 0.0045, 0.011, 0.0045, 0xffc060); halo(0.14, u, y + 0.08, v, 0xffa040); };
    // a towel rolled up, lying along v; or stacked
    const roll = (u, y, v, c, len = 0.2, r = 0.045, alongU = false) => { const rx = alongU ? 0 : PI / 2, rz = alongU ? PI / 2 : 0; add(TY, CY, u, y + r, v, r, len, r, c, 0, rx, rz); for (const e of [-1, 1]) add(fabL, CY, u + (alongU ? e * (len / 2 + 0.001) : 0), y + r, v + (alongU ? 0 : e * (len / 2 + 0.001)), r * 0.55, 0.003, r * 0.55, 0xffffff, 0, rx, rz); };
    // a rubber duck, bill toward yaw a
    const duck = (u, y, v, a, sc = 1) => { const p = (geo, lx, ly, lz, sx, sy, sz, c, L = pcl) => P(L, geo, u, v, a, lx * sc, lz * sc, y + ly * sc, sx * sc, sy * sc, sz * sc, c);
      p(SP, 0, 0.028, 0, 0.034, 0.028, 0.045, 0xf6d030); p(SP, 0, 0.066, 0.02, 0.024, 0.024, 0.024, 0xf6d030); p(SP, 0, 0.062, 0.046, 0.012, 0.006, 0.014, 0xf08a20); p(SP, 0, 0.04, -0.042, 0.014, 0.012, 0.016, 0xf6d030);
      for (const e of [-1, 1]) { p(SP, e * 0.012, 0.073, 0.036, 0.004, 0.005, 0.003, 0x141414, parts); p(SP, e * 0.03, 0.03, -0.004, 0.008, 0.016, 0.026, 0xeec428); } };
    // a pump bottle and a plain one
    const pump = (u, y, v, c, h = 0.12) => { add(pcl, CY, u, y + h / 2, v, 0.024, h, 0.024, c); add(parts, CY, u, y + h + 0.008, v, 0.012, 0.016, 0.012, 0x1e1e20); add(parts, CY8, u, y + h + 0.03, v, 0.003, 0.03, 0.003, 0x1e1e20); add(parts, BX, u, y + h + 0.045, v + 0.012, 0.012, 0.007, 0.034, 0x1e1e20); };
    const bottle = (u, y, v, c, h = 0.13, r = 0.022) => { add(pcl, CY, u, y + h / 2, v, r, h, r, c); add(parts, CY, u, y + h + 0.01, v, r * 0.5, 0.02, r * 0.5, 0xf4f0e8); };
    // two toothbrushes leaning in a cup at (u, v), its rim at y
    const brushes = (u, y, v) => { for (const [e, c] of [[-1, 0xf08aa0], [1, 0x6ac8b0]]) { rod(parts, u, y - 0.07, v, u + e * 0.016, y + 0.075, v + e * 0.012, 0.0035, c); add(parts, BX, u + e * 0.0185, y + 0.088, v + e * 0.014, 0.008, 0.026, 0.01, 0xffffff); } };
    // a woven laundry basket, a towel over its rim (collider: its own height, she can hop on)
    const basket = (u, v, c = 0xc8a070) => { const r = 0.19, h = 0.42; add(woodL, POT, u, h / 2, v, r, h, r, c); for (let k = 1; k < 7; k++) { const rr = r * (0.74 + 0.26 * k * 0.06 / h) * 1.012; add(woodL, CY, u, k * 0.06, v, rr, 0.016, rr, k % 2 ? 0xb48a5a : 0xd4b080); }
      add(woodL, CY, u, h - 0.008, v, r * 1.035, 0.03, r * 1.035, 0xa87a48); add(TY, SP, u, h - 0.02, v, r * 0.9, 0.06, r * 0.9, CREAM); add(TY, SP, u + 0.05, h + 0.01, v - 0.03, 0.1, 0.045, 0.12, PINK); for (const e of [-1, 1]) add(woodL, TO_(), u, h - 0.03, v + e * r * 1.03, 0.035, 0.035, 0.035, 0xa87a48);
      col(u, v, r, r, 0.46); };
    // a round tufted rug
    const rug = (u, v, r, c, c2) => { add(TY, CY, u, 0.031, v, r, 0.014, r, c); add(TY, CY, u, 0.0385, v, r * 0.78, 0.002, r * 0.78, c2); add(TY, CY, u, 0.04, v, r * 0.5, 0.002, r * 0.5, c); };
    // a framed print on a u-wall (s: +1 facing +u, -1 facing -u): 0 a sun over three waves, 1 a paw print
    const print = (u, y, v, s, kind, w = 0.26, h = 0.34) => { add(woodL, BX, u, y, v, 0.018, h, w, OAK); add(parts, BX, u + s * 0.0095, y, v, 0.002, h - 0.03, w - 0.03, 0xf6f0e2); const fu = u + s * 0.0112, disc = (dy, dv, ry, rv, c) => add(parts, CY, fu, y + dy, v + dv, ry, 0.0012, rv, c, 0, 0, PI / 2);
      if (kind === 0) { disc(0.055, 0, 0.05, 0.05, 0xe08a50); for (let k = 0; k < 3; k++) for (let j = -2; j <= 2; j++) add(parts, BX, fu, y - 0.035 - k * 0.035 + (j % 2 ? 0.006 : 0), v + j * 0.036, 0.0012, 0.01, 0.038, [0x6a9ab8, 0x8ab4c8, 0xa8c8d4][k]); }
      else { disc(-0.035, 0, 0.05, 0.058, 0xd07a5a); for (const [dv, dy] of [[-0.066, 0.03], [-0.024, 0.07], [0.024, 0.07], [0.066, 0.03]]) disc(dy, dv, 0.024, 0.019, 0xd07a5a); } };
    // a snake plant in a pot: stiff blades fanned from the soil, each edged in yellow
    const snake = (u, v, potC = 0xe8e0d0) => { add(parts, POT, u, 0.11, v, 0.1, 0.22, 0.1, potC); add(parts, CY, u, 0.214, v, 0.092, 0.012, 0.092, 0x3a2a1e);
      for (let k = 0; k < 8; k++) { const a = k * 2.4, rr = 0.012 + 0.035 * ((k * 3) % 8) / 8, hh = 0.3 + 0.22 * ((k * 5) % 8) / 8, lu = u + Math.sin(a) * rr, lv = v + Math.cos(a) * rr, rz = Math.sin(a) * 0.14, rx = Math.cos(a) * 0.14;
        add(parts, SP, lu - rz * hh * 0.5, 0.2 + hh / 2, lv + rx * hh * 0.5, 0.03, hh / 2, 0.006, MUST, a, rx, rz); add(parts, SP, lu - rz * hh * 0.5, 0.2 + hh / 2, lv + rx * hh * 0.5, 0.022, hh / 2 - 0.006, 0.0075, k % 2 ? 0x3f7a42 : 0x2f6238, a, rx, rz); }
      col(u, v, 0.1, 0.1, 0.62); };
    // a little wall shelf on a u-wall: oak board on two brass brackets
    const shelfU = (u, y, v0, v1, s, d = 0.14) => { add(woodL, BX, u + s * d / 2, y, (v0 + v1) / 2, d, 0.02, v1 - v0, OAK); for (const v of [v0 + 0.06, v1 - 0.06]) { add(parts, BX, u + s * 0.006, y - 0.055, v, 0.006, 0.1, 0.014, BRASS); add(parts, BX, u + s * d * 0.45, y - 0.014, v, d * 0.8, 0.006, 0.014, BRASS); } };

    // ---- bath 1 (the shower room): mirror cabinet on the left wall, the vanity under it, the toilet beside
    mirrorLights(0.366, 1.8, 2.44, 1.18, 1.915);
    brushes(0.47, 0.965, 2.4); pump(0.34, 0.87, 1.9, 0xc88a4a, 0.1); candle(0.33, 0.87, 2.4, 0.016, 0.05);
    shelfU(0.25, 1.32, 2.72, 3.3, 1); string(0.405, 1.312, 2.72, 0.405, 1.312, 3.3, 0.065, 0.01);
    roll(0.325, 1.33, 2.82, PINK, 0.125, 0.045, true); roll(0.325, 1.33, 2.915, CREAM, 0.125, 0.045, true); roll(0.325, 1.408, 2.8675, SAGE, 0.125, 0.045, true);/* three rolled towels, stacked (ends toward the room) */
    glassCandle(0.33, 1.33, 3.1); pothos(0.33, 1.33, 3.23, 0.04, 0.065, TERRA, [[PI / 2, 0.03, 0.04, 0.22], [PI / 2 - 0.5, 0.03, 0.04, 0.14]], 5, 0.045);
    print(0.26, 1.74, 3.0, 1, 0);
    basket(1.72, 3.19); rug(1.32, 3.0, 0.26, PINK, CREAM); duck(0.32, 0.813, 3.11, PI / 2 - 0.4, 0.8);/* (the duck: on the toilet's tank) */
    lamp(0.8, 1.5, 2.6, 0xffc890, 0.7, 3.0).p = 2;/* the warmth of all those little bulbs, by the mirror and the shelf */

    // ---- bath 2 (the tub room): the tub along the top wall, the vanity and mirror in the jog, the toilet on the right wall
    mirrorLights(10.418, 3.6, 4.3, 1.18, 2.02);
    add(pcl, CY, 10.3, 0.895 + 0.045, 3.66, 0.03, 0.09, 0.03, 0xf2c8b8); brushes(10.3, 0.985, 3.66); pump(10.14, 0.895, 3.64, 0x6a9a8a, 0.1); add(parts, rbox(0.06, 0.02, 0.085, 0.008), 10.12, 0.905, 4.24, 1, 1, 1, 0xf0e0c8);/* cup and brushes, a pump, the soap */
    // over the tub: a shelf on the back wall with shampoo, a candle and a plant, lights along its edge
    add(woodL, BX, 8.5, 1.3, 1.68, 0.9, 0.02, 0.14, OAK); for (const u of [8.12, 8.88]) { add(parts, BX, u, 1.245, 1.616, 0.014, 0.1, 0.006, BRASS); add(parts, BX, u, 1.286, 1.67, 0.014, 0.006, 0.11, BRASS); }
    string(8.05, 1.292, 1.755, 8.95, 1.292, 1.755, 0.065, 0.012);
    bottle(8.14, 1.31, 1.68, 0xe8b0a0); bottle(8.21, 1.31, 1.67, 0x8ab8c8, 0.1); pump(8.3, 1.31, 1.68, 0xf2eee6, 0.11); glassCandle(8.52, 1.31, 1.68); roll(8.68, 1.31, 1.68, SAGE, 0.12, 0.04);
    pothos(8.86, 1.31, 1.68, 0.04, 0.065, 0xf2eee6, [[0, 0.03, 0.04, 0.25], [0.6, 0.03, 0.03, 0.15]], 5, 0.045);
    // on the tub: ducks (one on the rim, one afloat), candles at the foot end, foam at the tap end, a folded towel over the rim
    duck(8.36, 0.46, 2.31, 0.5); duck(9.05, 0.348, 1.86, -1.9, 0.9);/* (afloat: the water's at 0.36 now) */
    for (const [u, v, h] of [[7.95, 1.67, 0.1], [7.95, 1.78, 0.06], [8.04, 1.66, 0.045]]) candle(u, 0.46, v, 0.02, h);
    {let s3 = 9; const r3 = () => (s3 = (s3 * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 26; k++) { const r = 0.02 + r3() * 0.035; add(glw, SP, 9.42 - r3() * r3() * 0.6, 0.3 + r * 0.25, 1.76 + r3() * 0.44, r, r * 0.8, r, [0xb4b8c0, 0xc2c6cc, 0xa8aeb8][k % 3]); } }/* (foam: its own soft white, whatever the light) */
    add(TY, rbox(0.3, 0.025, 0.115, 0.01), 9.1, 0.472, 2.31, 1, 1, 1, PINK); add(TY, rbox(0.3, 0.2, 0.014, 0.006), 9.1, 0.36, 2.366, 1, 1, 1, PINK); add(TY, BX, 9.1, 0.27, 2.368, 0.3, 0.012, 0.016, CREAM);
    // the left wall: two hooks with a towel on each, a print; the corner by the door: the basket; a snake plant by the tub's foot
    for (const [v, c] of [[3.62, SAGE], [3.86, MUST]]) { add(parts, CY, 7.905, 1.5, v, 0.012, 0.03, 0.012, BRASS, 0, 0, PI / 2); add(parts, SP, 7.925, 1.5, v, 0.014, 0.014, 0.014, BRASS); add(TY, rbox(0.03, 0.5, 0.17, 0.012), 7.915, 1.24, v, 1, 1, 1, c); add(TY, BX, 7.916, 1.02, v, 0.034, 0.012, 0.172, CREAM); add(TY, rbox(0.05, 0.04, 0.17, 0.018), 7.92, 1.47, v, 1, 1, 1, c); }
    print(7.895, 1.62, 3.05, 1, 1); basket(8.1, 4.38, 0xd4b080); snake(8.06, 2.62);
    rug(9.72, 3.95, 0.28, SAGE, CREAM);
    glassCandle(10.39, 0.895, 3.74); lamp(8.5, 1.1, 2.0, 0xffc890, 0.75, 3.0).p = 2; }/* (the warmth: under the shelf, over the tub) */

  // ================= the small things, finer (2026-11-28): the bar cart's bottles turned on a lathe (glass you see the drink through, a
  // paper label each), the upturned wine glasses, tumblers, the shaker and the ice bucket; the lava lamp (turned metal, the tapered glass,
  // wax that rises, merges and splits: a little ray march inside the glass); two mugs and a glass of red on the coffee table; the braided
  // jute rug; the tub's water, clear and rippling with the room in it. Glass: one Phong set, thin in the middle and firmer at the edges;
  // the labels: one atlas, one mesh
  {const GL = [], LB = [];
    const LT = new Map(), lathe = (pts, seg = 24, flat = false) => { const k = pts.join() + '|' + seg; if (LT.has(k)) return LT.get(k);
      let q = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); if (flat) { q = q.toNonIndexed(); q.computeVertexNormals(); } LT.set(k, q); return q; };
    // the label atlas: 4 × 3 cells of paper, each its own drink (and a magazine, the spines of the books and the records)
    const AT = document.createElement('canvas'); AT.width = 1024; AT.height = 768; const q = AT.getContext('2d');
    const cell = (i, f) => { const x = (i % 4) * 256, y = (i >> 2) * 256; q.save(); q.translate(x, y); q.beginPath(); q.rect(0, 0, 256, 256); q.clip(); f(q);
      for (let k = 0; k < 900; k++) { q.fillStyle = `rgba(${k % 2 ? '0,0,0' : '255,255,255'},${0.03 + 0.04 * rn()})`; q.fillRect(rn() * 256, rn() * 256, 1 + rn() * 2, 1); } q.restore(); return [x / 1024, 1 - (y + 256) / 768, 0.25, 1 / 3]; };
    const txt = (g2, s, x, y, font, c, al = 'center') => { g2.font = font; g2.fillStyle = c; g2.textAlign = al; g2.textBaseline = 'middle'; g2.fillText(s, x, y); };
    const CELL = [
      cell(0, g2 => { g2.fillStyle = '#efe6cf'; g2.fillRect(0, 0, 256, 256); g2.strokeStyle = '#6a1424'; g2.lineWidth = 5; g2.strokeRect(14, 14, 228, 228); g2.lineWidth = 1.5; g2.strokeRect(22, 22, 212, 212);
        g2.fillStyle = '#3a2a22'; g2.fillRect(78, 92, 100, 44); for (const x of [78, 112, 146]) { g2.beginPath(); g2.moveTo(x, 92); g2.lineTo(x + 16, 68); g2.lineTo(x + 32, 92); g2.fill(); } g2.fillStyle = '#efe6cf'; for (let x = 86; x < 172; x += 14) g2.fillRect(x, 104, 6, 10);
        txt(g2, 'Château', 128, 160, 'italic 34px Georgia,serif', '#6a1424'); txt(g2, 'BORDEAUX · 2019', 128, 196, '600 16px Georgia,serif', '#3a2a22'); }),
      cell(1, g2 => { g2.fillStyle = '#16140f'; g2.fillRect(0, 0, 256, 256); g2.strokeStyle = '#c8a24a'; g2.lineWidth = 4; g2.strokeRect(16, 16, 224, 224); g2.lineWidth = 1; g2.strokeRect(24, 24, 208, 208);
        txt(g2, 'SINGLE', 128, 80, '600 26px Georgia,serif', '#d8b45a'); txt(g2, 'MALT', 128, 112, '600 26px Georgia,serif', '#d8b45a'); txt(g2, '12', 128, 166, 'bold 58px Georgia,serif', '#e8c86a'); txt(g2, 'YEARS', 128, 208, '14px Georgia,serif', '#c8a24a'); }),
      cell(2, g2 => { g2.fillStyle = '#e4efe6'; g2.fillRect(0, 0, 256, 256); g2.strokeStyle = '#3f7a5a'; g2.lineWidth = 3;
        for (let k = 0; k < 7; k++) { const a = k * 0.9, x = 128 + Math.cos(a) * 70, y = 128 + Math.sin(a) * 70; g2.beginPath(); g2.ellipse(x, y, 22, 8, a, 0, TAU); g2.stroke(); }
        txt(g2, 'GIN', 128, 128, 'bold 54px Futura,"Avenir Next",sans-serif', '#1e4a36'); txt(g2, 'LONDON DRY', 128, 226, '600 15px Futura,sans-serif', '#3f7a5a'); }),
      cell(3, g2 => { const gr = g2.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#e8cf98'); gr.addColorStop(1, '#c89a5a'); g2.fillStyle = gr; g2.fillRect(0, 0, 256, 256);
        g2.strokeStyle = '#5a2a10'; g2.lineWidth = 3; for (let k = 0; k < 3; k++) { g2.beginPath(); for (let x = 30; x <= 226; x += 4) g2.lineTo(x, 176 + k * 12 + Math.sin(x * 0.08 + k) * 5); g2.stroke(); }
        txt(g2, 'RUM', 128, 92, 'bold 62px Georgia,serif', '#5a2a10'); txt(g2, 'DARK · SPICED', 128, 140, '600 16px Georgia,serif', '#5a2a10'); }),
      cell(4, g2 => { g2.fillStyle = '#f6f8fa'; g2.fillRect(0, 0, 256, 256); g2.fillStyle = '#1f4f9a'; g2.fillRect(0, 168, 256, 20); g2.fillStyle = '#c8202a'; g2.fillRect(0, 192, 256, 6);
        txt(g2, 'VODKA', 128, 110, 'bold 46px Futura,"Avenir Next",sans-serif', '#1f2f5a'); txt(g2, 'PURE', 128, 60, '600 18px Futura,sans-serif', '#1f4f9a'); }),
      cell(5, g2 => { g2.fillStyle = '#d8301e'; g2.fillRect(0, 0, 256, 256); g2.fillStyle = '#f4e6c8'; g2.beginPath(); g2.ellipse(128, 128, 96, 70, 0, 0, TAU); g2.fill();
        txt(g2, 'BITTER', 128, 120, 'bold 40px Georgia,serif', '#b01e14'); txt(g2, 'aperitivo', 128, 158, 'italic 22px Georgia,serif', '#b01e14'); }),
      cell(6, g2 => { g2.fillStyle = '#f2eee4'; g2.fillRect(0, 0, 256, 256); g2.fillStyle = '#2a2420'; g2.fillRect(0, 0, 256, 54); g2.fillRect(0, 210, 256, 46);
        txt(g2, 'Pinot Noir', 128, 120, 'italic 36px Georgia,serif', '#5a1020'); txt(g2, 'VALLÉE · 2021', 128, 164, '600 15px Georgia,serif', '#2a2420'); }),
      cell(7, g2 => { g2.fillStyle = '#f0e8d8'; g2.fillRect(0, 0, 256, 256); for (let k = 0; k < 12; k++) { g2.fillStyle = k % 2 ? '#d86a4a' : '#f0e8d8'; g2.fillRect(0, k * 22, 256, 11); } }),
      // spines: strips across a cell, each on its book's own colour (cloth, two gilt bands, the title up the spine) or its record's
      ...[[['#8a2a2a', '#2a4a6a', '#d8c8a0', '#3a3a3a', '#6a8a4a'], 1], [['#e8e0d0', '#2a2a2e', '#c84a2a', '#3a6a9a', '#e8c040', '#1a1a1a', '#8a5a3a'], 0], [['#d8d0c0', '#2a2a2e', '#a83a2a', '#4a6a8a', '#d8b040', '#6a4a3a'], 0]].map(([C, book], j) => cell(8 + j, g2 => { const w = 256 / C.length;
        C.forEach((c, k) => { const x = k * w, dark = parseInt(c.slice(1, 3), 16) < 140; g2.fillStyle = c; g2.fillRect(x, 0, w + 1, 256); const gr = g2.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(0.35, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g2.fillStyle = gr; g2.fillRect(x, 0, w, 256);
          const ink = book ? (dark ? '#d8b45a' : '#3a2a1a') : (dark ? '#e8e4dc' : '#1a1a1a'); g2.fillStyle = ink; if (book) { for (const y of [14, 22, 232, 240]) g2.fillRect(x + 4, y, w - 8, 2); }
          g2.save(); g2.translate(x + w / 2, 128); g2.rotate(-PI / 2); txt(g2, ['NOTES', 'ATLAS', 'POEMS', 'ESSAYS', 'NIGHT', 'BLUE', 'LIVE', 'SIDE A', 'SOUL', 'DUB', 'JAZZ', 'RIVER'][(k * 5 + j * 3) % 12], 0, 0, `600 ${Math.min(15, w * 0.42) | 0}px Georgia,serif`, ink); g2.restore();
          if (!book) g2.fillRect(x + w / 2 - 2, 228, 4, 4); }); }))];
    const atlas = new THREE.CanvasTexture(AT); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
    const remap = (geo, c) => { const o = geo.clone(), uv = o.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, c[0] + uv.getX(k) * c[2], c[1] + uv.getY(k) * c[3]); return o; };
    // a label round a bottle (r at it, from y0 for h, `arc` of the round, centred on facing `a`); or flat on a face (w across)
    const label = (u, y, v, a, ci, r, h, arc, flat = 0) => { if (flat) { add(LB, remap(new THREE.PlaneGeometry(flat, h), CELL[ci]), u + Math.sin(a) * r, y + h / 2, v + Math.cos(a) * r, 1, 1, 1, null, a); return; }
      add(LB, remap(new THREE.CylinderGeometry(r, r, h, 14, 1, true, PI / 2 - arc / 2, arc), CELL[ci]), u, y + h / 2, v, 1, 1, 1, null, a - PI / 2); };
    // the bottles: profile [r,y] from the foot, sides (4: a square decanter, 6: a hex gin), glass, the drink, the cap, the label
    const BOT = {
      wine: { p: [[0, 0.006], [0.03, 0], [0.036, 0.002], [0.037, 0.01], [0.037, 0.19], [0.034, 0.212], [0.024, 0.232], [0.0138, 0.25], [0.013, 0.29], [0.0148, 0.292], [0.0148, 0.3], [0, 0.3]], s: 22, gc: 0x1e4a2a, dc: 0x3a0812, bh: 0.19, br: 0.037, cap: [0.0152, 0.262, 0.04, 0x6a1020], lb: [0, 0.06, 0.09, 2.2] },
      malt: { p: [[0, 0], [0.05, 0], [0.05, 0.15], [0.044, 0.166], [0.02, 0.18], [0.016, 0.188], [0.016, 0.205], [0, 0.205]], s: 4, gc: 0xdce8e4, dc: 0xa8601a, bh: 0.15, br: 0.05, cork: [0.021, 0.2, 0.035, 0x3a2818], lb: [1, 0.035, 0.08, 0, 0.062] },
      gin: { p: [[0, 0], [0.038, 0], [0.038, 0.2], [0.031, 0.222], [0.017, 0.232], [0.015, 0.258], [0, 0.258]], s: 6, gc: 0xc4dfe6, dc: 0xdfeaec, bh: 0.2, br: 0.038, cap: [0.017, 0.248, 0.028, 0xb07040], lb: [2, 0.05, 0.09, 0, 0.034] },
      rum: { p: [[0, 0.004], [0.036, 0], [0.042, 0.02], [0.042, 0.17], [0.03, 0.2], [0.016, 0.215], [0.014, 0.25], [0, 0.25]], s: 22, gc: 0xc8a070, dc: 0x5a2408, bh: 0.17, br: 0.042, cap: [0.016, 0.238, 0.026, 0x141414], lb: [3, 0.045, 0.09, 2.0] },
      vodka: { p: [[0, 0], [0.034, 0], [0.034, 0.21], [0.026, 0.24], [0.013, 0.255], [0.012, 0.29], [0, 0.29]], s: 22, gc: 0xeef4f6, dc: 0xe6eef2, bh: 0.21, br: 0.034, cap: [0.0135, 0.278, 0.03, 0xc8ccd2], lb: [4, 0.07, 0.085, 2.1] },
      bitter: { p: [[0, 0], [0.036, 0], [0.036, 0.18], [0.03, 0.2], [0.014, 0.22], [0.013, 0.26], [0, 0.26]], s: 22, gc: 0xe4ecec, dc: 0xc0141a, bh: 0.18, br: 0.036, cap: [0.0145, 0.248, 0.026, 0xb01e14], lb: [5, 0.05, 0.08, 2.0] },
      pinot: { p: [[0, 0.006], [0.03, 0], [0.036, 0.002], [0.037, 0.01], [0.037, 0.19], [0.034, 0.212], [0.024, 0.232], [0.0138, 0.25], [0.013, 0.29], [0.0148, 0.292], [0.0148, 0.3], [0, 0.3]], s: 22, gc: 0x2a3a1a, dc: 0x3a0812, bh: 0.19, br: 0.037, lb: [6, 0.06, 0.09, 2.2] } };
    const bottle = (kind, u, y, v, a, fill) => { const B = BOT[kind], rot = B.s === 4 ? PI / 4 : B.s === 6 ? PI / 6 : 0, r = B.br * 0.9;
      add(GL, lathe(B.p, B.s, B.s < 8), u, y, v, 1, 1, 1, B.gc, a + rot);
      if (fill > 0) add(parts, lathe([[0, 0.008], [r, 0.008], [r, 0.008 + B.bh * fill], [0, 0.008 + B.bh * fill]], B.s, B.s < 8), u, y, v, 1, 1, 1, B.dc, a + rot);
      if (B.cap) { const [cr, cy, ch, cc] = B.cap; add(pcl, CY, u, y + cy + ch / 2, v, cr, ch, cr, cc); add(pcl, CY, u, y + cy + ch + 0.001, v, cr * 0.9, 0.002, cr * 0.9, cc); }
      if (B.cork) { const [cr, cy, ch, cc] = B.cork; add(woodL, CY, u, y + cy + ch / 2, v, cr * 0.7, ch, cr * 0.7, 0xc8a070); add(woodL, CY, u, y + cy + ch, v, cr, 0.014, cr, cc); }
      const [ci, ly, lh, arc, fw] = B.lb; if (fw) label(u, y + ly, v, a, ci, (B.s === 4 ? B.br * Math.SQRT1_2 : B.br * Math.cos(PI / 6)) + 0.0012, lh, 0, fw); else label(u, y + ly, v, a, ci, B.br + 0.0012, lh, arc); };
    // a wine glass (foot, stem, bowl; the bowl's inside too), upright or turned over to dry; red in it to `wine` of the bowl
    const WG = [[0, 0], [0.032, 0], [0.034, 0.002], [0.032, 0.004], [0.006, 0.007], [0.0032, 0.014], [0.0032, 0.085], [0.011, 0.095], [0.03, 0.11], [0.041, 0.134], [0.04, 0.16], [0.034, 0.19], [0.0325, 0.19], [0.0385, 0.16], [0.0395, 0.135], [0.029, 0.112], [0.011, 0.098], [0, 0.097]];
    const wglass = (u, y, v, up, wine = 0) => { if (up) { add(GL, lathe(WG, 26), u, y, v, 1, 1, 1, 0xe6f0f0); if (wine) add(parts, lathe([[0, 0.098], [0.011, 0.099], [0.028, 0.112], [0.0385, 0.13], [0, 0.13]], 22), u, y, v, 1, 1, 1, 0x4a0614); }
      else add(GL, lathe(WG, 26), u, y + 0.19, v, 1, 1, 1, 0xe6f0f0, 0, PI); };
    const tumbler = (u, y, v, up = true) => add(GL, lathe([[0, 0], [0.034, 0], [0.036, 0.085], [0.0335, 0.085], [0.031, 0.014], [0, 0.014]], 20), u, up ? y : y + 0.085, v, 1, 1, 1, 0xdce8ea, 0, up ? 0 : PI);
    const mug = (u, y, v, a, c, band) => { add(pcl, lathe([[0, 0], [0.036, 0], [0.039, 0.004], [0.04, 0.094], [0.036, 0.096], [0.035, 0.012], [0, 0.012]], 24), u, y, v, 1, 1, 1, c);
      if (band) add(pcl, CY, u, y + 0.07, v, 0.0405, 0.012, 0.0405, band); {const [hu, hv] = at(u, v, a, 0, 0.043); add(pcl, TO_(), hu, y + 0.05, hv, 0.024, 0.026, 0.03, c, a + PI / 2); }
      add(parts, CY, u, y + 0.078, v, 0.0352, 0.002, 0.0352, 0x2a140a); add(parts, CY, u, y + 0.079, v, 0.012, 0.001, 0.016, 0x7a4a2a); };

    // ---- the spines on the record shelf by the window (world.js: the books below, the records in the middle and on top; faces to −v)
    {const u = 4.95, v = 9.75, hu = 0.6, y1 = 0.98, sp = (cl, j, n, pu, py, pv, w, h) => { const c = CELL[cl]; add(LB, remap(new THREE.PlaneGeometry(w, h), [c[0] + j * c[2] / n, c[1], c[2] / n, c[3]]), pu, py, pv, 1, 1, 1, null, PI); };
      for (let k = 0; k < 9; k++) { const h = 0.28 - ((k * 3) % 4) * 0.02; sp(8, k % 5, 5, u - hu + 0.05 + k * 0.045, 0.185 + h / 2, v - 0.1215, 0.033, h - 0.004); }
      for (let k = 0; k < 13; k++) sp(9, k % 7, 7, u - hu + 0.05 + k * 0.03, 0.75, v - 0.1515, 0.02, 0.316);
      for (let k = 0; k < 11; k++) sp(10, k % 6, 6, u - hu + 0.05 + k * 0.028, y1 + 0.15, v - 0.1515, 0.018, 0.296); }

    // ---- the bar cart (u 3.69–4.11, v 5.49–6.21; trays at 0.16, 0.5, 0.84): bottles below, the bar things in the middle, glasses on top
    {const u = 3.9, v = 5.85, T0 = 0.167, T1 = 0.507, T2 = 0.847, F = PI / 2;/* (labels to the room: +u) */
      bottle('wine', u - 0.1, T0, v - 0.27, F, 0.7); bottle('malt', u + 0.07, T0, v - 0.17, F, 0.45); bottle('gin', u - 0.1, T0, v - 0.05, F, 0.6);
      bottle('rum', u + 0.08, T0, v + 0.05, F, 0.35); bottle('vodka', u - 0.1, T0, v + 0.16, F, 0.8); bottle('bitter', u + 0.08, T0, v + 0.26, F, 0.55);
      // the shaker (steel, its cap), the copper ice bucket with ice and tongs, two tumblers stacked and one turned over, a lemon on a board
      add(pcl, lathe([[0, 0], [0.032, 0], [0.034, 0.006], [0.035, 0.12], [0.03, 0.13], [0.03, 0.15], [0.018, 0.178], [0.012, 0.19], [0.013, 0.205], [0, 0.208]], 26), u + 0.08, T1, v - 0.24, 1, 1, 1, CHR);
      add(pcl, CY, u + 0.08, T1 + 0.14, v - 0.24, 0.0305, 0.004, 0.0305, 0x8a8e94);
      add(pcl, lathe([[0, 0], [0.046, 0], [0.05, 0.006], [0.056, 0.11], [0.059, 0.116], [0.053, 0.116], [0.048, 0.012], [0, 0.012]], 26), u - 0.06, T1, v - 0.07, 1, 1, 1, 0xb8703e);
      for (const e of [-1, 1]) add(pcl, TO_(), u - 0.06, T1 + 0.085, v - 0.07 + e * 0.058, 0.016, 0.016, 0.03, 0xb8703e);
      for (let k = 0; k < 7; k++) { const a = k * 2.4, rr = 0.012 + 0.022 * ((k * 3) % 5) / 5; add(GL, BX, u - 0.06 + Math.sin(a) * rr, T1 + 0.095 + (k % 2) * 0.008, v - 0.07 + Math.cos(a) * rr, 0.022, 0.02, 0.022, 0xf2fafa, a, 0.3, 0.2); }
      rod(pcl, u - 0.03, T1 + 0.08, v - 0.05, u + 0.01, T1 + 0.15, v - 0.02, 0.003, CHR); rod(pcl, u - 0.03, T1 + 0.08, v - 0.04, u + 0.012, T1 + 0.15, v - 0.03, 0.003, CHR);
      tumbler(u + 0.08, T1, v + 0.06); tumbler(u + 0.08, T1 + 0.075, v + 0.06); tumbler(u - 0.07, T1, v + 0.12, false);
      add(woodL, rbox(0.12, 0.012, 0.09, 0.004), u - 0.04, T1 + 0.006, v + 0.26, 1, 1, 1, OAK); add(parts, SP, u - 0.06, T1 + 0.036, v + 0.25, 0.028, 0.024, 0.024, 0xf2d040);
      add(parts, HEMI, u - 0.01, T1 + 0.012, v + 0.27, 0.024, 0.02, 0.022, 0xf2d040, 0, 0, PI / 2); add(parts, CY, u - 0.0105, T1 + 0.012, v + 0.27, 0.021, 0.001, 0.019, 0xf6eca0, 0, 0, PI / 2);
      // the wine glasses, turned over to dry
      for (let k = 0; k < 3; k++) wglass(u - 0.1 + (k % 2) * 0.09, T2, v - 0.3 + k * 0.09, false); }

    // ---- the kitchen's crockery: dinner plates turned (the well, the rim) in the rack by the sink and stood on the corner shelf, two
    // glasses drying upside down, the canisters on the shelf (glazed, wooden lids), the steel kettle on its base by the cooktop
    {const PL = lathe([[0, 0], [0.06, 0], [0.064, 0.004], [0.085, 0.011], [0.108, 0.02], [0.112, 0.023], [0.108, 0.024], [0.083, 0.015], [0.062, 0.008], [0, 0.008]], 32);
      for (let k = 0; k < 5; k++) add(pcl, PL, 7.25, 1.095, 3.6 + k * 0.05, 1, 1, 1, k === 2 ? 0x9ab8c8 : 0xf4f2ec, 0, PI / 2);
      tumbler(7.37, 0.985, 3.83, false); tumbler(7.13, 0.985, 3.84, false);
      for (const du of [-0.13, -0.05, 0.05, 0.13]) { rod(pcl, 7.25 + du, 0.99, 3.55, 7.25 + du, 0.99, 3.85, 0.0025, CHR); for (let k = 0; k < 6; k++) rod(pcl, 7.25 + du, 0.99, 3.575 + k * 0.05, 7.25 + du, 1.05, 3.575 + k * 0.05, 0.002, CHR); }/* the rack's wires and tines */
      for (let k = 0; k < 4; k++) rod(parts, 6.93 + (k % 2) * 0.03, 1.07 + (k >> 1) * 0.03, 1.69 + (k >> 1) * 0.03, 6.93 + (k % 2) * 0.03, 1.15 + (k >> 1) * 0.03, 1.67 + (k >> 1) * 0.03, 0.009, 0x141414);/* the knives' handles in the block */
      for (let k = 0; k < 5; k++) add(pcl, PL, 7.6 - 0.004 * k, 1.705, 2.55 + k * 0.1, 0.8, 0.8, 0.8, 0xf4f2ec, 0, 0, PI / 2.1);
      [[0xe8e4dc, 0.13], [0x2a5a4a, 0.11], [0xd8b080, 0.09]].forEach(([c, h], k) => { const cv = 3.0 + k * 0.12; add(pcl, lathe([[0, 0], [0.03, 0], [0.034, 0.004], [0.036, 0.016], [0.036, h - 0.006], [0.033, h], [0, h]], 24), 7.6, 1.6125, cv, 1, 1, 1, c);/* canisters, tall and lidded (not cups) */
        add(woodL, CY, 7.6, 1.6125 + h + 0.004, cv, 0.0385, 0.014, 0.0385, OAK); add(woodL, CY, 7.6, 1.6125 + h - 0.004, cv, 0.031, 0.012, 0.031, OAK2); add(woodL, SP, 7.6, 1.6125 + h + 0.017, cv, 0.011, 0.008, 0.011, OAK2);
        for (const y of [0.3, 0.36]) add(pcl, CY, 7.6, 1.6125 + h * y, cv, 0.0362, 0.004, 0.0362, k === 1 ? 0xe8e4dc : 0x2a5a4a); });
      add(parts, CY, 6.75, 0.925, 1.78, 0.085, 0.012, 0.085, 0x1c1c1e); add(pcl, lathe([[0, 0], [0.074, 0], [0.079, 0.008], [0.08, 0.1], [0.07, 0.14], [0.05, 0.158], [0.03, 0.164], [0, 0.166]], 30), 6.75, 0.931, 1.78, 1, 1, 1, CHR);
      add(pcl, SP, 6.75, 1.1, 1.78, 0.012, 0.01, 0.012, 0x1c1c1e); add(pcl, TO_(), 6.75, 1.1, 1.78, 0.065, 0.065, 0.12, 0x1c1c1e, 0, 0, 0);
      rod(pcl, 6.68, 0.97, 1.78, 6.62, 1.06, 1.78, 0.009, CHR); }

    // ---- the lava lamp on the top tray: the turned base and cap, and the glass, where a ray march draws the wax rising out of the pool
    // in the warm golden liquid, stretching, meeting another and merging, splitting, cooling at the top and sinking back (one draw)
    {const u = 3.9, v = 5.98, ty = 0.849, BY = 0.165, GH = 0.3, GOLD = 0xb08a52;
      add(pcl, lathe([[0, 0], [0.086, 0], [0.089, 0.006], [0.086, 0.014], [0.07, 0.07], [0.056, 0.12], [0.047, 0.152], [0.045, 0.165], [0, 0.165]], 36), u, ty, v, 1, 1, 1, GOLD);
      add(pcl, lathe([[0.0855, 0.02], [0.0835, 0.036]], 36), u, ty, v, 1, 1, 1, 0x5a4428); for (let k = 0; k < 12; k++) { const a = k * TAU / 12; add(glw, BX, u + Math.sin(a) * 0.0655, ty + 0.085, v + Math.cos(a) * 0.0655, 0.005, 0.026, 0.004, 0x8a3a10, a, -0.27); }/* the band; the vents, the bulb's glow in them */
      add(pcl, lathe([[0, 0], [0.033, 0], [0.034, 0.004], [0.026, 0.045], [0.018, 0.07], [0.012, 0.078], [0, 0.08]], 30), u, ty + BY + GH - 0.006, v, 1, 1, 1, GOLD);
      rod(parts, u - 0.075, ty + 0.012, v - 0.03, u - 0.245, ty + 0.004, v - 0.05, 0.003, 0x141414); rod(parts, u - 0.245, ty + 0.004, v - 0.05, u - 0.245, 0.004, v - 0.08, 0.003, 0x141414); rod(parts, u - 0.245, 0.004, v - 0.08, u - 0.25, 0.004, v - 0.45, 0.003, 0x141414);/* its cord, down behind the cart */
      const PR = [[0.04, 0], [0.049, 0.035], [0.056, 0.1], [0.055, 0.14], [0.046, 0.21], [0.036, 0.27], [0.031, GH]], rAt = y => { for (let k = 1; k < PR.length; k++) if (y <= PR[k][1]) { const t = (y - PR[k - 1][1]) / (PR[k][1] - PR[k - 1][1]); return PR[k - 1][0] + (PR[k][0] - PR[k - 1][0]) * t; } return PR[PR.length - 1][0]; };
      /* (2026-12-01, rebuilt for the stare) the wax: the pool on the coil and the cooled cap (uB 0, 1: flattened), seven blobs; each blob a sphere
         stretched up and down by uS (a blob tearing off the pool is long and thin, one hanging at the top round), the field their sum; the ray
         bends going into the glass (a cylinder of water), so the wax swims as the camera moves; thick wax is darker, its edge lit through,
         its underside lit by the bulb; far wax melts into the amber, which is hotter at the foot */
      const NB = 7, NU = NB + 2, uB = Array.from({ length: NU }, () => new THREE.Vector4()), uS = { value: new Array(NU).fill(1) }, uC = { value: new THREE.Vector3() };
      const lm = new THREE.ShaderMaterial({ uniforms: { uB: { value: uB }, uS, uC }, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec3 vO;void main(){vP=position;vO=normal;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',
        fragmentShader: `uniform vec4 uB[${NU}];uniform float uS[${NU}];uniform vec3 uC;varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec3 vO;
float F(vec3 p){float s=0.0;for(int i=0;i<${NU};i++){vec3 d=p-uB[i].xyz;d.y/=uS[i];s+=uB[i].w*uB[i].w/max(dot(d,d),1e-7);}return s;}
void main(){vec3 r0=normalize(vP-uC),on=normalize(vec3(vO.x,0.0,vO.z)),rd=refract(r0,on,0.78);if(dot(rd,rd)<0.5)rd=r0;
  vec3 p=vP-on*0.001;float t=0.0,hit=-1.0,haze=0.0;const float ST=0.0028;
  for(int i=0;i<44;i++){float f=F(p);haze+=smoothstep(0.35,1.0,f)*ST;if(f>1.0){hit=t;break;}float sp=ST*(1.0+2.2*clamp(1.0-2.5*f,0.0,1.0));p+=rd*sp;t+=sp;if(p.y<-0.002||p.y>${GH.toFixed(3)}||length(p.xz)>0.058)break;}/* (long strides through clear liquid, short near the wax) */
  float hy=clamp(vP.y/${GH.toFixed(3)},0.0,1.0);
  vec3 liq=mix(vec3(1.0,0.6,0.1),vec3(0.98,0.8,0.32),hy)*(0.5+0.65*exp(-vP.y*8.0))+vec3(1.0,0.42,0.08)*min(haze*22.0,0.4);/* (amber, hotter at the foot; the wax behind warms it) */
  vec3 col;float a;
  if(hit>=0.0){float lo=max(hit-ST*3.2,0.0),hi=hit;for(int k=0;k<6;k++){float m=0.5*(lo+hi);if(F(vP-on*0.001+rd*m)>1.0)hi=m;else lo=m;}p=vP-on*0.001+rd*hi;
    vec2 e=vec2(0.0012,0.0);vec3 n=-normalize(vec3(F(p+e.xyy)-F(p-e.xyy),F(p+e.yxy)-F(p-e.yxy),F(p+e.yyx)-F(p-e.yyx)));
    float under=max(-n.y,0.0),heat=exp(-p.y*9.0),th=clamp((F(p+rd*0.014)-1.0)*0.35,0.0,1.0),rim=pow(1.0-abs(dot(n,-rd)),2.2);
    col=mix(vec3(1.0,0.44,0.08),vec3(0.9,0.22,0.04),th*0.45)*(0.66+0.7*under*(0.5+heat)+0.35*heat)+vec3(1.0,0.7,0.32)*rim*0.6;
    float hz=1.0-exp(-hi*15.0);col=mix(col,liq,hz*0.75);a=mix(0.98,0.9,hz);}
  else{col=liq;a=0.86+0.1*exp(-vP.y*8.0);}
  vec3 nv=normalize(vN),vv=normalize(vV);float fr=pow(1.0-abs(dot(nv,vv)),3.0),sx=nv.x;
  col+=vec3(1.0,0.93,0.78)*(fr*0.32+pow(max(dot(nv,normalize(vec3(-0.55,0.25,1.0))),0.0),60.0)*0.5+smoothstep(0.42,0.5,sx)*smoothstep(0.62,0.54,sx)*0.16);a=min(1.0,a+fr*0.3);/* (the glass: its edge, a highlight, a streak down one side) */
  gl_FragColor=vec4(col,a);}` });
      const gm = new THREE.Mesh(lathe(PR, 48), lm); gm.position.set(u, FY + ty + BY, v); gm.renderOrder = 3; g.add(gm); NOFILT.add(gm);/* (2026-12-05, the owner: "if i stare at the lava lamp i cant see it, make it so i can see it in nuit claire": its orange was the look's own orange on the wall's; drawn clear, as the TV is, it reads in every look) */
      // its light, painted: a soft warm wash on the wall behind and a pool on the tray, both breathing with the wax (two draws)
      const wt = glowTex([[0, 'rgba(255,170,60,.55)'], [0.3, 'rgba(255,140,40,.24)'], [0.65, 'rgba(255,110,30,.06)'], [1, 'rgba(255,100,30,0)']]), wM = glowMat(wt, 0.8), pM = glowMat(wt, 0.9);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), wM); wall.position.set(3.642, FY + ty + 0.3, v); wall.rotation.y = PI / 2; wall.renderOrder = 2; g.add(wall);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5).rotateX(-PI / 2), pM); pool.position.set(u, FY + ty + 0.003, v); pool.renderOrder = 2; g.add(pool);
      /* the blobs: a slow cycle each (up slow, a rest at the top, down quicker); 3 and 5 ride with 0 and 2 for a while (two together: merged),
         then part (split); a blob near the pool merges into it, so the wax looks to tear off the pool and drop back in */
      const W = Array.from({ length: NB }, (_, k) => ({ per: 24 + k * 6.1 + (k % 3) * 2.3, ph: k * 0.143 + 0.07, r: 0.012 + 0.0032 * ((k * 3) % 4), sw: k * 2.3 }));
      W[3].per = W[0].per * 1.08; W[3].ph = W[0].ph + 0.01; W[5].per = W[2].per * 0.93; W[5].ph = W[2].ph - 0.012;
      const yAt = (b, t) => { const c = ((t / b.per + b.ph) % 1 + 1) % 1; return c < 0.52 ? 0.5 - 0.5 * Math.cos(c / 0.52 * PI) : c < 0.6 ? 1 : 0.5 + 0.5 * Math.cos((c - 0.6) / 0.4 * PI); };
      FURN.lava = { u, v, y: ty + BY + GH * 0.5, base: ty + BY, track: GH * 0.5, gm, glow: 1 };/* (flatact.js: the stare) */
      gm.onBeforeRender = (r_, s_, cam) => { const t = performance.now() / 1000; uC.value.copy(cam.position); gm.worldToLocal(uC.value);
        uB[0].set(0, 0.004, 0, 0.034 + 0.003 * Math.sin(t * 0.5)); uS.value[0] = 0.42; uB[1].set(0, GH + 0.004, 0, 0.012); uS.value[1] = 0.42;
        let hs = 0; W.forEach((b, i) => { const f = yAt(b, t), df = (yAt(b, t + 0.5) - f) / 0.5 * b.per, y = 0.02 + f * (GH - 0.06), rr = b.r * (1 - 0.2 * f) * (1 + 0.1 * Math.sin(t * 0.7 + b.sw));
          const sw = Math.max(0, rAt(y) - rr - 0.008) * 0.72; hs += f;
          uB[i + 2].set(Math.sin(t * 0.13 + b.sw) * sw, y, Math.cos(t * 0.11 + b.sw * 1.3) * sw, rr); uS.value[i + 2] = 1 + Math.min(0.75, Math.abs(df) * 0.35) * (1 - f * 0.6); });
        FURN.lava.track = uB[3].y;/* (the stare follows the biggest blob up and down) *//* (stretched while it moves, most near the pool) */
        const k = 0.85 + 0.25 * (0.5 + 0.5 * Math.sin(t * 0.37)) * (0.6 + hs / NB); FURN.lava.glow = k; wM.opacity = 0.75 * k; pM.opacity = 0.85 * k; }; }

    // ---- the coffee table (u 4.97–5.73, v 7.33–8.37, top 0.46): a mug either side, an open bottle of red and a glass of it, magazines below
    {const y = 0.46; mug(5.07, y, 7.45, 2.2, 0xc8603a); mug(5.64, y, 7.98, -0.6, 0xefe8da, 0x3a5a8a);
      bottle('pinot', 5.07, y, 8.0, PI / 2 + 0.5, 0.45); /* (no colliders for the bottle, the mugs, the glass: the table top is hers to walk across, 2026-12-05) */ wglass(5.13, y, 7.72, true, 1);
      add(parts, BX, 5.2, 0.137, 7.68, 0.21, 0.006, 0.27, 0x6a8a9a, 0.15); add(parts, BX, 5.21, 0.143, 7.69, 0.2, 0.006, 0.26, 0xe8e0d0, 0.32); add(LB, remap(new THREE.PlaneGeometry(0.2, 0.26).rotateX(-PI / 2), CELL[7]), 5.21, 0.1465, 7.69, 1, 1, 1, null, 0.32); }/* (magazines: on the rattan shelf under it) */

    // ---- the round jute rug under it: braided rows wound round and round, two darker bands, its own texture (one draw)
    {const c = document.createElement('canvas'); c.width = c.height = 512; const r2 = c.getContext('2d'); r2.fillStyle = '#b39a72'; r2.fillRect(0, 0, 512, 512); r2.lineCap = 'round';
      for (let rr = 6, row = 0; rr < 254; rr += 8.5, row++) { const band = row === 17 || row === 18 || row === 25, n = Math.max(6, Math.floor(TAU * rr / 7));
        for (let k = 0; k < n; k++) { const a = (k + (row % 2) * 0.5) / n * TAU, x = 256 + Math.cos(a) * rr, y = 256 + Math.sin(a) * rr, l = 0.9 + 0.2 * rn();
          r2.strokeStyle = band ? `hsl(26,${30 + rn() * 10}%,${38 + rn() * 6}%)` : `hsl(${36 + rn() * 6},${34 + rn() * 10}%,${(k % 2 ? 52 : 60) * l}%)`; r2.lineWidth = 4.2;
          r2.beginPath(); r2.moveTo(x - Math.sin(a + 0.7) * 3.4, y + Math.cos(a + 0.7) * 3.4); r2.lineTo(x + Math.sin(a + 0.7) * 3.4, y - Math.cos(a + 0.7) * 3.4); r2.stroke(); } }
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: tx, emissive: 0x0c0a08 })); m.scale.set(0.95, 1, 1.05); m.position.set(5.3, FY + 0.024, 7.95); g.add(m); }

    // ---- the tub's water: clear, a little milky aqua, rippling; the warm room and the shelf lamp in it, firmer at a glance (Fresnel),
    // a bright line where it meets the enamel. Under it Miko sits: seen through, dimmed and tinted, head and shoulders out
    if (APT.tub) {const [u0, u1, v0, v1, , WY] = APT.tub, W = u1 - u0, D = v1 - v0, uT = { value: 0 }, [lx, lz] = WR(8.5, 1.68);
      const uB = { value: new THREE.Vector4(W / 2, D / 2, 0, 0) }, uBc = { value: new THREE.Color(0xe87aa8) }, uFz = { value: 0 };/* the bath bomb (flatact.js): where it went in, how long ago, its colour, the fizz */
      FURN.tubW = { uB, uBc, uFz, W, D };
      const wm = new THREE.ShaderMaterial({ uniforms: { uT, uL: { value: new THREE.Vector3(lx, FY + 1.25, lz) }, uB, uBc, uFz }, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `uniform float uT;uniform vec3 uL;uniform vec4 uB;uniform vec3 uBc;uniform float uFz;varying vec2 vU;varying vec3 vW;
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vU*vec2(${W.toFixed(3)},${D.toFixed(3)});float t=uT;
  vec2 g=vec2(cos(p.x*31.0+t*1.3+sin(p.y*23.0-t*0.7)),cos(p.y*37.0-t*1.1+sin(p.x*19.0+t*0.9)))*0.05+vec2(cos(p.x*71.0-p.y*53.0+t*2.1),cos(p.y*67.0+p.x*41.0-t*1.7))*0.025;
  vec3 n=normalize(vec3(g.x,1.0,g.y)),V=normalize(cameraPosition-vW),R=reflect(-V,n),L=normalize(uL-vW);
  float fr=0.04+0.96*pow(1.0-max(dot(n,V),0.0),5.0);
  vec3 env=mix(vec3(0.09,0.075,0.07),vec3(0.5,0.38,0.27),smoothstep(0.15,0.95,R.y));
  float sp=pow(max(dot(R,L),0.0),160.0)*1.4+pow(max(dot(R,L),0.0),18.0)*0.12;
  float c=0.5+0.5*sin(p.x*48.0+g.x*40.0+t*0.8)*sin(p.y*52.0+g.y*40.0-t*0.6);
  vec3 body=vec3(0.22,0.38,0.40)*(0.9+0.18*c);
  float e=min(min(p.x,${W.toFixed(3)}-p.x),min(p.y,${D.toFixed(3)}-p.y));
  float foam=0.0;if(uB.w>0.0){vec2 q=p-uB.xy;float r=length(q),an=atan(q.y,q.x),e2=uB.z,R=0.05+0.3*sqrt(e2);/* the colour spreading out from the bomb in swirls, then all of it */
    float sw=sin(an*3.0+r*34.0-e2*0.9+sin(p.x*21.0+p.y*17.0+t*0.35)*1.6)*smoothstep(0.0,0.12,r),cov=smoothstep(R,R-0.2,r+sw*0.06);
    body=mix(body,mix(uBc*0.72,min(uBc*1.18+0.1,vec3(1.0)),0.5+0.5*sw),cov*0.88);
    vec2 fq=p*55.0+vec2(sin(an+t*0.3),cos(an-t*0.25))*1.5;float n1=n2(fq)*0.6+n2(fq*2.3+t*0.4)*0.4;foam=uFz*smoothstep(0.16+0.1*uFz,0.0,r)*smoothstep(0.3,0.8,n1+0.3*uFz)+cov*0.22*smoothstep(0.035,0.0,e)*n1;}/* (foam round it while it fizzes; a little left at the enamel) */
  vec3 col=mix(body,env,fr*(1.0-foam))+vec3(1.0,0.86,0.62)*sp+vec3(0.55,0.62,0.6)*exp(-e*260.0)*0.13*(1.0-0.8*fr);/* (the line at the enamel: no brighter at a grazing look, the far end) */
  col=mix(col,vec3(0.96,0.93,0.92),clamp(foam,0.0,0.9));gl_FragColor=vec4(col,clamp(0.7+fr*0.3+exp(-e*260.0)*0.1+foam*0.3,0.0,1.0));}` });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-PI / 2), wm); m.position.set((u0 + u1) / 2, FY + WY, (v0 + v1) / 2); m.renderOrder = 2; g.add(m);
      m.onBeforeRender = () => { uT.value = performance.now() / 1000 % 1000; }; }

    // ---- the aquarium's filter: a little hang-on box on its end glass, the intake down into the water, the lip spilling over
    if (FURN.tank) {const [AU0, AV0] = FURN.tank, x1 = AU0 + 0.15, gY = 0.953, TH = 0.21;
      add(parts, rbox(0.05, 0.11, 0.09, 0.008), x1 + 0.032, gY + TH - 0.035, AV0 - 0.01, 1, 1, 1, 0x1c1c20); add(parts, rbox(0.054, 0.014, 0.094, 0.005), x1 + 0.032, gY + TH + 0.024, AV0 - 0.01, 1, 1, 1, 0x2a2a30);
      add(parts, BX, x1 + 0.004, gY + TH + 0.012, AV0 - 0.01, 0.022, 0.006, 0.07, 0x1c1c20); add(parts, BX, x1 - 0.012, gY + TH - 0.004, AV0 - 0.01, 0.014, 0.004, 0.066, 0x1c1c20);
      rod(GL, x1 - 0.018, gY + TH + 0.01, AV0 + 0.02, x1 - 0.018, gY + 0.05, AV0 + 0.02, 0.006, 0xc8dcdc); add(parts, CY, x1 - 0.018, gY + 0.055, AV0 + 0.02, 0.008, 0.03, 0.008, 0x2a2a2e);
      add(lit, BX, x1 - 0.02, gY + TH - 0.02, AV0 - 0.01, 0.004, 0.03, 0.06, 0xd8f4ff); }

    // ---- soft things, sewn: the white sectional (boucle, rounded cushions up on walnut legs, its back cushions, rolled arms, pillows);
    // the pink knit throw draped over the chaise's end and down; in the bedroom the duvet, rumpled and hanging over the sides, linen
    // pillows plumped, a mustard knit throw across the foot. Cloth: BC LN KN TY (one mesh, fabric.js: each list its weave, a part's .w its own)
    // a cloth draped: flat on top over [ua,ub]×[va,vb] at y, rumpled; hanging down the sides by hu0 hu1 hv0 hv1, folding as it falls
    /* (2026-12-21, the owner: "displacement mapping on the sofa and bed") o.quilt [size, depth]: sewn through in squares that puff between
       the seams (the duvet), round its mean height; o.w: a weave of its own */
    const drape = (L, c, ua, ub, va, vb, y, hu0, hu1, hv0, hv1, rum = 0.01, fold = 0.02, n = 44, out = 0.012, o = {}) => { const A0 = ua - hu0, A1 = ub + hu1, B0 = va - hv0, B1 = vb + hv1, q = new THREE.PlaneGeometry(1, 1, n, n).rotateX(-PI / 2), p = q.attributes.position, uv = q.attributes.uv, QS = o.quilt;
      for (let k = 0; k < p.count; k++) { const a = A0 + uv.getX(k) * (A1 - A0), b = B0 + (1 - uv.getY(k)) * (B1 - B0), du = a < ua ? a - ua : a > ub ? a - ub : 0, dv = b < va ? b - va : b > vb ? b - vb : 0, d = Math.hypot(du, dv), t = Math.min(1, d * 8);
        const qz = QS ? QS[1] * (Math.pow(Math.abs(Math.sin(PI * (a - ua) / QS[0]) * Math.sin(PI * ((b - (va + vb) / 2) / QS[0] + 0.5))), 0.6) - 0.5) : 0;
        const r = rum * (Math.sin(a * 9 + b * 3) * Math.cos(b * 7 - a * 2) * 0.8 + Math.sin(a * 23 + b * 17) * 0.35) * (1 - t), fu = du ? Math.sign(du) * (out + qz * t + fold * t * (0.5 + 0.5 * Math.sin(b * 38 + a * 5))) : 0, fv = dv ? Math.sign(dv) * (out + qz * t + fold * t * (0.5 + 0.5 * Math.sin(a * 38 + b * 5))) : 0;
        p.setXYZ(k, Math.min(ub, Math.max(ua, a)) + fu, FY + y + r + qz * (1 - t) - d * (d > 0.04 ? 1 : d / 0.04), Math.min(vb, Math.max(va, b)) + fv); }
      q.computeVertexNormals(); L.push({ g: q, m: null, c, w: o.w }); };
    /* a pillow: plump in the middle, thin at the seams, its thin axis along x. (2026-12-21) at its real size, finer, with its piping if it
       has one (fabric.js pillow()): w its weave, pc pw the cord's colour and weave */
    const PIL = (L, w, t, h, wd, o, u, y, v, c, ry, rz, pc, pw = FL.linen) => { const pl = pillow(t, h, wd, o), m = mat(u, FY + y, v, 0, ry, rz); L.push({ g: pl.g, m, c, w }); if (pl.pipe) L.push({ g: pl.pipe, m, c: pc, w: pw }); };
    {const u0 = 6.12, u1 = 7.06, v0 = 6.95, v1 = 9.35, cu0 = 5.1, cv0 = 8.45, va = v0 + 0.24, vb = v1 + 0.24, CRM = 0xeee8da, CRM2 = 0xe6dfd0, CREAM = 0xeee4d0;
      /* (2026-12-21, the owner: "sectional sofa the way we currently have it with the same size, but with texture layering on the sofa and
         pillows, mid century modern vibe too" / "displacement mapping on the sofa and bed") the same footprint, seat and arms, now up on six
         tapered walnut legs, splayed a little, brass shoes (for the dark plinth it stood on); every cushion a real soft shape (fabric.js
         cushion()): the base bellied, the seats crowned and piped round the top, the back cushions diamond-tufted with covered buttons and
         piped round the face, the arm rolls piped round their fronts; four pillows in four weaves (teal velvet piped in cream, olive linen,
         mustard chunky knit, a rust and mustard diamond print piped in rust); a striped throw over the doorway arm. The sofa stays white */
      const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(), X1 = new THREE.Vector3(1, 0, 0), N3 = new THREE.Vector3();
      const sew = (cu, u, y, v, c, o = {}) => { const m = mat(u, FY + y, v, 0, 0, o.rz || 0); BC.push({ g: cu.g, m, c });
        for (const pp of cu.pipes) BC.push({ g: pp, m, c });/* (self piping) */
        for (const [x, yy, z, nx, ny, nz] of cu.buttons) BC.push({ g: SP, m: m.clone().multiply(M4.compose(V3.set(x, yy, z), Q4.setFromUnitVectors(X1, N3.set(nx, ny, nz)), S3.set(0.007, 0.013, 0.013))), c, k: 0.84 }); };
      for (const [lu, lv, du, dv] of [[6.17, 7.0, -1, -1], [7.01, 7.0, 1, -1], [7.01, 9.54, 1, 1], [6.17, 9.54, -1, 1], [5.15, 8.5, -1, -1], [5.15, 9.3, -1, 1]]) {
        add(woodL, LEG, lu, 0.05, lv, 0.021, 0.1, 0.021, WAL, 0, -dv * 0.12, du * 0.12); add(parts, LEG, lu + du * 0.0055, 0.008, lv + dv * 0.0055, 0.0135, 0.016, 0.0135, BRASS, 0, -dv * 0.12, du * 0.12); }
      sew(cushion(u1 - u0, 0.3, v1 - v0, 0.03, { bulge: 0.008 }), (u0 + u1) / 2, 0.25, (v0 + v1) / 2, CRM); sew(cushion(u0 - cu0 + 0.04, 0.3, v1 - cv0, 0.03, { bulge: 0.008 }), (cu0 + u0) / 2 + 0.02, 0.25, (cv0 + v1) / 2, CRM);
      for (const [a, b] of [[va + 0.02, 8.29], [8.29, 9.33]]) sew(cushion(6.86 - u0 - 0.02, 0.13, b - a - 0.025, 0.05, { sag: 0.012, bulge: 0.01, dimple: [[-0.06, 0, 0.2, 0.006]], pipe: ['y'] }), (u0 + 6.86) / 2, 0.46, (a + b) / 2, CRM2);
      sew(cushion(u0 - cu0 - 0.03, 0.13, v1 - cv0 - 0.04, 0.05, { sag: 0.012, bulge: 0.01, pipe: ['y'] }), (cu0 + u0) / 2, 0.46, (cv0 + v1) / 2, CRM2);
      sew(cushion(0.2, 0.74, v1 - v0, 0.05, { bulge: 0.004, step: 0.05 }), 6.96, 0.47, (v0 + v1) / 2, CRM);
      for (const [a, b] of [[v0, va], [v1, vb]]) { const m = (a + b) / 2, rv = (b - a) / 2 + 0.004, pts = [];
        sew(cushion(u1 - u0, 0.5, b - a, 0.05, { bulge: 0.006 }), (u0 + u1) / 2, 0.35, m, CRM); add(BC, CY, (u0 + u1) / 2 - 0.02, 0.61, m, 0.07, u1 - u0 - 0.04, rv, CRM2, 0, 0, PI / 2);
        for (let i = 0; i < 40; i++) { const t = i / 40 * TAU, cs = Math.cos(t), sn = Math.sin(t); pts.push([u0, FY + 0.61 + 0.07 * sn, m + rv * cs, -0.7, 0.7 * sn, 0.7 * cs]); } BC.push({ g: tube(pts, 0.005), m: null, c: CRM2 }); }/* the arms, their tops rolled, piped round the front */
      for (const [a, b] of [[va + 0.03, 8.29], [8.29, 9.33]]) { const L = b - a - 0.04, q = L / 2 - 0.17;
        sew(cushion(0.24, 0.46, L, 0.09, { step: 0.018, bulge: 0.01, pipe: ['-x'], tuft: { f: '-x', b: [[0.075, 0], [0.075, -q], [0.075, q], [-0.075, -q / 2], [-0.075, q / 2]], depth: 0.016, r: 0.03, link: 0.3, puff: 0.004 } }), 6.74, 0.7, (a + b) / 2, CRM2, { rz: -0.12 }); }
      PIL(LN, FL.velvet, 0.16, 0.42, 0.44, { pipe: 0.005 }, 6.62, 0.72, va + 0.32, 0x50b0aa, 0, -0.2, CREAM);/* teal velvet, cream piping (light enough to stay teal under the warm night lamps) */
      PIL(LN, FL.linen, 0.12, 0.3, 0.34, {}, 6.47, 0.675, va + 0.52, 0x80aa4c, 0.3, -0.32);/* olive linen, leaning on it (its green above its red: olive, not brown, at night) */
      PIL(KN, FL.chunky, 0.15, 0.38, 0.4, {}, 6.6, 0.71, 8.28, 0xd6a03e, 0.12, -0.18);/* mustard chunky knit */
      PIL(LN, FL.print, 0.15, 0.34, 0.38, { pipe: 0.005 }, 6.5, 0.68, 9.07, CREAM, -0.1, -0.25, 0xa8462a);/* the diamond print, rust piping */
      /* the striped throw (cream, rust and olive) over the doorway arm: up its outside, over the roll, down inside to the seat, fringed */
      {const P = [[v0 - 0.002, 0.3], [v0 - 0.002, 0.52]]; for (let i = 0; i <= 14; i++) { const t = PI - i / 14 * PI; P.push([(v0 + va) / 2 + 0.126 * Math.cos(t), 0.612 + 0.072 * Math.sin(t)]); } P.push([va + 0.006, 0.55]);
        BC.push({ g: sheetOver(P, 6.3, 6.78, { th: 0.008, fold: 0.01, fringe: 0.03, top: 0.375 }), m: new THREE.Matrix4().makeTranslation(0, FY, 0), c: CREAM, w: FL.stripe }); }
      // the pink throw over the chaise, falling over its end and down the window side
      drape(KN, 0xe8a2b8, 5.12, 6.05, 8.47, 9.33, 0.535, 0.4, 0, 0, 0.36, 0.016, 0.03); }
    {const BV = 7.03, DUV = 0xf2f2f4;
      /* (2026-12-21, the owner: "boucle texture on the sofa and bed" / "displacement mapping on the sofa and bed") the bed layered: the
         duvet box-quilted, over its foot half a cream coverlet woven with teal and mustard arcs (its head edge turned back), the mustard
         throw a chunky knit; the pillows finer, the small one velvet piped in cream */
      drape(LN, DUV, 0.96, 2.3, BV - 0.82, BV + 0.82, 0.545, 0, 0.25, 0.25, 0.25, 0.012, 0.018, 64, 0.012, { quilt: [0.27, 0.014] });
      drape(LN, 0xece4d2, 1.42, 2.3, BV - 0.82, BV + 0.82, 0.566, 0, 0.22, 0.03, 0.2, 0.006, 0.006, 40, 0.034, { w: FL.arcs });
      LN.push({ g: CY, m: mat(1.425, FY + 0.562, BV, PI / 2, 0, 0, 0.018, 1.66, 0.012), c: 0xece4d2, w: FL.arcs });/* the coverlet's turned-back edge */
      /* (2026-12-05, the owner: they slanted outward and Miko went through them) the two big ones stood up square against the headboard, leaning
         back 30° from upright, their backs on it (u 0.335) and their feet on the mattress (0.51); the small one leaning on them. Under them a
         stair of soft colliders (0.74, then 0.95 against the headboard): she climbs them a little sunk in, never through */
      for (const e of [-1, 1]) PIL(LN, FL.linen, 0.15, 0.44, 0.62, {}, 0.51, 0.73, BV + e * 0.34, e > 0 ? 0xf6f6f4 : 0xeeedea, 0, PI / 2 - 1.05);
      PIL(LN, FL.velvet, 0.12, 0.3, 0.42, { pipe: 0.0045 }, 0.734, 0.654, BV + 0.3, 0x9aa8b8, 0.06, PI / 2 - 0.9, 0xeee4d0);/* a smaller one in front, blue-grey */
      col(0.415, BV, 0.085, 0.64, 0.95); col(0.56, BV, 0.06, 0.64, 0.74); col(0.72, BV + 0.3, 0.09, 0.2, 0.64);
      drape(KN, 0xc89a48, 1.86, 2.3, BV - 0.86, BV + 0.86, 0.585, 0, 0.27, 0.22, 0.22, 0.006, 0.02, 30, 0.042, { w: FL.chunky }); }/* the knit throw across the foot */
    // ---- the living room's TV (world.js: the panel, its screen home.js's): the slim back housing, the neck on its stand, a silver
    // badge and the standby light on the chin; the game console beside it, white shells round a black core, its blue strip; a controller
    {const v = 7.7; add(parts, rbox(0.045, 0.46, 0.84, 0.012), 3.748, 0.99, v, 1, 1, 1, 0x1e1e22); add(parts, BX, 3.78, 0.695, v, 0.03, 0.06, 0.08, 0x141416); add(parts, rbox(0.14, 0.012, 0.32, 0.005), 3.8, 0.676, v, 1, 1, 1, 0x26262a);
      add(parts, BX, 3.8155, 0.672, v, 0.002, 0.007, 0.05, 0xb8bcc2); add(glw, BX, 3.8155, 0.672, v + 0.5, 0.002, 0.004, 0.006, 0xff3020);
      const cu = 3.8, cv = v - 0.47; add(parts, BX, cu, 0.7, cv, 0.13, 0.1, 0.014, 0x141416); for (const e of [-1, 1]) add(pcl, rbox(0.145, 0.11, 0.008, 0.003), cu, 0.702, cv + e * 0.011, 1, 1, 1, 0xf2f2f2);
      add(glw, BX, cu + 0.066, 0.752, cv, 0.002, 0.004, 0.012, 0x5aa0ff); add(parts, CY, cu + 0.066, 0.69, cv, 0.006, 0.002, 0.006, 0x2a2a2e, 0, 0, PI / 2);
      {const pu = 3.96, pv = 7.28, a = 0.5; P(pcl, rbox(0.1, 0.022, 0.06, 0.01), pu, pv, a, 0, 0, 0.652, 1, 1, 1, 0xf0f0f0); for (const e of [-1, 1]) { P(pcl, SP, pu, pv, a, e * 0.042, -0.022, 0.65, 0.022, 0.014, 0.03, 0xf0f0f0); P(parts, CY, pu, pv, a, e * 0.018, 0.008, 0.668, 0.008, 0.008, 0.008, 0x1a1a1c); }
        P(parts, BX, pu, pv, a, 0, 0.012, 0.664, 0.03, 0.002, 0.02, 0x2a2a2e); } }
    // the mirrors: glass that holds the room (a soft warm gradient, a pale streak of light across it), not a flat grey card
    {const c = document.createElement('canvas'); c.width = 128; c.height = 256; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5a4c44'); gr.addColorStop(0.55, '#8a7464'); gr.addColorStop(1, '#4a3e38'); q.fillStyle = gr; q.fillRect(0, 0, 128, 256);
      q.fillStyle = 'rgba(40,30,26,.5)'; q.fillRect(0, 150, 128, 106); for (const [x, w, a] of [[20, 34, 0.16], [62, 10, 0.12], [86, 20, 0.08]]) { q.save(); q.translate(x, 0); q.transform(1, 0, -0.5, 1, 0, 0); q.fillStyle = `rgba(255,236,214,${a})`; q.fillRect(0, 0, w, 256); q.restore(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const mg = mergeUV([{ g: new THREE.PlaneGeometry(0.56, 0.66), m: mat(0.3595, FY + 1.55, 2.12, 0, PI / 2, 0) }, { g: new THREE.PlaneGeometry(0.6, 0.74), m: mat(10.4265, FY + 1.6, 3.95, 0, -PI / 2, 0) }]);
      g.add(new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ map: t, color: 0xe8e0d8 }))); }

    if (GL.length) { const gmat = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.32, shininess: 120, specular: 0x9a9a9a, emissive: 0x0c1012, depthWrite: false, side: THREE.DoubleSide });
      gmat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a=clamp(diffuseColor.a*(0.55+2.2*pow(1.0-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.0)),0.0,0.92);'); };
      gmat.customProgramCacheKey = () => 'aptglassw'; const gg = mergeParts(GL);
      /* two passes, the far side of every glass first, then the near: a tumbler stacked in another, a bottle behind a glass, sort right */
      const back = new THREE.Mesh(gg, gmat.clone()); back.material.side = THREE.BackSide; back.material.onBeforeCompile = gmat.onBeforeCompile; back.material.customProgramCacheKey = gmat.customProgramCacheKey; back.renderOrder = 2.45; g.add(back);
      gmat.side = THREE.FrontSide; const m = new THREE.Mesh(gg, gmat); m.renderOrder = 2.5; g.add(m); }
    if (LB.length) { const m = new THREE.Mesh(mergeUV(LB), new THREE.MeshLambertMaterial({ map: atlas, emissive: 0x0c0a08 })); g.add(m); } }

  // ---------------------------------------------------------------- the halos
  {const dot = glowTex([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,.55)'], [0.5, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
    for (const sz in HALO) { const h = HALO[sz], bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(h.p, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(h.c, 3));
      const pts = new THREE.Points(bg, new THREE.PointsMaterial({ size: +sz, map: dot, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pts.renderOrder = 5; g.add(pts); } }

  // ---------------------------------------------------------------- merge: one mesh per material, the flat's own textures
  for (const [L, m] of [[parts, patMat(0)], [woodL, patMat(1)], [fabL, patMat(2)], [dbl, patMat(3, true)], [plantS, swayMat()]]) if (L.length) g.add(new THREE.Mesh(mergeParts(L), m));
  FURN.anim.push(dt => { SWAY.value += Math.min(dt, 0.05); });/* (the plants' clock) */
  /* (2026-12-21, the owner: "boucle texture on the sofa and bed" / "sheen shader on the sofa and bed too") every cloth one mesh, one
     draw (it was four): fabric.js's weaves, sheen and relief, each list its weave (boucle, linen, knit, terry), a part's .w its own */
  g.add(new THREE.Mesh(mergeFab([[BC, FL.boucle], [LN, FL.linen], [KN, FL.knit], [TY, FL.terry]]), fabricMat()));
  for (let k = 0; k < 21856; k++) cr();/* (the old canvas weaves' dice: the leaves' marbling below stays as it was) */
  if (lit.length) g.add(new THREE.Mesh(mergeParts(lit), new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x9a8a78, side: THREE.DoubleSide })));
  if (pcl.length) g.add(new THREE.Mesh(mergeParts(pcl), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x555555, side: THREE.DoubleSide })));
  shineBuild(g);/* (2026-12-21, the owner: "microfacet shading on the leather highlights. (maybe the drum chair and office chairs)") the leather joins the arc lamp's shining mesh: one draw */
  if (glw.length) g.add(new THREE.Mesh(mergeParts(glw), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
  /* the pothos leaves: a canvas of veins (the midrib, curved side veins, a paler marbling) on the heart, tinted by each leaf's own green */
  const veins = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#ececec'; q.fillRect(0, 0, 128, 128);
    q.globalAlpha = 0.18; for (let k = 0; k < 14; k++) { q.fillStyle = '#ffffe0'; q.beginPath(); q.ellipse(30 + cr() * 68, 20 + cr() * 90, 3 + cr() * 9, 1.5 + cr() * 3, cr() * PI, 0, TAU); q.fill(); } q.globalAlpha = 1;
    q.strokeStyle = 'rgba(255,255,230,.85)'; q.lineWidth = 2.4; q.beginPath(); q.moveTo(64, 128); q.quadraticCurveTo(62, 60, 64, 0); q.stroke(); q.lineWidth = 1.1; q.strokeStyle = 'rgba(255,255,230,.6)';
    for (let k = 0; k < 6; k++) { const y = 118 - k * 17; for (const e of [-1, 1]) { q.beginPath(); q.moveTo(64, y); q.quadraticCurveTo(64 + e * 22, y - 8, 64 + e * (40 - k * 4), y - 24); q.stroke(); } }
    const gr = q.createRadialGradient(64, 70, 30, 64, 70, 70); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.repeat.set(0.8, 1); t.offset.set(0.5, 0); return t; })();
  {const n = LV.length / 2, im = new THREE.InstancedMesh(HEART, potMat(veins), n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { im.setMatrixAt(i, LV[i * 2]); im.setColorAt(i, c.set(LV[i * 2 + 1])); } im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); g.add(im); FURN.leaves = im; }/* (flatplants.js grows and wilts them) */
  console.info('[home] furnished the bedroom and the studio:', parts.length + woodL.length + fabL.length + dbl.length + plantS.length + lit.length + glw.length + pcl.length, 'parts,', LV.length / 2, 'pothos leaves,', Math.round(performance.now() - t0), 'ms');
}
/* the pothos leaves: each turns a touch about its stem in the window's air (by its own place: instanceMatrix[3]) */
function potMat(veins) { const m = new THREE.MeshLambertMaterial({ map: veins, side: THREE.DoubleSide, emissive: 0x0c0a08 });
  m.onBeforeCompile = sh => { sh.uniforms.uSway = SWAY; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSway;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec3 ip=instanceMatrix[3].xyz;float wk=smoothstep(7.4,8.6,ip.z);float ph=ip.x*11.0+ip.y*7.0+ip.z*5.0;transformed.x+=sin(uSway*1.6+ph)*0.09*wk*transformed.y;transformed.z+=sin(uSway*1.2+ph*1.3)*0.06*wk*transformed.y;}\n#endif'); };
  m.customProgramCacheKey = () => 'aptpothosw'; return m; }
let _to = null; const TO_ = () => _to || (_to = new THREE.TorusGeometry(1, 0.12, 8, 28));
