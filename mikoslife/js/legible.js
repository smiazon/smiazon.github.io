// ============================================================================
//  Legible words over the town (2026-12-13, the owner: "the text gets too dark when its background is dark"). The prompts and lines were
//  drawn as a difference with what is behind them (index.html, the white ink over the town), which sank to a dark grey over a dark room
//  or a mid-tone wall. Now they always wear the readable style: light words with a soft dark shadow on a small smoky chip, the key cap
//  light too. The bright looks keep their own paper slips (index.html: Nuit claire by day, Pixel, Total eclipse: a stronger rule).
//  Loaded by hud.js.
// ============================================================================
const SLIPS = '.mk-prompt,#prompt,#homeprompt,#rideprompt,#obprompt,#tvhint,#scent,#keycap,#dhint';
const css = document.createElement('style'); css.id = 'legible'; css.textContent = `
html:root body :is(${SLIPS}){mix-blend-mode:normal!important;color:#f7f4ec!important;background:rgba(24,19,28,.55)!important;-webkit-backdrop-filter:blur(6px) saturate(.9)!important;backdrop-filter:blur(6px) saturate(.9)!important;border:1px solid rgba(247,244,236,.22)!important;text-shadow:0 0 3px rgba(10,10,14,.75),0 1px 6px rgba(10,10,14,.45)!important}
html:root body :is(${SLIPS}) *{color:#f7f4ec!important;text-shadow:0 0 3px rgba(10,10,14,.75)!important}
html:root body :is(${SLIPS}) :is(b,kbd){color:#ffe2a8!important;background:rgba(247,244,236,.1)!important;border-color:rgba(247,244,236,.5)!important;box-shadow:none!important;text-shadow:none!important}
html:root body #tipline .m{text-shadow:0 0 2px rgba(10,10,14,.95),0 0 6px rgba(10,10,14,.75),0 1px 12px rgba(10,10,14,.55)!important}
html:root body #tipline :is(b,.k){color:#ffe2a8!important;text-shadow:0 0 2px rgba(10,10,14,.95),0 0 6px rgba(10,10,14,.7)!important}
`;
document.head.appendChild(css);
