// ============================================================================
//  Fabric: the flat's soft things, one material for all of them.
//  (2026-12-21, the owner: "sectional sofa the way we currently have it with the same size, but with texture layering on the sofa and
//  pillows, mid century modern vibe too / displacement mapping on the sofa and bed. / boucle texture on the sofa and bed / sheen shader
//  on the sofa and bed too")
//  - The weaves, drawn here in code (no image files), one layer each of a texture array: looped boucle, linen, a fine knit, terry, velvet,
//    a chunky knit, a woven mid-century print of diamonds and stars, a striped blanket twill, a print of rainbow arcs. Per texel: R the
//    yarn's light and shade (gaps dark), G its height, B and A where the print's two inks lie. Laid on from whichever side faces most
//    (triplanar), so a loop is the same size on a cushion, a pillow or the headboard. Each part says its layer (attribute fabW).
//  - The relief: real geometry where it shows (cushion(): crowned tops sagging to their edges, boxing bulging, sat-in dimples, button
//    tufts and the pleats between them, piping on the seams; pillow(): plump, piped, a centre button; channel(): the headboard's channels;
//    sheetOver(): a blanket over the sofa's arm), and the loops and threads on top of it by bump: the height's slope on screen bends the
//    normal, so up close every loop catches the lamp and far off the texture's own blur calms it.
//  - The sheen: velvet's and boucle's soft bright edge at a grazing look (Charlie sheen with Neubelt's visibility, as in three's physical
//    material), tinted by the cloth's own colour, from every light these Lambert pieces get: the flat's real lamps (three's light loop),
//    the lamp light map (core.js LP: its colour, and its rough direction from the map's four sides and the lamps' height) and the room's
//    fill. A lamp's colour, the lights app's scenes and the hour change it like the rest.
//  - Low tier (quality.js Q.low): smaller weaves, no bump, a cheap rim in place of the sheen, coarser cushions.
// ============================================================================
import { THREE, PI, TAU } from './core.js';
import { Q } from './quality.js';

export const FL = { boucle: 0, linen: 1, knit: 2, terry: 3, velvet: 4, chunky: 5, print: 6, stripe: 7, arcs: 8 };
const LO = !!Q.low, TS = LO ? 256 : 512, NL = 9;
/* each layer: repeats a metre, sheen, the sheen's roughness, bump depth (m), its two inks (the prints) */
const LAY = [[6.5, 0.42, 0.8, 0.0013], [7, 0.12, 0.6, 0.00035], [11, 0.16, 0.7, 0.0009], [18, 0.22, 0.85, 0.0006], [3, 1.0, 0.45, 0.00012],
  [3.2, 0.2, 0.75, 0.0045], [4, 0.1, 0.6, 0.0003, 0xb04a26, 0xdaa238], [2.2, 0.12, 0.6, 0.0004, 0xa8462a, 0x6c7838], [3.5, 0.1, 0.6, 0.0003, 0x2c6a66, 0xd49a36]];

// ---------------------------------------------------------------- the weaves
let _s = 1; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* tileable value noise: P lattice cells across the tile */
function vnoise(P) { const g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = rnd();
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), x0 = ((xi % P) + P) % P, y0 = ((yi % P) + P) % P, x1 = (x0 + 1) % P, y1 = (y0 + 1) % P;
    const a = g[y0 * P + x0], b = g[y0 * P + x1], c = g[y1 * P + x0], d = g[y1 * P + x1]; return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }; }
function fbm(P, oct) { const ns = []; for (let o = 0; o < oct; o++) ns.push(vnoise(P << o)); return (u, v) => { let s = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { s += ns[o](u * (P << o), v * (P << o)) * a; n += a; a *= 0.5; } return s / n; }; }

