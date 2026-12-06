// ============================================================================
//  Night facade lighting (2026-12-06, the owner's photos of Old Montréal at night):
//  · UPLIGHTS: about two old stone buildings in three, in the Old Port and Old Montréal, get floodlights at their feet: warm white-gold
//    washes rising up the piers to the cornice (most), short red or pink pools at the foot of each pier (a few), a rare cool blue.
//    Newer buildings (glass, towers, the modern blocks) stay as they are. One merged additive mesh, a quad hugging the wall at each pier
//    (on the dressed skin or the city model's wall where there is one), the light worked out in the fragment shader: no real lights.
//  · LED TOWERS: five downtown towers behind Place Ville Marie, toward the mountain, rebuilt as real towers (setbacks, crowns, masts with
//    red aviation lights; dark glass catching the sky, sparse lit offices) with LEDs on part of each only, each its own quiet show that
//    rests at times (a crown band, mullion strips with a rising line, one face's slow wave, lit edges, a sparse twinkle), stepped at
//    12 frames a second like a real screen, soft and hazed with distance. One mesh, one shader; their colours kept in every look (core.js SIGNMASK).
//  Both fade in at dusk with the street lamps (daytime.js TOD.lampK), each building at its own moment, and are hidden by day.
//  window.__facade: info(), the meshes, and K (an override of the night weight, for tests: __facade.K=1).
// ============================================================================
import { THREE, scene, camera, SIGNMASK } from './core.js';
import { AUDIT, OFS, X0, X1, Z0, Z1, APT } from './world.js';
import { Q } from './quality.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const OLDKEY = new Set(['grey', 'greyB', 'neoclassic', 'rubble', 'ochre', 'redbrick']), OLDIF = new Set(['brick', 'loft']);/* (2026-12-06, the owner: old buildings only: brick and lofts only when mapped as heritage, no 'stone2' office fronts) */
/* colours (linear, before the look): warm white-gold, amber, pale gold, red, pink, cool blue */
const WARM = [[1.0, 0.78, 0.46], [1.0, 0.7, 0.36], [1.0, 0.85, 0.6]], RED = [[1.0, 0.16, 0.12], [1.0, 0.24, 0.3]], PINK = [[1.0, 0.3, 0.55]], BLUE = [[0.35, 0.55, 1.0]];
const UK = { value: 0 }, LT = { value: 0 }, LK = { value: 0 };
let WASH = null, LED = null; const INFO = { buildings: 0, lit: 0, facades: 0, quads: 0, styles: {} };

