// ============================================================================
//  A4 (2026-12-05): a light web browser on both computers (flatpc.js), after the owner's own A4 (paper and ink, the book faces).
//  The page is a real iframe laid over the window's body while the app is open full-screen; the canvas under it (and so the monitor
//  in the room, which copies that canvas) shows a still of the same: the A4 frame and a page, or the new tab page.
//  One tab, its own back/forward (no history kept past the session, nothing in the saves). A site that won't be framed (a known list,
//  or nothing loaded in time) gets a card: open it in a real tab instead. Never proxied. Nothing is built or fetched until it opens;
//  the iframe goes on exit.
// ============================================================================
import { S } from '../core.js';

const SEARCH = 'https://marginalia-search.com/search?query=';/* (private, no tracking, lets itself be framed; DuckDuckGo won't) */
const SHORT = [['Wikipedia', 'https://en.wikipedia.org/wiki/Main_Page'], ['Montréal map', 'https://www.openstreetmap.org/export/embed.html?bbox=-73.625%2C45.48%2C-73.52%2C45.535&layer=mapnik'],
  ['Gutenberg', 'https://www.gutenberg.org/'], ['Internet Archive', 'https://archive.org/'], ['Wiktionary', 'https://en.wiktionary.org/wiki/Wiktionary:Main_Page'], ['Commons', 'https://commons.wikimedia.org/wiki/Main_Page']];
// sites that refuse a frame (X-Frame-Options / frame-ancestors, checked 2026-12-05): straight to the card
const NOFRAME = ['google.', 'youtube.com', 'youtu.be', 'github.com', 'reddit.com', 'duckduckgo.com', 'nasa.gov', 'bbc.com', 'bbc.co.uk', 'lemonde.fr', 'facebook.com', 'instagram.com', 'x.com', 'twitter.com', 'linkedin.com',
  'amazon.', 'netflix.com', 'startpage.com', 'brave.com', 'qwant.com', 'ecosia.org', 'mojeek.com', 'tiktok.com', 'spotify.com', 'apple.com', 'microsoft.com', 'stackoverflow.com'];
const PAPER = '#F3EEE4', SHEET = '#FBF8F1', INK = '#1F1C18', INK2 = '#5E584F', INK3 = '#978F82', HAIR = 'rgba(74,56,28,.13)', HAIR2 = 'rgba(74,56,28,.24)';
const SERIF = "'Crimson Text', 'EB Garamond', Georgia, serif", DISP = "'Cormorant Garamond', 'Crimson Text', Georgia, serif";
export const A4 = { url: '', hist: [], hi: -1, shown: false, root: null, fr: null, timer: 0, tick: 0, no: false, fonts: false };
let K = null;

