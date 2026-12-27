// The building blocks of the menus: tiles and rows that can be pointed at with a mouse, keys or a pad, cards, badges and little questions.
import { OWN, CARDS } from '../art/crests.js'; export { loadCrests } from '../art/crests.js';
import { Input } from '../core/input.js';
import { SFX, juke } from '../core/sound.js';
import { S } from '../core/save.js';
import { shoot } from '../art/booth.js';
import { CLUBS, ROYAL, teamOf, QUARTERS } from '../data/teams.js';
import { royal, royalTick } from './royal.js';
import { STATS, STATNAME, GKNAME } from '../data/db.js';
import { CAP } from '../match/controls.js';
export const el = (t, c, p, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; p?.append(e); return e; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ' ');
export const cap = (k) => `<kbd data-k="${k}">${CAP(k)}</kbd>`;
export const BALL = '<img class="bl" src="art/ball.webp" alt="">';
export const COIN = '<i class="coin"></i>', POINT = '<i class="point"></i>';

// ---- badges
const IC = {
  anchor: '<path d="M50 20a9 9 0 1 1 0 18a9 9 0 1 1 0-18M50 38v42M34 48h32M24 60c2 16 14 22 26 22s24-6 26-22"/>', silo: '<path d="M26 80V40a8 8 0 0 1 16 0v40M42 80V40a8 8 0 0 1 16 0v40M58 80V40a8 8 0 0 1 16 0v40M20 80h60M34 28h32"/>', dome: '<path d="M22 78h56M28 78V60h44v18M32 58c0-14 8-22 18-22s18 8 18 22M50 36V22M42 78V66h16v12"/>', lock: '<path d="M22 30l20 20-20 20M78 30L58 50l20 20M18 82h64M50 24v52"/>',
  star: '<path d="M50 20l9 20 22 2-17 14 6 22-20-12-20 12 6-22-17-14 22-2z"/>', flower: '<path d="M50 42a9 9 0 1 1 0 16a9 9 0 1 1 0-16M50 40c-14-14 14-14 0 0M50 60c-14 14 14 14 0 0M40 50c-14-14-14 14 0 0M60 50c14-14 14 14 0 0M50 62v20"/>', bolt: '<path d="M56 18L32 54h18l-6 28 26-38H52z"/>', moon: '<path d="M62 24a28 28 0 1 0 14 38a22 22 0 0 1-14-38z"/>', eye: '<path d="M18 50c16-24 48-24 64 0c-16 24-48 24-64 0zM50 40a10 10 0 1 1 0 20a10 10 0 1 1 0-20"/>', crown: '<path d="M22 74h56M24 66l-4-34 18 14 12-22 12 22 18-14-4 34z"/>', ball: '<path d="M50 22a28 28 0 1 1 0 56a28 28 0 1 1 0-56M50 38l12 9-5 14H43l-5-14z"/>', fish: '<path d="M20 50c14-20 34-20 46 0c-12 20-32 20-46 0zM66 50l16-14v28zM34 46h1"/>', wheel: '<path d="M50 20a30 30 0 1 1 0 60a30 30 0 1 1 0-60M50 20v60M20 50h60M29 29l42 42M71 29L29 71"/>', leaf: '<path d="M50 84V46M50 20l8 14 14-4-2 16 12 6-14 8 2 12-20-4-20 4 2-12-14-8 12-6-2-16 14 4z"/>',
};
// our own signs for the clubs of the big league: nothing here is taken from a real badge
Object.assign(IC, {
  tile: '<path d="M50 50C34 44 34 22 50 20C66 22 66 44 50 50C56 34 78 34 80 50C78 66 56 66 50 50C66 56 66 78 50 80C34 78 34 56 50 50C44 66 22 66 20 50C22 34 44 34 50 50"/>', lamp: '<path d="M42 80l4-42h8l4 42zM43 38v-14h14v14M36 80h28M57 27l22-8M57 34l22 6M43 27l-22-8M43 34l-22 6"/>', arch: '<path d="M14 42h72M20 42v36M80 42v36M50 42v36M20 74c0-20 30-20 30 0c0-20 30-20 30 0M26 30h48"/>', rain: '<path d="M32 52a13 13 0 0 1 3-26a18 18 0 0 1 34 2a12 12 0 0 1 0 24zM36 62l-5 14M52 62l-5 14M68 62l-5 14"/>',
  sun: '<path d="M50 34a16 16 0 1 1 0 32a16 16 0 1 1 0-32M50 14v10M50 76v10M14 50h10M76 50h10M25 25l7 7M68 68l7 7M25 75l7-7M68 32l7-7"/>', peak: '<path d="M12 76l26-44l13 21l9-13l28 36zM30 46l8 8l8-8"/>', clock: '<path d="M50 20a30 30 0 1 1 0 60a30 30 0 1 1 0-60M50 32v18l13 9"/>',
});
const OWNART = { fcb: ['tile', 4, 'M50 0H100V100H50z'], liv: ['lamp', 0, ''], psg: ['arch', 5, 'M0 0H100V34H0z'], mci: ['rain', 1, 'M0 62C20 54 34 70 50 62S82 54 100 62V100H0z'], rma: ['sun', 1, ''], bay: ['peak', 2, 'M0 100L100 20V100z'], ars: ['clock', 4, 'M0 0H26V100H0zM74 0H100V100H74z'] };
const SH = ['M50 4L92 16V52C92 76 72 90 50 97C28 90 8 76 8 52V16Z', 'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92', 'M10 8H90V66L50 96L10 66Z', 'M50 3L95 50L50 97L5 50Z', 'M9 8Q50 0 91 8V48C91 76 72 91 50 97C28 91 9 76 9 48Z', 'M31 5H69L95 31V69L69 95H31L5 69V31Z'];
export const ICONS = Object.keys(IC);
// flags of the countries, 100 by 100, cut round
const MAPLE = 'M50 22l5 10 8-3-2 14 8-7 2 5 9-1-4 9 4 3-15 11 2 6-15-2v12h-4V67l-15 2 2-6-15-11 4-3-4-9 9 1 2-5 8 7-2-14 8 3z', rect = (c, x, y, w, h) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}H${x}z"/>`, starP = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.4 : r; return (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); }).join('L') + 'Z';
const FLAGS = {
  col: rect('#fcd116', 0, 0, 100, 50) + rect('#003893', 0, 50, 100, 25) + rect('#ce1126', 0, 75, 100, 25), bra: rect('#009739', 0, 0, 100, 100) + '<path fill="#fedd00" d="M50 14L94 50 50 86 6 50z"/><circle cx="50" cy="50" r="19" fill="#012169"/><path d="M32 46q20-6 36 9" stroke="#fff" stroke-width="4" fill="none"/>',
  por: rect('#046a38', 0, 0, 40, 100) + rect('#da291c', 40, 0, 60, 100) + '<circle cx="40" cy="50" r="17" fill="none" stroke="#ffe900" stroke-width="5"/><path fill="#fff" stroke="#da291c" stroke-width="4" d="M31 40h18v12q-2 9-9 11-7-2-9-11z"/>', eng: rect('#fff', 0, 0, 100, 100) + rect('#ce1124', 41, 0, 18, 100) + rect('#ce1124', 0, 41, 100, 18),
  jpn: rect('#fff', 0, 0, 100, 100) + '<circle cx="50" cy="50" r="26" fill="#bc002d"/>', can: rect('#fff', 0, 0, 100, 100) + rect('#d80621', 0, 0, 18, 100) + rect('#d80621', 82, 0, 18, 100) + `<path fill="#d80621" d="${MAPLE}"/>`, fra: rect('#000091', 0, 0, 34, 100) + rect('#fff', 34, 0, 32, 100) + rect('#e1000f', 66, 0, 34, 100),
  esp: rect('#aa151b', 0, 0, 100, 100) + rect('#f1bf00', 0, 27, 100, 46), chn: rect('#ee1c25', 0, 0, 100, 100) + `<path fill="#ff0" d="${starP(36, 44, 20)}${starP(64, 26, 7)}${starP(73, 39, 7)}${starP(73, 54, 7)}${starP(64, 67, 7)}"/>`,
  kor: rect('#fff', 0, 0, 100, 100) + '<g transform="rotate(-33 50 50)"><path fill="#cd2e3a" d="M28 50a22 22 0 0 1 44 0"/><path fill="#0047a0" d="M28 50a22 22 0 0 0 44 0"/><circle cx="39" cy="50" r="11" fill="#cd2e3a"/><circle cx="61" cy="50" r="11" fill="#0047a0"/></g><g stroke="#111" stroke-width="3.4"><path d="M17 33l11-15M21 36l11-15M25 39l11-15M64 24l11 15M68 21l11 15M72 18l11 15M17 67l11 15M21 64l11 15M25 61l11 15M64 76l11-15M68 79l11-15M72 82l11-15"/></g>',
  cod: rect('#007fff', 0, 0, 100, 100) + `<path d="M0 100L100 0" stroke="#f7d618" stroke-width="30"/><path d="M0 100L100 0" stroke="#ce1021" stroke-width="20"/><path fill="#f7d618" d="${starP(29, 29, 15)}"/>`, rsa: rect('#e03c31', 0, 0, 100, 50) + rect('#001489', 0, 50, 100, 50) + '<path d="M-6 -8L46 50L-6 108M46 50H106" stroke="#fff" stroke-width="34" fill="none"/><path fill="#ffb81c" d="M0 8L36 50 0 92z"/><path d="M-6 -8L46 50L-6 108M46 50H106" stroke="#007749" stroke-width="20" fill="none"/><path fill="#000" d="M0 22L24 50 0 78z"/>',
};
let cut = 0; const roundFlag = (f, cls) => { const i = 'fc' + ++cut; return `<svg class="crest ${cls}" viewBox="0 0 100 100"><clipPath id="${i}"><circle cx="50" cy="50" r="44"/></clipPath><g clip-path="url(#${i})">${FLAGS[f]}</g><circle cx="50" cy="50" r="44" fill="none" stroke="#14181c" stroke-width="4"/></svg>`; };
const dark = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 < 150; };
const shield = (b, cls) => { const [ic, sh, cut2] = OWNART[b.id] || ['ball', 0, ''], P = SH[sh], i = 'sh' + ++cut, m = b.mono, ink = b.id === 'rma' ? '#1c2a55' : m[2]; return `<svg class="crest ${cls}" viewBox="0 0 100 100"><clipPath id="${i}"><path d="${P}"/></clipPath><g clip-path="url(#${i})"><path d="M0 0h100v100H0z" fill="${m[0]}"/>${cut2 ? `<path d="${cut2}" fill="${m[1]}"/>` : ''}<path d="M0 60h100v24H0z" fill="${dark(m[0]) ? '#fbf8ef' : '#1c2a55'}"/></g><path d="${P}" fill="none" stroke="${ink}" stroke-width="3" transform="translate(5 5) scale(.9)"/><path d="${P}" fill="none" stroke="#14181c" stroke-width="4"/><g fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" transform="translate(24 9) scale(.52)">${IC[ic] || ''}</g><text x="50" y="80" text-anchor="middle" font-family="DIN Condensed, Arial Narrow, sans-serif" font-weight="700" font-size="24" letter-spacing="1.5" fill="${dark(m[0]) ? '#14181c' : '#fff'}">${b.text}</text></svg>`; };
export const badge = (b, cls = '') => OWN.has(b.id) ? `<img class="crest ${cls}" src="${OWN.get(b.id)}" alt="">` : b.flag ? roundFlag(b.flag, cls) : b.mono ? shield(b, cls) : `<svg class="crest ${cls}" viewBox="0 0 100 100"><path d="${SH[b.shape | 0] || SH[0]}" fill="${b.a}" stroke="#14181c" stroke-width="4"/><path d="${SH[b.shape | 0] || SH[0]}" fill="none" stroke="${b.b}" stroke-width="3.4" transform="translate(6.5 6.5) scale(.87)"/><g fill="none" stroke="${b.b}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" transform="translate(15 14) scale(.7)">${IC[b.icon] || IC.ball}</g></svg>`;
export const crestOf = (t) => t.flag ? { id: t.id, flag: t.flag } : t.mono ? { id: t.id, mono: t.mono, text: t.short } : ({ id: t.id, shape: { qua: 0, sil: 2, bon: 1, can: 0 }[t.id] ?? 0, icon: t.crest || t.icon, a: t.home?.c1 === '#f4f0e6' ? '#b8253a' : (t.home || t.kit).c1, b: { qua: '#f3efe2', sil: '#26262c', bon: '#f4f0e6', can: '#f2d23c' }[t.id] || (t.home || t.kit).c2 });

