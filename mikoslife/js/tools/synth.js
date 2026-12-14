// ============================================================================
//  The pocket synth (2026-12-13, the owner: "mini portable synth: a small keyboard overlay, a few sounds, plays on the same key strip
//  idea as the recorder"). Its pocket key takes it out: she sits with it in her paws (she holds still), a little keyboard comes up.
//  A S D F G H J K: C D E F G A B C, the recorder's strip. 1 to 4: Soft, Chip, Bell, Pad. Up and down:
//  the octave. C, Esc or its pocket key again: put away. One small voice per key held, into the effects bus (audio.js).
//  The keys can be tapped too (touch), each a key press.
// ============================================================================
import { register } from '../inventory.js';
import { S } from '../core.js';
import { AU } from '../audio.js';

const KEYS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'], NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], SEMI = [0, 2, 4, 5, 7, 9, 11, 12];
const SOUNDS = [
  { n: 'Soft', wave: 'triangle', lp: 2400, a: 0.01, d: 0.4, s: 0.55, r: 0.35, g: 0.2 },
  { n: 'Chip', wave: 'square', lp: 5200, a: 0.005, d: 0.08, s: 0.6, r: 0.06, g: 0.06 },
  { n: 'Bell', wave: 'sine', lp: 9000, a: 0.002, d: 1.4, s: 0, r: 0.9, g: 0.22, fm: 3.5 },
  { n: 'Pad', wave: 'sawtooth', lp: 1300, a: 0.25, d: 0.5, s: 0.7, r: 0.8, g: 0.06, det: 7 }];
const Y = { out: false, snd: 0, oct: 0, v: new Map(), hold: false };

// ---------------------------------------------------------------- the sound
function on(i) { const c = AU.ctx; if (!c || !AU.on) return; off(i, true); const P = SOUNDS[Y.snd], f = 261.63 * Math.pow(2, Y.oct + SEMI[i] / 12), t = c.currentTime, out = AU.sfx || AU.master || c.destination;
  const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = P.lp; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(P.g, t + P.a);
  g.gain.setTargetAtTime(P.g * P.s + 0.0001, t + P.a, P.d / 3); g.connect(lp); lp.connect(out); const os = [];
  const add = (fr, k, det = 0) => { const o = c.createOscillator(); o.type = P.wave; o.frequency.value = fr; o.detune.value = det; const og = c.createGain(); og.gain.value = k; o.connect(og); og.connect(g); o.start(t); os.push(o); return o; };
  const o1 = add(f, 1); if (P.det) { add(f, 0.7, P.det); add(f, 0.7, -P.det); }
  if (P.fm) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = f * P.fm; mg.gain.setValueAtTime(f * 1.2, t); mg.gain.setTargetAtTime(0, t, 0.25); m.connect(mg); mg.connect(o1.frequency); m.start(t); os.push(m); }
  Y.v.set(i, { g, os, r: P.r, c }); key(i, true); }
function off(i, now) { const v = Y.v.get(i); if (!v) return; Y.v.delete(i); const t = v.c.currentTime, r = now ? 0.02 : v.r; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.setTargetAtTime(0, t, r / 3);
  for (const o of v.os) try { o.stop(t + r + 0.15); } catch (e) {} if (!now) key(i, false); }
const allOff = () => { for (const i of [...Y.v.keys()]) off(i); };

