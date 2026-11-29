// Catalogue entry for the 'habitat' game (see the contract at the top of catalog.js): Habitat 67's boxes at golden hour, the river behind.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc } = K;
  return { id: 'habitat', name: 'Habitat', desc: 'A garden for every box', keys: [['ARROWS', 'move'], ['R', 'turn'], ['SPACE', 'drop'], ['Z', 'undo']],
    mod: () => import('./g_habitat.js'), make: 'habitat', studio: 'mikomori', look: 'modern', tint: ['#4a6aa8', '#e9b98a'],
    cover() { h.sky('#3f6aa8', '#f0c08e'); K.glow(80, 20, 22, .7); disc(80, 20, 4.5, '#fff0c8');
      h.poly('#8a96a8', 0, 34, 10, 30, 14, 31, 22, 26, 30, 29, 40, 27, 52, 30, 96, 29, 96, 38, 0, 38); h.poly('#3c5a7a', 0, 37, 96, 36, 96, 48, 0, 48);
      for (let i = 0; i < 9; i++) rect(4 + i * 11, 40 + (i % 3), 6, .5, 'rgba(255,230,190,.5)'); h.poly('#6a8a4a', 0, 48, 96, 46, 96, 56, 0, 56);
      const B = [[14, 44, 0], [30, 44, 0], [46, 44, 0], [22, 38, 1], [38, 38, 0], [54, 38, 1], [30, 32, 1], [46, 32, 0], [38, 26, 1], [62, 44, 0]];
      for (const [x, y, t] of B) { rect(x, y - 6, 16, 6, '#e6dccb'); rect(x, y - 6, 16, 1, '#f6f0e4'); rect(x + 16, y - 6, 2.4, 6, '#a89c8a'); rect(x + 2, y - 4, 5, 2.4, t ? '#ffc878' : '#3a4a60'); rect(x + 9, y - 4, 5, 2.4, t ? '#3a4a60' : '#ffc878');
        disc(x + 3, y - 7, 1.4, '#5a9a40'); disc(x + 5, y - 7.4, 1.1, '#4a8a36'); }
      rect(80, 8, 1, 36, '#e8b830'); rect(60, 8, 30, 1.2, '#e8b830'); rect(66, 9, .4, 12, '#222'); rect(64, 21, 5, 2, '#e6dccb'); } };
}
