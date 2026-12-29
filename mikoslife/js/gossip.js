// ============================================================================
//  The gossip of the Old Port's animals (2026-12-25, the owner's story brief: "telephone game", "rival rumors", "half-heard animal duos", "dead-drop
//  whispers", "unreliable alibis", "quest branch ripples"). They talk to Miko straight, the way people wish they could: funny, a bit defensive,
//  honest. What he did for a friend travels: the further from where it happened, the bigger the story. One bark owns it, trotting off lets it grow.
//  Sit still and the neighbourhood goes on talking as if he were a bush. At dusk drains and hollow trees give back things said long ago.
//  No boxes: the words float like everybody's (main.js updateTalk, uiink_subs.js .beast). Kept in miko.gossip.v1.
//  S.gossipTick (main.js) runs it; window.__gossip for tests.
// ============================================================================
import { S } from './core.js';
import { talk, events, dog, birds, cats, critters } from './actors.js';
import { caleches } from './caleche.js';/* (2026-12-28: the horses have a word too) */
import { FAUNA } from './fauna.js';
import { CLK } from './daytime.js';
import { streetAt, SPOTS } from './world.js';
import { factLine } from './wildfacts.js';
import { beast } from './talk/memory.js';/* (2026-12-28) */

const KEY = 'miko.gossip.v1', G = { legend: 0, grow: {}, told: {}, drops: {}, barks: 0 };
try { Object.assign(G, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} };
import('./save.js').then(m => m.onWipe && m.onWipe.push(() => { Object.assign(G, { legend: 0, grow: {}, told: {}, drops: {}, barks: 0 }); save(); })).catch(() => {});

