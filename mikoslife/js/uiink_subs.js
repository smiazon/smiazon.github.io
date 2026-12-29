// ============================================================================
//  The spoken lines in ink (2026-12-14, the owner: "restyle the dialogue subtitles in ink too"). The look only: every line someone says,
//  the town's chatter over a speaker (main.js .talk: npclife.js, lines.js, actors.js sayP), the crews' calls (events.js), Mark and
//  Emily at home and on the walk (homelife.js .talk.homesay, homewalk.js), the memories, the story and the ending (story.js #stline,
//  memcine.js), the discovery film's words (discovery.js #dfilm .sub). The speaker in the italic hand with a small dot of their colour,
//  the words in the serif, no box, the words inking in one after another, lines broken evenly. The ink follows the picture behind each line
//  (uiink_prompt.js's window.__inkLum, its 64x36 read of the frame): white on a soft dark wash over dark, dark on a soft paper wash over
//  light, eased, with the same dead band; without that reading, the quest's day switch (uiink_quest.js). Places, text, timing and the
//  subtitle size (controls.js --subk) stay theirs.
// ============================================================================
const T = 'html:root body .talk', N = 'html:not(.hicon):root body', HC = 'html.hicon:root body';
const W = '#f7f4ec', K = '#2a241c', MIX = (a, b) => `color-mix(in srgb,${b} calc(var(--sk) * 100%),${a})`;
const INKC = MIX(W, K), WASH = `radial-gradient(closest-side,${MIX('rgba(10,10,14,.66)', 'rgba(244,239,228,.9)')},${MIX('rgba(10,10,14,.46)', 'rgba(244,239,228,.7)')} 62%,transparent)`;
const SHADE = '0 0 3px rgba(10,10,14,calc(.8 - .8 * var(--sk))),0 1px 8px rgba(10,10,14,calc(.5 - .5 * var(--sk))),0 0 2px rgba(244,239,228,calc(.95 * var(--sk))),0 0 8px rgba(244,239,228,calc(.6 * var(--sk)))';
const DOT = 'content:\'\';width:7px;height:7px;border-radius:50%;background:var(--spk,#c9963a);box-shadow:0 0 0 1.1px currentColor;filter:url(#mkwob);flex:none';
const css = document.createElement('style'); css.id = 'uiink-subs'; css.textContent = `
/* who: Mark blue, Emily rose, everyone else ochre */
:is(.talk,#stline){--spk:#c9963a;--sk:0}:is(.talk,#stline)[data-spk=mark]{--spk:#5f86ad}:is(.talk,#stline)[data-spk=emily]{--spk:#d0657a}
/* over the speaker: no slip, the words on a soft wash, a short pen stroke down to them */
${T}{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;color:${INKC}!important;text-shadow:${SHADE}!important;font:400 16px/1.38 var(--ek-serif,Georgia,serif)!important;padding:6px 14px 9px!important;isolation:isolate;overflow:visible}
${T}::after{content:'';position:absolute;inset:-12px -30px -10px;background:${WASH};z-index:-1;pointer-events:none}
${T}::before{left:50%!important;bottom:-8px!important;width:1.3px!important;height:9px!important;margin-left:-.65px!important;background:currentColor!important;border:0!important;transform:rotate(9deg)!important;clip-path:none!important;filter:url(#mkwob);opacity:.55}
${T} .who{display:flex!important;align-items:center;justify-content:center;gap:6px;margin:0 0 3px;font:italic 400 13px/1.1 var(--ek-serif,Georgia,serif);letter-spacing:0;text-transform:none;opacity:.9;zoom:var(--subk,1)}
${T} .who:empty{display:none!important}${T} .who::before{${DOT}}
${T} .say{display:block;font:inherit;text-wrap:balance}
${HC} .talk{color:#fff!important;text-shadow:0 0 2px #000,0 0 3px #000,0 1px 8px #000!important}${HC} .talk::after{inset:0;border-radius:6px;background:rgba(8,8,12,.86)}
/* the town's own voices (poems.js): no box, no name, no pen stroke. The words hang in the air like pollen in warm light, each with its own slow drift.
   They blow off when they end, or when Miko runs by, and settle lower and glow a little while Miko sits still (main.js updateTalk: .gone, --gt, --pl) */
${T}.town{word-spacing:.07em!important;font-size:18px!important;line-height:1.5!important;max-width:min(400px,76vw)!important;letter-spacing:calc(.01em + var(--pl,0) * .03em)!important;transition:letter-spacing 1.2s ease!important}
${T}.town .who,${T}.town::before{display:none!important}${T}.town::after{inset:-16px -40px -14px;opacity:calc(.84 - .06 * var(--pl,0));filter:blur(6px)}/* (2026-12-28: was .62, .42 when she sat still to read; the long lines of js/talk were hard to read over the two-ink looks) */
${T}.town .inkw{display:inline-block;animation:inkW .7s cubic-bezier(.3,.55,.25,1) forwards,pollen var(--dt,6s) ease-in-out infinite alternate;animation-delay:var(--d,0s),var(--dd,0s);text-shadow:${SHADE},0 0 calc(4px + 14px * var(--pl,0)) rgba(255,206,130,calc((.35 + .4 * var(--pl,0)) * (1 - var(--sk))))}
${T}.town.gone .inkw{animation:blown var(--gt,1.4s) cubic-bezier(.3,.1,.5,1) forwards;animation-delay:calc(var(--d,0s) * .35)}${T}.town.gone::after{opacity:0;transition:opacity var(--gt,1.4s)}
/* the animals: closer to the ground, a little smaller, in the slanted hand; what is only half heard is fainter (gossip.js) */
${T}.town.beast{font-size:17px!important;font-style:italic!important}${T}.town.half .say{opacity:.74}${T}.town.half{font-size:15.5px!important}
/* (2026-12-28) a phone on its side has no height for the long lines of js/talk: wider and a little smaller there, so the top line stays on the screen */
@media (max-height:480px){${T}.town{font-size:15.5px!important;line-height:1.42!important;max-width:min(560px,62vw)!important}${T}.town.beast{font-size:15px!important}}
@keyframes pollen{from{transform:translate(0,0)}to{transform:translate(var(--dx,2px),var(--dy,-3px)) rotate(var(--dr,0deg))}}
@keyframes blown{from{opacity:1;transform:none;filter:none}to{opacity:0;transform:translate(var(--gx,30px),var(--gy,-30px)) rotate(calc(var(--dr,0deg) * 9));filter:blur(3px)}}
/* the story's and the memories' lines, bottom centre */
${N} #stline :is(.w,.t){color:${INKC};text-shadow:${SHADE}}
${N} #stline .w{position:relative;display:flex;align-items:center;justify-content:center;gap:7px;width:max-content;margin:0 auto 8px;font:italic 400 15px/1.1 var(--ek-serif,Georgia,serif);letter-spacing:0;text-transform:none;opacity:.92}
${N} #stline .w:empty{display:none}${N} #stline .w::before{${DOT}}
${N} #stline .w::after{content:'';position:absolute;inset:-8px -22px;background:${WASH};z-index:-1;pointer-events:none;opacity:.8}
${N} #stline .t{position:relative;font:400 min(5vw,24px)/1.38 var(--ek-serif,Georgia,serif);font-style:normal;max-width:min(760px,84vw);text-wrap:balance}
${N} #stline .t::before{content:'';position:absolute;inset:-20px -54px;background:${WASH};z-index:-1;pointer-events:none}
${N} #stline .t:empty::before{display:none}
/* the discovery film: on its black band, white ink, the size setting too */
html:root body #dfilm .sub{font-size:calc(min(4.2vw,19px) * var(--subk,1));text-wrap:balance}
/* the words ink in one after another */
.inkw{opacity:0;animation:inkW .42s cubic-bezier(.3,.55,.25,1) forwards;animation-delay:var(--d,0s)}
@keyframes inkW{to{opacity:1}}
@media (prefers-reduced-motion:reduce){.inkw,${T}.town .inkw,${T}.town.gone .inkw{animation:none;opacity:1}}
`; document.head.appendChild(css);

