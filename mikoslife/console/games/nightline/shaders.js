// NIGHTLINE: GLSL for city surfaces, sky, beacons and the final post pass
export const COMMON = /* glsl */`
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
// street lighting changes with the district: sodium at the harbor, cool white in the centre, warm elsewhere
vec3 lampCol(vec2 p){
  float dc = max(abs(p.x - 480.0), abs(p.y - 480.0));
  vec3 c = mix(vec3(0.72, 0.86, 1.05), vec3(1.0, 0.66, 0.36), smoothstep(170.0, 240.0, dc));
  c = mix(c, vec3(1.0, 0.5, 0.16), smoothstep(690.0, 740.0, p.x));
  return c;
}
vec3 applyFog(vec3 col, float dist, vec3 fogCol, float dens){ float f = 1.0 - exp(-dens*dens*dist*dist); return mix(col, fogCol, clamp(f,0.0,1.0)); }
`;

// ---------------- ground (asphalt, markings, puddles, reflections, light pools) ----------------
export const groundShader = (reflect) => ({
  name: 'NightlineGround',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    tBlocks: { value: null }, uTime: { value: 0 },
    uFogColor: { value: null }, uFogDensity: { value: 0.0019 },
    uHead: { value: Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0, w: 0 })) },
    uHeadI: { value: new Array(8).fill(0) },
    uReflect: { value: 1 }, uWet: { value: 0.7 }, uRain: { value: 0.3 }, uSky: { value: null }, uSiren: { value: null },
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 vRefl; varying vec3 vWorld;
    void main(){
      vRefl = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */`
    ${reflect ? '#define REFLECT 1' : ''}
    uniform sampler2D tDiffuse; uniform sampler2D tBlocks;
    uniform float uTime; uniform vec3 uFogColor; uniform float uFogDensity; uniform float uReflect, uWet, uRain; uniform vec3 uSky; uniform vec4 uSiren;
    uniform vec4 uHead[8]; uniform float uHeadI[8];
    varying vec4 vRefl; varying vec3 vWorld;
    ${COMMON}
    #define B 80.0
    #define NB 12.0
    #define RW 9.0
    #define HW 12.0
    #define DOCKX 1000.0
    #define TUN0 104.0
    #define TUN1 440.0
    float line(float d, float a, float b){ return step(a, d) * step(d, b); }
    void main(){
      vec2 p = vWorld.xz;
      float t = uTime;
      float inCity = step(-RW, p.x) * step(p.x, NB*B + RW) * step(-RW, p.y) * step(p.y, NB*B + RW);
      float rx = floor(p.x / B + 0.5), rz = floor(p.y / B + 0.5);
      float fx = abs(p.x - rx * B), fz = abs(p.y - rz * B);
      float vRoad = inCity * step(fx, RW) * step(-0.5, rx) * step(rx, NB + 0.5);
      float hRoad = inCity * step(fz, RW) * step(-0.5, rz) * step(rz, NB + 0.5);
      // connectors to the highway
      float conn = step(fx, RW) * step(-B, p.y) * step(p.y, 0.0) * (step(abs(rx), 0.5) + step(abs(rx - 6.0), 0.5) + step(abs(rx - 12.0), 0.5));
      vRoad = max(vRoad, conn);
      float hwy = step(abs(p.y + B), HW) * step(-60.0, p.x) * step(p.x, DOCKX);
      float inSq = step(0.0, p.x) * step(p.x, NB*B) * step(0.0, p.y) * step(p.y, NB*B);
      float dd = abs(p.x - p.y) * 0.70710678, da = abs(p.x + p.y - NB*B) * 0.70710678;
      float dRoad = inSq * step(dd, RW), aRoad = inSq * step(da, RW);
      float road = max(max(vRoad, hRoad), max(hwy, max(dRoad, aRoad)));
      float inter = vRoad * hRoad;
      float water = step(DOCKX, p.x);
      float dock = step(NB*B + RW, p.x) * (1.0 - water) * step(-B - HW, p.y);

      // block type texture: r = type (0 plaza, 1 park, 2 yard, 3 hills)
      vec2 bi = floor(p / B);
      float btype = texture2D(tBlocks, (clamp(bi, 0.0, 15.0) + 0.5) / 16.0).r * 255.0;
      float inBlock = inCity * (1.0 - road);

      // ---------- albedo ----------
      float n1 = fbm(p * 0.35), n2 = vnoise(p * 2.7);
      vec3 asphalt = vec3(0.028, 0.03, 0.036) * (0.75 + 0.5 * n1) + n2 * 0.006;
      vec3 col = vec3(0.05, 0.05, 0.055) * (0.8 + 0.4 * n1);   // default concrete
      float rough = 0.7;
      // sidewalks: band next to roads
      float side = inBlock * (step(fx, RW + 4.0) + step(fz, RW + 4.0));
      vec2 tile = fract(p / 2.0);
      float seam = step(0.94, max(tile.x, tile.y));
      vec3 sw = vec3(0.075, 0.075, 0.08) * (0.85 + 0.3 * n1) - seam * 0.02;
      if (btype > 0.5 && btype < 1.5) col = mix(vec3(0.012, 0.035, 0.016), vec3(0.02, 0.05, 0.02), n1); // park grass
      if (btype > 1.5 && btype < 2.5) col = asphalt * 1.3;                                                 // harbor yard
      if (btype > 2.5) col = mix(vec3(0.035, 0.04, 0.03), vec3(0.05, 0.045, 0.04), n1);                   // heights
      col = mix(col, sw, min(1.0, side) * inCity);
      // curb line
      float curb = inBlock * (line(fx, RW, RW + 0.35) + line(fz, RW, RW + 0.35));
      col = mix(col, vec3(0.11), min(1.0, curb));
      if (dock > 0.5) { col = vec3(0.045, 0.045, 0.05) * (0.8 + 0.4 * n1); float ys = line(abs(p.x - (DOCKX - 3.0)), 0.0, 0.25); col = mix(col, vec3(0.5, 0.35, 0.02), ys); }
      if (road > 0.5) {
        col = asphalt * mix(1.45, 0.85, uWet); rough = 0.45;
        // patched tar, worn wheel tracks, manholes
        float patchN = vnoise(floor(p / vec2(5.0, 11.0)) * 3.7);
        col *= 1.0 - 0.3 * step(0.8, patchN);
        float seamT = smoothstep(0.012, 0.0, abs(vnoise(p * 0.16 + 3.0) - 0.5)) * 0.5;
        col *= 1.0 - seamT;
        float lane = vRoad > 0.5 ? fx : fz;
        col *= 1.0 - 0.16 * smoothstep(0.55, 0.0, min(abs(lane - 1.6), abs(lane - 3.2)));
        vec2 mc = floor(p / 20.0), mo = (mc + 0.5) * 20.0 + (vec2(hash12(mc), hash12(mc + 7.0)) - 0.5) * 12.0;
        float md = length(p - mo);
        if (hash12(mc + 3.0) > 0.45) col = mix(col, vec3(0.05) * (0.6 + 0.4 * step(0.5, fract((p.x + p.y) * 3.0))), smoothstep(0.5, 0.46, md));
      }

      // ---------- markings ----------
      float paint = 0.0; vec3 pcol = vec3(0.6);
      float yellow = 0.0;
      if (vRoad > 0.5 && inter < 0.5 && dRoad + aRoad < 0.5) {
        yellow += line(fx, 0.12, 0.3);
        paint += line(fx, 4.4, 4.6) * step(0.5, fract(p.y / 9.0));
        paint += line(fx, RW - 0.7, RW - 0.5);
      }
      if (hRoad > 0.5 && inter < 0.5 && dRoad + aRoad < 0.5) {
        yellow += line(fz, 0.12, 0.3);
        paint += line(fz, 4.4, 4.6) * step(0.5, fract(p.x / 9.0));
        paint += line(fz, RW - 0.7, RW - 0.5);
      }
      // crosswalks just outside intersections
      float cwv = vRoad * (1.0 - hRoad) * line(fz, RW + 0.6, RW + 3.6) * step(fx, RW - 1.0) * step(0.5, fract(p.x / 1.3));
      float cwh = hRoad * (1.0 - vRoad) * line(fx, RW + 0.6, RW + 3.6) * step(fz, RW - 1.0) * step(0.5, fract(p.y / 1.3));
      paint += (cwv + cwh) * inCity;
      if (dRoad > 0.5 && inter < 0.5) { yellow += line(dd, 0.12, 0.3); paint += line(dd, 4.4, 4.6) * step(0.5, fract((p.x + p.y) / 12.0)); }
      if (aRoad > 0.5 && inter < 0.5) { yellow += line(da, 0.12, 0.3); paint += line(da, 4.4, 4.6) * step(0.5, fract((p.x - p.y) / 12.0)); }
      if (hwy > 0.5) {
        float hz = abs(p.y + B);
        yellow += line(hz, 0.15, 0.35);
        paint += (line(hz, 3.9, 4.1) + line(hz, 7.9, 8.1)) * step(0.45, fract(p.x / 12.0));
        paint += line(hz, HW - 0.8, HW - 0.6);
      }
      float wear = smoothstep(0.25, 0.6, vnoise(p * 0.9));
      paint = min(1.0, paint) * (0.55 + 0.45 * wear);
      yellow = min(1.0, yellow) * (0.55 + 0.45 * wear);
      col = mix(col, vec3(0.3), paint * 0.82);
      col = mix(col, vec3(0.38, 0.25, 0.03), yellow * 0.85);
      rough = mix(rough, 0.6, max(paint, yellow));

      // ---------- wetness / puddles ----------
      float pud = smoothstep(0.66 - 0.16 * uWet, 0.8 - 0.14 * uWet, fbm(p * 0.045 + 7.3)) * (0.3 + 0.7 * road + 0.6 * dock);
      // water runs to the kerb
      pud = max(pud, road * uWet * 0.8 * smoothstep(RW - 1.6, RW, max(vRoad * fx * (1.0 - hRoad), hRoad * fz * (1.0 - vRoad))));
      vec3 N = vec3(0.0, 1.0, 0.0);
      // rain ripples in puddles
      float ring = 0.0; vec2 rdir = vec2(0.0);
      if (uRain > 0.02) {
        for (int k = 0; k < 2; k++) {
          vec2 rp = p * (k == 0 ? 1.5 : 2.3) + float(k) * 5.3; vec2 ri = floor(rp), rf = fract(rp) - 0.5;
          float ph = hash12(ri + float(k) * 11.0), rt = fract(t * (1.1 + 0.3 * float(k)) + ph);
          rf += (vec2(hash12(ri + 1.7), hash12(ri + 4.1)) - 0.5) * 0.4;
          float r1 = (1.0 - rt) * smoothstep(0.06, 0.0, abs(length(rf) - rt * 0.42)) * step(ph, uRain * 0.95 + 0.05);
          ring += r1; rdir += rf * r1;
        }
      }
      vec2 distort = vec2(vnoise(p * 1.3 + t * 0.2) - 0.5, vnoise(p * 1.1 - t * 0.17) - 0.5) * 0.006 * (1.0 - pud * 0.6);
      distort += rdir * 0.045 * (0.35 + 0.65 * pud);
      if (water > 0.5) {
        col = vec3(0.004, 0.01, 0.018);
        distort = vec2(vnoise(p * 0.12 + vec2(t * 0.15, 0.0)) - 0.5, vnoise(p * 0.08 + vec2(0.0, t * 0.11)) - 0.5) * 0.04
                + vec2(vnoise(p * 0.9 + t * 0.6) - 0.5) * 0.012;
        pud = 1.0; rough = 0.2;
      }

      // ---------- lighting ----------
      vec3 light = uSky; // moon / sky ambient
      vec3 lamp = lampCol(p);
      // street lamp pools (lamps every 40m along each side of grid roads)
      if (inCity > 0.5 || conn > 0.5) {
        float lz = floor((p.y - 20.0) / 40.0 + 0.5) * 40.0 + 20.0;
        float lx = rx * B + sign(p.x - rx * B) * (RW - 2.5);
        float d1 = length(vec2(p.x - lx, p.y - lz));
        float lx2 = floor((p.x - 20.0) / 40.0 + 0.5) * 40.0 + 20.0;
        float lz2 = rz * B + sign(p.y - rz * B) * (RW - 2.5);
        float d2 = length(vec2(p.x - lx2, p.y - lz2));
        float pool = exp(-d1 * d1 / 55.0) * step(fx, RW + 6.0) + exp(-d2 * d2 / 55.0) * step(fz, RW + 6.0);
        light += lamp * pool * 2.4;
      }
      float inTun = hwy * step(TUN0, p.x) * step(p.x, TUN1);
      if (hwy > 0.5 && inTun < 0.5) {
        float lx = floor(p.x / 40.0 + 0.5) * 40.0;
        float lz = -B + sign(p.y + B) * (HW - 3.0);
        float d = length(vec2(p.x - lx, p.y - lz));
        light += vec3(0.7, 0.8, 1.0) * exp(-d * d / 70.0) * 2.0;
      }
      if (inTun > 0.5) {
        light = vec3(0.02);
        float band = 0.55 + 0.45 * cos(p.x * 6.2831 / 8.0);
        light += vec3(1.0, 0.45, 0.1) * band * (1.0 - smoothstep(4.0, HW, abs(p.y + B))) * 1.5 + vec3(0.25, 0.1, 0.03);
      }
      // harbor sodium flood lights
      if (dock > 0.5 || (btype > 1.5 && btype < 2.5 && inCity > 0.5)) light += vec3(0.9, 0.5, 0.15) * 0.25 * (0.6 + 0.4 * vnoise(p * 0.03));
      // car headlights: they add up, but never to white
      float hs = 0.0;
      for (int i = 0; i < 8; i++) {
        if (uHeadI[i] <= 0.0) continue;
        vec2 v = p - uHead[i].xy; vec2 dir = uHead[i].zw;
        float along = dot(v, dir);
        if (along < -1.0) continue;
        float lat = length(v - dir * along);
        float cone = smoothstep(along * 0.32 + 1.6, along * 0.08, lat);
        float fall = smoothstep(70.0, 4.0, along) * smoothstep(-1.0, 3.0, along);
        hs += cone * fall * uHeadI[i] * 2.4;
      }
      light += vec3(0.85, 0.9, 1.0) * 2.6 * (1.0 - exp(-hs / 2.6));
      // roof lights sweep the road red and blue (slow, under two changes a second)
      if (uSiren.w > 0.0) { float sd = length(p - uSiren.xy); light += mix(vec3(0.1, 0.25, 2.2), vec3(2.2, 0.12, 0.08), uSiren.z) * exp(-sd * sd / 260.0) * uSiren.w; }

      vec3 lit = col * light;

      #ifdef REFLECT
      vec3 V = normalize(cameraPosition - vWorld);
      float fres = 0.08 + 0.92 * pow(1.0 - max(V.y, 0.0), 4.0);
      float reflAmt = mix(0.1 + 0.3 * uWet, 0.95, pud) * mix(1.0, 0.45, max(paint, yellow)) * (0.35 + 0.65 * road + 0.6 * dock + water) * fres;
      reflAmt *= (1.0 - curb);
      vec2 uv = vRefl.xy / vRefl.w + distort;
      float spread = mix(0.02 - 0.008 * uWet, 0.003, pud);
      vec3 r = vec3(0.0);
      r += texture2D(tDiffuse, uv + vec2(0.0, -2.0 * spread)).rgb * 0.12;
      r += texture2D(tDiffuse, uv + vec2(0.0, -1.0 * spread)).rgb * 0.22;
      r += texture2D(tDiffuse, uv).rgb * 0.32;
      r += texture2D(tDiffuse, uv + vec2(0.0, 1.0 * spread)).rgb * 0.22;
      r += texture2D(tDiffuse, uv + vec2(0.0, 2.0 * spread)).rgb * 0.12;
      lit = lit * (1.0 - reflAmt * 0.5) + r * reflAmt * uReflect;
      #endif
      lit += vec3(0.5, 0.6, 0.8) * ring * (0.4 + pud) * 0.035;
      float dist = length(cameraPosition - vWorld);
      gl_FragColor = vec4(applyFog(lit, dist, uFogColor, uFogDensity), 1.0);
    }`,
});

