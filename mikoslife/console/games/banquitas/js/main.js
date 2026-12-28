// BANQUITAS. Starts everything, keeps the clock, and joins the menus to the pitch.
import * as THREE from 'three';
import { S, load, save } from './core/save.js';
import { Input, FAKE } from './core/input.js';
import { juke, booth, crowd, peek, wake, loadFx, volumes, SFX } from './core/sound.js';
import { openBooth, boothFigures } from './art/booth.js';
import { Figures } from './art/puppets.js';
import { View } from './match/view.js';
import { Hud } from './match/hud.js';
import { Play } from './match/play.js';
import { controls } from './match/controls.js';
import { Shell, el, sideBadge, loadCrests, BALL, esc } from './ui/kit.js';
import { Shards } from './ui/shards.js';
import { FORMS } from './data/rivals.js';
const FEWTIPS = ['The walls are in play. Use them.', 'No keeper here. Any shot on target counts.', 'You must be in their half to score.', 'Space does a skill move. It depends on the stick.', 'Tired legs turn slower.'], TIPS = ['Tap pass for feet. Hold it for space.', 'Hold shoot longer for power. The aim is taken care of.', 'Press through ball when somebody is already running.', 'Space does a skill move. It depends on the stick.', 'Tired legs turn slower. Five changes are allowed.', 'Green lines between cards make both players better.', 'A form arrow pointing up is worth two points on every number.', 'Doubles can be sold in one go after a pack.', 'Send help with through ball when you defend.', 'Rain makes the ball run. Snow makes it stop.'];
import { screens } from './ui/screens.js';
import { lineupScreens } from './ui/lineup.js';
import { clubScreens } from './ui/club.js';
import { storeScreens } from './ui/store.js';
import { after } from './ui/after.js';
import { compScreens } from './ui/comp.js';
import { Dev } from './ui/dev.js';
import { running, result } from './data/comp.js';
import { tidy } from './data/state.js';
load(); tidy(); save(); const $ = (q) => document.querySelector(q), cv = $('#gl');
const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = true;
openBooth(r); const figs = new Figures(r), view = new View(r, figs), hud = new Hud($('#hud')), sh = new Shell($('#ui'), $('#over')); sh.shards = new Shards(r, sh.back0);
const app = {
  view,
  leave() { save(); parent.postMessage({ type: 'limitless:home' }, '*'); },
  resize() { const q = S.settings.quality, pr = Math.min(devicePixelRatio || 1, q === 'low' ? 1 : 1.6); r.setPixelRatio(pr); r.setSize(innerWidth, innerHeight, false); view.size(innerWidth, innerHeight); },
  async match(o) { if (this.busy) return; this.busy = true; o.human = o.human !== false; const [ta, tb] = o.teams, run = (t, k) => { const f = o.mode === 'ut' ? (k ? FORMS[o.rival.id] || '' : S.data.run.slice(0, 5).reverse().map((x) => (x.w > 0 ? 'W' : x.w < 0 ? 'L' : 'D')).join('')) : ''; return f ? `<em>${[...f].map((c) => `<i class="${c}">${c}</i>`).join('')}</em>` : ''; }, l = el('div', 'load', document.body, `<div class="vs2"><div class="l">${sideBadge(o, 0)}<h2>${esc(ta.name)}</h2><p>${ta.few || ta.form || ''}</p>${run(ta, 0)}</div><b>v</b><div class="r">${sideBadge(o, 1)}<h2>${esc(tb.name)}</h2><p>${tb.few || tb.form || ''}</p>${run(tb, 1)}</div></div><div class="gd"><span>${o.ground || 'The Old Port'}</span></div><div class="lt"><b>Tip</b>${((l) => l[Math.random() * l.length | 0])(o.n < 5 ? FEWTIPS : TIPS)}</div><div class="br"><i></i></div><div class="rb">${BALL}</div>`), bar = l.querySelector('.br i'), rb = l.querySelector('.rb'); let n = 0; const step = () => { bar.style.width = rb.style.left = Math.min(97, ++n * 4) + '%'; return new Promise((f) => { let d = false; const g = () => { if (!d) { d = true; f(); } }; requestAnimationFrame(g); setTimeout(g, 30); }); }; await step(); sh.hide(); try { await play.start(o, step); for (let i = 0; i < 3; i++) { view.frame(1e-4); await step(); } /* the first pictures are the dear ones: they are made behind the curtain */ cv.classList.add('on'); } catch (e) { console.error(e); cv.classList.remove('on'); sh.home('home'); } l.remove(); this.busy = false; Input.flush(); },
  back(name) { cv.classList.remove('on'); juke.want(true, 1); sh.home(name); if (name !== 'home') sh.stack = [['home', undefined]]; },
  quit(play) { const ut = play.o.mode === 'ut', g = play.g; if (ut) { const D = S.data; D.played++; D.lost++; D.run.unshift({ r: play.o.rival.id, s: g.score.slice(), w: -1 }); D.xp = Math.max(0, D.xp - 20); save(); } while (sh.modal.length) sh.close(); play.finish(); const c = play.o.comp && running(play.o.comp); if (c) { if (c.hold) result(c, 0, 0, [], [0, 1]); else result(c, 0, 3); this.comp(c.k); return; } this.back(ut ? 'club' : 'home'); },
  /** back to the table or the bracket */
  comp(k, gift) { this.back('home'); sh.home(gift?.win ? 'champs' : k, gift?.win ? { k, ...gift } : undefined); sh.stack = [['home', undefined], ['comps', undefined]]; if (gift && !gift.win && gift.coins) setTimeout(() => sh.say(`You earned ${gift.coins} coins`), 900); },
};
screens(sh, app); lineupScreens(sh, app); clubScreens(sh, app); storeScreens(sh, app); compScreens(sh, app); const play = new Play(view, hud, after(sh, app));
const dev = app.dev = new Dev(app, sh, play, view, r); addEventListener('resize', () => app.resize()); app.resize();
let last = performance.now(), T = 0; const perf = { n: 0, ms: 0, worst: 0 };
function frame(dt, draw = true) {
  T += dt; const t0 = performance.now(); Input.poll(T * 1000); let keep = false; if (play.on) { if (sh.modal.length) { sh.tick(dt, T); if (play.on) play.frame(play.paused ? 0 : dt, draw); } else { const d = dev.tick(dt); if (d > 0) { play.frame(d, draw); keep = play.keep; } else if (draw) view.frame(dt); } dev.draw(); } else sh.tick(dt, T); if (!keep) Input.endFrame(); const ms = performance.now() - t0; perf.n++; perf.ms += ms; if (ms > perf.worst) perf.worst = ms;
}
let hold = false; function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!hold && !app.busy) { frame(dt); dev.count(dt); } }
loadCrests(); juke.want(true, 1); sh.open('title'); requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { if (document.hidden && play.on && !play.paused && ['play', 'card'].includes(play.st) && !hold) play.pause(); });

// for the tests: step the game by hand, press keys, take a picture
window.__t = {
  THREE, S, Input, dev, FAKE, sh, app, play, view, juke, booth, crowd, controls, peek, perf, wake, loadFx,
  hold(v = true) { hold = v; last = performance.now(); }, step(ms = 16.7, n = 1, draw = false) { for (let i = 0; i < n; i++) frame(ms / 1000, draw && i === n - 1); }, tap(c, n = 1) { for (let i = 0; i < n; i++) { FAKE.tap(c); frame(1 / 60, false); } }, go(n, a) { while (sh.modal.length) sh.close(); return sh.go(n, a); },
  /** the canvas as it is now, saved by the dev server as a picture */
  async shot(n, w = 1280) { frame(1e-4, true); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * cv.height / cv.width); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); const b = await new Promise((f) => c.toBlob(f, 'image/jpeg', 0.9)); await fetch('/__intro_frame?i=' + n, { method: 'POST', body: b }); return n; },
};
