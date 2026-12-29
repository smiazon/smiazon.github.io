// ============================================================================
//  Wild animals telling each other things (2026-12-27, the owner: "random conversations if youre with in a 5 meter radius, but only for wild
//  animals. they are staying still talking to eachother about a deep story ... naturally fades the convo and then they part or walk together away.
//  and you can even talk to them after but they do regular talk, like gta6 for example, if you walk away nothing happens").
//  A couple of small meetings are kept round Miko, put down where she cannot see it happen: two or three raccoons, rats, squirrels, foxes, pigeons,
//  gulls, ducks or rabbits, standing face to face. Within 5 m she hears them (wildstories.js). If she leaves, they go on without her. The end of a
//  story comes slower and fainter, nobody speaks for a moment, then they go their own ways or walk off side by side. After that X gets ordinary talk.
//  Kept in miko.wild.v1: which stories she has heard, so new ones come first. S.noWild turns it off. window.__wild for tests.
// ============================================================================
import { S, camera, R, clamp, angDiff, damp, THREE, solidAt } from './core.js';
import { talk, events, dog, audioQ, shadowAt, critters } from './actors.js';
import { Body, seeded, PEOPLE } from './people.js';
import { heightAt, maskAt, M, npcBody, isOpenNPC } from './world.js';
import { CLK } from './daytime.js';
import { Q as QU } from './quality.js';
import { STORIES, REGULAR, SHUSH } from './wildstories.js';
import { factMeet, factLine } from './wildfacts.js';
import { beast } from './talk/memory.js';/* (2026-12-28, the owner: "for the animals i want thousands of unique phrases but they talk to you how a regular human in real life would") */
import { readStories } from './talk/hash.js'; import { TALES } from './talk/index.js';

const hyp = Math.hypot, sn = Math.sin, cs = Math.cos, TAU = Math.PI * 2, pick = a => a[Math.random() * a.length | 0];
const HEAR = 5, LOSE = 6.6;/* metres: where she begins to hear them, where she no longer does */
const KEY = 'miko.wild.v1', HAD = { h: {} }; try { Object.assign(HAD, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {} if (!HAD.h) HAD.h = {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(HAD)); } catch (e) {} };
import('./save.js').then(m => m.onWipe && m.onWipe.push(() => { HAD.h = {}; save(); })).catch(() => {});

