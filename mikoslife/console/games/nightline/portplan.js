// NIGHTLINE: the Old Port and Old Montréal as numbers you can ask: how high, how far to the water, whose quarter, which road.
// The street plan is the real one (see portdata.js), widened a little where a car needs it. Nothing is drawn here.
import { PORT } from './portdata.js';
import { Net, Z, STYLE } from './net.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const SEA = -2.6, SK = 2.5;
const KIND = ['road', 'stone', 'side', 'lane', 'quay', 'fast', 'bridge'];
export const poly = (a, k = 0) => { const o = []; for (let i = k; i < a.length; i += 2) o.push([a[i] / 10, a[i + 1] / 10]); return o; };
export const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

/** short names for the streets, so a place can be written as 'paul.laurent' */
const SHORT = { 'Rue de la Commune': 'commune', 'Rue Saint-Paul': 'paul', 'Rue Notre-Dame': 'dame', 'Rue Saint-Jacques': 'jacques', 'Rue Saint-Antoine': 'antoine', 'Boulevard Saint-Laurent': 'laurent', 'Rue McGill': 'mcgill', 'Rue Berri': 'berri', 'Rue Gosford': 'gosford', 'Rue Bonsecours': 'bonsecours', 'Place Jacques-Cartier': 'cartier', "Côte de la Place-d'Armes": 'cote', "Place d'Armes": 'armes', 'Rue Saint-Sulpice': 'sulpice', 'Rue Saint-François-Xavier': 'xavier', 'Rue Saint-Pierre': 'pierre', 'Rue De Callière': 'calliere', "Place D'Youville": 'youville', 'Place Royale': 'royale', 'Rue William': 'william', 'Rue Wellington': 'wellington', 'Rue Prince': 'prince', 'Rue Queen': 'queen', 'Rue Duke': 'duke', 'Rue King': 'king', 'Rue Ottawa': 'ottawa', 'Rue Brennan': 'brennan', 'Rue Mill': 'mill', 'Rue Riverside': 'riverside', 'Chemin des Moulins': 'moulins', 'Avenue Pierre-Dupuy': 'dupuy', 'Pont de la Concorde': 'concorde', 'Île Sainte-Hélène': 'helene', 'Promenade du Vieux-Port': 'promenade', 'Quai Alexandra': 'alexandra', 'Quai King-Edward': 'edward', 'Quai Jacques-Cartier': 'quaicartier', "Quai de l'Horloge": 'horloge', 'Rue Saint-Vincent': 'vincent', 'Rue Saint-Gabriel': 'gabriel', 'Rue Saint-Claude': 'claude', 'Rue du Champ-de-Mars': 'mars', 'Rue Saint-Jean': 'jean', 'Rue Saint-Nicolas': 'nicolas', "Rue de l'Hôpital": 'hopital', 'Rue Le Moyne': 'lemoyne', 'Rue Sainte-Hélène': 'ste', 'Rue Saint-Maurice': 'maurice', 'Rue Saint-Henri': 'henri', 'Rue du Square-Victoria': 'victoria', 'Rue des Soeurs-Grises': 'soeurs', 'Rue Le Royer': 'royer', 'Rue Saint-Denis': 'denis', 'Ruelle des Fortifications': 'fort' };