// ---------------------------------------------------------------- the address: a web address, or words for the search page
function toUrl(s) { s = (s || '').trim(); if (!s) return null;
  if (/^https?:\/\//i.test(s)) { try { return new URL(s).href; } catch (e) { return null; } }
  if (!/\s/.test(s) && /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#].*)?$/i.test(s) && /\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(s)) return 'https://' + s;
  return SEARCH + encodeURIComponent(s); }
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
function refuses(u) { let h = '', p = ''; try { const q = new URL(u); h = q.hostname; p = q.pathname; } catch (e) { return true; }
  if (/(^|\.)openstreetmap\.org$/.test(h)) return !p.startsWith('/export/embed');/* (the map's embed page frames, the site doesn't) */
  return NOFRAME.some(d => d.endsWith('.') ? (h.startsWith(d) || h.includes('.' + d)) : (h === d || h.endsWith('.' + d))); }

// ---------------------------------------------------------------- the view (built on first open)
const CSS = `
#a4{position:absolute;display:flex;flex-direction:column;background:${PAPER};color:${INK};font-family:${SERIF};opacity:0;transition:opacity .18s ease;user-select:text;-webkit-user-select:text;touch-action:auto;overflow:hidden}
#a4.in{opacity:1}#a4[hidden]{display:none!important}#a4 *{box-sizing:border-box;margin:0}
#a4 .bar{display:flex;align-items:center;gap:.25em;height:2.75em;padding:0 .6em;border-bottom:1px solid ${HAIR};flex:none}
#a4 button{font:inherit;color:${INK2};background:none;border:0;border-radius:999px;height:2em;min-width:2em;padding:0 .45em;display:flex;align-items:center;justify-content:center;cursor:pointer}
#a4 button:hover{background:rgba(74,56,28,.065);color:${INK}}#a4 button:disabled{opacity:.35;pointer-events:none}
#a4 svg{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#a4 form{flex:1;min-width:0;margin:0 .4em}
#a4 input{width:100%;font:400 1.1em/1 ${SERIF};letter-spacing:.01em;color:${INK};background:${SHEET};border:1px solid ${HAIR};border-radius:999px;height:1.95em;padding:0 1em;outline:none}
#a4 input:focus{border-color:${HAIR2}}#a4 input::placeholder{color:${INK3}}
#a4 .bar input{text-align:center}#a4 .bar input:focus{text-align:left}
#a4 .ex{font-size:.95em;padding:0 .8em;border:1px solid ${HAIR}}
#a4 .pg{position:relative;flex:1;min-height:0}
#a4 iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}
#a4 .nt,#a4 .no{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.1em;padding:1em}
#a4 .ck{font:300 4.6em/1 ${DISP};letter-spacing:.01em}
#a4 .nt form{flex:none;width:min(30em,80%);margin:0}#a4 .nt input{height:2.4em;font-size:1.15em;text-align:left}
#a4 .sc{display:flex;flex-wrap:wrap;justify-content:center;gap:.5em 1em;margin-top:.6em;max-width:48em}
#a4 .sc button{flex-direction:column;height:auto;border-radius:.5em;padding:.5em .4em;gap:.35em;width:6.4em;color:${INK}}
#a4 .sc i{font:italic 400 1.35em/1 ${DISP};width:1.9em;height:1.9em;border-radius:50%;border:1px solid ${HAIR2};background:${SHEET};display:flex;align-items:center;justify-content:center}
#a4 .sc span{font-size:.92em;white-space:nowrap}
#a4 .no p{font:italic 400 1.5em/1.2 ${DISP}}#a4 .no .op{border:1px solid ${HAIR2};color:${INK};padding:0 1em;height:2.2em}
#a4 [hidden]{display:none!important}
`;
const ICO = { back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', fwd: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', reload: '<path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4.5V8h-3.5"/>',
  home: '<path d="M4.5 11 12 4.5l7.5 6.5"/><path d="M6.5 9.5V19h11V9.5"/>', out: '<path d="M13.5 5H19v5.5"/><path d="M19 5l-8 8"/><path d="M17 14v4.5H5.5V7H10"/>' };
const btn = (a, t) => `<button type="button" data-a="${a}" title="${t}"><svg viewBox="0 0 24 24">${ICO[a]}</svg></button>`;
function build() { if (A4.root) return; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  if (!A4.fonts) { A4.fonts = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;0,600;1,400&family=Cormorant+Garamond:ital,wght@0,300;0,400;1,400&display=swap'; document.head.appendChild(l); }
  const R = A4.root = document.createElement('div'); R.id = 'a4';
  R.innerHTML = `<div class="bar">${btn('back', 'Back')}${btn('fwd', 'Forward')}${btn('reload', 'Reload')}${btn('home', 'Home')}<form class="af"><input class="ad" spellcheck="false" autocomplete="off" placeholder="Search or address"></form>${btn('out', 'Open in a new tab')}<button type="button" class="ex" data-a="exit">Exit</button></div>
    <div class="pg"><div class="nt"><div class="ck"></div><form class="sf"><input class="sq" spellcheck="false" autocomplete="off" placeholder="Search or address"></form><div class="sc">${SHORT.map(([n], i) => `<button type="button" data-s="${i}"><i>${n[0]}</i><span>${n}</span></button>`).join('')}</div></div>
    <div class="no" hidden><p>This site can't open here.</p><button type="button" class="op" data-a="out">Open in a new tab</button></div></div>`;
  const $ = s => R.querySelector(s); A4.ad = $('.ad'); A4.sq = $('.sq'); A4.nt = $('.nt'); A4.nob = $('.no'); A4.pg = $('.pg'); A4.ck = $('.ck');
  // where the window's body sits on the 960×540 desktop, over the canvas (the .scr frame has 9 px of bezel)
  const { WX, BY, WW, BH, LW, LH } = K, pc = (v, L) => `calc(9px + (100% - 18px) * ${v / L})`;
  Object.assign(R.style, { left: pc(WX, LW), top: pc(BY + 1, LH), width: `calc((100% - 18px) * ${WW / LW})`, height: `calc((100% - 18px) * ${(BH - 1) / LH})` });
  R.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) e.preventDefault(); });/* (a button keeps the focus where it was) */
  R.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) { nav(SHORT[b.dataset.s][1]); return; } const a = b.dataset.a;
    if (a === 'back') step(-1); else if (a === 'fwd') step(1); else if (a === 'reload') { if (A4.url) load(A4.url); } else if (a === 'home') nav(''); else if (a === 'out') { if (A4.url) window.open(A4.url, '_blank', 'noopener,noreferrer'); } else if (a === 'exit') K.close(); });
  R.addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'), u = toUrl(i.value); if (!u) return; i.blur(); nav(u); });
  for (const t of ['keydown', 'keyup', 'keypress']) R.addEventListener(t, e => { if (e.code !== 'Escape') e.stopPropagation(); });/* (typing: the field's alone, never Miko's or the game's) */
  A4.ad.addEventListener('focus', () => A4.ad.select()); A4.ad.addEventListener('blur', () => { A4.ad.value = A4.url; });
  K.VIEW.querySelector('.scr').appendChild(R); }
