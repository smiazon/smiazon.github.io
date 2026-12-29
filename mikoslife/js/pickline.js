// ============================================================================
//  The chosen thing, drawn round (2026-12-05, the owner: "a white thin DIY handdrawn border"). Whatever X would use (flatact.js's pick)
//  gets a thin white line round its silhouette, wobbly like a marker drawn by hand, boiling a few times a second, over every look,
//  with the paper corners still round it. How: the flat is merged per material, so the thing's own triangles are cut out of the
//  flat's meshes once (every triangle whose corners all lie within its reach of its point; floor-level ones left out) and kept per
//  thing; each frame that copy is drawn flat white into a mask, and one screen pass draws the mask's outside edge, its lookup nudged
//  by a slow noise (the wobble) and its strength by a fine one (the pen's pressure). Two draws, only while something is chosen.
//  pickLine(c) from flatact.js showPick; core.js renderFrame calls S.postDraw at its very end.
// ============================================================================
import { S, THREE, camera, renderer, sceneDepth, compMat } from './core.js';
import { APT } from './world.js';

const PL = { c: null, k: null, a: 0, geo: null, gk: null, cache: new Map(), rt: null, last: 0, hold: 0 };
/* flat white, but only where the scene's own depth (core.js sceneRT) has nothing nearer: never through a wall or a door */
const white = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { tD: { value: null }, sz: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() } },
  vertexShader: 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}',
  fragmentShader: `uniform sampler2D tD;uniform vec2 sz;uniform vec2 nf;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
void main(){float d=texture2D(tD,gl_FragCoord.xy/sz).r;if(lin(gl_FragCoord.z)>lin(d)+0.04)discard;gl_FragColor=vec4(1.0);}` });
const mScene = new THREE.Scene(), mMesh = new THREE.Mesh(new THREE.BufferGeometry(), white); mMesh.frustumCulled = false; mMesh.matrixAutoUpdate = false; mMesh.layers.mask = 0xffffffff; mScene.add(mMesh);
const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qScene = new THREE.Scene();
const lineMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { tM: { value: null }, px: { value: new THREE.Vector2() }, uT: { value: 0 }, uA: { value: 0 }, asp: { value: 1 }, lens: { value: 0 }, sp: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader: `uniform sampler2D tM;uniform vec2 px;uniform float uT;uniform float uA;uniform float asp;uniform float lens;uniform vec2 sp;varying vec2 vU;
/* (no glasses: the dog's lens draws the picture in a little, core.js lensU; the line read through the same lens, so it sits on the thing) */
vec2 lensU(vec2 u){if(lens<0.5)return u;vec2 dq=u-0.5,da=dq*vec2(sp.y/sp.x,1.0);float r2=dot(da,da)/max(dot(vec2(0.5*sp.y/sp.x,0.5),vec2(0.5*sp.y/sp.x,0.5)),1e-4);return 0.5+dq*(0.9+0.1*r2);}
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float m(vec2 u){return texture2D(tM,u).r;}
float ring(vec2 q,float r){float c=m(q),mx=0.0;for(int i=0;i<8;i++){float a=float(i)*0.7853982;mx=max(mx,m(q+vec2(cos(a),sin(a))*px*r));}return clamp(mx-c,0.0,1.0);}
void main(){vec2 s=vU*vec2(asp,1.0);
  vec2 w=vec2(n2(s*6.0+uT*3.1),n2(s*6.0+vec2(5.2,1.3)+uT*2.7))-0.5;/* the hand's wobble: a few pixels, slow along the line */
  vec2 w2=vec2(n2(s*9.0+vec2(2.7,8.1)+uT*1.9),n2(s*9.0+vec2(7.7,3.3)+uT*3.7))-0.5;
  vec2 lu=lensU(vU);float e=ring(lu+w*px*7.0,2.6),e2=ring(lu+w2*px*6.0+px*1.2,1.4)*0.55;/* the line, and a fainter second pass of the pen beside it */
  float pr=0.78+0.22*n2(s*70.0+uT*9.0);/* the pressure: lighter here and there */
  /* (2026-12-13, the owner: "the thin moving lines sometimes are not too visible") a little thicker and brighter, with a faint dark halo
     outside the white, so it reads over a pale wall and in a dark room alike */
  float L=max(e*pr,e2)*uA,h=ring(lu+w*px*7.0,5.5)*0.34*uA,a=max(L,h);if(a<0.01)discard;gl_FragColor=vec4(mix(vec3(0.05,0.04,0.07),vec3(1.0),L/max(a,1e-4)),a);}` });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lineMat); quad.frustumCulled = false; qScene.add(quad);
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _im = new THREE.Matrix4(), _sz = new THREE.Vector2(), _cc = new THREE.Color();

