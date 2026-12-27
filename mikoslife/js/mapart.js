// ============================================================================
//  The paper map, drawn by hand (2026-12-12, the owner: "the map system like GTA 6 with a pink/purple icon ... clean and add clever AAA map
//  design, but keep it simple and iconic. and human and artsy (hand-made feeling) like Life is Strange"). Our own page, nothing copied:
//  cream paper, soft watercolour washes (water, lawns, blocks, a faint tint per district: painted once, in a worker, off the main thread),
//  ink street lines that boil a little (vector, at the map's own zoom, so they stay crisp), small inked icons for the fifteen places (a faint
//  pencil question for the ones not found), Miko as a little paw arrow, and one accent only: the pink-purple of the player's own waypoint and
//  its route. The mini map reads the same page from a cached raster with the ink baked in; per frame only the live marks are drawn.
// ============================================================================
import { S, en } from './core.js';
import * as Wm from './world.js';
import { LANDMARKS, MAP_LABELS, zoneAt } from './world.js';
import { carnetList, exploreFog } from './explore.js';
import { drawCard } from './cardarrow.js';
import { ringD, ringSvg } from './uiink.js';/* (2026-12-14: the pen's circle round the quest picked on the map) */

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const PAPER = '#f2eada', INK = '#2b2622', INK2 = '#6e655a', ACC = '#b8379f', ACC2 = '#e35fcf';/* ACC: the waypoint's ink on paper; ACC2: its glow */
const HALO = 'rgba(242,234,218,.94)', HAND = '"Caveat Brush", "Caveat", cursive', SERIF = 'Literata, Georgia, serif', SANS = 'Inter, system-ui, sans-serif';
const now = () => performance.now() / 1000;

// ---------------------------------------------------------------- tiny noise (the hand's wobble)
const hsh = (i, j, s) => { let h = (i * 374761393 + j * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hsh(i, j, s), b = hsh(i + 1, j, s), c = hsh(i, j + 1, s), d = hsh(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
/* the boil: three hands, swapped four times a second (the UI's own boils eight; a map is calmer) */
export const boil = () => Math.floor(now() * 4) % 3;
/* a wobbly polyline through screen points (each point nudged by the noise of where it is and the boil); long runs get extra knots */
function wob(g, Q, amp, seed, close) { const n = Q.length; if (n < 2) return;
  for (let i = 0; i < n; i++) { const [x, y] = Q[i], ox = (vn(x * 0.031, y * 0.031, seed) - 0.5) * 2 * amp, oy = (vn(x * 0.031 + 17, y * 0.031 + 5, seed) - 0.5) * 2 * amp;
    if (!i) { g.moveTo(x + ox, y + oy); continue; } const [px, py] = Q[i - 1], L = Math.hypot(x - px, y - py), k = Math.min(8, Math.floor(L / 36));
    for (let j = 1; j <= k; j++) { const t = j / (k + 1), mx = px + (x - px) * t, my = py + (y - py) * t; g.lineTo(mx + (vn(mx * 0.031, my * 0.031, seed) - 0.5) * 2 * amp, my + (vn(mx * 0.031 + 17, my * 0.031 + 5, seed) - 0.5) * 2 * amp); }
    g.lineTo(x + ox, y + oy); }
  if (close) g.closePath(); }
/* a hand-drawn circle (a little open at the end, the pen lifted) */
function hcirc(g, x, y, r, seed, open = 0.12) { const n = Math.max(10, Math.round(r * 1.4)), a0 = hsh(seed, 3, 9) * TAU; g.beginPath();
  for (let i = 0; i <= n; i++) { const a = a0 + i / n * (TAU + open), rr = r * (1 + (vn(Math.cos(a) * 2 + seed, Math.sin(a) * 2, seed) - 0.5) * 0.09); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } }

// ---------------------------------------------------------------- the streets (data/mapstreets.json: centrelines from the town's own OSM roads)
let ST = null, stLoading = false;
/* c: 0 big roads, 1 streets, 2 lanes / service / piers / pedestrian, 3 paths */
function loadStreets() { if (ST || stLoading) return; stLoading = true;
  fetch('data/mapstreets.json').then(r => r.json()).then(J => { const out = [];
    for (const s of J.s) { const P = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < s.p.length; i += 2) { const x = s.p[i], z = s.p[i + 1]; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      out.push({ n: s.n ? en(s.n) : '', c: s.c, w: s.w, P, b: [x0, z0, x1, z1] }); }
    ST = out; NAMES = null; if (PAPERS.wash) bakeInk(); DIRTY.ink = true; }).catch(() => { stLoading = false; }); }
/* each named street's longest straight piece, for its name */
let NAMES = null;
function streetNames() { if (NAMES || !ST) return NAMES; const by = new Map();
  for (const s of ST) { if (!s.n || s.c > 1) continue; for (let i = 0; i + 1 < s.P.length; i++) { const [ax, az] = s.P[i], [bx, bz] = s.P[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 30) continue; let a = by.get(s.n); if (!a) by.set(s.n, a = []); a.push([ax, az, bx, bz, L]); } }
  NAMES = [...by.entries()].map(([n, segs]) => ({ n, segs: segs.sort((a, b) => b[4] - a[4]).slice(0, 6) })); return NAMES; }

// ---------------------------------------------------------------- the page: watercolour washes, painted once in a worker
export const PAPERS = { wash: null, ink: null, busy: false };
const WORKER = `onmessage=e=>{const {K,W,H,ZG,zw,zh}=e.data,hw=W>>1,hh=H>>1,N=hw*hh;
const hs=(i,j,s)=>{let h=(i*374761393+j*668265263+s*982451653)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
const vn=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=hs(i,j,s),b=hs(i+1,j,s),c=hs(i,j+1,s),d=hs(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
const blur=(a,r)=>{const t=new Float32Array(N),o=new Float32Array(N),k=1/(2*r+1);for(let j=0;j<hh;j++){const row=j*hw;let s=0;for(let i=-r;i<=r;i++)s+=a[row+Math.min(hw-1,Math.max(0,i))];for(let i=0;i<hw;i++){t[row+i]=s*k;s+=a[row+Math.min(hw-1,i+r+1)]-a[row+Math.max(0,i-r)];}}
  for(let i=0;i<hw;i++){let s=0;for(let j=-r;j<=r;j++)s+=t[Math.min(hh-1,Math.max(0,j))*hw+i];for(let j=0;j<hh;j++){o[j*hw+i]=s*k;s+=t[Math.min(hh-1,j+r+1)*hw+i]-t[Math.max(0,j-r)*hw+i];}}return o;};
/* the layers, at half size: how much of each 2x2 is water, lawn, building, open ground (roads and sidewalks are left as bare paper) */
const Lw=new Float32Array(N),Lp=new Float32Array(N),Lb=new Float32Array(N),Lo=new Float32Array(N);
for(let j=0;j<hh;j++)for(let i=0;i<hw;i++){let w=0,p=0,b=0,o=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const m=K[(2*j+dy)*W+2*i+dx];if(m===3)w++;else if(m===4)p++;else if(m===5)b++;else if(m===0||m===6||m===7||m===8)o++;}const k=j*hw+i;Lw[k]=w/4;Lp[k]=p/4;Lb[k]=b/4;Lo[k]=o/4;}
/* the district's tint, smoothed: old town warm, the port neutral, downtown cool, the island and the canal greener */
const ZC=[[224,194,146],[196,188,174],[176,184,196],[184,194,166],[180,190,190]],zr=new Float32Array(N),zg=new Float32Array(N),zb=new Float32Array(N);
for(let j=0;j<hh;j++)for(let i=0;i<hw;i++){const zi=Math.min(zw-1,(i/4)|0),zj=Math.min(zh-1,(j/4)|0),c=ZC[ZG[zj*zw+zi]]||ZC[1],k=j*hw+i;zr[k]=c[0];zg[k]=c[1];zb[k]=c[2];}
const ZR=blur(blur(zr,8),8),ZGg=blur(blur(zg,8),8),ZB=blur(blur(zb,8),8);
/* noise fields shared by every layer: blots (big, soft), the bleed's push, and the fine granulation */
const blot=new Float32Array(N),pdx=new Int8Array(N),pdy=new Int8Array(N);
for(let j=0;j<hh;j++)for(let i=0;i<hw;i++){const k=j*hw+i;blot[k]=vn(i*0.018,j*0.018,1)*0.6+vn(i*0.05,j*0.05,2)*0.3+vn(i*0.14,j*0.14,3)*0.1;pdx[k]=Math.round((vn(i*0.06,j*0.06,4)-0.5)*5);pdy[k]=Math.round((vn(i*0.06,j*0.06,5)-0.5)*5);}
const F=[new Float32Array(N).fill(1),new Float32Array(N).fill(1),new Float32Array(N).fill(1)];
const wash=(L,col,str,pool,seed)=>{const s1=blur(L,1),s4=blur(blur(L,3),3);for(let j=0;j<hh;j++)for(let i=0;i<hw;i++){const k=j*hw+i,ii=Math.min(hw-1,Math.max(0,i+pdx[k])),jj=Math.min(hh-1,Math.max(0,j+pdy[k])),q=jj*hw+ii,m=s1[q];if(m<0.004&&s4[q]<0.004)continue;
  const edge=Math.max(0,m-s4[q])*pool,bl=blot[(k+seed*7919)%N],gr=hs(i,j,seed)*0.14;let a=str*(m*(0.62+0.55*bl)+edge-gr);a=a<0?0:a>1?1:a;
  const c=col||[ZR[k],ZGg[k],ZB[k]];for(let ch=0;ch<3;ch++)F[ch][k]*=1-a*(1-c[ch]/255);}};
wash(Lo,null,0.34,0.5,11);wash(Lp,[150,172,118],0.62,1.5,23);wash(Lw,[128,158,174],0.7,1.7,37);wash(Lb,[198,180,152],0.62,1.1,53);
/* up to full size, on paper with its grain; then the pencil: block edges, the shore */
const out=new Uint8ClampedArray(W*H*4),P0=[243,235,220];
for(let y=0;y<H;y++){const fy=Math.min(hh-1.001,Math.max(0,y/2-0.25)),j=fy|0,v=fy-j;for(let x=0;x<W;x++){const fx=Math.min(hw-1.001,Math.max(0,x/2-0.25)),i=fx|0,u=fx-i,k=j*hw+i,o=(y*W+x)*4;
  const gr=(hs(x,y,77)-0.5)*7+(vn(x*0.4,y*0.09,78)-0.5)*5;
  for(let ch=0;ch<3;ch++){const f=F[ch],a=f[k]+(f[k+1]-f[k])*u,b=f[k+hw]+(f[k+hw+1]-f[k+hw])*u;out[o+ch]=(P0[ch]+gr)*(a+(b-a)*v);}out[o+3]=255;}}
for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const k=y*W+x,m=K[k];if(m!==5&&m!==3)continue;const L=K[k-1],R=K[k+1],U=K[k-W],D=K[k+W];
  let a=0;if(m===5&&(L!==5||R!==5||U!==5||D!==5))a=0.34*(0.45+0.55*vn(x*0.09,y*0.09,91));else if(m===3&&((L!==3&&L!==9)||(R!==3&&R!==9)||(U!==3&&U!==9)||(D!==3&&D!==9)))a=0.5*(0.5+0.5*vn(x*0.05,y*0.05,92));
  if(a>0){const o=k*4;out[o]+=(43-out[o])*a;out[o+1]+=(38-out[o+1])*a;out[o+2]+=(34-out[o+2])*a;}}
postMessage(out,[out.buffer]);};`;
/* paint the page into `into` (the map's own canvas, MW×MH); done(): when it is there */
export function buildPaper(into, done) {
  loadStreets(); if (PAPERS.busy || PAPERS.wash) return; const K = Wm.MASK, W = Wm.MW, H = Wm.MH; if (!K || K.length < W * H) return; PAPERS.busy = true;
  const zw = Math.ceil(W / 8), zh = Math.ceil(H / 8), ZG = new Uint8Array(zw * zh), ZI = { old: 0, port: 1, down: 2, island: 3, canal: 4 };
  for (let j = 0; j < zh; j++) for (let i = 0; i < zw; i++) ZG[j * zw + i] = ZI[zoneAt(Wm.X0 + i * 8 + 4, Wm.Z0 + j * 8 + 4)] ?? 1;
  let w; try { w = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))); } catch (e) { PAPERS.busy = false; return; }
  w.onmessage = e => { w.terminate(); const img = new ImageData(new Uint8ClampedArray(e.data.buffer || e.data), W, H); into.width = W; into.height = H; into.getContext('2d').putImageData(img, 0, 0);
    PAPERS.wash = into; PAPERS.busy = false; if (ST) bakeInk(); DIRTY.ink = true; done && done(); };
  w.onerror = () => { PAPERS.busy = false; w.terminate(); };
  w.postMessage({ K: K.slice(0, W * H), W, H, ZG, zw, zh });
}
/* the mini map's page: the washes with the streets inked in at a metre a pixel */
function bakeInk() { const W = Wm.MW, H = Wm.MH, c = PAPERS.ink || document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(PAPERS.wash, 0, 0);
  const P = (x, z) => [x - Wm.X0, z - Wm.Z0]; inkStreets(g, P, 1, 0, [Wm.X0, Wm.Z0, Wm.X0 + W, Wm.Z0 + H], true); PAPERS.ink = c; decorate(PAPERS.wash); }