function fit() { if (!A4.root) return; const w = parseFloat(K.CV.style.width) || K.LW; A4.root.style.fontSize = (w / K.LW * 13).toFixed(2) + 'px'; }
addEventListener('resize', () => { if (A4.shown) setTimeout(fit, 0); });/* (after flatpc's sizeView) */

// ---------------------------------------------------------------- going places
function nav(u) { if (u === A4.url && u) return; A4.hist.length = A4.hi + 1; A4.hist.push(u); A4.hi = A4.hist.length - 1; load(u); }
function step(d) { const i = A4.hi + d; if (i < 0 || i >= A4.hist.length) return; A4.hi = i; load(A4.hist[i]); }
function drop() { clearTimeout(A4.timer); if (A4.fr) { A4.fr.src = 'about:blank'; A4.fr.remove(); A4.fr = null; } }
function load(u) { drop(); A4.url = u; A4.no = false; K.PC.dirty = true; if (!A4.root) return; A4.ad.value = u; A4.nt.hidden = !!u; A4.nob.hidden = true;
  if (u && refuses(u)) { A4.no = true; A4.nob.hidden = false; } else if (u) { const f = A4.fr = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups'); f.referrerPolicy = 'no-referrer'; f.setAttribute('allow', ''); f.title = host(u);
    f.addEventListener('load', () => clearTimeout(A4.timer)); A4.timer = setTimeout(() => { if (A4.fr === f) { drop(); A4.no = true; A4.nob.hidden = false; K.PC.dirty = true; } }, 12000);/* (nothing in time: the card) */
    f.src = u; A4.pg.appendChild(f); }/* (a fresh frame per address: no entries in the game page's own history) */
  syncBar(); if (!u && A4.shown) A4.sq.focus(); }
