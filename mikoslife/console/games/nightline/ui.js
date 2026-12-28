// NIGHTLINE: every screen that is not driving. One rule for all of them: arrows move, Enter chooses, Esc goes back one step.
import { G, fmt, money, ORD } from './g.js';
import { CARS, PARTS, LEVELS, FIELDS, SKY_CHOICES, SWATCHES, LAMPS, HORNS, RIVALS, TURFS, lookOf, writeSave, loadSave, SAVE_KEY } from './data.js';
import { FINISHES, TONES, WRAPS } from './paint.js';
import { KITS, WHEELS, TINT_NAMES } from './body.js';
import { TRACKS } from './tracks.js';
import { CITY_ROUTES } from './cityroutes.js';
import { punkResults } from './punk.js';
import { MAPS, routeOf, timeKey, startRace, isLoop } from './race.js';
import { startFree, startSpot } from './free.js';
import { fitted, fitPart, seasonDone } from './career.js';
import { endSession } from './drive.js';
import { beginEnding } from './ending.js';
import { INK, PAPER, PLATE, road, wee } from './hand.js';
import { STOPS, LAST, ALL, stopOf, tourCfg, goalText, stampsAt, stamps, printed, isOpen, nextStop, wrapsOpen, nightCfg, dayKey, week } from './tour.js';
import { INKS } from './ink.js';

const $ = (id) => document.getElementById(id), el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; if (tag === 'button') { e.type = 'button'; e.tabIndex = -1; } return e; };
export const SCREENS = ['home', 'setup', 'tour', 'garage', 'options', 'pause', 'results', 'ending'];
export function show(id) { SCREENS.forEach((s) => $(s).classList.toggle('on', s === id)); }
let toastT = 0; export function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

// ---------- one way of moving through things ----------
/** rows of items: { el, ok, adj }. Left and right walk inside a row, or change a value */
class Nav {
  constructor(rows, back, r = 0, c = 0) { this.rows = rows; this.back = back; this.r = Math.min(r, rows.length - 1); this.c = Math.min(c, rows[this.r].length - 1); rows.forEach((row, a) => row.forEach((it, b) => { it.el.onmousemove = () => { if (this.r !== a || this.c !== b) { this.r = a; this.c = b; this.mark(); G.audio.play('ui'); } }; it.el.onclick = (e) => { this.r = a; this.c = b; this.mark(); const s = e.target.closest('[data-d]'); if (s && it.adj) { it.adj(+s.dataset.d); G.audio.play('ui'); } else this.ok(); }; })); this.mark(); }
  get it() { return this.rows[this.r][this.c]; }
  mark() { this.rows.flat().forEach((i) => i.el.classList.toggle('focus', i === this.it)); if (this.it.on) this.it.on(); }
  ok() { const i = this.it; if (i.ok) { G.audio.play('ok'); i.ok(); } else if (i.adj) { i.adj(1); G.audio.play('ui'); } }
  handle() {
    const I = G.input, n = this.rows.length; if (G.input.typing) return; for (const [k, d] of [['up', -1], ['down', 1]]) if (I.nav(k)) { this.r = (this.r + d + n) % n; const row = this.rows[this.r]; const cur = row.findIndex((x) => x.cur && x.cur()); this.c = cur >= 0 ? cur : Math.min(this.c, row.length - 1); this.mark(); G.audio.play('ui'); }
    for (const [k, d] of [['left', -1], ['right', 1]]) if (I.nav(k)) { const row = this.rows[this.r]; if (this.it.adj) { this.it.adj(d); G.audio.play('ui'); } else if (row.length > 1) { this.c = (this.c + d + row.length) % row.length; this.mark(); G.audio.play('ui'); } }
    if (I.ok) this.ok(); else if (I.back && this.back) { G.audio.play('back'); this.back(); }
  }
}
export const ui = { menu: null, handle() { if (this.menu) this.menu.handle(); } };
/** a line with a name and a value you can step through */
function row(label, val, adj, ok) { const e = el('button', 'row', `<span>${label}</span>` + (val ? `<span class="val"><i class="ar" data-d="-1">&lsaquo;</i><b></b><i class="ar" data-d="1">&rsaquo;</i></span>` : '')); const it = { el: e, ok, draw() { if (val) e.querySelector('b').innerHTML = val(); } }; if (adj) it.adj = (d) => { adj(d); it.draw(); }; it.draw(); return it; }
const step = (v, d, n) => (v + d + n) % n;

