// ============================================================================
//  Ink (2026-12-14, the owner: "revamp the UI of the glasses and mikos bag to make it as simple as possible with least amount of visual
//  clutter but also having the life is strange diy moving lines vibe"; "dont permanently show the Q and E down below. make it somewhere
//  less obvious. maybe top left?").
//  The look only. The bag's page and the glasses' case are drawn in ink (the hand block's strokes, #mkwob's boil, index.html), the thing
//  chosen is circled by a pen that draws itself, empty places are a faint dot. The two pockets go to the top left (into #hudstack, under
//  the chips), small, and are there only for a moment when they matter: a pocket changes, a thing comes out or goes away, a thing is
//  used or given, the bag closes, Q or E. The thing in hand leaves a small mark. inventory.js and glasses.js keep every key and
//  behaviour; this file only dresses them and moves #invhot / #invtoast.
// ============================================================================

/* a pen's quick circle: a little over one turn, the end overshooting the start, a slight tremor (a path in a 100 box, drawn with pathLength 1) */
export function ringD(seed) { let s = ((seed === undefined ? Math.random() * 1e6 : seed) | 0) % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const a0 = -2.3 + r() * 0.7, turn = Math.PI * 2 * (1.08 + r() * 0.08), n = 44, P = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + turn * t, k = 1.02 - 0.08 * t + (r() - 0.5) * 0.022; P.push((50 + Math.cos(a) * 48 * k).toFixed(1) + ' ' + (50 + Math.sin(a) * 46 * k).toFixed(1)); }
  return 'M' + P.join(' L'); }
export const ringSvg = (d, still) => `<svg class="ink-ring${still ? ' still' : ''}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" vector-effect="non-scaling-stroke" d="${d || ringD()}"/></svg>`;
/* the same ring drawn again (a new circle, the pen from the start) */
export function redraw(svg, d) { const p = svg.querySelector('path'); if (!p) return; p.setAttribute('d', d || ringD()); svg.classList.remove('still'); p.style.animation = 'none'; void p.getBoundingClientRect(); p.style.animation = ''; }