/* boucle: curly loops of yarn, rings, Cs and tight curls, piled every which way on a dark backing: each a tube (height) shaded along its twist */
function boucle(R, H) { const n = TS, s = n / 512, bk = fbm(8, 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; H[i] = 0; R[i] = 0.3 + 0.1 * bk(x / n, y / n); }
  const T = new Float32Array(n * n);
  const G = 74;/* (a jittered grid, not pure chance: the loops cover the backing evenly, no bald patches) */
  for (let k = 0; k < G * G; k++) { const cx = ((k % G) + rnd()) * n / G, cy = (Math.floor(k / G) + rnd()) * n / G, rr = (3.4 + 5.2 * rnd() * rnd()) * s, w = (1.3 + 0.8 * rnd()) * s, amp = 0.62 + 0.38 * rnd(), e = 0.72 + 0.56 * rnd(), th = rnd() * PI, a0 = rnd() * TAU,
      span = rnd() < 0.35 ? TAU + 1 : (1.15 + 0.75 * rnd()) * PI, tone = 0.8 + 0.2 * rnd(), tw = 2 + rnd() * 3, ph = rnd() * TAU, c = Math.cos(th), sn = Math.sin(th), ext = Math.ceil(rr * Math.max(e, 1 / e) + w * 2.6);
    for (let dy = -ext; dy <= ext; dy++) for (let dx = -ext; dx <= ext; dx++) { const lx = dx * c + dy * sn, ly = (-dx * sn + dy * c) / e, d = Math.sqrt(lx * lx + ly * ly), q = (d - rr) / w; if (q > 2.4 || q < -2.4) continue;
      let a = Math.atan2(ly, lx) - a0; a = ((a % TAU) + TAU) % TAU; if (a > span) continue; const tp = span > TAU ? 1 : Math.min(1, a / 0.6, (span - a) / 0.6);
      const h = amp * Math.exp(-q * q) * tp; const X = ((Math.round(cx) + dx) % n + n) % n, Y = ((Math.round(cy) + dy) % n + n) % n, i = Y * n + X;
      if (h > H[i]) { H[i] = h; T[i] = tone * (0.9 + 0.1 * Math.cos(a * rr / s * 0.55 * tw / 3 + q * 1.4 + ph)); } } }/* (the ply's twist along the loop) */
  for (let i = 0; i < n * n; i++) { const c = sstep(0.03, 0.42, H[i]); R[i] = R[i] * (1 - c) + T[i] * (0.6 + 0.4 * H[i]) * c + (rnd() - 0.5) * 0.04; } }
/* linen: a plain weave of slubby threads, each its own shade */
function linen(R, H) { const n = TS, NT = LO ? 72 : 128, p = n / NT, wt = [], ft = [], sl = vnoise(16);
  for (let i = 0; i < NT; i++) { wt.push(0.9 + 0.12 * rnd()); ft.push(0.88 + 0.12 * rnd()); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = Math.floor(x / p), j = Math.floor(y / p), fx = x / p - i, fy = y / p - j, ov = (i + j) & 1, pw = Math.sin(PI * fx), pf = Math.sin(PI * fy);
    const hw = pw * (ov ? 1 : 0.55) * (0.8 + 0.2 * pf), hf = pf * (ov ? 0.55 : 1) * (0.8 + 0.2 * pw), top = hw > hf, h = Math.max(hw, hf);
    const slub = top ? Math.max(0, sl(i * 0.37, y / p * 0.09) - 0.62) * 1.4 : Math.max(0, sl(x / p * 0.09 + 7.3, j * 0.37) - 0.62) * 1.4;
    H[y * n + x] = Math.min(1, h * 0.85 + slub); R[y * n + x] = (top ? wt[i] : ft[j]) * (0.58 + 0.42 * h) * (1 + slub * 0.5); } }
/* knit (stockinette): columns of Vs, two legs a stitch (fat in the middle, thin where they loop through the row above), the plies twisting
   round each; C columns and RW rows a tile, leg radius rad (of a column), ply: twists along a leg */
function knit(R, H, C, RW, rad, ply) { const n = TS, asp = C / RW;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const gx = x / n * C, gy = y / n * RW, c = Math.floor(gx), r0 = Math.floor(gy); let best = 0, tone = 0.5;
    for (let r = r0 - 1; r <= r0 + 1; r++) for (const sd of [-1, 1]) { const ax = c + 0.5 + sd * 0.36, ay = r - 0.16, bx = c + 0.5 + sd * 0.07, by = r + 0.86;
      const vx = bx - ax, vy = (by - ay) * asp, px = gx - ax, py = (gy - ay) * asp, l2 = vx * vx + vy * vy, t = Math.max(0, Math.min(1, (px * vx + py * vy) / l2)), dx = px - vx * t, dy = py - vy * t;
      const rr = rad * (0.6 + 0.4 * Math.sin(PI * t)), q = Math.sqrt(dx * dx + dy * dy) / rr; if (q >= 1) continue;
      const L = Math.sqrt(l2), acr = (dx * vy - dy * vx) / L, tw = Math.cos((t * L + acr * sd) * ply * TAU), h = Math.sqrt(1 - q * q) * (0.9 + 0.1 * tw);/* (the plies: stripes slanting across the leg) */
      if (h > best) { best = h; tone = 0.93 + 0.07 * tw; } }
    H[y * n + x] = best; R[y * n + x] = (0.34 + 0.66 * best) * tone + (rnd() - 0.5) * 0.03; } }
/* terry: little looped piles, packed */
function terry(R, H) { const n = TS, s = n / 512; for (let i = 0; i < n * n; i++) { H[i] = 0; R[i] = 0.34; }
  for (let k = 0; k < 7000; k++) { const cx = rnd() * n, cy = rnd() * n, r = (3 + 3 * rnd()) * s, l = 0.78 + 0.22 * rnd(), e = Math.ceil(r);
    for (let dy = -e; dy <= e; dy++) for (let dx = -e; dx <= e; dx++) { const d2 = (dx * dx + dy * dy) / (r * r); if (d2 >= 1) continue; const h = Math.sqrt(1 - d2), X = ((Math.round(cx) + dx) % n + n) % n, Y = ((Math.round(cy) + dy) % n + n) % n, i = Y * n + X; if (h > H[i]) { H[i] = h; R[i] = l * (0.55 + 0.45 * h); } } } }
