// Catalogue entry for the 'bigo' game (see the contract at the top of catalog.js): the Olympic Stadium and its leaning tower, a night on the ice.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc } = K;
  return { id: 'bigo', name: 'The Big O', desc: 'Skate the light, light the tower', keys: [['ARROWS', 'steer'], ['SPACE', 'jump']],
    mod: () => import('./g_bigo.js'), make: 'bigo', studio: 'moonbark', look: 'modern', tint: ['#0c1430', '#3a2a6a'],
    cover() { h.sky('#070b22', '#22285a', 1); h.poly('#9ab0d0', 0, 44, 96, 44, 96, 56, 0, 56);
      c.strokeStyle = 'rgba(64,224,255,.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(4, 54); c.bezierCurveTo(30, 44, 40, 52, 60, 46); c.bezierCurveTo(74, 42, 84, 46, 96, 45); c.stroke(); K.glow(60, 46, 10, .5);
      h.poly('#d8d2c6', 30, 44, 34, 34, 44, 30, 62, 30, 72, 34, 76, 44); h.poly('#f0e2cc', 38, 31, 50, 27, 60, 28, 68, 31, 52, 33); for (let i = 0; i < 9; i++) rect(33 + i * 4.6, 36, .8, 8, '#a8a296');
      c.save(); c.translate(22, 44); c.rotate(-Math.PI / 4); rect(0, -4, 44, 7, '#c8c2b6'); for (let i = 0; i < 8; i++) rect(4 + i * 4.6, -3.6, 2.4, 1.2, i < 6 ? '#ffd890' : '#3a3e50'); rect(40, -6, 8, 10, '#2a3448'); c.restore(); K.glow(54, 13, 8, .6);
      c.strokeStyle = 'rgba(200,205,220,.5)'; c.lineWidth = .3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(40 + i * 2, 24 - i * 2); c.lineTo(46 + i * 4, 30); c.stroke(); }
      for (let i = 0; i < 18; i++) disc(K.hash(i * 3) * 96, K.hash(i * 7) * 50, .5, '#fff'); disc(58, 48, 1.2, '#c8703a'); rect(57.4, 46, 2, .8, '#d8343c'); } };
}
