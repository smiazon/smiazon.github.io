// ============================================================================
//  Videos (2026-12-13, the owner: smiphone). The clips the flat's TV has (home.js CH: assets/tv, the owner's own, never shipped), each
//  only when this copy has it. A list with stills, a player: tap it to pause, the bar to seek, the corners to turn it on its side.
//  Its sound through the game's (silent with the sound off).
// ============================================================================
import { addCSS, esc } from './phone.js';
import { has as hasMedia } from '../media.js';
import { AU } from '../audio.js';
const CLIPS = [['ch1', 'The Secret Box', 'SpongeBob'], ['ch2', 'Band Geeks', 'SpongeBob'], ['ch3', 'Free Churro', 'BoJack'], ['ch4', 'The Showstopper', 'BoJack'], ['ch5', 'Colombia vs Portugal', 'World Cup 2026']]
  .map(([n, name, by]) => ({ src: `assets/tv/${n}.mp4`, th: `assets/tv/thumbs_media/${n}.jpg`, name, by })).filter(c => hasMedia(c.src));
addCSS('sp-videos', `
#smiphone .vid{--acc:#ff3b30}
#smiphone .vid .row{min-height:5.2em}#smiphone .vid .row .im{width:7.2em;height:4.05em;border-radius:.3em;background:#222 center/cover;flex:none}
#smiphone .vid .pl{position:absolute;inset:0;z-index:8;background:#000;display:none}
#smiphone .vid .pl.on{display:block}
#smiphone .vid .box{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);transition:transform .4s cubic-bezier(.2,.8,.2,1),width .4s,height .4s}
#smiphone .vid .box video{display:block;width:100%;height:100%;object-fit:contain;background:#000}
#smiphone .vid .pl.wide .box{left:50%;top:50%;width:var(--sh);height:var(--sw);transform:translate(-50%,-50%) rotate(90deg)}
#smiphone .vid .ov{position:absolute;left:0;right:0;bottom:0;padding:.6em 1em 1em;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.65));color:#fff;transition:opacity .4s}
#smiphone .vid .ov .tp{display:flex;align-items:center;gap:.6em}#smiphone .vid .ov b{flex:1;font-weight:400;font-size:.9em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#smiphone .vid .ov .scrub{color:#fff}#smiphone .vid .ov .tm{font-size:.72em;opacity:.7;font-variant-numeric:tabular-nums}
#smiphone .vid .pl.idle .ov{opacity:0}
#smiphone .vid .pl:not(.wide) .ov{top:100%;bottom:auto;background:none;padding-top:1em}#smiphone .vid .pl.idle:not(.wide) .ov{opacity:1}
`);
const mmss = s => { s = Math.max(0, s | 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export function app(P, el) {
  const f = P.frame(el, 'Videos', { acc: '#ff3b30' }); el.classList.add('vid'); let sel = 0, v = null, src = null, g = null, idle = 0, pl = null, wasMus = false;
  f.body.innerHTML = CLIPS.length ? CLIPS.map((c, i) => `<div class="row" data-i="${i}"><span class="im" style="${hasMedia(c.th) ? `background-image:url('${c.th}')` : ''}"></span><div class="tx"><b>${esc(c.name)}</b><small>${esc(c.by)}</small></div></div>`).join('') : '<div class="empty">No videos</div>';
  const rows = [...f.body.querySelectorAll('.row')]; rows.forEach(r => r.addEventListener('click', () => play(+r.dataset.i)));
  const mark = () => rows.forEach((r, i) => r.classList.toggle('f', i === sel)); mark();
  function play(i) { const c = CLIPS[i]; if (!c) return; sel = i; stop(); const m = window.__mikoPhoneMedia; if (m && m.playing()) { m.toggle(); wasMus = true; }
    pl = document.createElement('div'); pl.className = 'pl on'; const S = P.scr(); pl.style.setProperty('--sw', S.offsetWidth + 'px'); pl.style.setProperty('--sh', S.offsetHeight + 'px');
    pl.innerHTML = `<div class="box"><video playsinline preload="auto"></video><div class="ov"><div class="tp"><b>${esc(c.name)}</b><button class="ib wd" type="button">${P.glyph('wide')}</button></div><div class="scrub"><i></i><b></b></div><div class="tm"></div></div></div>`;
    el.appendChild(pl); v = pl.querySelector('video'); const box = pl.querySelector('.box'); box.style.height = (S.offsetWidth * 9 / 16) + 'px';
    const ctx = AU.ctx; if (ctx && AU.sfx) { try { src = ctx.createMediaElementSource(v); g = ctx.createGain(); g.gain.value = 1; src.connect(g); g.connect(AU.sfx); } catch (e) { src = null; } } if (!src) v.muted = !AU.on;
    v.src = c.src; v.play().catch(() => { }); P.setDark(true); idle = 0;
    pl.querySelector('.wd').addEventListener('click', e => { e.stopPropagation(); wide(); });
    const sc = pl.querySelector('.scrub'); let drag = false; const seek = e => { if (!v.duration) return; const r = sc.getBoundingClientRect(), wd = pl.classList.contains('wide'); const u = wd ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; v.currentTime = Math.max(0, Math.min(1, u)) * v.duration; };
    sc.addEventListener('pointerdown', e => { e.stopPropagation(); drag = true; sc.setPointerCapture(e.pointerId); seek(e); }); sc.addEventListener('pointermove', e => { if (drag) seek(e); }); sc.addEventListener('pointerup', e => { e.stopPropagation(); drag = false; });
    pl.addEventListener('click', e => { if (e.target.closest('.ov')) return; idle = 0; v.paused ? v.play().catch(() => { }) : v.pause(); }); pl.addEventListener('pointermove', () => { idle = 0; }); }
  function wide() { if (!pl) return; const on = !pl.classList.contains('wide'); pl.classList.toggle('wide', on); const S = P.scr(), box = pl.querySelector('.box'); box.style.height = on ? '' : (S.offsetWidth * 9 / 16) + 'px'; }
  function stop() { if (!v) return; v.pause(); v.removeAttribute('src'); v.load(); try { if (src) src.disconnect(); if (g) g.disconnect(); } catch (e) { } src = g = null; pl.remove(); pl = v = null; P.setDark(false);
    if (wasMus) { wasMus = false; const m = window.__mikoPhoneMedia; if (m && !m.playing()) m.toggle(); } }
  return {
    tick(dt) { if (!v) return; idle += dt; const d = v.duration || 0, c = v.currentTime || 0, u = d ? c / d * 100 : 0, sc = pl.querySelector('.scrub'); sc.querySelector('i').style.width = u + '%'; sc.querySelector('b').style.left = u + '%';
      pl.querySelector('.tm').textContent = mmss(c) + '  /  ' + mmss(d); pl.classList.toggle('idle', !v.paused && idle > 2.5); },
    key(e) { const k = e.code; if (v) { idle = 0; if ((k === 'Space' || k === 'Enter' || k === 'KeyX') && !e.repeat) { v.paused ? v.play().catch(() => { }) : v.pause(); return true; }
        if (k === 'ArrowRight' || k === 'KeyD') { v.currentTime = Math.min(v.duration || 0, v.currentTime + 10); return true; } if (k === 'ArrowLeft' || k === 'KeyA') { v.currentTime = Math.max(0, v.currentTime - 10); return true; }
        if (k === 'KeyF' || k === 'ArrowUp' || k === 'ArrowDown') { wide(); return true; } return false; }
      if (!CLIPS.length) return false; if (k === 'ArrowDown' || k === 'KeyS') { sel = Math.min(CLIPS.length - 1, sel + 1); mark(); return true; } if (k === 'ArrowUp' || k === 'KeyW') { sel = Math.max(0, sel - 1); mark(); return true; }
      if (k === 'Enter' || k === 'Space' || k === 'KeyX') { play(sel); return true; } return false; },
    back() { if (v) { stop(); return true; } return false; },
    close() { stop(); } };
}
