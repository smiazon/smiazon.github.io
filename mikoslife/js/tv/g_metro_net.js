// ============================================================================
//  Métro's network: the STM's four lines, every station in order, the four transfer stations (Berri-UQAM, Lionel-Groulx,
//  Jean-Talon, Snowdon), a schematic place for each on the worn diagram in the cab, and the route maths (the fewest hops,
//  a change of line counted as three). drawMap paints the diagram (paper, folds, stains, the lines in their colours).
// ============================================================================
export const LINES = [
  { n: 1, name: 'Verte', col: '#00a04a', st: [
    ['Angrignon', 6, 58], ['Monk', 9, 56], ['Jolicoeur', 12, 54], ['Verdun', 15, 52.5], ["De l'Église", 18, 51], ['LaSalle', 21, 49.5], ['Charlevoix', 25, 47],
    ['Lionel-Groulx', 32, 43], ['Atwater', 36, 41], ['Guy-Concordia', 40, 40], ['Peel', 44, 39.5], ['McGill', 48, 39.5], ['Place-des-Arts', 52, 40], ['Saint-Laurent', 57, 40],
    ['Berri-UQAM', 62, 40], ['Beaudry', 65, 39], ['Papineau', 68, 37.5], ['Frontenac', 71, 36], ['Préfontaine', 74, 34.5], ['Joliette', 77, 33], ['Pie-IX', 80, 31.5],
    ['Viau', 83, 30], ['Assomption', 86, 28.5], ['Cadillac', 89, 27], ['Langelier', 92, 25.5], ['Radisson', 95, 24], ['Honoré-Beaugrand', 98, 22.5]] },
  { n: 2, name: 'Orange', col: '#f08123', st: [
    ['Côte-Vertu', 10, 10], ['Du Collège', 12, 13], ['De La Savane', 14, 16], ['Namur', 16, 19], ['Plamondon', 18, 22], ['Côte-Sainte-Catherine', 20, 25], ['Snowdon', 22, 28],
    ['Villa-Maria', 24, 31.5], ['Vendôme', 26, 35], ['Place-Saint-Henri', 29, 39], ['Lionel-Groulx', 32, 43], ['Georges-Vanier', 36, 46], ["Lucien-L'Allier", 40, 47.5],
    ['Bonaventure', 44, 48.5], ['Square-Victoria–OACI', 48, 48.5], ["Place-d'Armes", 52, 48], ['Champ-de-Mars', 56, 46.5], ['Berri-UQAM', 62, 40], ['Sherbrooke', 62, 36],
    ['Mont-Royal', 61.5, 32.5], ['Laurier', 61, 29], ['Rosemont', 60.5, 25.5], ['Beaubien', 60, 22], ['Jean-Talon', 59.5, 18.5], ['Jarry', 59, 15.5], ['Crémazie', 58, 12.5],
    ['Sauvé', 57, 10], ['Henri-Bourassa', 55.5, 7.5], ['Cartier', 53, 5.5], ['De la Concorde', 50, 4], ['Montmorency', 47, 3]] },
  { n: 4, name: 'Jaune', col: '#f2c200', st: [['Berri-UQAM', 62, 40], ['Jean-Drapeau', 70, 48], ['Longueuil–Université-de-Sherbrooke', 80, 55]] },
  { n: 5, name: 'Bleue', col: '#1a7fd0', st: [
    ['Snowdon', 22, 28], ['Côte-des-Neiges', 27, 26], ['Université-de-Montréal', 31, 24.5], ['Édouard-Montpetit', 35, 23], ['Outremont', 39, 21.5], ['Acadie', 44, 20.5],
    ['Parc', 48, 20], ['De Castelnau', 53, 19.5], ['Jean-Talon', 59.5, 18.5], ['Fabre', 65, 18], ["D'Iberville", 70, 17.5], ['Saint-Michel', 75, 17]] },
];
// every station: its place on the diagram and the lines through it ([line index, position on the line])
export const ST = {};
LINES.forEach((L, li) => L.st.forEach(([nm, x, y], i) => { const s = ST[nm] || (ST[nm] = { name: nm, x, y, on: [] }); s.on.push([li, i]); }));
export const NAMES = Object.keys(ST);
export const stAt = (li, i) => LINES[li].st[i] ? LINES[li].st[i][0] : null;
export const term = (li, dir) => { const s = LINES[li].st; return s[dir > 0 ? s.length - 1 : 0][0]; };

