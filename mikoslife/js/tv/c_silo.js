// Catalogue entry for Silo No. 5 (js/tv/g_silo.js): the silo at night, its bins, the red letters on the roof, a pale shape in a window.
export function entry(K, h) { const { c, rect, disc, hash } = K;
  return { id: 'silo', name: 'Silo No. 5', desc: 'Four floors down, out the door', keys: [['ARROWS', 'walk'], ['SHIFT', 'run'], ['SPACE', 'torch']], mod: () => import('./g_silo.js'), make: 'silo', studio: 'moonbark', look: 'modern', tint: ['#14080c', '#3a1216'],
    cover() { h.sky('#04050c', '#24182a', 1);
      for (let i = 0; i < 16; i++) { const x = 44 + i * 3.4, hh = 5 + hash(i * 5) * 13; rect(x, 38 - hh, 3, hh, '#121828'); if (hash(i * 9) < .6) rect(x + 1, 38 - hh + 2, 1, 1, '#ffd890'); }
      rect(0, 38, 96, 18, '#06070c');
      h.poly('#4a4446', 6, 46, 6, 16, 32, 16, 32, 46); for (let y = 20; y < 44; y += 5) for (let x = 9; x < 30; x += 5) rect(x, y, 2.4, 3, hash(x * 7 + y) < .08 ? '#a87038' : '#121218');
      const g = c.createRadialGradient(16, 22, 0, 16, 22, 6); g.addColorStop(0, 'rgba(255,246,230,.9)'); g.addColorStop(1, 'rgba(255,246,230,0)'); c.fillStyle = g; c.fillRect(10, 16, 12, 12); rect(15.5, 20, 1.6, 4, 'rgba(255,250,240,.9)'); disc(16.3, 19.6, 1, 'rgba(255,250,240,.9)');
      for (let i = 0; i < 5; i++) { rect(34 + i * 12, 24, 11, 22, '#544c4c'); rect(34 + i * 12 + 8, 24, 3, 22, 'rgba(0,0,0,.28)'); } rect(34, 21, 60, 3, '#3e3838');
      const r = c.createRadialGradient(19, 11, 0, 19, 11, 22); r.addColorStop(0, 'rgba(255,50,40,.55)'); r.addColorStop(1, 'rgba(255,50,40,0)'); c.fillStyle = r; c.fillRect(0, 0, 44, 26);
      rect(7, 13, 24, .5, '#2a2a2e'); c.font = '800 4.2px Inter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ff5a48'; c.fillText('FARINE FIVE ROSES', 19, 10.5);
      rect(0, 46, 96, 10, '#05070c'); for (let i = 0; i < 10; i++) rect(16 + (hash(i) - .5) * 6, 47 + i, 4 + hash(i * 3) * 6, .5, 'rgba(255,70,50,.5)'); } }; }
