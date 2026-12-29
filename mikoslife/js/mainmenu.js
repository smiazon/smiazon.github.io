// ============================================================================
//  The main menu. The page opens on a loading screen (index.html #loading: the film, the title, a real progress bar with the
//  build's own stage messages); the moment the city is built (setLoaded) this menu takes its place, the title staying put:
//  Continue · New game · Achievements · Settings · Controls · Credits. Choosing Continue / New game starts at once — nothing
//  left to wait for. From inside the game (ESC menu → Main menu) the same menu opens over the paused town: Continue returns,
//  New game resets in place. The pages (achievements, settings…) are the ESC menu's own views (js/menu.js), in a wider card.
// ============================================================================
import { readSave, hasProgress, fmtPlay, fmtAgo } from './save.js';
import { VIEWS, fillView, viewSide, makeNav, photoOpen, photoKey, closePhoto, SETTINGS, stepSetting, uiSnd, PAWS } from './menu.js';
import { exploreProgress } from './explore.js';
import { ACH, achieved } from './progress.js';
import { showStage, hideStage, stageBoot, stageLoad, stageLoadGame, stageLayout } from './menustage.js';/* (2026-12-14, the owner: the menu its own page: paper and ink) */
import { ringD, ringSvg } from './uiink.js';/* (2026-12-14, the owner: the Carnet in ink: the pen's ring round the chosen print and the badges earned) */

