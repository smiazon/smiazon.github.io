// NIGHTLINE: car paint. One physical material that also paints wraps, two tone, race numbers and the street lamps sliding over the body.
import * as THREE from 'three';

export const FINISHES = ['Gloss', 'Metallic', 'Pearl', 'Satin', 'Matte', 'Chrome'];
export const TONES = ['One colour', 'Roof', 'Lower half', 'Bonnet', 'Back half'];
export const WRAPS = ['None', 'Twin stripes', 'Off centre', 'Slash', 'Swoop', 'Hex fade', 'Shards', 'Contours', 'Checkers', 'Brush', 'Lane paint', 'Moons', 'Night road', 'Skyline', 'Lattice'];
const FIN = [ // metalness, roughness, clearcoat, clearcoat roughness
  [0.15, 0.36, 1, 0.05], [0.62, 0.34, 1, 0.05], [0.4, 0.32, 1, 0.04], [0.3, 0.42, 0.35, 0.35], [0.1, 0.72, 0, 1], [1, 0.07, 1, 0.03],
];

/** street lamps as every car body sees them: shared by all paint. dir: road direction, c: a point on the road, gap: metres between lamps, side: metres from the middle, h: height */
export const lampU = { uLampD: { value: new THREE.Vector2(0, 1) }, uLampC: { value: new THREE.Vector2() }, uLampS: { value: new THREE.Vector4(40, 6.5, 8, 0) }, uLampCol: { value: new THREE.Color(1, 0.6, 0.3) } };

const numTex = new Map();
export function numberTexture(txt, style = 0) {
  const k = txt + '|' + style; if (numTex.has(k)) return numTex.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  // red = the number, green = the disc or panel behind it
  if (style === 1) { x.fillStyle = '#0f0'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); }
  if (style === 2) { x.fillStyle = '#0f0'; x.beginPath(); x.moveTo(34, 24); x.lineTo(250, 24); x.lineTo(222, 232); x.lineTo(6, 232); x.fill(); }
  x.fillStyle = style ? '#ff0' : '#f00'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${txt.length > 1 ? 210 : 230}px "DIN Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif`; x.fillText(txt, 128, 144, 200);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; numTex.set(k, t); return t;
}
let blank = null;
const none = () => { if (!blank) { blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; } return blank; };

