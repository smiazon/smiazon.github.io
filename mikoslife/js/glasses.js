// ============================================================================
//  Miko's glasses — an inventory in his paws (same feel as the radio): press I,
//  he sits up and opens his little leather case; pick a pair and he puts them on.
//  Every pair has the same frame shape; its colour, finish and lens pattern show
//  the way the world looks through it (each pair = one art filter).
// ============================================================================
import { STYLES, setStyle, S, ALT, warmLab, warmOG, warmTen, compMat, TODS } from './core.js';
import { TEN_LOOK } from './looks10.js';/* (2026-12-28: the New tab, the developer's) */
import { setGlasses, dog } from './actors.js';
import { toggleRadio } from './radio.js';
import { TOD } from './daytime.js';
import { ev } from './tips.js';/* (2026-12-13, the owner: learn-by-doing tips) */
import { ringD, ringSvg, redraw } from './uiink.js';/* (2026-12-14, the owner: the case and the bag drawn in ink, the pockets top left) */

// look of each pair, by filter name (first word)
const LOOK = {/* 2026-11-30, round 3: Golden hour is the clock's now (the last hour before sunset, for every look); Cut-outs and Pixel are two pairs. 2026-11-30: nine pairs (and no glasses: Miko's own dog's eyes). Eight are found round town; Human vision is the last reward (every place, every pair), and with it Miko flies */
  'NO GLASSES': { none: true, title: 'No glasses' },/* (2026-12-01, round 5: the dog's eyes, in pixels: the default) */
  'NUIT CLAIRE': { frame: 0x1a2a6a, lens: '#1a2a6a', pat: 'grad', ink: '#ff9a3a', title: 'Nuit claire', blurb: "the first place found · navy shadows, sodium-orange light, a soft grain" },
  'TOTAL ECLIPSE': { frame: 0x2a2436, lens: '#0c0a16', pat: 'stars', ink: '#ffb060', title: 'Total eclipse', blurb: 'the third place found · noon gone dark, the sky full of stars, in pixels' },
  'STARRY NIGHT': { frame: 0x1a2a6a, lens: '#2a4aa0', pat: 'brush', ink: '#f2d24a', title: 'Starry night', blurb: "the fifth place found · Van Gogh's sky over the old town, in pixels" },/* (round 4: no lantern night) */
  'WOODBLOCK': { frame: 0x2a3a5a, lens: '#e8dcc0', pat: 'waves', ink: '#2a4a7a', title: 'Woodblock', blurb: 'the seventh place found · an ukiyo-e print, flat inks and bold keylines' },/* (2026-12-05: from the Lab) *//* (2026-12-01: in Cut-outs' place) */
  'PIXEL': { frame: 0x0e2430, lens: '#0e2430', pat: 'pixel8', ink: '#ff8a3a', title: 'Pixel' },/* (round 5: no pair now, its pixels are the default's) */
  'LIGNE CLAIRE': { frame: 0x1a1a1a, lens: '#a8d0e0', pat: 'clean', ink: '#121212', title: 'Ligne claire', blurb: "the ninth place found · the clean line, by day and by night" },/* (round 4: the woodblock went; the clock turns it day to night) */
  'MINUIT': { frame: 0x2a0a3a, lens: '#3a1450', pat: 'minuit', ink: '#ff6a9a', title: 'Minuit', blurb: 'the eleventh place found · a vintage print, shadowy figures' },
  'ATELIER': { frame: 0x3a3a5e, lens: '#efe6d2', pat: 'atelier', ink: '#34407a', title: 'Atelier', blurb: 'with the first pair · the town as it is, printed' },/* (2026-12-06: Human vision's colours, Nuit claire's dots, Woodblock's shade) */
  'HUMAN VISION': { frame: 0xc8ccd4, lens: '#eef2f6', pat: 'clear', ink: '#6a7a8a', title: 'Human vision', blurb: 'the fourteenth place found · the town as it is' },/* (round 5: flying is its own reward now, every place found) */
  'CLASSIC':   { none: true, title: 'No glasses' },
};
/* the case's order (and P's): no glasses, then the eight (round 4: Seasons went to the Lab, the developer's). (2026-12-01, round 5: Pixel went,
   its look is no glasses' now; the six come in this order as places are found, Human vision at the fourteenth) */