// ---------- home ----------
const ICON_RACE = '<svg viewBox="0 0 120 80"><path d="M14 62 L78 62 Q104 62 104 44 Q104 30 88 30 L70 30 Q60 30 60 20 Q60 10 46 10 L30 10 Q10 10 10 34 L10 50 Q10 62 22 62"/><path d="M46 54 L46 70"/></svg>', ICON_FREE = '<svg viewBox="0 0 120 80"><path d="M8 24 L112 24 M8 56 L112 56 M34 6 L34 74 M84 6 L84 74 M34 56 L84 24"/></svg>';
export function home(focus) {
  show('home'); const box = $('homeMenu'); box.innerHTML = ''; const tiles = el('div', 'tiles'), small = el('div', 'small'); box.append(tiles, small);
  const mk = (p, cls, html, ok) => { const e = el('button', cls, html); p.append(e); return { el: e, ok }; }, A = [mk(tiles, 'tile main', 'Tour', () => G.setState('tour')), mk(tiles, 'tile', ICON_RACE + 'Race', () => G.setState('setup')), mk(tiles, 'tile', ICON_FREE + 'Free drive', () => G.fade(() => startFree())), mk(tiles, 'tile night', 'Tonight', () => G.setState('tour', 'night'))];
  const pad = G.input.lastDevice === 'pad', S = [mk(small, '', `<span class="key">${pad ? 'Y' : 'G'}</span>Garage`, () => G.setState('garage')), mk(small, '', 'Options', () => G.setState('options')), mk(small, '', 'Leave game', leave)]; if (seasonDone(G.save) && G.save.wins.crown) S.splice(1, 0, mk(small, '', 'Drive to the water', () => G.fade(beginEnding)));
  const all = [A, S], G0 = () => G.setState('garage'); let r = 0, c = 0; if (focus === 'race') c = 1; if (focus === 'free') c = 2; if (focus === 'night') c = 3; if (focus === 'garage') r = 1; if (focus === 'options') { r = 1; c = S.length - 2; } ui.menu = new Nav(all, () => { ui.menu.r = 1; ui.menu.c = S.length - 1; ui.menu.mark(); }, r, c); const h = ui.menu.handle.bind(ui.menu); ui.menu.handle = () => { if (G.input.edges.has('KeyG') || G.input.padEdges.has(3)) { G.audio.play('ok'); G0(); } else h(); };
}
export function leave() { if (G.session) endSession(); writeSave(G.save); if (window.parent !== window) parent.postMessage({ type: 'limitless:home' }, '*'); else toast('This is the console door. Nothing behind it here.'); }

// ---------- the Tour, and the race of the night ----------
const place = (c) => (c.map === 'city' ? CITY_ROUTES[c.route].name : TRACKS[c.map].name), skyWord = (c) => (c.hour === 'dawn' ? 'first light' : c.sky === 'track' ? TRACKS[c.map].sky : c.sky);
const goalRows = (goals, ok) => goals.map((g, i) => `<div class="goal${ok[i] ? ' ok' : ''}"><i></i><span>${goalText(g, G.save.opts.units === 'mph')}</span></div>`).join('');
export function tourScreen(at) {
  show('tour'); const save = G.save, S = $('tour'), back = () => G.setState('home', at === 'night' ? 'night' : 'tour'); S.innerHTML = ''; const bodyEl = el('div', 'body'), wall = el('div', 'wall'), info = el('div', 'info');
  if (at === 'night') {
    const c = nightCfg(), W = week(save), won = W[6]; S.append(el('h1', '', 'Tonight'), bodyEl); wall.className = 'sky'; wall.append(el('canvas')); bodyEl.append(wall, info); const L = isLoop(c); drawRoute(wall.firstChild, routeOf(c), { big: true });
    info.innerHTML = `<h2>${place(c)}</h2><div class="where">${L ? `${c.laps} lap${c.laps > 1 ? 's' : ''}` : 'One run'}, ${c.map === 'city' ? 8 : 12} cars, ${skyWord(c)}${c.rev ? ', in reverse' : ''}</div><div class="goals">${goalRows(c.goals, [won, won])}</div><div class="foot">${won ? 'Tonight is yours. Another one tomorrow.' : 'Do both and tonight\u2019s moon is yours. Tomorrow it is another race.'}</div>`;
    const go = el('button', 'go', 'Start'); info.append(go); ui.menu = new Nav([[{ el: go, ok: () => G.fade(() => startRace(nightCfg())) }]], back); return;
  }
  S.append(el('h1', '', 'Tour'), bodyEl); bodyEl.append(wall, info); const nx = nextStop(save) || LAST, aim = stopOf(at) || nx;
  const tell = (s) => { const open = isOpen(save, s.id), got = stampsAt(save, s.id), c = tourCfg(s.id), h = RIVALS[s.host], any = got.some(Boolean), i = STOPS.indexOf(s); S.dataset.host = open ? s.host : ''; S.dataset.ink = s.ink;
    info.innerHTML = `<h2>${s.name}</h2><div class="where">${place(c)}, ${c.map === 'city' && !isLoop(c) ? 'one run' : `${c.laps} lap${c.laps > 1 ? 's' : ''}`}, ${skyWord(c)}</div><div class="say">${open ? `<b>${h.short}</b><br>${printed(save, s.id) ? h.lose : any ? h.again : h.meet}` : ''}</div>` + (open ? goalRows(s.goals, got) : `<div class="goal"><span>${s.last ? 'Win all twelve first' : `Do one thing in ${STOPS[i - 1].name} first`}</span></div>`) + `<div class="foot">${!open ? '' : printed(save, s.id) ? 'These inks are yours' : 'Win these inks'}</div>`; };
  const mk = (s) => { const e = el('button', 'post' + (s.last ? ' last' : ''), s.name); e.dataset.id = s.id; wall.append(e); return { el: e, on: () => tell(s), ok: () => { if (isOpen(save, s.id)) G.fade(() => startRace(tourCfg(s.id))); else toast(s.last ? 'Win all twelve first' : 'Not open yet'); } }; }, I = STOPS.map(mk), last = mk(LAST); S.dataset.count = `${stamps(save)} of ${ALL.length * 3}`;
  const k = ALL.indexOf(aim); ui.menu = new Nav([I.slice(0, 6), I.slice(6), [last]], back, k < 6 ? 0 : k < 12 ? 1 : 2, k % 6);
}

