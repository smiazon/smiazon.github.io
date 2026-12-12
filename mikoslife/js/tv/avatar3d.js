// ============================================================================
//  The console's avatar: Miko as a 3D cartoon Iggy (a chibi Italian greyhound: big head, big shiny eyes, long thin legs, fawn with a cream
//  chest and muzzle), dressed as the 360's avatars were. Built from three.js primitives and lathes, toon shaded, drawn by its own small
//  transparent WebGL canvas (made on the first update, dropped by free()) at most 30 times a second, only while update is called.
//  Idle: she breathes, blinks, wags, flicks her ears and looks around; every 30 s a short dance (hop, spin, paw wave, butt wiggle, beg).
//  Wardrobe: Colours (coat, chest, eyes), Tops, Shoes, Glasses, Hats, Costumes (a full suit hides the top and the hat), and Picture (the
//  64×64 profile picture, from a few poses). Saved in localStorage 'miko.avatar' { v, o: outfit, pose, pic: 64×64 PNG data URL }.
//
//  API (for js/tvconsole.js):
//   import { createAvatar } from './tv/avatar3d.js';
//   const av = createAvatar({ w: 256, h: 320, yaw: 0.45, danceEvery: 30, onPic(cv) {}, onClose() {} });
//   av.canvas               the transparent WebGL canvas, w×h device pixels, aspect 4:5: drawImage it where she stands. She is centred, her
//                           feet at about 90% of its height, her ear tips at about 18%.
//   av.update(dt)           call it every frame she is on screen (the home or the editor), dt in seconds. Renders at most 30 fps; returns
//                           true when it drew a new frame. Nothing runs (no GL context, no timers) while it isn't called.
//   av.setSize(w, h)        her picture's size in device pixels (her box in the console's units × its scale). Cheap when unchanged.
//   av.dance()              a dance now (she also dances on her own every danceEvery seconds)
//   av.openEditor(host)     the editor takes over. host: the console's canvas (or a div over it) for clicks and drags, optional.
//                           While it's open, call update(dt) then drawEditor(...) every frame, and pass keys to editorKey.
//   av.closeEditor()        back to the home size; an unkept preview is dropped
//   av.editorKey(code)      a KeyboardEvent.code: arrows or WASD move, Enter or Space wear or take, C, Backspace or Escape back, Q and E turn her.
//                           Returns true if used, 'close' when she backs out of the editor (the editor has closed itself; onClose fires too).
//   av.editorPointer(type, x, y)  'down' | 'move' | 'up' in the console's logical units, only if the console feeds pointers itself (no host)
//   av.drawEditor(ctx, w, h, scale)  draws the whole editor into the console's 2D context, in its logical units (w×h: 384×216), scale = the
//                           context's device pixels per unit (the console's SC; read from the context when left out)
//   av.profilePic()         a 64×64 canvas: her head and shoulders (taken in Picture; a default one until then). onPic(cv) fires when it changes.
//   av.outfit               what she wears { coat, chest, eyes, top, shoes, glasses, hat, costume } (read only)
//   av.editing              true while the editor is open
//   av.free()               drops the GL context (when a game opens or the console turns off); the next update makes it again
//                           (the context comes back a frame or two later: update returns false until then). av.freeOk is true.
//   createAvatar({ locked: ['banana', ...] })  item ids shown with a padlock in the editor (previewed, not worn); av.unlock(id) frees one,
//                           av.locked is the live Set. Ids: banana, monkey, party (hat), stars (glasses), boots (shoes), hotdog.
// ============================================================================
import * as THREE from 'three';

const TAU = Math.PI * 2, PI = Math.PI, KEY = 'miko.avatar';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = k => (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

// ---------------------------------------------------------------- shared bits, made once
let GRAD = null; const MC = new Map();
function grad() { if (GRAD) return GRAD; GRAD = new THREE.DataTexture(new Uint8Array([120, 196, 255]), 3, 1, THREE.RedFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true; return GRAD; }
// a toon material (cached by colour and options)
function tm(c, o) { const k = c + (o ? JSON.stringify(o) : ''); let m = MC.get(k); if (!m) { m = new THREE.MeshToonMaterial(Object.assign({ color: c, gradientMap: grad() }, o)); MC.set(k, m); } return m; }
function bm(c) { const k = 'b' + c; let m = MC.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); MC.set(k, m); } return m; }
// stripes: rings along v (or along u, vert), soft-edged
function stripes(a, b, n, vert) { const o = document.createElement('canvas'), L = n * 16; o.width = vert ? L : 4; o.height = vert ? 4 : L; const g = o.getContext('2d');
  for (let i = 0; i < n * 2; i++) { g.fillStyle = i & 1 ? b : a; if (vert) g.fillRect(i * 8, 0, 8, 4); else g.fillRect(0, i * 8, 4, 8); }
  const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const SPH = new THREE.SphereGeometry(1, 20, 14), HALF = new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, PI / 2);
const CYL = (a, b, h, s = 12, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open);
// a lathe along z (the profile's y becomes z: +z is her front)
function lathe(pts, k = 1, seg = 20) { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * k, y)), seg); g.rotateX(PI / 2); return g; }
function mesh(par, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); if (par) par.add(m); return m; }
function grp(par, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); if (par) par.add(g); return g; }
// many small parts into one geometry (one draw): [geo, x, y, z, sx, sy, sz, rx, ry, rz] or [geo, Matrix4]
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function merge(list) { const P = [], N = []; let n = 0;
  for (const it of list) { const G = it[0].index ? it[0].toNonIndexed() : it[0].clone(); if (it[1] && it[1].isMatrix4) G.applyMatrix4(it[1]);
    else { const [, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0] = it; G.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz))); }
    P.push(G.attributes.position.array); N.push(G.attributes.normal.array); n += G.attributes.position.count; G.dispose(); }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; for (let i = 0; i < P.length; i++) { pos.set(P[i], o); nor.set(N[i], o); o += P[i].length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g; }
const tube = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6, false);
function outlineShape(pts, k) { const s = new THREE.Shape(), h = new THREE.Path(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); pts.slice().reverse().forEach(([x, y], i) => (i ? h.lineTo(x * k, y * k) : h.moveTo(x * k, y * k))); s.holes.push(h); return s; }
const flat = (shape, d = .012) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.center(); return g; };
const starPts = (r1, r2) => { const a = []; for (let i = 0; i < 10; i++) { const r = i & 1 ? r2 : r1, t = PI / 2 + i * PI / 5; a.push([Math.cos(t) * r, Math.sin(t) * r]); } return a; };
const heartPts = r => { const a = []; for (let i = 0; i < 28; i++) { const t = i / 28 * TAU, x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); a.push([x * r / 16, y * r / 16 + r * .1]); } return a; };

// ---------------------------------------------------------------- her colours, the wardrobe
const SW = { coat: ['#c8703a', '#d9a066', '#8a95a5', '#2f2b2d', '#f1ede6', '#6b4128'], chest: ['#f0d4b4', '#faf7f0', '#e6b98a', '#c9ced6', '#f3c4cf', '#3a3638'],
  eyes: ['#3b2414', '#15110f', '#b0701f', '#3d79c9', '#3f9a5b', '#7a4fc0'] };
const DEF = { coat: '#c8703a', chest: '#f0d4b4', eyes: '#3b2414', top: 'navy', shoes: 'none', glasses: 'none', hat: 'tuque', costume: 'none' };
const POSES = [['smile', 'Smile', '#5aa51c'], ['tilt', 'Tilt', '#3d8fd8'], ['wink', 'Wink', '#f08a24'], ['tongue', 'Tongue', '#e0558f'], ['wave', 'Wave', '#7a4fc0']];
// the torso's profile (radius, along her length; +z is her chest)
const TP = [[0, -.31], [.075, -.295], [.108, -.24], [.118, -.15], [.122, -.05], [.14, .06], [.16, .16], [.156, .245], [.125, .305], [.065, .338], [0, .345]];
const TORSO_Y = 1.15;