const css = document.createElement('style'); css.textContent = `
#mainmenu{position:fixed;inset:0;z-index:60;color:var(--mk-cream);font-family:var(--mk-sans);opacity:0;transition:opacity .6s ease}
#mainmenu.on{opacity:1}#mainmenu.out{opacity:0;pointer-events:none}
#mainmenu .shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,5,9,.9) 0,rgba(4,5,9,.66) 420px,rgba(4,5,9,.2) 75%,rgba(4,5,9,.12))}
#mainmenu.game .shade{background:linear-gradient(90deg,rgba(4,5,9,.92) 0,rgba(4,5,9,.72) 440px,rgba(4,5,9,.4))}
#mainmenu .mk-brand{transition:opacity .3s}
#mainmenu nav{display:flex;flex-direction:column;gap:2px;margin-top:clamp(22px,5vh,44px);width:min(400px,100%);opacity:0;transform:translateY(6px);transition:opacity .5s .15s,transform .5s .15s var(--mk-ease)}
#mainmenu.on nav{opacity:1;transform:none}
#mainmenu.chosen nav{opacity:.35;pointer-events:none}
#mainmenu nav button{position:relative;display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:12px;width:100%;box-sizing:border-box;text-align:left;padding:10px 40px 10px 16px;color:var(--mk-cream);background:transparent;border:0;border-left:2px solid var(--mk-hair);border-radius:0;cursor:pointer;font:600 17px/1.2 var(--mk-sans);letter-spacing:-.015em;transition:color .15s,background .15s,border-color .15s}
#mainmenu nav button[hidden]{display:none}
#mainmenu nav button small{grid-column:1/-1;font:500 12px/1.35 var(--mk-sans);letter-spacing:0;color:var(--mk-muted);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mainmenu nav button em{font:500 11px var(--mk-mono);font-style:normal;color:var(--mk-muted);font-variant-numeric:tabular-nums}
#mainmenu nav button::after{content:'→';position:absolute;right:14px;top:50%;transform:translate(-4px,-50%);opacity:0;font:500 15px var(--mk-sans);color:var(--mk-gold);transition:opacity .15s,transform .15s}
#mainmenu nav button.sel,#mainmenu nav button:focus-visible{color:var(--mk-gold);background:var(--mk-wash);border-left-color:var(--mk-gold);outline:none}
#mainmenu nav button.sel::after{opacity:1;transform:translate(0,-50%)}
#mainmenu nav button.sel small,#mainmenu nav button.sel em{color:rgba(255,210,122,.78)}
#mainmenu nav button.lead{font-size:20px;padding-top:12px;padding-bottom:12px}
#mainmenu nav .sep{height:10px}
#mainmenu .confirm{margin-top:14px;width:min(400px,100%);box-sizing:border-box;min-height:18px;font:600 11px/1.4 var(--mk-sans);letter-spacing:.12em;text-transform:uppercase;color:var(--mk-gold);opacity:0;transition:opacity .2s}
#mainmenu .confirm.on{opacity:1}
#mainmenu .foot{z-index:4;position:absolute;left:clamp(20px,7vw,104px);right:clamp(16px,5vw,72px);bottom:calc(8vh + 18px);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 18px;font:500 12px var(--mk-sans);color:var(--mk-muted)}
#mainmenu.game .foot{bottom:24px}
#mainmenu .foot .keys{display:flex;flex-wrap:wrap;gap:4px 14px}#mainmenu .foot kbd{margin:0 .25em 0 0}
#mainmenu .snd{font:600 11px var(--mk-sans);letter-spacing:.14em;text-transform:uppercase;color:var(--mk-muted);background:transparent;border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);padding:6px 10px;cursor:pointer;transition:color .15s,border-color .15s}
#mainmenu .snd:hover,#mainmenu .snd:focus-visible{color:var(--mk-gold);border-color:var(--mk-hair-gold);outline:none}#mainmenu .snd.on{color:var(--mk-cream)}
/* the card: a page (achievements, settings…) to the right of the menu, or over it on a narrow screen */
#mainmenu .card{z-index:4;position:absolute;left:calc(clamp(20px,7vw,104px) + 430px);right:clamp(16px,5vw,72px);top:max(12vh,64px);bottom:calc(8vh + 60px);display:flex;flex-direction:column;box-sizing:border-box;background:var(--mk-ink-solid);backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border:1px solid var(--mk-hair);border-top:2px solid var(--mk-gold);border-radius:var(--mk-radius);box-shadow:var(--mk-shadow);opacity:0;transform:translateX(12px);pointer-events:none;transition:opacity .25s,transform .3s var(--mk-ease)}
#mainmenu.game .card{bottom:68px}
#mainmenu.incard .card{opacity:1;transform:none;pointer-events:auto}
#mainmenu .card>*{flex:0 0 auto}#mainmenu .card>.body{flex:1 1 auto}
#mainmenu .card header{display:flex;align-items:flex-start;gap:12px;padding:18px 20px 10px}
#mainmenu .card header div{flex:1;min-width:0}
#mainmenu .card .k{font:600 10px var(--mk-sans);letter-spacing:.24em;text-transform:uppercase;color:var(--mk-gold)}
#mainmenu .card h2{margin:6px 0 0;font:800 24px/1.05 var(--mk-sans);letter-spacing:-.03em}
#mainmenu .card .x{flex:0 0 auto;width:30px;height:30px;padding:0;font:500 14px/1 var(--mk-sans);color:var(--mk-cream);background:transparent;border:1px solid var(--mk-hair-2);border-radius:var(--mk-radius-btn);cursor:pointer;transition:color .15s,border-color .15s,background .15s}
#mainmenu .card .x:hover,#mainmenu .card .x:focus-visible{color:var(--mk-gold);border-color:var(--mk-hair-gold);background:var(--mk-wash);outline:none}
#mainmenu .tabs{display:flex;gap:0;padding:0 20px;border-bottom:1px solid var(--mk-hair);overflow-x:auto;scrollbar-width:none}
#mainmenu .tabs:empty{display:none}
#mainmenu .tabs button{flex:0 0 auto;font:600 11px var(--mk-sans);letter-spacing:.12em;text-transform:uppercase;color:var(--mk-muted);background:transparent;border:0;border-bottom:2px solid transparent;padding:10px 12px 9px;margin-bottom:-1px;cursor:pointer;transition:color .15s,border-color .15s}
#mainmenu .tabs button:hover{color:var(--mk-cream)}#mainmenu .tabs button.on{color:var(--mk-gold);border-bottom-color:var(--mk-gold)}
#mainmenu .card .k:empty,#mainmenu .card .ssub:empty{display:none}#mainmenu .card .ssub{padding:10px 20px 0;font:400 12px/1.45 var(--mk-sans);color:var(--mk-muted)}
#mainmenu .card .body{min-height:0;overflow:auto;padding:14px 20px 20px}
#mainmenu .card footer{padding:10px 20px;border-top:1px solid var(--mk-hair);font:500 11px var(--mk-sans);color:var(--mk-muted);display:flex;flex-wrap:wrap;gap:4px 14px}#mainmenu .card footer kbd{margin:0 .25em 0 0}
@media (max-width:980px){#mainmenu .card{left:16px;right:16px;top:max(6vh,16px);bottom:calc(8vh + 56px)}#mainmenu.incard .mk-brand{opacity:0;pointer-events:none}#mainmenu.incard .shade{background:rgba(4,5,9,.8)}}
@media (max-height:600px){#mainmenu nav{margin-top:14px}#mainmenu nav button{padding-top:7px;padding-bottom:7px;font-size:15px}#mainmenu nav button.lead{font-size:17px;padding-top:8px;padding-bottom:8px}#mainmenu .mk-brand .tag{display:none}#mainmenu nav .sep{height:4px}}
/* the loading screen steps aside once the city is built; the menu (above) wears the same title in the same place */
body.mkloaded #loading .ld,body.mkloaded #loading .ldhint,body.mkloaded #loading .mk-brand{opacity:0;transition:opacity .5s}`;
document.head.appendChild(css);

