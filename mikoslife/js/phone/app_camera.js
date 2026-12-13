// ============================================================================
//  Camera (2026-12-13, the owner: smiphone). When Miko has the polaroid, the Camera bub raises it (phone.js); otherwise this: the phone's
//  own camera. The viewfinder is the town as the game draws it (the middle of the picture, upright, copied each frame right after the
//  town's own frame), arrows or the wheel zoom; the shutter keeps a sharper copy in Photos (js/tools/photos.js).
// ============================================================================
import { addCSS } from './phone.js';
import { S, renderer } from '../core.js';
import { savePhoto } from '../tools/photos.js';
addCSS('sp-camera', `
#smiphone .cam{background:#000;color:#fff}
#smiphone .cam canvas.vf{position:absolute;left:0;right:0;top:4.4em;width:100%;height:calc(100% - 12em);object-fit:cover;background:#111}
#smiphone .cam .tp{position:absolute;top:2.6em;left:0;right:0;text-align:center;font-size:.75em;letter-spacing:.12em;color:#ffcc00}
#smiphone .cam .bt{position:absolute;left:0;right:0;bottom:1.8em;height:5.4em;display:flex;align-items:center;justify-content:space-between;padding:0 2em}
#smiphone .cam .sh{width:4.6em;height:4.6em;border-radius:50%;border:.28em solid #fff;background:radial-gradient(circle,#fff 0 58%,transparent 60%);cursor:pointer;padding:0;transition:transform .1s}#smiphone .cam .sh:active,#smiphone .cam .sh.dn{transform:scale(.9)}
#smiphone .cam .th{width:2.8em;height:2.8em;border-radius:50%;background:#222 center/cover;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);cursor:pointer}
#smiphone .cam .zm{width:2.8em;text-align:center;font-size:.8em;color:#ffcc00}
#smiphone .cam .fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
`);
export function app(P, el) {
  el.classList.add('cam'); el.innerHTML = `<div class="tp">PHOTO</div><canvas class="vf"></canvas><div class="bt"><div class="th"></div><button class="sh" type="button" aria-label="Shutter"></button><div class="zm">1x</div></div><div class="fl"></div>`;
  const vf = el.querySelector('.vf'), vc = vf.getContext('2d'), th = el.querySelector('.th'), zm = el.querySelector('.zm'); let z = 1, busy = false, lastU = '', ok = 0, want = false;
  const crop = (cw, ch, asp) => { let h = ch / z, w = h * asp; if (w > cw / z) { w = cw / z; h = w / asp; } return [(cw - w) / 2, (ch - h) / 2, w, h]; };
  function frame() { const cv = renderer.domElement, r = vf.getBoundingClientRect(); if (!r.width) return; const W = Math.round(r.width * Math.min(2, devicePixelRatio || 1)), H = Math.round(r.height * Math.min(2, devicePixelRatio || 1));
    if (vf.width !== W || vf.height !== H) { vf.width = W; vf.height = H; } const [x, y, w, h] = crop(cv.width, cv.height, W / H); try { vc.drawImage(cv, x, y, w, h, 0, 0, W, H); ok = 1; } catch (e) { } if (want) { want = false; capture(); } }/* (the shot taken here, in the frame: the town's picture is only there until it's shown) */
  function snap() { if (busy) return; busy = true; want = true; }
  async function capture() { P.blip('shut'); const sh = el.querySelector('.sh'); sh.classList.add('dn');
    const cv = renderer.domElement, o = document.createElement('canvas'), asp = vf.width / vf.height || 0.6, [x, y, w, h] = crop(cv.width, cv.height, asp); o.height = Math.min(1280, Math.round(h)); o.width = Math.round(o.height * asp);
    try { o.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, o.width, o.height); } catch (e) { }
    el.querySelector('.fl').animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
    let where = ''; try { const W = await import('../world.js'), A = await import('../actors.js'); where = S.indoor ? 'Home' : (W.streetAt(A.dog.pos.x, A.dog.pos.z) || ''); } catch (e) { }
    const t = document.createElement('canvas'); t.width = 120; t.height = 120; const g = t.getContext('2d'), s = Math.max(120 / o.width, 120 / o.height); g.drawImage(o, (120 - o.width * s) / 2, (120 - o.height * s) / 2, o.width * s, o.height * s);
    lastU = t.toDataURL('image/jpeg', 0.8); th.style.backgroundImage = `url("${lastU}")`; th.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    try { await savePhoto(o, { where, w: o.width }); } catch (e) { console.warn('smiphone camera:', e); } setTimeout(() => sh.classList.remove('dn'), 120); busy = false; }
  const zoom = d => { z = Math.max(1, Math.min(4, z * d)); zm.textContent = (Math.round(z * 10) / 10) + 'x'; };
  el.querySelector('.sh').addEventListener('click', snap); th.addEventListener('click', () => { P.home(); setTimeout(() => window.__mikoPhone && window.__mikoPhone.launch('photos'), 500); });
  vf.addEventListener('wheel', e => zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1), { passive: true });
  return { darkBar: true, tick: frame, key(e) { const k = e.code; if ((k === 'Space' || k === 'Enter' || k === 'KeyX') && !e.repeat) { snap(); return true; } if (k === 'ArrowUp' || k === 'KeyW') { zoom(1.15); return true; } if (k === 'ArrowDown' || k === 'KeyS') { zoom(1 / 1.15); return true; } return false; }, close() { vf.width = vf.height = 1; } };
}
