// KILLCAM, the shell around the match: which page is up, loading, results, levels, the reel and the ending.
import { palette } from './palette.js';
import { audio } from './audio.js';
import { createMenu, MARK } from './menu.js';
import { createSat } from './sat.js';
import { createHud } from './hud.js';
import { badge, rankOf, warm } from './callsign.js';
import { KINDS } from './snipers.js';
import { createUnshot } from './unshot.js';
import { createSkate } from './skate.js';
import { createEditor } from './editor.js';
import { parks } from './parks.js';
import { createGame } from './game.js';
import { createTutorial } from './tutorial.js';
import { mapOf, setOf } from './data.js';
import { profile } from './profile.js';
import { byId, nextOpen, starsOf, FINALE_NEED, SIDES, CONTRACTS } from './contracts.js';
import { MIXTAPES } from './data.js';
import { WRAPS } from './models.js';
import { painting, loadCovers, brushOver } from './art.js';
import { keys } from './tutorial.js';
import { reel, pack, unpack, saveClip, dropClip, film } from './reel.js';
import { pollPad, pad } from './pad.js';

const $ = (s) => document.querySelector(s);

// ---- toast ----
let toastT;
function toast(title, sub = '') {
  const el = $('#toast');
  el.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), 2800);
}

// ---- screens ----
const show = (id) => { document.querySelectorAll('.screen:not(#hud)').forEach((s) => s.classList.toggle('active', s.id === id)); document.body.dataset.at = id || 'game'; };
let waiting = false; // the loading picture is up: nothing listens and nothing runs
const load = (map, name, mode, work) => menu.loading(map, name, mode, work);
const home = () => parent.postMessage({ type: 'limitless:home' }, '*');
const inConsole = window.parent !== window;

const tutorial = createTutorial({ profile, toast });
let last = null, info = null, watching = false, filming = null;
const game = createGame({
  canvas: $('#gl'), profile, tutorial, toast,
  onPause: () => { if (!game.tune.open) { const o = game.opts, m = o && o.match; menu.openPause(m ? { title: mapOf(m.map).name, map: m.map, line: KINDS[m.kind].name, leave: 'End the match', ctrl: 'match' } : { ctrl: 'foot', run: game.run, map: o.contract ? o.contract.map : o.map, title: o.map ? mapOf(o.map).name : 'Session', line: o.map ? 'Session' : '' }); } },
  onResume: () => menu.endPause(),
  onTape: () => {},
  onEnd: (res) => finish(res),
});
const skate = createSkate({
  onEnd: (res) => finish(res), toast, onEdit: () => { const p = skate.opts.park; edit(p); },
  onPause: () => menu.openPause({ title: skate.opts.name, map: skate.opts.own ? null : skate.opts.id, goals: skate.opts.own ? [] : skate.goalList, line: skate.opts.own ? '[Tab] in the park goes back to the editor'.replace('[Tab]', '<kbd>Tab</kbd>') : '', leave: 'End the run', edit: skate.opts.own, ctrl: 'skate' }),
});
const editor = createEditor({ toast, onSkate: (p) => skatePark(p), onLeave: () => page('parks'), onChange: (p) => game.reload(p) });
const unshot = createUnshot({ canvas: $('#unshot'), onEnd: (res) => finish(res), onPause: () => menu.openPause({ title: 'Unshot', leave: 'Leave', ctrl: 'unshot' }) });

