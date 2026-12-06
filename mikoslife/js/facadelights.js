// ============================================================================
//  Night facade lighting (2026-12-06, the owner's photos of Old Montréal at night):
//  · UPLIGHTS: about two old stone buildings in three, in the Old Port and Old Montréal, get floodlights at their feet: warm white-gold
//    washes rising up the piers to the cornice (most), short red or pink pools at the foot of each pier (a few), a rare cool blue.
//    Newer buildings (glass, towers, the modern blocks) stay as they are. One merged additive mesh, a quad hugging the wall at each pier
//    (on the dressed skin or the city model's wall where there is one), the light worked out in the fragment shader: no real lights.
//  · LED TOWERS: five downtown towers behind Place Ville Marie, toward the mountain, wear media facades: a fine LED mesh over a real
//    curtain wall (mullions, floors, spandrels, a lit lobby) showing slow content, each its own (colour blobs, a rain of light, a sweeping wave, big pixel shapes, a heartbeat), stepped at
//    12 frames a second like a real screen. One mesh, one shader; their colours kept in every look (core.js SIGNMASK, like the signs).
//  Both fade in at dusk with the street lamps (daytime.js TOD.lampK), each building at its own moment, and are hidden by day.
//  window.__facade: info(), the meshes, and K (an override of the night weight, for tests: __facade.K=1).
// ============================================================================
import { THREE, scene, camera, SIGNMASK } from './core.js';
import { AUDIT, OFS, X0, X1, Z0, Z1 } from './world.js';
import { Q } from './quality.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const OLDKEY = new Set(['grey', 'greyB', 'neoclassic', 'rubble', 'ochre', 'redbrick', 'brick', 'stone2', 'loft']);
/* colours (linear, before the look): warm white-gold, amber, pale gold, red, pink, cool blue */
const WARM = [[1.0, 0.78, 0.46], [1.0, 0.7, 0.36], [1.0, 0.85, 0.6]], RED = [[1.0, 0.16, 0.12], [1.0, 0.24, 0.3]], PINK = [[1.0, 0.3, 0.55]], BLUE = [[0.35, 0.55, 1.0]];
const UK = { value: 0 }, LT = { value: 0 }, LK = { value: 0 };
let WASH = null, LED = null; const INFO = { buildings: 0, lit: 0, facades: 0, quads: 0, styles: {} };