// ---------- race setup ----------
/** a route drawn flat: tarmac, start, direction */
export function drawRoute(cv, R, o = {}) {
  const d = Math.min(2, devicePixelRatio || 1), w = cv.width = Math.max(2, cv.clientWidth * d), h = cv.height = Math.max(2, cv.clientHeight * d), x = cv.getContext('2d'); let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (let i = 0; i < R.n; i++) { a = Math.min(a, R.x[i]); b = Math.max(b, R.x[i]); c = Math.min(c, R.z[i]); e = Math.max(e, R.z[i]); }
  const big = o.big, foot = big ? h * 0.17 : 0, m = big ? 26 * d : 7 * d, k = Math.min((w - 2 * m) / Math.max(60, b - a), (h - foot - 2 * m) / Math.max(60, e - c)), X = (v) => w / 2 - (v - (a + b) / 2) * k, Y = (v) => (h - foot) / 2 - (v - (c + e) / 2) * k; x.lineJoin = x.lineCap = 'round'; const line = () => { x.beginPath(); for (let i = 0; i < R.n; i++) i ? x.lineTo(X(R.x[i]), Y(R.z[i])) : x.moveTo(X(R.x[i]), Y(R.z[i])); if (R.closed) x.closePath(); x.stroke(); };
  if (!big) { x.strokeStyle = o.color || '#fff'; x.lineWidth = 3.4 * d; line(); return; }
  const lw = Math.max(10 * d, Math.min(19 * d, R.w[0] * k * 1.35)), P = new Path2D(); for (let i = 0; i < R.n; i += 2) i ? P.lineTo(X(R.x[i]), Y(R.z[i])) : P.moveTo(X(R.x[i]), Y(R.z[i])); if (R.closed) P.closePath(); road(x, P, lw, 0, { rim: PLATE });
  const nx = -R.tz[0], nz = R.tx[0], q = lw / k * 0.95; x.strokeStyle = PAPER; x.lineWidth = 5 * d; x.lineCap = 'round'; x.beginPath(); x.moveTo(X(R.x[0] - nx * q), Y(R.z[0] - nz * q)); x.lineTo(X(R.x[0] + nx * q), Y(R.z[0] + nz * q)); x.stroke();
  { const j = R.id(Math.round(Math.max(60, lw * 2.4 / k) / R.step)); wee(x, X(R.x[j]), Y(R.z[j]), lw * 1.75, Math.atan2(-R.tz[j], -R.tx[j])); }
  // the climb and the drop
  let lo = 1e9, hi = -1e9; for (const v of R.y) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const fy = h - 6 * d; x.fillStyle = 'rgba(255,233,194,.2)'; x.beginPath(); x.moveTo(m, fy); for (let i = 0; i < R.n; i += 3) x.lineTo(m + (w - 2 * m) * i / R.n, fy - 3 * d - (R.y[i] - lo) / Math.max(12, hi - lo) * foot * 0.7); x.lineTo(w - m, fy); x.fill(); o.rise = hi - lo;
}
export function setup(focus) {
  show('setup'); const p = G.save.pick, S = $('setup'), cfg = () => ({ ...p }); S.innerHTML = ''; const cols = el('div', 'cols'), L = el('div', 'lft'), Rr = el('div', 'rgt'); S.append(el('h1', '', 'Race'), cols); cols.append(L, Rr); if (!MAPS.some((m) => m.id === p.map)) p.map = 'city'; p.route = Math.min(p.route || 0, CITY_ROUTES.length - 1);
  const maps = el('div', 'cards'), routes = el('div', 'cards routes'), routes2 = el('div', 'cards routes'), big = el('canvas'), facts = el('div', 'facts'), blurb = el('div', 'blurb'); L.append(maps, routes); Rr.append(big, facts, blurb); const city = () => p.map === 'city';
  const card = (box, name, c, on, ok) => { const e = el('button', 'card', `<canvas></canvas><span>${name}</span>`), sp = e.lastChild; box.append(e); return { el: e, c, cur: on, on: () => { if (!on()) { ok(); fresh(); } }, ok: () => { ui.menu.r = rows.length - 1; ui.menu.c = 0; ui.menu.mark(); }, draw() { if (sp.clientWidth && !sp.fit) { sp.fit = 1; for (let k = 1; sp.scrollWidth > sp.clientWidth && k > 0.7; k -= 0.03) { sp.style.fontSize = k + 'em'; sp.style.lineHeight = 1 / k; } } e.classList.toggle('on', on()); drawRoute(e.querySelector('canvas'), routeOf(c()), { color: on() ? INK : PAPER }); } }; };
  const M = MAPS.map((m) => card(maps, m.name, () => (m.id === 'city' ? { map: 'city', route: p.route, rev: false } : { map: m.id, rev: false }), () => p.map === m.id, () => { p.map = m.id; if (m.id !== 'city') { p.laps = TRACKS[m.id].laps; p.rev = false; } build(); }));
  let rows = [], items = [], RT = [];
  const again = () => { const r = ui.menu.r, c = ui.menu.c; ui.menu = new Nav(rows, () => G.setState('home', 'race'), r, c); };
  function build() {
    while (L.children.length > 1) L.lastChild.remove(); RT = []; if (city()) { routes.innerHTML = routes2.innerHTML = ''; L.append(routes, routes2); RT = CITY_ROUTES.map((q, i) => card(i < 7 ? routes : routes2, q.name, () => ({ map: 'city', route: i, rev: false }), () => p.route === i, () => { p.route = i; p.laps = q.laps; })); }
    const dir = row('Direction', () => (p.rev ? 'Reverse' : 'Forward'), () => { p.rev = !p.rev; fresh(); }), laps = row('Laps', () => (isLoop(p) ? p.laps : 'One run'), (d) => { if (isLoop(p)) p.laps = Math.max(1, Math.min(10, p.laps + d)); fresh(); }), cars = row('Cars', () => (FIELDS[p.field] === 1 ? 'Only you' : city() ? Math.min(8, FIELDS[p.field]) : FIELDS[p.field]), (d) => { do p.field = step(p.field, d, FIELDS.length); while (city() && FIELDS[p.field] > 8); }), lev = row('Rivals', () => LEVELS[p.level].name, (d) => { p.level = step(p.level, d, LEVELS.length); }), sky = row('Weather', () => (p.sky === 'track' ? 'Usual, ' + (city() ? 'drizzle' : TRACKS[p.map].sky) : p.sky)[0].toUpperCase() + (p.sky === 'track' ? 'sual, ' + (city() ? 'drizzle' : TRACKS[p.map].sky) : p.sky.slice(1)), (d) => { p.sky = SKY_CHOICES[step(SKY_CHOICES.indexOf(p.sky), d, SKY_CHOICES.length)]; });
    items = [dir, laps, cars, lev, sky]; items.forEach((i) => L.append(i.el)); const go = { el: el('button', 'go', 'Start'), ok: () => { writeSave(G.save); G.fade(() => startRace(cfg())); } }; L.append(go.el); rows = [M, ...(city() ? [RT.slice(0, 7), RT.slice(7)] : []), ...items.map((i) => [i]), [go]]; if (ui.menu && ui.menu.setup) { again(); ui.menu.setup = true; }
  }
  function fresh() {
    M.forEach((m) => m.draw()); RT.forEach((m) => m.draw()); items.forEach((i) => i.draw()); const R = routeOf(cfg()), o = { big: true }, rec = G.save.times[timeKey(p)] || {}, loop = isLoop(p), race = rec['race' + p.laps]; drawRoute(big, R, o);
    facts.innerHTML = `<div><small>Length</small>${(R.L / 1000).toFixed(2)} km</div><div><small>Climb</small>${Math.round(o.rise)} m</div><div><small>${loop ? 'Best lap' : 'Best run'}</small>${rec.lap ? fmt(rec.lap) : 'None yet'}</div>` + (loop && p.laps > 1 ? `<div><small>Best ${p.laps} laps</small>${race ? fmt(race) : 'None yet'}</div>` : '') + (rec.pos ? `<div><small>Best place</small>${ORD[rec.pos]}</div>` : ''); blurb.textContent = city() ? CITY_ROUTES[p.route].blurb : TRACKS[p.map].place + '. ' + TRACKS[p.map].blurb;
  }
  build(); ui.menu = new Nav(rows, () => { writeSave(G.save); G.setState('home', 'race'); }, focus === 'start' ? rows.length - 1 : 0, focus === 'start' ? 0 : MAPS.findIndex((m) => m.id === p.map)); ui.menu.setup = true; fresh(); ui.redraw = fresh;
}