const ORDER_KEYS = ['NO GLASSES', 'NUIT CLAIRE', 'ATELIER', 'TOTAL ECLIPSE', 'STARRY NIGHT', 'WOODBLOCK', 'LIGNE CLAIRE', 'MINUIT', 'HUMAN VISION'];
const keyOf = st => st.name.split(' ·')[0];
/* a pair's STYLES index by its name (the key, 'NUIT CLAIRE', or its title, 'Nuit claire'); retired pairs and the Lab don't count */
export const pairIx = n => { const u = String(n).toUpperCase(); return STYLES.findIndex(st => !st.off && !st.lab && !st.og && (keyOf(st) === u || ((LOOK[keyOf(st)] || {}).title || '').toUpperCase() === u)); };
/* the Lab: experiments, always there, never found (STYLES lab:1); plain names only */
const LAB_LOOK = {
  'SEASONS':       { frame: 0xe8ecf2, lens: '#f4f6fa', pat: 'snow', ink: '#202430', title: 'Seasons', alts: ['winter', 'spring', 'summer', 'fall'] },/* (round 4: out of the case, the developer's: its four looks, Shift+P) */
  'BLUEPRINT':     { frame: 0x1a3a7a, lens: '#1d4a8c', pat: 'hatch', ink: '#e8f0ff', title: 'Blueprint' },
  'RISO':          { frame: 0xff4a9a, lens: '#f4f0e6', pat: 'stripes', ink: '#0078bf', title: 'Riso' },
  'STAINED GLASS': { frame: 0xc8a050, lens: '#2a3a9a', pat: 'cells', ink: '#14101a', title: 'Stained glass' },
  'WOODBLOCK':     { frame: 0x2a3a5a, lens: '#e8dcc0', pat: 'waves', ink: '#2a4a7a', title: 'Woodblock' },
  'THERMAL':       { frame: 0x3a1a4a, lens: '#140030', pat: 'thermal', ink: '#ffe040', title: 'Thermal' },
  'NIGHT VISION':  { frame: 0x2a3a2a, lens: '#0a2a10', pat: 'grad', ink: '#6aff7a', glow: true, title: 'Night vision' },
  'TERMINAL':      { frame: 0x1a1a1a, lens: '#031a08', pat: 'letters', ink: '#3aff6a', title: 'Terminal' },
  'WATERCOLOUR':   { frame: 0x7aa0c8, lens: '#f4efe4', pat: 'brush', ink: '#6a9ad0', title: 'Watercolour' },
  'CHARCOAL':      { frame: 0x2a2826, lens: '#c8c0b0', pat: 'scratch', ink: '#1a1816', title: 'Charcoal' },
  'NEON NOIR':     { frame: 0x111111, lens: '#0a0a0e', pat: 'neon', ink: '#ff2a8a', glow: true, title: 'Neon noir' },
  'POINTILLISM':   { frame: 0xe0a040, lens: '#f4efe0', pat: 'confetti', ink: '#3a6ad0', title: 'Pointillism' },
  'AURORA':        { frame: 0x1a4a5a, lens: '#06121e', pat: 'grad', ink: '#5af0a0', glow: true, title: 'Aurora' },
  'CUT-OUTS':      { frame: 0x2a50c0, lens: '#f4f2ea', pat: 'cutout', ink: '#2a50c0', title: 'Cut-outs' },
  'MONDRIAN':      { frame: 0x111111, lens: '#f2efe6', pat: 'mondrian', ink: '#111111', title: 'Mondrian' },
  'INFRARED':      { frame: 0xd0306a, lens: '#1a2a4a', pat: 'grad', ink: '#ff4a8a', title: 'Infrared' },
  'GLITCH':        { frame: 0x6a2aff, lens: '#101018', pat: 'glitch', ink: '#2af0ff', title: 'Glitch' },
  'MINIATURE':     { frame: 0xf0c040, lens: '#bfe8d8', pat: 'grad', ink: '#ff8a5a', title: 'Miniature' },
  'NIGHTHAWKS':    { frame: 0x1a4a3a, lens: '#163a30', pat: 'split', ink: '#f0d070', title: 'Nighthawks' },
  'SNOW GLOBE':    { frame: 0xe8ecf2, lens: '#1a2a50', pat: 'snow', ink: '#ffffff', title: 'Snow globe' },
  'SYNTHWAVE':     { frame: 0xff2a8a, lens: '#3a0a5a', pat: 'split', ink: '#2af0ff', title: 'Synthwave' },
  'SUMI-E':        { frame: 0x1a1a1c, lens: '#efe8d8', pat: 'ink', ink: '#141416', title: 'Sumi-e' },
  'ETCHING':       { frame: 0x6a4a2a, lens: '#ede6d4', pat: 'hatch', ink: '#2a2018', title: 'Etching' },
  'LINOCUT':       { frame: 0xc8402a, lens: '#ece4d4', pat: 'gouge', ink: '#121014', title: 'Linocut' },
  'CYANOTYPE':     { frame: 0x1a3a7a, lens: '#123a7a', pat: 'fern', ink: '#f0f2ec', title: 'Cyanotype' },
  'DAGUERREOTYPE': { frame: 0xb08a4a, lens: '#8a8e92', pat: 'oval', ink: '#d8b870', title: 'Silver plate' },
  'IMPASTO':       { frame: 0x8a5a2a, lens: '#2a3a5a', pat: 'brush', ink: '#f0b040', title: 'Impasto' },
  'PASTEL':        { frame: 0x3a4a6a, lens: '#26304a', pat: 'pastel', ink: '#f8d8a8', title: 'Pastel' },
  'POSTER':        { frame: 0xe08a3a, lens: '#1a2a44', pat: 'bands', ink: '#f6e2b0', title: 'Poster' },
  'COMIC':         { frame: 0xe82a2a, lens: '#fbf6e8', pat: 'dots', ink: '#1a50c8', title: 'Comic' },
  'LIGNE CLAIRE':  { frame: 0x1a1a1a, lens: '#a8d0e0', pat: 'clean', ink: '#121212', title: 'Ligne claire' },
  'NOCTURNE':      { frame: 0x2a3a4a, lens: '#20303e', pat: 'fog', ink: '#e8b860', title: 'Nocturne' },
  'MOSAIC':        { frame: 0xc8a040, lens: '#16245a', pat: 'tiles', ink: '#e8b840', title: 'Mosaic' },
  'STIPPLE':       { frame: 0x222222, lens: '#f2eee4', pat: 'stipple', ink: '#18161a', title: 'Stipple' },
  'CROSS-STITCH':  { frame: 0xc84a5a, lens: '#121216', pat: 'stitch', ink: '#f0a0b0', title: 'Cross-stitch' },
  'CHALKBOARD':    { frame: 0x6a4a2a, lens: '#1a2a24', pat: 'chalk', ink: '#eef0ea', title: 'Chalkboard' },
  'SCRATCHBOARD':  { frame: 0x0c0c0c, lens: '#070708', pat: 'hatch', ink: '#f2eee2', title: 'Scratchboard' },
  'POLAROID':      { frame: 0xf0eee8, lens: '#f2f0ea', pat: 'polaroid', ink: '#4a7a8a', title: 'Polaroid' },
  'PENCIL':        { frame: 0xf0c020, lens: '#f6f6f2', pat: 'graph', ink: '#3a3c42', title: 'Pencil' },
  'RED CHALK':     { frame: 0xa83a22, lens: '#dccbaa', pat: 'scratch', ink: '#a83a22', title: 'Red chalk' },
  'GOLD LEAF':     { frame: 0xd8a840, lens: '#1a140c', pat: 'spiral', ink: '#e8b848', title: 'Gold leaf' },
};
/* OG: the very first glasses, as they were before the worlds (STYLES og:1); their old frames and lenses, plain names */
const OG_LOOK = {
  'MIKO':        { none: true, title: 'Miko' },
  'MINUIT':      { frame: 0xc8a050, lens: '#1a2a6a', pat: 'stars', ink: '#ffd27a', title: 'Minuit' },
  'ZINE':        { frame: 0xff4a9a, lens: '#6a4ad8', pat: 'stripes', ink: '#52e0b0', title: 'Zine' },
  'PIXEL NOIR':  { frame: 0x5a2a24, lens: '#7a5a50', pat: 'pixels', ink: '#dcd2bc', title: 'Pixel noir' },
  'CRAYON':      { frame: 0xe84a3a, lens: '#fbf6ea', pat: 'crayon', ink: '#2a6ab0', title: 'Crayon' },
  'NUIT CLAIRE': { frame: 0xd8a050, lens: '#ffcf8a', pat: 'grad', ink: '#1a2a5a', title: 'Nuit claire' },
  'NUIT':        { frame: 0x1a2a5a, lens: '#ff9a3c', pat: 'split', ink: '#18234f', title: 'Nuit' },
  'VIEUX-PORT':  { frame: 0x5a2a5a, lens: '#c8a0e0', pat: 'grad', ink: '#3a1a4a', title: 'Vieux-Port' },
  'CANAL':       { frame: 0x1f5a3a, lens: '#f0e6c8', pat: 'grad', ink: '#2a5a40', title: 'Canal' },
  'ROSE':        { frame: 0x6a1a2a, lens: '#f0b0b8', pat: 'grad', ink: '#7a2a3a', title: 'Rose' },
  'HIVER':       { frame: 0xe8ecf2, lens: '#f4f6fa', pat: 'snow', ink: '#202430', title: 'Hiver' },
  'SÉPIA':       { frame: 0x5a3a1c, lens: '#c8a070', pat: 'grad', ink: '#4a2a10', title: 'Sépia' },
  'AUBE':        { frame: 0x1a7a7a, lens: '#ffb890', pat: 'grad', ink: '#2aa0a0', title: 'Aube' },
  'PAINTED':     { frame: 0x111111, lens: '#efe8dc', pat: 'brush', ink: '#202020', title: 'Painted' },
  'CLASSIC':     { none: true, title: 'Classic' },
  'FIVE ROSES':  { frame: 0xd0202a, lens: '#2a0608', pat: 'neon', ink: '#ff4a3a', glow: true, title: 'Five Roses' },
  'SOURCE':      { frame: 0xc8ccd4, lens: '#e8ecf4', pat: 'letters', ink: '#3a4a6a', title: 'Source' },
};
const lookOf = st => st.ten ? (TEN_LOOK[keyOf(st)] || LOOK.CLASSIC) : st.og ? (OG_LOOK[st.name.split(' ·')[0]] || LOOK.CLASSIC) : st.lab ? (LAB_LOOK[st.name.split(' ·')[0]] || LOOK.CLASSIC) : LOOK[st.name.split(' ·')[0]] || LOOK[st.name.split(' ')[0]] || LOOK.CLASSIC;

