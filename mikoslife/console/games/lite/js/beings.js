// The visitors. Flat, see-through beings drawn with one continuous line: the owner's own beings from Limitless HQ (beings.js):
// the same heads, the same bottoms, the same line. What is new here is the daylight they stand in, and poses a story needs.
import * as THREE from 'three';
import { time, col, lerp, ease, clamp, smooth, rng, V2, NOISE, fogU, env } from './core.js';

const spline = (pts, n, closed) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), !!closed, 'centripetal'); return c.getPoints(n).map(p => V2(p.x, p.y)); };
const sup = (t, n) => { const c = Math.cos(t), s = Math.sin(t), k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n); return [c * k, s * k]; };
const lob = (t, n, d, o = Math.PI / 2) => { const r = 1 - d + d * Math.cos((t - o) * n); return [Math.cos(t) * r, Math.sin(t) * r]; };
const HEADS = [
  t => [Math.cos(t), Math.sin(t)],                                                                   // ball
  t => sup(t, 4.2).map(v => v * .93),                                                                // marshmallow
  t => { const [x, y] = [Math.cos(t), Math.sin(t)]; return [x * (1.0 - .24 * y), y * 1.06]; },         // egg
  t => { const p = sup(t, 2.7); return [p[0] * 1.24, p[1] * .78]; },                                   // bun
  t => { const y = Math.sin(t); return [Math.cos(t) * (1 - .52 * Math.max(0, y)), y > 0 ? y * 1.12 + Math.pow(y, 7) * .22 : y * .92]; }, // drop
  t => lob(t, 6, .085),                                                                              // flower
  t => { const p = sup(t, 3); return [p[0] * .74, p[1] * 1.16]; },                                     // bean pod
  t => { const p = lob(t, 3, .13); return [p[0] * 1.14, p[1] * 1.04 - .06]; },                         // soft triangle
  t => { const y = Math.sin(t), x = Math.cos(t); return [x * 1.08, y * .96 - .26 * Math.exp(-x * x * 9) * Math.max(0, y)]; }, // heart
  t => { const y = Math.sin(t); return [Math.cos(t) * (y > -.15 ? 1.16 : 1.16 - .5 * (-.15 - y)), y > 0 ? y * .98 : y * .72]; }, // mushroom cap
  t => { const p = lob(t, 5, .12); return [p[0] * 1.1, p[1] * 1.1]; },                                 // soft star
  t => { const x = Math.cos(t), y = Math.sin(t); return [x * (1.02 - .28 * y) + .10 * y * y, y * .94 + .10 * x]; }, // pebble
  t => { const y = Math.sin(t); return [Math.cos(t) * (.80 + .30 * Math.cos(y * 3.1 + 2.7)), y * 1.10]; }, // peanut
  t => { const p = lob(t, 4, .07, Math.PI / 2); return [p[0] * 1.08, p[1] * 1.08]; },                    // cushion diamond
  t => { const p = lob(t, 7, .05); return [p[0] * 1.2, p[1] * .86]; },                                 // cloud
  t => { const p = sup(t, 5); return [p[0] * 1.1 * (1 + .10 * p[1]), p[1] * .82]; },                    // little screen
  t => { const y = Math.sin(t), x = Math.cos(t); return [x * (1.05 - .20 * y - .16 * y * y * y), y * (y > 0 ? 1.18 : .8)]; }, // bell
  t => { const y = Math.sin(t), x = Math.cos(t); return [x * 1.0 + .22 * Math.max(0, y) ** 2, y * 1.02 + .10 * Math.max(0, y) ** 6]; }, // leaning seed
  t => { const y = Math.sin(t), x = Math.cos(t); return [x * (y > 0 ? .92 : 1.12 + .10 * y), y * (y > 0 ? 1.12 : .74)]; }, // gumdrop
  t => { const p = lob(t, 6, .035, 0); return [p[0] * .98, p[1] * 1.12]; },                             // soft hexagon
  t => { const y = Math.sin(t); return [Math.cos(t) * (1.12 - .10 * Math.cos(y * 5)), y * .84]; },      // little pumpkin
  t => { const p = sup(t, 2.4); return [p[0] * .84 + .07 * Math.sin(p[1] * 2.6), p[1] * 1.12]; }        // jelly bean
];
// ---- one line: head, body, arms and legs are a single outline. Only the assistant, team leads and studio leads have legs. ----
const REST = .75;
let dealt = 0;
function figure(seed, kind, shape, neckR = 0, legs = 0) {
  const R = rng(seed), q = (a, b) => a + (b - a) * R(), tall = kind === 'lead' || kind === 'chief' || kind === 'aide', chief = kind === 'chief';
  const big = kind === 'aide' ? .212 : tall ? q(.176, .192) : q(.205, .240), fn = HEADS[(shape ?? dealt++) % HEADS.length], sx = q(.95, 1.05);
  const N = 132, raw = Array.from({ length: N + 1 }, (_, i) => { const v = fn(-Math.PI / 2 + i / N * 6.28319); return [v[0] * sx, v[1]]; }); for (let n = 0; n < 8; n++) { const o = raw.map(p => [...p]); for (let i = 0; i <= N; i++) { const a = o[(i + N - 1) % N], b = o[(i + 1) % N]; raw[i] = [o[i][0] * .5 + (a[0] + b[0]) * .25, o[i][1] * .5 + (a[1] + b[1]) * .25]; } } // no sharp corners anywhere
  const ys = raw.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), k = big * 2.05 / Math.max(hi - lo, 1.75), top = tall ? .98 : q(.94, 1), cy = top - hi * k, wide = Math.max(...raw.map(p => Math.abs(p[0]))) * k;
  const w = tall ? q(.094, .114) : q(.108, .138), nk = tall ? .034 : w * .46, head = raw.map(p => [p[0] * k, cy + p[1] * k]);
  while (head[0][0] < nk && head[0][1] < cy) head.shift(); while (head[head.length - 1][0] > -nk && head[head.length - 1][1] < cy) head.pop();
  let cutA = null, cutB = null; if (neckR) { const a = head.findIndex(p => p[1] > cy && p[0] < neckR); let b = head.length - 1; while (!(head[b][1] > cy && head[b][0] > -neckR)) b--; const at = (P, Q, x) => [x, lerp(P[1], Q[1], clamp((x - P[0]) / ((Q[0] - P[0]) || 1)))]; cutA = at(head[a - 1], head[a], neckR); cutB = at(head[b], head[b + 1], -neckR); head.splice(a, b - a + 1, cutA, cutB); }
  const hb = Math.min(head[0][1], head[head.length - 1][1]), root = V2(w * .86, hb - (tall ? .058 : .052)), La = tall ? (kind === 'aide' ? .33 : q(.36, .40)) : q(.24, .265), r0 = tall ? .020 : .026;
  const rad = u => r0 * (lerp(1.05, .74, smooth(0, .7, u)) + .30 * Math.exp(-((u - .97) ** 2) * 45));
  const seat = (u, v) => { const x = Math.sin(REST) * La * u + Math.cos(REST) * v, y = -Math.cos(REST) * La * u + Math.sin(REST) * v; return [root.x + x, root.y + y]; };
  // The right arm, from the armpit out around the hand and back to the shoulder.
  const M = 50, arm = []; for (let i = 0; i <= M; i++) arm.push([i / M, -rad(i / M)]); for (let i = 1; i < 12; i++) { const t = -Math.PI / 2 + Math.PI * i / 12; arm.push([1 + Math.cos(t) * rad(1) / La, Math.sin(t) * rad(1)]); } for (let i = M; i >= 0; i--) arm.push([i / M, rad(i / M)]);
  const pit = seat(0, -r0), cap = seat(0, r0); let low;
  if (tall) { const hip = q(.29, .33), f = q(.235, .285), cr = q(.215, .245), t = f / .26;
    if (legs === 1) low = [[0, -.05], [w * 1.3, -.05], [w * 2.2 * t, -.034], [w * 2.45 * t, -.004], [w * 1.85 * t, .008], [w * 1.36, .042], [w * 1.12, .11], [w * .95, .22], [w * .90, .34], pit]; // one trunk that flares out like a trumpet, open at the floor
    else if (legs === 2) low = [[0, cr], [w * .30, cr - .020], [w * .74, .150], [w * .84, .075], [w * .74, .030], [w * .52, .006], [w * .40, -.004], [w * .46, -.045], [w * 1.4, -.050], [w * 2.65 * t, -.034], [w * 2.85 * t, -.004], [w * 2.34 * t, .008], [w * 1.84, .042], [w * 1.56, .115], [w * 1.24, hip * .86], [w * .98, .40], pit]; // two legs, each with its own flare
    else if (legs === 3) low = [[0, cr * .74], [w * .20, cr * .74 - .022], [w * .30, .105], [w * .27, .045], [w * .48, .006], [w * 1.10, .002], [w * 1.66, .010], [w * 1.90, .042], [w * 1.66, .076], [w * 1.30, .104], [w * 1.18, .17], [w * 1.12, hip], [w * .98, .40], pit]; // short legs in round boots
    else low = [[0, cr], [w * .30, cr - .022], [f * .34, .125], [f * .52, .040], [f * .74, .006], [f - .020, .001], [f + .004, .014], [f - .014, .032], [f * .80, .052], [f * .64, .110], [f * .50, .20], [w * 1.10, hip], [w * .98, .40], pit]; }
  else { const b = q(.07, .11), g = q(.04, .16); low = [[0, b], [w * .30, b + .010], [w * .74, b + .070], [w * (1 + g), b + .165], [w * (1.0 + g * .4), lerp(root.y, b, .36)], pit]; }
  const side = spline(low, tall ? 90 : 46), neck = spline([cap, [lerp(cap[0], nk, .62), root.y + .030], [nk * 1.05, hb - .010], head[0]], 14);
  const out = [], put = (x, y, u = 0, v = 0, id = 0) => { const l = out[out.length - 1]; if (l && Math.hypot(l.x - x, l.y - y) < 1e-5) return; const p = V2(x, y); p.am = [u, v, id]; out.push(p); };
  const half = sd => { const L = []; side.forEach(p => L.push([p.x, p.y])); arm.forEach(([u, v]) => { const p = seat(u, v); L.push([p[0], p[1], u, v, 1]); }); neck.slice(1, -1).forEach(p => L.push([p.x, p.y])); return L.map(([x, y, u = 0, v = 0, id = 0]) => [x * sd, y, u, v, id * sd]); };
  half(1).forEach(p => put(...p)); head.forEach(p => put(...p)); half(-1).reverse().slice(0, -1).forEach(p => put(...p)); const first = out[0].clone(); first.am = [0, 0, 0]; out.push(first);
  const ia = cutA ? out.findIndex(p => p.x === cutA[0] && p.y === cutA[1]) : -1; // with a cord, the outline stays open at the crown and the cord carries on from both ends
  const S = [{ p: cutA ? [...out.slice(ia + 1, -1), ...out.slice(0, ia + 1)] : out, kind: 0 }]; S.cut = cutA && [cutA, cutB]; S.body = out.slice(0, -1).filter(p => !p.am[2] || !p.am[0]);
  S.arms = [1, -1].map(sd => arm.map(([u, v]) => { const c = seat(u, v), p = V2(c[0] * sd, c[1]); p.am = [u, v, sd]; return p; }));
  // How far out the head and body reach at each height, so an arm can be kept clear of them.
  S.edge = new Float32Array(64); for (let i = 1; i < out.length; i++) if (!out[i].am[2] && !out[i - 1].am[2]) for (let t = 0; t <= 4; t++) { const x = Math.abs(lerp(out[i - 1].x, out[i].x, t / 4)), j = clamp(Math.round(lerp(out[i - 1].y, out[i].y, t / 4) * 56), 0, 63); for (const n of [-1, 0, 1]) if (S.edge[j + n] < x) S.edge[j + n] = x; }
  // The face: two perfect circles you can see through, and one small even smile.
  const oval = (x, y, rx, ry, n = 40) => Array.from({ length: n + 1 }, (_, i) => V2(x + Math.cos(i / n * 6.28319) * rx, y + Math.sin(i / n * 6.28319) * ry));
  let er = big * q(.165, .205), gap = big * q(.33, .40); const fx = 0, fy = cy - big * q(.02, .10), slim = Math.min(...[1, -1].map(d => { let m = wide; for (const p of head) if (p[0] * d > 0 && Math.abs(p[1] - fy) < er * 1.2) m = Math.min(m, p[0] * d); return m; })) * .80 / (gap + er); if (slim < 1) { er *= lerp(1, slim, .75); gap *= slim; } // the face starts in the middle and slides toward whatever they look at
  S.room = [1, -1].map(d => { let m = wide; for (const p of head) if (p[0] * d > gap * .5 && Math.abs(p[1] - fy) < er * 1.15) m = Math.min(m, p[0] * d); return clamp(m - gap - er - big * .07, 0, wide * .46); }); S.big = big; S.mid = [0, cy + (hi + lo) / 2 * k]; S.size = [wide, (hi - lo) / 2 * k];
  S.eyes = [-1, 1].map(d => [fx + d * gap, fy, er]); for (const [x, y] of S.eyes) S.push({ p: oval(x, y, er, er), kind: 3, pv: [x, y], eye: true });
  const mw = big * q(.13, .175), my = fy - er - big * q(.13, .19), dip = mw * q(.34, .52); S.push({ p: Array.from({ length: 17 }, (_, i) => { const t = i / 8 - 1; return V2(fx + t * mw, my + (t * t - .5) * dip); }), kind: 5, pv: [fx, my] });
  if (tall && kind !== 'aide') { S.push({ p: oval(0, 1.075, .095, .017, 48), kind: 4 }); if (chief) S.push({ p: oval(0, 1.115, .140, .024, 60), kind: 4 }); }
  Object.assign(S, { root, La, r0, tall, neck: hb, waist: tall ? .42 : .20, w }); return S;
}
function ribbon(S, wide, only) {
  const pos = [], nrm = [], a = [], pv = [], idx = [], am = [], dm = [];
  for (const s of S) {
    if (only && !only(s)) continue;
    const P = s.p, base = pos.length / 3, n = P.length; let len = 0; const L = [0]; for (let i = 1; i < n; i++) L.push(len += P[i].distanceTo(P[i - 1]));
    const shut = P[0].distanceTo(P[n - 1]) < 1e-4;
    // How wide the glow may get before a tight curve would fold it over itself.
    const at = i => P[shut ? (i + n - 1) % (n - 1) : clamp(i, 0, n - 1)], bendAt = (p, i, s) => { const A = at(i - s), B = at(i + s), x1 = p.x - A.x, y1 = p.y - A.y, x2 = B.x - p.x, y2 = B.y - p.y; const t = Math.abs(Math.atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2)); return t < 1e-3 ? 1 : (Math.hypot(x1, y1) + Math.hypot(x2, y2)) / 2 / t; }, raw = P.map((p, i) => Math.min(bendAt(p, i, 1) * 1.15, bendAt(p, i, 2)));
    const room = raw.map((_, i) => { let m = 1; for (let k = -12; k <= 12; k++) m = Math.min(m, raw[shut ? (i + k + 2 * (n - 1)) % (n - 1) : clamp(i + k, 0, n - 1)] + Math.abs(k) * .003); return Math.max(.004, Math.min(m * .9, P[i].am && P[i].am[2] ? .030 : 1)); });
    for (let i = 0; i < n; i++) {
      const A = P[i ? i - 1 : shut ? n - 2 : 0], B = P[i < n - 1 ? i + 1 : shut ? 1 : n - 1]; const l = Math.hypot(B.x - A.x, B.y - A.y) || 1; let dx = 0, dy = 0; for (let s = 1; s <= (only ? 4 : 1); s++) { const a0 = at(i - s), b0 = at(i + s), m = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1; dx += (b0.x - a0.x) / m; dy += (b0.y - a0.y) / m; } { const m = Math.hypot(dx, dy) || 1; dx = dx / m * l; dy = dy / m * l; }
      for (const sd of [-1, 1]) { pos.push(P[i].x, P[i].y, 0); nrm.push(-dy / l, dx / l, sd); a.push(s.kind, L[i] / len, room[i]); pv.push(...(s.pv || [0, 0])); const g = P[i].am || [0, 0, 0], h0 = A.am || g, h1 = B.am || g, one = g[2] && h0[2] === h1[2]; am.push(...g); dm.push(one ? (h1[0] - h0[0]) / l : 0, one ? (h1[1] - h0[1]) / l : 0); }
      if (i) { const k = base + i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
  }
  return geo(pos, nrm, a, pv, idx, am, dm);
}
function geo(pos, nrm, a, pv, idx, am, dm) {
  const g = new THREE.BufferGeometry(), f = (n, d, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, k));
  f('position', pos, 3); f('nrm', nrm, 3); f('a', a, 3); f('pv', pv, 2); f('am', am, 3); f('dm', dm, 2); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), .9); return g;
}
function filled(S) {
  const pos = [], nrm = [], a = [], pv = [], idx = [], am = [], dm = [];
  const add = P => { const base = pos.length / 3; for (const p of P) { pos.push(p.x, p.y, 0); nrm.push(0, 0, 0); a.push(0, 0, 0); pv.push(0, 0); am.push(...p.am); dm.push(0, 0); } return base; };
  const base = add(S.body); for (const t of THREE.ShapeUtils.triangulateShape(S.body, [])) idx.push(...t.map(i => i + base));
  for (const P of S.arms) { const b0 = add(P), n = P.length; for (let i = 0; i < n >> 1; i++) { const j = n - 1 - i; idx.push(b0 + i, b0 + i + 1, b0 + j, b0 + i + 1, b0 + j - 1, b0 + j); } }
  return geo(pos, nrm, a, pv, idx, am, dm);
}
const BEND = /* glsl */`attribute vec3 nrm,a,am;attribute vec2 pv,dm;uniform float time,ph,talk,H,nod,go,nk,wst,bow;uniform vec4 ar;uniform vec3 rt,gz;
varying vec3 vA;varying float vh,vb;varying vec2 vr;
vec2 rot(vec2 p,vec2 o,float r){p-=o;return o+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r));}
float turn(vec2 q,float u){return q.x+q.y*smoothstep(.08,.92,u)-.16*smoothstep(.5,1.,u)*sin(time*1.6+ph);}
vec2 limb(vec2 p,vec3 m){vec2 q=m.z>0.?ar.xy:ar.zw;float e=min(m.x,1.);vec2 c=vec2(0.);for(int i=0;i<18;i++){float g=turn(q,(float(i)+.5)/18.*e);c+=vec2(sin(g),-cos(g));}c*=rt.z*e/18.;float g=turn(q,e);c+=vec2(sin(g),-cos(g))*rt.z*(m.x-e)+vec2(cos(g),sin(g))*m.y;
 return mix(p,vec2(sign(m.z)*(rt.x+c.x),rt.y+c.y),smoothstep(0.,.18,m.x));}
uniform float shut;float blink(){return max(shut*.93,pow(max(0.,sin(time*.8+ph*5.)),90.)*.94);}
vec2 bend(vec2 p,vec3 m){float k=a.x;if(abs(m.z)>.5)p=limb(p,m);
 if(k>2.5&&k<3.5)p.y=mix(p.y,pv.y,blink());
 if(k>4.5)p.y=pv.y+(p.y-pv.y)*(1.+talk*(.5+.9*sin(time*11.+ph)*sin(time*4.3)));
 if(k>3.5&&k<4.5)p.y+=sin(time*1.1+ph)*.008;else if(k>2.5)p+=gz.xy;
 float body=abs(m.z)>.5?0.:1.,n=k>2.5?1.:smoothstep(nk-.02,nk+.03,p.y)*body;p=mix(p,rot(p,vec2(0.,nk),-nod),n);
 p.x*=1.+.022*sin(time*1.25+ph)*smoothstep(.1,.3,p.y)*(1.-smoothstep(nk-.08,nk,p.y))*body;
 float up=max(1.-body,smoothstep(wst-.06,wst+.06,p.y));p=mix(p,rot(p,vec2(0.,wst),bow),up);
 float h=max(p.y,0.);p.x+=(sin(time*.85+ph+h*1.9)*.020+sin(time*.37+ph*2.)*.012)*h*h;p.x-=go*gz.z*(.12*(1.-h)*(1.-h)-.05*h);p.x+=go*sin(time*7.+h*9.)*.012*(1.-h);return p;}
void send(){vA=a;vr=position.xy;vb=blink();}
vec4 place(vec2 c){
 return modelViewMatrix*vec4(c,0.,1.);}`;
