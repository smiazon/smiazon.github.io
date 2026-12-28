// Every screen that is not the match. A page is a list on the left, something on the right that follows the list,
// a line of help where it tells you something you cannot see, and the buttons at the bottom. Behind it the satellite picture (sat.js) glides to the place the page is about.
import { MIXTAPES, WEAPONS, MAPS, BOTS, mapOf, setOf } from './data.js';
import { LEVELS, KINDS, createSnipers } from './snipers.js';
import { PRIMARY, SECOND, THROW, PARTS, FITS, PERKS, STREAKS, PICKS, classes, turn as nextOf } from './loadout.js';
import { swatch } from './camos.js';
import { goalsFor, record } from './skate.js';
import { parks, THEMES } from './parks.js';
import { LAYOUTS } from './layouts.js';
import { CONTRACTS, SIDES, FINALE_NEED, sideOf, isOpen, starsOf, bits, tonight, byId, nextOpen } from './contracts.js';
import { WRAPS } from './models.js';
import { settings, saveSettings } from './settings.js';
import { T, saveTune } from './tune.js';
import { audio } from './audio.js';
import { reel, canFilm } from './reel.js';
import { keys } from './tutorial.js';
import { pad } from './pad.js';
import { store } from './store.js';
import { esc, RANKS, rankOf, badge, glyph, CARDS, EMBLEMS, emblem, plate, cardName, cardOpen, emblemOpen, wearing, person, called, row, board } from './callsign.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const star = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.5 6 .8-4.4 4.2 1.1 6L10 15.2 4.7 18.1l1.1-6L1.4 7.9l6-.8z"/></svg>';
export const stars = (m, cls = '') => `<span class="stars ${cls}" role="img" aria-label="${bits(m || 0)} of 3 stars">${[1, 2, 4].map((b) => `<i class="${m & b ? 'on' : ''}">${star}</i>`).join('')}</span>`;
const lockI = '<svg class="lk" viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 9V6.5a4.5 4.5 0 019 0V9h1v8h-11V9zm2 0h5V6.5a2.5 2.5 0 00-5 0z"/></svg>';
const secs = (t) => `${t.toFixed(1)} s`, num = (n) => (+n || 0).toLocaleString('en-US'), plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
// the mark: heavy cut letters, a scope in the C, one cut of the film across all of them
export const MARK = `<svg class="mark" viewBox="0 0 412 118" role="img" aria-label="KILLCAM"><defs><mask id="mk"><rect width="412" height="118" fill="#fff"/><path d="M-4 79L416 60" stroke="#000" stroke-width="2.6"/></mask></defs><g mask="url(#mk)"><path d="M0 6H22V44L38 6H62L42 50L64 106H39L27 72L22 82V106H0Z"/><path d="M72 6H94V106H72Z"/><path d="M106 6H128V87H152V106H106Z"/><path d="M162 6H184V87H208V106H162Z"/><path fill-rule="evenodd" d="M227 6H261L274 19V42H252V25H236V87H252V70H274V93L261 106H227L214 93V19Z"/><path fill-rule="evenodd" d="M297 6H323L342 106H319L316 86H304L301 106H278ZM310 32L306 68H314Z"/><path d="M350 6H374L381 50L388 6H412V106H392V46L385 88H377L370 46V106H350Z"/></g><g class="sc"><path d="M244 -2V14M244 98V116M206 56H238M250 56H284"/><circle cx="244" cy="56" r="3.6"/></g></svg>`;
const TRAIT = { mural: ['steady', 'Steady glass', 'Slow bolt, clear sight'], paperplane: ['fast', 'Fast bolt', 'Tight from the hip'], echo: ['bounce', 'Two bounces', 'Off anything'], needle: ['bounce', 'Banks twice', 'Turns to the target'], hummingbird: ['hold', 'Full auto', 'Hold to keep firing'], rose: ['back', 'Comes back', 'Two, and they return'], vinyl: ['bounce', 'Keeps going', 'Bounces twice'] };

/** the printed picture of a place, as something an <img> can show */
export const cover = (id) => `art/${id === 'lot' ? 'ring' : id}.jpg`;

