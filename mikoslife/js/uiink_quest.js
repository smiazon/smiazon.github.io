// ============================================================================
//  The quest talk in ink (2026-12-14, the owner: "restyle the talking quest panels"). The look only, over quests.js and questplay.js
//  (stronger selectors, their timing, text, keys and touch untouched): the animal's hook, the talk box line by line, the choices, the
//  ending card, the gift, the activity prompts. By day a paper slip with the pen's wobbling edge, at night white ink on a soft wash
//  (the tracker's switch); the ending card and the gift are always a paper card in an ink frame.
// ============================================================================
const Q = 'html:root body', DAY = 'html:root:is(.skday,[data-skin=pixel],[data-skin=eclipse]) body', INK = '#2a241c';
const EDGE = 'background:var(--mkhA) 0 0/100% 10px no-repeat,var(--mkhB) 0 100%/100% 10px no-repeat,var(--mkvA) 0 0/10px 100% no-repeat,var(--mkvB) 100% 0/10px 100% no-repeat';
const WASH = 'radial-gradient(closest-side,rgba(10,10,14,.7),rgba(10,10,14,.5) 66%,transparent)';
const SHADE = 'text-shadow:0 0 3px rgba(10,10,14,.8),0 1px 8px rgba(10,10,14,.5)';
const css = document.createElement('style'); css.id = 'uiink-quest'; css.textContent = `
/* the hook over the animal: its name with its colour dot, the line in the hand, the key a small mark */
${Q} #qcall{font-family:var(--ek-serif,serif);color:#f7f4ec}
${Q} #qcall .b{border:0;border-radius:2px;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;${SHADE};isolation:isolate}
${Q} #qcall .b::before{content:'';position:absolute;inset:-12px -20px;background:${WASH};z-index:-1;pointer-events:none}
${Q} #qcall .n{font:italic 400 14px/1.1 var(--ek-serif,serif);letter-spacing:0;text-transform:none;opacity:.95}
${Q} #qcall .n i{width:8px;height:8px;filter:url(#mkwob)}
${Q} #qcall .t{font:400 16px/1.32 var(--ek-serif,serif);font-style:normal;filter:url(#mkink)}
${Q} #qcall .k{font:italic 400 13px/1 var(--ek-serif,serif);letter-spacing:0;opacity:.85}
${Q} #qcall .k b{min-width:0;padding:0 1px 2px;margin-right:7px;border:0;border-radius:0;border-bottom:1.3px solid currentColor;font:500 11px/1 var(--ek-sans,sans-serif);filter:url(#mkwob)}
${Q} #qcall .ar{display:none}
${DAY} #qcall{color:${INK}}
${DAY} #qcall .b{background:var(--ek-sheet,#efebe2);text-shadow:none;box-shadow:var(--ek-slip,0 6px 18px rgba(0,0,0,.22));transform:rotate(-.6deg)}
${DAY} #qcall .b::before{inset:-5px;${EDGE};opacity:.75;z-index:1}
/* the talk: one slip, the speaker in the italic hand with a dot of their colour, the words in the serif */
${Q} #qtalk{font-family:var(--ek-serif,serif);color:#f7f4ec}
${Q} #qtalk .p{position:relative;isolation:isolate;border:0;border-radius:2px;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;padding:16px 26px 20px;${SHADE}}
${Q} #qtalk .p::before{content:'';position:absolute;inset:-18px -40px;background:${WASH};z-index:-1;pointer-events:none}
${Q} #qtalk .w{display:flex;align-items:center;gap:8px;font:italic 400 16px/1.1 var(--ek-serif,serif);letter-spacing:0;text-transform:none;color:inherit;margin-bottom:7px}
${Q} #qtalk .w:not(:empty)::before{content:'';width:9px;height:9px;border-radius:50%;background:var(--qc,#ffb547);box-shadow:0 0 0 1.2px currentColor;filter:url(#mkwob);flex:none}
${Q} #qtalk.miko .w{justify-content:flex-end;color:inherit}${Q} #qtalk.miko .w::before{order:2}
${Q} #qtalk .s{font:400 20px/1.42 var(--ek-serif,serif);filter:url(#mkink)}
${Q} #qtalk.pass .s{font-style:italic}
${Q} #qtalk .nx{right:20px;bottom:8px;font:500 10px/1 var(--ek-sans,sans-serif);letter-spacing:.1em;padding-bottom:2px;border-bottom:1.2px solid currentColor;filter:url(#mkwob)}${Q} #qtalk.ready .nx{opacity:.55}
/* the choices: plain words, the chosen one gets a pen line drawn under it */
${Q} #qtalk .c{gap:4px;margin-top:12px}
${Q} #qtalk .c button{position:relative;padding:6px 4px 8px 2px;border-radius:0;background:none;font:400 18px/1.3 var(--ek-serif,serif);color:inherit;opacity:.72;width:max-content;max-width:100%;transition:opacity .2s,transform .2s}
${Q} #qtalk .c button b{font:500 10px/1 var(--ek-sans,sans-serif);opacity:.55;margin-right:10px;vertical-align:2px}
${Q} #qtalk .c button.sel{background:none;opacity:1;transform:translateX(4px)}
${Q} #qtalk .c button::after{content:'';position:absolute;left:20px;right:-4px;bottom:2px;height:10px;background:var(--mkhA) 0 50%/100% 10px no-repeat;clip-path:inset(0 100% 0 0);transition:clip-path .35s cubic-bezier(.3,.55,.25,1)}
${Q} #qtalk .c button.sel::after{clip-path:inset(0 0 0 0)}
${Q} #qtalk .c button.sel{text-decoration:none}
${Q} #qtalk:not(.miko) .c button.sel b{opacity:1;color:var(--qc,#ffb547)}
${Q} #qtalk .c button:not(.sel){opacity:.85}${DAY} #qtalk .c button:not(.sel){opacity:.72}
${DAY} #qtalk{color:${INK}}
${DAY} #qtalk .p{background:var(--ek-sheet,#efebe2);text-shadow:none;box-shadow:var(--ek-slip,0 6px 18px rgba(0,0,0,.22))}
${DAY} #qtalk .p::before{inset:-5px;${EDGE};opacity:.75;z-index:1}
/* at night the pen strokes (drawn dark) go white */
${Q} #qtalk .c button::after{filter:invert(1) drop-shadow(0 0 2px rgba(10,10,14,.7))}
${DAY} #qtalk .c button::after{filter:none}
/* the ending: a paper card in an ink frame, the kind small, the name in the hand, the rule drawn in the quest's colour */
${Q} #qcard .in{position:relative;padding:26px 46px 24px;background:var(--ek-sheet,#efebe2);color:${INK};text-shadow:none;box-shadow:0 2px 3px rgba(31,29,26,.18),0 22px 60px rgba(10,8,6,.4);transform:translateY(8px) rotate(-1deg);border-radius:2px}
${Q} #qcard.on .in{transform:rotate(-1deg)}
${Q} #qcard .in::before{content:'';position:absolute;inset:-6px;${EDGE};opacity:.85;pointer-events:none}
${Q} #qcard .in::after{content:'';position:absolute;inset:7px;border:1.2px solid rgba(42,36,28,.55);border-radius:2px;filter:url(#mkwob);pointer-events:none}
${Q} #qcard .k{font:500 13px/1 var(--ek-sans,sans-serif);letter-spacing:.06em;text-transform:none;opacity:.75}
${Q} #qcard .m{font:italic 300 44px/1.1 var(--ek-serif,serif);filter:url(#mkink)}
${Q} #qcard .l{height:1.6px;border-radius:1px;filter:url(#mkwob)}
/* the gift slip: drawn round too */
${Q} #qgift{background:var(--ek-sheet,#efebe2);color:${INK};border-radius:2px}
${Q} #qgift::after{content:'';position:absolute;inset:-5px;${EDGE};opacity:.75;pointer-events:none}
${Q} #qgift .k{font:500 10px/1 var(--ek-sans,sans-serif)}${Q} #qgift .m{font:italic 400 26px/1.15 var(--ek-serif,serif)}
/* the activity bits: the key over a thing, the meter, the frame's word */
${Q} #qprompt,${Q} .qframe .k{background:var(--ek-sheet,#efebe2);color:${INK};font:italic 400 14px/1 var(--ek-serif,serif);letter-spacing:0;text-transform:none;border-radius:2px;padding:7px 12px 8px 10px;box-shadow:var(--ek-slip,0 3px 10px rgba(0,0,0,.25))}
${Q} #qprompt::after,${Q} .qframe .k::after{content:'';position:absolute;inset:-5px;${EDGE};opacity:.7;pointer-events:none}
${Q} #qprompt b,${Q} .qframe .k b,${Q} .qmeter b{min-width:0;padding:0 1px 2px;margin-right:8px;border:0;border-radius:0;border-bottom:1.3px solid currentColor;font:500 11px/1 var(--ek-sans,sans-serif);font-style:normal;filter:url(#mkwob)}
${Q} .qmeter{color:${INK};font:italic 400 14px/1.1 var(--ek-serif,serif);letter-spacing:0;text-transform:none}
${Q} .qmeter .pad{position:relative;background:var(--ek-sheet,#efebe2);border-radius:2px;box-shadow:var(--ek-slip,0 6px 18px rgba(0,0,0,.25))}
${Q} .qmeter .pad::after{content:'';position:absolute;inset:-5px;${EDGE};opacity:.75;pointer-events:none}
${Q} .qmeter .ring .dot{box-shadow:0 0 0 1.6px ${INK};filter:url(#mkwob)}${Q} .qmeter .ring .cl{border-width:1.8px;border-color:${INK};filter:url(#mkwob)}
${Q} .qmeter .bar{background:none;border:1.5px solid ${INK};border-radius:2px;filter:url(#mkwob)}
${Q} .qmeter .bar .m{width:2.5px;background:${INK}}
${Q} .qframe i{border-width:2px;filter:url(#mkwob)}
`; document.head.appendChild(css);
