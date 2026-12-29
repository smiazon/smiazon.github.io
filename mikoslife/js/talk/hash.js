// ============================================================================
//  js/talk: what the town says (2026-12-28, the owner: "make more dialogue, i want it to basically never repeat what someone is saying").
//  This file: how the plain text of the other files is read. No imports, so data/check_talk.js can use it in node.
//  A set is a block of text, one line of talk per line. A line may begin with when it fits, then a bar:
//    m morning (5-11)  d day (11-17)  e evening (17-21)  n night (21-5)  |  sp su fa wi the season  |  r rain  sn snow falling  |  k a child says it
//    "wi,n| Cold night." = in winter, at night.
//  Every line's id is five letters made from its words, so a line keeps its id wherever it is moved to.
// ============================================================================
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function idOf(t) { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x5bd1e995) >>> 0; b = (b ^ b >>> 15) >>> 0; } let n = (a ^ b) >>> 0, s = ''; for (let k = 0; k < 5; k++) { s += AB[n & 63]; n = k === 3 ? (b >>> 3) & 63 : n >>> 6; } return s; }
/* the first words of a line: two people near each other never begin the same way */
export const openOf = t => t.toLowerCase().replace(/[^a-zà-ÿ0-9' ]+/g, ' ').trim().split(/\s+/).slice(0, 2).join(' ');
export const TAGS = ['m', 'd', 'e', 'n', 'sp', 'su', 'fa', 'wi', 'r', 'sn', 'k'];
const TAG = /^((?:m|d|e|n|sp|su|fa|wi|r|sn|k)(?:,(?:m|d|e|n|sp|su|fa|wi|r|sn|k))*)\| */;
export function readSet(txt) { const L = []; for (let s of String(txt).split('\n')) { s = s.trim(); if (!s) continue; const g = TAG.exec(s), t = g ? s.slice(g[0].length) : s; L.push({ t, w: g ? g[1].split(',') : null, id: idOf(t), op: openOf(t) }); } return L; }
/* does the line fit now: any of its hours, any of its seasons, its weather */
const HR = ['m', 'd', 'e', 'n'], SE = ['sp', 'su', 'fa', 'wi'], WX = ['r', 'sn'];
export function fits(l, now) { if (!l.w) return !now.kid; let ok = true; for (const G of [HR, SE, WX]) { const w = l.w.filter(t => G.includes(t)); if (w.length && !w.some(t => now.tags.has(t))) ok = false; } if (l.w.includes('k') !== !!now.kid) ok = false; return ok; }
export const hourTag = h => h >= 5 && h < 11 ? 'm' : h >= 11 && h < 17 ? 'd' : h >= 17 && h < 21 ? 'e' : 'n';
/* the conversations between animals (js/wildstories.js has the same format) */
export function readStories(raw) { return raw.trim().split(/\n\s*\n/).map(b => { const L = b.split('\n').filter(s => s.trim()), [c, e, w] = L[0].replace(/^#\s*/, '').split('|').map(s => s.trim()); const l = L.slice(1).map(s => [+s[0], s.slice(2).trim()]); return { id: 's' + idOf(l.map(q => q[1]).join(' ')), cast: c.split(',').map(s => s.trim().split('/')), end: e, when: w || '', l }; }); }