/* each kind: the model, its size, the room it takes, how fast it walks, how high its words hang */
const KIND = {
  raccoon: { kit: 'raccoon', s: 1.0, r: 0.46, v: 0.62, h: 0.25, look: r => ({ a: [0xc89088, 0, 0x5a524c], b: [0, 0, 0] }), sh: [0.4, 0.6] },
  rat: { kit: 'rat', s: 1.3, r: 0.24, v: 0.5, h: 0.1, look: r => ({ a: [0xc89088, 0, [0x5a524c, 0x8a7a68, 0x3e3a36, 0xb8aca0][r() * 4 | 0]], b: [0, 0, 0] }), sh: [0.14, 0.24] },
  squirrel: { kit: 'squirrel', s: 1.25, r: 0.24, v: 0.7, h: 0.16, look: () => ({ a: [0, 0, 0], b: [0, 0, 0] }), sh: [0.16, 0.3] },
  fox: { kit: 'fox', s: 1.05, r: 0.52, v: 0.85, h: 0.3, look: r => ({ a: [0, 0, r() < 0.8 ? 0xc85a24 : 0xa8481c], b: [0xf4ece0, 0, 0] }), sh: [0.4, 0.75] },
  pigeon: { kit: 'pigeon', s: 1.15, r: 0.2, v: 0.38, h: 0.13, bird: 1, look: r => ({ a: [0, 0, [0x6f7889, 0x5a6070, 0x9ea3ad, 0x7a5e52, 0xd6d6d2][r() * 5 | 0]], b: [0xb86a64, 0, 0] }), sh: [0.14, 0.2] },
  gull: { kit: 'gull', s: 1.05, r: 0.28, v: 0.4, h: 0.18, bird: 1, look: () => ({ a: [0, 0, 0xffffff], b: [0, 0, 0] }), sh: [0.18, 0.28] },
  duck: { kit: 'duck', s: 1.05, r: 0.28, v: 0.34, h: 0.18, bird: 1, look: () => ({ a: [0, 0, 0], b: [0, 0, 0] }), sh: [0.18, 0.3] },
  /* (2026-12-27, the owner: "more animals around the area who talk ... have more loose dogs around") dogs of their own, off the lead, and the cats */
  dog: { kit: 'dogF', s: 0.95, r: 0.5, v: 1.0, h: 0.34, dog: 1, look: () => ({ a: [0, 0, 0xd8b07a], b: [0xe9d1a4, 0, 0] }), sh: [0.4, 0.75] },
  cat: { kit: 'cat', s: 1.0, r: 0.34, v: 0.6, h: 0.2, look: r => ({ a: [0, 0, [0x3a3638, 0xc98a4a, 0x8c8a88, 0xe9e2d6, 0x6b4a36][r() * 5 | 0]], b: [0xf0e8dc, 0, 0] }), sh: [0.24, 0.42] },
  bunny: { kit: 'bunny', s: 1.25, r: 0.24, v: 0.6, h: 0.17, hop: 1, look: r => ({ a: [0, 0, [0x8a6a4e, 0xb8a48c, 0x6a625a][r() * 3 | 0]], b: [0, 0, 0] }), sh: [0.16, 0.28] },
};
/* the loose dogs' builds and coats: [build, size, coat, belly] */
const COATS = [['dogF', 1.18, 0xd8b07a, 0xe9d1a4], ['dogP', 1.12, 0x1c1b1f, 0xdedad2], ['dogP', 1.14, 0x5c5f68, 0xeeeeea], ['dogCorgi', 1.05, 0xc8742e, 0xf3ede2], ['dogFluff', 1.05, 0xf2ede4, 0xf2ede4], ['dogF', 0.8, 0xc58848, 0xf1ece2], ['dogLow', 0.96, 0x7a3e1e, 0x8c4c28], ['dogPug', 0.8, 0xd9b98b, 0xd9b98b], ['dogP', 1.06, 0x9a6a3c, 0xe8d8bc], ['dogF', 1.0, 0x4a3426, 0xb89472], ['dogLow', 0.9, 0xb9b2a6, 0xece6da], ['dogP', 0.86, 0xc9682c, 0xf3e5cc]];
export const WILD = { on: !/[?&]nowild\b/.test(location.search), meets: [], err: null, said: 0 };
let SEED = 9100, T = 0, spawnT = 5, scanT = 0, cand = null, coolT = 0, still = null;

// ---------------------------------------------------------------- where: a flat dry place on foot, out of her sight, off the cars' road
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(new THREE.Vector3(), 0.9);
const seen = (x, z) => { _sp.center.set(x, heightAt(x, z) + 0.3, z); return _fr.intersectsSphere(_sp); };
const dry = (x, z) => { const m = maskAt(x, z); return m === M.WALK || m === M.PARK || m === M.RES || (m === M.FREE && isOpenNPC(x, z)); };
const free = (x, z, y) => dry(x, z) && !npcBody(x, z) && !solidAt(x, z, y + 0.1, 0.16);
function spotOk(x, z, r) { const y = heightAt(x, z); if (!Number.isFinite(y) || !free(x, z, y)) return false;
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, px = x + sn(a) * r, pz = z + cs(a) * r, h = heightAt(px, pz); if (Math.abs(h - y) > 0.14 || !free(px, pz, h)) return false; } return true; }
const near = (x, z, m, r) => { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; for (const d of [r * 0.5, r]) if (maskAt(x + sn(a) * d, z + cs(a) * d) === m) return true; } return false; };
function place() { const g = dog.speed > 0.4 ? dog.yaw : Math.random() * TAU;
  for (let k = 0; k < 70; k++) { const a = k < 40 ? g + R(-1.1, 1.1) : Math.random() * TAU, d = R(17, 46), x = dog.pos.x + sn(a) * d, z = dog.pos.z + cs(a) * d;
    if (Math.abs(heightAt(x, z) - dog.pos.y) > 4 || !spotOk(x, z, k < 35 ? 0.7 : 0.5) || (d < 30 && seen(x, z))) continue; if (WILD.meets.some(m => hyp(m.x - x, m.z - z) < (m.loose ? 6 : 22))) continue;
    return { x, z, park: maskAt(x, z) === M.PARK, water: near(x, z, M.WATER, 22) }; } return null; }
