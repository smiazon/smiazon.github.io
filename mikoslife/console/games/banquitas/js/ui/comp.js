// The season and the cup on screen: choosing one, the table, the bracket, the next match, and the party when it is won.
import { S } from '../core/save.js';
import { fx, juke } from '../core/sound.js';
import { el, btn, row, badge, crestOf, stage, stars, num, esc, COIN, arrow } from './kit.js';
import { LEAGUES, leagueOf, clash } from '../data/teams.js';
import { byId } from '../data/db.js';
import { kitOf, lineOf, leagueSide, dress, team, hasMiko } from '../data/state.js';
import { DANCES, DANCE_IDS, spot } from '../art/dance.js';
import { DIFFS, venue } from './front.js';
import { running, begin, mine, won, table, champion, scorers, roundName, might } from '../data/comp.js';
const NAME = { season: 'Season', cup: 'Cup' }, ORD = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const cr = (id, c) => badge(crestOf(team(id)), c), star = (id) => byId(lineOf(id, true).eleven.slice().sort((a, b) => byId(b).ovr - byId(a).ovr)[0]);
/** our own two trophies: a tall jug for the cup, a wide bowl for the season */
export const trophy = (k, cls = '') => { const i = 'tg' + k; return `<svg class="tro ${cls}" viewBox="0 0 200 260"><defs><linearGradient id="${i}"><stop offset="0" stop-color="${k === 'cup' ? '#8c6a1c' : '#7d8a94'}"/><stop offset=".22" stop-color="${k === 'cup' ? '#fff0b4' : '#ffffff'}"/><stop offset=".45" stop-color="${k === 'cup' ? '#e6b53a' : '#c3ced6'}"/><stop offset=".7" stop-color="${k === 'cup' ? '#a97a18' : '#8796a1'}"/><stop offset=".88" stop-color="${k === 'cup' ? '#ffe58c' : '#eef4f8'}"/><stop offset="1" stop-color="${k === 'cup' ? '#7d5a12' : '#66737d'}"/></linearGradient></defs><g stroke="#1c2126" stroke-width="4" stroke-linejoin="round"><path d="M48 236h104v18H48z" fill="#2b3137"/><path d="M62 218h76v18H62z" fill="#3d444b"/>${k === 'cup' ? `<path d="M52 44C8 40 6 118 66 128M148 44c44-4 46 74-14 84" fill="none" stroke-width="15"/><path d="M52 44C8 40 6 118 66 128M148 44c44-4 46 74-14 84" fill="none" stroke="#e6b53a" stroke-width="8"/><path d="M46 24h108c2 62-8 112-38 132-6 6-6 20 2 34 6 12 16 18 22 28H60c6-10 16-16 22-28 8-14 8-28 2-34C54 136 44 86 46 24z" fill="url(#${i})"/><path d="M40 14h120v14H40z" fill="url(#${i})"/>` : `<path d="M20 62h160c0 60-32 92-66 100-4 14 2 28 22 56H64c20-28 26-42 22-56C52 154 20 122 20 62z" fill="url(#${i})"/><path d="M12 48h176v16H12z" fill="url(#${i})"/><path d="M12 56C-6 76 0 108 34 114M188 56c18 20 12 52-22 58" fill="none" stroke-width="9"/>`}</g><path d="${k === 'cup' ? 'M64 40c0 44 6 76 20 96' : 'M42 78c6 34 22 56 42 68'}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/></svg>`; };
/** where a competition stands, in a few words */
const stand = (c) => { if (c.end) return champion(c) === c.me ? 'Won' : 'Finished'; return c.k === 'season' ? `${roundName(c)}, ${ORD(table(c).findIndex((x) => x.id === c.me) + 1)}` : roundName(c); };

