// ============================================================================
//  The flip book by Miko's bed (2026-12-28, a surprise for the owner): a small stack of drawn pages with a red back, lying on the floor by her
//  pink bed. X and it comes up close, held by her own paw, and the pages run by themselves, ten a second: Miko after the little sun of the note
//  on the fridge (flipart.js draws them, nothing is a picture file). ← held goes back, → runs on faster, a drag leafs; C once more at the end,
//  X leaves. Nothing runs and nothing is painted while it is shut but its front, once.
// ============================================================================
import { THREE, S, noFilt } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { dog } from './actors.js';
import { addInteraction, goTo } from './flatact.js';
import { AU, recPlay, recBuf } from './audio.js';
import { book, cover, PW, PH, VW, VH, PAGES, FPS } from './flipart.js';

export const FB = { u: 9.44, v: 8.16, a: -Math.PI / 2 + 0.32, g: null, open: false, n: 0, at: 0, t: 0, dir: 1, last: -1 };
const BW = 0.2, BH = 0.134, TH = 0.02, RUG = 0.0275;/* (it lies on the black rug, 27 mm up) */
function build() {
  if (FB.g || !APT.group || !FURN.built) return; const FY = APT.fy || 0, g = new THREE.Group(); g.name = 'flipbook';
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; cover(cv.getContext('2d')); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  /* the top leaf, its free corner lifting a little */
  const pg = new THREE.PlaneGeometry(BW, BH, 14, 6).rotateX(-Math.PI / 2), P = pg.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.max(0, P.getX(i) / (BW / 2)), b = Math.max(0, P.getZ(i) / (BH / 2)); P.setY(i, TH + 0.0012 + 0.011 * a * a * (0.35 + 0.65 * b)); } pg.computeVertexNormals();
  const top = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide })); g.add(top);
  const c = new THREE.Color(), part = (geo, col, x, y, z, r = 0) => { geo.rotateY(r).translate(x, y, z); c.set(col); const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const L = []; for (let i = 0; i < 5; i++) L.push(part(new THREE.BoxGeometry(BW, TH / 5 - 0.0006, BH), i & 1 ? 0xe2dbc8 : 0xf3eee0, 0.0012 * (i % 3) - 0.001, TH * (i + 0.5) / 5, 0.0008 * ((i * 2) % 3) - 0.0008, (i - 2) * 0.006));
  L.push(part(new THREE.BoxGeometry(0.02, TH + 0.004, BH + 0.004), 0xb8553f, -BW / 2 + 0.006, (TH + 0.004) / 2, 0)); for (const z of [-0.04, 0.04]) L.push(part(new THREE.BoxGeometry(0.0022, 0.0012, 0.013), 0xd9d9d2, -BW / 2 + 0.007, TH + 0.0044, z));
  g.add(new THREE.Mesh(mergeGeometries(L), new THREE.MeshLambertMaterial({ vertexColors: true }))); L.forEach(q => q.dispose());
  g.position.set(FB.u, FY + RUG, FB.v); g.rotation.y = FB.a; APT.group.add(g); g.updateMatrixWorld(true); FB.g = g; noFilt(top, 0.92, 0, 20);
}

// ---------------------------------------------------------------- close up
const css = document.createElement('style'); css.textContent = `
#flipb{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity .4s var(--ek-ease,ease);background:rgba(24,22,19,.5);touch-action:none}
#flipb.on{opacity:1;pointer-events:auto}
#flipb canvas{position:absolute;inset:0;width:100%;height:100%;transform:translateY(16px);transition:transform .5s var(--ek-ease,ease)}
#flipb.on canvas{transform:none}
#flipb .k{position:absolute;left:50%;bottom:max(4vh,26px);transform:translateX(-50%);display:flex;gap:26px;font:500 11px/1 var(--ek-sans,Inter,sans-serif);letter-spacing:.1em;color:#efebe2;text-shadow:0 1px 6px rgba(0,0,0,.6);white-space:nowrap}
#flipb .k b{display:inline-block;min-width:20px;padding:3px 6px;margin-right:8px;border:1px solid rgba(239,235,226,.7);border-radius:2px;font-weight:600;text-align:center}
#flipb .k .again{opacity:0;transition:opacity .5s}#flipb.end .k .again{opacity:1}
html.touch #flipb .k b{display:none}
html.touch #flipb .k{font-size:13px;gap:20px;bottom:max(1vh,2px)}html.touch #flipb .k span{padding:15px 14px}html.touch body.flipon #tc *{visibility:hidden!important}`;/* (2026-12-29: a thumb's size, and nothing of the walk behind the book) */
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'flipb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Flip book');
el.innerHTML = '<canvas></canvas><div class="k"><span class="again"><b>C</b>again</span><span class="leave"><b>X</b>leave</span></div>'; document.body.appendChild(el);
const cv = el.querySelector('canvas'); let G = null, held = 0, drag = null, prev = 0;
/* a page let go: the first moment of a real page turning, very short and quiet */
const tick = () => { const b = recBuf('page'); if (!b || !AU.on || !AU.ctx || AU.ctx.state !== 'running') return; const c = AU.ctx, t = c.currentTime; let at = b.__at; if (at === undefined) { const d = b.getChannelData(0); let m = 0, k = 0; for (let i = 0; i < d.length; i += 8) { const v = Math.abs(d[i]); if (v > m) { m = v; k = i; } } at = b.__at = Math.max(0, k / b.sampleRate - 0.02); }
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = 1.25 + Math.random() * 0.5; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((0.05 + Math.random() * 0.03) * AU.vol.sfx, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085); s.connect(g); g.connect(AU.sfx || AU.master); s.start(t, at, 0.14); };
function paint(on) { const d = Math.min(2, window.devicePixelRatio || 1, 2600 / innerWidth), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (!G || cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; G = cv.getContext('2d'); }
  const k = Math.min(w * 0.92 / VW, h * 0.84 / VH, 1.6 * d); G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, w, h); G.translate(w / 2, h * 0.485); G.rotate(-0.021); G.scale(k, k); G.translate(-VW / 2 - 4, -VH / 2 + 10); book(G, FB.n, on); }
