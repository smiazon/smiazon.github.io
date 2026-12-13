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

// ---------------------------------------------------------------- the paper itself, drawn once: stains, water, parks, every street traced in pencil, the folds
function drawBase() {
  const base = W.base = document.createElement('canvas'); base.width = CW; base.height = CH; const b = base.getContext('2d'), r = rng(1234);
  b.fillStyle = '#efe6d2'; b.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 2600; i++) { b.fillStyle = `rgba(${120 + r() * 60 | 0},${100 + r() * 40 | 0},${70 + r() * 30 | 0},${0.03 + r() * 0.04})`; b.fillRect(r() * CW, r() * CH, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 5; i++) { const x = r() * CW, y = r() * CH, rr = 60 + r() * 140, gr = b.createRadialGradient(x, y, rr * 0.2, x, y, rr); gr.addColorStop(0, 'rgba(160,120,60,.09)'); gr.addColorStop(1, 'rgba(160,120,60,0)'); b.fillStyle = gr; b.fillRect(x - rr, y - rr, rr * 2, rr * 2); }/* coffee */
  /* water and parks painted solid on their own sheets first, then washed on at once (no seams where the dabs overlap) */
  const wv = document.createElement('canvas'), pv = document.createElement('canvas'); wv.width = pv.width = CW; wv.height = pv.height = CH; const wg = wv.getContext('2d'), pg = pv.getContext('2d'); wg.fillStyle = '#6ea5c8'; pg.fillStyle = '#8cb46e';
  const st = 10; for (let x = XB[0]; x < XB[1]; x += st) for (let z = ZB[0]; z < ZB[1]; z += st) { const m = maskAt(x, z); if (m === M.WATER) wg.fillRect(MX(z) - 1, MY(x) - 1, st * SC + 2, st * SC + 2); else if (m === M.PARK) pg.fillRect(MX(z) - 0.5, MY(x) - 0.5, st * SC + 1, st * SC + 1); }
  b.filter = 'blur(1.5px)'; b.globalAlpha = 0.5; b.drawImage(wv, 0, 0); b.globalAlpha = 0.32; b.drawImage(pv, 0, 0); b.globalAlpha = 1; b.filter = 'none';
  b.lineCap = 'round'; for (let pass = 0; pass < 2; pass++) for (const rd of ROADS) { if (!rd.seg) continue; const big = (rd.w || 6) > 11; b.strokeStyle = pass ? 'rgba(60,50,40,0.55)' : 'rgba(60,50,40,0.22)'; b.lineWidth = (big ? 2.4 : 1.2) * (pass ? 1 : 1.9); b.beginPath();
    for (const sg of rd.seg) { const j = pass ? 0 : (r() - 0.5) * 1.6; b.moveTo(MX(sg.az) + j, MY(sg.ax) + j); b.lineTo(MX(sg.bz) + j, MY(sg.bx) + j); } b.stroke(); }
  b.strokeStyle = 'rgba(255,255,255,0.35)'; b.lineWidth = 3; for (const fx of [CW / 3, CW * 2 / 3]) { b.beginPath(); b.moveTo(fx, 0); b.lineTo(fx, CH); b.stroke(); } b.beginPath(); b.moveTo(0, CH / 2); b.lineTo(CW, CH / 2); b.stroke();
  b.strokeStyle = 'rgba(0,0,0,0.06)'; b.lineWidth = 2; for (const fx of [CW / 3 + 3, CW * 2 / 3 + 3]) { b.beginPath(); b.moveTo(fx, 0); b.lineTo(fx, CH); b.stroke(); }
}
const wrap = (g, txt, maxW) => { const words = txt.split(' '), out = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
function tape(g, x, y, a, w = 110) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(232,222,190,0.75)'; g.fillRect(-w / 2, -16, w, 32); g.strokeStyle = 'rgba(180,165,130,0.4)'; g.strokeRect(-w / 2, -16, w, 32); g.restore(); }
function card(g, x, y, w, h, a, bg, fn) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(-w / 2 + 5, -h / 2 + 7, w, h); g.fillStyle = bg; g.fillRect(-w / 2, -h / 2, w, h); fn(g, w, h); g.restore(); }

