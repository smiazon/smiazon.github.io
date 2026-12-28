// NIGHTLINE: what there is to do in the Old Port. The crew races on real streets, runs against the clock, paper boats, and the lanes you find by yourself.
import * as THREE from 'three';
import { G, fmt } from './g.js';
import { hillH } from './net.js';
import { writeSave } from './data.js';

/** crew races: junction to junction. Same races as always, on these streets */
export const WAYS = {
  dock: ['mcgill.commune', 'commune.alexandra', 'commune.laurent', 'commune.cartier', 'commune.berri'],
  loop: ['dame.cartier', 'dame.bonsecours', 'antoine.bonsecours', 'antoine.laurent', 'laurent.dame'],
  paper: ['paul.cartier', 'paul.laurent', 'laurent.dame', 'dame.armes', 'sulpice.paul', 'paul.xavier', 'xavier.dame', 'dame.pierre', 'pierre.paul', 'paul.mcgill'],
  tunnel: ['commune.mill', 'mill.riverside', 'riverside.moulins', 'moulins.dupuy', 'dupuy.concorde'],
  hills: ['ottawa.prince', 'william.prince', 'william.henri', 'dame.henri', 'dame.mcgill', 'mcgill.paul', 'mcgill.william', 'william.soeurs', 'wellington.soeurs', 'soeurs.commune'],
  cross: ['antoine.victoria', 'antoine.laurent', 'laurent.commune', 'commune.sulpice', 'sulpice.dame', 'dame.mcgill'],
  nightcap: ['mcgill.commune', 'mcgill.paul', 'paul.henri', 'henri.william', 'wellington.king', 'king.commune'],
  yard: ['commune.edward', 'promenade.edward', 'promenade.quaicartier', 'commune.cartier'],
  overtime: ['commune.berri', 'berri.antoine', 'antoine.gosford', 'gosford.dame', 'dame.bonsecours', 'bonsecours.commune', 'commune.cartier', 'commune.laurent'],
  ring: ['commune.berri', 'berri.antoine', 'antoine.victoria', 'jacques.victoria', 'mcgill.commune'],
  duel_juno: ['dame.vincent', 'dame.armes', 'cote.jacques', 'jacques.pierre', 'pierre.paul', 'paul.sulpice', 'sulpice.commune', 'commune.mcgill'],
  duel_duke: ['commune.duke', 'promenade.mcgill', 'promenade.pierre', 'promenade.alexandra', 'promenade.edward', 'promenade.quaicartier', 'promenade.horloge', 'commune.bonsecours', 'commune.berri'],
  duel_kit: ['paul.cartier', 'paul.bonsecours', 'bonsecours.dame', 'dame.vincent', 'vincent.paul'],
  duel_ozzy: ['wellington.prince', 'prince.commune', 'commune.king', 'king.wellington', 'wellington.mcgill', 'mcgill.dame', 'dame.henri', 'henri.william', 'william.prince', 'prince.ottawa'],
  duel_ines: ['commune.duke', 'mill.riverside', 'riverside.moulins', 'moulins.dupuy', 'dupuy.concorde', 'concorde.helene'],
  crown: ['berri.dame', 'dame.cartier', 'dame.armes', 'sulpice.commune', 'commune.mcgill', 'commune.mill', 'mill.riverside', 'riverside.moulins', 'moulins.dupuy', 'dupuy.concorde', 'concorde.helene'],
};
export const wayOf = (race) => ({ way: WAYS[race.id], closed: race.type === 'circuit' || race.id === 'ring', start: 0 });

/** alone, from one light to another, as fast as you dare. Three times to beat each */
export const RUNS = [
  { id: 'commune', par: [53, 60, 72], name: 'Along the water', way: ['commune.duke', 'commune.mcgill', 'commune.alexandra', 'commune.cartier', 'commune.berri'] },
  { id: 'paul', par: [35, 40, 48], name: 'Granite all the way', way: ['paul.berri', 'paul.cartier', 'paul.laurent', 'paul.sulpice', 'paul.xavier', 'paul.mcgill', 'paul.henri'] },
  { id: 'quays', par: [37.5, 43, 51], name: 'Out to the clock', way: ['promenade.mcgill', 'promenade.alexandra', 'promenade.edward', 'promenade.quaicartier', 'promenade.horloge'] },
  { id: 'hill', par: [49, 56, 68], name: 'Up and over', way: ['commune.sulpice', 'sulpice.dame', 'dame.laurent', 'laurent.antoine', 'antoine.gosford', 'gosford.dame', 'dame.bonsecours', 'bonsecours.commune'] },
  { id: 'span', par: [105, 118, 143], name: 'Over the river', way: ['mill.riverside', 'riverside.moulins', 'moulins.dupuy', 'dupuy.concorde', 'concorde.helene'] },
];

