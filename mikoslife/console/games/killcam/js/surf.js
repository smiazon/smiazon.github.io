// One painted surface shader for everything you can stand on, shoot through or bounce off.
// Boxes are merged into a single mesh; each face knows its own size, so edges, seams and planks
// are drawn from real distances and nothing ever repeats like wallpaper.
import * as THREE from 'three';
import { plates } from './comic.js';
import { brushPixels } from './art.js';
import { profile, DX, DZ } from './solid.js';

export const KIND = { plaster: 0, board: 1, brass: 2, wall: 3, brick: 4, metal: 5, house: 6, tower: 7, leaf: 8, ply: 9, tile: 10, snow: 11, stone: 12 };

let brushTex = null;
export function brush() {
  if (brushTex) return brushTex;
  const { data, size } = brushPixels();
  brushTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  brushTex.wrapS = brushTex.wrapT = THREE.RepeatWrapping;
  brushTex.minFilter = THREE.LinearMipmapLinearFilter; brushTex.magFilter = THREE.LinearFilter;
  brushTex.generateMipmaps = true; brushTex.anisotropy = 8; brushTex.needsUpdate = true;
  return brushTex;
}

const BUMP = /* glsl */`
  vec3 kcBump(vec3 N, float h){
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    float hx = dFdx(h), hy = dFdy(h);
    vec3 r1 = cross(py, N), r2 = cross(N, px);
    float det = dot(px, r1) * (gl_FrontFacing ? 1. : -1.);
    vec3 g = sign(det) * (hx * r1 + hy * r2);
    return normalize(abs(det) * N - g);
  }`;