// ---------------- buildings: procedural facades, instanced ----------------
// aInfo = style (0 tower, 1 mid-rise, 2 warehouse, 3 container), seed, share of lit windows, palette
export const buildingShader = {
  uniforms: { uFogColor: { value: null }, uFogDensity: { value: 0.0019 }, uTime: { value: 0 }, uSky: { value: null } },
  vertexShader: /* glsl */`
    attribute vec4 aInfo;
    varying vec3 vWorld; varying vec3 vN; varying vec4 vInfo; varying vec3 vL; varying vec3 vS;
    void main(){
      vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vWorld = w.xyz; vInfo = aInfo;
      vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vL = position * vS; vN = normal;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uFogColor; uniform float uFogDensity; uniform float uTime; uniform vec3 uSky;
    varying vec3 vWorld; varying vec3 vN; varying vec4 vInfo; varying vec3 vL; varying vec3 vS;
    ${COMMON}
    float box2(vec2 f, vec2 a, vec2 b){ return step(a.x, f.x) * step(f.x, b.x) * step(a.y, f.y) * step(f.y, b.y); }
    vec3 pick(float k){
      if (k < 1.0) return vec3(0.035, 0.042, 0.06);   // slate
      if (k < 2.0) return vec3(0.115, 0.05, 0.036);   // brick
      if (k < 3.0) return vec3(0.075, 0.072, 0.07);   // concrete
      if (k < 4.0) return vec3(0.028, 0.055, 0.062);  // teal tile
      if (k < 5.0) return vec3(0.12, 0.098, 0.07);    // sandstone
      if (k < 6.0) return vec3(0.05, 0.036, 0.062);   // plum
      if (k < 7.0) return vec3(0.09, 0.034, 0.03);    // dark red brick
      if (k < 8.0) return vec3(0.045, 0.06, 0.045);   // moss render
      if (k < 9.0) return vec3(0.1, 0.1, 0.108);      // pale panel
      return vec3(0.02, 0.022, 0.028);                // black glass
    }
    void main(){
      float style = vInfo.x, seed = vInfo.y, litR = vInfo.z;
      vec3 n = normalize(vN);
      float h = vL.y, H = vS.y;
      float r1 = hash12(vec2(seed, 1.3)), r2 = hash12(vec2(seed, 7.9)), r3 = hash12(vec2(seed, 13.7)), r4 = hash12(vec2(seed, 21.1));
      vec3 base = pick(floor(fract(vInfo.w * 0.37 + r3) * 10.0));
      vec3 lampC = lampCol(vWorld.xz);
      float dist = length(cameraPosition - vWorld);
      float aa = clamp(1.0 - (dist - 260.0) / 500.0, 0.25, 1.0); // fine detail fades before it can shimmer
      vec3 col;
      if (style > 2.5) {
        int ci = int(mod(vInfo.w, 5.0));
        vec3 c = ci == 0 ? vec3(0.35, 0.05, 0.03) : ci == 1 ? vec3(0.04, 0.12, 0.3) : ci == 2 ? vec3(0.4, 0.25, 0.03) : ci == 3 ? vec3(0.05, 0.22, 0.12) : vec3(0.2, 0.2, 0.22);
        float u = abs(n.x) > 0.5 ? vL.z : vL.x;
        float corr = 0.72 + 0.28 * sin(u * 9.0);
        float rust = smoothstep(0.55, 0.8, fbm(vWorld.xz * 0.6 + h));
        c = mix(c, vec3(0.16, 0.07, 0.03), rust * 0.6);
        col = c * corr * (n.y > 0.5 ? 0.6 : 1.0) * (0.35 + 0.65 * smoothstep(0.0, 0.25, h) );
        col *= lampC * 0.34;
      } else if (n.y > 0.5) {
        col = base * 0.35 * (0.6 + 0.6 * vnoise(vWorld.xz * 0.3)) * (uSky * 2.0 + 0.4);
        float edge = min(min(vL.x + vS.x * 0.5, vS.x * 0.5 - vL.x), min(vL.z + vS.z * 0.5, vS.z * 0.5 - vL.z));
        col = mix(col * 1.7, col, smoothstep(0.4, 0.55, edge));
      } else if (n.y < -0.5) {
        col = vec3(0.01);
      } else {
        // width of this face and position along it, so windows always start and end cleanly at the corners
        float W = abs(n.x) > 0.9 ? vS.z : abs(n.z) > 0.9 ? vS.x : min(vS.x, vS.z) * 0.42;
        float u = dot(vL.xz, vec2(n.z, -n.x)); u += W * 0.5;
        float fid = floor(abs(n.x) * 2.0 + n.x + n.z * 3.0 + 4.0);
        float ground = 4.4;
        float kind = floor(r1 * 4.0);
        float ww, wh; vec2 lo, hi; float bars = 0.0, sill = 0.0, balc = 0.0;
        if (style < 0.5) {
          wh = 3.7;
          if (kind < 1.0) { ww = 1.6; lo = vec2(0.05, 0.1); hi = vec2(0.95, 0.94); }
          else if (kind < 2.0) { ww = 2.6; lo = vec2(0.16, 0.06); hi = vec2(0.84, 0.96); }
          else if (kind < 3.0) { ww = 1.9; lo = vec2(0.015, 0.34); hi = vec2(0.985, 0.86); }
          else { ww = 3.2; lo = vec2(0.17, 0.2); hi = vec2(0.83, 0.86); }
        } else if (style < 1.5) {
          if (kind < 1.0) { ww = 2.7; wh = 3.3; lo = vec2(0.3, 0.26); hi = vec2(0.7, 0.82); sill = 1.0; }
          else if (kind < 2.0) { ww = 3.6; wh = 3.3; lo = vec2(0.16, 0.24); hi = vec2(0.84, 0.82); bars = 1.0; sill = 1.0; }
          else if (kind < 3.0) { ww = 4.4; wh = 3.2; lo = vec2(0.14, 0.06); hi = vec2(0.86, 0.8); balc = 1.0; }
          else { ww = 4.2; wh = 4.1; lo = vec2(0.1, 0.14); hi = vec2(0.9, 0.86); bars = 3.0; }
        } else { ww = 6.0; wh = 5.0; lo = vec2(0.12, 0.55); hi = vec2(0.88, 0.82); bars = 4.0; }
        float nx = max(1.0, floor(W / ww + 0.5)); ww = W / nx;
        float v = h - ground;
        float ny = max(1.0, floor((H - ground) / wh)); wh = (H - ground) / ny;
        vec2 g = vec2(u / ww, v / wh), cell = floor(g), f = fract(g);
        float win = box2(f, lo, hi) * step(0.0, v) * step(v, H - ground - 0.4);
        vec2 q = (f - lo) / (hi - lo); // inside the window 0..1
        float hs = hash12(cell + seed * 13.17 + fid * 31.0);
        float floorH = hash12(vec2(cell.y, seed * 7.3));
        float on = step(1.0 - litR * (style < 0.5 ? 0.62 : 0.55), hs);
        if (style < 0.5 && floorH > 0.94) on = 1.0;
        if (floorH < 0.14) on = 0.0;
        // a lit stairwell runs up some buildings
        float stair = step(0.6, r4) * step(abs(cell.x - floor(nx * r2)), 0.4);
        on = max(on, stair);
        float hc = hash12(cell * 1.7 + seed + fid);
        vec3 wc = hc < 0.5 ? vec3(1.0, 0.68, 0.38) : hc < 0.72 ? vec3(1.0, 0.82, 0.6) : hc < 0.94 ? vec3(0.62, 0.8, 1.0) : hc < 0.975 ? vec3(0.4, 0.5, 1.0) : vec3(1.0, 0.35, 0.6);
        if (style < 0.5) wc = mix(wc, r2 < 0.5 ? vec3(0.75, 0.86, 1.0) : vec3(1.0, 0.8, 0.55), 0.6);
        if (stair > 0.5) wc = vec3(0.85, 0.92, 0.8);
        float hb = hash12(cell + 3.1 + seed);
        float room = 0.14 + 0.5 * hb * hb + step(0.95, hb) * 0.8;
        room *= 0.5 + 0.7 * smoothstep(0.0, 1.0, q.y);                                   // light hangs from the ceiling
        float cur = hash12(cell + 9.7 + seed);
        if (cur > 0.72) room *= 0.45 + 0.55 * step(q.x, 0.5);                            // half-drawn curtain
        else if (cur > 0.5) room *= 0.72 + 0.28 * step(0.45, fract(q.y * 9.0)) * aa;     // blinds
        else if (cur < 0.12) room *= 1.0 - 0.75 * smoothstep(0.16, 0.12, length((q - vec2(0.35 + hb * 0.3, 0.3)) * vec2(1.0, 0.7))); // someone at the window
        vec3 sky = mix(uFogColor * 1.2, uSky * 0.35, clamp(h / 120.0, 0.0, 1.0));
        vec3 glass = sky * (0.35 + 0.35 * hash12(cell + 31.0)) + vec3(0.002, 0.003, 0.006);
        vec3 pane = mix(glass, wc * room, on);
        if (bars > 0.0) { float nb = bars < 1.5 ? 2.0 : 4.0; float bx = abs(fract(q.x * nb) - 0.5), by = bars > 2.0 ? abs(fract(q.y * 3.0) - 0.5) : 0.0; pane *= 1.0 - 0.8 * aa * step(0.44, max(bx, by)); }
        // wall
        float grain = 0.75 + 0.35 * fbm(vec2(u, h) * 0.35 + seed);
        vec3 wall = base * grain;
        if (r3 > 0.2 && style > 0.5 && style < 1.5) { vec2 bk = vec2(u * 2.2 + 0.5 * step(0.5, fract(h * 2.6)), h * 5.2); wall *= 1.0 - 0.28 * aa * step(dist, 90.0) * step(0.88, max(fract(bk.x), fract(bk.y))); }
        wall *= 1.0 + 0.5 * sill * step(abs(f.y - lo.y + 0.03), 0.03) * step(lo.x - 0.04, f.x) * step(f.x, hi.x + 0.04);
        if (style < 0.5 && kind > 0.5 && kind < 1.5) wall *= 0.7 + 0.6 * step(0.05, f.x) * step(f.x, 0.13);        // fins catch the light
        wall *= 1.0 - 0.35 * step(0.93, f.y);                                                                      // floor line
        // light on the wall: sky, lamps from below, one neon colour spilling up
        float up = exp(-max(h - 1.0, 0.0) / 11.0);
        vec3 spill = r2 < 0.33 ? vec3(1.0, 0.15, 0.6) : r2 < 0.66 ? vec3(0.1, 0.75, 1.0) : vec3(1.0, 0.5, 0.15);
        vec3 light = uSky * 1.5 + lampC * up * 2.4 + spill * exp(-abs(h - 6.0) / 5.0) * 0.55 * step(0.45, r4);
        light *= 0.82 + 0.18 * abs(n.x);
        col = mix(wall * light, pane, win);
        if (balc > 0.0) { float rail = step(f.y, 0.3) * step(0.08, f.x) * step(f.x, 0.92) * step(0.0, v); col = mix(col, wall * light * 0.45, rail * (0.35 + 0.65 * step(0.5, fract(u * 5.0)) * aa)); col *= 1.0 - 0.6 * step(f.y, 0.05) * step(0.0, v); }
        // crown: some towers are washed with light at the top
        if (style < 0.5 && r4 > 0.55 && H > 45.0) { vec3 cc = r1 < 0.35 ? vec3(0.2, 0.6, 1.0) : r1 < 0.7 ? vec3(1.0, 0.55, 0.25) : vec3(0.85, 0.25, 0.8); col += cc * 0.16 * smoothstep(H - 11.0, H, h) * (0.5 + 0.5 * (1.0 - win)); }

        // ---------- street level ----------
        if (h < ground && style < 1.5) {
          float bays = max(1.0, floor(W / 6.4 + 0.5)), bw = W / bays, bi = floor(u / bw); vec2 b = vec2(fract(u / bw), h / ground);
          float k1 = hash12(vec2(bi, seed + fid)), k2 = hash12(vec2(bi + 5.0, seed + fid));
          vec3 tone = k2 < 0.3 ? vec3(1.0, 0.76, 0.48) : k2 < 0.55 ? vec3(0.75, 0.9, 1.0) : k2 < 0.7 ? vec3(1.0, 0.45, 0.62) : k2 < 0.85 ? vec3(0.55, 1.0, 0.8) : vec3(1.0, 0.86, 0.7);
          vec3 pier = wall * light * 0.8, shop = pier;
          float open = box2(b, vec2(0.05, 0.06), vec2(0.95, 0.72));
          if (k1 < 0.34) { // shutter down
            float sl = 0.55 + 0.45 * sin(h * 26.0); shop = mix(pier, vec3(0.05, 0.053, 0.06) * light * (0.75 + 0.25 * sl * aa) * 1.5, open);
            float tag = smoothstep(0.53, 0.6, fbm(vec2(u * 1.3, h * 1.6) + seed)) * step(0.5, k2) * box2(b, vec2(0.15, 0.12), vec2(0.8, 0.55)); shop = mix(shop, tone * 0.13 * light, tag * 0.8);
          } else { // glass front, looking in
            vec2 q2 = (b - vec2(0.05, 0.06)) / vec2(0.9, 0.66);
            vec3 V = normalize(vWorld - cameraPosition); float px = dot(V.xz, vec2(n.z, -n.x)) / max(0.2, abs(dot(V, n)));
            float back = q2.x * 5.0 + px * 0.5; float ty = hash12(vec2(bi * 3.0 + 1.0, seed + fid + 9.0));
            float inside = 0.2 + 0.32 * smoothstep(0.1, 1.0, q2.y) + 0.3 * exp(-pow((q2.y - 0.95) * 9.0, 2.0));
            vec3 room2 = tone * inside;
            if (ty < 0.36) {          // shelves: boards with rows of goods, each a little different in width, height and colour
              float ry = q2.y * 4.0, ri = floor(ry), cw = fract(back * 0.5) < 0.06 ? 0.0 : 1.0; float ix = back * (4.0 + 2.0 * hash12(vec2(ri, seed))), ic = hash12(vec2(floor(ix), ri + bi * 7.0 + seed));
              float good = step(fract(ry), 0.3 + 0.42 * ic) * step(0.1, fract(ix)) * step(0.12, ic) * cw * step(q2.y, 0.74);
              vec3 gc = mix(tone, pick(floor(ic * 10.0)), 0.55); room2 = mix(room2 * 0.72, gc * inside * (0.35 + 0.75 * fract(ic * 7.0)), good * aa); room2 *= 1.0 - 0.55 * step(0.93, fract(ry)) * step(q2.y, 0.78);
            } else if (ty < 0.66) {   // cafe: hanging lamps, a counter, people sitting at the window
              float lx = back * 1.3, li = floor(lx); vec2 lp = vec2(fract(lx) - 0.5, (q2.y - 0.8) * 2.6); room2 = tone * (0.14 + 0.18 * q2.y) + vec3(1.0, 0.78, 0.45) * (exp(-dot(lp, lp) * 9.0) * 0.55 + smoothstep(0.012, 0.004, dot(lp, lp)) * 1.3);
              room2 *= 1.0 - 0.6 * step(q2.y, 0.3); float who = hash12(vec2(floor(back * 1.1), seed + bi)); vec2 pp = vec2(fract(back * 1.1) - 0.5, q2.y); float man = max(step(length((pp - vec2(0.0, 0.56)) * vec2(1.0, 1.25)), 0.075), step(length((pp - vec2(0.0, 0.32)) * vec2(1.0, 0.8)), 0.16)); room2 *= 1.0 - 0.78 * man * step(0.45, who);
            } else if (ty < 0.88) {   // clothes: figures on a plinth against a lit wall
              vec2 pp = vec2(fract(back * 0.9) - 0.5, q2.y); float mi = floor(back * 0.9); vec3 cc = pick(floor(hash12(vec2(mi, seed)) * 10.0));
              float body2 = step(abs(pp.x), 0.1 - 0.05 * smoothstep(0.25, 0.5, pp.y) + 0.05 * smoothstep(0.5, 0.62, pp.y)) * step(0.14, pp.y) * step(pp.y, 0.64), head2 = step(length((pp - vec2(0.0, 0.71)) * vec2(1.0, 1.1)), 0.045);
              room2 = tone * (0.24 + 0.5 * exp(-length(pp - vec2(0.0, 0.6)) * 3.2)); room2 = mix(room2, cc * 0.75, body2); room2 = mix(room2, tone * 0.5, head2); room2 = mix(room2, tone * 0.16, step(q2.y, 0.14));
            }
            float mull = step(0.485, abs(fract(q2.x * 3.0) - 0.5)); float door = step(0.02, abs(q2.x - 0.5) - 0.16) ;
            room2 *= 1.0 - 0.85 * mull; room2 *= 0.4 + 0.6 * smoothstep(0.0, 0.05, q2.y);
            shop = mix(pier, room2 * (k1 > 0.88 ? 0.25 : 0.62), open);
          }
          float aw = box2(b, vec2(0.03, 0.72), vec2(0.97, 0.86)); vec3 awc = pick(floor(k2 * 10.0)) * 2.2;
          if (k2 > 0.35) shop = mix(shop, awc * (0.5 + 0.5 * step(0.5, fract(u * 1.6))) * light, aw);
          shop += tone * exp(-abs(b.y - 0.69) * 22.0) * 0.14 * step(0.34, k1);            // light escaping over the door
          col = shop;
        } else if (h < ground && style < 2.5) { // warehouse: loading doors under a lamp
          float bays = max(1.0, floor(W / 9.0 + 0.5)); vec2 b = vec2(fract(u / (W / bays)), h / ground); float k1 = hash12(vec2(floor(u / (W / bays)), seed));
          float dr = box2(b, vec2(0.2, 0.0), vec2(0.8, 0.85)); vec3 d = vec3(0.09, 0.095, 0.1) * light * (0.7 + 0.3 * sin(h * 18.0) * aa);
          col = mix(wall * light * (0.85 + 0.15 * sin(u * 8.0) * aa), k1 > 0.8 ? vec3(1.0, 0.75, 0.45) * (0.12 + 0.3 * b.y) : d, dr);
          col += lampC * exp(-length((b - vec2(0.5, 1.0)) * vec2(3.0, 2.0)) * 2.4) * 0.35;
        }
        col *= 0.35 + 0.65 * smoothstep(0.0, 0.5, h);
      }
      gl_FragColor = vec4(applyFog(col, dist, uFogColor, uFogDensity), 1.0);
    }`,
};