/* each line: when its words change, wrap them so they come in one by one (the text stays the same text) */
const LINE = '.talk .say,#stline .t,#dfilm .sub';
function ink(el) { const t = el.textContent; if (!t.trim() || (el._ink === t && el.querySelector('.inkw'))) { el._ink = t; return; }/* (the same words said again come in again) */
  const parts = t.split(/(\s+)/), n = parts.filter(s => s && !/^\s+$/.test(s)).length, step = Math.min(0.06, 0.9 / Math.max(1, n));/* (a long line comes in in under a second) */
  const f = document.createDocumentFragment(); let i = 0;
  for (const s of parts) { if (!s) continue; if (/^\s+$/.test(s)) { f.appendChild(document.createTextNode(s)); continue; } const w = document.createElement('span'); w.className = 'inkw'; { const r = (a, b) => (a + Math.random() * (b - a)).toFixed(1); w.style.cssText = `--dx:${r(-1, 1)}px;--dy:${r(-5, 2)}px;--dr:${r(-1.6, 1.6)}deg;--dt:${r(4, 8)}s;--dd:-${r(0, 5)}s;--gx:${r(-20, 90)}px;--gy:${r(-95, -20)}px`; }/* (each word's own drift, and where it blows to) */ w.style.setProperty('--d', (i++ * step).toFixed(3) + 's'); w.textContent = s; f.appendChild(w); }
  el._ink = t; el.textContent = ''; el.appendChild(f); }