/* what he did, told four times: true, nearly, not really, a legend. at: where it happened */
const DEEDS = {
  q_remi: { at: [30, 446], any: ['You carried boxes with the raccoon kid. All the way to the bench. That was decent of you.', 'You\'re the new night baker, right? My cousin says there\'s a little hat.', 'That\'s him. Eleven hundred pies a night, with those legs. I don\'t know how he reaches the oven.', 'Don\'t stare. It\'s the Pie King. He once glared at a croissant and it came out perfect.'] },
  q_colette: { at: [475, 598], any: ['You sat with Colette\'s little one. He\'s been leaning at everything since. It\'s very sweet and a bit of a hazard.', 'So which colour tastes best? The pigeons have been fighting about it since Tuesday.', 'You\'re the dog who invented yellow. Good job. It\'s one of my favourites.', 'They say he licked a rainbow and described it to a blind prince. In French.'] },
  q_pique: { at: [-226, 672], any: ['The hedgehog plays the whole song now. To the end. Nobody is crying, it\'s river wind.', 'You sang one note, and a cat on Saint-Paul stood up in her window. That\'s what I heard.', 'He sang, and the whole square stopped, and a bus stopped too, and the driver called his brother.', 'That\'s the voice. One note. A ship turned round.'] },
  q_pistache: { at: [-238, 693], stage: ['You put the piglet\'s phone on the big speakers. I said goodnight back. I don\'t even know him.', 'You\'re the DJ who made the tourists cry. They bought so many fries after. Thank you.', 'He played one message, and nine thousand people called their mothers. The phones fell over.', 'They say the river said goodnight. The actual river. I was asleep, but I believe it.'], back: ['You sat behind the tent with Pistache till the battery died. Nobody told me. I was under the tent.', 'That\'s the friend of the quietest pig in Montréal. He knows a whole phone call by heart.', 'They sat there nine days without a word. A spider moved in.', 'There\'s a place behind the tent where it\'s always goodnight. He made it.'] },
  q_sol: { at: [-82, -12], any: ['I heard what was in the wall. An old rat with a blanket. Don\'t tell the others, they\'re having such a nice time being scared.', 'You looked behind that stone. On purpose. I would have moved to Laval.', 'He slew the thing in the seawall. Twelve feet long. It could knit.', 'Half this port says he fought a beast. The other half says he carries a nightlight. I say both. I say that\'s the same guy.'] },
  q_lin: { at: [104, -446], any: ['You sat with Lin. I\'m not going to be funny about it.', 'Lin slept in this morning. First time in years.', 'Everybody up here looked at the sky last night. Nobody said why.', 'It\'s been quiet since you went up the hill. A good quiet.'] },
};
/* what each lot thinks of him before he has done a thing: the dock gulls against the courtyard cats */
const TURF = {
  gull: ['Fry thief. I see you. I know that walk.', 'Hey. Hey. Long legs. Empty your pockets.', 'This is a gull pier. You can look at it. You can\'t have feelings about it.', 'I\'m not saying you took my poutine. I\'m saying it was here, and then you were fast.', 'It\'s windy, I\'m wet, and a tourist called me a duck. So. What.', 'We voted. You can stay till the wind changes. The wind always changes.'],
  cat: ['Good evening, Monsieur Miko. You\'re very clean. We\'ve all said so.', 'Such manners. You\'d never think it was a dog.', 'You may sit. Not there. That\'s my sun. It comes back at four.', 'I don\'t have an owner. I have a woman who understands.', 'They ask me if I\'m hungry. I say no, with my whole face, and then I scream.', 'We hear you fold your ears before you eat. Elegant.'],
  pigeon: ['Coo. You\'re standing on lunch.', 'I had two feet when I moved here. It\'s fine. Rent is rent.', 'I\'ve been on that statue\'s head for six years. We don\'t talk about it.', 'We don\'t know where we\'re going either. We just all go.', 'Sorry. I say sorry and then I walk into your leg. That\'s who I am.'],
  dog: ['Do you smell that? No? Okay. Me neither. I just wanted to talk.', 'My guy threw the ball and it was still in his hand. Third time today. I don\'t know who he is.', 'You\'re out by yourself? Does your person know you\'re out by yourself?', 'I barked at a bag. It was a bag. I\'d do it again.', 'Nice coat. Mine\'s attached.', 'I love everyone. It\'s exhausting. Hi.'],
  rat: ['Put the word rat out of your head. I\'m a small neighbour.', 'I\'ve read every newspaper in this city. From below.', 'You walk on the street. I walk on the good street. It\'s under it.', 'Careful on that grate. It tells everybody everything.'],
  raccoon: ['It\'s not stealing if the lid was a puzzle.', 'You didn\'t see me. I didn\'t see you. We looked great.', 'I wash my food because I have standards. Then I eat it from a bin. I contain a lot.'],
};
/* overheard: said to each other, not to him. a, b, a, b */
const DUO = [
  ['She came home with a different dog on her coat.', 'And?', 'And I sat on the coat.', 'That\'s fair.'],
  ['You said you\'d call.', 'I\'m a pigeon.', 'You said it, though.', 'I did say it.'],
  ['Do you think they know we can see them, in the windows?', 'The one on the third floor dances.', 'Every night. Alone.', 'Not alone. We\'re there.'],
  ['He puts two bowls down. There\'s only one of me.', 'Who\'s the other one for?', 'I never asked. I eat a little from it, so it looks used.', 'You\'re a good cat.'],
  ['Are we friends or do we just stand near each other?', 'What\'s the difference?', 'I don\'t know. I\'d notice if you weren\'t there.', 'Then that.'],
  ['My mother flew to the island once.', 'And came back?', 'She said it was nice.', 'You always stop there.'],
  ['The tall one leaves at eight. The other one goes back and kisses the dog again.', 'Every day?', 'Every day. Then runs for the bus.', 'And misses it?', 'And misses it. And smiles.'],
  ['Those two from the third floor. Mark and what\'s-her-name.', 'Emily.', 'They walk so slowly when the little one\'s with them.', 'He\'s not slow. They\'re making it last.'],
  ['She sang to that dog in the rain. All of Rue Saint-Paul heard it.', 'Was it good?', 'No.', 'No.', 'I think about it a lot.'],
  ['He carried him over the salt last winter. Right inside the coat. Just the nose out.', 'I saw. I followed them for two streets.', 'Why?', 'It looked warm.'],
  ['They asked at the shelter for the one nobody asked for.', 'That\'s not true, everybody asked for him.', 'It\'s how I tell it.', 'It\'s better.'],
  ['What do you want to be?', 'Warm.', 'No, I mean in life.', 'Warm.'],
  ['I don\'t miss her.', 'I didn\'t say anything.', 'I\'m just saying it to the bin.', 'Okay.'],
];
/* dusk: old words from animals he never met, left in drains, vents and hollow trees */
const DROPS = ['If the ice goes out before I\'m back, take the good spot under the stairs. It was always yours.', 'To whoever is small and out late. Third door, the kitchen one. She pretends not to see you.', 'I crossed on a grain boat. I was somebody else over there. I like this one better.', 'The boy with the red mittens moved away. If he comes back tall, be nice, he won\'t know how to say it.',
  'I waited. It wasn\'t sad. The waiting had a very nice view.', 'Tell the horse from the stables that he was right about the snow.', 'I was here for the whole big fire. The bell melted. The bread was still on time in the morning.', 'We were nine in this tree. Everybody got wings but me, and everybody brought me something.', 'If you can hear this you\'re close to the ground. Good. That\'s where they drop the best things.', 'I had a name, and somebody used to call it from that window. I leave it here. Use it if you need one.'];