// ---------------- neon signs (atlas) ----------------
export const signShader = {
  uniforms: { map: { value: null }, uTime: { value: 0 }, uFogColor: { value: null }, uFogDensity: { value: 0.0019 } },
  vertexShader: /* glsl */`
    attribute float aFlick;
    varying vec2 vUv; varying float vFlick; varying vec3 vWorld;
    void main(){ vUv = uv; vFlick = aFlick; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D map; uniform float uTime; uniform vec3 uFogColor; uniform float uFogDensity;
    varying vec2 vUv; varying float vFlick; varying vec3 vWorld;
    ${COMMON}
    void main(){
      vec4 c = texture2D(map, vUv);
      float f = 1.0;
      if (vFlick > 0.5) f = 0.3 + 0.7 * smoothstep(0.16, 0.24, vnoise(vec2(uTime * 0.9, vFlick * 10.0))); // a tired tube, never a strobe
      vec3 col = c.rgb * c.rgb * 1.75 * f;
      float dist = length(cameraPosition - vWorld);
      gl_FragColor = vec4(applyFog(col, dist, uFogColor, uFogDensity * 0.8), 1.0);
    }`,
};

// ---------------- sky ----------------
export const skyShader = {
  vertexShader: /* glsl */`
    varying vec3 vDir;
    void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */`
    uniform float uTime, uStars, uMoonA, uGlow, uCloud, uSun, uFar; uniform vec3 uFogColor, uTop, uMid, uHor; varying vec3 vDir;
    ${COMMON}
    // one row of far-off towers: silhouettes with a scatter of windows, fading into the haze
    vec4 row(float a, float y, float n, float hgt, float sd){
      float x = a * n, c = floor(x), f = fract(x);
      float b = 0.0, id = 0.0;
      for (int k = -1; k <= 1; k++) { float q = c + float(k); float w = 0.55 + 0.75 * hash12(vec2(q, sd + 2.0)); float hh = hgt * (0.25 + 0.75 * pow(hash12(vec2(q, sd)), 1.6)) * (0.5 + 0.8 * vnoise(vec2(q * 0.07, sd + 5.0)));
        if (abs(x - q - 0.5) < w * 0.5 && y < hh) { if (hh > b) { b = hh; id = q; } } }
      if (b <= 0.0) return vec4(0.0);
      vec2 g = vec2(x * 7.0, y * 6.2832 * n * 1.1); float win = step(0.78, hash12(floor(g) + id * 3.0)) * step(0.3, fract(g.x)) * step(0.35, fract(g.y)) * step(y, b - 0.006);
      vec3 wc = hash12(floor(g) + 9.0) < 0.6 ? vec3(1.0, 0.7, 0.4) : vec3(0.6, 0.8, 1.0);
      return vec4(wc * win * 0.32, 1.0);
    }
    void main(){
      vec3 d = normalize(vDir);
      float y = d.y, a = atan(d.z, d.x) / 6.2831853 + 0.5;
      vec3 col = mix(uMid, uTop, smoothstep(0.05, 0.6, y));
      col = mix(uHor, col, smoothstep(-0.02, 0.24, y));
      // the city lights the haze above it
      col += vec3(0.16, 0.07, 0.03) * uGlow * pow(max(0.0, 1.0 - abs(y) * 3.6), 3.0);
      vec2 cp = d.xz / max(0.08, y + 0.12) * 1.4;
      float cl = fbm(cp * 0.6 + vec2(uTime * 0.006, uTime * 0.002)), cl2 = fbm(cp * 1.7 - vec2(uTime * 0.004, 0.0));
      float cv = smoothstep(0.62 - 0.3 * uCloud, 0.95 - 0.25 * uCloud, cl * 0.75 + cl2 * 0.35) * smoothstep(0.0, 0.2, y);
      vec3 cloudC = mix(uHor * 0.55 + vec3(0.02), uTop * 2.0 + vec3(0.012), smoothstep(0.05, 0.7, y)) * (0.75 + 0.5 * cl2);
      vec2 sp = vec2(a * 754.0, asin(clamp(y, -1.0, 1.0)) * 120.0);
      float s = hash12(floor(sp)); vec2 sf = fract(sp) - 0.5;
      col += vec3(0.85, 0.9, 1.0) * step(0.9955, s) * smoothstep(0.28, 0.0, length(sf)) * smoothstep(0.08, 0.35, y) * (0.7 + 0.3 * sin(uTime * 1.3 + s * 300.0)) * uStars * 1.4;
      vec3 md = normalize(vec3(-0.5, 0.36, 0.75)); float m = dot(d, md);
      float disc = smoothstep(0.99925, 0.9995, m); vec2 mp = (d - md).xy * 60.0;
      col += vec3(0.95, 0.93, 0.86) * disc * (0.75 + 0.35 * fbm(mp + 4.0)) * 2.0 * uMoonA;
      col += vec3(0.3, 0.32, 0.45) * pow(max(m, 0.0), 180.0) * 0.5 * uMoonA;
      col = mix(col, cloudC, cv * 0.85);
      if (uSun > 0.0) { vec3 sd2 = normalize(vec3(1.0, 0.012 + uSun * 0.05, 0.1)); float sm = max(dot(d, sd2), 0.0); col += vec3(1.0, 0.5, 0.2) * pow(sm, 14.0) * 0.55 * uSun + vec3(1.0, 0.62, 0.32) * pow(sm, 160.0) * 1.1 * uSun + vec3(1.0, 0.8, 0.55) * smoothstep(0.9990, 0.99935, sm) * 3.0 * uSun; }
      // far skyline
      if (uFar > 0.5 && y < 0.2 && y > -0.03) { // no city out here: ridges, or trees behind trees
        vec3 haze = mix(uFogColor, uHor, 0.3);
        for (int k = 0; k < 3; k++) { float fk = float(k), h = 0.10 - fk * 0.03, x = a * (9.0 + fk * 7.0) + fk * 4.7; float q = fract(x / 1.0), nse = mix(vnoise(vec2(x, fk)), vnoise(vec2(x - (9.0 + fk * 7.0), fk)), smoothstep(0.96, 1.0, a));
          float r = h * (0.25 + 0.95 * nse); if (uFar < 1.5) r = mix(r, floor(r * 34.0) / 34.0, 0.55); else { float t = a * (330.0 + fk * 160.0); r += (1.0 - abs(fract(t) - 0.5) * 2.0) * (0.008 + 0.013 * hash12(vec2(floor(t), fk))); }
          col = mix(col, mix(uTop * 0.5 + 0.002, haze, 0.62 - fk * 0.22), smoothstep(r + 0.0012, r - 0.0012, y)); }
      }
      if (uFar < 0.5 && y < 0.16 && y > -0.03) {
        vec4 r2 = row(a, y, 150.0, 0.105, 3.0); vec3 haze = mix(uFogColor, uHor, 0.35);
        col = mix(col, mix(uTop * 0.8 + 0.004, haze, 0.62) + r2.rgb * 0.6, r2.a);
        vec4 r1 = row(a + 0.013, y, 96.0, 0.07, 11.0);
        col = mix(col, mix(uTop * 0.5 + 0.002, haze, 0.35) + r1.rgb, r1.a);
      }
      col = mix(uFogColor, col, smoothstep(-0.03, 0.03, y));
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// ---------------- headlight beam: a soft cone, only really visible in wet or foggy air ----------------
export const beamShader = {
  vertexShader: /* glsl */`varying float vD; varying vec3 vN2, vV; varying float vF;
    void main(){ vD = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN2 = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vF = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: /* glsl */`uniform float uA; varying float vD; varying vec3 vN2, vV; varying float vF;
    void main(){ float e = pow(abs(dot(normalize(vN2), normalize(vV))), 1.6); float a = pow(max(vD, 0.0), 2.4) * e /* a hair under zero at the lamp gave an invalid pixel, and the glow spread it into a black block */ * uA * smoothstep(1.5, 6.0, vF); gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * a, 1.0); }`,
};

// ---------------- checkpoint beacon ----------------
export const beaconShader = {
  uniforms: { uTime: { value: 0 }, uColor: { value: null }, uAlpha: { value: 1 } },
  vertexShader: /* glsl */`
    varying vec2 vUv; varying float vD; varying vec3 vN, vV; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vD = length(cameraPosition.xz - modelMatrix[3].xz); vN = normalize((modelMatrix * vec4(normal, 0.0)).xyz); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    uniform float uTime; uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv; varying float vD; varying vec3 vN, vV;
    void main(){ // a soft shaft of light: thickest through the middle, gone well before the top
      float y = clamp(vUv.y, 0.0, 1.0), core = pow(abs(dot(normalize(vN.xz), normalize(vV.xz))), 2.2);
      float a = (pow(1.0 - y, 3.0) * 0.3 + exp(-y * 30.0) * 0.35) * core * smoothstep(9.0, 55.0, vD);
      gl_FragColor = vec4(uColor * a * uAlpha * (0.94 + 0.06 * sin(uTime * 1.6)), 1.0);
    }`,
};

// ---------------- final post pass: radial speed blur, CA, grade, scanlines, flash ----------------
export const PostShader = {
  uniforms: {
    tDiffuse: { value: null }, uSpeed: { value: 0 }, uNitro: { value: 0 }, uFlash: { value: 0 },
    uBlur: { value: 1 }, uTime: { value: 0 }, uRes: { value: null }, uScan: { value: 0.0 }, uCenter: { value: null },
  },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uSpeed, uNitro, uFlash, uTime, uScan, uBlur; uniform vec2 uRes; uniform vec2 uCenter;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = uCenter;
      vec2 d = vUv - c;
      float r = length(d);
      float amt = uBlur * (uSpeed * 0.036 + uNitro * 0.022) * smoothstep(0.16, 0.75, r); // the middle, where you look, stays sharp
      vec3 col = vec3(0.0);
      float j = h(vUv * uRes + uTime) * 0.5;
      for (int i = 0; i < 8; i++) {
        float k = (float(i) + j) / 8.0;
        col += texture2D(tDiffuse, vUv - d * amt * k).rgb;
      }
      col /= 8.0;
      // chromatic aberration at the edges
      float ca = (0.0006 + uSpeed * 0.0012 + uNitro * 0.002) * r;
      col.r = mix(col.r, texture2D(tDiffuse, vUv - d * (amt * 0.5) + d * ca * 2.0).r, 0.7);
      col.b = mix(col.b, texture2D(tDiffuse, vUv - d * (amt * 0.5) - d * ca * 2.0).b, 0.7);
      // nitro tint
      col += vec3(0.05, 0.026, 0.006) * uNitro * smoothstep(0.3, 0.8, r);
      // grade: teal in the shadows, warm in the lights
      float lum = dot(col, vec3(0.3, 0.6, 0.1)); col *= mix(vec3(0.93, 1.02, 1.06), vec3(1.04, 1.0, 0.94), smoothstep(0.03, 0.5, lum));
      // vignette
      col *= 1.0 - smoothstep(0.45, 0.95, r) * (0.55 + uSpeed * 0.25);
      // scanlines + grain (PS2 TV feel)
      float sl = 0.5 + 0.5 * sin(vUv.y * uRes.y * 3.14159);
      col *= 1.0 - uScan * 0.12 * sl;
      col += (h(vUv * uRes + fract(uTime) * 100.0) - 0.5) * 0.014;
      col = mix(col, vec3(1.0), uFlash);
      gl_FragColor = vec4(col, 1.0);
    }`,
};
