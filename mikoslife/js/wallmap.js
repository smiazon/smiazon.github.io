// ============================================================================
//  The map on the wall at home: a paper map of Miko's Montréal pinned to a cork board in the bedroom behind the couch (by the walk-in bath), kept up by hand — pencil
//  streets, the river in watercolour, a heart for home, red pins and a red string through every place found (in the order they were
//  found), and a yellow sticky note with the rumour for every place still out there, pencil-circled roughly where it should be.
//  X at the board opens it full screen; hover a pin or a note to read it. It redraws itself whenever Miko comes home with news.
// ============================================================================
import { THREE, S, addLight, TERR, noFilt } from './core.js';
import { maskAt, M, ROADS, APT } from './world.js';
import { PLACES, foundIds, exploreProgress } from './explore.js';
import { tipInto, learn } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */

const ZB = [-950, 1380], XB = [-520, 950], CW = 1800, CH = 1200;/* the map lies on its side: the long way round the city runs across the board */
const SC = Math.min(1680 / (ZB[1] - ZB[0]), 1000 / (XB[1] - XB[0])), OX = 60 + (1680 - (ZB[1] - ZB[0]) * SC) / 2, OY = 150 + (1000 - (XB[1] - XB[0]) * SC) / 2;
const MX = z => OX + (ZB[1] - z) * SC, MY = x => OY + (x - XB[0]) * SC;/* (west on the left, the river along the bottom: the way a Montrealer pictures it) */
const HAND = '"Bradley Hand","Noteworthy","Marker Felt","Comic Sans MS",cursive';
const W = { cv: null, g: null, tex: null, base: null, pins: [], lastN: -1, open: false, ov: null, tip: null, hinted: false, inT: 0 };
const rng = seed => { let t = seed; return () => (t = (t * 16807) % 2147483647) / 2147483647; };

// ---------------------------------------------------------------- the paper itself, drawn once (2026-12-27, the owner: "make the map in the apartment more friendly and less
//  cluttered with visual information, make it easier and look diy handdrawn"): thick paper, the river in blue crayon, the parks scribbled green, only the streets anybody would
//  name, in fat marker. No little streets, no folds, no coffee.
const MAIN = new Set(['Rue Saint-Paul', 'Rue Notre-Dame', 'Rue de la Commune', 'Rue Saint-Jacques', 'Rue McGill', 'Rue Wellington', 'Boulevard Saint-Laurent', 'Rue Berri', 'Rue Peel', 'Place Jacques-Cartier', 'Rue Saint-Antoine', 'Boulevard Robert-Bourassa', 'Rue William']), mainOf = n => MAIN.has((n || '').replace(/ (Est|Ouest)$/, ''));
const INKC = '#3d3530';
function sheetOf(code, blur, cut) { const st = 8, c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'); g.fillStyle = '#000'; for (let x = XB[0]; x < XB[1]; x += st) for (let z = ZB[0]; z < ZB[1]; z += st) if (maskAt(x, z) === code) g.fillRect(MX(z) - st * SC - 1, MY(x) - 1, st * SC + 2, st * SC + 2);
  const o = document.createElement('canvas'); o.width = CW; o.height = CH; const q = o.getContext('2d'); q.filter = `blur(${blur}px)`; q.drawImage(c, 0, 0); q.filter = 'none'; const d = q.getImageData(0, 0, CW, CH), a = d.data; for (let k = 3; k < a.length; k += 4) a[k] = Math.max(0, Math.min(255, (a[k] - cut) * 9)); q.putImageData(d, 0, 0); return o; }