function syncBar() { const q = s => A4.root.querySelector(`[data-a="${s}"]`); q('back').disabled = A4.hi <= 0; q('fwd').disabled = A4.hi >= A4.hist.length - 1; q('reload').disabled = !A4.url || A4.no; q('out').disabled = !A4.url; A4.sq.value = ''; }
function clockTick() { if (A4.ck) { const s = K.clock(); if (A4.ck.textContent !== s) A4.ck.textContent = s; } }

function show() { if (A4.shown) return; build(); A4.shown = true; fit(); A4.root.hidden = false; clockTick(); A4.tick = setInterval(clockTick, 1000); load(A4.url); requestAnimationFrame(() => A4.root && A4.root.classList.add('in')); }
function hide() { if (!A4.shown) return; A4.shown = false; drop(); clearInterval(A4.tick); if (A4.root) { A4.root.classList.remove('in'); A4.root.hidden = true; if (A4.root.contains(document.activeElement)) document.activeElement.blur(); } }

// Esc while it's up: back to the desktop (before the game's menu sees it; in the page's own frame it's the page's)
addEventListener('keydown', e => { if (!A4.shown || S.menuOpen || e.code !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); K.close(); }, true);

// ---------------------------------------------------------------- the still, on the canvas under it (and on the room's monitor)
function still(c) { const { WX, BY, WW, BH, txt, rr, ell } = K, y0 = BY + 1, X = WX + WW / 2; c.fillStyle = PAPER; c.fillRect(WX, y0, WW, BH - 1);
  c.fillStyle = HAIR; c.fillRect(WX, y0 + 36, WW, 1); c.strokeStyle = INK2; c.lineWidth = 1.6; c.lineCap = 'round'; c.lineJoin = 'round';
  [[14, -1], [40, 1]].forEach(([dx, s]) => { const x = WX + dx + 6, y = y0 + 18; c.beginPath(); c.moveTo(x - 3 * s, y - 6); c.lineTo(x + 3 * s, y); c.lineTo(x - 3 * s, y + 6); c.stroke(); });
  c.beginPath(); c.arc(WX + 74, y0 + 18, 6, -0.3, PI * 1.55); c.stroke(); c.beginPath(); c.moveTo(WX + 96, y0 + 18); c.lineTo(WX + 104, y0 + 11); c.lineTo(WX + 112, y0 + 18); c.moveTo(WX + 98, y0 + 17); c.lineTo(WX + 98, y0 + 25); c.lineTo(WX + 110, y0 + 25); c.lineTo(WX + 110, y0 + 17); c.stroke();
  c.fillStyle = SHEET; c.strokeStyle = HAIR; c.lineWidth = 1; rr(c, WX + 132, y0 + 6, WW - 250, 25, 12.5); c.fill(); c.stroke(); txt(c, A4.url ? host(A4.url) : 'Search or address', WX + 132 + (WW - 250) / 2, y0 + 19, `400 14px ${SERIF}`, A4.url ? INK : INK3, 'center');
  rr(c, WX + WW - 62, y0 + 6, 50, 25, 12.5); c.stroke(); txt(c, 'Exit', WX + WW - 37, y0 + 19, `400 13px ${SERIF}`, INK2, 'center');
  const top = y0 + 37, H = BH - 38;
  if (!A4.url) { txt(c, K.clock(), X, top + H * 0.3, `300 60px ${DISP}`, INK, 'center'); c.fillStyle = SHEET; c.strokeStyle = HAIR; rr(c, X - 195, top + H * 0.3 + 52, 390, 34, 17); c.fill(); c.stroke(); txt(c, 'Search or address', X - 178, top + H * 0.3 + 69, `400 15px ${SERIF}`, INK3);
    SHORT.forEach(([n], i) => { const x = X + (i - 2.5) * 96, y = top + H * 0.3 + 130; c.fillStyle = SHEET; c.strokeStyle = HAIR2; ell(c, x, y, 16, 16); c.fill(); c.stroke(); txt(c, n[0], x, y + 1, `italic 400 18px ${DISP}`, INK, 'center'); txt(c, n, x, y + 32, `400 12px ${SERIF}`, INK, 'center'); }); return; }
  if (A4.no) { txt(c, "This site can't open here.", X, top + H * 0.45, `italic 400 22px ${DISP}`, INK, 'center'); c.strokeStyle = HAIR2; rr(c, X - 75, top + H * 0.45 + 24, 150, 30, 15); c.stroke(); txt(c, 'Open in a new tab', X, top + H * 0.45 + 39, `400 14px ${SERIF}`, INK, 'center'); return; }
  // a page, browsing: a white sheet, a title, a picture, lines of text (an iframe can't be drawn into WebGL)
  c.fillStyle = '#fff'; c.fillRect(WX, top, WW, H); const L = WX + 70; txt(c, host(A4.url), L, top + 40, `600 26px ${SERIF}`, INK); c.fillStyle = HAIR; c.fillRect(L, top + 62, WW - 140, 1);
  c.fillStyle = '#d9d2c3'; c.fillRect(WX + WW - 70 - 210, top + 80, 210, 140); c.fillStyle = '#b9c7b0'; c.beginPath(); c.moveTo(WX + WW - 280, top + 220); c.lineTo(WX + WW - 215, top + 150); c.lineTo(WX + WW - 170, top + 190); c.lineTo(WX + WW - 130, top + 160); c.lineTo(WX + WW - 70, top + 220); c.fill();
  c.fillStyle = 'rgba(31,28,24,.16)'; for (let i = 0; i < 16; i++) { const y = top + 84 + i * 21, w = (y < top + 230 ? WW - 380 : WW - 140) * (i % 5 === 4 ? 0.55 : 0.92 + (i * 37 % 7) / 100); if (y > top + H - 14) break; c.fillRect(L, y, w, 7); } }
