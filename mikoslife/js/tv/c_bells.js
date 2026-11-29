// Catalogue entry for 'Les Cloches de Bonsecours' (g_bells.js): ring the chapel's bells on the beat to bring ships in through the fog.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc, glow } = K;
  return { id: 'bells', name: 'Les Cloches de Bonsecours', desc: 'Ring the ships in through the fog', keys: [['D F J K', 'ring'], ['ARROWS', 'ring']], mod: () => import('./g_bells.js'), make: 'bells', studio: 'pigeon', look: 'flat2d', tint: ['#5a6a7a', '#d8c8a8'],
    cover() { rect(0, 0, 96, 56, '#efe6d2'); const g = c.createLinearGradient(0, 0, 0, 34); g.addColorStop(0, 'rgba(127,152,180,.6)'); g.addColorStop(1, 'rgba(216,180,148,.5)'); c.fillStyle = g; c.fillRect(0, 0, 96, 34);
      rect(34, 34, 62, 22, 'rgba(90,122,148,.6)'); for (let i = 0; i < 6; i++) rect(40 + i * 9, 38 + (i % 3) * 5, 5, .4, 'rgba(42,34,48,.4)');
      h.poly('rgba(185,169,143,.95)', 6, 50, 6, 26, 36, 26, 36, 50); h.poly('rgba(106,115,120,.95)', 4, 27, 10, 20, 32, 20, 38, 27); h.poly('rgba(196,180,154,.95)', 8, 26, 8, 12, 16, 12, 16, 26); h.poly('rgba(106,160,146,.95)', 7, 12, 12, 1, 17, 12);
      h.poly('rgba(192,176,150,.95)', 36, 50, 36, 22, 44, 22, 44, 50); rect(39, 13, 2, 7, '#8ab0a8'); c.strokeStyle = '#5a8a80'; c.lineWidth = .7; c.beginPath(); c.moveTo(40, 15); c.lineTo(36, 12); c.moveTo(40, 15); c.lineTo(44, 12); c.stroke(); disc(40, 12, 1, '#9ac0b6');
      c.fillStyle = 'rgba(244,240,232,.55)'; c.fillRect(46, 18, 50, 24); glow(74, 32, 10, .8); disc(74, 32, 1.2, '#fff2c0'); c.strokeStyle = '#2a2230'; c.lineWidth = .5; c.beginPath(); c.moveTo(62, 34); c.lineTo(76, 34); c.moveTo(68, 34); c.lineTo(68, 22); c.stroke();
      c.fillStyle = '#b0844a'; for (const x of [52, 62, 72, 82]) { c.beginPath(); c.moveTo(x - 1.5, 44); c.quadraticCurveTo(x - 3, 50, x - 4, 53); c.lineTo(x + 4, 53); c.quadraticCurveTo(x + 3, 50, x + 1.5, 44); c.fill(); } rect(46, 42.5, 42, 1.6, '#5a3c28'); } }; }
