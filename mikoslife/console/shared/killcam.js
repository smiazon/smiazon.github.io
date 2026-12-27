// LIMITLESS — shared KILLCAM replay system.
// Every console game can record its last few seconds and replay them as a slow-mo cinematic.
//
//   import { Killcam } from '../../shared/killcam.js';
//   const kc = new Killcam(rendererCanvas, { seconds: 4, fps: 30, width: 480 });
//   // in your loop, RIGHT AFTER renderer.render(...) (same frame, so WebGL buffer is still valid):
//   kc.capture();
//   // when something epic happens:
//   await kc.play({ title: 'KILLCAM', subtitle: 'FINAL KILL · ROUND 7', accent: '#ff2a2a', slowmo: 0.4 });
//   // kc.playing is true while the replay is on screen; pause your game while it is.
//
// Any key / click / gamepad A or Start skips the replay.
//
// Smooth on purpose: every frame remembers when it was taken, so the replay runs in even time even if the game did not,
// and the picture is drawn once at its own size. Colour, zoom, vignette and bars are left to the page's compositor.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const CSS = `
.kc-ov { position: fixed; inset: 0; z-index: 99999; background: #000; overflow: hidden; cursor: none; color: #fff; user-select: none; -webkit-user-select: none; transition: opacity .25s; --u: min(calc(100vh / 720), calc(100vw / 760)); }
.kc-ov canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: saturate(.78) contrast(1.08); will-change: transform; }
.kc-ov.frozen canvas { filter: saturate(.2) contrast(1.22); }
.kc-vig { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,.66) 100%); }
.kc-bar { position: absolute; left: 0; right: 0; height: 9vh; background: #000; transition: transform .28s cubic-bezier(.2,.7,.2,1); } .kc-bar.t { top: 0; transform: translateY(-100%); } .kc-bar.b { bottom: 0; transform: translateY(100%); } .kc-ov.on .kc-bar { transform: none; }
.kc-text { position: absolute; left: calc(48 * var(--u)); top: calc(9vh + 32 * var(--u)); right: calc(170 * var(--u)); }
.kc-title { font: 900 calc(46 * var(--u))/1.15 Impact, "Arial Black", sans-serif; transform-origin: 0 50%; animation: kc-slam .24s ease-out; text-shadow: 0 2px 10px rgba(0,0,0,.6); }
.kc-sub { font: 700 calc(20 * var(--u))/1.5 "Arial Narrow", Arial, sans-serif; text-transform: uppercase; text-shadow: 0 1px 6px rgba(0,0,0,.9); }
.kc-rec { position: absolute; right: calc(40 * var(--u)); top: calc(9vh + 30 * var(--u)); font: 700 calc(18 * var(--u))/1.4 ui-monospace, Menlo, Consolas, monospace; text-align: right; text-shadow: 0 1px 6px rgba(0,0,0,.9); }
.kc-rec i { display: inline-block; width: .8em; height: .8em; border-radius: 50%; margin-right: .6em; vertical-align: -.04em; animation: kc-rec 1s steps(1) infinite; }
@keyframes kc-slam { from { transform: scale(1.6); opacity: 0; } } @keyframes kc-rec { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .kc-title { animation: none; } .kc-bar { transition: none; } }`;

export class Killcam {
  constructor(source, opts = {}) {
    this.source = source;
    this.seconds = opts.seconds ?? 4;
    this.fps = opts.fps ?? 30;
    this.width = opts.width ?? 400;
    this.max = Math.round(this.seconds * this.fps);
    this.frames = []; // canvases, reused round and round
    this.times = []; // when each was taken, in even milliseconds of play
    this.head = 0;
    this.count = 0;
    this.lastCap = -1e9;
    this.clock = 0;
    this.playing = false;
    this.enabled = true;
  }

  _size() {
    const s = this.source;
    const w = this.width;
    const h = Math.max(1, Math.round(w * (s.height / Math.max(1, s.width))));
    return [w, h];
  }

  /** Call right after rendering each frame. Throttled to opts.fps. */
  capture(now = performance.now()) {
    if (!this.enabled || this.playing) return;
    const step = 1000 / this.fps, since = now - this.lastCap;
    if (since >= 0 && since < step - 3) return;
    this.lastCap = now;
    this.clock += since > 0 && since < step * 4 ? since : step; // a pause or a hidden tab leaves no hole in the replay
    const [w, h] = this._size();
    let c = this.frames[this.head];
    if (!c || c.width !== w || c.height !== h) {
      c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.g = c.getContext('2d', { alpha: false });
      this.frames[this.head] = c;
    }
    try { c.g.drawImage(this.source, 0, 0, w, h); } catch (e) { return; }
    this.times[this.head] = this.clock;
    this.head = (this.head + 1) % this.max;
    this.count = Math.min(this.count + 1, this.max);
  }

  clear() { this.count = 0; this.head = 0; }

  _ordered() {
    const out = [];
    for (let i = 0; i < this.count; i++) { const k = (this.head - this.count + i + this.max * 2) % this.max; out.push({ c: this.frames[k], t: this.times[k] }); }
    return out;
  }

  /**
   * Play the buffered seconds back as a cinematic.
   * opts: title, subtitle, accent (css color), slowmo (0.1..1), lastSeconds (how much of the buffer), freeze (ms on last frame)
   */
  play(opts = {}) {
    // tell the console about the moment (trophies, themes, afterglow), even if the replay itself can't play
    try {
      if (window.parent !== window) {
        const game = (location.pathname.match(/\/games\/([^/]+)\//) || [])[1] || '';
        window.parent.postMessage({ type: 'limitless:moment', game, title: String(opts.title ?? 'KILLCAM'), subtitle: String(opts.subtitle ?? '') }, '*');
      }
    } catch (e) { /* standalone or cross-origin: nothing to tell */ }
    if (this.playing || this.count < 4) return Promise.resolve(false);
    const accent = opts.accent ?? '#ff2a2a', subtitle = opts.subtitle ?? '';
    const slowmo = opts.slowmo ?? 0.4, freeze = opts.freeze ?? 900;
    const all = this._ordered(), end = all[all.length - 1].t, from = end - (opts.lastSeconds ?? this.seconds) * 1000;
    const frames = all.filter((f) => f.t >= from), start = frames[0].t, span = Math.max(1, end - start);
    this.playing = true;

    if (!document.getElementById('kc-css')) { const st = document.createElement('style'); st.id = 'kc-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = (cls, parent, text = '') => { const d = document.createElement('div'); d.className = cls; d.textContent = text; parent.appendChild(d); return d; };
    const ov = el('kc-ov', document.body), cv = document.createElement('canvas'); ov.appendChild(cv);
    cv.width = frames[0].c.width; cv.height = frames[0].c.height;
    const ctx = cv.getContext('2d', { alpha: false });
    el('kc-vig', ov); el('kc-bar t', ov); el('kc-bar b', ov);
    const text = el('kc-text', ov); el('kc-title', text, opts.title ?? 'KILLCAM').style.color = accent; if (subtitle) el('kc-sub', text, subtitle);
    const rec = el('kc-rec', ov), dot = document.createElement('i'), time = document.createElement('span'); dot.style.background = accent; rec.append(dot, time); el('', rec, `x${slowmo.toFixed(2)}`);
    requestAnimationFrame(() => ov.classList.add('on'));
    sting();

    return new Promise((resolve) => {
      const playMs = span / slowmo, total = playMs + freeze;
      let done = false, t = 0, last = 0, i = 0, drawn = -1, shown = '', held = null;

      const finish = () => {
        if (done) return;
        done = true;
        removeEventListener('keydown', skip, true);
        removeEventListener('pointerdown', skip, true);
        ov.style.opacity = '0';
        setTimeout(() => ov.remove(), 260);
        this.playing = false;
        resolve(true);
      };
      const skip = (e) => {
        if (t < 350 || e.repeat) return;
        e.preventDefault?.(); e.stopPropagation?.();
        finish();
      };
      addEventListener('keydown', skip, true);
      addEventListener('pointerdown', skip, true);

      const draw = (now) => {
        if (done) return;
        t += last ? Math.min(100, Math.max(0, now - last)) : 0; last = now; // held still while the console's menu is up
        // a button that was already down when the replay began has to be let go first
        const press = [...(navigator.getGamepads?.() || [])].some((p) => p && (p.buttons[0]?.pressed || p.buttons[9]?.pressed));
        if (held === null) held = press; else if (!press) held = false;
        if (press && !held && t > 350) return finish();
        if (t >= total) return finish();

        const at = start + Math.min(span, t * slowmo), frozen = t > playMs;
        while (i < frames.length - 2 && frames[i + 1].t <= at) i++;
        const a = frames[i], b = frames[i + 1], k = Math.min(1, Math.max(0, (at - a.t) / Math.max(1, b.t - a.t)));
        if (i + k !== drawn) {
          drawn = i + k;
          ctx.globalAlpha = 1; ctx.drawImage(a.c, 0, 0, cv.width, cv.height);
          if (k > 0.004) { ctx.globalAlpha = k; ctx.drawImage(b.c, 0, 0, cv.width, cv.height); }
        }
        // slow push-in, a harder punch on the last frame
        if (!calm.matches) {
          const f = t - playMs, zoom = 1 + Math.min(1, t / total) * 0.08 + (frozen ? Math.min(1, f / 180) * 0.06 : 0), shake = frozen ? Math.max(0, 1 - f / 300) * 6 : 0;
          cv.style.transform = `translate(${((Math.random() - 0.5) * shake).toFixed(2)}px,${((Math.random() - 0.5) * shake).toFixed(2)}px) scale(${zoom.toFixed(4)})`;
        }
        if (frozen) ov.classList.add('frozen');
        const s = `REC ${((at - start) / 1000).toFixed(2).padStart(5, '0')}`; if (s !== shown) time.textContent = shown = s;
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    });
  }
}

// short synthesized whoosh + low thump; silent when the console's sound is off
function sting() {
  try {
    if (JSON.parse(localStorage.getItem('limitless.console') || '{}').sound === false) return;
  } catch (e) { /* no settings to read */ }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = sting.ac || (sting.ac = new AC());
    const t = ac.currentTime;
    const len = ac.sampleRate * 0.8;
    if (!sting.buf) {
      sting.buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = sting.buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    }
    const n = ac.createBufferSource(); n.buffer = sting.buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.7);
    const g = ac.createGain(); g.gain.value = 0.35;
    n.connect(f).connect(g).connect(ac.destination); n.start(t);
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.5);
    const og = ac.createGain(); og.gain.setValueAtTime(0.6, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    o.connect(og).connect(ac.destination); o.start(t); o.stop(t + 0.6);
  } catch (e) { /* audio is optional */ }
}
