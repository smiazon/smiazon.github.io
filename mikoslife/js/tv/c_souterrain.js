// Catalogue entry for La Ville Souterraine (js/tv/g_souterrain.js): the Guimard entrance at night, its amber lamps and green stems.
export function entry(K, h) { const { c, rect, disc, hash } = K;
  return { id: 'souterrain', name: 'La Ville Souterraine', desc: 'Under the city, past the guards', keys: [['ARROWS', 'sneak'], ['SHIFT', 'run']], mod: () => import('./g_souterrain.js'), make: 'souterrain', studio: 'mikomori', look: 'modern', tint: ['#081410', '#1c2c3a'],
    cover() { h.sky('#05070f', '#1a2236', 1);
      for (let i = 0; i < 12; i++) { const x = i * 8.4, hh = 10 + hash(i * 3) * 22; rect(x, 40 - hh, 7.6, hh, '#121826'); for (let y = 40 - hh + 3; y < 38; y += 4) if (hash(i * 31 + y) < .3) rect(x + 2, y, 1.2, 1.4, '#ffd890'); }
      rect(0, 40, 96, 16, '#1a1c22'); for (let x = 0; x < 96; x += 12) rect(x, 40, .5, 16, 'rgba(255,255,255,.05)');
      c.strokeStyle = '#3a6a50'; c.lineWidth = 1.6; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(48 + s * 15, 50); c.quadraticCurveTo(48 + s * 16, 22, 48 + s * 8, 15); c.stroke(); }
      rect(36, 47, 24, 1.4, '#2e5240'); for (let x = 37; x < 60; x += 3) rect(x, 47, .7, 5, '#2e5240');
      rect(37, 24, 22, 5, '#24402c'); c.font = 'italic 600 3.4px Fraunces, Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f0d878'; c.fillText('METROPOLITAIN', 48, 26.6);
      for (const s of [-1, 1]) { const g = c.createRadialGradient(48 + s * 8, 16, 0, 48 + s * 8, 16, 9); g.addColorStop(0, 'rgba(255,150,60,.8)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(48 + s * 8 - 9, 7, 18, 18); disc(48 + s * 8, 16.5, 1.8, '#ffb060'); }
      const r = c.createRadialGradient(48, 56, 0, 48, 56, 16); r.addColorStop(0, 'rgba(255,200,130,.35)'); r.addColorStop(1, 'rgba(255,200,130,0)'); c.fillStyle = r; c.fillRect(30, 40, 36, 16); } }; }