const PI = Math.PI;
export function a4Icon(c, x, y, s) { c.fillStyle = PAPER; c.fillRect(x, y, s, s); const g = c.createRadialGradient(x + s * 0.36, y + s * 0.3, s * 0.02, x + s * 0.5, y + s * 0.5, s * 0.36);
  g.addColorStop(0, '#9ad8ff'); g.addColorStop(0.35, '#a64dff'); g.addColorStop(0.75, '#d62bd0'); g.addColorStop(1, '#8a2be2'); c.fillStyle = g; c.beginPath(); c.arc(x + s * 0.5, y + s * 0.5, s * 0.34, 0, PI * 2); c.fill();
  const o = c.createRadialGradient(x + s * 0.64, y + s * 0.68, 0, x + s * 0.64, y + s * 0.68, s * 0.16); o.addColorStop(0, 'rgba(245,150,60,.9)'); o.addColorStop(1, 'rgba(245,150,60,0)'); c.fillStyle = o; c.beginPath(); c.arc(x + s * 0.5, y + s * 0.5, s * 0.34, 0, PI * 2); c.fill(); }/* (the A4's orb) */

// ---------------------------------------------------------------- the app, as flatpc.js runs them
export function a4App(kit) { K = kit; return {
  draw(c) { still(c); if (c === K.CX && K.PC.open && !A4.shown) show(); },/* (drawn live: the real page goes up over it) */
  open() { A4.url = ''; A4.hist = ['']; A4.hi = 0; },
  close() { hide(); A4.url = ''; A4.hist = []; A4.hi = -1; },/* (shut: nothing kept) */
  leave() { hide(); },/* (Miko gets up: the monitor keeps the still, the frame goes) */
  owns: e => A4.shown && !!e.target && !!e.target.closest && !!e.target.closest('#a4'),
  key(e) { const k = e.code; if ((k === 'Enter' || k === 'KeyX' || k === 'KeyL' || k === 'Slash' || k === 'NumpadEnter') && !e.repeat && A4.root) (A4.url ? A4.ad : A4.sq).focus(); },
  hint: () => 'enter go · esc close' }; }
try { window.__mikoA4 = { A4, toUrl, refuses, nav }; } catch (e) {}/* (for tests) */