// each item: [id, name, build(R, put, g)]; put(parent, object) wears a part; flags: ears (hides her ears), tail (hides her tail)
const NONE = ['none', 'None', () => {}];
function suit(R, put, col, belly) { const m = tm(col); put(R.body, mesh(null, R.torsoGeo, m, 0, 0, 0, 1.1, TORSO_Y * 1.1, 1.06)); put(R.neck, mesh(null, CYL(.078, .098, .3), m, 0, .15, 0));
  if (belly) put(R.body, mesh(null, SPH, tm(belly), 0, -.07, .26, .11, .14, .09));
  R.legs.forEach((L, i) => { put(L.hip, mesh(null, CYL(.054, .047, .25, 10), m, 0, -.12, 0)); if (i > 1) put(L.hip, mesh(null, SPH, m, 0, -.05, -.005, .078, .12, .088)); }); }
function hood(R, put, col, open = 1.05) { const g = new THREE.SphereGeometry(.272, 22, 14, 0, TAU, 0, PI - open); g.rotateX(-PI / 2 + .25); return put(R.hc, mesh(null, g, tm(col, { side: THREE.DoubleSide }), 0, .01, -.015)); }
const ITEMS = {
  top: [NONE,
    ['navy', 'Sweater', (R, put) => { const m = tm('#1c274c'); put(R.body, mesh(null, R.sweaterGeo, m, 0, 0, 0, 1, TORSO_Y, 1)); R.legs.slice(0, 2).forEach(L => put(L.hip, mesh(null, CYL(.05, .046, .11, 10), m, 0, -.05, 0)));
      put(R.neck, mesh(null, new THREE.TorusGeometry(.088, .02, 8, 22), tm('#2fc4b2'), 0, .1, 0, 1, 1, 1, PI / 2)); }],
    ['collar', 'Collar', (R, put) => { put(R.neck, mesh(null, new THREE.TorusGeometry(.083, .018, 8, 22), tm('#2fc4b2'), 0, .1, 0, 1, 1, 1, PI / 2)); put(R.neck, mesh(null, SPH, tm('#f0c040'), 0, .07, .09, .022)); }],
    ['stripes', 'Stripes', (R, put) => { const t = stripes('#f4f1ea', '#22305e', 5); const m = new THREE.MeshToonMaterial({ map: t, gradientMap: grad() }); put(R.body, mesh(null, R.sweaterGeo, m, 0, 0, 0, 1, TORSO_Y, 1));
      R.legs.slice(0, 2).forEach(L => put(L.hip, mesh(null, CYL(.05, .046, .11, 10), tm('#22305e'), 0, -.05, 0))); }],
    ['hoodie', 'Hoodie', (R, put) => { const m = tm('#8d96a3'); put(R.body, mesh(null, R.sweaterGeo, m, 0, 0, 0, 1.03, TORSO_Y * 1.03, 1)); put(R.neck, mesh(null, SPH, m, 0, .2, -.08, .13, .09, .1));
      R.legs.slice(0, 2).forEach(L => put(L.hip, mesh(null, CYL(.052, .047, .14, 10), m, 0, -.06, 0))); put(R.body, mesh(null, CYL(.006, .006, .1, 5), tm('#f4f1ea'), .03, -.02, .33, 1, 1, 1, .3)); put(R.body, mesh(null, CYL(.006, .006, .1, 5), tm('#f4f1ea'), -.03, -.02, .33, 1, 1, 1, .3)); }],
    ['rain', 'Raincoat', (R, put) => { const m = tm('#f2c230'); put(R.body, mesh(null, R.torsoGeo, m, 0, 0, -.01, 1.07, TORSO_Y * 1.07, 1.03)); put(R.neck, mesh(null, CYL(.1, .12, .08, 14), m, 0, .05, 0));
      for (let i = 0; i < 3; i++) put(R.body, mesh(null, SPH, tm('#c07a12'), 0, .05 - i * .07, .29 - i * .02, .016)); }],
    ['bandana', 'Bandana', (R, put) => { const m = tm('#d8343c'); put(R.neck, mesh(null, new THREE.TorusGeometry(.083, .018, 8, 22), m, 0, .08, 0, 1, 1, 1, PI / 2)); put(R.neck, mesh(null, new THREE.ConeGeometry(.09, .13, 3), m, 0, .0, .1, 1, 1, .35, PI + .5, 0, 0)); }],
    ['tutu', 'Tutu', (R, put) => { put(R.body, mesh(null, CYL(.24, .13, .1, 24, true), tm('#f5a3c0', { side: THREE.DoubleSide }), 0, 0, -.08, 1, 1, 1, PI / 2)); put(R.body, mesh(null, CYL(.205, .13, .08, 24, true), tm('#ffd0e0', { side: THREE.DoubleSide }), 0, 0, -.04, 1, 1, 1, PI / 2)); }],
  ],
  shoes: [NONE,
    ['booties', 'Booties', (R, put) => R.legs.forEach(L => { put(L.paw, mesh(null, SPH, tm('#d8343c'), 0, .012, .018, .052, .048, .068)); put(L.paw, mesh(null, CYL(.038, .04, .028, 10), tm('#f4efe6'), 0, .055, 0)); })],
    ['sneakers', 'Sneakers', (R, put) => R.legs.forEach(L => { put(L.paw, mesh(null, SPH, tm('#f4f4f0'), 0, .014, .022, .054, .044, .075)); put(L.paw, mesh(null, SPH, tm('#e0453a'), 0, -.002, .022, .058, .016, .078)); })],
    ['boots', 'Rain boots', (R, put) => R.legs.forEach(L => { const m = tm('#f2c230'); put(L.paw, mesh(null, CYL(.045, .05, .12, 12), m, 0, .06, 0)); put(L.paw, mesh(null, SPH, m, 0, .012, .02, .052, .04, .07)); })],
    ['slippers', 'Slippers', (R, put) => R.legs.forEach(L => { put(L.paw, mesh(null, SPH, tm('#f5a3c0'), 0, .014, .02, .06, .05, .08)); put(L.paw, mesh(null, SPH, tm('#fff6f8'), 0, .055, .06, .028)); })],
  ],
  glasses: [NONE,
    ['round', 'Round', (R, put, g) => { const m = tm('#3a2a22'); for (const s of [-1, 1]) mesh(g, new THREE.TorusGeometry(.062, .009, 6, 24), m, s * .1, .025, .265); frame(g, m); }],
    ['square', 'Square', (R, put, g) => { const m = tm('#151518'); for (const s of [-1, 1]) mesh(g, new THREE.TorusGeometry(.075, .014, 6, 4), m, s * .1, .025, .265, 1, .85, 1, 0, 0, PI / 4); frame(g, m); }],
    ['stars', 'Stars', (R, put, g) => { const m = tm('#ff5ea8'), s5 = flat(outlineShape(starPts(.085, .04), .62)); for (const s of [-1, 1]) mesh(g, s5, m, s * .1, .03, .265); frame(g, m); }],
    ['hearts', 'Hearts', (R, put, g) => { const m = tm('#e0283c'), h = flat(outlineShape(heartPts(.07), .66)); for (const s of [-1, 1]) mesh(g, h, m, s * .1, .025, .265); frame(g, m); }],
    ['shades', 'Shades', (R, put, g) => { const m = new THREE.MeshPhongMaterial({ color: '#141418', specular: '#9aa4b8', shininess: 90 }); for (const s of [-1, 1]) mesh(g, SPH, m, s * .1, .02, .262, .074, .056, .016); frame(g, tm('#141418')); }],
    ['monocle', 'Monocle', (R, put, g) => { const m = tm('#d4a73a'); mesh(g, new THREE.TorusGeometry(.064, .009, 6, 24), m, .1, .025, .265); mesh(g, tube([[.16, .0, .26], [.2, -.1, .2], [.18, -.22, .08]], .004, 12), m); }],
  ],
  hat: [NONE,
    ['tuque', 'Tuque', (R, put, g) => { mesh(g, HALF, tm('#d8343c'), 0, .06, -.02, .215, .2, .215, -.15); mesh(g, new THREE.TorusGeometry(.205, .034, 8, 26), tm('#f4efe6'), 0, .075, -.01, 1, 1, 1, PI / 2 - .15); mesh(g, SPH, tm('#f4efe6'), 0, .28, -.06, .055); }],
    ['party', 'Party hat', (R, put, g) => { const t = stripes('#43b8e8', '#f2c230', 4, true); mesh(g, new THREE.ConeGeometry(.09, .26, 18), new THREE.MeshToonMaterial({ map: t, gradientMap: grad() }), .05, .32, -.01, 1, 1, 1, 0, 0, -.25); mesh(g, SPH, tm('#ff5ea8'), .085, .45, -.01, .035); }],
    ['crown', 'Crown', (R, put, g) => { const L = [[CYL(.12, .11, .06, 14, true), 0, 0, 0]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; L.push([new THREE.ConeGeometry(.026, .07, 6), Math.sin(a) * .115, .06, Math.cos(a) * .115]); }
      mesh(g, merge(L), tm('#f0c040', { side: THREE.DoubleSide }), 0, .21, -.02, 1, 1, 1, -.12); mesh(g, SPH, tm('#d8343c'), 0, .21, .1, .022); }],
    ['tophat', 'Top hat', (R, put, g) => { const m = tm('#202022'); mesh(g, CYL(.1, .1, .2, 18), m, 0, .3, -.03, 1, 1, 1, -.12); mesh(g, CYL(.17, .17, .014, 22), m, 0, .2, -.02, 1, 1, 1, -.12); mesh(g, CYL(.103, .103, .035, 18), tm('#b8262e'), 0, .23, -.02, 1, 1, 1, -.12); }],
    ['cap', 'Cap', (R, put, g) => { const m = tm('#2f6fd0'); mesh(g, HALF, m, 0, .08, -.01, .222, .15, .222, -.1); mesh(g, SPH, m, 0, .1, .2, .12, .012, .13, -.15); mesh(g, SPH, tm('#f4f1ea'), 0, .23, -.03, .022); }],
    ['flower', 'Flower', (R, put, g) => { const L = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; L.push([SPH, Math.cos(a) * .045, Math.sin(a) * .045, 0, .045, .03, .014]); }
      mesh(g, merge(L), tm('#ff8fb8'), -.17, .17, .07, 1, 1, 1, 0, -.9, .3); mesh(g, SPH, tm('#f2c230'), -.178, .17, .08, .025, .025, .02, 0, -.9, 0); }],
    ['beret', 'Beret', (R, put, g) => { mesh(g, SPH, tm('#8a2433'), .03, .2, -.02, .21, .065, .21, -.1, 0, .25); mesh(g, CYL(.008, .008, .03, 6), tm('#8a2433'), .07, .27, -.02, 1, 1, 1, 0, 0, .25); }],
    ['chef', 'Chef hat', (R, put, g) => { const m = tm('#f8f8f4'); mesh(g, CYL(.13, .12, .12, 18), m, 0, .22, -.02, 1, 1, 1, -.1); mesh(g, SPH, m, 0, .33, -.035, .17, .1, .17, -.1); }],
    ['bow', 'Bow', (R, put, g) => { const m = tm('#ff5ea8'); for (const s of [-1, 1]) mesh(g, new THREE.ConeGeometry(.07, .13, 4), m, .06 + s * .065, .2, .02, 1, 1, .45, 0, 0, s * PI / 2); mesh(g, SPH, m, .06, .2, .02, .032); }],
  ],
  costume: [NONE,
    ['monkey', 'Monkey', (R, put, g) => { const c = '#7b4b2a', b = '#e8c9a0'; suit(R, put, c, b); hood(R, put, c); for (const s of [-1, 1]) { put(R.hc, mesh(null, CYL(.068, .068, .025, 16), tm(c), s * .27, .03, -.02, 1, 1, 1, 0, 0, PI / 2)); put(R.hc, mesh(null, CYL(.046, .046, .027, 14), tm(b), s * .272, .03, -.02, 1, 1, 1, 0, 0, PI / 2)); }
      const P = []; for (let i = 0; i <= 16; i++) { const k = i / 16, a = k * 7; P.push([0, k * .26 + (k > .6 ? Math.sin(a) * .06 * (k - .6) * 2.5 : 0), -k * .22 - (k > .6 ? Math.cos(a) * .06 * (k - .6) * 2.5 : 0)]); } put(R.tail, mesh(null, tube(P, .022, 32), tm(c))); }, { ears: 1, tail: 1 }],
    ['bee', 'Bee', (R, put) => { const t = stripes('#f2c230', '#1c1a1a', 3); put(R.body, mesh(null, R.torsoGeo, new THREE.MeshToonMaterial({ map: t, gradientMap: grad() }), 0, 0, 0, 1.1, TORSO_Y * 1.1, 1.06));
      const k = tm('#1c1a1a'); put(R.neck, mesh(null, CYL(.078, .098, .3), k, 0, .15, 0)); R.legs.forEach(L => put(L.hip, mesh(null, CYL(.054, .047, .25, 10), k, 0, -.12, 0))); hood(R, put, '#1c1a1a');
      for (const s of [-1, 1]) { put(R.hc, mesh(null, CYL(.006, .006, .17, 5), k, s * .075, .31, .02, 1, 1, 1, 0, 0, -s * .35)); put(R.hc, mesh(null, SPH, tm('#f2c230'), s * .105, .39, .02, .026));
        put(R.body, mesh(null, SPH, new THREE.MeshToonMaterial({ color: '#eef6ff', gradientMap: grad(), transparent: true, opacity: .7 }), s * .15, .22, -.04, .17, .015, .09, 0, s * -.5, s * .55)); }
      put(R.tail, mesh(null, new THREE.ConeGeometry(.035, .09, 8), k, 0, 0, -.03, 1, 1, 1, -PI / 2)); }, { ears: 1, tail: 1 }],
    ['dino', 'Dinosaur', (R, put) => { const c = '#5fb04a'; suit(R, put, c, '#e8e08a'); hood(R, put, c); const sp = new THREE.ConeGeometry(.04, .09, 6), L = [];
      for (const [z, y] of [[.22, .225], [.12, .225], [.02, .2], [-.08, .185], [-.18, .17], [-.26, .14]]) L.push([sp, 0, y + .03, z, 1, 1, .6, z * -.6]); put(R.body, mesh(null, merge(L), tm('#f08a3c')));
      put(R.hc, mesh(null, merge([[sp, 0, .3, .04, 1, 1, .6, .15], [sp, 0, .285, -.08, 1, 1, .6, -.3], [sp, 0, .24, -.19, 1, 1, .6, -.7]]), tm('#f08a3c')));
      put(R.tail, mesh(null, new THREE.ConeGeometry(.075, .42, 12), tm(c), 0, -.06, -.17, 1, 1, 1, -PI / 2 - .35)); }, { ears: 1, tail: 1 }],
    ['banana', 'Banana', (R, put) => { const c = '#f5d63d'; suit(R, put, c); hood(R, put, c); put(R.hc, mesh(null, CYL(.02, .032, .07, 8), tm('#6b4a22'), 0, .3, -.06, 1, 1, 1, -.2));
      for (const a of [-2.2, 0, 2.2]) put(R.neck, mesh(null, SPH, tm(c), Math.sin(a) * .12, .2, Math.cos(a) * .12, .075, .2, .025, Math.cos(a) * .5, a, -Math.sin(a) * .5)); }, { ears: 1 }],
    ['astro', 'Astronaut', (R, put) => { const c = '#eeeff2'; suit(R, put, c); put(R.hc, mesh(null, SPH, new THREE.MeshPhongMaterial({ color: '#cfe6ff', specular: '#ffffff', shininess: 120, transparent: true, opacity: .26, depthWrite: false }), 0, .0, .02, .34));
      put(R.hc, mesh(null, new THREE.TorusGeometry(.2, .035, 8, 26), tm('#9aa3ad'), 0, -.23, 0, 1, 1, 1, PI / 2 + .25)); put(R.body, mesh(null, new THREE.BoxGeometry(.22, .14, .24), tm(c), 0, .26, -.06));
      put(R.body, mesh(null, new THREE.BoxGeometry(.04, .025, .03), tm('#d8343c'), .06, .34, -.02)); put(R.body, mesh(null, new THREE.BoxGeometry(.04, .025, .03), tm('#3d79c9'), -.01, .34, -.02)); }, { ears: 1 }],
    ['hotdog', 'Hot dog', (R, put) => { const bun = new THREE.CapsuleGeometry(.1, .44, 6, 14); bun.rotateX(PI / 2); for (const s of [-1, 1]) put(R.body, mesh(null, bun, tm('#d99a52'), s * .165, -.02, -.01));
      const zz = (x0, c) => { const P = []; for (let i = 0; i <= 10; i++) P.push([x0 + (i & 1 ? .06 : -.06), .205 - Math.abs(i - 5) * .006, .26 - i * .052]); put(R.body, mesh(null, tube(P, .016, 40), tm(c))); }; zz(0, '#f4c430'); }],
    ['pumpkin', 'Pumpkin', (R, put) => { const t = stripes('#f08a24', '#d26a12', 8, true); put(R.body, mesh(null, SPH, new THREE.MeshToonMaterial({ map: t, gradientMap: grad() }), 0, .01, 0, .3, .27, .37));
      put(R.hc, mesh(null, CYL(.024, .034, .09, 8), tm('#5a6b2a'), 0, .26, -.02, 1, 1, 1, .1)); put(R.hc, mesh(null, SPH, tm('#5fb04a'), .06, .26, -.02, .07, .01, .04, 0, 0, -.3)); }],
    ['lion', 'Lion', (R, put) => { const c = '#e3aa4e'; suit(R, put, c, '#f4dca8'); const L = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; L.push([SPH, Math.cos(a) * .23, Math.sin(a) * .22 + .01, -.03, .085]); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; L.push([SPH, Math.cos(a) * .16, Math.sin(a) * .16 + .05, -.12, .09]); }
      put(R.hc, mesh(null, merge(L), tm('#b8601f'))); for (const s of [-1, 1]) put(R.hc, mesh(null, SPH, tm(c), s * .14, .21, .04, .05, .05, .025)); put(R.tail, mesh(null, SPH, tm('#b8601f'), 0, .25, -.13, .05)); }, { ears: 1 }],
    ['shark', 'Shark', (R, put) => { const c = '#8296ab'; suit(R, put, c, '#eef1f4'); hood(R, put, c, 1.1); const fin = new THREE.ConeGeometry(.1, .22, 3); fin.scale(.35, 1, 1);
      put(R.hc, mesh(null, fin, tm(c), 0, .3, -.06, 1, 1, 1, -.3)); put(R.body, mesh(null, fin, tm(c), 0, .26, -.02, 1, 1, 1, -.3));
      const d = new THREE.Vector3(0, -.247, .969), u = new THREE.Vector3(0, .969, .247), v = new THREE.Vector3(1, 0, 0), tooth = new THREE.ConeGeometry(.018, .045, 5), L = [], r = .272, o = 1.1;
      for (let i = 0; i < 9; i++) { const a = -1.35 + i / 8 * 2.7, rad = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)), p = d.clone().multiplyScalar(Math.cos(o) * r).addScaledVector(rad, Math.sin(o) * r * .97);
        L.push([tooth, new THREE.Matrix4().compose(p.add(new THREE.Vector3(0, .01, -.015)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), rad.clone().negate()), new THREE.Vector3(1, 1, 1))]); }
      put(R.hc, mesh(null, merge(L), tm('#ffffff'))); }, { ears: 1 }],
    ['frog', 'Frog', (R, put) => { const c = '#6cc04a'; suit(R, put, c, '#d8ef9a'); hood(R, put, c); for (const s of [-1, 1]) { put(R.hc, mesh(null, SPH, tm(c), s * .1, .25, .04, .075)); put(R.hc, mesh(null, SPH, tm('#ffffff'), s * .1, .27, .085, .055, .055, .04)); put(R.hc, mesh(null, SPH, tm('#151213'), s * .1, .275, .122, .028, .03, .012)); } }, { ears: 1 }],
    ['unicorn', 'Unicorn', (R, put) => { const c = '#f6f2fa'; suit(R, put, c, '#ffe0f0'); hood(R, put, c); put(R.hc, mesh(null, new THREE.ConeGeometry(.04, .2, 12), tm('#f0c040'), 0, .31, .1, 1, 1, 1, .4));
      for (const s of [-1, 1]) put(R.hc, mesh(null, new THREE.ConeGeometry(.045, .09, 8), tm(c), s * .13, .27, -.05, 1, 1, .5, 0, 0, -s * .3));
      ['#ff6b8b', '#ffb347', '#f5e050', '#7bd88f', '#6fb7ff', '#b07cff'].forEach((col, i) => { const a = .5 + i * .32; put(R.hc, mesh(null, SPH, tm(col), 0, Math.cos(a) * .285, -Math.sin(a) * .285, .045, .055, .045)); }); }, { ears: 1 }],
  ],
};
// glasses' bridge and arms
function frame(g, m) { mesh(g, CYL(.007, .007, .07, 6), m, 0, .035, .272, 1, 1, 1, 0, 0, PI / 2); for (const s of [-1, 1]) mesh(g, CYL(.006, .006, .19, 6), m, s * .175, .035, .17, 1, 1, 1, PI / 2, 0, 0).rotation.y = -s * .22; }
const SLOTS = ['top', 'shoes', 'glasses', 'hat', 'costume'];
const CATS = [{ id: 'colours', name: 'Colours' }, { id: 'top', name: 'Tops' }, { id: 'shoes', name: 'Shoes' }, { id: 'glasses', name: 'Glasses' }, { id: 'hat', name: 'Hats' }, { id: 'costume', name: 'Costumes' }, { id: 'pic', name: 'Picture' }];
const COLS = []; for (const g of ['coat', 'chest', 'eyes']) for (const c of SW[g]) COLS.push({ g, c });
const catItems = c => (c.id === 'colours' ? COLS : c.id === 'pic' ? POSES : ITEMS[c.id]);
const findItem = (slot, id) => ITEMS[slot].find(it => it[0] === id);