/* the big map's page, once (2026-12-14, the owner: "restyle the map in the ink style too (i love the mini map tho)"): over the washes, the
   lawns lightly hatched by hand, the water given a few drawn wave strokes and an engraver's second shore line. Done after the mini map's
   page is baked from the same washes, so the mini map keeps its own look */
let decorated = false;
function decorate(c) { const K = Wm.MASK, W = Wm.MW, H = Wm.MH; if (decorated || !c || !K) return; decorated = true; const g = c.getContext('2d');
  const m = document.createElement('canvas'); m.width = W; m.height = H; const mg = m.getContext('2d'), im = mg.createImageData(W, H), d = im.data;
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const k = y * W + x; if (K[k] === 4 && K[k - 2] === 4 && K[k + 2] === 4 && K[k - 2 * W] === 4 && K[k + 2 * W] === 4) d[k * 4 + 3] = 255; }
  mg.putImageData(im, 0, 0); mg.globalCompositeOperation = 'source-in'; mg.lineCap = 'round';
  /* the hatch: short strokes leaning the same way, a little uneven in length, spacing and slant, as a hand does them */
  mg.strokeStyle = 'rgba(62,76,50,.32)'; mg.lineWidth = 0.7; mg.beginPath();
  for (let i = -H, r = 0; i < W; i += 4.2 + hsh(r, 2, 71) * 2.2, r++) { let t = hsh(r, 3, 71) * 12; const sl = 0.62 + (hsh(r, 4, 71) - 0.5) * 0.08;
    while (t < H * 1.2) { const L = 9 + hsh(r, t | 0, 72) * 16, x = i + t * sl, y = H - t; mg.moveTo(x, y); mg.lineTo(x + L * sl, y - L); t += L + 2 + hsh(t | 0, r, 73) * 5; } }
  mg.stroke(); g.drawImage(m, 0, 0);
  /* the water: a second line along the shore a few metres out, then small wave strokes in open water */
  mg.globalCompositeOperation = 'source-over'; mg.clearRect(0, 0, W, H); const im2 = mg.createImageData(W, H), e = im2.data, wt = k => K[k] === 3;
  for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) { const k = y * W + x; if (!wt(k)) continue; const far = !wt(k - 5) || !wt(k + 5) || !wt(k - 5 * W) || !wt(k + 5 * W), near = !wt(k - 3) || !wt(k + 3) || !wt(k - 3 * W) || !wt(k + 3 * W);
    if (far && !near && vn(x * 0.08, y * 0.08, 81) > 0.3) { e[k * 4] = 52; e[k * 4 + 1] = 74; e[k * 4 + 2] = 92; e[k * 4 + 3] = 70; } }
  mg.putImageData(im2, 0, 0); g.drawImage(m, 0, 0);
  g.save(); g.strokeStyle = 'rgba(48,72,92,.5)'; g.lineWidth = 0.9; g.lineCap = 'round'; g.beginPath();
  for (let y = 10, r = 0; y < H - 10; y += 19, r++) for (let x = 10 + (r & 1) * 13; x < W - 10; x += 27) { const jx = x + (hsh(x, y, 83) - 0.5) * 16, jy = y + (hsh(x, y, 84) - 0.5) * 10, cx = jx | 0, cy = jy | 0;
    if (hsh(cx, cy, 85) < 0.35) continue; let ok = true; for (const [dx, dy] of [[0, 0], [-12, 0], [12, 0], [0, -8], [0, 8]]) if (!wt((cy + dy) * W + cx + dx)) { ok = false; break; } if (!ok) continue;
    const s = 4 + hsh(cx, cy, 86) * 3; g.moveTo(jx - 2 * s, jy); g.quadraticCurveTo(jx - s, jy - s * 0.6, jx, jy); g.quadraticCurveTo(jx + s, jy - s * 0.6, jx + 2 * s, jy); }
  g.stroke(); g.restore(); }