/* velvet: a short pile, crushed here and there (its light is the sheen's) */
function velvet(R, H) { const n = TS, cr = fbm(3, 4), fi = fbm(32, 2); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, c = cr(u, v), f = fi(u, v);
  H[y * n + x] = 0.5 + 0.3 * (c - 0.5) + 0.15 * (f - 0.5); R[y * n + x] = 0.78 + 0.16 * (c - 0.5) + 0.05 * (f - 0.5) + (rnd() - 0.5) * 0.02; } }
/* a woven ground for the prints: a basket weave (pairs of threads over pairs) or a herringbone twill; ink(u, v) → [ink1, ink2] read at each
   thread crossing, so the motif's edges step like a jacquard's */
function woven(R, H, I1, I2, kind, ink) { const n = TS, NT = LO ? 64 : 112, p = n / NT, tn = [];
  for (let i = 0; i < NT * 2; i++) tn.push(0.9 + 0.1 * rnd());
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = Math.floor(x / p), j = Math.floor(y / p), fx = x / p - i, fy = y / p - j; let ov, pw = Math.sin(PI * fx), pf = Math.sin(PI * fy);
    if (kind === 'basket') ov = ((i >> 1) + (j >> 1)) & 1; else { const band = Math.floor(i / 12) & 1; ov = (((band ? i : -i) + j) % 4 + 4) % 4 < 2 ? 1 : 0; }
    const hw = pw * (ov ? 1 : 0.5), hf = pf * (ov ? 0.5 : 1), h = Math.max(hw, hf), k = y * n + x; H[k] = h * 0.9; R[k] = (hw > hf ? tn[i] : tn[NT + j]) * (0.6 + 0.4 * h);
    const [a, b] = ink((i + 0.5) * p / n, (j + 0.5) * p / n); I1[k] = a; I2[k] = b; } }
/* the mid-century print: diamonds, a dot in each, a four-point star where four cells meet */
const diamonds = (u, v) => { const cu = (u * 4) % 1 - 0.5, cv = (v * 4) % 1 - 0.5, m = Math.abs(cu) + Math.abs(cv), du = 0.5 - Math.abs(cu), dv = 0.5 - Math.abs(cv);
  if (m > 0.21 && m < 0.33) return [1, 0]; if (cu * cu + cv * cv < 0.0055 || (du < 0.035 && dv < 0.14) || (dv < 0.035 && du < 0.14)) return [0, 1]; return [0, 0]; };
/* rainbow arcs, rows offset like bricks: a sun, then bands out from the bottom of each cell */
const arcs = (u, v) => { const row = Math.floor(v * 8), cu = ((u * 4 + (row & 1) * 0.5) % 1) - 0.5, cv = (v * 8) % 1, r = Math.hypot(cu, cv * 0.5);/* (the arcs rise from their row's foot: upright on a pillow's face) */
  if (r < 0.11) return [0, 1]; if (r > 0.18 && r < 0.27) return [1, 0]; if (r > 0.33 && r < 0.41) return [0, 1]; if (r > 0.465 && r < 0.5) return [1, 0]; return [0, 0]; };
/* the blanket's stripes, across it */
const SB = [[0, 0.1, 1], [0.13, 0.145, 2], [0.165, 0.18, 1], [0.3, 0.36, 2], [0.5, 0.6, 1], [0.63, 0.645, 2], [0.665, 0.68, 1], [0.8, 0.86, 2]];
const stripes = u => { for (const [a, b, k] of SB) if (u >= a && u < b) return k === 1 ? [1, 0] : [0, 1]; return [0, 0]; };

let TEX = null;
export function fabricTex() { if (TEX) return TEX; const t0 = performance.now(); _s = 911; const n = TS, N2 = n * n, data = new Uint8Array(N2 * 4 * NL);
  const R = new Float32Array(N2), H = new Float32Array(N2), I1 = new Float32Array(N2), I2 = new Float32Array(N2);
  const GEN = [() => boucle(R, H), () => linen(R, H), () => knit(R, H, 8, 11, 0.25, 2.2), () => terry(R, H), () => velvet(R, H), () => knit(R, H, 6, 7, 0.3, 2.6),
    () => woven(R, H, I1, I2, 'basket', diamonds), () => woven(R, H, I1, I2, 'twill', u => stripes(u)), () => woven(R, H, I1, I2, 'basket', arcs)];
  for (let l = 0; l < NL; l++) { I1.fill(0); I2.fill(0); GEN[l](); const o = l * N2 * 4; let m = 0; for (let i = 0; i < N2; i++) m += R[i]; const sc = 0.76 / (m / N2);/* (the weave darkens the gaps and lightens the crests; its mean stays where the old canvases sat) */
    for (let i = 0; i < N2; i++) { const k = o + i * 4; data[k] = Math.max(0, Math.min(255, R[i] * sc * 255)); data[k + 1] = Math.max(0, Math.min(255, H[i] * 255)); data[k + 2] = I1[i] * 255; data[k + 3] = I2[i] * 255; } }
  const t = new THREE.DataArrayTexture(data, n, n, NL); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  t.onUpdate = () => { t.image.data = null; };/* (on the GPU: the page's copy goes, ~9 MB) */
  TEX = t; console.info('[fabric] weaves', NL, 'layers', n + 'px', Math.round(performance.now() - t0), 'ms'); return t; }

