// ============================================================================
//  A4 on the phone (2026-12-13, the owner: "the A4 browser as a mobile version too"). The computers' A4 (js/pc/a4.js) reflowed for a
//  phone held upright: its paper and ink, the address on top, back / forward / reload / home / out along the bottom, the new tab page a
//  painting from the game's own collection with the hour over it and the shortcuts as round paper bubs. Same rules as the desk's: one
//  page at a time in a real frame, never proxied; a site that won't be framed gets a card (open it in a real tab). Nothing kept.
// ============================================================================
import { addCSS, esc } from './phone.js';
import { A4, toUrl, refuses, host, SHORT, A4_ART as ALL_ART } from '../pc/a4.js';
import { has as hasMedia } from '../media.js';
const A4_ART = ALL_ART.filter(a => hasMedia(`assets/art/${a[0]}.jpg`));/* (the public copy keeps only the paintings it has) */
const PAPER = '#F3EEE4', SHEET = '#FBF8F1', INK = '#1F1C18', INK2 = '#5E584F', INK3 = '#978F82', HAIR = 'rgba(74,56,28,.13)', HAIR2 = 'rgba(74,56,28,.24)';
const SERIF = "'Crimson Text', 'EB Garamond', Georgia, serif", DISP = "'Cormorant Garamond', 'Crimson Text', Georgia, serif";
addCSS('sp-a4', `
#smiphone .a4m{background:${PAPER};color:${INK};font-family:${SERIF}}
#smiphone .a4m .top{position:absolute;top:0;left:0;right:0;padding:2.5em .8em .55em;border-bottom:1px solid ${HAIR};background:${PAPER};z-index:3}
#smiphone .a4m form{margin:0}#smiphone .a4m input{width:100%;height:2.1em;border-radius:1.05em;border:1px solid ${HAIR};background:${SHEET};padding:0 1em;outline:none;text-align:center;font:400 1em ${SERIF};color:${INK}}
#smiphone .a4m input:focus{text-align:left;border-color:${HAIR2}}#smiphone .a4m input::placeholder{color:${INK3}}
#smiphone .a4m .pg{position:absolute;top:5.15em;bottom:4.1em;left:0;right:0;overflow:hidden}
#smiphone .a4m iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}
#smiphone .a4m .bot{position:absolute;left:0;right:0;bottom:0;height:4.1em;padding-bottom:1.3em;display:flex;justify-content:space-around;align-items:center;border-top:1px solid ${HAIR};background:${PAPER}}
#smiphone .a4m .bot button{color:${INK2};width:2.6em;height:2.4em;border:0;background:none;display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:1.2em}
#smiphone .a4m .bot button:disabled{opacity:.3}#smiphone .a4m .bot svg{width:1.4em;height:1.4em;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#smiphone .a4m .nt{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding-top:2.6em}
#smiphone .a4m .ar{position:absolute;inset:0;background:${PAPER} center/cover;transition:opacity 1.2s}
#smiphone .a4m .scrim{position:absolute;inset:0;background:radial-gradient(ellipse 80% 34% at 50% 30%,rgba(243,238,228,.92),rgba(243,238,228,.7) 55%,rgba(243,238,228,0) 100%)}
#smiphone .a4m .ck{position:relative;font:300 4.2em/1 ${DISP}}
#smiphone .a4m .sc{position:relative;display:flex;flex-wrap:wrap;justify-content:center;gap:.9em 1.1em;margin-top:1.6em;padding:0 1em}
#smiphone .a4m .sc button{display:flex;flex-direction:column;align-items:center;gap:.3em;border:0;background:none;cursor:pointer;color:${INK};width:4.6em;font:400 .85em ${SERIF}}
#smiphone .a4m .sc i{font:italic 400 1.5em/1 ${DISP};width:2.1em;height:2.1em;border-radius:50%;border:1px solid ${HAIR2};background:rgba(251,248,241,.85);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 .1em .2em rgba(255,255,255,.9),0 .2em .5em rgba(31,28,24,.12)}
#smiphone .a4m .sc button.f i{border-color:${INK2}}
#smiphone .a4m .cap{position:absolute;left:.8em;bottom:.8em;max-width:75%;background:rgba(243,238,228,.9);border:1px solid ${HAIR};border-radius:.35em;padding:.35em .7em}
#smiphone .a4m .cap b{display:block;font:italic 400 1.05em/1.15 ${DISP};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#smiphone .a4m .cap span{font-size:.75em;color:${INK2}}
#smiphone .a4m .no{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1em;text-align:center;padding:1em}
#smiphone .a4m .no p{font:italic 400 1.35em/1.2 ${DISP};margin:0}#smiphone .a4m .no button{font:400 .95em ${SERIF};color:${INK};border:1px solid ${HAIR2};border-radius:1.1em;padding:.4em 1em;background:none;cursor:pointer}
`);
const I = { back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', fwd: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', reload: '<path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4.5V8h-3.5"/>', home: '<path d="M4.5 11 12 4.5l7.5 6.5"/><path d="M6.5 9.5V19h11V9.5"/>', out: '<path d="M13.5 5H19v5.5"/><path d="M19 5l-8 8"/><path d="M17 14v4.5H5.5V7H10"/>' };
const svg = k => `<svg viewBox="0 0 24 24">${I[k]}</svg>`;
export function app(P, el) {
  if (!A4.fonts) { A4.fonts = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;0,600;1,400&family=Cormorant+Garamond:ital,wght@0,300;0,400;1,400&display=swap'; document.head.appendChild(l); }
  el.classList.add('a4m'); el.innerHTML = `<div class="top"><form><input spellcheck="false" autocomplete="off" placeholder="Search or address"></form></div><div class="pg"><div class="nt"><div class="ar"></div><div class="scrim"></div><div class="ck"></div><div class="sc">${SHORT.map(([n], i) => `<button type="button" data-s="${i}"><i>${n[0]}</i><span>${esc(n)}</span></button>`).join('')}</div><div class="cap" hidden><b></b><span></span></div></div></div>
    <div class="bot">${['back', 'fwd', 'reload', 'home', 'out'].map(k => `<button type="button" data-a="${k}">${svg(k)}</button>`).join('')}</div>`;
  const $ = s => el.querySelector(s), inp = $('input'), pg = $('.pg'), nt = $('.nt'); let url = '', hist = [''], hi = 0, fr = null, timer = 0, sel = -1, art = -1, slide = 0;
  const btn = a => el.querySelector(`[data-a="${a}"]`);
  function sync() { btn('back').disabled = hi <= 0; btn('fwd').disabled = hi >= hist.length - 1; btn('reload').disabled = !url; btn('out').disabled = !url; }
  function drop() { clearTimeout(timer); if (fr) { fr.src = 'about:blank'; fr.remove(); fr = null; } const n = pg.querySelector('.no'); if (n) n.remove(); }
  function card() { const d = document.createElement('div'); d.className = 'no'; d.innerHTML = `<p>This site can't open here.</p><button type="button" data-a="out">Open in a new tab</button>`; pg.appendChild(d); }
  function load(u) { drop(); url = u; inp.value = u ? host(u) : ''; nt.hidden = !!u; sync();
    if (!u) { paintArt(); return; } if (refuses(u)) { card(); return; }
    const f = fr = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups'); f.referrerPolicy = 'no-referrer'; f.setAttribute('allow', ''); f.title = host(u);
    f.addEventListener('load', () => clearTimeout(timer)); timer = setTimeout(() => { if (fr === f) { drop(); card(); } }, 12000); f.src = u; pg.appendChild(f); }
  function nav(u) { if (u === url && u) return; hist.length = hi + 1; hist.push(u); hi = hist.length - 1; load(u); P.blip(); }
  function step(d) { const i = hi + d; if (i < 0 || i >= hist.length) return; hi = i; load(hist[i]); }
  function paintArt(next = false) { clearTimeout(slide); if (!A4_ART.length) return; if (art < 0 || next) art = (art + 1 + Math.floor(Math.random() * (A4_ART.length - 1))) % A4_ART.length; const a = A4_ART[art], im = new Image();
    im.onload = () => { if (url || !el.isConnected) return; $('.ar').style.backgroundImage = `url("${im.src}")`; const c = $('.cap'); c.hidden = false; c.querySelector('b').textContent = a[1]; c.querySelector('span').textContent = `${a[2]}, ${a[3]}`; }; im.src = `assets/art/${a[0]}.jpg`;
    slide = setTimeout(() => { if (!url && el.isConnected) paintArt(true); }, 24000); }
  el.addEventListener('submit', e => { e.preventDefault(); const u = toUrl(inp.value); if (!u) return; inp.blur(); nav(u); });
  el.addEventListener('click', e => { const s = e.target.closest('[data-s]'), b = e.target.closest('[data-a]'); if (s) { nav(SHORT[+s.dataset.s][1]); return; } if (!b) return; const a = b.dataset.a;
    if (a === 'back') step(-1); else if (a === 'fwd') step(1); else if (a === 'reload') { if (url) load(url); } else if (a === 'home') nav(''); else if (a === 'out' && url) window.open(url, '_blank', 'noopener,noreferrer'); });
  inp.addEventListener('focus', () => inp.select()); inp.addEventListener('blur', () => { inp.value = url ? host(url) : ''; });
  load('');
  const mark = () => el.querySelectorAll('.sc button').forEach((b, i) => b.classList.toggle('f', i === sel));
  return {
    tick() { const ck = $('.ck'), s = P.clock(); if (ck && ck.textContent !== s) ck.textContent = s; },
    key(e) { const k = e.code; if (url) { if (k === 'Enter' || k === 'Slash') { inp.focus(); return true; } if (k === 'ArrowLeft') { step(-1); return true; } if (k === 'ArrowRight') { step(1); return true; } return false; }
      if (k === 'ArrowRight' || k === 'ArrowLeft') { sel = (sel + (k === 'ArrowRight' ? 1 : SHORT.length - 1) + (sel < 0 ? 1 : 0)) % SHORT.length; mark(); return true; }
      if (k === 'ArrowDown' || k === 'ArrowUp') { paintArt(true); return true; } if (k === 'Enter' && sel >= 0) { nav(SHORT[sel][1]); return true; }
      if (k === 'Slash' || k === 'Enter') { inp.focus(); return true; } if (/^Key[A-Z]$/.test(k) && !e.metaKey && !e.ctrlKey) { inp.focus(); return false; }/* (the letter goes on into the field) */ return false; },
    back() { if (url) { if (hi > 0) step(-1); else nav(''); return true; } return false; },
    close() { drop(); clearTimeout(slide); } };
}