/** the roads, as the same kind of net the big city has */
export class PortNet extends Net {
  _old() {}
  _new() {
    const N = PORT.nodes, E = PORT.edges, S = { road: STYLE.plain, stone: STYLE.sett, side: STYLE.plain, lane: STYLE.sett, quay: STYLE.plain, fast: STYLE.plain, bridge: STYLE.plain }; this.streets = PORT.names; this.high = null; this.scramble = { x: 1e6, z: 1e6 };
    for (let i = 0; i < N.length; i += 3) this.add(N[i] / 10, N[i + 1] / 10, N[i + 2] ? { bend: true, j: 0 } : { j: 0 });
    for (let i = 0; i < E.length; i += 5) { const k = KIND[E[i + 3]], a = this.nodes[E[i]], b = this.nodes[E[i + 1]], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; this.link(a, b, { hw: E[i + 4] / 10, st: S[k], q: P.zoneAt(mx, mz), kind: k, name: E[i + 2], lamp: k === 'lane' ? 0 : 1, wild: k === 'bridge' || k === 'fast' ? 1 : 0, lane: k === 'lane' ? 1 : 0, hwy: false }); }
    // junctions by the two streets that meet there
    const at = {}; for (const n of this.nodes) { const L = [...new Set(this.adj[n.id].map((a) => SHORT[this.streets[a.e.name]]).filter(Boolean))]; for (const a of L) for (const b of L) if (a !== b) { const k = a + '.' + b, o = at[k]; if (!o || this.adj[n.id].length > this.adj[o.id].length) at[k] = n; } }
    Object.assign(this.names, at);
    // no painted crossing where two roads leave at a sharp angle
    for (const n of this.nodes) { const L = this.adj[n.id].map((a) => { const o = this.nodes[a.to]; return { e: a.e, w: Math.atan2(o.z - n.z, o.x - n.x) }; }).sort((a, b) => a.w - b.w); if (L.length > 2) L.forEach((a, i) => { const b = L[(i + 1) % L.length]; let g = b.w - a.w; if (g <= 0) g += Math.PI * 2; if (g < 1.25) a.e.nocw = b.e.nocw = true; }); }
    // lights where two real streets cross
    const big = (e) => e.kind === 'road' || e.kind === 'fast'; let c = 0; for (const n of this.nodes) { const L = this.adj[n.id]; if (L.length < 3 || !L.some((a) => a.e.name !== L[0].e.name) || L.filter((a) => big(a.e)).length < 2) continue; if (this.nodes.some((o) => o.light && Math.hypot(o.x - n.x, o.z - n.z) < 62)) continue; n.light = true; n.ph = (c++ % 4) * 2.5; }
  }
  /** the street somebody is on, or nothing */
  street(x, z) { const q = this.nearestOnRoad(x, z); return q.far < q.e.hw + 5 ? this.streets[q.e.name] : ''; }
}

