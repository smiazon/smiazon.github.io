// ============================================================================
//  Music (2026-12-13, the owner: smiphone). The game's own songs, nothing new: the radio's stations (radio.js) and what the stages and
//  the credits play (events.js STAGE_SOUND, festival.js, menu.js), each only when this copy has the file (media.js). Played through the
//  game's music bus (audio.js AU.mus: the Music level, the dips, silent when the sound is off); the radio steps aside while it plays.
//  It keeps playing when the phone is put away (the lock screen shows it); the player is the only thing kept.
// ============================================================================
import { addCSS, esc } from './phone.js';
import { has as hasMedia } from '../media.js';
import { AU } from '../audio.js';
import { setRadioDuck } from '../radio.js';
const EXT = ['mp3', 'ogg', 'm4a', 'wav'], st = n => { const e = EXT.find(x => hasMedia(`audio/station${n}.${x}`)); return e ? `audio/station${n}.${e}` : ''; };
const LIB = [[st(1), 'Introspection', 'Luiz Bonfá', 28], [st(2), "Mark's radio show", 'Old Montréal', 205], [st(3), 'Station 3', 'Cité du Havre', 48],
  ['audio/dj/monaco.mp3', 'Monaco', 'DJ set', 300], ['audio/diy/barfly.m4a', 'Barfly', 'The yard', 18], ['audio/mayer/rise.mp3', 'Rise', 'Place Amable', 160],
  ['audio/krule/ica.mp3', 'Ica', 'The small stage', 230], ['audio/beatles/rooftop.mp3', 'Rooftop', 'Up on the roof', 90], ['audio/monkeys/lofi.mp3', 'Lofi', 'The monkeys', 120],
  ['audio/circus/circus.mp3', 'Circus', 'Under the tent', 350], ['audio/festival/concert.mp3', 'Concert', 'The festival', 270], ['audio/outro/credits.mp3', 'Credits', 'The end', 250]]
  .filter(t => t[0] && hasMedia(t[0])).map(([src, name, by, hue]) => ({ src, name, by, hue }));
// ---- the player (module-wide: it outlives the app's page)
const PL = { a: null, src: null, g: null, i: 0, shuf: false, rep: false };
function ensure() { if (PL.a) return PL.a; const a = PL.a = new Audio(); a.preload = 'auto';
  a.addEventListener('ended', () => { if (PL.rep) { a.currentTime = 0; a.play().catch(() => { }); } else load(next(1), true); });
  a.addEventListener('play', duck); a.addEventListener('pause', duck);
  const c = AU.ctx; if (c && (AU.mus || AU.master)) { try { PL.src = c.createMediaElementSource(a); PL.g = c.createGain(); PL.g.gain.value = 0.9; PL.src.connect(PL.g); PL.g.connect(AU.mus || AU.master); } catch (e) { PL.src = null; } }
  return a; }