/* a shape coloured in by hand: a wash, then strokes one way, a line round it */
function crayon(b, sh, wash, stroke, line, r, gap, ang) { const o = document.createElement('canvas'); o.width = CW; o.height = CH; const q = o.getContext('2d'); q.fillStyle = wash; q.fillRect(0, 0, CW, CH); q.save(); q.translate(CW / 2, CH / 2); q.rotate(ang); q.strokeStyle = stroke; q.lineCap = 'round'; for (let y = -1200; y < 1200; y += gap) { q.globalAlpha = 0.35 + r() * 0.4; q.lineWidth = gap * (0.55 + r() * 0.5); q.beginPath(); q.moveTo(-1200, y + r() * 8); for (let x = -1200; x < 1200; x += 60) q.lineTo(x, y + r() * 7 - 3); q.stroke(); } q.restore(); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(sh, 0, 0);
  const l = document.createElement('canvas'); l.width = CW; l.height = CH; const w = l.getContext('2d'); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; w.drawImage(sh, Math.cos(a) * 3.4, Math.sin(a) * 3.4); } w.globalCompositeOperation = 'source-in'; w.fillStyle = line; w.fillRect(0, 0, CW, CH); w.globalCompositeOperation = 'destination-out'; w.drawImage(sh, 0, 0); b.drawImage(o, 0, 0); b.drawImage(l, 0, 0); }
