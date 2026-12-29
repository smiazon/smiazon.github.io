// ============================================================================
//  The note on the fridge (2026-12-05): Mark and Emily's, on lined paper under a red magnet, lower left on the fridge door where Miko
//  can see it: "At work. Be good. Back tonight. M + E" and a doodled heart. In every game, always there. X near it (the flat's choice,
//  flatact.js) and it comes up close: the paper on its own, the handwriting crisp, C (or X) leaves. The opening points Miko to it after
//  the waking (onboard.js listens for 'miko-note' on closing).
// ============================================================================
import { THREE, S } from './core.js';
import { APT } from './world.js';
import { FURN } from './homefurn.js';
import { dog } from './actors.js';
import { addInteraction, goTo } from './flatact.js';
import { AU, recPlay } from './audio.js';

export const NOTE = { u: 4.42, y: 1.08, v: 2.304, st: [4.42, 2.78], mesh: null, open: false, t: 0, read: 0 };
const LINES = ['We left you the sun', 'It moves, so follow it', 'Home when the lamps', 'come on']/* (2026-12-26, the owner's story: "reads a poetic note on the fridge"; 2026-12-13: they never end a line with a period) */, SIG = 'M + E';
const HAND = '"Caveat", "Bradley Hand", "Segoe Print", cursive';
/* the hand font: Google Fonts' Caveat, asked for once */
if (!document.querySelector('link[data-caveat]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.caveat = '1'; l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap'; document.head.appendChild(l); }

/* the heart, drawn as a pen would: one stroke down the left lobe and round, a little over-run where it closes */
function heart(q, x, y, s) { q.beginPath(); q.moveTo(x, y + s * 0.95); q.bezierCurveTo(x - s * 1.25, y + s * 0.1, x - s * 0.8, y - s * 0.75, x - s * 0.05, y - s * 0.22);
  q.bezierCurveTo(x + s * 0.75, y - s * 0.8, x + s * 1.3, y + s * 0.05, x + s * 0.08, y + s * 0.98); q.stroke(); }
function paint(cv) {
  const q = cv.getContext('2d'), W = cv.width, H = cv.height;
  q.fillStyle = '#f7f3e8'; q.fillRect(0, 0, W, H);
  q.strokeStyle = 'rgba(90,120,170,.28)'; q.lineWidth = 2; for (let y = 120; y < H - 20; y += 62) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); }/* (ruled, torn off a pad) */
  q.strokeStyle = 'rgba(200,80,80,.3)'; q.beginPath(); q.moveTo(46, 0); q.lineTo(46, H); q.stroke();
  q.fillStyle = '#e4ddcc'; for (let x = 0; x < W; x += 12) { q.beginPath(); q.arc(x + 6, 0, 5 + (x * 7 % 4), 0, Math.PI); q.fill(); }
  q.fillStyle = q.strokeStyle = '#23263a'; q.textBaseline = 'alphabetic'; q.font = `700 50px ${HAND}`;
  LINES.forEach((t, i) => { q.save(); q.translate(64, 112 + i * 62); q.rotate(-0.02 + i * 0.012); q.fillText(t, 0, 0); q.restore(); });
  q.font = `700 70px ${HAND}`; q.fillText(SIG, 150, 112 + 4 * 62 + 18); q.lineWidth = 5; q.lineCap = q.lineJoin = 'round'; heart(q, 340, 112 + 4 * 62 - 4, 26);
}
function build() {
  if (NOTE.mesh || !APT.group || !FURN.built) return; const FY = APT.fy || 0, g = new THREE.Group(); g.name = 'fridgenote';
  const cv = document.createElement('canvas'); cv.width = 448; cv.height = 512; paint(cv); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  document.fonts && document.fonts.load(`700 64px Caveat`).then(() => { paint(cv); tx.needsUpdate = true; }).catch(() => {});/* (again once the hand is in) */
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.175, 0.2), new THREE.MeshLambertMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.3 }));
  g.add(paper);
  const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.009, 20), new THREE.MeshLambertMaterial({ color: 0xc8382a, emissive: 0x2a0806 })); mag.rotation.x = Math.PI / 2; mag.position.set(0.005, 0.082, 0.005); g.add(mag);
  g.position.set(NOTE.u, FY + NOTE.y, NOTE.v); g.rotation.z = 0.05;/* (stuck on a little crooked) */
  APT.group.add(g); NOTE.mesh = g; NOTE.tx = tx;
}