/** the way from a first junction to the last, as points, with its length */
export function wayPts(g, way) { const ids = [g.names[way[0]].id]; for (let k = 1; k < way.length; k++) ids.push(...g.path(ids[ids.length - 1], g.names[way[k]].id).slice(1)); const pts = ids.map((i) => [g.nodes[i].x, g.nodes[i].z]); let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { ids, pts, L }; }
/** by the kerb a little after the start of a way, nose along the road */
export function kerb(g, way, s0 = 9, off = 1.5) { const w = wayPts(g, way), a = g.nodes[w.ids[0]]; let s = s0; for (let i = 1; i < w.ids.length; i++) { const p = g.nodes[w.ids[i - 1]], q = g.nodes[w.ids[i]], e = g.edge(p.id, q.id), l = e.d; if (s > l) { s -= l; continue; } const ux = (q.x - p.x) / l, uz = (q.z - p.z) / l, o = Math.max(0, e.hw - off); return { x: p.x + ux * s - uz * o, z: p.z + uz * s + ux * o, yaw: Math.atan2(ux, uz) }; } return { x: a.x, z: a.z, yaw: 0 }; }

/** where along a lane somebody is, and how far from its middle */
export function onLane(c, x, z) { const b = c.box || (c.box = c.pts.reduce((a, [u, v]) => [Math.min(a[0], u), Math.min(a[1], v), Math.max(a[2], u), Math.max(a[3], v)], [1e9, 1e9, -1e9, -1e9])); if (x < b[0] - 6 || x > b[2] + 6 || z < b[1] - 6 || z > b[3] + 6) return null; let s = 0, best = 1e9, bs = 0; for (let i = 1; i < c.pts.length; i++) { const [ax, az] = c.pts[i - 1], [bx, bz] = c.pts[i], l = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))), d = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); if (d < best) { best = d; bs = s + l * t; } s += l; } return best < c.hw ? bs : null; }

// ---------- twenty paper boats, folded from old race posters ----------
const BOATS = [[-51, -34], [213, -397], [847, -826], [636, -430], [385, -462], [450, -590], [534, -60], [590, -545], [488, 205], [283, 255], [503, 594], [503, 1008], [1000, 520], [1065, 10], [1640, -300], [957, 1580], [600, 1600], [-380, 330], [160, -820], [100, -440]];
export class Boats {
  constructor(city) {
    this.city = city; this.at = []; const g = city.graph, o = []; for (const [x0, z0] of BOATS) { let best = null; for (let r = 0; r < 70 && !best; r += 3) for (let k = 0; k < (r ? 14 : 1); k++) { const x = x0 + Math.cos(k * 0.449 + r) * r, z = z0 + Math.sin(k * 0.449 + r) * r; if (city.gm.road(x, z) > 22 || !(city.gm.road(x, z) < 0 || city.clear(x, z, 1.6, 0.4)) || city.collideCircle(x, z, hillH(x, z) + 0.4, 1.7, o)) continue; best = [x, z]; break; } if (!best) { const q = g.nearestOnRoad(x0, z0); best = [q.x, q.z]; } this.at.push({ x: best[0], z: best[1], y: hillH(best[0], best[1]) }); }
    this.mesh = new THREE.Group(); const P = city.PR.boat, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3)); geo.setIndex(Array.from(P.idx)); geo.computeVertexNormals(); this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.7, 1.35), side: THREE.DoubleSide }); const halo = new THREE.RingGeometry(1.25, 1.38, 40).rotateX(-Math.PI / 2), hm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.4, 0.8), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    this.at.forEach((b, i) => { const m = new THREE.Group(); const boat = new THREE.Mesh(geo, this.mat), ring = new THREE.Mesh(halo, hm); boat.scale.setScalar(1.5); ring.position.y = 0.12; m.add(boat, ring); m.position.set(b.x, b.y, b.z); m.userData.i = i; this.mesh.add(m); b.m = m; b.boat = boat; }); city.group.add(this.mesh);
  }
  get found() { const s = G.save.boats || {}; return this.at.reduce((n, _, i) => n + (s[i] ? 1 : 0), 0); }
  tick(t, P, take) { const s = G.save.boats || (G.save.boats = {}); this.at.forEach((b, i) => { const d = (P.x - b.x) ** 2 + (P.z - b.z) ** 2; b.m.visible = !s[i] && d < 240 * 240; if (!b.m.visible) return; b.boat.position.y = 0.75 + Math.sin(t * 1.7 + i) * 0.12; b.boat.rotation.set(Math.sin(t * 1.3 + i) * 0.13, t * 0.5 + i, 0); if (d < 3.4 * 3.4) { s[i] = 1; b.m.visible = false; take(this.found, this.at.length); } }); }
}

