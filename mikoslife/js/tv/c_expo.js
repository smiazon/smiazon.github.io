// Catalogue entry for the 'expo' game (see the contract at the top of catalog.js): the minirail through Fuller's dome, summer 1967.
// h holds catalog.js's cover helpers: sky(a, b, stars), poly(colour, ...xy), lamp(x, y).
export function entry(K, h) { const { c, rect, disc } = K;
  return { id: 'expo', name: 'Expo 67', desc: 'The minirail before the fireworks', keys: [['UP DOWN', 'speed'], ['LEFT RIGHT', 'lean']],
    mod: () => import('./g_expo.js'), make: 'expo', studio: 'tuque', look: 'modern', tint: ['#2a78c8', '#f6a878'],
    cover() { h.sky('#2a70c0', '#f8c898'); h.poly('#2a6a8e', 0, 42, 96, 40, 96, 56, 0, 56); h.poly('#74a052', 0, 44, 30, 41, 70, 42, 96, 45, 96, 50, 0, 50);
      c.strokeStyle = 'rgba(240,244,250,.85)'; c.lineWidth = .4; const cx = 48, cy = 34, r = 20; c.beginPath(); c.arc(cx, cy, r, Math.PI * .92, Math.PI * 2.08); c.stroke();
      for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; c.beginPath(); c.ellipse(cx, cy, Math.abs(Math.cos(a)) * r + .1, r, 0, Math.PI, Math.PI * 2); c.stroke(); }
      for (let y = 18; y < 44; y += 4) { const w = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))); c.beginPath(); c.moveTo(cx - w, y); c.lineTo(cx + w, y); c.stroke(); }
      rect(0, 36, 96, 1.6, '#f2eee6'); rect(0, 37.6, 96, .5, '#e8742a'); for (let x = 6; x < 96; x += 16) rect(x, 38, 1.4, 10, '#e8e4dc');
      for (let k = 0; k < 4; k++) { const x = 14 + k * 9; rect(x, 30.5, 8.4, 5.6, '#f4f0e8'); rect(x + .4, 31.6, 7.6, 2.2, '#22344a'); rect(x, 34.6, 8.4, .8, '#e8742a'); }
      disc(78, 14, 2.4, '#ff7aa0'); disc(84, 10, 1.6, '#ffd060'); K.glow(78, 14, 8, .6); } };
}