export function createMenu({ profile, act, sat }) {
  const root = $('#menu'), box = $('#m-page'), helpE = $('#m-help'), keyE = $('#m-keys'), popE = $('#m-pop'), splashE = $('#splash');
  const M = profile.match = { map: 'wash', kind: 'ffa', level: 1, ...(profile.match || {}) }; if (mapOf(M.map).set !== 'snipers' || mapOf(M.map).off) M.map = 'jacques'; if (!KINDS[M.kind]) M.kind = 'ffa'; if (!LEVELS[M.level]) M.level = 1;
  const K = profile.ride = { map: 'pool', timed: true, ...(profile.ride || {}) }; if (!setOf('skate').some((m) => m.id === K.map) && !parks.all().some((p) => p.id === K.map)) K.map = 'pool';
  let yard = profile.yard && mapOf(profile.yard).set === undefined ? profile.yard : 'starry', side = null, pick = null, info = null, res = null, swap = null;
  let openT = 0, stack = [], page = null, items = [], sel = 0, view = null, sideHTML = null, mem = {}, up = false, pop = null, count = null;
  const total = () => starsOf(profile), rec = (c) => profile.contracts?.[c.id] || {}, all = CONTRACTS.length * 3;
  const tapeOpen = (t) => !t.need || total() >= t.need, tape = () => MIXTAPES.find((x) => x.id === profile.mixtape) || MIXTAPES[0], slotsOf = (t) => t.slots || profile.custom || ['mural', 'echo', 'vinyl'];
  const wrap = () => WRAPS.find((w) => w.id === (profile.wrap || 'plain')) || WRAPS[0];
  const own = () => (setOf('skate').some((m) => m.id === K.map) ? null : parks.get(K.map)), save = () => profile.save(), cyc = (l, v, d) => l[(l.indexOf(v) + d + l.length) % l.length];

  // ---- pieces used on more than one page
  const SEP = { sep: true };
  const bar = (k, n = 0) => `<span class="pbar" ${n ? `style="--n:${n}"` : ''}><i style="width:${Math.round(Math.max(0, Math.min(1, k)) * 100)}%"></i></span>`;
  const goalList = (l) => `<ul class="goals">${l.map(([t, c]) => `<li class="${c || ''}">${star}<span>${t}</span></li>`).join('')}</ul>`;
  const pic = (src, title, sub, cls = '') => `<figure class="pic ${cls}"><img src="${src}" alt="" /><figcaption><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</figcaption></figure>`;
  const table = (l) => `<dl class="tally">${l.map(([t, v]) => `<div><dt>${t}</dt><dd>${typeof v === 'number' ? num(v) : v}</dd></div>`).join('')}</dl>`;
  const idCard = () => { const w = wearing(profile), r = rankOf(profile.level); return `<section class="idc"><div class="idp"><img class="em" src="${emblem(w.emblem)}" alt="" /><img class="pl" src="${plate(w.card)}" alt="${cardName(w.card)}" /></div><div class="idn"><b>${called({ name: profile.name, tag: profile.tag })}</b></div><div class="idr">${badge(r.i)}<span><b>${r.name}</b><i>Level ${profile.level}</i></span>${bar(r.next ? r.step / 5 : 1, 5)}</div></section>`; };
  function classBox(t, slots) {
    const [a, b, c] = slots, g = (id, head, cls) => { const w = WEAPONS[id]; return `<section class="slot ${cls}"><h4>${head}</h4><b>${w.name}</b><img src="art/gun_${id}.webp" alt="" /></section>`; }, w = WEAPONS[a];
    const stat = [['Fire rate', 0.32 / w.cycle], ['Zoom', 22 / w.zoom], ['Hip aim', 2.6 / w.spread], ['Reload', 1 / (w.reload || 1)], ['Magazine', w.mag / 8]].map(([n, v]) => `<li><span>${n}</span>${bar(v)}</li>`).join('');
    return `<div class="cls"><div class="guns">${g(a, 'Primary weapon', 'big')}${g(b, 'Secondary', '')}${g(c, 'Equipment', '')}</div><div class="kit"><h4>Traits</h4><ul class="perks">${slots.map((id, i) => `<li class="p${i}"><span><img src="${glyph(TRAIT[id][0], '#f3f6ee')}" alt="" /></span><div><b>${TRAIT[id][1]}</b><i>${TRAIT[id][2]}</i></div></li>`).join('')}</ul><h4>${w.name}</h4><ul class="stat">${w.sniper ? stat : `<li><span>Magazine</span>${bar(w.mag / 8)}</li>`}</ul><h4>Camo</h4><div class="fin"><span class="wrap" style="background-image:url(${swatch(wrap().id)})"></span><b>${wrap().name}</b></div></div></div>`;
  }
  const lobby = (names, right) => `<div class="lob"><div class="lobh"><b id="count"></b><span>${names.length + 1}</span></div><ul class="whos ${names.length > 8 ? 'many' : ''}">${[null, ...names].map((n, i) => row(person(profile, n && n.name), { cls: n && n.cls ? n.cls : names[0].cls ? 't0' : '', style: `--i:${i}` })).join('')}</ul></div><aside class="mapb">${right}</aside>`;
  // Snipers: five classes of your own. Seven rows, and beside each one the pictures you can choose from
  const cls = (i = profile.classAt) => classes(profile)[i], cheap = (c) => (c.perks.includes('early') ? 1 : 0);
  const op = (key, id, on, name, text, pict, cl = '') => `<button class="op ${on ? 'on' : ''} ${cl}" data-put="${key}:${id}" ${on ? 'data-first' : ''} aria-label="${name}">${pict}<b>${name}</b>${text ? `<i>${text}</i>` : ''}</button>`;
  const ic = (g) => `<span><img src="${glyph(g, '#f3f6ee')}" alt="" /></span>`, camoGrid = () => `<div class="grid camos">${WRAPS.map((w) => op('camo', w.id, wrap().id === w.id, w.name, '', `<span class="sq" style="background-image:url(${swatch(w.id)})"></span>`)).join('')}</div>`;
  const show3 = (id, fit) => `<img class="gunp" src="${act.gunPic(id, wrap().id, fit)}" alt="" />`;
  const KIT = {
    a: ['Gun', (c) => WEAPONS[c.a].name, (c) => `<div class="grid ops three">${PRIMARY.map((k) => op('a', k, c.a === k, WEAPONS[k].name, WEAPONS[k].note, `<img class="gi" src="${act.gunPic(k, wrap().id, [])}" alt="" />`)).join('')}</div>`],
    fit: ['Attachment', (c) => PARTS[c.fit[0]].name, (c) => `<div class="grid ops">${FITS.map((k) => op('fit', k, c.fit[0] === k, PARTS[k].name, PARTS[k].text, '')).join('')}</div>`],
    b: ['Second gun', (c) => WEAPONS[c.b].name, (c) => `<div class="grid ops">${SECOND.map((k) => op('b', k, c.b === k, WEAPONS[k].name, WEAPONS[k].note, `<img class="gi" src="${act.gunPic(k, wrap().id, [])}" alt="" />`)).join('')}</div>`],
    c: ['To throw', (c) => WEAPONS[c.c].name, (c) => `<div class="grid ops">${THROW.map((k) => op('c', k, c.c === k, WEAPONS[k].name, WEAPONS[k].note, `<img class="gi" src="art/gun_${k}.webp" alt="" />`)).join('')}</div>`],
    perks: ['Perks', (c) => c.perks.map((k) => PERKS[k].name).join(', '), (c) => `<div class="grid ops icons">${Object.keys(PERKS).map((k) => op('perks', k, c.perks.includes(k), PERKS[k].name, PERKS[k].text, ic(PERKS[k].icon))).join('')}</div>`, 'Choose three.'],
    streaks: ['Killstreaks', (c) => [...c.streaks].sort((p, q) => STREAKS[p].n - STREAKS[q].n).map((k) => STREAKS[k].n - cheap(c)).join(', '), (c) => `<div class="grid ops icons">${PICKS.map((k) => op('streaks', k, c.streaks.includes(k), STREAKS[k].name, STREAKS[k].text, `${ic(STREAKS[k].icon)}<em>${STREAKS[k].n - cheap(c)}</em>`)).join('')}</div>`, 'Choose three.'],
    camo: ['Camo', () => wrap().name, camoGrid],
  };
  const ONE = { a: PRIMARY, b: SECOND, c: THROW, fit: FITS };
  function putKit(key, v) {
    const c = cls(); if (key === 'camo') { profile.wrap = v; act.dress(); } else if (key === 'fit') c.fit = [v]; else if (ONE[key]) c[key] = v; else if (!c[key].includes(v)) c[key] = [...c[key].slice(1), v]; else { no(); return; } // a fourth takes the place of the oldest
    save(); audio.play('m_ok'); redraw(); if (ONE[key]) focus(); else { const e = $(`[data-put="${key}:${v}"]`, pageE()); if (e) e.focus({ preventScroll: true }); }
  }
  const kitItem = () => ({ id: 'kit', k: 'Class', raw: true, t: esc(cls().name), adj: (d) => { classes(profile); profile.classAt = (profile.classAt + d + 5) % 5; save(); }, go: () => open('classes') });
  const kitTurn = (d) => { classes(profile); profile.classAt = (profile.classAt + d + 5) % 5; save(); audio.play('m_slide'); draw(d); };
  const classItem = () => ({ id: 'class', k: 'Tape', t: tape().name, adj: (d) => { let t = tape(); do t = cyc(MIXTAPES, t, d); while (!tapeOpen(t)); setTape(t); }, go: () => open('class') });
  function setTape(t) { profile.mixtape = t.id; if (t.id === 'own' && !profile.custom) profile.custom = ['mural', 'echo', 'vinyl']; save(); }
  const contractSide = (c) => { const r = c.nightly ? (profile.nightly && profile.nightly.day === c.day ? profile.nightly : {}) : rec(c), ok = c.nightly || isOpen(profile, c), g = [['Finish it', 1], ...c.marks.map((m, i) => [m.text, 2 << i])];
    return `<div class="job">${pic(cover(c.map), c.name, mapOf(c.map).name, 'wide')}<div class="jobt"><p class="line">${c.line}</p>${goalList(g.map(([t, b]) => [t, r.s & b ? 'on' : '']))}<p class="best">${r.t ? `Best ${secs(r.t)}${r.p ? `, ${num(r.p)} points` : ''}` : ok ? 'Not finished yet' : c.finale ? `Opens at ${FINALE_NEED} stars` : 'Finish the one before it'}${c.nightly && profile.nightly?.streak > 1 ? `<br>${profile.nightly.streak} nights in a row` : ''}</p>${c.tape === 'throws' ? '<p class="best">You carry Rose and Vinyl</p>' : ''}</div></div>`; };
  const startContract = (c) => (c.nightly || isOpen(profile, c) ? act.contract(c) : no());
  const no = () => audio.play('m_no');

  // ---- the pages. make() is asked again after every change
  const mapPage = (set, get, put) => ({ title: 'Choose a map', items: setOf(set).map((m) => ({ id: m.id, t: m.name, on: get() === m.id, go: () => { put(m.id); save(); back(); } })), side: (it) => pic(cover(it.id), it.t, set === 'trick' && profile.sessions?.[it.id] ? `Best ${num(profile.sessions[it.id])}` : '', 'full'), look: (it) => [it.id, 1.1, null] });
  const PAGES = {
    main: { make: () => { const n = nextOpen(profile), sk = own(); return { items: [
      { id: 'trick', t: 'Trick shot', go: () => act.trick(), look: [n.map, 1, [mapOf(n.map).name, `Next: ${n.name}`]] },
      { id: 'snipers', t: 'Snipers', go: () => open('snipers'), look: [M.map, 1, [mapOf(M.map).name, KINDS[M.kind].name]] },
      { id: 'skate', t: 'Free skate', go: () => open('skate'), look: [sk ? 'lot' : K.map, 1, [sk ? sk.name : mapOf(K.map).name, K.timed && !sk ? 'Two minute run' : 'No timer']] },
      { id: 'unshot', t: 'Unshot', go: () => act.unshot(), look: ['starry', 0.55, null] }, SEP,
      { id: 'class', t: 'Create a class', go: () => open('classes'), look: ['lock', 0.8, null] },
      { id: 'callsign', t: 'Callsign', go: () => open('callsign'), look: ['plaza', 0.75, null] },
      { id: 'barracks', t: 'Barracks', go: () => open('barracks'), look: ['depot', 0.85, null] },
      { id: 'reel', t: 'Reel', go: () => open('reel'), look: ['ring', 0.8, null] }, SEP,
      { id: 'settings', t: 'Settings', go: () => open('settings'), look: ['crosswalk', 0.62, null] },
      { id: 'quit', t: 'Leave game', go: () => act.home(), look: ['tide', 0.42, null] }], side: (it) => `${idCard()}${it?.look?.[2] ? `<p class="nx"><b>${esc(it.look[2][0])}</b><span>${esc(it.look[2][1])}</span></p>` : ''}`, mark: true }; } },
    trick: { up: 'main', make: () => { const n = nextOpen(profile), t = tonight(), z = byId('z1'), zo = isOpen(profile, z), nr = profile.nightly && profile.nightly.day === t.day ? profile.nightly.s : 0; return { title: 'Trick shot', note: `${star}${total()}/${all}`, items: [
      { id: 'next', t: played(n) ? 'Next contract' : 'First contract', go: () => startContract(n), c: n },
      { id: 'contracts', t: 'Contracts', go: () => { pick = n; side = null; open('contracts'); }, c: n },
      { id: 'tonight', t: 'Tonight', go: () => startContract(t), c: t, l: stars(nr) },
      { id: 'final', t: 'The Director', off: !zo, go: () => startContract(z), c: z, l: zo ? stars(rec(z).s) : lockI },
      { id: 'session', t: 'Session', go: () => open('session'), map: yard }, SEP, classItem()],
      side: (it) => (it.c ? contractSide(it.c) : it.id === 'session' ? pic(cover(yard), mapOf(yard).name, profile.sessions?.[yard] ? `Best ${num(profile.sessions[yard])}` : '', 'full') : classBox(tape(), slotsOf(tape()))), look: (it) => [it.c ? it.c.map : it.map || 'lock', 0.95, null] }; } },
    contracts: { up: 'trick', make: () => {
      if (!pick || pick.nightly || pick.finale) pick = nextOpen(profile); if (pick.finale) pick = CONTRACTS[0]; if (!side) side = (SIDES.find((s) => sideOf(s.id).includes(pick)) || SIDES[0]).id; const sd = SIDES.find((s) => s.id === side), ok = total() >= sd.need, turn = (d) => { side = cyc(SIDES.map((s) => s.id), side, d); pick = sideOf(side)[0]; mem.contracts = 0; audio.play('m_slide'); draw(d); };
      return { title: mapOf(sd.map).name, note: ok ? '' : `${lockI} Opens at ${sd.need} stars`, tabs: `<div class="mtabs">${SIDES.map((s) => { const o = total() >= s.need, l = sideOf(s.id), got = l.reduce((q, c) => q + bits(rec(c).s || 0), 0); return `<button data-side="${s.id}" tabindex="-1" class="${s.id === side ? 'on' : ''}"><b>${s.id}</b><span>${o ? `${got}/${l.length * 3}${star}` : lockI}</span></button>`; }).join('')}</div>`,
        items: [...sideOf(side).map((c) => { const o = isOpen(profile, c); return { id: c.id, t: c.name, c, off: !o, l: o ? stars(rec(c).s) : lockI, go: () => startContract(c), adj: turn }; }), SEP, classItem()],
        side: (it) => (it.c ? contractSide(it.c) : classBox(tape(), slotsOf(tape()))), look: () => [sd.map, 1.05, null], extra: [['Q', 'LB', 'Last side', () => turn(-1)], ['E', 'RB', 'Next side', () => turn(1)]], start: Math.max(0, sideOf(side).indexOf(pick)) }; } },
    session: { up: 'trick', make: () => { const L = setOf('trick').map((m) => m.id); return { title: 'Session', items: [
      { id: 'go', t: count ? 'Start now' : 'Start session', go: () => begin(() => act.session(yard)) },
      { id: 'map', k: 'Map', t: mapOf(yard).name, adj: (d) => { yard = profile.yard = cyc(L, yard, d); save(); }, go: () => open('maps', 'trick') }, SEP, classItem()],
      side: () => lobby(BOTS.map((b) => ({ name: b.name })), pic(cover(yard), mapOf(yard).name, profile.sessions?.[yard] ? `Best ${num(profile.sessions[yard])}` : '')), look: () => [yard, 0.9, null] }; } },
    snipers: { up: 'main', make: () => { const L = setOf('snipers').map((m) => m.id), k = KINDS[M.kind], ro = createSnipers.roster(M), tm = M.kind === 'team'; return { title: 'Snipers', items: [
      { id: 'go', t: count ? 'Start now' : 'Start match', go: () => begin(() => act.match({ ...M })) },
      { id: 'map', k: 'Map', t: mapOf(M.map).name, adj: (d) => { M.map = cyc(L, M.map, d); save(); }, go: () => open('maps', 'snipers') },
      { id: 'kind', k: 'Mode', t: k.name, adj: (d) => { M.kind = cyc(Object.keys(KINDS), M.kind, d); save(); } },
      { id: 'level', k: 'Bots', t: LEVELS[M.level].name, adj: (d) => { M.level = (M.level + d + LEVELS.length) % LEVELS.length; save(); } }, SEP, kitItem()],
      side: () => lobby(ro.map((b) => ({ name: b.name, cls: tm ? `t${b.team}` : '' })).sort((a, b) => (a.cls < b.cls ? -1 : a.cls > b.cls ? 1 : 0)), pic(cover(M.map), mapOf(M.map).name, `First to ${k.limit}`)), look: () => [M.map, 0.9, null] }; } },
    maps: { make: () => (arg() === 'skate' ? mapPage('skate', () => K.map, (id) => { K.map = id; }) : arg() === 'snipers' ? mapPage('snipers', () => M.map, (id) => { M.map = id; }) : mapPage('trick', () => yard, (id) => { yard = profile.yard = id; })) },
    skate: { up: 'main', make: () => { const p = own(), m = p ? null : mapOf(K.map), L = m && LAYOUTS[m.id], r = m && record(m.id), ids = [...setOf('skate').map((q) => q.id), ...parks.all().map((q) => q.id)]; return { title: 'Free skate', items: [
      { id: 'go', t: 'Skate', go: () => (own() ? act.skatePark(own()) : act.skate(K.map, K.timed)) },
      { id: 'map', k: 'Park', raw: !!p, t: p ? esc(p.name) : m.name, adj: (d) => { K.map = cyc(ids, K.map, d); save(); }, go: () => open('maps', 'skate') },
      ...(p ? [] : [{ id: 'time', k: 'Time', t: K.timed ? 'Two minute run' : 'No timer', adj: () => { K.timed = !K.timed; save(); } }]), SEP,
      { id: 'parks', t: 'Your parks', go: () => open('parks') }, { id: 'tricks', t: 'Tricks', go: () => open('controls', 'skate') }, { id: 'finish', k: 'Camo', t: wrap().name, go: () => open('finish') }],
      side: () => (p ? pic(cover(p.theme), esc(p.name), `${plural(p.items.length, 'piece')}, ${(THEMES.find((t) => t[0] === p.theme) || THEMES[0])[1].toLowerCase()} light`, 'full') : `<div class="job">${pic(cover(m.id), m.name, '', 'wide')}<div class="jobt">${goalList(goalsFor(L).map((g) => [g.text, r.goals.includes(g.id) ? 'on' : '']))}<p class="best">${r.score ? `Best run ${num(r.score)}<br>Best combo ${num(r.combo)}<br>` : ''}${r.gaps.length} of ${L.gaps.length} gaps</p></div></div>`), look: () => [p ? 'lot' : K.map, 0.95, null] }; } },
    parks: { up: 'skate', make: () => ({ title: 'Your parks', items: [{ id: 'new', t: 'New park', go: () => { const p = parks.fresh(); parks.save(p); K.map = p.id; save(); act.edit(p); } }, SEP, ...parks.all().map((p) => ({ id: p.id, raw: true, t: esc(p.name), park: p, on: K.map === p.id, go: () => open('park', p.id) }))], side: (it) => (it.park ? pic(cover(it.park.theme), esc(it.park.name), plural(it.park.items.length, 'piece'), 'full') : pic(cover('ring'), 'New park', 'Empty lot', 'full')), look: () => ['lot', 1, null] }) },
    park: { up: 'parks', make: () => { const p = parks.get(arg()), im = pic(cover(p.theme), esc(p.name), plural(p.items.length, 'piece'), 'full'); return { title: esc(p.name), items: [{ id: 'go', t: 'Skate it', go: () => { K.map = p.id; save(); act.skatePark(p); } }, { id: 'edit', t: 'Edit park', go: () => { K.map = p.id; save(); act.edit(p); } }, SEP, { id: 'drop', t: 'Delete park', go: () => ask(`Delete ${esc(p.name)}?`, 'It cannot be brought back.', [['Keep it'], ['Delete', () => { parks.drop(p.id); if (K.map === p.id) K.map = 'pool'; save(); back(); }]]) }], side: () => im, look: () => ['lot', 1.05, null] }; } },
    classes: { up: 'main', make: () => { const c = cls(); return { title: 'Create a class', tabs: `<div class="mtabs ctabs">${classes(profile).map((q, i) => `<button data-cls="${i}" tabindex="-1" class="${i === profile.classAt ? 'on' : ''}"><b>${i + 1}</b><span>${esc(q.name)}</span></button>`).join('')}</div>`,
      items: Object.entries(KIT).map(([id, [k, t, , h]]) => ({ id, k, t: t(c), help: h, adj: ONE[id] ? (d) => { const v = nextOf(ONE[id], id === 'fit' ? c.fit[0] : c[id], d); if (id === 'fit') c.fit = [v]; else c[id] = v; save(); } : undefined, go: () => { const e = $('.side [data-first]', pageE()); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); } } })),
      side: (it) => `<div class="mk">${show3(it.id === 'b' ? c.b : c.a, it.id === 'b' ? [] : c.fit)}${KIT[it.id][2](c)}</div>`, look: () => ['lock', 0.95, null], extra: [['Q', 'LB', 'Last class', () => kitTurn(-1)], ['E', 'RB', 'Next class', () => kitTurn(1)]] }; } },
    class: { up: 'trick', make: () => ({ title: 'Tapes', items: [...MIXTAPES.map((t) => ({ id: t.id, t: t.name, tape: t, on: t.id === profile.mixtape, off: !tapeOpen(t), l: tapeOpen(t) ? '' : `<span class="ned">${t.need}${star}</span>`, go: () => { if (!tapeOpen(t)) { no(); return; } setTape(t); if (t.id === 'own') open('own'); else redraw(); } })), SEP, { id: 'finish', k: 'Camo', t: wrap().name, go: () => open('finish') }],
      side: (it) => classBox(it.tape || tape(), slotsOf(it.tape || tape())), look: () => ['lock', 0.85, null], start: MIXTAPES.indexOf(tape()) }) },
    own: { up: 'class', make: () => { const ids = Object.keys(WEAPONS), step = (i) => (d) => { const c = [...profile.custom]; let k = ids.indexOf(c[i]); do k = (k + d + ids.length) % ids.length; while (c.includes(ids[k])); c[i] = ids[k]; profile.custom = c; save(); }; return { title: 'Your own', items: ['Primary', 'Secondary', 'Equipment'].map((n, i) => ({ id: `s${i}`, k: n, t: WEAPONS[profile.custom[i]].name, adj: step(i) })), side: () => classBox(tape(), profile.custom), look: () => ['lock', 1, null] }; } },
    finish: { up: 'class', make: () => ({ title: 'Camo', items: [], side: () => `<div class="mk">${show3('mural', [])}${camoGrid()}</div>`, look: () => ['lock', 1.1, null], help: 'Choose a camo.' }) },
    callsign: { up: 'main', make: () => { const w = wearing(profile), nx = CARDS.filter((c) => !cardOpen(profile, c)).sort((a, b) => b.v(profile) / b.n - a.v(profile) / a.n).slice(0, 3); return { title: 'Callsign', items: [{ id: 'title', k: 'Title', t: cardName(w.card), go: () => open('titles') }, { id: 'emblem', k: 'Emblem', t: `<img class="mini" src="${emblem(w.emblem)}" alt="" />`, go: () => open('emblems') }, { id: 'name', k: 'Name', raw: true, t: esc(profile.name), go: () => type('Your name', profile.name, 18, (v) => { profile.name = v || 'unranked.kid'; save(); }) }, { id: 'tag', k: 'Tag', t: profile.tag ? esc(profile.tag) : 'None', go: () => type('Your tag', profile.tag || '', 4, (v) => { profile.tag = v.toUpperCase(); save(); }) }],
      side: () => `<div class="csg">${idCard()}<h4>Nearly yours</h4><ul class="chal">${nx.map(chal).join('') || '<li><p>Every card is yours.</p></li>'}</ul></div>`, look: () => ['plaza', 0.9, null] }; } },
    titles: { up: 'callsign', make: () => { const w = wearing(profile).card; return { title: 'Title', items: [], under: `<p>${CARDS.filter((c) => cardOpen(profile, c)).length} of ${CARDS.length} open</p>`, side: () => `<div class="grid cards">${CARDS.map((c) => { const o = cardOpen(profile, c); return `<button class="gc ${c.id === w ? 'on' : ''} ${o ? '' : 'off'}" data-card="${c.id}" ${c.id === w ? 'data-first' : ''} aria-label="${c.name}${o ? '' : ', locked'}" data-help="${o ? c.name : `${c.text}. ${num(Math.min(c.n, c.v(profile)))} of ${num(c.n)}.`}"><img src="${plate(c.id)}" alt="" />${o ? '' : lockI}</button>`; }).join('')}</div>`, look: () => ['plaza', 1.1, null], help: 'Choose a card.' }; } },
    emblems: { up: 'callsign', make: () => { const w = wearing(profile).emblem; return { title: 'Emblem', items: [], under: `<p>${EMBLEMS.filter((e) => emblemOpen(profile, e)).length} of ${EMBLEMS.length} open</p>`, side: () => `<div class="grid embs">${EMBLEMS.map((e) => { const o = emblemOpen(profile, e); return `<button class="gc ${e.id === w ? 'on' : ''} ${o ? '' : 'off'}" data-emb="${e.id}" ${e.id === w ? 'data-first' : ''} aria-label="Emblem ${e.id}${o ? '' : ', locked'}" data-help="${o ? 'Wear this one.' : `Opens at level ${e.level}. You are level ${profile.level}.`}"><img src="${emblem(e.id)}" alt="" />${o ? '' : `<i>${e.level}</i>`}</button>`; }).join('')}</div>`, look: () => ['plaza', 1.1, null], help: 'Choose an emblem.' }; } },
    barracks: { up: 'main', make: () => { const st = profile.stats || {}, r = rankOf(profile.level); return { title: 'Barracks', items: [{ id: 'rank', t: 'Rank', help: 'A level for a match won, a contract, a session, or 8,000 points.' }, { id: 'record', t: 'Record' }, { id: 'chal', t: 'Challenges', help: 'Each one opens a title card.' }, { id: 'yards', t: 'Bests' }, { id: 'shots', t: 'Best shots', go: () => open('reel') }],
      side: (it) => (it.id === 'rank' ? `<div class="rank"><div class="rb">${badge(r.i)}</div><div class="rt"><h3>${r.name}</h3><p>Level ${profile.level}</p>${bar(r.next ? r.step / 5 : 1, 5)}<p class="best">${r.next ? `${plural(6 - r.step, 'level')} to ${r.next}` : 'The top of the ladder'}</p></div><ol class="ranks">${RANKS.map((n, i) => `<li class="${i < r.i ? 'had' : i === r.i ? 'on' : ''}">${badge(i)}<span>${n}</span></li>`).join('')}</ol></div>`
        : it.id === 'record' ? `<div class="two">${table([['Cameras down', st.kills || 0], ['Widest spin', `${st.spin || 0}°`], ['Longest shot', `${st.far || 0} m`], ['Stars', `${total()}/${all}`], ['Hidden tapes', `${(profile.tapes || []).length}/${setOf('trick').length * 3}`], ['Best in Unshot', store.get('unshot', 0) || 0]])}${table([['Snipers matches', st.matches || 0], ['Won', st.wins || 0], ['Kills', st.bots || 0], ['Deaths', st.deaths || 0], ['Kills for each death', ((st.bots || 0) / Math.max(1, st.deaths || 0)).toFixed(2)], ['Skate runs', profile.rides || 0]])}</div>`
        : it.id === 'chal' ? `<ul class="chal all">${CARDS.filter((c) => c.n).map(chal).join('')}</ul>`
        : it.id === 'yards' ? `<div class="two"><div><h4>Sessions</h4>${table(setOf('trick').map((m) => [m.name, profile.sessions?.[m.id] || 0]))}</div><div><h4>Skate runs</h4>${table(setOf('skate').map((m) => [m.name, record(m.id).score]))}</div></div>`
        : reel().length ? `<div class="shots">${reel().slice(0, 6).map((c) => `<figure class="pic"><img src="${c.thumb}" alt="" /><figcaption><b>${esc(c.title)}</b><span>${num(c.score)} points</span></figcaption></figure>`).join('')}</div>` : '<div class="none"><h3>No clips yet</h3><p>Keep one after a good shot.</p></div>'), look: () => ['depot', 0.9, null] }; } },
    reel: { up: 'main', make: () => { const l = reel(); return { title: 'Reel', items: l.map((c) => ({ id: c.id, t: esc(c.title), clip: c, go: () => act.watch(c.id) })), side: (it) => (it && it.clip ? `<div class="clip">${pic(it.clip.thumb || cover(it.clip.map), esc(it.clip.title), esc(it.clip.sub), 'full')}<div class="btns"><button class="btn" data-watch="${it.clip.id}">Watch</button>${canFilm() ? `<button class="btn" data-film="${it.clip.id}">Save video</button>` : ''}<button class="btn" data-drop="${it.clip.id}">Delete</button><span>${num(it.clip.score)} points</span></div></div>` : '<div class="none"><h3>No clips yet</h3><p>Hit something in the air, then choose Keep clip.</p></div>'), look: () => ['ring', 0.9, null] }; } },
    settings: { up: 'main', make: () => { const rg = (k, t, a, b, s, get, set, u = '') => ({ id: k, t, v: `<input type="range" tabindex="-1" data-s="${k}" min="${a}" max="${b}" step="${s}" value="${get()}" style="--k:${(get() - a) / (b - a) * 100}%" /><b>${s < 1 ? get().toFixed(2) : get()}${u}</b>`, adj: (d) => { set(+Math.max(a, Math.min(b, get() + d * s * (k === 'look' ? 2 : 1))).toFixed(2)); }, set }), put = (k) => (v) => { settings[k] = v; saveSettings(); audio.levels(); }, fl = (k, t, help) => ({ id: k, t, help, v: `<span class="sw ${settings[k] ? 'on' : ''}">${settings[k] ? 'On' : 'Off'}</span>`, adj: () => { settings[k] = !settings[k]; saveSettings(); } });
      return { title: 'Settings', opts: true, items: [{ id: 'name', t: 'Name', v: `<span>${esc(profile.name)}</span>`, go: () => type('Your name', profile.name, 18, (v) => { profile.name = v || 'unranked.kid'; save(); }) },
        rg('look', 'Look speed', 0.1, 5, 0.05, () => T.SENS, (v) => { T.SENS = v; saveTune(); }), rg('fov', 'Field of view', 65, 105, 1, () => settings.fov, put('fov'), '°'), rg('sound', 'Sound', 0, 100, 5, () => settings.sound, put('sound')), rg('music', 'Music', 0, 100, 5, () => settings.music, put('music')),
        fl('motion', 'Camera movement', 'Shake, tilt and flashes.'), fl('invert', 'Look up is down'), SEP, { id: 'controls', t: 'Controls', go: () => open('controls') }, { id: 'feel', t: 'Movement feel', go: () => act.feel() }], side: () => '', look: () => ['crosswalk', 0.7, null] }; } },
    controls: { up: 'settings', make: () => { const l = { match: CON.flatMap((r) => (r[0] === 'Slide' ? [['Run', 'Hold [Shift]', 'Click [Left stick]'], ['Slide', '[C] while running', '[X] or [B]']] : [r])), foot: [...CON.slice(0, 6), ...RIDE, ...CON.slice(6).filter((r) => !['Scores', 'Killstreaks', 'Tactical nuke'].includes(r[0]))], skate: TRICKS, unshot: UN }; return { title: 'Controls', items: [['match', 'Snipers', 'Wood lets a bullet through, brass sends it back.'], ['foot', 'Trick shot', 'Wood lets a bullet through, brass sends it back.'], ['skate', 'Free skate', ''], ['unshot', 'Unshot', 'Three misses jam the tape.']].map(([id, t, help]) => ({ id, t, help })), side: (it) => `<div class="cons">${l[it.id].map(([a, k, p]) => { const v = pad.active ? p : k; return v ? `<div><span>${a}</span><span>${keys(v)}</span></div>` : ''; }).join('')}</div>`, look: () => ['crosswalk', 0.8, null], start: Math.max(0, ['match', 'foot', 'skate', 'unshot'].indexOf(arg())) }; } },
    pause: { make: () => { const r = info.run, g = r ? [['Finish it', false], ...r.c.marks.map((m) => [m.text, m.dead && m.dead(r)])].map(([t, d]) => [t, d ? 'dead' : '']) : (info.goals || []).map(([t, on]) => [t, on ? 'on' : '']), map = info.map || null; return { title: 'Paused', items: [
      { id: 'resume', t: 'Resume', go: () => act.resume() }, { id: 'again', t: 'Restart', go: () => act.again() }, ...(info.edit ? [{ id: 'edit', t: 'Edit park', go: () => act.editpark() }] : []), SEP,
      { id: 'settings', t: 'Settings', go: () => open('settings') }, { id: 'controls', t: 'Controls', go: () => open('controls', info.ctrl) }, SEP,
      ...(info.ctrl === 'unshot' ? [] : [{ id: 'leave', t: r ? 'Leave the contract' : info.leave || 'End the session', help: r ? 'It does not count.' : '', go: () => act.leave() }]), { id: 'quit', t: 'Main menu', help: 'It does not count.', go: () => act.quit() }],
      side: () => `<div class="paus">${map && MAPS.some((m) => m.id === map && m.set !== 'own') ? `<figure class="tac"><img src="art/map_${map}.jpg" alt="" /></figure>` : ''}<div><h3>${esc(r ? r.c.name : info.title || 'Session')}</h3>${r || info.line ? `<p>${r ? r.c.line : info.line}</p>` : ''}${g.length ? goalList(g) : ''}</div></div>` }; } },
    results: { make: () => results() },
    swap: { make: () => ({ title: swap.why === 'full' ? 'The reel is full' : 'No room left', under: `<p>${swap.why === 'full' ? '' : swap.tried ? 'That one was too small. ' : 'The browser is out of space. '}Which one goes to make room for ${esc(swap.clip.title)}?</p>`, items: swap.list.map((c) => ({ id: c.id, t: esc(c.title), clip: c, go: () => { const p = swap.pick; back(); p(c.id); } })), side: (it) => pic(it.clip.thumb || cover(it.clip.map), esc(it.clip.title), `${num(it.clip.score)} points`, 'full') }) },
  };
  const played = (n) => n !== CONTRACTS[0] || total() > 0;
  const chal = (c) => { const v = Math.min(c.n, c.v(profile)), ok = v >= c.n; return `<li class="${ok ? 'on' : ''}"><img src="${plate(c.id)}" alt="" /><div><b>${c.name}</b><span>${c.text}</span>${bar(v / c.n)}</div><i>${ok ? 'Done' : c.n > 1 ? `${num(v)}/${num(c.n)}` : ''}</i></li>`; };

  // ---- after a match
  function results() {
    const c = res.contract, tail = [...(res.clip ? [{ id: 'clip', t: 'Watch the killcam', go: () => act.result('clip') }, { id: 'keep', t: res.clip.kept ? 'In the reel' : 'Keep clip', off: !!res.clip.kept, go: () => (res.clip.kept ? no() : act.result('keep')) }] : []), SEP, { id: 'back', t: res.unshot ? 'Main menu' : c ? 'Contracts' : 'Back to the lobby', go: () => act.result('back') }], again = (t) => ({ id: 'again', t, go: () => act.result('again') });
    if (res.match) { const m = res.match, ord = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']; return { title: m.draw ? 'Draw' : m.won ? 'Victory' : m.teams ? 'Defeat' : `${ord[m.place - 1]} place`, tone: m.won ? 'win' : m.draw ? '' : 'loss', items: [again('Rematch'), ...tail], side: () => `<div class="after"><div class="ah"><b>${res.map.name}</b><span>${KINDS[m.kind].name}, ${LEVELS[m.level].name.toLowerCase()} bots</span></div>${board(profile, m.rows, { teams: m.teams, score: m.teams })}</div>` }; }
    if (res.skate) return { title: res.own ? 'Run over' : info.best ? 'New best run' : 'Run over', tone: info.best ? 'win' : '', items: [again('Skate again'), ...tail], side: () => `<div class="after"><div class="ah"><b>${esc(res.name)}</b><span>Free skate</span></div><h2>${num(res.score)}</h2>${res.own ? '' : `<p class="best">Best run ${num(Math.max(res.best, res.score))}. Best combo ${num(res.combo)}.</p>${goalList(res.goals.map((g) => [g.text, g.ok ? 'on' : '']))}`}</div>` };
    if (res.unshot) return { title: res.jam ? 'The tape jammed' : 'It never happened', tone: res.jam ? 'loss' : 'win', items: [again('Again'), ...tail], side: () => `<div class="after"><div class="ah"><b>Unshot</b><span>${res.jam ? `${res.left} seconds from the start` : 'All the way back'}</span></div><h2>${num(res.score)}</h2><p class="best">${res.isBest ? 'Your best' : `Best ${num(res.best)}`}</p>${table([['Shots taken back', res.caught], ['Clean', res.clean]])}</div>` };
    if (c) { const goals = [['Finish it', 1], ...c.marks.map((m, i) => [m.text, 2 << i])], nx = !c.nightly && res.done ? CONTRACTS[CONTRACTS.indexOf(c) + 1] : null, can = nx && isOpen(profile, nx); info.next = can ? nx : null;
      return { title: res.done ? 'Contract complete' : res.failed, tone: res.done ? 'win' : 'loss', items: [...(can ? [{ id: 'next', t: 'Next contract', help: nx.name, go: () => act.result('next') }] : []), again(res.done ? 'Run it again' : 'Try again'), ...tail], side: () => `<div class="after"><div class="ah"><b>${c.name}</b><span>${c.nightly ? 'Tonight' : c.finale ? 'Finale' : `Side ${c.id[0].toUpperCase()}`}, ${mapOf(c.map).name}</span></div>${stars(res.stars, 'huge')}${goalList(goals.map(([t, b]) => [t, res.stars & b ? 'on' : info.before & b ? 'had' : '']))}${res.done ? table([['Time', secs(res.time)], ...(res.was ? [[res.time < res.was ? 'Faster by' : 'Behind your best by', secs(Math.abs(res.was - res.time))]] : []), ['Points', res.score]]) : ''}</div>` }; }
    const at = res.rows.findIndex((r) => r.me), top = res.rows.slice(0, 10), show = at < 10 ? top : [...top.slice(0, 9), res.rows[at]];
    return { title: info.best ? 'New best' : 'Session over', tone: info.best ? 'win' : '', items: [again('Again'), ...tail], side: () => `<div class="after"><div class="ah"><b>${res.map.name}</b><span>${info.best ? 'Your best here' : `Best ${num(info.was)}`}</span></div><section class="bd"><div class="bh"><span>Session</span><i>Points</i></div><ul>${show.map((r) => row(person(profile, r.me ? '' : r.name), { card: false, cells: `<span class="c w">${num(r.score)}</span>` })).join('')}</ul></section></div>` };
  }

  // ---- drawing a page
  const arg = () => stack.at(-1)?.arg, real = () => items.filter((i) => !i.sep);
  const itemHTML = (it, i) => (it.sep ? '<hr />' : `<div class="it ${it.off ? 'off' : ''} ${it.k && it.adj ? 'adj' : ''} ${it.on ? 'has' : ''} ${it.raw ? 'raw' : ''} ${it.v !== undefined ? 'val' : ''}" role="button" tabindex="0" data-i="${i}">${it.l ? `<span class="l">${it.l}</span>` : ''}${it.k ? `<i>${it.k}</i>` : ''}${it.k && it.adj ? `<span class="ar">‹</span><b>${it.t}</b><span class="ar">›</span>` : `<b>${it.t}</b>`}${it.v !== undefined ? `<span class="v">${it.v}</span>` : ''}</div>`);
  function draw(dir = 1) {
    const at = stack.at(-1); page = PAGES[at.id]; view = page.make(); items = view.items || []; const n = real().length, m = mem[at.id]; sel = Math.max(0, Math.min(n - 1, m ?? view.start ?? 0));
    const old = pageE(); if (old && dir) { $$('.pg.out', box).forEach((e) => e.remove()); old.classList.add('out'); old.inert = true; setTimeout(() => old.remove(), 220); } else box.innerHTML = '';
    let k = -1; const el = document.createElement('div'); el.className = `pg pg-${at.id} ${view.opts ? 'opts' : ''} ${view.tone || ''} ${dir > 0 ? 'in' : dir < 0 ? 'inb' : ''}`;
    el.innerHTML = `<div class="col">${view.mark ? `<header class="top">${MARK}</header>` : `<header><h1>${view.title}</h1>${view.note ? `<p>${view.note}</p>` : ''}</header>`}${view.tabs || ''}<nav class="list">${items.map((it) => itemHTML(it, it.sep ? 0 : ++k)).join('')}</nav>${view.under ? `<div class="under">${view.under}</div>` : ''}</div><div class="side"></div>`;
    box.appendChild(el); sideHTML = null; root.dataset.page = at.id; foot(); select(sel, false); if (up) focus();
  }
  /** the same page again, with what changed, no slide */
  function redraw() { const at = stack.at(-1); if (!at) return; view = PAGES[at.id].make(); items = view.items || []; const el = pageE(); let k = -1; $('.list', el).innerHTML = items.map((it) => itemHTML(it, it.sep ? 0 : ++k)).join(''); const u = $('.under', el); if (u && view.under) u.innerHTML = view.under; const h = $('h1', el); if (h) h.innerHTML = view.title; const nt = $('header p', el); if (nt && view.note) nt.innerHTML = view.note; sel = Math.min(sel, Math.max(0, real().length - 1)); const inSide = document.activeElement && $('.side', el).contains(document.activeElement); select(sel, false); if (!inSide) focus(); foot(); }
  const pageE = () => $('.pg:not(.out)', box), itE = (i) => $(`.it[data-i="${i}"]`, pageE());
  function select(i, sound = true) {
    const l = real(); if (l.length) { sel = i; mem[stack.at(-1).id] = i; $$('.it', pageE()).forEach((e) => e.classList.toggle('sel', +e.dataset.i === i)); }
    const it = l[sel]; if (sound) audio.play('m_move'); help((it && it.help) || view.help || '');
    const s = view.side ? view.side(it) : ''; if (s !== sideHTML) { const el = $('.side', pageE()), first = sideHTML === null; sideHTML = s; el.innerHTML = s; if (!first) { el.classList.remove('sw'); void el.offsetWidth; el.classList.add('sw'); } drawCount(); }
    const lk = it && it.look ? it.look : view.look ? view.look(it || {}) : null; if (lk && !over()) sat.look(lk[0], lk[1], lk[2], stack.at(-1).id === 'main' ? 0.62 : 0.66);
  }
  const help = (t) => { if (helpE.dataset.t !== t) { helpE.dataset.t = t; helpE.textContent = t; } };
  const over = () => root.classList.contains('over');
  function foot() { const l = pop ? [['Enter', 'A', 'Select', () => press()], ...(pop.lock ? [] : [['Esc', 'B', 'Back', () => back()]])] : [...(view.extra || []), ['Enter', 'A', count ? 'Start now' : 'Select', () => press()], ...(stack.length > 1 || over() || count ? [['Esc', 'B', count ? 'Cancel' : stack.at(-1).id === 'pause' ? 'Resume' : 'Back', () => back()]] : [])]; keyE.innerHTML = l.map(([k, p, t], i) => `<button tabindex="-1" data-f="${i}">${pad.active ? `<kbd class="pd ${p}">${p}</kbd>` : `<kbd>${k}</kbd>`}${t}</button>`).join(''); keyE._l = l; }
  function focus() { const e = pop ? $('[data-first]', popE) || $('.it, input', popE) : itE(sel) || $('.side [data-first]', pageE()) || $('.side button', pageE()); if (e) e.focus({ preventScroll: true }); if (e && !pop) { const s = e.closest('.list, .grid'); if (s) e.scrollIntoView({ block: 'nearest' }); } }

  // ---- going around
  function open(id, a) { if (count) stop(); audio.play('m_slide'); stack.push({ id, arg: a }); delete mem[id]; draw(1); }
  function back() {
    if (pop) { audio.play('m_back'); const p = pop; closePop(); if (p.esc) p.esc(); return; } if (count) { audio.play('m_back'); stop(); return; } if (act.feelOpen()) { act.feel(false); return; }
    const at = stack.at(-1); if (!at) return; if (at.id === 'pause') { audio.play('m_back'); act.resume(); return; } if (at.id === 'results') { audio.play('m_back'); act.result('back'); return; }
    if (stack.length < 2) { const l = real().length - 1; if (sel !== l) { select(l); focus(); } return; } audio.play('m_back'); stack.pop(); draw(-1);
  }
  /** straight to a page, with the way back that belongs to it */
  function jump(id, a) { stop(); const l = [{ id, arg: a }]; let q = PAGES[id].up; while (q) { l.unshift({ id: q }); q = PAGES[q].up; } stack = l; closePop(true); show(true); draw(stack.length > 1 ? 1 : 0); }
  function show(v, game = false) { up = v; root.classList.toggle('active', v); root.classList.toggle('over', v && game); sat.show(v && !game); document.body.classList.toggle('menu-up', v); }
  function hide() { stop(); up = false; closePop(true); stack = []; box.innerHTML = ''; page = null; show(false); }
  function press() {
    if (pop) { const e = document.activeElement; if (e && popE.contains(e)) { if (e.matches('input')) pop.items[0][1] && done(pop.items[0]); else e.click(); } else focus(); return; }
    const e = document.activeElement; if (e && pageE() && pageE().contains(e)) e.click(); else focus();
  }
  function run(it) { if (!it) return; if (it.go) { if (!it.off) audio.play('m_ok'); it.go(); } else if (it.adj) { audio.play('m_ok'); it.adj(1); redraw(); } }
  function move(dx, dy) {
    if (pop) { const l = $$('input, .it', popE), i = l.indexOf(document.activeElement), n = l[(i + (dy || dx) + l.length) % l.length]; if (n) { n.focus(); audio.play('m_move'); } return; }
    const P = pageE(); if (!P) return; const S = $('.side', P), cur = document.activeElement, l = real(), f = $$('button:not([disabled])', S).filter((e) => e.offsetParent);
    if (!S.contains(cur)) {
      if (!l.length) { focus(); return; }
      if (dy) { const n = (sel + dy + l.length) % l.length; select(n); focus(); } else if (l[sel].adj) { audio.play('m_move'); const s = stack.length; l[sel].adj(dx); if (stack.length === s && stack.at(-1).id !== 'contracts' || !l[sel].c) redraw(); } else if (dx > 0 && f.length) { ($('[data-first]', S) || f[0]).focus(); audio.play('m_move'); }
      return;
    }
    const a = cur.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2; let best = null, bd = 1e9;
    for (const e of f) { if (e === cur) continue; const b = e.getBoundingClientRect(), x = Math.max(b.left, Math.min(cx, b.right)) - cx, y = Math.max(b.top, Math.min(cy, b.bottom)) - cy, along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (along < 3) continue; const d = along + off * 2.6; if (d < bd) { bd = d; best = e; } }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); audio.play('m_move'); } else if (dx < 0 && l.length) { focus(); audio.play('m_move'); help(l[sel].help || ''); }
  }

  // ---- the countdown before a match
  function begin(go) { if (count) { const g = count.go; stop(true); audio.play('m_go'); g(); return; } count = { n: 5, t: 0, go }; act.capture(); audio.play('m_count'); redraw(); drawCount(); }
  function stop(quiet) { if (!count) return; count = null; if (!quiet) { act.release(); if (stack.length) redraw(); drawCount(); } }
  function drawCount() { const e = $('#count'); if (!e) return; e.className = count ? 'on' : ''; const t = count ? `Starts in <span>${count.n}</span>` : 'Players'; if (e.innerHTML !== t) e.innerHTML = t; }
  document.addEventListener('pointerlockchange', () => { if (count && count.held && !document.pointerLockElement) { audio.play('m_back'); stop(true); redraw(); drawCount(); } else if (count && document.pointerLockElement) count.held = true; });
  window.addEventListener('mousedown', () => { if (count && document.pointerLockElement) begin(); }, true);

  // ---- a question, or a word to type
  function ask(title, text, list, o = {}) { pop = { items: list, ...o }; popE.innerHTML = `<div class="box" role="dialog" aria-modal="true"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${o.input ? `<input type="text" maxlength="${o.input[1]}" value="${esc(o.input[0])}" spellcheck="false" autocomplete="off" data-first />` : ''}<nav class="list">${list.map(([t], i) => `<div class="it" role="button" tabindex="0" data-p="${i}" ${!i && !o.input ? 'data-first' : ''}><b>${t}</b></div>`).join('')}</nav></div>`; popE.classList.add('on'); foot(); focus(); const q = $('input', popE); if (q) q.select(); }
  const type = (title, v, n, set) => ask(title, '', [['Done', (t) => set(t.trim().slice(0, n))], ['Cancel']], { input: [v, n] });
  function done(it) { audio.play('m_ok'); const f = $('input', popE), t = f ? f.value : ''; closePop(true); if (it[1]) it[1](t); if (stack.length) redraw(); }
  function closePop(quiet) { pop = null; popE.classList.remove('on'); popE.innerHTML = ''; if (!quiet && stack.length) { foot(); focus(); } }

  // ---- the strip that drops in: a challenge done, a card opened, a new rank
  const line = []; let lineT = 0;
  function announce(o) { line.push(o); }
  function strip(dt) { if (lineT > 0) { lineT -= dt; if (lineT <= 0.25) splashE.classList.remove('on'); return; } if (!line.length || document.querySelector('#killcam.active')) return; const o = line.shift(); lineT = o.rank ? 4.4 : 3.6; splashE.className = o.rank ? 'rk' : ''; splashE.innerHTML = `<span class="ic">${o.icon}</span><div><i>${o.head}</i><b>${o.title}</b>${o.sub ? `<span>${o.sub}</span>` : ''}</div><u></u>`; void splashE.offsetWidth; splashE.classList.add('on'); audio.play(o.rank ? 'm_rank' : 'm_strip'); }

  // ---- the loading picture. `work` blocks the page for a moment, so the bar is moved by the compositor
  const loadE = $('#load');
  async function loading(map, name, mode, work) {
    act.wait(true); $('img', loadE).src = cover(map); $('h2', loadE).textContent = name; $('.lm', loadE).textContent = mode; loadE.className = 'on';
    const nap = (ms) => new Promise((r) => setTimeout(r, ms)), drawn = () => Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), nap(160)]);
    await nap(900); try { work(); } catch (e) { console.error(e); } // the clock of a match starts here, so nothing slow comes after it
    loadE.classList.add('full'); await drawn(); loadE.classList.add('gone'); act.wait(false); setTimeout(() => { if (loadE.classList.contains('gone')) loadE.className = ''; }, 520);
  }

  // ---- hands
  root.addEventListener('click', (e) => {
    const g = (k) => e.target.closest(`[data-${k}]`); let q;
    if ((q = g('p'))) { done(pop.items[+q.dataset.p]); return; } if (pop && !g('f')) return;
    if ((q = g('f'))) { const f = keyE._l[+q.dataset.f]; f && f[3](); return; }
    if ((q = g('side'))) { side = q.dataset.side; pick = sideOf(side)[0]; mem.contracts = 0; audio.play('m_slide'); draw(1); return; }
    if ((q = g('card'))) { const c = CARDS.find((x) => x.id === q.dataset.card); if (!cardOpen(profile, c)) { no(); return; } profile.card = c.id; save(); audio.play('m_ok'); back(); return; }
    if ((q = g('emb'))) { const c = EMBLEMS.find((x) => x.id === q.dataset.emb); if (!emblemOpen(profile, c)) { no(); return; } profile.emblem = c.id; save(); audio.play('m_ok'); back(); return; }
    if ((q = g('cls'))) { const d = +q.dataset.cls - profile.classAt; if (d) kitTurn(d); return; } if ((q = g('put'))) { putKit(...q.dataset.put.split(':')); return; }
    if ((q = g('watch'))) { audio.play('m_ok'); act.watch(q.dataset.watch); return; } if ((q = g('film'))) { audio.play('m_ok'); act.film(q.dataset.film); return; }
    if ((q = g('drop'))) { const id = q.dataset.drop; ask('Delete this clip?', 'It cannot be brought back.', [['Keep it'], ['Delete', () => { act.drop(id); }]]); return; }
    if (e.target.matches('input')) return; if ((q = g('i'))) { const i = +q.dataset.i; if (i !== sel) select(i, false); run(real()[i]); }
  });
  root.addEventListener('mousemove', (e) => { if (!e.movementX && !e.movementY || count && document.pointerLockElement) return; const q = e.target.closest('.it, .side button'); if (!q || q === document.activeElement || document.activeElement.matches('input[type=text]')) return; if (q.dataset.i !== undefined && +q.dataset.i !== sel) select(+q.dataset.i); else if (q.dataset.i === undefined) audio.play('m_move'); q.focus({ preventScroll: true }); });
  root.addEventListener('focusin', (e) => { const h = e.target.closest('[data-help]'); if (h) help(h.dataset.help); const p = e.target.closest('[data-put]'), im = p && $('.gunp', pageE()); if (im) { const [k, v] = p.dataset.put.split(':'), c = cls(), pic = k === 'camo' ? act.gunPic(stack.at(-1).id === 'finish' ? 'mural' : c.a, v, stack.at(-1).id === 'finish' ? [] : c.fit) : k === 'fit' ? act.gunPic(c.a, wrap().id, [v]) : k === 'a' ? act.gunPic(v, wrap().id, c.fit) : k === 'b' ? act.gunPic(v, wrap().id, []) : ''; if (pic) im.src = pic; } });
  root.addEventListener('input', (e) => { const k = e.target.dataset.s; if (!k) return; const it = items.find((x) => x.id === k), v = +e.target.value; it.set(v); e.target.style.setProperty('--k', `${(v - e.target.min) / (e.target.max - e.target.min) * 100}%`); e.target.nextElementSibling.textContent = `${k === 'look' ? v.toFixed(2) : v}${k === 'fov' ? '°' : ''}`; });
  root.addEventListener('change', (e) => { if (e.target.dataset.s === 'sound') audio.play('kill', {}); if (e.target.dataset.s) focus(); });
  window.addEventListener('keydown', (e) => {
    if (!up || act.busy() || performance.now() < openT) return; const text = e.target.matches && e.target.matches('input[type=text]'), D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, W = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }, d = D[e.key] || (!text && W[e.code]);
    if (act.feelOpen()) { if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); back(); } return; }
    if (d && !(text && d[0])) { e.preventDefault(); move(...d); }
    else if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); back(); }
    else if ((e.key === 'Enter' || (e.key === ' ' && !text)) && !e.repeat) { e.preventDefault(); press(); }
    else if (e.code === 'KeyP' && !e.repeat && !text && stack.at(-1)?.id === 'pause') act.resume();
    else if ((e.code === 'KeyQ' || e.code === 'KeyE') && !text && !e.repeat && !pop && view?.extra) view.extra[e.code === 'KeyE' ? 1 : 0][3]();
    else if (e.key === 'Tab') { e.preventDefault(); move(0, e.shiftKey ? -1 : 1); }
  });
  let padWas = false, stickT = 0;
  function padMenu(dt = 1 / 60) {
    if (pad.active !== padWas) { padWas = pad.active; if (up && view) { foot(); if (stack.at(-1).id === 'controls') redraw(); } } if (!up || act.busy()) return; const h = pad.hit; pad.hit = {}; if (performance.now() < openT) return; // a press the menu has read is spent: the game must not see it too
    if (act.feelOpen()) { if (h.b || h.start) back(); return; } if (h.start && stack.at(-1)?.id === 'pause') { act.resume(); return; }
    stickT -= dt; let sx = 0, sy = 0; if (Math.max(Math.abs(pad.mx), Math.abs(pad.my)) > 0.55) { if (stickT <= 0) { stickT = stickT < -0.3 ? 0.34 : 0.13; if (Math.abs(pad.my) > Math.abs(pad.mx)) sy = pad.my > 0 ? -1 : 1; else sx = Math.sign(pad.mx); } } else stickT = -1;
    if (h.up || sy < 0) move(0, -1); if (h.down || sy > 0) move(0, 1); if (h.left || sx < 0) move(-1, 0); if (h.right || sx > 0) move(1, 0); if (h.a) press(); if (h.b) back(); if ((h.lb || h.rb) && !pop && view?.extra) view.extra[h.rb ? 1 : 0][3]();
  }
  const CON = [['Move', '[W] [A] [S] [D]', '[Left stick]'], ['Look', '[Mouse]', '[Right stick]'], ['Quickscope', '[E] or tap [right mouse]', '[RB]'], ['Aim, fire', 'Hold [right mouse], [left mouse]', '[LT] [RT]'], ['Jump, double jump', '[Space] [Space]', '[A] [A]'], ['Slide', '[C] while running', '[B]'], ['Wall run', 'Hold [W] into it', 'Push forward'], ['Climb up', '[Space] when it asks', '[A]'], ['Run, snipers', 'Hold [Shift]', 'Press [left stick]'], ['Swap', '[1] [2] [3] [Q]', '[LB]'], ['Knife trick, sometimes', 'Swap, then straight back', 'Same'], ['Reload, flourish', '[R] [F]', '[Y] [Up]'], ['Killstreaks', '[4] [5] [6]', '[Left] [Down] [Right]'], ['Tactical nuke', '[7]', '[Up]'], ['Scores', 'Hold [Tab]', '[View]'], ['Large map', '[M]', 'Press [right stick]'], ['Pause', '[Esc]', '[Menu]'], ['Sound off, in menus', '[M]', '']];
  const RIDE = [['Board', '[Shift] while running', '[X]'], ['Ollie, kickflip', '[Shift] [Shift]', '[X] [X]'], ['Kick out', '[Space] in the air', '[A]'], ['Grind', 'Land on a rail', 'Land on a rail']]; // trick shot only, Snipers is on foot
  const TRICKS = [['Push, brake', '[W] [S]', '[Left stick]'], ['Turn, spin in the air', '[A] [D]', '[Left stick]'], ['Ollie', 'Hold and let go [Space]', '[A]'], ['Flip', '[J] or click, with a direction', '[X]'], ['Grab', 'Hold [K] or right click', '[B]'], ['Grind, wallride', '[L] or [F] in the air', '[Y]'], ['Manual', '[Shift]', '[LT]'], ['Revert, after a ramp', '[E]', '[RB]'], ['Balance', '[A] [D] on a rail, [W] [S] in a manual', '[Left stick]'], ['Special, bar full', '[J] and [K] together', '[X] and [B]'], ['Over the lip', '[W] in the air off a ramp', 'Push forward'], ['Mark a spot, go back to it', '[T] [R]', '[View]']];
  const UN = [['Move', '[A] [D]', '[Left stick]'], ['Jump, twice', '[W] or [Space]', '[A]'], ['Drop through a ledge', '[S]', ''], ['Point the barrel', '[Mouse]', '[Right stick]']];

  return {
    open: jump, push: open, back, hide, focusFirst: focus, padMenu, announce, loading, star, move, press, redraw,
    openPause(i) { info = i; openT = performance.now() + 60; /* the key that paused is not also the key that goes back */ stack = [{ id: 'pause' }]; mem = {}; closePop(true); show(true, true); draw(1); }, endPause() { if (stack[0]?.id === 'pause') hide(); },
    results(r, i) { openT = performance.now() + 650; /* a jump or a skip pressed at the last moment chooses nothing */ res = r; info = i; stack = [{ id: 'results' }]; mem = {}; closePop(true); show(true, true); draw(1); $$('.stars.huge i.on', pageE()).forEach((e, k) => { e.style.animationDelay = `${0.3 + k * 0.28}s`; setTimeout(() => up && audio.play('star', { k }), 300 + k * 280); }); },
    again() { stack = [{ id: 'results' }]; show(true, true); draw(1); }, openSwap(list, clip, why, tried, fn) { swap = { list, clip, why, tried, pick: fn }; if (stack.at(-1)?.id === 'swap') draw(1); else open('swap'); }, kept() { redraw(); },
    choose(c) { pick = c; side = null; }, ask,
    frame(dt) { sat.frame(dt); strip(dt); if (count) { count.t += dt; if (count.t >= 1) { count.t -= 1; count.n--; if (count.n <= 0) { const g = count.go; stop(true); audio.play('m_go'); g(); } else { audio.play('m_count'); drawCount(); } } } },
    get at() { return stack.at(-1)?.id || null; }, get up() { return up; }, get counting() { return count ? count.n : 0; }, get sel() { return real()[sel]?.id; }, get items() { return real(); }, get pop() { return !!pop; },
  };
}
