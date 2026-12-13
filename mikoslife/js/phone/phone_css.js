// ============================================================================
//  The smiphone's look (2026-12-13, the owner): light, flat, thin type, layers of frosted glass; the bubs liquid glass. Sizes in em of
//  the phone's own font size (phone.js sets it from the phone's width), so it scales as one piece.
// ============================================================================
export const CSS = `
#smiphone{position:fixed;right:calc(var(--sa-r,0px) + 2.2vw);bottom:calc(var(--sa-b,0px) + 2vh);z-index:47;width:var(--pw);height:var(--ph);font:400 var(--pf)/1.3 Inter,'Helvetica Neue',Arial,sans-serif;color:#fff;-webkit-font-smoothing:antialiased;perspective:1600px;user-select:none;-webkit-user-select:none;touch-action:none;letter-spacing:0}
#smiphone.touch{right:calc(50vw - var(--pw) / 2);bottom:calc(50vh - var(--ph) / 2)}
#smiphone *{box-sizing:border-box}
#smiphone button{font:inherit;color:inherit}
#smiphone .sp-body{position:absolute;inset:0;border-radius:16.5%/8%;background:linear-gradient(125deg,#eceef1,#a3a8b1 14%,#f7f8f9 34%,#b3b8c0 55%,#eef0f2 78%,#8c919b);
  box-shadow:0 2.4em 4em -1em rgba(0,0,0,.6),0 .8em 1.6em rgba(0,0,0,.28),inset 0 0 0 1px rgba(255,255,255,.55),inset 0 0 .1em .12em rgba(0,0,0,.28);
  transform-origin:50% 100%;transform:translate3d(0,112%,0) rotateX(26deg) rotateZ(-7deg);opacity:0;transition:transform .55s cubic-bezier(.18,.9,.24,1.06),opacity .2s}
#smiphone.in .sp-body{transform:none;opacity:1}
#smiphone.flat .sp-body{transition:none}
#smiphone .sp-key{position:absolute;width:.32em;border-radius:.2em;background:linear-gradient(90deg,#8e939c,#dfe2e6 60%,#9ca1aa)}
#smiphone .k1{right:-.22em;top:21%;height:11%;cursor:pointer}#smiphone .k2{left:-.22em;top:18%;height:7%}#smiphone .k3{left:-.22em;top:27%;height:7%}
#smiphone .sp-glass{position:absolute;inset:.32em;border-radius:14.5%/7.1%;background:#050607;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
#smiphone .sp-scr{position:absolute;inset:.78em;border-radius:12.4%/6%;overflow:hidden;background:#000;isolation:isolate;transform:translateZ(0)}
#smiphone .sp-wall{position:absolute;inset:-2%;background-size:cover;transition:filter .5s,transform .5s}
#smiphone .sp-scr.app .sp-wall{filter:blur(6px) brightness(.9);transform:scale(1.06)}
#smiphone .sp-cam{position:absolute;top:.75em;left:50%;width:.72em;height:.72em;margin-left:-.36em;border-radius:50%;background:radial-gradient(circle at 35% 35%,#2a3550,#05060a 60%);z-index:60;pointer-events:none}
/* the status bar */
#smiphone .sp-bar{position:absolute;top:0;left:0;right:0;height:2.5em;display:flex;align-items:center;justify-content:space-between;padding:0 1.7em 0 1.8em;font-size:.8em;font-weight:500;z-index:50;pointer-events:none;color:#fff;transition:color .3s}
#smiphone .sp-scr.lt .sp-bar{color:#111}
#smiphone .sp-bar .dots{display:flex;gap:.22em;align-items:center}#smiphone .sp-bar .dots i{width:.42em;height:.42em;border-radius:50%;background:currentColor}#smiphone .sp-bar .dots i.o{background:none;box-shadow:inset 0 0 0 1px currentColor}
#smiphone .sp-bar .bat{width:1.9em;height:.85em;border-radius:.22em;box-shadow:inset 0 0 0 1px currentColor;padding:.14em;position:relative}#smiphone .sp-bar .bat::after{content:'';position:absolute;right:-.2em;top:.27em;width:.12em;height:.3em;border-radius:0 .1em .1em 0;background:currentColor}
#smiphone .sp-bar .bat i{display:block;height:100%;width:72%;border-radius:.1em;background:currentColor}
#smiphone .sp-bar .tm{font-weight:600;opacity:1;transition:opacity .3s;font-variant-numeric:tabular-nums}#smiphone .sp-bar .rt{display:flex;align-items:center;gap:.5em}#smiphone .sp-scr.locked .sp-bar .tm{opacity:0}
/* the lock screen */
#smiphone .sp-lock{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;padding-top:4.4em;transition:transform .42s cubic-bezier(.2,.8,.2,1),opacity .42s;background:linear-gradient(rgba(0,0,0,.18),rgba(0,0,0,0) 45%,rgba(0,0,0,.25));cursor:grab}
#smiphone .sp-lock.gone{transform:translateY(-100%);opacity:0;pointer-events:none}
#smiphone .sp-lock .ltm{font-weight:300;font-size:5em;letter-spacing:-.03em;line-height:1;text-shadow:0 .02em .1em rgba(0,0,0,.18)}
#smiphone .sp-lock .ldt{font-size:1.05em;font-weight:300;margin-top:.5em;opacity:.92}
#smiphone .sp-lock .lu{position:absolute;bottom:2.4em;display:flex;flex-direction:column;align-items:center;gap:.1em;font-size:.82em;font-weight:300;opacity:.85;animation:sp-bob 2.4s ease-in-out infinite}
#smiphone .sp-lock .lu svg{width:1.6em;height:1.6em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@keyframes sp-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-.4em)}}
#smiphone .lmed{margin-top:2em;width:84%;border-radius:1.4em;padding:.9em 1.1em;display:flex;align-items:center;gap:.8em;background:rgba(255,255,255,.18);backdrop-filter:blur(18px) saturate(1.6);-webkit-backdrop-filter:blur(18px) saturate(1.6);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.4)}
#smiphone .lmed b{flex:1;min-width:0;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#smiphone .lmed small{display:block;font-weight:300;opacity:.8;font-size:.85em}
#smiphone .ib{width:2.4em;height:2.4em;border-radius:50%;border:0;padding:0;background:none;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
#smiphone .ib svg{width:1.4em;height:1.4em;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
/* home */
#smiphone .sp-home{position:absolute;left:0;right:0;top:2.8em;bottom:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .35s,filter .45s}
#smiphone .sp-scr.app .sp-home{transform:scale(.88);opacity:0;filter:blur(4px);pointer-events:none}
#smiphone .sp-scr.locked .sp-home{transform:scale(1.08);opacity:0}
#smiphone .sp-dock{position:absolute;left:.7em;right:.7em;bottom:1.5em;height:6em;border-radius:3em;background:rgba(255,255,255,.17);backdrop-filter:blur(20px) saturate(1.7);-webkit-backdrop-filter:blur(20px) saturate(1.7);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.45),inset 0 1px 0 rgba(255,255,255,.5)}
#smiphone .sp-bubs{position:absolute;inset:0;touch-action:none}
#smiphone .bw{position:absolute;left:0;top:0;will-change:transform}
#smiphone .bl{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:.3em;font-size:.74em;font-weight:400;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.4);pointer-events:none}
#smiphone .bw.dock .bl{display:none}
#smiphone .bub{position:relative;display:block;width:var(--s);height:var(--s);border-radius:50%;border:0;padding:0;margin:0;cursor:pointer;outline:none;color:#fff;overflow:hidden;
  background:radial-gradient(110% 110% at 50% 112%,hsla(var(--h),95%,70%,.5),hsla(var(--h),95%,62%,0) 58%),radial-gradient(circle,rgba(255,255,255,0) 60%,rgba(255,255,255,.14) 76%,rgba(255,255,255,.34) 100%),hsla(var(--h),70%,60%,.1);
  backdrop-filter:url(#sp-lens) blur(.6px) saturate(1.9) brightness(1.08);-webkit-backdrop-filter:blur(3px) saturate(1.9);
  box-shadow:inset 0 0 0 .6px rgba(255,255,255,.7),inset 0 .08em .08em rgba(255,255,255,.8),inset 0 -.3em .7em hsla(var(--h),90%,82%,.38),0 .55em 1.2em -.25em rgba(8,16,40,.42)}
#smiphone .bub::before{content:'';position:absolute;left:15%;top:8%;width:48%;height:30%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.9),rgba(255,255,255,0));transform:rotate(-26deg);pointer-events:none;z-index:2}
#smiphone .bub::after{content:'';position:absolute;right:17%;bottom:11%;width:24%;height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.5),rgba(255,255,255,0));transform:rotate(-32deg);pointer-events:none;z-index:2}
#smiphone .bub svg{position:absolute;left:50%;top:50%;width:54%;height:54%;transform:translate(-50%,-50%);fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 .06em .12em hsla(var(--h),80%,25%,.5));z-index:1}
#smiphone .bub .art{position:absolute;inset:7%;border-radius:50%;overflow:hidden;z-index:0;opacity:.92}#smiphone .bub .art canvas,#smiphone .bub .art img{width:100%;height:100%;object-fit:cover;display:block}
#smiphone .bw.f .bub{box-shadow:inset 0 0 0 .6px rgba(255,255,255,.7),inset 0 .08em .08em rgba(255,255,255,.8),inset 0 -.3em .7em hsla(var(--h),90%,82%,.38),0 0 0 .2em rgba(255,255,255,.8),0 .55em 1.4em -.2em rgba(8,16,40,.5)}
#smiphone .bw.pop .bub{animation:sp-pop .36s cubic-bezier(.3,.6,.4,1) forwards}
#smiphone .bw.pop .bl{opacity:0;transition:opacity .15s}
@keyframes sp-pop{0%{transform:scale(1)}30%{transform:scale(1.2,.8)}55%{transform:scale(.88,1.14)}100%{transform:scale(1.7);opacity:0}}
#smiphone .bw.back .bub{animation:sp-back .45s cubic-bezier(.3,1.5,.5,1)}
@keyframes sp-back{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.1,.92);opacity:1}100%{transform:scale(1)}}
/* the home bar */
#smiphone .sp-ind{position:absolute;bottom:.42em;left:33%;width:34%;height:1.1em;z-index:55;cursor:pointer;display:flex;align-items:center}
#smiphone .sp-ind::after{content:'';display:block;width:100%;height:.3em;border-radius:1em;background:rgba(255,255,255,.8);transition:background .3s}
#smiphone .sp-scr.lt .sp-ind::after{background:rgba(0,0,0,.75)}
/* an app: grows from its bub */
#smiphone .sp-app{position:absolute;inset:0;z-index:20;visibility:hidden;clip-path:circle(0px at 50% 50%);color:#111;background:#f6f6f8;overflow:hidden}
#smiphone .sp-app.on{visibility:visible}
#smiphone .sp-app.anim{transition:clip-path .44s cubic-bezier(.3,.75,.25,1)}
#smiphone .sp-app.dk{background:#0b0b0e;color:#f2f2f4}
#smiphone .sp-app.clear{background:rgba(20,22,30,.28);backdrop-filter:blur(22px) saturate(1.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);color:#fff}
/* the apps' shared pieces */
#smiphone .nav{position:absolute;top:0;left:0;right:0;height:4.6em;padding-top:2.4em;display:flex;align-items:center;justify-content:center;z-index:5;background:rgba(248,248,250,.82);backdrop-filter:blur(20px) saturate(1.8);-webkit-backdrop-filter:blur(20px) saturate(1.8);box-shadow:0 .5px 0 rgba(0,0,0,.16)}
#smiphone .dk .nav{background:rgba(14,14,18,.8);box-shadow:0 .5px 0 rgba(255,255,255,.12)}#smiphone .clear .nav{background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
#smiphone .nav h1{font-size:1.05em;font-weight:500;margin:0;max-width:62%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#smiphone .nav .l,#smiphone .nav .r{position:absolute;bottom:.3em;height:2em;min-width:2em;display:flex;align-items:center;border:0;background:none;padding:0 .7em;color:var(--acc,#0a7aff);cursor:pointer;font-size:.95em;font-weight:400}
#smiphone .nav .l{left:.2em}#smiphone .nav .r{right:.2em}#smiphone .nav .l svg,#smiphone .nav .r svg{width:1.4em;height:1.4em;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#smiphone .nav [hidden]{display:none}
#smiphone .body{position:absolute;top:4.6em;left:0;right:0;bottom:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-y}
#smiphone .body::-webkit-scrollbar{display:none}
#smiphone .row{display:flex;align-items:center;gap:.8em;min-height:3.3em;padding:.4em 1.1em;position:relative;cursor:pointer}
#smiphone .row::after{content:'';position:absolute;left:1.1em;right:0;bottom:0;height:.5px;background:rgba(0,0,0,.16)}#smiphone .dk .row::after{background:rgba(255,255,255,.12)}
#smiphone .row:active,#smiphone .row.f{background:rgba(0,0,0,.05)}#smiphone .dk .row:active,#smiphone .dk .row.f{background:rgba(255,255,255,.07)}
#smiphone .row .tx{flex:1;min-width:0}#smiphone .row .tx b{display:block;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#smiphone .row .tx small{display:block;font-size:.82em;opacity:.55;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#smiphone .sec{font-size:.74em;letter-spacing:.06em;text-transform:uppercase;opacity:.5;padding:1.6em 1.5em .5em}
#smiphone .empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:300;font-size:1.1em;opacity:.5}
#smiphone .sw{width:2.9em;height:1.75em;border-radius:1em;background:rgba(0,0,0,.12);position:relative;transition:background .2s;flex:none}#smiphone .sw::after{content:'';position:absolute;left:.12em;top:.12em;width:1.5em;height:1.5em;border-radius:50%;background:#fff;box-shadow:0 .1em .3em rgba(0,0,0,.25);transition:transform .2s}
#smiphone .sw.on{background:#4cd964}#smiphone .sw.on::after{transform:translateX(1.15em)}
#smiphone .seg{display:flex;border-radius:.5em;box-shadow:inset 0 0 0 1px var(--acc,#0a7aff);overflow:hidden}#smiphone .seg button{flex:1;border:0;background:none;padding:.38em .2em;font-size:.82em;color:var(--acc,#0a7aff);cursor:pointer}
#smiphone .seg button+button{box-shadow:inset 1px 0 0 var(--acc,#0a7aff)}#smiphone .seg button.on{background:var(--acc,#0a7aff);color:#fff}
#smiphone .scrub{position:relative;height:1.6em;cursor:pointer;touch-action:none}#smiphone .scrub::before{content:'';position:absolute;left:0;right:0;top:50%;height:.18em;margin-top:-.09em;border-radius:1em;background:rgba(127,127,127,.3)}
#smiphone .scrub i{position:absolute;left:0;top:50%;height:.18em;margin-top:-.09em;border-radius:1em;background:currentColor}#smiphone .scrub b{position:absolute;top:50%;width:.9em;height:.9em;margin:-.45em 0 0 -.45em;border-radius:50%;background:currentColor}
#smiphone input,#smiphone textarea{font:inherit;color:inherit;user-select:text;-webkit-user-select:text}
#smiphone .pill{display:inline-flex;align-items:center;gap:.4em;border:0;border-radius:2em;padding:.5em 1em;cursor:pointer;background:rgba(255,255,255,.16);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.35)}
`;
