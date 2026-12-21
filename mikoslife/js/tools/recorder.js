// ============================================================================
//  The recorder flute (2026-12-13, the owner: "hold the space bar and you see your breath bar get fuller, after 10 seconds you need to
//  let go and the bar quickly goes down to 0, then you can play. you play by holding space and while you hold space you press the keys,
//  the major scale on C. it's a recorder remember").
//  Its pocket key brings it to her mouth (a little cream recorder at her muzzle) and puts it away again. Space held: she blows (she holds
//  still, the breath bar fills over 10 s). A S D F G H J K (or 1 to 8): C D E F G A B C, the soprano's own octave (C5 to C6). The note sounds
//  while its key and Space are held; the last key held wins, legato, the way fingers move on a real one.
//  Out of breath: the tone falls away with a sigh, the bar drains (under a second) and only then can she blow again.
//  The sound is built here, no files: a near-sine edge tone (a soft 2nd, a little 3rd: a recorder's hollow sound), breath noise tuned to the
//  note, a chiff of air at each attack, a slow vibrato that only comes in on long notes, a small room.
//  The bar is a drawing of the recorder itself: its eight holes close as she fingers each note (baroque fingering).
// ============================================================================
import { register } from '../inventory.js';
import { S, THREE } from '../core.js';
import { AU } from '../audio.js';
import { D, dog } from '../actors.js';

const NOTES = [['KeyA', 'Digit1', 523.25, 'C'], ['KeyS', 'Digit2', 587.33, 'D'], ['KeyD', 'Digit3', 659.26, 'E'], ['KeyF', 'Digit4', 698.46, 'F'],
  ['KeyG', 'Digit5', 783.99, 'G'], ['KeyH', 'Digit6', 880, 'A'], ['KeyJ', 'Digit7', 987.77, 'B'], ['KeyK', 'Digit8', 1046.5, 'C']];
/* thumb, then holes 1 to 7, top to bottom: 1 closed */
const FING = ['11111111', '11111110', '11111100', '11110110', '11110000', '11100000', '11000000', '10100000'];
const BREATH = 10, DRAIN = 0.85;
const R = { out: false, blow: false, br: 0, lock: false, held: [], note: -1, v: null, mesh: null, t: 0, hint: 0 };

// ---------------------------------------------------------------- the sound
let WAVE = null, ROOM = null;
function room(c) { if (ROOM) return ROOM; const inp = c.createGain(), dl = c.createDelay(0.5), fb = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain();
  dl.delayTime.value = 0.083; fb.gain.value = 0.32; lp.type = 'lowpass'; lp.frequency.value = 2600; wet.gain.value = 0.2;
  inp.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(AU.sfx || AU.master || c.destination); return ROOM = inp; }
function voice() { const c = AU.ctx; if (!c || !AU.on) return null; if (R.v) return R.v; const t = c.currentTime;
  if (!WAVE) WAVE = c.createPeriodicWave(new Float32Array([0, 1, 0.13, 0.17, 0.035, 0.045, 0.012, 0.008]), new Float32Array(8));
  const out = c.createGain(); out.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.3;
  const o = c.createOscillator(); o.setPeriodicWave(WAVE); o.frequency.value = 523.25;
  const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.1; vg.gain.value = 0; vib.connect(vg); vg.connect(o.frequency);
  const og = c.createGain(); og.gain.value = 0.8; o.connect(og); og.connect(lp);
  let air = null, ag = null, bp = null, hiss = null; if (AU.noise) { air = c.createBufferSource(); air.buffer = AU.noise; air.loop = true; bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 14; bp.frequency.value = 523.25;
    ag = c.createGain(); ag.gain.value = 0.55; air.connect(bp); bp.connect(ag); ag.connect(lp);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200; hiss = c.createGain(); hiss.gain.value = 0.02; air.connect(hp); hp.connect(hiss); hiss.connect(out); air.start(t, Math.random() * 2); }
  lp.connect(out); out.connect(AU.sfx || AU.master || c.destination); out.connect(room(c)); o.start(t); vib.start(t);
  return R.v = { o, vib, vg, out, bp, hiss, air, lp }; }