/* the thing's own triangles, out of the flat's merged meshes: corners all within R of its point (world), none lying on the floor */
function cut(c) { const R = Math.max(0.12, (c.size || 0.4) * 0.62), R2 = R * R, ctr = c.w, fy = (APT.fy || 0) + 0.035, out = [];
  const take = (geo, mw) => { const P = geo.attributes.position, ix = geo.index, n = ix ? ix.count : P.count; if (!P || !P.array.length) return;
    for (let t = 0; t + 2 < n; t += 3) { const i0 = ix ? ix.getX(t) : t, i1 = ix ? ix.getX(t + 1) : t + 1, i2 = ix ? ix.getX(t + 2) : t + 2;
      _a.fromBufferAttribute(P, i0).applyMatrix4(mw); if (_a.distanceToSquared(ctr) > R2) continue; _b.fromBufferAttribute(P, i1).applyMatrix4(mw); if (_b.distanceToSquared(ctr) > R2) continue;
      _c.fromBufferAttribute(P, i2).applyMatrix4(mw); if (_c.distanceToSquared(ctr) > R2) continue; if (_a.y < fy && _b.y < fy && _c.y < fy) continue;
      out.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z); } };
  APT.group.updateMatrixWorld();
  if (c.box) return cutBox(c.box);
  if (c.disc) { const [u, v, y, r] = c.disc, N = 40, Y = (APT.fy || 0) + y, o = APT.group.localToWorld(new THREE.Vector3(u, Y, v));/* (2026-12-06, the owner: the bed's spot a little circle, not bits of the duvet) a flat disc in the flat's frame, its outline the circle */
    for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2; _b.set(u + Math.cos(a0) * r, Y, v + Math.sin(a0) * r); APT.group.localToWorld(_b); _c.set(u + Math.cos(a1) * r, Y, v + Math.sin(a1) * r); APT.group.localToWorld(_c); out.push(o.x, o.y, o.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return geo; }
  if (c.obj) { c.obj.updateMatrixWorld(true); c.obj.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return; const m = o.material; if (m && (m.blending === THREE.AdditiveBlending || m.map === undefined && false)) return;
      const P = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : P.count; for (let t = 0; t < n; t++) { _a.fromBufferAttribute(P, ix ? ix.getX(t) : t).applyMatrix4(o.matrixWorld); out.push(_a.x, _a.y, _a.z); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return geo; }/* (a thing of its own, not in the flat's meshes: the opening's glasses, the radio) */
  /* a thing that is a mesh of its own (the wall map, a screen, a frame): that mesh whole, nothing round it */
  const sz = c.size || 0.4, own = []; APT.group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.visible || !o.geometry || !o.geometry.attributes.position || o.userData.noPickLine) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r > sz * 1.3 + 0.1 || r < sz * 0.3) return; _v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); if (_v.distanceTo(ctr) < sz * 0.55 + 0.05) own.push(o); });
  if (own.length) { for (const o of own) { const P = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : P.count; for (let t = 0; t < n; t++) { _a.fromBufferAttribute(P, ix ? ix.getX(t) : t).applyMatrix4(o.matrixWorld); out.push(_a.x, _a.y, _a.z); } } }
  else APT.group.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position || o.userData.noPickLine) return; const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere;
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _im); _v.setFromMatrixPosition(_im).applyMatrix4(o.matrixWorld); if (_v.distanceToSquared(ctr) > R2) continue; _m.multiplyMatrices(o.matrixWorld, _im); take(g, _m); } return; }
    _v.copy(bs.center).applyMatrix4(o.matrixWorld); if (_v.distanceTo(ctr) > R + bs.radius * o.matrixWorld.getMaxScaleOnAxis()) return; take(g, o.matrixWorld); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return geo; }
/* (2026-12-05, the owner: the guitar cut short, the whole kit for the drums) a thing given its own room in the flat's frame, c.box: [u, v, half u,
   half v, y0, y1, turn] (a box, turned like homefurn.js at()) or [u, v, r, y0, y1] (a drum: round): every triangle wholly inside it, nothing else */
const _il = new THREE.Matrix4(), _l = new THREE.Vector3();
function inBox(B, p) { _l.copy(p).applyMatrix4(_il); const y = _l.y - (APT.fy || 0), r = B.length === 5; if (y < (r ? B[3] : B[4]) || y > (r ? B[4] : B[5])) return false;
  let du = _l.x - B[0], dv = _l.z - B[1]; if (r) return du * du + dv * dv <= B[2] * B[2];
  if (B[6]) { const co = Math.cos(B[6]), si = Math.sin(B[6]), x = du * co - dv * si; dv = du * si + dv * co; du = x; } return Math.abs(du) <= B[2] && Math.abs(dv) <= B[3]; }
