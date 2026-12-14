// ============================================================================
//  The main menu. The page opens on a loading screen (index.html #loading: the film, the title, a real progress bar with the
//  build's own stage messages); the moment the city is built (setLoaded) this menu takes its place, the title staying put:
//  Continue · New game · Achievements · Settings · Controls · Credits. Choosing Continue / New game starts at once — nothing
//  left to wait for. From inside the game (ESC menu → Main menu) the same menu opens over the paused town: Continue returns,
//  New game resets in place. The pages (achievements, settings…) are the ESC menu's own views (js/menu.js), in a wider card.
// ============================================================================
import { readSave, hasProgress, fmtPlay, fmtAgo } from './save.js';
import { VIEWS, fillView, viewSide, makeNav, photoOpen, photoKey, closePhoto, SETTINGS, stepSetting, uiSnd } from './menu.js';
import { exploreProgress } from './explore.js';
import { ACH, achieved } from './progress.js';
import { showStage, hideStage } from './menustage.js';/* (2026-12-14, the owner: the menu its own scene) */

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

const MM = { el: null, armed: false, done: false, loadP: 0, loaded: false, pending: false, mode: 'boot', resolve: null, onNew: null, onCont: null, card: null, tab: null, focus: 'nav' };
const $q = s => MM.el && MM.el.querySelector(s);
const NAV = makeNav(() => $q('nav'), { mark: true }), CN = makeNav(() => $q('.card .body'));
const PAGES = { ach: { k: '', tabs: [['places', 'Places'], ['ach', 'Achievements'], ['album', 'Album']] }, settings: { k: '' }, keys: { k: '' }, credits: { k: '' } };