function drawBase() {
  const base = W.base = document.createElement('canvas'); base.width = CW; base.height = CH; const b = base.getContext('2d'), r = rng(1234);
  b.fillStyle = '#f6efdd'; b.fillRect(0, 0, CW, CH); for (let i = 0; i < 900; i++) { b.fillStyle = `rgba(150,120,80,${0.02 + r() * 0.03})`; b.fillRect(r() * CW, r() * CH, 2 + r() * 9, 1 + r() * 2); }/* (the paper's grain) */
  crayon(b, sheetOf(M.PARK, 9, 118), '#cfe0b0', '#a9c784', 'rgba(110,140,80,.55)', r, 13, -0.7); crayon(b, sheetOf(M.WATER, 6, 128), '#b7dbe8', '#8cc3da', '#4f8fae', r, 17, 0.06);
  /* the streets by name: a fat pale marker over a brown one, its hand a little unsteady */
  b.lineCap = b.lineJoin = 'round'; const L = ROADS.filter(rd => rd.seg && mainOf(rd.name)); for (const pass of [0, 1]) { b.strokeStyle = pass ? '#fffaf0' : '#8a7560'; b.lineWidth = pass ? 8 : 14; for (const rd of L) { b.beginPath(); for (const sg of rd.seg) { const j = v => Math.sin(v * 0.06) * 1.8; b.moveTo(MX(sg.az) + j(sg.az), MY(sg.ax) + j(sg.ax)); b.lineTo(MX(sg.bz) + j(sg.bz), MY(sg.bx) + j(sg.bx)); } b.stroke(); } }
  /* waves, a sail, a gull or two on the water */
  b.strokeStyle = '#4f8fae'; b.lineWidth = 4; const wet = (x, y) => { const z = ZB[1] - (x - OX) / SC, q = (y - OY) / SC + XB[0]; return maskAt(q, z) === M.WATER; }; let nW = 0; for (let k = 0; k < 400 && nW < 9; k++) { const x = 120 + r() * (CW - 240), y = CH * 0.6 + r() * (CH * 0.36); if (![-50, 0, 50].every(d => wet(x + d, y) && wet(x + d, y - 24) && wet(x + d, y + 24))) continue; nW++; b.beginPath(); b.moveTo(x - 30, y); b.quadraticCurveTo(x - 20, y - 12, x - 10, y); b.quadraticCurveTo(x, y + 10, x + 10, y); b.quadraticCurveTo(x + 20, y - 12, x + 30, y); b.stroke(); }
  /* which way is up */
  b.save(); b.translate(CW - 96, 120); b.strokeStyle = b.fillStyle = INKC; b.lineWidth = 5; b.beginPath(); b.arc(0, 0, 40, 0.2, 6.4); b.stroke(); b.fillStyle = '#d8573f'; b.beginPath(); b.moveTo(-26, -4); b.lineTo(12, -12); b.lineTo(12, 10); b.closePath(); b.fill(); b.restore();
}
const wrap = (g, txt, maxW) => { const words = txt.split(' '), out = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
function tape(g, x, y, a, w = 110) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(246,222,140,0.82)'; g.fillRect(-w / 2, -16, w, 32); g.restore(); }

/* a small drawing for each place, in marker: about 60 across, round 0, 0 */
const DOO = {
  fiveroses(g) { g.fillStyle = '#d8573f'; g.font = `bold 30px ${HAND}`; g.textAlign = 'center'; g.fillText('FARINE', 0, -4); g.beginPath(); for (const x of [-34, -12, 12, 34]) { g.moveTo(x, 4); g.lineTo(x, 26); } g.moveTo(-46, 27); g.lineTo(46, 27); g.stroke(); },
  source(g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-14, 28); g.bezierCurveTo(-34, 4, -26, -32, 4, -30); g.bezierCurveTo(28, -28, 24, -6, 22, 0); g.lineTo(28, 10); g.lineTo(20, 12); g.bezierCurveTo(20, 24, 10, 24, 4, 28); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INKC; g.font = `15px ${HAND}`; g.textAlign = 'center'; g.fillText('a b', 0, -8); g.fillText('c d e', 1, 8); },
  gallery(g) { g.fillStyle = '#f2c14e'; g.fillRect(-28, -22, 56, 44); g.strokeRect(-28, -22, 56, 44); g.fillStyle = '#7fb3c8'; g.fillRect(-19, -13, 38, 26); g.fillStyle = '#6a9a5a'; g.beginPath(); g.moveTo(-19, 13); g.lineTo(-4, -4); g.lineTo(6, 6); g.lineTo(12, 0); g.lineTo(19, 13); g.fill(); },
  secret(g) { g.fillStyle = '#d9d0c0'; for (const x of [-26, -9, 8]) { g.beginPath(); g.rect(x, -18, 17, 44); g.fill(); g.stroke(); } g.beginPath(); g.rect(-20, -32, 38, 14); g.fill(); g.stroke(); },
  bonjour(g) { g.fillStyle = '#f08a6a'; g.beginPath(); g.ellipse(0, -6, 42, 24, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-16, 14); g.lineTo(-24, 32); g.lineTo(2, 17); g.fill(); g.fillStyle = '#fff'; g.font = `bold 21px ${HAND}`; g.textAlign = 'center'; g.fillText('bonjour', 0, 1); },
  gibbys(g) { g.lineWidth = 5; g.beginPath(); g.moveTo(-14, 28); g.lineTo(-14, -2); g.moveTo(-24, -28); g.lineTo(-24, -10); g.quadraticCurveTo(-14, 4, -4, -10); g.lineTo(-4, -28); g.moveTo(-14, -28); g.lineTo(-14, -4); g.moveTo(16, 28); g.lineTo(16, -28); g.quadraticCurveTo(32, -12, 17, 4); g.stroke(); },
  flyjin(g) { g.fillStyle = '#d8573f'; g.beginPath(); g.ellipse(0, 0, 22, 26, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -26); g.lineTo(0, -36); g.moveTo(0, 26); g.lineTo(0, 37); g.moveTo(-20, -9); g.quadraticCurveTo(0, -4, 20, -9); g.moveTo(-20, 9); g.quadraticCurveTo(0, 14, 20, 9); g.stroke(); },
  metro(g) { g.strokeStyle = '#4f8a5a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-24, 28); g.bezierCurveTo(-26, 0, -34, -20, -12, -26); g.moveTo(24, 28); g.bezierCurveTo(26, 0, 34, -20, 12, -26); g.stroke(); g.fillStyle = '#f0a03c'; for (const x of [-12, 12]) { g.beginPath(); g.ellipse(x, -24, 7, 10, 0, 0, 7); g.fill(); } },
  armes(g) { g.fillStyle = '#c8bca8'; g.fillRect(-20, 6, 40, 22); g.strokeRect(-20, 6, 40, 22); g.fillStyle = '#6a8a7a'; g.beginPath(); g.arc(0, -22, 7, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-9, 5); g.lineTo(-5, -14); g.lineTo(6, -14); g.lineTo(9, 5); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(6, -10); g.lineTo(22, -26); g.stroke(); },
  notredame(g) { g.fillStyle = '#e6dcc6'; for (const x of [-30, 12]) { g.beginPath(); g.rect(x, -34, 18, 62); g.fill(); g.stroke(); } g.beginPath(); g.rect(-12, -8, 24, 36); g.fill(); g.stroke(); g.fillStyle = INKC; g.beginPath(); g.moveTo(-6, 28); g.lineTo(-6, 14); g.quadraticCurveTo(0, 4, 6, 14); g.lineTo(6, 28); g.fill(); },
  roue(g) { g.strokeStyle = '#5a7ac0'; g.lineWidth = 5; g.beginPath(); g.arc(0, -4, 28, 0, 7); g.stroke(); g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * 0.785; g.moveTo(Math.cos(a) * 28, -4 + Math.sin(a) * 28); g.lineTo(-Math.cos(a) * 28, -4 - Math.sin(a) * 28); } g.moveTo(0, -4); g.lineTo(-16, 34); g.moveTo(0, -4); g.lineTo(16, 34); g.stroke(); g.fillStyle = '#f2c14e'; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(Math.cos(k * 0.785) * 28, -4 + Math.sin(k * 0.785) * 28, 5, 0, 7); g.fill(); } },
  horloge(g) { g.fillStyle = '#f4ead4'; g.beginPath(); g.rect(-13, -22, 26, 52); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-17, -22); g.lineTo(0, -40); g.lineTo(17, -22); g.closePath(); g.fillStyle = '#d8573f'; g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -8, 9, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -14); g.lineTo(0, -8); g.lineTo(4, -6); g.stroke(); },
  brewskey(g) { g.fillStyle = '#f2b23a'; g.beginPath(); g.rect(-18, -14, 32, 40); g.fill(); g.stroke(); g.beginPath(); g.arc(17, 6, 11, -1.4, 1.4); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-2, -17, 20, 9, 0, 0, 7); g.fill(); g.stroke(); },
  pjc(g) { g.strokeStyle = '#5f8a4e'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -8); g.moveTo(0, 16); g.quadraticCurveTo(14, 12, 16, 2); g.stroke(); g.fillStyle = '#e887a0'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(Math.cos(k * 1.047) * 13, -18 + Math.sin(k * 1.047) * 13, 9, 0, 7); g.fill(); } g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(0, -18, 7, 0, 7); g.fill(); },
  champ(g) { g.fillStyle = '#a9c784'; g.beginPath(); g.ellipse(0, 14, 40, 14, 0, 0, 7); g.fill(); g.fillStyle = '#d9d0c0'; for (const [x, y] of [[-26, 2], [-8, 2], [10, 2], [-17, -10], [1, -10]]) { g.beginPath(); g.rect(x, y, 17, 11); g.fill(); g.stroke(); } },
};
const doodle = (g, id, x, y, k = 1, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.strokeStyle = INKC; g.lineWidth = 3.5; g.lineCap = g.lineJoin = 'round'; (DOO[id] || (q => { q.fillStyle = '#d8573f'; q.beginPath(); q.arc(0, 0, 12, 0, 7); q.fill(); }))(g); g.restore(); };
/* where each one sits on the paper: its true place, eased apart where two would touch */
let SEATS = null; function seats(hx, hy) { if (SEATS) return SEATS; const L = PLACES.map(p => ({ id: p.id, x: MX(p.hz ?? p.z), y: MY(p.hx ?? p.x) })); for (const q of L) { q.x0 = q.x; q.y0 = q.y; } const H = { x: hx, y: hy, fix: 1 }, A = [...L, H]; for (let n = 0; n < 240; n++) { for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j], dx = (b.x - a.x) || 0.1, dy = (b.y - a.y) || 0.1, ex = dx / 134, ey = dy / 112, d = Math.hypot(ex, ey); if (d >= 1) continue; const f = (1 - d) * 9 / Math.hypot(dx, dy); if (!a.fix) { a.x -= dx * f; a.y -= dy * f; } if (!b.fix) { b.x += dx * f; b.y += dy * f; } } for (const q of L) { q.x += (q.x0 - q.x) * 0.02; q.y += (q.y0 - q.y) * 0.02; q.x = Math.max(90, Math.min(CW - 90, q.x)); q.y = Math.max(190, Math.min(CH - 80, q.y)); } } return SEATS = Object.fromEntries(L.map(q => [q.id, q])); }