/* what is true about these stones, passed on by those who live under them */
const HISTORY = [
  [/jacques-cartier/i, ['That column? Nelson. 1809. London got theirs later. The pigeons here never let it go.', 'This whole hill used to be a market. My family has been under the same table for two hundred years.']],
  [/saint-paul/i, ['Oldest street in the city, this. You can feel it in your knees. I\'ve got four.', 'That long one with the silver dome is Bonsecours. Since 1847. It was even city hall for a bit. Now it\'s hats.']],
  [/notre-dame/i, ['Château Ramezay, 1705. A governor lived there. Terrible housekeeping. Wonderful crumbs.', 'City Hall burned down in 1922. They built it again inside the walls. That\'s this town. Same coat, new lining.']],
  [/place d.armes/i, ['The red one there was the first skyscraper in the country. Eight floors. We got dizzy.']],
  [/saint-jacques/i, ['That bank was the tallest thing in the whole British Empire once. 1928. I just use it for the wind.']],
  [/commune|horloge|quai/i, ['The Clock Tower is for the sailors who didn\'t come home. It keeps very good time. I think that\'s the point.', 'Boats used to go up the canal from here, all the way round the rapids. Since 1825. Now it\'s joggers.']],
  [/youville|callières|royale/i, ['The whole city started right here. 1642. About fifty people and a lot of mud. We already had the good spots.']],
  [/bonsecours/i, ['That little chapel is the sailors\' church. There are ships hanging from the ceiling. I\'ve checked. Not food.']],
];
/* covering for him: a friend was asked for and he didn't come */
const ALIBI = { q_remi: 'Rémi said you had a thing. He said it was a big thing. He said it twice.', q_colette: 'Colette told everybody you were kept late by the mayor. She was very good.', q_pique: 'The hedgehog says you\'re just being quiet somewhere. He said it like a compliment.', q_pistache: 'Pistache says you\'re stuck in traffic. You\'re a dog. We let him have it.', q_sol: 'Sol says he never asked you for anything and he isn\'t looking down the road.', q_lin: 'Lin says you were handling something urgent down by the water. She kept you a bit of grass.' };
const OWNED = ['One bark. Okay. So it\'s true. I need to sit down.', 'I knew it. I told them. Nobody listens to me.', 'He owns it! Look at him, he just owns it.', 'Humble, too. Ugh. I love that.'];
const HUSH = ['Hey.', 'It\'s getting late, huh.', 'You\'ve been everywhere today. We noticed.', 'I don\'t have a joke. I just wanted to walk next to you for a second.', 'Somebody\'s going to be home soon.'];
const GO = ['Hey. Lights are on upstairs. Go.', 'They\'re home. What are you doing talking to me? Go.', 'Follow it. All the way. We\'ll keep the street for you.', 'I can smell them from here, and I\'m not even good at it. Go on.', 'See you tomorrow. Go home, Miko.'];/* (the walk home: walkhome.js) */
const HOT = ['The bakery grate. Left side. You\'re welcome.', 'The generator behind the fair is the best mother I ever had.', 'Stones on this side had the sun all day. Lie down. Don\'t be proud.'];