// ---------------------------------------------------------------- uplights
/* each building picked once by its id: ~35 % stay dark; of the rest most warm (a tall wash, some short pools), ~14 % red or pink pools, ~4 % blue */
function styleOf(b) {
  const id = +b.id || (b.cx * 7.31 + b.cz * 3.17), r = h1(id * 0.731), s = h1(id * 1.913 + 4.1), c = h1(id * 2.377 + 9.3);
  if (r < 0.35) return null; if (Q.low && r < 0.62) return null;/* (low: about a third lit) */
  if (s < 0.1) return { kind: 1, col: RED[c < 0.6 ? 0 : 1], gain: 1.15 };
  if (s < 0.15) return { kind: 1, col: PINK[0], gain: 1.1 };
  if (s < 0.19) return { kind: 0, col: BLUE[0], gain: 0.8 };
  if (s < 0.33) return { kind: 1, col: WARM[c < 0.5 ? 1 : 0], gain: 1.0 };
  return { kind: 0, col: WARM[Math.floor(c * 3)], gain: 0.75 + 0.35 * h1(id * 3.1) };
}
function oldBuilding(F) {
  const b = F.b; if (!b || b.newer || b._vsp || b.skybridge || !OLDKEY.has(b.key)) return false;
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
        gl_FragColor=vec4(vC*I*0.85,1.0);}`,
    vertexColors: true,
  });
  const me = new THREE.Mesh(g, mat); me.matrixAutoUpdate = false; me.renderOrder = 2; me.visible = false; me.userData.noFig = true; scene.add(me); return me;
}

// ---------------------------------------------------------------- the LED towers
/* the far city's towers (data/city3d/farcity.*: clusters of its 4 m cells over 100 m, behind PVM toward Mount Royal), each wrapped in a
   box a little larger than its shaft and 30 % taller (they cleared the downtown in front only from up high): centre, width, depth, turn (degrees), base and height as in the data (exaggerated here as world.js does) */
const TOWERS = [
  { x: -1124, z: 52, w: 48, d: 48, r: 0, b: 21.1, h: 143, show: 0 },/* colour blobs, the 27.jpg facade */
  { x: -1226.3, z: 56.4, w: 56.7, d: 47.7, r: 34, b: 22.5, h: 107, show: 1 },/* a rain of light */
  { x: -1145.4, z: 231.1, w: 45.6, d: 46.6, r: 34, b: 20.6, h: 137, show: 2 },/* a slow wave of colour */
  { x: -1259.6, z: 264.7, w: 61.7, d: 44.6, r: 31, b: 21.6, h: 121, show: 3 },/* big pixel shapes */
  { x: -1425.4, z: 257.9, w: 57.6, d: 38.4, r: 37, b: 25.6, h: 127, show: 4 },/* a heartbeat */
];
const farK = (x, z) => { const dx = Math.max(X0 - x, 0, x - X1), dz = Math.max(Z0 - z, 0, z - Z1); return smooth(250, 1200, Math.hypot(dx, dz)); };
function buildLED() {
  const pos = [], fa = [], tw = [], idx = [];
  for (const T of TOWERS) {
    const f = farK(T.x, T.z), base = (T.b + 1) * (1 + f) - 1, top = base + T.h * 1.3 * (1 + 0.5 * f) + 1, y0 = base + 9;/* (the LEDs from the podium's top) */
    const a = T.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), hw = T.w / 2 + 1.2, hd = T.d / 2 + 1.2;
    const P = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [T.x + u * c - v * s, T.z + u * s + v * c]);
    let U = 0; const per = 2 * (T.w + T.d + 4.8), Ht = top - 3 - y0;
    for (let i = 0; i < 4; i++) {
      const A = P[i], B = P[(i + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]), v0 = pos.length / 3;
      pos.push(A[0], base, A[1], B[0], base, B[1], B[0], top, B[1], A[0], top, A[1]);
      fa.push(U, base - y0, 0, L, U + L, base - y0, L, L, U + L, top - y0, L, L, U, top - y0, 0, L);
      for (let q = 0; q < 4; q++) tw.push(T.show, per, Ht, 0);
      idx.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2); U += L;
    }
    const v0 = pos.length / 3; for (const [x, z] of P) { pos.push(x, top, z); fa.push(0, -99, 0, 1); tw.push(-1, per, Ht, 0); }
    idx.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('fa', new THREE.Float32BufferAttribute(fa, 4));
  g.setAttribute('tw', new THREE.Float32BufferAttribute(tw, 4)); g.setIndex(idx); g.computeBoundingSphere();
  /* fa: x along the whole facade (m), y up from the LEDs' foot, z along this face, w this face's width; tw: show, perimeter, LED height */
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: LT, uK: LK }, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 fa;attribute vec4 tw;varying vec4 vF;varying vec4 vT;varying float vD;
      void main(){vF=fa;vT=tw;vec4 mv=modelViewMatrix*vec4(position,1.0);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uT,uK;varying vec4 vF;varying vec4 vT;varying float vD;
      float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      vec3 hue(float h){return clamp(abs(fract(h+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0)-1.0,0.0,1.0);}
      float heart(vec2 p){p.y-=0.25;p.x=abs(p.x);float a=atan(p.x,p.y)/3.14159;float r=length(p);float h=abs(a);float d=(13.0*h-22.0*h*h+10.0*h*h*h)/(6.0-5.0*h);return r-d*0.55;}
      vec3 show(float s,vec2 c,vec2 cf,float W,float H,float fw,float t){
        float y=c.y/H;
        if(s<0.5){/* colour blobs drifting over deep blue */vec3 col=vec3(0.05,0.08,0.35);
          for(int i=0;i<5;i++){float fi=float(i);vec2 o=vec2(fract(fi*0.37+t*0.011*(1.0+fi*0.3))*W,(0.5+0.4*sin(t*0.07*(1.0+fi*0.21)+fi*2.1))*H);
            vec2 dd=c-o;dd.x=mod(dd.x+W*0.5,W)-W*0.5;float r=18.0+8.0*fi;col+=hue(fi*0.19+0.02+t*0.004)*exp(-dot(dd,dd)/(r*r))*1.1;}
          return min(col,vec3(1.2));}
        if(s<1.5){/* rain of light: each column its own speed, a bright head and a fading tail */float col_=floor(c.x/1.5);/* (each bay of the facade its own drop) */float sp=6.0+hsh(vec2(col_,1.0))*10.0,ph=hsh(vec2(col_,2.0))*400.0;
          float hd=H-mod(t*sp+ph,H+60.0);float dy=c.y-hd;float tail=dy>0.0?exp(-dy/14.0):0.0;float head=exp(-dy*dy/3.0);
          return vec3(0.02,0.05,0.1)+vec3(0.3,0.75,1.0)*tail*0.8+vec3(0.9,1.0,1.0)*head;}
        if(s<2.5){/* a slow wave sweeping up and round */float h=y*0.45-t*0.02+0.08*sin(c.x/W*6.2832+t*0.15);float b=0.55+0.45*sin(y*9.0-t*0.6+c.x/W*6.2832);
          return mix(hue(h+0.55),hue(h+0.75),0.5+0.5*sin(t*0.1))*(0.35+0.65*b);}
        if(s<3.5){/* big pixel shapes on each face, one every 7 s: a heart, a circle, a diamond, a flower, two rings */
          vec2 q=(vec2(cf.x-fw*0.5,c.y-H*0.55))/(fw*0.42);float k=floor(t/7.0),ph=fract(t/7.0);float sh=mod(k,5.0);q.y-=0.15*sin(t*0.4);
          float d;if(sh<0.5)d=heart(q*vec2(1.0,-1.0)+vec2(0.0,0.1));else if(sh<1.5)d=length(q)-0.7;else if(sh<2.5)d=abs(q.x)+abs(q.y)-0.8;
          else if(sh<3.5){float a=atan(q.y,q.x),r=length(q);d=r-0.45-0.3*abs(sin(a*2.5));}else{float r=length(q);d=min(abs(r-0.72)-0.1,abs(r-0.3)-0.1);}
          float on=step(d,0.0)*smoothstep(0.0,0.08,ph)*(1.0-smoothstep(0.9,1.0,ph));vec3 bg=vec3(0.04,0.02,0.08)+vec3(0.12,0.04,0.2)*(0.5+0.5*sin(y*3.0+t*0.2));
          return mix(bg,hue(k*0.23+0.9),on);}
        /* heartbeat: rings out from each face's middle, two beats then a rest */
        float bt=mod(t,1.6);float r=length(vec2(cf.x-fw*0.5,c.y-H*0.5));float e=0.0;
        for(int i=0;i<2;i++){float t0=float(i)*0.32;float a=bt-t0;if(a>0.0){float R=a*55.0;e+=exp(-pow((r-R)/5.0,2.0))*exp(-a*1.6);}}
        return vec3(0.08,0.0,0.03)+vec3(1.0,0.12,0.25)*e*1.3+vec3(0.25,0.0,0.06)*exp(-r/25.0)*(1.0-smoothstep(0.0,0.6,bt));}
      /* a box-filtered row of stripes (width w of each period, x in periods, fw the pixel's footprint in periods): exact cover, so the fine
         LEDs and the mullions average out at a distance instead of shimmering */
      float fp(float x,float w,float fw){fw=max(fw*1.5,0.003);float a=x-fw*0.5,b=x+fw*0.5;return ((floor(b)*w+min(fract(b),w))-(floor(a)*w+min(fract(a),w)))/fw;}
      void main(){vec2 fw=fwidth(vF.xy);float fu=fwidth(vF.z);vec3 metal=vec3(0.03,0.034,0.042);
        if(vT.x<-0.5){gl_FragColor=vec4(metal*0.7,1.0);return;}/* the roof */
        float y=vF.y,u=vF.z;
        /* THE BUILDING: mullions every 1.5 m (20 cm), floors every 3.8 m with a 0.9 m spandrel, glass between, a few offices still lit */
        float mul=fp(u/1.5+0.067,0.133,fu/1.5),spd=fp(y/3.8,0.237,fw.y/3.8);float fl=floor(y/3.8),bay=floor(u/1.5);
        float off=step(0.965,hsh(vec2(bay+vT.x*31.0,fl)))*(1.0-smoothstep(0.6,2.0,fw.y/3.8));/* (an office still lit, its pane only while it is bigger than a pixel or two) */
        vec3 glass=vec3(0.018,0.026,0.04)+vec3(1.0,0.82,0.55)*0.12*off;
        vec3 o=mix(glass,metal,clamp(mul+spd-mul*spd,0.0,1.0));
        if(y<0.0){/* the dark base: a lit lobby behind glass at the foot, the podium's dark band above it */float lob=1.0-smoothstep(-5.0,-4.4,y);o=mix(o,vec3(0.5,0.42,0.3)*0.45,lob*(1.0-mul));gl_FragColor=vec4(o,1.0);return;}
        float top=vT.z;if(y>top){/* the crown: dark, its roof edge caught in a thin line of light */float e=fp((y-top-2.75)/100.0,0.0025,fw.y/100.0);o=metal+vec3(0.55,0.6,0.7)*e*0.6;gl_FragColor=vec4(o,1.0);return;}
        /* THE SCREEN: an LED mesh at 30 cm pitch over the glass, dimmer over the spandrels, none on the mullions; every 11th floor a plant floor with none */
        float t=floor(uT*12.0)/12.0;/* a screen's own frame rate: the content steps at 12 a second */
        vec3 col=show(vT.x,vF.xy,vec2(u,y),vT.y,top,vF.w,t);
        float dots=fp(u/0.3+0.25,0.45,fu/0.3)*fp(y/0.3+0.25,0.45,fw.y/0.3);/* (on each face's own grid: a dot column either side of every mullion) */
        float plant=step(10.0,mod(fl,11.0));
        float led=dots*mix(1.0,0.3,spd)*(1.0-mul)*(1.0-plant);
        o+=col*led*3.6*uK;o*=mix(1.0,0.75,smoothstep(1500.0,4500.0,vD));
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