function loop(now) {
  if (!FB.open) return; requestAnimationFrame(loop); const dt = Math.min(0.1, (now - prev) / 1000); prev = now; if (S.menuOpen) return; FB.t += dt; if (!S.indoor) return closeFlip();
  if (!drag && FB.t > 0.7) FB.at += dt * FPS * (held < 0 ? -2.2 : held > 0 ? 2.4 : 1); FB.at = Math.max(0, Math.min(PAGES - 1, FB.at)); const n = Math.floor(FB.at); if (cv.width && Math.abs(cv.width / cv.height - innerWidth / innerHeight) > 0.02) FB.last = -1; el.classList.toggle('end', n >= PAGES - 1);
  if (n !== FB.n || FB.last < 0) { FB.n = n; FB.last = 1; paint(n < PAGES - 1); if (n % 2 === 0 && n < PAGES - 1) tick(); } else if (n >= PAGES - 1 && FB.last !== 2) { FB.last = 2; paint(false); }
}
export function openFlip() { if (FB.open) return; Object.assign(FB, { open: true, n: 0, at: 0, t: 0, last: -1 }); held = 0; drag = null; S.homeUI = true; el.classList.add('on'); el.classList.remove('end'); document.body.classList.add('tvfocus', 'noteon', 'flipon'); dog.sitReq = true; recPlay('page', { vol: 0.12, vary: 0.05 });
  try { document.fonts.load('700 46px Caveat').catch(() => {}); if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* no matter */ } prev = performance.now(); requestAnimationFrame(loop); }
export function closeFlip() { if (!FB.open) return; FB.open = false; setTimeout(() => { if (!FB.open && G) { cv.width = cv.height = 1; G = null; } }, 700); S.homeUI = false; el.classList.remove('on'); document.body.classList.remove('tvfocus', 'noteon', 'flipon'); dog.sitReq = false; recPlay('page', { vol: 0.1, vary: 0.05 }); if (window.__mikoLock) window.__mikoLock(); }
addEventListener('keydown', e => { if (!FB.open || S.menuOpen) return; const k = e.code; if (k === 'Escape' || e.metaKey || e.ctrlKey) return; if (/^Key[WASD]$/.test(k)) { if (!e.repeat && FB.t > 0.3) closeFlip(); return; }/* (walks off) */ e.preventDefault(); e.stopImmediatePropagation(); if (k === 'ArrowLeft') held = -1; else if (k === 'ArrowRight') held = 1;
  else if (!e.repeat && FB.t > 0.3) { if ((k === 'KeyC' || k === 'Enter') && FB.n >= PAGES - 1) { FB.at = 0; FB.last = -1; } else if (k === 'KeyX') closeFlip(); } }, true);
addEventListener('keyup', e => { if (!FB.open) return; const k = e.code; if (k === 'ArrowLeft' || k === 'ArrowRight') held = 0; }, true);
el.addEventListener('pointerdown', e => { if (FB.open && FB.t > 0.3) drag = { x: e.clientX, at: FB.at, m: 0, again: !!e.target.closest('.again') && el.classList.contains('end') }; });
addEventListener('pointermove', e => { if (!FB.open || !drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 8) drag.m = 1; if (drag.m) FB.at = drag.at - d / innerWidth * PAGES * 0.6;/* (bound on the left: pulled left, the next page) */ });
addEventListener('pointerup', () => { if (!FB.open || !drag) return; const d = drag; drag = null; if (d.m) return; if (d.again) { FB.at = 0; FB.last = -1; } else closeFlip(); });
addEventListener('pointercancel', () => { drag = null; });
addInteraction({ k: 'flipbook', label: 'X flip the pages', r: 0.8, size: 0.22, hi: false, p: () => [FB.u, 0.05, FB.v], ok: L => !!FB.g && L.y < 0.35, near: L => Math.hypot(L.u - FB.u, L.v - FB.v) * 0.6,/* (before the guitar and the drums round it) */ use: () => { goTo(null, [FB.u, FB.v]); openFlip(); } });
FURN.anim.push(() => { if (!FB.g) build(); });
try { window.__mikoFlip = { FB, open: openFlip, close: closeFlip }; } catch (e) {}/* (for tests) */
