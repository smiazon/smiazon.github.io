// ============================================================================
//  A4 (2026-12-05): a light web browser on both computers (flatpc.js), after the owner's own A4.
//  The page is a real iframe laid over the window's card while the app is open full-screen; the canvas under it (and so the monitor
//  in the room, which copies that canvas) shows a still of a page. Round 2 (2026-12-27, liquid glass): everything else is drawn on the canvas
//  with the kit (glass.js): the new tab is a painting filling the window, the hour, one search pill, six places, all glass over the picture;
//  a page has back, forward, the address, reload, home and a real tab in the window's header. The only fields are two see-through inputs.
//  One tab, its own back/forward (no history kept past the session, nothing in the saves). A site that won't be framed (a known list,
//  or nothing loaded in time) gets a card: open it in a real tab instead. Never proxied. Nothing is built or fetched until it opens;
//  the iframe goes on exit.
// ============================================================================
import { S } from '../core.js';
import { has as hasMedia } from '../media.js';
import { G, SANS, mkc, rr, grad, fade, say, wid, clip, hit, button, round, field, card, edge, film, filmBack, pane, ring, glyph, ez } from './glass.js';

const SEARCH = 'https://marginalia-search.com/search?query=';/* (private, no tracking, lets itself be framed; DuckDuckGo won't) */
const SHORT = [['Wikipedia', 'https://en.wikipedia.org/wiki/Main_Page'], ['Montréal map', 'https://www.openstreetmap.org/export/embed.html?bbox=-73.625%2C45.48%2C-73.52%2C45.535&layer=mapnik'],
  ['Gutenberg', 'https://www.gutenberg.org/'], ['Internet Archive', 'https://archive.org/'], ['Wiktionary', 'https://en.wiktionary.org/wiki/Wiktionary:Main_Page'], ['Commons', 'https://commons.wikimedia.org/wiki/Main_Page']];
// sites that refuse a frame (X-Frame-Options / frame-ancestors, checked 2026-12-05): straight to the card
const NOFRAME = ['google.', 'youtube.com', 'youtu.be', 'github.com', 'reddit.com', 'duckduckgo.com', 'nasa.gov', 'bbc.com', 'bbc.co.uk', 'lemonde.fr', 'facebook.com', 'instagram.com', 'x.com', 'twitter.com', 'linkedin.com',
  'amazon.', 'netflix.com', 'startpage.com', 'brave.com', 'qwant.com', 'ecosia.org', 'mojeek.com', 'tiktok.com', 'spotify.com', 'apple.com', 'microsoft.com', 'stackoverflow.com'];
const PAPER = '#F3EEE4', INK = '#1F1C18';
export const A4 = { url: '', hist: [], hi: -1, shown: false, root: null, fr: null, timer: 0, tick: 0, no: false, sel: -1,
  art: -1, seen: [], img: null, old: null, fadeAt: 0, slideT: 0, seq: 0, focus: false, clock: '' };/* sel: the place the arrows are on (-1: the field); old: the painting going out */