function sound(i) { const v = voice(); if (!v) return; const c = AU.ctx, t = c.currentTime, f = NOTES[i][2], first = R.note < 0;
  v.o.frequency.cancelScheduledValues(t); v.bp && v.bp.frequency.cancelScheduledValues(t);
  if (first) { v.o.frequency.setValueAtTime(f * 0.985, t); v.o.frequency.exponentialRampToValueAtTime(f, t + 0.06);/* (a scoop up into the note, as breath catches) */ }
  else { v.o.frequency.setValueAtTime(v.o.frequency.value || f, t); v.o.frequency.exponentialRampToValueAtTime(f, t + 0.028); }
  if (v.bp) v.bp.frequency.setTargetAtTime(f, t, 0.01);
  v.out.gain.cancelScheduledValues(t); v.out.gain.setValueAtTime(v.out.gain.value, t); v.out.gain.linearRampToValueAtTime(first ? 0.2 : 0.17, t + (first ? 0.035 : 0.012)); v.out.gain.setTargetAtTime(0.13, t + 0.06, 0.12);
  v.vg.gain.cancelScheduledValues(t); v.vg.gain.setValueAtTime(0, t); v.vg.gain.setTargetAtTime(f * 0.0045, t + 0.45, 0.35);/* (the vibrato waits, like a player's) */
  chiff(f, first ? 0.06 : 0.03); R.note = i; }
function chiff(f, vol) { const c = AU.ctx; if (!c || !AU.noise) return; const t = c.currentTime, n = c.createBufferSource(); n.buffer = AU.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 3;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); n.connect(bp); bp.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(t, Math.random()); n.stop(t + 0.06); }
function hush(sigh) { const v = R.v; R.note = -1; if (!v) return; const c = AU.ctx, t = c.currentTime; v.out.gain.cancelScheduledValues(t); v.out.gain.setValueAtTime(v.out.gain.value, t); v.out.gain.linearRampToValueAtTime(0, t + (sigh ? 0.35 : 0.05));
  if (sigh) { v.o.frequency.setTargetAtTime(v.o.frequency.value * 0.94, t, 0.15); breathOut(); } }
function kill() { const v = R.v; if (!v) return; R.v = null; R.note = -1; const c = AU.ctx, t = c.currentTime; v.out.gain.cancelScheduledValues(t); v.out.gain.setValueAtTime(v.out.gain.value, t); v.out.gain.linearRampToValueAtTime(0, t + 0.08);
  setTimeout(() => { try { v.o.stop(); v.vib.stop(); v.air && v.air.stop(); v.out.disconnect(); } catch (e) {} }, 200); }
function breathOut() { const c = AU.ctx; if (!c || !AU.on || !AU.noise) return; const t = c.currentTime, n = c.createBufferSource(); n.buffer = AU.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1400, t); bp.frequency.exponentialRampToValueAtTime(500, t + 0.7); bp.Q.value = 0.9;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75); n.connect(bp); bp.connect(g); g.connect(AU.sfx || AU.master || c.destination); n.start(t, Math.random()); n.stop(t + 0.8); }

// ---------------------------------------------------------------- the recorder at her muzzle
/* (2026-12-14, the owner: "revamp all tool models": the recorder at her lips is tools/held.js SPEC.recorder now, one draw, with its own breath and fingering moves; this old one is not built) */
function mesh() { return null; }
function meshOld() { if (R.mesh || !D.head) return R.mesh; const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xf0e6cf }), dk = new THREE.MeshLambertMaterial({ color: 0x3a2e26 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.011, 0.2, 10), m); body.position.y = -0.1; g.add(body);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.0105, 0.03, 10), m); bell.position.y = -0.205; g.add(bell);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.01, 0.045, 10), m); head.position.y = 0.0; g.add(head);
  for (let i = 0; i < 7; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 5, 4), dk); h.position.set(0, -0.04 - i * 0.021, 0.0095); g.add(h); }
  g.position.set(0, -0.045, 0.16); g.rotation.x = Math.PI * 0.82; g.visible = false; g.traverse(o => { o.userData.noFig = true; }); D.head.add(g); return R.mesh = g; }
function dispose() { const g = R.mesh; if (!g) return; g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); R.mesh = null; }

