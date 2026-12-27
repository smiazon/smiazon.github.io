// ============================================================================
//  Animated details: La Joute's ring of fire rising through mist, riders on the
//  MTL Zipline, and the Amphi-Bus driving off the quay into the river and back.
// ============================================================================
import { THREE, scene, PI, TAU, glowTex, blobTex, PSys, S, camera, VIBE } from './core.js';
import { Body, seeded, FLAT } from './people.js';
import { DETAILS, heightAt } from './world.js';
import { TOD } from './daytime.js';
const groundY = (x, z) => heightAt(x, z);
import { mergeParts } from './boats.js';

/* (2026-12-24, Step 2 nature, the owner: "perfect the nature vibe") HOW DARK THE SKY IS, 0 by day to 1 by night, for every light beam that
   crosses it (Place Ville Marie's beacon, the island stage here, the festival's rig in festival.js): a beam is lit dust, and a day sky
   drowns it. Nothing until the golden hour is over, all of it by the end of the blue hour. A look that keeps its own sky at any hour goes
   by that sky. S.noNature56: the beams at any hour, as before */
export function skyDark() { if (S.noNature56) return 1; const d = S.dayK || 0; if (VIBE.day ? d <= 0.45 : d > 0.45) return VIBE.day ? 0 : 1; const t = Math.max(0, Math.min(1, (0.42 - d) / 0.3)); return t * t * (3 - 2 * t); }
let ready = false, T = 0, fire = null, mist = null, riders = [], bus = null, cyc = null;
const V3 = THREE.Vector3;
function build() {
  ready = true;
  fire = new PSys(500, glowTex, true, 3); mist = new PSys(300, blobTex, false, 2);
  // zipline riders: a little figure in a harness hanging from a trolley
  if (DETAILS.zip) for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); const m = new THREE.MeshLambertMaterial({ color: [0xe84a2a, 0x2a7ae8, 0xf0c020, 0x40c070][i] }), sk = new THREE.MeshLambertMaterial({ color: 0xe0b8a0 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.7, 4, 8), m); body.position.y = -1.3; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), sk); head.position.y = -0.7; g.add(head);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 6, 0, TAU, 0, PI / 2), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })); helm.position.y = -0.66; g.add(helm);
    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6), new THREE.MeshLambertMaterial({ color: 0x222 })); strap.position.y = -0.3; g.add(strap);
    const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd080, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); light.scale.set(1.2, 1.2, 1.2); g.add(light);
    g.visible = false; scene.add(g); riders.push({ g, line: DETAILS.zip.lines[i], t: -i * 0.3 - Math.random() * 0.5 });
  }
  // cyclists on BIXI-red bikes, lights front and back
  if (DETAILS.cycle && DETAILS.cycle.length) { cyc = []; const lines = DETAILS.cycle.slice().sort((a, b) => b.length - a.length).slice(0, 6);
    for (let i = 0; i < 8; i++) { const P = lines[i % lines.length]; const S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const L = S[S.length - 1]; if (L < 30) continue;
      const at = s => { s = Math.max(0, Math.min(L, s)); let k = 1; while (k < S.length - 1 && S[k] < s) k++; const t = (s - S[k - 1]) / Math.max(1e-6, S[k] - S[k - 1]); const x = P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t, z = P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t; return [x, z, groundY(x, z)]; };
      const g = new THREE.Group(); const red = new THREE.MeshLambertMaterial({ color: 0xc8202a }), dk = new THREE.MeshLambertMaterial({ color: 0x1a1a1e }), sk = new THREE.MeshLambertMaterial({ color: [0xe0b8a0, 0xa87858, 0x6a4a38][i % 3] }), sh = new THREE.MeshLambertMaterial({ color: [0x2a6ab0, 0xe8a020, 0x3a8a5a, 0xf2f2ee][i % 4] });
      for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 18), dk); w.position.set(0, 0.35, z); w.rotation.y = PI / 2; g.add(w); }
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.0), red); fr.position.set(0, 0.62, 0); fr.rotation.x = 0.25; g.add(fr); const crank = new THREE.Group(); crank.position.set(0, 0.35, 0); g.add(crank); crank.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.04), dk));
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.45, 4, 8), sh); body.position.set(0, 1.25, -0.08); body.rotation.x = 0.35; g.add(body); const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), sk); head.position.set(0, 1.7, 0.08); g.add(head);
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.55, 0.14), dk); legs.position.set(0, 0.75, -0.05); g.add(legs); const bask = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 0.3), dk); bask.position.set(0, 0.85, 0.7); g.add(bask);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff4e0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); fl.scale.set(0.8, 0.8, 0.8); fl.position.set(0, 0.9, 0.85); g.add(fl);
      const rl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff2a1a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); rl.scale.set(0.5, 0.5, 0.5); rl.position.set(0, 0.7, -0.75); g.add(rl);
      scene.add(g); cyc.push({ g, crank, at, L, s: Math.random() * L, dir: Math.random() < 0.5 ? 1 : -1, v: 4 + Math.random() * 2, ph: 0, parts: [body, head, legs], bd: FLAT ? new Body(seeded(i * 71 + 5), { kit: i % 2 ? 'woman' : 'man', prop: null, scarf: false, look: { a: [[0xe0b8a0, 0xa87858, 0x6a4a38][i % 3], 0x2a1a10, [0x2a6ab0, 0xe8a020, 0x3a8a5a, 0xf2f2ee][i % 4]], b: [0xf0e6d2, 0x30384f, 0x2c2826] } }) : null }); } }
  // the Amphi-Bus: a yellow-and-blue bus body on a boat hull, big windows, AMPHI-BUS on its flanks
  if (DETAILS.amphi) {
    const parts = [], lit = []; const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 14);
    const a = (L, g, x, y, z, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => L.push({ g, m: new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz)), c });
    a(parts, BX, 0, 0.7, 0, 2.6, 1.3, 11, 0x1a4a9a); a(parts, BX, 0, 0.4, 5.6, 2.4, 0.8, 1.2, 0x1a4a9a, -0.5); // hull + raked bow
    a(parts, BX, 0, 2.2, -0.2, 2.5, 1.8, 10.2, 0xf2c41a); a(parts, BX, 0, 3.2, -0.2, 2.4, 0.2, 10, 0xf4f4f0); a(parts, BX, 0, 1.45, 0, 2.62, 0.18, 11, 0xf4f4f0);
    for (const sd of [-1, 1]) { for (let i = 0; i < 7; i++) a(lit, BX, sd * 1.26, 2.35, -4.2 + i * 1.3, 0.04, 0.8, 1.05, 0xffe0a8); for (const wz of [-3.6, 3.4]) a(parts, CY, sd * 1.25, 0.55, wz, 0.5, 0.35, 0.5, 0x151515, 0, 0, PI / 2); }
    a(lit, BX, 0, 2.4, 4.92, 2.2, 0.9, 0.04, 0xbfe0ff); for (const sd of [-1, 1]) a(lit, BX, sd * 0.85, 1.2, 5.6, 0.3, 0.2, 0.05, 0xfff4e0);
    const g = new THREE.Group(); g.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x15171c }))); g.add(new THREE.Mesh(mergeParts(lit), new THREE.MeshBasicMaterial({ vertexColors: true })));
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const q = c.getContext('2d'); q.fillStyle = '#1a4a9a'; q.font = 'bold 64px Impact,Arial'; q.textAlign = 'center'; q.fillText('AMPHI-BUS', 256, 72);
    const tm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true }); for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.9), tm); p.position.set(sd * 1.27, 1.25, -0.5); p.rotation.y = sd * PI / 2; g.add(p); }
    const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff2d8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); hl.scale.set(5, 5, 5); hl.position.set(0, 1.2, 6.2); g.add(hl);
    scene.add(g); bus = { g, t: 0 };
  }
}
const _a = new V3(), _b = new V3();
/* the Parc Jean-Drapeau stage's moving lights, one draw call each kind instead of one per light (it is in view from much of the Old Port):
   the 16 beams in one instanced additive mesh (each beam's colour × level as its instance colour: the same sum of light), their 16 heads,
   the 26 red bulbs that wink on and off (a hidden one is scaled to nothing) */
