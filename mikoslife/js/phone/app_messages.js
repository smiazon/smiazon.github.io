// ============================================================================
//  Messages (2026-12-25, the owner's story brief: "Reward: Phone (fully unlocked network)", the phone "lean and purposeful", and "quest branch ripples").
//  The friends Miko has helped write to her: what they say follows what she chose with them and what else has happened in town since. She can bark back
//  once, and set the way to where they are. Only what's been read and barked at is kept (SET.msg, with the phone's settings).
// ============================================================================
import { addCSS, esc, closePhone } from './phone.js';
import { NPCS } from '../questdata.js';
import { ROUTE } from '../nav.js';
import { stationUnlocked } from '../radio.js';
addCSS('sp-messages', `
#smiphone .msg .row{gap:.8em}
#smiphone .msg .hd{flex:0 0 auto;width:2.5em;height:2.5em;border-radius:50%;display:grid;place-items:center;font:italic 400 1.15em/1 var(--ek-serif,Georgia,serif);color:#2a2620;background:color-mix(in srgb,var(--c) 55%,#fff);box-shadow:inset 0 0 0 1.4px #2a2620}
#smiphone .msg .row .nw{flex:0 0 auto;width:.55em;height:.55em;border-radius:50%;background:var(--ek-acc,#b5541f)}
#smiphone .msg .row small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#smiphone .msg .th{padding:1em 1.1em 1.2em;display:flex;flex-direction:column;gap:.45em}
#smiphone .msg .b{max-width:78%;align-self:flex-start;padding:.6em .85em;border-radius:1.05em 1.05em 1.05em .3em;line-height:1.35;font-size:.98em;background:color-mix(in srgb,var(--c) 26%,#fffdf7);color:#2a2620;box-shadow:inset 0 0 0 1.1px rgba(42,38,32,.55);animation:spmsg .28s both}
#smiphone .msg .b.me{align-self:flex-end;border-radius:1.05em 1.05em .3em 1.05em;background:#2a2620;color:#f7f3e8}
#smiphone .msg .b.gap{margin-top:.7em}
#smiphone .msg .ac{display:flex;gap:.7em;margin-top:.9em;justify-content:flex-end}
#smiphone .msg .ac button{font:inherit;font-size:.92em;color:#2a2620;background:none;border:0;box-shadow:inset 0 0 0 1.4px #2a2620;border-radius:1.4em;padding:.55em 1.05em;cursor:pointer}
#smiphone .msg .ac button.f{background:#2a2620;color:#f7f3e8}
@keyframes spmsg{from{opacity:0;transform:translateY(.5em)}}
`);
const Q = () => window.__mikoQuests, did = id => { const q = Q(); return q ? q.isDone(id) : undefined; };
/* each: what comes in (a gap = later), and what the bark gets back */
const TALK = {
  pistache: () => { const e = did('q_pistache'); if (!e) return null; return { q: 'q_pistache', back: 'I\'m going to pretend I know what that means.', L: [
    ['Is this you?', 'It\'s Pistache. I borrowed a phone to see if yours works.', 'It works.'],
    e === 'back' ? ['Mine\'s in a drawer now. I still know it by heart.', 'I checked twice.'] : ['The sound guy asked if I\'d say goodnight again tomorrow.', 'Me. On purpose.'],
    stationUnlocked(4) ? ['It crackled my name, and then it was just| music.', 'You climbed up there. In the wind.', 'I\'m leaving the radio on. I\'m not crying. It\'s loud, is all.'] : ['About that aerial. There\'s a brick house behind the festival, with a green door.', 'And a ladder. I\'m not saying anything. I\'m just saying ladder.'],
    did('q_remi') && ['Rémi left me a box of crusts. He wrote "crusts" on it. So I\'d know.']] }; },
  sol: () => { const e = did('q_sol'); if (!e) return null; return { q: 'q_sol', back: 'Shh. He\'s asleep.', L: [
    ['This is Sol. Typing is slow. Claws.'],
    e === 'jokes' ? ['Went back down last night. He asked who it was.', 'I said the monster. He laughed so hard he lost the blanket.'] : ['He put the lantern on her side.', 'He says it\'s only till she needs it.'],
    did('q_pique') && ['Somebody hums under my wall now. All the way to the end.', 'It\'s fine. It\'s a wall. Anyone can use it.'],
    ['I haven\'t checked behind the stone in days.', 'I mean I have. But only to say hi.']] }; },
  colette: () => { const e = did('q_colette'); if (!e) return null; return { q: 'q_colette', back: 'I\'m telling him you said that. In your voice.', L: [
    ['Cooh. Is it on. How do you know if it\'s on.'],
    ['He asked about green. I said wait, I know a dog.', 'And he said| "is it grass?"', 'By himself. I wasn\'t even ready.'],
    did('q_lin') && ['Told the big one it\'s clear tonight. She said thank you like I made the sky.'],
    ['I\'m not tired. I\'ve been up since four. That\'s different.']] }; },
  pique: () => { const e = did('q_pique'); if (!e) return null; return { q: 'q_pique', back: 'Oh. That\'s an F. That\'s a really nice F.', L: [
    ['S-sorry. Is this a bad time?', 'I can write again later. Or not. Sorry.'],
    ['I played the whole song today. In the daytime.', 'Somebody looked down.'],
    ['Walked past the window. She was asleep on the radiator.', 'So round. I\'m so happy.'],
    did('q_sol') && ['Sol pretends he isn\'t listening. He taps, though. On the two.']] }; },
  lin: () => { const e = did('q_lin'); if (!e) return null; return { q: 'q_lin', back: 'Good. One of us should be loud.', L: [
    ['Oh, good. You have one of these too.'],
    e === 'finish' ? ['I called her. I said, seven.', 'She was quiet for so long I thought it broke.', 'She said, you weren\'t supposed to know about seven.'] : ['She called. She said one fell on her side too.', 'I said I know. I waved.'],
    ['Cloudy tonight. I\'m going up anyway. Somebody has to keep the place.'],
    did('q_colette') && ['Pigeon says it clears by ten. She\'s usually right. Don\'t tell her.']] }; },
  remi: () => { const e = did('q_remi'); if (!e) return null; return { q: 'q_remi', back: 'Good talk. Very professional.', L: [
    ['Kid. New number. Business line.'],
    ['Friday\'s done. One box. No complaints.', 'She never complains. It\'s a good customer.'],
    ['The bakery lady put a chair out. For me. Like I\'m a person.', 'I\'m not sitting in it.', 'I sat in it.'],
    did('q_pistache') && ['The pig says thank you for the crusts. Every crust. One by one.'],
    ['You still going fast past my corner?', 'You can slow down now. If you want.']] }; } };