// ---------------------------------------------------------------- uplights
/* each building picked once by its id: ~40 % stay dark; of the rest most warm (a tall wash, some short pools), ~14 % red or pink pools, ~4 % blue */
function styleOf(b) {
  const id = +b.id || (b.cx * 7.31 + b.cz * 3.17), r = h1(id * 0.731), s = h1(id * 1.913 + 4.1), c = h1(id * 2.377 + 9.3);
  if (r < 0.4) return null;/* (2026-12-06: ~15 % fewer) */ if (Q.low && r < 0.62) return null;/* (low: about a third lit) */
  if (s < 0.1) return { kind: 1, col: RED[c < 0.6 ? 0 : 1], gain: 1.15 };
  if (s < 0.15) return { kind: 1, col: PINK[0], gain: 1.1 };
  if (s < 0.19) return { kind: 0, col: BLUE[0], gain: 0.8 };
  if (s < 0.33) return { kind: 1, col: WARM[c < 0.5 ? 1 : 0], gain: 1.0 };
  return { kind: 0, col: WARM[Math.floor(c * 3)], gain: 0.75 + 0.35 * h1(id * 3.1) };
}
function oldBuilding(F) {
  const b = F.b; if (!b || b.newer || b._vsp || b.skybridge || b._domo || !(OLDKEY.has(b.key) || (b.hist && OLDIF.has(b.key)))) return false;
  if (F.len < 3) return false; if (b.zone === 'old' || b.hist) return true;
  return b.zone === 'port' && (!AUDIT.inPlay || AUDIT.inPlay(F.mx, F.mz));
}
/* how far the wall really stands from the facade line here (the dressed skin, the city model's wall, or our own shell) */
function wallOff(x, z, y, nx, nz) {
  let o = AUDIT.coverOff ? AUDIT.coverOff(x, z, y, nx, nz, 2.5) : null; if (o !== null && o !== undefined && isFinite(o)) return o;
  try { o = AUDIT.cityFront ? AUDIT.cityFront(x, z, nx, nz) : -9; } catch (e) { o = -9; } return o > -9 ? o : 0;
}
function buildWash() {
  const FS = AUDIT.FACADES || []; const pos = [], col = [], lp = [], idx = []; const seen = new Set();
  /* 650 Rue Wellington (DOMO, the flat's building, a modern condo with its new street door: domoentrance.js): never washed */
  const dm = APT && APT.door; if (dm) for (const F of FS) { const px = dm[0] - F.ax, pz = dm[1] - F.az, u = clamp(px * F.tx + pz * F.tz, 0, F.len); if (Math.hypot(px - F.tx * u, pz - F.tz * u) < 8 && F.b) F.b._domo = 1; }
  for (const F of FS) {
    if (!oldBuilding(F)) continue; const b = F.b; if (!seen.has(b)) { seen.add(b); INFO.buildings++; }
    const st = b._fl === undefined ? (b._fl = styleOf(b)) : b._fl; if (!st) continue;
    const thr = h1((+b.id || 1) * 0.177) * 0.55;/* (each building on at its own moment of dusk) */
    let top = NaN; try { if (AUDIT.eaveAt) top = AUDIT.eaveAt(F.mx, F.mz, F.nx, F.nz); } catch (e) { } const g0 = F.gy; if (!isFinite(top) || top < g0 + 4 || top > g0 + 60) top = g0 + F.H; if (top - g0 < 6) continue;/* (a city-model building's own shell is a 4 m stub: its height is the city wall's eave) */
    const Hf = clamp(top - g0, 4, 42), k = Math.max(1, Math.round(F.len / 4.2)), m = F.len / k;
    const Hq = st.kind === 1 ? Math.min(Hf, 7) : Hf;
    INFO.facades++; INFO.styles[st.kind + ':' + st.col.join(',')] = (INFO.styles[st.kind + ':' + st.col.join(',')] || 0) + 1;
    for (let i = 0; i <= k; i++) {
      const u = i * m, ua = Math.max(0, u - m / 2), ub = Math.min(F.len, u + m / 2); if (ub - ua < 0.3) continue;
      const px = F.ax + F.tx * u, pz = F.az + F.tz * u; const gy = OFS(px + F.nx * 1.5, pz + F.nz * 1.5);
      const gy2 = isFinite(gy) && Math.abs(gy - g0) < 3 ? gy : g0;
      const o = wallOff(px, pz, gy2 + 2, F.nx, F.nz) + 0.14; if (o < -1.6 || o > 5.8) continue;
      const y0 = gy2 - 0.25, y1 = gy2 + Hq;
      const v0 = pos.length / 3;
      for (const [uu, yy] of [[ua, y0], [ub, y0], [ub, y1], [ua, y1]]) {
        pos.push(F.ax + F.tx * uu + F.nx * o, yy, F.az + F.tz * uu + F.nz * o); col.push(st.col[0] * st.gain, st.col[1] * st.gain, st.col[2] * st.gain);
        lp.push(uu - u, yy - gy2, top - gy2, st.kind * 2 + thr);
      }
      idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); INFO.quads++;
    }
  }
  for (const b of seen) if (b._fl) INFO.lit++;
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('lp', new THREE.Float32BufferAttribute(lp, 4)); g.setIndex(idx); g.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uK: UK }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: `attribute vec4 lp;varying vec4 vL;varying vec3 vC;varying float vD;uniform float uK;
      void main(){vL=lp;float thr=lp.w-floor(lp.w/2.0)*2.0;vC=color*smoothstep(thr,thr+0.25,uK);vec4 mv=modelViewMatrix*vec4(position,1.0);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec4 vL;varying vec3 vC;varying float vD;
      void main(){float d=abs(vL.x),v=max(vL.y,0.0),H=vL.z;bool pool=vL.w>=1.999;float I;
        if(pool){float sg=0.3+v*0.16;float beam=exp(-d*d/(sg*sg));I=beam*exp(-v/2.3)*1.5+exp(-v*1.4)*exp(-d*d/0.07)*2.0;}
        else{float sg=min(0.5+v*0.16,1.7);float beam=exp(-d*d/(sg*sg));float hk=v/max(H,1.0);
          I=beam*(0.95/(1.0+v*0.09))+exp(-v*0.8)*exp(-d*d/0.12)*1.1;/* the beam up the pier, a hot spot at its foot */
          I+=0.16*exp(-v/5.0)+0.07;/* the wall between the piers, faint */
          I+=smoothstep(H-2.2,H-0.3,v)*(1.0-smoothstep(H-0.3,H,v))*0.42*(0.5+0.5*beam);/* the cornice catching it */
          I*=1.0-smoothstep(H-0.05,H+0.05,v);}
        I*=1.0-smoothstep(500.0,900.0,vD);
        gl_FragColor=vec4(vC*I*0.34,1.0);}/* (2026-12-06, the owner: subtle, a soft glow grazing the stone: 0.85 was too bright) */`,
    vertexColors: true,
  });
  const me = new THREE.Mesh(g, mat); me.matrixAutoUpdate = false; me.renderOrder = 2; me.visible = false; me.userData.noFig = true; scene.add(me); return me;
}