/* a story that belongs here and now, the ones she hasn't heard first */
function choose(p) { const h = CLK.hold ?? CLK.h, night = h >= 19 || h < 6.5, rain = /rain|storm|shower/.test(S.weather || ''), snow = S.weather === 'snow';
  const ok = s => !WILD.meets.some(m => m.st0 === s) && s.cast.every(c => c.some(k => PEOPLE.kits[KIND[k].kit])) && (!s.when || (s.when === 'night' && night) || (s.when === 'day' && !night && !rain) || (s.when === 'rain' && rain) || (s.when === 'snow' && snow) || (s.when === 'park' && p.park && !rain) || (s.when === 'water' && p.water));
  const L = STORIES.filter(ok); if (!L.length) return null; const lo = Math.min(...L.map(s => HAD.h[s.id] || 0)); let P = L.filter(s => (HAD.h[s.id] || 0) === lo);
  const spec = P.filter(s => s.when === 'rain' || s.when === 'snow' || s.when === 'water' || s.when === 'park'); if (spec.length && Math.random() < 0.6) P = spec; return pick(P); }
let coatN = Math.random() * 12 | 0;
function bodyOf(K, r) { if (!K.dog) return new Body(r, { kit: K.kit, scarf: false, s: K.s * R(0.94, 1.06), look: K.look(r) }); const [kit, s, a, b] = COATS[coatN = (coatN + 5) % COATS.length]; return new Body(r, { kit: PEOPLE.kits[kit] ? kit : 'dogF', scarf: false, s: s * R(0.95, 1.05), look: { a: [0, 0, a], b: [b, 0, 0] } }); }
/* who tells the place: two loose dogs, a dog and a cat, or two of the wild ones */
const PAIRS = [['dog', 'dog'], ['dog', 'dog'], ['dog', 'cat'], ['cat', 'cat'], ['pigeon', 'pigeon'], ['squirrel', 'dog'], ['raccoon', 'cat'], ['gull', 'gull']];
function factAt(p) { const PR = PAIRS.filter(q => q.every(k => PEOPLE.kits[KIND[k].kit])); if (!PR.length) return null; const c = pick(PR).map(k => [k]), s = factMeet(p.x, p.z, c); return s && !WILD.meets.some(m => m.st0.id === s.id) && (HAD.h[s.id] || 0) <= 2 ? s : null; }
/* one on its own, out for a walk: it goes where it likes and X gets a word out of it */
function wander(p) { const k = Math.random() < 0.62 ? 'dog' : pick(['cat', 'cat', 'raccoon', 'squirrel', 'fox', 'duck']); if (!PEOPLE.kits[KIND[k].kit]) return; const m = meet(p, { id: 'loose', loose: 1, cast: [[k]], end: 'part', when: '', l: [] }), w = m.who[0]; m.ph = 'go'; m.loose = true; w.st = 'go'; w.gone = 0; w.sit = false; w.delay = 0; w.lead = null; w.dir = way(w.pos.x, w.pos.z, Math.random() * TAU); w.near = false; w.fly = false; return m; }
function meet(p, s) { const kinds = s.cast.map(c => pick(c.filter(k => PEOPLE.kits[KIND[k].kit]))); if (kinds.some(k => !k)) return null; const n = kinds.length, rr = kinds.reduce((a, k) => Math.max(a, KIND[k].r), 0) * (n > 2 ? 1.45 : 1.3), a0 = Math.random() * TAU, m = { st0: s, x: p.x, z: p.z, t: 0, i: 0, wait: 0, ph: 'stand', gap: 0, who: [], heard: false, lines: s.l };
  kinds.forEach((k, i) => { const K = KIND[k], r = seeded(++SEED * 7 + 3), a = a0 + i / n * TAU + (n > 2 ? 0 : R(-0.12, 0.12)), x = p.x + sn(a) * rr, z = p.z + cs(a) * rr;
    const w = { k, K, m, i, pos: new THREE.Vector3(x, heightAt(x, z), z), yaw: Math.atan2(p.x - x, p.z - z), home: 0, sp: 0, ph: Math.random() * 9, clip: 'idle', act: 0, sit: !K.bird && !K.hop && Math.random() < 0.4, tm: R(2, 7), st: 'on', bd: bodyOf(K, r) };
    w.home = w.yaw; w.p = { pos: w.pos, h: K.h, beast: 1 }; m.who.push(w); }); WILD.meets.push(m); return m; }