function vol() { const a = PL.a; if (!a) return; if (PL.src) a.volume = 1; else { const m = window.__mikoMix; a.volume = Math.max(0, Math.min(1, (m && m.mixRadio !== undefined ? m.mixRadio : 1) * 0.9)); a.muted = !AU.on; } }
function duck() { try { setRadioDuck(PL.a && !PL.a.paused ? 0 : 1); } catch (e) { } }
const next = d => PL.shuf && LIB.length > 1 ? (PL.i + 1 + Math.floor(Math.random() * (LIB.length - 1))) % LIB.length : (PL.i + d + LIB.length) % LIB.length;
function load(i, play) { if (!LIB.length) return; PL.i = (i + LIB.length) % LIB.length; const a = ensure(); a.src = LIB[PL.i].src; vol(); if (play) a.play().catch(() => { }); }
function toggle() { const a = ensure(); if (!a.src) return load(PL.i, true); vol(); if (a.paused) a.play().catch(() => { }); else a.pause(); }
window.__mikoPhoneMedia = { title: () => PL.a && PL.a.src && !PL.a.paused ? LIB[PL.i].name : '', sub: () => LIB[PL.i] ? LIB[PL.i].by : '', playing: () => !!(PL.a && !PL.a.paused), toggle };
addCSS('sp-music', `
#smiphone .mus{--acc:#ff2d55}
#smiphone .mus .np{text-align:center;padding:1.4em 1.4em 1em}
#smiphone .mus .orb{width:12em;height:12em;margin:0 auto;border-radius:50%;position:relative;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.9) 0,rgba(255,255,255,0) 22%),radial-gradient(circle at 70% 75%,hsla(var(--mh),95%,70%,.95),hsla(var(--mh),95%,60%,0) 60%),conic-gradient(from 0deg,hsl(var(--mh),80%,62%),hsl(calc(var(--mh) + 60),80%,66%),hsl(calc(var(--mh) + 140),75%,60%),hsl(var(--mh),80%,62%));box-shadow:inset 0 0 0 1px rgba(255,255,255,.6),inset -.8em -1em 2em rgba(0,0,0,.18),0 1em 2.4em hsla(var(--mh),60%,35%,.35);animation:sp-spin 14s linear infinite;animation-play-state:paused}
#smiphone .mus.pl .orb{animation-play-state:running}@keyframes sp-spin{to{transform:rotate(360deg)}}
#smiphone .mus .orb::after{content:'';position:absolute;left:50%;top:50%;width:1.2em;height:1.2em;margin:-.6em;border-radius:50%;background:#f6f6f8;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
#smiphone .mus .tt{font-size:1.15em;font-weight:500;margin-top:1.1em}#smiphone .mus .ta{opacity:.55;font-weight:300}
#smiphone .mus .scrub{margin:1em 0 0;color:var(--acc)}#smiphone .mus .tm{display:flex;justify-content:space-between;font-size:.72em;opacity:.5;font-variant-numeric:tabular-nums}
#smiphone .mus .ct{display:flex;align-items:center;justify-content:center;gap:1.4em;margin-top:.5em}
#smiphone .mus .ct .ib{color:#111}#smiphone .mus .ct .pp{width:3.4em;height:3.4em}#smiphone .mus .ct .pp svg{width:2em;height:2em}
#smiphone .mus .ct .sm{opacity:.35}#smiphone .mus .ct .sm.on{opacity:1;color:var(--acc)}#smiphone .mus .ct .sm svg{width:1.2em;height:1.2em;stroke-width:3}
#smiphone .mus .row .dot{width:2.4em;height:2.4em;border-radius:50%;flex:none;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.85) 0,rgba(255,255,255,0) 30%),hsl(var(--mh),75%,62%)}
#smiphone .mus .row.on b{color:var(--acc)}
`);
const mmss = s => { s = Math.max(0, s | 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export function app(P, el) {
  const f = P.frame(el, 'Music', { acc: '#ff2d55' }); el.classList.add('mus'); let sel = PL.i;
  if (!LIB.length) { f.body.innerHTML = '<div class="empty">No songs</div>'; return { close() { } }; }
  f.body.innerHTML = `<div class="np"><div class="orb"></div><div class="tt"></div><div class="ta"></div><div class="scrub"><i></i><b></b></div><div class="tm"><span class="a">0:00</span><span class="b">0:00</span></div>
    <div class="ct"><button class="ib sm sf" type="button">${P.glyph('shuffle')}</button><button class="ib pv" type="button">${P.glyph('prev')}</button><button class="ib pp" type="button"></button><button class="ib nx" type="button">${P.glyph('next')}</button><button class="ib sm rp" type="button">${P.glyph('repeat')}</button></div></div>
    <div class="ls">${LIB.map((t, i) => `<div class="row" data-i="${i}" style="--mh:${t.hue}"><span class="dot"></span><div class="tx"><b>${esc(t.name)}</b><small>${esc(t.by)}</small></div></div>`).join('')}</div>`;
  const $ = s => f.body.querySelector(s), rows = [...f.body.querySelectorAll('.row')], sc = $('.scrub');
  $('.pp').addEventListener('click', () => { toggle(); paint(); }); $('.pv').addEventListener('click', () => { load(PL.a && PL.a.currentTime > 3 ? PL.i : next(-1), true); paint(); }); $('.nx').addEventListener('click', () => { load(next(1), true); paint(); });
  $('.sf').addEventListener('click', () => { PL.shuf = !PL.shuf; paint(); }); $('.rp').addEventListener('click', () => { PL.rep = !PL.rep; paint(); });
  rows.forEach(r => r.addEventListener('click', () => { sel = +r.dataset.i; load(sel, true); paint(); }));
  let drag = false; const seek = e => { const a = PL.a; if (!a || !a.duration) return; const r = sc.getBoundingClientRect(); a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * a.duration; };
  sc.addEventListener('pointerdown', e => { drag = true; sc.setPointerCapture(e.pointerId); seek(e); }); sc.addEventListener('pointermove', e => { if (drag) seek(e); }); sc.addEventListener('pointerup', () => { drag = false; });
  let pk = '';
  function paint() { const t = LIB[PL.i], pl = !!(PL.a && !PL.a.paused), k = PL.i + ':' + pl + ':' + PL.shuf + PL.rep + ':' + sel; if (k === pk) return; pk = k;
    el.classList.toggle('pl', pl); $('.orb').style.setProperty('--mh', t.hue); $('.tt').textContent = t.name; $('.ta').textContent = t.by; $('.pp').innerHTML = P.glyph(pl ? 'pause' : 'play');
    $('.sf').classList.toggle('on', PL.shuf); $('.rp').classList.toggle('on', PL.rep); rows.forEach((r, i) => { r.classList.toggle('on', i === PL.i && !!(PL.a && PL.a.src)); r.classList.toggle('f', i === sel); }); }
  function tick() { paint(); const a = PL.a, d = a && a.duration || 0, c = a && a.currentTime || 0, u = d ? c / d * 100 : 0; sc.querySelector('i').style.width = u + '%'; sc.querySelector('b').style.left = u + '%'; $('.a').textContent = mmss(c); $('.b').textContent = d ? '-' + mmss(d - c) : '0:00'; }
  paint(); tick();
  return { tick, key(e) { const k = e.code; if (k === 'Space' || k === 'KeyX') { if (!e.repeat) toggle(); return true; } if (k === 'Enter') { load(sel, true); return true; }
      if (k === 'ArrowDown' || k === 'KeyS' || k === 'ArrowUp' || k === 'KeyW') { sel = (sel + (k === 'ArrowDown' || k === 'KeyS' ? 1 : LIB.length - 1)) % LIB.length; pk = ''; paint(); rows[sel].scrollIntoView({ block: 'nearest' }); return true; }
      if (k === 'ArrowRight' || k === 'KeyD') { load(next(1), true); return true; } if (k === 'ArrowLeft' || k === 'KeyA') { load(next(-1), true); return true; } return false; },
    close() { } };
}
