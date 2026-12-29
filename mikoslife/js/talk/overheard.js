// ============================================================================
//  js/talk/overheard.js: people talking to each other (2026-12-28, the owner: "make hundreads of more convo styles like that. i want to make the
//  world feel alive"). Two or more who stand or sit together (npclife.js SITS) and Miko close by and not in a hurry: one of the talks in
//  folk_a.js and folk_c.js (anywhere) or folk_b.js and folk_c.js (the ground they stand on: index.js GROUND, the same circles the animals use) floats between them, a line
//  at a time. Running off, a bark, or X with anybody ends it. A talk heard isn't heard again until all that fit have been (memory.js note).
//  S.plainTalk and S.noAlive turn it off. window.__overheard for tests.
// ============================================================================
import { THREE, S } from '../core.js';
import { talk, events, dog, people } from '../actors.js';
import { CLK } from '../daytime.js';
import { SITS } from '../npclife.js';
import { LIFE } from '../people.js';
import { readStories, hourTag } from './hash.js';
import { GROUND } from './index.js';
import { TALK, note, seaNow, wetNow, snowNow } from './memory.js';

const hyp = Math.hypot, R = (a, b) => a + Math.random() * (b - a);
const WHO = { couple: 'couple', photo: 'visit', map: 'visit', tour: 'visit', selfie: 'visit', friends: 'friends', chat: 'friends', coffee: 'friends', curb: 'friends', picnic: 'friends', eat: 'friends', calm: 'old', chess: 'old', cards: 'old', knit: 'old', birds: 'old', work: 'work', boxes: 'work', smoke: 'work', clean: 'work', delivery: 'work', dog: 'dog' };
const DAY = { m: 'morning', d: 'day', e: 'evening', n: 'night' }, ADULT = 0.72;
let ALL = null, asked = false; const OH = { on: null, cd: 6, said: 0, hold: 0 };
function load() { asked = true; Promise.all(['folk_a', 'folk_b', 'folk_c'].map(f => import(`./${f}.js`))).then(M => { ALL = M.flatMap(m => readStories(m.default)).map(s => ({ id: s.id.slice(1), who: s.cast[0], at: s.end, when: s.when, l: s.l })); }).catch(e => { console.warn('[talk]', e.message); ALL = []; }); }
const ground = (x, z) => { const G = new Set(); for (const g of GROUND) if (hyp(g[2][0] - x, g[2][1] - z) < g[3]) G.add(g[0].slice(2)); return G; };
function nowIs(w) { if (!w) return true; if (w === 'rain') return wetNow(); if (w === 'snow') return snowNow(); if (w === 'winter' || w === 'summer') return seaNow(LIFE.sea && LIFE.sea()) === w; return DAY[hourTag(CLK.hold ?? CLK.h ?? 12)] === w; }
/* a talk for these two, here and now: the ground's own first, then the ones for who they are, then any; new ones before old */
function pickFor(s) { const G = ground(s.x, s.z), me = WHO[s.a.L] || 'any', F = ALL.filter(q => (q.who.includes(me) || q.who.includes('any')) && (!q.at || G.has(q.at)) && nowIs(q.when)); let P = F.filter(q => !TALK.HEARD.has(q.id)); if (!P.length) { const by = new Map(F.map(q => [q.id, q])); for (const id of TALK.HEARD) if (by.has(id)) return by.get(id); return null; }
  const own = P.filter(q => q.at); if (own.length && Math.random() < 0.62) P = own; const mine = P.filter(q => q.who.includes(me)); if (mine.length && Math.random() < 0.7) P = mine; return P[Math.random() * P.length | 0]; }
const stand = b => { if (!b._tp) b._tp = { pos: new THREE.Vector3(), h: b.s || 1, lookT: 0, body: b }; b.isBody2 = true; b._tp.pos.set(b.px, b.py, b.pz); return b._tp; };
const able = m => m.st === 'on' && m.b.ready && m.b.px !== undefined && (m.b.s || 1) >= ADULT && !m.ro.kid && !m.ro.mv;
function start(s, q) { const M = s.mem.filter(able); if (M.length < 2) return false; const i = Math.random() * M.length | 0, a = M[i], b = M[(i + 1) % M.length]; OH.on = { s, q, who: [a.b, b.b], i: 0, t: 0.4, it: null }; s._oh = 1; return true; }
function stop(cd) { OH.on = null; OH.cd = cd; }
function tick(dt) { if (S.plainTalk || S.noAlive || S.indoor || S.cine || S.fly || S.menuOpen || !document.body.classList.contains('playing')) { OH.on = null; return; }
  if (!ALL) { if (!asked) load(); return; } const sp = dog.speed || 0;
  if (OH.on) { const D = OH.on, d = hyp(D.s.x - dog.pos.x, D.s.z - dog.pos.z);
    if (events.bark || d > 11 || !SITS.includes(D.s) || talk.length && talk[0] !== D.it) { if (D.it && talk[0] === D.it && d > 11) D.it.life = Math.min(D.it.life, D.it.t + 0.7); stop(16); return; }/* (she left, or somebody spoke to her) */
    if ((D.t -= dt) > 0) return; if (D.i >= D.q.l.length) { stop(R(18, 30)); return; }
    const [v, txt] = D.q.l[D.i], b = D.who[v], it = { p: stand(b), txt, t: 0, life: Math.min(16, 2.3 + txt.length * 0.058), range: 12 }; talk.length = 0; talk.push(it); D.it = it; D.t = it.life - 0.45; if (!b.inst) { b.rk = 'talk'; b.rT = it.life * 0.6; } if (++D.i === Math.min(3, D.q.l.length)) note(D.q.l.map(q => q[1]).join(' ')); OH.said++; return; }
  if ((OH.cd -= dt) > 0 || OH.hold || sp > 2.2 || talk.length || S.wildTalk) return; OH.cd = 0.7;
  let best = null, bd = 6.5; for (const s of SITS) { if (s._oh || s.st !== 'on' || s.mem.length < 2) continue; const d = hyp(s.x - dog.pos.x, s.z - dog.pos.z); if (d < bd && Math.abs(s.y - dog.pos.y) < 1.8 && s.mem.filter(able).length > 1) { bd = d; best = s; } } if (!best) return; const q = pickFor(best); if (q) start(best, q); }
people.push({ update: tick });
Object.assign(OH, { tick, pickFor, start, stop, all: () => ALL, load, ground }); if (typeof window !== 'undefined') window.__overheard = OH;