// ---------------------------------------------------------------- the news on top of it: a pencil question mark where something waits, a drawing where she has been
function redraw() {
  const g = W.g, prog = exploreProgress(), ids = foundIds(); g.drawImage(W.base, 0, 0); W.pins = []; g.lineCap = g.lineJoin = 'round';
  const hx = MX(APT.door ? APT.door[1] : APT.oz ?? 0), hy = MY(APT.door ? APT.door[0] : APT.ox ?? 0), AT = seats(hx, hy), rr = rng(77);
  const word = (t, x, y, px, col = INKC) => { g.font = `bold ${px}px ${HAND}`; g.textAlign = 'center'; g.lineWidth = 9; g.strokeStyle = '#f6efdd'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  /* her way round: a dotted line from home, place to place in the order she found them */
  if (ids.length) { g.save(); g.setLineDash([2, 17]); g.lineWidth = 7; g.strokeStyle = '#d8573f'; g.beginPath(); g.moveTo(hx, hy); let lx = hx, ly = hy; for (const id of ids) { const q = AT[id]; if (!q) continue; g.quadraticCurveTo((lx + q.x) / 2 + 14, (ly + q.y) / 2 - 24, q.x, q.y); lx = q.x; ly = q.y; } g.stroke(); g.restore(); }
  for (const p of PLACES) { const q = AT[p.id], got = ids.includes(p.id), a = (rr() - 0.5) * 0.16; if (!q) continue;
    if (got) { g.fillStyle = '#f6efdd'; g.beginPath(); g.ellipse(q.x, q.y, 50, 44, a, 0, 7); g.fill(); doodle(g, p.id, q.x, q.y, 1.05, a); word(p.name, q.x, q.y + 62, 23); W.pins.push({ x: q.x, y: q.y, r: 56, t: p.name, d: p.sub, found: true }); }
    else { g.save(); g.translate(q.x, q.y); g.rotate(a); g.fillStyle = 'rgba(255,250,240,.86)'; g.strokeStyle = 'rgba(90,80,70,.75)'; g.lineWidth = 3.5; g.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40 * 6.6, R = 27 + Math.sin(k * 0.6) * 1.4 + k * 0.05; k ? g.lineTo(Math.cos(t) * R, Math.sin(t) * R) : g.moveTo(R, 0); } g.fill(); g.stroke(); g.fillStyle = 'rgba(90,80,70,.9)'; g.font = `bold 38px ${HAND}`; g.textAlign = 'center'; g.fillText('?', 0, 13); g.restore(); W.pins.push({ x: q.x, y: q.y, r: 46, t: 'Somewhere here', d: p.teaser, found: false }); } }
  /* home, the biggest thing on it */
  { g.save(); g.translate(hx, hy); g.strokeStyle = INKC; g.lineWidth = 4.5; g.fillStyle = '#f2c14e'; g.beginPath(); g.rect(-26, -8, 52, 36); g.fill(); g.stroke(); g.fillStyle = '#d8573f'; g.beginPath(); g.moveTo(-36, -6); g.lineTo(0, -38); g.lineTo(36, -6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-22, 4, -8, -8, 0, 3); g.bezierCurveTo(8, -8, 22, 4, 0, 20); g.fill(); g.restore(); word('home', hx, hy + 58, 28, '#d8573f'); W.pins.push({ x: hx, y: hy, r: 40, t: 'Home', d: '650 Wellington', found: true }); }
  /* the first place to go (the opening of a new game): a red ring round it, drawn as the map opens */
  if (W.target) { const p = PLACES.find(q => q.id === W.target); if (p && !ids.includes(p.id)) { const { x, y } = AT[p.id], f = Math.min(1, W.ringT ?? 1);
    g.save(); g.strokeStyle = '#d8573f'; g.lineWidth = 8; g.beginPath(); for (let k = 0; k <= 64 * f * 1.15; k++) { const a = -1.9 + k / 64 * Math.PI * 2, R = 50 + 5 * Math.sin(k * 0.37) + k * 0.12, px = x + Math.cos(a) * R * 1.1, py = y + Math.sin(a) * R * 0.95; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); } }
  /* the title, straight on the paper */
  g.fillStyle = '#f6efdd'; g.beginPath(); g.ellipse(230, 100, 230, 92, -0.03, 0, 7); g.fill(); g.textAlign = 'left'; g.fillStyle = INKC; g.font = `bold 66px ${HAND}`; g.fillText("Miko's map", 64, 104); g.font = `30px ${HAND}`; g.fillStyle = '#d8573f'; g.fillText(`${prog.found} of ${prog.total} found`, 70, 148);
  tape(g, 34, 34, -0.75, 130); tape(g, CW - 34, 34, 0.75, 130); tape(g, 34, CH - 34, 0.75, 130); tape(g, CW - 34, CH - 34, -0.75, 130);
  W.tex.needsUpdate = true; W.lastN = prog.found;
}

