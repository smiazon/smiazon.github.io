// ============================================================================
//  Miko's progress: what he's done (time out, distance walked, barks, photos, events seen, places found and when),
//  the six main achievements and their enamel-pin badges, the photo album, and the collectibles shelf (slots only for now).
// ============================================================================
import { S } from './core.js';
import { sfx } from './audio.js';

const KEY = 'miko.progress.v2';
export const STATS = { time: 0, dist: 0, barks: 0, photos: 0, events: [], found: [], ach: {}, telescope: false, since: Date.now() };
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.assign(STATS, s); if (!Array.isArray(STATS.events)) STATS.events = []; if (!Array.isArray(STATS.found)) STATS.found = []; if (!STATS.ach || typeof STATS.ach !== 'object') STATS.ach = {}; } catch (e) {}
// a new game: everything back to the first night (the album too)
export function resetProgress() { for (const k of Object.keys(STATS)) delete STATS[k]; Object.assign(STATS, { time: 0, dist: 0, barks: 0, photos: 0, events: [], found: [], ach: {}, telescope: false, since: Date.now() }); ALBUM.length = 0; }
let saveT = 0; export function saveProgress() { try { localStorage.setItem(KEY, JSON.stringify(STATS)); } catch (e) {} }

// ---------------------------------------------------------------- the six main achievements
export const ACH = [
  { id: 'first',   name: 'First Sniff',       desc: 'First place',              shape: 'hex',    c0: '#7fb3a2', c1: '#1f4a44', icon: 'paw' },
  { id: 'scope',   name: 'Stargazer',         desc: '5 places',  shape: 'circle', c0: '#4f72b8', c1: '#13234a', icon: 'scope' },
  { id: 'radio',   name: 'On the Air',        desc: '7 places',     shape: 'shield', c0: '#cf7a4a', c1: '#5a2414', icon: 'waves' },
  { id: 'shutter', name: 'Shutterbug',        desc: '10 photos',              shape: 'square', c0: '#b0505a', c1: '#3e1018', icon: 'camera' },
  { id: 'scene',   name: 'Scene Kid',         desc: '5 shows',    shape: 'ticket', c0: '#5f8a5e', c1: '#16301e', icon: 'mic' },
  { id: 'heart',   name: 'Montréal by Heart', desc: 'All 15 places',                  shape: 'star',   c0: '#e6bb66', c1: '#6a4510', icon: 'fleur' },
  /* (2026-12-27, the owner: "create these achievements": the dream world, every console game, every console trophy) */
  { id: 'dream',   name: 'Dream World',       desc: 'Fell asleep and went in',        shape: 'circle', c0: '#9a86c8', c1: '#2a1e4e', icon: 'moon' },
  { id: 'shelf',   name: 'Whole Shelf',       desc: 'Every console game played',      shape: 'square', c0: '#6fa8b8', c1: '#16323e', icon: 'pad' },
  { id: 'limitless', name: 'Limitless',       desc: 'Every console trophy',           shape: 'star',   c0: '#f0d9a0', c1: '#5a4a1e', icon: 'crown' },
];
export const achieved = id => !!STATS.ach[id];
export function achieve(id) { if (STATS.ach[id]) return false; const a = ACH.find(q => q.id === id); if (!a) return false; STATS.ach[id] = Date.now(); saveProgress(); toastAch(a); dispatchEvent(new CustomEvent('miko-ach', { detail: id })); return true; }

// ---------------------------------------------------------------- the collectibles shelf: six slots, to be placed in the world later
export const COLLECTIBLES = [
  { id: 'c1', name: '???', hint: 'somewhere in Old Montréal' }, { id: 'c2', name: '???', hint: 'somewhere by the water' }, { id: 'c3', name: '???', hint: 'somewhere up high' },
  { id: 'c4', name: '???', hint: 'somewhere underground' }, { id: 'c5', name: '???', hint: 'somewhere loud' }, { id: 'c6', name: '???', hint: 'somewhere quiet' },
];
export const collected = id => !!(STATS.col && STATS.col[id]);
export function collect(id) { STATS.col = STATS.col || {}; if (STATS.col[id]) return false; STATS.col[id] = Date.now(); saveProgress(); return true; }

// ---------------------------------------------------------------- what's been done
export function markFound(id) { if (!STATS.found.find(f => f.id === id)) { STATS.found.push({ id, t: Date.now(), tp: Math.round(STATS.time) }); saveProgress(); } }
export function markEvent(id) { if (STATS.events.includes(id)) return false; STATS.events.push(id); saveProgress(); if (STATS.events.length >= 5) achieve('scene'); return true; }
let lx = null, lz = null;
export function tickStats(dt, pos, flying) {
  STATS.time += dt; if (lx !== null && !flying) { const d = Math.hypot(pos.x - lx, pos.z - lz); if (d < 4) STATS.dist += d; }/* (a teleport or a metro ride isn't walking) */ lx = pos.x; lz = pos.z;
  saveT -= dt; if (saveT <= 0) { saveT = 10; saveProgress(); } }
