// ============================================================================
//  Public events round town (no music — just the people, the gear and the light): a huge colourful Miko mural on the silo,
//  real-fire lamps down a darkened Rue Sainte-Hélène, John Mayer on a little stage on Place d'Armes, a market by Bota Bota
//  where someone reads The Alchemist to baby monkeys and bunnies, John & Paul in the Rue Saint-Amable artists' market, a big
//  top with the world's tallest man, 2001 playing silent under the stars on Champ-de-Mars, a DIY mini-festival on Rue
//  Bonsecours (King Krule and Domo), a pickup basketball game on the pier — and a giant spider web over Rue Saint-Antoine.
//  Each one builds the first time Miko comes near and hides when he's far.
// ============================================================================
import { boxOf, floatAt } from './boxof.js';
import { SQ } from './shorefix.js';
import { LEAFY } from './kioskgoods.js';
import { COURT } from './fairplan.js';
import { MARCHE } from './marche.js';
import { TOD } from './daytime.js';
import { table, tableFront } from './kioskgoods.js';
import { laneMesh, LANE } from './lanepaint.js';
import { ROOMX } from './roomclip.js';
import { has as hasMedia } from './media.js';
import { dropSmallCols, groundAt as groundAtC, solidAt, THREE, scene, camera, PI, TAU, clamp, lerp, damp, mat, Batch, BOX, BOXB, CYL, CYLB, CYL6, SPH, SPH0, CONEB, matProps, matPlants, mkCanvas, glowTex, PSys, compMat, addObb, TERR, addLight, addHalo, LIGHTS, forHalosNear, world, S, VIBE, noFilt, figFlat } from './core.js';
import { heightAt, maskAt, M, ROADS, AUDIT, DETAILS, POND, waterYAt, QLOT, ROYER, LOTN, LOTS, siteW, onTrack, SHUT_WAYS, npcWall, GROUND_SNOW } from './world.js';
import { figure, signCanvas, posterCanvas, canvasTex, guitar, strap, FEST } from './festival.js';
import { markEvent } from './progress.js';
import { MODEL_LIST } from './models.js';
import { AU, muffle, recBuf, sfx } from './audio.js';
import { dog, say, sayP, talk, CARZONE, events as AEV } from './actors.js';
import { Body, PEOPLE, seeded, boneAt, LEASH, LIFE, bake, M4 } from './people.js';
import { flatLook } from './chars2d.js';
import { LINES } from './npclife.js';
import { Performer, seatAt } from './performers.js';
import { Q as QUAL } from './quality.js';
import { setRadioMute, setRadioDuck } from './radio.js';
import { updateBizSigns } from './bizsigns.js';
import { CLK } from './daytime.js';
import { tip, learn as tipLearn } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */

let FAUNA = null; import('./fauna.js').then(m => { FAUNA = m; }).catch(() => {});
const V3 = THREE.Vector3, _eu = new THREE.Euler(), _v = new V3(), _q = new THREE.Quaternion(), _up = new V3(0, 1, 0), _p = new V3(), _s = new V3();
const glowP = new PSys(6800, glowTex, true, 8);/* (the art alley's fairy lights take a good share) */
const PM = new THREE.MeshLambertMaterial({ vertexColors: true });
let sd = 4242; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const SHIRTS = [0x2a3a5a, 0x5a1e24, 0xe8e8e4, 0x1a1a1e, 0x2a6a4a, 0xc8a050, 0x6a3a8a, 0xd06a2a, 0x3a6ab0, 0x8a8478, 0xb02a3a], PANTS = [0x1a1c22, 0x2a3a5a, 0x3a3a40, 0x5a4a38, 0x15151a], SKIN = [0xf0d0b8, 0xe0b8a0, 0xc89a7a, 0xa87858, 0x8a5a3a, 0x5a3a28], HAIR = [0x111111, 0x2a1a10, 0x4a3020, 0x8a6a3a, 0xc8a060, 0x6a2a1a, 0xd8d0c0];

// ---------------------------------------------------------------- an event's frame: u to its left, v forward from where Miko stands, the compass of the spot tool
function frame(x, z, deg) { const yaw = (180 - deg) * PI / 180, fx = Math.sin(yaw), fz = Math.cos(yaw); return { x, z, yaw, fx, fz, W: (u, v) => [x + u * fz + v * fx, z - u * fx + v * fz] }; }
function kit(F) {
  const SB = new Batch({ single: true }), GB = new Batch({ single: true }), PB = new Batch({ single: true }), LB = new Batch({ single: true }), W = F.W;/* (PB: the drawn stand-ins, only while the real people aren't baked yet) */
  const Y = (u, v) => { const [x, z] = W(u, v); return heightAt(x, z); };
  const put = (B, geo, u, y, v, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, k = 1, pl = 0) => { const [x, z] = W(u, v); if (onTrack(x, z, 3, 'event part')) return;/* (nothing of a fair on the port railway) */ if (B === SB && !pl && (geo === LEAFY || geo === SPH && PLGREEN.has(col))) pl = 0.25; (pl ? LB : B).add(geo, mat(x, y, z, rx, F.yaw + ry, rz, sx, sy, sz), col, k, pl); };/* (pl: a plant, 0.25 its leaves, 0.3 its petals: winter takes them, core.js withSway) */
  const rod = (B, geo, a, b, r, col) => { const [ax, az] = W(a[0], a[2]), [bx, bz] = W(b[0], b[2]); const dx = bx - ax, dy = b[1] - a[1], dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return; _v.set(dx / L, dy / L, dz / L); _q.setFromUnitVectors(_up, _v); B.add(geo, new THREE.Matrix4().compose(_p.set((ax + bx) / 2, (a[1] + b[1]) / 2, (az + bz) / 2), _q, _s.set(r, L, r)), col); };
  const obb = (u, v, hx, hz, top, bot, ry = 0) => { const [x, z] = W(u, v); if (onTrack(x, z, 3)) return; addObb(x, z, hx, hz, F.yaw + ry, top, bot); };
  const plane = (w, h, m, u, y, v, ry = 0) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); const [x, z] = W(u, v); me.position.set(x, y, z); me.rotation.y = F.yaw + ry; scene.add(me); return me; };
  const sign = (lines, w, h, u, y, v, ry = 0, k = 0.6) => plane(w, h, litMat({ map: canvasTex(signCanvas(lines)), emissive: 0xffffff, emissiveIntensity: k }), u, y, v, ry);
  const light = (u, y, v, col, i, r, fl = -1) => { const [x, z] = W(u, v); if (onTrack(x, z, 3)) return { x, y, z, i: 0, r: 0, p: 0 }; return addLight(x, y, z, col, i, r, fl); };
  const place = (o, u, y, v, ry = 0) => { const [x, z] = W(u, v); o.position.set(x, y, z); o.rotation.y = F.yaw + ry; scene.add(o); return o; };
  const OBJ = (ou, oy, ov, yaw = 0) => { const c = Math.cos(yaw), s2 = Math.sin(yaw); const L = (x, z) => [ou + x * c + z * s2, ov - x * s2 + z * c];
    return { L, add: (B, geo, x, y, z, sx, sy, sz, cl, rx = 0, ry = 0, rz = 0, k = 1) => { const [u, v] = L(x, z); put(B, geo, u, oy + y, v, sx, sy, sz, cl, rx, yaw + ry, rz, k); } }; };
  /* a person: a real body (people.js) standing, clapping, swaying or dancing to the music, on a chair or on the grass; made when it first
     shows, so an event built before the people are baked still gets them (a drawn stand-in merged into PB until then) */
  const CLIP = { stand: 'idle', sway: 'idle', clap: 'clap', cheer: 'up', dance: 'dance', chair: 'sit', grass: 'sitG', look: 'look', pockets: 'idlePockets', talk: 'talk', point: 'lift', wave: 'wave' };/* (the street under the Beatles' roof: looking round, hands in pockets, talking, an arm up at the roof) */
  const person = (u, v, ry, pose = 'stand', o = {}) => {
    /* never two people in one spot: an event's random seats and crowds could put a second body inside the first (the big top's bleachers
       had four such pairs). Taken: slide along the row (sideways to the way they face) to the nearest free place, or leave them out */
    { const fw0 = pose === 'chair' ? 0.22 : 0, free = (uu, vv) => { const [x, z] = W(uu + Math.sin(ry) * fw0, vv + Math.cos(ry) * fw0), yy = o.y ?? Y(uu, vv); if (o.y === undefined && (maskAt(x, z) === M.BLD || npcWall(x, z))) return false;/* (2026-12-21, the owner: "dont make NPCS walk through the buildings": never one standing inside a building; slid along the row, or left out) */ return !EVB.cur.some(q => Math.abs(q.y - yy) < 0.6 && Math.hypot(q.x - x, q.z - z) < 0.52); };
      if (!free(u, v)) { let ok = false; for (const d of [0.6, -0.6, 1.2, -1.2]) { const uu = u + Math.cos(ry) * d, vv = v - Math.sin(ry) * d; if (free(uu, vv)) { u = uu; v = vv; ok = true; break; } } if (!ok) return; } }
    const y0 = o.y ?? Y(u, v), sh = o.shirt ?? pick(SHIRTS), pa = o.pants ?? pick(PANTS), sk = o.skin ?? pick(SKIN), ha = o.hair ?? pick(HAIR), s = o.s ?? (0.92 + rnd() * 0.16), b = OBJ(u, y0, v, ry), lh = o.longHair || rnd() < 0.25;/* (the same draws either way: the rest of the event lays out as before) */
    { const seat = pose === 'chair' || pose === 'grass', still = pose === 'stand' || pose === 'sway', fw = pose === 'chair' ? 0.22 * s : 0, [x, z] = W(u + Math.sin(ry) * fw, v + Math.cos(ry) * fw);/* (seated: the hips over the seat, the feet out in front of it) */
      const mk = (g = 0) => { const r = seeded((Math.floor(x * 131 + z * 977) ^ 0x5bd1) + g * 7919), bd = new Body(r, { ult: seat ? 0 : 0.6, set: 'ev', s, kit: o.kit, scarf: r() < 0.25, prop: o.prop !== undefined ? o.prop : still ? (r() < 0.12 ? 'cup' : r() < 0.1 ? 'phone' : null) : null });/* (o.prop: no phones in 1969) *//* (seated: the light Modular people only, the Ultimate ones have no sitting clip) */
        if (o.shirt !== undefined) bd.look.a[2] = o.shirt; if (o.pants !== undefined) bd.look.b[1] = o.pants;/* (the bartender in black, the doorman, the painter's blue) */ if (o.act) bd.act = o.act;/* (what they talk about: npclife.js LINES[act]) */ return bd; };
      EVB.cur.push({ mk, bd: null, x, y: y0, z, yaw: F.yaw + ry, clip: CLIP[pose] || 'idle', grass: pose === 'grass', mus: pose === 'stand' || pose === 'chair' || pose === 'clap' ? 0 : o.mus || 0, ph: (x * 7.3 + z * 3.1) % TAU, fr: o.fr, lu: o.lu, lean: o.lean, nosay: o.nosay, dyn: o.dyn }); }/* (lu, lean: looking up at a roof; dyn false: they stay put) */
    if (EVB.real()) return;
    const A = (geo, x, y, z, sx, sy, sz, cl, rx = 0, rz = 0) => b.add(PB, geo, x * s, y * s, z * s, sx * s, sy * s, sz * s, cl, rx, 0, rz);
    if (pose !== 'chair' && pose !== 'grass') { for (const d of [-1, 1]) { A(CYLB, d * 0.09, 0, 0, 0.07, 0.9, 0.07, pa); A(BOXB, d * 0.09, 0, 0.04, 0.1, 0.07, 0.24, 0x1a1a1c); } A(CYLB, 0, 0.88, 0, 0.18, 0.56, 0.12, sh);
      if (pose === 'clap' || pose === 'cheer') { for (const d of [-1, 1]) A(CYLB, d * 0.2, 1.38, 0.02, 0.045, 0.44, 0.045, sh, 2.1, d * 0.42); }/* hands together in front */ else for (const d of [-1, 1]) A(CYLB, d * 0.22, 0.86, 0, 0.045, 0.56, 0.045, sh, 0, d * 0.08); }
    else if (pose === 'chair') { for (const d of [-1, 1]) { A(CYLB, d * 0.09, 0.45, 0.02, 0.075, 0.46, 0.075, pa, PI / 2); A(CYLB, d * 0.09, 0, 0.44, 0.065, 0.46, 0.065, pa); } A(CYLB, 0, 0.46, 0, 0.18, 0.56, 0.12, sh); for (const d of [-1, 1]) A(CYLB, d * 0.21, 0.66, 0.12, 0.045, 0.42, 0.045, sh, 1.0); }
    else { for (const d of [-1, 1]) A(CYLB, d * 0.1, 0.08, 0.02, 0.075, 0.82, 0.075, pa, PI / 2 - 0.05); A(CYLB, 0, 0.06, -0.05, 0.18, 0.56, 0.12, sh, -0.15); for (const d of [-1, 1]) A(CYLB, d * 0.23, 0.1, -0.2, 0.045, 0.56, 0.045, sh, -0.6, d * 0.2); }
    const hy = pose === 'chair' ? 1.02 : pose === 'grass' ? 0.64 : 1.44, hz = pose === 'grass' ? -0.12 : 0;
    A(CYL, 0, hy + 0.04, hz, 0.045, 0.08, 0.045, sk); A(SPH, 0, hy + 0.16, hz + 0.01, 0.105, 0.12, 0.11, sk); A(SPH, 0, hy + 0.2, hz - 0.015, 0.11, 0.09, 0.115, ha); if (lh) A(SPH, 0, hy + 0.08, hz - 0.06, 0.1, 0.15, 0.06, ha); };
  const flush = () => { SB.build(matProps); if (LB.chunks.size) LB.build(matPlants); GB.build(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); EVB.fig.push(...PB.build(matProps)); };
  return { SB, GB, W, Y, F, put, rod, obb, plane, sign, light, place, OBJ, person, flush };
}
/* the events' people as real bodies (people.js), once the light Modular people are baked: standing about, clapping, seated;
   each event keeps its own list, drawn while the event is in sight, every one breathing on its own clock */
const EVB = { cur: [], perf: [], fig: [], real: () => ['man', 'woman', 'casual', 'suit', 'dress'].every(k => PEOPLE.kits[k]) };
function showEventPeople(e, dt) { const L = e.bodies; if (!L || !L.length) return; const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, ready = EVB.real(), t = FZ.t;
  if (ready && e.fig) { for (const m of e.fig) { scene.remove(m); m.geometry.dispose(); const i = e.objs.indexOf(m); if (i >= 0) e.objs.splice(i, 1); } e.fig = null; }/* (the real people are in: the stand-ins go for good) */
  for (const q of L) { if (q.k !== undefined && q.k >= (q.occ ? PJOCC.v : (S.crowdK ?? 1))) { if (q.bd) q.bd.hide(); continue; }/* (Place Jacques-Cartier's: the hour's share of them) */
    /* (2026-12-01, npclife.js) coming and going: half the seated and standing-about get up after a while and walk off, and later someone new
       walks in to the same spot (out of sight, the place's people just change) */
    if (q.dyn === undefined) { const hq = v => ((v % 1) + 1) % 1; q.dyn = (q.clip === 'sit' || q.clip === 'sitG' || q.clip === 'idle') && !q.mus && q.k === undefined && hq(q.x * 13.7 + q.z * 7.1) < 0.5 && (q.clip !== 'idle' || Math.abs(q.y - heightAt(q.x, q.z)) < 0.35);/* (2026-12-01: someone standing up on a roof or a stage, the rooftop concert's crew, isn't sent walking off: the walk is on the street, so they dropped through the roof and were gone) */ q.stay = 60 + hq(q.x * 3.3 + q.z * 5.9) * 360; q.gen = 0; }
    if (q.dyn && LIFE.leave) {
      if (q.away !== undefined) { if (!e.vis) { q.away = undefined; continue; } q.away -= dt; if (q.away <= 0 && !q.coming && ready) { const nb = q.mk(++q.gen), P = q.p0 || [q.x, q.y, q.z]; nb.evk = e.id;
          q.coming = LIFE.arrive(nb, P[0], P[1], P[2], q.yaw, q.clip, () => { q.bd = nb; q.p = q.p0; q.away = undefined; q.coming = false; q.stay = 90 + Math.random() * 360; }); if (!q.coming) q.away = 4; } continue; }
      if (q.bd && q.bd.slot >= 0 && (q.stay -= dt) <= 0) { const P = q.p || [q.x, q.y, q.z], cd2 = Math.hypot(P[0] - cx, P[2] - cz);
        if (cd2 > 160) { q.bd.hide(); q.bd = null; q.gen++; q.p = q.grass ? null : q.p; q.stay = 120 + Math.random() * 360; continue; }/* (far off: just someone else next time) */
        if (LIFE.leave(q.bd, P[0], P[1], P[2], q.yaw, q.clip)) { q.p0 = q.p || [q.x, q.y, q.z]; q.bd = null; q.p = null; q.away = 20 + Math.random() * 140; continue; } q.stay = 30; } }
    if (!q.bd) { if (!ready || !e.vis) continue; q.bd = q.mk(q.gen || 0); q.bd.evk = e.id; } const b = q.bd; if (!e.vis) { b.hide(); continue; } const cd = Math.hypot(q.x - cx, q.y - cy, q.z - cz); if (cd > (q.fr || 160)) { b.hide(); continue; }/* (q.fr: a street crowd gone sooner) */
    if (q.grass && !q.p) { if (!b.ready) continue; q.p = seatAt(b, 'sitG', q.x, q.y + 0.03, q.z, q.yaw, []); }/* (on the grass: the hips set down on the blanket) */
    /* to the music (q.mus beats a second): the dancers pump on the beat, everyone sways side to side over two beats, the cheering wave along */
    let rate = q.clip === 'clap' ? 1.1 : 1, pitch = 0, roll = 0; if (q.mus) { const ph = t * q.mus * PI + q.ph; roll = Math.sin(ph) * (q.clip === 'dance' ? 0.05 : 0.035); pitch = Math.abs(Math.sin(ph)) * 0.02; if (q.clip === 'dance') rate = q.mus / 2; else if (q.clip === 'up') rate = q.mus / 2.4; }
    b.lu = q.lu || 0; b.play(b.v(q.clip), dt, rate); const p = q.p; if (p) b.show(p[0], p[1], p[2], q.yaw, cd); else b.show(q.x, q.y, q.z, q.yaw, cd, pitch + (q.lean || 0), roll); }
  /* the musicians and the like: real bodies (performers.js) where the drawn figures stand; once theirs is baked the figure goes */
  for (const q of e.perfs || []) { const { f, rp } = q; if (!e.vis || !rp.ready) { rp.hide(); continue; } f.root.updateMatrixWorld(true); f.root.getWorldPosition(_p); _q.setFromRotationMatrix(f.root.matrixWorld); const eu = _eu.setFromQuaternion(_q, 'YXZ');
    rp.x = _p.x; rp.z = _p.z; rp.y = _p.y + q.seat; rp.gy = _p.y; rp.bd.gy = _p.y; rp.yaw = eu.y; rp.pitch = eu.x; rp.roll = eu.z; rp.sp = null; rp.update(dt, FZ.t); f.root.visible = false; } }
const litMat = o => { const m = new THREE.MeshLambertMaterial(o); if (o.map && o.emissive !== undefined) { m.emissiveMap = o.map; m.emissiveIntensity = Math.min(1.1, (o.emissiveIntensity ?? 1) * 1.7); } return m; };
const cvTex = (w, h, fn) => { const c = mkCanvas(w, h), g = c.getContext('2d'); fn(g, w, h); return canvasTex(c); };
/* the real wall ahead, from rays against the drawn city (not the map): a straight fit through the hits along u, kept where it holds */
const _rc = new THREE.Raycaster(), _IDM = new THREE.Matrix4();
/* a build's rays test copies of just the town's triangles inside a box on the ground, one small copy per mesh with the same faces and
   the same side: a ray against the merged city meshes tests every triangle they hold (~85 ms a cast), so a build that cast a few dozen
   froze the game for seconds. Meshes whose arrays went after upload (core.js freeAll) are left out, their raycast is a no-op anyway */
const _LSM = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].map(side => new THREE.MeshBasicMaterial({ side }));
function frameBox(F, u0, u1, v0, v1) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const u of [u0, u1]) for (const v of [v0, v1]) { const [x, z] = F.W(u, v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0 - 1, z0 - 1, x1 + 1, z1 + 1]; }
function nearCopies([x0, z0, x1, z1], keep) { const out = [], W = new Float64Array(9);
  for (const o of scene.children) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.freeAll || !o.geometry || !o.geometry.attributes.position || !keep(o)) continue; const g = o.geometry, pa = g.attributes.position, ix = g.index; if (pa.isInterleavedBufferAttribute || pa.array.length < 9 || (ix && ix.array.length < 3)) continue;
    if (!g.boundingSphere) g.computeBoundingSphere(); _v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (!(_v.x + r >= x0 && _v.x - r <= x1 && _v.z + r >= z0 && _v.z - r <= z1)) continue;
    const P = pa.array, I = ix ? ix.array : null, n = I ? I.length : (P.length / 3) | 0, dr = g.drawRange, t1 = Math.min(n, dr.start + dr.count), e = o.matrixWorld.elements, id = o.matrixWorld.equals(_IDM), flip = o.matrixWorld.determinant() < 0, q = [];
    for (let t = Math.max(0, dr.start); t + 2 < t1; t += 3) { for (let k = 0; k < 3; k++) { const i = (I ? I[t + k] : t + k) * 3, x = P[i], y = P[i + 1], z = P[i + 2];
        if (id) { W[k * 3] = x; W[k * 3 + 1] = y; W[k * 3 + 2] = z; } else { W[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
      if (Math.max(W[0], W[3], W[6]) < x0 || Math.min(W[0], W[3], W[6]) > x1 || Math.max(W[2], W[5], W[8]) < z0 || Math.min(W[2], W[5], W[8]) > z1) continue;
      if (flip) q.push(W[0], W[1], W[2], W[6], W[7], W[8], W[3], W[4], W[5]); else q.push(W[0], W[1], W[2], W[3], W[4], W[5], W[6], W[7], W[8]); }/* (a mirrored mesh: its winding turned back, so front faces stay front) */
    if (!q.length) continue; const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); const m = o.material, cp = new THREE.Mesh(gg, _LSM[Array.isArray(m) ? 2 : m.side]); cp.userData.src = o; out.push(cp); }/* (src: the drawn mesh it copies, for its material) */
  return out; }
function wallFit(F, u0, u1, h = 3, maxD = 60, own = []) {
  const meshes = nearCopies(frameBox(F, u0, u1, 0, maxD), o => o.visible && !own.includes(o) && o.geometry.attributes.position.count > 300);
  const pts = []; for (let u = u0; u <= u1; u += 1.5) { const [x, z] = F.W(u, 0); _rc.set(new V3(x, heightAt(x, z) + h, z), new V3(F.fx, 0, F.fz)); _rc.far = maxD; const hit = _rc.intersectObjects(meshes, false).find(h => { const q = h.point; for (const e of [0.6, 1.5]) if (maskAt(q.x + F.fx * e, q.z + F.fz * e) === M.BLD) return true; return false; }); if (hit) pts.push([u, hit.distance]); }/* (only a hit backed by a building: not a tree, a kiosk or a lamp) */
  if (pts.length < 3) return null; const fit = P => { let n = P.length, su = 0, sd = 0, suu = 0, sud = 0; for (const [u, d] of P) { su += u; sd += d; suu += u * u; sud += u * d; } const k = (n * sud - su * sd) / (n * suu - su * su || 1), b = (sd - k * su) / n; return [k, b]; };
  let [k, b] = fit(pts); const med = pts.map(p => p[1]).sort((a, c) => a - c)[pts.length >> 1]; let keep = pts.filter(p => Math.abs(p[1] - med) < 3); if (keep.length >= 3) [k, b] = fit(keep);
  keep = keep.filter(p => Math.abs(p[1] - (k * p[0] + b)) < 0.8); if (keep.length < 3) return null; [k, b] = fit(keep); const us = keep.map(p => p[0]).sort((a, c) => a - c); if (!isFinite(k) || !isFinite(b)) return null;
  return { k, b, tilt: Math.atan(k), uMin: us[0], uMax: us[us.length - 1], at: u => k * u + b }; }
/* march from a point along a direction until a building (or anything Miko can't walk into) — the distance, or null */
function wallDist(F, u0, v0, du, dv, max = 60) { for (let t = 0.5; t < max; t += 0.5) { const [x, z] = F.W(u0 + du * t, v0 + dv * t); if (maskAt(x, z) === M.BLD || !world.walkable(x, z)) return t; } return null; }

// ---------------------------------------------------------------- performers: the festival's rigged people, a guitar on a strap, a mic
function performer(o) { const f = figure({ shirt: o.shirt, pants: o.pants ?? 0x1a1c22, skin: o.skin ?? 0xe0b8a0, hair: o.hair ?? 0x2a1a10, shoes: o.shoes ?? 0x141416, cap: o.cap, beard: o.beard, sleeve: o.sleeve });
  const hm = (b, fl = 1) => { const g = new Batch({ single: true }); b(g); const m = new THREE.Mesh(g.geometry(), PM); if (fl) figFlat(m); return m; };/* (fl: hair and coat white all over in Nuit claire, as the body; the glasses not) */
  if (o.mop) f.head.add(hm(b => { b.add(SPH, mat(0, 0.15, -0.005, 0, 0, 0, 0.122, 0.1, 0.125), o.hair); b.add(SPH, mat(0, 0.1, -0.04, 0, 0, 0, 0.12, 0.1, 0.1), o.hair); b.add(BOX, mat(0, 0.17, 0.085, 0.3, 0, 0, 0.2, 0.04, 0.06), o.hair); }));
  if (o.long) f.head.add(hm(b => { b.add(SPH, mat(0, 0.04, -0.05, 0, 0, 0, 0.12, 0.2, 0.08), o.hair); for (const d of [-1, 1]) b.add(SPH, mat(d * 0.09, 0.02, 0.0, 0, 0, 0, 0.04, 0.16, 0.06), o.hair); }));
  if (o.round) f.head.add(hm(b => { for (const d of [-1, 1]) b.add(new THREE.TorusGeometry(0.026, 0.005, 5, 14), mat(d * 0.037, 0.115, 0.108, 0, 0, 0), 0xd8c070); b.add(BOX, mat(0, 0.118, 0.11, 0, 0, 0, 0.02, 0.004, 0.004), 0xd8c070); }, 0));
  if (o.specs) f.head.add(hm(b => { for (const d of [-1, 1]) b.add(BOX, mat(d * 0.037, 0.115, 0.108, 0, 0, 0, 0.05, 0.03, 0.006), 0x1a1a1a); }, 0));
  if (o.coat) f.torso.add(hm(b => { b.add(new THREE.CylinderGeometry(0.205, 0.19, 0.56, 10).translate(0, 0.25, 0), mat(0, -0.02, 0, 0, 0, 0, 1, 1, 0.68), o.coat); }));
  if (o.gtr !== undefined) { const gt = guitar(!!o.gtr); gt.position.set(-0.02, o.gtr ? 0 : 0.06, 0.15); gt.rotation.set(0.12, 0, (o.gtr ? -1.15 : -1.05) * (o.lefty ? -1 : 1)); if (o.lefty) gt.scale.x = -1; f.torso.add(gt); strap(f, !!o.gtr); f.inst = gt; }
  if (o.sticks) { f.sticks = true; for (const arm of [f.L, f.R]) { const st2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.4, 6), new THREE.MeshLambertMaterial({ color: 0xd8b880 })); st2.position.set(0, -0.3, 0.13); st2.rotation.x = 1.35; arm.el.add(st2); } }
  f.bass = o.gtr === 1; f.ph = rnd() * 10; f.lefty = !!o.lefty;
  /* the real one: who plays what (guitar, bass, the lefty's violin bass, drums), or what the call site says (piano, dj, paint, book) */
  const role = o.real || (o.gtr === 0 ? 'egtr' : o.gtr === 1 ? (o.lefty ? 'hofner' : 'bass') : o.sticks ? 'drum' : null);
  if (role) { const CL = { egtr: 'gtr', gtr: 'gtr', bass: 'bass', hofner: 'bassL', drum: 'drum', piano: 'piano', dj: 'dj', paint: 'paintS', book: 'book', poi: 'poi', wave: 'wave', present: 'present', juggle: 'juggle', up: 'up', hang: 'hang' }, seat = { drum: 0.52, piano: 0.5, book: 0.46 }[role] || 0;
    const rp = new Performer({ x: 0, y: 0, z: 0, yaw: 0, clip: CL[role], inst: /^(piano|poi|wave|present|up|hang)$/.test(role) ? null : role === 'paint' ? 'paint' : role,/* (the dj's 'instrument' is his headphones) */ hat: !!o.hat, kit: o.kit || (o.long && !o.beard && !o.mop ? 'woman' : 'man'), seed: Math.floor(rnd() * 1e6) + 1,
      look: { skin: o.skin, hair: o.hair, top: o.coat ?? o.shirt, layer: o.shirt, bottoms: o.pants ?? 0x1a1c22, shoes: o.shoes ?? 0x141416 }, scarf: false, beret: role === 'paint', phones: role === 'dj', sway: seat ? 0.3 : 0.7, far: 140 });
    if (o.rs) rp.bd.s = o.rs;/* (the tallest man: his own height, not a jittered one) */ rp.ext = true; f.rp = rp; EVB.perf.push({ f, rp, seat }); }
  return f; }
/* a canvas's own body: stretcher and linen behind a painting's plane (u,y,v frame point, facing ry, leaning by tilt about its own
   x, YXZ like the plane), so a canvas has a back and an edge instead of a sheet floating in the air */
function canvasBody(K, u, y, v, ry, tilt, w, h, d = 0.02, col = 0x3a2e24) { const e = d / 2 + 0.002, zz = -e * Math.cos(tilt); K.put(K.SB, BOX, u + zz * Math.sin(ry), y + e * Math.sin(tilt), v + zz * Math.cos(ry), w, h, d, col, tilt, ry); }
/* an easel (local +z toward the viewer): two front legs leaning back by `lean`, a back leg, a ledge; returns where a w x h canvas sits so
   its foot is on the ledge and its back lies against the front legs at the legs' own lean (the plane then takes rotation YXZ, x = tilt) */
/* what lies on a market table, and its front (kioskgoods.js) (2026-12-25: they were a brown box with a few balls on it) */
let stallN = 0;function stallGoods(K, o, kind, col) { const at = (y0, z0) => (geo, a, c, y, sx, sy, sz, cl, q) => { q = q || {}; o.add(K.SB, geo, a, y0 + y, z0 + c, sx, sy, sz, cl, q.flat || q.along ? PI / 2 : (q.rx || 0), -PI / 2 + (q.ra || 0), q.rz || (q.up ? -1.42 : 0)); };
  table(kind, at(0.81, 0.55), ++stallN); tableFront(at(0, 0.55), col); }
function easel(K, u, y, v, ry, w, h, lean = 0.12, col = 0x6a4a2a, back = 0.5) { const o = K.OBJ(u, y, v, ry), tl = Math.tan(lean), yl = 0.74, top = yl + h + 0.28, zf = 0.16, zAt = yy => zf - yy * tl, P = (x, yy, z) => { const [a, b] = o.L(x, z); return [a, y + yy, b]; };
  for (const sx of [-1, 1]) K.rod(K.SB, CYL6, P(sx * 0.32, 0, zf), P(sx * 0.07, top, zAt(top)), 0.018, col); K.rod(K.SB, CYL6, P(0, 0, -back), P(0, top - 0.14, zAt(top - 0.14) - 0.036), 0.018, col);
  o.add(K.SB, BOXB, 0, yl - 0.045, zAt(yl) + 0.04, Math.max(0.6, w * 0.8), 0.045, 0.1, col);/* the ledge */
  const zb = zAt(yl) + 0.018 + 0.022, [pu, pv] = o.L(0, zb - h / 2 * Math.sin(lean)); return { u: pu, y: y + yl + h / 2 * Math.cos(lean), v: pv, ry, tilt: -lean }; }
function micStand(K, u, v, y, h = 1.55) { K.put(K.SB, CYLB, u, y, v, 0.12, 0.02, 0.12, 0x1a1a1c); K.put(K.SB, CYLB, u, y, v, 0.012, h, 0.012, 0x2a2a2e); K.put(K.SB, SPH, u, y + h + 0.02, v + 0.05, 0.03, 0.045, 0.03, 0x1a1a1c); }
/* a PA top on its tripod stand: three legs splayed from the ground up to a collar on the pole (one straight back, two forward), a brace from
   each leg to a lower collar, the pole on up into the cabinet's socket (the legs used to be drawn upside down: feet together, tops out) */
function speaker(K, u, v, y, ry = 0, s = 1) { const o = K.OBJ(u, y, v, ry), P = (x, yy, z) => { const [a, b] = o.L(x, z); return [a, y + yy, b]; }, ST = 0x2a2a2e, hub = 0.62 * s, sp = 0.3 * s, br = 0.24 * s;
  for (let i = 0; i < 3; i++) { const a = -PI / 2 + i / 3 * TAU, c = Math.cos(a), sn = Math.sin(a); K.rod(K.SB, CYL6, P(c * sp, 0.01, sn * sp), P(c * 0.025, hub, sn * 0.025), 0.013, ST); K.rod(K.SB, CYL6, P(c * sp * 0.55, hub * 0.45, sn * sp * 0.55), P(c * 0.022, br, sn * 0.022), 0.008, ST); o.add(K.SB, CYLB, c * sp, 0, sn * sp, 0.022, 0.015, 0.022, 0x101012); }
  o.add(K.SB, CYLB, 0, hub - 0.06, 0, 0.032, 0.1, 0.032, 0x1a1a1c); o.add(K.SB, CYLB, 0, br - 0.03, 0, 0.028, 0.06, 0.028, 0x1a1a1c); o.add(K.SB, CYLB, 0, br - 0.05, 0, 0.018, 1.2 * s - br + 0.05, 0.018, ST); o.add(K.SB, BOXB, 0, 1.2 * s, 0, 0.42 * s, 0.68 * s, 0.36 * s, 0x141416); o.add(K.SB, CYLB, 0, 1.3 * s, 0.181 * s, 0.13 * s, 0.01, 0.13 * s, 0x2a2a2e, PI / 2); o.add(K.SB, CYLB, 0, 1.7 * s, 0.181 * s, 0.06 * s, 0.01, 0.06 * s, 0x2a2a2e, PI / 2); }
/* poses, each frame */
/* two-bone reach: turn an arm so the hand lands on a point given in the torso's space (upper arm 0.29, forearm to the hand 0.28),
   the elbow kept low and out from the body */
const _ik = { d: new V3(), h: new V3(), e: new V3(), q: new THREE.Quaternion(), qt: new THREE.Quaternion(), best: new THREE.Quaternion() };
function reach(arm, t, side) { const a = 0.29, b = 0.28, I = _ik; I.d.copy(t).sub(arm.sh.position); const d = clamp(I.d.length(), 0.14, a + b - 0.004); I.d.normalize();
  const bend = PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)); arm.el.rotation.set(-bend, 0, 0);
  I.h.set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize(); I.q.setFromUnitVectors(I.h, I.d); let bs = -1e9;
  for (let k = 0; k < 12; k++) { I.qt.setFromAxisAngle(I.d, k * PI / 6).multiply(I.q); I.e.set(0, -a, 0).applyQuaternion(I.qt); const sc = I.e.x * side * 1.0 - I.e.y * 0.6 - I.e.z * 0.25; if (sc > bs) { bs = sc; I.best.copy(I.qt); } }
  arm.sh.quaternion.copy(I.best); }
const _gp = new V3(), _gq = new V3();
/* playing a guitar or bass for real: the fretting hand on the neck (sliding between chord shapes), the picking hand over the strings
   by the pickups, strumming with the beat; the body bobs, the head nods */
function playGuitar(f, t, k = 1) { const gt = f.inst; if (!gt) return; const bp = (t * 1.9 + f.ph) % 1, bass = !!f.bass, kk = bass ? 1.12 : 1, N = bass ? 0.86 : 0.62, y0 = 0.115 * kk;
  const bob = Math.abs(Math.sin(bp * PI)) * 0.025 * k; f.hips.position.y = 0.95 - bob; f.head.rotation.x = 0.12 + bob * 3; f.torso.rotation.z = Math.sin(t * 0.6 + f.ph) * 0.04; f.LL.kn.rotation.x = bob * 3; f.torso.rotation.x = 0.06;
  gt.updateMatrix(); const chord = Math.floor((t * 0.45 + f.ph) % 4), fy = y0 + N * (0.78 - chord * 0.07);
  _gp.set(0, fy, -0.025).applyMatrix4(gt.matrix);/* fretting: the hand round the neck */
  const str = Math.sin((t * 1.9 + f.ph) * TAU * (bass ? 1 : 2)) * k; _gq.set(bass ? 0.01 : 0.02, (bass ? -0.04 : -0.03) + str * (bass ? 0.012 : 0.045), 0.075).applyMatrix4(gt.matrix);/* picking: over the strings, strumming */
  const [Fr, Pk] = f.lefty ? [f.R, f.L] : [f.L, f.R]; reach(Fr, _gp, f.lefty ? -1 : 1); reach(Pk, _gq, f.lefty ? 1 : -1); }
/* the drummer: sticks to the snare and the hi-hat in time, the right hand up to the ride now and then */
const _dw = new V3();
function playDrums(f, kit, t, k = 1) { if (!kit || !f.sticks) return; f.root.updateMatrixWorld(true); kit.updateMatrixWorld(true); const beat = (t * 2.1) % 1, hitL = Math.pow(Math.max(0, Math.cos(beat * TAU)), 6), hitR = Math.pow(Math.max(0, Math.cos(beat * TAU * 2 + 1.2)), 6);
  const ride = Math.floor(t * 0.5) % 4 === 3;
  _dw.set(0.33, 0.72 + (1 - hitL) * 0.16, -0.36); kit.localToWorld(_dw); f.torso.worldToLocal(_dw); reach(f.L, _dw, 1);
  if (ride) _dw.set(0.48, 1.3 + (1 - hitR) * 0.12, -0.56); else _dw.set(-0.42, 1.0 + (1 - hitR) * 0.14, -0.28); kit.localToWorld(_dw); f.torso.worldToLocal(_dw); reach(f.R, _dw, -1);
  f.head.rotation.x = 0.15 + hitL * 0.06; f.torso.rotation.x = 0.12 + hitL * 0.03; }
function idlePose(f, t) { f.L.sh.rotation.set(0.05 * Math.sin(t + f.ph), 0, 0.08); f.R.sh.rotation.set(0.05 * Math.sin(t * 1.1 + f.ph), 0, -0.08); f.L.el.rotation.x = -0.15; f.R.el.rotation.x = -0.15; f.hips.position.y = 0.95; f.head.rotation.x = 0.05 * Math.sin(t * 0.5 + f.ph); }
function sitPose(f, h = 0.5) { f.hips.position.y = h; f.LL.g.rotation.x = -1.45; f.RL.g.rotation.x = -1.45; f.LL.kn.rotation.x = 1.45; f.RL.kn.rotation.x = 1.45; }

/* an audience: people spread over an arc in front of a stage, at least 0.75 m apart, every one of them facing it */
function crowd(K, su, sv, n, rMin, rMax, a0, a1, ok = () => true, mus = 1.2) { const P2 = []; for (let tries = 0; P2.length < n && tries < n * 30; tries++) { const a = lerp(a0, a1, rnd()), r = lerp(rMin, rMax, Math.sqrt(rnd())), u = su + Math.sin(a) * r, v = sv - Math.cos(a) * r;
    if (P2.some(([pu, pv]) => Math.hypot(pu - u, pv - v) < 0.75) || !ok(u, v)) continue; P2.push([u, v]); const ry = Math.atan2(su - u, sv - v) + (rnd() - 0.5) * 0.25, k = rnd(); K.person(u, v, ry, k < 0.2 ? 'clap' : k < 0.45 ? 'dance' : k < 0.52 ? 'cheer' : 'sway', { mus }); } }/* (swaying, dancing, a few hands up, to the song's beat) */
// ---------------------------------------------------------------- the registry
const EV = [];
function ev(id, x, z, deg, R, build, update) { EV.push({ id, F: frame(x, z, deg), R, build, update, st: null, objs: [], vis: false, built: false }); }
let buildCool = 0;
const FZ = { t: 0 };
export function updateEvents(dt, t) { if (!VIBE.freeze) FZ.t = t;
  const cx = camera.position.x, cz = camera.position.z; glowP.begin(); smokeP.begin(); buildCool -= dt; updateFX(dt); updatePet(dt, t); tickDip(dt);
  for (const e of EV) { const d = Math.hypot(e.F.x - cx, e.F.z - cz);
    if (!e.built && d < e.R && buildCool <= 0) { e.built = true; buildCool = 0.25; const n0 = scene.children.length, ta = TERR.anchor; TERR.anchor = 0; sd = 4242 + e.id.length * 977;
      const t0 = performance.now(); EVB.cur = []; EVB.perf = []; EVB.fig = []; try { e.st = e.build(kit(e.F)) || {}; } catch (er) { console.error('[events] build failed:', e.id, er); e.st = { failed: true }; } TERR.anchor = ta; e.bodies = EVB.cur; EVB.cur = []; e.perfs = EVB.perf; EVB.perf = []; e.fig = EVB.fig.length ? EVB.fig : null; EVB.fig = []; e.objs = scene.children.slice(n0); e.vis = true; console.info('[events] built', e.id, e.objs.length, 'objects', Math.round(performance.now() - t0) + ' ms'); }
    if (!e.built) continue; const vis = d < e.R * 1.5; if (vis !== e.vis) { e.vis = vis; for (const o of e.objs) o.visible = vis; if (!vis && e.st && e.st.hide) e.st.hide(); }/* (bodies an event moves itself go too) */
    showEventPeople(e, VIBE.freeze ? 0 : dt);
    if (vis && e.update && !e.st.failed) e.update(e.st, VIBE.freeze ? 0 : dt, VIBE.freeze ? FZ.t : t, d, e.F);/* (FROZEN TIME: every performer holds still) */
    if (e.id !== 'youville' && e.id !== 'pjc' && e.id !== 'chsq' && !e.id.startsWith('shut') && Math.hypot(e.F.x - dog.pos.x, e.F.z - dog.pos.z) < 30) markEvent(e.id); }/* (the memorial is no sight to tick off) */
  for (const id in STAGE_SOUND) { const e = EV.find(q => q.id === id); if (e && e.built && e.st && !e.st.failed) stageAudio(id, ...STAGE_SOUND[id].slice(0, 2), e.st, ...STAGE_SOUND[id].slice(2)); }/* (every frame, so it also stops when Miko is whisked away) */
  if (FEST && FEST.O && Math.hypot(FEST.O[0] - dog.pos.x, FEST.O[1] - dog.pos.z) < 70) markEvent('festival');
  updateBizSigns(dt);/* every business's lit sign round Miko (bizsigns.js) */
  glowP.end(); smokeP.end(); }
export const EVENTS = EV;
/* the ground the events take over is cleared before the trees are planted: the court, the big top, the market, the film lawn, the DIY plot */
export function clearEventGround(TREES) { squareGround(TREES);/* (City Hall's square: its lanterns and benches before the models load, cityhallsq.js) */
  const box = (id, u0, u1, v0, v1) => { const e = EV.find(q => q.id === id); return (x, z) => { const dx = x - e.F.x, dz = z - e.F.z, u = dx * e.F.fz - dz * e.F.fx, v = dx * e.F.fx + dz * e.F.fz; return u > u0 && u < u1 && v > v0 && v < v1; }; };
  const Z = [box('hoops', -12, 12, -1, 33), (x, z) => Math.hypot(x - 657, z + 305) < 30, (x, z) => x > 334 && x < 362 && z > 609 && z < 643, box('cinema', -10, 10, 1, 27), box('diy', -10, 11, -6, 20), box('ninja', -4, 4, -2, 26), box('dj', -9, 30, -4, 17), box('fiveguys', -4, 4, 0.3, 6.2), box('western', -9.6, 9, -1.2, 34), box('western', 8.5, 27, 29, 39)];/* (the film set, its trailers' arm) */
  Z.push(box('artalley', 4.4, 9, -34, 28), box('artalley', -9, -4.0, -34, 28)); Z.push(box('plaza', QLOT.u0, QLOT.u1, QLOT.v0, QLOT.v1));/* (the plaza lays out its own trees and planters) *//* (the two trees hard against the art alley's wall B: the new brick and its art take that strip) */
  let n = 0, c = 0; for (let i = TREES.length - 1; i >= 0; i--) { const t = TREES[i]; if (Z.some(f => f(t.x, t.z))) { c += dropSmallCols(t.x, t.z, 0.8); TREES.splice(i, 1); n++; } }
  plazaTrees(TREES);
  /* Rue Saint-Vincent tidied: nothing loose in the middle of the lane (pots, crates, chairs) — it all stands along the walls */
  const SV = ROADS.filter(r => /Saint-Vincent/.test(r.name || '')).flatMap(r => r.seg); const inLane = (x, z) => SV.some(g => { const px = x - g.ax, pz = z - g.az, t = px * g.tx + pz * g.tz; if (t < -1 || t > g.l + 1) return false; return Math.abs(px * g.tz - pz * g.tx) < 2.4; });
  { const e = EV.find(q => q.id === 'fiveguys'), F = e.F; for (let i = MODEL_LIST.length - 1; i >= 0; i--) { const m = MODEL_LIST[i], dx = m.x - F.x, dz = m.z - F.z, u = dx * F.fz - dz * F.fx, v = dx * F.fx + dz * F.fz; if (/cafe_|parasol/.test(m.k) && u > -5 && u < 5 && v > -0.5 && v < 6) MODEL_LIST.splice(i, 1); }/* (any café set out on its terrace) */ for (const m of MODEL_LIST) { if (!/lamp|bollard|bin|hydrant|bench|bike/.test(m.k)) continue; const dx = m.x - F.x, dz = m.z - F.z, u = dx * F.fz - dz * F.fx, v = dx * F.fx + dz * F.fz; if (u > -4.2 && u < 4.4 && v > 0 && v < 10) { const nu = u < 0.1 ? -5.2 : 5.4, du = nu - u; m.x += du * F.fz; m.z -= du * F.fx; } } }/* nothing standing in front of the Five Guys: the lamp by the kerb steps aside */
  { const wf = box('western', -9.4, 8.8, -0.9, 33.8); let n = 0; for (let i = MODEL_LIST.length - 1; i >= 0; i--) if (!/lamp/.test(MODEL_LIST[i].k) && wf(MODEL_LIST[i].x, MODEL_LIST[i].z)) { MODEL_LIST.splice(i, 1); n++; } if (n) console.info('[events] the western set: cleared', n, 'things off the lot'); }
  let nt = 0; for (let i = MODEL_LIST.length - 1; i >= 0; i--) { const m = MODEL_LIST[i]; if (!/lamp/.test(m.k) && inLane(m.x, m.z)) { MODEL_LIST.splice(i, 1); nt++; } } if (nt) console.info('[events] Rue Saint-Vincent: cleared', nt, 'things out of the middle of the lane');
  const ZB = Z.concat([(x, z) => x > 566 && x < 672 && z > 184 && z < 264, box('artalley', -9, 9, -34, 28)]);/* (and the alley's shrubs, so the art shows) *//* (the Grand Quai's tip park: its stray bushes go too — its trees are planted in rows by world.js) */
  let nb = 0; for (let i = MODEL_LIST.length - 1; i >= 0; i--) { const m = MODEL_LIST[i]; if (/bush|shrub|flower|plant|planter|succulent/.test(m.k) && ZB.some(f => f(m.x, m.z))) { MODEL_LIST.splice(i, 1); nb++; } }/* and the bushes and pots */
  console.info('[events] cleared', n, 'trees (and', c, 'trunk colliders) and', nb, 'bushes off the event grounds'); }

// ================================================================ 1 · the Miko mural on the wall against the silo (Rue Mill)
function muralCanvas() {
  const W = 2048, H = 1024, c = mkCanvas(W, H), g = c.getContext('2d');
  // a sunburst in every colour, splatters and drips
  g.fillStyle = '#1a0f2e'; g.fillRect(0, 0, W, H); const C = ['#ff3aa0', '#ff8a2a', '#ffe02a', '#3ae0a0', '#29c0ff', '#8a5aff', '#ff4a5a'], cx = 1180, cy = 520;
  for (let i = 0; i < 28; i++) { const a0 = i / 28 * TAU, a1 = (i + 1) / 28 * TAU; g.fillStyle = C[i % C.length]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 2400, a0, a1); g.fill(); }
  const rg = g.createRadialGradient(cx, cy, 120, cx, cy, 1300); rg.addColorStop(0, 'rgba(255,240,200,.85)'); rg.addColorStop(0.35, 'rgba(255,240,200,0)'); rg.addColorStop(1, 'rgba(20,10,40,.55)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) { g.fillStyle = C[i % C.length]; g.globalAlpha = 0.85; const x = Math.random() * W, y = Math.random() * H, r = Math.random() < 0.9 ? 2 + Math.random() * 7 : 12 + Math.random() * 26; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.globalAlpha = 1; for (let i = 0; i < 60; i++) { g.fillStyle = C[i % C.length]; const x = Math.random() * W, w = 6 + Math.random() * 14, h = 40 + Math.random() * 170; g.fillRect(x, H - h - Math.random() * 40, w, h); g.beginPath(); g.arc(x + w / 2, H - Math.random() * 40, w * 0.8, 0, TAU); g.fill(); }
  // Miko, in profile, looking left — coat, blaze, white chest, teal collar, navy & amber glasses on his nose
  const coat = g.createLinearGradient(700, 300, 1550, 1000); coat.addColorStop(0, '#d8783a'); coat.addColorStop(0.5, '#b8612e'); coat.addColorStop(1, '#7a3a18');
  g.lineJoin = 'round'; g.lineCap = 'round';
  const head = () => { g.beginPath(); g.moveTo(1270, 330); g.bezierCurveTo(1180, 300, 1080, 315, 1010, 365); g.bezierCurveTo(960, 395, 900, 420, 760, 462); g.bezierCurveTo(712, 474, 690, 492, 700, 515); g.bezierCurveTo(712, 538, 745, 545, 790, 548);
    g.bezierCurveTo(880, 556, 940, 570, 1010, 600); g.bezierCurveTo(1070, 630, 1130, 690, 1170, 790); g.bezierCurveTo(1200, 870, 1215, 960, 1225, 1024); g.lineTo(1600, 1024); g.bezierCurveTo(1560, 860, 1500, 700, 1420, 560); g.bezierCurveTo(1380, 480, 1340, 390, 1270, 330); g.closePath(); };
  head(); g.fillStyle = coat; g.fill();
  g.save(); head(); g.clip(); g.fillStyle = '#f6f0e6'; g.beginPath(); g.moveTo(1010, 600); g.bezierCurveTo(1070, 640, 1120, 720, 1150, 820); g.bezierCurveTo(1175, 900, 1190, 980, 1200, 1024); g.lineTo(1330, 1024); g.bezierCurveTo(1300, 880, 1230, 720, 1120, 620); g.bezierCurveTo(1080, 590, 1040, 585, 1010, 600); g.fill();/* the white throat and chest */
    g.beginPath(); g.moveTo(1150, 330); g.bezierCurveTo(1090, 360, 1000, 400, 800, 468); g.lineTo(790, 486); g.bezierCurveTo(960, 440, 1060, 400, 1170, 352); g.fill();/* the blaze down the muzzle */
    g.globalAlpha = 0.35; g.strokeStyle = '#ff9ad0'; g.lineWidth = 16; g.beginPath(); g.moveTo(1290, 380); g.bezierCurveTo(1380, 480, 1440, 620, 1500, 820); g.stroke(); g.strokeStyle = '#2ae0ff'; g.beginPath(); g.moveTo(1050, 520); g.bezierCurveTo(1110, 560, 1150, 600, 1180, 660); g.stroke(); g.globalAlpha = 1;/* colour in the shading */
  g.restore();
  g.lineWidth = 12; g.strokeStyle = '#120a14'; head(); g.stroke();
  // the rose ear folded back, the eye, the nose, a whisker or two
  g.fillStyle = '#6a2e14'; g.beginPath(); g.moveTo(1235, 345); g.bezierCurveTo(1300, 300, 1390, 300, 1420, 350); g.bezierCurveTo(1380, 365, 1330, 390, 1290, 430); g.bezierCurveTo(1270, 400, 1250, 370, 1235, 345); g.fill(); g.stroke();
  g.fillStyle = '#120a14'; g.beginPath(); g.ellipse(1035, 425, 30, 21, -0.25, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(1043, 418, 7, 0, TAU); g.fill();
  g.fillStyle = '#120a14'; g.beginPath(); g.ellipse(712, 498, 26, 22, 0.2, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(704, 490, 6, 0, TAU); g.fill();
  g.strokeStyle = '#120a14'; g.lineWidth = 6; g.beginPath(); g.moveTo(790, 548); g.bezierCurveTo(840, 540, 880, 530, 920, 520); g.stroke();
  // the glasses (navy & amber, his first pair)
  g.lineWidth = 10; g.strokeStyle = '#1a2a5a'; g.fillStyle = 'rgba(255,154,60,.75)'; g.beginPath(); g.ellipse(1020, 428, 66, 46, -0.25, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(1085, 412); g.lineTo(1240, 372); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(1000, 410, 22, 9, -0.6, 0, TAU); g.fill();
  // the collar and its glowing tag
  g.lineWidth = 12; g.strokeStyle = '#120a14'; g.fillStyle = '#2bd9c9'; g.beginPath(); g.moveTo(1125, 720); g.bezierCurveTo(1250, 690, 1400, 660, 1488, 650); g.lineTo(1500, 700); g.bezierCurveTo(1400, 712, 1260, 740, 1140, 772); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#ffd86a'; g.beginPath(); g.arc(1190, 800, 34, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#7a4a08'; g.font = 'bold 34px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 1190, 802);
  // MIKO in big letters, a 3D drop, a halo of stars and hearts
  g.font = '900 290px "Arial Black","Impact",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  for (let k = 22; k > 0; k -= 2) { g.fillStyle = k > 4 ? '#120a14' : '#2a1040'; g.fillText('MIKO', 70 + k, 930 + k); }
  const tg = g.createLinearGradient(70, 640, 700, 930); tg.addColorStop(0, '#ffe02a'); tg.addColorStop(0.5, '#ff3aa0'); tg.addColorStop(1, '#29c0ff'); g.fillStyle = tg; g.fillText('MIKO', 70, 930); g.lineWidth = 9; g.strokeStyle = '#fff'; g.strokeText('MIKO', 70, 930);
  const star = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, rr = k % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); g.lineWidth = 5; g.strokeStyle = '#120a14'; g.stroke(); };
  const heart = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); g.lineWidth = 5; g.strokeStyle = '#120a14'; g.stroke(); };
  star(560, 200, 70, '#ffe02a'); star(1700, 170, 56, '#3ae0a0'); star(1880, 560, 44, '#ff8a2a'); star(330, 460, 38, '#29c0ff'); heart(1760, 860, 60, '#ff3aa0'); heart(860, 160, 44, '#ff4a5a'); heart(1940, 330, 34, '#ffe02a');
  g.font = 'italic 900 70px "Arial Black",sans-serif'; g.fillStyle = '#fff'; g.save(); g.translate(1630, 980); g.rotate(-0.12); g.fillText('♥ MTL', 0, 0); g.restore();
  return c; }
ev('mural', 468.7, 1004.7, 359, 420, K0 => { let K = K0;
  const F0 = K.F, wf = wallFit(F0, -16, 16, 3) || { k: 0, b: 9, tilt: 0, uMin: -12, uMax: 12, at: () => 9 };
  const uc = (wf.uMin + wf.uMax) / 2, span = wf.uMax - wf.uMin + 1.5, d0 = wf.at(uc), base = K.Y(uc, d0 - 1.5) + 0.3;
  let rh = 14; try { const [x, z] = F0.W(uc, d0 + 2); const r = AUDIT.roofHAt ? AUDIT.roofHAt(x, z) : 0; if (r > 3) rh = r; } catch (e) {}
  const h = clamp(Math.min(rh - 1.2, span / 2), 6, 13), w = Math.min(span, h * 2);
  /* re-frame on the wall: origin in front of its middle, v straight at it */ const [ox, oz] = F0.W(uc, 0); K = kit(frame(ox, oz, 180 - (F0.yaw - wf.tilt) * 180 / PI)); const F = K.F, dw = d0 * Math.cos(wf.tilt) - 0.5, tilt = 0;/* (half a metre proud of the facade: its window reveals and sills stay behind the paint) */
  const mt = canvasTex(muralCanvas()), m = litMat({ map: mt, emissive: 0xffffff, emissiveIntensity: 0.2 });
  /* the wall now carries a real greyhound mural: "Galga" by Ducen (València, 2018), photo by Joanbanjo, CC BY-SA 4.0 (credits). Cropped to the wall round the two dogs */
  { const im = new Image(); im.onload = () => { const c = mt.image, g = c.getContext('2d'), W = c.width, H = c.height, s = Math.max(W / im.width, H / im.height), dw = im.width * s, dh = im.height * s; g.drawImage(im, (W - dw) / 2, (H - dh) * 0.42, dw, dh); mt.needsUpdate = true; }; im.src = 'assets/art/mural_galga.jpg'; }/* faintly self-lit: the uplights do the rest */
  noFilt(K.plane(w, h, m, 0, base + h / 2, dw, PI + tilt), 0.95, 0.45, 110);/* (a painting too: never filtered, core.js noFilt) */
  for (const u of [-w * 0.35, 0, w * 0.35]) { const v = dw - 3.5; K.put(K.SB, BOXB, u, K.Y(u, v), v, 0.5, 0.25, 0.4, 0x1a1a1e); K.put(K.GB, BOX, u, K.Y(u, v) + 0.3, v + 0.21, 0.36, 0.14, 0.02, 0xfff0d0, 0, 0, 0, 1.6); K.light(u, K.Y(u, v) + 1.2, v - 1, u < -1 ? 0xff8ad0 : u > 1 ? 0x8ad8ff : 0xfff0d0, 9, 22); }
  // a scaffold tower, spray cans, a drop cloth: the paint's barely dry
  { const u = w / 2 - 1.5, v = dw - 1.4, y = K.Y(u, v); for (const [a, b] of [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]]) K.put(K.SB, CYLB, u + a, y, v + b, 0.03, 6, 0.03, 0x8a8c90); for (const hh of [2, 4, 6]) { K.put(K.SB, BOXB, u, y + hh, v, 1.8, 0.06, 1.2, 0x6a5038); }
    K.obb(u, v, 0.9, 0.6, y + 6, y - 1); for (let i = 0; i < 9; i++) K.put(K.SB, CYLB, -6 + i * 0.35 + rnd() * 0.2, K.Y(0, v) + 0.02, v - 0.6 - rnd() * 0.5, 0.04, 0.2, 0.04, pick([0xff3aa0, 0x29c0ff, 0xffe02a, 0x3ae0a0, 0xff8a2a])); K.put(K.SB, BOXB, -4, K.Y(-4, v - 1), v - 1, 4, 0.02, 2, 0xd8d0c0, 0, 0.1); }
  K.flush(); return { F: K.F }; });

// ================================================================ 2 · real fire lamps on a darkened Rue Sainte-Hélène, and a fire spinner
ev('fire', -71.8, 400.7, 313, 300, K => {
  const { F } = K; const lamps = [], segs = []; for (const r of ROADS) if (r.name === 'Rue Sainte-Hélène' || r.n === 'Rue Sainte-Hélène') for (const g of r.seg || []) { const mx = (g.ax + g.bx) / 2, mz = (g.az + g.bz) / 2; if (Math.hypot(mx - F.x, mz - F.z) < 260) segs.push({ g, hw: (r.w || 8) / 2 }); }
  // the street goes dark: its electric lamps turned way down, their halos dimmed
  const nearSeg = (x, z) => { for (const { g, hw } of segs) { const dx = g.bx - g.ax, dz = g.bz - g.az, l2 = dx * dx + dz * dz || 1, t = clamp(((x - g.ax) * dx + (z - g.az) * dz) / l2, 0, 1); if (Math.hypot(x - g.ax - dx * t, z - g.az - dz * t) < hw + 9) return true; } return false; };
  for (const L of LIGHTS) if (!L.fire && nearSeg(L.x, L.z)) L.i *= 0.12; forHalosNear(F.x, F.z, 260, h => { if (nearSeg(h.x, h.z)) h.a *= 0.15; });
  // gas lanterns with a living flame, both sides, every 13 m
  for (const { g, hw } of segs) { const dx = g.bx - g.ax, dz = g.bz - g.az, l = Math.hypot(dx, dz); if (l < 2) continue; const tx = dx / l, tz = dz / l, nx = -tz, nz = tx;
    for (let s = 6; s < l; s += 13) for (const sd2 of [-1, 1]) { const x = g.ax + tx * s + nx * sd2 * (hw + 1.3), z = g.az + tz * s + nz * sd2 * (hw + 1.3); if (maskAt(x, z) === M.BLD || lamps.some(q => Math.hypot(q.x - x, q.z - z) < 7)) continue; const y = heightAt(x, z);
      K.SB.add(CYLB, mat(x, y, z, 0, 0, 0, 0.16, 0.3, 0.16), 0x141814); K.SB.add(CYLB, mat(x, y, z, 0, 0, 0, 0.055, 3.1, 0.055), 0x141814); K.SB.add(BOXB, mat(x, y + 3.05, z, 0, 0, 0, 0.42, 0.06, 0.42), 0x141814);
      for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) K.SB.add(BOXB, mat(x + a, y + 3.1, z + b, 0, 0, 0, 0.025, 0.6, 0.025), 0x141814);
      K.SB.add(CONEB, mat(x, y + 3.7, z, 0, PI / 4, 0, 0.36, 0.28, 0.36), 0x141814); K.GB.add(BOX, mat(x, y + 3.38, z, 0, 0, 0, 0.36, 0.5, 0.36), 0x5a3010, 0.6);/* smoked glass, lit from inside */
      addObb(x, z, 0.1, 0.1, 0, y + 3.8, y - 1); const L = addLight(x, y + 3.3, z, 0xff8a30, 6.5, 16); L.fire = true; lamps.push({ x, y: y + 3.3, z, L, ph: rnd() * 10, x0: x, z0: z }); } }
  // sconce torches on the walls between the lamps
  const torches = []; for (const q of lamps.filter((_, i) => i % 3 === 1)) { let best = null; for (let a = 0; a < TAU; a += PI / 8) for (let r = 1; r < 9; r += 0.5) { const x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (maskAt(x, z) === M.BLD) { if (!best || r < best.r) best = { r, x: q.x + Math.cos(a) * (r - 0.4), z: q.z + Math.sin(a) * (r - 0.4), a }; break; } } if (!best) continue;
    const y = heightAt(best.x, best.z) + 2.7; K.SB.add(BOXB, mat(best.x, y - 0.45, best.z, 0, 0, 0, 0.1, 0.5, 0.1), 0x2a1a10); K.SB.add(CONEB, mat(best.x, y, best.z, PI, 0, 0, 0.14, 0.28, 0.14), 0x2a2018); const L = addLight(best.x, y + 0.3, best.z, 0xff7a20, 3, 9); L.fire = true; torches.push({ x: best.x, y: y + 0.12, z: best.z, L, ph: rnd() * 10 }); }
  // the fire spinner, poi on chains, out in the middle near Miko's spot
  const [px, pz] = F.W(0, 9), sp = performer({ shirt: 0x1a1a1e, pants: 0x2a2a2e, skin: 0xc89a7a, hair: 0x111111, long: true, real: 'poi' }); K.place(sp.root, 0, heightAt(px, pz), 9, PI); const L = addLight(px, heightAt(px, pz) + 1.4, pz, 0xff8a30, 5, 14); L.fire = true;
  for (let i = 0; i < 10; i++) K.person(-3 + i * 0.7 + rnd() * 0.3, 5.2 + (i % 2) * 0.8 + rnd() * 0.4, rnd() * 0.4 - 0.2, i % 3 ? 'stand' : 'clap');
  K.flush(); return { lamps, torches, sp, L, px, pz, py: heightAt(px, pz) }; },
  (st, dt, t, d, F) => { const fl = (ph, k) => 0.75 + 0.25 * Math.sin(t * 11 + ph) * Math.sin(t * 7.3 + ph * 1.7) + 0.12 * Math.sin(t * 23 + ph * 3);
    for (const q of st.lamps) { const f = fl(q.ph); q.L.i = 6.5 * f; q.L.x = q.x0 + Math.sin(t * 3 + q.ph) * 0.06; q.L.z = q.z0 + Math.cos(t * 2.6 + q.ph) * 0.06; if (d < 220) { glowP.push(q.x, q.y + 0.02 * Math.sin(t * 9 + q.ph), q.z, 1.1 * f, 1, 0.55, 0.18, 0.95); glowP.push(q.x, q.y + 0.08, q.z, 0.32 * f, 1, 0.9, 0.6, 1); glowP.push(q.x, q.y, q.z, 4.8, 1, 0.45, 0.12, 0.3 * f); } }
    for (const q of st.torches) { const f = fl(q.ph + 2); q.L.i = 3 * f; if (d < 220) for (let k = 0; k < 4; k++) { const h = (t * 1.6 + k * 0.25 + q.ph) % 1; glowP.push(q.x + Math.sin(t * 5 + k) * 0.05 * h, q.y + h * 0.55, q.z + Math.cos(t * 4 + k) * 0.05 * h, 0.45 * (1 - h) + 0.1, 1, 0.5 + 0.3 * (1 - h), 0.12, 0.9 * (1 - h)); } }
    // the spinner: poi circling in figure-eights, trails of fire
    const s = st.sp, a = t * 7.5; s.L.sh.rotation.set(-1.4 + Math.sin(a) * 0.6, 0, 0.5); s.R.sh.rotation.set(-1.4 - Math.sin(a) * 0.6, 0, -0.5); s.L.el.rotation.x = -0.3; s.R.el.rotation.x = -0.3; s.hips.position.y = 0.95 - Math.abs(Math.sin(t * 2)) * 0.03; s.root.rotation.y += Math.sin(t * 0.5) * dt * 0.4;
    const b = s.rp && s.rp.on && s.rp.bd.h ? s.rp.bd : null;
    if (b) {/* the real spinner: each poi on its chain out from her own hand, swung along the circle that hand is making (its phase read off her clip) */
      const c = PEOPLE.kits[b.kit] && PEOPLE.kits[b.kit].clips.poi, ua = c ? ((b.t * c.fps) % c.n) / c.n * TAU : a, lx = Math.cos(b.yaw), lz = -Math.sin(b.yaw), r = 0.44 * b.s; let ly = 0;
      for (const hi of [0, 1]) { b.hand(hi, _p); for (let k = 0; k < 9; k++) { const aa = ua - k * 0.11, ox = Math.cos(aa) * r, oy = Math.sin(aa) * r, x = _p.x + lx * ox, y = _p.y + oy, z = _p.z + lz * ox;
          if (!k) { _s.set(x, y, z); LEASH.seg(_p, _s, 0, 1); ly += y / 2; }/* (the chain, hand to head, pulled straight) */
          glowP.push(x, y, z, k ? 0.6 * (1 - k / 9) : 0.9, 1, 0.55 + (k ? 0 : 0.3), 0.15, k ? 0.7 * (1 - k / 9) : 1); } }
      st.L.i = 5 * fl(1); st.L.y = ly; return; }
    const [rx, rz] = [Math.cos(F.yaw), -Math.sin(F.yaw)], fwd = [F.fx, F.fz];
    for (const side of [-1, 1]) for (let k = 0; k < 9; k++) { const aa = a - k * 0.09 + (side > 0 ? 0 : PI), r = 0.75, cx = st.px + rx * side * 0.35, cz = st.pz + rz * side * 0.35, y = st.py + 1.35 + Math.sin(aa) * r;
      const h = Math.cos(aa) * r * (side > 0 ? 1 : -1) * (Math.sin(aa * 0.5) > 0 ? 1 : 0.6); glowP.push(cx + rx * h + fwd[0] * 0.3, y, cz + rz * h + fwd[1] * 0.3, k ? 0.6 * (1 - k / 9) : 0.9, 1, 0.55 + (k ? 0 : 0.3), 0.15, k ? 0.7 * (1 - k / 9) : 1); }
    st.L.i = 5 * fl(1); st.L.y = st.py + 1.3 + Math.sin(a) * 0.5; });

// ================================================================ 3 · John Mayer, a little stage on Place d'Armes
/* a plain plywood riser: deck boards, a skirt, no banner */
function plyStage(K, u, v, w, d, h, y) { K.put(K.SB, BOXB, u, y - 0.25, v, w, h + 0.25, d, 0x8a6a40); for (let i = 0; i < Math.round(w / 1.22); i++) K.put(K.SB, BOXB, u - w / 2 + 0.61 + i * 1.22, y + h, v, 1.2, 0.025, d + 0.02, i % 2 ? 0xc8a46a : 0xbe9a5e); K.obb(u, v, w / 2, d / 2, y + h + 0.02, y - 1); }
ev('mayer', -33.8, -25.4, 215, 260, K0 => {
  /* under the trees behind the spot, turned to face the square */ const [sx, sz] = K0.F.W(-1.2, -5.3), K = kit(frame(sx, sz, 180 - (K0.F.yaw + PI) * 180 / PI));
  const v0 = 0, y = K.Y(0, v0); plyStage(K, 0, v0, 3.6, 2.4, 0.42, y);
  speaker(K, 1.45, v0 - 0.8, y + 0.44, PI + 0.3, 0.85); speaker(K, -1.45, v0 - 0.8, y + 0.44, PI - 0.3, 0.85);/* (tripod feet on the deck, not over its edge) */ micStand(K, 0, v0 - 0.6, y + 0.44, 1.5); K.put(K.SB, CYLB, 0.7, y + 0.44, v0 + 0.1, 0.18, 0.66, 0.18, 0x3a2a1c);/* a stool */
  K.put(K.SB, BOXB, -0.9, y + 0.44, v0 + 0.6, 0.6, 0.45, 0.3, 0x1a1a1c);/* a little amp */
  const bul = []; for (let i = 0; i < 14; i++) { const a = i / 13 * PI, [x, z] = K.W(Math.cos(a) * 2.6, v0 + 0.4 + Math.sin(a) * 1.2); bul.push([x, y + 3.4 - Math.sin(a) * 0.4, z]); }/* fairy lights wound through the branches overhead */
  K.light(0, y + 3.6, v0 - 2.2, 0xffd8a8, 6, 12); K.light(0, y + 2.4, v0 - 4, 0xffc890, 3, 10);
  const jm = performer({ shirt: 0x6a7a5a, pants: 0x1a1c22, skin: 0xf0d0b8, hair: 0xc84a1a, gtr: 0, coat: 0x2a2a30 }); K.place(jm.root, 0, y + 0.44, v0 - 0.2, PI);/* King Krule: red hair, an oversized jacket, an electric guitar */
  crowd(K, 0, v0, 18, 3.4, 7, -0.95, 0.95, (u, v) => { const [x, z] = K.W(u, v); return maskAt(x, z) !== M.BLD && world.walkable(x, z); });
  { const [sx, sz] = K.W(0, v0); K.flush(); return { jm, bul, F: K.F, sx, sz, sy: y }; } }, (st, dt, t, d) => { playGuitar(st.jm, t, 0.7); st.jm.head.rotation.x = 0.18 + 0.05 * Math.sin(t * 1.3); if (d < 160) for (const b of st.bul) glowP.push(b[0], b[1], b[2], 0.32, 1, 0.82, 0.5, 0.9); });

// ================================================================ 4 · the little market by Bota Bota: a reading of The Alchemist to baby monkeys and bunnies
/* the square's floor: pale stone, a darker border that runs round the edge, bands from stall to stall, a round in the middle under the reader */
function mkSq() { const c = document.createElement('canvas'), k = 48; c.width = 22 * k; c.height = Math.round(19.6 * k); const g = c.getContext('2d'), W = c.width, H = c.height; const slab = (x, y, w, h, a) => { const v = a + Math.floor(rnd() * 12); g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.fillRect(x + 1, y + 1, w - 2, h - 2); };
  g.fillStyle = '#a39c8e'; g.fillRect(0, 0, W, H); for (let j = 0; j * 24 < H; j++) for (let i = -1; i * 48 < W; i++) slab(i * 48 + (j % 2) * 24, j * 24, 48, 24, 196); const band = (x, y, w, h) => { g.fillStyle = '#7c766a'; g.fillRect(x, y, w, h); for (let a = 0; a < Math.max(w, h); a += 24) w > h ? slab(x + a, y, 24, h, 142) : slab(x, y + a, w, 24, 142); };
  band(0, 0, W, 24); band(0, H - 24, W, 24); band(0, 0, 24, H); band(W - 24, 0, 24, H); for (const v of [-8.1, -2.7, 2.7, 8.1]) band(24, H / 2 - (0.2 - v) * k - 8, W - 48, 16);
  g.save(); g.translate(W / 2, H / 2 - (0.2 + 0.4) * k); for (const [r, a] of [[3.1, 142], [2.9, 206], [2.2, 150], [2.05, 200]]) { const v = a; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(80,72,60,.45)'; g.lineWidth = 1.5; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 2.2 * k, Math.sin(a) * 2.2 * k); g.lineTo(Math.cos(a) * 3.1 * k, Math.sin(a) * 3.1 * k); g.stroke(); } g.restore(); return c; }
function paverTex() { return cvTex(512, 512, (g, w, h) => { g.fillStyle = '#8a857c'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = i * 128 + (j % 2) * 64, y = j * 64; const c = 150 + Math.floor(rnd() * 40); g.fillStyle = `rgb(${c},${c - 4},${c - 10})`; g.fillRect(x + 3, y + 3, 122, 58); g.fillRect(x - 512 + 3, y + 3, 122, 58); } g.globalAlpha = 0.15; for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? '#000' : '#fff'; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }); }
function fallbackCritter(kind, baby) {/* (until the fauna module is there: a simple sitting monkey or bunny) */ const b = new Batch({ single: true }), s = baby ? 0.7 : 1;
  if (kind === 'monkey') { b.add(SPH, mat(0, 0.2 * s, 0, 0, 0, 0, 0.14 * s, 0.18 * s, 0.12 * s), 0x6a4a2a); b.add(SPH, mat(0, 0.45 * s, 0.02, 0, 0, 0, 0.13 * s, 0.12 * s, 0.12 * s), 0x6a4a2a); b.add(SPH, mat(0, 0.43 * s, 0.1 * s, 0, 0, 0, 0.08 * s, 0.07 * s, 0.05 * s), 0xd8b090); for (const d of [-1, 1]) b.add(SPH, mat(d * 0.12 * s, 0.48 * s, 0, 0, 0, 0, 0.04 * s, 0.05 * s, 0.02 * s), 0xd8b090); b.add(CYL6, mat(0, 0.08 * s, -0.18 * s, 1.2, 0, 0, 0.02 * s, 0.3 * s, 0.02 * s), 0x6a4a2a); }
  else { b.add(SPH, mat(0, 0.14 * s, 0, 0, 0, 0, 0.13 * s, 0.14 * s, 0.16 * s), 0xe8e2d8); b.add(SPH, mat(0, 0.3 * s, 0.08 * s, 0, 0, 0, 0.09 * s, 0.09 * s, 0.09 * s), 0xe8e2d8); for (const d of [-1, 1]) b.add(SPH, mat(d * 0.04 * s, 0.46 * s, 0.06 * s, 0.2, 0, d * 0.15, 0.025 * s, 0.1 * s, 0.015 * s), 0xe8c8c8); b.add(SPH, mat(0, 0.12 * s, -0.16 * s, 0, 0, 0, 0.05 * s, 0.05 * s, 0.05 * s), 0xffffff); }
  const g = new THREE.Group(); g.add(new THREE.Mesh(b.geometry(), PM)); return { root: g, pose() {} }; }
ev('market', 346.3, 625.6, 23, 280, K0 => {
  /* (2026-12-25, the owner: "make it structurally clean, flat and have a little market that makes sense that is symetrical and makes sense with the land around. and with the path ways")
     the whole block between the four paths, one level floor (shorefix.js): v runs from the park (wide steps to sit on) to the promenade by the lock, u across. Everything stands twice, once a side */
  const K = kit(frame(SQ.x, SQ.z, 90)), hu = SQ.hu, hv = SQ.hv, y0 = SQ.y + 0.03; void K0;
  { const c = mkSq(), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const g = new THREE.PlaneGeometry(hu * 2, hv * 2 + 0.6).rotateX(-PI / 2), me = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); const [x, z] = K.W(0, 0.2); me.position.set(x, y0, z); me.rotation.y = K.F.yaw; me.name = 'botaSquare'; scene.add(me); }
  const ST = 0xd9d2c4, ST2 = 0xc4bcac, GR = 0x4c8a44;
  // the wide steps on the park's side: five treads, walked or sat on
  for (let i = 0; i < 4; i++) { const v0 = -hv - 4.4 + i * 1.1, top = SQ.top - i * 0.2125; K.put(K.SB, BOXB, 0, top - 0.5, v0 + 0.55, 18, 0.5, 1.1, i % 2 ? ST2 : ST); K.put(K.SB, BOXB, 0, top - 0.045, v0 + 1.08, 18.04, 0.05, 0.06, 0xf2ead8); K.obb(0, v0 + 0.55, 9, 0.55, top, top - 0.6); }
  // the two long beds: a low wall of pale stone toward the square, high by the steps and seat-high by the promenade, clipped green and flowers behind it
  for (const sd of [-1, 1]) { for (const [v0, v1, top] of [[-hv - 4.4, -1.2, -1.62], [-1.2, hv - 0.4, -2.22]]) { const L = v1 - v0, vm = (v0 + v1) / 2; K.put(K.SB, BOXB, sd * (hu + 0.18), y0 - 0.3, vm, 0.36, top - y0 + 0.3, L, ST); K.put(K.SB, BOXB, sd * (hu + 0.14), top, vm, 0.52, 0.07, L + 0.06, 0xf2ead8); K.put(K.GB, BOXB, sd * (hu - 0.03), top - 0.05, vm, 0.03, 0.035, L - 0.3, 0xffd9a0, 0, 0, 0, 1.1); K.obb(sd * (hu + 0.2), vm, 0.24, L / 2, top + 0.07, y0 - 1);
      K.put(K.SB, BOXB, sd * (hu + 1.2), top - 0.5, vm, 1.9, 0.42, L, 0x5a4632); const n = Math.round(L / 1.5); for (let k = 0; k < n; k++) { const v = v0 + (k + 0.5) * L / n; K.put(K.SB, LEAFY, sd * (hu + 1.25), top - 0.12, v, 1.1, 0.72, 1.1, k % 2 ? 0x4f9a44 : 0x468a3c); for (let q = 0; q < 4; q++) K.put(K.SB, SPH, sd * (hu + 0.62), top + 0.10 + 0.05 * (q % 2), v - 0.5 + q * 0.33, 0.075, 0.065, 0.075, [0xffffff, 0xff9ac8, 0xffd86a][(k + q) % 3]); } }
    K.obb(sd * (hu + 1.2), 0, 0.9, hv, -1.5, y0 - 1); }
  // six stalls, three a side, the same colours facing each other; their counters look at the middle
  const STALL = [['fruit', 'FRUITS FRAIS', 0xc8402e], ['flowers', 'FLEURS', 0x2a7a8a], ['honey', 'MIEL DU QUÉBEC', 0xc8402e], ['bread', 'BOULANGERIE', 0xc8402e], ['books', 'LIVRES USAGÉS', 0x2a7a8a], ['cheese', 'FROMAGES', 0xc8402e]];
  STALL.forEach(([kind, name, col], i) => { const side = i < 3 ? 1 : -1, u = side * (hu - 1.55), v = (i % 3 - 1) * 5.4, y = y0, o = K.OBJ(u, y, v, side > 0 ? -PI / 2 : PI / 2);
    for (const [a, b] of [[-1.3, -0.85], [1.3, -0.85], [-1.3, 0.95], [1.3, 0.95]]) o.add(K.SB, BOXB, a, 0, b, 0.08, b > 0 ? 2.25 : 2.6, 0.08, 0xb8804a);
    for (let s = 0; s < 7; s++) { o.add(K.SB, BOXB, -1.26 + s * 0.42, 2.42, 0.1, 0.42, 0.045, 2.15, s % 2 ? 0xf6f0e2 : col, 0.18); o.add(K.SB, BOXB, -1.26 + s * 0.42, 2.02, 1.16, 0.40, 0.22, 0.03, s % 2 ? 0xf6f0e2 : col); }
    o.add(K.SB, BOXB, 0, 0, 0.5, 2.5, 0.75, 0.62, 0x9a6a3e); for (let s = 0; s < 6; s++) o.add(K.SB, BOXB, -1.04 + s * 0.416, 0.04, 0.82, 0.38, 0.66, 0.025, s % 2 ? 0xb8804a : 0xc48c54); o.add(K.SB, BOXB, 0, 0.75, 0.55, 2.64, 0.06, 0.8, 0xd8a468); stallGoods(K, o, kind, col); o.add(K.SB, BOXB, 0, 0, -0.78, 2.5, 1.5, 0.05, 0x8a5e36);
    const [su, sv] = o.L(0, 1.19); K.sign([name], 1.9, 0.30, su, y + 2.36, sv, side > 0 ? -PI / 2 : PI / 2); const [cu, cv] = o.L(0, 0.0); K.obb(cu, cv, 1.35, 0.95, y + 2.5, y - 1, side > 0 ? -PI / 2 : PI / 2); const [lu, lv] = o.L(0, 1.1); K.light(lu, y + 2.0, lv, 0xffd8a0, 4, 7);
    K.put(K.GB, SPH, ...(([a, b]) => [a, y + 1.95, b])(o.L(0, 0.45)), 0.09, 0.09, 0.09, 0xffe6b0, 0, 0, 0, 1.4); const [pu, pv] = o.L(0.2, -0.35); K.person(pu, pv, side > 0 ? -PI / 2 : PI / 2, 'stand'); });
  // four round trees in stone tubs, two by the steps and two by the promenade, a bench beside each
  for (const su of [-1, 1]) for (const [v, bv] of [[-hv + 1.2, 1.9], [hv - 1.0, -1.9]]) { const u = su * 5.6; K.put(K.SB, CYLB, u, y0, v, 0.62, 0.5, 0.62, ST); K.put(K.SB, CYLB, u, y0 + 0.5, v, 0.68, 0.06, 0.68, 0xf2ead8); K.put(K.SB, CYLB, u, y0 + 0.5, v, 0.55, 0.07, 0.55, 0x5a4632); K.put(K.SB, CYLB, u, y0 + 0.5, v, 0.07, 1.5, 0.07, 0x8a5a34); for (const [a, b, c, r] of [[0, 2.5, 0, 1.5], [0.35, 2.25, 0.2, 1.0], [-0.35, 2.3, -0.15, 1.05], [0.05, 2.95, -0.05, 0.95]]) K.put(K.SB, LEAFY, u + a, y0 + b - r * 0.0, v + c, r, r * 0.86, r, GR); K.obb(u, v, 0.62, 0.62, y0 + 2.2, y0 - 1); void bv; }
  for (const su of [-1, 1]) { const u = su * 5.6, v = 4.6; for (const q of [-1, 1]) K.put(K.SB, BOXB, u, y0, v + q * 0.75, 0.42, 0.42, 0.10, 0x3a3e46); for (let s = 0; s < 4; s++) K.put(K.SB, BOXB, u - 0.17 + s * 0.115, y0 + 0.42, v, 0.095, 0.045, 1.9, 0xb8804a); K.obb(u, v, 0.24, 0.95, y0 + 0.46, y0 - 0.5); K.person(u, v + 0.35 * su, su > 0 ? -PI / 2 : PI / 2, 'chair'); }
  // eight slim posts and straight strings of bulbs from side to side, all the same length and drop
  const bul = []; for (const v of [-8.1, -2.7, 2.7, 8.1]) { for (const s of [-1, 1]) { K.put(K.SB, CYLB, s * (hu - 0.35), y0, v, 0.055, 4.4, 0.055, 0x2a2e36); K.put(K.SB, CYLB, s * (hu - 0.35), y0, v, 0.11, 0.25, 0.11, 0x2a2e36); K.obb(s * (hu - 0.35), v, 0.08, 0.08, y0 + 4.4, y0 - 1); }
    let p = null; for (let i = 0; i <= 18; i++) { const f = i / 18, u = lerp(-hu + 0.35, hu - 0.35, f), yy = y0 + 4.35 - Math.sin(f * PI) * 0.75; if (p) K.rod(K.SB, CYLB, p, [u, yy, v], 0.008, 0x2a2e36); p = [u, yy, v]; if (i > 0 && i < 18) { const [x, z] = K.W(u, v); bul.push([x, yy - 0.09, z]); K.put(K.GB, SPH, u, yy - 0.09, v, 0.05, 0.06, 0.05, 0xffe2a8, 0, 0, 0, 1.2); } } }
  K.light(0, y0 + 4.2, -2.7, 0xffc890, 7, 15); K.light(0, y0 + 4.2, 4.5, 0xffc890, 7, 15);
  // the reader: a chair, a lamp, an open book; the little listeners on a rug
  const vr = -0.4, yr = y0 + 0.2;/* on a round low stage in the very middle, facing the steps */ K.put(K.SB, CYLB, 0, y0 - 0.1, vr, 1.75, 0.3, 1.75, 0xc48c54); K.put(K.SB, CYLB, 0, y0 - 0.1, vr, 1.82, 0.24, 1.82, 0x8a5e36); K.obb(0, vr, 1.5, 1.5, yr, y0 - 0.5); K.put(K.SB, BOXB, 0, yr, vr, 0.5, 0.45, 0.5, 0x5a3a2a); K.put(K.SB, BOXB, 0, yr + 0.45, vr + 0.22, 0.5, 0.55, 0.06, 0x5a3a2a); { const rug = (r, lift, col) => { const me = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ color: col, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); const [x, z] = K.W(0, vr - 4.3); me.position.set(x, y0 + lift, z); scene.add(me); };
    rug(2.35, 0.012, 0x8a2a3a); rug(2.12, 0.02, 0xe8c878); rug(1.7, 0.028, 0x8a2a3a); rug(1.55, 0.036, 0xd8a850); }/* the rug lies on the slope, the little listeners on it */
  K.put(K.SB, CYLB, 0.9, yr, vr + 0.1, 0.02, 1.5, 0.02, 0x2a2a2e); K.put(K.GB, SPH, 0.9, yr + 1.55, vr + 0.1, 0.14, 0.1, 0.14, 0xffe0a0, 0, 0, 0, 1.3);
  K.sign(['STORY TIME TONIGHT', 'THE ALCHEMIST · PAULO COELHO'], 2.4, 0.6, 0, yr + 1.75, vr + 1.35, PI, 0.5); for (const s of [-1, 1]) K.put(K.SB, CYLB, s * 1.1, y0, vr + 1.38, 0.03, 2.3, 0.03, 0x2a2a2e);
  const rd = performer({ shirt: 0x6a3a2a, pants: 0x3a3a40, skin: 0xc89a7a, hair: 0xd8d0c0, specs: true, beard: true, real: 'book' }); sitPose(rd, 0.5); K.place(rd.root, 0, yr, vr - 0.05, PI);
  const book = new THREE.Group(); const bm = new THREE.MeshLambertMaterial({ color: 0x2a4a8a }), pm = new THREE.MeshLambertMaterial({ color: 0xf4eedc, emissive: 0x332a18 });
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.22), bm); c.position.set(s * 0.08, 0, 0); c.rotation.z = -s * 0.25; book.add(c); const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.2), pm); p.position.set(s * 0.078, 0.012, 0); p.rotation.z = -s * 0.25; book.add(p); }
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.2), new THREE.MeshLambertMaterial({ color: 0xfaf4e2, side: THREE.DoubleSide })); page.geometry.translate(0.075, 0, 0); page.rotation.x = -PI / 2; const pg = new THREE.Group(); pg.add(page); pg.position.y = 0.025; book.add(pg);
  book.position.set(0, 0.32, 0.36); book.rotation.x = -0.9; rd.torso.add(book); rd.L.sh.rotation.set(-1.0, 0, 0.35); rd.R.sh.rotation.set(-1.0, 0, -0.35); rd.L.el.rotation.x = -0.9; rd.R.el.rotation.x = -0.9; rd.head.rotation.x = 0.42;
  const listeners = []; const make = () => { if (listeners.length) return; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const u = -1.45 + i * 0.58 * (1 - 0.0 * r), v = vr - 3.3 - r * 0.85, kind = (i + r) % 2 ? 'monkey' : 'bunny';
      const c = FAUNA && (kind === 'monkey' ? FAUNA.makeMonkey : FAUNA.makeBunny) ? (kind === 'monkey' ? FAUNA.makeMonkey({ baby: true, kind: ['', 'chimp', 'albino', 'snub', '', 'capuchin', 'goldlion', 'snow', 'gibbon'][(i + r * 3) % 9] }) : FAUNA.makeBunny({ baby: true })) : fallbackCritter(kind, true); if (c.mesh) c.root.scale.setScalar(kind === 'monkey' ? 1.9 : 1.7); K.place(c.root, u, y0 + 0.05, v, rnd() * 0.3 - 0.15); listeners.push(c); } };
  make();
  // shoppers browsing
  for (const sd of [-1, 1]) for (const v of [-5.8, 0.3, 5.0]) K.person(sd * (hu - 3.7), v + sd * 0.3, sd > 0 ? PI / 2 : -PI / 2, rnd() < 0.4 ? 'point' : 'look');/* at the counters */
  for (const [u, i] of [[-6.2, 1], [-3.4, 0], [2.9, 2], [5.6, 1], [0.4, 3]]) K.person(u, -hv - 4.4 + i * 1.1 + 0.5, 0, 'grass', { y: SQ.top - i * 0.2125 });/* on the steps, listening */
  K.flush(); return { rd, pg, bul, listeners, F: K.F }; },
  (st, dt, t, d) => { st.rd.head.rotation.x = 0.42 + 0.06 * Math.sin(t * 0.7); st.rd.head.rotation.y = 0.25 * Math.sin(t * 0.21); const ph = (t % 14) / 14; st.pg.rotation.z = ph > 0.9 ? -PI * (ph - 0.9) / 0.1 : 0;/* a page turns now and then */
    for (const c of st.listeners) if (c.pose) c.pose(t, 'sit'); if (d < 200) for (const b of st.bul) glowP.push(b[0], b[1], b[2], 0.45, 1, 0.78, 0.45, 0.9); });

// ================================================================ 5 · Rue Saint-Amable: the artists' lane, packed tight, and John & Paul on a little stage
/* a frame lined up with the open ground near a spot (the lane's own direction, from the spread of walkable cells), its v toward the far end */
function laneFrame(F, v0 = 5, R = 15) { const [cx, cz] = F.W(0, v0); let n = 0, mx = 0, mz = 0; const P = []; for (let dz = -R; dz <= R; dz += 1) for (let dx = -R; dx <= R; dx += 1) { if (dx * dx + dz * dz > R * R) continue; const x = cx + dx, z = cz + dz; if (maskAt(x, z) === M.BLD || !world.walkable(x, z)) continue; P.push([x, z]); mx += x; mz += z; n++; }
  if (n < 10) return F; mx /= n; mz /= n; let a = 0, b = 0, c = 0; for (const [x, z] of P) { a += (x - mx) ** 2; b += (x - mx) * (z - mz); c += (z - mz) ** 2; } const th = 0.5 * Math.atan2(2 * b, a - c); let ax = Math.cos(th), az = Math.sin(th); if (ax * F.fx + az * F.fz < 0) { ax = -ax; az = -az; }
  const deg = 180 - Math.atan2(ax, az) * 180 / PI; return frame(mx, mz, deg); }
ev('amable', 285.3, -310.4, 285, 240, K0 => {
  let F1 = null; { let bd = 1e9; for (const r of ROADS) if (/Saint-Amable/.test(r.name || '')) for (const g of r.seg) { const t = clamp((K0.F.x - g.ax) * g.tx + (K0.F.z - g.az) * g.tz, 0, g.l), px = g.ax + g.tx * t, pz = g.az + g.tz * t, d = Math.hypot(px - K0.F.x, pz - K0.F.z); if (d < bd) { bd = d; let tx = g.tx, tz = g.tz; if (tx * K0.F.fx + tz * K0.F.fz < 0) { tx = -tx; tz = -tz; } F1 = frame(px, pz, 180 - Math.atan2(tx, tz) * 180 / PI); } } }/* the lane's own centre-line */
  const K = kit(F1 || laneFrame(K0.F, 5, 14)), vs = 14;
  /* the stage tucked into the little nook beside the lane (the pocket by the spot), facing the path: the most room within a few metres of the spot */
  const clear = (x, z) => { let m = 9; for (let a = 0; a < TAU; a += PI / 8) for (let r = 0.5; r < m; r += 0.5) { if (maskAt(x + Math.cos(a) * r, z + Math.sin(a) * r) === M.BLD || !world.walkable(x + Math.cos(a) * r, z + Math.sin(a) * r)) { m = r; break; } } return m; };
  let best = null; for (let u = -3; u <= 4; u += 0.5) for (let v = -6; v <= 1; v += 0.5) { const [x, z] = K0.F.W(u, v); if (maskAt(x, z) === M.BLD) continue; const c = clear(x, z) - Math.max(0, v + 1) * 0.6; if (!best || c > best.c) best = { c, x, z }; }
  const [sx, sz] = best ? [best.x, best.z] : K0.F.W(0.5, -2.6); let lx = sx, lz = sz; { const dx = sx - K.F.x, dz = sz - K.F.z, t = dx * K.F.fx + dz * K.F.fz; lx = K.F.x + K.F.fx * t; lz = K.F.z + K.F.fz * t; }/* the nearest point of the lane */
  /* (the nook is the little pocket the spot stands in: about 4 m across and 4 m deep behind it — the stage goes at its back, facing out to the lane) */
  const [nx0, nz0] = K0.F.W(0, -1.9), S2 = kit(frame(nx0, nz0, 180 - (K0.F.yaw + PI) * 180 / PI)), y = S2.Y(0, 0), KS = S2; void lx; void lz;
  plyStage(KS, 0, 0.2, 3.0, 1.8, 0.34, y);
  speaker(KS, -1.22, -0.4, y + 0.36, PI - 0.25, 0.75); speaker(KS, 1.22, -0.4, y + 0.36, PI + 0.25, 0.75);/* (tripod feet on the deck, not over its edge) */ micStand(KS, 0, -0.4, y + 0.36, 1.5); KS.put(KS.SB, CYLB, 0.75, y + 0.36, 0.25, 0.18, 0.66, 0.18, 0x3a2a1c);/* a stool */
  const jl = performer({ shirt: 0x2a3a4a, pants: 0x1a1c22, skin: 0xe8c0a0, hair: 0x2a1a10, gtr: 0, coat: 0x3a2a1a, real: 'gtr' });/* (an acoustic, for the real one) */ KS.place(jl.root, 0, y + 0.36, 0.05, PI);/* John Mayer, alone with his guitar (John & Paul come later) */
  KS.light(0, y + 3.2, -1.8, 0xffd8a8, 5, 10);
  crowd(KS, 0, 0.2, 12, 2.4, 5.5, -0.85, 0.85, (u, v) => { const [x, z] = S2.W(u, v); return maskAt(x, z) !== M.BLD && world.walkable(x, z); });
  // easels with paintings and craft tables down both sides of the lane, string lights zigzagging over it
  const LP = []; let LF = 0;
  for (let v = vs; v > -vs; v -= 2.2) for (const sd2 of [1, -1]) { { const [x, z] = K.W(0, v); if (Math.hypot(x - sx, z - sz) < 6) continue; }/* (not in front of the stage) */ const wd = wallDist(K.F, 0, v, sd2, 0, 10); if (wd === null || wd < 1.6) continue; const u = sd2 * (wd - 0.6), yy = K.Y(u, v), o = K.OBJ(u, yy, v, sd2 > 0 ? -PI / 2 : PI / 2);
    const ry = sd2 > 0 ? -PI / 2 : PI / 2, hang = (c, w, h) => { const up = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(c.tilt, K.F.yaw + ry, 0, 'YXZ')), [x, z] = K.W(c.u, c.v); LP.push([x - up.x * h / 2, c.y - up.y * h / 2, z - up.z * h / 2, K.F.yaw + ry, w, h, c.tilt, LANE.pool[(LP.length * 11 + 5) % LANE.pool.length], 1]); canvasBody(K, c.u, c.y, c.v, ry, c.tilt, w, h); };
    if ((Math.round(v * 10) + (sd2 > 0 ? 3 : 0)) % 3) { hang(easel(K, u, yy, v, ry, 0.8, 0.62, 0.12, 0x6a5038, 0.42), 0.8, 0.62); if (!QUAL.low) for (const q of [-0.3, 0.31]) { if (++LF > 20) break; const [a, b] = o.L(q, 0.34); hang({ u: a, y: yy + 0.17, v: b, tilt: -0.3 }, 0.42, 0.327); } }/* (2026-12-26, the owner: "make it unique art": every one its own picture, lanepaint.js; two small ones stand at the easel's feet) */
    else { o.add(K.SB, BOXB, 0, 0.72, 0, 1.2, 0.05, 0.6, 0x8a6a48); for (const a of [-0.55, 0.55]) o.add(K.SB, BOXB, a, 0, 0, 0.05, 0.72, 0.55, 0x5a4030);/* a craft table: a print rack, a pot of brushes, little boxes and pots of paint */
      o.add(K.SB, BOXB, -0.28, 0.77, 0.02, 0.5, 0.05, 0.36, 0x6a4a30); for (let i = 0; i < 7; i++) o.add(K.SB, BOXB, -0.28, 0.80, -0.12 + i * 0.045, 0.42, 0.26 + (i % 3) * 0.02, 0.006, [0xf4ecda, 0xe8dcc4, 0x2a2622][i % 3], -0.16);
      { const [a, b] = o.L(-0.28, 0.21); hang({ u: a, y: yy + 0.955, v: b, tilt: -0.16 }, 0.4, 0.31); }
      o.add(K.SB, CYLB, 0.14, 0.77, -0.1, 0.05, 0.13, 0.05, 0x3a6a7a); for (let i = 0; i < 6; i++) { const a = i * 1.05; o.add(K.SB, CYLB, 0.14 + Math.cos(a) * 0.022, 0.82, -0.1 + Math.sin(a) * 0.022, 0.005, 0.17 + (i % 3) * 0.03, 0.005, 0xc89a5a, Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14); o.add(K.SB, SPH, 0.14 + Math.cos(a) * 0.05, 1.0 + (i % 3) * 0.03, -0.1 + Math.sin(a) * 0.05, 0.009, 0.018, 0.009, [0xd83a3a, 0x2a5aa8, 0xf0b02a, 0x2a2622, 0x3a9a6a, 0xf4ece0][i]); }
      for (let i = 0; i < 6; i++) { const a = 0.28 + (i % 3) * 0.12, b = 0.02 + (i > 2 ? 0.14 : 0); o.add(K.SB, CYLB, a, 0.77, b, 0.036, 0.055, 0.036, 0xe8e4da); o.add(K.SB, CYLB, a, 0.825, b, 0.032, 0.004, 0.032, [0xd02a5a, 0x2a8ad0, 0xe8b020, 0x3aa04a, 0x5a2a7a, 0xe8703a][i]); } } }
  if (LP.length) laneMesh(LP);
  const bul = []; for (let k = 0; k < 12; k++) { const v0 = vs - 1 - k * 2.4, l1 = wallDist(K.F, 0, v0, 1, 0, 10), r1 = wallDist(K.F, 0, v0 + 1.2, -1, 0, 10); if (l1 === null || r1 === null) continue; const a = [l1 - 0.2, v0], b = [-(r1 - 0.2), v0 + 1.2]; for (let i = 0; i <= 10; i++) { const f = i / 10, u = lerp(a[0], b[0], f), v = lerp(a[1], b[1], f), [x, z] = K.W(u, v); bul.push([x, K.Y(u, v) + 4.6 - Math.sin(f * PI) * 0.5, z]); } }
  /* cosier, a layer higher (desktop only: the phone tier keeps the lane as it was): festoon strings of round warm bulbs on the other
     diagonal, criss-crossing over the fairy strings, paper lanterns and little star lanterns hanging off them, a warm wash on the walls at
     each anchor. Wires and brackets merge into SB, bulbs, lanterns and stars into GB (no new draws), their soft light is glowP sprites */
  const fest = [], lant = []; if (!QUAL.low) { const star = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 0.42 : 1; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -Math.sin(a) * r); } return new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false }).translate(0, 0, -0.175); })();
    const LC = [0xffc27a, 0xff9e7a, 0xffe2a0, 0xffb0b8, 0xffd27a];
    for (let k = 0; k < 12; k++) { const v0 = vs - 2.2 - k * 2.4, l1 = wallDist(K.F, 0, v0 + 1.2, 1, 0, 10), r1 = wallDist(K.F, 0, v0, -1, 0, 10); if (l1 === null || r1 === null) continue;
      const a = [-(r1 - 0.15), K.Y(-(r1 - 0.8), v0) + 6.1, v0], b = [l1 - 0.15, K.Y(l1 - 0.8, v0 + 1.2) + 6.25, v0 + 1.2], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(6, Math.ceil(L / 0.42)); let prev = a;
      for (const [q, sd3] of [[a, -1], [b, 1]]) { K.put(K.SB, BOXB, q[0] - sd3 * 0.04, q[1] - 0.06, q[2], 0.08, 0.1, 0.05, 0x1a1a1c); const [x, z] = K.W(q[0] - sd3 * 0.3, q[2]); addHalo(x, q[1] - 0.7, z, 2.4, '#ffc880', 0.09); }/* the wall hooks, a warm wash under each */
      for (let i = 1; i <= n; i++) { const f = i / n, p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - Math.sin(f * PI) * 0.45, lerp(a[2], b[2], f)]; K.rod(K.SB, CYL6, prev, p, 0.005, 0x1a1816); prev = p; if (i === n) break;
        K.put(K.SB, CYLB, p[0], p[1] - 0.05, p[2], 0.016, 0.05, 0.016, 0x2a2622); K.put(K.GB, SPH, p[0], p[1] - 0.1, p[2], 0.05, 0.06, 0.05, 0xffd08a, 0, 0, 0, 1.35); const [x, z] = K.W(p[0], p[2]); fest.push([x, p[1] - 0.1, z, rnd() * 6]);
        const ln = k % 3 === 1 && Math.abs(f - 0.5) < 0.5 / n + 1e-6, st2 = k % 3 !== 1 && (Math.abs(f - 0.3) < 0.5 / n || Math.abs(f - 0.7) < 0.5 / n);
        if (ln) { const c = LC[k % LC.length], y2 = p[1] - 0.55; K.rod(K.SB, CYL6, p, [p[0], y2 + 0.2, p[2]], 0.004, 0x1a1816); K.put(K.SB, CYLB, p[0], y2 + 0.17, p[2], 0.07, 0.04, 0.07, 0x2a2420); K.put(K.GB, SPH, p[0], y2, p[2], 0.19, 0.2, 0.19, c, 0, 0, 0, 0.85); K.put(K.SB, CYLB, p[0], y2 - 0.21, p[2], 0.06, 0.03, 0.06, 0x2a2420); lant.push([x, y2, z, ...new THREE.Color(c).toArray(), rnd() * 6]); }/* a round paper lantern */
        else if (st2) { const y2 = p[1] - 0.42; K.rod(K.SB, CYL6, p, [p[0], y2 + 0.13, p[2]], 0.003, 0x1a1816); K.put(K.GB, star, p[0], y2, p[2], 0.14, 0.14, 0.14, 0xffe2a0, 0, rnd() * TAU, 0, 1.15); lant.push([x, y2, z, 1, 0.88, 0.62, rnd() * 6]); } } } }/* a little star lantern */
  K.light(0, K.Y(0, 8) + 4, 8, 0xffc890, 4, 12); K.light(0, K.Y(0, -8) + 4, -8, 0xffc890, 3.5, 11);
  K.flush(); S2.flush(); return { jl, bul, fest, lant, F: K.F, sx: nx0, sz: nz0, sy: y }; },
  (st, dt, t, d) => { playGuitar(st.jl, t, 0.7); st.jl.head.rotation.x = 0.18 + 0.05 * Math.sin(t * 1.3); if (d < 180) { for (const b of st.bul) glowP.push(b[0], b[1], b[2], 0.42, 1, 0.8, 0.5, 0.9); for (const b of st.fest) glowP.push(b[0], b[1], b[2], 0.3, 1, 0.78, 0.46, 0.62 + 0.14 * Math.sin(t * 0.9 + b[3])); for (const b of st.lant) glowP.push(b[0], b[1], b[2], 0.75, b[3], b[4], b[5], 0.42 + 0.08 * Math.sin(t * 0.7 + b[6])); } });/* (the high bulbs and lanterns breathe slowly, softer than the fairy strings) */

// ================================================================ 6 · the big top: the world's tallest man
function stripeTex(a, b, n) { return cvTex(512, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / n, 0, w / n + 1, h); } }); }
ev('circus', 629.8, -304.2, 104, 320, K0 => {
  /* inside the Cirque du Soleil big top on Quai Jacques-Cartier (world.js opens a doorway toward this spot): a frame from its centre, v from the door inward */
  const C = [657, -305], R = 26, dx = C[0] - K0.F.x, dz = C[1] - K0.F.z, K = kit(frame(C[0], C[1], 180 - Math.atan2(dx, dz) * 180 / PI)), y = K.Y(0, 0);
  const NEW = !!(window.__bigtop && window.__bigtop.built);/* (2026-12-25: the fair has its own inside: bigtop.js; this one stays for when the fair is off) */
  let rw = null, rm = null;
  if (!NEW) {
  K.put(K.SB, CYLB, 0, y, 0, 4.4, 0.08, 4.4, 0xb08a58); { const ring = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.22, 6, 48).rotateX(PI / 2), new THREE.MeshLambertMaterial({ color: 0xc8202a })); K.place(ring, 0, y + 0.2, 0); }
  for (let r = 0; r < 5; r++) for (let i = 0; i < 26; i++) { const a = -2.0 + i / 25 * 4.0, rr = 10 + r * 1.1; K.put(K.SB, BOXB, Math.sin(a) * rr, y, Math.cos(a) * rr, 1.75, 0.42 + r * 0.45, 1.05, r % 2 ? 0x6a2a5a : 0x4a1a4a, 0, a); }
  const n0 = EVB.cur.length; for (let i = 0; i < 34; i++) { const a = -1.9 + rnd() * 3.8, r = Math.floor(rnd() * 5), rr = 10 + r * 1.1; K.person(Math.sin(a) * (rr - 0.38), Math.cos(a) * (rr - 0.38), a + PI, 'chair', { y: y + 0.42 + r * 0.45 - 0.45 }); }/* (at the front of their step, the feet on the one below) */
  rw = performer({ shirt: 0x2a2a34, pants: 0x2a2a34, skin: 0xe8c8a8, hair: 0x2a1a10, specs: true, coat: 0x22222a, real: 'wave', rs: 2.72 / 1.79 }); rw.root.scale.setScalar(2.72 / 1.76); K.place(rw.root, -0.7, y + 0.08, 0.4, PI);/* Robert Wadlow, 2.72 m (8 ft 11 in) */
  rm = performer({ shirt: 0xc8202a, pants: 0x1a1a1e, skin: 0xf0d0b8, hair: 0x4a3020, coat: 0xb01a24, beard: true, real: 'present', hat: true }); K.place(rm.root, 1.2, y + 0.08, -0.5, PI - 0.4); rm.head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.2, 12).translate(0, 0.32, 0), new THREE.MeshLambertMaterial({ color: 0x141416 })));
  K.sign(['ROBERT WADLOW', "L'HOMME LE PLUS GRAND DE L'HISTOIRE · 2,72 m"], 4.2, 1.05, 0, y + 2.6, 6.2, PI, 0.6); K.put(K.SB, CYLB, -1.9, y, 6.25, 0.04, 2.6, 0.04, 0x2a2c30); K.put(K.SB, CYLB, 1.9, y, 6.25, 0.04, 2.6, 0.04, 0x2a2c30);
  { const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 17, 24, 1, true).translate(0, -8.5, 0), new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); K.place(cone, 0, y + 17.5, 0); }
  K.light(0, y + 9, 0, 0xfff0d8, 10, 22); K.light(0, y + 4, 12, 0xffb080, 4, 14); K.light(-10, y + 4, 4, 0xff8090, 3, 12); K.light(10, y + 4, 4, 0x80a0ff, 3, 12); K.light(0, y + 3.5, -R + 3, 0xffd8a0, 4, 10);
  }
  // at the door: the banner over it, a ticket booth, a popcorn cart, a little queue
  K.sign(['GRAND CIRCUS OF THE OLD PORT', NEW ? 'ACROBATS, TRAPEZES, FIRE AND A FULL HOUSE' : 'COME SEE THE TALLEST MAN IN THE WORLD'], 7, 1.6, 0, y + 7.0, -R - 0.35, PI, 0.7); for (const u of [-3.6, 3.6]) K.put(K.SB, CYLB, u, K.Y(u, -R - 0.4), -R - 0.4, 0.07, 7.8, 0.07, 0xd8b048);
  { const u = -6, v = -R - 3.5, yy = K.Y(u, v); K.put(K.SB, BOXB, u, yy, v, 1.8, 2.3, 1.4, 0xc8202a); K.put(K.SB, CONEB, u, yy + 2.3, v, 1.4, 0.8, 1.4, 0xf4efe6, 0, PI / 4); K.put(K.GB, BOX, u + 0.91, yy + 1.4, v, 0.02, 0.6, 1.0, 0xffe0a0, 0, 0, 0, 1.2); K.obb(u, v, 0.9, 0.7, yy + 2.3, yy - 1); }
  { const u = 6, v = -R - 3, yy = K.Y(u, v); K.put(K.SB, BOXB, u, yy + 0.3, v, 1.2, 0.9, 0.7, 0xc8202a); K.put(K.GB, BOXB, u, yy + 1.2, v, 0.9, 0.7, 0.55, 0xfff0b0, 0, 0, 0, 1.0); K.put(K.SB, BOXB, u, yy + 1.9, v, 1.3, 0.08, 0.8, 0xf4efe6); for (const a of [-0.5, 0.5]) K.put(K.SB, CYLB, u + a, yy, v - 0.3, 0.22, 0.04, 0.22, 0x1a1a1e, PI / 2); K.obb(u, v, 0.6, 0.4, yy + 1.9, yy - 1); }
  for (let i = 0; i < 6; i++) K.person(-4.6 + rnd() * 0.4, -R - 5 - i * 0.8, 0.1 * (rnd() - 0.5));
  for (let i = 0; i < 5; i++) K.person(-3 + rnd() * 7, -R - 8 - rnd() * 4, rnd() * TAU);
  const bul = []; for (let i = 0; i <= 14; i++) { const f = i / 14, [x, z] = K.W(lerp(-3.6, 3.6, f), -R - 0.45); bul.push([x, y + 6.3 - Math.sin(f * PI) * 0.6, z]); }
  K.flush(); return { rw, rm, car: null, bul, F: K.F, sx: C[0], sz: C[1], zone: (x, z) => Math.max(0, Math.hypot(x - C[0], z - C[1]) - R), fade: 10 }; },/* (the music fills the tent, gone 10 m outside it) */
  (st, dt, t, d) => { if (st.rw) { idlePose(st.rw, t); st.rw.R.sh.rotation.set(-2.4 + Math.sin(t * 1.2) * 0.25, 0, -0.3); st.rw.head.rotation.y = 0.4 * Math.sin(t * 0.3);/* he waves */
    st.rm.R.sh.rotation.set(-1.5, 0, -0.5 + 0.2 * Math.sin(t * 0.8)); st.rm.L.sh.rotation.set(0.1, 0, 0.1); } if (d < 220) for (const b of st.bul) glowP.push(b[0], b[1], b[2], 0.4, 1, 0.82, 0.5, 0.85); });

// ================================================================ 7 · Champ-de-Mars: 2001, silent, under the stars
function film(g, w, h, T) {/* an homage in shapes and light, not the film itself: alignments, a black slab, a wheel in orbit, a long ship, a red eye, the corridor of light, a child of stars */
  const L = 150, t = T % L; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const sc = (a, b) => t >= a && t < b, k = (a, b) => clamp((t - a) / (b - a), 0, 1);
  const stars = n => { for (let i = 0; i < n; i++) { const x = (i * 97.13 % 1) * w, y = (i * 57.71 % 1) * h; g.fillStyle = `rgba(255,255,255,${0.3 + (i % 5) * 0.12})`; g.fillRect((i * 9301 % w), (i * 4973 % h), 1.5, 1.5); void x; void y; } };
  if (sc(0, 18)) { const e = k(0, 18); stars(120); g.fillStyle = '#26304a'; g.beginPath(); g.arc(w / 2, h * 1.55, h * 1.05, 0, TAU); g.fill(); const sy = h * (0.95 - e * 0.55); const gr = g.createRadialGradient(w / 2, sy, 2, w / 2, sy, 60); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.2, 'rgba(255,240,200,.9)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#9aa0b0'; g.beginPath(); g.arc(w / 2, h * 0.2, 16, 0, TAU); g.fill(); }
  else if (sc(18, 40)) { const e = k(18, 40); const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1a2a4a'); sky.addColorStop(0.6, `rgb(${200 * e + 40},${120 * e + 40},${80 * e + 40})`); sky.addColorStop(1, '#2a1a10'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(w / 2, h * (0.85 - e * 0.35), 14, 0, TAU); g.fill(); g.fillStyle = '#0a0806'; g.beginPath(); g.moveTo(0, h * 0.78); for (let x = 0; x <= w; x += 20) g.lineTo(x, h * (0.76 + Math.sin(x * 0.03) * 0.02)); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillRect(w * 0.47, h * 0.42, w * 0.06, h * 0.36); }
  else if (sc(40, 64)) { const e = k(40, 64); stars(160); g.fillStyle = '#2a5aa0'; g.beginPath(); g.arc(w * 0.15, h * 1.1, h * 0.6, 0, TAU); g.fill(); g.save(); g.translate(w * 0.6, h * 0.45); g.rotate(e * 2.4); g.strokeStyle = '#d8dce4'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.stroke(); g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(70, 0); g.stroke(); } g.fillStyle = '#d8dce4'; g.fillRect(-8, -8, 16, 16); g.restore(); }
  else if (sc(64, 84)) { const e = k(64, 84); stars(140); const jg = g.createLinearGradient(0, h * 0.3, 0, h); jg.addColorStop(0, '#c89a6a'); jg.addColorStop(0.5, '#8a5a3a'); jg.addColorStop(1, '#c8a080'); g.fillStyle = jg; g.beginPath(); g.arc(w * 0.75, h * 1.2, h * 0.75, 0, TAU); g.fill(); const x = lerp(-w * 0.4, w * 1.1, e); g.fillStyle = '#e8eaee'; g.fillRect(x, h * 0.4, w * 0.36, 5); g.beginPath(); g.arc(x, h * 0.4 + 2, 12, 0, TAU); g.fill(); g.fillRect(x + w * 0.3, h * 0.4 - 8, 26, 20); }
  else if (sc(84, 98)) { const e = k(84, 98); g.fillStyle = '#050505'; g.fillRect(0, 0, w, h); const r = 48 + Math.sin(t * 0.8) * 3; g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(w / 2, h / 2, r + 12, 0, TAU); g.fill(); const gr = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, r); gr.addColorStop(0, '#ffe080'); gr.addColorStop(0.18, '#ff3a10'); gr.addColorStop(0.7, '#6a0a04'); gr.addColorStop(1, '#100202'); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, r, 0, TAU); g.fill(); void e; }
  else if (sc(98, 124)) { for (let i = 0; i < 60; i++) { const y = ((i * 0.618 + t * 0.9) % 1); const yy = h / 2 + (y - 0.5) * h * (0.2 + Math.abs(y - 0.5) * 3); g.fillStyle = `hsla(${(i * 47 + t * 60) % 360},90%,60%,${0.25 + Math.abs(y - 0.5)})`; g.fillRect(0, yy, w, 2 + Math.abs(y - 0.5) * 18); } }
  else if (sc(124, 145)) { const e = k(124, 145); stars(100); g.fillStyle = '#2a5aa0'; g.beginPath(); g.arc(w * 0.3, h * 0.6, 50, 0, TAU); g.fill(); const gr = g.createRadialGradient(w * 0.65, h * 0.45, 4, w * 0.65, h * 0.45, 90 + e * 20); gr.addColorStop(0, 'rgba(255,240,220,.95)'); gr.addColorStop(0.4, 'rgba(160,190,255,.45)'); gr.addColorStop(1, 'rgba(60,80,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  else { g.fillStyle = '#ddd'; g.font = '300 64px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = Math.sin(k(145, 150) * PI); g.fillText('2001', w / 2, h / 2); g.globalAlpha = 1; } }
ev('cinema', 78.6, -402.3, 187, 300, K => {
  /* the big Cité Mémoire projection on the courthouse wall shows the film (silent): the wall nearest the spot, its slideshow stopped */
  const P = (DETAILS.proj || []).slice().sort((a, b) => Math.hypot(a.position.x - K.F.x, a.position.z - K.F.z) - Math.hypot(b.position.x - K.F.x, b.position.z - K.F.z))[0];
  const c = mkCanvas(512, 368), g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; film(g, 512, 368, 0); tex.needsUpdate = true;
  if (P) { const u = P.material.uniforms; u.sA.value = tex; u.sB.value = tex; u.mixv.value = 0; if (u.film) u.film.value = 1; P.userData.film = true; }
  /* (2026-12-06: the audience is champlife.js's now: in at dusk, back on blankets at the City Hall end of the lawn, home after the film) */
  return { g, tex, acc: 0, P }; },
  (st, dt, t, d) => { st.acc += dt; if (st.acc > 1 / 14 && d < 260) { st.acc = 0; film(st.g, 512, 368, t); st.tex.needsUpdate = true; } });

// ================================================================ 8 · Rue Bonsecours: the DIY mini-festival — King Krule, Domo, an open mic
/* real gig posters (assets/posters, from Wikimedia Commons: see the credits), wheat-pasted over the procedural wall once they load: overlapping,
   a little crooked, some torn at a corner. Its own seeded random, so the events' layouts (which share rnd) never shift */
const REAL_POSTERS = Array.from({ length: 11 }, (_, i) => `assets/posters/poster_${i + 1}.jpg`);
function pasteRealPosters(tex) { const c = tex.image; if (!c || !c.getContext) return; let left = REAL_POSTERS.length; const imgs = [];
  REAL_POSTERS.forEach((src, i) => { const im = new Image(); im.onload = () => { imgs[i] = im; if (--left === 0) draw(); }; im.onerror = () => { if (--left === 0) draw(); }; im.src = src; });
  function draw() { const g = c.getContext('2d'), w = c.width, h = c.height; let sd = 9137; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const L = imgs.filter(Boolean); if (!L.length) return;
    for (let k = 0; k < 26; k++) { const im = L[k % L.length], ph = 150 + r() * 70, pw = ph * im.width / im.height, x = r() * (w - pw * 0.6) - pw * 0.2, y = 18 + r() * (h - ph - 60);
      g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate((r() - 0.5) * 0.09); g.drawImage(im, -pw / 2, -ph / 2, pw, ph);
      g.fillStyle = 'rgba(235,225,200,0.10)'; g.fillRect(-pw / 2, -ph / 2, pw, ph);/* (paper gone pale under the street lights) */
      if (r() < 0.35) { g.fillStyle = 'rgba(120,60,40,0.9)'; g.beginPath(); g.moveTo(pw / 2, -ph / 2); g.lineTo(pw / 2 - 18 - r() * 22, -ph / 2); g.lineTo(pw / 2, -ph / 2 + 16 + r() * 26); g.fill(); }/* a torn corner, brick behind */
      g.restore(); }
    tex.needsUpdate = true; } }
function posterWallTex() { const t = cvTex(1024, 448, (g, w, h) => {
  for (let j = 0; j < h / 14; j++) for (let i = 0; i < w / 36 + 1; i++) { const c = 110 + Math.floor(rnd() * 40); g.fillStyle = `rgb(${c},${50 + rnd() * 20},${36 + rnd() * 14})`; g.fillRect(i * 36 - (j % 2) * 18 + 1, j * 14 + 1, 34, 12); }
  g.fillStyle = 'rgba(200,190,170,.35)'; for (let j = 0; j <= h / 14; j++) g.fillRect(0, j * 14, w, 1.5);
  const tours = [['KING KRULE', 'LIVE · MTL'], ['DOMO', 'TRIO · TOUR'], ['MINI FEST', 'SUPER DIY'], ['OPEN MIC', 'THURSDAY'], ['THE GRAND', 'BALL'], ['WHITE', 'NIGHTS'], ['TOUR 26', 'SOLD OUT'], ['PUNK', 'BRUNCH'], ['RADIO', 'MARK'], ['LIVE', 'IN THE BASEMENT']];
  for (let i = 0; i < 46; i++) { const pw = 60 + rnd() * 40, ph = pw * 1.4, x = rnd() * (w - pw), y = 20 + rnd() * (h - ph - 40); g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate((rnd() - 0.5) * 0.12); const hue = rnd() * 360; g.fillStyle = `hsl(${hue},${50 + rnd() * 40}%,${35 + rnd() * 35}%)`; g.fillRect(-pw / 2, -ph / 2, pw, ph);
    g.fillStyle = `hsla(${(hue + 160) % 360},90%,70%,.85)`; g.beginPath(); g.arc(0, -ph * 0.08, pw * 0.28, 0, TAU); g.fill(); const tt = tours[i % tours.length]; g.fillStyle = '#fff'; g.font = `bold ${pw * 0.17}px Impact,sans-serif`; g.textAlign = 'center'; g.fillText(tt[0], 0, ph * 0.3); g.font = `${pw * 0.11}px Arial`; g.fillText(tt[1], 0, ph * 0.42); g.restore(); }
  const tags = ['MIKO', 'DIY!', 'MTL', 'ZOO', 'LOVE', 'ROXX']; g.lineJoin = 'round'; for (let i = 0; i < 9; i++) { g.save(); g.translate(rnd() * w, 80 + rnd() * (h - 120)); g.rotate((rnd() - 0.5) * 0.4); g.font = `italic 900 ${40 + rnd() * 50}px "Arial Black",sans-serif`; g.lineWidth = 8; g.strokeStyle = '#111'; const t2 = pick(tags); g.strokeText(t2, 0, 0); g.fillStyle = `hsl(${rnd() * 360},95%,60%)`; g.fillText(t2, 0, 0); g.restore(); }
  for (let i = 0; i < 25; i++) { g.fillStyle = `hsla(${rnd() * 360},90%,60%,.8)`; g.fillRect(rnd() * w, h - 30 - rnd() * 80, 3, 30 + rnd() * 60); } }); pasteRealPosters(t); return t; }
/* a stage's sound: a live recording the user supplied, looping on the wall clock (everyone hears the same moment of the set), from the
   stage through an HRTF panner with a little slap off the walls, loud in front, muffled and gone a couple of streets away */
const STAGEA = {};
function stageAudio(key, url, dur, st, gainK = 2.2, reach = 220, rev = 0) {
  const ctx = AU.ctx; if (!ctx || st.sx === undefined || !hasMedia(url)) return;/* (no song on this copy: the stage plays silent) */ const c = camera.position, d = Math.hypot(c.x - st.sx, c.z - st.sz); let A = STAGEA[key];
  if (!A) { if (d > reach) return; const el = new Audio(url); el.loop = true; el.preload = 'auto'; A = STAGEA[key] = { el, ok: false };
    const src = ctx.createMediaElementSource(el), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 45; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 16000; A.lp = lp;
    const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 10; p.rolloffFactor = 0.85; p.maxDistance = 1000; p.positionX.value = st.sx; p.positionY.value = (st.sy || 0) + 1.6; p.positionZ.value = st.sz;
    const g = ctx.createGain(); g.gain.value = 0; A.gain = g; const dl = ctx.createDelay(0.2); dl.delayTime.value = 0.045; const dg = ctx.createGain(); dg.gain.value = 0.22;
    src.connect(hp); hp.connect(lp); lp.connect(p); p.connect(g); lp.connect(dl); dl.connect(dg); dg.connect(p); g.connect(AU.outside || AU.master || ctx.destination);
    if (rev > 0) {/* the street below rings a little: a short, dark tail (1.4 s) bounced off the facades */ const n = Math.floor(ctx.sampleRate * 1.4), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const dd = ir.getChannelData(ch); for (let i = 0; i < n; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6) * (i < ctx.sampleRate * 0.012 ? 0 : 1); }
      const cv = ctx.createConvolver(); cv.buffer = ir; const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 3800; const rg = ctx.createGain(); rg.gain.value = rev; A.rev = rg; lp.connect(cv); cv.connect(rl); rl.connect(rg); rg.connect(g); A.revK = rev; }
    el.addEventListener('loadedmetadata', () => { try { el.currentTime = (Date.now() / 1000) % (el.duration || dur); } catch (e) {} A.ok = true; });
    el.play().catch(() => { A.retry = true; }); }
  { const n = performance.now(); if (n < (A.nx || 0)) return; A.nx = n + 90; }/* (2026-12-25: eleven times a second, each level eases over 0.3 s) */
  if (A.retry && ctx.state === 'running') { A.retry = false; A.el.play().catch(() => { A.retry = true; }); }
  if (!Number.isFinite(d)) return;/* (a bad camera frame never reaches the audio params) */
  const zd = st.zone ? st.zone(c.x, c.z) : null, now = ctx.currentTime, want = !AU.on ? 0 : zd !== null ? gainK * Math.pow(clamp(1 - zd / st.fade, 0, 1), 1.6) : gainK * Math.pow(clamp((reach - d) / (reach * 0.7), 0, 1), 1.6);
  let lpf = lerp(16000, 2500, clamp(d / (reach * 0.75), 0, 1)); if (st.sy !== undefined) { const el = Math.atan2(st.sy + 1.5 - c.y, Math.max(0.5, d)); if (el > 0.75) lpf = Math.min(lpf, lerp(16000, 3500, clamp((el - 0.75) / 0.6, 0, 1))); }/* right under a rooftop, the parapet takes the top end off */
  A.gain.gain.setTargetAtTime(want, now, 0.3); A.lp.frequency.setTargetAtTime(lpf, now, 0.3); if (A.rev) A.rev.gain.setTargetAtTime(A.revK * (0.6 + 0.4 * clamp(d / 60, 0, 1)), now, 0.5);
  if (d > reach + 40 && !A.el.paused) A.el.pause(); else if (d < reach + 20 && A.el.paused && A.ok && !A.retry) { try { A.el.currentTime = (Date.now() / 1000) % (A.el.duration || dur); } catch (e) {} A.el.play().catch(() => { A.retry = true; }); } }
const STAGE_SOUND = { dj: ['audio/dj/monaco.mp3', 4750, 1.2, 60, 0.12], diy: ['audio/diy/barfly.m4a', 3924, 1.6, 70], amable: ['audio/mayer/rise.mp3', 6676, 1.65, 65], mayer: ['audio/krule/ica.mp3', 3905, 3.5, 70, 0.28], beatles: ['audio/beatles/rooftop.mp3', 1894, 1.8, 80, 0.32], circus: ['audio/circus/circus.mp3', 3600, 1.7, 60], hoops: ['audio/hoops/game.mp3', 3600, 2.8, 70], pond: ['audio/station1.mp3', 1590, 1.5, 70], monkeychill: ['audio/monkeys/lofi.mp3', 3600, 1.2, 40], soccerlife: ['audio/soccer/game.mp3', 3600, 2.1, 60] };/* circus, hoops, monkeys: heard only near — st.zone() gives the distance outside the tent / court / circle, st.fade how far it carries *//* reach in m: heard about one street away, silent past it *//* Domo live at the Barfly · John Mayer, Rise for the River · King Krule at the ICA · the Beatles on the roof (event 'mayer' is King Krule's stage now) *//* Domo live at the Barfly; John Mayer, Rise for the River */
ev('diy', 239.0, -679.0, 311, 260, K0 => {
  /* the wall at the end of the plot, from rays against the drawn buildings: a straight fit, centred on the stretch that's really there */
  /* looking from the road (Rue Bonsecours, along the plot's open side) straight across the grass at the long building wall: that wall gets the posters, the stage stands in front of it facing the road */
  const [rx, rz] = K0.F.W(8, 6), F0 = frame(rx, rz, 180 - Math.atan2(-K0.F.fz, K0.F.fx) * 180 / PI), wf = wallFit(F0, -9, 9, 3, 30) || { k: 0, b: 14, tilt: 0, uMin: -7, uMax: 7, at: () => 14 };
  const uc = (wf.uMin + wf.uMax) / 2, wlen = clamp(wf.uMax - wf.uMin + 1.5, 9, 20), d0 = wf.at(uc);
  const [ox, oz] = F0.W(uc, 0), K = kit(frame(ox, oz, 180 - (F0.yaw - wf.tilt) * 180 / PI)), F = K.F, dw = d0 * Math.cos(wf.tilt) - 0.4, base = K.Y(0, dw - 1);
  // the wall behind, brick from end to end, papered in tour posters and tags
  // the whole back of the building in brick, edge to edge and up to the roof (the posters on the lower part of it)
  { const meshes = nearCopies(frameBox(F, -32, 32, 0, dw + 4), o => o.visible && o.geometry.attributes.position.count > 300); const hitAt = (u, h) => { const [x, z] = F.W(u, 0); _rc.set(new V3(x, base + h, z), new V3(F.fx, 0, F.fz)); _rc.far = dw + 4; const q = _rc.intersectObjects(meshes, false)[0]; return q && Math.abs(q.distance - (dw + 0.4)) < 1.6; };
    let ul = 0, ur = 0; while (ul < 30 && hitAt(ul + 1, 3)) ul += 1; while (ur > -30 && hitAt(ur - 1, 3)) ur -= 1; let wh = 6; while (wh < 40 && hitAt((ul + ur) / 2, wh + 1)) wh += 1;/* how far the wall really goes, and how high */
    const bw = Math.max(wlen + 2, ul - ur + 1.2), bc = (ul + ur) / 2, bt = cvTex(512, 512, (g, w, h) => { for (let j = 0; j < h / 16; j++) for (let i = 0; i < w / 40 + 1; i++) { const c = 104 + Math.floor(rnd() * 44); g.fillStyle = `rgb(${c},${46 + rnd() * 22},${32 + rnd() * 16})`; g.fillRect(i * 40 - (j % 2) * 20 + 1.5, j * 16 + 1.5, 37, 13); } g.fillStyle = 'rgba(190,180,160,.3)'; for (let j = 0; j <= h / 16; j++) g.fillRect(0, j * 16, w, 1.5); g.globalAlpha = 0.18; for (let i = 0; i < 30; i++) { g.fillStyle = rnd() < 0.5 ? '#000' : '#fff'; g.fillRect(rnd() * w, rnd() * h, 30 + rnd() * 80, 4 + rnd() * 30); } });
    bt.repeat.set(bw / 6, (wh + 0.5) / 6); K.plane(bw, wh + 0.5, new THREE.MeshLambertMaterial({ map: bt, emissive: 0x1a0c08 }), bc, base + (wh + 0.5) / 2 - 0.25, dw + 0.06, PI); }
  K.plane(wlen, 8, litMat({ map: posterWallTex(), emissive: 0xffffff, emissiveIntensity: 0.12 }), 0, base + 4, dw, PI); K.light(0, base + 5, dw - 5, 0xffb070, 5, 14);/* washed in warm light */
  // the plywood stage, the spray-painted sign, clamp lights on 2×4s
  const vs = dw - 2.2, y = K.Y(0, vs); K.put(K.SB, BOXB, 0, y - 0.2, vs, 4.4, 0.66, 2.6, 0xb8955a); for (let i = 0; i < 4; i++) K.put(K.SB, BOXB, -1.65 + i * 1.1, y + 0.47, vs, 1.08, 0.02, 2.62, i % 2 ? 0xc8a468 : 0xb8955a); K.obb(0, vs, 2.2, 1.3, y + 0.46, y - 1);
  K.plane(3.8, 1.3, new THREE.MeshLambertMaterial({ map: cvTex(512, 176, (g, w, h) => { g.fillStyle = '#c8a46a'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.2; for (let i = 0; i < 40; i++) { g.fillStyle = '#7a5a30'; g.fillRect(0, rnd() * h, w, 1 + rnd() * 2); } g.globalAlpha = 1; g.font = 'italic 900 70px "Arial Black",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#111'; g.fillStyle = '#ff3aa0'; g.strokeText('MINI FESTIVAL', w / 2, 82); g.fillText('MINI FESTIVAL', w / 2, 82); g.font = 'italic 900 52px "Arial Black",sans-serif'; g.fillStyle = '#ffe02a'; g.strokeText('SUPER DIY', w / 2, 148); g.fillText('SUPER DIY', w / 2, 148); for (let i = 0; i < 14; i++) { g.fillStyle = '#ff3aa0'; g.fillRect(40 + rnd() * (w - 80), 90 + rnd() * 40, 3, 10 + rnd() * 30); } }), emissive: 0x221a10 }), 0, y + 3.0, vs + 1.32, PI);
  for (const u of [-2.1, 2.1]) { K.put(K.SB, BOXB, u, y + 0.46, vs + 1.2, 0.09, 3.4, 0.09, 0xb8955a); K.put(K.SB, BOXB, 0, y + 3.8, vs + 1.2, 4.3, 0.09, 0.09, 0xb8955a); }
  const pars = []; [[-1.6, 0xff2a4a], [-0.55, 0x2a6aff], [0.55, 0xffa020], [1.6, 0x2aff8a]].forEach(([u, col]) => { K.put(K.SB, CYLB, u, y + 3.55, vs + 1.05, 0.12, 0.24, 0.12, 0x1a1a1c, -0.6); const [x, z] = K.W(u, vs + 0.95); const L = addLight(x, y + 3.4, z, col, 3.2, 9); pars.push({ x, y: y + 3.4, z, L, col: new THREE.Color(col), ph: rnd() * 10 }); });
  for (let i = 0; i < 16; i++) { const [x, z] = K.W(-2.1 + i * 0.28, vs + 1.2); pars.push({ bulb: [x, y + 3.75 - Math.sin(i / 15 * PI) * 0.25, z] }); }
  // the bar, to the side of the stage along the wall: a pallet counter lit from the front, a back shelf of glowing bottles, kegs,
  // a neon BAR sign, bulbs strung over it, stools, a bartender and a few people leaning on it
  { const u = -7.2, v = vs - 0.6, yy = K.Y(u, v), o = K.OBJ(u, yy, v, PI / 2);/* its front (+z) faces into the plot */
    for (let i = 0; i < 3; i++) o.add(K.SB, BOXB, 0, i * 0.36, 0, 3.4, 0.34, 0.75, i % 2 ? 0xa8854a : 0xb8955a); o.add(K.SB, BOXB, 0, 1.08, 0.05, 3.6, 0.06, 0.95, 0x5a3a20);
    o.add(K.GB, BOXB, 0, 0.12, 0.39, 3.3, 0.04, 0.02, 0xffb060, 0, 0, 0, 1.4); o.add(K.GB, BOXB, 0, 1.0, 0.39, 3.3, 0.03, 0.02, 0xff7ab0, 0, 0, 0, 1.4);/* LED strips on the front */
    o.add(K.SB, BOXB, 0, 0, -1.25, 3.2, 1.9, 0.35, 0x3a2a1c); for (const sh of [0.7, 1.15, 1.6]) { o.add(K.SB, BOXB, 0, sh, -1.06, 3.1, 0.04, 0.3, 0x6a4a2a); for (let k = 0; k < 14; k++) o.add(K.GB, CYLB, -1.4 + k * 0.215, sh + 0.04, -1.08 + (k % 2) * 0.06, 0.035, 0.22 + (k % 3) * 0.05, 0.035, pick([0x6aff9a, 0xffb040, 0xff6a8a, 0x8ad0ff, 0xfff0c0]), 0, 0, 0, 0.9); }
    for (const a of [-1.1, 0, 1.1]) o.add(K.SB, CYLB, a, 0, -0.6, 0.24, 0.62, 0.24, 0xb8bcc2); for (let i = 0; i < 5; i++) o.add(K.SB, CYLB, -1.2 + i * 0.5, 1.13, 0.15, 0.03, 0.2, 0.03, pick([0x3a6a2a, 0x7a4a1a, 0xc8a050]));/* kegs; bottles on the counter */
    for (const a of [-1.2, -0.4, 0.4, 1.2]) { o.add(K.SB, CYLB, a, 0, 0.95, 0.03, 0.72, 0.03, 0x2a2a2e); o.add(K.SB, CYLB, a, 0.72, 0.95, 0.19, 0.05, 0.19, 0x8a2a2a); }/* stools */
    { const nm = litMat({ map: cvTex(256, 96, (g, w, h) => { g.fillStyle = '#060408'; g.fillRect(0, 0, w, h); g.shadowColor = '#ff3a9a'; g.shadowBlur = 18; g.strokeStyle = '#ff6ab8'; g.lineWidth = 7; g.font = 'italic 900 72px "Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('BAR', w / 2, h / 2 + 4); g.fillStyle = '#ffe0f0'; g.fillText('BAR', w / 2, h / 2 + 4); }), emissive: 0xffffff, emissiveIntensity: 1 }); const [x, z] = K.W(...o.L(0, -1.07)); const me = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), nm); me.position.set(x, yy + 2.25, z); me.rotation.y = K.F.yaw + PI / 2; scene.add(me); }
    { const [cu, cv] = o.L(1.25, 0.42); K.sign(['BEER $5', 'LEMONADE $3 · CHIPS $2'], 0.9, 0.32, cu, yy + 1.45, cv, PI / 2, 0.45); }
    for (let i = 0; i < 16; i++) { const [bu, bv] = o.L(-1.7 + i * 0.227, 0.6); const [x, z] = K.W(bu, bv); pars.push({ bulb: [x, yy + 2.6 - Math.sin(i / 15 * PI) * 0.22, z] }); } for (const a of [-1.75, 1.75]) o.add(K.SB, CYLB, a, 0, 0.6, 0.035, 2.65, 0.035, 0x2a2a2e);
    { const [lu, lv] = o.L(0, 1.4); K.light(lu, yy + 2.4, lv, 0xffb070, 5, 10); }
    K.obb(...o.L(0, 0), 1.75, 0.4, yy + 1.1, yy - 1, PI / 2); K.obb(...o.L(0, -1.25), 1.6, 0.2, yy + 1.9, yy - 1, PI / 2);
    K.person(...o.L(0.2, -0.55), PI / 2, 'stand', { shirt: 0x1a1a1e, y: yy });/* the bartender */
    for (const [a, r] of [[-0.8, 0], [0.4, 1], [1.2, 0]]) K.person(...o.L(a, 1.25 + r * 0.2), PI / 2 + PI, r ? 'stand' : 'clap', { y: yy }); }
  // string lights across the lawn, pole to wall, and fairy lights twinkling along the wall and the stage frame
  { const lawn = dw - 1; for (let k = 0; k < 5; k++) { const u = -8 + k * 4, pu = u + (k % 2 ? 1.2 : -1.2), pv = 1.2, py = K.Y(pu, pv); K.put(K.SB, CYLB, pu, py, pv, 0.06, 4.6, 0.06, 0x3a2a1c); K.obb(pu, pv, 0.08, 0.08, py + 4.6, py - 1);
      for (let i = 0; i <= 18; i++) { const f = i / 18, uu = lerp(pu, u, f), vv = lerp(pv, lawn, f), [x, z] = K.W(uu, vv); pars.push({ bulb: [x, lerp(py + 4.5, base + 5.2, f) - Math.sin(f * PI) * 0.9, z], big: 1 }); } }
    for (let i = 0; i < 70; i++) { const f = i / 69, u = lerp(-wlen / 2, wlen / 2, f), [x, z] = K.W(u, dw - 0.15); pars.push({ bulb: [x, base + 8.3 - Math.sin(f * PI * 6) * 0.25, z], fairy: 1, ph: i * 1.7 }); }/* along the top of the posters */
    for (let i = 0; i < 40; i++) { const f = i / 39, u = f < 0.5 ? -2.1 : 2.1, [x, z] = K.W(u, vs + 1.2); pars.push({ bulb: [x, y + 0.6 + (f < 0.5 ? f * 2 : (f - 0.5) * 2) * 3.1, z], fairy: 1, ph: i * 2.3 }); } }/* up the stage's posts */
  // DOMO: the three of them, guitar, bass and drums, playing the whole night
  const dm = [performer({ shirt: 0xe8e4dc, pants: 0x2a3a5a, skin: 0xc89a7a, hair: 0x111111, gtr: 0, long: true }), performer({ shirt: 0x2a2a34, pants: 0x1a1c22, skin: 0xe0b8a0, hair: 0x4a3020, gtr: 1, cap: 0x1a1a1e }), performer({ shirt: 0xb02a3a, pants: 0x1a1c22, skin: 0x8a5a3a, hair: 0x111111, sticks: true })];
  K.place(dm[0].root, -1.1, y + 0.46, vs - 0.3, PI); K.place(dm[1].root, 1.1, y + 0.46, vs - 0.3, PI); sitPose(dm[2], 0.55); K.place(dm[2].root, 0, y + 0.46, vs + 0.6, PI);
  { const kit2 = new Batch({ single: true }); kit2.add(CYLB, mat(0, 0.28, -0.55, PI / 2, 0, 0, 0.26, 0.36, 0.26), 0xd8d8dc); kit2.add(CYLB, mat(0.35, 0.55, -0.4, 0, 0, 0, 0.17, 0.14, 0.17), 0xc8c8cc); kit2.add(CYLB, mat(-0.45, 0, -0.3, 0, 0, 0, 0.012, 0.95, 0.012), 0x8a8c90); kit2.add(CYLB, mat(-0.45, 0.95, -0.3, 0, 0, 0, 0.18, 0.01, 0.18), 0xc9a24a); kit2.add(CYLB, mat(0.5, 0, -0.6, 0, 0, 0, 0.012, 1.25, 0.012), 0x8a8c90); kit2.add(CYLB, mat(0.5, 1.25, -0.6, 0.2, 0, 0, 0.24, 0.01, 0.24), 0xc9a24a); kit2.add(CYLB, mat(0, 0, 0, 0, 0, 0, 0.17, 0.5, 0.17), 0x1a1a1c);
    const km = new THREE.Mesh(kit2.geometry(), PM); K.place(km, 0, y + 0.46, vs + 0.6, 0); dm.kit = km; }/* (the kit's drums in front of him, toward the crowd) */
  micStand(K, 1.1, vs - 0.85, y + 0.46, 1.5); micStand(K, -1.1, vs - 0.85, y + 0.46, 1.5); speaker(K, -2.6, vs - 0.6, K.Y(-2.6, vs - 0.6), PI - 0.3, 0.75); speaker(K, 2.6, vs - 0.6, K.Y(2.6, vs - 0.6), PI + 0.3, 0.75);
  crowd(K, 0, vs, 18, 3.2, 8, -0.85, 0.85, (u, v) => { const [x, z] = K.W(u, v); return maskAt(x, z) !== M.BLD && world.walkable(x, z) && !(u < -5.2 && v > vs - 3.5); }, 1.8);/* (not in the bar) */
  { const [sx, sz] = K.W(0, vs); return (K.flush(), { dm, pars, F: K.F, sx, sz, sy: y }); } },
  (st, dt, t, d) => { const change = false;
    { playGuitar(st.dm[0], t, 0.9); playGuitar(st.dm[1], t + 0.2, 0.7); playDrums(st.dm[2], st.dm.kit, t); }
    for (const p of st.pars) { if (p.bulb) { if (d < 180) { if (p.fairy) { const tw = 0.5 + 0.5 * Math.sin(t * 3.1 + p.ph); glowP.push(p.bulb[0], p.bulb[1], p.bulb[2], 0.14 + tw * 0.08, 1, 0.9, 0.7, 0.4 + tw * 0.6); } else glowP.push(p.bulb[0], p.bulb[1], p.bulb[2], p.big ? 0.42 : 0.32, 1, 0.8, 0.48, 0.9); } continue; } const k = change ? 0.25 : 0.6 + 0.4 * Math.max(0, Math.sin(t * 2.2 + p.ph)); p.L.i = 3.2 * k; if (d < 180) glowP.push(p.x, p.y + 0.12, p.z, 0.7 * k, p.col.r, p.col.g, p.col.b, 0.9); } });

// ================================================================ 9 · pickup basketball on the pier
function courtTex() { return cvTex(1024, 560, (g, w, h) => { g.fillStyle = '#2a5a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8603a'; g.fillRect(w * 0.035, h * 0.06, w * 0.93, h * 0.88); const X = m => w * 0.035 + m / 28 * w * 0.93, Y = m => h * 0.06 + m / 15 * h * 0.88;
  g.strokeStyle = '#f4f0e8'; g.lineWidth = 5; g.strokeRect(X(0), Y(0), X(28) - X(0), Y(15) - Y(0)); g.beginPath(); g.moveTo(X(14), Y(0)); g.lineTo(X(14), Y(15)); g.stroke(); g.beginPath(); g.arc(X(14), Y(7.5), (X(1.8) - X(0)), 0, TAU); g.stroke();
  for (const [e, s] of [[0, 1], [28, -1]]) { g.fillStyle = '#2a5a8a'; g.fillRect(Math.min(X(e), X(e + s * 5.8)), Y(5.05), Math.abs(X(e + s * 5.8) - X(e)), Y(9.95) - Y(5.05)); g.strokeRect(Math.min(X(e), X(e + s * 5.8)), Y(5.05), Math.abs(X(e + s * 5.8) - X(e)), Y(9.95) - Y(5.05));
    g.beginPath(); g.arc(X(e + s * 1.575), Y(7.5), X(6.75) - X(0), s > 0 ? -1.35 : PI - 1.79 + 0.0, s > 0 ? 1.35 : PI + 1.79 - 0.0); g.stroke(); } }); }
/* the pond on the shore walk (world.js buildPond: its water, stones, strings of lights and lanterns): a man on the bench by it playing his
   guitar (the radio's Station 1, Luiz Bonfá, heard only round the pond), and ducks paddling slowly about the open water, never at the bank */
ev('pond', 278, 112, 0, 220, K => {
  const B = POND.bench; if (!B) return { failed: true };
  const fx = Math.sin(B.ry), fz = Math.cos(B.ry);
  const gp = new Performer({ x: B.x - fx * 0.04, y: B.y + 0.42, z: B.z - fz * 0.04, gy: B.y, yaw: B.ry, clip: 'gtrS', inst: 'gtr', kit: 'man', seed: 4711, look: { skin: 0xc89a7a, hair: 0x2a1a10, top: 0x5a4636, layer: 0xe8e0d0, bottoms: 0x2a3448, shoes: 0x3a2a1e }, scarf: false, sway: 0.3, far: 95 }); gp.ext = true;
  const inP = (x, z) => x > 230 && x < 305 && z > 20 && z < 205 && maskAt(x, z) === M.WATER;
  const open = (x, z, r) => { if (!inP(x, z)) return false; for (let a = 0; a < TAU; a += PI / 4) if (!inP(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; return true; };
  const ducks = [], spot = () => { for (let k = 0; k < 300; k++) { const [x, z] = POND.xz[Math.floor(rnd() * POND.xz.length)]; if (open(x, z, 1.6) && !ducks.some(q => Math.hypot(q.x - x, q.z - z) < 5)) return [x, z]; } return null; };
  const duck = (x, z, s, lead) => { const q = { bd: new Body(seeded(9001 + ducks.length * 77), { kit: 'duck', scarf: false, s, look: { a: [0, 0, 0], b: [0, 0, 0] } }), x, z, s, yaw: rnd() * TAU, yt: 0, sp: 0, want: 0.15, tm: rnd() * 4, ph: rnd() * 9, lead, n: lead ? ducks.filter(d => d.lead === lead).length + 1 : 0 }; q.yt = q.yaw; ducks.push(q); return q; };
  for (let f = 0; f < 4; f++) { const p = spot(); if (!p) break; const m = duck(p[0], p[1], 0.95 + rnd() * 0.12, null); if (f === 0) for (let i = 0; i < 4; i++) duck(p[0] + (rnd() - 0.5), p[1] + (rnd() - 0.5), 0.5 + rnd() * 0.08, m);/* a mother and her ducklings in a line */ else if (f < 3) duck(p[0] + 0.8, p[1] + 0.6, 0.98 + rnd() * 0.1, m);/* a pair */ }
  return { gp, ducks, open, sx: B.x, sz: B.z, sy: B.y, fade: 35, zone: (x, z) => Math.max(0, Math.hypot(x - B.x, z - B.z) - 20),/* full within 20 m of the bench, gone 35 m on */
    hide: () => { gp.hide(); for (const q of ducks) q.bd.hide(); } }; },
  (st, dt, t, d) => { st.gp.update(dt, t);
    const cx = camera.position.x, cz = camera.position.z, ad = (a, b) => { let x = b - a; while (x > PI) x -= TAU; while (x < -PI) x += TAU; return x; };
    for (const q of st.ducks) { q.tm -= dt; const dd = Math.hypot(q.x - dog.pos.x, q.z - dog.pos.z);
      if (dd < 3.5 && dog.speed > 0.4) { q.yt = Math.atan2(q.x - dog.pos.x, q.z - dog.pos.z); q.want = 0.6; q.tm = 2; }/* Miko at the edge: they paddle off */
      else if (q.lead && !q.lead.lead) { const L = q.lead, bx = L.x - Math.sin(L.yaw) * 0.55 * q.n, bz = L.z - Math.cos(L.yaw) * 0.55 * q.n, tx = bx - q.x, tz = bz - q.z, td = Math.hypot(tx, tz); if (td > 0.15) q.yt = Math.atan2(tx, tz); q.want = Math.min(0.45, td * 0.5); }/* the young in a line behind */
      else if (q.tm < 0) { q.tm = 3 + rnd() * 6; q.yt = q.yaw + (rnd() - 0.5) * 2.4; q.want = rnd() < 0.25 ? 0 : 0.1 + rnd() * 0.18; }
      const lx = q.x + Math.sin(q.yt) * 1.4, lz = q.z + Math.cos(q.yt) * 1.4; if (!st.open(lx, lz, 0.8)) { let best = null, bs = 1e9; for (let k = 0; k < 12; k++) { const a = q.yaw + (k - 6) / 12 * TAU; if (!st.open(q.x + Math.sin(a) * 1.6, q.z + Math.cos(a) * 1.6, 0.8)) continue; const sc = Math.abs(ad(q.yaw, a)); if (sc < bs) { bs = sc; best = a; } } if (best !== null) q.yt = best; }/* the bank ahead: turn to open water */
      q.yaw += ad(q.yaw, q.yt) * Math.min(1, dt * 1.3); q.sp = damp(q.sp, q.want, 2, dt);
      const nx = q.x + Math.sin(q.yaw) * q.sp * dt, nz = q.z + Math.cos(q.yaw) * q.sp * dt; if (st.open(nx, nz, 0.5)) { q.x = nx; q.z = nz; } else q.sp = 0;
      const cd = Math.hypot(q.x - cx, q.z - cz); if (cd > 80) { q.bd.hide(); continue; }
      q.bd.show(q.x, waterYAt(q.x, q.z) - 0.065 * q.s + Math.sin(t * 1.7 + q.ph) * 0.014, q.z, q.yaw, cd, 0, Math.sin(t * 1.3 + q.ph) * 0.05); }
    if (d < 150) { const k = 1 + d / 45; for (const [x, y, z, ph] of POND.fairy) { const tw = 0.5 + 0.5 * Math.sin(t * 2.6 + ph); glowP.push(x, y, z, (0.16 + tw * 0.1) * k, 1, 0.84, 0.55, 0.35 + tw * 0.55); } }/* the strings twinkle (a little bigger from afar, so they still read) */
    if (d < 170) for (const [x, y, z] of POND.lanterns) { const k = Math.sin(t * 2.3 + x * 1.7 + z); glowP.push(x, y + 0.02 * k, z, 0.5 + 0.06 * k, 1, 0.72, 0.38, 0.75 + 0.15 * k); } });
ev('hoops', COURT, -316.6, 90, 260, K => {
  const vc = 16, L = 28, Wd = 15, y = K.Y(0, vc);
  { const g = new THREE.PlaneGeometry(L + 2, Wd + 2, 30, 17).rotateX(-PI / 2), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, K.Y(-pa.getZ(i), vc + pa.getX(i)) + 0.16); g.computeVertexNormals(); const me = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: courtTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); const [x, z] = K.W(0, vc); me.position.set(x, 0, z); me.rotation.y = K.F.yaw - PI / 2; scene.add(me); }
  const hoops = []; for (const s of [-1, 1]) { const v = vc + s * (L / 2 - 0.2), yy = K.Y(0, v); K.put(K.SB, CYLB, 0, yy, v + s * 0.9, 0.09, 3.3, 0.09, 0x2a2c30); K.put(K.SB, BOXB, 0, yy + 3.2, v + s * 0.6, 0.1, 0.1, 0.8, 0x2a2c30); K.put(K.SB, BOXB, 0, yy + 2.9, v + s * 0.2, 1.8, 1.05, 0.05, 0xf4f4f0); K.put(K.SB, BOXB, 0, yy + 3.05, v + s * 0.17, 0.59, 0.45, 0.02, 0xc83a2a);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.015, 6, 20).rotateX(PI / 2), new THREE.MeshLambertMaterial({ color: 0xe8602a })); K.place(rim, 0, yy + 3.05, v - s * 0.12); const net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.15, 0.42, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xf0f0f0, wireframe: true })); K.place(net, 0, yy + 2.84, v - s * 0.12);
    K.obb(0, v + s * 0.9, 0.12, 0.12, yy + 3.3, yy - 1); const [hx, hz] = K.W(0, v - s * 0.12); hoops.push({ x: hx, z: hz, y: yy + 3.05, s }); }
  for (const [u, v] of [[-Wd / 2 - 2, vc - L / 2], [Wd / 2 + 2, vc - L / 2], [-Wd / 2 - 2, vc + L / 2], [Wd / 2 + 2, vc + L / 2]]) { const yy = K.Y(u, v); K.put(K.SB, CYLB, u, yy, v, 0.1, 8, 0.1, 0x3a3c40); K.put(K.GB, BOX, u, yy + 8, v, 1.0, 0.3, 0.3, 0xfffaf0, 0, 0, 0, 1.5); K.light(u * 0.6, yy + 7, vc + (v - vc) * 0.6, 0xf4f0ff, 5, 22); }
  for (let i = 0; i < 12; i++) K.person(Wd / 2 + 1.6 + rnd() * 1.2, vc - 9 + i * 1.5 + rnd() * 0.4, -PI / 2 + (rnd() - 0.5) * 0.4, i % 3 ? 'stand' : 'clap');
  const team = [], T = [[0xf4f4f0, 0x1a1a1e], [0x1a5ae0, 0xf4f4f0]]; for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) { const f = performer({ shirt: T[s][0], pants: T[s][1], skin: pick(SKIN), hair: pick(HAIR), sleeve: pick(SKIN) }); scene.add(f.root);
    const bd = new Body(seeded(4400 + s * 10 + i), { kit: (s + i) % 3 === 2 ? 'woman' : 'man', scarf: false, prop: null, set: 'ev', glove: false }); bd.cap = 0; bd.hair = 0; bd.look.a[2] = T[s][0]; bd.look.b[0] = (T[s][0] & ~24) | 16; bd.look.b[1] = T[s][1]; bd.look.b[2] = 0xf2f2f2;/* the real player: the team's shirt and shorts, white trainers, bare hands */
    team.push({ f, bd, s, u: (i - 1) * 4, v: vc + (s ? 4 : -4), vu: 0, vv: 0, ph: rnd() * 6, yaw: 0 }); }
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), new THREE.MeshLambertMaterial({ color: 0xd8602a, flatShading: true })); scene.add(ball);
  K.flush(); const [csx, csz] = K.W(0, vc), F0 = K.F; return { team, ball, hoops, hold: team[0], holdT: 1.5, b: { u: 0, v: vc, y: 1, vu: 0, vv: 0, vy: 0, air: false, tgt: null }, vc, L, Wd, score: [0, 0], sx: csx, sz: csz, fade: 55,
    zone: (x, z) => { const dx = x - F0.x, dz = z - F0.z, u = dx * F0.fz - dz * F0.fx, v = dx * F0.fx + dz * F0.fz; return Math.hypot(Math.max(0, Math.abs(u) - Wd / 2), Math.max(0, Math.abs(v - vc) - L / 2)); }, hide: () => { for (const p of team) p.bd.hide(); } }; },/* (the game's sound: full on the court, carrying across the open pier, gone about 55 m off it) */
  (st, dt, t, d, F) => { const Y = (u, v) => { const [x, z] = F.W(u, v); return heightAt(x, z); }, B = st.b, vc = st.vc;
    if (st.hold) { const h = st.hold; st.holdT -= dt; B.u = h.u + 0.3; B.v = h.v + (h.s ? -0.3 : 0.3); B.y = Y(B.u, B.v) + 0.15 + Math.abs(Math.sin(t * 7)) * 0.75;/* dribbling */
      if (st.holdT <= 0) { const goalV = vc + (h.s ? -1 : 1) * (st.L / 2 - 0.32), dg = Math.abs(goalV - h.v); if (dg < 7 || rnd() < 0.25) { B.tgt = [0, goalV, rnd() < 0.55]; const T = 1.1; B.vu = (0 - B.u) / T; B.vv = (goalV - B.v) / T; B.y = Y(B.u, B.v) + 2.2; B.vy = (Y(0, goalV) + 3.05 - B.y + 4.9 * T * T) / T; }
        else { const mates = st.team.filter(q => q.s === h.s && q !== h), m = pick(mates); const T = 0.6; B.tgt = null; B.vu = (m.u - B.u) / T; B.vv = (m.v - B.v) / T; B.y = Y(B.u, B.v) + 1.3; B.vy = 4.9 * T; } B.air = true; st.last = h; st.hold = null; } }
    else if (B.air) { B.u += B.vu * dt; B.v += B.vv * dt; B.vy -= 9.8 * dt; B.y += B.vy * dt; const gy = Y(B.u, B.v) + 0.12;
      if (B.tgt && B.vy < 0 && Math.hypot(B.u - B.tgt[0], B.v - B.tgt[1]) < 0.35 && B.y < Y(0, B.tgt[1]) + 3.1) { if (B.tgt[2]) { st.score[st.last.s]++; B.vu = 0; B.vv = 0; B.vy = -1; } else { B.vu = (rnd() - 0.5) * 4; B.vv = -Math.sign(B.tgt[1] - vc) * 3; B.vy = 3; } B.tgt = null; }/* swish, or off the rim */
      if (B.y < gy) { B.y = gy; B.vy = Math.abs(B.vy) * 0.55; B.vu *= 0.7; B.vv *= 0.7; if (B.vy < 1) B.air = false; } }
    else { B.y = Y(B.u, B.v) + 0.12; }
    if (!st.hold) { let bd = 1e9, bp = null; for (const p of st.team) { const dd = Math.hypot(p.u - B.u, p.v - B.v); if (dd < bd) { bd = dd; bp = p; } } if (bp && bd < 0.7 && B.y < Y(B.u, B.v) + 1.8 && bp !== st.last) { st.hold = bp; st.holdT = 0.8 + rnd() * 1.8; } else if (bp && !B.air && bd < 0.7) { st.hold = bp; st.holdT = 0.8 + rnd() * 1.8; } }
    const chaser = [0, 1].map(s => { let bd = 1e9, bp = null; for (const p of st.team) if (p.s === s) { const dd = Math.hypot(p.u - B.u, p.v - B.v); if (dd < bd) { bd = dd; bp = p; } } return bp; });
    for (const p of st.team) { let tu, tv, vm; const att = st.hold && st.hold.s === p.s, dir = p.s ? -1 : 1;
      if (p === st.hold) { tu = (rnd() - 0.5) * 0.2 + p.u * 0.98; tv = vc + dir * (st.L / 2 - 4); vm = 3.6; }
      else if (p === chaser[p.s] && !(st.hold && st.hold.s === p.s)) { tu = B.u; tv = B.v; vm = 4.8; }
      else { const i = st.team.indexOf(p) % 3; tu = (i - 1) * 4.2; tv = vc + dir * (att ? st.L / 2 - 6 : -2) + (i - 1) * 1.5; vm = 3; }
      const du = tu - p.u, dv = tv - p.v, dd = Math.hypot(du, dv), want = dd > 0.3 ? Math.min(vm, dd * 2) : 0, k = Math.min(1, dt * 4); p.vu += ((dd ? du / dd : 0) * want - p.vu) * k; p.vv += ((dd ? dv / dd : 0) * want - p.vv) * k; p.u = clamp(p.u + p.vu * dt, -st.Wd / 2, st.Wd / 2); p.v = clamp(p.v + p.vv * dt, vc - st.L / 2, vc + st.L / 2);
      const sp = Math.hypot(p.vu, p.vv); p.ph += dt * (2 + sp * 2.1); const sw = Math.sin(p.ph) * Math.min(0.85, sp * 0.18); const f = p.f; f.LL.g.rotation.x = sw; f.RL.g.rotation.x = -sw; f.LL.kn.rotation.x = Math.max(0, -sw) * 1.2 + 0.15; f.RL.kn.rotation.x = Math.max(0, sw) * 1.2 + 0.15;
      if (p === st.hold) { f.R.sh.rotation.set(-0.6, 0, -0.2); f.R.el.rotation.x = -0.5; f.L.sh.rotation.set(-sw * 0.6, 0, 0.15); } else if (p === st.last && B.air && B.tgt) { f.L.sh.rotation.set(-2.9, 0, 0.1); f.R.sh.rotation.set(-2.9, 0, -0.1); } else { f.L.sh.rotation.set(-sw * 0.7 - 0.3, 0, 0.2); f.R.sh.rotation.set(sw * 0.7 - 0.3, 0, -0.2); f.L.el.rotation.x = -0.7; f.R.el.rotation.x = -0.7; }
      const fy = Math.atan2(sp > 0.3 ? p.vu : B.u - p.u, sp > 0.3 ? p.vv : B.v - p.v); let df = fy - p.yaw; while (df > PI) df -= TAU; while (df < -PI) df += TAU; p.yaw += df * Math.min(1, dt * 7);
      const [x, z] = F.W(p.u, p.v); f.root.position.set(x, Y(p.u, p.v) + 0.05, z); f.root.rotation.y = F.yaw + p.yaw + 0;
      const bd = p.bd; if (bd.ready) { f.root.visible = false; const KK = PEOPLE.kits[bd.kit], cd = Math.hypot(x - camera.position.x, z - camera.position.z);/* the real player: running, jogging back, dribbling, arms up for the shot */
        const c = p === st.last && B.air && B.tgt ? 'up' : p === st.hold ? (sp > 0.6 ? 'runBall' : 'idle') : sp > 2.2 ? 'run' : sp > 0.3 ? 'walk' : 'idle';
        bd.play(c, dt, c === 'run' || c === 'runBall' ? Math.max(0.6, sp / (KK.runStride || 2.5)) : c === 'walk' ? sp / (KK.stride || 1.3) : 1); if (cd > 160) bd.hide(); else bd.show(x, Y(p.u, p.v) + 0.16, z, F.yaw + p.yaw, cd); } }
    const [bx, bz] = F.W(B.u, B.v); st.ball.position.set(bx, B.y, bz); st.ball.rotation.x += dt * 6; });

// ================================================================ ✦ · the giant spider web over Rue Saint-Antoine, and its spider
function spiderMats() { const ab = cvTex(128, 256, (g, w, h) => {/* bands round the abdomen, head to tail: teal into gold, black chevrons, white dots down the back */ const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a2a4a'); gr.addColorStop(0.35, '#18a8c0'); gr.addColorStop(0.7, '#ffcf50'); gr.addColorStop(1, '#c86a10'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 1; i < 8; i++) { const y = i * h / 8; g.fillStyle = '#0a1018'; g.beginPath(); g.moveTo(0, y - 6); g.lineTo(w / 2, y + 6); g.lineTo(w, y - 6); g.lineTo(w, y); g.lineTo(w / 2, y + 12); g.lineTo(0, y); g.fill(); } for (let i = 1; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,.85)'; for (const x of [w * 0.25, w * 0.75]) { g.beginPath(); g.arc(x, i * h / 8 - 12, 4, 0, TAU); g.fill(); } } });
  return { ab: new THREE.MeshLambertMaterial({ map: ab, emissive: 0x0a3040, emissiveIntensity: 0.6 }), dark: new THREE.MeshLambertMaterial({ color: 0x1a1410 }), leg: new THREE.MeshLambertMaterial({ color: 0xd8a830, emissive: 0x2a1a04 }) }; }
function makeSpider() {
  const M2 = spiderMats(), g = new THREE.Group(), legs = [];
  const abd = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14).rotateX(-PI / 2), M2.ab);/* poles along the body */ abd.scale.set(0.34, 0.26, 0.48); abd.position.set(0, 0.12, -0.42); g.add(abd);
  const ceph = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), M2.dark); ceph.scale.set(0.2, 0.13, 0.24); ceph.position.set(0, 0.1, 0.12); g.add(ceph);
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x40ffe0 })); e.position.set(sd * 0.06, 0.18, 0.33); g.add(e); const fang = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), M2.dark); fang.position.set(sd * 0.05, 0.04, 0.36); fang.rotation.x = PI; g.add(fang); }
  for (let i = 0; i < 8; i++) { const sd = i < 4 ? 1 : -1, k = i % 4, hip = new THREE.Group(); hip.position.set(sd * 0.14, 0.1, 0.24 - k * 0.12); g.add(hip);
    const L1 = 0.55 + (k === 0 || k === 3 ? 0.12 : 0), femur = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, L1, 6).translate(0, L1 / 2, 0), M2.leg); femur.rotation.z = -sd * 0.75; const kn = new THREE.Group(); kn.position.y = L1; femur.add(kn);
    const tib = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, L1 * 1.2, 6).translate(0, L1 * 0.6, 0), M2.leg); tib.rotation.z = -sd * 1.75; kn.add(tib); for (let b = 0; b < 3; b++) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.04, 6), M2.dark); band.position.y = L1 * (0.3 + b * 0.25); femur.add(band); }
    hip.add(femur); const base = (k - 1.5) * 0.5 * sd; hip.rotation.y = base; legs.push({ hip, femur, kn, sd, k, base }); }
  return { g, legs }; }
ev('web', -181.5, 41.7, 104, 300, K0 => {
  const K = kit(laneFrame(K0.F, 6, 14)), F = K.F; let vw = 6, best = -1; for (let v = 0; v <= 16; v += 1) { const a = wallDist(F, 0, v, 1, 0, 30), b = wallDist(F, 0, v, -1, 0, 30); if (a === null || b === null) continue; const sc = Math.min(a + b, 24) - Math.abs(v - 8) * 0.3; if (sc > best) { best = sc; vw = v; } }/* across the street, where both facades are close enough to hold it */
  const wl = wallDist(F, 0, vw, 1, 0, 30) ?? 9, wr = wallDist(F, 0, vw, -1, 0, 30) ?? 9, y0 = K.Y(0, vw), uc = (wl - wr) / 2, R = Math.min((wl + wr) / 2 - 0.6, 10.5), ky = clamp(13 / R, 1.2, 1.45), hc = R * ky + 2.8;/* taller than wide: a giant of a web */
  const P = (u, h) => { const [x, z] = F.W(u, vw); return [x, y0 + h, z]; };
  const pos = [], NR = 30, frame = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, r = R * (1.02 + 0.06 * Math.sin(i * 2.7)); frame.push([uc + Math.cos(a) * r, hc + Math.sin(a) * r * ky, a]); }
  const rf = a => { a = ((a - 0.2) % TAU + TAU) % TAU; const f = a / TAU * 9, i = Math.floor(f) % 9, j = (i + 1) % 9, ff = f - Math.floor(f); return Math.hypot(lerp(frame[i][0], frame[j][0], ff) - uc, (lerp(frame[i][1], frame[j][1], ff) - hc) / ky); };
  const sag = (u, h) => h - 0.25 * ((u - uc) ** 2 + ((h - hc) / ky) ** 2) / (R * R);/* a little droop under its own dew */
  const seg = (a, b) => { const p1 = P(a[0], sag(a[0], a[1])), p2 = P(b[0], sag(b[0], b[1])); pos.push(...p1, ...p2); };
  for (let i = 0; i < 9; i++) { seg(frame[i], frame[(i + 1) % 9]); const [u, h] = frame[i]; const tu = u > uc ? wl : -wr; seg([u, h], [tu, Math.max(1.6, h + (h - hc) * 0.25)]); }/* the frame, and its anchors to the two facades */
  const RAD = []; for (let k = 0; k < NR; k++) { const a = k / NR * TAU, r = rf(a); RAD.push(a); seg([uc, hc], [uc + Math.cos(a) * r, hc + Math.sin(a) * r * ky]); }
  const DEW = []; { const loops = 34, r0 = R * 0.12; let prev = null; for (let s = 0; s <= loops * NR; s++) { const a = s / NR * TAU, f = s / (loops * NR), r = Math.min(rf(a) * 0.96, r0 + (rf(a) * 0.95 - r0) * f), p = [uc + Math.cos(a) * r, hc + Math.sin(a) * r * ky]; if (prev) seg(prev, p); prev = p; if (s % 3 === 0) DEW.push(P(p[0], sag(p[0], p[1]))); } }
  { const r1 = R * 0.12; let prev = null; for (let s = 0; s <= 5 * NR; s++) { const a = s / NR * TAU, r = r1 * (0.25 + 0.75 * s / (5 * NR)), p = [uc + Math.cos(a) * r, hc + Math.sin(a) * r * ky]; if (prev) seg(prev, p); prev = p; } }/* the hub */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lm = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); lm.frustumCulled = false; scene.add(lm);
  const lm2 = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8ab0ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); lm2.position.y = 0.012; lm2.frustumCulled = false; scene.add(lm2);/* a faint second strand: the silk reads thicker */
  K.light(uc, hc, vw - 3, 0xb0c8ff, 4, 24); K.light(uc, 3, vw - 6, 0x8aa8ff, 2, 14);
  const sp = makeSpider(); sp.g.scale.setScalar(1.7); scene.add(sp.g);
  const ue = new V3(F.fz, 0, -F.fx), nrm = new V3(-F.fx, 0, -F.fz);/* the web's own +u, and its face toward Miko's spot */
  K.flush(); return { F: K.F, P, sag, uc, hc, R, ky, rf, RAD, DEW, sp, ue, nrm, s: { r: R * 0.5, a: RAD[3], tr: R * 0.7, ta: RAD[11], phase: 'out', wait: 0, gait: 0, fwd: new V3(1, 0, 0) } }; },
  (st, dt, t, d) => { const s = st.s, sp = st.sp;
    // twinkling dew
    if (d < 240) for (let i = 0; i < st.DEW.length; i += 2) { const p = st.DEW[i], tw = 0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.7); if (tw > 0.35) glowP.push(p[0], p[1], p[2], 0.12 + 0.12 * tw, 0.75, 0.88, 1, 0.55 * tw); }
    // the spider: out along a thread, pause, back to the hub, round to another radius, out again
    const speed = 0.9; let moving = true;
    if (s.wait > 0) { s.wait -= dt; moving = false; }
    else if (s.phase === 'in') { s.r -= speed * dt; if (s.r <= st.R * 0.14) { s.r = st.R * 0.14; s.phase = 'turn'; } }
    else if (s.phase === 'turn') { let da = s.ta - s.a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const step = speed * dt / s.r; if (Math.abs(da) <= step) { s.a = s.ta; s.phase = 'out'; } else s.a += Math.sign(da) * step; }
    else if (s.phase === 'out') { s.r += speed * dt; if (s.r >= s.tr) { s.r = s.tr; s.phase = 'in'; s.wait = 2 + rnd() * 5; s.ta = st.RAD[Math.floor(rnd() * st.RAD.length)]; s.tr = st.rf(s.ta) * (0.35 + rnd() * 0.55); } }
    const u = st.uc + Math.cos(s.a) * s.r, h = st.hc + Math.sin(s.a) * s.r * st.ky, p = st.P(u, st.sag(u, h));
    const dirU = s.phase === 'turn' ? -Math.sin(s.a) * Math.sign((((s.ta - s.a) % TAU) + TAU + PI) % TAU - PI || 1) : Math.cos(s.a) * (s.phase === 'in' ? -1 : 1), dirH = s.phase === 'turn' ? Math.cos(s.a) * Math.sign((((s.ta - s.a) % TAU) + TAU + PI) % TAU - PI || 1) : Math.sin(s.a) * (s.phase === 'in' ? -1 : 1);
    const fw = _v.copy(st.ue).multiplyScalar(dirU).add(_p.set(0, dirH * st.ky, 0)).normalize(); s.fwd.lerp(fw, Math.min(1, dt * 6)).normalize();
    const up = st.nrm, x = new V3().crossVectors(up, s.fwd).normalize(), z = new V3().crossVectors(x, up); sp.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z));
    sp.g.position.set(p[0] + up.x * 0.08, p[1], p[2] + up.z * 0.08); if (moving) s.gait += dt * 9;
    for (const L of sp.legs) { const ph = s.gait + (((L.k + (L.sd > 0 ? 0 : 1)) % 2) ? PI : 0); L.hip.rotation.y = L.base + (moving ? Math.sin(ph) * 0.26 : Math.sin(t * 3 + L.k) * 0.03); L.femur.rotation.x = moving ? Math.max(0, Math.cos(ph)) * 0.3 * -L.sd : 0; }/* (each side's legs on its own side, fanning front to back) */
    sp.g.children[0].scale.y = 0.26 + Math.sin(t * 2) * 0.008; });

// ================================================================ ♡ · Truffle the piglet asleep in her basket on the corner of Rue des Récollets (the crack she slept in is walled up)
/* little effects: smoke puffs, hearts */
const smokeP = new PSys(700, glowTex, false, 7), GFX = { parts: [] };
function smokeBurst(x, y, z, n = 60, col = [0.55, 0.45, 0.7]) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = 0.6 + rnd() * 2.2; GFX.parts.push({ x, y: y + rnd() * 0.6, z, vx: Math.cos(a) * s, vy: 0.4 + rnd() * 1.2, vz: Math.sin(a) * s, life: 1.4 + rnd() * 1.4, l0: 2.8, s0: 0.5 + rnd() * 0.5, c: col, smoke: true }); } }
function heartBurst(x, y, z, n = 14) { const R = Math.random; for (let i = 0; i < n; i++) { const a = R() * TAU, s = 0.25 + R() * 0.5; GFX.parts.push({ x, y: y + R() * 0.15, z, vx: Math.cos(a) * s, vy: 0.7 + R() * 0.8, vz: Math.sin(a) * s, life: 1.1 + R(), l0: 2.1, s0: 0.1 + R() * 0.07, c: [[1, 0.45, 0.65], [1, 0.72, 0.82], [1, 0.86, 0.62]][i % 3], g: 0.25 }); } }
function updateFX(dt) {
  for (let i = GFX.parts.length - 1; i >= 0; i--) { const p = GFX.parts[i]; p.life -= dt; if (p.life <= 0) { GFX.parts.splice(i, 1); continue; } const dr = Math.exp(-dt * (p.smoke ? 1.8 : 0.9)); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = p.life / p.l0;
    if (p.smoke) smokeP.push(p.x, p.y, p.z, p.s0 * (1 + (1 - f) * 3), p.c[0], p.c[1], p.c[2], Math.min(1, f * 1.5) * 0.55); else glowP.push(p.x, p.y, p.z, p.s0 * (0.5 + f), p.c[0], p.c[1], p.c[2], Math.min(1, f * 1.4)); } }

/* Truffle, the piglet: asleep in her basket until Miko wakes her, then she trots after him everywhere (in his footsteps, so never through a wall) */
export const PET = { get: () => PIG };
const PIG = { adopted: false, mode: 'sleep', g: null, bed: null, sign: null, trail: [], pos: new V3(), yaw: 0, gait: 0, spd: 0, t: 0, oinkT: 9, hop: 0, idle: 0, look: 0 };
try { PIG.adopted = localStorage.getItem('miko.piggy') === '1'; } catch (e) {}
if (PIG.adopted) PIG.mode = 'follow';
export function resetPet() { PIG.adopted = false; PIG.trail.length = 0; PIG.mode = 'sleep'; if (PIG.sign) PIG.sign.visible = true; if (PIG.g && !PIG.bed) PIG.g.visible = false; }
function pigMesh() { const g = new THREE.Group(), rig = new THREE.Group(), body = new THREE.Group(); g.add(rig); rig.add(body); rig.scale.setScalar(0.78); g.rotation.order = 'YXZ';
  const L = (c, e = 0x2a1018) => new THREE.MeshLambertMaterial({ color: c, emissive: e }), pink = L(0xffb0c2), deep = L(0xf386a0), dark = L(0x2a1a20, 0), blush = L(0xff7f9c), hoof = L(0xb87888), bowM = L(0xff4f78), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const S2 = new THREE.SphereGeometry(1, 20, 14), CY = new THREE.CylinderGeometry(1, 1, 1, 16), CN = new THREE.ConeGeometry(1, 1, 10);
  const add = (p, geo, m, x, y, z, sx, sy, sz) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); p.add(me); return me; };
  add(body, S2, pink, 0, 0.2, -0.02, 0.15, 0.135, 0.18);/* a round little bean of a body */
  const head = new THREE.Group(); head.position.set(0, 0.31, 0.15); body.add(head);
  add(head, S2, pink, 0, 0, 0, 0.145, 0.135, 0.13);/* and a big head, as a baby's is */
  add(head, CY.clone().rotateX(PI / 2), deep, 0, -0.035, 0.125, 0.058, 0.045, 0.04);/* the snout */
  for (const sd of [-1, 1]) add(head, S2, dark, sd * 0.02, -0.035, 0.146, 0.01, 0.015, 0.004);
  const eyes = []; for (const sd of [-1, 1]) { const e = add(head, S2, dark, sd * 0.058, 0.025, 0.108, 0.024, 0.029, 0.014); add(e, S2, white, -0.32, 0.38, 0.75, 0.38, 0.34, 0.3); add(e, S2, white, 0.3, -0.35, 0.8, 0.16, 0.15, 0.2); eyes.push(e); }/* (two glints in each) */
  for (const sd of [-1, 1]) add(head, S2, blush, sd * 0.098, -0.035, 0.078, 0.03, 0.017, 0.012);
  const ears = []; for (const sd of [-1, 1]) { const ear = new THREE.Group(); ear.position.set(sd * 0.075, 0.095, 0.0); ear.rotation.set(0.7, 0, -sd * 0.55); head.add(ear); add(ear, S2, pink, 0, 0.045, 0, 0.042, 0.062, 0.014); add(ear, S2, deep, 0, 0.042, 0.007, 0.028, 0.045, 0.008); ears.push(ear); }/* soft, folded forward */
  { const bow = new THREE.Group(); bow.position.set(-0.04, 0.125, 0.06); bow.rotation.set(0.25, 0, 0.45); head.add(bow); for (const sd of [-1, 1]) { const c = add(bow, CN, bowM, sd * 0.022, 0, 0, 0.02, 0.04, 0.014); c.rotation.z = sd * PI / 2; } add(bow, S2, bowM, 0, 0, 0, 0.012, 0.012, 0.012); }/* a little pink bow */
  const legs = []; for (const [x, z] of [[-0.075, 0.08], [0.075, 0.08], [-0.075, -0.1], [0.075, -0.1]]) { const lg = new THREE.Group(); lg.position.set(x, 0.12, z); body.add(lg); add(lg, CY.clone().translate(0, -0.5, 0), pink, 0, 0, 0, 0.038, 0.1, 0.038); add(lg, CY.clone().translate(0, -0.5, 0), hoof, 0, -0.1, 0, 0.036, 0.022, 0.036); legs.push(lg); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 14, PI * 1.7), pink); tail.position.set(0, 0.25, -0.2); tail.rotation.y = PI / 2; body.add(tail);/* the curly tail */
  const wings = []; { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.12, 0.1, 0.2, 0.02); sh.quadraticCurveTo(0.15, -0.01, 0.13, -0.04); sh.quadraticCurveTo(0.08, -0.03, 0.06, -0.06); sh.quadraticCurveTo(0.03, -0.03, 0, 0);
    const wg = new THREE.ShapeGeometry(sh), wm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, emissive: 0x403838 });
    for (const sd of [-1, 1]) { const w = new THREE.Mesh(wg, wm); w.position.set(sd * 0.08, 0.32, 0.0); w.scale.set(sd, 1, 1); w.visible = false; body.add(w); wings.push(w); } }/* (for when pigs fly) */
  const zs = []; { const tx = cvTex(64, 64, (c, w, h) => { c.fillStyle = '#fff6fa'; c.font = '700 48px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('z', w / 2, h / 2); });
    for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); s.scale.setScalar(0.1); g.add(s); zs.push(s); } }/* the zzz over her while she sleeps */
  g.userData = { body, head, eyes, ears, legs, tail, wings, zs }; return g; }
/* a little oink: a real farm pig's grunt (audio/free/sfx, erdie, CC BY 3.0) when this copy has it, or made on the spot: a quick nasal saw, pitched down */
function oink(x, z, n = 2) { const c = AU.ctx; if (!c || !AU.sfx || !AU.on) return; const d = Math.hypot(x - dog.pos.x, z - dog.pos.z); if (d > 25) return; const vol = 0.2 / (1 + d * 0.3), t0 = c.currentTime + 0.02, p = 1 + (Math.random() - 0.5) * 0.15;
  if (recBuf('oink')) { for (let i = 0; i < Math.min(n, 2); i++) { const s = c.createBufferSource(), gn = c.createGain(); s.buffer = recBuf('oink'); s.playbackRate.value = p * (1 + (Math.random() - 0.5) * 0.08); gn.gain.value = vol * 1.1; s.connect(gn); gn.connect(AU.sfx); s.start(t0 + i * 0.42); } return; }
  for (let i = 0; i < n; i++) { const t = t0 + i * 0.16, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), gn = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(240 * p, t); o.frequency.exponentialRampToValueAtTime(150 * p, t + 0.11); o2.frequency.setValueAtTime(121 * p, t); o2.frequency.exponentialRampToValueAtTime(76 * p, t + 0.11);
    f.type = 'bandpass'; f.frequency.value = 1050; f.Q.value = 3; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.012); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); o.connect(f); o2.connect(f); f.connect(gn); gn.connect(AU.sfx); o.start(t); o2.start(t); o.stop(t + 0.15); o2.stop(t + 0.15); } }
let petEl = null;
function petCard() { if (!petEl) { petEl = document.createElement('div'); petEl.id = 'petcard'; petEl.innerHTML = '<div><div class="k">New friend</div><div class="n">Truffle</div></div>'; document.body.appendChild(petEl);
    const c = document.createElement('style'); c.textContent = `#petcard{position:fixed;left:50%;bottom:16vh;transform:translate(-50%,30px);opacity:0;display:flex;align-items:center;gap:16px;padding:12px 24px 12px 14px;background:var(--mk-bg,rgba(20,14,18,.92));border:1px solid rgba(255,150,180,.55);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.5),0 0 24px rgba(255,120,160,.18);z-index:41;transition:opacity .6s,transform .6s cubic-bezier(.2,1.3,.35,1);pointer-events:none;color:#fbeef0;font-family:'Cormorant Garamond',Georgia,serif;max-width:min(560px,90vw)}
#petcard.on{opacity:1;transform:translate(-50%,0)}#petcard .seal{width:58px;height:58px;border-radius:50%;background:#ffd6e0;font:34px serif;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 3px rgba(255,255,255,.5)}#petcard .k{font-family:'VT323',monospace;letter-spacing:.3em;font-size:15px;color:#ff9ab8}#petcard .n{font-size:27px;font-style:italic;line-height:1.05}#petcard .d{font-size:16px;opacity:.75}`; document.head.appendChild(c); }
  petEl.classList.remove('on'); void petEl.offsetWidth; petEl.classList.add('on'); clearTimeout(petEl._t); petEl._t = setTimeout(() => petEl.classList.remove('on'), 8000); }
const petPr = document.createElement('div'); petPr.className = 'mk-prompt'; petPr.style.opacity = 0; document.body.appendChild(petPr);
function adoptPig() { if (PIG.mode !== 'sleep' || !PIG.bed) return; PIG.mode = 'wake'; PIG.t = 0; PIG.adopted = true; try { localStorage.setItem('miko.piggy', '1'); } catch (e) {} petPr.style.opacity = 0;
  oink(PIG.bed.x, PIG.bed.z, 3); heartBurst(PIG.bed.x, PIG.bed.y + 0.4, PIG.bed.z, 22); petCard(); try { say(PIG.bed.x, PIG.bed.y + 0.8, PIG.bed.z, 'oink'); } catch (e) {}
  import('./progress.js').then(P => { P.STATS.pet = 'Truffle'; P.saveProgress(); }).catch(() => {}); }
function nuzzlePig() { PIG.hop = 0.55; PIG.idle = 0; oink(PIG.pos.x, PIG.pos.z, 2); heartBurst(PIG.pos.x, PIG.pos.y + 0.45, PIG.pos.z, 10); }
function snapPig() { const fx = Math.sin(dog.yaw), fz = Math.cos(dog.yaw); PIG.pos.set(dog.pos.x - fx * 1.0, dog.pos.y, dog.pos.z - fz * 1.0); PIG.yaw = dog.yaw; PIG.trail.length = 0; PIG.trail.push({ x: PIG.pos.x, y: PIG.pos.y, z: PIG.pos.z }, { x: dog.pos.x, y: dog.pos.y, z: dog.pos.z }); }
const GAP = 1.15;
function legPose(U, k, sw, t) { U.legs.forEach((lg, i) => { lg.rotation.x = sw * Math.sin(k + ((i === 0 || i === 3) ? 0 : PI)); }); }
function updatePet(dt, t) {
  if (!PIG.g) { if (PIG.mode !== 'follow' && !PIG.bed) return; PIG.g = pigMesh(); scene.add(PIG.g); if (PIG.mode === 'follow') snapPig(); }
  const g = PIG.g, U = g.userData, dp = dog.pos; PIG.t += dt; g.visible = true;
  for (const s of U.zs) s.visible = false; for (const w of U.wings) w.visible = false;
  if (PIG.mode === 'sleep') { const B = PIG.bed; if (!B) { g.visible = false; return; } if (Math.hypot(B.x - camera.position.x, B.z - camera.position.z) > 160) { g.visible = false; return; }
    g.position.set(B.x, B.y, B.z); g.rotation.set(0, B.yaw, 0); const br = Math.sin(t * 1.6); U.body.position.y = -0.065; U.body.scale.set(1 + br * 0.025, 1 + br * 0.03, 1); U.head.rotation.set(0.32, 0.25, 0.12);
    for (const e of U.eyes) e.scale.y = 0.004; U.legs.forEach((lg, i) => { lg.rotation.x = i < 2 ? -1.35 : 1.35; }); for (const e of U.ears) e.rotation.x = 1.1; U.tail.rotation.z = 0;
    U.zs.forEach((s, i) => { const k = ((t * 0.35 + i / 3) % 1); s.visible = true; s.position.set(0.05 + k * 0.12 + Math.sin(k * 6) * 0.03, 0.34 + k * 0.45, 0.16); s.scale.setScalar(0.05 + k * 0.08); s.material.opacity = Math.sin(k * PI) * 0.9; });
    const near = !S.indoor && !S.fly && !PF.on && Math.hypot(dp.x - B.x, dp.z - B.z) < 2.2; if (petPr._w !== 1) { petPr._w = 1; petPr.innerHTML = '<b>X</b> wake the piglet'; } petPr.style.opacity = near ? 0.92 : 0; return; }
  for (const e of U.eyes) { const bl = (t % 4.2) > 4.05 ? 0.1 : 1; e.scale.y = 0.029 * bl; }
  U.body.scale.set(1, 1, 1);
  if (PIG.mode === 'wake') { const B = PIG.bed, k = PIG.t; const fx = Math.sin(B.out), fz = Math.cos(B.out);
    if (k < 0.7) { g.position.set(B.x, B.y, B.z); U.body.position.y = lerp(-0.065, 0.02, k / 0.7); U.head.rotation.set(-0.3 * Math.sin(k / 0.7 * PI), 0, 0); legPose(U, 0, 0, t); U.tail.rotation.z = Math.sin(t * 20) * 0.5; }/* up, a stretch, a wiggle */
    else { const h = Math.min(1, (k - 0.7) / 0.6); g.position.set(B.x + fx * 0.75 * h, lerp(B.y, B.gy, h) + Math.sin(h * PI) * 0.35, B.z + fz * 0.75 * h); g.rotation.y = B.out; U.body.position.y = 0; U.head.rotation.set(0, 0, 0); legPose(U, 0, 0, t); U.legs.forEach((lg, i) => { lg.rotation.x = (i < 2 ? -0.6 : 0.6) * Math.sin(h * PI); });
      if (h >= 1) { PIG.mode = 'follow'; PIG.pos.copy(g.position); PIG.yaw = B.out; PIG.trail.length = 0; PIG.trail.push({ x: PIG.pos.x, y: PIG.pos.y, z: PIG.pos.z }); if (PIG.sign) PIG.sign.visible = false; } }
    return; }
  // following: GAP metres back along the path Miko took
  const T = PIG.trail, last = T[T.length - 1];
  if (!last || Math.hypot(dp.x - last.x, dp.z - last.z) > 0.1 || Math.abs(dp.y - last.y) > 0.15) { T.push({ x: dp.x, y: dp.y, z: dp.z }); if (T.length > 400) T.shift(); }
  if (Math.hypot(dp.x - PIG.pos.x, dp.z - PIG.pos.z) > 14 || Math.abs(dp.y - PIG.pos.y) > 6) snapPig();/* (a metro ride, a teleport, home and back: she's just there) */
  let acc = 0, tx = dp.x, ty = dp.y, tz = dp.z;
  for (let i = T.length - 1; i > 0; i--) { const a = T[i], b = T[i - 1], l = Math.hypot(a.x - b.x, a.z - b.z) || 1e-4; if (acc + l >= GAP) { const f = (GAP - acc) / l; tx = lerp(a.x, b.x, f); ty = lerp(a.y, b.y, f); tz = lerp(a.z, b.z, f); break; } acc += l; tx = b.x; ty = b.y; tz = b.z; }
  const dx = tx - PIG.pos.x, dz = tz - PIG.pos.z, dd = Math.hypot(dx, dz), mv = Math.min(dd, Math.max(0, dd - 0.03) * Math.min(1, dt * 7), 13 * dt);
  if (dd > 1e-4) { PIG.pos.x += dx / dd * mv; PIG.pos.z += dz / dd * mv; } PIG.pos.y = damp(PIG.pos.y, ty, 14, dt);
  PIG.spd = damp(PIG.spd, mv / Math.max(dt, 1e-3), 10, dt); const moving = PIG.spd > 0.25;
  const want = moving ? Math.atan2(dx, dz) : Math.atan2(dp.x - PIG.pos.x, dp.z - PIG.pos.z); PIG.yaw += Math.atan2(Math.sin(want - PIG.yaw), Math.cos(want - PIG.yaw)) * Math.min(1, dt * (moving ? 10 : 3));
  const flying = !!S.fly && PIG.pos.y - dp.y > -0.5 && !dog.grounded;
  PIG.gait += dt * (4 + Math.min(PIG.spd, 9) * 2.2); const sw = moving && !flying ? Math.min(0.75, PIG.spd * 0.28) : 0;
  if (AEV.bark && Math.hypot(dp.x - PIG.pos.x, dp.z - PIG.pos.z) < 8) { PIG.hop = Math.max(PIG.hop, 0.45); if (Math.random() < 0.6) oink(PIG.pos.x, PIG.pos.z, 1); }/* she answers a bark */
  PIG.hop = Math.max(0, PIG.hop - dt); const hy = PIG.hop > 0 ? Math.sin((1 - PIG.hop / 0.55) * PI) * 0.22 : 0;
  g.position.set(PIG.pos.x, PIG.pos.y + hy, PIG.pos.z); g.rotation.set(flying ? -0.25 : 0, PIG.yaw, 0);
  U.body.position.y = sw ? Math.abs(Math.sin(PIG.gait)) * 0.03 : 0; legPose(U, PIG.gait, sw, t);
  if (flying) { U.legs.forEach((lg, i) => { lg.rotation.x = i < 2 ? -0.9 : 0.9; }); U.wings.forEach((w, i) => { w.visible = true; w.rotation.set(0, (i ? -1 : 1) * 0.3, (i ? -1 : 1) * Math.sin(t * 22) * 0.7); }); }
  for (const [i, e] of U.ears.entries()) e.rotation.x = 0.7 + (sw ? Math.sin(PIG.gait * 2 + i) * 0.22 : flying ? Math.sin(t * 22) * 0.5 : 0);
  U.tail.rotation.z = Math.sin(t * (moving || PIG.hop > 0 ? 16 : 3)) * (moving || PIG.hop > 0 ? 0.5 : 0.15);
  if (!moving) { PIG.idle += dt; const sn = PIG.idle > 3 ? Math.max(0, Math.sin(t * 0.7)) : 0; U.head.rotation.set(0.35 * sn + Math.sin(t * 9) * 0.03 * sn, Math.sin(t * 0.5) * 0.35 * (1 - sn), 0); }/* idle: looks round, then noses the ground */
  else { PIG.idle = 0; U.head.rotation.set(Math.sin(PIG.gait * 2) * 0.05, 0, 0); }
  PIG.oinkT -= dt; if (PIG.oinkT <= 0) { PIG.oinkT = 14 + Math.random() * 26; oink(PIG.pos.x, PIG.pos.z, 1 + (Math.random() < 0.5)); }
  const near = !S.indoor && !S.fly && !PF.on && !RESP.on && !PF.cand && Math.hypot(dp.x - PIG.pos.x, dp.z - PIG.pos.z) < 1.4 && dog.speed < 1; if (petPr._w !== 2) { petPr._w = 2; petPr.innerHTML = '<b>X</b> nuzzle Truffle'; } petPr.style.opacity = near ? 0.92 : 0; }

/* a floating thought bubble: a puffy white cloud with its words on the front and a trail of little puffs, turning to face you, bobbing */
const BUB_M = new THREE.MeshLambertMaterial({ color: 0xfffaf4, emissive: 0x3a3434 }), BUB_G = new THREE.SphereGeometry(1, 18, 12);
function bubble3d(lines, w, h, tail = true) { const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const puff = (x, y, r, z = 0) => { const m = new THREE.Mesh(BUB_G, BUB_M); m.position.set(x, y, z); m.scale.set(r, r, r * 0.5); body.add(m); };
  puff(0, 0, 1, 0); body.children[0].scale.set(w / 2, h / 2, Math.min(w, h) * 0.22);
  const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3, r = Math.min(w, h) * (0.24 + (i % 3) * 0.04); puff(Math.cos(a) * (w / 2 - r * 0.45), Math.sin(a) * (h / 2 - r * 0.45), r, -0.01); }
  if (tail) [[-0.18, 0.13], [-0.27, 0.085], [-0.33, 0.055]].forEach(([x, r], i) => puff(x * w, -h / 2 - 0.06 - i * 0.12, r * Math.min(w, h)));
  const tx = cvTex(512, Math.round(512 * h / w), (c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; const lh = H / (lines.length + 0.6); lines.forEach((l, i) => { c.fillStyle = l.c || '#3a3238'; c.font = l.f; c.fillText(l.t, W / 2, lh * (i + 0.8)); }); });
  const tm = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, h * 0.86), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); tm.position.z = Math.min(w, h) * 0.23 + 0.01; body.add(tm);
  g.userData.ph = Math.random() * 6; return g; }
/* (2026-12-12, the owner: "please remove and cover the pig alley and block it off. i dont want that there.") The crack is walled up now
   (world.js SHUT_WAYS: its ground closed, a collider across its mouth, the wall drawn by shutWall below). Truffle's basket is out on the
   wide corner of Rue des Récollets at Sainte-Hélène, against the wall by the kerb's rounded corner, in the open */
ev('ninja', -182.0, 360.0, 20, 220, K => {
  const { F } = K, bubbles = [], cand = [], toF = (x, z) => { const dx = x - F.x, dz = z - F.z; return [dx * F.fz - dz * F.fx, dx * F.fx + dz * F.fz]; };
  // the basket against the corner building's Récollets face, 2.5 m from the corner: its foot on the wall line, local +z out to the street
  const WX = -156.5, WZ = 356.6, NX = 0.84, NZ = 0.54, [ou, ov] = toF(WX, WZ), yaw = Math.atan2(NX * F.fz - NZ * F.fx, NX * F.fx + NZ * F.fz), gy = heightAt(WX + NX * 0.6, WZ + NZ * 0.6);
  const o = K.OBJ(ou, gy, ov, yaw), at = (x, y, z) => { const [u, v] = o.L(x, z), [wx, wz] = F.W(u, v); return [wx, gy + y, wz]; };
  { const z0 = 0.42, RIM = new THREE.TorusGeometry(1, 0.1, 6, 22).rotateX(PI / 2);
    o.add(K.SB, CYLB, 0, 0, z0, 0.42, 0.2, 0.34, 0xb98a52); for (const y of [0.05, 0.12]) o.add(K.SB, CYLB, 0, y, z0, 0.425, 0.018, 0.345, 0x8a6236); o.add(K.SB, RIM, 0, 0.2, z0, 0.42, 0.34, 0.34, 0xa07440);
    o.add(K.SB, CYLB, 0, 0.1, z0, 0.38, 0.08, 0.3, 0xf2e6d0); o.add(K.SB, BOXB, 0, 0.04, z0 + 0.34, 0.46, 0.17, 0.03, 0xf0a0b4); for (const x of [-0.14, 0.02, 0.16]) o.add(K.SB, BOXB, x, 0.04, z0 + 0.355, 0.025, 0.17, 0.005, 0xfff0f4);/* the cushion, a little pink blanket hung over the rim */
    o.add(K.SB, CYLB, 0.62, 0, 0.32, 0.11, 0.06, 0.11, 0x7aa0c8); for (const [x, z] of [[0.59, 0.3], [0.65, 0.35]]) o.add(K.SB, SPH, x, 0.08, z, 0.04, 0.038, 0.04, 0xd8303a); o.add(K.SB, SPH, 0.74, 0.035, 0.52, 0.04, 0.038, 0.04, 0xd8303a);/* her bowl of apples, one rolled off */
    for (let i = 0; i < 18; i++) { const a = rnd() * TAU, r = 0.38 + rnd() * 0.3; o.add(K.SB, BOXB, Math.cos(a) * r * 0.9, 0.0, z0 + Math.sin(a) * r * 0.6, 0.012, 0.006, 0.16, 0xe8c870, 0, rnd() * PI); }/* straw */
    o.add(K.SB, CYLB, -0.72, 0, 0.26, 0.2, 0.36, 0.2, 0xb8643a); o.add(K.SB, CYLB, -0.72, 0.33, 0.26, 0.22, 0.05, 0.22, 0xa85834); for (let i = 0; i < 9; i++) { const a = i * 0.7 + rnd() * 0.3, l = 0.3 + rnd() * 0.25; o.add(K.SB, SPH, -0.72 + Math.cos(a) * l * 0.7, 0.5 + l * 0.5, 0.26 + Math.sin(a) * l * 0.5, 0.06, 0.05, 0.22, i % 2 ? 0x3f7a3a : 0x4a8a44, rnd() * 0.6, a); }/* a fern in a pot beside it */
    const [u, v] = o.L(-0.25, z0 + 0.15); PIG.sign = bubble3d([{ t: 'shh…', f: 'italic 120px Georgia,serif' }, { t: 'piglet sleeping', f: '70px Georgia,serif', c: '#e86a92' }], 0.66, 0.42); K.place(PIG.sign, u, gy + 1.05, v); bubbles.push([PIG.sign, gy + 1.05]); if (PIG.adopted) PIG.sign.visible = false;/* a thought bubble over the basket */
    const [bx, by, bz] = at(0, 0.17, z0), [ax, , az] = at(1, 0, z0), [qx, , qz] = at(0, 0, z0 + 1); PIG.bed = { x: bx, y: by, z: bz, gy, yaw: Math.atan2(ax - bx, az - bz), out: Math.atan2(qx - bx, qz - bz) };
    const [lu, lv] = o.L(0, 0.9); K.light(lu, gy + 2.1, lv, 0xffc080, 0.55, 4.5); }
  K.flush(); return { bubbles, cand }; },
  (st, dt, t, d) => { if (d > 160) return;
    for (const [b, y] of st.bubbles) { b.rotation.y = Math.atan2(camera.position.x - b.position.x, camera.position.z - b.position.z); b.position.y = y + Math.sin(t * 1.3 + b.userData.ph) * 0.035; } });/* (the bubble faces you and bobs) */

/* a narrow way walled up (world.js SHUT_WAYS): the wall across its mouth carries on the neighbour's front, its own dressed stone where it has
   one (the same material and tint, the same 2 m tile), its face as far out, its top as high, a window at each of its window rows, and at
   the street a carriage gate, shut (a way that wide had one). The ground behind is closed and the collider stands in world.js */
function shutWall(K, w) { const { F } = K, [ax, az] = w.a, [bx, bz] = w.b, L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -w.in[0], nz = -w.in[1], gy = heightAt(F.x + nx * 1.2, F.z + nz * 1.2);
  const meshes = nearCopies([Math.min(ax, bx) - 6, Math.min(az, bz) - 6, Math.max(ax, bx) + 6, Math.max(az, bz) + 6], o => o.visible && o.geometry.attributes.position.count > 60);
  const ray = (s, y) => { const x = ax + tx * s + nx * 2, z = az + tz * s + nz * 2; _rc.set(new V3(x, gy + y, z), new V3(-nx, 0, -nz)); _rc.far = 3.5; const h = _rc.intersectObjects(meshes, false)[0]; return h ? { o: 2 - h.distance, src: h.object.userData.src } : null; };
  /* each neighbour: its face (the median offset out from the line), how high it stands, which rows hold windows (the face broken by more than 3 cm) */
  const side = sd => { const ss = sd < 0 ? [-0.4, -0.9, -1.4] : [L + 0.4, L + 0.9, L + 1.4], f0 = ray(ss[0], 1.6); if (!f0) return null; let top = 0, src = f0.src; for (let y = 1.6; y < 40; y += 0.2) { const h = ray(ss[0], y); if (h && Math.abs(h.o - f0.o) < 0.3) top = y; else if (y - top > 1) break; }
    const rows = []; let r0 = null; for (let y = 0.4; y < top; y += 0.2) { let br = 0; for (const s of ss) { const h = ray(s, y); if (!h || Math.abs(h.o - f0.o) > 0.03) br++; } if (br >= 2 && r0 === null) r0 = y; else if (br < 2 && r0 !== null) { if (y - r0 > 0.9 && y - r0 < 2.8) rows.push([r0, y]); r0 = null; } }
    const cv = AUDIT.coverAt ? AUDIT.coverAt(ax + tx * ss[0], az + tz * ss[0], gy + 2, nx, nz, 0.6) : []; return { o: f0.o, top, rows, src, t: cv.length && cv[0].t }; };
  const t0 = performance.now(), A = side(-1), B = A && A.t ? null : side(1), N = (A && (!B || A.t || !B.t) ? A : B) || { o: 0, top: 2.6, rows: [], src: null, t: null }; if (w.h) N.top = w.h; if (N.top < 2.4) N.top = 2.6;/* (nothing beside it to carry on, or only a low fence: a gated garden wall, 2.6 m) *//* (the dressed one leads: the far one only probed when the near one isn't) */
  const face = (w.o != null ? w.o : N.o) + 0.002, top = N.top, T = AUDIT.tex ? AUDIT.tex() : null;
  const m0 = N.src && N.src.material, wm = m0 && !Array.isArray(m0) && m0.map && m0.isMeshLambertMaterial ? m0 : T ? T.walls.ashl : null, tint = N.t || [0.9, 0.86, 0.78];
  const hw = L / 2 + 0.12, gate = L >= 1.6, gw = Math.min(1.5, L - 0.5), gh = Math.min(3.1, (N.rows[0] ? N.rows[0][1] : 3.2) - 0.1, top - 0.4), ww = Math.min(1.1, L - 0.6), wins = N.rows.filter(r => !gate || r[0] > gh + 0.4);
  const [mu, mv] = (() => { const x = (ax + bx) / 2, z = (az + bz) / 2, dx = x - F.x, dz = z - F.z; return [dx * F.fz - dz * F.fx, dx * F.fx + dz * F.fz]; })();
  const yawL = Math.atan2(nx * F.fz - nz * F.fx, nx * F.fx + nz * F.fz), o = K.OBJ(mu, gy, mv, yawL), lx = [Math.cos(yawL), -Math.sin(yawL)], flipX = (tx * F.fz - tz * F.fx) * lx[0] + (tx * F.fx + tz * F.fz) * lx[1] < 0 ? -1 : 1;
  // the stone: one quad per strip round the openings, uv in metres / 2 as the dressed walls have it, the face's own tint
  if (wm) { const pos = [], uv = [], nor = [], col = [], P = (x, y) => [(ax + bx) / 2 + tx * x + nx * face, gy + y, (az + bz) / 2 + tz * x + nz * face], uo = (ax * 0.37 + az * 0.21) % 2;
    const q = (x0, x1, y0, y1) => { if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return; const c = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y0), P(x1, y1), P(x0, y1)], U = [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]];
      const fl = (tx * nz - tz * nx) > 0;/* (front faces out to the street) */ for (const i of fl ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 3, 5, 4]) { pos.push(...c[i]); uv.push((U[i][0] + hw) / 2 + uo, (gy + U[i][1]) / 2); nor.push(nx, 0, nz); col.push(...tint); } };
    const cuts = []; if (gate) cuts.push([-gw / 2, gw / 2, -0.3, gh]); for (const r of wins) cuts.push([-ww / 2, ww / 2, r[0], r[1]]);
    const ys = [-0.3, top, ...cuts.flatMap(c => [c[2], c[3]])].filter((y, i, a) => a.indexOf(y) === i).sort((p, r) => p - r);
    for (let i = 0; i + 1 < ys.length; i++) { const y0 = ys[i], y1 = ys[i + 1], c = cuts.find(c => c[2] <= y0 && c[3] >= y1); if (c) { q(-hw, c[0], y0, y1); q(c[1], hw, y0, y1); } else q(-hw, hw, y0, y1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingSphere(); scene.add(new THREE.Mesh(g, wm)); }
  else o.add(K.SB, BOXB, 0, -0.3, face - 0.1, L + 0.24, top + 0.3, 0.2, 0xb8ae98);
  const X = x => x * flipX, STN = 0xd8d0bc, CRM = 0xe8e2d4, WOOD = 0x3a2a1e, WOOD2 = 0x4a3628, IRON = 0x16181a, GLS = 0x060708;
  o.add(K.SB, BOXB, 0, -0.3, face - 0.48, L + 0.2, top + 0.25, 0.46, 0x8a8274);/* the wall's thickness behind its face, so from above it is a wall, not a sheet */
  o.add(K.SB, BOXB, 0, top - 0.05, face - 0.42, L + 0.24, 0.12, 0.5, STN);/* its coping */
  if (gate) { const d = 0.24;/* the gate, set back in its stone reveal: two leaves of panelled wood, an iron ring on each, a stone lintel and keystone */
    for (const s of [-1, 1]) { o.add(K.SB, BOXB, s * (gw / 2 + 0.11), 0, face + 0.03, 0.22, gh, 0.07, STN); o.add(K.SB, BOXB, s * (gw / 2 - 0.02), 0, face - d / 2, 0.04, gh, d, STN); }
    o.add(K.SB, BOXB, 0, gh, face + 0.03, gw + 0.44, 0.32, 0.08, STN); o.add(K.SB, BOXB, 0, gh - 0.06, face + 0.06, 0.24, 0.42, 0.06, CRM); o.add(K.SB, BOXB, 0, gh - 0.04, face - d / 2, gw, 0.04, d, STN);
    for (const s of [-1, 1]) { const cx = s * gw / 4; o.add(K.SB, BOXB, cx, 0, face - d, gw / 2 - 0.01, gh - 0.04, 0.06, WOOD); for (const [y0, h] of [[0.25, 0.9], [1.35, Math.max(0.6, gh - 1.65)]]) o.add(K.SB, BOXB, cx, y0, face - d + 0.035, gw / 2 - 0.2, h, 0.02, WOOD2);
      o.add(K.SB, CYLB, X(s * 0.12), 1.15, face - d + 0.06, 0.05, 0.012, 0.05, IRON, PI / 2); }
    o.add(K.SB, BOXB, 0, 0, face - d + 0.035, 0.03, gh - 0.04, 0.02, IRON);/* (where the leaves meet) */
    o.add(K.SB, BOXB, 0, 0, face + 0.02, gw + 0.6, 0.12, 0.2, 0x8a8478); }/* a worn stone sill across the foot of it */
  for (const [y0, y1] of wins) { const h = y1 - y0, d = 0.16;/* each window: dark glass set back, a cream frame, a cross of glazing bars, a sill */
    o.add(K.SB, BOXB, 0, y0, face - d, ww, h, 0.03, GLS); for (const s of [-1, 1]) { o.add(K.SB, BOXB, s * (ww / 2 + 0.06), y0 - 0.04, face + 0.02, 0.12, h + 0.1, 0.06, CRM); o.add(K.SB, BOXB, s * (ww / 2 - 0.015), y0, face - d / 2, 0.03, h, d, STN); }
    o.add(K.SB, BOXB, 0, y1, face + 0.02, ww + 0.26, 0.12, 0.07, CRM); o.add(K.SB, BOXB, 0, y0 - 0.1, face + 0.04, ww + 0.3, 0.08, 0.16, CRM); o.add(K.SB, BOXB, 0, y0 + h * 0.6, face - d + 0.03, ww, 0.035, 0.03, CRM); o.add(K.SB, BOXB, 0, y0, face - d + 0.03, 0.035, h, 0.03, CRM); }
  K.flush(); console.info('[events] walled up', w.why, { w: +L.toFixed(2), top: +top.toFixed(1), rows: wins.map(r => r.map(y => +y.toFixed(1))), gate, dressed: !!N.t, ms: Math.round(performance.now() - t0) }); return {}; }
SHUT_WAYS.forEach((w, i) => { const x = (w.a[0] + w.b[0]) / 2, z = (w.a[1] + w.b[1]) / 2, nx = w.a[1] - w.b[1], nz = w.b[0] - w.a[0]; ev('shut' + i, x, z, 180 - Math.atan2(nx, nz) * 180 / PI, 160, K => shutWall(K, w)); });

// ================================================================ 🏮 · Rue Saint-Vincent at Saint-Paul: red lanterns across the lane, and people out enjoying it
ev('stvincent', 296.0, -256.0, 0, 240, K0 => {
  /* a frame up the lane from the Saint-Paul corner, along its own centre-line */
  const sv = ROADS.find(r => /Saint-Vincent/.test(r.name || '')); if (!sv) return {}; const L = sv.L, end0 = Math.hypot(sv.pts[0][0] - 296, sv.pts[0][1] + 256) < Math.hypot(sv.pts[sv.pts.length - 1][0] - 296, sv.pts[sv.pts.length - 1][1] + 256);
  const at = s2 => { let d = end0 ? s2 : L - s2; for (const g of sv.seg) { if (d <= g.l) return { x: g.ax + g.tx * d, z: g.az + g.tz * d, tx: end0 ? g.tx : -g.tx, tz: end0 ? g.tz : -g.tz }; d -= g.l; } const g = sv.seg[sv.seg.length - 1]; return { x: g.bx, z: g.bz, tx: end0 ? g.tx : -g.tx, tz: end0 ? g.tz : -g.tz }; };
  const K = K0, lan = [], halfW = (sv.w || 6.5) / 2;
  const sideAt = (c, sd) => { const nx = c.tz * sd, nz = -c.tx * sd; for (let t = 0.5; t < 10; t += 0.25) { const x = c.x + nx * t, z = c.z + nz * t; if (maskAt(x, z) === M.BLD) return t; } return null; };/* (sd: +1 to the left of the walk up the lane) */
  /* from the Saint-Paul corner up to Rue Sainte-Thérèse, no further */
  let sMax = Math.min(L - 2, 70); { const st2 = ROADS.filter(r => /Th[ée]r[èe]se/.test(r.name || '')); let bd = 1e9; for (let s3 = 0; s3 < L; s3 += 1) { const c = at(s3); for (const r of st2) for (const g of r.seg) { const px = c.x - g.ax, pz = c.z - g.az, t = clamp(px * g.tx + pz * g.tz, 0, g.l), dd = Math.hypot(px - g.tx * t, pz - g.tz * t); if (dd < bd) { bd = dd; sMax = s3 - 3; } } } }
  const wire = (x0, y0, z0, x1, y1, z1) => { _v.set(x1 - x0, y1 - y0, z1 - z0); const Lw = _v.length(); _v.normalize(); _q.setFromUnitVectors(_up, _v); K.SB.add(CYL6, new THREE.Matrix4().compose(_p.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), _q, _s.set(0.009, Lw, 0.009)), 0x141414); };
  for (let s2 = 3; s2 < sMax; s2 += 3.4) { const c = at(s2); let l = sideAt(c, 1), r = sideAt(c, -1); if (l === null || l > 8) l = halfW + 1.8; if (r === null || r > 8) r = halfW + 1.8; const y0 = heightAt(c.x, c.z) + 5.0, n = 9;
    { let px = null; for (let i = 0; i <= 18; i++) { const f = i / 18, A2 = [c.x + c.tz * (l - 0.05), c.z - c.tx * (l - 0.05)], B2 = [c.x - c.tz * (r - 0.05), c.z + c.tx * (r - 0.05)], q = [lerp(A2[0], B2[0], f), y0 - Math.sin(f * PI) * 0.8, lerp(A2[1], B2[1], f)]; if (px) wire(px[0], px[1], px[2], q[0], q[1], q[2]); px = q; } K.SB.add(BOXB, mat(c.x + c.tz * (l - 0.03), y0 - 0.06, c.z - c.tx * (l - 0.03), 0, 0, 0, 0.08, 0.12, 0.08), 0x2a2a2e); K.SB.add(BOXB, mat(c.x - c.tz * (r - 0.03), y0 - 0.06, c.z + c.tx * (r - 0.03), 0, 0, 0, 0.08, 0.12, 0.08), 0x2a2a2e); }/* the wire, with a little bracket on each wall */
    const A = [c.x + c.tz * (l - 0.05), c.z - c.tx * (l - 0.05)], B = [c.x - c.tz * (r - 0.05), c.z + c.tx * (r - 0.05)];/* (the same line as the wire) */
    for (let i = 1; i < n; i++) { const f = i / n, x = lerp(A[0], B[0], f), z = lerp(A[1], B[1], f), y = y0 - Math.sin(f * PI) * 0.8; if (i % 2) { wire(x, y, z, x, y - 0.09, z);/* the cord it hangs from */ K.GB.add(SPH, mat(x, y - 0.32, z, 0, 0, 0, 0.2, 0.26, 0.2), 0xff3a22, 1.0);/* paper lit from inside */ K.SB.add(CYLB, mat(x, y - 0.6, z, 0, 0, 0, 0.12, 0.05, 0.12), 0x2a1a10); K.SB.add(CYLB, mat(x, y - 0.1, z, 0, 0, 0, 0.12, 0.05, 0.12), 0x2a1a10); K.SB.add(CYL6, mat(x, y - 0.78, z, 0, 0, 0, 0.012, 0.16, 0.012), 0xe8b020); lan.push([x, y - 0.32, z]); } }
    if (Math.round(s2 / 3.4) % 2 === 0) addLight(c.x, heightAt(c.x, c.z) + 4.2, c.z, 0xff5a3a, 4.5, 11); }
  // life: people chatting in twos and threes along the sidewalks, a couple of little café tables with people at them
  const Kp = (x, z, ry, pose, o) => { const F2 = frame(x, z, 180 - ry * 180 / PI); kit(F2).person(0, 0, 0, pose, o); };
  const group = [], tables = [];
  for (let s2 = 6; s2 < Math.min(L - 4, 90); s2 += 7.5 + rnd() * 4) { const c = at(s2), sd = rnd() < 0.5 ? 1 : -1, w = sideAt(c, sd); if (w === null) continue; const off = Math.min(w - 0.9, halfW + 0.6), gx = c.x + c.tz * sd * off, gz = c.z - c.tx * sd * off, n = 2 + Math.floor(rnd() * 2); group.push([gx, gz, n]); }
  for (const s2 of [18, 41, 63]) { if (s2 > L - 4) continue; const c = at(s2), sd = s2 % 2 ? 1 : -1, w = sideAt(c, sd); if (w === null) continue; const off = Math.min(w - 1.1, halfW + 0.8); tables.push([c.x + c.tz * sd * off, c.z - c.tx * sd * off, Math.atan2(c.tx, c.tz)]); }
  const PK = kit(frame(296, -256, 0));
  for (const [gx, gz, n] of group) for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(), x = gx + Math.cos(a) * 0.55, z = gz + Math.sin(a) * 0.55, [lu, lv] = (() => { const dx = x - 296, dz = z + 256; return [dx * PK.F.fz - dz * PK.F.fx, dx * PK.F.fx + dz * PK.F.fz]; })(); PK.person(lu, lv, Math.atan2(gx - x, gz - z) - PK.F.yaw, rnd() < 0.2 ? 'clap' : 'stand'); }
  for (const [tx, tz, ry] of tables) { const dx = tx - 296, dz = tz + 256, lu = dx * PK.F.fz - dz * PK.F.fx, lv = dx * PK.F.fx + dz * PK.F.fz, y = heightAt(tx, tz); PK.put(PK.SB, CYLB, lu, y, lv, 0.04, 0.72, 0.04, 0x2a2a2e); PK.put(PK.SB, CYLB, lu, y + 0.72, lv, 0.35, 0.03, 0.35, 0x8a6a48); PK.put(PK.GB, SPH, lu, y + 0.8, lv, 0.04, 0.05, 0.04, 0xffc070, 0, 0, 0, 1.4);
    for (const sd2 of [-1, 1]) { const pu = lu + Math.cos(ry) * sd2 * 0.62, pv = lv - Math.sin(ry) * sd2 * 0.62, a = Math.atan2(lu - pu, lv - pv), ca = Math.cos(a), sa = Math.sin(a); PK.put(PK.SB, BOXB, pu, y + 0.42, pv, 0.42, 0.04, 0.42, 0x3a3a3e, 0, a);
      /* a whole bistro chair, as on the plaza (a bare seat slab read as the sitter floating): four legs and a back away from the table */
      PK.put(PK.SB, BOXB, pu - sa * 0.2, y + 0.44, pv - ca * 0.2, 0.42, 0.44, 0.03, 0x3a3a3e, 0, a); for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) PK.put(PK.SB, CYLB, pu + ca * dx + sa * dz, y, pv - sa * dx + ca * dz, 0.015, 0.42, 0.015, 0x3a3a3e);
      PK.person(pu, pv, a, 'chair', { y }); } }
  PK.flush(); K.flush(); void Kp; return { lan }; },
  (st, dt, t, d) => { if (d < 200 && st.lan) for (let i = 0; i < st.lan.length; i++) { const l = st.lan[i], f = 0.85 + 0.15 * Math.sin(t * 2.2 + i); glowP.push(l[0], l[1], l[2], 1.7, 1, 0.2, 0.1, 0.6 * f); glowP.push(l[0], l[1], l[2], 0.5, 1, 0.55, 0.3, 0.95 * f); } });

// ================================================================ ♫ · the Beatles' rooftop concert, on the roof at Notre-Dame and Sainte-Hélène
/* from the user's photos of 30 January 1969: planks laid over the roof, amps and cables everywhere, Ringo in his red mac at the
   kit, Paul in a dark suit with the Höfner (left-handed), John in the brown fur coat, George in black fur and green trousers,
   Billy Preston at the electric piano, a few friends and a film crew watching; a pipe railing along the roof edge */
function drumKit(o) { const b = new Batch({ single: true }); const W2 = 0xf4f2ec, WOOD = 0x8a5a2a, CR = 0xc8ccd2, BR = 0xc9a24a;
  b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.38, 20).rotateX(PI / 2), mat(0, 0.3, -0.58, 0, 0, 0), WOOD); b.add(new THREE.CylinderGeometry(0.27, 0.27, 0.01, 20).rotateX(PI / 2), mat(0, 0.3, -0.78), W2);/* the kick: wood shell, white head */
  b.add(CYLB, mat(0.33, 0.56, -0.36, 0, 0, 0, 0.17, 0.14, 0.17), CR); b.add(CYLB, mat(0.33, 0.7, -0.36, 0, 0, 0, 0.17, 0.01, 0.17), W2);/* the snare */
  for (const [x, z, r] of [[-0.12, -0.55, 0.13], [0.16, -0.56, 0.14]]) { b.add(CYLB, mat(x, 0.66, z, -0.25, 0, 0, r, 0.18, r), WOOD); b.add(CYLB, mat(x, 0.84, z - 0.04, -0.25, 0, 0, r, 0.01, r), W2); }/* rack toms */
  b.add(CYLB, mat(0.55, 0, -0.18, 0, 0, 0, 0.2, 0.5, 0.2), WOOD); b.add(CYLB, mat(0.55, 0.5, -0.18, 0, 0, 0, 0.2, 0.01, 0.2), W2);/* floor tom */
  b.add(CYLB, mat(-0.42, 0, -0.28, 0, 0, 0, 0.012, 0.98, 0.012), CR); b.add(CYLB, mat(-0.42, 0.97, -0.28, 0, 0, 0, 0.19, 0.012, 0.19), BR); b.add(CYLB, mat(-0.42, 1.0, -0.28, 0, 0, 0, 0.19, 0.012, 0.19), BR);/* hi-hat */
  b.add(CYLB, mat(0.48, 0, -0.56, 0, 0, 0, 0.012, 1.28, 0.012), CR); b.add(CYLB, mat(0.48, 1.28, -0.56, 0.18, 0, 0, 0.27, 0.01, 0.27), BR);/* ride */ b.add(CYLB, mat(-0.3, 0, -0.75, 0, 0, 0, 0.012, 1.4, 0.012), CR); b.add(CYLB, mat(-0.3, 1.4, -0.75, -0.2, 0, 0, 0.24, 0.01, 0.24), BR);/* crash */
  b.add(CYLB, mat(0, 0, 0, 0, 0, 0, 0.17, 0.5, 0.17), 0x1a1a1c);/* the stool */ return new THREE.Mesh(b.geometry(), PM); }
function amp(K, u, v, y, ry, big) { const o = K.OBJ(u, y, v, ry), w = big ? 0.7 : 0.6, h = big ? 0.55 : 0.45; o.add(K.SB, BOXB, 0, 0, 0, w, h, 0.28, 0x141416); o.add(K.SB, BOXB, 0, 0.04, 0.141, w - 0.06, h * 0.62, 0.004, 0x9a9a92); o.add(K.SB, BOXB, 0, h - 0.11, 0.141, w - 0.06, 0.07, 0.004, 0xc8c8c0); if (big) { o.add(K.SB, BOXB, 0, h, 0, w * 0.9, 0.24, 0.26, 0x141416); o.add(K.SB, BOXB, 0, h + 0.08, 0.131, w * 0.8, 0.04, 0.004, 0xc8c8c0); } }
/* the street below, overheard as Miko walks through (2026-12-08, the owner: "have them comment on the performance, like wondering who it was"):
   a weekday lunchtime crowd, most of them on their break; and the same lines when she stops by one of them (X) */
const ROOFL = ["Who is that up there?", "Is it really them? It can't be.", "It's the Beatles. On a roof. On a Thursday.", "My boss thinks I'm at the bank.",
  "Free music at lunch. I'll take it.", "I can't see a thing from here.", "Some of us have work to do, you know.", "Too loud for a weekday, if you ask me.",
  "Twenty minutes, then back to the office. Maybe thirty.", "I left my sandwich on my desk for this.", "Which one's which? I can only see hair.",
  "The one in the fur coat, that's John. I think.", "They haven't played live in years. Why a roof?", "My daughter will never believe me.",
  "It's freezing and nobody's leaving.", "Somebody's called the police. Somebody always does.", "Best lunch break I've ever had.",
  "Is this for a film? I heard it's for a film.", "There's a piano up there. How did they get a piano up there?", "Do you think they'll come down after?",
  "My ears are cold but my feet are dancing.", "Stand on the step, you'll see the drums.", "Whoever they are, they're good.", "Shh. I'm listening.",
  "I came out for stamps. I forgot the stamps.", "The whole office is at the windows.", "Look at the man on the ledge over there!", "Hold my coffee, I want a picture.",
  "C'est qui, là-haut?", "C'est vraiment eux? Voyons donc.", "Gratuit, en plus!", "Mon patron pense que je suis chez le dentiste.",
  "Ça joue fort pour un jeudi midi.", "J'ai froid aux oreilles, mais je reste.", "Regarde, sur le toit! Ils sont cinq.", "Ma mère me croira jamais."];
LINES.beatles = { a: ROOFL };
const _rl = { i: 0, o: null }; const roofLine = () => { if (!_rl.o || _rl.i >= _rl.o.length) { _rl.o = ROOFL.slice().sort(() => Math.random() - 0.5); _rl.i = 0; } return _rl.o[_rl.i++]; };
ev('beatles', -192.6, 324.0, 0, 330, K0 => {
  const b = (AUDIT.BLD || []).find(q => q.id === 339908802) || (AUDIT.BLD || []).filter(q => q.p && q.cx !== undefined).sort((a2, c2) => Math.hypot(a2.cx + 184, a2.cz - 342) - Math.hypot(c2.cx + 184, c2.cz - 342))[0]; if (!b) return {};
  // the roof: its height from rays down onto the drawn building; the corner nearest the crossing; a frame looking out over that corner
  const meshes = nearCopies([b.cx - 4.2, b.cz - 4.2, b.cx + 4.2, b.cz + 4.2], o => o.visible && o.geometry.attributes.position.count > 300), hs = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { _rc.set(new V3(b.cx + i * 1.6, 120, b.cz + j * 1.6), new V3(0, -1, 0)); _rc.far = 140; const h = _rc.intersectObjects(meshes, false)[0]; if (h && h.point.y > heightAt(b.cx, b.cz) + 4) hs.push(h.point.y); }
  hs.sort((a2, c2) => a2 - c2); const RY0 = hs.length ? hs[hs.length >> 1] : heightAt(b.cx, b.cz) + 11;
  let cv = b.p[0], cd = 1e9; for (const q of b.p) { const d = Math.hypot(q[0] + 192.6, q[1] - 324); if (d < cd) { cd = d; cv = q; } }
  const cf = Math.min(0.36, 3.6 / (Math.hypot(b.cx - cv[0], b.cz - cv[1]) || 1)), ox = cv[0] + (b.cx - cv[0]) * cf, oz = cv[1] + (b.cz - cv[1]) * cf,/* tucked into the corner: the front row ~2.5 m back from the railing, seen from the street */ F = frame(ox, oz, 180 - Math.atan2(cv[0] - b.cx, cv[1] - b.cz) * 180 / PI), K = kit(F), y = RY0 + 0.05;/* (v toward the corner: the band plays out over the crossing) */
  const inRoof = (u, v, m = 0.6) => { const [x, z] = F.W(u, v); if (!pip2(b.p, x, z)) return false; for (let k = 0; k < b.p.length; k++) { const A2 = b.p[k], B2 = b.p[(k + 1) % b.p.length], ex = B2[0] - A2[0], ez = B2[1] - A2[1], l2 = ex * ex + ez * ez || 1, t = clamp(((x - A2[0]) * ex + (z - A2[1]) * ez) / l2, 0, 1); if (Math.hypot(x - A2[0] - ex * t, z - A2[1] - ez * t) < m) return false; } return true; };
  // planks over the roof (weathered boards), a black pipe railing round the edge
  { const tx = cvTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { const c = 150 + Math.floor(rnd() * 40); g.fillStyle = `rgb(${c},${c - 10},${c - 26})`; g.fillRect(i * 32 + 1, 0, 30, h); g.fillStyle = 'rgba(40,30,20,.35)'; g.fillRect(i * 32, rnd() * h, 32, 2); } g.globalAlpha = 0.12; for (let i = 0; i < 300; i++) { g.fillStyle = rnd() < 0.5 ? '#000' : '#fff'; g.fillRect(rnd() * w, rnd() * h, 1, 6 + rnd() * 20); } }); tx.repeat.set(3, 2.4);
    { const P2 = b.p.map(q => { const dx = b.cx - q[0], dz = b.cz - q[1], dl = Math.hypot(dx, dz) || 1; return [q[0] + dx / dl * 0.45, q[1] + dz / dl * 0.45]; });/* the whole roof boarded over, to its outline */
      const tri = THREE.ShapeUtils.triangulateShape(P2.map(q => new THREE.Vector2(q[0], q[1])), []), pos = [], uv = []; for (const q of P2) { pos.push(q[0], y + 0.02, q[1]); const dx = q[0] - F.x, dz = q[1] - F.z; uv.push((dx * F.fz - dz * F.fx) / 3.2, (dx * F.fx + dz * F.fz) / 3.2); }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.setIndex(tri.flat()); g2.computeVertexNormals(); tx.repeat.set(1, 1);
      const me = new THREE.Mesh(g2, new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide })); scene.add(me); } }
  for (let k = 0; k < b.p.length; k++) { const A2 = b.p[k], B2 = b.p[(k + 1) % b.p.length], L2 = Math.hypot(B2[0] - A2[0], B2[1] - A2[1]); if (L2 < 1) continue; const nx = (B2[0] - A2[0]) / L2, nz = (B2[1] - A2[1]) / L2; const cx = (b.cx), cz = (b.cz);
    const inset = (q, d) => { const dx = cx - q[0], dz = cz - q[1], dl = Math.hypot(dx, dz) || 1; return [q[0] + dx / dl * d, q[1] + dz / dl * d]; }; const a3 = inset(A2, 0.35), b3 = inset(B2, 0.35);
    for (let t = 0; t <= L2; t += 2) { const f = t / L2, x = lerp(a3[0], b3[0], f), z = lerp(a3[1], b3[1], f); K.SB.add(CYLB, mat(x, RY0, z, 0, 0, 0, 0.025, 1.05, 0.025), 0x1a1c1e); }
    for (const hh of [0.5, 1.05]) { _v.set(b3[0] - a3[0], 0, b3[1] - a3[1]); const Lr = _v.length(); _v.normalize(); _q.setFromUnitVectors(_up, _v); K.SB.add(CYL6, new THREE.Matrix4().compose(_p.set((a3[0] + b3[0]) / 2, RY0 + hh, (a3[1] + b3[1]) / 2), _q, _s.set(0.03, Lr, 0.03)), 0x1a1c1e); } void nx; void nz; }
  /* the stage (2026-12-06, the owner: "make the rooftop performance more visible from the bottom, maybe add a riser"): the whole band up on a
     1 m deck of black risers, nearer the corner, so from the crossing below they stand clear over the roof's edge and the railing. Laid in 0.5 m
     strips, each running out toward the corner as far as the roof allows */
  const RISE = 1.0, yb = y + RISE, deck = []; for (let u = -2.25; u < 3.3; u += 0.5) { let v1 = 0.9; while (v1 > -1.0 && !(inRoof(u - 0.2, v1, 0.55) && inRoof(u + 0.2, v1, 0.55))) v1 -= 0.1; let v0 = -3.1; while (v0 < v1 && !(inRoof(u - 0.2, v0, 0.55) && inRoof(u + 0.2, v0, 0.55))) v0 += 0.1; if (v1 - v0 < 0.4) continue; deck.push([u, v0, v1]);
    K.put(K.SB, BOXB, u, y, (v0 + v1) / 2, 0.5, RISE - 0.03, v1 - v0, 0x161414); K.put(K.SB, BOXB, u, y + RISE - 0.03, (v0 + v1) / 2, 0.49, 0.03, v1 - v0 - 0.01, 0x2a2622); K.put(K.SB, BOXB, u, y + RISE - 0.06, v1 + 0.005, 0.5, 0.03, 0.01, 0x8a8478); }/* (black boxes, a worn top, a pale lip on the front edge) */
  const onDeck = (u, v) => deck.some(([du, v0, v1]) => Math.abs(u - du) <= 0.25 && v >= v0 && v <= v1);
  // the band: Ringo at the back, Paul / John / George along the front, Billy Preston to the side
  const RZ = 0.42; { const o = K.OBJ(0.3, yb, -2.15, 0); o.add(K.SB, BOXB, 0, 0, 0, 2.4, RZ - 0.03, 2.0, 0x2a2420); o.add(K.SB, BOXB, 0, RZ - 0.03, 0, 2.36, 0.03, 1.96, 0x5a2a2a); o.add(K.SB, BOXB, 0, 0, 1.0, 2.4, RZ, 0.04, 0x1a1614); }/* a riser for the kit, so Ringo shows over the front row */
  const kit3 = drumKit(); K.place(kit3, 0.3, yb + RZ, -2.4, PI);/* the kit faces out toward the corner, Ringo behind it */
  const ringo = performer({ shirt: 0xd01e1e, pants: 0x1a1a1e, skin: 0xf0d0b8, hair: 0x3a2414, coat: 0xd81a1a, long: true, beard: true, sticks: true }); sitPose(ringo, 0.55); K.place(ringo.root, 0.3, yb + RZ, -2.4, 0);
  const paul = performer({ shirt: 0xf2f0ea, pants: 0x141416, skin: 0xf0d0b8, hair: 0x241810, coat: 0x161618, mop: true, beard: true, gtr: 1, lefty: true }); K.place(paul.root, -1.55, yb, 0.15, 0.22);
  const john = performer({ shirt: 0x1a1a1e, pants: 0x1a1a1e, skin: 0xf0d0b8, hair: 0x5a3a22, coat: 0x7a5434, long: true, beard: true, round: true, gtr: 0 }); K.place(john.root, 0.35, yb, 0.45, 0);
  const george = performer({ shirt: 0x141416, pants: 0x4aa060, skin: 0xe8c8a8, hair: 0x2a1a10, coat: 0x101012, long: true, beard: true, gtr: 0 }); K.place(george.root, 2.1, yb, 0.05, -0.26);
  const billy = performer({ shirt: 0x141416, pants: 0x141416, skin: 0x6a4028, hair: 0x101010, real: 'piano' }); sitPose(billy, 0.55); K.place(billy.root, 2.7, yb, -2.25, -2.3);
  { const o = K.OBJ(2.7 + Math.sin(-2.3) * 0.5, yb, -2.25 + Math.cos(-2.3) * 0.5, -2.3 + PI);/* right in front of Billy, its keys toward him */ o.add(K.SB, BOXB, 0, 0.7, 0, 1.1, 0.16, 0.42, 0x1a1a1c); o.add(K.SB, BOXB, 0, 0.86, 0.06, 1.0, 0.012, 0.16, 0xf2f2ee); for (let i = 0; i < 18; i++) o.add(K.SB, BOXB, -0.47 + i * 0.055, 0.87, 0.02, 0.025, 0.012, 0.09, 0x141416); for (const sx of [-0.5, 0.5]) o.add(K.SB, BOXB, sx, 0, 0, 0.05, 0.7, 0.05, 0x8a8c90); o.add(K.SB, CYLB, 0, 0, -0.6, 0.17, 0.5, 0.17, 0x1a1a1c); }/* the Fender Rhodes */
  for (const [u, v] of [[-1.55, -0.4], [0.35, -0.1], [2.1, -0.5]]) micStand(K, u, v + 0.5, yb, 1.55);
  for (const [u, v, ry, big] of [[-2.6, -1.4, 0.3, 1], [-1.3, -2.0, 0.1, 0], [1.95, -2.5, -0.1, 1], [3.1, -0.8, -0.5, 0], [0.3, -3.55, 0, 1]]) if (inRoof(u, v, 0.7)) amp(K, u, v, onDeck(u, v) ? yb : y, ry, big);/* (all of it on the roof, nothing hanging off the edge) */
  { const pts = []; for (let k = 0; k < 9; k++) { let px = rnd() * 6 - 3, pv = -3 + rnd() * 3.5; for (let i = 0; i < 10; i++) { const nx2 = px + (rnd() - 0.5) * 0.9, nv2 = pv + (rnd() - 0.5) * 0.9; const [x0, z0] = F.W(px, pv), [x1, z1] = F.W(nx2, nv2); pts.push(x0, y + 0.035, z0, x1, y + 0.035, z1); px = nx2; pv = nv2; } } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); scene.add(new THREE.LineSegments(g2, new THREE.LineBasicMaterial({ color: 0x0c0c0e }))); }/* cables snaking everywhere */
  // the watchers: friends on chairs at the back, a cameraman on the boards, a light on a stand
  for (const [u, v, pose] of [[-3.6, -3.4, 'chair'], [-2.9, -3.7, 'chair'], [-2.2, -3.9, 'stand'], [-3.9, -2.6, 'stand'], [2.4, -3.8, 'stand']]) if (inRoof(u, v, 0.4)) { if (pose === 'chair') K.put(K.SB, BOXB, u, y + 0.42, v, 0.45, 0.04, 0.45, 0x6a4a2a); K.person(u, v, Math.atan2(0.4 - u, 0 - v), pose === 'stand' ? 'sway' : pose, { y, mus: 1.5 }); }
  if (inRoof(1.5, 1.9, 0.8)) { const u = 1.5, v = 1.9; K.person(u, v, PI + 0.4, 'stand', { y, shirt: 0x5a5a5e }); const o = K.OBJ(u - 0.3, y, v - 0.5, PI); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, [fu, fv] = o.L(Math.cos(a) * 0.34, Math.sin(a) * 0.34), [tu, tv] = o.L(Math.cos(a) * 0.04, Math.sin(a) * 0.04); K.rod(K.SB, CYL6, [fu, y + 0.01, fv], [tu, y + 1.2, tv], 0.012, 0x2a2a2e); }/* (feet out, heads together under the camera) */ o.add(K.SB, BOXB, 0, 1.2, 0, 0.22, 0.25, 0.4, 0x1a1a1c); o.add(K.SB, CYLB, 0, 1.3, 0.2, 0.06, 0.12, 0.06, 0x2a2a2e, PI / 2); }/* the film camera on its tripod */
  for (const [u0, v0] of [[-4.2, 1.2], [4.4, 1.0]]) { let u = u0, v = v0; for (let k = 0; k < 12 && !inRoof(u, v, 0.6); k++) { u *= 0.9; v -= 0.35; }/* pulled in until it's on the roof */ K.put(K.SB, CYLB, u, y, v, 0.025, 2.3, 0.025, 0x2a2a2e); K.put(K.SB, BOXB, u, y + 2.25, v, 0.4, 0.35, 0.25, 0x1a1a1c, -0.4); K.light(u * 0.6, y + 2.4, v - 1.6, 0xffe8c8, 8, 13); }
  K.light(0.3, yb + RZ + 3, -1.6, 0xffd8b0, 6, 11); K.light(0, yb + 2.2, 2.2, 0xfff0e0, 7, 10);/* a key light on the front row from the corner */
  /* the street below (2026-12-08, the owner: "more people near the beatles performance ... like the real crowd in the street"): a lunchtime crowd
     gathered out in the street (2026-12-11, the owner: "too close to the building, make them more in the road"), a clear gap from the wall,
     spilling onto the far pavement, the nearer the thicker. Nearly all of them look up at the band (b.lu, the head tipped back, chars2d.js;
     the nearest lean back a little too): standing, hands in pockets in the cold, swaying, an arm up at the roof, a few sat on the kerb, a man
     with a camera on a tripod. About one in twelve look straight ahead: couples talking among themselves (no words shown) and dancers. The
     street is shut to cars while they're there (actors.js CARZONE). Faces at the windows across. Real bodies in the events' own herds (no
     new draw calls), gone past 110 m */
  const crowdQ = [], cz = { x: 0, z: 0, r: 0, on: false }; { const [bx, bz] = F.W(0.3, -0.6), LU = (x, z) => { const dx = x - F.x, dz = z - F.z; return [dx * F.fz - dz * F.fx, dx * F.fx + dz * F.fz]; }, n0 = EVB.cur.length, N = QUAL.low ? 34 : 70, pts = [];
    const wallD = (x, z) => { let m = 1e9; for (let k = 0; k < b.p.length; k++) { const A2 = b.p[k], B2 = b.p[(k + 1) % b.p.length], ex = B2[0] - A2[0], ez = B2[1] - A2[1], l2 = ex * ex + ez * ez || 1, t = clamp(((x - A2[0]) * ex + (z - A2[1]) * ez) / l2, 0, 1); m = Math.min(m, Math.hypot(x - A2[0] - ex * t, z - A2[1] - ez * t)); } return m; };
    const okAt = (x, z) => { const m = maskAt(x, z); return (m === M.ROAD || m === M.WALK || m === M.FREE) && (m === M.ROAD || world.walkable(x, z)) && !pip2(b.p, x, z) && wallD(x, z) > 4.5 && !solidAt(x, z, heightAt(x, z) + 0.6, 0.3); };/* (out in the road, several metres off the wall) */
    const kerb = (x, z) => { if (maskAt(x, z) !== M.WALK) return false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (maskAt(x + dx * 0.9, z + dz * 0.9) === M.ROAD) return true; return false; };
    for (let gx = -28; gx <= 28; gx += 1.0) for (let gz = -28; gz <= 28; gz += 1.0) { const x = cv[0] + gx + (rnd() - 0.5) * 0.8, z = cv[1] + gz + (rnd() - 0.5) * 0.8, d = Math.hypot(x - cv[0], z - cv[1]); if (d > 28 || rnd() > clamp(1.35 - d / 22, 0.15, 1) || !okAt(x, z)) continue; pts.push([x, z, d, d + rnd() * 6]); }
    pts.sort((p, q) => p[3] - q[3]);/* (the nearer first, loosely) */
    const taken = [], free = (x, z, r = 0.8) => !taken.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < r), face = (x, z) => Math.atan2(bx - x, bz - z) - F.yaw;
    /* looking up at the band: the angle from eye height to the stage, the head tipped back up to ~45 degrees, the rest a lean back from the feet */
    const up = (x, z) => { const a = Math.atan2(yb + 1.4 - (heightAt(x, z) + 1.6), Math.hypot(bx - x, bz - z)); return { lu: Math.min(0.8, a * 0.85), lean: -clamp((a - 0.55) * 0.3, 0, 0.14) }; };
    const one = (x, z, pose, ry, o = {}) => { const [u, v] = LU(x, z); taken.push([x, z]); K.person(u, v, ry, pose, { mus: 1.5, fr: 110, act: 'beatles', dyn: false, prop: pose === 'stand' && rnd() < 0.15 ? 'cup' : null, kit: rnd() < 0.3 ? 'suit' : undefined, ...up(x, z), ...o }); };
    const flat = { lu: 0, lean: 0, nosay: true };/* (the ones looking straight ahead) */
    let nk = 0, cam = false;
    for (const [x, z] of pts) { if (taken.length >= N) break; if (!free(x, z)) continue; const k = rnd(), ry = face(x, z) + (rnd() - 0.5) * 0.4;
      if (!cam && kerb(x, z)) { cam = true; one(x, z, 'stand', face(x, z), { prop: null, shirt: 0x3a3a40, lu: Math.min(0.3, up(x, z).lu) });/* the man with the camera, on its tripod in front of him */
        const fy = face(x, z) + F.yaw, tx = x + Math.sin(fy) * 0.55, tz = z + Math.cos(fy) * 0.55, ty = heightAt(tx, tz); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; K.SB.add(CYL6, new THREE.Matrix4().compose(_p.set(tx + Math.cos(a) * 0.16, ty + 0.6, tz + Math.sin(a) * 0.16), _q.setFromUnitVectors(_up, _v.set(-Math.cos(a) * 0.16, 1.2, -Math.sin(a) * 0.16).normalize()), _s.set(0.012, 1.22, 0.012)), 0x2a2a2e); }
        K.SB.add(BOXB, mat(tx, ty + 1.2, tz, -0.5, fy, 0, 0.14, 0.11, 0.2), 0x1a1a1c); K.SB.add(CYLB, mat(tx + Math.sin(fy) * 0.1, ty + 1.3, tz + Math.cos(fy) * 0.1, PI / 2 - 0.5, fy, 0, 0.04, 0.1, 0.04), 0x2a2a2e); continue; }/* (a box camera tipped up at the roof) */
      if (nk < 4 && kerb(x, z) && k < 0.35) { nk++; one(x, z, 'grass', ry); continue; }/* sat on the kerb */
      if (k < 0.06) { const a = ry + F.yaw + PI / 2, x2 = x + Math.sin(a) * 0.7, z2 = z + Math.cos(a) * 0.7; if (okAt(x2, z2) && free(x2, z2, 0.6)) { const t = Math.atan2(x2 - x, z2 - z) - F.yaw; one(x, z, 'talk', t, flat); one(x2, z2, 'talk', t + PI, flat); continue; } }/* a couple talking among themselves */
      if (k < 0.1) { one(x, z, 'dance', ry, flat); continue; }/* dancing, eyes front */
      one(x, z, k < 0.36 ? 'stand' : k < 0.56 ? 'pockets' : k < 0.78 ? 'sway' : k < 0.86 ? 'clap' : k < 0.94 ? 'point' : 'cheer', ry); }
    { const R2 = taken.filter(([x, z]) => maskAt(x, z) === M.ROAD); if (R2.length) { for (const [x, z] of R2) { cz.x += x / R2.length; cz.z += z / R2.length; } for (const [x, z] of R2) cz.r = Math.max(cz.r, Math.hypot(x - cz.x, z - cz.z) + 2.5); CARZONE.push(cz); cz.on = true; } }/* the street shut to cars */
    crowdQ.push(...EVB.cur.slice(n0));
    /* at the windows across the street: someone leaning out on the sill, in a dark open window (all in the static batch) */
    const wins = []; for (const [x, z] of pts) { if (wins.length >= (QUAL.low ? 2 : 6)) break; const dx = x - bx, dz = z - bz, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl; let wd = null; for (let t = 1; t < 14; t += 0.5) { const m = maskAt(x + ux * t, z + uz * t); if (m === M.BLD) { wd = t; break; } if (m === M.WATER) break; }
      if (wd === null || dl < 9 || wins.some(w => Math.hypot(w[0] - x, w[1] - z) < 7)) continue; wins.push([x, z, ux, uz, wd]); }
    if (wins.length) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z, ux, uz, wd] of wins) for (const t of [0, wd + 2]) { x0 = Math.min(x0, x + ux * t); x1 = Math.max(x1, x + ux * t); z0 = Math.min(z0, z + uz * t); z1 = Math.max(z1, z + uz * t); }
      const meshes = nearCopies([x0 - 1, z0 - 1, x1 + 1, z1 + 1], o => o.visible && o.geometry.attributes.position.count > 300);
      for (const [x, z, ux, uz, wd] of wins) { const gy = heightAt(x, z), wy = gy + 3.4 + Math.floor(rnd() * 3) * 3.1; _rc.set(new V3(x, wy, z), new V3(ux, 0, uz)); _rc.far = wd + 3; const h = _rc.intersectObjects(meshes, false)[0]; if (!h) continue;
        const fy = Math.atan2(-ux, -uz), px = h.point.x, pz = h.point.z, o = (f, s2, y2) => [px - ux * f + Math.cos(fy) * s2, wy + y2, pz - uz * f - Math.sin(fy) * s2], sk = pick(SKIN), sh = pick(SHIRTS), ha = pick(HAIR);
        const P = (geo, f, s2, y2, sx, sy, sz, col, rx = 0) => { const [qx, qy, qz] = o(f, s2, y2); K.SB.add(geo, mat(qx, qy, qz, rx, fy, 0, sx, sy, sz), col); };
        P(BOXB, 0.02, 0, -0.1, 1.0, 1.5, 0.04, 0x141418); P(BOXB, 0.1, 0, -0.14, 1.1, 0.06, 0.24, 0xd8d2c4);/* the dark open window, the sill */
        P(BOXB, 0.12, 0, -0.08, 0.4, 0.5, 0.22, sh, 0.35); P(SPH, 0.3, 0, 0.6, 0.11, 0.13, 0.115, sk); P(SPH, 0.29, 0, 0.66, 0.115, 0.1, 0.12, ha); for (const d2 of [-1, 1]) P(CYLB, 0.12, d2 * 0.2, -0.08, 0.05, 0.3, 0.05, sh, 1.3);/* leaning out, elbows on the sill */
        if (rnd() < 0.5) { P(BOXB, 0.1, 0.42, -0.08, 0.36, 0.44, 0.2, pick(SHIRTS), 0.2); P(SPH, 0.24, 0.42, 0.55, 0.105, 0.125, 0.11, pick(SKIN)); P(SPH, 0.23, 0.42, 0.62, 0.11, 0.1, 0.115, pick(HAIR)); } } }/* (now and then two at one window) */ }
  const [sx, sz] = F.W(0.3, -1); K.flush(); return { F, ringo, paul, john, george, billy, kit: kit3, sx, sz, sy: yb, crowd: crowdQ, talkT: 3, cz, hide: () => { cz.on = false; } }; },
  (st, dt, t) => { if (st.cz) st.cz.on = st.cz.r > 0;/* (the street shut while the crowd is in sight) */ if (st.crowd && (st.talkT -= dt) <= 0) { st.talkT = 5 + Math.random() * 4;/* overheard: someone in the crowd near Miko as she walks through (not once she has stopped: the camera frames a talker then) */
      if (!talk.length && dog.speed > 0.4) { let best = null, bs = 1e9; for (const q of st.crowd) { const b = q.bd; if (!b || b.slot < 0 || b.px === undefined || q === st.lastQ || q.nosay) continue; const dx = b.px - dog.pos.x, dz = b.pz - dog.pos.z, d = Math.hypot(dx, dz); if (d > 5 || Math.abs(b.py - dog.pos.y) > 1.6) continue; const sc = d + Math.random() * 2.5; if (sc < bs) { bs = sc; best = q; } }
        if (best) { st.lastQ = best; const b = best.bd; sayP({ pos: new V3(b.px, b.py, b.pz), h: b.s || 1, lookT: 0, over: true }, roofLine()); } else st.talkT = 1; } }
    playGuitar(st.paul, t, 0.7); playGuitar(st.john, t + 0.17, 0.85); playGuitar(st.george, t + 0.41, 0.8); playDrums(st.ringo, st.kit, t);
    { const bl = st.billy; bl.root.updateMatrixWorld(true); const s1 = Math.sin(t * 5.3), s2 = Math.sin(t * 4.1 + 1); _gp.set(-0.12 + 0.05 * s1, 0.36, 0.36); reach(bl.R, _gp, -1); _gq.set(0.14 + 0.05 * s2, 0.36, 0.36); reach(bl.L, _gq, 1); bl.head.rotation.x = 0.25 + 0.05 * Math.sin(t * 2); } });
function pip2(P, x, z) { let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) ins = !ins; } return ins; }

// ================================================================ 🍸 · an exclusive cocktail party with a DJ, on the Terminal 3 roof park (Grand Quai)
/* a red-carpet stair up the side of the terminal (velvet ropes, a doorman), then on the roof: a DJ booth with decks and a mixer,
   a backlit bar of bottles, high tables with candles, low lounges, potted palms, guests in their best, warm bulbs and a neon script */
ev('dj', 472.3, 252.5, 253, 260, K0 => {
  const K = K0, F = K.F, C2 = core_ground(F), roofY = C2(0, 0), y = roofY + 0.02;
  // the way up: the pier in front of the terminal is only ~7 m wide, so the stairs run along the façade: a landing over the
  // roof's edge, then steps of 0.2 m down beside the wall with a carpet runner and a brass rail, the velvet ropes at the foot
  const edgeU = v => { for (let u = 6; u < 24; u += 0.25) { const [x, z] = F.W(u, v); if (world.walkable(x, z) && maskAt(x, z) !== M.BLD) return u; } return null; };
  { const e0 = edgeU(0) ?? 14.2, e1 = edgeU(12) ?? e0, sry = Math.atan2(e1 - e0, 12);/* the façade line, and the stairs' own frame along it */
    const S = K.OBJ(e0 + 0.15, 0, 0, sry), top = roofY + 0.02, g0 = heightAt(...F.W(...S.L(1.3, 8))), n = Math.max(4, Math.ceil((top - g0) / 0.2)), rise = (top - g0) / n, run = 0.34, Wd = 2.6, Z0 = 1.4;
    const box = (lx, ly, lz, w, h, d, col, B = K.SB) => { const [u, v] = S.L(lx, lz); K.put(B, BOXB, u, ly, v, w, h, d, col, 0, sry); };
    const ob = (lx, lz, hx, hz, t, b) => { const [u, v] = S.L(lx, lz); K.obb(u, v, hx, hz, t, b, sry); };
    box(0.6, g0 - 0.1, 0, 4.4, top - g0 + 0.1, 2.8, 0x8a8478); box(0.6, top, 0, 4.2, 0.012, 1.6, 0x8a1424); ob(0.6, 0, 2.2, 1.4, top, top - 3);/* the landing, reaching over the parapet */
    for (let k = 0; k < n - 1; k++) { const h = top - (k + 1) * rise, lz = Z0 + (k + 0.5) * run; box(Wd / 2, g0 - 0.1, lz, Wd, h - g0 + 0.1, run + 0.01, 0x8a8478); box(Wd / 2, h, lz, 1.5, 0.012, run + 0.02, 0x8a1424); ob(Wd / 2, lz, Wd / 2, run / 2, h, h - 3); }
    const Zf = Z0 + (n - 1) * run;/* where the last step meets the pier */
    { const a = S.L(Wd - 0.05, Z0), b2 = S.L(Wd - 0.05, Zf); K.rod(K.SB, CYL6, [a[0], top + 0.95, a[1]], [b2[0], g0 + 0.95, b2[1]], 0.025, 0xc8a050);
      for (let k = 0; k <= n; k += 5) { const [u, v] = S.L(Wd - 0.05, Z0 + k * run); K.put(K.SB, CYLB, u, top - Math.min(n - 1, k) * rise, v, 0.02, 0.95, 0.02, 0xc8a050); }
      const c = S.L(2.75, -1.4), d2 = S.L(2.75, Z0), e2 = S.L(-1.4, -1.4); K.rod(K.SB, CYL6, [e2[0], top + 0.95, e2[1]], [c[0], top + 0.95, c[1]], 0.025, 0xc8a050); K.rod(K.SB, CYL6, [c[0], top + 0.95, c[1]], [d2[0], top + 0.95, d2[1]], 0.025, 0xc8a050); ob(2.8, 0, 0.05, 1.4, top + 1, top - 1); ob(0.7, -1.42, 2.1, 0.05, top + 1, top - 1); }
    // the entrance at the foot: brass posts with velvet rope either side, a doorman, a small lit sign
    const ze = Zf + 1.0, [ue0, ve0] = S.L(Wd / 2, ze), ge = heightAt(...F.W(ue0, ve0));
    for (const sd of [-0.1, Wd + 0.1]) { const p0 = S.L(sd, ze), p1 = S.L(sd, ze + 1.4); for (const p of [p0, p1]) K.put(K.SB, CYLB, p[0], ge, p[1], 0.04, 0.95, 0.04, 0xc8a050); K.rod(K.SB, CYL6, [p0[0], ge + 0.82, p0[1]], [p1[0], ge + 0.82, p1[1]], 0.03, 0x8a1424); }
    { const [u, v] = S.L(Wd + 1.0, ze + 0.6); K.person(u, v, sry, 'stand', { y: ge, shirt: 0x101012, pants: 0x101012, s: 1.08 }); }/* the doorman, beside the way in, facing the arrivals */
    { const [u, v] = S.L(Wd + 1.9, ze + 0.2); K.sign(['PRIVATE PARTY', 'ROOFTOP · DJ · COCKTAILS'], 1.6, 0.42, u, ge + 1.25, v, sry, 0.5); K.put(K.SB, CYLB, u, ge, v, 0.03, 1.0, 0.03, 0xc8a050); }
    { const [u, v] = S.L(Wd / 2, ze + 0.5); K.light(u, ge + 2.6, v, 0xffc890, 4, 9); } }
  // the party: the DJ booth ahead, the bar to the side, tables, lounges, palms, bulbs overhead
  const dv = 9.5;
  // the roof has a low hump here (≈1.35 m): the DJ stands on a riser built over it, six steps down to the dance floor
  /* (2026-12-25) a timber deck over the bare white roof, laid only where the roof is flat, and a finned, lit back to the DJ's wall: from the park side it was a black slab */
  for (let i = 0; i < 74; i++) { const v = -3 + i * 0.26, col = [0x9a7248, 0x8a643e, 0xa67e54, 0x7e5a38][(i * 7) % 4]; for (let k = 0; k < 7; k++) { const u = -9 + k * 3 + (i % 2 ? 0.75 : 0); if ([-1.4, 0, 1.4].every(e => Math.abs(C2(u + e, v) - roofY) < 0.05)) K.put(K.SB, BOXB, u, roofY - 0.03, v, 2.98, 0.045, 0.245, col); } }
  for (let i = 0; i < 23; i++) { const u = -1.9 + i * 0.15; K.put(K.SB, BOXB, u, y, 11.08, 0.05, 4.7 - Math.abs(i - 11) * 0.09, 0.14, i % 2 ? 0x8a5a38 : 0x6e4428); }
  for (let i = 0; i < 6; i++) K.put(K.GB, BOXB, -0.25, y + 0.35 + i * 0.72, 11.17, 3.3 - i * 0.24, 0.035, 0.02, [0xb04aff, 0xff5ab0, 0xffa050][i % 3], 0, 0, 0, 1.3);
  const yb = y + 1.4; K.put(K.SB, BOXB, -0.25, y, 9.1, 7.6, 1.4, 3.8, 0x1c1a1e); K.put(K.SB, BOXB, -0.25, yb, 9.1, 7.5, 0.015, 3.7, 0x2a1a30); K.put(K.GB, BOXB, -0.25, yb - 0.06, 7.19, 7.6, 0.03, 0.02, 0xb04aff, 0, 0, 0, 1.2); K.obb(-0.25, 9.1, 3.8, 1.9, yb, y - 1);
  for (let i = 0; i < 6; i++) { const h = (i + 1) * 0.2, v = 7.2 - (6 - i - 0.5) * 0.3; K.put(K.SB, BOXB, 0, y, v, 2.4, h, 0.31, 0x24222a); K.put(K.GB, BOXB, 0, y + h - 0.02, v - 0.15, 2.3, 0.015, 0.015, 0xffd8a0, 0, 0, 0, 0.9); K.obb(0, v, 1.2, 0.15, y + h, y - 1); }
  { const o = K.OBJ(0, yb, dv, PI); o.add(K.SB, BOXB, 0, 0, 0, 2.4, 1.0, 0.8, 0x141416); o.add(K.GB, BOXB, 0, 0.12, 0.41, 2.3, 0.04, 0.02, 0xb04aff, 0, 0, 0, 1.3); o.add(K.SB, BOXB, 0, 1.0, 0, 2.5, 0.05, 0.85, 0x2a2a2e);
    for (const sx of [-0.7, 0.7]) { o.add(K.SB, BOXB, sx, 1.05, -0.05, 0.5, 0.08, 0.4, 0x1a1a1c); o.add(K.SB, CYLB, sx, 1.13, -0.05, 0.16, 0.01, 0.16, 0x0c0c0e); o.add(K.GB, CYLB, sx, 1.14, -0.05, 0.02, 0.006, 0.02, 0xfff0d0, 0, 0, 0, 1.4); }/* the two decks */
    o.add(K.SB, BOXB, 0, 1.05, -0.05, 0.4, 0.07, 0.35, 0x222226); for (let i = 0; i < 8; i++) o.add(K.GB, BOXB, -0.15 + (i % 4) * 0.1, 1.13, -0.15 + Math.floor(i / 4) * 0.12, 0.03, 0.01, 0.03, pick([0xff4a8a, 0x4affd0, 0xffd04a]), 0, 0, 0, 1.4);/* the mixer */
    for (const sx of [-1.6, 1.6]) speaker(K, ...o.L(sx, 0.1).slice(0, 1), o.L(sx, 0.1)[1], yb, PI, 0.8); }
  K.obb(0, dv, 1.25, 0.45, yb + 1.05, y - 1);
  const dj = performer({ shirt: 0x141416, pants: 0x1a1a1e, skin: 0xc89a7a, hair: 0x101010, coat: 0x1a1a22, specs: true, real: 'dj' }); K.place(dj.root, 0, yb, dv + 0.75, PI);
  { const hp = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 16, PI), new THREE.MeshLambertMaterial({ color: 0x1a1a1c })); hp.position.y = 0.12; dj.head.add(hp); for (const sd of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10).rotateZ(PI / 2), new THREE.MeshLambertMaterial({ color: 0x1a1a1c })); cup.position.set(sd * 0.12, 0.11, 0); dj.head.add(cup); } }/* headphones */
  // the bar: backlit shelves of bottles, a marble counter, a bartender, stools
  { const o = K.OBJ(-6.2, y, 4.5, PI / 2); o.add(K.SB, BOXB, 0, 0, 0, 3.6, 1.05, 0.7, 0x1a1412); o.add(K.SB, BOXB, 0, 1.05, 0.03, 3.8, 0.06, 0.85, 0xe8e4dc); o.add(K.GB, BOXB, 0, 0.1, 0.36, 3.5, 0.03, 0.02, 0xffb060, 0, 0, 0, 1.4);
    o.add(K.SB, BOXB, 0, 0, -1.2, 3.4, 2.0, 0.35, 0x1a1412); for (const sh of [0.8, 1.25, 1.7]) { o.add(K.GB, BOXB, 0, sh - 0.04, -1.03, 3.3, 0.02, 0.28, 0xffd8a0, 0, 0, 0, 0.9); for (let k = 0; k < 16; k++) o.add(K.GB, CYLB, -1.5 + k * 0.2, sh, -1.04, 0.035, 0.24 + (k % 3) * 0.05, 0.035, pick([0x6ad08a, 0xffb040, 0xd88a4a, 0x8ac0ff, 0xf0e0c0]), 0, 0, 0, 0.8); }
    for (let k = 0; k < 4; k++) { o.add(K.SB, CYLB, -1.3 + k * 0.85, 0, 0.75, 0.03, 0.75, 0.03, 0xc8a050); o.add(K.SB, CYLB, -1.3 + k * 0.85, 0.75, 0.75, 0.2, 0.05, 0.2, 0x8a1424); }
    K.person(...o.L(0.4, -0.6), PI / 2, 'stand', { y, shirt: 0xf2f0ea, pants: 0x141416 }); const [lu, lv] = o.L(0, 1.2); K.light(lu, y + 2.4, lv, 0xffc080, 4, 9); K.obb(...o.L(0, -0.3), 1.9, 0.75, y + 1.1, y - 1, PI / 2); }
  // high tables with candles, low lounges, potted palms
  const TB = [[2.5, 3.2], [-1.8, 6.4], [3.6, 7.2], [-3.2, 1.6], [1.2, 12.6], [-2.6, 12.0]]; for (const [u, v] of TB) { K.put(K.SB, CYLB, u, y, v, 0.04, 1.05, 0.04, 0xc8a050); K.put(K.SB, CYLB, u, y + 1.05, v, 0.32, 0.03, 0.32, 0x141416); K.put(K.GB, CYLB, u, y + 1.08, v, 0.035, 0.07, 0.035, 0xffd890, 0, 0, 0, 1.6); }
  for (const [u, v, ry] of [[6.5, 10.5, -PI / 2], [6.5, 6.5, -PI / 2]]) { const o = K.OBJ(u, y, v, ry); o.add(K.SB, BOXB, 0, 0, 0, 2.2, 0.42, 0.85, 0xe8e2d4); o.add(K.SB, BOXB, 0, 0.42, -0.35, 2.2, 0.45, 0.16, 0xe8e2d4); o.add(K.SB, BOXB, 0, 0, 1.0, 1.0, 0.38, 0.5, 0x2a2a2e); K.obb(u, v, 1.1, 0.45, y + 0.5, y - 1, ry); }
  for (const [u, v] of [[8.5, 1.5], [-8.0, 9.5], [8.5, 14.0], [-7.8, 14.5]]) { K.put(K.SB, CYLB, u, y, v, 0.32, 0.6, 0.32, 0x2a2a2e); K.put(K.SB, CYLB, u, y + 0.6, v, 0.06, 1.6, 0.06, 0x6a4a2a); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; K.put(K.SB, CONEB, u + Math.cos(a) * 0.45, y + 2.1, v + Math.sin(a) * 0.45, 0.16, 0.9, 0.16, 0x2e6a2a, Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); } }
  // the guests: in twos and threes round the tables and on the floor, a couple at the bar, some dancing in front of the booth
  const SUITS = [0x101012, 0x1a1a2a, 0x2a1a2a, 0xe8e4dc, 0x6a1a2a, 0x1a3a4a, 0xc8a050], DRESS = [0x8a1424, 0x101012, 0x2a4a8a, 0xd8c8a8, 0x4a1a5a, 0x0a5a4a];
  for (const [u, v] of TB) { const n = 2 + Math.floor(rnd() * 2); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(), pu = u + Math.cos(a) * 0.62, pv = v + Math.sin(a) * 0.62; K.person(pu, pv, Math.atan2(u - pu, v - pv), 'stand', { y, shirt: pick(rnd() < 0.5 ? SUITS : DRESS), pants: rnd() < 0.5 ? 0x101012 : pick(DRESS), longHair: rnd() < 0.4 }); } }
  for (let i = 0, k = 0; i < 9 && k < 60; k++) { const pu = -2.5 + rnd() * 5, pv = 2.0 + rnd() * 3.0; if (TB.some(([a, b2]) => Math.hypot(a - pu, b2 - pv) < 1.1)) continue; i++;/* the dance floor, in front of the riser steps */ const k = rnd(); K.person(pu, pv, Math.atan2(-pu, dv - pv), k < 0.25 ? 'clap' : k < 0.8 ? 'dance' : 'sway', { y, shirt: pick(rnd() < 0.5 ? SUITS : DRESS), pants: 0x101012, mus: 2.05 }); }
  // warm bulbs on strings between the palms, and a soft purple wash
  const bul = []; for (const [a2, b2] of [[[8.5, 1.5], [-8.0, 9.5]], [[8.5, 14.0], [-7.8, 14.5]], [[8.5, 1.5], [8.5, 14.0]], [[-8.0, 9.5], [-7.8, 14.5]]]) for (let i = 0; i <= 16; i++) { const f = i / 16, u = lerp(a2[0], b2[0], f), v = lerp(a2[1], b2[1], f), [x, z] = F.W(u, v); bul.push([x, y + 3.2 - Math.sin(f * PI) * 0.6, z]); }
  K.light(0, yb + 2.6, dv - 2.5, 0xb070ff, 4, 11); K.light(2, y + 3, 4, 0xffc890, 4, 11); K.light(-3, y + 3, 11, 0xffb080, 3.5, 10);
  { const m = litMat({ map: cvTex(512, 128, (g, w, h) => { g.fillStyle = '#060408'; g.fillRect(0, 0, w, h); g.shadowColor = '#ff6ab0'; g.shadowBlur = 20; g.strokeStyle = '#ff9ad0'; g.lineWidth = 6; g.font = 'italic 64px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('after midnight', w / 2, h / 2); g.fillStyle = '#fff0f8'; g.fillText('after midnight', w / 2, h / 2); }), emissive: 0xffffff, emissiveIntensity: 1 }); K.plane(2.4, 0.6, m, 0, yb + 2.4, dv + 1.42, PI); K.put(K.SB, BOXB, 0, y, dv + 1.5, 2.6, 4.2, 0.1, 0x0c0c0e, 0, PI); }/* the backdrop behind the DJ */
  const [sx, sz] = F.W(0, dv); K.flush(); return { dj, bul, sx, sz, sy: y, F }; },
  (st, dt, t, d) => { const dj = st.dj; dj.root.updateMatrixWorld(true); const b = Math.sin(t * 2 * PI * 2.03), x1 = Math.sin(t * 0.7) * 0.05;
    _gp.set(-0.3 + x1, 0.22 - Math.max(0, b) * 0.03, 0.42); reach(dj.R, _gp, -1); _gq.set(0.26, 0.23 + Math.sin(t * 1.3) * 0.02, 0.4); reach(dj.L, _gq, 1); dj.head.rotation.x = 0.2 + Math.abs(b) * 0.12; dj.hips.position.y = 0.95 - Math.abs(b) * 0.02;
    if (d < 160) for (const q of st.bul) glowP.push(q[0], q[1], q[2], 0.34, 1, 0.82, 0.55, 0.9); });
// ---------------------------------------------------------------- FIVE GUYS: the little corner building on Rue McGill where Rue des Récollets ends, its ground floor
// turned into the Five Guys from the user's photos — dark slatted fascia with the neon red FIVE GUYS letters, three red gooseneck lamps,
// a glowing shopfront (MILKSHAKES band, BURGER · POUTINE · HOTDOG · FRIES on the glass, OPEN signs), the 468 door, and a terrace
// on the sidewalk: black iron fence, red umbrellas, red bistro tables and folding chairs. (Frame: v out to the street, facade at v = 0.)
const UMB = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0);
ev('fiveguys', -194.85, 431.10, 26.3, 140, K0 => {
  const K = K0, g0 = K.Y(0, 2), y = g0 + 0.02, RED = 0xc8202a, IRON = 0x15161a;
  // the shopfront
  K.put(K.SB, BOXB, -0.2, g0, 0.1, 6.0, 0.5, 0.2, 0x8a8680);/* stone plinth */
  for (const [u, w] of [[-3.58, 0.98], [3.84, 0.46]]) K.put(K.SB, BOXB, u, g0, 0.07, w, 3.0, 0.14, 0x6e6a66);/* stone piers either side, over the old shop windows */
  const shop = cvTex(1024, 420, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6e2d6'); gr.addColorStop(1, '#d8b8a8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#c8282e' : '#f4f0ea'; g.fillRect(i * w / 14, h * 0.06, w / 14 + 1, h * 0.2); }/* the red-and-white interior wall */
    g.fillStyle = '#3a2a28'; g.fillRect(w * 0.62, h * 0.08, w * 0.3, h * 0.16); g.fillStyle = '#fff4e0'; for (let r = 0; r < 4; r++) g.fillRect(w * 0.64, h * (0.1 + r * 0.035), w * 0.26 * (0.6 + 0.4 * ((r * 7) % 3) / 2), 4);/* menu board */
    for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.ellipse(w * (0.08 + k * 0.14), h * 0.05, 26, 10, 0, 0, 7); g.fill(); }/* pendant lights */
    g.fillStyle = 'rgba(40,24,24,.55)'; for (let k = 0; k < 6; k++) { const x = w * (0.1 + k * 0.15); g.beginPath(); g.arc(x, h * 0.42, 22, 0, 7); g.fill(); g.fillRect(x - 26, h * 0.46, 52, h * 0.22); }/* people inside */
    g.fillStyle = '#d8202a'; g.fillRect(0, h * 0.62, w, h * 0.08); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.textBaseline = 'middle'; let x = 8; while (x < w) { g.fillText('MILKSHAKES  ·', x, h * 0.66); x += g.measureText('MILKSHAKES  ·  ').width; }
    g.fillStyle = 'rgba(18,14,16,.55)'; g.fillRect(0, h * 0.7, w, h * 0.3); g.font = '900 64px "Arial Black",Arial'; g.fillStyle = '#f4f2ee'; g.textAlign = 'center'; [['BURGER', 0.13], ['POUTINE', 0.37], ['HOTDOG', 0.62], ['FRIES', 0.87]].forEach(([t, f]) => g.fillText(t, w * f, h * 0.86));
    const sh = g.createLinearGradient(0, 0, w, h); sh.addColorStop(0, 'rgba(255,255,255,.08)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,.06)'); g.fillStyle = sh; g.fillRect(0, 0, w, h); });
  K.plane(5.6, 2.3, litMat({ map: shop, emissive: 0xffffff, emissiveIntensity: 0.62 }), -0.2, g0 + 1.72, 0.07);/* (from afar; near, the real room: rooms.js) */
  { const ry = Math.atan2(K.F.fx, K.F.fz), pn = (u, y, w, h, d) => { const [x, z] = K.W(u, 0.03); return [x, y, z, ry, w, h, d]; }; ROOMX.push({ name: 'Five Guys', room: 'fiveguys', panes: [[-2.3], [-0.9], [0.5], [1.9]].map(([u]) => pn(u, g0 + 1.72, 1.32, 2.3, 0)).concat([pn(3.22, g0 + 1.32, 0.66, 2.2, 1)]) }); }
  for (const u of [-3.0, -1.6, -0.2, 1.2, 2.6]) K.put(K.SB, BOXB, u, g0 + 0.5, 0.1, 0.09, 2.4, 0.1, IRON);/* mullions */
  K.put(K.SB, BOXB, -0.2, g0 + 2.86, 0.1, 5.7, 0.07, 0.11, IRON); K.put(K.SB, BOXB, -0.2, g0 + 0.5, 0.1, 5.7, 0.06, 0.11, IRON);
  const neon = (txt, w, h, font, core, glow) => cvTex(w, h, (g, W2, H2) => { g.clearRect(0, 0, W2, H2); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = glow; g.shadowBlur = H2 * 0.18; g.fillStyle = glow; g.fillText(txt, W2 / 2, H2 / 2); g.shadowBlur = H2 * 0.08; g.fillText(txt, W2 / 2, H2 / 2); g.shadowBlur = 0; g.fillStyle = core; g.fillText(txt, W2 / 2, H2 / 2 + 1); });
  const glowM2 = map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  for (const u of [-2.3, 1.9]) { const m = glowM2(neon('OPEN', 256, 110, 'italic 900 64px "Arial Black",Arial', '#ffd0d0', '#ff1a2a')); K.plane(0.72, 0.31, m, u, g0 + 2.45, 0.1); }
  // the fascia, slatted, and the neon letters on it
  K.put(K.SB, BOXB, -0.2, g0 + 2.93, 0.12, 6.1, 1.0, 0.18, 0x22262c); for (let k = 0; k < 50; k++) K.put(K.SB, BOXB, -3.18 + k * 0.122, g0 + 2.95, 0.215, 0.02, 0.96, 0.01, 0x2c3138);
  K.put(K.SB, BOXB, -0.2, g0 + 3.93, 0.14, 6.2, 0.06, 0.24, 0x1a1d22);
  const sign = K.plane(5.4, 1.0, glowM2(neon('FIVE GUYS', 1024, 196, '900 158px "Arial Black",Impact,Arial', '#ffd0d0', '#ff1426')), -0.2, g0 + 3.43, 0.24); sign.renderOrder = 3;/* (as wide as the fascia: it reads from the far side of the square) */
  K.light(-0.2, g0 + 3.3, 1.2, 0xff2a34, 4.2, 13); { const [x, z] = K.W(-0.2, 0.5); TERR.anchor = 0; for (const du of [-1.4, 0, 1.4]) { const [hx, hz] = K.W(-0.2 + du, 0.4); addHalo(hx, g0 + 3.45, hz, 1.6, '#ff2a3a', 0.32); } TERR.anchor = null; }
  // three red gooseneck lamps leaning out over the letters
  for (const u of [-1.7, -0.2, 1.3]) { K.rod(K.SB, CYL6, [u, g0 + 3.96, 0.12], [u, g0 + 4.55, 0.2], 0.022, RED); K.rod(K.SB, CYL6, [u, g0 + 4.55, 0.2], [u, g0 + 4.5, 0.44], 0.022, RED); K.rod(K.SB, CYL6, [u, g0 + 4.5, 0.44], [u, g0 + 4.36, 0.5], 0.022, RED);
    K.put(K.SB, UMB, u, g0 + 4.12, 0.5, 0.13, 0.26, 0.13, RED, PI); K.put(K.GB, SPH, u, g0 + 4.1, 0.5, 0.06, 0.03, 0.06, 0xfff0d0, 0, 0, 0, 1.4); }
  // the door at the side: 468 over it
  K.put(K.SB, BOXB, 3.22, g0 + 0.02, 0.06, 0.82, 2.5, 0.06, IRON); K.plane(0.66, 2.2, litMat({ map: cvTex(128, 420, (g, w, h) => { g.fillStyle = '#20262a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,220,.25)'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#f4f2ee'; g.font = 'bold 16px Arial'; g.textAlign = 'center'; g.fillText('FIVE GUYS', w / 2, h * 0.42); g.font = '11px Arial'; g.fillText('OPEN 7 DAYS', w / 2, h * 0.47); g.fillText('11 AM – 11 PM', w / 2, h * 0.5); }), emissive: 0xffffff, emissiveIntensity: 0.4 }), 3.22, g0 + 1.15, 0.1);
  K.plane(0.5, 0.2, litMat({ map: cvTex(128, 52, (g, w, h) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e4dc'; g.font = 'italic 34px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('468', w / 2, h / 2); }), emissive: 0xffffff, emissiveIntensity: 0.3 }), 3.22, g0 + 2.62, 0.1);
  for (const u of [-3.4, 3.85]) { K.put(K.SB, BOXB, u, g0 + 2.1, 0.12, 0.12, 0.34, 0.12, IRON); K.put(K.GB, BOXB, u, g0 + 2.08, 0.12, 0.09, 0.03, 0.09, 0xffe8c0, 0, 0, 0, 1.3); }
  K.light(-0.2, g0 + 2.2, 0.9, 0xffe6d0, 1.4, 6);
  // the terrace: black iron fence (open on the door side), red umbrellas, red bistro tables and folding chairs
  const fu0 = -3.6, fu1 = 2.7, fv0 = 2.4, fv1 = 5.4;/* the terrace stands out by the kerb (the paving runs ~6 m out): a 2.4 m sidewalk stays open along the shop front, between the window and the fence */
  const rail = (a, b) => { for (const h of [0.12, 0.98]) K.rod(K.SB, CYL6, [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.018, IRON); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.13);
    for (let k = 0; k <= n; k++) { const f = k / n, u = a[0] + (b[0] - a[0]) * f, v = a[1] + (b[1] - a[1]) * f; K.put(K.SB, CYLB, u, y, v, k % 9 ? 0.008 : 0.025, k % 9 ? 1.0 : 1.08, k % 9 ? 0.008 : 0.025, IRON); }
    K.obb((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(0.04, Math.abs(b[0] - a[0]) / 2), Math.max(0.04, Math.abs(b[1] - a[1]) / 2), y + 1.0, y - 1); };
  rail([fu0, fv0], [fu0, fv1]); rail([fu0, fv1], [fu1, fv1]); rail([fu1, fv1], [fu1, fv0]); rail([fu0, fv0], [1.2, fv0]);/* (the way in: a 1.5 m gap on the walkway side, toward the door) */
  for (const [u, v] of [[-1.65, 3.9], [0.75, 3.9]]) { K.put(K.SB, CYLB, u, y, v, 0.025, 2.1, 0.025, 0xe8e4dc); K.put(K.SB, UMB, u, y + 2.12, v, 0.17, 1.1, 0.17, 0xd8262c, PI, PI / 8); K.put(K.SB, SPH, u, y + 2.13, v, 0.04, 0.04, 0.04, 0xe8e4dc); K.put(K.SB, CYLB, u, y, v, 0.22, 0.05, 0.22, IRON); }/* the umbrellas furled for the night (open, they hid the letters) */
  const table = (u, v) => { K.put(K.SB, CYLB, u, y + 0.72, v, 0.3, 0.025, 0.3, RED); K.put(K.SB, CYLB, u, y, v, 0.02, 0.72, 0.02, RED); for (const a of [0, 2.1, 4.2]) K.rod(K.SB, CYL6, [u, y + 0.25, v], [u + Math.sin(a) * 0.22, y, v + Math.cos(a) * 0.22], 0.012, RED); K.obb(u, v, 0.3, 0.3, y + 0.75, y - 1); };
  const chair = (u, v, ry) => { const o = K.OBJ(u, y, v, ry); o.add(K.SB, BOXB, 0, 0.44, 0, 0.36, 0.025, 0.34, RED); for (let k = 0; k < 3; k++) o.add(K.SB, BOXB, 0, 0.62 + k * 0.1, -0.17, 0.34, 0.04, 0.015, RED);
    for (const sx of [-1, 1]) { o.add(K.SB, BOXB, sx * 0.16, 0, -0.18, 0.02, 0.92, 0.02, RED, 0.12); o.add(K.SB, BOXB, sx * 0.16, 0, 0.16, 0.02, 0.46, 0.02, RED, -0.2); } };
  for (const [u, v, n2] of [[-2.85, 3.15, 2], [-0.45, 3.15, 2], [1.95, 3.15, 1], [-2.85, 4.7, 2], [-0.45, 4.7, 1], [1.95, 4.7, 2]]) { table(u, v); for (let k = 0; k < n2; k++) { const a = k ? 1.9 : -1.6, cu = u + Math.sin(a) * 0.5, cv = v + Math.cos(a) * 0.5; chair(cu, cv, Math.atan2(u - cu, v - cv)); } }
  K.person(-2.85 + Math.sin(-1.6) * 0.5, 3.15 + Math.cos(-1.6) * 0.5, Math.atan2(-Math.sin(-1.6), -Math.cos(-1.6)), 'chair', { y });
  K.person(1.95 + Math.sin(1.9) * 0.5, 4.7 + Math.cos(1.9) * 0.5, Math.atan2(-Math.sin(1.9), -Math.cos(1.9)), 'chair', { y });
  K.put(K.SB, CYLB, -4.2, y, 5.3, 0.26, 0.95, 0.26, 0x1c1e22); K.put(K.SB, CYLB, -4.2, y + 0.95, 5.3, 0.28, 0.06, 0.28, 0x2a2c30); K.obb(-4.2, 5.3, 0.28, 0.28, y + 1.0, y - 1);/* (by the kerb at the terrace corner, out of the walkway) *//* the bin by the fence */
  // a lit blade sign out from the corner, over the door: FIVE GUYS read down Rue McGill both ways
  { const bu = 3.62, by = g0 + 5.0; K.rod(K.SB, CYL6, [bu, by + 1.05, 0.05], [bu, by + 1.05, 1.25], 0.03, IRON); K.rod(K.SB, CYL6, [bu, by - 1.05, 0.05], [bu, by - 1.05, 1.25], 0.03, IRON);
    K.put(K.SB, BOXB, bu, by - 1.2, 0.7, 0.16, 2.4, 1.1, 0x16181c); const bm = glowM2(cvTex(160, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#c8121e'; g.fillRect(6, 6, w - 12, h - 12); g.strokeStyle = '#ffe4e4'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28);
      g.fillStyle = '#fff4f4'; g.shadowColor = '#ff6070'; g.shadowBlur = 14; g.font = '900 64px "Arial Black",Impact,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'FIVE'.split('').forEach((c, i) => g.fillText(c, w / 2, 62 + i * 52)); 'GUYS'.split('').forEach((c, i) => g.fillText(c, w / 2, 290 + i * 52)); }));
    for (const s2 of [-1, 1]) { const pl = K.plane(1.0, 2.25, bm, bu + s2 * 0.085, by, 0.7, s2 * PI / 2); pl.renderOrder = 3; }
    K.light(bu, by, 1.4, 0xff2030, 2.2, 9); }
  { TERR.anchor = 0; const [gx, gz] = K.W(-0.2, 3.0); addHalo(gx, y + 0.05, gz, 5.5, '#ff2a3a', 0.12); TERR.anchor = null; }/* the red spill on the pavement */
  K.flush(); const [sx2, sz2] = K.W(0, 2); return { sx: sx2, sz: sz2 }; });
// ---------------------------------------------------------------- the monkeys' hangout on Quai des Convoyeurs: a little circle sitting on a plaid blanket round a
// candle, lo-fi on a yellow JBL, a joint going round (a thread of smoke), a basket of bananas, an open box of pizza and a game of cards.
// (The music is the user's own file, personal/local use only.)
ev('monkeychill', 491.6, 97.1, 0, 120, K0 => {
  const K = K0, y = K.Y(0, 0) + 0.01, mk = [];
  K.plane(2.6, 2.2, new THREE.MeshLambertMaterial({ map: cvTex(128, 128, (g, w, h) => { g.fillStyle = '#b8282e'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,230,.55)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16 + 5, 0, 6, h); g.fillRect(0, i * 16 + 5, w, 6); } g.fillStyle = 'rgba(20,20,40,.25)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16 + 13, 0, 2, h); g.fillRect(0, i * 16 + 13, w, 2); } }), side: THREE.DoubleSide }), 0, y + 0.012, 0, 0).rotation.x = -PI / 2;/* the plaid blanket */
  // the candle in the middle, flickering
  K.put(K.SB, CYLB, 0, y, 0, 0.035, 0.07, 0.035, 0xf4ecd8); K.put(K.SB, CYLB, 0, y, 0, 0.06, 0.008, 0.06, 0xb8a888); const cl = K.light(0, y + 0.22, 0, 0xffa848, 0.9, 4.2);
  // the yellow JBL, lying on its side, playing
  { const o = K.OBJ(-0.75, y, 0.55, 0.6); o.add(K.SB, CYL, 0, 0.1, 0, 0.09, 0.32, 0.09, 0xffc81a, 0, 0, PI / 2); for (const s of [-1, 1]) o.add(K.SB, CYL, s * 0.165, 0.1, 0, 0.082, 0.014, 0.082, 0x161618, 0, 0, PI / 2);
    o.add(K.SB, BOX, 0, 0.1, 0.088, 0.07, 0.022, 0.006, 0xff6a10); o.add(K.SB, BOX, 0, 0.1, 0.0912, 0.05, 0.008, 0.002, 0xf8f8f8); for (let k = 0; k < 4; k++) o.add(K.SB, CYL, -0.06 + k * 0.04, 0.188, 0, 0.008, 0.006, 0.008, 0x1c1c1e); }
  // the basket of bananas
  { const bu = 0.78, bv = -0.45; K.put(K.SB, CYLB, bu, y, bv, 0.17, 0.13, 0.17, 0x8a5a2a); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; K.put(K.SB, BOXB, bu + Math.sin(a) * 0.172, y, bv + Math.cos(a) * 0.172, 0.02, 0.13, 0.012, 0x6a4220, 0, a); }
    const BAN = new THREE.TorusGeometry(0.11, 0.022, 5, 10, 1.9); for (let k = 0; k < 7; k++) { const a = k * 0.9; K.put(K.SB, BAN, bu + Math.sin(a) * 0.05, y + 0.15 + (k % 3) * 0.025, bv + Math.cos(a) * 0.05, 1, 1, 1, k % 4 ? 0xf2d23a : 0xe0c030, PI / 2 + 0.3 * Math.sin(k), a, 0.4); } }
  // the open pizza box
  { const o = K.OBJ(0.62, y, 0.52, -0.4); o.add(K.SB, BOXB, 0, 0, 0, 0.42, 0.035, 0.42, 0xd8c6a2); o.add(K.SB, BOXB, 0, 0.035, -0.21, 0.42, 0.42, 0.012, 0xd2c09c, -0.35);
    o.add(K.SB, CYLB, 0, 0.036, 0.01, 0.18, 0.012, 0.18, 0xe8b04a); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.05 + (k % 3) * 0.04; o.add(K.SB, CYLB, Math.sin(a) * r, 0.049, 0.01 + Math.cos(a) * r, 0.022, 0.004, 0.022, 0xb8301e); }
    o.add(K.SB, BOXB, 0.06, 0.036, 0.1, 0.09, 0.014, 0.16, 0xd8c6a2, 0, 0.5); }/* (a slice's gone) */
  // the cards: a deck, a spread, a few face up
  { for (let k = 0; k < 6; k++) K.put(K.SB, BOXB, -0.3 + k * 0.07, y + 0.004, -0.55 + Math.sin(k) * 0.02, 0.06, 0.003, 0.09, k % 2 ? 0xf6f2ea : 0xf2eee6, 0, 0.3 + k * 0.12); K.put(K.SB, BOXB, 0.25, y, -0.6, 0.065, 0.025, 0.095, 0x2a3a8a);
    for (let k = 0; k < 4; k++) K.put(K.SB, BOX, -0.25 + k * 0.08, y + 0.007, -0.38, 0.018, 0.002, 0.02, k % 2 ? 0xd82020 : 0x111111); }
  // the circle: five sitting round the candle, facing in; one passing the joint, one eating, one lying back
  const SEATS = [[0, 0.95, 'sit'], [0.85, 0.35, 'eat'], [0.6, -0.8, 'sit'], [-0.6, -0.8, 'groom'], [-0.95, 0.15, 'lie']];
  for (const [u, v, mode] of SEATS) { const c = FAUNA && FAUNA.makeMonkey ? FAUNA.makeMonkey({ seed: u * 7 + v, kind: { '0': 'chimp', '0.6': 'albino', '-0.6': 'capuchin', '-0.95': 'snow' }[u] }) : fallbackCritter('monkey', false); const ry = Math.atan2(-u, -v); K.place(c.root, u, y, v, ry); mk.push({ c, mode }); }
  const [jx, jz] = K.W(0.62, 0.3);/* the joint, in the eater's hand at the mouth */
  K.put(K.SB, CYL, 0.62, y + 0.42, 0.3, 0.008, 0.075, 0.008, 0xf4f0e8, 0.6, 0, 0.4); K.put(K.GB, SPH, 0.6, y + 0.445, 0.33, 0.01, 0.01, 0.01, 0xff7a2a, 0, 0, 0, 1.6);
  K.flush(); const [sx, sz] = K.W(0, 0);
  return { mk, cl, y, jx, jz, sx, sz, fade: 16, zone: (x, z) => Math.max(0, Math.hypot(x - sx, z - sz) - 2) }; },
  (st, dt, t, d) => { for (const m of st.mk) if (m.c.pose) m.c.pose(t, m.mode); st.cl.i = 0.75 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7.3);
    if (d < 60) { const [cx, cz] = [st.sx, st.sz]; glowP.push(cx, st.y + 0.12 + 0.01 * Math.sin(t * 11), cz, 0.18, 1, 0.66, 0.28, 0.9);
      for (let k = 0; k < 5; k++) { const h = (t * 0.22 + k / 5) % 1; glowP.push(st.jx + Math.sin(t * 0.9 + k * 2) * 0.08 * h, st.y + 0.46 + h * 0.9, st.jz + Math.cos(t * 0.7 + k) * 0.08 * h, 0.05 + h * 0.22, 0.75, 0.75, 0.78, 0.22 * (1 - h)); } } });/* the candle's flame; the smoke curling up and thinning */
// ---------------------------------------------------------------- more life round the big top: a full house on the bleachers, clowns and a juggler in the ring, an
// acrobat swinging on a trapeze, and outside a balloon seller, a candy-floss cart, kids, a longer queue and lights over the way in
ev('circuslife', 629.8, -304.2, 104, 200, K0 => {
  const C = [657, -305], R = 26, dx = C[0] - 629.8, dz = C[1] + 304.2, K = kit(frame(C[0], C[1], 180 - Math.atan2(dx, dz) * 180 / PI)), y = K.Y(0, 0);
  const NEW = !!(window.__bigtop && window.__bigtop.built), n0 = EVB.cur.length;/* (the fair's own full house and acrobats: bigtop.js) */
  for (let i = 0; i < 70; i++) { const a = -1.95 + rnd() * 3.9, r = Math.floor(rnd() * 5), rr = 10 + r * 1.1; const up = rnd() < 0.2, rs = rr - (up ? 0 : 0.38); K.person(Math.sin(a) * rs, Math.cos(a) * rs, a + PI, up ? 'clap' : 'chair', { y: y + 0.42 + r * 0.45 - (up ? 0 : 0.45) }); }/* a full house (the clappers on their feet, standing on the seat) */
  if (NEW) EVB.cur.length = n0;
  const CL = NEW ? [] : [[0xff3a3a, 0xffd23a], [0x3ac8ff, 0xff7ad8], [0x7aff6a, 0xff9a2a]];
  const clowns = CL.map(([a, b], i) => { const c = performer({ shirt: a, pants: b, skin: 0xf8f0ea, hair: [0xff4a1a, 0x2a8aff, 0x9aff3a][i], coat: a, real: i ? 'up' : 'juggle' }); const ang = i * 2.1 + 0.4; K.place(c.root, Math.sin(ang) * 2.6, y + 0.08, Math.cos(ang) * 2.6, ang + PI);
    c.nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshLambertMaterial({ color: 0xff1a1a, emissive: 0x400000 })); scene.add(c.nose);/* the red nose */
    c.cone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 10).translate(0, 0.1, 0), new THREE.MeshLambertMaterial({ color: b })); scene.add(c.cone); return c; });
  const balls = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff3a3a, 0xffe03a, 0x3ac8ff][k] })); scene.add(m); balls.push(m); }
  const acro = performer({ shirt: 0xe8e0ff, pants: 0xe8e0ff, skin: 0xf0d0b8, hair: 0x2a1a10, coat: 0xd8c8ff, real: 'hang' }); const trap = new THREE.Group(); { const [x, z] = K.W(0, -3); trap.position.set(x, y + 14, z); trap.rotation.order = 'YXZ'; trap.rotation.y = K.F.yaw; scene.add(trap); }
  for (const s of [-0.35, 0.35]) { const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 6, 4).translate(0, -3, 0), new THREE.MeshBasicMaterial({ color: 0xd8d8d8 })); r2.position.x = s; trap.add(r2); }
  { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6).rotateZ(PI / 2), new THREE.MeshLambertMaterial({ color: 0xc8a040 })); bar.position.y = -6; trap.add(bar); acro.root.position.set(0, -6 - 1.7, 0); acro.root.rotation.z = 0; trap.add(acro.root); }
  if (NEW) { scene.remove(trap); for (const b of balls) scene.remove(b); EVB.perf.length = 0; }
  // outside: candy floss, balloons, kids, a longer queue, lights strung to the door
  { const u = 9, v = -R - 4, yy = K.Y(u, v); K.put(K.SB, BOXB, u, yy, v, 1.3, 0.95, 0.8, 0xff7ab8); K.put(K.SB, CYLB, u, yy + 0.95, v, 0.32, 0.25, 0.32, 0xf2f2f2); K.put(K.GB, SPH, u, yy + 1.35, v, 0.22, 0.2, 0.22, 0xffb8e0, 0, 0, 0, 1.1); K.put(K.SB, CYLB, u, yy, v + 0.6, 0.03, 2.2, 0.03, 0xf2f2f2); K.put(K.SB, CONEB, u, yy + 2.2, v + 0.6, 0.9, 0.45, 0.9, 0xffffff); K.person(u - 0.9, v + 0.2, PI / 2, 'stand', { y: yy, shirt: 0xff7ab8 }); K.obb(u, v, 0.65, 0.4, yy + 1, yy - 1); }
  const bal = []; { const u = -10, v = -R - 6, yy = K.Y(u, v); K.person(u, v, 0.4, 'stand', { y: yy, shirt: 0x3a6ab0 }); for (let k = 0; k < 9; k++) { const a = k * 0.7, r = 0.25 + (k % 3) * 0.12, [x, z] = K.W(u + Math.sin(a) * r, v + Math.cos(a) * r), h = yy + 3 + (k % 4) * 0.25;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: [0xff3a3a, 0xffd23a, 0x3ac8ff, 0x7aff6a, 0xff7ad8, 0xffffff][k % 6], emissive: 0x181010 })); m.scale.y = 1.2; m.position.set(x, h, z); scene.add(m); bal.push({ m, h, ph: k });
      const [hx, hz] = K.W(u + 0.25, v); K.rod(K.SB, CYL6, [u + 0.25, yy + 1.1, v], [u + Math.sin(a) * r, h - 0.25, v + Math.cos(a) * r], 0.004, 0xe8e8e8); } }
  for (let i = 0; i < 8; i++) K.person(-4.6 + rnd() * 0.5, -R - 10 - i * 0.8, 0.1 * (rnd() - 0.5));/* the queue, longer */
  for (let i = 0; i < 6; i++) { const u = -8 + rnd() * 16, v = -R - 9 - rnd() * 8; K.person(u, v, rnd() * TAU, 'stand', { s: 0.6 + rnd() * 0.1, y: K.Y(u, v) }); }/* kids */
  for (let i = 0; i < 8; i++) { const u = -12 + rnd() * 24, v = -R - 12 - rnd() * 10; K.person(u, v, rnd() * TAU); }
  const bul = []; for (const side of [-1, 1]) for (let i = 0; i <= 16; i++) { const f = i / 16, [x, z] = K.W(side * lerp(3.6, 14, f), -R - 0.45 - f * 8); bul.push([x, K.Y(side * lerp(3.6, 14, f), -R - 0.45 - f * 8) + 4.5 - Math.sin(f * PI) * 0.7, z]); }
  K.light(0, y + 5, -R - 6, 0xffb070, 3, 14);
  K.flush(); return { clowns, balls, acro, trap, bal, bul, K, y }; },
  (st, dt, t, d) => { if (d > 160) return; st.clowns.forEach((c, i) => { idlePose(c, t + i); c.R.sh.rotation.set(-1.2 + Math.sin(t * 3 + i) * 0.5, 0, -0.4); c.L.sh.rotation.set(-1.2 + Math.cos(t * 3 + i) * 0.5, 0, 0.4); c.root.position.y = st.y + 0.08 + Math.abs(Math.sin(t * 4 + i)) * 0.15;
      const b = c.rp && c.rp.on && c.rp.bd && c.rp.bd.h ? c.rp.bd : null, s = b ? b.s : 1, fy = c.root.rotation.y;/* the nose and the cone hat: on the real head (its crown and middle), or the drawn one's */
      if (b) { b.hand(7, _p); c.cone.position.copy(_p).y -= 0.02 * s; b.hand(8, _p); const hr = (b.h.kit.hr || 0.11) * s * 1.02; c.nose.position.set(_p.x + Math.sin(b.yaw) * hr, _p.y - (b.h.kit.hr > 0.2 ? 0.17 : 0.01) * s, _p.z + Math.cos(b.yaw) * hr); c.cone.rotation.set(0, b.yaw, 0); c.cone.scale.setScalar(s); c.nose.scale.setScalar(s); }
      else { c.root.updateMatrixWorld(true); c.cone.position.set(0, 0.2, 0); c.head.localToWorld(c.cone.position); c.nose.position.set(0, 0.12, 0.11); c.head.localToWorld(c.nose.position); c.cone.rotation.set(0, fy, 0); } });
    if (st.clowns.length) { const c = st.clowns[0], p = c.root.position, on = !!(c.rp && c.rp.on); st.balls.forEach((b, k) => { b.visible = !on;/* (the real juggler throws his own) */ const ph = t * 3.2 + k * TAU / 3; b.position.set(p.x + Math.cos(ph) * 0.35, p.y + 1.9 + Math.abs(Math.sin(ph)) * 0.9, p.z + Math.sin(ph) * 0.1); }); }
    st.trap.rotation.x = Math.sin(t * 1.1) * 0.6; st.acro.R.sh.rotation.set(-PI + 0.1, 0, 0); st.acro.L.sh.rotation.set(-PI + 0.1, 0, 0);
    { const rp = st.acro.rp; if (!st.acroH && rp && rp.ready) { boneAt(PEOPLE.kits[rp.bd.kit], 'hang', 0, _p); st.acroH = _p.y * rp.bd.s + 0.03; }/* the real one's hands on the bar, swinging with it */
      st.acro.root.position.y = -6 - (st.acroH || 1.75); st.acro.root.rotation.x = st.acroH ? 0 : Math.sin(t * 1.1 + 0.5) * 0.25; }
    for (const b of st.bal) b.m.position.y = b.h + Math.sin(t * 1.3 + b.ph) * 0.06; for (const b of st.bul) glowP.push(b[0], b[1], b[2], 0.35, 1, 0.75, 0.45, 0.85); });
// ---------------------------------------------------------------- the basketball court: people watching along the sidelines, on benches, a few kids, a cooler
ev('hoopsfans', COURT, -316.6, 90, 200, K => {
  const vc = 16, L = 28, Wd = 15;
  for (const s of [-1, 1]) { for (let v = vc - 11; v <= vc + 11; v += 4.4) { const u = s * (Wd / 2 + 1.6), yy = K.Y(u, v); K.put(K.SB, BOXB, u, yy, v, 0.45, 0.45, 2.8, 0x6a4a2a); K.obb(u, v, 0.22, 1.4, yy + 0.45, yy - 1); for (const dv of [-0.8, 0.6]) if (rnd() < 0.75) { const up = rnd() < 0.3; K.person(u - s * (up ? 0.6 : 0.1), v + dv, s > 0 ? -PI / 2 : PI / 2, up ? 'clap' : 'chair', { y: yy }); } }/* (the clappers up on their feet in front of the bench, not in it) */
    for (let i = 0; i < 7; i++) { const u = s * (Wd / 2 + 3 + rnd() * 1.5), v = vc - 12 + rnd() * 24; K.person(u, v, s > 0 ? -PI / 2 + (rnd() - 0.5) * 0.6 : PI / 2 + (rnd() - 0.5) * 0.6, rnd() < 0.35 ? 'clap' : 'stand'); } }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = -4 + rnd() * 8, v = vc + s * (L / 2 + 2.5 + rnd()); K.person(u, v, s > 0 ? PI : 0, rnd() < 0.4 ? 'clap' : 'stand', { s: rnd() < 0.4 ? 0.65 : 1 }); }
  { const u = Wd / 2 + 1.6, v = vc + 13.5, yy = K.Y(u, v); K.put(K.SB, BOXB, u, yy, v, 0.6, 0.42, 0.4, 0x2a6ac8); K.put(K.SB, BOXB, u, yy + 0.42, v, 0.62, 0.06, 0.42, 0xf2f2f2); }
  K.flush(); return {}; });
// ---------------------------------------------------------------- the festival's soccer pitch: its game heard on it and up to about 24 m off it, and more people round it
ev('soccerlife', ...FEST.W(8, 171), 0, 200, K0 => {
  const [ox, oz] = FEST.W(8, 171), [ax, az] = FEST.W(9, 171), XA = [ax - ox, az - oz], deg = 180 - Math.atan2(-XA[1], XA[0]) * 180 / PI;/* v along the pitch's width, u along its length */
  const K = kit(frame(ox, oz, deg)), F = K.F, HL = 21, HW = 12;
  for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) { const u = -HL + 2 + rnd() * (HL * 2 - 4), v = s * (HW + 4.2 + rnd() * 1.6); K.person(u, v, s > 0 ? PI : 0, rnd() < 0.35 ? 'clap' : 'stand', { s: rnd() < 0.2 ? 0.65 : 1 }); } }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const u = s * (HL + 4.5 + rnd()), v = -6 + rnd() * 12; K.person(u, v, s > 0 ? -PI / 2 : PI / 2, rnd() < 0.3 ? 'clap' : 'stand'); }
  K.flush(); return { sx: ox, sz: oz, fade: 24, zone: (x, z) => { const dx = x - F.x, dz = z - F.z, u = dx * F.fz - dz * F.fx, v = dx * F.fx + dz * F.fz; return Math.hypot(Math.max(0, Math.abs(u) - HL), Math.max(0, Math.abs(v) - HW)); } }; });
// ---------------------------------------------------------------- PLACE DU SABLE-GRIS · the art alley off Rue Queen: both walls brick (the grey-stone ground floors bricked
// over, the dark building at the south end clad to its roof), great paintings blown up wall-high, real masterpieces framed under brass picture lights with museum labels, neon signs, string
// lights zigzagging wall to wall, and people selling art — a white pop-up tent hung with canvases, a row of easels, a print table with bins,
// a pegboard of small works, a ceramics table — and a painter working live in the middle. (Frame: v along the alley from the Rue Queen end,
// u across, + toward wall B.) The walls are measured off the drawn city: wall A at u = -7.65 + 0.009 v, 13.7 m up; wall B at u = 6.1 + 0.011 v,
// stepping 4.7 / 8.5 / 7.3 m along the dark building, then 12.4 m.
const SG = { kA: 0.009, bA: -7.65, kB: 0.011, bB: 6.1, OFF: 0.5, BAND: 4.3, A: [-31.2, 24.8], B: [-32.8, 27.3], RUNS: [[-32.8, -23.2, 4.7], [-23.2, -10.7, 8.5], [-10.7, -3.2, 7.3]], TOPA: 13.7, TOPB: 12.4 };
const ART_BOLD = ['#e8202a', '#f2c81a', '#1e3c9a', '#2ab07a', '#ff6ab0', '#ff8a1a', '#29c0ff', '#8a4ad8'];
/* a greyhound in profile, facing right, in a 1 × 0.7 box (the pop-art panels and the neon) */
const HOUND = [[0.14, 0.24], [0.35, 0.27], [0.55, 0.26], [0.68, 0.2], [0.76, 0.08], [0.82, 0.04], [0.86, 0.02], [0.87, 0.06], [0.94, 0.08], [1, 0.12], [0.98, 0.14], [0.88, 0.15], [0.8, 0.2], [0.74, 0.3], [0.72, 0.44], [0.74, 0.5], [0.76, 0.7], [0.72, 0.7], [0.69, 0.5], [0.66, 0.46], [0.5, 0.38], [0.38, 0.36], [0.3, 0.42], [0.3, 0.55], [0.34, 0.7], [0.3, 0.7], [0.24, 0.56], [0.18, 0.44], [0.14, 0.32], [0.1, 0.3], [0.04, 0.42], [0.06, 0.58], [0.03, 0.58], [0.01, 0.42], [0.08, 0.27]];
function houndPath(g, x, y, s) { g.beginPath(); HOUND.forEach(([a, b], i) => i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s)); g.closePath(); }
const _dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0.5, r), 0, TAU); g.fill(); };
const _hs = (H, S, L, A = 1) => `hsla(${((H % 360) + 360) % 360},${S}%,${L}%,${A})`;
/* a neon tube drawn three times: the wide glow, the tight glow, the hot core */
function neonTex(w, h, glow, core, draw) { return cvTex(w, h, (g, W2, H2) => { g.lineCap = g.lineJoin = 'round'; for (const [blur, a, cl, k] of [[H2 * 0.16, 0.85, glow, 1.6], [H2 * 0.06, 1, glow, 1.15], [0, 1, core, 0.45]]) { g.save(); g.shadowColor = glow; g.shadowBlur = blur; g.globalAlpha = a; g.strokeStyle = cl; g.fillStyle = cl; draw(g, k, W2, H2); g.restore(); } }); }
const neonWord = (txt, font, lw) => (g, k, W2, H2) => { g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = lw * k; g.strokeText(txt, W2 / 2, H2 / 2); };
/* the real paintings in assets/art (sources and rights in assets/art/CREDITS.md; the Picassos are personal use only): width / height, title, artist, year */
const REAL = { starry: [1.263, 'The Starry Night', 'Vincent van Gogh', 1889], wave: [1.487, 'The Great Wave off Kanagawa', 'Hokusai', 1831], venus: [1.592, 'The Birth of Venus', 'Sandro Botticelli', 1485], jatte: [1.502, 'A Sunday on La Grande Jatte', 'Georges Seurat', 1884],
  kandinsky8: [1.444, 'Composition VIII', 'Wassily Kandinsky', 1923], almond: [1.266, 'Almond Blossom', 'Vincent van Gogh', 1890], saturn: [0.545, 'Saturn Devouring His Son', 'Francisco de Goya', 1823], monalisa: [0.671, 'Mona Lisa', 'Leonardo da Vinci', 1503],
  pearl: [0.844, 'Girl with a Pearl Earring', 'Johannes Vermeer', 1665], scream: [0.806, 'The Scream', 'Edvard Munch', 1893], cafe: [0.797, 'Café Terrace at Night', 'Vincent van Gogh', 1888], sunflowers: [0.793, 'Sunflowers', 'Vincent van Gogh', 1888],
  kiss: [0.997, 'The Kiss', 'Gustav Klimt', 1908], wanderer: [0.78, 'Wanderer above the Sea of Fog', 'Caspar David Friedrich', 1818], nightwatch: [1.194, 'The Night Watch', 'Rembrandt', 1642], liberty: [1.247, 'Liberty Leading the People', 'Eugène Delacroix', 1830],
  meninas: [0.869, 'Las Meninas', 'Diego Velázquez', 1656], selfportrait: [0.791, 'Self-Portrait', 'Vincent van Gogh', 1887], arnolfini: [0.731, 'Arnolfini Portrait', 'Jan van Eyck', 1434], impression: [1.289, 'Impression, Sunrise', 'Claude Monet', 1872],
  mondrian: [0.987, 'Composition II in Red, Blue and Yellow', 'Piet Mondrian', 1930], crows: [2.138, 'Wheatfield with Crows', 'Vincent van Gogh', 1890], garden: [1.758, 'The Garden of Earthly Delights', 'Hieronymus Bosch', 1500], babel: [1.368, 'The Tower of Babel', 'Pieter Bruegel', 1563],
  temeraire: [1.346, 'The Fighting Temeraire', 'J. M. W. Turner', 1839], medusa: [0.973, 'Medusa', 'Caravaggio', 1597], adele: [0.999, 'Adele Bloch-Bauer I', 'Gustav Klimt', 1907], lilies: [1.041, 'Water Lilies', 'Claude Monet', 1906],
  redfuji: [1.498, 'Red Fuji', 'Hokusai', 1831], milkmaid: [0.892, 'The Milkmaid', 'Johannes Vermeer', 1658], rhone: [1.29, 'Starry Night Over the Rhône', 'Vincent van Gogh', 1888], bedroom: [1.26, 'The Bedroom', 'Vincent van Gogh', 1888],
  moulin: [1.343, 'Bal du moulin de la Galette', 'Pierre-Auguste Renoir', 1876], guernica: [2.212, 'Guernica', 'Pablo Picasso', 1937], demoiselles: [0.963, "Les Demoiselles d'Avignon", 'Pablo Picasso', 1907], guitarist: [0.667, 'The Old Guitarist', 'Pablo Picasso', 1904],
  weeping: [0.792, 'The Weeping Woman', 'Pablo Picasso', 1937], mirror: [0.797, 'Girl before a Mirror', 'Pablo Picasso', 1932], dream: [0.742, 'The Dream', 'Pablo Picasso', 1932], doramaar: [0.732, 'Dora Maar with Cat', 'Pablo Picasso', 1941], bluenude: [0.785, 'Blue Nude', 'Pablo Picasso', 1902] };
/* their real heights (and widths), in cm — the gallery hangs them true to size */
const SIZE = { starry: [73.7, 92.1], wave: [25.7, 37.9], venus: [172.5, 278.5], jatte: [207.6, 308], kandinsky8: [140, 201], almond: [73.3, 92.4], saturn: [143.5, 81.4], monalisa: [77, 53], pearl: [44.5, 39], scream: [91, 73.5],
  cafe: [80.7, 65.3], sunflowers: [92.1, 73], kiss: [180, 180], wanderer: [94.8, 74.8], nightwatch: [363, 437], liberty: [260, 325], meninas: [318, 276], selfportrait: [41, 32.5], arnolfini: [82.2, 60], impression: [48, 63],
  mondrian: [46, 46], crows: [50.5, 103], garden: [220, 389], babel: [114, 155], temeraire: [90.7, 121.6], medusa: [60, 55], adele: [138, 138], lilies: [87.6, 92.7], redfuji: [25.5, 38], milkmaid: [45.5, 41],
  rhone: [72.5, 92], bedroom: [72, 90], moulin: [131, 175], guernica: [349, 776], demoiselles: [243.9, 233.7], guitarist: [122.9, 82.6], weeping: [60.8, 50], mirror: [162.3, 130.2], dream: [130, 97], doramaar: [128.3, 95.3], bluenude: [46, 38] };
const _realM = {}, _realT = {}, realMat = (k, mural = false) => _realM[k + mural] || (_realM[k + mural] = (() => { const t = _realT[k] || (_realT[k] = new THREE.TextureLoader().load(`assets/art/${k}.jpg`)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return litMat(mural === 'hung' ? { map: t, emissive: 0xffffff, emissiveIntensity: 0.42 } : mural ? { map: t, emissive: 0xffffff, emissiveIntensity: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : { map: t, emissive: 0xffffff, emissiveIntensity: 0.3 }); })());/* ('hung': the gallery's own, brighter under their picture lights) */
const fitArt = (k, w, h) => !REAL[k] ? [w, h] : REAL[k][0] > w / h ? [w, w / REAL[k][0]] : [h * REAL[k][0], h];/* the largest the painting fits in a w × h box, its own proportions kept */
const SCRIPT = '"Snell Roundhand","Brush Script MT","Segoe Script",cursive';
ev('artalley', 2.6, 761.9, 29, 170, K0 => {
  const K = K0, kAt = s => s > 0 ? SG.kB : SG.kA, uWall = (s, v) => s > 0 ? SG.bB + SG.kB * v : SG.bA + SG.kA * v, ryW = s => s > 0 ? -PI / 2 + Math.atan(SG.kB) : PI / 2 + Math.atan(SG.kA);
  /* things on a wall: local x along it, z out of it, origin on the brick skin (OFF proud of the real facade) */
  const OB = (u, y, v, ry) => Object.assign(K.OBJ(u, y, v, ry), { ry, y0: y }), WO = (s, v, y = 0, d = 0) => OB(uWall(s, v) - s * (SG.OFF + d), y, v, ryW(s));
  const oPlane = (o, w, h, m, x, y, z) => { const [pu, pv] = o.L(x, z); return K.plane(w, h, m, pu, o.y0 + y, pv, o.ry); };
  const wallPlane = (s, v0, v1, y0, y1, m, d = 0) => { const w = (v1 - v0) * Math.hypot(1, kAt(s)), h = y1 - y0, me = oPlane(WO(s, (v0 + v1) / 2, 0, d), w, h, m, 0, (y0 + y1) / 2, 0);
    me.geometry.dispose(); me.geometry = new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w / 1.5)), Math.max(1, Math.ceil(h / 1.5))); return me; };/* (finely divided, so it bends with the TINY PLANET's curved world instead of floating off the walls) */
  const topB = v => { for (const [a, b, t] of SG.RUNS) if (v >= a && v <= b) return t; return SG.TOPB; };
  // ---- the brick: one tile of old red Montréal brick, repeated, courses lined up from wall to wall
  const bt = cvTex(512, 512, (g, w, h) => { g.fillStyle = '#8c8276'; g.fillRect(0, 0, w, h); const rows = 30, rh = h / rows, bw = w / 10;
    for (let r = 0; r < rows; r++) for (let i = -1; i < 11; i++) { const x = i * bw + (r % 2) * bw / 2, y = r * rh, f = 0.7 + rnd() * 0.45, burnt = rnd() < 0.08;
      g.fillStyle = burnt ? `rgb(${60 * f | 0},${30 * f | 0},${26 * f | 0})` : `rgb(${(150 + rnd() * 30) * f | 0},${(62 + rnd() * 16) * f | 0},${(44 + rnd() * 12) * f | 0})`; g.fillRect(x + 1.5, y + 1.5, bw - 3, rh - 3);
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 1.5, y + rh - 4, bw - 3, 2.5); for (let k = 0; k < 5; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,220,200,.1)' : 'rgba(0,0,0,.16)'; g.fillRect(x + 2 + rnd() * (bw - 6), y + 2 + rnd() * (rh - 6), 2, 2); } } });
  const brickM = new THREE.MeshLambertMaterial({ map: bt, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.07 });
  const brick = (s, v0, v1, y0, y1) => { const me = wallPlane(s, v0, v1, y0, y1, brickM), uv = me.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (v1 - v0) / 2.4, (y0 + uv.getY(i) * (y1 - y0)) / 1.95); uv.needsUpdate = true; return me; };
  const yb = -1.2, BAND = SG.BAND, STONE = 0x8a8478, BRK = 0x6a2e22;
  brick(-1, SG.A[0], SG.A[1], yb, BAND); for (const [v0, v1, top] of SG.RUNS) brick(1, v0, v1, yb, top); brick(1, SG.RUNS[2][1], SG.B[1], yb, BAND);
  /* a stone belt course along the top of the bricked ground floors, copings on the clad building, and the skins' end returns */
  const ledge = (s, v0, v1, y, deep, hh) => WO(s, (v0 + v1) / 2, y).add(K.SB, BOXB, 0, 0, deep / 2 - SG.OFF - 0.02, (v1 - v0) * Math.hypot(1, kAt(s)) + 0.1, hh, deep, STONE);
  ledge(-1, ...SG.A, BAND, SG.OFF + 0.18, 0.22); ledge(1, SG.RUNS[2][1], SG.B[1], BAND, SG.OFF + 0.18, 0.22); for (const [v0, v1, top] of SG.RUNS) ledge(1, v0, v1, top - 0.05, SG.OFF + 0.12, 0.2);
  for (const [s, v, top] of [[-1, SG.A[0], BAND], [-1, SG.A[1], BAND], [1, SG.B[0], 4.7], [1, -23.2, 8.5], [1, -10.7, 8.5], [1, -3.2, 7.3], [1, SG.B[1], BAND]]) WO(s, v).add(K.SB, BOXB, 0, yb, -SG.OFF / 2, 0.07, top - yb, SG.OFF + 0.02, BRK);
  for (const s of [-1, 1]) { const [a, b] = s > 0 ? SG.B : SG.A; for (let v = a; v < b - 0.5; v += 6) { const vm = Math.min(v + 3, b - 3); K.obb(uWall(s, vm) - s * SG.OFF / 2, vm, SG.OFF / 2 + 0.06, 3.05, 6, -2); } }/* (Miko stops at the new brick, not inside it) */
  // ---- upstairs on the clad building: three windows with stone sills and lintels, two of them lit
  { const lit = cvTex(64, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffcf8a'); gr.addColorStop(1, '#c87a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,30,20,.55)'; g.fillRect(4, 10, 18, h - 20); g.fillStyle = '#2a1a14'; g.fillRect(w / 2 - 2, 0, 4, h); g.fillRect(0, h * 0.45, w, 4); }),
      dark = cvTex(64, 96, (g, w, h) => { g.fillStyle = '#141a26'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(140,160,200,.12)'; g.fillRect(6, 6, w - 30, h - 40); g.fillStyle = '#2a2a2e'; g.fillRect(w / 2 - 2, 0, 4, h); g.fillRect(0, h * 0.45, w, 4); });
    [[-9.1, lit], [-6.95, dark], [-4.8, lit]].forEach(([v, t]) => { const o = WO(1, v, 0); oPlane(o, 1.0, 1.55, litMat({ map: t, emissive: 0xffffff, emissiveIntensity: t === lit ? 0.55 : 0.1, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 5.7, 0.02);
      o.add(K.SB, BOXB, 0, 4.86, 0.06, 1.25, 0.1, 0.16, STONE); o.add(K.SB, BOXB, 0, 6.5, 0.04, 1.2, 0.16, 0.1, STONE); }); }
  // ---- seven murals, faintly self-lit, with coloured uplights at their feet
  // ---- the gallery: every painting big and at eye level, framed, under a brass picture light that pools warm light on it, with its label — along
  //      both walls (the middle of the alley; its two ends are the market) and on both faces of two freestanding walls down the centre.
  //      Only these hung works can be looked at closely (X): the market's canvases, prints and small works are just the market
  const SUBS = ['crows', 'rhone', 'bedroom', 'impression', 'lilies', 'wave', 'redfuji', 'cafe'], artHere = k => hasMedia(`assets/art/${k}.jpg`) ? k : SUBS.filter(q => hasMedia(`assets/art/${q}.jpg`))[k.length % 8] || 'starry';/* (a painting not on this copy: another one in its place) */
  const artPlane = (w, h, k, u, y, v, ry, tilt = 0, hung = false) => { k = artHere(k); const [fw, fh] = fitArt(k, w, h), me = K.plane(fw, fh, realMat(k, hung && 'hung'), u, y, v, ry); if (tilt) { me.rotation.order = 'YXZ'; me.rotation.x = tilt; } me.updateMatrixWorld(); if (!hung) canvasBody(K, u, y, v, ry, tilt, fw, fh, 0.016);/* (a canvas, not a sheet: the hung works have their frames) */ if (hung) ART_FOCUS.push({ me, k, w: fw, h: fh, gal: true }); noFilt(me, hung ? 1.15 : 1.0, hung ? 0.2 : 0.4); return me; };/* (its true colours through any glasses: core.js noFilt) *//* (only the gallery's hung works are for close looking: the stalls' canvases and prints sit too tight) */
  const label = k => { const [, ti, ar, yr] = REAL[k]; return litMat({ map: cvTex(256, 96, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = 'bold 21px Helvetica,Arial'; let tt = ti; while (g.measureText(tt).width > w - 20) tt = tt.slice(0, -2) + '…';
      g.fillText(tt, 10, 34); g.font = '19px Helvetica,Arial'; g.fillStyle = '#4a4a4a'; g.fillText(`${ar}, ${yr}`, 10, 64); }), emissive: 0xffffff, emissiveIntensity: 0.25 }); };
  const FRAMEC = [0x141414, 0xc8a050, 0x2a1e14, 0xf2efe6, 0x5a3a22], fairy = [], PASTEL = [[1, 0.72, 0.8], [0.72, 0.88, 1], [1, 0.93, 0.66], [0.78, 1, 0.8], [0.92, 0.78, 1]];
  /* hung big, not true to size: 1.1 to 1.7 m tall (the big canvases the taller), no wider than 3 m, proportions kept */
  const realWH = k => { const a = REAL[k][0]; let h = clamp(0.95 + 0.25 * SIZE[k][0] / 100, 1.1, 1.7), w = h * a; if (w > 3) { w = 3; h = w / a; } return [w, h]; };
  const pool = [];/* the picture lights' warm pools: one quad each, merged into a single additive mesh below */
  const hangOn = (o, k) => { k = artHere(k); const [w, h] = realWH(k), yc = 1.6, fw = 0.075 + h * 0.02, fc = FRAMEC[(k.length * 7 + k.charCodeAt(0)) % FRAMEC.length], dark = fc !== 0xf2efe6 && fc !== 0xc8a050;
    o.add(K.SB, BOXB, 0, yc - h / 2 - fw, 0.04, w + fw * 2, h + fw * 2, 0.08, fc); o.add(K.SB, BOXB, 0, yc - h / 2 - 0.022, 0.085, w + 0.044, h + 0.044, 0.01, dark ? 0xb8944a : 0x2a2622);/* the frame, a thin fillet round the canvas */
    const [pu, pv] = o.L(0, 0.092); artPlane(w, h, k, pu, o.y0 + yc, pv, o.ry, 0, true);
    o.add(K.SB, BOXB, w / 2 - 0.16, yc - h / 2 - fw - 0.3, 0.012, 0.3, 0.115, 0.02, 0xd8d4cc); oPlane(o, 0.28, 0.105, label(k), w / 2 - 0.16, yc - h / 2 - fw - 0.2425, 0.025);
    const yt = yc + h / 2 + fw, lw = clamp(w * 0.6, 0.5, 2.0); for (const x of lw > 1.2 ? [-lw * 0.3, lw * 0.3] : [0]) o.add(K.SB, BOXB, x, yt + 0.08, 0.1, 0.025, 0.025, 0.2, 0xb08a4a);
    o.add(K.SB, BOXB, 0, yt + 0.1, 0.22, lw, 0.05, 0.07, 0xb08a4a); o.add(K.GB, BOX, 0, yt + 0.097, 0.22, lw * 0.94, 0.008, 0.045, 0xfff2c8, 0, 0, 0, 1.7);/* the brass picture light, its lit underside */
    const PW = w * 1.25 + 1.0, PH = h + fw * 2 + 0.6, py = yt + 0.12; pool.push([o, PW, py - PH, py, 0.098]); };
  /* lay a run of paintings evenly between v0 and v1 on a face; place(vc) gives the face's own frame at that point */
  const run = (v0, v1, ks, place) => { ks = ks.filter(k => hasMedia(`assets/art/${k}.jpg`));/* (a painting not on this copy isn't hung: the rest spread out) */ const ws = ks.map(k => realWH(k)[0] + 0.25), tot = ws.reduce((a, b) => a + b, 0), gap = Math.max(0.35, (v1 - v0 - tot) / (ks.length + 1)); let v = v0 + gap; ks.forEach((k, i) => { hangOn(place(v + ws[i] / 2), k); v += ws[i] + gap; }); };
  const onMain = s => vc => { const gu = uWall(s, vc) - s * (SG.OFF + 0.8); return WO(s, vc, K.Y(gu, vc)); };
  run(-23, -11.4, ['nightwatch', 'monalisa', 'pearl', 'arnolfini', 'saturn'], onMain(-1));
  run(-4.6, 13, ['milkmaid', 'meninas', 'wanderer', 'scream', 'liberty', 'kiss', 'adele'], onMain(-1));
  run(-23, 13, ['bedroom', 'rhone', 'almond', 'medusa', 'guernica', 'demoiselles', 'weeping', 'dream', 'mirror', 'guitarist', 'doramaar', 'bluenude', 'kandinsky8', 'mondrian'], onMain(1));
  /* the freestanding walls: white board on a dark plinth, a cap along the top, art on both faces */
  const TW = [[-0.6, -21.5, -9.5, ['starry', 'cafe', 'sunflowers', 'selfportrait', 'lilies'], ['impression', 'moulin', 'jatte']], [-0.6, -5, 7, ['wave', 'redfuji', 'babel', 'temeraire'], ['venus', 'garden', 'crows']]];
  for (const [u0, v0, v1, kA, kB] of TW) { const len = v1 - v0, vc = (v0 + v1) / 2, y = Math.min(K.Y(u0, v0), K.Y(u0, v1), K.Y(u0, vc)), H2 = 3.4, o = OB(u0, y, vc, 0);
    o.add(K.SB, BOXB, 0, -0.4, 0, 0.25, H2 + 0.4, len, 0xf2efe8); o.add(K.SB, BOXB, 0, H2, 0, 0.32, 0.07, len + 0.06, 0x2a2a2e); o.add(K.SB, BOXB, 0, -0.4, 0, 0.42, 0.55, len + 0.1, 0x3a3a3e);
    for (const e of [-1, 1]) o.add(K.SB, BOXB, 0, -0.4, e * (len / 2 + 0.02), 0.3, H2 + 0.45, 0.06, 0x2a2a2e);
    K.obb(u0, vc, 0.2, len / 2, y + H2, y - 1);
    run(v0, v1, kA, vp => OB(u0 - 0.125, y, vp, -PI / 2)); run(v0, v1, kB, vp => OB(u0 + 0.125, y, vp, PI / 2));
    for (const sd of [-1, 1]) for (let k = 0; k < Math.round(len / 1.8); k++) { const va = v0 + k * len / Math.round(len / 1.8), vb = v0 + (k + 1) * len / Math.round(len / 1.8);/* a scalloped garland along each top edge */
      for (let i = 0; i <= 8; i++) { const f = i / 8, v = lerp(va, vb, f), [x, z] = K.W(u0 + sd * 0.2, v), c = PASTEL[(k * 3 + i) % 5], yy = y + H2 - 0.12 - Math.sin(f * PI) * 0.2; K.put(K.GB, SPH, u0 + sd * 0.2, yy, v, 0.022, 0.028, 0.022, new THREE.Color(...c).getHex(), 0, 0, 0, 1.6); fairy.push([x, yy, z, ...c, rnd() * 6]); } } }
  /* fairy garlands draped above the art on both walls */
  for (const s of [-1, 1]) for (const [v0, v1] of s < 0 ? [[-23, -11.4], [-4.6, 13]] : [[-23, 13]]) { const n = Math.round((v1 - v0) / 2.4);
    for (let k = 0; k < n; k++) { const va = v0 + k * (v1 - v0) / n, vb = v0 + (k + 1) * (v1 - v0) / n; for (let i = 0; i <= 10; i++) { const f = i / 10, v = lerp(va, vb, f), u = uWall(s, v) - s * (SG.OFF + 0.06), yy = K.Y(u - s * 0.8, v) + 4.05 - Math.sin(f * PI) * 0.28, c = PASTEL[(k + i) % 5], [x, z] = K.W(u, v);
      K.put(K.GB, SPH, u, yy, v, 0.022, 0.028, 0.022, new THREE.Color(...c).getHex(), 0, 0, 0, 1.6); fairy.push([x, yy, z, ...c, rnd() * 6]); } WO(s, va).add(K.SB, CYLB, 0, K.Y(uWall(s, va) - s * 1.3, va) + 4.0, 0.02, 0.012, 0.08, 0.012, 0x8a8a8a); } }
  /* and wound round the two trees: up the trunk in a spiral, loops round the crown */
  for (const [tv, tu] of [[-28.3, 2.8], [18.5, 2.1]]) { const ty = K.Y(tu, tv); for (let i = 0; i < 90; i++) { const f = i / 90, a = f * TAU * 6, r = 0.24; const u = tu + Math.cos(a) * r, v = tv + Math.sin(a) * r, yy = ty + 0.3 + f * 2.6, c = PASTEL[i % 5], [x, z] = K.W(u, v); K.put(K.GB, SPH, u, yy, v, 0.02, 0.026, 0.02, new THREE.Color(...c).getHex(), 0, 0, 0, 1.6); fairy.push([x, yy, z, ...c, rnd() * 6]); }
    for (const [ry0, rr] of [[3.3, 1.5], [3.9, 1.75], [4.5, 1.35]]) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, u = tu + Math.cos(a) * rr, v = tv + Math.sin(a) * rr, yy = ty + ry0 + Math.sin(a * 3) * 0.15, c = PASTEL[(i + 2) % 5], [x, z] = K.W(u, v); K.put(K.GB, SPH, u, yy, v, 0.02, 0.026, 0.02, new THREE.Color(...c).getHex(), 0, 0, 0, 1.6); fairy.push([x, yy, z, ...c, rnd() * 6]); } }
  /* the picture lights' pools, all in one additive mesh: brightest just under each lamp, washing down over the canvas and fading on the wall */
  { const pt = cvTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, -h * 0.06); g.scale(w * 0.47, h * 1.0); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      r.addColorStop(0, 'rgba(255,240,210,1)'); r.addColorStop(0.3, 'rgba(255,230,190,.78)'); r.addColorStop(0.62, 'rgba(255,214,160,.3)'); r.addColorStop(0.85, 'rgba(255,200,140,.07)'); r.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = r; g.fillRect(-1.2, 0, 2.4, 1.2); g.restore();
      const tp = g.createLinearGradient(0, 0, 0, h * 0.07); tp.addColorStop(0, 'rgba(0,0,0,1)'); tp.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = tp; g.fillRect(0, 0, w, h * 0.07); });/* (an upside-down half ellipse: a lamp's wash, soft at the top edge too) */
    const P = [], UV = [], I = []; for (const [o, PW, y0, y1, z] of pool) { const n = P.length / 3; for (const [x, y, uu, vv] of [[-PW / 2, y0, 0, 0], [PW / 2, y0, 1, 0], [PW / 2, y1, 1, 1], [-PW / 2, y1, 0, 1]]) { const [u, v] = o.L(x, z), [wx, wz] = K.W(u, v); P.push(wx, o.y0 + y, wz); UV.push(uu, vv); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gq.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); gq.setIndex(I); gq.computeBoundingSphere();
    const me = new THREE.Mesh(gq, new THREE.MeshBasicMaterial({ map: pt, color: 0xffe2b8, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); me.renderOrder = 2; scene.add(me); }
  // ---- the floor: spray-painted into a little art park — paw prints down the middle, painted flowers, hopscotch, stars, splashes, a stencilled ART PARK
  { const FW = 13, FL = 56, uc = -0.9, vc0 = -3; const fl = cvTex(512, 2048, (g, w, h) => { g.clearRect(0, 0, w, h); const C = ['#ff7aa8', '#ffd25a', '#6ad0ff', '#8ae0a0', '#c79aff', '#ff9a5a'], dot = (x, y, r, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };
      const spray = (x, y, r, c) => { for (let i = 0; i < 70; i++) { const a = rnd() * TAU, d = Math.pow(rnd(), 0.6) * r; dot(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + rnd() * 2.2, c, 0.55); } dot(x, y, r * 0.75, c, 0.5); };
      const flower = (x, y, r, c1, c2) => { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.globalAlpha = 0.6; g.fillStyle = c1; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.55, r * 0.28, a, 0, TAU); g.fill(); } g.globalAlpha = 1; dot(x, y, r * 0.3, c2, 0.75); };
      const yAt = v => (v - (vc0 - FL / 2)) / FL * h, xAt = u => (u - (uc - FW / 2)) / FW * w;
      for (let i = 0; i < 60; i++) { const v = -30 + i * 0.9, u = Math.sin(v * 0.35) * 1.2 + (i % 2 ? 0.25 : -0.25), x = xAt(u), y = yAt(v); g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(0, 0, 5, 6.5, 0, 0, TAU); g.fill(); for (const [dx, dy] of [[-5, -8], [0, -10], [5, -8]]) { g.beginPath(); g.arc(dx, dy, 2.6, 0, TAU); g.fill(); } g.restore(); }/* Miko's paw prints */
      for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h; flower(x, y, 10 + rnd() * 14, C[i % 6], C[(i + 2) % 6]); }
      for (let i = 0; i < 40; i++) spray(rnd() * w, rnd() * h, 6 + rnd() * 16, C[i % 6]);
      for (let i = 0; i < 14; i++) { const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 10; g.globalAlpha = 0.6; g.fillStyle = C[(i + 1) % 6]; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); g.globalAlpha = 1; }
      { const x0 = xAt(2.6), y0 = yAt(10.5); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.font = 'bold 16px "Marker Felt","Comic Sans MS",cursive'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.textAlign = 'center';
        [[0, 0], [0, 1], [-1, 2], [1, 2], [0, 3], [-1, 4], [1, 4], [0, 5]].forEach(([cx, cy], i) => { const bx = x0 + cx * 20 - 10, by = y0 + cy * -20; g.strokeRect(bx, by - 20, 20, 20); g.fillText(i + 1, bx + 10, by - 5); }); }/* hopscotch */
      g.save(); g.translate(xAt(-0.9), yAt(-26.5)); g.rotate(-0.08); g.font = '900 34px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillText('ART', 0, 0); g.fillText('PARK', 0, 34); g.restore(); });
    const g2 = new THREE.PlaneGeometry(FW, FL, 26, 112).rotateX(-PI / 2), pa = g2.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, K.Y(uc + pa.getX(i), vc0 + pa.getZ(i)) + 0.035); g2.computeVertexNormals();
    const me = new THREE.Mesh(g2, new THREE.MeshLambertMaterial({ map: fl, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, emissive: 0xffffff, emissiveMap: fl, emissiveIntensity: 0.12 }));
    const [fx, fz] = K.W(uc, vc0); me.position.set(fx, 0, fz); me.rotation.y = K.F.yaw; me.renderOrder = 1; me.material.userData.decal = 1;/* (inked in the line looks: core.js dcl) */ scene.add(me); }
  // ---- up on the roof's corner over the Rue Queen end: a polished steel balloon greyhound, sitting proud, catching the city's light
  { const env = cvTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a6aa8'); gr.addColorStop(0.3, '#c8d0ec'); gr.addColorStop(0.47, '#ffffff'); gr.addColorStop(0.5, '#ffe0b0'); gr.addColorStop(0.56, '#6a6070'); gr.addColorStop(1, '#2a2a34');/* a bright studio sky so the steel reads as steel at night */ g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { g.fillStyle = rnd() < 0.5 ? '#ffd890' : '#ffffff'; g.fillRect(rnd() * w, h * (0.52 + rnd() * 0.1), 2, 2); } });
    env.mapping = THREE.EquirectangularReflectionMapping;
    const steel = new THREE.MeshPhongMaterial({ color: 0xc8ccd4, emissive: 0x3a3e46, specular: 0xffffff, shininess: 120, envMap: env, combine: THREE.MixOperation, reflectivity: 0.7 }), sg = new THREE.Group();
    const part = (sx, sy, sz, x, y, z, rz = 0, ry2 = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), steel); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(0, ry2, rz); sg.add(m); };
    part(1.15, 0.5, 0.5, 0, 2.15, 0); part(0.6, 0.6, 0.6, -1.0, 2.35, 0); part(0.62, 0.72, 0.58, 0.95, 2.5, 0); part(0.28, 0.75, 0.28, 1.4, 3.15, 0, -0.4); part(0.45, 0.38, 0.36, 1.72, 3.75, 0); part(0.55, 0.18, 0.18, 2.2, 3.62, 0);
    for (const sd of [-1, 1]) { part(0.32, 0.12, 0.08, 1.5, 4.0, sd * 0.2, 0.7); part(0.13, 1.0, 0.13, 1.05, 1.0, sd * 0.25); part(0.16, 0.95, 0.16, -1.05, 1.05, sd * 0.28); }
    part(0.12, 0.7, 0.12, -1.75, 2.85, 0, 0.75);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.5, 1.6), new THREE.MeshLambertMaterial({ color: 0x2a2a2e })); ped.position.y = -0.25; sg.add(ped); sg.scale.setScalar(1.35);
    const su = uWall(-1, -29.5) - 2.8; K.place(sg, su, SG.TOPA + 0.25, -29.5, -PI / 2); K.light(su + 2.5, SG.TOPA + 1, -27.5, 0xffe8c8, 3, 12); }
  // ---- neon
  const neonM = t => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const neon = (s, v, yc, w, h, tex, glow, li = 0, d = 0.08) => { const o = WO(s, v, 0, d), me = oPlane(o, w, h, neonM(tex), 0, yc, 0); me.renderOrder = 3; const [hu, hv] = o.L(0, 0.2), [hx, hz] = K.W(hu, hv); addHalo(hx, yc, hz, w * 0.8, glow, 0.2);
    let L = null; if (li) { const [lu, lv] = o.L(0, 0.9); L = K.light(lu, yc, lv, glow, li, 7); } return { me, L }; };
  const gy = K.Y(uWall(-1, -8) + 1, -8);
  neon(-1, -8, gy + 3.55, 3.4, 0.74, neonTex(1024, 224, '#ff6ad8', '#fff0fa', neonWord('Sable-Gris Gallery', `150px ${SCRIPT}`, 7)), '#ff6ad8', 2.2);
  neon(-1, 20.4, 3.1, 1.0, 0.9, neonTex(256, 230, '#ff2040', '#ffd8de', (g, k, w, h) => { g.lineWidth = 9 * k; g.beginPath(); const x = w / 2, y = h * 0.5, r = h * 0.36; g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.5); g.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.stroke(); }), '#ff2040', 2);
  const artSign = neon(1, 17.2, 3.15, 2.3, 1.0, neonTex(512, 222, '#ff2ad0', '#ffe0fa', neonWord('ART', '900 170px "Arial Black",Impact,sans-serif', 6)), '#ff2ad0', 2.5);
  neon(1, 22.6, 3.72, 2.4, 0.56, neonTex(1024, 240, '#2ae8ff', '#e0fcff', neonWord('open late', `200px ${SCRIPT}`, 8)), '#2ae8ff', 1.2);
  neon(-1, 15.4, 3.0, 1.5, 1.0, neonTex(384, 256, '#ffa02a', '#fff0c8', (g, k, w, h) => { g.lineWidth = 6 * k; const s = w * 0.86; houndPath(g, (w - s) / 2, (h - s * 0.7) / 2, s); g.stroke(); }), '#ffa02a', 1.5);
  { const v = -30.6, uc = -1.0, yc = 5.0, w = 3.8, h = 0.7, m = neonM(neonTex(1024, 190, '#ffe02a', '#fffbe0', neonWord('art is everywhere', `150px ${SCRIPT}`, 7)));/* hung on a wire across the Rue Queen end, lit both sides */
    for (const [dv, ry] of [[-0.03, PI], [0.03, 0]]) K.plane(w, h, m, uc, yc, v + dv, ry).renderOrder = 3; K.put(K.SB, BOXB, uc, yc - h / 2 - 0.04, v, w + 0.1, 0.04, 0.04, 0x1a1a1c);
    const yw = 6.0; K.rod(K.SB, CYL6, [uWall(-1, v) + SG.OFF, yw, v], [uWall(1, v) - SG.OFF, yw, v], 0.008, 0x18181a); for (const du of [-w * 0.4, w * 0.4]) K.rod(K.SB, CYL6, [uc + du, yw - 0.02, v], [uc + du, yc + h / 2, v], 0.005, 0x18181a);
    const [hx, hz] = K.W(uc, v); addHalo(hx, yc, hz, w * 0.8, '#ffe02a', 0.22); K.light(uc, yc - 0.6, v, 0xffe02a, 1.6, 8); }
  // ---- the gallery's shopfront on wall A, lit, mid-vernissage
  { const o = WO(-1, -8, gy), IRON = 0x18191c; let inside = null; inside = cvTex(768, 384, (g, w, h) => { g.fillStyle = '#6a3224'; g.fillRect(0, 0, w, h); for (let j = 0; j < 44; j++) for (let i = -1; i < 40; i++) { g.fillStyle = ['#8a4430', '#7a3a2a', '#96503a', '#6e3426'][(i * 7 + j * 5 + 40) % 4]; g.fillRect(i * 20 + (j % 2) * 10 + 1, j * 7 + 1, 18, 5); }/* brick, as the room behind it */ g.fillStyle = '#8a6a4a'; g.fillRect(0, h * 0.8, w, h * 0.2);
      for (let i = 0; i < 6; i++) { const x = w * (0.1 + i * 0.16); g.fillStyle = '#2a2a2e'; g.fillRect(x - 8, 6, 16, 10); const rg = g.createRadialGradient(x, h * 0.35, 4, x, h * 0.35, 90); rg.addColorStop(0, 'rgba(255,248,225,.55)'); rg.addColorStop(1, 'rgba(255,248,225,0)'); g.fillStyle = rg; g.fillRect(x - 90, 0, 180, h * 0.8); }
      ['kandinsky8', 'mondrian', 'adele', 'scream', 'crows'].forEach((k, i) => { const a = REAL[k][0], ph = Math.min(110, 100 / a), pw = ph * a, x = w * (0.05 + i * 0.19) + (110 - pw) / 2, y = h * 0.38 - ph / 2; g.fillStyle = '#1a1a1a'; g.fillRect(x - 3, y - 3, pw + 6, ph + 6);
        const im = new Image(); im.onload = () => { g.drawImage(im, x, y, pw, ph); if (inside) inside.needsUpdate = true; }; im.src = `assets/art/${k}.jpg`; });/* real canvases on the gallery's back wall */
      g.fillStyle = '#ffffff'; g.fillRect(w * 0.47, h * 0.58, 50, h * 0.24); g.fillStyle = '#c8a050'; g.beginPath(); g.ellipse(w * 0.47 + 25, h * 0.52, 16, 26, 0.4, 0, TAU); g.fill();
      for (let i = 0; i < 6; i++) { const x = w * (0.08 + i * 0.17 + (rnd() - 0.5) * 0.06), s = 0.9 + rnd() * 0.25, y0 = h * 0.47 + (1 - s) * 30, sk = pick(['#e0b8a0', '#c89a7a', '#8a5a3a', '#f0d0b8']), cl = pick(['#2a2a30', '#5a1e24', '#2a3a5a', '#e8e4dc', '#3a5a3a', '#6a3a8a']);
        g.fillStyle = cl; g.beginPath(); g.moveTo(x - 24 * s, h); g.lineTo(x - 22 * s, y0 + 30 * s); g.quadraticCurveTo(x, y0 + 18 * s, x + 22 * s, y0 + 30 * s); g.lineTo(x + 24 * s, h); g.fill();/* shoulders, coat */
        _dot(g, x, y0 + 4 * s, 12 * s, sk); g.fillStyle = pick(['#1a1210', '#4a3020', '#c8a060', '#d8d0c0']); g.beginPath(); g.arc(x, y0, 12.5 * s, PI, TAU); g.fill();/* head, hair */
        g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 22 * s, y0 + 34 * s, 2, 12); g.fillStyle = 'rgba(150,20,40,.9)'; g.beginPath(); g.moveTo(x + 17 * s, y0 + 26 * s); g.lineTo(x + 29 * s, y0 + 26 * s); g.lineTo(x + 23 * s, y0 + 35 * s); g.fill(); }/* a glass of red */
      const sh = g.createLinearGradient(0, 0, w, h); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(0.55, 'rgba(255,255,255,.06)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '600 15px Helvetica,Arial'; g.textAlign = 'right'; g.fillText('OPENING NIGHT · 6 PM TO MIDNIGHT', w - 24, h - 22); g.textAlign = 'left'; g.fillText('SABLE-GRIS GALLERY', 24, h - 22); });
    oPlane(o, 5.6, 2.8, litMat({ map: inside, emissive: 0xffffff, emissiveIntensity: 0.42, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0, 1.65, 0.05);
    { const pn = (x, y, w, h, d) => { const [u, v] = o.L(x, 0.05), [X, Z] = K.W(u, v); return [X, gy + y, Z, Math.atan2(K.F.fx, K.F.fz) + o.ry, w, h, d]; };
      ROOMX.push({ name: 'Sable-Gris Gallery', room: 'paintings', panes: [pn(-1.735, 1.65, 2.13, 2.7, 0), pn(1.735, 1.65, 2.13, 2.7, 0), pn(0, 1.34, 1.14, 2.14, 1), pn(0, 2.72, 1.14, 0.48, 0)], tex: k => realMat(k, 'hung').map,
        art: ['adele', 'starry', 'mondrian', 'pearl', 'kandinsky8', 'scream', 'wave', 'kiss', 'crows', 'sunflowers', 'lilies', 'cafe', 'redfuji', 'almond', 'selfportrait', 'impression', 'dream', 'monalisa', 'rhone', 'milkmaid', 'bedroom', 'wanderer', 'temeraire', 'mirror', 'moulin', 'bluenude', 'babel', 'weeping', 'jatte', 'guitarist'].map(k => [k, REAL[k][0]]) }); }/* the real room: brick, a wall of paintings to the ceiling (2026-12-25, the owner: "make it more paintings or brick") */
    for (const x of [-2.85, -0.62, 0.62, 2.85]) o.add(K.SB, BOXB, x, 0.2, 0.07, 0.1, 2.9, 0.08, IRON); o.add(K.SB, BOXB, 0, 3.0, 0.07, 5.8, 0.12, 0.09, IRON); o.add(K.SB, BOXB, 0, 0.2, 0.07, 5.8, 0.1, 0.09, IRON); o.add(K.SB, BOXB, 0, 2.45, 0.07, 1.24, 0.06, 0.08, IRON);
    o.add(K.SB, BOXB, 0, -0.3, 0.25, 6.0, 0.5, 0.5, STONE); o.add(K.SB, BOXB, 0.45, 1.05, 0.12, 0.03, 0.3, 0.03, 0xc8a050);/* the step, the door pull */
    const [lu, lv] = o.L(0, 1.4); K.light(lu, gy + 2.2, lv, 0xfff2e0, 3, 8);
    const [pu, pv] = o.L(0.4, 1.7); for (const [du, dv] of [[0.5, -0.6], [-0.4, 0.2], [0.6, 0.7], [1.4, 0.0]]) K.person(pu + du, pv + dv, Math.atan2(-du, -dv) + (rnd() - 0.5) * 0.4, 'stand'); }/* a little knot of people out front, wine in hand */
  // ---- string lights, zigzagging wall to wall the whole length
  const bulbs = [], anc = [];
  for (let i = 0; i <= 18; i++) { const v = -30 + i * 3, s = i % 2 ? 1 : -1, y = Math.min(5.7, (s > 0 ? topB(v) : SG.TOPA) - 0.3); anc.push([uWall(s, v) - s * (SG.OFF + 0.05), y, v]); WO(s, v).add(K.SB, BOXB, 0, y - 0.05, -0.1, 0.06, 0.1, 0.32, 0x1a1a1c); }
  for (let i = 0; i < anc.length - 1; i++) { const a = anc[i], b = anc[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.5); let prev = a;
    for (let k = 1; k <= n; k++) { const f = k / n, p = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - Math.sin(f * PI) * 0.6, lerp(a[2], b[2], f)]; K.rod(K.SB, CYL6, prev, p, 0.006, 0x18181a); prev = p;
      if (k < n) { K.put(K.GB, SPH, p[0], p[1] - 0.06, p[2], 0.035, 0.045, 0.035, 0xffd890, 0, 0, 0, 1.5); const [x, z] = K.W(p[0], p[2]); bulbs.push([x, p[1] - 0.06, z, rnd() * 6]); } } }
  for (const v of [-24, -12, 0, 12, 22]) K.light(0, K.Y(0, v) + 4.4, v, 0xffc890, 3.2, 13);
  // ---- the sellers
  const PYR = new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0), IRON2 = 0x2a2a2e, WOOD = 0x8a6a48;
  const stool = (o, x, z) => { o.add(K.SB, CYLB, x, 0, z, 0.17, 0.45, 0.17, 0x3a2a20); };
  const seated = (o, x, z, yaw = 0, oo = {}) => { const [u, v] = o.L(x, z); stool(o, x, z); K.person(u, v, o.ry + yaw, 'chair', oo); };
  /* the tent: white pop-up, canvases hung on its back and side walls, a table out front, its own little bulbs */
  const tentB = []; { const vc = 22.6, ry = ryW(1), uc = uWall(1, vc) - SG.OFF - 1.75, y = K.Y(uc, vc), o = OB(uc, y, vc, ry), T = 0xf2f0ea;
    for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) o.add(K.SB, CYLB, a, 0, b, 0.03, 2.3, 0.03, 0xd8d8d8);
    o.add(K.SB, PYR, 0, 2.3, 0, 2.12, 0.75, 2.12, T, 0, PI / 4); for (const z of [-1.5, 1.5]) o.add(K.SB, BOXB, 0, 2.06, z, 3.04, 0.26, 0.02, T); for (const x of [-1.5, 1.5]) o.add(K.SB, BOXB, x, 2.06, 0, 0.02, 0.26, 3.04, T);
    o.add(K.SB, BOXB, 0, 0.15, -1.42, 2.9, 1.95, 0.03, IRON2); o.add(K.SB, BOXB, 1.42, 0.15, -0.25, 0.03, 1.95, 2.3, IRON2);
    for (const [x, yy, w, h, k] of [[-0.95, 0.62, 0.8, 0.6, 'crows'], [0, 0.6, 0.7, 0.9, 'mirror'], [0.95, 0.62, 0.8, 0.6, 'rhone'], [-0.95, 1.45, 0.75, 0.75, 'bedroom'], [0, 1.6, 0.9, 0.55, 'garden'], [0.95, 1.45, 0.6, 0.8, 'doramaar']]) { const [pu, pv] = o.L(x, -1.39); artPlane(w, h, k, pu, y + yy + h / 2 - 0.3, pv, ry); }
    for (const [z, yy, w, h, k] of [[-0.9, 0.9, 0.7, 0.9, 'bluenude'], [0.1, 1.0, 0.8, 0.6, 'babel'], [0.1, 1.65, 0.6, 0.45, 'temeraire']]) { const [pu, pv] = o.L(1.39, z); artPlane(w, h, k, pu, y + yy, pv, ry - PI / 2); }
    o.add(K.SB, BOXB, 0, 0.72, 1.0, 1.8, 0.04, 0.6, 0xf2efe6); for (const [a, b] of [[-0.85, 0.75], [0.85, 0.75], [-0.85, 1.25], [0.85, 1.25]]) o.add(K.SB, CYLB, a, 0, b, 0.02, 0.72, 0.02, 0x8a8a8a);
    for (let k = 0; k < 5; k++) { const x = -0.7 + k * 0.35, [pu, pv] = o.L(x, 1.05); artPlane(0.26, 0.2, ['redfuji', 'impression', 'lilies', 'wave', 'starry'][k], pu, y + 0.745 + 0.1 * Math.cos(0.5), pv, ry, -0.5); }/* (their feet on the table top) *//* little prints propped along the table */
    o.add(K.SB, BOXB, 0.75, 0.76, 0.85, 0.22, 0.08, 0.16, 0x3a6a8a);/* the cash box */
    seated(o, -0.9, 0.15, 0, { shirt: 0x6a3a8a }); const [p1u, p1v] = o.L(-0.3, 2.1), [p2u, p2v] = o.L(0.5, 2.25); K.person(p1u, p1v, ry + PI + 0.2, 'stand'); K.person(p2u, p2v, ry + PI - 0.15, 'stand');
    { const sg = K.sign(['DAWN STUDIO', 'ORIGINAL CANVASES'], 1.6, 0.4, 0, 0, 0, 0, 0.5), [su, sv] = o.L(0, 1.53), [sx, sz] = K.W(su, sv); sg.position.set(sx, y + 2.19, sz); sg.rotation.y = K.F.yaw + ry; }
    for (let k = 0; k <= 12; k++) { const x = -1.5 + k * 0.25, [bu, bv] = o.L(x, 1.52), [bx, bz] = K.W(bu, bv); tentB.push([bx, y + 1.92 - Math.sin(k / 12 * PI) * 0.06, bz]); }
    const [lu, lv] = o.L(0, 0.4); K.light(lu, y + 2.0, lv, 0xffe2b0, 3, 7); K.obb(uc, vc, 1.55, 1.55, y + 2.6, y - 1, ry + PI / 2); }
  /* the print seller: a folding table with two bins to flip through, a rack of prints behind */
  { const vc = 18.3, ry = ryW(-1), uc = uWall(-1, vc) + SG.OFF + 1.1, y = K.Y(uc, vc), o = OB(uc, y, vc, ry);
    o.add(K.SB, BOXB, 0, 0.72, 0, 2.0, 0.04, 0.75, IRON2); o.add(K.SB, BOXB, 0, 0.4, 0.37, 2.0, 0.34, 0.01, 0x1a3a6a); for (const [a, b] of [[-0.92, -0.32], [0.92, -0.32], [-0.92, 0.32], [0.92, 0.32]]) o.add(K.SB, CYLB, a, 0, b, 0.02, 0.72, 0.02, 0x8a8a8a);
    for (const x of [-0.5, 0.5]) { o.add(K.SB, BOXB, x, 0.76, 0, 0.72, 0.22, 0.44, WOOD); for (let k = 0; k < 9; k++) o.add(K.SB, BOXB, x, 0.78, -0.18 + k * 0.04, 0.62, 0.36, 0.01, pick([0xf2efe6, 0xe8e0d0, 0x2a2a2e, 0xc8a050]), -0.25);
      const [pu, pv] = o.L(x, 0.2); artPlane(0.58, 0.36, x < 0 ? 'redfuji' : 'moulin', pu, y + 1.02, pv, ry, -0.25); }
    o.add(K.SB, BOXB, 0, 0, -0.62, 1.9, 1.85, 0.05, IRON2); for (const [x, yy, k] of [[-0.48, 1.05, 'milkmaid'], [0.48, 1.05, 'impression'], [-0.48, 1.55, 'moulin'], [0.48, 1.55, 'lilies']]) { const [pu, pv] = o.L(x, -0.59); artPlane(0.62, 0.42, k, pu, y + yy, pv, ry); }
    { const sg = K.sign(['PRINTS · SCREENPRINTS', '$25'], 1.4, 0.34, 0, 0, 0, 0, 0.5), [su, sv] = o.L(0, -0.585), [sx, sz] = K.W(su, sv); sg.position.set(sx, y + 2.05, sz); sg.rotation.y = K.F.yaw + ry; }
    { const [vu, vv] = o.L(1.35, -0.15); K.person(vu, vv, ry, 'stand', { shirt: 0x2a6a4a }); } for (const [x, z, a] of [[-0.4, 0.95, 0.15], [0.6, 1.0, -0.2]]) { const [pu, pv] = o.L(x, z); K.person(pu, pv, ry + PI + a, 'stand'); }
    const [lu, lv] = o.L(0, 0.6); K.light(lu, y + 2.4, lv, 0xffd8a8, 2.5, 6); K.obb(uc, vc, 0.65, 1.05, y + 1.9, y - 1); }
  /* the easels on wall A's side, under the framed pieces, and the painter who made them on a stool */
  { const ry = ryW(1); for (const [v, k] of [[-29.6, 'adele'], [-27.7, 'almond'], [-25.8, 'jatte']]) { const u = uWall(1, v) - SG.OFF - 1.3, y = K.Y(u, v), [w, h] = fitArt(k, 0.85, 0.9), E = easel(K, u, y, v, ry, w, h, 0.1); artPlane(w, h, k, E.u, E.y, E.v, ry, E.tilt); }
    { const v = -24.1, u = uWall(1, v) - SG.OFF - 0.9, o = OB(u, K.Y(u, v), v, ry); seated(o, 0, 0, 0.4, { shirt: 0xd06a2a, longHair: true }); }
    for (const [v, du] of [[-28.6, 2.4], [-26.8, 2.6]]) { const u = uWall(1, v) - SG.OFF - 1.3 - du; K.person(u, v, ry + PI + (rnd() - 0.5) * 0.4, 'stand'); }
    K.obb(uWall(1, -27.7) - SG.OFF - 1.3, -27.7, 0.45, 2.3, K.Y(0, -27.7) + 1.9, K.Y(0, -27.7) - 1); }
  /* the pegboard of small works, free-standing, its maker beside it */
  { const vc = -27, ry = ryW(-1), uc = uWall(-1, vc) + SG.OFF + 0.9, y = K.Y(uc, vc), o = OB(uc, y, vc, ry);
    for (const s of [-1, 1]) { o.add(K.SB, BOXB, s * 1.03, 0, 0, 0.06, 2.15, 0.06, IRON2); o.add(K.SB, BOXB, s * 1.03, 0, 0, 0.08, 0.04, 0.6, IRON2); } o.add(K.SB, BOXB, 0, 0.45, 0, 2.0, 1.65, 0.04, 0xc8a878);
    const PEG = ['redfuji', 'milkmaid', 'bedroom', 'rhone', 'sunflowers', 'impression', 'lilies', 'moulin', 'temeraire']; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const w = 0.46, h = 0.4, [pu, pv] = o.L(-0.64 + c * 0.64, 0.025); artPlane(w, h, PEG[r * 3 + c], pu, y + 0.78 + r * 0.5, pv, ry); o.add(K.SB, BOXB, -0.64 + c * 0.64, 0.55 + r * 0.5, 0.03, 0.1, 0.04, 0.005, 0xf6f2ea); }
    { const sg = K.sign(['SMALL WORKS', '$20 – $80'], 1.6, 0.36, 0, 0, 0, 0, 0.5), [su, sv] = o.L(0, 0.03), [sx, sz] = K.W(su, sv); sg.position.set(sx, y + 2.3, sz); sg.rotation.y = K.F.yaw + ry; }
    seated(o, 1.55, 0.55, -0.3, { shirt: 0x3a6ab0 }); { const [pu, pv] = o.L(-0.3, 1.5); K.person(pu, pv, ry + PI, 'stand'); }
    K.obb(uc, vc, 0.25, 1.1, y + 2.15, y - 1); }
  /* the ceramics table: bowls, vases and mugs in every glaze */
  { const vc = 22.4, ry = ryW(-1), uc = uWall(-1, vc) + SG.OFF + 0.9, y = K.Y(uc, vc), o = OB(uc, y, vc, ry), GL = [0x2a6ac8, 0xe8e0d0, 0xc8602a, 0x2ab07a, 0x1a2a3a, 0xd8b84a, 0x8a3a5a];
    o.add(K.SB, BOXB, 0, 0.74, 0, 1.6, 0.04, 0.6, 0xf2efe6); o.add(K.SB, BOXB, 0, 0.1, 0.3, 1.6, 0.66, 0.01, 0xf2efe6); for (const [a, b] of [[-0.75, -0.26], [0.75, -0.26], [-0.75, 0.26], [0.75, 0.26]]) o.add(K.SB, CYLB, a, 0, b, 0.02, 0.74, 0.02, 0x8a8a8a);
    for (let k = 0; k < 9; k++) { const x = -0.66 + (k % 5) * 0.33, z = k < 5 ? 0.1 : -0.14, c = pick(GL), t = k % 3; if (t === 0) o.add(K.SB, CYLB, x, 0.78, z, 0.09, 0.05, 0.09, c); else if (t === 1) { o.add(K.SB, SPH, x, 0.88, z, 0.08, 0.1, 0.08, c); o.add(K.SB, CYLB, x, 0.95, z, 0.03, 0.12, 0.03, c); } else o.add(K.SB, CYLB, x, 0.78, z, 0.045, 0.1, 0.045, c); }
    { const sg = K.sign(['CERAMICS', 'HANDMADE'], 0.9, 0.3, 0, 0, 0, 0, 0.5), [su, sv] = o.L(0, 0.31), [sx, sz] = K.W(su, sv); sg.position.set(sx, y + 0.55, sz); sg.rotation.y = K.F.yaw + ry; }
    seated(o, -1.15, -0.1, 0.3, { shirt: 0xc8a050 }); { const [pu, pv] = o.L(0.3, 1.0); K.person(pu, pv, ry + PI, 'stand'); }
    K.obb(uc, vc, 0.35, 0.85, y + 1.0, y - 1); }
  /* sandwich boards at both ends */
  { const chalk = cvTex(256, 400, (g, w, h) => { g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#22262a'; g.fillRect(12, 12, w - 24, h - 24); g.fillStyle = '#f2efe6'; g.textAlign = 'center'; g.font = 'bold 34px "Marker Felt","Chalkboard SE",cursive'; g.fillText('MARCHÉ', w / 2, 70); g.fillText('D’ART', w / 2, 110);
      g.font = '22px "Chalkboard SE","Marker Felt",cursive'; g.fillStyle = '#ffd0e8'; g.fillText('artistes d’ici', w / 2, 165); g.fillStyle = '#c8f0ff'; g.fillText('tous les soirs', w / 2, 200); g.fillStyle = '#fff2a0'; g.fillText('jusqu’à minuit', w / 2, 235);
      for (let k = 0; k < 5; k++) _dot(g, 80 + k * 24, 300, 9, ['#e8202a', '#f2c81a', '#2a6ac8', '#2ab07a', '#ff6ab0'][k]); g.strokeStyle = '#f2efe6'; g.lineWidth = 3; g.beginPath(); g.ellipse(128, 300, 80, 30, 0, 0, TAU); g.stroke(); g.font = 'bold 40px sans-serif'; g.fillStyle = '#f2efe6'; g.fillText('→', w / 2, 360); });
    const cm = litMat({ map: chalk, emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (const [u, v, ry] of [[-2.6, -31.5, PI], [2.4, 26.4, 0]]) { const y = K.Y(u, v), o = OB(u, y, v, ry); o.add(K.SB, BOXB, 0, 0, 0.13, 0.62, 0.98, 0.03, 0x6a4a2a, -0.14); o.add(K.SB, BOXB, 0, 0, -0.13, 0.62, 0.98, 0.03, 0x6a4a2a, 0.14);
      for (const sd of [1, -1]) { const [pu, pv] = o.L(0, sd * 0.085); const me = K.plane(0.56, 0.88, cm, pu, y + 0.49, pv, ry + (sd > 0 ? 0 : PI)); me.rotation.order = 'YXZ'; me.rotation.x = -0.14; } K.obb(u, v, 0.35, 0.3, y + 1.0, y - 1, ry); } }
  // ---- and in the middle, a painter at work on the sunset over the city, a few people watching
  const painter = performer({ shirt: 0xe8e4dc, pants: 0x2a3a5a, skin: 0xc89a7a, hair: 0x1a1210, beard: true, sleeve: 0xe8e4dc, real: 'paint' });
  { const pu = 0.9, pv = -24.6, y = K.Y(pu, pv), ry = PI / 2; const beret = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 6), new THREE.MeshLambertMaterial({ color: 0x9a1a2a })); beret.scale.set(1.05, 0.32, 1.05); beret.position.set(0.015, 0.235, -0.01); beret.rotation.z = 0.2; painter.head.add(beret);
    const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.3, 6), new THREE.MeshLambertMaterial({ color: 0xc89a5a })); brush.position.set(0, -0.3, 0.12); brush.rotation.x = 1.25; painter.R.el.add(brush);
    const pal = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 14), new THREE.MeshLambertMaterial({ map: cvTex(64, 64, (g) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, 64, 64); for (let k = 0; k < 7; k++) _dot(g, 32 + Math.cos(k) * 20, 32 + Math.sin(k) * 20, 5, ART_BOLD[k]); }) })); pal.position.set(0.04, -0.3, 0.12); pal.rotation.x = 0.3; painter.L.el.add(pal);
    K.place(painter.root, pu, y, pv, ry);
    const eu = pu + 0.78, ey = K.Y(eu, pv);
    { const [w, h] = fitArt(artHere('starry'), 0.8, 0.62), E = easel(K, eu, ey, pv, -PI / 2, w, h, 0.1); artPlane(w, h, 'starry', E.u, E.y, E.v, -PI / 2, E.tilt); }
    { const so = OB(pu - 0.1, y, pv + 0.7, 0); so.add(K.SB, CYLB, 0, 0, 0, 0.18, 0.5, 0.18, 0x5a4a3a); for (let k = 0; k < 4; k++) so.add(K.SB, CYLB, -0.08 + (k % 2) * 0.12, 0.5, -0.05 + (k >> 1) * 0.1, 0.035, 0.1, 0.035, ART_BOLD[k * 2]); }/* the jars */
    K.plane(2.0, 1.5, new THREE.MeshLambertMaterial({ map: cvTex(128, 96, (g, w, h) => { g.fillStyle = '#8a8274'; g.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) _dot(g, rnd() * w, rnd() * h, 0.6 + rnd() * 2.4, pick(ART_BOLD)); g.strokeStyle = 'rgba(0,0,0,.2)'; g.strokeRect(1, 1, w - 2, h - 2); }), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), pu + 0.3, y + 0.03, pv, 0.2); { const dc = scene.children[scene.children.length - 1]; dc.rotation.order = 'YXZ'; dc.rotation.x = -PI / 2; }/* the drop cloth */
    for (const [du, dv] of [[-1.3, -1.0], [-1.6, 0.4], [-1.0, 1.3]]) K.person(pu + du, pv + dv, Math.atan2(eu - (pu + du), pv - (pv + dv)), 'stand');
    K.obb(eu, pv, 0.35, 0.4, ey + 1.9, ey - 1); }
  // ---- a few more people along the walls, looking at the art
  for (const [s, v] of [[-1, -20.0], [-1, -14.6], [-1, 0.5], [-1, 6.0], [-1, 10.8], [1, -18.5], [1, -9.0], [1, -1.0], [1, 7.5], [1, 11.5]]) { const u = uWall(s, v) - s * (SG.OFF + 1.5 + rnd() * 0.6); K.person(u, v, (s > 0 ? PI / 2 : -PI / 2) + (rnd() - 0.5) * 0.5, rnd() < 0.15 ? 'clap' : 'stand'); }
  K.flush();
  return { bulbs, tentB, artSign, painter, fairy }; },
  (st, dt, t, d) => { PF.cand = d < 90 ? pickArt() : null; { const lv = PF.on && PF.phase === 'hold', w = !lv ? '<b>X</b> look closer' : !PF.a.gal || document.documentElement.classList.contains('touch') ? '<b>C</b> leave' : LP.on ? `<b>-</b><b>+</b> ${LP.z}× · <b>M</b> off · <b>C</b> leave` : '<b>M</b> magnifier · <b>C</b> leave'; if (artPr.innerHTML !== w) artPr.innerHTML = w; artPr.style.opacity = (PF.cand && !PF.on) || lv ? 0.92 : 0; } if (LP.on) lpPad(dt); if (PF.on && PF.phase === 'hold' && PF.capT !== undefined) { PF.capT += dt; if (PF.capT > 0.9) artCap.style.opacity = 1; }/* (only while held: on the way out it stays down) */
    if (d < 170) { for (const b of st.bulbs) glowP.push(b[0], b[1], b[2], 0.3, 1, 0.78, 0.45, 0.72 + 0.28 * Math.sin(t * 1.3 + b[3])); for (const b of st.tentB) glowP.push(b[0], b[1], b[2], 0.18, 1, 0.85, 0.6, 0.85); if (d < 110) for (const b of st.fairy) glowP.push(b[0], b[1], b[2], 0.13, b[3], b[4], b[5], 0.6 + 0.4 * Math.sin(t * 2.1 + b[6])); }
    const ph = t % 11, on = !(ph > 9.2 && ph < 10.1 && Math.sin(t * 37) > -0.2); st.artSign.me.material.opacity = on ? 1 : 0.12; if (st.artSign.L) st.artSign.L.i = on ? 2.5 : 0.3;/* the ART sign stutters now and then */
    const f = st.painter; idlePose(f, t); f.R.sh.rotation.set(-1.25 + 0.14 * Math.sin(t * 2.3), 0, -0.12 + 0.1 * Math.sin(t * 1.7)); f.R.el.rotation.x = -0.55 + 0.2 * Math.sin(t * 2.3 + 1); f.L.sh.rotation.set(-0.55, 0, 0.3); f.L.el.rotation.x = -1.1; f.head.rotation.x = 0.08 + 0.04 * Math.sin(t * 0.4); });
// ---------------------------------------------------------------- looking closely: X in front of a painting in the art alley glides the camera square to it, near enough to fill the view.
// The camera's near plane moves up to just short of the canvas, so whatever stands between (a tree, a stall, people, Miko himself) simply isn't
// drawn. The label fades in, the town goes muffled. Any step (or X again) lets go and the camera eases back.
const ART_FOCUS = [], PF = { on: false, a: null, cand: null, t: 0, look: new THREE.Vector3() }, _fw = new THREE.Vector3(), _nn = new THREE.Vector3(), _c1 = new THREE.Vector3();
function pickArt() { if (S.indoor || S.fly || PF.on || dog.ride) return null; let best = null, bs = 1e9; camera.getWorldDirection(_fw);
  for (const a of ART_FOCUS) { const p = a.me.position, n = a.me.getWorldDirection(_nn), dx = dog.pos.x - p.x, dz = dog.pos.z - p.z, dist = Math.hypot(dx, dz), reach = a.mural ? Math.max(5, a.w * 0.9) : 3.2;
    if (dist > reach || (dx * n.x + dz * n.z) / Math.max(dist, 0.01) < 0.25) continue;
    const tx = p.x - camera.position.x, tz = p.z - camera.position.z, tl = Math.hypot(tx, tz) || 1, face = (tx * _fw.x + tz * _fw.z) / tl; if (face < 0.3) continue;
    const sc = dist / (0.3 + face); if (sc < bs) { bs = sc; best = a; } }
  return best; }
/* a quick dip to black, a clean cut, a fade back in: the camera never travels through a wall on screen */
const DIP = { v: 0, to: 0, k: 5 };
function tickDip(dt) { if (DIP.v === 0 && DIP.to === 0) return; DIP.v += Math.sign(DIP.to - DIP.v) * Math.min(Math.abs(DIP.to - DIP.v), dt * DIP.k); compMat.uniforms.fade.value = DIP.v; }
function artPose(cam, a) { const p = a.me.position, n = a.me.getWorldDirection(_nn), tv = Math.tan(20 * PI / 180);
  const D = Math.max(0.9, Math.max(a.h / (2 * tv), a.w / (2 * tv * (cam.aspect || 1.6))) * 1.18 + 0.08); cam.position.copy(p).addScaledVector(n, D); PF.look.copy(p); cam.lookAt(p); cam.fov = 40;
  cam.near = Math.max(0.05, D - 0.35); cam.updateProjectionMatrix(); }
function paintCam(cam, dt) { const a = PF.a; if (!a) return; S.camOutTgt = PF.look;
  if (PF.phase === 'out') { DIP.to = 1; DIP.k = 5.5; if (DIP.v >= 0.999) { artPose(cam, a); PF.phase = 'hold'; DIP.to = 0; DIP.k = 2.8; PF.capT = 0; artClear(true); } return; }
  if (PF.phase === 'leave') { DIP.to = 1; DIP.k = 5.5; if (DIP.v >= 0.999) finishUnfocus(); return; }
  artPose(cam, a); }
const artPr = document.createElement('div'); artPr.className = 'mk-prompt'; artPr.style.opacity = 0;
artPr.innerHTML = '<b>X</b> look closer'; document.body.appendChild(artPr);
const artCap = document.createElement('div'); artCap.style.cssText = "position:fixed;left:6vw;bottom:9vh;z-index:6;pointer-events:none;opacity:0;transition:opacity 1.2s;color:#f4efe6;text-shadow:0 2px 18px rgba(0,0,0,.85);font-family:Inter,system-ui,sans-serif";
document.body.appendChild(artCap);
/* (2026-11-30, the owner: a painting looked at closely is shown clear, like the TV: its own image over a dark ground, above the glasses' look) */
const artClr = document.createElement('div'); artClr.style.cssText = "position:fixed;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity .6s;background:#e5e0d4";
const artImg = document.createElement('img'); artImg.alt = ''; artImg.style.cssText = "max-width:84vw;max-height:70vh;box-shadow:0 1px 2px rgba(31,29,26,.2),0 16px 40px rgba(10,8,6,.3);transform:translateY(-7vh)"/* (on the paper ground, clear of its caption) */; artClr.appendChild(artImg); document.body.appendChild(artClr);
const artClear = (on, now) => { if (on && PF.a && !PF.a.mural && hasMedia(`assets/art/${PF.a.k}.jpg`)) { if (!artImg.src.endsWith(`assets/art/${PF.a.k}.jpg`)) artImg.src = `assets/art/${PF.a.k}.jpg`; if (now) { artClr.style.transition = 'none'; artClr.style.opacity = 1; void artClr.offsetWidth; artClr.style.transition = 'opacity .6s'; } else artClr.style.opacity = 1; return true; } artClr.style.opacity = 0; return false; };/* (now: at once, no fade in: 2026-12-01, the owner) */
/* the gallery's magnifier (2026-12-05, the owner): M while looking at one of its paintings; a round glass over the clear picture, 3× from the picture file itself
   (its full size, not the screen's pixels), following the pointer (or the arrows, the right stick; on touch a finger on the painting); the wheel or - + for 2× to 5×.
   Only the gallery's hung works: anywhere else the close look stays plain. One small canvas, drawn when it moves; nothing while it's away */
const LP = { on: false, x: 0.5, y: 0.5, z: 3, wh: 0 };
const lpCv = document.createElement('canvas'); lpCv.style.cssText = 'position:fixed;left:0;top:0;z-index:6;pointer-events:none;display:none;border-radius:50%;box-shadow:0 0 0 2px #1f1d1a,0 0 0 6px #b48c4a,0 0 0 7px #7a5a2c,0 0 0 9px #1f1d1a,0 14px 34px rgba(10,8,6,.45)';
document.body.appendChild(lpCv); const lpG = lpCv.getContext('2d');
const lpOK = () => PF.on && PF.a && PF.a.gal && PF.phase !== 'leave' && artClr.style.opacity === '1' && artImg.complete && artImg.naturalWidth > 0;
function lpDraw() { if (!LP.on || !lpOK()) { lpCv.style.display = 'none'; return; } const r = artImg.getBoundingClientRect(); if (!r.width) return;
  const D = Math.round(Math.min(innerWidth, innerHeight) * 0.36), B = Math.round(D * Math.min(2, devicePixelRatio || 1)); if (lpCv.width !== B) { lpCv.width = lpCv.height = B; lpCv.style.width = lpCv.style.height = D + 'px'; }
  lpCv.style.transform = `translate(${r.left + LP.x * r.width - D / 2}px,${r.top + LP.y * r.height - D / 2}px)`; lpCv.style.display = 'block'; artImg.style.cursor = 'none';
  const nw = artImg.naturalWidth, nh = artImg.naturalHeight, sw = D / (LP.z * r.width / nw), sx = LP.x * nw - sw / 2, sy = LP.y * nh - sw / 2, k = B / sw, g = lpG;/* (sw: the picture's own pixels across the glass) */
  g.fillStyle = '#e5e0d4'; g.fillRect(0, 0, B, B); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(nw, sx + sw), y1 = Math.min(nh, sy + sw); if (x1 > x0 && y1 > y0) g.drawImage(artImg, x0, y0, x1 - x0, y1 - y0, (x0 - sx) * k, (y0 - sy) * k, (x1 - x0) * k, (y1 - y0) * k);
  let q = g.createRadialGradient(B / 2, B / 2, B * 0.3, B / 2, B / 2, B / 2); q.addColorStop(0, 'rgba(20,16,10,0)'); q.addColorStop(0.82, 'rgba(20,16,10,.07)'); q.addColorStop(1, 'rgba(20,16,10,.42)'); g.fillStyle = q; g.fillRect(0, 0, B, B);/* (the lens's edge) */
  q = g.createRadialGradient(B * 0.33, B * 0.27, 0, B * 0.33, B * 0.27, B * 0.32); q.addColorStop(0, 'rgba(255,255,255,.18)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, B, B); }/* (a glint) */
function lpAt(e) { const r = artImg.getBoundingClientRect(); if (!r.width) return; LP.x = clamp((e.clientX - r.left) / r.width, 0, 1); LP.y = clamp((e.clientY - r.top) / r.height, 0, 1); }
function lpOff() { LP.on = false; LP.off = false; LP.wh = 0; lpCv.style.display = 'none'; artImg.style.cursor = ''; }
function lpPad(dt) { const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null; if (!gp) return; const dz = v => Math.abs(v || 0) < 0.15 ? 0 : v, ax = dz(gp.axes[2]), ay = dz(gp.axes[3]); if (!ax && !ay) return;
  LP.x = clamp(LP.x + ax * dt * 0.5, 0, 1); LP.y = clamp(LP.y + ay * dt * 0.5, 0, 1); lpDraw(); }
addEventListener('pointermove', e => { if (!lpOK()) return; if (!LP.on) { if (LP.off) return; LP.on = true; }/* (the glass comes by itself the moment the mouse moves over a gallery painting; M puts it away) */
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (er) {} const r = artImg.getBoundingClientRect(); if (r.width) { LP.x = clamp(LP.x + e.movementX / r.width, 0, 1); LP.y = clamp(LP.y + e.movementY / r.height, 0, 1); } }/* (the game holds the mouse while you play: let it go, so the glass is the cursor) */
  else lpAt(e); lpDraw(); }, true);
addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !PF.on || !PF.a || !PF.a.gal || PF.phase !== 'hold') return; const r = artImg.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; LP.on = true; lpAt(e); lpDraw(); }, true);/* (touch: a finger on the painting brings the glass) */
addEventListener('wheel', e => { if (!LP.on || !lpOK()) return; e.preventDefault(); e.stopImmediatePropagation(); LP.wh += e.deltaY; if (Math.abs(LP.wh) < 60) return; LP.z = clamp(LP.z - Math.sign(LP.wh) * 0.5, 2, 5); LP.wh = 0; lpDraw(); }, { passive: false, capture: true });
addEventListener('resize', () => { if (LP.on) requestAnimationFrame(lpDraw); });
artImg.addEventListener('load', () => { if (LP.on) lpDraw(); });
window.__mikoArt = { PF, LP, ART_FOCUS, lpDraw, focus: a => focusArt(a) };/* (tests) */
function focusArt(a) { PF.on = true; PF.a = a; PF.phase = 'out'; PF.capT = undefined; artClear(true, true);/* (the clear painting on its paper at once, the moment it's chosen; the camera's dip and cut happen under it) */ PF.look.copy(camera.position).addScaledVector(camera.getWorldDirection(_fw), 3); S.camOut = paintCam; dog.sitReq = true;
  const [, ti, ar, yr] = REAL[a.k] || [0, '', '', '']; artCap.innerHTML = `<div style="font-size:min(5vw,38px);font-weight:600;letter-spacing:-.01em">${ti}</div><div style="font-weight:600;letter-spacing:.18em;font-size:12px;color:#ffc96b;margin-top:8px">${ar.toUpperCase()} · ${yr}</div>`;
  artPr.style.opacity = 0; muffle(true); setRadioDuck(0.3); }
function unfocusArt() { if (!PF.on || PF.phase === 'leave') return; PF.phase = 'leave'; lpOff(); artCap.style.opacity = 0; artClear(false); }
function finishUnfocus() { artClear(false); lpOff(); PF.on = false; PF.a = null; PF.capT = undefined; artCap.style.opacity = 0; S.camOut = null; S.camSnap = true; dog.sitReq = false; camera.near = 0.05; camera.updateProjectionMatrix(); muffle(false); setRadioDuck(1); DIP.to = 0; DIP.k = 2.8; }
/* never stuck: home, flying, a ride, or anything else taking the camera ends the look, label and all (the alley's own tick stops once she's away) */
setInterval(() => { if (PF.on && (S.indoor || S.fly || dog.ride || S.camOut !== paintCam)) { finishUnfocus(); DIP.v = 0; compMat.uniforms.fade.value = 0; } else if (!PF.on && artCap.style.opacity !== '0') artCap.style.opacity = 0; }, 200);
addEventListener('keydown', e => {
  if (!document.body.classList.contains('playing') || S.indoor || S.menuOpen) return;
  if (PF.on && PF.a && PF.a.gal && PF.phase !== 'leave') { const k = e.code, stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };/* (the gallery's magnifier: M, then the arrows and - +) */
    if (k === 'KeyM') { if (!e.repeat) { LP.on = !LP.on; LP.off = !LP.on; lpDraw(); } return stop(); }/* (M: away and back; it stays where the cursor is) */
    if (LP.on) { const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], zz = { Equal: 1, NumpadAdd: 1, Minus: -1, NumpadSubtract: -1 }[k];
      if (a) { const r = artImg.getBoundingClientRect(); LP.x = clamp(LP.x + a[0] * 36 / (r.width || 1), 0, 1); LP.y = clamp(LP.y + a[1] * 36 / (r.height || 1), 0, 1); lpDraw(); return stop(); }
      if (zz) { LP.z = clamp(LP.z + zz * 0.5, 2, 5); lpDraw(); return stop(); } } }
  if (PF.on) { if (e.code === 'KeyX' || e.code === 'KeyC' || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) { unfocusArt(); if (e.code === 'KeyX' || e.code === 'KeyC') { e.preventDefault(); e.stopImmediatePropagation(); } } return; }
  if (e.code === 'KeyX' && !e.repeat && PF.cand) { focusArt(PF.cand); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
// ---------------------------------------------------------------- in memory: the corner of Place d'Youville and Rue du Port, at the foot of the turret of the
// building that burned. Bouquets left against the wall, jar candles, a few cards. Walk up and press X to pay respect: Miko sits facing the flowers
// and bows his head, everything on screen fades away, the town goes almost silent, and the camera drifts slowly round him and the flowers.
// Any step ends it and the camera eases back. (Frame: origin on the sidewalk just off the corner, v out to the street, the wall behind at -v.)
const RESP = { on: false, t: 0, st: null, a0: 0, look: new THREE.Vector3(), tgt: new THREE.Vector3(), cam: new THREE.Vector3() };
const WRAP = new THREE.ConeGeometry(1, 1, 7, 1, true).rotateX(PI).translate(0, 0.5, 0);/* a paper cone, open end up */
/* Place Jacques-Cartier alive (owner, 2026-11-30): the terraces' diners (more at lunch and dinner, the evening peak full), a waiter now and then,
   photographers, friends and kids about the square (with the town's crowd by the hour), and the big signs over it: words on the rooflines and two
   scrolling tickers, all one mesh (world.js pjcAlive lays it all out: DETAILS.pjc). The people are the town's flat people: no draw of their own */
const PJOCC = { v: 1 }, PJO = [[0, 0.12], [6, 0.05], [8, 0.3], [11, 0.55], [12.5, 0.9], [14, 0.7], [16, 0.55], [18, 0.85], [19.5, 1], [22, 0.95], [23.5, 0.55], [24, 0.12]];
const pjOcc = h => { for (let i = 1; i < PJO.length; i++) if (h <= PJO[i][0]) { const [a, ka] = PJO[i - 1], [b, kb] = PJO[i]; return ka + (kb - ka) * (h - a) / (b - a); } return 0.12; };
ev('pjc', 275, -362, 180, 125, K => { const P = DETAILS.pjc; if (!P) return {}; const X = K.F.x, Z = K.F.z, low = QUAL.low, gate = k => { const e = EVB.cur[EVB.cur.length - 1]; if (e) e.k = k; };
  P.seats.forEach((q, i) => { if (low && i % 3) return; const n0 = EVB.cur.length; K.person(q[0] - X, q[1] - Z, q[2], 'chair'); if (EVB.cur.length > n0) { gate(q[3] * 0.97); EVB.cur[EVB.cur.length - 1].occ = 1; } });/* (the hour's share of the seats taken) */
  P.wait.forEach((q, i) => { if (low && i % 2) return; const n0 = EVB.cur.length; K.person(q[0] - X, q[1] - Z, q[2], 'stand', { shirt: 0xf2f0ea, pants: 0x15151a }); if (EVB.cur.length > n0) { gate(0.35 + ((i * 0.618) % 1) * 0.6); EVB.cur[EVB.cur.length - 1].occ = 1; } });
  P.stand.forEach((q, i) => { if (low && i % 2) return; const [x, z, yaw, k, kind] = q, y = heightAt(x, z);
    if (kind === 'stand') { const n0 = EVB.cur.length; K.person(x - X, z - Z, yaw, 'stand'); if (EVB.cur.length > n0) gate(k); return; }
    const kid = kind === 'kid', s = kid ? 0.62 : 0.96 + (i % 3) * 0.04;/* a photographer, phone up at the column or the show; a kid, small */
    EVB.cur.push({ mk: () => new Body(seeded(Math.floor(x * 131 + z * 977) ^ 0x5bd1), { ult: 0, set: 'ev', s, scarf: false, prop: kid ? null : 'phone' }), bd: null, x, y, z, yaw, clip: kid ? 'clap' : 'idlePhone', grass: false, mus: 0, ph: (x * 7.3 + z * 3.1) % TAU, k }); });
  const st = { mat: null };
  if (P.big.length) { const RH = 96, AWB = 2048, n = P.big.length, cv = mkCanvas(AWB, RH * n), g = cv.getContext('2d');
    const pos = [], uv = [], fx = [], idx = []; let nv = 0;
    P.big.forEach((b, i) => { const y0 = i * RH, tick = b.kind === 'tick', w = tick ? AWB : Math.min(AWB, Math.round(RH * b.w / b.h)); g.save(); g.beginPath(); g.rect(0, y0, AWB, RH); g.clip();
      if (tick) { g.fillStyle = '#07080c'; g.fillRect(0, y0, AWB, RH); g.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < AWB; x += 6) g.fillRect(x, y0, 1, RH); }/* (an LED board: dark, its pixel grid) */
      g.font = (tick ? '700 ' : '900 ') + Math.round(RH * (tick ? 0.62 : 0.7)) + 'px ' + (tick ? '"Bebas Neue","DIN Condensed",Impact,sans-serif' : '"Archivo Black","Arial Black",Impact,sans-serif'); g.textBaseline = 'middle';
      const tw = g.measureText(b.txt).width, kx = tick ? AWB / tw : Math.min(1, (w - RH * 0.4) / tw); g.translate(tick ? 0 : w / 2, y0 + RH / 2); g.scale(kx, 1); g.textAlign = tick ? 'left' : 'center';
      for (const [blur, col, a] of [[RH * 0.22, b.c2, 0.9], [RH * 0.08, b.c1, 1], [0, '#ffffff', 0.9]]) { g.shadowColor = col; g.shadowBlur = blur; g.globalAlpha = a; g.fillStyle = blur ? col : '#fff8ee'; if (!blur) { g.lineWidth = RH * 0.03; g.strokeStyle = b.c1; g.strokeText(b.txt, 0, 0); } g.fillText(b.txt, 0, 0); }
      g.restore();
      const u1 = tick ? (RH * b.w / b.h) / AWB : w / AWB, v0 = 1 - (y0 + RH - 1) / (RH * n), v1 = 1 - (y0 + 1) / (RH * n), Q = (a, yy) => [b.x + b.tx * a, yy, b.z + b.tz * a];
      for (const [p, q] of [[Q(-b.w / 2, b.y), [0, v0]], [Q(b.w / 2, b.y), [u1, v0]], [Q(b.w / 2, b.y + b.h), [u1, v1]], [Q(-b.w / 2, b.y + b.h), [0, v1]]]) { pos.push(...p); uv.push(...q); fx.push(tick ? -0.035 : 0, tick ? 0 : 1); }
      idx.push(nv, nv + 1, nv + 2, nv, nv + 2, nv + 3); nv += 4; });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('sfx', new THREE.Float32BufferAttribute(fx, 2)); geo.setIndex(idx);
    const tex = canvasTex(cv); tex.wrapS = THREE.RepeatWrapping; tex.needsUpdate = true;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5) }), U = { uT: { value: 0 } };
    m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT; sh.vertexShader = 'attribute vec2 sfx;uniform float uT;varying float vCh;varying float vCx;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x+=uT*sfx.x;vCh=sfx.y;vCx=uv.x;');
      sh.fragmentShader = 'uniform float uT;varying float vCh;varying float vCx;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=1.0+vCh*(0.55*smoothstep(0.82,1.0,sin(vCx*48.0-uT*5.0))-0.08*step(0.985,fract(sin(floor(uT*9.0)*12.9898)*4375.85)));'); };/* (the tickers scroll; the roof words chase and catch a flicker now and then) */
    m.customProgramCacheKey = () => 'pjcBig'; const me = new THREE.Mesh(geo, m); me.renderOrder = 3; me.frustumCulled = false; scene.add(me); st.U = U; st.me = me; }
  return st; }, (st, dt, t) => { if (st.U) { st.U.uT.value = t; const k = S.noAlive ? 0 : (TOD.lampK ?? 1); st.me.visible = k > 0.02; st.me.material.opacity = k; }/* (the owner's choice of 2026-12-24: the roof words and tickers belong to the Alive layer and light up at dusk) */ PJOCC.v = pjOcc(CLK.h) * (QUAL.low ? 0.7 : 1) * ((GROUND_SNOW.value || 0) > 0.3 ? 0.06 : 1);/* (in the snow the terraces stand empty, but for one or two) */ });
/* the two terraces of the Marché Bonsecours (js/marche.js): the town's flat people on their stools, by the same hours as the square's */
ev('marche', 385, -475, 180, 90, K => { const X = K.F.x, Z = K.F.z; MARCHE.seats.forEach((q, i) => { if (QUAL.low && i % 3) return; const n0 = EVB.cur.length; K.person(q[0] - X, q[1] - Z, q[2], 'chair'); if (EVB.cur.length > n0) { const e = EVB.cur[EVB.cur.length - 1]; e.k = q[3] * 0.97; e.occ = 1; } }); return {}; }, () => { PJOCC.v = pjOcc(CLK.h) * (QUAL.low ? 0.7 : 1) * ((GROUND_SNOW.value || 0) > 0.3 ? 0.06 : 1);/* (in the snow the terraces stand empty, but for one or two) */ });
// ---------------------------------------------------------------- a western being shot on the corner lot of Rue Saint-Pierre and Rue des Récollets
/* (owner, 2026-12-01: "the corner/empty plot of rue saint piere and rue des recollets, i want a movie set of people moving and working shooting an old
   western movie"). Frame (world.js WEST): v in from Rue Saint-Pierre along Rue des Récollets, u across to the neighbour's wall (+u). Dirt over the lot; a
   false-front street (general store, saloon, sheriff, bank) on a boardwalk faces Récollets, plywood and braces behind it; a water tower by Saint-Pierre.
   The crew and the camera on its dolly face it from the Récollets side, the monitor village under a tent by the barrier, the trailers in the lot's arm.
   The take on a loop (WST): reset, places, quiet on set, the slate, action (a standoff, a rider trotting through, a tumbleweed thrown in), cut. Miko in
   the shot: cut, a laugh, waved off. Shooting 8:00 to 19:00; at night the gear is packed away and a guard walks round with a flashlight. The people are the
   town's flat people (one draw for all); the set one merged batch, the gear another, its lit faces a third, the signs one texture */
const WST = { ph: 'reset', t: 0, take: 7, sc: 12, dv: 17.5, hold: 0, chat: 3, wait: 0, n: 0 }; window.__mikoWest = WST;/* (tests: the take's phase) */
const aDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const shade = (c, k) => (Math.min(255, Math.round(((c >> 16) & 255) * k)) << 16) | (Math.min(255, Math.round(((c >> 8) & 255) * k)) << 8) | Math.min(255, Math.round((c & 255) * k));
/* a Google font for a painted texture: the fallback drawn first, painted again once the face is in */
const GFL = {}; function gFont(fam, w = 400) { if (GFL[fam]) return GFL[fam]; return GFL[fam] = new Promise(res => { setTimeout(res, 7000); try { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + fam.replace(/ /g, '+') + ':wght@' + w + '&display=block'; l.onload = () => document.fonts.load(w + ' 40px "' + fam + '"').then(res, res); l.onerror = res; document.head.appendChild(l); } catch (e) { res(); } }); }
/* the set's calls (quiet on set, action, cut): bubbles of their own over whoever calls, seen from round the set (the town's talk keeps its one bubble) */
const WCALL = [], wstEl = [];
function wstCall(P, txt, life = 2.4) { if (!P || !P.b) return; for (let i = WCALL.length - 1; i >= 0; i--) if (WCALL[i].P === P) WCALL.splice(i, 1); WCALL.push({ P, txt, t: 0, life }); if (WCALL.length > 2) WCALL.shift(); }
function wstBubbles(dt, on) { while (wstEl.length < 2) { const d = document.createElement('div'); d.className = 'talk'; d.style.opacity = 0; d.style.width = 'max-content'; d.innerHTML = '<b class="who"></b><span class="say"></span>'; document.body.appendChild(d); wstEl.push(d); }
  for (let i = WCALL.length - 1; i >= 0; i--) if ((WCALL[i].t += dt) > WCALL[i].life) WCALL.splice(i, 1);
  const ok = on && document.body.classList.contains('playing') && !S.indoor && !S.cine && !S.menuOpen && !S.camOut;
  wstEl.forEach((d, i) => { const it = WCALL[i], b = it && it.P.b; if (!ok || !it || b.slot < 0 || b.px === undefined) { d.style.opacity = 0; return; }
    if (d.dataset.txt !== it.txt) { d.lastChild.textContent = it.txt; d.dataset.txt = it.txt; }
    _p.set(b.px, b.py + (it.P.seat ? 1.45 : 2.15) * (b.s || 1), b.pz); const far = _p.distanceTo(camera.position); _p.project(camera); if (_p.z > 1 || far > 60) { d.style.opacity = 0; return; }
    const x = (_p.x * 0.5 + 0.5) * innerWidth, y = (-_p.y * 0.5 + 0.5) * innerHeight, hw = boxOf(d, 160, 50).w / 2 + 12;
    floatAt(d, Math.max(hw, Math.min(innerWidth - hw, x)), Math.max(80, y)); d.style.opacity = Math.max(0, Math.min(1, it.t / 0.25, (it.life - it.t) / 0.4)); }); }
/* what the crew, the cast and the guard say to Miko (npclife.js's talk: X by anyone) */
const WLINES = { film: { a: ["We're shooting a western. Yee-haw, I guess.", "It's all plywood. Go round the back and see.", "The tumbleweed is from a garden centre. Shh.", "Coffee's by the barrier. Don't tell the director.", "We lose the light at seven.", "Nice ears. You should be in pictures.", "Take after take. The horse gets it right every time."], m: ["Call time was six. I'm still asleep."], e: ["Last setup of the day. Fingers crossed."] },
  actor: { a: ["I'm the bad guy. I'm very nice in real life.", "Ten paces, then I point. That's the whole part.", "These boots were made for someone else.", "Don't look at the camera. That's my only note.", "Is it lunch yet?"] },
  extra: { a: ["I'm townsperson three. Big day.", "I walk past the saloon. Again. And again.", "My hat itches. Authentic, they say.", "I've been an extra in nine films. Always walking."] },
  director: { a: ["You've got a face for the big screen.", "Westerns are back. I can feel it.", "Once more from the top. Kidding. Mostly.", "Stay off my street and we're friends."] },
  rolling: { a: ["Shh. We're rolling.", "Not now, sweetie. Camera's rolling.", "Quiet on set means you too."] },
  guard: { a: ["Set's closed for the night.", "Nothing to see. Just plywood and a water tower.", "They shoot again at eight."] } };
ev('western', -98, 300, 211.01, 120, K => { const { W, F } = K, low = QUAL.low, B = K.SB, G = (u, v) => K.Y(u, v);
  Object.assign(LINES, WLINES);
  const GR = new Batch({ single: true }), DG = new Batch({ single: true });/* the crew's gear (packed away at night) and its lit faces (soft boxes, monitors, the mirror's bulbs) */
  const put = (Bt, geo, u, y, v, sx, sy, sz, c, rx = 0, ry = 0, rz = 0, k = 1) => K.put(Bt, geo, u, y, v, sx, sy, sz, c, rx, ry, rz, k), rod = (Bt, a, b, r, c) => K.rod(Bt, CYL6, a, b, r, c);
  const WOOD = 0x8a6440, WOOD2 = 0x6a4a30, PLY = 0xcdb48a, STUD = 0xb89a68, DARK = 0x18161a, GLASS = 0x20262a, STEEL = 0x8a8c90, BLK = 0x1e1e22, UF = 3.57;
  const face = (u, v, tu, tv) => Math.atan2(tu - u, tv - v);
  // ---- the dirt laid over the lot: one mesh on the ground, ruts down the street, hoofprints, ragged edges
  { const U0 = -9.3, U1 = 8.7, V0 = -0.9, V1 = 33.6, NU = 18, NV = 34, pos = [], uv = [], idx = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = U0 + (U1 - U0) * i / NU, v = V0 + (V1 - V0) * j / NV, [x, z] = W(u, v); pos.push(x, heightAt(x, z) + 0.045, z); uv.push(i / NU, j / NV); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tex = cvTex(512, 1024, (c, w, h) => { const X = u => (u - U0) / (U1 - U0) * w, Yv = v => h - (v - V0) / (V1 - V0) * h; c.fillStyle = '#9a7c56'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const s = rnd(); c.fillStyle = s < 0.5 ? 'rgba(120,92,60,0.35)' : s < 0.8 ? 'rgba(184,156,116,0.35)' : 'rgba(90,70,48,0.4)'; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
      c.globalAlpha = 0.22; c.strokeStyle = '#6a5034'; for (const u of [-2.2, -0.6, 0.3]) { c.lineWidth = 6 + rnd() * 5; c.beginPath(); for (let v = V0; v < V1; v += 1) { const x = X(u + Math.sin(v * 0.4 + u) * 0.15); v === V0 ? c.moveTo(x, Yv(v)) : c.lineTo(x, Yv(v)); } c.stroke(); }
      c.globalAlpha = 0.35; c.fillStyle = '#5e4630'; for (let v = 4; v < 33; v += 0.55) { const x = X(0.7 + (rnd() - 0.5) * 0.3) + (((v * 1.8) | 0) % 2 ? 5 : -5); c.beginPath(); c.ellipse(x, Yv(v), 4, 5, 0, 0, TAU); c.fill(); }/* the horse's track */
      c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 700; i++) { const e = rnd() * 4, s = rnd(); let x, y; if (s < 0.25) { x = rnd() * w; y = rnd() * 14; } else if (s < 0.5) { x = rnd() * w; y = h - rnd() * 14; } else if (s < 0.75) { x = rnd() * 14; y = rnd() * h; } else { x = w - rnd() * 14; y = rnd() * h; } c.beginPath(); c.arc(x, y, 3 + e * 3, 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'source-over'; });
    const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const me = new THREE.Mesh(g, m); me.renderOrder = 1; scene.add(me); }
  // ---- the false fronts on their boardwalk: [v0, v1, height, paint, trim, kind]; the boardwalk steps up the lot in 1.2 m lengths
  const BW0 = 9, bwTop = v => { const s = Math.floor((Math.max(BW0, Math.min(31.39, v)) - BW0) / 1.2), a = BW0 + s * 1.2; return Math.max(G(1.45, a), G(1.45, a + 1.2), G(3.5, a), G(3.5, a + 1.2) - 0.06) + 0.14; };
  for (let a = BW0; a < 31.4; a += 1.2) { const t = bwTop(a + 0.1), g0 = Math.min(G(1.45, a), G(1.45, a + 1.2), G(3.5, a), G(3.5, a + 1.2)) - 0.25;
    for (let k = 0; k < 6; k++) put(B, BOXB, 2.5, g0, a + 0.1 + k * 0.2, 2.1, t - g0, 0.19, k % 2 ? 0x86643f : 0x7a5a3a); put(B, BOXB, 1.43, g0, a + 0.6, 0.06, t - g0 - 0.02, 1.2, WOOD2); K.obb(2.5, a + 0.6, 1.07, 0.6, t, t - 2); }
  const FAC = [[9.1, 14.5, 5.8, 0x6e8466, 0xe8dcc0, 'store'], [14.9, 22.7, 7.6, 0x9a4630, 0xead8b4, 'saloon'], [23.1, 27.7, 5.1, 0xc8b088, 0x5a3a22, 'sheriff'], [28.1, 31.4, 6.3, 0x566878, 0xe0d8c8, 'bank']];
  const SIGNS = [];/* [u, y, v, w, h, normal u, normal v, atlas rect] */
  for (const [v0, v1, H, col, tr, k] of FAC) { const vm = (v0 + v1) / 2, w = v1 - v0, yb = Math.min(G(UF, v0), G(UF, v1), G(UF, vm)) - 0.2, top = yb + 0.2 + H, gy = bwTop(vm);
    put(B, BOXB, UF + 0.03, yb, vm, 0.06, top - yb, w, col); put(B, BOXB, UF + 0.09, yb, vm, 0.06, top - yb, w - 0.02, PLY);/* the painted front, the plywood behind it */
    for (let y = gy + 0.3; y < top - 0.45; y += 0.3) put(B, BOXB, UF - 0.005, y, vm, 0.02, 0.025, w - 0.2, shade(col, 0.78));/* lap siding */
    for (const s of [-1, 1]) put(B, BOXB, UF - 0.03, yb, vm + s * (w / 2 - 0.08), 0.07, top - yb, 0.16, tr);
    put(B, BOXB, UF - 0.14, top - 0.42, vm, 0.32, 0.24, w + 0.24, tr); put(B, BOXB, UF - 0.08, top - 0.18, vm, 0.2, 0.18, w + 0.12, shade(tr, 0.85));/* the cornice */
    if (k === 'saloon') { put(B, BOXB, UF - 0.02, top - 0.05, vm, 0.06, 0.7, w * 0.42, col); put(B, BOXB, UF - 0.1, top + 0.6, vm, 0.22, 0.14, w * 0.42 + 0.16, tr); }/* the stepped crown */
    const win = (v, y, ww, wh, bars) => { put(B, BOXB, UF - 0.02, y, v, 0.03, wh, ww, GLASS); put(B, BOXB, UF - 0.07, y - 0.09, v, 0.12, 0.09, ww + 0.24, tr); put(B, BOXB, UF - 0.05, y + wh, v, 0.08, 0.12, ww + 0.22, tr);
      for (const s of [-1, 1]) put(B, BOXB, UF - 0.05, y, v + s * (ww / 2 + 0.04), 0.07, wh, 0.09, tr); put(B, BOXB, UF - 0.04, y, v, 0.04, wh, 0.04, tr); put(B, BOXB, UF - 0.04, y + wh / 2, v, 0.04, 0.04, ww, tr);
      if (bars) for (let i = -2; i <= 2; i++) put(B, CYLB, UF - 0.08, y, v + i * ww / 5.2, 0.014, wh, 0.014, 0x2a2a2a); };
    const door = (v, dw, dh, c) => { put(B, BOXB, UF - 0.025, gy, v, 0.04, dh, dw, c); put(B, BOXB, UF - 0.07, gy + dh, v, 0.1, 0.14, dw + 0.3, tr); for (const s of [-1, 1]) put(B, BOXB, UF - 0.06, gy, v + s * (dw / 2 + 0.06), 0.08, dh, 0.12, tr); };
    if (k === 'store') { door(vm, 1.1, 2.3, 0x3a2a1c); win(vm - 1.75, gy + 0.55, 1.6, 1.7); win(vm + 1.75, gy + 0.55, 1.6, 1.7); win(vm - 1.3, gy + 3.0, 0.9, 1.2); win(vm + 1.3, gy + 3.0, 0.9, 1.2); SIGNS.push([UF - 0.09, top - 1.25, vm, 4.4, 0.62, 'store']); }
    if (k === 'saloon') { put(B, BOXB, UF - 0.01, gy, vm, 0.03, 2.4, 1.5, DARK); for (const s of [-1, 1]) put(B, BOXB, UF - 0.22, gy + 0.55, vm + s * 0.38, 0.04, 1.0, 0.7, 0xc89a5a, 0, s * 0.35);/* the swinging doors, ajar */
      put(B, BOXB, UF - 0.07, gy + 2.4, vm, 0.1, 0.14, 1.8, tr); win(vm - 2.4, gy + 0.6, 1.4, 1.6); win(vm + 2.4, gy + 0.6, 1.4, 1.6); for (const dv of [-2.6, 0, 2.6]) win(vm + dv, gy + 3.35, 0.9, 1.5);
      SIGNS.push([UF - 0.1, top - 1.45, vm, 5.4, 0.9, 'saloon']); }
    if (k === 'sheriff') { door(vm - 1.1, 1.0, 2.2, 0x4a3020); win(vm + 1.0, gy + 0.8, 1.2, 1.1, 1); SIGNS.push([UF - 0.09, top - 1.25, vm, 3.4, 0.75, 'sheriff'], [UF - 0.04, gy + 1.0, vm + 2.05, 0.42, 0.6, 'wanted']); }
    if (k === 'bank') { door(vm, 1.4, 2.4, 0x2a2420); win(vm, gy + 3.2, 1.0, 1.2); SIGNS.push([UF - 0.09, top - 1.2, vm, 2.2, 0.7, 'bank']); }
    /* a porch roof on posts (the store), the saloon's balcony on its posts */
    if (k === 'store') { put(B, BOXB, 2.5, gy + 2.78, vm, 2.35, 0.07, w + 0.1, 0x5e4e3e, 0, 0, 0.1); for (let v = v0 + 0.25; v <= v1 - 0.2; v += (w - 0.5) / 2) { put(B, BOXB, 1.55, bwTop(v), v, 0.12, gy + 2.7 - bwTop(v), 0.12, WOOD); K.obb(1.55, v, 0.08, 0.08, gy + 2.7, gy - 1); } }
    if (k === 'saloon') { const by = gy + 2.95; put(B, BOXB, 2.5, by, vm, 2.3, 0.12, w, WOOD2); for (let v = v0 + 0.25; v <= v1 - 0.2; v += (w - 0.5) / 3) { put(B, BOXB, 1.55, bwTop(v), v, 0.13, by - bwTop(v), 0.13, WOOD); K.obb(1.55, v, 0.08, 0.08, by, gy - 1); put(B, BOXB, 1.5, by + 0.12, v, 0.07, 0.95, 0.07, WOOD); }
      put(B, BOXB, 1.5, by + 1.02, vm, 0.09, 0.07, w, WOOD); for (let v = v0 + 0.3; v < v1 - 0.2; v += 0.22) put(B, BOXB, 1.5, by + 0.12, v, 0.04, 0.9, 0.04, 0xd8c8a8); }
    K.obb(UF + 0.06, vm, 0.08, w / 2, top, yb);
    /* round the back: the plywood's seams, studs, stringers, raking braces down to sandbags */
    for (let v = v0 + 1.22; v < v1 - 0.1; v += 1.22) put(B, BOXB, UF + 0.125, yb, v, 0.01, top - yb, 0.025, 0x9a845e); put(B, BOXB, UF + 0.125, yb + 2.64, vm, 0.01, 0.025, w, 0x9a845e);
    for (const y of [1.3, (top - yb) * 0.62]) put(B, BOXB, UF + 0.19, yb + y, vm, 0.05, 0.1, w, STUD);
    for (let v = v0 + 0.3; v <= v1 - 0.25; v += Math.max(1.5, (w - 0.55) / Math.round((w - 0.55) / 1.9))) { const hy = yb + (top - yb) * 0.66, fu = UF + 2.0 + (top - yb) * 0.08, fy = G(fu, v);
      put(B, BOXB, UF + 0.19, yb, v, 0.05, top - yb - 0.05, 0.1, STUD); rod(B, [UF + 0.2, hy, v], [fu, fy + 0.05, v], 0.045, STUD); rod(B, [UF + 0.2, yb + 1.3, v], [UF + 1.35, fy + 0.05, v], 0.04, STUD);
      put(B, BOXB, fu + 0.05, fy - 0.02, v, 0.55, 0.16, 0.34, 0xb8a47a, 0, 0.2); put(B, BOXB, fu - 0.05, fy + 0.13, v + 0.04, 0.5, 0.14, 0.32, 0xa8946a, 0, -0.15); } }
  // ---- the street's dressing: a trough, hitching rails, barrels, hay, a wagon wheel, a bench; the water tower by Saint-Pierre
  { const g = G(1.0, 12.6); put(B, BOXB, 1.0, g, 12.6, 0.55, 0.52, 1.8, WOOD2); put(B, BOXB, 1.0, g + 0.44, 12.6, 0.42, 0.04, 1.66, 0x4a6a72); K.obb(1.0, 12.6, 0.3, 0.92, g + 0.52, g - 1);
    for (const v of [17.0, 20.6]) { const gh = G(0.95, v); for (const s of [-0.8, 0.8]) put(B, CYLB, 0.95, gh, v + s, 0.06, 1.0, 0.06, WOOD); put(B, BOXB, 0.95, gh + 0.92, v, 0.09, 0.09, 1.8, WOOD); K.obb(0.95, v, 0.07, 0.9, gh + 1, gh - 1); }
    for (const [u, v] of [[3.05, 14.65], [3.25, 15.2], [2.95, 31.0]]) { const y = bwTop(v); put(B, CYLB, u, y, v, 0.3, 0.86, 0.3, 0x7a5232); for (const h of [0.14, 0.7]) put(B, CYLB, u, y + h, v, 0.31, 0.05, 0.31, 0x3a3a3a); K.obb(u, v, 0.3, 0.3, y + 0.86, y - 1); }
    for (const [u, v, r, h] of [[0.9, 29.6, 0.2, 0], [0.9, 30.8, -0.1, 0], [0.95, 30.2, 0.05, 0.46], [6.6, 3.4, 0.6, 0], [-2.3, 33.0, 1.4, 0]]) { const y = G(u, v) + h; put(B, BOXB, u, y, v, 0.5, 0.46, 1.0, 0xc8a860, 0, r); for (const s of [-0.25, 0.25]) put(B, BOXB, u, y, v, 0.52, 0.47, 0.03, 0x8a7448, 0, r); if (!h) K.obb(u, v, 0.45, 0.55, y + 0.46 + (u < 1 && v > 30 && v < 30.5 ? 0.46 : 0), y - 1, r); }
    { const y = bwTop(10.2) + 0.62, u = 3.35, v = 10.2; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; put(B, BOXB, u, y + Math.cos(a) * 0.58, v + Math.sin(a) * 0.58, 0.06, 0.27, 0.06, 0x5a3a22, a, 0, 0); } for (let i = 0; i < 7; i++) { const a = i / 7 * PI; rod(B, [u, y - Math.cos(a) * 0.56, v - Math.sin(a) * 0.56], [u, y + Math.cos(a) * 0.56, v + Math.sin(a) * 0.56], 0.02, 0x6a4a2a); } put(B, CYL, u, y, v, 0.09, 0.08, 0.09, 0x4a2a18, 0, 0, PI / 2); }/* a wagon wheel against the store */
    { const v = 25.3, y = bwTop(v); put(B, BOXB, 3.2, y + 0.42, v, 0.4, 0.06, 1.6, WOOD); for (const s of [-0.7, 0.7]) put(B, BOXB, 3.2, y, v + s, 0.36, 0.42, 0.07, WOOD2); put(B, BOXB, 3.42, y + 0.45, v, 0.05, 0.5, 1.6, WOOD); }
    /* the water tower: four raking legs braced, a staved tank in hoops, a cone roof, a spout */
    const tu = 4.85, tv = 5.5, gt = Math.max(G(tu - 1.3, tv - 1.3), G(tu + 1.3, tv + 1.3), G(tu - 1.3, tv + 1.3), G(tu + 1.3, tv - 1.3)), ty = gt + 5.0;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const fu = tu + a * 1.35, fv = tv + b * 1.35; rod(B, [fu, G(fu, fv) - 0.1, fv], [tu + a * 1.0, ty, tv + b * 1.0], 0.11, 0x5e4430); K.obb(fu, fv, 0.15, 0.15, ty, G(fu, fv) - 1); }
    for (const h of [1.6, 3.3]) { const k = 1.35 - (h / 5) * 0.35; for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { rod(B, [tu + a * k, gt + h, tv + b * k], [tu + c * k, gt + h, tv + d * k], 0.04, 0x6a5038); rod(B, [tu + a * k, gt + h, tv + b * k], [tu + c * (k - 0.17), gt + h + 1.6, tv + d * (k - 0.17)], 0.03, 0x6a5038); } }
    put(B, BOXB, tu, ty, tv, 2.3, 0.14, 2.3, 0x5e4430); put(B, CYLB, tu, ty + 0.14, tv, 1.45, 2.6, 1.45, 0x9a7048); for (const h of [0.35, 1.2, 2.05]) put(B, CYLB, tu, ty + 0.14 + h, tv, 1.48, 0.07, 1.48, 0x2e2a26);
    put(B, CONEB, tu, ty + 2.74, tv, 1.62, 1.0, 1.62, 0x5a4a3a); rod(B, [tu - 1.2, ty + 0.5, tv], [tu - 2.3, ty - 0.6, tv], 0.07, 0x3a3432); for (let h = 0.3; h < 5; h += 0.35) put(B, BOXB, tu + 1.42, gt + h, tv, 0.05, 0.04, 0.5, 0x4a3a2a); for (const s of [-0.25, 0.25]) put(B, BOXB, tu + 1.42, gt, tv + s, 0.05, 5.1, 0.05, 0x4a3a2a); }
  // ---- the barrier at Saint-Pierre (stays at night): sawhorses, cones, an A-frame sign; cones along Récollets
  { for (const u0 of [-7.6, -5.6]) { const v = -0.45, g = G(u0, v); for (const s of [-0.8, 0.8]) for (const t of [-0.18, 0.18]) rod(B, [u0 + s, g + 0.95, v], [u0 + s, g - 0.02, v + t], 0.025, 0xe8e4dc); for (let i = 0; i < 6; i++) put(B, BOXB, u0 - 0.75 + i * 0.3 + 0.15, g + 0.78, v, 0.3, 0.2, 0.04, i % 2 ? 0xc8282a : 0xf2f0ea); K.obb(u0, v, 0.9, 0.2, g + 1, g - 1); }
    for (const [u, v] of [[-2.4, -0.4], [0.6, -0.4], [2.6, -0.5], [-8.7, 10], [-8.7, 16], [-8.7, 22], [-8.7, 28]]) { const g = G(u, v); put(B, CONEB, u, g, v, 0.16, 0.6, 0.16, 0xf06a1a); put(B, BOXB, u, g, v, 0.36, 0.04, 0.36, 0x2a2a2a); put(B, CYLB, u, g + 0.3, v, 0.105, 0.09, 0.105, 0xf2f0ea); }
    { const u = -1.0, v = -0.3, g = G(u, v); for (const s of [-1, 1]) put(B, BOXB, u, g, v + s * 0.2, 0.95, 1.0, 0.03, 0x2a2a2e, -s * 0.12); SIGNS.push([u, g + 0.62, v - 0.15, 0.88, 0.44, 'closed', 0, -1], [u, g + 0.62, v + 0.15, 0.88, 0.44, 'closed', 0, 1]); K.obb(u, v, 0.5, 0.25, g + 1, g - 1); } }
  // ---- two trailers in the lot's arm behind (they stay at night)
  for (const [cu, cv, L] of [[14.4, 31.6, 7.2], [22.9, 36.2, 6.6]]) { const g = Math.min(G(cu - L / 2, cv), G(cu + L / 2, cv)), y = g + 0.45; put(B, BOXB, cu, y, cv, L, 2.75, 2.45, 0xece8e0); put(B, BOXB, cu, y + 2.75, cv, L - 0.1, 0.12, 2.35, 0xc8c4bc); put(B, BOXB, cu, y - 0.12, cv, L + 0.1, 0.14, 2.5, 0x2a2a2c);
    put(B, BOXB, cu, y + 0.25, cv - 1.24, L - 0.4, 0.12, 0.02, 0x3a5a8a); for (const s of [-1, 1]) { put(B, CYL, cu + s * 0.7, g + 0.36, cv - 1.0, 0.36, 0.28, 0.36, 0x1a1a1a, PI / 2, 0, 0); put(B, CYL, cu + s * 0.7, g + 0.36, cv + 1.0, 0.36, 0.28, 0.36, 0x1a1a1a, PI / 2, 0, 0); }
    put(B, BOXB, cu - L / 2 + 1.2, y + 0.15, cv - 1.24, 0.8, 1.95, 0.03, 0xd8d4cc); put(B, BOXB, cu - L / 2 + 1.2, g, cv - 1.5, 0.8, 0.2, 0.5, STEEL); put(B, BOXB, cu - L / 2 + 1.2, g + 0.2, cv - 1.4, 0.8, 0.2, 0.3, STEEL);
    for (const s of [0.1, 0.45]) put(B, BOXB, cu - L / 2 + L * (s + 0.25), y + 1.4, cv - 1.235, 1.0, 0.6, 0.02, GLASS); put(B, BOXB, cu + L * 0.2, y + 2.87, cv, 0.9, 0.35, 0.8, 0xb8b4ac); put(B, BOXB, cu - L / 2 - 0.9, g + 0.3, cv, 1.4, 0.08, 0.08, 0x3a3a3a); K.obb(cu, cv, L / 2 + 0.1, 1.3, y + 2.9, g - 1); }
  // ---- the crew's gear (packed away at night): the dolly track, lights on stands, the monitor village, makeup, a costume rack, catering, cables, apple boxes
  const stand = (u, v, h, k = 1) => { const g = G(u, v); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; rod(GR, [u, g + 0.55 * k, v], [u + Math.sin(a) * 0.5 * k, g, v + Math.cos(a) * 0.5 * k], 0.016, BLK); } rod(GR, [u, g + 0.5, v], [u, g + h, v], 0.024, 0x2a2a2e); K.obb(u, v, 0.25, 0.25, g + h, g - 1); return g + h; };
  for (const s of [-0.3, 0.3]) for (let v = 15.6; v < 24.4; v += 3) { const g = G(-5.6 + s, v + 1.5); put(GR, BOXB, -5.6 + s, g + 0.06, v + 1.5, 0.05, 0.05, 3.0, 0xb8bcc4); }
  for (let v = 15.8; v < 24.4; v += 0.6) put(GR, BOXB, -5.6, G(-5.6, v), v, 0.86, 0.06, 0.1, 0x6a5038);
  const softbox = (u, v, tu, tv, h = 2.6) => { const y = stand(u, v, h), a = face(u, v, tu, tv); put(GR, BOXB, u, y - 0.6, v, 1.3, 1.2, 0.32, BLK, 0, a); const [du, dv] = [Math.sin(a), Math.cos(a)]; put(DG, BOXB, u + du * 0.17, y - 0.56, v + dv * 0.17, 1.18, 1.1, 0.02, 0xfff6ea, 0, a, 0, 1.15); };
  softbox(-2.95, 12.0, -1.2, 15.8); softbox(-3.2, 28.4, -1.2, 25.0);
  const LT = [K.light(-2.2, G(-2.2, 13) + 2.0, 13.0, 0xfff4e4, 4.2, 12), K.light(-2.4, G(-2.4, 27.4) + 2.0, 27.4, 0xfff4e4, 4.2, 12), K.light(-6.4, G(-6.4, 27.6) + 3.4, 27.6, 0xe8f0ff, 5, 16)];/* (the film lights: they light the street at dusk, off at night) */
  { const y = stand(-7.8, 29.9, 3.4, 1.2), a = face(-7.8, 29.9, -1, 20); put(GR, CYL, -7.8, y + 0.1, 29.9, 0.26, 0.55, 0.26, 0x3a3c40, PI / 2, a, 0); put(DG, CYL, -7.8 + Math.sin(a) * 0.28, y + 0.1, 29.9 + Math.cos(a) * 0.28, 0.22, 0.02, 0.22, 0xfff0d8, PI / 2, a, 0, 1.2); }/* a big HMI up high */
  { const y = stand(1.05, 27.8, 1.2), a = face(1.05, 27.8, -1.2, 26); put(GR, CYL, 1.05, y + 0.42, 27.8, 0.55, 0.02, 0.55, 0xd8c070, PI / 2 - 0.15, a, 0); }/* a reflector, gold side out */
  /* the monitor village: a black pop-up tent, two chairs, the cart of monitors facing them, apple boxes */
  { const L = [[-8.5, 2.0], [-5.7, 2.0], [-8.5, 4.95], [-5.7, 4.95]], top = Math.max(...L.map(([u, v]) => G(u, v))) + 2.35; for (const [u, v] of L) put(GR, CYLB, u, G(u, v), v, 0.025, top - G(u, v), 0.025, BLK);
    put(GR, BOXB, -7.1, top, 3.47, 3.0, 0.05, 3.1, 0x26262a); for (const s of [-1, 1]) { put(GR, BOXB, -7.1, top - 0.25, 3.47 + s * 1.53, 3.0, 0.25, 0.02, 0x26262a); put(GR, BOXB, -7.1 + s * 1.48, top - 0.25, 3.47, 0.02, 0.25, 3.1, 0x26262a); }
    for (const [u, v] of [[-6.4, 4.4], [-7.5, 4.1]]) { const g = G(u, v), a = face(u, v, -1.2, 20); const O = K.OBJ(u, g, v, a); for (const [x, z] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]]) O.add(GR, CYLB, x, 0, z, 0.02, 0.68, 0.02, 0x8a6a48);
      O.add(GR, BOXB, 0, 0.62, 0, 0.5, 0.03, 0.42, BLK); O.add(GR, BOXB, 0, 0.9, -0.21, 0.52, 0.32, 0.03, BLK); O.add(GR, BOXB, 0, 0.68, -0.23, 0.04, 0.6, 0.04, 0x8a6a48); for (const s of [-1, 1]) O.add(GR, BOXB, s * 0.26, 0.82, 0, 0.04, 0.04, 0.44, 0x8a6a48); }
    { const u = -6.6, v = 6.1, g = G(u, v), a = face(u, v, -6.9, 4.2), O = K.OBJ(u, g, v, a); O.add(GR, BOXB, 0, 0.12, 0, 1.1, 0.75, 0.55, 0x2a2a2e); for (const s of [-1, 1]) O.add(GR, CYL, s * 0.45, 0.1, 0, 0.1, 0.08, 0.1, 0x111111, 0, 0, PI / 2);
      for (const s of [-0.27, 0.27]) { O.add(GR, BOXB, s, 0.88, 0, 0.5, 0.36, 0.06, 0x18181a); O.add(DG, BOXB, s, 0.91, 0.035, 0.44, 0.29, 0.01, 0x6a8aa8, 0, 0, 0, 1.0); } O.add(GR, BOXB, 0, 1.25, -0.05, 1.15, 0.03, 0.4, 0x18181a); K.obb(u, v, 0.6, 0.35, g + 1.25, g - 1, a); } }
  /* makeup: a table and a mirror ringed with bulbs, a tall chair; the costume rack (coats, ponchos, waistcoats, hats on top) */
  { const u = -8.0, v = 31.6, g = G(u, v), a = PI / 2, O = K.OBJ(u, g, v, a); O.add(GR, BOXB, 0, 0, 0, 1.2, 0.76, 0.5, 0xe8e4dc); O.add(GR, BOXB, 0, 0.76, -0.2, 0.7, 0.85, 0.04, 0x2a2a2e); O.add(GR, BOXB, 0, 0.82, -0.17, 0.58, 0.72, 0.01, 0xb8c4c8);
    for (let i = 0; i < 12; i++) { const t = i / 11, x = i < 4 ? -0.33 : i < 8 ? 0.33 : -0.24 + (i - 8) * 0.16, y = i < 8 ? 0.85 + (i % 4) * 0.22 : 1.6; O.add(DG, SPH, x, y, -0.15, 0.03, 0.03, 0.03, 0xfff2d0, 0, 0, 0, 1.3); }
    for (let i = 0; i < 6; i++) O.add(GR, CYLB, -0.45 + i * 0.12, 0.76, 0.1, 0.025, 0.09 + (i % 3) * 0.04, 0.025, [0xd84a6a, 0x2a2a2e, 0xe8c8a8, 0x8a5a9a][i % 4]); K.obb(u, v, 0.3, 0.62, g + 0.8, g - 1);
    const cu = -6.9, cv = 31.3, cg = G(cu, cv); put(GR, CYLB, cu, cg, cv, 0.25, 0.04, 0.25, BLK); put(GR, CYLB, cu, cg, cv, 0.035, 0.7, 0.035, STEEL); put(GR, BOXB, cu, cg + 0.7, cv, 0.45, 0.08, 0.45, BLK); put(GR, BOXB, cu + 0.2, cg + 0.78, cv, 0.06, 0.55, 0.42, BLK); }
  { const u = -8.15, v0 = 26.4, v1 = 28.4, g = G(u, (v0 + v1) / 2); for (const v of [v0, v1]) { put(GR, CYLB, u, g, v, 0.02, 1.75, 0.02, STEEL); put(GR, BOXB, u, g, v, 0.5, 0.03, 0.05, STEEL); } put(GR, CYL, u, g + 1.72, (v0 + v1) / 2, 0.018, v1 - v0, 0.018, STEEL, PI / 2, 0, 0);
    const CL = [0x6a4a30, 0x2a2a2e, 0xa83a2a, 0xc8b088, 0x4a5a6a, 0x8a7a5a, 0x3a5a3a, 0xd8c8a8, 0x5a2a2a, 0x7a6a5a]; for (let i = 0; i < 10; i++) { const v = v0 + 0.12 + i * 0.19, L = 0.75 + (i % 3) * 0.2; put(GR, BOXB, u, g + 1.68 - L, v, 0.44, L, 0.1, CL[i], 0, 0, (i % 2 - 0.5) * 0.06); }
    for (let i = 0; i < 3; i++) { const v = v0 + 0.4 + i * 0.6; put(GR, CYLB, u, g + 1.76, v, 0.26, 0.03, 0.26, [0x3a2a1a, 0xd2bc94, 0x141214][i]); put(GR, CYLB, u, g + 1.78, v, 0.12, 0.13, 0.13, [0x3a2a1a, 0xd2bc94, 0x141214][i]); } K.obb(u, (v0 + v1) / 2, 0.3, 1.05, g + 1.8, g - 1); }
  /* catering by the barrier: a table in a white cloth, coffee urns, cups, a box of doughnuts, a cooler */
  { const u = 6.3, v = 1.45, g = G(u, v); put(GR, BOXB, u, g, v, 2.1, 0.78, 0.82, 0xf2f0ea); K.obb(u, v, 1.05, 0.42, g + 0.8, g - 1); for (const s of [-0.7, -0.3]) { put(GR, CYLB, u + s, g + 0.78, v, 0.13, 0.42, 0.13, 0xc8ccd0); put(GR, BOXB, u + s, g + 0.88, v - 0.14, 0.05, 0.05, 0.08, BLK); }
    for (let i = 0; i < 4; i++) put(GR, CYLB, u + 0.1 + i * 0.09, g + 0.78, v + 0.12, 0.035, 0.1, 0.035, 0xf4f2ee); put(GR, BOXB, u + 0.6, g + 0.78, v, 0.5, 0.08, 0.36, 0xe87aa0); for (let i = 0; i < 4; i++) put(GR, CYL, u + 0.45 + (i % 2) * 0.28, g + 0.88, v - 0.08 + (i >> 1) * 0.16, 0.06, 0.035, 0.06, 0xc8925a);
    put(GR, BOXB, u + 1.4, g, v + 0.2, 0.6, 0.42, 0.4, 0x2a6ab0); put(GR, BOXB, u + 1.4, g + 0.42, v + 0.2, 0.62, 0.06, 0.42, 0xf2f0ea); }
  /* apple boxes, stacked and lying about */
  for (const [u, v, n, r] of [[-6.9, 15.2, 2, 0.2], [-4.4, 9.0, 1, 0.6], [-7.2, 6.8, 3, 0], [6.2, 2.8, 1, 1.1], [-3.0, 31.6, 2, 0.4], [1.2, 9.6, 1, 0.3]]) { const g = G(u, v); for (let i = 0; i < n; i++) { put(GR, BOXB, u, g + i * 0.2, v, 0.5, 0.2, 0.3, 0xc8a06a, 0, r + i * 0.3); put(GR, BOXB, u, g + i * 0.2 + 0.06, v, 0.52, 0.06, 0.12, 0x3a2a1a, 0, r + i * 0.3); } }
  /* the cables taped down: from the cart to the camera, the soft boxes and the HMI */
  { const cable = (P, col) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6); let pu = a[0], pv = a[1];
        for (let k = 1; k <= n; k++) { const t = k / n, wq = Math.sin((i * 7 + k) * 1.3) * 0.08 * (k < n ? 1 : 0), u = a[0] + (b[0] - a[0]) * t + wq, v = a[1] + (b[1] - a[1]) * t + wq * 0.5; rod(GR, [pu, G(pu, pv) + 0.06, pv], [u, G(u, v) + 0.06, v], 0.018, col); if (k % 5 === 2) put(GR, BOXB, u, G(u, v) + 0.055, v, 0.3, 0.012, 0.12, 0x9a9890, 0, Math.atan2(b[0] - a[0], b[1] - a[1])); pu = u; pv = v; } } };
    cable([[-6.6, 5.8], [-6.2, 9.0], [-6.1, 15.4]], 0x1a1a1c); cable([[-6.2, 9.0], [-4.2, 11.0], [-2.95, 12.0]], 0x2a2a2a); cable([[-6.9, 6.0], [-7.4, 14], [-7.4, 24], [-7.8, 29.9]], 0x1a1a1c); cable([[-7.4, 24], [-5.0, 27.5], [-3.2, 28.4]], 0x2a2620); }
  // ---- the signs: one painted texture for them all (Rye, a western face from Google Fonts)
  const SR = { saloon: [0, 0, 1024, 170], store: [0, 176, 1024, 150], sheriff: [0, 332, 640, 140], bank: [648, 332, 376, 140], closed: [0, 480, 512, 256], wanted: [600, 480, 256, 365] };
  const scv = mkCanvas(1024, 1024), stex = canvasTex(scv); stex.wrapS = stex.wrapT = THREE.ClampToEdgeWrapping;
  const paint = () => { const g = scv.getContext('2d'), RY = '"Rye", "Rockwell", Georgia, serif'; g.clearRect(0, 0, 1024, 1024);
    const board = (r, bg, edge, txt, fg, sz, sh) => { const [x, y, w, h] = r; g.fillStyle = bg; g.fillRect(x, y, w, h); g.globalAlpha = 0.12; for (let i = 0; i < h; i += 6) { g.fillStyle = i % 12 ? '#000' : '#fff'; g.fillRect(x, y + i, w, 2); } g.globalAlpha = 1; g.strokeStyle = edge; g.lineWidth = 10; g.strokeRect(x + 9, y + 9, w - 18, h - 18);
      g.font = sz + 'px ' + RY; g.textAlign = 'center'; g.textBaseline = 'middle'; const tw = g.measureText(txt).width, k = Math.min(1, (w - 60) / tw); g.save(); g.translate(x + w / 2, y + h / 2 + 4); g.scale(k, 1); if (sh) { g.fillStyle = sh; g.fillText(txt, 4, 4); } g.fillStyle = fg; g.fillText(txt, 0, 0); g.restore(); };
    board(SR.saloon, '#2a1a12', '#d8b060', 'SALOON', '#f2d48a', 128, '#7a2a18'); board(SR.store, '#efe4c8', '#3a5a3a', 'GENERAL STORE', '#2a4a2a', 104, null); board(SR.sheriff, '#1e1a16', '#c8a050', 'SHERIFF', '#e8c870', 100, null); board(SR.bank, '#e8e0cc', '#2a3440', 'BANK', '#26323e', 100, null);
    { const [x, y, w, h] = SR.closed; g.fillStyle = '#f2f0ea'; g.fillRect(x, y, w, h); g.fillStyle = '#c8282a'; g.fillRect(x, y, w, 40); g.fillRect(x, y + h - 40, w, 40); g.fillStyle = '#1e1e22'; g.font = '700 74px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CLOSED SET', x + w / 2, y + h / 2); }
    { const [x, y, w, h] = SR.wanted; g.fillStyle = '#e8d8b0'; g.fillRect(x, y, w, h); g.fillStyle = '#3a2a1a'; g.textAlign = 'center'; g.font = '58px ' + RY; g.fillText('WANTED', x + w / 2, y + 58); g.fillStyle = '#5a4a3a'; g.fillRect(x + 48, y + 92, w - 96, 160); g.fillStyle = '#e8d8b0'; g.beginPath(); g.arc(x + w / 2, y + 160, 42, 0, TAU); g.fill(); g.fillRect(x + w / 2 - 70, y + 205, 140, 47);
      g.fillStyle = '#3a2a1a'; g.font = '30px ' + RY; g.fillText('$500 REWARD', x + w / 2, y + 300); g.font = '22px ' + RY; g.fillText('DEAD OR ALIVE', x + w / 2, y + 338); } stex.needsUpdate = true; };
  paint(); gFont('Rye').then(paint);
  { const pos = [], uv = [], nor = [], idx = []; let n = 0; for (const [u, y, v, w, h, k, nu = -1, nv = 0] of SIGNS) { const [x0, y0, ww, hh] = SR[k], [cx, cz] = W(u, v), wx = nu * F.fz + nv * F.fx, wz = -nu * F.fx + nv * F.fz, rx = wz, rz = -wx;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx + rx * a * w / 2, y + b * h / 2, cz + rz * a * w / 2); nor.push(wx, 0, wz); uv.push((a < 0 ? x0 : x0 + ww) / 1024, 1 - (b < 0 ? y0 + hh : y0) / 1024); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: stex, polygonOffset: true, polygonOffsetFactor: -1 }))); }
  K.flush(); const gear = GR.build(matProps), glow = DG.build(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  // ---- the moving pieces (each one small mesh): the dolly with its camera, the boom, the slate, the bullhorn, the tumbleweed, the guard's flashlight beam
  const mesh = (parts, m = PM) => { const me = new THREE.Mesh(bake(parts), m); me.matrixAutoUpdate = true; scene.add(me); return me; };
  const dolly = mesh([[BOXB, M4(0, 0.1, 0, 0, 0, 0, 1.0, 0.12, 0.72), 0x3a3c40], ...[[-0.38, -0.3], [0.38, -0.3], [-0.38, 0.3], [0.38, 0.3]].map(([x, z]) => [CYL, M4(x, 0.08, z, 0, 0, PI / 2, 0.07, 0.06, 0.07), 0x111111]),
    [CYLB, M4(0, 0.22, 0, 0, 0, 0, 0.07, 0.78, 0.07), 0x9a9ca0], [BOXB, M4(0, 1.0, 0, 0, 0, 0, 0.2, 0.13, 0.22), 0x222226], [BOXB, M4(0, 1.13, 0.02, 0, 0, 0, 0.22, 0.27, 0.44), 0x2a2a2e], [CYL, M4(0, 1.26, 0.38, PI / 2, 0, 0, 0.075, 0.3, 0.075), 0x161618],
    [BOXB, M4(0, 1.14, 0.56, 0, 0, 0, 0.26, 0.22, 0.05), 0x111111], [BOXB, M4(-0.16, 1.3, -0.12, 0, 0, 0, 0.07, 0.07, 0.16), 0x222226], [BOXB, M4(0.16, 1.22, 0.1, 0, 0, 0, 0.16, 0.1, 0.12), 0x4a4a52],
    [CYL, M4(-0.42, 0.7, 0, 0, 0, 0, 0.02, 0.9, 0.02), 0x9a9ca0], [CYL, M4(-0.42, 1.12, 0, PI / 2, 0, 0, 0.02, 0.5, 0.02), 0x9a9ca0]]);
  const boom = mesh([[CYL, M4(0, 0, 1.8, PI / 2, 0, 0, 0.018, 3.6, 0.018), 0xa8aab0], [CYL, M4(0, -0.1, 3.56, PI / 2, 0, 0, 0.065, 0.42, 0.065), 0x8a8478], [CYL, M4(0, -0.05, 3.5, 0, 0, 0, 0.006, 0.1, 0.006), 0x1a1a1a]]);
  const slate = mesh([[BOXB, M4(0, -0.1, 0, 0, 0, 0, 0.3, 0.22, 0.02), 0x1a1a1c], [BOXB, M4(0, -0.02, 0.011, 0, 0, 0, 0.26, 0.012, 0.003), 0xe8e8e4], [BOXB, M4(0, -0.08, 0.011, 0, 0, 0, 0.26, 0.012, 0.003), 0xe8e8e4],
    ...[0, 1, 2, 3, 4].map(i => [BOXB, M4(-0.12 + i * 0.06, 0.12, 0, 0, 0, 0, 0.06, 0.045, 0.025), i % 2 ? 0x1a1a1c : 0xf2f0ea])]);
  const horn = mesh([[CONEB, M4(0, 0, 0.12, -PI / 2, 0, 0, 0.11, 0.3, 0.11), 0xf2f0ea], [CYL, M4(0, 0, -0.05, PI / 2, 0, 0, 0.035, 0.1, 0.035), 0xc8282a], [BOXB, M4(0, -0.1, -0.02, 0, 0, 0, 0.03, 0.1, 0.04), 0x2a2a2e]]);
  const weed = mesh((() => { const L = [], r = 0.33, q = new THREE.Quaternion(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let s2 = 91; const R2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (low ? 22 : 40); i++) { const a = new THREE.Vector3(R2() - 0.5, R2() - 0.5, R2() - 0.5).normalize().multiplyScalar(r * (0.75 + R2() * 0.25)), b = new THREE.Vector3(R2() - 0.5, R2() - 0.5, R2() - 0.5).normalize().multiplyScalar(r * (0.75 + R2() * 0.25)), L2 = a.distanceTo(b);
      q.setFromUnitVectors(up, v.subVectors(b, a).normalize()); L.push([CYL6, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(0.012, L2, 0.012)), i % 3 ? 0xa88a5a : 0x7a6040]); } return L; })());
  const beamG = new THREE.ConeGeometry(1, 1, 12, 1, true).translate(0, -0.5, 0).rotateX(-PI / 2), beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: 0xffe8b8, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.scale.set(1.1, 1.1, 7); scene.add(beam); beam.visible = false; const torch = K.light(0, G(0, 16) + 0.3, 16, 0xffe8c0, 0, 5);/* (the flashlight's pool on the ground: one lamp that walks with the guard) */
  // ---- the people: the cast (in costume, cowboy hats), the extras, the crew, the horse and its rider, the night guard
  const R = {}; let sdn = 0;
  const mk = (key, kit, u, v, o = {}) => { const b = new Body(seeded(0x7e57 + (++sdn) * 977), { kit, ult: 0, set: 'ev', s: o.s ?? 1, scarf: false, prop: o.prop ?? null, inst: o.inst }); if (o.hat) { b.hatK = 'cowboy'; b.hatC = o.hat[0]; b.hatB = o.hat[1]; } b.act = o.act || 'film';
    return R[key] = { key, b, u, v, a: o.a ?? 0, gu: u, gv: v, ga: o.a ?? 0, home: [u, v, o.a ?? 0, o.clip || 'idle'], clip: o.clip || 'idle', wc: 'walk', sp: 1.25, seat: o.seat || 0, bw: !!o.bw, dress: o.dress, clips: o.clips || ['walk', 'idle', 'talk', 'talk2', 'nod', 'laugh', 'wave', 'shrug'], night: !!o.night, act0: b.act }; };
  const tee = (top, leg, shoe, lay, belt) => fl => { fl.top = 'tee'; fl.bot = 'slim'; fl.pat = 0; const p = fl.pal; p[1] = p[2] = p[3] = p[4] = top; p[5] = lay ?? top; p[6] = belt ?? 0x3a2414; p[7] = leg; p[8] = shoe; p[9] = 0x1a1210; };
  const crewT = (top, leg) => fl => { const p = fl.pal; p[1] = p[2] = p[3] = top; if (p[4] !== p[0]) p[4] = top; p[7] = leg; fl.pat &= ~15; };
  const VC = ['idle', 'hips', 'walk', 'up', 'talk', 'laugh', 'armsX', 'nod', 'hair'];
  mk('villain', 'man', -1.2, 14.2, { a: 0, hat: [0x141214, 0x7a6a4a], dress: tee(0x1c1a1e, 0x24201e, 0x2a1a10, 0x8a1a1a, 0x4a3a28), clips: VC, act: 'actor', clip: 'idle' });
  mk('hero', 'man', -1.2, 26.0, { a: PI, hat: [0xd2bc94, 0x4a3020], dress: tee(0xc49a68, 0x3a4a6a, 0x4a2a14, 0xe0d0a8, 0x5a3418), clips: VC.concat(['point']), act: 'actor' });
  mk('ex1', 'man', 2.55, 30.4, { a: PI, hat: [0x5a4028, 0x2a1a10], dress: tee(0x8a5a3a, 0x3a3028, 0x2a1a10, 0xd8c8a0), bw: 1, act: 'extra' });
  mk('ex3', 'dress', 3.0, 18.9, { a: -PI / 2, hat: [0xe0d4c0, 0x8a2a3a], dress: fl => { tee(0x7a2a3a, 0x2a2020, 0x2a1a10, 0xf0e8d8, 0x7a2a3a)(fl); fl.bot = 'skirt'; }, bw: 1, act: 'extra', clips: ['idle', 'walk', 'laugh', 'talk', 'hips'] });
  if (!low) { mk('ex2', 'man', 1.15, 18.4, { a: -PI / 2, hat: [0x6a6a62, 0x2a2a2a], dress: tee(0x6a7a5a, 0x4a3e30, 0x2a1a10), clip: 'armsX', act: 'extra', clips: ['idle', 'armsX', 'look', 'walk', 'laugh', 'talk'] });
    mk('ex4', 'man', 3.2, 25.3, { a: -PI / 2, hat: [0x8a7050, 0x3a2a1a], dress: tee(0xa8988a, 0x3a3028, 0x2a1a10, 0x5a2a2a), clip: 'sit', seat: 0.47, bw: 1, act: 'extra', clips: ['sit', 'sitTalk', 'sitLaugh', 'sitLook', 'walk'] }); }
  mk('rider', 'man', 0.7, 32.6, { a: PI, inst: 'reins', hat: [0x3a2a1a, 0x1a120c], dress: tee(0x5a6a7a, 0x2a2a30, 0x2a1a10, 0xc8b898), clip: 'reins', act: 'actor', clips: ['reins', 'walk', 'idle'] });
  const CK = ['walk', 'idle', 'talk', 'talk2', 'nod', 'laugh', 'wave', 'shrug', 'armsX'];
  mk('dir', 'man', -6.4, 4.4, { a: face(-6.4, 4.4, -1.2, 20), clip: 'sit', seat: 0.66, act: 'director', dress: crewT(0x3a4a5a, 0x2a2c34), clips: ['sit', 'sitTalk', 'sitLaugh', 'sitWave', 'sitSip', 'sitPoint', 'sitNod', 'walk'] });
  if (!low) mk('scr', 'woman', -7.5, 4.1, { a: face(-7.5, 4.1, -1.2, 20), clip: 'sitSketch', seat: 0.66, dress: crewT(0x1e1e22, 0x3a3e48), clips: ['sit', 'sitSketch', 'sitTalk', 'sitLaugh', 'sitLook', 'walk'] });
  mk('op', 'man', -6.35, 17.5, { a: PI / 2, clip: 'idle', dress: crewT(0x1e1e22, 0x2a2c34), clips: CK.concat(['film']) });
  mk('fp', 'woman', -5.45, 18.45, { a: face(-5.45, 18.45, -1.2, 20), dress: crewT(0x2a2a2e, 0x4a4a40), clips: CK });
  mk('grip', 'worker', -5.6, 16.15, { a: 0, clip: 'idleBox', dress: crewT(0x1e1e22, 0x6a5a40), clips: CK.concat(['idleBox', 'walkBox']) });
  mk('clap', 'casual', -4.6, 10.2, { a: face(-4.6, 10.2, -1.2, 20), dress: crewT(0x1e1e22, 0x2a3a5a), clips: CK.concat(['clap']) });
  mk('boom', 'hoodie', -7.0, 8.0, { a: PI / 2, dress: crewT(0x2a2a2e, 0x2a2c34), clips: CK.concat(['up']) });
  mk('mu', 'woman', -7.0, 30.7, { a: -PI / 2, dress: crewT(0x1e1e22, 0x1e1e22), clips: CK.concat(['hair']) });
  mk('pa', 'casual', 5.6, 2.4, { a: PI, prop: 'cup', clip: 'idleCup', dress: crewT(0x3a5a3a, 0x2a2c34), clips: CK.concat(['idleCup', 'walkCup']) }); R.pa.wc = 'walkCup';
  if (!low) mk('cat', 'man', 6.3, 0.55, { a: 0, clip: 'vendor', dress: crewT(0xf2f0ea, 0x1e1e22), clips: CK.concat(['vendor']) });
  if (!low) mk('gaf', 'worker', -7.6, 22.6, { a: PI / 2, clip: 'armsX', dress: crewT(0x1e1e22, 0x4a4a40), clips: CK.concat(['look']) });
  mk('thr', 'hoodie', -3.4, 32.2, { a: PI, dress: crewT(0x5a3a2a, 0x2a2c34), clips: CK.concat(['throw', 'run', 'walkBox', 'idleBox']) });
  mk('guard', 'man', -7.4, 7, { a: 0, night: true, act: 'guard', dress: crewT(0x1e2a44, 0x1a1e2a), clips: ['walk', 'idle', 'look', 'talk', 'nod', 'wave'] });
  const horse = new Body(seeded(0x4053), { kit: 'horse', scarf: false, prop: null, s: 1.0, look: { a: [0, 0x1e140c, 0x6a3a1c], b: [0x8a5a34, 0x2a1c14, 0x2a2018] } });
  const HS = { u: -0.1, v: 32.6, a: PI, spd: 0, gv: 32.6, clopT: 0 };
  const TW = { u: -3.0, v: 32.7, s: 'rest', t: 0, rot: 0, u0: 0, v0: 0, u1: 0, v1: 0 };
  return { R, horse, HS, TW, gear, glow, torch, LT, LT0: LT.map(L => L.i), dolly, boom, slate, horn, weed, beam, bwTop, face, F, W, G, day: -1, gpath: [[-7.4, 7], [-7.4, 31.5], [2.0, 33.0], [7.2, 30.4], [7.2, 9.0], [2.2, 7.6], [-2.0, 2.6]], gi: 0, gT: 0,
    hide() { for (const k in R) R[k].b.hide(); horse.hide(); for (const d of wstEl) d.style.opacity = 0; WCALL.length = 0; } }; },
  (st, dt, t, d) => wstUpdate(st, dt, t, d));
/* the take on a loop, and everyone in it */
const _wv = new THREE.Vector3(), _ww = new THREE.Vector3();
function wstUpdate(st, dt, t, d) { const { R, HS, TW, F, W, G, face } = st, h = CLK.h, day = h >= 8 && h < 19, cx = camera.position.x, cz = camera.position.z;
  if (st.day !== +day) { st.day = +day; for (const m of st.gear) m.visible = day; for (const m of st.glow) m.visible = day; if (!day) { WST.ph = 'reset'; WST.t = 0; } }
  for (const m of st.gear) m.visible = day; for (const m of st.glow) m.visible = day; st.LT.forEach((L, i) => { L.i = day ? st.LT0[i] : 0; });
  const uvOf = (x, z) => { const dx = x - F.x, dz = z - F.z; return [dx * F.fz - dz * F.fx, dx * F.fx + dz * F.fz]; };
  const [mu, mv] = uvOf(dog.pos.x, dog.pos.z), inShot = mu > -3.6 && mu < 3.7 && mv > 9.5 && mv < 31.6, near = Math.hypot(mu, mv - 16) < 60;
  const go = (k, u, v, a, clip) => { const P = R[k]; if (!P) return; P.gu = u; P.gv = v; if (a !== undefined) P.ga = a; if (clip) P.clip = clip; }, home = k => { const P = R[k]; if (P) go(k, ...P.home); }, at = k => !R[k] || Math.hypot(R[k].u - R[k].gu, R[k].v - R[k].gv) < 0.15;
  const call = (k, txt, life) => { if (!R[k] || !near) return; wstCall(R[k], txt, life); }, SFX = (ty, u, v, ex) => { if (!near) return; const [x, z] = W(u, v); sfx(ty, x, z, ex); };
  const quiet = on => { for (const k in R) { const P = R[k]; P.b.noLife = on && k !== 'cat' && k !== 'pa' && k !== 'scr'; P.b.act = on && P.act0 !== 'guard' ? 'rolling' : P.act0; } };
  // ---- the phases
  if (day) { WST.t += dt; const T = WST.t, ph = WST.ph, dir = R.dir;
    if ((ph === 'quiet' || ph === 'roll' || ph === 'action') && near && !inShot) tipLearn('film-set');/* (2026-12-13, the owner: learn-by-doing tips) watched from behind the camera */
    if ((ph === 'roll' || ph === 'action') && inShot) { WST.ph = 'dog'; WST.t = 0; call('dir', "Cut! There's a dog on set!", 2.6); tip('film-set', 'Step behind the camera to watch', { ttl: 12 }); SFX('bullhorn', -6.4, 4.4, { n: 4 }); quiet(false);
      for (const k in R) { const b = R[k].b; b.rk = k === 'dir' ? 'wave' : 'laugh'; b.rT = k === 'dir' ? 3.4 : 2.2 + Math.random(); } }
    else if (ph === 'dog') { if (T > 2.6 && !WST.said) { WST.said = 1; call('dir', 'Off you go, little one.', 2.6); if (R.dir) { R.dir.b.rk = 'wave'; R.dir.b.rT = 2.2; } } if (T > 5) { WST.ph = 'reset'; WST.t = 0; WST.said = 0; } }
    else if (ph === 'reset') { if (T < dt * 1.5) { WST.dv0 = WST.dv; for (const k of ['ex1', 'thr', 'mu', 'pa', 'gaf', 'clap', 'boom', 'grip', 'op', 'fp']) home(k); go('grip', -5.6, 16.15, 0, 'idleBox'); HS.gv = 32.6; R.villain && go('villain', -1.2, 14.2, 0.35, 'idle'); go('hero', -1.2, 26.0, PI - 0.4, 'idle'); }
      if (T > 2 && T < 2.2) go('mu', -1.75, 14.75, face(-1.75, 14.75, -1.2, 14.2), 'hair');
      if (T > 9 && T < 9.2) home('mu');
      if (T > 1.5 && T < 1.7) go('pa', -5.8, 5.3, face(-5.8, 5.3, -6.4, 4.4), 'idleCup');
      if (T > 12 && T < 12.2) { home('pa'); if (dir) { dir.clip = 'sitSip'; } }
      if (T > 20 && T < 20.2 && dir) dir.clip = 'sit';
      if (R.gaf) { if (T > 3 && T < 3.2) go('gaf', -3.6, 12.6, face(-3.6, 12.6, -2.95, 12), 'look'); if (T > 10 && T < 10.2) go('gaf', -3.7, 27.6, face(-3.7, 27.6, -3.2, 28.4), 'look'); if (T > 17 && T < 17.2) home('gaf'); }
      if (TW.s === 'rest' && Math.hypot(TW.u - R.thr.home[0], TW.v - R.thr.home[1]) > 0.8 && T > 1) { if (R.thr.gu === R.thr.home[0]) { go('thr', TW.u - 0.5, TW.v + 0.2, PI / 2); R.thr.wc = 'run'; R.thr.sp = 3.0; } if (at('thr')) { TW.s = 'held'; home('thr'); R.thr.wc = 'walkBox'; R.thr.sp = 1.2; } }
      if (TW.s === 'held' && at('thr')) { TW.s = 'rest'; TW.u = R.thr.u + 0.35; TW.v = R.thr.v + 0.4; R.thr.wc = 'walk'; }
      WST.dv = Math.max(17.5, WST.dv - dt * 0.6);
      if ((WST.chat -= dt) < 0) { WST.chat = 2.5 + Math.random() * 4; SFX('crewchat', -4, 18); }
      if (T > 24 && TW.s === 'rest' && Math.hypot(TW.u - R.thr.home[0], TW.v - R.thr.home[1]) < 1.3 && Math.abs(HS.v - 32.6) < 0.3 && at('ex1')) { if (inShot) { if ((WST.wait -= dt) < 0) { WST.wait = 11; call('dir', "We're waiting on the dog.", 2.6); if (near) tip('film-set', 'Step behind the camera to watch', { ttl: 12 }); } } else { WST.ph = 'places'; WST.t = 0; go('boom', -3.6, 20.0, PI / 2); go('clap', -4.15, WST.dv + 0.1, -PI / 2); for (const k of ['mu', 'pa', 'gaf']) home(k); } } }
    else if (ph === 'places') { if (T < dt * 1.5) go('grip', -5.6, WST.dv - 1.35, 0, 'idleBox'); if ((T > 4 && ['boom', 'clap', 'mu', 'pa'].every(at)) || T > 14) { WST.ph = 'quiet'; WST.t = 0; call('dir', 'Quiet on set!', 2.2); SFX('bullhorn', -6.4, 4.4, { n: 4 }); quiet(true); go('villain', -1.2, 14.2, 0, 'hips'); go('hero', -1.2, 26.0, PI, 'hips'); } }
    else if (ph === 'quiet') { if (T > 2.6) { WST.ph = 'roll'; WST.t = 0; call('op', 'Rolling.', 1.6); } }
    else if (ph === 'roll') { if (T > 1 && T < 1.1) call('boom', 'Speed.', 1.4); if (T > 1.6 && T < 1.7) { call('clap', 'Scene ' + WST.sc + ', take ' + WST.take + '.', 1.8); R.clap.clip = 'clap'; R.clap.b.play('clap', 0, 1, true); }
      if (T > 2.45 && !WST.said) { WST.said = 1; SFX('clapper', -4.15, WST.dv); } if (T > 2.9 && T < 3.0) { go('clap', ...R.clap.home); R.clap.clip = 'idle'; } if (T > 4.2) { WST.ph = 'action'; WST.t = 0; WST.said = 0; call('dir', 'Action!', 1.8); SFX('bullhorn', -6.4, 4.4, { n: 2 }); go('ex1', 2.55, 10.4, PI); R.ex1 && (R.ex1.sp = 1.05); } }
    else if (ph === 'action') { WST.dv = Math.min(21.5, WST.dv + dt * 0.34); go('grip', -5.6, WST.dv - 1.35, 0, 'idleBox'); R.grip.wc = 'walkBox';
      if (T > 2.0 && T < 2.1) { R.thr.clip = 'throw'; R.thr.b.play('throw', 0, 1, true); }
      if (T > 2.6 && TW.s === 'rest') { TW.s = 'roll'; TW.t = 0; TW.u0 = -2.6; TW.v0 = 31.6; TW.u1 = 0.9 + Math.random() * 0.6; TW.v1 = 11.5 + Math.random() * 2; }
      if (T > 3.4) R.thr.clip = 'idle';
      if (T > 3.5 && HS.gv > 5) HS.gv = 5.2;
      if (T > 10.4 && T < 10.5) go('hero', -1.2, 26.0, PI, 'point'); if (T > 11.2 && T < 11.3) go('villain', -1.2, 14.2, 0, 'up');
      if (T > 14.5) { WST.ph = 'cut'; WST.t = 0; call('dir', 'Cut!', 1.6); SFX('bullhorn', -6.4, 4.4, { n: 1 }); quiet(false); WST.take++; } }
    else if (ph === 'cut') { if (T > 1.7 && !WST.said) { WST.said = 1; call('dir', ['Lovely. Once more.', 'Back to one.', 'Again, with feeling.', 'Good. Reset.', 'One more for safety.'][WST.take % 5], 2.2); for (const k of ['villain', 'hero']) if (R[k]) { R[k].clip = 'idle'; R[k].b.rk = 'laugh'; R[k].b.rT = 1.6; } }
      if (T > 3.2) { WST.ph = 'reset'; WST.t = 0; WST.said = 0; if (WST.take > 14) { WST.take = 1; WST.sc++; } } }
    if (WST.ph !== 'action' && WST.ph !== 'roll' && WST.ph !== 'quiet') { R.grip.wc = 'walkBox'; }
    if (R.op) { go('op', -6.35, WST.dv, PI / 2, 'idle'); go('fp', -5.45, WST.dv + 0.95, st.face(-5.45, WST.dv + 0.95, -1.2, 20)); }
    if (WST.ph === 'reset' && WST.t > 0.5) go('grip', -5.6, WST.dv + 1.35, PI, 'idleBox'); }
  // ---- everyone: walk to where they're wanted, then their clip; shown on the shared flat set
  const ready = EVB.real();
  for (const k in R) { const P = R[k], b = P.b; if (P.night === day || !ready) { b.hide(); continue; }
    if (!P.dressed && b.ready) { const fl = flatLook(b, { noB: true, clips: P.clips }); if (fl) { if (P.dress) P.dress(fl); P.dressed = 1; } }
    if (k === 'rider') continue;
    if (k === 'guard') { const g = st.gpath[st.gi]; if (Math.hypot(P.u - g[0], P.v - g[1]) < 0.2) { if ((st.gT += dt) > 2.5) { st.gT = 0; st.gi = (st.gi + 1) % st.gpath.length; } P.clip = 'look'; } else { P.gu = g[0]; P.gv = g[1]; P.sp = 0.95; } }
    const du = P.gu - P.u, dvv = P.gv - P.v, dd = Math.hypot(du, dvv); let clip = P.clip, rate = 1;
    if (dd > 0.12) { const ta = Math.atan2(du, dvv); P.a += aDiff(P.a, ta) * Math.min(1, dt * 7); const s = Math.min(dd, P.sp * dt * Math.max(0.25, Math.cos(aDiff(P.a, ta)))); P.u += du / dd * s; P.v += dvv / dd * s; clip = P.wc; const Kk = PEOPLE.kits[b.kit]; rate = P.sp / ((Kk && Kk.stride) || 1.3) * (P.wc === 'run' ? 0.55 : 1); }
    else { P.u = P.gu; P.v = P.gv; P.a += aDiff(P.a, P.ga) * Math.min(1, dt * 4); }
    const [x, z] = W(P.u, P.v), onBw = P.u > 1.5 && P.u < 3.55 && P.v > 9.05 && P.v < 31.35, y = onBw ? st.bwTop(P.v) : G(P.u, P.v), yaw = F.yaw + P.a, cd = Math.hypot(x - cx, z - cz);
    if (cd > 130) { b.hide(); continue; }
    b.play(b.v ? (clip === 'idle' || clip === 'walk' ? b.v(clip) : clip) : clip, dt, rate);
    if (P.seat && dd <= 0.12) { const p = seatAt(b, 'sit', x, y + P.seat, z, yaw, []); if (p) b.show(p[0], p[1], p[2], yaw, cd); } else b.show(x, y, z, yaw, cd); }
  // ---- the horse and its rider: trotting down the street in the take, walked back up after
  { const H = st.horse, rb = R.rider && R.rider.b, Kh = PEOPLE.kits.horse; if (!day || !ready || !Kh) { H.hide(); if (rb) rb.hide(); }
    else { const dvv = HS.gv - HS.v, want = Math.abs(dvv) < 0.05 ? 0 : WST.ph === 'action' ? 4.2 : 1.4, ta = dvv < 0 ? PI : 0; HS.spd = damp(HS.spd, Math.abs(dvv) < 0.05 ? 0 : Math.min(want, Math.abs(dvv) * 1.2 + 0.3), 2.2, dt);
      HS.a += aDiff(HS.a, Math.abs(dvv) < 0.05 ? (HS.v > 20 ? PI : 0) : ta) * Math.min(1, dt * 2.5); if (Math.abs(aDiff(HS.a, ta)) < 0.5) HS.v += Math.sign(dvv) * Math.min(Math.abs(dvv), HS.spd * dt); else HS.spd *= 0.9;
      if (Math.abs(dvv) < 0.05 && HS.v < 10 && WST.ph === 'reset') HS.gv = 32.6;
      if (HS.spd > 2.2) H.play('trot', dt, HS.spd / (Kh.trotStride || 5)); else if (HS.spd > 0.12) H.play('walk', dt, HS.spd / (Kh.stride || 1.6)); else H.play('idle', dt);
      const [x, z] = W(HS.u, HS.v), y = G(HS.u, HS.v), yaw = F.yaw + HS.a, cd = Math.hypot(x - cx, z - cz); H.show(x, y, z, yaw, cd);
      if (HS.spd > 0.3 && (HS.clopT -= dt) < 0) { HS.clopT = HS.spd > 2.2 ? 0.26 : 0.55; if (near && cd < 40) sfx('clop', x, z); }
      if (rb && rb.ready) { rb.play('reins', dt, HS.spd > 0.1 ? 1 : 0.4); const fx = Math.sin(yaw), fz = Math.cos(yaw), p = seatAt(rb, 'reins', x - fx * 0.12, y + 1.28 + (HS.spd > 2.2 ? Math.abs(Math.sin(t * 9)) * 0.06 : 0), z - fz * 0.12, yaw, []);
        if (p && rb.show(p[0], p[1], p[2], yaw, cd) && H.slot >= 0) { H.hand(0, _wv); rb.reinTo = (rb.reinTo || new THREE.Vector3()).copy(_wv).add(_ww.set(fx * 0.25, -0.2, fz * 0.25)); } } } }
  // ---- the tumbleweed: carried, thrown in, rolling and bouncing down the street, left lying
  { const w = st.weed; if (!day) w.visible = false; else { w.visible = true; let u = TW.u, v = TW.v, y;
      if (TW.s === 'roll') { TW.t += dt; const k = Math.min(1, TW.t / 7.5), e = 1 - (1 - k) * (1 - k); u = TW.u0 + (TW.u1 - TW.u0) * e + Math.sin(TW.t * 2.1) * 0.25 * (1 - k); v = TW.v0 + (TW.v1 - TW.v0) * e; TW.rot += dt * 9 * (1 - k * 0.8); TW.u = u; TW.v = v; y = G(u, v) + 0.33 + Math.abs(Math.sin(TW.t * 3.3)) * 0.4 * (1 - k); if (k >= 1) TW.s = 'rest'; }
      else if (TW.s === 'held' && R.thr.b.slot >= 0) { R.thr.b.hand(0, _wv); w.position.copy(_wv).add(_ww.set(0, 0.05, 0)); u = null; } else y = G(u, v) + 0.3;
      if (u !== null) { const [x, z] = W(u, v); w.position.set(x, y, z); } w.rotation.set(TW.rot, F.yaw + PI / 2, TW.rot * 0.3); } }
  // ---- the dolly on its track; the boom over the actors in a take, laid on the cart between; the slate in hand; the bullhorn at the director's lips when he calls
  { const [x, z] = W(-5.6, WST.dv); st.dolly.position.set(x, G(-5.6, WST.dv) + 0.09, z); st.dolly.rotation.y = F.yaw + PI / 2; st.dolly.visible = day; }
  { const bo = st.boom, P = R.boom; bo.visible = day; if (day) { const up = (WST.ph === 'quiet' || WST.ph === 'roll' || WST.ph === 'action') && at('boom') && P.b.slot >= 0;
      if (up) { P.clip = 'up'; P.b.hand(0, _wv); bo.position.copy(_wv); const [x, z] = W(-0.2, 20.0); bo.lookAt(x, G(-0.2, 20) + 3.0, z); }
      else { if (P.clip === 'up') P.clip = 'idle'; const [x, z] = W(-6.0, 5.4); bo.position.set(x, G(-6, 5.4) + 1.24, z); const [x2, z2] = W(-6.4, 9.0); bo.lookAt(x2, G(-6.4, 9) + 0.05, z2); } } }
  { const P = R.clap, s = st.slate; s.visible = day && P.b.slot >= 0; if (s.visible) { P.b.hand(0, _wv); s.position.copy(_wv); s.rotation.set(0, F.yaw + P.a, 0); } }
  { const P = R.dir, hn = st.horn; hn.visible = day && P.b.slot >= 0; if (hn.visible) { const talking = WCALL.some(q => q.P === P && q.t < 1.4); P.b.hand(0, _wv); hn.position.copy(_wv).add(_ww.set(0, talking ? 0.32 : 0, 0)); hn.rotation.set(talking ? -0.25 : 0.9, F.yaw + P.a, 0, 'YXZ'); if (talking) P.b.rk = 'talk', P.b.rT = Math.max(P.b.rT || 0, 0.3); } }
  { const P = R.guard, bm = st.beam; bm.visible = !day && P.b.slot >= 0; if (bm.visible) { P.b.hand(0, _wv); bm.position.copy(_wv); bm.rotation.set(0.32 + Math.sin(t * 0.7) * 0.06, F.yaw + P.a + Math.sin(t * 0.43) * 0.35, 0, 'YXZ'); glowP.push(_wv.x, _wv.y, _wv.z, 0.12, 1, 0.92, 0.7, 1); const ya = F.yaw + P.a; st.torch.x = _wv.x + Math.sin(ya) * 2.6; st.torch.z = _wv.z + Math.cos(ya) * 2.6; st.torch.y = heightAt(st.torch.x, st.torch.z) + 0.4; st.torch.gh = undefined; } st.torch.i = bm.visible ? 1.6 : 0; }
  wstBubbles(dt, near && day); }
// ---------------------------------------------------------------- a billboard for art over the parking lot of Notre-Dame Ouest and Saint-Pierre
/* (owner, 2026-12-01: "on the building that's on rue notre dame ouest, on the side of it, have a billboard ... saying ART NEVER DIES ... make little
   lights shine at it"). On the blank upper wall of the corner building's side, facing the lot: a steel frame with a catwalk and its railing, six
   gooseneck lamps over the top. Three posters painted in code on one texture (ART NEVER DIES, THE CITY IS YOUR CANVAS, ART IS LONG, LIFE IS SHORT),
   wiped from one to the next like a turning sign. At night the lamps light it from the top down (a lit gradient in the poster's own shader, their
   heads aglow, a wash on the wall from the town's light map). Frame: u along the wall, v out of it into the lot, the wall's face at v = 0 */
const ABRD = { t: 0, a: 0, b: 1, m: 0 }; window.__mikoBoard = ABRD;/* (tests) */
ev('artboard', -130.125, 237.96, 208.33, 140, K => { const { W, F } = K, B = K.SB, U0 = -7.0, U1 = 5.8, BW = U1 - U0, BH = 5.6, BV = 0.62, uc = (U0 + U1) / 2;
  const g0 = Math.min(K.Y(U0, 3), K.Y(U1, 3), K.Y(uc, 3)), y0 = g0 + 5.3, y1 = y0 + BH, put = (Bt, geo, u, y, v, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => K.put(Bt, geo, u, y, v, sx, sy, sz, c, rx, ry, rz), rod = (a, b, r, c) => K.rod(B, CYL6, a, b, r, c);
  const STL = 0x24382e, STL2 = 0x3a4a42, GRT = 0x4a4c48;
  // the frame round the poster, its back and the struts to the wall
  put(B, BOXB, uc, y0 - 0.2, BV, BW + 0.4, 0.2, 0.2, STL); put(B, BOXB, uc, y1, BV, BW + 0.4, 0.2, 0.2, STL); for (const u of [U0 - 0.1, U1 + 0.1]) put(B, BOXB, u, y0 - 0.2, BV, 0.2, BH + 0.4, 0.2, STL);
  put(B, BOXB, uc, y0, BV - 0.14, BW, BH, 0.08, 0x2a2e2c); for (let u = U0 + 1.1; u < U1; u += 2.2) { put(B, BOXB, u, y0, BV - 0.3, 0.12, BH, 0.12, STL2); for (const y of [y0 + 0.8, y1 - 0.8]) put(B, BOXB, u, y, (BV - 0.3) / 2, 0.08, 0.08, BV - 0.3, STL2); }
  // the catwalk under it: grating on brackets to the wall, a railing, a short ladder at the end
  const cy = y0 - 0.38; put(B, BOXB, uc, cy, BV + 0.42, BW + 0.6, 0.06, 0.9, GRT); for (let u = U0 - 0.2; u <= U1 + 0.25; u += BW / 7) { rod([u, cy + 0.06, BV + 0.84], [u, cy + 1.05, BV + 0.84], 0.024, STL); rod([u, cy - 1.0, 0.02], [u, cy, BV + 0.8], 0.035, STL); put(B, BOXB, u, cy - 0.04, (BV + 0.8) / 2, 0.06, 0.06, BV + 0.8, STL); }
  for (const h of [0.55, 1.03]) rod([U0 - 0.3, cy + h, BV + 0.84], [U1 + 0.3, cy + h, BV + 0.84], 0.02, STL);
  for (const s of [-0.22, 0.22]) rod([U1 + 0.55 + s, cy - 2.3, 0.3], [U1 + 0.55 + s, cy + 0.9, 0.3], 0.022, STL); for (let h = -2.1; h < 0.9; h += 0.3) rod([U1 + 0.33, cy + h, 0.3], [U1 + 0.77, cy + h, 0.3], 0.014, STL);
  // six gooseneck lamps over the top, their heads turned down at the poster
  const LMP = []; for (let i = 0; i < 6; i++) { const u = U0 + (i + 0.5) * BW / 6, a = [u, y1 + 0.2, BV], b = [u, y1 + 0.75, BV + 0.55], c = [u, y1 + 0.72, BV + 1.15]; rod(a, b, 0.03, STL); rod(b, c, 0.03, STL);
    put(B, CONEB, u, y1 + 0.5, BV + 1.22, 0.17, 0.26, 0.17, STL, -0.55); LMP.push([u, y1 + 0.52, BV + 1.12]); }
  K.flush();
  // the posters: one texture of three, painted in code (Anton for the words, Caveat Brush for the small line)
  const PW = 1280, PH = Math.round(PW * BH / BW), cv = mkCanvas(PW, PH * 3), tex = canvasTex(cv); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const paint = () => { const g = cv.getContext('2d'); let s0 = 77; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, AN = '"Anton", "Impact", "Arial Narrow", sans-serif', CB = '"Caveat Brush", "Marker Felt", cursive';
    const stroke = (pts, w, col, a = 1) => { g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; for (let k = 0; k < 7; k++) { g.lineWidth = w * (0.35 + r() * 0.5); g.beginPath(); const o = (r() - 0.5) * w * 0.6; pts.forEach(([x, y], i) => i ? g.lineTo(x + o * 0.3, y + o) : g.moveTo(x, y + o)); g.stroke(); } g.restore(); };
    const splat = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); for (let i = 0; i < 14; i++) { const a = r() * TAU, d = s * (1.2 + r() * 1.8); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s * (0.08 + r() * 0.22), 0, TAU); g.fill(); } for (let i = 0; i < 3; i++) { const dx = x + (r() - 0.5) * s; g.fillRect(dx, y, s * 0.16, s * (1 + r() * 2.2)); g.beginPath(); g.arc(dx + s * 0.08, y + s * 2.6, s * 0.13, 0, TAU); g.fill(); } };
    const words = (t, x, y, size, fill, sh, font = AN, al = 'left', maxW = 1e9) => { g.font = size + 'px ' + font; g.textAlign = al; g.textBaseline = 'alphabetic'; const k = Math.min(1, maxW / g.measureText(t).width); g.save(); g.translate(x, y); g.scale(k, 1); if (sh) { g.fillStyle = sh; g.fillText(t, 7, 7); } g.fillStyle = fill; g.fillText(t, 0, 0); g.restore(); };
    const grain = (y, n) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'; g.fillRect(r() * PW, y + r() * PH, 2, 2); } };
    // 1. ART NEVER DIES: night blue, a sweep of warm paint, a palette with flowers growing out of it
    { const y = 0; let gr = g.createLinearGradient(0, y, PW, y + PH); gr.addColorStop(0, '#16163e'); gr.addColorStop(1, '#3a1a52'); g.fillStyle = gr; g.fillRect(0, y, PW, PH);
      stroke([[60, y + 470], [330, y + 380], [640, y + 420], [960, y + 330], [1240, y + 380]], 150, '#ff5a36', 0.9); stroke([[90, y + 420], [420, y + 340], [760, y + 380], [1220, y + 300]], 90, '#ffb627', 0.8); stroke([[180, y + 520], [600, y + 470], [1100, y + 500]], 60, '#ff3d7f', 0.75);
      splat(1080, y + 95, 24, '#ffb627'); splat(470, y + 95, 18, '#2ad1c9'); splat(1210, y + 470, 16, '#ff3d7f');
      g.save(); g.translate(205, y + 380); g.rotate(-0.2); g.fillStyle = '#f2e4c4'; g.beginPath(); g.ellipse(0, 0, 160, 110, 0, 0, TAU); g.fill(); g.fillStyle = '#16163e'; g.beginPath(); g.ellipse(70, 38, 28, 22, 0, 0, TAU); g.fill();
      [['#ff5a36', -95, -30], ['#ffb627', -40, -68], ['#2ad1c9', 30, -70], ['#ff3d7f', 92, -36], ['#7ad15a', -100, 40]].forEach(([c, x, yy]) => { g.fillStyle = c; g.beginPath(); g.arc(x, yy, 22, 0, TAU); g.fill(); }); g.restore();
      [[150, '#ff3d7f', 230], [215, '#ffb627', 280], [275, '#ff5a36', 210], [120, '#2ad1c9', 175]].forEach(([x, c, h]) => { g.strokeStyle = '#4aa050'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y + 330); g.quadraticCurveTo(x + 30, y + 330 - h / 2, x + (r() - 0.5) * 50, y + 330 - h); g.stroke();
        const fx = g.getTransform && 0, tx = x + (r() - 0.5) * 50; void fx; g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.ellipse(tx + Math.cos(a) * 20, y + 330 - h + Math.sin(a) * 20, 17, 10, a, 0, TAU); g.fill(); } g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(tx, y + 330 - h, 11, 0, TAU); g.fill(); });
      words('ART', 470, y + 300, 300, '#fff4e0', '#ff3d7f'); words('NEVER DIES', 470, y + 470, 200, '#fff4e0', '#ff3d7f', AN, 'left', 770); words('keep making', 1205, y + 215, 58, '#ffb627', null, CB, 'right'); grain(y, 4000); }
    // 2. THE CITY IS YOUR CANVAS: cream paper, a great brush laying a blue stroke across it
    { const y = PH; g.fillStyle = '#f3e9d2'; g.fillRect(0, y, PW, PH); stroke([[80, y + 420], [400, y + 330], [760, y + 400], [1180, y + 300]], 170, '#2a3fd6', 0.95); for (let i = 0; i < 7; i++) { const x = 160 + i * 140 + r() * 60; g.fillStyle = '#2a3fd6'; g.fillRect(x, y + 400 - (i % 3) * 30, 12, 60 + r() * 120); g.beginPath(); g.arc(x + 6, y + 470 + r() * 120, 10, 0, TAU); g.fill(); }
      g.save(); g.translate(1150, y + 250); g.rotate(-0.7); g.fillStyle = '#c8925a'; g.fillRect(-14, -330, 28, 300); g.fillStyle = '#b8b8c0'; g.fillRect(-20, -40, 40, 60); g.fillStyle = '#2a2a2e'; g.beginPath(); g.moveTo(-22, 20); g.quadraticCurveTo(0, 130, 22, 20); g.fill(); g.fillStyle = '#2a3fd6'; g.beginPath(); g.moveTo(-14, 70); g.quadraticCurveTo(0, 135, 14, 70); g.fill(); g.restore();
      splat(980, y + 130, 22, '#ff5a36'); words('THE CITY IS', 70, y + 200, 150, '#16163e', null, AN, 'left', 900); words('YOUR CANVAS', 70, y + 400, 200, '#f3e9d2', '#16163e', AN, 'left', 1000); grain(y, 3000); }
    // 3. ART IS LONG, LIFE IS SHORT: deep teal, a sun of brush petals, the old saying under it
    { const y = PH * 2; g.fillStyle = '#0d4f52'; g.fillRect(0, y, PW, PH); const cx = 1000, cy = y + 280; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; stroke([[cx + Math.cos(a) * 70, cy + Math.sin(a) * 70], [cx + Math.cos(a) * 210, cy + Math.sin(a) * 210]], 46, i % 2 ? '#ffb627' : '#ff7a3a', 0.9); }
      g.fillStyle = '#ffd46a'; g.beginPath(); g.arc(cx, cy, 80, 0, TAU); g.fill(); splat(760, y + 520, 14, '#ffb627'); words('ART IS LONG,', 70, y + 250, 190, '#f6efe0', '#06302f', AN, 'left', 760); words('LIFE IS SHORT', 70, y + 450, 170, '#ffb627', '#06302f', AN, 'left', 760); words('ars longa, vita brevis', 74, y + 545, 56, '#f6efe0', null, CB); grain(y, 3000); }
    tex.needsUpdate = true; };
  paint(); Promise.all([gFont('Anton'), gFont('Caveat Brush')]).then(paint);
  const U = { uA: { value: 0 }, uB: { value: 1 }, uM: { value: 0 }, uN: { value: 0 } };
  const m = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.fragmentShader = 'uniform float uA,uB,uM,uN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `float wq=clamp(uM*1.7-vMapUv.x*0.7,0.0,1.0);wq=step(0.5,wq+0.5*(fract(vMapUv.x*24.0)-0.5)*(1.0-abs(2.0*wq-1.0))*2.0);
      vec4 pc=mix(texture2D(map,vec2(vMapUv.x,(vMapUv.y+2.0-uA)/3.0)),texture2D(map,vec2(vMapUv.x,(vMapUv.y+2.0-uB)/3.0)),wq);diffuseColor*=pc;`)
      .replace('#include <emissivemap_fragment>', 'float lit=uN*(0.14+1.2*pow(vMapUv.y,1.8))*(0.8-0.2*cos(vMapUv.x*37.699))+0.1;totalEmissiveRadiance=pc.rgb*lit*vec3(1.0,0.93,0.8);'); };
  m.customProgramCacheKey = () => 'artboard';
  K.plane(BW, BH, m, uc, y0 + BH / 2, BV + 0.1, 0);
  // the lamp heads (one small mesh, aglow at night), a halo each, three lamps in the light map washing the wall
  const lg = bake(LMP.map(([u, y, v]) => { const [x, z] = W(u, v); return [CYL, M4(x, y - 0.06, z, 0, 0, 0, 0.11, 0.03, 0.11), 0xffffff]; })), lm = new THREE.MeshBasicMaterial({ color: 0x555555, toneMapped: false }), lens = new THREE.Mesh(lg, lm); scene.add(lens);
  for (const [u, y, v] of LMP) { const [x, z] = W(u, v); addHalo(x, y - 0.1, z, 1.6, '#ffe2b0', 0.5); }
  for (const u of [U0 + BW / 6, uc, U1 - BW / 6]) K.light(u, y1 - 0.6, BV + 1.4, 0xffe2b0, 3.4, 8);
  return { U, lm }; },
  (st, dt) => { ABRD.t += dt; const P = 22, k = ABRD.t % P; if (k < dt) { ABRD.a = ABRD.b; ABRD.b = (ABRD.b + 1) % 3; } const m = Math.min(1, Math.max(0, (k - (P - 1.8)) / 1.6));
    st.U.uA.value = ABRD.a; st.U.uB.value = ABRD.b; st.U.uM.value = m; if (m >= 1) st.U.uA.value = ABRD.b; const n = 1 - (S.dayK ?? 1); st.U.uN.value = n; st.lm.color.setRGB(0.32 + n * 1.3, 0.3 + n * 1.15, 0.26 + n * 0.85); });
ev('youville', 142.7, 306.45, 239.9, 120, K => {
  const { F } = K, y0 = K.Y(0, 0) + 0.01, cv = -0.62;/* just in front of the turret's foot */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _o = new THREE.Vector3(), _sc = new THREE.Vector3(), up = new THREE.Vector3();
  const putQ = (B, geo, u, y, v, yaw, pitch, sx, sy, sz, col, k = 1) => { const [x, z] = K.W(u, v); _e.set(pitch, F.yaw + yaw, 0); _q.setFromEuler(_e); B.add(geo, _m.compose(_o.set(x, y, z), _q, _sc.set(sx, sy, sz)), col, k); return _q; };
  const BLOOM = [0xf4f2ec, 0xfff6e0, 0xf2d24a, 0xf0a8b8, 0xd8344a, 0xe8e0f0, 0xffb070, 0xb8344a, 0xb898d8, 0xf8c8d0, 0xffd860, 0xc84a6a];
  const WRAPC = [0xb89a72, 0xc8a878, 0x9aa8a4, 0x2a2a2e, 0xa8b8b4, 0xc8a8a8];/* kraft paper, grey and blush tissue, black */
  /* a bouquet laid against the wall: the wrapped stems tipped back, the blooms at the top */
  const bouquet = (u, v, lean, scale = 1) => { const yaw = Math.atan2(u, v - cv), len = 0.34 * scale, w = 0.07 * scale, q = putQ(K.SB, WRAP, u, y0, v, yaw, -lean, w, len, w, pick(WRAPC));
    up.set(0, 1, 0).applyQuaternion(q); const [bx, bz] = K.W(u, v), tx = bx + up.x * len, ty = y0 + up.y * len, tz = bz + up.z * len, c = pick(BLOOM), c2 = pick(BLOOM);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (i ? 0.035 + (i % 3) * 0.018 : 0) * scale; const x = tx + Math.cos(a) * r, z = tz + Math.sin(a) * r; K.SB.add(SPH, _m.compose(_o.set(x, ty + (i ? -0.012 * (i % 3) : 0.025) * scale, z), _q.identity(), _sc.setScalar((0.036 + (i % 2) * 0.008) * scale)), i % 3 ? c : c2); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; K.SB.add(SPH, _m.compose(_o.set(tx + Math.cos(a) * 0.07 * scale, ty - 0.04 * scale, tz + Math.sin(a) * 0.07 * scale), _q.identity(), _sc.set(0.05, 0.012, 0.025).multiplyScalar(scale)), 0x3a6a3a); } };
  // the bouquets: two rows hugging the corner, the back ones taller and leaning on the stone
  for (let i = 0; i < 15; i++) { const a = -1.25 + i * (2.5 / 14) + (rnd() - 0.5) * 0.08, r = 0.22 + rnd() * 0.08; bouquet(Math.sin(a) * r, cv + Math.cos(a) * r, 0.75 + rnd() * 0.25, 1.15 + rnd() * 0.2); }
  for (let i = 0; i < 11; i++) { const a = -1.1 + i * (2.2 / 10) + (rnd() - 0.5) * 0.1, r = 0.48 + rnd() * 0.1; bouquet(Math.sin(a) * r, cv + Math.cos(a) * r, 1.05 + rnd() * 0.25, 0.9 + rnd() * 0.15); }
  // three glass vases of lilies and roses standing among them
  for (const [a, r, h] of [[-0.75, 0.42, 0.3], [0.1, 0.36, 0.36], [0.85, 0.44, 0.26]]) { const u = Math.sin(a) * r, v = cv + Math.cos(a) * r; K.put(K.SB, CYLB, u, y0, v, 0.065, h, 0.065, 0xc8d8dc); K.put(K.SB, CYLB, u, y0 + h - 0.01, v, 0.07, 0.015, 0.07, 0xdce8ea);
    const c = pick(BLOOM); for (let k = 0; k < 6; k++) { const s = k * 1.05; K.rod(K.SB, CYL6, [u, y0 + h * 0.5, v], [u + Math.cos(s) * 0.07, y0 + h + 0.2 + (k % 2) * 0.05, v + Math.sin(s) * 0.07], 0.005, 0x4a7a3a); K.put(K.SB, SPH, u + Math.cos(s) * 0.075, y0 + h + 0.21 + (k % 2) * 0.05, v + Math.sin(s) * 0.075, 0.04, 0.035, 0.04, k % 2 ? c : 0xf8f4ec); } }
  // jar candles along the front, their flames
  const flames = []; for (let i = 0; i < 13; i++) { const a = -1.15 + i * (2.3 / 12), r = 0.66 + (i % 2) * 0.07, u = Math.sin(a) * r, v = cv + Math.cos(a) * r, red = i % 4 === 1;
    K.put(K.SB, CYLB, u, y0, v, 0.034, red ? 0.12 : 0.085, 0.034, red ? 0x8a1a22 : 0xe8e0d0); K.put(K.GB, SPH, u, y0 + (red ? 0.125 : 0.09), v, 0.009, 0.018, 0.009, 0xffc060, 0, 0, 0, 1.7); const [x, z] = K.W(u, v); flames.push([x, y0 + (red ? 0.13 : 0.095), z, rnd() * 9]); }
  // small cards tucked among the flowers, one propped up and readable
  for (let i = 0; i < 6; i++) { const a = -1 + i * 0.4, r = 0.55; K.put(K.SB, BOXB, Math.sin(a) * r, y0 + 0.002, cv + Math.cos(a) * r, 0.1, 0.004, 0.07, 0xf6f2e8, 0, a + 0.3); }
  { const card = cvTex(256, 176, (g, w, h) => { g.fillStyle = '#f6f2e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8b894'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#2a2a30'; g.textAlign = 'center';
      g.font = 'italic 30px Georgia,serif'; g.fillText('In loving memory', w / 2, 74); g.font = 'italic 22px Georgia,serif'; g.fillStyle = '#5a5a60'; g.fillText('you will not be forgotten', w / 2, 112); g.fillStyle = '#b8344a'; g.font = '22px Georgia,serif'; g.fillText('♥', w / 2, 146); });
    const me = K.plane(0.24, 0.165, new THREE.MeshLambertMaterial({ map: card, emissive: 0xffffff, emissiveMap: card, emissiveIntensity: 0.18 }), 0.05, y0 + 0.1, cv + 0.6, 0); me.rotation.order = 'YXZ'; me.rotation.x = -0.35; }
  const L = K.light(0, y0 + 0.5, cv + 0.75, 0xffb060, 1.4, 4.5);
  K.obb(0, cv + 0.25, 0.75, 0.55, y0 + 0.5, y0 - 1);/* (Miko sits in front of them, not in them) */
  K.flush(); const [cx, cz] = K.W(0, cv + 0.35), [sx, sz] = K.W(0, cv + 1.45), [nx, nz] = [F.fx, F.fz];
  return { flames, L, y: y0, cx, cz, sx, sz, nx, nz }; },
  (st, dt, t, d) => { RESP.st = st; if (d < 60) for (const f of st.flames) { const fl = 0.8 + 0.2 * Math.sin(t * 11 + f[3]) * Math.sin(t * 7.3 + f[3] * 2); glowP.push(f[0], f[1], f[2], 0.09 * fl, 1, 0.7, 0.32, 0.9); }
    st.L.i = 1.4 * (0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.7));
    dog.respect = damp(dog.respect || 0, RESP.on ? 1 : 0, RESP.on ? 0.9 : 3, dt);
    const near = !RESP.on && !S.indoor && !S.fly && Math.hypot(dog.pos.x - st.sx, dog.pos.z - st.sz) < 2.6; respPr.style.opacity = near ? 0.92 : 0;
    if (RESP.on && Math.hypot(dog.pos.x - st.sx, dog.pos.z - st.sz) > 6) endRespect(); });
const respPr = document.createElement('div'); respPr.className = 'mk-prompt'; respPr.style.opacity = 0;
respPr.innerHTML = '<b>X</b> pay respect'; document.body.appendChild(respPr);
{ const cs = document.createElement('style'); cs.textContent = 'body.respect>*:not(#c):not(script):not(audio):not(#menu):not(#mainmenu){opacity:0!important;pointer-events:none;transition:opacity 1.6s ease!important}'; document.head.appendChild(cs); }
/* the camera: low, on the street side, slowly drifting round Miko and the flowers */
function respectCam(cam, dt) { const st = RESP.st; if (!st) return; RESP.t += dt; const a = RESP.a0 - Math.min(RESP.t, 40) * 0.018, r = 2.4 - Math.min(RESP.t, 10) * 0.05;
  const fx = (st.cx + dog.pos.x) / 2, fz = (st.cz + dog.pos.z) / 2; RESP.tgt.set(fx, st.y + 0.3, fz); RESP.cam.set(fx + Math.sin(a) * r, st.y + 0.62, fz + Math.cos(a) * r);
  const k = 1 - Math.exp(-dt * 0.9); cam.position.lerp(RESP.cam, k); RESP.look.lerp(RESP.tgt, Math.min(1, k * 2)); cam.lookAt(RESP.look); cam.fov = damp(cam.fov, 40, 0.8, dt); cam.updateProjectionMatrix(); S.camOutTgt = RESP.look; }
function startRespect() { const st = RESP.st; RESP.on = true; RESP.t = 0; RESP.look.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 3);
  RESP.a0 = Math.atan2(st.nx, st.nz) + 1.0;/* begin off to one side, Miko in profile against the flowers */
  dog.yaw = Math.atan2(st.cx - dog.pos.x, st.cz - dog.pos.z); dog.sitReq = true; S.camOut = respectCam; document.body.classList.add('respect');
  muffle(true); setRadioDuck(0.3);/* the town goes muffled and low */ }
function endRespect() { if (!RESP.on) return; RESP.on = false; dog.sitReq = false; S.camOut = null; S.camBack = 1.6; document.body.classList.remove('respect');
  muffle(false); setRadioDuck(1); }
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyX']);/* (C leaves, like every moment; ESC is the menu) */
addEventListener('keydown', e => {
  if (!document.body.classList.contains('playing') || S.indoor || !RESP.st || S.menuOpen) return;
  if (RESP.on) { if (MOVE_KEYS.has(e.code)) { endRespect(); if (e.code === 'KeyX' || e.code === 'KeyC') { e.preventDefault(); e.stopImmediatePropagation(); } } return; }
  if (e.code === 'KeyX' && !e.repeat && !S.fly && Math.hypot(dog.pos.x - RESP.st.sx, dog.pos.z - RESP.st.sz) < 2.6) { startRespect(); e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
function core_groundAt(x, z, y) { return groundAtC(x, z, y); }
// ================================================================ ☕ · the lot straight on from Rue Queen past Rue William, through to Saint-Paul: a little plaza at night — a fountain whose
//  water and lights drift through the colours, two coffee kiosks with tables out, market stalls, fairy lights criss-crossing overhead, trees, planters, benches,
//  people sitting and strolling. (Frame: world.js QLOT, levelled there — u to the north wall, v toward Saint-Paul; the walls stand at u ≈ -9 and 7.5)
function kioskSign(name, sub, col) { return cvTex(1024, 256, (g, w, h) => { g.fillStyle = '#120d0f'; g.fillRect(0, 0, w, h); g.strokeStyle = col; g.lineWidth = 7; g.shadowColor = col; g.shadowBlur = 18; g.strokeRect(16, 16, w - 32, h - 32);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 30; g.fillStyle = '#fff3dc'; g.font = 'italic 600 112px Fraunces, Georgia, serif'; g.fillText(name, w / 2, 106);
  g.shadowBlur = 16; g.fillStyle = col; g.font = '700 40px "Josefin Sans", sans-serif'; g.fillText(sub.split('').join(' '), w / 2, 196); }); }
const PLZ_TUBE = new THREE.CylinderGeometry(1, 1, 1, 36, 1, true).translate(0, 0.5, 0), PLZ_RIM = new THREE.TorusGeometry(1, 0.055, 6, 48).rotateX(PI / 2);
/* the plaza's floor, W across and L along, the fountain's middle fv metres from the William end: small pale stone at the sides, long slabs down the middle walk, dark bands that tie each pair together, a ring round the fountain */
function plazaFloor(W, L, fv) { const k = 36, c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(L * k); const g = c.getContext('2d'), w = c.width, h = c.height, cx = w / 2, st = (x, y, a, b, v) => { const n = v + Math.floor(rnd() * 13); g.fillStyle = `rgb(${n + 3},${n - 2},${n - 12})`; g.fillRect(x + 0.7, y + 0.7, a - 1.4, b - 1.4); };
  g.fillStyle = '#847d71'; g.fillRect(0, 0, w, h); for (let j = 0; j * 14 < h; j++) for (let i = -1; i * 28 < w; i++) st(i * 28 + (j % 2) * 14, j * 14, 28, 14, 158); const hw = 2.3 * k; for (let j = 0; j * 32 < h; j++) for (let i = 0; i < 3; i++) st(cx - hw + i * hw * 2 / 3, j * 32 - (i % 2) * 16, hw * 2 / 3, 32, 186);
  const dark = (x, y, a, b) => { g.fillStyle = '#4e4a44'; g.fillRect(x, y, a, b); const m = Math.max(a, b); for (let q = 0; q < m; q += 16) a > b ? st(x + q, y, 16, b, 96) : st(x, y + q, a, 16, 96); }; for (const x of [cx - hw - 11, cx + hw, 0, w - 14]) dark(x, 0, x === 0 || x === w - 14 ? 14 : 11, h); for (let v = 4; v < L; v += 7.6) if (Math.abs(v - fv) > 5.4) dark(14, v * k, w - 28, 11); dark(0, 0, w, 14); dark(0, h - 14, w, 14);
  g.save(); g.translate(cx, fv * k); for (const [q, v] of [[5.0, 96], [4.72, 190], [3.5, 100], [3.32, 176]]) { g.fillStyle = `rgb(${v + 3},${v - 2},${v - 12})`; g.beginPath(); g.arc(0, 0, q * k, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(70,62,52,.42)'; g.lineWidth = 1.3; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; g.beginPath(); g.moveTo(Math.sin(a) * 3.5 * k, Math.cos(a) * 3.5 * k); g.lineTo(Math.sin(a) * 4.72 * k, Math.cos(a) * 4.72 * k); g.stroke(); } g.beginPath(); g.arc(0, 0, 4.1 * k, 0, TAU); g.stroke(); g.restore(); return c; }
/* its real trees, one in the middle of each garden bed (planted with the town's own, once the ground is cleared) */
function plazaTrees(TREES) { const F = frame(QLOT.x, QLOT.z, 180 - Math.atan2(QLOT.fx, QLOT.fz) * 180 / PI), C = new THREE.Color().setHSL(0.27, 0.46, 0.15); for (const sd of [-1, 1]) for (const [u, v, h, r] of [[5.6, -21.9, 5.0, 1.7], [5.6, -19.1, 4.6, 1.6], [5.4, 4.2, 4.4, 1.5], [5.4, 18.2, 4.4, 1.5], [5.4, 33.2, 4.4, 1.5], [5.6, 43.6, 5.0, 1.75]]) { const [x, z] = F.W(-0.8 + sd * u, v); TREES.push({ x, y: heightAt(x, z), z, h, r, t: 0, lit: true, c: C.clone(), rk: 0, lush: true }); } }
ev('plaza', QLOT.x, QLOT.z, 180 - Math.atan2(QLOT.fx, QLOT.fz) * 180 / PI, 160, K => {
  const { F } = K, STONE = 0xa8a294, STONE2 = 0x8a8478, WOOD = 0x8a5a3a, IRON = 0x24262a, GREEN = [0x2f5a2a, 0x3a6a32, 0x284a24, 0x46783a], FLOW = [0xff6a9a, 0xffd860, 0xf4f0ff, 0xd8344a, 0xb880ff];
  const glow = [], cand = [], walkers = [], WARM = [[1, 0.84, 0.55], [1, 0.74, 0.42], [1, 0.92, 0.75]];
  const bulb = (u, y, v, k = 1) => { const [x, z] = K.W(u, v), c = WARM[glow.length % 3]; K.put(K.GB, SPH0, u, y, v, 0.035, 0.035, 0.035, 0xffe0a8, 0, 0, 0, 1.6); glow.push([x, y, z, ...c, rnd() * 6, k]); };
  let floor = null, FL0 = null;
  // all of it paved, the pavers on the levelled ground; a darker ring round the fountain
  { const uc = -0.8, w = 17.2, v0 = QLOT.v0 + 1.2, v1 = QLOT.v1, L = v1 - v0, vc = (v0 + v1) / 2, g = new THREE.PlaneGeometry(w, L, Math.ceil(w), Math.ceil(L)).rotateX(-PI / 2), pa = g.attributes.position, t = new THREE.CanvasTexture(plazaFloor(w, L, 12 - v0)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;/* (2026-12-25, the owner: "have better greens around and make it look clean": one drawn floor, a walk down the middle, a ring round the fountain) */
    for (let i = 0; i < pa.count; i++) pa.setY(i, K.Y(uc + pa.getX(i), vc + pa.getZ(i)) + 0.04); g.computeVertexNormals();
    const me = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); const [x, z] = K.W(uc, vc); me.position.set(x, 0, z); me.rotation.y = F.yaw; scene.add(me); floor = me; FL0 = [uc - w / 2, v0, w, L]; }
  // the fountain: a low stone basin, a column and a bowl that spills over; the water and its lights are drawn each frame
  const FU = -0.8, FV = 12, fy = K.Y(FU, FV) + 0.04;
  K.put(K.SB, PLZ_TUBE, FU, fy, FV, 2.75, 0.5, 2.75, STONE); K.put(K.SB, PLZ_RIM, FU, fy + 0.5, FV, 2.66, 2.66, 2.66, STONE2);
  K.put(K.SB, CYLB, FU, fy, FV, 2.6, 0.3, 2.6, 0x1e2a30); K.put(K.SB, CYLB, FU, fy + 0.3, FV, 0.34, 1.0, 0.34, STONE); K.put(K.SB, CYLB, FU, fy + 0.3, FV, 0.5, 0.25, 0.5, STONE2);
  K.put(K.SB, SPH, FU, fy + 1.32, FV, 1.0, 0.24, 1.0, STONE); K.put(K.SB, PLZ_RIM, FU, fy + 1.36, FV, 1.0, 1.0, 1.0, STONE2); K.put(K.SB, CYLB, FU, fy + 1.36, FV, 0.16, 0.5, 0.16, STONE); K.put(K.SB, SPH, FU, fy + 1.9, FV, 0.2, 0.16, 0.2, STONE2);
  const wmat = new THREE.MeshBasicMaterial({ color: 0x103040, toneMapped: false }), bmat = new THREE.MeshBasicMaterial({ color: 0x103040, toneMapped: false });
  for (const [r, y, m] of [[2.6, fy + 0.4, wmat], [0.93, fy + 1.45, bmat]]) { const me = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-PI / 2), m); const [x, z] = K.W(FU, FV); me.position.set(x, y, z); scene.add(me); }
  K.obb(FU, FV, 2.0, 2.0, fy + 0.55, fy - 1, PI / 4); K.obb(FU, FV, 2.0, 2.0, fy + 0.55, fy - 1, 0);/* (two squares: near enough a ring) */
  const fl = K.light(FU, fy + 1.2, FV, 0x60c0ff, 5, 12), [fcx, fcz] = K.W(FU, FV);
  // a little tree in a round stone planter, fairy lights wound through the crown
  const tree = (u, v, s = 1) => { const y = K.Y(u, v), o = K.OBJ(u, y, v, rnd() * TAU); o.add(K.SB, CYLB, 0, 0, 0, 0.85, 0.5, 0.85, STONE); o.add(K.SB, CYLB, 0, 0.5, 0, 0.78, 0.03, 0.78, 0x2a2018);
    o.add(K.SB, CYLB, 0, 0.5, 0, 0.1 * s, 2.3 * s, 0.1 * s, 0x4a3a2a); for (let b = 0; b < 3; b++) { const a = b * 2.1; o.add(K.SB, CYLB, Math.sin(a) * 0.25, 0.5 + 1.9 * s, Math.cos(a) * 0.25, 0.05, 0.9 * s, 0.05, 0x4a3a2a, Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); }
    for (let f = 0; f < 8; f++) { const a = f * 2.4, r = f ? 0.75 * s : 0, h = (f ? 2.9 + (f % 3) * 0.45 : 3.4) * s; o.add(K.SB, SPH, Math.sin(a) * r, 0.5 + h, Math.cos(a) * r, (0.95 + rnd() * 0.3) * s, (0.8 + rnd() * 0.25) * s, (0.95 + rnd() * 0.3) * s, GREEN[f % 4]); }
    for (let i = 0; i < 34; i++) { const a = i * 0.9, f = i / 34, r = (1.35 - Math.abs(f - 0.45) * 0.9) * s, [bu, bv] = o.L(Math.sin(a) * r, Math.cos(a) * r); bulb(bu, y + 0.5 + (2.4 + f * 1.9) * s, bv); }
    K.obb(u, v, 0.85, 0.85, y + 0.5, y - 1); };
  // a long planter of bushes and flowers, along a wall
  const planter = (u, v, len) => { const y = K.Y(u, v); K.put(K.SB, BOXB, u, y, v, 0.8, 0.55, len, 0x5a4636); K.put(K.SB, BOXB, u, y + 0.55, v, 0.9, 0.05, len + 0.1, 0x6a5444);
    for (let i = 0; i < len / 0.45; i++) { const vv = v - len / 2 + 0.3 + i * 0.45; K.put(K.SB, SPH, u + (rnd() - 0.5) * 0.25, y + 0.72 + rnd() * 0.1, vv, 0.32, 0.28, 0.3, GREEN[i % 4], 0, 0, 0, 1, 0.25); if (rnd() < 0.5) K.put(K.SB, SPH, u + (rnd() - 0.5) * 0.4, y + 0.95, vv, 0.06, 0.06, 0.06, pick(FLOW), 0, 0, 0, 1, 0.3); }
    K.obb(u, v, 0.45, len / 2, y + 0.6, y - 1); };
  // a bench (people on it, facing ry)
  const bench = (u, v, ry, sit = []) => { const y = K.Y(u, v), o = K.OBJ(u, y, v, ry); o.add(K.SB, BOXB, 0, 0.42, 0, 1.7, 0.06, 0.46, WOOD); o.add(K.SB, BOXB, 0, 0.5, -0.22, 1.7, 0.42, 0.05, WOOD, -0.18);
    for (const d of [-0.75, 0.75]) o.add(K.SB, BOXB, d, 0, 0, 0.06, 0.44, 0.46, IRON); K.obb(u, v, 0.9, 0.3, y + 0.5, y - 1, ry); for (const d of sit) { const [pu, pv] = o.L(d, 0.02); K.person(pu, pv, ry, 'chair', { y }); } };
  // café tables out: a round table, two chairs, the people at it
  const table = (u, v, who = [1, 1]) => { const y = K.Y(u, v); K.put(K.SB, CYLB, u, y, v, 0.26, 0.03, 0.26, IRON); K.put(K.SB, CYLB, u, y, v, 0.04, 0.72, 0.04, IRON); K.put(K.SB, CYLB, u, y + 0.72, v, 0.38, 0.03, 0.38, 0x3a3e3a);
    K.put(K.SB, CYLB, u + 0.12, y + 0.75, v, 0.04, 0.09, 0.04, 0xf4efe6); K.put(K.SB, CYLB, u - 0.1, y + 0.75, v + 0.08, 0.04, 0.09, 0.04, 0xf4efe6); { const L = AUDIT.CUPS2 || (AUDIT.CUPS2 = []); for (const [cu, cv] of [[u + 0.12, v], [u - 0.1, v + 0.08]]) { const [x, z] = K.W(cu, cv); if (!L.some(q => Math.abs(q[0] - x) < 0.05 && Math.abs(q[1] - z) < 0.05)) L.push([x, z, y + 0.84]); } }/* (their steam: wow.js) */ K.put(K.GB, CYLB, u, y + 0.75, v - 0.1, 0.03, 0.05, 0.03, 0xffb060, 0, 0, 0, 1.4); { const [x, z] = K.W(u, v - 0.1); cand.push([x, y + 0.84, z, rnd() * 6]); }
    K.obb(u, v, 0.38, 0.38, y + 0.75, y - 1); who.forEach((p, i) => { const a = i ? -PI / 2 : PI / 2, cu = u + Math.sin(a) * 0.62, cv = v + Math.cos(a) * 0.62, ry = a + PI, o = K.OBJ(cu, y, cv, ry);
      o.add(K.SB, BOXB, 0, 0.42, 0, 0.42, 0.04, 0.42, IRON); o.add(K.SB, BOXB, 0, 0.44, -0.2, 0.42, 0.44, 0.03, IRON); for (const [a2, b2] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) o.add(K.SB, CYLB, a2, 0, b2, 0.015, 0.42, 0.015, IRON);
      if (p) K.person(cu, cv, ry, 'chair', { y }); }); };
  // a coffee kiosk against a wall (side +1: the north wall, its hatch to -u), the barista inside, its sign on the roof over the hatch
  const kiosk = (u, v, side, name, sub, col, wall) => { const y = K.Y(u, v), ry = -side * PI / 2, o = K.OBJ(u, y, v, ry);
    o.add(K.SB, BOXB, 0, 0, -0.95, 2.8, 2.6, 0.1, wall); for (const d of [-1.35, 1.35]) o.add(K.SB, BOXB, d, 0, 0, 0.1, 2.6, 2.0, wall); o.add(K.SB, BOXB, 0, 2.6, 0, 3.1, 0.12, 2.3, 0x2a2622);
    o.add(K.SB, BOXB, 0, 0, 0.95, 2.8, 1.0, 0.1, wall); o.add(K.SB, BOXB, 0, 1.0, 1.0, 2.9, 0.06, 0.42, 0x6a4a30); o.add(K.SB, BOXB, 0, 1.95, 0.95, 2.8, 0.65, 0.1, wall); o.add(K.SB, BOXB, 0, 0, 0, 2.6, 0.02, 1.8, 0x3a2e26);
    o.add(K.GB, BOXB, 0, 1.15, -0.89, 2.5, 0.8, 0.02, 0xffc890, 0, 0, 0, 0.8); for (const sh of [1.4, 1.75]) o.add(K.SB, BOXB, 0, sh, -0.82, 2.4, 0.03, 0.2, 0x5a3e2a); for (let i = 0; i < 9; i++) o.add(K.SB, CYLB, -1.0 + i * 0.25, 1.43, -0.82, 0.05, 0.1, 0.05, pick([0xf4efe6, 0x2a2a2e, col === '#ffb060' ? 0xc85a2a : 0x2a8a8a]));
    o.add(K.SB, BOXB, -0.6, 1.03, -0.55, 0.62, 0.48, 0.42, 0x9a9aa2); o.add(K.GB, BOXB, -0.6, 1.3, -0.33, 0.4, 0.06, 0.02, 0xff5a2a, 0, 0, 0, 1.2); o.add(K.SB, BOXB, 0.6, 1.03, 0.75, 0.5, 0.06, 0.3, 0x1a1a1c); o.add(K.GB, SPH, 0, 2.45, 0, 0.1, 0.1, 0.1, 0xffe0b0, 0, 0, 0, 1.5);
    for (let s = 0; s < 6; s++) o.add(K.SB, BOXB, -1.4 + s * 0.467 + 0.233, 2.32, 1.3, 0.467, 0.04, 0.72, s % 2 ? 0xf2efe8 : (col === '#ffb060' ? 0xb8402a : 0x2a6a6a), 0.38);
    o.add(K.SB, BOXB, 0, 2.72, 0.45, 2.7, 0.66, 0.12, 0x141012); { const [su, sv] = o.L(0, 0.52); K.plane(2.56, 0.64, litMat({ map: kioskSign(name, sub, col), emissive: 0xffffff, emissiveIntensity: 0.75 }), su, y + 3.05, sv, ry); }
    { const [lu, lv] = o.L(0, 1.7); K.light(lu, y + 2.3, lv, 0xffc890, 4, 9); } K.obb(u, v, 1.45, 1.1, y + 2.7, y - 1, ry);
    { const [pu, pv] = o.L(0.35, -0.25); K.person(pu, pv, ry, 'stand', { shirt: 0x1a1a1e }); } { const [pu, pv] = o.L(0.5, 1.75); K.person(pu, pv, ry + PI, 'stand'); } };
  // a market stall against a wall: legs, a striped awning, the counter and its goods, a vendor behind, someone browsing
  const stall = (u, v, side, col, kind) => { const y = K.Y(u, v), ry = -side * PI / 2, o = K.OBJ(u, y, v, ry);
    for (const [a, b] of [[-1.2, -0.8], [1.2, -0.8], [-1.2, 0.8], [1.2, 0.8]]) o.add(K.SB, CYLB, a, 0, b, 0.03, b < 0 ? 2.5 : 2.2, 0.03, 0x3a3a3e); for (let s = 0; s < 6; s++) o.add(K.SB, BOXB, -1.25 + s * 0.5 + 0.25, 2.3, 0.05, 0.5, 0.05, 1.95, s % 2 ? 0xf2efe8 : col, -0.14);
    o.add(K.SB, BOXB, 0, 0.75, 0.55, 2.4, 0.06, 0.7, 0x8a6a48); stallGoods(K, o, kind, col); o.add(K.SB, BOXB, 0, 0, 0.45, 2.3, 0.75, 0.6, 0x5a4030);
    for (const a of [-0.8, 0, 0.8]) { const [bu, bv] = o.L(a, 0.75); bulb(bu, y + 2.08, bv, 2.2); }
    K.obb(...o.L(0, 0.2), 1.3, 0.95, y + 2.3, y - 1, ry); { const [pu, pv] = o.L(0.2, -0.35); K.person(pu, pv, ry, 'stand'); } { const [pu, pv] = o.L(-0.5 + rnd(), 1.45); K.person(pu, pv, ry + PI + (rnd() - 0.5) * 0.4, 'stand'); } };

  /* (2026-12-25, the owner: "make this plaza be more detailed and alive. have better greens around and make it look clean")
     everything in pairs either side of the middle walk (MU): garden beds with real trees, terraces by the two kiosks, three stalls facing three, four benches round the fountain */
  const MU = -0.8, side2 = f => { for (const sd of [-1, 1]) f(sd, u => MU + sd * u); };
  // a garden bed: pale stone with a seat-wide lip and a warm line under it, clipped box round the edge, then grasses, lavender and flowers in drifts of one colour
  const bed = (u, v, w, len, col, tall = 0) => { const y = K.Y(u, v), H = 0.46, x0 = w / 2 - 0.12, z0 = len / 2 - 0.12; for (const sd of [-1, 1]) { K.put(K.SB, BOXB, u + sd * x0, y - 0.1, v, 0.24, H + 0.1, len, 0xc9c2b4); K.put(K.SB, BOXB, u, y - 0.1, v + sd * z0, w - 0.48, H + 0.1, 0.24, 0xc9c2b4); K.put(K.SB, BOXB, u + sd * (x0 - 0.02), y + H, v, 0.34, 0.06, len + 0.06, 0xe6dfd0); K.put(K.SB, BOXB, u, y + H, v + sd * (z0 - 0.02), w - 0.6, 0.06, 0.34, 0xe6dfd0); K.put(K.GB, BOXB, u + sd * (x0 + 0.125), y + H - 0.05, v, 0.012, 0.03, len - 0.3, 0xffd9a0, 0, 0, 0, 0.9); }
    K.put(K.SB, BOXB, u, y, v, w - 0.46, H - 0.02, len - 0.46, 0x3a2a1e); const iw = w / 2 - 0.42, il = len / 2 - 0.42, nb = Math.max(2, Math.round(len / 0.42)), G2 = [0x3f7a38, 0x4a8a40, 0x356c32];
    for (let k = 0; k < nb; k++) for (const sd of [-1, 1]) K.put(K.SB, LEAFY, u + sd * iw, y + H + 0.1, v - il + (k + 0.5) * 2 * il / nb, 0.46, 0.4 + tall, 0.5, G2[k % 3], 0, k * 1.3);
    if (iw > 0.4) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) K.put(K.SB, LEAFY, u + (k - 1) * iw * 0.66, y + H + 0.1, v + sd * il, 0.5, 0.4 + tall, 0.46, G2[(k + 1) % 3], 0, k);
    if (iw > 0.4) for (let k = 0; k < Math.round(len * 3.2); k++) { const a = u + (rnd() - 0.5) * iw * 1.5, b = v + (rnd() - 0.5) * il * 1.7, kd = k % 4; if (kd === 0) for (let q = 0; q < 8; q++) { const an = q * 0.8; K.put(K.SB, BOXB, a + Math.sin(an) * 0.05, y + H - 0.03, b + Math.cos(an) * 0.05, 0.018, 0.62 + rnd() * 0.25, 0.03, q % 2 ? 0x7fae52 : 0x98bf66, Math.cos(an) * 0.32, 0, -Math.sin(an) * 0.32, 1, 0.25); }
        else if (kd === 1) for (let q = 0; q < 5; q++) { const c = a + (rnd() - 0.5) * 0.3, e = b + (rnd() - 0.5) * 0.3, h = 0.42 + rnd() * 0.14; K.put(K.SB, BOXB, c, y + H - 0.03, e, 0.015, h, 0.015, 0x5a8a4a, 0, 0, 0, 1, 0.25); K.put(K.SB, SPH0, c, y + H + h, e, 0.035, 0.11, 0.035, 0x8a72d0, 0, 0, 0, 1, 0.3); }
        else { K.put(K.SB, LEAFY, a, y + H + 0.03, b, 0.42, 0.3, 0.42, G2[k % 3], 0, k); for (let q = 0; q < 6; q++) K.put(K.SB, SPH0, a + (rnd() - 0.5) * 0.4, y + H + 0.2 + rnd() * 0.08, b + (rnd() - 0.5) * 0.4, 0.055, 0.05, 0.055, q % 3 ? col : 0xffffff, 0, 0, 0, 1, 0.3); } }
    K.obb(u, v, w / 2 + 0.03, len / 2 + 0.03, y + H + 0.06, y - 1); };
  side2((sd, U) => { bed(U(5.6), -20.5, 2.2, 6, 0xff9ac8); bed(U(5.4), 4.2, 2.2, 3.2, 0xffd86a); bed(U(5.4), 18.2, 2.2, 2.4, 0xff9ac8); bed(U(5.4), 33.2, 2.2, 2.6, 0xffd86a); bed(U(5.6), 43.6, 2.2, 3.6, 0xff9ac8); });
  bed(-9.2, -15, 1.0, 13, 0xffffff, 0.42);/* (a clipped hedge along the open side, by the lot next door) */
  kiosk(-7.4, -10, -1, 'Café Queen', 'ESPRESSO', '#ffb060', 0x2a4a3e); kiosk(5.9, 38.3, 1, 'Torréfacteur', 'CAFÉ · THÉ', '#7ae0d0', 0x5a2a2a);
  side2((sd, U) => { table(U(3.3), -14, sd < 0 ? [1, 1] : [1, 0]); table(U(3.3), -10, sd < 0 ? [1, 0] : [1, 1]); table(U(3.3), -6, sd < 0 ? [0, 1] : [0, 0]); table(U(3.3), 36.6, sd < 0 ? [1, 0] : [1, 1]); table(U(3.3), 40.4, sd < 0 ? [1, 1] : [0, 1]); });
  [[3.7, 3.7, [-0.4, 0.42]], [-3.7, 3.7, [0.3]], [3.7, -3.7, [-0.35]], [-3.7, -3.7, [-0.4, 0.4]]].forEach(([a, b, sit]) => bench(FU + a, FV + b, Math.atan2(-a, -b), sit));
  side2((sd, U) => { const kinds = sd > 0 ? ['fruit', 'flowers', 'honey'] : ['crafts', 'candles', 'bread']; [21.7, 25.5, 29.3].forEach((v, i) => stall(U(5.9), v, sd, i % 2 ? 0x2f6f63 : 0xb8483a, kinds[i])); });
  // by the fountain: a parent with two children at the rim, two friends talking, a painter at an easel, somebody watering a bed
  K.person(FU + 3.15, FV - 0.55, -PI / 2, 'point'); K.person(FU + 3.05, FV + 0.25, -PI / 2, 'cheer', { s: 0.62 }); K.person(FU + 3.0, FV + 0.95, -PI / 2, 'look', { s: 0.7 }); K.person(FU - 3.4, FV - 0.4, 0.2, 'talk'); K.person(FU - 3.3, FV + 0.55, PI - 0.2, 'stand');
  { const eu = FU + 0.9, ev2 = FV - 5.9, y = K.Y(eu, ev2), ry = PI, e = easel(K, eu, y, ev2, ry, 0.8, 0.62); K.plane(0.8, 0.62, new THREE.MeshLambertMaterial({ map: cvTex(256, 200, (g, w, h) => { g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#9db7c4'; g.fillRect(0, 0, w, h * 0.45); g.fillStyle = '#a5523f'; g.fillRect(0, 20, w * 0.26, h * 0.6); g.fillStyle = '#8a8d90'; g.fillRect(w * 0.76, 12, w * 0.24, h * 0.62); g.fillStyle = '#c9c0ae'; g.beginPath(); g.ellipse(w / 2, h * 0.72, 66, 18, 0, 0, TAU); g.fill(); g.fillStyle = '#4f93a8'; g.beginPath(); g.ellipse(w / 2, h * 0.7, 54, 12, 0, 0, TAU); g.fill(); g.fillStyle = '#d8d0bf'; g.fillRect(w / 2 - 6, h * 0.42, 12, 50); for (const [a, b] of [[60, 96], [200, 92], [84, 88], [178, 90]]) { g.fillStyle = '#5d9150'; g.beginPath(); g.arc(a, b, 18, 0, TAU); g.fill(); } }) }), e.u, e.y, e.v, ry).rotation.x = -e.tilt; K.obb(eu, ev2, 0.4, 0.3, y + 1.4, y - 1); K.person(eu + 0.1, ev2 - 0.85, 0, 'point'); }
  { const gu = MU - 3.95, gv = 17.6, y = K.Y(gu, gv), o = K.OBJ(gu - 0.42, y, gv + 0.2, 0); K.person(gu, gv, -PI / 2, 'look', { shirt: 0x4a7a4a }); o.add(K.SB, CYLB, 0.1, 0, 0.35, 0.13, 0.26, 0.13, 0x3f8f86); o.add(K.SB, CYLB, -0.02, 0.12, 0.35, 0.025, 0.3, 0.025, 0x3f8f86, 0, 0, 0.8); }
  // birds round the fountain and butterflies over the beds: one draw each
  const birds = { n: 9, m: new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshLambertMaterial(), 27), L: [] }; for (let i = 0; i < birds.n; i++) { const a = rnd() * TAU, q = 3.3 + rnd() * 1.1; birds.L.push({ a, r: q, ta: a, ph: rnd() * 9, h: rnd() * TAU }); const c = new THREE.Color([0x8a909a, 0x6f7680, 0xa9a29a][i % 3]); birds.m.setColorAt(i * 3, c); birds.m.setColorAt(i * 3 + 1, new THREE.Color(0x4a6a66)); birds.m.setColorAt(i * 3 + 2, new THREE.Color(0x3a3e46)); } birds.m.frustumCulled = false; scene.add(birds.m);
  const flies = { m: new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.1).rotateX(-PI / 2).translate(0.0375, 0, 0), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xd8d8d8 }), 24), L: [] }; for (let i = 0; i < 12; i++) { const bv = [-20.5, 4.2, 18.2, 33.2, 43.6][i % 5], u = MU + (i % 2 ? 5.5 : -5.5); flies.L.push({ u, v: bv, y: K.Y(u, bv) + 1.15, ph: rnd() * 20 }); const c = new THREE.Color([0xffc24a, 0xffffff, 0x8ab8ff][i % 3]); flies.m.setColorAt(i * 2, c); flies.m.setColorAt(i * 2 + 1, c); } flies.m.frustumCulled = false; scene.add(flies.m);
  // fairy lights criss-crossing overhead, pole to pole along the two walls (no pole in front of a shop sign)
  const PS = [-24, -15, -6, 1, 13, 21, 32, 40, 46].map(v => [-8.3, v]), PN = [-24, -15, -10, 0, 8, 18, 33, 41, 46].map(v => [6.85, v]), PH = 4.9;
  for (const [u, v] of PS.concat(PN)) { const y = K.Y(u, v); K.put(K.SB, CYLB, u, y, v, 0.05, PH, 0.05, IRON); K.put(K.SB, SPH, u, y + PH, v, 0.07, 0.07, 0.07, IRON); }
  const string = (a, b) => { const ya = K.Y(a[0], a[1]) + PH - 0.15, yb = K.Y(b[0], b[1]) + PH - 0.15, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.55), sag = 0.5 + L * 0.04; let p = null;
    for (let i = 0; i <= n; i++) { const f = i / n, u = lerp(a[0], b[0], f), v = lerp(a[1], b[1], f), y = lerp(ya, yb, f) - Math.sin(f * PI) * sag, q = [u, y, v]; if (p) K.rod(K.SB, CYLB, p, q, 0.006, 0x1a1a1c); p = q; if (i && i < n) bulb(u, y - 0.05, v); } };
  for (let i = 0; i + 1 < PS.length; i++) { string(PS[i], PN[i + 1]); string(PN[i], PS[i + 1]); } string(PS[0], PN[0]); string(PS[PS.length - 1], PN[PN.length - 1]);
  for (const [u, v, c, i, r] of [[1.5, -18, 0xffd0a0, 5, 15], [0.5, 27, 0xffc890, 6, 16], [-2, 40, 0xffd0a0, 4, 12]]) K.light(u, K.Y(u, v) + 4.2, v, c, i, r);
  // strolling about: one loop round the square, people spread along it
  const LOOP = [[0.7, -26], [0.7, 6.5], [1.9, 8.6], [2.85, 11], [2.85, 13], [1.9, 15.4], [0.7, 17.5], [0.7, 45], [-2.3, 45], [-2.3, 17.5], [-3.5, 15.4], [-4.45, 13], [-4.45, 11], [-3.5, 8.6], [-2.3, 6.5], [-2.3, -26]];/* (up one side of the middle walk, round the fountain, down the other) */
  const SEG = []; let LL = 0; for (let i = 0; i < LOOP.length; i++) { const a = LOOP[i], b = LOOP[(i + 1) % LOOP.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); SEG.push([a, b, LL, l]); LL += l; }
  for (let i = 0; i < 10; i++) { const s = (i / 10 * LL + (i % 3 === 1 ? -8 : 0) + rnd() * 5 + LL) % LL, g = SEG.find(q => s < q[2] + q[3]) || SEG[0], f = (s - g[2]) / g[3], n0 = EVB.cur.length; K.person(lerp(g[0][0], g[1][0], f), lerp(g[0][1], g[1][1], f), Math.atan2(g[1][0] - g[0][0], g[1][1] - g[0][1]), 'stand'); const q = EVB.cur[n0]; if (q) { q.clip = 'walk'; walkers.push({ q, s, sp: 1.0 + rnd() * 0.3 }); } }/* (before the bodies are baked they just stand on the loop) */
  /* (2026-12-26) the strings light the floor under them: every bulb's warm pool drawn once into one small picture, laid on the paving as its light (no lamp, no draw more) */
  { const LW = 96, LH = 384, [u0, v0, w, L] = FL0, t = cvTex(LW, LH, g => { g.fillStyle = '#000'; g.fillRect(0, 0, LW, LH); g.globalCompositeOperation = 'lighter';
      for (const q of glow) { const dx = q[0] - F.x, dz = q[2] - F.z, u = dx * F.fz - dz * F.fx, v = dx * F.fx + dz * F.fz, x = (u - u0) / w * LW, y = (v - v0) / L * LH, r = 13; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,190,110,.17)'); gr.addColorStop(0.5, 'rgba(255,176,96,.07)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } });
    floor.material.lightMap = t; floor.material.lightMapIntensity = 0; }
  K.flush(); return { floor, glow, cand, walkers, SEG, LL, wmat, bmat, fl, fcx, fcz, fy, birds, flies };
}, (st, dt, t, d, F) => {
  st.floor.material.lightMapIntensity = 2.6 * (TOD.lampK ?? 1) * (1 + 0.03 * Math.sin(t * 2.1));
  // the strollers along the loop, turning smoothly at the corners
  for (const w of st.walkers) { w.s = (w.s + dt * w.sp) % st.LL; let g = st.SEG[0]; for (const sg of st.SEG) if (w.s >= sg[2] && w.s < sg[2] + sg[3]) { g = sg; break; } const f = (w.s - g[2]) / (g[3] || 1), u = lerp(g[0][0], g[1][0], f), v = lerp(g[0][1], g[1][1], f), [x, z] = F.W(u, v);
    const q = w.q, ty = F.yaw + Math.atan2(g[1][0] - g[0][0], g[1][1] - g[0][1]); let dy = Math.atan2(Math.sin(ty - q.yaw), Math.cos(ty - q.yaw)); q.yaw += dy * Math.min(1, dt * 3); q.x = x; q.z = z; q.y = heightAt(x, z); }
  if (d < 90) { const B = st.birds, m4 = _bm, W3 = _bq; for (let i = 0; i < B.n; i++) { const b = B.L[i], step = Math.floor((t + b.ph) / 4); if (b.k !== step) { b.k = step; b.ta = b.a + (Math.sin(step * 12.9 + i * 7.1)) * 0.5; } const da = b.ta - b.a, mv = Math.abs(da) > 0.01; b.a += Math.sign(da) * Math.min(Math.abs(da), dt * 0.16); const x = st.fcx + Math.sin(b.a) * b.r, z = st.fcz + Math.cos(b.a) * b.r, yaw = b.a + (da > 0 ? PI / 2 : -PI / 2), pk = mv ? 0 : Math.max(0, Math.sin(t * 5 + b.ph)) * 0.75, hop = mv ? Math.abs(Math.sin(t * 9 + b.ph)) * 0.015 : 0, sx = Math.sin(yaw), cz = Math.cos(yaw), y = st.fy + 0.1 + hop;
      _be.set(-0.25, yaw, 0, 'YXZ'); B.m.setMatrixAt(i * 3, m4.compose(_bp.set(x, y, z), W3.setFromEuler(_be), _bs.set(0.065, 0.06, 0.12))); B.m.setMatrixAt(i * 3 + 1, m4.compose(_bp.set(x + sx * (0.1 + pk * 0.03), y + 0.085 - pk * 0.12, z + cz * (0.1 + pk * 0.03)), W3, _bs.set(0.035, 0.04, 0.045))); B.m.setMatrixAt(i * 3 + 2, m4.compose(_bp.set(x - sx * 0.15, y - 0.01, z - cz * 0.15), W3, _bs.set(0.035, 0.012, 0.07))); } B.m.instanceMatrix.needsUpdate = true; B.m.visible = true;
    const L = st.flies; for (let i = 0; i < L.L.length; i++) { const f = L.L[i], tt = t * 0.5 + f.ph, [x, z] = F.W(f.u + Math.sin(tt * 1.3) * 0.9, f.v + Math.cos(tt * 0.9) * 1.4), y = f.y + Math.sin(tt * 2.7) * 0.25, yaw = tt * 1.1, w = 0.35 + Math.abs(Math.sin(t * 11 + f.ph)) * 0.95; for (const k of [0, 1]) { _be.set(0, yaw + (k ? PI : 0), w, 'YXZ'); L.m.setMatrixAt(i * 2 + k, m4.compose(_bp.set(x, y, z), W3.setFromEuler(_be), _bs.set(1, 1, 1))); } } L.m.instanceMatrix.needsUpdate = true; L.m.visible = S.hour === undefined || (S.hour > 6.5 && S.hour < 20); } else { st.birds.m.visible = false; st.flies.m.visible = false; }
  // the fountain: its colour drifts all the way round in a little over a minute
  const h = (t * 0.015) % 1; _fc.setHSL(h, 0.75, 0.2); st.wmat.color.copy(_fc); _fc.setHSL((h + 0.04) % 1, 0.7, 0.26); st.bmat.color.copy(_fc); st.fl.color.setHSL(h, 0.85, 0.6);
  if (d < 170) { const { fcx: cx, fcz: cz, fy } = st, k = 1 + d / 60;
    _fc.setHSL(h, 0.9, 0.62); const R0 = _fc.r, G0 = _fc.g, B0 = _fc.b; _fc.setHSL((h + 0.06) % 1, 0.5, 0.82); const R1 = _fc.r, G1 = _fc.g, B1 = _fc.b;
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; glowP.push(cx + Math.cos(a) * 2.25, fy + 0.44, cz + Math.sin(a) * 2.25, 0.8 * k, R0, G0, B0, 0.7 + 0.25 * Math.sin(t * 1.3 + i)); }/* lights under the water round the rim */
    for (let i = 0; i < 26; i++) { const p = (t * 0.55 + i / 26) % 1, a = i * 2.4, r = 0.1 + p * 0.85; glowP.push(cx + Math.cos(a) * r, fy + 1.95 + 2.6 * p * (1 - p) * 1.6 - p * 0.45, cz + Math.sin(a) * r, 0.3 * k, R1, G1, B1, 0.9 * (1 - p * 0.4)); }/* the plume off the top into the bowl */
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const a = i / 12 * TAU, p = (t * 0.9 + j / 3 + i * 0.13) % 1; glowP.push(cx + Math.cos(a) * (0.96 + p * 0.2), fy + 1.42 - p * p * 1.0, cz + Math.sin(a) * (0.96 + p * 0.2), 0.22 * k, R1, G1, B1, 0.75); }/* spilling over the bowl's lip */
    for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) { const a = i / 8 * TAU + 0.2, p = (t * 0.7 + j / 7) % 1, r = 2.45 - p * 1.25; glowP.push(cx + Math.cos(a) * r, fy + 0.5 + 4 * 0.75 * p * (1 - p), cz + Math.sin(a) * r, 0.26 * k, R0 * 0.6 + R1 * 0.4, G0 * 0.6 + G1 * 0.4, B0 * 0.6 + B1 * 0.4, 0.75); } }/* eight arcs from the rim to the middle */
  if (d < 150) { const k = 1 + d / 50; for (const [x, y, z, r, g, b, ph, s] of st.glow) { const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + ph); glowP.push(x, y, z, (0.18 + tw * 0.1) * k * (s || 1), r, g, b, 0.45 + tw * 0.5); }
    for (const [x, y, z, ph] of st.cand) { const f = 0.8 + 0.2 * Math.sin(t * 9 + ph) * Math.sin(t * 5.3 + ph * 2); glowP.push(x, y, z, 0.18 * f, 1, 0.66, 0.3, 0.8); } }/* the fairy lights twinkle; candles on the tables */
  else for (let i = 0; i < st.glow.length; i += 4) { const [x, y, z, r, g, b] = st.glow[i]; glowP.push(x, y, z, 0.6, r, g, b, 0.7); } });
const _fc = new THREE.Color(), _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(), _bp = new THREE.Vector3(), _bs = new THREE.Vector3();
// ================================================================ ✨ · Cours Le Royer, a promenade under fairy lights; the pocket park on the two parking lots of Rue Saint-François-Xavier
//  (world.js ROYER / LOTN / LOTS and dressSites: the trees, lanterns, benches, picnic tables. Here: the paving, the painted asphalt, decks, planters, kiosks, the lights, the people)
const SITE_WARM = [[1, 0.86, 0.6], [1, 0.78, 0.48], [1, 0.93, 0.78]];
function siteGlow(st, t, d, near, far) { if (d < near) { const k = 1 + d / 60; for (const [x, y, z, r, g, b, ph, s] of st.glow) { const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + ph); glowP.push(x, y, z, (0.17 + tw * 0.1) * k * s, r, g, b, 0.45 + tw * 0.5); } }
  else if (d < far) for (let i = 0; i < st.glow.length; i += 3) { const [x, y, z, r, g, b] = st.glow[i]; glowP.push(x, y, z, 0.62, r, g, b, 0.7); } }
/* a string of fairy lights from a to b ([u, y, v] in K's frame): a thin wire in chords, a little bulb every 'gap', each one twinkling on its own (siteGlow) */
function siteString(K, glow, a, b, gap = 0.62, sagK = 0.045) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(L / gap)), sag = 0.25 + L * sagK; let p = a;
  for (let i = 1; i <= n; i++) { const f = i / n, q = [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - Math.sin(f * PI) * sag, lerp(a[2], b[2], f)];
    if (i < n) { const [x, z] = K.W(q[0], q[2]), c = SITE_WARM[glow.length % 3]; K.put(K.GB, SPH0, q[0], q[1] - 0.05, q[2], 0.035, 0.035, 0.035, 0xffe0a8, 0, 0, 0, 1.6); glow.push([x, q[1] - 0.05, z, ...c, rnd() * 6, 1]); }
    if (i % 2 === 0 || i === n) { K.rod(K.SB, CYLB, p, q, 0.006, 0x1a1a1c); p = q; } } }
function royerTex() { return cvTex(1024, 512, (g, w, h) => { const sx = w / 21, sy = h / 8, X = u => (u + 10.5) * sx, Y = v => v * sy, rect = (u0, v0, u1, v1, c) => { g.fillStyle = c; g.fillRect(X(u0), Y(v0), (u1 - u0) * sx, (v1 - v0) * sy); };
  const tone = (r0, g0, b0, k) => `rgb(${Math.round(r0 * k)},${Math.round(g0 * k)},${Math.round(b0 * k)})`;
  rect(-10.5, 0, 10.5, 8, '#7c766b');
  for (const sd of [-1, 1]) { const side = (a, b) => sd > 0 ? [a, b] : [-b, -a];
    /* limestone flags, a running bond: between the path and the trees, and under the arcades */
    for (const [a, b, sw] of [[1.9, 3.9, 0.5], [6.3, 10.5, 0.6]]) for (let i = 0; a + i * sw < b - 0.01; i++) for (let j = -1; j < 8; j++) { const v0 = j + (i % 2) * 0.5, [u0, u1] = side(a + i * sw, Math.min(b, a + (i + 1) * sw)), k = 0.9 + ((i * 7 + ((j + 8) % 8) * 13) % 10) / 55;
      for (const dv of [0, 8]) { g.fillStyle = tone(178, 170, 154, k); g.fillRect(X(u0) + 1, Y(v0 + dv - (v0 >= 7.5 ? 8 : 0)) + 1, (u1 - u0) * sx - 1.5, sy - 2); if (v0 < 7.5) break; } }
    /* the tree band: small dark setts between two granite kerbs, an iron grate round each trunk */
    { const [u0, u1] = side(3.9, 6.3); rect(u0, 0, u1, 8, '#4c4943'); for (let i = 0; i < 12; i++) for (let j = 0; j < 40; j++) { const k = 0.85 + ((i * 5 + j * 11) % 9) / 30; g.fillStyle = tone(104, 99, 91, k); g.fillRect(X(u0 + i * 0.2) + 1, Y(j * 0.2) + 1, 0.2 * sx - 1.5, 0.2 * sy - 1.5); }
      for (const e of [3.9, 6.3]) { const [k0, k1] = side(e - 0.07, e + 0.07); rect(k0, 0, k1, 8, '#a59d8e'); }
      const cu = sd * 5.1; rect(cu - 0.8, 2.2, cu + 0.8, 3.8, '#a59d8e'); rect(cu - 0.7, 2.3, cu + 0.7, 3.7, '#1d1d20'); g.strokeStyle = '#3a3a3e'; g.lineWidth = 2; for (const r of [0.6, 0.48, 0.36]) { g.beginPath(); g.ellipse(X(cu), Y(3), r * sx, r * sy, 0, 0, TAU); g.stroke(); }
      for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(X(cu + Math.cos(a * PI / 4) * 0.28), Y(3 + Math.sin(a * PI / 4) * 0.28)); g.lineTo(X(cu + Math.cos(a * PI / 4) * 0.66), Y(3 + Math.sin(a * PI / 4) * 0.66)); g.stroke(); }
      g.fillStyle = '#2c261e'; g.beginPath(); g.ellipse(X(cu), Y(3), 0.26 * sx, 0.26 * sy, 0, 0, TAU); g.fill(); }
    /* the path's border: a dark granite band with a pale fillet */
    { const [u0, u1] = side(1.6, 1.9); rect(u0, 0, u1, 8, '#3b3a37'); const [f0, f1] = side(1.84, 1.9); rect(f0, 0, f1, 8, '#b9b09e'); const [e0, e1] = side(1.6, 1.64); rect(e0, 0, e1, 8, '#b9b09e'); } }
  /* the path itself: pale pavers in herringbone, a dark lozenge inlaid between each pair of trees */
  rect(-1.6, 0, 1.6, 8, '#8f8672'); g.save(); g.beginPath(); g.rect(X(-1.6), 0, 3.2 * sx, h); g.clip(); const c = 0.2, cx = c * sx, cy = c * sy;
  for (let y = -1; y < 41; y++) for (let x = -9; x < 9; x++) { const m = (((x - y) % 4) + 4) % 4, k = 0.88 + ((((x * 3 + y * 7) % 8) + 8) % 8) / 40; g.fillStyle = tone(214, 202, 176, k);
    if (m === 0) g.fillRect(x * cx + w / 2 + 1, y * cy + 1, 2 * cx - 1.5, cy - 1.5); else if (m === 2) g.fillRect(x * cx + w / 2 + 1, (y - 1) * cy + 1, cx - 1.5, 2 * cy - 1.5); }
  g.restore();
  for (const [r, col] of [[0.62, '#b9b09e'], [0.5, '#34332f'], [0.2, '#b9b09e']]) { g.fillStyle = col; g.beginPath(); g.moveTo(X(0), Y(7 - r)); g.lineTo(X(r), Y(7)); g.lineTo(X(0), Y(7 + r)); g.lineTo(X(-r), Y(7)); g.closePath(); g.fill(); } }); }
{ const RF = ROYER, VO = 75, [RX, RZ] = siteW(RF, 0, VO);
  ev('royer', RX, RZ, 180 - Math.atan2(RF.fx, RF.fz) * 180 / PI, 170, K => { const glow = [], IRON = 0x17181b, Wr = (u, v) => K.W(u, v - VO), Yr = (u, v) => { const [x, z] = Wr(u, v); return heightAt(x, z); }, mk = (u, v) => { const [x, z] = Wr(u, v); return maskAt(x, z); };
    const wall = (sd, v) => { for (let d = 6; d <= 11.5; d += 0.25) if (mk(sd * d, v) === M.BLD) return d; return 0; };
    /* the paving: one mesh on the ground from wall to wall (to the tree rows where the lots are open), none on the two streets it meets or the one it crosses */
    { const P = [], UV = [], US = [-10.5, -9, -7.5, -6.3, -5.1, -3.9, -1.9, 0, 1.9, 3.9, 5.1, 6.3, 7.5, 9, 10.5], road = v => [-6, -3, 0, 3, 6].some(u => mk(u, v) === M.ROAD);
      for (let v = 4; v < 96; v++) { /* (it ends at Rue Marie-Morin) */ if (road(v) || road(v + 1) || road(v + 0.5)) continue; const hw = Math.min(wall(1, v + 0.5) || 6.3, wall(-1, v + 0.5) || 6.3) > 6.3 ? 10.5 : 6.3;
        for (let i = 0; i + 1 < US.length; i++) { const u0 = US[i], u1 = US[i + 1]; if (Math.max(Math.abs(u0), Math.abs(u1)) > hw + 0.01) continue; const q = [[u0, v], [u1, v], [u1, v + 1], [u0, v + 1]].map(([u, vv]) => { const [x, z] = Wr(u, vv); return [x, heightAt(x, z) + 0.045, z, (u + 10.5) / 21, 1 - vv / 8]; });
          for (const j of [0, 2, 1, 0, 3, 2]) { P.push(q[j][0], q[j][1], q[j][2]); UV.push(q[j][3], q[j][4]); } } }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); ge.computeVertexNormals(); const t = royerTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      scene.add(new THREE.Mesh(ge, new THREE.MeshLambertMaterial({ map: t, color: 0xd8d2c8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))); }
    /* the lights overhead: one long zig-zag from wall to wall, hooked 7.8 m up; where the lots are open, on slim posts inside the tree rows */
    { let prev = null; for (let i = 0, v = 6.5; v <= 95; i++, v += 3) { const sd = i % 2 ? 1 : -1; if (v > 95.6 && v < 105.2) continue; const d = wall(sd, v); let a;
        if (d) { const u = sd * (d - 0.12), y = Yr(sd * 6, v) + 7.8; a = [u, y, v - VO]; K.put(K.SB, BOXB, u, y - 0.12, v - VO, 0.1, 0.2, 0.1, IRON); }
        else { if (v < 121) continue; const u = sd * 3.72, y0 = Yr(u, v); K.put(K.SB, CYLB, u, y0, v - VO, 0.045, 5.3, 0.045, IRON); K.put(K.SB, CYLB, u, y0, v - VO, 0.09, 0.5, 0.09, IRON); K.put(K.SB, SPH, u, y0 + 5.3, v - VO, 0.07, 0.07, 0.07, IRON); K.obb(u, v - VO, 0.08, 0.08, y0 + 5.3, y0 - 1); a = [u, y0 + 5.2, v - VO]; }
        if (prev) siteString(K, glow, prev, a, 0.6, 0.05); prev = a; } }
    /* the trees: a ring of little lights low in each crown (their trunks are wound by world.js) */
    for (const [u, v] of RF.T) { const y = Yr(u, v); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + u, r = 0.9 + (i % 3) * 0.22, [x, z] = Wr(u + Math.cos(a) * r, v + Math.sin(a) * r), c = SITE_WARM[i % 3]; glow.push([x, y + 3.1 + (i % 4) * 0.42, z, ...c, rnd() * 6, 0.8]); } }
    K.flush(); return { glow }; }, (st, dt, t, d) => siteGlow(st, t, d, 125, 260)); }

/* the lot park's kit of parts */
function lotBeam(K, a, b, t, w, col) { const [ax, az] = K.W(a[0], a[2]), [bx, bz] = K.W(b[0], b[2]), dx = bx - ax, dy = b[1] - a[1], dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-3) return; _v.set(dx / L, dy / L, dz / L); _q.setFromUnitVectors(_up, _v); K.SB.add(BOXB, new THREE.Matrix4().compose(_p.set(ax, a[1], az), _q, _s.set(t, L, w)), col); }
const PLGREEN = new Set([0x2f5a2a, 0x3a6a32, 0x284a24, 0x46783a]);
const LOT_WOOD = [0x8a6846, 0x7c5c3c, 0x94704c, 0x846040], LOT_GREEN = [0x2f5a2a, 0x3a6a32, 0x284a24, 0x46783a], LOT_FLOW = [0xff6a9a, 0xffd860, 0xf4f0ff, 0xe8563a, 0xb880ff];
/* timber decking laid on the asphalt: boards across the fall of the lot, so the deck follows it; walkable (a strip of footing per metre) */
function lotDeck(K, u0, u1, v0, v1) { const n = Math.round((v1 - v0) / 0.2), ns = Math.max(1, Math.ceil((u1 - u0) / 4.5)); for (let i = 0; i < n; i++) { const v = v0 + (i + 0.5) * (v1 - v0) / n, col = LOT_WOOD[(i * 7 + (i >> 2)) % 4];
    for (let s = 0; s < ns; s++) { const a = lerp(u0, u1, s / ns), b = lerp(u0, u1, (s + 1) / ns); lotBeam(K, [a, K.Y(a, v) + 0.045, v], [b, K.Y(b, v) + 0.045, v], 0.11, (v1 - v0) / n - 0.012, col); } }
  for (const v of [v0 - 0.04, v1 + 0.04]) for (let s = 0; s < ns; s++) { const a = lerp(u0, u1, s / ns), b = lerp(u0, u1, (s + 1) / ns); lotBeam(K, [a, K.Y(a, v) + 0.03, v], [b, K.Y(b, v) + 0.03, v], 0.15, 0.07, 0x5e452e); }
  for (const u of [u0 - 0.04, u1 + 0.04]) { const m = Math.max(1, Math.ceil((v1 - v0) / 4.5)); for (let s = 0; s < m; s++) { const a = lerp(v0, v1, s / m), b = lerp(v0, v1, (s + 1) / m); lotBeam(K, [u, K.Y(u, a) + 0.03, a], [u, K.Y(u, b) + 0.03, b], 0.15, 0.07, 0x5e452e); } }
  for (let u = u0; u < u1 - 0.01; u += 1) { const uc = Math.min(u + 0.5, (u + u1) / 2), y = K.Y(uc, (v0 + v1) / 2); K.obb(uc, (v0 + v1) / 2, Math.min(0.5, (u1 - u) / 2), (v1 - v0) / 2, y + 0.1, y - 1); } }
/* a big planter box of rough boards, shrubs and flowers in it (bare: just the soil, for a tree or a post) */
function lotPlanter(K, u, v, lu, lv, h = 0.72, bare = false) { const ys = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => K.Y(u + a * lu / 2, v + b * lv / 2)), y0 = Math.min(...ys) - 0.06, y1 = Math.max(...ys) + h, H = y1 - y0;
  K.put(K.SB, BOXB, u, y0, v, lu, H - 0.05, lv, LOT_WOOD[1]); for (let i = 1; i < 4; i++) K.put(K.SB, BOXB, u, y0 + H * i / 4 - 0.01, v, lu + 0.02, 0.02, lv + 0.02, 0x4e3a26);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.put(K.SB, BOXB, u + a * (lu / 2 - 0.02), y0, v + b * (lv / 2 - 0.02), 0.1, H + 0.02, 0.1, 0x5e452e);
  K.put(K.SB, BOXB, u, y1 - 0.07, v, lu + 0.1, 0.06, lv + 0.1, LOT_WOOD[2]); K.put(K.SB, BOXB, u, y1 - 0.06, v, lu - 0.14, 0.07, lv - 0.14, 0x2a2018); K.obb(u, v, lu / 2 + 0.05, lv / 2 + 0.05, y1, y0 - 1);
  if (!bare) { const along = lu >= lv, L = Math.max(lu, lv) - 0.5, n = Math.max(2, Math.round(L / 0.5)); for (let i = 0; i < n; i++) { const d = -L / 2 + (i + 0.5) * L / n, pu = u + (along ? d : (rnd() - 0.5) * 0.2), pv = v + (along ? (rnd() - 0.5) * 0.2 : d), s = 0.3 + rnd() * 0.12;
      if (i % 4 === 2) { for (let b = 0; b < 5; b++) K.put(K.SB, CONEB, pu + (rnd() - 0.5) * 0.2, y1, pv + (rnd() - 0.5) * 0.2, 0.05, 0.6 + rnd() * 0.35, 0.05, 0x7a8a4a, (rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4, 1, 0.25); }
      else { K.put(K.SB, SPH, pu, y1 + s * 0.6, pv, s, s * 0.85, s, LOT_GREEN[i % 4]); if (rnd() < 0.6) for (let f = 0; f < 3; f++) K.put(K.SB, SPH, pu + (rnd() - 0.5) * s * 1.4, y1 + s * (1.05 + rnd() * 0.3), pv + (rnd() - 0.5) * s * 1.4, 0.06, 0.06, 0.06, pick(LOT_FLOW), 0, 0, 0, 1, 0.3); } } }
  return y1; }
/* a timber post for the lights, stood in its own little planter; returns where the strings tie on */
function lotPole(K, u, v, H = 4.7, box = true) { const y = K.Y(u, v); if (box) { const y1 = lotPlanter(K, u, v, 0.7, 0.7, 0.5, true); for (let i = 0; i < 4; i++) K.put(K.SB, SPH, u + [0.2, -0.2, 0.2, -0.2][i], y1 + 0.08, v + [0.2, 0.2, -0.2, -0.2][i], 0.16, 0.14, 0.16, LOT_GREEN[i]); } else K.obb(u, v, 0.08, 0.08, y + H, y - 1);
  K.put(K.SB, BOXB, u, y, v, 0.11, H, 0.11, 0x4a3828); K.put(K.SB, BOXB, u, y + H - 0.02, v, 0.17, 0.05, 0.17, 0x2a2018); return [u, y + H - 0.1, v]; }
/* a sofa of pallets: two stacked for the seat, one stood up for the back, cushions; people on it (sit: places along it) */
function lotSofa(K, u, v, ry, cush, sit = []) { const y = K.Y(u, v), o = K.OBJ(u, y, v, ry), pal = (x, yy, z, rx = 0) => { o.add(K.SB, BOXB, x, yy, z, 1.18, 0.022, 0.8, LOT_WOOD[2], rx); o.add(K.SB, BOXB, x, yy + 0.122, z, 1.18, 0.022, 0.8, LOT_WOOD[0], rx); for (const d of [-0.54, 0, 0.54]) o.add(K.SB, BOXB, x + d, yy + 0.022, z, 0.1, 0.1, 0.8, LOT_WOOD[1], rx); };
  for (const x of [-0.6, 0.6]) { pal(x, -0.03, 0); pal(x, 0.115, 0); o.add(K.SB, BOXB, x, 0.26, -0.44, 1.18, 0.82, 0.13, LOT_WOOD[3], -0.16); o.add(K.SB, BOXB, x, 0.26, 0.04, 1.1, 0.13, 0.66, cush); o.add(K.SB, BOXB, x, 0.42, -0.33, 1.06, 0.5, 0.12, cush, -0.16); }
  K.obb(u, v, 1.2, 0.45, y + 0.42, y - 1, ry); for (const d of sit) { const [pu, pv] = o.L(d, 0.02); K.person(pu, pv, ry, 'chair', { y: y - 0.03 }); } }
/* a low table of two pallets, a lantern on it */
function lotLow(K, cand, u, v, ry) { const y = K.Y(u, v), o = K.OBJ(u, y, v, ry); for (const yy of [0, 0.15]) { o.add(K.SB, BOXB, 0, yy, 0, 1.18, 0.022, 0.8, LOT_WOOD[2]); o.add(K.SB, BOXB, 0, yy + 0.122, 0, 1.18, 0.022, 0.8, LOT_WOOD[0]); for (const d of [-0.54, 0, 0.54]) o.add(K.SB, BOXB, d, yy + 0.022, 0, 0.1, 0.1, 0.8, LOT_WOOD[1]); }
  o.add(K.SB, BOXB, 0.2, 0.3, 0.05, 0.14, 0.03, 0.14, 0x1a1a1c); o.add(K.GB, BOXB, 0.2, 0.33, 0.05, 0.1, 0.16, 0.1, 0xffb060, 0, 0, 0, 1.3); o.add(K.SB, BOXB, 0.2, 0.49, 0.05, 0.14, 0.03, 0.14, 0x1a1a1c); { const [lu, lv] = o.L(0.2, 0.05), [x, z] = K.W(lu, lv); cand.push([x, y + 0.42, z, rnd() * 6]); }
  o.add(K.SB, CYLB, -0.25, 0.3, -0.1, 0.045, 0.1, 0.045, 0xf4efe6); K.obb(u, v, 0.6, 0.4, y + 0.3, y - 1, ry); }
/* a shipping container turned kiosk (ry: the way its hatch faces): ribbed steel, the long side cut open over a counter, the flap propped up as an awning, lit inside, its sign on the roof */
function lotKiosk(K, u, v, ry, col, rib, name, sub, neon, shirt) { const ys = [[-3, -1.2], [3, -1.2], [3, 1.2], [-3, 1.2]].map(([a, b]) => { const c = Math.cos(ry), s = Math.sin(ry); return K.Y(u + a * c + b * s, v - a * s + b * c); }), y = Math.max(...ys) + 0.04, lo = Math.min(...ys), o = K.OBJ(u, y, v, ry), L = 6.06, Wd = 2.44, H = 2.59;
  o.add(K.SB, BOXB, 0, lo - y - 0.2, 0, L - 0.3, y - lo + 0.2, Wd - 0.3, 0x55534f); o.add(K.SB, BOXB, 0, 0, 0, L, 0.12, Wd, 0x2c2a28); o.add(K.SB, BOXB, 0, H - 0.1, 0, L, 0.1, Wd, col); o.add(K.SB, BOXB, 0, 0.1, -Wd / 2 + 0.04, L, H - 0.2, 0.08, col); for (const d of [-1, 1]) o.add(K.SB, BOXB, d * (L / 2 - 0.04), 0.1, 0, 0.08, H - 0.2, Wd, col);
  o.add(K.SB, BOXB, 0, 0.1, Wd / 2 - 0.04, L, 0.92, 0.08, col); o.add(K.SB, BOXB, 0, 2.22, Wd / 2 - 0.04, L, 0.28, 0.08, col); for (const d of [-1, 1]) o.add(K.SB, BOXB, d * 2.38, 1.02, Wd / 2 - 0.04, 1.3, 1.2, 0.08, col);
  for (let i = 0; i < 20; i++) { const x = -L / 2 + 0.16 + i * 0.302; o.add(K.SB, BOXB, x, 0.14, -Wd / 2 - 0.02, 0.1, H - 0.3, 0.04, rib); o.add(K.SB, BOXB, x, 0.14, Wd / 2 + 0.02, 0.1, Math.abs(x) > 1.74 ? H - 0.3 : 0.84, 0.04, rib); }
  for (let i = 0; i < 7; i++) for (const d of [-1, 1]) o.add(K.SB, BOXB, d * (L / 2 + 0.02), 0.14, -Wd / 2 + 0.2 + i * 0.34, 0.04, H - 0.3, 0.1, rib);
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const yy of [0, H - 0.16]) o.add(K.SB, BOXB, a * (L / 2 - 0.07), yy, b * (Wd / 2 - 0.07), 0.2, 0.16, 0.2, 0x1e1e20);
  o.add(K.SB, BOXB, 0, 1.0, Wd / 2 + 0.16, 3.6, 0.06, 0.52, 0x8a6846); for (const d of [-1.6, 1.6]) o.add(K.SB, BOXB, d, 0.62, Wd / 2 + 0.3, 0.05, 0.4, 0.05, 0x2a2c30, 0.6);
  o.add(K.SB, BOXB, 0, 2.2, Wd / 2 + 0.56, 3.5, 0.05, 1.16, col, 0.2); for (const d of [-1.66, 1.66]) o.add(K.SB, CYLB, d, 1.06, Wd / 2 + 0.36, 0.02, 1.2, 0.02, 0x2a2c30, 0.52);
  o.add(K.GB, BOXB, 0, 1.1, -Wd / 2 + 0.1, 3.2, 0.95, 0.02, 0xffc890, 0, 0, 0, 0.8); for (const sh of [1.45, 1.8]) o.add(K.SB, BOXB, 0, sh, -Wd / 2 + 0.2, 3.1, 0.03, 0.22, 0x5a3e2a); for (let i = 0; i < 11; i++) o.add(K.SB, CYLB, -1.3 + i * 0.26, 1.48, -Wd / 2 + 0.2, 0.05, 0.11, 0.05, pick([0xf4efe6, 0x2a2a2e, 0xc85a2a, 0x2a8a8a]));
  o.add(K.SB, BOXB, -0.9, 1.03, Wd / 2 - 0.3, 0.62, 0.46, 0.4, 0x9a9aa2); o.add(K.SB, BOXB, 0.8, 1.03, Wd / 2 - 0.25, 0.4, 0.22, 0.3, 0x1a1a1c); o.add(K.GB, SPH, 0, H - 0.22, 0.2, 0.09, 0.09, 0.09, 0xffe0b0, 0, 0, 0, 1.5);
  o.add(K.SB, BOXB, 0, H, Wd / 2 - 0.22, 2.9, 0.74, 0.12, 0x141012); { const [su, sv] = o.L(0, Wd / 2 - 0.15); K.plane(2.72, 0.66, litMat({ map: kioskSign(name, sub, neon), emissive: 0xffffff, emissiveIntensity: 0.75 }), su, y + H + 0.37, sv, ry); }
  { const [lu, lv] = o.L(0, Wd / 2 + 1.3); K.light(lu, y + 2.2, lv, 0xffc890, 4.5, 10); } K.obb(u, v, L / 2 + 0.04, Wd / 2 + 0.04, y + H, lo - 1, ry); { const [cu, cv] = o.L(0, Wd / 2 + 0.2); K.obb(cu, cv, 1.8, 0.28, y + 1.06, y + 0.9, ry); }
  { const [pu, pv] = o.L(0.25, 0.1); K.person(pu, pv, ry, 'stand', { y: y + 0.12, shirt }); } { const [pu, pv] = o.L(-0.5, Wd / 2 + 1.25); K.person(pu, pv, ry + PI, 'stand'); } { const [pu, pv] = o.L(0.9, Wd / 2 + 1.9); K.person(pu, pv, ry + PI - 0.3, 'stand'); }
  return [-1, 1].map(d => { const [pu, pv] = o.L(d * (L / 2 - 0.1), -Wd / 2 + 0.1); K.put(K.SB, BOXB, pu, y + H, pv, 0.08, 2.1, 0.08, 0x2a2018); return [pu, y + H + 2.0, pv]; }); }
/* people at a picnic table (world.js set the table down; its benches run along v) */
function lotTable(K, cand, u, v, seats) { const y = K.Y(u, v); for (const [sd, dv] of seats) K.person(u + sd * 0.74, v + dv, -sd * PI / 2, 'chair', { y }); K.put(K.SB, CYLB, u + 0.1, y + 0.67, v + 0.3, 0.05, 0.12, 0.05, 0x3a4a3a); K.put(K.GB, CYLB, u - 0.05, y + 0.67, v - 0.2, 0.035, 0.06, 0.035, 0xffb060, 0, 0, 0, 1.4); { const [x, z] = K.W(u - 0.05, v - 0.2); cand.push([x, y + 0.78, z, rnd() * 6]); } }
/* the paint on the asphalt, a clear sheet over the lot: the old bays and their numbers worn thin, the new murals bright over them */
function lotPaint(K, u0, u1, v0, v1, draw) { const S = 24, w = Math.round((u1 - u0) * S), h = Math.round((v1 - v0) * S), tex = cvTex(w, h, g => { g.clearRect(0, 0, w, h); g.setTransform(S, 0, 0, S, -u0 * S, -v0 * S); draw(g); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < (w * h) / 900; i++) { g.globalAlpha = 0.25 + rnd() * 0.5; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 9, 1 + rnd() * 5, rnd() * 3, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; });
  const nu = Math.ceil(u1 - u0), nv = Math.ceil(v1 - v0), ge = new THREE.PlaneGeometry(u1 - u0, v1 - v0, nu, nv).rotateX(-PI / 2), pa = ge.attributes.position, uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; for (let i = 0; i < pa.count; i++) pa.setY(i, K.Y(uc + pa.getX(i), vc + pa.getZ(i)) + 0.035); ge.computeVertexNormals();
  const me = new THREE.Mesh(ge, new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), [x, z] = K.W(uc, vc); me.position.set(x, 0, z); me.rotation.y = K.F.yaw; me.renderOrder = 1; me.material.userData.decal = 1;/* (core.js dcl) */ scene.add(me); }
const LOT_PAL = ['#ff6f61', '#f2b134', '#2ec4b6', '#fdf0d5', '#b08bff', '#5bc0eb'];
function lotBays(g, ua, ub, va, vb, n0, flip) { g.strokeStyle = 'rgba(232,230,220,0.62)'; g.lineWidth = 0.11; g.lineCap = 'butt'; const n = Math.floor((ub - ua) / 2.6); g.beginPath(); for (let i = 0; i <= n; i++) { g.moveTo(ua + i * 2.6, va); g.lineTo(ua + i * 2.6, vb); } g.moveTo(ua, flip ? va : vb); g.lineTo(ua + n * 2.6, flip ? va : vb); g.stroke();
  g.fillStyle = 'rgba(232,230,220,0.55)'; g.font = '700 0.8px "Josefin Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < n; i++) { g.save(); g.translate(ua + (i + 0.5) * 2.6, flip ? vb - 0.8 : va + 0.8); if (!flip) g.rotate(PI); g.scale(-1, 1); g.fillText(String(n0 + i), 0, 0); g.restore(); } }
function lotArrow(g, u, v, a) { g.save(); g.translate(u, v); g.rotate(a); g.fillStyle = 'rgba(232,230,220,0.5)'; g.fillRect(-0.12, -1.3, 0.24, 1.9); g.beginPath(); g.moveTo(0, 1.5); g.lineTo(-0.5, 0.5); g.lineTo(0.5, 0.5); g.closePath(); g.fill(); g.restore(); }
function lotDisc(g, u, v, r, c, a = 0.9) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(u, v, r, 0, TAU); g.fill(); g.globalAlpha = 1; }
function lotRing(g, u, v, r, wd, c, a0 = 0, a1 = TAU) { g.globalAlpha = 0.9; g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); g.arc(u, v, r, a0, a1); g.stroke(); g.globalAlpha = 1; }
ev('lotpark', LOTN.x + LOTN.fx * 12, LOTN.z + LOTN.fz * 12, 180 - Math.atan2(LOTN.fx, LOTN.fz) * 180 / PI, 150, K0 => { const glow = [], cand = [], walkers = [], fire = [];
  const KN = kit(frame(LOTN.x, LOTN.z, 180 - Math.atan2(LOTN.fx, LOTN.fz) * 180 / PI)), KS = kit(frame(LOTS.x, LOTS.z, 180 - Math.atan2(LOTS.fx, LOTS.fz) * 180 / PI));
  const tie = (K, a, b) => siteString(K, glow, a, b, 0.66, 0.04), mesh = (K, PT) => { const nu = PT.length, nv = PT[0].length; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (i + 1 < nu) tie(K, PT[i][j], PT[i + 1][j]); if (j + 1 < nv) tie(K, PT[i][j], PT[i][j + 1]); if (i + 1 < nu && j + 1 < nv) { if ((i + j) % 2) tie(K, PT[i][j], PT[i + 1][j + 1]); else tie(K, PT[i + 1][j], PT[i][j + 1]); } } };
  const stroll = (K, LOOP, n) => { const SEG = []; let LL = 0; for (let i = 0; i < LOOP.length; i++) { const a = LOOP[i], b = LOOP[(i + 1) % LOOP.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); SEG.push([a, b, LL, l]); LL += l; }
    for (let i = 0; i < n; i++) { const s = (i + rnd() * 0.6) / n * LL, sg = SEG.find(q => s < q[2] + q[3]) || SEG[0], f = (s - sg[2]) / sg[3], n0 = EVB.cur.length; K.person(lerp(sg[0][0], sg[1][0], f), lerp(sg[0][1], sg[1][1], f), Math.atan2(sg[1][0] - sg[0][0], sg[1][1] - sg[0][1]), 'stand'); const q = EVB.cur[n0]; if (q) { q.clip = 'walk'; walkers.push({ q, s, sp: 0.9 + rnd() * 0.3, SEG, LL, F: K.F }); } } };
  const pair = (K, u, v, a) => { K.person(u - Math.sin(a) * 0.45, v - Math.cos(a) * 0.45, a, 'stand'); K.person(u + Math.sin(a) * 0.45, v + Math.cos(a) * 0.45, a + PI + (rnd() - 0.5) * 0.5, 'stand'); };
  { /* ---- the north lot: a painted walk up the middle between two decks of picnic tables, a container café on the left, table tennis and the bikes on the right, a lounge of pallets round a fire bowl in the nook at the back */
    const K = KN, UC = 0.5;
    lotPaint(K, -23.2, 24.2, 2.2, 23.8, g => { lotBays(g, -21.6, 23, 18.2, 23.4, 1, true); lotBays(g, -21.6, 23, 8.0, 13.2, 18, false); lotArrow(g, -19.5, 16, PI / 2); lotArrow(g, 20.5, 16, PI / 2); lotArrow(g, 6, 5.4, -PI / 2); lotArrow(g, -12, 5.4, -PI / 2);
      g.strokeStyle = 'rgba(240,196,60,0.6)'; g.lineWidth = 0.14; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-22.6 + i * 0.6, 3); g.lineTo(-22.6 + i * 0.6 - 1.6, 6.6); g.stroke(); }
      /* the mural: the walk as a run of overlapping suns and rings in six colours, a hopscotch beside it */
      g.fillStyle = LOT_PAL[3]; g.globalAlpha = 0.85; g.fillRect(UC - 2.6, 2.4, 5.2, 17.2); g.globalAlpha = 1; g.save(); g.beginPath(); g.rect(UC - 2.6, 2.4, 5.2, 17.2); g.clip();
      lotDisc(g, UC - 1.2, 5.2, 2.9, LOT_PAL[2]); lotDisc(g, UC + 1.6, 9.4, 2.5, LOT_PAL[0]); lotDisc(g, UC - 1.5, 13.4, 2.7, LOT_PAL[1]); lotDisc(g, UC + 1.4, 17.6, 2.6, LOT_PAL[4]); lotRing(g, UC - 1.2, 5.2, 1.6, 0.34, LOT_PAL[3]); lotRing(g, UC + 1.6, 9.4, 1.3, 0.3, LOT_PAL[5]); lotRing(g, UC - 1.5, 13.4, 3.5, 0.3, LOT_PAL[5]); lotRing(g, UC + 1.4, 17.6, 1.4, 0.3, LOT_PAL[1]);
      lotDisc(g, UC + 0.2, 7.4, 0.7, LOT_PAL[5]); lotDisc(g, UC - 0.2, 15.6, 0.6, LOT_PAL[0]); for (let i = 0; i < 9; i++) lotDisc(g, UC - 2.2 + (i % 3) * 0.5, 9 + i * 0.42, 0.13, LOT_PAL[3]); g.restore();
      g.strokeStyle = 'rgba(253,240,213,0.9)'; g.lineWidth = 0.08; g.font = '700 0.6px "Josefin Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(253,240,213,0.9)'; { let n = 1; const cell = (u, v) => { g.strokeRect(u - 0.45, v - 0.45, 0.9, 0.9); g.save(); g.translate(u, v); g.rotate(PI); g.scale(-1, 1); g.fillText(String(n++), 0, 0); g.restore(); }; const hu = 19.2; cell(hu, 3.6); cell(hu, 4.5); cell(hu - 0.45, 5.4); cell(hu + 0.45, 5.4); cell(hu, 6.3); cell(hu - 0.45, 7.2); cell(hu + 0.45, 7.2); cell(hu, 8.1); }
      for (let i = 0; i < 7; i++) { lotRing(g, -18, 21.2, 0.5 + i * 0.42, 0.2, LOT_PAL[i % 6], PI, TAU); } });
    /* the lights: posts on a grid in their planters, strings between them every way; the long planters on the street side */
    const UP = [-19.9, -9.5, -2.5, 3.5, 10.5, 20.9], VP = [3.2, 10, 17, 24], PT = UP.map(u => VP.map(v => null));
    for (const [u, len] of [[-9.5, 3.2], [10.5, 3.2], [-15.2, 3.0], [16.2, 3.0]]) lotPlanter(K, u, 3.2, len, 0.95);
    const roofA = lotKiosk(K, -17.0, 13.5, PI / 2, 0x1f6f78, 0x2a8590, 'Café Xavier', 'ESPRESSO', '#ffb060', 0x1a1a1e);
    UP.forEach((u, i) => VP.forEach((v, j) => { if (i === 0 && (j === 1 || j === 2)) { PT[i][j] = roofA[j === 1 ? 1 : 0]; return; } const inBox = j === 0 && (i === 1 || i === 4); PT[i][j] = lotPole(K, u, v, 4.7, !inBox); }));
    mesh(K, PT);
    for (const [u, v] of LOTN.T) lotPlanter(K, u, v, 1.5, 1.5, 0.78, true);
    lotDeck(K, -14.8, -6.4, 9.2, 18.4); lotDeck(K, 7.4, 16.6, 9.2, 18.4);
    lotTable(K, cand, -12.5, 13.7, [[1, -0.6], [-1, 0.2], [1, 0.6]]); lotTable(K, cand, -7.9, 13.7, [[-1, -0.5], [1, 0.4]]); lotTable(K, cand, 8.9, 13.7, [[1, 0.5], [-1, 0.5], [-1, -0.4]]); lotTable(K, cand, 13.5, 13.7, [[-1, 0], [1, 0.3]]);
    /* table tennis */
    { const u = 19.0, v = 13.6, y = K.Y(u, v); K.put(K.SB, BOXB, u, y + 0.72, v, 1.52, 0.04, 2.74, 0x1f5f8b); K.put(K.SB, BOXB, u, y + 0.762, v, 0.02, 0.004, 2.74, 0xf2f2ee); for (const d of [-1.36, 1.36]) K.put(K.SB, BOXB, u, y + 0.762, v + d, 1.52, 0.004, 0.02, 0xf2f2ee); K.put(K.SB, BOXB, u, y + 0.76, v, 1.7, 0.15, 0.015, 0xe8e8e4);
      for (const a of [-0.6, 0.6]) for (const b of [-1.1, 1.1]) K.put(K.SB, CYLB, u + a, y, v + b, 0.03, 0.72, 0.03, 0x2a2c30); K.obb(u, v, 0.78, 1.38, y + 0.78, y - 1); K.person(u + 0.2, v - 2.2, 0, 'stand'); K.person(u - 0.2, v + 2.2, PI, 'stand'); }
    /* the lounge at the back, deeper lights over it, a fire bowl in the middle */
    const LC = -0.5; lotDeck(K, LC - 8.6, LC + 8.6, 24.2, 33.0);
    lotSofa(K, LC - 5, 32.2, PI, 0xc8553a, [-0.5, 0.6]); lotSofa(K, LC, 32.2, PI, 0x2a8a8a, [0.5]); lotSofa(K, LC + 5, 32.2, PI, 0xd9a436, [-0.6, 0.5]); lotSofa(K, LC - 7.7, 26.6, PI / 2, 0x2a8a8a, [0.4]); lotSofa(K, LC - 7.7, 29.5, PI / 2, 0xd9a436, [-0.5, 0.5]); lotSofa(K, LC + 7.7, 26.6, -PI / 2, 0xc8553a, [-0.4, 0.6]); lotSofa(K, LC + 7.7, 29.5, -PI / 2, 0x2a8a8a, [0]);
    lotLow(K, cand, LC - 4.2, 29.4, 0.2); lotLow(K, cand, LC + 4.2, 29.4, -0.2);
    { const u = LC, v = 28.4, y = K.Y(u, v) + 0.1; K.put(K.SB, CYLB, u, y, v, 0.85, 0.3, 0.85, 0x7a756c); K.put(K.SB, CYLB, u, y + 0.3, v, 0.72, 0.04, 0.72, 0x1c1a18); K.put(K.GB, CYLB, u, y + 0.34, v, 0.42, 0.04, 0.42, 0xe8601c, 0, 0, 0, 0.8); for (let i = 0; i < 4; i++) K.put(K.SB, CYLB, u + Math.cos(i * 1.6) * 0.16, y + 0.37, v + Math.sin(i * 1.6) * 0.16, 0.045, 0.42, 0.045, 0x3a2416, 1.25, i * 1.6, 0);
      K.obb(u, v, 0.75, 0.75, y + 0.4, y - 1); const [x, z] = K.W(u, v); fire.push({ x, y: y + 0.5, z, L: K.light(u, y + 0.9, v, 0xff8a3a, 7, 11) }); }
    { const B = [lotPole(K, LC - 8.2, 33.2, 4.7, false), lotPole(K, LC + 8.2, 33.2, 4.7, false)]; tie(K, PT[1][3], B[0]); tie(K, PT[4][3], B[1]); tie(K, B[0], B[1]); tie(K, PT[2][3], B[0]); tie(K, PT[3][3], B[1]); tie(K, PT[2][3], B[1]); tie(K, PT[3][3], B[0]); tie(K, PT[1][3], B[1]); tie(K, PT[4][3], B[0]); }
    pair(K, UC - 0.6, 21.6, 0.4); pair(K, -13.2, 21.4, 1.2); pair(K, 12.4, 21.6, -0.8); K.person(15.6, 7.3, PI, 'stand'); pair(K, -5.5, 4.6, PI / 2);
    stroll(K, [[UC - 1.3, 3.6], [UC - 1.3, 19.2], [UC + 1.3, 19.6], [UC + 1.3, 3.6]], 3);
    for (const [u, v, c, i, r] of [[UC, 7, 0xffd0a0, 5, 15], [UC, 16, 0xffd0a0, 5, 15], [-11, 13.7, 0xffc890, 5, 13], [11.5, 13.7, 0xffc890, 5, 13]]) K.light(u, K.Y(u, v) + 3.9, v, c, i, r); K.flush(); }
  { /* ---- the south lot, across the street: a sun painted at the way in, one long deck of tables and pallets, the lemonade container at the far end before the lane */
    const K = KS, UC = -1.5;
    lotPaint(K, -13.2, 10.2, -3.2, 27.6, g => { g.save(); g.translate(-12.6, 0); g.rotate(PI / 2); lotBays(g, 0.4, 26.6, -5.2, 0, 31, true); g.restore(); g.save(); g.translate(9.6, 0); g.rotate(PI / 2); lotBays(g, 0.4, 26.6, 0, 5.2, 41, false); g.restore(); lotArrow(g, UC, 19.4, 0);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.globalAlpha = 0.9; g.strokeStyle = LOT_PAL[i % 2 ? 1 : 0]; g.lineWidth = 0.3; g.beginPath(); g.moveTo(UC + Math.cos(a) * 2.5, 3.6 + Math.sin(a) * 2.5); g.lineTo(UC + Math.cos(a) * (3.4 + (i % 2) * 0.5), 3.6 + Math.sin(a) * (3.4 + (i % 2) * 0.5)); g.stroke(); } g.globalAlpha = 1;
      lotDisc(g, UC, 3.6, 2.2, LOT_PAL[1]); lotRing(g, UC, 3.6, 1.4, 0.3, LOT_PAL[3]); lotDisc(g, UC, 3.6, 0.7, LOT_PAL[0]);
      for (let i = 0; i < 5; i++) { g.globalAlpha = 0.88; g.strokeStyle = LOT_PAL[[2, 5, 4, 3, 2][i]]; g.lineWidth = 0.34; g.beginPath(); for (let u = -9.6; u <= 6.6; u += 0.3) { const v = 24.6 + i * 0.5 + Math.sin(u * 0.9 + i * 0.3) * 0.5; if (u === -9.6) g.moveTo(u, v); else g.lineTo(u, v); } g.stroke(); } g.globalAlpha = 1; });
    const UP = [-10, -4.5, 1.5, 7], VP = [-1.6, 7, 15.5, 24], PT = UP.map(u => VP.map(v => lotPole(K, u, v)));
    lotPlanter(K, -7.25, -1.6, 3.3, 0.95); lotPlanter(K, 4.25, -1.6, 3.3, 0.95); lotPlanter(K, -7.4, 26.0, 3.2, 0.95); lotPlanter(K, 4.4, 26.0, 3.2, 0.95);
    mesh(K, PT); for (const [u, v] of LOTS.T) lotPlanter(K, u, v, 1.5, 1.5, 0.78, true);
    lotDeck(K, -9.2, 6.2, 8.4, 17.0); lotTable(K, cand, -6.3, 12.7, [[1, -0.5], [-1, 0.5], [-1, -0.4]]); lotTable(K, cand, 3.3, 12.7, [[-1, 0.3], [1, 0.5]]);
    lotSofa(K, UC, 10.2, 0, 0x2a8a8a, [-0.5, 0.5]); lotSofa(K, UC, 15.3, PI, 0xc8553a, [0.4]); lotLow(K, cand, UC, 12.75, 0);
    lotKiosk(K, UC, 22.0, PI, 0xc9922e, 0xdaa640, 'La Buvette', 'LIMONADE', '#7ae0d0', 0x2a3a5a);
    pair(K, UC + 3.6, 19.3, 0.9); pair(K, -7.6, 5.6, 2.2); K.person(5.2, 2.6, PI, 'stand');
    stroll(K, [[UC - 1.2, -0.6], [UC - 1.2, 6.8], [UC + 1.2, 6.8], [UC + 1.2, -0.6]], 2);
    for (const [u, v, c, i, r] of [[UC, 3.6, 0xffd0a0, 5, 14], [UC, 12.7, 0xffc890, 5, 14]]) K.light(u, K.Y(u, v) + 3.9, v, c, i, r); K.flush(); }
  K0.flush(); return { glow, cand, walkers, fire }; }, (st, dt, t, d) => {
  for (const w of st.walkers) { w.s = (w.s + dt * w.sp) % w.LL; let g = w.SEG[0]; for (const sg of w.SEG) if (w.s >= sg[2] && w.s < sg[2] + sg[3]) { g = sg; break; } const f = (w.s - g[2]) / (g[3] || 1), [x, z] = w.F.W(lerp(g[0][0], g[1][0], f), lerp(g[0][1], g[1][1], f));
    const q = w.q, ty = w.F.yaw + Math.atan2(g[1][0] - g[0][0], g[1][1] - g[0][1]), dy = Math.atan2(Math.sin(ty - q.yaw), Math.cos(ty - q.yaw)); q.yaw += dy * Math.min(1, dt * 3); q.x = x; q.z = z; q.y = heightAt(x, z); }
  siteGlow(st, t, d, 140, 240);
  if (d < 140) { for (const [x, y, z, ph] of st.cand) { const f = 0.8 + 0.2 * Math.sin(t * 9 + ph) * Math.sin(t * 5.3 + ph * 2); glowP.push(x, y, z, 0.2 * f, 1, 0.66, 0.3, 0.8); }
    for (const fr of st.fire) { const fl = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 6.3 + 1); fr.L.i = 7 * fl; for (let i = 0; i < 7; i++) { const p = (t * 0.9 + i / 7) % 1, a = i * 2.4 + t * 0.6; glowP.push(fr.x + Math.cos(a) * 0.22 * (1 - p), fr.y - 0.1 + p * 0.75, fr.z + Math.sin(a) * 0.22 * (1 - p), (0.55 - p * 0.35) * (1 + d / 70), 1, 0.5 + 0.25 * (1 - p), 0.16, 0.85 * (1 - p * 0.7)); } } } });
function core_ground(F) { return (u, v) => { const [x, z] = F.W(u, v); return groundAtC(x, z, 40); }; }
/* X by the basket wakes Truffle; X beside her later is a nuzzle (after the paintings and the memorial have had their say) */
addEventListener('keydown', e => { if (e.code !== 'KeyX' || e.repeat || !document.body.classList.contains('playing') || S.indoor || S.fly || PF.on || RESP.on) return;
  if (PIG.mode === 'sleep' && PIG.bed && Math.hypot(dog.pos.x - PIG.bed.x, dog.pos.z - PIG.bed.z) < 2.2) { adoptPig(); e.preventDefault(); e.stopImmediatePropagation(); }
  else if (PIG.mode === 'follow' && !PF.cand && Math.hypot(dog.pos.x - PIG.pos.x, dog.pos.z - PIG.pos.z) < 1.4) { nuzzlePig(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
/* City Hall's square, Place Vauquelin: its fountain, lights and people (cityhallsq.js), in the registry here (no scene to tick off) */
import { addSquare, squareGround } from './cityhallsq.js';
addSquare({ ev, glowP, EVB });