export function threads() { return NPCS.map(n => { const f = TALK[n.id], t = f && f(); return t ? { n, back: t.back, L: t.L.filter(Boolean) } : null; }).filter(Boolean); }
export function app(P, el) {
  const M = P.SET.msg && typeof P.SET.msg === 'object' ? P.SET.msg : (P.SET.msg = {}), st = id => M[id] || (M[id] = { r: 0, w: 0 }); let cur = null, sel = 0, act = 0; el.classList.add('msg');
  const count = t => t.L.reduce((a, g) => a + g.length, 0), hex = c => '#' + c.toString(16).padStart(6, '0'), line = s => esc(s.replace(/\|\s?/g, ' ').replace(/ {2,}/g, ' '));
  const T = threads();
  function list() { cur = null; const f = P.frame(el, 'Messages', { acc: '#b5541f' }); f.body.innerHTML = T.length ? T.map((t, i) => { const g = t.L[t.L.length - 1]; return `<div class="row" data-i="${i}"><span class="hd" style="--c:${hex(t.n.colour)}">${t.n.name[0]}</span><div class="tx"><b>${esc(t.n.name)}</b><small>${line(g[g.length - 1])}</small></div>${count(t) > st(t.n.id).r ? '<i class="nw"></i>' : ''}</div>`; }).join('') : '<div class="empty">Nobody has your number yet</div>';
    f.body.querySelectorAll('.row').forEach(r => r.addEventListener('click', () => open(+r.dataset.i))); mark(); }
  function mark() { el.querySelectorAll('.row').forEach((r, i) => r.classList.toggle('f', i === sel)); el.querySelectorAll('.ac button').forEach((b, i) => b.classList.toggle('f', i === act)); }
  function open(i) { sel = i; act = 0; cur = T[i]; const s = st(cur.n.id), f = P.frame(el, cur.n.name, { acc: '#b5541f' }), c = `style="--c:${hex(cur.n.colour)}`; let k = 0;
    f.body.innerHTML = `<div class="th">${cur.L.map((g, a) => g.map((x, b) => `<div class="b${a && !b ? ' gap' : ''}" ${c};animation-delay:${k >= s.r ? Math.min(2.4, (k++ - s.r) * 0.35).toFixed(2) : (k++, 0)}s">${line(x)}</div>`).join('')).join('')}${s.w ? `<div class="b me gap"><svg viewBox="0 0 24 24" width="20" height="20" role="img" aria-label="A paw print" style="display:block" fill="currentColor"><ellipse cx="6" cy="10.5" rx="2.1" ry="2.8"/><ellipse cx="10" cy="6.8" rx="2.1" ry="2.9"/><ellipse cx="14.4" cy="6.8" rx="2.1" ry="2.9"/><ellipse cx="18.4" cy="10.5" rx="2.1" ry="2.8"/><path d="M12.2 11.6c-3 0-5.600 3-5.600 5.300 0 1.700 1.300 2.400 2.700 2.400 1.100 0 1.900-.4 2.900-.4s1.800.4 2.900.4c1.400 0 2.700-.7 2.700-2.400 0-2.300-2.600-5.300-5.600-5.300z"/></svg></div><div class="b" ${c}">${line(cur.back)}</div>` : ''}<div class="ac">${s.w ? '' : '<button type="button" data-a="woof">Send a paw</button>'}<button type="button" data-a="go">Go see ${esc(cur.n.name)}</button></div></div>`;
    s.r = count(cur); P.saveSet(); f.body.querySelectorAll('.ac button').forEach(b => b.addEventListener('click', () => doIt(b.dataset.a))); mark(); f.body.scrollTop = f.body.scrollHeight; }
  function doIt(a) { if (!cur) return; if (a === 'woof') { st(cur.n.id).w = 1; try { window.__miko.A.doBark(); } catch (e) {} open(sel); return; }
    const fr = Q() && Q().FRIENDS && Q().FRIENDS.get(cur.n.id), p = fr && (fr.pos || fr.p), at = p && Number.isFinite(p.x) ? [p.x, p.z] : cur.n.home; ROUTE.set(at[0], at[1], { label: cur.n.name }); closePhone(); }
  list();
  return { key(e) { const k = e.code, up = k === 'ArrowUp' || k === 'KeyW', dn = k === 'ArrowDown' || k === 'KeyS', lf = k === 'ArrowLeft' || k === 'KeyA', rt = k === 'ArrowRight' || k === 'KeyD', ok = k === 'Enter' || k === 'Space' || k === 'KeyX';
      if (cur) { const B = el.querySelectorAll('.ac button'); if (lf || rt) { act = Math.max(0, Math.min(B.length - 1, act + (rt ? 1 : -1))); mark(); return true; } if (up || dn) { const b = el.querySelector('.body'); b.scrollTop += dn ? 80 : -80; return true; } if (ok) { if (!e.repeat && B[act]) doIt(B[act].dataset.a); return true; } return false; }
      if (dn) { sel = Math.min(T.length - 1, sel + 1); mark(); return true; } if (up) { sel = Math.max(0, sel - 1); mark(); return true; } if (ok) { if (T[sel] && !e.repeat) open(sel); return true; } return false; },
    back() { if (cur) { list(); return true; } return false; }, close() { P.saveSet(); } };
}