export function makePaint(envMap, dims) {
  const m = new THREE.MeshPhysicalMaterial({ envMap, envMapIntensity: 1.25, side: THREE.DoubleSide });
  const u = m.userData.u = {
    uC2: { value: new THREE.Color() }, uCW: { value: new THREE.Color() }, uCN: { value: new THREE.Color(1, 1, 1) }, uPearl: { value: new THREE.Color() },
    uKind: { value: new THREE.Vector4(0, 0, 0, 0) }, // tone, wrap, pearl, flake
    uDim: { value: new THREE.Vector4(dims.L / 2, dims.W / 2, dims.belt, dims.roof) }, uDoor: { value: new THREE.Vector4(dims.doorZ, dims.doorY, dims.roofZ, dims.crease) }, uCowl: { value: dims.cowl }, tNum: { value: none() }, uHasNum: { value: 0 }, uWetP: { value: 0 }, ...lampU,
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj, vObjN, vWp, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position; vObjN = normal; vWp = (modelMatrix * vec4(position, 1.0)).xyz; vWn = normalize(mat3(modelMatrix) * normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vObj, vObjN, vWp, vWn;
      uniform vec3 uC2, uCW, uCN, uPearl, uLampCol; uniform vec4 uKind, uDim, uDoor, uLampS; uniform float uHasNum, uCowl, uWetP; uniform vec2 uLampD, uLampC; uniform sampler2D tNum;
      float ph(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float pn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(ph(i), ph(i+vec2(1,0)), f.x), mix(ph(i+vec2(0,1)), ph(i+vec2(1,1)), f.x), f.y); }
      float edge(float d){ float w = fwidth(d) + 1e-4; return smoothstep(-w, w, d); }
      vec2 hexp(vec2 p, out vec2 id){ vec2 r = vec2(1.0, 1.7320508), h = r * 0.5; vec2 a = mod(p, r) - h, b = mod(p - h, r) - h; vec2 g = dot(a,a) < dot(b,b) ? a : b; id = p - g; return g; }
      float wrapMask(int k, vec3 p, vec3 n){
        float ax = abs(p.x), z = p.z / uDim.x, up = step(0.45, abs(n.y)) + step(0.5, abs(n.z)); up = min(up, 1.0);
        float skew = p.z * 0.5 + p.y;
        if (k == 1) return up * edge(min(ax - 0.09, 0.33 - ax));
        if (k == 2) { float x = p.x * 1.0; return up * max(edge(min(x - 0.16, 0.56 - x)), edge(min(x - 0.61, 0.66 - x))); }
        if (k == 3) { float d = p.z + p.y * 0.9 * 1.0; float s = max(edge(min(d + 0.2, 0.42 - d)), max(edge(min(d - 0.52, 0.66 - d)), edge(min(d - 0.76, 0.82 - d)))); return s; }
        if (k == 4) { float c = uDoor.w - 0.1 + 0.22 * sin(z * 2.6 - 0.4) + 0.12 * z; float d = p.y - c; return (1.0 - step(0.72, abs(n.y))) * max(edge(min(d + 0.09, 0.05 - d)), edge(min(d + 0.17, -0.12 - d))) ; }
        if (k == 5) { vec2 id; vec2 q = (abs(n.y) > 0.6 ? p.xz : p.yz) * 7.0; vec2 g = hexp(q, id); float r = max(abs(g.x), dot(abs(g), vec2(0.5, 0.8660254))); float cz = (abs(n.y) > 0.6 ? id.y : id.y) / 7.0 / uDim.x; float s = 0.5 * smoothstep(0.35, -0.75, cz + 0.12 * ph(id)); return edge(s * 0.98 - r) * step(0.02, s); }
        if (k == 6) { vec2 q = vec2(p.z * 1.35 + ax * 0.5, p.y * 1.7 + ax * 0.9); vec2 i = floor(q), f = fract(q); float t = step(f.x, f.y); float h = ph(i + t * 17.0); return step(0.62 + 0.3 * z, h); }
        if (k == 7) { float h = pn(vec2(p.z * 1.1 + 3.0, p.y * 1.6 + ax * 1.2)) * 6.0 + pn(vec2(p.z * 2.7, ax * 3.0 + p.y)) * 1.6; float d = abs(fract(h) - 0.5); float w = fwidth(h) * 1.2 + 0.05; return smoothstep(w, w * 0.45, 0.5 - d); }
        if (k == 8) { vec2 q = abs(n.y) > 0.6 ? vec2(p.x, p.z) : vec2(p.y, p.z); vec2 c = floor(q * 6.5); float chk = mod(c.x + c.y, 2.0); return chk * step(ph(c + 3.0), smoothstep(0.15, -0.8, z) * 1.15); }
        if (k == 9) { float d = p.y * 1.9 + ax * 0.6 + sin(p.z * 1.2) * 0.22; float st = pn(vec2(p.z * 0.9, d * 17.0)); float env = smoothstep(0.95, 0.2, abs(d - 1.35) * 1.6 + 0.4 * pn(vec2(p.z * 2.0, 2.0))); return smoothstep(0.62, 0.7, st * 0.6 + env * 0.62); }
        if (k == 10) { float cx = up * edge(min(ax - 0.0, 0.055 - ax)) * edge(sin(p.z * 3.6) + 0.2); float d = p.y - (uDoor.w - 0.02); float sd = (1.0 - up) * edge(min(d + 0.035, 0.035 - d)) * edge(sin(p.z * 3.6) + 0.2); float ed = up * edge(min(ax - uDim.y * 0.72, uDim.y * 0.72 + 0.04 - ax)); return max(max(cx, sd), ed); }
        if (k == 11) { vec2 q = (abs(n.y) > 0.6 ? p.xz : p.zy) * 2.3 + 0.2; vec2 i = floor(q), f = fract(q) - 0.5; float r = 0.17 + 0.24 * ph(i); vec2 o = f - (0.5 - r) * (vec2(ph(i + 3.0), ph(i + 7.0)) - 0.5); float a = r - length(o), b = length(o - vec2(r * 0.55, r * 0.3)) - r * 0.9; return edge((ph(i + 5.0) > 0.5 ? a : min(a, b)) / 2.3); }
        if (k == 12) { float d = p.y - (uDoor.w - 0.17 + 0.13 * sin(p.z * 2.3)), s = 1.0 - up, x = p.x - 0.22 * sin(p.z * 2.3), g = step(0.45, fract(p.z * 3.2)); return max(s * edge(0.12 - abs(d)) * (1.0 - edge(0.016 - abs(d)) * g), up * edge(0.2 - abs(x)) * (1.0 - edge(0.022 - abs(x)) * g)); }
        if (k == 13) { float i = floor(p.z * 5.5), h = uDoor.w - 0.36 + 0.42 * ph(vec2(i, 2.0)); vec2 g = fract(vec2(p.z * 16.5, p.y * 13.0)); float w = step(0.3, g.x) * step(g.x, 0.7) * step(0.3, g.y) * step(g.y, 0.75) * step(0.55, ph(floor(vec2(p.z * 16.5, p.y * 13.0)))); return (1.0 - up) * edge(h - p.y) * (1.0 - w); }
        if (k == 14) { vec2 q = (abs(n.y) > 0.6 ? p.xz : p.yz) * 3.4; float a = abs(fract(q.y) - 0.5), b = abs(fract(q.y * 0.5 + q.x * 0.866) - 0.5), c = abs(fract(q.y * 0.5 - q.x * 0.866) - 0.5); return edge((max(max(a, b), c) - 0.445) / 3.4) * smoothstep(0.75, 0.2, z); }
        return 0.0;
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fd = gl_FrontFacing ? 1.0 : -1.0; vec3 oN = normalize(vObjN) * fd; int tone = int(uKind.x + 0.5), wk = int(uKind.y + 0.5);
        float tm = 0.0; if (tone == 1) tm = edge(vObj.y - uDim.z - 0.1); else if (tone == 2) tm = edge(uDoor.w - vObj.y); else if (tone == 3) tm = edge(vObj.z - uCowl) * step(abs(vObj.x), uDim.y * 0.8) * step(0.5, oN.y); else if (tone == 4) tm = edge(-0.25 - vObj.z + vObj.y * 0.6);
        diffuseColor.rgb = mix(diffuseColor.rgb, uC2, tm);
        diffuseColor.rgb = mix(diffuseColor.rgb, uCW, wrapMask(wk, vObj, oN));
        if (uHasNum > 0.5) { // doors and roof
          vec2 nu = vec2(-10.0); if (abs(oN.x) > 0.55) nu = vec2((vObj.z - uDoor.x) * (vObj.x > 0.0 ? -1.0 : 1.0), vObj.y - uDoor.y) / 0.5 + 0.5; else if (oN.y > 0.8 && vObj.y > uDim.w - 0.16) nu = vec2(-vObj.x, vObj.z - uDoor.z) / 0.8 + 0.5;
          if (all(greaterThan(nu, vec2(0.0))) && all(lessThan(nu, vec2(1.0)))) { vec4 nt = texture2D(tNum, nu); float nA = max(nt.r, nt.g); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uCN, vec3(dot(uCN, vec3(0.34)) < 0.16 ? 0.85 : 0.012), nt.g > 0.5 ? smoothstep(0.4, 0.6, nt.r) : 0.0), nA); }
        }
        vec3 eV = normalize(cameraPosition - vWp); float fc = max(dot(normalize(vWn) * fd, eV), 0.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uPearl, uKind.z * pow(1.0 - fc, 1.6) * 0.85);
        if (uKind.w > 0.0) { float dd = length(cameraPosition - vWp); float fl = ph(floor(vObj.xy * 420.0 + vObj.z * 311.0)); diffuseColor.rgb *= 1.0 + uKind.w * (fl - 0.5) * 0.42 * smoothstep(9.0, 2.5, dd); }`)
      .replace('#include <opaque_fragment>', `
        { // the lamps overhead, mirrored in the bodywork as you pass under them
          vec3 wN = normalize(vWn) * (gl_FrontFacing ? 1.0 : -1.0); vec3 R = reflect(-normalize(cameraPosition - vWp), wN);
          if (R.y > 0.03 && uLampS.w > 0.0) {
            float tt = (uLampS.z - vWp.y) / R.y; vec2 hp = vWp.xz + R.xz * tt - uLampC; float al = dot(hp, uLampD), sd = abs(dot(hp, vec2(uLampD.y, -uLampD.x)));
            float da = abs(fract(al / uLampS.x) - 0.5) * uLampS.x; da = uLampS.x * 0.5 - da; float ds = abs(sd - uLampS.y);
            float soft = 0.55 + roughness * 3.0; float g = exp(-(da * da) / (soft * 1.6) - (ds * ds) / (soft * 2.6)) * smoothstep(70.0, 12.0, length(hp - (vWp.xz - uLampC)));
            float f = 0.05 + 0.95 * pow(1.0 - max(dot(wN, normalize(cameraPosition - vWp)), 0.0), 4.0); float cc = 0.35 + 0.65 * step(roughness, 0.6);
            outgoingLight += uLampCol * g * (f + metalness * 0.5) * uLampS.w * cc * 2.4;
          }
          // rain sits on the paint as small bright beads
          if (uWetP > 0.02) { vec2 q = (abs(vObjN.y) > 0.5 ? vObj.xz : vObj.zy) * 26.0; vec2 ci = floor(q); vec2 cf = fract(q) - 0.5 - (vec2(ph(ci), ph(ci + 9.0)) - 0.5) * 0.6; float bd = smoothstep(0.2, 0.05, length(cf)) * step(1.0 - 0.45 * uWetP, ph(ci + 4.0)); outgoingLight += (uLampCol * 0.5 + 0.4) * bd * 0.09 * smoothstep(14.0, 3.0, length(cameraPosition - vWp)); }
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'nl-paint-4';
  return m;
}

/** put a look on a paint material */
export function applyPaint(m, look) {
  const u = m.userData.u, f = FIN[look.finish] || FIN[0];
  m.color.set(look.paint); m.metalness = f[0]; m.roughness = f[1]; m.clearcoat = f[2]; m.clearcoatRoughness = f[3]; m.envMapIntensity = look.finish === 5 ? 1.7 : look.finish === 4 ? 0.8 : 1.25;
  u.uC2.value.set(look.paint2); u.uCW.value.set(look.wrapCol); u.uCN.value.set(look.numCol || '#ffffff');
  const h = {}; m.color.getHSL(h); u.uPearl.value.setHSL((h.h + 0.32) % 1, Math.max(0.55, h.s), Math.min(0.75, h.l + 0.2));
  u.uKind.value.set(look.tone, look.wrap, look.finish === 2 ? 1 : 0, look.finish === 1 ? 1 : look.finish === 2 ? 0.5 : 0);
  u.uHasNum.value = look.number ? 1 : 0; if (look.number) u.tNum.value = numberTexture(String(look.number), look.numStyle || 0);
}
