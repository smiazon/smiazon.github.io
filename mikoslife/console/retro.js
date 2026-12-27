// The Retro folder: Miko's own games, from the console that stood under the flat's TV before this one.
// (2026-12-26, the owner: "in the retro gaming, make them all sorta like have an 8bit thumbnail"; "remove the silo 5 and deep quay quay skate, the deep end, the
// metro escape, habitat, bagel oven".) Every cover is one screen of an 8-bit game that never was: 75 x 105 dots, one palette of 32 colours, sprites set dot by dot.
const g = (id, title, kind, a, b) => ({ id: `m-${id}`, miko: id, title, kind, path: `games/miko/index.html?game=${id}`, retro: true, inks: [a, b], paint: (f) => box(f, id), spine: [a, '#101018', '#fcf8e8', FAT] });
const FAT = '900 $px "Courier New", Menlo, monospace';
export const RETRO = [
  g('run', 'NIGHT RUN', 'Old streets, till sunrise', '#3c2c9c', '#fca044'), g('maze', 'BONE ALLEY', 'Mind the raccoons', '#0058b8', '#fcfcfc'), g('makko', 'MAKKO SNACKS', 'Dog treats, made to order', '#d83000', '#fcd848'),
  g('plow', 'SNOW PLOW', 'Clear every street', '#e07000', '#a4e4fc'), g('poutine', 'POUTINE TOWER', 'Stack it high', '#884000', '#fcd848'), g('dash', 'BANANA DASH', 'Catch what falls', '#008844', '#fce040'),
  g('snake', 'MONKEY SNAKE', 'Eat, grow, mind the tail', '#005800', '#b8f818'), g('pong', 'PONG', 'First to seven', '#101010', '#fcfcfc'),
];
export const FOLDER = { id: 'retro', title: 'RETRO', kind: 'Miko\'s old games', folder: true, paint: cartridges, spine: ['#686878', '#303038', '#fcf8e8', FAT] };

const PW = 75, PH = 105, DOT = 8;
/* one letter: rows of a grid 7 high, as wide as it needs */
const ABC = { A: '.##.|#..#|#..#|####|#..#|#..#|#..#', B: '###.|#..#|#..#|###.|#..#|#..#|###.', C: '.###|#...|#...|#...|#...|#...|.###', D: '###.|#..#|#..#|#..#|#..#|#..#|###.', E: '####|#...|#...|###.|#...|#...|####', G: '.###|#...|#...|#.##|#..#|#..#|.###',
  H: '#..#|#..#|#..#|####|#..#|#..#|#..#', I: '#|#|#|#|#|#|#', K: '#..#|#..#|#.#.|##..|#.#.|#..#|#..#', L: '#...|#...|#...|#...|#...|#...|####', M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', N: '#...#|##..#|##..#|#.#.#|#..##|#..##|#...#', O: '.##.|#..#|#..#|#..#|#..#|#..#|.##.', P: '###.|#..#|#..#|###.|#...|#...|#...',
  R: '###.|#..#|#..#|###.|#.#.|#..#|#..#', S: '.###|#...|#...|.##.|...#|...#|###.', T: '#####|..#..|..#..|..#..|..#..|..#..|..#..', U: '#..#|#..#|#..#|#..#|#..#|#..#|.##.', W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#', Y: '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
  0: '.##.|#..#|#..#|#..#|#..#|#..#|.##.', 1: '.#|##|.#|.#|.#|.#|.#', 2: '.##.|#..#|...#|..#.|.#..|#...|####', 3: '###.|...#|...#|.##.|...#|...#|###.', 5: '####|#...|###.|...#|...#|#..#|.##.', 7: '####|...#|..#.|..#.|.#..|.#..|.#..', '-': '...|...|...|###|...|...|...', ' ': '..|..|..|..|..|..|..' };