export const countBark = () => { STATS.barks++; };

// ---------------------------------------------------------------- the photo album (small JPEGs, newest first, kept in the browser)
const AKEY = 'miko.album';
export let ALBUM = []; try { ALBUM = JSON.parse(localStorage.getItem(AKEY) || '[]'); if (!Array.isArray(ALBUM)) ALBUM = []; } catch (e) { ALBUM = []; }
export function addPhoto(img, where) { ALBUM.unshift({ t: Date.now(), img, where }); while (ALBUM.length > 30) ALBUM.pop(); for (;;) { try { localStorage.setItem(AKEY, JSON.stringify(ALBUM)); break; } catch (e) { if (ALBUM.length <= 1) break; ALBUM.pop(); } }
  STATS.photos++; saveProgress(); if (STATS.photos >= 10) achieve('shutter'); }
export function deletePhoto(i) { ALBUM.splice(i, 1); try { localStorage.setItem(AKEY, JSON.stringify(ALBUM)); } catch (e) {} }

// ---------------------------------------------------------------- badges: enamel pins — a shaped plate, a gold rim, a pictogram, a shine
function shapePath(g, shape, R) {
  g.beginPath();
  if (shape === 'hex') { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 - Math.PI / 2; g.lineTo(Math.cos(a) * R, Math.sin(a) * R); } }
  else if (shape === 'circle') g.arc(0, 0, R * 0.94, 0, 7);
  else if (shape === 'shield') { g.moveTo(-R * 0.82, -R * 0.78); g.lineTo(R * 0.82, -R * 0.78); g.lineTo(R * 0.82, -R * 0.05); g.quadraticCurveTo(R * 0.78, R * 0.62, 0, R * 0.98); g.quadraticCurveTo(-R * 0.78, R * 0.62, -R * 0.82, -R * 0.05); }
  else if (shape === 'square') { const r = R * 0.22, s = R * 0.8; g.moveTo(-s + r, -s); g.arcTo(s, -s, s, s, r); g.arcTo(s, s, -s, s, r); g.arcTo(-s, s, -s, -s, r); g.arcTo(-s, -s, s, -s, r); }
  else if (shape === 'ticket') { const w = R * 0.95, h = R * 0.66; g.moveTo(-w, -h); g.lineTo(w, -h); g.lineTo(w, -h * 0.3); g.arc(w, 0, h * 0.3, -Math.PI / 2, Math.PI / 2, true); g.lineTo(w, h); g.lineTo(-w, h); g.lineTo(-w, h * 0.3); g.arc(-w, 0, h * 0.3, Math.PI / 2, -Math.PI / 2, true); }
  else if (shape === 'star') { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, r = k % 2 ? R * 0.72 : R; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
  g.closePath(); }
