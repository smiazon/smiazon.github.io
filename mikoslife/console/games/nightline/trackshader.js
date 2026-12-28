// NIGHTLINE: the surface of a circuit: tarmac, rubber, kerbs, paint, run off, land and water, wet or dry, all in one shader.
import { COMMON } from './shaders.js';
import { INK_GLSL, INK_ROAD, INK_L } from './inkglsl.js';
export const RUN = { concrete: 0, asphalt: 1, gravel: 2, grass: 3 };
export const trackShader = {
  vertexShader: /* glsl */`
    attribute vec4 aT; attribute vec3 aK; // aT: metres along, metres across, half width, racing line. aK: kerb left, kerb right, wall distance
    uniform mat4 uMirror; varying vec4 vT, vRefl; varying vec3 vK, vWorld, vNor;
    void main(){ vT = aT; vK = aK; vWorld = position; vNor = normal; vRefl = uMirror * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tMirror; uniform float uTime, uFogDensity, uReflect, uWet, uRain, uLap, uRunKind, uPole, uWater; uniform vec3 uFogColor, uSky, uLand, uLand2, uKerbA, uKerbB, uLampC; uniform vec4 uHead[8]; uniform float uHeadI[8]; uniform vec2 uTun; uniform vec2 uTow[3];
    varying vec4 vT, vRefl; varying vec3 vK, vWorld, vNor;
    ${COMMON} ${INK_GLSL}
    float bandAA(float d, float a, float b){ float w = fwidth(d) + 1e-4; return smoothstep(a - w, a + w, d) * (1.0 - smoothstep(b - w, b + w, d)); }
    /** where the slipstream pulls twice: arrows at the start, a thin line inside each edge after that */
    float tow(float s, float lat, float hw, float r){
      float o = 0.0; for (int i = 0; i < 3; i++) { if (uTow[i].x < 0.0) continue; float q = s - uTow[i].x; if (q < 0.0) q += uLap; float l = uTow[i].y - uTow[i].x; if (q > l) continue; float c = fract((q + abs(lat) * 0.9) / 9.0); o = max(o, step(q, 42.0) * step(abs(lat), hw * 0.62) * step(c, 0.3)); o = max(o, step(r, -0.95) * step(-1.3, r) * step(fract(q / 6.0), 0.6)); } return o;
    }
    /** the same ground, printed: a pink road with dashes down the middle, everything beside it in flat plates */
    vec3 printed(vec2 p, float s, float lat, float hw, float r, float kerb){
      if (hw < 0.1) { if (uWater > 0.5 && vWorld.y < -1.2) { float w = vnoise(vec2(p.x * 0.02 + uTime * 0.1, p.y * 0.16 + uTime * 0.25)); return w > 0.78 ? ${INK_L[2]} : ${INK_L[1]}; } return ${INK_L[0]}; }
      float dash = step(abs(lat), hw * 0.055) * step(fract(s / 11.0), 0.46), ch = step(0.5, fract(s / 3.0));
      if (s < 1.6 && r < 0.0) { vec2 c = floor(vec2(s / 0.8, lat / 0.8)); return mod(c.x + c.y, 2.0) > 0.5 ? ${INK_L[4]} : ${INK_L[0]}; }
      if (r < -0.45 && tow(s, lat, hw, r) > 0.5) return ${INK_L[3]}; if (r < -0.45) return mix(${INK_ROAD}, ${INK_L[4]}, dash); if (r < 0.0) return ${INK_L[4]}; if (r < 1.25 && kerb > 0.15) return ch > 0.5 ? ${INK_L[3]} : ${INK_L[1]}; return r < 1.35 ? ${INK_L[1]} : ${INK_L[0]};
    }
    void main(){
      if (uInk.z > 0.0 && inkEdge(gl_FragCoord.xy) < 0.0) { gl_FragColor = vec4(printed(vWorld.xz, vT.x, vT.y, vT.z, abs(vT.y) - vT.z, vT.y > 0.0 ? vK.y : vK.x), 1.0); return; }
      vec2 p = vWorld.xz; float s = vT.x, lat = vT.y, hw = vT.z, r = abs(lat) - hw, dist = length(cameraPosition - vWorld);
      float isRoad = step(r, 0.0) * step(0.1, hw), track = step(0.1, hw), aw = fwidth(r) + 1e-4;
      float n1 = fbm(p * 0.33), n2 = vnoise(p * 2.7), n3 = vnoise(p * 11.0) * smoothstep(60.0, 12.0, dist);
      vec3 land = mix(uLand, uLand2, smoothstep(0.3, 0.7, fbm(p * 0.06 + 3.0))) * (0.62 + 0.6 * n1) + n3 * uLand * 0.35;
      vec3 col = land; float wetK = 0.25, paint = 0.0, spec = 0.0;
      float kerb = lat > 0.0 ? vK.y : vK.x, wall = vK.z;
      if (track > 0.5) {
        vec3 tar = vec3(0.062, 0.063, 0.068) * (0.72 + 0.5 * n1) + n2 * 0.009 + n3 * 0.011;
        // the line everybody drives: dark rubber, polished
        float dl = lat - vT.w, rub = exp(-dl * dl / 3.4) * (0.75 + 0.25 * vnoise(vec2(s * 0.05, lat * 3.0)));
        float marbles = smoothstep(3.0, 5.5, abs(dl)) * step(0.72, vnoise(p * 5.0)) * 0.25;
        vec3 road = tar * (1.0 - 0.42 * rub) + marbles * 0.012;
        road *= 1.0 - 0.25 * step(0.86, vnoise(vec2(floor(s / 23.0) * 3.1, floor(lat / 5.0) * 7.7))) ; // patched
        road *= 1.0 - 0.35 * smoothstep(0.03, 0.0, abs(fract(s / 46.0) - 0.5) * 46.0) ; // joints
        // run off
        vec3 off; float kind = uRunKind;
        if (kind < 0.5) { off = vec3(0.075, 0.075, 0.078) * (0.8 + 0.4 * n1) * (1.0 - 0.4 * smoothstep(0.06, 0.0, abs(fract(s / 6.0) - 0.5) * 6.0)); wetK = 0.8; }
        else if (kind < 1.5) { off = tar * 1.25; float ch = bandAA(fract((s + r * 1.4) / 9.0), 0.0, 0.5); float zone = smoothstep(2.4, 2.6, r) * smoothstep(9.2, 9.0, r) * smoothstep(0.02, 0.2, kerb); off = mix(off, mix(uKerbB, uKerbA * 0.8, ch) * 0.42, zone * 0.85); wetK = 0.8; }
        else if (kind < 2.5) { float g = vnoise(p * 8.0) * 0.6 + vnoise(p * 21.0) * 0.4; vec3 grav = vec3(0.16, 0.145, 0.125) * (0.45 + 0.8 * g); float zone = smoothstep(2.6, 3.4, r + n1) * smoothstep(0.02, 0.25, kerb); off = mix(land, grav, zone); wetK = 0.3; }
        else { float mow = 0.85 + 0.3 * step(0.5, fract(s / 14.0)); off = land * mow; wetK = 0.2; }
        // a strip of tarmac beside the line before the run off starts
        off = mix(tar * 1.1, off, smoothstep(1.3, 1.5, r));
        col = mix(road, off, smoothstep(-aw, aw, r)); if (isRoad > 0.5) wetK = 1.0; else if (r < 1.4) wetK = 1.0;
        // white edge line, kerbs, start line, grid boxes
        float ed = bandAA(r, -0.42, -0.22), wear = 0.6 + 0.4 * smoothstep(0.2, 0.6, vnoise(p * 0.9)); col = mix(col, vec3(0.42), ed * wear); paint = ed; { float tw = tow(s, lat, hw, r) * wear; col = mix(col, vec3(0.5, 0.25, 0.16), tw * 0.9); paint = max(paint, tw * 0.8); }
        float kb = bandAA(r, 0.0, 1.25) * smoothstep(0.05, 0.3, kerb); if (kb > 0.0) { float st = fract(s / 3.0), wa = fwidth(s / 3.0); float t = smoothstep(0.5 - wa, 0.5 + wa, st) * (1.0 - smoothstep(1.0 - wa, 1.0, st)); vec3 kc = mix(uKerbA, uKerbB, mix(t, 0.5, clamp(wa * 2.0, 0.0, 1.0))) * (0.36 + 0.16 * n2) * (0.85 + 0.15 * sin(r * 5.0)); col = mix(col, kc, kb); paint = max(paint, kb * 0.6); }
        float sl = min(s, uLap - s);
        if (s < 1.2 && isRoad > 0.5) { vec2 c = floor(vec2(s / 0.6, lat / 0.6)); col = mix(vec3(0.02), vec3(0.5), mod(c.x + c.y, 2.0)); paint = 0.7; }
        float gb = uLap - s - 6.0; if (gb > 0.0 && gb < 98.0 && isRoad > 0.5) { float k = floor(gb / 8.0), u = gb - k * 8.0, sd = (mod(k, 2.0) < 0.5 ? 1.0 : -1.0) * hw * 0.42, x = abs(lat - sd); float bx = bandAA(u, 0.0, 0.18) * step(x, 1.3) + bandAA(x, 1.14, 1.32) * step(u, 1.6); col = mix(col, vec3(0.5), min(1.0, bx) * 0.85); paint = max(paint, bx); }
        spec = rub * 0.3;
      }
      // ---- water ----
      vec2 dis = vec2(vnoise(p * 1.3 + uTime * 0.2) - 0.5, vnoise(p * 1.1 - uTime * 0.17) - 0.5) * 0.006; float water = track < 0.5 && uWater > 0.5 && vWorld.y < -1.2 ? 1.0 : 0.0;
      float pud = smoothstep(0.7 - 0.2 * uWet, 0.86 - 0.18 * uWet, fbm(p * 0.05 + 7.3)) * wetK * step(0.05, uWet); if (track > 0.5) pud = max(pud, uWet * 0.75 * smoothstep(-1.2, 0.1, r) * step(r, 0.0)) * (track > 0.5 ? 1.0 - 0.55 * exp(-(lat - vT.w) * (lat - vT.w) / 2.6) : 1.0);
      float ring = 0.0; vec2 rdir = vec2(0.0);
      if (uRain > 0.02 && dist < 70.0) for (int k = 0; k < 2; k++) { vec2 rp = p * (k == 0 ? 1.5 : 2.3) + float(k) * 5.3, ri = floor(rp), rf = fract(rp) - 0.5; float ph = hash12(ri + float(k) * 11.0), rt = fract(uTime * (1.1 + 0.3 * float(k)) + ph); rf += (vec2(hash12(ri + 1.7), hash12(ri + 4.1)) - 0.5) * 0.4; float r1 = (1.0 - rt) * smoothstep(0.06, 0.0, abs(length(rf) - rt * 0.42)) * step(ph, uRain * 0.95 + 0.05); ring += r1; rdir += rf * r1; }
      dis = dis * (1.0 - pud * 0.6) + rdir * 0.045 * (0.35 + 0.65 * pud);
      if (water > 0.5) { col = vec3(0.004, 0.009, 0.014); pud = 1.0; wetK = 1.0; dis = vec2(vnoise(p * 0.12 + vec2(uTime * 0.15, 0.0)) - 0.5, vnoise(p * 0.08 + vec2(0.0, uTime * 0.11)) - 0.5) * 0.045 + (vnoise(p * 0.9 + uTime * 0.6) - 0.5) * 0.012; }
      // ---- light ----
      float inTun = track * step(uTun.x, s) * step(s, uTun.y); vec3 light = uSky * (0.7 + 0.3 * vNor.y);
      if (track > 0.5 && inTun < 0.5) { float k = floor(s / uPole + 0.5), ds = s - k * uPole, side = mod(k, 2.0) < 0.5 ? 1.0 : -1.0, dx = lat - side * (hw + 1.0); float q = ds * ds / (uPole * uPole * 0.085) + dx * dx / 190.0; light += uLampC * (exp(-q) * 3.4 + 0.34); }
      else if (track < 0.5) light += uLampC * 0.7 * exp(-max(0.0, wall) * 0.028);
      if (inTun > 0.5) { light = vec3(0.03) + vec3(1.0, 0.5, 0.14) * (0.6 + 0.4 * cos(s * 0.7854)) * 1.7; }
      if (water > 0.5) light = uSky;
      for (int i = 0; i < 8; i++) { if (uHeadI[i] <= 0.0) continue; vec2 v = p - uHead[i].xy, dir = uHead[i].zw; float al = dot(v, dir); if (al < -1.0 || al > 80.0) continue; float la = length(v - dir * al); light += vec3(0.95, 0.93, 0.88) * smoothstep(al * 0.32 + 1.6, al * 0.08, la) * smoothstep(75.0, 4.0, al) * smoothstep(-1.0, 3.0, al) * 0.62 * uHeadI[i] * 1.7; }
      vec3 lit = col * light;
      // ---- mirror ----
      vec3 V = normalize(cameraPosition - vWorld); float fres = 0.12 + 0.88 * pow(1.0 - max(dot(V, normalize(vNor)), 0.0), 3.2);
      float amt = mix((0.07 + 0.62 * uWet + spec * 0.25) * wetK, 1.0, pud) * (1.0 - paint * 0.5) * fres; vec2 uv = vRefl.xy / vRefl.w + dis; float sp = mix(0.021 - 0.008 * uWet, 0.003, pud);
      float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5; vec3 rf2 = vec3(0.0); float ws = 0.0;
      for (int k = -3; k <= 3; k++) { float o = (float(k) + ign) / 3.0, w = exp(-o * o * 1.7); rf2 += texture2D(tMirror, uv + vec2(0.0, o * sp * 2.6)).rgb * w; ws += w; } rf2 /= ws;
      lit = mix(lit, lit * (1.0 - amt * 0.5) + rf2 * amt, uReflect); lit += vec3(0.5, 0.6, 0.8) * ring * (0.4 + pud) * 0.035 * wetK;
      gl_FragColor = vec4(applyFog(lit, dist, uFogColor, uFogDensity), 1.0);
    }`,
};