export function paintMaterial(time) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (s) => {
    plates(s);
    s.uniforms.uBrush = { value: brush() };
    s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aLoc, aHalf, aCol2; attribute vec2 aKS;
        varying vec3 vLoc, vHalf, vCol2, vWP, vWN; varying vec2 vKS;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLoc = aLoc; vHalf = aHalf; vCol2 = aCol2; vKS = aKS;
        vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = mat3(modelMatrix) * normal;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uBrush; uniform float uTime;
        varying vec3 vLoc, vHalf, vCol2, vWP, vWN; varying vec2 vKS;
        float gH, gRough, gMetal; vec3 gEmi;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        ${BUMP}
        vec3 kcSurf(vec3 c1){
          vec3 an = abs(vWN); vec2 uv, lc, hf;
          float side = 1.;
          // local axes, so turned houses still get straight windows
          vec3 la = abs(abs(vLoc) - vHalf);
          if (la.y < la.x && la.y < la.z) { uv = vWP.xz; lc = vLoc.xz; hf = vHalf.xz; side = 0.; }
          else if (la.x < la.z) { uv = vWP.zy; lc = vLoc.zy; hf = vHalf.zy; }
          else { uv = vWP.xy; lc = vLoc.xy; hf = vHalf.xy; }
          float kind = floor(vKS.x + .5), sd = vKS.y;
          if (vHalf.z < 1e-4) { uv = lc = vLoc.xy; hf = vHalf.xy; side = 0.; } // a ramp, laid out flat
          if (kind == 8.) { if (an.y > an.x && an.y > an.z) uv = vWP.xz; else if (an.x > an.z) uv = vWP.zy; else uv = vWP.xy; side = 0.; }
          vec2 o = vec2(sd * 7.31, sd * 3.77);
          vec2 q = uv;
          bool grain = kind == 1.;
          if (grain) q = hf.x > hf.y ? uv * vec2(.22, 1.5) : uv.yx * vec2(.22, 1.5);
          vec3 b1 = texture2D(uBrush, q * .15 + o).rgb;
          vec3 b2 = texture2D(uBrush, mat2(.8, .6, -.6, .8) * q * .46 + o * 1.7).rgb;
          float low = texture2D(uBrush, uv * .033 + o.yx).b, low2 = texture2D(uBrush, uv * .011 + o).b;
          float tone = mix(b1.r, b2.r, .3 + .4 * smoothstep(.35, .65, low));
          float pig = smoothstep(.36, .64, mix(b1.r, low, .55));
          vec3 col = mix(c1, vCol2, pig) * (.7 + tone * .62);
          float dist = length(vViewPosition);
          float near = smoothstep(46., 6., dist);
          gH = mix(b1.g, b2.g, .55) * .022;
          gRough = .74 + (tone - .5) * .4; gMetal = 0.; gEmi = vec3(0.);
          vec2 e = hf - abs(lc); float ed = min(e.x, e.y);
          float wob = (b2.g - .5) * .05;

          if (kind == 1.) {                         // plywood: planks, a nail at each end, raw edges
            float across = hf.x > hf.y ? lc.y : lc.x, along = hf.x > hf.y ? lc.x : lc.y, span = min(hf.x, hf.y);
            float n = max(1., floor(span * 2. / .42 + .5)), pw = span * 2. / n;
            float f = (across + span) / pw, id = floor(f), fr = abs(fract(f) - .5);
            col *= .8 + .4 * hash(vec2(id, sd));
            float seam = smoothstep(.5 - .035 / pw, .5, fr);
            col *= 1. - seam * .72; gH -= seam * .02;
            float al = max(hf.x, hf.y) - abs(along);
            float nail = smoothstep(.028, .016, length(vec2(al - .16, (fract(f) - .5) * pw)));
            col = mix(col, vec3(.12), nail * near);
            gRough = .82;
          } else if (kind == 2.) {                  // brass: turned rings, a bright rim, a few fingerprints
            float r = length(lc);
            float ring = sin(r * 70.) * .5 + .5;
            col = mix(c1, vCol2, .25 + .5 * low) * (.86 + .2 * ring * near);
            gMetal = 1.; gRough = .2 + .22 * low + .1 * ring; gH = ring * .0016 + b1.g * .003;
            col *= 1. - .5 * smoothstep(.42, .36, r) * smoothstep(.3, .36, r);
          } else if (kind == 3.) {                  // cast wall panels, each poured on a different day
            vec2 p = uv / vec2(5.33, 3.5); vec2 id = floor(p), f = fract(p);
            col *= .84 + .3 * hash(id + sd);
            vec2 sm = min(f, 1. - f) * vec2(5.33, 3.5); float s1 = min(sm.x, sm.y);
            float seam = smoothstep(.055, .02, s1 + wob * .5);
            col *= 1. - seam * .5; gH -= seam * .03;
            vec2 h = abs(f - .5) * vec2(5.33, 3.5) - vec2(2.2, 1.3);
            float hole = smoothstep(.075, .055, length(h)); col *= 1. - hole * .6 * near; gH -= hole * .03;
            col *= 1. - .3 * smoothstep(.55, .8, texture2D(uBrush, vec2(uv.x * .13, uv.y * .012) + o).b) * side;
          } else if (kind == 4.) {                  // painted brick, half of it worn back to clay
            vec2 p = vec2(uv.x / .62 , uv.y / .24); float row = floor(p.y); p.x += mod(row, 2.) * .5;
            vec2 id = vec2(floor(p.x), row), f = fract(p);
            if (side > .5) {
              float h1 = hash(id + sd);
              vec3 clay = mix(vec3(.42, .18, .13), vec3(.3, .13, .12), h1);
              float worn = smoothstep(.48, .66, low + (h1 - .5) * .34);
              col = mix(col * (.82 + .34 * h1), clay * (.7 + tone * .7), worn * .85);
              vec2 sm = min(f, 1. - f) * vec2(.62, .24); float s1 = min(sm.x, sm.y);
              float seam = smoothstep(.022, .008, s1) * near;
              col *= 1. - seam * .55; gH -= seam * .014; gRough = .85;
            }
          } else if (kind == 5.) {                  // gloss enamel on steel
            col = mix(c1, vCol2, pig * .35) * (.86 + tone * .24);
            gRough = .26 + .22 * low; gMetal = .15; gH *= .18;
            float chip = smoothstep(.7, .78, b2.r) * smoothstep(.62, .7, low); col = mix(col, vec3(.16, .13, .13), chip); gRough = mix(gRough, .8, chip);
          } else if (kind == 6. || kind == 7.) {    // houses and towers past the wall, windows lit at random
            if (side > .5) {
              vec2 cell = kind == 6. ? vec2(2.1, 2.5) : vec2(2.6, 3.1);
              vec2 n = max(vec2(1.), floor(hf * 2. / cell)); vec2 p = (lc / hf * .5 + .5) * n;
              vec2 id = floor(p), f = fract(p); float h1 = hash(id + sd * 17.);
              vec2 w2 = kind == 6. ? vec2(.2, .24) : vec2(.32, .27);
              float win = step(abs(f.x - .5), w2.x) * step(abs(f.y - .52), w2.y) * step(.5, p.y);
              float lit = step(kind == 6. ? .5 : .62, h1);
              col = mix(col, vec3(.05, .06, .1), win * (1. - lit * .3));
              gEmi = mix(vec3(1., .72, .32), vec3(1., .86, .6), hash(id.yx + sd)) * win * lit * (.55 + .8 * hash(id * 3. + sd)) * vCol2.b * 2.;
              gRough = mix(gRough, .3, win);
            }
          } else if (kind == 9.) {                  // skate ply: big sheets, a screw every hand, wheel marks where everyone rides
            vec2 p = uv / vec2(2.4, 1.2); p.x += mod(floor(p.y), 2.) * .5; vec2 id = floor(p), f = fract(p);
            col = mix(c1, vCol2, pig * .5) * (.8 + tone * .36) * (.9 + .2 * hash(id + sd));
            vec2 sm = min(f, 1. - f) * vec2(2.4, 1.2); float s1 = min(sm.x, sm.y);
            float seam = smoothstep(.022, .008, s1); col *= 1. - seam * .55 * near; gH -= seam * .01;
            vec2 sc = vec2(abs(sm.x - .06), abs(fract(uv.y / .3) - .5) * .3); col *= 1. - .5 * smoothstep(.022, .012, length(sc)) * near;
            col *= 1. - .22 * smoothstep(.56, .7, texture2D(uBrush, vec2(uv.x * .9, uv.y * .05) + o).b); gRough = .5 + .25 * low; gH *= .4;
          } else if (kind == 10.) {                 // pool tile: hand cut, no two the same blue
            vec2 p = uv / .3; vec2 id = floor(p), f = fract(p); float h1 = hash(id + sd), dd = smoothstep(26., 9., dist);
            col = mix(c1, vCol2, h1 * .4 + pig * .3) * (.84 + .3 * mix(.5, h1, dd)) * (.86 + tone * .26);
            vec2 sm = min(f, 1. - f) * .3; float seam = smoothstep(.02, .008, min(sm.x, sm.y)) * dd;
            col = mix(col, vec3(.93, .9, .84) * .7, seam * .6); gRough = .24 + .3 * low + seam * .4; gH = -seam * .006 * dd;
          } else if (kind == 11.) {                 // snow: almost no pigment, blue where it turns away from the light, a glint here and there
            col = mix(c1, vCol2, pig * .3) * (.92 + (tone - .5) * .16);
            gEmi = vec3(.5, .6, .9) * step(.994, hash(floor(vWP.xz * 26.) + floor(vWP.y * 26.))) * near * .5; gRough = .86; gH = b1.g * .03;
          } else if (kind == 12.) {                 // cut stone in long courses
            vec2 sz = side > .5 ? vec2(1.7, .62) : vec2(1.7, 1.7); vec2 p = uv / sz; p.x += mod(floor(p.y), 2.) * .5; vec2 id = floor(p), f = fract(p);
            col = mix(c1, vCol2, pig * .55) * (.76 + tone * .48) * (.88 + .24 * hash(id + sd));
            col *= .97 + .06 * hash(floor(uv * 60.));
            vec2 sm = min(f, 1. - f) * sz; float s1 = min(sm.x, sm.y), seam = smoothstep(.03, .008, s1 + wob * .3) * near; col *= 1. - seam * .5; gH -= seam * .018; gRough = .78;
          } else if (kind == 8.) { col = mix(c1, vCol2, pig) * (.62 + tone * .75); gRough = .9; }

          if (kind != 6. && kind != 7. && kind != 8. && kind != 3. && kind != 11.) {
            // brush-inked outline, then a band where the paint has rubbed off
            float ink = smoothstep(.034, .012, ed + wob * .5);
            float worn = smoothstep(.12, .04, ed + wob) * (1. - ink);
            col += worn * (kind == 2. ? .35 : .2) * mix(vec3(1.), c1, .4) * (.4 + b2.r);
            col = mix(col, vec3(.045, .045, .075), ink * (kind == 2. ? .3 : .78) * smoothstep(70., 20., dist));
          }
          // dirt and shade gather at the foot of every wall
          if (side > .5) { float up = vLoc.y + vHalf.y; col *= mix(.58, 1., smoothstep(-.05, .85, up + (low - .5) * .5)); }
          gH *= near;
          return col;
        }`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = kcSurf(vColor.rgb);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .08, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', 'normal = kcBump(normal, gH);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEmi;');
  };
  m.customProgramCacheKey = () => 'kc-paint';
  return m;
}

// ground: the map's painted floor, brushed over at two scales, with standing water where asked
export function floorMaterial(map, { wet = 0, tile = 2 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    plates(s);
    Object.assign(s.uniforms, { uBrush: { value: brush() }, uWet: { value: wet }, uTile: { value: tile } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uBrush; uniform float uWet, uTile; varying vec3 vWP; float gH, gRough;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        ${BUMP}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 uv = vWP.xz; float near = smoothstep(40., 5., length(vViewPosition));
        vec3 b1 = texture2D(uBrush, uv * .13).rgb, b2 = texture2D(uBrush, mat2(.8, .6, -.6, .8) * uv * .43 + .3).rgb;
        float low = texture2D(uBrush, uv * .027 + .13).b, low2 = texture2D(uBrush, uv.yx * .061).b;
        float tone = mix(b1.r, b2.r, .5);
        diffuseColor.rgb *= .66 + tone * .7;
        vec2 p = uv / uTile, id = floor(p), f = fract(p);
        diffuseColor.rgb *= .92 + .16 * hash(id);
        vec2 sm = min(f, 1. - f) * uTile; float s1 = min(sm.x, sm.y);
        float seam = smoothstep(.03, .008, s1) * near;
        diffuseColor.rgb *= 1. - seam * .45;
        gH = (mix(b1.g, b2.g, .5) * .02 - seam * .012) * near;
        gRough = .86 - tone * .12;
        float pud = smoothstep(.56, .62, low * .6 + low2 * .4 + (b2.g - .5) * .05) * uWet;
        diffuseColor.rgb *= 1. - pud * .5; gRough = mix(gRough, .05, pud); gH *= 1. - pud;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = kcBump(normal, gH);');
  };
  m.customProgramCacheKey = () => 'kc-floor';
  return m;
}

// gathers boxes (and any other geometry) into one mesh with all the attributes the shader wants
export class Builder {
  constructor() { this.a = { position: [], normal: [], color: [], aCol2: [], aLoc: [], aHalf: [], aKS: [] }; this.idx = []; this.n = 0; }
  geo(g, mat4, half, col, col2, kind, seed) {
    const p = g.attributes.position, nn = g.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mat4), a = this.a;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); a.aLoc.push(v.x, v.y, v.z);
      v.applyMatrix4(mat4); a.position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); a.normal.push(v.x, v.y, v.z);
      a.color.push(col.r, col.g, col.b); a.aCol2.push(col2.r, col2.g, col2.b); a.aHalf.push(half[0], half[1], half[2]); a.aKS.push(kind, seed);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(this.n + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(this.n + i);
    this.n += p.count;
  }
  box(x, y, z, w, h, d, col, col2, kind, seed, rotY = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    this.geo(g, new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z), [w / 2, h / 2, d / 2], col, col2, kind, seed);
    g.dispose();
  }
  // four corners facing n; loc are the same corners laid flat
  quad(P, n, loc, half, col, col2, kind, seed) {
    const a = this.a, U = new THREE.Vector3().subVectors(P[1], P[0]), V = new THREE.Vector3().subVectors(P[2], P[0]), flip = U.cross(V).dot(Array.isArray(n) ? n[0] : n) < 0;
    P.forEach((p, i) => { const m = Array.isArray(n) ? n[i] : n; a.position.push(p.x, p.y, p.z); a.normal.push(m.x, m.y, m.z); a.color.push(col.r, col.g, col.b); a.aCol2.push(col2.r, col2.g, col2.b); a.aLoc.push(...loc[i]); a.aHalf.push(...half); a.aKS.push(kind, seed); });
    const k = this.n; this.idx.push(...(flip ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])); this.n += 4;
  }
  // a ramp from solid.js, with its sides, its back and a steel lip if it is curved
  ramp(r, col, col2, kind, seed, lip) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0), low = r.y0;
    if (r.type === 'bowl') {
      const N = 9, M = 9, sx = r.cx === r.min.x ? 1 : -1, sz = r.cz === r.min.z ? 1 : -1, at = (i, j) => { const a = (j / M) * Math.PI / 2, q = r.A * i / N, d = r.R * Math.sin(q), y = r.R * (1 - Math.cos(q)), cx = Math.cos(a) * sx, cz = Math.sin(a) * sz; return { p: V(r.cx + cx * d, low + y, r.cz + cz * d), n: V(-cx * Math.sin(q), Math.cos(q), -cz * Math.sin(q)), l: [a * r.L * 0.8, r.R * q, 0] }; };
      for (let j = 0; j < M; j++) {
        for (let i = 0; i < N; i++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; this.quad(q.map((v) => v.p), q.map((v) => v.n), q.map((v) => v.l), [99, 99, 0], col, col2, kind, seed); }
        const a = at(N, j).p, b = at(N, j + 1).p, c = V(r.cx + sx * r.L, low + r.h, r.cz + sz * r.L); this.quad([a, b, c, c.clone()], up, [a, b, c, c].map((v) => [v.x, v.z, 0]), [99, 99, 0], lip ? lip[0] : col, lip ? lip[1] : col2, lip ? lip[2] : kind, seed);
        const g = new THREE.CylinderGeometry(0.06, 0.06, a.distanceTo(b) * 1.05, 6); this.geo(g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()), V(1, 1, 1)), [1, 1, 1], new THREE.Color('#c9ced8'), new THREE.Color('#8d94a4'), KIND.leaf, 1); g.dispose();
      }
      return;
    }
    const ux = DX[r.dir], uz = DZ[r.dir], vx = -uz, vz = ux, W = (r.dir % 2 ? r.w : r.d) / 2, bx = r.x - ux * r.L / 2, bz = r.z - uz * r.L / 2, N = r.type === 'bank' ? 1 : 11, pts = [], S = V(vx, 0, vz), S2 = V(-vx, 0, -vz), th = r.thin;
    let s = 0; for (let i = 0; i <= N; i++) { const d = r.type === 'bank' ? r.L * i / N : r.R * Math.sin(r.A * i / N), [y, m] = profile(r, d); if (i) s += Math.hypot(d - pts[i - 1].d, y - pts[i - 1].y); pts.push({ d, y, s, m }); }
    const P = (i, q, y) => V(bx + ux * pts[i].d + vx * W * q, y === undefined ? low + pts[i].y : y, bz + uz * pts[i].d + vz * W * q), nn = (i) => V(-ux * pts[i].m, 1, -uz * pts[i].m).normalize(), H = s / 2;
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[i + 1]; this.quad([P(i, -1), P(i + 1, -1), P(i + 1, 1), P(i, 1)], [nn(i), nn(i + 1), nn(i + 1), nn(i)], [[-W, a.s - H, 0], [-W, b.s - H, 0], [W, b.s - H, 0], [W, a.s - H, 0]], [W, H, 0], col, col2, kind, seed);
      for (const q of [-1, 1]) { const f = th ? (k) => low + pts[k].y - th : () => low; this.quad([P(i, q), P(i + 1, q), P(i + 1, q, f(i + 1)), P(i, q, f(i))], q > 0 ? S : S2, [[a.d, a.y, 0], [b.d, b.y, 0], [b.d, 0, 0], [a.d, 0, 0]], [99, 99, 0], col2, col, KIND.leaf, seed + q); }
      if (th) this.quad([P(i, -1, low + a.y - th), P(i + 1, -1, low + b.y - th), P(i + 1, 1, low + b.y - th), P(i, 1, low + a.y - th)], V(0, -1, 0), [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [99, 99, 0], col2, col, KIND.leaf, seed);
    }
    this.quad([P(N, -1), P(N, 1), P(N, 1, th ? low + r.h - th : low), P(N, -1, th ? low + r.h - th : low)], V(ux, 0, uz), [[-W, r.h, 0], [W, r.h, 0], [W, 0, 0], [-W, 0, 0]], [99, 99, 0], col2, col, KIND.leaf, seed);
    if (r.type === 'quarter') { const g = new THREE.CylinderGeometry(0.06, 0.06, W * 2, 8); this.geo(g, new THREE.Matrix4().compose(V(bx + ux * r.L, low + r.h, bz + uz * r.L), new THREE.Quaternion().setFromUnitVectors(up, S), V(1, 1, 1)), [1, 1, 1], new THREE.Color('#c9ced8'), new THREE.Color('#8d94a4'), KIND.leaf, 1); g.dispose(); }
  }
  // a rail on its posts
  rail(r, groundY, col, col2) {
    const g = new THREE.CylinderGeometry(0.05, 0.05, r.len, 8), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), r.dir), m = r.a.clone().add(r.b).multiplyScalar(0.5), one = new THREE.Vector3(1, 1, 1);
    this.geo(g, new THREE.Matrix4().compose(m, q, one), [1, 1, 1], col, col2, KIND.leaf, 1.3); g.dispose();
    const n = Math.max(1, Math.round(r.len / 2.4)); for (let i = 0; i <= n; i++) { const p = r.a.clone().addScaledVector(r.dir, r.len * (0.03 + 0.94 * i / n)), y = groundY(p); if (p.y - y > 0.08) this.box(p.x, (p.y + y) / 2, p.z, 0.06, p.y - y, 0.06, col2, col, KIND.leaf, 1); }
  }
  build(material) {
    const g = new THREE.BufferGeometry();
    const size = { aKS: 2 };
    for (const k in this.a) g.setAttribute(k, new THREE.Float32BufferAttribute(this.a[k], size[k] || 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}