function finish(res) {
  last = res; info = {}; const lv = profile.level;
  if (res.match || res.skate || res.unshot) {
    if (res.match) { const st = profile.stats || (profile.stats = {}); st.matches = (st.matches || 0) + 1; if (res.match.won) { st.wins = (st.wins || 0) + 1; profile.level = Math.min(70, profile.level + 1); } }
    if (res.skate) info.best = res.timed && res.score > 0 && res.score >= res.best;
    profile.save(); board(res, lv); return;
  }
  profile.level = Math.min(70, profile.level + (res.session || res.done ? 1 : 0) + Math.floor(res.score / 8000));
  const before = starsOf(profile), openTapes = (n) => MIXTAPES.filter((t) => t.need && n >= t.need).length;
  if (res.contract) {
    const c = res.contract;
    if (c.nightly) {
      const n = profile.nightly && profile.nightly.day === c.day ? profile.nightly : { day: c.day, s: 0, streak: profile.nightly && profile.nightly.day === c.day - 1 && profile.nightly.s ? profile.nightly.streak : 0 };
      info.before = n.s; if (res.done) { if (!n.s) n.streak = (n.streak || 0) + 1; n.s |= res.stars; n.t = Math.min(n.t || 1e9, +res.time.toFixed(2)); n.p = Math.max(n.p || 0, res.score); }
      profile.nightly = n;
    } else {
      const r = profile.contracts[c.id] || { s: 0 }; info.before = r.s;
      if (res.done) { r.s |= res.stars; r.t = Math.min(r.t || 1e9, +res.time.toFixed(2)); r.p = Math.max(r.p || 0, res.score); profile.contracts[c.id] = r; }
      const now = starsOf(profile);
      const wrap = WRAPS.find((w) => w.need && w.need.stars && before < w.need.stars && now >= w.need.stars), side = SIDES.find((s) => s.need && before < s.need && now >= s.need);
      if (before < FINALE_NEED && now >= FINALE_NEED) info.unlock = ['The finale is open', 'The Director is waiting in the Starry Yard'];
      else if (openTapes(now) > openTapes(before)) info.unlock = now >= 15 ? ['Your own class', 'Any three weapons'] : ['Hidden track', 'A class with the Echo .30'];
      else if (side) info.unlock = [`Side ${side.id} is open`, mapOf(side.map).name];
      else if (wrap) info.unlock = [`New finish: ${wrap.name}`, 'For your rifle and your board'];
    }
  } else {
    const s = profile.sessions || (profile.sessions = {}); info.was = s[res.map.id] || 0; info.best = res.score > info.was; if (info.best) s[res.map.id] = res.score;
  }
  profile.save();
  if (res.contract && res.contract.finale && res.done && !(info.before & 1)) { profile.finale = true; profile.save(); ending(res); return; }
  board(res, lv);
}
// the page after a match, over the last picture of it. A new rank, an opened yard and finished challenges drop in from the top
function board(res, lv = profile.level) {
  show(res.unshot ? 'screen-unshot' : null); document.body.dataset.at = 'results'; menu.results(res, info); audio.setMode('lobby'); hudx.challenges();
  if (profile.level > lv) { const r = rankOf(profile.level), up = r.i > rankOf(lv).i; menu.announce({ rank: up, icon: badge(r.i), head: up ? 'Promoted' : 'Level up', title: up ? r.name : `Level ${profile.level}`, sub: up ? `Level ${profile.level}` : r.name }); }
  if (info.unlock) { menu.announce({ icon: badge(rankOf(profile.level).i), head: 'Unlocked', title: info.unlock[0], sub: info.unlock[1] }); info.unlock = null; }
}