// ---------------------------------------------------------------- the material
const U = { tFab: { value: null }, uFabP: { value: LAY.map(a => new THREE.Vector4(a[0], a[1], a[2], a[3])) },
  uFabI1: { value: LAY.map(a => new THREE.Color(a[4] || 0)) }, uFabI2: { value: LAY.map(a => new THREE.Color(a[5] || 0)) } };
const GLSL_COMMON = `
uniform highp sampler2DArray tFab;uniform vec4 uFabP[${NL}];uniform vec3 uFabI1[${NL}];uniform vec3 uFabI2[${NL}];
varying vec3 vFP;varying vec3 vFN;varying float vFL;
vec3 fShC;float fShR;float fH;
float fabD(float r,float nh){float a=max(r*r,0.02),ia=1.0/a,s2=max(1.0-nh*nh,0.0078125);return (2.0+ia)*pow(s2,ia*0.5)/(2.0*PI);}
float fabV(float nv,float nl){return clamp(1.0/(4.0*(nl+nv-nl*nv)),0.0,1.0);}
vec3 fabSheen(vec3 L,vec3 V,vec3 N){vec3 H=normalize(L+V);float nl=clamp(dot(N,L),0.0,1.0),nv=clamp(dot(N,V),0.0,1.0),nh=clamp(dot(N,H),0.0,1.0);return fShC*fabD(fShR,nh)*fabV(nv,nl);}
float fabIBL(float nv,float r){float r2=r*r;float a=r<0.25?-339.2*r2+161.4*r-25.9:-8.48*r2+14.3*r-9.95;float b=r<0.25?44.0*r2-23.7*r+3.26:1.97*r2-3.27*r+0.72;return clamp(exp(a*nv+b)+(r<0.25?0.0:0.1*(r-0.25)),0.0,1.0);}
`;
const GLSL_COLOR = `
float fLay=floor(vFL+0.5);int fI=int(fLay);vec4 fP=uFabP[fI];
vec3 fW=pow(abs(normalize(vFN)),vec3(4.0));fW/=fW.x+fW.y+fW.z;vec3 fQ=vFP*fP.x;
vec4 fT=texture(tFab,vec3(fQ.zy,fLay))*fW.x+texture(tFab,vec3(fQ.xz,fLay))*fW.y+texture(tFab,vec3(fQ.xy,fLay))*fW.z;
vec3 fG=mix(mix(diffuseColor.rgb,uFabI1[fI],fT.b),uFabI2[fI],fT.a);
fH=fT.g;fShC=sqrt(max(fG,vec3(0.0)))*fP.y*(0.55+0.45*fT.r);fShR=uFabP[fI].z;
diffuseColor.rgb=fG*(0.25+fT.r);
`;
/* the loops' and threads' height bends the normal: its slope on screen (Mikkelsen's surface gradient, unnormalised, so a loop's slope is the
   same at any distance; far off the mips have already smoothed it away) */