// ---------------------------------------------------------------- the close view: the paper alone, in the e-ink house style
const css = document.createElement('style'); css.textContent = `
#fnote{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity .4s var(--ek-ease,ease);background:rgba(24,22,19,.32)}
#fnote.on{opacity:1;pointer-events:auto}
#fnote .sheet{position:relative;width:min(380px,78vw);aspect-ratio:7/8;box-sizing:border-box;padding:min(64px,13vw) min(34px,7vw) 0 min(58px,12vw);transform:rotate(-1.6deg) translateY(10px);transition:transform .5s var(--ek-ease,ease);
  background:repeating-linear-gradient(to bottom,transparent 0 calc(min(380px,78vw)*.121 - 2px),rgba(90,120,170,.22) calc(min(380px,78vw)*.121 - 2px) calc(min(380px,78vw)*.121)) 0 min(46px,9.6vw)/100% auto no-repeat,#f7f3e8;
  border:1px solid var(--ek-rule,rgba(31,29,26,.18));box-shadow:var(--ek-slip,0 1px 0 rgba(0,0,0,.08),0 10px 30px rgba(0,0,0,.25));color:#23263a}
#fnote.on .sheet{transform:rotate(-1.6deg)}
#fnote .sheet::before{content:'';position:absolute;left:min(40px,8.4vw);top:0;bottom:0;border-left:1px solid rgba(200,80,80,.3)}
#fnote .pin{position:absolute;left:50%;top:-10px;width:30px;height:30px;margin-left:-15px;border-radius:50%;background:#c8382a;box-shadow:0 2px 3px rgba(0,0,0,.3)}
#fnote .h{margin:0;font:700 min(37px,7.5vw)/1.25 "Caveat",cursive;letter-spacing:.005em}
#fnote .h span{display:block;height:calc(min(380px,78vw)*.121);transform-origin:left}
#fnote .h span:nth-child(2){transform:rotate(.8deg)}#fnote .h span:nth-child(3){transform:rotate(-.6deg)}
#fnote .sig{margin:0 0 0 22%;font:700 min(50px,10vw)/1 "Caveat",cursive;display:flex;align-items:center;gap:.3em}
#fnote .sig svg{width:.9em;height:.9em;overflow:visible}
#fnote .leave{position:absolute;left:50%;bottom:max(7vh,44px);transform:translateX(-50%);font:500 11px/1 var(--ek-sans,Inter,sans-serif);letter-spacing:.1em;color:#efebe2;text-shadow:0 1px 6px rgba(0,0,0,.6)}
#fnote .leave b{display:inline-block;min-width:20px;padding:3px 6px;margin-right:8px;border:1px solid rgba(239,235,226,.7);border-radius:2px;font-weight:600;text-align:center}
html.touch #fnote .leave b{display:none}`;
document.head.appendChild(css);
const el = document.createElement('div'); el.id = 'fnote'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Note');
el.innerHTML = `<div class="sheet"><div class="pin"></div><p class="h">${LINES.map(t => `<span>${t}</span>`).join('')}</p><p class="sig">${SIG}<svg viewBox="-30 -30 60 60"><path d="M0 26C-34 3-22-21-1-6 20-22 35 2 2 27" fill="none" stroke="#23263a" stroke-width="5" stroke-linecap="round"/></svg></p></div><div class="leave"><b>X</b>leave</div>`;
document.body.appendChild(el);
function rustle() { const c = AU.ctx; if (!c || !AU.on || !AU.noise || c.state !== 'running') return; if (recPlay('paper', { vol: 0.09, vary: 0.05 })) return;/* (2026-12-21: real paper first, BigSoundBank CC0) */ const t = c.currentTime, n = c.createBufferSource(); n.buffer = AU.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.9;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); n.connect(f); f.connect(g); g.connect(AU.sfx || AU.master); n.start(t, Math.random() * 2); n.stop(t + 0.3); }
export function openNote() {
  if (NOTE.open) return; NOTE.open = true; NOTE.t = 0; S.homeUI = true; el.classList.add('on'); document.body.classList.add('tvfocus', 'noteon'); dog.sitReq = true; rustle();
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
}
export function closeNote() {
  if (!NOTE.open) return; NOTE.open = false; NOTE.read++; S.homeUI = false; el.classList.remove('on'); document.body.classList.remove('tvfocus', 'noteon'); dog.sitReq = false; rustle();
  dispatchEvent(new Event('miko-note')); if (window.__mikoLock) window.__mikoLock();/* (2026-12-13, the owner: learn-by-doing tips) */
}
export const noteOpen = () => NOTE.open;
addEventListener('keydown', e => { if (!NOTE.open || S.menuOpen) return; const k = e.code; if (k === 'Escape' || e.metaKey || e.ctrlKey) return; if (/^Key[WASD]$/.test(k)) { if (!e.repeat && NOTE.t > 0.3) closeNote(); return; }/* (walks off) */
  e.preventDefault(); e.stopImmediatePropagation(); if ((k === 'KeyX' || k === 'Enter') && !e.repeat && NOTE.t > 0.3) closeNote(); }, true);
el.addEventListener('pointerdown', () => { if (NOTE.open && NOTE.t > 0.3) closeNote(); });
/* in the flat's choice of things: from the floor in front of the fridge */
addInteraction({ k: 'fnote', label: 'X read the note', r: 0.85, p: () => [NOTE.u, NOTE.y, NOTE.v], size: 0.22, hi: false,
  ok: L => !!NOTE.mesh && L.y < 0.35, near: L => Math.hypot(L.u - NOTE.st[0], (L.v - NOTE.st[1]) * 0.8),
  use: () => { goTo(NOTE.st, [NOTE.u, NOTE.v]); openNote(); } });
export function updateNote(dt) { if (!NOTE.mesh) build(); if (NOTE.open) { NOTE.t += dt; if (!S.indoor) closeNote(); } }
try { window.__mikoNote = { NOTE, open: openNote, close: closeNote }; } catch (e) {}/* (for tests) */