// ---- starting things ----
let kind = 'trick';
function go(opts, map, label, mode) { kind = opts.match ? 'match' : 'trick'; load(map, label, mode, () => { menu.hide(); show(null); unshot.stop(); game.stop(); game.start(opts); }); }
const contract = (c) => go({ contract: c, tape: profile.mixtape }, c.map, c.name, c.nightly ? 'Tonight' : c.finale ? 'Finale' : 'Trick shot');
const session = (map) => go({ map, tape: profile.mixtape }, map, mapOf(map).name, 'Session');
const match = (o) => go({ match: o, tape: profile.mixtape }, o.map, mapOf(o.map).name, KINDS[o.kind].name);
// free skate, in one of ours or one of yours
const KEYS = [['[W]', 'Push'], ['[Space]', 'Ollie, hold for more'], ['[J] [K]', 'Flip, grab'], ['[L]', 'Grind'], ['[Shift]', 'Manual'], ['[E]', 'Revert']], PADS = [['[A]', 'Ollie, hold for more'], ['[X] [B]', 'Flip, grab'], ['[Y]', 'Grind'], ['[LT]', 'Manual'], ['[RB]', 'Revert']];
function ride(opts, id, park, label) {
  kind = 'skate'; const n = profile.rides = (profile.rides || 0) + 1; profile.save(); $('#s-keys').innerHTML = n < 5 ? (pad.active ? PADS : KEYS).map(([k, t]) => `<span>${keys(k)} ${t}</span>`).join('') : '';
  load(park ? park.theme : id, label, opts.timed ? 'Two minute run' : 'Free skate', () => { menu.hide(); show(null); unshot.stop(); skate.use(opts); game.enter(skate, id, park); });
}
const skateMap = (id, timed) => ride({ id, name: mapOf(id).name, timed, own: false }, id, null, mapOf(id).name);
const skatePark = (p) => ride({ id: `own:${p.id}`, name: p.name, timed: false, own: true, park: p }, 'lot', p, p.name);
function edit(p) { kind = 'edit'; load(p.theme, p.name, 'Your park', () => { menu.hide(); show(null); unshot.stop(); editor.use(p); game.enter(editor, 'lot', p); }); }
function playUnshot() { kind = 'unshot'; load('starry', 'Unshot', 'The tape runs backwards', () => { menu.hide(); game.stop(); show('screen-unshot'); unshot.start(); }); }
const again = () => { if (kind === 'unshot') { playUnshot(); return; } if (kind === 'skate') { const o = skate.opts; if (o.own) skatePark(o.park); else skateMap(o.id, o.timed); return; } const o = game.opts; if (o.contract) contract(o.contract); else if (o.match) match(o.match); else session(o.map); };

/** a page of the terminal, with nothing running behind it */
function page(id, a) { unshot.stop(); game.stop(); audio.setMode('lobby'); show(null); document.body.dataset.at = id; menu.open(id, a); hudx.challenges(); }
const title = () => page('main');
const wake = () => { audio.init(); audio.setLayers(Math.floor(profile.tapes.length / 3)); };
window.addEventListener('pointerdown', wake, true); window.addEventListener('keydown', wake, true);
// ---- watching a clip, or making a file of it ----
function watch(clip, then, credit) {
  watching = true; menu.hide(); show(null); $('#kc-credit').innerHTML = credit || '';
  game.playClip(clip, () => { watching = false; $('#kc-credit').innerHTML = ''; then(); });
}
// a full reel never drops a clip by itself: you say which one goes, or you keep them all
function keep(clip, instead) {
  let why = 'kept'; // the clip remembers its own place in the reel: another clip with the same name and points is still another clip
  if (!clip.kept || !reel().some((c) => c.id === clip.kept)) { const p = pack(clip, clip.pic || ''); why = saveClip(p, instead); if (why === 'kept') clip.kept = p.id; }
  const l = reel();
  if (why === 'kept') { audio.play('m_strip'); menu.redraw(); }
  else if (l.length) menu.openSwap(l, clip, why, instead, (id) => keep(clip, id));
  else toast('No room for this clip', 'The browser has no space left to save it');
}