// ---------------------------------------------------------------- the news on top of it: notes, pins, string, cards
function redraw() {
  const g = W.g, prog = exploreProgress(), ids = foundIds(), r = rng(77); g.drawImage(W.base, 0, 0); W.pins = [];
  const hx = MX(APT.door ? APT.door[1] : APT.oz ?? 0), hy = MY(APT.door ? APT.door[0] : APT.ox ?? 0);/* (home: DOMO's street door on Wellington) */
  // the rumours: a pencil circle roughly where each unfound place is, a sticky note beside it
  for (const p of PLACES) { if (ids.includes(p.id)) continue; const x = MX(p.hz ?? p.z), y = MY(p.hx ?? p.x);
    g.save(); g.setLineDash([7, 6]); g.strokeStyle = 'rgba(70,60,50,0.65)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, 48 + r() * 10, 40 + r() * 8, r() * 3, 0, Math.PI * 2); g.stroke(); g.restore();
    const nx = x + (r() < 0.5 ? -1 : 1) * (70 + r() * 20), ny = y - 40 - r() * 30;
    card(g, nx, ny, 150, 104, (r() - 0.5) * 0.25, '#ffe680', (q, w, h) => { q.fillStyle = '#2a2a2a'; q.textAlign = 'center'; q.font = `bold 34px ${HAND}`; q.fillText('?', 0, -h / 2 + 34); q.font = `18px ${HAND}`; wrap(q, p.teaser, w - 18).slice(0, 3).forEach((l, i) => q.fillText(l, 0, -h / 2 + 58 + i * 19)); });
    W.pins.push({ x: nx, y: ny, r: 70, t: 'a rumour', d: p.teaser, found: false }); }
  // the red string, home first, then every place in the order Miko found it
  if (ids.length) { g.save(); g.strokeStyle = '#b81e28'; g.lineWidth = 3; g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.beginPath(); g.moveTo(hx, hy); let lx = hx, ly = hy;
    for (const id of ids) { const p = PLACES.find(q => q.id === id); if (p) { const x = MX(p.z), y = MY(p.x); g.quadraticCurveTo((lx + x) / 2 + 12, (ly + y) / 2 + 26, x, y); lx = x; ly = y; } }/* (a little slack in every span) */
    g.stroke(); g.restore(); }
  // home
  { g.save(); g.translate(hx, hy); g.fillStyle = '#d42a3a'; g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-15, 12); g.lineTo(-15, -4); g.lineTo(0, -18); g.lineTo(15, -4); g.lineTo(15, 12); g.closePath(); g.fill(); g.stroke();/* (a little house, drawn by hand) */
    g.fillStyle = '#fbf8f0'; g.fillRect(-4, 1, 8, 11); g.fillStyle = '#2a2a2a'; g.font = `bold 26px ${HAND}`; g.textAlign = 'center'; g.fillText('Home', 0, 40); g.restore();
    W.pins.push({ x: hx, y: hy, r: 30, t: 'Home', d: '650 Wellington · where the map lives', found: true }); }
  // the pins and their labels
  ids.forEach((id, i) => { const p = PLACES.find(q => q.id === id); if (!p) return; const x = MX(p.z), y = MY(p.x);
    card(g, x + 16, y + 30, Math.min(260, 40 + p.name.length * 11), 40, (r() - 0.5) * 0.2, '#fbf8f0', (q, w, h) => { q.fillStyle = '#1e1e22'; q.font = `20px ${HAND}`; q.textAlign = 'center'; q.fillText(`${i + 1}. ${p.name}`, 0, 7); });
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(x + 4, y + 5, 10, 0, Math.PI * 2); g.fill(); const pg = g.createRadialGradient(x - 3, y - 3, 1, x, y, 11); pg.addColorStop(0, '#ff8a8a'); pg.addColorStop(1, '#b81e28'); g.fillStyle = pg; g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill();
    W.pins.push({ x, y, r: 34, t: p.name, d: p.sub, found: true }); });
  // the first place to go (the opening of a new game): a red pencil ring round its rumour, drawn as the map opens
  if (W.target) { const p = PLACES.find(q => q.id === W.target); if (p && !ids.includes(p.id)) { const x = MX(p.hz ?? p.z), y = MY(p.hx ?? p.x), f = Math.min(1, W.ringT ?? 1);
    g.save(); g.strokeStyle = 'rgba(184,30,40,0.9)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k <= 64 * f * 1.15; k++) { const a = -1.9 + k / 64 * Math.PI * 2, rr = 64 + 7 * Math.sin(k * 0.37) + k * 0.12; const px = x + Math.cos(a) * rr * 1.12, py = y + Math.sin(a) * rr * 0.92; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); } }
  // the title card and the rewards card, taped up
  card(g, 230, 92, 400, 132, -0.03, '#fbf8f0', (q, w, h) => { q.fillStyle = '#1e1e22'; q.textAlign = 'left'; q.font = `bold 44px ${HAND}`; q.fillText("Miko's Montréal", -w / 2 + 22, -12); q.font = `24px ${HAND}`; q.fillStyle = '#b81e28';
    q.fillText(`${prog.found} of ${prog.total} places found`, -w / 2 + 24, 26); q.fillStyle = '#5a5a5a'; q.font = `17px ${HAND}`;  });
  tape(g, 90, 32, -0.4); tape(g, 380, 30, 0.3);
  card(g, CW - 210, 100, 360, 150, 0.04, '#eaf4fb', (q, w, h) => { q.textAlign = 'left'; q.font = `bold 24px ${HAND}`; q.fillStyle = '#1e2a3a'; q.fillText('what finding them brings', -w / 2 + 18, -h / 2 + 44);
    [[5, 'the telescope'], [7, 'a new radio station'], [15, 'something wonderful']].forEach(([k, t], i) => { const ok = prog.found >= k; q.font = `20px ${HAND}`; q.fillStyle = ok ? '#2a7a3a' : '#3a3a44'; q.fillText(`${ok ? '☑' : '☐'}  ${k} places → ${ok || k < 15 ? t : '???'}`, -w / 2 + 22, -h / 2 + 76 + i * 26); }); });
  tape(g, CW - 392, 26, 0.6, 80); tape(g, CW - 26, 30, -0.6, 80);
  tape(g, 40, CH - 40, 0.6, 90); tape(g, CW - 40, CH - 40, -0.6, 90);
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
#wallmap .tip b{display:block;font-size:24px}#wallmap .close{position:fixed;right:max(16px,3vw);bottom:3vh;font:600 11px var(--mk-sans);letter-spacing:.2em;color:#efe6d2;opacity:.7}`;
document.head.appendChild(css);
export function openWallMap() { if (W.open || !W.cv) return; if (W.target && !W.ringDone) W.ringT = 0; redraw(); W.open = true; setTimeout(ringIn, 450);
  const ov = W.ov = document.createElement('div'); ov.id = 'wallmap'; ov.appendChild(W.cv); const tip = W.tip = document.createElement('div'); tip.className = 'tip'; ov.appendChild(tip);
  const cl = document.createElement('div'); cl.className = 'close'; cl.innerHTML = '<b>C</b> leave'; ov.appendChild(cl);
  W.hov = false; setTimeout(() => { if (W.open && W.ov === ov && !W.hov && exploreProgress().found < exploreProgress().total) tipInto('wallmap-notes', cl, 'Hover a yellow note to read it', { touch: 'Touch a yellow note to read it', ms: 5000 }); }, 5000);/* (2026-12-13, the owner: learn-by-doing tips) the rumours only show on hover */ document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
  W.cv.onmousemove = e => { const rc = W.cv.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * CW, y = (e.clientY - rc.top) / rc.height * CH; let best = null, bd = 1e9;
    for (const p of W.pins) { const d = Math.hypot(p.x - x, p.y - y); if (d < p.r && d < bd) { bd = d; best = p; } }
    if (best) { if (!best.found) { W.hov = true; learn('wallmap-notes'); }/* (2026-12-13, the owner: learn-by-doing tips) */ tip.innerHTML = `<b>${best.t}</b>${best.d}`; tip.style.left = (e.clientX + 18) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; tip.style.opacity = 1; } else tip.style.opacity = 0; };
  ov.onclick = e => { if (e.target === ov) closeWallMap(); };
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} }
export function closeWallMap() { if (!W.open) return; W.open = false; dispatchEvent(new Event('miko-wallmap-closed')); const ov = W.ov; ov.classList.remove('on'); setTimeout(() => ov.remove(), 450); if (window.__mikoLock) window.__mikoLock(); }/* (2026-12-13, the owner: learn-by-doing tips) the mouse back to looking round, main.js */
addEventListener('keydown', e => { if (!W.open || S.menuOpen) return; if (['KeyX', 'KeyC', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyM'].includes(e.code)) { closeWallMap(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);

// ---------------------------------------------------------------- each frame at home: redraw when there's news, and on a fresh start point Miko at it once
export function updateWallMap(dt, indoor) {
  if (!W.cv) return; if (!indoor) { W.inT = 0; if (W.open) closeWallMap(); return; }
  const n = exploreProgress().found; if (n !== W.lastN) redraw();
  W.inT += dt; if (false) {/* (the old 'map in the bedroom' sentence: the new opening teaches the map with a single X instead) */ W.hinted = true; const m = document.getElementById('mode'); if (m) { m.textContent = 'the map in the bedroom marks where to look · walk up to it and press X'; m.style.opacity = 1; clearTimeout(m.__t); m.__t = setTimeout(() => m.style.opacity = 0, 5500); } }
}
addEventListener('miko-found', () => { if (W.cv) redraw(); });