// ---------- garage ----------
const TABS = ['Car', 'Paint', 'Wrap', 'Wheels', 'Body', 'Lights', 'Parts'], WORDS = ['', 'NIGHTLINE', 'HALCYON', 'SLOW DOWN', 'WET GRIP', 'LAST LAP'], RIMS = ['#aab0bd', '#f2f2ee', '#101114', '#e8912a', '#a8683a', '#7a0d18', '#1450ff', '#ffc21a'], RIMN = ['Silver', 'White', 'Black', 'Amber', 'Bronze', 'Oxblood', 'Blue', 'Yellow']; let tab = 0;
export function garageScreen(tabTo) {
  show('garage'); if (tabTo !== undefined) tab = tabTo; const S = $('garage'), save = G.save; S.innerHTML = ''; const left = el('div', 'gl'), right = el('div', 'gr'), tabs = el('div', 'tabs'), rowsEl = el('div', 'rows'); right.append(tabs, rowsEl); S.append(left, right);
  const spec = () => CARS.find((c) => c.id === save.car), look = () => lookOf(save, save.car), set = (k, v) => { save.look[save.car] = { ...(save.look[save.car] || {}), [k]: v }; G.garage.setLook(look()); clearTimeout(set.t); set.t = setTimeout(() => writeSave(save), 300); };
  const info = () => { const full = tab === 0 || tab === 6, c = spec(), s = c.stats, f = c.feel, bar = (n, v) => `<div class="stat">${n}<div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div></div>`; left.innerHTML = `<h1>${c.name}</h1><div class="note">${full ? f.note : ''}</div>` + (!full ? '' : bar('Top speed', (s.top - 50) / 36) + bar('Pull', (s.accel - 9) / 11) + bar('Grip', (s.grip - 0.6) / 0.75) + bar('Nitro', (s.nitro - 0.6) / 0.85)); const b = el('button', 'backb', `<span class="key">${G.input.lastDevice === 'pad' ? 'B' : 'Esc'}</span>Done`); b.onclick = back; left.append(b); };
  const back = () => { writeSave(save); G.input.typing = false; G.setState('home', 'garage'); };
  const pick = (label, key, names, vals) => row(label, () => names[vals ? Math.max(0, vals.indexOf(look()[key])) : look()[key]] || names[0], (d) => { const n = names.length, i = vals ? Math.max(0, vals.indexOf(look()[key])) : look()[key]; set(key, vals ? vals[step(i, d, n)] : step(i, d, n)); after(); });
  const color = (label, key, list = SWATCHES, none) => { const L = none ? ['', ...list] : list, it = row(label, () => `<i style="display:inline-block;width:3.4em;height:1em;vertical-align:-.12em;background:${look()[key] || 'none'};border:1px solid rgba(255,255,255,.5)"></i>` + (look()[key] ? '' : ' Off'), (d) => { const i = L.indexOf(look()[key]); set(key, L[step(i < 0 ? 0 : i, d, L.length)]); after(); }); it.sw = [L, key]; return it; };
  let items = [], after = () => {}; const slot = (k) => { const P = PARTS[k], it = row(P.name, () => P.opts.find((o) => o.id === fitted(save, save.car)[k]).name, (d) => { const i = P.opts.findIndex((o) => o.id === fitted(save, save.car)[k]); fitPart(save, save.car, k, P.opts[step(i, d, P.opts.length)].id); writeSave(save); after(); }); it.hint = () => { const o = P.opts.find((q) => q.id === fitted(save, save.car)[k]); return `<b>${o.up}</b>${o.down ? '. ' + o.down : ''}`; }; return it; };
  const plate = () => { const e = el('button', 'row', `<span>Plate</span><input class="plate" maxlength="8" spellcheck="false" value="${look().plate}">`), inp = e.querySelector('input'); inp.onfocus = () => { G.input.typing = true; G.input.keys.clear(); inp.select(); }; inp.onblur = () => { G.input.typing = false; }; inp.oninput = () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''); set('plate', inp.value || ' '); }; inp.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.stopPropagation(); inp.blur(); G.input.edges.clear(); } }; inp.onclick = (ev) => ev.stopPropagation(); return { el: e, ok: () => inp.focus(), draw() {}, view: 'back' }; };
  const V = (it, v) => { it.view = v; return it; };
  const make = [
    () => [row('Car', () => spec().name, (d) => { const i = CARS.findIndex((c) => c.id === save.car); save.car = CARS[step(i, d, CARS.length)].id; G.garage.setCar(save.car, look()); info(); writeSave(save); after(); }), plate(), row('Horn', () => HORNS[look().horn], (d) => { set('horn', step(look().horn, d, HORNS.length)); G.audio.hornSample(look().horn); }), ...(ALL.some((s) => printed(save, s.id)) ? [row('Inks', () => { const s = ALL.find((q) => q.ink === save.ink); return s ? s.name : 'From the place'; }, (d) => { const L = ['', ...ALL.filter((s) => printed(save, s.id)).map((s) => s.ink)]; save.ink = L[step(Math.max(0, L.indexOf(save.ink)), d, L.length)]; writeSave(save); after(); })] : [])],
    () => [color('Colour', 'paint'), pick('Finish', 'finish', FINISHES), pick('Second colour on', 'tone', TONES), color('Second colour', 'paint2')],
    () => [pick('Pattern', 'wrap', WRAPS.slice(0, 11 + wrapsOpen(save))), color('Pattern colour', 'wrapCol'), V(row('Number', () => look().number || 'None', (d) => { const n = look().number === '' ? -1 : +look().number, k = step(n + 1, d, 101) - 1; set('number', k < 0 ? '' : String(k)); after(); }), 'side'), V(pick('Number on', 'numStyle', ['Paint', 'Disc', 'Panel']), 'side'), V(color('Number colour', 'numCol'), 'side')],
    () => [V(pick('Rims', 'wheel', WHEELS), 'wheel'), V(pick('Rim colour', 'rimCol', RIMN, RIMS), 'wheel'), V(pick('Brakes', 'calCol', ['Amber', 'Red', 'Yellow', 'Blue', 'White', 'Black'], ['#e8912a', '#d8101c', '#ffc21a', '#1450ff', '#f2f2ee', '#101114']), 'wheel'), V(pick('Tyre words', 'tyreText', ['None', ...WORDS.slice(1).map((w) => w[0] + w.slice(1).toLowerCase())], WORDS), 'wheel'), V(pick('Height', 'ride', ['Slammed', 'Low', 'Standard', 'High'], [-2, -1, 0, 1]), 'side'), V(pick('Camber', 'camber', ['None', 'Some', 'A lot', 'Silly'], [0, 0.35, 0.7, 1]), 'front')],
    () => [V(pick('Front', 'bumper', KITS.bumper), 'front'), V(pick('Bonnet', 'hood', KITS.hood), 'front'), V(pick('Skirts', 'skirt', KITS.skirt), 'side'), V(pick('Arches', 'fender', KITS.fender), 'side'), V(pick('Wing', 'spoiler', KITS.spoiler), 'back'), V(pick('Exhaust', 'exhaust', KITS.exhaust), 'back')],
    () => [V(pick('Headlights', 'lamp', LAMPS.map((l) => l[0]), LAMPS.map((l) => l[1])), 'front'), pick('Windows', 'tint', TINT_NAMES), color('Underglow', 'glow', SWATCHES.filter((_, i) => i > 6 && i < 28), true), V(color('Flames', 'flames', ['#3a8cff', '#ff8a2a', '#ff2a9a', '#7ad11a', '#b06ae8', '#f2f2ee']), 'flame')],
    () => ['tyre', 'engine', 'body', 'nitro'].map(slot)];
  function build(r = 0) {
    info(); tabs.innerHTML = ''; TABS.forEach((t, i) => { const b = el('button', i === tab ? 'on' : '', t); b.onclick = () => { tab = i; G.audio.play('ui'); build(); }; tabs.append(b); }); rowsEl.innerHTML = ''; items = make[tab](); const rows = items.map((i) => [i]); items.forEach((i) => rowsEl.append(i.el)); ui.menu = new Nav(rows, back, r); const base = ui.menu.handle.bind(ui.menu);
    ui.menu.handle = () => { if (!G.input.typing) for (const [k, d] of [['tabL', -1], ['tabR', 1]]) if (G.input[k]) { tab = step(tab, d, TABS.length); G.audio.play('ui'); build(); return; } base(); };
    items.forEach((it) => { it.on = () => extras(it); }); after = () => extras(ui.menu.it); extras(items[r]);
  }
  /** under the line you are on: the paints to click, or what the part does */
  function extras(it) {
    rowsEl.querySelectorAll('.sws,.hint').forEach((e) => e.remove()); G.garage.view(it.view || (tab === 0 ? 'turn' : 'free')); if (it.sw) { const [L, key] = it.sw, w = el('div', 'sws'); for (const c of L) { const b = el('button', 'sw' + (look()[key] === c ? ' on' : '')); b.style.background = c || 'none'; if (!c) b.textContent = 'x', (b.style.textAlign = 'center'); b.onclick = () => { set(key, c); it.draw(); extras(it); G.audio.play('ui'); }; w.append(b); } it.el.after(w); } if (it.hint) it.el.after(el('div', 'hint', it.hint()));
  }
  build(); G.garage.setCar(save.car, look());
}