function who(box) { const w = box.querySelector('.who,.w'); const n = (w && w.textContent || '').trim().toLowerCase(); const k = n === 'mark' ? 'mark' : n === 'emily' ? 'emily' : n ? 'other' : ''; if (box.dataset.spk !== k) box.dataset.spk = k; }
function look(box) { who(box); for (const el of box.querySelectorAll(LINE)) ink(el); if (box.matches(LINE)) ink(box); }
const MO = new MutationObserver(recs => { const s = new Set(); for (const r of recs) { const b = (r.target.nodeType === 1 ? r.target : r.target.parentElement); const box = b && b.closest('.talk,#stline,#dfilm'); if (box) s.add(box); } for (const b of s) look(b); });
const WATCHED = new WeakSet(); let BOXES = [];/* (the lines there are, for inkTick: asked of the page only when something is added) */
function scan() { const all = document.querySelectorAll('.talk,#stline,#dfilm'); BOXES = [...all].filter(b => b.matches('.talk,#stline')); for (const box of all) { if (WATCHED.has(box)) continue; WATCHED.add(box); MO.observe(box, { childList: true, characterData: true, subtree: true }); look(box); } }
scan(); new MutationObserver(scan).observe(document.body, { childList: true });/* (new bubbles are made as people speak) */ setInterval(scan, 2000);

/* the ink: the brightness behind each shown line (uiink_prompt.js), else the day switch; dark ink once it's clearly light behind, white
   again only once it's clearly dark, eased over about a third of a second */
try { CSS.registerProperty({ name: '--sk', syntax: '<number>', inherits: true, initialValue: '0' }); } catch (e) {}
const DAYQ = ':is(.skday,[data-skin=pixel],[data-skin=eclipse])', SK = new WeakMap(); let lastK = performance.now();
function inkTick() { const now = performance.now(), k = 1 - Math.exp(-Math.min(0.2, (now - lastK) / 1000) / 0.11); lastK = now;
  const day = document.documentElement.matches(DAYQ) ? 1 : 0, dark = document.body.classList.contains('storyend');/* (the ending's frame is dark: white ink) */
  for (const box of BOXES) { let s = SK.get(box); if (!s) SK.set(box, s = { t: day, v: day, set: -1, at: 0, on: false });
    /* (2026-12-28: where the words are and what lies behind them is asked five times a second, not twenty: each time the browser laid the whole page out, about a millisecond a frame on a busy street) */
    if (box.textContent === '') { s.on = false; s.t = dark ? 0 : s.t; s.v = s.t; s.at = 0; } else if (now - s.at > 200) { s.at = now;
    const on = box.textContent !== '' && +(box.style.opacity || getComputedStyle(box).opacity) > 0.02,/* (an empty line is not asked how it looks: that made the browser lay the page out, 20 times a second) */ tgt = box.id === 'stline' ? box.querySelector('.t') : box;
    if (on && tgt) { let l = null; try { if (window.__inkLum) l = window.__inkLum(tgt); } catch (e) {} if (l === null || !isFinite(l)) s.t = day; else if (l > 0.56) s.t = 1; else if (l < 0.42) s.t = 0;
      if (dark) s.t = 0; } else { s.t = dark ? 0 : s.t; s.v = s.t; } s.on = !!(on && tgt); }
    if (s.on) { s.v += (s.t - s.v) * k; if (Math.abs(s.t - s.v) < 0.004) s.v = s.t; }
    const v = Math.round(s.v * 200) / 200; if (v !== s.set) { s.set = v; box.style.setProperty('--sk', v); } } }
setInterval(inkTick, 50);
