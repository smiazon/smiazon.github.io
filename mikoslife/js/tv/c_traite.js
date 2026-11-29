// Catalogue entry for '1611' (g_traite.js): Place Royale at dusk, Miko follows the master's scent to the canoes.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc, glow } = K;
  return { id: 'traite', name: '1611', desc: 'Find your master before the canoes leave', keys: [['ARROWS', 'walk'], ['SPACE', 'sniff']], mod: () => import('./g_traite.js'), make: 'traite', studio: 'mikomori', look: 'flat2d', tint: ['#3a2a4a', '#c8784a'],
    cover() { const g = c.createLinearGradient(0, 0, 0, 34); g.addColorStop(0, '#2e3a6a'); g.addColorStop(.6, '#9a6a88'); g.addColorStop(1, '#f2b070'); c.fillStyle = g; c.fillRect(0, 0, 96, 34);
      glow(70, 28, 22, .6); disc(70, 28, 3.5, '#ffe0a8'); h.poly('#4a5a56', 50, 34, 62, 22, 72, 19, 84, 21, 96, 30, 96, 34); h.poly('#5a6a80', 0, 34, 14, 30, 30, 33);
      const w = c.createLinearGradient(0, 34, 0, 42); w.addColorStop(0, '#e8a070'); w.addColorStop(1, '#5a5a86'); c.fillStyle = w; c.fillRect(0, 34, 96, 8); for (let i = 0; i < 6; i++) rect(64 + Math.sin(i) * 3, 35 + i * 1.2, 10 - i, .5, 'rgba(255,230,180,.6)');
      h.poly('#5a5a36', 0, 42, 96, 41, 96, 56, 0, 56); h.poly('#cbb68c', 8, 40, 10, 28, 18, 24, 26, 28, 28, 40); h.poly('#2a1e16', 16, 40, 18, 33, 20, 40);
      h.poly('#cdb68a', 40, 42, 44, 38, 70, 38, 74, 42, 70, 44, 44, 44); h.poly('#1e2a3a', 70, 43, 71, 34, 74, 33, 75, 43); disc(72.5, 32, 1.6, '#dcaa86'); rect(71, 30, 3, 1.2, '#c8382c');
      glow(30, 48, 10, .8); h.poly('#f4a040', 28, 50, 30, 44, 32, 50); c.fillStyle = '#c8703a'; c.beginPath(); c.ellipse(52, 50, 5, 2.5, 0, 0, 6.3); c.fill(); disc(57, 47.5, 2.2, '#c8703a'); rect(55, 45, 3.5, 1.4, '#c8302c');
      for (let i = 0; i < 4; i++) { glow(46 + i * 6, 46 - i * 1.5, 3, .7); } } }; }