// ---------------------------------------------------------------- the new tab page's paintings (the game's own, assets/art; the Picassos are personal use: never here)
// key, title, artist, year (as the art alley's catalogue, events.js REAL). One shuffled order for the session: each new tab opens on the next one.
const ART = [['starry', 'The Starry Night', 'Vincent van Gogh', 1889], ['wave', 'The Great Wave off Kanagawa', 'Hokusai', 1831], ['venus', 'The Birth of Venus', 'Sandro Botticelli', 1485],
  ['jatte', 'A Sunday on La Grande Jatte', 'Georges Seurat', 1884], ['kandinsky8', 'Composition VIII', 'Wassily Kandinsky', 1923], ['almond', 'Almond Blossom', 'Vincent van Gogh', 1890],
  ['saturn', 'Saturn Devouring His Son', 'Francisco de Goya', 1823], ['monalisa', 'Mona Lisa', 'Leonardo da Vinci', 1503], ['pearl', 'Girl with a Pearl Earring', 'Johannes Vermeer', 1665],
  ['scream', 'The Scream', 'Edvard Munch', 1893], ['cafe', 'Café Terrace at Night', 'Vincent van Gogh', 1888], ['sunflowers', 'Sunflowers', 'Vincent van Gogh', 1888], ['kiss', 'The Kiss', 'Gustav Klimt', 1908],
  ['wanderer', 'Wanderer above the Sea of Fog', 'Caspar David Friedrich', 1818], ['nightwatch', 'The Night Watch', 'Rembrandt', 1642], ['liberty', 'Liberty Leading the People', 'Eugène Delacroix', 1830],
  ['meninas', 'Las Meninas', 'Diego Velázquez', 1656], ['selfportrait', 'Self-Portrait', 'Vincent van Gogh', 1887], ['arnolfini', 'Arnolfini Portrait', 'Jan van Eyck', 1434], ['impression', 'Impression, Sunrise', 'Claude Monet', 1872],
  ['mondrian', 'Composition II in Red, Blue and Yellow', 'Piet Mondrian', 1930], ['crows', 'Wheatfield with Crows', 'Vincent van Gogh', 1890], ['garden', 'The Garden of Earthly Delights', 'Hieronymus Bosch', 1500],
  ['babel', 'The Tower of Babel', 'Pieter Bruegel', 1563], ['temeraire', 'The Fighting Temeraire', 'J. M. W. Turner', 1839], ['medusa', 'Medusa', 'Caravaggio', 1597], ['adele', 'Adele Bloch-Bauer I', 'Gustav Klimt', 1907],
  ['lilies', 'Water Lilies', 'Claude Monet', 1906], ['redfuji', 'Red Fuji', 'Hokusai', 1831], ['milkmaid', 'The Milkmaid', 'Johannes Vermeer', 1658], ['rhone', 'Starry Night Over the Rhône', 'Vincent van Gogh', 1888],
  ['bedroom', 'The Bedroom', 'Vincent van Gogh', 1888], ['moulin', 'Bal du moulin de la Galette', 'Pierre-Auguste Renoir', 1876]].filter(a => hasMedia(`assets/art/${a[0]}.jpg`));
const ORDER = ART.map((_, i) => i); for (let i = ORDER.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ORDER[i], ORDER[j]] = [ORDER[j], ORDER[i]]; }
let artCur = 0; const takeArt = () => ART.length ? ORDER[artCur++ % ORDER.length] : -1;
const SLIDE_MS = 24000, FADE_MS = 1400;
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

// ---------------------------------------------------------------- the two fields and the page, over the canvas (built on first open)
const CSS = `
#a4{position:absolute;pointer-events:none;opacity:0;transition:opacity .18s ease}#a4.in{opacity:1}#a4[hidden],#a4 [hidden]{display:none!important}
#a4 form{position:absolute;margin:0;pointer-events:auto}
#a4 input{box-sizing:border-box;width:100%;height:100%;margin:0;padding:0 .4em;border:0;outline:0;background:none;color:#fff;caret-color:#fff;font:500 1.15em/1 ${SANS};user-select:text;-webkit-user-select:text}
#a4 .af input{font-size:1em;text-align:center}#a4 .af input:focus{text-align:left}#a4.lt .af input{color:#14171d;caret-color:#14171d}#a4 .af input:not(:focus){color:transparent!important}
#a4 .pg{position:absolute;pointer-events:auto;overflow:hidden;background:#fff}#a4 iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}
`;
const SF = { x: -200, y: 158, w: 400, h: 44 }, SCY = 262, SCX = i => (i - 2.5) * 104;/* the search pill from the window's middle and top; the six places' line */
const at = (el, x, y, w, h) => { const { WW, WH } = K, p = (v, L) => (v / L * 100).toFixed(3) + '%'; Object.assign(el.style, { left: p(x, WW), top: p(y, WH), width: p(w, WW), height: p(h, WH) }); };
function build() { if (A4.root) return; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); const R = A4.root = document.createElement('div'); R.id = 'a4';
  R.innerHTML = '<form class="sf"><input class="sq" spellcheck="false" autocomplete="off" aria-label="Search or address"></form><form class="af" hidden><input class="ad" spellcheck="false" autocomplete="off" aria-label="Address"></form><div class="pg" hidden></div>';
  const $ = s => R.querySelector(s); A4.ad = $('.ad'); A4.sq = $('.sq'); A4.sf = $('.sf'); A4.af = $('.af'); A4.pg = $('.pg'); const { WX, WY, WW, CXI, BY, CWI, CHI } = K;
  at(A4.sf, WW / 2 + SF.x + 44, SF.y, SF.w - 60, SF.h); at(A4.pg, CXI - WX, BY - WY, CWI, CHI);
  R.addEventListener('submit', e => { e.preventDefault(); const i = e.target.querySelector('input'); if (i === A4.sq && A4.sel >= 0) { nav(SHORT[A4.sel][1]); return; } const u = toUrl(i.value); if (!u) return; i.blur(); nav(u); });
  R.addEventListener('keydown', e => { if (!A4.url && !e.metaKey && !e.ctrlKey && !e.altKey && ntKey(e)) e.preventDefault(); });
  for (const t of ['keydown', 'keyup', 'keypress']) R.addEventListener(t, e => { if (e.code !== 'Escape') e.stopPropagation(); });/* (typing: the field's alone, never Miko's or the game's) */
  A4.sq.addEventListener('input', () => { A4.sel = -1; K.PC.dirty = true; }); for (const i of [A4.sq, A4.ad]) for (const t of ['focus', 'blur']) i.addEventListener(t, () => { K.PC.dirty = true; });
  A4.ad.addEventListener('focus', () => A4.ad.select()); A4.ad.addEventListener('blur', () => { A4.ad.value = A4.url; });
  K.VIEW.querySelector('.scr').appendChild(R); }