/* (2026-12-28, the owner: "make hundreads of more convo styles like that") the conversations of js/talk come in a file at a time once the game is running, so the start stays as it was */
let taleN = 0; const more = () => { if (taleN >= TALES.length) return; if (!document.body.classList.contains('playing') || S.noAlive) { setTimeout(more, 4000); return; } import(`./talk/${TALES[taleN++]}.js`).then(m => { STORIES.push(...readStories(m.default)); }).catch(e => console.warn('[talk]', e.message)).then(() => setTimeout(more, 5000)); }; setTimeout(more, 9000);

// ---------------------------------------------------------------- the words
function say(w, txt, o = {}) { talk.length = 0; const it = { p: w.p, txt, t: 0, life: Math.min(16, 2.4 + txt.length * 0.06), range: LOSE + 0.8, ...o }; talk.push(it); w.act = it.life * 0.62; w.line = it; WILD.said++; return it; }
const mine = m => talk.length && m.who.some(w => w.p === talk[0].p);
/* one meeting's talk: the story runs from the moment she first comes near, whether she stays or not */
function tell(m, dt, d) { const L = m.lines, left = L.length - m.i;
  if (m.ph === 'stand') { if (d < HEAR && Math.abs(m.who[0].pos.y - dog.pos.y) < 1.6 && !talk.length) { m.ph = 'tell'; m.gap = 0.5; } return; }
  if (m.ph === 'tell') { if (m.hush > 0) { m.hush -= dt; return; }
    if (events.bark && d < 9 && !(m.barkT > T)) { m.barkT = T + 8; const w = m.who[Math.random() * m.who.length | 0]; if (d < LOSE) say(w, pick(SHUSH)); m.hush = 3.4; m.look = 3; if (m.i > 0) m.i--; m.gap = 0; return; }
    if ((m.gap -= dt) > 0) return;
    if (m.i >= L.length) { m.ph = 'quiet'; m.gap = R(2.6, 4); if (m.heard) { HAD.h[m.st0.id] = (HAD.h[m.st0.id] || 0) + 1; save(); } return; }
    const [v, txt] = L[m.i], w = m.who[v], in_ = d < LOSE; if (in_ && talk.length && !mine(m)) { m.gap = 0.4; return; }/* (somebody is speaking to her: they wait) */
    const life = Math.min(16, 2.4 + txt.length * 0.06); if (in_) { say(w, txt, left <= 2 ? { half: 1 } : {}); if (m.i >= L.length * 0.6) m.heard = true; } else w.act = life * 0.62;
    m.sp = v; m.i++; m.gap = life - 0.5 + (left <= 4 ? (5 - left) * 0.55 : 0);/* (the end of it comes slower, then fainter) */ return; }
  if (m.ph === 'quiet' && (m.gap -= dt) <= 0) { m.ph = 'go'; go(m); } }
