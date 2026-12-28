// Twenty five in a row. Time stops for you, something falls out of the sky, the place goes to paper, the paper goes to white, and there you are.
// One clock drives all of it: hero 0 to 2.6, fall to 4.4, blast to 8, white by 11.6, then you, alone, until 16.
import * as THREE from 'three';
import { fig } from './comic.js';
import { dropBot, poseBot } from './snipers.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, out3 = (v) => 1 - Math.pow(1 - clamp(v), 3), R = Math.random;
export const BEAT = { fall: 2.6, hit: 4.4, wave: 6.3, white0: 7.4, white1: 11.6, end: 16.4 };
const FAR = 150, N = 210;

/** where you stand when it falls: a place with nothing in front of it. Found while the match loads, because asking the picture takes a moment */
export function nukeSpot({ scene, camera, world, match, avatar, targets, losClear }) {
  const nav = match.nav, tops = [...nav.good].sort((a, b) => nav.Y[b] - nav.Y[a]).filter((a, i) => i % 9 === 0).slice(0, 26), list = [], ways = (p, s0) => { for (let k = 0; k < 16; k++) { const y = k / 16 * TAU, d = new V3(-Math.sin(y), 0, -Math.cos(y)), e = p.clone().add(new V3(0, 1.6, 0)), b = p.clone().addScaledVector(d, -3.4).add(new V3(0, 1.4, 0)); let s = s0; if (!losClear(e, e.clone().addScaledVector(d, 60).add(new V3(0, 5, 0)), 0.3)) s -= 14; if (!losClear(e, e.clone().addScaledVector(d, 40).add(new V3(0, 22, 0)), 0.3)) s -= 30; if (!losClear(e, b, 0.2)) s -= 24; list.push({ s, p, y, d }); } };
  for (const a of tops) ways(new V3(nav.X[a], nav.Y[a], nav.Z[a]), nav.Y[a] * 0.6);
  // the boxes above are only what you bump into. What you see is asked of the picture itself, best places first
  const ray = new THREE.Raycaster(), solid = scene.children.filter((o) => o.visible && !o.isLight && o !== avatar && !targets.some((w) => w.mesh === o)); ray.camera = camera;
  const real = (h) => h.filter((q) => q.object.visible && !q.object.isSprite && q.object.material && !q.object.material.isShaderMaterial);
  const open = (c) => { const from = c.p.clone().addScaledVector(c.d, -4.6).add(new V3(-c.d.z * 0.8, 1.1, c.d.x * 0.8)); for (const [u, v] of [[0, 0.12], [0.3, 0.1], [-0.3, 0.1], [0, 0.45], [0.02, 0.02]]) { ray.set(from, new V3(c.d.x - c.d.z * u, v, c.d.z + c.d.x * u).normalize()); ray.far = u ? 26 : 45; if (real(ray.intersectObjects(solid, true)).length) return false; } return true; };
  const pick = (ms) => { list.sort((a, b) => b.s - a.s); const t0 = performance.now(), had = new Set(); for (const c of list) { const k = `${c.p.x | 0},${c.p.z | 0},${(c.y * 1.3) | 0}`; if (had.has(k)) continue; had.add(k); if (open(c)) return c; if (performance.now() - t0 > ms) break; } return null; };
  const first = [...list].sort((a, b) => b.s - a.s)[0]; let best = pick(260); if (best) return best;
  // nowhere you can walk to: then a roof you can only see, or the top of the rock itself
  const h = world.layout.half + 4, roofs = [], down = new V3(0, -1, 0), t0 = performance.now(); for (let i = 0; i < 49 && performance.now() - t0 < 320; i++) { const j = i * 20 % 49, x = ((j % 7) / 3 - 1) * h, z = (((j / 7) | 0) / 3 - 1) * h; ray.set(new V3(x, 160, z), down); ray.far = 200; const q = real(ray.intersectObjects(solid, true))[0]; if (q && q.face && Math.abs(q.face.normal.y) > 0.9) roofs.push(q.point.clone()); }
  list.length = 0; roofs.sort((a, b) => b.y - a.y); for (const p of roofs.slice(0, 14)) { const out = new V3(p.x, 0, p.z); for (let k = 0; k < 8; k++) { const y = k / 8 * TAU, d = new V3(-Math.sin(y), 0, -Math.cos(y)); list.push({ s: p.y + d.dot(out) * 0.12, p, y, d }); } }
  best = pick(420); if (best) best.roof = true; return best || first;
}