const BRIGHT = 'html:root:is([data-skin=nuit].skday,[data-skin=pixel],[data-skin=eclipse])';
const BRIGHTQ = 'html:root:is(.skday,[data-skin=pixel],[data-skin=eclipse])';/* (the quest's line, longer words: on paper by day in every look, white ink only at night) *//* (the bright looks: ink on a paper slip, as the chips do there) */
const css = document.createElement('style'); css.id = 'uiink'; css.textContent = `
/* ---- the pen's circle */
.ink-ring{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:0;filter:url(#mkwob)}
.ink-ring path{fill:none;stroke:var(--ek-acc,#b5541f);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:1;animation:inkDraw .52s cubic-bezier(.3,.55,.25,1) forwards}
.ink-ring.still path{animation:none;stroke-dashoffset:0}
@keyframes inkDraw{to{stroke-dashoffset:0}}

/* ---- the bag: one page, the things drawn on it, a word each, the two pockets under a drawn line */
html:root body #invbag .pg{width:min(520px,90vw);padding:30px 38px 22px;border-radius:2px;margin-top:min(9vh,64px);transform:translateY(14px) rotate(-.5deg)}
html:root body #invbag.on .pg{transform:rotate(-.35deg)}
html:root body #invbag .pg::before{display:none}
html:root body #invbag .pg::after{content:'';position:absolute;inset:-6px;background:var(--mkhA) 0 0/100% 12px no-repeat,var(--mkhB) 0 100%/100% 12px no-repeat,var(--mkvA) 0 0/12px 100% no-repeat,var(--mkvB) 100% 0/12px 100% no-repeat;pointer-events:none;z-index:3}
html:root body #invbag .pg>:not(.grid){filter:url(#mkink)}
html:root body #invbag h2{font:italic 400 24px/1.1 var(--ek-serif,serif);margin:0 0 16px;color:var(--ek-ink,#1f1d1a)}
html:root body #invbag .sub{display:none}
html:root body #invbag .grid{grid-template-columns:repeat(4,1fr);gap:2px 8px}
html:root body #invbag .it{aspect-ratio:auto;height:92px;border:0;border-radius:0;background:none;gap:7px;color:var(--ek-ink-2,#5f5a52);transform:none;transition:color .2s}
html:root body #invbag .it svg:not(.ink-ring){position:relative;z-index:1;width:38px;height:38px;stroke-width:1.7;filter:url(#mkwob);transition:transform .3s var(--ui-out,ease)}
html:root body :is(#invbag .it svg:not(.ink-ring),#invbag .pk svg,#invhot .w svg,#invget svg){filter:url(#mkwob)!important;overflow:visible}
html:root body :is(#invbag .it svg:not(.ink-ring),#invbag .pk svg,#invhot .w svg,#invget svg) :is(path,circle,rect,ellipse){vector-effect:non-scaling-stroke;stroke-width:1.6px}/* (one pen for every tool, at every size: 2026-12-14) */
html:root body #invbag .it span{position:relative;z-index:1;font:italic 400 15px/1.1 var(--ek-serif,serif);letter-spacing:0;filter:url(#mkink)}
html:root body #invbag .it.sel{background:none;color:var(--ek-ink,#1f1d1a);transform:none}
html:root body #invbag .it.sel svg:not(.ink-ring){transform:rotate(-5deg)}
html:root body #invbag .it:not(.sel):not(.none):hover{color:var(--ek-ink,#1f1d1a)}
html:root body #invbag .it .ink-ring{left:8px;top:2px;width:calc(100% - 16px);height:calc(100% - 4px);transform:none;stroke-width:0;opacity:1}
html:root body #invbag .it.none{border:0;color:var(--ek-ink-3,#8e887d)}
html:root body #invbag .it.none::before{content:'';width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.45}
html:root body #invbag .it i{top:12px;right:calc(50% - 30px);font:600 11px/1 var(--ek-sans,sans-serif);color:var(--ek-acc,#b5541f);z-index:1}
html:root body #invbag .it.new::after{top:14px;left:calc(50% - 30px);width:5px;height:5px;z-index:1}
html:root body #invbag .pk{position:relative;margin-top:14px;padding-top:16px;gap:28px}
html:root body #invbag .pk::before{content:'';position:absolute;left:-4px;right:-4px;top:-6px;height:12px;background:var(--mkhA) 0 50%/100% 12px no-repeat;opacity:.5;pointer-events:none}
html:root body #invbag .pk b{background:none;box-shadow:none;border-radius:0;padding:2px 0;gap:10px;font:italic 400 16px/1.2 var(--ek-serif,serif);color:var(--ek-ink,#1f1d1a)}
html:root body #invbag .pk b kbd{border:0!important;background:none!important;box-shadow:none!important;min-width:0;height:auto;margin:0!important;padding:0!important;font:600 13px/1 var(--ek-sans,sans-serif)!important;color:var(--ek-acc,#b5541f)!important}
html:root body #invbag .pk svg{width:24px;height:24px;stroke-width:1.8;filter:url(#mkwob)}
html:root body #invbag .pk b span{font-style:italic;color:var(--ek-ink-3,#8e887d);opacity:1!important}
html:root body #invbag .foot{margin-top:14px;color:var(--ek-ink-3,#8e887d);letter-spacing:.04em}
body.bagon :is(#tipline,#keycap){visibility:hidden!important}/* (a learn-by-doing line under the page waits for the bag to shut; the opening's own line stays, over the page) */
@media (max-width:560px){html:root body #invbag .pg{padding:24px 22px 18px}html:root body #invbag .it{height:84px}html:root body #invbag .it span{font-size:13.5px}html:root body #invbag .pk{gap:16px}html:root body #invbag .pk b{font-size:14px}}
@media (max-height:600px){html:root body #invbag .pg{margin-top:min(14vh,72px);padding-top:20px;padding-bottom:14px}html:root body #invbag h2{margin-bottom:8px}html:root body #invbag .it{height:72px;gap:4px}html:root body #invbag .it svg:not(.ink-ring){width:30px;height:30px}}

/* ---- the pockets: top left under the chips, a letter and a drawing each, white ink, there for a moment */
html:root body #hudstack>#invhot{position:relative;left:auto;right:auto;top:auto;bottom:auto;transform:none;order:20;display:flex;gap:16px;margin:2px 0 0 2px;padding:0;opacity:0;transition:opacity .6s var(--ui-out,ease),margin .3s;pointer-events:none;z-index:auto}
html:root body #hudstack>#invhot.peek{opacity:1;transition:opacity .25s var(--ui-out,ease)}
html:root body #hudstack>#invhot:has(.w.hand):not(.peek){opacity:.62}
html:root body.areaon #hudstack>#invhot.peek{opacity:1!important;transform:none!important}
html:root body #hudstack>#invhot .w{position:relative;width:auto;height:auto;padding:0;gap:6px;border:0;border-radius:0;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;transform:none;color:#f7f4ec;filter:drop-shadow(0 0 1.5px rgba(10,10,14,.8)) drop-shadow(0 1px 5px rgba(10,10,14,.45));transition:opacity .5s}
html:root body #hudstack>#invhot .w kbd{position:static;order:0;border:0!important;background:none!important;box-shadow:none!important;min-width:0;height:auto;margin:0!important;padding:0!important;font:600 12px/1 var(--ek-sans,sans-serif)!important;letter-spacing:0!important;color:inherit!important;opacity:.8}
html:root body #hudstack>#invhot .w svg{order:1;width:21px;height:21px;stroke-width:2;opacity:1;filter:url(#mkwob)}
html:root body #hudstack>#invhot .w em{position:static;order:2;background:none;min-width:0;height:auto;padding:0;font:600 10px/1 var(--ek-sans,sans-serif);color:inherit;opacity:.65}
html:root body #hudstack>#invhot .w.hand::after{content:'';position:absolute;left:-2px;right:-2px;bottom:-6px;border-bottom:1.6px solid currentColor;border-radius:2px;filter:url(#mkwob)}
html:root body #hudstack>#invhot .w.on::before{content:'';position:absolute;right:-6px;top:-3px;width:4px;height:4px;border-radius:50%;background:currentColor}
html:root body #hudstack>#invhot .w.empty{opacity:.4}
html:root body #hudstack>#invhot:not(.peek) .w:not(.hand){opacity:0}
html:root body #hudstack>#invhot:not(.peek) .w.hand :is(kbd,em){display:none}
html:root body #hudstack>#invhot .w.pop{animation:none}
html:root body:is(.nohud,.menuon,.pausemenu,.cinematic,.intro,.waking,.storyend,.icamon,.tvfull,.dream,.bagon) #hudstack>#invhot,html:root body:not(.playing) #hudstack>#invhot,html:root body:has(#map.open,#scopeview.on,#specs.open) #hudstack>#invhot,html:root body #hudstack>#invhot.hide{opacity:0!important}
/* the thing's name, under the pockets */
html:root body #hudstack>#invtoast{position:relative;left:auto;bottom:auto;transform:translateX(-4px);order:22;margin:4px 0 0 2px;opacity:0;font:italic 400 15px/1.3 var(--ek-serif,serif);filter:url(#mkink);transition:opacity .5s,transform .5s}
html:root body #hudstack>#invtoast.on{opacity:1;transform:none}
/* ---- a new thing (2026-12-14, the owner: "restyle the in your bag card too"): a small paper slip under the pockets, its drawing circled by the pen, its name, the bag's key */
html:root body #hudstack>#invget{position:relative;left:auto;bottom:auto;order:21;z-index:auto;margin:10px 0 0 4px;padding:9px 18px 9px 9px;gap:10px;border-radius:2px;background:var(--ek-sheet,#efebe2);color:var(--ek-ink,#1f1d1a);box-shadow:var(--ek-slip,0 6px 18px rgba(0,0,0,.25));opacity:0;transform:translateX(-8px) rotate(-.8deg);transition:opacity .5s var(--ui-out,ease),transform .6s var(--ui-out,ease)}
html:root body #hudstack>#invget.on{opacity:1;transform:rotate(-.8deg)}
html:root body.areaon #hudstack>#invget.on{opacity:1!important;transform:rotate(-.8deg)!important}
html:root body #hudstack>#invget::after{content:'';position:absolute;inset:-5px;background:var(--mkhA) 0 0/100% 10px no-repeat,var(--mkhB) 0 100%/100% 10px no-repeat,var(--mkvA) 0 0/10px 100% no-repeat,var(--mkvB) 100% 0/10px 100% no-repeat;opacity:.75;pointer-events:none}
html:root body #hudstack>#invget .gi{position:relative;flex:none;width:46px;height:42px;display:flex;align-items:center;justify-content:center}
html:root body #hudstack>#invget .gi svg:not(.ink-ring){width:27px;height:27px;stroke-width:1.8;filter:url(#mkwob)}
html:root body #hudstack>#invget .gi .ink-ring{left:0;top:0;width:100%;height:100%}
html:root body #hudstack>#invget .ink-ring path{animation-delay:.28s}
html:root body #hudstack>#invget>div{filter:url(#mkink)}
html:root body #hudstack>#invget b{font:italic 400 18px/1.15 var(--ek-serif,serif)}
html:root body #hudstack>#invget small{margin-top:3px;font:italic 400 12.5px/1.1 var(--ek-serif,serif);letter-spacing:0;text-transform:none;color:var(--ek-ink-3,#8e887d)}
html.touch:root body #hudstack>#invget{position:fixed;left:50%;top:calc(var(--sa-t,14px) + 48px);margin:0;transform:translate(-50%,-6px) rotate(-.8deg)}
html.touch:root body #hudstack>#invget.on{transform:translate(-50%,0) rotate(-.8deg)}
${BRIGHT} body #hudstack>#invhot{background:rgba(244,239,228,.86);border-radius:3px;padding:6px 10px 6px 9px;margin-left:0;box-shadow:0 1px 10px rgba(20,16,12,.18)}
${BRIGHT} body #hudstack>#invhot:has(.w.hand):not(.peek){background:none;box-shadow:none}
${BRIGHT} body #hudstack>#invhot:not(.peek) .w.hand{background:rgba(244,239,228,.86);border-radius:3px;padding:5px 7px;margin:-5px -7px;filter:none}
${BRIGHT} body #hudstack>#invhot .w{color:#2a241c;filter:drop-shadow(0 0 2px rgba(244,239,228,.85))}
${BRIGHT} body #hudstack>#invtoast{color:#2a241c;text-shadow:0 0 3px rgba(244,239,228,.95),0 0 10px rgba(244,239,228,.7)}
/* touch: the pockets are buttons (a tap uses, a long press opens the bag), so they stay, top centre, where the thumbs' buttons are not */
html.touch:root body #hudstack>#invhot{position:fixed;left:50%;top:var(--sa-t,14px);transform:translateX(-50%);opacity:.9;pointer-events:auto;gap:22px}
html.touch:root body #hudstack>#invhot .w{padding:6px 4px;cursor:pointer}
html.touch:root body #hudstack>#invhot .w svg{width:24px;height:24px}
html.touch:root body #hudstack>#invhot:not(.peek) .w:not(.hand){opacity:.75}
html.touch:root body #hudstack>#invhot:not(.peek) .w.hand :is(kbd,em){display:inline;opacity:.8}
html.touch:root body #hudstack>#invtoast{position:fixed;left:50%;top:calc(var(--sa-t,14px) + 44px);transform:translateX(-50%)}

/* ---- the glasses: no tiles, the pairs drawn in a loose row, a name each, the one worn circled; pairs not found yet a faint dotted outline */
html:root body #specs{padding:16px 22px 12px!important;max-width:min(880px,calc(100vw - 24px))!important;min-width:0!important}
html:root body #specs:not(.dev) .gh{position:absolute;top:4px;right:6px;z-index:4}
html:root body #specs:not(.dev) .tabs{display:none}
html:root body #specs .x{width:24px;height:24px;opacity:.75}html:root body #specs .x:hover{opacity:1}
html:root body #specs .row{gap:2px 0!important;margin-top:2px!important}
html:root body #specs .pr{width:86px!important;padding:8px 4px 6px!important;gap:2px!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;animation:none!important;color:var(--ek-ink-2,#5f5a52)!important}
html:root body #specs .pr canvas{position:relative;z-index:1;width:78px!important;height:37px!important;aspect-ratio:auto!important;margin:0 auto;background:none!important;border:0!important;filter:url(#mkwob);transition:transform .25s var(--ui-out,ease)}
html:root body #specs .pr b{position:relative;z-index:1;font:italic 400 14px/1.15 var(--ek-serif,serif)!important;color:inherit!important}
html:root body #specs .pr small{position:relative;z-index:1;font:italic 400 11px/1 var(--ek-serif,serif)!important;letter-spacing:0!important;text-transform:none!important;color:var(--ek-ink-3,#8e887d)!important;min-height:11px}
html:root body #specs .pr .k{left:8px!important;top:5px!important;z-index:1;background:none!important;box-shadow:none!important;color:var(--ek-ink-3,#8e887d)!important;font:500 11.5px/14px var(--ek-sans,sans-serif)!important;padding:0!important}
html:root body #specs .pr:is(:hover,:focus-visible){color:var(--ek-ink,#1f1d1a)!important}html:root body #specs .pr:is(:hover,:focus-visible) canvas{transform:translateY(-1px) rotate(-1.5deg)}
html:root body #specs .pr.worn{color:var(--ek-ink,#1f1d1a)!important}
html:root body #specs .pr.worn b{color:var(--ek-ink,#1f1d1a)!important}
html:root body #specs .pr.sel:not(.worn) b{background:var(--mkhA) 0 100%/100% 8px no-repeat;padding-bottom:3px}
html:root body #specs .pr .ink-ring{left:3px;top:1px;width:calc(100% - 6px);height:calc(100% - 1px)}
html:root body #specs .pr.lock{cursor:default;pointer-events:none}
html:root body #specs .pr.lock b,html:root body #specs .pr.lock small{visibility:hidden}
html:root body #specs .hint{margin-top:4px!important}
@media (max-width:560px){html:root body #specs .pr{width:78px!important}html:root body #specs .pr canvas{width:70px!important;height:33px!important}html:root body #specs .pr b{font-size:12.5px!important}}
/* ---- the quest's line (2026-12-14, the owner: "restyle the quest tracker to match the ink style too"): no dark box. Over the town white ink on a soft
   shadow wash with a drawn rule down its side; on the bright looks a small paper slip with drawn edges. The name in the italic hand, the step one
   line, the count small and underlined by hand; a step done is struck through by the pen, then fades */
html:root body #qtrack{left:var(--sa-l,22px);max-width:min(250px,calc(100vw - 2 * var(--sa-l,22px) - 120px));padding:8px 14px 9px 13px;isolation:isolate;font-family:var(--ek-serif,serif);color:#f7f4ec;text-shadow:0 0 3px rgba(10,10,14,.75),0 1px 8px rgba(10,10,14,.45)}
html:root body #qtrack::before{content:'';position:absolute;inset:-14px -26px -14px -12px;background:radial-gradient(closest-side,rgba(10,10,14,.5),rgba(10,10,14,.3) 62%,transparent);z-index:-1;pointer-events:none}
html:root body #qtrack::after{content:'';position:absolute;left:0;top:7px;bottom:7px;border-left:1.4px solid currentColor;border-radius:2px;filter:url(#mkwob) drop-shadow(0 0 1.5px rgba(10,10,14,.6));pointer-events:none}
html:root body #qtrack .h{gap:7px;font:500 12px/1 var(--ek-sans,sans-serif);letter-spacing:.02em;text-transform:none;opacity:.8}
html:root body #qtrack .h i{width:6px;height:6px}
html:root body #qtrack .ti{font:italic 400 18px/1.2 var(--ek-serif,serif);margin-top:5px;filter:url(#mkink)}
html:root body #qtrack .o{font:400 14px/1.35 var(--ek-serif,serif);opacity:.92;margin-top:3px;filter:url(#mkink)}
html:root body #qtrack .n{position:relative;display:inline-block;font:italic 400 14px/1 var(--ek-serif,serif);letter-spacing:.02em;margin-top:6px;padding-bottom:4px;opacity:.9}
html:root body #qtrack .n:empty{display:none}
html:root body #qtrack .n::after{content:'';position:absolute;left:-2px;right:-3px;bottom:0;border-bottom:1.2px solid currentColor;border-radius:2px;filter:url(#mkwob)}
html:root body #qtrack .gone{position:relative;display:block;width:max-content;max-width:100%;font:400 14px/1.35 var(--ek-serif,serif);margin-top:3px;opacity:.75;transition:opacity .6s .9s}
html:root body #qtrack .gone.out{opacity:0}
html:root body #qtrack .gone svg{position:absolute;left:-3px;top:0;width:calc(100% + 6px);height:100%;overflow:visible;filter:url(#mkwob)}
html:root body #qtrack .gone path{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-dasharray:1 1;stroke-dashoffset:1;animation:inkDraw .45s cubic-bezier(.3,.55,.25,1) forwards}
${BRIGHTQ} body #qtrack{color:#2a241c;text-shadow:none;background:rgba(244,239,228,.9);border-radius:2px;box-shadow:0 1px 10px rgba(20,16,12,.18);padding-left:14px}
${BRIGHTQ} body #qtrack::before{display:none}
${BRIGHTQ} body #qtrack::after{inset:-5px;left:-5px;top:-5px;bottom:-5px;border:0;filter:none;background:var(--mkhA) 0 0/100% 10px no-repeat,var(--mkhB) 0 100%/100% 10px no-repeat,var(--mkvA) 0 0/10px 100% no-repeat,var(--mkvB) 100% 0/10px 100% no-repeat;opacity:.7}
${BRIGHTQ} body #qtrack .gone{color:var(--ek-acc,#b5541f)}
@media (prefers-reduced-motion:reduce){.ink-ring path,#qtrack .gone path{animation:none;stroke-dashoffset:0}}
`; document.head.appendChild(css);