/* the end: side by side one way, or each their own */
function go(m) { const away = Math.atan2(m.x - dog.pos.x, m.z - dog.pos.z), base = way(m.x, m.z, away + R(-0.7, 0.7)), n = m.who.length, near_ = hyp(m.x - dog.pos.x, m.z - dog.pos.z) < 12;
  m.who.forEach((w, i) => { w.st = 'go'; w.gone = 0; w.sit = false; w.dir = m.st0.end === 'together' ? base : way(w.pos.x, w.pos.z, base + (i - (n - 1) / 2) * (n > 2 ? 1.9 : 2.6)); w.delay = m.st0.end === 'together' ? i * 0.35 : i * R(1.2, 2.2); w.lead = m.st0.end === 'together' && i ? m.who[0] : null; w.side = (i % 2 ? 1 : -1) * (0.3 + w.K.r * 0.7) * Math.ceil(i / 2); w.near = near_; w.fly = w.K.bird && w.k !== 'duck' && m.st0.end === 'part' && Math.random() < 0.5; }); }
/* the direction nearest the wanted one with the most room to walk */
function way(x, z, a) { let b = a, bs = -1; for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { let l = 0; for (let d = 0.8; d < 14; d += 1.1) { const px = x + sn(a + o) * d, pz = z + cs(a + o) * d; if (!free(px, pz, heightAt(px, pz))) break; l = d; } const s = l - Math.abs(o) * 2; if (s > bs) { bs = s; b = a + o; } } return b; }

// ---------------------------------------------------------------- one animal, one frame
function body(w, dt) { const K = w.K, m = w.m, cam = camera.position; let clip = 'idle', rate = 1, pitch = 0, roll = 0, y, dy = 0, want = 0, face = w.home; w.ph += dt; w.act -= dt; w.tm -= dt;
  const dx = dog.pos.x - w.pos.x, dz = dog.pos.z - w.pos.z, dd = hyp(dx, dz);
  if (w.chat > 0) { w.chat -= dt; face = Math.atan2(dx, dz); }/* (talking with Miko) */
  else if (w.st === 'on') { if (m.look > 0) face = Math.atan2(dx, dz); else if (m.who.length > 2 && m.sp !== undefined && m.sp !== w.i) { const o = m.who[m.sp]; face = Math.atan2(o.pos.x - w.pos.x, o.pos.z - w.pos.z); }
    if (w.tm < 0) { w.tm = R(4, 11); if (!K.bird && !K.hop) w.sit = Math.random() < 0.45; w.tilt = R(-0.22, 0.22); } face += (w.tilt || 0); }
  else if (w.st === 'go') { if ((w.delay -= dt) < 0) { w.gone += dt;
      if (w.fly) { fly(w, dt); return; }
      if (w.lead && w.lead.st !== 'off') { const l = w.lead, tx = l.pos.x + cs(l.yaw) * w.side - sn(l.yaw) * 0.1, tz = l.pos.z - sn(l.yaw) * w.side - cs(l.yaw) * 0.1, td = hyp(tx - w.pos.x, tz - w.pos.z); face = td > 0.25 ? Math.atan2(tx - w.pos.x, tz - w.pos.z) : l.yaw; want = l.sp < 0.05 ? (td > 0.3 ? 0.4 : 0) : clamp(l.sp + (td - 0.12) * 0.9, 0, K.v * 1.7); }
      else { face = w.dir; want = w.m.st0.end === 'together' ? Math.min(...w.m.who.map(q => q.K.v)) * 1.05 : K.v; if (w.gone > 9 && w.rest === undefined) w.rest = R(2, 5);
        if (w.rest > 0) { w.rest -= dt; want = 0; clip = K.bird ? 'peck' : K.hop ? 'sit' : m.loose && w.gone % 3 < 1.2 ? 'sit' : 'sniff'; if (w.rest <= 0) { w.gone = R(0, 3); w.rest = undefined; w.dir = way(w.pos.x, w.pos.z, w.dir + R(-0.5, 0.5)); } } }
      if (dd < 0.9 && dog.speed > 1.4) want = Math.max(want, K.v * 2.4); } }
  w.yaw += angDiff(w.yaw, face) * Math.min(1, dt * (w.st === 'go' ? 3.2 : 4)); w.sp = damp(w.sp, want, 5, dt);
  if (w.sp > 0.02) { const st = w.sp * dt, a = w.yaw; let ok = false; for (const o of [0, 0.6, -0.6, 1.2, -1.2]) { const nx = w.pos.x + sn(a + o) * st, nz = w.pos.z + cs(a + o) * st, px = nx + sn(a + o) * 0.2, pz = nz + cs(a + o) * 0.2, h = heightAt(nx, nz); if (Math.abs(h - w.pos.y) < 0.26 && free(px, pz, h)) { w.pos.x = nx; w.pos.z = nz; ok = true; break; } }
    if (!ok) { w.stuck = (w.stuck || 0) + dt; if (w.stuck > 0.5) { w.stuck = 0; w.dir = way(w.pos.x, w.pos.z, w.yaw + R(1.4, 4.8)); if (w.lead) w.lead = null; } } else w.stuck = 0; }
  y = heightAt(w.pos.x, w.pos.z); w.pos.y += (y - w.pos.y) * Math.min(1, dt * 12);
  const kit = PEOPLE.kits[K.kit] || {};
  if (w.sp > 0.06) { clip = K.hop ? 'hop' : 'walk'; rate = K.bird ? w.sp / 0.3 : K.hop ? 1 : w.sp / (kit.stride || 0.6); if (K.k === 'squirrel') dy = 0; }
  else if (clip === 'idle' && w.act > 0) {/* the one who speaks: the mouth goes, the head lifts and dips with the words */ if (K.bird) { dy = Math.abs(sn(w.ph * 5.2)) * 0.006; pitch = sn(w.ph * 3.1) * 0.09; roll = sn(w.ph * 1.7) * 0.05; } else if (K.hop) { clip = 'sit'; pitch = sn(w.ph * 4) * 0.07; } else { clip = sn(w.ph * 1.9) > -0.55 ? 'bark' : w.sit ? 'sit' : 'idle'; rate = 0.72; pitch = sn(w.ph * 2.3) * 0.035; } }
  else if (clip === 'idle') { if (K.hop) clip = 'sit'; else if (w.sit) clip = 'sit'; if (!K.bird) pitch = sn(w.ph * 0.9) * 0.02 + (sn(w.ph * 0.37) > 0.93 ? 0.07 : 0); else roll = sn(w.ph * 0.6) > 0.7 ? 0.12 : 0; }/* (the ones who listen: a tilt of the head, a slow nod) */
  const cd = hyp(w.pos.x - cam.x, w.pos.y - cam.y, w.pos.z - cam.z); if (cd > 60 || cd < 0.3) { w.bd.hide(); return; }
  w.bd.play(clip, dt, rate); if (w.bd.show(w.pos.x, w.pos.y + dy, w.pos.z, w.yaw, cd, pitch, roll)) shadowAt(w.pos.x, w.pos.y, w.pos.z, w.K.sh[0], w.K.sh[1], w.yaw); }