const MM = { el: null, armed: '', armT: 0, keyAt: 0, done: false, loadP: 0, loaded: false, pending: false, mode: 'boot', resolve: null, onNew: null, onCont: null, card: null, tab: null, focus: 'nav' };
const $q = s => MM.el && MM.el.querySelector(s);
const NAV = makeNav(() => $q('nav')), CN = makeNav(() => $q('.card .body'));
const PAGES = { ach: { k: '', tabs: [['places', 'Places'], ['ach', 'Achievements'], ['album', 'Album']] }, settings: { k: '' }, keys: { k: '' }, credits: { k: '' } };

// open: mode 'boot' (page start: the menu waits for setLoaded, then resolves with the choice) or 'game' (from the ESC menu: onCont / onNew)
export function openMenu(o = {}) {
  if (MM.el) MM.el.remove(); MM.el = null; MM.mode = o.mode || 'boot'; MM.done = false; disarm(); MM.onNew = o.onNew; MM.onCont = o.onCont;
  const p = MM.mode === 'boot' ? new Promise(r => { MM.resolve = r; }) : null;
  if (MM.mode === 'boot' && !window.__titleDone) { MM.pending = true; addEventListener('miko-title-done', () => { if (MM.pending) build(); }, { once: true }); }/* the title screen first (index.html); the menu comes up the moment it's dismissed — the city keeps building behind it */
  else build();
  return p;
}
function build() {
  MM.pending = false; MM.card = null; MM.tab = null; MM.focus = 'nav';
  const game = MM.mode === 'game', sv = readSave(), any = hasProgress(), where = sv ? (sv.indoor ? 'Home' : (sv.street || 'Old Montréal')) : '';
  const lead = game || any ? 'cont' : 'new';
  const el = MM.el = document.createElement('div'); el.id = 'mainmenu'; el.className = MM.mode + ' bw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Main menu');
  el.innerHTML = `<div class="shade"></div>
    <div class="vig" aria-hidden="true"></div>
    <div class="mk-brand"><div class="bwt"><h1>Miko's Life</h1></div><svg class="uline" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 9.5C40 6.2 92 5.1 150 5.6C200 6 246 4.9 297 3.6"/></svg>
    <i class="bwr" aria-hidden="true">${RULE}</i><nav aria-label="Main menu"><i class="bwsel" aria-hidden="true">${SELB}</i>
      <button data-nav data-a="cont" class="${lead === 'cont' ? 'lead' : ''}" ${any || game ? '' : 'hidden'}><span class="w">Continue</span><em></em>${!game && sv ? `<small>${where}</small>` : ''}</button>
      <button data-nav data-a="new" class="${lead === 'new' ? 'lead' : ''}"><span class="w">${lead === 'new' ? 'Wake Miko' : 'New game'}</span><em></em></button>
      <i class="sep"></i>
      <button data-nav data-a="ach">Carnet<em></em></button>
      <button data-nav data-a="settings">Settings<em></em></button>
      <button data-nav data-a="keys">Controls<em></em></button>
      <button data-nav data-a="credits">Credits<em></em></button>${PAWS}</nav><i class="bwr b" aria-hidden="true">${RULE}</i>
    <div class="confirm" role="status"></div><div class="wake"><b></b></div></div>
    <section class="card" aria-live="polite"><header><div><div class="k"></div><h2></h2></div><button class="x" aria-label="close">×</button></header><div class="tabs" role="tablist"></div><div class="ssub"></div><div class="body"></div>
      <footer><span class="tabkeys"><b class="lr"></b></span></footer></section>
    <div class="foot"><div class="keys"></div><button class="snd"></button></div><div class="sig" aria-hidden="true">Limitless Gaming</div><div class="ver" aria-hidden="true">${VERSION}</div>${ROUGH}`;
  document.body.appendChild(el); document.body.classList.add('menuon'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on'))); setTimeout(() => el.classList.add('on'), 200);/* (the build can hold the frames back: the words come up all the same) */
  NAV.i = 0; NAV.paint(); NAV.hover($q('nav')); CN.hover($q('.card .body')); inkWatch($q('.card .body'));
  el.querySelectorAll('nav button').forEach(b => b.onclick = e => { if (!e.detail && performance.now() - MM.keyAt < 400) return;/* (the same key again, as the browser's own click) */ if (e.detail) b.blur();/* (2026-12-29: the first press stays on the page: no box round the word) */ NAV.i = NAV.items().indexOf(b); NAV.paint(); act(b.dataset.a); });
  $q('.card .x').onclick = closeCard; $q('.shade').onclick = () => { if (MM.card) closeCard(); };
  $q('.snd').onclick = () => { stepSetting('sound', 1); paintSound(); }; $q('.card .body').addEventListener('click', () => paintSnd());/* (Settings → Sound by mouse) */
  paintSound(); paintWake(); setTimeout(() => { if (MM.el === el) { placeBlob(true); stageLayout(); } }, 760);/* (once the lines have risen in) */ showStage(MM.mode);/* (the menu's own page, full screen: over the film at the start, over the town held still from the game) */
}
/* the little greyhound of the title (the credits' doodles, below) */
const HOUND = 'M10 40 C20 44 26 40 34 34 C50 26 74 26 90 30 C98 28 104 22 108 16 L114 14 C118 14 126 16 140 20 L138 23 C128 24 120 24 114 26 C110 32 106 38 102 44 C108 52 116 60 126 70 L124 73 C112 64 104 56 96 48 C88 52 76 52 64 46 C58 52 48 58 34 64 L33 61 C44 54 52 48 56 42 M110 16 L104 12 L108 18';
const paint0 = NAV.paint; NAV.paint = s => { paint0(s); if (MM.armed && (NAV.cur() || {}).dataset?.a !== MM.armed) disarm(); placeBlob(); };
const replace = () => { disarm(); placeBlob(true); if (MM.el) { NAV.paint(); stageLayout(); } }; addEventListener('resize', replace); if (document.fonts) document.fonts.ready.then(replace);/* (the lines change height with the window and once Fraunces arrives) */
/* (2026-12-14, the owner: the menu full screen, "inspired by the bigwalk"; then "white paper or ink pressed vibe instead") the title
   pressed in black ink on the page, the list in serif capitals between two thin rules, the chosen word on a blot of ink of its own
   that slides to the next; the look: index.html <style id="bigwalk">, the page and its moving ink: js/menustage.js. The blot: a loose
   ring of points round a centre, smoothed, its edge roughened and its ink left uneven (#mminkS); the title's ink (#mminkT) bleeds a
   hair into the paper and lies a little patchy, as from a press */