export const miniPage = () => PAPERS.ink;

/* the street ink: one path per kind (four strokes), each line nudged by the hand; ppm: screen pixels a metre; box: the world seen */
const SW = [2.4, 1.6, 1.05, 0.8], SA = [0.92, 0.82, 0.62, 0.42];
export function inkStreets(g, P, ppm, seed, box, mini) {
  if (!ST) return; g.save(); g.lineCap = g.lineJoin = 'round'; const pad = 20 / ppm;
  for (let c = 0; c < 4; c++) { if (!mini && ((c === 3 && ppm < 1.1) || (c === 2 && ppm < 0.55))) continue;
    const k = mini ? 1 : clamp(0.8 + ppm * 0.22, 0.85, 2.1); g.beginPath(); let any = false;
    for (const s of ST) { if (s.c !== c) continue; const b = s.b; if (b[2] < box[0] - pad || b[0] > box[2] + pad || b[3] < box[1] - pad || b[1] > box[3] + pad) continue;
      wob(g, s.P.map(([x, z]) => P(x, z)), mini ? 0.35 : 0.75, seed); any = true; }
    if (!any) continue; g.strokeStyle = `rgba(43,38,34,${SA[c]})`; g.lineWidth = SW[c] * k * (mini ? 0.75 : 1); if (c === 3) g.setLineDash([2.5 * k, 3.2 * k]); g.stroke(); g.setLineDash([]);
    if (!mini && c < 3) pressure(g, c, k, box, pad, P); }
  g.restore(); }
/* the big map's hand (2026-12-14, the owner: the map in the ink style): over the even line, some streets pressed harder, a few lighter,
   and the big roads gone over twice a hair off. Still: the same streets every time (by their own index), no boil */
function pressure(g, c, k, box, pad, P) { const B = [[], []];
  for (let i = 0; i < ST.length; i++) { const s = ST[i]; if (s.c !== c) continue; const b = s.b; if (b[2] < box[0] - pad || b[0] > box[2] + pad || b[3] < box[1] - pad || b[1] > box[3] + pad) continue; const h = hsh(i, c, 61); if (h < 0.42) B[0].push(s); else if (h > 0.7) B[1].push(s); }
  for (let q = 0; q < 2; q++) { if (!B[q].length) continue; g.beginPath(); for (const s of B[q]) wob(g, s.P.map(([x, z]) => P(x, z)), 0.75, 0); g.strokeStyle = q ? 'rgba(242,234,218,.5)' : `rgba(43,38,34,${(SA[c] * 0.55).toFixed(2)})`; g.lineWidth = SW[c] * k * (q ? 0.35 : 1.45); g.stroke(); }
  if (c === 0) { g.beginPath(); for (let i = 0; i < ST.length; i++) { const s = ST[i]; if (s.c) continue; const b = s.b; if (b[2] < box[0] - pad || b[0] > box[2] + pad || b[3] < box[1] - pad || b[1] > box[3] + pad) continue; wob(g, s.P.map(([x, z]) => { const [a, y] = P(x, z); return [a + 1.1 * k, y + 0.8 * k]; }), 1.1, 3); }
    g.strokeStyle = 'rgba(43,38,34,.3)'; g.lineWidth = 0.7 * k; g.stroke(); } }

// ---------------------------------------------------------------- the big map's two screen layers: ink (streets, names) and live marks
export const DIRTY = { ink: true, live: true };
/* V: {W, H, z, x, y, dpr}: the map's frame in css pixels and its zoom / pan; P: world → css pixels */
export const viewP = V => { const sx = V.W * V.z / Wm.MW, sz = V.H * V.z / Wm.MH; return (x, z) => [(x - Wm.X0) * sx + V.x, (z - Wm.Z0) * sz + V.y]; };
const viewBox = V => { const ppm = V.W * V.z / Wm.MW; return [Wm.X0 - V.x / ppm, Wm.Z0 - V.y / ppm, Wm.X0 + (V.W - V.x) / ppm, Wm.Z0 + (V.H - V.y) / ppm]; };
function sizeTo(c, V) { const w = Math.round(V.W * V.dpr), h = Math.round(V.H * V.dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); g.clearRect(0, 0, V.W, V.H); return g; }
let inkKey = '';/* (2026-12-14: the printed map is still: the ink is drawn again only when the view or the data changes, never to boil) */
export function drawInk(c, V) { const key = [V.W, V.H, V.z, V.x, V.y, V.dpr, !!ST].join(); if (!DIRTY.ink && key === inkKey) return; inkKey = key;
  const g = sizeTo(c, V), P = viewP(V), ppm = V.W * V.z / Wm.MW, box = viewBox(V), sd = 0;
  inkStreets(g, P, ppm, sd, box, false);
  if (ppm > 1.05) streetLabels(g, P, ppm, box);
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';/* the districts, faint and spaced, only while the whole town is in view */
  if (ppm < 1.6) { g.font = `italic 400 ${Math.round(clamp(13 + ppm * 6, 14, 22))}px ${SERIF}`; try { g.letterSpacing = '3px'; } catch (e) {} g.fillStyle = `rgba(43,38,34,${(0.42 * clamp((1.6 - ppm) / 0.5, 0, 1)).toFixed(3)})`;
    for (const [n, x, z] of MAP_LABELS) { const [px, py] = P(x, z); g.fillText(n.charAt(0) + n.slice(1).toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()), px, py); } }
  g.restore(); DIRTY.ink = false; }