// open: mode 'boot' (page start: the menu waits for setLoaded, then resolves with the choice) or 'game' (from the ESC menu: onCont / onNew)
export function openMenu(o = {}) {
  if (MM.el) MM.el.remove(); MM.el = null; MM.mode = o.mode || 'boot'; MM.done = false; MM.armed = false; MM.onNew = o.onNew; MM.onCont = o.onCont;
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
    <div class="mk-brand"><div class="bwt">${BLOBS}<h1>Miko's Life</h1></div><svg class="uline" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 9.5C40 6.2 92 5.1 150 5.6C200 6 246 4.9 297 3.6"/></svg>
    <i class="bwr" aria-hidden="true">${RULE}</i><nav aria-label="Main menu"><i class="bwsel" aria-hidden="true">${SELB}</i>
      <button data-nav data-a="cont" class="${lead === 'cont' ? 'lead' : ''}" ${any || game ? '' : 'hidden'}>Continue<em></em>${!game && sv ? `<small>${where}</small>` : ''}</button>
      <button data-nav data-a="new" class="${lead === 'new' ? 'lead' : ''}">${lead === 'new' ? 'Wake Miko' : 'New game'}<em></em></button>
      <i class="sep"></i>
      <button data-nav data-a="ach">Carnet<em></em></button>
      <button data-nav data-a="settings">Settings<em></em></button>
      <button data-nav data-a="keys">Controls<em></em></button>
      <button data-nav data-a="credits">Credits<em></em></button><svg class="miko" viewBox="0 0 150 84" aria-hidden="true"><path d="${HOUND}"/></svg></nav><i class="bwr b" aria-hidden="true">${RULE}</i>
    <div class="confirm" role="status"></div><div class="wake"><b></b></div></div>
    <section class="card" aria-live="polite"><header><div><div class="k"></div><h2></h2></div><button class="x" aria-label="close">×</button></header><div class="tabs" role="tablist"></div><div class="ssub"></div><div class="body"></div>
      <footer><span class="tabkeys"><b class="lr"></b></span></footer></section>
    <div class="foot"><div class="keys"></div><button class="snd"></button></div><div class="sig" aria-hidden="true">Limitless Gaming</div><div class="ver" aria-hidden="true">${VERSION}</div>${ROUGH}`;
  document.body.appendChild(el); document.body.classList.add('menuon'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  NAV.i = 0; NAV.paint(); NAV.hover($q('nav')); CN.hover($q('.card .body')); requestAnimationFrame(() => el.classList.add('miko-in'));
  el.querySelectorAll('nav button').forEach(b => b.onclick = () => { NAV.i = NAV.items().indexOf(b); NAV.paint(); act(b.dataset.a); });
  $q('.card .x').onclick = closeCard; $q('.shade').onclick = () => { if (MM.card) closeCard(); };
  $q('.snd').onclick = () => { stepSetting('sound', 1); paintSound(); }; $q('.card .body').addEventListener('click', () => paintSnd());/* (Settings → Sound by mouse) */
  paintSound(); paintWake(); drift(!game); setTimeout(() => { if (MM.el === el) placeBlob(true); }, 760);/* (once the lines have risen in) */ showStage(MM.mode);/* (the menu's own scene, full screen: over the film at the start, over the town held still from the game) */
}
/* Miko is the cursor: the little gilt greyhound of the title trots to whichever line is picked (and runs on the spot while the city finishes) */
const HOUND = 'M10 40 C20 44 26 40 34 34 C50 26 74 26 90 30 C98 28 104 22 108 16 L114 14 C118 14 126 16 140 20 L138 23 C128 24 120 24 114 26 C110 32 106 38 102 44 C108 52 116 60 126 70 L124 73 C112 64 104 56 96 48 C88 52 76 52 64 46 C58 52 48 58 34 64 L33 61 C44 54 52 48 56 42 M110 16 L104 12 L108 18';
const paint0 = NAV.paint; NAV.paint = s => { paint0(s); placeMiko(); placeBlob(); };
const replace = () => { placeMiko(true); placeBlob(true); if (MM.el) NAV.paint(); }; addEventListener('resize', replace); if (document.fonts) document.fonts.ready.then(replace);/* (the lines change height with the window and once Fraunces arrives) */
function placeMiko(still) {
  const m = $q('nav .miko'), b = NAV.cur(); if (!m || !b) return; if (still) m._y = undefined; const sm = b.querySelector('small'), y = b.offsetTop + (sm ? sm.offsetTop / 2 + 2 : b.offsetHeight / 2) - m.getBoundingClientRect().height / 2;/* (beside the name, not the line under it) */
  if (m._y !== undefined && Math.abs(m._y - y) > 1) { m.classList.remove('trot'); void m.getBoundingClientRect(); m.classList.add('trot'); clearTimeout(m._t); m._t = setTimeout(() => m.classList.remove('trot'), 520); }
  m._y = y; m.style.transform = `translateY(${Math.round(y)}px)`;
}
/* (2026-12-14, the owner: the menu full screen, "inspired by the bigwalk") the title on three soft round blobs of flat paint, the list in
   serif capitals between two thin rules, the chosen word on its own little blob of paint that slides to the next; the look: index.html
   <style id="bigwalk">. Painted shapes: a loose ring of points round a centre, smoothed, then roughened at the edge (#bwrough) */
const VERSION = 'v0.1';
function blobPath(cx, cy, rx, ry, seed, n = 9) {
  let a = seed * 9301 + 49297; const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
  const P = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.3, k = 0.9 + r() * 0.16; P.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]); }
  let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
  return d + 'Z';
}
const BLOBS = `<svg class="blobs" viewBox="0 0 520 220" preserveAspectRatio="none" aria-hidden="true"><g filter="url(#bwrough)"><path class="b1" d="${blobPath(150, 116, 104, 92, 3)}"/><path class="b2" d="${blobPath(268, 100, 108, 96, 7)}"/><path class="b3" d="${blobPath(382, 118, 100, 88, 12)}"/></g></svg>`;
const SELB = `<svg viewBox="0 0 200 64" preserveAspectRatio="none"><path filter="url(#bwrough)" d="${blobPath(100, 32, 92, 26, 5, 10)}"/></svg>`;
const RULE = `<svg viewBox="0 0 300 6" preserveAspectRatio="none"><path d="M2 3.4C60 2.6 120 3.8 170 3.1C220 2.5 262 3.6 298 3.0"/></svg>`;
const ROUGH = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="bwrough" x="-8%" y="-12%" width="116%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></svg>`;
function placeBlob(still) {
  const nav = $q('nav'), m = $q('nav .bwsel'), b = NAV.cur(); if (!nav || !m || !b) return;
  const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() && !n.parentElement.closest('small,em,kbd') ? 1 : 3 }), t = w.nextNode(); if (!t) return;
  const rg = document.createRange(); rg.selectNodeContents(t); const q = rg.getBoundingClientRect(); if (!q.width || b.offsetParent !== nav) return;
  /* (laid out from the line's own box, not the screen: the lines rise in with a transform, the word sits centred in its line) */
  const k = NAV.i, pad = 26, cs = getComputedStyle(b), x = b.offsetLeft + (b.offsetWidth - q.width) / 2 - pad, y = b.offsetTop + parseFloat(cs.paddingTop) - 10, bw = q.width + pad * 2, bh = q.height + 20;
  if (still) m.style.transition = 'none'; m.style.width = bw + 'px'; m.style.height = bh + 'px'; m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${[-1.6, 1.2, -0.8, 1.8, -1.2, 0.9][k % 6]}deg)`;
  m.classList.add('on'); if (still) { void m.offsetWidth; m.style.transition = ''; }
}
/* the film leans a touch with the mouse (fine pointers only, never with reduced motion) */
const RM = matchMedia('(prefers-reduced-motion: reduce)'), FINE = matchMedia('(pointer: fine)');
function lean(e) { const v = document.getElementById('loading'); if (!v || !MM.el) return; v.style.setProperty('--px', ((e.clientX / innerWidth - .5) * -14).toFixed(1) + 'px'); v.style.setProperty('--py', ((e.clientY / innerHeight - .5) * -8).toFixed(1) + 'px'); }
function drift(on) { removeEventListener('pointermove', lean); if (on && FINE.matches && !RM.matches) addEventListener('pointermove', lean, { passive: true }); }
/* the city still building behind the menu: a quiet line under it, or (once you've chosen) the only thing on the page */
function paintWake() { const w = $q('.wake'); if (!w) return; w.classList.toggle('on', !MM.loaded); w.querySelector('b').style.width = Math.round(MM.loadP * 100) + '%'; }
/* the corner sound switch (the same as N, and as Settings → Sound) */
function paintSnd() { const b = $q('.snd'); if (!b) return; const on = SETTINGS[0].get(); b.classList.toggle('on', on); b.innerHTML = `<kbd>N</kbd> ${on ? 'sound on' : 'sound off'}`; }
function paintSound() { paintSnd(); if (MM.card === 'settings') fillKeepSel($q('.card .body'), 'settings'); }/* (and the Settings page, if it's the one showing) */
function fillKeepSel(body, name) { const i = CN.i, top = body.scrollTop; fillView(name, body); CN.i = i; body.scrollTop = top; CN.paint(); }

function act(a) {
  if (MM.done) return; const cf = $q('.confirm'), any = hasProgress();
  if (PAGES[a]) return openCard(a);
  if (a === 'new' && any && !MM.armed) { MM.armed = true; cf.textContent = 'Press again to erase your save'; cf.classList.add('on'); return; }
  MM.done = true; cf.classList.remove('on'); uiSnd('ok');
  if (MM.mode === 'game') { close(); if (a === 'new' && MM.onNew) MM.onNew(); else if (MM.onCont) MM.onCont(); return; }
  MM.el.classList.add('chosen'); cf.textContent = !MM.loaded ? 'Loading' : ''; cf.classList.add('on');
  MM.resolve && MM.resolve(a);
}
function disarm() { if (!MM.armed) return; MM.armed = false; const cf = $q('.confirm'); if (cf) cf.classList.remove('on'); }

// ---------------------------------------------------------------- the card
function openCard(name) {
  disarm(); uiSnd('ok'); const P = PAGES[name]; MM.card = name; MM.focus = 'card';
  $q('.card .k').textContent = P.k; const tabs = $q('.tabs');
  tabs.innerHTML = P.tabs ? P.tabs.map(([t, n]) => `<button role="tab" data-tab="${t}">${n}</button>`).join('') : '';
  tabs.querySelectorAll('button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
  showTab(P.tabs ? P.tabs[0][0] : name); MM.el.dataset.card = name; MM.el.classList.add('incard');
}
function showTab(t) {
  if (MM.tab && MM.tab !== t) uiSnd('move'); MM.tab = t; const body = $q('.card .body'), v = fillView(t, body), P = PAGES[MM.card];
  $q('.card h2').textContent = P.tabs ? 'Carnet' : v.title; $q('.card .ssub').textContent = v.sub();
  $q('.tabs').querySelectorAll('button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $q('.card footer .tabkeys').style.display = P.tabs || t === 'settings' ? '' : 'none'; $q('.card footer .lr').textContent = t === 'settings' ? 'change' : 'switch';
  CN.i = 0; CN.paint();
}
function stepTab(d) { const P = PAGES[MM.card]; if (!P || !P.tabs) return false; const k = P.tabs.findIndex(([t]) => t === MM.tab), n = P.tabs.length; showTab(P.tabs[(k + d + n) % n][0]); return true; }
function closeCard() { if (!MM.el) return; if (MM.card) uiSnd('back'); closePhoto(); MM.card = null; MM.focus = 'nav'; MM.el.classList.remove('incard'); delete MM.el.dataset.card; NAV.paint(); }

export function closeMenu() { close(); }
function close() { const el = MM.el; if (!el) return; closePhoto(); drift(false); if (MM.mode === 'game') hideStage(); el.classList.add('out'); MM.el = null; setTimeout(() => { el.remove(); if (!MM.el) document.body.classList.remove('menuon'); }, 650); }
export const menuOpen = () => !!MM.el;

// the loading screen's numbers (main.js writes the bar and the stage message itself; the percentage is ours)
export function setLoad(p, msg) { MM.loadP = p; const pc = document.getElementById('loadpct'); if (pc) pc.textContent = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%'; void msg; paintWake(); }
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
  else if (c === 'Enter' || c === 'Space' || c === 'ArrowRight' || c === 'KeyD') { const b = NAV.cur(); if (b && (c === 'Enter' || c === 'Space' || PAGES[b.dataset.a])) act(b.dataset.a); }
  else if (c === 'Escape') { if (MM.armed) disarm(); else if (MM.mode === 'game') { MM.done = true; close(); MM.onCont && MM.onCont(); } }
  else return;
  e.preventDefault();
}
addEventListener('keydown', kd, true);