/* a pigeon or a gull that leaves by the air */
function fly(w, dt) { if (!w.bf) { w.bd.hide(); w.bf = new Body(seeded(++SEED), { kit: 'gullFly', scarf: false, s: w.k === 'gull' ? 0.95 : 0.5, look: { a: [0, 0, w.k === 'gull' ? 0xf4f4f6 : w.bd.look.a[2]], b: [0, 0, 0] } }); w.fy = w.pos.y + 0.1; w.fv = 0.8; audioQ.push(['flap', w.pos.x, w.pos.z]); }
  w.fv = Math.min(5.5, w.fv + dt * 3); w.yaw += angDiff(w.yaw, w.dir) * Math.min(1, dt * 3); w.pos.x += sn(w.yaw) * w.fv * dt; w.pos.z += cs(w.yaw) * w.fv * dt; w.fy += dt * (w.gone < 2 ? 2.6 : 1.5); w.pos.y = w.fy; w.bf.fa = sn(w.ph * (w.k === 'gull' ? 11 : 24)) * 0.85;
  const cd = hyp(w.pos.x - camera.position.x, w.fy - camera.position.y, w.pos.z - camera.position.z); if (cd > 70 || w.gone > 14) { off(w); return; } w.bf.show(w.pos.x, w.fy, w.pos.z, w.yaw, cd, -0.2, 0); }