// ---------------------------------------------------------------- the dog
function buildDog() {
  const own = c => new THREE.MeshToonMaterial({ color: c, gradientMap: grad() });/* (her three own colours, apart from the wardrobe's cache) */
  const R = { coatM: own('#c8703a'), chestM: own('#f0d4b4'), eyeM: own('#3b2414') }; const scene = R.scene = new THREE.Scene(), root = R.root = grp(scene), body = R.body = grp(root, 0, .56, 0);
  R.torsoGeo = lathe(TP); R.sweaterGeo = lathe(TP.filter(p => p[1] >= -.16).map(([r, y]) => [r * 1.075, y + (r ? 0 : .012)]));
  R.torso = mesh(body, R.torsoGeo, R.coatM, 0, 0, 0, 1, TORSO_Y, 1); R.chestP = mesh(body, SPH, R.chestM, 0, -.06, .265, .1, .125, .075);
  const neck = R.neck = grp(body, 0, .08, .24); neck.rotation.x = .55; mesh(neck, CYL(.065, .085, .32), R.coatM, 0, .16, 0); R.throat = mesh(neck, SPH, R.chestM, 0, .1, .05, .055, .12, .04);
  const head = R.head = grp(body, 0, .36, .4), hc = R.hc = grp(head, 0, .16, .02);
  mesh(hc, SPH, R.coatM, 0, 0, 0, .24, .22, .23); mesh(hc, CYL(.064, .105, .2, 16), R.chestM, 0, -.075, .2, 1, 1, 1, PI / 2); mesh(hc, SPH, R.chestM, 0, -.075, .3, .066, .06, .05);
  mesh(hc, SPH, bm('#1a1214'), 0, -.04, .338, .038, .03, .028); mesh(hc, SPH, R.chestM, 0, .075, .2, .036, .1, .025, -.35);
  mesh(hc, new THREE.TorusGeometry(.024, .006, 6, 12, PI), bm('#3a2420'), 0, -.098, .345, 1, 1, 1, 0, 0, PI);
  R.tongue = mesh(hc, SPH, tm('#ef6f8a'), 0, -.122, .33, .03, .012, .045, .35); R.tongue.visible = false;
  R.eyes = [-1, 1].map(s => { const e = grp(hc, s * .1, .02, .19); e.rotation.y = s * .38; mesh(e, SPH, R.eyeM, 0, 0, .0, .07, .08, .045); mesh(e, SPH, bm('#0c0a0a'), 0, -.004, .03, .042, .052, .02);
    mesh(e, SPH, bm('#ffffff'), -.016, .028, .046, .018); mesh(e, SPH, bm('#ffffff'), .02, -.022, .045, .008); return e; });
  R.ears = [-1, 1].map(s => { const p = grp(hc, s * .16, .12, -.03), m = mesh(p, new THREE.ConeGeometry(.07, .2, 12), R.coatM, 0, .1, 0, 1, 1, .35); mesh(m, new THREE.ConeGeometry(.045, .14, 10), tm('#e89a9a'), 0, -.02, .25, 1, 1, .5); p.userData.s = s; return p; });
  R.legs = [[-.075, .2], [.075, .2], [-.08, -.2], [.08, -.2]].map(([x, z], i) => { const hip = grp(body, x, -.04, z); mesh(hip, CYL(.036, .03, .24, 9), R.coatM, 0, -.12, 0); if (i > 1) mesh(hip, SPH, R.coatM, 0, -.04, -.005, .068, .11, .08);
    const knee = grp(hip, 0, -.24, 0); mesh(knee, CYL(.03, .025, .25, 9), R.coatM, 0, -.125, 0); const paw = grp(knee, 0, -.25, 0); mesh(paw, SPH, R.chestM, 0, .006, .02, .042, .03, .055); return { hip, knee, paw }; });
  R.tail = grp(body, 0, .04, -.3); R.tailMesh = mesh(R.tail, tube([[0, 0, 0], [0, .05, -.1], [0, .14, -.16], [0, .25, -.13]], .02, 20), R.coatM);
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; { const g = sc.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(20,30,24,.42)'); gr.addColorStop(1, 'rgba(20,30,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  R.shadow = mesh(scene, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }), 0, .002, 0, .7, .9, 1, -PI / 2);
  scene.add(new THREE.AmbientLight(0xffffff, 1.35)); const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(-1.2, 2.4, 2.2); scene.add(sun); const rim = new THREE.DirectionalLight(0xfff2dd, .9); rim.position.set(2, 1, -2); scene.add(rim);
  return R; }

