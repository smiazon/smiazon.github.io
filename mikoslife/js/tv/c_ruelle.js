// Catalogue entry for 'La Ruelle' (g_ruelle.js): a winter back alley, home over the balconies before the snow convoy.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc, glow } = K;
  return { id: 'ruelle', name: 'La Ruelle', desc: 'Home before the snow convoy', keys: [['ARROWS', 'run'], ['SPACE', 'jump twice'], ['DOWN', 'drop']], mod: () => import('./g_ruelle.js'), make: 'ruelle', studio: 'tuque', look: 'flat2d', tint: ['#141c40', '#c8783a'],
    cover() { h.sky('#0a0f26', '#2a2c5a', 1); disc(76, 9, 4, '#f4f0dc');
      rect(4, 14, 40, 34, '#7a3a32'); rect(48, 22, 40, 26, '#6e4038'); rect(3, 12, 42, 3, '#eef3fc'); rect(47, 20, 42, 3, '#eef3fc');
      for (const [x, y] of [[8, 18], [20, 18], [32, 18], [8, 33], [32, 33], [52, 27], [64, 27], [76, 27]]) { rect(x, y, 6, 8, (x + y) % 3 ? '#ffc864' : '#1a2140'); }
      rect(6, 30, 26, 2, '#5a6e82'); rect(6, 25, 26, .8, '#16141e'); for (let x = 7; x < 32; x += 3) rect(x, 25, .5, 5, '#16141e');
      c.strokeStyle = '#16141e'; c.lineWidth = 1; c.beginPath(); c.moveTo(32, 31); c.quadraticCurveTo(44, 38, 38, 48); c.stroke(); for (let i = 0; i < 6; i++) rect(33 + Math.sin(i * .6) * 6, 33 + i * 2.6, 5, 1, '#5a6e82');
      c.strokeStyle = '#d8d8e0'; c.lineWidth = .4; c.beginPath(); c.moveTo(30, 22); c.quadraticCurveTo(50, 27, 70, 20); c.stroke(); rect(38, 24, 3, 4, '#c84a4a'); rect(48, 25.5, 3, 4, '#4a7ab0'); rect(57, 24.5, 3, 4, '#e8c04a');
      rect(0, 48, 96, 8, '#dfe6f4'); glow(92, 44, 22, .8); disc(92, 40, 1.6, '#ffb040'); rect(80, 40, 16, 8, '#e8a020');
      c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(60, 16, 5, 2.6, 0, 0, 6.3); c.fill(); disc(65, 13.5, 2.2, '#c8703a'); rect(57, 14.5, 4, 3, '#1c274c'); rect(63, 10.6, 4, 1.4, '#d8343c');
      for (let i = 0; i < 18; i++) disc(K.hash(i * 5) * 96, K.hash(i * 11) * 50, .5, '#fff'); } }; }
