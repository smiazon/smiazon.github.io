// The press: one HDR target, a soft glow for things that shine, ink lines from depth, and an outline that always shows round people.
import * as THREE from 'three';
import { INK } from './comic.js';

const VMD = '.02'; // how much of the depth range the hands and gun may use

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function createPost(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); tri.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(tri);
  const mk = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const main = rt({ depthBuffer: true, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const L = [0, 1, 2].map(() => [rt(), rt()]);
  const bright = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){
      vec3 c = vec3(0.); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) c += min(texture2D(t, vUv + (vec2(float(x), float(y)) - .5) * px * 2.).rgb, vec3(14.));
      c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.95, 1.9, l), 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
  const blur = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){
      vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
  // depth is shared: the hands and gun live in the first slice, the yard in the rest. 1/z is a straight line across a flat face, so any bend in it is an edge
  const out = mk(`varying vec2 vUv; uniform sampler2D t, b0, b1, b2, dt; uniform float bloom, expo, time, aspect, punch, scope, sat, fade, near, far, line, aura, white, plain; uniform vec3 tint, uInk, uMid, uPap; uniform vec2 px;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float iz(vec2 p){ float d = texture2D(dt, p).r; if (d < ${VMD}) { d /= ${VMD}; return 1. / .01 - d * (1. / .01 - 1. / 10.) + 1000.; } d = (d - ${VMD}) / (1. - ${VMD}); return 1. / near - d * (1. / near - 1. / far); }
      float who(vec2 p){ float a = texture2D(t, p).a; return smoothstep(.36, .44, a) * (1. - smoothstep(.62, .72, a)); }
      void main(){
        vec2 q = vUv - .5; float r = length(q * vec2(aspect, 1.));
        vec2 uv = vUv; float lens = scope * smoothstep(.3, .46, r); uv -= q * lens * .06;
        float ca = punch * .006 * r * 2. + lens * .006;
        vec3 c = vec3(texture2D(t, uv + q * ca).r, texture2D(t, uv).g, texture2D(t, uv - q * ca).b);
        // lines
        vec2 e1 = px * line, e2 = px * line * 1.7; float w0 = iz(uv), vm = step(900., w0); w0 -= vm * 1000.;
        vec4 n; n.x = iz(uv + vec2(e1.x, 0.)); n.y = iz(uv - vec2(e1.x, 0.)); n.z = iz(uv + vec2(0., e1.y)); n.w = iz(uv - vec2(0., e1.y));
        vec4 nv = step(vec4(900.), n); n -= nv * 1000.; float swap = dot(abs(nv - vm), vec4(1.));
        float bend = max(abs(n.x + n.y - 2. * w0), abs(n.z + n.w - 2. * w0)) / w0, dist = 1. / w0;
        float crease = smoothstep(.0055, .011, bend) * (1. - smoothstep(30., 75., dist)) * .85, sil = smoothstep(.05, .11, bend) * (1. - smoothstep(150., 320., dist));
        float ink = max(max(crease, sil), min(1., swap)); if (dist > far * .9) ink = max(sil, min(1., swap));
        // people: an outline outside the body, pale on dark and dark on pale
        float me = who(uv), ring = 0., bl = 0., bn = .001; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)); float m = who(uv + o * e2); ring = max(ring, m); vec4 s = texture2D(t, uv + o * e2 * 3.); float k = step(.9, s.a); bl += k * min(1., dot(s.rgb, vec3(.3, .59, .11))); bn += k; } bl /= bn; ring *= 1. - me; ring *= 1. - vm;
        c += (texture2D(b0, uv).rgb * .5 + texture2D(b1, uv).rgb * .32 + texture2D(b2, uv).rgb * .26) * bloom * .8;
        float l0 = dot(c, vec3(.3, .59, .11)); c = mix(c, mix(mix(uInk, uMid, .55), uInk * .7, smoothstep(.02, .07, l0)), ink * (1. - ring)); c = mix(c, mix(uPap, uInk * .5, smoothstep(.12, .2, bl)), ring);
        c = min(c, vec3(1.)); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, sat);
        c *= 1. - .34 * smoothstep(.5, 1.05, r) * (1. - aura * .7) * (1. - plain);
        c = mix(c, vec3(1., .82, .4), aura * .22 * smoothstep(.93, 1.12, r)); // good glasses: a little gold in the very corners, nothing in the way
        c = pow(max(c, vec3(0.)), vec3(1. / 2.2));
        c += (h(floor(vUv / px / 1.5)) - .5) * .03 * (1. - plain);
        gl_FragColor = vec4(mix(c * fade, vec3(1.), white), 1.);
      }`, { t: { value: null }, dt: { value: null }, px: { value: new THREE.Vector2() }, near: { value: 0.05 }, far: { value: 700 }, line: { value: 1.2 }, ...INK, b0: { value: null }, b1: { value: null }, b2: { value: null }, bloom: { value: 0.6 }, expo: { value: 1 }, time: { value: 0 }, aspect: { value: 1.6 }, punch: { value: 0 }, scope: { value: 0 }, sat: { value: 1 }, fade: { value: 1 }, aura: { value: 0 }, white: { value: 0 }, plain: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } });
  const pass = (m, target) => { tri.material = m; renderer.setRenderTarget(target); renderer.render(sc, cam); };
  let W = 4, H = 4; const gl = renderer.getContext();
  return {
    u: out.uniforms, main,
    look(k) { out.uniforms.tint.value.set(...k.tint); out.uniforms.expo.value = k.exposure; out.uniforms.bloom.value = k.bloom; },
    size(w, h) { W = Math.max(8, w | 0); H = Math.max(8, h | 0); main.setSize(W, H); L.forEach((p, i) => p.forEach((t) => t.setSize(Math.max(4, W >> (i + 2)), Math.max(4, H >> (i + 2))))); out.uniforms.aspect.value = W / H; out.uniforms.px.value.set(1 / W, 1 / H); out.uniforms.line.value = Math.max(1, H / 1000 * 1.15); INK.uHat.value = Math.max(0.7, H / 1080); },
    msaa(n) { if (main.samples !== n) { main.samples = n; main.dispose(); } },
    begin() { renderer.setRenderTarget(main); renderer.setClearAlpha(1); renderer.clear(); gl.depthRange(+VMD, 1); },
    hands() { gl.depthRange(0, +VMD); },
    end(dt) {
      gl.depthRange(0, 1); out.uniforms.dt.value = main.depthTexture;
      bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / W, 1 / H);
      let src = null;
      L.forEach(([a, b], i) => {
        if (i === 0) pass(bright, a); else { blur.uniforms.t.value = src; blur.uniforms.d.value.set(0.0001, 0); pass(blur, a); }
        for (let k = 0; k < 2; k++) {
          blur.uniforms.t.value = a.texture; blur.uniforms.d.value.set((1 + k) / a.width, 0); pass(blur, b);
          blur.uniforms.t.value = b.texture; blur.uniforms.d.value.set(0, (1 + k) / a.height); pass(blur, a);
        }
        src = a.texture; out.uniforms['b' + i].value = src;
      });
      out.uniforms.t.value = main.texture; out.uniforms.time.value = (out.uniforms.time.value + dt) % 10;
      out.uniforms.punch.value = Math.max(0, out.uniforms.punch.value - dt * 3.4);
      pass(out, null);
    },
  };
}
