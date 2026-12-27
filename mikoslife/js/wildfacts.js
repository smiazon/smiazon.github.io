// ============================================================================
//  What the animals and the people know about the place they stand in (2026-12-27, the owner: "make animals and humans talk about fun facts
//  basically saying what would be in the tour guide of that specific place"). The fifteen finds keep the tour's own lines (discovery.js LORE);
//  the rest are well known facts of the city's history, put down here by building (at, r in metres) or by street name. Nothing is invented:
//  only the chatter round them is. factMeet() makes a conversation of them for wildtalk.js; factLine() gives one line to whoever is asked.
// ============================================================================
import { LORE } from './discovery.js';
import { streetAt } from './world.js';

const BLD = [
  { id: 'callieres', at: [201, 194], r: 62, f: ['Montréal began right here, in 1642.', 'The museum stands on the ruins of the first town. You can walk down under the street and see them.', 'There\'s a cemetery under the floor, the first one the settlers had.'] },
  { id: 'ramezay', at: [269, -481], r: 42, f: ['Château Ramezay was built in 1705, for the governor of Montréal.', 'Benjamin Franklin came through in 1776, hoping the city would join the Americans. It didn\'t.', 'It has been a museum since 1895.'] },
  { id: 'hotelville', at: [212, -468], r: 60, f: ['This is City Hall. It opened in 1878.', 'A fire in 1922 left only the outer walls, so they built a new one inside the old one.', 'In 1967 Charles de Gaulle stood on that balcony and called out for a free Québec.'] },
  { id: 'bonsecours', at: [366, -426], r: 62, f: ['Marché Bonsecours opened in 1847.', 'For about twenty-five years it was City Hall as well as a market.', 'Sailors looked for that silver dome when they came up the river.'] },
  { id: 'chapelle', at: [415, -594], r: 40, f: ['They call it the sailors\' church.', 'Little wooden ships hang from the ceiling, left by sailors who got home safe.', 'Marguerite Bourgeoys started the first chapel here in the 1600s. She was the city\'s first teacher.'] },
  { id: 'seminaire', at: [-15, 19], r: 36, f: ['The old seminary beside the church is from the 1680s. It\'s the oldest building in Old Montréal.', 'Its clock has been up there since 1701.'] },
  { id: 'aldred', at: [-8, -100], r: 34, f: ['The Aldred Building was finished in 1931. It climbs in steps so the light can reach the square.'] },
  { id: 'bmo', at: [-117, -51], r: 44, f: ['The Bank of Montreal was the first bank in Canada, in 1817.', 'This one, with the dome and the columns, opened in 1847.'] },
  { id: 'royal', at: [-233, 272], r: 46, f: ['When this bank tower opened in 1928, it was the tallest building in the whole British Empire.', 'It has twenty-two floors. That used to be a lot.'] },
  { id: 'bourse', at: [-398, 469], r: 58, f: ['The Tour de la Bourse opened in the 1960s. For a while it was the tallest building in Canada.'] },
  { id: 'caserne', at: [77, 397], r: 34, f: ['This was the central fire station, built just after 1900.', 'The tower was for hanging the wet hoses to dry.'] },
  { id: 'soeurs', at: [112, 481], r: 44, f: ['Part of these walls go back to the 1690s. It was a hospital.', 'Marguerite d\'Youville took it over in 1747, with nothing much, and kept it open.', 'She was the first person born in Canada to be made a saint.'] },
  { id: 'sciences', at: [343, 16], r: 80, f: ['The Science Centre opened in 2000, in the old sheds of the King Edward pier.'] },
  { id: 'dalhousie', at: [407, -757], r: 44, f: ['The first passenger train to cross Canada to the Pacific left from here, in June 1886.', 'There are acrobats in it now.'] },
  { id: 'viger', at: [346, -799], r: 55, f: ['Gare Viger opened in 1898. It was a train station and a grand hotel in one building.'] },
  { id: 'cartier', at: [380, -740], r: 30, f: ['George-Étienne Cartier lived here. He was one of the people who put Canada together in 1867.'] },
  { id: 'congres', at: [-295, 132], r: 95, f: ['The convention centre opened in 1983. The coloured glass came later, in 2002.', 'On a sunny day the colours fall on the floor inside, and people stand in them.', 'There\'s a motorway running underneath it. You\'d never know.'] },
  { id: 'ecluse', at: [350, 664], r: 75, f: ['The Lachine Canal opened in 1825, so boats could get past the rapids.', 'Ships stopped using it in 1970. Small boats came back in 2002.', 'Half the factories in Canada seemed to live along this water, once.'] },
];
const STR = [
  { id: 'l_armes', s: ['Place d\'Armes', 'Côte de la Place D\'Armes', 'Rue Saint-Sulpice'], f: LORE.armes.t },
  { id: 'l_pjc', s: ['Place Jacques-Cartier'], f: LORE.pjc.t },
  { id: 'l_champ', s: ['Rue du Champ-de-Mars', 'Rue Gosford'], f: LORE.champ.t },
  { id: 'l_notredame', s: ['Rue Notre-Dame Ouest'], f: LORE.notredame.t },
  { id: 'youville', s: ['Place d\'Youville'], f: ['There\'s a river under this square. The little Saint-Pierre. They covered it over in the 1800s.', 'Canada\'s parliament used to stand here. A crowd burned it down in 1849.'] },
  { id: 'mcgill', s: ['Rue McGill'], f: ['The town wall used to stop about here. This was the edge of everything.', 'The street is named after James McGill, a fur trader. He left the money that started the university.'] },
  { id: 'stjacques', s: ['Rue Saint-Jacques'], f: ['For about a hundred years, most of the money in Canada was kept on this street.', 'Look up. Every bank wanted to look more like a temple than the one next door.'] },
  { id: 'stpaul', s: ['Rue Saint-Paul Est', 'Rue Saint-Paul Ouest'], f: ['This is one of the oldest streets in the city. It was laid out in the 1600s.', 'It bends because it followed a path that was already here.'] },
  { id: 'fortif', s: ['Ruelle des Fortifications'], f: ['A stone wall ran right along here. It went all the way round the town.', 'They took the wall down between 1804 and 1817. The lane kept its shape.'] },
  { id: 'commune', s: ['Rue de la Commune Est', 'Rue de la Commune Ouest'], f: ['The river used to come much closer. These warehouses looked straight at the ships.', 'The town wall stood along here, facing the water.'] },
  { id: 'helene', s: ['Rue Sainte-Hélène'], f: ['The lamps on this street burn real gas. Stand under one, you can hear it.'] },
  { id: 'royale', s: ['Place Royale'], f: ['This was the town\'s first market square, in the 1600s.'] },
  { id: 'amable', s: ['Rue Saint-Amable'], f: ['Artists have sold their pictures in this lane for years. It\'s hardly wider than a cart.'] },
  { id: 'griff', s: ['Rue Peel', 'Rue Ottawa', 'Rue William', 'Rue Young', 'Rue Murray', 'Rue du Shannon', 'Rue Ann', 'Rue Eleanor', 'Rue de l\'Inspecteur', 'Rue Barré'], f: ['This is Griffintown. Irish families came here in the 1800s, and a lot of them dug the canal.', 'It was all workshops, stables and small houses then.'] },
  { id: 'promenade', s: ['Promenade du vieux port', 'Rue du Port', 'Rue du Quai King Edward', 'Rue du Quai-de-l\'Horloge'], f: ['The ocean is about sixteen hundred kilometres away, and the big ships still come all the way up here.', 'For years this was all rails and sheds. You couldn\'t walk to the water.'] },
];
const ANY = { id: 'ville', f: ['We\'re on an island, you know. People forget.', 'The city is named after the hill. Mount Royal.', 'When they dug the métro, they used the earth to build an island in the river, for Expo 67.', 'The same man who designed Central Park in New York designed the park on the mountain.'] };

