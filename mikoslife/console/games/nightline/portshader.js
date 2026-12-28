// NIGHTLINE: the walls of Old Montréal, the water of the port and the stone the quays are made of.
// Styles: 0 greystone shop house, 1 fieldstone house, 2 brick warehouse, 3 bank and hall, 4 church, 5 shed, 6 early skyscraper, 7 glass, 8 concrete silo.
import { COMMON } from './shaders.js';
import { LIT } from './ground.js';
export const wallShader = {
  name: 'NightlinePort',
  vertexShader: /* glsl */`attribute vec4 aA, aB, aC; varying vec3 vW; varying vec4 vA, vB, vC;
    void main(){ vW = position; vA = aA; vB = aB; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`uniform vec3 uFogColor, uSky; uniform float uFogDensity, uTime; uniform vec4 uSiren; varying vec3 vW; varying vec4 vA, vB, vC;
    ${COMMON} ${LIT}
    float bx(vec2 f, vec2 a, vec2 b){ return step(a.x, f.x) * step(f.x, b.x) * step(a.y, f.y) * step(f.y, b.y); }
    vec3 pal(float k, vec3 a, vec3 b, vec3 c, vec3 d){ return k < 0.25 ? a : k < 0.5 ? b : k < 0.75 ? c : d; }
    /* an opening with a round or flattened head. k: how much of its height is arch */ float arch(vec2 q, float k){ float t = 1.0 - k * 4.0 * (q.x - 0.5) * (q.x - 0.5); return step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, t); }
    void main(){
      vec2 nw = vA.xy; float u = vA.z, W = vA.w, h = vB.x, v = vB.y, T = vB.z, seed = vB.w, st = floor(vC.x), roof = vC.x - st, litR = vC.y, shopF = vC.z, gr = vC.w;
      float r1 = hash12(vec2(seed, 1.3)), r2 = hash12(vec2(seed, 7.9)), r3 = hash12(vec2(seed, 13.7)), r4 = hash12(vec2(seed, 21.1)), dist = length(cameraPosition - vW), aa = clamp(1.0 - (dist - 150.0) / 320.0, 0.2, 1.0), near = smoothstep(95.0, 30.0, dist);
      vec3 lamp = lampAt(vW.xz + nw * 3.2), light = uSky * 1.35 + lamp * exp(-max(h - 2.5, 0.0) / 7.0) * 0.95; light *= 0.82 + 0.18 * abs(nw.x); vec3 col;
      vec3 base = st < 0.5 ? mix(vec3(0.155, 0.155, 0.155), vec3(0.2, 0.185, 0.16), r3) * (0.8 + 0.4 * r1) : st < 1.5 ? mix(vec3(0.15, 0.142, 0.128), vec3(0.19, 0.17, 0.142), r3) : st < 2.5 ? pal(r3, vec3(0.15, 0.056, 0.036), vec3(0.125, 0.045, 0.034), vec3(0.17, 0.1, 0.06), vec3(0.1, 0.05, 0.04)) : st < 3.5 ? mix(vec3(0.23, 0.215, 0.185), vec3(0.2, 0.2, 0.195), r3) : st < 4.5 ? vec3(0.17, 0.165, 0.155) : st < 5.5 ? pal(r3, vec3(0.12, 0.13, 0.135), vec3(0.16, 0.15, 0.13), vec3(0.1, 0.12, 0.13), vec3(0.17, 0.165, 0.15)) : st < 6.5 ? mix(vec3(0.185, 0.17, 0.145), vec3(0.15, 0.15, 0.15), r3) : st < 7.5 ? vec3(0.03, 0.036, 0.05) : vec3(0.165, 0.158, 0.145);
      float grain = 0.74 + 0.38 * fbm(vec2(u, h) * 0.35 + seed), H = h + T - v;
      if (roof > 0.7) { // slopes: slate, tin and green copper, with a row of dormers
        vec3 rc = roof > 0.85 ? vec3(0.1, 0.152, 0.132) : r2 < 0.55 ? vec3(0.05, 0.056, 0.068) : vec3(0.13, 0.135, 0.145); float rib = roof > 0.85 || r2 >= 0.55 ? step(0.9, fract(u * 1.7)) : max(step(0.86, fract(h * 2.6)), step(0.92, fract(u * 1.9 + 0.5 * step(0.5, fract(h * 1.3))))); col = rc * grain * (1.0 - 0.4 * rib * aa) * (uSky * 2.2 + lamp * 0.1 + 0.015);
        if (W > 5.0 && T < 0.0 && roof < 0.85) { float n = max(1.0, floor(W / 3.6 + 0.5)); vec2 f = vec2(fract(u / (W / n)), v); float fr = bx(f, vec2(0.3, 0.1), vec2(0.7, 0.82)), wi = bx(f, vec2(0.36, 0.16), vec2(0.64, 0.72)), on = step(0.6, hash12(vec2(floor(u / (W / n)), seed))); col = mix(col, vec3(0.17, 0.165, 0.15) * (uSky * 2.0 + 0.06), fr); col = mix(col, on > 0.5 ? vec3(1.0, 0.66, 0.36) * 0.5 : vec3(0.008, 0.01, 0.016), wi * (1.0 - 0.7 * step(0.45, abs(fract(f.x * 3.5) - 0.5)))); }
      } else if (roof > 0.4) { col = vec3(0.045, 0.045, 0.05) * (0.7 + 0.5 * vnoise(vW.xz * 0.4)) * (uSky * 1.6 + 0.02); }
      else {
        float ww, wh, ark = 0.0; vec2 lo, hi;
        if (st < 0.5) { ww = 2.35; wh = 3.7; lo = vec2(0.22, 0.12); hi = vec2(0.78, 0.86); ark = r1 < 0.4 ? 0.34 : r1 < 0.75 ? 0.14 : 0.0; }
        else if (st < 1.5) { ww = 2.7; wh = 2.9; lo = vec2(0.31, 0.22); hi = vec2(0.69, 0.82); }
        else if (st < 2.5) { ww = 3.0; wh = 3.9; lo = vec2(0.17, 0.16); hi = vec2(0.83, 0.84); ark = 0.16; }
        else if (st < 3.5) { ww = 3.6; wh = 5.0; lo = vec2(0.27, 0.12); hi = vec2(0.73, 0.88); ark = 0.36; }
        else if (st < 4.5) { ww = 5.2; wh = max(6.0, T - 1.4); lo = vec2(0.34, 0.06); hi = vec2(0.66, 0.86); ark = 0.3; }
        else if (st < 5.5) { ww = 7.0; wh = 3.4; lo = vec2(0.1, 0.2); hi = vec2(0.9, 0.62); }
        else if (st < 6.5) { ww = 2.5; wh = 3.6; lo = vec2(0.26, 0.16); hi = vec2(0.74, 0.86); }
        else if (st < 7.5) { ww = 1.6; wh = 3.7; lo = vec2(0.05, 0.1); hi = vec2(0.95, 0.94); }
        else { ww = 9.0; wh = 1e3; lo = vec2(2.0); hi = vec2(3.0); }
        float nx = max(1.0, floor(W / ww + 0.4)); ww = W / nx; float crown = st < 0.5 ? 1.0 : st < 1.5 ? 0.5 : st < 2.5 ? 0.9 : st < 3.5 ? 1.5 : 0.4, top = max(0.1, T - crown), ny = max(1.0, floor(top / wh + 0.25)); if (st < 7.5) wh = top / ny;
        vec2 g = vec2(u / ww, v / wh), c = floor(g), f = fract(g), q = (f - lo) / (hi - lo); float up = step(0.0, v) * step(v, top) * step(2.2, top) * step(1.9, W), side = 0.18 / ww;
        float win = arch(q, ark) * up, bigger = arch((f - lo + vec2(0.16 / ww, 0.0)) / (hi - lo + vec2(0.32 / ww, 0.24 / wh)), ark) * up, hs = hash12(c + seed * 13.17), on = step(1.0 - litR, hs), hb = hash12(c + 3.1 + seed), hc = hash12(c * 1.7 + seed);
        vec3 wc = st > 6.5 && st < 7.5 ? (hc < 0.6 ? vec3(0.75, 0.88, 1.0) : vec3(1.0, 0.86, 0.66)) : mix(vec3(1.0, 0.6, 0.28), vec3(1.0, 0.82, 0.58), hc);
        float room = (0.16 + 0.5 * hb * hb) * (0.5 + 0.6 * q.y); { float cur = hash12(c + 9.7 + seed); if (cur > 0.7) room *= 0.4 + 0.6 * step(q.x, 0.5); else if (cur < 0.12) room *= 1.0 - 0.75 * smoothstep(0.17, 0.12, length((q - vec2(0.35 + hb * 0.3, 0.3)) * vec2(1.0, 0.8))); }
        vec3 pane = mix(mix(uFogColor * 1.1, uSky * 0.4, 0.4) * (0.3 + 0.4 * hash12(c + 31.0)), wc * room, on), wall = base * grain, trim = min(vec3(0.27), base * 1.35 + 0.025); float bars = 0.0;
        // ---- what the wall is laid from ----
        if (st < 0.5 || (st > 2.5 && st < 4.5) || (st > 5.5 && st < 6.5)) { float ch = st > 2.5 && st < 3.5 ? 0.62 : 0.42, ro = floor(h / ch); vec2 t = vec2(fract(u / (ch * 2.2) + 0.5 * mod(ro, 2.0) + 0.3 * hash12(vec2(ro, seed))), fract(h / ch)); wall *= 0.86 + 0.28 * mix(0.5, hash12(vec2(floor(u / (ch * 2.2) + 0.5 * mod(ro, 2.0)), ro)), near); wall *= 1.0 - 0.28 * near * step(0.93, max(t.x, t.y)); }
        else if (st < 1.5) { vec2 p = vec2(u * 1.7, h * 2.5), ip = floor(p), fp = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), rp = o + 0.2 + 0.6 * vec2(hash12(ip + o + seed), hash12(ip + o + 17.0)) - fp; float d = dot(rp, rp); if (d < d1) { d2 = d1; d1 = d; id = hash12(ip + o + 3.0); } else if (d < d2) d2 = d; } wall *= mix(1.0, (0.72 + 0.6 * id) * (1.0 - 0.45 * smoothstep(0.09, 0.02, sqrt(d2) - sqrt(d1))), near * 0.9 + 0.1); }
        else if (st < 2.5) { vec2 t = vec2(fract(u * 2.3 + 0.5 * step(0.5, fract(h * 3.0))), fract(h * 6.0)); wall *= 1.0 - 0.3 * near * step(0.86, max(t.x, t.y)); wall *= 0.86 + 0.28 * vnoise(vec2(u * 0.7, h * 0.35) + seed); }
        else if (st > 4.5 && st < 5.5) wall *= 0.8 + 0.25 * step(0.5, fract(u * 2.4)) * aa;
        else if (st > 7.5) { float tub = abs(fract(u / 7.6) - 0.5) * 2.0; wall *= (0.42 + 0.62 * sqrt(max(0.0, 1.0 - tub * tub))) * (1.0 - 0.2 * step(0.97, fract(h / 1.8)) * near) * (0.75 + 0.45 * vnoise(vec2(u * 0.5, h * 0.05) + seed)); }
        wall *= 0.72 + 0.28 * smoothstep(0.0, 5.0, h); // the damp foot of every old wall
        // ---- trim ----
        if (st < 0.5) { float band = step(0.955, f.y) * up, quo = step(min(u, W - u), 0.32 + 0.16 * step(0.5, fract(h * 1.19))) * step(4.0, W); wall = mix(wall, trim * grain, max(max(band, quo), bigger * 0.85)); wall *= 1.0 - 0.4 * step(f.y, 0.03) * up; bars = max(step(abs(q.y - 0.55), 0.025), step(abs(q.x - 0.5), 0.045)); }
        else if (st < 1.5) { wall = mix(wall, trim * 1.05 * grain, bigger * (1.0 - win)); bars = max(step(abs(q.x - 0.5), 0.06), step(0.88, fract(q.y * 4.0))); if (r2 > 0.55) { float sh = (bx(f, lo - vec2(0.17, 0.0), vec2(lo.x - 0.03, hi.y)) + bx(f, vec2(hi.x + 0.03, lo.y), hi + vec2(0.17, 0.0))) * up; wall = mix(wall, pal(r4, vec3(0.05, 0.1, 0.08), vec3(0.13, 0.04, 0.035), vec3(0.04, 0.06, 0.1), vec3(0.1, 0.09, 0.07)) * (0.7 + 0.3 * step(0.4, fract(h * 10.0)) * near + 0.3 * (1.0 - near)), sh); } }
        else if (st < 2.5) { wall = mix(wall, vec3(0.2, 0.19, 0.17) * grain, max(bigger * step(0.96, q.y + ark * 4.0 * (q.x - 0.5) * (q.x - 0.5)), bx(f, vec2(lo.x - 0.03, lo.y - 0.045), vec2(hi.x + 0.03, lo.y)) * up)); bars = max(step(0.45, abs(fract(q.x * 3.0) - 0.5)), step(0.92, fract(q.y * 3.0))); }
        else if (st < 3.5) { float pil = smoothstep(0.15, 0.13, abs(f.x - 0.0)) + smoothstep(0.85, 0.87, f.x); wall = mix(wall, trim * grain, min(1.0, pil) * up); wall *= 1.0 - 0.35 * (step(abs(f.x - 0.14), 0.012) + step(abs(f.x - 0.86), 0.012)) * up; wall = mix(wall, trim * grain, bigger * 0.8); bars = max(step(abs(q.x - 0.5), 0.035), step(0.94, fract(q.y * 3.0))); }
        else if (st < 4.5) { wall = mix(wall, trim * grain, bigger * 0.9); bars = max(step(abs(q.x - 0.5), 0.05), step(0.93, fract(q.y * 7.0))); pane = pal(hash12(floor(q * vec2(4.0, 14.0)) + c), vec3(0.32, 0.05, 0.04), vec3(0.05, 0.1, 0.34), vec3(0.4, 0.26, 0.05), vec3(0.06, 0.2, 0.12)) * (0.4 + 0.5 * r1); }
        else if (st < 5.5) { bars = max(step(0.46, abs(fract(q.x * 6.0) - 0.5)), step(0.44, abs(fract(q.y * 2.0) - 0.5))); up *= step(0.42, r1 + 0.2 * hash12(vec2(c.x, seed))); win *= up; }
        else if (st < 6.5) { float pier = step(f.x, 0.13) + step(0.87, f.x); wall = mix(wall * (1.0 - 0.35 * step(f.y, 0.16) * up), trim * grain, min(1.0, pier) * up); bars = max(step(abs(q.x - 0.5), 0.05), step(abs(q.y - 0.55), 0.03)); }
        pane *= 1.0 - 0.72 * bars; if (st > 6.5 && st < 7.5) pane = mix(pane, uSky * 0.3 + uFogColor * 0.5 * smoothstep(0.0, 120.0, h), 0.35);
        // ---- light thrown up the stone from the pavement: the quarter is lit like a stage at night ----
        float show = st > 2.5 && st < 4.5 ? 1.0 : st < 0.5 ? step(0.52, r4) : st < 1.5 ? step(0.8, r4) : st > 5.5 && st < 6.5 ? 0.6 * step(0.3, r4) : st > 7.5 ? 0.5 : 0.0; vec3 warm = st > 7.5 ? vec3(0.45, 0.6, 1.0) : mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.8, 0.56), r2);
        if (show > 0.0) { float sp = st > 7.5 ? 7.6 : ww, x2 = (fract(u / sp + 0.5) - 0.5) * sp, y2 = max(0.0, st > 2.5 && st < 4.5 ? h - 0.4 : v + 0.3), wd = 0.35 + y2 * 0.2, beam = exp(-x2 * x2 / (wd * wd)) * exp(-y2 / (st > 7.5 ? 22.0 : st > 2.5 ? 9.0 : 4.6)) * step(0.01, y2); light += warm * beam * show * (st > 7.5 ? 1.2 : 2.6); if (st > 5.5 && st < 6.5 && T > 26.0) light += warm * smoothstep(T - 16.0, T, v) * 2.2; }
        col = mix(wall * light, pane, win);
        if (st < 5.5 || st > 7.5) col *= 1.0 - 0.45 * win * step(q.x, 0.09) * (1.0 - on); // the window sits deep in the wall
        // ---- cornice, bracket by bracket ----
        if (v > top && st < 7.5 && T > 2.0) { float k = (v - top) / max(0.1, T - top); vec3 cn = (st > 1.5 && st < 2.5 ? mix(base * 0.9, vec3(0.05, 0.1, 0.085), step(0.5, r2)) : trim) * grain * light * (k > 0.55 ? 1.35 : 0.8); if (k < 0.55 && st < 3.5) cn *= 0.45 + 0.75 * step(0.45, fract(u * 1.5)); if (st > 2.5 && st < 3.5 && k > 0.6) cn *= 0.4 + 0.7 * step(0.35, fract(u * 2.6)); col = cn; }
        // ---------- street level ----------
        if (v < 0.0 && st < 7.5 && !(st > 3.5 && st < 5.5)) {
          float bh = max(2.6, h - v), y = clamp(h / bh, 0.0, 1.0), bays = max(1.0, floor(W / (st < 1.5 && st > 0.5 ? 3.9 : 4.4) + 0.4)), bw = W / bays, bi = floor(u / bw); vec2 b = vec2(fract(u / bw), y); float k1 = hash12(vec2(bi, seed)), k2 = hash12(vec2(bi + 5.0, seed)); bool shopy = shopF > 0.5 && k1 < 0.8 && W > 3.2;
          vec3 tone = k2 < 0.55 ? vec3(1.0, 0.7, 0.4) : k2 < 0.75 ? vec3(1.0, 0.84, 0.62) : k2 < 0.88 ? vec3(0.86, 0.95, 1.0) : vec3(1.0, 0.46, 0.4), paint = pal(k2, vec3(0.13, 0.03, 0.03), vec3(0.025, 0.07, 0.055), vec3(0.03, 0.045, 0.11), vec3(0.03, 0.03, 0.034)), sh = wall * light;
          float ar = st < 0.5 ? 0.3 * step(0.5, r1) : st > 2.5 && st < 3.5 ? 0.34 : st > 0.5 && st < 2.5 ? 0.16 : 0.0; vec2 a0 = vec2(0.11, 0.1), a1 = vec2(0.89, 0.86);
          if (st > 2.5 && st < 3.5) sh *= 1.0 - 0.5 * step(0.9, fract(h / 0.62)); // deep joints under a bank
          if (shopy) { vec2 q2 = (b - a0) / (a1 - a0); float open = arch(q2, ar), fr = arch((b - a0 + vec2(0.035, 0.02)) / (a1 - a0 + vec2(0.07, 0.05)), ar); vec3 V3 = normalize(vW - cameraPosition); vec2 tw = vec2(-nw.y, nw.x); float px = dot(V3.xz, tw) / max(0.2, abs(dot(V3.xz, nw))), back = q2.x * bw * 0.8 + px * 0.6, ty = hash12(vec2(bi * 3.0 + 1.0, seed + 9.0)); vec3 ro = tone * (0.16 + 0.3 * q2.y + 0.25 * exp(-pow((q2.y - 0.95) * 9.0, 2.0)));
            if (ty < 0.38) { float ry = q2.y * 4.0, ri = floor(ry), ix = back * 4.5, ic = hash12(vec2(floor(ix), ri + bi * 7.0 + seed)), good = step(fract(ry), 0.3 + 0.42 * ic) * step(0.12, fract(ix)) * step(0.12, ic) * step(q2.y, 0.74); ro = mix(ro * 0.75, pal(ic, vec3(0.5, 0.12, 0.08), vec3(0.12, 0.3, 0.35), vec3(0.55, 0.45, 0.15), vec3(0.4, 0.38, 0.33)) * (0.4 + 0.6 * fract(ic * 7.0)), good * aa); ro *= 1.0 - 0.5 * step(0.93, fract(ry)) * step(q2.y, 0.78); }
            else { float lx = back * 1.2; vec2 lp = vec2(fract(lx) - 0.5, (q2.y - 0.8) * 2.6); ro = tone * (0.12 + 0.16 * q2.y) + vec3(1.0, 0.76, 0.42) * (exp(-dot(lp, lp) * 9.0) * 0.5 + smoothstep(0.012, 0.004, dot(lp, lp)) * 1.2); vec2 pp = vec2(fract(back * 1.05) - 0.5, q2.y); float man = max(step(length((pp - vec2(0.0, 0.52)) * vec2(1.0, 1.35)), 0.075), step(length((pp - vec2(0.0, 0.28)) * vec2(1.0, 0.8)), 0.16)); ro *= 1.0 - 0.75 * man * step(0.45, hash12(vec2(floor(back * 1.05), seed + bi))); ro *= 1.0 - 0.5 * step(q2.y, 0.24); }
            ro *= 1.0 - 0.85 * max(step(0.47, abs(fract(q2.x * 3.0) - 0.5)), step(abs(q2.y - 0.72), 0.018)); sh = mix(sh, paint * 1.5 * light, fr); sh = mix(sh, paint * 1.2 * light, open * step(q2.y, 0.13)); sh = mix(sh, ro * 0.7, open * step(0.13, q2.y)); }
          else { float dx = 0.2 + 0.25 * k1; float dh = min(0.76, 2.75 / bh); vec2 dq = (b - vec2(dx, 0.0)) / vec2(1.15 / bw, dh), wq = (b - vec2(0.66, 0.3)) / vec2(0.22, 0.42); float dr = arch(dq, 0.16), db = arch((b - vec2(dx - 0.16 / bw, 0.0)) / vec2(1.47 / bw, dh + 0.2 / bh), 0.16), wi = arch(wq, 0.12) * step(0.3, k2); sh = mix(sh, trim * grain * light, max(db, arch((b - vec2(0.635, 0.27)) / vec2(0.27, 0.54), 0.12) * step(0.3, k2))); sh = mix(sh, paint * 2.0 * light * (0.7 + 0.3 * step(0.12, fract(dq.x * 2.0 + 0.06))), dr * step(dq.y, 0.78)); sh = mix(sh, vec3(1.0, 0.7, 0.4) * 0.5, dr * step(0.8, dq.y)); sh = mix(sh, mix(vec3(0.01, 0.012, 0.018), vec3(1.0, 0.68, 0.36) * 0.35, step(0.55, k2)) * (1.0 - 0.7 * step(0.44, abs(fract(wq.x * 2.0) - 0.5))), wi); }
          sh = mix(sh, trim * grain * light * 1.1, step(-0.32, v)); col = sh * (0.4 + 0.6 * smoothstep(0.0, 0.5, h));
        }
        if (st > 4.5 && st < 5.5 && h < 4.4 && W > 9.0) { float n = max(1.0, floor(W / 9.0)), b2 = fract(u / (W / n)); float d = step(abs(b2 - 0.5), 0.26); col = mix(col, vec3(0.05, 0.055, 0.06) * (0.6 + 0.4 * step(0.5, fract(h * 3.0))) * (light + 0.05), d * step(h, 4.0)); col += vec3(1.0, 0.72, 0.4) * exp(-abs(h - 4.2) * 7.0) * 0.35 * d; }
        if (uSiren.w > 0.0) { float sd = length(vW.xz - uSiren.xy); col += base * mix(vec3(0.1, 0.25, 2.2), vec3(2.2, 0.12, 0.08), uSiren.z) * exp(-sd * sd / 300.0) * uSiren.w * 0.6; }
      }
      gl_FragColor = vec4(applyFog(col, dist, uFogColor, uFogDensity), 1.0);
    }`,
};

/** the river and the basins. The city hangs in it upside down, broken by the swell */
export const waterShader = {
  name: 'NightlineRiver',
  vertexShader: /* glsl */`uniform mat4 textureMatrix; varying vec3 vW; varying vec4 vR; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vR = textureMatrix * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse, tShore; uniform vec3 uFogColor, uSky; uniform float uFogDensity, uTime, uReflect, uFlat, uRain; uniform vec4 uWheel; varying vec3 vW; varying vec4 vR;
    ${COMMON} ${LIT}
    void main(){
      vec2 p = vW.xz; float t = uTime, dist = length(cameraPosition - vW), sh = (texture2D(tShore, (p - uMap.xy) * uMap.zw).r - 0.5) * -60.0; vec3 V = normalize(cameraPosition - vW); float fade = smoothstep(260.0, 30.0, dist);
      vec2 w1 = vec2(vnoise(p * 0.11 + vec2(t * 0.16, t * 0.05)), vnoise(p * 0.13 + vec2(9.0 - t * 0.09, t * 0.14))) - 0.5, w2 = (vec2(vnoise(p * vec2(0.55, 0.9) + t * 0.5), vnoise(p * vec2(0.9, 0.5) - t * 0.42)) - 0.5) * (0.3 + 0.7 * fade), n = w1 * 0.7 + w2 * 0.8;
      float fres = 0.1 + 0.9 * pow(1.0 - max(0.0, V.y), 3.2), far = smoothstep(40.0, 700.0, dist); vec3 deep = vec3(0.004, 0.011, 0.018) + uSky * 0.05, sky = uFogColor * 0.8 + uSky * 0.35, col = mix(deep, sky, fres * 0.55);
      // long shaky pillars of light under whatever burns on the shore
      vec3 st = vec3(0.0); vec2 d = normalize(p - cameraPosition.xz); for (int i = 1; i <= 7; i++) { float k = float(i) * float(i) * 2.4; st += lampAt(p + d * k + n.yx * k * 0.35) * exp(-k * 0.018); } col += st * fres * 0.075 * (0.35 + 1.3 * smoothstep(0.35, 0.7, vnoise(vec2(dot(p, vec2(-d.y, d.x)) * 0.9, dot(p, d) * 0.12 + t * 0.7))));
      if (uReflect > 0.0 && uFlat > 0.01) { vec2 uv = vR.xy / vR.w + n * vec2(0.022, 0.05) * (1.0 - 0.5 * far); if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) { vec3 q = texture2D(tDiffuse, uv).rgb * 0.5 + texture2D(tDiffuse, uv + vec2(0.0, 0.02)).rgb * 0.3 + texture2D(tDiffuse, uv - vec2(0.0, 0.03)).rgb * 0.2; float edge = smoothstep(0.0, 0.06, uv.x) * smoothstep(1.0, 0.94, uv.x) * smoothstep(0.0, 0.05, uv.y); col = mix(col, q * 0.92 + deep, fres * 0.85 * uFlat * edge * uReflect); } }
      vec2 wv = uWheel.xy - p; float wl = length(wv), al = dot(normalize(wv), -V.xz / max(0.001, length(V.xz))); col += mix(vec3(1.0, 0.3, 0.62), vec3(0.3, 0.7, 1.0), 0.5 + 0.5 * sin(t * 0.21)) * smoothstep(0.985, 1.0, al + n.x * 0.05) * exp(-wl / 170.0) * uWheel.z * fres * step(0.42, vnoise(p * vec2(0.7, 0.7) + t * 0.6));
      col += vec3(0.5, 0.56, 0.66) * step(0.985, vnoise(p * 1.9 + n * 6.0 + t * 0.35)) * fade * 0.12; col *= 0.6 + 0.4 * smoothstep(0.0, 9.0, sh); col += vec3(0.1, 0.11, 0.12) * smoothstep(1.7, 0.2, sh + 0.7 * sin(t * 0.7 + p.x * 0.4 + p.y * 0.3)) * step(0.42, vnoise(p * 1.7 + t * 0.3)) * 0.35;
      if (uRain > 0.03 && dist < 45.0) { vec2 rp = p * 1.6, ri = floor(rp), rf = fract(rp) - 0.5; float rt = fract(t * 1.2 + hash12(ri)); col += vec3(0.1, 0.12, 0.15) * (1.0 - rt) * smoothstep(0.06, 0.0, abs(length(rf) - rt * 0.42)) * step(hash12(ri + 3.0), uRain); }
      gl_FragColor = vec4(applyFog(col, dist, uFogColor, uFogDensity * 0.8), 1.0);
    }`,
};