const HEARD = new Map(); let N = 0; const least = pool => { let best = [], bt = 1e9; for (const t of pool) { const w = HEARD.get(t) ?? -99; if (w < bt) { bt = w; best = [t]; } else if (w === bt) best.push(t); } const t = best[Math.random() * best.length | 0]; HEARD.set(t, ++N); return t; };
const Q = () => window.__mikoQuests, doneOf = id => { const q = Q(); return q && q.QS && q.QS.done ? q.QS.done[id] : null; };
const places = () => { try { const st = window.__mikoStory && window.__mikoStory.story && window.__mikoStory.story(); return st && st.mem ? Object.keys(st.mem).length : 0; } catch (e) { return 0; } };
const d2 = (x, z) => Math.hypot(x - dog.pos.x, z - dog.pos.z);

/* every animal close by, as somebody who can speak */
function around(R) { const L = [], add = (kind, pos, o, h) => { if (pos.x > 9e4) return; const d = d2(pos.x, pos.z); if (d < R && Math.abs(pos.y - dog.pos.y) < 3) L.push({ kind, o, d, p: SPK(o, pos, h) }); };
  for (const b of birds) if (b.state === 'ground' || b.kind === 'gull' && b.state !== 'fly') add(b.kind, b.pos, b, 0.12); for (const c of cats) add('cat', c.g.position, c, 0.16); for (const c of critters) add(c.kind, c.pos, c, 0.14); for (const f of FAUNA.dogs || []) if (f !== dog) add('dog', f.pos, f, 0.3); for (const c of caleches) { const H = c.horse; if (H && H.px !== undefined) add('horse', { x: H.px, y: H.py, z: H.pz }, c, 0.9); } return L.sort((a, b) => a.d - b.d); }
const SPKS = new WeakMap(); function SPK(o, pos, h) { let s = SPKS.get(o); if (!s) SPKS.set(o, s = { pos, h, beast: 1 }); s.pos = pos; return s; }
function speak(p, txt, o = {}) { talk.length = 0; const it = { p, txt, t: 0, life: Math.min(16, 2.6 + txt.length * 0.062), ...o }; talk.push(it); return it; }

/* the line for this animal, now */
function lineFor(a) { const x = a.p.pos.x, z = a.p.pos.z, P = [];
  if (S.homeOn) return { txt: least(GO) };
  if (doneOf('q_lin') && places() >= 14) return { txt: least(HUSH) };/* (after Lin the jokes stop: the walk home is close) */
  const R = []; for (const id in DEEDS) { const e = doneOf(id); if (!e) continue; const D = DEEDS[id], L = D[e] || D.any || D.stage, far = Math.hypot(x - D.at[0], z - D.at[1]); let k = Math.floor(far / 190) + (G.grow[id] || 0); if (G.told[id] === 'own') k = Math.min(k, 1);/* (he owned it: it stops growing) */ k = Math.max(0, Math.min(3, k)); R.push({ txt: L[k], id, k }); }
  if (R.length && Math.random() < 0.5) { const r = R[Math.random() * R.length | 0]; if ((N - (HEARD.get(r.txt) ?? -99)) > 9) { HEARD.set(r.txt, ++N); return r; } }
  const q = Q(); if (q && Math.random() < 0.3) for (const id in ALIBI) if (q.QS.offered && q.QS.offered[id] && !doneOf(id) && !(q.RUN() && q.RUN().q && q.RUN().q.id === id) && (N - (HEARD.get(ALIBI[id]) ?? -99)) > 14) { HEARD.set(ALIBI[id], ++N); return { txt: ALIBI[id] }; }
  if (Math.random() < 0.82) { const t = beast(a.kind, { x, z, h: CLK.h, old: () => least(TURF[a.kind] || TURF.dog) }); if (t) return { txt: t }; }/* (2026-12-28: js/talk, real talk by kind and place, never the same thing twice) */
  let st = ''; try { st = streetAt(x, z) || ''; } catch (e) {} const H = HISTORY.find(h => h[0].test(st)); { const f = Math.random() < 0.35 && factLine(x, z, false); if (f) return { txt: f }; }/* (2026-12-27: what a guide would say of the place) */ if (H && Math.random() < 0.3) P.push(...H[1]); if (Math.random() < 0.1) P.push(...HOT); if (!P.length) P.push(...(TURF[a.kind] || TURF.dog)); return { txt: least(P) }; }