const GLSL_BUMP = `
#ifndef FAB_LO
{float fB=fP.w;vec3 fSp=-vViewPosition,fDx=dFdx(fSp),fDy=dFdy(fSp);float fHx=dFdx(fH)*fB,fHy=dFdy(fH)*fB;
 vec3 fR1=cross(fDy,normal),fR2=cross(normal,fDx);float fDet=dot(fDx,fR1);normal=normalize(abs(fDet)*normal-sign(fDet)*(fHx*fR1+fHy*fR2));}
#endif
`;
const GLSL_END = `
#ifndef FAB_LO
{vec3 fV=normalize(vViewPosition);float fNV=clamp(dot(normal,fV),0.0,1.0);
 reflectedLight.indirectDiffuse+=irradiance*RECIPROCAL_PI*fShC*fabIBL(fNV,fShR);/* the room's fill */
 #ifdef MIKO_LP
 if(uLPK.x>0.0){mat3 fR=transpose(mat3(viewMatrix));vec3 fWp=cameraPosition+fR*(-vViewPosition),fWn=normalize(fR*normal);vec3 fE=lpIrr(fWp,fWn,normalize(fR*fV));
  if(fE.r+fE.g+fE.b>1e-4){vec2 fUv=(fWp.xz+fWn.xz*0.35-uLPBox.xy)*uLPBox.z+0.5;vec4 ft=lpTex(fUv),ff=texture2D(uLPMap2,fUv);/* (map 1 is four maps now: its lamps' quarter, core.js lpTex) */float fg=max(lpL(ft.rgb),1e-5);
   vec2 fF=vec2(ff.x-ff.y,ff.z-ff.w)/max(dot(ff,vec4(1.0)),1e-4);vec3 fLw=normalize(vec3(fF.x,clamp((ft.a/fg-fWp.y)*1.5,-1.0,1.0)+0.25,fF.y));
   reflectedLight.directDiffuse+=fE*fabSheen(normalize((viewMatrix*vec4(fLw,0.0)).xyz),fV,normal);}}/* the lamp light map: its light from roughly where its lamps are */
 #endif
}
#else
{float fNV=clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);reflectedLight.indirectDiffuse+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*fP.y*pow(1.0-fNV,3.0)*0.7;}
#endif
`;
const DIRECT = /(reflectedLight\.directDiffuse\s*\+=\s*irradiance\s*\*\s*BRDF_Lambert\(\s*material\.diffuseColor\s*\)\s*;)/;
export function fabricMat() { U.tFab.value = fabricTex(); const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a08 });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float fabW;varying vec3 vFP;varying vec3 vFN;varying float vFL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFP=position;vFN=normal;vFL=fabW;');
    let lam = THREE.ShaderChunk.lights_lambert_pars_fragment; if (!LO && /geometryViewDir/.test(lam) && DIRECT.test(lam)) lam = lam.replace(DIRECT, '$1\nreflectedLight.directDiffuse+=irradiance*fabSheen(directLight.direction,geometryViewDir,geometryNormal);');/* the real lamps' sheen */
    sh.fragmentShader = (LO ? '#define FAB_LO\n' : '') + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON).replace('#include <color_fragment>', '#include <color_fragment>\n' + GLSL_COLOR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GLSL_BUMP).replace('#include <lights_lambert_pars_fragment>', lam).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + GLSL_END); };
  m.customProgramCacheKey = () => 'aptfabric' + (LO ? 'L' : ''); return m; }

// ---------------------------------------------------------------- one mesh for every cloth: parts {g, m, c, w?} from lists [[parts, layer], ...]
// (indexed, so a shared corner is shaded once; m: the part's matrix or none; c: its colour, or the geometry's own; w: a layer of its own)
export function mergeFab(lists) { let nv = 0, ni = 0; const all = [];
  for (const [L, w] of lists) for (const p of L) { const g = p.g, c = g.attributes.position.count; all.push([p, p.w ?? w]); nv += c; ni += g.index ? g.index.count : c; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), W = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color(), I4 = new THREE.Matrix4(); let o = 0, oi = 0;
  for (const [p, w] of all) { const g = p.g, pa = g.attributes.position, na = g.attributes.normal || (g.computeVertexNormals(), g.attributes.normal), ca = g.attributes.color, m = p.m || I4; nm.getNormalMatrix(m);
    const own = p.c === null || p.c === undefined; if (!own) col.set(p.c); const k = p.k || 1, flip = m.determinant() < 0;
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m).toArray(P, (o + i) * 3); v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize().toArray(N, (o + i) * 3);
      if (own && ca) { C[(o + i) * 3] = ca.getX(i) * k; C[(o + i) * 3 + 1] = ca.getY(i) * k; C[(o + i) * 3 + 2] = ca.getZ(i) * k; } else { C[(o + i) * 3] = col.r * k; C[(o + i) * 3 + 1] = col.g * k; C[(o + i) * 3 + 2] = col.b * k; } W[o + i] = w; }
    if (g.index) { const ix = g.index.array; for (let t = 0; t < ix.length; t += 3) { I[oi++] = ix[t] + o; I[oi++] = ix[t + (flip ? 2 : 1)] + o; I[oi++] = ix[t + (flip ? 1 : 2)] + o; } }
    else for (let t = 0; t < pa.count; t += 3) { I[oi++] = o + t; I[oi++] = o + t + (flip ? 2 : 1); I[oi++] = o + t + (flip ? 1 : 2); }
    o += pa.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.setAttribute('fabW', new THREE.BufferAttribute(W, 1)); out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out; }

