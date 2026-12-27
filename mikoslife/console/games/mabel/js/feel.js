// What scenes share: noticing things, looking where the cursor is, beds seen from above, the television, the bodies in colour.
import { B, K, c, n, h, seed, box, ell, dot, line, brush, rib, blob, at as put, tint, bleed, T, clamp, lerp, mix, glow, wash } from './brush.js';
import { S, to, panel, hot } from './stage.js'; import { I } from './input.js'; import { Snd, hers, his } from './audio.js'; import { headM, headT, hand, BASE, WEAR, HEADY } from './people.js'; import { ST } from './story.js'; import { flat } from './sets.js';
// noticing: colour goes into the thing, one more note of a tune, and it counts
export function notice(id, w = 1, who = 'm', v = .35) { if (!bleed(id)) return false; ST.near += w; ST.seen++; (who === 't' ? his : hers)(v); return true; }
export const act = (a, id, o) => tint(id || (a.who === 'm' ? 'mabel' : 'theo'), a.sx, a.sy - 60 * a.s, 260 * a.s, () => a.draw(o));
// she looks at whatever the hand is near. mx,my in the scene of her panel
export function look(a, mx, my, k = 1) { const hx = a.x + a.cur.lean * 90 * a.s, hy = a.y + HEADY[a.who] * a.s, dx = mx - hx, dy = my - hy, l = Math.hypot(dx, dy) || 1; const gx = clamp(dx / 190, -1, 1) * k, gy = clamp(dy / 190, -1, 1) * k; a.cur.gx = a.dst.gx = lerp(a.cur.gx, gx, .25); a.cur.gy = a.dst.gy = lerp(a.cur.gy, gy, .25); a.cur.tilt = a.dst.tilt = lerp(a.cur.tilt, clamp(dy / l * .1 * Math.sign(dx || 1), -.12, .12), .1); return l; }
export function turnTo(a, t, d = .4) { a.to({ turn: t }, d); }
export const setFlat = (o) => Object.assign(flat, { sky: '#c9d3d6', night: 0, lamp: 0, rain: 0, snow: 0, theo: false, plant: 0, bulb: -1, radio: false, mugT: false, mugM: true, coatM: true, coatT: false, umb: false, boxes: 0, dish: 0, table: true, pearlMug: null, glued: false, bare: 0, leaves: 1 }, o);
export const colours = (base, ids = []) => { T.base = base; for (const i of ids) T.o[i] = { a: 1, b: 1, t: 1, d: 1 }; };
export const drain = (ids, d = 4) => { for (const i of ids) bleed(i, 0, d); };
export const baseTo = (v, d = 5) => to(T, { base: v }, d, 'io');
// a sleeping (or not) head on a pillow, seen from above
export function sleeper(who, x, y, rot, f, s = 1.15) { tint(who === 'm' ? 'mabel' : 'theo', x, y, 160, () => { put(x, y, rot, s, () => { const w = WEAR[who]; rib([0, 60, 0, 130, 0, 260], who === 'm' ? [44, 104, 116] : [44, 112, 104], who === 'm' ? '#e9dcc3' : '#cfd9df', w.topD, 2); }); seed(who === 'm' ? 33 : 55); (who === 'm' ? headM : headT)(x, y, s, rot, { ...BASE, turn: 0, neck: 1, ...f }); }); }
export function tv(fn, dark = 0) { wash(-900, -600, 1800, 1200, dark ? '#3a3a48' : '#8f8c92', { n: 10 }); box(-446, -300, 892, 620, '#4a3f42', '#241d20', 3, 40); box(-420, -272, 840, 546, '#1d1a22', '#0f0d12', 2.4, 30); const g = B.g; g.save(); g.beginPath(); g.roundRect(-400, -250, 800, 500, 34); g.clip(); fn(); brush([-340, -190, -270, -225, -130, -232], '#ffffff', 9, .16); g.restore(); for (let i = 0; i < 2; i++) dot(330 + i * 34, 297, 8, '#8a7a74'); line([-120, -300, -210, -420], '#6a6468', 5); line([120, -300, 200, -430], '#6a6468', 5); }
export function pad(x, y, who, press = 0) { box(x - 62, y - 30, 124, 60, '#d9d2c8', '#6a6468', 2, 24); box(x - 44, y - 5, 24, 9, '#4a4650', null); box(x - 36, y - 13, 9, 24, '#4a4650', null); dot(x + 24, y + 4, 8, who === 't' ? K.blue : K.gold); dot(x + 42, y - 7 + press * 3, 8, K.coral); hand(x - 78, y + 74, .62, .72, who, { curl: .72, spread: .3, thumbFront: true, thumb: .9, flip: true }); hand(x + 78, y + 74, -.62, .72, who, { curl: .72, spread: .3, thumbFront: true, thumb: .9 - press * .2 }); }
// colour picked up by simply staying with a thing: spots = [{id,x,y,r,w,who}]
export function dwell(p, spots, need = .55) { const [mx, my] = p.local(); for (const s of spots) { if (s.done || (s.when && !s.when())) continue; const d = (mx - s.x) ** 2 + (my - s.y) ** 2 < s.r * s.r; if (d && p.over) { hot(); s.t = (s.t || 0) + S.dt * (I.down ? 3 : 1); if (s.t > need) { s.done = true; notice(s.id, s.w ?? .5, s.who); s.fn?.(); } } else s.t = Math.max(0, (s.t || 0) - S.dt); } }
export function* frames(d, f) { let t = 0; while (t < d) { f?.(t / d, t); t += S.dt; yield; } }
export function* until(f) { while (!f()) yield; }
