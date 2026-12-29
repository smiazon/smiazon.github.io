// Light, colour and the picture itself. Grown out of the owner's Limitless HQ (core.js), turned from night to white.
import * as THREE from 'three';
export const time = { value: 0 }, NEAR = 11, FAR = 24; // how far one sees in the white
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const col = (h) => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y);
export const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function rng(seed) { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- the light everything stands in. Every material reads these, so the whole place changes together ----
export const env = {
  top: { value: col('#eeedf8') }, hor: { value: col('#fbf8fb').multiplyScalar(1.05) }, flo: { value: col('#f3f1f8') }, // the void: overhead, far away, underfoot
  shade: { value: col('#b9b0d8') },   // what a shadow is made of
  night: { value: 0 },                // 0 white day, 1 indigo night
  near: { value: 11 }, far: { value: 24 }, // where things begin to fade into the white, and where they are gone
  time
};
export const FOG = /* glsl */`uniform vec3 top,hor,flo,shade;uniform float night,near,far;
float mist(vec3 w){float d=length(w.xz-cameraPosition.xz);return smoothstep(near,far,d);}`;
export const fogU = () => ({ top: env.top, hor: env.hor, flo: env.flo, shade: env.shade, night: env.night, near: env.near, far: env.far, time });

export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float ign(vec2 p,float t){p+=5.588238*floor(mod(t*60.,64.));return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

export class Post {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.on = true;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true });
    this.mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, stencilBuffer: true });
    this.chain = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, o)); this.up = Array.from({ length: 4 }, () => new THREE.WebGLRenderTarget(4, 4, o));
    const m = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.down = m(`uniform sampler2D t;uniform vec2 px;uniform float first;varying vec2 vUv;
      vec3 g(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;c=c.r+c.g+c.b<1e4?clamp(c,0.,14.):vec3(0.);if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.02,1.9,l);}return c;}
      void main(){gl_FragColor=vec4((g(vec2(0))*4.+g(vec2(1,1))+g(vec2(-1,1))+g(vec2(1,-1))+g(vec2(-1,-1)))/8.,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.upm = m(`uniform sampler2D t,b;uniform vec2 px;varying vec2 vUv;vec3 g(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}
      void main(){vec3 s=(g(-1.,0.)+g(1.,0.)+g(0.,1.)+g(0.,-1.))*2.+g(-1.,-1.)+g(1.,1.)+g(-1.,1.)+g(1.,-1.)+g(0.,0.)*4.;gl_FragColor=vec4(texture2D(b,vUv).rgb+s/16.*.92,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.final = m(`uniform sampler2D s,b;uniform float time,fade,bloom;uniform vec3 to;varying vec2 vUv;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      vec3 tone(vec3 x){x=max(x,0.);vec3 o=max(x-.82,0.);return min(x-o+.18*(1.-exp(-o*3.2)),vec3(1.));}
      void main(){vec3 x=texture2D(s,vUv).rgb+texture2D(b,vUv).rgb*bloom;
      float lu=dot(x,vec3(.2126,.7152,.0722));x=max(mix(vec3(lu),x,1.08),0.);x=tone(x);x=mix(to,x,fade);
      x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));x+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.010;gl_FragColor=vec4(x,1.);}`,
      { s: { value: null }, b: { value: null }, time, fade: { value: 1 }, bloom: { value: .16 }, to: { value: col('#f6f3f7') } });
  }
  size(w, h) {
    this.main.setSize(w, h); this.mirror.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); let a = w >> 1, b = h >> 1;
    this.chain.forEach((t, i) => { t.setSize(Math.max(2, a), Math.max(2, b)); if (i < 4) this.up[i].setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; });
  }
  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  finish(to = null) {
    let src = this.main;
    this.chain.forEach((t, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(this.down, t); src = t; });
    for (let i = 3; i >= 0; i--) { const u = this.upm.uniforms; u.t.value = src.texture; u.b.value = this.chain[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.upm, this.up[i]); src = this.up[i]; }
    const u = this.final.uniforms; u.s.value = this.main.texture; u.b.value = src.texture; this.pass(this.final, to);
  }
}