// ---------------------------------------------------------------- relief
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _q = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0);
/* a tube along a path [[x,y,z, nx,ny,nz], ...] (n: the surface's outward normal there; the tube sits half in it): piping, cords */
export function tube(pts, r, closed = true, k = LO ? 4 : 5) { const m = pts.length, seg = closed ? m : m - 1, P = [], N = [], I = [];
  for (let i = 0; i < m; i++) { const a = pts[i], b = pts[closed ? (i + 1) % m : Math.min(m - 1, i + 1)], z = pts[closed ? (i - 1 + m) % m : Math.max(0, i - 1)];
    _t1.set(b[0] - z[0], b[1] - z[1], b[2] - z[2]).normalize(); _n.set(a[3], a[4], a[5]); _n.addScaledVector(_t1, -_n.dot(_t1)).normalize(); _t2.crossVectors(_t1, _n);
    for (let j = 0; j < k; j++) { const an = j / k * TAU, cx = Math.cos(an), sx = Math.sin(an); _q.set(0, 0, 0).addScaledVector(_n, cx).addScaledVector(_t2, sx);
      P.push(a[0] + _n.x * r * 0.55 + _q.x * r, a[1] + _n.y * r * 0.55 + _q.y * r, a[2] + _n.z * r * 0.55 + _q.z * r); N.push(_q.x, _q.y, _q.z); } }
  for (let i = 0; i < seg; i++) { const i2 = (i + 1) % m; for (let j = 0; j < k; j++) { const j2 = (j + 1) % k, a = i * k + j, b = i * k + j2, c = i2 * k + j, d = i2 * k + j2; I.push(a, b, c, b, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
/* a cushion: a rounded box (w × h × d, edge radius r) on enough of a grid that its relief is real.
   o.sag: the top crowned, its edges this much lower (the middle stays at full height: a seat stays where it was); o.bulge: the boxing
   pushed out at mid-height; o.dimple [[x, z, radius, depth]]: sat in; o.tuft {f: face axis 'x'|'-x'|'y'..., b: [[a, b]...] button spots
   in that face's (other two axes) coordinates, depth, r, link: pleats between buttons closer than this}; o.pipe: ['y', '-x', ...] faces
   whose seam all round gets a cord (o.pr its radius); o.open: faces left off (against a wall or the floor, never seen).
   Returns {g, pipes: [geometry], buttons: [[x, y, z, nx, ny, nz]]} in the cushion's own frame */
export function cushion(w, h, d, r, o = {}) { const st = (o.step || 0.035) * (LO ? 1.8 : 1), sx = Math.max(2, Math.round(w / st)), sy = Math.max(2, Math.round(h / (o.stepY || st))), sz = Math.max(2, Math.round(d / st));
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz); const FACES = ['x', '-x', 'y', '-y', 'z', '-z'];
  if (o.open && o.open.length) { const keep = [], ix = g.index.array; for (const gr of g.groups) if (!o.open.includes(FACES[gr.materialIndex])) for (let i = gr.start; i < gr.start + gr.count; i++) keep.push(ix[i]); g.setIndex(keep); g.clearGroups(); }
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, W2 = w / 2, H2 = h / 2, D2 = d / 2, B = new Float64Array(6);
  const ax = f => ({ x: [0, 1], '-x': [0, -1], y: [1, 1], '-y': [1, -1], z: [2, 1], '-z': [2, -1] })[f];
  const base = (x, y, z) => { const cx = Math.max(-hx, Math.min(hx, x)), cy = Math.max(-hy, Math.min(hy, y)), cz = Math.max(-hz, Math.min(hz, z)); let dx = x - cx, dy = y - cy, dz = z - cz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; B[0] = cx + dx * r; B[1] = cy + dy * r; B[2] = cz + dz * r; B[3] = dx; B[4] = dy; B[5] = dz; };
  const TU = o.tuft, tA = TU ? ax(TU.f) : null, links = [];
  if (TU) { const L = TU.link || 0; for (let i = 0; i < TU.b.length; i++) for (let j = i + 1; j < TU.b.length; j++) { const p = TU.b[i], q = TU.b[j]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < L) links.push([p, q]); } }
  const D = (px, py, pz, nx, ny, nz) => { let s = 0; const nn = [nx, ny, nz], pp = [px, py, pz];
    if (o.sag && ny > 0) { const a = Math.min(1, Math.abs(px) / W2), b = Math.min(1, Math.abs(pz) / D2); s -= o.sag * (1 - (1 - a * a * a) * (1 - b * b * b)) * ny; }
    if (o.bulge) { const side = 1 - ny * ny, ty = py / H2, al = Math.max(Math.abs(nx) > Math.abs(nz) ? Math.abs(pz) / D2 : Math.abs(px) / W2, 0); s += o.bulge * side * (1 - ty * ty) * (1 - al ** 6); }
    if (o.dimple) for (const [dx, dz, rr, dd] of o.dimple) s -= dd * Math.exp(-((px - dx) ** 2 + (pz - dz) ** 2) / (rr * rr)) * Math.max(0, ny);
    if (TU) { const wf = Math.max(0, nn[tA[0]] * tA[1]); if (wf > 0) { const i1 = (tA[0] + 1) % 3, i2 = (tA[0] + 2) % 3, a = pp[i1], b = pp[i2]; let t = 0;
      for (const [ba, bb] of TU.b) t += Math.exp(-((a - ba) ** 2 + (b - bb) ** 2) / (TU.r * TU.r));
      for (const [p, q] of links) { const vx = q[0] - p[0], vy = q[1] - p[1], l2 = vx * vx + vy * vy, u = Math.max(0, Math.min(1, ((a - p[0]) * vx + (b - p[1]) * vy) / l2)), ex = a - p[0] - vx * u, ey = b - p[1] - vy * u; t += 0.45 * Math.exp(-(ex * ex + ey * ey) / (TU.r * TU.r * 0.2)) * Math.sin(u * PI) ** 0.5; }
      s -= TU.depth * Math.min(1.2, t) * wf; s += (TU.puff || 0) * wf; } }
    return s; };
  const S = (x, y, z, out) => { base(x, y, z); const s = D(B[0], B[1], B[2], B[3], B[4], B[5]); out.set(B[0] + B[3] * s, B[1] + B[4] * s, B[2] + B[5] * s); return out; };
  const p = g.attributes.position, nrm = g.attributes.normal, e = 0.004;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); base(x, y, z); _n.set(B[3], B[4], B[5]); const bx = B[0], by = B[1], bz = B[2];
    _t1.crossVectors(_n, Math.abs(_n.y) < 0.9 ? _UP : _X).normalize(); _t2.crossVectors(_n, _t1);
    S(bx + _t1.x * e, by + _t1.y * e, bz + _t1.z * e, _a); S(bx - _t1.x * e, by - _t1.y * e, bz - _t1.z * e, _b); S(bx + _t2.x * e, by + _t2.y * e, bz + _t2.z * e, _c); S(bx - _t2.x * e, by - _t2.y * e, bz - _t2.z * e, _d);
    _a.sub(_b); _c.sub(_d); _q.crossVectors(_a, _c).normalize(); if (_q.dot(_n) < 0) _q.negate(); S(x, y, z, _a); p.setXYZ(i, _a.x, _a.y, _a.z); nrm.setXYZ(i, _q.x, _q.y, _q.z); }
  /* the seams: all round a face, where it turns into the boxing (45° round the edge), following the relief */
  const pipes = [];
  for (const f of o.pipe || []) { const [k0, sg] = ax(f), k1 = (k0 + 1) % 3, k2 = (k0 + 2) % 3, hh = [hx, hy, hz], h1 = hh[k1], h2 = hh[k2], c45 = Math.SQRT1_2, pts = [];
    const ring = []; const nS = l => Math.max(2, Math.round(l / (LO ? 0.06 : 0.03)));
    for (const [a0, b0, a1, b1, da, db] of [[-h1, -h2, h1, -h2, 0, -1], [h1, -h2, h1, h2, 1, 0], [h1, h2, -h1, h2, 0, 1], [-h1, h2, -h1, -h2, -1, 0]]) {
      const ns = nS(Math.hypot(a1 - a0, b1 - b0)); for (let i = 0; i < ns; i++) { const t = i / ns; ring.push([a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, da, db]); }
      const cn = LO ? 3 : 5, ang0 = Math.atan2(db, da); for (let i = 0; i < cn; i++) { const an = ang0 + (i / cn) * PI / 2; ring.push([a1, b1, Math.cos(an), Math.sin(an)]); } }
    for (const [a, b, da, db] of ring) { const q = [0, 0, 0], nq = [0, 0, 0]; q[k0] = sg * hh[k0] + sg * r * c45; nq[k0] = sg * c45; q[k1] = a + da * r * c45; nq[k1] = da * c45; q[k2] = b + db * r * c45; nq[k2] = db * c45;
      S(q[0], q[1], q[2], _a); pts.push([_a.x, _a.y, _a.z, nq[0], nq[1], nq[2]]); }
    pipes.push(tube(pts, o.pr || 0.0045)); }
  const buttons = []; if (TU) for (const [ba, bb] of TU.b) { const [k0, sg] = tA, q = [0, 0, 0]; q[k0] = sg * ([hx, hy, hz][k0] + r); q[(k0 + 1) % 3] = ba; q[(k0 + 2) % 3] = bb; S(q[0], q[1], q[2], _a); const nq = [0, 0, 0]; nq[k0] = sg; buttons.push([_a.x, _a.y, _a.z, ...nq]); }
  g.computeBoundingSphere(); return { g, pipes, buttons }; }