const M = PORT.map, W = Math.round(M.w / SK), H = Math.round(M.h / SK);
/** everything net.js asks its plan */
export const P = {
  map: { ...M }, ready: false,
  init() { const it = this.work(); while (!it.next().done); },
  /** the same in small pieces, so a menu can stay alive meanwhile */
  *work() {
    if (this.ready) return; this.ready = true;
    // ---- the hill Old Montréal stands on: decoded, then smoothed so a car never feels the steps ----
    const q = PORT.hill, s = atob(q.d), n = q.w * q.h; let h = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = s.charCodeAt(i) / 12;
    for (let k = 0; k < 2; k++) { const o = new Float32Array(n); for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) { let a = 0, w = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const x = clamp(i + u, 0, q.w - 1), y = clamp(j + v, 0, q.h - 1), g = (u ? 1 : 2) * (v ? 1 : 2); a += h[y * q.w + x] * g; w += g; } o[j * q.w + i] = a / w; } h = o; }
    this.hill = h; this.hw = q.w; this.hh = q.h; this.hs = q.s; yield; let n0 = 0;
    // ---- water: filled in once, then the true distance to every edge ----
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), fill = (a, col) => { x.fillStyle = col; x.beginPath(); a.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo']((u - M.x) / SK, (v - M.z) / SK)); x.closePath(); x.fill(); };
    this.water = PORT.water.map((a) => poly(a)); this.quays = PORT.quays.map((a) => poly(a)); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); for (const a of this.water) fill(a, '#000'); for (const a of this.quays) fill(a, '#fff');
    const px = x.getImageData(0, 0, W, H).data, land = new Uint8Array(W * H); for (let i = 0; i < land.length; i++) land[i] = px[i * 4] > 127 ? 1 : 0;
    const D = (this.sd = new Float32Array(W * H).fill(30)), isLand = (a, b) => { const i = Math.floor((a - M.x) / SK), j = Math.floor((b - M.z) / SK); return i < 0 || j < 0 || i >= W || j >= H ? -1 : land[j * W + i]; }; this.edge = [];
    for (const A of [...this.water, ...this.quays]) for (let i = 0; i < A.length; i++) {
      const a = A[i], b = A[(i + 1) % A.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) continue; const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, k = Math.max(1, Math.round(l / 7));
      for (let u = 0; u < k; u++) { const s0 = l * u / k, s1 = l * (u + 1) / k, mx = a[0] + tx * (s0 + s1) / 2, mz = a[1] + tz * (s0 + s1) / 2, L = isLand(mx - tz * 2.6, mz + tx * 2.6), R = isLand(mx + tz * 2.6, mz - tx * 2.6); if (L < 0 || R < 0 || L === R) continue; const g = L ? 1 : -1, e = { x0: a[0] + tx * s0, z0: a[1] + tz * s0, x1: a[0] + tx * s1, z1: a[1] + tz * s1, nx: -tz * g, nz: tx * g }; this.edge.push(e); this._stamp(e); if (++n0 % 40 === 0) yield; } // n points inland
    }
    for (let i = 0; i < D.length; i++) if (!land[i]) D[i] = -D[i];
    // ---- the lines that divide the quarters: la Commune along the water, McGill across ----
    const E = PORT.edges, N = PORT.nodes, line = (nm, ax) => { const id = PORT.names.indexOf(nm), o = []; for (let i = 0; i < E.length; i += 5) if (E[i + 2] === id) for (const k of [E[i], E[i + 1]]) o.push([N[k * 3] / 10, N[k * 3 + 1] / 10]); o.sort((a, b) => a[ax] - b[ax]); return o; };
    this.commune = line('Rue de la Commune', 1); this.mcgill = line('Rue McGill', 0);
  },
  _stamp(e) { const m = 30, D = this.sd, dx = e.x1 - e.x0, dz = e.z1 - e.z0, L = dx * dx + dz * dz || 1; for (let j = Math.max(0, Math.floor((Math.min(e.z0, e.z1) - m - M.z) / SK)); j <= Math.min(H - 1, (Math.max(e.z0, e.z1) + m - M.z) / SK); j++) for (let i = Math.max(0, Math.floor((Math.min(e.x0, e.x1) - m - M.x) / SK)); i <= Math.min(W - 1, (Math.max(e.x0, e.x1) + m - M.x) / SK); i++) { const x = M.x + (i + 0.5) * SK - e.x0, z = M.z + (j + 0.5) * SK - e.z0, t = clamp((x * dx + z * dz) / L, 0, 1), d = Math.hypot(x - dx * t, z - dz * t), k = j * W + i; if (d < D[k]) D[k] = d; } },
  /** metres to the water's edge, negative in the water, never more than 30 either way */
  shore(x, z) { const u = clamp((x - M.x) / SK - 0.5, 0, W - 1.001), v = clamp((z - M.z) / SK - 0.5, 0, H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i, D = this.sd; return (D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + W] * (1 - a) + D[k + W + 1] * a) * b; },
  hillH(x, z) {
    const u = clamp((x - M.x) / this.hs, 1, this.hw - 2), v = clamp((z - M.z) / this.hs, 1, this.hh - 2), i = Math.floor(u + 0.5), j = Math.floor(v + 0.5), a = u - i, b = v - j, w0 = 0.5 * (0.5 - a) * (0.5 - a), w1 = 0.75 - a * a, w2 = 0.5 * (0.5 + a) * (0.5 + a), h = this.hill, W0 = this.hw, i0 = Math.min(i, W0 - 2);
    const row = (r) => { const k = Math.min(r, this.hh - 1) * W0 + i0; return h[k - 1] * w0 + h[k] * w1 + h[k + 1] * w2; }; let y = row(j - 1) * 0.5 * (0.5 - b) * (0.5 - b) + row(j) * (0.75 - b * b) + row(j + 1) * 0.5 * (0.5 + b) * (0.5 + b);
    const B = this.span; if (B && x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) for (const s of B.seg) { const px = x - s.x, pz = z - s.z, t = clamp(px * s.dx + pz * s.dz, 0, s.l), d = Math.hypot(px - s.dx * t, pz - s.dz * t); if (d > s.hw + 9) continue; const e = Math.min(s.s0 + t, B.L - s.s0 - t), k = 8 * smooth(0, 210, e) * smooth(s.hw + 9, s.hw + 2.5, d); if (k > 0) { y = Math.max(y, y + k); break; } }
    return y;
  },
  at(l, v, ax) { let a = l[0], b = l[l.length - 1]; if (v <= a[ax]) return a[1 - ax]; if (v >= b[ax]) return b[1 - ax]; for (let i = 1; i < l.length; i++) if (l[i][ax] >= v) { a = l[i - 1]; b = l[i]; const d = b[ax] - a[ax]; return d < 0.01 ? b[1 - ax] : a[1 - ax] + (b[1 - ax] - a[1 - ax]) * (v - a[ax]) / d; } return b[1 - ax]; },
  zoneAt(x, z) { if (x > 1500 || (z > 1130 && x > 560) || x > 1130) return Z.park; if (z < 1150 && x > this.at(this.commune, z, 1) + 5) return Z.jin; if (z > this.at(this.mcgill, x, 0)) return Z.iron; return Z.belle; },
  groundZone(x, z) { const G = this.gc; if (G) { const k = G.get(Math.floor(x / 40) * 1000 + Math.floor(z / 40)); if (k) for (const g of k) if (inside(g.p, x, z)) return g.k === 1 ? Z.park : Z.belle; } return this.zoneAt(x, z); },
  greens() { this.gc = new Map(); this.green = PORT.greens.map((g) => ({ k: g[0], p: poly(g, 1) })); for (const g of this.green) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of g.p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } g.box = [a, c, b, d]; for (let i = Math.floor(a / 40); i <= Math.floor(b / 40); i++) for (let j = Math.floor(c / 40); j <= Math.floor(d / 40); j++) { const k = i * 1000 + j; (this.gc.get(k) || this.gc.set(k, []).get(k)).push(g); } } },
  /** the long bridge climbs a little over the river */
  bridge(net) {
    const L = net.E.filter((e) => e.kind === 'bridge'); if (!L.length) return; const deg = {}; for (const e of L) for (const n of [e.a, e.b]) deg[n] = (deg[n] || 0) + 1; let at = +Object.keys(deg).filter((n) => deg[n] === 1).sort((a, b) => net.nodes[a].x - net.nodes[b].x)[0], s = 0; const seg = [], left = new Set(L);
    for (;;) { const e = [...left].find((q) => q.a === at || q.b === at); if (!e) break; left.delete(e); const o = e.a === at ? e.b : e.a, A = net.nodes[at], C = net.nodes[o]; seg.push({ x: A.x, z: A.z, dx: (C.x - A.x) / e.d, dz: (C.z - A.z) / e.d, l: e.d, hw: e.hw, s0: s }); s += e.d; at = o; }
    const xs = seg.flatMap((q) => [q.x, q.x + q.dx * q.l]), zs = seg.flatMap((q) => [q.z, q.z + q.dz * q.l]); this.span = { seg, L: s, x0: Math.min(...xs) - 20, x1: Math.max(...xs) + 20, z0: Math.min(...zs) - 20, z1: Math.max(...zs) + 20 };
  },
  /** where the named places are, once the roads are known */
  spots(net) { for (const s of SPOTS) if (s.at) { const n = net.names[s.at] || net.names[s.at.split('.').reverse().join('.')]; if (n) { s.x = n.x; s.z = n.z; } } },
  /** two pictures in one: how far to the water, how far to the edge of a lawn */
  *shoreTex() {
    const d = new Uint8Array(W * H * 2), g = new Float32Array(W * H).fill(8); for (let i = 0; i < W * H; i++) d[i * 2] = clamp(Math.round((this.sd[i] / 60 + 0.5) * 255), 0, 255);
    let c0 = 0; for (const G of this.green) { if (G.k !== 1) continue; if (++c0 % 12 === 0) yield; const p = G.p, [a, b, c, e] = G.box; for (let j = Math.max(0, Math.floor((b - 9 - M.z) / SK)); j <= Math.min(H - 1, (e + 9 - M.z) / SK); j++) for (let i = Math.max(0, Math.floor((a - 9 - M.x) / SK)); i <= Math.min(W - 1, (c + 9 - M.x) / SK); i++) { const x = M.x + (i + 0.5) * SK, z = M.z + (j + 0.5) * SK; let q = 9; for (let k = 0, l = p.length - 1; k < p.length; l = k++) { const dx = p[k][0] - p[l][0], dz = p[k][1] - p[l][1], t = clamp(((x - p[l][0]) * dx + (z - p[l][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), o = Math.hypot(x - p[l][0] - dx * t, z - p[l][1] - dz * t); if (o < q) q = o; } if (inside(p, x, z)) q = -q; const n = j * W + i; if (q < g[n]) g[n] = q; } }
    for (let i = 0; i < W * H; i++) d[i * 2 + 1] = clamp(Math.round((g[i] / 16 + 0.5) * 255), 0, 255); return { d, w: W, h: H };
  },
};

/** places with a name, for the map, the news and the dev mode */
export const SPOTS = [
  { name: "Place d'Armes", x: -51, z: -22, r: 55 }, { name: 'Place Jacques-Cartier', x: 290, z: -330, r: 80, at: 'cartier.commune' }, { name: 'Marché Bonsecours', x: 385, z: -455, r: 60 }, { name: "Tour de l'Horloge", x: 847, z: -850, r: 90 }, { name: 'La Grande Roue', x: 621, z: -443, r: 90 },
  { name: 'Silo No 5', x: 500, z: 720, r: 130 }, { name: 'Champ de Mars', x: 100, z: -440, r: 70 }, { name: 'Place Royale', x: 0, z: 0, r: 40, at: 'royale.commune' }, { name: 'Habitat', x: 1017, z: 560, r: 110 }, { name: 'Pont de la Concorde', x: 0, z: 0, r: 0, at: 'concorde.dupuy' }, { name: 'Île Sainte-Hélène', x: 0, z: 0, r: 0, at: 'concorde.helene' },
];
const AREA = { [Z.belle]: 'Vieux-Montréal', [Z.jin]: 'Vieux-Port', [Z.iron]: 'Faubourg des Récollets', [Z.park]: 'Cité-du-Havre' };
export function portRegion(x, z) { for (const s of SPOTS) if (s.r && !s.at && Math.hypot(x - s.x, z - s.z) < s.r) return s.name; if (x > 1500) return 'Île Sainte-Hélène'; if (x > 860 && z > 60) return 'Cité-du-Havre'; return P.shore(x, z) < -1 && P.zoneAt(x, z) !== Z.park ? 'Vieux-Port' : AREA[P.zoneAt(x, z)]; }
/** whose streets */
export function portTurf(x, z) { const q = P.zoneAt(x, z); return q === Z.jin ? 'harbor' : q === Z.park ? 'express' : q === Z.iron ? 'heights' : z < -190 ? 'neon' : 'mid'; }
