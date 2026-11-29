// Catalogue entry for 'deadwinter' (Dead of Winter): a noir mystery on Rue Saint-Paul, Christmas Eve. The game is js/tv/g_deadwinter.js.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc, hash, glow } = K;
  return { id: 'deadwinter', name: 'Dead of Winter', desc: 'Who took the lights off Saint-Paul?', keys: [['ARROWS', 'walk'], ['SPACE', 'sniff']], mod: () => import('./g_deadwinter.js'), make: 'deadwinter', studio: 'moonbark', look: 'flat2d', tint: ['#1a1a20', '#3a0c12'],
    cover() { h.sky('#050508', '#22242c'); glow(70, 10, 18, .3, 1);
      rect(0, 14, 40, 34, '#5e5a54'); rect(44, 20, 52, 28, '#4a4642'); rect(0, 12, 40, 2, '#e8eaf0'); rect(44, 18, 52, 2, '#e8eaf0');
      for (const [x, y] of [[5, 18], [16, 18], [27, 18], [50, 24], [62, 24], [74, 24], [86, 24]]) rect(x, y, 6, 8, hash(x * 3) < .3 ? '#e0d8c8' : '#121216');
      rect(48, 34, 30, 12, '#121216'); for (let i = 0; i < 7; i++) disc(46 + i * 6, 32 + Math.sin(i) * .6, .6, '#2a2a30');
      h.lamp(40, 20); c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(39, 22); c.lineTo(41, 22); c.lineTo(60, 48); c.lineTo(20, 48); c.fill();
      rect(0, 46, 96, 10, '#d8dce6'); for (let i = 0; i < 12; i++) { const x = 30 + i * 5; c.fillStyle = 'rgba(40,40,50,.6)'; c.beginPath(); c.ellipse(x, 50 + (i & 1) * 2, 1.4, .6, 0, 0, 6.28); c.fill(); }
      c.fillStyle = '#9a9490'; c.beginPath(); c.ellipse(18, 47, 6, 3, 0, 0, 6.28); c.fill(); c.beginPath(); c.ellipse(24, 44, 3, 2.6, 0, 0, 6.28); c.fill(); c.fillStyle = '#1c1c24'; c.beginPath(); c.ellipse(18, 46.6, 3.5, 2.8, 0, 0, 6.28); c.fill();
      c.fillStyle = '#d8283a'; c.beginPath(); c.ellipse(24, 41.6, 3, 1.8, 0, Math.PI, 6.28); c.fill(); rect(21, 41.4, 6, .8, '#f4efe6');/* Miko's red tuque, the one colour */
      glow(70, 50, 6, .5); disc(70, 50, 1.2, '#d8283a');
      for (let i = 0; i < 40; i++) disc(hash(i * 13) * 96, hash(i * 7) * 56, .3 + hash(i) * .5, 'rgba(255,255,255,.8)'); } }; }