function streetLabels(g, P, ppm, box) { const N = streetNames(); if (!N) return; const fs = Math.round(clamp(11 + ppm * 2.2, 13, 19)), placed = [];
  g.save(); g.font = `${fs}px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const { n, segs } of N) { const tw = g.measureText(n).width; for (const [ax, az, bx, bz, L] of segs) { if (L * ppm < tw + 28) break; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (mx < box[0] || mx > box[2] || mz < box[1] || mz > box[3]) continue;
      const [px, py] = P(mx, mz), r = tw / 2 + 6; if (placed.some(([qx, qy, qr]) => Math.hypot(qx - px, qy - py) < qr + r)) continue; placed.push([px, py, r]);
      let a = Math.atan2(bz - az, bx - ax); if (a > Math.PI / 2) a -= Math.PI; else if (a < -Math.PI / 2) a += Math.PI;
      g.save(); g.translate(px, py); g.rotate(a); g.lineWidth = 4; g.strokeStyle = 'rgba(242,234,218,.85)'; g.strokeText(n, 0, 0); g.fillStyle = 'rgba(70,62,54,.9)'; g.fillText(n, 0, 0); g.restore(); break; } }
  g.restore(); }

/* the fog: the page not walked yet, bare and pencil-hatched (explore.js keeps where she has been) */
let fogT = null, hatch = null;
function fogLayer() { const f = exploreFog && exploreFog(); if (!f) return null; if (!fogT) fogT = document.createElement('canvas'); if (fogT.width !== f.width || fogT.height !== f.height) { fogT.width = f.width; fogT.height = f.height; }
  const g = fogT.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, fogT.width, fogT.height); g.drawImage(f, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ece3d0'; g.fillRect(0, 0, fogT.width, fogT.height);
  if (!hatch) { const h = document.createElement('canvas'); h.width = h.height = 24; const q = h.getContext('2d'); q.strokeStyle = 'rgba(110,101,90,.13)'; q.lineWidth = 0.6; q.beginPath(); for (let i = -24; i < 48; i += 8) { q.moveTo(i, 24); q.lineTo(i + 24, 0); } q.stroke(); hatch = h; }
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(hatch, 'repeat'); g.fillRect(0, 0, fogT.width, fogT.height); g.globalCompositeOperation = 'source-over'; return fogT; }

// ---------------------------------------------------------------- icons: the fifteen places, drawn in ink in a 1-unit box (y down)
const ICON = {
  fiveroses: g => { g.rect(-0.62, -0.5, 1.24, 0.42); g.moveTo(-0.4, -0.08); g.lineTo(-0.4, 0.62); g.moveTo(0.4, -0.08); g.lineTo(0.4, 0.62); g.moveTo(-0.4, 0.25); g.lineTo(0.4, 0.25); g.moveTo(-0.45, -0.3); g.lineTo(0.45, -0.3); },
  source: g => { g.arc(0, -0.1, 0.42, Math.PI * 0.85, Math.PI * 2.55); g.moveTo(-0.2, 0.28); g.lineTo(-0.24, 0.6); g.moveTo(0.18, 0.3); g.lineTo(0.22, 0.6); g.moveTo(-0.14, -0.14); g.lineTo(-0.06, -0.14); g.moveTo(0.1, -0.14); g.lineTo(0.18, -0.14); g.moveTo(-0.08, 0.08); g.lineTo(0.1, 0.08); },
  gallery: g => { g.rect(-0.55, -0.45, 1.1, 0.9); g.rect(-0.36, -0.27, 0.72, 0.54); g.moveTo(-0.3, 0.2); g.lineTo(-0.05, -0.08); g.lineTo(0.1, 0.07); g.lineTo(0.3, -0.12); },
  secret: g => { g.moveTo(0, -0.6); g.quadraticCurveTo(0.08, -0.08, 0.6, 0); g.quadraticCurveTo(0.08, 0.08, 0, 0.6); g.quadraticCurveTo(-0.08, 0.08, -0.6, 0); g.quadraticCurveTo(-0.08, -0.08, 0, -0.6); },
  bonjour: g => { g.moveTo(-0.55, -0.42); g.lineTo(0.55, -0.42); g.lineTo(0.55, 0.22); g.lineTo(-0.05, 0.22); g.lineTo(-0.3, 0.52); g.lineTo(-0.28, 0.22); g.lineTo(-0.55, 0.22); g.closePath(); g.moveTo(-0.32, -0.12); g.lineTo(0.32, -0.12); },
  gibbys: g => { g.rect(-0.16, -0.05, 0.32, 0.62); g.moveTo(0, -0.05); g.lineTo(0, -0.2); g.moveTo(0, -0.62); g.quadraticCurveTo(0.2, -0.38, 0, -0.24); g.quadraticCurveTo(-0.2, -0.38, 0, -0.62); },
  flyjin: g => { g.ellipse(0, 0.02, 0.36, 0.48, 0, 0, TAU); g.moveTo(-0.34, -0.16); g.lineTo(0.34, -0.16); g.moveTo(-0.34, 0.2); g.lineTo(0.34, 0.2); g.moveTo(0, -0.46); g.lineTo(0, -0.66); g.moveTo(0, 0.5); g.lineTo(0, 0.66); },
  metro: g => { g.moveTo(-0.5, 0.6); g.lineTo(-0.5, -0.1); g.quadraticCurveTo(0, -0.6, 0.5, -0.1); g.lineTo(0.5, 0.6); g.moveTo(-0.5, -0.1); g.arc(-0.5, -0.32, 0.1, 0, TAU); g.moveTo(0.6, -0.32); g.arc(0.5, -0.32, 0.1, 0, TAU); },
  armes: g => { g.rect(-0.38, 0.22, 0.76, 0.34); g.moveTo(-0.24, 0.22); g.lineTo(-0.24, 0.02); g.lineTo(0.24, 0.02); g.lineTo(0.24, 0.22); g.moveTo(0.1, -0.3); g.arc(0, -0.3, 0.1, 0, TAU); g.moveTo(0, -0.2); g.lineTo(0, 0.02); g.moveTo(-0.16, -0.12); g.lineTo(0.18, -0.2); },
  notredame: g => { g.rect(-0.55, -0.2, 0.32, 0.8); g.rect(0.23, -0.2, 0.32, 0.8); g.moveTo(-0.55, -0.2); g.lineTo(-0.39, -0.52); g.lineTo(-0.23, -0.2); g.moveTo(0.23, -0.2); g.lineTo(0.39, -0.52); g.lineTo(0.55, -0.2); g.moveTo(-0.23, 0.6); g.lineTo(-0.23, 0.05); g.lineTo(0.23, 0.05); g.lineTo(0.23, 0.6); g.moveTo(0.11, 0.28); g.arc(0, 0.28, 0.11, 0, TAU); },
  roue: g => { g.arc(0, -0.12, 0.48, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.moveTo(Math.cos(a) * 0.48, -0.12 + Math.sin(a) * 0.48); g.lineTo(-Math.cos(a) * 0.48, -0.12 - Math.sin(a) * 0.48); } g.moveTo(-0.3, 0.62); g.lineTo(0, -0.12); g.lineTo(0.3, 0.62); },
  horloge: g => { g.rect(-0.22, -0.3, 0.44, 0.92); g.moveTo(-0.22, -0.3); g.lineTo(0, -0.64); g.lineTo(0.22, -0.3); g.moveTo(0.14, -0.04); g.arc(0, -0.04, 0.14, 0, TAU); g.moveTo(0, -0.04); g.lineTo(0, -0.14); g.moveTo(0, -0.04); g.lineTo(0.08, 0); },
  brewskey: g => { g.moveTo(-0.32, -0.42); g.lineTo(-0.26, 0.55); g.lineTo(0.22, 0.55); g.lineTo(0.28, -0.42); g.moveTo(-0.32, -0.42); g.quadraticCurveTo(-0.16, -0.62, 0, -0.46); g.quadraticCurveTo(0.16, -0.62, 0.28, -0.42); g.moveTo(0.27, -0.2); g.quadraticCurveTo(0.58, -0.16, 0.5, 0.12); g.quadraticCurveTo(0.44, 0.28, 0.24, 0.24); },
  pjc: g => { g.rect(-0.3, 0.38, 0.6, 0.22); g.moveTo(-0.1, 0.38); g.lineTo(-0.08, -0.42); g.moveTo(0.1, 0.38); g.lineTo(0.08, -0.42); g.moveTo(-0.18, -0.42); g.lineTo(0.18, -0.42); g.moveTo(0.07, -0.55); g.arc(0, -0.55, 0.07, 0, TAU); },
  champ: g => { g.moveTo(-0.62, 0.5); g.lineTo(0.62, 0.5); g.moveTo(-0.4, 0.5); g.lineTo(-0.4, -0.05); g.moveTo(-0.55, -0.05); g.arc(-0.4, -0.2, 0.2, Math.PI * 0.75, Math.PI * 2.25); g.moveTo(0.2, 0.5); g.lineTo(0.2, 0.1); g.lineTo(0.58, 0.1); g.lineTo(0.58, 0.5); g.moveTo(0.2, 0.1); g.lineTo(0.2, 0); g.lineTo(0.3, 0); g.lineTo(0.3, 0.1); g.moveTo(0.48, 0.1); g.lineTo(0.48, 0); g.lineTo(0.58, 0); g.lineTo(0.58, 0.1); },
};
/* a place on the map: found, its icon in ink on a paper disc with a hand-drawn ring; not yet, a faint pencil question */
export function placeIcon(g, id, x, y, s, found, seed = 0) {
  g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round';
  if (found) { hcirc(g, 0, 0, s, seed + id.length); g.fillStyle = 'rgba(242,234,218,.96)'; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1.1, s * 0.09); g.stroke();
    const f = ICON[id]; if (f) { g.save(); const k = s * 0.62; g.scale(k, k); g.rotate((hsh(id.length, seed, 5) - 0.5) * 0.08); g.beginPath(); f(g); g.lineWidth = Math.max(1.05, s * 0.085) / k; g.strokeStyle = INK; g.stroke(); g.restore(); } }
  else { g.setLineDash([s * 0.18, s * 0.22]); hcirc(g, 0, 0, s * 0.92, seed + 7, 0); g.strokeStyle = 'rgba(110,101,90,.5)'; g.lineWidth = Math.max(0.8, s * 0.06); g.stroke(); g.setLineDash([]);
    g.font = `italic 400 ${Math.round(s * 1.25)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(110,101,90,.72)'; g.fillText('?', 0, s * 0.06); }
  g.restore(); }
/* home: a small inked house; word: its name under it */
export function homeIcon(g, x, y, s, word, seed = 0) { g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round';
  const house = () => { g.beginPath(); wob(g, [[-0.62 * s, 0.55 * s], [-0.62 * s, -0.08 * s], [0, -0.68 * s], [0.62 * s, -0.08 * s], [0.62 * s, 0.55 * s]], s * 0.03, seed, true); };
  house(); g.fillStyle = 'rgba(242,234,218,.96)'; g.fill(); g.lineWidth = Math.max(1.2, s * 0.12); g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.fillRect(-0.14 * s, 0.12 * s, 0.28 * s, 0.43 * s);
  if (word) { g.font = `italic 500 ${Math.round(clamp(s * 0.95, 11, 15))}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineWidth = 3.5; g.strokeStyle = HALO; g.strokeText(word, 0, s * 0.78); g.fillStyle = INK; g.fillText(word, 0, s * 0.78); }
  g.restore(); }
/* (2026-12-25, the owner: "minimum 60fps") a mark drawn once (at twice its size) and stamped after that: words outlined at a new place every frame cost
   2 ms a frame on the mini map. key: everything that changes its look; R: half its box */
const STAMPS = new Map();
export function stamp(g, key, x, y, R, draw) { let c = STAMPS.get(key); if (!c) { if (STAMPS.size > 60) STAMPS.clear(); c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 4); const q = c.getContext('2d'); q.scale(2, 2); q.translate(R, R); draw(q); STAMPS.set(key, c); }
  g.drawImage(c, x - R, y - R, c.width / 2, c.height / 2); }
/* Miko: a little paw arrow (ang: the screen angle she faces, 0 = up) */
export function pawArrow(g, x, y, ang, s) { g.save(); g.translate(x, y); g.rotate(ang); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, -1.15 * s); g.quadraticCurveTo(0.55 * s, -0.2 * s, 0.78 * s, 0.62 * s); g.quadraticCurveTo(0, 0.3 * s, -0.78 * s, 0.62 * s); g.quadraticCurveTo(-0.55 * s, -0.2 * s, 0, -1.15 * s); g.closePath();
  g.fillStyle = INK; g.strokeStyle = HALO; g.lineWidth = Math.max(1.5, s * 0.22); g.stroke(); g.fill();
  g.fillStyle = PAPER; g.beginPath(); g.ellipse(0, 0.12 * s, 0.2 * s, 0.16 * s, 0, 0, TAU); g.fill();/* the pad, and three toes */
  for (const [tx, ty] of [[-0.2, -0.18], [0, -0.28], [0.2, -0.18]]) { g.beginPath(); g.arc(tx * s, ty * s, 0.07 * s, 0, TAU); g.fill(); }
  g.restore(); }

// ---------------------------------------------------------------- the waypoint: a pink-purple pin, a route of the same ink
/* (2026-12-26, the owner's story brief: "map markers matched to the cardboard arrow") the pin and the game's objective are the arrow that hangs over the real spot, cut
   small from the same card (cardarrow.js), its point on the place: pink-purple with the star for the player's own, cyan with the paw for the game's */
const ARROW_OBJ = '#5ff2ff', ARROW_WP = '#f06ae0';
function groundRing(g, x, y, s, col, a) { g.save(); g.translate(x, y); g.fillStyle = col; g.globalAlpha *= a; g.beginPath(); g.ellipse(0, 0, s, s * 0.45, 0, 0, TAU); g.fill(); g.restore(); }
/* (x, y: the spot; k: 0..1 how far it has popped away) */
export function drawPin(g, x, y, s, T, k = 0) { g.save(); g.globalAlpha = 1 - k; groundRing(g, x, y, s * (0.85 + 0.2 * Math.sin(T * 2.6)) * (1 + k), ARROW_WP, 0.3); drawCard(g, x, y - s * 0.9 * k, s * 3.3 * (1 + k * 0.5), ARROW_WP, true, -0.05); g.restore(); }
export function drawObj(g, x, y, s, T) { g.save(); groundRing(g, x, y, s * (0.95 + 0.2 * Math.sin(T * 3)), INK, 0.22); drawCard(g, x, y, s * 3.6, ARROW_OBJ, false, 0.05); g.restore(); }
/* the route (2026-12-14, the owner: "make the lines that guide you not move and be more ink style"): still, inked by hand. A nib's line
   (its width swelling and thinning along the way), a fainter second pass a hair off (the pen gone over it twice), small drawn arrowheads
   every so often pointing on, a pen circle round the end. All of it is measured back from the end, so as Miko walks every mark keeps its
   place on the page (and on the turning mini map): nothing crawls, nothing boils. Q: screen points (the first: Miko); w: the nib; T: unused */
export function drawRoute(g, Q, w, T, col = ACC) { const n = Q ? Q.length : 0; if (n < 2) return;
  const D = new Float32Array(n); for (let i = n - 2; i >= 0; i--) D[i] = D[i + 1] + Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]); const L = D[0]; if (L < 1) return;
  /* samples every st along (where the distance to the end is a whole number of st), and both sides of each corner: [x, y, s (to the end), tx, ty] */
  const st = Math.max(3, w * 1.4), S = [];
  for (let i = 0; i + 1 < n; i++) { const [ax, ay] = Q[i], l = D[i] - D[i + 1]; if (l < 1e-3) continue; const tx = (Q[i + 1][0] - ax) / l, ty = (Q[i + 1][1] - ay) / l; S.push([ax, ay, D[i], tx, ty]);
    for (let s = Math.ceil(D[i] / st - 1) * st; s > D[i + 1] + 0.5; s -= st) { const f = D[i] - s; S.push([ax + tx * f, ay + ty * f, s, tx, ty]); }
    S.push([Q[i + 1][0], Q[i + 1][1], D[i + 1], tx, ty]); }
  if (S.length < 2) return; const amp = w * 0.3, sd = 41;
  /* the hand: a slow sideways drift, and the nib's half width (fuller mid-stroke, lifting at both ends) */
  const off = s => (vn(s * 0.018, 3.7, sd) - 0.5) * 2 * amp, half = s => w * 0.5 * (0.66 + 0.62 * vn(s * 0.03, 1.3, sd + 1)) * Math.min(1, 0.45 + s / (w * 5) * 0.55, 0.5 + (L - s) / (w * 4) * 0.5);
  const line = (k, ex) => { g.beginPath(); for (let i = 0; i < S.length; i++) { const [x, y, s, tx, ty] = S[i], o = off(s) * k + ex; i ? g.lineTo(x - ty * o, y + tx * o) : g.moveTo(x - ty * o, y + tx * o); } };
  g.save(); g.lineJoin = g.lineCap = 'round';
  line(1, 0); g.strokeStyle = HALO; g.lineWidth = w * 1.75; g.stroke();/* (a little paper cleared under it, so it reads over the streets) */
  line(-0.8, w * 0.55); g.globalAlpha = 0.3; g.strokeStyle = col; g.lineWidth = w * 0.42; g.stroke(); g.globalAlpha = 1;/* the pen's second pass */
  g.beginPath(); for (let i = 0; i < S.length; i++) { const [x, y, s, tx, ty] = S[i], o = off(s) + half(s); i ? g.lineTo(x - ty * o, y + tx * o) : g.moveTo(x - ty * o, y + tx * o); }
  for (let i = S.length - 1; i >= 0; i--) { const [x, y, s, tx, ty] = S[i], o = off(s) - half(s); g.lineTo(x - ty * o, y + tx * o); } g.closePath(); g.fillStyle = col; g.fill();
  /* the arrowheads: every gap back from the end, a small open V pointing on, each a little different */
  const gap = Math.max(36, w * 11), a = w * 1.25; g.strokeStyle = col; g.lineWidth = Math.max(1, w * 0.42); let j = S.length - 1;
  for (let m = 1; m * gap < L - gap * 0.45; m++) { const s = m * gap; while (j > 0 && S[j - 1][2] <= s) j--; const p = S[j - 1] || S[0], q = S[j], f = (s - q[2]) / Math.max(1e-6, p[2] - q[2]);
    const tx = q[3], ty = q[4], o = off(s), x = q[0] + (p[0] - q[0]) * f - ty * o, y = q[1] + (p[1] - q[1]) * f + tx * o, r = hsh(m, 7, sd), aa = a * (0.85 + 0.3 * r), sp = 0.85 + 0.25 * hsh(m, 9, sd);
    g.beginPath(); g.moveTo(x - tx * aa * 0.7 - ty * aa * sp, y - ty * aa * 0.7 + tx * aa * sp); g.quadraticCurveTo(x - tx * aa * 0.1 - ty * aa * 0.3, y - ty * aa * 0.1 + tx * aa * 0.3, x + tx * aa * 0.55, y + ty * aa * 0.55);
    g.quadraticCurveTo(x - tx * aa * 0.1 + ty * aa * 0.3 * (0.8 + r * 0.4), y - ty * aa * 0.1 - tx * aa * 0.3, x - tx * aa * 0.62 + ty * aa * sp, y - ty * aa * 0.62 - tx * aa * sp); g.stroke(); }
  /* the end: a pen circle round it, drawn twice */
  const [ex, ey] = Q[n - 1], er = Math.max(6, w * 2.3); hcirc(g, ex, ey, er, sd, 0.32); g.lineWidth = Math.max(1.1, w * 0.48); g.stroke(); hcirc(g, ex + w * 0.2, ey - w * 0.15, er * 1.1, sd + 5, 0.5); g.globalAlpha = 0.3; g.lineWidth = Math.max(0.8, w * 0.3); g.stroke();
  g.restore(); }
/* off the mini map: the arrow held on its rim, turned to point toward it */
export function drawEdge(g, cx, cy, R, ang, s, T, wp) { const x = cx + Math.cos(ang) * (R + s * 0.9), y = cy + Math.sin(ang) * (R + s * 0.9); drawCard(g, x, y, s * 2.7, wp ? ARROW_WP : ARROW_OBJ, wp, ang - Math.PI / 2); }
/* a distance as the map says it */
export const distWords = d => d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.max(5, Math.round(d / 5) * 5) + ' m';
export function routeLength(R) { let L = 0; if (R) for (let i = 1; i < R.length; i++) L += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); return L; }
/* a small paper slip with a few words (the distance by the pin) */
export function slip(g, x, y, txt, s = 12) { g.save(); g.font = `italic 500 ${s}px ${SERIF}`; const w = g.measureText(txt).width + s * 0.9, h = s * 1.5; g.translate(x, y); g.rotate(-0.025);
  g.fillStyle = 'rgba(242,234,218,.96)'; g.shadowColor = 'rgba(30,20,10,.25)'; g.shadowBlur = 4; g.shadowOffsetY = 1; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(43,38,34,.55)'; g.lineWidth = 1; g.beginPath(); wob(g, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 0.6, 0, true); g.stroke();
  g.fillStyle = ACC; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, s * 0.05); g.restore(); }
/* the next turn along the route ahead (first point: Miko): how far to it, and which way (-1 left, 1 right, 0 straight on to the end) */
export function nextTurn(R) { if (!R || R.length < 2) return null; let d = 0;
  for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i]; d += Math.hypot(bx - ax, bz - az); if (i + 1 >= R.length) break; const [cx, cz] = R[i + 1];
    const a1 = Math.atan2(bz - az, bx - ax), a2 = Math.atan2(cz - bz, cx - bx); let da = a2 - a1; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    if (Math.abs(da) > 0.55 && d > 4 && Math.hypot(cx - bx, cz - bz) > 3) return { d, dir: da > 0 ? 1 : -1, L: d }; }
  return { d, dir: 0 }; }
/* the turn sign (2026-12-14, the owner: "restyle the minimap labels in ink too"): no pill. A hand-drawn arrow bending the way and the metres
   in the italic hand, both inked straight on the page with a little paper cleared under them */
export function turnHint(g, x, y, t, s) { if (!t) return; const txt = distWords(t.d); g.save(); g.font = `italic 500 ${Math.round(s * 1.15)}px ${SERIF}`; const tw = g.measureText(txt).width, w = tw + s * 1.9; g.translate(x, y);
  const ax = -w / 2 + s * 0.55, k = s * 0.55; g.lineCap = g.lineJoin = 'round';
  const arrow = () => { g.beginPath(); if (!t.dir) { g.moveTo(ax + k * 0.04, k); g.quadraticCurveTo(ax - k * 0.08, 0, ax, -k); g.moveTo(ax - k * 0.55, -k * 0.38); g.lineTo(ax, -k); g.lineTo(ax + k * 0.5, -k * 0.42); }
    else { const sg = t.dir; g.moveTo(ax - sg * k * 0.45, k); g.lineTo(ax - sg * k * 0.47, 0); g.quadraticCurveTo(ax - sg * k * 0.5, -k * 0.58, ax + sg * k * 0.2, -k * 0.56); g.lineTo(ax + sg * k * 0.78, -k * 0.52);
      g.moveTo(ax + sg * k * 0.34, -k * 0.98); g.lineTo(ax + sg * k * 0.8, -k * 0.52); g.lineTo(ax + sg * k * 0.36, -k * 0.08); } g.stroke(); };
  g.strokeStyle = HALO; g.lineWidth = Math.max(3, s * 0.5); arrow(); g.strokeStyle = ACC; g.lineWidth = Math.max(1.4, s * 0.17); arrow();
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, s * 0.42); g.strokeStyle = HALO; g.strokeText(txt, ax + s * 0.85, s * 0.04); g.fillStyle = INK; g.fillText(txt, ax + s * 0.85, s * 0.04); g.restore(); }
/* north on the mini map: an N drawn in three strokes (no disc), a tiny arrow over it pointing out the way north lies; n: its size, ang: north's
   screen angle from the middle (the arrow points along it). Still: no boil */
export function northMark(g, x, y, n, ang) { g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; const h = n * 0.42, w = n * 0.3, ox = Math.cos(ang), oy = Math.sin(ang);
  const draw = () => { g.beginPath(); g.moveTo(-w, h); g.lineTo(-w * 0.96, -h); g.lineTo(w * 0.94, h * 0.98); g.lineTo(w * 1.02, -h * 1.04);
    const a0 = n * 0.62, a1 = n * 0.98, tx = ox * a1, ty = oy * a1, hk = n * 0.2; g.moveTo(ox * a0, oy * a0); g.lineTo(tx, ty);
    g.moveTo(tx - ox * hk + oy * hk * 0.75, ty - oy * hk - ox * hk * 0.75); g.lineTo(tx, ty); g.lineTo(tx - ox * hk - oy * hk * 0.75, ty - oy * hk + ox * hk * 0.75); g.stroke(); };
  g.strokeStyle = HALO; g.lineWidth = Math.max(3, n * 0.3); draw(); g.strokeStyle = INK; g.lineWidth = Math.max(1.2, n * 0.1); draw(); g.restore(); }
/* a few words by a mark on the mini map (the quest it points at): the italic hand inked on the page, paper cleared under it, kept inside the round */
export function inkTag(g, x, y, t, u, r) { if (!t) return; g.save(); g.font = `italic 500 ${Math.round(11 * u)}px ${SERIF}`; const w = g.measureText(t).width, h = 12 * u;
  const tx = clamp(x - w / 2, r * 0.2, r * 1.8 - w); let ty = y - 10 * u - h / 2; if (ty < r * 0.24) ty = y + 10 * u + h / 2;
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, 3.2 * u); g.strokeStyle = HALO; g.strokeText(t, tx, ty); g.fillStyle = INK; g.fillText(t, tx, ty); g.restore(); }

// ---------------------------------------------------------------- the big map's live layer
/* o: {dog: {x, z, yaw}, home: [x, z] | null, orbs, route (world points ahead), wp, obj, pop, cursor (screen [x, y] | null), T} */
export function drawLive(c, V, o) { const g = sizeTo(c, V), P = viewP(V), ppm = V.W * V.z / Wm.MW, T = o.T, s = clamp(7 + ppm * 2.2, 8, 13);
  const fg = fogLayer(); if (fg) { const [ax, ay] = P(Wm.X0, Wm.Z0), [bx, by] = P(Wm.X0 + Wm.MW, Wm.Z0 + Wm.MH); g.save(); g.globalAlpha = 0.9; g.imageSmoothingEnabled = true; g.drawImage(fg, ax, ay, bx - ax, by - ay); g.restore(); }
  /* landmarks: the métro's stations as a small ringed dot, the rest only up close */
  g.save(); g.textAlign = 'center'; g.textBaseline = 'bottom'; g.font = `500 ${Math.round(clamp(9 + ppm, 10, 12))}px ${SANS}`; try { g.letterSpacing = '0.5px'; } catch (e) {}
  for (const L of LANDMARKS) { if (!L.station && ppm < 1.5) continue; const [px, py] = P(L.x, L.z); if (px < -40 || py < -40 || px > V.W + 40 || py > V.H + 40) continue;
    g.fillStyle = INK; g.beginPath(); g.arc(px, py, L.station ? 3.6 : 2.4, 0, TAU); g.fill(); if (L.station) { g.fillStyle = PAPER; g.beginPath(); g.arc(px, py, 1.5, 0, TAU); g.fill(); }
    if (ppm >= 1.5) { const n = en(L.name).replace('Ⓜ ', ''); g.lineWidth = 3; g.strokeStyle = HALO; g.strokeText(n, px, py - 5); g.fillStyle = INK2; g.fillText(n, px, py - 5); } }
  g.restore();
  if (o.orbs) for (const b of o.orbs) { const [px, py] = P(b.x, b.z); g.strokeStyle = b.got ? 'rgba(43,38,34,.2)' : INK; g.lineWidth = 1.4; hcirc(g, px, py, 4.5, 2); g.stroke(); }
  if (o.home) { const [hx, hy] = P(o.home[0], o.home[1]); homeIcon(g, hx, hy, s * 1.05, 'Home', 0); }
  /* the fifteen */
  const L = carnetList(); g.save(); g.textAlign = 'center'; g.textBaseline = 'bottom';
  for (const p of L) { const [px, py] = P(p.x, p.z); if (px < -60 || py < -60 || px > V.W + 60 || py > V.H + 60) continue; placeIcon(g, p.id, px, py, s * 1.35, p.found, 0);
    if (p.found && ppm > 0.9) { g.font = `italic 500 ${Math.round(clamp(10 + ppm * 2, 12, 16))}px ${SERIF}`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = HALO; g.strokeText(p.name, px, py - s * 1.6); g.fillStyle = INK; g.fillText(p.name, px, py - s * 1.6); } }
  g.restore();
  if (o.route) drawRoute(g, o.route.map(([x, z]) => P(x, z)), clamp(3 + ppm * 0.9, 3.4, 6.5), T, o.wp ? ACC : INK);
  if (o.obj) { const [px, py] = P(o.obj.x, o.obj.z); drawObj(g, px, py, s * 0.8, 0); if (o.obj.label) { g.save(); g.font = `italic 500 13px ${SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = HALO; g.strokeText(o.obj.label, px + s * 1.6, py); g.fillStyle = INK; g.fillText(o.obj.label, px + s * 1.6, py); g.restore(); } }
  if (o.pop) { const k = clamp((now() - o.pop.t) / 0.5, 0, 1); if (k < 1) { const [px, py] = P(o.pop.x, o.pop.z); drawPin(g, px, py, s * 1.3, 0, k); } }
  if (o.wp) { const [px, py] = P(o.wp.x, o.wp.z); drawPin(g, px, py, s * 1.3, 0); if (o.route) slip(g, px, py - s * 5.9, distWords(routeLength(o.route)), 12); if (o.wp.label) { g.save(); g.font = `italic 500 13px ${SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = HALO; g.strokeText(o.wp.label, px + s * 1.4, py - s * 1.9); g.fillStyle = ACC; g.fillText(o.wp.label, px + s * 1.4, py - s * 1.9); g.restore(); } }
  { const [dx, dy] = P(o.dog.x, o.dog.z); pawArrow(g, dx, dy, -o.dog.yaw + Math.PI, s * 1.05); }
  if (o.cursor) { const [cx, cy] = o.cursor, r = 11; g.save(); g.strokeStyle = HALO; g.lineWidth = 4; const cr = () => { hcirc(g, cx, cy, r, 0, 0); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + a * r * 0.55, cy + b * r * 0.55); g.lineTo(cx + a * r * 1.6, cy + b * r * 1.6); } g.stroke(); }; cr(); g.strokeStyle = ACC; g.lineWidth = 1.6; cr(); g.restore(); }
  /* the corner marks: north, and a hand-drawn scale */
  g.save(); g.translate(26, 30); g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -13); g.lineTo(5, 6); g.lineTo(0, 2.5); g.lineTo(-5, 6); g.closePath(); g.fill();
  g.font = `600 10px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('N', 0, 9); g.restore();
  { const steps = [25, 50, 100, 200, 250, 500, 1000]; let m = steps[0]; for (const q of steps) if (q * ppm <= 120) m = q; const w = m * ppm, x0 = 18, y0 = V.H - 22; g.save(); g.strokeStyle = INK; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); wob(g, [[x0, y0], [x0 + w, y0]], 0.5, 0); g.moveTo(x0, y0 - 4); g.lineTo(x0, y0 + 3); g.moveTo(x0 + w, y0 - 4); g.lineTo(x0 + w, y0 + 3); g.stroke();
    g.font = `500 10px ${SANS}`; g.fillStyle = INK2; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', x0, y0 - 5); g.restore(); }
  g.save(); g.fillStyle = 'rgba(43,38,34,.45)'; g.font = `400 9px ${SANS}`; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText('© OpenStreetMap contributors', V.W - 12, V.H - 8); g.restore();
  DIRTY.live = false; }
/* (2026-12-26, the Map Scrapbook, menu.js) a scrap torn out of the town's own map round a place: its streets in ink, the names that fit, the cardboard arrow on it.
   wm: how many metres across; needs the streets (asked for here): cb once they are in */
export function mapScrap(c, x, z, wm = 260, cb) { loadStreets(); if (!ST) { if (cb) setTimeout(() => mapScrap(c, x, z, wm, cb), 250); return false; }
  const g = c.getContext('2d'), Wd = c.width, Hd = c.height, ppm = Wd / wm, P = (a, b) => [(a - x) * ppm + Wd / 2, (b - z) * ppm + Hd * 0.6], hw = wm / 2, hh = Hd / ppm; g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, Wd, Hd);
  if (PAPERS.wash && PAPERS.wash.width) { try { const q = PAPERS.wash, kx = q.width / Wm.MW, kz = q.height / Wm.MH; g.globalAlpha = 0.9; g.drawImage(q, (x - hw - Wm.X0) * kx, (z - hh * 0.6 - Wm.Z0) * kz, wm * kx, hh * kz, 0, 0, Wd, Hd); g.globalAlpha = 1; } catch (e) {} }
  g.save(); g.scale(1, 1); inkStreets(g, P, ppm, 0, [x - hw, z - hh, x + hw, z + hh], false); streetLabels(g, P, ppm, [x - hw * 0.72, z - hh * 0.5, x + hw * 0.72, z + hh * 0.34]); g.restore();
  drawCard(g, Wd / 2, Hd * 0.6, Wd * 0.26, ARROW_OBJ, false, 0.06); if (cb) cb(); return true; }
/* what was clicked: a place's icon near the spot (css px), else nothing */
export function placeAt(V, cx, cy) { const P = viewP(V), ppm = V.W * V.z / Wm.MW, s = clamp(7 + ppm * 2.2, 8, 13) * 1.35; let best = null, bd = s + 6;
  for (const p of carnetList()) { const [px, py] = P(p.x, p.z), d = Math.hypot(px - cx, py - cy); if (d < bd) { bd = d; best = p; } } return best; }

// ---------------------------------------------------------------- the page's own look (styles for the map and the mini map)
{ const st = document.createElement('style'); st.id = 'mapart'; st.textContent = `
html:root body #map{background:radial-gradient(ellipse at center,rgba(24,20,18,.78),rgba(10,8,7,.92))!important}
html:root body #mapwrap{background:${PAPER}!important;border:0!important;outline:0!important;border-radius:2px!important;box-shadow:0 2px 3px rgba(20,14,8,.35),0 28px 70px rgba(0,0,0,.55)!important}
/* (2026-12-14, the owner: the map in the ink style) a printed sheet: still (no boil), a neat line drawn twice a hair apart, its edges aged a little */
html:root body #mapwrap::before{content:'';position:absolute;inset:8px;border:1.3px solid rgba(43,38,34,.78);border-radius:2px 3px 2px 3px;box-shadow:inset 0 0 0 3px rgba(242,234,218,0),inset 0 0 0 3.6px rgba(43,38,34,.3);pointer-events:none;z-index:3}
html:root body #mapwrap::after{content:'';position:absolute;inset:0;background:radial-gradient(circle at 9% 88%,rgba(150,110,60,.12),transparent 7%),radial-gradient(circle at 93% 6%,rgba(150,110,60,.1),transparent 6%),radial-gradient(circle at 71% 97%,rgba(150,110,60,.08),transparent 5%),radial-gradient(ellipse at center,transparent 60%,rgba(140,104,58,.13) 84%,rgba(110,78,38,.3) 100%),var(--ek-grain,none);mix-blend-mode:multiply;opacity:.8;pointer-events:none;z-index:3}
html:root body #mapwrap{box-shadow:0 2px 3px rgba(20,14,8,.35),0 28px 70px rgba(0,0,0,.55),inset 0 0 0 1px rgba(120,90,50,.25)!important}
html:root body #mapc{image-rendering:auto!important;filter:none!important}
html:root body #mapwrap>#mapk,html:root body #mapwrap>#mapo{pointer-events:none;z-index:1}
html:root body #map.inplan #mapk{display:none!important}
html:root body #mapzbtn{z-index:4!important;background:rgba(242,234,218,.94)!important;border:0!important;border-radius:3px!important;box-shadow:0 1px 3px rgba(20,14,8,.3)!important;top:16px!important;right:16px!important}
html:root body #mapzbtn button{color:${INK}!important;background:transparent!important;border-bottom:1px solid rgba(43,38,34,.18)!important;font:400 18px/1 ${SERIF}!important}
html:root body #mapzbtn button:hover,html:root body #mapzbtn button:focus-visible{color:${ACC}!important}
/* the quests on the map, in ink: a small drawn diamond, its colour a wash a hair off the line (as a print's second colour), no pulse;
   the one picked has the pen's circle round it (uiink.js's ring, still once drawn) */
html:root body #qmarks button i{inset:auto;left:50%;top:50%;width:26px;height:32.5px;margin:-30.6px 0 0 -13.4px;border:0;border-radius:0;box-shadow:none;background:var(--qi) center/100% 100% no-repeat;transform-origin:51.7% 94%;transform:rotate(-3deg)}
html:root body #qmarks button:nth-child(even) i{transform:rotate(4deg)}
html:root body #qmarks button:hover i{transform:rotate(0) scale(1.2)}
html:root body #qmarks button::before{content:'';position:absolute;left:-2px;right:-2px;top:-22px;bottom:-2px}/* (the whole arrow can be clicked) */
html:root body #qmarks button.now::after{content:'';position:absolute;inset:7px 3px 3px;border:1.4px solid ${INK};border-radius:48% 52% 50% 46%;animation:none;opacity:.75}
html:root body #qmarks button.done i{opacity:.5;filter:saturate(.25)}
html:root body #qmarks button.dev i{opacity:.6}
html:root body #qmarks button .ink-ring{left:-9px;top:-23px;width:44px;height:44px;filter:none}
html:root body #qmarks button .ink-ring path{stroke:${ACC};stroke-width:1.8}
html:root body #qmarks button.sel i{transform:rotate(0) scale(1.15)}
/* the street's name under the mini map, in ink (2026-12-14, the owner: "restyle the minimap labels in ink too"): no box. Over the town white
   ink on a soft shadow wash with a drawn line under it; by day (the same switch as the quest's line in uiink.js: .skday, pixel, eclipse) a small
   paper slip with drawn edges and ink words. hud.js still places it */
html:root body #street#street{mix-blend-mode:normal!important;animation:none!important;padding:2px 3px 5px!important;background:transparent!important;color:#f7f4ec!important;text-shadow:0 0 3px rgba(10,10,14,.75),0 1px 8px rgba(10,10,14,.45)!important}
html:root body #street#street::before{inset:-10px -14px -10px -24px;border:0!important;border-radius:0;filter:none!important;background:radial-gradient(closest-side,rgba(10,10,14,.4),rgba(10,10,14,.2) 62%,transparent)}
html:root body #street#street::after{content:'';position:absolute;left:28%;right:1px;bottom:0;border-bottom:1.2px solid currentColor;border-radius:2px;opacity:.75;filter:url(#mkwob);pointer-events:none}
html:root body #street#street b{font:italic 400 17px/1.15 var(--ek-serif)!important;letter-spacing:0!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;color:inherit!important;text-shadow:inherit!important}
html:root:is(.skday,[data-skin=pixel],[data-skin=eclipse]) body #street#street{color:#2a241c!important;text-shadow:none!important;background:rgba(244,239,228,.9)!important;border-radius:2px!important;box-shadow:0 1px 10px rgba(20,16,12,.18)!important;padding:6px 12px 7px!important}
html:root:is(.skday,[data-skin=pixel],[data-skin=eclipse]) body #street#street::before{inset:-5px;background:var(--mkhA) 0 0/100% 10px no-repeat,var(--mkhB) 0 100%/100% 10px no-repeat,var(--mkvA) 0 0/10px 100% no-repeat,var(--mkvB) 100% 0/10px 100% no-repeat;opacity:.7}
html:root:is(.skday,[data-skin=pixel],[data-skin=eclipse]) body #street#street::after{display:none}
@media (max-width:600px){html:root body #street#street b{font-size:15px!important}}
html:root body #minimap{box-shadow:0 3px 14px rgba(0,0,0,.45)!important;outline:0!important;background:transparent!important}
`; document.head.appendChild(st); }
/* the quest picked on the map (2026-12-14, the owner: the map in the ink style): the pen draws its circle round it once, and it stays, still,
   while its card is open (quests.js makes the marks and the card; this only dresses them) */
{ const Q = { sel: '', d: '', obs: null }; const ring = still => { const mk = document.getElementById('qmarks'); if (!mk) return;
    for (const b of mk.querySelectorAll('button')) { const on = !!Q.sel && b.dataset.q === Q.sel, r = b.querySelector('.ink-ring'); b.classList.toggle('sel', on); if (on && !r) b.insertAdjacentHTML('beforeend', ringSvg(Q.d, still)); else if (!on && r) r.remove(); } };
  const watch = () => { const mk = document.getElementById('qmarks'), cd = document.getElementById('qmapcard'); if (!mk || Q.obs) return;
    Q.obs = new MutationObserver(() => ring(true)); Q.obs.observe(mk, { childList: true });
    if (cd) new MutationObserver(() => { if (!cd.classList.contains('on') && Q.sel) { Q.sel = ''; ring(true); } }).observe(cd, { attributes: true, attributeFilter: ['class'] }); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#qmarks button'); if (!b) return; watch(); if (b.dataset.q !== Q.sel) { Q.sel = b.dataset.q; Q.d = ringD(); ring(false); } }, true); }