export function createNuke(g) {
  const { scene, camera, post, fx, audio, world, player, match, avatar, profile, targets } = g, $ = (s) => document.querySelector(s), box = $('#nuke');
  const seen = scene.children.map((o) => [o, o.visible]), camUp = camera.up.clone(), order = camera.rotation.order;
  const best = g.spot || nukeSpot(g);
  let DIST = FAR; if (world.layout.indoor && !best.roof) { const ray = new THREE.Raycaster(best.p.clone().add(new V3(0, 9, 0)), best.d, 0, 320); ray.camera = camera; const h = ray.intersectObjects(scene.children.filter((o) => o.visible && !o.isLight && o !== avatar), true).filter((q) => q.distance > 30 && q.object.material && !q.object.material.isShaderMaterial).pop(); if (h) DIST = Math.min(FAR, h.distance * 0.66); } // in a room it goes off in the room
  const BIG = DIST / FAR, P = best.p, yaw = best.y, F = best.d, SIDE = new V3(-F.z, 0, F.x), ZERO = P.clone().addScaledVector(F, DIST).setY(0), SUN = world.sunDir ? new V3(world.sunDir.x, 0, world.sunDir.z).normalize() : F.clone().negate(), HF = SUN.clone().negate(), HS = new V3(-HF.z, 0, HF.x), face = Math.atan2(-HF.x, -HF.z) + Math.PI + 0.45; // he stands with his back to it

  // the page behind the hero: ink, and lines that rush in. Later the same page is white
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, asp: { value: 1.6 }, w: { value: 0 }, glow: { value: 0 }, c1: { value: new THREE.Color('#120b1c') }, c2: { value: new THREE.Color(g.accent) }, c3: { value: new THREE.Color('#ffe2a0') }, mid: { value: new THREE.Vector2(0, 0) } },
    vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: `varying vec2 v; uniform float t, asp, w, glow; uniform vec3 c1, c2, c3; uniform vec2 mid; float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      void main(){ vec2 p = (v - mid) * vec2(asp, 1.); float r = length(p), a = atan(p.y, p.x) / 6.2832 + .5, tk = floor(t * 14.); float q = a * 90., n = floor(q), f = abs(fract(q) - .5); float len = .34 + .75 * h(n + tk * 3.); float on = step(.42, h(n + tk * 7.)) * step(f, .1 + .34 * smoothstep(len, 1.9, r)) * step(len, r);
      vec3 c = mix(c1, c2, smoothstep(1.5, .1, r) * .55); c = mix(c, c3, on); float ring = smoothstep(.02, 0., abs(r - fract(t * .8) * 2.4)) * .8; c = mix(c, vec3(1.), ring);
      vec3 wh = vec3(1.) - vec3(.0, .07, .34) * glow * (smoothstep(.75, .1, r) * .8 + .35 * smoothstep(.05, .0, abs(r - .5 - .03 * sin(t * .9)))); c = mix(c, wh, w); gl_FragColor = vec4(c, 1.); }` })); page.frustumCulled = false; page.renderOrder = -10; page.visible = false; scene.add(page);

  // the cloud: round puffs, cut in light and shade like everything else here
  const geo = new THREE.IcosahedronGeometry(1, 3), mat = fig(new THREE.MeshStandardMaterial({ roughness: 0.9, fog: false, emissive: '#ff9a4a', emissiveIntensity: 0.12 })), puffs = new THREE.InstancedMesh(geo, mat, N), seeds = Array.from({ length: N }, () => [R(), R(), R(), R()]), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), pv = new V3(), sv = new V3(), hot = new THREE.Color('#ffb24d'), warm = new THREE.Color('#f7dcae'), dusk = new THREE.Color('#8a5a5c'), cc = new THREE.Color();
  puffs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); puffs.frustumCulled = false; puffs.visible = false; scene.add(puffs);
  function cloud(t) { // t seconds of slow time since it hit
    const G = 1 - Math.exp(-t * 0.62), H = 10 + 62 * G, RC = 12 + 21 * G, rT = 8 + 13 * G, base = 16 + 142 * (1 - Math.exp(-t * 0.52)), roll = t * 1.15;
    for (let i = 0; i < N; i++) { const [a, b, c, d] = seeds[i], an = a * TAU; let s;
      if (i < 104) { const f = b * TAU - roll * (0.8 + c * 0.4), rr = rT * (0.72 + 0.35 * d); pv.set(Math.cos(an) * (RC + Math.cos(f) * rr), H + Math.sin(f) * rr * 0.86, Math.sin(an) * (RC + Math.cos(f) * rr)); s = (5.5 + 6 * c) * (0.35 + 0.75 * G); cc.copy(warm).lerp(hot, clamp(0.75 - Math.sin(f) * 0.6 - t * 0.09)).lerp(dusk, clamp(-Math.sin(f) * 0.45 + t * 0.03)); }
      else if (i < 122) { const rr = RC * 0.72 * Math.sqrt(b); pv.set(Math.cos(an) * rr, H + rT * (0.62 + 0.3 * c), Math.sin(an) * rr); s = (9 + 6 * d) * (0.3 + 0.8 * G); cc.copy(warm).lerp(hot, clamp(0.4 - t * 0.08)); }
      else if (i < 160) { const u = (b + t * 0.16) % 1, rr = (4.5 + 7 * Math.pow(1 - u, 3) + 4 * u * u) * (0.6 + 0.5 * G); pv.set(Math.cos(an + u * 2) * rr, u * H, Math.sin(an + u * 2) * rr); s = (4.6 + 3.4 * c) * (0.4 + 0.7 * G); cc.copy(hot).lerp(warm, u * 0.6).lerp(dusk, 0.25 + 0.3 * c); }
      else { const rr = base * (0.9 + 0.16 * b); pv.set(Math.cos(an) * rr, 2 + 7 * c * G + 3 * Math.sin(t * 2 + d * 6), Math.sin(an) * rr); s = (7 + 8 * d) * (0.35 + 0.8 * G); cc.copy(warm).lerp(dusk, 0.25 + 0.5 * c); }
      pv.multiplyScalar(BIG).add(ZERO); m4.compose(pv, q0, sv.setScalar(s * BIG)); puffs.setMatrixAt(i, m4); puffs.setColorAt(i, cc); }
    puffs.instanceMatrix.needsUpdate = puffs.instanceColor.needsUpdate = true;
  }
  // what falls: one bright line, drawn thicker toward its head
  const star = new THREE.Mesh(new THREE.ConeGeometry(1.1, 46, 10, 1, true).translate(0, 23, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2cc').multiplyScalar(3), fog: false, transparent: true, opacity: 0.95, depthWrite: false })), flash = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6dc').multiplyScalar(5), fog: false, transparent: true, depthWrite: false })); star.visible = flash.visible = false; star.frustumCulled = flash.frustumCulled = false; scene.add(star, flash);

  const U = avatar.userData, J = U.P.J, e = new THREE.Euler(), q = new THREE.Quaternion(); let t = 0, st = 0, phase = '', wave = false, ph = 0;
  // everything goes but these, and the light stays on even when it lives inside the place
  const inside = [], lit = (o) => { let f = false; o.traverse((q) => { if (q.isLight) f = true; }); return f; };
  for (const o of scene.children) if (!o.isLight && o !== avatar && lit(o)) for (const c of o.children) inside.push([c, c.visible, lit(c)]);
  const only = (l) => { for (const o of scene.children) o.visible = o.isLight || l.includes(o) || inside.some(([c]) => c.parent === o); for (const [c, , f] of inside) c.visible = f; };
  const all = () => { for (const [o, v] of [...seen, ...inside]) o.visible = v; };
  function hero(lift, dt, still = 0) { // stands easy, then one hand goes up
    avatar.visible = true; U.pose({ speed: 0, phase: 0, dx: 0, dz: -1, air: false, vy: 0, pitch: 0.06, aim: 0, kick: 0 }, dt); U.board.visible = false; if (lift > 0) { e.set(2.75, 0.1, 0.32, 'YXZ'); J.uaL.quaternion.slerp(q.setFromEuler(e), lift); e.set(0.18, 0, 0); J.faL.quaternion.slerp(q.setFromEuler(e), lift); e.set(0.1, 0, 0); J.haL.quaternion.slerp(q.setFromEuler(e), lift); } void still; }
  const cam = (p, l, fov, roll = 0) => { camera.up.set(0, 1, 0); camera.position.copy(p); camera.lookAt(l); camera.rotateZ(roll); camera.fov = fov; camera.updateProjectionMatrix(); };
  const at = (f, s, u) => P.clone().addScaledVector(F, f).addScaledVector(SIDE, s).add(new V3(0, u, 0));
  const by = (f, s, u) => P.clone().addScaledVector(HF, f).addScaledVector(HS, s).add(new V3(0, u, 0)); // on the page there is no place, so the sun is always on the face
  avatar.position.copy(P); avatar.rotation.set(0, face, 0); fx.clear(); audio.setMode('hush'); audio.play('ult'); post.u.scope.value = 0; box.className = ''; box.innerHTML = '';

  const D = { done: false, hands: false, get t() { return t; }, set t(v) { t = v; },
    skip() { if (t > 1 && t < BEAT.white1 - 0.4) t = BEAT.white1 - 0.4; else if (t > BEAT.white1 + 1.2) D.done = true; },
    frame(dt) {
      t += dt; const T = t, B = BEAT; page.material.uniforms.t.value = T; page.material.uniforms.asp.value = camera.aspect; let shake = 0;
      if (T < B.fall) { // the page is yours: boots, then the face, then the hand that calls it
        if (phase !== 'hero') { phase = 'hero'; only([avatar, page]); } avatar.rotation.y = face; page.material.uniforms.w.value = 0; hero(sm(1.45, 1.75, T), dt);
        const cut = T < 0.55 ? 0 : T < 1.4 ? 1 : 2, k = cut === 0 ? T / 0.55 : cut === 1 ? (T - 0.55) / 0.85 : (T - 1.4) / 1.2, zf = -1; // he faces away from the blast, so the front of him is behind
        if (cut === 0) cam(by(zf * (1.5 - 0.2 * k), -0.5 + k * 0.2, 0.25 + 0.35 * out3(k)), by(0, 0, 0.45 + 0.5 * k), 46, -0.12); else if (cut === 1) cam(by(zf * (1.02 - 0.16 * out3(k)), 0.2 - 0.06 * k, 1.6), by(0, 0.03, 1.63), 34, 0.05); else cam(by(zf * (2.5 + 0.5 * out3(k)), -0.55, 0.42), by(0, 0, 1.42 + 0.12 * k), 50, 0.07);
        post.u.punch.value = Math.max(0, 0.5 - (T - [0, 0.55, 1.4][cut]) * 3);
      } else if (T < B.white1) {
        if (phase !== 'world') { phase = 'world'; all(); page.visible = false; avatar.visible = true; for (const w of targets) if (w.mesh) w.mesh.visible = w.alive; avatar.rotation.y = yaw; hero(0, 1); audio.play('fall'); }
        const f = (T - B.fall) / (B.hit - B.fall); st += dt * (T < B.hit ? 0 : T < B.wave ? 0.62 : 0.5);
        star.visible = f > 0 && f < 1; if (star.visible) { star.position.copy(ZERO).setY(230 * Math.pow(1 - f, 1.25)); star.rotation.z = 0.16; star.position.x += star.position.y * -0.16; }
        if (T >= B.hit) { if (!puffs.visible) { puffs.visible = true; audio.play('nuke'); } cloud(st); const u = (T - B.hit) / 0.9; flash.visible = u < 1; if (flash.visible) { flash.position.copy(ZERO).setY(14); flash.scale.setScalar((6 + 70 * out3(u)) * BIG); flash.material.opacity = 1 - u; } post.u.white.value = Math.max(0, 0.85 - (T - B.hit) * 2.6); shake = clamp(1 - (T - B.hit) * 1.4) * 0.05; }
        if (T >= B.wave && !wave) { wave = true; audio.play('wave'); const d = F.clone().negate(); for (const w of targets) if (w.alive && w.kind === 'bot') dropBot(w, d, false); for (let i = 0; i < 120; i++) { const p = at(6 + R() * 26, (R() - 0.5) * 34, R() * 5); fx.bit(i % 3 ? 'shard' : 'dust', p, d.clone().multiplyScalar(9 + R() * 16).add(new V3((R() - 0.5) * 5, 2 + R() * 7, (R() - 0.5) * 5)), i % 2 ? world.pal[0] : warm, 3 + R() * 2, 1 + R() * 2.4); } }
        if (wave) { for (const w of targets) if (w.kind === 'bot' && w.down) poseBot(w, w.pos, w.yaw, false, dt * 0.45); const k = T - B.wave; shake = Math.max(shake, clamp(k * 2) * Math.exp(-k * 0.5) * 0.06); if (R() < dt * 34) fx.bit('dust', at(10 + R() * 14, (R() - 0.5) * 22, R() * 6), F.clone().multiplyScalar(-12 - R() * 8).add(new V3(0, R() * 2, 0)), warm, 1.6, 6 + R() * 9); }
        ph += dt; hero(0, dt * 0.4); if (wave) { J.spine.rotation.x += 0.1 * Math.exp(-(T - B.wave) * 0.7) * Math.sin(T * 9); }
        const k = clamp((T - B.fall) / (B.white1 - B.fall)); cam(at(-3.3 - 1.5 * k, 0.95 - 0.5 * k, 1.05 + 0.5 * k), at(40, -4, 9 + 6 * sm(B.hit, B.wave, T)), 58 - 6 * k);
        if (T > B.white0) { const w = (T - B.white0) / (B.white1 - B.white0); post.u.white.value = Math.max(post.u.white.value, Math.pow(clamp(w), 1.5)); }
      } else { // nothing left but you
        if (phase !== 'white') { phase = 'white'; only([avatar, page]); page.material.uniforms.w.value = 1; page.material.uniforms.mid.value.set(0, 0.1); avatar.rotation.y = face - 0.8; hero(0, 1); post.u.plain.value = 1; box.innerHTML = `<b>${g.esc(profile.name)}</b><span>${g.num(g.score())}</span>`; }
        const k = T - B.white1; post.u.white.value = clamp(1 - (k - 0.5) / 1.6); page.material.uniforms.glow.value = sm(1.2, 3, k) * (0.82 + 0.18 * Math.sin(T * 1.6)); hero(0, dt); cam(by(-6.4 - k * 0.05, 0.2, 1.25), by(0, 0, 0.72), 40); if (k > 1.5) box.className = 'on'; if (T > B.end - 0.7) box.className = 'on off'; if (T > B.end) D.done = true;
      }
      if (shake && g.settings.motion) { camera.position.x += (R() - 0.5) * shake; camera.position.y += (R() - 0.5) * shake; camera.rotation.z += (R() - 0.5) * shake * 0.3; }
      fx.update(dt * 0.4, g.groundAt);
    },
    leave() { all(); scene.remove(page, puffs, star, flash); geo.dispose(); mat.dispose(); puffs.dispose(); page.material.dispose(); post.u.white.value = 0; post.u.plain.value = 0; avatar.visible = false; camera.up.copy(camUp); camera.rotation.order = order; camera.rotation.z = 0; box.className = ''; fx.clear(); } };
  return D;
}