function off(w) { w.st = 'off'; w.bd.hide(); if (w.bf) w.bf.hide(); }
function drop(m) { for (const w of m.who) off(w); const i = WILD.meets.indexOf(m); if (i >= 0) WILD.meets.splice(i, 1); }

// ---------------------------------------------------------------- X: ordinary talk with whoever is walking off
const pr = document.createElement('div'); pr.className = 'mk-prompt'; pr.style.opacity = 0; pr.innerHTML = '<b>X</b> talk'; document.body.appendChild(pr);
const LAST = new Map(); let nSaid = 0; const least = P => { let b = P[0], bt = 1e9; for (const t of P) { const n = (LAST.get(t) ?? -1) + Math.random() * 0.5; if (n < bt) { bt = n; b = t; } } LAST.set(b, ++nSaid); return b; };
function regular(w) { { const near = w.m.heard && !w.told, h0 = CLK.hold ?? CLK.h, t = beast(w.k, { x: w.pos.x, z: w.pos.z, h: h0, near, old: () => Math.random() < 0.3 ? factLine(w.pos.x, w.pos.z, true) : pick([...REGULAR[w.k], ...REGULAR.any]) }); if (t) { w.told = 1; return t; } }
  if (Math.random() < (w.K.dog || w.k === 'cat' ? 0.5 : 0.3)) { const f = factLine(w.pos.x, w.pos.z, Math.random() < 0.35); if (f) return f; } const h = CLK.hold ?? CLK.h, P = [...REGULAR[w.k], ...REGULAR.any]; if (h >= 20 || h < 5) P.push(...REGULAR.night); if (S.weather === 'rain') P.push(...REGULAR.rain); if (S.weather === 'snow') P.push(...REGULAR.snow); return w.m.heard && !w.told ? (w.told = 1, least(REGULAR.near)) : least(P); }
function scan() { cand = null; let bs = 1e9; for (const m of WILD.meets) for (const w of m.who) { if (w.st === 'off' || w.fly || m.ph === 'stand') continue; const dx = w.pos.x - dog.pos.x, dz = w.pos.z - dog.pos.z, d = hyp(dx, dz); if (d > 2.3 || Math.abs(w.pos.y - dog.pos.y) > 1.2) continue; const f = (dx * sn(dog.yaw) + dz * cs(dog.yaw)) / Math.max(d, 1e-3); if (f < -0.3 && d > 1) continue; if (w.st !== 'go' && f < 0.2) continue; if (d - f * 0.6 < bs) { bs = d - f * 0.6; cand = w; S.wildNear = d; } } if (!cand) S.wildNear = 0; }
addEventListener('keydown', e => { if (e.code !== 'KeyX' || e.repeat || !cand || coolT > 0 || S.menuOpen || S.indoor || !document.body.classList.contains('playing')) return; if (window.__hudPrompt && window.__hudPrompt !== pr) return;
  coolT = 0.8; const mid = cand.st === 'on'; if (mid) { cand.m.hush = 3.4; cand.m.look = 3; if (cand.m.i > 0) cand.m.i--; cand.m.gap = 0; }/* (in the middle of a story: a word for her, then they pick it up again) */ const it = say(cand, mid ? pick(SHUSH) : regular(cand), { range: 9 }); for (const w of cand.m.who) if (w === cand || w.lead === cand || cand.lead === w) w.chat = it.life * 0.8; dog.happyT = Math.max(dog.happyT || 0, 1.2); e.preventDefault(); e.stopImmediatePropagation(); }, true);