/* the new tab's keys: arrows the paintings; down (or Tab) to the six places, left and right along them, up back to the field */
function ntKey(e) { const k = e.code, typing = A4.sq && A4.sq.value; if (A4.sel < 0) { if (k === 'ArrowDown' || k === 'Tab') { A4.sel = 0; G.kb = true; } else if (typing) return false; else if (k === 'ArrowLeft') artPrev(); else if (k === 'ArrowRight') artNext(); else return false; }
  else if (k === 'ArrowUp') A4.sel = -1; else if (k === 'Tab') A4.sel = A4.sel + (e.shiftKey ? -1 : 1) > 5 ? -1 : A4.sel + (e.shiftKey ? -1 : 1); else if (k === 'ArrowLeft') A4.sel = (A4.sel + 5) % 6; else if (k === 'ArrowRight') A4.sel = (A4.sel + 1) % 6; else return false; K.PC.dirty = true; return true; }
/* where the window stands on the desktop (its corner), and the address field in its header */
let PL = ''; function place(x, y, bar) { if (!A4.root) return; const key = [x, y, bar].join(); if (key === PL) return; PL = key; const { WX, WW, WH, LW, LH } = K, pc = (v, L) => `calc(9px + (100% - 18px) * ${v / L})`;
  Object.assign(A4.root.style, { left: pc(x, LW), top: pc(y, LH), width: `calc((100% - 18px) * ${WW / LW})`, height: `calc((100% - 18px) * ${WH / LH})` }); at(A4.af, bar[0] - WX, 7, bar[1], 30); }
function fit() { if (!A4.root) return; const w = parseFloat(K.CV.style.width) || K.LW; A4.root.style.fontSize = (w / K.LW * 13).toFixed(2) + 'px'; const r = (14 * w / K.LW).toFixed(1) + 'px'; A4.pg.style.borderRadius = r; }
addEventListener('resize', () => { if (A4.shown) setTimeout(fit, 0); });/* (after flatpc's sizeView) */

