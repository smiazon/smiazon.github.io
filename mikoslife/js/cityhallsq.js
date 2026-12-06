// ============================================================================
//  Place Vauquelin, City Hall's square (owner, 2026-12-06: "populate the city hall park square and add a fountain in the middle and
//  add lights"): between City Hall and the old courthouse, open at its end onto Notre-Dame and Place Jacques-Cartier down to the river.
//  A granite fountain in the middle where the map leaves its hole (an octagonal basin, a column, two bowls spilling over, a plume and
//  eight jets, the water one mesh and one shader), heritage lanterns round the square and in-ground uplights round the basin (night
//  only), more benches along its edges, and its people: on the benches and the basin's rim, strolling, standing about, kids round
//  the fountain, someone walking a dog. Fewer at night (the hour's crowd, main.js crowdAt), never empty.
//  Two hooks: squareGround (events.js clearEventGround, before the models load) and addSquare (events.js: its ev registry).
// ============================================================================
import { THREE, scene, camera, PI, TAU, mat, BOXB, CYLB, SPH, SPH0, addLight, addHalo, addObb, dropSmallCols, LAMP, S } from './core.js';
import { heightAt, maskAt, M } from './world.js';
import { place, MODEL_LIST } from './models.js';
import { Body, PEOPLE, seeded } from './people.js';
import { Q as QUAL } from './quality.js';

/* the frame: the middle of the lawn-paved rectangle between City Hall (+u) and the old courthouse (-u), v along it toward Notre-Dame
   and the river (the map's Place Vauquelin and its trees begin at v ≈ 18; Champ-de-Mars opens behind, v < -21). It runs u -17 … 16 */
const C = { x: 161.8, z: -426.8, deg: 119.1 }, YAW = (180 - C.deg) * PI / 180, FX = Math.sin(YAW), FZ = Math.cos(YAW);
const W = (u, v) => [C.x + u * FZ + v * FX, C.z - u * FX + v * FZ];
const R = 4.3, RW = 0.42, RIM = 0.56;/* the basin: apothem to the wall's middle, the wall's thickness, the rim's height */
export const SQ = { lamps: [], benches: [], up: [] };
let sd = 7321; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

/* at load, before the models are instanced: the middle cleared for the fountain, heritage lanterns round the square and the fountain,
   benches along the square's two long sides and round the fountain facing it (the town's own bench and lamp models, its own lights) */
export function squareGround(TREES) {
  const ta = []; let nt = 0, nm = 0;
  for (let i = TREES.length - 1; i >= 0; i--) { const t = TREES[i]; if (Math.hypot(t.x - C.x, t.z - C.z) < R + 2.6) { dropSmallCols(t.x, t.z, 0.8); TREES.splice(i, 1); nt++; } }
  for (let i = MODEL_LIST.length - 1; i >= 0; i--) { const m = MODEL_LIST[i]; if (Math.hypot(m.x - C.x, m.z - C.z) < R + 2.6) { dropSmallCols(m.x, m.z, 0.6); MODEL_LIST.splice(i, 1); nm++; } }
  const ok = (x, z, r) => { const k = maskAt(x, z); if (k === M.BLD || k === M.ROAD || k === M.WATER) return false; for (const t of TREES) if (Math.abs(t.x - x) < r && Math.abs(t.z - z) < r && Math.hypot(t.x - x, t.z - z) < r) return false; return true; };
  const lampNear = (x, z, r) => MODEL_LIST.some(m => /lamp/.test(m.k) && Math.hypot(m.x - x, m.z - z) < r);
  const lamp = (u, v) => { const [x, z] = W(u, v); if (!ok(x, z, 1.1) || lampNear(x, z, 5)) return; if (!place('heritage_lamp', x, 0, z, YAW, 1.15)) return;
    addLight(x, 4, z, 0xffc68a, 12, 17).p = 2; addHalo(x, 4.1, z, 2.8, '#ffd29a', 0.45); addHalo(x, 4.1, z, 7, '#ffc68a', 0.08); addObb(x, z, 0.15, 0.15, 0, 4.8, -1); SQ.lamps.push([u, v]); };
  const bench = (u, v, ry, sit) => { const [x, z] = W(u, v), by = YAW + ry; if (!ok(x, z, 1.3)) return; if (!place('street_bench', x, 0, z, by, 0.8)) return;
    const m = MODEL_LIST[MODEL_LIST.length - 1]; if (sit) m.used = true;/* (ours to seat: npclife leaves it be) */ addObb(x, z, 0.95, 0.28, by, 0.48, -1); SQ.benches.push([u, v, ry, sit]); };
  /* the lanterns: down both long sides, and four on the fountain's diagonals */
  for (const s of [-1, 1]) for (const v of [-21, -10.5, 0, 10.5, 21]) lamp(s * 13.6, v);
  for (const a of [1, 3, 5, 7]) lamp(Math.cos(a * PI / 4) * 8.6, Math.sin(a * PI / 4) * 8.6);
  /* the benches: between the lanterns along the sides, facing in; round the fountain on its axes, facing it */
  for (const s of [-1, 1]) [-15.75, -5.25, 5.25, 15.75].forEach((v, j) => bench(s * 14.4, v, s > 0 ? -PI / 2 : PI / 2, j !== (s > 0 ? 1 : 2)));/* (one each side left free: the town's own sitters, npclife) */
  for (const [u, v, ry] of [[0, -8.4, 0], [0, 8.4, PI], [-8.4, 0, PI / 2], [8.4, 0, -PI / 2]]) bench(u, v, ry, true);
  /* the uplights' spots, in the paving round the basin */
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4; SQ.up.push([Math.cos(a) * (R + 1.05), Math.sin(a) * (R + 1.05)]); }
  console.info('[cityhallsq] Place Vauquelin:', SQ.lamps.length, 'lanterns,', SQ.benches.length, 'benches;', nt, 'trees and', nm, 'props cleared for the fountain'); }