// ---------------------------------------------------------------- per frame
function tick(dt) { if (!WILD.on || S.noWild || S.noAlive) { if (WILD.meets.length) while (WILD.meets.length) drop(WILD.meets[0]); pr.style.opacity = 0; cand = null; S.wildNear = 0; S.wildTalk = false; S.wildAt = null; return; }
  if (S.indoor || S.cine || S.fly && !WILD.hold) { for (const m of WILD.meets) for (const w of m.who) { w.bd.hide(); if (w.bf) w.bf.hide(); } pr.style.opacity = 0; cand = null; S.wildNear = 0; S.wildTalk = false; S.wildAt = null; return; }
  dt = Math.min(dt, 0.1); T += dt; coolT -= dt; _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  const q = window.__mikoQuests, busy = !!(q && q.TK && q.TK.on) || !!dog.ride;
  if ((spawnT -= dt) < 0) { spawnT = 1.4; if (!busy && !WILD.hold && WILD.meets.filter(m => m.ph !== 'go').length < (QU.low ? 1 : 2) && T > (WILD.next || 6)) { const p = place(), s = p && ((Math.random() < 0.28 && factAt(p)) || choose(p))/* (2026-12-28: 0.55 before there were hundreds of stories) */; if (s) { meet(p, s); WILD.next = T + R(10, 26); } } }
  if ((WILD.loT = (WILD.loT ?? 3) - dt) < 0) { WILD.loT = R(2.5, 5); if (!busy && !WILD.hold && WILD.meets.filter(m => m.loose).length < (QU.low ? 2 : 4)) { const p = place(); if (p) wander(p); } }
  let loud = false;
  for (let i = WILD.meets.length - 1; i >= 0; i--) { const m = WILD.meets[i], d = Math.min(...m.who.filter(w => w.st !== 'off').map(w => hyp(w.pos.x - dog.pos.x, w.pos.z - dog.pos.z)), 1e9); m.t += dt; if (m.look > 0) m.look -= dt;
    if (d > 75) { drop(m); continue; }
    if (!busy) tell(m, dt, d); if ((m.ph === 'tell' || m.ph === 'quiet') && d < LOSE || m.ph === 'stand' && d < HEAR + 1) loud = true;/* (about to begin: nobody else starts now) */
    /* heard from a little further than the words: something small, chattering */
    if (m.ph === 'stand' && d < 16 && d > HEAR && (m.chT = (m.chT ?? 1) - dt) < 0) { m.chT = R(5, 9); const w = pick(m.who); if (!w.K.bird && w.k !== 'fox' && w.k !== 'bunny') audioQ.push([w.k === 'rat' ? 'squeak' : 'chitter', w.pos.x, w.pos.z]); w.act = R(1, 2.2); }
    for (const w of m.who) if (w.st !== 'off') { body(w, dt); if (w.st === 'go' && w.gone > 7) { const dd = hyp(w.pos.x - dog.pos.x, w.pos.z - dog.pos.z); if (m.loose ? dd > 62 : dd > 34 || dd > 11 && !seen(w.pos.x, w.pos.z)) off(w); } }
    if (m.who.every(w => w.st === 'off')) drop(m); }
  { const m = loud && WILD.meets.find(q => (q.ph === 'tell' || q.ph === 'quiet' || q.ph === 'stand') && q.who.some(w => hyp(w.pos.x - dog.pos.x, w.pos.z - dog.pos.z) < LOSE)); S.wildAt = m ? m : null; }
  S.wildTalk = loud;/* (gossip.js keeps quiet while they talk) */
  if ((scanT -= dt) < 0) { scanT = 0.1; if (busy) { cand = null; S.wildNear = 0; } else scan(); }
  pr.style.opacity = cand && !(cand.chat > 0) && (!window.__hudPrompt || window.__hudPrompt === pr || parseFloat(window.__hudPrompt.style.opacity || 0) < 0.05) ? 0.92 : 0; }
const G0 = new THREE.Group(); G0.visible = false;
critters.push({ kind: 'wild', g: G0, pos: new THREE.Vector3(1e6, 0, 1e6), update: dt => { try { tick(dt); } catch (e) { if (!WILD.err) { WILD.err = e; console.error('[wild]', e); } } } });
/* tests: a story, put down at x, z now */
WILD.put = (id, x, z) => { const s = STORIES[id], m = meet({ x, z }, s); return m; }; WILD.fact = (x, z, a = 'dog', b = 'cat') => { const s = factMeet(x, z, [[a], [b]]); return s && meet({ x, z }, s); }; WILD.wander = (x, z) => wander({ x, z }); WILD.tick = tick; WILD.place = place; WILD.choose = choose; WILD.stories = STORIES; WILD.had = HAD; WILD.drop = drop; window.__wild = WILD;