// ---------------------------------------------------------------- lens patterns (used for the 3D lenses and the menu icons)
function paintLens(g, w, h, L, t = 0) {
  g.save(); g.fillStyle = L.lens; g.fillRect(0, 0, w, h); g.strokeStyle = L.ink; g.fillStyle = L.ink;
  const p = L.pat;
  if (L.paint) L.paint(g, w, h);/* (the New tab's paint their own) */
  else if (p === 'hatch') { g.lineWidth = Math.max(1, w / 40); for (let i = -h; i < w; i += w / 9) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } for (let i = 0; i < w + h; i += w / 7) { g.globalAlpha = 0.6; g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h * 0.6, h); g.stroke(); } }
  else if (p === 'brush') { for (let i = 0; i < 9; i++) { g.globalAlpha = 0.35; g.lineWidth = h / 6; g.lineCap = 'round'; g.beginPath(); const y = h * (i / 8); g.moveTo(-5, y + Math.sin(i) * 4); g.quadraticCurveTo(w / 2, y - 6, w + 5, y + 5); g.stroke(); } }
  else if (p === 'stripes') { g.lineWidth = w / 10; for (let i = -h; i < w + h; i += w / 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke(); } g.fillStyle = '#ff4a9a'; g.globalAlpha = 0.5; g.beginPath(); g.arc(w * 0.7, h * 0.3, h * 0.2, 0, 7); g.fill(); }
  else if (p === 'scratch') { g.lineWidth = Math.max(1, w / 50); for (let i = 0; i < 14; i++) { const x = (i * 37 % 100) / 100 * w, y = (i * 53 % 100) / 100 * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 10, y - h / 9); g.stroke(); } }
  else if (p === 'crayon') { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, w, h); const C = ['#e8382a', '#f0a020', '#f8d020', '#3aa040', '#2a6ad0', '#9a4ac8']; g.lineWidth = h * 0.06; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.strokeStyle = C[i % 6]; g.beginPath(); const y = h * (0.1 + i * 0.1); g.moveTo(w * 0.1, y + h * 0.06); g.lineTo(w * 0.9, y - h * 0.06); g.stroke(); } }
  else if (p === 'pixel8') { const n = 7, C = ['#0e2430', '#1a4a5a', '#2a7a7a', '#ff8a3a', '#ffd27a', '#e8f4f0']; for (let j = 0; j < n; j++) for (let i = 0; i < n + 2; i++) { const k = j < 3 ? (i + j) % 3 : j < 5 ? 1 + ((i * 3 + j) % 3) : 3 + ((i + j * 2) % 3); g.fillStyle = C[k]; g.fillRect(Math.floor(i * w / (n + 2)), Math.floor(j * h / n), Math.ceil(w / (n + 2)) + 1, Math.ceil(h / n) + 1); } }
  else if (p === 'pixels') { const n = 6; for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) { g.fillStyle = ['#121010', '#2e2624', '#5a3e3a', '#a08870', '#dcd2bc'][(i * 3 + j * 7 + (i * j)) % 5]; g.fillRect(i * w / n, j * h / n, w / n + 1, h / n + 1); } }
  else if (p === 'split') { g.fillStyle = L.ink; g.fillRect(0, h * 0.5, w, h * 0.5); }
  else if (p === 'grad') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, L.ink); gr.addColorStop(1, L.lens); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  else if (p === 'stars') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1440'); gr.addColorStop(1, L.lens); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = L.ink; for (let i = 0; i < 14; i++) { const x = (i * 37 % 100) / 100 * w, y = (i * 61 % 100) / 100 * h, r = Math.max(1.2, w / 34); g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } }
  else if (p === 'letters') { g.fillStyle = L.lens; g.fillRect(0, 0, w, h); g.fillStyle = L.ink; g.font = `bold ${Math.max(6, h / 6)}px monospace`; const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { g.globalAlpha = 0.35 + ((i * 7 + j * 3) % 5) * 0.12; g.fillText(A[(i * 5 + j * 11) % 26], i * w / 8, (j + 0.9) * h / 6); } g.globalAlpha = 1; }
  else if (p === 'neon') { g.fillStyle = L.lens; g.fillRect(0, 0, w, h); g.shadowColor = L.ink; g.shadowBlur = w / 8; g.strokeStyle = L.ink; g.lineWidth = Math.max(1.5, w / 26); g.lineCap = 'round'; for (let r = 0; r < 2; r++) { g.beginPath(); const y = h * (0.35 + r * 0.32); for (let x = w * 0.12; x < w * 0.9; x += w * 0.13) { g.moveTo(x, y + h * 0.08); g.lineTo(x, y - h * 0.08); g.lineTo(x + w * 0.07, y - h * 0.08); } g.stroke(); } g.shadowBlur = 0; }
  else if (p === 'snow') { for (let i = 0; i < 18; i++) { g.globalAlpha = 0.8; g.beginPath(); g.arc((i * 41 % 100) / 100 * w, (i * 67 % 100) / 100 * h, Math.max(1, w / 40), 0, 7); g.fill(); } }
  else if (p === 'dots') { for (let j = 0; j < 6; j++)for (let i = 0; i < 8; i++) { g.beginPath(); g.arc((i + 0.5 + (j % 2) * 0.5) * w / 8, (j + 0.5) * h / 6, (w / 30) * (1 + (j / 6)), 0, 7); g.fill(); } }
  else if (p === 'pocket') { ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 4, w, h / 4 + 1); }); }
  else if (p === 'clear') { g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w * 0.15, h * 0.2); g.lineTo(w * 0.35, h * 0.2); g.lineTo(w * 0.15, h * 0.75); g.fill(); }
  else if (p === 'rainbow') { const gr = g.createLinearGradient(0, 0, w, h); for (let i = 0; i <= 6; i++)gr.addColorStop(i / 6, `hsl(${(i * 60 + t * 90) % 360},95%,60%)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  else if (p === 'thermal') { const gr = g.createLinearGradient(0, h, 0, 0); ['#140030', '#7a00a0', '#ff1a7a', '#ff8a00', '#ffe040', '#ffffff'].forEach((c, i) => gr.addColorStop(i / 5, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  else if (p === 'cells') { const C = ['#b8102a', '#1a3ac8', '#108a48', '#f0a010', '#7a20a0', '#2a8ad0']; for (let i = 0; i < 12; i++) { g.fillStyle = C[i % 6]; g.beginPath(); const x = (i % 4 + 0.5) * w / 4 + ((i * 37) % 9 - 4), y = (Math.floor(i / 4) + 0.5) * h / 3 + ((i * 53) % 7 - 3); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + i; g.lineTo(x + Math.cos(a) * w / 6, y + Math.sin(a) * h / 4); } g.fill(); } g.strokeStyle = L.ink; g.lineWidth = Math.max(1.5, w / 30); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * w / 4 + 3, 0); g.lineTo(i * w / 4 - 3, h); g.stroke(); } for (let j = 1; j < 3; j++) { g.beginPath(); g.moveTo(0, j * h / 3); g.lineTo(w, j * h / 3 + 4); g.stroke(); } }
  else if (p === 'waves') { g.lineWidth = Math.max(1, w / 40); for (let j = 0; j < 4; j++) for (let i = -1; i < 5; i++) { const cx = (i + (j % 2) * 0.5) * w / 4, cy = (j + 1) * h / 4; for (let r = 3; r > 0; r--) { g.beginPath(); g.arc(cx, cy, r * w / 26, Math.PI, 0); g.stroke(); } } }
  else if (p === 'confetti') { const C = ['#1a3a9a', '#e8382a', '#f0c020', '#2a9a4a', '#e070a0', '#f08a20']; for (let i = 0; i < 70; i++) { g.fillStyle = C[i % 6]; g.beginPath(); g.arc(((i * 37) % 100) / 100 * w, ((i * 61) % 100) / 100 * h, Math.max(1.2, w / 34), 0, 7); g.fill(); } }
  else if (p === 'cutout') { g.fillStyle = '#e8503a'; g.beginPath(); g.ellipse(w * 0.3, h * 0.55, w * 0.18, h * 0.3, 0.4, 0, 7); g.fill(); g.fillStyle = L.ink; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? w * 0.08 : w * 0.2; g.lineTo(w * 0.7 + Math.cos(a) * r, h * 0.45 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#f0c020'; g.fillRect(w * 0.08, h * 0.08, w * 0.16, h * 0.16); }
  else if (p === 'mondrian') { g.fillStyle = '#d42a1a'; g.fillRect(0, 0, w * 0.55, h * 0.55); g.fillStyle = '#1a3a9a'; g.fillRect(w * 0.55, h * 0.7, w * 0.45, h * 0.3); g.fillStyle = '#f0c818'; g.fillRect(0, h * 0.82, w * 0.25, h * 0.18); g.fillStyle = L.ink; const lw = Math.max(2, w / 18); g.fillRect(w * 0.55 - lw / 2, 0, lw, h); g.fillRect(0, h * 0.55 - lw / 2, w, lw); g.fillRect(w * 0.55, h * 0.7 - lw / 2, w * 0.45, lw); g.fillRect(w * 0.25 - lw / 2, h * 0.55, lw, h * 0.45); g.fillRect(0, h * 0.82 - lw / 2, w * 0.25, lw); }
  else if (p === 'glitch') { for (let i = 0; i < 9; i++) { g.fillStyle = ['#2af0ff', '#ff2a8a', '#f0f0f0', '#6a2aff'][i % 4]; g.globalAlpha = 0.85; g.fillRect(((i * 41) % 70) / 100 * w, ((i * 29) % 100) / 100 * h, w * (0.2 + (i % 3) * 0.15), h * 0.07); } g.globalAlpha = 1; }
  else if (p === 'ink') { g.globalAlpha = 0.85; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.lineWidth = h * (0.16 - i * 0.04); g.beginPath(); g.moveTo(w * 0.08, h * (0.7 - i * 0.18)); g.quadraticCurveTo(w * 0.5, h * (0.35 - i * 0.12), w * 0.92, h * (0.62 - i * 0.2)); g.stroke(); g.globalAlpha *= 0.55; } g.globalAlpha = 1; g.fillStyle = '#b8241a'; g.fillRect(w * 0.76, h * 0.72, w * 0.14, h * 0.18); }
  else if (p === 'gouge') { g.fillRect(0, 0, w, h); g.strokeStyle = L.lens; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.lineWidth = Math.max(1, h / (12 + (i % 3) * 4)); const y = h * (0.1 + i * 0.1); g.beginPath(); g.moveTo(w * (0.05 + (i * 37 % 30) / 100), y); g.quadraticCurveTo(w * 0.5, y - h * 0.06, w * (0.6 + (i * 53 % 35) / 100), y + h * 0.03); g.stroke(); } g.fillStyle = '#c8402a'; g.beginPath(); g.arc(w * 0.72, h * 0.3, h * 0.14, 0, 7); g.fill(); }
  else if (p === 'fern') { g.lineWidth = Math.max(1, w / 50); g.beginPath(); g.moveTo(w * 0.2, h); g.quadraticCurveTo(w * 0.45, h * 0.5, w * 0.8, h * 0.1); g.stroke(); for (let i = 1; i < 9; i++) { const t2 = i / 9, x = w * (0.2 + 0.6 * t2), y = h * (1 - 0.9 * t2); g.beginPath(); g.moveTo(x, y); g.lineTo(x - w * 0.12 * (1 - t2 * 0.5), y - h * 0.1); g.moveTo(x, y); g.lineTo(x + w * 0.1 * (1 - t2 * 0.5), y + h * 0.04); g.stroke(); } }
  else if (p === 'oval') { const gr = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, h * 0.5); gr.addColorStop(0, '#d8dde2'); gr.addColorStop(1, '#3a3632'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = L.ink; g.lineWidth = Math.max(2, h / 9); g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.46, h * 0.46, 0, 0, 7); g.stroke(); }
  else if (p === 'pastel') { const C = ['#f8d8a8', '#e89aa0', '#9ac0e8', '#f0f0e0']; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { g.strokeStyle = C[i % 4]; g.globalAlpha = 0.55; g.lineWidth = Math.max(1.5, h / 14); const x = ((i * 37) % 100) / 100 * w, y = ((i * 61) % 100) / 100 * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.18, y - h * 0.2); g.stroke(); } g.globalAlpha = 1; }
  else if (p === 'bands') { ['#1a2a44', '#2a3a5e', '#5a4a6a', '#c87a5a', '#f0a060'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 5, w, h / 5 + 1); }); g.fillStyle = L.ink; g.beginPath(); g.arc(w * 0.68, h * 0.3, h * 0.17, 0, 7); g.fill(); g.fillStyle = '#10182a'; g.fillRect(w * 0.1, h * 0.62, w * 0.16, h * 0.38); g.fillRect(w * 0.3, h * 0.5, w * 0.12, h * 0.5); }
  else if (p === 'atelier') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc0e4'); gr.addColorStop(0.55, '#f2e2c4'); gr.addColorStop(1, '#c98a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8a050'; g.fillRect(w * 0.12, h * 0.38, w * 0.3, h * 0.62); g.fillStyle = '#6a74b8'; g.fillRect(w * 0.42, h * 0.38, w * 0.16, h * 0.62);/* (a house: its lit side warm, its shade blue) */
    g.fillStyle = L.ink; const s2 = Math.max(3, w / 14); for (let y = 0; y < h; y += s2) for (let x = 0; x < w; x += s2) { const k = Math.max(0, (y / h) * 0.8 - 0.1) * (x > w * 0.4 && x < w * 0.6 ? 1.6 : 0.8); if (k > 0.05) { g.globalAlpha = 0.55; g.beginPath(); g.arc(x + ((y / s2) % 2) * s2 * 0.5, y, s2 * 0.42 * Math.sqrt(Math.min(1, k)), 0, 7); g.fill(); } } g.globalAlpha = 1;/* (the halftone, denser in the shade) */
    g.strokeStyle = '#1c1a28'; g.lineWidth = Math.max(1.2, w / 45); g.strokeRect(w * 0.12, h * 0.38, w * 0.46, h * 0.7); g.beginPath(); g.moveTo(w * 0.42, h * 0.38); g.lineTo(w * 0.42, h); g.stroke(); }
  else if (p === 'clean') { g.fillStyle = '#f2e6c8'; g.fillRect(0, h * 0.55, w, h * 0.45); g.fillStyle = '#e8584a'; g.fillRect(w * 0.15, h * 0.3, w * 0.3, h * 0.4); g.lineWidth = Math.max(1.5, w / 40); g.strokeRect(w * 0.15, h * 0.3, w * 0.3, h * 0.4); g.beginPath(); g.moveTo(0, h * 0.55); g.lineTo(w, h * 0.55); g.stroke(); g.fillStyle = '#ffe080'; g.beginPath(); g.arc(w * 0.72, h * 0.25, h * 0.08, 0, 7); g.fill(); g.stroke(); }
  else if (p === 'fog') { const gr = g.createRadialGradient(w * 0.6, h * 0.45, 1, w * 0.6, h * 0.45, h * 0.45); gr.addColorStop(0, L.ink); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalAlpha = 0.25; g.fillStyle = '#9ab0c0'; for (let i = 0; i < 6; i++) g.fillRect(0, h * (0.15 + i * 0.14), w, h * 0.04); g.globalAlpha = 1; }
  else if (p === 'tiles') { const n = 7, s2 = w / n; for (let j = 0; j < Math.ceil(h / s2); j++) for (let i = -1; i < n + 1; i++) { const st = ((i * 7 + j * 13) % 11) === 0; g.fillStyle = st ? L.ink : ['#16245a', '#1e3270', '#122050'][(i + j * 2 + 9) % 3]; g.fillRect(i * s2 + (j % 2) * s2 * 0.5 + 1, j * s2 + 1, s2 - 2, s2 - 2); } }
  else if (p === 'stipple') { for (let i = 0; i < 160; i++) { const x = ((i * 37) % 97) / 97 * w, y = ((i * 61) % 89) / 89 * h; if (((i * 17) % 100) / 100 > (x / w) * 0.9) { g.beginPath(); g.arc(x, y, Math.max(0.8, w / 70), 0, 7); g.fill(); } } }
  else if (p === 'stitch') { const n = 8, s2 = w / n; g.lineWidth = Math.max(1, s2 / 4); for (let j = 0; j < Math.ceil(h / s2); j++) for (let i = 0; i < n; i++) { if ((i * 5 + j * 3) % 4 === 0) continue; g.strokeStyle = ['#f0a0b0', '#f0d080', '#90c8e8'][(i + j) % 3]; const x = i * s2, y = j * s2; g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + s2 - 1, y + s2 - 1); g.moveTo(x + s2 - 1, y + 1); g.lineTo(x + 1, y + s2 - 1); g.stroke(); } }
  else if (p === 'chalk') { g.globalAlpha = 0.8; g.lineWidth = Math.max(1, w / 40); g.beginPath(); g.moveTo(w * 0.1, h * 0.85); g.lineTo(w * 0.1, h * 0.4); g.lineTo(w * 0.3, h * 0.25); g.lineTo(w * 0.5, h * 0.4); g.lineTo(w * 0.5, h * 0.85); g.stroke(); g.strokeStyle = '#f8e080'; g.beginPath(); g.arc(w * 0.75, h * 0.3, h * 0.1, 0, 7); g.stroke(); g.globalAlpha = 1; }
  else if (p === 'polaroid') { g.fillStyle = '#4a7a8a'; g.fillRect(w * 0.1, h * 0.08, w * 0.8, h * 0.62); g.fillStyle = '#e8c890'; g.beginPath(); g.arc(w * 0.62, h * 0.3, h * 0.09, 0, 7); g.fill(); }
  else if (p === 'graph') { g.strokeStyle = '#9ac0e0'; g.lineWidth = 1; for (let x = 0; x < w; x += w / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += w / 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = L.ink; g.lineWidth = Math.max(1, w / 50); for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(w * (0.15 + i * 0.07), h * 0.85); g.lineTo(w * (0.3 + i * 0.07), h * 0.45); g.stroke(); } }
  else if (p === 'spiral') { g.lineWidth = Math.max(1, w / 45); for (const [cx, cy, r] of [[0.3, 0.45, 0.22], [0.72, 0.4, 0.16], [0.55, 0.82, 0.12]]) { g.beginPath(); for (let a = 0; a < 16; a += 0.25) { const rr = r * h * a / 16; const x = cx * w + Math.cos(a) * rr, y = cy * h + Math.sin(a) * rr; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.fillRect(w * 0.82, h * 0.7, w * 0.1, h * 0.14); }
  else if (p === 'minuit') { const gr = g.createLinearGradient(0, h, w, 0); ['#1a0a3a', '#7a1a6a', '#e8507a', '#ffb08a'].forEach((c, i) => gr.addColorStop(i / 3, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.28)'; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i + (j % 2) * 0.5) * w / 8, (j + 0.5) * h / 6, Math.max(0.8, w / 40) * (1 - i / 10), 0, 7); g.fill(); } g.fillStyle = '#060408'; g.beginPath(); g.ellipse(w * 0.62, h * 0.62, w * 0.09, h * 0.3, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.62, h * 0.26, h * 0.11, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, w / 60); g.beginPath(); g.arc(w * 0.62, h * 0.26, h * 0.11, -1.2, 0.6); g.stroke(); }
  else if (p === 'swirl') { g.lineWidth = Math.max(1.5, w / 22); for (let i = 0; i < 6; i++) { g.strokeStyle = i % 2 ? '#ffffff' : `hsl(${(i * 70 + t * 60) % 360},90%,60%)`; g.beginPath(); for (let a = 0; a < 12; a += 0.2) { const r = a * w / 30 + i * 2; const x = w / 2 + Math.cos(a + i) * r, y = h / 2 + Math.sin(a + i) * r * 0.8; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
  g.restore();
}
function lensCanvas(L) { const c = document.createElement('canvas'); c.width = 96; c.height = 72; paintLens(c.getContext('2d'), 96, 72, L); return c; }
// the universal frame, drawn as a front view (menu icon)
function drawGlasses(c, L, t = 0) {
  const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
  const lw = W * 0.34, lh = lw * 0.78, r = lw * 0.24, cy = H * 0.52, gap = W * 0.06;
  const hex = '#' + (L.frame ?? 0x888888).toString(16).padStart(6, '0');
  if (L.none) { g.strokeStyle = 'rgba(20,20,20,.45)'; g.setLineDash([6, 6]); g.lineWidth = 4; }
  const rr = (x, y, w, h, rad) => { g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad); g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath(); };
  for (const sd of [-1, 1]) {
    const x = W / 2 + sd * (gap / 2 + lw / 2) - lw / 2, y = cy - lh / 2;
    if (!L.none) { g.save(); rr(x, y, lw, lh, r); g.clip(); g.translate(x, y); paintLens(g, lw, lh, L, t); g.restore();
      g.save(); rr(x, y, lw, lh, r); g.clip(); g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + lw * 0.12, y); g.lineTo(x + lw * 0.32, y); g.lineTo(x + lw * 0.05, y + lh); g.lineTo(x - lw * 0.15, y + lh); g.fill(); g.restore(); }
    g.lineWidth = L.none ? 4 : W * 0.035; g.strokeStyle = L.none ? 'rgba(20,20,20,.45)' : '#0c0c0c'; rr(x, y, lw, lh, r); g.stroke();
    if (!L.none) { g.lineWidth = W * 0.018; g.strokeStyle = hex; rr(x, y, lw, lh, r); g.stroke(); if (L.glow) { g.shadowColor = hex; g.shadowBlur = 14; g.stroke(); g.shadowBlur = 0; } }
  }
  g.lineWidth = L.none ? 4 : W * 0.03; g.strokeStyle = L.none ? 'rgba(20,20,20,.45)' : '#0c0c0c'; g.beginPath(); g.arc(W / 2, cy - lh * 0.12, gap * 0.75, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  g.beginPath(); g.moveTo(W / 2 - gap / 2 - lw * 1.0, cy - lh * 0.3); g.lineTo(W * 0.02, cy - lh * 0.42); g.moveTo(W / 2 + gap / 2 + lw * 1.0, cy - lh * 0.3); g.lineTo(W * 0.98, cy - lh * 0.42); g.stroke();
  g.setLineDash([]);
}
/* (2026-12-14, the owner: "the life is strange diy moving lines vibe") a pair drawn by hand for the case: two wobbly lenses, their look laid in
   like a wash, the ink round them twice; bare eyes: the ink only; a pair not found yet (lock): a faint dotted outline. Its own hand per pair */
const INK = '#1f1d1a';
function drawPair(c, L, lock) {
  const g = c.getContext('2d'), W = c.width, H = c.height, s = W / 84; g.clearRect(0, 0, W, H);
  let sd = 7; for (const ch of (L.title || 'x')) sd = (sd * 31 + ch.charCodeAt(0)) % 99991; const rn = () => (sd = (sd * 16807 + 11) % 2147483647) / 2147483647 - 0.5;
  const lw = 31 * s, lh = 23 * s, cy = H * 0.55, gap = 8 * s;
  const lens = cx => { const P = []; for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); P.push([cx + Math.sign(ca) * Math.sqrt(Math.abs(ca)) * lw / 2 + rn() * 1.1 * s, cy + Math.sign(sa) * Math.sqrt(Math.abs(sa)) * lh / 2 + rn() * 1.1 * s]); } return P; };
  const loop = P => { const n = P.length, m = i => [(P[i % n][0] + P[(i + 1) % n][0]) / 2, (P[i % n][1] + P[(i + 1) % n][1]) / 2]; let q = m(0); g.beginPath(); g.moveTo(q[0], q[1]); for (let i = 1; i <= n; i++) { const p = P[i % n]; q = m(i); g.quadraticCurveTo(p[0], p[1], q[0], q[1]); } };
  const A = lens(W / 2 - gap / 2 - lw / 2), B = lens(W / 2 + gap / 2 + lw / 2);
  if (!lock && !L.none) for (const P of [A, B]) { g.save(); loop(P); g.clip(); g.globalAlpha = 0.88; g.translate(Math.min(...P.map(p => p[0])) - s, Math.min(...P.map(p => p[1])) - s); paintLens(g, lw + 4 * s, lh + 4 * s, L); g.restore(); }
  const pen = () => { for (const P of [A, B]) { loop(P); g.stroke(); } g.beginPath(); g.moveTo(W / 2 - gap / 2 - s, cy - lh * 0.2); g.quadraticCurveTo(W / 2, cy - lh * 0.46, W / 2 + gap / 2 + s, cy - lh * 0.2);
    g.moveTo(W / 2 - gap / 2 - lw, cy - lh * 0.3); g.lineTo(2.5 * s, cy - lh * 0.44 + rn() * s); g.moveTo(W / 2 + gap / 2 + lw, cy - lh * 0.3); g.lineTo(W - 2.5 * s, cy - lh * 0.44 + rn() * s); g.stroke(); };
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
  if (lock) { g.globalAlpha = 0.42; g.setLineDash([0.2 * s, 3.4 * s]); g.lineWidth = 1.4 * s; pen(); g.setLineDash([]); return; }
  g.lineWidth = 1.5 * s; pen(); g.globalAlpha = 0.32; g.lineWidth = 0.9 * s; g.translate(0.7 * s, -0.5 * s); pen(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }

// ---------------------------------------------------------------- markup: a leather glasses case held in the paws, opened like a book
// glasses are earned by discovering places: start with Navy & amber (NUIT), unlock the rest one by one
const START_GLASSES = pairIx('NO GLASSES');/* Miko's own eyes: a new game starts with them */
const HUMAN = pairIx('HUMAN VISION');/* (2026-11-30) no longer there from the start: the last reward, every place found and every pair (explore.js) */
export const UNLOCK = new Set([START_GLASSES]);
export function resetGlasses() { UNLOCK.clear(); UNLOCK.add(START_GLASSES); saveUnlock(); }/* a new game: only her own eyes (written at once: a fresh game is never taken for an old save) */
/* saves from before the ten (v2 indices): the kept pairs carry over (Winter is now Seasons, Morning rise Sunset / Sunrise, Cosmos's place gives
   Total eclipse with Space in it), the rest are retired. v2 is left as it was; the ten were kept under v3 */
const OLD2NEW = { 0: START_GLASSES, 14: START_GLASSES, 2: 2, 5: pairIx('TOTAL ECLIPSE'), 6: 6, 7: 6, 10: 10, 13: 13 };
/* (2026-11-30) the nine: Sunset / Sunrise (7) is one with Golden hour (6); Poster went (Cut-outs keeps its place, its flip is Pixel now); Minuit
   sepia became Minuit and Ligne claire / Woodblock one pair, both at their places. v3 is left as it was; the nine are kept under v4 */
const V3TO4 = i => (+i === 7 ? 6 : +i);
/* (2026-11-30, round 3) v4 to v5: Golden hour is no pair now (the clock's last hour before sunset, every look's): a save that owned it owns Pixel
   instead; Cut-outs / Pixel became two pairs, so a save that owned that one owns both. v4 (and glassalt.v3) are left as they were */
const GOLD = 6, CUTS = pairIx('WOODBLOCK')/* (Cut-outs' and Charcoal's old place: old saves migrate as before) */, PIXEL = pairIx('PIXEL');
export function v4to5(list) { const out = new Set(); for (const i of list || []) { const j = +i; if (j === GOLD || j === 7) { if (PIXEL >= 0) out.add(PIXEL); continue; } if (j === CUTS) { out.add(CUTS); if (PIXEL >= 0) out.add(PIXEL); continue; }
  if (STYLES[j] && !STYLES[j].off) out.add(j); } return [...out]; }
let OLDPIX = false;/* (the old pair was being worn on its Pixel side: it carries over as Pixel) */
export const migrateStyle = i => { i = +i || 0; if (i === GOLD || i === 7) return START_GLASSES;/* (wearing Golden hour: her own eyes, the hour is golden for all) */ if (i === SEASONS) return START_GLASSES;/* (round 4: wearing Seasons, now the Lab's: no glasses) */ if (i === CUTS && OLDPIX && PIXEL >= 0) return PIXEL;
  const st = STYLES[i]; if (st && !st.off && !st.lab && !st.og) return i; const j = OLD2NEW[i]; return j !== undefined && STYLES[j] && !STYLES[j].off ? j : START_GLASSES; };
export function migrateUnlocks(v2) { const out = new Set(); for (const i of v2 || []) { const j = OLD2NEW[i]; if (j !== undefined && j >= 0) out.add(j); } return out; }
/* each pair's look, old numbering: Winter's (snowy day, snowy night, autumn, spring storm) become Seasons' (winter, spring, summer, fall); Golden hour's eclipse went off on its own */
export function migrateAlts(o) { const a = Object.assign({}, o || {}); if (a[10] !== undefined) a[10] = [0, 0, 3, 1][a[10]] ?? 0; delete a[6]; for (const k of Object.keys(a)) if (!STYLES[k] || STYLES[k].off || !STYLES[k].alts || a[k] >= STYLES[k].alts) delete a[k]; return a; }
/* v3's flips to v4's: Cut-outs' second look was Poster (gone): back to cut-outs; Ligne claire / Woodblock and Golden hour have no flip now (the clock turns them).
   (round 3: also v4's to v5's: Cut-outs, Pixel and Total eclipse have no flip now, their keys drop out with the rest that have none) */
export function migrateAlts3(o) { const a = Object.assign({}, o || {}); if (CUTS >= 0) delete a[CUTS]; delete a[7]; for (const k of Object.keys(a)) if (!STYLES[k] || STYLES[k].off || !STYLES[k].alts || a[k] >= STYLES[k].alts) delete a[k]; return a; }
/* (2026-11-30, round 4) v5 to v6: Seasons left the case for the Lab (the developer's): a save that owned it no longer counts it, the Clock Tower
   still counts as a place, so Human vision stays as near as it was; anything retired or in the Lab drops out. v5 (and glassalt.v4) are left as they were */
const SEASONS = STYLES.findIndex(s => s.vibe === 'snow' && s.altSet && !s.off);
export function v5to6(list) { const out = new Set(); for (const i of list || []) { const j = +i; if (j === SEASONS) continue; if (STYLES[j] && !STYLES[j].off && !STYLES[j].lab && !STYLES[j].og) out.add(j); } return [...out]; }
/* the pairs owned: v6, else v5 (or v4, v3, v2) carried over, every pair to its heir; Human vision stays with whoever had it (in v3 everyone had it from the start, so
   any save from before keeps it) */
/* (2026-12-01, round 5) v6 to v7: Pixel is no pair now (its look is no glasses'): a save that owned it just drops it; the rest carry over (and
   explore.js gives every pair the places already found have earned under the new order, Human vision at 14: never one taken away). v6 is left as it was */
export function v6to7(list) { return v5to6(list); }/* (Pixel is off now: the same filter drops it) */
export function migrateOwned(get) { const v7 = get('miko.glasses.v7'); if (v7) try { const l = JSON.parse(v7); if (Array.isArray(l)) return { list: l, fresh: false }; } catch (e) {}/* (2026-12-12: a v7 that won't parse falls back to the older keys, never to no glasses at all) */
  const v6 = get('miko.glasses.v6'); if (v6) return { list: v6to7(JSON.parse(v6)), fresh: true };
  const v5 = get('miko.glasses.v5'); if (v5) return { list: v5to6(JSON.parse(v5)), fresh: true };
  const v4 = get('miko.glasses.v4'); if (v4) return { list: v5to6(v4to5(JSON.parse(v4))), fresh: true };
  const v3 = get('miko.glasses.v3'), v2 = get('miko.glasses.v2'), old = v3 ? JSON.parse(v3) : [...migrateUnlocks(JSON.parse(v2 || '[]'))], out = [];
  for (const i of old) out.push(V3TO4(i));/* (v5 drops the retired ones: Golden hour's heir is Pixel) */
  if (v3 || v2 || get('miko.save.v1')) out.push(HUMAN);/* (a save from before: Human vision was hers) */
  return { list: v5to6(v4to5(out)), fresh: true }; }
/* the flips: v5 (glassalt.v5), else glassalt.v4 / v3 / v2 / the first carried over; Cut-outs worn on its Pixel side becomes Pixel (migrateStyle).
   (round 4: v4 to v5: Starry night has no flip now, its key drops out (lantern night: Starry night); Seasons keeps its season, the town's own) */
export function migrateAltsAll(get) { const a6 = get('miko.glassalt.v6'); if (a6) return { alt: migrateAlts3(JSON.parse(a6)), pix: false, fresh: false };/* (round 5: v6; v5 left as it was) */
  const a5 = get('miko.glassalt.v5'); if (a5) return { alt: migrateAlts3(JSON.parse(a5)), pix: false, fresh: true };
  const a4 = get('miko.glassalt.v4'); if (a4) return { alt: migrateAlts3(JSON.parse(a4)), pix: false, fresh: true };
  const a3 = get('miko.glassalt.v3'), a2 = get('miko.glassalt.v2'), o = a3 ? JSON.parse(a3) : migrateAlts(JSON.parse(a2 || get('miko.glassalt') || '{}'));
  return { alt: migrateAlts3(o), pix: !!a3 && CUTS >= 0 && +o[CUTS] === 1, fresh: true }; }
let MIGRATED = false;
try { const r = migrateOwned(k => localStorage.getItem(k)); for (const i of r.list) if (STYLES[i] && !STYLES[i].off) UNLOCK.add(i); MIGRATED = r.fresh; } catch (e) {}
function saveUnlock() { try { localStorage.setItem('miko.glasses.v7', JSON.stringify([...UNLOCK])); } catch (e) {} }
/* ATELIER (2026-12-06) comes with the first pair, whichever gives it (the coffee table, a find); a save that has any pair already gets it on load.
   It is given by no find of its own (FIND_PAIRS), so the other pairs keep their turns */
const ATELIER = pairIx('ATELIER');
function withFirst() { if (ATELIER < 0 || UNLOCK.has(ATELIER)) return false; for (const i of UNLOCK) if (i !== START_GLASSES && i !== ATELIER) { UNLOCK.add(ATELIER); return true; } return false; }
if (withFirst()) MIGRATED = true;
if (MIGRATED) saveUnlock();/* (carried over once; the old keys are left as they were) */
const G = { open: false, sel: S.pal || 0, worn: S.pal || 0, t: 0, fresh: false, f: 0, last: [0, 0, 0, 0] };/* f: the folder on show (0 glasses, 1 Lab, 2 OG, 3 New) */
const has = i => !!STYLES[i] && !STYLES[i].off && (!!STYLES[i].lab || !!STYLES[i].og || UNLOCK.has(i) || !!(window.__mikoDev && window.__mikoDev.glasses));/* (retired pairs are gone for good) */
const VIS = ORDER_KEYS.map(pairIx).filter(i => i >= 0);/* the pairs you find, in the case's order */
const LABS = STYLES.map((_, i) => i).filter(i => !!STYLES[i].lab && !STYLES[i].ten);/* the Lab's experiments */
const OGS = STYLES.map((_, i) => i).filter(i => !!STYLES[i].og);/* the first glasses, as they were */
const TENS = STYLES.map((_, i) => i).filter(i => !!STYLES[i].ten);/* (2026-12-28: the ten new looks) */
const FOLD = [VIS, LABS, OGS, TENS], fo = i => STYLES[i] ? (STYLES[i].ten ? 3 : STYLES[i].og ? 2 : STYLES[i].lab ? 1 : 0) : 0;
const warmFold = f => { if (f === 1) warmLab(); if (f === 2) warmOG(); if (f === 3) warmTen(); };
const isLab = i => fo(i) === 1, folder = i => FOLD[fo(i)];
const saveAlt = () => { try { localStorage.setItem('miko.glassalt.v6', JSON.stringify(ALT)); } catch (e) {} };
try { const r = migrateAltsAll(k => localStorage.getItem(k)); Object.assign(ALT, r.alt); OLDPIX = r.pix; if (r.fresh) saveAlt();/* (once: the old keys are left as they were) */ } catch (e) {}
if (!has(G.worn)) { G.worn = G.sel = START_GLASSES; }
// the case, the radio's way (2026-11-28): one small panel, the pairs she has in a row, each with its number. A key or a tap puts one on at
// once; the one she wears again flips its look. Nothing else stops: Miko walks (WASD, Space), the camera keeps following her
const el = document.createElement('div'); el.id = 'specs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Glasses');
el.innerHTML = `<div class="gh"><div class="tabs" role="tablist"><button class="tb" data-f="0" role="tab">Glasses</button><button class="tb dv" data-f="1" role="tab">Lab</button><button class="tb dv" data-f="2" role="tab">OG</button><button class="tb dv" data-f="3" role="tab">New</button></div><button class="x" title="close (I)" aria-label="close glasses">×</button></div>
<div class="row"></div>
<div class="hint"></div>`;
document.body.appendChild(el);
const chip = document.createElement('div'); chip.id = 'specschip'; chip.className = 'mk-chip'; chip.setAttribute('role', 'button'); chip.title = 'glasses (I)'; (document.getElementById('hudstack') || document.body).appendChild(chip);
const css = document.createElement('style'); css.textContent = `
#specs{position:fixed;left:50%;bottom:22px;width:max-content;min-width:min(300px,calc(100vw - 24px));max-width:min(620px,calc(100vw - 24px));box-sizing:border-box;transform:translate(-50%,calc(100% + 40px));transition:transform .35s var(--mk-ease);z-index:30;pointer-events:none;font-family:var(--mk-sans);
  background:var(--mk-ink-solid);color:var(--mk-cream);border:1px solid var(--mk-hair);border-top:2px solid var(--mk-gold);border-radius:var(--mk-radius);padding:12px 14px 10px;box-shadow:var(--mk-shadow)}
#specs.open{transform:translate(-50%,0);pointer-events:auto}
#specs .gh{display:flex;align-items:center;gap:12px}
#specs .tabs{flex:1;display:flex;gap:16px}
#specs .tb{background:none;border:0;border-bottom:1px solid transparent;padding:0 0 3px;cursor:pointer;color:var(--mk-muted);transition:color .15s,border-color .15s}
#specs .tb:hover,#specs .tb:focus-visible{color:var(--mk-cream);outline:none}
#specs .tb.on{color:var(--mk-gold);border-bottom-color:var(--mk-gold)}
#specs:not(.dev) .tb.dv{display:none}/* (the Lab and OG are the developer's: only in dev mode) */
#specs:not(.dev) .tb{pointer-events:none}
#specs .x{width:26px;height:26px;padding:0;color:var(--mk-cream);cursor:pointer;background:transparent;border:1px solid var(--mk-hair-2);border-radius:var(--mk-radius-btn)}
#specs .x:hover,#specs .x:focus-visible{color:var(--mk-gold);outline:none}
/* the pairs: small tiles, the number to press in the corner, the lenses on paper, the name; the one on, ringed in gold with its look under it */
#specs .row{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:10px}
#specs.lab .row{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;overflow-y:hidden;max-width:calc(100vw - 52px);padding-bottom:6px;scrollbar-width:thin}
#specs .pr{position:relative;flex:0 0 auto;width:92px;box-sizing:border-box;display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:5px 5px 6px;background:none;border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);color:var(--mk-cream);cursor:pointer;text-align:center;font:inherit;transition:border-color .15s,background .15s,color .15s}
#specs .pr canvas{display:block;width:100%;height:auto;aspect-ratio:84/48;background:var(--mk-paper,#ebe9e3);border-radius:1px}
#specs .pr .k{position:absolute;left:3px;top:3px;min-width:14px;height:14px;padding:0 3px;box-sizing:border-box;font:600 9px/14px var(--mk-caps);letter-spacing:0;color:var(--mk-paper-ink,#222);background:rgba(255,255,255,.55);border-radius:1px}
#specs .pr .k:empty{display:none}
#specs .pr b{display:block;font:italic 400 12px/1.15 var(--mk-serif);font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#specs .pr small{display:block;font:600 8.5px/1 var(--mk-caps);letter-spacing:.14em;text-transform:uppercase;color:var(--mk-gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:8.5px}
#specs .pr:hover,#specs .pr:focus-visible{border-color:var(--mk-hair-gold);background:var(--mk-wash);outline:none}
#specs .pr.worn{border-color:var(--mk-gold);box-shadow:inset 0 0 0 1px var(--mk-gold);color:var(--mk-gold)}
#specs .pr.sel{border-color:var(--mk-hair-gold);animation:specring 1.7s ease-out infinite}
@keyframes specring{0%{box-shadow:0 0 0 0 rgba(255,210,122,.6)}70%{box-shadow:0 0 0 8px rgba(255,210,122,0)}100%{box-shadow:0 0 0 0 rgba(255,210,122,0)}}
#specs.flash .pr.worn{animation:sflash .35s}
@keyframes sflash{30%{filter:brightness(1.4)}}
#specs .hint{text-align:center;margin-top:8px}
@media (max-width:560px){#specs .pr{width:72px}#specs .pr b{font-size:11px}}
#specschip{order:1;position:relative;pointer-events:auto;cursor:pointer;opacity:0;transition:opacity .4s,color .15s,border-color .15s}
#specschip:hover{color:var(--mk-gold);border-color:var(--mk-hair-gold)}
#specschip.on{opacity:.95}
#specschip.new::after,#radiochip.new::after{content:'';position:absolute;right:-4px;top:-4px;width:8px;height:8px;background:var(--mk-gold);border:1px solid rgba(11,12,16,.9);animation:newdot 1.6s ease-in-out infinite}
@keyframes newdot{50%{transform:scale(1.3);opacity:.7}}
`; document.head.appendChild(css);
const $ = s => el.querySelector(s);
const row = $('.row');
const looks = STYLES.map(lookOf);
const lensTex = looks.map(L => (L.none ? null : lensCanvas(L)));
const nameOf = i => (looks[i].title || STYLES[i].name.split(' ·')[0]);
/* one tile per pair, made once (the Lab's too); paint() shows the ones she has, in the case's order */
const tiles = STYLES.map((st, i) => { const b = document.createElement('button'); b.className = 'pr'; b.style.display = 'none'; b.innerHTML = `<span class="k"></span><canvas width="168" height="80"></canvas><b></b><small></small>`;
  b.querySelector('b').textContent = looks[i].none ? 'No glasses' : nameOf(i); drawPair(b.querySelector('canvas'), looks[i]);/* (2026-12-14: drawn by hand, uiink.js dresses the case) */
  b.addEventListener('click', e => { e.stopPropagation(); wear(i); }); row.appendChild(b); return b; });
/* (2026-12-14) the case's pairs not found yet: a faint dotted outline in their place, no name */
const ghosts = new Map(VIS.map(i => { const b = document.createElement('span'); b.className = 'pr lock'; b.setAttribute('aria-hidden', 'true'); b.style.display = 'none'; b.innerHTML = `<canvas width="168" height="80"></canvas><b>&nbsp;</b><small></small>`;
  drawPair(b.querySelector('canvas'), looks[i], true); row.appendChild(b); return [i, b]; }));
/* the worn pair circled: one pen ring, moved to the pair worn and drawn again when it changes or the case opens */
const tmp = document.createElement('div'); tmp.innerHTML = ringSvg(); const ringEl = tmp.firstChild;
el.querySelectorAll('.tb').forEach(t => t.addEventListener('click', e => { e.stopPropagation(); if (S.dev) showFolder(+t.dataset.f); }));
chip.addEventListener('click', e => { e.stopPropagation(); toggleSpecs(true); });
row.addEventListener('wheel', e => { if (G.f && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
/* the pairs on show, in order: in the case, bare eyes first (key 0), then each pair she has (1, 2, 3...) */
const shown = () => FOLD[G.f].filter(has);
function reveal(i) { if (!G.f || !G.open) return; const t = tiles[i]; if (!t) return; const l = t.offsetLeft - row.offsetLeft, r = l + t.offsetWidth, pad = 16;
  if (l - pad < row.scrollLeft) row.scrollLeft = l - pad; else if (r + pad > row.scrollLeft + row.clientWidth) row.scrollLeft = r + pad - row.clientWidth; }
const fo2 = f => (+f % 4 + 4) % 4;
function showFolder(f) { G.f = fo2(f); warmFold(G.f); row.scrollLeft = 0; paint(); }
const altName = i => { const L = looks[i], a = L.alts; return a && STYLES[i].alts ? a[ALT[i] || 0] : L.phase ? L.phase() : ''; };/* (a pair the clock turns: the look it is in now) */
function paint() {
  el.classList.toggle('lab', G.f > 0); el.classList.toggle('dev', !!S.dev);
  el.querySelectorAll('.tb').forEach(t => { const on = +t.dataset.f === G.f; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
  const list = shown();
  const vo = i => G.f === 0 && VIS.includes(i) ? VIS.indexOf(i) : list.indexOf(i);/* (the case: each pair in its own place, found or not) */
  for (const [i, b] of ghosts) { const on = G.f === 0 && !has(i); b.style.display = on ? '' : 'none'; if (on) b.style.order = VIS.indexOf(i); }
  if (G.ring !== G.worn && tiles[G.worn]) { G.ring = G.worn; tiles[G.worn].appendChild(ringEl); redraw(ringEl, ringD()); }
  tiles.forEach((b, i) => { const k = list.indexOf(i); if (k < 0) { b.style.display = 'none'; return; } b.style.display = ''; b.style.order = vo(i);
    b.querySelector('.k').textContent = k <= 9 ? String(k) : ''; b.classList.toggle('worn', i === G.worn); b.classList.toggle('sel', i === G.sel && i !== G.worn);
    const sm = b.querySelector('small'), a = i === G.worn ? altName(i) : ''; if (sm.textContent !== a) sm.textContent = a; });
  const n = Math.min(list.length - 1, 3), flips = list.some(i => STYLES[i].alts);
  $('.hint').innerHTML = (n > 0 ? [...Array(n + 1).keys()].slice(1).map(d => `<kbd>${d}</kbd>`).join('') + ' wear' : '') + (flips ? ' <kbd>⇧</kbd><kbd>P</kbd> look' : '') + ' <kbd>I</kbd> close' + (S.dev ? ` <kbd>Tab</kbd> ${['lab', 'og', 'new', 'glasses'][G.f]}` : '')
;/* (round 5: flying is no pair's now: the menu's keys say it) */
  if (G.open) reveal(G.worn);
  const W = looks[G.worn]; const wt = W.none ? (G.fresh ? 'New glasses' : '') : (W.title || '');/* (bare eyes: only a new pair waiting shows it) */ chip.innerHTML = wt; chip.classList.toggle('on', !G.open && !!(wt || G.fresh));/* (bare eyes: no chip at all) */ chip.classList.toggle('new', G.fresh);
}
// put a pair on: switch the filter, swap the 3D glasses on Miko's face (with a little pop), remember it
export function wear(i, quiet) {
  const n = STYLES.length; i = ((i % n) + n) % n; if (!has(i)) { if (!quiet) return null; i = START_GLASSES; }
  if (i === G.worn && !quiet && STYLES[i].alts) return flipGlasses();/* the same pair again: its other look */
  if (STYLES[i].chance && i !== G.worn) ALT[i] = Math.floor(Math.random() * STYLES[i].alts);/* (One colour: whichever comes) */
  G.worn = i; G.sel = i; S.pal = i;/* (round 5: flying is its own reward, every place found: explore.js sets S.canFly, not the pair worn) */
  document.documentElement.dataset.skin = skinOf(i); dispatchEvent(new Event('miko-skin'));
  const name = setStyle(i); try { localStorage.setItem('miko.style', i); } catch (e) {}
  const L = looks[i]; setGlasses(L.none ? null : { frame: L.frame, tex: lensTex[i], glow: !!L.glow, opacity: L.pat === 'clear' ? 0.35 : 0.88 });
  if (!quiet) { dispatchEvent(new Event('miko-tune')); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  paint(); return name;
}
/* the pair you're wearing, flipped to its next look (the Lab's Seasons: its four) */
export function flipGlasses() { const i = G.worn, st = STYLES[i]; if (!st || !st.alts) return null; ALT[i] = ((ALT[i] || 0) + 1) % st.alts; saveAlt();
  setStyle(i); document.documentElement.dataset.skin = skinOf(i); dispatchEvent(new Event('miko-skin')); dispatchEvent(new Event('miko-tune')); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); paint(); return nameOf(i) + ' · ' + altName(i); }
/* the Seasons pair moves on by itself once a day, at dawn (main.js, daytime.js): winter, spring, summer, fall, round again; worn or not. Its
   flip still lets the player pick. Gives the new look's line when it is on Miko's nose */
export function advanceSeason() { const i = STYLES.findIndex(s => s.vibe === 'snow' && s.altSet && !s.off); if (i < 0) return null; ALT[i] = ((ALT[i] || 0) + 1) % STYLES[i].alts;
  saveAlt();
  if (G.worn !== i) { paint(); return null; } setStyle(i); document.documentElement.dataset.skin = skinOf(i); dispatchEvent(new Event('miko-skin')); paint(); return nameOf(i) + ' · ' + altName(i); }
/* open or close: no pointer release, no camera move (the owner: pressing I never moves the camera) */
export function toggleSpecs(v) {
  const was = G.open; G.open = v === undefined ? !G.open : v; el.classList.toggle('open', G.open);
  if (G.open) { toggleRadio(false); G.fresh = false; if (!was) G.ring = -1;/* (opened: the pen circles the pair worn again) */ G.f = fo(G.worn); warmFold(G.f); G.sel = G.worn; if (!was) G.w0 = G.worn; }
  else if (was && G.w0 !== undefined && G.w0 !== G.worn) ev('case-swap', { owned: UNLOCK.size });/* (2026-12-13, the owner: learn-by-doing tips) the third swap through the case: P does it on the go (tips.js) */
  paint(); return G.open;
}
export const specsOpen = () => G.open;
/* the case rings this pair (the opening points at the first pair found) */
export function selectPair(i) { if (i == null || i < 0 || !STYLES[i]) return; G.f = fo(i); G.sel = i; paint(); }
/* the number that puts this pair on while the case is open ('' past 9) */
export const pairKey = i => { const k = FOLD[fo(i)].filter(has).indexOf(i); return k >= 0 && k <= 9 ? String(k) : ''; };
// the next pair you own in either direction (P cycles only through earned glasses)
export function nextGlasses(dir, from = G.worn) { let i = from; for (let k = 0; k < folder(from).length; k++) { i = step(i, dir); if (has(i)) return i; } return G.worn; }
const step = (i, d) => { const F = folder(i), k = F.indexOf(i), n = F.length; return F[(((k < 0 ? 0 : k) + d) % n + n) % n]; };/* (within its own folder) */
export function unlockGlasses(i) { if (i == null || UNLOCK.has(i) || !STYLES[i] || STYLES[i].off) return false; UNLOCK.add(i); withFirst(); saveUnlock(); G.fresh = true; paint(); return true; }
/* a pair given without a place (the tutorial's first pair on the flat's coffee table: grantGlasses('Nuit claire')); true if it was new. opt.wear puts it on */
export function grantGlasses(name, opt = {}) { const i = pairIx(name); if (i < 0) return false; const n = unlockGlasses(i); if (opt.wear) wear(i, !!opt.quiet); return n; }
/* (an old save's found places: their pairs, quietly, with no new-pair dot) */
export function grantQuiet(i) { if (i == null || i < 0 || UNLOCK.has(i) || !STYLES[i] || STYLES[i].off) return; UNLOCK.add(i); withFirst(); saveUnlock(); }
export const START = START_GLASSES;
export const HUMAN_VISION = HUMAN;
/* (2026-12-01, round 5) the pairs come in the case's order as places are found, whichever places: the 1st, 3rd, 5th, 7th, 9th and 11th find give
   the six, the 14th Human vision (the 15th: flying, explore.js). pairForFind(n): the pair the n-th find gives, or null (its postcard) */
const FIND_PAIRS = VIS.filter(i => i !== HUMAN && i !== START_GLASSES && i !== ATELIER), PAIR_AT = [1, 3, 5, 7, 9, 11], HUMAN_AT = 14;
export const pairForFind = n => { const k = PAIR_AT.indexOf(n); return k >= 0 ? (FIND_PAIRS[k] ?? null) : n === HUMAN_AT ? HUMAN : null; };
/* with n places found: every pair earned so far that isn't hers yet (an old save's too, quietly: never one taken away). The ones given now */
export function grantForFinds(n, quiet) { const out = []; for (let k = 1; k <= n; k++) { const i = pairForFind(k); if (i == null || i < 0 || UNLOCK.has(i)) continue; if (quiet) grantQuiet(i); else unlockGlasses(i); out.push(i); } return out; }
/* (2026-11-30) each pair dresses the HUD, the case, the prompts and people's words in its own way (index.html <style id="skins">): the key on <html data-skin> */
const SKIN = { 'NO GLASSES': 'pixel', 'NUIT CLAIRE': 'nuit', 'TOTAL ECLIPSE': 'eclipse', 'STARRY NIGHT': 'starry', 'LIGNE CLAIRE': 'ligne', 'MINUIT': 'minuit', 'WOODBLOCK': 'woodblock', 'HUMAN VISION': 'human', 'ATELIER': 'atelier' };/* (round 5: no glasses is the pixel look now, so it wears Pixel's skin) */
export function skinOf(i) { const st = STYLES[i]; if (i === SEASONS) return ['winter', 'spring', 'summer', 'fall'][ALT[i] || 0] || 'winter';/* (the Lab's Seasons keeps its four papers) */ if (!st || st.lab || st.og) return 'lab'; return SKIN[keyOf(st)] || 'dog'; }
export const glassesRefresh = () => paint();
export const glassesTitle = i => looks[i] && !STYLES[i].off ? (looks[i].none ? 'Bare eyes' : looks[i].title) : '';/* (a retired pair has no name to show) */

$('.x').addEventListener('click', e => { e.stopPropagation(); toggleSpecs(false); });
/* the skins that turn with the hour (Nuit claire's print, Ligne claire into Woodblock, Minuit): html.skday by day, as the look's own day share (core.js lookTOD) */
setInterval(() => { const L = TODS.look, day = L ? compMat.uniforms.lk.value.x > 0.5 : TOD.dayK > 0.5, h = document.documentElement; if (h.classList.contains('skday') !== day) h.classList.toggle('skday', day); if (G.open && looks[G.worn].phase) paint(); }, 1000);
/* the keys, the radio's way: numbers put a pair on, left / right step through them, Enter or the same number flips the look; the rest
   (WASD, Space, Shift, up and down) stay Miko's, so she walks on with the case open */
const uiBlocked = () => { const c = document.body.classList; return !G.open && (!c.contains('playing') || c.contains('menuon') || c.contains('pausemenu')); };
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (e.code === 'KeyI' && !window.__mikoFly && !uiBlocked() && !(S.busyCore ? S.busyCore() : S.busy && S.busy())) {/* (2026-12-13, the owner: learn-by-doing tips: the case opens from a nap, home.js busyCore) */ toggleSpecs(); e.stopImmediatePropagation(); return; }
  if (e.code === 'KeyQ' && G.open) { toggleSpecs(false); return; }
  if (!G.open) return;
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); }, dg = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
  if (e.code === 'Escape') { toggleSpecs(false); eat(); }
  else if (e.code === 'Tab') { if (S.dev) showFolder(G.f + (e.shiftKey ? -1 : 1)); eat(); }/* (glasses, Lab, OG, New, round again) */
  else if (dg) { const i = shown()[+dg[1]]; if (i !== undefined && !e.repeat) wear(i); eat(); }
  else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { const d = e.code === 'ArrowLeft' ? -1 : 1; wear(fo(G.worn) === G.f ? nextGlasses(d) : shown()[0]); eat(); }/* (from another folder, the first step puts on the first of this one) */
  else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) wear(G.worn); eat(); }
}, true);
paint();
