// The dev panel: go anywhere, hold anything, call any streak, fly, slow the clock. Opened with ` or from the pause menu.
import { DEV } from './devsave.js';
import { WEAPONS, setOf, mapOf } from './data.js';
import { STREAKS } from './loadout.js';
import { CONTRACTS } from './contracts.js';
import { KINDS } from './snipers.js';

/** everything open, on the copy */
export function openAll(profile) {
  if (!DEV.on) return; profile.level = 70; for (const c of CONTRACTS) profile.contracts[c.id] = { t: 60, p: 1000, ...profile.contracts[c.id], s: 7 };
  profile.tapes = setOf('trick').flatMap((m) => [0, 1, 2].map((i) => m.id + i)); profile.tutorialDone = true;
}

const SW = [['god', 'No damage'], ['ammo', 'Endless ammo'], ['fly', 'Fly'], ['still', 'Others stand still'], ['see', 'See everyone'], ['numbers', 'Numbers']], RATES = [[0, 'Stopped'], [0.25, '¼'], [0.5, '½'], [1, '1'], [2, '2']];
export function createDev({ game, act, profile, busy }) {
  const none = { open: false, toggle() {}, feel() {} }; if (!DEV.on) return none;
  let kind = 'ffa'; const el = document.createElement('div'); el.id = 'dev'; el.className = 'panel tune dev'; document.getElementById('app').appendChild(el);
  const chip = (k, v, t, on, off) => `<button class="dvc ${on ? 'on' : ''}" data-${k}="${v}" ${off ? 'disabled' : ''}>${t}</button>`, maps = (s) => setOf(s).map((m) => `<button class="dvm" data-go="${s}:${m.id}" style="background-image:url(art/map_${m.id}.jpg)"><b>${m.name}</b></button>`).join('');
  function draw() {
    const D = game.debug, live = ['play', 'paused'].includes(game.mode) && !game.ext, m = live && D.match, top = el.querySelector('.dv') ? el.querySelector('.dv').scrollTop : 0;
    el.innerHTML = `<div class="h-row"><span class="h">Dev mode</span><button class="btn sm" data-do="close">Done</button></div><div class="dv">
      <div class="dvs">${SW.map(([k, t]) => `<button class="dvw" data-sw="${k}"><span>${t}</span><span class="sw ${DEV[k] ? 'on' : ''}">${DEV[k] ? 'On' : 'Off'}</span></button>`).join('')}</div>
      <h4>Speed of time</h4><div class="dvr">${RATES.map(([v, t]) => chip('rate', v, t, DEV.rate === v)).join('')}</div>
      <h4>In your hand</h4><div class="dvr">${Object.entries(WEAPONS).map(([k, w]) => chip('gun', k, w.name, live && D.slots.some((s) => s.id === k), !live)).join('')}</div>
      ${m ? `<h4>Killstreaks</h4><div class="dvr">${Object.entries(STREAKS).map(([k, s]) => chip('streak', k, s.name)).join('')}</div>` : ''}
      <h4>Snipers</h4><div class="dvr">${Object.entries(KINDS).map(([k, q]) => chip('kind', k, q.name, kind === k)).join('')}</div><div class="dvg">${maps('snipers')}</div>
      <h4>Trick yards</h4><div class="dvg">${maps('trick')}</div>
      <h4>Skate</h4><div class="dvg">${maps('skate')}</div>
      <h4>Contracts</h4><select class="dvl" aria-label="Contracts"><option value="">Choose one</option>${CONTRACTS.map((c) => `<option value="${c.id}">${mapOf(c.map).name}: ${c.name}</option>`).join('')}</select>
      <h4>Level <b data-lv>${profile.level}</b></h4><input type="range" min="1" max="70" value="${profile.level}" style="--k:${(profile.level - 1) / 69 * 100}%" aria-label="Level" />
      <div class="dvr">${chip('do', 'feel', 'Movement feel')}${live ? chip('do', 'end', D.match || !game.run ? 'End it now' : 'Finish it now') : ''}</div></div>`;
    el.querySelector('.dv').scrollTop = top;
  }
  const close = (back = true) => { el.classList.remove('on'); if (back && game.mode === 'paused') act.resume(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, D = game.debug;
    if (d.do === 'close') return close();
    if (d.do === 'feel') { close(false); act.feel(true); return; }
    if (d.do === 'end') { close(); if (game.run) D.win(); else D.end(); return; }
    if (d.sw) DEV[d.sw] = !DEV[d.sw];
    if (d.rate) DEV.rate = +d.rate;
    if (d.kind) kind = d.kind;
    if (d.gun) game.hold(d.gun);
    if (d.streak) { close(); if (d.streak === 'nuke') D.nukeNow(); else if (D.streaks) D.streaks.start(d.streak); return; }
    if (d.go) { const [s, id] = d.go.split(':'); close(false); if (s === 'snipers') act.match({ map: id, kind }); else if (s === 'skate') act.skate(id, false); else act.session(id); return; }
    draw();
  });
  el.addEventListener('change', (e) => { if (e.target.tagName !== 'SELECT' || !e.target.value) return; const c = CONTRACTS.find((q) => q.id === e.target.value); close(false); act.contract(c); });
  el.addEventListener('input', (e) => { if (e.target.type !== 'range') return; profile.level = +e.target.value; e.target.style.setProperty('--k', `${(profile.level - 1) / 69 * 100}%`); el.querySelector('[data-lv]').textContent = profile.level; });
  const toggle = (v = !el.classList.contains('on')) => { if (v) { draw(); el.classList.add('on'); } else close(); };
  window.addEventListener('keydown', (e) => {
    const open = el.classList.contains('on'); if (e.code !== 'Backquote' && !(open && e.code === 'Escape')) return; if (e.target.closest && e.target.closest('input[type=text]')) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || busy()) return; if (open) return close(); if (game.mode === 'play') game.pause(); else if (game.ext && game.ext.pause) game.ext.pause(); toggle(true);
  }, true);
  const mark = document.createElement('div'); mark.className = 'devmark'; mark.textContent = 'Dev mode'; document.getElementById('app').appendChild(mark);
  return { get open() { return el.classList.contains('on'); }, toggle };
}