const lineVS = BEND + `uniform float wd,px;varying float side;void main(){send();side=nrm.z;vec2 p=position.xy;vec2 e=.002*vec2(nrm.y,-nrm.x);vec2 c=bend(p,am),d=bend(p+e,am+vec3(dm*.002,0.))-c;float l=length(d);vec2 N=l>1e-6?vec2(-d.y,d.x)/l:nrm.xy;
 vec4 w=place(c);float ww=max(min(wd/H,wd>.03?a.z:1.),px*-w.z/H);vh=c.y;gl_Position=projectionMatrix*place(c+N*nrm.z*ww);}`;

const PRE = { transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
/** One visitor. kind 'worker' floats on a rounded tip, 'aide' stands on legs 0 to 3 (long, trumpet, two flares, boots), 'lead' has a ring over the head. */
export class Being {
  constructor(seed, { shape, H = 1.7, tint = '#b79bff', foot = '#5a6bff', line = '#ffffff', kind = 'worker', legs = 0 } = {}) {
    const S = figure(seed, kind, shape, 0, legs), R = rng(seed + 'x'); this.H = H; this.pos = new THREE.Vector3(); this.face = new THREE.Vector3(1, 0, 0); this.axis = new THREE.Vector3(1, 0, 0); this.kind = kind; this.meet = false; this.look = 0;
    this.u = { ...fogU(), ph: { value: R() * 6.28 }, talk: { value: 0 }, nod: { value: 0 }, go: { value: 0 }, H: { value: H }, nk: { value: S.neck }, wst: { value: S.waist }, bow: { value: 0 }, gz: { value: new THREE.Vector3() }, ar: { value: new THREE.Vector4(.6, .3, .6, .3) }, rt: { value: new THREE.Vector3(S.root.x, S.root.y, S.La) }, eyeA: { value: new THREE.Vector3(...S.eyes[0]) }, eyeB: { value: new THREE.Vector3(...S.eyes[1]) }, on: { value: 1 }, tint: { value: col(tint) }, foot: { value: col(foot) }, line: { value: col(line) }, px: { value: .0012 }, shut: { value: 0 }, alpha: { value: 1 }, fill: { value: 1 }, cut: { value: -1 }, part: { value: 1 } };
    this.want = { talk: 0, on: 1, go: 0, shut: 0, alpha: 1, fill: 1 }; this.S = S; this.arms = null; this.lean = 0;
    this.sp = [[.6, 26, 9], [.4, 26, 8.4], [.6, 26, 9], [.4, 26, 8.4], [0, 22, 8.5]].map(([x, k, c]) => ({ x, v: 0, k, c, to: x })); // soft springs: right shoulder, right bend, left shoulder, left bend, waist
    const mk = (g, fs, wd, order) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PRE, uniforms: { ...this.u, wd: { value: wd } }, vertexShader: wd ? lineVS : BEND + 'void main(){send();vec2 c=bend(position.xy,am);vh=c.y;gl_Position=projectionMatrix*place(c);}', fragmentShader: fs })); m.renderOrder = order; m.frustumCulled = false; return m; };
    this.group = new THREE.Group(); this.group.matrixAutoUpdate = false;
    this.group.add(
      mk(filled(S), NOISE + `uniform vec3 tint,foot,line,eyeA,eyeB,gz;uniform float on,time,night,alpha,fill,cut;varying vec3 vA;varying float vh,vb;varying vec2 vr;
        float hole(vec3 e){vec2 d=vr-e.xy-gz.xy;d.y/=max(.06,1.-vb);float l=length(d),w=fwidth(l);return smoothstep(e.z-w,e.z+w,l);}
        void main(){if(vh<cut)discard;float g=smoothstep(.05,.85,vh);vec3 c=mix(foot,tint,g);float gr=h21(floor(gl_FragCoord.xy*.5));float eyes=hole(eyeA)*hole(eyeB);
        vec3 cn=c*(.62+.62*on),cd=mix(c,c*c,.35)*1.02;float an=mix(.20,.50,smoothstep(0.,.5,vh))*(.45+.55*on),ad=mix(.60,.80,smoothstep(0.,.6,vh))*fill;
        float al=mix(ad,an,night)*(.93+.10*gr);vec3 k=mix(cd,cn,night);vec3 deep=mix(foot*foot*.10+vec3(.012,.004,.016),vec3(0.),night);float ea=mix(.90,0.,night)*fill;
        k=mix(deep,k,eyes);al=mix(ea,al,eyes);al=min(al,1.)*alpha*smoothstep(-.02,.012,vh);gl_FragColor=vec4(k*al,al);}`, 0, 3),
      mk(ribbon(S, 1, s => !s.eye && s.kind < 5), `uniform vec3 tint,foot;uniform float on,night,alpha,cut;varying vec3 vA;varying float vh,side;void main(){if(vh<cut)discard;float d=1.-abs(side);float q=d*d*d*(.35+.65*on)*smoothstep(-.03,.05,vh)*alpha;vec3 h=mix(foot,tint,smoothstep(.0,.8,vh));h=mix(h,h*h,.4);
        gl_FragColor=mix(vec4(h*q*.60,q*.60),vec4(tint*(.30+.75*on)*q*.42,0.),night);}`, .085 * (H / 1.9), 4),
      mk(ribbon(S, 1), `uniform vec3 line,tint;uniform float on,time,ph,night,alpha,cut,part;varying vec3 vA;varying float vh,side;void main(){if(vh<cut)discard;float e=1.-smoothstep(.55,1.,abs(side));float run=vA.x<.5?exp(-pow((fract(vA.y-time*.11+ph)-.5)*16.,2.)):0.;vec3 c=mix(tint,line,.55+.45*on)*(.62+.62*on+run*on*.8);if(vA.x>3.5&&vA.x<4.5)c=mix(line,tint,.35)*1.7;if(vA.x>2.5&&vA.x<3.5)c=line*(.95+.35*on);c*=mix(1.12,1.,night);
        float drawn=vA.x<.5?smoothstep(part,part-.01,vA.y):step(.98,part);float al=e*(.62+.38*on)*smoothstep(-.02,.02,vh)*alpha*drawn;gl_FragColor=vec4(c*al,al);}`, .0088 * Math.pow(H / 1.9, .6), 6));
  }
  /** How present they are, all at once: 0 gone, 1 here. */
  get here() { return this.u.alpha.value; }
  update(cam, dt) {
    const { S, u } = this, t = time.value, ph = u.ph.value; for (const k in this.want) u[k].value = lerp(u[k].value, this.want[k], ease(k === 'go' ? 8 : k === 'alpha' ? 3 : 4, dt)); if (Math.abs(u.alpha.value - this.want.alpha) < .004) u.alpha.value = this.want.alpha;
    // The body always faces you. Only the face moves: toward where they walk, or toward who they look at.
    const vx = this.pos.x - cam.x, vz = this.pos.z - cam.z, l = Math.hypot(vx, vz) || 1, rx = -vz / l, rz = vx / l; this.axis.set(rx, 0, rz);
    const far = smooth(env.far.value, env.near.value, l); this.fog = far; this.group.visible = u.alpha.value * far > .004; if (!this.group.visible) return;
    let to = clamp((this.face.x * rx + this.face.z * rz) * 1.25, -1, 1); const hi = this.meet ? 1 : 0; to = lerp(to, .10 * Math.sin(t * .7 + ph), hi);
    this.look = lerp(this.look, to, ease(3.2, dt)); const k = this.look, tk = u.talk.value; u.gz.value.set(k * S.room[k > 0 ? 0 : 1], lerp(u.gz.value.y, S.big * ((this.down || 0) * -.16 + (hi > .5 ? .03 : 0)) + S.big * .02 * Math.sin(t * .5 + ph), ease(3, dt)), k); u.nod.value = k * .07 + tk * .03 * Math.sin(t * 3.1 + ph) + (this.tilt || 0);
    this.pose(dt); const H = this.H, e = this.group.matrix.elements; e[0] = rx * H; e[1] = 0; e[2] = rz * H; e[3] = 0; e[4] = 0; e[5] = H; e[6] = 0; e[7] = 0; e[8] = -rz; e[9] = 0; e[10] = rx; e[11] = 0; e[12] = this.pos.x; e[13] = this.pos.y; e[14] = this.pos.z; e[15] = 1; this.group.matrixWorldNeedsUpdate = true;
  }
  /** Where a point of the figure is right now, with the same sway the shader applies. */
  at(x, y, out) {
    const u = this.u, t = time.value, ph = u.ph.value, rot = (o, r) => { const c = Math.cos(r), s = Math.sin(r), dy = y - o, nx = x * c - dy * s; y = o + x * s + dy * c; x = nx; }; if (y > u.nk.value) rot(u.nk.value, -u.nod.value); if (y > u.wst.value) rot(u.wst.value, u.bow.value);
    x += (Math.sin(t * .85 + ph + y * 1.9) * .020 + Math.sin(t * .37 + ph * 2) * .012) * y * y; return out.set(this.pos.x + this.axis.x * x * this.H, this.pos.y + y * this.H, this.pos.z + this.axis.z * x * this.H);
  }
  /** Where a hand is: 1 right, -1 left. */
  hand(sd, out) {
    const a = this.u.ar.value, [th, f] = sd > 0 ? [a.x, a.y] : [a.z, a.w], { root: r, La: L } = this.S; let x = r.x, y = r.y; for (let i = 0; i < 18; i++) { const u = (i + .5) / 18, g = th + f * smooth(.08, .92, u) - .16 * smooth(.5, 1, u) * Math.sin(time.value * 1.6 + this.u.ph.value); x += Math.sin(g) * L / 18; y -= Math.cos(g) * L / 18; } return this.at(x * sd, y, out);
  }
  // Pick a pose, ease both arms there, and keep them clear of the body and head. `arms` holds them somewhere: [right shoulder, right bend, left shoulder, left bend].
  pose(dt) {
    const { S, sp } = this, t = time.value, ph = this.u.ph.value, go = this.u.go.value, tk = smooth(.15, .6, this.u.talk.value), pick = (L, rate, o) => L[Math.floor(Math.abs(Math.sin(Math.floor(t * rate + o) * 78.233 + ph * 9)) * 997) % L.length], to = (P, Q, w) => [lerp(P[0], Q[0], w), lerp(P[1], Q[1], w)];
    const idle = [[.92, -.85], [.80, -.50], [.62, .55], [1.0, -1.05], [.55, .95]]; let A = pick(idle, .15, ph + .3), B = pick(idle, .12, ph + 4.1); A = [A[0] + .07 * Math.sin(t * .8 + ph), A[1] + .16 * Math.sin(t * 1.1 + ph * 2)]; B = [B[0] + .07 * Math.sin(t * .7 + ph + 2), B[1] + .16 * Math.sin(t * .95 + ph + 1)]; let bow = .012 * Math.sin(t * .6 + ph) + this.lean;
    if (tk > .01) { A = to(A, pick([[1.05, 1.0], [.70, 1.7], [1.35, .5], [.60, 1.3], [.9, 1.4]], .55, ph), tk); B = to(B, pick([[.9, -.9], [1.15, .8], [.65, .7], [.75, 1.5]], .45, ph + .5), tk); bow += tk * .03 * Math.sin(t * 1.4 + ph); }
    if (go > .01) { A = to(A, [.68 + .20 * Math.sin(t * 6), .55 + .40 * Math.sin(t * 6 - .9)], go); B = to(B, [.68 - .20 * Math.sin(t * 6), .55 - .40 * Math.sin(t * 6 - .9)], go); }
    if (this.arms) { const h = this.arms; if (h[0] != null) A = [h[0], h[1]]; if (h[2] != null) B = [h[2], h[3]]; }
    [A[0], A[1], B[0], B[1], bow].forEach((v, i) => sp[i].to = v);
    for (let n = Math.max(1, Math.ceil(dt / .017)), h = dt / n; n--;) for (const s of sp) { s.v += (s.k * (s.to - s.x) - s.c * s.v) * h; s.x += s.v * h; }
    const a = this.arms ? [sp[0].x, sp[1].x] : this.clear(sp[0].x, sp[1].x), b = this.arms ? [sp[2].x, sp[3].x] : this.clear(sp[2].x, sp[3].x); this.u.ar.value.set(a[0], a[1], b[0], b[1]); this.u.bow.value = sp[4].x;
  }
  clear(th, f) { // the same curve the shader draws, both edges, with a little air
    const { root: r, La: L, edge, r0 } = this.S, wv = .16 * Math.sin(time.value * 1.6 + this.u.ph.value), N = 24; th = clamp(th, .1, 2.4); f = clamp(f, -2, 3.2);
    const hit = () => { let x = r.x, y = r.y; for (let i = 0; i < N; i++) { const u = (i + .5) / N * 1.06, g = th + f * smooth(.08, .92, u) - smooth(.5, 1, u) * wv, sn = Math.sin(g), cs = Math.cos(g); x += sn * L * 1.06 / N; y -= cs * L * 1.06 / N; if (u < .3) continue;
      for (const v of [-r0 * 1.12, r0 * 1.12]) if (x + cs * v - .012 < edge[clamp(Math.round((y + sn * v) * 56), 0, 63)]) return y > r.y ? 1 : -1; } return 0; };
    for (let i = 0; i < 60; i++) { const bad = hit(); if (!bad) return [th, f]; if (bad > 0) { th -= .035; f *= .94; } else { th += .035; if (f < 0) f *= .90; } }
    f = 0; for (th = 1.3; th > .4 && hit(); th -= .06); return [th, f];
  }
}
