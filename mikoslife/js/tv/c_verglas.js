// Catalogue entry for 'verglas' (Verglas 98): the ice storm of January 1998 in Place Jacques-Cartier. The game is js/tv/g_verglas.js.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc, hash, glow } = K;
  return { id: 'verglas', name: 'Verglas 98', desc: 'Keep the neighbours warm till dawn', keys: [['ARROWS', 'slide'], ['SPACE', 'wood']], mod: () => import('./g_verglas.js'), make: 'verglas', studio: 'redfawn', look: 'modern', tint: ['#16243e', '#0a0e1c'],
    cover() { h.sky('#0a1024', '#1e3048'); c.globalAlpha = .5; glow(30, 24, 26, .7, 1); c.globalAlpha = 1; rect(0, 20, 96, 1, 'rgba(120,230,210,.35)');
      for (let i = 0; i < 9; i++) rect(i * 11, 22 - hash(i * 5) * 8, 10, 30, '#0c1222');/* the dark skyline */
      h.poly('#5a5a62', 0, 56, 0, 6, 26, 14, 26, 56); h.poly('#4a4a54', 96, 56, 96, 4, 70, 14, 70, 56);/* the facades */
      h.poly('#cfdcec', 0, 6, 26, 14, 26, 15.5, 0, 8); h.poly('#cfdcec', 96, 4, 70, 14, 70, 15.5, 96, 6);
      for (let x = 1; x < 25; x += 1.6) rect(x, 7 + x * .3, .5, 1.5 + hash(x * 9) * 3, '#e8f4ff'); for (let x = 71; x < 96; x += 1.6) rect(x, 14 - (x - 70) * .38, .5, 1.5 + hash(x * 7) * 3, '#e8f4ff');
      for (const [x, y] of [[6, 22], [16, 25], [6, 34], [80, 22], [88, 34]]) rect(x, y, 5, 6, '#141822');
      rect(16, 36, 5, 7, '#2a1408'); glow(18.5, 40, 6, .9); disc(18.5, 40.5, .9, '#fff0c0');/* a candle in a window */
      rect(78, 36, 6, 7, '#d8e4ff'); glow(81, 39, 9, .5, 1);/* the generator's window */
      h.poly('#8a8c98', 26, 56, 26, 42, 70, 42, 70, 56); c.fillStyle = 'rgba(200,225,255,.18)'; c.fillRect(30, 44, 36, 1); c.fillRect(34, 49, 28, .6);
      h.poly('#2a5aa8', 50, 40, 66, 40, 67, 44, 49, 44); for (let i = 0; i < 6; i++) disc(51 + i * 2.6, 46, 1.2, '#5a3c24'); glow(64, 44, 10, .7); disc(64, 43, 1.4, '#ffb060');/* the pile, the brazier */
      c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(40, 49, 5, 2.3, 0, 0, 6.28); c.fill(); c.beginPath(); c.ellipse(45, 46.8, 2.4, 2.1, 0, 0, 6.28); c.fill(); rect(43.4, 43.6, 3.4, 1.6, '#d8343c'); rect(36, 50.5, 1, 3, '#a85a2c'); rect(43, 50.5, 1, 3, '#a85a2c');
      rect(44.5, 47.6, 6, 1.4, '#6a4628'); glow(42, 47, 7, .6);/* Miko with a bundle */
      c.strokeStyle = 'rgba(210,230,255,.4)'; c.lineWidth = .4; c.beginPath(); for (let i = 0; i < 26; i++) { const x = hash(i * 13) * 100, y = hash(i * 29) * 56; c.moveTo(x, y); c.lineTo(x - 1.2, y + 5); } c.stroke(); } }; }
