// Mabel: boot, the frame, and the test hook (window.__t). The story is in story.js, one file per act in scenes/.
import { B, clearCels, T } from './brush.js';
import { makePaper } from './paper.js';
import { I, bindInput, readInput, wake } from './input.js';
import { S, stepStage, drawStage, drawCursor, W, H } from './stage.js';
import { Snd } from './audio.js';
import { G, stepUI, drawUI, openMenu } from './ui.js';
import * as story from './story.js';
import { stepDev, drawDev, view as cam } from './dev.js';
const view = document.getElementById('view'), page = document.createElement('canvas'), g = page.getContext('2d', { alpha: true }); B.g = g; const paper = makePaper(view, page);
let vw = W, vh = H, ox = 0, oy = 0, q = 1, slow = 0, fast = 0; const V = [W, H], MAX = 1920;
function fit() {
  const cw = innerWidth || W, ch = innerHeight || H, dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(cw / W, ch / H) * .95; vw = cw / k; vh = ch / k; ox = (vw - W) / 2; oy = (vh - H) / 2; V[0] = vw; V[1] = vh; const px = Math.min(k * dpr, MAX / vw) ; view.width = Math.round(vw * px); view.height = Math.round(vh * px); const pp = Math.max(.7, px * q); page.width = Math.round(vw * pp); page.height = Math.round(vh * pp); B.px = pp; clearCels();
}
addEventListener('resize', fit); fit(); bindInput(view, (x, y) => [(x / innerWidth) * vw - ox, (y / innerHeight) * vh - oy]); wake(() => Snd.start());
function frame(dt) {
  if (!manual) Snd.tick(dt);
  readInput(dt, W, H); stepDev(dt); stepUI(dt); const r = story.DEV.on ? story.DEV.rate : 1; if (story.DEV.one) { story.DEV.one = 0; stepStage(1 / 30); } else if (!G.paused) { if (r > 1 && G.playing) for (let i = 1; i < r; i++) stepStage(dt); stepStage(dt * Math.min(1, r)); } else { S.t += 0; B.k = Math.floor(performance.now() / 125) % 24; }
  if (fast && (++slim % fast)) { I.menu.length = 0; I.type = 0; I.dev = false; return; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, page.width, page.height); const cz = cam.z; g.setTransform(B.px * cz, 0, 0, B.px * cz, (ox + cam.x) * B.px, (oy + cam.y) * B.px); B.sat = 1; B.i = 0;
  const sh = S.shake; if (sh > .1) { g.translate(Math.sin(S.t * 71) * sh, Math.cos(S.t * 83) * sh); S.shake *= .86; } drawStage(); g.setTransform(B.px, 0, 0, B.px, ox * B.px, oy * B.px); drawUI(); drawDev(dt); drawCursor(); paper.draw(V, B.k, S.pap, S.dry); I.menu.length = 0; I.type = 0; I.dev = false;
}
let last = 0, manual = false, slim = 0;
function loop(t) { requestAnimationFrame(loop); if (manual) return; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; const a = performance.now(); frame(dt); const c = performance.now() - a; window.__t.ms = c; if (dt > .024 || c > 14) slow++; else slow = Math.max(0, slow - .4); if (slow > 90 && q > .72) { q -= .14; slow = 0; fit(); } }
requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { if (document.hidden && !G.paused && G.playing && !manual) G.pause(); });
// tests: drive it by hand
window.__t = { fast(n) { fast = n; }, S, I, G, B, T, Snd, story,
  async step(ms, every = 1 / 60) { manual = true; let n = Math.round(ms / 1000 / every); while (n-- > 0) frame(every); return S.t; },
  sim(x, y, down) { I.sim = x === null ? null : { x, y, down: !!down }; }, go(c, st) { story.goto(c, st); }, live() { manual = false; last = performance.now(); }, frame,
  async drag(pts, ms = 500, end = true) { manual = true; const n = Math.max(2, Math.round(ms / 16.7)); for (let i = 0; i <= n; i++) { const u = i / n * (pts.length / 2 - 1), j = Math.min(pts.length / 2 - 2, u | 0), f = u - j; I.sim = { x: pts[j * 2] + (pts[j * 2 + 2] - pts[j * 2]) * f, y: pts[j * 2 + 1] + (pts[j * 2 + 3] - pts[j * 2 + 1]) * f, down: true }; frame(1 / 60); } if (end) { I.sim.down = false; frame(1 / 60); } },
  async tap(x, y) { manual = true; I.sim = { x, y, down: false }; frame(1 / 60); I.sim.down = true; frame(1 / 60); frame(1 / 60); I.sim.down = false; frame(1 / 60); },
  // a curious hand: random gestures on whatever is there, a picture every so often. returns where it got to
  async monkey(sec, o = {}) { manual = true; const log = []; let t = 0, next = o.first ?? 1, i = o.i ?? 95100, sd = o.seed || 5; const R = () => { sd = (sd * 48271) % 2147483647; return sd / 2147483647; }; const st = async (n) => { if (performance.now() - (this.br || 0) > 60) { await new Promise((r) => setTimeout(r, 4)); this.br = performance.now(); } while (n-- > 0) { frame(1 / 30); t += 1 / 30; if (o.i && t > next && i <= (o.max ?? 95199)) { next += o.every || 3; await this.shot(i++, o.w || 640); } } }; const key = () => story.at + ':' + S.panels.length; let k0 = '';
    while (t < sec && (o.until === undefined || !o.until())) { if (key() !== k0) { k0 = key(); log.push(Math.round(t) + 's ' + k0); } const L = S.panels.filter((p) => !p.gone && p.w > 60); if (!L.length) { await st(6); continue; } const p = L[Math.min(L.length - 1, Math.floor(R() * L.length * 1.2))], cx = p.x + p.w * (.3 + .4 * R()), cy = p.y + p.h * (.3 + .4 * R()), g = o.g ? o.g[Math.floor(R() * o.g.length)] : Math.floor(R() * 6); I.sim = { x: cx, y: cy, down: false }; await st(2);
      if (g === 0) { for (let q = 0; q < 4; q++) { I.sim = { x: cx, y: cy, down: true }; await st(2); I.sim = { x: cx, y: cy, down: false }; await st(5); } } else if (g === 1) { I.sim = { x: cx, y: cy, down: true }; await st(40); } else if (g === 2) { for (let q = 0; q < 3; q++) for (let j = 0; j <= 9; j++) { I.sim = { x: cx, y: p.y + p.h * (.75 - .055 * j), down: j < 9 }; await st(1); } } else if (g === 3) { for (let j = 0; j < 90; j++) { const a = j * .3, r = 30 + (j % 45) * 3.4; I.sim = { x: p.x + p.w / 2 + Math.cos(a) * r, y: p.y + p.h / 2 + Math.sin(a) * r, down: true }; await st(1); } } else if (g === 4) { for (let j = 0; j <= 24; j++) { I.sim = { x: p.x + p.w * (.2 + .025 * j), y: cy, down: true }; await st(1); } } else { for (let j = 0; j <= 24; j++) { I.sim = { x: cx, y: p.y + p.h * (.25 + .025 * j), down: true }; await st(1); } } I.sim = { x: I.sim.x, y: I.sim.y, down: false }; await st(o.rest ?? 4); }
    return log.join(' | ') + ' end ' + Math.round(t) + 's at ' + story.at + ' pics to ' + (i - 1); },
  shot(i, w = 1100) { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * view.height / view.width); paper.draw(V, B.k, S.pap, S.dry); c.getContext('2d').drawImage(view, 0, 0, c.width, c.height); return new Promise((r) => c.toBlob((b) => fetch('/__intro_frame?i=' + i, { method: 'POST', body: b }).then((x) => r(x.status)), 'image/jpeg', .88)); } };
story.boot(); openMenu(); if (/[?&]test/.test(location.search)) import('./test.js');