// ---- pictures of players: painted once by data/console/sim/bake.js, one file each
export const pic = (p) => `<img class="face" src="art/${CARDS.has(p.id) ? 'crests/' : ''}p/${p.id}.webp" alt="" decoding="async" draggable="false">`;
export const clubKit = (p) => p.magic ? ROYAL : CLUBS[p.club]?.kit || CLUBS.leg.kit;
const CREST = { par: ['leaf', 1], mil: ['wheel', 2], pla: ['crown', 0], gri: ['bolt', 3], sth: ['star', 1], ver: ['fish', 1], hoc: ['flower', 0], leg: ['moon', 0] };
export const clubBadge = (id, cls) => { if (id === 'miko') return badge({ icon: 'crown', shape: 0, a: ROYAL.c1, b: '#f2cf6a' }, cls); const t = teamOf(id); if (t) return badge(crestOf(t), cls); const c = CREST[id] || ['ball', 0], k = (CLUBS[id] || CLUBS.leg).kit; return badge({ icon: c[0], shape: c[1], a: k.c1, b: k.c2 }, cls); };
const FLAG = [['#1d4f9c', '#ffffff', 0], ['#3a3e48', '#e0a030', 1], ['#c62c3a', '#ffffff', 2], ['#2f9fd0', '#f7e3a1', 0], ['#e2632c', '#fff3dc', 1], ['#5a3f8c', '#f2d23c', 2], ['#1c1c22', '#d03a40', 0], ['#2e7d4a', '#ffffff', 1]];
/** the flag of the quarter of town a player comes from */
export const flag = (q) => { if (!q) return ''; const f = FLAG[Math.max(0, QUARTERS.indexOf(q))]; return `<svg class="fl" viewBox="0 0 30 20"><path fill="${f[0]}" d="M0 0h30v20H0z"/><path fill="${f[1]}" d="${f[2] === 0 ? 'M0 7h30v6H0z' : f[2] === 1 ? 'M11 0h8v20h-8z' : 'M0 0l30 20h-9L0 6zM30 0L0 20h9L30 6z'}"/></svg>`; };
/** his stars: skill moves, and the weak foot */
export const STAR = '<svg viewBox="0 0 20 20"><path d="M10 1.300l2.700 5.500 6 .9-4.350 4.200 1 6L10 15.100 4.650 17.900l1-6L1.300 7.700l6-.9z"/></svg>';
export const starline = (n, t = '') => `<span class="str${n > 5 ? ' six' : ''}"${t ? ` title="${t}"` : ''}>${Array.from({ length: Math.max(5, n) }, (_, i) => STAR.replace('<svg', `<svg class="${i < n ? 'y' : ''}"`)).join('')}</span>`;
export const starRow = (p) => (p.pos === 'GK' && !p.magic ? (p.legend ? 'Old days' : '') : `<span class="two2"><u>${p.skill}${STAR} Skill</u><u>${p.weak || 3}${STAR} Weak</u></span>`);
/** a player's card. back: starts face down, turn it with flip() */
export function card(p, o = {}) {
  if (p.magic) return royal(o);
  const c = el('div', `card t-${p.tier}${p.icon === 'king' ? ' king' : ''}${p.rare ? ' rare' : ''} ${o.cls || ''}`); if (o.f) c.classList.add('f'); if (o.back) c.classList.add('down'); const nm = p.pos === 'GK' ? GKNAME : STATNAME;
  c.innerHTML = `<div class="ci"><div class="fr"><div class="cbg"><i></i></div>${pic(p)}<div class="ov"><b>${p.ovr}</b><span>${o.pos || p.pos}</span>${clubBadge(p.club)}${flag(p.quarter)}</div><div class="cn">${esc(p.name)}</div><div class="cs">${[0, 3, 1, 4, 2, 5].map((i) => `<span><b>${p.st[STATS[i]]}</b>${nm[STATS[i]]}</span>`).join('')}</div><div class="cf">${starRow(p)}</div>${p.icon && p.line ? `<i class="ln">${esc(p.line)}</i>` : ''}<u class="sh"></u></div><div class="bk"><div class="cbg"><i></i></div><img src="art/ball.webp" alt=""></div></div>`; c.p = p; return c;
}
export function flip(c, loud = 1) { if (!c.classList.contains('down')) return; if (c.turn) { c.classList.remove('down'); c.turn(0); c.burst(60); if (loud) SFX.flip(); return; } c.classList.remove('down'); c.classList.add('turned'); if (loud) SFX.flip(); }
/** a small card for the pitch and the bench */
export const chip = (p) => `<div class="cbg"><i></i></div>${pic(p)}<b class="o">${p.ovr}</b><span class="n">${esc(p.name)}</span>`;
/** the badge of either side of a match */
export const sideBadge = (o, k, cls) => { const t = teamOf(o.teams[k].id); return o.mode === 'ut' ? (k ? badge({ ...crestOf(o.rival), shape: o.shape || 0 }, cls) : badge(S.data.badge, cls)) : t ? badge(crestOf(t), cls) : ''; };
/** the arrow of form: up is a good week */
export const arrow = (f) => `<svg class="ar" viewBox="0 0 20 20" style="transform:rotate(${[90, 45, 0, -45, -90][f + 2]}deg)"><circle cx="10" cy="10" r="9.5" fill="${['#c8321f', '#e07b1c', '#c9ab16', '#7fb51f', '#1f9a3a'][f + 2]}"/><path fill="#fff" d="M3.500 8h7V4.300L17 10l-6.500 5.700V12h-7z"/></svg>`;
/** numbers that count up */
export function count(e, to, sec = 0.7, f = num) { const t0 = performance.now(); const go = () => { const u = Math.min(1, (performance.now() - t0) / sec / 1000), v = to * (1 - (1 - u) ** 3); e.textContent = f(v); if (u < 1 && e.isConnected) requestAnimationFrame(go); }; go(); }
// a card leans toward the pointer and the light runs over it
let lean = null; addEventListener('pointermove', (e) => { const c = e.target.closest?.('.card:not(.t-royal), .tk'); if (lean && lean !== c) { lean.style.removeProperty('--rx'); lean.style.removeProperty('--ry'); lean.style.removeProperty('--mx'); lean = null; } if (!c || c.classList.contains('empty')) return; lean = c; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--ry', ((x - 0.5) * 26).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 20).toFixed(1) + 'deg'); c.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); });

// ---- pointing
export class Nav {
  constructor() { this.cur = null; this.root = null; addEventListener('mousemove', (e) => { this.mouse = true; const f = e.target.closest?.('.f'); if (f && f !== this.cur && this.root?.contains(f)) this.focus(f, true); }); addEventListener('click', (e) => { const f = e.target.closest?.('.f'); if (!f || !this.root?.contains(f)) return; const a = e.target.closest('[data-d]'); this.focus(f, true); if (a && f._lr) { f._lr(+a.dataset.d); SFX.move(); return; } this.act(f, e); }); }
  within(root, first) { this.root = root; const l = first || root.querySelector('.f.first') || root.querySelector('.f'); this.cur = null; if (l) this.focus(l, true); }
  focus(e, quiet) { if (!e || e === this.cur) return; this.cur?.classList.remove('on'); this.cur = e; e.classList.add('on'); if (!quiet) SFX.move(); e._in?.(); if (!quiet) { const s = e.closest('.scroll'); if (s) { const a = e.getBoundingClientRect(), b = s.getBoundingClientRect(); if (a.top < b.top + 8) s.scrollTop -= b.top + 20 - a.top; else if (a.bottom > b.bottom - 8) s.scrollTop += a.bottom - b.bottom + 20; } } }
  act(f) { if (f.classList.contains('dead')) { SFX.no(); return; } if (f._go) { f._go(f); } else if (f._lr) { f._lr(1); SFX.move(); } }
  move(d) { const c = this.cur; if (!c || !c.isConnected) { const f = this.root?.querySelector('.f'); if (f) this.focus(f); return; } if ((d === 'left' || d === 'right') && c._lr) { c._lr(d === 'left' ? -1 : 1); SFX.move(); return; } const a = c.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = 1e9; for (const f of this.root.querySelectorAll('.f')) { if (f === c || !f.offsetParent && f.offsetWidth === 0) continue; const b = f.getBoundingClientRect(); if (!b.width) continue; const bx = b.left + b.width / 2, by = b.top + b.height / 2; const h = d === 'left' || d === 'right', fw = h ? (d === 'right' ? bx - ax : ax - bx) : d === 'down' ? by - ay : ay - by; if (fw < 4) continue; const gap = h ? (d === 'right' ? b.left - a.right : a.left - b.right) : d === 'down' ? b.top - a.bottom : a.top - b.bottom; if (gap < -Math.min(h ? a.width : a.height, h ? b.width : b.height) * 0.5) continue; const over = h ? Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)), side = h ? Math.abs(by - ay) : Math.abs(bx - ax); const s = Math.max(0, gap) + over * 3 + side * 0.35; if (s < bs) { bs = s; best = f; } } if (best) this.focus(best); }
}
/** a tile or button. go: what happens */
export function btn(p, cls, html, go, o = {}) { const b = el('div', 'f ' + cls, p, html); b._go = (x) => { if (!o.silent) SFX.ok(); go(x); }; if (o.first) b.classList.add('first'); if (o.on) b._in = o.on; return b; }
/** a row whose value turns left and right */
export function row(p, label, list, get, set, o = {}) { const r = el('div', 'f row ' + (o.cls || ''), p); let names; const draw = () => { names = (typeof list === 'function' ? list() : list).map((x) => (Array.isArray(x) ? x : [x, String(x)])); const i = Math.max(0, names.findIndex((n) => n[0] === get())); r.innerHTML = `<span>${label}</span><div class="v"><a data-d="-1">&#9664;</a><b>${o.show ? o.show(names[i][0], names[i][1]) : names[i][1]}</b><a data-d="1">&#9654;</a></div>`; }; r._lr = (d) => { const i = Math.max(0, names.findIndex((n) => n[0] === get())); set(names[(i + d + names.length) % names.length][0]); draw(); o.after?.(); }; r.draw = draw; if (o.go) r._go = o.go; draw(); return r; }
export const stars = (ovr) => { const n = Math.max(1, Math.min(5, (ovr - 58) / 5)); return `<span class="stars"><i style="width:${Math.round(n * 2) / 2 * 20}%"></i></span>`; };

