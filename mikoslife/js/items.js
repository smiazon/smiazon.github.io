// ============================================================================
//  Miko's things: the camera he has from the start (O: raise it, T to take a photo — it goes in the album
//  in the menu) and the portable telescope earned with 5 places (L: look through it at 5×, scroll to zoom out, mouse to aim).
// ============================================================================
import { S, renderer } from './core.js';
import { AU, recPlay } from './audio.js';
import { addPhoto, STATS, ALBUM } from './progress.js';
import { streetAt } from './world.js';

const I = { cam: false, flashT: 0 };
S.scope = false; S.scopeFov = 62 / 5; S.camPOV = false; S.camFov = 62;
const has = k => k === 'camera' || (k === 'telescope' && (STATS.telescope || (window.__mikoDev && window.__mikoDev.places)));
export const itemActive = () => I.cam || S.scope;

// ---------------------------------------------------------------- markup
const vf = document.createElement('div'); vf.id = 'viewfinder';
vf.innerHTML = `<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><i class="x"></i><div class="cnt"></div><div class="tip"><kbd>T</kbd> photo &nbsp;·&nbsp; scroll zoom &nbsp;·&nbsp; <kbd>O</kbd> close</div><div class="flash"></div>`;
document.body.appendChild(vf);
const sc = document.createElement('div'); sc.id = 'scopeview';
sc.innerHTML = `<div class="ring"></div><div class="ret"><i></i><i></i></div><div class="zoom"></div><div class="tip">scroll zoom &nbsp;·&nbsp; <kbd>L</kbd> close</div>`;
document.body.appendChild(sc);
const chips = document.createElement('div'); chips.id = 'itemchips'; (document.getElementById('hudstack') || document.body).appendChild(chips);/* (in the top-left HUD stack, under the menu / glasses / radio chips) */
const polaroid = document.createElement('img'); polaroid.id = 'polaroid'; document.body.appendChild(polaroid);
const css = document.createElement('style'); css.textContent = `
#viewfinder{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;transition:opacity .25s}
#viewfinder.on{opacity:1}
#viewfinder .c{position:absolute;width:56px;height:56px;border:2px solid rgba(255,255,255,.9);filter:drop-shadow(0 0 2px rgba(0,0,0,.6))}
#viewfinder .tl{left:7vw;top:9vh;border-right:0;border-bottom:0}#viewfinder .tr{right:7vw;top:9vh;border-left:0;border-bottom:0}#viewfinder .bl{left:7vw;bottom:9vh;border-right:0;border-top:0}#viewfinder .br{right:7vw;bottom:9vh;border-left:0;border-top:0}
#viewfinder .x{position:absolute;left:50%;top:50%;width:26px;height:26px;transform:translate(-50%,-50%);background:linear-gradient(#fff,#fff) center/2px 100% no-repeat,linear-gradient(#fff,#fff) center/100% 2px no-repeat;opacity:.7}
#viewfinder .rec{position:absolute;left:calc(7vw + 18px);top:calc(9vh + 16px);font:600 12px var(--mk-mono);color:#fff;letter-spacing:.16em;text-shadow:0 0 3px #000}
#viewfinder .rec::first-letter{color:#ff3b3b}
#viewfinder .cnt{position:absolute;right:calc(7vw + 18px);top:calc(9vh + 16px);font:600 12px var(--mk-mono);color:#fff;text-shadow:0 0 3px #000;font-variant-numeric:tabular-nums}
#viewfinder .tip,#scopeview .tip{position:absolute;left:16px;right:16px;bottom:calc(9vh + 16px);text-align:center;font:500 12px var(--mk-sans);color:#fff;letter-spacing:.06em;text-shadow:0 0 3px #000;opacity:.85}
#viewfinder .flash{position:absolute;inset:0;background:#fff;opacity:0}
#viewfinder .flash.go{animation:vflash .55s ease-out}@keyframes vflash{0%{opacity:.95}100%{opacity:0}}
#scopeview{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;transition:opacity .35s;background:radial-gradient(circle at 50% 50%,transparent 0,transparent min(38vh,38vw),rgba(0,0,0,.97) calc(min(38vh,38vw) + 2px))}
#scopeview.on{opacity:1}
#scopeview .ring{position:absolute;left:50%;top:50%;width:calc(2 * min(38vh,38vw) + 14px);height:calc(2 * min(38vh,38vw) + 14px);transform:translate(-50%,-50%);border-radius:50%;border:7px solid #8a6a2a;box-shadow:inset 0 0 0 2px #e0c070,0 0 0 2px #3a2a0a,inset 0 0 60px rgba(0,0,0,.6)}
#scopeview .ret i{position:absolute;left:50%;top:50%;background:rgba(255,240,200,.5)}
#scopeview .ret i:nth-child(1){width:28%;height:1px;transform:translate(-50%,-50%)}#scopeview .ret i:nth-child(2){width:1px;height:28%;transform:translate(-50%,-50%)}
#scopeview .zoom{position:absolute;left:50%;top:calc(50% + min(38vh,38vw) - 46px);transform:translateX(-50%);font:600 13px var(--mk-mono);color:#ffe2a0;letter-spacing:.1em}
#itemchips{order:3;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none}
#itemchips span{font:500 12px/1 var(--mk-sans);color:var(--mk-cream);background:var(--mk-ink);backdrop-filter:var(--mk-blur);-webkit-backdrop-filter:var(--mk-blur);border:1px solid var(--mk-hair);border-radius:var(--mk-radius-btn);padding:7px 10px;letter-spacing:.04em;width:max-content}
#itemchips span kbd{margin:0 0 0 2px}
#itemchips span.new{animation:chipnew 1.4s ease-in-out 4}@keyframes chipnew{50%{background:var(--mk-wash);border-color:var(--mk-hair-gold);color:var(--mk-gold)}}
#polaroid{position:fixed;left:50%;top:50%;width:min(36vw,420px);border:8px solid #f4f2ec;border-bottom-width:34px;box-shadow:0 12px 40px rgba(0,0,0,.5);transform:translate(-50%,-50%) rotate(-3deg) scale(.2);opacity:0;z-index:26;pointer-events:none}
#polaroid.go{animation:pola 2.2s cubic-bezier(.2,1,.3,1) forwards}
@keyframes pola{0%{opacity:0;transform:translate(-50%,-50%) rotate(-3deg) scale(.4)}15%{opacity:1;transform:translate(-50%,-50%) rotate(-3deg) scale(1)}60%{opacity:1;transform:translate(-50%,-50%) rotate(-3deg) scale(1)}100%{opacity:0;transform:translate(calc(-50vw + 60px),calc(-50vh + 110px)) rotate(-12deg) scale(.12)}}/* (into the camera chip, top-left) */
body.nohud #itemchips{visibility:hidden}
`; document.head.appendChild(css);
function paintChips(fresh) { chips.innerHTML = `<span>Camera <kbd>O</kbd></span>` + (has('telescope') ? `<span class="${fresh ? 'new' : ''}">Telescope <kbd>L</kbd></span>` : ''); }
paintChips(); addEventListener('miko-telescope', () => paintChips(true));