const _cc = new THREE.Color(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);
function concertInst(C) { const g = C.beams[0].o.parent, n = C.beams.length, b0 = C.beams[0], beamMesh = b0.o.children.find(o => o !== b0.fx), L = beamMesh.geometry.parameters.height;
  const bm = new THREE.ShaderMaterial({ vertexShader: 'varying float vY;varying vec3 vC;void main(){vY=position.y/' + L.toFixed(1) + ';vC=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying float vY;varying vec3 vC;void main(){float f=pow(1.0-clamp(vY,0.0,1.0),1.6);gl_FragColor=vec4(vC*f,1.0);}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const mk = (geo, mat, k) => { const m = new THREE.InstancedMesh(geo, mat, k); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; };
  const beam = mk(beamMesh.geometry, bm, n), fx = mk(b0.fx.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n);
  beam.setColorAt(0, _cc.setRGB(0, 0, 0)); fx.setColorAt(0, _cc);
  for (const b of C.beams) { for (const c of [...b.o.children]) b.o.remove(c); }
  const bulb = mk(C.bulbs[0].geometry, C.bulbs[0].material, C.bulbs.length); bulb.frustumCulled = true;
  C.bulbs.forEach((b, i) => { b.updateMatrix(); bulb.setMatrixAt(i, b.visible ? b.matrix : _zero); g.remove(b); }); bulb.computeBoundingSphere();
  C.I = { beam, fx, bulb }; }
export function updateDetails(dt) {
  if (!ready) { if (!DETAILS.joute && !DETAILS.zip && !DETAILS.amphi && !DETAILS.proj && !DETAILS.clockHands) return; build(); }
  T += dt; fire.begin(); mist.begin();
  if (DETAILS.screens) for (const sc of DETAILS.screens) sc.update(dt, T); // projection wall + LED billboard
  // La Joute: flames dancing on a ring over the water, low mist rolling out between them
  const J = DETAILS.joute; if (J) {
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, f = 0.6 + 0.4 * Math.sin(T * 7 + i * 1.7) * Math.sin(T * 3.1 + i), x = J.x + Math.cos(a) * J.r * 0.82, z = J.z + Math.sin(a) * J.r * 0.82;
      for (let k = 0; k < 3; k++) fire.push(x, J.y + 0.7 + k * 0.45 * f, z, (1.3 - k * 0.3) * f, 1, 0.55 - k * 0.12, 0.15, 0.55 * f); }
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + T * 0.05, r = J.r * (0.5 + 0.45 * ((i * 0.37 + T * 0.08) % 1)); mist.push(J.x + Math.cos(a) * r, J.y + 0.9 + Math.sin(T + i) * 0.2, J.z + Math.sin(a) * r, 3.5, 0.75, 0.72, 0.78, 0.18); }
  }
  // zipline riders: each runs its line (sagging), pauses at the bottom, reappears at the top
  for (const r of riders) { r.t += dt / 14; if (r.t > 1.25) r.t = -0.1 - Math.random() * 0.4; const t = Math.min(1, Math.max(0, r.t)); r.g.visible = r.t >= 0 && r.t <= 1;
    const [p0, p1] = r.line; _a.copy(p0).lerp(p1, t); _a.y -= Math.sin(t * PI) * 4; r.g.position.copy(_a); r.g.rotation.z = Math.sin(T * 3 + t * 10) * 0.08; }
  // the Amphi-Bus cycle: quay → ramp → splash → loop on the river → back up → pause
  const A = DETAILS.amphi; if (bus && A) {
    const C = 90; bus.t = (bus.t + dt) % C; const t = bus.t; const [lx, lz] = A.land, [ex, ez] = A.edge, [dx, dz] = A.dir; const loopC = [ex + dx * 55, ez + dz * 55], R = 30;
    let x, z, y, hd;
    if (t < 15) { const u = t / 15; x = lx + (ex - lx) * u; z = lz + (ez - lz) * u; y = A.ly + 0.2; hd = Math.atan2(ex - lx, ez - lz); }
    else if (t < 20) { const u = (t - 15) / 5; x = ex + dx * 22 * u; z = ez + dz * 22 * u; y = A.ly + (A.wy - 0.5 - A.ly) * Math.min(1, u * 1.6); hd = Math.atan2(dx, dz); if (u > 0.55 && u < 0.75) for (let i = 0; i < 30; i++) mist.push(x + (Math.random() - 0.5) * 6, A.wy + Math.random() * 2.5, z + (Math.random() - 0.5) * 6, 1.6, 0.95, 0.97, 1, 0.5); }
    else if (t < 65) { const u = (t - 20) / 45, ang = Math.atan2(-dz, -dx) + u * TAU; x = loopC[0] + Math.cos(ang) * R; z = loopC[1] + Math.sin(ang) * R; y = A.wy - 0.5 + Math.sin(T * 1.4) * 0.08; hd = Math.atan2(-Math.sin(ang), Math.cos(ang)); }
    else if (t < 72) { const u = (t - 65) / 7; x = ex + dx * 22 * (1 - u); z = ez + dz * 22 * (1 - u); y = A.wy - 0.5 + (A.ly + 0.2 - (A.wy - 0.5)) * Math.max(0, (u - 0.4) / 0.6); hd = Math.atan2(-dx, -dz); }
    else { x = ex + (lx - ex) * Math.min(1, (t - 72) / 14); z = ez + (lz - ez) * Math.min(1, (t - 72) / 14); y = A.ly + 0.2; hd = Math.atan2(lx - ex, lz - ez); }
    bus.g.position.set(x, y, z); bus.g.rotation.y = hd;
  }
  // the Clock Tower keeps the game's own hour (2026-12-26: it showed the computer's)
  if (DETAILS.clockHands) { const h = TOD.h % 12, m = (TOD.h % 1) * 60; for (const c of DETAILS.clockHands) { c.minute.rotation.z = -m / 60 * TAU; c.hour.rotation.z = -h / 12 * TAU; } }
  // cyclists riding the Commune bike path
  if (cyc) for (const c of cyc) { c.s += c.v * dt * c.dir; const L = c.L; if (c.s > L) { c.s = L; c.dir = -1; } if (c.s < 0) { c.s = 0; c.dir = 1; } const p = c.at(c.s), q = c.at(c.s + 0.5 * c.dir); c.g.position.set(p[0], p[2], p[1]); c.g.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]); c.ph += dt * c.v * 2.2; c.crank.rotation.x = c.ph;
    if (c.bd) { const b = c.bd, y = c.g.rotation.y, cd = Math.hypot(p[0] - camera.position.x, p[1] - camera.position.z);/* flat (chars2d.js): the rider drawn pedalling, the stand-in figure gone */
      if (b.ready && cd < 160) { if (c.parts[0].visible) for (const m of c.parts) m.visible = false; b.play('cycle', dt, c.v * 2.2 / TAU * 0.8); b.show(p[0] - Math.sin(y) * 0.12, p[2] - 0.04, p[1] - Math.cos(y) * 0.12, y, cd); } else b.hide(); } }
  // Place Ville Marie's beacon: one slow turn every ~50 s
  const dk = skyDark();
  if (DETAILS.concert) { const C = DETAILS.concert; C.t += dt; if (!C.I) concertInst(C); const I = C.I;
    // a show in scenes: every 8 s a new palette and a new move
    const PAL = [[0.85, 0.92, 0.55], [0.5, 0.58, 0.95], [0.0, 0.08, 0.14], [0.75, 0.83, 0.15], [0.55, 0.6, 0.0]];
    const sc = Math.floor(C.t / 8) % PAL.length, pal = PAL[sc], beat = Math.max(0, Math.sin(C.t * 4.2)), fast = sc % 2 === 1;
    for (let i = 0; i < C.beams.length; i++) { const b = C.beams[i];
      b.o.rotation.y = b.pan + Math.sin(C.t * b.sp * (fast ? 2.2 : 1) + b.ph) * b.amp;
      b.o.rotation.x = b.tilt + Math.sin(C.t * b.sp * 0.8 + b.ph * 1.3) * 0.28;
      const h = pal[i % pal.length]; _cc.setHSL(h, 0.95, 0.58); const a = (0.32 + 0.38 * (fast ? beat : (0.5 + 0.5 * Math.sin(C.t * 1.3 + b.ph)))) * dk;
      b.o.updateMatrix(); I.beam.setMatrixAt(i, b.o.matrix); I.fx.setMatrixAt(i, b.o.matrix); I.beam.setColorAt(i, _cc.multiplyScalar(a)); I.fx.setColorAt(i, _cc.setHSL(h, 0.8, 0.8)); }
    for (const m of [I.beam, I.fx]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    I.beam.visible = dk > 0.004;/* (by day the stage plays on, its beams unseen) */
    const flash = (sc === 2 || sc === 4) && dk > 0.3; for (const s of C.strobes) s.visible = flash && Math.random() < 0.35;
    C.haze.forEach((s, i) => { s.material.color.setHSL(pal[i % pal.length], 0.9, 0.5); s.material.opacity = (0.18 + 0.2 * beat) * dk; s.visible = dk > 0.004; });
    if (Math.random() < dt * 3) { const k = Math.floor(Math.random() * C.bulbs.length), b = C.bulbs[k]; b.visible = !b.visible; I.bulb.setMatrixAt(k, b.visible ? b.matrix : _zero); I.bulb.instanceMatrix.needsUpdate = true; } }
  if (DETAILS.pvm) { DETAILS.pvm.beams.rotation.y += dt * TAU / 50; DETAILS.pvm.beams.visible = !S.cine && dk > 0.004;
    /* (2026-12-24, Step 2 nature: the beacon's beams swept a midday sky over the whole town. They come up with the dark now) */
    if (!DETAILS.pvm.k) { const m = DETAILS.pvm.beams.children[0].children[0].material; DETAILS.pvm.k = m.uniforms.uDk = { value: 1 }; m.fragmentShader = 'uniform float uDk;' + m.fragmentShader.replace('*0.07', '*0.07*uDk'); m.needsUpdate = true; }
    DETAILS.pvm.k.value = dk; }
  // Cité Mémoire: each wall holds a scene ~10 s, then dissolves into the next
  const SC = DETAILS.citeScenes; if (SC && DETAILS.proj) for (const pl of DETAILS.proj) {
    const u = pl.material.uniforms, d = pl.userData; if (d.film) continue;/* (this wall is showing a film now) */ d.t += dt; const ph = d.t % 12;
    if (d.t >= 12) { d.t -= 12; d.k = (d.k + 1) % SC.length; u.sA.value = SC[d.k]; u.sB.value = SC[(d.k + 1) % SC.length]; }
    u.mixv.value = Math.max(0, Math.min(1, (ph - 10) / 2));
  }
  fire.end(); mist.end();
}