// ---- the frame around every screen
export class Shell {
  constructor(ui, over) { this.ui = ui; this.over = over; this.nav = new Nav(); this.stack = []; this.cur = null; this.modal = []; this.toastEl = el('div', 'song', over); juke.listeners.add((s) => this.song(s)); this.defs = {}; this.msg = el('div', 'msgs', over); this.back0 = el('div', 'back', ui, '<i class="b4"></i>'); }
  add(defs) { Object.assign(this.defs, defs); }
  open(name, arg, how = 1) { const old = this.cur; const d = this.defs[name]; if (!d) throw new Error('no screen ' + name); if (old) { old.gone?.(); old.el.classList.add(how > 0 ? 'outl' : 'outr'); const e = old.el; setTimeout(() => e.remove(), 200); } const s = (this.cur = { name, arg, keys: {} }); s.el = el('section', `scr s-${name} ${how > 0 ? 'inr' : 'inl'}`); this.ui.append(s.el); this.ui.classList.add('on'); this.ui.dataset.s = name; this.shards?.want(name === 'home'); d(s, arg || {}); this.foot(s); this.nav.within(s.el, s.first); if (old) SFX.swipe(); return s; }
  go(name, arg) { if (this.cur) this.stack.push([this.cur.name, this.cur.arg]); return this.open(name, arg, 1); }
  back() { if (this.modal.length) { const m = this.modal[this.modal.length - 1]; m.esc ? m.esc() : this.close(); SFX.back(); return; } if (this.cur?.back) { if (this.cur.back() !== true) return; } const b = this.stack.pop(); if (!b) return; SFX.back(); this.open(b[0], b[1], -1); }
  home(name, arg) { this.stack = []; return this.open(name, arg, -1); }
  again() { const c = this.cur; this.open(c.name, c.arg, 1); }
  hide() { this.cur?.gone?.(); this.cur?.el.remove(); this.cur = null; this.stack = []; while (this.modal.length) this.modal.pop().el.remove(); this.ui.classList.remove('on'); }
  head(s, title, sub, right) { const h = el('header', '', s.el, `<img src="art/ball.webp" alt=""><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}<div class="hr">${right ?? ''}</div>`); return h; }
  purse(s) { const h = s.el.querySelector('.hr'); if (h) h.innerHTML = `<span>${COIN}${num(S.data.coins)}</span><span>${POINT}${num(S.data.points)}</span>`; }
  foot(s) { const f = el('footer', '', s.el); const H = s.hints || [['ok', 'Choose'], ['back', 'Back']]; f.innerHTML = H.map(([k, t]) => `<span data-h="${k}">${cap(k)}${t}</span>`).join(''); f.querySelectorAll('[data-h]').forEach((x) => { const k = x.dataset.h; if (k === 'back') x.onclick = () => this.back(); else if (s.keys[k]) x.onclick = () => s.keys[k](); }); }
  hint(H) { const s = this.cur; s.hints = H; s.el.querySelector('footer')?.remove(); this.foot(s); }
  /** a box over the screen. buttons: [[text, fn]] */
  ask(title, text, buttons, o = {}) { SFX.pop(); const e = el('div', 'ask ' + (o.cls || ''), this.over); const b = el('div', 'box', e); if (title) el('h2', '', b, title); if (text) el('p', '', b, text); o.build?.(b); const r = el('div', 'bs', b); const m = { el: e, prev: [this.nav.root, this.nav.cur], esc: o.esc }; this.modal.push(m); buttons.forEach(([t, fn, c], i) => btn(r, 'bt ' + (c || ''), t, () => { this.close(); fn?.(); }, { first: i === 0 })); this.nav.within(e); return m; }
  close() { const m = this.modal.pop(); if (!m) return; m.el.remove(); if (m.prev[0]?.isConnected) this.nav.within(m.prev[0], m.prev[1]?.isConnected ? m.prev[1] : null); }
  /** a layer with its own things to point at */
  layer(cls, build, esc) { const e = el('div', 'layer ' + cls, this.over); const m = { el: e, prev: [this.nav.root, this.nav.cur], esc }; this.modal.push(m); build(e); this.nav.within(e); return m; }
  say(t, cls = '') { const m = el('div', 'msg ' + cls, this.msg, t); setTimeout(() => m.classList.add('bye'), 2600); setTimeout(() => m.remove(), 3000); }
  song(s) { const t = this.toastEl; t.innerHTML = `<i></i><div><small>Now playing</small><b>${esc(s.title)}</b><span>${esc(s.band)}</span></div><a>${cap('nextsong')}Next</a>`; t.querySelector('a').onclick = () => juke.next(); t.querySelector('kbd').textContent = Input.device === 'pad' ? 'RS' : 'N'; t.classList.remove('on'); t.classList.toggle('up', this.modal.length > 0); void t.offsetWidth; if (this.cur) t.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('on'), 6500); }
  tick(dt, t) {
    this.shards?.tick(dt); royalTick(dt);
    const dv = Input.device; if (dv !== this.dv) { this.dv = dv; for (const k of document.querySelectorAll('kbd[data-k]')) k.textContent = CAP(k.dataset.k); } const c = this.cur, m = this.modal.length; for (const d of ['up', 'down', 'left', 'right']) if (Input.menu(d)) { if (!m && c?.move?.(d)) continue; this.nav.move(d); }
    const typing = document.activeElement?.tagName === 'INPUT'; if (Input.menu('confirm') && !(typing && Input.hit('Space'))) { const f = this.nav.cur; if (f && f.isConnected) this.nav.act(f); } if (Input.menu('back') && !(typing && Input.hit('Backspace'))) this.back(); else if (!m && !typing && c) for (const k of ['x', 'y', 'tabPrev', 'tabNext', 'start']) if (Input.menu(k)) { const n = { tabPrev: 'prev', tabNext: 'next' }[k] || k; if (c.keys[n]) c.keys[n](); }
    if (!typing && (Input.hit('KeyN') || Input.padHit(11)) && juke.on) juke.next(); if (this.cur) this.cur.tick?.(dt, t); this.modal[this.modal.length - 1]?.tick?.(dt, t);
  }
}
/** figures that move, drawn into a canvas of a tile */
export function stage(cv, men, view, hz = 30) { let last = 0; return (t, force) => { if (!cv.isConnected || (!force && Math.abs(t - last) < 1 / hz)) return; last = t; const r = cv.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio || 1), w = Math.max(2, Math.round(cv.offsetWidth * k)), h = Math.max(2, Math.round(cv.offsetHeight * k)); if (!r.width) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } for (const m of men) m.t = t + (m.off || 0); shoot(cv.getContext('2d'), w, h, men, typeof view === 'function' ? view(t) : view); }; }