/* a pillow at its real size (t thick along x, h tall, wd wide along z): plump in the middle, thin at the seam, the corners pinched; o.pipe: a
   cord all round the seam (its radius); o.button: a button's dimple in the middle of both faces (its depth, as a share of the thickness) */
const PC = new Map();
export function pillow(t, h, wd, o = {}) { const key = [t, h, wd, o.pipe || 0, o.button || 0].join(); if (PC.has(key)) return PC.get(key);
  const sy = LO ? 8 : 14, sz = LO ? 8 : 14, q = new THREE.BoxGeometry(t, h, wd, LO ? 2 : 4, sy, sz), p = q.attributes.position;
  for (let k = 0; k < p.count; k++) { const y = p.getY(k) * 2 / h, z = p.getZ(k) * 2 / wd; let f = (1 - 0.75 * y ** 4) * (1 - 0.75 * z ** 4); if (o.button) f *= 1 - o.button * Math.exp(-(y * y + z * z) / 0.045);
    p.setX(k, p.getX(k) * f); p.setY(k, p.getY(k) * (1 - 0.06 * z * z)); p.setZ(k, p.getZ(k) * (1 - 0.06 * y * y)); }
  q.computeVertexNormals(); const out = { g: q, pipe: null };
  if (o.pipe) { const pts = [], ns = LO ? 12 : 22; for (const [y0, z0, y1, z1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < ns; i++) { const u = i / ns, y = y0 + (y1 - y0) * u, z = z0 + (z1 - z0) * u;
      const Y = y * h / 2 * (1 - 0.06 * z * z), Z = z * wd / 2 * (1 - 0.06 * y * y), ny = y0 === y1 ? y0 : 0, nz = z0 === z1 ? z0 : 0; pts.push([0, Y, Z, 0, ny, nz]); }
    out.pipe = tube(pts, o.pipe); }
  PC.set(key, out); return out; }
/* channel tufting, a heightfield panel: w wide (x) and h tall (y, from 0), its top corners cut by ch, n channels, standing up to `puff` off
   its backing (z) and back to it all round its edge; the valleys between the channels a share `val` of the way down */
export function channel(w, h, ch, n, puff, val = 0.62) { const nx = (LO ? 4 : 8) * n, ny = LO ? 16 : 30, g = new THREE.PlaneGeometry(w, h, nx, ny); g.translate(0, h / 2, 0); const p = g.attributes.position;
  const inside = (x, y) => { const ax = Math.abs(x); return Math.min(w / 2 - ax, y, h - y, (w / 2 + h - ch - ax - y) * Math.SQRT1_2); };
  const Z = (x, y) => { const d = inside(x, y); if (d <= 0) return 0; const e = Math.min(1, d / 0.05), s = Math.abs(Math.sin(PI * (x + w / 2) * n / w)); return puff * Math.sqrt(e * (2 - e)) * (1 - val + val * Math.pow(s, 0.45)); };
  const N = []; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const ax = Math.abs(x), over = ax + y - (w / 2 + h - ch); if (over > 0) { x -= Math.sign(x) * over / 2; y -= over / 2; }
    const z = Z(x, y), e = 0.004, gx = (Z(x + e, y) - Z(x - e, y)) / (2 * e), gy = (Z(x, y + e) - Z(x, y - e)) / (2 * e), l = Math.hypot(gx, gy, 1); p.setXYZ(i, x, y, z); N.push(-gx / l, -gy / l, 1 / l); }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.deleteAttribute('uv'); g.computeBoundingSphere(); return g; }