// ---------------------------------------------------------------- the bar: the recorder drawn, its holes, the breath along it
const css = document.createElement('style'); css.textContent = `
#recbar{position:fixed;left:50%;bottom:calc(var(--sa-b,18px) + 62px);transform:translate(-50%,12px);z-index:24;pointer-events:none;opacity:0;transition:opacity .35s,transform .45s cubic-bezier(.2,.9,.3,1.2);text-align:center}
#recbar.on{opacity:1;transform:translate(-50%,0)}
#recbar .fl{position:relative;width:300px;height:30px;margin:0 auto;border-radius:15px 8px 8px 15px;background:linear-gradient(#f6efde,#e6dbc2);box-shadow:0 2px 10px rgba(0,0,0,.35),inset 0 -2px 0 rgba(0,0,0,.08);overflow:hidden}
#recbar .br{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,rgba(150,190,220,.0),rgba(150,190,220,.55));transition:background .3s}
#recbar.lock .br{background:linear-gradient(90deg,rgba(200,110,90,0),rgba(200,110,90,.6))}
#recbar .hs{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-around;padding:0 18px 0 42px}
#recbar .hs i{width:11px;height:11px;border-radius:50%;border:1.6px solid #4a3c30;box-sizing:border-box;transition:background .08s}
#recbar .hs i.c{background:#4a3c30}
#recbar .hs i.t{border-style:dashed}
#recbar .lip{position:absolute;left:8px;top:9px;width:18px;height:12px;border-radius:2px 6px 6px 2px;background:#3a2e26;opacity:.7}
#recbar .ks{display:flex;justify-content:space-around;width:300px;margin:6px auto 0;padding:4px 18px 4px 42px;box-sizing:border-box;font:600 11px/1 var(--ek-sans,sans-serif);color:rgba(247,244,236,.9);background:rgba(20,18,16,.5);border-radius:8px}
#recbar .ks b{width:11px;font-weight:600;transition:color .1s,transform .1s}#recbar .ks b.on{color:var(--mk-gold,#e8b664);transform:translateY(-2px)}
#recbar .hint{display:inline-block;margin-top:6px;padding:2px 10px;border-radius:8px;background:rgba(20,18,16,.35);font:italic 400 16px/1.2 var(--ek-serif,serif);color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.8);opacity:.9;transition:opacity .6s}
#recbar .hint.off{opacity:0}
#recbar .nt{position:absolute;left:50%;top:-6px;font:italic 400 18px/1 var(--ek-serif,serif);color:#f7f4ec;opacity:0;text-shadow:0 0 4px rgba(0,0,0,.6)}
#recbar .nt.go{animation:recnt 1.1s ease-out}@keyframes recnt{0%{opacity:0;transform:translate(-50%,0)}20%{opacity:.95}100%{opacity:0;transform:translate(calc(-50% + 14px),-34px)}}
body:is(.nohud,.menuon,.pausemenu,.bagon) #recbar{visibility:hidden}
`; document.head.appendChild(css);
const bar = document.createElement('div'); bar.id = 'recbar';
bar.innerHTML = `<div class="fl"><div class="br"></div><div class="lip"></div><div class="hs">${'<i></i>'.repeat(8)}</div><div class="nt"></div></div><div class="ks">${NOTES.map(n => `<b>${n[0].slice(3)}</b>`).join('')}</div><div class="hint">Hold Space to blow</div>`;
document.body.appendChild(bar);
const brEl = bar.querySelector('.br'), holes = [...bar.querySelectorAll('.hs i')], keys = [...bar.querySelectorAll('.ks b')], hintEl = bar.querySelector('.hint'), ntEl = bar.querySelector('.nt');
holes[0].classList.add('t');/* (the thumb hole, behind) */
function finger(i) { const f = i >= 0 ? FING[i] : '00000000'; holes.forEach((h, k) => h.classList.toggle('c', f[k] === '1')); keys.forEach((b, k) => b.classList.toggle('on', k === i));
  if (i >= 0) { ntEl.textContent = NOTES[i][3]; ntEl.style.left = (18 + 42 + i * 30) + 'px'; ntEl.classList.remove('go'); void ntEl.offsetWidth; ntEl.classList.add('go'); } }

