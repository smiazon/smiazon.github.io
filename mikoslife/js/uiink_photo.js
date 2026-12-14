// ============================================================================
//  The cameras in ink (2026-12-14, the owner: "restyle the photo mode and camera viewfinder in ink too"). The look only, over
//  instantcam.js (the polaroid: its little window, its keys, the film count, the print) and items.js (the telescope's round view):
//  the window gets a wobbling pen line and four drawn corner marks, the keys the prompts' look (uiink_prompt.js), the count a small
//  boxed number in the serif, the print a paper polaroid taped on, a little crooked, its caption in the italic serif, the telescope a
//  drawn ring. Nothing here touches the picture itself: the print's canvas and the saved photo are drawn by instantcam.js as before.
// ============================================================================
const Q = 'html:root body', C = '#f7f4ec';
const css = document.createElement('style'); css.id = 'uiink-photo'; css.textContent = `
/* the window: the dark of the camera round it kept, a pen line just inside its edge, corner marks drawn in */
${Q} #icam .icam-win{box-shadow:0 0 0 200vmax #1a1815,inset 0 0 38px 10px rgba(0,0,0,.5),inset 0 0 90px 30px rgba(0,0,0,.2)}
${Q} #icam .icam-win::after{inset:6px;border-radius:17%/17%;border:1.4px solid rgba(247,244,236,.8);filter:url(#mkwob)}
${Q} #icam .icam-win::before{content:'';position:absolute;inset:-16px;pointer-events:none;filter:url(#mkwob);opacity:.85;
  background:linear-gradient(${C},${C}) 0 0/26px 1.6px no-repeat,linear-gradient(${C},${C}) 0 0/1.6px 26px no-repeat,
  linear-gradient(${C},${C}) 100% 0/26px 1.6px no-repeat,linear-gradient(${C},${C}) 100% 0/1.6px 26px no-repeat,
  linear-gradient(${C},${C}) 0 100%/26px 1.6px no-repeat,linear-gradient(${C},${C}) 0 100%/1.6px 26px no-repeat,
  linear-gradient(${C},${C}) 100% 100%/26px 1.6px no-repeat,linear-gradient(${C},${C}) 100% 100%/1.6px 26px no-repeat}
${Q} #icam .icam-hints{gap:18px;align-items:center}
${Q} #icam .icam-hint{position:relative}
/* the film left: a small number in a drawn box, the hand's serif; it still blinks red when the film is out */
${Q} #icam .icam-film{background:none;box-shadow:none;border:1.2px solid rgba(247,244,236,.8);border-radius:3px 5px 4px 4px;color:${C};font:italic 400 15px/1 var(--ek-serif,serif);padding:4px 8px 5px;filter:url(#mkwob);letter-spacing:0}
${Q} #icam .icam-film.out{color:#ff8a78;border-color:#ff8a78}
/* the print: a paper polaroid with a strip of tape, a pen line round its edge, the words in the italic serif */
${Q} .icprint{background:var(--ek-paper,#f6f3ea);border-radius:1px}
${Q} .icprint::before{content:'';position:absolute;left:50%;top:calc(var(--pw) * -.05);width:calc(var(--pw) * .36);height:calc(var(--pw) * .1);transform:translateX(-50%) rotate(-3deg);background:rgba(239,226,190,.8);box-shadow:inset 0 0 0 1px rgba(31,29,26,.1);z-index:2;pointer-events:none}
${Q} .icprint::after{content:'';position:absolute;inset:-2px;border:1px solid rgba(31,29,26,.4);border-radius:1px;filter:url(#mkwob);pointer-events:none}
${Q} .icprint .icp-img{box-shadow:inset 0 0 0 1px rgba(31,29,26,.35)}
${Q} .icprint .icp-cap{font:italic 400 calc(var(--pw) * .075)/1.1 var(--ek-serif,serif);color:#2a241c}
/* the telescope: its brass ring drawn as two ink circles, the cross hairs and the zoom in the hand */
${Q} #scopeview .ring{border:0!important;box-shadow:none!important}
${Q} #scopeview .ring::before,${Q} #scopeview .ring::after{content:'';position:absolute;inset:4px;border-radius:50%;border:1.6px solid rgba(247,244,236,.85);filter:url(#mkwob);pointer-events:none}
${Q} #scopeview .ring::after{inset:-3px;border-width:1px;opacity:.45}
${Q} #scopeview .ret i{background:rgba(247,244,236,.55)!important;filter:url(#mkwob)}
html:root:root body #scopeview .tip{position:absolute!important;bottom:calc(9vh + 16px)!important}/* (a shared rule made it relative, which lifted it off the screen) */
${Q} #scopeview .zoom{font:italic 400 15px/1 var(--ek-serif,serif)!important;letter-spacing:0!important;color:${C}!important}
`; document.head.appendChild(css);
