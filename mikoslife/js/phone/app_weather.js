// ============================================================================
//  Weather (2026-12-13, the owner: smiphone). The town's own sky (main.js: the weather turns on its own every few minutes,
//  window.__mikoWX), the hour, a guess at the degrees from the month and the hour (a Montréal year), and the next hours' sun.
// ============================================================================
import { addCSS } from './phone.js';
import { S } from '../core.js';
import { CLK, sunAt, fmtClock } from '../daytime.js';
addCSS('sp-weather', `
#smiphone .wx{background:linear-gradient(180deg,var(--w0),var(--w1));color:#fff;text-align:center}
#smiphone .wx .nav{background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}#smiphone .wx .nav .l{color:#fff}
#smiphone .wx .pl{font-size:1.5em;font-weight:300;margin-top:.6em}
#smiphone .wx .dg{font-size:6em;font-weight:200;line-height:1;margin:.12em 0 .05em;letter-spacing:-.04em}
#smiphone .wx .cd{font-weight:300;opacity:.9}
#smiphone .wx canvas{display:block;width:8em;height:8em;margin:.6em auto 0}
#smiphone .wx .hrs{display:flex;justify-content:space-between;margin:1.4em 1em 0;padding:1em .4em;border-top:.5px solid rgba(255,255,255,.35);border-bottom:.5px solid rgba(255,255,255,.35)}
#smiphone .wx .hrs div{display:flex;flex-direction:column;align-items:center;gap:.45em;font-size:.8em;font-weight:300}#smiphone .wx .hrs i{width:1.3em;height:1.3em;border-radius:50%;background:#ffd34d;box-shadow:0 0 .6em rgba(255,211,77,.7)}#smiphone .wx .hrs i.n{background:none;box-shadow:inset .35em -.2em 0 #e8ecff}
#smiphone .wx .nx{margin-top:1.1em;font-size:.9em;font-weight:300;opacity:.85}
`);
const NORM = [[-10, -5], [-8, -3], [-3, 3], [4, 11], [11, 19], [16, 24], [19, 27], [18, 25], [13, 20], [6, 13], [0, 6], [-6, -1]];/* (a Montréal year: the month's night low and day high) */
const NAME = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Thunder', snow: 'Snow' };
export function app(P, el) {
  const f = P.frame(el, ''); el.classList.add('wx'); let acc = 9;
  f.body.innerHTML = `<div class="pl">Montréal</div><canvas width="200" height="200"></canvas><div class="dg"></div><div class="cd"></div><div class="hrs"></div><div class="nx"></div>`;
  const cv = f.body.querySelector('canvas'), c = cv.getContext('2d');
  function kind() { const WX = window.__mikoWX, k = S.weather === 'snow' ? 'snow' : S.storm ? 'storm' : (WX && (WX.force || WX.k)) || S.weather || 'clear'; return NAME[k] ? k : 'clear'; }
  function temp(h, k) { const m = new Date().getMonth(), [lo, hi] = NORM[m], el = sunAt(h), u = Math.max(0, Math.min(1, (el + 10) / 60)); let t = lo + (hi - lo) * u; if (k === 'rain' || k === 'storm') t -= 2; if (k === 'cloudy') t -= 1; if (k === 'snow') t = Math.min(t, -2); return Math.round(t); }
  function draw(k, day, t) { c.clearRect(0, 0, 200, 200); c.lineCap = 'round';
    if (k === 'clear') { if (day) { c.fillStyle = '#ffd34d'; c.shadowColor = 'rgba(255,211,77,.8)'; c.shadowBlur = 30; c.beginPath(); c.arc(100, 100, 40, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,230,140,.8)'; c.lineWidth = 4;
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.2; c.beginPath(); c.moveTo(100 + Math.cos(a) * 54, 100 + Math.sin(a) * 54); c.lineTo(100 + Math.cos(a) * 66, 100 + Math.sin(a) * 66); c.stroke(); } }
      else { c.fillStyle = '#eef0ff'; c.beginPath(); c.arc(100, 100, 40, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(122, 86, 36, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; } return; }
    const cloud = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.arc(x - 26 * s, y, 22 * s, 0, 7); c.arc(x, y - 16 * s, 30 * s, 0, 7); c.arc(x + 28 * s, y, 22 * s, 0, 7); c.rect(x - 26 * s, y - 4 * s, 54 * s, 26 * s); c.fill(); };
    if (k === 'cloudy' && day) { c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(128, 70, 28, 0, 7); c.fill(); }
    cloud(100 + Math.sin(t * 0.4) * 4, 100, 1.2, k === 'storm' ? '#c9cede' : '#ffffff');
    if (k === 'rain' || k === 'storm') { c.strokeStyle = 'rgba(200,225,255,.9)'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const x = 66 + i * 14, y = 140 + ((t * 70 + i * 13) % 40); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 10); c.stroke(); } }
    if (k === 'storm' && (t % 3) < 0.15) { c.fillStyle = '#ffe36b'; c.beginPath(); c.moveTo(104, 128); c.lineTo(90, 156); c.lineTo(102, 156); c.lineTo(94, 182); c.lineTo(116, 148); c.lineTo(104, 148); c.lineTo(112, 128); c.fill(); }
    if (k === 'snow') { c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { const x = 64 + i * 10 + Math.sin(t + i) * 4, y = 140 + ((t * 24 + i * 9) % 44); c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } } }
  function paint(dt) { acc += dt; const t = performance.now() / 1000, k = kind(), h = ((CLK.h % 24) + 24) % 24, day = sunAt(h) > -2; draw(k, day, t); if (acc < 1) return; acc = 0;
    el.style.setProperty('--w0', day ? (k === 'clear' ? '#3d8fe0' : '#6f8399') : '#1b2346'); el.style.setProperty('--w1', day ? (k === 'clear' ? '#8fd0ff' : '#a9b6c4') : '#3b3f6e');
    f.body.querySelector('.dg').textContent = temp(h, k) + '°'; f.body.querySelector('.cd').textContent = NAME[k] + '  ' + fmtClock(h);
    let s = ''; for (let i = 1; i <= 6; i++) { const hh = (Math.floor(h) + i * 2) % 24; s += `<div>${String(hh).padStart(2, '0')}<i class="${sunAt(hh) > -2 ? '' : 'n'}"></i>${temp(hh, k)}°</div>`; } f.body.querySelector('.hrs').innerHTML = s;
    const WX = window.__mikoWX; f.body.querySelector('.nx').textContent = WX && !WX.force && WX.t > 0 ? 'Changing in ' + Math.max(1, Math.round(WX.t / 60)) + ' min' : ''; }
  paint(1);
  return { darkBar: true, tick: paint, close() { } };
}
