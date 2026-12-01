// Catalogue entry for Makko Snacks (js/tv/g_makko.js): a red-and-cream kitchen counter, the MAKKO'S badge, a red pouch, bone biscuits.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc } = K; const TAU = Math.PI * 2, OL = '#3b1d14';
  const bone = (x, y, r, col, rot) => { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.roundRect(-r * 1.05, -r * .34, r * 2.1, r * .68, r * .2); for (const [a, b] of [[-1.05, -.34], [-1.05, .34], [1.05, -.34], [1.05, .34]]) { c.moveTo(a * r + r * .36, b * r); c.arc(a * r, b * r, r * .36, 0, TAU); }
    c.lineWidth = .9; c.strokeStyle = OL; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); };
  return { id: 'makko', name: 'Makko Snacks', desc: 'Dog treats, made to order', keys: [['ARROWS', 'choose'], ['SPACE', 'make'], ['HOLD SPACE', 'roll, ice']],
    mod: () => import('./g_makko.js'), make: 'makko', studio: 'truffe', look: 'modern', tint: ['#c8141c', '#f8e2c6'],
    cover() { h.sky('#fff4e2', '#f4d8b8'); c.strokeStyle = 'rgba(200,150,110,.3)'; c.lineWidth = .3; for (let y = 4; y < 36; y += 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(96, y); c.stroke(); }
      for (let x = 0; x < 96; x += 6) rect(x, 26, 6, 2.4, (x / 6) & 1 ? '#e3262e' : '#fff6ea');
      rect(0, 38, 96, 4, '#d89a5a'); rect(0, 38, 96, .6, 'rgba(255,255,255,.4)'); rect(0, 42, 96, 14, '#c8141c'); for (let x = 4; x < 96; x += 22) { c.strokeStyle = '#fff6ea'; c.lineWidth = .5; c.strokeRect(x, 44, 18, 10); }
      // the badge
      disc(30, 21, 15.5, OL); disc(30, 21, 15, '#e3262e'); disc(30, 22, 9, '#fff6ea'); disc(30, 23, 6.4, '#ffffff'); disc(27, 20.5, 2.4, '#b8692e'); disc(32.5, 20.4, 2, '#b8692e'); disc(27.4, 22.4, .8, '#1a0f0a'); disc(32.6, 22.4, .8, '#1a0f0a');
      c.fillStyle = '#1a0f0a'; c.beginPath(); c.ellipse(30, 24.6, 1.6, 1.1, 0, 0, TAU); c.fill(); c.fillStyle = '#ff7a9a'; c.beginPath(); c.ellipse(30.3, 28.2, 1.1, 1.8, 0, 0, TAU); c.fill();
      c.font = '700 5px Fredoka, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 1.2; c.strokeStyle = '#fff6ea'; c.lineJoin = 'round'; c.strokeText("MAKKO'S", 30, 11.2); c.fillStyle = '#16100c'; c.fillText("MAKKO'S", 30, 11.2);
      // the pouch and its window of biscuits
      c.fillStyle = OL; c.beginPath(); c.roundRect(61.4, 7.4, 23.2, 32.2, 2); c.fill(); const g = c.createLinearGradient(62, 0, 84, 0); g.addColorStop(0, '#ff6a6a'); g.addColorStop(.6, '#d8202a'); g.addColorStop(1, '#a5121a');
      c.fillStyle = g; c.beginPath(); c.roundRect(62, 8, 22, 31, 1.6); c.fill(); rect(62, 8, 22, 2.4, '#ff8a8a'); disc(73, 17, 4.4, '#fff6ea'); disc(73, 17, 3.6, '#e3262e'); disc(73, 17.4, 2, '#fff');
      rect(64.5, 25, 17, 8, '#fff4e0'); bone(69, 28.5, 2.6, '#d8a860', .3); bone(77, 29.5, 2.6, '#d8a860', -.4); rect(64.5, 25, 17, 8, 'rgba(255,255,255,.18)');
      // biscuits on the counter
      bone(14, 36, 4.2, '#e0b070', -.2); bone(48, 36.4, 4, '#cc6680', .25); disc(90, 35.4, 3.8, OL); disc(90, 35.4, 3.3, '#e8a860'); c.fillStyle = '#a8642a'; c.font = '700 2.2px Fredoka, sans-serif'; c.fillText('YUM!', 90, 35.6); } }; }