/* the water: every surface and every falling sheet in one mesh, one shader. wk 0: a still surface with soft rings; 1: a sheet falling
   off a lip; 2: a jet. wf runs 0 at the source to 1 where it lands, wx across it */
function waterMesh(yb1, yb2, ytop) {
  const P = [], WK = [], WF = [], WX = [];
  const add = (g, kind, flow) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); WK.push(kind); const [f, x] = flow(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); WF.push(f); WX.push(x); } };
  const disc = (r, y, n, t0 = 0) => new THREE.CircleGeometry(r, n, t0).rotateX(-PI / 2).translate(0, y, 0);
  add(disc((R - RW / 2 + 0.02) / Math.cos(PI / 8), 0.44, 8, PI / 8), 0, () => [0, 0]);/* the basin (an octagon, the wall's own) */
  add(disc(1.86, yb1 + 0.1, 28), 0, () => [0, 0]); add(disc(0.98, yb2 + 0.08, 20), 0, () => [0, 0]);
  const sheet = (r0, y0, r1, y1) => { const pts = []; for (let i = 0; i <= 6; i++) { const f = i / 6; pts.push(new THREE.Vector2(r0 + (r1 - r0) * Math.sqrt(f), y0 + (y1 - y0) * f * f * 0.65 + (y1 - y0) * f * 0.35)); } return new THREE.LatheGeometry(pts, 40); };
  add(sheet(2.1, yb1 + 0.15, 2.55, 0.44), 1, (x, y) => [y, x]);/* off the big bowl into the basin */
  add(sheet(1.04, yb2 + 0.12, 1.32, yb1 + 0.1), 1, (x, y) => [y, x]);/* off the small one into the big */
  { const pts = []; for (let i = 0; i <= 8; i++) { const f = i / 8, r = 0.04 + f * 0.82, y = ytop + 0.95 - f * f * (ytop + 0.95 - yb2 - 0.08); pts.push(new THREE.Vector2(r, y)); } add(new THREE.LatheGeometry(pts, 24), 1, (x, y) => [y, x]); }/* the plume's crown, falling into the top bowl */
  add(new THREE.CylinderGeometry(0.05, 0.08, 0.95, 8, 1, true).translate(0, ytop + 0.475, 0), 2, (x, y) => [1 - y, x]);/* the plume itself */
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a), q = (r, y) => new THREE.Vector3(c * r, y, s * r);
    add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(q(R - 0.35, RIM - 0.02), q(R - 1.2, 1.75), q(2.75, 0.44)), 14, 0.035, 5, false), 2, (x, y) => [x, y]); }/* eight jets from the rim, arcing in */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('wk', new THREE.Float32BufferAttribute(WK, 1)); g.setAttribute('wf', new THREE.Float32BufferAttribute(WF, 1)); g.setAttribute('wx', new THREE.Float32BufferAttribute(WX, 1));
  const U = { uT: { value: 0 }, uN: { value: 0 } }, m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float wk;attribute float wf;attribute float wx;varying float vK;varying float vF;varying float vX;varying vec3 vL;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=wk;vF=wf;vX=wx;vL=position;');
    sh.fragmentShader = 'uniform float uT;uniform float uN;varying float vK;varying float vF;varying float vX;varying vec3 vL;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 deep=vec3(0.16,0.27,0.31),lite=vec3(0.55,0.70,0.74),warm=vec3(1.0,0.80,0.52);float al;
      if(vK<0.5){float r=length(vL.xz),an=atan(vL.z,vL.x);float rip=0.5+0.5*sin(r*10.0-uT*2.6+sin(an*3.0+uT*0.7)*0.8);rip*=0.6+0.4*sin(r*4.3+an*5.0-uT*1.1);
        float edge=smoothstep(0.75,1.0,fract(r*1.3-uT*0.45));diffuseColor.rgb=mix(deep,lite,0.25+0.45*rip)+edge*0.12;al=0.88;
        diffuseColor.rgb+=uN*warm*(0.22+0.25*rip)*smoothstep(4.2,1.0,abs(r-2.8)+0.6);}/* (at night lit from below: brightest over the lamps in the floor) */
      else{float c=floor(vX*(vK<1.5?96.0:3.0)),n=fract(sin(c*12.9898)*43758.55),sp=vK<1.5?1.6:2.4,p=fract(vF*(vK<1.5?3.0:5.0)-uT*sp*(0.8+0.4*n)+n);
        float st=smoothstep(0.0,0.25,p)*(1.0-smoothstep(0.45,1.0,p));diffuseColor.rgb=mix(lite,vec3(0.93,0.97,1.0),0.25+0.6*st);al=(vK<1.5?0.38:0.55)+0.4*st;al*=smoothstep(0.0,0.08,vF)*0.6+0.4;
        diffuseColor.rgb+=uN*warm*(0.25+0.3*st);}
      diffuseColor.a=al;`); };
  m.customProgramCacheKey = () => 'chsqWater'; const me = new THREE.Mesh(g, m); me.renderOrder = 2; return { me, U }; }

/* the event: built the first time Miko comes near (events.js ev), its people the events' own real bodies */
export function addSquare({ ev, glowP, EVB }) {
  ev('chsq', C.x, C.z, C.deg, 130, K => {
    const low = QUAL.low, STONE = 0x9a958c, STONE2 = 0xb3aea3, DARK = 0x6e6a63, gs = [], up = [], walkers = []; sd = 7321;
    const P = (u, v, ry, pose, o, k) => { const n0 = EVB.cur.length; K.person(u, v, ry, pose, o); if (EVB.cur.length > n0) EVB.cur[n0].k = k; };/* (k: the hour's share it's out in; a taken spot: nobody) */
    /* the fountain's ground: the highest paving under it, a stepped granite apron down to the lowest */
    let y0 = 1e9, y1 = -1e9; for (let r = 0; r <= R + 1.6; r += 0.8) for (let a = 0; a < TAU; a += PI / 8) { const y = K.Y(Math.cos(a) * r, Math.sin(a) * r); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const fy = y1 + 0.1;
    K.put(K.SB, CYLB, 0, y0 - 0.3, 0, R + 1.6, fy - y0 + 0.3, R + 1.6, 0x7c776f, 0, PI / 8); K.put(K.SB, CYLB, 0, fy - 0.02, 0, R + 1.62, 0.04, R + 1.62, 0x5e5a55, 0, PI / 8);/* (a dark granite band at its edge) */
    /* the basin: eight granite walls and a coping, the floor under the water */
    const ap = R / Math.cos(PI / 8);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a), L = 2 * (R + RW / 2) * Math.tan(PI / 8) + 0.02, ry = PI / 2 - a;/* (a wall faces out along a: its length runs along the tangent) */
      K.put(K.SB, BOXB, c * R, fy, s * R, L, RIM - 0.08, RW, STONE, 0, ry); K.put(K.SB, BOXB, c * R, fy + RIM - 0.08, s * R, L + 0.1, 0.08, RW + 0.12, STONE2, 0, ry); }
    K.put(K.SB, CYLB, 0, fy, 0, ap - 0.1, 0.12, ap - 0.1, 0x1e2a2e, 0, PI / 8);
    /* the middle: an octagonal plinth, the column, the big bowl, a waist, the small bowl, a finial the plume rises from */
    const yb1 = fy + 1.75, yb2 = fy + 2.95, ytop = fy + 3.5;
    K.put(K.SB, CYLB, 0, fy, 0, 1.0, 0.55, 1.0, STONE, 0, PI / 8); K.put(K.SB, CYLB, 0, fy + 0.55, 0, 1.08, 0.08, 1.08, STONE2, 0, PI / 8);
    K.put(K.SB, CYLB, 0, fy + 0.63, 0, 0.42, yb1 - fy - 0.85, 0.42, STONE); K.put(K.SB, CYLB, 0, fy + 0.63, 0, 0.55, 0.16, 0.55, STONE2);
    const bowl = (r, d) => { const p = [[0.3, -d], [r * 0.55, -d * 0.82], [r * 0.86, -d * 0.45], [r, -0.02], [r + 0.08, 0.12], [r - 0.08, 0.14], [r - 0.12, 0.04], [0, 0.02]].map(q => new THREE.Vector2(q[0], q[1])); return new THREE.LatheGeometry(p, 16); };
    K.put(K.SB, bowl(2.05, 0.42), 0, yb1, 0, 1, 1, 1, STONE2); K.put(K.SB, CYLB, 0, yb1 - 0.02, 0, 0.26, yb2 - yb1 - 0.2, 0.26, STONE); K.put(K.SB, SPH, 0, yb1 + 0.5, 0, 0.36, 0.28, 0.36, STONE2);
    K.put(K.SB, bowl(1.0, 0.26), 0, yb2, 0, 1, 1, 1, STONE2); K.put(K.SB, CYLB, 0, yb2, 0, 0.16, ytop - yb2 - 0.12, 0.16, STONE); K.put(K.SB, SPH, 0, ytop - 0.1, 0, 0.17, 0.2, 0.17, STONE2);
    K.obb(0, 0, R + RW / 2, R + RW / 2, fy + RIM, fy - 1, 0); K.obb(0, 0, R + RW / 2, R + RW / 2, fy + RIM, fy - 1, PI / 4);/* (two squares, one turned: the octagon) */
    const [cx, cz] = K.W(0, 0), WM = waterMesh(yb1 - fy, yb2 - fy, ytop - fy); WM.me.position.set(cx, fy, cz); WM.me.rotation.y = K.F.yaw; scene.add(WM.me);
    /* night: two warm lights on the stone, the uplights' glass in the paving, lamps under the water round the wall */
    const ls = [K.light(0, fy + 1.2, R + 1.2, 0xffc890, 7, 11), K.light(0, fy + 1.2, -R - 1.2, 0xffc890, 7, 11)]; for (const L of ls) L.p = 2;
    for (const [u, v] of SQ.up) { const y = K.Y(u, v); K.put(K.SB, CYLB, u, y - 0.05, v, 0.17, 0.08, 0.17, 0x2a2a2c); const [x, z] = K.W(u, v); up.push([x, y + 0.04, z]); }
    /* the lanterns' glass (the lamp model's own heads): glowing as the town's other heritage lanterns */
    for (const [u, v] of SQ.lamps) { const [x, z] = K.W(u, v); K.put(K.GB, SPH0, u, heightAt(x, z) + 4.02, v, 0.12, 0.16, 0.12, 0xfff0d8, 0, 0, 0, 3); }
    /* the people. On the benches the light Modular folk, one or two each (k: the hour's share, so a few stay late) */
    const bodyOf = (x, z, ry, o = {}) => () => new Body(seeded(Math.floor(x * 131 + z * 977) ^ 0x3c51), { ult: 0, set: 'ev', s: o.s ?? (0.93 + rnd() * 0.12), scarf: rnd() < 0.25, prop: o.prop ?? null });
    for (const [u, v, ry, sit] of SQ.benches) { if (!sit) continue; const n = rnd() < 0.45 ? 2 : 1, c = Math.cos(ry), s2 = Math.sin(ry);
      for (let i = 0; i < n; i++) { if (low && i) break; const o = n === 1 ? (rnd() - 0.5) * 0.7 : i ? 0.42 : -0.42; P(u + c * o, v - s2 * o, ry, 'chair', { y: K.Y(u, v) - 0.08 }, i ? 0.55 + rnd() * 0.4 : 0.1 + rnd() * 0.7); } }
    /* on the basin's rim, facing out */
    for (let i = 0; i < (low ? 4 : 8); i++) { const a = (i + 0.3 + rnd() * 0.4) * TAU / 8, ry = Math.atan2(Math.cos(a), Math.sin(a)), r = R + 0.02;
      P(Math.cos(a) * r, Math.sin(a) * r, ry, 'chair', { y: fy + RIM - 0.45 }, i < 2 ? 0.12 : 0.3 + rnd() * 0.65); }
    /* friends standing about in twos and threes, a few on their phones */
    for (const [gu, gv, n] of [[-7.5, -15, 3], [8.5, 13, 2], [-9, 12.5, 2], [7, -17.5, 3], [-3.5, 19, 2]]) { if (low && n < 3) continue; const a0 = rnd() * TAU;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, u = gu + Math.cos(a) * 0.6, v = gv + Math.sin(a) * 0.6; P(u, v, Math.atan2(gu - u, gv - v) + (rnd() - 0.5) * 0.3, 'stand', {}, i ? 0.35 + rnd() * 0.6 : 0.2 + rnd() * 0.5); } }
    { const [x, z] = K.W(5.8, -3.2), y = heightAt(x, z); EVB.cur.push({ mk: bodyOf(x, z, 0, { prop: 'phone' }), bd: null, x, y, z, yaw: K.F.yaw + 2.6, clip: 'idlePhone', grass: false, mus: 0, ph: 1.3, k: 0.6 }); }/* someone taking the fountain's picture */
    /* kids: two at the rim watching the water, two chasing each other round the basin (by day: the hour's share runs out before dark) */
    for (const [a, k] of [[0.6, 0.8], [0.9, 0.7]]) { const u = Math.cos(a) * (R + 0.55), v = Math.sin(a) * (R + 0.55), [x, z] = K.W(u, v), y = heightAt(x, z);
      EVB.cur.push({ mk: bodyOf(x, z, 0, { s: 0.6 + rnd() * 0.06 }), bd: null, x, y, z, yaw: K.F.yaw + Math.atan2(-u, -v), clip: 'clap', grass: false, mus: 0, ph: a * 3, k }); }
    const loop = (path, n, sp, o = {}) => { const SEG = []; let LL = 0; for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); SEG.push([a, b, LL, l]); LL += l; }
      for (let i = 0; i < n; i++) { const s = (i / n + rnd() * 0.08) * LL, g = SEG.find(q => s < q[2] + q[3]) || SEG[0], f = (s - g[2]) / g[3], [x, z] = K.W(g[0][0] + (g[1][0] - g[0][0]) * f, g[0][1] + (g[1][1] - g[0][1]) * f);
        const q = { mk: bodyOf(x, z, 0, o), bd: null, x, y: heightAt(x, z), z, yaw: 0, clip: o.clip || 'walk', grass: false, mus: 0, ph: i, k: o.k ? o.k(i) : 0.15 + rnd() * 0.8, dyn: false }; EVB.cur.push(q); walkers.push({ q, s, sp: sp * (0.9 + rnd() * 0.2), SEG, LL, leash: o.leash && !i }); } };
    const RING = []; for (let i = 0; i < 16; i++) { const a = -i / 16 * TAU; RING.push([Math.cos(a) * (R + 1.9), Math.sin(a) * (R + 1.9)]); }
    loop(RING, 2, 2.6, { s: 0.6, clip: 'run', k: i => 0.8 + i * 0.1 });/* (round and round the fountain) */
    loop([[-11, -23], [-11, -6], [-6.5, -2.5], [-6.5, 2.5], [-11, 6], [-11, 23], [11, 23], [11, 6], [6.5, 2.5], [6.5, -2.5], [11, -6], [11, -23]], low ? 4 : 7, 1.15);/* strolling the square: a long loop, in by the fountain at its waist */
    loop([[-3.5, -24], [-3.5, -9.5], [3.5, -9.5], [3.5, 24], [-1, 24], [-1, -9.5], [-6, -9.5], [-6, -24]], low ? 1 : 3, 1.2);/* and across it, from Notre-Dame to Champ-de-Mars */
    loop([[10.5, -21], [-10.5, -21], [-10.5, 21], [10.5, 21]], 1, 1.05, { leash: true, k: () => 0.2 });/* someone walking the dog, slower, round the edge */
    K.flush(); return { WM, up, walkers, fy, cx, cz, dog: null, hide() { if (this.dog) this.dog.hide(); } };
  }, (st, dt, t, d, F) => {
    const nk = Math.min(1, LAMP.k || 0); st.WM.U.uT.value = t; st.WM.U.uN.value = nk;
    for (const w of st.walkers) { w.s = (w.s + dt * w.sp) % w.LL; let g = w.SEG[0]; for (const sg of w.SEG) if (w.s >= sg[2] && w.s < sg[2] + sg[3]) { g = sg; break; } const f = (w.s - g[2]) / (g[3] || 1), [x, z] = F.W(g[0][0] + (g[1][0] - g[0][0]) * f, g[0][1] + (g[1][1] - g[0][1]) * f);
      const q = w.q, ty = F.yaw + Math.atan2(g[1][0] - g[0][0], g[1][1] - g[0][1]), dy = Math.atan2(Math.sin(ty - q.yaw), Math.cos(ty - q.yaw)); q.yaw += dy * Math.min(1, dt * 3); q.x = x; q.z = z; q.y = heightAt(x, z);
      if (w.leash) dogWalk(st, q, dt, t); }
    if (nk > 0.02 && d < 160) { const k = 1 + d / 60, a = nk;
      for (const [x, y, z] of st.up) { glowP.push(x, y, z, 0.32 * k, 1, 0.82, 0.55, 0.9 * a); glowP.push(st.cx + (x - st.cx) * 0.8, y + 0.9, st.cz + (z - st.cz) * 0.8, 1.1 * k, 1, 0.78, 0.5, 0.1 * a); }/* (the glass in the paving, the glow it throws up the basin) */
      for (let i = 0; i < 8; i++) { const an = (i + 0.5) * PI / 4, [x, z] = F.W(Math.cos(an) * (R - 0.6), Math.sin(an) * (R - 0.6)); glowP.push(x, st.fy + 0.42, z, 0.7 * k, 1, 0.86, 0.6, 0.55 * a); }/* under the water, round the wall */
      glowP.push(st.cx, st.fy + 3.9, st.cz, 0.8 * k, 1, 0.9, 0.7, 0.2 * a); } });/* (the plume caught in the light) */
}
/* the dog on its lead (the Shiba, as the town's dog walkers: actors.js walkDog): a little ahead and to one side */
function dogWalk(st, q, dt, t) { const b = q.bd; if (!b || b.slot < 0 || q.k >= (S.crowdK ?? 1)) { if (st.dog) st.dog.hide(); if (b) b.leash = null; return; }
  if (!st.dog) { const r = seeded(9157); st.dog = new Body(r, { kit: 'shiba', scarf: false, s: 1.0, look: { a: [0, 0, 0xc0743a], b: [0xf0e6d8, 0, 0] } }); st.dx = q.x; st.dz = q.z; st.dy = q.yaw; }
  b.prop = 'leash'; const D = st.dog; if (!D.ready) { D.hide(); return; } const fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), tx = q.x + fx * 1.2 + fz * 0.4, tz = q.z + fz * 1.2 - fx * 0.4, ddx = tx - st.dx, ddz = tz - st.dz, dd = Math.hypot(ddx, ddz);
  if (dd > 6) { st.dx = tx; st.dz = tz; } else if (dd > 0.05) { const s = Math.min(dd, Math.max(0.6, dd * 3) * dt); st.dx += ddx / dd * s; st.dz += ddz / dd * s; const ta = Math.atan2(ddx, ddz); st.dy += Math.atan2(Math.sin(ta - st.dy), Math.cos(ta - st.dy)) * Math.min(1, dt * 6); }
  const K = PEOPLE.kits.shiba; D.play(dd > 0.05 ? 'walk' : 'sniff', dt, dd > 0.05 ? Math.max(0.6, dd * 3) / ((K && K.stride) || 1.3) : 1);
  b.leash = D.show(st.dx, heightAt(st.dx, st.dz), st.dz, st.dy, Math.hypot(st.dx - camera.position.x, st.dz - camera.position.z)) ? D : null; }
