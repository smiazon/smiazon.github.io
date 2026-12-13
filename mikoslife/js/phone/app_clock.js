// ============================================================================
//  Clock (2026-12-13, the owner: smiphone). The game's hour on a thin dial (an hour a minute, as the town's), the day, sunrise and
//  sunset; and a stopwatch in real seconds.
// ============================================================================
import { addCSS } from './phone.js';
import { CLK, RISE, SET as SUNSET, fmtClock } from '../daytime.js';
addCSS('sp-clock', `
#smiphone .ck{--acc:#ff9500;text-align:center}
#smiphone .ck .seg{margin:1em 2.6em 0}
#smiphone .ck canvas{display:block;margin:1.4em auto .6em;width:15em;height:15em}
#smiphone .ck .big{font-weight:200;font-size:3.6em;letter-spacing:-.02em;line-height:1.1;font-variant-numeric:tabular-nums}
#smiphone .ck .sm{opacity:.55;font-size:.9em;margin-top:.3em}
#smiphone .ck .sun{display:flex;justify-content:center;gap:2.4em;margin-top:1.6em;font-weight:300}#smiphone .ck .sun small{display:block;opacity:.5;font-size:.75em;letter-spacing:.06em;text-transform:uppercase}
#smiphone .ck .bt{display:flex;justify-content:center;gap:3em;margin-top:2.2em}
#smiphone .ck .bt button{width:4.6em;height:4.6em;border-radius:50%;border:0;cursor:pointer;background:rgba(127,127,127,.18);font-size:.95em}#smiphone .ck .bt button.go{background:rgba(76,217,100,.22);color:#2f9e4a}#smiphone .ck .bt button.st{background:rgba(255,59,48,.18);color:#d33}
#smiphone .ck .laps{margin-top:1.4em;text-align:left}
`);
export function app(P, el) {
  const f = P.frame(el, 'Clock', { acc: '#ff9500' }); el.classList.add('ck'); let tab = 0, run = false, t0 = 0, acc = 0, laps = [];
  f.body.innerHTML = `<div class="seg"><button class="on">Clock</button><button>Stopwatch</button></div><div class="pg"></div>`;
  const segs = [...f.body.querySelectorAll('.seg button')], pg = f.body.querySelector('.pg');
  segs.forEach((b, i) => b.addEventListener('click', () => show(i)));
  const sw = () => acc + (run ? performance.now() - t0 : 0), fmt = ms => { const s = ms / 1000, m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + (s % 60).toFixed(2).padStart(5, '0'); };
  let cv = null, cx = null;
  function show(i) { tab = i; segs.forEach((b, j) => b.classList.toggle('on', j === i)); cv = null;
    if (i === 0) { pg.innerHTML = `<canvas width="300" height="300"></canvas><div class="big"></div><div class="sm"></div><div class="sun"><div><small>Sunrise</small>${fmtClock(RISE)}</div><div><small>Sunset</small>${fmtClock(SUNSET)}</div></div>`; cv = pg.querySelector('canvas'); cx = cv.getContext('2d'); }
    else { pg.innerHTML = `<div class="big" style="margin-top:2.4em"></div><div class="bt"><button class="lp">Lap</button><button class="go">Start</button></div><div class="laps"></div>`;
      const go = pg.querySelector('.go'), lp = pg.querySelector('.lp');
      go.addEventListener('click', toggle); lp.addEventListener('click', () => { if (run) { laps.unshift(sw()); paintLaps(); } else { acc = 0; laps = []; paintLaps(); } }); paintLaps(); }
    paint(); }
  function toggle() { if (run) { acc += performance.now() - t0; run = false; } else { t0 = performance.now(); run = true; } const go = pg.querySelector('.go'), lp = pg.querySelector('.lp'); if (go) { go.textContent = run ? 'Stop' : 'Start'; go.className = run ? 'st' : 'go'; lp.textContent = run ? 'Lap' : 'Reset'; } }
  function paintLaps() { const L = pg.querySelector('.laps'); if (L) L.innerHTML = laps.map((l, i) => `<div class="row"><div class="tx"><b>Lap ${laps.length - i}</b></div><span>${fmt(l)}</span></div>`).join(''); }
  function paint() { if (tab === 0) { const h = ((CLK.h % 24) + 24) % 24; pg.querySelector('.big').textContent = fmtClock(h); pg.querySelector('.sm').textContent = P.day();
      const c = cx, R = 140; c.clearRect(0, 0, 300, 300); c.save(); c.translate(150, 150); c.lineCap = 'round';
      c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke();
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? 6 : 14; c.strokeStyle = i % 5 ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.7)'; c.lineWidth = i % 5 ? 1 : 2; c.beginPath(); c.moveTo(Math.sin(a) * (R - 6), -Math.cos(a) * (R - 6)); c.lineTo(Math.sin(a) * (R - 6 - l), -Math.cos(a) * (R - 6 - l)); c.stroke(); }
      const hand = (a, l, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-Math.sin(a) * 14, Math.cos(a) * 14); c.lineTo(Math.sin(a) * l, -Math.cos(a) * l); c.stroke(); };
      hand((h % 12) / 12 * Math.PI * 2, 72, 5, '#111'); hand((h % 1) * Math.PI * 2, 108, 3, '#111'); hand(((h * 60) % 1) * Math.PI * 2, 118, 1.4, '#ff9500');
      c.fillStyle = '#ff9500'; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); c.restore(); }
    else { const b = pg.querySelector('.big'); if (b) b.textContent = fmt(sw()); } }
  show(0);
  return { tick: paint, key(e) { const k = e.code; if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Tab') { show(1 - tab); return true; } if ((k === 'Space' || k === 'Enter') && tab === 1 && !e.repeat) { toggle(); return true; } return false; }, close() { cv = cx = null; } };
}
