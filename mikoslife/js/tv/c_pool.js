// Catalogue entry for The Deep End (js/tv/g_pool.js): the pool hall in its grey haze, the ceiling's grid of lights, low tiled walls in
// the water, a beach ball, and over them the pale, too-tall dog on its spider legs, white eyes on a small figure.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc } = K;
  return { id: 'pool', name: 'The Deep End', desc: 'Cross the pool, find the exit', keys: [['ARROWS', 'walk'], ['SHIFT', 'run'], ['SPACE', 'look back']], mod: () => import('./g_pool.js'), make: 'pool', studio: 'moonbark', look: 'modern', tint: ['#c4c8cb', '#3a4a50'],
    cover() { h.sky('#b8bec2', '#d4d8da');
      // the light grid, rows closing on the horizon
      for (let r = 0; r < 7; r++) { const y = 2 + r * r * .42 + r * 1.2, n = 9 + r * 3, w = 96 / n, s = 2.6 - r * .3; for (let i = 0; i < n; i++) rect(i * w + w / 2 - s, y, s * 2, s * .6, 'rgba(255,255,255,.95)'); }
      const g = c.createLinearGradient(0, 18, 0, 34); g.addColorStop(0, 'rgba(208,212,214,0)'); g.addColorStop(1, 'rgba(208,212,214,.95)'); c.fillStyle = g; c.fillRect(0, 18, 96, 16);
      // the water and the walls
      rect(0, 32, 96, 24, '#8aa6ac'); for (let i = 0; i < 9; i++) rect(i * 11 + 3, 36 + (i % 3) * 5, 6, .5, 'rgba(255,255,255,.35)');
      const wall = (x, y, w, hh) => { rect(x, y, w, hh, '#eef0ee'); rect(x, y, w, .8, '#ffffff'); c.strokeStyle = 'rgba(150,160,162,.5)'; c.lineWidth = .2; c.beginPath(); for (let k = x; k < x + w; k += 1.4) { c.moveTo(k, y + .8); c.lineTo(k, y + hh); } for (let k = y + 1.6; k < y + hh; k += 1.4) { c.moveTo(x, k); c.lineTo(x + w, k); } c.stroke(); };
      wall(0, 31, 40, 3); wall(56, 31, 40, 3); wall(30, 34, 3, 6); wall(0, 44, 58, 5); wall(72, 41, 24, 5);
      // it: pale, ribs, legs up past its back, a long head with white eyes
      c.strokeStyle = '#d8ccc0'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 1; c.beginPath(); for (const [a, b, d, e, f, g] of [[40, 22, 30, 8, 21, 33], [50, 22, 64, 8, 72, 33], [38, 23, 28, 14, 24, 35], [52, 23, 62, 13, 70, 35]]) { c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); } c.stroke();
      c.fillStyle = '#dccfc2'; c.beginPath(); c.ellipse(45, 22, 9, 3.4, -.08, 0, 6.283); c.fill(); c.fillStyle = '#2a3048'; c.beginPath(); c.ellipse(46, 20.6, 4, 1.6, -.08, 0, 6.283); c.fill();
      c.strokeStyle = 'rgba(120,96,84,.6)'; c.lineWidth = .3; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(48 + k * 1.3, 21.8); c.lineTo(47.5 + k * 1.3, 25); c.stroke(); }
      c.strokeStyle = '#d8ccc0'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(53, 21); c.quadraticCurveTo(57, 16, 56, 13); c.stroke();
      c.fillStyle = '#e4dace'; c.beginPath(); c.ellipse(55, 14, 2.4, 1.8, 0, 0, 6.283); c.fill(); c.beginPath(); c.moveTo(54, 15); c.lineTo(52, 22.5); c.lineTo(55, 22.5); c.lineTo(57, 15); c.fill();
      c.fillStyle = '#2fc4b2'; c.fillRect(53.4, 15.4, 3.6, .7); K.glow(54.2, 14.4, 3, .8); disc(54.1, 14.4, .55, '#ffffff'); disc(56, 14.4, .55, '#ffffff');
      // a beach ball, the small figure in the front
      disc(80, 39.5, 2.2, '#f4f0e8'); c.fillStyle = '#e8382c'; c.beginPath(); c.moveTo(80, 39.5); c.arc(80, 39.5, 2.2, 3.4, 4.4); c.fill(); c.fillStyle = '#2a6ad8'; c.beginPath(); c.moveTo(80, 39.5); c.arc(80, 39.5, 2.2, 5.4, 6.3); c.fill();
      rect(44, 45, 5, 7, '#f0f0ec'); disc(46.5, 43.6, 2.1, '#3a261c'); rect(44.5, 52, 4, 4, '#22222a'); } }; }