// ---------- options, pause ----------
let arm = 0;
export function options(from) {
  show('options'); const o = G.save.opts, L = $('optList'); L.innerHTML = ''; const commit = () => { writeSave(G.save); G.audio.volumes(o.music, o.sfx); G.applyRes(); if (from) G.paint(); }, tog = (n, k) => row(n, () => (o[k] ? 'On' : 'Off'), () => { o[k] = !o[k]; commit(); }), vol = (n, k) => row(n, () => `<span class="vol">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(o[k] * 10) ? 'on' : ''}"></i>`).join('')}</span>`, (d) => { o[k] = Math.max(0, Math.min(1, Math.round(o[k] * 10 + d) / 10)); commit(); });
  const back = () => (from ? G.setState('pause', 'Options') : G.setState('home', 'options')), items = [vol('Music', 'music'), vol('Sound', 'sfx'), row('Picture', () => ['Retro', 'Standard', 'Sharp'][o.res], (d) => { o.res = step(o.res, d, 3); commit(); }), tog('Wet reflections', 'reflections'), tog('Motion blur', 'blur'), tog('Camera shake', 'shake'), row('Drawn look', () => ['With nitro', 'Always', 'Off'][o.ink || 0], (d) => { o.ink = step(o.ink || 0, d, 3); commit(); }), row('Speed in', () => (o.units === 'mph' ? 'mph' : 'km/h'), () => { o.units = o.units === 'mph' ? 'kmh' : 'mph'; commit(); }), tog('Frame counter', 'fps'), row('Dev mode', () => (G.dev.on ? 'On' : 'Off'), () => { G.dev.set(!G.dev.on); toast(G.dev.on ? 'Press the key left of 1 for the panel. Nothing is saved' : 'Your own save is back'); })];
  if (!from) { const e = { el: el('button', 'row', '<span>Erase progress</span>'), ok: () => { if (arm) { localStorage.removeItem(SAVE_KEY); for (const k of Object.keys(G.save)) delete G.save[k]; Object.assign(G.save, loadSave()); arm = 0; toast('Erased'); G.applyRes(); options(); } else { arm = 1; e.el.firstChild.textContent = 'Press again to erase everything'; setTimeout(() => { arm = 0; e.el.firstChild.textContent = 'Erase progress'; }, 3000); } } }; items.push(e); }
  items.push({ el: el('button', 'row', '<span>Back</span>'), ok: back }); items.forEach((i) => L.append(i.el)); L.append(el('p', 'credit', 'Old Port map: OpenStreetMap contributors (ODbL), Ville de Montréal (CC BY 4.0)')); ui.menu = new Nav(items.map((i) => [i]), back);
}
const KEYS = [['Drive', 'W S', 'RT LT'], ['Steer', 'A D', 'Left stick'], ['Slide', 'Space', 'X'], ['Nitro', 'Shift', 'A'], ['Race, dare', 'E', 'Y'], ['Lights on, off', 'L', 'Y'], ['Horn', 'H', 'L3'], ['Camera', 'C', 'LB'], ['Look back', 'B', 'B'], ['Back on the road', 'R', 'Back'], ['Next song', 'M', 'D-pad up']];
export function pause(focus) {
  show('pause'); const s = G.session, L = $('pauseList'), race = s.mode === 'race'; $('pauseSub').textContent = race ? s.name + (s.laps > 1 ? `, lap ${Math.min(s.laps, s.me.lap + 1)} of ${s.laps}` : '') : 'Free drive'; $('keys').hidden = true; $('keys').innerHTML = '<b></b><span>Keyboard</span><span>Controller</span>' + KEYS.map(([a, b, c]) => `<b>${a}</b><span>${b}</span><span>${c}</span>`).join('');
  const btn = (t, ok) => ({ el: el('button', 'row', `<span>${t}</span>`), ok }), list = (its, back, at = 0) => { L.innerHTML = ''; its.forEach((i) => L.append(i.el)); ui.menu = new Nav(its.map((i) => [i]), back, at); };
  const its = [btn('Resume', G.resume), ...(race ? [btn('Restart', () => G.fade(() => startRace(s.cfg)))] : []), btn('Controls', () => { $('keys').hidden = false; list([btn('Back', () => pause('Controls'))], () => pause('Controls')); }), btn('Options', () => G.setState('options', true)), ...(G.dev.on ? [btn('Dev mode', () => { G.resume(); G.dev.show(true); })] : []), ...(s.cfg && (s.cfg.tour || s.cfg.night) ? [btn('Leave race', () => G.fade(() => { endSession(); G.setState('tour', s.cfg.tour || 'night'); }))] : []), ...(s.crew ? [btn('Leave race', () => G.fade(() => startFree(startSpot(s.crew))))] : []), btn('Quit to menu', () => G.fade(() => { endSession(); G.setState('home', race ? 'race' : 'free'); }))]; const at = Math.max(0, its.findIndex((i) => i.el.textContent === focus)); list(its, G.resume, at);
}

// ---------- results ----------
export function results() {
  show('results'); const s = G.session, r = s.results, c = s.crew, P = $('resPanel'), trial = c && c.type === 'trial', first = r.rows[0], me = s.me; const N = r.tour ? r.rows.filter((q, i) => i < 3 || Math.abs(i - (me.place - 1)) < 2) : r.rows.length > 8 ? r.rows.filter((q, i) => i < 5 || Math.abs(i - (me.place - 1)) < 2 || i === r.rows.length - 1) : r.rows;
  const news = []; if (s.newLap && !s.newRace) news.push(`Best lap, ${fmt(s.rec.lap)}`); if (s.newRace) news.push(`Your best yet, ${(r.was - r.run).toFixed(2)} s quicker`); if (r.res) { if (r.res.rep) news.push(`+${money(r.res.rep)} rep in ${TURFS[r.res.turf].name}`); if (r.res.called) news.push(`${RIVALS[r.res.called].name} wants to race you`); }
  const T = r.tour, alone = !c && s.racers.length === 1; if (T) news.push(...T.news); $('results').classList.toggle('wide', !!(T && T.stop)); punkResults(T);
  P.innerHTML = `<h1>${alone ? fmt(r.run) : trial ? (r.won ? 'Gold time' : 'Not quite') : ORD[me.place]}</h1><div class="sub">${s.name}${alone ? '' : `, ${fmt(r.time)}`}${trial ? `, gold is ${fmt(c.target)}` : ''}</div>` + (T ? `<div class="goals">${goalRows(T.goals, T.all)}</div>` : '') + (news.length ? `<div class="news">${news.slice(-3).join('<br>')}</div>` : '') + (trial || alone ? '' : `<table>${N.map((q) => `<tr class="${q.isPlayer ? 'me' : ''}"><td>${r.rows.indexOf(q) + 1}</td><td>${q.name}</td><td>${q.car.spec.name}</td><td class="t">${q.best && s.laps > 1 ? fmt(q.best) : ''}</td><td class="t">${q === first ? fmt(q.est) : '+' + (q.est - first.est).toFixed(2)}</td></tr>`).join('')}</table>`);
  const two = el('div', 'two'), btn = (t, ok) => { const e = el('button', 'row', `<span>${t}</span>`); two.append(e); return { el: e, ok }; }; P.append(two); const its = []; if (T) { const to = T.stop ? (r.won && T.next ? T.next.id : T.stop.id) : 'night'; its.push(btn(T.stop ? 'Tour' : 'Tonight', () => G.fade(() => { endSession(); G.setState('tour', to); }))); } if (c && c.id === 'crown' && r.won) its.push(btn('Drive to the water', () => G.fade(beginEnding))); its.push(btn('Race again', () => G.fade(() => startRace(s.cfg))));
  if (c) its.push(btn('Keep driving', () => G.fade(() => startFree(startSpot(c), c.duel && r.won ? { chase: 1 } : {})))); else if (!T) its.push(btn('Change race', () => G.fade(() => { endSession(); G.setState('setup', 'start'); }))); const q = () => G.fade(() => { endSession(); G.setState('home', c ? 'free' : !T ? 'race' : T.stop ? 'tour' : 'night'); }); its.push(btn('Menu', q)); ui.menu = new Nav([its], q, 0, T && !r.won ? 1 : 0);
}

