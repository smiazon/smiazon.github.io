// Loaded first in the console and in every game when they run inside Miko's flat (js/limitless.js). On its own page it does nothing.
//  1. every sound goes through one gain that follows the TV's volume (and is silent with the game's sound off)
//  2. every WebGL picture can be copied, so the TV in the room shows what is on
(() => {
  let host = null; try { for (let w = window; w !== w.parent; w = w.parent) if (w.parent.__limitlessHost) { host = w.parent.__limitlessHost; break; } } catch (e) { /* another origin */ }
  if (/[?&]mute/.test(location.search + (window.parent !== window ? window.parent.location.search : ''))) { const h = host; host = { vol: 0, off: h && h.off, get idle() { return h ? h.idle : false; } }; } // (tests: everything runs as it does, nothing is heard)
  window.__miko = host && host.off ? host : null; if (!host) return;
  const A = window.AudioContext, gains = new Set();
  if (A) {
    const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!host.vol) this.muted = true; return play.call(this); };
    class AC extends A {
      constructor(o) { super(o); const g = this.createGain(); g.gain.value = host.vol; g.connect(super.destination); this.__out = g; gains.add(g); }
      get destination() { return this.__out || super.destination; }
    }
    window.AudioContext = AC; window.webkitAudioContext = AC;
    setInterval(() => gains.forEach((g) => { if (g.__v !== host.vol) { g.__v = host.vol; g.gain.setTargetAtTime(host.vol, g.context.currentTime, 0.08); } }), 90);
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, o) { return get.call(this, t, /webgl/.test(t) ? { ...o, preserveDrawingBuffer: true } : o); };
})();
