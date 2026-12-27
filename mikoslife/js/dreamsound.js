// dreamsound.js (2026-12-13, the owner: dream sound)
//  What was playing when she fell asleep keeps playing, live, but heard as in a dream: a long soft reverb, a slow echo and a
//  touch of bit crush. The radio, the TVs, the street and the music all pass through it while the dream lasts; her own steps, the
//  menus and the dream's chimes stay clean. Blends in over the reveal and back to dry as she wakes. Outside the dream nothing of it
//  exists: the nodes are built on the way in and disconnected on the way out.
//
//  The graph while dreaming:   AU.master ─┬─ dry ────────────────────────────┬─ AU.lp (the master's chain as before)
//                              radio el ──┤                                  │
//                                         └─ in ─┬─ (crush) ─┬─ reverb ─ rG ─┤
//                                                └───────────┴─ echo ─── eG ─┤
//                                                            └─ crushed ─ cG ┘
//  AU.sfx (her paws, the menus, the dream's own chimes) goes round it, straight into AU.lp.
import { AU } from './audio.js';
import { radioEl } from './radio.js';

const D = { on: false, k: 0, off: 0, n: null, irB: null, wl: null, cap: new WeakMap(), ear: null };
window.__mikoDreamSound = D;/* (tests) */

const WL = `class C extends AudioWorkletProcessor{static get parameterDescriptors(){return[{name:'bits',defaultValue:7},{name:'hold',defaultValue:4}]}
constructor(){super();this.h=[0,0];this.c=0;}
process(I,O,P){const i=I[0],o=O[0];if(!i||!i.length){return true;}const b=P.bits[0],q=Math.pow(2,b-1),hd=Math.max(1,P.hold[0]|0);
for(let ch=0;ch<o.length;ch++){const x=i[Math.min(ch,i.length-1)],y=o[ch];let c=this.c,h=this.h[ch]||0;for(let n=0;n<y.length;n++){if(c%hd===0)h=Math.round(x[n]*q)/q;y[n]=h;c++;}this.h[ch]=h;}
this.c=(this.c+o[0].length)%65536;return true;}}registerProcessor('miko-crush',C);`;

function loadWorklet(c) {
  if (D.wl || !c.audioWorklet) return;
  const url = URL.createObjectURL(new Blob([WL], { type: 'application/javascript' }));
  D.wl = c.audioWorklet.addModule(url).then(() => { D.wlOk = true; URL.revokeObjectURL(url); }).catch(() => { D.wlOk = false; });
}
/* a long lush room: 5 s of soft noise, the two sides apart, a slow swell at the start, darker as it fades */
function ir(c) {
  if (D.irB && D.irB.sampleRate === c.sampleRate) return D.irB;
  const sr = c.sampleRate, len = Math.floor(sr * 5), b = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { const t = i / sr, a = Math.min(1, t / 0.08) * Math.pow(1 - i / len, 2.2), k = 0.25 + 0.7 * (1 - i / len); lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * a * 0.6; } }
  return D.irB = b;
}
/* a softer crush when there is no worklet: the level stepped, without the held samples */
function stepCurve() { const n = 2048, cv = new Float32Array(n), q = 48; for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.round(x * q) / q; } return cv; }