// ---------------------------------------------------------------- going places
function nav(u) { if (u === A4.url && u) return; A4.hist.length = A4.hi + 1; A4.hist.push(u); A4.hi = A4.hist.length - 1; load(u); }
function step(d) { const i = A4.hi + d; if (i < 0 || i >= A4.hist.length) return; A4.hi = i; load(A4.hist[i]); }
function drop() { clearTimeout(A4.timer); if (A4.fr) { A4.fr.src = 'about:blank'; A4.fr.remove(); A4.fr = null; } }
function load(u) { drop(); A4.url = u; A4.no = false; A4.sel = -1; K.PC.dirty = true; if (!A4.root) return; A4.ad.value = u; A4.sq.value = ''; A4.sf.hidden = !!u || A4.focus; A4.af.hidden = !u; A4.pg.hidden = true;
  if (u && refuses(u)) A4.no = true; else if (u) { const f = A4.fr = document.createElement('iframe'); A4.pg.hidden = false;
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups'); f.referrerPolicy = 'no-referrer'; f.setAttribute('allow', ''); f.title = host(u);
    f.addEventListener('load', () => clearTimeout(A4.timer)); A4.timer = setTimeout(() => { if (A4.fr === f) { drop(); A4.no = true; A4.pg.hidden = true; K.PC.dirty = true; } }, 12000);/* (nothing in time: the card) */
    f.src = u; A4.pg.appendChild(f); }/* (a fresh frame per address: no entries in the game page's own history) */
  if (u && A4.focus) setFocus(false); if (!u && A4.shown && !A4.img) { if (A4.art < 0) A4.art = takeArt(); artShow(A4.art, !A4.seen.length); } artRun(); if (!u && A4.shown && !A4.focus) A4.sq.focus(); }
function clockTick() { const s = K.clock(); if (s !== A4.clock) { A4.clock = s; K.PC.dirty = true; } }

// ---------------------------------------------------------------- the paintings: load, then cross-fade in; a slow slideshow while the new tab page is up
function artShow(i, remember = true, tries = 0) { if (i < 0 || !A4.root) return; const tok = ++A4.seq, a = ART[i], im = new Image(); im.decoding = 'async';
  im.onload = () => { if (tok !== A4.seq || !A4.shown) { im.src = ''; return; } if (remember) A4.seen.push(i); A4.old = A4.img ? A4.pic : null; A4.pic = null; A4.fadeAt = performance.now(); A4.art = i; A4.img = im; K.PC.dirty = true; artRun(); };
  im.onerror = () => { if (tok === A4.seq && tries < 3) artShow(takeArt(), remember, tries + 1); };
  im.src = `assets/art/${a[0]}.jpg`; }
function artNext() { artShow(takeArt()); }
function artPrev() { const h = A4.seen; if (h.length < 2) return; h.pop(); artShow(h[h.length - 1], false); }
function artRun() { clearTimeout(A4.slideT); if (A4.shown && !A4.url && ART.length) A4.slideT = setTimeout(artNext, SLIDE_MS); }
function artFree() { clearTimeout(A4.slideT); A4.seq++; A4.old = null; }
function setFocus(on) { A4.focus = !!on && !A4.url; A4.sel = -1; if (A4.root) { A4.sf.hidden = !!A4.url || A4.focus; if (A4.focus && A4.root.contains(document.activeElement)) document.activeElement.blur(); else if (!A4.focus && A4.shown && !A4.url) A4.sq.focus(); } K.PC.dirty = true; }

function show() { if (A4.shown) return; build(); A4.shown = true; fit(); A4.root.hidden = false; clockTick(); A4.tick = setInterval(clockTick, 1000); load(A4.url); requestAnimationFrame(() => A4.root && A4.root.classList.add('in')); }
function hide() { if (!A4.shown) return; A4.shown = false; drop(); clearInterval(A4.tick); artFree(); if (A4.focus) setFocus(false); if (A4.root) { A4.root.classList.remove('in'); A4.root.hidden = true; if (A4.root.contains(document.activeElement)) document.activeElement.blur(); } }

// Esc while it's up: back to the desktop (before the game's menu sees it; in the page's own frame it's the page's)
addEventListener('keydown', e => { if (!A4.shown || S.menuOpen || e.code !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); if (A4.focus) setFocus(false); else K.close(); }, true);/* (in focus: out of focus first) */