function cutBox(B) { const r = B.length === 5, y0 = r ? B[3] : B[4], y1 = r ? B[4] : B[5], out = [], ctr = APT.group.localToWorld(new THREE.Vector3(B[0], (APT.fy || 0) + (y0 + y1) / 2, B[1])),
    Rb = Math.hypot(B[2], r ? B[2] : B[3], (y1 - y0) / 2); _il.copy(APT.group.matrixWorld).invert();
  const take = (geo, mw) => { const P = geo.attributes.position, ix = geo.index, n = ix ? ix.count : P.count; if (!P || !P.array.length) return;
    for (let t = 0; t + 2 < n; t += 3) { _a.fromBufferAttribute(P, ix ? ix.getX(t) : t).applyMatrix4(mw); if (!inBox(B, _a)) continue; _b.fromBufferAttribute(P, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(mw); if (!inBox(B, _b)) continue;
      _c.fromBufferAttribute(P, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(mw); if (!inBox(B, _c)) continue; out.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z); } };
  APT.group.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position || o.userData.noPickLine) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere;
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _im); _m.multiplyMatrices(o.matrixWorld, _im); _v.copy(bs.center).applyMatrix4(_m); if (_v.distanceTo(ctr) > Rb + bs.radius * _m.getMaxScaleOnAxis()) continue; take(g, _m); } return; }
    _v.copy(bs.center).applyMatrix4(o.matrixWorld); if (_v.distanceTo(ctr) > Rb + bs.radius * o.matrixWorld.getMaxScaleOnAxis()) return; take(g, o.matrixWorld); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return geo; }
function geoFor(c) { const key = c.obj ? c.k : c.k + ':' + c.p.map(x => x.toFixed(2)).join(','); if (PL.gk === key) return PL.geo; let g = PL.cache.get(key);
  if (!g) { g = cut(c); PL.cache.set(key, g); if (PL.cache.size > 24) { const [k0, g0] = PL.cache.entries().next().value; if (g0 !== PL.geo) g0.dispose(); PL.cache.delete(k0); } }
  PL.gk = key; PL.geo = g; mMesh.geometry = g; return g; }

/* flatact.js showPick: the chosen thing (or null), once a frame */
export function pickLine(c) { PL.c = c && c.w && c.p && APT.group ? c : null; }
/* onboard.js: the opening's glasses or radio, while X would pick it up (or null); it wins over the flat's own pick */
export function pickLineObj(o) { PL.obj = o && o.isObject3D ? o : null; }
export function dropPickLines() { for (const g of PL.cache.values()) g.dispose(); PL.cache.clear(); PL.gk = null; PL.geo = null; }/* (the flat changed: cut again) */

S.postDraw = () => { const now = performance.now(), dt = Math.min(0.1, (now - (PL.last || now)) / 1000); PL.last = now;
  if (PL.obj && !PL.obj.parent) PL.obj = null;/* (picked up and gone) */
  const B = document.body.classList, hide = !S.indoor || B.contains('tvfocus') || B.contains('menuon') || B.contains('pausemenu') || B.contains('homecine');
  const c = hide ? null : PL.obj ? (PL.objC && PL.objC.obj === PL.obj ? PL.objC : (PL.objC = { k: 'obj:' + PL.obj.uuid, obj: PL.obj })) : PL.c; if (c) { if (c.k !== PL.k) { PL.k = c.k; PL.a = 0; } PL.hold = c; }
  PL.a += ((c ? 1 : 0) - PL.a) * (1 - Math.exp(-dt * (c ? 9 : 14))); if (PL.a < 0.02 || !PL.hold) return;
  const geo = geoFor(PL.hold); if (!geo.attributes.position.count) return;
  renderer.getDrawingBufferSize(_sz); const k = Math.min(1, 1600 / Math.max(1, _sz.x)), w = Math.max(2, Math.round(_sz.x * k)), h = Math.max(2, Math.round(_sz.y * k));
  if (!PL.rt) PL.rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); else if (PL.rt.width !== w || PL.rt.height !== h) PL.rt.setSize(w, h);
  const prevRT = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(_cc), ca = renderer.getClearAlpha(), cl = camera.layers.mask;
  { const U = white.uniforms; U.tD.value = sceneDepth(); U.sz.value.set(w, h); U.nf.value.set(camera.near, camera.far); }
  renderer.setRenderTarget(PL.rt); renderer.setClearColor(0x000000, 1); renderer.clear(); camera.layers.mask = 0xffffffff; renderer.render(mScene, camera); camera.layers.mask = cl;
  const u = lineMat.uniforms; u.tM.value = PL.rt.texture; u.px.value.set(1 / w, 1 / h); u.uT.value = Math.floor(now / 125) * 0.37; u.uA.value = Math.min(1, PL.a) * 0.92; u.asp.value = w / h; { const md = compMat.uniforms.mode.value, dI = sceneDepth() && sceneDepth().image; u.lens.value = md > 34.5 && md < 35.5 ? 1 : 0; if (dI && dI.width) u.sp.value.set(1 / dI.width, 1 / dI.height); }/* (boiled: a new wobble eight times a second) */
  renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(qScene, qCam); renderer.autoClear = ac; renderer.setClearColor(cc, ca); renderer.setRenderTarget(prevRT); };
try { window.__mikoPickLine = PL; } catch (e) {}