const VERSION = 'v1.0';
function blobPath(cx, cy, rx, ry, seed, n = 9) {
  let a = seed * 9301 + 49297; const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
  const P = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.3, k = 0.9 + r() * 0.16; P.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]); }
  let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
  return d + 'Z';
}
const SELB = `<svg viewBox="0 0 200 64" preserveAspectRatio="none"><path filter="url(#mminkS)" d="${blobPath(100, 32, 92, 26, 5, 10)}"/></svg>`;
const RULE = `<svg viewBox="0 0 300 6" preserveAspectRatio="none"><path d="M2 3.4C60 2.6 120 3.8 170 3.1C220 2.5 262 3.6 298 3.0"/></svg>`;
const ROUGH = '';/* (the ink filters #mminkT and #mminkS live in index.html: the intro's title needs them before the menu exists) */
/* (2026-12-29: one size, moved, turned and stretched by its transform alone, so the page is never laid out again for it; where each word lies is measured once) */
const BW = 264, BH = 48; let WH = new WeakMap();
function wordAt(b, nav) {
  let q = WH.get(b); if (q) return q;
  const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() && !n.parentElement.closest('small,em,kbd') ? 1 : 3 }), t = w.nextNode(); if (!t) return null;
  const rg = document.createRange(); rg.selectNodeContents(t); const g = rg.getBoundingClientRect(); if (!g.width || b.offsetParent !== nav) return null;
  /* (laid out from the line's own box, not the screen: the lines rise in with a transform, the word sits centred in its line; the blot's ends taper: room for the first and last letters) */
  q = { x: b.offsetLeft + b.offsetWidth / 2, y: b.offsetTop + parseFloat(getComputedStyle(b).paddingTop) + g.height / 2, w: g.width + 64, h: g.height + 22 }; WH.set(b, q); return q;
}
function placeBlob(still) {
  const nav = $q('nav'), m = $q('nav .bwsel'), b = NAV.cur(); if (!nav || !m || !b) return; if (still) WH = new WeakMap(); const q = wordAt(b, nav); if (!q) return;
  if (still) m.style.transition = 'none'; m.style.transform = `translate(${(q.x - BW / 2).toFixed(1)}px,${(q.y - BH / 2).toFixed(1)}px) rotate(${[-1.6, 1.2, -0.8, 1.8, -1.2, 0.9][NAV.i % 6]}deg) scale(${(q.w / BW).toFixed(3)},${(q.h / BH).toFixed(3)})`;
  if (!m.classList.contains('on')) m.classList.add('on'); if (still) { void m.offsetWidth; m.style.transition = ''; }
}
/* the page's ink follows the title and the words while they move (a page opening slides the menu aside) */
function layoutSoon() { let n = 0; const iv = setInterval(() => { stageLayout(); if (++n > 9) clearInterval(iv); }, 70); }
/* the city still building behind the menu: a quiet line under it, or (once you've chosen) the only thing on the page */
function paintWake() { const w = $q('.wake'); if (!w) return; w.classList.toggle('on', !MM.loaded); w.querySelector('b').style.transform = `scaleX(${MM.loadP.toFixed(3)})`; }
/* the corner sound switch (the same as N, and as Settings → Sound) */
function paintSnd() { const b = $q('.snd'); if (!b) return; const on = SETTINGS[0].get(); b.classList.toggle('on', on); b.innerHTML = `<kbd>N</kbd> ${on ? 'sound on' : 'sound off'}`; }
function paintSound() { paintSnd(); if (MM.card === 'settings') fillKeepSel($q('.card .body'), 'settings'); }/* (and the Settings page, if it's the one showing) */
function fillKeepSel(body, name) { const i = CN.i, top = body.scrollTop; fillView(name, body); CN.i = i; body.scrollTop = top; CN.paint(); }