// ---------------------------------------------------------------- the little keyboard
const css = document.createElement('style'); css.textContent = `
#synthkb{position:fixed;left:50%;bottom:calc(var(--sa-b,18px) + 62px);transform:translate(-50%,14px);z-index:24;opacity:0;pointer-events:none;transition:opacity .35s,transform .45s cubic-bezier(.2,.9,.3,1.2)}
#synthkb.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
#synthkb .bd{padding:10px 12px 12px;border-radius:10px;background:linear-gradient(#e9e2d2,#d8cfbb);box-shadow:0 6px 18px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.6);color:#2a241d}
#synthkb .top{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:8px;font:600 10px/1 var(--ek-sans,sans-serif);letter-spacing:.14em;text-transform:uppercase}
#synthkb .sn{display:flex;gap:6px}#synthkb .sn b{padding:3px 6px;border-radius:4px;font-weight:600;opacity:.5;cursor:pointer}#synthkb .sn b.on{opacity:1;background:#2a241d;color:#efe7d6}
#synthkb .kb{display:flex;gap:3px}
#synthkb .k{width:34px;height:74px;border-radius:0 0 6px 6px;background:linear-gradient(#fffdf8,#efe8da);box-shadow:inset 0 -3px 0 rgba(0,0,0,.12),0 1px 2px rgba(0,0,0,.3);display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:6px;box-sizing:border-box;font:600 11px/1.1 var(--ek-sans,sans-serif);cursor:pointer;transition:transform .06s,background .06s}
#synthkb .k small{font-weight:500;opacity:.45;margin-top:3px}
#synthkb .k.on{transform:translateY(2px);background:linear-gradient(#f3e3bf,#e8cf9a);box-shadow:inset 0 -1px 0 rgba(0,0,0,.12)}
#synthkb .oc{font-variant-numeric:tabular-nums;opacity:.7}
body:is(.nohud,.menuon,.pausemenu,.bagon) #synthkb{visibility:hidden}`; document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'synthkb';
el.innerHTML = `<div class="bd"><div class="top"><div class="sn">${SOUNDS.map((s, i) => `<b data-s="${i}">${i + 1} ${s.n}</b>`).join('')}</div><span class="oc"></span></div>
<div class="kb">${NAMES.map((n, i) => `<div class="k" data-i="${i}">${KEYS[i].slice(3)}<small>${n}</small></div>`).join('')}</div></div>`;
document.body.appendChild(el);
const kEls = [...el.querySelectorAll('.k')];
function key(i, d) { if (kEls[i]) kEls[i].classList.toggle('on', d); }
function paint() { el.querySelectorAll('.sn b').forEach((b, i) => b.classList.toggle('on', i === Y.snd)); el.querySelector('.oc').textContent = `Octave ${Y.oct + 4}  ↑ ↓`; }
el.querySelectorAll('.sn b').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Y.snd = +b.dataset.s; paint(); }));
kEls.forEach((k, i) => { k.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on(i); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) k.addEventListener(ev, () => off(i)); });

function up() { Y.out = true; Y.hold = S.camHold; S.camHold = true; el.classList.add('on'); paint(); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} }
function away() { if (!Y.out) return; Y.out = false; allOff(); el.classList.remove('on'); if (!document.body.classList.contains('icamon')) S.camHold = false; if (window.__mikoLock) window.__mikoLock(); }
register({ id: 'synth', name: 'Pocket synth', takes: ['paws', 'music'],
  icon: '<path d="M5.6 16.6c0-1.6 1-2.6 2.6-2.6h31.6c1.6 0 2.6 1 2.6 2.6v17c0 1.6-1 2.6-2.6 2.6H8.2c-1.6 0-2.6-1-2.6-2.6l-.1-17.8"/><path d="M5.8 22.2c12.2-.3 24.3.2 36.4-.1"/><path d="M12 22.3v13.6M19 22.1v13.8M26 22.3v13.6M33 22.1v13.8"/><path d="M13.3 18.5Q13.1 19.0 12.7 19.3Q12.2 19.5 11.7 19.3Q11.2 19.3 10.8 18.8Q10.5 18.4 10.6 17.9Q10.6 17.3 11.1 17.0Q11.4 16.6 11.9 16.6Q12.5 16.6 12.9 16.9Q13.3 17.2 13.3 17.8Q13.5 18.3 13.2 18.7"/><path d="M18.8 19.2Q18.3 19.5 17.8 19.4Q17.2 19.3 16.9 18.9Q16.6 18.5 16.6 18.0Q16.6 17.4 17.0 17.1Q17.3 16.6 17.8 16.6Q18.4 16.5 18.8 16.8Q19.2 17.1 19.3 17.7Q19.5 18.2 19.2 18.6Q19.0 19.1 18.5 19.3"/><path d="M28 18.1h10"/>',/* (drawn in ink, 2026-12-14) */
  active: () => Y.out, use: () => Y.out ? away() : up(), stop: away,
  key(e, p) { if (!Y.out) return false; if (e.code === 'F13' || e.code === 'F14') return false;
    if (p === 'Escape' || p === 'KeyC') { away(); return true; }
    const i = KEYS.indexOf(p); if (i >= 0) { if (!e.repeat) on(i); return true; }
    if (/^Digit[1-4]$/.test(p)) { Y.snd = +p[5] - 1; paint(); return true; }
    if (p === 'ArrowUp' || p === 'ArrowDown') { Y.oct = Math.max(-1, Math.min(1, Y.oct + (p === 'ArrowUp' ? 1 : -1))); allOff(); paint(); return true; }
    if (/^(Key[WQER]|Space|Arrow)/.test(p)) return true;/* (she sits with it: these wait) */
    return false; },
  keyup(e, p) { if (!Y.out) return false; const i = KEYS.indexOf(p); if (i >= 0) off(i); return i >= 0; } });
addEventListener('blur', allOff);
window.__mikoSynth = Y;/* (tests) */
