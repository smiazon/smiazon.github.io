// ============================================================================
//  One prompt (2026-12-14, the owner: "make the UI panels consistent ... the same as the X to turn off TV panel ... when it's over Miko's
//  white body, invert it, so the user can always read what is being said. Also where it says open J for inventory ... the same styling and
//  sizing too"). Every small line that tells the player something wears the TV prompt's look, exactly: words at 17px in the serif, the
//  key as the same small boxed capital, a thin boiling line round it on a soft blur. Their texts, keys, places and timings stay the owners'
//  (onboard, tips, dream, homebark, home, inventory, quests, rides ...): this only dresses them.
//  (later the same day, the owner: "transition from white to black, inverting the colors, smoother, make it automatic and depending on the
//  exact background of the text ... it's all changing in real time"): the ink follows what is drawn behind each line. Right after each few
//  frames the finished picture is shrunk on the GPU to 64x36 and read back through a buffer that is only opened once the GPU says it's done
//  (no stall); each shown line reads the brightness under it and eases, over about a third of a second, between white ink on a smoky
//  wash (dark behind) and dark ink on paper (light behind), with a dead band round the middle so it never flickers. The place title too.
// ============================================================================

/* the lines: the prompts, the waking's lines and key, the tips, the sleep, the flat's hints, the pockets' word, the quest's key, the mode */
const L = '.mk-prompt,#prompt,#homeprompt,#rideprompt,#obprompt,#sleepprompt,#obline,#tipline,#keycap,#tvhint,#scent,#qprompt,#mode,#gfxhint,#hudstack>#invtoast,#icam .icam-hint:not(:empty),#scopeview .tip';/* (and the cameras' keys, uiink_photo.js) */
const D = 'html:not(.hicon):root body';/* (controls.js's high contrast keeps its own black boxes) */
const B = 'html:not(.hicon):root:is([data-skin=nuit].skday,[data-skin=pixel],[data-skin=eclipse]) body';
const W = '#f7f4ec', K = '#2a241c';
const IK = n => `color-mix(in srgb,${K} calc(var(--ink${n}) * 100%),${W})`;
const INKC = `color-mix(in srgb,${K} calc(var(--ink) * 100%),${W})`, SHC = '0 0 3px rgba(10,10,14,calc(.75 - .75 * var(--ink))),0 1px 8px rgba(10,10,14,calc(.45 - .45 * var(--ink)))';
const css = document.createElement('style'); css.id = 'uiink-prompt'; css.textContent = `
${D} :is(${L}){--ink:0;mix-blend-mode:normal!important;background:rgba(244,239,228,calc(.9 * var(--ink)))!important;-webkit-backdrop-filter:blur(6px) saturate(.9)!important;backdrop-filter:blur(6px) saturate(.9)!important;border:0!important;border-radius:2px!important;outline:0!important;box-shadow:none!important;color:${INKC}!important;text-shadow:${SHC}!important;font:400 17px/1.2 var(--ek-serif,Georgia,serif)!important;font-style:normal!important;letter-spacing:normal!important;text-transform:none!important;padding:10px 16px!important;isolation:isolate;filter:url(#mkink)!important;width:max-content!important;max-width:min(560px,calc(100vw - 32px))!important;box-sizing:border-box!important;white-space:normal!important;text-align:center!important}
${D} :is(${L})::before{content:''!important;display:block!important;position:absolute!important;inset:0!important;border:1px solid color-mix(in srgb,rgba(42,36,28,.45) calc(var(--ink) * 100%),${W})!important;border-radius:3px 6px 4px 5px!important;background:none!important;filter:url(#mkwob) drop-shadow(0 0 1.5px rgba(10,10,14,calc(.55 - .55 * var(--ink))))!important;pointer-events:none!important;z-index:-1!important;opacity:1!important}
${D} :is(${L}) :is(.m,span:not(.o),small){display:inline!important;font:inherit!important;font-style:normal!important;color:inherit!important;text-shadow:inherit!important;letter-spacing:normal!important;text-transform:none!important;margin:0!important;opacity:1!important}
${D} :is(${L}) small{display:block!important;margin-top:6px!important;font-size:15px!important;opacity:.85!important}
/* the key: one small boxed capital, the same everywhere */
${D} :is(${L}) :is(b,kbd){display:inline-block!important;min-width:0!important;height:auto!important;box-sizing:border-box!important;padding:3.9px 5.85px 2.86px!important;margin:0 7.8px 0 0!important;border:1px solid currentColor!important;border-radius:3px 5px 4px 4px!important;background:none!important;box-shadow:none!important;color:inherit!important;text-shadow:none!important;font:600 13px/1 var(--ek-sans,Inter,sans-serif)!important;font-style:normal!important;letter-spacing:normal!important;text-transform:uppercase!important;vertical-align:1px!important;filter:none!important}
${D} :is(${L}) :is(b,kbd)::after{content:none!important}
${D} :is(${L}) :is(b,kbd):not(:first-child){margin-left:5px!important}
${D} #keycap{display:flex!important;gap:0!important;align-items:center!important}
${D} #barkpr .o{font:inherit!important}
${D} #tvhint::first-letter{padding:3.9px 5.85px 2.86px;margin-right:7.8px;border:1px solid currentColor;border-radius:3px 5px 4px 4px;font:600 13px/1 var(--ek-sans,Inter,sans-serif);text-transform:uppercase}
${D} #sleepprompt i{left:8px!important;right:8px!important;bottom:4px!important;width:auto!important;height:1.5px!important;background:currentColor!important}
${D} #homeprompt[data-alt]::after{color:inherit!important;border-left-color:currentColor!important;text-shadow:none!important}
${D} #mode{text-align:right!important}
${D} :is(${L}) *{color:inherit!important;text-shadow:inherit!important}
${D} :is(${L}) :is(b,kbd){text-shadow:none!important}
/* the place title: the name in the inked serif of the menu's title, a small pen flourish drawing itself under it, the sub-line quiet */
${D} #area{--ink:0;--ink0:0;--ink1:0;--ink2:0;--ink3:0;background:none!important;border:0!important;box-shadow:none!important;padding:0 0 18px!important;mix-blend-mode:normal!important;color:${INKC}!important}
${D} #area .n{font:italic 300 clamp(40px,5.4vw,72px)/.95 var(--ek-serif,serif)!important;letter-spacing:-.015em!important;text-transform:none!important;color:inherit!important;text-shadow:0 1px 2px rgba(10,10,14,calc(.55 - .55 * var(--ink))),0 2px 18px rgba(10,10,14,calc(.45 - .45 * var(--ink))),0 0 14px rgba(244,239,228,calc(.6 * var(--ink)))!important;filter:url(#mkink)!important;mix-blend-mode:normal!important}
${D} #area .j{font:italic 400 15px/1.3 var(--ek-serif,serif)!important;letter-spacing:0!important;text-transform:none!important;color:inherit!important;opacity:.82;margin-top:8px!important;text-shadow:0 1px 2px rgba(10,10,14,calc(.6 - .6 * var(--ink))),0 0 10px rgba(244,239,228,calc(.6 * var(--ink)))!important}
${D} #area .j:empty{display:none}
${D} #area :is(.n,.j){background:linear-gradient(90deg,${IK(0)} 0%,${IK(0)} 18%,${IK(1)} 37%,${IK(2)} 63%,${IK(3)} 82%,${IK(3)} 100%)!important;-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}
${D} #area .n{filter:url(#mkink) drop-shadow(0 1px 1.5px rgba(10,10,14,calc(.6 - .6 * var(--ink)))) drop-shadow(0 0 9px rgba(244,239,228,calc(.5 * var(--ink))))!important}
${D} #area .j{filter:drop-shadow(0 1px 1.5px rgba(10,10,14,calc(.6 - .6 * var(--ink)))) drop-shadow(0 0 6px rgba(244,239,228,calc(.5 * var(--ink))))!important}
${D} #area::after{content:'';position:absolute;left:50%;bottom:0;width:min(180px,40%);height:12px;margin-left:max(-90px,-20%);background:var(--mkhA) 0 50%/100% 12px no-repeat;filter:invert(calc(1 - var(--ink))) drop-shadow(0 0 1.5px rgba(10,10,14,calc(.5 - .5 * var(--ink))));clip-path:inset(0 100% 0 0);pointer-events:none}
${D} #area.inkon::after{animation:areaPen 1.1s .35s cubic-bezier(.3,.55,.25,1) forwards}
@keyframes areaPen{to{clip-path:inset(0 0 0 0)}}
@media (prefers-reduced-motion:reduce){${D} #area::after{animation:none!important;clip-path:none}}
`; document.head.appendChild(css);
try { CSS.registerProperty({ name: '--ink', syntax: '<number>', inherits: true, initialValue: '0' }); } catch (e) {}