const C = { K: '#101018', F: '#c86c30', D: '#8c4418', W: '#fcf8e8', E: '#e89080', C: '#20b8a8', G: '#808090', S: '#404050', Y: '#fcd020', O: '#e07818', R: '#d82818', B: '#0068d8', L: '#68b8fc', N: '#6c3c14', V: '#00a040', M: '#a85c28', T: '#fcc898', P: '#f878b8', I: '#fcfcfc' };
const DOG = ['............EE....', '...........EFFF...', '...........FFKFFK.', 'F..........FFFFWW.', 'FF........FFWW....', '.FFFFFFFFFCCW.....', '..FFFFFFFFFWW.....', '..FFFFFFFFFWW.....', '..FFF.FWWFFF......', '.FF.F.....FFF.....', 'DD...F...D..FF....', 'D.....F.D.....F...'];
const DOGSIT = ['..E.......E..', '.EFFFFFFFFFE.', '.EFFFFFFFFFE.', '..FFKFFFKFF..', '..FFKFFFKFF..', '..FFFWWWFFF..', '..FFWKKKWFF..', '...FWWKWWF...', '....WWWWW....', '...CCCCCCC...', '...FWWYWWF...', '..FFWWWWWFF..', '..FFWWWWWFF..', '..FFFWWWFFF..', '..FF.WWW.FF..', '..WW.....WW..'];
const COON = ['.S.....S.', 'SGS...SGS', 'SGGGGGGGS', 'GWWGGGWWG', 'SKSSGSSKS', 'GSKKWKKSG', '.GWWKWWG.', '..GWWWG..'];
const APE = ['...MMMMMM...', '..MMMMMMMM..', '..MTTMMTTM..', 'T.MTTTTTTM.T', 'TMTTKTTKTTMT', 'TMTTKTTKTTMT', 'T.TTTTTTTT.T', '..TTNTTNTT..', '..TKTTTTKT..', '...TKKKKT...', '....TTTT....'];
const BANANA = ['......N.', '......Y.', '.....YY.', '....YYO.', 'Y..YYYO.', 'YYYYYO..', '.YYYO...', '..OO....'], BONE = ['WW.....WW', 'WWWWWWWWW', '.WWWWWWW.', 'WWWWWWWWW', 'WW.....WW'], APPLE = ['...VV..', '..NV...', '.RR.RR.', 'RRIRRRR', 'RIRRRRR', 'RRRRRRR', '.RRRRR.', '..R.R..'];
function kit(x) {
  const r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a | 0, b | 0, w | 0, h | 0); };
  const spr = (rows, a, b, k = 1, flip = false, one = null) => rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) { const c = s[flip ? s.length - 1 - i : i]; if (c !== '.') r(one || C[c], a + i * k, b + j * k, k, k); } });
  const len = (t, k) => [...t].reduce((n, c) => n + (ABC[c].split('|')[0].length + 1) * k, 0) - k;
  const text = (t, y, k, top, low, a = null, edge = C.K) => { let n = a ?? Math.round((PW - len(t, k)) / 2); for (const c of t) { const G = ABC[c].split('|'), at = (dx, dy, f) => G.forEach((s, j) => { for (let i = 0; i < s.length; i++) if (s[i] === '#') r(f(j), n + i * k + dx, y + j * k + dy, k, k); });
    if (edge) for (const [p, q] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [k > 1 ? 2 : 1, k > 1 ? 2 : 1]]) at(p, q, () => edge); at(0, 0, (j) => (j < 3 ? top : low)); n += (G[0].length + 1) * k; } };
  /* two colours woven like an old screen did it: k is 0..4 dots in every four */
  const weave = (c, a, b, w, h, k) => { x.fillStyle = c; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ([[0, 2], [3, 1]][j & 1][i & 1] < k) x.fillRect(a + i, b + j, 1, 1); };
  const fade = (a, y, b, h) => { for (let k = 1; k < 4; k++) weave(b, 0, y + (h / 3) * (k - 1) | 0, PW, Math.ceil(h / 3), k); };
  return { r, spr, text, len, weave, fade };
}
let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SCENE = {
  run({ r, spr, text, weave, fade }) { // three roofs, a low moon, one dog in the air
    r('#180c48', 0, 0, PW, 60); r('#3c1c78', 0, 38, PW, 20); fade(0, 32, '#3c1c78', 9); r('#a83078', 0, 58, PW, 14); fade(0, 52, '#a83078', 9); r('#f87848', 0, 70, PW, 10); fade(0, 66, '#f87848', 6); for (let i = 0; i < 26; i++) r(i % 4 ? '#8878d8' : C.I, R() * PW, 24 + R() * 26, 1, 1);
    for (const [y, w] of [[0, 9], [1, 13], [2, 15], [3, 17], [5, 19], [12, 17], [14, 15], [16, 13], [17, 9]]) r('#fce8a0', 56 - (w >> 1), 34 + y, w, y === 5 ? 7 : 2); r('#e8c070', 52, 39, 3, 3); r('#e8c070', 59, 44, 4, 2);
    r('#200c30', 0, 84, PW, 21); const house = (x, y, w, c, d) => { r(c, x, y, w, PH - y); for (let i = 0; i < 4; i++) r(d, x - 1 + i, y - 1 - i, w + 2 - i * 2, 1); r(d, x + 3, y - 9, 4, 8); r(C.K, x + 3, y - 10, 4, 1); for (let j = 0; j < 5; j++) for (let i = 0; i < w - 5; i += 6) { r(C.K, x + 2 + i, y + 5 + j * 9, 4, 6); if ((i * 7 + j * 5 + x) % 3) r('#fcb838', x + 3 + i, y + 6 + j * 9, 2, 4); } }; house(-3, 80, 24, '#5c2454', '#301038'); house(26, 86, 20, '#7c2c4c', '#401438'); house(52, 76, 28, '#4c2060', '#281034');
    spr(DOG, 27, 61, 1); r('#8878d8', 14, 66, 9, 1); r('#8878d8', 10, 69, 13, 1); r('#8878d8', 17, 72, 7, 1); text('NIGHT', 4, 2, '#fcd848', '#f87848'); text('RUN', 20, 1, C.I, '#a8a0f8', 55); },
  maze({ r, spr, text }) { // straight down on the alley
    r('#080818', 0, 0, PW, PH); const M = ['###############', '#.............#', '#.###.###.###.#', '#.#.......#...#', '#.#.##.##.#.#.#', '#...#...#...#.#', '###.#.#.#.###.#', '#.....#.......#', '#.###.#.##.##.#', '#.#.........#.#', '#.#.###.###.#.#', '#.............#', '###############'];
    M.forEach((s, j) => { for (let i = 0; i < 15; i++) { const x = i * 5, y = 37 + j * 5; if (s[i] === '#') { r('#0050c8', x, y, 5, 5); if ((M[j - 1] || '')[i] !== '#') r('#58a8fc', x, y, 5, 1); if ((M[j + 1] || '')[i] !== '#') r('#002878', x, y + 4, 5, 1); if (s[i - 1] !== '#') r('#58a8fc', x, y, 1, 5); if (s[i + 1] !== '#' && i < 14) r('#002878', x + 4, y, 1, 5); } else if ((i * 3 + j) % 7) r('#fcd8a0', x + 2, y + 2, 1, 1); } });
    for (const [x, y, c] of [[52, 41, '#f85898'], [16, 62, '#40d8d0'], [56, 86, '#f8a030']]) { r(C.K, x - 1, y - 1, 11, 10); spr(COON, x, y); r(c, x + 2, y + 8, 5, 1); } r(C.K, 26, 73, 17, 10); spr(['..EE....EE..', '.EFFFFFFFFE.', '.FFKFFFFKFF.', '.FFFFWWFFFF.', '.FFFWKKWFFF.', '..FFWWWWFF..', '...CCCCCC...'], 29, 74); r('#080818', 60, 60, 12, 7); spr(BONE, 62, 61);
    text('BONE', 3, 2, C.I, '#a4e4fc'); text('ALLEY', 19, 2, '#fcd848', '#f87818'); },
  makko({ r, spr, text, weave }) { // the counter, the queue, the biscuit going past
    r('#f8b858', 0, 0, PW, PH); for (let j = 0; j < 12; j++) for (let i = 0; i < 10; i++) if ((i + j) & 1) r('#fcd078', i * 8, j * 8, 8, 8); for (let i = 0; i < 10; i++) { const c = i & 1 ? C.I : '#d83000'; r(c, i * 8, 32, 8, 9); r(c, i * 8 + 1, 41, 6, 1); r(i & 1 ? '#c8c0b0' : '#901800', i * 8, 38, 8, 3); } r(C.K, 0, 31, PW, 1);
    spr(DOGSIT, 6, 53, 1); spr(APE, 30, 56); spr(COON, 56, 59); r('#e8e0d0', 57, 67, 7, 6); r('#a04010', 0, 72, PW, 5); r('#e07830', 0, 71, PW, 2); r('#702808', 0, 77, PW, 28); for (let i = 0; i < 9; i++) r('#501800', i * 9, 77, 1, 28); r('#303038', 0, 82, PW, 9); r('#585868', 0, 82, PW, 1); for (let i = 0; i < 13; i++) r(C.K, i * 6 + 2, 86, 3, 3);
    for (const [x, c] of [[5, 0], [25, 1], [48, 2], [66, 0]]) { r(C.K, x - 1, 76, 11, 7); spr(c === 1 ? ['.PPPPPPP.', 'PPIPPIPPP', 'PPPPIPPPP', '.NNNNNNN.', '..NNNNN..'] : BONE.map((s) => s.replace(/W/g, c ? 'O' : 'T')), x, 77); } r(C.I, 49, 44, 21, 11); r(C.K, 57, 55, 3, 2); spr(BONE.map((s) => s.replace(/W/g, 'O')), 52, 47); r('#d83000', 63, 47, 4, 1); r('#d83000', 63, 50, 4, 1);
    text('MAKKO', 2, 2, C.I, '#fcd848', null, '#901800'); text('SNACKS', 19, 1, C.I, C.I, null, '#901800'); },
  plow({ r, spr, text, weave }) { // seen from the corner, at five in the morning
    r('#1c2c5c', 0, 0, PW, 50); for (let i = 0; i < 8; i++) { const x = i * 11 - 4, h = 14 + ((i * 7) % 13); r(['#34487c', '#2c3c6c'][i & 1], x, 52 - h, 11, h + 6); r('#d8ecfc', x - 1, 50 - h, 13, 2); for (let k = 0; k < h / 6; k++) r((i + k) % 3 ? '#fcc048' : '#1c2c5c', x + 3 + (k % 2) * 4, 56 - h + k * 5, 2, 3); }
    r('#c8dcf4', 0, 54, PW, 51); weave('#fcfcfc', 0, 54, PW, 51, 2); for (let j = 0; j < 51; j++) { const a = 30 - j * 0.62, w = 14 + j * 1.0; r('#484858', a, 54 + j, w, 1); if ((j >> 2) % 3 === 0 && j > 8) r('#fcd848', a + w * 0.5, 54 + j, 1 + j / 22, 1); r('#fcfcfc', a - 3 - j / 16, 54 + j, 3 + j / 16, 1); r('#98b4dc', a - 1, 54 + j, 1, 1); }
    const X = 24, Y = 58; r(C.K, X + 3, Y + 27, 34, 5); r('#e07000', X + 6, Y + 6, 27, 20); r('#fc9838', X + 6, Y + 6, 27, 2); r('#a04800', X + 28, Y + 8, 5, 18); r(C.K, X + 8, Y - 5, 20, 12); r('#fc9838', X + 9, Y - 6, 18, 2); r('#80c8fc', X + 10, Y - 3, 16, 9); r('#c8ecfc', X + 11, Y - 3, 3, 9); spr(['E....E', 'FFFFFF', 'FKFFKF', 'FFWWFF', '.WKKW.'], X + 15, Y - 1); r('#fcd020', X + 15, Y - 9, 6, 3); r('#fcf0a0', X + 16, Y - 9, 2, 1); r(C.I, X + 8, Y + 10, 5, 4); r(C.I, X + 24, Y + 10, 4, 4); r('#fcd020', X + 9, Y + 11, 3, 2);
    for (let j = 0; j < 15; j++) { r(j < 2 ? '#fcf0a0' : j > 12 ? '#985800' : '#fcd020', X - 4 - (j >> 2), Y + 17 + j, 44 + (j >> 1), 1); if (j > 3 && j < 12) for (let i = 0; i < 6; i++) r(C.K, X - 3 + i * 8 + (j - 4), Y + 17 + j, 3, 1); } for (let i = 0; i < 60; i++) { const t = R(); r(i % 3 ? C.I : '#a4c4ec', X + 38 + t * 14 + R() * 5, Y + 26 - Math.sin(t * 3) * 15 + R() * 8, 2, 2); } for (let i = 0; i < 40; i++) r(C.I, R() * PW, R() * 70, 1, 1);
    text('SNOW', 3, 2, C.I, '#80c8fc'); text('PLOW', 19, 2, '#fcd848', '#f08020'); },
  poutine({ r, spr, text, weave }) { // it leans
    r('#58b0fc', 0, 0, PW, PH); fade2(r, weave); for (const [x, y] of [[4, 44], [55, 38], [48, 66], [2, 72]]) { r(C.I, x, y, 16, 4); r(C.I, x + 3, y - 2, 9, 2); r('#c8e4fc', x, y + 4, 16, 1); }
    for (let k = 0; k < 5; k++) { const y = 84 - k * 11, w = 31 - k * 3, x = 38 - w / 2 + Math.round(Math.sin(k * 1.1) * 3 + k * 0.9); r(C.K, x - 1, y - 1, w + 2, 11); r(C.I, x, y + 4, w, 5); r('#d82818', x, y + 6, w, 2); r('#c0b8a8', x + w - 3, y + 4, 3, 5); for (let i = 0; i < w - 2; i += 3) { r(i % 2 ? '#fcd848' : '#f0a828', x + 1 + i, y - 2 + ((i * 5 + k) % 4), 2, 6); } r('#703008', x + 2, y + 1, w - 4, 2); for (let i = 0; i < w - 4; i += 5) r('#703008', x + 3 + i, y + 2, 2, 2 + ((i + k) % 3)); for (let i = 0; i < 4; i++) r(C.I, x + 3 + ((i * 8 + k * 3) % (w - 6)), y - 1 + (i % 2), 3, 2); }
    r('#784018', 0, 94, PW, 11); r('#a86030', 0, 94, PW, 2); for (let i = 0; i < 8; i++) r('#502808', i * 10 + 4, 96, 1, 9); spr(DOGSIT, 58, 79, 1); text('POUTINE', 3, 2, '#fcd848', '#f08020'); text('TOWER', 20, 1, C.I, C.I); },
  dash({ r, spr, text, weave }) { // bananas come down like weather
    r('#085830', 0, 0, PW, PH); r('#0c7c40', 0, 30, PW, 60); weave('#085830', 0, 30, PW, 10, 2); for (let i = 0; i < 7; i++) { const x = i * 12 - 2; r('#5c3414', x + 4, 22, 3, 70); r('#7c4c20', x + 4, 22, 1, 70); } for (let i = 0; i < 30; i++) { const x = R() * PW - 4, y = 18 + R() * 12; r(i % 2 ? '#18a048' : '#48c858', x, y, 10, 2); r(i % 2 ? '#18a048' : '#48c858', x + 2, y - 1, 6, 4); }
    r('#906020', 0, 92, PW, 13); r('#48c858', 0, 90, PW, 3); for (let i = 0; i < 25; i++) r('#18a048', i * 3, 93 + (i % 3), 2, 1); for (let i = 0; i < 14; i++) r('#704410', (i * 17) % PW, 97 + ((i * 5) % 7), 3, 1);
    for (const [x, y, f] of [[6, 38, 0], [30, 45, 1], [58, 36, 0], [50, 57, 1], [12, 60, 1]]) { spr(BANANA, x + 1, y + 1, 1, !!f, C.K); spr(BANANA, x, y, 1, !!f); r('#fcf8a0', x + 3, y - 5, 1, 3); }
    spr(APE, 30, 65); r(C.M, 32, 76, 8, 9); r(C.T, 34, 77, 4, 6); r(C.M, 24, 74, 8, 3); r(C.M, 40, 74, 8, 3); r(C.T, 22, 70, 3, 5); r(C.T, 47, 70, 3, 5); r(C.M, 30, 84, 3, 6); r(C.M, 39, 84, 3, 6); r('#a06828', 21, 62, 30, 1); r('#d89848', 20, 63, 32, 2); r('#d89848', 22, 65, 6, 5); r('#d89848', 44, 65, 6, 5); spr(BANANA, 23, 56); spr(BANANA, 40, 55, 1, true); text('BANANA', 3, 2, '#fcf0a0', '#fcd020'); text('DASH', 19, 1, C.I, C.I); },
  snake({ r, spr, text }) { // the tail is always longer than you think
    r('#a8c838', 0, 0, PW, PH); for (let j = 0; j < 14; j++) for (let i = 0; i < 10; i++) if ((i + j) & 1) r('#98b828', i * 8, j * 8, 8, 8); r('#005800', 0, 0, PW, 35); r('#003000', 0, 35, PW, 2);
    const P = [[1, 12], [1, 11], [1, 10], [2, 10], [3, 10], [3, 11], [3, 12], [4, 12], [5, 12], [6, 12], [7, 12], [8, 12], [8, 11], [8, 10], [8, 9], [7, 9], [6, 9], [5, 9], [5, 8], [5, 7], [4, 7], [3, 7], [2, 7], [1, 7], [1, 6], [1, 5]]; P.forEach(([i, j], n) => { r('#5c2c08', i * 8 - 1, j * 8 - 1, 9, 9); }); P.forEach(([i, j], n) => { r(n % 2 ? '#a85c28' : '#c87838', i * 8, j * 8, 7, 7); r('#fcc898', i * 8 + 2, j * 8 + 2, 3, 3); const q = P[n + 1]; if (q) r('#a85c28', Math.min(i, q[0]) * 8 + (q[0] === i ? 1 : 6), Math.min(j, q[1]) * 8 + (q[1] === j ? 1 : 6), q[0] === i ? 5 : 3, q[1] === j ? 5 : 3); });
    r('#5c2c08', 5, 38, 14, 12); spr(APE, 6, 38); for (const [x, y] of [[36, 41], [52, 56], [57, 42]]) { r('#789818', x + 1, y + 8, 6, 1); spr(x === 52 ? BANANA : APPLE, x, y); } text('MONKEY', 3, 2, '#b8f818', '#58d818', null, '#002000'); text('SNAKE', 19, 2, '#fcd848', '#f08020', null, '#002000'); },
  pong({ r, spr, text }) { // the first one, and the plainest
    r('#080808', 0, 0, PW, PH); r(C.I, 3, 32, 69, 1); r(C.I, 3, 98, 69, 1); for (let i = 0; i < 13; i++) r(C.I, 37, 34 + i * 5, 1, 3); text('5', 37, 2, C.I, C.I, 20, null); text('3', 37, 2, C.I, C.I, 48, null); r(C.I, 7, 62, 3, 16); r(C.I, 65, 56, 3, 16); for (let i = 0; i < 6; i++) r(['#303030', '#484848', '#686868', '#909090', '#c0c0c0', C.I][i], 38 + i * 3, 86 - i * 3, 3, 3);
    text('PONG', 6, 3, C.I, C.I, null, null); r('#080808', 3, 12, 69, 1); r('#080808', 3, 18, 69, 1); },
};
function fade2(r, weave) { r('#a4d8fc', 0, 62, PW, 43); weave('#a4d8fc', 0, 50, PW, 12, 2); }
function screen(id) { const c = document.createElement('canvas'); c.width = PW; c.height = PH; const x = c.getContext('2d'), k = kit(x); seed = 5; SCENE[id](k); return c; }
/* the picture, dot for dot, on glass: a thin dark line between the rows, the corners a little darker */
function box(f, id) {
  f.imageSmoothingEnabled = false; f.drawImage(screen(id), 0, 0, PW * DOT, PH * DOT); f.imageSmoothingEnabled = true; f.fillStyle = 'rgba(0,0,10,.13)'; for (let y = 0; y < 840; y += DOT) f.fillRect(0, y + DOT - 2, 600, 2); for (let x = 0; x < 600; x += DOT) f.fillRect(x + DOT - 1, 0, 1, 840);
  const q = f.createRadialGradient(300, 400, 330, 300, 420, 640); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,10,.42)'); f.fillStyle = q; f.fillRect(0, 0, 600, 840);
}
/* the folder: the shelf of cartridges, each with its own screen on the label, in the same dots */
function cartridges(f) {
  const c = document.createElement('canvas'); c.width = 150; c.height = 210; const x = c.getContext('2d'), k = kit(x); x.imageSmoothingEnabled = false; k.r('#24143c', 0, 0, 150, 210); for (let j = 0; j < 27; j++) for (let i = 0; i < 19; i++) if ((i + j) & 1) k.r('#2c1a48', i * 8, j * 8, 8, 8);
  RETRO.slice(0, 6).forEach((e, n) => { const X = 9 + (n % 3) * 46, Y = 72 + ((n / 3) | 0) * 67; k.r(C.K, X - 1, Y - 1, 42, 58); k.r('#787888', X, Y, 40, 56); k.r('#a8a8b8', X, Y, 40, 2); k.r('#a8a8b8', X, Y, 2, 56); k.r('#505060', X + 38, Y, 2, 56); for (let i = 0; i < 3; i++) k.r('#505060', X + 6, Y + 4 + i * 2, 28, 1); k.r(C.K, X + 5, Y + 12, 30, 37); x.drawImage(screen(e.miko), 0, 0, 75, 90, X + 6, Y + 13, 28, 35); for (let i = 0; i < 7; i++) k.r('#c89838', X + 7 + i * 4, Y + 53, 2, 3); });
  k.r('#c08850', 0, 129, 150, 5); k.r('#7c4c20', 0, 134, 150, 3); k.r('#c08850', 0, 196, 150, 5); k.r('#7c4c20', 0, 201, 150, 9); x.save(); x.translate(0, 0); k.text('RETRO', 14, 5, '#fcd848', '#f87818', 14, '#101018'); x.restore(); k.spr(DOG, 66, 55, 1); k.r('#fcd848', 40, 67, 74, 1);
  f.imageSmoothingEnabled = false; f.drawImage(c, 0, 0, 600, 840); f.imageSmoothingEnabled = true; f.fillStyle = 'rgba(0,0,10,.12)'; for (let y = 0; y < 840; y += 4) f.fillRect(0, y + 3, 600, 1);
}
