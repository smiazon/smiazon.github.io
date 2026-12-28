// The look: a dark graphic comic. Every lit surface in the game is cut to ink, two flat colours, paper and one accent.
// It lives in three's own shader pieces, so walls, floors, guns and people all go through the same press.
import * as THREE from 'three';

const c3 = (h) => new THREE.Color(h);
export const INK = { uInk: { value: c3('#0d0a14') }, uMid: { value: c3('#7a2f4a') }, uKey: { value: c3('#f07a4f') }, uPap: { value: c3('#ffd9a0') }, uAcc: { value: c3('#2f7f8f') }, uHat: { value: 1 } };
// ink, dark flat, light flat, paper, accent, air (what the distance turns into)
export const PRESS = {
  tide: ['#130b18', '#a03a4a', '#ef7d52', '#ffd394', '#1f8a94', '#e8705a'],
  snow: ['#0a0e24', '#4a68bd', '#a9c1f2', '#f3f7ff', '#e5382f', '#7f9ae0'],
  wash: ['#1b0d08', '#c4562a', '#f0a044', '#ffe3ab', '#1d9a98', '#f3b45e'],
  lock: ['#0a120d', '#54752f', '#aebd4e', '#eff0ae', '#e0552a', '#a9b858'],
  depot: ['#03090d', '#125a66', '#35a39f', '#c4ece0', '#ff7a26', '#1a6a74'],
  pool: ['#1c0918', '#ea4f86', '#ffa69b', '#fff1d2', '#0fb2c8', '#8fdde6'],
  ring: ['#090520', '#4a2bb0', '#f43b90', '#ffb4de', '#d8ff38', '#6b35c0'],
  starry: ['#060a1e', '#2747a0', '#5a84da', '#ffe7a2', '#f4b22c', '#4f78d2'],
  crosswalk: ['#170916', '#a63f5e', '#f28b5a', '#ffe8c8', '#22b39c', '#ee8a68'],
  sunflower: ['#150c05', '#c65324', '#f4c532', '#fff3c6', '#25894e', '#8ed2ec'],
  plaza: ['#150a0a', '#a82820', '#e2a878', '#f6ead8', '#e8601c', '#e9cdb0'],
};
export function press(id, K) {
  const p = PRESS[id] || [K.ink || '#0b0a18', K.pal2[1], K.pal[0], K.paper || '#f4ecd8', K.pal[2], K.fog];
  ['uInk', 'uMid', 'uKey', 'uPap', 'uAcc'].forEach((k, i) => INK[k].value.set(p[i])); return { ink: p[0], mid: p[1], key: p[2], paper: p[3], acc: p[4], air: p[5] };
}

const HEAD = /* glsl */`
  uniform vec3 uInk, uMid, uKey, uPap, uAcc; uniform float uHat;
  float kcLum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
  vec3 kcPress(vec3 a, float up){ // any colour to the nearest of the plates
    float v = pow(kcLum(a), .45), w = .012 + fwidth(v) * .7; vec3 g = a - kcLum(a), q = uAcc - kcLum(uAcc); float mx = max(a.r, max(a.g, a.b)), mn = min(a.r, min(a.g, a.b));
    vec3 f = mix(uMid, uKey, smoothstep(.56 - w, .56 + w, v)); f = mix(f, uPap, smoothstep(.79 - w, .79 + w, v)); f = mix(mix(uInk, uMid, .3), f, smoothstep(.26 - w, .26 + w, v));
    float ac = smoothstep(.86, .9, dot(g, q) / (length(g) * length(q) + 1e-4)) * smoothstep(.42, .5, (mx - mn) / (mx + 1e-4)) * (1. - step(.8, up)); return mix(f, uAcc, ac);
  }`;
const BODY = /* glsl */`
#ifdef STANDARD
{
  vec3 alb = max(diffuseColor.rgb, vec3(.002)); float md = max(kcLum(material.diffuseColor), .0015), k = kcLum(reflectedLight.directDiffuse) * PI / md;
  #if NUM_DIR_LIGHTS > 0
    float sunE = max(kcLum(directionalLights[0].color), .05); k /= sunE; k = mix(k, max(k, dot(normal, directionalLights[0].direction) * .8), metalnessFactor);
  #endif
  float ln = sin((gl_FragCoord.x + gl_FragCoord.y) * .9 / uHat) * .5 + .5, th = mix(.13, .36, ln), lit = smoothstep(th - .035, th + .035, k);
  float sp = smoothstep(.55, .7, kcLum(reflectedLight.directSpecular)) * step(roughnessFactor, .55);
  #ifdef KC_FIG
    vec3 fl = alb * 1.12, sh = mix(uInk * .7, alb, .13);
    outgoingLight = mix(sh, fl, lit) + sp * .45 * mix(vec3(1.), alb, metalnessFactor * .5) + totalEmissiveRadiance;
  #else
    vec3 wn = inverseTransformDirection(normal, viewMatrix); vec3 fl = kcPress(alb, wn.y); vec3 sh = mix(uInk, mix(uMid, fl, .35), .015 + .03 * clamp(wn.y, 0., 1.));
    float pv = pow(kcLum(alb), .45), pe = clamp(fwidth(pv) * 9. - .22, 0., 1.) * (1. - smoothstep(10., 34., length(vViewPosition))); // the boards, joints and tiles go on in the dark, as thin light lines
    sh = mix(sh, mix(uMid, fl, .4), pe * .34);
    sh = mix(sh, mix(uMid, fl, .3), .2 * smoothstep(.34, .8, kcLum(alb))); // what is pale stays readable in the shade
    outgoingLight = mix(sh, fl, lit) + sp * .3 * uPap + totalEmissiveRadiance;
  #endif
}
#endif
`;
const SC = THREE.ShaderChunk;
SC.common = SC.common; // the pieces below are swapped once, before any material is built
const lit0 = THREE.ShaderLib.standard.fragmentShader;
THREE.ShaderLib.standard.fragmentShader = THREE.ShaderLib.physical.fragmentShader = lit0.replace('void main() {', `${HEAD}\nvoid main() {`).replace('#include <opaque_fragment>', `${BODY}\n#include <opaque_fragment>\n#ifdef KC_FIG\n  gl_FragColor.a = .5;\n#endif`);
// distance comes in steps, like layers of cut paper
SC.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  float kf = fogFactor * 5., kfl = floor(kf); fogFactor = clamp((kfl + smoothstep(.42, .58, kf - kfl)) / 5., 0., .94);
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
/** share the plates with a material; call it from any material that brings its own onBeforeCompile */
export const plates = (s, m) => { Object.assign(s.uniforms, INK); if (m && m.userData.fig) s.fragmentShader = `#define KC_FIG\n${s.fragmentShader}`; };
THREE.Material.prototype.onBeforeCompile = function (s) { plates(s, this); };
THREE.Material.prototype.customProgramCacheKey = function () { return this.onBeforeCompile.toString() + (this.userData.fig ? 'fig' : ''); };
/** people, guns and targets keep their own colours and get an outline that always shows */
export const fig = (m) => { m.userData.fig = true; return m; };