/* ---- the picture behind: shrunk to a small grid on the GPU right after a frame, read back without waiting ---- */
const GW = 64, GH = 36, SM = { gl: null, fbo: null, tex: null, pbo: null, fence: null, grid: null, buf: new Uint8Array(GW * GH * 4), f: 0, f0: 0, wait: false, wf: 0, tail: null, next: 0, gap: 6, skips: 0, max: 0, at: 0, cost: 0, get: 0, gets: 0, readCost: 0 };
function setup(gl) { SM.gl = gl;/* (a renderbuffer, not a texture: three.js keeps its own record of the bound textures, and this must not touch it) */
  SM.tex = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, SM.tex); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, GW, GH); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  SM.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, SM.fbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, SM.tex); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  SM.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, SM.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, GW * GH * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
/* the copy is taken after a frame and read between frames, in a quiet moment: once the GPU has finished everything sent so far (a mark
   behind each frame says so), the read is a short round trip (about 1 ms), not a wait on the GPU. It never reads otherwise: with no quiet
   moment in 24 frames the copy is given up and tried later, further apart each time; a read that costs more than it should also spaces
   the next ones out. With no read for 3 s the lines go back to the day/night switch (paper by day and on the bright looks, white at night). */
const sig = (gl, f) => { const st = gl.clientWaitSync(f, 0, 0); return st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED; };/* (asks, never waits) */
function sample() { const t0 = performance.now(); const M = window.__miko, R = M && M.renderer; if (!R) return; const gl = R.getContext(); if (!gl || !gl.fenceSync) return;
  if (!SM.gl) setup(gl); SM.f++;
  if (SM.wait) { SM.wf++; if (SM.tail) gl.deleteSync(SM.tail); SM.tail = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
  else if (SM.f >= SM.next) { const sc = gl.isEnabled(gl.SCISSOR_TEST); if (sc) gl.disable(gl.SCISSOR_TEST);
    const c = R.domElement; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, SM.fbo);
    gl.blitFramebuffer(0, 0, c.width, c.height, 0, 0, GW, GH, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, SM.fbo); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, SM.pbo); gl.readPixels(0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (sc) gl.enable(gl.SCISSOR_TEST); SM.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); SM.tail = null; SM.wait = true; SM.wf = 0; }
  if (SM.wait) { const f = SM.f; setTimeout(() => poll(gl, f), 2); }
  SM.cost += performance.now() - t0; }
