// ============================================================================
//  The smiphone in ink (2026-12-14, the owner: "restyle the smiphone in the ink style too but with the same vibe").
//  The look only, over js/phone/phone_css.js and the apps' own styles (stronger selectors, nothing removed): the body a paper thing drawn
//  round by a wobbling pen, the wallpaper laid in like a watercolour wash, the bubs ink circles on a wash of their colour (they still
//  float, wobble, pop), words in the game's serif, rows ruled by hand, the chosen bub circled by the pen as it draws itself. Every app,
//  key, swipe and sound is phone.js's, untouched. Paper all through, so it reads over every glasses look.
// ============================================================================
import { ringSvg } from './uiink.js';

const P = 'html:root body #smiphone', INK = '#1f1d1a';
const css = document.createElement('style'); css.id = 'uiink-phone'; css.textContent = `
${P}{font-family:var(--ek-serif,Georgia,serif);color:${INK}}
${P} button{font-family:inherit}
/* the body: paper, a soft shadow, the pen round it twice */
${P} .sp-body{background:var(--ek-sheet,#efebe2);box-shadow:0 1.6em 3em -1em rgba(0,0,0,.5),0 .5em 1.2em rgba(0,0,0,.22)}
${P} .sp-body::after,${P} .sp-body::before{content:'';position:absolute;inset:0;border:1.7px solid ${INK};border-radius:inherit;pointer-events:none;z-index:70;filter:url(#mkwob)}
${P} .sp-body::before{inset:1px -1px -1px 1px;border-width:1px;opacity:.35;transform:rotate(-.4deg)}
${P} .sp-key{background:${INK};width:.2em;border-radius:.1em;opacity:.85}
${P} .sp-glass{background:none;box-shadow:none}
${P} .sp-scr{background:var(--ek-paper,#f4f0e6);box-shadow:none}
${P} .sp-scr::after{content:'';position:absolute;inset:0;border:1.2px solid rgba(31,29,26,.7);border-radius:inherit;pointer-events:none;z-index:58;filter:url(#mkwob)}
${P} .sp-wall{opacity:.5;filter:saturate(.8)}
${P} .sp-scr.app .sp-wall{filter:saturate(.8) blur(3px)}
${P} .sp-cam{background:${INK};width:.5em;height:.5em;margin-left:-.25em;top:.85em}
/* the bar: ink */
${P} .sp-bar,${P} .sp-scr.lt .sp-bar{color:${INK};font-family:var(--ek-sans,sans-serif);font-weight:500}
${P} .sp-bar .tm{font-weight:500}
/* the lock: the hour in the italic hand */
${P} .sp-lock{background:none;color:${INK}}
${P} .sp-lock .ltm{font:italic 300 4.6em/1 var(--ek-serif,serif);letter-spacing:-.02em;text-shadow:none;filter:url(#mkink)}
${P} .sp-lock .ldt{font:italic 400 1.1em/1.2 var(--ek-serif,serif);opacity:.8}
${P} .sp-lock .lu{font:italic 400 .9em/1 var(--ek-serif,serif);opacity:.7}
${P} .sp-lock .lu svg{filter:url(#mkwob);stroke-width:1.8}
${P} .lmed{background:rgba(255,255,255,.4);backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;border-radius:.4em;position:relative}
${P} .lmed::after{content:'';position:absolute;inset:0;border:1.2px solid rgba(31,29,26,.7);border-radius:.4em .7em .5em .6em;filter:url(#mkwob);pointer-events:none}
${P} .lmed b{font-weight:400;font-style:italic}${P} .lmed small{font-weight:400}
${P} .ib svg{stroke-width:2;filter:url(#mkwob)}
/* the bubs: an ink circle on a wash of its colour, the drawing inside in the bag's hand */
${P} .bub{color:${INK};background:radial-gradient(circle at 50% 60%,hsla(var(--h),70%,70%,.42),hsla(var(--h),70%,72%,.22) 70%,hsla(var(--h),70%,75%,.1));backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;overflow:visible}
${P} .bub::before{left:2%;top:2%;width:96%;height:96%;border:1.5px solid ${INK};border-radius:50%;background:none;transform:none;filter:url(#mkwob);z-index:3}
${P} .bub::after{display:none}
${P} .bub svg{stroke-width:1.7;filter:url(#mkwob)}
${P} .bub .art{opacity:.85;filter:saturate(.85)}
${P} .bw.f .bub{box-shadow:none}
${P} .bw .ink-ring{left:-16%;top:-16%;width:132%;height:132%;z-index:4}
${P} .bl{color:${INK};text-shadow:0 0 3px rgba(244,240,230,.9);font:italic 400 .8em/1 var(--ek-serif,serif)}
${P} .sp-dock{background:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;border-radius:0}
${P} .sp-dock::before{content:'';position:absolute;left:.6em;right:.6em;top:-.2em;height:10px;background:var(--mkhA) 0 50%/100% 10px no-repeat;opacity:.55}
${P} .sp-ind::after,${P} .sp-scr.lt .sp-ind::after{background:${INK};height:.16em;opacity:.75;filter:url(#mkwob)}
/* an app: paper (a dark one: an ink sheet with cream words) */
${P} .sp-app{background:var(--ek-paper,#f4f0e6);color:${INK}}
${P} .sp-app.dk{background:#24211d;color:#efe9dc}
${P} .sp-app.clear{background:rgba(31,29,26,.42);backdrop-filter:none;-webkit-backdrop-filter:none;color:#f7f4ec}
${P} .nav{background:var(--ek-paper,#f4f0e6);backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none}
${P} .nav::after{content:'';position:absolute;left:.8em;right:.8em;bottom:-5px;height:10px;background:var(--mkhA) 0 50%/100% 10px no-repeat;opacity:.5;pointer-events:none}
${P} .dk .nav{background:#24211d}${P} .dk .nav::after{filter:invert(1)}${P} .clear .nav{background:none}${P} .clear .nav::after{display:none}
${P} .nav h1{font:italic 400 1.2em/1 var(--ek-serif,serif);filter:url(#mkink)}
${P} .nav .l,${P} .nav .r{color:var(--ek-acc,#b5541f)}${P} .nav .l svg,${P} .nav .r svg{stroke-width:2;filter:url(#mkwob)}
${P} .row::after{left:1.1em;right:1.1em;bottom:-4px;height:8px;background:var(--mkhB) 0 50%/100% 8px no-repeat;opacity:.3}
${P} .dk .row::after{background:var(--mkhB) 0 50%/100% 8px no-repeat;filter:invert(1);opacity:.3}
${P} .row:active,${P} .row.f,${P} .dk .row:active,${P} .dk .row.f{background:none}
${P} .row .tx b{font-weight:400}${P} .row .tx small{font-style:italic;opacity:.6}
${P} .row.f .tx b{text-decoration:underline;text-decoration-color:var(--ek-acc,#b5541f);text-decoration-thickness:1.5px;text-underline-offset:.25em}
${P} .sec{font:italic 400 .85em/1 var(--ek-serif,serif);letter-spacing:0;text-transform:none;opacity:.6}
${P} .empty{font-style:italic;font-weight:400}
${P} .sw{background:none;box-shadow:inset 0 0 0 1.3px currentColor}${P} .sw::after{background:currentColor;box-shadow:none;transform:scale(.72)}
${P} .sw.on{background:color-mix(in srgb,var(--ek-acc,#b5541f) 30%,transparent)}${P} .sw.on::after{transform:translateX(1.15em) scale(.72)}
${P} .seg{box-shadow:inset 0 0 0 1.3px currentColor;border-radius:.3em}${P} .seg button{color:inherit}${P} .seg button+button{box-shadow:inset 1.3px 0 0 currentColor}${P} .seg button.on{background:${INK};color:var(--ek-paper,#f4f0e6)}
${P} .dk .seg button.on{background:#efe9dc;color:#24211d}
${P} .scrub::before{height:.12em;background:currentColor;opacity:.35}${P} .scrub i{height:.14em}${P} .scrub b{width:.7em;height:.7em;margin:-.35em 0 0 -.35em}
${P} .pill{background:rgba(255,255,255,.3);backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:inset 0 0 0 1.2px currentColor;border-radius:.5em}
/* music: the disc keeps its colours as a wash, ringed in ink; the songs' dots too */
${P} .mus{--acc:var(--ek-acc,#b5541f)}
${P} .mus .scrub,${P} .mus .row.on b,${P} .mus .ct .sm.on,${P} .nav .l,${P} .nav .r{color:var(--ek-acc,#b5541f)!important}/* (the app's own accent is set inline: the pair's ink instead) */
${P} .mus .orb{filter:saturate(.72) brightness(1.04);box-shadow:none}
${P} .mus .orb::before{content:'';position:absolute;inset:-3px;border:1.6px solid ${INK};border-radius:50%;filter:url(#mkwob);z-index:2}
${P} .mus .orb::after{background:var(--ek-paper,#f4f0e6);box-shadow:inset 0 0 0 1.3px ${INK}}
${P} .mus .tt{font:italic 400 1.25em/1.2 var(--ek-serif,serif)}${P} .mus .ta{font-weight:400;font-style:italic}
${P} .mus .ct .ib{color:${INK}}
${P} .mus .row .dot{background:hsla(var(--mh),60%,62%,.55);box-shadow:inset 0 0 0 1.3px ${INK}}
/* settings: the walls as little cards outlined in ink, the one on circled by an outline */
${P} .stg{background:var(--ek-paper,#f4f0e6)}${P} .stg .grp{background:none;box-shadow:none}
${P} .stg .walls div{border-radius:.3em;box-shadow:inset 0 0 0 1.2px rgba(31,29,26,.6)}
${P} .stg .walls div.on{box-shadow:inset 0 0 0 1.2px rgba(31,29,26,.6);outline:1.6px solid var(--ek-acc,#b5541f);outline-offset:3px}
/* notes: the lined page keeps its lines, the words the serif */
${P} .nts{background:var(--ek-paper,#f4f0e6)}${P} .nts textarea{font-family:var(--ek-serif,serif);font-weight:400;color:${INK}}
`; document.head.appendChild(css);

/* the bub chosen (keys, pad): circled by the pen, drawn again each time the choice moves */
let obs = null;
function watch() { const R = document.getElementById('smiphone'); if (!R || obs) return; let last = null;
  obs = new MutationObserver(() => { const f = R.querySelector('.bw.f'); if (f === last) return; last = f; for (const r of R.querySelectorAll('.bw>.ink-ring')) r.remove(); if (f) f.insertAdjacentHTML('beforeend', ringSvg()); });
  obs.observe(R, { subtree: true, attributes: true, attributeFilter: ['class'] }); }
new MutationObserver(() => { if (!obs) watch(); }).observe(document.body, { childList: true });
watch();