export function build(c, master, lp, sfx) {
  const G = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const n = { c, master, lp, sfx, all: [] }; const keep = x => (n.all.push(x), x);
  n.dry = keep(G(1)); n.inp = keep(G(0)); n.sfxG = keep(G(master ? master.gain.value : 1));
  let crush;
  if (D.wlOk) { try { crush = new AudioWorkletNode(c, 'miko-crush', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] }); crush.parameters.get('bits').value = 7; crush.parameters.get('hold').value = 4; } catch (e) { crush = null; } }
  if (!crush) { crush = c.createWaveShaper(); crush.curve = stepCurve(); }
  keep(crush); n.crush = crush;
  const mixA = keep(G(0.78)), mixB = keep(G(0.22)), sum = keep(G(1));/* (into the room and the echo: mostly clean, a little crushed) */
  n.inp.connect(mixA); n.inp.connect(crush); crush.connect(mixB); mixA.connect(sum); mixB.connect(sum);
  const pre = keep(c.createDelay(0.2)); pre.delayTime.value = 0.045; const cv = keep(c.createConvolver()); cv.buffer = ir(c);
  const hp = keep(c.createBiquadFilter()); hp.type = 'highpass'; hp.frequency.value = 160;
  n.rG = keep(G(0.95)); sum.connect(hp); hp.connect(pre); pre.connect(cv); cv.connect(n.rG);
  /* the echo: two taps, left and right a little apart, each feeding back through a dark filter */
  const sp = keep(c.createChannelSplitter(2)), mg = keep(c.createChannelMerger(2)); sum.connect(sp);
  for (const [ch, t] of [[0, 0.41], [1, 0.37]]) { const dl = keep(c.createDelay(1)); dl.delayTime.value = t; const fb = keep(G(0.48)), lf = keep(c.createBiquadFilter()); lf.type = 'lowpass'; lf.frequency.value = 2200;
    sp.connect(dl, ch); dl.connect(lf); lf.connect(fb); fb.connect(dl); lf.connect(mg, 0, ch); lf.connect(cv); }/* (the echoes into the room too: they melt) */
  n.eG = keep(G(0.42)); mg.connect(n.eG);
  n.cG = keep(G(0.1)); crush.connect(n.cG);/* (a breath of the crushed sound itself, low) */
  n.out = keep(G(1)); n.rG.connect(n.out); n.eG.connect(n.out); n.cG.connect(n.out);
  return n;
}
function wire(n) {
  const { master, lp, sfx } = n;
  try { master.disconnect(lp); } catch (e) {} master.connect(n.dry); master.connect(n.inp); n.dry.connect(lp); n.out.connect(lp);
  if (sfx) { try { sfx.disconnect(master); } catch (e) {} sfx.connect(n.sfxG); n.sfxG.connect(lp); }
}
function unwire(n) {
  const { master, lp, sfx } = n;
  try { master.disconnect(n.dry); } catch (e) {} try { master.disconnect(n.inp); } catch (e) {}
  try { master.connect(lp); } catch (e) {}
  if (sfx) { try { sfx.disconnect(n.sfxG); } catch (e) {} try { sfx.connect(master); } catch (e) {} }
  for (const x of n.all) { try { x.disconnect(); } catch (e) {} }
  for (const r of n.rad || []) { try { r.src.disconnect(r.wet); } catch (e) {} try { r.wet.disconnect(); } catch (e) {} }
}
/* the radio plays from its own element: taken into the game's sound once (an element can only be taken once), then it always
   goes on dry the same way, and while dreaming a send of it goes into the dream too */
function radio(n) {
  const el = radioEl(), c = n.c; if (!el) return;
  let r = D.cap.get(el);
  if (!r) { try { const src = c.createMediaElementSource(el); src.connect(AU.gate || c.destination); r = { src }; D.cap.set(el, r); } catch (e) { return; } }
  if (!r.wet || r.n !== n) { r.wet = c.createGain(); r.wet.gain.value = 1; r.src.connect(r.wet); r.wet.connect(n.inp); r.n = n; (n.rad = n.rad || []).push(r); }
}
/* the zoomie (zoomie.js): at a full run the station thins to its hats and its snare, 0 is the station as it is. The two filters are put in at
   the first run and stay (at 10 Hz they touch nothing) */
export function radioThin(k) {
  const el = radioEl(), c = AU.ctx; if (!el || !c || c.state !== 'running') return;
  let r = D.cap.get(el); if (!(r && r.hp) && k < 0.02) return;
  const to = AU.gate || c.destination;
  if (!r) { try { const src = c.createMediaElementSource(el); src.connect(to); r = { src }; D.cap.set(el, r); } catch (e) { return; } }
  if (!r.hp) { r.hp = [0, 1].map(() => { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 10; f.Q.value = 0.6; return f; });
    try { r.src.disconnect(to); } catch (e) {} r.src.connect(r.hp[0]); r.hp[0].connect(r.hp[1]); r.hp[1].connect(to); r.hz = 10; }
  const hz = 10 * Math.pow(200, Math.min(1, k)); if (Math.abs(hz - r.hz) < r.hz * 0.02) return; r.hz = hz;
  for (const f of r.hp) f.frequency.setTargetAtTime(hz, c.currentTime, 0.08);
}
/* each frame: k is how far into the dream the sound is, 0 to 1 (dream.js) */
export function dreamSound(k, dt) {
  const c = AU.ctx; if (!c || !AU.master || !AU.lp) return;
  if (k > 0.001 && !D.on) { loadWorklet(c); D.n = build(c, AU.master, AU.lp, AU.sfx); wire(D.n); D.on = true; D.k = 0; D.off = 0; }
  if (!D.on) return;
  const n = D.n, t = c.currentTime; D.k += (k - D.k) * Math.min(1, dt * 4);
  const w = D.k;/* (dry falls to a third, the wet comes up full: the dream's sound is mostly the room and the echo) */
  n.dry.gain.setTargetAtTime(1 - 0.66 * w, t, 0.05); n.inp.gain.setTargetAtTime(w, t, 0.05);
  n.sfxG.gain.setTargetAtTime(AU.master.gain.value, t, 0.05);/* (her own sounds keep the master's level, muted with it) */
  radio(n);
  if (k <= 0.001 && D.k < 0.01) { if ((D.off += dt) > 0.6) { unwire(n); D.n = null; D.on = false; D.k = 0; } } else D.off = 0;
}
/* on the way to sleep: the crusher's worklet loads before the dream needs it */
export function prepDreamSound() { const c = AU.ctx; if (c) loadWorklet(c); }