const ST = { cd: 12, last: null, ask: null, askT: 0, duo: null, still: 0, dropT: 0, spots: null };
/* where old words are kept: the warm vents, the dripping drains and the corners the rats know (world.js SPOTS), a few of them, the same ones every night */
function dropSpot() { if (!ST.spots) { ST.spots = []; let id = 0; for (const [L, step] of [[SPOTS.steam, 3], [SPOTS.drip, 4], [SPOTS.rat, 9]]) for (let i = 0; i < (L || []).length; i += step) { const q = L[i], x = Array.isArray(q) ? q[0] : q.x, z = Array.isArray(q) ? (q.length > 2 && L !== SPOTS.rat ? q[2] : q[1]) : q.z; if (Number.isFinite(x + z)) ST.spots.push([x, z, ++id]); } } let b = null, bd = 1.7; for (const s of ST.spots) { const d = d2(s[0], s[1]); if (d < bd) { bd = d; b = s; } } return b; }
export function tick(rdt) { if (S.indoor || S.cine || S.fly || S.menuOpen || S.noGossip || S.wildTalk) { ST.duo = null; ST.still = 0; return; } const q = Q(); if (q && (q.TK && q.TK.on)) return;
  const sp = dog.speed || 0; ST.cd -= rdt; ST.still = sp < 0.15 ? ST.still + rdt : 0;
  /* he was asked if it's true: a bark says yes, leaving lets it grow */
  if (ST.ask) { ST.askT -= rdt; const a = ST.ask; if (events.bark) { G.told[a.id] = 'own'; G.legend++; save(); speak(a.p, least(OWNED)); ST.ask = null; ST.cd = 22; return; } if (d2(a.p.pos.x, a.p.pos.z) > 7 || ST.askT <= 0) { if (d2(a.p.pos.x, a.p.pos.z) > 7) { G.grow[a.id] = Math.min(3, (G.grow[a.id] || 0) + 1); delete G.told[a.id]; save(); } ST.ask = null; } }
  /* two of them, half heard: he has to be a bush */
  if (ST.duo) { const D = ST.duo; if (sp > 0.8 || events.bark) { ST.duo = null; ST.cd = 14; return; } D.t -= rdt; if (D.t <= 0) { if (D.i >= D.L.length) { ST.duo = null; ST.cd = 24; return; } const txt = D.L[D.i], it = speak(D.who[D.i % 2], txt, { range: 18, half: 1 }); D.t = it.life - 0.7; D.i++; } return; }
  if (talk.length) { if (ST.still > 0) ST.still = Math.min(ST.still, 5); return; }
  if (ST.still > 7 && ST.cd < 6) { const L = around(15).filter(a => a.d > 1.6); if (L.length >= 2) { const a = L[0], b = L.find(o => o !== a && o.kind === a.kind) || L[1]; ST.duo = { L: least(DUO), who: [a.p, b.p], i: 0, t: 0 }; return; } }
  const h = CLK.h; if (h >= 18 && h < 23 && sp < 1.5 && (ST.dropT -= rdt) < 0) { ST.dropT = 0.4; const s = dropSpot(); if (s && G.drops[s[2]] !== CLK.day) { G.drops[s[2]] = CLK.day; save(); speak({ pos: { x: s[0], y: dog.pos.y, z: s[1] }, h: 0.05, beast: 1 }, least(DROPS), { half: 1 }); ST.cd = 20; return; } }
  if (ST.cd > 0 || sp > 4.5) return; const a = around(4.2).find(o => o.o !== ST.last); if (!a) { ST.cd = 0.5; return; }
  const l = lineFor(a); ST.last = a.o; speak(a.p, l.txt + (l.id && G.told[l.id] !== 'own' && l.k > 0 ? ' Is it true? One bark for yes.' : '')); ST.cd = 20 + Math.random() * 16; if (l.id && l.k > 0) { ST.ask = { id: l.id, p: a.p }; ST.askT = 9; } }
S.gossipTick = tick;
window.__gossip = { G, ST, around, lineFor, tick, DUO, DEEDS, TURF, DROPS };