const act = {
  dress: () => game.dress(), contract, session, match, skate: skateMap, skatePark, edit,
  trick: () => menu.push('trick'), unshot: () => playUnshot(), home, wait: (v) => { waiting = v; },
  // the browser only hands the mouse over during a key or a click, so it is asked for when the countdown starts, not when it ends
  capture: () => { wake(); if (!pad.active) { try { const q = $('#gl').requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch { /* the match asks again */ } } }, release: () => { if (document.pointerLockElement) document.exitPointerLock(); },
  busy: () => ['play', 'killcam'].includes(game.mode) || watching || (skate.live && !skate.paused) || editor.live || (unshot.live && !unshot.paused) || waiting,
  title, again: () => again(), quit: () => title(),
  resume: () => { if (kind === 'skate') { menu.endPause(); skate.resume(); } else if (kind === 'unshot') { menu.endPause(); unshot.resume(); } else game.resume(); },
  leave: () => { menu.endPause(); if (kind === 'unshot') title(); else if (kind === 'skate') { skate.resume(); if (skate.opts.own) page('skate'); else skate.finish(); } else if (!game.abandon()) page('contracts'); },
  editpark: () => edit(skate.opts.park),
  feel: (v = true) => game.tune.toggle(v), feelOpen: () => game.tune.open,
  watch: (id) => { const c = reel().find((x) => x.id === id); if (c) load(c.map, c.title, 'Reel', () => watch(unpack(c), () => page('reel'))); },
  film: (id) => {
    const c = reel().find((x) => x.id === id); if (!c) return;
    load(c.map, c.title, 'Filming', () => { filming = film($('#gl'), { title: c.title, sub: c.sub, who: profile.name }); watch(unpack(c), async () => { const f = filming; filming = null; const { blob, ext } = await f.stop(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `killcam-${c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); page('reel'); toast('Video saved', a.download); }); });
  },
  drop: (id) => dropClip(id),
  result: (r) => {
    if (r === 'again') again(); else if (r === 'next') { menu.choose(info.next); contract(info.next); } else if (r === 'back') { if (last && last.contract && !last.contract.nightly && !last.contract.finale) menu.choose(last.contract); page(!last || last.unshot ? 'main' : last.match ? 'snipers' : last.skate ? 'skate' : last.session ? 'session' : last.contract.nightly || last.contract.finale ? 'trick' : 'contracts'); }
    else if (r === 'clip') watch(last.clip, () => { show(last.unshot ? 'screen-unshot' : null); document.body.dataset.at = 'results'; menu.again(); });
    else if (r === 'keep') keep(last.clip);
  },
};
const sat = createSat($('#sat'), $('#satfx')), menu = createMenu({ profile, act, sat }), hudx = createHud({ game, profile, menu });

// ---- the ending: your own reel, with the credits over it ----
const CREDITS = [['', 'Final cut'], ['Starring', () => profile.name], ['Filmed by', 'The Director, until today'], ['Yards', setOf('trick').map((y) => y.name).join(', ')], ['Music', 'Every tape you found']];
let atEnd = false;
function ending(res) {
  const mine = reel().slice(0, 3).map(unpack), clips = [...mine, ...(res.clip ? [res.clip] : [])]; let i = 0;
  const line = (k) => { const c = CREDITS[Math.min(k, CREDITS.length - 1)]; return `${c[0] ? `<span>${c[0]}</span>` : ''}<b>${typeof c[1] === 'function' ? c[1]().replace(/</g, '&lt;') : c[1]}</b>`; };
  const next = () => {
    if (i < clips.length) { const k = i++; watch(clips[k], next, line(k + 1)); return; }
    const st = profile.stats || {};
    $('#screen-end').innerHTML = `<canvas width="1024" height="576"></canvas><div class="endc">${MARK}<p>The last thing it ever filmed was you.</p><div class="facts"><div><b>${st.kills || 0}</b><span>cameras down</span></div><div><b>${st.spin || 0}°</b><span>widest spin</span></div><div><b>${starsOf(profile)}/${CONTRACTS.length * 3}</b><span>stars</span></div><div><b>${profile.tapes.length}/${setOf('trick').length * 3}</b><span>hidden tapes</span></div></div><div class="unlock"><b>New finish: Gold leaf</b><span>For your rifle and your board</span></div><button class="btn primary big" data-first>Carry on</button></div>`;
    $('#screen-end canvas').getContext('2d').drawImage(painting('starry'), 0, 0, 1024, 576);
    show('screen-end'); audio.setMode('lobby'); audio.play('done'); const b = $('#screen-end button'); b.focus(); atEnd = true; b.addEventListener('click', () => { atEnd = false; board(last); });
  };
  next();
}

window.addEventListener('keydown', (e) => {
  if ((e.key === 'm' || e.key === 'M') && !e.repeat && !(e.target.matches && e.target.matches('input[type=text]'))) toast(audio.toggleMute() ? 'Muted' : 'Sound on');
});

palette.setAnchor(mapOf(nextOpen(profile).map).hue);

// ---- main loop ----
let prev = performance.now(), padWas = false;
function loop(now) { const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000)); prev = now; tick(now, dt); requestAnimationFrame(loop); }
function tick(now, dt) {
  pollPad(); if (pad.active !== padWas) { padWas = pad.active; document.body.classList.toggle('pad', padWas); tutorial.render(); }
  palette.update(now);
  if (atEnd && pad.hit.a) { pad.hit = {}; $('#screen-end button').click(); }
  if (!act.busy()) menu.padMenu(dt);
  menu.frame(dt);
  if (!waiting) { unshot.frame(dt); game.frame(dt); }
  hudx.frame(dt);
  if (game.mode === 'killcam') {
    const card = $('#kc-card').classList.contains('on'); if (filming) filming.frame(card);
  }
}
requestAnimationFrame(loop);
loadCovers(['tide', 'snow', 'wash', 'lock', 'depot', 'kilns', 'dive', 'whale', 'jacques', 'clock', 'silo', 'flat', 'pool', 'ring', 'plaza']).then(() => { title(); warm(); });

// ---- the test hook: step it by hand, look at it, go anywhere ----
window.__kc = Object.assign(game, { menu, sat, hudx, profile, page, title, finish, watch, unpack, pack, reel, show, contract, session, match, skateMap, skatePark, edit, playUnshot, skate, editor, unshot, parks, byId, pad, audio, ending: () => ending(last || {}) });
window.__t = {
  step(ms = 16.7, dt = 1 / 60) { for (let n = Math.max(1, Math.round(ms / 1000 / dt)); n--;) { game.debug.dry = n > 0; palette.update(performance.now()); game.frame(dt); unshot.frame(dt); } },
  shot(q = 0.85) { const cv = $('#screen-unshot').classList.contains('active') ? $('#unshot') : $('#gl'); this.step(16.7); return cv.toDataURL('image/jpeg', q); },
  async save(n, w = 1280) { const cv = $('#screen-unshot').classList.contains('active') ? $('#unshot') : $('#gl'); this.step(16.7); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * cv.height / cv.width); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); return (await fetch(`http://localhost:8770/__intro_frame?i=${n}`, { method: 'POST', body: b })).status; },
  // straight to a page or into a match, no loading picture: main, contracts, session, snipers, barracks, unshot, match:wash, skate:pool, contract:a1, session:tide, edit
  go(where) { this.still = false; const [a, b, c] = where.split(':'); menu.hide(); game.stop(); unshot.stop();
    if (a === 'title') title(); else if (a === 'unshot') { kind = 'unshot'; show('screen-unshot'); unshot.start(); } else if (a === 'match') { kind = 'match'; show(null); pad.active = true; game.start({ match: { map: b || 'wash', kind: c || 'ffa', level: 1 }, tape: profile.mixtape }); } else if (a === 'skate' && b) { kind = 'skate'; show(null); skate.use({ id: b, name: mapOf(b).name, timed: c !== 'free', own: false }); game.enter(skate, b, null); } else if (a === 'edit') { kind = 'edit'; show(null); const p = parks.get(b); editor.use(p); game.enter(editor, 'lot', p); } else if (a === 'contract') { kind = 'trick'; show(null); pad.active = true; game.start({ contract: byId(b), tape: profile.mixtape }); } else if (a === 'session' && b) { kind = 'trick'; show(null); pad.active = true; game.start({ map: b, tape: profile.mixtape }); } else page(a === 'title' ? 'main' : a, b); return game.mode; },
  // a cover: the game from a free camera, gone over with the brush. Saved as picture n, then copied by hand into art/<id>.jpg
  async paint(n, pos, at, fov = 50, keep = [0.5, 0.45, 0.3], seed = 3) { const d = game.debug, c = d.camera, cv = $('#gl'); c.position.set(...pos); c.up.set(0, 1, 0); c.lookAt(...at); c.fov = fov; c.updateProjectionMatrix(); d.post.begin(); d.renderer.render(d.scene, c); d.post.end(0.01);
    const k = document.createElement('canvas'), W = k.width = 1280, H = k.height = 720, x = k.getContext('2d', { willReadFrequently: true }), h = cv.width * H / W; x.drawImage(cv, 0, (cv.height - h) / 2, cv.width, h, 0, 0, W, H); brushOver(x, W, H, { seed, jitter: 10, flow: (u, v) => (v < 0.42 ? Math.sin(u * 6 + v * 7) * 0.4 : Math.sin(u * 9) * 0.25 + (v > 0.75 ? 0 : 0.6)), passes: [{ n: 5200, len: 24, wid: 6, a: 0.45 }, { n: 15000, len: 10, wid: 2.4, a: 0.55 }] });
    const q = document.createElement('canvas'); q.width = W; q.height = H; const y = q.getContext('2d'), g = y.createRadialGradient(keep[0] * W, keep[1] * H, 0, keep[0] * W, keep[1] * H, keep[2] * W); g.addColorStop(0, '#000'); g.addColorStop(0.65, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(0, 0, W, H); y.globalCompositeOperation = 'source-in'; y.drawImage(cv, 0, (cv.height - h) / 2, cv.width, h, 0, 0, W, H); x.drawImage(q, 0, 0); // whoever is in it stays sharp
    const b = await new Promise((f) => k.toBlob(f, 'image/jpeg', 0.86)); await fetch(`http://localhost:8770/__intro_frame?i=${n}`, { method: 'POST', body: b }); },
  // people standing in a picture: [x, z, where they look (degrees, 0 is north), kneeling, pitch, height near which to look for a floor]. Nobody else is in it
  async stage(id, who) { const { poseBot } = await import('./snipers.js'); this.go(`match:${id}`); this.step(500); const M = game.debug.match, N = M.nav; M.calm = true; M.bots.forEach((w, i) => { const q = who[i]; if (!q) { w.mesh.visible = false; return; } const a = N.near(q[0], q[5] ?? 0, q[1], 3), p = w.pos.clone().set(q[0], a < 0 ? 0 : N.Y[a], q[1]); w.spv = 0; w.open = (q[4] || 0) + (q[3] ? 10 : 0); for (let k = 0; k < 40; k++) poseBot(w, p, (q[2] || 0) * Math.PI / 180, true, 1 / 30); w.mesh.userData.glint.visible = false; }); this.still = true; },
  // do bots really get everywhere? Nobody fights: each one is sent from wherever it stands to every named place in turn, on foot, by the same legs as in a match
  async reach(id, secs = 45) { this.go(`match:${id}`); const D = game.debug, M = D.match, N = M.nav, L = D.world.layout, out = { id, floor: `${N.size} of ${N.X.length}`, asked: 0, got: 0, missed: [], fell: 0, board: 0 }; M.calm = true; D.dry = true; for (let i = 0; i < 90; i++) game.frame(1 / 60);
    const todo = [...(L.posts || []).map((p, i) => [`post ${i + 1}`, ...p]), ...(L.parts || [])].map(([n, x, y, z]) => ({ n, at: N.near(x, y, z, 2), tries: 0 })); const jobs = M.bots.map(() => null); out.asked = todo.length; let left = todo.length;
    for (let i = 0; i < 60 * 60 * 10 && left; i++) { if (i % 600 === 599) await new Promise((f) => setTimeout(f)); D.player.dead = false; M.you.safe = 1e9; for (const [b, w] of M.bots.entries()) { if (!w.alive) continue; let j = jobs[b];
        if (!j) { const q = todo.find((t) => !t.done && !t.by); if (!q) continue; q.by = true; j = jobs[b] = { q, t: 0 }; M.send(w, q.at); }
        j.t += 1 / 60; const d = Math.hypot(N.X[j.q.at] - w.pos.x, N.Z[j.q.at] - w.pos.z), h = Math.abs(N.Y[j.q.at] - w.pos.y); if (w.pos.y < -0.5) out.fell++;
        if (d < 0.9 && h < 0.7) { j.q.done = true; left--; out.got++; jobs[b] = null; } else if (j.t > secs) { j.q.by = false; j.q.tries++; if (j.q.tries > 2) { j.q.done = true; left--; out.missed.push([j.q.n, w.pos.x.toFixed(1), w.pos.y.toFixed(1), w.pos.z.toFixed(1)]); } jobs[b] = null; } else if (!w.path || w.act !== 'sent') { w.wait = 9; M.send(w, j.q.at); } }
      game.frame(1 / 60); if (D.player.board.active) out.board++; if (game.mode !== 'play') { out.mode = game.mode; break; } }
    D.dry = false; M.calm = false; return out; },
  // a picture from anywhere
  async look(n, pos, at, fov = 70, w = 1280, up = [0, 1, 0]) { const d = game.debug, c = d.camera, cv = $('#gl'); if (!this.still) this.step(33); c.position.set(...pos); c.up.set(...up); c.lookAt(...at); c.fov = fov; c.updateProjectionMatrix(); d.post.begin(); d.renderer.render(d.scene, c); d.post.end(0.01); const k = document.createElement('canvas'); k.width = w; k.height = Math.round(w * cv.height / cv.width); k.getContext('2d').drawImage(cv, 0, 0, k.width, k.height); const b = await new Promise((f) => k.toBlob(f, 'image/jpeg', 0.88)); return (await fetch(`http://localhost:8770/__intro_frame?i=${n}`, { method: 'POST', body: b })).status; },
  // the skater from close by: angle round them, distance, height
  async near(n, a = 2.4, r = 3, h = 1.2) { const d = game.debug, c = d.camera, q = skate.p.pos, cv = $('#gl'); c.position.set(q.x + Math.sin(a) * r, q.y + h, q.z + Math.cos(a) * r); c.up.set(0, 1, 0); c.lookAt(q.x, q.y + 0.75, q.z); c.fov = 46; c.updateProjectionMatrix(); d.post.begin(); d.renderer.render(d.scene, c); d.post.end(0.01); const k = document.createElement('canvas'); k.width = 800; k.height = Math.round(800 * cv.height / cv.width); k.getContext('2d').drawImage(cv, 0, 0, k.width, k.height); const b = await new Promise((f) => k.toBlob(f, 'image/jpeg', 0.88)); await fetch(`http://localhost:8770/__intro_frame?i=${n}`, { method: 'POST', body: b }); },
  // somebody who has never held a board: random hands for a while, and what went wrong
  async fuzz(secs = 60) { const p = skate.p, keysL = ['KeyA', 'KeyD', 'KeyW', 'KeyW', 'KeyS', 'Space', 'Space', 'KeyJ', 'KeyK', 'KeyL', 'KeyL', 'ShiftLeft', 'KeyE'], on = {}, r = { nan: 0, low: 0, inside: 0, bails: 0, air: 0, grind: 0, wall: 0, man: 0, best: 0, where: [], top: 0, still: 0 }; let was = '', lx = 0, lz = 0; game.debug.dry = true;
    for (let i = 0; i < secs * 60; i++) { if (!skate.live) break; if (i % 9 === 0) { const k = keysL[Math.random() * keysL.length | 0]; on[k] = !on[k] || k === 'KeyW'; this.key(k, on[k]); } game.debug.dry = true; game.frame(1 / 60); const q = p.pos; if (!(q.x === q.x && q.y === q.y)) { r.nan++; break; } if (q.y < -0.3) { r.low++; if (r.where.length < 4) r.where.push(['low', q.x.toFixed(1), q.y.toFixed(1), q.z.toFixed(1), p.st]); }
      if (p.st !== 'bail' && game.debug.world.boxes.some((b) => !b.bound && q.x > b.min.x + 0.12 && q.x < b.max.x - 0.12 && q.z > b.min.z + 0.12 && q.z < b.max.z - 0.12 && q.y < b.max.y - 0.35 && q.y + 0.8 > b.min.y)) { r.inside++; if (r.where.length < 4) r.where.push(['in', q.x.toFixed(1), q.y.toFixed(1), q.z.toFixed(1), p.st, was, p.vert ? 'v' : '']); } if (p.st !== was) { was = p.st; if (was === 'bail') r.bails++; if (was === 'grind') r.grind++; if (was === 'wall') r.wall++; if (was === 'air') r.air++; } if (p.man) r.man++; r.best = Math.max(r.best, skate.combo.base * skate.combo.n); r.top = Math.max(r.top, p.v); if (i % 120 === 0) { if (Math.hypot(q.x - lx, q.z - lz) < 0.4) r.still++; lx = q.x; lz = q.z; } if (i % 600 === 0) await new Promise((f) => setTimeout(f)); }
    for (const k in on) this.key(k, false); game.debug.dry = false; r.score = skate.score; return r; },
  // the same for the first person side: run, slide, ride, shoot at whatever there is
  async play(secs = 40, skill = 0.4) { const D = game.debug, p = D.player, ks = ['KeyW', 'KeyW', 'KeyW', 'KeyA', 'KeyD', 'KeyS', 'Space', 'Space', 'KeyC', 'ShiftLeft', 'KeyF', 'KeyR', 'KeyE'], on = {}, r = { low: 0, inside: 0, still: 0, where: [], shots: 0, kc: 0, top: 0, hi: 0, board: 0, run: 0, hang: 0 }; let lx = 0, lz = 0, inT = 0; D.dry = true;
    for (let i = 0; i < secs * 60; i++) { if (i % 300 === 299) await new Promise((f) => setTimeout(f)); if (game.mode === 'killcam') { r.kc++; game.frame(1 / 60); continue; } if (game.mode !== 'play') { r.mode = game.mode; r.at = i / 60; break; }
      if (i % 11 === 0) { const k = ks[Math.random() * ks.length | 0]; on[k] = !on[k] || k === 'KeyW'; this.key(k, on[k]); }
      const T = (D.match ? D.match.bots.filter((b) => b.alive && b.foe !== false && !b.mate) : D.targets.filter((t) => t.alive)), e = D.camera.position; let t = null, best = 60; for (const q of T) { const y = q.pos.y + (D.match ? 1.2 : 0), d = Math.hypot(q.pos.x - e.x, y - e.y, q.pos.z - e.z); if (d < best && D.losClear(e, e.clone().set(q.pos.x, y, q.pos.z))) { best = d; t = [q.pos.x, y, q.pos.z]; } }
      if (t && Math.random() < skill) { const dx = t[0] - e.x, dy = t[1] - e.y, dz = t[2] - e.z, w = Math.atan2(-dx, -dz), a = Math.atan2(Math.sin(w - p.yaw), Math.cos(w - p.yaw)); p.yaw += a * 0.25; p.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - p.pitch) * 0.25; if (Math.abs(a) < 0.02 && i % 20 === 0) { D.fire(); r.shots++; } } else if (i % 90 < 20) p.yaw += 0.05;
      game.frame(1 / 60); const q = p.pos; if (q.y < -1) { r.low++; if (r.where.length < 5) r.where.push(['low', +q.x.toFixed(1), +q.y.toFixed(1), +q.z.toFixed(1)]); } const bx = D.world.boxes.find((b) => !b.bound && q.x > b.min.x + 0.25 && q.x < b.max.x - 0.25 && q.z > b.min.z + 0.25 && q.z < b.max.z - 0.25 && q.y < b.max.y - 0.6 && q.y + 1 > b.min.y); if (bx) { inT++; if (inT === 10) { r.inside++; if (r.where.length < 5) r.where.push(['in', +q.x.toFixed(1), +q.y.toFixed(1), +q.z.toFixed(1)]); } } else inT = 0;
      r.top = Math.max(r.top, Math.hypot(p.vel.x, p.vel.z)); r.hi = Math.max(r.hi, q.y); if (p.board.active) r.board++; if (p.wallRun) r.run++; if (p.hang) r.hang++; if (i % 180 === 0) { if (Math.hypot(q.x - lx, q.z - lz) < 0.5) r.still++; lx = q.x; lz = q.z; } }
    for (const k in on) this.key(k, false); D.dry = false; r.score = D.score; r.left = D.left; if (D.match) r.k = D.match.all.map((a) => `${a.k}/${a.d}`).join(' '); return r; },
  tick(ms = 16.7) { for (let n = Math.max(1, Math.round(ms / 16.7)); n--;) tick(performance.now(), 1 / 60); }, // the whole loop, pad and menus too
  key(code, on) { window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); },
  get state() { return { at: document.body.dataset.at, mode: game.mode, kind }; },
};
