// ============================================================================
//  Photos (2026-12-13, the owner: smiphone). Every picture Miko has: the polaroid's prints and the phone's shots (js/tools/photos.js,
//  IndexedDB), and the older album (progress.js ALBUM). A grid, newest first; a tap holds one up, the arrows (or a swipe) go through them.
// ============================================================================
import { addCSS } from './phone.js';
import { listPhotos, photoURL } from '../tools/photos.js';
import { ALBUM } from '../progress.js';
addCSS('sp-photos', `
#smiphone .pho .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;padding:2px 0}
#smiphone .pho .grid div{aspect-ratio:1;background:#ddd center/cover;cursor:pointer}#smiphone .pho .grid div.f{outline:.18em solid #0a7aff;outline-offset:-.18em}
#smiphone .pho .cnt{text-align:center;opacity:.45;font-size:.85em;padding:1.2em 0 2em}
#smiphone .pho .full{position:absolute;inset:0;z-index:8;background:#000;display:none;flex-direction:column;align-items:center;justify-content:center;touch-action:none}
#smiphone .pho .full.on{display:flex}
#smiphone .pho .full .pr{background:#f4f1ea;padding:.7em .7em 2.6em;box-shadow:0 1em 2em rgba(0,0,0,.5);max-width:88%;transform:rotate(-1.2deg)}
#smiphone .pho .full .pr.ph{padding:0;background:none;transform:none;max-width:100%}
#smiphone .pho .full img{display:block;max-width:100%;max-height:62vh;object-fit:contain}
#smiphone .pho .full p{color:#fff;opacity:.75;font-size:.85em;font-weight:300;margin:1.2em 0 0}
`);
const fmt = t => t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
export function app(P, el) {
  const f = P.frame(el, 'Photos'); el.classList.add('pho'); let L = [], sel = 0, full = -1, dead = false; const urls = new Map();
  const full_ = document.createElement('div'); full_.className = 'full'; full_.innerHTML = '<div class="pr"><img alt=""></div><p></p>'; el.appendChild(full_);
  const url = async p => { if (p.src) return p.src; if (urls.has(p.id)) return urls.get(p.id); const u = await photoURL(p.id); if (u) urls.set(p.id, u); return u; };
  (async () => {
    let own = []; try { own = await listPhotos(); } catch (e) { }
    L = own.map(p => ({ ...p, kind: 'own' })).concat((ALBUM || []).map(p => ({ t: p.t, where: p.where, src: p.img, kind: 'old' }))).sort((a, b) => (b.t || 0) - (a.t || 0)); if (dead) return;
    if (!L.length) { f.body.innerHTML = '<div class="empty">No photos yet</div>'; return; }
    f.body.innerHTML = `<div class="grid">${L.map((_, i) => `<div data-i="${i}"></div>`).join('')}</div><div class="cnt">${L.length} ${L.length === 1 ? 'photo' : 'photos'}</div>`;
    const cells = [...f.body.querySelectorAll('.grid div')]; cells.forEach(c => c.addEventListener('click', () => show(+c.dataset.i)));
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); url(L[+e.target.dataset.i]).then(u => { if (u && !dead) e.target.style.backgroundImage = `url("${u}")`; }); } }, { root: f.body, rootMargin: '200px' });
    cells.forEach(c => io.observe(c)); P._io = io; mark(); })();
  function mark() { f.body.querySelectorAll('.grid div').forEach((c, i) => c.classList.toggle('f', i === sel && full < 0)); const c = f.body.querySelectorAll('.grid div')[sel]; if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }
  async function show(i) { if (i < 0 || i >= L.length) return; full = sel = i; const p = L[i]; full_.classList.add('on'); full_.querySelector('.pr').classList.toggle('ph', p.kind === 'own' && false); P.setDark(true);
    const u = await url(p); if (full !== i || dead) return; full_.querySelector('img').src = u || ''; full_.querySelector('p').textContent = [p.where, fmt(p.t)].filter(Boolean).join('  ·  '); }
  function hide() { full = -1; full_.classList.remove('on'); full_.querySelector('img').removeAttribute('src'); P.setDark(false); mark(); }
  let sx = null; full_.addEventListener('pointerdown', e => { sx = e.clientX; }); full_.addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (d < -30) show(full + 1); else if (d > 30) show(full - 1); else hide(); });
  return {
    key(e) { const k = e.code, n = L.length; if (!n) return false; const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -3, KeyW: -3, ArrowDown: 3, KeyS: 3 }[k];
      if (d !== undefined) { if (full >= 0) { if (Math.abs(d) === 1) show(Math.max(0, Math.min(n - 1, full + d))); return true; } sel = Math.max(0, Math.min(n - 1, sel + d)); mark(); return true; }
      if ((k === 'Enter' || k === 'Space' || k === 'KeyX') && full < 0) { show(sel); return true; } return false; },
    back() { if (full >= 0) { hide(); return true; } return false; },
    close() { dead = true; if (P._io) P._io.disconnect(); for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); L = []; } };
}