// ---- the white itself: a pearl that never ends. Floor and sky meet without a seam ----
export function voidSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(80, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...fogU(), stars: { value: 0 } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + `uniform vec3 top,hor,flo;uniform float night,time,stars;varying vec3 p;void main(){vec3 d=normalize(p);float y=d.y;
      float w=fbm2(d.xz/(abs(y)+.55)*1.3+time*.012)-.47;vec3 c=mix(hor,top,smoothstep(-.02,.75,y+w*.20));
      c+=vec3(.030,-.010,.012)*w*(1.-night)*smoothstep(.02,.4,y);
      vec2 q=vec2(atan(d.z,d.x)*34.,asin(clamp(y,-1.,1.))*36.);vec2 i=floor(q);float r=h21(i);vec2 f=fract(q)-.5-(vec2(h21(i+3.),h21(i+9.))-.5)*.6;
      c+=stars*step(.90,r)*smoothstep(.10,.0,length(f))*(.55+.45*sin(time*1.3+r*90.))*smoothstep(.03,.3,y)*vec3(1.5,1.45,1.7);
      gl_FragColor=vec4(c,1.);}` }));
  m.renderOrder = -50; m.frustumCulled = false; return m;
}
export function voidFloor(mirror) {
  const g = new THREE.CircleGeometry(78, 64); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...fogU(), mir: { value: mirror.texture }, res: { value: new THREE.Vector2(2, 2) }, gloss: { value: .62 }, ring: { value: new THREE.Vector4(0, 0, -1, 0) }, ringC: { value: col('#ffb9a0') } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: NOISE + FOG + `uniform sampler2D mir;uniform vec2 res;uniform float gloss,time;uniform vec4 ring;uniform vec3 ringC;varying vec3 w;
      void main(){vec3 V=normalize(cameraPosition-w);float d=length(cameraPosition-w),r=length(w.xz-cameraPosition.xz);
      vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;vec3 m=vec3(0.);float bl=.0012+.010/(1.+d*.25);
      for(int i=0;i<12;i++){float t=float(i)*2.4+h21(gl_FragCoord.xy)*6.28;m+=min(texture2D(mir,uv+vec2(cos(t),sin(t))*bl*.76*sqrt(float(i)+.3)).rgb,vec3(2.));}m/=12.;
      float f=pow(1.-max(V.y,0.),3.);vec3 c=mix(flo,hor,smoothstep(2.,26.,r));c=mix(c,m,clamp(gloss*(.35+.65*f),0.,1.));
      if(ring.z>0.){float q=length(w.xz-ring.xy)-ring.z,a=abs(q);float l=smoothstep(.05+fwidth(q),.0,a)+.35*exp(-a*3.5)*step(q,0.);c=mix(c,mix(ringC,vec3(1.25),.2),l*ring.w);}
      c=mix(c,hor,smoothstep(far*.8,far*1.7,r));gl_FragColor=vec4(c,1.);}` }));
  m.layers.set(1); m.renderOrder = -40; m.frustumCulled = false; return m;
}
export const shared = { // one soft shadow, used by everybody
  blob: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...fogU(), a: { value: .5 } }, vertexShader: 'attribute float k;varying vec2 u;varying float vk;varying vec3 w;void main(){u=uv*2.-1.;vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nw=(modelMatrix*q).xyz;vk=1.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: FOG + 'uniform float a;varying vec2 u;varying vec3 w;void main(){float r=length(u);float s=exp(-r*r*3.2)*smoothstep(1.,.7,r);gl_FragColor=vec4(shade*mix(1.,.12,night),s*a*(1.-mist(w)));}' })
};
export function blobs(n) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.InstancedMesh(g, shared.blob, n); m.layers.set(1); m.renderOrder = -30; m.frustumCulled = false; m.count = 0; return m; }

export function roundBox(w, h, d, r = .03, seg = 6) {
  const s = new THREE.Shape(), x = w / 2, y = d / 2; r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0); return g;
}