// ---------------------------------------------------------------- the camera
export function toggleCamera(v) { I.cam = v === undefined ? !I.cam : v; S.camPOV = I.cam; if (I.cam) S.camFov = 62; if (I.cam && S.scope) toggleScope(false);/* the camera sees what Miko sees: first person */ vf.classList.toggle('on', I.cam); vf.querySelector('.cnt').textContent = `${ALBUM.length} / 30`; return I.cam; }
function shutter() {/* a click, the mirror slap, a little film-advance whirr */
  const ctx = AU.ctx; if (!ctx || !AU.on) return; if (recPlay('camshutter', { vol: 0.3, vary: 0.02 })) return;/* (a real one, a Nikon D70s: audio/free/sfx, CC0) */ const t = ctx.currentTime, out = ctx.createGain(); out.gain.value = 0.5; out.connect(AU.master || ctx.destination);
  const noise = (t0, d, f, q, g) => { const n = ctx.createBufferSource(); n.buffer = AU.noise; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const gg = ctx.createGain(); gg.gain.setValueAtTime(g, t + t0); gg.gain.exponentialRampToValueAtTime(0.001, t + t0 + d); n.connect(bp); bp.connect(gg); gg.connect(out); n.start(t + t0); n.stop(t + t0 + d + 0.02); };
  if (!AU.noise) return; noise(0, 0.03, 3200, 1.2, 0.9); noise(0.06, 0.05, 1400, 0.9, 0.7); noise(0.14, 0.32, 5200, 3, 0.12); }