// ---------------------------------------------------------------- the picture on the canvas (the room's monitor copies it)
/* the painting filling the window, or whole on its own blurred colours (focus): made once a painting and a size */
function picOf(k) { const im = A4.img, { WW, WH } = K; if (!im || !im.naturalWidth) return null; const key = A4.art + '|' + A4.focus + '|' + k.toFixed(3); if (A4.pic && A4.pic.key === key) return A4.pic; if (A4.pic && !A4.old && G.live) { A4.old = A4.pic; A4.fadeAt = performance.now() - FADE_MS * 0.7; }
  const w = Math.round(WW * k), h = Math.round(WH * k), cv = mkc(w, h), g = cv.getContext('2d'), iw = im.naturalWidth, ih = im.naturalHeight; g.imageSmoothingQuality = 'high';
  const cover = (c, W, H) => { const s = Math.max(W / iw, H / ih); c.drawImage(im, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s); };
  if (A4.focus) { const s1 = mkc(32, 19), s2 = mkc(128, 76); cover(s1.getContext('2d'), 32, 19); s2.getContext('2d').drawImage(s1, 0, 0, 128, 76); g.drawImage(s2, 0, 0, w, h); g.fillStyle = 'rgba(12,10,18,.5)'; g.fillRect(0, 0, w, h);
    const m = 50 * k, s = Math.min((w - m * 2) / iw, (h - m - 74 * k) / ih), pw = iw * s, ph = ih * s, px = (w - pw) / 2, py = m + (h - m - 74 * k - ph) / 2; g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 26 * k; g.shadowOffsetY = 8 * k; g.fillStyle = '#000'; g.fillRect(px, py, pw, ph); g.restore(); g.drawImage(im, px, py, pw, ph); }
  else { cover(g, w, h); g.fillStyle = 'rgba(12,10,20,.2)'; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.5); r.addColorStop(0, 'rgba(12,10,20,.42)'); r.addColorStop(1, 'rgba(12,10,20,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }/* (a little shade, so white words hold on any painting) */
  return A4.pic = { key, cv }; }
function newTab(c, k) { const { WX, WY, WW, WH } = K, X = WX + WW / 2, P = picOf(k); if (!P) { c.fillStyle = grad(c, 0, WY, 0, WY + WH, [[0, '#4a3a6a'], [1, '#1e1830']]); c.fillRect(WX, WY, WW, WH); filmBack('#2a2140', WX, WY, WW, WH); }
  else { const u = A4.old && G.live ? Math.min(1, (performance.now() - A4.fadeAt) / FADE_MS) : 1; if (u < 1) { c.drawImage(A4.old.cv, WX, WY, WW, WH); G.busy = true; } else A4.old = null; c.save(); c.globalAlpha *= u * u * (3 - 2 * u); c.drawImage(P.cv, WX, WY, WW, WH); c.restore(); film(P.cv, 0, 0, P.cv.width, P.cv.height, WX, WY, WW, WH, false, P.key); }
  const by = WY + WH - 60, a = ART[A4.art], v = ez('a4f', A4.focus ? 0 : 1, 14);
  if (v > 0.01) { c.save(); c.globalAlpha *= v; say(c, K.clock().replace(/ (am|pm)$/, ''), X, WY + 104, 76, 600, '#fff', 'center');
    pane(c, X + SF.x, WY + SF.y, SF.w, SF.h, SF.h / 2, 0.42); glyph(c, 'find', X + SF.x + 25, WY + SF.y + SF.h / 2, 17, '#fff'); if (!A4.sq || !A4.sq.value || !A4.shown) say(c, 'Search or address', X + SF.x + 50, WY + SF.y + SF.h / 2, 15, 500, 'rgba(255,255,255,.86)');
    SHORT.forEach(([n], i) => { const x = X + SCX(i), y = WY + SCY, q = 'sc' + i, e = ez('h' + q, G.live && G.hot === q ? 1 : 0), r = 24 + e * 1.6; pane(c, x - r, y - r, r * 2, r * 2, r, 0.36 - 0.14 * e); say(c, n[0], x, y, 19, 600, '#fff', 'center'); if (A4.sel === i) { const kb = G.kb; G.kb = true; ring(c, x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6, r + 3); G.kb = kb; }
      for (const [u, a] of [[1.4, 0.3], [0.7, 0.5]]) say(c, n, x, y + 41 + u, 12, 600, `rgba(0,0,0,${a})`, 'center'); say(c, n, x, y + 41, 12, 600, '#fff', 'center'); if (!A4.focus) hit(q, x - 48, y - 28, 96, 80); }); c.restore(); }
  if (a && P) { const w = Math.min(WW * 0.5, Math.max(wid(c, a[1], 14, 600), wid(c, `${a[2]}, ${a[3]}`, 12, 500)) + 36); pane(c, WX + 14, by, w, 46, 18, 0.42); say(c, clip(c, a[1], w - 32, 14, 600), WX + 32, by + 16, 14, 600, '#fff'); say(c, `${a[2]}, ${a[3]}`, WX + 32, by + 32, 12, 500, 'rgba(255,255,255,.86)'); }
  if (ART.length) { const x = WX + WW - 14 - 128; pane(c, x, by, 128, 46, 23, 0.42); round(c, 'aprev', x + 24, by + 23, 17, 'back', { tip: 'Previous painting', gs: 14 }); round(c, 'anext', x + 64, by + 23, 17, 'fwd', { tip: 'Next painting', gs: 14 }); round(c, 'afoc', x + 104, by + 23, 17, 'focus', { on: A4.focus, acc: '#ffffff', tip: A4.focus ? 'Back' : 'Painting only', gs: 14 }); } }
/* a page's header: back, forward (once there's somewhere to go), the address, reload, home, a real tab */
function bar(c, P) { const { HY } = K, r = K.right(P), y = HY, x0 = K.headEnd(c, P) + 18, b = A4.hi > 0, f = A4.hi < A4.hist.length - 1; let x = x0 + 14; round(c, 'back', x, y, 14, 'back', { off: !b, tip: 'Back' }); x += 34; round(c, 'fwd', x, y, 14, 'fwd', { off: !f, tip: 'Forward' });
  let q = r - 14; for (const [id, g, t, off] of [['out', 'out', 'Open in a real tab'], ['home', 'home', 'New tab'], ['reload', 'reload', 'Reload', A4.no]]) { round(c, id, q, y, 14, g, { tip: t, off }); q -= 34; } const fx = x + 26, fw = q + 8 - fx; field(c, fx, y - 15, fw, 30, ''); if (!A4.ad || document.activeElement !== A4.ad) say(c, clip(c, host(A4.url), fw - 30, 13, 500), fx + fw / 2, y, 13, 500, G.T.ink, 'center'); A4.bar = [fx + 10, fw - 20]; }
function page(c) { const { WX, WW, CXI, BY, CWI, CHI } = K, X = WX + WW / 2; if (A4.no) { card(c, CXI, BY, CWI, CHI, 14); say(c, host(A4.url), X, BY + 130, 22, 600, G.T.ink, 'center'); say(c, "This site can't open here.", X, BY + 164, 15, 500, G.T.ink2, 'center'); button(c, 'out2', X - 90, BY + 196, 180, 42, 'Open in a real tab', { main: true, icon: 'out', px: 14, gs: 15 }); return; }
  // browsing: a white sheet, a title, a picture, lines of text (an iframe can't be drawn into WebGL)
  c.save(); rr(c, CXI, BY, CWI, CHI, 14); c.clip(); c.fillStyle = '#fff'; c.fillRect(CXI, BY, CWI, CHI); const L = CXI + 60, R = CXI + CWI - 60; say(c, clip(c, host(A4.url), 300, 26, 700), L, BY + 48, 26, 700, INK); c.fillStyle = '#dfe6f4'; rr(c, R - 220, BY + 84, 220, 146, 12); c.fill(); c.fillStyle = '#b4c6ea'; c.beginPath(); c.moveTo(R - 220, BY + 230); c.lineTo(R - 150, BY + 150); c.lineTo(R - 100, BY + 196); c.lineTo(R - 60, BY + 160); c.lineTo(R, BY + 230); c.fill();
  c.fillStyle = 'rgba(31,28,24,.14)'; for (let i = 0; i < 15; i++) { const y = BY + 88 + i * 22, w = (y < BY + 240 ? CWI - 370 : CWI - 120) * (i % 5 === 4 ? 0.55 : 0.92 + (i * 37 % 7) / 100); rr(c, L, y, w, 8, 4); c.fill(); } c.restore(); }
const PI = Math.PI;
export function a4Icon(c, x, y, s) { c.fillStyle = PAPER; c.fillRect(x, y, s, s); const g = c.createRadialGradient(x + s * 0.36, y + s * 0.3, s * 0.02, x + s * 0.5, y + s * 0.5, s * 0.36);
  g.addColorStop(0, '#9ad8ff'); g.addColorStop(0.35, '#a64dff'); g.addColorStop(0.75, '#d62bd0'); g.addColorStop(1, '#8a2be2'); c.fillStyle = g; c.beginPath(); c.arc(x + s * 0.5, y + s * 0.5, s * 0.34, 0, PI * 2); c.fill();
  const o = c.createRadialGradient(x + s * 0.64, y + s * 0.68, 0, x + s * 0.64, y + s * 0.68, s * 0.16); o.addColorStop(0, 'rgba(245,150,60,.9)'); o.addColorStop(1, 'rgba(245,150,60,0)'); c.fillStyle = o; c.beginPath(); c.arc(x + s * 0.5, y + s * 0.5, s * 0.34, 0, PI * 2); c.fill(); }/* (the A4's orb) */

// ---------------------------------------------------------------- the app, as flatpc.js runs them
export function a4App(kit) { K = kit; return {
  over: () => !A4.url, title: () => 'A4', head(c, P) { if (A4.url) bar(c, P); },
  draw(c, P, k, live) { if (A4.url) page(c); else newTab(c, k); if (live && K.PC.open && !A4.shown) show(); },/* (drawn live: the fields and the page go up over it) */
  place(x, y) { if (!A4.shown) return; place(x, y, A4.bar || [K.WX + 200, 300]); A4.root.classList.toggle('lt', !G.T.dark); },
  click(x, y, P, id) { if (!id) return; if (/^sc\d/.test(id)) nav(SHORT[+id[2]][1]); else if (id === 'back') step(-1); else if (id === 'fwd') step(1); else if (id === 'reload') { if (A4.url) load(A4.url); } else if (id === 'home') nav(''); else if (id === 'out' || id === 'out2') { if (A4.url) window.open(A4.url, '_blank', 'noopener,noreferrer'); }
    else if (id === 'aprev') artPrev(); else if (id === 'anext') artNext(); else if (id === 'afoc') setFocus(!A4.focus); },
  open() { A4.url = ''; A4.hist = ['']; A4.hi = 0; A4.art = takeArt(); A4.seen = []; },/* (a new tab: the next painting) */
  close() { hide(); A4.url = ''; A4.hist = []; A4.hi = -1; A4.img = A4.pic = A4.old = null; A4.seen = []; },/* (the last painting goes too) *//* (shut: nothing kept) */
  leave() { hide(); },/* (Miko gets up: the monitor keeps the still (and its one painting), the frame goes) */
  back() { if (A4.focus) { setFocus(false); return true; } return false; },/* (X: out of focus first, then the window) */
  owns: e => A4.shown && !!e.target && !!e.target.closest && !!e.target.closest('#a4'),
  key(e) { const k = e.code; if (!A4.url && A4.root) { if (A4.focus) { if (k === 'ArrowLeft') artPrev(); else if (k === 'ArrowRight') artNext(); else if (k === 'KeyF') setFocus(false); return; }
      if (A4.sel >= 0 && (k === 'Enter' || k === 'NumpadEnter' || k === 'Space' || k === 'KeyC')) { if (!e.repeat) nav(SHORT[A4.sel][1]); return; } if (k === 'KeyF' && !e.repeat) { setFocus(true); return; } if (ntKey(e)) return; }
    if ((k === 'Enter' || k === 'KeyC' || k === 'KeyL' || k === 'Slash' || k === 'NumpadEnter') && !e.repeat && A4.root) (A4.url ? A4.ad : A4.sq).focus(); },
  hint: () => A4.focus ? 'arrows paintings · x back' : document.activeElement && document.activeElement.closest && document.activeElement.closest('#a4') ? 'enter go · esc close' /* (typing: X is a letter) */ : A4.url || !ART.length ? 'enter go · x close' : 'arrows paintings · enter go · x close' }; }
export { toUrl, refuses, host, SHORT, ART as A4_ART, SEARCH };/* (the phone's A4 shares these: js/phone/app_a4.js. 2026-12-13, the owner: smiphone) */
try { window.__mikoA4 = { A4, toUrl, refuses, nav, ART, artNext, artPrev, setFocus }; } catch (e) {}/* (for tests) */