function icon(g, kind, R, col) {
  g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'paw') { g.beginPath(); g.ellipse(0, R * 0.18, R * 0.26, R * 0.21, 0, 0, 7); g.fill(); for (const [x, y, r] of [[-0.3, -0.12, 0.1], [-0.11, -0.3, 0.11], [0.11, -0.3, 0.11], [0.3, -0.12, 0.1]]) { g.beginPath(); g.ellipse(x * R, y * R, r * R, r * R * 1.25, x * 0.8, 0, 7); g.fill(); } }
  else if (kind === 'scope') { g.lineWidth = R * 0.07; g.save(); g.rotate(-0.55); g.fillRect(-R * 0.5, -R * 0.1, R * 0.62, R * 0.2); g.fillRect(R * 0.1, -R * 0.14, R * 0.36, R * 0.28); g.fillRect(-R * 0.62, -R * 0.07, R * 0.14, R * 0.14); g.restore(); g.beginPath(); g.moveTo(0, R * 0.08); g.lineTo(-R * 0.25, R * 0.55); g.moveTo(0, R * 0.08); g.lineTo(R * 0.25, R * 0.55); g.moveTo(0, R * 0.08); g.lineTo(0, R * 0.55); g.stroke();
    for (const [x, y, s] of [[0.42, -0.5, 0.09], [0.6, -0.15, 0.06], [-0.5, -0.45, 0.07]]) { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? s * R * 0.35 : s * R; g.lineTo(x * R + Math.cos(a) * r, y * R + Math.sin(a) * r); } g.fill(); } }
  else if (kind === 'waves') { g.fillRect(-R * 0.08, -R * 0.05, R * 0.16, R * 0.6); g.beginPath(); g.arc(0, -R * 0.12, R * 0.12, 0, 7); g.fill(); g.lineWidth = R * 0.08; for (const r of [0.28, 0.46, 0.64]) { g.beginPath(); g.arc(0, -R * 0.12, r * R, -2.4, -0.74); g.stroke(); } }
  else if (kind === 'camera') { const w = R * 0.62, h = R * 0.42; g.beginPath(); g.roundRect ? g.roundRect(-w, -h + R * 0.06, w * 2, h * 2, R * 0.1) : g.rect(-w, -h + R * 0.06, w * 2, h * 2); g.fill(); g.fillRect(-R * 0.22, -h - R * 0.08, R * 0.44, R * 0.16); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, R * 0.08, R * 0.25, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(0, R * 0.08, R * 0.15, 0, 7); g.fill(); }
  else if (kind === 'mic') { g.beginPath(); g.ellipse(0, -R * 0.28, R * 0.17, R * 0.24, 0, 0, 7); g.fill(); g.lineWidth = R * 0.07; g.beginPath(); g.arc(0, -R * 0.16, R * 0.28, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.moveTo(0, R * 0.12); g.lineTo(0, R * 0.42); g.moveTo(-R * 0.2, R * 0.44); g.lineTo(R * 0.2, R * 0.44); g.stroke();
    for (const sd of [-1, 1]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? R * 0.04 : R * 0.1; g.lineTo(sd * R * 0.52 + Math.cos(a) * r, -R * 0.38 + Math.sin(a) * r); } g.fill(); } }
  else if (kind === 'moon') { g.beginPath(); g.arc(-R * 0.04, 0, R * 0.46, 0.9, 5.4); g.arc(R * 0.18, -R * 0.06, R * 0.36, 5.0, 1.25, true); g.closePath(); g.fill(); for (const [x, y, r] of [[0.36, -0.36, 0.08], [0.5, 0.02, 0.05], [0.28, 0.34, 0.06]]) { g.beginPath(); g.arc(x * R, y * R, r * R, 0, 7); g.fill(); } }
  else if (kind === 'pad') { g.beginPath(); g.moveTo(-R * 0.34, -R * 0.28); g.lineTo(R * 0.34, -R * 0.28); g.bezierCurveTo(R * 0.66, -R * 0.26, R * 0.72, R * 0.4, R * 0.5, R * 0.42); g.bezierCurveTo(R * 0.36, R * 0.43, R * 0.3, R * 0.16, R * 0.16, R * 0.16); g.lineTo(-R * 0.16, R * 0.16); g.bezierCurveTo(-R * 0.3, R * 0.16, -R * 0.36, R * 0.43, -R * 0.5, R * 0.42); g.bezierCurveTo(-R * 0.72, R * 0.4, -R * 0.66, -R * 0.26, -R * 0.34, -R * 0.28); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.fillRect(-R * 0.42, -R * 0.09, R * 0.24, R * 0.08); g.fillRect(-R * 0.34, -R * 0.17, R * 0.08, R * 0.24); for (const [x, y] of [[0.24, -0.11], [0.38, 0]]) { g.beginPath(); g.arc(x * R, y * R, R * 0.06, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  else if (kind === 'crown') { g.beginPath(); g.moveTo(-R * 0.5, R * 0.24); g.lineTo(-R * 0.56, -R * 0.24); g.lineTo(-R * 0.25, R * 0.02); g.lineTo(0, -R * 0.42); g.lineTo(R * 0.25, R * 0.02); g.lineTo(R * 0.56, -R * 0.24); g.lineTo(R * 0.5, R * 0.24); g.closePath(); g.fill(); g.fillRect(-R * 0.5, R * 0.3, R, R * 0.1); for (const [x, y] of [[-0.56, -0.3], [0, -0.48], [0.56, -0.3]]) { g.beginPath(); g.arc(x * R, y * R, R * 0.07, 0, 7); g.fill(); } }
  else if (kind === 'fleur') { g.beginPath(); g.moveTo(0, -R * 0.58); g.bezierCurveTo(R * 0.2, -R * 0.35, R * 0.16, -R * 0.08, 0, R * 0.12); g.bezierCurveTo(-R * 0.16, -R * 0.08, -R * 0.2, -R * 0.35, 0, -R * 0.58); g.fill();
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * R * 0.06, R * 0.02); g.bezierCurveTo(sd * R * 0.2, -R * 0.38, sd * R * 0.62, -R * 0.3, sd * R * 0.5, -R * 0.02); g.bezierCurveTo(sd * R * 0.42, R * 0.16, sd * R * 0.2, R * 0.1, sd * R * 0.12, R * 0.2); g.fill(); }
    g.fillRect(-R * 0.36, R * 0.16, R * 0.72, R * 0.1); g.beginPath(); g.moveTo(-R * 0.08, R * 0.26); g.lineTo(R * 0.08, R * 0.26); g.lineTo(0, R * 0.56); g.fill(); }
  g.restore(); }