// the cheapest way from a station to every other: a hop costs 1, a change of line 3; returns { cost, hops, changes } per name
export function routes(from) { const best = {}, Q = []; for (const [li, i] of ST[from].on) Q.push([0, 0, 0, li, i]);
  const seen = {}; while (Q.length) { Q.sort((a, b) => a[0] - b[0]); const [c, h, ch, li, i] = Q.shift(), key = li + ':' + i; if (seen[key]) continue; seen[key] = 1;
    const nm = LINES[li].st[i][0]; if (!best[nm] || best[nm].cost > c) best[nm] = { cost: c, hops: h, changes: ch };
    for (const d of [-1, 1]) if (LINES[li].st[i + d]) Q.push([c + 1, h + 1, ch, li, i + d]);
    for (const [l2, i2] of ST[nm].on) if (l2 !== li) Q.push([c + 3, h, ch + 1, l2, i2]); }
  return best; }
// a start and a way out a few minutes apart, with a change of line when there can be one
export function pickTrip(rnd = Math.random) { for (let tries = 0; tries < 200; tries++) { const a = NAMES[rnd() * NAMES.length | 0], r = routes(a);
    const ok = NAMES.filter(n => n !== a && r[n].cost >= 7 && r[n].cost <= 15 && (tries > 120 || r[n].changes >= 1)); if (ok.length) return { start: a, exit: ok[rnd() * ok.length | 0] }; }
  return { start: 'Peel', exit: 'Jean-Talon' }; }

// ---------------------------------------------------------------- the diagram, drawn once onto a canvas (w × h px for the 100 × 64 plan)
export function mapCanvas(w, h) { const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'), k = w / 100; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pg = g.createLinearGradient(0, 0, w, h); pg.addColorStop(0, '#d9d0b8'); pg.addColorStop(.5, '#cfc4a6'); pg.addColorStop(1, '#bfb291'); g.fillStyle = pg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, R = (4 + r() * 16) * k, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, r() < .5 ? 'rgba(110,80,40,.16)' : 'rgba(60,50,40,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  // the river, faint
  g.strokeStyle = 'rgba(70,110,140,.22)'; g.lineWidth = 7 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 62 * k); g.bezierCurveTo(30 * k, 60 * k, 55 * k, 56 * k, 66 * k, 46 * k); g.bezierCurveTo(74 * k, 38 * k, 88 * k, 34 * k, 100 * k, 30 * k); g.stroke();
  g.lineWidth = 4 * k; g.beginPath(); g.moveTo(30 * k, 0); g.bezierCurveTo(40 * k, 1.5 * k, 60 * k, .5 * k, 100 * k, 4 * k); g.stroke();
  for (const L of LINES) { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2.6 * k; g.lineJoin = 'round'; g.beginPath(); L.st.forEach(([, x, y], i) => i ? g.lineTo(x * k + .4 * k, y * k + .4 * k) : g.moveTo(x * k + .4 * k, y * k + .4 * k)); g.stroke();
    g.strokeStyle = L.col; g.lineWidth = 2.2 * k; g.beginPath(); L.st.forEach(([, x, y], i) => i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)); g.stroke(); }
  for (const nm of NAMES) { const S = ST[nm], big = S.on.length > 1; g.fillStyle = '#f4efe2'; g.strokeStyle = '#2a2622'; g.lineWidth = (big ? .55 : .35) * k; g.beginPath(); g.arc(S.x * k, S.y * k, (big ? 1.5 : .8) * k, 0, 6.2832); g.fill(); g.stroke(); }
  // folds and wear: two creases, a torn corner, scuffs along the edges
  for (const [x0, y0, x1, y1] of [[w / 2, 0, w / 2 + 6, h], [0, h * .52, w, h * .48]]) { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(60,40,20,.2)'; g.lineWidth = .5 * k; g.beginPath(); g.moveTo(x0 + k, y0); g.lineTo(x1 + k, y1); g.stroke(); }
  const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - .5) * 18; d[i] += v; d[i + 1] += v; d[i + 2] += v * .8; } g.putImageData(im, 0, 0);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(w, h); g.lineTo(w - 9 * k, h); g.lineTo(w - 5 * k, h - 3 * k); g.lineTo(w, h - 7 * k); g.fill(); g.globalCompositeOperation = 'source-over';
  return o; }
