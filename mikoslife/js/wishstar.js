// ============================================================================
//  Shooting stars, drawn by hand (2026-12-28, the owner: "if you wish at a star, make it ovbious you did, move the camera or something towarsd it, make
//  the shooting star look 2d and hand drwan with a low fps to make it look cute" / "dont make it so large tho").
//  They were glowing streaks. Now each is a small ink drawing with a pencilled tail, redrawn eight times a second and moving in the same eight steps, over
//  every look (after core.js's last pass, like pickline.js) and hidden by whatever stands before the sky.
//  The wishing one is a little round-cornered star with a face. X, and the view lifts to it: it stops, shuts its eyes and smiles, hops, then
//  hurries off, and a few pencil sparks come down where it was. main.js keeps the timing of when one comes; this draws it and turns the view.
// ============================================================================
import { S, THREE, camera, renderer, sceneDepth, solidAt } from './core.js';
import './pickline.js';/* (first: it sets S.postDraw, this one joins on behind it) */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const FPS = 8, CW = 256, CH = 128, COLS = 4, ROWS = 4, MAX = 16;
export const WS = { list: [], wish: null, w: 0, on: false, draws: 0 };
/* ------------------------------------------------ the drawings: 0 a small one passing, 1 the wishing star, 2 the wishing star with its eyes shut, 3 the sparks */
let tex = null;
function sheet() { const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * ROWS; const g = c.getContext('2d'); let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, j = a => (r() - 0.5) * 2 * a; g.lineCap = g.lineJoin = 'round';
  const INK = '#191510', PAPER = '#fffaf0', star = (x, y, R, rot, wob) => { const P = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * 0.56 : R; P.push([x + Math.cos(a) * q + j(wob), y + Math.sin(a) * q + j(wob)]); } g.beginPath(); for (let i = 0; i < 10; i++) { const a = P[i], b = P[(i + 1) % 10], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) g.moveTo((P[9][0] + a[0]) / 2, (P[9][1] + a[1]) / 2); g.quadraticCurveTo(a[0], a[1], m[0], m[1]); } g.closePath(); };
  /* a stroke of the pencil: pale, a dark hair under it so that it reads on any sky, broken here and there */
  const stroke = (x0, y0, x1, y1, w, col) => { const mx = (x0 + x1) / 2 + j(5), my = (y0 + y1) / 2 + j(4); for (const [lw, c1] of [[w + 3.2, INK], [w, col]]) { g.strokeStyle = c1; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); } };
  for (let f = 0; f < COLS; f++) {
    const at = row => { g.setTransform(1, 0, 0, 1, f * CW, row * CH); g.save(); g.beginPath(); g.rect(1, 1, CW - 2, CH - 2); g.clip(); };
    /* a small one going by: a dot of a star and two strokes */
    at(0); stroke(196, 64 + j(2), 92 + j(16), 64 + j(4), 5, PAPER); stroke(188, 76 + j(3), 132 + j(12), 77 + j(3), 3, '#ffe9a8'); star(212, 64, 20, j(0.1), 1.2); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff2c0'; g.fill(); g.restore();
    for (const row of [1, 2]) { at(row); const shut = row === 2, y0 = shut ? [0, -5, 0, 3][f] : j(1.5);/* (eyes shut: it hops) */
      const T = shut ? [[150, 62, 118, 62, 5], [152, 82, 126, 84, 4]] : [[150, 62, 26 + j(10), 58, 6], [154, 42, 74 + j(12), 37, 5], [154, 84, 62 + j(12), 90, 5]]; for (const [a, b, c1, d, w] of T) stroke(a, b + y0 + j(2), c1, d + j(3), w, row === 1 && w === 6 ? '#ffd86a' : PAPER);
      star(196, 64 + y0, 47, j(0.07), 1.6); g.lineWidth = 13; g.strokeStyle = PAPER; g.stroke(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffd455'; g.fill();
      g.save(); g.clip(); g.fillStyle = '#ffb93c'; g.beginPath(); g.ellipse(212, 96 + y0, 40, 24, -0.5, 0, 7); g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.ellipse(180, 42 + y0, 9, 5, -0.7, 0, 7); g.fill(); g.restore();/* (one flat shade, one flat light) */
      g.strokeStyle = g.fillStyle = INK; g.lineWidth = 4; for (const s of [-1, 1]) { const ex = 196 + s * 13, ey = 62 + y0; if (shut) { g.beginPath(); g.arc(ex, ey + 3, 6, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } else { g.beginPath(); g.ellipse(ex, ey, 3.8, 5.4, 0, 0, 7); g.fill(); } }
      g.fillStyle = '#ff8f7a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(196 + s * 23, 72 + y0, 5.5, 3.4, 0, 0, 7); g.fill(); } g.lineWidth = 3.4; g.beginPath(); g.arc(196, 69 + y0, shut ? 7 : 5, 0.25, Math.PI - 0.25); g.stroke(); g.restore(); }
    /* where it was: sparks that open and fall */
    at(3); const R0 = 14 + f * 12; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3, x = 196 + Math.cos(a) * R0, y = 60 + Math.sin(a) * R0 + f * f * 2.2; if (f === 3 && i % 2) continue; stroke(x, y, x + Math.cos(a) * (11 - f * 2), y + Math.sin(a) * (11 - f * 2), 4 - f * 0.5, i % 2 ? PAPER : '#ffd86a'); } g.restore(); }
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4; WS.sheet = c; }
/* ------------------------------------------------ drawn flat on the screen, after everything; the scene's depth keeps them behind roofs and trees */
const geo = new THREE.BufferGeometry(), P3 = new Float32Array(MAX * 12), UV = new Float32Array(MAX * 8), AL = new Float32Array(MAX * 4), IX = []; for (let i = 0; i < MAX; i++) IX.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
geo.setAttribute('position', new THREE.BufferAttribute(P3, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('al', new THREE.BufferAttribute(AL, 1).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(IX);
const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { tA: { value: null }, tD: { value: null }, hasD: { value: 0 }, sz: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } },
  vertexShader: 'attribute float al;varying vec2 vU;varying float vA;void main(){vU=uv;vA=al;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader: `uniform sampler2D tA,tD;uniform float hasD;uniform vec2 sz,nf;varying vec2 vU;varying float vA;
bool sky(vec2 p){float z=texture2D(tD,p/sz).r;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x))>=650.0;}
void main(){float w=step(1.5,vA);if(hasD>0.5&&!sky(gl_FragCoord.xy)){/* (something stands before the sky; the wishing star shows over a thin thing, a post or a twig, with sky on both its sides) */
  if(w<0.5)discard;float o=sz.y*0.05;vec2 f=gl_FragCoord.xy;if(!((sky(f-vec2(o,0.0))&&sky(f+vec2(o,0.0)))||(sky(f-vec2(0.0,o))&&sky(f+vec2(0.0,o)))))discard;}vec4 c=texture2D(tA,vU);float a=c.a*(vA-w*2.0);if(a<0.02)discard;gl_FragColor=vec4(c.rgb,a);}` });
const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; const sc = new THREE.Scene(); sc.add(mesh); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _z = new THREE.Vector2();
const dirAt = (m, ang, o) => o.copy(m.p).multiplyScalar(Math.cos(ang)).addScaledVector(m.t, Math.sin(ang)), scr = (d, o) => o.copy(d).multiplyScalar(Math.min(500, camera.far * 0.8)).add(camera.position).project(camera);
function pass() { const L = WS.list; if (!L.length || S.indoor || !sceneOpen()) return; if (!tex) sheet(); renderer.getDrawingBufferSize(_z); const W = _z.x, H = _z.y, now = performance.now(), fr = Math.floor(now / 1000 * FPS); let n = 0;
  for (const m of L) { if (m.age < 0 || n >= MAX) continue; dirAt(m, m.at, _a); const y0 = _a.y; scr(_a, _b); if (_b.z > 1 || Math.abs(_b.x) > 1.15 || Math.abs(_b.y) > 1.15 || y0 < 0.02) continue; const x = _b.x, y = _b.y; dirAt(m, m.at + 0.02, _a); scr(_a, _b); let dx = (_b.x - x) * W, dy = (_b.y - y) * H; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    /* the wishing one keeps its face the right way up: it is mirrored when it flies left, and only leans */
    const wish = !!m.wish, flip = dx < 0 ? -1 : 1; let ux = dx, uy = dy; if (wish) { const an = clamp(Math.atan2(dy, Math.abs(dx)), -0.32, 0.32) * (m.st === 'stop' ? 0.25 : 1); ux = Math.cos(an) * flip; uy = Math.sin(an); }
    const h = H * (m.st === 'gone' ? 0.082 : wish ? 0.082 : 0.030 * (0.8 + 0.4 * m.w)), k = h / CH, vx = -uy * (wish ? flip : 1), vy = ux * (wish ? flip : 1), row = m.st === 'gone' ? 3 : wish ? (m.st === 'stop' && m.stT > 0.35 ? 2 : 1) : 0, col = m.st === 'gone' ? Math.min(3, Math.floor(m.stT * 6)) : (fr + (m.id || 0)) % 4;
    const al = m.st === 'gone' ? 1 - Math.max(0, m.stT - 0.5) * 3 : Math.min(1, m.age * 5, (m.life - m.age) * 4); if (al <= 0.02) continue;
    for (let c = 0; c < 4; c++) { const px = (c & 1 ? CW : 0) - (wish ? 196 : 212), py = (c & 2 ? CH : 0) - 64, X = (px * ux + py * vx) * k, Y = (px * uy + py * vy) * k, o = n * 4 + c; P3[o * 3] = x + X / W * 2; P3[o * 3 + 1] = y + Y / H * 2; P3[o * 3 + 2] = 0; UV[o * 2] = (col + (c & 1 ? 0.998 : 0.002)) / COLS; UV[o * 2 + 1] = 1 - (row + (c & 2 ? 0.004 : 0.996)) / ROWS; AL[o] = al * WS.sky + (wish ? 2 : 0); } n++; }
  WS.draws = n; if (!n) return; for (const k of ['position', 'uv', 'al']) geo.attributes[k].needsUpdate = true; geo.setDrawRange(0, n * 6); const d = sceneDepth(), u = mat.uniforms; u.tA.value = tex; u.tD.value = d; u.hasD.value = d ? 1 : 0; u.sz.value.set(W, H); u.nf.value.set(camera.near, camera.far); const rt = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(sc, qc); renderer.autoClear = ac; renderer.setRenderTarget(rt); }
const sceneOpen = () => { const B = document.body.classList; return !B.contains('menuon') && !B.contains('pausemenu') && !S.dreamOn; };
{ const prev = S.postDraw; S.postDraw = () => { if (prev) prev(); try { pass(); } catch (e) { if (!WS.bad) { WS.bad = 1; console.warn('[wishstar]', e); } } }; }
WS.sky = 1; WS.mat = mat;
/* ------------------------------------------------ the stars' own clock: moved in eighths of a second */
let ids = 0;
export function starsTick(list, dt, sky) { WS.list = list; WS.sky = clamp(sky, 0, 1); for (let k = list.length - 1; k >= 0; k--) { const m = list[k]; if (m.id === undefined) m.id = ids++; m.acc = (m.acc || 0) + dt; if (m.at === undefined) m.at = 0;
    if (m.st) m.stT += dt;
    if (m.st === 'stop' && m.stT > 2.5) { list.push({ ...m, p: m.p.clone(), t: m.t.clone(), wish: true, st: 'gone', stT: 0, id: ids++, age: 1, life: 99 }); m.st = 'dash'; m.stT = 0; m.v = 0; const d = dirAt(m, m.at, new THREE.Vector3()), t = m.t.clone().multiplyScalar(0.8); t.y += 0.75; m.t = t.projectOnPlane(d).normalize(); m.p = d; m.at = 0; }/* (off it goes, up and away) */
    else if (m.st === 'gone' && m.stT > 0.85) { list.splice(k, 1); continue; } else if (m.st === 'dash' && m.stT > 1.1) { list.splice(k, 1); if (WS.wish === m) WS.wish = null; continue; }
    if (m.acc >= 1 / FPS) { const q = m.acc; m.acc = 0; if (m.st === 'gone') continue; if (m.st === 'stop') { m.at += m.sp * q * Math.max(0, 1 - m.stT * 3); continue; } if (m.st === 'dash') { m.v += q * 2.2; m.at += m.v * q; continue; } if ((m.age += q) > m.life) { list.splice(k, 1); if (WS.wish === m) WS.wish = null; continue; } if (m.age > 0) m.at += m.sp * q; } } }
/* a place in the sky ahead with nothing in front of it, for the wishing star: null when roofs are all round */
export function clearSky(yaw) { const p = camera.position; camera.getWorldDirection(_a); const p0 = Math.asin(clamp(_a.y, -1, 1)); for (let i = 0; i < 14; i++) { const az = yaw + (Math.random() - 0.5) * (0.5 + i * 0.09), el = clamp(p0 + 0.43 + Math.random() * 0.05, 0.24, 0.9) + i * 0.035;/* (in the upper part of the picture, higher only when a roof is in the way) */ let ok = true; for (const o of [-0.27, -0.13, 0, 0.13, 0.27]) { const e2 = el - 0.045,/* (all of its way across, and a little under it: it stopped half behind a roof) */ sx = Math.sin(az + o) * Math.cos(e2), sz = Math.cos(az + o) * Math.cos(e2), sy = Math.sin(e2); for (let s = 2; s < 90 && ok; s += s < 20 ? 1 : 2.5) if (solidAt(p.x + sx * s, p.z + sz * s, p.y + sy * s, 0.2)) ok = false; if (!ok) break; } if (ok) return [az, el]; } return null; }
/* the wish is made: it stops where it is */
export function wishOn(m) { if (!m || m.st) return false; m.st = 'stop'; m.stT = 0; m.life = 99; WS.wish = m; WS.k = 1; WS.hold = 0; return true; }
/* the view: lifts to the star as it stops, stays, and comes back when it has gone (main.js, after the camera is placed) */
export function wishLook(dt) { const m = WS.wish, on = m && m.st === 'stop'; if (on) { dirAt(m, m.at, WS.dir || (WS.dir = new THREE.Vector3())); WS.hold = 0.7; } else WS.hold = Math.max(0, (WS.hold || 0) - dt); const go = on || WS.hold > 0 ? 1 : 0; WS.w += clamp(go - WS.w, -dt / 1.3, dt / 0.85); if (WS.w < 0.001 || !WS.dir) { if (WS.zm) { WS.zm = 0; camera.zoom = 1; camera.updateProjectionMatrix(); } return 0; } const e = WS.w * WS.w * (3 - 2 * WS.w);
  /* turned by heading and height, never by a straight blend of the two views: that leaned the horizon over */
  camera.getWorldDirection(_a); const y0 = Math.atan2(_a.x, _a.z), p0 = Math.asin(clamp(_a.y, -1, 1)), y1 = Math.atan2(WS.dir.x, WS.dir.z), p1 = Math.asin(clamp(WS.dir.y, -1, 1)) - 0.13; let dy = y1 - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const y = y0 + dy * e * 0.92, p = p0 + (p1 - p0) * e * 0.92;
  camera.lookAt(_a.set(camera.position.x + Math.sin(y) * Math.cos(p) * 10, camera.position.y + Math.sin(p) * 10, camera.position.z + Math.cos(y) * Math.cos(p) * 10)); WS.zm = 1; camera.zoom = 1 + 0.45 * e; camera.updateProjectionMatrix();/* (and a little nearer) */ return e; }
if (typeof window !== 'undefined') window.__wishstar = WS;