// ---------------------------------------------------------------- the LED towers
/* the far city's towers (data/city3d/farcity.*: clusters of its 4 m cells over 100 m, behind PVM toward Mount Royal): x, z, width, depth, turn
   (degrees), base and height as in the data (exaggerated here as world.js does). Each is rebuilt as a real tower over its cells: the shaft on
   the cells' footprint up past their top, then setbacks, a chamfered or stepped crown, and on some a mast with a red aviation light.
   k: its full height over the data's; show: what its LEDs do (round 3, 2026-12-06, the owner: "still artificial": less screen, more building) */
const TOWERS = [
  { x: -1124, z: 52, w: 48, d: 48, r: 0, b: 21.1, h: 143, k: 1.38, show: 0, crown: 'chamfer', mast: 1 },/* a lit crown band, slow white-to-blue */
  { x: -1226.3, z: 56.4, w: 56.7, d: 47.7, r: 34, b: 22.5, h: 107, k: 1.5, show: 1, crown: 'step', mast: 0 },/* LED strips up some mullions, a line of light rising */
  { x: -1145.4, z: 231.1, w: 45.6, d: 46.6, r: 34, b: 20.6, h: 137, k: 1.45, show: 2, crown: 'chamfer', mast: 2 },/* one face: a slow soft wave */
  { x: -1259.6, z: 264.7, w: 61.7, d: 44.6, r: 31, b: 21.6, h: 121, k: 1.3, show: 3, crown: 'step', mast: 0 },/* its edges drawn in warm white */
  { x: -1425.4, z: 257.9, w: 57.6, d: 38.4, r: 37, b: 25.6, h: 127, k: 1.42, show: 4, crown: 'chamfer', mast: 1 },/* a sparse twinkle up high */
];
const farK = (x, z) => { const dx = Math.max(X0 - x, 0, x - X1), dz = Math.max(Z0 - z, 0, z - Z1); return smooth(250, 1200, Math.hypot(dx, dz)); };
function buildLED() {
  const pos = [], nor = [], fa = [], tw = [], idx = [];
  for (const T of TOWERS) {
    const f = farK(T.x, T.z), base = (T.b + 1) * (1 + f) - 1, ex = 1 + 0.5 * f, cells = T.h * ex + 1, H = T.h * T.k * ex;/* (cells: the far city's own boxes' top, which the shaft must clear) */
    const a = T.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => [T.x + u * c - v * s, T.z + u * s + v * c];
    /* a quad: corners p0..p3 [x,y,z], its normal, fa = (u along the face, y above the base, face width, tier), tw = (show, face, kind, height) */
    const quad = (P4, n, F, Wf, tier, face, kind) => { const v0 = pos.length / 3; P4.forEach((p, q) => { pos.push(p[0], p[1], p[2]); nor.push(...n); fa.push(F[q][0], F[q][1], Wf, tier * 1000 + Math.min(999, F[3][1])); tw.push(T.show, face, kind, H); }); idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); };
    /* a box's four walls between y0 and y1 (above the base), half sizes hw, hd */
    const walls = (hw, hd, y0, y1, tier, kind) => { const R = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
      for (let i = 0; i < 4; i++) { const A = R[i], B = R[(i + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]); const pa = at(...A), pb = at(...B);
        const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, ml = Math.hypot(mx, mz), nx = (mx * c - mz * s) / ml, nz = (mx * s + mz * c) / ml;
        quad([[pa[0], base + y0, pa[1]], [pb[0], base + y0, pb[1]], [pb[0], base + y1, pb[1]], [pa[0], base + y1, pa[1]]], [nx, 0, nz], [[0, y0], [L, y0], [L, y1], [0, y1]], L, tier, i + (nx > 0.4 ? 10 : 0), kind); } };/* (face +10: it looks east, toward the Old Port) */
    const cap = (hw, hd, y) => { const R = [[-hw, -hd], [-hw, hd], [hw, hd], [hw, -hd]].map(q => at(...q)); quad(R.map(p => [p[0], base + y, p[1]]), [0, 1, 0], R.map(() => [0, y]), 1, 9, 0, 3); };
    const hw = T.w / 2 + 1.2, hd = T.d / 2 + 1.2, y1 = Math.max(cells + 2, H * 0.62), y2 = y1 + (H - y1) * 0.45, y3 = y1 + (H - y1) * 0.75;
    walls(hw, hd, 0, y1, 0, 0); cap(hw, hd, y1);
    const i1 = Math.min(hw, hd) * 0.12, h1 = hw - i1, d1 = hd - i1; walls(h1, d1, y1, y2, 1, 0); cap(h1, d1, y2);/* the first setback */
    const i2 = Math.min(h1, d1) * 0.14, h2 = h1 - i2, d2 = d1 - i2; walls(h2, d2, y2, y3, 2, 0);
    if (T.crown === 'chamfer') {/* a crown sloping in to a small flat top */const ch = Math.min(h2, d2) * 0.38, R0 = [[-h2, -d2], [h2, -d2], [h2, d2], [-h2, d2]], R1 = [[-h2 + ch, -d2 + ch], [h2 - ch, -d2 + ch], [h2 - ch, d2 - ch], [-h2 + ch, d2 - ch]];
      for (let i = 0; i < 4; i++) { const A = R0[i], B = R0[(i + 1) % 4], C = R1[(i + 1) % 4], D = R1[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]), pa = at(...A), pb = at(...B), pc = at(...C), pd = at(...D);
        const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, ml = Math.hypot(mx, mz), nh = Math.cos(0.6);
        quad([[pa[0], base + y3, pa[1]], [pb[0], base + y3, pb[1]], [pc[0], base + H, pc[1]], [pd[0], base + H, pd[1]]], [(mx * c - mz * s) / ml * nh, Math.sin(0.6), (mx * s + mz * c) / ml * nh], [[0, y3], [L, y3], [L - ch, H], [ch, H]], L, 3, i, 2); }
      cap(h2 - ch, d2 - ch, H); }
    else { cap(h2, d2, y3); const i3 = Math.min(h2, d2) * 0.3; walls(h2 - i3, d2 - i3, y3, H, 3, 2); cap(h2 - i3, d2 - i3, H); }/* a stepped crown: a last, narrower drum */
    if (T.mast) { const mh = T.mast === 2 ? 34 : 18, mw = T.mast === 2 ? 0.9 : 1.3; walls(mw, mw, H, H + mh, 4, 4); cap(mw, mw, H + mh); walls(0.9, 0.9, H + mh, H + mh + 1.6, 5, 5); cap(0.9, 0.9, H + mh + 1.6); }
    else { walls(0.8, 0.8, H, H + 1.4, 5, 5); cap(0.8, 0.8, H + 1.4); }/* (the aviation light on the roof itself) */
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('fa', new THREE.Float32BufferAttribute(fa, 4)); g.setAttribute('tw', new THREE.Float32BufferAttribute(tw, 4)); g.setIndex(idx); g.computeBoundingSphere();
  /* kind: 0 wall, 2 crown, 3 roof, 4 mast, 5 aviation light */
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: LT, uK: LK }, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 fa;attribute vec4 tw;varying vec4 vF;varying vec4 vT;varying float vD;varying vec3 vN;varying vec3 vW;
      void main(){vF=fa;vT=tw;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.0);
        if(tw.z>4.5){float dc=length(cameraPosition-w.xyz);w.xyz+=vN*max(0.0,dc*0.0016-0.8);}/* (the aviation light swells with distance: a point of red seen from the Old Port, as the real ones are) */
        vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uT,uK;varying vec4 vF;varying vec4 vT;varying float vD;varying vec3 vN;varying vec3 vW;
      float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      /* a box-filtered row of stripes (width w of each period, x in periods, fw the pixel's footprint in periods): exact cover, so fine
         detail averages out at a distance instead of shimmering */
      float fp(float x,float w,float fw){fw=max(fw*1.5,0.003);float a=x-fw*0.5,b=x+fw*0.5;return ((floor(b)*w+min(fract(b),w))-(floor(a)*w+min(fract(a),w)))/fw;}
      /* a line of light (metres): never thinner than a pixel, so far off it stays a fine line, as a real one does through the haze */
      float ln(float x,float per,float w,float fwm){return fp(x/per,min(max(w,fwm)/per,0.9),fwm/per);}
      float line(float x,float w,float fwm){w=max(w,fwm);float f=max(fwm*1.5,1e-3);return (clamp(x+f*0.5,0.0,w)-clamp(x-f*0.5,0.0,w))/f;}/* (one line, [0,w] metres) */
      vec3 soft(float h){vec3 c=clamp(abs(fract(h+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0)-1.0,0.0,1.0);return mix(vec3(1.0,0.95,0.88),c,0.3);}/* (LEDs from far: near white, a gentle hue) */
      void main(){float u=vF.x,y=vF.y,Wf=vF.z,tier=floor(vF.w/1000.0),ttop=vF.w-tier*1000.0,show=vT.x,face=vT.y,kind=vT.z,H=vT.w;float fu=fwidth(u),fy=fwidth(y);
        float t=floor(uT*12.0)/12.0;/* a screen's own frame rate: the content steps at 12 a second */
        float hz=1.0-exp(-vD/2400.0),att=exp(-vD/9000.0);vec3 haze=vec3(0.06,0.075,0.11);
        if(kind>4.5){/* the aviation light: a slow red flash */float b=smoothstep(0.0,0.08,fract(uT/1.7))*(1.0-smoothstep(0.18,0.45,fract(uT/1.7)));gl_FragColor=vec4(mix(vec3(2.4,0.12,0.06)*(0.4+0.6*b)*uK,haze,hz*0.3),1.0);return;}
        if(kind>2.5){gl_FragColor=vec4(mix(vec3(0.022,0.024,0.03),haze,hz*0.6),1.0);return;}/* roofs and the mast: dark */
        /* THE BUILDING: dark glass catching a little of the sky and the city's glow, mullions every 1.5 m, floor slabs every 3.8 m darker still,
           a few offices lit, warm, and fewer cool */
        vec3 V=normalize(cameraPosition-vW);float fr=0.12+0.55*pow(1.0-abs(dot(normalize(vN),V)),2.0);
        vec3 refl=mix(vec3(0.11,0.075,0.05),vec3(0.035,0.05,0.085),smoothstep(0.0,0.7,y/H));/* (the city's orange low down, the night sky higher) */
        float mul=fp(u/1.5+0.067,0.133,fu/1.5),slab=fp(y/3.8,0.2,fy/3.8);float fl=floor(y/3.8),bay=floor(u/1.5);
        float hO=hsh(vec2(bay+show*31.0+face*7.0,fl+tier*41.0)),near=1.0-smoothstep(0.6,2.2,fy/3.8);
        vec3 offc=(step(0.972,hO)*vec3(1.0,0.8,0.52)*0.13+step(0.993,hO)*(1.0-step(0.972,hO))*vec3(0.7,0.85,1.0)*0.18)*mix(2.2,1.0,near);/* (each a pane up close; far a speckle of points, a little brighter so the haze leaves them) */
        vec3 o=vec3(0.02,0.025,0.036)+refl*fr*4.0+offc*uK;o=mix(o,vec3(0.03,0.032,0.038),mul*0.8);o=mix(o,vec3(0.006,0.007,0.009),slab);
        if(y<9.0&&tier<0.5){float lob=1.0-smoothstep(5.0,5.6,y);o=mix(o,vec3(0.5,0.42,0.3)*0.4,lob*(1.0-mul));}/* the lobby, lit behind its glass */
        /* THE LEDS: each tower its own quiet show, on part of the building only, and not all the time (each rests a while in its cycle) */
        float cyc=70.0+show*17.0,ph=fract((uT+show*29.0)/cyc),duty=0.55+0.06*show;float act=smoothstep(0.0,0.05,ph)*(1.0-smoothstep(duty,duty+0.05,ph));
        vec3 L=vec3(0.0);float dots=fp(u/0.3+0.25,0.45,fu/0.3)*fp(y/0.3+0.25,0.45,fy/0.3);
        if(show<0.5){/* a crown band: the top tiers' glass, a slow drift from warm white to pale blue */if(tier>1.5){float g=0.5+0.5*sin(y*0.025-t*0.06);L=soft(0.58+0.06*g)*(0.3+0.35*g)*dots*9.0*(1.0-mul)*(1.0-slab);}}
        else if(show<1.5){/* LED strips up every third mullion of the shaft, a short line of light climbing each now and then */if(tier<1.5){float st=ln(u+0.75,4.5,0.14,fu);float k=floor((u+0.75)/4.5);float sp=9.0+hsh(vec2(k,face))*6.0,hd=mod(t*sp+hsh(vec2(face,k))*900.0,H*1.8);float seg=exp(-pow((y-hd)/7.0,2.0));L=vec3(0.82,0.9,1.0)*st*(0.4+1.6*seg);}}
        else if(show<2.5){/* one face only, the one toward the Old Port: a slow soft wave */if(face>9.5&&tier<2.5){float w=0.5+0.5*sin(y*0.022+u*0.015-t*0.09);L=soft(0.55+0.12*sin(t*0.013+y*0.004))*(0.18+0.45*w)*dots*12.0*(1.0-mul)*(1.0-slab);}}
        else if(show<3.5){/* its edges: each tier's corners and roof line drawn in warm white, breathing slowly */float e=max(max(line(u,0.25,fu),line(Wf-u,0.25,fu)),line(ttop-y,0.3,fy));
          L=vec3(1.0,0.86,0.66)*e*(1.5+0.3*sin(t*0.4));}
        else{/* a sparse twinkle over the upper half, each light its own slow pulse */if(y>H*0.45){vec2 cl=vec2(floor(u/1.5)+face*97.0,floor(y/1.9));float r=hsh(cl);if(r<0.12){float p=fract(t/(3.0+r*60.0)+hsh(cl+3.1));float b=exp(-p*6.0);
          float sp=line(u-(floor(u/1.5)+0.5)*1.5+0.15,0.3,fu)*line(y-(floor(y/1.9)+0.5)*1.9+0.15,0.3,fy);L=vec3(1.0,0.93,0.8)*b*sp*2.6;}}}
        L*=act*uK*att;L*=mix(vec3(1.0),vec3(0.8,0.88,1.05),hz);
        o=mix(o,haze,hz*0.55)+L;
        gl_FragColor=vec4(o,1.0);}`
  });
  const me = new THREE.Mesh(g, mat); me.matrixAutoUpdate = false; me.visible = false; me.userData.noFig = true; scene.add(me);
  (SIGNMASK.x || (SIGNMASK.x = [])).push(me); if (SIGNMASK.m && !SIGNMASK.m.includes(me)) SIGNMASK.m.push(me);/* (their colours in every look: core.js sgKeep) */
  return me;
}

export function buildFacadeLights() {
  const t0 = performance.now();
  try { WASH = buildWash(); } catch (e) { console.warn('[facade] uplights', e); }
  try { LED = buildLED(); } catch (e) { console.warn('[facade] led towers', e); }
  console.info('[facade]', INFO.lit + '/' + INFO.buildings, 'old buildings lit,', INFO.quads, 'washes,', TOWERS.length, 'LED towers,', Math.round(performance.now() - t0), 'ms');
}
/* each frame: the night weight from the lamps' switch; hidden (no draw) by day */
export function updateFacadeLights(T, t) {
  const k = FL.K !== null ? FL.K : T.lampK; UK.value = k; LK.value = smooth(0.15, 0.7, k); LT.value = t;
  if (WASH) WASH.visible = k > 0.001; if (LED) LED.visible = LK.value > 0.001;
}
const FL = { K: null, info: () => ({ ...INFO, wash: !!WASH, led: !!LED }), get wash() { return WASH; }, get led() { return LED; }, TOWERS };
try { window.__facade = FL; } catch (e) { }