// ---------- runs against the clock ----------
export class Runs {
  constructor(city) { this.city = city; const g = city.graph; this.list = RUNS.map((r) => { const w = wayPts(g, r.way), k = kerb(g, r.way, 6, 99), end = w.pts[w.pts.length - 1]; return { ...r, ...w, x: k.x, z: k.z, yaw: k.yaw, ex: end[0], ez: end[1] }; }); this.on = null; }
  best(r) { return (G.save.runs || {})[r.id]; }
  /** gold, silver, bronze: 0 1 2, or 3 for none */
  /** where the road ends on the island: the circuit is next door */
  get gate() { if (this._gate) return this._gate; const g = this.city.graph, n = g.names['concorde.helene'], a = g.nodes[n.id], o = g.nodes[g.adj[n.id].map((q) => q).sort((p, q) => q.e.d - p.e.d)[0].to], l = Math.hypot(a.x - o.x, a.z - o.z); return (this._gate = { x: a.x - (a.x - o.x) / l * 14, z: a.z - (a.z - o.z) / l * 14 }); }
  medal(r, t = this.best(r)) { return t === undefined ? 3 : r.par.findIndex((p) => t <= p) < 0 ? 3 : r.par.findIndex((p) => t <= p); }
  near(P) { for (const r of this.list) if (Math.hypot(P.x - r.x, P.z - r.z) < 9) return r; return null; }
  begin(r) { this.on = { r, t: 0, wait: true, far: 0 }; G.audio.play('ok'); G.hud.banner(r.name, this.best(r) ? 'Your best, ' + fmt(this.best(r)) : 'To beat, ' + fmt(r.par[2]), 2.2); }
  stop(why) { if (this.on && why) { G.hud.pop(why, '#fff'); G.audio.play('back'); } this.on = null; }
  tick(dt, s) {
    const o = this.on; if (!o) return; const P = s.player, r = o.r; if (o.wait) { if (Math.hypot(P.pos.x - r.x, P.pos.z - r.z) > 11 || P.speed > 9) { o.wait = false; G.audio.play('go'); } else return; } o.t += dt; const d = Math.hypot(P.pos.x - r.ex, P.pos.z - r.ez); if (d < 13) { const S = G.save.runs || (G.save.runs = {}), was = S[r.id], m = this.medal(r, o.t), m0 = this.medal(r); if (!was || o.t < was) S[r.id] = +o.t.toFixed(2); writeSave(G.save); G.hud.banner(fmt(o.t), !was || o.t < was ? (m < m0 ? ['Gold', 'Silver', 'Bronze'][m] : was ? (was - o.t).toFixed(2) + ' s quicker' : 'First time down') : (o.t - was).toFixed(2) + ' s off your best', 3.4); G.audio.play(m < 3 ? 'lap' : 'checkpoint'); if (m < m0) s.earn((m0 - m) * 60); this.on = null; return; }
    if (o.t > r.par[2] * 2.6) this.stop('Run over');
  }
}