function poll(gl, f) { if (f !== SM.f || !SM.wait) return;/* (another frame went in: its own poll takes over) */ const t0 = performance.now();
  const quiet = sig(gl, SM.tail || SM.fence);
  if (!quiet && SM.wf > 24) { gl.deleteSync(SM.fence); if (SM.tail) gl.deleteSync(SM.tail); SM.fence = SM.tail = null; SM.wait = false; SM.skips++; SM.gap = Math.min(120, SM.gap * 2); SM.next = SM.f + SM.gap; }/* (no quiet moment: give this copy up, try again later, never wait) */
  else if (quiet) { gl.deleteSync(SM.fence); if (SM.tail) gl.deleteSync(SM.tail); SM.fence = SM.tail = null; SM.wait = false;
    const a = performance.now(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, SM.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, SM.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const d = performance.now() - a;
    SM.get += d; SM.gets++; if (d > SM.max) SM.max = d; SM.grid = SM.buf; SM.at = performance.now();
    SM.gap = d > 2 ? Math.min(120, SM.gap * 2) : Math.max(6, Math.floor(SM.gap * 0.6)); SM.next = SM.f + SM.gap;/* (about ten looks a second when reads are cheap) */ }
  else setTimeout(() => poll(gl, f), 2);
  SM.cost += performance.now() - t0; }
/* on the game's after-frame hook (main.js S.onFrame), kept on: others chain theirs in front and put it back */
let mine = null, lastCall = 0;
function hookFrame() { const M = window.__miko, S = M && M.S; if (!S) return; if (lastCall && performance.now() - lastCall < 1000) return;
  const prev = S.onFrame; if (prev === mine && mine) return; mine = () => { lastCall = performance.now(); try { sample(); } catch (e) {} if (prev) prev(); }; S.onFrame = mine; }
setInterval(hookFrame, 1000);
/* the brightness behind a box on the screen (0 dark .. 1 light), from the grid (its rows run bottom to top): the 70th in a hundred of its cells */
function lum(r, cr) { const g = SM.grid; if (!g) return null; const fx = GW / cr.width, fy = GH / cr.height;
  let x0 = Math.floor((r.left - cr.left) * fx), x1 = Math.ceil((r.right - cr.left) * fx), y0 = Math.floor((r.top - cr.top) * fy), y1 = Math.ceil((r.bottom - cr.top) * fy);
  x0 = Math.max(0, Math.min(GW - 1, x0)); x1 = Math.max(x0 + 1, Math.min(GW, x1)); y0 = Math.max(0, Math.min(GH - 1, y0)); y1 = Math.max(y0 + 1, Math.min(GH, y1)); const v = LV; v.length = 0;
  for (let y = y0; y < y1; y++) { const row = (GH - 1 - y) * GW; for (let x = x0; x < x1; x++) { const i = (row + x) * 4; v.push((0.2126 * g[i] + 0.7152 * g[i + 1] + 0.0722 * g[i + 2]) / 255); } }
  if (!v.length) return null; v.sort((p, q) => p - q); return v[Math.min(v.length - 1, Math.floor(v.length * 0.7))]; }/* (the lighter part behind it counts most: a pale patch is where white words get lost) */
const LV = [];
/* each shown line: dark ink once it is clearly light behind, back to white only once it is clearly dark; looked at after each new read */
const ST = new WeakMap(); const SEL = L + ',#area'; let lastAt = 0;
function shown(e) { if (!e.isConnected || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
  const r = e.getBoundingClientRect(); return r.width < 4 || r.height < 4 ? null : r; }
/* five inks per line: the whole (--ink) and four strips across it (--ink0..3), each with its own dead band; the place title's words
   take the strips, so a long name half over a lamp and half over the dark is dark ink where it is light and white where it is dark */
const BR = () => document.documentElement.matches(':is([data-skin=nuit].skday,[data-skin=pixel],[data-skin=eclipse])');
const band = (l, t) => l > 0.5 ? 1 : l < 0.36 ? 0 : t;/* (the dead band: .36 to .5 keeps whatever it was) */
const NK = ['--ink', '--ink0', '--ink1', '--ink2', '--ink3'];
function tick() { const t0 = performance.now(), M = window.__miko, cv = M && M.renderer && M.renderer.domElement; if (!cv) return;
  if (!SM.grid || t0 - SM.at > 3000) { const d = BR() ? 1 : 0;/* (no fresh look: the day/night switch) */
    for (const e of document.querySelectorAll(SEL)) { if (e.closest('#icam,#scopeview')) continue; const old = ST.get(e) || [0, 0, 0, 0, 0]; if (old.some(v => v !== d)) { const t = [d, d, d, d, d]; ST.set(e, t); ease(e, t); } } lastAt = SM.at; SM.readCost += performance.now() - t0; return; }
  if (SM.at === lastAt) return; lastAt = SM.at;
  const cr = cv.getBoundingClientRect();
  for (const e of document.querySelectorAll(SEL)) { const r = e.closest('#icam,#scopeview') ? null : shown(e); if (!r) continue;/* (the cameras' keys sit on their own dark; a hidden one keeps its last ink) */
    const l = lum(r, cr); if (l === null) continue; const old = ST.get(e) || [0, 0, 0, 0, 0], t = old.slice(); t[0] = band(l, old[0]);
    const w = r.width / 4; for (let k = 0; k < 4; k++) { const q = lum({ left: r.left + k * w, right: r.left + (k + 1) * w, top: r.top, bottom: r.bottom }, cr); t[k + 1] = q === null ? t[0] : band(q, old[k + 1]); }
    if (t.some((v, k) => v !== old[k])) { ST.set(e, t); ease(e, t); } }
  SM.readCost += performance.now() - t0; }
setInterval(tick, 120);
/* only a line that is changing is eased, frame by frame, for its third of a second */
const MOV = new Map(); let raf = 0;
function ease(e, t) { const a = NK.map(n => parseFloat(e.style.getPropertyValue(n)) || 0); MOV.set(e, { a, b: t, t0: performance.now() }); if (!raf) raf = setTimeout(step, 16); }
function step() { raf = 0; const now = performance.now();
  for (const [e, m] of MOV) { const k = Math.min(1, (now - m.t0) / 350), s = k * k * (3 - 2 * k); for (let i = 0; i < 5; i++) e.style.setProperty(NK[i], (m.a[i] + (m.b[i] - m.a[i]) * s).toFixed(3)); if (k >= 1) MOV.delete(e); }
  if (MOV.size) raf = setTimeout(step, 16); }
/* the place title's flourish draws again each time it comes up */
(function area() { const a = document.getElementById('area'); if (!a) return setTimeout(area, 500); let up = false;
  new MutationObserver(() => { const on = +a.style.opacity > 0.5; if (on && !up) { a.classList.remove('inkon'); void a.offsetWidth; a.classList.add('inkon'); } up = on; }).observe(a, { attributes: true, attributeFilter: ['style'] }); })();
try { window.__inkLum = e => { const M = window.__miko; return lum(e.getBoundingClientRect(), M.renderer.domElement.getBoundingClientRect()); }; window.__inkSample = (z) => { const o = { frames: SM.f - SM.f0, samplerMsPerFrame: SM.cost / Math.max(1, SM.f - SM.f0), readMsEach: SM.get / Math.max(1, SM.gets), reads: SM.gets, forced: 0, skips: SM.skips, maxReadMs: SM.max, gap: SM.gap, inkMsPerFrame: SM.readCost / Math.max(1, SM.f - SM.f0), grid: !!SM.grid }; if (z) { SM.f0 = SM.f; SM.cost = SM.get = SM.gets = SM.readCost = SM.skips = SM.max = 0; } return o; }; } catch (e) {}