// ---------------------------------------------------------------- the avatar
export function createAvatar(opts = {}) {
  let W = opts.w || 256, H = opts.h || 320, homeW = W, homeH = H; const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* none yet */ }
  const locked = new Set(Array.isArray(opts.locked) ? opts.locked : []), isLocked = (cat, it) => cat.id !== 'colours' && cat.id !== 'pic' && locked.has(it[0]);
  const outfit = Object.assign({}, DEF, saved.o && typeof saved.o === 'object' ? saved.o : {}); for (const s of SLOTS) if (!findItem(s, outfit[s]) || locked.has(outfit[s])) outfit[s] = DEF[s];
  for (const g of ['coat', 'chest', 'eyes']) if (!/^#[0-9a-f]{6}$/i.test(outfit[g])) outfit[g] = DEF[g];
  let pose0 = POSES.some(p => p[0] === saved.pose) ? saved.pose : 'smile';
  const R = buildDog(), cam = new THREE.PerspectiveCamera(30, W / H, .1, 20); let GL = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, o: outfit, pose: pose0, pic: picTaken ? pic.toDataURL('image/png') : undefined })); } catch (e) { /* private window */ } };

  // ---- wearing things: each item built once, its parts put on and taken off
  const built = {}, worn = {}, look = Object.assign({}, outfit);
  function parts(slot, id) { const k = slot + ':' + id; if (built[k]) return built[k]; const it = findItem(slot, id), P = [], put = (par, o) => { P.push([par, o]); return o; };
    let g = null; if (slot === 'glasses' || slot === 'hat') { g = new THREE.Group(); P.push([R.hc, g]); } it[2](R, put, g); P.f = it[3] || {}; return built[k] = P; }
  function wear(o) { const cos = o.costume !== 'none';
    for (const s of SLOTS) { const id = (cos && (s === 'top' || s === 'hat')) ? 'none' : o[s]; if (worn[s] === id) continue; if (worn[s]) for (const [p, m] of parts(s, worn[s])) p.remove(m); for (const [p, m] of parts(s, id)) p.add(m); worn[s] = id; }
    const f = parts('costume', worn.costume).f; for (const e of R.ears) e.visible = !f.ears; R.tailMesh.visible = !f.tail; R.throat.visible = R.chestP.visible = worn.costume === 'none' && (worn.top === 'none' || worn.top === 'collar' || worn.top === 'bandana' || worn.top === 'tutu');
    R.coatM.color.set(o.coat); R.chestM.color.set(o.chest); R.eyeM.color.set(o.eyes); }
  wear(look);

  // ---- the GL side
  // free() loses the context on purpose (its memory goes at once); the next gl() asks it back and waits for it (null until then)
  let LX = null, lost = false, lostEv = false, restoring = 0; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lostEv = true; });/* (so it can come back) */
  canvas.addEventListener('webglcontextrestored', () => { lost = lostEv = false; restoring = 0; dirty = true; });
  function gl() { if (GL) return GL; if (lost) { const now = performance.now(); if (lostEv && LX && now > restoring) { restoring = now + 1000; try { LX.restoreContext(); } catch (e) { /* asked again in a second */ } } return null; }/* (only once the loss has landed; again if it didn't take) */ const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    r.setPixelRatio(1); r.setSize(W, H, false); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setClearColor(0x000000, 0); return GL = r; }
  function setSize(w, h) { w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (!E.open) { homeW = w; homeH = h; } if (w === W && h === H) return; W = w; H = h; if (GL) GL.setSize(W, H, false); else { canvas.width = W; canvas.height = H; } dirty = true; }
  const _t = new THREE.Vector3();
  // framings: the whole of her, her head and shoulders, her feet
  function frameCam(kind, aspect, yaw) { R.root.rotation.y = yaw; cam.aspect = aspect; cam.fov = 30; cam.updateProjectionMatrix();
    if (kind === 'head') { R.root.updateMatrixWorld(true); R.hc.getWorldPosition(_t); _t.y -= .05; const d = 1.45; cam.position.set(_t.x + .18, _t.y + .1, _t.z + d); cam.lookAt(_t); }
    else if (kind === 'feet') { cam.position.set(.5, .55, 1.7); cam.lookAt(0, .1, 0); }
    else { const ty = .74, d = 1.0 / Math.tan(15 * PI / 180) / Math.min(1, aspect / .8); cam.position.set(0, ty + .25, d); cam.lookAt(0, ty - .02, 0); } }
  // a small render into the canvas's corner, copied out (the canvas is at least s×s)
  function snapInto(ctx, s, dx, dy, dw, dh) { const r = gl(); r.setViewport(0, 0, s, s); r.setScissor(0, 0, s, s); r.setScissorTest(true); r.render(R.scene, cam); r.setScissorTest(false); r.setViewport(0, 0, W, H);
    ctx.drawImage(canvas, 0, H - s, s, s, dx, dy, dw, dh); }

  // ---- her moves: state advanced by dt, the pose set only when a frame is drawn
  let t = 0, acc = 0, dirty = true, danceClock = 0, blinkT = 2, blinkK = 0, lookT = 1, ly = 0, lp = 0, tly = 0, tlp = 0, flickT = 3, flickS = 0, flickK = 0, userYaw = 0, spin = 0;
  const DM = ['hop', 'spin', 'wave', 'wiggle', 'beg'], D = { on: false, t: 0, list: [0, 0, 0], n: 3 }, MOVE = 1.35, every = opts.danceEvery || 30;
  let preview = null;/* (a pose shown in the editor's Picture row) */
  function dance(n = 3, first = -1) { D.on = true; D.t = 0; D.n = n; for (let i = 0; i < n; i++) { let m; do m = (Math.random() * DM.length) | 0; while (i && m === D.list[i - 1]); D.list[i] = m; } if (first >= 0) D.list[0] = first; danceClock = 0; }
  function step(dt) { t += dt; acc += dt; danceClock += dt; if (!D.on && danceClock >= every) dance();
    if (D.on) { D.t += dt; if (D.t >= D.n * MOVE) { D.on = false; danceClock = 0; } }
    blinkT -= dt; if (blinkT <= 0) { blinkK = .16; blinkT = 1.8 + Math.random() * 3.5; } if (blinkK > 0) blinkK -= dt;
    lookT -= dt; if (lookT <= 0) { lookT = 1.4 + Math.random() * 2.6; const k = Math.random(); tly = k < .35 ? 0 : (Math.random() - .5) * 1.1; tlp = (Math.random() - .5) * .35; }
    flickT -= dt; if (flickT <= 0) { flickT = 2.5 + Math.random() * 5; flickS = Math.random() < .5 ? 0 : 1; flickK = .3; } if (flickK > 0) flickK -= dt;
    spin *= Math.pow(.02, dt); userYaw += spin * dt; }
  function setPose(rdt, neutral, pz) { const B = R.body, k = Math.min(1, rdt * 5);
    let rootY = 0, yawAdd = 0, bx = 0, by = 0, bz = 0, bodyY = 0, wagA = .35, wagF = 6.5, earUp = 0, tilt = 0, hp = 0, tongue = false, squint = 0;
    for (let i = 0; i < 4; i++) { const L = R.legs[i]; L.hip.rotation.set(i > 1 ? .28 : 0, 0, 0); L.knee.rotation.set(i > 1 ? -.5 : 0, 0, 0); }
    if (!neutral) { ly += (tly - ly) * k; lp += (tlp - lp) * k; bodyY = Math.sin(t * 2.4) * .004; R.torso.scale.y = TORSO_Y * (1 + Math.sin(t * 2.4) * .014);
      if (D.on) { const i = Math.min(D.n - 1, (D.t / MOVE) | 0), u = (D.t - i * MOVE) / MOVE, e = Math.min(1, u * 5, (1 - u) * 5), m = DM[D.list[i]]; tongue = true; squint = .35; wagA = .7; wagF = 14;
        if (m === 'hop') { const h = Math.abs(Math.sin(u * TAU)) * .2 * e; rootY += h; for (let j = 0; j < 4; j++) R.legs[j].hip.rotation.x += j < 2 ? -h * 2.4 : h * 2.2; earUp += h * 5; }
        else if (m === 'spin') { yawAdd = ease(u) * TAU; rootY += Math.sin(u * PI) * .1; earUp += Math.sin(u * PI) * .8; }
        else if (m === 'wave') { const L = R.legs[1]; L.hip.rotation.x = -2.1 * e; L.knee.rotation.x = (.7 + Math.sin(t * 13) * .55) * e; tilt = .28 * e; bz = -.07 * e; bx = -.1 * e; }
        else if (m === 'wiggle') { bx = .26 * e; by = Math.sin(u * TAU * 4) * .3 * e; bodyY -= .05 * e; for (let j = 0; j < 2; j++) { R.legs[j].hip.rotation.x = -.55 * e; R.legs[j].knee.rotation.x = .3 * e; } wagA = 1; wagF = 20; hp = -.2 * e; }
        else { bx = -.75 * e; bodyY += .13 * e; for (let j = 0; j < 2; j++) { R.legs[j].hip.rotation.x = -1.1 * e; R.legs[j].knee.rotation.x = (1.5 + Math.sin(t * 11 + j * 2) * .3) * e; } for (let j = 2; j < 4; j++) R.legs[j].hip.rotation.x += .75 * e; hp = .55 * e; } } }
    else { ly = lp = 0; R.torso.scale.y = TORSO_Y; }
    // a picture's pose
    if (pz === 'tilt') tilt = .32; else if (pz === 'tongue') { tongue = true; squint = .45; } else if (pz === 'wave') { const L = R.legs[1]; L.hip.rotation.x = -2.35; L.knee.rotation.x = .9 + (neutral ? 0 : Math.sin(t * 13) * .4); tilt = .18; }
    R.root.position.y = rootY; B.position.y = .56 + bodyY; B.rotation.set(bx, by, bz);
    R.head.rotation.set(neutral ? .05 : lp - bx * .7 + hp, neutral ? 0 : ly * (D.on ? .3 : 1), tilt);
    R.tail.rotation.set(.1, Math.sin(t * wagF) * wagA, 0); R.tongue.visible = tongue;
    for (const p of R.ears) { const s = p.userData.s, f = !neutral && flickK > 0 && (s > 0) === !!flickS ? Math.sin(flickK / .3 * PI) * .5 : 0; p.rotation.set(-.45 - earUp * .3, 0, -s * (1.3 - earUp * .25 - f)); }
    const bl = !neutral && blinkK > 0 ? .12 : 1; R.eyes[0].scale.y = pz === 'wink' ? .12 : bl * (1 - squint); R.eyes[1].scale.y = bl * (1 - squint);
    R.shadow.scale.set(.75 - rootY, .95 - rootY, 1); }

  // ---- the profile picture: 64×64, her head and shoulders on the pose's colour
  const pic = document.createElement('canvas'); pic.width = pic.height = 64; let picTaken = false, picPending = false;
  if (saved.pic && typeof saved.pic === 'string' && saved.pic.startsWith('data:image/')) { picPending = true; const im = new Image(); im.onload = () => { pic.getContext('2d').drawImage(im, 0, 0, 64, 64); picTaken = true; picPending = false; if (opts.onPic) opts.onPic(pic); }; im.onerror = () => { picPending = false; }; im.src = saved.pic; }
  function snapPic(pz, ctx = pic.getContext('2d'), sz = 64) { if (!gl()) return false; const s = 128, big = W < s || H < s, w0 = W, h0 = H; if (big) { W = Math.max(W, s); H = Math.max(H, s); GL.setSize(W, H, false); }
    const P = POSES.find(p => p[0] === pz) || POSES[0], g = ctx.createLinearGradient(0, 0, 0, sz); g.addColorStop(0, P[2]); g.addColorStop(1, shade(P[2], .55)); ctx.fillStyle = g; ctx.fillRect(0, 0, sz, sz);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(sz * .5, sz * .42, sz * .42, 0, TAU); ctx.fill();
    R.shadow.visible = false; setPose(0, true, pz); frameCam('head', 1, .3); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; snapInto(ctx, s, 0, 0, sz, sz); R.shadow.visible = true;
    if (big) { W = w0; H = h0; GL.setSize(W, H, false); } dirty = true; return true; }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`; }
  function takePic(pz) { if (!snapPic(pz)) return; pose0 = pz; picTaken = true; save(); if (opts.onPic) opts.onPic(pic); }
  function profilePic() { if (!picTaken && !picPending && !pic.autoDone) pic.autoDone = snapPic(pose0); return pic; }

  // ---- the editor
  const E = { open: false, cat: 0, focus: 'cat', idx: CATS.map(() => 0), scroll: CATS.map(() => 0), host: null, sc: 2, k: 1, w: 384, h: 216, drag: false, dx: 0, grads: null, gctx: null };
  const TH = new Map(), TQ = [];/* (item thumbnails, made a few a frame while the editor shows their row) */
  function thumb(cat, it) { const key = cat.id + ':' + it[0]; let o = TH.get(key); if (!o) { o = document.createElement('canvas'); o.width = o.height = 96; o.ready = false; TH.set(key, o); } if (!o.ready && !o.queued) { o.queued = true; TQ.push([cat, it, o]); } return o.ready ? o : null; }
  const TMP = {};
  function makeThumb(cat, it, o) { if (!gl()) { o.queued = false; return; } const g = o.getContext('2d'); g.clearRect(0, 0, 96, 96); o.queued = false;
    Object.assign(TMP, look, { top: 'none', shoes: 'none', glasses: 'none', hat: 'none', costume: 'none' }); let pz = null; if (cat.id === 'pic') pz = it[0]; else TMP[cat.id] = it[0]; wear(TMP);
    if (pz) { snapPic(pz, g, 96); } else { setPose(0, true, null); R.shadow.visible = cat.id === 'shoes' || cat.id === 'top' || cat.id === 'costume'; frameCam(cat.id === 'shoes' ? 'feet' : cat.id === 'glasses' || cat.id === 'hat' ? 'head' : 'full', 1, cat.id === 'shoes' ? .9 : cat.id === 'glasses' ? .25 : .3);
      if (cat.id === 'hat') { cam.position.y += .12; _t.y += .1; cam.position.z += .25; cam.lookAt(_t); } else if (cat.id === 'shoes') { cam.position.set(.42, .3, 1.15); cam.lookAt(0, .08, 0); }
      if (cat.id === 'top') { cam.position.set(0, .78, 2.7); cam.lookAt(0, .66, 0); } else if (cat.id === 'costume') { cam.position.set(0, .86, 3.05); cam.lookAt(0, .72, 0); } g.imageSmoothingEnabled = true; snapInto(g, Math.min(96, W, H), 0, 0, 96, 96); R.shadow.visible = true; }
    o.ready = true; wear(look); }
  const thumbsStale = () => { for (const o of TH.values()) o.ready = false; };
  function openEditor(host) { if (E.open) return; E.open = true; E.focus = 'cat'; E.host = host || null; Object.assign(look, outfit); preview = null; thumbsStale();
    if (E.host) { E.on = ev => pointerEv(ev); for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) E.host.addEventListener(n, E.on); } }
  function closeEditor() { if (!E.open) return; E.open = false; preview = null; Object.assign(look, outfit); wear(look); if (E.host && E.on) for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) E.host.removeEventListener(n, E.on); E.host = null; E.drag = false; TQ.length = 0; for (const o of TH.values()) o.queued = false; setSize(homeW, homeH); }
  const worn2 = (cat, it) => (cat.id === 'colours' ? outfit[it.g] === it.c : cat.id === 'pic' ? pose0 === it[0] : outfit[cat.id] === it[0]);
  const colsOf = cat => (cat.id === 'colours' ? 6 : 3);
  function enterItems() { const cat = CATS[E.cat], L = catItems(cat); E.focus = 'item'; const i = L.findIndex(it => worn2(cat, it)); E.idx[E.cat] = i < 0 ? 0 : i; showItem(); }
  // the highlighted thing, shown on her (not kept until Enter)
  function showItem() { const cat = CATS[E.cat], it = catItems(cat)[E.idx[E.cat]]; Object.assign(look, outfit); preview = null; if (!it) return;
    if (cat.id === 'colours') look[it.g] = it.c; else if (cat.id === 'pic') preview = it[0]; else look[cat.id] = it[0]; wear(look); dirty = true; }
  function keep() { const cat = CATS[E.cat], it = catItems(cat)[E.idx[E.cat]]; if (!it || isLocked(cat, it)) return;
    if (cat.id === 'pic') { takePic(it[0]); dance(1, 0); return; }
    const before = outfit.coat + outfit.chest + outfit.eyes; if (cat.id === 'colours') outfit[it.g] = it.c; else outfit[cat.id] = it[0]; Object.assign(look, outfit); wear(look);
    if (before !== outfit.coat + outfit.chest + outfit.eyes) thumbsStale(); if (!picTaken) { pic.autoDone = false; } save(); dance(1, 0); }
  function revert() { Object.assign(look, outfit); preview = null; wear(look); E.focus = 'cat'; dirty = true; }
  const AR = { KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
  function editorKey(code) { if (!E.open) return false; code = AR[code] || code; const back = code === 'KeyC' || code === 'Backspace' || code === 'Escape', ok = code === 'Enter' || code === 'Space' || code === 'NumpadEnter';
    if (code === 'KeyQ') { spin -= 5; return true; } if (code === 'KeyE') { spin += 5; return true; }
    if (E.focus === 'cat') { if (code === 'ArrowUp') E.cat = Math.max(0, E.cat - 1); else if (code === 'ArrowDown') E.cat = Math.min(CATS.length - 1, E.cat + 1); else if (code === 'ArrowRight' || ok) enterItems();
      else if (back) { closeEditor(); if (opts.onClose) opts.onClose(); return 'close'; } else return false; return true; }
    const cat = CATS[E.cat], n = catItems(cat).length, cols = colsOf(cat); let i = E.idx[E.cat];
    if (code === 'ArrowLeft') { if (i % cols === 0) { revert(); return true; } i--; } else if (code === 'ArrowRight') { if (i % cols < cols - 1 && i + 1 < n) i++; }
    else if (code === 'ArrowUp') { if (i - cols >= 0) i -= cols; } else if (code === 'ArrowDown') { if (i + cols < n) i += cols; else if (((n - 1) / cols | 0) > (i / cols | 0)) i = n - 1; }
    else if (ok) { keep(); return true; } else if (back) { revert(); return true; } else return false;
    if (i !== E.idx[E.cat]) { E.idx[E.cat] = i; showItem(); } return true; }
  // ---- the editor's layout (in its own 384×216 units)
  const CX = 12, CY0 = 52, CS = 16, AX = 84, AY = 16, AW = 136, AH = 170, GX = 232, GY = 50, TS = 42, TG = 5, SWS = 19, SWG = 4.2;
  function hit(x, y) { if (x >= CX && x < CX + 68) { const i = Math.floor((y - CY0 + 10) / CS); if (i >= 0 && i < CATS.length) return ['cat', i]; }
    if (x >= AX && x < AX + AW && y >= AY && y < AY + AH) return ['av', 0]; const cat = CATS[E.cat], L = catItems(cat);
    if (cat.id === 'colours') { for (let i = 0; i < L.length; i++) { const r = i / 6 | 0, c = i % 6, cx = GX + c * (SWS + SWG) + SWS / 2, cy = GY + 14 + r * 40 + SWS / 2; if ((x - cx) ** 2 + (y - cy) ** 2 < 110) return ['item', i]; } return null; }
    const c = Math.floor((x - GX) / (TS + TG)), r = Math.floor((y - GY) / (TS + TG)) + E.scroll[E.cat], i = r * 3 + c; if (c >= 0 && c < 3 && r >= E.scroll[E.cat] && r < E.scroll[E.cat] + 3 && i < L.length) return ['item', i]; return null; }
  function editorPointer(type, x, y) { if (!E.open) return false; x /= E.k; y /= (E.h / 216);
    if (type === 'down') { const h = hit(x, y); if (!h) return false; if (h[0] === 'av') { E.drag = true; E.dx = x; return true; }
      if (h[0] === 'cat') { if (E.focus === 'item') revert(); E.cat = h[1]; enterItems(); return true; }
      E.focus = 'item'; E.idx[E.cat] = h[1]; showItem(); keep(); return true; }
    if (type === 'move' && E.drag) { userYaw += (x - E.dx) * .045; E.dx = x; return true; } if (type === 'up') E.drag = false; return false; }
  function pointerEv(ev) { const h = E.host, r = h.getBoundingClientRect(); if (!r.width) return; const u = (ev.clientX - r.left) / r.width, v = (ev.clientY - r.top) / r.height;
    const lw = h.width && h.getContext ? h.width / E.sc : E.w, lh = h.height && h.getContext ? h.height / E.sc : E.h; const used = editorPointer(ev.type.replace('pointer', '').replace('cancel', 'up'), u * lw, v * lh); if (used && ev.type === 'pointerdown') ev.preventDefault(); }

  // ---- the editor, drawn (2D, the console's context; nothing allocated per frame after the first)
  const FN = {}, font = (w, s) => FN[w * 100 + s] || (FN[w * 100 + s] = `${w} ${s}px Inter, "Helvetica Neue", Arial, sans-serif`);
  const INK = '#2a302c', MUTE = '#7b837e', GREEN = '#4fae1c', RED = '#c8362e';
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  // a padlock (centre x, y)
  function lock(c, x, y) { c.beginPath(); c.arc(x, y - 3, 3.6, PI, 0); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); rr(c, x - 5.5, y - 3, 11, 9, 1.8); c.fillStyle = INK; c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y + 1, 1.2, 0, TAU); c.fill(); }
  function txt(c, s, x, y, size, col, w = 600, al = 'left', ls = '0px') { c.font = font(w, size); c.textAlign = al; c.textBaseline = 'alphabetic'; if (c.letterSpacing !== undefined) c.letterSpacing = ls; c.fillStyle = col; c.fillText(s, x, y); }
  function pad(c, k, wd, x, y, col) { c.font = font(700, 5.2); const kw = Math.max(9, c.measureText(k).width + 6); rr(c, x, y - 7.8, kw, 9, 4.5); c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(x + kw / 2, y - 7.8, kw * .5, 3.6, 0, 0, PI); c.fill();
    txt(c, k, x + kw / 2, y - 1.4, 5.2, '#ffffff', 700, 'center'); txt(c, wd, x + kw + 4, y, 7, INK, 500); c.font = font(500, 7); return kw + 4 + c.measureText(wd).width; }
  function grads(c) { if (E.gctx === c && E.grads) return E.grads; E.gctx = c; const bg = c.createLinearGradient(0, 0, 0, 216); bg.addColorStop(0, '#f6f8f6'); bg.addColorStop(.62, '#e2e7e3'); bg.addColorStop(1, '#c4ccc6');
    const glow = c.createRadialGradient(AX + AW / 2, 110, 4, AX + AW / 2, 110, 110); glow.addColorStop(0, 'rgba(255,255,255,.95)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    const plat = c.createRadialGradient(AX + AW / 2, 178, 2, AX + AW / 2, 178, 52); plat.addColorStop(0, 'rgba(255,255,255,1)'); plat.addColorStop(.8, 'rgba(226,232,228,.9)'); plat.addColorStop(1, 'rgba(190,200,194,0)');
    return E.grads = { bg, glow, plat }; }
  function drawEditor(c, w, h, scale) { if (!E.open) return; E.w = w; E.h = h; E.k = w / 384; E.sc = scale || c.getTransform().a; const G = grads(c);
    const px = E.sc * E.k; setSize(Math.min(640, AW * px), Math.min(800, AH * px));
    c.save(); c.scale(E.k, h / 216); c.globalAlpha = 1; c.fillStyle = G.bg; c.fillRect(0, 0, 384, 216); c.fillStyle = G.glow; c.fillRect(0, 0, 384, 216);
    c.save(); c.translate(AX + AW / 2, 179); c.scale(1, .17); c.fillStyle = G.plat; c.beginPath(); c.arc(0, 0, 52, 0, TAU); c.fill(); c.restore();
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(canvas, AX, AY, AW, AH);
    txt(c, 'Avatar', CX + 2, 32, 13, INK, 300);
    for (let i = 0; i < CATS.length; i++) { const y = CY0 + i * CS, on = i === E.cat; if (on) { rr(c, CX, y - 10, 68, 14, 7); c.fillStyle = E.focus === 'cat' ? GREEN : 'rgba(42,48,44,.12)'; c.fill(); }
      txt(c, CATS[i].name, CX + 7, y, 7.6, on && E.focus === 'cat' ? '#ffffff' : INK, on ? 600 : 500); }
    const cat = CATS[E.cat], L = catItems(cat), fi = E.idx[E.cat], live = E.focus === 'item';
    txt(c, cat.name.toUpperCase(), GX, 30, 5.6, MUTE, 600, 'left', '2px');
    if (cat.id === 'colours') { for (let r = 0; r < 3; r++) txt(c, ['Coat', 'Chest', 'Eyes'][r], GX, GY + 9 + r * 40, 7, INK, 500);
      for (let i = 0; i < L.length; i++) { const it = L[i], r = i / 6 | 0, cc = i % 6, x = GX + cc * (SWS + SWG) + SWS / 2, y = GY + 14 + r * 40 + SWS / 2;
        if (live && i === fi) { c.beginPath(); c.arc(x, y, SWS / 2 + 3, 0, TAU); c.strokeStyle = GREEN; c.lineWidth = 1.6; c.stroke(); }
        c.beginPath(); c.arc(x, y, SWS / 2, 0, TAU); c.fillStyle = it.c; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.stroke();
        if (outfit[it.g] === it.c) { c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fillStyle = '#ffffff'; c.fill(); } } }
    else { const rows = Math.ceil(L.length / 3), fr = fi / 3 | 0; let sc = E.scroll[E.cat]; if (fr < sc) sc = fr; if (fr > sc + 2) sc = fr - 2; E.scroll[E.cat] = sc = clamp(sc, 0, Math.max(0, rows - 3));
      if (live || cat.id !== 'pic') { const it = L[fi]; if (it) txt(c, it[1], GX, 42, 8.6, INK, 600); }
      for (let i = sc * 3; i < Math.min(L.length, sc * 3 + 9); i++) { const it = L[i], cc = i % 3, r = (i / 3 | 0) - sc, on = live && i === fi, x = GX + cc * (TS + TG), y = GY + r * (TS + TG), g = on ? 1.5 : 0;
        if (on) { c.shadowColor = 'rgba(40,80,20,.35)'; c.shadowBlur = 6 * E.sc; } rr(c, x - g, y - g, TS + g * 2, TS + g * 2, 5); c.fillStyle = 'rgba(255,255,255,.82)'; c.fill(); c.shadowBlur = 0; c.shadowColor = 'transparent';
        const th = thumb(cat, it); if (th) { c.save(); rr(c, x - g + .5, y - g + .5, TS + g * 2 - 1, TS + g * 2 - 1, 4.5); c.clip(); c.drawImage(th, x - g, y - g, TS + g * 2, TS + g * 2); c.restore(); }
        rr(c, x - g, y - g, TS + g * 2, TS + g * 2, 5); c.strokeStyle = on ? GREEN : 'rgba(42,48,44,.14)'; c.lineWidth = on ? 1.6 : .5; c.stroke();
        if (isLocked(cat, it)) { c.fillStyle = 'rgba(236,240,237,.55)'; rr(c, x - g, y - g, TS + g * 2, TS + g * 2, 5); c.fill(); lock(c, x + TS / 2, y + TS / 2); }
        if (worn2(cat, it)) { c.beginPath(); c.arc(x + TS - 5, y + 5, 2.6, 0, TAU); c.fillStyle = GREEN; c.fill(); } }
      if (sc > 0) { c.fillStyle = MUTE; c.beginPath(); c.moveTo(GX + 68, GY - 4.5); c.lineTo(GX + 65, GY - 1.5); c.lineTo(GX + 71, GY - 1.5); c.fill(); }
      if (sc + 3 < rows) { const yb = GY + 3 * (TS + TG) - 1; c.fillStyle = MUTE; c.beginPath(); c.moveTo(GX + 68, yb + 3.5); c.lineTo(GX + 65, yb + .5); c.lineTo(GX + 71, yb + .5); c.fill(); }
      if (cat.id === 'pic') { const y = GY + 2 * (TS + TG) + 4; c.save(); rr(c, GX, y, 36, 36, 5); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(profilePic(), GX, y, 36, 36); c.restore(); rr(c, GX, y, 36, 36, 5); c.strokeStyle = 'rgba(42,48,44,.25)'; c.lineWidth = .5; c.stroke(); } }
    const wd = E.focus === 'cat' ? 'Select' : cat.id === 'pic' ? 'Take' : 'Wear', lk = E.focus === 'item' && L[fi] && isLocked(cat, L[fi]); c.globalAlpha = lk ? .35 : 1; const pw = pad(c, 'ENTER', wd, 14, 206.5, GREEN); c.globalAlpha = 1; pad(c, 'C', 'Back', 14 + pw + 12, 206.5, RED);
    c.restore(); }

  // ---- the loop
  const fps = opts.fps || 30;
  function update(dt) { dt = Math.min(dt || 0, .1); step(dt); if (acc < 1 / fps && !dirty) return false; const r = gl(); if (!r) return false; const rdt = acc; acc = 0; dirty = false;
    if (E.open) { for (let n = 0; n < 2 && TQ.length; n++) { const [cat, it, o] = TQ.shift(); if (CATS[E.cat] === cat) makeThumb(cat, it, o); else o.queued = false; } }
    setPose(rdt, false, preview); const yaw = E.open ? .35 + Math.sin(t * .35) * .3 + userYaw : (opts.yaw ?? .45); frameCam('full', W / H, yaw);
    if (D.on) { const i = Math.min(D.n - 1, (D.t / MOVE) | 0); if (DM[D.list[i]] === 'spin') R.root.rotation.y = yaw + ease((D.t - i * MOVE) / MOVE) * TAU; }
    r.setViewport(0, 0, W, H); r.render(R.scene, cam); return true; }
  function free() { if (!GL) return; LX = GL.getContext().getExtension('WEBGL_lose_context'); GL.dispose(); GL = null; if (LX) { lost = true; lostEv = false; restoring = 0; LX.loseContext(); } thumbsStale(); dirty = true; }

  function unlock(id) { if (locked.delete(id)) dirty = true; }
  return { canvas, update, setSize, dance: () => dance(), openEditor, closeEditor, editorKey, editorPointer, drawEditor, profilePic, outfit, free, unlock, locked, freeOk: true,
    get editing() { return E.open; } };
}