/* a cloth over a profile: prof [[s, y], ...] a polyline across the thing it lies on (s the across axis, its outward side on the left as it
   runs), swept along the other axis from a0 to a1; `th` off the surface, soft folds growing down the hanging ends, a fringe on both.
   swap: the across axis is x (else z). Positions in the flat's frame, y without FY */
export function sheetOver(prof, a0, a1, o = {}) { const th = o.th || 0.01, na = LO ? 14 : 28, L = [0]; for (let i = 1; i < prof.length; i++) L.push(L[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const tot = L[L.length - 1], fr = o.fringe || 0.03, ns = Math.max(8, Math.round(tot / (LO ? 0.03 : 0.015))), top = o.top ?? tot / 2, P = [], I = [];
  const at = s => { s = Math.max(0, Math.min(tot, s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), a = prof[i - 1], b = prof[i], ts = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(ts, ty) || 1; return [a[0] + ts * t, a[1] + ty * t, -ty / l, ts / l]; };
  const rows = []; for (let j = -2; j <= ns + 2; j++) rows.push(j < 0 ? j / 2 * fr : j > ns ? tot + (j - ns) / 2 * fr : j / ns * tot);
  for (const s of rows) for (let i = 0; i <= na; i++) { const a = a0 + (a1 - a0) * i / na, [ps, py, nS, nY] = at(s), hang = Math.max(0, Math.abs(s - top) - 0.06), fo = Math.min(1, hang * 5) * (o.fold || 0.012) * (0.5 + 0.5 * Math.sin(a * 37 + s * 4 + 1.3)), ex = s < 0 ? -s : s > tot ? s - tot : 0;
    const fz = ex > 0 && i % 2 ? -ex * 0.35 : 0;/* (the fringe: every other strand a little shorter) */ let S = ps + nS * (th + fo), Y = py + nY * (th + fo) - (ex > 0 ? ex + fz : 0); if (ex > 0) S = (s < 0 ? prof[0][0] : prof[prof.length - 1][0]) + nS * (th + fo);
    P.push(...(o.swap ? [S, Y, a] : [a, Y, S])); }
  const W = na + 1; for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < na; i++) { const A = r * W + i, Bq = A + 1, C = A + W, Dq = C + 1; if (o.swap) I.push(A, Bq, C, Bq, Dq, C); else I.push(A, C, Bq, Bq, C, Dq); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/* the weaves, built while nothing else is going on, so the first time home the sofa is ready (and a test can ask for it: fabricTex()) */
try { (window.requestIdleCallback || (f => setTimeout(f, 4000)))(() => fabricTex(), { timeout: 20000 }); } catch (e) {}