function act(a) {
  if (MM.done) return; const cf = $q('.confirm'), any = hasProgress();
  if (PAGES[a]) return openCard(a);
  if (MM.armed !== a) { arm(a); if (a === 'new' && any) { cf.textContent = 'Press again to erase your save'; cf.classList.add('on'); } return; }
  MM.done = true; clearTimeout(MM.armT); cf.classList.remove('on'); $q('nav').classList.add('gone'); uiSnd('ok');
  if (MM.mode === 'game') { close(true); stageLoadGame(); if (a === 'new' && MM.onNew) MM.onNew(); else if (MM.onCont) MM.onCont(); return; }/* (the paper stays: the loading line, then the game) */
  MM.el.classList.add('chosen'); cf.textContent = ''; stageLayout(); stageLoad();/* (the menu lifts off the page, the loading line begins: js/menustage.js) */
  MM.resolve && MM.resolve(a);
}
/* (2026-12-29, the owner: "in the main menu i want double click for important buttons like new game or resume game ... make it like small, then larger or
   something tiny and clever and cute and pretty but not loud") the first press: the word gives a little under it and stands a touch taller, and Miko sets one
   paw down beside it. The second press puts the other paw down and she is off. Left alone she takes the paw back (index.html <style id="twopaws">) */
function arm(a) {
  disarm(); const n = $q('nav'), b = NAV.cur(), q = b && wordAt(b, n); MM.armed = a; uiSnd('move');
  if (q) n.querySelector('.paws').style.transform = `translate(${(q.x - q.w / 2 - 37).toFixed(1)}px,${(q.y - 13).toFixed(1)}px)`;
  n.classList.add('armed'); MM.armT = setTimeout(disarm, 2600);
}
function disarm() { if (!MM.armed) return; MM.armed = ''; clearTimeout(MM.armT); const n = $q('nav'), cf = $q('.confirm'); if (n) n.classList.remove('armed'); if (cf) cf.classList.remove('on'); }