/** the two sides, the ground and the shirts of your next match */
export function fixture(c) {
  const m = mine(c), home = m[0] === c.me, op = home ? m[1] : m[0], hk = kitOf(m[0], 'home'), a = leagueSide(c.me, !home && clash(hk, kitOf(c.me, 'home')) ? 'away' : 'home'), b = dress(a, leagueSide(op, 'home', true), kitOf(op, 'away'));
  return { mode: 'league', play: 'match', comp: c.k, teams: [a, b], stand: team(m[0]).stand, ...venue(m[0], { ...S.settings, field: 'home' }), half: S.settings.half, diff: c.diff };
}
export function compScreens(sh, app) {
  const big = (c) => { const m = mine(c); if (!m) return ''; const op = m[0] === c.me ? m[1] : m[0], f = scoreRun(c, op); return `<small>${c.k === 'cup' ? roundName(c) : m[0] === c.me ? 'At home' : 'Away'}</small><div class="nxv">${cr(m[0])}<b>v</b>${cr(m[1])}</div><h2>${esc(team(op).name)}</h2>${stars(might(op))}<p>${esc(team(m[0]).ground || venue(m[0], { ...S.settings, field: 'home' }).ground)}</p>${f}`; };
  const scoreRun = (c, id) => { if (c.k !== 'season') return ''; const r = table(c).find((x) => x.id === id).run.slice(-5); return r.length ? `<em>${r.map((q) => `<i class="${q}">${q}</i>`).join('')}</em>` : ''; };
  const top = (c) => { const L = scorers(c, 5); return L.length ? `<h3>Top scorers</h3>${L.map((x) => `<div class="tsc${x.t === c.me ? ' me' : ''}">${cr(x.t)}<b>${esc(x.p.name)}</b><u>${x.n}</u></div>`).join('')}` : ''; };
  const side = (s, c, wrap) => { // the next match, or how it ended
    const e = el('div', 'cpr', wrap), nx = el('div', 'nx', e), bs = el('div', 'cpb', e); if (c.end) { const w = champion(c); nx.classList.add('fin'); nx.innerHTML = `${trophy(c.k)}<h2>${esc(team(w).name)}</h2><p>${w === c.me ? 'You won it' : `Won the ${NAME[c.k].toLowerCase()}`}</p>`; s.first = btn(bs, 'bt go', c.k === 'season' ? 'New season' : 'New cup', () => sh.go('compnew', { k: c.k })); }
    else { nx.innerHTML = c.hold ? big(c) + `<p class="lv">${c.hold.s[0]} - ${c.hold.s[1]} after the match</p>` : big(c); s.first = btn(bs, 'bt go', c.hold ? 'Shoot-out' : 'Play', () => play(c)); btn(bs, 'bt', 'Line up', () => sh.go('lineup', { id: c.me })); btn(bs, 'bt', 'Give up', () => sh.ask(`Leave this ${NAME[c.k].toLowerCase()}?`, 'It will be gone.', [['Keep it'], ['Leave it', () => { S.data.comp[c.k] = null; sh.back(); }, 'warn']], { esc: () => sh.close() })); }
    el('div', 'tss', e, top(c));
  };
  const play = (c) => app.match(c.hold ? { ...fixture(c), play: 'shootout' } : fixture(c));
  sh.add({
    comps(s) {
      sh.head(s, 'Season and cup', ''); const w = el('div', 'cps', s.el); for (const k of ['season', 'cup']) { const c = running(k), n = S.data.comp.won[k], b = btn(w, 'cpt', `${trophy(k)}<h2>${NAME[k]}</h2><p>${k === 'season' ? 'Everybody meets everybody' : 'Lose once and you are out'}</p><div class="cpn">${c ? `${cr(c.me)}<span><b>${esc(team(c.me).name)}</b>${stand(c)}</span>` : ''}</div>${n ? `<em>Won ${n > 1 ? n + ' times' : 'once'}</em>` : ''}`, () => sh.go(c ? k : 'compnew', { k })); if (c && !c.end && !s.first) s.first = b; }
    },
    compnew(s, a) {
      const k = a.k || 'season', o = (app.cn ||= { id: app.pick?.a || 'qua' }); if (!team(o.id)) o.id = 'qua'; o.diff ??= S.settings.diff; sh.head(s, k === 'season' ? 'New season' : 'New cup', ''); const w = el('div', 'cpw', s.el), l = el('div', 'list', w), cv = el('canvas', 'cuv', w); let L = leagueOf(o.id), st, r2;
      const pic = () => { const p = star(o.id); st = stage(cv, [{ look: p.look, kit: kitOf(o.id, 'home'), num: p.num, yaw: 0.35, pose: 'hips', u: 0.5, boot: p.boot, slot: 0 }], { h: 2.42, y: 1.06 }); st(0, true); info.innerHTML = `${cr(o.id)}<div><h2>${esc(team(o.id).name)}</h2>${stars(might(o.id))}</div>`; const n = L.teams.length; say.textContent = k === 'season' ? `${n} teams, ${n < 6 ? (n - 1) * 2 : n - 1} matches` : `${n < 7 ? 4 : n < 8 ? 7 : 8} teams, ${n < 7 ? 2 : 3} wins to lift it`; };
      row(l, 'League', LEAGUES.map((x) => [x.id, x.name]), () => L.id, (v) => { L = LEAGUES.find((x) => x.id === v); o.id = L.teams[0].id; }, { cls: 'first', after: () => { teams(); pic(); } }); const tw = el('div', '', l), teams = () => { tw.innerHTML = ''; r2 = row(tw, 'Team', L.teams.map((t) => [t.id, t.name]), () => o.id, (v) => (o.id = v), { after: pic }); }; teams(); row(l, 'Level', DIFFS, () => o.diff, (v) => (o.diff = v)); const say = el('p', 'mdx', l), info = el('div', 'cpi', w);
      const go = () => { begin(k, L.id, o.id, o.diff); sh.stack = [['home', undefined], ['comps', undefined]]; sh.open(k); }; s.first = btn(el('div', 'bs', l), 'bt go', 'Start', go); s.keys.x = go; s.tick = (dt, t) => st(t); s.hints = [['ok', 'Choose'], ['x', 'Start'], ['back', 'Back']]; pic();
    },
    season(s) {
      const c = running('season'); if (!c) { s.back = () => { sh.home('comps'); sh.stack = [['home', undefined]]; return false; }; sh.head(s, 'Season', ''); s.first = btn(s.el, 'bt go', 'New season', () => sh.go('compnew', { k: 'season' })); return; }
      sh.head(s, `${leagueOf(c.me).name}`, c.end ? 'Finished' : roundName(c)); const w = el('div', 'cpg', s.el), T = table(c), l = el('div', 'cpl', w); el('div', 'tbl' + (T.length > 8 ? ' lg0' : ''), l, `<div class="th"><i></i><span></span><b></b><u>P</u><u>W</u><u>D</u><u>L</u><u>GD</u><u>Pts</u></div>${T.map((x, i) => `<div class="tr${x.id === c.me ? ' me' : ''}"><i>${i + 1}</i>${cr(x.id)}<b>${esc(team(x.id).name)}</b><u>${x.p}</u><u>${x.w}</u><u>${x.d}</u><u>${x.l}</u><u>${x.f - x.a > 0 ? '+' : ''}${x.f - x.a}</u><u class="pt">${x.pts}</u></div>`).join('')}`);
      const last = c.R[c.end ? c.R.length - 1 : c.md - 1]?.filter((m) => m[1] !== null); if (last && T.length < 9) el('div', 'lrs', l, `<h3>Last round</h3><div>${last.map((m) => `<span>${cr(m[0])}<b>${m[2]} - ${m[3]}</b>${cr(m[1])}</span>`).join('')}</div>`); side(s, c, w); s.hints = [['ok', 'Choose'], ['back', 'Back']];
    },
    cup(s) {
      const c = running('cup'); if (!c) { s.back = () => { sh.home('comps'); sh.stack = [['home', undefined]]; return false; }; sh.head(s, 'Cup', ''); s.first = btn(s.el, 'bt go', 'New cup', () => sh.go('compnew', { k: 'cup' })); return; }
      sh.head(s, `${leagueOf(c.me).name} Cup`, c.end ? 'Finished' : roundName(c)); const w = el('div', 'cpg cpu', s.el), n = Math.log2(c.R[0].length) + 1, b = el('div', 'brk', w); b.style.setProperty('--n', n); const line = (m, i) => { if (!m) return '<p class="q"></p>'; const id = m[i]; if (id === null) return '<p class="q">Free pass</p>'; const played = m[1] !== null && m[2] !== undefined, w0 = (played || m[1] === null) && won(m) === id; return `<p class="${w0 ? 'w' : played ? 'l' : ''}${id === c.me ? ' me' : ''}">${cr(id)}<b>${esc(team(id).name)}</b>${played ? `<u>${m[2 + i]}${m[4] !== undefined ? `<sup>${m[4 + i]}</sup>` : ''}</u>` : ''}</p>`; };
      for (let r = 0; r < n; r++) { const col = el('div', 'bcl', b, `<h3>${roundName(c, r)}</h3>`), k = c.R[0].length >> r, q = el('div', 'bcm', col); for (let i = 0; i < k; i++) el('div', 'bm' + (r === c.md && !c.end && c.R[r][i]?.includes(c.me) ? ' now' : ''), q, line(c.R[r]?.[i], 0) + line(c.R[r]?.[i], 1)); } side(s, c, w); s.hints = [['ok', 'Choose'], ['back', 'Back']];
    },
    /** it is won: the eleven dance round it */
    champs(s, a) {
      const c = running(a.k); s.el.classList.add('full', 'chp'); s.el.style.setProperty('--c', kitOf(c.me, 'home').c1); const cv = el('canvas', 'chv', s.el), conf = el('div', 'cnf', s.el), K = kitOf(c.me, 'home'), CC = [K.c1, K.c2, '#ffd400', '#ffffff']; for (let i = 0; i < 70; i++) { const e = el('i', '', conf); e.style.cssText = `left:${Math.random() * 100}%;background:${CC[i % 4]};animation-duration:${2.6 + Math.random() * 2.8}s;animation-delay:${-Math.random() * 5}s;width:${0.7 + Math.random()}rem`; }
      el('div', 'cht', s.el, `${trophy(a.k)}<h1>${esc(team(c.me).name)}</h1><p>${a.k === 'season' ? 'Champions of the' : 'Winners of the'} ${leagueOf(c.me).name}${a.k === 'cup' ? ' Cup' : ''}</p><span>${COIN}${num(a.coins)}${a.pack ? '<b>Gold Whistle Pack</b>' : ''}</span>`); const E = lineOf(c.me).eleven, ps = (hasMiko(c.me) && !E.includes('miko') ? ['miko'] : []).concat(E.includes('miko') ? ['miko'] : [], E.filter((x) => x !== 'miko' && byId(x).pos !== 'GK').slice(-6)).slice(0, 6).map(byId), id = S.settings.dance === 'surprise' ? DANCE_IDS[Math.random() * DANCE_IDS.length | 0] : S.settings.dance;
      const men = ps.map((p, i) => { const [x, z, y] = spot(DANCES[id].form, i, ps.length); return { look: p.look, kit: K, num: p.num, boot: p.boot, slot: i, pose: 'd_' + id, a: { i }, x, z: -z, yaw: y }; }), wide = 2 * Math.max(...men.map((m) => Math.abs(m.x) - m.z * 0.12)) + 2.1, draw = stage(cv, men, () => { const h = Math.max(4.9, wide * cv.offsetHeight / Math.max(1, cv.offsetWidth)); return { h, y: 0.75 + h * 0.19, pitch: 0.14 }; }, 60); let t0 = 0; s.tick = (dt) => { t0 += dt; draw(t0); }; fx('reveal', 1); juke.want(true, 1); const on = () => { sh.home(a.k); sh.stack = [['home', undefined], ['comps', undefined]]; }; s.back = () => { on(); return false; }; s.first = btn(s.el, 'bt go chb', 'Continue', on); s.hints = [];
    },
  });
}