// ---------------------------------------------------------------- the bag and the pockets (made by inventory.js: dressed once they're there)
const G = { peekT: 0, sel: null, d: '', bag: false };
function hook() { const bag = document.getElementById('invbag'), hot = document.getElementById('invhot'), hs = document.getElementById('hudstack'), tst = document.getElementById('invtoast');
  if (!bag || !hot || !hs) return void setTimeout(hook, 400);
  const grid = bag.querySelector('.grid');
  /* the chosen thing: circled; the same one painted again keeps its circle (no new pen), a new one gets a new circle */
  const ring = () => { const on = bag.classList.contains('on'), fresh = on && !G.was; G.was = on;/* (the bag just opened: a new circle) */
    const it = grid.querySelector('.it.sel'); if (!it || it.querySelector('.ink-ring')) return; const k = (it.querySelector('span') || {}).textContent || '', same = k === G.sel && !fresh;
    if (!same) { G.sel = k; G.d = ringD(); } it.insertAdjacentHTML('afterbegin', ringSvg(G.d, same)); };
  new MutationObserver(ring).observe(grid, { childList: true }); ring();
  const gt = document.getElementById('invget');
  hs.appendChild(hot); if (gt) hs.appendChild(gt); if (tst) hs.appendChild(tst);/* (the top left, under the chips: the stack keeps them from overlapping) */
  /* clear of the quest's line and the dev panel when they're up there too */
  const place = () => { if (document.documentElement.classList.contains('touch')) return; hot.style.marginTop = ''; const r = hot.getBoundingClientRect().toJSON(), gc = document.getElementById('invget'); if (gc && gc.classList.contains('on') && gc.parentElement === hs) { const q = gc.getBoundingClientRect(); r.bottom = Math.max(r.bottom, q.bottom); r.right = Math.max(r.right, q.right); }/* (the new thing's card under them moves with them) */ let y = 0;
    for (const id of ['qtrack', 'dev']) { const o = document.getElementById(id); if (!o) continue; const cs = getComputedStyle(o); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
      const q = o.getBoundingClientRect(); if (q.width && q.height && q.left < r.right + 8 && q.right > r.left && q.top < r.bottom + 40 && q.bottom > r.top) y = Math.max(y, q.bottom + 10 - r.top); }
    if (y > 0) hot.style.marginTop = Math.round(y) + 'px'; };
  const peek = (ms = 3400) => { place(); hot.classList.add('peek'); clearTimeout(G.peekT); G.peekT = setTimeout(() => hot.classList.remove('peek'), ms); };
  /* what the pockets show (their things, the one in hand, the one in use): a change is worth a look */
  const sig = () => [...hot.children].map(w => w.className.replace(/\s*\bpop\b/g, '') + w.innerHTML).join('|'); let s0 = sig();
  new MutationObserver(() => { const s = sig(); if (s !== s0) { s0 = s; peek(); } }).observe(hot, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  if (tst) new MutationObserver(() => { if (tst.classList.contains('on')) peek(2800); }).observe(tst, { attributes: true, attributeFilter: ['class'] });
  /* the new thing's card: its drawing wrapped, the pen drawing round it once the slip is in */
  if (gt) { const wrap = () => { const v = gt.querySelector(':scope>svg'); if (!v) return; const w = document.createElement('span'); w.className = 'gi'; gt.insertBefore(w, v); w.appendChild(v); w.insertAdjacentHTML('beforeend', ringSvg()); };
    new MutationObserver(wrap).observe(gt, { childList: true }); wrap();
    new MutationObserver(() => { if (gt.classList.contains('on')) peek(4000); }).observe(gt, { attributes: true, attributeFilter: ['class'] }); }/* (a queued card comes in on its own clock: the pockets come with it, both clear of the quest's line) */
  { const qt = document.getElementById('qtrack'); if (qt) new MutationObserver(() => { if (hot.classList.contains('peek')) place(); }).observe(qt, { attributes: true, attributeFilter: ['class'] }); }
  addEventListener('miko-item', () => peek(4200)); addEventListener('miko-use', () => peek());
  addEventListener('keydown', e => { if ((e.code === 'F13' || e.code === 'F14') && !e.repeat) peek(); }, true);
  /* the bag: open, the next circle is new; shut, the pockets show what's in them now */
  new MutationObserver(() => { const b = document.body.classList.contains('bagon'); if (b === G.bag) return; G.bag = b; if (!b) peek(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
/* the quest's line: a step gone from it (the same quest still on) is struck through where it was, then fades (quests.js keeps writing the rest) */
function hookQuest() { const t = document.getElementById('qtrack'); if (!t) return void setTimeout(hookQuest, 600); const ti = t.querySelector('.ti'), o = t.querySelector('.o'); if (!ti || !o) return;
  const lines = () => (o.innerText || o.textContent || '').split('\n').map(x => x.trim()).filter(Boolean); let was = { ti: ti.textContent, L: lines() };
  const strike = txt => { const g = document.createElement('div'); g.className = 'gone'; g.textContent = txt; g.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" vector-effect="non-scaling-stroke" d="M0 ${(5.5 + Math.random()).toFixed(1)} Q50 ${(3.5 + Math.random() * 2).toFixed(1)} 100 ${(5 + Math.random()).toFixed(1)}"/></svg>`);
    t.insertBefore(g, o); requestAnimationFrame(() => g.classList.add('out')); setTimeout(() => g.classList.add('out'), 60); setTimeout(() => g.remove(), 1800); };
  new MutationObserver(() => { const now = { ti: ti.textContent, L: lines() }; if (now.ti === was.ti && now.ti) { const gone = was.L.filter(x => !now.L.includes(x)); if (gone.length && +getComputedStyle(t).opacity > 0.05) strike(gone[0]); } was = now; })
    .observe(t, { childList: true, subtree: true, characterData: true }); }
hook(); hookQuest();
import('./uiink_phone.js').catch(() => {}); import('./uiink_quest.js').catch(() => {}); import('./uiink_prompt.js').catch(() => {}); import('./uiink_photo.js').catch(() => {}); import('./uiink_ach.js').catch(() => {});/* (2026-12-14, the owner: the smiphone in ink too) */