// ---------------------------------------------------------------- playing
function up() { R.out = true; R.br = 0; R.lock = false; mesh(); if (R.mesh) R.mesh.visible = true; bar.classList.add('on'); hintEl.classList.remove('off'); hintEl.textContent = 'Hold Space to blow'; R.hint = 0; tick(); }
function away() { R.out = false; stopBlow(); kill(); if (R.mesh) R.mesh.visible = false; bar.classList.remove('on'); }
function startBlow() { if (R.lock || R.blow) return; R.blow = true; S.camHold = true; R.held.length = 0; voice(); if (R.v) { const c = AU.ctx, t = c.currentTime; R.v.hiss.gain.setTargetAtTime(0.02, t, 0.05); }
  if (R.hint < 2) { hintEl.textContent = 'A to K for the notes'; R.hint = 2; } }
function stopBlow(sigh) { if (!R.blow) return; R.blow = false; R.held.length = 0; if (!document.body.classList.contains('icamon')) S.camHold = false; hush(sigh); finger(-1); if (R.v && AU.ctx) R.v.hiss.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.04); }
const noteOf = p => NOTES.findIndex(n => n[0] === p || n[1] === p);
let last = 0;
let gen = 0; function tick(g = ++gen) { if (!R.out || g !== gen) return; requestAnimationFrame(() => tick(g)); const now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (R.blow) { R.br += dt / BREATH; if (R.br >= 1) { R.br = 1; R.lock = true; stopBlow(true); bar.classList.add('lock'); hintEl.classList.remove('off'); hintEl.textContent = 'Out of breath. Let go'; } }
  else if (R.br > 0 && !(R.lock && R.sp)) { R.br = Math.max(0, R.br - dt / DRAIN);/* (out of breath: it stays full till she lets go, then drains fast) */ if (R.br === 0 && R.lock) { R.lock = false; bar.classList.remove('lock'); hintEl.textContent = 'Again'; setTimeout(() => { if (!R.lock && R.out) hintEl.classList.add('off'); }, 1400); } }
  brEl.style.width = (R.br * 100).toFixed(1) + '%';
  if (R.mesh) { const k = R.blow ? 1 : 0; R.mesh.rotation.z = Math.sin(now / 900) * 0.04 * (1 - k); }
  if (R.blow && R.hint === 2 && R.note >= 0) { R.hint = 3; setTimeout(() => { if (R.out && !R.lock) hintEl.classList.add('off'); }, 1600); } }

register({ id: 'recorder', name: 'Recorder', takes: ['mouth', 'paws', 'music'],
  icon: '<path d="M12.4 37.7L35.6 10.4"/><path d="M32.6 8.2l5.2 3.9-2.1 2.3-5.1-3.9z"/><path d="M10.6 35.6l4.1 3.9-3 3.1c-2 .1-4-1.9-4.1-4z"/><g fill="currentColor" stroke="none"><circle cx="29" cy="18" r="1.1"/><circle cx="25.5" cy="22" r="1.1"/><circle cx="22" cy="26" r="1.1"/><circle cx="18.5" cy="30" r="1.1"/></g>',/* (drawn in ink, 2026-12-14) */
  active: () => R.out, use: () => R.out ? away() : up(), stop: away,
  key(e, p) { if (!R.out) return false;
    if (p === 'Space') { R.sp = true; if (!e.repeat) startBlow(); return true; }
    if (!R.blow) return false;/* (not blowing: she walks as ever) */
    if (e.code === 'F13' || e.code === 'F14' || e.code === 'Escape') return false;
    const i = noteOf(p); if (i >= 0 && !e.repeat) { if (!R.held.includes(i)) R.held.push(i); sound(i); finger(i); }
    return true;/* (blowing: every other key waits) */ },
  keyup(e, p) { if (!R.out) return false; if (p === 'Space') { R.sp = false; stopBlow(); return true; } const i = noteOf(p); if (i < 0) return false;
    const j = R.held.indexOf(i); if (j >= 0) R.held.splice(j, 1); if (R.blow && R.note === i) { const b = R.held[R.held.length - 1]; if (b !== undefined) { sound(b); finger(b); } else { hush(); finger(-1); } } return true; } });
addEventListener('blur', () => { R.sp = false; if (R.blow) stopBlow(); });
window.__mikoRecorder = R;/* (for tests and held.js; 2026-12-21: no longer window.__mikoRec, which is audio.js recPlay, so the wall map pencil plays again) */
export { dispose };
/* (2026-12-13: a frame chain that stopped, a skipped frame, a hidden tab: started again, the old chain retired by its generation) */
setInterval(() => { if (R.out && performance.now() - last > 400) tick(); }, 400);