// ---------------------------------------------------------------- the board on the bedroom's far wall
export function buildWallMap() {
  const g = APT.group, FY = APT.fy; if (!g || W.cv) return;
  W.cv = document.createElement('canvas'); W.cv.width = CW; W.cv.height = CH; W.g = W.cv.getContext('2d'); drawBase();
  W.tex = new THREE.CanvasTexture(W.cv); W.tex.colorSpace = THREE.SRGBColorSpace; W.tex.anisotropy = 8; redraw();
  const u = 10.48, v = 7.6, y = FY + 1.6;
  const cork = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.36, 1.98), new THREE.MeshLambertMaterial({ color: 0x9a7448 })); cork.position.set(u - 0.015, y, v); g.add(cork);
  for (const [dy, dv, sy, sv] of [[0.69, 0, 0.04, 2.04], [-0.69, 0, 0.04, 2.04], [0, 1.0, 1.42, 0.04], [0, -1.0, 1.42, 0.04]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, sy, sv), new THREE.MeshLambertMaterial({ color: 0x5a3e26 })); f.position.set(u - 0.025, y + dy, v + dv); g.add(f); }
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshLambertMaterial({ map: W.tex, emissive: 0xffffff, emissiveMap: W.tex, emissiveIntensity: 0.34 })); map.position.set(u - 0.034, y, v); map.rotation.y = -Math.PI / 2; g.add(map); noFilt(map, 0.95, 0, 20);/* (2026-12-05, the owner: the map normal through every pair, like the posters: core.js noFilt) */
  { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.1), new THREE.MeshLambertMaterial({ color: 0xb08a4a })); bar.position.set(u - 0.12, y + 0.78, v); g.add(bar);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 1.0), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); glow.position.set(u - 0.16, y + 0.755, v); g.add(glow);
    const wp = g.localToWorld(new THREE.Vector3(u - 0.7, y + 0.6, v)); TERR.anchor = 0; const Lt = addLight(wp.x, wp.y, wp.z, 0xffe2b8, 1.8, 4.2); TERR.anchor = null; Lt.apt = true; }/* a brass picture light over the board */
  W.spot = [9.65, 7.6];
}
export const wallMapSpot = () => W.spot;
/* the opening: ring this place on the board; the ring draws itself in, with a pencil scratch, the first time the map is opened after */
export function setWallMapTarget(id) { W.target = id; W.ringT = 0; W.ringDone = false; if (W.cv) redraw(); }
function ringIn() { if (!W.target || W.ringDone) return; W.ringDone = true; const t0 = performance.now(); try { scratch(); } catch (e) {}
  const step = () => { W.ringT = Math.min(1, (performance.now() - t0) / 900); redraw(); if (W.ringT < 1 && W.open) requestAnimationFrame(step); }; requestAnimationFrame(step); }