const hyp = Math.hypot;
/* what's known about where one stands: the nearest find or building, else the street */
export function factsAt(x, z) { let b = null, bd = 1e9;
  for (const k in LORE) { const L = LORE[k], d = hyp(L.at[0] - x, L.at[1] - z) - (L.r || 5); if (d < 42 && d < bd) { bd = d; b = { id: 'l_' + k, f: L.t }; } }
  for (const p of BLD) { const d = hyp(p.at[0] - x, p.at[1] - z) - p.r * 0.55; if (d < p.r * 0.45 && d < bd) { bd = d; b = p; } }
  if (b) return b; const s = streetAt(x, z); return (s && STR.find(q => q.s.includes(s))) || null; }
const TOLD = new Map(); let n = 0; const least = P => { let b = P[0], bt = 1e9; for (const t of P) { const v = (TOLD.get(t) ?? -1) + Math.random() * 0.4; if (v < bt) { bt = v; b = t; } } TOLD.set(b, ++n); return b; };
/* one fact, for whoever is asked (never the city's own four unless there is nothing nearer and any is set) */
export function factLine(x, z, any = true) { const p = factsAt(x, z); return p ? least(p.f) : any ? least(ANY.f) : null; }

/* the chatter round them */
const OPEN = ['Ask me something about this place.', 'You know what this is, right?', 'I was thinking about this place.', 'I heard a guide talking here this morning. I stayed for the whole thing.', 'Stand still a second. Look at it.'];
const ASK = { 'Ask me something about this place.': ['What happened here?', 'All right. Why is it here?'], 'You know what this is, right?': ['A good place to sit?', 'Remind me.'], any: ['Go on.', 'Tell me.', 'Is this going to be long?'] };
const MID = ['Really?', 'I\'ve slept here for years and nobody told me.', 'Huh.', 'I thought it was just old.', 'Who told you that?', 'I like that.', 'That\'s longer than I can count.'];
const WHO = { 'Who told you that?': 'A lady with a flag on a stick. She knows everything.' };
const END = ['I\'m going to look at it differently now.', 'We should charge for this.', 'And people walk past it with their phones out.', 'Okay. Now I\'m hungry.', 'Tell me again tomorrow. I\'ll have forgotten.', 'I\'m glad it\'s still here.'];
const pick = a => a[Math.random() * a.length | 0];
/* a meeting that tells the place: two voices, the facts in turn; null where nothing is known */
export function factMeet(x, z, kinds) { const p = factsAt(x, z); if (!p) return null; const f = p.f.slice(0, 4), o = pick(OPEN), l = [[0, o], [1, pick(ASK[o] || ASK.any)]], used = new Set();
  f.forEach((t, i) => { l.push([0, t]); if (i < f.length - 1) { let m; do m = pick(MID); while (used.has(m)); used.add(m); l.push([1, m]); if (WHO[m]) l.push([0, WHO[m]]); } }); l.push([1, pick(END)]);
  return { id: 'fact_' + p.id, fact: 1, cast: kinds, end: Math.random() < 0.5 ? 'together' : 'part', when: '', l }; }
export const FACTS = { BLD, STR, ANY };