export function drawBadge(c, a, on) {
  const g = c.getContext('2d'), W = c.width, R = W * 0.42; g.clearRect(0, 0, W, W); g.save(); g.translate(W / 2, W / 2);
  g.save(); g.translate(0, W * 0.025); shapePath(g, a.shape, R * 1.06); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(); g.restore();/* drop shadow */
  shapePath(g, a.shape, R * 1.06); const rim = g.createLinearGradient(-R, -R, R, R); if (on) { rim.addColorStop(0, '#fff3c0'); rim.addColorStop(0.35, '#e0b048'); rim.addColorStop(0.7, '#8a5a18'); rim.addColorStop(1, '#f0cc70'); } else { rim.addColorStop(0, '#9a9a9a'); rim.addColorStop(1, '#4a4a4a'); } g.fillStyle = rim; g.fill();
  shapePath(g, a.shape, R * 0.92); const en = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * 1.1); en.addColorStop(0, on ? a.c0 : '#5a5a5e'); en.addColorStop(1, on ? a.c1 : '#2a2a2e'); g.fillStyle = en; g.fill();
  g.save(); shapePath(g, a.shape, R * 0.92); g.clip(); g.globalAlpha = on ? 0.18 : 0.08; g.strokeStyle = '#fff'; g.lineWidth = R * 0.02; for (let r = R * 0.2; r < R * 1.3; r += R * 0.16) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.restore();/* guilloché rings */
  icon(g, a.icon, R * 0.86, on ? '#fff8e8' : '#8a8a8e');
  if (on) { g.save(); shapePath(g, a.shape, R * 0.92); g.clip(); const sh = g.createLinearGradient(-R, -R, R * 0.2, R * 0.2); sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(0.45, 'rgba(255,255,255,.08)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); }
  g.restore(); }

// ---------------------------------------------------------------- the "achievement unlocked" banner
let tEl = null, tT = null;
function toastAch(a) {
  if (!tEl) { tEl = document.createElement('div'); tEl.id = 'achtoast'; tEl.innerHTML = '<canvas width="128" height="128"></canvas><div><div class="k">Achievement</div><div class="n"></div><div class="d"></div></div>'; document.body.appendChild(tEl);
    const css = document.createElement('style'); css.textContent = `#achtoast{position:fixed;left:50%;top:16px;transform:translate(-50%,-160%);display:flex;align-items:center;gap:14px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:10px 20px 10px 10px;background:var(--mk-ink-solid,rgba(11,12,16,.95));backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border:1px solid var(--mk-hair,rgba(255,255,255,.13));border-top:2px solid var(--mk-gold,#ffd27a);border-radius:var(--mk-radius,4px);box-shadow:var(--mk-shadow);z-index:40;transition:transform .6s cubic-bezier(.2,1.1,.35,1);pointer-events:none;font-family:var(--mk-sans,sans-serif);color:var(--mk-cream,#f1f0ec)}
#achtoast.on{transform:translate(-50%,0)}#achtoast canvas{flex:0 0 auto;width:56px;height:56px;filter:drop-shadow(0 4px 10px rgba(0,0,0,.35))}#achtoast>div{min-width:0}#achtoast .k{font:600 10px var(--mk-sans,sans-serif);letter-spacing:.24em;color:var(--mk-gold,#ffd27a)}#achtoast .n{font:800 20px/1.1 var(--mk-sans,sans-serif);letter-spacing:-.02em;margin-top:4px}#achtoast .d{font:400 12px/1.4 var(--mk-sans,sans-serif);color:var(--mk-muted,rgba(241,240,236,.6));margin-top:2px}
#achtoast.on canvas{animation:achspin 1.1s cubic-bezier(.2,1.2,.4,1)}@keyframes achspin{0%{transform:rotateY(180deg) scale(.4)}100%{transform:none}}`; document.head.appendChild(css); }
  drawBadge(tEl.querySelector('canvas'), a, true); tEl.querySelector('.n').textContent = a.name; tEl.querySelector('.d').textContent = a.desc;
  const show = () => { tEl.classList.remove('on'); void tEl.offsetWidth; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => tEl.classList.remove('on'), 5200); try { sfx('unlock'); } catch (e) {} };
  /* one message at a time: after a discovery card (not over it), and never over the map, the ESC menu or the main menu: it waits for them to close */
  const busy = () => { const c = document.body.classList, m = document.getElementById('map'); return c.contains('discovering') || c.contains('pausemenu') || c.contains('menuon') || !!(m && m.classList.contains('open')); };
  const when = () => { if (busy()) setTimeout(when, 600); else show(); };
  if (document.body.classList.contains('discovering')) setTimeout(when, 6800); else when(); }
void S;