function snap() {
  if (S.snapPending) return; S.snapPending = true; const prev = S.onFrame;
  S.onFrame = () => { if (prev) prev(); S.onFrame = prev; S.snapPending = false;/* right after the frame is drawn, before the buffer is cleared */
    try { const src = renderer.domElement, w = 640, h = Math.round(640 * src.height / src.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h);
      const img = c.toDataURL('image/jpeg', 0.74); let where = ''; try { where = streetAt(window.__miko.A.dog.pos.x, window.__miko.A.dog.pos.z) || ''; } catch (e) {}
      addPhoto(img, where); polaroid.src = img; polaroid.classList.remove('go'); void polaroid.offsetWidth; polaroid.classList.add('go'); vf.querySelector('.cnt').textContent = `${ALBUM.length} / 30`; } catch (e) { console.warn('[camera]', e); } };
  const f = vf.querySelector('.flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); shutter(); }

// ---------------------------------------------------------------- the telescope
export function toggleScope(v) { const want = v === undefined ? !S.scope : v; if (want && !has('telescope')) return false; S.scope = want; if (want && I.cam) toggleCamera(false); sc.classList.toggle('on', S.scope); if (want) S.scopeFov = 62 / 5;/* opens at 5× */ return S.scope; }
setInterval(() => { if (S.scope) sc.querySelector('.zoom').textContent = `× ${(62 / S.scopeFov).toFixed(1)}`; }, 120);

// ---------------------------------------------------------------- input (capture phase: while an item is up, SPACE and clicks belong to it)
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (!document.body.classList.contains('playing') || S.cine || window.__mikoFly || S.menuOpen) return;
  if ((e.code === 'KeyO' || e.code === 'KeyL') && S.busy && S.busy()) return;/* (busy at home, home.js: the key is the moment's, e.g. a piano key) */
  if (e.code === 'KeyO') { toggleCamera(); e.stopImmediatePropagation(); return; }
  if (e.code === 'KeyL') { if (!toggleScope() && !has('telescope')) { const m = document.getElementById('mode'); if (m) { m.textContent = '5 places'; m.style.opacity = 1; setTimeout(() => m.style.opacity = 0, 2200); } } e.stopImmediatePropagation(); return; }
  if (I.cam && e.code === 'KeyT') { if (!e.repeat) snap(); e.preventDefault(); e.stopImmediatePropagation(); return; }/* (T takes the photo: SPACE and clicks stay free, and the métro's T waits until the camera is down) */
  if (e.code === 'Escape' && (I.cam || S.scope)) { toggleCamera(false); toggleScope(false); e.stopImmediatePropagation(); }
}, true);
addEventListener('wheel', e => { if (S.camPOV) S.camFov = Math.max(24, Math.min(80, S.camFov * (1 + e.deltaY * 0.001))); if (S.scope) S.scopeFov = Math.max(62 / 5, Math.min(40,/* 5× at most */ S.scopeFov * (1 + e.deltaY * 0.0012))); }, { passive: true });