// ---------------------------------------------------------------- the card
function openCard(name) {
  disarm(); uiSnd('ok'); const P = PAGES[name]; MM.card = name; MM.focus = 'card';
  $q('.card .k').textContent = P.k; const tabs = $q('.tabs');
  tabs.innerHTML = P.tabs ? P.tabs.map(([t, n]) => `<button role="tab" data-tab="${t}">${n}</button>`).join('') : '';
  tabs.querySelectorAll('button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
  showTab(P.tabs ? P.tabs[0][0] : name); MM.el.dataset.card = name; MM.el.classList.add('incard'); layoutSoon();
}
function showTab(t) {
  if (MM.tab && MM.tab !== t) uiSnd('move'); MM.tab = t; const body = $q('.card .body'), v = fillView(t, body), P = PAGES[MM.card];
  $q('.card h2').textContent = P.tabs ? 'Carnet' : v.title; $q('.card .ssub').textContent = v.sub();
  $q('.tabs').querySelectorAll('button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $q('.card footer .tabkeys').style.display = P.tabs || t === 'settings' ? '' : 'none'; $q('.card footer .lr').textContent = t === 'settings' ? 'change' : 'switch';
  CN.i = 0; CN.paint();
}
function stepTab(d) { const P = PAGES[MM.card]; if (!P || !P.tabs) return false; const k = P.tabs.findIndex(([t]) => t === MM.tab), n = P.tabs.length; showTab(P.tabs[(k + d + n) % n][0]); return true; }
function closeCard() { if (!MM.el) return; if (MM.card) uiSnd('back'); closePhoto(); MM.card = null; MM.focus = 'nav'; MM.el.classList.remove('incard'); delete MM.el.dataset.card; NAV.paint(); layoutSoon(); }

export function closeMenu() { close(); }
function close(keep) { const el = MM.el; if (!el) return; closePhoto(); if (MM.mode === 'game' && !keep) hideStage(); el.classList.add('out'); MM.el = null; clearTimeout(MM.armT); MM.armed = ''; setTimeout(() => { el.remove(); if (!MM.el) document.body.classList.remove('menuon'); }, 650); }
export const menuOpen = () => !!MM.el;

// the loading screen's numbers (main.js writes the bar and the stage message itself; the percentage is ours)
export function setLoad(p, msg) { MM.loadP = p; stageBoot(p); const pc = document.getElementById('loadpct'); if (pc) pc.textContent = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%'; void msg; paintWake(); }
export function setLoaded() { MM.loaded = true; setLoad(1); document.body.classList.add('mkloaded'); paintWake(); paintCarnetRow(); }
/* the places row under the title: progress only arrives with the city, so it's painted again then */
function paintCarnetRow() { const c = $q('.carnet'); if (!c) return; const pr = exploreProgress(); c.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < pr.found)); c.querySelector('span').textContent = `${pr.found} / ${pr.total}`; }

function kd(e) {
  if (!MM.el || MM.done) return; if (e.code === 'KeyN' && MM.mode === 'boot') { setTimeout(paintSound, 0); return; }/* N is the sound switch (main.js flips it; we just repaint) */
  e.stopImmediatePropagation(); if (e.code === 'Tab') return;/* (Tab still walks the focus, but never reaches the game) */
  if (e.code === 'KeyN') { stepSetting('sound', 1); paintSound(); e.preventDefault(); return; }/* (in game mode the menu has the keys, so N is ours to flip) */
  if (photoOpen()) { photoKey(e); e.preventDefault(); return; }
  const c = e.code;
  if (MM.focus === 'card') {
    const body = $q('.card .body');
    if (c === 'Escape' || c === 'Backspace') closeCard();
    else if (c === 'ArrowDown' || c === 'KeyS') { if (!CN.move(1)) body.scrollBy(0, 70); }
    else if (c === 'ArrowUp' || c === 'KeyW') { if (!CN.move(-1)) body.scrollBy(0, -70); }
    else if (c === 'ArrowLeft' || c === 'KeyA') { if (!viewSide(body, CN.cur(), -1) && !stepTab(-1)) closeCard(); }
    else if (c === 'ArrowRight' || c === 'KeyD') { if (!viewSide(body, CN.cur(), 1)) stepTab(1); }
    else if (c === 'Enter' || c === 'Space') { const b = CN.cur(); if (b) b.click(); }
    else return;
    paintSnd(); e.preventDefault(); return;
  }
  if (c === 'ArrowDown' || c === 'KeyS') { NAV.move(1); disarm(); }
  else if (c === 'ArrowUp' || c === 'KeyW') { NAV.move(-1); disarm(); }
  else if (c === 'Enter' || c === 'Space' || c === 'ArrowRight' || c === 'KeyD') { MM.keyAt = performance.now(); const b = NAV.cur(); if (b && !e.repeat && (c === 'Enter' || c === 'Space' || PAGES[b.dataset.a])) act(b.dataset.a); }/* (a key held down is one press) */
  else if (c === 'Escape') { if (MM.armed) disarm(); else if (MM.mode === 'game') { MM.done = true; close(); MM.onCont && MM.onCont(); } }
  else return;
  e.preventDefault();
}
addEventListener('keydown', kd, true);

/* ---- the Carnet's pen (index.html <style id="carnetink">): the chosen print in the album is circled by a pen that draws itself, each
   earned badge has its ring drawn once. Watches only the page bodies (this card, and the Esc menu's page once it exists), never the
   whole document; idempotent, so its own rings don't feed it */
const INKW = new WeakSet();
function inkPaint(body) {
  const v = body.dataset.view;
  if (v === 'album') body.querySelectorAll('.album figure').forEach(f => { const r = f.querySelector(':scope>.ink-ring'), on = f.classList.contains('sel');
    if (on && !r) f.insertAdjacentHTML('beforeend', ringSvg(ringD()));
    else if (!on && r) r.remove(); });
  else if (v === 'settings') { body.querySelectorAll('.set[data-set^="mix_"],.set[data-set="look"]').forEach(inkSlide);
    body.querySelectorAll('.set').forEach(r => { const b = r.querySelector('.val b'), t = !!(b && r.querySelector('.sw') && /^(On|Off)$/.test(b.textContent)); if (r.classList.contains('tick') !== t) r.classList.toggle('tick', t); }); }/* (an On / Off row: the inked box and its tick say it) */
  else if (v === 'credits') inkCred(body.querySelector('.cred'), 'h3');
  else if (v === 'ach') body.querySelectorAll('.ach.on').forEach((a, i) => { if (!a.querySelector(':scope>.ink-ring')) a.insertAdjacentHTML('afterbegin', ringSvg(ringD(31 + i * 7), true)); });
}
/* the sound levels (0..100 in tens): an ink line, the part up to the level darker, a drawn knob on it (index.html <style id="pagesink">) */
function inkSlide(row) {
  const val = row.querySelector('.val'), b = val && val.querySelector('b'); if (!b) return; const n = Math.max(0, Math.min(100, parseFloat(b.textContent) || 0));
  let sl = val.querySelector('.islide'); if (!sl) { sl = document.createElement('i'); sl.className = 'islide'; sl.setAttribute('aria-hidden', 'true'); const ar = val.querySelector('.ar'); ar ? ar.after(sl) : val.prepend(sl); }
  if (sl._n === n) return; sl._n = n; const x = 4 + n / 100 * 92;
  sl.innerHTML = `<svg viewBox="0 0 100 18" preserveAspectRatio="none"><path class="ln0" d="M3 9.4C30 8.6 62 9.8 97 8.9"/><path class="ln1" d="M3 9.4C${(x * 0.4).toFixed(1)} 8.9 ${(x * 0.75).toFixed(1)} 9.5 ${x.toFixed(1)} 9.1"/><ellipse class="kn" cx="${x.toFixed(1)}" cy="9.1" rx="4.6" ry="5.1" transform="rotate(-8 ${x.toFixed(1)} 9.1)"/></svg>`;
}
/* the credits' breaks (index.html <style id="creditsink">): a small doodle before each section, Miko, a leaf, a star in turn, drawn by
   the pen when it comes into view (the Credits page, and the end roll's sheet as it goes up) */
const DOOD = [['0 0 150 84', HOUND], ['0 0 70 40', 'M6 32C18 10 44 3 64 6C56 24 32 36 6 32ZM6 32C22 24 38 16 58 9M24 27L22 19M38 21L37 12'], ['0 0 60 56', 'M30 4L36.5 21.5L55 22.5L40.5 33.5L46 52L30 41.5L14 52L19.5 33.5L5 22.5L23.5 21.5Z']];
let credIO = null;
function inkCred(root, sel, all) {
  if (!root || root.querySelector('.cdood')) return; if (!credIO) credIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); credIO.unobserve(e.target); } }), { threshold: 0.9 });
  [...root.querySelectorAll(sel)].forEach((h, i) => { if (!i && !all) return; const [vb, d] = DOOD[(all ? i : i - 1) % 3]; h.insertAdjacentHTML('beforebegin', `<i class="cdood" aria-hidden="true"><svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet"><path pathLength="1" d="${d}"/></svg></i>`); credIO.observe(h.previousElementSibling); });
}
{ const cr = document.getElementById('credits'); if (cr) new MutationObserver(() => { const r = cr.querySelector('.roll'); if (r && r.children.length) inkCred(r, '.t', true); }).observe(cr, { childList: true, subtree: true });/* (nodes only, never attributes: the moving roll never wakes it) */ }
function inkWatch(body) {
  if (!body || INKW.has(body)) return; INKW.add(body);
  new MutationObserver(() => inkPaint(body)).observe(body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-view'] });
  inkPaint(body);
}
(function waitEsc(n) { const b = document.querySelector('#menu .vw.sub .body'); if (b) inkWatch(b); else if (n < 60) setTimeout(() => waitEsc(n + 1), 2000); })(0);