function scratch() { const C = window.__mikoAudioCtx; if (!C) return; if (window.__mikoRec && window.__mikoRec('pencil', { vol: 0.32, vary: 0.05 })) return;/* (a real pencil on paper when this copy has it: audio/free/sfx, CC0) */ const n = C.createBufferSource(), b = C.createBuffer(1, C.sampleRate * 0.9, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i / C.sampleRate * 38)) * 0.25; n.buffer = b; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.9; const gn = C.createGain(); gn.gain.value = 0.12; n.connect(f); f.connect(gn); gn.connect(window.__mikoAudioOut || C.destination); n.start(); }
export const wallMapOpen = () => W.open;

// ---------------------------------------------------------------- full screen: the board up close, pins you can hover
const css = document.createElement('style'); css.textContent = `
#wallmap{position:fixed;inset:0;z-index:40;background:radial-gradient(ellipse at 50% 45%,rgba(40,30,22,.82),rgba(8,6,5,.94));display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .45s}
#wallmap.on{opacity:1}#wallmap canvas{width:min(94vw,141vh);height:auto;box-shadow:0 30px 80px rgba(0,0,0,.6);border:14px solid #5a3e26;border-radius:4px;cursor:crosshair}
#wallmap .tip{position:fixed;pointer-events:none;background:#fbf8f0;color:#1e1e22;font:20px ${HAND};padding:8px 14px 9px;border-radius:3px;box-shadow:0 6px 18px rgba(0,0,0,.35);opacity:0;transition:opacity .15s;max-width:280px}
#wallmap .tip b{display:block;font-size:24px}#wallmap .close{position:fixed;right:max(16px,3vw);bottom:3vh;font:600 11px var(--mk-sans);letter-spacing:.2em;color:#efe6d2;opacity:.7;cursor:pointer}#wallmap .close{position:fixed!important}html:root:root body #wallmap .close,html:root:root body #wallmap .close b{color:#1f1d1a!important;text-shadow:none!important}html:root:root body #wallmap .close::before{border-color:#1f1d1a!important}html.touch #wallmap .close b{display:none}`;/* (fixed whatever the page's own ink rule says: beside the map in the row it pushed the map aside) */
document.head.appendChild(css);
export function openWallMap() { if (W.open || !W.cv) return; if (W.target && !W.ringDone) W.ringT = 0; redraw(); W.open = true; setTimeout(ringIn, 450);
  const ov = W.ov = document.createElement('div'); ov.id = 'wallmap'; ov.appendChild(W.cv); const tip = W.tip = document.createElement('div'); tip.className = 'tip'; ov.appendChild(tip);
  const cl = document.createElement('div'); cl.className = 'close'; cl.innerHTML = '<b>X</b> leave'; ov.appendChild(cl);
  W.hov = false; setTimeout(() => { if (W.open && W.ov === ov && !W.hov && exploreProgress().found < exploreProgress().total) tipInto('wallmap-notes', cl, 'Hover a question mark for a hint', { touch: 'Touch a question mark for a hint', ms: 5000 }); }, 5000);/* (2026-12-13, the owner: learn-by-doing tips) the rumours only show on hover */ document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
  W.cv.onmousemove = e => { const rc = W.cv.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * CW, y = (e.clientY - rc.top) / rc.height * CH; let best = null, bd = 1e9;
    for (const p of W.pins) { const d = Math.hypot(p.x - x, p.y - y); if (d < p.r && d < bd) { bd = d; best = p; } }
    if (best) { if (!best.found) { W.hov = true; learn('wallmap-notes'); }/* (2026-12-13, the owner: learn-by-doing tips) */ tip.innerHTML = `<b>${best.t}</b>${best.d}`; tip.style.left = (e.clientX + 18) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; tip.style.opacity = 1; } else tip.style.opacity = 0; };
  ov.onclick = e => { if (e.target === ov || e.target.closest('.close')) closeWallMap(); };
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} }
export function closeWallMap() { if (!W.open) return; W.open = false; dispatchEvent(new Event('miko-wallmap-closed')); const ov = W.ov; ov.classList.remove('on'); setTimeout(() => ov.remove(), 450); if (window.__mikoLock) window.__mikoLock(); }/* (2026-12-13, the owner: learn-by-doing tips) the mouse back to looking round, main.js */
addEventListener('keydown', e => { if (!W.open || S.menuOpen) return; if (e.code === 'KeyC') { e.preventDefault(); e.stopImmediatePropagation(); return; } if (['KeyX', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyM'].includes(e.code)) { closeWallMap(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);

// ---------------------------------------------------------------- each frame at home: redraw when there's news, and on a fresh start point Miko at it once
export function updateWallMap(dt, indoor) {
  if (!W.cv) return; if (!indoor) { W.inT = 0; if (W.open) closeWallMap(); return; }
  const n = exploreProgress().found; if (n !== W.lastN) redraw();
  W.inT += dt; if (false) {/* (the old 'map in the bedroom' sentence: the new opening teaches the map with a single X instead) */ W.hinted = true; const m = document.getElementById('mode'); if (m) { m.textContent = 'the map in the bedroom marks where to look · walk up to it and press X'; m.style.opacity = 1; clearTimeout(m.__t); m.__t = setTimeout(() => m.style.opacity = 0, 5500); } }
}
addEventListener('miko-found', () => { if (W.cv) redraw(); });
